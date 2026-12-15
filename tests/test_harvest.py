"""Tests for harvest amounts, photos and per-bed suggestions."""

from freezegun.api import FrozenDateTimeFactory

from homeassistant.core import HomeAssistant

from custom_components.moestuin.const import DOMAIN
from custom_components.moestuin.planning import bed_suggestions

GARDEN = "sensor.moestuin_my_garden"


async def test_harvest_amount_and_photo(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """A harvest can have an amount, and a diary photo becomes the plant photo."""
    freezer.move_to("2027-07-10 12:00:00+02:00")
    await hass.services.async_call(DOMAIN, "log_action", {"plant": "Tomaat", "action": "plant_out"}, blocking=True)
    await hass.services.async_call(
        DOMAIN, "log_action",
        {"plant": "Tomaat", "action": "harvest", "amount": 1.5, "unit": "kg",
         "photo": "media-source://media_source/local/moestuin/tomaat.jpg"},
        blocking=True,
    )
    await hass.async_block_till_done()
    plant = hass.states.get(GARDEN).attributes["plants"][0]
    harvest = plant["log"][-1]
    assert harvest["amount"] == 1.5 and harvest["unit"] == "kg"
    assert plant["own_photo"] == "media-source://media_source/local/moestuin/tomaat.jpg"


async def test_bed_suggestions(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """Suggestions skip enemies and families that grew in the bed recently."""
    freezer.move_to("2027-05-10 12:00:00+02:00")
    bed = await hass.services.async_call(DOMAIN, "save_bed", {"name": "Bed 1"}, blocking=True, return_response=True)
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": "Tomaat", "action": "plant_out", "bed": bed["id"]}, blocking=True
    )
    await hass.async_block_till_done()
    data = entry.runtime_data
    tips = bed_suggestions(data.garden, data.crops, data.garden.find_bed(bed["id"]), 2027, 5)
    assert tips["next_crops"]
    families = {data.crops.get(i).family for i in tips["next_crops"]}
    assert "solanaceae" not in families
    assert "potato" not in tips["next_crops"] and "fennel" not in tips["between_crops"]
    # Quick friends of tomato first among the catch crops.
    assert tips["between_crops"][0] in data.crops.friends("tomato")
    beds = hass.states.get(GARDEN).attributes["beds"]
    assert beds[0]["next_crops"] == tips["next_crops"]


async def test_own_photos(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """Several own photos can be added; the newest one is the plant photo and the planting date stays."""
    freezer.move_to("2027-06-01 12:00:00+02:00")
    await hass.services.async_call(DOMAIN, "log_action", {"plant": "Sla", "action": "plant_out"}, blocking=True)
    uid = hass.states.get(GARDEN).attributes["plants"][0]["uid"]
    for day, name in (("2027-06-10", "a.jpg"), ("2027-06-20", "b.jpg")):
        await hass.services.async_call(
            DOMAIN, "log_action",
            {"plant": uid, "action": "photo", "date": day, "photo": f"media-source://media_source/local/moestuin/{name}"},
            blocking=True,
        )
    await hass.async_block_till_done()
    plant = hass.states.get(GARDEN).attributes["plants"][0]
    assert [e["photo"] for e in plant["log"] if e.get("photo")] == [
        "media-source://media_source/local/moestuin/a.jpg",
        "media-source://media_source/local/moestuin/b.jpg",
    ]
    assert plant["own_photo"].endswith("b.jpg")
    assert plant["planted_on"] == "2027-06-01"
