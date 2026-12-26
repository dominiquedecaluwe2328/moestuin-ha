"""French and German for the sentences that gen_varieties.py builds from facts.

translate() takes such an English text apart again: into sentences, or into the parts of the
short line in the list. It returns None for a text it does not know completely.
"""

from __future__ import annotations

from collections.abc import Callable
import re

Pair = tuple[str, str]  # French, German

COLOURS: dict[str, Pair] = {
    "dark red": ("rouge foncé", "dunkelrot"), "red": ("rouge", "rot"), "orange-red": ("rouge orangé", "orangerot"),
    "red-brown": ("brun-rouge", "rotbraun"), "purple-red": ("rouge violacé", "purpurrot"), "brown": ("brun", "braun"),
    "golden yellow": ("jaune d'or", "goldgelb"), "yellow": ("jaune", "gelb"), "light yellow": ("jaune clair", "hellgelb"),
    "yellow-green": ("vert-jaune", "gelbgrün"), "orange-yellow": ("jaune orangé", "orangegelb"), "orange": ("orange", "orange"),
    "dark purple": ("violet foncé", "dunkelviolett"), "purple": ("violet", "violett"), "light green": ("vert clair", "hellgrün"),
    "dark green": ("vert foncé", "dunkelgrün"), "blue-green": ("bleu-vert", "blaugrün"), "blue-grey": ("gris-bleu", "blaugrau"),
    "cream": ("crème", "cremefarben"), "salmon": ("rose saumon", "lachsfarben"), "black": ("noir", "schwarz"), "white": ("blanc", "weiß"),
    "pink": ("rose", "rosa"), "green": ("vert", "grün"), "blue": ("bleu", "blau"), "grey": ("gris", "grau"),
}
TASTES: dict[str, Pair] = {
    "sweet": ("sucré", "süß"), "tangy": ("acidulé", "säuerlich-frisch"), "fruity": ("fruité", "fruchtig"), "aromatic": ("aromatique", "aromatisch"),
    "nutty": ("de noisette", "nussig"), "mild": ("doux", "mild"), "spicy": ("épicé", "würzig"), "peppery": ("poivré", "pfeffrig"),
    "juicy": ("juteux", "saftig"), "slightly bitter": ("légèrement amer", "leicht bitter"), "creamy": ("crémeux", "cremig"),
    "citrusy": ("citronné", "zitronig"), "smoky": ("fumé", "rauchig"),
}
USES: dict[str, Pair] = {
    "for sauce": ("pour les sauces", "für Soße"), "for drying": ("pour le séchage", "zum Trocknen"),
    "for pickling": ("pour les conserves", "zum Einlegen"), "for stuffing": ("à farcir", "zum Füllen"),
    "raw or in salads": ("cru ou en salade", "roh oder im Salat"), "for soup": ("pour la soupe", "für Suppe"), "for frying": ("à poêler", "zum Braten"),
    "for grilling": ("pour le gril", "zum Grillen"), "for mash": ("pour la purée", "für Püree"), "for juice": ("pour le jus", "für Saft"),
    "for jam": ("pour la confiture", "für Marmelade"), "for wine": ("pour le vin", "für Wein"), "for freezing": ("pour la congélation", "zum Einfrieren"),
    "for carving": ("à creuser et à décorer", "zum Aushöhlen"),
}
LANDS: dict[str, Pair] = {  # as they stand before or after "variety"
    "Russian": ("russe", "russische"), "Ukrainian": ("ukrainienne", "ukrainische"), "Italian": ("italienne", "italienische"),
    "French": ("française", "französische"), "Spanish": ("espagnole", "spanische"), "Portuguese": ("portugaise", "portugiesische"),
    "German": ("allemande", "deutsche"), "Dutch": ("néerlandaise", "niederländische"), "Belgian": ("belge", "belgische"),
    "British": ("britannique", "britische"), "American": ("américaine", "amerikanische"), "Mexican": ("mexicaine", "mexikanische"),
    "Peruvian": ("péruvienne", "peruanische"), "Brazilian": ("brésilienne", "brasilianische"), "Japanese": ("japonaise", "japanische"),
    "Chinese": ("chinoise", "chinesische"), "Hungarian": ("hongroise", "ungarische"), "Bulgarian": ("bulgare", "bulgarische"),
    "Turkish": ("turque", "türkische"), "Greek": ("grecque", "griechische"), "Polish": ("polonaise", "polnische"), "Czech": ("tchèque", "tschechische"),
    "Indian": ("indienne", "indische"), "Thai": ("thaïlandaise", "thailändische"), "Korean": ("coréenne", "koreanische"),
    "Austrian": ("autrichienne", "österreichische"), "Swiss": ("suisse", "Schweizer"), "Danish": ("danoise", "dänische"),
    "Swedish": ("suédoise", "schwedische"), "Norwegian": ("norvégienne", "norwegische"), "Finnish": ("finlandaise", "finnische"),
    "Croatian": ("croate", "kroatische"), "Romanian": ("roumaine", "rumänische"), "Georgian": ("géorgienne", "georgische"),
    "Jamaican": ("jamaïcaine", "jamaikanische"), "Trinidadian": ("de Trinité", "trinidadische"), "Surinamese": ("surinamaise", "surinamische"),
    "Bolivian": ("bolivienne", "bolivianische"), "Chilean": ("chilienne", "chilenische"), "Canadian": ("canadienne", "kanadische"),
    "Australian": ("australienne", "australische"), "South African": ("sud-africaine", "südafrikanische"), "Estonian": ("estonienne", "estnische"),
    "Latvian": ("lettone", "lettische"), "Lithuanian": ("lituanienne", "litauische"), "Armenian": ("arménienne", "armenische"),
    "Iranian": ("iranienne", "iranische"), "Syrian": ("syrienne", "syrische"), "Egyptian": ("égyptienne", "ägyptische"),
    "Cuban": ("cubaine", "kubanische"), "Ecuadorian": ("équatorienne", "ecuadorianische"), "Colombian": ("colombienne", "kolumbianische"),
    "Slovenian": ("slovène", "slowenische"), "Serbian": ("serbe", "serbische"),
}
SCENTS: dict[str, Pair] = {
    "mandarin": ("la mandarine", "Mandarine"), "melon": ("le melon", "Melone"), "lemon": ("le citron", "Zitrone"), "banana": ("la banane", "Banane"),
    "strawberry": ("la fraise", "Erdbeere"), "pineapple": ("l'ananas", "Ananas"), "apple and lemon": ("la pomme et le citron", "Apfel und Zitrone"),
    "basil": ("le basilic", "Basilikum"), "berries": ("les baies", "Beeren"), "lime": ("le citron vert", "Limette"), "ginger": ("le gingembre", "Ingwer"),
    "hazelnut": ("la noisette", "Haselnuss"), "rose": ("la rose", "Rose"), "orange": ("l'orange", "Orange"), "carrot": ("la carotte", "Möhre"),
}
PARTS: dict[str, Pair] = {
    "leaves": ("Feuilles", "Blätter"), "heads": ("Têtes", "Köpfe"), "tubers": ("Tubercules", "Knollen"), "roots": ("Racines", "Wurzeln"),
    "radishes": ("Radis", "Radieschen"), "bulbs": ("Bulbes", "Zwiebeln"), "pods": ("Cosses", "Hülsen"), "beans": ("Haricots", "Bohnen"),
    "seeds": ("Graines", "Samen"), "stalks": ("Tiges", "Stangen"), "cobs": ("Épis", "Kolben"), "berries": ("Baies", "Beeren"),
    "grapes": ("Raisins", "Trauben"), "nuts": ("Noix", "Nüsse"), "blackberries": ("Mûres", "Brombeeren"), "raspberries": ("Framboises", "Himbeeren"),
    "sprouts": ("Choux", "Röschen"), "florets": ("Bouquets", "Röschen"), "hop cones": ("Cônes de houblon", "Hopfendolden"),
    "flower buds": ("Boutons floraux", "Blütenknospen"), "strawberries": ("Fraises", "Erdbeeren"), "fruits": ("Fruits", "Früchte"),
}
HEATS: dict[str, Pair] = {
    "mild": ("doux", "mild"), "medium hot": ("moyennement piquant", "mittelscharf"), "hot": ("piquant", "scharf"),
    "extremely hot": ("extrêmement piquant", "extrem scharf"),
}
RESIST: dict[str, Pair] = {
    "late blight": ("au mildiou", "Kraut- und Braunfäule"), "mildew": ("à l'oïdium", "Mehltau"), "bolting": ("à la montée en graines", "Schossen"),
}
GOOD: dict[str, Pair] = {
    "crops heavily": ("produit beaucoup", "trägt reich"), "stores well": ("se conserve bien", "ist lange haltbar"),
    "copes well with cold": ("supporte bien le froid", "verträgt Kälte gut"),
}
TYPES: dict[str, Pair] = {
    "cherry tomato": ("tomate cerise", "Kirschtomate"), "small round tomato": ("petite tomate ronde", "kleine runde Tomate"),
    "medium-sized tomato": ("tomate moyenne", "mittelgroße Tomate"), "beefsteak tomato": ("tomate charnue", "Fleischtomate"),
    "plum tomato": ("tomate allongée", "Eiertomate"), "small elongated tomato": ("petite tomate allongée", "kleine längliche Tomate"),
    "stuffing tomato": ("tomate à farcir", "Tomate zum Füllen"), "wild tomato": ("tomate sauvage", "Wildtomate"),
    "summer strawberry": ("fraise non remontante", "einmal tragende Erdbeere"), "everbearing strawberry": ("fraise remontante", "mehrmals tragende Erdbeere"),
    "strawberry": ("fraise", "Erdbeere"), "pale pineberry": ("fraise ananas pâle", "helle Ananaserdbeere"),
    "outdoor grape": ("raisin de plein air", "Freilandtraube"), "greenhouse grape": ("raisin de serre", "Traube fürs Gewächshaus"),
    "seedless grape": ("raisin sans pépins", "kernlose Traube"), "bush bean": ("haricot nain", "Buschbohne"), "pole bean": ("haricot à rames", "Stangenbohne"),
    "bush flat bean": ("haricot plat nain", "flache Buschbohne"), "pole flat bean": ("haricot plat à rames", "flache Stangenbohne"),
    "pole romano bean": ("haricot coco plat à rames", "breite Stangenbohne"), "fine bush bean (haricot vert)": ("haricot vert fin nain", "feine Buschbohne"),
    "bush dry bean": ("haricot sec nain", "niedrige Trockenbohne"), "climbing dry bean": ("haricot sec grimpant", "kletternde Trockenbohne"),
    "dwarf runner bean": ("haricot d'Espagne nain", "niedrige Feuerbohne"), "climbing runner bean": ("haricot d'Espagne grimpant", "kletternde Feuerbohne"),
    "dwarf pea": ("petit pois nain", "niedrige Erbse"), "tall climbing pea": ("petit pois à rames", "hohe Reisererbse"),
    "hardneck garlic": ("ail à tige florale", "Hartneck-Knoblauch"), "summer carrot": ("carotte d'été", "Sommermöhre"), "winter carrot": ("carotte d'hiver", "Wintermöhre"),
    "autumn raspberry": ("framboise d'automne", "Herbsthimbeere"), "summer raspberry": ("framboise d'été", "Sommerhimbeere"),
    "thornless blackberry": ("mûre sans épines", "dornenlose Brombeere"), "cantaloupe melon": ("melon cantaloup", "Cantaloupe-Melone"),
    "winter melon": ("melon d'hiver", "Wintermelone"), "snack cucumber": ("mini-concombre", "Snackgurke"), "round radish": ("radis rond", "rundes Radieschen"),
    "long radish": ("radis long", "längliches Radieschen"), "loose-leaf lettuce": ("laitue à couper", "Pflücksalat"), "curly lettuce": ("laitue frisée", "Krauser Salat"),
    "salad leaf mix": ("mélange de jeunes salades", "Blattsalatmischung"), "adjuma type": ("type adjuma", "Adjuma-Typ"),
    "overwintering onion": ("oignon à hiverner", "Winterzwiebel"), "large onion": ("gros oignon", "große Zwiebel"),
    "winter cauliflower": ("chou-fleur d'hiver", "Winterblumenkohl"), "autumn cauliflower": ("chou-fleur d'automne", "Herbstblumenkohl"),
    "hull-less seed pumpkin": ("courge à graines nues", "Kürbis mit schalenlosen Kernen"), "flat leaf": ("feuille plate", "glattes Blatt"),
    "tomato-shaped pepper": ("poivron-tomate", "Tomatenpaprika"), "round beet": ("betterave ronde", "runde Bete"), "long beet": ("betterave longue", "lange Bete"),
    "climbing": ("grimpant", "kletternd"), "dwarf": ("nain", "niedrig"), "mini type": ("type mini", "Mini-Typ"), "dwarf tree": ("arbre nain", "Zwergbaum"),
    "waxy": ("chair ferme", "festkochend"), "all-round": ("chair assez ferme", "vorwiegend festkochend"), "floury": ("farineuse", "mehlig"),
    "very early": ("très précoce", "sehr früh"), "early": ("précoce", "früh"), "mid-season": ("demi-précoce", "mittelfrüh"), "second early": ("demi-précoce", "mittelfrüh"),
    "maincrop": ("tardive", "spät"), "late": ("tardive", "spät"), "early variety": ("variété précoce", "frühe Sorte"),
    "mid-season variety": ("variété demi-précoce", "mittelfrühe Sorte"), "late variety": ("variété tardive", "späte Sorte"),
    "female plant": ("plante femelle", "weibliche Pflanze"), "male plant": ("plante mâle", "männliche Pflanze"), "self-fertile": ("autofertile", "selbstfruchtbar"),
}
FIXED: dict[str, Pair] = {
    "This plant bears no fruit itself, but pollinates the female plants nearby.":
        ("Cette plante ne donne pas de fruits, mais pollinise les plantes femelles proches.",
         "Diese Pflanze trägt selbst keine Früchte, bestäubt aber die weiblichen Pflanzen in der Nähe."),
    "Plant a male nearby, otherwise there will be no fruit.":
        ("Plantez un pied mâle à proximité, sinon il n'y aura pas de fruits.", "Pflanze eine männliche Pflanze in die Nähe, sonst gibt es keine Früchte."),
    "One plant is enough for fruit.": ("Une seule plante suffit pour avoir des fruits.", "Eine Pflanze genügt für Früchte."),
    "The plant climbs: give it canes, pea sticks or a net.":
        ("La plante grimpe : donnez-lui des tuteurs, des branchages ou un filet.", "Die Pflanze klettert: gib ihr Stangen, Reiser oder ein Netz."),
    "The plant stays low and needs no tall canes.": ("La plante reste basse et n'a pas besoin de hauts tuteurs.", "Die Pflanze bleibt niedrig und braucht keine hohen Stangen."),
    "The plant hardly trails, handy in a smaller garden.":
        ("La plante court très peu, pratique dans un petit jardin.", "Die Pflanze rankt kaum, praktisch in einem kleineren Garten."),
    "It crops early.": ("La récolte est précoce.", "Die Ernte beginnt früh."),
    "It crops fairly late.": ("La récolte est assez tardive.", "Die Ernte kommt ziemlich spät."),
    "It prefers a greenhouse or tunnel.": ("Cette variété préfère une serre ou un tunnel.", "Diese Sorte wächst am liebsten im Gewächshaus oder Tunnel."),
    "It also does well outdoors in open ground.": ("Elle réussit aussi dehors, en pleine terre.", "Auch draußen im Freiland gedeiht sie gut."),
    "Suitable for a roomy pot.": ("Convient à un grand pot.", "Geeignet für einen großen Topf."),
    "Pretty to look at as well.": ("Jolie à regarder aussi.", "Auch hübsch anzusehen."),
    "F1 hybrid: buy new seed every year, as saved seed gives different plants.":
        ("Hybride F1 : achetez de nouvelles graines chaque année, car vos propres graines donnent des plantes différentes.",
         "F1-Hybride: Kaufe jedes Jahr neues Saatgut, denn eigenes Saatgut ergibt andere Pflanzen."),
    "Easy, even if you are just starting out.": ("Facile, même si vous débutez.", "Einfach, auch wenn du gerade erst anfängst."),
    "Needs a bit more experience.": ("Demande un peu plus d'expérience.", "Braucht etwas mehr Erfahrung."),
    "We have no special features for this variety yet.":
        ("Nous n'avons pas encore de particularités pour cette variété.", "Zu dieser Sorte haben wir noch keine Besonderheiten."),
    "The growing info below applies to it too.": ("Les conseils de culture ci-dessous valent aussi pour elle.", "Die Anbautipps unten gelten auch für sie."),
}


