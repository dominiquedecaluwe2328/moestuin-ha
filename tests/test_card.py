"""Tests for the tip of the day and the dashboard card."""

import json
from pathlib import Path
import shutil
import subprocess

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component


async def test_tip_of_the_day(hass: HomeAssistant, entry) -> None:
    """A Dutch tip is shown, with all tips of the month as attribute."""
    state = hass.states.get("sensor.moestuin_tip_of_the_day")
    assert state is not None
    assert state.state in state.attributes["tips"]
    assert len(state.attributes["tips"]) >= 3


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


def test_every_crop_has_an_icon() -> None:
    """Each crop in the fixed list has its own drawn icon, known to the card."""
    import json
    import re
    from pathlib import Path

    base = Path(__file__).parent.parent / "custom_components" / "moestuin"
    crops = [c["id"] for c in json.loads((base / "data" / "crops.json").read_text())["crops"]]
    card = (base / "frontend" / "moestuin-card.js").read_text()
    known = set(re.findall(r'"([a-z_]+)"', card[card.index("const CROP_ICONS") : card.index("]);", card.index("const CROP_ICONS"))]))
    for crop in crops:
        icon = base / "frontend" / "icons" / f"{crop}.svg"
        assert icon.is_file(), crop
        assert icon.read_text().startswith("<svg"), crop
        assert crop in known, crop
    assert (base / "frontend" / "icons" / "sprout.svg").is_file()


async def test_icons_are_served(hass: HomeAssistant, hass_client, fake_frontend, entry) -> None:
    """The crop icons are served next to the card."""
    assert await async_setup_component(hass, "http", {})
    client = await hass_client()
    resp = await client.get("/moestuin_static/icons/tomato.svg")
    assert resp.status == 200
    assert "<svg" in await resp.text()


def test_one_picture_style() -> None:
    """Every plant uses its watercolour icon; the old separate paintings are gone."""
    from pathlib import Path

    base = Path(__file__).parent.parent / "custom_components" / "moestuin" / "frontend"
    assert not (base / "paintings").exists()
    assert "paintings" not in (base / "moestuin-card.js").read_text()
    for icon in (base / "icons").glob("*.svg"):
        assert 'filter="url(#wash)"' in icon.read_text(), icon.name


def test_microgreen_pictures_exist() -> None:
    """Every microgreen has its tray picture."""
    import json
    from pathlib import Path

    base = Path(__file__).parent.parent / "custom_components" / "moestuin"
    for item in json.loads((base / "data" / "microgreens.json").read_text())["microgreens"]:
        assert (base / "frontend" / "microgreens" / f"{item['id']}.webp").is_file(), item["id"]


@pytest.mark.skipif(shutil.which("node") is None, reason="needs Node.js")
@pytest.mark.parametrize(
    ("language", "names"),
    [
        ("nl", ["Mijn tuin", "Activiteiten", "Kiemgroenten", "Encyclopedie"]),
        ("en-GB", ["My garden", "Activities", "Microgreens", "Plant guide"]),
        ("fr", ["Mon potager", "Activités", "Micropousses", "Encyclopédie"]),
        ("de", ["Mein Garten", "Aktivitäten", "Microgreens", "Lexikon"]),
        ("es", ["My garden", "Activities", "Microgreens", "Plant guide"]),
    ],
)
def test_panel_buttons_have_names(language: str, names: list[str]) -> None:
    """The buttons of the wide layout are named in every language."""
    panel = Path(__file__).parent.parent / "custom_components/moestuin/frontend/moestuin-panel.js"
    script = """
      let html = "";
      const node = { set innerHTML(value) { html = value; }, getElementById: () => ({ appendChild() {} }), querySelectorAll: () => [] };
      globalThis.HTMLElement = class { attachShadow() { this.shadowRoot = node; } toggleAttribute() {} };
      globalThis.customElements = { get: () => undefined, define: (name, cls) => { globalThis.Panel = cls; } };
      globalThis.document = { createElement: () => ({ setConfig() {} }) };
      await import(process.argv[1]);
      const panel = new Panel();
      panel._hass = { locale: { language: process.argv[2] } };
      panel._wireViews = () => {};
      panel._build(true);
      console.log(JSON.stringify([...html.matchAll(/data-view="[a-z]+">([^<]*)</g)].map((m) => m[1])));
    """
    result = subprocess.run(
        ["node", "--input-type=module", "-e", script, panel.as_uri(), language],
        capture_output=True, text=True, check=True, timeout=30,
    )
    assert json.loads(result.stdout) == names
