"""Constants for the Music Assistant Audio Card integration."""

DOMAIN = "ma_audiocard"
DEFAULT_NAME = "Music Assistant Audio Card"

CONF_URL = "url"
CONF_TOKEN = "token"

CONF_ENABLED_PROVIDERS = "enabled_providers"

DEFAULT_EXCLUDED_PROVIDER_DOMAINS = frozenset({
    "builtin",
    "radiobrowser",
    "ambient_sounds",
})