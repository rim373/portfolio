"""The only three things the backend ever does with Supabase."""

import httpx

from .config import Settings


MEDIA_BUCKET = "portfolio-media"   # private Supabase Storage bucket


class DatabaseError(Exception):
    pass


class MediaNotFound(Exception):
    pass


class Database:
    def __init__(self, settings: Settings, client: httpx.AsyncClient):
        self._ready = settings.database_ready
        self._client = client
        self._rest = f"{settings.supabase_url}/rest/v1"
        self._media = f"{settings.supabase_url}/storage/v1/object/authenticated/{MEDIA_BUCKET}"
        self._headers = {
            "apikey": settings.supabase_secret_key,
            "Authorization": f"Bearer {settings.supabase_secret_key}",
            "Content-Type": "application/json",
        }

    async def _post(self, path: str, body: dict, extra: dict | None = None) -> httpx.Response:
        if not self._ready:
            raise DatabaseError("Supabase is not configured")
        try:
            response = await self._client.post(
                f"{self._rest}/{path}", json=body, headers={**self._headers, **(extra or {})}
            )
        except httpx.HTTPError as error:
            raise DatabaseError(f"Supabase unreachable: {type(error).__name__}") from error
        if response.status_code >= 400:
            # Supabase details stay in the server log; they are never shown to visitors.
            raise DatabaseError(f"Supabase answered {response.status_code}: {response.text[:200]}")
        return response

    async def get_portfolio(self) -> dict:
        """All page content in one call (SQL function get_portfolio)."""
        data = (await self._post("rpc/get_portfolio", {})).json()
        if not isinstance(data, dict) or not data.get("profile"):
            raise DatabaseError("Portfolio content is empty")
        return data

    async def insert_message(self, name: str, email: str, message: str) -> None:
        await self._post(
            "messages",
            {"name": name, "email": email, "message": message},
            {"Prefer": "return=minimal"},
        )

    async def open_media(self, name: str, byte_range: str | None) -> httpx.Response:
        """Open an image or video from the private bucket as a stream. The caller closes it."""
        if not self._ready:
            raise DatabaseError("Supabase is not configured")
        headers = {"apikey": self._headers["apikey"], "Authorization": self._headers["Authorization"]}
        if byte_range:
            headers["Range"] = byte_range
        try:
            request = self._client.build_request("GET", f"{self._media}/{name}", headers=headers)
            response = await self._client.send(request, stream=True)
        except httpx.HTTPError as error:
            raise DatabaseError(f"Supabase unreachable: {type(error).__name__}") from error
        if response.status_code in (400, 404):
            await response.aclose()
            raise MediaNotFound(name)
        if response.status_code >= 400:
            await response.aclose()
            raise DatabaseError(f"Supabase storage answered {response.status_code}")
        return response
