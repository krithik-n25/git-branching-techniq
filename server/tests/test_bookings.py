import re
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from threading import Barrier

import pytest

from app.database import get_connection
from app.seed import seed

VALID = {
    "flat_id": 3,
    "buyer_name": "Riya Shah",
    "phone": "9876543210",
    "token_amount": 100000,
}
FLAT_3_PRICE = 4300000


@pytest.fixture(autouse=True)
def seeded(db_path):
    seed()


def book(client, **changes):
    return client.post("/api/bookings", json=VALID | changes)


def run_sql(sql):
    with closing(get_connection()) as conn, conn:
        return [dict(row) for row in conn.execute(sql)]


def assert_nothing_booked():
    assert run_sql("SELECT * FROM bookings") == []
    assert run_sql("SELECT id FROM flats WHERE status = 'booked'") == []


# ---------- creating a booking ----------


def test_valid_booking(client):
    r = book(client)
    assert r.status_code == 201
    assert r.json() == {"booking_id": 1, "flat_no": "A-103", "status": "booked"}


def test_flat_shows_booked_afterwards(client):
    book(client)
    assert client.get("/api/flats/3").json()["status"] == "booked"
    assert client.get("/api/flats/4").json()["status"] == "available"


def test_same_flat_again_is_409_and_keeps_first_buyer(client):
    book(client)
    r = book(client, buyer_name="Harsh Patel")
    assert r.status_code == 409
    assert r.json() == {"error": "Flat already booked"}
    assert [b["buyer_name"] for b in client.get("/api/bookings").json()] == ["Riya Shah"]


@pytest.mark.parametrize("flat_id", [99, 10**20])
def test_unknown_flat(client, flat_id):
    r = book(client, flat_id=flat_id)
    assert r.status_code == 404
    assert r.json() == {"error": "Flat not found"}


# ---------- validation ----------

FLAT_ID_ERROR = "flat_id: must be a positive whole number"
NAME_ERROR = "buyer_name: must be 2–60 letters"
PHONE_ERROR = "phone: must be a 10-digit Indian mobile number"


@pytest.mark.parametrize(
    ("changes", "message"),
    [
        ({"flat_id": 0}, FLAT_ID_ERROR),
        ({"flat_id": -1}, FLAT_ID_ERROR),
        ({"buyer_name": "R"}, NAME_ERROR),
        ({"buyer_name": "   R   "}, NAME_ERROR),
        ({"buyer_name": "R" * 61}, NAME_ERROR),
        ({"buyer_name": "Riya123"}, NAME_ERROR),
        ({"buyer_name": "...."}, NAME_ERROR),
        ({"phone": "12345"}, PHONE_ERROR),
        ({"phone": "5876543210"}, PHONE_ERROR),
        ({"phone": "98765432101"}, PHONE_ERROR),
        ({"phone": "9876543210\n"}, PHONE_ERROR),
        ({"phone": "9८७६५४३२१०"}, PHONE_ERROR),  # Hindi digits
        ({"token_amount": 9999}, "token_amount: minimum is ₹10,000"),
        (
            {"token_amount": FLAT_3_PRICE + 1},
            "token_amount: cannot be more than the flat price",
        ),
        ({"token_amount": 10**20}, "token_amount: cannot be more than the flat price"),
    ],
)
def test_bad_values(client, changes, message):
    r = book(client, **changes)
    assert r.status_code == 400
    assert r.json() == {"error": message}
    assert_nothing_booked()


@pytest.mark.parametrize(
    ("field", "wrong"),
    [
        ("flat_id", "3"),
        ("flat_id", True),
        ("buyer_name", 123),
        ("phone", 9876543210),
        ("token_amount", "100000"),
        ("token_amount", 100000.5),
        ("token_amount", None),
    ],
)
def test_wrong_types(client, field, wrong):
    r = book(client, **{field: wrong})
    assert r.status_code == 400
    assert set(r.json()) == {"error"}
    assert r.json()["error"].startswith(f"{field}: ")
    assert_nothing_booked()


