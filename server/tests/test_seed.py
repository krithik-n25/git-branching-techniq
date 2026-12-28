import re
from contextlib import closing

from app.database import get_connection
from app.seed import seed


def query(sql):
    with closing(get_connection()) as conn:
        return [dict(row) for row in conn.execute(sql)]


def test_exact_values(client):
    seed()
    flats = client.get("/api/flats").json()
    assert [f["id"] for f in flats] == list(range(1, 21))
    assert [f["flat_no"] for f in flats] == [
        f"A-{floor}0{position}" for floor in range(1, 6) for position in range(1, 5)
    ]
    assert [f["type"] for f in flats] == ["3BHK", "2BHK", "2BHK", "3BHK"] * 5
    assert [f["area_sqft"] for f in flats] == [1650, 1150, 1120, 1600] * 5
    assert [f["price"] for f in flats[:4]] == [6500000, 4300000, 4300000, 6500000]
    assert [f["price"] for f in flats[-4:]] == [7300000, 4900000, 4900000, 7300000]
    assert {f["status"] for f in flats} == {"available"}


def test_demo_books_five_flats():
    seed(demo=True)
    bookings = query("SELECT * FROM bookings")
    booked = query("SELECT id FROM flats WHERE status = 'booked'")
    assert len(bookings) == 5
    assert {b["flat_id"] for b in bookings} == {f["id"] for f in booked}
    for b in bookings:
        assert re.fullmatch(r"\d{10}", b["phone"])
        assert re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ", b["booked_at"])


def test_reseed_resets_everything():
    seed(demo=True)
    seed()
    assert query("SELECT * FROM bookings") == []
    assert len(query("SELECT id FROM flats WHERE status = 'available'")) == 20
    seed(demo=True)
    assert min(b["id"] for b in query("SELECT id FROM bookings")) == 1


def test_summary(capsys):
    seed()
    assert "Seeded 20 flats (20 available, 0 booked)" in capsys.readouterr().out
    seed(demo=True)
    assert "Seeded 20 flats (15 available, 5 booked)" in capsys.readouterr().out
