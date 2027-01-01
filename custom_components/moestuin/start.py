"""When a plant is sown or planted: what can be chosen, and what to expect from that day."""

from __future__ import annotations

from datetime import date
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import (
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    BEGIN_ACTIONS,
    DEFAULT_LANGUAGE,
    DOMAIN,
    LANGUAGES,
    LOG_SET_OUT,
)
from .data import MoestuinData
from .garden import GardenPlant

FIRST_DAY = 10  # of a month that is still to come: early enough, and not on its very first day


def first_day(months: list[int], today: date) -> date:
    """Return today when this month fits, or else the first month that does."""
    if not months or today.month in months:
        return today
    month = next((m for m in sorted(months) if m > today.month), min(months))
    return date(today.year + (month < today.month), month, FIRST_DAY)


def start_options(plant: GardenPlant, location: str, today: date) -> list[dict[str, Any]]:
    """Return how a plant can begin where it stands, with its months and the first suitable day."""
    months = plant.months(location)
    bulb = plant.kind in ("bulb", "tuber")
    options = [
        (ACTION_SOW_OUTDOORS, months[ACTION_SOW_OUTDOORS]),
        (ACTION_SOW_INDOORS, months[ACTION_SOW_INDOORS]),
        (LOG_SET_OUT if bulb else ACTION_PLANT_OUT, months[ACTION_PLANT_OUT]),
    ]
    if any(item["action"] == ACTION_SOW_INDOORS for item in plant.log):
        options = options[2:]
    known = [option for option in options if option[1]] or options
    return [
        {"action": action, "months": list(own), "first": first_day(own, today).isoformat()} for action, own in known
    ]


def start_outlook(
    plant: GardenPlant, location: str, today: date, action: str | None = None, day: date | None = None
) -> dict[str, Any]:
    """Return the choices, and what to expect from the chosen one. Without a choice: the first that is possible."""
    options = start_options(plant, location, today)
    chosen = next((option for option in options if option["action"] == action), None) or min(
        options, key=lambda option: option["first"]
    )
    when = day or date.fromisoformat(chosen["first"])
    harvest = plant.harvest_from(location, when, chosen["action"])
    return {
        "options": options,
        "action": chosen["action"],
        "date": when.isoformat(),
        "fits": not chosen["months"] or when.month in chosen["months"],
        "harvest_from": harvest.isoformat() if harvest else None,
    }


def _plant(data: MoestuinData, msg: dict[str, Any]) -> GardenPlant | None:
    """Return the plant from the garden, or the one that is about to be added."""
    if uid := msg.get("plant"):
        return data.garden.find(uid)
    name = msg.get("crop", "").strip()
    variety = data.crops.find_variety(name)
    if crop := data.crops.get(variety.crop_id) if variety else data.crops.find(name):
        plant = GardenPlant.from_crop(crop, msg["language"], variety)
        plant.details["climate"] = data.garden.zone
        return plant
    if not name:
        return None
    plant = GardenPlant(uid="", name=name, source="manual")
    if crop := data.crops.find(msg.get("belongs_to") or ""):
        plant.belong_to(crop)
        plant.details["climate"] = data.garden.zone
    return plant


def crop_choices(data: MoestuinData, language: str) -> list[dict[str, str]]:
    """Return every crop that a name of the user's own can be a variety of."""
    return sorted(({"id": c.id, "name": c.name(language)} for c in data.crops.all_crops), key=lambda c: c["name"].casefold())


@callback
def async_register_start(hass: HomeAssistant) -> None:
    """Register the websocket command."""
    websocket_api.async_register_command(hass, ws_start)
    websocket_api.async_register_command(hass, ws_crops)


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/crops", vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES)}
)
@callback
def ws_crops(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the names of all crops, to put a plant with its own name below one of them."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            connection.send_result(msg["id"], {"crops": crop_choices(entry.runtime_data, msg["language"])})
            return
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")


@websocket_api.websocket_command(
    {
        vol.Required("type"): "moestuin/start",
        vol.Exclusive("plant", "which"): str,
        vol.Exclusive("crop", "which"): str,
        vol.Optional("belongs_to"): str,
        vol.Optional("bed"): vol.Any(str, None),
        vol.Optional("action"): vol.In(BEGIN_ACTIONS),
        vol.Optional("date"): cv.date,
        vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES),
    }
)
@callback
def ws_start(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send when a plant can be sown or planted, and when to expect the harvest."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is not ConfigEntryState.LOADED:
            continue
        data: MoestuinData = entry.runtime_data
        if plant := _plant(data, msg):
            # A name we do not know may be a variety of something we do know.
            unknown = "crop" in msg and plant.source != "database"
            crops = {"crops": crop_choices(data, msg["language"])} if unknown else {}
            if msg.get("bed"):
                plant = GardenPlant(uid="", name=plant.name, kind=plant.kind, details=plant.details, log=plant.log,
                                    planned=plant.planned, bed_id=getattr(data.garden.find_bed(msg["bed"]), "id", None))
            outlook = start_outlook(
                plant, data.garden.location_of(plant), dt_util.now().date(), msg.get("action"), msg.get("date")
            )
            beds = [{"id": bed.id, "name": bed.name} for bed in data.garden.beds]
            connection.send_result(msg["id"], {"name": plant.name, "planned": plant.planned, "beds": beds, **crops, **outlook})
            return
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "This plant was not found")
