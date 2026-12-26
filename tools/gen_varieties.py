"""Build data/guide_varieties.json: the varieties of the encyclopedia, from facts only.

Run: python3 tools/gen_guide.py (which calls this).

tools/guide/varieties.txt holds one line per variety:
  crop|name|aliases ;|type|sow months|harvest months|facts, as key=value;key=value
The assortment of Vreeken's Zaden was the starting point, with their permission. Only facts
are kept there; every sentence below is Harvestino's own. A variety overrides its crop
only where it differs, everything else (water, soil, spacing, dishes) comes from the crop.

Facts: col colours · g weight in grams · len/dia size in cm · shu Scoville · heat 1-4 ·
taste · use · res resistances · land origin · year · habit i climbing/d bush · f1 ·
time early/mid/main/late · keep stores well · pot · prod productive · cold hardy ·
gh prefers a greenhouse · out does well outdoors · ease 1 easy/3 demanding ·
skin, flesh, cook (potatoes) · scent · sex f/m/s
"""

from __future__ import annotations

import json

COLOURS = {
    "dark red": "donkerrood", "red": "rood", "orange-red": "oranjerood", "red-brown": "roodbruin", "purple-red": "paarsrood",
    "brown": "bruin", "golden yellow": "goudgeel", "yellow": "geel", "light yellow": "lichtgeel", "yellow-green": "geelgroen",
    "orange-yellow": "oranjegeel", "orange": "oranje", "dark purple": "donkerpaars", "purple": "paars", "light green": "lichtgroen",
    "dark green": "donkergroen", "blue-green": "blauwgroen", "blue-grey": "blauwgrijs", "cream": "crème", "salmon": "zalmroze",
    "black": "zwart", "white": "wit", "pink": "roze", "green": "groen", "blue": "blauw", "grey": "grijs",
}
TASTES = {
    "sweet": ("zoet", "sweet"), "tangy": ("fris", "tangy"), "fruity": ("fruitig", "fruity"), "aromatic": ("aromatisch", "aromatic"),
    "nutty": ("nootachtig", "nutty"), "mild": ("mild", "mild"), "spicy": ("kruidig", "spicy"), "peppery": ("pittig", "peppery"),
    "juicy": ("sappig", "juicy"), "bitter": ("licht bitter", "slightly bitter"), "creamy": ("romig", "creamy"),
    "citrus": ("citrusachtig", "citrusy"), "smoky": ("rokerig", "smoky"),
}
USES = {
    "sauce": ("voor saus", "for sauce"), "dry": ("om te drogen", "for drying"), "pickle": ("om in te maken", "for pickling"),
    "stuff": ("om te vullen", "for stuffing"), "salad": ("rauw of in salade", "raw or in salads"), "soup": ("voor soep", "for soup"),
    "fry": ("om te bakken", "for frying"), "grill": ("voor de grill", "for grilling"), "mash": ("voor puree of stamppot", "for mash"),
    "juice": ("voor sap", "for juice"), "jam": ("voor jam", "for jam"), "wine": ("voor wijn", "for wine"),
    "freeze": ("om in te vriezen", "for freezing"), "carve": ("om uit te hollen", "for carving"), "deco": ("als sierlijke plant", "as an ornamental"),
}
LANDS = {
    "ru": ("Russisch", "Russian"), "ua": ("Oekraïens", "Ukrainian"), "it": ("Italiaans", "Italian"), "fr": ("Frans", "French"),
    "es": ("Spaans", "Spanish"), "pt": ("Portugees", "Portuguese"), "de": ("Duits", "German"), "nl": ("Nederlands", "Dutch"),
    "be": ("Belgisch", "Belgian"), "gb": ("Brits", "British"), "us": ("Amerikaans", "American"), "mx": ("Mexicaans", "Mexican"),
    "pe": ("Peruaans", "Peruvian"), "br": ("Braziliaans", "Brazilian"), "jp": ("Japans", "Japanese"), "cn": ("Chinees", "Chinese"),
    "hu": ("Hongaars", "Hungarian"), "bg": ("Bulgaars", "Bulgarian"), "tr": ("Turks", "Turkish"), "gr": ("Grieks", "Greek"),
    "pl": ("Pools", "Polish"), "cz": ("Tsjechisch", "Czech"), "in": ("Indiaas", "Indian"), "th": ("Thais", "Thai"),
    "kr": ("Koreaans", "Korean"), "at": ("Oostenrijks", "Austrian"), "ch": ("Zwitsers", "Swiss"), "dk": ("Deens", "Danish"),
    "se": ("Zweeds", "Swedish"), "no": ("Noors", "Norwegian"), "fi": ("Fins", "Finnish"), "hr": ("Kroatisch", "Croatian"),
    "ro": ("Roemeens", "Romanian"), "ge": ("Georgisch", "Georgian"), "jm": ("Jamaicaans", "Jamaican"), "tt": ("Trinidads", "Trinidadian"),
    "sr": ("Surinaams", "Surinamese"), "bo": ("Boliviaans", "Bolivian"), "cl": ("Chileens", "Chilean"), "ca": ("Canadees", "Canadian"),
    "au": ("Australisch", "Australian"), "za": ("Zuid-Afrikaans", "South African"), "ee": ("Estisch", "Estonian"), "lv": ("Lets", "Latvian"),
    "lt": ("Litouws", "Lithuanian"), "am": ("Armeens", "Armenian"), "ir": ("Iraans", "Iranian"), "sy": ("Syrisch", "Syrian"),
    "eg": ("Egyptisch", "Egyptian"), "cu": ("Cubaans", "Cuban"), "ec": ("Ecuadoraans", "Ecuadorian"), "co": ("Colombiaans", "Colombian"),
    "si": ("Sloveens", "Slovenian"), "rs": ("Servisch", "Serbian"),
}
RESIST = {"blight": ("phytophthora", "late blight"), "mildew": ("meeldauw", "mildew"), "bolting": ("doorschieten", "bolting")}
SCENTS = {
    "mandarin": ("mandarijn", "mandarin"), "melon": ("meloen", "melon"), "citrus": ("citroen", "lemon"), "banana": ("banaan", "banana"),
    "strawberry": ("aardbei", "strawberry"), "pineapple": ("ananas", "pineapple"), "apple": ("appel en citroen", "apple and lemon"),
    "basil": ("basilicum", "basil"), "berries": ("bessen", "berries"), "lime": ("limoen", "lime"), "ginger": ("gember", "ginger"),
    "hazelnut": ("hazelnoot", "hazelnut"), "rose": ("roos", "rose"), "orange": ("sinaasappel", "orange"), "carrot": ("wortel", "carrot"),
}
TIMES = {"early": ("vroeg", "early"), "mid": ("middenvroeg", "mid-season"), "main": ("laat", "maincrop"), "late": ("laat", "late")}

