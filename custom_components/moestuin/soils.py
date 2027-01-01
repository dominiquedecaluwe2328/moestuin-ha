"""Kinds of soil: sand, loam, clay and peat, or a mix the user made.

The user picks the soil of the garden, and for a bed when it is different. The soil changes
how long a bed can do without water, how often plants are fed and which crops do well.
What each soil asks for and how every plant does on it is in data/soils.json, made by
tools/gen_soils.py.
"""

from __future__ import annotations

from dataclasses import dataclass
import json
from pathlib import Path
from typing import TYPE_CHECKING, Any, Final

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback

from .const import DEFAULT_LANGUAGE, DOMAIN, LANGUAGES
from .i18n import pick
from .locations import POT, RAISED

if TYPE_CHECKING:
    from .crops import Crop
    from .garden import Bed, Garden

DATA_FILE = Path(__file__).parent / "data" / "soils.json"

SERVICE_SET_SOIL: Final = "set_soil"
ATTR_SOIL: Final = "soil"

SOILS: Final = ["sand", "loam", "clay", "peat"]
UNKNOWN: Final = "unknown"
# Mixed by the user, such as sand with topsoil and potting soil. What is in it differs per garden,
# so watering and feeding stay normal and we do not judge which crops suit it.
MIXED: Final = "mixed"
GARDEN_SOILS: Final = [*SOILS, MIXED]
# A raised bed that was filled with bought soil: the ground below does not matter there.
POTTING: Final = "potting"
BED_SOILS: Final = [*GARDEN_SOILS, POTTING]

GOOD: Final = "good"
OK: Final = "ok"
POOR: Final = "poor"

# Days between two turns of water or feed, in percent of what is normal.
# Sand holds about half the water that loam and clay hold.
WATER_PERCENT: Final = {"sand": 70, "loam": 100, "clay": 130, "peat": 130}
FEED_PERCENT: Final = {"sand": 75, "loam": 100, "clay": 125, "peat": 125}


@dataclass(frozen=True, slots=True)
class SoilFit:
    """How well a plant grows on one kind of soil, and what helps when that is not good."""

    fit: str  # good, ok or poor
    help: dict[str, str] | None = None  # by language


@dataclass(frozen=True, slots=True)
class Acidity:
    """How acidic the soil may be for a plant, as pH, and what to do about it."""

    low: float
    high: float
    level: dict[str, str]  # in words, by language
    note: dict[str, str]


def _turns(days: int, percent: int) -> int:
    return max(1, (days * percent + 50) // 100)


def water_days(days: int, soil: str | None) -> int:
    """Return how many dry days a bed can take, given what it takes in normal soil."""
    return _turns(days, WATER_PERCENT.get(soil or "", 100))


def feed_days(days: int, soil: str | None) -> int:
    """Return the days between two feeds, given what is normal."""
    return _turns(days, FEED_PERCENT.get(soil or "", 100))


def bed_soil(bed: Bed | None, garden_soil: str | None) -> str | None:
    """Return the soil in a bed: its own, or that of the garden. A pot has potting soil, and so has a raised bed unless told otherwise."""
    if bed is None:
        return garden_soil
    if bed.location == POT:
        return POTTING
    return bed.soil or (POTTING if bed.location == RAISED else garden_soil)


def load_soils(path: Path = DATA_FILE) -> dict[str, Any]:
    """Load the soils with their texts. Blocking: run it in the executor."""
    return json.loads(path.read_text(encoding="utf-8"))


def soil_fits(raw: dict[str, Any]) -> dict[str, dict[str, SoilFit]]:
    """Return, per crop, how well it grows on each kind of soil."""
    profiles = {
        name: {
            soil: SoilFit(fit, raw["help"][profile["help"][soil]] if soil in profile["help"] else None)
            for soil, fit in profile["fit"].items()
        }
        for name, profile in raw["profiles"].items()
    }
    return {crop_id: profiles[name] for crop_id, name in raw["crops"].items()}


def acidities(raw: dict[str, Any]) -> dict[str, Acidity]:
    """Return, per crop, how acidic its soil may be."""
    acidity = raw["acidity"]
    kinds = {
        name: Acidity(kind["low"], kind["high"], acidity["levels"][kind["level"]], acidity["notes"][kind["note"]])
        for name, kind in acidity["kinds"].items()
    }
    return {crop_id: kinds[name] for crop_id, name in acidity["crops"].items()}


def crop_acidity(crop: Crop | None, language: str) -> dict[str, Any] | None:
    """Return how acidic the soil may be for a crop, for the dashboard. None when that is not known."""
    if crop is None or (acidity := crop.acidity) is None:
        return None
    return {
        "low": acidity.low,
        "high": acidity.high,
        "level": pick(acidity.level, language),
        "note": pick(acidity.note, language),
    }


def fits_poorly(crop: Crop, soil: str | None) -> bool:
    """Return whether a crop is a bad choice for this soil."""
    return bool(soil and soil in crop.soils and crop.soils[soil].fit == POOR)


def ground_facts(crop: Crop | None, soil: str | None, language: str) -> dict[str, Any]:
    """Return how a crop does on every soil, and what helps on the soil it stands in."""
    soils = crop_soils(crop, language)
    return {
        "soils": {key: item["fit"] for key, item in soils.items()},
        "ground_help": soils[soil]["help"] if soil in soils else None,
        "acidity": crop_acidity(crop, language),
    }


def crop_soils(crop: Crop | None, language: str) -> dict[str, dict[str, str | None]]:
    """Return how a crop does on every soil, for the dashboard. Empty when that is not known."""
    if crop is None:
        return {}
    return {
        soil: {"fit": item.fit, "help": pick(item.help, language) if item.help else None}
        for soil, item in crop.soils.items()
    }


def describe_soils(raw: dict[str, Any], garden: Garden, language: str) -> dict[str, Any]:
    """Return what every soil asks for, with the choice of the user."""
    return {
        "soil": garden.soil,
        "soils": [
            {"id": soil, **{key: pick(raw["soils"][soil][key], language) for key in ("name", "look", "water", "feeding", "improve", "acidity")}}
            for soil in GARDEN_SOILS
        ],
        "measure": pick(raw["acidity"]["measure"], language),
    }


@callback
def async_register_soils(hass: HomeAssistant) -> None:
    """Register the websocket command."""
    websocket_api.async_register_command(hass, ws_soils)


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/soils", vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES)}
)
@websocket_api.async_response
async def ws_soils(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the kinds of soil."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            raw = await hass.async_add_executor_job(load_soils)
            connection.send_result(msg["id"], describe_soils(raw, entry.runtime_data.garden, msg["language"]))
            return
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
