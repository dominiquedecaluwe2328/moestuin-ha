"""The weekend overview: one message on Saturday morning with what to do, matched to the weather."""

from __future__ import annotations

from collections.abc import Iterable
from datetime import date, datetime, timedelta

from .binary_sensor import FROST_THRESHOLD_C
from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    CONF_NOTIFY_FERTILIZE,
    CONF_NOTIFY_FROST,
    CONF_NOTIFY_WATER,
    FORECAST_DAYS,
    FROST_SEASON_MONTHS,
    IN_GROUND_ACTIONS,
    REVIEW_MONTH,
)
from .coordinator import ForecastDay, GardenWeather
from .data import MoestuinData
from .garden import GardenPlant
from .texts import MONTHS, text
from .water import RAIN_COMING_MM, bed_water_status

SATURDAY = 5
WET_MM = 5.0  # more rain than this and the soil is too wet to work
TOO_HOT_C = 28.0  # young plants and fresh seeds dry out
HOT_C = 25.0  # from here on, dry beds cannot wait until Saturday
WARM_C = 15.0  # below this, nobody wonders whether the garden needs water
TENDER_NIGHT_C = 8.0  # tender crops can go outside once the nights stay above this
INDOOR_START_DAYS = 42  # head start of a plant that was bought or raised as a seedling
MAX_NAMES = 6
MAX_IDEAS = 4

START_ACTIONS = (ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT)

TEXTS: dict[str, dict[str, str]] = {
    "nl": {
        "weather": "Weer: {days}.",
        "day.5": "zaterdag",
        "day.6": "zondag",
        "rain": "{mm} mm regen",
        "dry": "droog",
        "best_day": "Beste dag om buiten te werken: {day}.",
        "sow_indoors": "Binnen zaaien: {crops}.",
        "sow_outdoors": "Buiten zaaien: {crops}.",
        "plant_out": "Planten: {crops}.",
        "harvest": "Kijk of je kunt oogsten: {crops}.",
        "fertilize": "Bemesten: {crops}.",
        "wait.cold": "Wacht nog, het is te koud: {crops}.",
        "wait.wet": "Wacht nog, het is te nat: {crops}.",
        "wait.hot": "Wacht nog, het is te heet: {crops}.",
        "water_beds": "Water geven: {beds}.",
        "water": "Geef water, het blijft droog en warm.",
        "no_water": "Water geven hoeft niet, er komt regen.",
        "frost_later": "Later deze week kans op vorst ({temp}°C op {day}). Bescherm: {crops}.",
        "cold_later": "Koude nacht op komst ({temp}°C op {day}). Bescherm: {crops}.",
        "ideas": "Hier kun je nu mee beginnen: {crops}.",
        "quiet": "Een rustig weekend, je hoeft niets te doen.",
        "tip": "Tip: {tip}",
        "more": "en nog {count}",
        "feeding_task": "bemesten",
    },
    "en": {
        "weather": "Weather: {days}.",
        "day.5": "Saturday",
        "day.6": "Sunday",
        "rain": "{mm} mm of rain",
        "dry": "dry",
        "best_day": "Best day to work outside: {day}.",
        "sow_indoors": "Sow indoors: {crops}.",
        "sow_outdoors": "Sow outdoors: {crops}.",
        "plant_out": "Plant: {crops}.",
        "harvest": "Check if you can harvest: {crops}.",
        "fertilize": "Feed: {crops}.",
        "wait.cold": "Wait a little, it is too cold: {crops}.",
        "wait.wet": "Wait a little, it is too wet: {crops}.",
        "wait.hot": "Wait a little, it is too hot: {crops}.",
        "water_beds": "Water: {beds}.",
        "water": "Water your garden, it stays dry and warm.",
        "no_water": "No need to water, rain is coming.",
        "frost_later": "Frost is possible later this week ({temp}°C on {day}). Protect: {crops}.",
        "cold_later": "A cold night is coming ({temp}°C on {day}). Protect: {crops}.",
        "ideas": "You can start these now: {crops}.",
        "quiet": "A quiet weekend, there is nothing you need to do.",
        "tip": "Tip: {tip}",
        "more": "and {count} more",
        "feeding_task": "feeding",
    },
}