def listed(text: str, table: dict[str, Pair]) -> Pair | None:
    """Translate a list such as "red, yellow and dark green" word for word."""
    if text in table:
        return table[text]
    items = re.split(r", | and ", text)
    if not all(item in table for item in items):
        return None
    return tuple(
        f"{', '.join(words[:-1])} {word} {words[-1]}"
        for word, words in zip(("et", "und"), zip(*(table[item] for item in items), strict=True), strict=True)
    )


def measure(text: str) -> Pair | None:
    """Translate "about 1.5 kg", "10 to 12 cm" or "about 1,000"."""
    if not (match := re.fullmatch(r"(about )?([\d.,]+)(?: to ([\d.,]+))?( \w+)?", text)):
        return None
    about, low, high, unit = match.groups()
    french, german = (
        [value.translate(marks) for value in (low, high) if value]
        for marks in (str.maketrans({",": "\u202f", ".": ","}), str.maketrans(",.", ".,"))
    )
    return (
        ("environ " if about else "") + " à ".join(french) + (unit or ""),
        ("etwa " if about else "") + " bis ".join(german) + (unit or ""),
    )


def looks(part: str, rest: str) -> Pair | None:
    """Translate "are red, weigh 300 to 500 g and grow 10 to 12 cm long"."""
    if part not in PARTS:
        return None
    french, german = [], []
    pattern = r"(are|weigh|grow) (.+?)(?=(?:, | and )(?:are|weigh|grow) |$)"
    if re.sub(pattern, "", rest).replace(" and ", "").replace(", ", ""):
        return None
    for verb, value in re.findall(pattern, rest):
        end = ("", "")
        if verb == "grow":
            value, _, direction = value.rpartition(" ")
            end = {"long": (" de long", " lang"), "across": (" de diamètre", " breit")}[direction]
        if (found := listed(value, COLOURS) if verb == "are" else measure(value)) is None:
            return None
        french.append({"are": "couleur ", "weigh": "", "grow": ""}[verb] + found[0] + end[0])
        german.append({"are": "sind ", "weigh": "wiegen ", "grow": "werden "}[verb] + found[1] + end[1])
    joined = german[0] if len(german) == 1 else f"{', '.join(german[:-1])} und {german[-1]}"
    return f"{PARTS[part][0]} : {', '.join(french)}.", f"Die {PARTS[part][1]} {joined}."


