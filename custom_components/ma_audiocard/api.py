"""Music Assistant API client for Music Assistant Audio Card."""

from __future__ import annotations

from typing import Any

import aiohttp
from aiohttp import web

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession


class MusicAssistantApiClient:
    """Small async client for the Music Assistant HTTP API."""

    def __init__(
        self,
        hass: HomeAssistant,
        url: str,
        token: str,
    ) -> None:
        """Initialize the client."""

        self._url = url.rstrip("/")
        self._token = token
        self._session = async_get_clientsession(hass)

    async def async_command(
        self,
        command: str,
        args: dict[str, Any] | None = None,
    ) -> Any:
        """Send a command to Music Assistant."""

        async with self._session.post(
            f"{self._url}/api",
            headers={
                "Authorization": f"Bearer {self._token}",
                "Content-Type": "application/json",
            },
            json={
                "message_id": "ma_audiocard",
                "command": command,
                "args": args or {},
            },
            timeout=aiohttp.ClientTimeout(total=15),
        ) as response:
            response.raise_for_status()
            payload = await response.json()

        if isinstance(payload, dict):
            if "error_code" in payload:
                raise RuntimeError(
                    payload.get(
                        "details",
                        "Music Assistant returned an API error",
                    )
                )

            if "result" in payload:
                return payload["result"]

        return payload

    async def async_get_music_providers(
        self,
    ) -> list[dict[str, Any]]:
        """Return enabled Music Assistant music providers."""

        result = await self.async_command(
            "config/providers",
            {
                "provider_type": "music",
            },
        )

        if not isinstance(result, list):
            return []

        return [
            provider
            for provider in result
            if provider.get(
                "enabled",
                True,
            )
        ]

    async def async_get_tracks(
        self,
        provider: str,
    ) -> list[dict[str, Any]]:
        """Return Music Assistant library tracks for a provider."""

        result = await self.async_command(
            "music/tracks/library_items",
            {
                "provider": provider,
                "favorite": True,
                "limit": 500,
                "offset": 0,
                "order_by": "sort_name",
            },
        )

        return result if isinstance(result, list) else []

    async def async_get_artists(
        self,
        provider: str,
    ) -> list[dict[str, Any]]:
        """Return Music Assistant library artists for a provider."""

        result = await self.async_command(
            "music/artists/library_items",
            {
                "provider": provider,
                "limit": 500,
                "offset": 0,
                "order_by": "sort_name",
            },
        )

        return result if isinstance(result, list) else []

    async def async_get_albums(
        self,
        provider: str,
    ) -> list[dict[str, Any]]:
        """Return Music Assistant library albums for a provider."""

        result = await self.async_command(
            "music/albums/library_items",
            {
                "provider": provider,
                "limit": 500,
                "offset": 0,
                "order_by": "sort_name",
            },
        )

        return result if isinstance(result, list) else []

    async def async_get_playlists(
        self,
        provider: str,
    ) -> list[dict[str, Any]]:
        """Return Music Assistant library playlists for a provider."""

        result = await self.async_command(
            "music/playlists/library_items",
            {
                "provider": provider,
                "limit": 500,
                "offset": 0,
                "order_by": "sort_name",
            },
        )

        return result if isinstance(result, list) else []

    async def async_get_stations(
        self,
        provider: str,
    ) -> list[dict[str, Any]]:
        """Return Music Assistant radio stations for a provider."""

        result = await self.async_command(
            "music/radios/library_items",
            {
                "provider": provider,
                "limit": 500,
                "offset": 0,
                "order_by": "sort_name",
            },
        )

        return result if isinstance(result, list) else []

    async def async_set_autoplay(
        self,
        queue_id: str,
        enabled: bool,
    ) -> None:
        """Enable or disable Don't Stop the Music for a queue."""

        await self.async_command(
            "player_queues/autoplay",
            {
                "queue_id": queue_id,
                "autoplay_enabled": enabled,
            },
        )
        
    async def async_get_image(
        self,
        proxy_id: str,
    ) -> web.Response:
        """Fetch artwork from Music Assistant."""

        async with self._session.get(
            f"{self._url}/imageproxy/{proxy_id}",
            params={
                "size": 0,
            },
            headers={
                "Authorization": f"Bearer {self._token}",
            },
            timeout=aiohttp.ClientTimeout(total=15),
        ) as response:
            response.raise_for_status()

            content = await response.read()

            return web.Response(
                body=content,
                content_type=response.content_type,
                headers={
                    "Cache-Control": "public, max-age=86400",
                },
            )