# What you eat, in the plural, per crop. Everything else has "vruchten".
PARTS = {
    ("bladeren", "leaves"): "lettuce butterhead oak_leaf batavia romaine iceberg_lettuce kale basil shiso orach swiss_chard pak_choi mustard_greens "
        "red_amaranth radicchio endive cavolo_nero spinach frisee sugarloaf kailan mizuna mibuna komatsuna lambs_lettuce rocket wild_rocket parsley "
        "flat_parsley turnip_greens greek_basil lemon_basil thai_basil holy_basil cinnamon_basil malabar_spinach tree_spinach water_spinach leaf_celery "
        "ethiopian_kale catalogna chinese_cabbage dill coriander chervil thyme lemon_thyme lavender scented_geranium mint spearmint peppermint ginger_mint "
        "japanese_mint water_mint horsemint hyssop rosemary fruit_sage pineapple_sage oregano savory winter_savory chives garlic_chives cress sea_kale",
    ("kolen", "heads"): "cabbage red_cabbage savoy_cabbage pointed_cabbage cauliflower romanesco",
    ("knollen", "tubers"): "potato oca ulluco mashua jerusalem_artichoke sweet_potato taro kohlrabi celeriac turnip woodland_sunflower swede",
    ("wortels", "roots"): "carrot parsnip daikon hamburg_parsley salsify white_salsify root_chervil beetroot sugar_beet",
    ("radijzen", "radishes"): "radish", ("bollen", "bulbs"): "garlic onion onion_seed red_onion shallot fennel sand_leek",
    ("peulen", "pods"): "pea snow_pea sugar_snap green_bean runner_bean yardlong_bean broad_bean okra lablab winged_bean rat_tail_radish marrowfat_pea",
    ("bonen", "beans"): "dry_bean edamame lima_bean tepary_bean cowpea", ("zaden", "seeds"): "chickpea lentil sunflower quinoa grain_amaranth lupin flax chia "
        "rice wheat durum_wheat spelt emmer barley oat rye foxtail_millet buckwheat breadseed_poppy mustard grass_pea",
    ("stengels", "stalks"): "celery cardoon rhubarb asparagus celtuce leek welsh_onion spring_onion", ("kolven", "cobs"): "sweet_corn popcorn",
    ("bessen", "berries"): "blueberry honeyberry saskatoon redcurrant blackcurrant gooseberry goji sea_buckthorn elaeagnus cranberry kiwiberry",
    ("druiven", "grapes"): "grape", ("noten", "nuts"): "walnut hazelnut almond sweet_chestnut", ("bramen", "blackberries"): "blackberry",
    ("frambozen", "raspberries"): "raspberry black_raspberry", ("spruiten", "sprouts"): "brussels_sprouts kalettes", ("lofkroppen", "heads"): "chicory",
    ("roosjes", "florets"): "broccoli sprouting_broccoli cime_di_rapa", ("hopbellen", "hop cones"): "hop", ("bloemknoppen", "flower buds"): "artichoke",
    ("aardbeien", "strawberries"): "strawberry alpine_strawberry musk_strawberry beach_strawberry virginia_strawberry apricot_strawberry",
}
PART = {crop: names for names, crops in PARTS.items() for crop in crops.split()}

