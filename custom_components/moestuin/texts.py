"""Texts shown in entity attributes, descriptions and notifications (NL/EN)."""

from __future__ import annotations

TEXTS: dict[str, dict[str, str]] = {
    "nl": {
        "sow_indoors": "Binnen zaaien",
        "sow_outdoors": "Buiten zaaien",
        "plant_out": "Uitplanten",
        "harvest": "Oogsten",
        "sun.full_sun": "volle zon",
        "sun.partial_shade": "halfschaduw",
        "water.low": "weinig",
        "water.medium": "gemiddeld",
        "water.high": "veel",
        "feeding.light": "weinig (lichte eter)",
        "feeding.medium": "gemiddeld",
        "feeding.heavy": "veel (zware eter)",
        "soil.rich": "humusrijk en voedselrijk",
        "soil.loose": "los en steenvrij",
        "soil.well_drained": "goed doorlatend",
        "soil.any": "elke goede tuingrond",
        "label.sun": "Standplaats",
        "label.water": "Water",
        "label.feeding": "Voeding",
        "label.soil": "Grond",
        "label.min_temp": "Minimumtemperatuur",
        "label.spacing": "Afstand in de rij",
        "label.row_spacing": "Afstand tussen de rijen",
        "label.water_amount": "Hoeveelheid water",
        "water_amount": "±{litres} liter per m² per week (minder als het regent)",
        "label.germination": "Minimale kiemtemperatuur",
        "sun.shade": "schaduw",
        "tip.about": "Over dit ras",
        "tip.thinning": "Zaaien en uitdunnen",
        "tip.water": "Water geven",
        "tip.fertilizer": "Bemesten",
        "tip.care": "Extra aandacht",
        "tip.taste": "Smaak",
        "tip.cooking": "Bereiding",
        "tip.dishes": "Gerechten",
        "tip.flower": "Bloemen eten",
        "tip.caution": "Let op",
        "label.months": "Kalender",
        "label.photo": "Foto",
        "label.source_ai": "Gegevens aangevuld door AI, controleer ze even.",
        "notify.title": "Moestuin",
        "notify.frost": "Kans op nachtvorst ({temp}°C op {day}). Dek gevoelige planten af: {crops}.",
        "notify.frost_general": "Kans op nachtvorst ({temp}°C op {day}). Dek gevoelige planten af.",
        "notify.cold": "Koude nacht verwacht ({temp}°C op {day}), geen vorst. Te koud voor: {crops}. Dek ze af of zet ze binnen.",
        "notify.water": "De komende dagen blijft het droog en warm. Vergeet niet water te geven.",
        "notify.monthly": "Deze maand in de moestuin. {lines}",
        "notify.none": "niets",
        "notify.fertilize": "Tijd om te bemesten: {crops}.",
        "notify.review": "Het seizoen loopt ten einde. Hoe deden deze planten het? Geef ze een beoordeling in de agenda: {crops}.",
        "notify.water_beds": "Deze bedden hebben water nodig: {beds}.",
        "log.water": "Water gegeven",
        "notify.seeds": "Uit je zadenvoorraad kun je deze maand zaaien: {crops}.",
        "log.sow_indoors": "Binnen gezaaid",
        "log.sow_outdoors": "Buiten gezaaid",
        "log.plant_out": "Uitgeplant",
        "log.set_out": "Gepoot",
        "log.photo": "Foto",
        "log.fertilize": "Bemest",
        "log.harvest": "Geoogst",
        "log.plan_fertilize": "Bemesten",
        "log.every": "Elke {days} dagen bemesten.",
        "log.overdue": "Bemesten is te laat, doe het zo snel mogelijk.",
    },
    "en": {
        "sow_indoors": "Sow indoors",
        "sow_outdoors": "Sow outdoors",
        "plant_out": "Plant out",
        "harvest": "Harvest",
        "sun.full_sun": "full sun",
        "sun.partial_shade": "partial shade",
        "water.low": "low",
        "water.medium": "medium",
        "water.high": "high",
        "feeding.light": "low (light feeder)",
        "feeding.medium": "medium",
        "feeding.heavy": "high (heavy feeder)",
        "soil.rich": "rich in humus and nutrients",
        "soil.loose": "loose and stone-free",
        "soil.well_drained": "well drained",
        "soil.any": "any good garden soil",
        "label.sun": "Position",
        "label.water": "Water",
        "label.feeding": "Feeding",
        "label.soil": "Soil",
        "label.min_temp": "Minimum temperature",
        "label.spacing": "Spacing in the row",
        "label.row_spacing": "Spacing between rows",
        "label.water_amount": "Amount of water",
        "water_amount": "about {litres} litres per m² per week (less when it rains)",
        "label.germination": "Minimum germination temperature",
        "sun.shade": "shade",
        "tip.about": "About this variety",
        "tip.thinning": "Sowing and thinning",
        "tip.water": "Watering",
        "tip.fertilizer": "Feeding",
        "tip.care": "Extra attention",
        "tip.taste": "Taste",
        "tip.cooking": "Cooking",
        "tip.dishes": "Dishes",
        "tip.flower": "Eating the flowers",
        "tip.caution": "Caution",
        "label.months": "Calendar",
        "label.photo": "Photo",
        "label.source_ai": "Details filled in by AI, please double-check them.",
        "notify.title": "Vegetable garden",
        "notify.frost": "Frost is possible ({temp}°C on {day}). Cover sensitive plants: {crops}.",
        "notify.frost_general": "Frost is possible ({temp}°C on {day}). Cover sensitive plants.",
        "notify.cold": "Cold night expected ({temp}°C on {day}), no frost. Too cold for: {crops}. Cover them or bring them inside.",
        "notify.water": "The next days stay dry and warm. Remember to water your garden.",
        "notify.monthly": "This month in the garden. {lines}",
        "notify.none": "nothing",
        "notify.fertilize": "Time to feed: {crops}.",
        "notify.review": "The season is coming to an end. How did these plants do? Rate them in the diary: {crops}.",
        "notify.water_beds": "These beds need water: {beds}.",
        "log.water": "Watered",
        "notify.seeds": "From your seed stock you can sow this month: {crops}.",
        "log.sow_indoors": "Sown indoors",
        "log.sow_outdoors": "Sown outdoors",
        "log.plant_out": "Planted out",
        "log.set_out": "Set out",
        "log.photo": "Photo",
        "log.fertilize": "Fed",
        "log.harvest": "Harvested",
        "log.plan_fertilize": "Feed",
        "log.every": "Feed every {days} days.",
        "log.overdue": "Feeding is overdue, do it soon.",
    },
}

