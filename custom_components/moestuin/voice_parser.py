"""Understand spoken garden sentences in Dutch and English, and German and French through voice_words.

This turns "gisteren twee en een halve kilo tomaten geoogst uit bed 1" into what was
done, when, where, and to which plants. It has no Home Assistant code in it.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import date, timedelta
import re
import unicodedata

from .voice_words import LANGUAGES, UNKNOWN, Word, as_said, plant_forms, translate

HARVEST = "harvest"
SOW = "sow"
PLANT = "plant"
FERTILIZE = "fertilize"
WATER = "water"

ACTION_WORDS: dict[str, tuple[str, ...]] = {
    HARVEST: ("geoogst", "geplukt", "gerooid", "oogstlogboek", "harvested", "harvest", "picked", "pick", "dug up"),
    SOW: ("gezaaid", "voorgezaaid", "ingezaaid", "uitgezaaid", "sowed", "sown", "sow"),
    PLANT: ("geplant", "uitgeplant", "gepoot", "planted out", "planted", "plant out", "plant", "transplanted"),
    FERTILIZE: ("bemest", "gemest", "mest gegeven", "fertilized", "fertilised", "fertilize", "fertilise"),
    WATER: ("water gegeven", "gewaterd", "begoten", "watered", "water"),
}
INDOOR_WORDS = {"binnen", "binnenshuis", "voorgezaaid", "kas", "vensterbank", "indoors", "inside", "greenhouse", "windowsill"}
OUTDOOR_WORDS = {"buiten", "vollegrond", "outdoors", "outside"}
NEGATIONS = {"geen", "niet", "niets", "nooit", "no", "not", "never", "havent", "didnt", "nothing"}
EVERYTHING = {"moestuin", "tuin", "alles", "planten", "bedden", "garden", "everything", "plants", "beds"}

# unit word -> (unit, factor)
UNITS: dict[str, tuple[str, float]] = {
    **dict.fromkeys(("kilo", "kilos", "kg", "kilogram", "kilograms", "kilogrammen"), ("kg", 1)),
    **dict.fromkeys(("gram", "grams", "grammen", "g", "gr"), ("g", 1)),
    **dict.fromkeys(("pond", "ponden"), ("kg", 0.5)),
    **dict.fromkeys(("pound", "pounds", "lb", "lbs"), ("kg", 0.4536)),
    **dict.fromkeys(("ounce", "ounces", "oz"), ("kg", 0.02835)),
    **dict.fromkeys(("ons",), ("g", 100)),
    **dict.fromkeys(("ounce", "ounces", "oz"), ("g", 28.35)),
    **dict.fromkeys(
        ("stuk", "stuks", "piece", "pieces", "krop", "kroppen", "knol", "knollen", "bol", "bollen",
         "stronk", "stronken", "struik", "struiken", "head", "heads", "bulb", "bulbs"),
        ("pieces", 1),
    ),
    **dict.fromkeys(("bos", "bosje", "bossen", "bosjes", "bundel", "bundels", "bunch", "bunches"), ("bunches", 1)),
}
# Not a real amount, but worth keeping as a note.
CONTAINERS = {
    "bak", "bakje", "bakken", "bakjes", "mand", "manden", "mandje", "mandjes", "emmer", "emmers", "emmertje",
    "kist", "kisten", "kistje", "kistjes", "krat", "kratten", "handvol", "handje", "handjes", "zak", "zakken",
    "zakje", "zakjes", "kom", "kommen", "kommetje", "schaal", "schaaltje", "rij", "rijen", "rijtje", "rijtjes",
    "pot", "potten", "potje", "potjes", "tray", "trays", "basket", "baskets", "bucket", "buckets", "handful",
    "handfuls", "bowl", "bowls", "box", "boxes", "bag", "bags", "row", "rows", "pots",
}
VAGUE = {"paar", "enkele", "few", "couple", "several"}
SEPARATORS = {",", "en", "and", "plus"}
FILLERS = {
    "ik", "wij", "we", "heb", "hebben", "i", "ive", "weve", "have", "just", "net", "zonet", "zojuist", "de", "het",
    "een", "a", "an", "the", "mijn", "onze", "my", "our", "some", "wat", "van", "of", "uit", "in", "from", "aan",
    "to", "op", "on", "bij", "ook", "nog", "al", "weer", "dat", "that", "noteer", "schrijf", "onthoud", "zet",
    "note", "log", "gegeven", "er", "zijn", "ongeveer", "circa", "zon", "about", "again", "also", "today", "vandaag",
    "eerste", "first", "bed", "voor", "for", "met", "with", "out", "oogst", "logboek", "wel", "hoeveel", "how",
    "many", "much", "gegeten", "opgegeten", "eaten", "ate", "did", "last", "laatste", "what", "when", "wanneer", "keer",
}
PERIOD_WORDS = {"dit", "deze", "jaar", "maand", "week", "seizoen", "vorig", "this", "year", "month", "season", "so", "far", "tot", "nu", "toe"}
WEEKDAYS = {
    word: index
    for names in (
        ("maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag"),
        ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"),
    )
    for index, word in enumerate(names)
}
MONTH_WORDS = {
    word: index
    for names in (
        ("januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober",
         "november", "december"),
        ("january", "february", "march", "april", "may", "june", "july", "august", "september", "october",
         "november", "december"),
    )
    for index, word in enumerate(names, 1)
}
DAY_WORDS = {
    **dict.fromkeys(("vandaag", "today", "vanochtend", "vanmorgen", "vanmiddag", "vanavond", "tonight"), 0),
    **dict.fromkeys(("gisteren", "gister", "gisterochtend", "gistermorgen", "gistermiddag", "gisteravond", "yesterday"), 1),
    "eergisteren": 2,
}


def _number_words() -> dict[tuple[str, ...], int]:
    """Return the Dutch and English words for 1-999, plus 1000."""
    nl = ["", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf",
          "dertien", "veertien", "vijftien", "zestien", "zeventien", "achttien", "negentien"]
    nl_tens = ["", "", "twintig", "dertig", "veertig", "vijftig", "zestig", "zeventig", "tachtig", "negentig"]
    en = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
          "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
    en_tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
    words: dict[tuple[str, ...], int] = {("duizend",): 1000, ("one", "thousand"): 1000, ("a", "hundred"): 100}
    for number in range(1, 1000):
        hundreds, rest = divmod(number, 100)
        tens, ones = divmod(rest, 10)
        # "drieëntwintig" becomes "drieentwintig" once the accents are gone.
        dutch = nl[rest] if rest < 20 else (f"{nl[ones]}en" if ones else "") + nl_tens[tens]
        english = [en[rest]] if 0 < rest < 20 else [w for w in (en_tens[tens], en[ones]) if w]
        if hundreds:
            dutch = ("" if hundreds == 1 else nl[hundreds]) + "honderd" + dutch
            words[(en[hundreds], "hundred", *(["and", *english] if english else []))] = number
            english = [en[hundreds], "hundred", *english]
        words[(dutch,)] = number
        words[tuple(english)] = number
    return words


NUMBER_WORDS = _number_words()
MAX_NUMBER_WORDS = max(len(key) for key in NUMBER_WORDS)
HALVES = {"half", "halve"}


def tokenize(value: str) -> list[str]:
    """Split text into plain words: lower case, no accents, "2kg" as "2" "kg"."""
    value = "".join(c for c in unicodedata.normalize("NFKD", value.casefold()) if not unicodedata.combining(c))
    value = re.sub(r"['’‘`]", "", value)
    return re.findall(r"\d+(?:[.,]\d+)?|[^\W\d_]+|,", value)


def spoken_forms(name: str) -> set[str]:
    """Return the ways a plant name is said, joined without spaces: singular, plural and diminutive.

    Too many forms do no harm: nobody says the ones that don't exist.
    """
    forms: set[str] = set()
    for part in re.sub(r"\([^)]*\)", " ", name).split("/"):
        base = "".join(t for t in tokenize(part) if t != ",")
        if not base:
            continue
        forms.add(base)
        # Dutch
        forms.update(base + end for end in ("en", "n", "s", "je", "jes", "tje", "tjes", "pje", "pjes", "etje", "etjes"))
        forms.add(base + base[-1] + "en")
        if match := re.fullmatch(r"(.*)(aa|ee|oo|uu)([^aeiou])", base):
            forms.add(f"{match[1]}{match[2][0]}{match[3]}en")
        if base.endswith("s"):
            forms.add(base[:-1] + "zen")
        if base.endswith("f"):
            forms.add(base[:-1] + "ven")
        # English
        forms.add(base + "es")
        if base.endswith("y"):
            forms.add(base[:-1] + "ies")
    return forms


@dataclass(frozen=True, slots=True)
class Target:
    """Something in the garden that can be named: a crop, a variety, or the user's own plant."""

    crop_id: str | None = None
    variety_id: str | None = None
    uids: tuple[str, ...] = ()


