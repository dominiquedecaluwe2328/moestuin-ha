"""Sensor with the automatic year plan and crop suggestions."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorEntity
from homeassistant.core import callback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from .climate import season_start
from .data import MoestuinConfigEntry
from .entity import MoestuinEntity
from .suggestions import suggest_crops
from .year_plan import default_year, describe_plan


class YearPlanSensor(MoestuinEntity, SensorEntity):
    """The plan for the season: what grows when and in which bed."""

    _attr_icon = "mdi:calendar-star"
    _unrecorded_attributes = frozenset({"plan", "suggestions", "plannable"})

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(entry, "year_plan")

    async def async_added_to_hass(self) -> None:
        """Update whenever the plan or the garden changes, and at midnight."""
        self.async_on_remove(self.data.year_plans.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(
            async_track_time_change(self.hass, self._midnight, hour=0, minute=0, second=5)
        )

    @callback
    def _midnight(self, _now: Any) -> None:
        self.async_write_ha_state()

    @property
    def native_value(self) -> int:
        """Return how many crops are in the plan."""
        plan = self.data.year_plans.current(dt_util.now().date())
        return len({block.crop_id for block in plan.blocks}) if plan else 0

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the plan, the crops to choose from and suggestions for this garden."""
        data = self.data
        today = dt_util.now().date()
        start = season_start(data.crops.zone)
        yields = data.year_plans.yields
        plan = data.year_plans.current(today)
        return {
            "default_year": default_year(today, start),
            "season_start": start,
            "plan": describe_plan(plan, data.garden, data.crops, yields, data.language, data.shop_url)
            if plan
            else None,
            "plannable": [crop.id for crop in data.crops.crops if yields.get(crop)],
            "suggestions": suggest_crops(data.garden, data.crops, yields, plan, today, data.language),
        }
