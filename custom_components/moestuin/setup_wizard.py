"""Setup wizard: a few questions become a garden with beds and fitting crops."""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass, field
import json
from pathlib import Path
from typing import TYPE_CHECKING, Any
import uuid

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .climate import feed_season
from .const import ACTION_PLANT_OUT, ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS, DOMAIN, LOG_SET_OUT
from .crops import Crop, CropDatabase
from .garden import Bed, GardenPlant
from .locations import OPEN, POT, RAISED
from .plans import FREE_PLANTS, TEXTS, fit_crops
from .soils import GARDEN_SOILS, GOOD, OK, POOR, POTTING, UNKNOWN

if TYPE_CHECKING:
    from .data import MoestuinData

DATA_FILE = Path(__file__).parent / "data" / "wizard.json"

SERVICE_SETUP_GARDEN = "setup_garden"

PLACE_GARDEN = "garden"
PLACE_RAISED = "raised"
PLACE_BALCONY = "balcony"
PLACES = [PLACE_GARDEN, PLACE_RAISED, PLACE_BALCONY]
SIZES = ["small", "medium", "large"]
SUNS = ["full_sun", "partial_shade", "shade"]
EXPERIENCES = ["beginner", "experienced"]
FOODS = ["salad", "fruiting", "roots", "legumes", "cabbages", "leafy", "onions", "herbs", "fruit"]

# Per place and size: how many beds side by side, how many rows of beds, and the bed size in cm.
LAYOUTS: dict[tuple[str, str], tuple[int, int, int, int]] = {
    (PLACE_GARDEN, "small"): (2, 1, 120, 200),
    (PLACE_GARDEN, "medium"): (2, 2, 120, 300),
    (PLACE_GARDEN, "large"): (3, 2, 120, 400),
    (PLACE_RAISED, "small"): (2, 1, 120, 100),
    (PLACE_RAISED, "medium"): (2, 2, 120, 100),
    (PLACE_RAISED, "large"): (3, 2, 120, 100),
    (PLACE_BALCONY, "small"): (4, 1, 40, 40),
    (PLACE_BALCONY, "medium"): (4, 2, 40, 40),
    (PLACE_BALCONY, "large"): (4, 3, 40, 40),
}
PATH_CM = {PLACE_GARDEN: 50, PLACE_RAISED: 60, PLACE_BALCONY: 20}
BED_NAMES = {
    "nl": {PLACE_GARDEN: "Bed", PLACE_RAISED: "Bak", PLACE_BALCONY: "Pot"},
    "en": {PLACE_GARDEN: "Bed", PLACE_RAISED: "Raised bed", PLACE_BALCONY: "Pot"},
    "fr": {PLACE_GARDEN: "Planche", PLACE_RAISED: "Bac", PLACE_BALCONY: "Pot"},
    "de": {PLACE_GARDEN: "Beet", PLACE_RAISED: "Hochbeet", PLACE_BALCONY: "Topf"},
    "it": {PLACE_GARDEN: "Aiuola", PLACE_RAISED: "Aiuola rialzata", PLACE_BALCONY: "Vaso"},
    "pl": {PLACE_GARDEN: "Grządka", PLACE_RAISED: "Grządka podwyższona", PLACE_BALCONY: "Donica"},
    "pt": {PLACE_GARDEN: "Canteiro", PLACE_RAISED: "Canteiro elevado", PLACE_BALCONY: "Vaso"},
    "es": {PLACE_GARDEN: "Bancal", PLACE_RAISED: "Bancal elevado", PLACE_BALCONY: "Maceta"},
    "gl": {PLACE_GARDEN: "Bancal", PLACE_RAISED: "Bancal elevado", PLACE_BALCONY: "Testo"},
}

# How much a soil that suits a crop counts.
SOIL_SCORE = {GOOD: 0.5, OK: 0.0, POOR: -2.0}
# During the growing season, crops that can start within this many months go first.
SOON_MONTHS = 2


@dataclass(frozen=True, slots=True)
class Choice:
    """A crop the wizard may suggest for a kind of food."""

    crop: Crop
    level: int  # 1 easy, 2 some care, 3 difficult
    pot: bool  # grows well in a pot


@dataclass(slots=True)
class ProposedBed:
    """A bed with the crops the wizard puts in it."""

    name: str
    x: int
    y: int
    width: int
    length: int
    crops: list[Crop] = field(default_factory=list)
    location: str = OPEN
    own: str | None = None  # id, when the user made this bed before


@dataclass(slots=True)
class Proposal:
    """The garden the wizard suggests."""

    beds: list[ProposedBed]
    plan_width: int
    plan_length: int
    missing: dict[str, str]  # food -> reason why nothing was chosen for it


def load_choices(crops: CropDatabase, path: Path = DATA_FILE) -> dict[str, list[Choice]]:
    """Load the crops per kind of food, best known first. Blocking."""
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {
        food: [Choice(crop, level, pot) for crop_id, level, pot in items if (crop := crops.get(crop_id))]
        for food, items in raw.items()
    }