# Type of the variety, before the colour and size in the list.
TYPES = {
    "cherry": ("kerstomaat", "cherry tomato"), "small": ("kleine ronde tomaat", "small round tomato"), "round": ("middelgrote tomaat", "medium-sized tomato"),
    "beef": ("vleestomaat", "beefsteak tomato"), "plum": ("pruimtomaat", "plum tomato"), "baby_plum": ("kleine langwerpige tomaat", "small elongated tomato"),
    "stuffing": ("vultomaat", "stuffing tomato"), "wild_tomato": ("wild tomaatje", "wild tomato"),
    "june": ("eenmaal dragende aardbei", "summer strawberry"), "ever": ("doordragende aardbei", "everbearing strawberry"), "strawberry": ("aardbei", "strawberry"),
    "pine": ("lichte ananasaardbei", "pale pineberry"), "outdoor_grape": ("druif voor buiten", "outdoor grape"), "glass_grape": ("druif voor de kas", "greenhouse grape"),
    "seedless": ("pitloze druif", "seedless grape"),
    "bush_bean": ("stamboon", "bush bean"), "pole_bean": ("stokboon", "pole bean"), "bush_flat": ("stamsnijboon", "bush flat bean"),
    "pole_flat": ("stoksnijboon", "pole flat bean"), "pole_romano": ("stokspekboon", "pole romano bean"), "fine_bean": ("fijne stamboon (haricot vert)", "fine bush bean (haricot vert)"),
    "bush_dry": ("lage droogboon", "bush dry bean"), "pole_dry": ("klimmende droogboon", "climbing dry bean"), "bush_runner": ("lage pronkboon", "dwarf runner bean"),
    "pole_runner": ("klimmende pronkboon", "climbing runner bean"), "bush_pea": ("lage doperwt", "dwarf pea"), "tall_pea": ("hoge doperwt (rijserwt)", "tall climbing pea"),
    "hardneck": ("hardneck-knoflook met bloeistengel", "hardneck garlic"), "summer_carrot": ("zomerwortel", "summer carrot"), "winter_carrot": ("winterwortel", "winter carrot"),
    "autumn_raspberry": ("herfstframboos", "autumn raspberry"), "summer_raspberry": ("zomerframboos", "summer raspberry"),
    "thornless": ("doornloze braam", "thornless blackberry"), "cantaloupe": ("cantaloupemeloen", "cantaloupe melon"), "winter_melon": ("wintermeloen", "winter melon"),
    "snack": ("snackkomkommer", "snack cucumber"), "round_radish": ("ronde radijs", "round radish"), "long_radish": ("langwerpige radijs", "long radish"),
    "loose_leaf": ("pluksla", "loose-leaf lettuce"), "curly": ("krulsla", "curly lettuce"), "leaf_mix": ("mengsel van bladsla", "salad leaf mix"),
    "adjuma": ("adjuma-type", "adjuma type"), "overwinter": ("ui om te overwinteren", "overwintering onion"), "large_onion": ("grote ui", "large onion"),
    "winter_cauliflower": ("winterbloemkool", "winter cauliflower"), "autumn_cauliflower": ("herfstbloemkool", "autumn cauliflower"),
    "hull_less": ("pompoen met pitten zonder schil", "hull-less seed pumpkin"), "smooth_leaf": ("glad blad", "flat leaf"), "tomato_pepper": ("tomaatpaprika", "tomato-shaped pepper"),
    "round_beet": ("ronde biet", "round beet"), "long_beet": ("lange biet", "long beet"), "pole": ("klimmend", "climbing"), "bush": ("laag blijvend", "dwarf"),
    "mini": ("mini-uitvoering", "mini type"), "dwarf_tree": ("dwergboompje", "dwarf tree"), "": ("", ""),
}
LABELS = {  # shorter than the name of the crop
    "habanero": ("Habanero", "Habanero"), "tabasco_pepper": ("Tabascopeper", "Tabasco pepper"), "runner_bean": ("Pronkboon", "Runner bean"),
    "woodland_sunflower": ("Zonnewortel", "Sunroot"),
}
CLIMBERS = {"pea", "snow_pea", "sugar_snap", "green_bean", "dry_bean", "runner_bean"}
SUPERHOT = ("Extreem heet: draag handschoenen bij het oogsten en snijden, wrijf niet in je ogen en houd de vruchten weg bij kinderen en huisdieren.",
            "Extremely hot: wear gloves when picking and cutting, do not rub your eyes and keep the fruits away from children and pets.")


