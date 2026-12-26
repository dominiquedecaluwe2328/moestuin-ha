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

from .climate import DESCRIPTIONS, TEMPERATE
from .const import ACTIONS

_LOGGER = logging.getLogger(__name__)

USER_AGENT = "MoestuinHA/0.12 (Home Assistant integration; https://github.com/dominiquedecaluwe2328/moestuin-ha)"
MONTH_OPTIONS = [str(month) for month in range(1, 13)]

CHOICES: dict[str, list[str]] = {
    "sun": ["full_sun", "partial_shade", "shade"],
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
            "description": f"Months (1-12) to {action.replace('_', ' ')} at the location of this garden, empty if not applicable",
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
    hass: HomeAssistant, plant_name: str, language: str, entity_id: str | None, zone: str = TEMPERATE
) -> dict[str, Any]:
    """Ask the configured AI for growing details of a plant.

    Raises HomeAssistantError when no AI is available or the answer is unusable.
    """
    if not hass.services.has_service("ai_task", "generate_data"):
        raise HomeAssistantError("No AI Task integration is set up in Home Assistant")
    instructions = (
        f"You are an expert vegetable gardener in {DESCRIPTIONS[zone]}. "
        f"Give the growing requirements for the garden plant '{plant_name}'. "
        f"Answer in {LANGUAGE_NAMES.get(language, 'Dutch')}. "
        "Use realistic values for a vegetable garden in that climate."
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


# English Wikipedia articles with a good lead photo, used when the article in the
# user's language has none (or a different title).
PHOTO_TITLES: dict[str, str] = {
    "tomato": "Tomato", "cucumber": "Cucumber", "courgette": "Zucchini", "pumpkin": "Pumpkin",
    "bell_pepper": "Bell pepper", "chili_pepper": "Chili pepper", "eggplant": "Eggplant",
    "lettuce": "Lettuce", "endive": "Endive", "spinach": "Spinach", "rocket": "Eruca vesicaria",
    "lambs_lettuce": "Valerianella locusta", "swiss_chard": "Chard", "kale": "Kale",
    "brussels_sprouts": "Brussels sprout", "broccoli": "Broccoli", "cauliflower": "Cauliflower",
    "cabbage": "Cabbage", "kohlrabi": "Kohlrabi", "radish": "Radish", "carrot": "Carrot",
    "beetroot": "Beetroot", "parsnip": "Parsnip", "celeriac": "Celeriac", "leek": "Leek",
    "onion": "Onion", "shallot": "Shallot", "garlic": "Garlic", "potato": "Potato", "pea": "Pea",
    "snow_pea": "Snow pea", "broad_bean": "Vicia faba", "green_bean": "Green bean",
    "runner_bean": "Phaseolus coccineus", "sweet_corn": "Sweet corn", "strawberry": "Strawberry",
    "rhubarb": "Rhubarb", "asparagus": "Asparagus", "basil": "Basil", "parsley": "Parsley",
    "chives": "Chives", "dill": "Dill", "coriander": "Coriander", "thyme": "Thymus vulgaris",
    "gherkin": "Gherkin", "melon": "Melon", "ground_cherry": "Physalis peruviana",
    "summer_purslane": "Portulaca oleracea", "winter_purslane": "Claytonia perfoliata",
    "turnip": "Turnip", "salsify": "Scorzonera hispanica", "celery": "Celery",
    "leaf_celery": "Celery", "cress": "Garden cress", "alfalfa": "Alfalfa", "fennel": "Fennel",
    "chicory": "Chicory", "red_cabbage": "Red cabbage", "savoy_cabbage": "Savoy cabbage",
    "chinese_cabbage": "Napa cabbage", "onion_seed": "Onion", "spring_onion": "Scallion",
    "chervil": "Chervil", "oregano": "Oregano", "sage": "Salvia officinalis",
    "rosemary": "Rosemary", "mint": "Mentha", "mustard": "Sinapis alba",
    "phacelia": "Phacelia tanacetifolia", "iceberg_lettuce": "Iceberg lettuce", "frisee": "Endive",
}


def photo_candidates(
    title: str, language: str, crop_id: str | None = None, english_name: str | None = None
) -> list[tuple[str, str]]:
    """Return the (language, article) pairs to try for a photo, best first."""
    candidates = [(language, title)]
    if crop_id in PHOTO_TITLES:
        candidates.append(("en", PHOTO_TITLES[crop_id]))
    elif english_name:
        candidates.append(("en", wikipedia_title(english_name)))
    unique: list[tuple[str, str]] = []
    for item in candidates:
        if item not in unique:
            unique.append(item)
    return unique


async def async_find_photo(
    hass: HomeAssistant, candidates: list[tuple[str, str]]
) -> tuple[str | None, str | None]:
    """Return (photo url, article url) from the first Wikipedia article with a photo."""
    session = async_get_clientsession(hass)
    first_page: str | None = None
    for language, title in candidates:
        url = f"https://{language}.wikipedia.org/api/rest_v1/page/summary/{quote(title.replace(' ', '_'))}"
        try:
            async with session.get(
                url, headers={"User-Agent": USER_AGENT}, timeout=aiohttp.ClientTimeout(total=10)
            ) as resp:
                if resp.status != 200:
                    continue
                data = await resp.json()
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            _LOGGER.debug("No Wikipedia photo for %s: %s", title, err)
            continue
        page = ((data.get("content_urls") or {}).get("desktop") or {}).get("page")
        first_page = first_page or page
        if photo := (data.get("thumbnail") or {}).get("source"):
            return photo, first_page
    return None, first_page
