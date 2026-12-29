"""Climate zones: adapt the sowing calendar to where the garden is.

The built-in calendars are made for the lowlands around the North Sea (Netherlands and
Belgium). This module moves them for the rest of Europe and for North America.
The zone follows from the garden's location and height, or the user picks one.

All rules are cautious rules of thumb in whole months. The main sources are the planting
out dates of the RHS (June in north-east England, Scotland and Northern Ireland, May in
the rest of England and Wales) and the usual French advice (mid-April around the
Mediterranean, May along the Atlantic coast and in the north, June above 600 m).
The far north follows the Norwegian Horticultural Society and the planting dates of the
universities of Minnesota and Vermont. Where winter hardly freezes, the seasons are turned
around: those calendars are in data/calendars.json, see tools/gen_calendars.py.
Zones of North American places follow from the average last frost there. Jordan has three zones: the valley
below sea level, the highlands and the high south.
The southern hemisphere follows the same rules half a year later, see south.py.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import replace
from datetime import date
from functools import cache
import json
from math import asin, cos, radians, sin, sqrt
from pathlib import Path
import re
from typing import TYPE_CHECKING, Any, Final

from homeassistant.const import CONF_ELEVATION, CONF_LATITUDE, CONF_LONGITUDE

from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ACTIONS,
    CONTINENTAL,
    COOL,
    FERTILIZE_MONTHS,
    FROST_SEASON_MONTHS,
    MILD,
    NORDIC,
    REVIEW_MONTH,
    SOUTH,
    SOW_SEASON_MONTHS,
    SUBTROPICAL,
    TEMPERATE,
    TROPICAL,
    TURNED_AROUND,
    WARM,
    WATER_SEASON_MONTHS,
    ZONES,
)
from .locations import month_runs
from .south import (
    HIGHER_SOUTH,
    MAX_DISTANCE_SOUTH_KM,
    SOUTHERN_PLACES,
    base_zone,
    is_southern,
    turn_month,
    turn_months,
    turn_text,
)

if TYPE_CHECKING:
    from homeassistant.config_entries import ConfigEntry
    from homeassistant.core import HomeAssistant

    from .crops import Crop, Variety

CONF_CLIMATE: Final = "climate"
AUTO: Final = "auto"
CALENDARS_FILE: Final = Path(__file__).parent / "data" / "calendars.json"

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
    ("Palermo", 38.1, 13.4, WARM), ("Cagliari", 39.2, 9.1, MILD), ("Trieste", 45.6, 13.8, TEMPERATE),
    ("Rijeka", 45.3, 14.4, TEMPERATE), ("Split", 43.5, 16.4, MILD), ("Barcelona", 41.4, 2.2, MILD),
    ("Valencia", 39.5, -0.4, MILD), ("Seville", 37.4, -6.0, WARM), ("Madrid", 40.4, -3.7, TEMPERATE),
    ("Zaragoza", 41.6, -0.9, TEMPERATE), ("Bilbao", 43.3, -2.9, TEMPERATE), ("A Coruna", 43.4, -8.4, TEMPERATE),
    ("Porto", 41.1, -8.6, MILD), ("Lisbon", 38.7, -9.1, MILD), ("Belgrade", 44.8, 20.5, CONTINENTAL),
    ("Sarajevo", 43.9, 18.4, CONTINENTAL), ("Bucharest", 44.4, 26.1, CONTINENTAL), ("Cluj", 46.8, 23.6, CONTINENTAL),
    ("Sofia", 42.7, 23.3, CONTINENTAL), ("Lviv", 49.8, 24.0, CONTINENTAL), ("Athens", 38.0, 23.7, MILD),
    ("Thessaloniki", 40.6, 22.9, MILD), ("Tirana", 41.3, 19.8, MILD), ("Istanbul", 41.0, 29.0, MILD),
    ("Odesa", 46.5, 30.7, CONTINENTAL), ("Kyiv", 50.5, 30.5, CONTINENTAL),
    # The far south
    ("Malaga", 36.7, -4.4, WARM), ("Almeria", 36.8, -2.5, WARM), ("Cadiz", 36.5, -6.3, WARM),
    ("Murcia", 38.0, -1.1, WARM), ("Faro", 37.0, -7.9, WARM), ("Catania", 37.5, 15.1, WARM),
    ("Valletta", 35.9, 14.5, WARM), ("Heraklion", 35.3, 25.1, WARM), ("Rhodes", 36.4, 28.2, WARM),
    ("Nicosia", 35.2, 33.4, WARM), ("Funchal", 32.6, -16.9, WARM), ("Las Palmas", 28.1, -15.4, WARM),
    # The far north
    ("Trondheim", 63.4, 10.4, NORDIC), ("Bodo", 67.3, 14.4, NORDIC), ("Tromso", 69.6, 19.0, NORDIC),
    ("Lillehammer", 61.1, 10.5, NORDIC), ("Ostersund", 63.2, 14.6, NORDIC), ("Umea", 63.8, 20.3, NORDIC),
    ("Kiruna", 67.9, 20.2, NORDIC), ("Tampere", 61.5, 23.8, NORDIC), ("Kuopio", 62.9, 27.7, NORDIC),
    ("Oulu", 65.0, 25.5, NORDIC), ("Rovaniemi", 66.5, 25.7, NORDIC), ("Reykjavik", 64.1, -21.9, NORDIC),
    ("Akureyri", 65.7, -18.1, NORDIC), ("Torshavn", 62.0, -6.8, NORDIC),
)
# In North America many people garden far above the sea, so a place has its own height (in metres):
# only gardens much higher than the nearest place get a cooler zone.
AMERICAN_PLACES: Final[tuple[tuple[str, float, float, str, int], ...]] = (
    # Pacific coast
    ("Vancouver", 49.2, -123.1, TEMPERATE, 10), ("Victoria", 48.4, -123.4, TEMPERATE, 20),
    ("Seattle", 47.6, -122.3, TEMPERATE, 50), ("Portland OR", 45.5, -122.7, TEMPERATE, 20),
    ("Eugene", 44.0, -123.1, TEMPERATE, 130), ("Medford", 42.3, -122.9, TEMPERATE, 420),
    ("Eureka", 40.8, -124.2, TEMPERATE, 10), ("Redding", 40.6, -122.4, MILD, 170),
    ("Sacramento", 38.6, -121.5, MILD, 10), ("San Francisco", 37.8, -122.4, MILD, 20),
    ("San Jose", 37.3, -121.9, MILD, 25), ("Fresno", 36.7, -119.8, MILD, 90),
    ("Bakersfield", 35.4, -119.0, MILD, 120), ("Santa Barbara", 34.4, -119.7, WARM, 20),
    ("Los Angeles", 34.1, -118.2, WARM, 90), ("Riverside", 34.0, -117.4, WARM, 250),
    ("San Diego", 32.7, -117.2, WARM, 20),
    # Mountains and deserts
    ("Kelowna", 49.9, -119.5, CONTINENTAL, 340), ("Spokane", 47.7, -117.4, CONTINENTAL, 570),
    ("Yakima", 46.6, -120.5, CONTINENTAL, 330), ("Bend", 44.1, -121.3, NORDIC, 1100),
    ("Boise", 43.6, -116.2, CONTINENTAL, 820), ("Missoula", 46.9, -114.0, COOL, 980),
    ("Bozeman", 45.7, -111.0, NORDIC, 1460), ("Billings", 45.8, -108.5, CONTINENTAL, 950),
    ("Reno", 39.5, -119.8, CONTINENTAL, 1370), ("Salt Lake City", 40.8, -111.9, CONTINENTAL, 1290),
    ("Idaho Falls", 43.5, -112.0, COOL, 1430), ("Casper", 42.8, -106.3, COOL, 1560),
    ("Cheyenne", 41.1, -104.8, COOL, 1850), ("Denver", 39.7, -105.0, CONTINENTAL, 1610),
    ("Grand Junction", 39.1, -108.6, CONTINENTAL, 1400), ("Albuquerque", 35.1, -106.6, CONTINENTAL, 1620),
    ("Flagstaff", 35.2, -111.7, NORDIC, 2110), ("Las Vegas", 36.2, -115.1, WARM, 610),
    ("Phoenix", 33.4, -112.1, WARM, 330), ("Yuma", 32.7, -114.6, WARM, 40), ("Tucson", 32.2, -110.9, WARM, 730),
    ("El Paso", 31.8, -106.5, MILD, 1140),
    # Plains and Midwest
    ("Rapid City", 44.1, -103.2, CONTINENTAL, 980), ("Bismarck", 46.8, -100.8, NORDIC, 510),
    ("Fargo", 46.9, -96.8, COOL, 275), ("Sioux Falls", 43.5, -96.7, CONTINENTAL, 450),
    ("Minneapolis", 45.0, -93.3, CONTINENTAL, 255), ("Duluth", 46.8, -92.1, NORDIC, 215),
    ("Madison", 43.1, -89.4, CONTINENTAL, 265), ("Marquette", 46.5, -87.4, COOL, 200),
    ("Omaha", 41.3, -96.0, CONTINENTAL, 330), ("Des Moines", 41.6, -93.6, CONTINENTAL, 290),
    ("Kansas City", 39.1, -94.6, CONTINENTAL, 275), ("Wichita", 37.7, -97.3, CONTINENTAL, 400),
    ("Dodge City", 37.8, -100.0, CONTINENTAL, 760), ("St. Louis", 38.6, -90.2, CONTINENTAL, 140),
    ("Chicago", 41.9, -87.6, CONTINENTAL, 180), ("Detroit", 42.3, -83.0, CONTINENTAL, 180),
    ("Traverse City", 44.8, -85.6, CONTINENTAL, 180), ("Indianapolis", 39.8, -86.2, CONTINENTAL, 220),
    ("Columbus", 40.0, -83.0, CONTINENTAL, 240), ("Cleveland", 41.5, -81.7, CONTINENTAL, 200),
    ("Cincinnati", 39.1, -84.5, CONTINENTAL, 150), ("Louisville", 38.3, -85.8, CONTINENTAL, 140),
    # South
    ("Amarillo", 35.2, -101.8, CONTINENTAL, 1100), ("Lubbock", 33.6, -101.9, MILD, 980),
    ("Oklahoma City", 35.5, -97.5, MILD, 370), ("Dallas", 32.8, -96.8, MILD, 130),
    ("Austin", 30.3, -97.7, MILD, 150), ("San Antonio", 29.4, -98.5, WARM, 200),
    ("Houston", 29.8, -95.4, WARM, 15), ("Corpus Christi", 27.8, -97.4, WARM, 5),
    ("Brownsville", 25.9, -97.5, WARM, 10), ("Little Rock", 34.7, -92.3, MILD, 100),
    ("Memphis", 35.1, -90.0, MILD, 100), ("Nashville", 36.2, -86.8, MILD, 170),
    ("Knoxville", 36.0, -83.9, MILD, 270), ("Shreveport", 32.5, -93.8, MILD, 50),
    ("Jackson", 32.3, -90.2, MILD, 90), ("Birmingham AL", 33.5, -86.8, MILD, 190),
    ("Atlanta", 33.7, -84.4, MILD, 320), ("Asheville", 35.6, -82.6, CONTINENTAL, 650),
    ("Charlotte", 35.2, -80.8, MILD, 230), ("Raleigh", 35.8, -78.6, MILD, 95),
    ("Norfolk", 36.9, -76.3, MILD, 5), ("Columbia", 34.0, -81.0, MILD, 90), ("Charleston", 32.8, -79.9, WARM, 5),
    ("Savannah", 32.1, -81.1, WARM, 15), ("New Orleans", 30.0, -90.1, WARM, 0), ("Mobile", 30.7, -88.0, WARM, 5),
    ("Tallahassee", 30.4, -84.3, WARM, 60), ("Jacksonville", 30.3, -81.7, WARM, 5),
    ("Orlando", 28.5, -81.4, WARM, 30), ("Tampa", 27.9, -82.5, WARM, 10),
    ("Fort Myers", 26.6, -81.9, TROPICAL, 5), ("West Palm Beach", 26.7, -80.1, TROPICAL, 5),
    ("Miami", 25.8, -80.2, TROPICAL, 5), ("Key West", 24.6, -81.8, TROPICAL, 0),
    # East
    ("Richmond", 37.5, -77.4, CONTINENTAL, 50), ("Roanoke", 37.3, -79.9, CONTINENTAL, 290),
    ("Washington", 38.9, -77.0, CONTINENTAL, 20), ("Baltimore", 39.3, -76.6, CONTINENTAL, 10),
    ("Charleston WV", 38.3, -81.6, CONTINENTAL, 180), ("Pittsburgh", 40.4, -80.0, CONTINENTAL, 300),
    ("Philadelphia", 40.0, -75.2, CONTINENTAL, 10), ("New York", 40.7, -74.0, CONTINENTAL, 10),
    ("Albany", 42.7, -73.8, CONTINENTAL, 50), ("Syracuse", 43.0, -76.1, CONTINENTAL, 120),
    ("Buffalo", 42.9, -78.9, CONTINENTAL, 180), ("Hartford", 41.8, -72.7, CONTINENTAL, 20),
    ("Boston", 42.4, -71.1, CONTINENTAL, 10), ("Burlington", 44.5, -73.2, CONTINENTAL, 60),
    ("Concord", 43.2, -71.5, COOL, 90), ("Portland ME", 43.7, -70.3, CONTINENTAL, 20),
    ("Bangor ME", 44.8, -68.8, COOL, 40), ("Caribou", 46.9, -68.0, NORDIC, 190),
    # Canada, Alaska, Hawaii
    ("Windsor", 42.3, -83.0, CONTINENTAL, 190), ("Toronto", 43.7, -79.4, CONTINENTAL, 80),
    ("Ottawa", 45.4, -75.7, CONTINENTAL, 70), ("Montreal", 45.5, -73.6, CONTINENTAL, 40),
    ("Quebec", 46.8, -71.2, COOL, 60), ("Saguenay", 48.4, -71.1, NORDIC, 100),
    ("Sudbury", 46.5, -81.0, NORDIC, 350), ("Thunder Bay", 48.4, -89.2, NORDIC, 200),
    ("Fredericton", 46.0, -66.6, COOL, 20), ("Halifax", 44.6, -63.6, COOL, 50),
    ("Charlottetown", 46.2, -63.1, COOL, 20), ("St. John's", 47.6, -52.7, NORDIC, 50),
    ("Winnipeg", 49.9, -97.1, NORDIC, 240), ("Regina", 50.4, -104.6, NORDIC, 580),
    ("Saskatoon", 52.1, -106.7, NORDIC, 480), ("Calgary", 51.0, -114.1, NORDIC, 1050),
    ("Edmonton", 53.5, -113.5, NORDIC, 670), ("Kamloops", 50.7, -120.3, CONTINENTAL, 350),
    ("Prince George", 53.9, -122.7, NORDIC, 580), ("Whitehorse", 60.7, -135.1, NORDIC, 700),
    ("Yellowknife", 62.5, -114.4, NORDIC, 200), ("Juneau", 58.3, -134.4, NORDIC, 10),
    ("Anchorage", 61.2, -149.9, NORDIC, 30), ("Fairbanks", 64.8, -147.7, NORDIC, 135),
    ("Honolulu", 21.3, -157.9, TROPICAL, 5), ("Hilo", 19.7, -155.1, TROPICAL, 10),
    ("San Juan", 18.5, -66.1, TROPICAL, 5),
)
# In Jordan the frost-free valley and the cool highlands are a short drive apart, so height counts too.
# Heights and winter temperatures: climatestotravel.com; which zone fits is an estimate.
JORDANIAN_PLACES: Final[tuple[tuple[str, float, float, str, int], ...]] = (
    # The Jordan Valley, the Dead Sea and Aqaba: hardly any frost, vegetables grow in winter
    ("North Shuna", 32.6, 35.6, WARM, -200), ("Deir Alla", 32.2, 35.6, WARM, -220),
    ("Sweimeh", 31.8, 35.6, WARM, -390), ("Ghor es-Safi", 31.0, 35.5, WARM, -350),
    ("Aqaba", 29.5, 35.0, WARM, 50),
    # The highlands and the northern desert: cool winters with some frost
    ("Irbid", 32.6, 35.9, MILD, 620), ("Ajloun", 32.3, 35.8, MILD, 800), ("Jerash", 32.3, 35.9, MILD, 600),
    ("Amman", 32.0, 35.9, MILD, 800), ("Madaba", 31.7, 35.8, MILD, 780), ("Karak", 31.2, 35.7, MILD, 930),
    ("Petra", 30.3, 35.5, MILD, 900), ("Mafraq", 32.3, 36.2, MILD, 690), ("Azraq", 31.8, 36.8, MILD, 520),
    # The high south and the eastern desert: winter nights around freezing and a later spring
    ("Tafilah", 30.8, 35.6, CONTINENTAL, 1050), ("Shoubak", 30.5, 35.6, CONTINENTAL, 1350),
    ("Ma'an", 30.2, 35.7, CONTINENTAL, 1100), ("Ruwaished", 32.5, 38.2, CONTINENTAL, 700),
)
MAX_DISTANCE_JORDAN_KM: Final = 150
# So many metres higher or lower count as one kilometre away.
METRES_PER_KM: Final = 10
# Farther than this from every place in the list, nothing is known: use the calendars as they are.
MAX_DISTANCE_KM: Final = 500
MAX_DISTANCE_AMERICA_KM: Final = 800
# A garden this much higher than the nearest American place gets the zone after it.
CLIMB_M: Final = 600
HIGHER: Final[dict[str, str]] = {
    TROPICAL: WARM, WARM: MILD, MILD: CONTINENTAL, TEMPERATE: COOL, CONTINENTAL: COOL, COOL: NORDIC, NORDIC: NORDIC,
}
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
    if latitude < 0:
        return _southern_zone(latitude, longitude, elevation)
    if longitude < -45:
        return _american_zone(latitude, longitude, elevation)
    if (zone := _jordanian_zone(latitude, longitude, elevation)) is not None:
        return zone
    distance, zone = min(
        (_distance_km(latitude, longitude, lat, lon), zone) for _name, lat, lon, zone in PLACES
    )
    if distance > MAX_DISTANCE_KM:
        return TEMPERATE
    height = elevation or 0
    if zone in (MILD, WARM):
        return COOL if height >= MOUNTAIN_M else TEMPERATE if height >= HIGH_GROUND_M else zone
    if longitude < 2 and 49.8 < latitude < 61:  # the British Isles
        return COOL if height >= HIGH_GROUND_ISLES_M else zone
    if height < HIGH_GROUND_M:
        return zone
    return NORDIC if zone in (COOL, NORDIC) else COOL


def _american_zone(latitude: float, longitude: float, elevation: float | None) -> str:
    """Return the climate zone of a place in North America."""
    distance, zone, height = min(
        (_distance_km(latitude, longitude, lat, lon), zone, height)
        for _name, lat, lon, zone, height in AMERICAN_PLACES
    )
    if distance > MAX_DISTANCE_AMERICA_KM:
        return TEMPERATE
    return HIGHER[zone] if elevation is not None and elevation >= height + CLIMB_M else zone


def _jordanian_zone(latitude: float, longitude: float, elevation: float | None) -> str | None:
    """Return the climate zone of a place in or near Jordan, or None elsewhere."""
    places = [
        (_distance_km(latitude, longitude, lat, lon), zone, height)
        for _name, lat, lon, zone, height in JORDANIAN_PLACES
    ]
    if min(places)[0] > MAX_DISTANCE_JORDAN_KM:
        return None
    # A height of exactly 0 usually means that nobody filled it in.
    return min(
        (distance + (abs(elevation - height) / METRES_PER_KM if elevation else 0), zone)
        for distance, zone, height in places
    )[1]


def _southern_zone(latitude: float, longitude: float, elevation: float | None) -> str:
    """Return the climate zone of a place in the southern hemisphere."""
    distance, zone, height = min(
        (_distance_km(latitude, longitude, lat, lon), zone, height)
        for _name, lat, lon, zone, height in SOUTHERN_PLACES
    )
    if distance > MAX_DISTANCE_SOUTH_KM:
        # Not Australia or South Africa: at least the seasons are right.
        zone, height = TROPICAL if latitude > -20 else SUBTROPICAL if latitude > -30 else TEMPERATE, 0
    if elevation is not None and elevation >= height + CLIMB_M:
        zone = HIGHER_SOUTH[zone]
    return f"{zone}{SOUTH}"


EUROPE: Final = "europe"
NORTH_AMERICA: Final = "north_america"
ASIA: Final = "asia"
AFRICA: Final = "africa"
OCEANIA: Final = "oceania"
_SOUTHERN: Final = tuple(f"{zone}{SOUTH}" for zone in (COOL, TEMPERATE, MILD, WARM, SUBTROPICAL))
# The regions to choose from, per continent. The same calendar can be used on more than one continent.
CONTINENTS: Final[dict[str, tuple[str, ...]]] = {
    EUROPE: (TEMPERATE, CONTINENTAL, COOL, NORDIC, MILD, WARM),
    NORTH_AMERICA: (TEMPERATE, CONTINENTAL, COOL, NORDIC, MILD, WARM, TROPICAL),
    ASIA: (CONTINENTAL, MILD, WARM),
    AFRICA: _SOUTHERN,
    OCEANIA: (*_SOUTHERN, f"{TROPICAL}{SOUTH}", TROPICAL),
}
# "europe_temperate": (Europe, temperate); this is what the settings keep.
REGIONS: Final[dict[str, tuple[str, str]]] = {
    f"{continent}_{zone}": (continent, zone) for continent, zones in CONTINENTS.items() for zone in zones
}


def continent_of(latitude: float, longitude: float) -> str | None:
    """Return the continent of a place, roughly; None for South America, which has no regions of its own."""
    if longitude < -45 and latitude >= 0:
        return OCEANIA if longitude < -150 and latitude < 30 else NORTH_AMERICA
    if latitude < 0:
        return None if -130 < longitude < -20 else AFRICA if -20 <= longitude < 60 else OCEANIA
    if longitude > 60 or (longitude > 34.2 and latitude < 34) or (longitude > 35 and latitude < 41.2):
        return ASIA
    if longitude > 29.1 and 36 < latitude < 41:  # Turkey
        return ASIA
    # Up to the Mediterranean; Madeira and the Canary Islands count as Europe.
    if longitude > -13 and latitude < (35.9 if longitude < -2 else 37.4 if longitude < 11.4 else 33.5):
        return AFRICA
    return EUROPE


def regions_near(latitude: float, longitude: float) -> list[str]:
    """Return all regions, those of the garden's own continent first."""
    own = continent_of(latitude, longitude)
    return sorted(REGIONS, key=lambda region: REGIONS[region][0] != own)


