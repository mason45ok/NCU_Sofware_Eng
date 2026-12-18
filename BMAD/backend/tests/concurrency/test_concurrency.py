"""併發測試（NFR-03；ARCHITECTURE.md 6.1、6.2、6.6）。必須使用實際 PostgreSQL，不可用 SQLite 或 mock。"""

import threading
from collections import Counter
from datetime import timedelta

import pytest
from sqlalchemy import event, func, select, text

from app.errors import AppError
from app.extensions import db
from app.models import Booking, BookingStatusLog, Payment
from app.repositories.booking_repository import BookingRepository
from tests.conftest import NOW
from tests.helpers import CARD_OK, req, slot

pytestmark = [pytest.mark.concurrency, pytest.mark.usefixtures("db_clean")]


def run_parallel(app, jobs):
    """每個工作在自己的執行緒、應用程式情境與資料庫連線中執行，並同時起跑。"""
    barrier = threading.Barrier(len(jobs))
    results = [None] * len(jobs)

    def worker(index, job):
        with app.app_context():
            barrier.wait()
            try:
                results[index] = ("ok", job())
            except AppError as exc:
                results[index] = ("error", exc.code)
            finally:
                db.session.remove()

    threads = [threading.Thread(target=worker, args=(i, job)) for i, job in enumerate(jobs)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=60)
    assert all(r is not None for r in results), "有執行緒未完成"
    return results


def test_nfr03_twenty_concurrent_bookings_for_same_slot_only_one_succeeds(
    app, services, make_user, space_id
):
    users = [make_user(f"u{i}@test.local") for i in range(20)]
    jobs = [lambda u=u: services.bookings.create(u, req(space_id, 2, 10, 12)) for u in users]
    results = run_parallel(app, jobs)
    assert Counter(r[0] for r in results) == {"ok": 1, "error": 19}
    assert {r[1] for r in results if r[0] == "error"} == {"SLOT_TAKEN"}
    assert db.session.scalar(select(func.count()).select_from(Booking)) == 1


def test_overlapping_but_different_slots_still_allow_only_non_overlapping(
    app, services, make_user, space_id
):
    users = [make_user(f"u{i}@test.local") for i in range(6)]
    slots = [(10, 12), (11, 13), (12, 14), (13, 15), (14, 16), (10, 11)]
    jobs = [
        lambda u=u, s=s: services.bookings.create(u, req(space_id, 2, *s))
        for u, s in zip(users, slots)
    ]
    run_parallel(app, jobs)
    booked = db.session.execute(
        select(Booking.start_at, Booking.end_at).order_by(Booking.start_at)
    ).all()
    assert all(a.end_at <= b.start_at for a, b in zip(booked, booked[1:])), (
        "資料庫中不應有重疊的訂單"
    )


def test_br06_same_user_concurrent_requests_cannot_exceed_pending_limit(
    app, services, make_user, space_id
):
    user = make_user()
    jobs = [
        lambda h=h: services.bookings.create(user, req(space_id, 2, h, h + 1))
        for h in range(10, 16)
    ]
    results = run_parallel(app, jobs)
    codes = Counter(r[1] if r[0] == "error" else "ok" for r in results)
    assert codes == {"ok": 3, "PENDING_LIMIT": 3}


def test_br09_concurrent_payments_with_same_key_charge_once(
    app, services, make_user, space_id, mailer
):
    user = make_user()
    booking_id = services.bookings.create(user, req(space_id)).booking_id
    jobs = [
        lambda: services.bookings.pay(user, booking_id, "CREDIT_CARD", CARD_OK, "same-key")
        for _ in range(8)
    ]
    results = run_parallel(app, jobs)
    assert [r[0] for r in results] == ["ok"] * 8
    assert all(r[1].status == "SUCCESS" for r in results)
    assert db.session.scalar(select(func.count()).select_from(Payment)) == 1
    assert len(mailer.sent) == 1  # 確認信只寄一次


