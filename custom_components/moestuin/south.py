"""The southern hemisphere: Australia and South Africa.

The seasons are half a year apart from those in the north, so a southern zone is a northern
one with every month moved by six: "warm_south" is "warm" with its spring in September. All
rules in climate.py are written for the north; this module turns months and texts around.

Sources for the zones and months, compared with the turned calendars:
- Australia: the sowing chart of The Seed Collection (cool temperate, temperate, subtropical,
  tropical and arid), Green Adelaide's "what to plant when", and the local rules to plant out
  tomatoes after the Royal Hobart Show (late October) and Melbourne Cup day (Canberra, early November).
- South Africa: Gardenate's list per month for the summer rainfall area, Go! Platteland
  for the winter rainfall area, and the number of frost days per region on southafrica.co.za.
Which zone a place is in, is an estimate from the usual last frost and the heat of summer.
"""

from __future__ import annotations

from collections.abc import Iterable
import re
from typing import Final

from .const import CONTINENTAL, COOL, INLAND, MILD, OCEANIC, PLAINS, SOUTH, SUBTROPICAL, TEMPERATE, TROPICAL, WARM

# Name, latitude, longitude, zone as if it were in the north, height in metres.
SOUTHERN_PLACES: Final[tuple[tuple[str, float, float, str, int], ...]] = (
    # Tasmania, Victoria
    ("Hobart", -42.9, 147.3, TEMPERATE, 50), ("Launceston", -41.4, 147.1, TEMPERATE, 20),
    ("Burnie", -41.1, 145.9, TEMPERATE, 20), ("Liawenee", -41.9, 146.7, COOL, 1050),
    ("Melbourne", -37.8, 145.0, MILD, 30), ("Geelong", -38.1, 144.4, MILD, 20),
    ("Ballarat", -37.6, 143.9, TEMPERATE, 435), ("Bendigo", -36.8, 144.3, INLAND, 225),
    ("Traralgon", -38.2, 146.5, MILD, 50), ("Warrnambool", -38.4, 142.5, MILD, 20),
    ("Horsham", -36.7, 142.2, INLAND, 130), ("Mildura", -34.2, 142.1, INLAND, 50),
    ("Shepparton", -36.4, 145.4, INLAND, 115),
    # New South Wales, Canberra
    ("Albury", -36.1, 146.9, INLAND, 165), ("Wagga Wagga", -35.1, 147.4, INLAND, 180),
    ("Griffith", -34.3, 146.0, INLAND, 130), ("Broken Hill", -31.9, 141.5, INLAND, 300),
    ("Dubbo", -32.2, 148.6, MILD, 275), ("Tamworth", -31.1, 150.9, MILD, 400),
    ("Canberra", -35.3, 149.1, TEMPERATE, 580), ("Cooma", -36.2, 149.1, COOL, 800),
    ("Jindabyne", -36.4, 148.6, COOL, 930), ("Goulburn", -34.7, 149.7, TEMPERATE, 640),
    ("Bathurst", -33.4, 149.6, TEMPERATE, 670), ("Orange", -33.3, 149.1, TEMPERATE, 860),
    ("Katoomba", -33.7, 150.3, TEMPERATE, 1000), ("Armidale", -30.5, 151.7, TEMPERATE, 980),
    ("Sydney", -33.9, 151.2, WARM, 30), ("Penrith", -33.7, 150.7, MILD, 30),
    ("Newcastle", -32.9, 151.7, WARM, 10), ("Wollongong", -34.4, 150.9, WARM, 10),
    ("Nowra", -34.9, 150.6, WARM, 10), ("Bega", -36.7, 149.8, MILD, 20),
    ("Port Macquarie", -31.4, 152.9, WARM, 10), ("Coffs Harbour", -30.3, 153.1, SUBTROPICAL, 10),
    ("Lismore", -28.8, 153.3, SUBTROPICAL, 10),
    # Queensland, Northern Territory
    ("Brisbane", -27.5, 153.0, SUBTROPICAL, 20), ("Gold Coast", -28.0, 153.4, SUBTROPICAL, 10),
    ("Sunshine Coast", -26.7, 153.1, SUBTROPICAL, 10), ("Toowoomba", -27.6, 151.9, WARM, 690),
    ("Warwick", -28.2, 152.0, MILD, 450), ("Stanthorpe", -28.7, 151.9, TEMPERATE, 810),
    ("Roma", -26.6, 148.8, WARM, 300), ("Charleville", -26.4, 146.2, WARM, 300),
    ("Longreach", -23.4, 144.2, WARM, 190), ("Bundaberg", -24.9, 152.3, SUBTROPICAL, 10),
    ("Rockhampton", -23.4, 150.5, SUBTROPICAL, 10), ("Mackay", -21.1, 149.2, SUBTROPICAL, 10),
    ("Townsville", -19.3, 146.8, TROPICAL, 10), ("Cairns", -16.9, 145.8, TROPICAL, 10),
    ("Atherton", -17.3, 145.5, SUBTROPICAL, 750), ("Mount Isa", -20.7, 139.5, TROPICAL, 350),
    ("Darwin", -12.5, 130.8, TROPICAL, 30), ("Katherine", -14.5, 132.3, TROPICAL, 100),
    ("Tennant Creek", -19.6, 134.2, TROPICAL, 375), ("Alice Springs", -23.7, 133.9, WARM, 545),
    # South Australia, Western Australia
    ("Adelaide", -34.9, 138.6, WARM, 50), ("Mount Barker", -35.1, 138.9, MILD, 360),
    ("Victor Harbor", -35.5, 138.6, WARM, 10), ("Murray Bridge", -35.1, 139.3, INLAND, 20),
    ("Mount Gambier", -37.8, 140.8, MILD, 60), ("Clare", -33.8, 138.6, INLAND, 400),
    ("Port Augusta", -32.5, 137.8, WARM, 10), ("Port Lincoln", -34.7, 135.9, WARM, 10),
    ("Ceduna", -32.1, 133.7, WARM, 20), ("Coober Pedy", -29.0, 134.8, WARM, 215),
    ("Perth", -31.9, 115.9, WARM, 20), ("Bunbury", -33.3, 115.6, WARM, 5), ("Northam", -31.7, 116.7, INLAND, 170),
    ("Katanning", -33.7, 117.6, MILD, 310), ("Albany", -35.0, 117.9, MILD, 10),
    ("Esperance", -33.9, 121.9, WARM, 10), ("Kalgoorlie", -30.7, 121.5, WARM, 370),
    ("Geraldton", -28.8, 114.6, WARM, 10), ("Carnarvon", -24.9, 113.7, SUBTROPICAL, 5),
    ("Port Hedland", -20.3, 118.6, TROPICAL, 5), ("Broome", -18.0, 122.2, TROPICAL, 10),
    ("Kununurra", -15.8, 128.7, TROPICAL, 45),
    # Western and Northern Cape
    ("Cape Town", -33.9, 18.4, WARM, 20), ("Stellenbosch", -33.9, 18.9, WARM, 130),
    ("Hermanus", -34.4, 19.2, WARM, 20), ("Worcester", -33.6, 19.4, INLAND, 220), ("Ceres", -33.4, 19.3, MILD, 450),
    ("Vredendal", -31.7, 18.5, WARM, 40), ("Mossel Bay", -34.2, 22.1, WARM, 60), ("George", -34.0, 22.5, WARM, 200),
    ("Oudtshoorn", -33.6, 22.2, MILD, 300), ("Beaufort West", -32.3, 22.6, MILD, 900),
    ("Sutherland", -32.4, 20.7, COOL, 1450), ("Springbok", -29.7, 17.9, WARM, 1000),
    ("Upington", -28.4, 21.3, WARM, 840), ("Kimberley", -28.7, 24.8, MILD, 1200), ("De Aar", -30.7, 24.0, TEMPERATE, 1250),
    # Eastern Cape, KwaZulu-Natal, Eswatini
    ("Gqeberha", -34.0, 25.6, WARM, 60), ("Makhanda", -33.3, 26.5, MILD, 540), ("East London", -33.0, 27.9, WARM, 60),
    ("Graaff-Reinet", -32.2, 24.5, MILD, 750), ("Komani", -31.9, 26.9, MILD, 1080), ("Mthatha", -31.6, 28.8, MILD, 700),
    ("Durban", -29.9, 31.0, SUBTROPICAL, 20), ("Richards Bay", -28.8, 32.1, SUBTROPICAL, 20),
    ("Pietermaritzburg", -29.6, 30.4, WARM, 650), ("Ladysmith", -28.6, 29.8, MILD, 1000),
    ("Newcastle KZN", -27.8, 29.9, MILD, 1200), ("Underberg", -29.8, 29.5, TEMPERATE, 1550),
    ("Mbabane", -26.3, 31.1, MILD, 1200),
    # Free State, Lesotho, North West
    ("Bloemfontein", -29.1, 26.2, MILD, 1400), ("Welkom", -28.0, 26.7, MILD, 1340),
    ("Bethlehem", -28.2, 28.3, TEMPERATE, 1680), ("Harrismith", -28.3, 29.1, TEMPERATE, 1620),
    ("Maseru", -29.3, 27.5, TEMPERATE, 1550), ("Semonkong", -29.8, 28.0, COOL, 2200),
    ("Potchefstroom", -26.7, 27.1, MILD, 1350), ("Mahikeng", -25.8, 25.6, MILD, 1280),
    # Gauteng, Mpumalanga, Limpopo
    ("Johannesburg", -26.2, 28.0, MILD, 1750), ("Pretoria", -25.7, 28.2, MILD, 1330),
    ("Vereeniging", -26.7, 27.9, MILD, 1450), ("Rustenburg", -25.7, 27.2, MILD, 1150),
    ("Emalahleni", -25.9, 29.2, MILD, 1600), ("Ermelo", -26.5, 30.0, TEMPERATE, 1740),
    ("Dullstroom", -25.4, 30.1, COOL, 2000), ("Mbombela", -25.5, 31.0, SUBTROPICAL, 670),
    ("Phalaborwa", -23.9, 31.1, SUBTROPICAL, 430), ("Tzaneen", -23.8, 30.2, SUBTROPICAL, 700),
    ("Polokwane", -23.9, 29.5, MILD, 1300), ("Musina", -22.3, 30.0, SUBTROPICAL, 520),
)
MAX_DISTANCE_SOUTH_KM: Final = 800
HIGHER_SOUTH: Final[dict[str, str]] = {
    TROPICAL: SUBTROPICAL, SUBTROPICAL: WARM, WARM: MILD, MILD: TEMPERATE, INLAND: TEMPERATE, TEMPERATE: COOL, COOL: COOL,
}


