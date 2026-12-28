# Shree Residency API

FastAPI + SQLite backend. Needs [uv](https://docs.astral.sh/uv/) (we don't use pip).

```bash
cd server
uv sync                                             # install everything
uv run python -m app.seed                           # create tables + 20 flats
uv run uvicorn app.main:app --reload --port 5000    # start the API
uv run pytest                                       # run the tests
```

- API docs: http://localhost:5000/docs
- `uv run python -m app.seed --demo` also books 5 flats with sample buyers.
- Seeding **deletes all existing bookings** and starts fresh.

## For B2

- Only edit `app/routers/bookings.py`, and add your models at the bottom of `app/schemas.py`.
- Get a database connection with `conn: sqlite3.Connection = Depends(get_db)`, and call `conn.commit()` after writing.
- Raise `HTTPException(409, "Flat already booked")`; it is sent as `{"error": "Flat already booked"}`.
- In tests, use the `client` fixture. Each test gets its own empty database.
