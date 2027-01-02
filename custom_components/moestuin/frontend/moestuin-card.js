/*
 * Harvestino dashboard card for Home Assistant.
 * Plain web component, no build step. Loaded automatically by the Harvestino integration.
 */

import { errorText } from "./moestuin-error.js";
import { inWords, localeFor } from "./moestuin-garden-words.js";
import { deleteWord, sure } from "./moestuin-sure.js";

const CARD_VERSION = "1.16.0";

const ACTIONS = ["sow_indoors", "sow_outdoors", "plant_out", "harvest"];
// Polish counts in three ways: 1 roślina, 2 rośliny, 5 roślin.
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

// The same variety in more than one bed.
const TOGETHER = {
  nl: { plants: (n) => `${n} ${n === 1 ? "plant" : "planten"}`, total: (n) => `Samen ${n} planten`, no_bed: "Nog geen bed", count: "Aantal planten", drop: (b) => `Weghalen uit je tuin: ${b}`, where: "Waar?", all: "In alle bedden", hint: "De oogst wordt over de bedden verdeeld naar het aantal planten." },
  en: { plants: (n) => `${n} ${n === 1 ? "plant" : "plants"}`, total: (n) => `${n} plants in total`, no_bed: "No bed yet", count: "Number of plants", drop: (b) => `Remove from your garden: ${b}`, where: "Where?", all: "In all beds", hint: "The harvest is shared out over the beds by number of plants." },
  fr: { plants: (n) => `${n} ${n === 1 ? "plante" : "plantes"}`, total: (n) => `${n} plantes au total`, no_bed: "Pas encore de planche", count: "Nombre de plantes", drop: (b) => `Enlever de votre potager : ${b}`, where: "Où ?", all: "Dans toutes les planches", hint: "La récolte est répartie entre les planches selon le nombre de plantes." },
  de: { plants: (n) => `${n} ${n === 1 ? "Pflanze" : "Pflanzen"}`, total: (n) => `Zusammen ${n} Pflanzen`, no_bed: "Noch kein Beet", count: "Anzahl Pflanzen", drop: (b) => `Aus deinem Garten entfernen: ${b}`, where: "Wo?", all: "In allen Beeten", hint: "Die Ernte wird nach Pflanzenzahl auf die Beete verteilt." },
  it: { plants: (n) => `${n} ${n === 1 ? "pianta" : "piante"}`, total: (n) => `${n} piante in tutto`, no_bed: "Ancora senza aiuola", count: "Numero di piante", drop: (b) => `Togli dal tuo orto: ${b}`, where: "Dove?", all: "In tutte le aiuole", hint: "Il raccolto viene diviso tra le aiuole in base al numero di piante." },
  pl: { plants: (n) => `${n} ${plural(n, "roślina", "rośliny", "roślin")}`, total: (n) => `Razem ${n} ${plural(n, "roślina", "rośliny", "roślin")}`, no_bed: "Jeszcze bez grządki", count: "Liczba roślin", drop: (b) => `Usuń z ogrodu: ${b}`, where: "Gdzie?", all: "Na wszystkich grządkach", hint: "Zbiór zostanie podzielony między grządki według liczby roślin." },
  pt: { plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`, total: (n) => `${n} plantas no total`, no_bed: "Ainda sem canteiro", count: "Número de plantas", drop: (b) => `Retirar da sua horta: ${b}`, where: "Onde?", all: "Em todos os canteiros", hint: "A colheita é repartida pelos canteiros conforme o número de plantas." },
  es: { plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`, total: (n) => `${n} plantas en total`, no_bed: "Aún sin bancal", count: "Número de plantas", drop: (b) => `Quitar de tu huerto: ${b}`, where: "¿Dónde?", all: "En todos los bancales", hint: "La cosecha se reparte entre los bancales según el número de plantas." },
  gl: { plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`, total: (n) => `${n} plantas en total`, no_bed: "Aínda sen bancal", count: "Número de plantas", drop: (b) => `Quitar da túa horta: ${b}`, where: "Onde?", all: "En todos os bancais", hint: "A colleita repártese entre os bancais segundo o número de plantas." },
};
// For plants with a name of their own: the crop they are a variety of.
const BELONGS = {
  nl: ["Bij welk gewas hoort dit?", "Weet ik niet, of geen van deze"],
  en: ["Which crop does this belong to?", "Not sure, or none of these"],
  fr: ["À quelle culture cela appartient-il ?", "Je ne sais pas, ou aucune"],
  de: ["Zu welcher Kultur gehört das?", "Weiß ich nicht, oder keine davon"],
  it: ["A quale coltura appartiene?", "Non lo so, o nessuna di queste"],
  pl: ["Do jakiej rośliny to należy?", "Nie wiem albo żadna z tych"],
  pt: ["A que cultura pertence?", "Não sei, ou nenhuma destas"],
  es: ["¿A qué cultivo pertenece?", "No lo sé, o ninguno de estos"],
  gl: ["A que cultivo pertence?", "Non o sei, ou ningún destes"],
};
const LOG_ACTIONS = ["sow_indoors", "sow_outdoors", "plant_out", "set_out", "fertilize", "water", "problem", "harvest"];

const I18N = {
  nl: {
    title: "Harvestino",
    tabs: { today: "Vandaag", activities: "Activiteiten", raising: "Voorzaaien", notebook: "Notitieboek", month: "Deze maand", garden: "Mijn moestuin", agenda: "Plantagenda", plan: "Tuinplanner", yearplan: "Jaarplan", seeds: "Zaden", health: "Gezondheid", calendar: "Kalender", guide: "Encyclopedie", support: "Ondersteunende planten", microgreens: "Kiemgroenten", weather: "Weerhistorie", examples: "Voorbeeldtuinen", faq: "Veelgestelde vragen", preferences: "Voorkeuren" },
    pressure: "Luchtdruk",
    trends: { steady: "stabiel", rising: "stijgt", rising_fast: "stijgt snel", falling: "daalt", falling_fast: "daalt snel" },
    weather_link: "Bekijk het weer van eerder",
    log: { sow_indoors: "Binnen gezaaid", sow_outdoors: "Buiten gezaaid", plant_out: "Uitgeplant", set_out: "Gepoot", fertilize: "Bemest", water: "Water gegeven", problem: "Probleem gezien", photo: "Foto toegevoegd", checkup: "Tussenstand", prick_out: "Verspeend", thin: "Uitgedund", cuttings: "Gestekt", care: "Verzorgd", harvest: "Geoogst" },
    add_photo: "Foto", write_note: "Notitie",
    add_photo_title: "Eigen foto toevoegen",
    photos: (n) => `${n} foto's`,
    photo_busy: "Foto uploaden…",
    log_do: { sow_indoors: "Binnen gezaaid", sow_outdoors: "Buiten gezaaid", plant_out: "Uitgeplant", set_out: "Gepoot", fertilize: "Bemest", water: "Water gegeven", problem: "Probleem gezien", harvest: "Geoogst" },
    log_title: "Wat heb je gedaan?",
    log_plant: "Welke plant? Bijv. Tomaat",
    log_saved: (a, p) => `Vastgelegd: ${p} ${a.toLowerCase()}. Goed bezig!`,
    log_need_plant: "Kies eerst een plant.",
    year_title: (y) => `Jaaroverzicht ${y}`,
    year_empty: "Nog niets vastgelegd dit jaar. Leg hierboven vast wat je zaait of plant, dan zie je het hier in één oogopslag.",
    planned: "Gepland bemesten",
    feed_title: "Bemestingsagenda",
    feed_every: (d) => (d % 7 === 0 ? (d === 7 ? "elke week" : `elke ${d / 7} weken`) : `elke ${d} dagen`),
    feed_due: (n) => (n < 0 ? `${-n} dagen te laat` : n === 0 ? "vandaag" : n === 1 ? "morgen" : `over ${n} dagen`),
    feed_now: "Bemest",
    feed_wait: "na uitplanten",
    feed_none: "Nog geen planten om te bemesten. Bemesten begint zodra een plant buiten in de grond staat.",
    diary_title: "Logboek",
    diary_empty: "Je logboek is nog leeg.",
    friends: "Goede buren",
    enemies: "Liever niet naast",
    clash: (names) => `Let op: ${names} staat al in je moestuin. Zet ze niet naast elkaar.`,
    good_match: (names) => `Mooi: ${names} uit je moestuin groeit hier graag naast.`,
    bad_neighbour: "Slechte buur",
    germ: "kiemt vanaf",
    plan_actions: { sow_indoors: "Binnen zaaien", sow_outdoors: "Buiten zaaien", plant_out: "Uitplanten", set_out: "Poten" },
    harvest_from: (d) => `Oogst vanaf ongeveer ${d}`,
    no_date: "Nog geen zaai- of plantdatum",
    pick_date: "Datum kiezen",
    change_date: "Andere datum",
    week: "week",
    water_amount_title: "Richtwaarde: liter water per m² per week, minder als het regent",
    spacing_title: "Afstand in de rij × tussen de rijen",
    tips_title: "Teeltinfo",
    tip_labels: { about: "Over dit ras", thinning: "Zaaien en uitdunnen", water: "Water geven", fertilizer: "Bemesten", care: "Extra aandacht", bolting: "Bloeien en doorschieten", after: "Na de oogst", expert: "Extra tip", taste: "Smaak", cooking: "Bereiding", dishes: "Gerechten", flower: "Bloemen eten", caution: "Let op" },
    kitchen_title: "In de keuken",
    plan_new_bed: "Nieuw bed",
    plan_size: "Tuin",
    plan_save: "Opslaan",
    plan_empty: "Teken je moestuin: maak je eerste bed aan en sleep het naar de goede plek.",
    bed_name: "Naam",
    bed_width: "Breedte (cm)",
    bed_length: "Lengte (cm)",
    bed_delete: "Bed verwijderen",
    bed_plants: "In dit bed",
    bed_none: "Nog niets in dit bed. Voeg hieronder een plant toe.",
    bed_add: "Plant in dit bed zetten",
    bed_add_placeholder: "Bijv. Wortel",
    bed_put: "Zet erin",
    no_bed: "Nog zonder bed",
    rotation: (names) => `Wisselteelt: ${names} stond hier kort geleden ook. Deze familie kan beter 3 jaar op een andere plek staan.`,
    rotation_short: (y) => `Wisselteelt: zelfde familie hier in ${y}`,
    bed_friend: (names) => `Goede buur in dit bed: ${names}.`,
    bed_enemy: (names) => `Slechte buur in dit bed: ${names}.`,
    take_out: "Uit bed halen",
    meters: "m",
    next_title: "Wat kan hierna?",
    next_hint: "Past nu in dit bed: geen familie van de vorige teelt en geen slechte buren.",
    between_title: "Tussendoor",
    between_hint: "Snelle gewassen die tussen de planten in dit bed passen.",
    amount: "Hoeveel? (bij oogsten)",
    units: { kg: "kg", g: "gram", lb: "lb", oz: "oz", pieces: "stuks", bunches: "bossen" },
    photo: "Foto",
    photo_added: "Foto toegevoegd",
    harvest_title: (y) => `Oogst ${y}`,
    harvest_total: (kg) => `In totaal ${kg} geoogst. Lekker!`,
    review_title: (y) => `Terugblik op ${y}`,
    review_hint: "Hoe deden je planten het? Geef sterren en kies of je ze volgend jaar weer wilt.",
    review_empty: "Nog geen planten in dit jaar. Na het seizoen kun je ze hier beoordelen.",
    review_note: "Wat ging goed of mis?",
    verdicts: { repeat: "Weer doen", maybe: "Misschien", avoid: "Niet meer" },
    verdict_icons: { repeat: "👍", maybe: "🤔", avoid: "👎" },
    next_year: "Volgend jaar weer",
    never_again: "Liever niet meer",
    your_review: (v, y) => `Jouw oordeel (${y}): ${v}`,
    best_title: "Beste dag om…",
    best_task: { sow: "Zaaien en planten", fertilize: "Bemesten", water: "Water geven" },
    best_reason: {
      rain_after: "droog, daarna een buitje",
      mild: "mild en droog",
      dry: "droog weer",
      none: "geen goede dag de komende dagen",
      rain_coming: "regen op komst, wacht maar",
      hot: "warm: geef 's avonds water",
    },
    today_word: "vandaag",
    tomorrow_word: "morgen",
    harvest_empty: "Nog geen oogst vastgelegd. Kies Geoogst en vul in hoeveel, dan zie je hier je oogst groeien.",
    water_title: "Water",
    water_reason: {
      empty: () => "Er staat nog niets in dit bed.",
      ok: (w) => (w.dry_days !== null && w.dry_days !== undefined ? `${w.dry_days} dagen sinds regen of water. Nog goed.` : "Nog goed."),
      dry_days: (w) => `${w.dry_days} dagen droog. Tijd om water te geven!`,
      dry_weather: () => "Droog en warm weer: geef water.",
      rain_coming: (w) => `Er komt regen aan (${w.rain_coming}). Wacht nog even.`,
      sensor_dry: (w) => `Bodemvocht ${Math.round(w.moisture)}%: te droog, geef water.`,
      sensor_ok: (w) => `Bodemvocht ${Math.round(w.moisture)}%: vochtig genoeg.`,
    },
    water_done: "Water gegeven",
    water_valve: (m) => `Kraan aan (${m} min)`,
    water_last: (d) => `Laatst water: ${d}`,
    water_beds: (b) => `Water geven: ${b}`,
    moisture: "Bodemvochtsensor",
    valve: "Slimme kraan",
    optional: "optioneel",
    health_check: "Wat is er met mijn plant?",
    health_hint: "Maak een foto van het blad of de vrucht. De AI van Home Assistant kijkt mee en geeft natuurlijke oplossingen.",
    health_go: "Laat AI kijken",
    health_busy: "AI kijkt…",
    health_need_photo: "Kies eerst een foto.",
    health_healthy: "Je plant ziet er gezond uit! 💚",
    confidence: { low: "niet zeker", medium: "redelijk zeker", high: "zeker" },
    remedies: "Natuurlijke oplossingen",
    health_log: "In logboek zetten",
    health_logged: "Staat in je logboek.",
    by: "door",
    watch_title: "Let op deze maand",
    prevent_next: "Volgende keer voorkomen",
    greet: { morning: "Goedemorgen, tuinier!", afternoon: "Goedemiddag, tuinier!", evening: "Goedenavond, tuinier!", night: "Welterusten, tuinier!" },
    cheer_sow: (n) => `Deze maand kun je ${n} gewassen zaaien. Tijd om aan de slag te gaan!`,
    cheer_harvest: (n) => `${n} van je planten ${n === 1 ? "is" : "zijn"} nu klaar om te oogsten. Smakelijk!`,
    cheer_rest: "Rustige maand in de tuin: tijd om plannen te maken voor het nieuwe seizoen.",
    cheer_garden: (n) => `Er groeien ${n} planten in je moestuin.`,
    sow_indoors: "Binnen zaaien",
    sow_outdoors: "Buiten zaaien",
    plant_out: "Uitplanten",
    harvest: "Oogsten",
    frost: "Kans op nachtvorst",
    frost_plants: "Dek af",
    cold: "Koude nacht",
    cold_plants: "Te koud voor",
    water: "Droog en warm: geef water",
    no_warnings: "Alles in orde in de tuin",
    tip: "Tip van de dag",
    add_placeholder: "Wat ga je planten? Bijv. Tomaat",
    add: "Toevoegen",
    adding: "Bezig…",
    harvested: "Geoogst",
    mark_harvested: "Geoogst",
    remove: "Verwijderen",
    planted: "Geplant",
    days_left: (n) => (n <= 0 ? "Bijna klaar om te oogsten" : `Nog ±${n} dagen tot de oogst`),
    not_eaten: "Deze plant eet je niet, hij helpt je andere planten",
    harvest_states: { ready: "Klaar om te oogsten!", pick: "Pluk wat je nodig hebt", picked: "Geoogst", over: "De oogsttijd is voorbij" },
    none_ripe: "Er is nu niets rijp in je moestuin",
    empty_garden: "Je moestuin is nog leeg. Voeg hierboven je eerste plant toe en zie hem groeien!",
    wizard: "Start de wizard",
    ai_note: "Aangevuld door AI", no_data: "Van deze plant zijn geen teeltgegevens bekend. Stel een AI in, dan vult die ze aan bij een nieuwe plant.",
    yours: "in je tuin",
    nothing: "Niets deze maand",
    not_setup: "Harvestino is niet gevonden. Installeer en stel de Harvestino-integratie in.",
    no_weather: "Geen weergegevens. Kies een weerbron in de instellingen van Harvestino.",
    climate: {
      temperate: "Gematigd zeeklimaat", oceanic: "Zachte zeekust", continental: "Landklimaat", plains: "Lange, hete zomer", cool: "Koel klimaat", nordic: "Korte zomer", mild: "Mild klimaat", inland: "Droog binnenland", warm: "Bijna geen vorst", tropical: "Zonder vorst, tropisch",
      cool_south: "Zuidelijk halfrond, koel hoogland", temperate_south: "Zuidelijk halfrond, gematigd met vorst", mild_south: "Zuidelijk halfrond, mild, lichte vorst", inland_south: "Zuidelijk halfrond, droog binnenland", warm_south: "Zuidelijk halfrond, bijna geen vorst", subtropical_south: "Zuidelijk halfrond, subtropisch", tropical_south: "Zuidelijk halfrond, tropisch",
      auto: "op basis van je locatie", chosen: "zelf gekozen",
    },
    all_crops: "Alle gewassen. Voeg planten toe aan je moestuin om alleen die te zien.",
    now: "nu",
    months: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
    months_long: ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
    days: ["zo", "ma", "di", "wo", "do", "vr", "za"],
    today: "Vandaag",
    buy: "Zaden kopen",
  },
  en: {
    title: "Vegetable garden",
    tabs: { today: "Today", activities: "Activities", raising: "Sowing indoors", notebook: "Notebook", month: "This month", garden: "My garden", agenda: "Planting diary", plan: "Garden planner", yearplan: "Year plan", seeds: "Seeds", health: "Plant health", calendar: "Calendar", guide: "Plant guide", support: "Supporting plants", microgreens: "Microgreens", weather: "Weather history", examples: "Example gardens", faq: "FAQ", preferences: "Preferences" },
    pressure: "Air pressure",
    trends: { steady: "steady", rising: "rising", rising_fast: "rising fast", falling: "falling", falling_fast: "falling fast" },
    weather_link: "See the weather of the past",
    log: { sow_indoors: "Sown indoors", sow_outdoors: "Sown outdoors", plant_out: "Planted out", set_out: "Set out", fertilize: "Fed", water: "Watered", problem: "Problem spotted", photo: "Photo added", checkup: "Check-up", prick_out: "Pricked out", thin: "Thinned", cuttings: "Cuttings taken", care: "Cared for", harvest: "Harvested" },
    add_photo: "Photo", write_note: "Note",
    add_photo_title: "Add your own photo",
    photos: (n) => `${n} photos`,
    photo_busy: "Uploading photo…",
    log_do: { sow_indoors: "Sown indoors", sow_outdoors: "Sown outdoors", plant_out: "Planted out", set_out: "Set out", fertilize: "Fed", water: "Watered", problem: "Problem spotted", harvest: "Harvested" },
    log_title: "What did you do?",
    log_plant: "Which plant? E.g. Tomato",
    log_saved: (a, p) => `Saved: ${p} ${a.toLowerCase()}. Well done!`,
    log_need_plant: "Choose a plant first.",
    year_title: (y) => `Year overview ${y}`,
    year_empty: "Nothing recorded this year yet. Record what you sow or plant above and see it here at a glance.",
    planned: "Planned feed",
    feed_title: "Feeding schedule",
    feed_every: (d) => (d % 7 === 0 ? (d === 7 ? "every week" : `every ${d / 7} weeks`) : `every ${d} days`),
    feed_due: (n) => (n < 0 ? `${-n} days late` : n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`),
    feed_now: "Fed",
    feed_wait: "after planting out",
    feed_none: "No plants to feed yet. Feeding starts once a plant is in the ground outdoors.",
    diary_title: "Diary",
    diary_empty: "Your diary is still empty.",
    friends: "Good neighbours",
    enemies: "Keep away from",
    clash: (names) => `Careful: ${names} is already in your garden. Don't plant them side by side.`,
    good_match: (names) => `Nice: ${names} from your garden likes growing next to it.`,
    bad_neighbour: "Bad neighbour",
    germ: "germinates from",
    plan_actions: { sow_indoors: "Sow indoors", sow_outdoors: "Sow outdoors", plant_out: "Plant out", set_out: "Plant bulbs or tubers" },
    harvest_from: (d) => `Harvest from around ${d}`,
    no_date: "No sowing or planting date yet",
    pick_date: "Pick a date",
    change_date: "Change date",
    week: "week",
    water_amount_title: "Guideline: litres of water per m² per week, less when it rains",
    spacing_title: "Spacing in the row × between rows",
    tips_title: "Growing info",
    tip_labels: { about: "About this variety", thinning: "Sowing and thinning", water: "Watering", fertilizer: "Feeding", care: "Extra attention", bolting: "Flowering and bolting", after: "After the harvest", expert: "Extra tip", taste: "Taste", cooking: "Cooking", dishes: "Dishes", flower: "Eating the flowers", caution: "Caution" },
    kitchen_title: "In the kitchen",
    plan_new_bed: "New bed",
    plan_size: "Garden",
    plan_save: "Save",
    plan_empty: "Draw your garden: create your first bed and drag it to the right spot.",
    bed_name: "Name",
    bed_width: "Width (cm)",
    bed_length: "Length (cm)",
    bed_delete: "Delete bed",
    bed_plants: "In this bed",
    bed_none: "Nothing in this bed yet. Add a plant below.",
    bed_add: "Put a plant in this bed",
    bed_add_placeholder: "E.g. Carrot",
    bed_put: "Put in",
    no_bed: "Not in a bed yet",
    rotation: (names) => `Crop rotation: ${names} grew here recently. This family is better kept elsewhere for 3 years.`,
    rotation_short: (y) => `Rotation: same family here in ${y}`,
    bed_friend: (names) => `Good neighbour in this bed: ${names}.`,
    bed_enemy: (names) => `Bad neighbour in this bed: ${names}.`,
    take_out: "Take out of bed",
    meters: "m",
    next_title: "What can go next?",
    next_hint: "Fits this bed now: not the family of the previous crop and no bad neighbours.",
    between_title: "In between",
    between_hint: "Quick crops that fit between the plants in this bed.",
    amount: "How much? (when harvesting)",
    units: { kg: "kg", g: "grams", lb: "lb", oz: "oz", pieces: "pieces", bunches: "bunches" },
    photo: "Photo",
    photo_added: "Photo added",
    harvest_title: (y) => `Harvest ${y}`,
    harvest_total: (kg) => `${kg} harvested in total. Enjoy!`,
    review_title: (y) => `Looking back on ${y}`,
    review_hint: "How did your plants do? Give stars and choose whether you want them again next year.",
    review_empty: "No plants in this year yet. After the season you can rate them here.",
    review_note: "What went well or wrong?",
    verdicts: { repeat: "Again", maybe: "Maybe", avoid: "Never again" },
    verdict_icons: { repeat: "👍", maybe: "🤔", avoid: "👎" },
    next_year: "Again next year",
    never_again: "Rather not again",
    your_review: (v, y) => `Your verdict (${y}): ${v}`,
    best_title: "Best day to…",
    best_task: { sow: "Sow and plant", fertilize: "Feed", water: "Water" },
    best_reason: {
      rain_after: "dry, then a shower",
      mild: "mild and dry",
      dry: "dry weather",
      none: "no good day in the coming days",
      rain_coming: "rain is coming, just wait",
      hot: "warm: water in the evening",
    },
    today_word: "today",
    tomorrow_word: "tomorrow",
    harvest_empty: "No harvest recorded yet. Choose Harvested and fill in how much to see your harvest grow here.",
    water_title: "Water",
    water_reason: {
      empty: () => "Nothing in this bed yet.",
      ok: (w) => (w.dry_days !== null && w.dry_days !== undefined ? `${w.dry_days} days since rain or water. Still fine.` : "Still fine."),
      dry_days: (w) => `${w.dry_days} dry days. Time to water!`,
      dry_weather: () => "Dry and warm weather: water it.",
      rain_coming: (w) => `Rain is coming (${w.rain_coming}). Wait a little.`,
      sensor_dry: (w) => `Soil moisture ${Math.round(w.moisture)}%: too dry, water it.`,
      sensor_ok: (w) => `Soil moisture ${Math.round(w.moisture)}%: moist enough.`,
    },
    water_done: "Watered",
    water_valve: (m) => `Valve on (${m} min)`,
    water_last: (d) => `Last watered: ${d}`,
    water_beds: (b) => `Water these beds: ${b}`,
    moisture: "Soil moisture sensor",
    valve: "Smart valve",
    optional: "optional",
    health_check: "What's wrong with my plant?",
    health_hint: "Take a photo of the leaf or fruit. Home Assistant's AI takes a look and suggests natural remedies.",
    health_go: "Let AI look",
    health_busy: "AI is looking…",
    health_need_photo: "Choose a photo first.",
    health_healthy: "Your plant looks healthy! 💚",
    confidence: { low: "not sure", medium: "fairly sure", high: "sure" },
    remedies: "Natural remedies",
    health_log: "Add to diary",
    health_logged: "Added to your diary.",
    by: "by",
    watch_title: "Watch out this month",
    prevent_next: "Prevent it next time",
    greet: { morning: "Good morning, gardener!", afternoon: "Good afternoon, gardener!", evening: "Good evening, gardener!", night: "Good night, gardener!" },
    cheer_sow: (n) => `You can sow ${n} crops this month. Time to get going!`,
    cheer_harvest: (n) => `${n} of your plants ${n === 1 ? "is" : "are"} ready to harvest now. Enjoy!`,
    cheer_rest: "A quiet month in the garden: time to plan the new season.",
    cheer_garden: (n) => `${n} plants are growing in your garden.`,
    sow_indoors: "Sow indoors",
    sow_outdoors: "Sow outdoors",
    plant_out: "Plant out",
    harvest: "Harvest",
    frost: "Night frost possible",
    frost_plants: "Cover",
    cold: "Cold night",
    cold_plants: "Too cold for",
    water: "Dry and warm: water your garden",
    no_warnings: "All is well in the garden",
    tip: "Tip of the day",
    add_placeholder: "What are you planting? E.g. Tomato",
    add: "Add",
    adding: "Adding…",
    harvested: "Harvested",
    mark_harvested: "Harvested",
    remove: "Remove",
    planted: "Planted",
    days_left: (n) => (n <= 0 ? "Almost ready to harvest" : `About ${n} days to harvest`),
    not_eaten: "You don't eat this plant, it helps your other plants",
    harvest_states: { ready: "Ready to harvest!", pick: "Pick what you need", picked: "Harvested", over: "The harvest season is over" },
    none_ripe: "Nothing in your garden is ripe right now",
    empty_garden: "Your garden is still empty. Add your first plant above and watch it grow!",
    wizard: "Start the wizard",
    ai_note: "Filled in by AI", no_data: "No growing details are known for this plant. Set up an AI and it fills them in when you add a new plant.",
    yours: "in your garden",
    nothing: "Nothing this month",
    not_setup: "Harvestino was not found. Install and set up the Harvestino integration.",
    no_weather: "No weather data. Choose a weather source in the Harvestino settings.",
    climate: {
      temperate: "Temperate, maritime", oceanic: "Mild sea coast", continental: "Continental", plains: "Long, hot summer", cool: "Cool", nordic: "Short summer", mild: "Mild", inland: "Dry inland", warm: "Almost no frost", tropical: "No frost, tropical",
      cool_south: "Southern hemisphere, cool high country", temperate_south: "Southern hemisphere, temperate with frost", mild_south: "Southern hemisphere, mild, light frost", inland_south: "Southern hemisphere, dry inland", warm_south: "Southern hemisphere, almost no frost", subtropical_south: "Southern hemisphere, subtropical", tropical_south: "Southern hemisphere, tropical",
      auto: "from your location", chosen: "your choice",
    },
    all_crops: "All crops. Add plants to your garden to see only those.",
    now: "now",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    months_long: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    today: "Today",
    buy: "Buy seeds",
  },
  fr: {
    title: "Potager",
    tabs: { today: "Aujourd'hui", activities: "Activités", raising: "Semis à l'abri", notebook: "Carnet", month: "Ce mois-ci", garden: "Mon potager", agenda: "Journal", plan: "Planificateur", yearplan: "Plan annuel", seeds: "Graines", health: "Santé des plantes", calendar: "Calendrier", guide: "Encyclopédie", support: "Plantes compagnes", microgreens: "Micropousses", weather: "Historique météo", examples: "Potagers modèles", faq: "Questions fréquentes", preferences: "Préférences" },
    pressure: "Pression atmosphérique",
    trends: { steady: "stable", rising: "en hausse", rising_fast: "en forte hausse", falling: "en baisse", falling_fast: "en forte baisse" },
    weather_link: "Voir la météo passée",
    log: { sow_indoors: "Semé à l'intérieur", sow_outdoors: "Semé dehors", plant_out: "Repiqué dehors", set_out: "Planté", fertilize: "Fertilisé", water: "Arrosé", problem: "Problème repéré", photo: "Photo ajoutée", checkup: "Suivi", prick_out: "Repiqué en godets", thin: "Éclairci", cuttings: "Bouturé", care: "Entretenu", harvest: "Récolté" },
    add_photo: "Photo", write_note: "Note",
    add_photo_title: "Ajouter votre propre photo",
    photos: (n) => `${n} photos`,
    photo_busy: "Envoi de la photo…",
    log_do: { sow_indoors: "Semé à l'intérieur", sow_outdoors: "Semé dehors", plant_out: "Repiqué dehors", set_out: "Planté", fertilize: "Fertilisé", water: "Arrosé", problem: "Problème repéré", harvest: "Récolté" },
    log_title: "Qu'avez-vous fait ?",
    log_plant: "Quelle plante ? Par ex. Tomate",
    log_saved: (a, p) => `Enregistré : ${p}, ${a.toLowerCase()}. Bravo !`,
    log_need_plant: "Choisissez d'abord une plante.",
    year_title: (y) => `Vue de l'année ${y}`,
    year_empty: "Rien de noté cette année. Notez ci-dessus ce que vous semez ou plantez pour tout voir ici d'un coup d'œil.",
    planned: "Apport d'engrais prévu",
    feed_title: "Calendrier de fertilisation",
    feed_every: (d) => (d % 7 === 0 ? (d === 7 ? "chaque semaine" : `toutes les ${d / 7} semaines`) : `tous les ${d} jours`),
    feed_due: (n) => (n < 0 ? `${-n} jours de retard` : n === 0 ? "aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`),
    feed_now: "Fertilisé",
    feed_wait: "après la mise en place dehors",
    feed_none: "Aucune plante à fertiliser pour l'instant. Cela commence quand une plante est en terre dehors.",
    diary_title: "Journal",
    diary_empty: "Votre journal est encore vide.",
    friends: "Bons voisins",
    enemies: "À éloigner de",
    clash: (names) => `Attention : ${names} se trouve déjà dans votre potager. Ne les plantez pas côte à côte.`,
    good_match: (names) => `Bien vu : ${names}, déjà dans votre potager, aime pousser à côté.`,
    bad_neighbour: "Mauvais voisin",
    germ: "germe à partir de",
    plan_actions: { sow_indoors: "Semer à l'intérieur", sow_outdoors: "Semer dehors", plant_out: "Repiquer", set_out: "Planter bulbes ou tubercules" },
    harvest_from: (d) => `Récolte à partir du ${d} environ`,
    no_date: "Pas encore de date de semis ou de plantation",
    pick_date: "Choisir une date",
    change_date: "Changer la date",
    week: "semaine",
    water_amount_title: "Repère : litres d'eau par m² et par semaine, moins s'il pleut",
    spacing_title: "Distance sur la ligne × entre les lignes",
    tips_title: "Conseils de culture",
    tip_labels: { about: "À propos de cette variété", thinning: "Semis et éclaircissage", water: "Arrosage", fertilizer: "Fertilisation", care: "À surveiller", bolting: "Floraison et montée en graines", after: "Après la récolte", expert: "Conseil en plus", taste: "Goût", cooking: "Préparation", dishes: "Plats", flower: "Manger les fleurs", caution: "Attention" },
    kitchen_title: "En cuisine",
    plan_new_bed: "Nouvelle planche",
    plan_size: "Potager",
    plan_save: "Enregistrer",
    plan_empty: "Dessinez votre potager : créez une première planche et faites-la glisser au bon endroit.",
    bed_name: "Nom",
    bed_width: "Largeur (cm)",
    bed_length: "Longueur (cm)",
    bed_delete: "Supprimer la planche",
    bed_plants: "Dans cette planche",
    bed_none: "Rien dans cette planche. Ajoutez une plante ci-dessous.",
    bed_add: "Mettre une plante dans cette planche",
    bed_add_placeholder: "Par ex. Carotte",
    bed_put: "Ajouter",
    no_bed: "Pas encore dans une planche",
    rotation: (names) => `Rotation des cultures : ${names} a poussé ici récemment. Mieux vaut attendre 3 ans avant de remettre cette famille au même endroit.`,
    rotation_short: (y) => `Rotation : même famille ici en ${y}`,
    bed_friend: (names) => `Bon voisin dans cette planche : ${names}.`,
    bed_enemy: (names) => `Mauvais voisin dans cette planche : ${names}.`,
    take_out: "Retirer de la planche",
    meters: "m",
    next_title: "Que planter ensuite ?",
    next_hint: "Convient à cette planche maintenant : pas la famille de la culture précédente et pas de mauvais voisins.",
    between_title: "En culture intercalaire",
    between_hint: "Des cultures rapides qui tiennent entre les plantes de cette planche.",
    amount: "Quelle quantité ? (à la récolte)",
    units: { kg: "kg", g: "grammes", lb: "lb", oz: "oz", pieces: "pièces", bunches: "bottes" },
    photo: "Photo",
    photo_added: "Photo ajoutée",
    harvest_title: (y) => `Récolte ${y}`,
    harvest_total: (kg) => `${kg} récoltés au total. Bon appétit !`,
    review_title: (y) => `Bilan de ${y}`,
    review_hint: "Comment vos plantes se sont-elles comportées ? Donnez des étoiles et dites si vous les voulez encore l'an prochain.",
    review_empty: "Pas encore de plantes cette année-là. Vous pourrez les noter ici après la saison.",
    review_note: "Qu'est-ce qui a bien ou mal marché ?",
    verdicts: { repeat: "À refaire", maybe: "Peut-être", avoid: "Plus jamais" },
    verdict_icons: { repeat: "👍", maybe: "🤔", avoid: "👎" },
    next_year: "À refaire l'an prochain",
    never_again: "Plutôt plus",
    your_review: (v, y) => `Votre avis (${y}) : ${v}`,
    best_title: "Le meilleur jour pour…",
    best_task: { sow: "Semer et planter", fertilize: "Fertiliser", water: "Arroser" },
    best_reason: {
      rain_after: "sec, puis une averse",
      mild: "doux et sec",
      dry: "temps sec",
      none: "pas de bon jour dans les jours à venir",
      rain_coming: "la pluie arrive, attendez",
      hot: "chaud : arrosez le soir",
    },
    today_word: "aujourd'hui",
    tomorrow_word: "demain",
    harvest_empty: "Aucune récolte notée. Choisissez Récolté et indiquez la quantité pour voir votre récolte grandir ici.",
    water_title: "Arrosage",
    water_reason: {
      empty: () => "Rien dans cette planche pour l'instant.",
      ok: (w) => (w.dry_days !== null && w.dry_days !== undefined ? `${w.dry_days} jours depuis la pluie ou l'arrosage. Tout va bien.` : "Tout va bien."),
      dry_days: (w) => `${w.dry_days} jours sans eau. Il est temps d'arroser !`,
      dry_weather: () => "Temps sec et chaud : arrosez.",
      rain_coming: (w) => `La pluie arrive (${w.rain_coming}). Attendez un peu.`,
      sensor_dry: (w) => `Humidité du sol ${Math.round(w.moisture)} % : trop sec, arrosez.`,
      sensor_ok: (w) => `Humidité du sol ${Math.round(w.moisture)} % : assez humide.`,
    },
    water_done: "Arrosé",
    water_valve: (m) => `Ouvrir la vanne (${m} min)`,
    water_last: (d) => `Dernier arrosage : ${d}`,
    water_beds: (b) => `Arrosez ces planches : ${b}`,
    moisture: "Capteur d'humidité du sol",
    valve: "Vanne connectée",
    optional: "facultatif",
    health_check: "Qu'a ma plante ?",
    health_hint: "Prenez une photo de la feuille ou du fruit. L'IA de Home Assistant l'examine et propose des remèdes naturels.",
    health_go: "Demander à l'IA",
    health_busy: "L'IA regarde…",
    health_need_photo: "Choisissez d'abord une photo.",
    health_healthy: "Votre plante a l'air en bonne santé ! 💚",
    confidence: { low: "pas sûr", medium: "assez sûr", high: "sûr" },
    remedies: "Remèdes naturels",
    health_log: "Ajouter au journal",
    health_logged: "Ajouté à votre journal.",
    by: "par",
    watch_title: "À surveiller ce mois-ci",
    prevent_next: "Prévenir la prochaine fois",
    greet: { morning: "Bonjour !", afternoon: "Bon après-midi !", evening: "Bonsoir !", night: "Bonne nuit !" },
    cheer_sow: (n) => `Vous pouvez semer ${n} cultures ce mois-ci. Au travail !`,
    cheer_harvest: (n) => `${n} de vos plantes ${n === 1 ? "est" : "sont"} à récolter maintenant. Bon appétit !`,
    cheer_rest: "Un mois calme au potager : le moment de préparer la nouvelle saison.",
    cheer_garden: (n) => `${n} plantes poussent dans votre potager.`,
    sow_indoors: "Semer à l'intérieur",
    sow_outdoors: "Semer dehors",
    plant_out: "Planter dehors",
    harvest: "Récolter",
    frost: "Risque de gel nocturne",
    frost_plants: "À couvrir",
    cold: "Nuit froide",
    cold_plants: "Trop froid pour",
    water: "Sec et chaud : arrosez votre potager",
    no_warnings: "Tout va bien au potager",
    tip: "Conseil du jour",
    add_placeholder: "Que plantez-vous ? Par ex. Tomate",
    add: "Ajouter",
    adding: "Ajout…",
    harvested: "Récolté",
    mark_harvested: "Récolté",
    remove: "Supprimer",
    planted: "Planté",
    days_left: (n) => (n <= 0 ? "Bientôt prêt à récolter" : `Encore environ ${n} jours avant la récolte`),
    not_eaten: "Cette plante ne se mange pas, elle aide vos autres plantes",
    harvest_states: { ready: "Prêt à récolter !", pick: "Cueillez selon vos besoins", picked: "Récolté", over: "La période de récolte est terminée" },
    none_ripe: "Rien n'est mûr dans votre potager en ce moment",
    empty_garden: "Votre potager est encore vide. Ajoutez une première plante ci-dessus et regardez-la pousser !",
    wizard: "Lancer l'assistant",
    ai_note: "Complété par l'IA", no_data: "Aucune donnée de culture n'est connue pour cette plante. Configurez une IA : elle les complétera à l'ajout d'une nouvelle plante.",
    yours: "dans votre potager",
    nothing: "Rien ce mois-ci",
    not_setup: "Harvestino est introuvable. Installez et configurez l'intégration Harvestino.",
    no_weather: "Pas de données météo. Choisissez une source météo dans les réglages de Harvestino.",
    climate: {
      temperate: "Tempéré océanique", oceanic: "Côte océanique douce", continental: "Continental", plains: "Été long et chaud", cool: "Frais", nordic: "Été court", mild: "Doux", inland: "Intérieur sec", warm: "Presque sans gel", tropical: "Sans gel, tropical",
      cool_south: "Hémisphère sud, hauteurs fraîches", temperate_south: "Hémisphère sud, tempéré avec gel", mild_south: "Hémisphère sud, doux, gelées légères", inland_south: "Hémisphère sud, intérieur sec", warm_south: "Hémisphère sud, presque sans gel", subtropical_south: "Hémisphère sud, subtropical", tropical_south: "Hémisphère sud, tropical",
      auto: "d'après votre emplacement", chosen: "votre choix",
    },
    all_crops: "Toutes les cultures. Ajoutez des plantes à votre potager pour ne voir que celles-ci.",
    now: "maintenant",
    months: ["Janv", "Févr", "Mars", "Avr", "Mai", "Juin", "Juil", "Août", "Sept", "Oct", "Nov", "Déc"],
    months_long: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    days: ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"],
    today: "Aujourd'hui",
    buy: "Acheter des graines",
  },
  de: {
    title: "Gemüsegarten",
    tabs: { today: "Heute", activities: "Aktivitäten", raising: "Vorziehen", notebook: "Notizbuch", month: "Diesen Monat", garden: "Mein Garten", agenda: "Gartentagebuch", plan: "Gartenplaner", yearplan: "Jahresplan", seeds: "Saatgut", health: "Pflanzengesundheit", calendar: "Kalender", guide: "Pflanzenlexikon", support: "Helferpflanzen", microgreens: "Microgreens", weather: "Wetterrückblick", examples: "Beispielgärten", faq: "Häufige Fragen", preferences: "Einstellungen" },
    pressure: "Luftdruck",
    trends: { steady: "stabil", rising: "steigt", rising_fast: "steigt schnell", falling: "fällt", falling_fast: "fällt schnell" },
    weather_link: "Wetter der Vergangenheit ansehen",
    log: { sow_indoors: "Drinnen ausgesät", sow_outdoors: "Draußen ausgesät", plant_out: "Ausgepflanzt", set_out: "Gesteckt", fertilize: "Gedüngt", water: "Gegossen", problem: "Problem entdeckt", photo: "Foto hinzugefügt", checkup: "Zwischenstand", prick_out: "Pikiert", thin: "Ausgedünnt", cuttings: "Stecklinge geschnitten", care: "Gepflegt", harvest: "Geerntet" },
    add_photo: "Foto", write_note: "Notiz",
    add_photo_title: "Eigenes Foto hinzufügen",
    photos: (n) => `${n} Fotos`,
    photo_busy: "Foto wird hochgeladen…",
    log_do: { sow_indoors: "Drinnen ausgesät", sow_outdoors: "Draußen ausgesät", plant_out: "Ausgepflanzt", set_out: "Gesteckt", fertilize: "Gedüngt", water: "Gegossen", problem: "Problem entdeckt", harvest: "Geerntet" },
    log_title: "Was hast du gemacht?",
    log_plant: "Welche Pflanze? Z. B. Tomate",
    log_saved: (a, p) => `Gespeichert: ${p}, ${a.toLowerCase()}. Gut gemacht!`,
    log_need_plant: "Wähle zuerst eine Pflanze.",
    year_title: (y) => `Jahresübersicht ${y}`,
    year_empty: "Dieses Jahr ist noch nichts eingetragen. Trage oben ein, was du säst oder pflanzt, dann siehst du hier alles auf einen Blick.",
    planned: "Geplante Düngung",
    feed_title: "Düngekalender",
    feed_every: (d) => (d % 7 === 0 ? (d === 7 ? "jede Woche" : `alle ${d / 7} Wochen`) : `alle ${d} Tage`),
    feed_due: (n) => (n < 0 ? `${-n} Tage zu spät` : n === 0 ? "heute" : n === 1 ? "morgen" : `in ${n} Tagen`),
    feed_now: "Gedüngt",
    feed_wait: "nach dem Auspflanzen",
    feed_none: "Noch keine Pflanzen zu düngen. Das beginnt, sobald eine Pflanze draußen in der Erde steht.",
    diary_title: "Tagebuch",
    diary_empty: "Dein Tagebuch ist noch leer.",
    friends: "Gute Nachbarn",
    enemies: "Nicht neben",
    clash: (names) => `Achtung: ${names} steht schon in deinem Garten. Pflanze sie nicht nebeneinander.`,
    good_match: (names) => `Prima: ${names} aus deinem Garten wächst gern daneben.`,
    bad_neighbour: "Schlechter Nachbar",
    germ: "keimt ab",
    plan_actions: { sow_indoors: "Drinnen säen", sow_outdoors: "Draußen säen", plant_out: "Auspflanzen", set_out: "Knollen oder Zwiebeln stecken" },
    harvest_from: (d) => `Ernte etwa ab ${d}`,
    no_date: "Noch kein Saat- oder Pflanzdatum",
    pick_date: "Datum wählen",
    change_date: "Anderes Datum",
    week: "Woche",
    water_amount_title: "Richtwert: Liter Wasser pro m² und Woche, bei Regen weniger",
    spacing_title: "Abstand in der Reihe × zwischen den Reihen",
    tips_title: "Anbautipps",
    tip_labels: { about: "Über diese Sorte", thinning: "Säen und ausdünnen", water: "Gießen", fertilizer: "Düngen", care: "Besonders beachten", bolting: "Blüte und Schießen", after: "Nach der Ernte", expert: "Extra-Tipp", taste: "Geschmack", cooking: "Zubereitung", dishes: "Gerichte", flower: "Blüten essen", caution: "Vorsicht" },
    kitchen_title: "In der Küche",
    plan_new_bed: "Neues Beet",
    plan_size: "Garten",
    plan_save: "Speichern",
    plan_empty: "Zeichne deinen Garten: Lege dein erstes Beet an und ziehe es an die richtige Stelle.",
    bed_name: "Name",
    bed_width: "Breite (cm)",
    bed_length: "Länge (cm)",
    bed_delete: "Beet löschen",
    bed_plants: "In diesem Beet",
    bed_none: "In diesem Beet ist noch nichts. Füge unten eine Pflanze hinzu.",
    bed_add: "Eine Pflanze in dieses Beet setzen",
    bed_add_placeholder: "Z. B. Möhre",
    bed_put: "Einsetzen",
    no_bed: "Noch in keinem Beet",
    rotation: (names) => `Fruchtfolge: ${names} stand hier vor Kurzem. Setze diese Familie besser 3 Jahre lang woandershin.`,
    rotation_short: (y) => `Fruchtfolge: gleiche Familie hier ${y}`,
    bed_friend: (names) => `Guter Nachbar in diesem Beet: ${names}.`,
    bed_enemy: (names) => `Schlechter Nachbar in diesem Beet: ${names}.`,
    take_out: "Aus dem Beet nehmen",
    meters: "m",
    next_title: "Was kann danach kommen?",
    next_hint: "Passt jetzt in dieses Beet: nicht die Familie der Vorkultur und keine schlechten Nachbarn.",
    between_title: "Zwischenkultur",
    between_hint: "Schnelle Kulturen, die zwischen die Pflanzen in diesem Beet passen.",
    amount: "Wie viel? (bei der Ernte)",
    units: { kg: "kg", g: "Gramm", lb: "lb", oz: "oz", pieces: "Stück", bunches: "Bund" },
    photo: "Foto",
    photo_added: "Foto hinzugefügt",
    harvest_title: (y) => `Ernte ${y}`,
    harvest_total: (kg) => `Insgesamt ${kg} geerntet. Guten Appetit!`,
    review_title: (y) => `Rückblick auf ${y}`,
    review_hint: "Wie waren deine Pflanzen? Vergib Sterne und wähle, ob du sie nächstes Jahr wieder möchtest.",
    review_empty: "In diesem Jahr gibt es noch keine Pflanzen. Nach der Saison kannst du sie hier bewerten.",
    review_note: "Was lief gut, was nicht?",
    verdicts: { repeat: "Wieder", maybe: "Vielleicht", avoid: "Nie wieder" },
    verdict_icons: { repeat: "👍", maybe: "🤔", avoid: "👎" },
    next_year: "Nächstes Jahr wieder",
    never_again: "Lieber nicht mehr",
    your_review: (v, y) => `Dein Urteil (${y}): ${v}`,
    best_title: "Bester Tag zum…",
    best_task: { sow: "Säen und Pflanzen", fertilize: "Düngen", water: "Gießen" },
    best_reason: {
      rain_after: "trocken, danach ein Schauer",
      mild: "mild und trocken",
      dry: "trockenes Wetter",
      none: "kein guter Tag in den nächsten Tagen",
      rain_coming: "es kommt Regen, warte noch",
      hot: "warm: abends gießen",
    },
    today_word: "heute",
    tomorrow_word: "morgen",
    harvest_empty: "Noch keine Ernte eingetragen. Wähle Geerntet und gib die Menge ein, dann wächst deine Ernte hier mit.",
    water_title: "Gießen",
    water_reason: {
      empty: () => "In diesem Beet ist noch nichts.",
      ok: (w) => (w.dry_days !== null && w.dry_days !== undefined ? `Letztes Wasser vor ${w.dry_days} Tagen. Noch in Ordnung.` : "Noch in Ordnung."),
      dry_days: (w) => `${w.dry_days} trockene Tage. Zeit zum Gießen!`,
      dry_weather: () => "Trocken und warm: Bitte gießen.",
      rain_coming: (w) => `Es kommt Regen (${w.rain_coming}). Warte noch etwas.`,
      sensor_dry: (w) => `Bodenfeuchte ${Math.round(w.moisture)} %: zu trocken, bitte gießen.`,
      sensor_ok: (w) => `Bodenfeuchte ${Math.round(w.moisture)} %: feucht genug.`,
    },
    water_done: "Gegossen",
    water_valve: (m) => `Ventil öffnen (${m} min)`,
    water_last: (d) => `Zuletzt gegossen: ${d}`,
    water_beds: (b) => `Gieße diese Beete: ${b}`,
    moisture: "Bodenfeuchtesensor",
    valve: "Smartes Ventil",
    optional: "optional",
    health_check: "Was fehlt meiner Pflanze?",
    health_hint: "Mach ein Foto vom Blatt oder von der Frucht. Die KI von Home Assistant schaut es an und schlägt natürliche Mittel vor.",
    health_go: "KI fragen",
    health_busy: "Die KI schaut…",
    health_need_photo: "Wähle zuerst ein Foto.",
    health_healthy: "Deine Pflanze sieht gesund aus! 💚",
    confidence: { low: "unsicher", medium: "ziemlich sicher", high: "sicher" },
    remedies: "Natürliche Mittel",
    health_log: "Ins Tagebuch",
    health_logged: "Im Tagebuch eingetragen.",
    by: "von",
    watch_title: "Darauf diesen Monat achten",
    prevent_next: "Nächstes Mal vorbeugen",
    greet: { morning: "Guten Morgen!", afternoon: "Guten Tag!", evening: "Guten Abend!", night: "Gute Nacht!" },
    cheer_sow: (n) => `Diesen Monat kannst du ${n} Kulturen säen. Los geht's!`,
    cheer_harvest: (n) => `${n} deiner Pflanzen ${n === 1 ? "ist" : "sind"} jetzt erntereif. Guten Appetit!`,
    cheer_rest: "Ein ruhiger Monat im Garten: Zeit, die neue Saison zu planen.",
    cheer_garden: (n) => (n === 1 ? "In deinem Garten wächst 1 Pflanze." : `In deinem Garten wachsen ${n} Pflanzen.`),
    sow_indoors: "Drinnen säen",
    sow_outdoors: "Draußen säen",
    plant_out: "Auspflanzen",
    harvest: "Ernten",
    frost: "Nachtfrost möglich",
    frost_plants: "Abdecken",
    cold: "Kalte Nacht",
    cold_plants: "Zu kalt für",
    water: "Trocken und warm: Gieße deinen Garten",
    no_warnings: "Im Garten ist alles in Ordnung",
    tip: "Tipp des Tages",
    add_placeholder: "Was pflanzt du? Z. B. Tomate",
    add: "Hinzufügen",
    adding: "Wird hinzugefügt…",
    harvested: "Geerntet",
    mark_harvested: "Geerntet",
    remove: "Entfernen",
    planted: "Gepflanzt",
    days_left: (n) => (n <= 0 ? "Fast erntereif" : `Noch etwa ${n} Tage bis zur Ernte`),
    not_eaten: "Diese Pflanze isst man nicht, sie hilft deinen anderen Pflanzen",
    harvest_states: { ready: "Erntereif!", pick: "Ernte, was du brauchst", picked: "Geerntet", over: "Die Erntezeit ist vorbei" },
    none_ripe: "In deinem Garten ist gerade nichts reif",
    empty_garden: "Dein Garten ist noch leer. Füge oben deine erste Pflanze hinzu und sieh ihr beim Wachsen zu!",
    wizard: "Assistent starten",
    ai_note: "Von der KI ergänzt", no_data: "Zu dieser Pflanze sind keine Anbaudaten bekannt. Richte eine KI ein, dann ergänzt sie die Daten, wenn du eine neue Pflanze hinzufügst.",
    yours: "in deinem Garten",
    nothing: "Diesen Monat nichts",
    not_setup: "Harvestino wurde nicht gefunden. Installiere die Integration Harvestino und richte sie ein.",
    no_weather: "Keine Wetterdaten. Wähle in den Harvestino-Einstellungen eine Wetterquelle.",
    climate: {
      temperate: "Gemäßigtes Seeklima", oceanic: "Milde Meeresküste", continental: "Kontinental", plains: "Langer, heißer Sommer", cool: "Kühl", nordic: "Kurzer Sommer", mild: "Mild", inland: "Trockenes Binnenland", warm: "Fast kein Frost", tropical: "Ohne Frost, tropisch",
      cool_south: "Südhalbkugel, kühles Hochland", temperate_south: "Südhalbkugel, gemäßigt mit Frost", mild_south: "Südhalbkugel, mild, leichter Frost", inland_south: "Südhalbkugel, trockenes Binnenland", warm_south: "Südhalbkugel, fast kein Frost", subtropical_south: "Südhalbkugel, subtropisch", tropical_south: "Südhalbkugel, tropisch",
      auto: "nach deinem Standort", chosen: "selbst gewählt",
    },
    all_crops: "Alle Kulturen. Füge Pflanzen zu deinem Garten hinzu, um nur diese zu sehen.",
    now: "jetzt",
    months: ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"],
    months_long: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
    days: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"],
    today: "Heute",
    buy: "Saatgut kaufen",
  },
  it: {
    title: "Orto",
    pressure: "Pressione atmosferica",
    trends: { steady: "stabile", rising: "in aumento", rising_fast: "in rapido aumento", falling: "in calo", falling_fast: "in rapido calo" },
    tabs: { today: "Oggi", activities: "Lavori", raising: "Semina al riparo", notebook: "Quaderno", month: "Questo mese", garden: "Il mio orto", agenda: "Diario", plan: "Pianificatore", yearplan: "Piano annuale", seeds: "Semi", health: "Salute", calendar: "Calendario", guide: "Enciclopedia", support: "Piante alleate", microgreens: "Microgreens", weather: "Storico del meteo", examples: "Orti di esempio", faq: "Domande frequenti", preferences: "Preferenze" },
    weather_link: "Guarda il meteo del passato",
    log: { sow_indoors: "Seminato al chiuso", sow_outdoors: "Seminato all'aperto", plant_out: "Trapiantato fuori", set_out: "Piantato", fertilize: "Concimato", water: "Annaffiato", problem: "Problema visto", photo: "Foto aggiunta", checkup: "Controllo", prick_out: "Ripicchettato", thin: "Diradato", cuttings: "Fatte talee", care: "Curato", harvest: "Raccolto" },
    add_photo: "Foto", write_note: "Nota", add_photo_title: "Aggiungi una tua foto", photos: (n) => `${n} foto`, photo_busy: "Carico la foto…",
    log_do: { sow_indoors: "Seminato al chiuso", sow_outdoors: "Seminato all'aperto", plant_out: "Trapiantato fuori", set_out: "Piantato", fertilize: "Concimato", water: "Annaffiato", problem: "Problema visto", harvest: "Raccolto" },
    log_title: "Che cosa hai fatto?", log_plant: "Quale pianta? Per es. Pomodoro", log_saved: (a, p) => `Salvato: ${p}, ${a.toLowerCase()}. Ottimo lavoro!`, log_need_plant: "Prima scegli una pianta.",
    year_title: (y) => `Panoramica del ${y}`, year_empty: "Quest'anno non c'è ancora niente. Annota qui sopra che cosa semini o pianti e lo vedrai tutto insieme.",
    planned: "Concimazione prevista", feed_title: "Calendario di concimazione", feed_every: (d) => (d % 7 === 0 ? (d === 7 ? "ogni settimana" : `ogni ${d / 7} settimane`) : `ogni ${d} giorni`),
    feed_due: (n) => (n < 0 ? `${-n} ${n === -1 ? "giorno" : "giorni"} di ritardo` : n === 0 ? "oggi" : n === 1 ? "domani" : `tra ${n} giorni`), feed_now: "Concimato", feed_wait: "dopo il trapianto",
    feed_none: "Ancora nessuna pianta da concimare. Si comincia quando una pianta è in terra all'aperto.", diary_title: "Diario", diary_empty: "Il tuo diario è ancora vuoto.",
    friends: "Buoni vicini", enemies: "Da tenere lontani", clash: (names) => `Attenzione: nel tuo orto c'è già ${names}. Non metterli uno accanto all'altro.`, good_match: (names) => `Bene: ${names} nel tuo orto ci sta volentieri accanto.`, bad_neighbour: "Cattivo vicino", germ: "germina da",
    plan_actions: { sow_indoors: "Seminare al chiuso", sow_outdoors: "Seminare all'aperto", plant_out: "Trapiantare fuori", set_out: "Piantare bulbi o tuberi" }, harvest_from: (d) => `Raccolto dal ${d} circa`,
    no_date: "Ancora senza data di semina o trapianto", pick_date: "Scegli una data", change_date: "Cambia data", week: "settimana", water_amount_title: "Indicazione: litri d'acqua per m² a settimana, meno se piove", spacing_title: "Distanza sulla fila × tra le file",
    tips_title: "Come si coltiva", tip_labels: { about: "Su questa varietà", thinning: "Semina e diradamento", water: "Annaffiatura", fertilizer: "Concimazione", care: "Da tenere d'occhio", bolting: "Fioritura e montata a seme", after: "Dopo il raccolto", expert: "Consiglio in più", taste: "Sapore", cooking: "In cucina", dishes: "Piatti", flower: "Mangiare i fiori", caution: "Attenzione" }, kitchen_title: "In cucina",
    plan_new_bed: "Nuova aiuola", plan_size: "Orto", plan_save: "Salva", plan_empty: "Disegna il tuo orto: crea la prima aiuola e trascinala al posto giusto.",
    bed_name: "Nome", bed_width: "Larghezza (cm)", bed_length: "Lunghezza (cm)", bed_delete: "Elimina aiuola", bed_plants: "In questa aiuola", bed_none: "Qui non c'è ancora niente. Aggiungi una pianta qui sotto.",
    bed_add: "Metti una pianta in questa aiuola", bed_add_placeholder: "Per es. Carota", bed_put: "Metti", no_bed: "Ancora senza aiuola",
    rotation: (names) => `Rotazione: qui di recente è cresciuto ${names}. Per 3 anni è meglio mettere questa famiglia altrove.`, rotation_short: (y) => `Rotazione: stessa famiglia qui nel ${y}`,
    bed_friend: (names) => `Buon vicino in questa aiuola: ${names}.`, bed_enemy: (names) => `Cattivo vicino in questa aiuola: ${names}.`, take_out: "Togli dall'aiuola", meters: "m",
    next_title: "Che cosa ci metto dopo?", next_hint: "Adatte ora a questa aiuola: non della famiglia della coltura precedente e senza cattivi vicini.", between_title: "Negli spazi", between_hint: "Colture veloci che stanno tra le piante di questa aiuola.",
    amount: "Quanto? (per il raccolto)", units: { kg: "kg", g: "grammi", lb: "lb", oz: "oz", pieces: "pezzi", bunches: "mazzi" }, photo: "Foto", photo_added: "Foto aggiunta",
    harvest_title: (y) => `Raccolto ${y}`, harvest_total: (kg) => `${kg} raccolti in tutto. Buon appetito!`,
    review_title: (y) => `Uno sguardo al ${y}`, review_hint: "Come sono andate le tue piante? Dai le stelle e scegli se le vuoi ancora l'anno prossimo.", review_empty: "Quest'anno ancora nessuna pianta. Dopo la stagione potrai valutarle qui.", review_note: "Che cosa è andato bene o male?",
    verdicts: { repeat: "Di nuovo", maybe: "Forse", avoid: "Mai più" }, verdict_icons: { repeat: "👍", maybe: "🤔", avoid: "👎" }, next_year: "Di nuovo l'anno prossimo", never_again: "Meglio di no", your_review: (v, y) => `Il tuo giudizio (${y}): ${v}`,
    best_title: "Il giorno migliore per…", best_task: { sow: "Seminare e piantare", fertilize: "Concimare", water: "Annaffiare" }, best_reason: { rain_after: "asciutto, poi un po' di pioggia", mild: "mite e asciutto", dry: "tempo asciutto", none: "nessun giorno adatto nei prossimi giorni", rain_coming: "arriva la pioggia, aspetta", hot: "caldo: annaffia la sera" }, today_word: "oggi", tomorrow_word: "domani",
    harvest_empty: "Ancora nessun raccolto. Scegli Raccolto e indica quanto: lo vedrai crescere qui.",
    water_title: "Acqua", water_reason: { empty: () => "In questa aiuola non c'è ancora niente.", ok: (w) => (w.dry_days !== null && w.dry_days !== undefined ? `${w.dry_days} ${w.dry_days === 1 ? "giorno" : "giorni"} dall'ultima acqua. Va ancora bene.` : "Va ancora bene."), dry_days: (w) => `${w.dry_days} giorni asciutti. È ora di annaffiare!`, dry_weather: () => "Tempo asciutto e caldo: annaffia.", rain_coming: (w) => `Arriva la pioggia (${w.rain_coming}). Aspetta ancora.`, sensor_dry: (w) => `Umidità del terreno ${Math.round(w.moisture)}%: troppo asciutto, annaffia.`, sensor_ok: (w) => `Umidità del terreno ${Math.round(w.moisture)}%: abbastanza umido.` },
    water_done: "Annaffiato", water_valve: (m) => `Apri la valvola (${m} min)`, water_last: (d) => `Ultima annaffiatura: ${d}`, water_beds: (b) => `Annaffia queste aiuole: ${b}`,
    moisture: "Sensore di umidità del terreno", valve: "Valvola intelligente", optional: "facoltativo",
    health_check: "Che cos'ha la mia pianta?", health_hint: "Fotografa la foglia o il frutto. L'IA di Home Assistant guarda la foto e propone rimedi naturali.", health_go: "Fai guardare all'IA", health_busy: "L'IA sta guardando…", health_need_photo: "Prima scegli una foto.",
    health_healthy: "La tua pianta sembra sana! 💚", confidence: { low: "non sicuro", medium: "abbastanza sicuro", high: "sicuro" }, remedies: "Rimedi naturali", health_log: "Aggiungi al diario", health_logged: "Aggiunto al tuo diario.",
    by: "da", watch_title: "Attenzione in questo mese", prevent_next: "Come evitarlo la prossima volta",
    greet: { morning: "Buongiorno!", afternoon: "Buon pomeriggio!", evening: "Buonasera!", night: "Buonanotte!" },
    cheer_sow: (n) => `Questo mese puoi seminare ${n} colture. Si comincia!`, cheer_harvest: (n) => (n === 1 ? "Una tua pianta è pronta da raccogliere. Buon appetito!" : `${n} tue piante sono pronte da raccogliere. Buon appetito!`), cheer_rest: "Un mese tranquillo nell'orto: il momento di pensare alla nuova stagione.", cheer_garden: (n) => `Nel tuo orto crescono ${n} piante.`,
    sow_indoors: "Seminare al chiuso", sow_outdoors: "Seminare all'aperto", plant_out: "Trapiantare fuori", harvest: "Raccogliere",
    frost: "Possibile gelo notturno", frost_plants: "Copri", cold: "Notte fredda", cold_plants: "Troppo freddo per", water: "Asciutto e caldo: annaffia l'orto", no_warnings: "Tutto bene nell'orto", tip: "Consiglio del giorno",
    add_placeholder: "Che cosa pianti? Per es. Pomodoro", add: "Aggiungi", adding: "Aggiungo…", harvested: "Raccolto", mark_harvested: "Raccolto", remove: "Togli",
    planted: "Piantato", days_left: (n) => (n <= 0 ? "Quasi pronto da raccogliere" : `Circa ${n} ${n === 1 ? "giorno" : "giorni"} al raccolto`), not_eaten: "Questa pianta non si mangia: aiuta le altre", harvest_states: { ready: "Pronto da raccogliere!", pick: "Cogli quello che ti serve", picked: "Raccolto", over: "La stagione del raccolto è finita" }, none_ripe: "Ora nel tuo orto non c'è niente di maturo",
    empty_garden: "Il tuo orto è ancora vuoto. Aggiungi qui sopra la prima pianta e guardala crescere!", wizard: "Avvia la procedura guidata", ai_note: "Compilato dall'IA", no_data: "Per questa pianta non ci sono dati di coltivazione. Imposta un'IA: li compilerà quando aggiungi una nuova pianta.", yours: "nel tuo orto", nothing: "Niente questo mese",
    not_setup: "Harvestino non è stato trovato. Installa e configura l'integrazione Harvestino.", no_weather: "Nessun dato meteo. Scegli una fonte nelle impostazioni di Harvestino.",
    climate: { temperate: "Temperato, marittimo", oceanic: "Costa dal clima mite", continental: "Continentale", plains: "Estate lunga e calda", cool: "Fresco", nordic: "Estate corta", mild: "Mite", inland: "Interno asciutto", warm: "Quasi senza gelo", tropical: "Senza gelo, tropicale", cool_south: "Emisfero sud, altopiani freschi", temperate_south: "Emisfero sud, temperato con gelo", mild_south: "Emisfero sud, mite, gelo leggero", inland_south: "Emisfero sud, interno asciutto", warm_south: "Emisfero sud, quasi senza gelo", subtropical_south: "Emisfero sud, subtropicale", tropical_south: "Emisfero sud, tropicale", auto: "in base alla posizione", chosen: "scelto da te" },
    all_crops: "Tutte le colture. Aggiungi piante al tuo orto per vedere solo quelle.", now: "ora",
    months: ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"], months_long: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"], days: ["dom", "lun", "mar", "mer", "gio", "ven", "sab"], today: "Oggi", buy: "Compra i semi",
  },
  pl: {
    title: "Ogród warzywny",
    pressure: "Ciśnienie powietrza",
    trends: { steady: "stabilne", rising: "rośnie", rising_fast: "szybko rośnie", falling: "spada", falling_fast: "szybko spada" },
    tabs: { today: "Dzisiaj", activities: "Prace", raising: "Rozsada", notebook: "Notatnik", month: "Ten miesiąc", garden: "Mój ogród", agenda: "Dziennik ogrodu", plan: "Planer ogrodu", yearplan: "Plan roczny", seeds: "Nasiona", health: "Zdrowie roślin", calendar: "Kalendarz", guide: "Encyklopedia", support: "Rośliny pomocne", microgreens: "Mikroliście", weather: "Historia pogody", examples: "Przykładowe ogrody", faq: "Częste pytania", preferences: "Ustawienia" },
    weather_link: "Zobacz pogodę z przeszłości",
    log: { sow_indoors: "Wysiano w domu", sow_outdoors: "Wysiano do gruntu", plant_out: "Wysadzono", set_out: "Posadzono", fertilize: "Nawieziono", water: "Podlano", problem: "Zauważono problem", photo: "Dodano zdjęcie", checkup: "Kontrola", prick_out: "Przepikowano", thin: "Przerwano siewki", cuttings: "Pobrano sadzonki", care: "Wykonano pielęgnację", harvest: "Zebrano" },
    add_photo: "Zdjęcie", write_note: "Notatka", add_photo_title: "Dodaj własne zdjęcie", photos: (n) => `${n} ${plural(n, "zdjęcie", "zdjęcia", "zdjęć")}`, photo_busy: "Przesyłam zdjęcie…",
    log_do: { sow_indoors: "Wysiano w domu", sow_outdoors: "Wysiano do gruntu", plant_out: "Wysadzono", set_out: "Posadzono", fertilize: "Nawieziono", water: "Podlano", problem: "Zauważono problem", harvest: "Zebrano" },
    log_title: "Co zrobiono?", log_plant: "Która roślina? Np. Pomidor", log_saved: (a, p) => `Zapisano: ${p}, ${a.toLowerCase()}. Dobra robota!`, log_need_plant: "Najpierw wybierz roślinę.",
    year_title: (y) => `Przegląd roku ${y}`, year_empty: "W tym roku nic jeszcze nie zapisano. Zapisz powyżej, co siejesz lub sadzisz, a zobaczysz tu wszystko naraz.",
    planned: "Planowane nawożenie", feed_title: "Plan nawożenia", feed_every: (d) => (d % 7 === 0 ? (d === 7 ? "co tydzień" : `co ${d / 7} ${plural(d / 7, "tydzień", "tygodnie", "tygodni")}`) : `co ${d} dni`),
    feed_due: (n) => (n < 0 ? `${-n} ${n === -1 ? "dzień" : "dni"} po terminie` : n === 0 ? "dzisiaj" : n === 1 ? "jutro" : `za ${n} dni`), feed_now: "Nawieziono", feed_wait: "po wysadzeniu",
    feed_none: "Nie ma jeszcze roślin do nawożenia. Zaczyna się, gdy roślina rośnie na zewnątrz w ziemi.", diary_title: "Dziennik", diary_empty: "Twój dziennik jest jeszcze pusty.",
    friends: "Dobrzy sąsiedzi", enemies: "Trzymaj z dala", clash: (names) => `Uwaga: w Twoim ogrodzie jest już ${names}. Nie sadź ich obok siebie.`, good_match: (names) => `Dobrze: ${names} w Twoim ogrodzie to dobre sąsiedztwo.`, bad_neighbour: "Zły sąsiad", germ: "kiełkuje od",
    plan_actions: { sow_indoors: "Siew w domu", sow_outdoors: "Siew do gruntu", plant_out: "Wysadzanie", set_out: "Sadzenie cebul lub bulw" }, harvest_from: (d) => `Zbiory od około ${d}`,
    no_date: "Bez daty siewu lub sadzenia", pick_date: "Wybierz datę", change_date: "Zmień datę", week: "tydzień", water_amount_title: "Wskazówka: litry wody na m² tygodniowo, mniej, gdy pada", spacing_title: "Odstęp w rzędzie × między rzędami",
    tips_title: "Uprawa", tip_labels: { about: "O tej odmianie", thinning: "Siew i przerywanie", water: "Podlewanie", fertilizer: "Nawożenie", care: "Na co uważać", bolting: "Kwitnienie i wybijanie w pęd", after: "Po zbiorach", expert: "Dodatkowa wskazówka", taste: "Smak", cooking: "W kuchni", dishes: "Potrawy", flower: "Jadalne kwiaty", caution: "Uwaga" }, kitchen_title: "W kuchni",
    plan_new_bed: "Nowa grządka", plan_size: "Ogród", plan_save: "Zapisz", plan_empty: "Narysuj swój ogród: utwórz pierwszą grządkę i przeciągnij ją na właściwe miejsce.",
    bed_name: "Nazwa", bed_width: "Szerokość (cm)", bed_length: "Długość (cm)", bed_delete: "Usuń grządkę", bed_plants: "Na tej grządce", bed_none: "Na tej grządce nic jeszcze nie ma. Dodaj roślinę poniżej.",
    bed_add: "Umieść roślinę na tej grządce", bed_add_placeholder: "Np. Marchew", bed_put: "Umieść", no_bed: "Jeszcze bez grządki",
    rotation: (names) => `Płodozmian: niedawno rosło tu: ${names}. Przez 3 lata lepiej sadzić tę rodzinę gdzie indziej.`, rotation_short: (y) => `Płodozmian: ta sama rodzina tutaj w ${y}`,
    bed_friend: (names) => `Dobry sąsiad na tej grządce: ${names}.`, bed_enemy: (names) => `Zły sąsiad na tej grządce: ${names}.`, take_out: "Zabierz z grządki", meters: "m",
    next_title: "Co może być następne?", next_hint: "Pasuje teraz do tej grządki: inna rodzina niż poprzednio i bez złych sąsiadów.", between_title: "Między rośliny", between_hint: "Szybkie rośliny, które zmieszczą się między innymi na tej grządce.",
    amount: "Ile? (przy zbiorach)", units: { kg: "kg", g: "g", lb: "lb", oz: "oz", pieces: "szt.", bunches: "pęczki" }, photo: "Zdjęcie", photo_added: "Dodano zdjęcie",
    harvest_title: (y) => `Zbiory ${y}`, harvest_total: (kg) => `Zebrano razem ${kg}. Smacznego!`,
    review_title: (y) => `Podsumowanie roku ${y}`, review_hint: "Jak poradziły sobie rośliny? Przyznaj gwiazdki i wybierz, czy chcesz je znów za rok.", review_empty: "W tym roku nie ma jeszcze roślin. Po sezonie ocenisz je tutaj.", review_note: "Co się udało, a co nie?",
    verdicts: { repeat: "Znowu", maybe: "Może", avoid: "Nigdy więcej" }, verdict_icons: { repeat: "👍", maybe: "🤔", avoid: "👎" }, next_year: "Znowu za rok", never_again: "Raczej już nie", your_review: (v, y) => `Twoja ocena (${y}): ${v}`,
    best_title: "Najlepszy dzień na…", best_task: { sow: "Siew i sadzenie", fertilize: "Nawożenie", water: "Podlewanie" }, best_reason: { rain_after: "sucho, potem deszcz", mild: "łagodnie i sucho", dry: "sucha pogoda", none: "w najbliższych dniach brak dobrego dnia", rain_coming: "nadchodzi deszcz, poczekaj", hot: "ciepło: podlewaj wieczorem" }, today_word: "dzisiaj", tomorrow_word: "jutro",
    harvest_empty: "Nie zapisano jeszcze zbiorów. Wybierz Zebrano i podaj ilość, a zobaczysz tu swoje plony.",
    water_title: "Woda", water_reason: { empty: () => "Na tej grządce nic jeszcze nie ma.", ok: (w) => (w.dry_days !== null && w.dry_days !== undefined ? `${w.dry_days} ${w.dry_days === 1 ? "dzień" : "dni"} od deszczu lub podlania. Jeszcze w porządku.` : "Jeszcze w porządku."), dry_days: (w) => `Suche dni: ${w.dry_days}. Pora podlać!`, dry_weather: () => "Sucho i ciepło: podlej.", rain_coming: (w) => `Nadchodzi deszcz (${w.rain_coming}). Jeszcze poczekaj.`, sensor_dry: (w) => `Wilgotność gleby ${Math.round(w.moisture)}%: za sucho, podlej.`, sensor_ok: (w) => `Wilgotność gleby ${Math.round(w.moisture)}%: wystarczy.` },
    water_done: "Podlano", water_valve: (m) => `Otwórz zawór (${m} min)`, water_last: (d) => `Ostatnie podlewanie: ${d}`, water_beds: (b) => `Podlej te grządki: ${b}`,
    moisture: "Czujnik wilgotności gleby", valve: "Inteligentny zawór", optional: "opcjonalnie",
    health_check: "Co dolega mojej roślinie?", health_hint: "Zrób zdjęcie liścia lub owocu. SI z Home Assistant obejrzy je i podpowie naturalne sposoby.", health_go: "Pokaż SI", health_busy: "SI ogląda zdjęcie…", health_need_photo: "Najpierw wybierz zdjęcie.",
    health_healthy: "Twoja roślina wygląda zdrowo! 💚", confidence: { low: "niepewne", medium: "dość pewne", high: "pewne" }, remedies: "Naturalne sposoby", health_log: "Dodaj do dziennika", health_logged: "Dodano do dziennika.",
    by: "przez", watch_title: "Uważaj w tym miesiącu", prevent_next: "Jak temu zapobiec następnym razem",
    greet: { morning: "Dzień dobry!", afternoon: "Dzień dobry!", evening: "Dobry wieczór!", night: "Dobranoc!" },
    cheer_sow: (n) => `W tym miesiącu możesz wysiać ${n} ${plural(n, "gatunek", "gatunki", "gatunków")}. Do dzieła!`, cheer_harvest: (n) => `Do zbioru: ${n} ${plural(n, "roślina", "rośliny", "roślin")}. Smacznego!`, cheer_rest: "Spokojny miesiąc w ogrodzie: pora zaplanować nowy sezon.", cheer_garden: (n) => `W Twoim ogrodzie: ${n} ${plural(n, "roślina", "rośliny", "roślin")}.`,
    sow_indoors: "Siew w domu", sow_outdoors: "Siew do gruntu", plant_out: "Wysadzanie", harvest: "Zbiory",
    frost: "Możliwy nocny przymrozek", frost_plants: "Okryj", cold: "Zimna noc", cold_plants: "Za zimno dla", water: "Sucho i ciepło: podlej ogród", no_warnings: "W ogrodzie wszystko dobrze", tip: "Wskazówka dnia",
    add_placeholder: "Co sadzisz? Np. Pomidor", add: "Dodaj", adding: "Dodaję…", harvested: "Zebrano", mark_harvested: "Zebrano", remove: "Usuń",
    planted: "Posadzono", days_left: (n) => (n <= 0 ? "Prawie gotowe do zbioru" : `Do zbiorów około ${n} ${n === 1 ? "dzień" : "dni"}`), not_eaten: "Tej rośliny się nie je, pomaga innym Twoim roślinom", harvest_states: { ready: "Gotowe do zbioru!", pick: "Zrywaj, ile potrzebujesz", picked: "Zebrano", over: "Pora zbiorów minęła" }, none_ripe: "Nic w Twoim ogrodzie nie jest teraz dojrzałe",
    empty_garden: "Twój ogród jest jeszcze pusty. Dodaj powyżej pierwszą roślinę i patrz, jak rośnie!", wizard: "Uruchom kreator", ai_note: "Uzupełnione przez SI", no_data: "Brak danych o uprawie tej rośliny. Skonfiguruj SI, a uzupełni je, gdy dodasz nową roślinę.", yours: "w Twoim ogrodzie", nothing: "Nic w tym miesiącu",
    not_setup: "Nie znaleziono Harvestino. Zainstaluj i skonfiguruj integrację Harvestino.", no_weather: "Brak danych pogodowych. Wybierz źródło pogody w ustawieniach Harvestino.",
    climate: { temperate: "Umiarkowany, morski", oceanic: "Łagodne wybrzeże", continental: "Kontynentalny", plains: "Długie, gorące lato", cool: "Chłodny", nordic: "Krótkie lato", mild: "Łagodny", inland: "Suche wnętrze lądu", warm: "Prawie bez mrozu", tropical: "Bez mrozu, tropikalny", cool_south: "Półkula południowa, chłodne wyżyny", temperate_south: "Półkula południowa, umiarkowany z mrozem", mild_south: "Półkula południowa, łagodny, lekki mróz", inland_south: "Półkula południowa, suche wnętrze lądu", warm_south: "Półkula południowa, prawie bez mrozu", subtropical_south: "Półkula południowa, subtropikalny", tropical_south: "Półkula południowa, tropikalny", auto: "według położenia", chosen: "własny wybór" },
    all_crops: "Wszystkie rośliny. Dodaj rośliny do ogrodu, aby widzieć tylko je.", now: "teraz",
    months: ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"], months_long: ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"], days: ["nd", "pn", "wt", "śr", "cz", "pt", "sb"], today: "Dzisiaj", buy: "Kup nasiona",
  },
  pt: {
    title: "Horta",
    pressure: "Pressão atmosférica",
    trends: { steady: "estável", rising: "a subir", rising_fast: "a subir depressa", falling: "a descer", falling_fast: "a descer depressa" },
    tabs: { today: "Hoje", activities: "Trabalhos", raising: "Sementeira protegida", notebook: "Caderno", month: "Este mês", garden: "A minha horta", agenda: "Diário", plan: "Planeador", yearplan: "Plano anual", seeds: "Sementes", health: "Saúde", calendar: "Calendário", guide: "Enciclopédia", support: "Plantas companheiras", microgreens: "Microverdes", weather: "Histórico do tempo", examples: "Hortas de exemplo", faq: "Perguntas frequentes", preferences: "Preferências" },
    weather_link: "Ver o tempo do passado",
    log: { sow_indoors: "Semeado dentro de casa", sow_outdoors: "Semeado lá fora", plant_out: "Plantado lá fora", set_out: "Plantado", fertilize: "Adubado", water: "Regado", problem: "Problema detetado", photo: "Foto adicionada", checkup: "Verificação", prick_out: "Repicado", thin: "Desbastado", cuttings: "Estacas feitas", care: "Cuidado", harvest: "Colhido" },
    add_photo: "Foto", write_note: "Nota", add_photo_title: "Juntar uma foto sua", photos: (n) => `${n} ${n === 1 ? "foto" : "fotos"}`, photo_busy: "A enviar a foto…",
    log_do: { sow_indoors: "Semeado dentro de casa", sow_outdoors: "Semeado lá fora", plant_out: "Plantado lá fora", set_out: "Plantado", fertilize: "Adubado", water: "Regado", problem: "Problema detetado", harvest: "Colhido" },
    log_title: "O que fez?", log_plant: "Que planta? Por ex. Tomate", log_saved: (a, p) => `Guardado: ${p}, ${a.toLowerCase()}. Bom trabalho!`, log_need_plant: "Escolha primeiro uma planta.",
    year_title: (y) => `Resumo de ${y}`, year_empty: "Este ano ainda não há registos. Registe em cima o que semeia ou planta e veja aqui tudo de uma vez.",
    planned: "Adubação prevista", feed_title: "Plano de adubação", feed_every: (d) => (d % 7 === 0 ? (d === 7 ? "todas as semanas" : `a cada ${d / 7} semanas`) : `a cada ${d} dias`),
    feed_due: (n) => (n < 0 ? `${-n} ${n === -1 ? "dia" : "dias"} de atraso` : n === 0 ? "hoje" : n === 1 ? "amanhã" : `daqui a ${n} dias`), feed_now: "Adubado", feed_wait: "depois de plantar lá fora",
    feed_none: "Ainda não há plantas para adubar. Começa quando uma planta está na terra, lá fora.", diary_title: "Diário", diary_empty: "O seu diário ainda está vazio.",
    friends: "Bons vizinhos", enemies: "Manter longe de", clash: (names) => `Cuidado: já tem ${names} na sua horta. Não os plante lado a lado.`, good_match: (names) => `Boa escolha: ${names}, que já tem na horta, gosta de crescer ao lado.`, bad_neighbour: "Mau vizinho", germ: "germina a partir de",
    plan_actions: { sow_indoors: "Semear dentro de casa", sow_outdoors: "Semear lá fora", plant_out: "Plantar lá fora", set_out: "Plantar bolbos ou tubérculos" }, harvest_from: (d) => `Colheita a partir de cerca de ${d}`,
    no_date: "Ainda sem data de sementeira ou plantação", pick_date: "Escolher data", change_date: "Mudar data", week: "semana", water_amount_title: "Orientação: litros de água por m² por semana, menos quando chove", spacing_title: "Distância na fila × entre filas",
    tips_title: "Cultivo", tip_labels: { about: "Sobre esta variedade", thinning: "Sementeira e desbaste", water: "Rega", fertilizer: "Adubação", care: "Atenção especial", bolting: "Floração e espigamento", after: "Depois da colheita", expert: "Dica extra", taste: "Sabor", cooking: "Na cozinha", dishes: "Pratos", flower: "Comer as flores", caution: "Cuidado" }, kitchen_title: "Na cozinha",
    plan_new_bed: "Novo canteiro", plan_size: "Horta", plan_save: "Guardar", plan_empty: "Desenhe a sua horta: crie o primeiro canteiro e arraste-o para o sítio certo.",
    bed_name: "Nome", bed_width: "Largura (cm)", bed_length: "Comprimento (cm)", bed_delete: "Eliminar canteiro", bed_plants: "Neste canteiro", bed_none: "Ainda não há nada neste canteiro. Adicione uma planta em baixo.",
    bed_add: "Pôr uma planta neste canteiro", bed_add_placeholder: "Por ex. Cenoura", bed_put: "Pôr", no_bed: "Ainda sem canteiro",
    rotation: (names) => `Rotação: ${names} cresceu aqui há pouco tempo. Durante 3 anos é melhor pôr esta família noutro sítio.`, rotation_short: (y) => `Rotação: mesma família aqui em ${y}`,
    bed_friend: (names) => `Bom vizinho neste canteiro: ${names}.`, bed_enemy: (names) => `Mau vizinho neste canteiro: ${names}.`, take_out: "Tirar do canteiro", meters: "m",
    next_title: "O que pode vir a seguir?", next_hint: "Serve agora para este canteiro: não é da família da cultura anterior nem tem maus vizinhos.", between_title: "Pelo meio", between_hint: "Culturas rápidas que cabem entre as plantas deste canteiro.",
    amount: "Quanto? (na colheita)", units: { kg: "kg", g: "gramas", lb: "lb", oz: "oz", pieces: "unidades", bunches: "molhos" }, photo: "Foto", photo_added: "Foto adicionada",
    harvest_title: (y) => `Colheita de ${y}`, harvest_total: (kg) => `${kg} colhidos no total. Bom proveito!`,
    review_title: (y) => `Balanço de ${y}`, review_hint: "Como correram as suas plantas? Dê estrelas e escolha se as quer outra vez no próximo ano.", review_empty: "Ainda não há plantas este ano. Depois da época pode avaliá-las aqui.", review_note: "O que correu bem ou mal?",
    verdicts: { repeat: "Outra vez", maybe: "Talvez", avoid: "Nunca mais" }, verdict_icons: { repeat: "👍", maybe: "🤔", avoid: "👎" }, next_year: "Outra vez no próximo ano", never_again: "É melhor não repetir", your_review: (v, y) => `A sua avaliação (${y}): ${v}`,
    best_title: "Melhor dia para…", best_task: { sow: "Semear e plantar", fertilize: "Adubar", water: "Regar" }, best_reason: { rain_after: "seco, depois um aguaceiro", mild: "ameno e seco", dry: "tempo seco", none: "nenhum dia bom nos próximos dias", rain_coming: "vem aí chuva, espere", hot: "calor: regue ao fim do dia" }, today_word: "hoje", tomorrow_word: "amanhã",
    harvest_empty: "Ainda não há colheitas registadas. Escolha Colhido e indique quanto, para ver aqui a sua colheita crescer.",
    water_title: "Água", water_reason: { empty: () => "Ainda não há nada neste canteiro.", ok: (w) => (w.dry_days !== null && w.dry_days !== undefined ? `${w.dry_days} ${w.dry_days === 1 ? "dia" : "dias"} desde a última chuva ou rega. Ainda está bem.` : "Ainda está bem."), dry_days: (w) => `${w.dry_days} dias secos. Está na hora de regar!`, dry_weather: () => "Tempo seco e quente: regue.", rain_coming: (w) => `Vem aí chuva (${w.rain_coming}). Espere um pouco.`, sensor_dry: (w) => `Humidade do solo ${Math.round(w.moisture)}%: seco demais, regue.`, sensor_ok: (w) => `Humidade do solo ${Math.round(w.moisture)}%: chega.` },
    water_done: "Regado", water_valve: (m) => `Abrir a válvula (${m} min)`, water_last: (d) => `Última rega: ${d}`, water_beds: (b) => `Regue estes canteiros: ${b}`,
    moisture: "Sensor de humidade do solo", valve: "Válvula inteligente", optional: "opcional",
    health_check: "O que tem a minha planta?", health_hint: "Tire uma foto da folha ou do fruto. A IA do Home Assistant analisa-a e sugere soluções naturais.", health_go: "Pedir à IA", health_busy: "A IA está a analisar…", health_need_photo: "Escolha primeiro uma foto.",
    health_healthy: "A sua planta parece saudável! 💚", confidence: { low: "sem certeza", medium: "com alguma certeza", high: "com certeza" }, remedies: "Soluções naturais", health_log: "Acrescentar ao diário", health_logged: "Acrescentado ao seu diário.",
    by: "por", watch_title: "Atenção neste mês", prevent_next: "Como evitar da próxima vez",
    greet: { morning: "Bom dia!", afternoon: "Boa tarde!", evening: "Boa noite!", night: "Boa noite!" },
    cheer_sow: (n) => `Este mês pode semear ${n} culturas. Mãos à obra!`, cheer_harvest: (n) => (n === 1 ? "Uma das suas plantas está pronta a colher. Bom proveito!" : `${n} das suas plantas estão prontas a colher. Bom proveito!`), cheer_rest: "Um mês calmo na horta: altura de planear a nova época.", cheer_garden: (n) => `Na sua horta crescem ${n} plantas.`,
    sow_indoors: "Semear dentro de casa", sow_outdoors: "Semear lá fora", plant_out: "Plantar lá fora", harvest: "Colher",
    frost: "Possível geada noturna", frost_plants: "Cubra", cold: "Noite fria", cold_plants: "Frio demais para", water: "Seco e quente: regue a horta", no_warnings: "Está tudo bem na horta", tip: "Dica do dia",
    add_placeholder: "O que vai plantar? Por ex. Tomate", add: "Adicionar", adding: "A adicionar…", harvested: "Colhido", mark_harvested: "Colhido", remove: "Retirar",
    planted: "Plantado", days_left: (n) => (n <= 0 ? "Quase pronto a colher" : `Cerca de ${n} ${n === 1 ? "dia" : "dias"} até à colheita`), not_eaten: "Esta planta não se come, ajuda as suas outras plantas", harvest_states: { ready: "Pronto a colher!", pick: "Colha o que precisar", picked: "Colhido", over: "A época de colheita acabou" }, none_ripe: "Agora não há nada maduro na sua horta",
    empty_garden: "A sua horta ainda está vazia. Adicione em cima a primeira planta e veja-a crescer!", wizard: "Abrir o assistente", ai_note: "Preenchido por IA", no_data: "Não há dados de cultivo desta planta. Configure uma IA e ela preenche-os quando adicionar uma planta nova.", yours: "na sua horta", nothing: "Nada este mês",
    not_setup: "O Harvestino não foi encontrado. Instale e configure a integração Harvestino.", no_weather: "Sem dados do tempo. Escolha uma fonte nas definições do Harvestino.",
    climate: { temperate: "Temperado, marítimo", oceanic: "Costa amena", continental: "Continental", plains: "Verão longo e quente", cool: "Fresco", nordic: "Verão curto", mild: "Ameno", inland: "Interior seco", warm: "Quase sem geada", tropical: "Sem geada, tropical", cool_south: "Hemisfério sul, planaltos frescos", temperate_south: "Hemisfério sul, temperado com geada", mild_south: "Hemisfério sul, ameno, geada ligeira", inland_south: "Hemisfério sul, interior seco", warm_south: "Hemisfério sul, quase sem geada", subtropical_south: "Hemisfério sul, subtropical", tropical_south: "Hemisfério sul, tropical", auto: "a partir da localização", chosen: "escolhido por si" },
    all_crops: "Todas as culturas. Adicione plantas à sua horta para ver só essas.", now: "agora",
    months: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"], months_long: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"], days: ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], today: "Hoje", buy: "Comprar sementes",
  },
  es: {
    pressure: "Presión atmosférica",
    trends: { steady: "estable", rising: "subiendo", rising_fast: "subiendo rápido", falling: "bajando", falling_fast: "bajando rápido" },
    title: "Huerto",
    tabs: { today: "Hoy", activities: "Labores", raising: "Semilleros", notebook: "Cuaderno", month: "Este mes", garden: "Mi huerto", agenda: "Diario de cultivo", plan: "Plano del huerto", yearplan: "Plan anual", seeds: "Semillas", health: "Salud", calendar: "Calendario", guide: "Guía de plantas", support: "Plantas auxiliares", microgreens: "Microbrotes", weather: "Historial del tiempo", examples: "Huertos de ejemplo", faq: "Preguntas frecuentes", preferences: "Preferencias" },
    weather_link: "Ver el tiempo de años anteriores",
    log: { sow_indoors: "Sembrado en semillero", sow_outdoors: "Sembrado fuera", plant_out: "Trasplantado", set_out: "Plantado", fertilize: "Abonado", water: "Regado", problem: "Problema detectado", photo: "Foto añadida", checkup: "Revisión", prick_out: "Repicado", thin: "Aclarado", cuttings: "Esquejes hechos", care: "Cuidado", harvest: "Cosechado" },
    add_photo: "Foto", write_note: "Nota",
    add_photo_title: "Añade tu propia foto",
    photos: (n) => `${n} fotos`,
    photo_busy: "Subiendo la foto…",
    log_do: { sow_indoors: "Sembrado en semillero", sow_outdoors: "Sembrado fuera", plant_out: "Trasplantado", set_out: "Plantado", fertilize: "Abonado", water: "Regado", problem: "Problema detectado", harvest: "Cosechado" },
    log_title: "¿Qué has hecho?",
    log_plant: "¿Qué planta? P. ej. Tomate",
    log_saved: (a, p) => `Guardado: ${p}, ${a.toLowerCase()}. ¡Bien hecho!`,
    log_need_plant: "Elige antes una planta.",
    year_title: (y) => `Resumen del año ${y}`,
    year_empty: "Este año aún no hay nada apuntado. Anota arriba lo que siembras o plantas y lo verás aquí de un vistazo.",
    planned: "Abonado previsto",
    feed_title: "Calendario de abonado",
    feed_every: (d) => (d % 7 === 0 ? (d === 7 ? "cada semana" : `cada ${d / 7} semanas`) : `cada ${d} días`),
    feed_due: (n) => (n < 0 ? `${-n} ${n === -1 ? "día" : "días"} de retraso` : n === 0 ? "hoy" : n === 1 ? "mañana" : `dentro de ${n} días`),
    feed_now: "Abonado",
    feed_wait: "después del trasplante",
    feed_none: "Todavía no hay plantas que abonar. El abonado empieza cuando una planta está fuera, en la tierra.",
    diary_title: "Diario",
    diary_empty: "Tu diario todavía está vacío.",
    friends: "Buenas vecinas",
    enemies: "Lejos de",
    clash: (names) => `Cuidado: ya tienes ${names} en el huerto. No las plantes juntas.`,
    good_match: (names) => `Bien: crece a gusto junto a ${names}, que ya tienes en el huerto.`,
    bad_neighbour: "Mala vecina",
    germ: "germina desde",
    plan_actions: { sow_indoors: "Sembrar en semillero", sow_outdoors: "Sembrar fuera", plant_out: "Trasplantar", set_out: "Plantar bulbos o tubérculos" },
    harvest_from: (d) => `Cosecha a partir del ${d}, más o menos`,
    no_date: "Aún sin fecha de siembra o plantación",
    pick_date: "Elegir fecha",
    change_date: "Cambiar fecha",
    week: "semana",
    water_amount_title: "Orientativo: litros de agua por m² a la semana, menos si llueve",
    spacing_title: "Distancia en la línea × entre líneas",
    tips_title: "Información de cultivo",
    tip_labels: { about: "Sobre esta variedad", thinning: "Siembra y aclareo", water: "Riego", fertilizer: "Abonado", care: "Atención especial", bolting: "Floración y espigado", after: "Después de la cosecha", expert: "Consejo extra", taste: "Sabor", cooking: "Preparación", dishes: "Platos", flower: "Comer las flores", caution: "Precaución" },
    kitchen_title: "En la cocina",
    plan_new_bed: "Nuevo bancal",
    plan_size: "Huerto",
    plan_save: "Guardar",
    plan_empty: "Dibuja tu huerto: crea el primer bancal y arrástralo a su sitio.",
    bed_name: "Nombre",
    bed_width: "Ancho (cm)",
    bed_length: "Largo (cm)",
    bed_delete: "Eliminar bancal",
    bed_plants: "En este bancal",
    bed_none: "Todavía no hay nada en este bancal. Añade una planta abajo.",
    bed_add: "Poner una planta en este bancal",
    bed_add_placeholder: "P. ej. Zanahoria",
    bed_put: "Poner",
    no_bed: "Aún sin bancal",
    rotation: (names) => `Rotación de cultivos: aquí hubo ${names} hace poco. Es mejor poner esta familia en otro sitio durante 3 años.`,
    rotation_short: (y) => `Rotación: misma familia aquí en ${y}`,
    bed_friend: (names) => `Buena vecina en este bancal: ${names}.`,
    bed_enemy: (names) => `Mala vecina en este bancal: ${names}.`,
    take_out: "Sacar del bancal",
    meters: "m",
    next_title: "¿Qué puede ir después?",
    next_hint: "Encaja ahora en este bancal: no es de la familia del cultivo anterior y no tiene malas vecinas.",
    between_title: "Entre medias",
    between_hint: "Cultivos rápidos que caben entre las plantas de este bancal.",
    amount: "¿Cuánto? (al cosechar)",
    units: { kg: "kg", g: "gramos", lb: "lb", oz: "oz", pieces: "piezas", bunches: "manojos" },
    photo: "Foto",
    photo_added: "Foto añadida",
    harvest_title: (y) => `Cosecha ${y}`,
    harvest_total: (kg) => `${kg} cosechados en total. ¡Que aproveche!`,
    review_title: (y) => `Repaso de ${y}`,
    review_hint: "¿Qué tal han ido tus plantas? Ponles estrellas y elige si las quieres otra vez el año que viene.",
    review_empty: "Aún no hay plantas este año. Al acabar la temporada podrás valorarlas aquí.",
    review_note: "¿Qué ha ido bien o mal?",
    verdicts: { repeat: "Repetir", maybe: "Quizá", avoid: "Nunca más" },
    verdict_icons: { repeat: "👍", maybe: "🤔", avoid: "👎" },
    next_year: "Repetir el año que viene",
    never_again: "Mejor no repetir",
    your_review: (v, y) => `Tu valoración (${y}): ${v}`,
    best_title: "Mejor día para…",
    best_task: { sow: "Sembrar y plantar", fertilize: "Abonar", water: "Regar" },
    best_reason: {
      rain_after: "seco y luego un chaparrón",
      mild: "suave y seco",
      dry: "tiempo seco",
      none: "ningún día bueno en los próximos días",
      rain_coming: "viene lluvia, espera",
      hot: "calor: riega al atardecer",
    },
    today_word: "hoy",
    tomorrow_word: "mañana",
    harvest_empty: "Aún no hay cosechas apuntadas. Elige «Cosechado» y pon la cantidad para ver aquí cómo crece tu cosecha.",
    water_title: "Riego",
    water_reason: {
      empty: () => "Todavía no hay nada en este bancal.",
      ok: (w) => (w.dry_days !== null && w.dry_days !== undefined ? `${w.dry_days} ${w.dry_days === 1 ? "día" : "días"} desde la última lluvia o riego. Aún está bien.` : "Aún está bien."),
      dry_days: (w) => `${w.dry_days} ${w.dry_days === 1 ? "día seco" : "días secos"}. ¡Toca regar!`,
      dry_weather: () => "Tiempo seco y caluroso: riega.",
      rain_coming: (w) => `Viene lluvia (${w.rain_coming}). Espera un poco.`,
      sensor_dry: (w) => `Humedad del suelo ${Math.round(w.moisture)} %: demasiado seco, riega.`,
      sensor_ok: (w) => `Humedad del suelo ${Math.round(w.moisture)} %: suficiente.`,
    },
    water_done: "Regado",
    water_valve: (m) => `Abrir válvula (${m} min)`,
    water_last: (d) => `Último riego: ${d}`,
    water_beds: (b) => `Riega estos bancales: ${b}`,
    moisture: "Sensor de humedad del suelo",
    valve: "Válvula inteligente",
    optional: "opcional",
    health_check: "¿Qué le pasa a mi planta?",
    health_hint: "Haz una foto de la hoja o del fruto. La IA de Home Assistant la mira y propone remedios naturales.",
    health_go: "Que la mire la IA",
    health_busy: "La IA está mirando…",
    health_need_photo: "Elige antes una foto.",
    health_healthy: "¡Tu planta parece sana! 💚",
    confidence: { low: "poco seguro", medium: "bastante seguro", high: "seguro" },
    remedies: "Remedios naturales",
    health_log: "Añadir al diario",
    health_logged: "Añadido a tu diario.",
    by: "por",
    watch_title: "Atención este mes",
    prevent_next: "Cómo evitarlo la próxima vez",
    greet: { morning: "¡Buenos días en el huerto!", afternoon: "¡Buenas tardes en el huerto!", evening: "¡Buenas noches en el huerto!", night: "¡Buenas noches en el huerto!" },
    cheer_sow: (n) => `Este mes puedes sembrar ${n} cultivos. ¡Manos a la obra!`,
    cheer_harvest: (n) => (n === 1 ? "1 de tus plantas está lista para cosechar. ¡Que aproveche!" : `${n} de tus plantas están listas para cosechar. ¡Que aproveche!`),
    cheer_rest: "Un mes tranquilo en el huerto: buen momento para planear la nueva temporada.",
    cheer_garden: (n) => (n === 1 ? "En tu huerto crece 1 planta." : `En tu huerto crecen ${n} plantas.`),
    sow_indoors: "Sembrar en semillero",
    sow_outdoors: "Sembrar fuera",
    plant_out: "Trasplantar",
    harvest: "Cosechar",
    frost: "Posible helada nocturna",
    frost_plants: "Protege",
    cold: "Noche fría",
    cold_plants: "Demasiado frío para",
    water: "Seco y caluroso: riega el huerto",
    no_warnings: "Todo bien en el huerto",
    tip: "Consejo del día",
    add_placeholder: "¿Qué vas a plantar? P. ej. Tomate",
    add: "Añadir",
    adding: "Añadiendo…",
    harvested: "Cosechado",
    mark_harvested: "Cosechado",
    remove: "Quitar",
    planted: "Plantado",
    days_left: (n) => (n <= 0 ? "Casi listo para cosechar" : n === 1 ? "Falta 1 día, más o menos, para cosechar" : `Faltan unos ${n} días para cosechar`),
    not_eaten: "Esta planta no se come: ayuda a las demás",
    harvest_states: { ready: "¡Listo para cosechar!", pick: "Coge lo que necesites", picked: "Cosechado", over: "Ha terminado la temporada de cosecha" },
    none_ripe: "Ahora mismo no hay nada maduro en tu huerto",
    empty_garden: "Tu huerto todavía está vacío. ¡Añade arriba tu primera planta y mírala crecer!",
    wizard: "Abrir el asistente",
    ai_note: "Completado por la IA", no_data: "No hay datos de cultivo de esta planta. Configura una IA y los completará cuando añadas una planta nueva.",
    yours: "en tu huerto",
    nothing: "Nada este mes",
    not_setup: "No se ha encontrado Harvestino. Instala y configura la integración Harvestino.",
    no_weather: "No hay datos del tiempo. Elige una fuente en los ajustes de Harvestino.",
    climate: {
      temperate: "Templado, marítimo", oceanic: "Costa suave", continental: "Continental", plains: "Verano largo y caluroso", cool: "Fresco", nordic: "Verano corto", mild: "Suave", inland: "Interior seco", warm: "Casi sin heladas", tropical: "Sin heladas, tropical",
      cool_south: "Hemisferio sur, tierras altas frescas", temperate_south: "Hemisferio sur, templado con heladas", mild_south: "Hemisferio sur, suave, heladas débiles", inland_south: "Hemisferio sur, interior seco", warm_south: "Hemisferio sur, casi sin heladas", subtropical_south: "Hemisferio sur, subtropical", tropical_south: "Hemisferio sur, tropical",
      auto: "según tu ubicación", chosen: "elegido por ti",
    },
    all_crops: "Todos los cultivos. Añade plantas a tu huerto para ver solo esas.",
    now: "ahora",
    months: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
    months_long: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
    days: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"],
    today: "Hoy",
    buy: "Comprar semillas",
  },
  gl: {
    pressure: "Presión atmosférica",
    trends: { steady: "estable", rising: "subindo", rising_fast: "subindo rápido", falling: "baixando", falling_fast: "baixando rápido" },
    title: "Horta",
    tabs: { today: "Hoxe", activities: "Labores", raising: "Sementeiros", notebook: "Caderno", month: "Este mes", garden: "A miña horta", agenda: "Diario de cultivo", plan: "Plano da horta", yearplan: "Plan anual", seeds: "Sementes", health: "Saúde", calendar: "Calendario", guide: "Guía de plantas", support: "Plantas auxiliares", microgreens: "Microbrotes", weather: "Historial do tempo", examples: "Hortas de exemplo", faq: "Preguntas frecuentes", preferences: "Preferencias" },
    weather_link: "Ver o tempo de anos anteriores",
    log: { sow_indoors: "Sementado en sementeiro", sow_outdoors: "Sementado fóra", plant_out: "Transplantado", set_out: "Plantado", fertilize: "Aboado", water: "Regado", problem: "Problema detectado", photo: "Foto engadida", checkup: "Revisión", prick_out: "Repicado", thin: "Rareado", cuttings: "Gallos feitos", care: "Coidado", harvest: "Colleitado" },
    add_photo: "Foto", write_note: "Nota",
    add_photo_title: "Engade a túa propia foto",
    photos: (n) => `${n} fotos`,
    photo_busy: "Subindo a foto…",
    log_do: { sow_indoors: "Sementado en sementeiro", sow_outdoors: "Sementado fóra", plant_out: "Transplantado", set_out: "Plantado", fertilize: "Aboado", water: "Regado", problem: "Problema detectado", harvest: "Colleitado" },
    log_title: "Que fixeches?",
    log_plant: "Que planta? P. ex. Tomate",
    log_saved: (a, p) => `Gardado: ${p}, ${a.toLowerCase()}. Ben feito!`,
    log_need_plant: "Escolle antes unha planta.",
    year_title: (y) => `Resumo do ano ${y}`,
    year_empty: "Este ano aínda non hai nada apuntado. Anota arriba o que sementas ou plantas e veralo aquí dunha ollada.",
    planned: "Aboamento previsto",
    feed_title: "Calendario de aboamento",
    feed_every: (d) => (d % 7 === 0 ? (d === 7 ? "cada semana" : `cada ${d / 7} semanas`) : `cada ${d} días`),
    feed_due: (n) => (n < 0 ? `${-n} ${n === -1 ? "día" : "días"} de atraso` : n === 0 ? "hoxe" : n === 1 ? "mañá" : `dentro de ${n} días`),
    feed_now: "Aboado",
    feed_wait: "despois do transplante",
    feed_none: "Aínda non hai plantas que aboar. O aboamento empeza cando unha planta está fóra, na terra.",
    diary_title: "Diario",
    diary_empty: "O teu diario aínda está baleiro.",
    friends: "Boas veciñas",
    enemies: "Lonxe de",
    clash: (names) => `Coidado: xa tes ${names} na horta. Non as plantes xuntas.`,
    good_match: (names) => `Ben: medra a gusto a carón de ${names}, que xa tes na horta.`,
    bad_neighbour: "Mala veciña",
    germ: "xermina desde",
    plan_actions: { sow_indoors: "Sementar en sementeiro", sow_outdoors: "Sementar fóra", plant_out: "Transplantar", set_out: "Plantar bulbos ou tubérculos" },
    harvest_from: (d) => `Colleita a partir do ${d}, máis ou menos`,
    no_date: "Aínda sen data de sementeira ou plantación",
    pick_date: "Escoller data",
    change_date: "Cambiar data",
    week: "semana",
    water_amount_title: "Orientativo: litros de auga por m² á semana, menos se chove",
    spacing_title: "Distancia na liña × entre liñas",
    tips_title: "Información de cultivo",
    tip_labels: { about: "Sobre esta variedade", thinning: "Sementeira e rareo", water: "Rega", fertilizer: "Aboamento", care: "Atención especial", bolting: "Floración e espigado", after: "Despois da colleita", expert: "Consello extra", taste: "Sabor", cooking: "Preparación", dishes: "Pratos", flower: "Comer as flores", caution: "Precaución" },
    kitchen_title: "Na cociña",
    plan_new_bed: "Novo bancal",
    plan_size: "Horta",
    plan_save: "Gardar",
    plan_empty: "Debuxa a túa horta: crea o primeiro bancal e arrástrao ao seu sitio.",
    bed_name: "Nome",
    bed_width: "Ancho (cm)",
    bed_length: "Longo (cm)",
    bed_delete: "Eliminar bancal",
    bed_plants: "Neste bancal",
    bed_none: "Aínda non hai nada neste bancal. Engade unha planta abaixo.",
    bed_add: "Poñer unha planta neste bancal",
    bed_add_placeholder: "P. ex. Cenoria",
    bed_put: "Poñer",
    no_bed: "Aínda sen bancal",
    rotation: (names) => `Rotación de cultivos: aquí houbo ${names} hai pouco. É mellor poñer esta familia noutro sitio durante 3 anos.`,
    rotation_short: (y) => `Rotación: mesma familia aquí en ${y}`,
    bed_friend: (names) => `Boa veciña neste bancal: ${names}.`,
    bed_enemy: (names) => `Mala veciña neste bancal: ${names}.`,
    take_out: "Sacar do bancal",
    meters: "m",
    next_title: "Que pode ir despois?",
    next_hint: "Encaixa agora neste bancal: non é da familia do cultivo anterior e non ten malas veciñas.",
    between_title: "Polo medio",
    between_hint: "Cultivos rápidos que caben entre as plantas deste bancal.",
    amount: "Canto? (ao colleitar)",
    units: { kg: "kg", g: "gramos", lb: "lb", oz: "oz", pieces: "pezas", bunches: "mollos" },
    photo: "Foto",
    photo_added: "Foto engadida",
    harvest_title: (y) => `Colleita ${y}`,
    harvest_total: (kg) => `${kg} colleitados en total. Bo proveito!`,
    review_title: (y) => `Repaso de ${y}`,
    review_hint: "Que tal foron as túas plantas? Ponlles estrelas e escolle se as queres outra vez o ano que vén.",
    review_empty: "Aínda non hai plantas este ano. Ao acabar a tempada poderás valoralas aquí.",
    review_note: "Que foi ben ou mal?",
    verdicts: { repeat: "Repetir", maybe: "Quizais", avoid: "Nunca máis" },
    verdict_icons: { repeat: "👍", maybe: "🤔", avoid: "👎" },
    next_year: "Repetir o ano que vén",
    never_again: "Mellor non repetir",
    your_review: (v, y) => `A túa valoración (${y}): ${v}`,
    best_title: "Mellor día para…",
    best_task: { sow: "Sementar e plantar", fertilize: "Aboar", water: "Regar" },
    best_reason: {
      rain_after: "seco e logo un chaparrón",
      mild: "suave e seco",
      dry: "tempo seco",
      none: "ningún día bo nos próximos días",
      rain_coming: "vén chuvia, agarda",
      hot: "calor: rega ao serán",
    },
    today_word: "hoxe",
    tomorrow_word: "mañá",
    harvest_empty: "Aínda non hai colleitas apuntadas. Escolle «Colleitado» e pon a cantidade para ver aquí como medra a túa colleita.",
    water_title: "Rega",
    water_reason: {
      empty: () => "Aínda non hai nada neste bancal.",
      ok: (w) => (w.dry_days !== null && w.dry_days !== undefined ? `${w.dry_days} ${w.dry_days === 1 ? "día" : "días"} desde a última chuvia ou rega. Aínda está ben.` : "Aínda está ben."),
      dry_days: (w) => `${w.dry_days} ${w.dry_days === 1 ? "día seco" : "días secos"}. Toca regar!`,
      dry_weather: () => "Tempo seco e caloroso: rega.",
      rain_coming: (w) => `Vén chuvia (${w.rain_coming}). Agarda un pouco.`,
      sensor_dry: (w) => `Humidade do solo ${Math.round(w.moisture)} %: demasiado seco, rega.`,
      sensor_ok: (w) => `Humidade do solo ${Math.round(w.moisture)} %: suficiente.`,
    },
    water_done: "Regado",
    water_valve: (m) => `Abrir a válvula (${m} min)`,
    water_last: (d) => `Última rega: ${d}`,
    water_beds: (b) => `Rega estes bancais: ${b}`,
    moisture: "Sensor de humidade do solo",
    valve: "Válvula intelixente",
    optional: "opcional",
    health_check: "Que lle pasa á miña planta?",
    health_hint: "Fai unha foto da folla ou do froito. A IA de Home Assistant míraa e propón remedios naturais.",
    health_go: "Que a mire a IA",
    health_busy: "A IA está mirando…",
    health_need_photo: "Escolle antes unha foto.",
    health_healthy: "A túa planta parece sa! 💚",
    confidence: { low: "pouco seguro", medium: "bastante seguro", high: "seguro" },
    remedies: "Remedios naturais",
    health_log: "Engadir ao diario",
    health_logged: "Engadido ao teu diario.",
    by: "por",
    watch_title: "Atención este mes",
    prevent_next: "Como evitalo a próxima vez",
    greet: { morning: "Bos días na horta!", afternoon: "Boas tardes na horta!", evening: "Boas noites na horta!", night: "Boas noites na horta!" },
    cheer_sow: (n) => `Este mes podes sementar ${n} cultivos. Mans á obra!`,
    cheer_harvest: (n) => (n === 1 ? "1 das túas plantas está lista para colleitar. Bo proveito!" : `${n} das túas plantas están listas para colleitar. Bo proveito!`),
    cheer_rest: "Un mes tranquilo na horta: bo momento para planear a nova tempada.",
    cheer_garden: (n) => (n === 1 ? "Na túa horta medra 1 planta." : `Na túa horta medran ${n} plantas.`),
    sow_indoors: "Sementar en sementeiro",
    sow_outdoors: "Sementar fóra",
    plant_out: "Transplantar",
    harvest: "Colleitar",
    frost: "Posible xeada nocturna",
    frost_plants: "Protexe",
    cold: "Noite fría",
    cold_plants: "Demasiado frío para",
    water: "Seco e caloroso: rega a horta",
    no_warnings: "Todo ben na horta",
    tip: "Consello do día",
    add_placeholder: "Que vas plantar? P. ex. Tomate",
    add: "Engadir",
    adding: "Engadindo…",
    harvested: "Colleitado",
    mark_harvested: "Colleitado",
    remove: "Quitar",
    planted: "Plantado",
    days_left: (n) => (n <= 0 ? "Case listo para colleitar" : n === 1 ? "Falta 1 día, máis ou menos, para colleitar" : `Faltan uns ${n} días para colleitar`),
    not_eaten: "Esta planta non se come: axuda ás demais",
    harvest_states: { ready: "Listo para colleitar!", pick: "Colle o que precises", picked: "Colleitado", over: "Rematou a tempada de colleita" },
    none_ripe: "Agora mesmo non hai nada maduro na túa horta",
    empty_garden: "A túa horta aínda está baleira. Engade arriba a túa primeira planta e míraa medrar!",
    wizard: "Abrir o asistente",
    ai_note: "Completado pola IA", no_data: "Non hai datos de cultivo desta planta. Configura unha IA e completaraos cando engadas unha planta nova.",
    yours: "na túa horta",
    nothing: "Nada este mes",
    not_setup: "Non se atopou Harvestino. Instala e configura a integración Harvestino.",
    no_weather: "Non hai datos do tempo. Escolle unha fonte nos axustes de Harvestino.",
    climate: {
      temperate: "Temperado, marítimo", oceanic: "Costa suave", continental: "Continental", plains: "Verán longo e caloroso", cool: "Fresco", nordic: "Verán curto", mild: "Suave", inland: "Interior seco", warm: "Case sen xeadas", tropical: "Sen xeadas, tropical",
      cool_south: "Hemisferio sur, terras altas frescas", temperate_south: "Hemisferio sur, temperado con xeadas", mild_south: "Hemisferio sur, suave, xeadas febles", inland_south: "Hemisferio sur, interior seco", warm_south: "Hemisferio sur, case sen xeadas", subtropical_south: "Hemisferio sur, subtropical", tropical_south: "Hemisferio sur, tropical",
      auto: "segundo a túa localización", chosen: "escollido por ti",
    },
    all_crops: "Todos os cultivos. Engade plantas á túa horta para ver só esas.",
    now: "agora",
    months: ["xan", "feb", "mar", "abr", "mai", "xuñ", "xul", "ago", "set", "out", "nov", "dec"],
    months_long: ["xaneiro", "febreiro", "marzo", "abril", "maio", "xuño", "xullo", "agosto", "setembro", "outubro", "novembro", "decembro"],
    days: ["dom", "lun", "mar", "mér", "xov", "ven", "sáb"],
    today: "Hoxe",
    buy: "Mercar sementes",
  },
};

