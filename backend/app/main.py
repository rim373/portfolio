"""Portfolio backend.

Browser  ->  this FastAPI app  ->  Supabase (PostgreSQL)

    GET  /api/health      is the backend up
    GET  /api/portfolio   all page content
    GET  /api/media/NAME  an image or video, read from the private storage bucket
    POST /api/contact     save a contact message

The browser never talks to Supabase and never sees a database key.
"""

import logging
import re
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from starlette.background import BackgroundTask

from .config import PUBLIC_DIR, get_settings
from .database import Database, DatabaseError, MediaNotFound

log = logging.getLogger("portfolio")
settings = get_settings()

MAX_BODY_BYTES = 16_384

# Media: flat file names only, and only these types.
MEDIA_NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]*(\.[A-Za-z0-9_-]+)*")
MEDIA_TYPES = {
    "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp",
    "svg": "image/svg+xml", "mp4": "video/mp4", "webm": "video/webm",
}
BYTE_RANGE = re.compile(r"bytes=\d*-\d*")

# Same policy as the <meta> tag in index.html, plus frame-ancestors (headers only).
CONTENT_SECURITY_POLICY = (
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
    "media-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; "
    "object-src 'none'; frame-ancestors 'none'"
)


# ---------------------------------------------------------------- app
@asynccontextmanager
async def lifespan(app: FastAPI):
    async with httpx.AsyncClient(timeout=8.0) as client:
        app.state.db = Database(settings, client)
        app.state.cache = {"data": None, "at": 0.0}
        app.state.hits = defaultdict(deque)   # visitor address -> times of recent messages
        if not settings.database_ready:
            log.warning("Supabase is not configured: /api/portfolio and /api/contact answer 503.")
        yield


app = FastAPI(
    title="Portfolio API",
    lifespan=lifespan,
    # Interactive docs only in debug mode.
    docs_url="/docs" if settings.debug else None,
    redoc_url=None,
    openapi_url="/openapi.json" if settings.debug else None,
)

if settings.origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.origins,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
        allow_credentials=False,
        max_age=3600,
    )


@app.middleware("http")
async def security(request: Request, call_next):
    # Refuse oversized requests before reading them.
    length = request.headers.get("content-length", "0")
    if not length.isdigit() or int(length) > MAX_BODY_BYTES:
        return JSONResponse({"detail": "Request too large"}, status_code=413)

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path not in ("/docs", "/openapi.json"):
        response.headers.setdefault("Content-Security-Policy", CONTENT_SECURITY_POLICY)
    if request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    if not request.url.path.startswith("/api/"):
        # Website files: the browser checks for a newer version on every visit.
        response.headers["Cache-Control"] = "no-cache"
    return response


# ---------------------------------------------------------------- routes
@app.get("/api/health")
async def health():
    return {"status": "ok", "database_configured": settings.database_ready}


@app.get("/api/portfolio")
async def portfolio(request: Request):
    cache = request.app.state.cache
    if cache["data"] is None or time.monotonic() - cache["at"] > settings.cache_seconds:
        try:
            cache["data"] = await request.app.state.db.get_portfolio()
            cache["at"] = time.monotonic()
        except DatabaseError as error:
            log.error("portfolio: %s", error)
            if cache["data"] is None:
                raise HTTPException(503, "Content is temporarily unavailable") from None
            # Database down: keep serving the last good copy.
    return JSONResponse(cache["data"], headers={"Cache-Control": "public, max-age=60"})


@app.get("/api/media/{name}")
async def media(name: str, request: Request):
    extension = name.rsplit(".", 1)[-1].lower()
    if len(name) > 120 or not MEDIA_NAME.fullmatch(name) or extension not in MEDIA_TYPES:
        raise HTTPException(404, "Not found")
    wanted = request.headers.get("range")
    if wanted and not BYTE_RANGE.fullmatch(wanted):
        wanted = None
    try:
        upstream = await request.app.state.db.open_media(name, wanted)   # Range lets videos seek
    except MediaNotFound:
        raise HTTPException(404, "Not found") from None
    except DatabaseError as error:
        log.error("media: %s", error)
        raise HTTPException(503, "Media is temporarily unavailable") from None

    headers = {
        key: upstream.headers[key]
        for key in ("content-length", "content-range", "etag", "last-modified")
        if key in upstream.headers
    }
    headers["Accept-Ranges"] = "bytes"
    headers["Cache-Control"] = "public, max-age=86400"
    # A file opened on its own can never run scripts or load anything (matters for SVG).
    headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    return StreamingResponse(
        upstream.aiter_bytes(),
        status_code=upstream.status_code,
        media_type=MEDIA_TYPES[extension],   # decided by us, not by the stored file
        headers=headers,
        background=BackgroundTask(upstream.aclose),
    )


class ContactMessage(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    message: str = Field(min_length=10, max_length=2000)
    website: str = Field(default="", max_length=200)   # honeypot: people leave it empty

    @field_validator("name", "email", "message", mode="before")
    @classmethod
    def _strip(cls, value):
        return value.strip() if isinstance(value, str) else value


def too_many_messages(request: Request) -> bool:
    """At most `contact_limit_per_hour` messages per visitor address."""
    hits = request.app.state.hits
    address = request.client.host if request.client else "unknown"
    now = time.monotonic()
    recent = hits[address]
    while recent and now - recent[0] > 3600:
        recent.popleft()
    if len(recent) >= settings.contact_limit_per_hour:
        return True
    recent.append(now)
    if len(hits) > 10_000:   # keep memory bounded
        hits.clear()
    return False


@app.post("/api/contact", status_code=201)
async def contact(body: ContactMessage, request: Request):
    if body.website:
        return {"ok": True}   # a bot filled the hidden field: pretend, store nothing
    if too_many_messages(request):
        raise HTTPException(429, "Too many messages. Please try again later.")
    try:
        await request.app.state.db.insert_message(body.name, body.email, body.message)
    except DatabaseError as error:
        log.error("contact: %s", error)
        raise HTTPException(503, "The message could not be saved") from None
    return {"ok": True}


# ---------------------------------------------------------------- website
# Declared last so /api/... routes win. Only files inside "public" can be served.
if settings.serve_frontend and PUBLIC_DIR.is_dir():
    app.mount("/", StaticFiles(directory=PUBLIC_DIR, html=True), name="site")
