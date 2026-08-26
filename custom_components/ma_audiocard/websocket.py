"""WebSocket commands for Music Assistant Audio Card."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant

from .api import MusicAssistantApiClient
from .const import (
    CONF_ENABLED_PROVIDERS,
    DOMAIN,
)


def _get_client(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> tuple[str | None, MusicAssistantApiClient | None]:
    """Return the configured Music Assistant client."""

    clients = (
        hass.data.get(
            DOMAIN,
            {},
        ).get(
            "clients",
            {},
        )
    )

    entry_id = msg.get(
        "entry_id"
    )

    if entry_id:
        client = clients.get(
            entry_id
        )

        if client is None:
            connection.send_error(
                msg["id"],
                "entry_not_found",
                "Music Assistant Audio Card config entry not found",
            )

            return None, None

        return entry_id, client

    if not clients:
        connection.send_error(
            msg["id"],
            "not_configured",
            "Music Assistant Audio Card is not configured",
        )

        return None, None

    if len(clients) > 1:
        connection.send_error(
            msg["id"],
            "entry_required",
            "entry_id is required when multiple Music Assistant instances are configured",
        )

        return None, None

    selected_entry_id = next(
        iter(clients)
    )

    return (
        selected_entry_id,
        clients[selected_entry_id],
    )


def _send_request_error(
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
    error: Exception,
) -> None:
    """Send a Music Assistant request failure."""

    connection.send_error(
        msg["id"],
        "ma_request_failed",
        str(error),
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"):
            "ma_audiocard/providers",

        vol.Optional("entry_id"):
            str,
    }
)
@websocket_api.async_response
async def websocket_get_providers(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return configured Music Assistant music providers."""

    entry_id, client = _get_client(
        hass,
        connection,
        msg,
    )

    if (
        entry_id is None or
        client is None
    ):
        return

    try:
        providers = (
            await client.async_get_music_providers()
        )

        config_entry = (
            hass.config_entries.async_get_entry(
                entry_id
            )
        )

        enabled_providers = (
            config_entry.options.get(
                CONF_ENABLED_PROVIDERS
            )
            if config_entry
            else None
        )

        if enabled_providers is not None:
            providers = [
                provider
                for provider in providers
                if provider.get(
                    "instance_id"
                )
                in enabled_providers
            ]

    except Exception as error:
        _send_request_error(
            connection,
            msg,
            error,
        )

        return

    connection.send_result(
        msg["id"],
        providers,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"):
            "ma_audiocard/tracks",

        vol.Required("provider"):
            str,
    }
)
@websocket_api.async_response
async def websocket_get_tracks(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return Music Assistant library tracks."""

    _, client = _get_client(
        hass,
        connection,
        msg,
    )

    if client is None:
        return

    try:
        tracks = await client.async_get_tracks(
            msg["provider"]
        )

    except Exception as error:
        _send_request_error(
            connection,
            msg,
            error,
        )

        return

    connection.send_result(
        msg["id"],
        tracks,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"):
            "ma_audiocard/artists",

        vol.Required("provider"):
            str,
    }
)
@websocket_api.async_response
async def websocket_get_artists(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return Music Assistant library artists."""

    _, client = _get_client(
        hass,
        connection,
        msg,
    )

    if client is None:
        return

    try:
        artists = await client.async_get_artists(
            msg["provider"]
        )

    except Exception as error:
        _send_request_error(
            connection,
            msg,
            error,
        )

        return

    connection.send_result(
        msg["id"],
        artists,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"):
            "ma_audiocard/albums",

        vol.Required("provider"):
            str,
    }
)
@websocket_api.async_response
async def websocket_get_albums(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return Music Assistant library albums."""

    _, client = _get_client(
        hass,
        connection,
        msg,
    )

    if client is None:
        return

    try:
        albums = await client.async_get_albums(
            msg["provider"]
        )

    except Exception as error:
        _send_request_error(
            connection,
            msg,
            error,
        )

        return

    connection.send_result(
        msg["id"],
        albums,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"):
            "ma_audiocard/playlists",

        vol.Required("provider"):
            str,
    }
)
@websocket_api.async_response
async def websocket_get_playlists(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return Music Assistant library playlists."""

    _, client = _get_client(
        hass,
        connection,
        msg,
    )

    if client is None:
        return

    try:
        playlists = (
            await client.async_get_playlists(
                msg["provider"]
            )
        )

    except Exception as error:
        _send_request_error(
            connection,
            msg,
            error,
        )

        return

    connection.send_result(
        msg["id"],
        playlists,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"):
            "ma_audiocard/stations",

        vol.Required("provider"):
            str,
    }
)
@websocket_api.async_response
async def websocket_get_stations(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Return Music Assistant radio stations."""

    _, client = _get_client(
        hass,
        connection,
        msg,
    )

    if client is None:
        return

    try:
        stations = (
            await client.async_get_stations(
                msg["provider"]
            )
        )

    except Exception as error:
        _send_request_error(
            connection,
            msg,
            error,
        )

        return

    connection.send_result(
        msg["id"],
        stations,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"):
            "ma_audiocard/autoplay",

        vol.Required("queue_id"):
            str,

        vol.Required("enabled"):
            bool,
    }
)
@websocket_api.async_response
async def websocket_set_autoplay(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    """Enable or disable Don't Stop the Music."""

    _, client = _get_client(
        hass,
        connection,
        msg,
    )

    if client is None:
        return

    try:
        await client.async_set_autoplay(
            msg["queue_id"],
            msg["enabled"],
        )

    except Exception as error:
        _send_request_error(
            connection,
            msg,
            error,
        )

        return

    connection.send_result(
        msg["id"],
        {
            "queue_id":
                msg["queue_id"],

            "enabled":
                msg["enabled"],
        },
    )


async def async_register_websocket_commands(
    hass: HomeAssistant,
) -> None:
    """Register Music Assistant Audio Card WebSocket commands."""

    commands = (
        websocket_get_providers,
        websocket_get_tracks,
        websocket_get_artists,
        websocket_get_albums,
        websocket_get_playlists,
        websocket_get_stations,
        websocket_set_autoplay,
    )

    for command in commands:
        websocket_api.async_register_command(
            hass,
            command,
        )