def test_br09_concurrent_payments_with_different_keys_confirm_once(
    app, services, make_user, space_id
):
    user = make_user()
    booking_id = services.bookings.create(user, req(space_id)).booking_id
    jobs = [
        lambda i=i: services.bookings.pay(user, booking_id, "CREDIT_CARD", CARD_OK, f"key-{i}")
        for i in range(6)
    ]
    results = run_parallel(app, jobs)
    assert Counter(r[0] for r in results) == {"ok": 1, "error": 5}
    assert {r[1] for r in results if r[0] == "error"} == {"INVALID_STATE"}
    assert db.session.scalar(select(func.count()).select_from(Payment)) == 1


def test_pay_racing_with_expiry_job_leaves_a_single_consistent_outcome(
    app, services, make_user, clock, space_id
):
    user = make_user()
    booking_id = services.bookings.create(user, req(space_id)).booking_id
    clock.set(NOW + timedelta(minutes=16))  # 已超過付款期限
    jobs = [
        lambda: services.bookings.pay(user, booking_id, "CREDIT_CARD", CARD_OK, "k1"),
        lambda: services.bookings.expire_overdue(),
    ]
    run_parallel(app, jobs)
    db.session.expire_all()
    booking = db.session.get(Booking, booking_id)
    assert booking.status == "EXPIRED"  # 不會出現「已付款卻被標成逾時」
    assert db.session.scalar(select(func.count()).select_from(Payment)) == 0
    actions = [
        r.action
        for r in db.session.scalars(
            select(BookingStatusLog).where(BookingStatusLog.booking_id == booking_id)
        )
    ]
    assert actions.count("EXPIRE") == 1


def test_concurrent_cancel_refunds_once(app, services, make_user, space_id):
    user = make_user()
    booking_id = services.bookings.create(user, req(space_id)).booking_id
    services.bookings.pay(user, booking_id, "CREDIT_CARD", CARD_OK, "k")
    jobs = [lambda: services.bookings.cancel_by_member(user, booking_id) for _ in range(6)]
    results = run_parallel(app, jobs)
    assert [r[0] for r in results] == ["ok"] * 6
    assert (
        db.session.scalar(select(func.count()).select_from(Payment).where(Payment.type == "REFUND"))
        == 1
    )


def test_nfr03_member_cancel_and_rebook_same_slot_do_not_deadlock(
    app, services, make_user, space_id
):
    """回歸測試（壓力測試發現的死結）：同一會員同時取消某時段並重新預約同一時段。

    建立訂單的加鎖順序是「會員列 → 訂單（排除約束）」，取消若是「訂單 → 會員列（外鍵）」
    順序相反就會死結（DeadlockDetected → 500）。兩者須一致：先鎖會員列。
    """
    user = make_user()
    for _ in range(15):
        first = services.bookings.create(user, req(space_id, 2, 10, 12))
        db.session.commit()
        results = run_parallel(
            app,
            [
                lambda bid=first.booking_id: services.bookings.cancel_by_member(user, bid),
                lambda: services.bookings.create(user, req(space_id, 2, 10, 12)),
            ],
        )
        # 取消一定成功；重新預約成功或因時段尚未釋出得 SLOT_TAKEN，絕不可是未處理的資料庫例外
        assert results[0][0] == "ok"
        assert results[1][0] == "ok" or results[1][1] == "SLOT_TAKEN"
        db.session.expire_all()
        for b in db.session.scalars(select(Booking).where(Booking.status == "PENDING_PAYMENT")):
            services.bookings.cancel_by_member(user, b.booking_id)
        db.session.commit()


