"""The weekend overview: one message on Saturday morning with what to do, matched to the weather."""

from __future__ import annotations

from collections.abc import Iterable
from datetime import date, datetime, timedelta

from .binary_sensor import FROST_THRESHOLD_C
from .checkups import weather_to_send, weekly_lines
from .climate import frost_season, review_months
from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ACTIONS,
    CONF_NOTIFY_CHECKUPS,
    CONF_NOTIFY_FERTILIZE,
    CONF_NOTIFY_FROST,
    CONF_NOTIFY_TASKS,
    CONF_NOTIFY_WATER,
    FORECAST_DAYS,
    IN_GROUND_ACTIONS,
)
from .coordinator import ForecastDay, GardenWeather
from .data import MoestuinData
from .garden import GardenPlant
from .i18n import pick
from .locations import COVERED, NIGHT_WARMTH_C, OPEN, cold_advice, dry_days_for, ground, place_months, place_text, too_cold
from .soils import water_days
from .pests import pest_focus
from .tasks import is_put_off, task_lines
from .texts import day_text, text
from .water import RAIN_COMING_MM, bed_water_status

SATURDAY = 5
WET_MM = 5.0  # more rain than this and the soil is too wet to work
TOO_HOT_C = 28.0  # young plants and fresh seeds dry out
HOT_C = 25.0  # from here on, dry beds cannot wait until Saturday
WARM_C = 15.0  # below this, nobody wonders whether the garden needs water
TENDER_NIGHT_C = 8.0  # tender crops can go outside once the nights stay above this
MAX_NAMES = 6
MAX_IDEAS = 4

START_ACTIONS = (ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT)