def tubers(text: str) -> Pair | None:
    """Translate "red skin and yellow flesh"."""
    french, german = [], []
    for bit in text.split(" and "):
        colour, _, part = bit.rpartition(" ")
        if colour not in COLOURS or part not in ("skin", "flesh"):
            return None
        french.append(f"{'peau' if part == 'skin' else 'chair'} {feminine(COLOURS[colour][0])}")
        german.append(f"{'Schale' if part == 'skin' else 'Fleisch'} {COLOURS[colour][1]}")
    return f"Tubercules : {', '.join(french)}.", f"Knollen: {', '.join(german)}."


def feminine(colour: str) -> str:
    """Return a single French colour as it stands after "peau" or "chair"."""
    return {"blanc": "blanche", "violet": "violette", "brun": "brune", "vert": "verte", "bleu": "bleue", "noir": "noire"}.get(colour, colour)


def _land(match: re.Match[str]) -> Pair | None:
    old, land, year, since = match["old"], (match["land"] or "").strip(), match["year"], match["since"]
    if land and land not in LANDS:
        return None
    french, german = LANDS[land] if land else ("", "")
    return (
        " ".join(filter(None, ["Une", "ancienne" if old else "", "variété", french])) + (f" de {year}" if year else "") + (f", connue depuis {since}" if since else "") + ".",
        " ".join(filter(None, ["Eine", "alte" if old else "", german, "Sorte"])) + (f" von {year}" if year else "") + (f", bekannt seit {since}" if since else "") + ".",
    )