class PlantNames:
    """Look up spoken plant names."""

    def __init__(self, language: str = "nl") -> None:
        """Start empty, for one spoken language."""
        self.language = language
        self._names: dict[str, list[Target]] = {}

    def add(self, name: str, target: Target) -> None:
        """Add a name with its plural forms."""
        for form in plant_forms(name, self.language) if self.language in LANGUAGES else spoken_forms(name):
            targets = self._names.setdefault(form, [])
            if target not in targets:
                targets.append(target)

    def find(self, words: Iterable[str]) -> list[Target]:
        """Return everything these words can mean."""
        return self._names.get("".join(words).replace(UNKNOWN, ""), [])

    def words(self, value: str) -> list[str]:
        """Split a sentence or the name of a bed into words the parser knows."""
        return translate(value, self.language, self.find) if self.language in LANGUAGES else tokenize(value)


@dataclass(slots=True)
class Item:
    """One plant in a sentence, with how much of it."""

    targets: list[Target]
    spoken: str
    amount: float | None = None
    unit: str | None = None
    note: str | None = None


@dataclass(slots=True)
class Parsed:
    """What a sentence says."""

    actions: list[str] = field(default_factory=list)
    items: list[Item] = field(default_factory=list)
    unknown: list[str] = field(default_factory=list)
    day: date | None = None
    bed_id: str | None = None
    unknown_bed: str | None = None
    indoors: bool | None = None
    everything: bool = False
    negated: bool = False


