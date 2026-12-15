"""Serve the Moestuin dashboard card and load it in the Home Assistant frontend."""

from __future__ import annotations

import json
from pathlib import Path

from homeassistant.components import panel_custom
from homeassistant.components.frontend import add_extra_js_url, async_remove_panel
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN

CARD_DIR = Path(__file__).parent / "frontend"
CARD_FILE = "moestuin-card.js"
PANEL_FILE = "moestuin-panel.js"
PANEL_URL_PATH = DOMAIN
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
    version = manifest["version"]
    add_extra_js_url(hass, f"{URL_BASE}/{CARD_FILE}?v={version}")
    hass.data[f"{DOMAIN}_version"] = version


async def async_register_app_panel(hass: HomeAssistant, title: str) -> None:
    """Add Moestuin as an app in the Home Assistant sidebar."""
    version = hass.data.get(f"{DOMAIN}_version", "0")
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name="moestuin-panel",
        sidebar_title=title,
        sidebar_icon="mdi:sprout",
        module_url=f"{URL_BASE}/{PANEL_FILE}?v={version}",
        require_admin=False,
    )


@callback
def async_remove_app_panel(hass: HomeAssistant) -> None:
    """Remove the sidebar app."""
    async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
