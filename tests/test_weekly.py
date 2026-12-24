"""The weekend overview on Saturday morning."""

from datetime import UTC, date, datetime, timedelta
from unittest.mock import AsyncMock, patch

import pytest
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.moestuin.const import CONF_LANGUAGE, CONF_NOTIFY_FROST, CONF_NOTIFY_WATER, DOMAIN
from custom_components.moestuin.notifications import build_messages

from .conftest import make_forecast

SATURDAY = datetime(2027, 5, 15, 12, tzinfo=UTC)  # the day all tests run on
MONDAY = datetime(2027, 5, 17, 12, tzinfo=UTC)
DECEMBER = datetime(2026, 12, 26, 12, tzinfo=UTC)


@pytest.fixture(autouse=True)
def no_photos():
    """Skip the photo lookup."""
    with patch("custom_components.moestuin.data.async_find_photo", AsyncMock(return_value=(None, None))):
        yield


@pytest.fixture
def monday(fixed_today):
    """Start on a Monday."""
    fixed_today.move_to(MONDAY)


@pytest.fixture
def december(fixed_today):
    """Start on a Saturday in December."""
    fixed_today.move_to(DECEMBER)


async def _add(hass: HomeAssistant, *names: str) -> None:
    for name in names:
        await hass.services.async_call(DOMAIN, "add_plant", {"crop": name}, blocking=True)


async def _log(hass: HomeAssistant, plant: str, action: str, day: date) -> None:
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": plant, "action": action, "date": day}, blocking=True
    )


def _overview(entry) -> str:
    messages = build_messages(entry.runtime_data, dt_util.now())
    assert len(messages) == 1  # everything in one message
    return messages[0]