def _number_at(tokens: list[str], i: int) -> tuple[float, int] | None:
    """Read a number at a position. Return it with the position after it."""
    if i >= len(tokens):
        return None
    token = tokens[i]
    value: float | None = None
    end = i
    if token[0].isdigit():
        value, end = float(token.replace(",", ".")), i + 1
    elif token in ("anderhalf", "anderhalve"):
        return 1.5, i + 1
    elif token == "driekwart":
        return 0.75, i + 1
    elif token in HALVES:
        # "halve kilo", "half a kilo"
        return 0.5, i + 2 if tokens[i + 1 : i + 2] in (["a"], ["an"]) else i + 1
    else:
        for size in range(min(MAX_NUMBER_WORDS, len(tokens) - i), 0, -1):
            if (number := NUMBER_WORDS.get(tuple(tokens[i : i + size]))) is not None:
                value, end = float(number), i + size
                break
        if value is None and token in ("a", "an"):
            value, end = 1.0, i + 1
    if value is None:
        return None
    following = tokens[end : end + 3]
    if following[:1] and following[0] in HALVES and value == 1:
        return 0.5, end + 1  # "een halve", "a half"
    if len(following) == 3 and following[0] in ("en", "and") and following[1] in ("een", "a") and following[2] in HALVES:
        return value + 0.5, end + 3  # "twee en een halve", "two and a half"
    return value, end


def _cut(tokens: list[str], start: int, end: int) -> list[str]:
    """Take words out, leaving a comma so the words around them stay apart."""
    return [*tokens[:start], ",", *tokens[end:]]


ORDINAL_ENDINGS = {"st", "nd", "rd", "th", "e", "de", "ste", "of", "the"}


def _skip(tokens: list[str], i: int, words: set[str]) -> int:
    while i < len(tokens) and tokens[i] in words:
        i += 1
    return i


def _past_date(today: date, month: int, day: float) -> date | None:
    """Return the last time it was this day."""
    try:
        found = date(today.year, month, int(day))
        return found if found <= today else found.replace(year=today.year - 1)
    except ValueError:
        return None