// Where a bed is: open ground, raised bed, greenhouse, cold frame or pot.
const PLACES = ["open", "raised", "greenhouse", "cold_frame", "pot"];
const PLACE_ICONS = { open: "mdi:sprout", raised: "mdi:table-furniture", greenhouse: "mdi:greenhouse", cold_frame: "mdi:window-closed-variant", pot: "mdi:pot-mix" };
// The soil of one bed; the rest about soil is in moestuin-soil.js.
const BED_SOILS = ["sand", "loam", "clay", "peat", "mixed", "potting"];
const SOIL_TEXT = {
  nl: { title: "Grond", own: "Zoals de tuin", name: { sand: "Zand", loam: "Leem", clay: "Klei", peat: "Veen", mixed: "Zelf gemengd", potting: "Potgrond" }, poor: (plant, soil) => `${plant} past niet bij ${soil.toLowerCase()}.`, ok: (plant, soil) => `${plant} op ${soil.toLowerCase()}:` },
  en: { title: "Soil", own: "Same as the garden", name: { sand: "Sand", loam: "Loam", clay: "Clay", peat: "Peat", mixed: "Own mix", potting: "Potting soil" }, poor: (plant, soil) => `${plant} does not suit ${soil.toLowerCase()}.`, ok: (plant, soil) => `${plant} on ${soil.toLowerCase()}:` },
  fr: { title: "Sol", own: "Comme le potager", name: { sand: "Sable", loam: "Limon", clay: "Argile", peat: "Tourbe", mixed: "Mélange maison", potting: "Terreau" }, poor: (plant, soil) => `${plant} ne convient pas à ce sol (${soil.toLowerCase()}).`, ok: (plant, soil) => `${plant} (${soil.toLowerCase()}) :` },
  de: { title: "Boden", own: "Wie der Garten", name: { sand: "Sand", loam: "Lehm", clay: "Ton", peat: "Moorboden", mixed: "Eigene Mischung", potting: "Pflanzerde" }, poor: (plant, soil) => `${plant} passt nicht zu ${soil}.`, ok: (plant, soil) => `${plant} auf ${soil}:` },
  it: { title: "Terreno", own: "Come il resto dell'orto", name: { sand: "Sabbia", loam: "Medio impasto", clay: "Argilla", peat: "Torba", mixed: "Miscela propria", potting: "Terriccio" }, poor: (plant, soil) => `${plant}: ${soil.toLowerCase()} non va bene.`, ok: (plant, soil) => `${plant} su ${soil.toLowerCase()}:` },
  pl: { title: "Gleba", own: "Jak w reszcie ogrodu", name: { sand: "Piasek", loam: "Glina uprawna", clay: "Ił", peat: "Torf", mixed: "Własna mieszanka", potting: "Podłoże do donic" }, poor: (plant, soil) => `${plant}: nie pasuje tu ${soil.toLowerCase()}.`, ok: (plant, soil) => `${plant}, ${soil.toLowerCase()}:` },
  pt: { title: "Solo", own: "Como o resto da horta", name: { sand: "Areia", loam: "Terra franca", clay: "Argila", peat: "Turfa", mixed: "Mistura própria", potting: "Substrato" }, poor: (plant, soil) => `${plant}: ${soil.toLowerCase()} não serve.`, ok: (plant, soil) => `${plant} em ${soil.toLowerCase()}:` },
  es: { title: "Suelo", own: "Igual que el huerto", name: { sand: "Suelo arenoso", loam: "Suelo franco", clay: "Suelo arcilloso", peat: "Suelo turboso", mixed: "Mezcla propia", potting: "Sustrato" }, poor: (plant, soil) => `${plant}: no le va bien este suelo (${soil.toLowerCase()}).`, ok: (plant, soil) => `${plant} en ${soil.toLowerCase()}:` },
  gl: { title: "Solo", own: "Igual que a horta", name: { sand: "Solo areoso", loam: "Solo franco", clay: "Solo arxiloso", peat: "Solo turboso", mixed: "Mestura propia", potting: "Substrato" }, poor: (plant, soil) => `${plant}: non lle vai ben este solo (${soil.toLowerCase()}).`, ok: (plant, soil) => `${plant} en ${soil.toLowerCase()}:` },
};
// How much sun a bed gets.
const SUNS = ["", "full_sun", "partial_shade", "shade"];
const SUN_TEXT = {
  nl: { title: "Zon", "": "Weet ik niet", full_sun: "Volle zon", partial_shade: "Halfschaduw", shade: "Schaduw" },
  en: { title: "Sun", "": "Not sure", full_sun: "Full sun", partial_shade: "Partial shade", shade: "Shade" },
  fr: { title: "Soleil", "": "Je ne sais pas", full_sun: "Plein soleil", partial_shade: "Mi-ombre", shade: "Ombre" },
  de: { title: "Sonne", "": "Weiß ich nicht", full_sun: "Volle Sonne", partial_shade: "Halbschatten", shade: "Schatten" },
  it: { title: "Sole", "": "Non lo so", full_sun: "Pieno sole", partial_shade: "Mezz'ombra", shade: "Ombra" },
  pl: { title: "Słońce", "": "Nie wiem", full_sun: "Pełne słońce", partial_shade: "Półcień", shade: "Cień" },
  pt: { title: "Sol", "": "Não sei", full_sun: "Pleno sol", partial_shade: "Meia-sombra", shade: "Sombra" },
  es: { title: "Sol", "": "No lo sé", full_sun: "Pleno sol", partial_shade: "Semisombra", shade: "Sombra" },
  gl: { title: "Sol", "": "Non o sei", full_sun: "Pleno sol", partial_shade: "Media sombra", shade: "Sombra" },
};
const ADVICE_TEXT = {
  nl: { advice: "Zaaiadvies", next: "Wat na de oogst?", guide: "Plantbeschrijving" },
  en: { advice: "Sowing advice", next: "After the harvest?", guide: "Planting guide" },
  fr: { advice: "Conseil de semis", next: "Après la récolte ?", guide: "Guide de plantation" },
  de: { advice: "Aussaatberatung", next: "Nach der Ernte?", guide: "Pflanzanleitung" },
  it: { advice: "Consigli di semina", next: "Dopo il raccolto?", guide: "Guida alla messa a dimora" },
  pl: { advice: "Porady siewu", next: "Po zbiorach?", guide: "Przewodnik sadzenia" },
  pt: { advice: "Conselhos de sementeira", next: "Depois da colheita?", guide: "Guia de plantação" },
  es: { advice: "Consejo de siembra", next: "¿Y tras la cosecha?", guide: "Guía de plantación" },
  gl: { advice: "Consello de sementeira", next: "E tras a colleita?", guide: "Guía de plantación" },
};
const PLACE_TEXT = {
  nl: {
    title: "Plek",
    sow_here: "Hier zaaien",
    name: { open: "Open grond", raised: "Verhoogd bed", greenhouse: "Kas", cold_frame: "Koude bak", pot: "Pot" },
    hot_glass: "In jouw klimaat is de winter het groeiseizoen. Glas maakt het dan snel te heet: zet de boel open en hang een schaduwdoek op. Regen telt niet mee, dus geef zelf water.",
    hint: {
      raised: "In een verhoogd bed warmt de grond in het voorjaar sneller op en loopt water beter weg. Het droogt ook sneller uit, dus je krijgt een dag eerder een melding om water te geven.",
      greenhouse: "In de kas begint het seizoen ongeveer een maand eerder en duurt het langer. Regen telt niet mee, dus geef zelf water. Vorstmeldingen houden rekening met 3 graden extra warmte.",
      cold_frame: "In de koude bak kunnen winterharde gewassen ongeveer een maand eerder. Vorstgevoelige planten wachten tot het buiten kan. Regen telt niet mee, dus geef zelf water.",
      pot: "Een pot droogt sneller uit en bevriest eerder dan de volle grond. Je krijgt daarom eerder een melding voor water en vorst.",
    },
    under_glass: { greenhouse: "Nu al in je kas", cold_frame: "Nu al in je koude bak" },
    calendar: { greenhouse: "In de kas", cold_frame: "In de koude bak" },
    dry_inside: "Hier komt geen regen. Geef water en tik op de knop, dan houd ik het bij.",
    dry_days: (d) => `${d} ${d === 1 ? "dag" : "dagen"} geen water gehad. Tijd om water te geven!`,
    ok: (d) => (d === 0 ? "Vandaag water gehad." : `${d} ${d === 1 ? "dag" : "dagen"} geleden water gehad. Nog goed.`),
  },
  en: {
    title: "Place",
    sow_here: "Sow here",
    name: { open: "Open ground", raised: "Raised bed", greenhouse: "Greenhouse", cold_frame: "Cold frame", pot: "Pot" },
    hot_glass: "In your climate winter is the growing season. Glass soon makes it too hot: keep it open and hang up a shade cloth. Rain does not count, so water it yourself.",
    hint: {
      raised: "In a raised bed the soil warms up faster in spring and drains better. It also dries out faster, so you get a reminder to water a day earlier.",
      greenhouse: "In the greenhouse the season starts about a month earlier and lasts longer. Rain does not count, so water it yourself. Frost warnings allow for 3 degrees of extra warmth.",
      cold_frame: "In a cold frame hardy crops can start about a month earlier. Tender plants wait until they can go outside. Rain does not count, so water it yourself.",
      pot: "A pot dries out faster and freezes sooner than open ground, so you get water and frost warnings earlier.",
    },
    under_glass: { greenhouse: "Already possible in your greenhouse", cold_frame: "Already possible in your cold frame" },
    calendar: { greenhouse: "In the greenhouse", cold_frame: "In the cold frame" },
    dry_inside: "No rain gets in here. Water it and tap the button, and I'll keep track.",
    dry_days: (d) => `No water for ${d} ${d === 1 ? "day" : "days"}. Time to water!`,
    ok: (d) => (d === 0 ? "Watered today." : `Watered ${d} ${d === 1 ? "day" : "days"} ago. Still fine.`),
  },
  fr: {
    title: "Emplacement",
    sow_here: "Semer ici",
    name: { open: "Pleine terre", raised: "Bac surélevé", greenhouse: "Serre", cold_frame: "Châssis froid", pot: "Pot" },
    hot_glass: "Dans votre climat, l'hiver est la saison de culture. Sous verre, il fait vite trop chaud : aérez bien et installez un voile d'ombrage. La pluie ne compte pas : arrosez vous-même.",
    hint: {
      raised: "Dans un bac surélevé, la terre se réchauffe plus vite au printemps et draine mieux. Elle sèche aussi plus vite : le rappel d'arrosage arrive un jour plus tôt.",
      greenhouse: "Sous serre, la saison commence environ un mois plus tôt et dure plus longtemps. La pluie ne compte pas : arrosez vous-même. Les alertes de gel tiennent compte de 3 degrés de plus.",
      cold_frame: "Sous châssis froid, les cultures rustiques peuvent commencer environ un mois plus tôt. Les plantes frileuses attendent de pouvoir aller dehors. La pluie ne compte pas : arrosez vous-même.",
      pot: "Un pot sèche plus vite et gèle plus tôt que la pleine terre. Vous recevez donc plus tôt une alerte d'arrosage ou de gel.",
    },
    under_glass: { greenhouse: "Déjà possible dans votre serre", cold_frame: "Déjà possible sous votre châssis" },
    calendar: { greenhouse: "Sous serre", cold_frame: "Sous châssis froid" },
    dry_inside: "La pluie n'arrive pas ici. Arrosez et touchez le bouton, je garde le compte.",
    dry_days: (d) => `${d} ${d === 1 ? "jour" : "jours"} sans eau. Il est temps d'arroser !`,
    ok: (d) => (d === 0 ? "Arrosé aujourd'hui." : `Arrosé il y a ${d} ${d === 1 ? "jour" : "jours"}. Tout va bien.`),
  },
  de: {
    title: "Standort",
    sow_here: "Hier säen",
    name: { open: "Freiland", raised: "Hochbeet", greenhouse: "Gewächshaus", cold_frame: "Frühbeet", pot: "Topf" },
    hot_glass: "In deinem Klima ist der Winter die Anbauzeit. Unter Glas wird es schnell zu heiß: Lüfte gut und spanne ein Schattiernetz. Regen zählt nicht, gieße also selbst.",
    hint: {
      raised: "Im Hochbeet erwärmt sich die Erde im Frühjahr schneller und Wasser läuft besser ab. Es trocknet auch schneller aus, deshalb kommt die Gießerinnerung einen Tag früher.",
      greenhouse: "Im Gewächshaus beginnt die Saison etwa einen Monat früher und dauert länger. Regen zählt nicht, gieße also selbst. Frostwarnungen rechnen mit 3 Grad mehr Wärme.",
      cold_frame: "Im Frühbeet können winterharte Kulturen etwa einen Monat früher starten. Frostempfindliche Pflanzen warten, bis sie nach draußen können. Regen zählt nicht, gieße also selbst.",
      pot: "Ein Topf trocknet schneller aus und friert eher durch als das Freiland. Deshalb kommen Gieß- und Frostwarnungen früher.",
    },
    under_glass: { greenhouse: "Schon möglich im Gewächshaus", cold_frame: "Schon möglich im Frühbeet" },
    calendar: { greenhouse: "Im Gewächshaus", cold_frame: "Im Frühbeet" },
    dry_inside: "Hier kommt kein Regen hin. Gieße und tippe auf den Knopf, dann merke ich es mir.",
    dry_days: (d) => `${d} ${d === 1 ? "Tag" : "Tage"} ohne Wasser. Zeit zum Gießen!`,
    ok: (d) => (d === 0 ? "Heute gegossen." : `Vor ${d} ${d === 1 ? "Tag" : "Tagen"} gegossen. Noch in Ordnung.`),
  },
  it: {
    title: "Luogo", sow_here: "Semina qui", name: { open: "Piena terra", raised: "Aiuola rialzata", greenhouse: "Serra", cold_frame: "Cassone", pot: "Vaso" },
    hot_glass: "Nel tuo clima si coltiva soprattutto in inverno. Sotto vetro fa presto troppo caldo: tieni aperto e metti una rete ombreggiante. La pioggia non arriva, quindi annaffia tu.",
    hint: { raised: "In un'aiuola rialzata il terreno in primavera si scalda prima e scola meglio. Si asciuga anche più in fretta: per questo il promemoria per annaffiare arriva un giorno prima.", greenhouse: "In serra la stagione inizia circa un mese prima e dura di più. La pioggia non arriva, quindi annaffia tu. Gli avvisi di gelo contano 3 gradi in più.", cold_frame: "Nel cassone le colture resistenti possono partire circa un mese prima. Quelle delicate aspettano di poter andare fuori. La pioggia non arriva, quindi annaffia tu.", pot: "Un vaso si asciuga e gela prima della piena terra: per questo gli avvisi su acqua e gelo arrivano prima." },
    under_glass: { greenhouse: "Già possibile nella tua serra", cold_frame: "Già possibile nel tuo cassone" }, calendar: { greenhouse: "In serra", cold_frame: "Nel cassone" }, dry_inside: "Qui la pioggia non arriva. Annaffia e tocca il pulsante: terrò il conto io.",
    dry_days: (d) => `Senz'acqua da ${d} ${d === 1 ? "giorno" : "giorni"}. È ora di annaffiare!`, ok: (d) => (d === 0 ? "Annaffiato oggi." : `Annaffiato ${d} ${d === 1 ? "giorno" : "giorni"} fa. Va ancora bene.`),
  },
  pl: {
    title: "Miejsce", sow_here: "Siej tutaj", name: { open: "Grunt", raised: "Grządka podwyższona", greenhouse: "Szklarnia", cold_frame: "Inspekt", pot: "Donica" },
    hot_glass: "W Twoim klimacie uprawia się głównie zimą. Pod szkłem szybko robi się za gorąco: zostaw otwarte i powieś siatkę cieniującą. Deszcz tu nie pada, więc podlewaj samodzielnie.",
    hint: { raised: "Na podwyższonej grządce ziemia wiosną szybciej się nagrzewa i lepiej odprowadza wodę. Szybciej też wysycha, dlatego przypomnienie o podlewaniu przyjdzie dzień wcześniej.", greenhouse: "W szklarni sezon zaczyna się mniej więcej miesiąc wcześniej i trwa dłużej. Deszcz tu nie pada, więc podlewaj samodzielnie. Ostrzeżenia o mrozie uwzględniają 3 stopnie więcej.", cold_frame: "W inspekcie odporne rośliny mogą zacząć mniej więcej miesiąc wcześniej. Wrażliwe czekają, aż będą mogły rosnąć na zewnątrz. Deszcz tu nie pada, więc podlewaj samodzielnie.", pot: "Donica szybciej wysycha i zamarza niż grunt, dlatego ostrzeżenia o wodzie i mrozie przychodzą wcześniej." },
    under_glass: { greenhouse: "Już możliwe w szklarni", cold_frame: "Już możliwe w inspekcie" }, calendar: { greenhouse: "W szklarni", cold_frame: "W inspekcie" }, dry_inside: "Deszcz tu nie dociera. Podlej i dotknij przycisku, a ja będę liczyć dni.",
    dry_days: (d) => `Bez wody od ${d} ${d === 1 ? "dnia" : "dni"}. Pora podlać!`, ok: (d) => (d === 0 ? "Podlano dzisiaj." : `Podlano ${d} ${d === 1 ? "dzień" : "dni"} temu. Jeszcze w porządku.`),
  },
  pt: {
    title: "Local", sow_here: "Semear aqui", name: { open: "Plena terra", raised: "Canteiro elevado", greenhouse: "Estufa", cold_frame: "Estufim", pot: "Vaso" },
    hot_glass: "No seu clima cultiva-se sobretudo no inverno. Debaixo de vidro depressa fica quente demais: mantenha aberto e pendure uma rede de sombra. A chuva não chega, por isso regue.",
    hint: { raised: "Num canteiro elevado a terra aquece mais cedo na primavera e escoa melhor. Também seca mais depressa, por isso o lembrete de rega chega um dia antes.", greenhouse: "Na estufa a época começa cerca de um mês antes e dura mais. A chuva não chega, por isso regue. Os avisos de geada contam com mais 3 graus.", cold_frame: "Num estufim as culturas resistentes podem começar cerca de um mês antes. As sensíveis esperam até poderem ir lá para fora. A chuva não chega, por isso regue.", pot: "Um vaso seca e gela mais depressa do que a plena terra, por isso os avisos de rega e geada chegam mais cedo." },
    under_glass: { greenhouse: "Já possível na sua estufa", cold_frame: "Já possível no seu estufim" }, calendar: { greenhouse: "Na estufa", cold_frame: "No estufim" }, dry_inside: "Aqui a chuva não chega. Regue e toque no botão, que eu faço a conta.",
    dry_days: (d) => `Sem água há ${d} ${d === 1 ? "dia" : "dias"}. Está na hora de regar!`, ok: (d) => (d === 0 ? "Regado hoje." : `Regado há ${d} ${d === 1 ? "dia" : "dias"}. Ainda está bem.`),
  },
  es: {
    title: "Lugar",
    sow_here: "Sembrar aquí",
    name: { open: "Tierra", raised: "Bancal elevado", greenhouse: "Invernadero", cold_frame: "Cajonera", pot: "Maceta" },
    hot_glass: "En tu clima la época de cultivo es el invierno. Bajo cristal hace enseguida demasiado calor: déjalo abierto y pon una malla de sombreo. La lluvia no cuenta, así que riega tú.",
    hint: {
      raised: "En un bancal elevado la tierra se calienta antes en primavera y drena mejor. También se seca antes, así que recibirás el aviso de riego un día antes.",
      greenhouse: "En el invernadero la temporada empieza alrededor de un mes antes y dura más. La lluvia no cuenta, así que riega tú. Los avisos de helada tienen en cuenta 3 grados más de calor.",
      cold_frame: "En una cajonera los cultivos resistentes pueden empezar alrededor de un mes antes. Las plantas delicadas esperan hasta poder salir fuera. La lluvia no cuenta, así que riega tú.",
      pot: "Una maceta se seca y se hiela antes que la tierra, así que recibirás antes los avisos de riego y de helada.",
    },
    under_glass: { greenhouse: "Ya se puede en tu invernadero", cold_frame: "Ya se puede en tu cajonera" },
    calendar: { greenhouse: "En el invernadero", cold_frame: "En la cajonera" },
    dry_inside: "Aquí no entra la lluvia. Riega y pulsa el botón, y yo llevo la cuenta.",
    dry_days: (d) => `${d} ${d === 1 ? "día" : "días"} sin agua. ¡Toca regar!`,
    ok: (d) => (d === 0 ? "Regado hoy." : `Regado hace ${d} ${d === 1 ? "día" : "días"}. Aún está bien.`),
  },
  gl: {
    title: "Lugar",
    sow_here: "Sementar aquí",
    name: { open: "Terra", raised: "Bancal elevado", greenhouse: "Invernadoiro", cold_frame: "Caixoeira", pot: "Testo" },
    hot_glass: "No teu clima a época de cultivo é o inverno. Baixo cristal vai axiña demasiada calor: déixao aberto e pon unha malla de sombreo. A chuvia non conta, así que rega ti.",
    hint: {
      raised: "Nun bancal elevado a terra quéntase antes na primavera e drena mellor. Tamén seca antes, así que recibirás o aviso de rega un día antes.",
      greenhouse: "No invernadoiro a tempada empeza arredor dun mes antes e dura máis. A chuvia non conta, así que rega ti. Os avisos de xeada teñen en conta 3 graos máis de calor.",
      cold_frame: "Nunha caixoeira os cultivos resistentes poden empezar arredor dun mes antes. As plantas delicadas agardan ata poder saír fóra. A chuvia non conta, así que rega ti.",
      pot: "Un testo seca e xéase antes ca a terra, así que recibirás antes os avisos de rega e de xeada.",
    },
    under_glass: { greenhouse: "Xa se pode no teu invernadoiro", cold_frame: "Xa se pode na túa caixoeira" },
    calendar: { greenhouse: "No invernadoiro", cold_frame: "Na caixoeira" },
    dry_inside: "Aquí non entra a chuvia. Rega e preme o botón, e eu levo a conta.",
    dry_days: (d) => `${d} ${d === 1 ? "día" : "días"} sen auga. Toca regar!`,
    ok: (d) => (d === 0 ? "Regado hoxe." : `Regado hai ${d} ${d === 1 ? "día" : "días"}. Aínda está ben.`),
  },
};

