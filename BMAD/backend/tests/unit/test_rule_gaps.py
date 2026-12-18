"""補齊業務規則的失敗情境與功能需求驗收條件（BR-05、07、14、17、18、19；FR-05、10、12、13、15、46）。"""

from datetime import timedelta

import pytest

from app.extensions import db
from app.models import Space, User
from app.schemas.catalog import SpaceFilters
from tests.conftest import PASSWORD, at
from tests.helpers import booked, error_code, fresh, req, slot

pytestmark = pytest.mark.usefixtures("db_clean")


def restrict(user, **changes):
    row = db.session.get(User, user.user_id)
    for key, value in changes.items():
        setattr(row, key, value)
    db.session.commit()


@pytest.mark.parametrize(
    ("changes", "code"),
    [
        ({"status": "FROZEN", "status_reason": "測試"}, "ACCOUNT_RESTRICTED"),
        ({"status": "BLACKLISTED", "status_reason": "測試"}, "ACCOUNT_RESTRICTED"),
        ({"email_verified_at": None}, "EMAIL_NOT_VERIFIED"),
    ],
)
def test_br05_restricted_or_unverified_cannot_pay_or_reschedule(
    services, make_user, space_id, changes, code
):
    user = make_user()
    confirmed = booked(services, user, space_id, 2, 10, 12)
    pending = services.bookings.create(user, req(space_id, 3, 10, 12))
    restrict(user, **changes)
    assert (
        error_code(services.bookings.pay, user, pending.booking_id, "LINE_PAY", None, "k") == code
    )
    assert (
        error_code(services.bookings.reschedule_quote, user, confirmed.booking_id, slot(4, 10, 12))
        == code
    )
    assert (
        error_code(
            services.bookings.reschedule_by_member,
            user,
            confirmed.booking_id,
            slot(4, 10, 12),
            None,
            None,
            None,
        )
        == code
    )
    assert fresh(confirmed.booking_id).start_at == at(2, 10)


def test_br14_refund_difference_above_net_paid_is_rejected(services, make_user, admin, space_id):
    user = make_user()
    dto = booked(services, user, space_id, 2, 10, 13)  # NT$900
    services.bookings.refund_partially(admin, dto.booking_id, 800, "r-big")  # 淨實收剩 100
    code = error_code(
        services.bookings.reschedule_by_member,
        user,
        dto.booking_id,
        slot(3, 10, 12),
        None,
        None,
        None,
    )  # 應退 300
    assert code == "REFUND_EXCEEDS_PAID"
    b = fresh(dto.booking_id)
    assert (b.start_at, b.total_amount, b.reschedule_count, b.net_paid()) == (
        at(2, 10),
        900,
        0,
        100,
    )


@pytest.mark.parametrize("amount", [0, -1])
def test_br17_non_positive_refund_is_rejected(services, make_user, admin, space_id, amount):
    dto = booked(services, make_user(), space_id)
    assert (
        error_code(services.bookings.refund_partially, admin, dto.booking_id, amount, "r0")
        == "VALIDATION_ERROR"
    )
    assert fresh(dto.booking_id).net_paid() == 600


@pytest.mark.parametrize("target", ["branch", "maintenance"])
def test_br18_disabled_branch_or_maintenance_space_blocks_payment(
    services, make_user, space_id, target
):
    user = make_user()
    created = services.bookings.create(user, req(space_id))
    space = db.session.get(Space, space_id)
    if target == "branch":
        space.branch.status = "DISABLED"
    else:
        space.status = "MAINTENANCE"
    db.session.commit()
    assert (
        error_code(services.bookings.pay, user, created.booking_id, "LINE_PAY", None, "k")
        == "SPACE_UNAVAILABLE"
    )


def test_br19_admin_cannot_reschedule_while_space_unavailable(services, make_user, admin, space_id):
    dto = booked(services, make_user(), space_id, 2, 10, 12)
    services.admin_catalog.set_space_status(space_id, "MAINTENANCE")
    code = error_code(
        services.bookings.reschedule_by_admin, admin, dto.booking_id, slot(4, 10, 12), "維修"
    )
    assert code == "SPACE_UNAVAILABLE"
    assert fresh(dto.booking_id).start_at == at(2, 10)


def test_fr05_reset_success_invalidates_all_reset_tokens(services, make_user, mailer):
    import re

    make_user("a@test.local")
    services.passwords.request_reset("a@test.local")
    services.passwords.request_reset("a@test.local")
    old, new = (re.search(r"token=([\w-]+)", m[2]).group(1) for m in mailer.sent[-2:])
    assert error_code(services.passwords.reset, old, "NewPassw0rd") == "TOKEN_INVALID"
    services.passwords.reset(new, "NewPassw0rd")
    assert error_code(services.passwords.reset, new, PASSWORD) == "TOKEN_INVALID"


def test_fr10_city_district_filter_and_twelve_per_page(services, make_space):
    ids = {make_space(f"S{i}") for i in range(13)}
    page = services.catalog.search(SpaceFilters(city="桃園市", district="中壢區"))
    assert (page.total, len(page.items)) == (len(ids), 12)
    assert services.catalog.search(SpaceFilters(city="台北市")).total == 0
    assert services.catalog.search(SpaceFilters(district="大安區")).total == 0


def test_fr11_fr12_distance_order_within_five_km(services, make_space):
    mid, near, outside = make_space("中"), make_space("近"), make_space("遠")
    db.session.get(Space, mid).branch.latitude = 24.9877  # 約 2.2 公里
    db.session.get(Space, outside).branch.latitude = 25.0227  # 約 6.1 公里
    db.session.commit()
    result = services.catalog.search(SpaceFilters(lat=24.9677, lng=121.1916, sort="distance"))
    assert [s.space_id for s in result.items] == [near, mid]
    assert result.items[0].distance_km < result.items[1].distance_km <= 5


def test_fr15_favorites_are_listed_newest_first(services, make_user, make_space):
    user = make_user()
    first, second = make_space("先"), make_space("後")
    services.favorites.add(user, first)
    services.favorites.add(user, second)
    assert [s.space_id for s in services.favorites.list(user)] == [second, first]


def test_fr46_search_members_by_name_and_status(services, make_user):
    make_user("a@test.local", "王小明")
    make_user("b@test.local", "陳大華", status="BLACKLISTED", reason="測試")
    assert [u.email for u in services.admin_users.search(None, "小明", None).items] == [
        "a@test.local"
    ]
    assert [u.email for u in services.admin_users.search(None, None, "BLACKLISTED").items] == [
        "b@test.local"
    ]
    assert services.admin_users.search(None, "不存在", None).total == 0


def test_br11_is_valid_follows_state(services, make_user, clock, space_id):
    dto = booked(services, make_user(), space_id, 2, 10, 12)
    code = fresh(dto.booking_id).access_code
    assert not code.is_valid(clock.now())
    assert code.is_valid(at(2, 11))
    assert not code.is_valid(at(2, 12) + timedelta(seconds=1))
