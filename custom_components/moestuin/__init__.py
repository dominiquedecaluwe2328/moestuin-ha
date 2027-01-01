"""The Harvestino (vegetable garden) integration."""

from __future__ import annotations

from datetime import datetime
from functools import partial
from pathlib import Path
import uuid

import voluptuous as vol

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_call_later, async_track_time_change, async_track_time_interval
from homeassistant.helpers.typing import ConfigType
from homeassistant.util import dt as dt_util

from .activities import async_register_activities
from .backup import async_register_backup
from .checkups import WeatherWatcher, async_register_checkups
from .climate import garden_location, garden_zone
from .const import (
    ATTR_ACTION,
    ATTR_JOB,
    ATTR_LOG,
    ATTR_RATING,
    ATTR_VERDICT,
    NAME,
    OLD_NAME,
    PLUS_URL,
    SERVICE_REVIEW_PLANT,
    VERDICTS,
    CONF_AI_TASK_ENTITY,
    CONF_LANGUAGE,
    LOG_PROBLEM,
    SERVICE_IDENTIFY_PROBLEM,
    ATTR_MINUTES,
    ATTR_MOISTURE_ENTITY,
    ATTR_MOISTURE_MIN,
    ATTR_VALVE_ENTITY,
    ATTR_WATER_MINUTES,
    SERVICE_WATER_BED,
    ATTR_SEED_ID,
    ATTR_USE_BY,
    ATTR_GERMINATION,
    ATTR_TESTED_ON,
    ATTR_STORAGE,
    ATTR_VARIETY,
    ATTR_YEAR,
    SERVICE_DELETE_SEED,
    SERVICE_SAVE_SEED,
    ATTR_AMOUNT,
    ATTR_AREA,
    ATTR_PHOTO,
    ATTR_UNIT,
    HARVEST_UNITS,
    MEDIA_FOLDER,
    ATTR_BED,
    ATTR_BELONGS_TO,
    ATTR_BED_ID,
    ATTR_BEDS,
    ATTR_EVERYWHERE,
    ATTR_SPOTS,
    ATTR_LENGTH,
    ATTR_NAME,
    ATTR_WIDTH,
    ATTR_X,
    ATTR_Y,
    ATTR_CROP,
    ATTR_DATE,
    ATTR_ENTRY_ID,
    ATTR_NOTES,
    ATTR_PLANT,
    ATTR_PLANTS,
    ATTR_PLANTED_ON,
    CONF_SIDEBAR,
    KEEP_PANEL,
    DEFAULT_LANGUAGE,
    DOMAIN,
    LOG_ACTIONS,
    SERVICE_ADD_PLANT,
    SERVICE_LOG_ACTION,
    SERVICE_DELETE_BED,
    SERVICE_ARRANGE_BED,
    SERVICE_MOVE_PLANT,
    SERVICE_REMOVE_LOG_ENTRY,
    SERVICE_SAVE_BED,
    SERVICE_SET_PLAN,
)
from .contact import async_register_contact
from .example_gardens import async_register_example_gardens
from .garden import Bed
from .locations import ATTR_LOCATION, DEFAULT_SIZE, LOCATIONS, OPEN, place_text
from .harvests import ATTR_COUNT, MAX_COUNT, async_register_harvests
from .notebook import async_register_notebook
from .pests import NoAi, Pests, async_identify, async_register_pests
from .planting import ATTR_SUN, SUN, async_register_planting
from .plans import REFRESH_INTERVAL, Account, async_register_plans
from .preferences import async_register_preferences
from .pruning import async_register_pruning
from .raising import async_register_raising
from .units import garden_units
from .seeds import Seed
from .setup_wizard import async_register_setup_garden
from .start import async_register_start
from .soils import ATTR_SOIL, BED_SOILS, GARDEN_SOILS, SERVICE_SET_SOIL, UNKNOWN, async_register_soils
from .coordinator import WeatherCoordinator
from .crops import CropDatabase
from .data import MoestuinConfigEntry, MoestuinData
from .frontend import async_register_app_panel, async_register_card, async_remove_app_panel
from .garden import Garden
from .guide import async_register_guide
from .history import WeatherHistory, async_register_history
from .jobs import Jobs
from .microgreens import MicrogreenDatabase, Trays, async_register_microgreens
from .shapes import ATTR_CUTOUTS, ATTR_OUTLINE, CUTOUTS, OUTLINE, SPOTS
from .shop import Shop
from .support import async_register_support
from .surfaces import ATTR_AREAS, ATTR_SURFACE, SERVICE_SET_SURFACE, SET_SURFACE_SCHEMA
from .tasks import async_register_tasks
from .tips import Tips
from .notifications import async_setup_notifications
from .voice import async_setup_voice
from .who import as_caller, async_guard_actions
from .year_plan import YearPlans, Yields
from .year_plan_services import async_register_year_plan_services

