import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, field_validator, model_validator

from app.main import add_cors, add_error_handling

ORIGIN = {"Origin": "http://localhost:5173"}


class Contact(BaseModel):
    phone: str

    @field_validator("phone")
    @classmethod
    def ten_digits(cls, value):
        if len(value) != 10:
            raise ValueError("Phone must be 10 digits")
        return value

    @model_validator(mode="after")
    def not_all_zeros(self):
        if self.phone == "0000000000":
            raise ValueError("Please enter a real phone number")
        return self


@pytest.fixture
def broken_client():
    """A throwaway app with the real error handling plus routes that fail."""
    app = FastAPI()
    add_error_handling(app)
    add_cors(app)

    @app.get("/boom")
    def boom():
        raise RuntimeError("secret internal detail")

    @app.post("/validate")
    def validate(contact: Contact):
        return contact

    return TestClient(app, raise_server_exceptions=False)


def test_health(client):
    assert client.get("/").json() == {"message": "Shree Residency API is running"}


def test_unknown_route_uses_error_format(client):
    r = client.get("/nope")
    assert r.status_code == 404
    assert r.json() == {"error": "Not Found"}


def test_wrong_method_uses_error_format(client):
    r = client.delete("/")
    assert r.status_code == 405
    assert r.json() == {"error": "Method Not Allowed"}
    assert "GET" in r.headers["allow"]


def test_crash_is_500_with_cors_header(broken_client, caplog):
    r = broken_client.get("/boom", headers=ORIGIN)
    assert r.status_code == 500
    assert r.json() == {"error": "Something went wrong"}
    assert r.headers["access-control-allow-origin"] == ORIGIN["Origin"]
    assert "secret internal detail" in caplog.text  # real cause is logged


def test_missing_body_field(broken_client):
    r = broken_client.post("/validate", json={})
    assert r.status_code == 400
    assert r.json() == {"error": "phone: field required"}


@pytest.mark.parametrize(
    ("phone", "message"),
    [
        ("123", "Phone must be 10 digits"),
        ("0000000000", "Please enter a real phone number"),
    ],
)
def test_custom_validator_message_is_sent_as_written(broken_client, phone, message):
    r = broken_client.post("/validate", json={"phone": phone})
    assert r.status_code == 400
    assert r.json() == {"error": message}


def test_malformed_json(broken_client):
    r = broken_client.post("/validate", content="{bad", headers={"Content-Type": "application/json"})
    assert r.status_code == 400
    assert r.json() == {"error": "body: JSON decode error"}


@pytest.mark.parametrize("origin", ["http://localhost:5173", "http://127.0.0.1:5173"])
def test_both_vite_origins_allowed(client, origin):
    r = client.get("/", headers={"Origin": origin})
    assert r.headers["access-control-allow-origin"] == origin


def test_other_origins_not_allowed(client):
    r = client.get("/", headers={"Origin": "http://evil.example"})
    assert "access-control-allow-origin" not in r.headers


def test_bookings_router_is_ready_for_b2():
    from app.routers import bookings

    assert bookings.router.prefix == "/api/bookings"
