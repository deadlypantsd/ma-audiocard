# Music Assistant Audio Card

A custom Home Assistant integration and Lovelace card for browsing and controlling Music Assistant directly from a Home Assistant dashboard.

Music Assistant Audio Card provides a dashboard-friendly media player and audio browser with support for Music Assistant providers, favorites, playback controls, speaker grouping, and Don't Stop the Music.

## Features

- Music Assistant provider browsing
- Tracks, artists, albums, and playlists
- Radio/station browsing for supported providers
- Favorite media browsing
- Play and Don't Stop the Music controls
- Speaker selection and grouping
- Conflict confirmation before taking over an active speaker
- Secure artwork proxying through Home Assistant
- Configurable provider visibility
- Automatic Lovelace resource registration
- Responsive Home Assistant dashboard card

## Requirements

### Required

- [Home Assistant](https://www.home-assistant.io/)
- [Music Assistant](https://www.music-assistant.io/)
- [Browser Mod](https://github.com/thomasloven/hass-browser_mod)

Browser Mod is required for the audio browser popup and speaker conflict dialogs.

### Recommended

- Browser Mod Popup Idle Timeout

Browser Mod Popup Idle Timeout automatically closes an inactive audio popup after a configurable period. The audio card remains fully functional without it; if it is not installed, automatic popup timeout is simply disabled.