def test_nfr03_repeated_same_slot_races_never_raise_unhandled_deadlock(
    app, services, make_user, space_id
):
    """回歸測試（壓力測試 300 人以上出現 500）：多人同時插入同一時段時，

    PostgreSQL 的排除約束檢查可能讓兩個交易互等而回報 DeadlockDetected（40P01）。
    這等同「時段被搶走」，須回 SLOT_TAKEN（409），不可是 500。重複多輪以提高重現機率。
    """
    users = [make_user(f"r{i}@test.local") for i in range(24)]
    for day in range(2, 12):
        jobs = [
            lambda u=u, d=day: services.bookings.create(u, req(space_id, d, 10, 12)) for u in users
        ]
        results = run_parallel(app, jobs)
        assert Counter(r[0] for r in results) == {"ok": 1, "error": len(users) - 1}
        assert {r[1] for r in results if r[0] == "error"} == {"SLOT_TAKEN"}
        # 取消贏家的訂單，避免同一人累積超過 3 筆待付款而觸發 BR-06（PENDING_LIMIT）
        winner = next(r[1] for r in results if r[0] == "ok")
        winner_user = next(u for u in users if u.user_id == winner.user_id)
        services.bookings.cancel_by_member(winner_user, winner.booking_id)
        db.session.commit()


@pytest.fixture
def deadlocks(app):
    """收集測試期間資料庫回報的死結（SQLSTATE 40P01），含已被 Service 轉成 409 的。"""
    found = []

    def on_error(context):
        if getattr(context.original_exception, "sqlstate", None) == "40P01":
            found.append(context.statement)

    event.listen(db.engine, "handle_error", on_error)
    yield found
    event.remove(db.engine, "handle_error", on_error)


def test_nfr03_hot_slot_bookings_do_not_deadlock(app, services, make_user, space_id, deadlocks):
    """多人反覆搶同一時段時，寫入須依空間排隊，不可讓排除約束檢查互等（2026-12-05 壓力測試）。"""
    users = [make_user(f"u{i}@test.local") for i in range(12)]
    for _ in range(40):  # 死結取決於時序，需重複多輪才穩定重現
        jobs = [lambda u=u: services.bookings.create(u, req(space_id, 2, 10, 12)) for u in users]
        results = run_parallel(app, jobs)
        assert Counter(r[0] for r in results) == {"ok": 1, "error": 11}
        assert {r[1] for r in results if r[0] == "error"} == {"SLOT_TAKEN"}
        winner = next(i for i, r in enumerate(results) if r[0] == "ok")
        services.bookings.cancel_by_member(users[winner], results[winner][1].booking_id)
    assert deadlocks == [], f"出現 {len(deadlocks)} 次死結"


def test_br14_concurrent_reschedules_into_same_slot_do_not_deadlock(
    app, services, make_user, space_id, deadlocks
):
    users = [make_user(f"u{i}@test.local") for i in range(8)]
    booking_ids = []
    for i, user in enumerate(users):
        booking_id = services.bookings.create(user, req(space_id, 3 + i, 10, 12)).booking_id
        services.bookings.pay(user, booking_id, "CREDIT_CARD", CARD_OK, f"pay-{i}")
        booking_ids.append(booking_id)
    jobs = [
        lambda u=u, b=b: services.bookings.reschedule_by_member(
            u, b, slot(20, 10, 12), None, None, None
        )
        for u, b in zip(users, booking_ids)
    ]
    results = run_parallel(app, jobs)
    assert Counter(r[0] for r in results) == {"ok": 1, "error": 7}
    assert {r[1] for r in results if r[0] == "error"} == {"SLOT_TAKEN"}
    assert deadlocks == []


def test_user_row_lock_does_not_block_foreign_key_checks(app, make_user):
    """鎖會員列時仍須允許外鍵檢查（KEY SHARE）；否則管理員改期寫通知時會與該會員建立訂單互等。"""
    user = make_user()
    BookingRepository().get_user_locked(user.user_id)
    with db.engine.connect() as other:
        other.execute(
            text("SELECT 1 FROM users WHERE user_id = :u FOR KEY SHARE NOWAIT"),
            {"u": user.user_id},
        )
    db.session.rollback()
