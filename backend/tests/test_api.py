"""API tests. Supabase is replaced by a fake, so no network and no keys are needed."""

import pytest
from fastapi.testclient import TestClient

from app.database import DatabaseError, MediaNotFound
from app.main import app

GOOD = {"name": "Ada", "email": "ada@example.com", "message": "Hello, I would like to talk."}


class FakeDatabase:
    def __init__(self):
        self.messages = []
        self.down = False

    async def get_portfolio(self):
        if self.down:
            raise DatabaseError("down")
        return {"profile": {"name": "Rim Barnat"}, "projects": []}

    async def open_media(self, name, byte_range):
        if name != "diagram.svg":
            raise MediaNotFound(name)
        return FakeStream(b"<svg/>")

    async def insert_message(self, name, email, message):
        if self.down:
            raise DatabaseError("down")
        self.messages.append((name, email, message))


class FakeStream:
    status_code = 200

    def __init__(self, body):
        self.body = body
        self.headers = {"content-length": str(len(body))}

    async def aiter_bytes(self):
        yield self.body

    async def aclose(self):
        pass


@pytest.fixture
def api():
    with TestClient(app) as client:
        app.state.db = FakeDatabase()
        yield client


def test_health(api):
    assert api.get("/api/health").json()["status"] == "ok"


def test_portfolio_is_served_and_cached(api):
    assert api.get("/api/portfolio").json()["profile"]["name"] == "Rim Barnat"
    app.state.db.down = True   # database goes down: the cached copy is still served
    assert api.get("/api/portfolio").status_code == 200


def test_portfolio_503_when_database_down_and_no_cache(api):
    app.state.db.down = True
    response = api.get("/api/portfolio")
    assert response.status_code == 503
    assert "down" not in response.text   # internal error text is not leaked


def test_contact_saves_message(api):
    assert api.post("/api/contact", json=GOOD).status_code == 201
    assert app.state.db.messages == [("Ada", "ada@example.com", GOOD["message"])]


@pytest.mark.parametrize("change", [
    {"name": ""}, {"email": "not-an-email"}, {"message": "short"},
    {"message": "x" * 2001}, {"name": "x" * 101},
])
def test_contact_rejects_bad_input(api, change):
    assert api.post("/api/contact", json={**GOOD, **change}).status_code == 422
    assert app.state.db.messages == []


def test_honeypot_stores_nothing(api):
    assert api.post("/api/contact", json={**GOOD, "website": "http://spam"}).status_code == 201
    assert app.state.db.messages == []


def test_rate_limit(api):
    codes = [api.post("/api/contact", json=GOOD).status_code for _ in range(7)]
    assert codes == [201] * 5 + [429] * 2
    assert len(app.state.db.messages) == 5


def test_oversized_request_refused(api):
    assert api.post("/api/contact", json={**GOOD, "message": "x" * 20_000}).status_code == 413


def test_security_headers(api):
    headers = api.get("/api/health").headers
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["x-frame-options"] == "DENY"
    assert "frame-ancestors 'none'" in headers["content-security-policy"]


def test_docs_are_off_by_default(api):
    assert api.get("/openapi.json").status_code == 404
    assert api.get("/docs").status_code == 404


def test_cannot_escape_public_folder(api):
    for path in ("/../backend/.env", "/%2e%2e/backend/.env", "/..%2fbackend%2f.env"):
        response = api.get(path)
        assert response.status_code in (400, 404)


def test_media_is_served_with_safe_headers(api):
    response = api.get("/api/media/diagram.svg")
    assert response.status_code == 200 and response.content == b"<svg/>"
    assert response.headers["content-type"] == "image/svg+xml"
    assert "sandbox" in response.headers["content-security-policy"]


@pytest.mark.parametrize("name", [
    "missing.png", "notes.txt", "page.html", ".env", "..%2f..%2fbackend%2f.env", "a/b.png", "x" * 130 + ".png",
])
def test_media_rejects_bad_names(api, name):
    assert api.get(f"/api/media/{name}").status_code == 404


def test_secret_key_is_cleaned_of_pasted_whitespace():
    from app.config import Settings

    settings = Settings(supabase_secret_key=' "sb_secret_abc-123"\r\n')
    assert settings.supabase_secret_key == "sb_secret_abc-123"
