"""Common fixtures for the Moestuin tests."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta
from typing import Any

import pytest

from homeassistant.const import CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.moestuin.const import (
    CONF_LANGUAGE,
    CONF_NOTIFY_SERVICE,
    CONF_NOTIFY_WEEKLY,
    CONF_WEATHER_ENTITY,
    DOMAIN,
)

WEATHER = "weather.home"
# Tests run on a fixed day in the growing season, so warnings for plants outside apply.
TODAY = datetime(2027, 5, 15, 12, tzinfo=UTC)


@pytest.fixture(autouse=True)
def fixed_today(freezer):
    """Run every test on TODAY; tests can still move the clock themselves."""
    freezer.move_to(TODAY)
    return freezer


@pytest.fixture(autouse=True)
def auto_enable_custom_integrations(enable_custom_integrations):
    """Enable loading the custom integration in every test."""
    yield


@pytest.fixture(autouse=True)
def fake_frontend(hass: HomeAssistant):
    """Pretend the frontend is loaded; its package is not installed in tests."""
    from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL, DATA_PANELS

    hass.data[DATA_EXTRA_MODULE_URL] = set()
    hass.data[DATA_PANELS] = {}
    hass.config.components.add("frontend")
    yield hass.data[DATA_EXTRA_MODULE_URL]


@pytest.fixture(autouse=True)
def no_wikipedia(aioclient_mock):
    """Answer Wikipedia lookups with a photo."""
    aioclient_mock.get(
        "https://nl.wikipedia.org/api/rest_v1/page/summary/Tomaat",
        json={
            "thumbnail": {"source": "https://upload.wikimedia.org/tomaat.jpg"},
            "content_urls": {"desktop": {"page": "https://nl.wikipedia.org/wiki/Tomaat"}},
        },
    )
    aioclient_mock.get("https://nl.wikipedia.org/api/rest_v1/page/summary/Sla", status=404)
    aioclient_mock.get("https://nl.wikipedia.org/api/rest_v1/page/summary/Arracacha", status=404)
    aioclient_mock.get("https://nl.wikipedia.org/api/rest_v1/page/summary/Arracacha_(plant)", status=404)
    aioclient_mock.get("https://nl.wikipedia.org/api/rest_v1/page/summary/Courgette", status=404)
    aioclient_mock.get("https://en.wikipedia.org/api/rest_v1/page/summary/Zucchini", status=404)
    # English fallback for crops whose Dutch article has no photo.
    aioclient_mock.get(
        "https://en.wikipedia.org/api/rest_v1/page/summary/Lettuce",
        json={"thumbnail": {"source": "https://upload.wikimedia.org/lettuce.jpg"}},
    )
    yield aioclient_mock


def make_forecast(
    lows: list[float], highs: list[float], rain: list[float], start_day: datetime = TODAY
) -> list[dict[str, Any]]:
    """Build a daily forecast starting TODAY (or another day)."""
    start = start_day.replace(hour=0)
    return [
        {
            "datetime": (start + timedelta(days=i, hours=12)).isoformat(),
            "condition": "sunny",
            "temperature": high,
            "templow": low,
            "precipitation": wet,
        }
        for i, (low, high, wet) in enumerate(zip(lows, highs, rain, strict=True))
    ]


@pytest.fixture
def forecast() -> dict[str, list[dict[str, Any]]]:
    """A mild, wet forecast that individual tests can replace."""
    return {"forecast": make_forecast([8] * 7, [15] * 7, [3] * 7)}


@pytest.fixture
def weather(hass: HomeAssistant, forecast):
    """A weather entity with a get_forecasts action."""
    hass.states.async_set(WEATHER, "sunny", {"temperature": 12.5})

    async def get_forecasts(call: ServiceCall):
        return {WEATHER: forecast}

    hass.services.async_register(
        "weather", "get_forecasts", get_forecasts, supports_response=SupportsResponse.ONLY
    )
    return forecast


@pytest.fixture
def notifications(hass: HomeAssistant) -> list[ServiceCall]:
    """Capture notifications sent to notify.phone."""
    calls: list[ServiceCall] = []

    async def capture(call: ServiceCall) -> None:
        calls.append(call)

    hass.services.async_register("notify", "phone", capture)
    return calls


@pytest.fixture
async def entry(hass: HomeAssistant, weather, notifications) -> MockConfigEntry:
    """A loaded Moestuin config entry."""
    config_entry = MockConfigEntry(
        domain=DOMAIN,
        title="Moestuin",
        data={
            CONF_LANGUAGE: "nl",
            CONF_LATITUDE: 52.09,
            CONF_LONGITUDE: 5.12,
            CONF_WEATHER_ENTITY: WEATHER,
            CONF_NOTIFY_SERVICE: "notify.phone",
        },
    )
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    return config_entry


@pytest.fixture
async def separate_messages(hass: HomeAssistant, entry) -> None:
    """Turn the weekend overview off, so every subject gets its own message."""
    hass.config_entries.async_update_entry(entry, options={CONF_NOTIFY_WEEKLY: False})
    await hass.async_block_till_done()
