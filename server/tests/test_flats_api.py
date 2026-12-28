from contextlib import closing

import pytest

from app.database import get_connection

A_101 = {
    "id": 1,
    "flat_no": "A-101",
    "floor": 1,
    "type": "3BHK",
    "area_sqft": 1650,
    "price": 6500000,
    "status": "available",
}


def run_sql(sql, params=()):
    with closing(get_connection()) as conn, conn:
        conn.execute(sql, params)


def insert_flat(**changes):
    run_sql(
        "INSERT INTO flats (id, flat_no, floor, type, area_sqft, price, status) "
        "VALUES (:id, :flat_no, :floor, :type, :area_sqft, :price, :status)",
        A_101 | changes,
    )


def test_empty_database_returns_empty_list(client):
    r = client.get("/api/flats")
    assert r.status_code == 200
    assert r.json() == []


def test_list_is_ordered_by_floor_then_flat_no(client):
    insert_flat(id=1, flat_no="A-201", floor=2)
    insert_flat(id=2, flat_no="A-102", floor=1)
    insert_flat(id=3, flat_no="A-101", floor=1)
    flats = client.get("/api/flats").json()
    assert [f["flat_no"] for f in flats] == ["A-101", "A-102", "A-201"]


def test_get_one_returns_exact_contract_shape(client):
    insert_flat()
    r = client.get("/api/flats/1")
    assert r.status_code == 200
    assert r.json() == A_101


def test_status_comes_from_database(client):
    insert_flat()
    run_sql("UPDATE flats SET status = 'booked' WHERE id = ?", (1,))
    assert client.get("/api/flats/1").json()["status"] == "booked"
    assert client.get("/api/flats").json()[0]["status"] == "booked"


@pytest.mark.parametrize("flat_id", ["99", "0", "-1", "100000000000000000000"])
def test_unknown_id(client, flat_id):
    r = client.get(f"/api/flats/{flat_id}")
    assert r.status_code == 404
    assert r.json() == {"error": "Flat not found"}


def test_non_numeric_id(client):
    r = client.get("/api/flats/abc")
    assert r.status_code == 400
    assert r.json()["error"].startswith("flat_id: ")


def test_trailing_slash_is_404_not_redirect(client):
    r = client.get("/api/flats/", follow_redirects=False)
    assert r.status_code == 404
    assert r.json() == {"error": "Not Found"}