def region_name_key(zone: str, latitude: float, longitude: float) -> str:
    """Return the region for a climate zone at this place, or the zone itself when there is none."""
    region = f"{continent_of(latitude, longitude)}_{zone}"
    return region if region in REGIONS else zone


def chosen_region(chosen: str, latitude: float, longitude: float) -> str:
    """Return the choice to show. Before the regions were split per continent, only the zone was kept."""
    if chosen in REGIONS:
        return chosen
    if chosen not in ZONES:
        return AUTO
    if (region := region_name_key(chosen, latitude, longitude)) in REGIONS:
        return region
    return next(region for region, (_continent, zone) in REGIONS.items() if zone == chosen)


def garden_zone(hass: HomeAssistant, entry: ConfigEntry) -> str:
    """Return the climate zone of the garden: the user's choice, or else from its location."""
    chosen = entry.options.get(CONF_CLIMATE, entry.data.get(CONF_CLIMATE, AUTO))
    if chosen in REGIONS:
        return REGIONS[chosen][1]
    if chosen in ZONES:
        return chosen
    # A town that was looked up by name comes with its height.
    if (elevation := entry.options.get(CONF_ELEVATION)) is not None:
        return zone_for(*garden_location(hass, entry), elevation)
    return detect_zone(hass, *garden_location(hass, entry))


