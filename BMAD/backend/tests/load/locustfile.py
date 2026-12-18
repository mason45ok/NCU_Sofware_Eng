"""Locust 壓力測試：搜尋瀏覽、完整預約付款流程、同時段搶訂。

每個虛擬使用者使用自己的帳號（先執行 `python -m tests.load.prepare`）。
建議由 tests/load/run_load.py 一次跑完階梯、尖峰與耐久測試。
"""

import itertools
import random
import uuid
from datetime import UTC, datetime, timedelta

from locust import HttpUser, between, task

PASSWORD = "Passw0rd!"
ACCOUNTS = 1500
_next_account = itertools.count()


def _slot(days: int, utc_hour: int, hours: int = 1) -> dict:
    start = (datetime.now(UTC) + timedelta(days=days)).replace(
        hour=utc_hour, minute=0, second=0, microsecond=0
    )
    return {"start_at": start.isoformat(), "end_at": (start + timedelta(hours=hours)).isoformat()}


class _Base(HttpUser):
    abstract = True

    def space_ids(self) -> list[int]:
        res = self.client.get("/api/v1/spaces", name="/spaces")
        return [s["space_id"] for s in res.json().get("items", [])] if res.ok else []


class Searcher(_Base):
    """搜尋與瀏覽（NFR-04：95 百分位 < 500 ms）。"""

    wait_time = between(0.5, 2)
    weight = 5

    def on_start(self):
        self.ids = self.space_ids() or [1]

    @task(5)
    def search(self):
        params = random.choice(
            [{"city": "桃園市"}, {"people": 8}, {"max_price": 500}, {"sort": "price_asc"}, {}]
        )
        self.client.get("/api/v1/spaces", params=params, name="/spaces")

    @task(2)
    def detail_and_slots(self):
        space_id = random.choice(self.ids)
        self.client.get(f"/api/v1/spaces/{space_id}", name="/spaces/:id")
        day = (datetime.now(UTC) + timedelta(days=random.randint(1, 30))).date()
        self.client.get(
            f"/api/v1/spaces/{space_id}/availability",
            params={"date": day.isoformat()},
            name="/spaces/:id/availability",
        )


class _Member(_Base):
    abstract = True

    def on_start(self):
        email = f"load{next(_next_account) % ACCOUNTS}@judian.local"
        self.csrf = self.client.get("/api/v1/auth/csrf", name="/auth/csrf").json()["csrf_token"]
        self.client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": PASSWORD},
            headers={"X-CSRFToken": self.csrf},
            name="/auth/login",
        )
        self.csrf = self.client.get("/api/v1/auth/csrf", name="/auth/csrf").json()["csrf_token"]

    def post(self, url: str, name: str, body: dict | None = None, key: str | None = None):
        headers = {"X-CSRFToken": self.csrf}
        if key:
            headers["Idempotency-Key"] = key
        return self.client.post(
            url, json=body or {}, headers=headers, name=name, catch_response=True
        )

    def book(self, body: dict, name: str) -> int | None:
        """建立訂單；只有 201 與「時段已被預約」的 409 算正確。"""
        with self.post("/api/v1/bookings", name, body) as res:
            if res.status_code == 201:
                res.success()
                return res.json()["booking_id"]
            code = _error_code(res)
            if res.status_code == 409 and code == "SLOT_TAKEN":
                res.success()
            else:
                res.failure(f"非預期回應 {res.status_code} {code}")
        return None

    def cancel(self, booking_id: int):
        with self.post(f"/api/v1/bookings/{booking_id}/cancel", "/bookings/:id/cancel") as res:
            res.success() if res.status_code == 200 else res.failure(f"取消 {res.status_code}")


def _error_code(res) -> str:
    try:
        return res.json()["error"]["code"]
    except Exception:
        return ""


class Booker(_Member):
    """完整流程：選空間與時段 → 建立 → 付款 → 取消。"""

    wait_time = between(1, 3)
    weight = 3

    def on_start(self):
        super().on_start()
        self.ids = self.space_ids() or [1]

    @task
    def book_pay_cancel(self):
        body = {
            "space_id": random.choice(self.ids),
            "attendees": 1,
            **_slot(random.randint(3, 40), random.randint(2, 9)),
        }
        booking_id = self.book(body, "/bookings (flow)")
        if booking_id is None:
            return
        pay = {"method": "CREDIT_CARD", "card_no": "4242 4242 4242 4242"}
        with self.post(
            f"/api/v1/bookings/{booking_id}/pay", "/bookings/:id/pay", pay, str(uuid.uuid4())
        ) as res:
            ok = res.status_code == 200 and res.json().get("status") == "SUCCESS"
            res.success() if ok else res.failure(f"付款 {res.status_code} {_error_code(res)}")
        self.cancel(booking_id)


class SlotRacer(_Member):
    """同時段搶訂：所有人搶同一空間同一時段，同一時間只能有 1 筆成立。"""

    wait_time = between(1, 3)
    weight = 2

    @task
    def race(self):
        booking_id = self.book(
            {"space_id": 4, "attendees": 2, **_slot(45, 2, 2)}, "/bookings (race)"
        )
        if booking_id is not None:
            self.cancel(booking_id)
