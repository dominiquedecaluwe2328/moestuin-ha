"""Fill in plant details with AI (Home Assistant AI Task) and find a photo."""

from __future__ import annotations

import logging
import re
from typing import Any
from urllib.parse import quote

import aiohttp

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import ACTIONS

_LOGGER = logging.getLogger(__name__)

USER_AGENT = "MoestuinHA (Home Assistant integration)"
MONTH_OPTIONS = [str(month) for month in range(1, 13)]

CHOICES: dict[str, list[str]] = {
    "sun": ["full_sun", "partial_shade"],
    "water": ["low", "medium", "high"],
    "feeding": ["light", "medium", "heavy"],
    "soil": ["rich", "loose", "well_drained", "any"],
}

STRUCTURE: dict[str, Any] = {
    "name": {
        "description": "Common name of the plant in the requested language",
        "required": True,
        "selector": {"text": {}},
    },
    **{
        key: {
            "description": f"Best fitting {key} need",
            "required": True,
            "selector": {"select": {"options": options}},
        }
        for key, options in CHOICES.items()
    },
    "min_temp_c": {
        "description": "Lowest air temperature in °C the plant tolerates",
        "required": True,
        "selector": {"number": {"min": -40, "max": 30, "step": 1}},
    },
    "spacing_cm": {
        "description": "Planting distance in cm",
        "required": True,
        "selector": {"number": {"min": 1, "max": 500, "step": 1}},
    },
    **{
        action: {
            "description": f"Months (1-12) to {action.replace('_', ' ')} in the Netherlands/Belgium, empty if not applicable",
            "required": False,
            "selector": {"select": {"options": MONTH_OPTIONS, "multiple": True}},
        }
        for action in ACTIONS
    },
    "wikipedia_title": {
        "description": "Exact title of the Wikipedia article about this plant, in the requested language",
        "required": True,
        "selector": {"text": {}},
    },
}

LANGUAGE_NAMES = {"nl": "Dutch", "en": "English"}


async def async_ai_details(
    hass: HomeAssistant, plant_name: str, language: str, entity_id: str | None
) -> dict[str, Any]:
    """Ask the configured AI for growing details of a plant.

    Raises HomeAssistantError when no AI is available or the answer is unusable.
    """
    if not hass.services.has_service("ai_task", "generate_data"):
        raise HomeAssistantError("No AI Task integration is set up in Home Assistant")
    instructions = (
        f"You are an expert vegetable gardener in the Netherlands and Belgium. "
        f"Give the growing requirements for the garden plant '{plant_name}'. "
        f"Answer in {LANGUAGE_NAMES.get(language, 'Dutch')}. "
        "Use realistic values for a temperate Western European vegetable garden."
    )
    service_data: dict[str, Any] = {
        "task_name": "moestuin plant details",
        "instructions": instructions,
        "structure": STRUCTURE,
    }
    if entity_id:
        service_data["entity_id"] = entity_id
    response = await hass.services.async_call(
        "ai_task", "generate_data", service_data, blocking=True, return_response=True
    )
    data = (response or {}).get("data")
    if not isinstance(data, dict):
        raise HomeAssistantError("The AI did not return plant details")
    return clean_ai_details(data)


def clean_ai_details(data: dict[str, Any]) -> dict[str, Any]:
    """Validate and normalise an AI answer into the garden detail format."""
    details: dict[str, Any] = {}
    for key, options in CHOICES.items():
        value = data.get(key)
        if value in options:
            details[key] = value
    for key in ("min_temp_c", "spacing_cm"):
        try:
            details[key] = int(round(float(data[key])))
        except (KeyError, TypeError, ValueError):
            pass
    for action in ACTIONS:
        raw = data.get(action) or []
        if isinstance(raw, (str, int)):
            raw = [raw]
        months: set[int] = set()
        for item in raw:
            try:
                month = int(item)
            except (TypeError, ValueError):
                continue
            if 1 <= month <= 12:
                months.add(month)
        details[action] = sorted(months)
    for key in ("name", "wikipedia_title"):
        if isinstance(data.get(key), str) and data[key].strip():
            details[key] = data[key].strip()
    return details


def wikipedia_title(name: str) -> str:
    """Turn a crop name like 'Ui (plantuitjes)' into a likely article title."""
    title = re.split(r"[(/]", name, maxsplit=1)[0].strip()
    return title[:1].upper() + title[1:]


async def async_find_photo(
    hass: HomeAssistant, title: str, language: str
) -> tuple[str | None, str | None]:
    """Return (photo url, article url) from Wikipedia, or (None, None)."""
    session = async_get_clientsession(hass)
    url = f"https://{language}.wikipedia.org/api/rest_v1/page/summary/{quote(title.replace(' ', '_'))}"
    try:
        async with session.get(
            url, headers={"User-Agent": USER_AGENT}, timeout=aiohttp.ClientTimeout(total=10)
        ) as resp:
            if resp.status != 200:
                return None, None
            data = await resp.json()
    except (aiohttp.ClientError, TimeoutError, ValueError) as err:
        _LOGGER.debug("No Wikipedia photo for %s: %s", title, err)
        return None, None
    photo = (data.get("thumbnail") or {}).get("source")
    page = ((data.get("content_urls") or {}).get("desktop") or {}).get("page")
    return photo, page
