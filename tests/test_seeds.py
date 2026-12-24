"""Tests for the seed stock."""

from datetime import datetime

from freezegun.api import FrozenDateTimeFactory

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.moestuin.const import DOMAIN
from custom_components.moestuin.notifications import build_messages

SEEDS = "sensor.moestuin_seed_stock"


async def test_seed_stock(hass: HomeAssistant, entry, separate_messages, freezer: FrozenDateTimeFactory) -> None:
    """Seeds get a use-by year from their family, a status and a sow-now flag."""
    freezer.move_to("2027-04-10 12:00:00+02:00")
    carrot = await hass.services.async_call(
        DOMAIN, "save_seed", {"crop": "wortel", "variety": "Nantaise", "year": 2025, "amount": "1 zakje"},
        blocking=True, return_response=True,
    )
    assert carrot["name"] == "Wortel" and carrot["last_good_year"] == 2027  # apiaceae: 2 years
    assert carrot["status"] == "use_this_year" and carrot["sow_now"] is True
    await hass.services.async_call(DOMAIN, "save_seed", {"crop": "Pompoen", "year": 2024}, blocking=True)
    await hass.services.async_call(DOMAIN, "save_seed", {"crop": "Pastinaak", "year": 2024}, blocking=True)
    await hass.async_block_till_done()
    state = hass.states.get(SEEDS)
    assert state.state == "3"
    by_name = {s["name"]: s for s in state.attributes["seeds"]}
    assert by_name["Pompoen"]["status"] == "ok"  # cucurbits keep 6 years
    assert by_name["Pastinaak"]["status"] == "old"  # parsnip only 1 year

    # Monthly notification mentions seeds you can sow now.
    messages = build_messages(entry.runtime_data, datetime(2027, 4, 1, 8, tzinfo=dt_util.get_default_time_zone()))
    assert any("zadenvoorraad" in m and "Wortel" in m for m in messages)

    await hass.services.async_call(DOMAIN, "save_seed", {"seed_id": carrot["id"], "use_by": 2030}, blocking=True)
    await hass.services.async_call(DOMAIN, "delete_seed", {"seed_id": by_name["Pastinaak"]["id"]}, blocking=True)
    await hass.async_block_till_done()
    seeds = hass.states.get(SEEDS).attributes["seeds"]
    assert len(seeds) == 2
    assert next(s for s in seeds if s["name"] == "Wortel")["status"] == "ok"