def is_southern(zone: str) -> bool:
    """Return whether a climate zone is in the southern hemisphere."""
    return zone.endswith(SOUTH)


def base_zone(zone: str) -> str:
    """Return the northern zone whose rules a zone follows."""
    return zone.removesuffix(SOUTH)


# Climates that differ from another one in their calendar, but share its jobs and monthly tips.
_FAMILY: Final[dict[str, str]] = {OCEANIC: TEMPERATE, PLAINS: CONTINENTAL, INLAND: MILD, SUBTROPICAL: WARM}


def family(zone: str) -> str:
    """Return the northern zone whose jobs and monthly tips a zone shares."""
    base = base_zone(zone)
    return _FAMILY.get(base, base)


def turn_month(month: int, zone: str) -> int:
    """Move a month by half a year for a southern zone. Doing it twice gives the month back."""
    return (month + 5) % 12 + 1 if is_southern(zone) else month


def turn_months(months: Iterable[int], zone: str) -> tuple[int, ...]:
    """Move months by half a year for a southern zone, in the order of the calendar."""
    if not is_southern(zone):
        return tuple(months)
    return tuple(sorted(turn_month(int(month), zone) for month in months))


# ---------- months and directions in texts ----------

_MONTHS: Final[dict[str, list[str]]] = {
    "nl": "januari februari maart april mei juni juli augustus september oktober november december".split(),
    "en": "January February March April May June July August September October November December".split(),
    "fr": "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(),
    "de": "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split(),
    "it": "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split(),
    "pt": "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split(),
    "es": "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(),
    "gl": "xaneiro febreiro marzo abril maio xuño xullo agosto setembro outubro novembro decembro".split(),
}
# Polish months change with the word before them: "maj", "od maja", "w maju", "przed majem".
_POLISH_MONTHS: Final = [
    forms.split("/")
    for forms in (
        "styczeń/stycznia/styczniu/styczniem luty/lutego/lutym/lutym marzec/marca/marcu/marcem "
        "kwiecień/kwietnia/kwietniu/kwietniem maj/maja/maju/majem czerwiec/czerwca/czerwcu/czerwcem "
        "lipiec/lipca/lipcu/lipcem sierpień/sierpnia/sierpniu/sierpniem wrzesień/września/wrześniu/wrześniem "
        "październik/października/październiku/październikiem listopad/listopada/listopadzie/listopadem "
        "grudzień/grudnia/grudniu/grudniem"
    ).split()
]
_POLISH: Final = {form: (month, case) for month, forms in enumerate(_POLISH_MONTHS) for case, form in enumerate(forms)}
# "May" can also be a verb: it is a month after these words.
_MAY: Final = "|".join(
    f"(?<={before})May"
    for before in ("-", " in ", "from ", "after ", "before ", "until ", "late ", "early ", "and ", " to ", " by ", " of ")
)
_MONTH_PATTERNS: Final = {
    language: re.compile(
        rf"\b(?P<de>de |d')?(?P<month>{'|'.join(names)})\b" if language == "fr"
        else rf"\b(?P<month>{'|'.join(name for name in names if name != 'May')}{'|' + _MAY if language == 'en' else ''})\b"
    )
    for language, names in _MONTHS.items()
}
# The word before the month can change with it: "ad agosto", "we wrześniu".
_MONTH_PATTERNS["it"] = re.compile(rf"\b(?P<a>[Aa]d? )?(?P<month>{'|'.join(_MONTHS['it'])})\b")
_MONTH_PATTERNS["pl"] = re.compile(rf"\b(?P<w>[Ww]e? )?(?P<month>{'|'.join(sorted(_POLISH, key=len, reverse=True))})\b")
# The sun is in the north at noon: a warm wall faces north, and tall plants stand on the south side.
_DIRECTIONS: Final = {
    "nl": (re.compile(r"\b(zuid|noord)(?=(?:en|muur|kant|zijde|gevel)?\b)"), {"zuid": "noord", "noord": "zuid"}),
    "en": (re.compile(r"\b(south|north)(?=(?:-facing)?\b)"), {"south": "north", "north": "south"}),
    "fr": (re.compile(r"\b(sud|nord)\b"), {"sud": "nord", "nord": "sud"}),
    "de": (re.compile(r"\b(Süd|Nord)(?=(?:en|wand|seite)?\b)"), {"Süd": "Nord", "Nord": "Süd"}),
    "it": (re.compile(r"\b(sud|nord)\b"), {"sud": "nord", "nord": "sud"}),
    # "Po południu" is in the afternoon, so only "od północy" and the adjectives are turned.
    "pl": (
        re.compile(r"\b(południow|północn|od północy|od strony południa)(?=\w*\b)"),
        {"południow": "północn", "północn": "południow", "od północy": "od południa", "od strony południa": "od północy"},
    ),
    "pt": (re.compile(r"\b(sul|norte)\b"), {"sul": "norte", "norte": "sul"}),
    "es": (re.compile(r"\b(sur|norte)\b"), {"sur": "norte", "norte": "sur"}),
    "gl": (re.compile(r"\b(sur|norte)\b"), {"sur": "norte", "norte": "sur"}),
}