def number(value: float, nl: bool) -> str:
    text = f"{value:,.1f}".removesuffix(".0")
    return text.translate(str.maketrans(",.", ".,")) if nl else text


def span(value: str, unit: str, nl: bool) -> str:
    """Write 300-500 as "300 tot 500 g", and heavy ones in kilos."""
    low, high = (float(part) for part in value.split("-"))
    if unit == "g" and high >= 1000:
        low, high, unit = low / 1000, high / 1000, "kg"
    if low == high:
        return f"{'ongeveer' if nl else 'about'} {number(low, nl)} {unit}".strip()
    return f"{number(low, nl)} {'tot' if nl else 'to'} {number(high, nl)} {unit}".strip()


def join(items: list[str], nl: bool) -> str:
    if len(items) < 2:
        return "".join(items)
    return f"{', '.join(items[:-1])} {'en' if nl else 'and'} {items[-1]}"


def upper(text: str) -> str:
    return text[:1].upper() + text[1:]


def adjective(colour: str) -> str:
    """Return the Dutch colour as it stands before "schil": geel becomes gele."""
    for end, new in (("geel", "gele"), ("rood", "rode"), ("wit", "witte"), ("roze", "roze"), ("oranje", "oranje"), ("crème", "crème")):
        if colour.endswith(end):
            return colour.removesuffix(end) + new
    return colour + "e"


def heat(facts: dict[str, str]) -> int:
    """Return 0 (unknown) or 1 (mild) to 4 (extremely hot)."""
    if "shu" in facts:
        top = int(facts["shu"].split("-")[1])
        return 1 if top <= 2500 else 2 if top <= 30000 else 3 if top < 300000 else 4
    return int(facts.get("heat", 0))


HEATS = {1: ("mild", "mild"), 2: ("matig heet", "medium hot"), 3: ("heet", "hot"), 4: ("extreem heet", "extremely hot")}


