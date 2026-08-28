"""Playback cleanup for Music Assistant Audio Card."""

from __future__ import annotations

import asyncio

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_STATE_CHANGED
from homeassistant.core import Event, HomeAssistant, State

from .const import (
    CONF_IDLE_TIMEOUT_MINUTES,
    DEFAULT_IDLE_TIMEOUT_MINUTES,
)


class PlaybackCleanupManager:
    """Manage idle Music Assistant queue cleanup."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: ConfigEntry,
    ) -> None:
        """Initialize the cleanup manager."""

        self._hass = hass

        self._idle_timeout_minutes = (
            entry.options.get(
                CONF_IDLE_TIMEOUT_MINUTES,
                DEFAULT_IDLE_TIMEOUT_MINUTES,
            )
        )

        self._idle_timers: dict[
            str,
            asyncio.Task[None],
        ] = {}

        self._unsub_state_listener = None

    @staticmethod
    def _is_music_assistant_player(
        state: State | None,
    ) -> bool:
        """Return whether a state belongs to a Music Assistant player."""

        if state is None:
            return False

        return bool(
            state.attributes.get(
                "mass_player_type"
            )
        )

    async def async_start(self) -> None:
        """Start monitoring Music Assistant player states."""

        self._unsub_state_listener = (
            self._hass.bus.async_listen(
                EVENT_STATE_CHANGED,
                self._async_state_changed,
            )
        )

    async def _async_state_changed(
        self,
        event: Event,
    ) -> None:
        """Handle a Music Assistant player state change."""

        old_state = event.data.get(
            "old_state"
        )

        new_state = event.data.get(
            "new_state"
        )

        if not self._is_music_assistant_player(
            new_state
        ):
            return

        entity_id = new_state.entity_id
        state = new_state.state

        if state == "idle":
            if (
                old_state is not None
                and old_state.state == "idle"
            ):
                return

            if entity_id in self._idle_timers:
                return

            if self._idle_timeout_minutes <= 0:
                return

            self._idle_timers[
                entity_id
            ] = self._hass.async_create_task(
                self._async_idle_timeout(
                    entity_id
                )
            )

            return

        self._cancel_idle_timer(
            entity_id
        )

    def _cancel_idle_timer(
        self,
        entity_id: str,
    ) -> None:
        """Cancel a pending idle timer."""

        task = self._idle_timers.pop(
            entity_id,
            None,
        )

        if task is not None:
            task.cancel()

    async def _async_idle_timeout(
        self,
        entity_id: str,
    ) -> None:
        """Clear the queue after a player remains idle too long."""

        try:
            await asyncio.sleep(
                self._idle_timeout_minutes
                * 60
            )

            state = self._hass.states.get(
                entity_id
            )

            if (
                state is None
                or state.state != "idle"
            ):
                return

            await self._hass.services.async_call(
                "media_player",
                "clear_playlist",
                {
                    "entity_id":
                        entity_id,
                },
                blocking=True,
            )

        except asyncio.CancelledError:
            return

        finally:
            current_task = (
                asyncio.current_task()
            )

            if (
                self._idle_timers.get(
                    entity_id
                )
                is current_task
            ):
                self._idle_timers.pop(
                    entity_id,
                    None,
                )

    async def async_stop(self) -> None:
        """Stop monitoring and cancel pending cleanup timers."""

        if self._unsub_state_listener is not None:
            self._unsub_state_listener()
            self._unsub_state_listener = None

        for task in self._idle_timers.values():
            task.cancel()

        self._idle_timers.clear()