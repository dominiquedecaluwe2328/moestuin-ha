"""Pests and diseases: what to watch for in a month, what helps, and recognising a problem from a photo with AI."""

from __future__ import annotations

from collections.abc import Iterable
from datetime import date
from pathlib import Path
from typing import TYPE_CHECKING, Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util

from .climate import DESCRIPTIONS, TEMPERATE, pest_months
from .const import ACTION_PLANT_OUT, ACTION_SOW_OUTDOORS, DEFAULT_LANGUAGE, DOMAIN, LANGUAGES
from .crops import CropDatabase
from .i18n import LANGUAGE_NAMES, Translations, load_data, pick
from .south import is_southern

if TYPE_CHECKING:
    from .data import MoestuinData

DATA_FILE = Path(__file__).parent / "data" / "pests.json"
MONTHS_AHEAD = 12

type Plants = Iterable[tuple[str | None, str]]  # crop id and name


class Pests:
    """The built-in list of common pests and diseases."""

    def __init__(self, items: list[dict[str, Any]]) -> None:
        """Initialize the list."""
        self._items = {item["id"]: item for item in items}

    @classmethod
    def load(cls, path: Path = DATA_FILE, language: str | None = None, zone: str = TEMPERATE) -> Pests:
        """Load the list. Blocking: run it in the executor."""
        items = load_data(path, Translations.load(language) if language else None)["pests"]
        # Many northern pests never reached Australia and southern Africa, which have a few of their own.
        half = "south" if is_southern(zone) else "north"
        return cls(
            [
                {**item, "months": pest_months(item["months"], zone)}
                for item in items
                if item.get("hemisphere", half) == half
            ]
        )

    @property
    def ids(self) -> list[str]:
        """Return all ids."""
        return list(self._items)

    def get(self, pest_id: str) -> dict[str, Any] | None:
        """Return one pest."""
        return self._items.get(pest_id)

    def localized(self, item: dict[str, Any], language: str) -> dict[str, Any]:
        """Return a pest with texts in one language."""
        return {
            "id": item["id"],
            "kind": item["kind"],
            "emoji": item["emoji"],
            "months": item["months"],
            "name": pick(item["name"], language),
            "symptoms": pick(item["symptoms"], language),
            "remedies": pick(item["remedies"], language),
            "prevent": pick(item["prevent"], language),
        }

    def hits(self, month: int, plants: Plants) -> list[tuple[dict[str, Any], dict[str, str]]]:
        """Return the pests of a month with the plants they are after ({name: crop id}).

        Pests that have just arrived come first: those can still be kept away.
        """
        before = month - 1 or 12
        plants = [(crop_id, name) for crop_id, name in plants if crop_id]
        result = []
        for item in self._items.values():
            if month not in item["months"]:
                continue
            found = {name: crop_id for crop_id, name in plants if "*" in item["crops"] or crop_id in item["crops"]}
            if found:
                result.append((item, found))
        return sorted(result, key=lambda hit: before in hit[0]["months"])

    def active(self, month: int, plants: Plants, language: str) -> list[dict[str, Any]]:
        """Return the pests active this month that affect the given plants."""
        return [
            {**self.localized(item, language), "plants": sorted(found)} for item, found in self.hits(month, plants)
        ]


def helpers(
    item: dict[str, Any], affected: Iterable[str], month: int, crops: CropDatabase, growing: set[str], language: str
) -> list[dict[str, Any]]:
    """Return the plants that help against a pest, and whether they can go in the ground this month.

    A plant that is a bad neighbour of every affected crop is left out.
    """
    affected = set(affected)
    result = []
    for helper in item["helpers"]:
        plants = []
        for crop_id in helper["plants"]:
            crop = crops.get(crop_id)
            if crop is None or not affected.difference(crops.enemies(crop_id), {crop_id}):
                continue
            months = sorted({*crop.months(ACTION_SOW_OUTDOORS), *crop.months(ACTION_PLANT_OUT)})
            plants.append(
                {
                    "crop_id": crop_id,
                    "name": crop.name(language),
                    "icon": crop.icon,
                    "months": months,
                    "now": month in months,
                    "in_garden": crop_id in growing,
                }
            )
        if plants:
            result.append({"proof": helper["proof"], "text": pick(helper["text"], language), "plants": plants})
    return result


