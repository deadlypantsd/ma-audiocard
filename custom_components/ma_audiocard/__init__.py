"""Music Assistant Audio Card integration."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .api import MusicAssistantApiClient
from .cleanup import PlaybackCleanupManager
from .const import CONF_TOKEN, CONF_URL, DOMAIN
from .frontend import async_register_lovelace_resource
from .image import MusicAssistantArtworkView
from .websocket import async_register_websocket_commands

FRONTEND_URL = "/ma_audiocard/frontend"
FRONTEND_PATH = Path(__file__).parent / "frontend"


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
) -> bool:
    """Set up Music Assistant Audio Card from a config entry."""

    client = MusicAssistantApiClient(
        hass,
        entry.data[CONF_URL],
        entry.data[CONF_TOKEN],
    )

    domain_data = hass.data.setdefault(
        DOMAIN,
        {
            "clients": {},
            "cleanup_managers": {},
            "websocket_registered": False,
            "frontend_registered": False,
            "image_view_registered": False,
        },
    )

    domain_data["clients"][entry.entry_id] = client

    cleanup_manager = PlaybackCleanupManager(
        hass,
        entry,
    )

    await cleanup_manager.async_start()

    domain_data["cleanup_managers"][
        entry.entry_id
    ] = cleanup_manager

    entry.async_on_unload(
        entry.add_update_listener(
            _async_options_updated
        )
    )

    if not domain_data["websocket_registered"]:
        await async_register_websocket_commands(
            hass
        )

        domain_data["websocket_registered"] = True

    if not domain_data["frontend_registered"]:
        await hass.http.async_register_static_paths(
            [
                StaticPathConfig(
                    FRONTEND_URL,
                    str(FRONTEND_PATH),
                    False,
                )
            ]
        )

        domain_data["frontend_registered"] = True

        await async_register_lovelace_resource(
            hass
        )

    if not domain_data["image_view_registered"]:
        hass.http.register_view(
            MusicAssistantArtworkView
        )

        domain_data["image_view_registered"] = True

    return True


async def _async_options_updated(
    hass: HomeAssistant,
    entry: ConfigEntry,
) -> None:
    """Reload the integration when options change."""

    await hass.config_entries.async_reload(
        entry.entry_id
    )


async def async_unload_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
) -> bool:
    """Unload a Music Assistant Audio Card config entry."""

    domain_data = hass.data.get(
        DOMAIN
    )

    if not domain_data:
        return True

    cleanup_manager = (
        domain_data.get(
            "cleanup_managers",
            {},
        ).pop(
            entry.entry_id,
            None,
        )
    )

    if cleanup_manager is not None:
        await cleanup_manager.async_stop()

    domain_data["clients"].pop(
        entry.entry_id,
        None,
    )

    return True