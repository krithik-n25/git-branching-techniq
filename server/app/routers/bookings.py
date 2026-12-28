import sqlite3
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.database import get_db
from app.schemas import Booking, BookingCreate, BookingCreated

router = APIRouter(prefix="/api/bookings", tags=["bookings"])

MAX_SQLITE_INT = 2**63 - 1


def create_booking_safely(conn: sqlite3.Connection, data: BookingCreate) -> dict:
    """Book a flat so that it can never be booked twice.

    1. BEGIN IMMEDIATE takes the write lock, so a second request waits here.
    2. We check the flat while holding that lock.
    3. If both somehow fail, UNIQUE on bookings.flat_id refuses a second booking.
    """
    if data.flat_id > MAX_SQLITE_INT:  # too big for SQLite, so it can't exist
        raise HTTPException(404, "Flat not found")

    conn.execute("BEGIN IMMEDIATE")
    try:
        flat = conn.execute(
            "SELECT id, flat_no, price, status FROM flats WHERE id = ?",
            (data.flat_id,),
        ).fetchone()
        if flat is None:
            raise HTTPException(404, "Flat not found")
        if flat["status"] == "booked":
            raise HTTPException(409, "Flat already booked")
        if data.token_amount > flat["price"]:
            raise HTTPException(
                400, "token_amount: cannot be more than the flat price"
            )

        booked_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        booking_id = conn.execute(
            "INSERT INTO bookings "
            "(flat_id, buyer_name, phone, token_amount, booked_at) "
            "VALUES (?, ?, ?, ?, ?)",
            (flat["id"], data.buyer_name, data.phone, data.token_amount, booked_at),
        ).lastrowid
        updated = conn.execute(
            "UPDATE flats SET status = 'booked' WHERE id = ? AND status = 'available'",
            (flat["id"],),
        )
        if updated.rowcount != 1:
            raise HTTPException(409, "Flat already booked")

        conn.commit()  # the booking row and the flat status are saved together
    except sqlite3.IntegrityError:
        conn.rollback()
        raise HTTPException(409, "Flat already booked")
    except Exception:
        conn.rollback()
        raise

    return {"booking_id": booking_id, "flat_no": flat["flat_no"], "status": "booked"}


@router.post("", status_code=201, response_model=BookingCreated)
def create_booking(data: BookingCreate, conn: sqlite3.Connection = Depends(get_db)):
    return create_booking_safely(conn, data)


@router.get("", response_model=list[Booking])
def list_bookings(conn: sqlite3.Connection = Depends(get_db)):
    rows = conn.execute(
        "SELECT b.id AS booking_id, f.flat_no, b.buyer_name, b.phone, "
        "b.token_amount, b.booked_at "
        "FROM bookings b JOIN flats f ON f.id = b.flat_id "
        "ORDER BY b.booked_at DESC, b.id DESC"
    )
    return [dict(row) for row in rows]
