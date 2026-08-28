# Music Assistant Audio Card

A custom Home Assistant integration and Lovelace card for browsing and controlling Music Assistant directly from a Home Assistant dashboard.

Music Assistant Audio Card provides a dashboard-friendly media player and audio browser with support for Music Assistant providers, favorites, playback controls, speaker grouping, and Don't Stop the Music.

## Features

- Music Assistant provider browsing
- Tracks, artists, albums, and playlists
- Radio/station browsing for supported providers
- Favorite media browsing
- Play and Don't Stop the Music controls
- Optional automatic cleanup of idle Music Assistant queues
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

### Tested music providers

Music Assistant Audio Card is designed to work with Music Assistant music providers generally, but provider behavior may vary.

Currently tested providers:

- TIDAL
- SiriusXM

Other Music Assistant providers may work but have not yet been verified.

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

### Configure options

Open **Settings → Devices & services → Music Assistant Audio Card → Configure** to configure the card.

#### Music providers

Choose which Music Assistant providers are shown by the card.

Provider availability is discovered directly from your Music Assistant server.

#### Idle queue timeout

Optionally clear a Music Assistant player's queue after it has remained idle for a configured amount of time.

Available timeout settings are:

- Disabled (default)
- 1 minute
- 5 minutes
- 10 minutes
- 15 minutes
- 30 minutes
- 1 hour
- 2 hours
- 4 hours

If playback resumes before the timeout expires, the pending queue cleanup is cancelled.

## Usage

The integration automatically registers the frontend resource when Home Assistant is using Lovelace storage mode.

Add the card to a dashboard using:

```yaml
type: custom:ma-audiocard
entity: media_player.your_music_assistant_player
```

Replace `media_player.your_music_assistant_player` with the Music Assistant player you want the card to control.

### Example

```yaml
type: custom:ma-audiocard
entity: media_player.living_room
```

Tapping the audio controls opens the Music Assistant browser, where media can be selected from the providers enabled in the integration's configuration.

### YAML-mode Lovelace resources

If Home Assistant is configured to manage Lovelace resources in YAML mode, the frontend resource cannot be registered automatically.

Add the Music Assistant Audio Card JavaScript module to your Lovelace resources manually using:

```yaml
resources:
  - url: /ma_audiocard/frontend/ma-audiocard.js
    type: module
```

Restart Home Assistant and refresh the browser after adding the resource.

## Browser Mod

Music Assistant Audio Card uses Browser Mod for its audio browser popup and speaker conflict dialogs.

Browser Mod must be installed and configured before using the popup controls. If Browser Mod is unavailable, the card will log an error to the browser console rather than attempting to open the popup.

### Popup idle timeout

Automatic popup closing is provided by the optional **Browser Mod Popup Idle Timeout** custom card.

When installed, the Music Assistant audio popup automatically closes after 15 seconds without interaction.

If Browser Mod Popup Idle Timeout is not installed:

- Music Assistant Audio Card continues to function normally.
- The audio popup remains open until it is closed manually.
- A warning is written to the browser console once per page load.

No additional Music Assistant Audio Card configuration is required to enable the timeout. If the optional card is detected, it is used automatically.