PLATFORMS: list[Platform] = [
    Platform.BINARY_SENSOR,
    Platform.CALENDAR,
    Platform.SENSOR,
    Platform.TODO,
]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

COUNT = vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=1, max=MAX_COUNT)))
ADD_PLANT_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_CROP): cv.string,
        vol.Optional(ATTR_BELONGS_TO): cv.string,
        vol.Optional(ATTR_PLANTED_ON): cv.date,
        vol.Optional(ATTR_NOTES): cv.string,
        vol.Optional(ATTR_ACTION): vol.In(LOG_ACTIONS),
        vol.Exclusive(ATTR_BED, "where"): cv.string,
        vol.Optional(ATTR_COUNT): COUNT,
        # The same plant in several beds at once.
        vol.Exclusive(ATTR_BEDS, "where"): vol.All(
            cv.ensure_list,
            vol.Length(min=1, max=100),
            [{vol.Optional(ATTR_BED): vol.Any(None, cv.string), vol.Optional(ATTR_COUNT): COUNT}],
        ),
    }
)

LOG_ACTION_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_PLANT): cv.string,
        vol.Required(ATTR_ACTION): vol.In(LOG_ACTIONS),
        vol.Optional(ATTR_DATE): cv.date,
        vol.Optional(ATTR_NOTES): cv.string,
        vol.Optional(ATTR_BED): cv.string,
        vol.Optional(ATTR_AMOUNT): vol.All(vol.Coerce(float), vol.Range(min=0)),
        vol.Optional(ATTR_UNIT): vol.In(HARVEST_UNITS),
        vol.Optional(ATTR_PHOTO): vol.All(cv.string, vol.Match(r"^media-source://")),
        vol.Optional(ATTR_JOB): cv.string,
        vol.Optional(ATTR_EVERYWHERE): cv.boolean,
    }
)