def garden_location(hass: HomeAssistant, entry: ConfigEntry) -> tuple[float, float]:
    """Return where the garden is: the place the user chose, or else the home of Home Assistant."""
    for source in (entry.options, entry.data):
        latitude, longitude = source.get(CONF_LATITUDE), source.get(CONF_LONGITUDE)
        if latitude is not None and longitude is not None:
            return latitude, longitude
    return hass.config.latitude, hass.config.longitude


def is_near_home(hass: HomeAssistant, latitude: float, longitude: float) -> bool:
    """Return whether a place is close to the home of Home Assistant."""
    return _distance_km(latitude, longitude, hass.config.latitude, hass.config.longitude) <= NEAR_HOME_KM


def detect_zone(hass: HomeAssistant, latitude: float | None, longitude: float | None) -> str:
    """Return the climate zone of a location."""
    home = hass.config
    if latitude is None or longitude is None:
        latitude, longitude = home.latitude, home.longitude
    # Home Assistant only knows the height of the house.
    return zone_for(latitude, longitude, home.elevation if is_near_home(hass, latitude, longitude) else None)


# How the AI is told where the garden is.
DESCRIPTIONS: Final[dict[str, str]] = {
    TEMPERATE: "the maritime lowlands of north-west Europe, with the last frost around mid-May",
    CONTINENTAL: "Central Europe, the north-east and Midwest of North America or the high south of Jordan, with cold winters, warm summers and the last frost around mid-May",
    COOL: "a cool part of Europe (the north or high ground), with the last frost around early June and a short season",
    NORDIC: "the far north (northern Scandinavia, the Canadian prairies, Alaska), with frozen ground in winter,"
    " the last frost around early June, the first frost in September and a very short season",
    MILD: "a mild climate (the Mediterranean, the highlands of Jordan or the inland south-east of the USA), with hot summers"
    " and the last frost before mid-April",
    WARM: "a warm climate with hardly any frost and very hot summers (the far south of Europe, the Jordan Valley,"
    " the Gulf coast, Florida, southern California), where cool-season vegetables are grown in winter",
    TROPICAL: "a frost-free tropical climate (south Florida, Hawaii), where vegetables are grown from September to April",
    f"{COOL}{SOUTH}": "a high, cold part of Australia or southern Africa (the Snowy Mountains, the Roggeveld, Lesotho),"
    " with the last frost around early December and a short season",
    f"{TEMPERATE}{SOUTH}": "a cool temperate part of Australia or South Africa (Tasmania, Canberra, the eastern Free State),"
    " with frosty winters and the last frost around early November",
    f"{MILD}{SOUTH}": "a mild part of Australia or South Africa (Melbourne and inland Victoria, the Highveld),"
    " with light winter frost until September or early October",
    f"{WARM}{SOUTH}": "a warm part of Australia or South Africa with hardly any frost (Sydney, Adelaide, Perth, Cape Town),"
    " where cool-season vegetables are grown in winter",
    f"{SUBTROPICAL}{SOUTH}": "a subtropical part of Australia or South Africa (Brisbane, Durban, the Lowveld), with hot, humid"
    " summers and mild winters without frost, where most vegetables are grown from March to November",
    f"{TROPICAL}{SOUTH}": "the tropical north of Australia (Darwin, Cairns), without frost,"
    " where vegetables are grown in the dry season from March to October",
}
for _zone in DESCRIPTIONS:
    if is_southern(_zone):
        DESCRIPTIONS[_zone] += ". This is the southern hemisphere: summer is from December to February"