def type_line(crop: str, kind: str, facts: dict[str, str], lang: int) -> str:
    """Return the short line in the list, e.g. "vleestomaat, geel en rood, 300 tot 500 g"."""
    nl = lang == 0
    parts = [TYPES[kind][lang]]
    if "time" in facts and crop == "potato":
        parts.append(TIMES[facts["time"]][lang])
    if "cook" in facts:
        parts.append({"w": ("vastkokend", "waxy"), "a": ("vrij vastkokend", "all-round"), "f": ("kruimig", "floury")}[facts["cook"]][lang])
    if "col" in facts:
        parts.append(join([COLOURS[c] if nl else c for c in facts["col"].split("+")], nl))
    if "skin" in facts:
        parts.append(f"schil {COLOURS[facts['skin']]}" if nl else f"{facts['skin']} skin")
    if "flesh" in facts:
        parts.append(f"vlees {COLOURS[facts['flesh']]}" if nl else f"{facts['flesh']} flesh")
    if level := heat(facts):
        parts.append(HEATS[level][lang])
    if "g" in facts:
        parts.append(span(facts["g"], "g", nl))
    if "scent" in facts:
        parts.append(f"geur van {SCENTS[facts['scent']][lang]}" if nl else f"{SCENTS[facts['scent']][lang]} scent")
    if "sex" in facts:
        parts.append({"f": ("vrouwelijke plant", "female plant"), "m": ("mannelijke plant", "male plant"), "s": ("zelfbestuivend", "self-fertile")}[facts["sex"]][lang])
    parts = [p for p in parts if p]
    if len(parts) < 2 and "time" in facts and crop != "potato":
        parts.append(f"{TIMES[facts['time']][lang]} ras" if nl else f"{TIMES[facts['time']][lang]} variety")
    if len(parts) < 2 and "land" in facts:
        parts.append(f"{LANDS[facts['land']][lang]} ras" if nl else f"{LANDS[facts['land']][lang]} variety")
    if not parts and "taste" in facts:
        parts.append(join([TASTES[t][lang] for t in facts["taste"].split("+")], nl))
    return ", ".join(parts)


