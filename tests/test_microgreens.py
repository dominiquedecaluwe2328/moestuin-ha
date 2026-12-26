"""Tests for the microgreens: a part of its own, indoors and all year round."""

from datetime import date, datetime
from pathlib import Path

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

from custom_components.moestuin.const import CONF_NOTIFY_MICROGREENS, DOMAIN
from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.microgreens import MicrogreenDatabase, Tray
from custom_components.moestuin.notifications import build_messages

SENSOR = "sensor.moestuin_microgreens"
DB = MicrogreenDatabase.load()
FRONTEND = Path(__file__).parent.parent / "custom_components" / "moestuin" / "frontend"


def at(day: int) -> datetime:
    """Return 8 o'clock on a day in January 2027; the 9th is a Saturday."""
    return datetime(2027, 1, day, 8, tzinfo=dt_util.get_default_time_zone())


def test_list_is_complete() -> None:
    """Every microgreen has a schedule that adds up, texts in both languages and a picture."""
    assert len(DB.items) == 33
    for crop in DB.items:
        first, last = crop.harvest_days
        assert 0 < first < last, crop.id
        assert crop.dark_days is None or 0 <= crop.dark_days < first, crop.id
        assert crop.level in ("easy", "medium", "hard") and crop.method in ("tray", "sprouter"), crop.id
        assert crop.seed_g > 0 and crop.temp_c[0] < crop.temp_c[1], crop.id
        assert {"grow", "taste", "dishes"} <= set(crop.tips), crop.id
        for texts in (crop.name, *crop.tips.values()):
            assert texts["nl"] and texts["en"], crop.id
        assert (FRONTEND / "microgreens" / f"{crop.id}.webp").is_file(), crop.id


def test_find() -> None:
    """Names and aliases work in both languages, and never point to two kinds."""
    assert DB.find("Daikon").id == "daikon"
    assert DB.find(" taugé ").id == "mung_bean"
    assert DB.find("pea shoots").id == "pea"
    assert DB.find("tomaat") is None
    names = [n.casefold() for c in DB.items for n in {x.casefold() for x in (*c.name.values(), *c.aliases)}]
    assert len(names) == len(set(names))


def test_stages() -> None:
    """A tray goes from dark to light to ready, and is late when forgotten."""
    daikon = DB.get("daikon")
    tray = Tray(id="a", crop_id="daikon", sown_on="2027-01-01")
    stages = {day: tray.stage(daikon, date(2027, 1, day)) for day in (1, 3, 4, 7, 8, 11, 12)}
    assert stages == {1: "dark", 3: "dark", 4: "light", 7: "light", 8: "ready", 11: "ready", 12: "late"}
    # Bean sprouts stay in the dark, shiso needs light from the start.
    assert Tray("b", "mung_bean", "2027-01-01").stage(DB.get("mung_bean"), date(2027, 1, 4)) == "dark"
    assert Tray("c", "shiso", "2027-01-01").stage(DB.get("shiso"), date(2027, 1, 1)) == "light"


async def test_sow_and_harvest(hass: HomeAssistant, entry, freezer) -> None:
    """Sow in the middle of winter, harvest, and keep both after a restart."""
    freezer.move_to(at(4))
    tray = await hass.services.async_call(
        DOMAIN, "start_microgreens", {"crop": "Daikon", "date": "2027-01-01"}, blocking=True, return_response=True
    )
    assert tray["light_on"] == "2027-01-04" and tray["ready_from"] == "2027-01-08" and tray["stage"] == "light"
    await hass.services.async_call(DOMAIN, "start_microgreens", {"crop": "cress"}, blocking=True)
    state = hass.states.get(SENSOR)
    assert state.state == "2" and [t["name"] for t in state.attributes["trays"]] == ["Daikon", "Tuinkers"]

    freezer.move_to(at(9))
    done = await hass.services.async_call(
        DOMAIN, "harvest_microgreens", {"tray": "daikon", "amount": 120}, blocking=True, return_response=True
    )
    assert done["harvested_on"] == "2027-01-09" and done["amount_g"] == 120
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    state = hass.states.get(SENSOR)
    assert state.state == "1" and state.attributes["harvested"][0]["name"] == "Daikon"

    await hass.services.async_call(DOMAIN, "delete_microgreens", {"tray": "Tuinkers"}, blocking=True)
    assert hass.states.get(SENSOR).state == "0"


@pytest.mark.parametrize(
    ("service", "data"),
    [
        ("start_microgreens", {"crop": "tomaat"}),
        ("start_microgreens", {"crop": "daikon", "date": "2030-01-01"}),
        ("harvest_microgreens", {"tray": "daikon"}),
    ],
)
async def test_errors(hass: HomeAssistant, entry, service: str, data: dict) -> None:
    """Unknown kinds, dates in the future and missing trays are refused."""
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(DOMAIN, service, data, blocking=True)


async def test_messages(hass: HomeAssistant, entry, freezer) -> None:
    """One message on the day itself, and none without trays or with the option off."""
    data = entry.runtime_data
    freezer.move_to(at(6))
    assert build_messages(data, at(4)) == []
    await data.trays.async_start(DB.get("daikon"), date(2027, 1, 1))
    await data.trays.async_start(DB.get("radish"), date(2027, 1, 3))
    assert build_messages(data, at(4)) == ["Je kiemgroenten mogen vandaag in het licht: Daikon."]
    assert build_messages(data, at(5)) == []
    assert build_messages(data, at(8)) == ["Je kiemgroenten zijn klaar om te oogsten: Daikon."]
    saturday = build_messages(data, at(9))
    assert len(saturday) == 1 and "klaar om te oogsten: Radijs" in saturday[0]
    hass.config_entries.async_update_entry(entry, options={CONF_NOTIFY_MICROGREENS: False})
    assert build_messages(entry.runtime_data, at(8)) == []


async def test_calendar(hass: HomeAssistant, entry) -> None:
    """The planting diary shows when a tray was sown and what comes next."""
    await entry.runtime_data.trays.async_start(DB.get("daikon"), date(2027, 5, 14))
    result = await hass.services.async_call(
        "calendar", "get_events",
        {"entity_id": "calendar.moestuin_planting_diary", "start_date_time": "2027-05-13 00:00:00", "end_date_time": "2027-05-25 00:00:00"},
        blocking=True, return_response=True,
    )
    events = {e["start"]: e["summary"] for e in result["calendar.moestuin_planting_diary"]["events"]}
    assert events == {
        "2027-05-14": "Kiemgroenten gezaaid: Daikon",
        "2027-05-17": "Kiemgroenten in het licht zetten: Daikon",
        "2027-05-21": "Kiemgroenten oogsten: Daikon",
    }


async def test_websocket(hass: HomeAssistant, hass_ws_client, entry) -> None:
    """The card gets the whole list in its own language."""
    assert await async_setup_component(hass, "websocket_api", {})
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "moestuin/microgreens/list", "language": "en"})
    items = {m["id"]: m for m in (await client.receive_json())["result"]["microgreens"]}
    assert len(items) == 33
    assert items["pea"]["name"] == "Pea shoots" and items["pea"]["tips"]["taste"].startswith("Sweet")


def test_not_in_the_garden_calendar() -> None:
    """Sprouts no longer appear as sowing advice for the garden, in no month."""
    crops = CropDatabase.load()
    for month in range(1, 13):
        ids = {c.id for c in crops.for_month(month)["sow_indoors"]}
        assert not ids & {"alfalfa", "cress"}, month
    assert crops.find("Alfalfa (kiemgroente)") is not None  # existing plants keep working
