"""Contract checks on the real seed data (section 9 of B1.md)."""

import pytest

from app.seed import seed

CONTRACT_FIELDS = {"id", "flat_no", "floor", "type", "area_sqft", "price", "status"}


@pytest.fixture(autouse=True)
def seeded(db_path):
    seed()


def test_returns_20_flats_with_exactly_the_contract_fields(client):
    flats = client.get("/api/flats").json()
    assert len(flats) == 20
    assert all(set(flat) == CONTRACT_FIELDS for flat in flats)


def test_flat_1(client):
    flat = client.get("/api/flats/1").json()
    assert (flat["flat_no"], flat["floor"], flat["type"]) == ("A-101", 1, "3BHK")


def test_floor_5_costs_more_than_floor_1_at_same_position(client):
    flats = client.get("/api/flats").json()
    floor_1 = [f["price"] for f in flats if f["floor"] == 1]
    floor_5 = [f["price"] for f in flats if f["floor"] == 5]
    assert len(floor_1) == len(floor_5) == 4
    assert all(high > low for low, high in zip(floor_1, floor_5))


def test_unknown_id(client):
    r = client.get("/api/flats/99")
    assert r.status_code == 404
    assert r.json() == {"error": "Flat not found"}