SIZE = vol.All(vol.Coerce(int), vol.Range(min=10, max=100000))
SAVE_BED_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_BED_ID): cv.string,
        vol.Optional(ATTR_NAME): cv.string,
        vol.Optional(ATTR_X): vol.All(vol.Coerce(int), vol.Range(min=0, max=100000)),
        vol.Optional(ATTR_Y): vol.All(vol.Coerce(int), vol.Range(min=0, max=100000)),
        vol.Optional(ATTR_WIDTH): SIZE,
        vol.Optional(ATTR_LENGTH): SIZE,
        vol.Optional(ATTR_LOCATION): vol.In(LOCATIONS),
        vol.Optional(ATTR_SOIL): vol.Any(vol.In(BED_SOILS), None, ""),  # empty: the soil of the garden
        vol.Optional(ATTR_SUN): vol.Any(vol.In(SUN), None, ""),  # empty: not known
        vol.Optional(ATTR_OUTLINE): OUTLINE,
        vol.Optional(ATTR_CUTOUTS): CUTOUTS,
        vol.Optional(ATTR_MOISTURE_ENTITY): vol.Any(cv.entity_id, None, ""),
        vol.Optional(ATTR_MOISTURE_MIN): vol.Any(vol.All(vol.Coerce(float), vol.Range(min=0, max=100)), None),
        vol.Optional(ATTR_VALVE_ENTITY): vol.Any(cv.entity_domain(["valve", "switch"]), None, ""),
        vol.Optional(ATTR_WATER_MINUTES): vol.All(vol.Coerce(int), vol.Range(min=1, max=240)),
    }
)
WATER_BED_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_BED): cv.string,
        vol.Optional(ATTR_MINUTES): vol.All(vol.Coerce(int), vol.Range(min=1, max=240)),
        vol.Optional(ATTR_DATE): cv.date,
    }
)
IDENTIFY_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_PHOTO): vol.All(cv.string, vol.Match(r"^media-source://")),
        vol.Optional(ATTR_PLANT): cv.string,
        vol.Optional(ATTR_LOG, default=False): cv.boolean,
    }
)
SET_SOIL_SCHEMA = vol.Schema({vol.Required(ATTR_SOIL): vol.In([*GARDEN_SOILS, UNKNOWN])})
DELETE_BED_SCHEMA = vol.Schema({vol.Required(ATTR_BED_ID): cv.string})
SET_PLAN_SCHEMA = vol.Schema({vol.Required(ATTR_WIDTH): SIZE, vol.Required(ATTR_LENGTH): SIZE})
YEAR = vol.All(vol.Coerce(int), vol.Range(min=1990, max=2100))
SAVE_SEED_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_SEED_ID): cv.string,
        vol.Optional(ATTR_CROP): cv.string,
        vol.Optional(ATTR_VARIETY): vol.Any(cv.string, None),
        vol.Optional(ATTR_YEAR): vol.Any(YEAR, None),
        vol.Optional(ATTR_USE_BY): vol.Any(YEAR, None),
        vol.Optional(ATTR_AMOUNT): vol.Any(None, vol.Coerce(str)),
        vol.Optional(ATTR_NOTES): vol.Any(cv.string, None),
        vol.Optional(ATTR_GERMINATION): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=0, max=100))),
        vol.Optional(ATTR_TESTED_ON): vol.Any(None, cv.date),
        vol.Optional(ATTR_STORAGE): vol.Any(None, vol.All(cv.string, vol.Length(max=80))),
    }
)
DELETE_SEED_SCHEMA = vol.Schema({vol.Required(ATTR_SEED_ID): cv.string})
MOVE_PLANT_SCHEMA = vol.Schema({vol.Required(ATTR_PLANT): cv.string, vol.Optional(ATTR_BED): cv.string})
SPOT = vol.All(vol.Coerce(int), vol.Range(min=0, max=100000))
SIZE = vol.All(vol.Coerce(int), vol.Range(min=1, max=100000))
AREA_SCHEMA = vol.Schema(
    {vol.Required("x"): SPOT, vol.Required("y"): SPOT, vol.Required("width"): SIZE, vol.Required("length"): SIZE}
)
ARRANGE_BED_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_BED): cv.string,
        vol.Required(ATTR_PLANTS): vol.All(
            cv.ensure_list,
            vol.Length(min=1),
            [
                {
                    vol.Required(ATTR_PLANT): cv.string,
                    vol.Required(ATTR_AREA): vol.Any(None, AREA_SCHEMA),
                    vol.Optional(ATTR_SPOTS): SPOTS,
                    vol.Optional(ATTR_COUNT): COUNT,
                }
            ],
        ),
    }
)

