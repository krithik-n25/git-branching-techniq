import pytest
from fastapi.testclient import TestClient

from app import database
from app.main import app


@pytest.fixture(autouse=True)
def db_path(tmp_path, monkeypatch):
    """Point every test at its own empty database, never the real shree.db."""
    path = tmp_path / "test.db"
    monkeypatch.setattr(database, "DB_PATH", path)
    database.init_db()
    return path


@pytest.fixture
def client(db_path):
    with TestClient(app, raise_server_exceptions=False) as test_client:
        yield test_client
