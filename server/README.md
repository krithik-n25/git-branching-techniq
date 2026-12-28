# Shree Residency API

FastAPI + SQLite backend. Needs [uv](https://docs.astral.sh/uv/) (we don't use pip).

Install everything:

```bash
cd server
uv sync
```

Create the tables and the 20 flats:

```bash
uv run python -m app.seed
```

Start the API:

```bash
uv run uvicorn app.main:app --reload --port 5000
```

Run the tests:

```bash
uv run pytest
```

- API docs: http://localhost:5000/docs
- `uv run python -m app.seed --demo` also books 5 flats with sample buyers.
- Seeding **deletes all existing bookings** and starts fresh.

## For B2

- Only edit `app/routers/bookings.py`, and add your models at the bottom of `app/schemas.py`.
- Get a database connection with `conn: sqlite3.Connection = Depends(get_db)`, and call `conn.commit()` after writing.
- Raise `HTTPException(409, "Flat already booked")`; it is sent as `{"error": "Flat already booked"}`.
- If two people book the same flat at once, the `UNIQUE` rule raises `sqlite3.IntegrityError`. Catch it and raise the same 409, or the user gets a 500.
- In a Pydantic validator, `raise ValueError("Phone must be 10 digits")` is sent as `{"error": "Phone must be 10 digits"}`.
- In tests, use the `client` fixture. Each test gets its own empty database.
