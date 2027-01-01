/*
 * Harvestino encyclopedia: look up every plant and variety, and add it to your garden.
 * Used by moestuin-card.js; data comes from the websocket commands in guide.py.
 */

import { localeFor } from "./moestuin-garden-words.js";

const PAGE = 60;

// Shows on which soils a plant grows; the version of the card is in the address of this file.
if (!customElements.get("moestuin-soil-fit")) {
  import(new URL(`./moestuin-soil.js${new URL(import.meta.url).search}`, import.meta.url).href).catch((err) =>
    console.error("Harvestino: could not load the kinds of soil", err)
  );
}

const ACTIONS = {
  sow_indoors: { color: "#e07a3f", soft: "#fde6d6" },
  sow_outdoors: { color: "#e8a317", soft: "#fdf0c8" },
  plant_out: { color: "#3f9a4a", soft: "#dcf1d6" },
  harvest: { color: "#b8456f", soft: "#f8dde7" },
};
const GROUPS = {
  herb: "oregano", flower: "sunflower", vegetable: "carrot", tomato: "tomato", potato: "potato", hot_pepper: "chili_pepper", fruit: "grape", field: "wheat", support: "french_marigold",
};

// How early a potato or strawberry is ready; other plants have no such type.
const SEASONS = ["early", "mid", "late", "ever", "winter", "spring", "summer"];

// Polish counts in three ways: 1 roślina, 2 rośliny, 5 roślin.
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

