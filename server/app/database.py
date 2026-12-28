import sqlite3
from collections.abc import Iterator
from contextlib import closing
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "shree.db"
SCHEMA_PATH = Path(__file__).resolve().parent / "schema.sql"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    # SQLite ignores foreign keys unless this is set on every connection.
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db() -> None:
    """Create the tables if they don't exist yet."""
    with closing(get_connection()) as conn:
        conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))


def get_db() -> Iterator[sqlite3.Connection]:
    """FastAPI dependency: one connection per request, always closed."""
    conn = get_connection()
    try:
        yield conn
    finally:
        conn.close()