def _heat(match: re.Match[str]) -> Pair | None:
    if match["level"] not in HEATS:
        return None
    french, german = HEATS[match["level"]]
    scale = measure(match["shu"]) if match["shu"] else None
    return (
        f"Force : {french}{f' ({scale[0]} Scoville)' if scale else ''}.",
        f"Schärfe: {german}{f' ({scale[1]} Scoville)' if scale else ''}.",
    )


def _good(match: re.Match[str]) -> Pair | None:
    if (found := listed(match["what"], GOOD)) is None:
        return None
    who = match["who"]
    french, german = {"This variety": ("Cette variété", "Diese Sorte"), "The variety": ("La variété", "Die Sorte")}.get(who, (who, who))
    return f"{french} {found[0]}.", f"{german} {found[1]}."


def _from(table: dict[str, Pair], french: str, german: str) -> Callable[[re.Match[str]], Pair | None]:
    """Return a translator for a sentence with one list in it."""

    def translate_list(match: re.Match[str]) -> Pair | None:
        found = listed(match["what"], table)
        return (french.format(found[0]), german.format(found[1])) if found else None

    return translate_list


SENTENCES: list[tuple[str, Callable[[re.Match[str]], Pair | None]]] = [
    (r"An? (?P<old>old )?(?P<land>[A-Z][A-Za-z ]+ )?variety(?: from (?P<year>\d+))?(?:, known since (?P<since>\d+))?\.", _land),
    (r"The tubers have (?P<what>.+)\.", lambda m: tubers(m["what"])),
    (r"The (?P<part>[a-z ]+?) (?P<rest>(?:are|weigh|grow) .+)\.", lambda m: looks(m["part"], m["rest"])),
    (r"Heat: (?P<level>[a-z ]+?)(?: \((?P<shu>.+) Scoville\))?\.", _heat),
    (r"The flavour is (?P<what>.+)\.", _from(TASTES, "Goût : {}.", "Der Geschmack ist {}.")),
    (r"Rub the leaves and you smell (?P<what>.+)\.", _from(SCENTS, "Froissez les feuilles : elles sentent {}.", "Reibe an den Blättern: Sie duften nach {}.")),
    (r"(?P<who>This variety|The variety|'.+') (?P<what>(?:crops|stores|copes) .+)\.", _good),
    (r"It has good resistance to (?P<what>.+)\.", _from(RESIST, "Elle résiste bien {}.", "Sie ist widerstandsfähig gegen {}.")),
    (r"Especially good (?P<what>.+)\.", _from(USES, "Usage : {}.", "Besonders gut {}.")),
]