def _t(language: str, key: str, **kwargs: object) -> str:
    value = TEXTS.get(language, TEXTS["nl"])[key]
    return value.format(**kwargs) if kwargs else value


def _names(names: Iterable[str], language: str) -> str:
    """List names once each, and keep the list short enough for a phone."""
    unique = sorted(set(names), key=str.casefold)
    shown = ", ".join(unique[:MAX_NAMES])
    if len(unique) > MAX_NAMES:
        shown += f" {_t(language, 'more', count=len(unique) - MAX_NAMES)}"
    return shown


def _date(day: date, language: str) -> str:
    return f"{day.day} {MONTHS[language][day.month - 1]}"


def is_hot(weather: GardenWeather | None) -> bool:
    """Return True when it is so hot that dry beds cannot wait for the weekend overview."""
    return any(day.high is not None and day.high >= HOT_C for day in (weather.days[:2] if weather else []))


def _weekend(weather: GardenWeather | None, saturday: date) -> list[ForecastDay]:
    """Return the forecast for this Saturday and Sunday."""
    if weather is None:
        return []
    return [day for day in weather.days if saturday <= day.day <= saturday + timedelta(days=1)]


def _problem(day: ForecastDay, min_low: float = 0.0) -> str | None:
    """Return why a day is unsuitable for work in the garden, or None."""
    if (day.precipitation or 0) >= WET_MM:
        return "wet"
    if day.low is not None and day.low < min_low:
        return "cold"
    if day.high is not None and day.high > TOO_HOT_C:
        return "hot"
    return None


def _best_day(weekend: list[ForecastDay]) -> ForecastDay | None:
    """Return the driest suitable day of the weekend, the first one when equal."""
    suitable = [day for day in weekend if _problem(day) is None]
    return min(suitable, key=lambda day: day.precipitation or 0) if suitable else None


def _needed_low(min_temp: float) -> float:
    """Return the night temperature a plant needs outside, the same for planting and protecting."""
    return min(min_temp, TENDER_NIGHT_C)


def _hold(weather: GardenWeather | None, weekend: list[ForecastDay], min_temp: float | None) -> str | None:
    """Return why something should not go outside this weekend, or None when it can."""
    if weather is None or not weekend:
        return None
    if min_temp is not None and min_temp > 0:
        needed = _needed_low(min_temp)
        if any(day.low is not None and day.low < needed for day in weather.days):
            return "cold"
    if _best_day(weekend):
        return None
    return _problem(weekend[0])


def _next_step(plant: GardenPlant, month: int, hold: str | None) -> str | None:
    """Return the next step for a plant that is not in the ground yet."""
    done = {item["action"] for item in plant.log}
    if done & set(IN_GROUND_ACTIONS):
        return None
    if ACTION_SOW_INDOORS in done:
        options = [ACTION_PLANT_OUT]
    elif hold:
        options = [ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT]
    else:
        options = [ACTION_SOW_OUTDOORS, ACTION_SOW_INDOORS, ACTION_PLANT_OUT]
    return next((action for action in options if month in (plant.details.get(action) or [])), None)


def _ready_to_harvest(plant: GardenPlant, today: date) -> bool:
    """Return True for a plant that was sown or planted long enough ago, in its harvest months."""
    if plant.harvested or today.month not in (plant.details.get(ACTION_HARVEST) or []):
        return False
    started = [item for item in plant.log if item["action"] in (ACTION_SOW_INDOORS, *IN_GROUND_ACTIONS)]
    if not any(item["action"] in IN_GROUND_ACTIONS for item in started):
        return False
    first = min(started, key=lambda item: item["date"])
    days = plant.details.get("days_to_harvest") or 0
    if first["action"] == ACTION_PLANT_OUT:
        days = max(days - INDOOR_START_DAYS, 0)
    # Still counts when it gets ready later this weekend.
    return date.fromisoformat(first["date"]) + timedelta(days=days) <= today + timedelta(days=1)