def _take_day(tokens: list[str], today: date) -> tuple[date | None, list[str]]:
    """Find when it was."""
    for i, token in enumerate(tokens):
        if token in DAY_WORDS:
            days = DAY_WORDS[token]
            start = i
            if token == "yesterday" and i >= 2 and tokens[i - 2 : i] == ["day", "before"]:
                days, start = 2, i - 2
            end = i + 1
            if tokens[end : end + 1] and tokens[end] in ("ochtend", "morgen", "middag", "avond", "morning", "afternoon", "evening"):
                end += 1
            return today - timedelta(days=days), _cut(tokens, start, end)
        if token == "this" and tokens[i + 1 : i + 2] and tokens[i + 1] in ("morning", "afternoon", "evening"):
            return today, _cut(tokens, i, i + 2)
        if token in ("vorige", "afgelopen", "last") and tokens[i + 1 : i + 2] == ["week"]:
            return today - timedelta(days=7), _cut(tokens, i, i + 2)
        if token in MONTH_WORDS and (number := _number_at(tokens, i + 1)):  # "December 12th"
            if day := _past_date(today, MONTH_WORDS[token], number[0]):
                return day, _cut(tokens, i, _skip(tokens, number[1], ORDINAL_ENDINGS))
        if token in WEEKDAYS:
            days = (today.weekday() - WEEKDAYS[token]) % 7 or 7
            start = i - 1 if i and tokens[i - 1] in ("afgelopen", "vorige", "last", "on", "op") else i
            return today - timedelta(days=days), _cut(tokens, start, i + 1)
        if number := _number_at(tokens, i):
            value, end = number
            after = tokens[end : end + 2]
            if len(after) == 2 and after[1] in ("geleden", "ago"):
                unit = {"dag": 1, "dagen": 1, "day": 1, "days": 1, "week": 7, "weken": 7, "weeks": 7}.get(after[0])
                if unit:
                    return today - timedelta(days=int(value * unit)), _cut(tokens, i, end + 2)
            month = _skip(tokens, end, ORDINAL_ENDINGS)
            if month < len(tokens) and tokens[month] in MONTH_WORDS:
                if day := _past_date(today, MONTH_WORDS[tokens[month]], value):
                    return day, _cut(tokens, i, month + 1)
    return None, tokens


def _digits(tokens: list[str]) -> list[str]:
    """Write number words as digits, word by word, so "bed een" is "bed 1"."""
    return [str(NUMBER_WORDS[(t,)]) if (t,) in NUMBER_WORDS else t for t in tokens]


PREPOSITIONS = {"in", "uit", "van", "op", "bij", "from", "on", "to", "aan"}
ARTICLES = {"de", "het", "mijn", "the", "my", "onze", "our"}


def _take_bed(
    tokens: list[str], beds: dict[str, list[str]], needs_preposition: bool
) -> tuple[str | None, str | None, list[str]]:
    """Find the bed. Return its id, or the spoken name of a bed that does not exist."""
    plain = _digits(tokens)
    names = sorted(((_digits(name), bed_id) for bed_id, name in beds.items()), key=lambda x: -len(x[0]))
    for name, bed_id in names:
        if not name:
            continue
        for i in range(len(plain) - len(name) + 1):
            if plain[i : i + len(name)] != name:
                continue
            start = i
            if start and plain[start - 1] in ARTICLES:
                start -= 1
            has_preposition = start > 0 and plain[start - 1] in PREPOSITIONS
            if has_preposition:
                start -= 1
            elif needs_preposition and name[0] != "bed":
                continue  # a bed called "Tomaten" is not meant by "ik heb tomaten geoogst"
            return bed_id, None, _cut(tokens, start, i + len(name))
    for i in range(len(plain) - 1):
        if plain[i] == "bed" and plain[i + 1].isdigit():
            start = i - 1 if i and plain[i - 1] in PREPOSITIONS else i
            return None, f"bed {plain[i + 1]}", _cut(tokens, start, i + 2)
    return None, None, tokens


def _take_actions(tokens: list[str]) -> tuple[list[str], list[str]]:
    """Find what was done."""
    found: list[str] = []
    phrases = sorted(
        ((phrase.split(), action) for action, words in ACTION_WORDS.items() for phrase in words),
        key=lambda x: -len(x[0]),
    )
    for phrase, action in phrases:
        i = 0
        while i <= len(tokens) - len(phrase):
            if tokens[i : i + len(phrase)] == phrase:
                tokens = _cut(tokens, i, i + len(phrase))
                if action not in found:
                    found.append(action)
            i += 1
    return found, tokens


