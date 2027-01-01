"""Sensors for the Harvestino integration."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import EntityCategory, UnitOfTemperature
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .const import ACTION_HARVEST, ACTION_PLANT_OUT, ACTION_SOW_OUTDOORS, ACTIONS, CONF_SHOP_LINKS
from .barometer import trend_of
from .coordinator import WeatherCoordinator
from .data import MoestuinConfigEntry
from .entity import MoestuinEntity
from .locations import COVERED, early_crops, own_early_plants, place_months
from .soils import crop_soils, ground_facts
from .microgreens_sensor import MicrogreensSensor
from .planning import bed_suggestions
from .checkups import open_count
from .climate import AUTO, CONF_CLIMATE, sow_season
from .task_weather import best_days
from .water import bed_water_status
from .who import viewers
from .texts import MONTHS
from .year_plan_sensor import YearPlanSensor


async def async_setup_entry(
    hass: HomeAssistant,
    entry: MoestuinConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Set up the Harvestino sensors."""
    crop_database = CropDatabaseSensor(entry)
    # The list of all crops takes half a second to build: do that once, outside the event loop.
    await hass.async_add_executor_job(crop_database.build_attributes)
    entities: list[SensorEntity] = [
        crop_database,
        GardenSensor(entry),
        WeatherTodaySensor(entry),
        TipSensor(entry),
        SeedStockSensor(entry),
        PestsSensor(entry),
        YearPlanSensor(entry),
        MicrogreensSensor(entry),
    ]
    entities.extend(ThisMonthSensor(entry, action) for action in ACTIONS)
    async_add_entities(entities)


class CropDatabaseSensor(MoestuinEntity, SensorEntity):
    """Number of crops in the built-in database."""

    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_icon = "mdi:database"
    # The list is static and large: don't store it in the history database.
    _unrecorded_attributes = frozenset({"crops", "varieties"})

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(entry, "crop_database")
        self._attributes: dict[str, Any] | None = None
        self._attributes_key: tuple[Any, ...] | None = None

    @property
    def native_value(self) -> int:
        """Return the number of crops."""
        return len(self.data.crops)

    def _key(self) -> tuple[Any, ...]:
        """Return what the list depends on; the crops themselves never change while loaded."""
        data = self.data
        return (
            id(data.crops),
            data.language,
            data.option(CONF_CLIMATE, AUTO),
            bool(data.option(CONF_SHOP_LINKS, True)),
        )

    def build_attributes(self) -> dict[str, Any]:
        """Build the list of crops and keep it. Slow, so the setup runs it in the executor."""
        key = self._key()
        self._attributes = self._crop_attributes()
        self._attributes_key = key
        return self._attributes

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """List the crops, for pickers in the dashboard."""
        if self._attributes is None or self._attributes_key != self._key():
            return self.build_attributes()
        return self._attributes

    def _crop_attributes(self) -> dict[str, Any]:
        language = self.data.language
        return {
            "climate": self.data.crops.zone,
            "climate_auto": self.data.option(CONF_CLIMATE, AUTO) == AUTO,
            "crops": sorted(
                (
                    {
                        "id": crop.id,
                        "name": crop.name(language),
                        "months": {action: list(crop.months(action)) for action in ACTIONS},
                        "min_temp_c": crop.min_temp_c,
                        # The calendar under glass, for beds in a greenhouse or cold frame.
                        "place_months": {
                            location: place_months(
                                {a: crop.months(a) for a in ACTIONS}, crop.min_temp_c, location, self.data.crops.zone
                            )
                            for location in COVERED
                        },
                        "shop_url": self.data.shop_url(crop.name(language)),
                        "family": crop.family,
                        "friends": self.data.crops.friends(crop.id),
                        "enemies": self.data.crops.enemies(crop.id),
                        "soils": crop_soils(crop, language),
                    }
                    for crop in self.data.crops.crops
                ),
                key=lambda item: item["name"],
            ),
            "varieties": sorted(
                (
                    {
                        "id": variety.id,
                        "crop_id": variety.crop_id,
                        "name": variety.name(language),
                        "type": variety.type(language),
                    }
                    for variety in self.data.crops.varieties
                ),
                key=lambda item: item["name"],
            ),
        }