@pytest.mark.parametrize("field", list(VALID))
def test_missing_field(client, field):
    body = {key: value for key, value in VALID.items() if key != field}
    r = client.post("/api/bookings", json=body)
    assert r.status_code == 400
    assert r.json() == {"error": f"{field}: field required"}


@pytest.mark.parametrize("token_amount", [10000, FLAT_3_PRICE])
def test_token_amount_limits_are_allowed(client, token_amount):
    assert book(client, token_amount=token_amount).status_code == 201


@pytest.mark.parametrize("name", ["Dr. K. Patel", "રિયા શાહ", "Jo"])
def test_real_names_are_allowed(client, name):
    assert book(client, buyer_name=name).status_code == 201


def test_name_is_saved_trimmed(client):
    book(client, buyer_name="  Riya Shah ")
    assert client.get("/api/bookings").json()[0]["buyer_name"] == "Riya Shah"


# ---------- listing bookings ----------


def test_empty_list(client):
    r = client.get("/api/bookings")
    assert r.status_code == 200
    assert r.json() == []


def test_list_has_exact_contract_shape(client):
    book(client)
    [booking] = client.get("/api/bookings").json()
    booked_at = booking.pop("booked_at")
    assert re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ", booked_at)
    assert booking == {
        "booking_id": 1,
        "flat_no": "A-103",
        "buyer_name": "Riya Shah",
        "phone": "9876543210",
        "token_amount": 100000,
    }


def test_list_is_newest_first(client):
    for flat_id in (4, 1, 3):
        book(client, flat_id=flat_id)
    # Give booking 1 the latest time; 2 and 3 share a time, so the id decides.
    run_sql("UPDATE bookings SET booked_at = '2026-01-01T00:00:00Z'")
    run_sql("UPDATE bookings SET booked_at = '2026-01-02T00:00:00Z' WHERE id = 1")
    assert [b["booking_id"] for b in client.get("/api/bookings").json()] == [1, 3, 2]


# ---------- no double booking ----------


def test_race_only_one_of_ten_wins(client):
    start = Barrier(10)

    def attempt(_):
        start.wait()  # all ten threads leave together
        return book(client)

    with ThreadPoolExecutor(10) as pool:
        responses = list(pool.map(attempt, range(10)))

    assert sorted(r.status_code for r in responses) == [201] + [409] * 9
    losers = [r.json() for r in responses if r.status_code == 409]
    assert losers == [{"error": "Flat already booked"}] * 9
    assert len(run_sql("SELECT id FROM bookings WHERE flat_id = 3")) == 1


def test_unique_rule_still_protects_if_status_is_wrong(client):
    book(client)
    run_sql("UPDATE flats SET status = 'available' WHERE id = 3")
    r = book(client)
    assert r.status_code == 409
    assert r.json() == {"error": "Flat already booked"}
    assert len(run_sql("SELECT id FROM bookings")) == 1


def test_booking_is_undone_if_flat_cannot_be_updated(client):
    # This trigger makes the database silently skip the status update.
    run_sql(
        "CREATE TRIGGER skip_update BEFORE UPDATE ON flats "
        "BEGIN SELECT RAISE(IGNORE); END"
    )
    assert book(client).status_code == 409
    assert_nothing_booked()


def test_crash_halfway_saves_nothing_and_next_booking_works(client):
    # The booking row is inserted first; this makes the status update after it crash.
    run_sql(
        "CREATE TRIGGER crash BEFORE UPDATE ON flats "
        "BEGIN INSERT INTO missing_table VALUES (1); END"
    )
    r = book(client)
    assert r.status_code == 500
    assert r.json() == {"error": "Something went wrong"}
    run_sql("DROP TRIGGER crash")
    assert_nothing_booked()
    assert book(client).status_code == 201
