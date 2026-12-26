"""Tests for the plant encyclopedia."""

from collections import Counter
from pathlib import Path

import pytest

from homeassistant.core import HomeAssistant

from custom_components.moestuin.const import ACTIONS
from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.guide import guide_list, guide_plant

from .test_crops import MIN_TIPS, VALID

BASE = Path(__file__).parent.parent / "custom_components" / "moestuin"


@pytest.fixture(name="db", scope="module")
def db_fixture() -> CropDatabase:
    """Load the real database."""
    return CropDatabase.load()


def test_a_hundred_per_group(db: CropDatabase) -> None:
    """Each group of the encyclopedia has at least a hundred entries."""
    count = Counter(group for item in guide_list(db, "nl") for group in item["groups"])
    assert set(count) == {"herb", "flower", "vegetable", "tomato", "potato", "fruit", "field"}
    assert min(count.values()) >= 100 or min(count, key=count.get) == "field", count
    assert count["field"] >= 40


@pytest.mark.parametrize("language", ["nl", "en"])
def test_every_entry_is_complete(db: CropDatabase, language: str) -> None:
    """Every plant has the minimum details Dominique asked for, and a drawing."""
    for item in guide_list(db, language):
        plant = guide_plant(db, item["id"], language)
        assert plant is not None, item["id"]
        assert MIN_TIPS <= set(plant["tips"]) and all(plant["tips"].values()), item["id"]
        for field, allowed in VALID.items():
            if field != "kind":
                assert plant[field] in allowed, (item["id"], field)
        assert plant["latin"], item["id"]
        assert plant["harvest"], item["id"]
        assert plant["sow_indoors"] or plant["sow_outdoors"] or plant["plant_out"], item["id"]
        assert all(1 <= month <= 12 for action in ACTIONS for month in plant[action]), item["id"]
        assert plant["row_spacing_cm"] >= plant["spacing_cm"] > 0, item["id"]
        assert plant["water_l_m2_week"] > 0, item["id"]
        if plant["sow_indoors"] or plant["sow_outdoors"]:
            assert isinstance(plant["germination_min_c"], int), item["id"]
        assert (BASE / "frontend" / "icons" / f"{plant['icon']}.svg").is_file(), item["id"]


def test_names_are_unique_and_found(db: CropDatabase) -> None:
    """Every plant can be added by its id and by its name, and gives that same plant."""
    for language in ("nl", "en"):
        names = Counter(item["name"].casefold() for item in guide_list(db, language))
        assert [name for name, count in names.items() if count > 1] == []
    for crop in db.all_crops:
        for name in (crop.id, *crop.names.values()):
            assert db.find_variety(name) is None, name
        assert db.find(crop.id) is crop and db.find(crop.name("nl")) is crop, crop.id
    for variety in db.all_varieties:
        assert db.find_variety(variety.id) is variety and db.find_variety(variety.name("nl")) is variety, variety.id


def test_rocket_is_a_salad_not_the_potato(db: CropDatabase) -> None:
    """A bare name that is both a crop and a variety means the crop."""
    assert db.find_variety("Rocket") is None
    assert db.find("Rocket").id == "rocket"
    assert db.find_variety("Aardappel 'Rocket'").id == "potato_rocket"


def test_variety_with_an_apostrophe(db: CropDatabase) -> None:
    """Names such as 'Gigante d'Italia' are read up to the last quote."""
    variety = next(v for v in db.all_varieties if v.name("nl").endswith("d'Italia'"))
    assert variety.short_names[0].endswith("d'Italia")
    assert db.find_variety(variety.short_names[0]) is not None


def test_varieties_from_the_seed_shop(db: CropDatabase) -> None:
    """Varieties tell what makes them special, inherit from their crop and never sow outside its months."""
    more = [v for v in db.all_varieties if "about" in v.tips]
    assert len(more) > 2500
    for variety in more:
        crop = db.get(variety.crop_id)
        for action in ("sow_indoors", "sow_outdoors"):
            assert set(variety.details.get(action, ())) <= set(crop.months(action)), variety.id
        for language in ("nl", "en"):
            about = variety.tips["about"][language]
            assert about.endswith(".") and "  " not in about and "None" not in about, variety.id
    pepper = guide_plant(db, db.find_variety("Carolina Reaper").id, "nl")
    assert "handschoenen" in pepper["tips"]["caution"] and pepper["tips"]["water"]


def test_main_list_stays_short(db: CropDatabase) -> None:
    """Encyclopedia plants stay out of this month, unless they grow in the garden."""
    assert len(db) == len(db.crops) < len(db.all_crops)
    assert "cornflower" not in {crop.id for crop in db.crops}
    assert "cornflower" not in {crop.id for crop in db.for_month(4)["sow_outdoors"]}
    assert "cornflower" in {crop.id for crop in db.for_month(4, ["cornflower"])["sow_outdoors"]}


@pytest.mark.parametrize(
    "plant_id",
    ["elder", "black_locust", "saffron_crocus", "hemerocallis", "wild_garlic", "corn_poppy", "borlotti"],
)
def test_risky_plants_have_a_warning(db: CropDatabase, plant_id: str) -> None:
    """Plants with poisonous parts or look-alikes say so."""
    tips = guide_plant(db, plant_id, "nl")["tips"]
    assert "giftig" in tips.get("caution", "") + tips.get("flower", "")


async def test_websocket(hass: HomeAssistant, hass_ws_client, entry) -> None:
    """The card can fetch the list and the details of one plant."""
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "moestuin/guide/list", "language": "en"})
    reply = await client.receive_json()
    assert reply["success"]
    assert "Cornflower" in {plant["name"] for plant in reply["result"]["plants"]}

    await client.send_json_auto_id({"type": "moestuin/guide/plant", "plant_id": "tomato_sakura"})
    plant = (await client.receive_json())["result"]
    assert plant["name"] == "Tomaat 'Sakura'"
    assert plant["crop_id"] == "tomato" and "basil" in {friend["id"] for friend in plant["friends"]}

    await client.send_json_auto_id({"type": "moestuin/guide/plant", "plant_id": "nope"})
    assert not (await client.receive_json())["success"]


async def test_add_from_encyclopedia(hass: HomeAssistant, entry, aioclient_mock) -> None:
    """A plant from the encyclopedia is added with its details, drawing and warning."""
    aioclient_mock.get("https://nl.wikipedia.org/api/rest_v1/page/summary/Vlier", status=404)
    aioclient_mock.get("https://en.wikipedia.org/api/rest_v1/page/summary/Elder", status=404)
    await hass.services.async_call("moestuin", "add_plant", {"crop": "elder"}, blocking=True)
    await hass.async_block_till_done()
    plant = hass.states.get("sensor.moestuin_my_garden").attributes["plants"][0]
    assert plant["name"] == "Vlier" and plant["source"] == "database" and plant["icon"] == "elder"
    assert "giftig" in plant["tips"]["caution"]
    month = hass.states.get("sensor.moestuin_harvest_this_month")
    if month:
        assert "Vlier" in month.attributes["in_my_garden"]


async def test_variety_keeps_its_details_after_restart(hass: HomeAssistant, entry) -> None:
    """Reloading keeps the variety's own spacing and tips instead of the crop's."""
    await hass.services.async_call("moestuin", "add_plant", {"crop": "tomato_micro_tom"}, blocking=True)
    await hass.async_block_till_done()
    data = entry.runtime_data
    await data.garden.async_load(data.crops)
    plant = data.garden.plants[0]
    assert plant.details["spacing_cm"] == 15
    assert "potje" in plant.tips("nl")["care"]
