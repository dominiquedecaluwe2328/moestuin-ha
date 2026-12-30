"""Asking how the plants are doing: after sowing and planting, while they grow, and after severe weather.

The questions are worked out from the planting diary, so nothing has to be planned. An answer
goes into the diary (with a note and a photo when given) and brings advice when things go wrong.
Severe weather comes from the weather entity: what it reports now, and its numbers for today.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, timedelta
from typing import TYPE_CHECKING, Any, Final

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.const import UnitOfSpeed, UnitOfTemperature
from homeassistant.core import (
    CALLBACK_TYPE,
    Event,
    EventStateChangedData,
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    State,
    SupportsResponse,
    callback,
)
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import SpeedConverter, TemperatureConverter

from .checkup_texts import checkup_text
from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ATTR_NOTES,
    ATTR_PHOTO,
    ATTR_PLANT,
    DEFAULT_LANGUAGE,
    DOMAIN,
    IN_GROUND_ACTIONS,
    LANGUAGES,
    LOG_CHECKUP,
    LOG_PRICK_OUT,
    LOG_SET_OUT,
    LOG_THIN,
    PICK_PAUSE_DAYS,
    QUESTION_STANDING,
)
from .coordinator import convert_value, to_float
from .locations import COVERED, too_cold
from .plans import PHOTOS
from .texts import day_text
from .units import Units
from .who import as_caller

if TYPE_CHECKING:
    from .data import MoestuinData
    from .garden import GardenPlant

SERVICE_ANSWER_CHECKUP: Final = "answer_checkup"
ATTR_QUESTION: Final = "question"
ATTR_ANSWER: Final = "answer"
ATTR_DAMAGED: Final = "damaged"
ATTR_UNTIL: Final = "until"

BEGUN: Final = "begun"  # was it sown or planted on the planned day?
SPROUTED: Final = "sprouted"
SETTLED: Final = "settled"
GROWING: Final = "growing"
RECOVERED: Final = "recovered"
WEATHER: Final = "weather"
STANDING: Final = QUESTION_STANDING
PLANT_QUESTIONS: Final = (BEGUN, SPROUTED, SETTLED, GROWING, RECOVERED, STANDING)

GOOD: Final = "good"
PARTLY: Final = "partly"
BAD: Final = "bad"
LATER: Final = "later"  # not looked yet: ask again next week
DAMAGE: Final = "damage"
ANSWERS: Final = (GOOD, PARTLY, BAD, LATER)

# Days in which a crop is normally up. Rules of thumb; slow seeds are asked about later.
SPROUT_DAYS: Final = 14
SPROUT_DAYS_CROP: Final = {
    "cress": 5, "radish": 8, "rocket": 8, "mizuna": 8, "turnip_greens": 8, "pak_choi": 8, "lettuce": 10,
    "mustard": 8, "daikon": 8, "turnip": 8, "kale": 10, "cabbage": 10, "broccoli": 10, "cauliflower": 10, "winter_cauliflower": 10,
    "courgette": 10, "cucumber": 10, "gherkin": 10, "pumpkin": 10,
    "bell_pepper": 20, "chili_pepper": 20, "eggplant": 20, "leek": 20, "onion_seed": 20, "spring_onion": 20,
    "chives": 20, "garlic_chives": 20, "dill": 20, "coriander": 20, "carrot": 21, "celery": 24, "celeriac": 24,
    "leaf_celery": 24, "thyme": 24, "nz_spinach": 24, "parsley": 28, "hamburg_parsley": 28, "parsnip": 28,
    "rosemary": 30, "lavender": 30, "asparagus": 30, "wild_garlic": 90,
}
# The same for what is set out as a bulb or tuber.
SET_OUT_DAYS: Final = 28
SET_OUT_DAYS_CROP: Final = {"onion": 18, "red_onion": 18, "shallot": 18, "garlic": 40, "oca": 40}
SETTLE_DAYS: Final = 10
ASK_WINDOW_DAYS: Final = 21  # after this the answer is no longer useful
AGAIN_DAYS: Final = 7
RECOVER_DAYS: Final = 10
GROW_DAYS: Final = 42  # how often to ask how a plant grows
STANDING_AGAIN_DAYS: Final = 28  # still there after the harvest: ask again after this long
SEASON_START_DAYS: Final = 14  # plants that stay for years: ask once spring is under way
QUICK_CROP_DAYS: Final = 45  # ready before there is anything to ask

HEAVY_RAIN: Final = "rain"
STORM: Final = "storm"
HAIL: Final = "hail"
HEAT: Final = "heat"
FROST: Final = "frost"
KINDS: Final = (HAIL, STORM, HEAVY_RAIN, HEAT, FROST)
HEAVY_RAIN_MM: Final = 30.0  # in one day
STORM_GUST_KMH: Final = 75.0  # "zware windstoten"
STORM_WIND_KMH: Final = 62.0  # 8 Beaufort, for sources without gusts
HEAT_C: Final = 35.0
FROST_C: Final = 0.0
WET_CONDITIONS: Final = {"rainy", "pouring", "lightning-rainy", "hail", "snowy-rainy"}
KEEP_EVENTS_DAYS: Final = 60
WEATHER_WINDOW_DAYS: Final = 10  # ask about the weather for this long
SPELL_DAYS: Final = 5  # a heatwave or a wet week is asked about once
WEATHER_PUSH_DAYS: Final = 3  # but only send a message while it is fresh


# ---------- severe weather ----------


@dataclass(slots=True)
class WeatherWatch:
    """What the weather entity has reported today."""

    day: date
    wet: bool = False
    rain: float = 0.0
    gust: float = 0.0
    wind: float = 0.0
    high: float | None = None
    low: float | None = None
    hail: bool = False

    def events(self) -> dict[str, float | None]:
        """Return the severe weather of this day, with its measure."""
        found: dict[str, float | None] = {}
        if self.hail:
            found[HAIL] = None
        if self.gust >= STORM_GUST_KMH or self.wind >= STORM_WIND_KMH:
            found[STORM] = round(max(self.gust, self.wind))
        # The amount is a forecast for today, so it only counts when it really rained.
        if self.wet and self.rain >= HEAVY_RAIN_MM:
            found[HEAVY_RAIN] = round(self.rain)
        if self.high is not None and self.high >= HEAT_C:
            found[HEAT] = round(self.high)
        if self.low is not None and self.low <= FROST_C:
            found[FROST] = round(self.low, 1)
        return found


class WeatherWatcher:
    """Remember severe weather, so the garden can be checked afterwards."""

    def __init__(self, hass: HomeAssistant, data: MoestuinData) -> None:
        """Initialize the watcher."""
        self.hass = hass
        self.data = data
        self.seen: WeatherWatch | None = None

    def async_start(self) -> CALLBACK_TYPE:
        """Follow the weather entity and the forecast. Returns how to stop."""

        async def _state_changed(event: Event[EventStateChangedData]) -> None:
            await self.async_look(event.data["new_state"])

        @callback
        def _forecast_updated() -> None:
            entity_id = self.data.weather.weather_entity
            self.data.entry.async_create_task(
                self.hass, self.async_look(self.hass.states.get(entity_id) if entity_id else None)
            )

        entity_id = self.data.weather.weather_entity
        stops: list[Callable[[], None]] = [
            async_track_state_change_event(self.hass, entity_id or [], _state_changed),
            self.data.weather.async_add_listener(_forecast_updated),
        ]

        def _stop() -> None:
            for stop in stops:
                stop()

        return _stop

    async def async_look(self, state: State | None) -> None:
        """Take in the current weather, and keep it when it is severe."""
        if state is None or state.state in ("unavailable", "unknown"):
            return
        today = dt_util.now().date()
        if self.seen is None or self.seen.day != today:
            self.seen = WeatherWatch(today)
        seen = self.seen
        seen.wet |= state.state in WET_CONDITIONS
        seen.hail |= state.state == "hail"

        def speed(key: str) -> float:
            unit = state.attributes.get("wind_speed_unit")
            value = to_float(state.attributes.get(key))
            return convert_value(value, unit, UnitOfSpeed.KILOMETERS_PER_HOUR, SpeedConverter) or 0.0

        seen.gust = max(seen.gust, speed("wind_gust_speed"))
        seen.wind = max(seen.wind, speed("wind_speed"))
        temperature = convert_value(
            to_float(state.attributes.get("temperature")), state.attributes.get("temperature_unit"),
            UnitOfTemperature.CELSIUS, TemperatureConverter,
        )
        if temperature is not None:
            seen.high = temperature if seen.high is None else max(seen.high, temperature)
            seen.low = temperature if seen.low is None else min(seen.low, temperature)
        forecast = self.data.weather.data.today if self.data.weather.data else None
        if forecast and forecast.day == today:
            seen.rain = max(seen.rain, forecast.precipitation or 0.0)
        await self.data.garden.async_record_weather(today, seen.events(), KEEP_EVENTS_DAYS)


# ---------- which questions are open ----------


def _days(plant: GardenPlant, actions: tuple[str, ...] | list[str]) -> list[date]:
    return [date.fromisoformat(item["date"]) for item in plant.log if item["action"] in actions]


def _answers(plant: GardenPlant, question: str | None = None) -> list[dict[str, Any]]:
    """Return the answers given for a plant, oldest first."""
    return [
        item for item in plant.log
        if item["action"] == LOG_CHECKUP and (question is None or item.get("question") == question)
    ]


def stands_outside(data: MoestuinData, plant: GardenPlant, day: date) -> bool:
    """Return True for a plant that is in the garden on this day, not on a windowsill or still a plan."""
    # On the list without a date, or sown indoors only: then it is not there yet.
    started = _days(plant, IN_GROUND_ACTIONS)
    return bool(started) and min(started) <= day and plant.in_season(day, data.garden.location_of(plant))


def _season_start(plant: GardenPlant, today: date) -> date | None:
    """Return the first day of the growing season that is going on now, or None outside it."""
    if today.month not in plant.feed_months:
        return None
    start = today.replace(day=1)
    for _ in range(11):
        previous = (start - timedelta(days=1)).replace(day=1)
        if previous.month not in plant.feed_months:
            break
        start = previous
    return start


def _begun_question(plant: GardenPlant, today: date) -> tuple[str, date] | None:
    """Return the question whether a plant was sown or planted, from the day it was planned for."""
    return (BEGUN, day) if (day := plant.planned_on) and day <= today else None


def _start_question(plant: GardenPlant, today: date) -> tuple[str, date] | None:
    """Return the question about the last sowing or planting, and since when it is open."""
    starts = [
        (item["date"], item["action"]) for item in plant.log
        if item["action"] in (ACTION_SOW_INDOORS, *IN_GROUND_ACTIONS)
    ]
    if not starts:
        return None
    iso, action = max(starts, key=lambda item: item[0])
    started = date.fromisoformat(iso)
    if action == ACTION_PLANT_OUT:
        question, wait = SETTLED, SETTLE_DAYS
    elif action == LOG_SET_OUT:
        question, wait = SPROUTED, SET_OUT_DAYS_CROP.get(plant.crop_id or "", SET_OUT_DAYS)
    else:
        question, wait = SPROUTED, SPROUT_DAYS_CROP.get(plant.crop_id or "", SPROUT_DAYS)
    # Thinned, pricked out or harvested: then it is clearly growing.
    if any(day >= started for day in _days(plant, (LOG_PRICK_OUT, LOG_THIN, ACTION_HARVEST))):
        return None
    # Ticked off as "it has come up" in the diary.
    if question == SPROUTED and any(item.get("job") == "emerged" and item["date"] >= iso for item in plant.log):
        return None
    due = started + timedelta(days=wait)
    if today > due + timedelta(days=ASK_WINDOW_DAYS):
        return None
    given = [item for item in _answers(plant, question) if item["date"] >= iso]
    if given:
        if given[-1]["answer"] == GOOD:
            return None
        due = date.fromisoformat(given[-1]["date"]) + timedelta(days=AGAIN_DAYS)
    return question, due


def _growth_question(data: MoestuinData, plant: GardenPlant, today: date) -> tuple[str, date] | None:
    """Return the question how a plant grows (or recovers), and since when it is open."""
    planted = _days(plant, IN_GROUND_ACTIONS)
    if not planted or not stands_outside(data, plant, today):
        return None
    given = _answers(plant)
    last = given[-1] if given else None
    if last and (last["answer"] == DAMAGE or (last.get("question") == RECOVERED and last["answer"] != GOOD)):
        due = date.fromisoformat(last["date"]) + timedelta(days=RECOVER_DAYS)
        return (RECOVERED, due) if today <= due + timedelta(days=ASK_WINDOW_DAYS) else None
    season = _season_start(plant, today)
    ready = plant.details.get("days_to_harvest")
    if season is None or plant.kind == "green_manure" or (ready and ready < QUICK_CROP_DAYS):
        return None
    if any((today - day).days < GROW_DAYS for day in _days(plant, (ACTION_HARVEST,))):
        return None  # it is being harvested, so it is doing fine
    due = max(
        season + timedelta(days=SEASON_START_DAYS),
        min(planted) + timedelta(days=GROW_DAYS),
    )
    if last:
        due = max(due, date.fromisoformat(last["date"]) + timedelta(days=GROW_DAYS))
    return GROWING, due


def _standing_question(data: MoestuinData, plant: GardenPlant, today: date) -> tuple[str, date] | None:
    """Return the question whether a plant is still there, once its harvest is over in this climate."""
    if plant.picked and (last := plant.last_harvest):
        due = last + timedelta(days=PICK_PAUSE_DAYS)
    elif (end := plant.harvest_end(data.garden.location_of(plant))) and end < today:
        due = end + timedelta(days=1)
    else:
        return None
    if given := _answers(plant, STANDING):
        due = max(due, date.fromisoformat(given[-1]["date"]) + timedelta(days=STANDING_AGAIN_DAYS))
    return STANDING, due


def plant_questions(data: MoestuinData, today: date) -> list[dict[str, Any]]:
    """Return the open questions about single plants, the newest subject first."""
    found = []
    for plant in data.garden.growing:
        asked = (
            _begun_question(plant, today)
            or _standing_question(data, plant, today)
            or _start_question(plant, today)
            or _growth_question(data, plant, today)
        )
        if asked is None:
            continue
        question, due = asked
        if later := data.garden.snoozed.get(plant.uid):
            due = max(due, date.fromisoformat(later))
        if question == STANDING:
            # A reminder every four weeks for as long as there is no answer.
            due += timedelta(days=max(0, (today - due).days) // STANDING_AGAIN_DAYS * STANDING_AGAIN_DAYS)
        if due <= today:
            found.append({"plant": plant, "question": question, "due": due})
    return sorted(
        found,
        key=lambda item: (item["question"] in (GROWING, STANDING), -item["due"].toordinal(), item["plant"].name),
    )


def _hit(data: MoestuinData, plant: GardenPlant, event: dict[str, Any]) -> bool:
    """Return True when this weather can have harmed the plant."""
    day = date.fromisoformat(event["date"])
    if not stands_outside(data, plant, day):
        return False
    location = data.garden.location_of(plant)
    if event["kind"] == FROST:
        return plant.min_temp_c is not None and too_cold(event["value"], plant.min_temp_c, location)
    # Rain does not get in under glass. Hail and storm break it.
    return event["kind"] != HEAVY_RAIN or location not in COVERED


def _just_had(data: MoestuinData, event: dict[str, Any], mark: str) -> bool:
    """Return True when the same kind of weather was already sent or answered a few days before."""
    day = date.fromisoformat(event["date"])
    return any(
        other["kind"] == event["kind"] and other.get(mark)
        and 0 < (day - date.fromisoformat(other["date"])).days <= SPELL_DAYS
        for other in data.garden.weather_events
    )


def weather_question(data: MoestuinData, today: date) -> dict[str, Any] | None:
    """Return the severe weather that was not asked about yet, with the plants that stood in it."""
    oldest = (today - timedelta(days=WEATHER_WINDOW_DAYS)).isoformat()
    later = data.garden.snoozed.get(WEATHER, "")
    if later > today.isoformat():
        return None
    events, plants = [], {}
    for event in data.garden.weather_events:
        # Look afterwards: the day after, or the morning after a night of frost.
        over = event["date"] < today.isoformat() or (event["kind"] == FROST and event["date"] == today.isoformat())
        if event.get("answered") or not over or event["date"] < oldest:
            continue
        if event["kind"] in (HEAT, FROST) and _just_had(data, event, "answered"):
            continue  # the same heatwave or cold spell
        if hit := [plant for plant in data.garden.growing if _hit(data, plant, event)]:
            events.append(event)
            plants.update({plant.uid: plant for plant in hit})
    return {"events": events, "plants": list(plants.values())} if events else None


def open_count(data: MoestuinData, today: date) -> int:
    """Return how many questions are open."""
    return len(plant_questions(data, today)) + (weather_question(data, today) is not None)


# ---------- texts ----------


def _event_text(event: dict[str, Any], language: str, units: Units) -> str:
    value, kind = event.get("value"), event["kind"]
    if value is None:
        shown = ""
    elif kind in (HEAT, FROST):
        shown = units.degrees(value, language)
    elif kind == HEAVY_RAIN:
        shown = units.rain(value, language)
    else:
        shown = f"{value:g}"
    return checkup_text(language, f"event.{kind}", value=shown)


def _weather_text(events: list[dict[str, Any]], language: str, units: Units) -> str:
    """Describe what the weather did, one line per day."""
    days: dict[str, list[str]] = {}
    for event in sorted(events, key=lambda e: (e["date"], KINDS.index(e["kind"]))):
        days.setdefault(event["date"], []).append(_event_text(event, language, units))
    return "; ".join(
        f"{day_text(date.fromisoformat(day), language)}: {', '.join(parts)}" for day, parts in days.items()
    )


def _advice(data: MoestuinData, plant: GardenPlant, question: str, answer: str, today: date, language: str) -> str | None:
    """Return what to do after an answer. Nothing when all is well."""
    if answer in (GOOD, LATER) or question == STANDING:
        return None
    if question == BEGUN:
        return checkup_text(language, f"advice.begun.{answer}")
    lines = [checkup_text(language, f"advice.{question}")]
    months = plant.months(data.garden.location_of(plant))
    if question == SPROUTED and answer == BAD and plant.kind == "seed":
        if today.month in {*months[ACTION_SOW_INDOORS], *months[ACTION_SOW_OUTDOORS]}:
            lines.append(checkup_text(language, "advice.sow_again"))
    if question == GROWING and (due := plant.next_fertilize(today)) and due <= today:
        lines.append(checkup_text(language, "advice.feed"))
    return " ".join(lines)


def _last_photo(plant: GardenPlant) -> dict[str, str] | None:
    return next(({"photo": item["photo"], "date": item["date"]} for item in reversed(plant.log) if item.get("photo")), None)


def _plant_info(plant: GardenPlant) -> dict[str, Any]:
    return {"uid": plant.uid, "name": plant.name, "crop_id": plant.crop_id, "icon": plant.details.get("icon")}


def checkups(data: MoestuinData, today: date, language: str) -> dict[str, Any]:
    """Return every open question with its texts, for the dashboard."""
    weather = None
    if found := weather_question(data, today):
        weather = {
            "what": _weather_text(found["events"], language, data.units),
            "kinds": sorted({event["kind"] for event in found["events"]}, key=KINDS.index),
            "until": max(event["date"] for event in found["events"]),
            "plants": [_plant_info(plant) for plant in found["plants"]],
        }
    questions = []
    for item in plant_questions(data, today):
        plant, question = item["plant"], item["question"]
        questions.append(
            {
                **_plant_info(plant),
                "question": question,
                "text": checkup_text(language, f"ask.{question}", plant=plant.name),
                "answers": {answer: checkup_text(language, f"{question}.{answer}") for answer in (GOOD, PARTLY, BAD)},
                "last_photo": _last_photo(plant),
            }
        )
    return {"weather": weather, "questions": questions}


def weekly_lines(data: MoestuinData, today: date, weather: dict[str, Any] | None) -> list[str]:
    """Return the questions for the message on Saturday: only what came up this week."""
    language = data.language
    lines = []
    if weather:
        lines.append(weather_message(data, weather))
    names: dict[str, list[str]] = {}
    for item in plant_questions(data, today):
        if (today - item["due"]).days < 7:
            names.setdefault(item["question"], []).append(item["plant"].name)
    if names:
        parts = [
            checkup_text(language, f"short.{question}", plants=_names(names[question], language))
            for question in PLANT_QUESTIONS if question in names
        ]
        lines.append(f"{checkup_text(language, 'week')} {' '.join(parts)}")
    return lines


def _names(names: list[str], language: str, most: int = 4) -> str:
    unique = sorted(set(names), key=str.casefold)
    shown = ", ".join(unique[:most])
    return f"{shown} {checkup_text(language, 'more', count=len(unique) - most)}" if len(unique) > most else shown


def weather_to_send(data: MoestuinData, today: date) -> dict[str, Any] | None:
    """Return the severe weather to send a message about: recent, and not sent before."""
    found = weather_question(data, today)
    oldest = (today - timedelta(days=WEATHER_PUSH_DAYS)).isoformat()
    if found and any(
        not event.get("sent") and event["date"] >= oldest and (event["kind"] == HAIL or not _just_had(data, event, "sent"))
        for event in found["events"]
    ):
        return found
    return None


def weather_message(data: MoestuinData, found: dict[str, Any]) -> str:
    """Return the message after severe weather."""
    language = data.language
    return checkup_text(
        language, "notify.weather",
        what=_weather_text(found["events"], language, data.units), plants=_names([p.name for p in found["plants"]], language),
    )


# ---------- answers ----------


async def async_answer_weather(
    data: MoestuinData, today: date, answer: str, damaged: list[str], until: str | None = None,
    note: str | None = None, photo: str | None = None,
) -> str | None:
    """Store how the garden came through the severe weather. Returns advice for damaged plants."""
    garden, language = data.garden, data.language
    found = weather_question(data, today)
    if found is None:
        raise ServiceValidationError(translation_domain=DOMAIN, translation_key="checkup_closed")
    if answer == LATER:
        await garden.async_snooze(WEATHER, today + timedelta(days=1))
        return None
    plants = [garden.find(ref) for ref in damaged]
    if None in plants:
        raise ServiceValidationError(translation_domain=DOMAIN, translation_key="plant_not_found")
    if answer != GOOD and not plants:
        raise ServiceValidationError(translation_domain=DOMAIN, translation_key="checkup_needs_plants")
    # Weather that came after the question was read stays open.
    events = [event for event in found["events"] if until is None or event["date"] <= until]
    for event in events:
        event["answered"] = today.isoformat()
    if not plants:
        await garden.async_save_changes()
        return None
    kinds = [kind for kind in KINDS if any(event["kind"] == kind for event in events)]
    what = _weather_text(events, language, data.units)
    for plant in {plant.uid: plant for plant in plants if plant}.values():
        entry = plant.add_log(
            LOG_CHECKUP, today, ". ".join(filter(None, [f"{checkup_text(language, 'damage')} ({what})", note])), photo=photo
        )
        entry.update(question=WEATHER, answer=DAMAGE)
    await garden.async_save_changes()
    return " ".join(checkup_text(language, f"advice.{kind}") for kind in kinds)


async def async_answer_plant(
    data: MoestuinData, today: date, ref: str, question: str, answer: str,
    note: str | None = None, photo: str | None = None,
) -> str | None:
    """Store how a plant is doing. Returns advice when it is not doing well."""
    garden, language = data.garden, data.language
    if (plant := garden.find(ref)) is None:
        raise ServiceValidationError(translation_domain=DOMAIN, translation_key="plant_not_found")
    if answer == LATER:
        await garden.async_snooze(plant.uid, today + timedelta(days=AGAIN_DAYS))
        return None
    advice = _advice(data, plant, question, answer, today, language)
    if question == BEGUN:
        _answer_begun(plant, answer, today, note, photo)
        garden.snoozed.pop(plant.uid, None)
        await garden.async_update(plant)
        return advice
    text = checkup_text(language, f"log.{question}.{answer}")
    entry = plant.add_log(LOG_CHECKUP, today, ". ".join(filter(None, [text, note])), photo=photo)
    entry.update(question=question, answer=answer)
    if question == STANDING and answer in (PARTLY, BAD):
        if answer == PARTLY and not plant.picked:
            plant.add_log(ACTION_HARVEST, today)
        plant.harvested = True
        advice = plant.current_tips(language)["after"]
    garden.snoozed.pop(plant.uid, None)
    await garden.async_update(plant)
    return advice


def _answer_begun(plant: GardenPlant, answer: str, today: date, note: str | None, photo: str | None) -> None:
    """Move the plan to the diary, a week ahead, or away."""
    if (planned := plant.planned) is None:
        raise ServiceValidationError(translation_domain=DOMAIN, translation_key="checkup_closed")
    if answer == GOOD:
        plant.add_log(planned["action"], min(plant.planned_on, today), note, photo=photo)
    elif answer == PARTLY:
        plant.planned = {**planned, "date": (today + timedelta(days=AGAIN_DAYS)).isoformat()}
    else:
        plant.planned = None


# ---------- action and websocket ----------

ANSWER_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_QUESTION): vol.In((*PLANT_QUESTIONS, WEATHER)),
        vol.Required(ATTR_ANSWER): vol.In(ANSWERS),
        vol.Optional(ATTR_PLANT): cv.string,
        vol.Optional(ATTR_DAMAGED, default=list): vol.All(cv.ensure_list, [cv.string]),
        vol.Optional(ATTR_UNTIL): cv.date,
        vol.Optional(ATTR_NOTES): cv.string,
        vol.Optional(ATTR_PHOTO): vol.All(cv.string, vol.Match(r"^media-source://")),
    }
)


@callback
def async_register_checkups(hass: HomeAssistant, loaded: Callable[[], MoestuinData]) -> None:
    """Register the action to answer a question, and the websocket command that lists them."""

    async def answer_checkup(call: ServiceCall) -> ServiceResponse:
        data, today = loaded(), dt_util.now().date()
        question, answer = call.data[ATTR_QUESTION], call.data[ATTR_ANSWER]
        note, photo = call.data.get(ATTR_NOTES), call.data.get(ATTR_PHOTO)
        if photo:
            data.account.require(PHOTOS, data.language)
        if question == WEATHER:
            until = call.data.get(ATTR_UNTIL)
            advice = await async_answer_weather(
                data, today, answer, call.data[ATTR_DAMAGED], until.isoformat() if until else None, note, photo
            )
        elif ATTR_PLANT not in call.data:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="checkup_needs_plants")
        else:
            advice = await async_answer_plant(data, today, call.data[ATTR_PLANT], question, answer, note, photo)
        return {"advice": advice}

    hass.services.async_register(
        DOMAIN, SERVICE_ANSWER_CHECKUP, as_caller(hass, answer_checkup), schema=ANSWER_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )

    @websocket_api.websocket_command(
        {
            vol.Required("type"): f"{DOMAIN}/checkups",
            vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES),
        }
    )
    @callback
    def ws_checkups(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
        try:
            data = loaded()
        except ServiceValidationError:
            connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
            return
        connection.send_result(msg["id"], checkups(data, dt_util.now().date(), msg["language"]))

    websocket_api.async_register_command(hass, ws_checkups)