# ---------- the season in general ----------

SOW_SEASON: Final[dict[str, tuple[int, ...]]] = {
    COOL: (4, 5, 6, 7, 8),
    NORDIC: (5, 6, 7, 8),
    MILD: (2, *SOW_SEASON_MONTHS, 10),
    WARM: (1, 2, 3, 4, 5, 8, 9, 10, 11, 12),
    SUBTROPICAL: (1, 2, 3, 4, 8, 9, 10, 11, 12),
    TROPICAL: (1, 2, 3, 8, 9, 10, 11, 12),
}
FROST_SEASON: Final[dict[str, tuple[int, ...]]] = {
    NORDIC: (5, 6, 7, 8, 9),
    MILD: (3, *FROST_SEASON_MONTHS),
    WARM: (1, 2, 3, 11, 12),
    SUBTROPICAL: (1, 2, 12),
    TROPICAL: (1, 2, 12),
}
ALL_YEAR: Final = tuple(range(1, 13))
WATER_SEASON: Final[dict[str, tuple[int, ...]]] = {
    NORDIC: (5, 6, 7, 8, 9),
    MILD: (3, *WATER_SEASON_MONTHS, 11),
    WARM: ALL_YEAR,
    SUBTROPICAL: ALL_YEAR,
    TROPICAL: ALL_YEAR,
    # The Highveld is dry in winter, and the soil does not freeze.
    f"{MILD}{SOUTH}": ALL_YEAR,
}
FEED_SEASON: Final[dict[str, tuple[int, ...]]] = {
    NORDIC: (5, 6, 7, 8),
    MILD: (3, *FERTILIZE_MONTHS, 10),
    WARM: ALL_YEAR,
    SUBTROPICAL: ALL_YEAR,
    TROPICAL: ALL_YEAR,
}


