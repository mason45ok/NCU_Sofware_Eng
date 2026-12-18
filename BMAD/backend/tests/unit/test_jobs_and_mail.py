"""排程設定與工作（FR-50～55）、SMTP 寄信（FR-23、BR-26）。"""

from datetime import timedelta

import pytest

from app.jobs.scheduler import SCHEDULE, _run, build_scheduler
from app.mail.sender import Mailer
from tests.conftest import at
from tests.helpers import booked, fresh, req

EXPECTED = {
    "expire_pending_bookings": {"minute": "*"},
    "complete_finished_bookings": {"minute": "*/5"},
    "purge_access_codes": {"hour": "3", "minute": "0"},
    "purge_account_tokens": {"hour": "3", "minute": "10"},
    "freeze_inactive_users": {"hour": "3", "minute": "20"},
    "retry_failed_notifications": {"minute": "*/10"},
}


def test_fr50_to_fr55_schedule_matches_prd(app):
    scheduler = build_scheduler(app)
    assert str(scheduler.timezone) == "Asia/Taipei"
    jobs = {job.id: job for job in scheduler.get_jobs()}
    assert set(jobs) == set(EXPECTED)
    for name, cron in EXPECTED.items():
        fields = {f.name: str(f) for f in jobs[name].trigger.fields}
        assert {k: fields[k] for k in cron} == cron, name


def test_fr50_to_fr55_every_job_runs_and_logs(app, services, make_user, clock, space_id, caplog):
    user = make_user()
    pending = services.bookings.create(user, req(space_id, 3, 10, 12))
    done = booked(services, user, space_id, 2, 10, 12)
    clock.set(at(2, 12) + timedelta(days=8))
    with caplog.at_level("INFO", logger="scheduler"):
        for job, _ in SCHEDULE:
            _run(app, job)
    assert fresh(pending.booking_id).status == "EXPIRED"
    assert fresh(done.booking_id).status == "COMPLETED"
    assert fresh(done.booking_id).access_code is None
    assert sum("完成，處理" in r.getMessage() for r in caplog.records) == len(SCHEDULE)


def test_fr50_failing_job_is_logged_and_does_not_raise(app, caplog):
    def broken_job():
        raise RuntimeError("boom")

    _run(app, broken_job)
    assert "broken_job 失敗" in caplog.text


class FakeSMTP:
    instances: list["FakeSMTP"] = []

    def __init__(self, host, port, timeout):
        self.address, self.calls, self.messages = (host, port), [], []
        FakeSMTP.instances.append(self)

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def starttls(self):
        self.calls.append("starttls")

    def login(self, user, password):
        self.calls.append(("login", user))

    def send_message(self, message):
        self.messages.append(message)


@pytest.mark.parametrize(
    ("user", "calls"), [("", []), ("smtp-user", ["starttls", ("login", "smtp-user")])]
)
def test_fr23_smtp_mailer_builds_message_and_authenticates(app, monkeypatch, user, calls):
    FakeSMTP.instances.clear()
    monkeypatch.setattr("app.mail.sender.smtplib.SMTP", FakeSMTP)
    monkeypatch.setitem(app.config, "SMTP_USER", user)
    with app.app_context():
        Mailer().send("a@test.local", "主旨", "內容")
    smtp = FakeSMTP.instances[0]
    assert smtp.calls == calls
    assert smtp.messages[0]["To"] == "a@test.local" and smtp.messages[0]["Subject"] == "主旨"
    assert "內容" in smtp.messages[0].get_content()
