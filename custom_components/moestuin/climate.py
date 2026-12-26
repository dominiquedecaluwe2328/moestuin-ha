"""Climate zones: adapt the sowing calendar to where the garden is.

The built-in calendars are made for the lowlands around the North Sea (Netherlands and
Belgium). This module moves them for the rest of West and Central Europe and the UK.
The zone follows from the garden's location and height, or the user picks one.

All rules are cautious rules of thumb in whole months. The main sources are the planting
out dates of the RHS (June in north-east England, Scotland and Northern Ireland, May in
the rest of England and Wales) and the usual French advice (mid-April around the
Mediterranean, May along the Atlantic coast and in the north, June above 600 m).
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import replace
from math import asin, cos, radians, sin, sqrt
import re
from typing import TYPE_CHECKING, Any, Final

from homeassistant.const import CONF_LATITUDE, CONF_LONGITUDE

from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ACTIONS,
    FROST_SEASON_MONTHS,
    SOW_SEASON_MONTHS,
)
from .locations import month_runs

if TYPE_CHECKING:
    from homeassistant.config_entries import ConfigEntry
    from homeassistant.core import HomeAssistant

    from .crops import Crop, Variety

CONF_CLIMATE: Final = "climate"
AUTO: Final = "auto"
TEMPERATE: Final = "temperate"  # North Sea and Atlantic lowlands: the calendars as they are
MILD: Final = "mild"  # around the Mediterranean
CONTINENTAL: Final = "continental"  # Central Europe: cold winters, warm summers
COOL: Final = "cool"  # Scotland, the north and high ground
ZONES: Final = [TEMPERATE, CONTINENTAL, COOL, MILD]

# From this height the season is a month shorter than in the lowlands around it.
HIGH_GROUND_M: Final = 600
# On the British Isles it cools down sooner on the way up.
HIGH_GROUND_ISLES_M: Final = 250
# From this height it is also short around the Mediterranean.
MOUNTAIN_M: Final = 1000

# Places with a known zone; a garden gets the zone of the nearest one.
PLACES: Final[tuple[tuple[str, float, float, str], ...]] = (
    # Netherlands, Belgium, Luxembourg
    ("Utrecht", 52.1, 5.1, TEMPERATE), ("Groningen", 53.2, 6.6, TEMPERATE), ("Maastricht", 50.8, 5.7, TEMPERATE),
    ("Vlissingen", 51.4, 3.6, TEMPERATE), ("Brussels", 50.8, 4.4, TEMPERATE), ("Arlon", 49.7, 5.8, TEMPERATE),
    ("Luxembourg", 49.6, 6.1, TEMPERATE),
    # United Kingdom, Ireland
    ("London", 51.5, -0.1, TEMPERATE), ("Norwich", 52.6, 1.3, TEMPERATE), ("Southampton", 50.9, -1.4, TEMPERATE),
    ("Plymouth", 50.4, -4.1, TEMPERATE), ("Bristol", 51.5, -2.6, TEMPERATE), ("Cardiff", 51.5, -3.2, TEMPERATE),
    ("Aberystwyth", 52.4, -4.1, TEMPERATE), ("Bangor", 53.2, -4.1, TEMPERATE), ("Birmingham", 52.5, -1.9, TEMPERATE),
    ("Lincoln", 53.2, -0.5, TEMPERATE), ("Manchester", 53.5, -2.2, TEMPERATE), ("Leeds", 53.8, -1.5, TEMPERATE),
    ("York", 54.0, -1.1, TEMPERATE), ("Lancaster", 54.0, -2.8, TEMPERATE), ("Middlesbrough", 54.6, -1.2, COOL),
    ("Newcastle", 55.0, -1.6, COOL), ("Carlisle", 54.9, -2.9, COOL), ("Edinburgh", 55.9, -3.2, COOL),
    ("Glasgow", 55.9, -4.3, COOL), ("Dumfries", 55.1, -3.6, COOL), ("Aberdeen", 57.1, -2.1, COOL),
    ("Inverness", 57.5, -4.2, COOL), ("Lerwick", 60.2, -1.1, COOL), ("Stornoway", 58.2, -6.4, COOL),
    ("Belfast", 54.6, -5.9, COOL), ("Derry", 55.0, -7.3, COOL), ("Dublin", 53.3, -6.3, TEMPERATE),
    ("Cork", 51.9, -8.5, TEMPERATE), ("Galway", 53.3, -9.1, TEMPERATE), ("Sligo", 54.3, -8.5, TEMPERATE),
    # France
    ("Lille", 50.6, 3.1, TEMPERATE), ("Paris", 48.9, 2.4, TEMPERATE), ("Caen", 49.2, -0.4, TEMPERATE),
    ("Brest", 48.4, -4.5, TEMPERATE), ("Nantes", 47.2, -1.6, TEMPERATE), ("Tours", 47.4, 0.7, TEMPERATE),
    ("Reims", 49.3, 4.0, TEMPERATE), ("Bordeaux", 44.8, -0.6, TEMPERATE), ("Biarritz", 43.5, -1.6, TEMPERATE),
    ("Toulouse", 43.6, 1.4, TEMPERATE), ("Limoges", 45.8, 1.3, TEMPERATE), ("Lyon", 45.8, 4.8, TEMPERATE),
    ("Dijon", 47.3, 5.0, TEMPERATE), ("Clermont-Ferrand", 45.8, 3.1, TEMPERATE), ("Valence", 44.9, 4.9, TEMPERATE),
    ("Nancy", 48.7, 6.2, TEMPERATE), ("Strasbourg", 48.6, 7.8, TEMPERATE), ("Grenoble", 45.2, 5.7, TEMPERATE),
    ("Avignon", 43.9, 4.8, MILD), ("Montpellier", 43.6, 3.9, MILD), ("Perpignan", 42.7, 2.9, MILD),
    ("Marseille", 43.3, 5.4, MILD), ("Nice", 43.7, 7.3, MILD), ("Ajaccio", 41.9, 8.7, MILD),
    # Germany
    ("Cologne", 50.9, 7.0, TEMPERATE), ("Hamburg", 53.6, 10.0, TEMPERATE), ("Bremen", 53.1, 8.8, TEMPERATE),
    ("Hannover", 52.4, 9.7, TEMPERATE), ("Kiel", 54.3, 10.1, TEMPERATE), ("Frankfurt", 50.1, 8.7, TEMPERATE),
    ("Freiburg", 48.0, 7.8, TEMPERATE), ("Stuttgart", 48.8, 9.2, TEMPERATE), ("Kassel", 51.3, 9.5, TEMPERATE),
    ("Rostock", 54.1, 12.1, CONTINENTAL), ("Berlin", 52.5, 13.4, CONTINENTAL), ("Magdeburg", 52.1, 11.6, CONTINENTAL),
    ("Leipzig", 51.3, 12.4, CONTINENTAL), ("Dresden", 51.0, 13.7, CONTINENTAL), ("Erfurt", 51.0, 11.0, CONTINENTAL),
    ("Nuremberg", 49.5, 11.1, CONTINENTAL), ("Munich", 48.1, 11.6, CONTINENTAL), ("Ulm", 48.4, 10.0, CONTINENTAL),
    # Switzerland, Austria, Liechtenstein
    ("Geneva", 46.2, 6.1, TEMPERATE), ("Basel", 47.6, 7.6, TEMPERATE), ("Bern", 46.9, 7.4, CONTINENTAL),
    ("Zurich", 47.4, 8.5, CONTINENTAL), ("Lugano", 46.0, 9.0, TEMPERATE), ("Innsbruck", 47.3, 11.4, CONTINENTAL),
    ("Salzburg", 47.8, 13.0, CONTINENTAL), ("Linz", 48.3, 14.3, CONTINENTAL), ("Vienna", 48.2, 16.4, CONTINENTAL),
    ("Graz", 47.1, 15.4, CONTINENTAL), ("Klagenfurt", 46.6, 14.3, CONTINENTAL),
    # Central Europe
    ("Prague", 50.1, 14.4, CONTINENTAL), ("Brno", 49.2, 16.6, CONTINENTAL), ("Bratislava", 48.1, 17.1, CONTINENTAL),
    ("Kosice", 48.7, 21.3, CONTINENTAL), ("Budapest", 47.5, 19.0, CONTINENTAL), ("Szeged", 46.3, 20.1, CONTINENTAL),
    ("Ljubljana", 46.1, 14.5, CONTINENTAL), ("Zagreb", 45.8, 16.0, CONTINENTAL), ("Szczecin", 53.4, 14.6, CONTINENTAL),
    ("Gdansk", 54.4, 18.6, CONTINENTAL), ("Poznan", 52.4, 16.9, CONTINENTAL), ("Warsaw", 52.2, 21.0, CONTINENTAL),
    ("Krakow", 50.1, 19.9, CONTINENTAL), ("Wroclaw", 51.1, 17.0, CONTINENTAL), ("Bialystok", 53.1, 23.2, COOL),
    # Neighbours, so gardens just across the border get a sensible zone too
    ("Esbjerg", 55.5, 8.5, COOL), ("Copenhagen", 55.7, 12.6, COOL), ("Aalborg", 57.0, 9.9, COOL),
    ("Oslo", 59.9, 10.8, COOL), ("Bergen", 60.4, 5.3, COOL), ("Gothenburg", 57.7, 12.0, COOL),
    ("Stockholm", 59.3, 18.1, COOL), ("Helsinki", 60.2, 24.9, COOL), ("Tallinn", 59.4, 24.8, COOL),
    ("Riga", 56.9, 24.1, COOL), ("Vilnius", 54.7, 25.3, COOL),
    ("Milan", 45.5, 9.2, TEMPERATE), ("Turin", 45.1, 7.7, TEMPERATE), ("Venice", 45.4, 12.3, TEMPERATE),
    ("Bologna", 44.5, 11.3, TEMPERATE), ("Bolzano", 46.5, 11.4, CONTINENTAL), ("Genoa", 44.4, 8.9, MILD),
    ("Florence", 43.8, 11.3, MILD), ("Rome", 41.9, 12.5, MILD), ("Bari", 41.1, 16.9, MILD),
    ("Palermo", 38.1, 13.4, MILD), ("Cagliari", 39.2, 9.1, MILD), ("Trieste", 45.6, 13.8, TEMPERATE),
    ("Rijeka", 45.3, 14.4, TEMPERATE), ("Split", 43.5, 16.4, MILD), ("Barcelona", 41.4, 2.2, MILD),
    ("Valencia", 39.5, -0.4, MILD), ("Seville", 37.4, -6.0, MILD), ("Madrid", 40.4, -3.7, TEMPERATE),
    ("Zaragoza", 41.6, -0.9, TEMPERATE), ("Bilbao", 43.3, -2.9, TEMPERATE), ("A Coruna", 43.4, -8.4, TEMPERATE),
    ("Porto", 41.1, -8.6, MILD), ("Lisbon", 38.7, -9.1, MILD), ("Belgrade", 44.8, 20.5, CONTINENTAL),
    ("Sarajevo", 43.9, 18.4, CONTINENTAL), ("Bucharest", 44.4, 26.1, CONTINENTAL), ("Cluj", 46.8, 23.6, CONTINENTAL),
    ("Sofia", 42.7, 23.3, CONTINENTAL), ("Lviv", 49.8, 24.0, CONTINENTAL), ("Athens", 38.0, 23.7, MILD),
)
# Farther than this from every place in the list, nothing is known: use the calendars as they are.
MAX_DISTANCE_KM: Final = 500
NEAR_HOME_KM: Final = 10


def _distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return the distance between two points on earth."""
    half = sin(radians(lat2 - lat1) / 2) ** 2
    half += cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lon2 - lon1) / 2) ** 2
    return 12742 * asin(sqrt(half))


