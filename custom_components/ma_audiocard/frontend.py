"""Frontend registration for Music Assistant Audio Card."""

from __future__ import annotations

import logging

from homeassistant.components.lovelace.const import (
    LOVELACE_DATA,
    MODE_STORAGE,
)
from homeassistant.components.lovelace.resources import (
    ResourceStorageCollection,
)
from homeassistant.core import HomeAssistant


_LOGGER = logging.getLogger(__name__)


RESOURCE_URL = "/ma_audiocard/frontend/ma-audiocard.js"

async def async_register_lovelace_resource(
    hass: HomeAssistant,
) -> None:
    """Register the Music Assistant Audio Card frontend resource."""

    lovelace_data = hass.data.get(
        LOVELACE_DATA
    )

    if lovelace_data is None:
        return

    if lovelace_data.resource_mode != MODE_STORAGE:
        _LOGGER.warning(
            "Lovelace resources are not using storage mode; "
            "add %s manually as a JavaScript module",
            RESOURCE_URL,
        )
        return

    resources = lovelace_data.resources

    if not isinstance(
        resources,
        ResourceStorageCollection,
    ):
        return

    await resources.async_get_info()

    for item in resources.async_items():
        if (
            item.get("url", "")
            .split("?")[0]
            == RESOURCE_URL
        ):
            return

    await resources.async_create_item(
        {
            "res_type": "module",
            "url": RESOURCE_URL,
        }
    )