def _ideas(data: MoestuinData, today: date, weekend: list[ForecastDay]) -> list[str]:
    """Return a few crops to start now, different ones each week."""
    language = data.language
    skip = {plant.crop_id for plant in data.garden.growing}
    skip |= {review["crop_id"] for review in data.garden.reviews() if review.get("verdict") == "avoid"}
    options: list[str] = []
    for crop in data.crops.crops:
        if crop.id in skip or crop.kind == "green_manure":
            continue
        hold = _hold(data.weather.data, weekend, crop.min_temp_c)
        for action in START_ACTIONS:
            if today.month in crop.months(action) and (action == ACTION_SOW_INDOORS or not hold):
                options.append(f"{crop.name(language)} ({text(language, action).lower()})")
                break
    if not options:
        return []
    start = today.toordinal() // 7 * MAX_IDEAS
    return sorted({options[(start + i) % len(options)] for i in range(MAX_IDEAS)})


def _weather_lines(data: MoestuinData, weekend: list[ForecastDay]) -> list[str]:
    """Describe Saturday and Sunday."""
    language = data.language
    parts = []
    for day in weekend:
        temps = "/".join(f"{value:.0f}" for value in (day.low, day.high) if value is not None)
        rain = day.precipitation or 0
        wet = _t(language, "rain", mm=f"{rain:.0f}") if rain >= 1 else _t(language, "dry")
        parts.append(" ".join(filter(None, [_t(language, f"day.{day.day.weekday()}"), f"{temps}°C" if temps else "", wet])))
    return [_t(language, "weather", days=", ".join(parts))] if parts else []


def _cold_lines(data: MoestuinData, not_outside: set[str]) -> list[str]:
    """Warn for frost and cold nights in the whole forecast."""
    language = data.language
    weather = data.weather.data
    if weather is None or not data.option(CONF_NOTIFY_FROST, True):
        return []

    def at_risk(night: ForecastDay) -> list[str]:
        return [
            plant.name
            for plant in data.garden.outside(night.day)
            if plant.uid not in not_outside and plant.min_temp_c is not None and night.low < _needed_low(plant.min_temp_c)
        ]

    # Frost in the next nights comes first, in the same words as the separate message.
    soon = weather.coldest()
    if soon and soon.low <= FROST_THRESHOLD_C:
        values = {"temp": f"{soon.low:g}", "day": _date(soon.day, language)}
        if plants := at_risk(soon):
            return [text(language, "notify.frost", crops=_names(plants, language), **values)]
        if soon.day.month in FROST_SEASON_MONTHS:
            return [text(language, "notify.frost_general", **values)]

    coldest = weather.coldest(FORECAST_DAYS)
    if coldest is None or not (plants := at_risk(coldest)):
        return []
    key = "frost_later" if coldest.low <= FROST_THRESHOLD_C else "cold_later"
    return [
        _t(language, key, temp=f"{coldest.low:g}", day=_date(coldest.day, language), crops=_names(plants, language))
    ]


def _water_lines(data: MoestuinData, today: date) -> list[str]:
    """Say whether the garden needs water."""
    language = data.language
    weather = data.weather.data
    garden = data.garden
    if not data.option(CONF_NOTIFY_WATER, True) or not garden.outside(today):
        return []
    if garden.beds:
        dry = [
            bed.name
            for bed in garden.beds
            if bed_water_status(data.weather.hass, garden, bed, weather, today)["needs"]
        ]
        if dry:
            return [_t(language, "water_beds", beds=_names(dry, language))]
    elif weather and weather.is_dry:
        return [_t(language, "water")]
    if weather:
        soon = weather.days[:2]
        warm = any(day.high is not None and day.high >= WARM_C for day in soon)
        if warm and sum(day.precipitation or 0 for day in soon) >= RAIN_COMING_MM:
            return [_t(language, "no_water")]
    return []