def _line(message: str, start: str) -> str:
    return next((line for line in message.split("\n") if line.startswith(start)), "")


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([10] * 6, [18] * 6, [4, 0, 2, 0, 0, 0])}])
async def test_good_weekend(hass: HomeAssistant, entry) -> None:
    """Good weather: what to sow, plant, feed and harvest, on the driest day."""
    await _add(hass, "Wortel")
    await _log(hass, "Tomaat", "sow_indoors", date(2027, 3, 20))
    await _log(hass, "Radijs", "sow_outdoors", date(2027, 4, 1))
    await _log(hass, "Prei", "sow_outdoors", date(2027, 5, 10))
    await _log(hass, "Boerenkool", "sow_outdoors", date(2027, 4, 20))
    await hass.services.async_call(DOMAIN, "save_seed", {"crop": "Dille", "year": 2027}, blocking=True)
    await hass.services.async_call(DOMAIN, "save_seed", {"crop": "Pastinaak", "year": 2020}, blocking=True)

    message = _overview(entry)
    assert _line(message, "Weer:") == "Weer: zaterdag 10/18°C 4 mm regen, zondag 10/18°C droog."
    assert "Beste dag om buiten te werken: zondag." in message
    assert _line(message, "Buiten zaaien:") == "Buiten zaaien: Dille, Wortel."  # old seeds are left out
    assert _line(message, "Planten:") == "Planten: Tomaat."
    assert _line(message, "Kijk of je kunt oogsten:") == "Kijk of je kunt oogsten: Radijs."
    assert "Wacht nog" not in message and "Hier kun je" not in message


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([10] * 6, [18] * 6, [0] * 6)}])
async def test_feeding_until_next_overview(hass: HomeAssistant, entry) -> None:
    """Feeding that is due before the next Saturday is in the overview; later feeding is not."""
    await _log(hass, "Tomaat", "plant_out", date(2027, 5, 7))  # every 14 days: 21 May
    await _log(hass, "Courgette", "plant_out", date(2027, 5, 8))  # 22 May
    assert _line(_overview(entry), "Bemesten:") == "Bemesten: Tomaat."


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([10] * 6, [18] * 6, [9, 12, 0, 0, 0, 0])}])
async def test_wet_weekend(hass: HomeAssistant, entry) -> None:
    """Too wet to work outside: outdoor jobs wait, sowing indoors does not."""
    await _add(hass, "Wortel", "Basilicum")
    await _log(hass, "Tomaat", "plant_out", date(2027, 5, 1))
    message = _overview(entry)
    assert _line(message, "Wacht nog, het is te nat:") == "Wacht nog, het is te nat: bemesten (Tomaat), Wortel."
    assert _line(message, "Binnen zaaien:") == "Binnen zaaien: Basilicum."
    assert "Water geven hoeft niet, er komt regen." in message
    assert "Buiten zaaien" not in message and "Beste dag" not in message


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([9, 9, 9, 4, 9, 9], [16] * 6, [0] * 6)}])
async def test_cold_nights_hold_back_tender_crops(hass: HomeAssistant, entry) -> None:
    """A cold night later in the week: tomatoes wait, hardy crops go ahead."""
    await _add(hass, "Wortel")
    await _log(hass, "Tomaat", "sow_indoors", date(2027, 3, 20))
    await _log(hass, "Courgette", "plant_out", date(2027, 5, 12))
    message = _overview(entry)
    assert _line(message, "Wacht nog, het is te koud:") == "Wacht nog, het is te koud: Tomaat."
    assert _line(message, "Buiten zaaien:") == "Buiten zaaien: Wortel."
    # Only the plant that is already outside needs protection.
    assert _line(message, "Koude nacht") == "Koude nacht op komst (4°C op 18 mei). Bescherm: Courgette."


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([4, -1, 5, 5, 5, 5], [12] * 6, [0] * 6)}])
async def test_frost_comes_first(hass: HomeAssistant, entry) -> None:
    """Frost this weekend is the first line, and there is still only one message."""
    await _log(hass, "Tomaat", "plant_out", date(2027, 5, 12))
    first = _overview(entry).split("\n")[0]
    assert first == "Kans op nachtvorst (-1°C op 16 mei). Dek gevoelige planten af: Tomaat."


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([14] * 6, [23] * 6, [0] * 6)}])
async def test_switched_off_subjects_stay_out(hass: HomeAssistant, entry) -> None:
    """Subjects the user turned off are not in the overview either."""
    await _log(hass, "Sla", "plant_out", date(2027, 5, 1))
    assert "Geef water" in _overview(entry)
    hass.config_entries.async_update_entry(entry, options={CONF_NOTIFY_WATER: False, CONF_NOTIFY_FROST: False})
    assert "Geef water" not in _overview(entry)


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([2] * 6, [6] * 6, [0] * 6, DECEMBER)}])
async def test_quiet_winter_weekend(hass: HomeAssistant, december, entry) -> None:
    """Nothing to do in December: a short message, without tender plants."""
    await _add(hass, "Basilicum", "Courgette")
    message = _overview(entry)
    assert "Een rustig weekend" in message and "Tip: " in message
    assert "Basilicum" not in message and "Courgette" not in message


async def test_without_weather(hass: HomeAssistant, entry) -> None:
    """Without a forecast the overview is still sent."""
    await _add(hass, "Wortel")
    entry.runtime_data.weather.data = None
    message = _overview(entry)
    assert "Weer:" not in message and "Buiten zaaien: Wortel." in message


@pytest.mark.parametrize("language", ["nl", "en"])
async def test_empty_garden_gets_ideas(hass: HomeAssistant, entry, language) -> None:
    """Someone who just started gets a few crops to begin with, in their language."""
    hass.config_entries.async_update_entry(entry, options={CONF_LANGUAGE: language})
    message = _overview(entry)
    assert ("Hier kun je nu mee beginnen:" if language == "nl" else "You can start these now:") in message


async def test_long_lists_are_shortened(hass: HomeAssistant, entry) -> None:
    """A phone notification stays readable with a full garden."""
    await _add(hass, "Wortel", "Sla", "Radijs", "Dille", "Koriander", "Snijbiet", "Rucola", "Rode biet")
    assert _line(_overview(entry), "Buiten zaaien:").endswith("en nog 2.")


@pytest.mark.parametrize(
    "forecast", [{"forecast": make_forecast([9] * 6, [21] * 6, [0] * 6, MONDAY)}]
)
async def test_weekdays_are_quiet(hass: HomeAssistant, monday, entry) -> None:
    """Feeding, dry weather and cold nights wait for Saturday, also on the 1st."""
    await _log(hass, "Tomaat", "plant_out", date(2027, 5, 3))
    data = entry.runtime_data
    assert build_messages(data, dt_util.now()) == []
    assert build_messages(data, datetime(2027, 6, 1, 8, tzinfo=dt_util.get_default_time_zone())) == []