def zone_for(latitude: float | None, longitude: float | None, elevation: float | None = None) -> str:
    """Return the climate zone of a place."""
    if latitude is None or longitude is None:
        return TEMPERATE
    distance, zone = min(
        (_distance_km(latitude, longitude, lat, lon), zone) for _name, lat, lon, zone in PLACES
    )
    if distance > MAX_DISTANCE_KM:
        return TEMPERATE
    height = elevation or 0
    if zone == MILD:
        return COOL if height >= MOUNTAIN_M else TEMPERATE if height >= HIGH_GROUND_M else MILD
    isles = longitude < 2 and latitude > 49.8
    return COOL if height >= (HIGH_GROUND_ISLES_M if isles else HIGH_GROUND_M) else zone


def garden_zone(hass: HomeAssistant, entry: ConfigEntry) -> str:
    """Return the climate zone of the garden: the user's choice, or else from its location."""
    chosen = entry.options.get(CONF_CLIMATE, entry.data.get(CONF_CLIMATE, AUTO))
    return chosen if chosen in ZONES else detect_zone(hass, entry.data.get(CONF_LATITUDE), entry.data.get(CONF_LONGITUDE))


def detect_zone(hass: HomeAssistant, latitude: float | None, longitude: float | None) -> str:
    """Return the climate zone of a location."""
    home = hass.config
    if latitude is None or longitude is None:
        latitude, longitude = home.latitude, home.longitude
    # Home Assistant only knows the height of the house.
    near = _distance_km(latitude, longitude, home.latitude, home.longitude) <= NEAR_HOME_KM
    return zone_for(latitude, longitude, home.elevation if near else None)


