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

## Installation

### HACS

Until Music Assistant Audio Card is available in the default HACS repository list, it can be installed as a custom repository.

1. Open HACS in Home Assistant.
2. Open the menu and select **Custom repositories**.
3. Add this repository:
   `https://github.com/deadlypantsd/ma-audiocard`
4. Select **Integration** as the repository type.
5. Install **Music Assistant Audio Card**.
6. Restart Home Assistant.

### Manual installation

Copy:

`custom_components/ma_audiocard`

from this repository into:

`/config/custom_components/ma_audiocard`

Restart Home Assistant after copying the files.

### Configure the integration

After installation:

1. Open **Settings → Devices & services**.
2. Select **Add Integration**.
3. Search for **Music Assistant Audio Card**.
4. Enter the URL of your Music Assistant server.
5. Enter a valid Music Assistant authorization token.
6. Complete setup.

Music Assistant Audio Card currently supports one Music Assistant server per Home Assistant installation.

### Select music providers

Open **Settings → Devices & services → Music Assistant Audio Card → Configure** to choose which Music Assistant providers are shown by the card.

Provider availability is discovered directly from your Music Assistant server.