@pytest.mark.parametrize(
    ("forecast", "expected"),
    [
        ({"forecast": make_forecast([4, -1, 5, 5, 5, 5], [12] * 6, [0] * 6, MONDAY)}, "Kans op nachtvorst"),
        ({"forecast": make_forecast([15] * 6, [29] * 6, [0] * 6, MONDAY)}, "Vergeet niet water te geven"),
    ],
)
async def test_urgent_warnings_come_at_once(hass: HomeAssistant, monday, entry, expected) -> None:
    """Real frost and drought in hot weather do not wait for Saturday."""
    await _log(hass, "Tomaat", "plant_out", date(2027, 5, 10))
    messages = build_messages(entry.runtime_data, dt_util.now())
    assert len(messages) == 1 and expected in messages[0]


async def test_sent_once_on_saturday(hass: HomeAssistant, entry, notifications, freezer) -> None:
    """The overview is sent on Saturday at the chosen time, and not again on Sunday."""
    zone = dt_util.get_default_time_zone()
    for day in (21, 22, 23):  # Friday, Saturday, Sunday
        moment = datetime(2027, 5, day, 8, tzinfo=zone)
        freezer.move_to(moment - timedelta(minutes=1))
        async_fire_time_changed(hass, moment - timedelta(minutes=1))
        freezer.move_to(moment)
        async_fire_time_changed(hass, moment)
        await hass.async_block_till_done(wait_background_tasks=True)
        assert len(notifications) == (0 if day == 21 else 1)
    assert notifications[0].data["title"] == "Moestuin"


async def _bed(hass: HomeAssistant, name: str, location: str, *plants: str) -> None:
    await hass.services.async_call(DOMAIN, "save_bed", {"name": name, "location": location}, blocking=True)
    for plant in plants:
        await hass.services.async_call(DOMAIN, "move_plant", {"plant": plant, "bed": name}, blocking=True)


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([6] * 6, [16] * 6, [9] * 6)}])
async def test_greenhouse_goes_ahead(hass: HomeAssistant, entry) -> None:
    """Rain and cool nights hold back tomatoes in open ground, not those in the greenhouse."""
    await _log(hass, "Tomaat", "sow_indoors", date(2027, 3, 20))
    await _log(hass, "Aubergine", "sow_indoors", date(2027, 3, 20))
    await _bed(hass, "Kas", "greenhouse", "Tomaat")
    message = _overview(entry)
    assert _line(message, "Planten:") == "Planten: Tomaat (in de kas)."
    assert _line(message, "Wacht nog, het is te koud:") == "Wacht nog, het is te koud: Aubergine."


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([4, -4, 5, 5, 5, 5], [12] * 6, [0] * 6)}])
async def test_frost_advice_per_place(hass: HomeAssistant, entry) -> None:
    """Frost advice in the overview fits the place, like in the separate message."""
    await _log(hass, "Tomaat", "plant_out", date(2027, 5, 12))
    await _bed(hass, "Kas", "greenhouse", "Tomaat")
    first = _overview(entry).split("\n")[0]
    assert first.startswith("Kans op nachtvorst (-4°C op 16 mei). In de kas:") and "Tomaat" in first


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([12] * 6, [23] * 6, [0] * 6, MONDAY)}])
async def test_only_pots_cannot_wait_at_23_degrees(hass: HomeAssistant, monday, entry) -> None:
    """At 23 °C a pot dries out within a day; open ground waits for Saturday."""
    await _log(hass, "Sla", "plant_out", date(2027, 5, 1))
    await _log(hass, "Peterselie", "plant_out", date(2027, 5, 1))
    await _bed(hass, "Bed", "open", "Sla")
    await _bed(hass, "Balkon", "pot", "Peterselie")
    messages = build_messages(entry.runtime_data, dt_util.now())
    assert messages == ["Deze bedden hebben water nodig: Balkon."]