def next_start(crop: Crop, month: int, calendar: dict[str, list[int]] | None = None) -> tuple[str, int]:
    """Return the first thing to do for a crop from this month on, and in which month.

    A crop under glass has a calendar of its own.
    """
    best: tuple[int, str, int] | None = None
    for action in (ACTION_SOW_OUTDOORS, ACTION_SOW_INDOORS, ACTION_PLANT_OUT):
        for start in calendar[action] if calendar else crop.months(action):
            wait = (start - month) % 12
            if best is None or wait < best[0]:
                best = (wait, action, start)
    if best is None:
        return ACTION_PLANT_OUT, month
    action = best[1]
    if crop.kind in ("bulb", "tuber") and action != ACTION_SOW_INDOORS:
        action = LOG_SET_OUT
    return action, best[2]


def _score(choice: Choice, rank: int, answers: dict[str, Any], month: int, zone: str) -> float:
    crop = choice.crop
    score = -0.5 * rank
    if answers["experience"] == "beginner":
        score -= 2 * (choice.level - 1)
    if answers["place"] == PLACE_GARDEN:
        # Raised beds and pots are filled with potting soil, so the ground does not matter there.
        if (soil := crop.soils.get(answers["soil"])) is not None:
            score += SOIL_SCORE[soil.fit]
    if answers["sun"] == "partial_shade":
        score += 2 if crop.sun == "partial_shade" else -1
    if month in feed_season(zone) and (next_start(crop, month)[1] - month) % 12 <= SOON_MONTHS:
        score += 3
    return score


def _unsuitable(choice: Choice, answers: dict[str, Any], bed: ProposedBed) -> str | None:
    """Return why a crop can't be grown here at all."""
    if bed.location == POT and not choice.pot:
        return "pots"
    if bed.location != POT and choice.crop.spacing_cm > min(bed.width, bed.length):
        return "space"
    if answers["sun"] == "shade" and choice.crop.sun == "full_sun":
        return "shade"
    if answers["experience"] == "beginner" and choice.level > 2:
        return "difficult"
    return None


def _best_bed(crop: Crop, beds: list[ProposedBed], room: int, crops: CropDatabase) -> ProposedBed | None:
    """Return the bed with room and the best company, never next to a bad neighbour."""
    best: tuple[float, ProposedBed] | None = None
    for bed in beds:
        if len(bed.crops) >= (1 if bed.location == POT else room):
            continue
        if any(o.id in crops.enemies(crop.id) or crop.id in crops.enemies(o.id) for o in bed.crops):
            continue
        fit = -float(len(bed.crops))
        for other in bed.crops:
            if other.id in crops.friends(crop.id) or crop.id in crops.friends(other.id):
                fit += 2
            if other.family == crop.family:
                fit += 1  # one family per bed makes crop rotation easy
        if best is None or fit > best[0]:
            best = (fit, bed)
    return best[1] if best else None


def propose(
    crops: CropDatabase,
    choices: dict[str, list[Choice]],
    answers: dict[str, Any],
    month: int,
    language: str,
    own_beds: Sequence[Bed] = (),
) -> Proposal:
    """Turn the answers into beds with crops. The same answers always give the same garden.

    Beds the user already made are filled; new ones are only made when there are none.
    """
    place = answers["place"]
    columns, rows, width, length = LAYOUTS[place, answers["size"]]
    path = PATH_CM[place]
    label = BED_NAMES.get(language, BED_NAMES["en"])[place]
    beds = [
        ProposedBed(
            name=f"{label} {row * columns + column + 1}",
            x=path + column * (width + path),
            y=path + row * (length + path),
            width=width,
            length=length,
            location={PLACE_BALCONY: POT, PLACE_RAISED: RAISED}.get(place, OPEN),
        )
        for row in range(rows)
        for column in range(columns)
    ]
    if own_beds:
        beds = [
            ProposedBed(
                name=bed.name, x=bed.x, y=bed.y, width=bed.width, length=bed.length, location=bed.location, own=bed.id
            )
            for bed in own_beds
        ]
    room = 3 if place == PLACE_GARDEN and answers["experience"] == "experienced" else 2

    foods = [food for food in FOODS if food in answers["foods"]] or FOODS
    queues: dict[str, list[Crop]] = {}
    missing: dict[str, str] = {}
    fits: dict[str, list[ProposedBed]] = {}  # crop -> the beds it can grow in
    for food in foods:
        reasons: list[str | None] = []
        for choice in choices[food]:
            against = [_unsuitable(choice, answers, bed) for bed in beds]
            fits[choice.crop.id] = [bed for bed, reason in zip(beds, against, strict=True) if reason is None]
            reasons.append(None if fits[choice.crop.id] else against[0])
        fitting = [
            (_score(choice, rank, answers, month, crops.zone), choice.crop)
            for rank, (choice, reason) in enumerate(zip(choices[food], reasons, strict=True))
            if reason is None
        ]
        fitting.sort(key=lambda item: -item[0])
        queues[food] = [crop for _, crop in fitting]
        missing[food] = "room" if fitting else next(r for r in reasons if r)

    # Take turns, so every kind of food gets a crop before any gets its second.
    chosen: dict[str, str] = {}
    while any(queues.values()):
        for food in foods:
            while queues[food]:
                crop = queues[food].pop(0)
                if crop.id in chosen:
                    missing.pop(food, None)
                    continue
                if (bed := _best_bed(crop, fits[crop.id], room, crops)) is not None:
                    bed.crops.append(crop)
                    chosen[crop.id] = food
                    missing.pop(food, None)
                    break
    if not chosen and answers["foods"]:
        # None of the wishes can grow here: show what does, and why the wishes don't.
        proposal = propose(crops, choices, {**answers, "foods": []}, month, language, own_beds)
        proposal.missing = missing
        return proposal
    return Proposal(
        beds=beds,
        plan_width=path + columns * (width + path),
        plan_length=path + rows * (length + path),
        missing=missing if answers["foods"] else {},
    )