class ThisMonthSensor(MoestuinEntity, SensorEntity):
    """What can be sown, planted out or harvested this month."""

    _attr_native_unit_of_measurement = None

    ICONS = {
        "sow_indoors": "mdi:home-variant",
        "sow_outdoors": "mdi:seed",
        "plant_out": "mdi:shovel",
        "harvest": "mdi:basket",
    }

    def __init__(self, entry: MoestuinConfigEntry, action: str) -> None:
        """Initialize the sensor."""
        super().__init__(entry, f"this_month_{action}")
        self._action = action
        self._attr_icon = self.ICONS[action]

    async def async_added_to_hass(self) -> None:
        """Refresh when the garden changes, and just after midnight for a new month."""
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(
            async_track_time_change(self.hass, self._midnight, hour=0, minute=0, second=5)
        )

    @callback
    def _midnight(self, _now: Any) -> None:
        self.async_write_ha_state()

    def _crops(self) -> list[Any]:
        in_garden = (plant.crop_id for plant in self.data.garden.growing)
        return self.data.crops.for_month(dt_util.now().month, in_garden)[self._action]

    def _ripe(self) -> list[str]:
        """Return the user's own plants that can be harvested now."""
        garden, today = self.data.garden, dt_util.now().date()
        return sorted({p.name for p in garden.growing if p.ready_to_harvest(today, garden.location_of(p))})

    @property
    def native_value(self) -> int:
        """Return how many crops fit this month, and for the harvest how many plants are ripe."""
        return len(self._ripe() if self._action == ACTION_HARVEST else self._crops())

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """List the crops by name, and mark the ones in the user's garden."""
        language = self.data.language
        if self._action == ACTION_HARVEST:
            ripe = self._ripe()
            month = MONTHS[language][dt_util.now().month - 1]
            return {"month": month, "crops": ripe, "in_my_garden": ripe, "under_glass": {}, "my_plants_under_glass": []}
        in_garden = {plant.crop_id for plant in self.data.garden.growing}
        crops = self._crops()
        return {
            "month": MONTHS[language][dt_util.now().month - 1],
            "crops": sorted(crop.name(language) for crop in crops),
            "in_my_garden": sorted(crop.name(language) for crop in crops if crop.id in in_garden),
            # Extra possibilities under glass: for sowing and planting all crops, and the user's own plants.
            "under_glass": early_crops(self.data, dt_util.now().month, [self._action])
            if self._action in (ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT)
            else {},
            "my_plants_under_glass": own_early_plants(self.data, dt_util.now().month, self._action),
        }


class GardenSensor(MoestuinEntity, SensorEntity):
    """The plants in the user's garden."""

    _attr_icon = "mdi:flower-tulip-outline"
    # Too much for the history: Home Assistant leaves everything out above 16 kB, with a warning every time.
    _unrecorded_attributes = frozenset({"plants", "beds", "reviews", "surface_areas"})

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(entry, "garden")

    async def async_added_to_hass(self) -> None:
        """Update whenever the garden changes, and at midnight for the suggestions."""
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(
            async_track_time_change(self.hass, self._midnight, hour=0, minute=0, second=5)
        )

    @callback
    def _midnight(self, _now: Any) -> None:
        self.async_write_ha_state()

    @property
    def native_value(self) -> int:
        """Return how many plants are growing."""
        return len(self.data.garden.growing)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the plants with their details."""
        language = self.data.language
        garden = self.data.garden
        today = dt_util.now().date()

        def rotation(plant: Any) -> list[dict[str, Any]]:
            year = plant.season_year
            if plant.harvested or year is None:
                return []
            return [
                {"name": other.name, "year": other.season_year}
                for other in garden.rotation_conflicts(plant.bed_id, plant.family, year, plant.uid)
            ]

        return {
            "plants": [
                {
                    **plant.as_attributes(language, garden.location_of(plant)),
                    "next_fertilize": feed.isoformat() if (feed := garden.next_feed(plant, today)) else None,
                    "shop_url": self.data.shop_url(plant.name),
                    "rotation_warning": rotation(plant),
                    **ground_facts(
                        self.data.crops.get(plant.crop_id) if plant.crop_id else None, plant.ground, language
                    ),
                }
                for plant in garden.plants
            ],
            "beds": [
                {
                    **bed.as_attributes(),
                    **bed_suggestions(garden, self.data.crops, bed, today.year, today.month),
                    "water": bed_water_status(self.hass, garden, bed, self.data.weather.data, today),
                }
                for bed in garden.beds
            ],
            # How the screens show everything, see moestuin-card.js.
            "preferences": {"language": language, **self.data.units.as_dict()},
            # These users can only look, so their screens leave out the buttons to change things.
            "viewers": viewers(self.hass),
            "soil": garden.soil,
            "surface": garden.surface,
            "surface_areas": garden.surface_areas,
            "plan": {"width": garden.plan_width, "length": garden.plan_length},
            "reviews": garden.reviews(),
            "notebook_changed": garden.notebook_changed,
            "sow_trays_changed": garden.sow_trays_changed,
            "tasks_changed": garden.tasks_changed,
            "open_checkups": open_count(self.data, today),
            "shop_name": self.data.shop.name if self.data.shop.active else None,
        }


class WeatherTodaySensor(MoestuinEntity, CoordinatorEntity[WeatherCoordinator], SensorEntity):
    """Today's temperature with the forecast for the coming 5 days."""

    _attr_device_class = SensorDeviceClass.TEMPERATURE
    _attr_native_unit_of_measurement = UnitOfTemperature.CELSIUS

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the sensor."""
        MoestuinEntity.__init__(self, entry, "weather_today")
        CoordinatorEntity.__init__(self, entry.runtime_data.weather)

    async def async_added_to_hass(self) -> None:
        """Also update when the garden changes: the best days depend on what grows there."""
        await super().async_added_to_hass()
        self.async_on_remove(self._entry.runtime_data.garden.async_add_listener(self.async_write_ha_state))

    @property
    def available(self) -> bool:
        """Return True when there is weather data."""
        return super().available and self.coordinator.data is not None

    @property
    def native_value(self) -> float | None:
        """Return the current temperature."""
        return self.coordinator.data.temperature

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return today's weather and the forecast."""
        weather = self.coordinator.data
        today = weather.today
        return {
            "condition": weather.condition,
            "high": today.high if today else None,
            "low": today.low if today else None,
            "precipitation": today.precipitation if today else None,
            "forecast": [day.as_dict() for day in weather.days[1:]],
            "pressure": weather.pressure,
            "pressure_change": weather.pressure_change,
            "pressure_trend": trend_of(weather.pressure_change),
            "weather_entity": self.coordinator.weather_entity,
            "best_days": best_days(
                weather, self.data.garden, dt_util.now().date(), self.hass, sow_season(self.data.crops.zone)
            ),
        }


