import pytest

from app import database


@pytest.fixture(autouse=True)
def db_path(tmp_path, monkeypatch):
    """Point every test at its own empty database, never the real shree.db."""
    path = tmp_path / "test.db"
    monkeypatch.setattr(database, "DB_PATH", path)
    database.init_db()
    return path
