CREATE TABLE IF NOT EXISTS flats (
    id         INTEGER PRIMARY KEY,
    flat_no    TEXT    NOT NULL UNIQUE,
    floor      INTEGER NOT NULL CHECK (floor BETWEEN 1 AND 5),
    type       TEXT    NOT NULL CHECK (type IN ('2BHK', '3BHK')),
    area_sqft  INTEGER NOT NULL,
    price      INTEGER NOT NULL,
    status     TEXT    NOT NULL DEFAULT 'available'
                       CHECK (status IN ('available', 'booked'))
);

CREATE TABLE IF NOT EXISTS bookings (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    flat_id       INTEGER NOT NULL UNIQUE REFERENCES flats(id),
    buyer_name    TEXT    NOT NULL,
    phone         TEXT    NOT NULL,
    token_amount  INTEGER NOT NULL,
    booked_at     TEXT    NOT NULL      -- ISO 8601 UTC, e.g. 2026-12-30T11:20:00Z
);