def turn_text(text: str, language: str) -> str:
    """Return a text written for the north with its months and directions turned around."""
    if language not in _DIRECTIONS:
        return text
    names = _MONTHS.get(language, [])
    if language == "nl":  # the Ice Saints are only in May
        text = text.replace("Na IJsheiligen", "Na de laatste nachtvorst")

    def other(match: re.Match[str]) -> str:
        if language == "pl":
            month, case = _POLISH[match["month"]]
            # "lutym" is both "in February" and "before February".
            if match["month"] == "lutym" and not text[: match.start()].endswith("przed "):
                case = 2
            name = _POLISH_MONTHS[(month + 6) % 12][case]
            return f"{match['w'][0]}{'e' if name.startswith('wrz') else ''} {name}" if match["w"] else name
        name = names[(names.index(match["month"]) + 6) % 12]
        if language == "it" and match["a"]:
            return f"{match['a'][0]}{'d' if name[0] == 'a' else ''} {name}"
        if language != "fr" or not match["de"]:
            return name
        return f"d'{name}" if name[0] in "ao" else f"de {name}"

    pattern, turned = _DIRECTIONS[language]
    return pattern.sub(lambda match: turned[match[1]], _MONTH_PATTERNS[language].sub(other, text))


def turn_texts(texts: dict[str, str]) -> dict[str, str]:
    """Turn a text around in every language."""
    return {language: turn_text(text, language) for language, text in texts.items()}
