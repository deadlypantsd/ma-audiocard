"""Config flow for Music Assistant Audio Card."""

from __future__ import annotations

import logging
from typing import Any

import aiohttp
import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.data_entry_flow import FlowResult
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .api import MusicAssistantApiClient
from .const import (
    CONF_ENABLED_PROVIDERS,
    CONF_IDLE_TIMEOUT_MINUTES,
    CONF_TOKEN,
    CONF_URL,
    DEFAULT_EXCLUDED_PROVIDER_DOMAINS,
    DEFAULT_IDLE_TIMEOUT_MINUTES,
    DEFAULT_NAME,
    DOMAIN,
)


_LOGGER = logging.getLogger(__name__)


class MusicAssistantAudioCardConfigFlow(
    config_entries.ConfigFlow,
    domain=DOMAIN,
):
    """Handle a config flow for Music Assistant Audio Card."""

    VERSION = 1

    async def async_step_user(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Handle the initial configuration step."""

        errors: dict[str, str] = {}

        if self._async_current_entries():
            return self.async_abort(
                reason="single_instance_allowed"
            )

        if user_input is not None:
            url = (
                user_input[CONF_URL]
                .strip()
                .rstrip("/")
            )

            token = (
                user_input[CONF_TOKEN]
                .strip()
            )

            try:
                await self._async_validate_connection(
                    url,
                    token,
                )

            except aiohttp.ClientResponseError as error:
                if error.status in (401, 403):
                    errors["base"] = "invalid_auth"
                else:
                    errors["base"] = "cannot_connect"

            except (
                aiohttp.ClientConnectionError,
                aiohttp.ServerTimeoutError,
            ):
                errors["base"] = "cannot_connect"

            except Exception:
                _LOGGER.exception(
                    "Unexpected error while connecting to Music Assistant"
                )

                errors["base"] = "unknown"

            else:
                await self.async_set_unique_id(
                    url
                )

                self._abort_if_unique_id_configured()

                return self.async_create_entry(
                    title=DEFAULT_NAME,
                    data={
                        CONF_URL: url,
                        CONF_TOKEN: token,
                    },
                )

        data_schema = vol.Schema(
            {
                vol.Required(
                    CONF_URL,
                    default=(
                        user_input.get(
                            CONF_URL,
                            "",
                        )
                        if user_input
                        else ""
                    ),
                ): str,

                vol.Required(
                    CONF_TOKEN,
                    default=(
                        user_input.get(
                            CONF_TOKEN,
                            "",
                        )
                        if user_input
                        else ""
                    ),
                ): str,
            }
        )

        return self.async_show_form(
            step_id="user",
            data_schema=data_schema,
            errors=errors,
        )

    async def _async_validate_connection(
        self,
        url: str,
        token: str,
    ) -> None:
        """Validate the Music Assistant connection."""

        session = async_get_clientsession(
            self.hass
        )

        async with session.post(
            f"{url}/api",
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            json={
                "message_id": "ma_audiocard_config_test",
                "command": "config/providers",
                "args": {
                    "provider_type": "music",
                },
            },
            timeout=aiohttp.ClientTimeout(
                total=10
            ),
        ) as response:
            response.raise_for_status()

            payload = await response.json()

            if "error_code" in payload:
                raise ValueError(
                    payload.get(
                        "details",
                        "Music Assistant returned an API error",
                    )
                )

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> config_entries.OptionsFlow:
        """Create the options flow."""

        return MusicAssistantAudioCardOptionsFlow(
            config_entry
        )


class MusicAssistantAudioCardOptionsFlow(
    config_entries.OptionsFlow
):
    """Handle Music Assistant Audio Card options."""

    def __init__(
        self,
        config_entry: config_entries.ConfigEntry,
    ) -> None:
        """Initialize options flow."""

        self._config_entry = config_entry

    async def async_step_init(
        self,
        user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Manage Music Assistant Audio Card options."""

        client = MusicAssistantApiClient(
            self.hass,
            self._config_entry.data[CONF_URL],
            self._config_entry.data[CONF_TOKEN],
        )

        try:
            providers = (
                await client.async_get_music_providers()
            )

        except Exception:
            _LOGGER.exception(
                "Unable to retrieve Music Assistant providers"
            )

            return self.async_abort(
                reason="cannot_connect"
            )

        provider_options: dict[str, str] = {}

        for provider in providers:
            instance_id = provider.get(
                "instance_id"
            )

            if not instance_id:
                continue

            values = provider.get(
                "values",
                {}
            )

            name = (
                values.get("name")
                or provider.get("name")
                or provider.get("domain")
                or instance_id
            )

            provider_options[
                instance_id
            ] = name

        if user_input is not None:
            return self.async_create_entry(
                title="",
                data={
                    CONF_ENABLED_PROVIDERS:
                        user_input.get(
                            CONF_ENABLED_PROVIDERS,
                            [],
                        ),

                    CONF_IDLE_TIMEOUT_MINUTES:
                        user_input.get(
                            CONF_IDLE_TIMEOUT_MINUTES,
                            DEFAULT_IDLE_TIMEOUT_MINUTES,
                        ),
                },
            )

        configured = (
            self._config_entry.options.get(
                CONF_ENABLED_PROVIDERS
            )
        )

        if configured is None:
            configured = [
                provider.get(
                    "instance_id"
                )
                for provider in providers
                if (
                    provider.get(
                        "instance_id"
                    )
                    and provider.get(
                        "domain",
                        "",
                    ).lower()
                    not in
                    DEFAULT_EXCLUDED_PROVIDER_DOMAINS
                )
            ]

        idle_timeout = (
            self._config_entry.options.get(
                CONF_IDLE_TIMEOUT_MINUTES,
                DEFAULT_IDLE_TIMEOUT_MINUTES,
            )
        )

        timeout_options = {
            0: "Disabled",
            1: "1 minute",
            5: "5 minutes",
            10: "10 minutes",
            15: "15 minutes",
            30: "30 minutes",
            60: "1 hour",
            120: "2 hours",
            240: "4 hours",
        }

        schema = vol.Schema(
            {
                vol.Optional(
                    CONF_ENABLED_PROVIDERS,
                    default=configured,
                ): cv.multi_select(
                    provider_options
                ),
                vol.Optional(
                    CONF_IDLE_TIMEOUT_MINUTES,
                    default=idle_timeout,
                ): vol.In(
                    timeout_options
                ),
            }
        )

        return self.async_show_form(
            step_id="init",
            data_schema=schema,
        )