def sentence(text: str) -> Pair | None:
    """Translate one sentence about a variety."""
    if text in FIXED:
        return FIXED[text]
    for pattern, form in SENTENCES:
        if match := re.fullmatch(pattern, text):
            return form(match)
    return None


def type_part(text: str) -> Pair | None:
    """Translate one part of the short line, e.g. "red and yellow" or "300 to 500 g"."""
    if found := TYPES.get(text) or HEATS.get(text) or measure(text) or listed(text, COLOURS) or listed(text, TASTES):
        return found
    first, _, last = text.rpartition(" ")
    if last == "scent" and first in SCENTS:
        return f"sent {SCENTS[first][0]}", f"Duft nach {SCENTS[first][1]}"
    if last == "variety" and first in LANDS:
        return f"variété {LANDS[first][0]}", f"{LANDS[first][1]} Sorte"
    if last in ("skin", "flesh") and first in COLOURS:
        return (f"{'peau' if last == 'skin' else 'chair'} {feminine(COLOURS[first][0])}", f"{'Schale' if last == 'skin' else 'Fleisch'} {COLOURS[first][1]}")
    return None


def _all(parts: list[str], form: Callable[[str], Pair | None], glue: str) -> Pair | None:
    found = [form(part) for part in parts]
    return tuple(glue.join(words) for words in zip(*found, strict=True)) if all(found) else None  # type: ignore[arg-type]


def translate(text: str) -> Pair | None:
    """Return the French and German of a text about a variety, or None."""
    if text.endswith("."):
        plain = text.removesuffix(".")
        if taste := listed(plain[:1].lower() + plain[1:], TASTES):
            return tuple(value[:1].upper() + value[1:] + "." for value in taste)  # type: ignore[return-value]
        return _all(re.split(r"(?<=\.) (?=[A-Z'])", text), sentence, " ")
    return _all(re.split(r"[,;] ", text), type_part, ", ")