# How the AI is told where the garden is.
DESCRIPTIONS: Final[dict[str, str]] = {
    TEMPERATE: "the maritime lowlands of north-west Europe, with the last frost around mid-May",
    CONTINENTAL: "Central Europe, with cold winters, warm summers and the last frost around mid-May",
    COOL: "a cool part of Europe (the north or high ground), with the last frost around early June and a short season",
    MILD: "Mediterranean Europe, with mild winters, hot dry summers and the last frost before mid-April",
}


# ---------- the season in general ----------

SOW_SEASON: Final[dict[str, tuple[int, ...]]] = {
    COOL: (4, 5, 6, 7, 8),
    MILD: (2, *SOW_SEASON_MONTHS, 10),
}
FROST_SEASON: Final[dict[str, tuple[int, ...]]] = {MILD: (3, *FROST_SEASON_MONTHS)}


def sow_season(zone: str) -> tuple[int, ...]:
    """Return the months in which advice on sowing outside makes sense."""
    return SOW_SEASON.get(zone, SOW_SEASON_MONTHS)


def frost_season(zone: str) -> tuple[int, ...]:
    """Return the months in which a general frost warning is useful."""
    return FROST_SEASON.get(zone, FROST_SEASON_MONTHS)


# ---------- the calendar of a crop ----------


