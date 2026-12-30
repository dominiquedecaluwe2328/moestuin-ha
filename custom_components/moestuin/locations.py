"""Where a bed is: open ground, raised bed, greenhouse, cold frame or pot.

The place changes the calendar, the need for water and the cold a plant can take.
All numbers are cautious rules of thumb for *unheated* greenhouses and frames.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from typing import Any, Final

from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ACTIONS,
    DEFAULT_LANGUAGE,
    INLAND,
    MILD,
    NORDIC,
    TEMPERATE,
    TURNED_AROUND,
)
from .south import base_zone, is_southern, turn_months

ATTR_LOCATION: Final = "location"

OPEN: Final = "open"
RAISED: Final = "raised"
GREENHOUSE: Final = "greenhouse"
COLD_FRAME: Final = "cold_frame"
POT: Final = "pot"
LOCATIONS: Final = [OPEN, RAISED, GREENHOUSE, COLD_FRAME, POT]
COVERED: Final = (GREENHOUSE, COLD_FRAME)  # no rain gets in, and the season is longer

# Width and length (cm) of a new bed.
DEFAULT_SIZE: Final = {RAISED: (120, 200), GREENHOUSE: (200, 300), COLD_FRAME: (120, 80), POT: (50, 50)}

# How much warmer the coldest moment of the night is than in the open, in °C.
NIGHT_WARMTH_C: Final = {GREENHOUSE: 3.0, COLD_FRAME: 2.0}
# Roots in a pot freeze sooner than in the ground: hardy plants take this much less frost.
POT_HARDINESS_LOSS_C: Final = 5.0
# Daytime heat under glass, compared with the forecast.
DAY_WARMTH_C: Final = {GREENHOUSE: 5.0, COLD_FRAME: 5.0}

TEXTS: Final[dict[str, dict[str, str]]] = {
    "nl": {
        "name.greenhouse": "Kas",
        "name.cold_frame": "Koude bak",
        "name.raised": "Verhoogd bed",
        "name.pot": "Pot",
        "in.greenhouse": "in de kas",
        "in.cold_frame": "in de koude bak",
        "for.greenhouse": "voor de kas",
        "for.cold_frame": "voor de koude bak",
        "frost": "Kans op nachtvorst ({temp} op {day}).",
        "cold": "Koude nacht verwacht ({temp} op {day}), geen vorst.",
        "advice.greenhouse": "In de kas: leg vliesdoek over {crops} en houd de kas 's nachts dicht.",
        "advice.cold_frame": "In de koude bak: houd het deksel dicht en leg er een deken of noppenfolie op voor {crops}.",
        "advice.pot": "In pot: zet {crops} binnen, of tegen de gevel met noppenfolie om de pot.",
        "month.greenhouse": "In je kas kun je nu ook al zaaien of planten: {crops}.",
        "month.cold_frame": "In je koude bak kun je nu ook al zaaien of planten: {crops}.",
    },
    "en": {
        "name.greenhouse": "Greenhouse",
        "name.cold_frame": "Cold frame",
        "name.raised": "Raised bed",
        "name.pot": "Pot",
        "in.greenhouse": "in the greenhouse",
        "in.cold_frame": "in the cold frame",
        "for.greenhouse": "for the greenhouse",
        "for.cold_frame": "for the cold frame",
        "frost": "Frost is possible ({temp} on {day}).",
        "cold": "Cold night expected ({temp} on {day}), no frost.",
        "advice.greenhouse": "In the greenhouse: put fleece over {crops} and keep it closed at night.",
        "advice.cold_frame": "In the cold frame: keep the lid closed and cover it with a blanket or bubble wrap for {crops}.",
        "advice.pot": "In pots: bring {crops} inside, or move them against the house with bubble wrap around the pot.",
        "month.greenhouse": "In your greenhouse you can already sow or plant: {crops}.",
        "month.cold_frame": "In your cold frame you can already sow or plant: {crops}.",
    },
    "fr": {
        "name.greenhouse": "Serre",
        "name.cold_frame": "Châssis froid",
        "name.raised": "Bac surélevé",
        "name.pot": "Pot",
        "in.greenhouse": "dans la serre",
        "in.cold_frame": "sous le châssis froid",
        "for.greenhouse": "pour la serre",
        "for.cold_frame": "pour le châssis froid",
        "frost": "Risque de gel nocturne ({temp} le {day}).",
        "cold": "Nuit froide prévue ({temp} le {day}), sans gel.",
        "advice.greenhouse": "Dans la serre : couvrez d'un voile {crops} et gardez la serre fermée la nuit.",
        "advice.cold_frame": "Sous le châssis froid : gardez le couvercle fermé et posez dessus une couverture ou du papier bulle pour {crops}.",
        "advice.pot": "En pot : rentrez {crops}, ou placez les pots contre la maison, entourés de papier bulle.",
        "month.greenhouse": "Dans votre serre, vous pouvez déjà semer ou planter : {crops}.",
        "month.cold_frame": "Sous votre châssis froid, vous pouvez déjà semer ou planter : {crops}.",
    },
    "de": {
        "name.greenhouse": "Gewächshaus",
        "name.cold_frame": "Frühbeet",
        "name.raised": "Hochbeet",
        "name.pot": "Topf",
        "in.greenhouse": "im Gewächshaus",
        "in.cold_frame": "im Frühbeet",
        "for.greenhouse": "fürs Gewächshaus",
        "for.cold_frame": "fürs Frühbeet",
        "frost": "Nachtfrost möglich ({temp} am {day}).",
        "cold": "Kalte Nacht erwartet ({temp} am {day}), kein Frost.",
        "advice.greenhouse": "Im Gewächshaus: Vlies über {crops} legen und nachts geschlossen halten.",
        "advice.cold_frame": "Im Frühbeet: Deckel geschlossen halten und für {crops} eine Decke oder Luftpolsterfolie darüberlegen.",
        "advice.pot": "Im Topf: {crops} hereinholen oder an die Hauswand stellen, mit Luftpolsterfolie um den Topf.",
        "month.greenhouse": "In deinem Gewächshaus kannst du schon säen oder pflanzen: {crops}.",
        "month.cold_frame": "In deinem Frühbeet kannst du schon säen oder pflanzen: {crops}.",
    },
    "it": {
        "name.greenhouse": "Serra",
        "name.cold_frame": "Cassone",
        "name.raised": "Aiuola rialzata",
        "name.pot": "Vaso",
        "in.greenhouse": "in serra",
        "in.cold_frame": "nel cassone",
        "for.greenhouse": "per la serra",
        "for.cold_frame": "per il cassone",
        "frost": "Possibile gelo ({temp} {day}).",
        "cold": "Notte fredda in arrivo ({temp} {day}), senza gelo.",
        "advice.greenhouse": "In serra: metti il tessuto non tessuto su {crops} e tieni chiuso di notte.",
        "advice.cold_frame": "Nel cassone: tieni chiuso il coperchio e coprilo con una coperta o pluriball per {crops}.",
        "advice.pot": "In vaso: porta dentro {crops} oppure spostale contro la casa con pluriball attorno al vaso.",
        "month.greenhouse": "Nella tua serra puoi già seminare o piantare: {crops}.",
        "month.cold_frame": "Nel tuo cassone puoi già seminare o piantare: {crops}.",
    },
    "pl": {
        "name.greenhouse": "Szklarnia",
        "name.cold_frame": "Inspekt",
        "name.raised": "Grządka podwyższona",
        "name.pot": "Donica",
        "in.greenhouse": "w szklarni",
        "in.cold_frame": "w inspekcie",
        "for.greenhouse": "do szklarni",
        "for.cold_frame": "do inspektu",
        "frost": "Możliwy przymrozek ({temp}, {day}).",
        "cold": "Zapowiada się zimna noc ({temp}, {day}), bez mrozu.",
        "advice.greenhouse": "W szklarni: okryj włókniną {crops} i zamykaj na noc.",
        "advice.cold_frame": "W inspekcie: zamknij pokrywę i okryj ją kocem lub folią bąbelkową dla roślin: {crops}.",
        "advice.pot": "W donicach: wnieś do środka {crops} albo przestaw pod ścianę domu i owiń donicę folią bąbelkową.",
        "month.greenhouse": "W szklarni możesz już siać lub sadzić: {crops}.",
        "month.cold_frame": "W inspekcie możesz już siać lub sadzić: {crops}.",
    },
    "pt": {
        "name.greenhouse": "Estufa",
        "name.cold_frame": "Estufim",
        "name.raised": "Canteiro elevado",
        "name.pot": "Vaso",
        "in.greenhouse": "na estufa",
        "in.cold_frame": "no estufim",
        "for.greenhouse": "para a estufa",
        "for.cold_frame": "para o estufim",
        "frost": "Possível geada ({temp}, {day}).",
        "cold": "Noite fria prevista ({temp}, {day}), sem geada.",
        "advice.greenhouse": "Na estufa: ponha manta térmica sobre {crops} e feche-a de noite.",
        "advice.cold_frame": "No estufim: mantenha a tampa fechada e cubra-a com uma manta ou plástico de bolhas para {crops}.",
        "advice.pot": "Em vasos: leve {crops} para dentro ou encoste os vasos à casa com plástico de bolhas à volta.",
        "month.greenhouse": "Na sua estufa já pode semear ou plantar: {crops}.",
        "month.cold_frame": "No seu estufim já pode semear ou plantar: {crops}.",
    },
    "es": {
        "name.greenhouse": "Invernadero",
        "name.cold_frame": "Cajonera",
        "name.raised": "Bancal elevado",
        "name.pot": "Maceta",
        "in.greenhouse": "en el invernadero",
        "in.cold_frame": "en la cajonera",
        "for.greenhouse": "para el invernadero",
        "for.cold_frame": "para la cajonera",
        "frost": "Puede helar ({temp}, {day}).",
        "cold": "Se espera una noche fría ({temp}, {day}), sin helada.",
        "advice.greenhouse": "En el invernadero: cubre con velo {crops} y mantenlo cerrado por la noche.",
        "advice.cold_frame": "En la cajonera: mantén la tapa cerrada y cúbrela con una manta o plástico de burbujas para {crops}.",
        "advice.pot": "En macetas: mete dentro {crops}, o arrímalas a la casa con plástico de burbujas alrededor de la maceta.",
        "month.greenhouse": "En tu invernadero ya puedes sembrar o plantar: {crops}.",
        "month.cold_frame": "En tu cajonera ya puedes sembrar o plantar: {crops}.",
    },
    "gl": {
        "name.greenhouse": "Invernadoiro",
        "name.cold_frame": "Caixoeira",
        "name.raised": "Bancal elevado",
        "name.pot": "Testo",
        "in.greenhouse": "no invernadoiro",
        "in.cold_frame": "na caixoeira",
        "for.greenhouse": "para o invernadoiro",
        "for.cold_frame": "para a caixoeira",
        "frost": "Pode xear ({temp}, {day}).",
        "cold": "Agárdase unha noite fría ({temp}, {day}), sen xeada.",
        "advice.greenhouse": "No invernadoiro: cubre con veo {crops} e mantéñeo pechado pola noite.",
        "advice.cold_frame": "Na caixoeira: mantén a tapa pechada e cúbrea cunha manta ou plástico de burbullas para {crops}.",
        "advice.pot": "En testos: mete dentro {crops}, ou arrímaas á casa con plástico de burbullas arredor do testo.",
        "month.greenhouse": "No teu invernadoiro xa podes sementar ou plantar: {crops}.",
        "month.cold_frame": "Na túa caixoeira xa podes sementar ou plantar: {crops}.",
    },
}


def place_text(language: str, key: str, **kwargs: object) -> str:
    """Return a text about a place in the given language, falling back to Dutch."""
    value = TEXTS.get(language, {}).get(key) or TEXTS[DEFAULT_LANGUAGE][key]
    return value.format(**kwargs) if kwargs else value


def ground(location: str) -> str:
    """Return the place that takes the same cold: a raised bed stands in the open as well."""
    return OPEN if location == RAISED else location


# ---------- calendar ----------


def month_runs(months: Iterable[int]) -> list[tuple[int, int]]:
    """Return the first and last month of each unbroken period, also across the new year."""
    wanted = set(months)
    if len(wanted) == 12:
        return []
    runs = []
    for start in sorted(wanted):
        if (start - 2) % 12 + 1 in wanted:
            continue
        end = start
        while end % 12 + 1 in wanted:
            end = end % 12 + 1
        runs.append((start, end))
    return runs


@dataclass(frozen=True, slots=True)
class _Glass:
    """How far glass can stretch the season in a climate, for tender and for hardy crops."""

    sow_indoors: int  # the first months
    outside: tuple[int, int]
    harvest: int
    last_sowing: int  # the last months
    last_harvest: tuple[int, int]


GLASS: Final = _Glass(1, (4, 2), 4, 10, (10, 11))
GLASS_PER_ZONE: Final[dict[str, _Glass]] = {
    NORDIC: _Glass(2, (5, 3), 5, 9, (9, 10)),
    MILD: _Glass(1, (3, 2), 3, 11, (11, 12)),
    INLAND: _Glass(1, (3, 2), 3, 11, (11, 12)),
}


def place_months(
    months: Mapping[str, Iterable[int]], min_temp_c: float | None, location: str, zone: str = TEMPERATE
) -> dict[str, list[int]]:
    """Return the calendar of a crop for a place.

    Under glass the season starts a month earlier in spring and lasts a month longer in
    autumn. How early depends on the climate: around the North Sea tender crops never go
    into a greenhouse before April. A cold frame does not protect them enough to change
    their calendar. Where winter is the growing season, glass only makes it too hot.
    """
    if is_southern(zone):
        north = {action: turn_months(set(months.get(action) or ()), zone) for action in ACTIONS}
        inside = place_months(north, min_temp_c, location, base_zone(zone))
        return {action: list(turn_months(own, zone)) for action, own in inside.items()}
    result = {action: sorted({int(m) for m in months.get(action) or []}) for action in ACTIONS}
    tender = min_temp_c is None or min_temp_c > 0
    if location not in COVERED or (location == COLD_FRAME and tender) or zone in TURNED_AROUND:
        return result
    if not result[ACTION_SOW_OUTDOORS] and not result[ACTION_PLANT_OUT]:
        return result  # grown indoors (sprouts)

    # The first month in which each action may start, and the last month it may be stretched to.
    glass = GLASS_PER_ZONE.get(zone, GLASS)
    first = {
        ACTION_SOW_INDOORS: glass.sow_indoors,
        ACTION_SOW_OUTDOORS: glass.outside[0 if tender else 1],
        ACTION_PLANT_OUT: glass.outside[0 if tender else 1],
        ACTION_HARVEST: glass.harvest,
    }
    last = {
        ACTION_SOW_OUTDOORS: 0 if tender else glass.last_sowing,
        ACTION_HARVEST: glass.last_harvest[0 if tender else 1],
    }
    for action, own in result.items():
        extra = set(own)
        for start, end in month_runs(own):
            # Summer sowing gains nothing from glass, an earlier first harvest does.
            if first[action] < start <= (8 if action == ACTION_HARVEST else 6):
                extra.add(start - 1)
            if 8 <= end < last.get(action, 0):
                extra.add(end + 1)
        result[action] = sorted(extra)
    return result


# ---------- cold ----------


def too_cold(low: float, min_temp_c: float, location: str) -> bool:
    """Return whether a night with this forecast low is too cold for a plant in this place."""
    if location == POT and min_temp_c < 0:
        min_temp_c = min(0.0, min_temp_c + POT_HARDINESS_LOSS_C)
    return low + NIGHT_WARMTH_C.get(location, 0.0) < min_temp_c


def cold_advice(language: str, at_risk: Mapping[str, list[str]]) -> list[str]:
    """Return what to do for the plants at risk that are not in open ground."""
    return [
        place_text(language, f"advice.{location}", crops=", ".join(at_risk[location]))
        for location in LOCATIONS
        if ground(location) != OPEN and at_risk.get(location)
    ]


# ---------- water ----------


def dry_days_for(high: float | None, location: str) -> int:
    """Return how many days without water a bed in this place can take."""
    if high is None:
        return 2 if location != OPEN else 3
    if location == POT:
        return 1 if high >= 22 else 2 if high >= 15 else 4
    if location in COVERED:
        if high < 8:
            return 10  # hardly any evaporation in winter; wet soil makes plants rot
        high += DAY_WARMTH_C[location]
        if high >= 30:
            return 1
    days = 2 if high >= 25 else 5 if high < 15 else 3
    # Water runs out of a raised bed, and its sides warm up: a day less than open ground.
    return days - 1 if location == RAISED else days


def rain_needed(normal_mm: float, location: str) -> float | None:
    """Return how much rain counts as watering, or None where no rain gets in."""
    if location in COVERED:
        return None
    # Leaves keep much of the rain off a pot.
    return normal_mm * 2 if location == POT else normal_mm


# ---------- what is possible earlier (or longer) under glass ----------


def early_crops(data: Any, month: int, actions: Iterable[str]) -> dict[str, list[str]]:
    """Return, per covered place the user has, the crops that can go in there this month but not outside."""
    result: dict[str, list[str]] = {}
    places = {bed.location for bed in data.garden.beds}
    actions = list(actions)
    for location in COVERED:
        if location not in places:
            continue
        names = set()
        for crop in data.crops.crops:
            if crop.kind == "green_manure":
                continue
            months = {action: crop.months(action) for action in ACTIONS}
            inside = place_months(months, crop.min_temp_c, location, data.crops.zone)
            if any(month in inside[a] and month not in months[a] for a in actions):
                names.add(crop.name(data.language))
        if names:
            result[location] = sorted(names)
    return result


def own_early_plants(data: Any, month: int, action: str) -> list[str]:
    """Return the user's plants under glass for which this action fits now, but not outside."""
    names = set()
    for plant in data.garden.growing:
        location = data.garden.location_of(plant)
        if location not in COVERED:
            continue
        outside = plant.details.get(action) or []
        if month in plant.months(location)[action] and month not in outside:
            # Sowing indoors happens on the windowsill, for a place under glass later.
            key = f"{'for' if action == ACTION_SOW_INDOORS else 'in'}.{location}"
            names.add(f"{plant.name} ({place_text(data.language, key)})")
    return sorted(names)
