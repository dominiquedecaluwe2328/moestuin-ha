"""Facts for the sowing advice and the written planting guide.

Which spot is best, what can follow a harvest and the texts are all in one file that Home
Assistant and the website share: frontend/moestuin-garden-planting.js. This module collects
what those rules need to know about this garden: the beds, what grows there and until when,
and per crop when it can start in this climate. The website does the same in
shared/src/planting.ts (moestuin-plus).

Months are counted from the first month of the garden year of today, so 13 is a year later.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import date, timedelta
from functools import cache
import json
from pathlib import Path
from typing import TYPE_CHECKING, Any, Final

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .climate import season_month, season_start, season_year
from .const import (
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    DEFAULT_LANGUAGE,
    DOMAIN,
    FERTILIZE_INTERVAL_DAYS,
    INDOOR_START_DAYS,
    LANGUAGES,
    ROTATION_FAMILIES,
    ROTATION_YEARS,
)
from .crops import Crop, CropDatabase
from .garden import Bed, Garden, GardenPlant
from .harvests import MAX_COUNT
from .locations import OPEN
from .soils import bed_soil, crop_soils, feed_days
from .south import is_southern
from .year_plan import GREENHOUSE_CROPS, Block, Yields, _in_place, _options

if TYPE_CHECKING:
    from .data import MoestuinData

SOWING_FILE: Final = Path(__file__).parent / "data" / "sowing.json"
ATTR_SUN: Final = "sun"
# How much sun a bed gets. The words are the same as for what a crop asks for.
SUN: Final = ["full_sun", "partial_shade", "shade"]
SERVICE_PLACE_CROPS: Final = "place_crops"
MAX_CROPS: Final = 60


@cache
def load_sowing(path: Path = SOWING_FILE) -> dict[str, Any]:
    """Load how deep to sow and plant. Blocking: run it in the executor the first time."""
    return json.loads(path.read_text(encoding="utf-8"))


# ---------- when a crop can start ----------


def _option(block: Block, later: int = 0) -> dict[str, Any]:
    return {
        "action": block.ground_action,
        "ground": block.ground_month + later,
        "harvest": block.harvest_from + later + 12 * block.harvest_after,
        "end": None if block.perennial else block.end_month + later,
        "sow_action": block.sow_action,
        "sow": None if block.sow_month is None else block.sow_month + later,
        "buy": block.buy_seedlings,
    }


def start_options(crop: Crop, yields: Yields, location: str, zone: str, start: int, now: int) -> list[dict[str, Any]]:
    """Return every month in the coming year in which a crop can go into a bed, the first one first."""
    placed = _in_place(crop, location, zone, start)
    if crop.kind == "green_manure":
        months = placed.sow_outdoors
        return [
            {"action": "sow_outdoors", "ground": month, "harvest": None, "end": month + 3, "sow_action": None, "sow": None,
             "buy": False}
            for month in sorted(month if month >= now else month + 12 for month in months)
        ]
    if (info := yields.get(crop)) is None:
        return []
    coming = [_option(block) for block in _options(placed, info, now)]
    taken = {option["ground"] for option in coming}
    later = [_option(block, 12) for block in _options(placed, info, 1) if block.ground_month < now]
    return sorted([*coming, *(o for o in later if o["ground"] not in taken)], key=lambda option: option["ground"])


# ---------- the garden ----------


def _bed(garden: Garden, bed: Bed, start: int, year: int) -> dict[str, Any]:
    """Return a bed, with the families that grew there in the last years (for crop rotation)."""
    history = {
        (plant.family, season)
        for plant in garden.plants
        if plant.bed_id == bed.id
        and plant.family in ROTATION_FAMILIES
        and (season := plant.season(start)) is not None
        and season >= year - ROTATION_YEARS
    }
    return {
        "id": bed.id, "name": bed.name, "width": bed.width, "length": bed.length, "location": bed.location,
        "sun": bed.sun, "ground": bed_soil(bed, garden.soil),
        **({"outline": bed.outline} if bed.outline else {}), **({"cutouts": bed.cutouts} if bed.cutouts else {}),
        "history": [{"family": family, "year": season} for family, season in sorted(history)],
    }


def _chosen_start(plant: GardenPlant, location: str, today: date, now: int) -> dict[str, Any] | None:
    """Return the start that the user chose for a plant, as one of the options, or None when it has no date yet."""
    if (coming := plant.coming_start) is None:
        return None
    day, action = coming

    def month(when: date) -> int:
        return now + (when.year - today.year) * 12 + when.month - today.month

    ground, sow = max(month(day), now), None
    if action == ACTION_SOW_INDOORS:
        # Into the bed in the first planting month after it was raised.
        ready = day + timedelta(days=INDOOR_START_DAYS)
        months = plant.months(location)[ACTION_PLANT_OUT]
        wait = next((n for n in range(12) if (ready.month + n - 1) % 12 + 1 in months), 0)
        sow = ground if plant.planned else None
        ground = max(month(ready) + wait, ground)
    end = plant.harvest_end(location, coming)
    first = plant.harvest_from(location, day, action)
    harvest = None if first is None else max(month(first), ground)
    return {
        "action": ACTION_PLANT_OUT if action == ACTION_SOW_INDOORS else action,
        "ground": ground,
        "harvest": harvest,
        "end": max(month(end), harvest or ground) if end else ground + 3 if plant.kind == "green_manure" else None,
        "sow_action": None if sow is None else action,
        "sow": sow,
        "buy": False,
    }


def _plant(garden: Garden, plant: GardenPlant, today: date, now: int, language: str) -> dict[str, Any]:
    location = garden.location_of(plant)
    end = plant.harvest_end(location)
    interval = plant.fertilize_interval
    details = plant.details
    return {
        "id": plant.uid, "name": plant.name, "crop_id": plant.crop_id, "bed_id": plant.bed_id, "area": plant.area,
        "count": plant.count,
        "state": plant.harvest_state(today, location),
        # The last month in the bed. None: it stays, or nobody knows.
        "until": None if end is None else now + (end.year - today.year) * 12 + end.month - today.month,
        # When it goes in by the date that the user chose. None: no date yet, so the rules pick a month.
        "start": _chosen_start(plant, location, today, now),
        "months": plant.months(location),
        **{
            key: details.get(key)
            for key in ("sun", "water", "feeding", "spacing_cm", "row_spacing_cm", "min_temp_c", "germination_min_c",
                        "water_l_m2_week", "days_to_harvest")
        },
        "feed_days": interval,
        "tips": {key: tip for key, tip in plant.tips(language).items() if key in ("thinning", "water", "fertilizer", "care")},
    }


def _crop(
    crop: Crop, crops: CropDatabase, yields: Yields, places: list[str], grounds: list[str], start: int, now: int, language: str
) -> dict[str, Any] | None:
    options = {place: start_options(crop, yields, place, crops.zone, start, now) for place in places}
    if not any(options.values()):
        return None
    info = yields.get(crop)
    sowing = load_sowing()
    soils = crop_soils(crop, language)
    feed = FERTILIZE_INTERVAL_DAYS.get(crop.feeding) if crop.kind != "green_manure" else None
    seed = sowing["seed"].get(crop.id)
    return {
        "id": crop.id, "name": crop.name(language), "kind": crop.kind, "family": crop.family,
        "extended": crop.extended, "icon": crop.icon,
        "common": yields.is_common(crop.id),
        "lasting": crop.lasting or bool(info and info.perennial),
        "glass": crop.id in GREENHOUSE_CROPS,
        "rotates": crop.family in ROTATION_FAMILIES,
        "sun": crop.sun, "water": crop.water, "feeding": crop.feeding, "min_temp_c": crop.min_temp_c,
        "germination_min_c": crop.germination_min_c,
        "spacing_cm": crop.spacing_cm, "row_spacing_cm": crop.row_spacing_cm, "days_to_harvest": crop.days_to_harvest,
        "need": info and {"amount": info.amount, "per_person": info.per_person, "batches": info.batches},
        "friends": crops.friends(crop.id), "enemies": crops.enemies(crop.id),
        "soils": {soil: item for soil, item in soils.items() if soil in grounds},
        "feed_days": feed and {ground: feed_days(feed, ground) for ground in ["", *grounds]},
        "depth": seed and seed[0], "sprouts": seed and seed[1:], "plant_depth": sowing["planting"].get(crop.id),
        "options": options,
    }


def planting_facts(garden: Garden, crops: CropDatabase, yields: Yields, today: date, language: str) -> dict[str, Any]:
    """Return everything the shared rules need to know."""
    start = season_start(crops.zone)
    now = season_month(today.month, start)
    year = season_year(today, start)
    beds = [_bed(garden, bed, start, year) for bed in garden.beds]
    places = sorted({bed["location"] for bed in beds}) or [OPEN]
    grounds = sorted({bed["ground"] for bed in beds if bed["ground"]} | ({garden.soil} if garden.soil else set()))
    found = (_crop(crop, crops, yields, places, grounds, start, now, language) for crop in crops.all_crops)
    return {
        "now": now, "start": start, "year": year, "south": is_southern(crops.zone), "zone": crops.zone, "soil": garden.soil,
        "beds": beds,
        "plants": [
            _plant(garden, plant, today, now, language)
            for plant in garden.growing
            if garden.find_bed(plant.bed_id) is not None
        ],
        "crops": [crop for crop in found if crop],
    }


# ---------- Home Assistant ----------

CM = vol.All(vol.Coerce(int), vol.Range(min=0, max=100000))
SIZE = vol.All(vol.Coerce(int), vol.Range(min=1, max=100000))
PLACE_CROPS_SCHEMA = vol.Schema(
    {
        vol.Required("crops"): vol.All(
            cv.ensure_list,
            vol.Length(min=1, max=MAX_CROPS),
            [
                {
                    vol.Required("crop"): cv.string,
                    vol.Required("bed"): cv.string,
                    vol.Required("area"): {
                        vol.Required("x"): CM, vol.Required("y"): CM, vol.Required("width"): SIZE, vol.Required("length"): SIZE,
                    },
                    vol.Optional("count"): vol.All(vol.Coerce(int), vol.Range(min=1, max=MAX_COUNT)),
                }
            ],
        )
    }
)


@callback
def async_register_planting(hass: HomeAssistant, loaded: Callable[[], MoestuinData]) -> None:
    """Register the facts for the card, and the action that puts the advised crops in the beds."""
    websocket_api.async_register_command(hass, ws_planting)

    async def place_crops(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        garden = data.garden
        plants: list[GardenPlant] = []
        for item in call.data["crops"]:
            crop = data.crops.get(item["crop"]) or data.crops.find(item["crop"])
            bed = garden.find_bed(item["bed"])
            if crop is None or bed is None:
                raise ServiceValidationError(translation_domain=DOMAIN, translation_key="plant_not_found")
            area = item["area"]
            width, length = min(area["width"], bed.width), min(area["length"], bed.length)
            # No date yet: this is a plan, the diary starts when the user sows.
            plant = GardenPlant.from_crop(crop, data.language)
            plant.put_in(bed.id)
            plant.count = item.get("count")
            plant.area = {
                "x": min(area["x"], bed.width - width), "y": min(area["y"], bed.length - length), "width": width, "length": length,
            }
            plants.append(plant)
        data.account.check_room(garden, data.language, len(plants))
        await garden.async_setup([], plants, garden.plan_width, garden.plan_length)
        return {"plants": [{"uid": plant.uid, "name": plant.name, "bed": plant.bed_id} for plant in plants]}

    hass.services.async_register(
        DOMAIN, SERVICE_PLACE_CROPS, place_crops, schema=PLACE_CROPS_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/planting", vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES)}
)
@websocket_api.async_response
async def ws_planting(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the facts for the sowing advice."""
    entry = next((e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED), None)
    if entry is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
        return
    data = entry.runtime_data
    await hass.async_add_executor_job(load_sowing)
    connection.send_result(
        msg["id"], planting_facts(data.garden, data.crops, data.year_plans.yields, dt_util.now().date(), msg["language"])
    )