# Where winter is the growing season, a garden year runs from August up to and including July.
# In the south all of this is half a year later: from July or, with a winter season, from February.
SEASON_START: Final[dict[str, int]] = {WARM: 8, SUBTROPICAL: 8, TROPICAL: 8}
# The two months in which someone is asked to look back on the season.
REVIEW_MONTHS: Final[dict[str, tuple[int, int]]] = {
    MILD: (11, 12), WARM: (6, 7), SUBTROPICAL: (6, 7), TROPICAL: (5, 6),
}


def season_start(zone: str) -> int:
    """Return the month in which the garden year begins."""
    return turn_month(SEASON_START.get(base_zone(zone), 1), zone)


def season_year(day: date, start: int) -> int:
    """Return the year in which the garden year of this day began."""
    return day.year - (day.month < start)


def season_month(month: int, start: int) -> int:
    """Return the place of a month in the garden year, 1 for the first one."""
    return (month - start) % 12 + 1


def review_months(zone: str) -> tuple[int, int]:
    """Return the months in which the season is over and can be looked back on."""
    first, second = REVIEW_MONTHS.get(base_zone(zone), (REVIEW_MONTH, REVIEW_MONTH + 1))
    return turn_month(first, zone), turn_month(second, zone)


def _season(table: Mapping[str, tuple[int, ...]], zone: str, default: tuple[int, ...]) -> tuple[int, ...]:
    """Return the months of a season; the tables are for the north unless they name a southern zone."""
    if is_southern(zone) and zone in table:
        return table[zone]
    return turn_months(table.get(base_zone(zone), default), zone)


