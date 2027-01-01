"""Raising seedlings: sowing trays in which the user draws crops, and the facts for the sowing calendar.

The dates, the stages and how warm a seed wants it are in one file that Home Assistant and the website
share: frontend/moestuin-garden-raising.js. This module keeps the trays and tells those rules about the
garden. The website does the same in shared/src/raising.ts (moestuin-plus).

A plant in a tray has sow_tray = {"id", "cells", "empty"}: its cells, and those where nothing came up.
Cells are counted from the top left, row by row.
"""

from __future__ import annotations

from collections.abc import Callable
from copy import deepcopy
from dataclasses import asdict
from datetime import date
from typing import TYPE_CHECKING, Any, Final
import uuid

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import (
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ATTR_BED,
    ATTR_CROP,
    ATTR_DATE,
    ATTR_PLANT,
    DEFAULT_LANGUAGE,
    DOMAIN,
    INLAND,
    LANGUAGES,
    LOG_PRICK_OUT,
    MILD,
    PLAINS,
    SUBTROPICAL,
    TROPICAL,
    WARM,
)
from .crops import Crop, CropDatabase
from .locations import OPEN
from .planting import load_sowing
from .seeds import seed_life
from .south import base_zone, turn_months
from .sow_trays import SowTray
from .who import as_caller

if TYPE_CHECKING:
    from .data import MoestuinData
    from .garden import Garden, GardenPlant
    from .jobs import Jobs
    from .year_plan import Yields

SERVICE_SAVE_TRAY: Final = "save_sow_tray"
SERVICE_DELETE_TRAY: Final = "delete_sow_tray"
SERVICE_SOW: Final = "sow_in_tray"
SERVICE_CHECK: Final = "check_seedlings"
SERVICE_MOVE: Final = "plant_from_tray"
ATTR_TRAY: Final = "tray"
ATTR_CELLS: Final = "cells"
ATTR_EMPTY: Final = "empty"
MAX_SIDE: Final = 20
MAX_TRAYS: Final = 50
# The months in which a cool crop suffers from the heat. Strong: also cabbages, not only lettuce and peas.
HOT: Final = {MILD: [7, 8], PLAINS: [7, 8], INLAND: [6, 7, 8], WARM: [6, 7, 8], SUBTROPICAL: [6, 7, 8], TROPICAL: [6, 7, 8]}
MILDLY_HOT: Final = (MILD, PLAINS)


def in_tray(plant: GardenPlant) -> bool:
    """Return whether a plant stands in a tray. Once it is in the garden its old cells are free."""
    return bool(plant.sow_tray) and not plant.harvested and not plant.in_ground


# ---------- the facts ----------


def _raised(crop: Crop) -> bool:
    return bool(crop.sow_indoors and crop.plant_out)


def heat(zone: str) -> dict[str, Any]:
    """Return the hot months of a climate zone, and whether that heat is strong."""
    base = base_zone(zone)
    return {"months": sorted(turn_months(HOT.get(base, []), zone)), "strong": base in HOT and base not in MILDLY_HOT}


def _crop(crop: Crop, jobs: Jobs, yields: Yields, language: str) -> dict[str, Any]:
    seed = load_sowing()["seed"].get(crop.id)
    return {
        "id": crop.id, "name": crop.name(language), "icon": crop.icon, "kind": crop.kind, "family": crop.family,
        "extended": crop.extended, "common": yields.is_common(crop.id),
        "sow": list(crop.sow_indoors), "out": list(crop.plant_out),
        "min_c": crop.germination_min_c, "depth": seed and seed[0], "sprouts": seed and seed[1:],
        "pricks": crop.id not in jobs.no_pricking_out, "keeps": seed_life(crop.id, crop.family),
    }


def _first(plant: GardenPlant, action: str) -> str | None:
    return min((item["date"] for item in plant.log if item["action"] == action), default=None)


def _plant(garden: Garden, plant: GardenPlant, places: list[str]) -> dict[str, Any] | None:
    """Return a plant that is raised, or that can still be sown indoors."""
    sown = _first(plant, ACTION_SOW_INDOORS)
    place = garden.location_of(plant)
    months = plant.months(place)
    tray = plant.sow_tray if in_tray(plant) else None
    if plant.in_ground or not (tray or sown or months[ACTION_SOW_INDOORS]):
        return None
    return {
        "id": plant.uid, "name": plant.name, "crop_id": plant.crop_id, "icon": plant.details.get("icon"),
        "bed_id": plant.bed_id, "tray": tray and deepcopy(tray), "sown": sown, "pricked": _first(plant, LOG_PRICK_OUT),
        "planned": plant.planned["date"] if plant.planned else None, "sow": months[ACTION_SOW_INDOORS],
        # The months in which it can go into each kind of bed.
        "out": {place: plant.months(place)[ACTION_PLANT_OUT] for place in places},
        "place": place,
    }


