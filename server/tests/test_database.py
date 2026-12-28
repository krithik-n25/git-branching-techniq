import sqlite3
from contextlib import closing

import pytest

from app.database import get_connection, init_db


def test_rows_are_dict_like_and_foreign_keys_on():
    with closing(get_connection()) as conn:
        assert conn.execute("PRAGMA foreign_keys").fetchone()["foreign_keys"] == 1


def test_init_db_twice_keeps_both_tables():
    init_db()
    with closing(get_connection()) as conn:
        rows = conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'")
        assert {"flats", "bookings"} <= {row["name"] for row in rows}


def test_same_flat_cannot_be_booked_twice():
    booking = (
        "INSERT INTO bookings (flat_id, buyer_name, phone, token_amount, booked_at) "
        "VALUES (1, 'Riya Shah', '9876543210', 100000, '2026-12-30T11:20:00Z')"
    )
    with closing(get_connection()) as conn:
        conn.execute(
            "INSERT INTO flats (id, flat_no, floor, type, area_sqft, price) "
            "VALUES (1, 'A-101', 1, '3BHK', 1650, 6500000)"
        )
        conn.execute(booking)
        with pytest.raises(sqlite3.IntegrityError, match="bookings.flat_id"):
            conn.execute(booking)