def sow_season(zone: str) -> tuple[int, ...]:
    """Return the months in which advice on sowing outside makes sense."""
    return _season(SOW_SEASON, zone, SOW_SEASON_MONTHS)


def frost_season(zone: str) -> tuple[int, ...]:
    """Return the months in which a general frost warning is useful."""
    return _season(FROST_SEASON, zone, FROST_SEASON_MONTHS)


def water_season(zone: str) -> tuple[int, ...]:
    """Return the months in which open ground may need water."""
    return _season(WATER_SEASON, zone, WATER_SEASON_MONTHS)


def feed_season(zone: str) -> tuple[int, ...]:
    """Return the months in which plants are fed."""
    return _season(FEED_SEASON, zone, FERTILIZE_MONTHS)


def pest_months(months: Iterable[int], zone: str) -> list[int]:
    """Return the months in which a pest or disease is about."""
    if is_southern(zone):
        return list(turn_months(pest_months(months, base_zone(zone)), zone))
    own = set(months)
    if zone == TROPICAL:
        return list(ALL_YEAR)
    if zone in (WARM, SUBTROPICAL):  # spring starts two months earlier and autumn lasts two months longer
        return sorted({(m + shift - 1) % 12 + 1 for m in own for shift in (-2, 0, 2)} | own)
    if zone == NORDIC:
        return sorted({m for m in own if 5 <= m <= 9} or own)
    return sorted(own)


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


