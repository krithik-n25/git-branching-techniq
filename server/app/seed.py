"""Reset the database to a clean demo state.

    python -m app.seed          20 flats, all available
    python -m app.seed --demo   same, but 5 flats already booked
"""

import argparse
from contextlib import closing

from app.database import get_connection, init_db

FLOORS = range(1, 6)
# position on the floor -> (type, area in sq ft); 1 and 4 are the corner flats
POSITIONS = {
    1: ("3BHK", 1650),
    2: ("2BHK", 1150),
    3: ("2BHK", 1120),
    4: ("3BHK", 1600),
}
# type -> (price on floor 1, extra per floor), in rupees
PRICES = {"3BHK": (6500000, 200000), "2BHK": (4300000, 150000)}

# flat_id, buyer_name, phone, token_amount, booked_at
DEMO_BOOKINGS = [
    (2, "Riya Shah", "9876543210", 100000, "2026-12-20T05:30:00Z"),
    (5, "Harsh Patel", "9825012345", 150000, "2026-12-21T09:15:00Z"),
    (11, "Kinjal Desai", "9898123456", 100000, "2026-12-23T11:45:00Z"),
    (16, "Jignesh Mehta", "9724567890", 200000, "2026-12-26T06:20:00Z"),
    (18, "Hetal Trivedi", "9909876543", 125000, "2026-12-27T12:05:00Z"),
]


def build_flats() -> list[tuple]:
    flats = []
    for floor in FLOORS:
        for position, (flat_type, area) in POSITIONS.items():
            base, per_floor = PRICES[flat_type]
            price = base + (floor - 1) * per_floor
            flat_no = f"A-{floor}0{position}"
            flats.append((len(flats) + 1, flat_no, floor, flat_type, area, price))
    return flats


def seed(demo: bool = False) -> None:
    init_db()
    # "with conn" makes it all one transaction: everything is saved, or nothing.
    with closing(get_connection()) as conn, conn:
        conn.execute("DELETE FROM bookings")  # first, because it references flats
        conn.execute("DELETE FROM flats")
        # Restart booking ids at 1.
        conn.execute("DELETE FROM sqlite_sequence WHERE name = 'bookings'")
        conn.executemany(
            "INSERT INTO flats (id, flat_no, floor, type, area_sqft, price) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            build_flats(),
        )
        if demo:
            conn.executemany(
                "INSERT INTO bookings "
                "(flat_id, buyer_name, phone, token_amount, booked_at) "
                "VALUES (?, ?, ?, ?, ?)",
                DEMO_BOOKINGS,
            )
            conn.execute(
                "UPDATE flats SET status = 'booked' "
                "WHERE id IN (SELECT flat_id FROM bookings)"
            )
    booked = len(DEMO_BOOKINGS) if demo else 0
    print(f"Seeded 20 flats ({20 - booked} available, {booked} booked)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Reset the database with 20 flats")
    parser.add_argument("--demo", action="store_true", help="also book 5 sample flats")
    seed(demo=parser.parse_args().demo)