def weekly_message(data: MoestuinData, now: datetime) -> str:
    """Return the overview for this weekend. Meant to be called on Saturday."""
    language = data.language
    today = now.date()
    month = today.month
    weather = data.weather.data
    garden = data.garden
    weekend = _weekend(weather, today)

    start: dict[str, list[str]] = {action: [] for action in START_ACTIONS}
    waiting: dict[str, list[str]] = {"cold": [], "wet": [], "hot": []}
    not_outside: set[str] = set()

    def plan(name: str, action: str, hold: str | None) -> None:
        if hold and action != ACTION_SOW_INDOORS:
            waiting[hold].append(name)
        else:
            start[action].append(name)

    for plant in garden.growing:
        hold = _hold(weather, weekend, plant.min_temp_c)
        if action := _next_step(plant, month, hold):
            not_outside.add(plant.uid)
            plan(plant.name, action, hold)

    growing_crops = {plant.crop_id for plant in garden.growing}
    for seed in garden.seeds:
        crop = data.crops.get(seed.crop_id) if seed.crop_id else None
        if crop is None or crop.id in growing_crops:
            continue
        if seed.as_attributes(data.crops, today.year, month)["status"] == "old":
            continue
        hold = _hold(weather, weekend, crop.min_temp_c)
        options = [a for a in (ACTION_SOW_OUTDOORS, ACTION_SOW_INDOORS) if month in crop.months(a)]
        if options:
            plan(seed.name, options[-1] if hold else options[0], hold)

    feed: list[str] = []
    if data.option(CONF_NOTIFY_FERTILIZE, True):
        until = today + timedelta(days=6)  # up to the next overview
        feed = [
            plant.name
            for plant in garden.outside(today)
            if plant.uid not in not_outside and (due := plant.next_fertilize()) and due <= until
        ]
    if feed and (hold := _hold(weather, weekend, None)):
        waiting[hold].append(f"{_t(language, 'feeding_task')} ({_names(feed, language)})")
        feed = []

    harvest = [plant.name for plant in garden.plants if _ready_to_harvest(plant, today)]

    tasks: list[str] = []
    best = _best_day(weekend)
    if best and len(weekend) > 1 and (start[ACTION_SOW_OUTDOORS] or start[ACTION_PLANT_OUT] or feed):
        tasks.append(_t(language, "best_day", day=_t(language, f"day.{best.day.weekday()}")))
    for action in START_ACTIONS:
        if start[action]:
            tasks.append(_t(language, action, crops=_names(start[action], language)))
    if feed:
        tasks.append(_t(language, "fertilize", crops=_names(feed, language)))
    if harvest:
        tasks.append(_t(language, "harvest", crops=_names(harvest, language)))
    tasks += _water_lines(data, today)
    for reason, names in waiting.items():
        if names:
            tasks.append(_t(language, f"wait.{reason}", crops=_names(names, language)))
    if today.day <= 7 and month in (REVIEW_MONTH, REVIEW_MONTH + 1):
        reviews = [p.name for p in garden.plants if p.season_year == today.year and not p.review]
        if reviews:
            tasks.append(text(language, "notify.review", crops=_names(reviews, language)))

    lines = [*_cold_lines(data, not_outside), *_weather_lines(data, weekend)]
    if tasks:
        lines += tasks
    else:
        lines.append(_t(language, "quiet"))
    if not any(start.values()) and (ideas := _ideas(data, today, weekend)):
        lines.append(_t(language, "ideas", crops=", ".join(ideas)))
    if not tasks:
        lines.append(_t(language, "tip", tip=data.tips.of_the_day(today, language)))
    return "\n".join(lines)