def raising_facts(garden: Garden, crops: CropDatabase, jobs: Jobs, yields: Yields, today: date, language: str) -> dict[str, Any]:
    """Return everything the shared rules need to know."""
    found = [crop for crop in crops.all_crops if _raised(crop)]
    ids = {crop.id for crop in found}
    places = sorted({OPEN, *(bed.location for bed in garden.beds)})
    return {
        "today": today.isoformat(), "zone": crops.zone, "heat": heat(crops.zone),
        "crops": [_crop(crop, jobs, yields, language) for crop in found],
        "varieties": [[item.id, item.crop_id, item.name(language)] for item in crops.all_varieties if item.crop_id in ids],
        "trays": [asdict(tray) for tray in garden.sow_trays],
        "plants": [item for plant in garden.growing if (item := _plant(garden, plant, places))],
        "beds": [{"id": bed.id, "name": bed.name, "location": bed.location} for bed in garden.beds],
        "seeds": [
            {"crop_id": seed.crop_id, "variety": seed.variety, "name": seed.name, "germination": seed.germination}
            for seed in garden.seeds
            if seed.crop_id in ids
        ],
    }


# ---------- Home Assistant ----------

SIDE = vol.All(vol.Coerce(int), vol.Range(min=1, max=MAX_SIDE))
CELLS = vol.All(cv.ensure_list, vol.Length(max=MAX_SIDE**2), [vol.All(vol.Coerce(int), vol.Range(min=0, max=MAX_SIDE**2 - 1))])
SOME_CELLS = vol.All(CELLS, vol.Length(min=1))
SAVE_TRAY_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_TRAY): cv.string,
        vol.Optional("name"): vol.All(cv.string, vol.Length(max=60)),
        vol.Optional("columns"): SIDE,
        vol.Optional("rows"): SIDE,
        vol.Optional("temperature"): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=0, max=45))),
    }
)
DELETE_TRAY_SCHEMA = vol.Schema({vol.Required(ATTR_TRAY): cv.string})
SOW_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_TRAY): cv.string,
        vol.Exclusive(ATTR_CROP, "what"): cv.string,
        vol.Exclusive(ATTR_PLANT, "what"): cv.string,
        vol.Required(ATTR_CELLS): SOME_CELLS,
        vol.Optional(ATTR_DATE): cv.date,
    }
)
CHECK_SCHEMA = vol.Schema({vol.Required(ATTR_PLANT): cv.string, vol.Required(ATTR_EMPTY): CELLS})
MOVE_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_PLANT): cv.string,
        vol.Optional(ATTR_BED): vol.Any(None, cv.string),
        vol.Optional(ATTR_CELLS): SOME_CELLS,
        vol.Optional(ATTR_DATE): cv.date,
    }
)


def _error(key: str) -> ServiceValidationError:
    return ServiceValidationError(translation_domain=DOMAIN, translation_key=key)


def _taken(garden: Garden, tray: SowTray, besides: str | None = None) -> set[int]:
    return {
        cell
        for plant in garden.plants
        if in_tray(plant) and plant.sow_tray["id"] == tray.id and plant.uid != besides
        for cell in plant.sow_tray["cells"]
    }


