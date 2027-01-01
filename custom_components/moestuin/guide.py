"""The plant encyclopedia: look up every plant and variety Harvestino knows.

The card reads it over the websocket when the encyclopedia is opened. The list is too
large for entity attributes, which are sent to every open dashboard.
"""

from __future__ import annotations

from typing import Any
import unicodedata
from weakref import WeakKeyDictionary

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback

from .const import ACTION_HARVEST, ACTIONS, DEFAULT_LANGUAGE, DOMAIN, LANGUAGES
from .crops import Crop, CropDatabase, Variety
from .data import MoestuinData
from .garden import crop_details
from .pruning import PRUNING_JOBS
from .soils import crop_acidity, crop_soils
from .i18n import pick

GROUP_OF_CROP = {"tomato": "tomato", "potato": "potato"}


@callback
def async_register_guide(hass: HomeAssistant) -> None:
    """Register the websocket commands."""
    websocket_api.async_register_command(hass, ws_guide_list)
    websocket_api.async_register_command(hass, ws_guide_plant)


def _loaded(hass: HomeAssistant) -> MoestuinData | None:
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            return entry.runtime_data
    return None


def _search_names(crop: Crop, variety: Variety | None) -> str:
    """Return the other names a plant can be found by, in every language."""
    if variety:
        return " ".join([*variety.names.values(), *variety.aliases]).casefold()
    return " ".join([*crop.names.values(), *crop.aliases, crop.latin]).casefold()


def _groups(crop: Crop, variety: Variety | None) -> list[str]:
    if not variety:
        return list(crop.groups)
    if crop.id in GROUP_OF_CROP:
        return [GROUP_OF_CROP[crop.id]]
    # The flowers of a pumpkin are edible, but 150 pumpkins would hide the real flowers.
    rest = [group for group in crop.groups if group != "flower"]
    return rest if set(rest) - {"support"} else list(crop.groups)


def _summary(crop: Crop, variety: Variety | None, language: str) -> dict[str, Any]:
    details = variety.details if variety else {}
    return {
        "id": variety.id if variety else crop.id,
        "crop_id": crop.id,
        "name": (variety or crop).name(language),
        "latin": crop.latin,
        "type": variety.type(language) if variety else None,
        "groups": _groups(crop, variety),
        "icon": crop.icon or crop.id,
        "main": not (variety or crop).extended,
        "season": details.get("season"),  # only potatoes, strawberries and spinach, see gen_varieties.py
        "sun": details.get("sun", crop.sun),
        "months": {
            action: [] if action == ACTION_HARVEST and crop.pick else list(details.get(action, crop.months(action)))
            for action in ACTIONS
        },
        "pick": crop.pick,
        "eaten": crop.eaten,
        "caution": "caution" in crop.tips,
        "search": _search_names(crop, variety),
    }


def _sort_key(name: str) -> str:
    """Sort without accents, so that Épinard comes after Endive and not after Zucchini."""
    return unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().casefold()


# The lists that were built, per language. The crops do not change while they are loaded,
# and a reload makes a new CropDatabase, so the old lists go with the old one.
_LISTS: WeakKeyDictionary[CropDatabase, dict[str, list[dict[str, Any]]]] = WeakKeyDictionary()


def cached_guide_list(crops: CropDatabase, language: str) -> list[dict[str, Any]]:
    """Return the list for the encyclopedia, built once per language. Blocking the first time."""
    lists = _LISTS.setdefault(crops, {})
    if language not in lists:
        lists[language] = guide_list(crops, language)
    return lists[language]


def guide_list(crops: CropDatabase, language: str) -> list[dict[str, Any]]:
    """Return a short entry for every plant and variety, sorted by name."""
    entries = [_summary(crop, None, language) for crop in crops.all_crops]
    entries.extend(
        _summary(crop, variety, language)
        for variety in crops.all_varieties
        if (crop := crops.get(variety.crop_id))
    )
    return sorted(entries, key=lambda item: _sort_key(item["name"]))


def guide_plant(crops: CropDatabase, plant_id: str, language: str) -> dict[str, Any] | None:
    """Return everything known about one plant or variety."""
    variety = None
    if (crop := crops.get(plant_id)) is None:
        if (variety := crops.variety(plant_id)) is None or (crop := crops.get(variety.crop_id)) is None:
            return None
    details = crop_details(crop, variety)
    details.pop("variety_type", None)
    details.pop("icon", None)
    details.pop("after")
    if crop.pick:  # herbs that stay for years have no harvest period
        details[ACTION_HARVEST] = []
    tips = {key: pick(value, language) for key, value in details.pop("tips").items()}

    def names(ids: list[str]) -> list[dict[str, str]]:
        return [{"id": i, "name": other.name(language)} for i in ids if (other := crops.get(i))]

    return {
        **_summary(crop, variety, language),
        **details,
        "tips": tips,
        "soils": crop_soils(crop, language),
        "acidity": crop_acidity(crop, language),
        "expert_source": crop.expert_source,
        "region": crops.zone,
        "friends": names(crops.friends(crop.id)),
        "enemies": names(crops.enemies(crop.id)),
    }


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/guide/list", vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES)}
)
@websocket_api.async_response
async def ws_guide_list(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send the short list of all plants."""
    if (data := _loaded(hass)) is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
        return
    # Thousands of plants: build the list once per language, and not in the event loop.
    plants = await hass.async_add_executor_job(cached_guide_list, data.crops, msg["language"])
    connection.send_result(msg["id"], {"plants": plants})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "moestuin/guide/plant",
        vol.Required("plant_id"): str,
        vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES),
    }
)
@callback
def ws_guide_plant(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send all details of one plant."""
    data = _loaded(hass)
    plant = guide_plant(data.crops, msg["plant_id"], msg["language"]) if data else None
    if data is None or plant is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Unknown plant")
        return
    pruning = any(job in PRUNING_JOBS for job, _ in data.jobs.rules_for(plant["crop_id"]))
    connection.send_result(
        msg["id"],
        {**plant, "garden_soil": data.garden.soil, "shop_url": data.shop_url(plant["name"]), "pruning": pruning},
    )