def _as_response(proposal: Proposal, month: int, language: str) -> dict[str, Any]:
    def crop_item(crop: Crop) -> dict[str, Any]:
        action, start = next_start(crop, month)
        return {"id": crop.id, "name": crop.name(language), "start_action": action, "start_month": start}

    return {
        "beds": [
            {
                "name": bed.name, "x": bed.x, "y": bed.y, "width": bed.width, "length": bed.length,
                "crops": [crop_item(crop) for crop in bed.crops],
            }
            for bed in proposal.beds
        ],
        "plan": {"width": proposal.plan_width, "length": proposal.plan_length},
        "missing": [{"food": food, "reason": reason} for food, reason in proposal.missing.items()],
    }


SETUP_GARDEN_SCHEMA = vol.Schema(
    {
        vol.Required("place"): vol.In(PLACES),
        vol.Optional("size", default="medium"): vol.In(SIZES),
        vol.Optional("soil", default=UNKNOWN): vol.In([*GARDEN_SOILS, UNKNOWN]),
        vol.Optional("sun", default="full_sun"): vol.In(SUNS),
        vol.Optional("experience", default="beginner"): vol.In(EXPERIENCES),
        vol.Optional("foods", default=list): vol.All(cv.ensure_list, [vol.In(FOODS)]),
        vol.Optional("leave_out", default=list): vol.All(cv.ensure_list, [cv.string]),
        vol.Optional("preview", default=False): cv.boolean,
    }
)


def async_register_setup_garden(hass: HomeAssistant, loaded: Callable[[], MoestuinData]) -> None:
    """Register the action behind the setup wizard."""

    async def setup_garden(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        choices = await hass.async_add_executor_job(load_choices, data.crops)
        month = dt_util.now().month
        garden = data.garden
        # Beds without plants are filled; a garden with plants is never touched.
        proposal = propose(data.crops, choices, dict(call.data), month, data.language, garden.beds)
        left_out: list[Crop] = []
        if data.account.limited:
            # The same choice in the preview and afterwards, so nobody gets a crop they did not see.
            kept, left_out = fit_crops([bed.crops for bed in proposal.beds], FREE_PLANTS)
            for bed, crops in zip(proposal.beds, kept, strict=True):
                bed.crops = crops
        for bed in proposal.beds:
            bed.crops = [crop for crop in bed.crops if crop.id not in call.data["leave_out"]]
        response = _as_response(proposal, month, data.language)
        if left_out:
            names = ", ".join(crop.name(data.language) for crop in left_out)
            response["left_out"] = TEXTS[data.language]["left_out"].format(limit=FREE_PLANTS, crops=names)
        if call.data["preview"]:
            return response

        if garden.plants:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="garden_not_empty")
        beds: list[Bed] = []
        plants: list[GardenPlant] = []
        for item in proposal.beds:
            bed_id = item.own or uuid.uuid4().hex[:12]
            if not item.own:
                beds.append(
                    Bed(
                        id=bed_id, name=item.name, x=item.x, y=item.y, width=item.width, length=item.length,
                        location=item.location,
                        soil=POTTING if item.location == RAISED else None,
                    )
                )
            for crop in item.crops:
                # No date yet: these are plans, the diary starts when the user sows.
                plant = GardenPlant.from_crop(crop, data.language)
                plant.bed_id = bed_id
                plants.append(plant)
        if call.data["place"] == PLACE_GARDEN and call.data["soil"] != UNKNOWN:
            garden.soil = call.data["soil"]
        size = (proposal.plan_width, proposal.plan_length) if beds else (garden.plan_width, garden.plan_length)
        await garden.async_setup(beds, plants, *size)
        return response

    hass.services.async_register(
        DOMAIN, SERVICE_SETUP_GARDEN, setup_garden, schema=SETUP_GARDEN_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
