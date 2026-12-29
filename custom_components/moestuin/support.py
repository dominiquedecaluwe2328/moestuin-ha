"""Plants that support other plants: flowers you grow for what they do, and crops that help each other."""

from __future__ import annotations

from datetime import date
from pathlib import Path
from typing import TYPE_CHECKING, Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.util import dt as dt_util

from .const import DEFAULT_LANGUAGE, DOMAIN, LANGUAGES
from .i18n import Translations, load_data, pick
from .pests import helpers

if TYPE_CHECKING:
    from .data import MoestuinData

DATA_FILE = Path(__file__).parent / "data" / "support.json"


def load_support(language: str | None = None) -> dict[str, Any]:
    """Load the list. Blocking: run it in the executor."""
    return load_data(DATA_FILE, Translations.load(language) if language else None)


def _own_crops(data: MoestuinData, today: date) -> list[str]:
    """Return the crops in the garden and in the year plan, once each."""
    ids = [plant.crop_id for plant in data.garden.growing if plant.crop_id]
    if plan := data.year_plans.current(today):
        ids.extend(block.crop_id for block in plan.blocks)
    return [crop_id for crop_id in dict.fromkeys(ids) if data.crops.get(crop_id)]


def describe_support(raw: dict[str, Any], data: MoestuinData, today: date, language: str) -> dict[str, Any]:
    """Return what every supporting plant is good for.

    A goal is a pest, a disease or something good for the garden. It is `own` when a crop in this
    garden or its year plan needs it. Helpers that are bad neighbours of all of those are left out.
    """
    crops = data.crops
    growing = {plant.crop_id for plant in data.garden.growing if plant.crop_id}
    own = _own_crops(data, today)
    goals: list[dict[str, Any]] = []
    plants: dict[str, dict[str, Any]] = {}
    for item in raw["goals"]:
        goal = item
        if "pest" in item and (goal := data.pests.get(item["pest"])) is None:
            continue  # not in this part of the world
        every = "*" in goal["crops"]
        # A plant that only helps, such as a marigold, does not need help itself.
        hit = [i for i in own if (i in goal["crops"] or every) and i not in raw["plants"]]
        known = [crop.id for crop in crops.crops] if every else [i for i in goal["crops"] if crops.get(i)]
        found = helpers(goal, hit or known, today.month, crops, growing, language)
        if not found:
            continue
        for helper in found:
            for plant in helper["plants"]:
                plants.setdefault(plant["crop_id"], plant)
        goals.append(
            {
                "id": goal["id"],
                "kind": goal["kind"],
                "emoji": goal["emoji"],
                "name": pick(goal["name"], language),
                "own": bool(hit),
                "every": every,
                "crops": [crops.get(i).name(language) for i in hit or ([] if every else known)],  # type: ignore[union-attr]
                "helpers": [{**helper, "plants": [plant["crop_id"] for plant in helper["plants"]]} for helper in found],
            }
        )
    for crop_id, plant in plants.items():
        crop = crops.get(crop_id)
        info = raw["plants"].get(crop_id)
        plant["support"] = info is not None
        plant["eaten"] = crop.eaten  # type: ignore[union-attr]
        plant["place"] = pick(info["place"], language) if info else None
        plant["caution"] = pick(crop.tips["caution"], language) if "caution" in crop.tips else None  # type: ignore[union-attr]
        plant["avoid"] = [crops.get(i).name(language) for i in crops.enemies(crop_id)]  # type: ignore[union-attr]
    return {
        "goals": goals,
        "plants": plants,
        "notes": {kind: pick(texts, language) for kind, texts in raw["notes"].items()},
    }


@callback
def async_register_support(hass: HomeAssistant) -> None:
    """Register the websocket command."""
    websocket_api.async_register_command(hass, ws_support)


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/support", vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES)}
)
@websocket_api.async_response
async def ws_support(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the supporting plants."""
    entry = next((e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED), None)
    if entry is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
        return
    raw = await hass.async_add_executor_job(load_support, msg["language"])
    connection.send_result(msg["id"], describe_support(raw, entry.runtime_data, dt_util.now().date(), msg["language"]))
