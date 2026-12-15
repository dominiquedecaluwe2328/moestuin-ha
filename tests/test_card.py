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


async def test_shop_links_off_by_default_data(hass: HomeAssistant, entry) -> None:
    """Without a configured shop no links are shown."""
    crops = hass.states.get("sensor.moestuin_crop_database").attributes["crops"]
    assert all(crop["shop_url"] is None for crop in crops)


async def test_shop_links(hass: HomeAssistant, entry) -> None:
    """With a shop, crops get a link; the user can turn links off."""
    from custom_components.moestuin.const import CONF_SHOP_LINKS
    from custom_components.moestuin.shop import Shop

    data = entry.runtime_data
    data.shop = Shop(name="Zaadwinkel", url_template="https://shop.example/zoek?q={query}&ref=moestuin")
    assert data.shop_url("Rode biet") == "https://shop.example/zoek?q=Rode+biet&ref=moestuin"
    hass.config_entries.async_update_entry(entry, options={**entry.options, CONF_SHOP_LINKS: False})
    assert data.shop_url("Rode biet") is None


async def test_sidebar_app(hass: HomeAssistant, entry) -> None:
    """Moestuin is added to the sidebar, and removed again on unload."""
    from homeassistant.components.frontend import DATA_PANELS

    panel = hass.data[DATA_PANELS]["moestuin"]
    assert panel.sidebar_title == "Moestuin"
    assert panel.sidebar_icon == "mdi:sprout"
    assert panel.config["_panel_custom"]["name"] == "moestuin-panel"

    assert await hass.config_entries.async_unload(entry.entry_id)
    assert "moestuin" not in hass.data[DATA_PANELS]


async def test_panel_file_is_served(hass: HomeAssistant, hass_client, entry) -> None:
    """The panel's JavaScript is served."""
    client = await hass_client()
    resp = await client.get("/moestuin_static/moestuin-panel.js")
    assert resp.status == 200