const TEXTS = {
  nl: {
    intro: (n) => `Zoek in ${n.toLocaleString("nl")} planten en rassen.`,
    search: "Zoek op naam, bijv. viooltje of Charlotte",
    all: "Alles",
    groups: { herb: "Kruiden", flower: "Eetbare bloemen", vegetable: "Groenten", tomato: "Tomaten", potato: "Aardappelen", hot_pepper: "Hete pepers", fruit: "Fruit en noten", field: "Granen en groenbemesters", support: "Ondersteunende planten" },
    when: "Wanneer",
    any: "Hele jaar",
    now: { sow: "Nu zaaien", plant_out: "Nu planten", harvest: "Nu oogsten" },
    sun: "Standplaats",
    any_sun: "Elke plek",
    season: "Soort ras",
    any_season: "Alle soorten",
    seasons: { early: "Vroeg", mid: "Middelvroeg", late: "Laat", ever: "Doordragend", winter: "Winter", spring: "Voor- en najaar", summer: "Zomer" },
    suns: { full_sun: "Volle zon", partial_shade: "Halfschaduw", shade: "Schaduw" },
    count: (n) => (n === 1 ? "1 plant gevonden" : `${n} planten gevonden`),
    none: "Niets gevonden. Probeer een andere naam of haal een filter weg.",
    more: "Meer tonen",
    back: "Terug naar de lijst", back_short: "Terug",
    add: "Voeg toe aan mijn moestuin",
    adding: "Bezig…",
    added: "Toegevoegd aan je moestuin.",
    add_failed: "Toevoegen is niet gelukt. Probeer het opnieuw.",
    failed: "De encyclopedie kon niet laden.",
    retry: "Opnieuw proberen",
    loading: "Encyclopedie laden…",
    buy: "Zaden kopen",
    not_eaten: "Deze plant eet je niet. Hij staat er voor je andere planten.",
    pick_any_time: "Pluk wat je nodig hebt. Er is geen vaste oogstperiode.",
    actions: { sow_indoors: "Binnen zaaien", sow_outdoors: "Buiten zaaien", plant_out: "Uitplanten of poten", harvest: "Oogsten" },
    calendar: "Kalender",
    needs: "In het kort",
    facts: { sun: "Standplaats", water: "Water", feeding: "Voeding", soil: "Grond", germ: "Kiemt vanaf", soil_temp: "Poten vanaf", min: "Verdraagt tot", row: "In de rij", rows: "Tussen de rijen", days: "Tot de oogst" },
    levels: { low: "weinig", medium: "gemiddeld", high: "veel", light: "weinig", heavy: "veel" },
    soils: { rich: "humusrijk", loose: "los en steenvrij", well_drained: "goed doorlatend", any: "elke tuingrond" },
    days: (n) => `±${n} dagen`,
    week: "l/m² per week",
    pruning: "Snoeien", grow: "Teeltinfo",
    kitchen: "In de keuken",
    source: "Bron",
    tips: { thinning: "Zaaien en uitdunnen", water: "Water geven", fertilizer: "Bemesten", care: "Extra aandacht", bolting: "Bloeien en doorschieten", expert: "Extra tip", taste: "Smaak", cooking: "Bereiding", dishes: "Gerechten", flower: "Bloemen eten" },
    caution: "Let op",
    about: "Over dit ras",
    varieties: "Rassen",
    all_varieties: (n) => `Bekijk alle ${n} rassen`,
    varieties_of: (name) => `Rassen van ${name}`,
    clear: "Filter weghalen",
    variety_of: (name) => `Ras van ${name}`,
    flower_note: "Eet alleen bloemen die je zeker herkent en die niet bespoten zijn, dus niet uit de bloemist of het tuincentrum. Begin met een klein beetje, zeker bij een pollenallergie.",
    region_own: "Voor jouw streek",
    // The climate zones of climate.py.
    regions: {
      temperate: "West-Europa, zeeklimaat", oceanic: "Zachte zeekust", continental: "Midden-Europa, landklimaat", plains: "Lange, hete zomer", cool: "Noord-Europa, koel", nordic: "Hoge noorden, korte zomer", mild: "Zuid-Europa, mild", inland: "Droog binnenland", warm: "Uiterste zuiden, bijna geen vorst", tropical: "Zonder vorst, tropisch",
      cool_south: "Zuidelijk halfrond, koel hoogland", temperate_south: "Zuidelijk halfrond, gematigd met vorst", mild_south: "Zuidelijk halfrond, mild, lichte vorst", inland_south: "Zuidelijk halfrond, droog binnenland", warm_south: "Zuidelijk halfrond, bijna geen vorst", subtropical_south: "Zuidelijk halfrond, subtropisch", tropical_south: "Zuidelijk halfrond, tropisch",
    },
    friends: "Goede buren",
    enemies: "Liever niet naast",
    months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
    months_long: ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
  },
  en: {
    intro: (n) => `Search ${n.toLocaleString("en")} plants and varieties.`,
    search: "Search by name, e.g. pansy or Charlotte",
    all: "All",
    groups: { herb: "Herbs", flower: "Edible flowers", vegetable: "Vegetables", tomato: "Tomatoes", potato: "Potatoes", hot_pepper: "Hot peppers", fruit: "Fruit and nuts", field: "Grains and green manure", support: "Supporting plants" },
    when: "When",
    any: "All year",
    now: { sow: "Sow now", plant_out: "Plant now", harvest: "Harvest now" },
    sun: "Position",
    any_sun: "Any position",
    season: "Type of variety",
    any_season: "All types",
    seasons: { early: "Early", mid: "Second early", late: "Late", ever: "Everbearing", winter: "Winter", spring: "Spring and autumn", summer: "Summer" },
    suns: { full_sun: "Full sun", partial_shade: "Partial shade", shade: "Shade" },
    count: (n) => (n === 1 ? "1 plant found" : `${n} plants found`),
    none: "Nothing found. Try another name or remove a filter.",
    more: "Show more",
    back: "Back to the list", back_short: "Back",
    add: "Add to my garden",
    adding: "Adding…",
    added: "Added to your garden.",
    add_failed: "Could not add the plant. Please try again.",
    failed: "The plant guide could not load.",
    retry: "Try again",
    loading: "Loading the plant guide…",
    buy: "Buy seeds",
    not_eaten: "You don't eat this plant. It is there for your other plants.",
    pick_any_time: "Pick what you need. There is no fixed harvest period.",
    actions: { sow_indoors: "Sow indoors", sow_outdoors: "Sow outdoors", plant_out: "Plant out", harvest: "Harvest" },
    calendar: "Calendar",
    needs: "At a glance",
    facts: { sun: "Position", water: "Water", feeding: "Feeding", soil: "Soil", germ: "Germinates from", soil_temp: "Plant from", min: "Hardy to", row: "In the row", rows: "Between rows", days: "To harvest" },
    levels: { low: "low", medium: "medium", high: "high", light: "light", heavy: "heavy" },
    soils: { rich: "rich in humus", loose: "loose and stone-free", well_drained: "well drained", any: "any garden soil" },
    days: (n) => `about ${n} days`,
    week: "l/m² per week",
    pruning: "Pruning", grow: "Growing info",
    kitchen: "In the kitchen",
    source: "Source",
    tips: { thinning: "Sowing and thinning", water: "Watering", fertilizer: "Feeding", care: "Extra attention", bolting: "Flowering and bolting", expert: "Extra tip", taste: "Taste", cooking: "Cooking", dishes: "Dishes", flower: "Eating the flowers" },
    caution: "Caution",
    about: "About this variety",
    varieties: "Varieties",
    all_varieties: (n) => `See all ${n} varieties`,
    varieties_of: (name) => `Varieties of ${name}`,
    clear: "Remove filter",
    variety_of: (name) => `Variety of ${name}`,
    flower_note: "Only eat flowers you can identify with certainty and that have not been sprayed, so none from a florist or garden centre. Start with a little, especially with a pollen allergy.",
    region_own: "For your region",
    // The climate zones of climate.py.
    regions: {
      temperate: "West Europe, maritime", oceanic: "Mild sea coast", continental: "Central Europe, continental", plains: "Long, hot summer", cool: "North Europe, cool", nordic: "Far north, short summer", mild: "South Europe, mild", inland: "Dry inland", warm: "Far south, almost no frost", tropical: "No frost, tropical",
      cool_south: "Southern hemisphere, cool high country", temperate_south: "Southern hemisphere, temperate with frost", mild_south: "Southern hemisphere, mild, light frost", inland_south: "Southern hemisphere, dry inland", warm_south: "Southern hemisphere, almost no frost", subtropical_south: "Southern hemisphere, subtropical", tropical_south: "Southern hemisphere, tropical",
    },
    friends: "Good neighbours",
    enemies: "Better not next to",
    months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
    months_long: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  },
  fr: {
    intro: (n) => `Cherchez parmi ${n.toLocaleString("fr")} plantes et variétés.`,
    search: "Chercher un nom, par ex. pensée ou Charlotte",
    all: "Tout",
    groups: { herb: "Aromatiques", flower: "Fleurs comestibles", vegetable: "Légumes", tomato: "Tomates", potato: "Pommes de terre", hot_pepper: "Piments", fruit: "Fruits et noix", field: "Céréales et engrais verts", support: "Plantes compagnes" },
    when: "Quand",
    any: "Toute l'année",
    now: { sow: "À semer maintenant", plant_out: "À planter maintenant", harvest: "À récolter maintenant" },
    sun: "Exposition",
    any_sun: "Toute exposition",
    season: "Type de variété",
    any_season: "Tous les types",
    seasons: { early: "Précoce", mid: "Demi-précoce", late: "Tardive", ever: "Remontante", winter: "Hiver", spring: "Printemps et automne", summer: "Été" },
    suns: { full_sun: "Plein soleil", partial_shade: "Mi-ombre", shade: "Ombre" },
    count: (n) => (n === 1 ? "1 plante trouvée" : `${n} plantes trouvées`),
    none: "Rien trouvé. Essayez un autre nom ou retirez un filtre.",
    more: "Afficher plus",
    back: "Retour à la liste", back_short: "Retour",
    add: "Ajouter à mon potager",
    adding: "Ajout…",
    added: "Ajouté à votre potager.",
    add_failed: "Impossible d'ajouter la plante. Réessayez.",
    failed: "Impossible de charger l'encyclopédie.",
    retry: "Réessayer",
    loading: "Chargement de l'encyclopédie…",
    buy: "Acheter des graines",
    not_eaten: "Cette plante ne se mange pas. Elle est là pour vos autres plantes.",
    pick_any_time: "Cueillez selon vos besoins. Il n'y a pas de période de récolte fixe.",
    actions: { sow_indoors: "Semer à l'intérieur", sow_outdoors: "Semer dehors", plant_out: "Planter dehors", harvest: "Récolter" },
    calendar: "Calendrier",
    needs: "En un coup d'œil",
    facts: { sun: "Exposition", water: "Eau", feeding: "Engrais", soil: "Sol", germ: "Germe à partir de", soil_temp: "Planter à partir de", min: "Résiste jusqu'à", row: "Sur la ligne", rows: "Entre les lignes", days: "Avant récolte" },
    levels: { low: "peu", medium: "moyen", high: "beaucoup", light: "peu", heavy: "beaucoup" },
    soils: { rich: "riche en humus", loose: "meuble et sans cailloux", well_drained: "bien drainé", any: "toute terre de jardin" },
    days: (n) => `environ ${n} jours`,
    week: "l/m² par semaine",
    pruning: "Taille", grow: "Conseils de culture",
    kitchen: "En cuisine",
    source: "Source",
    tips: { thinning: "Semis et éclaircissage", water: "Arrosage", fertilizer: "Fertilisation", care: "À surveiller", bolting: "Floraison et montée en graines", expert: "Conseil en plus", taste: "Goût", cooking: "Préparation", dishes: "Plats", flower: "Manger les fleurs" },
    caution: "Attention",
    about: "À propos de cette variété",
    varieties: "Variétés",
    all_varieties: (n) => `Voir les ${n} variétés`,
    varieties_of: (name) => `Variétés de : ${name}`,
    clear: "Retirer le filtre",
    variety_of: (name) => `Variété de : ${name}`,
    flower_note: "Ne mangez que des fleurs que vous reconnaissez avec certitude et qui n'ont pas été traitées, donc pas celles d'un fleuriste ou d'une jardinerie. Commencez par une petite quantité, surtout en cas d'allergie au pollen.",
    region_own: "Pour votre région",
    // The climate zones of climate.py.
    regions: {
      temperate: "Europe de l'Ouest, océanique", oceanic: "Côte océanique douce", continental: "Europe centrale, continental", plains: "Été long et chaud", cool: "Europe du Nord, frais", nordic: "Grand Nord, été court", mild: "Europe du Sud, doux", inland: "Intérieur sec", warm: "Extrême Sud, presque sans gel", tropical: "Sans gel, tropical",
      cool_south: "Hémisphère sud, hauteurs fraîches", temperate_south: "Hémisphère sud, tempéré avec gel", mild_south: "Hémisphère sud, doux, gelées légères", inland_south: "Hémisphère sud, intérieur sec", warm_south: "Hémisphère sud, presque sans gel", subtropical_south: "Hémisphère sud, subtropical", tropical_south: "Hémisphère sud, tropical",
    },
    friends: "Bons voisins",
    enemies: "Plutôt pas à côté de",
    months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
    months_long: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  },
  de: {
    intro: (n) => `Suche in ${n.toLocaleString("de")} Pflanzen und Sorten.`,
    search: "Name suchen, z. B. Stiefmütterchen oder Charlotte",
    all: "Alle",
    groups: { herb: "Kräuter", flower: "Essbare Blüten", vegetable: "Gemüse", tomato: "Tomaten", potato: "Kartoffeln", hot_pepper: "Scharfe Paprika und Chili", fruit: "Obst und Nüsse", field: "Getreide und Gründüngung", support: "Helferpflanzen" },
    when: "Wann",
    any: "Ganzes Jahr",
    now: { sow: "Jetzt säen", plant_out: "Jetzt pflanzen", harvest: "Jetzt ernten" },
    sun: "Standort",
    any_sun: "Jeder Standort",
    season: "Art der Sorte",
    any_season: "Alle Arten",
    seasons: { early: "Früh", mid: "Mittelfrüh", late: "Spät", ever: "Immertragend", winter: "Winter", spring: "Frühjahr und Herbst", summer: "Sommer" },
    suns: { full_sun: "Volle Sonne", partial_shade: "Halbschatten", shade: "Schatten" },
    count: (n) => (n === 1 ? "1 Pflanze gefunden" : `${n} Pflanzen gefunden`),
    none: "Nichts gefunden. Versuche einen anderen Namen oder entferne einen Filter.",
    more: "Mehr anzeigen",
    back: "Zurück zur Liste", back_short: "Zurück",
    add: "In meinen Garten",
    adding: "Wird hinzugefügt…",
    added: "Zu deinem Garten hinzugefügt.",
    add_failed: "Die Pflanze konnte nicht hinzugefügt werden. Versuche es noch einmal.",
    failed: "Das Pflanzenlexikon konnte nicht geladen werden.",
    retry: "Noch einmal versuchen",
    loading: "Pflanzenlexikon wird geladen…",
    buy: "Saatgut kaufen",
    not_eaten: "Diese Pflanze isst man nicht. Sie ist für deine anderen Pflanzen da.",
    pick_any_time: "Ernte, was du brauchst. Es gibt keine feste Erntezeit.",
    actions: { sow_indoors: "Drinnen säen", sow_outdoors: "Draußen säen", plant_out: "Auspflanzen", harvest: "Ernten" },
    calendar: "Kalender",
    needs: "Auf einen Blick",
    facts: { sun: "Standort", water: "Wasser", feeding: "Dünger", soil: "Boden", germ: "Keimt ab", soil_temp: "Pflanzen ab", min: "Verträgt bis", row: "In der Reihe", rows: "Zwischen den Reihen", days: "Bis zur Ernte" },
    levels: { low: "wenig", medium: "mittel", high: "viel", light: "wenig", heavy: "viel" },
    soils: { rich: "humusreich", loose: "locker und steinfrei", well_drained: "durchlässig", any: "jeder Gartenboden" },
    days: (n) => `etwa ${n} Tage`,
    week: "l/m² pro Woche",
    pruning: "Schnitt", grow: "Anbautipps",
    kitchen: "In der Küche",
    source: "Quelle",
    tips: { thinning: "Säen und ausdünnen", water: "Gießen", fertilizer: "Düngen", care: "Besonders beachten", bolting: "Blüte und Schießen", expert: "Extra-Tipp", taste: "Geschmack", cooking: "Zubereitung", dishes: "Gerichte", flower: "Blüten essen" },
    caution: "Vorsicht",
    about: "Über diese Sorte",
    varieties: "Sorten",
    all_varieties: (n) => `Alle ${n} Sorten ansehen`,
    varieties_of: (name) => `Sorten von: ${name}`,
    clear: "Filter entfernen",
    variety_of: (name) => `Sorte von: ${name}`,
    flower_note: "Iss nur Blüten, die du sicher erkennst und die nicht gespritzt sind, also keine vom Floristen oder aus dem Gartencenter. Fang mit wenig an, besonders bei einer Pollenallergie.",
    region_own: "Für deine Region",
    // The climate zones of climate.py.
    regions: {
      temperate: "Westeuropa, Seeklima", oceanic: "Milde Meeresküste", continental: "Mitteleuropa, kontinental", plains: "Langer, heißer Sommer", cool: "Nordeuropa, kühl", nordic: "Hoher Norden, kurzer Sommer", mild: "Südeuropa, mild", inland: "Trockenes Binnenland", warm: "Tiefer Süden, fast kein Frost", tropical: "Ohne Frost, tropisch",
      cool_south: "Südhalbkugel, kühles Hochland", temperate_south: "Südhalbkugel, gemäßigt mit Frost", mild_south: "Südhalbkugel, mild, leichter Frost", inland_south: "Südhalbkugel, trockenes Binnenland", warm_south: "Südhalbkugel, fast kein Frost", subtropical_south: "Südhalbkugel, subtropisch", tropical_south: "Südhalbkugel, tropisch",
    },
    friends: "Gute Nachbarn",
    enemies: "Lieber nicht neben",
    months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
    months_long: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
  },
  it: {
    intro: (n) => `Cerca tra ${n.toLocaleString("it")} piante e varietà.`, search: "Cerca per nome, per es. viola o Charlotte", all: "Tutte",
    groups: { herb: "Erbe aromatiche", flower: "Fiori commestibili", vegetable: "Ortaggi", tomato: "Pomodori", potato: "Patate", hot_pepper: "Peperoncini", fruit: "Frutta e noci", field: "Cereali e sovescio", support: "Piante alleate" },
    when: "Quando", any: "Tutto l'anno", now: { sow: "Da seminare ora", plant_out: "Da piantare ora", harvest: "Da raccogliere ora" }, sun: "Posizione", any_sun: "Ogni posizione", season: "Tipo di varietà", any_season: "Tutti i tipi",
    seasons: { early: "Precoce", mid: "Medio-precoce", late: "Tardiva", ever: "Rifiorente", winter: "Invernale", spring: "Primavera e autunno", summer: "Estiva" }, suns: { full_sun: "Pieno sole", partial_shade: "Mezz'ombra", shade: "Ombra" }, count: (n) => (n === 1 ? "1 pianta trovata" : `${n} piante trovate`), none: "Nessun risultato. Prova un altro nome o togli un filtro.", more: "Mostra altro",
    back: "Torna all'elenco", back_short: "Indietro", add: "Aggiungi al mio orto", adding: "Aggiungo…", added: "Aggiunta al tuo orto.", add_failed: "Non è stato possibile aggiungerla. Riprova.",
    failed: "Non è stato possibile caricare l'enciclopedia.", retry: "Riprova", loading: "Carico l'enciclopedia…", buy: "Compra i semi", not_eaten: "Questa pianta non si mangia. Sta lì per aiutare le altre.", pick_any_time: "Cogli quello che ti serve. Non c'è un periodo fisso di raccolto.",
    actions: { sow_indoors: "Seminare al chiuso", sow_outdoors: "Seminare all'aperto", plant_out: "Trapiantare fuori", harvest: "Raccogliere" }, calendar: "Calendario", needs: "In breve",
    facts: { sun: "Posizione", water: "Acqua", feeding: "Concime", soil: "Terreno", germ: "Germina da", soil_temp: "Trapianto da", min: "Resiste fino a", row: "Sulla fila", rows: "Tra le file", days: "Al raccolto" },
    levels: { low: "poca", medium: "media", high: "molta", light: "poco", heavy: "molto" }, soils: { rich: "ricco di humus", loose: "sciolto e senza sassi", well_drained: "ben drenato", any: "qualsiasi terreno da orto" }, days: (n) => `circa ${n} giorni`, week: "l/m² a settimana",
    pruning: "Potatura", grow: "Come si coltiva", kitchen: "In cucina", source: "Fonte", tips: { thinning: "Semina e diradamento", water: "Annaffiatura", fertilizer: "Concimazione", care: "Da tenere d'occhio", bolting: "Fioritura e montata a seme", expert: "Consiglio in più", taste: "Sapore", cooking: "In cucina", dishes: "Piatti", flower: "Mangiare i fiori" },
    caution: "Attenzione", about: "Su questa varietà", varieties: "Varietà", all_varieties: (n) => `Vedi tutte le ${n} varietà`, varieties_of: (name) => `Varietà di: ${name}`, clear: "Togli filtro", variety_of: (name) => `Varietà di: ${name}`,
    flower_note: "Mangia solo fiori che riconosci con certezza e che non sono stati trattati, quindi niente fiori del fiorista o del vivaio. Comincia con poco, soprattutto se hai un'allergia ai pollini.",
    region_own: "Per la tua zona",
    regions: { temperate: "Europa occidentale, marittimo", oceanic: "Costa dal clima mite", continental: "Europa centrale, continentale", plains: "Estate lunga e calda", cool: "Europa settentrionale, fresco", nordic: "Estremo nord, estate corta", mild: "Europa meridionale, mite", inland: "Interno asciutto", warm: "Estremo sud, quasi senza gelo", tropical: "Senza gelo, tropicale", cool_south: "Emisfero sud, altopiani freschi", temperate_south: "Emisfero sud, temperato con gelo", mild_south: "Emisfero sud, mite, gelo leggero", inland_south: "Emisfero sud, interno asciutto", warm_south: "Emisfero sud, quasi senza gelo", subtropical_south: "Emisfero sud, subtropicale", tropical_south: "Emisfero sud, tropicale" },
    friends: "Buoni vicini", enemies: "Meglio non vicino a", months: ["G", "F", "M", "A", "M", "G", "L", "A", "S", "O", "N", "D"], months_long: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
  },
  pl: {
    intro: (n) => `Szukaj wśród ${n.toLocaleString("pl")} roślin i odmian.`, search: "Szukaj po nazwie, np. bratek lub Charlotte", all: "Wszystkie",
    groups: { herb: "Zioła", flower: "Jadalne kwiaty", vegetable: "Warzywa", tomato: "Pomidory", potato: "Ziemniaki", hot_pepper: "Ostre papryki", fruit: "Owoce i orzechy", field: "Zboża i nawóz zielony", support: "Rośliny pomocne" },
    when: "Kiedy", any: "Cały rok", now: { sow: "Teraz siać", plant_out: "Teraz sadzić", harvest: "Teraz zbierać" }, sun: "Stanowisko", any_sun: "Każde stanowisko", season: "Typ odmiany", any_season: "Wszystkie typy",
    seasons: { early: "Wczesna", mid: "Średnio wczesna", late: "Późna", ever: "Powtarzająca owocowanie", winter: "Zimowa", spring: "Wiosenna i jesienna", summer: "Letnia" }, suns: { full_sun: "Pełne słońce", partial_shade: "Półcień", shade: "Cień" }, count: (n) => `Znaleziono: ${n} ${plural(n, "roślina", "rośliny", "roślin")}`, none: "Nic nie znaleziono. Spróbuj innej nazwy lub usuń filtr.", more: "Pokaż więcej",
    back: "Wróć do listy", back_short: "Wstecz", add: "Dodaj do mojego ogrodu", adding: "Dodaję…", added: "Dodano do ogrodu.", add_failed: "Nie udało się dodać rośliny. Spróbuj ponownie.",
    failed: "Nie udało się wczytać encyklopedii.", retry: "Spróbuj ponownie", loading: "Wczytuję encyklopedię…", buy: "Kup nasiona", not_eaten: "Tej rośliny się nie je. Pomaga innym Twoim roślinom.", pick_any_time: "Zrywaj, ile potrzebujesz. Nie ma stałej pory zbiorów.",
    actions: { sow_indoors: "Siew w domu", sow_outdoors: "Siew do gruntu", plant_out: "Wysadzanie", harvest: "Zbiory" }, calendar: "Kalendarz", needs: "W skrócie",
    facts: { sun: "Stanowisko", water: "Woda", feeding: "Nawożenie", soil: "Gleba", germ: "Kiełkuje od", soil_temp: "Sadzenie od", min: "Wytrzymuje do", row: "W rzędzie", rows: "Między rzędami", days: "Do zbiorów" },
    levels: { low: "mało", medium: "średnio", high: "dużo", light: "mało", heavy: "dużo" }, soils: { rich: "próchnicza", loose: "luźna, bez kamieni", well_drained: "przepuszczalna", any: "każda ziemia ogrodowa" }, days: (n) => `około ${n} dni`, week: "l/m² tygodniowo",
    pruning: "Przycinanie", grow: "Uprawa", kitchen: "W kuchni", source: "Źródło", tips: { thinning: "Siew i przerywanie", water: "Podlewanie", fertilizer: "Nawożenie", care: "Na co uważać", bolting: "Kwitnienie i wybijanie w pęd", expert: "Dodatkowa wskazówka", taste: "Smak", cooking: "W kuchni", dishes: "Potrawy", flower: "Jadalne kwiaty" },
    caution: "Uwaga", about: "O tej odmianie", varieties: "Odmiany", all_varieties: (n) => `Zobacz wszystkie odmiany (${n})`, varieties_of: (name) => `Odmiany: ${name}`, clear: "Usuń filtr", variety_of: (name) => `Odmiana: ${name}`,
    flower_note: "Jedz tylko kwiaty, które rozpoznajesz z całą pewnością i które nie były pryskane, a więc nie z kwiaciarni ani centrum ogrodniczego. Zacznij od małej ilości, zwłaszcza przy alergii na pyłki.",
    region_own: "Dla Twojego regionu",
    regions: { temperate: "Europa Zachodnia, morski", oceanic: "Łagodne wybrzeże", continental: "Europa Środkowa, kontynentalny", plains: "Długie, gorące lato", cool: "Europa Północna, chłodny", nordic: "Daleka północ, krótkie lato", mild: "Europa Południowa, łagodny", inland: "Suche wnętrze lądu", warm: "Dalekie południe, prawie bez mrozu", tropical: "Bez mrozu, tropikalny", cool_south: "Półkula południowa, chłodne wyżyny", temperate_south: "Półkula południowa, umiarkowany z mrozem", mild_south: "Półkula południowa, łagodny, lekki mróz", inland_south: "Półkula południowa, suche wnętrze lądu", warm_south: "Półkula południowa, prawie bez mrozu", subtropical_south: "Półkula południowa, subtropikalny", tropical_south: "Półkula południowa, tropikalny" },
    friends: "Dobrzy sąsiedzi", enemies: "Lepiej nie obok", months: ["S", "L", "M", "K", "M", "C", "L", "S", "W", "P", "L", "G"], months_long: ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"],
  },
  pt: {
    intro: (n) => `Procure entre ${n.toLocaleString("pt-PT")} plantas e variedades.`, search: "Procurar por nome, por ex. amor-perfeito ou Charlotte", all: "Todas",
    groups: { herb: "Ervas aromáticas", flower: "Flores comestíveis", vegetable: "Legumes", tomato: "Tomates", potato: "Batatas", hot_pepper: "Pimentos picantes", fruit: "Fruta e frutos secos", field: "Cereais e adubo verde", support: "Plantas companheiras" },
    when: "Quando", any: "Todo o ano", now: { sow: "Semear agora", plant_out: "Plantar agora", harvest: "Colher agora" }, sun: "Exposição", any_sun: "Qualquer exposição", season: "Tipo de variedade", any_season: "Todos os tipos",
    seasons: { early: "Precoce", mid: "Semiprecoce", late: "Tardia", ever: "Remontante", winter: "Inverno", spring: "Primavera e outono", summer: "Verão" }, suns: { full_sun: "Pleno sol", partial_shade: "Meia-sombra", shade: "Sombra" }, count: (n) => (n === 1 ? "1 planta encontrada" : `${n} plantas encontradas`), none: "Nada encontrado. Tente outro nome ou retire um filtro.", more: "Mostrar mais",
    back: "Voltar à lista", back_short: "Voltar", add: "Adicionar à minha horta", adding: "A adicionar…", added: "Adicionada à sua horta.", add_failed: "Não foi possível adicionar a planta. Tente de novo.",
    failed: "Não foi possível carregar a enciclopédia.", retry: "Tentar de novo", loading: "A carregar a enciclopédia…", buy: "Comprar sementes", not_eaten: "Esta planta não se come. Está lá para ajudar as outras.", pick_any_time: "Colha o que precisar. Não há época fixa de colheita.",
    actions: { sow_indoors: "Semear dentro de casa", sow_outdoors: "Semear lá fora", plant_out: "Plantar lá fora", harvest: "Colher" }, calendar: "Calendário", needs: "Em resumo",
    facts: { sun: "Exposição", water: "Água", feeding: "Adubo", soil: "Solo", germ: "Germina a partir de", soil_temp: "Plantar a partir de", min: "Aguenta até", row: "Na fila", rows: "Entre filas", days: "Até à colheita" },
    levels: { low: "pouca", medium: "média", high: "muita", light: "pouco", heavy: "muito" }, soils: { rich: "rico em húmus", loose: "solto e sem pedras", well_drained: "bem drenado", any: "qualquer terra de horta" }, days: (n) => `cerca de ${n} dias`, week: "l/m² por semana",
    pruning: "Poda", grow: "Cultivo", kitchen: "Na cozinha", source: "Fonte", tips: { thinning: "Sementeira e desbaste", water: "Rega", fertilizer: "Adubação", care: "Atenção especial", bolting: "Floração e espigamento", expert: "Dica extra", taste: "Sabor", cooking: "Na cozinha", dishes: "Pratos", flower: "Comer as flores" },
    caution: "Cuidado", about: "Sobre esta variedade", varieties: "Variedades", all_varieties: (n) => `Ver as ${n} variedades`, varieties_of: (name) => `Variedades de ${name}`, clear: "Retirar filtro", variety_of: (name) => `Variedade de ${name}`,
    flower_note: "Coma só flores que reconhece com toda a certeza e que não foram tratadas, por isso nada da florista ou do centro de jardinagem. Comece com pouco, sobretudo se tiver alergia ao pólen.",
    region_own: "Para a sua região",
    regions: { temperate: "Europa Ocidental, marítimo", oceanic: "Costa amena", continental: "Europa Central, continental", plains: "Verão longo e quente", cool: "Norte da Europa, fresco", nordic: "Extremo norte, verão curto", mild: "Sul da Europa, ameno", inland: "Interior seco", warm: "Extremo sul, quase sem geada", tropical: "Sem geada, tropical", cool_south: "Hemisfério sul, planaltos frescos", temperate_south: "Hemisfério sul, temperado com geada", mild_south: "Hemisfério sul, ameno, geada ligeira", inland_south: "Hemisfério sul, interior seco", warm_south: "Hemisfério sul, quase sem geada", subtropical_south: "Hemisfério sul, subtropical", tropical_south: "Hemisfério sul, tropical" },
    friends: "Bons vizinhos", enemies: "Melhor não ao lado de", months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"], months_long: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"],
  },
  es: {
    intro: (n) => `Busca entre ${n.toLocaleString("es")} plantas y variedades.`,
    search: "Busca por nombre, p. ej. pensamiento o Charlotte",
    all: "Todas",
    groups: { herb: "Aromáticas", flower: "Flores comestibles", vegetable: "Hortalizas", tomato: "Tomates", potato: "Patatas", hot_pepper: "Pimientos picantes", fruit: "Frutas y frutos secos", field: "Cereales y abonos verdes", support: "Plantas auxiliares" },
    when: "Cuándo",
    any: "Todo el año",
    now: { sow: "Sembrar ahora", plant_out: "Plantar ahora", harvest: "Cosechar ahora" },
    sun: "Exposición",
    any_sun: "Cualquier exposición",
    season: "Tipo de variedad",
    any_season: "Todos los tipos",
    seasons: { early: "Temprana", mid: "Media estación", late: "Tardía", ever: "Remontante", winter: "Invierno", spring: "Primavera y otoño", summer: "Verano" },
    suns: { full_sun: "Pleno sol", partial_shade: "Semisombra", shade: "Sombra" },
    count: (n) => (n === 1 ? "1 planta encontrada" : `${n} plantas encontradas`),
    none: "No se ha encontrado nada. Prueba con otro nombre o quita un filtro.",
    more: "Ver más",
    back: "Volver a la lista", back_short: "Volver",
    add: "Añadir a mi huerto",
    adding: "Añadiendo…",
    added: "Añadida a tu huerto.",
    add_failed: "No se ha podido añadir la planta. Inténtalo de nuevo.",
    failed: "No se ha podido cargar la guía de plantas.",
    retry: "Reintentar",
    loading: "Cargando la guía de plantas…",
    buy: "Comprar semillas",
    not_eaten: "Esta planta no se come. Está para ayudar a las demás.",
    pick_any_time: "Coge lo que necesites. No tiene una época de cosecha fija.",
    actions: { sow_indoors: "Sembrar en semillero", sow_outdoors: "Sembrar fuera", plant_out: "Trasplantar", harvest: "Cosechar" },
    calendar: "Calendario",
    needs: "De un vistazo",
    facts: { sun: "Exposición", water: "Riego", feeding: "Abonado", soil: "Suelo", germ: "Germina desde", soil_temp: "Plantar desde", min: "Aguanta hasta", row: "En la línea", rows: "Entre líneas", days: "Hasta la cosecha" },
    levels: { low: "poco", medium: "medio", high: "mucho", light: "poco", heavy: "mucho" },
    soils: { rich: "rico en humus", loose: "suelto y sin piedras", well_drained: "bien drenado", any: "cualquier tierra de huerto" },
    days: (n) => `unos ${n} días`,
    week: "l/m² a la semana",
    pruning: "Poda", grow: "Información de cultivo",
    kitchen: "En la cocina",
    source: "Fuente",
    tips: { thinning: "Siembra y aclareo", water: "Riego", fertilizer: "Abonado", care: "Atención especial", bolting: "Floración y espigado", expert: "Consejo extra", taste: "Sabor", cooking: "Preparación", dishes: "Platos", flower: "Comer las flores" },
    caution: "Precaución",
    about: "Sobre esta variedad",
    varieties: "Variedades",
    all_varieties: (n) => `Ver las ${n} variedades`,
    varieties_of: (name) => `Variedades de ${name}`,
    clear: "Quitar filtro",
    variety_of: (name) => `Variedad de ${name}`,
    flower_note: "Come solo flores que sepas identificar con seguridad y que no se hayan tratado; nunca de floristería ni de centro de jardinería. Empieza con poca cantidad, sobre todo si tienes alergia al polen.",
    region_own: "Para tu región",
    // The climate zones of climate.py.
    regions: {
      temperate: "Europa occidental, marítimo", oceanic: "Costa suave", continental: "Europa central, continental", plains: "Verano largo y caluroso", cool: "Norte de Europa, fresco", nordic: "Extremo norte, verano corto", mild: "Sur de Europa, suave", inland: "Interior seco", warm: "Extremo sur, casi sin heladas", tropical: "Sin heladas, tropical",
      cool_south: "Hemisferio sur, tierras altas frescas", temperate_south: "Hemisferio sur, templado con heladas", mild_south: "Hemisferio sur, suave, heladas débiles", inland_south: "Hemisferio sur, interior seco", warm_south: "Hemisferio sur, casi sin heladas", subtropical_south: "Hemisferio sur, subtropical", tropical_south: "Hemisferio sur, tropical",
    },
    friends: "Buenas vecinas",
    enemies: "Mejor no junto a",
    months: ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
    months_long: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  },
  gl: {
    intro: (n) => `Busca entre ${n.toLocaleString(localeFor("gl"))} plantas e variedades.`,
    search: "Busca por nome, p. ex. pensamento ou Charlotte",
    all: "Todas",
    groups: { herb: "Aromáticas", flower: "Flores comestibles", vegetable: "Hortalizas", tomato: "Tomates", potato: "Patacas", hot_pepper: "Pementos picantes", fruit: "Froitas e froitos secos", field: "Cereais e abonos verdes", support: "Plantas auxiliares" },
    when: "Cando",
    any: "Todo o ano",
    now: { sow: "Sementar agora", plant_out: "Plantar agora", harvest: "Colleitar agora" },
    sun: "Exposición",
    any_sun: "Calquera exposición",
    season: "Tipo de variedade",
    any_season: "Todos os tipos",
    seasons: { early: "Temperá", mid: "Media estación", late: "Tardía", ever: "Remontante", winter: "Inverno", spring: "Primavera e outono", summer: "Verán" },
    suns: { full_sun: "Pleno sol", partial_shade: "Media sombra", shade: "Sombra" },
    count: (n) => (n === 1 ? "1 planta atopada" : `${n} plantas atopadas`),
    none: "Non se atopou nada. Proba con outro nome ou quita un filtro.",
    more: "Ver máis",
    back: "Volver á lista", back_short: "Volver",
    add: "Engadir á miña horta",
    adding: "Engadindo…",
    added: "Engadida á túa horta.",
    add_failed: "Non se puido engadir a planta. Téntao de novo.",
    failed: "Non se puido cargar a guía de plantas.",
    retry: "Tentar de novo",
    loading: "Cargando a guía de plantas…",
    buy: "Mercar sementes",
    not_eaten: "Esta planta non se come. Está para axudar ás demais.",
    pick_any_time: "Colle o que precises. Non ten unha época de colleita fixa.",
    actions: { sow_indoors: "Sementar en sementeiro", sow_outdoors: "Sementar fóra", plant_out: "Transplantar", harvest: "Colleitar" },
    calendar: "Calendario",
    needs: "Dunha ollada",
    facts: { sun: "Exposición", water: "Rega", feeding: "Aboamento", soil: "Solo", germ: "Xermina desde", soil_temp: "Plantar desde", min: "Aguanta ata", row: "Na liña", rows: "Entre liñas", days: "Ata a colleita" },
    levels: { low: "pouco", medium: "medio", high: "moito", light: "pouco", heavy: "moito" },
    soils: { rich: "rico en humus", loose: "solto e sen pedras", well_drained: "ben drenado", any: "calquera terra de horta" },
    days: (n) => `uns ${n} días`,
    week: "l/m² á semana",
    pruning: "Poda", grow: "Información de cultivo",
    kitchen: "Na cociña",
    source: "Fonte",
    tips: { thinning: "Sementeira e rareo", water: "Rega", fertilizer: "Aboamento", care: "Atención especial", bolting: "Floración e espigado", expert: "Consello extra", taste: "Sabor", cooking: "Preparación", dishes: "Pratos", flower: "Comer as flores" },
    caution: "Precaución",
    about: "Sobre esta variedade",
    varieties: "Variedades",
    all_varieties: (n) => `Ver as ${n} variedades`,
    varieties_of: (name) => `Variedades de ${name}`,
    clear: "Quitar filtro",
    variety_of: (name) => `Variedade de ${name}`,
    flower_note: "Come só flores que saibas identificar con seguridade e que non se trataran; nunca de floraría nin de centro de xardinaría. Empeza con pouca cantidade, sobre todo se tes alerxia ao pole.",
    region_own: "Para a túa rexión",
    // The climate zones of climate.py.
    regions: {
      temperate: "Europa occidental, marítimo", oceanic: "Costa suave", continental: "Europa central, continental", plains: "Verán longo e caloroso", cool: "Norte de Europa, fresco", nordic: "Extremo norte, verán curto", mild: "Sur de Europa, suave", inland: "Interior seco", warm: "Extremo sur, case sen xeadas", tropical: "Sen xeadas, tropical",
      cool_south: "Hemisferio sur, terras altas frescas", temperate_south: "Hemisferio sur, temperado con xeadas", mild_south: "Hemisferio sur, suave, xeadas febles", inland_south: "Hemisferio sur, interior seco", warm_south: "Hemisferio sur, case sen xeadas", subtropical_south: "Hemisferio sur, subtropical", tropical_south: "Hemisferio sur, tropical",
    },
    friends: "Boas veciñas",
    enemies: "Mellor non a carón de",
    months: ["X", "F", "M", "A", "M", "X", "X", "A", "S", "O", "N", "D"],
    months_long: ["xaneiro", "febreiro", "marzo", "abril", "maio", "xuño", "xullo", "agosto", "setembro", "outubro", "novembro", "decembro"],
  },
};

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Ignore case and accents, so "frisee" finds "Frisée".
const plain = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