def _cool(action: str, months: set[int], tender: bool) -> set[int]:
    """A later spring and an earlier autumn."""
    result = set(months)
    for start, end in month_runs(months):
        run = [m for m in sorted(months) if start <= m <= end]  # empty when it runs across the new year
        if len(run) == 0:
            continue
        if action == ACTION_HARVEST:
            if tender and end >= 10 and len(run) > 1:
                result.discard(end)
                run.remove(end)
            if start <= 8:
                # Long harvests start later; short ones (onions) move as a whole.
                if len(run) > 1:
                    result.discard(start)
                if len(run) <= 2:
                    result.add(max(run) + 1)
        elif action == ACTION_SOW_INDOORS:
            # Crops that grow fast indoors would be too big before they can go outside.
            if tender and start >= 4:
                result -= set(run)
                result |= {m + 1 for m in run} - {6, 7} or {5}
        elif start <= 6:
            first = 6 if tender and start == 5 else 4
            late = [m for m in run if m >= first]
            if tender and start == 5:
                late = late[:1]  # sown in July it would not ripen
            if end == 9 and len(late) > 1:
                late.remove(end)
            result -= set(run)
            result |= set(late) or {first}
            if not tender and len(run) > 1 and len(late) <= 1:
                result.add(first + 1)
        elif end >= 9 and len(run) > 1:
            result.discard(end)
    return result


def _mild(action: str, months: set[int], tender: bool) -> set[int]:
    """An earlier spring and a longer autumn."""
    result = set(months)
    for start, end in month_runs(months):
        if start > end:
            continue
        if action == ACTION_HARVEST:
            if 5 <= start <= (8 if tender else 7):
                result.add(start - 1)
            if 9 <= end <= (9 if tender else 10):
                result.add(end + 1)
        else:
            # Endive and chicory are sown in early summer on purpose: earlier they bolt.
            latest = 6 if tender else 5 if action == ACTION_PLANT_OUT else 4
            if 3 <= start <= latest:
                result.add(start - 1)
            if action == ACTION_SOW_OUTDOORS and not tender and 8 <= end <= 9:
                result.add(end + 1)
    return result


