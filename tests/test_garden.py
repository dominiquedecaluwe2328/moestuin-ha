"""Tests for 'My garden', the AI fill-in and the add_plant action."""

from datetime import date

from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse

from custom_components.moestuin.ai import clean_ai_details
from custom_components.moestuin.const import DOMAIN

TODO = "todo.moestuin_my_garden"


async def test_add_known_crop_via_list(hass: HomeAssistant, entry) -> None:
    """Typing a known crop in the list fills in details and a photo."""
    await hass.services.async_call(
        "todo", "add_item", {"item": "tomaat"}, target={"entity_id": TODO}, blocking=True
    )
    items = await hass.services.async_call(
        "todo", "get_items", {}, target={"entity_id": TODO}, blocking=True, return_response=True
    )
    item = items[TODO]["items"][0]
    assert item["summary"] == "Tomaat"
    assert "Water: veel" in item["description"]
    assert "Uitplanten: mei - juni" in item["description"]
    assert "Hoeveelheid water: ±25 liter per m² per week" in item["description"]
    assert "Smaak: Zoet-zuur" in item["description"]
    assert "Minimale kiemtemperatuur: 15°C" in item["description"]
    assert "Afstand tussen de rijen: 90 cm" in item["description"]
    assert "Extra aandacht: Dief wekelijks" in item["description"]

    garden = hass.states.get("sensor.moestuin_my_garden")
    assert garden.state == "1"
    plant = garden.attributes["plants"][0]
    assert plant["photo_url"] == "https://upload.wikimedia.org/tomaat.jpg"
    assert plant["source"] == "database"

    month = hass.states.get("sensor.moestuin_harvest_this_month")
    assert month is not None


async def test_add_variety(hass: HomeAssistant, entry) -> None:
    """A variety keeps its crop (icons, neighbours, pests) but brings its own details."""
    await hass.services.async_call(
        "todo", "add_item", {"item": "Moneymaker"}, target={"entity_id": TODO}, blocking=True
    )
    items = await hass.services.async_call(
        "todo", "get_items", {}, target={"entity_id": TODO}, blocking=True, return_response=True
    )
    item = items[TODO]["items"][0]
    assert item["summary"] == "Tomaat 'Moneymaker'"
    assert "Minimale kiemtemperatuur: 15°C" in item["description"]
    assert "Afstand tussen de rijen: 90 cm" in item["description"]
    assert "Extra aandacht: Dief wekelijks" in item["description"]
    assert "Uitplanten: mei" in item["description"]

    plant = hass.states.get("sensor.moestuin_my_garden").attributes["plants"][0]
    assert plant["crop_id"] == "tomato"
    assert plant["variety"] == "moneymaker"
    assert plant["variety_type"] == "ronde trostomaat, klassieker"
    assert plant["germination_min_c"] == 15
    assert plant["row_spacing_cm"] == 90
    assert plant["water_l_m2_week"] == 25
    assert set(plant["tips"]) == {"thinning", "water", "fertilizer", "care", "taste", "cooking", "dishes"}
    assert "Gerechten: Tomaat-mozzarella" in item["description"]


async def test_add_unknown_crop_uses_ai(hass: HomeAssistant, entry) -> None:
    """An unknown plant is filled in by the AI Task integration."""
    calls: list[ServiceCall] = []

    async def generate(call: ServiceCall):
        calls.append(call)
        return {
            "conversation_id": "1",
            "data": {
                "name": "Arracacha",
                "sun": "full_sun",
                "water": "medium",
                "feeding": "light",
                "soil": "loose",
                "min_temp_c": "0",
                "spacing_cm": 40,
                "plant_out": ["5"],
                "harvest": ["11", "12"],
                "wikipedia_title": "Arracacha (plant)",
            },
        }

    hass.services.async_register(
        "ai_task", "generate_data", generate, supports_response=SupportsResponse.ONLY
    )
    response = await hass.services.async_call(
        DOMAIN,
        "add_plant",
        {"crop": "Arracacha", "planted_on": date(2026, 5, 1), "notes": "achter de schuur"},
        blocking=True,
        return_response=True,
    )
    assert len(calls) == 1
    assert "Arracacha" in calls[0].data["instructions"]
    assert response["source"] == "ai"
    assert response["water"] == "gemiddeld"
    assert response["planted_on"] == "2026-05-01"
    assert response["photo_url"] is None


async def test_add_unknown_crop_without_ai(hass: HomeAssistant, entry) -> None:
    """Without AI an unknown plant is still added."""
    response = await hass.services.async_call(
        DOMAIN, "add_plant", {"crop": "Arracacha"}, blocking=True, return_response=True
    )
    assert response["source"] == "manual"


async def test_harvest_and_delete(hass: HomeAssistant, entry) -> None:
    """Ticking off marks a plant harvested; removing deletes it."""
    await hass.services.async_call(
        "todo", "add_item", {"item": "Tomaat"}, target={"entity_id": TODO}, blocking=True
    )
    await hass.services.async_call(
        "todo", "update_item", {"item": "Tomaat", "status": "completed"},
        target={"entity_id": TODO}, blocking=True,
    )
    assert hass.states.get("sensor.moestuin_my_garden").state == "0"
    await hass.services.async_call(
        "todo", "remove_item", {"item": "Tomaat"}, target={"entity_id": TODO}, blocking=True
    )
    assert hass.states.get(TODO).state == "0"


def test_clean_ai_details_rejects_bad_values() -> None:
    """Invalid AI values are dropped instead of stored."""
    details = clean_ai_details(
        {"sun": "moon", "water": "high", "min_temp_c": "cold", "harvest": ["13", "x", 7]}
    )
    assert "sun" not in details
    assert details["water"] == "high"
    assert "min_temp_c" not in details
    assert details["harvest"] == [7]
