"""Tests for the setup wizard."""

from itertools import product
import json
from pathlib import Path

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError

from custom_components.moestuin.const import DOMAIN
from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.setup_wizard import (
    DATA_FILE,
    EXPERIENCES,
    FOODS,
    PLACES,
    SIZES,
    SOILS,
    SUNS,
    load_choices,
    next_start,
    propose,
)

CROPS = CropDatabase.load()
CHOICES = load_choices(CROPS)


def answers(**changes):
    """Answers of a beginner with an average garden."""
    return {
        "place": "garden", "size": "medium", "soil": "unknown", "sun": "full_sun",
        "experience": "beginner", "foods": [], **changes,
    }


def ids(proposal) -> list[str]:
    """Return all proposed crops."""
    return [crop.id for bed in proposal.beds for crop in bed.crops]


def test_choices_are_known_crops() -> None:
    """Every crop in wizard.json is in the crop database."""
    raw = json.loads(DATA_FILE.read_text())
    assert list(raw) == FOODS
    for items in raw.values():
        for crop_id, level, pot in items:
            assert CROPS.get(crop_id), crop_id
            assert level in (1, 2, 3)
            assert isinstance(pot, bool)


def test_every_combination_gives_a_sound_garden() -> None:
    """No doubles, no bad neighbours, no overlapping beds, whatever the answers are."""
    for place, size, soil, sun, experience, month in product(PLACES, SIZES, SOILS, SUNS, EXPERIENCES, (1, 5, 7, 10)):
        proposal = propose(
            CROPS, CHOICES, answers(place=place, size=size, soil=soil, sun=sun, experience=experience), month, "nl"
        )
        chosen = ids(proposal)
        assert chosen
        assert len(chosen) == len(set(chosen))
        for bed in proposal.beds:
            assert bed.x + bed.width <= proposal.plan_width
            assert bed.y + bed.length <= proposal.plan_length
            for crop in bed.crops:
                assert not {o.id for o in bed.crops} & set(CROPS.enemies(crop.id))
                assert sun != "shade" or crop.sun != "full_sun"
        for a, b in product(proposal.beds, repeat=2):
            if a is not b:
                assert a.x + a.width <= b.x or b.x + b.width <= a.x or a.y + a.length <= b.y or b.y + b.length <= a.y


def test_food_wishes_are_followed() -> None:
    """Only the chosen kinds of food appear, and each kind gets a crop."""
    foods = ["fruiting", "herbs"]
    chosen = ids(propose(CROPS, CHOICES, answers(foods=foods), 1, "nl"))
    allowed = {food: {c.crop.id for c in CHOICES[food]} for food in foods}
    assert set(chosen) <= allowed["fruiting"] | allowed["herbs"]
    assert all(set(chosen) & allowed[food] for food in foods)


def test_beginners_get_no_difficult_crops() -> None:
    """Beginners don't get cauliflower."""
    hard = {c.crop.id for items in CHOICES.values() for c in items if c.level == 3}
    assert not set(ids(propose(CROPS, CHOICES, answers(size="large"), 1, "nl"))) & hard


def test_impossible_wish_is_explained() -> None:
    """Tomatoes in the shade: the wizard says why not."""
    proposal = propose(CROPS, CHOICES, answers(sun="shade", foods=["fruiting", "salad"]), 1, "nl")
    assert proposal.missing == {"fruiting": "shade"}


def test_only_impossible_wishes() -> None:
    """When no wish can grow here, the wizard suggests what does."""
    proposal = propose(CROPS, CHOICES, answers(sun="shade", foods=["fruiting", "onions"]), 1, "nl")
    assert ids(proposal)
    assert set(proposal.missing) == {"fruiting", "onions"}


def test_no_room_is_explained() -> None:
    """More wishes than pots."""
    proposal = propose(CROPS, CHOICES, answers(place="balcony", size="small", foods=FOODS), 1, "nl")
    assert len(ids(proposal)) == 4
    assert "room" in proposal.missing.values()


@pytest.mark.parametrize(
    ("crop", "month", "expected"),
    [("tomato", 12, ("sow_indoors", 3)), ("tomato", 5, ("plant_out", 5)), ("potato", 1, None)],
)
def test_next_start(crop, month, expected) -> None:
    """The first job for a crop, also across the new year."""
    action, start = next_start(CROPS.get(crop), month)
    if expected:
        assert (action, start) == expected
    else:
        assert action == "set_out"


async def call(hass: HomeAssistant, **data):
    """Call the action behind the wizard."""
    return await hass.services.async_call(DOMAIN, "setup_garden", data, blocking=True, return_response=True)


async def test_preview_saves_nothing(hass: HomeAssistant, entry) -> None:
    """A suggestion leaves the garden empty."""
    result = await call(hass, place="garden", preview=True)
    assert len(result["beds"]) == 4
    garden = entry.runtime_data.garden
    assert not garden.plants and not garden.beds


async def test_setup_garden(hass: HomeAssistant, entry) -> None:
    """The suggestion, minus what the user left out, ends up in the garden."""
    preview = await call(hass, place="raised", foods=["salad", "roots"], preview=True)
    suggested = [crop["id"] for bed in preview["beds"] for crop in bed["crops"]]
    await call(hass, place="raised", foods=["salad", "roots"], leave_out=[suggested[0]])
    await hass.async_block_till_done()

    attributes = hass.states.get("sensor.moestuin_my_garden").attributes
    assert [bed["name"] for bed in attributes["beds"]] == ["Bak 1", "Bak 2", "Bak 3", "Bak 4"]
    assert sorted(p["crop_id"] for p in attributes["plants"]) == sorted(suggested[1:])
    beds = {bed["id"] for bed in attributes["beds"]}
    for plant in attributes["plants"]:
        assert plant["bed_id"] in beds
        assert plant["planted_on"] is None and plant["log"] == []
    assert attributes["plan"] == preview["plan"]


async def test_garden_in_use_is_left_alone(hass: HomeAssistant, entry) -> None:
    """The wizard never changes a garden that has plants or beds."""
    await call(hass, place="balcony", size="small")
    assert {bed.location for bed in entry.runtime_data.garden.beds} == {"pot"}
    before = [p.uid for p in entry.runtime_data.garden.plants]
    with pytest.raises(ServiceValidationError):
        await call(hass, place="garden")
    assert [p.uid for p in entry.runtime_data.garden.plants] == before


async def test_wizard_is_served(hass: HomeAssistant, hass_client, entry) -> None:
    """The wizard's JavaScript is served."""
    client = await hass_client()
    resp = await client.get("/moestuin_static/moestuin-wizard.js")
    assert resp.status == 200
    assert 'customElements.define("moestuin-wizard"' in await resp.text()


def test_versions_match() -> None:
    """Card, sidebar app and manifest have the same version, so browsers load the new files."""
    base = Path(DATA_FILE).parent.parent
    version = json.loads((base / "manifest.json").read_text())["version"]
    assert f'CARD_VERSION = "{version}"' in (base / "frontend" / "moestuin-card.js").read_text()
    assert f'PANEL_VERSION = "{version}"' in (base / "frontend" / "moestuin-panel.js").read_text()