@callback
def async_register_raising(hass: HomeAssistant, loaded: Callable[[], MoestuinData]) -> None:
    """Register the actions and the websocket command."""

    def find_tray(garden: Garden, tray_id: str) -> SowTray:
        if (tray := garden.get_sow_tray(tray_id)) is None:
            raise _error("sow_tray_not_found")
        return tray

    def find_seedling(garden: Garden, ref: str) -> GardenPlant:
        plant = garden.find(ref)
        if plant is None or not in_tray(plant):
            raise _error("plant_not_found")
        return plant

    async def save_tray(call: ServiceCall) -> ServiceResponse:
        garden = loaded().garden
        if tray_id := call.data.get(ATTR_TRAY):
            tray = SowTray(**asdict(find_tray(garden, tray_id)))  # a refused change must not stay behind
        elif len(garden.sow_trays) >= MAX_TRAYS:
            raise _error("too_many_trays")
        else:
            tray = SowTray(id=uuid.uuid4().hex[:12], name=f"{len(garden.sow_trays) + 1}")
        old = (tray.columns, tray.rows)
        for key in ("columns", "rows", "temperature"):
            if key in call.data:
                setattr(tray, key, call.data[key])
        tray.name = call.data.get("name", "").strip() or tray.name
        if (tray.columns, tray.rows) != old and _taken(garden, tray):
            raise _error("tray_in_use")  # the cells would get other numbers
        await garden.async_save_sow_tray(tray)
        return asdict(tray)

    async def delete_tray(call: ServiceCall) -> None:
        garden = loaded().garden
        await garden.async_delete_sow_tray(find_tray(garden, call.data[ATTR_TRAY]).id)

    async def sow(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        garden, today = data.garden, dt_util.now().date()
        tray = find_tray(garden, call.data[ATTR_TRAY])
        cells = sorted(set(call.data[ATTR_CELLS]))
        known = None
        if ref := call.data.get(ATTR_PLANT):
            known = garden.find(ref)
            if known is None or known.in_ground or known.harvested:
                raise _error("plant_not_found")
        elif not call.data.get(ATTR_CROP, "").strip():
            raise _error("plant_needs_name")
        if cells[-1] >= tray.columns * tray.rows or _taken(garden, tray, known and known.uid) & set(cells):
            raise _error("cells_taken")
        if known:
            plant = known
        else:
            [plant] = await data.async_add_plants(hass, call.data[ATTR_CROP], [(None, len(cells))])
        plant.sow_tray = {"id": tray.id, "cells": cells, "empty": []}
        plant.count = len(cells)
        if not _first(plant, ACTION_SOW_INDOORS):
            plant.begin(ACTION_SOW_INDOORS, call.data.get(ATTR_DATE) or today, today)
        await garden.async_update(plant)
        return {"plant": plant.uid}

    async def check(call: ServiceCall) -> None:
        garden = loaded().garden
        plant = find_seedling(garden, call.data[ATTR_PLANT])
        cells = plant.sow_tray["cells"]
        empty = sorted(set(call.data[ATTR_EMPTY]) & set(cells))
        plant.sow_tray = {**plant.sow_tray, "empty": empty, "checked": True}
        plant.count = len(cells) - len(empty) or None
        await garden.async_update(plant)

    async def move(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        garden, today = data.garden, dt_util.now().date()
        plant = find_seedling(garden, call.data[ATTR_PLANT])
        bed = garden.find_bed(call.data.get(ATTR_BED))
        if call.data.get(ATTR_BED) and bed is None:
            raise _error("bed_not_found")
        alive = [cell for cell in plant.sow_tray["cells"] if cell not in plant.sow_tray["empty"]]
        going = [cell for cell in alive if cell in call.data.get(ATTR_CELLS, alive)]
        if not going:
            raise _error("nothing_to_move")
        changed = [plant]
        if len(going) < len(alive):
            data.account.check_room(garden, data.language, 1)
            # The others stay in the tray. Both keep the diary until now.
            moved = deepcopy(plant)
            moved.uid = uuid.uuid4().hex
            for entry in moved.log:
                entry["id"] = uuid.uuid4().hex[:12]
            plant.sow_tray = {**plant.sow_tray, "cells": [cell for cell in plant.sow_tray["cells"] if cell not in going]}
            plant.count = len(alive) - len(going)
            changed.append(moved)
        else:
            moved = plant
        moved.sow_tray = None
        moved.count = len(going)
        moved.put_in(bed.id if bed else None)
        moved.add_log(moved.begin_action, min(call.data.get(ATTR_DATE) or today, today))
        await garden.async_update(*changed)
        return {"plant": moved.uid}

    for name, handler, schema in (
        (SERVICE_SAVE_TRAY, save_tray, SAVE_TRAY_SCHEMA),
        (SERVICE_SOW, sow, SOW_SCHEMA),
        (SERVICE_MOVE, move, MOVE_SCHEMA),
    ):
        hass.services.async_register(
            DOMAIN, name, as_caller(hass, handler), schema=schema, supports_response=SupportsResponse.OPTIONAL
        )
    hass.services.async_register(DOMAIN, SERVICE_DELETE_TRAY, delete_tray, schema=DELETE_TRAY_SCHEMA)
    hass.services.async_register(DOMAIN, SERVICE_CHECK, check, schema=CHECK_SCHEMA)
    websocket_api.async_register_command(hass, ws_raising)


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/raising", vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES)}
)
@websocket_api.async_response
async def ws_raising(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the facts for the sowing calendar and the trays."""
    entry = next((e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED), None)
    if entry is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
        return
    data = entry.runtime_data
    await hass.async_add_executor_job(load_sowing)
    connection.send_result(
        msg["id"],
        raising_facts(data.garden, data.crops, data.jobs, data.year_plans.yields, dt_util.now().date(), msg["language"]),
    )