def _nordic(action: str, months: set[int], tender: bool) -> set[int]:
    """A short summer: nothing goes outside before May, and the ground is frozen from November."""
    result = _cool(action, months, tender)
    if action == ACTION_SOW_INDOORS:
        return result
    if action == ACTION_HARVEST:
        # Harvests around the new year are of trees that stand inside then.
        if tender and max(months) - min(months) > 9:
            return set(months)
        last = 9 if tender else 10
        return {m for m in result if 5 <= m <= last} or {last if max(result) >= 9 else 5}
    spring = {m for m in result if m <= 6}
    kept = {m for m in result if (5 <= m <= 8 if action == ACTION_SOW_OUTDOORS else 5 <= m <= 10)}
    if spring and not tender and 4 in months | result:
        kept.add(5)
    return kept or {5 if spring else 9 if action == ACTION_PLANT_OUT else 8}


@cache
def load_calendars() -> dict[str, Any]:
    """Return the calendars for zones where rules are not enough. Read once: blocking the first time."""
    with CALENDARS_FILE.open(encoding="utf-8") as file:
        data: dict[str, Any] = json.load(file)
    return data


def _warm(action: str, months: set[int], tender: bool) -> set[int]:
    """Plants without a calendar of their own: heat lovers start two months earlier, the rest as around the Mediterranean."""
    if not tender:
        return _mild(action, months, tender)
    result = set(months)
    for start, end in month_runs(months):
        run = {m for m in months if start <= m <= end}
        if action == ACTION_HARVEST:
            if 6 <= start <= 9:
                result.add(start - 1)
            if 9 <= end <= 10:
                result.add(end + 1)
        elif 1 <= start <= 6:
            earliest = 1 if action == ACTION_SOW_INDOORS else 3
            result = (result - run) | {max(earliest, m - 2) for m in run}
    return result


def zone_months(
    months: Mapping[str, Iterable[int]], min_temp_c: float | None, zone: str, crop_id: str | None = None
) -> dict[str, tuple[int, ...]]:
    """Return the calendar of a crop in a climate zone. Actions that are not given stay out."""
    if is_southern(zone) and zone in ZONES:
        north = zone_months(months, min_temp_c, base_zone(zone), crop_id)
        extra = load_calendars()["extra"].get(zone, {}).get(crop_id, {})
        return {
            action: turn_months({*own, *extra.get(action, ())} if own else own, zone) for action, own in north.items()
        }
    given = {action: {int(m) for m in months[action] or ()} for action in ACTIONS if action in months}
    if zone == TEMPERATE or zone not in (*ZONES, SUBTROPICAL):
        return {action: tuple(months[action] or ()) for action in given}
    lowest = 5.0 if min_temp_c is None else float(min_temp_c)
    tender = lowest >= 0
    calendars = load_calendars() if zone in (NORDIC, MILD, *TURNED_AROUND) else {}
    group = calendars.get("zones", {}).get(zone, {}).get(calendars.get("groups", {}).get(crop_id), {})
    extra = calendars.get("extra", {}).get(zone, {}).get(crop_id, {})
    result = {}
    for action, own in given.items():
        if len(own) in (0, 12):
            changed = own
        elif action in group:
            changed = set(group[action])
        elif zone == COOL:
            changed = _cool(action, own, tender)
        elif zone == MILD:
            changed = _mild(action, own, tender) | set(extra.get(action, ()))
        elif zone == NORDIC:
            changed = _nordic(action, own, tender)
        elif zone in TURNED_AROUND:
            changed = _warm(action, own, tender)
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
    WARM: {
        "nl": (r"\b(?:pas )?na half mei\b", "vanaf half maart"),
        "en": (r"\b(?:only )?after mid-May\b", "from mid-March"),
        "fr": (r"\baprès la mi-mai\b", "à partir de la mi-mars"),
        "de": (r"\b(?:erst )?nach Mitte Mai\b", "ab Mitte März"),
    },
    TROPICAL: {
        "nl": (r"\b(?:pas )?na half mei\b", "in de plantmaanden"),
        "en": (r"\b(?:only )?after mid-May\b", "in the planting months"),
        "fr": (r"\baprès la mi-mai\b", "pendant les mois de plantation"),
        "de": (r"\b(?:erst )?nach Mitte Mai\b", "in den Pflanzmonaten"),
    },
    MILD: {
        "nl": (r"\b(?:pas )?na half mei\b", "vanaf half april"),
        "en": (r"\b(?:only )?after mid-May\b", "from mid-April"),
        "fr": (r"\baprès la mi-mai\b", "à partir de la mi-avril"),
        "de": (r"\b(?:erst )?nach Mitte Mai\b", "ab Mitte April"),
    },
}


FROST_DATES[NORDIC] = FROST_DATES[COOL]
FROST_DATES[SUBTROPICAL] = FROST_DATES[TROPICAL]

# Months and seasons in the growing tips. Where the seasons are turned around, such a sentence is wrong.
SEASON_WORDS: Final[dict[str, str]] = {
    "nl": r"januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december"
    r"|\w*winter\w*|voorjaar|lente|\w*zomer\w*|najaar|herfst|langste dag",
    "en": r"January|February|March|April|May|June|July|August|September|October|November|December"
    r"|winters?|overwinters?|spring|summers?|autumn|fall|longest day",
    "fr": r"janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre"
    r"|hivers?|hivernal\w*|hiverne\w*|printemps|étés?|automne|jour le plus long|solstice",
    "de": r"Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember"
    r"|\w*[Ww]inter\w*|Frühjahr|Frühling|\w*[Ss]ommer\w*|Herbst|längsten Tag",
}

