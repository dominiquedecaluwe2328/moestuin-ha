"""Compare harvests: which variety, bed or year gave the most per plant.

The same rules are in harvests.ts of the website and the iOS app.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import date
from typing import TYPE_CHECKING, Any, Final

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv

from .climate import season_start, season_year
from .const import ACTION_HARVEST, ATTR_PLANT, DOMAIN
from .crops import CropDatabase

if TYPE_CHECKING:
    from .data import MoestuinData
    from .garden import Garden, GardenPlant

SERVICE_SET_PLANT_COUNT: Final = "set_plant_count"
ATTR_COUNT: Final = "count"
MAX_COUNT: Final = 10000
# Leek is picked from autumn into spring: that is one harvest. After this long it is a new one.
ONE_HARVEST_DAYS: Final = 270
GROUPS: Final = ("variety", "bed", "year")

SET_PLANT_COUNT_SCHEMA: Final = vol.Schema(
    {
        vol.Required(ATTR_PLANT): cv.string,
        vol.Required(ATTR_COUNT): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=1, max=MAX_COUNT))),
    }
)


def share_out(amount: float | None, counts: list[int | None]) -> list[float | None]:
    """Share a harvest out over the beds it came from, by the number of plants. Not known everywhere: equal parts."""
    if amount is None:
        return [None] * len(counts)
    weights = [float(count or 0) for count in counts] if all(counts) else [1.0] * len(counts)
    shares, done, total = [], 0.0, sum(weights)
    for weight in weights[:-1]:
        shares.append(round(amount * weight / total, 3))
        done += shares[-1]
    return [*shares, round(amount - done, 3)]  # so together it is exactly what was picked


def _harvests(plant: GardenPlant, start: int) -> dict[tuple[str, int], tuple[float, set[str]]]:
    """Return what a plant gave per unit and garden year, and with which batches. Grams count as kilos."""
    totals: dict[tuple[str, int], tuple[float, set[str]]] = {}
    first: date | None = None
    for item in sorted(plant.log, key=lambda entry: entry["date"]):
        if item["action"] != ACTION_HARVEST or not item.get("amount"):
            continue
        day = date.fromisoformat(item["date"])
        # What comes back every year has a harvest every year; anything else keeps the year it began in.
        if first is None or plant.lasting or (day - first).days > ONE_HARVEST_DAYS:
            first = day
        unit, amount = item.get("unit") or "kg", float(item["amount"])
        if unit == "g":
            unit, amount = "kg", amount / 1000
        key = (unit, season_year(first, start))
        before, batches = totals.get(key, (0, set()))
        totals[key] = (before + amount, batches | ({item["batch"]} if item.get("batch") else set()))
    return totals


def _join_beds(plantings: list[dict[str, Any]], order: list[str]) -> None:
    """Beds that were harvested together cannot be told apart, so they are compared as one."""
    sets: list[tuple[set[str], list[dict[str, Any]]]] = []
    for item in plantings:
        batches, members = set(item.pop("batches")), [item]
        for other in [s for s in sets if s[0] & batches]:
            sets.remove(other)
            batches |= other[0]
            members = [*other[1], *members]
        sets.append((batches, members))
    for _, members in sets:
        beds = {item["bed_id"]: item["bed"] for item in members}
        known = [bed for bed in order if bed in beds]
        for item in members:
            item["bed_key"] = item["bed_id"] if len(beds) == 1 else "+".join([*known, *([""] if None in beds else [])])
            item["bed_label"] = item["bed"] if len(beds) == 1 else " + ".join([*(beds[bed] for bed in known), *(["…"] if None in beds else [])])


def _group(plantings: list[dict[str, Any]], by: str) -> list[dict[str, Any]]:
    """Add up the plantings with the same variety, bed or year."""
    key, label = {"variety": ("variety", "variety_name"), "bed": ("bed_key", "bed_label"), "year": ("year", "year")}[by]
    groups: dict[Any, dict[str, Any]] = {}
    for item in plantings:
        group = groups.setdefault(
            item[key], {"key": item[key], "label": item[label], "amount": 0, "count": 0, "counted": 0, "missing": 0}
        )
        group["amount"] += item["amount"]
        if item["count"]:
            group["count"] += item["count"]
            group["counted"] += item["amount"]
        else:
            group["missing"] += 1
    result = []
    for group in groups.values():
        counted = group.pop("counted")
        group["amount"] = round(group["amount"], 3)
        group["per_plant"] = round(counted / group["count"], 3) if group["count"] else None
        result.append(group)
    if by == "year":
        return sorted(result, key=lambda g: g["key"])
    return sorted(result, key=lambda g: (g["per_plant"] is None, -(g["per_plant"] or 0), -g["amount"], str(g["label"] or "")))


def compare_harvests(garden: Garden, crops: CropDatabase, language: str) -> list[dict[str, Any]]:
    """Return per crop and unit what every planting gave, and the totals per variety, bed and year."""
    start = season_start(garden.zone)
    beds = {bed.id: bed.name for bed in garden.beds}
    found: dict[tuple[str, str], dict[str, Any]] = {}
    for plant in garden.plants:
        crop = crops.get(plant.crop_id) if plant.crop_id else None
        variety = crops.variety(plant.variety) if plant.variety else None
        name = crop.name(language) if crop else plant.name
        for (unit, year), (amount, batches) in _harvests(plant, start).items():
            key = (crop.id if crop else plant.name.strip().lower(), unit)
            item = found.setdefault(
                key, {"key": key[0], "crop_id": crop.id if crop else None, "name": name, "unit": unit, "plantings": []}
            )
            item["plantings"].append(
                {
                    "plant_id": plant.uid,
                    "variety": variety.id if variety else None,
                    "variety_name": variety.name(language) if variety else None,
                    "bed_id": plant.bed_id if plant.bed_id in beds else None,
                    "bed": beds.get(plant.bed_id),  # type: ignore[arg-type]
                    "year": year,
                    "amount": round(amount, 3),
                    "count": plant.count,
                    "batches": batches,
                }
            )
    for item in found.values():
        item["plantings"].sort(key=lambda p: -p["year"])
        _join_beds(item["plantings"], list(beds))
        for by in GROUPS:
            item[by] = _group(item["plantings"], by)
    # What has most to compare comes first.
    return sorted(found.values(), key=lambda i: (-len(i["plantings"]), i["name"].lower(), i["unit"]))


@callback
def async_register_harvests(hass: HomeAssistant, loaded: Callable[[], MoestuinData]) -> None:
    """Register the action and the websocket command."""

    async def set_plant_count(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        if (plant := data.garden.find(call.data[ATTR_PLANT])) is None:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="plant_not_found")
        plant.count = call.data[ATTR_COUNT]
        await data.garden.async_update(plant)
        return plant.as_attributes(data.language, data.garden.location_of(plant))

    hass.services.async_register(
        DOMAIN, SERVICE_SET_PLANT_COUNT, set_plant_count, schema=SET_PLANT_COUNT_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    websocket_api.async_register_command(hass, ws_harvests)


@websocket_api.websocket_command({vol.Required("type"): "moestuin/harvests"})
@callback
def ws_harvests(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the comparison of the harvests."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            data = entry.runtime_data
            connection.send_result(
                msg["id"],
                {
                    "crops": compare_harvests(data.garden, data.crops, data.language),
                    "season_start": season_start(data.garden.zone),
                },
            )
            return
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
