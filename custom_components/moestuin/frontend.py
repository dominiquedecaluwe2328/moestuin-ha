"""Serve the Moestuin dashboard card and load it in the Home Assistant frontend."""

from __future__ import annotations

import json
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant

from .const import DOMAIN

CARD_DIR = Path(__file__).parent / "frontend"
CARD_FILE = "moestuin-card.js"
URL_BASE = f"/{DOMAIN}_static"


async def async_register_card(hass: HomeAssistant) -> None:
    """Serve the card and add it to every dashboard, so no manual resource is needed."""
    manifest = json.loads(
        await hass.async_add_executor_job((Path(__file__).parent / "manifest.json").read_text)
    )
    await hass.http.async_register_static_paths(
        [StaticPathConfig(URL_BASE, str(CARD_DIR), cache_headers=False)]
    )
    # The version in the URL makes browsers fetch the new card after an update.
    add_extra_js_url(hass, f"{URL_BASE}/{CARD_FILE}?v={manifest['version']}")