const TAB_ICONS = {
  today: "mdi:white-balance-sunny",
  activities: "mdi:calendar-check",
  month: "mdi:calendar-star",
  garden: "mdi:sprout",
  agenda: "mdi:notebook-edit",
  notebook: "mdi:notebook-outline",
  plan: "mdi:floor-plan",
  yearplan: "mdi:calendar-star",
  seeds: "mdi:seed-outline",
  health: "mdi:bug-check-outline",
  support: "mdi:flower-pollen-outline",
  raising: "mdi:sprout",
  calendar: "mdi:calendar-month",
  guide: "mdi:book-open-page-variant",
  microgreens: "mdi:grass",
  examples: "mdi:land-plots",
  weather: "mdi:weather-partly-rainy",
  faq: "mdi:frequently-asked-questions",
  preferences: "mdi:cog-outline",
};

// Each garden action has its own cheerful colour, used everywhere (tiles, calendar, legend).
const ACTION_STYLE = {
  sow_indoors: { icon: "mdi:home-variant", color: "#e07a3f", soft: "#fde6d6" },
  sow_outdoors: { icon: "mdi:seed", color: "#e8a317", soft: "#fdf0c8" },
  plant_out: { icon: "mdi:shovel", color: "#3f9a4a", soft: "#dcf1d6" },
  harvest: { icon: "mdi:basket", color: "#b8456f", soft: "#f8dde7" },
};

