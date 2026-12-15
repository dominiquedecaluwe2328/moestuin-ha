"""Tests for the tip of the day and the dashboard card."""

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component


async def test_tip_of_the_day(hass: HomeAssistant, entry) -> None:
    """A Dutch tip is shown, with all tips of the month as attribute."""
    state = hass.states.get("sensor.moestuin_tip_of_the_day")
    assert state is not None
    assert state.state in state.attributes["tips"]
    assert len(state.attributes["tips"]) >= 5


async def test_card_is_served(hass: HomeAssistant, hass_client, fake_frontend, entry) -> None:
    """The card's JavaScript is served and loaded on every dashboard."""
    assert await async_setup_component(hass, "http", {})
    assert any(url.startswith("/moestuin_static/moestuin-card.js?v=") for url in fake_frontend)
    client = await hass_client()
    resp = await client.get("/moestuin_static/moestuin-card.js")
    assert resp.status == 200
    assert "customElements.define(\"moestuin-card\"" in await resp.text()


async def test_garden_attributes_have_months(hass: HomeAssistant, entry) -> None:
    """The card gets the calendar months of each plant."""
    await hass.services.async_call(
        "todo", "add_item", {"item": "Tomaat"},
        target={"entity_id": "todo.moestuin_my_garden"}, blocking=True,
    )
    plant = hass.states.get("sensor.moestuin_my_garden").attributes["plants"][0]
    assert plant["months"]["plant_out"] == [5, 6]