def _standing(data: MoestuinData, today: date, index: int, language: str) -> list[tuple[str | None, str]]:
    """Return the plants that stand in the garden in a month: what is there and what the year plan adds.

    The month is counted as year * 12 + month - 1.
    """
    now = today.year * 12 + today.month - 1
    day = today if index == now else date(index // 12, index % 12 + 1, 15)
    plants = [
        (plant.crop_id, data.crops.name_in(language, plant.name, plant.crop_id, plant.variety))
        for plant in data.garden.outside(day)
    ]
    if plan := data.year_plans.current(today):
        begin = plan.year * 12 + plan.start - 2  # months in the plan are counted from here
        for block in plan.blocks:
            start = begin + block.ground_month
            crop = data.crops.get(block.crop_id)
            # What should have been planted before this month was skipped.
            if crop and not block.plant_uid and now <= start <= index <= begin + block.end_month:
                plants.append((crop.id, crop.name(language)))
    return plants


def pest_calendar(data: MoestuinData, today: date, language: str) -> dict[str, Any]:
    """Return what to watch for in the coming twelve months, for the plants in this garden.

    Every month has the pests that are active, and the ones that start the month after: those
    can still be prevented.
    """
    growing = {plant.crop_id for plant in data.garden.growing if plant.crop_id}
    pests = data.pests
    first = today.year * 12 + today.month - 1
    used: dict[str, dict[str, Any]] = {}
    hits = {
        index: pests.hits(index % 12 + 1, _standing(data, today, index, language))
        for index in range(first, first + MONTHS_AHEAD + 1)
    }

    def entry(item: dict[str, Any], found: dict[str, str], month: int) -> dict[str, Any]:
        used.setdefault(item["id"], pests.localized(item, language))
        return {
            "id": item["id"],
            "plants": sorted(found, key=str.casefold),
            "helpers": helpers(item, found.values(), month, data.crops, growing, language),
        }

    months = []
    for index in range(first, first + MONTHS_AHEAD):
        month = index % 12 + 1
        now = {item["id"] for item, _ in hits[index]}
        months.append(
            {
                "year": index // 12,
                "month": month,
                "active": [entry(item, found, month) for item, found in hits[index]],
                "upcoming": [entry(item, found, month) for item, found in hits[index + 1] if item["id"] not in now],
            }
        )
    return {"months": months, "pests": used}


def pest_focus(data: MoestuinData, today: date) -> tuple[dict[str, Any], list[str]] | None:
    """Return the pest to warn for this week with the plants, a new one first and another one every week."""
    found = data.pests.hits(today.month, [(p.crop_id, p.name) for p in data.garden.outside(today)])
    if not found:
        return None
    item, plants = found[(today.day - 1) // 7 % len(found)]
    return item, sorted(plants, key=str.casefold)


@callback
def async_register_pests(hass: HomeAssistant) -> None:
    """Register the websocket command."""
    websocket_api.async_register_command(hass, ws_pests)


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/pests", vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES)}
)
@callback
def ws_pests(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the pests and diseases to watch for."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            connection.send_result(msg["id"], pest_calendar(entry.runtime_data, dt_util.now().date(), msg["language"]))
            return
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")


def identify_structure(pest_ids: list[str]) -> dict[str, Any]:
    """The answer format asked from the AI."""
    return {
        "problem": {"description": "Short name of the pest, disease or deficiency you see", "required": True,
                    "selector": {"text": {}}},
        "match": {"description": "The matching id from the list, 'healthy' if the plant looks fine, or 'other'",
                  "required": True, "selector": {"select": {"options": [*pest_ids, "healthy", "other"]}}},
        "confidence": {"description": "How sure you are", "required": True,
                       "selector": {"select": {"options": ["low", "medium", "high"]}}},
        "explanation": {"description": "What you see in the photo and why, in 1-3 sentences", "required": True,
                        "selector": {"text": {}}},
        "remedies": {"description": "Natural, organic remedies, short sentences", "required": True,
                     "selector": {"text": {"multiple": True}}},
    }


class NoAi(HomeAssistantError):
    """There is no AI to ask."""


async def async_identify(
    hass: HomeAssistant,
    pests: Pests,
    photo: str,
    plant_name: str | None,
    language: str,
    entity_id: str | None,
    zone: str = TEMPERATE,
) -> dict[str, Any]:
    """Ask the configured AI what is wrong with a plant on a photo."""
    if not hass.services.has_service("ai_task", "generate_data"):
        raise NoAi("No AI Task integration is set up in Home Assistant")
    known = ", ".join(f"{pid} ({pests.get(pid)['name']['en']})" for pid in pests.ids)  # type: ignore[index]
    instructions = (
        f"You are an experienced organic vegetable gardener in {DESCRIPTIONS[zone]}. "
        f"Look at the photo of {'a ' + plant_name + ' plant' if plant_name else 'a garden plant'} "
        "and tell what pest, disease or problem you see, if any. "
        f"Known problems: {known}. "
        "Only suggest natural, organic remedies (no chemical pesticides). "
        f"Answer in {LANGUAGE_NAMES.get(language, 'Dutch')}."
    )
    service_data: dict[str, Any] = {
        "task_name": "moestuin plant health",
        "instructions": instructions,
        "structure": identify_structure(pests.ids),
        "attachments": [{"media_content_id": photo, "media_content_type": "image/jpeg"}],
    }
    if entity_id:
        service_data["entity_id"] = entity_id
    try:
        response = await hass.services.async_call(
            "ai_task", "generate_data", service_data, blocking=True, return_response=True
        )
    except HomeAssistantError as err:
        # How AI Task says that nobody chose one, in newer and older versions of Home Assistant.
        if not entity_id and (err.translation_key == "no_entity" or "no preferred entity" in str(err)):
            raise NoAi(str(err)) from err
        raise
    data = (response or {}).get("data")
    if not isinstance(data, dict) or not data.get("problem"):
        raise HomeAssistantError("The AI did not recognise anything")
    match = data.get("match")
    remedies = data.get("remedies") or []
    if isinstance(remedies, str):
        remedies = [remedies]
    result: dict[str, Any] = {
        "problem": str(data["problem"]),
        "match": match if match in [*pests.ids, "healthy", "other"] else "other",
        "confidence": data.get("confidence") if data.get("confidence") in ("low", "medium", "high") else "low",
        "explanation": str(data.get("explanation") or ""),
        "remedies": [str(r) for r in remedies if r],
        "photo": photo,
    }
    if item := pests.get(result["match"]):
        known_item = pests.localized(item, language)
        result["known"] = known_item
        for remedy in known_item["remedies"]:
            if remedy not in result["remedies"]:
                result["remedies"].append(remedy)
    return result