def about(crop: str, label: str, facts: dict[str, str], lang: int, turn: int) -> str:
    """Describe what makes this variety different, in full sentences."""
    nl = lang == 0
    part = PART.get(crop, ("vruchten", "fruits"))[lang]
    out = []

    def say(dutch: str, english: str) -> None:
        out.append(dutch if nl else english)

    land = LANDS[facts["land"]] if "land" in facts else None
    year = facts.get("year")
    if land or year:
        dutch = f"Een {land[0]} ras" if land else "Een ras"
        article = "An" if land and land[1][0] in "AEIOU" and land[1] != "Ukrainian" else "A"
        english = f"{article} {land[1]} variety" if land else "A variety"
        if year and int(year) < 1900:
            say(f"{dutch.replace('Een ', 'Een oud ', 1)}, bekend sinds {year}.", f"An old {english.split(' ', 1)[1]}, known since {year}.")
        elif year:
            say(f"{dutch} uit {year}.", f"{english} from {year}.")
        else:
            say(f"{dutch}.", f"{english}.")
    look_nl, look_en = [], []
    if "col" in facts:
        colours = facts["col"].split("+")
        look_nl.append(f"zijn {join([COLOURS[c] for c in colours], True)}")
        look_en.append(f"are {join(colours, False)}")
    if "g" in facts:
        look_nl.append(f"wegen {span(facts['g'], 'g', True)}")
        look_en.append(f"weigh {span(facts['g'], 'g', False)}")
    if "len" in facts:
        look_nl.append(f"worden {span(facts['len'], 'cm', True)} lang")
        look_en.append(f"grow {span(facts['len'], 'cm', False)} long")
    elif "dia" in facts:
        look_nl.append(f"worden {span(facts['dia'], 'cm', True)} breed")
        look_en.append(f"grow {span(facts['dia'], 'cm', False)} across")
    if look_nl:
        say(f"De {part} {join(look_nl, True)}.", f"The {part} {join(look_en, False)}.")
    if "skin" in facts or "flesh" in facts:
        bits = [(f"een {adjective(COLOURS[facts['skin']])} schil", f"{facts['skin']} skin")] if "skin" in facts else []
        bits += [(f"{COLOURS[facts['flesh']]} vlees", f"{facts['flesh']} flesh")] if "flesh" in facts else []
        say(f"De knollen hebben {join([b[0] for b in bits], True)}.", f"The tubers have {join([b[1] for b in bits], False)}.")
    if level := heat(facts):
        scale = f" ({span(facts['shu'], '', nl).strip()} Scoville)" if "shu" in facts else ""
        say(f"Scherpte: {HEATS[level][0]}{scale}.", f"Heat: {HEATS[level][1]}{scale}.")
    tastes = facts["taste"].split("+") if "taste" in facts else []
    if len(tastes) == 1:
        say(f"De smaak is {TASTES[tastes[0]][0]}.", f"The flavour is {TASTES[tastes[0]][1]}.")
    if "scent" in facts:
        scent = SCENTS[facts["scent"]]
        say(f"Wrijf over het blad en je ruikt {scent[0]}.", f"Rub the leaves and you smell {scent[1]}.")
    if facts.get("sex") == "m":
        say("Deze plant geeft zelf geen vruchten, maar bestuift de vrouwelijke planten in de buurt.", "This plant bears no fruit itself, but pollinates the female plants nearby.")
    elif facts.get("sex") == "f":
        say("Zet er een mannelijke plant bij, anders komen er geen vruchten.", "Plant a male nearby, otherwise there will be no fruit.")
    elif facts.get("sex") == "s":
        say("Eén plant is genoeg voor vruchten.", "One plant is enough for fruit.")
    if crop in CLIMBERS and "habit" in facts:
        if facts["habit"] == "i":
            say("De plant klimt: geef stokken, rijshout of een net.", "The plant climbs: give it canes, pea sticks or a net.")
        else:
            say("De plant blijft laag en heeft geen hoge stokken nodig.", "The plant stays low and needs no tall canes.")
    elif crop in ("pumpkin", "butternut", "courgette") and facts.get("habit") == "d":
        say("De plant rankt nauwelijks, handig in een kleinere tuin.", "The plant hardly trails, handy in a smaller garden.")
    if "time" in facts and crop != "potato":
        early = facts["time"] == "early"
        say("Je kunt er vroeg van oogsten." if early else "De oogst valt vrij laat.", "It crops early." if early else "It crops fairly late.")
    good_nl, good_en = [], []
    for key, dutch, english in (("prod", "draagt rijk", "crops heavily"), ("keep", "is lang te bewaren", "stores well"), ("cold", "kan goed tegen kou", "copes well with cold")):
        if key in facts:
            good_nl.append(dutch)
            good_en.append(english)
    if good_nl:
        opening = (("Dit ras", "This variety"), ("Het ras", "The variety"), (f"'{label}'", f"'{label}'"))[turn % 3]
        say(f"{opening[0]} {join(good_nl, True)}.", f"{opening[1]} {join(good_en, False)}.")
    if "res" in facts:
        against = facts["res"].split("+")
        say(f"Het heeft een goede weerstand tegen {join([RESIST[r][0] for r in against], True)}.", f"It has good resistance to {join([RESIST[r][1] for r in against], False)}.")
    if "gh" in facts:
        say("Het liefst groeit dit ras in een kas of tunnel.", "It prefers a greenhouse or tunnel.")
    elif "out" in facts:
        say("Ook buiten in de volle grond doet dit ras het goed.", "It also does well outdoors in open ground.")
    if "pot" in facts:
        say("Geschikt voor een ruime pot.", "Suitable for a roomy pot.")
    if "use" in facts:
        wanted = [u for u in facts["use"].split("+") if u != "deco"]
        if wanted:
            say(f"Vooral geschikt {join([USES[u][0] for u in wanted], True)}." if wanted != ["carve"] else "Vooral geschikt om uit te hollen.",
                f"Especially good {join([USES[u][1] for u in wanted], False)}.")
        if "deco" in facts["use"].split("+"):
            say("Ook mooi om naar te kijken.", "Pretty to look at as well.")
    if "f1" in facts:
        say("F1-hybride: koop elk jaar nieuw zaad, want eigen zaad geeft andere planten.", "F1 hybrid: buy new seed every year, as saved seed gives different plants.")
    if facts.get("ease") == "1" and len(out) < 5:
        say("Makkelijk, ook als je net begint.", "Easy, even if you are just starting out.")
    elif facts.get("ease") == "3":
        say("Vraagt wat meer ervaring.", "Needs a bit more experience.")
    if not out:
        say("Van dit ras hebben we nog geen bijzondere kenmerken. De teeltinfo hieronder geldt ook hiervoor.",
            "We have no special features for this variety yet. The growing info below applies to it too.")
    return " ".join(out)


