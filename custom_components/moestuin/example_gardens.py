"""Example gardens: ready-made beds with every plant in its place, to look at and take over.

The gardens are in data/example_gardens.json. The area of a plant is [x, y, width, length]
in cm, measured from the top left corner of its bed.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import TYPE_CHECKING, Any
import uuid

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import ACTIONS, DEFAULT_LANGUAGE, DOMAIN, LANGUAGES, TEMPERATE
from .crops import Crop, CropDatabase
from .garden import Bed, Garden, GardenPlant
from .i18n import Translations, load_data, pick
from .locations import OPEN, RAISED, place_months
from .south import is_southern, turn_text
from .setup_wizard import next_start
from .soils import POTTING

if TYPE_CHECKING:
    from .data import MoestuinData

DATA_FILE = Path(__file__).parent / "data" / "example_gardens.json"

SERVICE_USE_EXAMPLE_GARDEN = "use_example_garden"
MARGIN_CM = 50  # path around and between the beds


@dataclass(frozen=True, slots=True)
class Area:
    """The part of a bed that a crop gets, in cm from the top left corner of the bed."""

    x: int
    y: int
    width: int
    length: int

    def grid(self, spacing: int, row_spacing: int) -> tuple[int, int]:
        """Return how many plants fit from left to right and from top to bottom.

        The rows run in the direction in which most plants fit.
        """
        across = (max(1, self.width // spacing), max(1, self.length // row_spacing))
        along = (max(1, self.width // row_spacing), max(1, self.length // spacing))
        return across if across[0] * across[1] >= along[0] * along[1] else along


@dataclass(frozen=True, slots=True)
class ExamplePlant:
    """A crop with its place in the bed."""

    crop: Crop
    area: Area


@dataclass(frozen=True, slots=True)
class ExampleBed:
    """A bed of an example garden."""

    name: dict[str, str]
    x: int
    y: int
    width: int
    length: int
    location: str
    plants: tuple[ExamplePlant, ...]


@dataclass(frozen=True, slots=True)
class ExampleGarden:
    """A ready-made garden."""

    id: str
    place: str  # garden, raised, balcony or greenhouse
    sun: str
    level: int  # 1 easy, 2 some care
    name: dict[str, str]
    text: dict[str, str]
    tip: dict[str, str]
    beds: tuple[ExampleBed, ...]

    @property
    def width(self) -> int:
        """Return the width of all beds together."""
        return max(bed.x + bed.width for bed in self.beds)

    @property
    def length(self) -> int:
        """Return the length of all beds together."""
        return max(bed.y + bed.length for bed in self.beds)

    def bed_names(self, language: str, taken: set[str] | None = None) -> list[str]:
        """Return a name for every bed. Names that are used more often get a number."""
        names = [pick(bed.name, language) for bed in self.beds]
        used = {name.casefold() for name in taken or ()}
        result = []
        for name in names:
            unique, number = name, 1
            if names.count(name) > 1:
                unique = f"{name} 1"
            while unique.casefold() in used:
                number += 1
                unique = f"{name} {number}"
            used.add(unique.casefold())
            result.append(unique)
        return result


def load_examples(crops: CropDatabase, language: str, path: Path = DATA_FILE) -> dict[str, ExampleGarden]:
    """Load the example gardens. Blocking: run it in the executor."""
    raw = load_data(path, Translations.load(language))
    return {
        item["id"]: ExampleGarden(
            **{key: item[key] for key in ("id", "place", "sun", "level", "name", "text", "tip")},
            beds=tuple(
                ExampleBed(
                    **{key: bed[key] for key in ("name", "x", "y", "width", "length")},
                    location=bed.get("location", OPEN),
                    plants=tuple(
                        ExamplePlant(crop, Area(*plant["area"]))
                        for plant in bed["plants"]
                        if (crop := crops.get(plant["crop"]))
                    ),
                )
                for bed in item["beds"]
            ),
        )
        for item in raw["gardens"]
    }


def _plant_item(plant: ExamplePlant, location: str, month: int, language: str, zone: str) -> dict[str, Any]:
    crop, area = plant.crop, plant.area
    columns, rows = area.grid(crop.spacing_cm, crop.row_spacing_cm or crop.spacing_cm)
    months = place_months({action: crop.months(action) for action in ACTIONS}, crop.min_temp_c, location, zone)
    action, start = next_start(crop, month, months)
    return {
        "crop_id": crop.id,
        "name": crop.name(language),
        "area": {"x": area.x, "y": area.y, "width": area.width, "length": area.length},
        "columns": columns,
        "rows": rows,
        "start_action": action,
        "start_month": start,
    }


def describe(example: ExampleGarden, month: int, language: str, zone: str = TEMPERATE) -> dict[str, Any]:
    """Return everything the card needs to show an example garden."""
    names = example.bed_names(language)
    tip = pick(example.tip, language)
    return {
        "id": example.id,
        "place": example.place,
        "sun": example.sun,
        "level": example.level,
        "name": pick(example.name, language),
        "text": pick(example.text, language),
        "tip": turn_text(tip, language) if is_southern(zone) else tip,
        "width": example.width,
        "length": example.length,
        "area_m2": round(sum(bed.width * bed.length for bed in example.beds) / 10000, 1),
        "beds": [
            {
                "name": name, "x": bed.x, "y": bed.y, "width": bed.width, "length": bed.length,
                "location": bed.location,
                "plants": [_plant_item(plant, bed.location, month, language, zone) for plant in bed.plants],
            }
            for name, bed in zip(names, example.beds, strict=True)
        ],
    }


def make_beds(
    example: ExampleGarden, garden: Garden, language: str, leave_out: set[str]
) -> tuple[list[Bed], list[GardenPlant]]:
    """Turn an example into beds and plants, below the beds that are already in the garden."""
    top = max((bed.y + bed.length for bed in garden.beds), default=0) + MARGIN_CM
    beds: list[Bed] = []
    plants: list[GardenPlant] = []
    names = example.bed_names(language, {bed.name for bed in garden.beds})
    for name, item in zip(names, example.beds, strict=True):
        chosen = [plant for plant in item.plants if plant.crop.id not in leave_out]
        if not chosen:
            continue
        bed = Bed(
            id=uuid.uuid4().hex[:12], name=name, x=MARGIN_CM + item.x, y=top + item.y,
            width=item.width, length=item.length, location=item.location,
            soil=POTTING if item.location == RAISED else None,
        )
        beds.append(bed)
        for spot in chosen:
            # No date yet: these are plans, the diary starts when the user sows.
            plant = GardenPlant.from_crop(spot.crop, language)
            plant.put_in(bed.id)
            plant.area = asdict(spot.area)
            plants.append(plant)
    return beds, plants


USE_EXAMPLE_GARDEN_SCHEMA = vol.Schema(
    {
        vol.Required("garden"): cv.string,
        vol.Optional("leave_out", default=list): vol.All(cv.ensure_list, [cv.string]),
    }
)


@callback
def async_register_example_gardens(hass: HomeAssistant, loaded: Callable[[], MoestuinData]) -> None:
    """Register the list for the card, and the action to take a garden over."""
    websocket_api.async_register_command(hass, ws_examples)

    async def use_example_garden(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        garden = data.garden
        examples = await hass.async_add_executor_job(load_examples, data.crops, data.language)
        if (example := examples.get(call.data["garden"])) is None:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="example_not_found")
        beds, plants = make_beds(example, garden, data.language, set(call.data["leave_out"]))
        if beds:
            data.account.check_room(garden, data.language, len(plants))
            # An empty plan gets the size of the example; one in use only grows where needed.
            in_use = bool(garden.beds)
            width = max(bed.x + bed.width for bed in beds) + MARGIN_CM
            length = max(bed.y + bed.length for bed in beds) + MARGIN_CM
            await garden.async_setup(
                beds, plants,
                max(width, garden.plan_width) if in_use else width,
                max(length, garden.plan_length) if in_use else length,
            )
        return {
            "beds": [{"id": bed.id, "name": bed.name} for bed in beds],
            "plants": [{"uid": plant.uid, "name": plant.name} for plant in plants],
        }

    hass.services.async_register(
        DOMAIN, SERVICE_USE_EXAMPLE_GARDEN, use_example_garden, schema=USE_EXAMPLE_GARDEN_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "moestuin/example_gardens",
        vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES),
    }
)
@websocket_api.async_response
async def ws_examples(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send all example gardens."""
    entry = next((e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED), None)
    if entry is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
        return
    language = msg["language"]
    crops = entry.runtime_data.crops
    examples = await hass.async_add_executor_job(load_examples, crops, language)
    month = dt_util.now().month
    connection.send_result(
        msg["id"], {"gardens": [describe(example, month, language, crops.zone) for example in examples.values()]}
    )