REVIEW_PLANT_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_PLANT): cv.string,
        vol.Optional(ATTR_RATING): vol.All(vol.Coerce(int), vol.Range(min=1, max=5)),
        vol.Optional(ATTR_VERDICT): vol.In(VERDICTS),
        vol.Optional(ATTR_NOTES): vol.Any(cv.string, None),
    }
)
REMOVE_LOG_ENTRY_SCHEMA = vol.Schema(
    {vol.Required(ATTR_PLANT): cv.string, vol.Required(ATTR_ENTRY_ID): cv.string}
)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the Harvestino actions and the dashboard card."""
    await async_register_card(hass)
    async_register_guide(hass)
    async_register_activities(hass)
    async_register_backup(hass)
    async_register_contact(hass)
    async_register_history(hass)
    async_register_preferences(hass)
    async_register_pruning(hass)
    async_register_pests(hass)
    async_register_plans(hass)
    async_register_soils(hass)
    async_register_start(hass)
    async_register_support(hass)

    def loaded() -> MoestuinData:
        entries = hass.config_entries.async_loaded_entries(DOMAIN)
        if not entries:
            raise ServiceValidationError(
                translation_domain=DOMAIN, translation_key="not_loaded"
            )
        return entries[0].runtime_data

    async def add_plant(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        places = call.data.get(ATTR_BEDS) or [call.data]
        plants = await data.async_add_plants(
            hass,
            call.data[ATTR_CROP],
            [(place.get(ATTR_BED), place.get(ATTR_COUNT)) for place in places],
            call.data.get(ATTR_PLANTED_ON),
            call.data.get(ATTR_NOTES),
            call.data.get(ATTR_ACTION),
            call.data.get(ATTR_BELONGS_TO),
        )
        shown = [plant.as_attributes(data.language, data.garden.location_of(plant)) for plant in plants]
        return {**shown[0], "plants": [{key: item[key] for key in ("uid", "bed_id", "count")} for item in shown]}

    async def log_action(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        entries = await data.async_log_action(
            hass,
            call.data[ATTR_PLANT],
            call.data[ATTR_ACTION],
            call.data.get(ATTR_DATE) or dt_util.now().date(),
            call.data.get(ATTR_NOTES),
            call.data.get(ATTR_BED),
            call.data.get(ATTR_AMOUNT),
            call.data.get(ATTR_UNIT),
            call.data.get(ATTR_PHOTO),
            call.data.get(ATTR_JOB),
            call.data.get(ATTR_EVERYWHERE),
        )
        plant, entry = entries[0]
        return {
            "plant": plant.as_attributes(data.language, data.garden.location_of(plant)),
            "entry": entry,
            "entries": [{"plant": p.uid, "bed_id": p.bed_id, **item} for p, item in entries],
        }

    async def save_bed(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        garden = data.garden
        bed = garden.find_bed(call.data.get(ATTR_BED_ID))
        if bed is None:
            if call.data.get(ATTR_BED_ID):
                raise ServiceValidationError(translation_domain=DOMAIN, translation_key="bed_not_found")
            # New beds go below the others, so they never land on top of one.
            y = max((b.y + b.length for b in garden.beds), default=0)
            bed = Bed(id=uuid.uuid4().hex[:12], name=f"Bed {len(garden.beds) + 1}", y=y + 50 if garden.beds else 0)
            if (location := call.data.get(ATTR_LOCATION, OPEN)) != OPEN:
                bed.width, bed.length = DEFAULT_SIZE[location]
                same = sum(b.location == location for b in garden.beds)
                bed.name = place_text(data.language, f"name.{location}") + (f" {same + 1}" if same else "")
        for key in (ATTR_NAME, ATTR_X, ATTR_Y, ATTR_WIDTH, ATTR_LENGTH, ATTR_MOISTURE_ENTITY,
                    ATTR_MOISTURE_MIN, ATTR_VALVE_ENTITY, ATTR_WATER_MINUTES, ATTR_LOCATION, ATTR_SOIL, ATTR_SUN,
                    ATTR_OUTLINE, ATTR_CUTOUTS):
            if key in call.data:
                setattr(bed, key, call.data[key] if call.data[key] != "" else None)
        await garden.async_save_bed(bed)
        return bed.as_attributes()

    async def water_bed(call: ServiceCall) -> ServiceResponse:
        """Record that a bed got water, and run its valve when it has one."""
        garden = loaded().garden
        if (bed := garden.find_bed(call.data[ATTR_BED])) is None:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="bed_not_found")
        day = call.data.get(ATTR_DATE) or dt_util.now().date()
        minutes = call.data.get(ATTR_MINUTES) or bed.water_minutes
        ran_valve = False
        if bed.valve_entity and ATTR_DATE not in call.data:
            await _async_run_valve(hass, bed.valve_entity, minutes)
            ran_valve = True
        if not bed.last_watered or bed.last_watered < day.isoformat():
            bed.last_watered = day.isoformat()
        await garden.async_save_bed(bed)
        return {"bed": bed.name, "last_watered": bed.last_watered, "valve": ran_valve, "minutes": minutes if ran_valve else None}

    async def identify_problem(call: ServiceCall) -> ServiceResponse:
        """Let AI look at a photo of a plant and suggest natural remedies."""
        data = loaded()
        plant = data.garden.find(call.data[ATTR_PLANT]) if call.data.get(ATTR_PLANT) else None
        name = plant.name if plant else call.data.get(ATTR_PLANT)
        try:
            result = await async_identify(
                hass, data.pests, call.data[ATTR_PHOTO], name, data.language,
                data.option(CONF_AI_TASK_ENTITY),  # type: ignore[arg-type]
                data.crops.zone,
            )
        except NoAi as err:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="ai_missing") from err
        except HomeAssistantError as err:
            raise ServiceValidationError(
                translation_domain=DOMAIN, translation_key="ai_failed", translation_placeholders={"error": str(err)}
            ) from err
        if call.data[ATTR_LOG] and plant is not None and result["match"] != "healthy":
            # Photos in the diary come with Plus; the problem itself is always recorded.
            photo = None if data.account.limited else call.data[ATTR_PHOTO]
            plant.add_log(LOG_PROBLEM, dt_util.now().date(), result["problem"], photo=photo)
            await data.garden.async_update(plant)
        return result

    async def delete_bed(call: ServiceCall) -> None:
        garden = loaded().garden
        if (bed := garden.find_bed(call.data[ATTR_BED_ID])) is None:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="bed_not_found")
        await garden.async_delete_bed(bed.id)

    async def save_seed(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        garden = data.garden
        seed = garden.get_seed(call.data.get(ATTR_SEED_ID, ""))
        if seed is None:
            if ATTR_CROP not in call.data:
                raise ServiceValidationError(translation_domain=DOMAIN, translation_key="seed_needs_crop")
            seed = Seed(id=uuid.uuid4().hex[:12], name="")
        if ATTR_CROP in call.data:
            name = call.data[ATTR_CROP].strip()
            variety = data.crops.find_variety(name)
            crop = data.crops.get(variety.crop_id) if variety else data.crops.find(name)
            seed.crop_id = crop.id if crop else None
            seed.name = crop.name(data.language) if crop else name
            if variety and ATTR_VARIETY not in call.data:
                seed.variety = variety.short_names[0] if variety.short_names else variety.name(data.language)
        for key, attr in ((ATTR_VARIETY, "variety"), (ATTR_YEAR, "year"), (ATTR_USE_BY, "use_by"),
                          (ATTR_AMOUNT, "amount"), (ATTR_NOTES, "notes"), (ATTR_STORAGE, "storage")):
            if key in call.data:
                setattr(seed, attr, call.data[key] if call.data[key] != "" else None)
        if ATTR_GERMINATION in call.data:
            if call.data[ATTR_GERMINATION] != seed.germination:
                seed.tested_on = None  # another number: the old test does not belong to it
            seed.germination = call.data[ATTR_GERMINATION]
        if ATTR_TESTED_ON in call.data:
            tested = call.data[ATTR_TESTED_ON]
            seed.tested_on = tested.isoformat() if tested and seed.germination is not None else None
        await garden.async_save_seed(seed)
        today = dt_util.now().date()
        return seed.as_attributes(data.crops, today)

    async def delete_seed(call: ServiceCall) -> None:
        await loaded().garden.async_delete_seed(call.data[ATTR_SEED_ID])

    async def set_plan(call: ServiceCall) -> None:
        await loaded().garden.async_set_plan(call.data[ATTR_WIDTH], call.data[ATTR_LENGTH])

    async def set_surface(call: ServiceCall) -> None:
        await loaded().garden.async_set_surface(call.data.get(ATTR_SURFACE), call.data.get(ATTR_AREAS))

    async def set_soil(call: ServiceCall) -> None:
        soil = call.data[ATTR_SOIL]
        await loaded().garden.async_set_soil(None if soil == UNKNOWN else soil)

    async def move_plant(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        plant = await data.async_move_plant(call.data[ATTR_PLANT], call.data.get(ATTR_BED))
        return plant.as_attributes(data.language, data.garden.location_of(plant))

    async def arrange_bed(call: ServiceCall) -> None:
        await loaded().async_arrange_bed(call.data[ATTR_BED], call.data[ATTR_PLANTS])

    async def review_plant(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        plant = await data.async_review_plant(
            call.data[ATTR_PLANT],
            dt_util.now().date(),
            call.data.get(ATTR_RATING),
            call.data.get(ATTR_VERDICT),
            call.data.get(ATTR_NOTES),
        )
        return plant.as_attributes(data.language, data.garden.location_of(plant))

    async def remove_log_entry(call: ServiceCall) -> None:
        await loaded().async_remove_log_entry(call.data[ATTR_PLANT], call.data[ATTR_ENTRY_ID])

    hass.services.async_register(
        DOMAIN,
        SERVICE_ADD_PLANT,
        as_caller(hass, add_plant),
        schema=ADD_PLANT_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_LOG_ACTION,
        as_caller(hass, log_action),
        schema=LOG_ACTION_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_REMOVE_LOG_ENTRY, remove_log_entry, schema=REMOVE_LOG_ENTRY_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SAVE_BED, save_bed, schema=SAVE_BED_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(DOMAIN, SERVICE_DELETE_BED, delete_bed, schema=DELETE_BED_SCHEMA)
    hass.services.async_register(
        DOMAIN, SERVICE_IDENTIFY_PROBLEM, as_caller(hass, identify_problem), schema=IDENTIFY_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_WATER_BED, water_bed, schema=WATER_BED_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    async_register_setup_garden(hass, loaded)
    async_register_example_gardens(hass, loaded)
    hass.services.async_register(DOMAIN, SERVICE_SET_PLAN, set_plan, schema=SET_PLAN_SCHEMA)
    hass.services.async_register(DOMAIN, SERVICE_SET_SURFACE, set_surface, schema=SET_SURFACE_SCHEMA)
    hass.services.async_register(DOMAIN, SERVICE_SET_SOIL, set_soil, schema=SET_SOIL_SCHEMA)
    hass.services.async_register(
        DOMAIN, SERVICE_REVIEW_PLANT, review_plant, schema=REVIEW_PLANT_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SAVE_SEED, save_seed, schema=SAVE_SEED_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(DOMAIN, SERVICE_DELETE_SEED, delete_seed, schema=DELETE_SEED_SCHEMA)
    hass.services.async_register(
        DOMAIN, SERVICE_MOVE_PLANT, move_plant, schema=MOVE_PLANT_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(DOMAIN, SERVICE_ARRANGE_BED, arrange_bed, schema=ARRANGE_BED_SCHEMA)
    async_register_year_plan_services(hass, loaded)
    async_register_microgreens(hass, loaded)
    async_register_checkups(hass, loaded)
    async_register_planting(hass, loaded)
    async_register_raising(hass, loaded)
    async_register_notebook(hass, loaded)
    async_register_tasks(hass, loaded)
    async_register_harvests(hass, loaded)
    async_guard_actions(hass)  # the last one, so that it covers them all
    return True


async def async_setup_entry(hass: HomeAssistant, entry: MoestuinConfigEntry) -> bool:
    """Set up Harvestino from a config entry."""
    if entry.title == OLD_NAME:
        # Set up before v0.49, when the app had another name. A title the user chose stays.
        hass.config_entries.async_update_entry(entry, title=NAME)
    language = entry.options.get(CONF_LANGUAGE, entry.data.get(CONF_LANGUAGE, DEFAULT_LANGUAGE))
    crops = await hass.async_add_executor_job(
        partial(CropDatabase.load, zone=garden_zone(hass, entry), language=language, units=garden_units(hass, entry))
    )
    tips = await hass.async_add_executor_job(partial(Tips.load, language=language))
    shop = await hass.async_add_executor_job(Shop.load)
    pests = await hass.async_add_executor_job(partial(Pests.load, language=language, zone=crops.zone))
    garden = Garden(hass)
    await garden.async_load(crops, language)
    year_plans = YearPlans(hass, await hass.async_add_executor_job(Yields.load))
    await year_plans.async_load()
    trays = Trays(hass, await hass.async_add_executor_job(partial(MicrogreenDatabase.load, language=language)))
    await trays.async_load()
    jobs = await hass.async_add_executor_job(Jobs.load)
    account = Account(hass)
    await account.async_load()
    weather = WeatherCoordinator(hass, entry)
    entry.runtime_data = MoestuinData(
        crops=crops, garden=garden, weather=weather, tips=tips, shop=shop, entry=entry, pests=pests,
        year_plans=year_plans, trays=trays, jobs=jobs,
        history=WeatherHistory(hass, *garden_location(hass, entry)), account=account,
    )
    # The integration also works without weather, so don't block setup on it.
    entry.async_on_unload(weather.async_refresh_when_available())
    # A weather entity that is not there yet is no error: the listener above fetches as soon as it appears.
    if weather.source_available or not weather.weather_entity:
        await weather.async_refresh()
    entry.async_on_unload(WeatherWatcher(hass, entry.runtime_data).async_start())

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    async_setup_notifications(hass, entry)
    await async_setup_voice(hass, entry)
    await hass.async_add_executor_job(_make_media_folder, hass)

    async def _record_rain(now: datetime) -> None:
        weather = entry.runtime_data.weather.data
        if weather and weather.today and weather.today.precipitation is not None:
            await entry.runtime_data.garden.async_record_rain(dt_util.as_local(now).date(), weather.today.precipitation)

    entry.async_on_unload(async_track_time_change(hass, _record_rain, hour=23, minute=50, second=0))
    entry.async_create_background_task(
        hass, entry.runtime_data.async_fill_missing_photos(hass), "moestuin_fill_photos"
    )
    if PLUS_URL:
        entry.async_create_background_task(hass, account.async_refresh(), "moestuin_account")
        entry.async_on_unload(async_track_time_interval(hass, account.async_refresh, REFRESH_INTERVAL))
    if entry.runtime_data.option(CONF_SIDEBAR, True) and not hass.data.get(KEEP_PANEL):
        await async_register_app_panel(hass, NAME)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: MoestuinConfigEntry) -> bool:
    """Unload a config entry."""
    if not hass.data.get(KEEP_PANEL):
        async_remove_app_panel(hass)
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)


def _make_media_folder(hass: HomeAssistant) -> None:
    """Create the folder where garden photos are uploaded (Media > My media > moestuin)."""
    media = hass.config.media_dirs.get("local")
    if media:
        try:
            (Path(media) / MEDIA_FOLDER).mkdir(parents=True, exist_ok=True)
        except OSError:
            pass


async def _async_run_valve(hass: HomeAssistant, entity_id: str, minutes: int) -> None:
    """Open a valve (or switch) and close it again after some minutes."""
    domain = entity_id.split(".", 1)[0]
    on, off = ("open_valve", "close_valve") if domain == "valve" else ("turn_on", "turn_off")
    await hass.services.async_call(domain, on, {"entity_id": entity_id}, blocking=True)

    async def _close(_now: datetime) -> None:
        await hass.services.async_call(domain, off, {"entity_id": entity_id}, blocking=True)

    async_call_later(hass, minutes * 60, _close)