def varieties(lines: list[str], crops: dict[str, dict], taken: dict[str, set[str]]) -> dict[str, list[dict]]:
    """Return the varieties per crop. `taken` holds the names per crop that already exist."""
    from gen_guide import EARLY, HABIT, POTATO_DISHES, COOK, TOMATO_COOKING, TOMATO_DISHES, both, months, slug

    kitchen = {"cherry": "c", "small": "r", "round": "r", "beef": "b", "plum": "p", "baby_plum": "c", "stuffing": "s", "wild_tomato": "c"}
    out: dict[str, list[dict]] = {}
    for turn, line in enumerate(lines):
        crop, name, aliases, kind, sow, harvest, raw = line.split("|")
        if slug(name) in taken.get(crop, ()):
            continue
        facts = dict(item.split("=") for item in raw.split(";") if item)
        own = crops[crop]
        label = LABELS.get(crop) or tuple(own["name"][lang].split(" (")[0] for lang in ("nl", "en"))
        entry: dict = {
            "id": f"{crop}_{slug(name)}", "name": both(f"{label[0]} '{name}'", f"{label[1]} '{name}'"),
            "type": both(type_line(crop, kind, facts, 0), type_line(crop, kind, facts, 1)),
        }
        # Sow within the months of the crop; for sets, tubers and bushes these are planting months.
        wanted = set(months(sow))
        actions = [a for a in ("sow_indoors", "sow_outdoors") if own[a]] or ["plant_out"]
        chosen = {a: [m for m in own[a] if m in wanted] for a in actions}
        if any(chosen.values()) and not (len(actions) == 1 and not chosen[actions[0]]):
            entry.update({a: m for a, m in chosen.items() if m != own[a]})
        if harvest and months(harvest) != own["harvest"]:
            entry["harvest"] = months(harvest)
        tips = {"about": both(about(crop, name, facts, 0, turn), about(crop, name, facts, 1, turn))}
        tastes = facts.get("taste", "").split("+")
        if len(tastes) > 1:
            tips["taste"] = both(*(upper(join([TASTES[t][lang] for t in tastes], lang == 0)) + "." for lang in (0, 1)))
        if crop == "tomato":
            if facts.get("habit") == "d":
                tips["care"] = both(f"{HABIT['d'][0]} Houd het blad droog en haal de onderste bladeren weg tegen phytophthora.",
                                    f"{HABIT['d'][1]} Keep the leaves dry and remove the lowest ones to prevent blight.")
                entry["spacing_cm"] = 50
            if kind in kitchen:
                cat = kitchen[kind]
                tips["cooking"] = both(*TOMATO_COOKING[cat])
                tips["dishes"] = both(*TOMATO_DISHES[cat][turn % len(TOMATO_DISHES[cat])])
        if crop == "potato":
            tips["caution"] = both("Eet geen groene aardappelen, kiemen of loof: die bevatten giftig solanine. Bewaar knollen donker.",
                                   "Do not eat green potatoes, sprouts or foliage: they contain toxic solanine. Store tubers in the dark.")
            if "time" in facts:
                _, _, plant, dig, days = EARLY[{"early": 1, "mid": 2}.get(facts["time"], 3)]
                entry.update(plant_out=plant, harvest=dig, days_to_harvest=days)
            if "cook" in facts:
                _, _, t_nl, t_en, c_nl, c_en = COOK[facts["cook"]]
                tips["cooking"] = both(c_nl, c_en)
                tips["dishes"] = both(*POTATO_DISHES[facts["cook"]][turn % 3])
                tips.setdefault("taste", both(t_nl, t_en))
        if heat(facts) == 4:
            tips["caution"] = both(*SUPERHOT)
        entry["tips"] = tips
        entry["aliases"] = [a for a in aliases.split(";") if a]
        out.setdefault(crop, []).append(entry)
    return out


def write(path, items: dict[str, list[dict]]) -> None:
    """Write one variety per line: small on disk, and readable in a diff."""
    dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(",", ":"))  # noqa: E731
    body = ",\n".join(f"{dump(crop)}:[\n" + ",\n".join(map(dump, rows)) + "]" for crop, rows in items.items())
    path.write_text("{\n" + body + "}\n", encoding="utf-8")