def _continental(action: str, months: set[int], min_temp_c: float) -> set[int]:
    """The soil is frozen in winter: no early sowing, and harvest before it freezes."""
    if action in (ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT):
        late = months - {1, 2}
        return late or ({3} if months else set())
    if action == ACTION_HARVEST and min_temp_c > -15 and (late := months - {1, 2}):
        return late
    return set(months)


def zone_months(
    months: Mapping[str, Iterable[int]], min_temp_c: float | None, zone: str
) -> dict[str, tuple[int, ...]]:
    """Return the calendar of a crop in a climate zone. Actions that are not given stay out."""
    given = {action: {int(m) for m in months[action] or ()} for action in ACTIONS if action in months}
    if zone not in (COOL, MILD, CONTINENTAL):
        return {action: tuple(months[action] or ()) for action in given}
    lowest = 5.0 if min_temp_c is None else float(min_temp_c)
    tender = lowest >= 0
    result = {}
    for action, own in given.items():
        if len(own) in (0, 12):
            changed = own
        elif zone == COOL:
            changed = _cool(action, own, tender)
        elif zone == MILD:
            changed = _mild(action, own, tender)
        else:
            changed = _continental(action, own, lowest)
        result[action] = tuple(sorted(changed))
    return result


# Harvested in winter from roots that stand inside.
FORCED_INDOORS: Final = frozenset({"chicory"})

# Dates in the growing tips that depend on the last frost, per language.
FROST_DATES: Final[dict[str, dict[str, tuple[str, str]]]] = {
    COOL: {
        "nl": (r"\b(?:pas )?na half mei\b", "vanaf begin juni"),
        "en": (r"\b(?:only )?after mid-May\b", "from early June"),
        "fr": (r"\baprès la mi-mai\b", "à partir du début juin"),
        "de": (r"\b(?:erst )?nach Mitte Mai\b", "ab Anfang Juni"),
    },
    MILD: {
        "nl": (r"\b(?:pas )?na half mei\b", "vanaf half april"),
        "en": (r"\b(?:only )?after mid-May\b", "from mid-April"),
        "fr": (r"\baprès la mi-mai\b", "à partir de la mi-avril"),
        "de": (r"\b(?:erst )?nach Mitte Mai\b", "ab Mitte April"),
    },
}


def adapt_tips(tips: dict[str, dict[str, str]], zone: str) -> dict[str, dict[str, str]]:
    """Return growing tips with the frost dates of a climate zone."""
    if not (dates := FROST_DATES.get(zone)):
        return tips
    return {
        key: {
            language: re.sub(*dates[language], value) if language in dates else value
            for language, value in texts.items()
        }
        for key, texts in tips.items()
    }


def _outdoors(crop: Crop) -> bool:
    return bool(crop.sow_outdoors or crop.plant_out)


def _fixed(crop: Crop, zone: str) -> bool:
    """Return whether the calendar of a crop is the same as in the lowlands."""
    if zone == TEMPERATE or not _outdoors(crop):  # sprouts grow indoors
        return True
    return zone == CONTINENTAL and crop.id in FORCED_INDOORS


def adapt_crop(crop: Crop, zone: str) -> Crop:
    """Return a crop with the calendar for a climate zone."""
    if _fixed(crop, zone):
        return crop
    return replace(crop, **zone_months({a: crop.months(a) for a in ACTIONS}, crop.min_temp_c, zone))


def adapt_variety(variety: Variety, crop: Crop, zone: str) -> Variety:
    """Return a variety with its own months, if any, for a climate zone."""
    if _fixed(crop, zone):
        return variety
    lowest: Any = variety.details.get("min_temp_c", crop.min_temp_c)
    own = {action: list(m) for action, m in zone_months(variety.details, lowest, zone).items()}
    return replace(variety, details={**variety.details, **own}) if own else variety