TEXTS: dict[str, dict[str, str]] = {
    "nl": {
        "weather": "Weer: {days}.",
        "day.5": "zaterdag",
        "day.6": "zondag",
        "rain": "{rain} regen",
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
        "frost_later": "Later deze week kans op vorst ({temp} op {day}). Bescherm: {crops}.",
        "cold_later": "Koude nacht op komst ({temp} op {day}). Bescherm: {crops}.",
        "ideas": "Hier kun je nu mee beginnen: {crops}.",
        "pest": "Let op: {pest} ({crops}). {tip}",
        "quiet": "Een rustig weekend, je hoeft niets te doen.",
        "tip": "Tip: {tip}",
        "more": "en nog {count}",
        "feeding_task": "bemesten",
    },
    "en": {
        "weather": "Weather: {days}.",
        "day.5": "Saturday",
        "day.6": "Sunday",
        "rain": "{rain} of rain",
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
        "frost_later": "Frost is possible later this week ({temp} on {day}). Protect: {crops}.",
        "cold_later": "A cold night is coming ({temp} on {day}). Protect: {crops}.",
        "ideas": "You can start these now: {crops}.",
        "pest": "Watch out: {pest} ({crops}). {tip}",
        "quiet": "A quiet weekend, there is nothing you need to do.",
        "tip": "Tip: {tip}",
        "more": "and {count} more",
        "feeding_task": "feeding",
    },
    "fr": {
        "weather": "Météo : {days}.",
        "day.5": "samedi",
        "day.6": "dimanche",
        "rain": "{rain} de pluie",
        "dry": "sec",
        "best_day": "Meilleur jour pour jardiner : {day}.",
        "sow_indoors": "À semer à l'intérieur : {crops}.",
        "sow_outdoors": "À semer dehors : {crops}.",
        "plant_out": "À planter : {crops}.",
        "harvest": "Voyez si vous pouvez récolter : {crops}.",
        "fertilize": "À fertiliser : {crops}.",
        "wait.cold": "Attendez encore, il fait trop froid : {crops}.",
        "wait.wet": "Attendez encore, c'est trop mouillé : {crops}.",
        "wait.hot": "Attendez encore, il fait trop chaud : {crops}.",
        "water_beds": "À arroser : {beds}.",
        "water": "Arrosez votre potager, le temps reste sec et chaud.",
        "no_water": "Pas besoin d'arroser, la pluie arrive.",
        "frost_later": "Risque de gel plus tard dans la semaine ({temp} le {day}). Protégez : {crops}.",
        "cold_later": "Une nuit froide arrive ({temp} le {day}). Protégez : {crops}.",
        "ideas": "Vous pouvez commencer maintenant : {crops}.",
        "pest": "À surveiller : {pest} ({crops}). {tip}",
        "quiet": "Un week-end calme, vous n'avez rien à faire.",
        "tip": "Conseil : {tip}",
        "more": "et {count} de plus",
        "feeding_task": "fertiliser",
    },
    "de": {
        "weather": "Wetter: {days}.",
        "day.5": "Samstag",
        "day.6": "Sonntag",
        "rain": "{rain} Regen",
        "dry": "trocken",
        "best_day": "Bester Tag für die Gartenarbeit: {day}.",
        "sow_indoors": "Drinnen säen: {crops}.",
        "sow_outdoors": "Draußen säen: {crops}.",
        "plant_out": "Pflanzen: {crops}.",
        "harvest": "Schau, ob du ernten kannst: {crops}.",
        "fertilize": "Düngen: {crops}.",
        "wait.cold": "Warte noch, es ist zu kalt: {crops}.",
        "wait.wet": "Warte noch, es ist zu nass: {crops}.",
        "wait.hot": "Warte noch, es ist zu heiß: {crops}.",
        "water_beds": "Gießen: {beds}.",
        "water": "Gieß deinen Garten, es bleibt trocken und warm.",
        "no_water": "Gießen ist nicht nötig, es kommt Regen.",
        "frost_later": "Später in der Woche ist Frost möglich ({temp} am {day}). Schütze: {crops}.",
        "cold_later": "Eine kalte Nacht kommt ({temp} am {day}). Schütze: {crops}.",
        "ideas": "Damit kannst du jetzt beginnen: {crops}.",
        "pest": "Achtung: {pest} ({crops}). {tip}",
        "quiet": "Ein ruhiges Wochenende, du musst nichts tun.",
        "tip": "Tipp: {tip}",
        "more": "und {count} weitere",
        "feeding_task": "düngen",
    },
    "it": {
        "weather": "Meteo: {days}.",
        "day.5": "Sabato",
        "day.6": "Domenica",
        "rain": "{rain} di pioggia",
        "dry": "asciutto",
        "best_day": "Giorno migliore per lavorare fuori: {day}.",
        "sow_indoors": "Semina al chiuso: {crops}.",
        "sow_outdoors": "Semina all'aperto: {crops}.",
        "plant_out": "Pianta: {crops}.",
        "harvest": "Guarda se puoi raccogliere: {crops}.",
        "fertilize": "Concima: {crops}.",
        "wait.cold": "Aspetta ancora un po', fa troppo freddo: {crops}.",
        "wait.wet": "Aspetta ancora un po', è troppo bagnato: {crops}.",
        "wait.hot": "Aspetta ancora un po', fa troppo caldo: {crops}.",
        "water_beds": "Annaffia: {beds}.",
        "water": "Annaffia l'orto, resta asciutto e caldo.",
        "no_water": "Non serve annaffiare: arriva la pioggia.",
        "frost_later": "Più avanti in settimana può gelare ({temp} {day}). Proteggi: {crops}.",
        "cold_later": "Arriva una notte fredda ({temp} {day}). Proteggi: {crops}.",
        "ideas": "Ora puoi iniziare con: {crops}.",
        "pest": "Attenzione: {pest} ({crops}). {tip}",
        "quiet": "Un fine settimana tranquillo, non c'è niente da fare.",
        "tip": "Consiglio: {tip}",
        "more": "e altre {count}",
        "feeding_task": "concimare",
    },
    "pl": {
        "weather": "Pogoda: {days}.",
        "day.5": "Sobota",
        "day.6": "Niedziela",
        "rain": "{rain} deszczu",
        "dry": "sucho",
        "best_day": "Najlepszy dzień na pracę w ogrodzie: {day}.",
        "sow_indoors": "Siej w domu: {crops}.",
        "sow_outdoors": "Siej do gruntu: {crops}.",
        "plant_out": "Sadź: {crops}.",
        "harvest": "Sprawdź, czy możesz zbierać: {crops}.",
        "fertilize": "Nawoź: {crops}.",
        "wait.cold": "Jeszcze poczekaj, jest za zimno: {crops}.",
        "wait.wet": "Jeszcze poczekaj, jest za mokro: {crops}.",
        "wait.hot": "Jeszcze poczekaj, jest za gorąco: {crops}.",
        "water_beds": "Podlej: {beds}.",
        "water": "Podlej ogród, będzie sucho i ciepło.",
        "no_water": "Nie trzeba podlewać, nadchodzi deszcz.",
        "frost_later": "Później w tygodniu możliwy przymrozek ({temp}, {day}). Osłoń: {crops}.",
        "cold_later": "Nadchodzi zimna noc ({temp}, {day}). Osłoń: {crops}.",
        "ideas": "Możesz teraz zacząć: {crops}.",
        "pest": "Uwaga: {pest} ({crops}). {tip}",
        "quiet": "Spokojny weekend, nic nie trzeba robić.",
        "tip": "Wskazówka: {tip}",
        "more": "i jeszcze {count}",
        "feeding_task": "nawożenie",
    },
    "pt": {
        "weather": "Tempo: {days}.",
        "day.5": "Sábado",
        "day.6": "Domingo",
        "rain": "{rain} de chuva",
        "dry": "seco",
        "best_day": "Melhor dia para trabalhar lá fora: {day}.",
        "sow_indoors": "Semear dentro de casa: {crops}.",
        "sow_outdoors": "Semear lá fora: {crops}.",
        "plant_out": "Plantar: {crops}.",
        "harvest": "Veja se já pode colher: {crops}.",
        "fertilize": "Adubar: {crops}.",
        "wait.cold": "Espere um pouco, está frio demais: {crops}.",
        "wait.wet": "Espere um pouco, está molhado demais: {crops}.",
        "wait.hot": "Espere um pouco, está quente demais: {crops}.",
        "water_beds": "Regar: {beds}.",
        "water": "Regue a horta, vai continuar seco e quente.",
        "no_water": "Não é preciso regar, vem aí chuva.",
        "frost_later": "Mais para o fim da semana pode gear ({temp}, {day}). Proteja: {crops}.",
        "cold_later": "Vem aí uma noite fria ({temp}, {day}). Proteja: {crops}.",
        "ideas": "Já pode começar com: {crops}.",
        "pest": "Atenção: {pest} ({crops}). {tip}",
        "quiet": "Um fim de semana calmo, não há nada que tenha de fazer.",
        "tip": "Dica: {tip}",
        "more": "e mais {count}",
        "feeding_task": "adubar",
    },
    "es": {
        "weather": "Tiempo: {days}.",
        "day.5": "sábado",
        "day.6": "domingo",
        "rain": "{rain} de lluvia",
        "dry": "seco",
        "best_day": "Mejor día para trabajar fuera: {day}.",
        "sow_indoors": "Siembra en semillero: {crops}.",
        "sow_outdoors": "Siembra fuera: {crops}.",
        "plant_out": "Planta: {crops}.",
        "harvest": "Mira si puedes cosechar: {crops}.",
        "fertilize": "Abona: {crops}.",
        "wait.cold": "Espera un poco, hace demasiado frío: {crops}.",
        "wait.wet": "Espera un poco, está demasiado mojado: {crops}.",
        "wait.hot": "Espera un poco, hace demasiado calor: {crops}.",
        "water_beds": "Riega: {beds}.",
        "water": "Riega el huerto, seguirá seco y caluroso.",
        "no_water": "No hace falta regar, viene lluvia.",
        "frost_later": "Puede helar esta semana ({temp}, {day}). Protege: {crops}.",
        "cold_later": "Viene una noche fría ({temp}, {day}). Protege: {crops}.",
        "ideas": "Ya puedes empezar con: {crops}.",
        "pest": "Atención: {pest} ({crops}). {tip}",
        "quiet": "Un fin de semana tranquilo: no tienes que hacer nada.",
        "tip": "Consejo: {tip}",
        "more": "y {count} más",
        "feeding_task": "abonado",
    },
    "gl": {
        "weather": "Tempo: {days}.",
        "day.5": "sábado",
        "day.6": "domingo",
        "rain": "{rain} de chuvia",
        "dry": "seco",
        "best_day": "Mellor día para traballar fóra: {day}.",
        "sow_indoors": "Sementa en sementeiro: {crops}.",
        "sow_outdoors": "Sementa fóra: {crops}.",
        "plant_out": "Planta: {crops}.",
        "harvest": "Mira se podes colleitar: {crops}.",
        "fertilize": "Aboa: {crops}.",
        "wait.cold": "Agarda un pouco, vai demasiado frío: {crops}.",
        "wait.wet": "Agarda un pouco, está demasiado mollado: {crops}.",
        "wait.hot": "Agarda un pouco, vai demasiada calor: {crops}.",
        "water_beds": "Rega: {beds}.",
        "water": "Rega a horta, seguirá seco e caloroso.",
        "no_water": "Non fai falta regar, vén chuvia.",
        "frost_later": "Pode xear esta semana ({temp}, {day}). Protexe: {crops}.",
        "cold_later": "Vén unha noite fría ({temp}, {day}). Protexe: {crops}.",
        "ideas": "Xa podes empezar con: {crops}.",
        "pest": "Atención: {pest} ({crops}). {tip}",
        "quiet": "Unha fin de semana tranquila: non tes que facer nada.",
        "tip": "Consello: {tip}",
        "more": "e {count} máis",
        "feeding_task": "aboamento",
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
    return day_text(day, language)


def is_hot(weather: GardenWeather | None) -> bool:
    """Return True when it is so hot that dry beds cannot wait for the weekend overview."""
    return any(day.high is not None and day.high >= HOT_C for day in (weather.days[:2] if weather else []))


def cannot_wait(weather: GardenWeather | None, location: str = OPEN, soil: str | None = None) -> bool:
    """Return True when a dry bed in this place cannot wait for the weekend overview."""
    high = weather.days[0].high if weather and weather.days else None
    return is_hot(weather) or (high is not None and water_days(dry_days_for(high, location), soil) <= 1)


def _placed(name: str, language: str, location: str) -> str:
    """Add the place to a name when something goes under glass."""
    return f"{name} ({place_text(language, f'in.{location}')})" if location in COVERED else name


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


def _hold(
    weather: GardenWeather | None, weekend: list[ForecastDay], min_temp: float | None, location: str = OPEN
) -> str | None:
    """Return why something should not go outside this weekend, or None when it can."""
    if weather is None or not weekend:
        return None
    if min_temp is not None and min_temp > 0:
        needed = _needed_low(min_temp) - NIGHT_WARMTH_C.get(location, 0.0)
        if any(day.low is not None and day.low < needed for day in weather.days):
            return "cold"
    if location in COVERED or _best_day(weekend):
        return None  # under glass, rain and a cold day do not matter
    return _problem(weekend[0])


def _next_step(plant: GardenPlant, today: date, hold: str | None, location: str) -> str | None:
    """Return the next step for a plant that is not in the ground yet."""
    if plant.planned:
        # The user picked a day: nothing to do before that week.
        return plant.planned["action"] if plant.planned_on <= today + timedelta(days=6) else None
    month = today.month
    months = plant.months(location)
    done = {item["action"] for item in plant.log}
    if done & set(IN_GROUND_ACTIONS):
        return None
    if ACTION_SOW_INDOORS in done:
        options = [ACTION_PLANT_OUT]
    elif hold:
        options = [ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT]
    else:
        options = [ACTION_SOW_OUTDOORS, ACTION_SOW_INDOORS, ACTION_PLANT_OUT]
    return next((action for action in options if month in months[action]), None)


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
        temps = [value for value in (day.low, day.high) if value is not None]
        rain = day.precipitation or 0
        wet = _t(language, "rain", rain=data.units.rain(rain, language, 0)) if rain >= 1 else _t(language, "dry")
        parts.append(" ".join(filter(None, [_t(language, f"day.{day.day.weekday()}"), data.units.degrees_range(temps, language) if temps else "", wet])))
    return [_t(language, "weather", days=", ".join(parts))] if parts else []


def _cold_lines(data: MoestuinData, not_outside: set[str]) -> list[str]:
    """Warn for frost and cold nights in the whole forecast."""
    language = data.language
    weather = data.weather.data
    if weather is None or not data.option(CONF_NOTIFY_FROST, True):
        return []

    def at_risk(night: ForecastDay) -> dict[str, list[str]]:
        found: dict[str, list[str]] = {}
        for plant in data.garden.outside(night.day):
            location = data.garden.location_of(plant)
            if (
                plant.uid not in not_outside
                and plant.min_temp_c is not None
                and too_cold(night.low, _needed_low(plant.min_temp_c), location)
            ):
                found.setdefault(ground(location), []).append(plant.name)
        return {location: [_names(names, language)] for location, names in found.items()}

    def lines(night: ForecastDay, plants: dict[str, list[str]], in_ground: str) -> list[str]:
        values = {"temp": data.units.degrees(night.low, language), "day": _date(night.day, language)}
        if OPEN in plants:
            table_text = text if in_ground.startswith("notify.") else _t
            first = table_text(language, in_ground, crops=plants[OPEN][0], **values)
        else:
            first = place_text(language, "frost" if night.low <= FROST_THRESHOLD_C else "cold", **values)
        return [" ".join([first, *cold_advice(language, plants)])]

    # Frost in the next nights comes first, in the same words as the separate message.
    soon = weather.coldest()
    if soon and soon.low <= FROST_THRESHOLD_C:
        if plants := at_risk(soon):
            return lines(soon, plants, "notify.frost")
        if soon.day.month in frost_season(data.crops.zone):
            return [text(language, "notify.frost_general", temp=data.units.degrees(soon.low, language), day=_date(soon.day, language))]

    coldest = weather.coldest(FORECAST_DAYS)
    if coldest is None or not (plants := at_risk(coldest)):
        return []
    return lines(coldest, plants, "frost_later" if coldest.low <= FROST_THRESHOLD_C else "cold_later")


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
    if weather and any(garden.location_of(plant) not in COVERED for plant in garden.outside(today)):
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
    sunday = today + timedelta(days=1)

    start: dict[str, list[str]] = {action: [] for action in START_ACTIONS}
    waiting: dict[str, list[str]] = {"cold": [], "wet": [], "hot": []}
    not_outside: set[str] = set()

    def plan(name: str, action: str, hold: str | None) -> None:
        if hold and action != ACTION_SOW_INDOORS:
            waiting[hold].append(name)
        else:
            start[action].append(name)

    for plant in garden.growing:
        location = garden.location_of(plant)
        hold = _hold(weather, weekend, plant.min_temp_c, location)
        if action := _next_step(plant, today, hold, location):
            not_outside.add(plant.uid)
            if is_put_off(garden, action, plant.uid, sunday):
                continue
            plan(plant.name if action == ACTION_SOW_INDOORS else _placed(plant.name, language, location), action, hold)

    places = [OPEN, *(place for place in COVERED if any(bed.location == place for bed in garden.beds))]
    growing_crops = {plant.crop_id for plant in garden.growing}
    for seed in garden.seeds:
        crop = data.crops.get(seed.crop_id) if seed.crop_id else None
        if crop is None or crop.id in growing_crops:
            continue
        if seed.as_attributes(data.crops, today)["status"] == "old":
            continue
        # In open ground when that is possible, otherwise under glass if there is any.
        for location in places:
            hold = _hold(weather, weekend, crop.min_temp_c, location)
            months = place_months({a: crop.months(a) for a in ACTIONS}, crop.min_temp_c, location, data.crops.zone)
            options = [a for a in (ACTION_SOW_OUTDOORS, ACTION_SOW_INDOORS) if month in months[a]]
            if options:
                action = options[-1] if hold else options[0]
                plan(seed.name if action == ACTION_SOW_INDOORS else _placed(seed.name, language, location), action, hold)
                break

    feed: list[str] = []
    if data.option(CONF_NOTIFY_FERTILIZE, True):
        until = today + timedelta(days=6)  # up to the next overview
        feed = [
            plant.name
            for plant in garden.outside(today)
            if plant.uid not in not_outside and (due := garden.next_feed(plant, today)) and due <= until
        ]
    if feed and (hold := _hold(weather, weekend, None)):
        waiting[hold].append(f"{_t(language, 'feeding_task')} ({_names(feed, language)})")
        feed = []

    harvest = [
        plant.name
        for plant in garden.plants
        if plant.ready_to_harvest(today, garden.location_of(plant)) and not is_put_off(garden, ACTION_HARVEST, plant.uid, sunday)
    ]

    tasks: list[str] = task_lines(data, today, late=True) if data.option(CONF_NOTIFY_TASKS, True) else []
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
    if focus := pest_focus(data, today):
        pest, plants = focus
        tasks.append(
            _t(
                language, "pest",
                pest=pick(pest["name"], language), crops=_names(plants, language), tip=pick(pest["prevent"], language)[0],
            )
        )
    if today.day <= 7 and month in review_months(garden.zone):
        reviews = [p.name for p in garden.to_review(today)]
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
        lines.append(_t(language, "tip", tip=data.tips.of_the_day(today, language, data.crops.zone, garden.standing_crops(today))))
    if data.option(CONF_NOTIFY_CHECKUPS, True):
        lines += weekly_lines(data, today, weather_to_send(data, today))
    return "\n".join(lines)