# Plants that need real cold in winter, and plants for which the summer in the far north is short.
SEASONAL_TIPS: Final = ("thinning", "water", "fertilizer", "care", "expert")
NEEDS_COLD: Final = frozenset(
    "rhubarb wild_garlic redcurrant blackcurrant jostaberry gooseberry cloudberry arctic_bramble lingonberry "
    "bilberry cranberry honeyberry saskatoon aronia apple pear plum sweet_cherry sour_cherry nanking_cherry "
    "apricot hazelnut raspberry black_raspberry lilac grape_hyacinth cherry_blossom apple_blossom".split()
)
NEEDS_SOME_COLD: Final = NEEDS_COLD | frozenset(
    "garlic elephant_garlic asparagus peach almond walnut sweet_chestnut quince lavender strawberry_tree".split()
)
NEEDS_LONG_SUMMER: Final = frozenset(
    "tomato cucumber gherkin bell_pepper chili_pepper eggplant melon watermelon sweet_corn popcorn sweet_potato "
    "okra ground_cherry tomatillo habanero aji tabasco_pepper rocoto lemongrass butternut".split()
)
NOTES: Final[dict[str, dict[str, str]]] = {
    "cold": {
        "nl": "Deze plant heeft een koude winter nodig en doet het in dit warme klimaat meestal slecht.",
        "en": "This plant needs a cold winter and usually does poorly in this warm climate.",
        "fr": "Cette plante a besoin d'un hiver froid et réussit rarement sous ce climat chaud.",
        "de": "Diese Pflanze braucht einen kalten Winter und gedeiht in diesem warmen Klima meist schlecht.",
    },
    "short": {
        "nl": "De zomer is hier kort: kies een vroeg ras en gebruik een kas of de warmste plek van de tuin.",
        "en": "Summer is short here: choose an early variety and use a greenhouse or the warmest spot in the garden.",
        "fr": "L'été est court ici : choisissez une variété précoce et utilisez une serre ou l'endroit le plus chaud du jardin.",
        "de": "Der Sommer ist hier kurz: Wähle eine frühe Sorte und nutze ein Gewächshaus oder den wärmsten Platz im Garten.",
    },
}


def _note(crop_id: str | None, zone: str) -> dict[str, str]:
    """Return a warning for a plant that is hard to grow in a climate zone."""
    if zone == NORDIC and crop_id in NEEDS_LONG_SUMMER:
        return NOTES["short"]
    if crop_id in {WARM: NEEDS_COLD, SUBTROPICAL: NEEDS_COLD, TROPICAL: NEEDS_SOME_COLD}.get(zone, ()):
        return NOTES["cold"]
    return {}


def _without_seasons(value: str, language: str) -> str:
    """Leave out sentences about a month or season, unless nothing would be left."""
    if not (words := SEASON_WORDS.get(language)):
        return value
    frost = FROST_DATES[COOL][language][0]
    kept = [
        sentence
        for sentence in re.split(r"(?<=[.!?])\s+", value)
        if not re.search(rf"\b(?:{words})\b", re.sub(frost, "", sentence))
    ]
    return " ".join(kept) or value


def adapt_tips(tips: dict[str, dict[str, str]], zone: str, crop_id: str | None = None) -> dict[str, dict[str, str]]:
    """Return growing tips with the frost dates of a climate zone."""
    if is_southern(zone):
        # Dishes and flavour have nothing to do with the garden: "May wine", "Easter cake".
        return {
            key: texts if key in ("dishes", "flavour") else {lang: turn_text(text, lang) for lang, text in texts.items()}
            for key, texts in adapt_tips(tips, base_zone(zone), crop_id).items()
        }
    if not (dates := FROST_DATES.get(zone)):
        return tips
    result = {}
    for key, texts in tips.items():
        result[key] = own = dict(texts)
        for language, value in texts.items():
            # Dishes and flavour stay the same: "raw in winter salads".
            if zone in TURNED_AROUND and key in SEASONAL_TIPS:
                value = _without_seasons(value, language)
            own[language] = re.sub(*dates[language], value) if language in dates else value
    if "care" in result and (note := _note(crop_id, zone)):
        care = result["care"]
        result["care"] = {language: f"{note.get(language, note['en'])} {value}" for language, value in care.items()}
    return result


def _outdoors(crop: Crop) -> bool:
    return bool(crop.sow_outdoors or crop.plant_out)


def _fixed(crop: Crop, zone: str) -> bool:
    """Return whether the calendar of a crop is the same as in the lowlands."""
    if zone == TEMPERATE or not _outdoors(crop):  # sprouts grow indoors
        return True
    return zone in (CONTINENTAL, NORDIC) and crop.id in FORCED_INDOORS


def adapt_crop(crop: Crop, zone: str) -> Crop:
    """Return a crop with the calendar for a climate zone."""
    if _fixed(crop, zone):
        return crop
    return replace(crop, **zone_months({a: crop.months(a) for a in ACTIONS}, crop.min_temp_c, zone, crop.id))


def adapt_variety(variety: Variety, crop: Crop, zone: str) -> Variety:
    """Return a variety with its own months, if any, for a climate zone."""
    if _fixed(crop, zone):
        return variety
    lowest: Any = variety.details.get("min_temp_c", crop.min_temp_c)
    own = {action: list(m) for action, m in zone_months(variety.details, lowest, zone, crop.id).items()}
    return replace(variety, details={**variety.details, **own}) if own else variety