// Diary actions: the four above plus setting out (potatoes, onion sets) and feeding.
const LOG_STYLE = {
  ...ACTION_STYLE,
  set_out: { icon: "mdi:tray-arrow-down", color: "#8a5a3c", soft: "#efe1d5" },
  fertilize: { icon: "mdi:sack", color: "#2f8f8a", soft: "#d4efed" },
  water: { icon: "mdi:watering-can", color: "#3d8bd4", soft: "#dcecf8" },
  problem: { icon: "mdi:bug-outline", color: "#c0503a", soft: "#f9d9d2" },
  photo: { icon: "mdi:camera", color: "#6a7f8f", soft: "#e2e9ee" },
  checkup: { icon: "mdi:clipboard-check-outline", color: "#5b7f3a", soft: "#e6f0d8" },
  prick_out: { icon: "mdi:content-cut", color: "#d9713a", soft: "#fbe3d5" },
  thin: { icon: "mdi:content-cut", color: "#d9713a", soft: "#fbe3d5" },
  cuttings: { icon: "mdi:source-branch", color: "#7a5fb5", soft: "#e8e1f5" },
  care: { icon: "mdi:tools", color: "#8a5a3c", soft: "#efe1d5" },
};

// Every crop has its own drawn icon in frontend/icons (made by tools/make_icons.py).
// Plants without a drawing of their own (for example added by AI) get the sprout icon.
const ICON_BASE = "/moestuin_static/icons";
const CROP_ICONS = new Set([
  "tomato", "cucumber", "courgette", "pumpkin", "bell_pepper", "chili_pepper", "eggplant", "lettuce",
  "endive", "spinach", "rocket", "lambs_lettuce", "swiss_chard", "kale", "brussels_sprouts", "broccoli",
  "cauliflower", "winter_cauliflower", "cabbage", "kohlrabi", "radish", "carrot", "beetroot", "parsnip", "celeriac", "leek",
  "onion", "shallot", "garlic", "potato", "pea", "snow_pea", "broad_bean", "green_bean", "runner_bean",
  "sweet_corn", "strawberry", "rhubarb", "asparagus", "basil", "parsley", "chives", "dill", "coriander",
  "thyme", "gherkin", "melon", "ground_cherry", "summer_purslane", "winter_purslane", "turnip", "salsify",
  "celery", "leaf_celery", "cress", "alfalfa", "fennel", "chicory", "red_cabbage", "savoy_cabbage",
  "chinese_cabbage", "onion_seed", "spring_onion", "chervil", "oregano", "sage", "rosemary", "mint",
  "mustard", "phacelia", "lovage", "tarragon", "lemon_balm", "savory", "marjoram", "bay_laurel", "sorrel",
  "borage", "nasturtium", "chamomile", "lemongrass", "lavender", "garlic_chives", "stevia", "calendula",
  "artichoke", "jerusalem_artichoke", "romanesco", "pak_choi", "pointed_cabbage", "cavolo_nero",
  "turnip_greens", "romaine", "daikon", "hamburg_parsley", "marrowfat_pea", "watermelon", "mizuna",
  "horseradish", "oca", "radicchio", "nz_spinach", "red_onion", "salad_burnet", "hyssop", "watercress",
  "shiso", "lemon_verbena", "curry_plant", "wild_garlic", "iceberg_lettuce", "frisee",
]);

const TOUR_NAMES = { nl: "Rondleiding", en: "Tour", fr: "Visite guidée", de: "Rundgang", it: "Tour", pl: "Przewodnik", pt: "Visita guiada", es: "Visita guiada", gl: "Visita guiada" };

const loadWizard = () => import(`/moestuin_static/moestuin-wizard.js?v=${CARD_VERSION}`);

const WEATHER_ICONS = {
  "clear-night": "mdi:weather-night",
  cloudy: "mdi:weather-cloudy",
  exceptional: "mdi:alert-circle-outline",
  fog: "mdi:weather-fog",
  hail: "mdi:weather-hail",
  lightning: "mdi:weather-lightning",
  "lightning-rainy": "mdi:weather-lightning-rainy",
  partlycloudy: "mdi:weather-partly-cloudy",
  pouring: "mdi:weather-pouring",
  rainy: "mdi:weather-rainy",
  snowy: "mdi:weather-snowy",
  "snowy-rainy": "mdi:weather-snowy-rainy",
  sunny: "mdi:weather-sunny",
  windy: "mdi:weather-windy",
  "windy-variant": "mdi:weather-windy-variant",
};

const WEATHER_COLORS = {
  "clear-night": "#5a6ea8",
  cloudy: "#8f969c",
  exceptional: "#c0503a",
  fog: "#a3a8a6",
  hail: "#7fa7c4",
  lightning: "#8a6bb8",
  "lightning-rainy": "#7a64a8",
  partlycloudy: "#e8a317",
  pouring: "#2f6fa8",
  rainy: "#3f8fd0",
  snowy: "#7cbde3",
  "snowy-rainy": "#6aa8d4",
  sunny: "#f2a516",
  windy: "#4f9a86",
  "windy-variant": "#4f9a86",
};

// Background of the weather banner per condition: sunny is warm, rain is blue, etc.
const WEATHER_BANNER = {
  sunny: "linear-gradient(135deg, #ffe08a 0%, #ffc15e 55%, #ffa74f 100%)",
  partlycloudy: "linear-gradient(135deg, #ffe7a3 0%, #bfe0f7 100%)",
  cloudy: "linear-gradient(135deg, #e7ecf0 0%, #c3ced7 100%)",
  rainy: "linear-gradient(135deg, #c3e2f8 0%, #84b9e0 100%)",
  pouring: "linear-gradient(135deg, #a3cdee 0%, #5b93c6 100%)",
  snowy: "linear-gradient(135deg, #f4f9fd 0%, #cfe7f5 100%)",
  "clear-night": "linear-gradient(135deg, #4a5a96 0%, #2a3566 100%)",
  fog: "linear-gradient(135deg, #eceeed 0%, #cdd3d1 100%)",
};

const weatherIcon = (condition, cls = "") =>
  `<ha-icon class="${cls}" icon="${WEATHER_ICONS[condition] || "mdi:weather-partly-cloudy"}" style="color:${WEATHER_COLORS[condition] || "#e8a317"}"></ha-icon>`;