class MoestuinGuide extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._filter = { query: "", group: "", when: "", sun: "", season: "", crop: "" };
    this._shown = PAGE;
    // Set before the element was defined? Then run it through the setter now.
    for (const key of ["context", "plant"]) {
      if (!Object.prototype.hasOwnProperty.call(this, key)) continue;
      const value = this[key];
      delete this[key];
      this[key] = value;
    }
  }

  set context(context) {
    const first = !this._context;
    const changed = !first && (context.language !== this._context.language || context.units.key !== this._context.units.key);
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (first || changed) this._load();
  }

  // Open the page of a plant from elsewhere in the app; "back" then returns there.
  set plant(id) {
    this._wanted = id;
    if (this._plants) this._openWanted();
  }

  _openWanted() {
    const id = this._wanted;
    this._wanted = null;
    this._plant = null;
    this._fromOutside = true;
    this._open(id);
  }

  get context() {
    return this._context;
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  _degrees(celsius) {
    const { degrees, sign } = this._context.units;
    return `${Math.round(degrees(celsius))} ${sign}`;
  }

  _call(message) {
    return this._context.hass.connection.sendMessagePromise({ ...message, language: TEXTS[this._context.language] ? this._context.language : "en" });
  }

  async _load() {
    this._plant = null;
    this._frame(`<p class="muted">${esc(this._t.loading)}</p>`);
    try {
      const { plants } = await this._call({ type: "moestuin/guide/list" });
      // Plants first, then their varieties.
      this._plants = plants
        .map((p) => ({ ...p, find: plain(`${p.name} ${p.search} ${p.type || ""}`) }))
        .sort((a, b) => (a.id !== a.crop_id) - (b.id !== b.crop_id));
      this._wanted ? this._openWanted() : this._renderList();
    } catch (err) {
      console.error("Harvestino: could not load the encyclopedia", err);
      this._frame(`<p>${esc(this._t.failed)}</p><button class="primary" id="retry">${esc(this._t.retry)}</button>`);
      this.shadowRoot.querySelector("#retry").addEventListener("click", () => this._load());
    }
  }

  _frame(html) {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="guide">${html}</div>`;
  }

  _icon(id, cls) {
    return `<img class="${cls}" src="/moestuin_static/icons/${esc(id)}.svg?v=${esc(this._context.version)}" alt="" loading="lazy">`;
  }

  // ---------- list ----------

  _matches() {
    const { query, group, when, sun, season, crop } = this._filter;
    const month = new Date().getMonth() + 1;
    const words = plain(query).split(/\s+/).filter(Boolean);
    const found = this._plants.filter((p) => {
      if (crop && (p.crop_id !== crop || p.id === crop)) return false;
      if (group && !p.groups.includes(group)) return false;
      if (sun && p.sun !== sun) return false;
      if (season && p.season !== season) return false;
      if (when === "sow" && ![...p.months.sow_indoors, ...p.months.sow_outdoors].includes(month)) return false;
      if ((when === "plant_out" || when === "harvest") && !p.months[when].includes(month)) return false;
      return words.every((word) => p.find.includes(word));
    });
    // Plants whose own name starts with the search come first.
    const start = words.join(" ");
    return start ? found.sort((a, b) => plain(b.name).startsWith(start) - plain(a.name).startsWith(start)) : found;
  }

  _strip(months) {
    const now = new Date().getMonth() + 1;
    return `<div class="strip" aria-hidden="true">${this._t.months
      .map((_, i) => {
        const active = Object.keys(ACTIONS).filter((a) => months[a].includes(i + 1));
        return `<span class="${i + 1 === now ? "now" : ""}">${active.map((a) => `<i style="background:${ACTIONS[a].color}"></i>`).join("")}</span>`;
      })
      .join("")}</div>`;
  }

  _renderList() {
    const t = this._t;
    const f = this._filter;
    const option = (value, label, current) => `<option value="${value}" ${value === current ? "selected" : ""}>${esc(label)}</option>`;
    const size = (group) => this._plants.filter((p) => !group || p.groups.includes(group)).length;
    this._frame(`
      <p class="muted intro">${esc(t.intro(this._plants.length))}</p>
      <input id="query" type="search" placeholder="${esc(t.search)}" aria-label="${esc(t.search)}" value="${esc(f.query)}">
      <div class="groups">${["", ...Object.keys(GROUPS)]
        .map((g) => `<button class="group" data-group="${g}" aria-pressed="${g === f.group}">${g ? this._icon(GROUPS[g], "gi") : ""}${esc(g ? t.groups[g] : t.all)} <small>${size(g)}</small></button>`)
        .join("")}</div>
      <div class="selects">
        <label>${esc(t.when)}<select id="when">${option("", t.any, f.when)}${Object.entries(t.now).map(([k, v]) => option(k, v, f.when)).join("")}</select></label>
        <label>${esc(t.sun)}<select id="sun">${option("", t.any_sun, f.sun)}${Object.entries(t.suns).map(([k, v]) => option(k, v, f.sun)).join("")}</select></label>
        <label id="season-label" hidden>${esc(t.season)}<select id="season"></select></label>
      </div>
      ${f.crop ? `<p class="only"><b>${esc(t.varieties_of(this._cropName(f.crop)))}</b> <button class="chip" id="clear">${esc(t.clear)} ✕</button></p>` : ""}
      <div class="legend">${Object.keys(ACTIONS).map((a) => `<span><i style="background:${ACTIONS[a].color}"></i>${esc(t.actions[a])}</span>`).join("")}</div>
      <div id="results"></div>`);
    const root = this.shadowRoot;
    const change = (key, value) => {
      this._filter[key] = value;
      this._shown = PAGE;
      this._renderResults();
    };
    root.querySelector("#query").addEventListener("input", (ev) => change("query", ev.target.value));
    root.querySelector("#when").addEventListener("change", (ev) => change("when", ev.target.value));
    root.querySelector("#sun").addEventListener("change", (ev) => change("sun", ev.target.value));
    root.querySelector("#season").addEventListener("change", (ev) => change("season", ev.target.value));
    root.querySelector("#clear")?.addEventListener("click", () => {
      this._filter.crop = "";
      this._shown = PAGE;
      this._renderList();
    });
    root.querySelectorAll("[data-group]").forEach((btn) =>
      btn.addEventListener("click", () => {
        root.querySelectorAll("[data-group]").forEach((other) => other.setAttribute("aria-pressed", String(other === btn)));
        change("group", btn.dataset.group);
      })
    );
    this._renderResults();
  }

  _cropName(id) {
    return this._plants.find((p) => p.id === id)?.name || id;
  }

  /** Offer early, mid and late, or winter and summer, only where it means something: with the potatoes, or the varieties of one crop. */
  _renderSeasons() {
    const t = this._t;
    const { group, crop } = this._filter;
    const scope = crop ? this._plants.filter((p) => p.crop_id === crop) : group === "potato" ? this._plants.filter((p) => p.groups.includes(group)) : [];
    const seasons = SEASONS.filter((s) => scope.some((p) => p.season === s));
    if (!seasons.includes(this._filter.season)) this._filter.season = "";
    this.shadowRoot.querySelector("#season-label").hidden = !seasons.length;
    this.shadowRoot.querySelector("#season").innerHTML = ["", ...seasons]
      .map((s) => `<option value="${s}" ${s === this._filter.season ? "selected" : ""}>${esc(s ? t.seasons[s] : t.any_season)}</option>`)
      .join("");
  }

  _showVarieties(crop, season = "") {
    this._plant = null;
    this._fromOutside = false;
    this._filter = { query: "", group: "", when: "", sun: "", season, crop };
    this._shown = PAGE;
    this._renderList();
    this.scrollIntoView({ block: "start" });
  }

  _renderResults() {
    const t = this._t;
    this._renderSeasons();
    const found = this._matches();
    const results = this.shadowRoot.querySelector("#results");
    results.innerHTML = found.length
      ? `<p class="muted count" role="status">${esc(t.count(found.length))}</p>
        <div class="grid">${found
          .slice(0, this._shown)
          .map((p) => `<button class="item" data-plant="${esc(p.id)}">
            ${this._icon(p.icon, "ii")}
            <span class="text"><b>${esc(p.name)}</b><span class="sub ${p.type ? "" : "latin"}">${esc(p.type || p.latin)}</span>${this._strip(p.months)}</span>
          </button>`)
          .join("")}</div>
        ${found.length > this._shown ? `<button class="primary more" id="more">${esc(t.more)}</button>` : ""}`
      : `<p class="none" role="status">${esc(t.none)}</p>`;
    results.querySelectorAll("[data-plant]").forEach((btn) => btn.addEventListener("click", () => this._open(btn.dataset.plant)));
    results.querySelector("#more")?.addEventListener("click", () => {
      this._shown += PAGE;
      this._renderResults();
    });
  }

  // ---------- one plant ----------

  async _open(id) {
    this._from = this._plant ? this._from : id;
    try {
      this._plant = await this._call({ type: "moestuin/guide/plant", plant_id: id });
      this._renderPlant();
    } catch (err) {
      console.error("Harvestino: could not open plant", err);
      this._frame(`<button class="link" id="back">‹ ${esc(this._t.back)}</button><p>${esc(this._t.failed)}</p>`);
      this.shadowRoot.querySelector("#back").addEventListener("click", () => this._close());
    }
  }

  _close() {
    this._plant = null;
    this._renderList();
    if (this._fromOutside) {
      this._fromOutside = false;
      this.dispatchEvent(new CustomEvent("moestuin-guide-back", { bubbles: true, composed: true }));
      return;
    }
    const button = [...this.shadowRoot.querySelectorAll("[data-plant]")].find((b) => b.dataset.plant === this._from);
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "center" });
  }

  _renderPlant() {
    const t = this._t;
    const p = this._plant;
    const now = new Date().getMonth() + 1;
    const tuber = p.plant_out.length && !p.sow_indoors.length && !p.sow_outdoors.length;
    const facts = [
      [t.facts.sun, t.suns[p.sun]],
      [t.facts.water, `${t.levels[p.water]}, ±${p.water_l_m2_week} ${t.week}`],
      [t.facts.feeding, t.levels[p.feeding]],
      [t.facts.soil, t.soils[p.soil]],
      [tuber ? t.facts.soil_temp : t.facts.germ, p.germination_min_c === null || p.germination_min_c === undefined ? null : this._degrees(p.germination_min_c)],
      [t.facts.min, this._degrees(p.min_temp_c)],
      [t.facts.row, `${p.spacing_cm} cm`],
      [t.facts.rows, p.row_spacing_cm ? `${p.row_spacing_cm} cm` : null],
      [t.facts.days, p.days_to_harvest && p.eaten !== false ? t.days(p.days_to_harvest) : null],
    ].filter(([, value]) => value);
    const from = p.expert_source;
    const source = from ? `<br><a class="link" href="${esc(from.url)}" target="_blank" rel="noopener noreferrer">${esc(t.source)}: ${esc(from.name)}</a>` : "";
    const tips = (keys) => keys.filter((k) => p.tips[k]).map((k) => `<h4>${esc(t.tips[k])}</h4><p>${esc(p.tips[k])}${k === "expert" ? source : ""}</p>`).join("");
    const rows = Object.keys(ACTIONS).filter((a) => p[a]?.length);
    const neighbours = (list, label, cls) =>
      list.length ? `<div class="nb"><h4>${esc(label)}</h4>${list.map((o) => `<button class="chip ${cls}" data-plant="${esc(o.id)}">${esc(o.name)}</button>`).join("")}</div>` : "";
    const variety = p.id !== p.crop_id;
    // The well-known varieties of the main list first.
    const kinds = variety ? [] : this._plants.filter((o) => o.crop_id === p.id && o.id !== p.id).sort((a, b) => b.main - a.main);
    const short = (o) => o.name.match(/'(.+)'/)?.[1] || o.name;
    const chips = (list) => list.slice(0, 12).map((o) => `<button class="chip" data-plant="${esc(o.id)}">${esc(short(o))}</button>`).join("");
    const bySeason = SEASONS.map((s) => [s, kinds.filter((o) => o.season === s)]).filter(([, list]) => list.length);
    this._frame(`
      <button class="link" id="back">‹ ${esc(this._fromOutside ? t.back_short : t.back)}</button>
      <div class="head">
        ${this._icon(p.icon, "hero")}
        <div>
          <h2 tabindex="-1">${esc(p.name)}</h2>
          ${p.type ? `<div>${esc(p.type)}</div>` : ""}
          <div class="latin muted">${esc(p.latin)}</div>
          ${variety ? `<button class="link" data-plant="${esc(p.crop_id)}">${esc(t.variety_of(this._cropName(p.crop_id)))}</button>` : ""}
          <div class="tags">${p.groups.map((g) => `<span>${esc(t.groups[g])}</span>`).join("")}${p.season ? `<span>${esc(t.seasons[p.season])}</span>` : ""}</div>
          <div class="act">
            <button class="primary" id="add">${esc(t.add)}</button>
            ${p.shop_url ? `<a class="link" href="${esc(p.shop_url)}" target="_blank" rel="noopener sponsored">${esc(t.buy)}</a>` : ""}
          </div>
          <div id="message" role="status"></div>
        </div>
      </div>
      ${p.tips.caution ? `<div class="caution"><b>${esc(t.caution)}</b> ${esc(p.tips.caution)}</div>` : ""}
      ${p.groups.includes("flower") ? `<div class="caution soft">${esc(t.flower_note)}</div>` : ""}
      ${p.tips.about ? `<section><h3>${esc(t.about)}</h3><p>${esc(p.tips.about)}</p></section>` : ""}
      <section><h3>${esc(t.calendar)}</h3>
        <table><thead><tr><th></th>${t.months.map((m, i) => `<th class="${i + 1 === now ? "now" : ""}" title="${esc(t.months_long[i])}">${m}</th>`).join("")}</tr></thead>
        <tbody>${rows
          .map((a) => `<tr><th>${esc(t.actions[a])}</th>${t.months
            .map((_, i) => `<td class="${i + 1 === now ? "now" : ""}">${p[a].includes(i + 1) ? `<i style="background:${ACTIONS[a].color}" title="${esc(t.actions[a])}: ${esc(t.months_long[i])}"></i>` : ""}</td>`)
            .join("")}</tr>`)
          .join("")}</tbody></table>
        ${p.pick ? `<p>${esc(p.eaten === false ? t.not_eaten : t.pick_any_time)}</p>` : ""}
        ${t.regions[p.region] ? `<div class="muted small region">${esc(t.region_own)}: ${esc(t.regions[p.region])}</div>` : ""}
      </section>
      <section><h3>${esc(t.needs)}</h3><dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        ${p.soils ? `<div class="soil"><moestuin-soil-fit language="${esc(this._context.language)}" help="all" own="${esc(p.garden_soil || "")}" soils="${esc(JSON.stringify(p.soils))}" acidity="${esc(JSON.stringify(p.acidity))}"></moestuin-soil-fit></div>` : ""}</section>
      <div class="two">
        <section><h3>${esc(t.grow)}</h3>${tips(["thinning", "water", "fertilizer", "care", "bolting", "expert"])}</section>
        ${p.eaten === false ? "" : `<section><h3>${esc(t.kitchen)}</h3>${tips(["taste", "cooking", "dishes", "flower"])}</section>`}
      </div>
      ${p.pruning ? `<section><h3>${esc(t.pruning)}</h3><div id="pruning"></div></section>` : ""}
      ${kinds.length ? `<section class="nb"><h3>${esc(t.varieties)}</h3>${bySeason.length
          ? bySeason.map(([s, list]) => `<h4>${esc(t.seasons[s])}</h4>${chips(list)}${list.length > 12 ? `<button class="link" data-season="${s}">${esc(t.all_varieties(list.length))}</button>` : ""}`).join("")
          : chips(kinds)}
        ${kinds.length > 12 ? `<div><button class="link" id="kinds">${esc(t.all_varieties(kinds.length))}</button></div>` : ""}</section>` : ""}
      ${p.friends.length || p.enemies.length ? `<section>${neighbours(p.friends, t.friends, "friend")}${neighbours(p.enemies, t.enemies, "enemy")}</section>` : ""}`);
    const root = this.shadowRoot;
    root.querySelector("#back").addEventListener("click", () => this._close());
    root.querySelector("#kinds")?.addEventListener("click", () => this._showVarieties(p.id));
    root.querySelectorAll("[data-season]").forEach((btn) => btn.addEventListener("click", () => this._showVarieties(p.id, btn.dataset.season)));
    root.querySelector("#add").addEventListener("click", (ev) => this._add(ev.currentTarget));
    root.querySelectorAll("[data-plant]").forEach((btn) => btn.addEventListener("click", () => this._open(btn.dataset.plant)));
    root.querySelector("#pruning")?.replaceWith(this._context.pruning({ crops: [p.crop_id] }));
    root.querySelector("h2").focus({ preventScroll: true });
    this.scrollIntoView({ block: "start" });
  }

  async _add(button) {
    const t = this._t;
    const message = this.shadowRoot.querySelector("#message");
    const { hass, dark } = this._context;
    button.disabled = true;
    button.textContent = t.adding;
    try {
      const { addWithStart } = await import(new URL(`./moestuin-start.js${new URL(import.meta.url).search}`, import.meta.url).href);
      message.textContent = (await addWithStart({ hass, dark, language: this._context.language, crop: this._plant.id })) ? t.added : "";
    } catch (err) {
      console.error("Harvestino: could not add plant", err);
      message.textContent = t.add_failed;
    }
    button.disabled = false;
    button.textContent = t.add;
  }
}

const STYLES = `
  :host { display: block; scroll-margin-top: 64px; --bg: #fbf7ec; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.3); }
  :host([dark]) { --bg: #1f2219; --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; }
  * { box-sizing: border-box; }
  .guide { color: var(--text); }
  button, input, select { font: inherit; color: inherit; }
  button { cursor: pointer; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  h2:focus { outline: none; }
  .muted { color: var(--muted); }
  .intro { margin: 0 0 8px; }
  #query { width: 100%; padding: 12px 14px; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); }
  .groups { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0; }
  .group { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 6px 12px; font-weight: 700; }
  .group small { font-weight: 400; color: var(--muted); }
  .group[aria-pressed="true"] { background: var(--soft); border-color: var(--green); color: var(--green-dark); }
  .gi { width: 22px; height: 22px; }
  .selects { display: flex; flex-wrap: wrap; gap: 12px; }
  .selects label:not([hidden]) { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; color: var(--muted); }
  select { padding: 7px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--text); }
  .region { margin-top: 8px; font-size: 0.85rem; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 12px 0 0; font-size: 0.82rem; color: var(--muted); }
  .legend span { display: inline-flex; align-items: center; gap: 5px; }
  .legend i { width: 11px; height: 11px; border-radius: 3px; }
  .count { margin: 10px 0 8px; font-size: 0.9rem; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr)); gap: 10px; }
  .item { display: flex; gap: 12px; align-items: center; text-align: left; border: 1px solid transparent; background: var(--surface); border-radius: 16px; padding: 10px 12px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  .item:hover { border-color: var(--green); }
  .ii { width: 52px; height: 52px; flex: none; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
  .sub { font-size: 0.82rem; color: var(--muted); }
  .latin { font-style: italic; }
  .strip { display: grid; grid-template-columns: repeat(12, 1fr); gap: 2px; margin-top: 4px; }
  .strip span { height: 9px; border-radius: 3px; background: rgba(120,130,100,0.15); display: flex; overflow: hidden; }
  .strip span.now { box-shadow: 0 0 0 1.5px var(--green); }
  .strip i { flex: 1; }
  .primary { background: var(--green); color: #fff; font-weight: 700; border: none; border-radius: 12px; padding: 10px 18px; }
  :host([dark]) .primary { color: #15200f; }
  .primary:disabled { opacity: 0.6; }
  .more { display: block; margin: 16px auto 0; }
  .none { padding: 24px 0; text-align: center; color: var(--muted); }
  .link { background: none; border: none; color: var(--green-dark); font-weight: 700; padding: 6px 0; text-decoration: none; }
  .link:hover { text-decoration: underline; }
  .head { display: flex; gap: 20px; align-items: center; margin: 8px 0 14px; flex-wrap: wrap; }
  .head > div { flex: 1; min-width: 220px; }
  .hero { width: 128px; height: 128px; background: radial-gradient(closest-side, rgba(214, 226, 188, 0.9), rgba(214, 226, 188, 0)), #fbf6e9; border-radius: 24px; padding: 14px; }
  h2 { margin: 0 0 2px; font-size: 1.5rem; line-height: 1.2; }
  h3 { margin: 0 0 8px; font-size: 1.05rem; }
  h4 { margin: 10px 0 2px; font-size: 0.9rem; }
  p { line-height: 1.45; }
  section p { margin: 0; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
  .tags span { background: var(--soft); color: var(--green-dark); border-radius: 999px; padding: 2px 10px; font-size: 0.82rem; font-weight: 700; }
  .act { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
  #message { font-weight: 700; color: var(--green-dark); margin-top: 6px; }
  #message:empty { display: none; }
  .caution { background: #fdf0c8; color: #5c4400; border-radius: 14px; padding: 10px 14px; margin-bottom: 10px; line-height: 1.4; }
  .caution.soft { background: var(--soft); color: var(--text); font-size: 0.9rem; }
  section { background: var(--surface); border-radius: 18px; padding: 14px 16px; margin-bottom: 12px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 0 12px; align-items: start; }
  table { width: 100%; color: inherit; border-collapse: separate; border-spacing: 2px; table-layout: fixed; font-size: 0.85rem; }
  th:first-child { width: 30%; text-align: left; font-weight: 400; overflow-wrap: anywhere; }
  thead th { font-weight: 700; color: var(--muted); }
  thead th.now { color: var(--green-dark); text-decoration: underline; }
  td { height: 20px; padding: 0; border-radius: 5px; background: rgba(120,130,100,0.13); }
  td i { display: block; height: 20px; border-radius: 5px; }
  .soil { margin-top: 14px; }
  dl { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px 14px; margin: 0; }
  dt { font-size: 0.8rem; color: var(--muted); }
  dd { margin: 0; font-weight: 700; }
  .only { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 12px 0 0; }
  .nb h4 { margin-top: 4px; }
  .chip { border: none; border-radius: 999px; padding: 5px 12px; margin: 4px 6px 4px 0; font-size: 0.85rem; background: #dcf1d6; color: #2f6f38; }
  .chip.enemy { background: #f9d9d2; color: #94301a; }
`;

if (!customElements.get("moestuin-guide")) customElements.define("moestuin-guide", MoestuinGuide);