class TipSensor(MoestuinEntity, SensorEntity):
    """A garden tip that changes every day."""

    _attr_icon = "mdi:lightbulb-on-outline"

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(entry, "tip")

    async def async_added_to_hass(self) -> None:
        """Pick a new tip just after midnight, and when the garden changes."""
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(
            async_track_time_change(self.hass, self._midnight, hour=0, minute=0, second=5)
        )

    @callback
    def _midnight(self, _now: Any) -> None:
        self.async_write_ha_state()

    @property
    def native_value(self) -> str:
        """Return today's tip."""
        return self.data.tips.of_the_day(
            dt_util.now().date(), self.data.language, self.data.crops.zone, self.data.garden.standing_crops(dt_util.now().date())
        )

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return all tips for this month."""
        return {
            "tips": self.data.tips.for_month(
                dt_util.now().month, self.data.language, self.data.crops.zone,
                self.data.garden.standing_crops(dt_util.now().date()),
            )
        }


class SeedStockSensor(MoestuinEntity, SensorEntity):
    """The seeds you have in stock."""

    _attr_icon = "mdi:seed-outline"

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(entry, "seeds")

    async def async_added_to_hass(self) -> None:
        """Update whenever the garden changes, and at midnight."""
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(
            async_track_time_change(self.hass, self._midnight, hour=0, minute=0, second=5)
        )

    @callback
    def _midnight(self, _now: Any) -> None:
        self.async_write_ha_state()

    @property
    def native_value(self) -> int:
        """Return how many seed packets you have."""
        return len(self.data.garden.seeds)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """List the seeds with their status and a 'buy again' link."""
        today = dt_util.now().date()
        seeds = []
        for seed in sorted(self.data.garden.seeds, key=lambda s: (s.name.casefold(), s.variety or "")):
            item = seed.as_attributes(self.data.crops, today)
            item["shop_url"] = self.data.shop_url(seed.name)
            seeds.append(item)
        return {"seeds": seeds}


class PestsSensor(MoestuinEntity, SensorEntity):
    """Pests and diseases to watch for this month, for the plants in your garden."""

    _attr_icon = "mdi:bug-outline"
    _unrecorded_attributes = frozenset({"active"})

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(entry, "pests")

    async def async_added_to_hass(self) -> None:
        """Update whenever the garden changes, and at midnight."""
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(
            async_track_time_change(self.hass, self._midnight, hour=0, minute=0, second=5)
        )

    @callback
    def _midnight(self, _now: Any) -> None:
        self.async_write_ha_state()

    def _active(self) -> list[dict[str, Any]]:
        today = dt_util.now().date()
        plants = [(p.crop_id, p.name) for p in self.data.garden.outside(today)]
        return self.data.pests.active(today.month, plants, self.data.language)

    @property
    def native_value(self) -> int:
        """Return how many pests to watch for now."""
        return len(self._active())

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """List them with symptoms and natural remedies."""
        return {"active": self._active()}