MONTHS: dict[str, list[str]] = {
    "nl": ["januari", "februari", "maart", "april", "mei", "juni", "juli",
           "augustus", "september", "oktober", "november", "december"],
    "en": ["January", "February", "March", "April", "May", "June", "July",
           "August", "September", "October", "November", "December"],
}


def text(language: str, key: str, **kwargs: object) -> str:
    """Return a text in the given language, falling back to Dutch."""
    table = TEXTS.get(language, TEXTS["nl"])
    value = table.get(key, TEXTS["nl"].get(key, key))
    return value.format(**kwargs) if kwargs else value


def month_ranges(months: list[int] | tuple[int, ...], language: str) -> str:
    """Describe a list of months compactly, e.g. 'maart - mei'."""
    if not months:
        return "-"
    names = MONTHS.get(language, MONTHS["nl"])
    ordered = sorted(set(months))
    # Group consecutive months, wrapping December -> January.
    groups: list[list[int]] = []
    for month in ordered:
        if groups and month == groups[-1][-1] + 1:
            groups[-1].append(month)
        else:
            groups.append([month])
    if len(groups) > 1 and groups[0][0] == 1 and groups[-1][-1] == 12:
        groups[0] = groups.pop() + groups[0]
    parts = [
        names[g[0] - 1] if len(g) == 1 else f"{names[g[0] - 1]} - {names[g[-1] - 1]}"
        for g in groups
    ]
    return ", ".join(parts)
