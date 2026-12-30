"""Actions for the automatic year plan."""

from __future__ import annotations

from collections.abc import Callable
from functools import partial
from typing import Any

import voluptuous as vol

from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .climate import season_start, season_year
from .const import ATTR_ACTION, ATTR_BED, ATTR_DATE, ATTR_YEAR, DOMAIN
from .data import MoestuinData
from .plans import YEAR_PLAN
from .year_plan import (
    AMOUNTS,
    GROUND_ACTIONS,
    YearPlan,
    block_action,
    default_year,
    describe_plan,
    make_plan,
    move_block,
    waiting_plant,
)
from .who import as_caller

SERVICE_MAKE_YEAR_PLAN = "make_year_plan"
SERVICE_DELETE_YEAR_PLAN = "delete_year_plan"
SERVICE_MOVE_PLAN_BLOCK = "move_plan_block"
SERVICE_COMPLETE_PLAN_TASK = "complete_plan_task"

ATTR_PERSONS = "persons"
ATTR_CROPS = "crops"
ATTR_BLOCK_ID = "block_id"

YEAR = vol.All(vol.Coerce(int), vol.Range(min=2020, max=2100))
WISH = vol.Any(
    vol.Schema({vol.Required("crop"): cv.string, vol.Optional("amount", default="normal"): vol.In(list(AMOUNTS))}),
    vol.All(cv.string, lambda name: {"crop": name, "amount": "normal"}),
)
MAKE_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_CROPS): vol.All(cv.ensure_list, vol.Length(min=1), [WISH]),
        vol.Optional(ATTR_PERSONS, default=2): vol.All(vol.Coerce(int), vol.Range(min=1, max=20)),
        vol.Optional(ATTR_YEAR): YEAR,
    }
)
DELETE_SCHEMA = vol.Schema({vol.Required(ATTR_YEAR): YEAR})
MOVE_SCHEMA = vol.Schema({vol.Required(ATTR_BLOCK_ID): cv.string, vol.Required(ATTR_BED): cv.string})
COMPLETE_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_BLOCK_ID): cv.string,
        vol.Required(ATTR_ACTION): vol.In(["sow_indoors", *GROUND_ACTIONS]),
        vol.Optional(ATTR_DATE): cv.date,
    }
)


def _error(key: str, **placeholders: str) -> ServiceValidationError:
    return ServiceValidationError(
        translation_domain=DOMAIN, translation_key=key, translation_placeholders=placeholders or None
    )


def async_register_year_plan_services(hass: HomeAssistant, loaded: Callable[[], MoestuinData]) -> None:
    """Register the actions."""

    def described(data: MoestuinData, plan: YearPlan) -> dict[str, Any]:
        return describe_plan(plan, data.garden, data.crops, data.year_plans.yields, data.language, data.shop_url)

    async def make_year_plan(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        data.account.require(YEAR_PLAN, data.language)
        today = dt_util.now().date()
        start = season_start(data.crops.zone)
        year = call.data.get(ATTR_YEAR) or default_year(today, start)
        if year < season_year(today, start):
            raise _error("plan_year_past")
        wishes: dict[str, dict[str, str]] = {}
        for wish in call.data[ATTR_CROPS]:
            crop = data.crops.find(wish["crop"])
            if data.year_plans.yields.get(crop) is None:
                raise _error("plan_unknown_crop", crop=wish["crop"])
            wishes[crop.id] = {"crop_id": crop.id, "amount": wish["amount"]}  # type: ignore[union-attr]
        plan = await hass.async_add_executor_job(
            partial(
                make_plan,
                data.garden,
                data.crops,
                data.year_plans.yields,
                year=year,
                persons=call.data[ATTR_PERSONS],
                wishes=list(wishes.values()),
                today=today,
                previous=data.year_plans.get(year),
            )
        )
        await data.year_plans.async_save(plan)
        return described(data, plan)

    async def delete_year_plan(call: ServiceCall) -> None:
        await loaded().year_plans.async_delete(call.data[ATTR_YEAR])

    async def move_plan_block(call: ServiceCall) -> None:
        """Put a planned crop in another bed; a plant that was started moves along."""
        data = loaded()
        if (found := data.year_plans.find_block(call.data[ATTR_BLOCK_ID])) is None:
            raise _error("plan_block_not_found")
        plan, block = found
        if (bed := data.garden.find_bed(call.data[ATTR_BED])) is None:
            raise _error("bed_not_found")
        crop = data.crops.get(block.crop_id)
        if crop is None or (info := data.year_plans.yields.get(crop)) is None:
            raise _error("plan_block_not_found")
        move_block(block, bed, data.garden, crop, info, plan.start)
        if block.plant_uid and data.garden.get(block.plant_uid):
            await data.async_move_plant(block.plant_uid, bed.id)
        await data.year_plans.async_save(plan)

    async def complete_plan_task(call: ServiceCall) -> ServiceResponse:
        """Record a task of the plan in the planting diary, adding the plant when needed."""
        data = loaded()
        if (found := data.year_plans.find_block(call.data[ATTR_BLOCK_ID])) is None:
            raise _error("plan_block_not_found")
        plan, block = found
        action = call.data[ATTR_ACTION]
        crop = data.crops.get(block.crop_id)
        if crop is None or not block_action(block, action):
            raise _error("plan_block_not_found")
        day = call.data.get(ATTR_DATE) or dt_util.now().date()
        bed = data.garden.find_bed(block.bed_id)
        plant = data.garden.get(block.plant_uid) if block.plant_uid else None
        plant = plant or waiting_plant(data.garden, crop.id)
        if plant is None:
            plant = await data.async_add_plant(hass, crop.id, day, None, action, bed.id if bed else None)
        elif not any(item["action"] == action for item in plant.log):
            plant.add_log(action, day)
            plant.put_in(bed.id if bed else plant.bed_id)
            await data.garden.async_update(plant)
        if plant.count is None and block.count:
            plant.count = block.count  # to compare the harvest per plant later
            await data.garden.async_update(plant)
        block.plant_uid = plant.uid
        await data.year_plans.async_save(plan)
        return plant.as_attributes(data.language)

    hass.services.async_register(
        DOMAIN, SERVICE_MAKE_YEAR_PLAN, make_year_plan, schema=MAKE_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
    hass.services.async_register(DOMAIN, SERVICE_DELETE_YEAR_PLAN, delete_year_plan, schema=DELETE_SCHEMA)
    hass.services.async_register(DOMAIN, SERVICE_MOVE_PLAN_BLOCK, move_plan_block, schema=MOVE_SCHEMA)
    hass.services.async_register(
        DOMAIN,
        SERVICE_COMPLETE_PLAN_TASK,
        as_caller(hass, complete_plan_task),
        schema=COMPLETE_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
