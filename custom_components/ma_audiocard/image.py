"""Artwork proxy for Music Assistant Audio Card."""

from __future__ import annotations

from aiohttp import web

from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant

from .const import DOMAIN


class MusicAssistantArtworkView(HomeAssistantView):
    """Proxy Music Assistant artwork through Home Assistant."""

    url = "/api/ma_audiocard/image/{proxy_id}"
    name = "api:ma_audiocard:image"
    requires_auth = True

    async def get(
        self,
        request: web.Request,
        proxy_id: str,
    ) -> web.StreamResponse:
        """Return artwork from Music Assistant."""

        hass: HomeAssistant = request.app["hass"]

        clients = hass.data.get(
            DOMAIN,
            {},
        ).get(
            "clients",
            {},
        )

        if len(clients) == 0:
            raise web.HTTPServiceUnavailable(
                text="Music Assistant Audio Card is not configured"
            )

        if len(clients) > 1:
            raise web.HTTPBadRequest(
                text="Multiple Music Assistant instances are configured"
            )

        client = next(
            iter(clients.values())
        )

        return await client.async_get_image(
            proxy_id
        )