// A dial from 970 to 1050 hPa, with 1010 at the top; the arrow shows where the pressure is going.
const TREND_TURN = { steady: 0, rising: -45, rising_fast: -90, falling: 45, falling_fast: 90 };
const barometer = (hpa, trend, inch, t, locale) => {
  const at = (value) => (Math.min(1050, Math.max(970, value)) - 1010) * 3;
  const digits = inch ? 2 : 0;
  const shown = (inch ? hpa / 33.8639 : hpa).toLocaleString(localeFor(locale), { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false });
  const unit = inch ? "inHg" : "hPa";
  const word = t.trends[trend] || "";
  const ticks = [970, 990, 1010, 1030, 1050].map((v) => `<path d="M50 9v7" transform="rotate(${at(v)} 50 50)"/>`).join("");
  return `<div class="baro" role="img" aria-label="${esc(`${t.pressure}: ${shown} ${unit}${word ? `, ${word}` : ""}`)}" title="${esc(t.pressure)}">
    <svg viewBox="0 0 100 74" aria-hidden="true">
      <circle cx="50" cy="50" r="47" class="b-face"/>
      <g class="b-ticks">${ticks}</g>
      <path d="M50 14L54 50H46Z" class="b-hand" transform="rotate(${at(hpa).toFixed(1)} 50 50)"/><circle cx="50" cy="50" r="6" class="b-hand"/>
    </svg>
    <b>${esc(shown)} <small>${unit}</small></b>
    ${word ? `<span><svg viewBox="0 0 24 24" class="b-arrow" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" transform="rotate(${TREND_TURN[trend]} 12 12)"/></svg>${esc(word)}</span>` : ""}
  </div>`;
};

const KEYS = [
  "garden",
  "crop_database",
  "weather_today",
  "tip",
  "frost_warning",
  "water_warning",
  "my_garden",
  "this_month_sow_indoors",
  "this_month_sow_outdoors",
  "this_month_plant_out",
  "this_month_harvest",
  "seeds",
  "pests",
  "year_plan",
  "microgreens",
];

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const round = (value) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? "–" : Math.round(Number(value))); // "unknown" is a state too

// The name of an inch on the screens.
const INCH_NAMES = { nl: "inch", en: "in", fr: "po", de: "Zoll", it: "in", pl: "cala", pt: "pol.", es: "pulg.", gl: "pol." };

// How temperatures (kept in °C), rain (kept in mm) and harvests (kept in kg) are shown; the same as units.py.
const unitsOf = (preferences, language) => {
  const fahrenheit = preferences?.temperature === "F";
  const inch = preferences?.rain === "in";
  const pound = preferences?.weight === "lb";
  const known = (value) => value !== null && value !== undefined && value !== "";
  return {
    key: `${fahrenheit}|${inch}|${pound}`,
    fahrenheit,
    inch,
    sign: fahrenheit ? "°F" : "°C",
    // A difference in temperature has no 32 degrees on top.
    degrees: (celsius, difference = false) => (!known(celsius) || !fahrenheit ? celsius : celsius * 1.8 + (difference ? 0 : 32)),
    mmPerUnit: inch ? 25.4 : 1,
    rainDigits: inch ? 2 : 0,
    rainName: inch ? INCH_NAMES[language] || "in" : "mm",
    pound,
    // What a harvest can be filled in with.
    harvest: pound ? ["lb", "oz", "pieces", "bunches"] : ["kg", "g", "pieces", "bunches"],
  };
};

// What the user chose; kept for the moments that the sensor is away, such as while saving.
let lastPreferences = null;

// ---------- people who can only look (who.py refuses their changes; here the buttons go) ----------

const LOOK_TEXT = {
  nl: { note: "Je kijkt mee in deze moestuin.", refused: "Jij kunt hier alleen kijken. Een beheerder van Home Assistant kan dat veranderen." },
  en: { note: "You are looking along in this garden.", refused: "You can only look here. An administrator of Home Assistant can change that." },
  fr: { note: "Vous consultez ce potager.", refused: "Vous pouvez seulement consulter. Un administrateur de Home Assistant peut changer cela." },
  de: { note: "Du schaust in diesem Garten mit.", refused: "Du kannst hier nur schauen. Ein Administrator von Home Assistant kann das ändern." },
  it: { note: "Stai guardando questo orto.", refused: "Qui puoi solo guardare. Un amministratore di Home Assistant può cambiarlo." },
  pl: { note: "Oglądasz ten ogród.", refused: "Możesz tu tylko oglądać. Może to zmienić administrator Home Assistant." },
  pt: { note: "Está a ver esta horta.", refused: "Aqui só pode ver. Um administrador do Home Assistant pode mudar isso." },
  es: { note: "Estás viendo este huerto.", refused: "Aquí solo puedes mirar. Un administrador de Home Assistant puede cambiarlo." },
  gl: { note: "Estás a ver esta horta.", refused: "Aquí só podes mirar. Un administrador de Home Assistant pode cambialo." },
};

// What changes the garden, per part of Harvestino. A button that is missing here still does nothing but explain.
const LOOK_HIDES = {
  "moestuin-card": "[data-start], [data-picked], [data-harvest], .photo-pill, [data-note], [data-remove], #wizard-open, .box:has(#log-plant), [data-feed], .rv-note, [data-verdict]:not(.on), [data-unlog], [data-unbed], .bed-form, .place-row .pill:not(.on), #bed-water, .add, .box-title:has(+ .add), #bed-tip, #plant-tip, [data-tobed], .plan-bar, .box:has(#h-plant)",
  "moestuin-checkups": ":host",
  "moestuin-activities": ".tick, .move, moestuin-later",
  "moestuin-tasks": "#form, #message, [data-edit], [data-delete], [data-later], [data-done], moestuin-later",
  "moestuin-microgreens": "#start label, #start .primary, [data-amount], [data-harvest], [data-remove], [data-again]",
  "moestuin-notebook": "#write, [data-edit], [data-delete]",
  "moestuin-soil": "[data-soil]:not([aria-pressed=true])",
  "moestuin-guide": "#add",
  "moestuin-examples": "#use",
  "moestuin-support": "[data-add]",
  "moestuin-pests": "[data-add]",
  "moestuin-seeds": "#form, [data-sow], [data-edit], [data-done]",
  "moestuin-harvests": "details",
  "moestuin-harvest-list": ":host",
  "moestuin-pruning": ".own .row, form, [data-remove], [data-undo]",
  "moestuin-garden-advice": "[data-apply], [data-add]",
  "moestuin-year-plan": "#edit, .box:has(#make), [data-done], [data-idea]",
};
const LOOK_STILL = "[data-count], [data-belongs], [data-rate], [data-verdict], [data-place], [data-bed-soil], [data-bed-sun], [data-suggest], [data-move], [data-soil]";
const lookSheets = {};

// Hide the buttons in a part of Harvestino, or bring them back. A sheet stays when the part draws itself again.
const lookOnly = (el, on) => {
  const tag = el.localName;
  if (!LOOK_HIDES[tag] || (!on && !lookSheets[tag])) return;
  customElements.whenDefined(tag).then(() => {
    if (!lookSheets[tag]) {
      lookSheets[tag] = new CSSStyleSheet();
      lookSheets[tag].replaceSync(`${LOOK_HIDES[tag]} { display: none !important; } ${LOOK_STILL} { pointer-events: none; }`);
    }
    const sheets = el.shadowRoot.adoptedStyleSheets.filter((sheet) => sheet !== lookSheets[tag]);
    el.shadowRoot.adoptedStyleSheets = on ? [...sheets, lookSheets[tag]] : sheets;
  });
};

class MoestuinCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = null;
    this._busy = false;
    this._lastKey = null;
    this._year = new Date().getFullYear();
    // A part of Harvestino asks for the preferences. Without them on this card the sidebar app may have them.
    this.shadowRoot.addEventListener("moestuin-open-preferences", (ev) => {
      if (!this._config.tabs.includes("preferences")) return;
      ev.preventDefault();
      ev.stopPropagation();
      this.showTab("preferences");
    });
    this._logPlant = "";
    this._logDate = "";
    this._logMessage = "";
    this._bedSel = null;
    this._bedAdd = "";
    this._amount = "";
    this._unit = "kg";
    this._photoFile = null;
    this._media = {};
    this._photoIdx = {};
    this._hPlant = "";
    this._hFile = null;
    this._hResult = null;
    this._hMsg = "";
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    this._config = { tabs: ["today", "activities", "month", "raising", "garden", "examples", "support", "microgreens", "guide", "weather", "agenda", "notebook", "plan", "yearplan", "seeds", "health", "calendar", "faq", "preferences"], ...config };
    // The sidebar app has buttons for the preferences and the questions, so the card there goes without those tabs.
    if (config.preferences === false) this._config.tabs = this._config.tabs.filter((tab) => !["preferences", "faq"].includes(tab));
    if (!this._tab || !this._config.tabs.includes(this._tab)) {
      this._tab = this._config.default_tab || this._config.tabs[0];
    }
    this._lastKey = null;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._findEntities();
    if (this._looking) this._hass = this._withoutChanges(hass);
    // Only re-render when one of our entities changed, so typing is never interrupted.
    const key =
      Object.values(this._ids || {})
        .map((id) => hass.states[id]?.last_updated + (hass.states[id]?.state ?? ""))
        .join("|") + (hass.themes?.darkMode ? "d" : "l") + (hass.locale?.language ?? "");
    if (key !== this._lastKey) {
      this._lastKey = key;
      this._render();
    }
  }

  showTab(tab) {
    this._tab = tab;
    this._render();
  }

  getCardSize() {
    return 8;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  /** Asks whether something may really be deleted. */
  _sure(name, bed = false) {
    return sure({ language: this._lang, name, bed, dark: Boolean(this._hass.themes?.darkMode) });
  }

  get _lang() {
    const lang = (this._config?.language || this._preferences?.language || this._hass?.locale?.language || this._hass?.language || "nl").slice(0, 2);
    return I18N[lang] ? lang : "en";
  }

  get _preferences() {
    const found = this._state("garden")?.attributes.preferences;
    if (found) lastPreferences = found;
    return lastPreferences;
  }

  // True for someone an administrator chose "only look" for.
  get _looking() {
    const { user } = this._hass;
    return Boolean(user && !user.is_admin && this._state("garden")?.attributes.viewers?.includes(user.id));
  }

  // The same Home Assistant, but a change to the garden only gives an explanation.
  _withoutChanges(hass) {
    const callService = (domain, service, data, target, ...rest) => {
      if (domain !== "moestuin" && target?.entity_id !== this._ids.my_garden) return hass.callService(domain, service, data, target, ...rest);
      this._toast(LOOK_TEXT[this._lang].refused);
      return Promise.reject(new Error(LOOK_TEXT[this._lang].refused));
    };
    return Object.create(hass, { callService: { value: callService, enumerable: true } });
  }

  get _units() {
    return unitsOf(this._preferences, this._lang);
  }

  // How dates and numbers are written: like Home Assistant when that is in the same language.
  get _locale() {
    const own = this._hass.locale?.language || "";
    return own.slice(0, 2) === this._lang ? own : this._lang === "en" ? "en-GB" : this._lang;
  }

  _degrees(celsius) {
    return `${round(this._units.degrees(celsius))}°`;
  }

  _rain(millimetres) {
    const { mmPerUnit, rainDigits, rainName } = this._units;
    const known = millimetres !== null && millimetres !== undefined;
    return `${known ? (millimetres / mmPerUnit).toLocaleString(localeFor(this._locale), { maximumFractionDigits: rainDigits }) : "–"} ${rainName}`;
  }

  // A harvest with its unit. Grams count as kilos, and below one kilo or pound it is shown in grams or ounces.
  _harvestText(amount, unit) {
    const number = (n, digits) => n.toLocaleString(localeFor(this._locale), { maximumFractionDigits: digits });
    if (unit === "g") amount /= 1000;
    else if (unit && unit !== "kg") return `${number(amount, 1)} ${this._t.units[unit] || unit}`;
    if (!this._units.pound) return amount < 1 ? `${number(amount * 1000, 0)} g` : `${number(amount, 2)} kg`;
    const pounds = amount / 0.45359237;
    return Math.round(pounds * 100) < 100 ? `${number(pounds * 16, 1)} oz` : `${number(pounds, 2)} lb`;
  }

  get _t() {
    return I18N[this._lang];
  }

  _findEntities() {
    if (this._ids && Object.keys(this._ids).length === KEYS.length) return;
    const ids = {};
    for (const entry of Object.values(this._hass.entities || {})) {
      if (entry.platform === "moestuin" && KEYS.includes(entry.translation_key)) {
        ids[entry.translation_key] = entry.entity_id;
      }
    }
    this._ids = ids;
  }

  _state(key) {
    const id = this._ids?.[key];
    return id ? this._hass.states[id] : undefined;
  }

  // Map crop names (in the configured language) to their database entry.
  _cropsByName() {
    const db = this._state("crop_database");
    if (this._cropIndexFor !== db) {
      this._cropIndexFor = db;
      this._cropIndex = {};
      for (const crop of db?.attributes.crops || []) this._cropIndex[crop.name] = crop;
    }
    return this._cropIndex;
  }

  _cropById(id) {
    const db = this._state("crop_database");
    if (this._cropByIdFor !== db) {
      this._cropByIdFor = db;
      this._cropById_ = {};
      for (const crop of db?.attributes.crops || []) this._cropById_[crop.id] = crop;
    }
    return this._cropById_[id];
  }

  _findCrop(name) {
    const wanted = (name || "").trim().toLowerCase();
    if (!wanted) return null;
    return (this._state("crop_database")?.attributes.crops || []).find((c) => c.name.toLowerCase() === wanted || c.id === wanted) || null;
  }

  // Companion planting tip for a crop name: good and bad neighbours, and clashes with the garden.
  _companionHtml(name) {
    const t = this._t;
    const crop = this._findCrop(name);
    const review = this._reviewFor(crop ? crop.id : null, name);
    const reviewHtml = review?.verdict
      ? `<div class="nb-alert ${review.verdict === "avoid" ? "bad" : review.verdict === "repeat" ? "good" : ""}">${t.verdict_icons[review.verdict]} ${esc(t.your_review(t.verdicts[review.verdict], review.year))}${review.rating ? ` ${"★".repeat(review.rating)}` : ""}${review.note ? ` · ${esc(review.note)}` : ""}</div>`
      : "";
    if (!crop || (!crop.friends?.length && !crop.enemies?.length)) return reviewHtml ? `<div class="companions">${reviewHtml}</div>` : "";
    const growing = (this._state("garden")?.attributes.plants || []).filter((p) => !p.harvested && p.crop_id && p.crop_id !== crop.id);
    const inGarden = new Set(growing.map((p) => p.crop_id));
    const clashes = (crop.enemies || []).filter((id) => inGarden.has(id)).map((id) => this._cropById(id)?.name).filter(Boolean);
    const matches = (crop.friends || []).filter((id) => inGarden.has(id)).map((id) => this._cropById(id)?.name).filter(Boolean);
    return `<div class="companions">
      ${reviewHtml}
      ${clashes.length ? `<div class="nb-alert bad">⚠️ ${esc(t.clash(clashes.join(", ")))}</div>` : ""}
      ${matches.length ? `<div class="nb-alert good">💚 ${esc(t.good_match(matches.join(", ")))}</div>` : ""}
      ${this._neighbourLines(crop, inGarden)}
    </div>`;
  }

  // All good and bad neighbours of a crop; those that are already here stand out.
  _neighbourLines(crop, here) {
    const t = this._t;
    const line = (ids, cls, icon, label) => {
      const crops = (ids || []).map((id) => this._cropById(id)).filter(Boolean);
      return crops.length ? `<div class="nb-line"><span class="nb-label">${icon} ${esc(label)}</span>${crops
        .map((c) => `<span class="nb ${cls} ${here.has(c.id) ? "here" : ""}">${this._icon(c)} ${esc(c.name)}</span>`).join("")}</div>` : "";
    };
    return line(crop.friends, "friend", "🤝", t.friends) + line(crop.enemies, "enemy", "🚫", t.enemies);
  }

  // Does the season fit? Advice for a plant in the garden or for a crop that is being chosen, never a barrier.
  _seasonTip(item, place) {
    if (!this._gardenTips) return null; // arrives together with the drawing
    const about = { min_temp_c: item.min_temp_c, place, zone: this._state("crop_database")?.attributes.climate || "temperate", language: this._lang, fahrenheit: this._units.fahrenheit };
    const today = this._isoToday();
    return item.uid
      ? this._gardenTips.plantTip({ ...about, months: item.months, start: this._groundDay(item), today })
      : this._gardenTips.seasonTip({ ...about, months: item.place_months?.[place] || item.months, month: Number(today.slice(5, 7)) });
  }

  _inGround(p) {
    return (p.log || []).some((x) => ["plant_out", "set_out", "sow_outdoors"].includes(x.action));
  }

  // The day a plant went into the ground, or will by its plan. Null when no day is known.
  _groundDay(p) {
    const first = (actions) => (p.log || []).filter((x) => actions.includes(x.action)).map((x) => x.date).sort()[0] || null;
    const start = first(["plant_out", "set_out", "sow_outdoors"]);
    if (start) return start;
    if (p.planned) {
      const day = p.planned.date > this._isoToday() ? p.planned.date : this._isoToday();
      if (p.planned.action !== "sow_indoors") return day;
      const out = new Date(`${day}T12:00:00Z`); // raised indoors for six weeks first
      out.setUTCDate(out.getUTCDate() + 42);
      return out.toISOString().slice(0, 10);
    }
    return first(["sow_indoors"]) ? null : p.planted_on || null;
  }

  // What a place means for the garden. Where winter is the growing season, glass is no head start.
  _placeHint(place) {
    const texts = PLACE_TEXT[this._lang];
    const covered = place === "greenhouse" || place === "cold_frame";
    const climate = this._state("crop_database")?.attributes.climate;
    return covered && ["warm", "subtropical", "tropical"].includes((climate || "").replace("_south", "")) ? texts.hot_glass : texts.hint[place];
  }

  // Your latest season review of a crop (by crop id, or by name for own plants).
  _reviewFor(cropId, name) {
    const reviews = this._state("garden")?.attributes.reviews || [];
    const wanted = (name || "").trim().toLowerCase();
    return reviews.find((r) => (cropId && r.crop_id === cropId) || (wanted && r.name.toLowerCase() === wanted)) || null;
  }

  _iconUrl(item) {
    // Encyclopedia plants bring their own drawing.
    const plant = typeof item === "object" ? item : (this._state("garden")?.attributes.plants || []).find((p) => p.name === item);
    if (plant?.icon) return `${ICON_BASE}/${plant.icon}.svg?v=${CARD_VERSION}`;
    const id = typeof item === "object" ? item.crop_id || item.id || this._cropsByName()[item.name]?.id : this._cropsByName()[item]?.id;
    return `${ICON_BASE}/${CROP_ICONS.has(id) ? id : "sprout"}.svg?v=${CARD_VERSION}`;
  }

  _icon(item, cls = "ci") {
    return `<img class="${cls}" src="${this._iconUrl(item)}" alt="" loading="lazy" draggable="false">`;
  }

  // ---------- setup wizard (moestuin-wizard.js) ----------

  // Show the wizard instead of the card while the garden is empty. Returns whether it did.
  _showWizard() {
    if (this._looking) return false;
    if (!this._wizardAsked && (this._config.wizard === false || !this._config.tabs.includes("garden"))) return false;
    if (!customElements.get("moestuin-wizard")) {
      loadWizard().then(() => this._render(), (err) => console.error("Harvestino: wizard not loaded", err));
      return false;
    }
    if (!this._wizard) {
      this._wizard = document.createElement("moestuin-wizard");
      this._wizard.addEventListener("moestuin-wizard-closed", (ev) => {
        this._wizardAsked = false;
        if (ev.detail.finished) this._tab = "garden";
        this._render();
      });
    }
    if (this._wizardAsked === "open") {
      this._wizardAsked = true;
      this._wizard.open();
    }
    if (!this._wizard.visible(this._state("garden"))) return false;
    this._wizard.language = this._lang;
    this._wizard.hass = this._hass;
    if (!this._wizard.isConnected) {
      const dark = Boolean(this._hass.themes?.darkMode);
      this.shadowRoot.innerHTML = `<style>${STYLES}</style><ha-card class="${dark ? "dark" : ""}"><div class="body"></div></ha-card>`;
      this.shadowRoot.querySelector(".body").appendChild(this._wizard);
    }
    return true;
  }

  // ---------- rendering ----------

  _render() {
    if (!this._config || !this._hass) return;
    if (this._showWizard()) return;
    // Do not disturb someone who is typing or choosing in the encyclopedia.
    if (this._tab === "guide" && this._guide?.isConnected && this.shadowRoot.activeElement === this._guide) {
      this._updateGuide();
      return;
    }
    // The same for the microgreens: that element redraws itself when a tray changes.
    if (this._tab === "microgreens" && this._microgreens?.isConnected && this.shadowRoot.activeElement === this._microgreens) {
      this._updateMicrogreens();
      return;
    }
    // Never pull the drawing from under someone's finger; the next change catches up.
    if (this._tab === "plan" && this._gardenView?.isConnected && this._gardenView.dragging) {
      this._lastKey = null;
      return;
    }
    // Nor a number of plants while it is being typed; leaving the field catches up.
    if (this.shadowRoot.activeElement?.matches("[data-count], [data-belongs]")) {
      this._lastKey = null;
      return;
    }
    // And for the activity calendar, which loads itself again when the garden changes.
    if (this._tab === "activities" && this._activities?.isConnected && this.shadowRoot.activeElement === this._activities) {
      this._updateActivities();
      return;
    }
    // And for the own tasks, where someone may be writing.
    if (["activities", "today"].includes(this._tab) && this._tasks?.isConnected && this.shadowRoot.activeElement === this._tasks) {
      this._updateTasks();
      if (this._tab === "activities" && this._activities) this._updateActivities();
      return;
    }
    // And for the weather history.
    if (this._tab === "weather" && this._history?.isConnected && this.shadowRoot.activeElement === this._history) {
      this._updateHistory();
      return;
    }
    // And for the preferences, which must stay in place while they are being saved.
    if (this._tab === "preferences" && this._settings?.isConnected) {
      this._updatePreferences();
      this._updateTabNames();
      return;
    }
    // And for the notebook, where someone may be writing.
    if (this._tab === "notebook" && this._notebook?.isConnected) {
      this._updateNotebook();
      this._updateTabNames();
      return;
    }
    // And for the seed stock, where someone may be filling in a packet.
    if (this._tab === "seeds" && this._seeds?.isConnected) {
      this._updateSeeds();
      this._updateTabNames();
      return;
    }
    // And for the number of plants in the harvest comparison.
    if (this._tab === "agenda" && this._harvests?.isConnected && [this._harvests, this._harvestList].includes(this.shadowRoot.activeElement)) {
      this._updateHarvests();
      return;
    }
    // And for the questions on the Today page.
    if (this._tab === "today" && this._checkups?.isConnected && this.shadowRoot.activeElement === this._checkups) {
      this._updateCheckups();
      return;
    }
    // And for the pests and diseases per month.
    if (this._tab === "health" && this._pests?.isConnected && this.shadowRoot.activeElement === this._pests) {
      this._updatePests();
      return;
    }
    // And for the trays and the sowing calendar.
    if (this._tab === "raising" && this._raising?.isConnected && this.shadowRoot.activeElement === this._raising) {
      this._updateRaising();
      return;
    }
    // And for the supporting plants.
    if (this._tab === "support" && this._support?.isConnected && this.shadowRoot.activeElement === this._support) {
      this._updateSupport();
      return;
    }
    // And for the questions, which do not depend on the garden.
    if (this._tab === "faq" && this._faq?.isConnected) {
      this._updateFaq();
      this._updateTabNames();
      return;
    }
    // And for the example gardens, where someone may be choosing crops.
    if (this._tab === "examples" && this._examples?.isConnected && this.shadowRoot.activeElement === this._examples) {
      this._updateExamples();
      return;
    }
    const t = this._t;
    const dark = Boolean(this._hass.themes?.darkMode);
    const found = this._state("garden") || this._state("crop_database");
    const tabs = this._config.tabs;
    const single = tabs.length === 1;
    const body = !found ? `<p class="muted">${esc(t.not_setup)}</p>` : this[`_render_${this._tab}`]?.() ?? "";

    // Keep what the user typed while re-rendering.
    const input = this.shadowRoot.querySelector("#plant-input");
    const typed = input ? input.value : "";
    const focused = input && this.shadowRoot.activeElement === input;

    const header = single && !this._config.hero
      ? `<div class="header small"><span class="badge"><ha-icon icon="${TAB_ICONS[tabs[0]]}"></ha-icon></span><span>${esc(this._config.title || t.tabs[tabs[0]])}</span>${this._tourButton()}</div>`
      : this._config.hero === false ? "" : this._hero();

    const scrolled = [...this.shadowRoot.querySelectorAll(".planner, .bed-detail")].map((box) => box.scrollTop);

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <ha-card class="${dark ? "dark" : ""}">
        ${header}
        ${!single ? `<nav>${tabs
          .map((tab) => `<button class="tab ${tab === this._tab ? "active" : ""}" data-tab="${tab}"><ha-icon icon="${TAB_ICONS[tab]}"></ha-icon>${esc(t.tabs[tab])}</button>`)
          .join("")}</nav>` : ""}
        <div class="body">${found && !header.includes("data-tour") ? `<div class="tour-row">${this._tourButton()}</div>` : ""}${this._looking && (!single || this._config.hero) ? `<p class="looking"><ha-icon icon="mdi:eye-outline"></ha-icon>${esc(LOOK_TEXT[this._lang].note)}</p>` : ""}${body}</div>
      </ha-card>`;
    this._mountGuide();
    this._mountMicrogreens();
    this._mountActivities();
    this._mountTasks();
    this._mountHistory();
    this._mountPreferences();
    this._mountCheckups();
    this._mountPests();
    this._mountSupport();
    this._mountRaising();
    this._mountFaq();
    this._mountNotebook();
    this._mountSeeds();
    this._mountHarvests();
    this._mountSoil();
    this._mountExamples();
    this._wireAdvice();
    this._wireTour();

    // ha-card shows what is inside it a moment after it was made; before that nothing here has a size to scroll.
    const boxes = this.shadowRoot.querySelectorAll(".planner, .bed-detail");
    const nav = this.shadowRoot.querySelector("nav");
    const active = nav?.querySelector(".active");
    const scroll = () => {
      boxes.forEach((box, i) => (box.scrollTop = scrolled[i] || 0));
      // On a phone the tabs scroll sideways: keep the open one in view.
      if (active) nav.scrollLeft = active.offsetLeft - nav.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    };
    scroll();
    this.shadowRoot.querySelector("ha-card").updateComplete?.then(scroll);

    this.shadowRoot.querySelectorAll("button.tab").forEach((btn) =>
      btn.addEventListener("click", () => {
        this._tab = btn.dataset.tab;
        this._guideFrom = null;
        this._render();
      })
    );
    this.shadowRoot.querySelectorAll("[data-go]").forEach((btn) =>
      btn.addEventListener("click", () => {
        this._tab = btn.dataset.go;
        this._render();
      })
    );
    this.shadowRoot.querySelectorAll("[data-page]").forEach((btn) => btn.addEventListener("click", () => this._openPlant(btn.dataset.page)));
    const newInput = this.shadowRoot.querySelector("#plant-input");
    if (newInput) {
      newInput.value = typed;
      if (focused) newInput.focus();
      newInput.addEventListener("keydown", (ev) => ev.key === "Enter" && this._addPlant());
      const tip = this.shadowRoot.querySelector("#plant-tip");
      const showTip = () => (tip.innerHTML = this._companionHtml(newInput.value));
      newInput.addEventListener("input", showTip);
      showTip();
      this.shadowRoot.querySelector("#plant-add").addEventListener("click", () => this._addPlant());
    }
    this.shadowRoot.querySelectorAll("[data-start]").forEach((btn) => btn.addEventListener("click", () => this._changeStart(btn.dataset.start)));
    this.shadowRoot.querySelectorAll("[data-harvest]").forEach((btn) =>
      btn.addEventListener("click", () => btn.dataset.harvest.split(" ").forEach((item) => this._todo("update_item", { item, status: "completed" })))
    );
    // Plants that come back every year stay in the garden after a harvest.
    this.shadowRoot.querySelectorAll("[data-picked]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        for (const uid of btn.dataset.picked.split(" ")) await this._log(uid, "harvest", this._isoToday(), true);
      })
    );
    this.shadowRoot.querySelectorAll("[data-photo]").forEach((input) =>
      input.addEventListener("change", () => input.files?.[0] && this._addPhoto(input.dataset.photo, input.files[0]))
    );
    this.shadowRoot.querySelectorAll("[data-cycle]").forEach((el) =>
      el.addEventListener("click", () => {
        this._photoIdx[el.dataset.cycle] = (this._photoIdx[el.dataset.cycle] || 0) + 1;
        this._lastKey = null;
        this._render();
      })
    );
    this.shadowRoot.querySelectorAll("[data-note]").forEach((btn) =>
      btn.addEventListener("click", () => this._openNote(btn.dataset.note))
    );
    this.shadowRoot.querySelectorAll("[data-belongs]").forEach((select) =>
      select.addEventListener("change", () => this._hass.callService("moestuin", "set_plant_crop", { plant: select.dataset.belongs, crop: select.value || null }))
    );
    this.shadowRoot.querySelectorAll("[data-count]").forEach((input) =>
      input.addEventListener("change", () => {
        if (input.reportValidity()) this._hass.callService("moestuin", "set_plant_count", { plant: input.dataset.count, count: input.value ? Number(input.value) : null });
      })
    );
    this.shadowRoot.querySelectorAll("[data-remove]").forEach((btn) =>
      btn.addEventListener("click", async () => {
        if (await this._sure(btn.dataset.name)) this._todo("remove_item", { item: btn.dataset.remove });
      })
    );
    this.shadowRoot.querySelector("#wizard-open")?.addEventListener("click", () => {
      // The sidebar app has one wizard for the whole page, and says so by cancelling the event.
      const event = new CustomEvent("moestuin-wizard-open", { bubbles: true, composed: true, cancelable: true });
      if (this._config.wizard === false && !this.dispatchEvent(event)) return;
      this._wizardAsked = "open";
      this._render();
    });
    this._wireAgenda();
    this._wirePlan();
    this._wireHealth();
    this._mountYearPlan();
    [this, ...this.shadowRoot.querySelectorAll(Object.keys(LOOK_HIDES).join())].forEach((el) => lookOnly(el, this._looking));
    this.shadowRoot.querySelectorAll("[data-more]").forEach((el) =>
      el.addEventListener("click", () => this._moreInfo(el.dataset.more))
    );
  }

  // The preferences are not redrawn, but the names around them follow the language.
  _updateTabNames() {
    const t = this._t;
    this.shadowRoot.querySelectorAll("nav [data-tab]").forEach((btn) => {
      btn.lastChild.textContent = t.tabs[btn.dataset.tab];
    });
    const small = this.shadowRoot.querySelector(".header.small > span:nth-child(2)");
    if (small) small.textContent = this._config.title || t.tabs[this._tab];
    const tour = this.shadowRoot.querySelector("[data-tour]");
    if (tour) {
      tour.outerHTML = this._tourButton();
      this._wireTour();
    }
    const hero = this.shadowRoot.querySelector(".hero");
    if (hero) hero.outerHTML = this._hero();
    this.shadowRoot.querySelector("ha-card").classList.toggle("dark", Boolean(this._hass.themes?.darkMode));
  }

  // Friendly greeting with an encouraging line about this month.
  _hero() {
    const t = this._t;
    const hour = new Date().getHours();
    const greet = hour < 6 ? t.greet.night : hour < 12 ? t.greet.morning : hour < 18 ? t.greet.afternoon : t.greet.evening;
    const count = (a) => Number(this._state(`this_month_${a}`)?.state) || 0;
    const sow = count("sow_indoors") + count("sow_outdoors");
    const harvest = count("harvest");
    const growing = Number(this._state("garden")?.state) || 0;
    const lines = [];
    if (harvest) lines.push(t.cheer_harvest(harvest));
    else if (sow) lines.push(t.cheer_sow(sow));
    else lines.push(t.cheer_rest);
    if (growing) lines.push(t.cheer_garden(growing));
    const month = t.months_long[new Date().getMonth()];
    return `
      <div class="hero">
        <div class="hero-text">
          <div class="hero-month">${esc(month)}</div>
          <div class="hero-greet">${esc(this._config.title || greet)}</div>
          <div class="hero-cheer">${esc(lines.join(" "))}</div>
        </div>
        <div class="hero-art" aria-hidden="true">🌱</div>
      </div>`;
  }

  _render_today() {
    const t = this._t;
    const weather = this._state("weather_today");
    const frost = this._state("frost_warning");
    const water = this._state("water_warning");
    const tip = this._state("tip");
    let html = "";

    if (weather && weather.state !== "unavailable") {
      const a = weather.attributes;
      const banner = WEATHER_BANNER[a.condition] || WEATHER_BANNER.partlycloudy;
      const night = a.condition === "clear-night";
      // Home Assistant shows the sensor in its own unit; the attributes are always in °C.
      const now = a.unit_of_measurement === "°F" ? (Number(weather.state) - 32) / 1.8 : weather.state;
      html += `
        <div class="weather ${night ? "night" : ""}" style="background:${banner}" data-more="${esc(a.weather_entity || this._ids.weather_today)}">
          <div class="w-main">
            <div class="w-icon">${weatherIcon(a.condition, "big")}</div>
            <div>
              <div class="w-label">${esc(t.today)}</div>
              <div class="temp">${this._degrees(now)}</div>
              <div class="w-sub"><span>↑ ${this._degrees(a.high)}  ↓ ${this._degrees(a.low)}</span>  ·  <span>${esc(this._rain(a.precipitation))}</span></div>
            </div>
            ${a.pressure ? barometer(a.pressure, a.pressure_trend, this._units.inch, t, this._locale) : ""}
          </div>
          <div class="forecast">${(a.forecast || [])
            .map((day) => {
              const date = new Date(day.date + "T12:00:00");
              const cold = day.templow !== null && day.templow !== undefined && day.templow <= 0;
              return `<div class="day ${cold ? "cold" : ""}">
                <div class="d-name">${esc(t.days[date.getDay()])}</div>
                ${weatherIcon(day.condition)}
                <div class="d-high">${this._degrees(day.temperature)}</div>
                <div class="d-low">${cold ? "❄️ " : ""}${this._degrees(day.templow)}</div>
                <div class="rain">${day.precipitation ? "💧 " + esc(this._rain(day.precipitation)) : ""}</div>
              </div>`;
            })
            .join("")}</div>
        </div>`;
      html += this._bestDaysHtml(a.best_days || []);
    } else {
      html += `<p class="muted">${esc(t.no_weather)}</p>`;
    }
    if (this._config.tabs.includes("weather")) {
      html += `<button class="tab" data-tab="weather"><ha-icon icon="${TAB_ICONS.weather}"></ha-icon>${esc(t.weather_link)}</button>`;
    }

    const warnings = [];
    if (frost?.state === "on") {
      const plants = frost.attributes.plants_at_risk || [];
      const advice = frost.attributes.advice || [];
      const inOpen = frost.attributes.open_ground_at_risk || plants;
      // Older versions had no "frost" attribute: treat those as frost.
      const real = frost.attributes.frost !== false;
      warnings.push(`<div class="alert cold"><span class="a-icon">${real ? "❄️" : "🌡️"}</span>
        <div><b>${esc(real ? t.frost : t.cold)} (${this._degrees(frost.attributes.lowest_temperature)})</b>${inOpen.length ? `<div>${esc(real ? t.frost_plants : t.cold_plants)}: ${esc(inOpen.join(", "))}</div>` : ""}${advice.map((a) => `<div>${esc(a)}</div>`).join("")}</div></div>`);
    }
    if (water?.state === "on") {
      const beds = water.attributes.beds || [];
      warnings.push(`<div class="alert dry"><span class="a-icon">💧</span><div><b>${esc(beds.length ? t.water_beds(beds.join(", ")) : t.water)}</b></div></div>`);
    }
    if (!warnings.length) {
      warnings.push(`<div class="alert ok"><span class="a-icon">✅</span><div><b>${esc(t.no_warnings)}</b></div></div>`);
    }
    const pests = this._state("pests")?.attributes.active || [];
    if (pests.length) {
      const names = pests.slice(0, 3).map((x) => x.name).join(", ") + (pests.length > 3 ? ` +${pests.length - 3}` : "");
      const inner = `<span class="a-icon">🐛</span><div><b>${esc(t.watch_title)}</b><div>${esc(names)}</div></div>`;
      warnings.push(this._config.tabs.includes("health")
        ? `<button class="alert pests" data-go="health">${inner}<span class="go" aria-hidden="true">›</span></button>`
        : `<div class="alert pests">${inner}</div>`);
    }
    html += `<div class="alerts">${warnings.join("")}</div><div id="tasks-slot"></div><div id="checkups-slot"></div>`;

    if (tip && tip.state && tip.state !== "unavailable") {
      html += `<div class="tip"><span class="tip-icon">💡</span><div><div class="label">${esc(t.tip)}</div>${esc(tip.state)}</div></div>`;
    }
    return html;
  }

  _bestDaysHtml(tasks) {
    const t = this._t;
    if (!tasks.length) return "";
    const icons = { sow: "mdi:seed-outline", fertilize: "mdi:sack", water: "mdi:watering-can-outline" };
    const today = this._isoToday();
    const tomorrow = new Date(Date.now() + 86400000);
    const tomorrowIso = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
    const dayName = (iso) => iso === today ? t.today_word : iso === tomorrowIso ? t.tomorrow_word : t.days[new Date(iso + "T12:00:00").getDay()];
    return `<div class="best">
      <div class="best-title">📅 ${esc(t.best_title)}</div>
      <div class="best-row">${tasks.map((x) => `<div class="best-item ${x.date ? "" : "none"} ${x.task}">
        <ha-icon icon="${icons[x.task] || "mdi:calendar"}"></ha-icon>
        <div><div class="best-task">${esc(t.best_task[x.task] || x.task)}</div>
        <div class="best-day">${x.date ? esc(dayName(x.date)) : "–"}</div>
        <div class="muted small">${esc(t.best_reason[x.reason] || "")}</div></div>
      </div>`).join("")}</div>
    </div>`;
  }

  _render_month() {
    const t = this._t;
    const crops = this._cropsByName();
    return `<div class="tiles">${ACTIONS.map((action) => {
      const style = ACTION_STYLE[action];
      const state = this._state(`this_month_${action}`);
      const names = state?.attributes.crops || [];
      const mine = new Set(state?.attributes.in_my_garden || []);
      // Own plants first.
      const ordered = [...names.filter((n) => mine.has(n)), ...names.filter((n) => !mine.has(n))];
      const chip = (name) => {
        const verdict = this._reviewFor(crops[name]?.id, name)?.verdict;
        const mark = verdict === "repeat" || verdict === "avoid" ? ` <span class="vmark" title="${esc(t.verdicts[verdict])}">${t.verdict_icons[verdict]}</span>` : "";
        const inner = `${this._icon(name)}${esc(name)}${mine.has(name) ? ` <span class="star" title="${esc(t.yours)}">★</span>` : ""}${mark}`;
        return this._plantLink(this._pageOf(crops[name] || name), inner, `chip ${mine.has(name) ? "mine" : ""}`);
      };
      return `<section class="tile ${action === "harvest" ? "harvest" : ""}" style="--c:${style.color};--soft:${style.soft}">
        <div class="tile-head">
          <span class="circle"><ha-icon icon="${style.icon}"></ha-icon></span>
          <span class="tile-title">${esc(t[action])}</span>
          <span class="tile-count">${names.length}</span>
        </div>
        <div class="chips">${names.length ? ordered.map(chip).join("") : `<span class="muted">${esc(action === "harvest" ? t.none_ripe : t.nothing)}</span>`}</div>
        ${this._underGlass(state, chip)}
      </section>`;
    }).join("")}</div>`;
  }

  // Extra possibilities this month for people with a greenhouse or cold frame.
  _underGlass(state, chip) {
    const p = PLACE_TEXT[this._lang];
    const own = state?.attributes.my_plants_under_glass || [];
    const rows = Object.entries(state?.attributes.under_glass || {}).map(([place, names]) =>
      `<details class="glass"><summary><ha-icon icon="${PLACE_ICONS[place]}"></ha-icon>${esc(p.under_glass[place])} (${names.length})</summary><div class="chips">${names.map(chip).join("")}</div></details>`);
    if (own.length) rows.unshift(`<div class="chips">${own.map((n) => {
      const name = n.replace(/ \([^(]*\)$/, "");
      return this._plantLink(this._pageOf(name), `${this._icon(name)}${esc(n)} <span class="star">★</span>`, "chip mine");
    }).join("")}</div>`);
    return rows.length ? `<div class="glass-box">${rows.join("")}</div>` : "";
  }

  _render_garden() {
    const t = this._t;
    const garden = this._state("garden");
    const crops = this._state("crop_database")?.attributes.crops || [];
    const plants = garden?.attributes.plants || [];
    const growing = plants.filter((p) => !p.harvested);
    const harvested = plants.filter((p) => p.harvested);
    const today = new Date();
    const progress = (p) => {
      if (p.harvest_state !== "growing" || !p.planted_on || !p.days_to_harvest) return null;
      const days = Math.floor((today - new Date(p.planted_on + "T12:00:00")) / 86400000);
      // Not sown or planted yet (date in the future): nothing to count down.
      if (days < 0) return null;
      // Count to the harvest date on the same card, so the two never contradict each other.
      const total = p.harvest_from ? Math.max(1, Math.round((new Date(p.harvest_from) - new Date(p.planted_on)) / 86400000)) : p.days_to_harvest;
      const pct = Math.max(3, Math.min(100, Math.round((days / total) * 100)));
      return { pct, left: total - days };
    };
    // Plants in different beds are not neighbours.
    const near = (p, id) => growing.some((x) => x.crop_id === id && (!x.bed_id || !p.bed_id || x.bed_id === p.bed_id));
    // Only the gardener's own photos; without one the plant's drawing is shown.
    const photosOf = (p) => (p.log || []).filter((e) => e.photo).map((e) => e.photo).reverse();
    const photoOf = (p) => {
      const list = photosOf(p);
      return list.length ? this._mediaUrl(list[(this._photoIdx[p.uid] || 0) % list.length]) : null;
    };
    const beds = this._plan().beds;
    const bedName = (p) => beds.find((b) => b.id === p.bed_id)?.name || TOGETHER[this._lang].no_bed;
    // The same variety that began on the same day is one card, with a line per bed.
    const grouped = (list) => {
      const groups = new Map();
      for (const p of list) {
        const key = JSON.stringify([p.name.toLowerCase(), p.crop_id, p.variety, p.planted_on, p.planned, p.harvest_state, this._inGround(p)]);
        groups.set(key, [...(groups.get(key) || []), p]);
      }
      return [...groups.values()];
    };
    const bedLines = (group) => {
      const w = TOGETHER[this._lang], total = group.reduce((sum, p) => sum + (p.count || 0), 0);
      return `<div class="in-beds">${group.map((p) => `<div class="in-bed"><span>${esc(bedName(p))}</span>
          ${p.harvested ? (p.count ? `<span class="muted small">${esc(w.plants(p.count))}</span>` : "") : `<label><input type="number" inputmode="numeric" min="1" max="10000" step="1" data-count="${esc(p.uid)}" value="${esc(p.count ?? "")}" aria-label="${esc(`${w.count}, ${bedName(p)}`)}"> ${esc(w.plants(p.count || 2).replace(/^\d+ /, ""))}</label>`}
          ${group.length > 1 ? `<button class="pill ghost" data-remove="${esc(p.uid)}" data-name="${esc(`${p.name} (${bedName(p)})`)}" title="${esc(w.drop(bedName(p)))}" aria-label="${esc(w.drop(bedName(p)))}"><ha-icon icon="mdi:close"></ha-icon></button>` : ""}
        </div>`).join("")}${group.length > 1 && group.every((p) => p.count) ? `<div class="muted small">${esc(w.total(total))}</div>` : ""}</div>`;
    };
    const card = (group) => {
      // The photos and notes of all beds together; for the rest they are the same.
      const p = { ...group[0], log: group.flatMap((x) => x.log || []) }, uids = group.map((x) => x.uid).join(" ");
      p.rotation_warning = group.flatMap((x) => x.rotation_warning || []);
      const prog = p.harvested ? null : progress(p);
      const foes = p.harvested || !p.crop_id ? [] : (this._cropById(p.crop_id)?.enemies || []).filter((id) => group.some((x) => near(x, id))).map((id) => this._cropById(id)?.name);
      return `
      <div class="plant ${p.harvested ? "done" : ""}">
        <div class="photo ${photosOf(p).length > 1 ? "more" : ""} ${photoOf(p) ? "" : "painted"}" ${photosOf(p).length > 1 ? `data-cycle="${esc(p.uid)}"` : ""} style="${photoOf(p) ? `background-image:url('${esc(photoOf(p))}')` : ""}">
          ${photoOf(p) ? `<span class="photo-badge">${this._icon(p)}</span>` : this._icon(p, "big-icon")}
          ${photosOf(p).length > 1 ? `<span class="photo-count">📷 ${esc(t.photos(photosOf(p).length))}</span>` : ""}
          ${p.harvested ? `<span class="ribbon">${esc(t.harvested)}</span>` : ""}
        </div>
        <div class="info">
          <div class="name">${this._plantLink(this._pageOf(p), esc(p.name))}</div>
          ${p.variety_type ? `<div class="muted small variety-type">${esc(p.variety_type)}</div>` : ""}
          <div class="facts">
            ${p.sun ? `<span class="fact sun">☀️ ${esc(p.sun)}</span>` : ""}
            ${p.water ? `<span class="fact water" ${p.water_l_m2_week ? `title="${esc(t.water_amount_title)}"` : ""}>💧 ${esc(p.water)}${p.water_l_m2_week ? ` · ${round(p.water_l_m2_week)} l/m²/${esc(t.week)}` : ""}</span>` : ""}
            ${p.min_temp_c !== null && p.min_temp_c !== undefined ? `<span class="fact temp">🌡️ ${this._degrees(p.min_temp_c)}</span>` : ""}
            ${p.germination_min_c !== null && p.germination_min_c !== undefined ? `<span class="fact germ">🌱 ${esc(t.germ)} ${this._degrees(p.germination_min_c)}</span>` : ""}
            ${p.spacing_cm ? `<span class="fact space" title="${esc(t.spacing_title)}">↔ ${round(p.spacing_cm)}${p.row_spacing_cm ? ` × ${round(p.row_spacing_cm)}` : ""} cm</span>` : ""}
          </div>
          ${bedLines(group)}
          ${p.source === "database" ? "" : `<label class="belongs">${esc(BELONGS[this._lang][0])}<select data-belongs="${esc(p.uid)}"><option value="">${esc(BELONGS[this._lang][1])}</option>${this._cropChoices(p.crop_id).map((c) => `<option value="${esc(c.id)}" ${c.id === p.crop_id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>`}
          ${p.harvested ? "" : this._soilFit(p)}
          ${this._tipBlock(p.tips, ["about", "thinning", "water", "fertilizer", "care", "bolting", "expert"], t.tips_title)}
          ${this._tipBlock(p.tips, ["after"], t.tip_labels.after)}
          ${p.eaten === false ? "" : this._tipBlock(p.tips, ["taste", "cooking", "dishes", "flower"], t.kitchen_title, "kitchen")}
          ${p.tips?.caution ? `<div class="caution"><b>${esc(t.tip_labels.caution)}</b> ${esc(p.tips.caution)}</div>` : ""}
          ${foes.length ? `<div class="foe">⚠️ ${esc(t.bad_neighbour)}: ${esc(foes.join(", "))}</div>` : ""}
          ${(p.rotation_warning || []).length && !p.harvested ? `<div class="foe">🔄 ${esc(t.rotation_short([...new Set(p.rotation_warning.map((w) => w.year))].join(", ")))}</div>` : ""}
          ${prog ? `<div class="progress"><div class="bar"><i style="width:${prog.pct}%"></i></div><div class="p-text">${esc(t.days_left(prog.left))}</div></div>` : ""}
          ${!p.harvested && t.harvest_states[p.harvest_state] ? `<div class="p-text state-${esc(p.harvest_state)}">${esc(p.eaten === false && p.harvest_state === "pick" ? t.not_eaten : t.harvest_states[p.harvest_state])}</div>` : ""}
          <div class="muted small">
            ${p.planted_on ? `${esc(t.planted)}: ${esc(inWords(new Date(p.planted_on + "T12:00:00").toLocaleDateString(localeFor(this._locale)), this._locale))}` : ""}
            ${p.planned && !p.harvested ? `<div class="plan-line">🗓️ <b>${esc(t.plan_actions[p.planned.action])}: ${esc(this._fmtDate(p.planned.date, { weekday: "short", day: "numeric", month: "long" }))}</b></div>` : ""}
            ${!p.harvested && p.harvest_from > this._isoToday() ? `<div class="plan-line">🧺 ${esc(t.harvest_from(this._fmtDate(p.harvest_from, { day: "numeric", month: "long" })))}</div>` : ""}
            ${!p.harvested && p.harvest_state === "planned" && !p.planned && !p.planted_on ? `<div class="plan-line">${esc(t.no_date)}</div>` : ""}
            ${p.source === "ai" ? ` · ${esc(t.ai_note)}` : ""}
            ${p.source === "manual" && !p.harvested ? `<div class="plan-line">${esc(t.no_data)}</div>` : ""}
          </div>
          <div class="actions">
            ${p.shop_url ? `<a class="pill" href="${esc(p.shop_url)}" target="_blank" rel="noopener sponsored"><ha-icon icon="mdi:cart-outline"></ha-icon>${esc(t.buy)}</a>` : ""}
            ${p.harvested || this._inGround(p) ? "" : `<button class="pill date" data-start="${esc(uids)}"><ha-icon icon="mdi:calendar-edit"></ha-icon>${esc(p.planned ? t.change_date : t.pick_date)}</button>`}
            ${p.harvested || p.harvest_state === "pick" || (!this._inGround(p) && !p.planted_on) ? "" : `<button class="pill harvest" ${p.lasting ? "data-picked" : "data-harvest"}="${esc(uids)}"><ha-icon icon="mdi:basket-check"></ha-icon>${esc(t.mark_harvested)}</button>`}
            <label class="pill photo-pill" title="${esc(t.add_photo_title)}"><ha-icon icon="mdi:camera-plus-outline"></ha-icon>${esc(this._photoBusy === p.uid ? t.photo_busy : t.add_photo)}<input type="file" accept="image/*" data-photo="${esc(p.uid)}" hidden></label>
            ${this._config.wizard === false || this._config.tabs.includes("notebook") ? `<button class="pill" data-note="${esc(p.uid)}"><ha-icon icon="mdi:notebook-plus-outline"></ha-icon>${esc(t.write_note)}</button>` : ""}
            ${group.length > 1 ? "" : `<button class="pill ghost bin" data-remove="${esc(p.uid)}" data-name="${esc(p.name)}"><ha-icon icon="mdi:trash-can-outline"></ha-icon>${esc(deleteWord(this._lang))}</button>`}
          </div>
        </div>
      </div>`;
    };
    return `
      <div class="add">
        <span class="add-emoji">🌱</span>
        <input id="plant-input" list="crop-list" placeholder="${esc(t.add_placeholder)}" ${this._busy ? "disabled" : ""}>
        <datalist id="crop-list">${crops.map((c) => `<option value="${esc(c.name)}"></option>`).join("")}${(this._state("crop_database")?.attributes.varieties || []).map((v) => `<option value="${esc(v.name)}">${esc(v.type)}</option>`).join("")}</datalist>
        <button id="plant-add" class="primary" ${this._busy ? "disabled" : ""}>${esc(this._busy ? t.adding : t.add)}</button>
      </div>
      <div id="plant-tip" class="tip-slot"></div>
      ${this._adviceButtons()}
      ${growing.length || harvested.length
        ? `<div class="plants">${grouped(growing).map(card).join("")}${grouped(harvested).map(card).join("")}</div>`
        : `<div class="empty"><div class="empty-art">🪴</div>${esc(t.empty_garden)}<div style="margin-top:14px"><button class="primary" id="wizard-open">${esc(t.wizard)}</button></div></div>`}
      <div data-year-plan="suggest"></div>`;
  }

  // A fold-out block with some of a plant's tips (growing info, or kitchen info).
  _tipBlock(tips, keys, title, cls = "") {
    const t = this._t;
    const rows = keys.filter((k) => tips?.[k]);
    if (!rows.length) return "";
    return `<details class="tips ${cls}"><summary>${esc(title)}</summary>${rows.map((k) => `<p><b>${esc(t.tip_labels[k] || k)}</b> ${esc(tips[k])}</p>`).join("")}</details>`;
  }

  _isoToday() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  _fmtDate(iso, opts = { day: "numeric", month: "short" }) {
    return inWords(new Date(iso + "T12:00:00").toLocaleDateString(localeFor(this._locale), opts), this._locale);
  }

  _render_agenda() {
    const t = this._t;
    const plants = this._state("garden")?.attributes.plants || [];
    const crops = this._state("crop_database")?.attributes.crops || [];
    const today = this._isoToday();
    const year = this._year;
    if (!this._units.harvest.includes(this._unit)) this._unit = this._units.harvest[0];
    const names = [...new Set([...plants.filter((p) => !p.harvested).map((p) => p.name), ...crops.map((c) => c.name)])];

    // 1. Record what you did.
    const form = `
      <section class="box">
        <div class="box-title">✍️ ${esc(t.log_title)}</div>
        <div class="log-form">
          <input id="log-plant" list="log-list" placeholder="${esc(t.log_plant)}" value="${esc(this._logPlant)}">
          <datalist id="log-list">${names.map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>
          <input id="log-date" type="date" value="${esc(this._logDate || today)}" max="${today}">
        </div>
        <div class="log-form extra">
          <label class="amount">${esc(t.amount)}
            <span><input id="log-amount" type="number" min="0" step="0.1" value="${esc(this._amount)}">
            <select id="log-unit">${this._units.harvest.map((u) => `<option value="${u}" ${u === this._unit ? "selected" : ""}>${esc(t.units[u])}</option>`).join("")}</select></span>
          </label>
          <label class="photo-btn ${this._photoFile ? "has" : ""}">📷 ${esc(this._photoFile ? t.photo_added : t.photo)}
            <input id="log-photo" type="file" accept="image/*" capture="environment" hidden>
          </label>
        </div>
        <div id="log-where">${this._logWhere()}</div>
        <div id="log-tip" class="tip-slot">${this._companionHtml(this._logPlant)}</div>
        <div class="log-buttons">${LOG_ACTIONS.map((a) => {
          const st = LOG_STYLE[a];
          return `<button class="log-btn" data-log="${a}" style="--c:${st.color};--soft:${st.soft}" ${this._busy ? "disabled" : ""}><ha-icon icon="${st.icon}"></ha-icon>${esc(t.log_do[a])}</button>`;
        }).join("")}</div>
        ${this._logMessage ? `<div class="log-msg">${esc(this._logMessage)}</div>` : ""}
      </section>`;

    // 2. The year at a glance: one row per plant, a dot per diary entry.
    const inYear = (iso) => iso && iso.startsWith(String(year));
    const rows = plants.filter((p) => (p.log || []).some((e) => inYear(e.date)) || (!p.harvested && year === new Date().getFullYear()));
    const nowMonth = year === new Date().getFullYear() ? new Date().getMonth() + 1 : 0;
    const planned = (p) => {
      if (!p.next_fertilize || !p.fertilize_every_days || p.harvested) return [];
      const out = [];
      let d = new Date(p.next_fertilize + "T12:00:00");
      while (d.getFullYear() <= year && out.length < 26) {
        if (d.getFullYear() === year && (p.feed_months || [4, 5, 6, 7, 8, 9]).includes(d.getMonth() + 1)) out.push(d.toISOString().slice(0, 10));
        d = new Date(d.getTime() + p.fertilize_every_days * 86400000);
      }
      return out;
    };
    const dot = (iso, action, plannedDot) => {
      const day = Number(iso.slice(8, 10));
      const st = LOG_STYLE[action];
      const label = `${this._fmtDate(iso)} · ${plannedDot ? t.planned : t.log[action]}`;
      return `<i class="dot ${plannedDot ? "planned" : ""}" style="left:${((day - 1) / 31) * 100}%;--c:${st.color}" title="${esc(label)}"></i>`;
    };
    const yearRows = rows.map((p) => {
      const entries = (p.log || []).filter((e) => inYear(e.date));
      const plan = planned(p);
      const cells = t.months.map((_, i) => {
        const m = String(i + 1).padStart(2, "0");
        const inMonth = (iso) => iso.slice(5, 7) === m;
        const dots = [
          ...plan.filter(inMonth).map((iso) => dot(iso, "fertilize", true)),
          ...entries.filter((e) => inMonth(e.date)).map((e) => dot(e.date, e.action, false)),
        ].join("");
        return `<td class="${i + 1 === nowMonth ? "now" : ""}"><div class="dots">${dots}</div></td>`;
      }).join("");
      return `<tr class="${p.harvested ? "done" : ""}"><th>${this._icon(p)}${esc(p.name)}</th>${cells}</tr>`;
    }).join("");
    const overview = `
      <section class="box">
        <div class="box-title year-head">
          <button class="nav-btn" data-year="-1" aria-label="previous">‹</button>
          <span>📅 ${esc(t.year_title(year))}</span>
          <button class="nav-btn" data-year="1" aria-label="next">›</button>
        </div>
        <div class="legend">
          ${LOG_ACTIONS.map((a) => `<span class="lg" style="--c:${LOG_STYLE[a].color};--soft:${LOG_STYLE[a].soft}"><i class="round"></i>${esc(t.log[a])}</span>`).join("")}
          <span class="lg" style="--c:${LOG_STYLE.fertilize.color};--soft:transparent"><i class="round ring"></i>${esc(t.planned)}</span>
        </div>
        ${rows.length ? `<div class="table-wrap flat"><table class="cal year">
          <thead><tr><th></th>${t.months.map((m, i) => `<th>${i + 1 === nowMonth ? `<span class="now-flag">${esc(m)}</span>` : esc(m)}</th>`).join("")}</tr></thead>
          <tbody>${yearRows}</tbody></table></div>` : `<div class="muted small">${esc(t.year_empty)}</div>`}
      </section>`;

    // 3. Feeding schedule.
    const feed = plants
      .filter((p) => !p.harvested && p.fertilize_every_days)
      .map((p) => ({ p, days: p.next_fertilize ? Math.round((new Date(p.next_fertilize + "T12:00:00") - new Date(today + "T12:00:00")) / 86400000) : null }))
      .sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999));
    const feedRows = feed.map(({ p, days }) => {
      const status = days === null ? "wait" : days < 0 ? "late" : days <= 2 ? "soon" : "later";
      return `<div class="feed-row">
        ${this._icon(p)}
        <div class="feed-name"><b>${esc(p.name)}</b><div class="muted small">${esc(t.feed_every(p.fertilize_every_days))}${p.last_fertilized ? ` · ${esc(t.log.fertilize)} ${esc(this._fmtDate(p.last_fertilized))}` : ""}</div></div>
        <span class="due ${status}">${days === null ? esc(t.feed_wait) : `${esc(this._fmtDate(p.next_fertilize))} · ${esc(t.feed_due(days))}`}</span>
        ${days !== null && days <= 7 ? `<button class="pill feed" data-feed="${esc(p.uid)}"><ha-icon icon="mdi:sack"></ha-icon>${esc(t.feed_now)}</button>` : ""}
      </div>`;
    }).join("");
    const feeding = `
      <section class="box">
        <div class="box-title">🧺 ${esc(t.feed_title)}</div>
        ${feed.length ? `<div class="feed-list">${feedRows}</div>` : `<div class="muted small">${esc(t.feed_none)}</div>`}
      </section>`;

    // 5. After the season: stars and "again next year?" per plant of this year.
    const seasonPlants = plants.filter((p) => p.year === year);
    const reviews = this._state("garden")?.attributes.reviews || [];
    const stars = (p) => [1, 2, 3, 4, 5].map((n) => `<button class="star-btn ${(p.review?.rating || 0) >= n ? "on" : ""}" data-rate="${esc(p.uid)}|${n}" title="${n}">★</button>`).join("");
    const verdictBtns = (p) => Object.keys(t.verdicts).map((v) => `<button class="pill v-btn ${v} ${p.review?.verdict === v ? "on" : ""}" data-verdict="${esc(p.uid)}|${v}">${t.verdict_icons[v]} ${esc(t.verdicts[v])}</button>`).join("");
    const totalsTxt = (p) => Object.entries(p.harvest_totals || {}).map(([u, n]) => this._harvestText(n, u)).join(" + ");
    const listOf = (verdict) => reviews.filter((r) => r.verdict === verdict).map((r) => `<span class="chip">${this._icon(r)} ${esc(r.name)}${r.rating ? ` <span class="muted small">${"★".repeat(r.rating)}</span>` : ""}</span>`).join("");
    const again = listOf("repeat");
    const never = listOf("avoid");
    const season = `
      <section class="box">
        <div class="box-title">🍂 ${esc(t.review_title(year))}</div>
        ${seasonPlants.length ? `<div class="muted small" style="margin-bottom:8px">${esc(t.review_hint)}</div>
          <div class="rv-list">${seasonPlants.map((p) => `<div class="rv-row">
            <div class="rv-head">${this._icon(p)}<b>${esc(p.name)}</b>
              ${totalsTxt(p) ? `<span class="muted small">🧺 ${esc(totalsTxt(p))}</span>` : ""}
              <span class="rv-stars">${stars(p)}</span></div>
            <div class="rv-verdicts">${verdictBtns(p)}</div>
            <input class="rv-note" data-rnote="${esc(p.uid)}" placeholder="${esc(t.review_note)}" value="${esc(p.review?.note || "")}">
          </div>`).join("")}</div>` : `<div class="muted small">${esc(t.review_empty)}</div>`}
        ${again ? `<div class="nb-line rv-sum"><span class="nb-label">👍 ${esc(t.next_year)}</span>${again}</div>` : ""}
        ${never ? `<div class="nb-line rv-sum"><span class="nb-label">👎 ${esc(t.never_again)}</span>${never}</div>` : ""}
      </section>`;

    // 6. Diary, newest first, grouped by month.
    // What was recorded for several beds in one go is one line.
    const batches = new Map();
    const entries = plants
      .flatMap((p) => (p.log || []).map((e) => ({ ...e, plant: p, beds: [p.bed_id] })))
      .filter((e) => {
        if (!inYear(e.date)) return false;
        const first = batches.get(e.batch);
        if (!e.batch || !first) return batches.set(e.batch, e);
        if (first.amount != null) first.amount = Math.round((first.amount + (e.amount || 0)) * 1000) / 1000;
        first.note ||= e.note;
        first.photo ||= e.photo;
        first.beds.push(e.plant.bed_id);
        return false;
      })
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    // Names only matter once more than one person works in the garden.
    const together = new Set(plants.flatMap((p) => (p.log || []).map((e) => e.by)).filter(Boolean)).size > 1;
    let lastMonth = "";
    const diaryRows = entries.map((e) => {
      const st = LOG_STYLE[e.action] || LOG_STYLE.plant_out;
      const month = e.date.slice(0, 7);
      const head = month !== lastMonth ? `<div class="d-month">${esc(t.months_long[Number(e.date.slice(5, 7)) - 1])}</div>` : "";
      lastMonth = month;
      return `${head}<div class="d-row">
        <span class="d-date">${esc(this._fmtDate(e.date, { day: "numeric" }))}</span>
        <span class="circle small" style="--c:${st.color};--soft:${st.soft}"><ha-icon icon="${st.icon}"></ha-icon></span>
        <div class="d-text"><b>${esc(e.plant.name)}</b> · ${esc(t.log[e.action] || e.action)}${e.amount ? ` · <b>${esc(this._harvestText(e.amount, e.unit))}</b>` : ""}${together && e.by ? ` <span class="muted small">${esc(t.by)} ${esc(e.by)}</span>` : ""}${e.beds.length > 1 ? `<div class="muted small">${esc(e.beds.map((id) => this._plan().beds.find((b) => b.id === id)?.name || TOGETHER[this._lang].no_bed).join(", "))}</div>` : ""}${e.note ? `<div class="muted small">${esc(e.note)}</div>` : ""}</div>
        ${e.photo && this._mediaUrl(e.photo) ? `<img class="d-thumb" src="${esc(this._mediaUrl(e.photo))}" alt="">` : ""}
        <button class="pill ghost" data-unlog="${esc(e.plant.uid)}|${esc(e.id)}" title="${esc(t.remove)}"><ha-icon icon="mdi:close"></ha-icon></button>
      </div>`;
    }).join("");
    const diary = `
      <section class="box">
        <div class="box-title">📖 ${esc(t.diary_title)} ${year}</div>
        ${entries.length ? `<div class="diary">${diaryRows}</div>` : `<div class="muted small">${esc(t.diary_empty)}</div>`}
      </section>`;

    return `<div class="agenda">${form}<div id="harvest-list-slot"></div>${overview}${feeding}<div id="harvests-slot"></div>${season}${diary}</div>`;
  }

  // The plants in the garden with this name.
  _sameName(name) {
    const wanted = name.trim().toLowerCase();
    return (this._state("garden")?.attributes.plants || []).filter((p) => !p.harvested && p.name.toLowerCase() === wanted);
  }

  // Which bed it was about, when the plant grows in more than one.
  _logWhere() {
    const same = this._sameName(this._logPlant || "");
    if (same.length < 2) return "";
    const w = TOGETHER[this._lang], beds = this._plan().beds;
    const name = (p) => [beds.find((b) => b.id === p.bed_id)?.name || w.no_bed, p.count && w.plants(p.count), p.planted_on && this._fmtDate(p.planted_on)].filter(Boolean).join(", ");
    return `<label class="where"><b>${esc(w.where)}</b><select>
        <option value="">${esc(w.all)}</option>
        ${same.map((p) => `<option value="${esc(p.uid)}" ${p.uid === this._logBed ? "selected" : ""}>${esc(name(p))}</option>`).join("")}</select></label>
      <div class="muted small where-hint">${esc(w.hint)}</div>`;
  }

  _wireAgenda() {
    const root = this.shadowRoot;
    const plant = root.querySelector("#log-plant");
    const day = root.querySelector("#log-date");
    plant?.addEventListener("input", () => {
      this._logPlant = plant.value;
      this._logBed = "";
      root.querySelector("#log-where").innerHTML = this._logWhere();
      root.querySelector("#log-tip").innerHTML = this._companionHtml(plant.value);
    });
    day?.addEventListener("input", () => (this._logDate = day.value));
    root.querySelector("#log-where")?.addEventListener("change", (ev) => (this._logBed = ev.target.value));
    const amount = root.querySelector("#log-amount");
    amount?.addEventListener("input", () => (this._amount = amount.value));
    const unit = root.querySelector("#log-unit");
    unit?.addEventListener("change", () => (this._unit = unit.value));
    const photo = root.querySelector("#log-photo");
    photo?.addEventListener("change", () => {
      this._photoFile = photo.files?.[0] || null;
      this._render();
    });
    root.querySelectorAll("[data-log]").forEach((btn) =>
      btn.addEventListener("click", () => this._log(this._logPlant.trim(), btn.dataset.log, this._logDate || this._isoToday()))
    );
    root.querySelectorAll("[data-feed]").forEach((btn) =>
      btn.addEventListener("click", () => this._log(btn.dataset.feed, "fertilize", this._isoToday(), true))
    );
    root.querySelectorAll("[data-unlog]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const [plantId, entryId] = btn.dataset.unlog.split("|");
        this._hass.callService("moestuin", "remove_log_entry", { plant: plantId, entry_id: entryId });
      })
    );
    const review = (uid, data) => this._hass.callService("moestuin", "review_plant", { plant: uid, ...data });
    root.querySelectorAll("[data-rate]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const [uid, n] = btn.dataset.rate.split("|");
        review(uid, { rating: Number(n) });
      })
    );
    root.querySelectorAll("[data-verdict]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const [uid, v] = btn.dataset.verdict.split("|");
        review(uid, { verdict: v });
      })
    );
    root.querySelectorAll("[data-rnote]").forEach((input) =>
      input.addEventListener("change", () => review(input.dataset.rnote, { notes: input.value.trim() }))
    );
    root.querySelectorAll("[data-year]").forEach((btn) =>
      btn.addEventListener("click", () => {
        this._year += Number(btn.dataset.year);
        this._render();
      })
    );
  }

  async _log(plant, action, date, quiet = false) {
    const t = this._t;
    if (!plant) {
      this._logMessage = t.log_need_plant;
      this._render();
      return;
    }
    if (this._busy) return;
    let saved = false;
    this._busy = true;
    this._render();
    try {
      const data = { plant, action, date };
      if (!quiet) {
        // More beds with this plant: the one that was chosen, or all of them.
        const same = this._sameName(plant);
        if (same.length > 1) Object.assign(data, same.some((p) => p.uid === this._logBed) ? { plant: this._logBed } : { everywhere: true });
        if (this._amount !== "" && Number(this._amount) > 0) {
          data.amount = Number(this._amount);
          data.unit = this._unit;
        }
        if (this._photoFile) data.photo = await this._uploadPhoto(this._photoFile);
      }
      const res = await this._hass.callService("moestuin", "log_action", data, undefined, true, true);
      const name = res?.response?.plant?.name || plant;
      this._logMessage = quiet ? "" : t.log_saved(t.log[action], name);
      saved = true;
      if (!quiet) {
        this._logPlant = "";
        this._logBed = "";
        this._amount = "";
        this._photoFile = null;
      }
    } catch (err) {
      console.error("Harvestino: could not record", err);
      this._logMessage = await errorText(this._hass, err, this._lang);
    } finally {
      this._busy = false;
      this._lastKey = null;
      this._render();
    }
    return saved;
  }

  // Turn a media-source id into a signed URL (cached); re-render once it is known.
  _mediaUrl(id) {
    if (!id) return null;
    if (this._media[id] !== undefined) return this._media[id];
    this._media[id] = null;
    this._hass
      .callWS({ type: "media_source/resolve_media", media_content_id: id })
      .then((res) => {
        this._media[id] = res.url;
        this._lastKey = null;
        this._render();
      })
      .catch(() => (this._media[id] = null));
    return null;
  }

  // Add the gardener's own photo of a plant (kept in the planting diary, newest shown first).
  async _addPhoto(uid, file) {
    if (this._photoBusy) return;
    this._photoBusy = uid;
    this._render();
    try {
      const photo = await this._uploadPhoto(file);
      await this._hass.callService("moestuin", "log_action", { plant: uid, action: "photo", photo });
      this._photoIdx[uid] = 0;
    } catch (err) {
      console.error("Harvestino: could not add photo", err);
      if (err.code === "plus_needed") this._toast(err.message);
    } finally {
      this._photoBusy = null;
      this._lastKey = null;
      this._render();
    }
  }

  // Photos can be part of Plus: ask first, so nothing is uploaded for nothing.
  async _uploadPhoto(file) {
    const plus = await this._hass.callWS({ type: "moestuin/check_feature", feature: "photos" });
    if (!plus.allowed) throw Object.assign(new Error(plus.message), { code: "plus_needed" });
    return this._sendPhoto(file);
  }

  async _sendPhoto(file) {
    const form = new FormData();
    form.append("media_content_id", "media-source://media_source/local/moestuin");
    form.append("file", file, file.name);
    const resp = await this._hass.fetchWithAuth("/api/media_source/local_source/upload", { method: "POST", body: form });
    if (!resp.ok) throw new Error(`Upload failed (${resp.status})`);
    return (await resp.json()).media_content_id;
  }

  _plan() {
    const g = this._state("garden")?.attributes || {};
    return { plants: g.plants || [], beds: g.beds || [], size: g.plan || { width: 1000, length: 600 }, surface: g.surface || null, areas: g.surface_areas || [] };
  }

  // Earlier plants of the same family in this bed within 3 years.
  _rotation(bedId, family, year, exclude) {
    const rotating = ["brassicaceae", "solanaceae", "apiaceae", "amaryllidaceae", "fabaceae", "cucurbitaceae", "amaranthaceae", "asteraceae"];
    if (!bedId || !rotating.includes(family)) return [];
    return this._plan().plants.filter((p) => p.uid !== exclude && p.bed_id === bedId && p.family === family && p.year && p.year < year && p.year >= year - 3);
  }

  _render_plan() {
    const t = this._t;
    const { plants, beds, size } = this._plan();
    const sel = beds.find((b) => b.id === this._bedSel);
    const growing = plants.filter((p) => !p.harvested);

    let detail = "";
    if (sel) {
      const inBed = plants.filter((p) => p.bed_id === sel.id);
      const selPlace = PLACES.includes(sel.location) ? sel.location : "open";
      const enemies = new Set();
      for (const p of inBed.filter((x) => !x.harvested)) {
        for (const id of this._cropById(p.crop_id)?.enemies || []) {
          const foe = inBed.find((q) => !q.harvested && q.crop_id === id);
          if (foe) enemies.add([p.name, foe.name].sort().join(" + "));
        }
      }
      const wait = (p) => {
        const tip = p.harvested ? null : this._seasonTip(p, selPlace);
        return tip ? `<div class="season ${this._groundDay(p) ? "now" : ""}">${tip.cold ? "❄️" : "🗓️"} ${esc(tip.short)}</div>` : "";
      };
      const row = (p) => `<div class="bed-row ${p.harvested ? "done" : ""}">
        ${this._icon(p)}
        <div class="feed-name"><b>${esc(p.name)}</b> <span class="muted small">${esc([p.count && TOGETHER[this._lang].plants(p.count), p.year].filter(Boolean).join(", "))}</span>
          ${(p.rotation_warning || []).length ? `<div class="foe">🔄 ${esc(t.rotation_short(p.rotation_warning.map((w) => w.year).join(", ")))}</div>` : ""}
          ${!p.harvested && p.soils?.[p.ground] === "poor" ? `<div class="foe">${esc(SOIL_TEXT[this._lang].poor(p.name, SOIL_TEXT[this._lang].name[p.ground]))} ${esc(p.ground_help)}</div>` : ""}${wait(p)}</div>
        ${p.harvested ? `<span class="muted small">${esc(t.harvested)}</span>` : `<button class="pill ghost" data-unbed="${esc(p.uid)}" title="${esc(t.take_out)}"><ha-icon icon="mdi:close"></ha-icon></button>`}
      </div>`;
      const s = SOIL_TEXT[this._lang];
      const ownSoil = sel.soil || (selPlace === "raised" ? "potting" : ""); // what the user chose; empty: that of the garden
      const gardenSoil = this._state("garden")?.attributes.soil;
      const free = growing.filter((p) => !p.bed_id);
      const crops = this._state("crop_database")?.attributes.crops || [];
      const names = [...new Set([...free.map((p) => p.name), ...crops.map((c) => c.name)])];
      detail = `<section class="box bed-detail">
        <div class="bed-form">
          <label>${esc(t.bed_name)}<input id="bed-name" value="${esc(sel.name)}"></label>
          <label>${esc(t.bed_width)}<input id="bed-width" type="number" min="10" step="10" value="${sel.width}"></label>
          <label>${esc(t.bed_length)}<input id="bed-length" type="number" min="10" step="10" value="${sel.length}"></label>
          <label>${esc(t.moisture)} <span class="muted">(${esc(t.optional)})</span><input id="bed-moisture" list="moisture-list" value="${esc(sel.moisture_entity || "")}" placeholder="sensor.…"></label>
          <label>${esc(t.valve)} <span class="muted">(${esc(t.optional)})</span><input id="bed-valve" list="valve-list" value="${esc(sel.valve_entity || "")}" placeholder="valve.… / switch.…"></label>
          <datalist id="moisture-list">${Object.values(this._hass.states).filter((s) => s.entity_id.startsWith("sensor.") && (s.attributes.device_class === "moisture" || s.attributes.device_class === "humidity" && /soil|bodem|grond/i.test(s.entity_id))).map((s) => `<option value="${esc(s.entity_id)}">${esc(s.attributes.friendly_name || "")}</option>`).join("")}</datalist>
          <datalist id="valve-list">${Object.values(this._hass.states).filter((s) => s.entity_id.startsWith("valve.") || (s.entity_id.startsWith("switch.") && /water|kraan|valve|klep|irrig|sproei|tuin/i.test(s.entity_id + (s.attributes.friendly_name || "")))).map((s) => `<option value="${esc(s.entity_id)}">${esc(s.attributes.friendly_name || "")}</option>`).join("")}</datalist>
          <button class="primary" id="bed-save">${esc(t.plan_save)}</button>
          <button class="pill ghost bin" id="bed-delete" aria-label="${esc(t.bed_delete)}"><ha-icon icon="mdi:trash-can-outline"></ha-icon>${esc(deleteWord(this._lang))}</button>
        </div>
        <div class="place-row" role="group" aria-label="${esc(PLACE_TEXT[this._lang].title)}">
          <b>${esc(PLACE_TEXT[this._lang].title)}</b>
          ${PLACES.map((p) => `<button class="pill place-btn ${p === selPlace ? "on" : ""}" data-place="${p}" aria-pressed="${p === selPlace}"><ha-icon icon="${PLACE_ICONS[p]}"></ha-icon>${esc(PLACE_TEXT[this._lang].name[p])}</button>`).join("")}
        </div>
        ${this._placeHint(selPlace) ? `<div class="muted small">${esc(this._placeHint(selPlace))}</div>` : ""}
        ${selPlace === "pot" ? "" : `<div class="place-row" role="group" aria-label="${esc(s.title)}">
          <b>${esc(s.title)}</b>
          ${(selPlace === "raised" ? BED_SOILS : ["", ...BED_SOILS]).map((soil) => `<button class="pill place-btn ${soil === ownSoil ? "on" : ""}" data-bed-soil="${soil}" aria-pressed="${soil === ownSoil}">${esc(soil ? s.name[soil] : `${s.own}${gardenSoil ? ` (${s.name[gardenSoil].toLowerCase()})` : ""}`)}</button>`).join("")}
        </div>`}
        <div class="place-row" role="group" aria-label="${esc(SUN_TEXT[this._lang].title)}">
          <b>${esc(SUN_TEXT[this._lang].title)}</b>
          ${SUNS.map((sun) => `<button class="pill place-btn ${sun === (sel.sun || "") ? "on" : ""}" data-bed-sun="${sun}" aria-pressed="${sun === (sel.sun || "")}">${esc(SUN_TEXT[this._lang][sun])}</button>`).join("")}
        </div>
        ${enemies.size ? `<div class="nb-alert bad">⚠️ ${esc(t.bed_enemy([...enemies].join(", ")))}</div>` : ""}
        ${sel.water ? `<div class="water-row ${sel.water.needs ? "needs" : ""}">
          <span class="w-drop">💧</span>
          <div class="feed-name"><b>${esc(this._waterText(sel.water))}</b>
            ${sel.last_watered ? `<div class="muted small">${esc(t.water_last(this._fmtDate(sel.last_watered)))}</div>` : ""}</div>
          ${sel.water.reason !== "empty" ? `<button class="pill water" id="bed-water"><ha-icon icon="${sel.valve_entity ? "mdi:water-pump" : "mdi:watering-can"}"></ha-icon>${esc(sel.valve_entity ? t.water_valve(sel.water_minutes || 15) : t.water_done)}</button>` : ""}
        </div>` : ""}
        <div class="box-title small-title">🌱 ${esc(t.bed_plants)}</div>
        ${inBed.length ? `<div class="feed-list">${inBed.filter((p) => !p.harvested).map(row).join("")}${inBed.filter((p) => p.harvested).map(row).join("")}</div>` : `<div class="muted small">${esc(t.bed_none)}</div>`}
        <div class="box-title small-title">➕ ${esc(t.bed_add)}</div>
        <div class="add flat">
          <input id="bed-add" list="bed-add-list" placeholder="${esc(t.bed_add_placeholder)}" value="${esc(this._bedAdd)}">
          <datalist id="bed-add-list">${names.map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>
          <button class="primary" id="bed-put" ${this._busy ? "disabled" : ""}>${esc(t.bed_put)}</button>
        </div>
        <div id="bed-tip" class="tip-slot">${this._bedTip(this._bedAdd)}</div>
        ${[["next_crops", "🔁", t.next_title, t.next_hint], ["between_crops", "🌱", t.between_title, t.between_hint]]
          .filter(([key]) => (sel[key] || []).length)
          .map(([key, icon, title, hint]) => `<div class="suggest">
            <div class="box-title small-title">${icon} ${esc(title)}</div>
            <div class="muted small">${esc(hint)}</div>
            <div class="chips">${sel[key].map((id) => this._cropById(id)).filter(Boolean)
              .map((c) => `<button class="chip as-btn" data-suggest="${esc(c.name)}">${this._icon(c)}${esc(c.name)}</button>`).join("")}</div>
          </div>`).join("")}
        ${free.length ? `<div class="muted small">${esc(t.no_bed)}:</div><div class="chips">${free.map((p) => `<button class="chip as-btn" data-tobed="${esc(p.uid)}">${this._icon(p)}${esc(p.name)} ＋</button>`).join("")}</div>` : ""}
      </section>`;
    }

    return `<div class="agenda planner ${detail ? "with-bed" : ""}">
      <section class="box">
        <div class="plan-bar">
          <button class="primary" id="bed-new"><ha-icon icon="mdi:plus"></ha-icon> ${esc(t.plan_new_bed)}</button>
          ${PLACES.slice(1).map((p) => `<button class="pill" data-new-place="${p}"><ha-icon icon="${PLACE_ICONS[p]}"></ha-icon>${esc(PLACE_TEXT[this._lang].name[p])}</button>`).join("")}
          <span class="plan-size">${esc(t.plan_size)}
            <input id="plan-w" type="number" min="1" step="0.5" value="${size.width / 100}"> × <input id="plan-l" type="number" min="1" step="0.5" value="${size.length / 100}"> ${esc(t.meters)}
            <button class="pill" id="plan-save">${esc(t.plan_save)}</button></span>
        </div>
        ${beds.length ? "" : `<div class="muted small">${esc(t.plan_empty)}</div>`}
        ${this._adviceButtons()}
        <div data-garden-view></div>
      </section>
      ${detail}
      <div id="soil-slot"></div>
    </div>`;
  }

  // Watering text for a bed: no mention of rain where no rain gets in.
  _waterText(w) {
    const t = this._t;
    if (w.covered) {
      const p = PLACE_TEXT[this._lang];
      if (w.reason === "dry_inside") return p.dry_inside;
      if (w.reason === "dry_days" || w.reason === "ok") return p[w.reason](w.dry_days);
    }
    return t.water_reason[w.reason]?.({ ...w, rain_coming: this._rain(w.rain_coming_mm) }) || "";
  }

  // When a crop can be sown, planted and harvested in a greenhouse or cold frame.
  _placeCalendar(crop) {
    const t = this._t;
    const place = this._plan().beds.find((b) => b.id === this._bedSel)?.location;
    const months = crop.place_months?.[place];
    if (!months) return "";
    const range = (list) => {
      if (list.length === 12) return `${t.months[0]} - ${t.months[11]}`;
      const starts = list.filter((m) => !list.includes(((m + 10) % 12) + 1));
      return starts.map((start) => {
        let end = start;
        while (list.includes((end % 12) + 1)) end = (end % 12) + 1;
        return start === end ? t.months[start - 1] : `${t.months[start - 1]} - ${t.months[end - 1]}`;
      }).join(", ");
    };
    // Inside a bed "sow outdoors" means sowing right there.
    const parts = ACTIONS.filter((a) => months[a]?.length).map((a) => `${a === "sow_outdoors" ? PLACE_TEXT[this._lang].sow_here : t[a]}: ${range(months[a])}`);
    return parts.length ? `<div class="nb-alert place"><ha-icon icon="${PLACE_ICONS[place]}"></ha-icon> ${esc(PLACE_TEXT[this._lang].calendar[place])}. ${esc(parts.join(" · "))}</div>` : "";
  }

  // Rotation and neighbour warnings while choosing a plant for the selected bed.
  _bedTip(name) {
    const t = this._t;
    const crop = this._findCrop(name);
    if (!crop || !this._bedSel) return "";
    const place = this._plan().beds.find((b) => b.id === this._bedSel)?.location;
    const year = new Date().getFullYear();
    const earlier = this._rotation(this._bedSel, crop.family, year);
    const inBed = this._plan().plants.filter((p) => p.bed_id === this._bedSel && !p.harvested);
    const near = (list) => inBed.filter((p) => p.crop_id && ((crop[list] || []).includes(p.crop_id) || (this._cropById(p.crop_id)?.[list] || []).includes(crop.id))).map((p) => p.name);
    const foes = near("enemies");
    const friends = near("friends").filter((other) => !foes.includes(other));
    const season = this._seasonTip(crop, PLACES.includes(place) ? place : "open");
    const parts = season ? [`<div class="nb-alert ${season.level === "now" ? "good" : "season"}">${season.level === "now" ? "🌱" : season.cold ? "❄️" : "🗓️"} ${esc(season.text)}</div>`] : [];
    const calendar = this._placeCalendar(crop);
    if (calendar) parts.push(calendar);
    if (earlier.length) parts.push(`<div class="nb-alert bad">🔄 ${esc(t.rotation(earlier.map((p) => `${p.name} (${p.year})`).join(", ")))}</div>`);
    const ground = this._bedGround(this._plan().beds.find((b) => b.id === this._bedSel) || {});
    const fit = crop.soils?.[ground];
    if (fit && fit.fit !== "good") {
      const s = SOIL_TEXT[this._lang];
      parts.push(`<div class="nb-alert ${fit.fit === "poor" ? "bad" : "help"}">${esc(s[fit.fit](crop.name, s.name[ground]))} ${esc(fit.help)}</div>`);
    }
    if (foes.length) parts.push(`<div class="nb-alert bad">⚠️ ${esc(t.bed_enemy(foes.join(", ")))}</div>`);
    if (friends.length) parts.push(`<div class="nb-alert good">💚 ${esc(t.bed_friend(friends.join(", ")))}</div>`);
    parts.push(this._neighbourLines(crop, new Set(inBed.map((p) => p.crop_id))));
    return parts.length ? `<div class="companions">${parts.join("")}</div>` : "";
  }

  _wirePlan() {
    const root = this.shadowRoot;
    if (!root.querySelector("[data-garden-view]")) return;
    this._mountGardenView();
    // Home Assistant refuses to return an answer for actions that have none, so only ask for it where it is used.
    const call = (service, data, answer = false) => this._hass.callService("moestuin", service, data, undefined, true, answer);
    const newBed = async (data) => {
      const res = await call("save_bed", data, true);
      this._bedSel = res?.response?.id || this._bedSel;
      this._lastKey = null;
      this._render();
    };
    root.querySelector("#bed-new")?.addEventListener("click", () => newBed({}));
    root.querySelectorAll("[data-new-place]").forEach((btn) => btn.addEventListener("click", () => newBed({ location: btn.dataset.newPlace })));
    root.querySelectorAll("[data-place]").forEach((btn) => btn.addEventListener("click", () => saveBed({ location: btn.dataset.place })));
    root.querySelectorAll("[data-bed-soil]").forEach((btn) => btn.addEventListener("click", () => saveBed({ soil: btn.dataset.bedSoil })));
    root.querySelectorAll("[data-bed-sun]").forEach((btn) => btn.addEventListener("click", () => saveBed({ sun: btn.dataset.bedSun })));
    root.querySelector("#plan-save")?.addEventListener("click", () => {
      const w = Math.round(Number(root.querySelector("#plan-w").value) * 100);
      const l = Math.round(Number(root.querySelector("#plan-l").value) * 100);
      if (w >= 100 && l >= 100) call("set_plan", { width: w, length: l });
    });
    const sel = this._bedSel;
    if (!sel) return;
    // Changing the place also keeps what was typed in the other fields.
    const saveBed = (extra = {}) =>
      call("save_bed", {
        bed_id: sel,
        name: root.querySelector("#bed-name").value.trim() || undefined,
        width: Number(root.querySelector("#bed-width").value),
        length: Number(root.querySelector("#bed-length").value),
        moisture_entity: root.querySelector("#bed-moisture").value.trim(),
        valve_entity: root.querySelector("#bed-valve").value.trim(),
        ...extra,
      });
    root.querySelector("#bed-save")?.addEventListener("click", () => saveBed());
    root.querySelector("#bed-water")?.addEventListener("click", () => call("water_bed", { bed: sel }));
    root.querySelector("#bed-delete")?.addEventListener("click", async () => {
      const bed = this._plan().beds.find((b) => b.id === sel);
      if (!(await this._sure(bed?.name || "", true))) return;
      call("delete_bed", { bed_id: sel });
      if (this._bedSel === sel) this._bedSel = null;
    });
    const add = root.querySelector("#bed-add");
    add?.addEventListener("input", () => {
      this._bedAdd = add.value;
      root.querySelector("#bed-tip").innerHTML = this._bedTip(add.value);
    });
    const put = async () => {
      const name = this._bedAdd.trim();
      if (!name || this._busy) return;
      const free = this._plan().plants.find((p) => !p.harvested && !p.bed_id && p.name.toLowerCase() === name.toLowerCase());
      this._busy = true;
      try {
        if (free) await call("move_plant", { plant: free.uid, bed: sel });
        else if (!(await (await this._startWindow()).addWithStart({ ...this._startContext(), crop: name, bed: sel }))) return;
        this._bedAdd = "";
      } catch (err) {
        console.error("Harvestino: could not put plant in bed", err);
      } finally {
        this._busy = false;
        this._lastKey = null;
        this._render();
      }
    };
    root.querySelector("#bed-put")?.addEventListener("click", put);
    add?.addEventListener("keydown", (ev) => ev.key === "Enter" && put());
    root.querySelectorAll("[data-tobed]").forEach((btn) => btn.addEventListener("click", () => call("move_plant", { plant: btn.dataset.tobed, bed: sel })));
    root.querySelectorAll("[data-suggest]").forEach((btn) =>
      btn.addEventListener("click", () => {
        this._bedAdd = btn.dataset.suggest;
        const field = root.querySelector("#bed-add");
        field.value = this._bedAdd;
        root.querySelector("#bed-tip").innerHTML = this._bedTip(this._bedAdd);
        field.focus();
      })
    );
    root.querySelectorAll("[data-unbed]").forEach((btn) => btn.addEventListener("click", () => call("move_plant", { plant: btn.dataset.unbed })));
  }

  // ---------- seed stock (moestuin-seeds.js) ----------

  _render_seeds() {
    return `<div id="seeds-slot"></div>`;
  }

  _mountSeeds() {
    const slot = this.shadowRoot.querySelector("#seeds-slot");
    if (!slot) return;
    if (!this._seeds) {
      this._seeds = document.createElement("moestuin-seeds");
      if (!customElements.get("moestuin-seeds")) {
        import(new URL(`./moestuin-seeds.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the seed stock", err)
        );
      }
    }
    slot.replaceWith(this._seeds);
    this._updateSeeds();
  }

  _updateSeeds() {
    this._seeds.context = {
      hass: this._hass, language: this._lang, locale: this._locale, dark: Boolean(this._hass.themes?.darkMode),
      state: this._state("seeds"), crops: this._state("crop_database")?.attributes.crops || [], today: this._isoToday(),
      icon: (item) => this._icon(item),
      sow: (seed) => {
        const outside = this._cropById(seed.crop_id)?.months?.sow_outdoors?.includes(new Date().getMonth() + 1);
        // A known variety goes into the garden as that variety, so its harvest can be compared later.
        const variety = `${seed.name} '${seed.variety}'`;
        const known = this._state("crop_database")?.attributes.varieties?.some((v) => v.name === variety);
        return this._log(known ? variety : seed.name, outside ? "sow_outdoors" : "sow_indoors", this._isoToday(), true);
      },
    };
  }

  // ---------- harvests (moestuin-harvests.js, moestuin-harvest-list.js) ----------

  _mountHarvests() {
    const slot = this.shadowRoot.querySelector("#harvests-slot");
    if (!slot) return;
    const load = (tag) => {
      if (!customElements.get(tag)) {
        import(new URL(`./${tag}.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) => console.error(`Harvestino: could not load ${tag}`, err));
      }
      return document.createElement(tag);
    };
    this._harvests ||= load("moestuin-harvests");
    this._harvestList ||= load("moestuin-harvest-list");
    slot.replaceWith(this._harvests);
    this.shadowRoot.querySelector("#harvest-list-slot").replaceWith(this._harvestList);
    this._updateHarvests();
  }

  _updateHarvests() {
    const t = this._t, garden = this._state("garden");
    const shared = { hass: this._hass, language: this._lang, locale: this._locale, dark: Boolean(this._hass.themes?.darkMode), icon: (item) => this._icon(item) };
    this._harvests.context = {
      ...shared, state: garden, units: this._units.key, amount: (value, unit) => this._harvestText(value, unit), year: this._year,
      words: { title: t.harvest_title(this._year), total: t.harvest_total, empty: t.harvest_empty },
    };
    this._harvestList.context = { ...shared, today: this._isoToday(), plants: garden?.attributes.plants || [], units: this._units.harvest.map((u) => [u, t.units[u]]) };
  }

  _render_health() {
    const t = this._t;
    const plants = (this._state("garden")?.attributes.plants || []).filter((p) => !p.harvested);
    const r = this._hResult;
    const result = !r ? "" : r.match === "healthy"
      ? `<div class="nb-alert good">${esc(t.health_healthy)}</div>`
      : `<div class="h-result">
          <div class="h-head"><span class="h-emoji">${esc(r.known?.emoji || "🔎")}</span><b>${esc(r.problem)}</b>
            <span class="due ${r.confidence === "high" ? "" : "soon"}">${esc(t.confidence[r.confidence] || r.confidence)}</span></div>
          ${r.explanation ? `<div>${esc(r.explanation)}</div>` : ""}
          ${r.remedies?.length ? `<div class="box-title small-title">🌿 ${esc(t.remedies)}</div><ul class="remedies">${r.remedies.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
          ${r.known?.prevent?.length ? `<div class="box-title small-title">🛡️ ${esc(t.prevent_next)}</div><ul class="remedies">${r.known.prevent.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
          ${this._hPlant ? `<button class="pill" id="h-log"><ha-icon icon="mdi:notebook-plus"></ha-icon>${esc(t.health_log)}</button>` : ""}
        </div>`;
    return `<div class="agenda">
      <section class="box">
        <div class="box-title">🔎 ${esc(t.health_check)}</div>
        <div class="muted small" style="margin-bottom:8px">${esc(t.health_hint)}</div>
        <div class="log-form">
          <input id="h-plant" list="h-list" placeholder="${esc(t.log_plant)}" value="${esc(this._hPlant)}">
          <datalist id="h-list">${plants.map((p) => `<option value="${esc(p.name)}"></option>`).join("")}</datalist>
          <label class="photo-btn ${this._hFile ? "has" : ""}">📷 ${esc(this._hFile ? t.photo_added : t.photo)}
            <input id="h-photo" type="file" accept="image/*" capture="environment" hidden></label>
          <button class="primary" id="h-go" ${this._busy ? "disabled" : ""}>${esc(this._busy ? t.health_busy : t.health_go)}</button>
        </div>
        ${this._hMsg ? `<div class="log-msg">${esc(this._hMsg)}</div>` : ""}
        ${result}
      </section>
      <div id="pests-slot"></div>
    </div>`;
  }

  _wireHealth() {
    const root = this.shadowRoot;
    const go = root.querySelector("#h-go");
    if (!go) return;
    const plant = root.querySelector("#h-plant");
    plant.addEventListener("input", () => (this._hPlant = plant.value));
    const photo = root.querySelector("#h-photo");
    photo.addEventListener("change", () => {
      this._hFile = photo.files?.[0] || null;
      this._render();
    });
    go.addEventListener("click", async () => {
      const t = this._t;
      if (!this._hFile) {
        this._hMsg = t.health_need_photo;
        this._render();
        return;
      }
      this._busy = true;
      this._hMsg = "";
      this._hResult = null;
      this._render();
      try {
        this._hPhotoId = await this._sendPhoto(this._hFile);
        const data = { photo: this._hPhotoId };
        if (this._hPlant.trim()) data.plant = this._hPlant.trim();
        const res = await this._hass.callService("moestuin", "identify_problem", data, undefined, true, true);
        this._hResult = res?.response || null;
      } catch (err) {
        this._hMsg = await errorText(this._hass, err, this._lang);
      } finally {
        this._busy = false;
        this._render();
      }
    });
    root.querySelector("#h-log")?.addEventListener("click", async () => {
      const data = { plant: this._hPlant.trim(), action: "problem", notes: this._hResult.problem };
      try {
        // Without Plus the problem is recorded without the photo.
        const plus = await this._hass.callWS({ type: "moestuin/check_feature", feature: "photos" });
        if (plus.allowed) data.photo = this._hPhotoId;
        await this._hass.callService("moestuin", "log_action", data, undefined, false);
      } catch (err) {
        this._hMsg = await errorText(this._hass, err, this._lang);
        this._render();
        return;
      }
      this._hMsg = this._t.health_logged;
      this._hResult = null;
      this._hFile = null;
      this._render();
    });
  }

  _render_calendar() {
    const t = this._t;
    const plants = (this._state("garden")?.attributes.plants || []).filter((p) => !p.harvested);
    const info = this._state("crop_database")?.attributes || {};
    const rows = plants.length ? plants : info.crops || [];
    const now = new Date().getMonth() + 1;
    // One coloured block per action, stacked inside the month cell.
    const cell = (months, m) => {
      const blocks = ACTIONS.filter((a) => (months?.[a] || []).includes(m))
        .map((a) => `<i style="background:${ACTION_STYLE[a].color}" title="${esc(t[a])}"></i>`)
        .join("");
      return `<td class="${m === now ? "now" : ""}"><div class="blocks">${blocks}</div></td>`;
    };
    return `
      <div class="legend">
        ${ACTIONS.map((a) => `<span class="lg" style="--c:${ACTION_STYLE[a].color};--soft:${ACTION_STYLE[a].soft}"><i></i>${esc(t[a])}</span>`).join("")}
      </div>
      ${t.climate[info.climate] ? `<div class="muted small hint"><ha-icon icon="mdi:map-marker-outline"></ha-icon> ${esc(t.climate[info.climate])}, ${esc(info.climate_auto ? t.climate.auto : t.climate.chosen)}</div>` : ""}
      ${plants.length ? "" : `<div class="muted small hint">${esc(t.all_crops)}</div>`}
      <div class="table-wrap"><table class="cal">
        <thead><tr><th></th>${t.months
          .map((m, i) => `<th class="${i + 1 === now ? "now" : ""}">${i + 1 === now ? `<span class="now-flag">${esc(m)}</span>` : esc(m)}</th>`)
          .join("")}</tr></thead>
        <tbody>${rows
          .map((r) => `<tr><th>${this._plantLink(this._pageOf(r), `${this._icon(r)}${esc(r.name)}`)}</th>${t.months.map((_, i) => cell(r.months, i + 1)).join("")}</tr>`)
          .join("")}</tbody>
      </table></div>`;
  }

  // The page of a crop or a plant in the encyclopedia. Plants the user made up have none.
  _pageOf(item) {
    const plant = typeof item === "object" ? item
      : this._cropsByName()[item] || (this._state("garden")?.attributes.plants || []).find((p) => p.name === item);
    if (!plant) return null;
    return "uid" in plant ? plant.variety || plant.crop_id : plant.id;
  }

  // All crops by name, also those that are only in the encyclopedia. Fetched once, when a plant needs them.
  _cropChoices(now) {
    if (this._choices?.language !== this._lang) {
      const choices = (this._choices = { language: this._lang, crops: [] });
      this._hass.connection.sendMessagePromise({ type: "moestuin/crops", language: this._lang }).then(({ crops }) => {
        choices.crops = crops;
        this._lastKey = null;
        this._render();
      }, (err) => console.error("Harvestino: could not load the crops", err));
    }
    return this._choices.crops.length || !now ? this._choices.crops : [{ id: now, name: this._cropById(now)?.name || now }];
  }

  _plantLink(id, inner, cls = "") {
    return id ? `<button class="${cls} plant-link" data-page="${esc(id)}">${inner}</button>` : cls ? `<span class="${cls}">${inner}</span>` : inner;
  }

  // Open a plant in the encyclopedia. On a wide screen the sidebar app does that on its own page.
  _openPlant(id) {
    const event = new CustomEvent("moestuin-plant-open", { detail: { id }, bubbles: true, composed: true, cancelable: true });
    if (!this.dispatchEvent(event)) return;
    this._guideFrom = { tab: this._tab, id };
    this.showPlant(id);
  }

  showPlant(id) {
    this._tab = "guide";
    this._render();
    this._guide.plant = id;
  }

  // Back from a plant to where it was opened.
  _leaveGuide() {
    const from = this._guideFrom;
    if (!from) return;
    this._guideFrom = null;
    this._tab = from.tab;
    this._render();
    this.focusPlant(from.id);
  }

  focusPlant(id) {
    const link = [...this.shadowRoot.querySelectorAll("[data-page]")].find((el) => el.dataset.page === id);
    link?.focus({ preventScroll: true });
    link?.scrollIntoView({ block: "center" });
    return Boolean(link);
  }

  // The encyclopedia is an element of its own (moestuin-guide.js), loaded when first opened.
  // It is kept between renders, so a search is never lost.
  _render_guide() {
    return `<div id="guide-slot"></div>`;
  }

  _mountGuide() {
    const slot = this.shadowRoot.querySelector("#guide-slot");
    if (!slot) return;
    if (!this._guide) {
      this._guide = document.createElement("moestuin-guide");
      this._guide.addEventListener("moestuin-guide-back", () => this._leaveGuide());
      if (!customElements.get("moestuin-guide")) {
        import(new URL(`./moestuin-guide.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the encyclopedia", err)
        );
      }
    }
    slot.replaceWith(this._guide);
    this._updateGuide();
  }

  _updateGuide() {
    this._guide.context = { hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode), version: CARD_VERSION, units: this._units, pruning: (what) => this._pruning(what) };
  }

  // ---------- microgreens (moestuin-microgreens.js) ----------

  _render_microgreens() {
    return `<div id="microgreens-slot"></div>`;
  }

  _mountMicrogreens() {
    const slot = this.shadowRoot.querySelector("#microgreens-slot");
    if (!slot) return;
    if (!this._microgreens) {
      this._microgreens = document.createElement("moestuin-microgreens");
      if (!customElements.get("moestuin-microgreens")) {
        import(new URL(`./moestuin-microgreens.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the microgreens", err)
        );
      }
    }
    slot.replaceWith(this._microgreens);
    this._updateMicrogreens();
  }

  _updateMicrogreens() {
    this._microgreens.context = {
      hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode), version: CARD_VERSION, state: this._state("microgreens"), units: this._units,
    };
  }

  // ---------- drawing of the garden (moestuin-garden-view.js) ----------

  // The drawing lives outside the redraw, so the zoom, the month and the angle are kept.
  _mountGardenView() {
    const slot = this.shadowRoot.querySelector("[data-garden-view]");
    if (!slot) return;
    if (!this._gardenView) {
      this._gardenLoading ||= Promise.all(
        ["view", "looks", "tips"].map((part) => import(new URL(`./moestuin-garden-${part}.js?v=${CARD_VERSION}`, import.meta.url).href))
      ).then(([, { LOOKS }, tips]) => {
        this._gardenTips = tips;
        const view = (this._gardenView = document.createElement("moestuin-garden-view"));
        view.looks = LOOKS;
        const save = async (service, data) => {
          try {
            await this._hass.callService("moestuin", service, data);
          } catch (err) {
            console.error("Harvestino: could not save the drawing", err);
            this._mountGardenView(); // show what is really stored
          }
        };
        view.addEventListener("garden-bed", (ev) => {
          this._bedSel = ev.detail.id;
          this._bedAdd = "";
          this._render();
        });
        view.addEventListener("garden-move", (ev) => save("save_bed", { bed_id: ev.detail.id, x: ev.detail.x, y: ev.detail.y }));
        view.addEventListener("garden-shape", async (ev) => {
          const { id, bed, plants } = ev.detail;
          await save("save_bed", { bed_id: id, ...bed });
          if (plants.length) await save("arrange_bed", { bed: id, plants });
        });
        view.addEventListener("garden-area", (ev) => save("arrange_bed", { bed: ev.detail.bed, plants: ev.detail.plants }));
        view.addEventListener("garden-surface", (ev) => save("set_surface", ev.detail));
        view.addEventListener("garden-screen", (ev) => this._fullScreen(ev.detail.full));
        this._lastKey = null;
        this._render(); // now with the season tips
      }, (err) => {
        this._gardenLoading = null;
        console.error("Harvestino: drawing not loaded", err);
      });
      return;
    }
    const { plants, beds, size, surface, areas } = this._plan();
    const names = (ids) => (ids || []).map((id) => this._cropById(id)?.name).filter(Boolean);
    this._gardenView.data = {
      language: this._lang,
      dark: Boolean(this._hass.themes?.darkMode),
      today: this._isoToday(),
      full: this.hasAttribute("full"),
      look: this._looking,
      south: Boolean(this._state("crop_database")?.attributes.climate?.endsWith("_south")),
      bed: this._bedSel,
      size,
      surface,
      areas,
      beds: beds.map((b) => ({
        ...b,
        location: PLACES.includes(b.location) ? b.location : "open",
        dry: Boolean(b.water?.needs),
        warn: plants.some((p) => p.bed_id === b.id && !p.harvested && (p.rotation_warning || []).length),
      })),
      plants: plants.filter((p) => p.bed_id && !p.harvested).map((p) => {
        const crop = this._cropById(p.crop_id);
        return {
          id: p.uid, name: p.name, crop_id: p.crop_id, icon: p.icon, bed_id: p.bed_id, area: p.area, spots: p.spots, count: p.count, months: p.months, state: p.harvest_state,
          spacing: p.spacing_cm, row: p.row_spacing_cm, days: p.days_to_harvest,
          start: this._groundDay(p), friends: crop?.friends, enemies: crop?.enemies,
          good: names(crop?.friends), bad: names(crop?.enemies),
          tip: this._seasonTip(p, beds.find((b) => b.id === p.bed_id)?.location || "open"),
        };
      }),
    };
    if (this._gardenView.parentNode !== slot) slot.replaceChildren(this._gardenView);
  }

  // The planner over the whole screen. Where the browser has no full screen (iPhone), it covers the page.
  async _fullScreen(on) {
    if (on === this.hasAttribute("full")) return;
    this.toggleAttribute("full", on);
    if (on) {
      this._onScreen ||= () => document.fullscreenElement || this._fullScreen(false);
      this._onEscape ||= (ev) => ev.key === "Escape" && !ev.defaultPrevented && this._fullScreen(false);
      document.addEventListener("keydown", this._onEscape);
      try {
        await this.requestFullscreen();
        document.addEventListener("fullscreenchange", this._onScreen);
      } catch {
        this.popover = "manual"; // the top layer: above the menu and the toolbar
        this.showPopover?.();
      }
    } else {
      document.removeEventListener("fullscreenchange", this._onScreen);
      document.removeEventListener("keydown", this._onEscape);
      this.removeAttribute("popover");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
    this._mountGardenView();
  }

  disconnectedCallback() {
    this._advice?.remove();
    this._fullScreen(false);
  }

  // ---------- sowing advice and planting guide (moestuin-garden-advice.js) ----------

  _adviceButtons() {
    const t = ADVICE_TEXT[this._lang];
    return `<div class="advice-buttons">${[["advice", "sprout-outline"], ["next", "autorenew"], ["guide", "text-box-outline"]].map(([tab, icon]) =>
      `<button class="pill" data-advice="${tab}"><ha-icon icon="mdi:${icon}"></ha-icon>${esc(t[tab])}</button>`).join("")}</div>`;
  }

  _wireAdvice() {
    this.shadowRoot.querySelectorAll("[data-advice]").forEach((btn) => btn.addEventListener("click", () => this._openAdvice(btn.dataset.advice)));
    if (this._advice?.isConnected) this._updateAdvice();
  }

  // The window stands outside the card, so a change in the garden does not close it.
  async _openAdvice(tab) {
    try {
      await import(new URL(`./moestuin-garden-advice.js?v=${CARD_VERSION}`, import.meta.url).href);
    } catch (err) {
      console.error("Harvestino: could not load the sowing advice", err);
      return;
    }
    if (!this._advice) {
      this._advice = document.createElement("moestuin-garden-advice");
      this._advice.style.fontFamily = "var(--paper-font-body1_-_font-family, inherit)";
      this._advice.addEventListener("advice-closed", () => this._advice.remove());
    }
    this._updateAdvice();
    document.body.append(this._advice);
    lookOnly(this._advice, this._looking);
    this._advice.open(tab);
  }

  _updateAdvice() {
    const language = this._lang;
    const climate = this._state("crop_database")?.attributes.climate;
    this._advice.context = {
      hass: this._hass, language, dark: Boolean(this._hass.themes?.darkMode), region: this._t.climate[climate], fahrenheit: this._units.fahrenheit,
      persons: this._state("year_plan")?.attributes.persons,
      icon: (crop) => this._iconUrl(crop),
      load: () => this._hass.connection.sendMessagePromise({ type: "moestuin/planting", language }),
      apply: async ({ crops, arrange }) => {
        await this._hass.callService("moestuin", "place_crops", { crops: crops.map((c) => ({ crop: c.crop_id, bed: c.bed_id, area: c.area, ...(c.count ? { count: c.count } : {}) })) });
        // Plants without a spot stay where the advice counted on them.
        for (const { bed, plants } of arrange) await this._hass.callService("moestuin", "arrange_bed", { bed, plants });
      },
      ...(this._config.tabs.includes("plan") && this._tab !== "plan" ? { planner: () => { this._tab = "plan"; this._render(); } } : {}),
    };
  }

  // ---------- activity calendar (moestuin-activities.js) ----------

  _render_activities() {
    return `<div id="tasks-slot"></div><div id="activities-slot"></div>`;
  }

  _mountActivities() {
    const slot = this.shadowRoot.querySelector("#activities-slot");
    if (!slot) return;
    if (!this._activities) {
      this._activities = document.createElement("moestuin-activities");
      if (!customElements.get("moestuin-activities")) {
        import(new URL(`./moestuin-activities.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the activity calendar", err)
        );
      }
    }
    slot.replaceWith(this._activities);
    this._updateActivities();
  }

  _updateActivities() {
    this._activities.context = {
      hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode), version: CARD_VERSION,
      // The calendar changes with the garden, the year plan, the climate and dry beds.
      states: ["garden", "year_plan", "crop_database", "water_warning"].map((key) => this._state(key)),
      icon: (item) => this._icon(item), today: this._isoToday(),
      pruning: (what) => this._pruning(what),
    };
  }

  // ---------- own tasks, on the Today page and with the activities (moestuin-tasks.js) ----------

  _mountTasks() {
    const slot = this.shadowRoot.querySelector("#tasks-slot");
    if (!slot) return;
    if (!this._tasks) {
      this._tasks = document.createElement("moestuin-tasks");
      if (!customElements.get("moestuin-tasks")) {
        import(new URL(`./moestuin-tasks.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the tasks", err)
        );
      }
    }
    slot.replaceWith(this._tasks);
    this._updateTasks();
  }

  _updateTasks() {
    this._tasks.context = {
      hass: this._hass, language: this._lang, locale: this._locale, dark: Boolean(this._hass.themes?.darkMode),
      state: this._state("garden"), today: this._isoToday(), compact: this._tab === "today",
      icon: (item) => this._icon(item),
    };
  }

  // ---------- tour of a screen (moestuin-tour.js, texts in moestuin-tours.js) ----------

  _tourButton() {
    const name = TOUR_NAMES[this._lang] || TOUR_NAMES.en;
    // Next to other cards the icon is enough.
    return `<button class="tour" data-tour title="${esc(name)}" aria-label="${esc(name)}"><ha-icon icon="mdi:help-circle-outline"></ha-icon>${this._config.tour === "icon" ? "" : esc(name)}</button>`;
  }

  _wireTour() {
    this.shadowRoot.querySelector("[data-tour]")?.addEventListener("click", () => this._startTour());
  }

  async _startTour() {
    const load = (part) => import(new URL(`./moestuin-${part}.js?v=${CARD_VERSION}`, import.meta.url).href);
    try {
      const [{ startTour }, { tourSteps }] = await Promise.all([load("tour"), load("tours")]);
      await startTour({ steps: tourSteps(this._tab, this._lang, this.shadowRoot), language: this._lang, dark: Boolean(this._hass.themes?.darkMode) });
      // The screen can have been drawn again meanwhile, with a new button.
      this.shadowRoot.querySelector("[data-tour]")?.focus({ preventScroll: true });
    } catch (err) {
      console.error("Harvestino: could not start the tour", err);
    }
  }

  // ---------- pruning pictures (moestuin-pruning.js) ----------

  // The element for { crops, job }. It is kept, so a redraw never loses a picture that is being added.
  _pruning({ crops, job }) {
    const key = `${job || ""}|${crops.join()}`;
    this._prunings ??= new Map();
    if (!this._prunings.has(key)) {
      this._prunings.set(key, document.createElement("moestuin-pruning"));
      import(new URL(`./moestuin-pruning.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
        console.error("Harvestino: could not load the pruning pictures", err)
      );
    }
    const element = this._prunings.get(key);
    lookOnly(element, this._looking); // it lives inside other parts of the card
    element.context = {
      hass: this._hass, language: this._lang, locale: this._locale, dark: Boolean(this._hass.themes?.darkMode), version: CARD_VERSION,
      crops, job, upload: (file) => this._uploadPhoto(file),
    };
    return element;
  }

  // ---------- example gardens (moestuin-examples.js) ----------

  _render_examples() {
    return `<div id="examples-slot"></div>`;
  }

  _mountExamples() {
    const slot = this.shadowRoot.querySelector("#examples-slot");
    if (!slot) return;
    if (!this._examples) {
      this._examples = document.createElement("moestuin-examples");
      this._examples.addEventListener("moestuin-examples-finished", () => {
        if (!this._config.tabs.includes("plan")) return; // the sidebar app opens the garden itself
        this._tab = "plan";
        this._render();
      });
      if (!customElements.get("moestuin-examples")) {
        import(new URL(`./moestuin-examples.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the example gardens", err)
        );
      }
    }
    slot.replaceWith(this._examples);
    this._updateExamples();
  }

  _updateExamples() {
    this._examples.context = {
      hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode),
      hasBeds: this._plan().beds.length > 0,
    };
  }

  // ---------- weather history (moestuin-history.js) ----------

  _render_weather() {
    return `<div id="history-slot"></div>`;
  }

  _mountHistory() {
    const slot = this.shadowRoot.querySelector("#history-slot");
    if (!slot) return;
    if (!this._history) {
      this._history = document.createElement("moestuin-history");
      if (!customElements.get("moestuin-history")) {
        import(new URL(`./moestuin-history.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the weather history", err)
        );
      }
    }
    slot.replaceWith(this._history);
    this._updateHistory();
  }

  _updateHistory() {
    this._history.context = { hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode), units: this._units };
  }

  // ---------- preferences (moestuin-preferences.js) ----------

  _render_preferences() {
    return `<div id="preferences-slot"></div>`;
  }

  _mountPreferences() {
    const slot = this.shadowRoot.querySelector("#preferences-slot");
    if (!slot) return;
    if (!this._settings) {
      this._settings = document.createElement("moestuin-preferences");
      if (!customElements.get("moestuin-preferences")) {
        import(new URL(`./moestuin-preferences.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the preferences", err)
        );
      }
    }
    slot.replaceWith(this._settings);
    this._updatePreferences();
  }

  _updatePreferences() {
    this._settings.context = { hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode) };
  }

  // ---------- questions how the plants are doing (moestuin-checkups.js) ----------

  _mountCheckups() {
    const slot = this.shadowRoot.querySelector("#checkups-slot");
    if (!slot) return;
    if (!this._checkups) {
      this._checkups = document.createElement("moestuin-checkups");
      if (!customElements.get("moestuin-checkups")) {
        import(new URL(`./moestuin-checkups.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the check-ups", err)
        );
      }
    }
    slot.replaceWith(this._checkups);
    this._updateCheckups();
  }

  _updateCheckups() {
    this._checkups.context = {
      hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode),
      // New questions come with a change in the garden, or with a new day.
      state: this._state("garden"), day: this._isoToday(),
      icon: (item) => this._icon(item),
      upload: (file) => this._uploadPhoto(file),
    };
  }

  // ---------- notebook (moestuin-notebook.js) ----------

  _render_notebook() {
    return `<div id="notebook-slot"></div>`;
  }

  _mountNotebook() {
    const slot = this.shadowRoot.querySelector("#notebook-slot");
    if (!slot) return;
    if (!this._notebook) {
      this._notebook = document.createElement("moestuin-notebook");
      if (!customElements.get("moestuin-notebook")) {
        import(new URL(`./moestuin-notebook.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the notebook", err)
        );
      }
    }
    slot.replaceWith(this._notebook);
    this._updateNotebook();
  }

  _updateNotebook() {
    this._notebook.context = {
      hass: this._hass, language: this._lang, locale: this._locale, dark: Boolean(this._hass.themes?.darkMode),
      state: this._state("garden"), today: this._isoToday(), actions: this._t.log,
      icon: (item) => this._icon(item),
      upload: (file) => this._uploadPhoto(file),
    };
  }

  // Write about a plant. On a wide screen the sidebar app does that on its own page.
  _openNote(plant) {
    const event = new CustomEvent("moestuin-note-open", { detail: { plant }, bubbles: true, composed: true, cancelable: true });
    if (this.dispatchEvent(event)) this.writeNote({ plant });
  }

  writeNote({ plant }) {
    this._tab = "notebook";
    this._render();
    this._notebook.about = plant;
  }

  // ---------- soil (moestuin-soil.js) ----------

  _loadSoil() {
    if (this._soilLoading || customElements.get("moestuin-soil")) return;
    this._soilLoading = true;
    import(new URL(`./moestuin-soil.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
      console.error("Harvestino: could not load the kinds of soil", err)
    );
  }

  // On which soils a plant grows, with help for the soil it stands in.
  _soilFit(p) {
    if (!Object.keys(p.soils || {}).length) return "";
    this._loadSoil();
    const soils = Object.fromEntries(Object.entries(p.soils).map(([soil, fit]) => [soil, { fit, help: soil === p.ground ? p.ground_help : null }]));
    return `<moestuin-soil-fit language="${this._lang}" own="${esc(p.ground || "")}" soils="${esc(JSON.stringify(soils))}" acidity="${esc(JSON.stringify(p.acidity || null))}"></moestuin-soil-fit>`;
  }

  _mountSoil() {
    const slot = this.shadowRoot.querySelector("#soil-slot");
    if (!slot) return;
    this._loadSoil();
    this._soil ??= document.createElement("moestuin-soil");
    slot.replaceWith(this._soil);
    const garden = this._state("garden")?.attributes || {};
    this._soil.context = {
      hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode),
      soil: garden.soil || null, plants: garden.plants || [], icon: (item) => this._icon(item),
    };
  }

  // The soil in a bed: its own or that of the garden. A pot has potting soil, and so has a raised bed unless told otherwise.
  _bedGround(bed) {
    return bed.location === "pot" ? "potting" : bed.soil || (bed.location === "raised" ? "potting" : this._state("garden")?.attributes.soil || null);
  }

  // ---------- pests and diseases per month (moestuin-pests.js) ----------

  _mountPests() {
    const slot = this.shadowRoot.querySelector("#pests-slot");
    if (!slot) return;
    if (!this._pests) {
      this._pests = document.createElement("moestuin-pests");
      if (!customElements.get("moestuin-pests")) {
        import(new URL(`./moestuin-pests.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the pests and diseases", err)
        );
      }
    }
    slot.replaceWith(this._pests);
    this._updatePests();
  }

  _updatePests() {
    this._pests.context = {
      hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode),
      states: ["garden", "year_plan", "crop_database", "pests"].map((key) => this._state(key)),
      icon: (item) => this._icon(item),
    };
  }

  // ---------- sowing indoors (moestuin-garden-raising.js) ----------

  _render_raising() {
    return `<div id="raising-slot"></div>`;
  }

  _mountRaising() {
    const slot = this.shadowRoot.querySelector("#raising-slot");
    if (!slot) return;
    if (!this._raising) {
      this._raising = document.createElement("moestuin-garden-raising");
      if (!customElements.get("moestuin-garden-raising")) {
        import(new URL(`./moestuin-garden-raising.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load sowing indoors", err)
        );
      }
    }
    slot.replaceWith(this._raising);
    // Until the file is there the element knows no context yet.
    customElements.whenDefined("moestuin-garden-raising").then(() => this._updateRaising());
  }

  _updateRaising() {
    const language = this._lang;
    const call = (name, data) => this._hass.callService("moestuin", name, data, undefined, false);
    this._raising.context = {
      language, dark: Boolean(this._hass.themes?.darkMode), fahrenheit: this._units.fahrenheit, look: this._looking,
      version: ["garden", "crop_database"].map((key) => this._state(key)?.last_updated).join(),
      icon: (crop) => this._iconUrl(crop),
      openPlant: (id) => this._openPlant(id),
      load: () => this._hass.connection.sendMessagePromise({ type: "moestuin/raising", language }),
      saveTray: async ({ id, ...tray }) => (await this._hass.callService("moestuin", "save_sow_tray", { ...(id ? { tray: id } : {}), ...tray }, undefined, false, true)).response.id,
      deleteTray: (id) => call("delete_sow_tray", { tray: id }),
      sow: ({ tray, crop_id, variety, plant, cells, date }) => call("sow_in_tray", { tray, cells, date, ...(plant ? { plant } : { crop: variety ?? crop_id }) }),
      check: (data) => call("check_seedlings", data),
      prick: (plant) => call("log_action", { plant, action: "prick_out" }),
      move: (data) => call("plant_from_tray", data),
      remove: (plant) => this._todo("remove_item", { item: plant }),
    };
  }

  // ---------- supporting plants (moestuin-support.js) ----------

  _render_support() {
    return `<div id="support-slot"></div>`;
  }

  _mountSupport() {
    const slot = this.shadowRoot.querySelector("#support-slot");
    if (!slot) return;
    if (!this._support) {
      this._support = document.createElement("moestuin-support");
      if (!customElements.get("moestuin-support")) {
        import(new URL(`./moestuin-support.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the supporting plants", err)
        );
      }
    }
    slot.replaceWith(this._support);
    this._updateSupport();
  }

  _updateSupport() {
    this._support.context = {
      hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode),
      states: ["garden", "year_plan", "crop_database"].map((key) => this._state(key)),
      icon: (item) => this._icon(item),
      open: (id) => this._openPlant(id),
    };
  }

  // ---------- frequently asked questions (moestuin-faq.js) ----------

  _render_faq() {
    return `<div id="faq-slot"></div>`;
  }

  _mountFaq() {
    const slot = this.shadowRoot.querySelector("#faq-slot");
    if (!slot) return;
    if (!this._faq) {
      this._faq = document.createElement("moestuin-faq");
      if (!customElements.get("moestuin-faq")) {
        import(new URL(`./moestuin-faq.js?v=${CARD_VERSION}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the questions", err)
        );
      }
    }
    slot.replaceWith(this._faq);
    this._updateFaq();
  }

  // The contact form below the questions, ready for a problem.
  reportProblem() {
    customElements.whenDefined("moestuin-faq").then(() => this._faq?.report());
  }

  _updateFaq() {
    this._faq.context = { hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode) };
  }

  // ---------- year plan (moestuin-yearplan.js) ----------

  _render_yearplan() {
    return `<div data-year-plan="plan"></div>`;
  }

  // The year plan elements live outside the redraw, so what the user is choosing is kept.
  _mountYearPlan() {
    const slots = this.shadowRoot.querySelectorAll("[data-year-plan]");
    if (!slots.length) return;
    if (!customElements.get("moestuin-year-plan")) {
      import(new URL(`./moestuin-yearplan.js?v=${CARD_VERSION}`, import.meta.url).href).then(() => this._mountYearPlan());
      return;
    }
    this._yearPlans = this._yearPlans || {};
    const garden = this._state("garden")?.attributes || {};
    slots.forEach((slot) => {
      const mode = slot.dataset.yearPlan;
      const el = (this._yearPlans[mode] = this._yearPlans[mode] || document.createElement("moestuin-year-plan"));
      el.data = {
        hass: this._hass,
        mode,
        lang: this._lang,
        dark: Boolean(this._hass.themes?.darkMode),
        state: this._state("year_plan"),
        crops: this._state("crop_database")?.attributes.crops || [],
        beds: garden.beds || [],
        plants: garden.plants || [],
        icon: (item) => this._icon(item),
      };
      slot.replaceChildren(el);
      lookOnly(el, this._looking); // the first time, it comes after the redraw
    });
  }

  // ---------- actions ----------

  async _addPlant() {
    const input = this.shadowRoot.querySelector("#plant-input");
    const name = input?.value.trim();
    if (!name || this._busy) return;
    this._busy = true;
    this._render();
    let left = "";
    try {
      const start = await this._startWindow();
      if (!(await start.addWithStart({ ...this._startContext(), crop: name }))) left = name;
    } catch (err) {
      // Home Assistant itself shows what went wrong; keep the name, so it need not be typed again.
      console.error("Harvestino: could not add plant", err);
      left = name;
    } finally {
      this._busy = false;
      this._lastKey = null;
      this._render();
      const field = this.shadowRoot.querySelector("#plant-input");
      if (field) field.value = left;
    }
  }

  // The window that asks when a plant is sown or planted (moestuin-start.js).
  _startWindow() {
    return import(new URL(`./moestuin-start.js?v=${CARD_VERSION}`, import.meta.url).href);
  }

  _startContext() {
    return { hass: this._hass, language: this._lang, dark: Boolean(this._hass.themes?.darkMode) };
  }

  async _changeStart(uids) {
    const plants = (this._state("garden")?.attributes.plants || []).filter((p) => uids.split(" ").includes(p.uid)), [plant] = plants;
    if (!plant) return;
    try {
      await (await this._startWindow()).changeStart({ ...this._startContext(), plant, plants });
    } catch (err) {
      console.error("Harvestino: could not change the date", err);
    }
  }

  // A short message at the bottom of the screen, shown by Home Assistant.
  _toast(message) {
    this.dispatchEvent(new CustomEvent("hass-notification", { detail: { message }, bubbles: true, composed: true }));
  }

  _todo(service, data) {
    const entity = this._ids.my_garden;
    if (!entity) return;
    return this._hass.callService("todo", service, data, { entity_id: entity });
  }

  _moreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }
}

const STYLES = `
  :host {
    --mt-bg: #fbf7ec;
    --mt-surface: #ffffff;
    --mt-text: #263022;
    --mt-muted: #626d59;
    --mt-green: #3a8345;
    --mt-green-dark: #2f6f38;
    --mt-leaf-soft: #e3f2d9;
    --mt-shadow: 0 2px 10px rgba(60, 70, 40, 0.08);
  }
  ha-card.dark {
    --mt-bg: #1f2219;
    --mt-surface: #2a2e23;
    --mt-text: #eef0e4;
    --mt-muted: #aab39b;
    --mt-green: #7cc36d;
    --mt-green-dark: #a5dc97;
    --mt-leaf-soft: #34432b;
    --mt-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
  }
  ha-card {
    background: var(--mt-bg); color: var(--mt-text); border-radius: 20px; overflow: hidden;
    font-family: var(--paper-font-body1_-_font-family, inherit); border: none;
  }
  ha-icon { --mdc-icon-size: 18px; }
  .muted { color: var(--mt-muted); }
  .looking { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; padding: 8px 12px; border-radius: 12px; background: var(--mt-leaf-soft); color: var(--mt-green-dark); font-weight: 600; }
  .plan-line { margin-top: 4px; line-height: 1.4; }
  .plan-line b { color: var(--mt-text); }
  .small { font-size: 0.8rem; }

  /* Header */
  .hero {
    display: flex; align-items: center; gap: 12px; padding: 20px 20px 18px;
    background: linear-gradient(120deg, #3f8f4a 0%, #6fb85a 60%, #a8d46f 100%); color: #fff;
  }
  .dark .hero { background: linear-gradient(120deg, #2c5f33 0%, #46803c 60%, #6b8f3e 100%); }
  .hero-text { flex: 1; min-width: 0; }
  .hero-month { text-transform: uppercase; letter-spacing: 0.12em; font-size: 0.75rem; opacity: 0.85; font-weight: 700; }
  .hero-greet { font-size: 1.45rem; font-weight: 800; margin: 2px 0 4px; }
  .hero-cheer { font-size: 0.95rem; opacity: 0.95; line-height: 1.35; }
  .hero-art { font-size: 3.2rem; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.15)); }
  .header.small { display: flex; align-items: center; gap: 10px; padding: 16px 16px 2px; font-size: 1.15rem; font-weight: 800; }
  .tour {
    margin-left: auto; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 44px; min-height: 44px; padding: 0 10px; flex: none;
    font: inherit; font-size: 0.9rem; font-weight: 700; color: var(--mt-green-dark); background: none; border: none; border-radius: 999px; cursor: pointer; --mdc-icon-size: 21px;
  }
  .tour:hover { background: var(--chip-bg, rgba(120,150,90,0.15)); }
  .tour:focus-visible { outline: 3px solid var(--mt-green); outline-offset: -2px; }
  .tour-row { display: flex; margin: -8px 0 0; }
  .badge {
    width: 34px; height: 34px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center;
    background: var(--mt-green); color: #fff;
  }

  /* Tabs */
  nav { display: flex; gap: 6px; padding: 12px 14px 0; overflow-x: auto; }
  .tab {
    display: inline-flex; align-items: center; gap: 6px; border: none; background: var(--mt-surface); color: var(--mt-muted);
    font: inherit; font-weight: 700; padding: 8px 14px; border-radius: 999px; cursor: pointer; white-space: nowrap;
    box-shadow: var(--mt-shadow);
  }
  .tab.active { background: var(--mt-green); color: #fff; }
  .body { padding: 14px 16px 18px; }

  /* Weather */
  .weather { border-radius: 18px; padding: 16px; color: #2b2a20; cursor: pointer; box-shadow: var(--mt-shadow); }
  .weather.night { color: #fff; }
  .w-main { display: flex; align-items: center; gap: 14px; }
  .w-icon { width: 76px; height: 76px; border-radius: 50%; background: rgba(255,255,255,0.6); display: flex; align-items: center; justify-content: center; flex: none; }
  .w-icon .big { --mdc-icon-size: 54px; }
  .w-label { font-weight: 700; opacity: 0.75; }
  .temp { font-size: 2.8rem; font-weight: 800; line-height: 1; }
  .w-sub { opacity: 0.85; margin-top: 2px; }
  .w-sub span { white-space: nowrap; }
  .baro { margin-left: auto; flex: none; width: 92px; display: flex; flex-direction: column; align-items: center; text-align: center; line-height: 1.25; }
  .baro > svg { width: 84px; overflow: hidden; }
  .b-face { fill: rgba(255,255,255,0.6); }
  .b-ticks { stroke: #2b2a20; stroke-width: 3; stroke-linecap: round; opacity: 0.45; }
  .b-hand { fill: #2b2a20; }
  .baro b { font-size: 0.95rem; white-space: nowrap; margin-top: 2px; }
  .baro small { font-weight: 400; font-size: 0.75rem; }
  .baro span { display: inline-flex; align-items: center; gap: 3px; font-size: 0.78rem; }
  .b-arrow { width: 14px; height: 14px; flex: none; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .forecast { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 14px; }
  .day {
    background: rgba(255,255,255,0.78); border-radius: 14px; text-align: center; padding: 8px 2px;
    display: flex; flex-direction: column; align-items: center; gap: 1px; color: #2b2a20;
  }
  .day.cold { box-shadow: inset 0 0 0 2px #7cbde3; }
  .day ha-icon { --mdc-icon-size: 28px; }
  .d-name { font-weight: 800; font-size: 0.78rem; text-transform: uppercase; }
  .d-high { font-weight: 800; }
  .d-low { font-size: 0.8rem; opacity: 0.75; }
  .rain { font-size: 0.72rem; color: #2f6fa8; min-height: 1em; }

  .alerts { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
  .alert { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 14px; font-size: 0.92rem; }
  .a-icon { font-size: 1.3rem; }
  .alert.ok { background: var(--mt-leaf-soft); color: var(--mt-green-dark); }
  .alert.cold { background: #dcecf8; color: #1f5a85; }
  .alert.pests { background: #f3e6d6; color: #6b3f14; font-family: inherit; text-align: left; width: 100%; box-sizing: border-box; border: none; }
  button.alert.pests { cursor: pointer; }
  .alert .go { margin-left: auto; font-size: 1.4rem; line-height: 1; }
  .alert.dry { background: #fdeccd; color: #8a5a10; }
  .dark .alert.ok { color: var(--mt-green); }
  .dark .alert.cold { background: #233746; color: #a9d4f0; }
  .dark .alert.dry { background: #45391f; color: #f4cd85; }

  .tip {
    display: flex; gap: 12px; margin-top: 12px; padding: 14px; border-radius: 16px;
    background: linear-gradient(135deg, #fff6d2 0%, #ffe9a8 100%); color: #4a3d10; box-shadow: var(--mt-shadow);
  }
  .dark .tip { background: linear-gradient(135deg, #4a4220 0%, #5a4b1a 100%); color: #f7e7b0; }
  .tip-icon { font-size: 1.6rem; }
  .label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 800; opacity: 0.75; margin-bottom: 2px; }

  /* This month */
  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
  .tile { --on: #1b1a12; background: var(--mt-surface); border-radius: 18px; padding: 12px; box-shadow: var(--mt-shadow); border-top: 5px solid var(--c); }
  .tile-head { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
  .circle { width: 36px; height: 36px; border-radius: 50%; background: var(--soft); color: var(--c); display: inline-flex; align-items: center; justify-content: center; }
  .circle ha-icon { --mdc-icon-size: 20px; }
  .tile-title { font-weight: 800; font-size: 1.02rem; }
  .tile-count { margin-left: auto; background: var(--c); color: var(--on); font-weight: 800; border-radius: 999px; padding: 2px 10px; font-size: 0.85rem; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip {
    display: inline-flex; align-items: center; gap: 4px; background: var(--soft); color: #2b2a20; border-radius: 999px;
    padding: 3px 10px 3px 6px; font-size: 0.86rem; text-decoration: none;
  }
  .dark .chip { background: rgba(255,255,255,0.08); color: var(--mt-text); }
  .ci { width: 20px; height: 20px; flex: none; display: inline-block; vertical-align: middle; }
  .chip .ci { width: 22px; height: 22px; margin: -2px 0; }
  .tile.harvest { --on: #fff; }
  .chip.mine { background: var(--c); color: var(--on); font-weight: 700; }
  .chip .star { color: inherit; }
  .plant-link { border: none; background: none; padding: 0; margin: 0; font: inherit; color: inherit; text-align: inherit; cursor: pointer; }
  .plant-link:hover { text-decoration: underline; }
  .plant-link:focus-visible { outline: 3px solid var(--mt-green); outline-offset: 2px; }
  .chip.plant-link { background: var(--soft); color: #2b2a20; padding: 3px 10px 3px 6px; font-size: 0.86rem; }
  .dark .chip.plant-link { background: rgba(255,255,255,0.08); color: var(--mt-text); }
  .chip.mine.plant-link { background: var(--c); color: var(--on); font-weight: 700; }
  .chip.plant-link:hover { filter: brightness(0.95); text-decoration: none; }

  /* My garden */
  .add {
    display: flex; align-items: center; gap: 8px; margin-bottom: 14px; padding: 6px 6px 6px 12px; border-radius: 16px;
    background: var(--mt-surface); box-shadow: var(--mt-shadow);
  }
  .add-emoji { font-size: 1.3rem; }
  .add input { flex: 1; min-width: 0; font: inherit; padding: 10px 4px; border: none; background: transparent; color: var(--mt-text); outline: none; }
  button.primary {
    font: inherit; font-weight: 800; border: none; border-radius: 12px; padding: 10px 18px;
    background: var(--mt-green); color: #fff; cursor: pointer;
  }
  .dark button.primary, .dark .tab.active { color: #15200f; }
  button:disabled { opacity: 0.6; cursor: default; }
  .plants { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; }
  .plant { display: flex; flex-direction: column; border-radius: 18px; background: var(--mt-surface); box-shadow: var(--mt-shadow); overflow: hidden; }
  .plant.done { opacity: 0.6; }
  .photo {
    position: relative; height: 110px; background: linear-gradient(135deg, #e3f2d9 0%, #c8e6b5 100%) center/cover no-repeat;
    display: flex; align-items: center; justify-content: center;
  }
  .big-icon { width: 84px; height: 84px; filter: drop-shadow(0 3px 4px rgba(60, 50, 20, 0.18)); }
  .photo-badge {
    position: absolute; left: 10px; bottom: 10px; width: 40px; height: 40px; border-radius: 50%; background: var(--mt-surface);
    box-shadow: var(--mt-shadow); display: flex; align-items: center; justify-content: center;
  }
  .photo-badge .ci { width: 30px; height: 30px; }
  .photo.more { cursor: pointer; }
  /* Without a photo of their own every plant gets its watercolour drawing on light paper. */
  .photo.painted {
    height: 150px; background: radial-gradient(ellipse 34% 46% at 50% 48%, rgba(214, 226, 188, 0.85), rgba(214, 226, 188, 0) 100%), #fbf6e9;
  }
  .photo.painted::after {
    content: ""; position: absolute; left: 50%; bottom: 13px; width: 120px; height: 8px; margin-left: -60px; border-radius: 50%;
    background: radial-gradient(closest-side, rgba(150, 128, 84, 0.32), rgba(150, 128, 84, 0));
  }
  .photo.painted .big-icon { width: 118px; height: 118px; filter: none; position: relative; z-index: 1; margin-bottom: 6px; }
  .photo-count { position: absolute; right: 10px; bottom: 10px; background: rgba(255,255,255,0.85); color: #3b3a2c; font-size: 0.75rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
  .photo-pill { background: #e2e9ee; color: #3f5566; }
  .ribbon { position: absolute; top: 10px; right: 10px; background: #b8456f; color: #fff; font-size: 0.75rem; font-weight: 800; padding: 3px 10px; border-radius: 999px; }
  .info { padding: 10px 12px 12px; display: flex; flex-direction: column; gap: 6px; }
  .name { font-weight: 800; font-size: 1.05rem; }
  .facts { display: flex; flex-wrap: wrap; gap: 6px; }
  .fact { font-size: 0.78rem; padding: 2px 8px; border-radius: 999px; }
  .fact.sun { background: #fdf0c8; color: #7a5a00; }
  .fact.water { background: #dcecf8; color: #1f5a85; }
  .fact.temp { background: #fde6d6; color: #8a4a1f; }
  .fact.germ { background: #e3f0d8; color: #3d6b22; }
  .fact.space { background: #efe9df; color: #6b5a3e; }
  .variety-type { margin-top: -2px; }
  details.tips { margin: 6px 0 2px; font-size: 0.82rem; }
  details.tips summary { cursor: pointer; color: var(--mt-green, #4f7a3a); font-weight: 600; }
  details.tips p { margin: 4px 0; line-height: 1.35; }
  .caution { font-size: 0.82rem; line-height: 1.35; background: #fdf0c8; color: #5c4400; border-radius: 10px; padding: 7px 10px; }
  details.tips.kitchen summary { color: #a0522d; }
  .dark details.tips.kitchen summary { color: #eab08c; }
  .progress .bar { height: 8px; border-radius: 999px; background: var(--mt-leaf-soft); overflow: hidden; }
  .progress .bar i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #a8d46f, #3f8f4a); }
  .p-text { font-size: 0.8rem; color: var(--mt-green-dark); font-weight: 700; margin-top: 3px; }
  .dark .p-text { color: var(--mt-green); }
  .in-beds { display: grid; gap: 4px; }
  .in-bed { display: flex; align-items: center; gap: 8px; font-size: 0.86rem; }
  .in-bed > span:first-child { flex: 1; min-width: 0; overflow-wrap: anywhere; font-weight: 700; }
  .in-bed label { display: flex; align-items: center; gap: 6px; color: var(--mt-muted); white-space: nowrap; }
  .in-bed input { width: 64px; font: inherit; padding: 5px 8px; border-radius: 10px; border: 1px solid var(--mt-line, rgba(120,130,100,0.35)); background: var(--mt-bg); color: var(--mt-text); }
  .in-bed .pill.ghost { margin: 0; padding: 4px; }
  .where { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 4px; }
  .where-hint { margin-bottom: 12px; }
  .dark .in-bed input, .dark .where select { color-scheme: dark; }
  .where select { flex: 1; min-width: 180px; font: inherit; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--mt-line, rgba(120,130,100,0.35)); background: var(--mt-bg); color: var(--mt-text); }
  .actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
  .pill {
    display: inline-flex; align-items: center; gap: 4px; font: inherit; font-size: 0.82rem; font-weight: 700; border: none;
    border-radius: 999px; padding: 5px 12px; cursor: pointer; text-decoration: none;
    background: var(--mt-leaf-soft); color: var(--mt-green-dark);
  }
  .pill ha-icon { --mdc-icon-size: 16px; }
  .pill.harvest { background: #f8dde7; color: #8a2f52; }
  .pill.ghost { background: transparent; color: var(--mt-muted); margin-left: auto; }
  .pill.ghost:hover { color: #c0503a; }
  .pill.bin { display: inline-flex; flex-direction: column; align-items: center; gap: 2px; font-size: 0.72rem; line-height: 1.2; }
  .empty { text-align: center; padding: 26px 10px; color: var(--mt-muted); }
  .empty-art { font-size: 3rem; margin-bottom: 6px; }

  /* Calendar */
  .legend { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
  .lg { display: inline-flex; align-items: center; gap: 6px; background: var(--soft); color: #2b2a20; padding: 4px 10px; border-radius: 999px; font-size: 0.82rem; font-weight: 700; }
  .dark .lg { background: rgba(255,255,255,0.08); color: var(--mt-text); }
  .lg i { width: 14px; height: 14px; border-radius: 4px; background: var(--c); display: inline-block; }
  .hint { margin-bottom: 8px; }
  .table-wrap { overflow-x: auto; background: var(--mt-surface); border-radius: 16px; box-shadow: var(--mt-shadow); padding: 6px 8px 8px; }
  table.cal { border-collapse: separate; border-spacing: 3px 4px; width: 100%; font-size: 0.85rem; }
  .cal thead th { font-weight: 800; color: var(--mt-muted); padding: 6px 2px 4px; text-transform: uppercase; font-size: 0.7rem; }
  .now-flag { background: var(--mt-green); color: #fff; padding: 2px 6px; border-radius: 8px; }
  .cal tbody th { text-align: left; white-space: nowrap; padding-right: 10px; font-weight: 700; }
  .cal tbody th .ci { width: 22px; height: 22px; margin-right: 6px; }
  .cal td { padding: 0; min-width: 28px; background: rgba(120, 130, 100, 0.08); border-radius: 7px; }
  .cal td.now { background: var(--mt-leaf-soft); box-shadow: inset 0 0 0 2px var(--mt-green); }
  .blocks { display: flex; flex-direction: column; gap: 2px; height: 28px; padding: 3px; box-sizing: border-box; }
  .blocks i { flex: 1; border-radius: 4px; display: block; }

  /* Companion planting */
  .tip-slot:empty { display: none; }
  .tip-slot { margin: -4px 0 14px; }
  .box .tip-slot { margin: 0 0 10px; }
  .companions { background: var(--mt-surface); border-radius: 16px; padding: 10px 12px; box-shadow: var(--mt-shadow); display: flex; flex-direction: column; gap: 8px; }
  .box .companions { box-shadow: none; background: var(--mt-bg); }
  .nb-line { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
  .nb-label { font-weight: 800; font-size: 0.85rem; margin-right: 4px; }
  .nb { font-size: 0.82rem; padding: 2px 9px; border-radius: 999px; }
  .nb .ci { width: 16px; height: 16px; margin-top: -2px; }
  .nb.friend { background: #dcf1d6; color: #2f6f38; }
  .nb.enemy { background: #f9d9d2; color: #a3381f; }
  .nb.here { font-weight: 800; box-shadow: inset 0 0 0 2px currentColor; }
  .dark .nb.friend { background: #2f4a2a; color: #b7e3a8; }
  .dark .nb.enemy { background: #4a2a24; color: #f3b5a6; }
  .nb-alert { font-size: 0.88rem; font-weight: 700; padding: 6px 10px; border-radius: 12px; }
  .nb-alert.bad { background: #f9d9d2; color: #a3381f; }
  .nb-alert.help { background: #fdf0c8; color: #5c4400; }
  .nb-alert.good { background: #dcf1d6; color: #2f6f38; }
  .foe { font-size: 0.78rem; font-weight: 700; color: #a3381f; background: #f9d9d2; padding: 3px 8px; border-radius: 10px; align-self: flex-start; }

  /* Garden plan */
  .plan-bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 10px; }
  .advice-buttons { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; }
  .advice-buttons .pill { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; }
  .plan-bar .primary { display: inline-flex; align-items: center; gap: 4px; }
  .plan-size { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-left: auto; font-weight: 700; color: var(--mt-muted); }
  .plan-size input, .bed-form input {
    font: inherit; width: 64px; padding: 6px 8px; border-radius: 10px; border: 1px solid rgba(120,130,100,0.3);
    background: var(--mt-bg); color: var(--mt-text);
  }
  .place-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .place-row .pill, .plan-bar .pill { display: inline-flex; align-items: center; gap: 5px; }
  .place-btn.on { background: var(--mt-green-dark); color: #fff; }
  .dark .place-btn.on, .dark .now-flag { color: #15200f; }
  .nb-alert.place { background: #d9ebe6; color: #245e51; }
  .nb-alert.place ha-icon { --mdc-icon-size: 18px; }
  .glass-box { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
  .glass summary { cursor: pointer; font-weight: 700; font-size: 0.85rem; margin-bottom: 6px; }
  .glass summary ha-icon { --mdc-icon-size: 18px; margin-right: 5px; }
  .bed-detail { display: flex; flex-direction: column; gap: 10px; }
  .bed-form { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
  .bed-form label { display: flex; flex-direction: column; gap: 3px; font-size: 0.78rem; font-weight: 700; color: var(--mt-muted); }
  .bed-form #bed-name { width: 150px; }
  .bed-form #bed-delete { margin-left: auto; }
  .small-title { font-size: 0.95rem; margin: 4px 0 0; }
  .nb-alert.season { background: #fdeccd; color: #6d4506; }
  .dark .nb-alert.season { background: #45391f; color: #f4cd85; }
  .season { font-size: 0.8rem; color: var(--mt-muted); }
  .season.now { font-weight: 700; color: #8a5a10; }
  .dark .season.now { color: #f4cd85; }

  /* The planner on the full screen: the drawing next to the open bed, or above it on a phone */
  :host([full]) { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: var(--mt-bg); }
  :host([full]) ha-card { display: block; height: 100%; border-radius: 0; }
  :host([full]) .header, :host([full]) .hero, :host([full]) nav { display: none; }
  :host([full]) .body { height: 100%; box-sizing: border-box; padding: 12px; }
  :host([full]) .planner { display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); height: 100%; }
  :host([full]) .planner.with-bed { grid-template-columns: minmax(0, 1fr) minmax(340px, 28%); }
  :host([full]) .planner > .box { display: flex; flex-direction: column; min-height: 0; box-sizing: border-box; }
  :host([full]) .planner > .bed-detail { overflow-y: auto; }
  :host([full]) moestuin-soil { display: none; }
  :host([full]) .bed-detail > * { flex: none; }
  :host([full]) [data-garden-view] { flex: 1; min-height: 0; }
  @media (max-width: 800px) {
    :host([full]) .body { padding: 0; }
    :host([full]) .planner, :host([full]) .planner.with-bed { display: block; overflow-y: auto; }
    :host([full]) .planner > .box:first-child { height: 100%; border-radius: 0; }
    :host([full]) .planner.with-bed > .box:first-child { height: 82%; }
    :host([full]) .planner.with-bed .plan-bar { display: none; }
    :host([full]) .planner > .bed-detail { overflow: visible; }
  }
  .bed-row { display: flex; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 12px; background: var(--mt-bg); }
  .bed-row.done { opacity: 0.55; }
  .bed-row .ci { width: 26px; height: 26px; }
  .add.flat { box-shadow: none; background: var(--mt-bg); margin: 0; }
  .chip.as-btn { border: none; font: inherit; font-size: 0.86rem; cursor: pointer; background: var(--mt-leaf-soft); color: var(--mt-green-dark); }

  /* Harvest, photos, suggestions */
  .belongs { display: grid; gap: 4px; margin-top: 8px; font-size: 0.85rem; font-weight: 700; }
  .belongs select { font: inherit; font-weight: 400; min-height: 40px; width: 100%; padding: 6px 10px; border-radius: 12px; border: 1px solid rgba(120,130,100,0.3); background: var(--mt-bg); color: var(--mt-text); }
  .log-form.extra { align-items: flex-end; }
  .log-form .amount { display: flex; flex-direction: column; gap: 3px; font-size: 0.78rem; font-weight: 700; color: var(--mt-muted); }
  .log-form .amount span { display: flex; gap: 6px; }
  #log-amount { width: 80px; }
  #log-unit { font: inherit; padding: 8px; border-radius: 12px; border: 1px solid rgba(120,130,100,0.3); background: var(--mt-bg); color: var(--mt-text); }
  .photo-btn { cursor: pointer; font-weight: 700; padding: 9px 14px; border-radius: 12px; background: var(--mt-bg); border: 1px dashed rgba(120,130,100,0.5); }
  .photo-btn.has { background: var(--mt-leaf-soft); color: var(--mt-green-dark); border-style: solid; }
  .d-thumb { width: 44px; height: 44px; object-fit: cover; border-radius: 10px; }
  .best { margin-top: 12px; }
  .best-title { font-weight: 800; margin-bottom: 6px; }
  .best-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
  .best-item { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 16px; background: var(--mt-bg); }
  .best-item ha-icon { --mdc-icon-size: 22px; color: var(--mt-green); margin-top: 2px; }
  .best-item.fertilize ha-icon { color: #b7791f; }
  .best-item.water ha-icon { color: #2b7bb9; }
  .best-item.none { opacity: .65; }
  .best-task { font-size: .85em; font-weight: 700; }
  .best-day { font-weight: 800; font-size: 1.1em; text-transform: capitalize; }
  .rv-list { display: flex; flex-direction: column; gap: 8px; }
  .rv-row { padding: 10px 12px; border-radius: 16px; background: var(--mt-bg); display: flex; flex-direction: column; gap: 6px; }
  .rv-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .rv-stars { margin-left: auto; display: flex; }
  .star-btn { border: none; background: none; font-size: 1.35em; line-height: 1; padding: 0 1px; color: #d8d2c2; cursor: pointer; }
  .star-btn.on { color: #f2b01e; }
  .rv-verdicts { display: flex; gap: 6px; flex-wrap: wrap; }
  .v-btn { background: var(--card-background-color, #fff); color: var(--secondary-text-color, #6b6b5f); box-shadow: inset 0 0 0 1px var(--mt-line, #e3dccb); }
  .v-btn.on { box-shadow: none; color: #fff; }
  .v-btn.on.repeat { background: var(--mt-green); }
  .v-btn.on.maybe { background: #d69a1e; }
  .v-btn.on.avoid { background: #c4563f; }
  .rv-note { border: 1px solid var(--mt-line, #e3dccb); border-radius: 12px; padding: 7px 10px; font: inherit; background: var(--card-background-color, #fff); color: inherit; }
  .rv-sum { margin-top: 10px; }
  .vmark { font-size: .85em; }
  .suggest { display: flex; flex-direction: column; gap: 6px; }

  /* Water */
  .water-row { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 14px; background: #e8f2fb; color: #1f4f78; flex-wrap: wrap; }
  .water-row.needs { background: #d4e8fa; box-shadow: inset 0 0 0 2px #3d8bd4; }
  .dark .water-row { background: #1f3346; color: #b9dcf7; }
  .w-drop { font-size: 1.4rem; }
  .pill.water { background: #3d8bd4; color: #fff; }
  .bed-form #bed-moisture, .bed-form #bed-valve { width: 170px; }

  /* Plant health */
  .h-result { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; padding: 12px; border-radius: 14px; background: var(--mt-bg); }
  .h-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 1.05rem; }
  .h-emoji { font-size: 1.4rem; }
  ul.remedies { margin: 4px 0 0; padding-left: 0; list-style: none; display: flex; flex-direction: column; gap: 4px; }
  ul.remedies li::before { content: "✓ "; color: var(--mt-green); font-weight: 800; }
  #h-plant { flex: 1; min-width: 140px; }

  /* Planting diary */
  .agenda { display: flex; flex-direction: column; gap: 14px; }
  .box { background: var(--mt-surface); border-radius: 18px; padding: 14px; box-shadow: var(--mt-shadow); }
  .box-title { font-weight: 800; font-size: 1.05rem; margin-bottom: 10px; }
  .year-head { display: flex; align-items: center; gap: 8px; }
  .nav-btn { border: none; background: var(--mt-leaf-soft); color: var(--mt-green-dark); font: inherit; font-weight: 800; width: 30px; height: 30px; border-radius: 50%; cursor: pointer; }
  .log-form { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
  .log-form input {
    font: inherit; padding: 9px 12px; border-radius: 12px; border: 1px solid rgba(120,130,100,0.3);
    background: var(--mt-bg); color: var(--mt-text);
  }
  #log-plant { flex: 1; min-width: 160px; }
  .log-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
  .log-btn {
    display: inline-flex; align-items: center; gap: 6px; font: inherit; font-weight: 700; font-size: 0.88rem; cursor: pointer;
    border: 2px solid var(--c); background: var(--soft); color: #2b2a20; border-radius: 999px; padding: 6px 12px;
  }
  .log-btn ha-icon { color: var(--c); --mdc-icon-size: 18px; }
  .log-btn:hover { filter: brightness(0.95); }
  .log-btn:hover ha-icon { color: #fff; }
  .log-msg { margin-top: 10px; font-weight: 700; color: var(--mt-green-dark); }
  .dark .log-msg { color: var(--mt-green); }
  .lg i.round { border-radius: 50%; }
  .lg i.ring { background: transparent; box-shadow: inset 0 0 0 2px var(--c); }
  .table-wrap.flat { box-shadow: none; padding: 0; }
  table.year td { height: 26px; }
  table.year tr.done th { opacity: 0.55; }
  .dots { position: relative; height: 26px; margin: 0 6px; }
  .dot {
    position: absolute; top: 50%; width: 12px; height: 12px; margin: -6px 0 0 -2px; border-radius: 50%;
    background: var(--c); box-shadow: 0 0 0 2px var(--mt-surface);
  }
  .dot.planned { background: var(--mt-surface); box-shadow: inset 0 0 0 2px var(--c); width: 10px; height: 10px; margin-top: -5px; }
  .feed-list { display: flex; flex-direction: column; gap: 8px; }
  .feed-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 14px; background: var(--mt-bg); flex-wrap: wrap; }
  .feed-row .ci { width: 28px; height: 28px; }
  .feed-name { flex: 1; min-width: 120px; }
  .due { font-size: 0.82rem; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: var(--mt-leaf-soft); color: var(--mt-green-dark); }
  .due.late { background: #f9d9d2; color: #a3381f; }
  .due.soon { background: #fdf0c8; color: #7a5a00; }
  .due.wait { background: transparent; color: var(--mt-muted); font-weight: 600; }
  .pill.feed { background: #d4efed; color: #1f6a66; }
  .diary { display: flex; flex-direction: column; gap: 4px; }
  .d-month { font-weight: 800; text-transform: capitalize; color: var(--mt-muted); margin: 8px 0 2px; font-size: 0.85rem; }
  .d-row { display: flex; align-items: center; gap: 10px; padding: 4px 0; }
  .d-date { width: 26px; text-align: right; font-weight: 800; }
  .circle.small { width: 28px; height: 28px; flex: none; }
  .circle.small ha-icon { --mdc-icon-size: 16px; }
  .d-text { flex: 1; min-width: 0; }
`;

const register = () => {
  if (customElements.get("moestuin-card")) return;
  customElements.define("moestuin-card", MoestuinCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "moestuin-card",
    name: "Harvestino",
    description: "Sowing calendar, weather, your garden and tips in natural colours.",
    preview: true,
    documentationURL: "https://github.com/dominiquedecaluwe2328/moestuin-ha",
  });
  console.info(`%c HARVESTINO-CARD %c ${CARD_VERSION} `, "background:#3f8f4a;color:#fff", "background:#fbf7ec;color:#3f8f4a");
};

// While starting, Home Assistant replaces window.customElements. A card that was registered just before that is
// forgotten ("Custom element doesn't exist: moestuin-card"), so wait until Home Assistant itself is there.
if (customElements.get("home-assistant") || !document.querySelector("home-assistant")) register();
else customElements.whenDefined("home-assistant").then(register);