def _items(tokens: list[str], names: PlantNames) -> tuple[list[Item], list[str]]:
    """Read the plants with their amounts."""
    items: list[Item] = []
    unknown: list[str] = []
    amount: float | None = None
    unit: str | None = None
    note: str | None = None
    strange: list[str] = []
    in_segment = 0  # plants since the last separator

    def close() -> None:
        nonlocal amount, unit, note, in_segment
        if not in_segment and strange:
            unknown.append(as_said(strange))
        elif not in_segment and items and (amount is not None or note):
            last = items[-1]  # the amount came after the plant: "tomaten, twee kilo"
            if last.amount is None and last.note is None:
                last.amount, last.unit, last.note = amount, unit, note
        strange.clear()
        amount = unit = note = None
        in_segment = 0

    i = 0
    while i < len(tokens):
        for size in range(min(5, len(tokens) - i), 0, -1):
            words = tokens[i : i + size]
            if not SEPARATORS & set(words) and (targets := names.find(words)):
                break
        else:
            targets, words = [], []
        if targets:
            previous = items[-1] if in_segment else None
            if previous and amount is None and (merged := _same_plant(previous.targets, targets)):
                previous.targets = merged  # "moneymaker tomaten"
                previous.spoken += " " + as_said(words)
            else:
                items.append(Item(targets, as_said(words), amount, unit, note))
            amount = unit = note = None
            in_segment += 1
            i += len(words)
            continue
        if tokens[i] in SEPARATORS:
            if not (unit == "kg" and not in_segment and _grams_at(tokens, i + 1)):
                close()
            i += 1
            continue
        start = i
        number = _number_at(tokens, i)
        if number or tokens[i] in VAGUE:
            if in_segment:
                close()
            value: float | None = None
            if number:
                value, i = number
            if i < len(tokens) and tokens[i] in VAGUE:
                value, i = None, i + 1
                if tokens[i : i + 1] == ["of"]:
                    i += 1
            word = tokens[i] if i < len(tokens) else ""
            if word in CONTAINERS or (value is None and word in UNITS):
                i += 1
                note = as_said(tokens[start:i])
            elif value is None:
                note = as_said(tokens[start:i])
            elif word in UNITS:
                kilos = amount if unit == "kg" and amount and _grams_at(tokens, start) else None
                unit, factor = UNITS[word]
                amount = round(value * factor, 3)
                if kilos:  # "een kilo en 200 gram"
                    unit, amount = "kg", round(kilos + amount / 1000, 3)
                i += 1
            else:
                amount, unit = value, "pieces"
            continue
        if tokens[i] not in FILLERS and not (isinstance(tokens[i], Word) and tokens[i] in PERIOD_WORDS):
            strange.append(tokens[i])
        i += 1
    close()
    return items, unknown


def _grams_at(tokens: list[str], i: int) -> bool:
    """Whether an amount in grams starts here."""
    number = _number_at(tokens, i)
    return bool(number and number[1] < len(tokens) and UNITS.get(tokens[number[1]], ("",))[0] == "g")


def _same_plant(first: list[Target], second: list[Target]) -> list[Target]:
    """Combine a variety and its crop, said one after the other."""
    for one, other in ((first, second), (second, first)):
        crops = {t.crop_id for t in other if t.crop_id and not t.variety_id}
        if matches := [t for t in one if t.variety_id and t.crop_id in crops]:
            return matches
    return []


def parse(sentence: str, names: PlantNames, beds: dict[str, str], today: date) -> Parsed:
    """Understand a sentence. `beds` maps bed ids to their names."""
    tokens = names.words(sentence)
    result = Parsed(negated=bool(NEGATIONS & set(tokens)))
    if INDOOR_WORDS & set(tokens):
        result.indoors = True
    elif OUTDOOR_WORDS & set(tokens):
        result.indoors = False
    result.actions, tokens = _take_actions(tokens)
    result.day, tokens = _take_day(tokens, today)
    needs_preposition = not {WATER, FERTILIZE} & set(result.actions)
    result.bed_id, result.unknown_bed, tokens = _take_bed(tokens, {bed_id: names.words(name) for bed_id, name in beds.items()}, needs_preposition)
    result.everything = bool(EVERYTHING & set(tokens))
    ignore = INDOOR_WORDS | OUTDOOR_WORDS | EVERYTHING
    result.items, result.unknown = _items([t for t in tokens if t not in ignore], names)
    return result
