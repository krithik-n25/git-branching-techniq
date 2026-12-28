import sqlite3

from fastapi import APIRouter, Depends, HTTPException

from app.database import get_db
from app.schemas import Flat

router = APIRouter(prefix="/api/flats", tags=["flats"])


@router.get("", response_model=list[Flat])
def list_flats(conn: sqlite3.Connection = Depends(get_db)):
    rows = conn.execute(
        "SELECT id, flat_no, floor, type, area_sqft, price, status "
        "FROM flats ORDER BY floor, flat_no"
    )
    return [dict(row) for row in rows]


@router.get("/{flat_id}", response_model=Flat)
def get_flat(flat_id: int, conn: sqlite3.Connection = Depends(get_db)):
    try:
        row = conn.execute(
            "SELECT id, flat_no, floor, type, area_sqft, price, status "
            "FROM flats WHERE id = ?",
            (flat_id,),
        ).fetchone()
    except OverflowError:  # id is bigger than SQLite can store, so it can't exist
        row = None
    if row is None:
        raise HTTPException(404, "Flat not found")
    return dict(row)
