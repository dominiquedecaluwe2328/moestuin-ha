"""Build data/guide.json, the plant encyclopedia, from the text files in tools/guide/.

The encyclopedia adds plants and varieties on top of data/crops.json and data/varieties.json.
Run: python3 tools/gen_guide.py

herbs.txt, flowers.txt and vegetables.txt hold one block per plant:
  @id|name nl|name en|latin|family|kind|groups (empty: the file's own)|aliases ;|icon
  sow indoors|sow outdoors|plant out|harvest|sun z/p/h/s|water l/m/h|feeding l/m/h|soil r/l/w/a|
    minimum °C|spacing|row spacing|days to harvest|minimum germination °C
  care nl|care en
  taste nl|taste en|cooking nl|cooking en
  dishes nl|dishes en
  !caution nl|caution en        (optional)
An icon is "=other_crop", or "shape:#colour" for a drawing by tools/make_guide_icons.py.
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import unicodedata

HERE = Path(__file__).resolve().parent
SRC = HERE / "guide"
DATA = HERE.parent / "custom_components" / "moestuin" / "data"

GROUPS = {"k": "herb", "f": "flower", "g": "vegetable", "t": "tomato", "a": "potato"}
SUN = {"z": "full_sun", "p": "partial_shade", "h": "partial_shade", "s": "shade"}
LEVEL = {"l": "low", "m": "medium", "h": "high"}
FEEDING = {"l": "light", "m": "medium", "h": "heavy"}
SOIL = {"r": "rich", "l": "loose", "w": "well_drained", "a": "any"}
LITRES = {"low": 10, "medium": 15, "high": 25}

WATER = {
    "low": ("Weinig water nodig: alleen gieten bij lange droogte, ±10 l/m² per week. Liever te droog dan te nat.",
            "Needs little water: only water in long dry spells, about 10 l/m² per week. Better too dry than too wet."),
    "medium": ("Houd de grond licht vochtig: ±15 l/m² per week in droge periodes, liefst 's ochtends aan de voet.",
               "Keep the soil lightly moist: about 15 l/m² per week in dry spells, preferably in the morning at the base."),
    "high": ("Veel water nodig: nooit laten uitdrogen, ±25 l/m² per week bij droog weer, aan de voet en liefst 's ochtends.",
             "Needs plenty of water: never let it dry out, about 25 l/m² per week in dry weather, at the base and preferably in the morning."),
}
FERTILIZER = {
    "light": ("Lichte eter: geen verse mest. Wat compost bij het zaaien of planten is genoeg.",
              "Light feeder: no fresh manure. A little compost at sowing or planting is enough."),
    "medium": ("Middelmatige eter: werk compost door de grond en geef halverwege de groei eventueel wat organische mest.",
               "Medium feeder: dig in compost and optionally give some organic fertiliser halfway through growth."),
    "heavy": ("Zware eter: werk ruim compost of goed verteerde stalmest door de grond en geef elke 2 tot 4 weken organische bijmest.",
              "Heavy feeder: dig in plenty of compost or well-rotted manure and give organic feed every 2 to 4 weeks."),
}


def both(nl: str, en: str) -> dict[str, str]:
    return {"nl": nl.strip(), "en": en.strip()}


def lines(name: str) -> list[str]:
    text = (SRC / name).read_text(encoding="utf-8")
    return [line for line in text.splitlines() if line.strip() and not line.startswith("#")]


def months(value: str) -> list[int]:
    return [int(item) for item in value.split(",") if item]


def number(value: str) -> int | None:
    return int(value) if value else None


def slug(name: str) -> str:
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", plain.lower().replace("'", "")).strip("_")


def thinning(kind: str, indoors: list[int], outdoors: list[int], sp: int, row: int) -> dict[str, str]:
    """Explain sowing, planting and thinning, in the same words as crop_tips.json."""
    if kind in ("bulb", "tuber"):
        return both(f"Poten, niet zaaien: {sp} cm uit elkaar in de rij, {row} cm tussen de rijen. Niet uitdunnen.",
                    f"Plant, do not sow: {sp} cm apart in the row, {row} cm between rows. No thinning needed.")
    if indoors and kind == "seed":
        nl = f"Zaai binnen in een zaaibak of potjes. Verspeen bij het eerste echte blad naar een eigen potje en plant uit op {sp} cm in de rij, {row} cm tussen de rijen."
        en = f"Sow indoors in a tray or pots. Prick out into single pots at the first true leaf and plant out {sp} cm apart, {row} cm between rows."
        if outdoors:
            nl += f" Buiten zaaien kan ook: dun dan uit tot {sp} cm."
            en += f" You can also sow outdoors: then thin to {sp} cm."
        return both(nl, en)
    if outdoors and kind == "seed":
        return both(f"Zaai buiten dun in rijen van {row} cm uit elkaar. Dun uit tot {sp} cm in de rij zodra de plantjes 2 à 3 echte blaadjes hebben.",
                    f"Sow thinly outdoors in rows {row} cm apart. Thin to {sp} cm in the row once seedlings have 2 to 3 true leaves.")
    nl = f"Meestal koop je een jonge plant: uitdunnen is niet nodig. Plant op {sp} cm, {row} cm tussen de rijen."
    en = f"Usually bought as a young plant: no thinning needed. Plant {sp} cm apart, {row} cm between rows."
    if indoors or outdoors:
        nl += " Zelf zaaien kan ook, maar duurt langer."
        en += " You can also sow it yourself, but that takes longer."
    return both(nl, en)


def plants(name: str, own_group: str) -> list[dict]:
    out = []
    for block in "\n".join(lines(name)).split("\n@"):
        rows = block.lstrip("@").split("\n")
        ident, nl, en, latin, family, kind, groups, aliases, icon = rows[0].split("|")
        si, so, po, harvest, sun, water, feed, soil, low, sp, row, days, germ = rows[1].split("|")
        taste = rows[3].split("|")
        water, feed = LEVEL[water], FEEDING[feed]
        indoors, outdoors = months(si), months(so)
        tips = {
            "thinning": thinning(kind, indoors, outdoors, int(sp), int(row)),
            "water": both(*WATER[water]),
            "fertilizer": both(*FERTILIZER[feed]),
            "care": both(*rows[2].split("|")),
            "taste": both(*taste[:2]),
            "cooking": both(*taste[2:]),
            "dishes": both(*rows[4].split("|")),
        }
        if len(rows) > 5:
            tips["caution"] = both(*rows[5][1:].split("|"))
        out.append({
            "id": ident, "name": both(nl, en), "latin": latin, "kind": kind, "family": family,
            "groups": [GROUPS[g] for g in groups or own_group],
            "icon": icon[1:] if icon.startswith("=") else ident,
            "sow_indoors": indoors, "sow_outdoors": outdoors, "plant_out": months(po), "harvest": months(harvest),
            "sun": SUN[sun], "water": water, "feeding": feed, "soil": SOIL[soil],
            "min_temp_c": int(low), "spacing_cm": int(sp), "row_spacing_cm": int(row),
            "days_to_harvest": number(days),
            # Bought as a plant, bulb or cutting: there is no seed to germinate.
            "germination_min_c": number(germ),
            "water_l_m2_week": LITRES[water],
            "aliases": [a for a in aliases.split(";") if a], "tips": tips,
        })
    return out


# ---------------------------------------------------------------- tomatoes
HABIT = {
    "i": ("Dief wekelijks de zijscheuten uit en bind de stengel op aan een stok of touw.",
          "Pinch out side shoots weekly and tie the stem to a cane or string."),
    "s": ("Halfhoge plant: haal alleen de onderste zijscheuten weg en geef een stok.",
          "Medium-tall plant: remove only the lowest side shoots and give it a cane."),
    "d": ("Struikvorm: niet dieven, wel een kort stokje en stro onder de plant.",
          "Bush type: no pinching out, just a short cane and straw under the plant."),
    "t": ("Lage of hangende plant: niet dieven.", "Low or trailing plant: no pinching out."),
}
TOMATO_WATER = both("Geef regelmatig en gelijkmatig water aan de voet, liefst 's ochtends. Nooit over het blad, dat lokt phytophthora uit.",
                    "Water regularly and evenly at the base, preferably in the morning. Never over the leaves: that invites blight.")
TOMATO_FEED = both("Werk bij het uitplanten compost of goed verteerde mest door de grond. Geef vanaf de eerste vruchtjes elke 2 weken tomatenmest (kaliumrijk).",
                   "Dig compost or well-rotted manure into the soil at planting. From the first fruits, feed tomato fertiliser (rich in potassium) every 2 weeks.")
TOMATO_COOKING = {
    "c": ("Rauw als snack of in salades, of kort gepoft in de oven.", "Raw as a snack or in salads, or briefly roasted."),
    "b": ("Vooral rauw in dikke plakken; ook goed om te vullen of te grillen.", "Mostly raw in thick slices; also good stuffed or grilled."),
    "p": ("Inkoken tot saus, roosteren, drogen of inmaken.", "Cook down to sauce, roast, dry or preserve."),
    "r": ("Rauw, gebakken of in soep en saus.", "Raw, fried or in soup and sauce."),
    "s": ("Vullen en in de oven bakken; ook rauw gevuld lekker.", "Stuff and bake; also good filled raw."),
}
TOMATO_DISHES = {
    "c": [("Pasta met gepofte kerstomaatjes, Griekse salade, focaccia.", "Pasta with roasted cherry tomatoes, Greek salad, focaccia."),
          ("Couscoussalade, tomatentaart, spiesjes met mozzarella.", "Couscous salad, tomato tart, skewers with mozzarella."),
          ("Kerstomaatjes-confit, omelet, gemengde salade.", "Cherry tomato confit, omelette, mixed salad.")],
    "b": [("Caprese, tomatencarpaccio, bruschetta.", "Caprese, tomato carpaccio, bruschetta."),
          ("Tomatensandwich, gevulde tomaat, panzanella.", "Tomato sandwich, stuffed tomato, panzanella."),
          ("Tomatensalade met rode ui, hamburger, gazpacho.", "Tomato salad with red onion, burger, gazpacho.")],
    "p": [("Tomatensaus, passata, gedroogde tomaten in olie.", "Tomato sauce, passata, sun-dried tomatoes in oil."),
          ("Pizzasaus, ketchup, geroosterde tomatensoep.", "Pizza sauce, ketchup, roasted tomato soup."),
          ("Spaghetti al pomodoro, shakshuka, chutney.", "Spaghetti al pomodoro, shakshuka, chutney.")],
    "r": [("Tomatensoep met balletjes, tomaat-garnaal, ratatouille.", "Tomato soup with meatballs, tomato stuffed with shrimp, ratatouille."),
          ("Tomatensalade met basilicum, quiche, bruschetta.", "Tomato salad with basil, quiche, bruschetta."),
          ("Broodje tomaat, tomatensaus, gegrilde tomaat.", "Tomato sandwich, tomato sauce, grilled tomato.")],
    "s": [("Tomaat gevuld met rijst, met gehakt of met tonijnsalade.", "Tomato stuffed with rice, mince or tuna salad.")],
}


def tomatoes() -> list[dict]:
    out = []
    for index, line in enumerate(lines("tomatoes.txt")):
        name, cat, habit, days, sp, t_nl, t_en, c_nl, c_en, s_nl, s_en = line.split("|")
        slow = int(days) >= 80
        pot = habit == "t"
        dishes = TOMATO_DISHES[cat][index % len(TOMATO_DISHES[cat])]
        out.append({
            "id": f"tomato_{slug(name)}", "name": both(f"Tomaat '{name}'", f"Tomato '{name}'"), "type": both(t_nl, t_en),
            "sow_indoors": [3] if slow else [3, 4], "sow_outdoors": [], "plant_out": [5, 6],
            "harvest": [8, 9, 10] if slow else [7, 8, 9, 10], "days_to_harvest": int(days),
            "sun": "full_sun", "water": "high", "feeding": "heavy", "soil": "rich",
            "min_temp_c": 10, "germination_min_c": 15,
            "spacing_cm": int(sp), "row_spacing_cm": max(int(sp), 50 if pot else 90), "water_l_m2_week": 25,
            "tips": {
                "thinning": both("Zaai binnen dun (1 cm diep). Verspeen naar een eigen potje zodra het eerste echte blad er is; plant uit na half mei.",
                                 "Sow thinly indoors (1 cm deep). Prick out into individual pots once the first true leaf shows; plant out after mid-May."),
                "water": TOMATO_WATER, "fertilizer": TOMATO_FEED,
                "care": both(f"{HABIT[habit][0]} {c_nl}", f"{HABIT[habit][1]} {c_en}"),
                "taste": both(s_nl, s_en), "cooking": both(*TOMATO_COOKING[cat]), "dishes": both(*dishes),
            },
            "aliases": [],
        })
    return out


# ---------------------------------------------------------------- potatoes
EARLY = [
    ("zeer vroeg", "very early", [3, 4], [6, 7], 75), ("vroeg", "early", [3, 4], [6, 7, 8], 90),
    ("middenvroeg", "second early", [4], [7, 8, 9], 110), ("laat", "maincrop", [4, 5], [8, 9, 10], 135),
]
COOK = {
    "w": ("vastkokend", "waxy", "Stevig en fijn van structuur.", "Firm with a fine texture.",
          "Koken, in salade of heel bakken; valt niet uit elkaar.", "Boil, use in salads or fry whole; does not fall apart."),
    "a": ("vrij vastkokend", "all-round", "Zacht en vol, niet te droog.", "Soft and full, not too dry.",
          "Allround: koken, bakken en uit de oven.", "All-round: boil, fry and roast."),
    "f": ("kruimig", "floury", "Kruimig en vol aardappelsmaak.", "Floury with a full potato flavour.",
          "Puree, friet en ovenaardappelen; kook ze voorzichtig of stoom ze.", "Mash, chips and roasting; boil gently or steam."),
}
POTATO_DISHES = {
    "w": [("Aardappelsalade, salade niçoise, gebakken krieltjes.", "Potato salad, salade niçoise, fried baby potatoes."),
          ("Raclette, tortilla, nieuwe aardappelen met boter en munt.", "Raclette, tortilla, new potatoes with butter and mint."),
          ("Gratin dauphinois, aardappelsalade met haring, traybake.", "Gratin dauphinois, potato salad with herring, traybake.")],
    "a": [("Gekookte aardappelen, gratin, gebakken aardappelen.", "Boiled potatoes, gratin, fried potatoes."),
          ("Gepofte aardappel, hutspot, rösti.", "Baked potato, hotchpotch, rösti."),
          ("Ovenaardappelen, stoofpot, aardappelsoep.", "Roast potatoes, stew, potato soup.")],
    "f": [("Belgische frieten, stoemp, aardappelpuree.", "Belgian fries, stoemp, mashed potatoes."),
          ("Ovenaardappelen, kroketten, gnocchi.", "Roast potatoes, croquettes, gnocchi."),
          ("Stamppot, gepofte aardappel, aardappelsoep.", "Stamppot, baked potato, potato soup.")],
}
COLOURS = {
    "light yellow": "lichtgeel", "dark yellow": "diepgeel", "yellow": "geel", "white": "wit", "cream": "crème",
    "dark red": "donkerrood", "red": "rood", "dark purple": "donkerpaars", "purple": "paars", "pinkish beige": "rozebeige",
    "pink eyes": "roze ogen", "pink ring": "roze ring", "pink patches": "roze vlekken", "purple eyes": "paarse ogen",
    "red eyes": "rode ogen", "pink": "roze", "russet brown": "ruw bruin", "deep gold": "diep goudgeel", "light": "licht",
}
BLIGHT = {
    "b": ("Robuust ras met weerstand tegen phytophthora, maar blijf het loof controleren.",
          "Robust variety with resistance to late blight, but keep checking the foliage."),
    "-": ("Controleer het loof vanaf juni wekelijks op phytophthora.", "Check the foliage weekly for blight from June."),
    "s": ("Gevoelig voor phytophthora: controleer het loof vanaf juni wekelijks en haal zieke planten meteen weg.",
          "Prone to late blight: check the foliage weekly from June and remove sick plants at once."),
}


def colour(value: str) -> str:
    return ", ".join(COLOURS[part.strip()] for part in value.split(","))


def potatoes() -> list[dict]:
    out = []
    for index, line in enumerate(lines("potatoes.txt")):
        name, early, cook, skin, flesh, blight, n_nl, n_en = line.split("|")
        nl_name, _, en_name = name.partition("~")
        en_name = en_name or nl_name
        e_nl, e_en, plant, harvest, days = EARLY[int(early)]
        k_nl, k_en, taste_nl, taste_en, cook_nl, cook_en = COOK[cook]
        spacing = 30 if int(early) < 2 else 35
        chit = ("Laat de pootaardappelen 4 tot 6 weken voorkiemen op een lichte, koele plek. Aanaarden zodra het loof 15 tot 20 cm hoog is.",
                "Chit the seed potatoes for 4 to 6 weeks in a light, cool place. Earth up once the foliage is 15 to 20 cm tall.")
        out.append({
            "id": f"potato_{slug(en_name)}", "name": both(f"Aardappel '{nl_name}'", f"Potato '{en_name}'"),
            "type": both(f"{e_nl}, {k_nl}; schil {colour(skin)}, vlees {colour(flesh)}", f"{e_en}, {k_en}; {skin} skin, {flesh} flesh"),
            "sow_indoors": [], "sow_outdoors": [], "plant_out": plant, "harvest": harvest, "days_to_harvest": days,
            "sun": "full_sun", "water": "medium", "feeding": "heavy", "soil": "loose",
            "min_temp_c": 0, "germination_min_c": 8, "spacing_cm": spacing, "row_spacing_cm": 70, "water_l_m2_week": 15,
            "tips": {
                "thinning": both(f"Niet zaaien of uitdunnen: poot de knollen 10 cm diep met de kiemen naar boven, {spacing} cm uit elkaar en 70 cm tussen de rijen.",
                                 f"No sowing or thinning: plant the tubers 10 cm deep with the sprouts facing up, {spacing} cm apart and 70 cm between rows."),
                "water": both("Water vooral tijdens de bloei, dan worden de knollen gevormd. Daarna alleen bij lange droogte, en niet over het loof.",
                              "Water mainly during flowering, when the tubers form. After that only in long dry spells, and not over the foliage."),
                "fertilizer": both("Werk in de herfst of het vroege voorjaar compost of stalmest door de grond. Te veel stikstof geeft veel loof en weinig knollen.",
                                   "Dig in compost or manure in autumn or early spring. Too much nitrogen gives lots of leaves and few tubers."),
                "care": both(f"{n_nl} {chit[0]} {BLIGHT[blight][0]}", f"{n_en} {chit[1]} {BLIGHT[blight][1]}"),
                "taste": both(taste_nl, taste_en), "cooking": both(cook_nl, cook_en),
                "dishes": both(*POTATO_DISHES[cook][index % 3]),
                "caution": both("Eet geen groene aardappelen, kiemen of loof: die bevatten giftig solanine. Bewaar knollen donker.",
                                "Do not eat green potatoes, sprouts or foliage: they contain toxic solanine. Store tubers in the dark."),
            },
            "aliases": [],
        })
    return out


def existing() -> dict[str, dict]:
    """Return latin names, groups and flower notes for the crops in crops.json."""
    out = {}
    for line in lines("existing.txt"):
        ident, latin, groups = line.split("|")
        out[ident] = {"latin": latin, "groups": [GROUPS[g] for g in groups]}
    for line in lines("flowers_existing.txt"):
        ident, nl, en = line.split("|")
        out[ident]["groups"].append("flower")
        out[ident]["tips"] = {"flower": both(nl, en)}
    return out


def main() -> None:
    crops = plants("herbs.txt", "k") + plants("flowers.txt", "f") + plants("vegetables.txt", "g")
    # An icon may borrow from a plant that itself borrows an icon.
    icons = {crop["id"]: crop["icon"] for crop in crops}
    for crop in crops:
        while icons.get(crop["icon"], crop["icon"]) != crop["icon"]:
            crop["icon"] = icons[crop["icon"]]
    guide = {"existing": existing(), "crops": crops, "varieties": {"tomato": tomatoes(), "potato": potatoes()}}
    # One plant per line: small on disk, and readable in a diff.
    dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(",", ":"))  # noqa: E731
    body = ",\n".join([
        '"existing":{\n' + ",\n".join(f"{dump(k)}:{dump(v)}" for k, v in guide["existing"].items()) + "}",
        '"crops":[\n' + ",\n".join(map(dump, crops)) + "]",
        '"varieties":{\n' + ",\n".join(f"{dump(k)}:[\n" + ",\n".join(map(dump, v)) + "]" for k, v in guide["varieties"].items()) + "}",
    ])
    (DATA / "guide.json").write_text("{\n" + body + "}\n", encoding="utf-8")
    print(len(crops), "plants,", {k: len(v) for k, v in guide["varieties"].items()})


if __name__ == "__main__":
    main()
