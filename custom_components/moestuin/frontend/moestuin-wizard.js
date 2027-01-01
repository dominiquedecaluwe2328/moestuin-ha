/*
 * Harvestino setup wizard: a few questions, a suggestion, and your garden is ready.
 * Shown by the card and the sidebar app while the garden is still empty.
 */

import { errorText } from "./moestuin-error.js";

const ICONS = "/moestuin_static/icons";
// The version of this file, so that the browser can keep the pictures until the next update.
const ICON_VERSION = new URL(import.meta.url).search;
const LATER_KEY = "moestuin-wizard-later";
const FOODS = ["salad", "fruiting", "roots", "legumes", "cabbages", "leafy", "onions", "herbs", "fruit"];

// Icon per answer: mdi icons, or a crop drawing for the food groups.
const ANSWER_ICONS = {
  place: { garden: "mdi:shovel", raised: "mdi:package-variant", balcony: "mdi:balcony" },
  size: { small: "mdi:size-s", medium: "mdi:size-m", large: "mdi:size-l" },
  soil: { sand: "mdi:beach", clay: "mdi:pot-mix-outline", loam: "mdi:layers", peat: "mdi:water", mixed: "mdi:shovel", unknown: "mdi:help" },
  sun: { full_sun: "mdi:white-balance-sunny", partial_shade: "mdi:weather-partly-cloudy", shade: "mdi:tree" },
  experience: { beginner: "mdi:sprout", experienced: "mdi:tree" },
};
const FOOD_ICONS = {
  salad: "lettuce", fruiting: "tomato", roots: "carrot", legumes: "green_bean", cabbages: "broccoli",
  leafy: "spinach", onions: "onion", herbs: "basil", fruit: "strawberry",
};

// Polish counts in three ways: 1 roślina, 2 rośliny, 5 roślin.
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

const TEXTS = {
  nl: {
    title: "Welkom bij Harvestino!",
    intro: "Beantwoord een paar vragen en je moestuin staat klaar.",
    later: "Liever zelf beginnen",
    examples: "Kies een voorbeeldtuin",
    back: "Terug",
    next: "Verder",
    step: (n, total) => `Vraag ${n} van ${total}`,
    questions: {
      place: "Waar ga je tuinieren?",
      size: { garden: "Hoe groot is je moestuin?", raised: "Hoeveel ruimte heb je voor bakken?", balcony: "Hoeveel potten passen er?" },
      soil: "Wat voor grond heb je?",
      sun: "Hoeveel zon krijgt de plek?",
      experience: "Heb je al vaker een moestuin gehad?",
      foods: "Wat eet je graag?",
    },
    foods_hint: "Kies er zoveel je wilt. Kies je niets, dan krijg je van alles wat.",
    answers: {
      place: { garden: ["Tuin", "in de volle grond"], raised: ["Verhoogde bakken", "met potgrond"], balcony: ["Balkon of terras", "in potten"] },
      size: {
        garden: { small: ["Klein", "2 bedden, tot 10 m²"], medium: ["Gemiddeld", "4 bedden, 10 tot 30 m²"], large: ["Groot", "6 bedden, meer dan 30 m²"] },
        raised: { small: ["2 bakken", "een klein begin"], medium: ["4 bakken", "genoeg voor afwisseling"], large: ["6 bakken", "een flinke moestuin"] },
        balcony: { small: ["4 potten", "een klein begin"], medium: ["8 potten", "een groen balkon"], large: ["12 potten", "zoveel mogelijk"] },
      },
      soil: {
        sand: ["Zand", "los, water zakt snel weg"], clay: ["Klei", "zwaar en plakkerig"], loam: ["Leem", "kruimelig en vruchtbaar"],
        peat: ["Veen", "donker en vochtig"], mixed: ["Zelf gemengd", "met tuinaarde of potgrond"], unknown: ["Weet ik niet", "geen probleem"],
      },
      sun: { full_sun: ["Volle zon", "6 uur of meer per dag"], partial_shade: ["Halfschaduw", "3 tot 6 uur per dag"], shade: ["Schaduw", "minder dan 3 uur per dag"] },
      experience: { beginner: ["Nee, ik begin net", "we kiezen makkelijke gewassen"], experienced: ["Ja, ik heb ervaring", "er mag ook iets lastigers bij"] },
      foods: {
        salad: "Salades", fruiting: "Tomaat, courgette en meer", roots: "Wortels en aardappelen", legumes: "Bonen en erwten",
        cabbages: "Kolen", leafy: "Bladgroenten", onions: "Uien, prei en knoflook", herbs: "Kruiden", fruit: "Fruit",
      },
    },
    show: "Laat mijn moestuin zien",
    busy: "Even kijken wat bij je past…",
    proposal: "Dit past bij jou",
    neighbours: "Goede buren staan bij elkaar.",
    proposal_hint: "Tik op een gewas als je het niet wilt. Alles is later aan te passen.",
    empty_bed: "Nog vrij",
    first: "Je eerste klussen",
    actions: { sow_indoors: "binnen zaaien", sow_outdoors: "buiten zaaien", plant_out: "uitplanten", set_out: "poten" },
    now: "nu",
    months: ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
    missing: {
      pots: (food) => `${food}: groeit niet goed in potten.`,
      shade: (food) => `${food}: heeft meer zon nodig dan deze plek krijgt.`,
      space: (food) => `${food}: heeft meer ruimte nodig.`,
      difficult: (food) => `${food}: is nog lastig als je net begint.`,
      room: (food) => `${food}: hier was geen plek meer voor.`,
    },
    soil_tip: {
      sand: "Zandgrond droogt snel uit. Werk voor het zaaien compost door de grond en geef bij droogte wat vaker water.",
      clay: "Loop niet op natte klei en spit hem niet als hij plakt. Met elk jaar een laag compost wordt hij losser.",
      loam: "Leem is fijne grond voor bijna alles. Een laagje compost per jaar is genoeg.",
      peat: "Veen houdt veel water vast en is vaak zuur. Een beetje kalk, ruim voor het zaaien, helpt.",
      mixed: "Een mengsel zakt elk jaar wat in. Vul het in het voorjaar aan met een laag compost.",
      unknown: "Knijp een handje vochtige grond samen. Valt het uit elkaar, dan is het zand. Blijft het een gladde bal, dan is het klei.",
      raised: "Vul je bakken met een mengsel van potgrond en compost, en vul ze elk jaar voor het seizoen bij.",
      balcony: "Neem potten met gaten in de bodem en geef bij warm weer elke dag water. Voor tomaten en aardappelen is een grote pot nodig.",
    },
    use: "Zet mijn moestuin klaar",
    saving: "Moestuin klaarzetten…",
    failed: "Dat lukte niet. Probeer het nog eens.",
    done: "Je moestuin staat klaar!",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "gewas" : "gewassen"} in ${beds}. Leg in de plantagenda vast wanneer je zaait of plant, dan houdt Harvestino de rest bij.`,
    beds: { garden: (n) => `${n} bedden`, raised: (n) => `${n} bakken`, balcony: (n) => `${n} potten` },
    open: "Naar mijn moestuin",
  },
  en: {
    title: "Welcome to Harvestino!",
    intro: "Answer a few questions and your vegetable garden is ready.",
    later: "I'd rather start myself",
    examples: "Choose an example garden",
    back: "Back",
    next: "Next",
    step: (n, total) => `Question ${n} of ${total}`,
    questions: {
      place: "Where are you going to garden?",
      size: { garden: "How big is your vegetable garden?", raised: "How much room do you have for raised beds?", balcony: "How many pots fit?" },
      soil: "What kind of soil do you have?",
      sun: "How much sun does it get?",
      experience: "Have you grown vegetables before?",
      foods: "What do you like to eat?",
    },
    foods_hint: "Choose as many as you like. Choose none and you get a bit of everything.",
    answers: {
      place: { garden: ["Garden", "in open ground"], raised: ["Raised beds", "with potting soil"], balcony: ["Balcony or patio", "in pots"] },
      size: {
        garden: { small: ["Small", "2 beds, up to 10 m²"], medium: ["Medium", "4 beds, 10 to 30 m²"], large: ["Large", "6 beds, over 30 m²"] },
        raised: { small: ["2 raised beds", "a small start"], medium: ["4 raised beds", "enough for variety"], large: ["6 raised beds", "a serious garden"] },
        balcony: { small: ["4 pots", "a small start"], medium: ["8 pots", "a green balcony"], large: ["12 pots", "as many as possible"] },
      },
      soil: {
        sand: ["Sand", "loose, drains quickly"], clay: ["Clay", "heavy and sticky"], loam: ["Loam", "crumbly and fertile"],
        peat: ["Peat", "dark and moist"], mixed: ["Own mix", "with topsoil or potting soil"], unknown: ["I don't know", "no problem"],
      },
      sun: { full_sun: ["Full sun", "6 hours a day or more"], partial_shade: ["Partial shade", "3 to 6 hours a day"], shade: ["Shade", "less than 3 hours a day"] },
      experience: { beginner: ["No, I'm just starting", "we choose easy crops"], experienced: ["Yes, I have experience", "something harder is fine too"] },
      foods: {
        salad: "Salads", fruiting: "Tomatoes, courgettes and more", roots: "Roots and potatoes", legumes: "Beans and peas",
        cabbages: "Cabbages", leafy: "Leafy greens", onions: "Onions, leeks and garlic", herbs: "Herbs", fruit: "Fruit",
      },
    },
    show: "Show my garden",
    busy: "Finding what suits you…",
    proposal: "This suits you",
    neighbours: "Good neighbours are together.",
    proposal_hint: "Tap a crop if you don't want it. You can change everything later.",
    empty_bed: "Still free",
    first: "Your first jobs",
    actions: { sow_indoors: "sow indoors", sow_outdoors: "sow outdoors", plant_out: "plant out", set_out: "set out" },
    now: "now",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    missing: {
      pots: (food) => `${food}: does not grow well in pots.`,
      shade: (food) => `${food}: needs more sun than this place gets.`,
      space: (food) => `${food}: needs more space.`,
      difficult: (food) => `${food}: still tricky when you are just starting.`,
      room: (food) => `${food}: there was no room left for this.`,
    },
    soil_tip: {
      sand: "Sandy soil dries out quickly. Work in compost before sowing and water a little more often in dry weather.",
      clay: "Don't walk on wet clay and don't dig it while it is sticky. A layer of compost every year makes it looser.",
      loam: "Loam suits almost everything. A thin layer of compost a year is enough.",
      peat: "Peat holds a lot of water and is often acidic. A little lime, well before sowing, helps.",
      mixed: "A mix sinks a little every year. Top it up with a layer of compost in spring.",
      unknown: "Squeeze a handful of moist soil. If it falls apart it is sand. If it stays a smooth ball it is clay.",
      raised: "Fill your raised beds with a mix of potting soil and compost, and top them up every year before the season.",
      balcony: "Use pots with holes in the bottom and water every day in warm weather. Tomatoes and potatoes need a large pot.",
    },
    use: "Set up my garden",
    saving: "Setting up your garden…",
    failed: "That didn't work. Please try again.",
    done: "Your garden is ready!",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "crop" : "crops"} in ${beds}. Record in the planting diary when you sow or plant, and Harvestino keeps track of the rest.`,
    beds: { garden: (n) => `${n} beds`, raised: (n) => `${n} raised beds`, balcony: (n) => `${n} pots` },
    open: "Go to my garden",
  },
  fr: {
    title: "Bienvenue dans Harvestino !",
    intro: "Répondez à quelques questions et votre potager est prêt.",
    later: "Je préfère commencer seul",
    examples: "Choisir un potager modèle",
    back: "Retour",
    next: "Suivant",
    step: (n, total) => `Question ${n} sur ${total}`,
    questions: {
      place: "Où allez-vous jardiner ?",
      size: { garden: "Quelle est la taille de votre potager ?", raised: "Combien de place avez-vous pour des bacs ?", balcony: "Combien de pots avez-vous la place de mettre ?" },
      soil: "Quel type de sol avez-vous ?",
      sun: "Combien de soleil l'endroit reçoit-il ?",
      experience: "Avez-vous déjà cultivé des légumes ?",
      foods: "Qu'aimez-vous manger ?",
    },
    foods_hint: "Choisissez-en autant que vous voulez. Sans choix, vous aurez un peu de tout.",
    answers: {
      place: { garden: ["Jardin", "en pleine terre"], raised: ["Bacs", "avec du terreau"], balcony: ["Balcon ou terrasse", "en pots"] },
      size: {
        garden: { small: ["Petit", "2 planches, jusqu'à 10 m²"], medium: ["Moyen", "4 planches, 10 à 30 m²"], large: ["Grand", "6 planches, plus de 30 m²"] },
        raised: { small: ["2 bacs", "un petit début"], medium: ["4 bacs", "de quoi varier"], large: ["6 bacs", "un vrai potager"] },
        balcony: { small: ["4 pots", "un petit début"], medium: ["8 pots", "un balcon vert"], large: ["12 pots", "le plus possible"] },
      },
      soil: {
        sand: ["Sable", "léger, sèche vite"], clay: ["Argile", "lourd et collant"], loam: ["Limon", "friable et fertile"],
        peat: ["Tourbe", "sombre et humide"], mixed: ["Mélange maison", "avec terre de jardin ou terreau"], unknown: ["Je ne sais pas", "ce n'est pas grave"],
      },
      sun: { full_sun: ["Plein soleil", "6 heures par jour ou plus"], partial_shade: ["Mi-ombre", "3 à 6 heures par jour"], shade: ["Ombre", "moins de 3 heures par jour"] },
      experience: { beginner: ["Non, je débute", "nous choisissons des cultures faciles"], experienced: ["Oui, j'ai de l'expérience", "plus difficile, ça va aussi"] },
      foods: {
        salad: "Salades", fruiting: "Tomates, courgettes et compagnie", roots: "Racines et pommes de terre", legumes: "Haricots et pois",
        cabbages: "Choux", leafy: "Légumes-feuilles", onions: "Oignons, poireaux et ail", herbs: "Aromatiques", fruit: "Fruits",
      },
    },
    show: "Voir mon potager",
    busy: "Recherche de ce qui vous convient…",
    proposal: "Voici ce qui vous convient",
    neighbours: "Les bons voisins sont ensemble.",
    proposal_hint: "Touchez une culture si vous n'en voulez pas. Vous pourrez tout changer plus tard.",
    empty_bed: "Encore libre",
    first: "Vos premières tâches",
    actions: { sow_indoors: "semer à l'intérieur", sow_outdoors: "semer dehors", plant_out: "planter dehors", set_out: "planter" },
    now: "maintenant",
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    missing: {
      pots: (food) => `${food} : ne pousse pas bien en pot.`,
      shade: (food) => `${food} : il faut plus de soleil que cet endroit n'en reçoit.`,
      space: (food) => `${food} : il faut plus de place.`,
      difficult: (food) => `${food} : encore un peu difficile quand on débute.`,
      room: (food) => `${food} : il ne restait plus de place.`,
    },
    soil_tip: {
      sand: "Un sol sableux sèche vite. Incorporez du compost avant de semer et arrosez un peu plus souvent par temps sec.",
      clay: "Ne marchez pas sur l'argile humide et ne la bêchez pas quand elle colle. Une couche de compost chaque année l'allège.",
      loam: "Le limon convient à presque tout. Une fine couche de compost par an suffit.",
      peat: "La tourbe retient beaucoup d'eau et est souvent acide. Un peu de chaux, bien avant les semis, aide.",
      mixed: "Un mélange se tasse un peu chaque année. Complétez-le au printemps avec une couche de compost.",
      unknown: "Pressez une poignée de terre humide. Si elle s'effrite, c'est du sable. Si elle reste en boule lisse, c'est de l'argile.",
      raised: "Remplissez vos bacs d'un mélange de terreau et de compost, et complétez-les chaque année avant la saison.",
      balcony: "Utilisez des pots percés et arrosez chaque jour par temps chaud. Les tomates et les pommes de terre ont besoin d'un grand pot.",
    },
    use: "Créer mon potager",
    saving: "Création de votre potager…",
    failed: "Cela n'a pas fonctionné. Réessayez.",
    done: "Votre potager est prêt !",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "culture" : "cultures"} dans ${beds}. Notez dans le journal quand vous semez ou plantez, et Harvestino s'occupe du reste.`,
    beds: { garden: (n) => `${n} planches`, raised: (n) => `${n} bacs`, balcony: (n) => `${n} pots` },
    open: "Aller à mon potager",
  },
  de: {
    title: "Willkommen bei Harvestino!",
    intro: "Beantworte ein paar Fragen und dein Gemüsegarten ist fertig.",
    later: "Ich fange lieber selbst an",
    examples: "Beispielgarten wählen",
    back: "Zurück",
    next: "Weiter",
    step: (n, total) => `Frage ${n} von ${total}`,
    questions: {
      place: "Wo möchtest du gärtnern?",
      size: { garden: "Wie groß ist dein Gemüsegarten?", raised: "Wie viel Platz hast du für Hochbeete?", balcony: "Wie viele Töpfe passen hin?" },
      soil: "Was für einen Boden hast du?",
      sun: "Wie viel Sonne gibt es dort?",
      experience: "Hast du schon einmal Gemüse angebaut?",
      foods: "Was isst du gern?",
    },
    foods_hint: "Wähle so viel du möchtest. Wählst du nichts, bekommst du von allem etwas.",
    answers: {
      place: { garden: ["Garten", "im Freiland"], raised: ["Hochbeete", "mit Pflanzerde"], balcony: ["Balkon oder Terrasse", "in Töpfen"] },
      size: {
        garden: { small: ["Klein", "2 Beete, bis 10 m²"], medium: ["Mittel", "4 Beete, 10 bis 30 m²"], large: ["Groß", "6 Beete, über 30 m²"] },
        raised: { small: ["2 Hochbeete", "ein kleiner Anfang"], medium: ["4 Hochbeete", "genug für Abwechslung"], large: ["6 Hochbeete", "ein richtiger Garten"] },
        balcony: { small: ["4 Töpfe", "ein kleiner Anfang"], medium: ["8 Töpfe", "ein grüner Balkon"], large: ["12 Töpfe", "so viel wie möglich"] },
      },
      soil: {
        sand: ["Sand", "locker, trocknet schnell"], clay: ["Ton", "schwer und klebrig"], loam: ["Lehm", "krümelig und fruchtbar"],
        peat: ["Moorboden", "dunkel und feucht"], mixed: ["Eigene Mischung", "mit Gartenerde oder Pflanzerde"], unknown: ["Weiß ich nicht", "kein Problem"],
      },
      sun: { full_sun: ["Volle Sonne", "6 Stunden am Tag oder mehr"], partial_shade: ["Halbschatten", "3 bis 6 Stunden am Tag"], shade: ["Schatten", "weniger als 3 Stunden am Tag"] },
      experience: { beginner: ["Nein, ich fange gerade an", "wir wählen einfache Kulturen"], experienced: ["Ja, ich habe Erfahrung", "es darf auch schwieriger sein"] },
      foods: {
        salad: "Salate", fruiting: "Tomaten, Zucchini und mehr", roots: "Wurzelgemüse und Kartoffeln", legumes: "Bohnen und Erbsen",
        cabbages: "Kohl", leafy: "Blattgemüse", onions: "Zwiebeln, Lauch und Knoblauch", herbs: "Kräuter", fruit: "Obst",
      },
    },
    show: "Meinen Garten zeigen",
    busy: "Ich suche, was zu dir passt…",
    proposal: "Das passt zu dir",
    neighbours: "Gute Nachbarn stehen zusammen.",
    proposal_hint: "Tippe eine Kultur an, wenn du sie nicht möchtest. Du kannst später alles ändern.",
    empty_bed: "Noch frei",
    first: "Deine ersten Aufgaben",
    actions: { sow_indoors: "drinnen säen", sow_outdoors: "draußen säen", plant_out: "auspflanzen", set_out: "stecken" },
    now: "jetzt",
    months: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
    missing: {
      pots: (food) => `${food}: wächst nicht gut in Töpfen.`,
      shade: (food) => `${food}: braucht mehr Sonne, als es hier gibt.`,
      space: (food) => `${food}: braucht mehr Platz.`,
      difficult: (food) => `${food}: für den Anfang noch etwas schwierig.`,
      room: (food) => `${food}: dafür war kein Platz mehr.`,
    },
    soil_tip: {
      sand: "Sandboden trocknet schnell aus. Arbeite vor der Aussaat Kompost ein und gieße bei Trockenheit etwas öfter.",
      clay: "Tritt nicht auf nassen Tonboden und grabe ihn nicht um, solange er klebt. Jedes Jahr eine Schicht Kompost macht ihn lockerer.",
      loam: "Lehm eignet sich für fast alles. Eine dünne Schicht Kompost pro Jahr reicht.",
      peat: "Moorboden hält viel Wasser und ist oft sauer. Etwas Kalk, lange vor der Aussaat, hilft.",
      mixed: "Eine Mischung sackt jedes Jahr etwas zusammen. Fülle sie im Frühjahr mit einer Schicht Kompost auf.",
      unknown: "Drücke eine Handvoll feuchte Erde. Zerfällt sie, ist es Sand. Bleibt sie eine glatte Kugel, ist es Ton.",
      raised: "Fülle deine Hochbeete mit einer Mischung aus Pflanzerde und Kompost und fülle sie jedes Jahr vor der Saison auf.",
      balcony: "Nimm Töpfe mit Löchern im Boden und gieße bei warmem Wetter täglich. Tomaten und Kartoffeln brauchen einen großen Topf.",
    },
    use: "Meinen Garten anlegen",
    saving: "Dein Garten wird angelegt…",
    failed: "Das hat nicht geklappt. Versuche es noch einmal.",
    done: "Dein Garten ist fertig!",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "Kultur" : "Kulturen"} in ${beds}. Trage im Gartentagebuch ein, wann du säst oder pflanzt, den Rest behält Harvestino im Blick.`,
    beds: { garden: (n) => `${n} Beeten`, raised: (n) => `${n} Hochbeeten`, balcony: (n) => `${n} Töpfen` },
    open: "Zu meinem Garten",
  },
  it: {
    title: "Ti diamo il benvenuto in Harvestino!", intro: "Rispondi a poche domande e il tuo orto è pronto.", later: "Preferisco iniziare senza guida", examples: "Scegli un orto di esempio", back: "Indietro", next: "Avanti", step: (n, total) => `Domanda ${n} di ${total}`,
    questions: { place: "Dove vuoi coltivare?", size: { garden: "Quanto è grande il tuo orto?", raised: "Quanto spazio hai per le aiuole rialzate?", balcony: "Quanti vasi ci stanno?" }, soil: "Che tipo di terreno hai?", sun: "Quanto sole prende?", experience: "Hai già coltivato ortaggi?", foods: "Che cosa ti piace mangiare?" },
    foods_hint: "Scegline quanti ne vuoi. Se non scegli niente, avrai un po' di tutto.",
    answers: {
      place: { garden: ["Giardino", "in piena terra"], raised: ["Aiuole rialzate", "con terriccio"], balcony: ["Balcone o terrazza", "in vaso"] },
      size: {
        garden: { small: ["Piccolo", "2 aiuole, fino a 10 m²"], medium: ["Medio", "4 aiuole, da 10 a 30 m²"], large: ["Grande", "6 aiuole, oltre 30 m²"] },
        raised: { small: ["2 aiuole rialzate", "un piccolo inizio"], medium: ["4 aiuole rialzate", "abbastanza per variare"], large: ["6 aiuole rialzate", "un orto vero e proprio"] },
        balcony: { small: ["4 vasi", "un piccolo inizio"], medium: ["8 vasi", "un balcone verde"], large: ["12 vasi", "il più possibile"] },
      },
      soil: { sand: ["Sabbia", "sciolta, si asciuga in fretta"], clay: ["Argilla", "pesante e appiccicosa"], loam: ["Medio impasto", "friabile e fertile"], peat: ["Torba", "scura e umida"], mixed: ["Miscela propria", "con terra da giardino o terriccio"], unknown: ["Non lo so", "nessun problema"] },
      sun: { full_sun: ["Pieno sole", "6 ore al giorno o più"], partial_shade: ["Mezz'ombra", "da 3 a 6 ore al giorno"], shade: ["Ombra", "meno di 3 ore al giorno"] },
      experience: { beginner: ["No, sto iniziando", "scegliamo colture facili"], experienced: ["Sì, ho esperienza", "va bene anche qualcosa di più difficile"] },
      foods: { salad: "Insalate", fruiting: "Pomodori, zucchine e simili", roots: "Radici e patate", legumes: "Fagioli e piselli", cabbages: "Cavoli", leafy: "Verdure a foglia", onions: "Cipolle, porri e aglio", herbs: "Erbe aromatiche", fruit: "Frutta" },
    },
    show: "Mostra il mio orto", busy: "Cerco quello che fa per te…", proposal: "Questo fa per te", neighbours: "I buoni vicini sono insieme.", proposal_hint: "Tocca una coltura se non la vuoi. Potrai cambiare tutto anche dopo.", empty_bed: "Ancora libera", first: "I primi lavori",
    actions: { sow_indoors: "semina al chiuso", sow_outdoors: "semina all'aperto", plant_out: "trapianta fuori", set_out: "pianta" }, now: "ora", months: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
    missing: { pots: (food) => `${food}: in vaso non cresce bene.`, shade: (food) => `${food}: ha bisogno di più sole di quello che c'è qui.`, space: (food) => `${food}: ha bisogno di più spazio.`, difficult: (food) => `${food}: ancora difficile per chi inizia.`, room: (food) => `${food}: non c'era più posto.` },
    soil_tip: { sand: "Il terreno sabbioso si asciuga in fretta. Prima di seminare mescola compost e con il secco annaffia un po' più spesso.", clay: "Non calpestare l'argilla bagnata e non vangarla quando è appiccicosa. Uno strato di compost ogni anno la rende più sciolta.", loam: "Il medio impasto va bene per quasi tutto. Basta uno strato sottile di compost all'anno.", peat: "La torba trattiene molta acqua ed è spesso acida. Aiuta un po' di calce, molto prima di seminare.", mixed: "Una miscela si abbassa un po' ogni anno. In primavera rabboccala con uno strato di compost.", unknown: "Stringi un pugno di terra umida. Se si sbriciola è sabbia. Se resta una pallina liscia è argilla.", raised: "Riempi le aiuole rialzate con terriccio e compost e rabboccale ogni anno prima della stagione.", balcony: "Usa vasi con fori sul fondo e con il caldo annaffia ogni giorno. Pomodori e patate vogliono un vaso grande." },
    use: "Crea il mio orto", saving: "Preparo il tuo orto…", failed: "Non ha funzionato. Riprova.", done: "Il tuo orto è pronto!", done_text: (plants, beds) => `${plants} ${plants === 1 ? "coltura" : "colture"} in ${beds}. Annota nel diario quando semini o pianti: al resto pensa Harvestino.`, beds: { garden: (n) => `${n} aiuole`, raised: (n) => `${n} aiuole rialzate`, balcony: (n) => `${n} vasi` }, open: "Vai al mio orto",
  },
  pl: {
    title: "Witaj w Harvestino!", intro: "Odpowiedz na kilka pytań, a Twój ogród będzie gotowy.", later: "Wolę zacząć bez kreatora", examples: "Wybierz przykładowy ogród", back: "Wstecz", next: "Dalej", step: (n, total) => `Pytanie ${n} z ${total}`,
    questions: { place: "Gdzie chcesz uprawiać?", size: { garden: "Jak duży jest Twój ogród warzywny?", raised: "Ile masz miejsca na podwyższone grządki?", balcony: "Ile donic się zmieści?" }, soil: "Jaką masz glebę?", sun: "Ile jest tam słońca?", experience: "Czy to Twoje pierwsze warzywa?", foods: "Co lubisz jeść?" },
    foods_hint: "Wybierz, ile chcesz. Bez wyboru dostaniesz wszystkiego po trochu.",
    answers: {
      place: { garden: ["Ogród", "w gruncie"], raised: ["Podwyższone grządki", "z podłożem"], balcony: ["Balkon lub taras", "w donicach"] },
      size: {
        garden: { small: ["Mały", "2 grządki, do 10 m²"], medium: ["Średni", "4 grządki, 10 do 30 m²"], large: ["Duży", "6 grządek, ponad 30 m²"] },
        raised: { small: ["2 podwyższone grządki", "na dobry początek"], medium: ["4 podwyższone grządki", "wystarczy na różne rośliny"], large: ["6 podwyższonych grządek", "prawdziwy ogród"] },
        balcony: { small: ["4 donice", "na dobry początek"], medium: ["8 donic", "zielony balkon"], large: ["12 donic", "ile się da"] },
      },
      soil: { sand: ["Piasek", "luźny, szybko wysycha"], clay: ["Ił", "ciężki i lepki"], loam: ["Glina uprawna", "krucha i żyzna"], peat: ["Torf", "ciemny i wilgotny"], mixed: ["Własna mieszanka", "z ziemią ogrodową lub podłożem"], unknown: ["Nie wiem", "nic nie szkodzi"] },
      sun: { full_sun: ["Pełne słońce", "6 godzin dziennie lub więcej"], partial_shade: ["Półcień", "3 do 6 godzin dziennie"], shade: ["Cień", "mniej niż 3 godziny dziennie"] },
      experience: { beginner: ["Tak, dopiero zaczynam", "wybierzemy łatwe rośliny"], experienced: ["Nie, mam doświadczenie", "może być też coś trudniejszego"] },
      foods: { salad: "Sałaty", fruiting: "Pomidory, cukinie i podobne", roots: "Korzeniowe i ziemniaki", legumes: "Fasola i groch", cabbages: "Kapustne", leafy: "Warzywa liściowe", onions: "Cebula, por i czosnek", herbs: "Zioła", fruit: "Owoce" },
    },
    show: "Pokaż mój ogród", busy: "Szukam czegoś dla Ciebie…", proposal: "To do Ciebie pasuje", neighbours: "Dobrzy sąsiedzi rosną razem.", proposal_hint: "Dotknij rośliny, jeśli jej nie chcesz. Później możesz wszystko zmienić.", empty_bed: "Jeszcze wolna", first: "Pierwsze prace",
    actions: { sow_indoors: "siew w domu", sow_outdoors: "siew do gruntu", plant_out: "wysadzanie", set_out: "sadzenie" }, now: "teraz", months: ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"],
    missing: { pots: (food) => `${food}: słabo rośnie w donicach.`, shade: (food) => `${food}: potrzeba więcej słońca, niż jest w tym miejscu.`, space: (food) => `${food}: potrzeba więcej miejsca.`, difficult: (food) => `${food}: na początek jeszcze zbyt trudne.`, room: (food) => `${food}: zabrakło już miejsca.` },
    soil_tip: { sand: "Piaszczysta ziemia szybko wysycha. Przed siewem wmieszaj kompost, a w suche dni podlewaj trochę częściej.", clay: "Nie chodź po mokrej, ciężkiej ziemi i nie kop, gdy się lepi. Warstwa kompostu co roku ją rozluźni.", loam: "Glina uprawna pasuje prawie do wszystkiego. Wystarczy cienka warstwa kompostu rocznie.", peat: "Torf trzyma dużo wody i często jest kwaśny. Pomaga odrobina wapna, na długo przed siewem.", mixed: "Mieszanka co roku trochę osiada. Wiosną uzupełnij ją warstwą kompostu.", unknown: "Ściśnij garść wilgotnej ziemi. Jeśli się rozsypie, to piasek. Jeśli zostanie gładka kulka, to ciężki ił.", raised: "Napełnij podwyższone grządki mieszanką podłoża i kompostu i co roku przed sezonem uzupełniaj.", balcony: "Używaj donic z otworami w dnie i w ciepłe dni podlewaj codziennie. Pomidory i ziemniaki potrzebują dużej donicy." },
    use: "Urządź mój ogród", saving: "Urządzam Twój ogród…", failed: "Nie udało się. Spróbuj ponownie.", done: "Twój ogród jest gotowy!", done_text: (plants, beds) => `${plants} ${plural(plants, "gatunek", "gatunki", "gatunków")}, ${beds}. Zapisuj w dzienniku ogrodu, kiedy siejesz lub sadzisz, a Harvestino zadba o resztę.`, beds: { garden: (n) => `${n} ${plural(n, "grządka", "grządki", "grządek")}`, raised: (n) => `${n} ${plural(n, "podwyższona grządka", "podwyższone grządki", "podwyższonych grządek")}`, balcony: (n) => `${n} ${plural(n, "donica", "donice", "donic")}` }, open: "Przejdź do mojego ogrodu",
  },
  pt: {
    title: "Damos-lhe as boas-vindas ao Harvestino!", intro: "Responda a algumas perguntas e a sua horta fica pronta.", later: "Prefiro começar sem ajuda", examples: "Escolher uma horta de exemplo", back: "Voltar", next: "Seguinte", step: (n, total) => `Pergunta ${n} de ${total}`,
    questions: { place: "Onde vai cultivar?", size: { garden: "Que tamanho tem a sua horta?", raised: "Quanto espaço tem para canteiros elevados?", balcony: "Quantos vasos cabem?" }, soil: "Que tipo de solo tem?", sun: "Quanto sol apanha?", experience: "Já cultivou legumes antes?", foods: "O que gosta de comer?" },
    foods_hint: "Escolha os que quiser. Se não escolher nenhum, recebe um pouco de tudo.",
    answers: {
      place: { garden: ["Jardim", "em plena terra"], raised: ["Canteiros elevados", "com substrato"], balcony: ["Varanda ou terraço", "em vasos"] },
      size: {
        garden: { small: ["Pequena", "2 canteiros, até 10 m²"], medium: ["Média", "4 canteiros, 10 a 30 m²"], large: ["Grande", "6 canteiros, mais de 30 m²"] },
        raised: { small: ["2 canteiros elevados", "um pequeno começo"], medium: ["4 canteiros elevados", "chega para variar"], large: ["6 canteiros elevados", "uma horta a sério"] },
        balcony: { small: ["4 vasos", "um pequeno começo"], medium: ["8 vasos", "uma varanda verde"], large: ["12 vasos", "o máximo possível"] },
      },
      soil: { sand: ["Areia", "solta, seca depressa"], clay: ["Argila", "pesada e pegajosa"], loam: ["Terra franca", "friável e fértil"], peat: ["Turfa", "escura e húmida"], mixed: ["Mistura própria", "com terra de jardim ou substrato"], unknown: ["Não sei", "não faz mal"] },
      sun: { full_sun: ["Pleno sol", "6 horas por dia ou mais"], partial_shade: ["Meia-sombra", "3 a 6 horas por dia"], shade: ["Sombra", "menos de 3 horas por dia"] },
      experience: { beginner: ["Não, estou a começar", "escolhemos culturas fáceis"], experienced: ["Sim, tenho experiência", "pode ser algo mais difícil"] },
      foods: { salad: "Saladas", fruiting: "Tomates, curgetes e afins", roots: "Raízes e batatas", legumes: "Feijões e ervilhas", cabbages: "Couves", leafy: "Verduras de folha", onions: "Cebolas, alho-francês e alho", herbs: "Ervas aromáticas", fruit: "Fruta" },
    },
    show: "Mostrar a minha horta", busy: "A procurar o que lhe serve…", proposal: "Isto serve para si", neighbours: "Os bons vizinhos estão juntos.", proposal_hint: "Toque numa cultura se não a quiser. Pode mudar tudo mais tarde.", empty_bed: "Ainda livre", first: "Os primeiros trabalhos",
    actions: { sow_indoors: "semear dentro de casa", sow_outdoors: "semear lá fora", plant_out: "plantar lá fora", set_out: "plantar" }, now: "agora", months: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"],
    missing: { pots: (food) => `${food}: não cresce bem em vasos.`, shade: (food) => `${food}: precisa de mais sol do que há aqui.`, space: (food) => `${food}: precisa de mais espaço.`, difficult: (food) => `${food}: ainda é difícil para quem começa.`, room: (food) => `${food}: já não havia lugar.` },
    soil_tip: { sand: "A terra arenosa seca depressa. Misture composto antes de semear e regue um pouco mais vezes em tempo seco.", clay: "Não pise a argila molhada nem a cave quando está pegajosa. Uma camada de composto por ano torna-a mais solta.", loam: "A terra franca serve para quase tudo. Basta uma camada fina de composto por ano.", peat: "A turfa retém muita água e é muitas vezes ácida. Ajuda um pouco de cal, bastante antes de semear.", mixed: "Uma mistura abate um pouco todos os anos. Na primavera complete com uma camada de composto.", unknown: "Aperte um punhado de terra húmida. Se se desfaz, é areia. Se fica uma bola lisa, é argila.", raised: "Encha os canteiros elevados com substrato e composto e complete-os todos os anos antes da época.", balcony: "Use vasos com furos no fundo e regue todos os dias com calor. Tomates e batatas precisam de um vaso grande." },
    use: "Montar a minha horta", saving: "A montar a sua horta…", failed: "Não resultou. Tente de novo.", done: "A sua horta está pronta!", done_text: (plants, beds) => `${plants} ${plants === 1 ? "cultura" : "culturas"} em ${beds}. Registe no diário quando semear ou plantar, que o Harvestino trata do resto.`, beds: { garden: (n) => `${n} canteiros`, raised: (n) => `${n} canteiros elevados`, balcony: (n) => `${n} vasos` }, open: "Ir para a minha horta",
  },
  es: {
    title: "¡Te damos la bienvenida a Harvestino!",
    intro: "Responde a unas preguntas y tu huerto estará listo.",
    later: "Prefiero empezar por mi cuenta",
    examples: "Elegir un huerto de ejemplo",
    back: "Atrás",
    next: "Siguiente",
    step: (n, total) => `Pregunta ${n} de ${total}`,
    questions: {
      place: "¿Dónde vas a cultivar?",
      size: { garden: "¿Qué tamaño tiene tu huerto?", raised: "¿Cuánto sitio tienes para bancales elevados?", balcony: "¿Cuántas macetas caben?" },
      soil: "¿Qué tipo de suelo tienes?",
      sun: "¿Cuánto sol le da?",
      experience: "¿Has cultivado hortalizas antes?",
      foods: "¿Qué te gusta comer?",
    },
    foods_hint: "Elige todo lo que quieras. Si no eliges nada, tendrás un poco de todo.",
    answers: {
      place: { garden: ["Huerto", "en la tierra"], raised: ["Bancales elevados", "con sustrato"], balcony: ["Balcón o terraza", "en macetas"] },
      size: {
        garden: { small: ["Pequeño", "2 bancales, hasta 10 m²"], medium: ["Mediano", "4 bancales, de 10 a 30 m²"], large: ["Grande", "6 bancales, más de 30 m²"] },
        raised: { small: ["2 bancales elevados", "para empezar"], medium: ["4 bancales elevados", "suficiente para variar"], large: ["6 bancales elevados", "un huerto en serio"] },
        balcony: { small: ["4 macetas", "para empezar"], medium: ["8 macetas", "un balcón verde"], large: ["12 macetas", "todas las posibles"] },
      },
      soil: {
        sand: ["Arenoso", "suelto, drena rápido"], clay: ["Arcilloso", "pesado y pegajoso"], loam: ["Franco", "esponjoso y fértil"],
        peat: ["Turboso", "oscuro y húmedo"], mixed: ["Mezcla propia", "con tierra vegetal o sustrato"], unknown: ["No lo sé", "no pasa nada"],
      },
      sun: { full_sun: ["Pleno sol", "6 horas al día o más"], partial_shade: ["Semisombra", "de 3 a 6 horas al día"], shade: ["Sombra", "menos de 3 horas al día"] },
      experience: { beginner: ["No, estoy empezando", "elegimos cultivos fáciles"], experienced: ["Sí, tengo experiencia", "vale también algo más difícil"] },
      foods: {
        salad: "Ensaladas", fruiting: "Tomates, calabacines y más", roots: "Raíces y patatas", legumes: "Judías y guisantes",
        cabbages: "Coles", leafy: "Verduras de hoja", onions: "Cebollas, puerros y ajo", herbs: "Aromáticas", fruit: "Fruta",
      },
    },
    show: "Ver mi huerto",
    busy: "Buscando lo que te va bien…",
    proposal: "Esto te va bien",
    neighbours: "Las buenas vecinas están juntas.",
    proposal_hint: "Toca un cultivo si no lo quieres. Podrás cambiarlo todo después.",
    empty_bed: "Aún libre",
    first: "Tus primeras labores",
    actions: { sow_indoors: "sembrar en semillero", sow_outdoors: "sembrar fuera", plant_out: "trasplantar", set_out: "plantar" },
    now: "ahora",
    months: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
    missing: {
      pots: (food) => `${food}: no se da bien en maceta.`,
      shade: (food) => `${food}: necesita más sol del que da en este sitio.`,
      space: (food) => `${food}: necesita más espacio.`,
      difficult: (food) => `${food}: todavía es complicado si estás empezando.`,
      room: (food) => `${food}: no quedaba sitio.`,
    },
    soil_tip: {
      sand: "El suelo arenoso se seca rápido. Mezcla compost antes de sembrar y riega algo más a menudo con tiempo seco.",
      clay: "No pises la arcilla mojada ni la caves mientras esté pegajosa. Una capa de compost cada año la vuelve más suelta.",
      loam: "El suelo franco va bien para casi todo. Basta una capa fina de compost al año.",
      peat: "La turba retiene mucha agua y suele ser ácida. Un poco de cal, bastante antes de sembrar, ayuda.",
      mixed: "Una mezcla baja un poco cada año. Repón una capa de compost en primavera.",
      unknown: "Aprieta un puñado de tierra húmeda. Si se deshace, es arena. Si queda una bola lisa, es arcilla.",
      raised: "Llena los bancales elevados con una mezcla de sustrato y compost, y rellénalos cada año antes de la temporada.",
      balcony: "Usa macetas con agujeros en el fondo y riega cada día cuando haga calor. Los tomates y las patatas necesitan una maceta grande.",
    },
    use: "Preparar mi huerto",
    saving: "Preparando tu huerto…",
    failed: "No ha funcionado. Inténtalo de nuevo.",
    done: "¡Tu huerto está listo!",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "cultivo" : "cultivos"} en ${beds}. Apunta en el diario de cultivo cuándo siembras o plantas, y Harvestino se encarga del resto.`,
    beds: { garden: (n) => `${n} bancales`, raised: (n) => `${n} bancales elevados`, balcony: (n) => `${n} macetas` },
    open: "Ir a mi huerto",
  },
  gl: {
    title: "Dámosche a benvida a Harvestino!",
    intro: "Responde unhas preguntas e a túa horta estará lista.",
    later: "Prefiro empezar pola miña conta",
    examples: "Escoller unha horta de exemplo",
    back: "Atrás",
    next: "Seguinte",
    step: (n, total) => `Pregunta ${n} de ${total}`,
    questions: {
      place: "Onde vas cultivar?",
      size: { garden: "Que tamaño ten a túa horta?", raised: "Canto sitio tes para bancais elevados?", balcony: "Cantos testos caben?" },
      soil: "Que tipo de solo tes?",
      sun: "Canto sol lle dá?",
      experience: "Cultivaches hortalizas antes?",
      foods: "Que che gusta comer?",
    },
    foods_hint: "Escolle todo o que queiras. Se non escolles nada, terás un pouco de todo.",
    answers: {
      place: { garden: ["Horta", "na terra"], raised: ["Bancais elevados", "con substrato"], balcony: ["Balcón ou terraza", "en testos"] },
      size: {
        garden: { small: ["Pequena", "2 bancais, ata 10 m²"], medium: ["Mediana", "4 bancais, de 10 a 30 m²"], large: ["Grande", "6 bancais, máis de 30 m²"] },
        raised: { small: ["2 bancais elevados", "para empezar"], medium: ["4 bancais elevados", "abondo para variar"], large: ["6 bancais elevados", "unha horta en serio"] },
        balcony: { small: ["4 testos", "para empezar"], medium: ["8 testos", "un balcón verde"], large: ["12 testos", "todos os posibles"] },
      },
      soil: {
        sand: ["Areoso", "solto, drena rápido"], clay: ["Arxiloso", "pesado e pegañento"], loam: ["Franco", "esponxoso e fértil"],
        peat: ["Turboso", "escuro e húmido"], mixed: ["Mestura propia", "con terra vexetal ou substrato"], unknown: ["Non o sei", "non pasa nada"],
      },
      sun: { full_sun: ["Pleno sol", "6 horas ao día ou máis"], partial_shade: ["Media sombra", "de 3 a 6 horas ao día"], shade: ["Sombra", "menos de 3 horas ao día"] },
      experience: { beginner: ["Non, estou empezando", "escollemos cultivos doados"], experienced: ["Si, teño experiencia", "vale tamén algo máis difícil"] },
      foods: {
        salad: "Ensaladas", fruiting: "Tomates, cabaciñas e máis", roots: "Raíces e patacas", legumes: "Feixóns e chícharos",
        cabbages: "Coles", leafy: "Verduras de folla", onions: "Cebolas, allos porros e allo", herbs: "Aromáticas", fruit: "Froita",
      },
    },
    show: "Ver a miña horta",
    busy: "Buscando o que che vai ben…",
    proposal: "Isto vaiche ben",
    neighbours: "As boas veciñas están xuntas.",
    proposal_hint: "Toca un cultivo se non o queres. Poderás cambialo todo despois.",
    empty_bed: "Aínda libre",
    first: "As túas primeiras labores",
    actions: { sow_indoors: "sementar en sementeiro", sow_outdoors: "sementar fóra", plant_out: "transplantar", set_out: "plantar" },
    now: "agora",
    months: ["xaneiro", "febreiro", "marzo", "abril", "maio", "xuño", "xullo", "agosto", "setembro", "outubro", "novembro", "decembro"],
    missing: {
      pots: (food) => `${food}: non se dá ben en testo.`,
      shade: (food) => `${food}: precisa máis sol do que dá neste sitio.`,
      space: (food) => `${food}: precisa máis espazo.`,
      difficult: (food) => `${food}: aínda é complicado se estás empezando.`,
      room: (food) => `${food}: non quedaba sitio.`,
    },
    soil_tip: {
      sand: "O solo areoso seca rápido. Mestura compost antes de sementar e rega algo máis a miúdo con tempo seco.",
      clay: "Non pises a arxila mollada nin a caves mentres estea pegañenta. Unha capa de compost cada ano vólvea máis solta.",
      loam: "O solo franco vai ben para case todo. Abonda unha capa fina de compost ao ano.",
      peat: "A turba retén moita auga e adoita ser ácida. Un pouco de cal, bastante antes de sementar, axuda.",
      mixed: "Unha mestura baixa un pouco cada ano. Repón unha capa de compost na primavera.",
      unknown: "Aperta un puñado de terra húmida. Se se desfai, é area. Se queda unha bóla lisa, é arxila.",
      raised: "Enche os bancais elevados cunha mestura de substrato e compost, e réncheos cada ano antes da tempada.",
      balcony: "Usa testos con buratos no fondo e rega cada día cando vaia calor. Os tomates e as patacas precisan un testo grande.",
    },
    use: "Preparar a miña horta",
    saving: "Preparando a túa horta…",
    failed: "Non funcionou. Téntao de novo.",
    done: "A túa horta está lista!",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "cultivo" : "cultivos"} en ${beds}. Apunta no diario de cultivo cando sementas ou plantas, e Harvestino encárgase do resto.`,
    beds: { garden: (n) => `${n} bancais`, raised: (n) => `${n} bancais elevados`, balcony: (n) => `${n} testos` },
    open: "Ir á miña horta",
  },
};

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const storage = {
  get: () => { try { return localStorage.getItem(LATER_KEY); } catch { return null; } },
  set: (on) => { try { on ? localStorage.setItem(LATER_KEY, "1") : localStorage.removeItem(LATER_KEY); } catch { /* private mode */ } },
};

class MoestuinWizard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._later = Boolean(storage.get());
    this._ownBeds = ""; // "beds" or "pots" when the garden has beds but no plants yet
    this._asked = false;
    this._reset();
  }

  // Beds the user already made are filled, so only the questions about the spot itself remain.
  _reset() {
    this._answers = { foods: [] };
    if (this._ownBeds) this._answers.place = this._ownBeds === "pots" ? "balcony" : "garden";
    this._step = this._steps[0];
    this._proposal = null;
    this._leaveOut = new Set();
    this._message = "";
  }

  set language(language) {
    this._language = language;
  }

  set hass(hass) {
    const language = this._lang;
    const first = !this._hass;
    this._hass = hass;
    this.toggleAttribute("dark", Boolean(hass.themes?.darkMode));
    if (first || language !== this._lang) this._render();
    else if (this._step === "examples") this._updateExamples();
  }

  get _lang() {
    const lang = (this._language || this._hass?.locale?.language || this._hass?.language || "nl").slice(0, 2);
    return TEXTS[lang] ? lang : "en";
  }

  // Whether the wizard should be on screen, given the state of the garden sensor.
  visible(garden) {
    if (["saving", "done", "examples"].includes(this._step)) return true;
    const a = garden?.attributes;
    if (this._later || !Array.isArray(a?.plants) || !Array.isArray(a?.beds) || a.plants.length) return false;
    // With beds but no plants the wizard only comes when asked for.
    if (a.beds.length && !this._asked) return false;
    const own = a.beds.length ? (a.beds.every((bed) => bed.location === "pot") ? "pots" : "beds") : "";
    if (own !== this._ownBeds) {
      this._ownBeds = own;
      this._reset();
      if (this._hass) this._render();
    }
    return true;
  }

  // Start (again) after "later".
  open() {
    this._later = false;
    this._asked = true;
    storage.set(false);
    this._reset();
    if (this._hass) this._render();
  }

  _close(finished) {
    if (!finished) {
      this._later = true;
      storage.set(true);
    }
    this._asked = false;
    this._reset();
    this._render();
    this.dispatchEvent(new CustomEvent("moestuin-wizard-closed", { detail: { finished } }));
  }

  get _steps() {
    // Pots and raised beds are filled with potting soil, so the ground does not matter there.
    const garden = !this._answers.place || this._answers.place === "garden";
    return [...(this._ownBeds ? [] : ["place", "size"]), ...(garden ? ["soil"] : []), "sun", "experience", "foods"];
  }

  _go(offset) {
    const steps = this._steps;
    this._step = steps[steps.indexOf(this._step) + offset];
    this._render(true);
  }

  async _call(preview) {
    const { place, size, soil, sun, experience, foods } = this._answers;
    const data = { place, size, sun, experience, foods, preview };
    if (place === "garden") data.soil = soil;
    if (!preview) data.leave_out = [...this._leaveOut];
    const result = await this._hass.callService("moestuin", "setup_garden", data, undefined, false, true);
    return result.response;
  }

  async _suggest() {
    this._step = "busy";
    this._message = "";
    this._leaveOut = new Set();
    this._render(true);
    try {
      this._proposal = await this._call(true);
      this._step = "proposal";
    } catch (err) {
      console.error("Harvestino: no suggestion", err);
      this._message = await errorText(this._hass, err, this._lang, TEXTS[this._lang].failed);
      this._step = "foods";
    }
    this._render(true);
  }

  async _use() {
    this._step = "saving";
    this._message = "";
    this._render();
    try {
      this._proposal = await this._call(false);
      this._step = "done";
    } catch (err) {
      console.error("Harvestino: could not set up the garden", err);
      this._message = await errorText(this._hass, err, this._lang, TEXTS[this._lang].failed);
      this._step = "proposal";
    }
    this._render(true);
  }

  // ---------- example gardens (moestuin-examples.js) ----------

  _mountExamples() {
    if (!this._examples) {
      this._examples = document.createElement("moestuin-examples");
      this._examples.addEventListener("moestuin-examples-finished", (ev) => {
        ev.stopPropagation();
        this._close(true);
      });
      if (!customElements.get("moestuin-examples")) {
        import(new URL(`./moestuin-examples.js${new URL(import.meta.url).search}`, import.meta.url).href).catch((err) =>
          console.error("Harvestino: could not load the example gardens", err)
        );
      }
    }
    this.shadowRoot.querySelector("#examples-slot").replaceWith(this._examples);
    this._updateExamples();
  }

  _updateExamples() {
    this._examples.context = { hass: this._hass, language: this._lang, dark: this.hasAttribute("dark"), hasBeds: Boolean(this._ownBeds) };
  }

  // ---------- rendering ----------

  _render(focus = false) {
    const t = TEXTS[this._lang];
    const body = this._step === "busy" ? `<p class="busy" role="status">🌱 ${esc(t.busy)}</p>`
      : this._step === "done" ? this._doneHtml(t)
      : this._step === "examples" ? `<button class="ghost" id="questions">${esc(t.back)}</button><div id="examples-slot"></div>`
      : ["proposal", "saving"].includes(this._step) ? this._proposalHtml(t)
      : this._questionHtml(t);
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="wizard">${body}</div>`;
    this._wire();
    if (this._step === "examples") this._mountExamples();
    if (focus) this.shadowRoot.querySelector("h2")?.focus({ preventScroll: true });
  }

  _questionHtml(t) {
    const step = this._step;
    const { place } = this._answers;
    const steps = this._steps;
    const index = steps.indexOf(step);
    const question = step === "size" ? t.questions.size[place] : t.questions[step];
    const labels = step === "size" ? t.answers.size[place] : t.answers[step];
    const options = step === "foods"
      ? `<div class="options foods">${FOODS.map((food) => {
          const on = this._answers.foods.includes(food);
          return `<button class="option food ${on ? "on" : ""}" data-food="${food}" aria-pressed="${on}">
            <img src="${ICONS}/${FOOD_ICONS[food]}.svg${ICON_VERSION}" alt=""><b>${esc(labels[food])}</b></button>`;
        }).join("")}</div>`
      : `<div class="options">${Object.entries(labels).map(([key, [name, hint]]) => {
          const on = this._answers[step] === key;
          return `<button class="option ${on ? "on" : ""}" data-answer="${key}" aria-pressed="${on}">
            <span class="round"><ha-icon icon="${ANSWER_ICONS[step][key]}"></ha-icon></span>
            <span><b>${esc(name)}</b><small>${esc(hint)}</small></span></button>`;
        }).join("")}</div>`;
    return `
      ${index === 0 ? `<div class="welcome"><img src="${ICONS}/sprout.svg${ICON_VERSION}" alt=""><div><h1>${esc(t.title)}</h1><p>${esc(t.intro)}</p></div></div>` : ""}
      <div class="bar" aria-hidden="true">${steps.map((_, i) => `<i class="${i <= index ? "on" : ""}"></i>`).join("")}</div>
      <div class="count">${esc(t.step(index + 1, steps.length))}</div>
      <h2 tabindex="-1">${esc(question)}</h2>
      ${step === "foods" ? `<p class="hint">${esc(t.foods_hint)}</p>` : ""}
      ${options}
      ${this._message ? `<p class="error" role="alert">${esc(this._message)}</p>` : ""}
      <div class="buttons">
        ${index ? `<button class="ghost" id="back">${esc(t.back)}</button>` : `<button class="ghost" id="later">${esc(t.later)}</button>`}
        ${step === "foods" ? `<button class="primary" id="suggest">${esc(t.show)}</button>`
          : this._answers[step] ? `<button class="primary" id="next">${esc(t.next)}</button>`
          : index ? "" : `<button class="ghost" id="examples">${esc(t.examples)}</button>`}
      </div>`;
  }

  _when(t, crop) {
    const now = crop.start_month === new Date().getMonth() + 1;
    return `${t.actions[crop.start_action]}, ${now ? t.now : t.months[crop.start_month - 1]}`;
  }

  _proposalHtml(t) {
    const saving = this._step === "saving";
    const { place, soil } = this._answers;
    const crops = this._proposal.beds.flatMap((bed) => bed.crops);
    const left = crops.filter((c) => !this._leaveOut.has(c.id)).length;
    const beds = this._proposal.beds.map((bed) => `
      <section class="bed"><h3>${esc(bed.name)}</h3>
        ${bed.crops.length ? bed.crops.map((c) => {
          const off = this._leaveOut.has(c.id);
          return `<button class="crop ${off ? "off" : ""}" data-crop="${esc(c.id)}" aria-pressed="${!off}" ${saving ? "disabled" : ""}>
            <img src="${ICONS}/${esc(c.id)}.svg${ICON_VERSION}" alt=""><span><b>${esc(c.name)}</b><small>${esc(this._when(t, c))}</small></span>
            <ha-icon icon="${off ? "mdi:plus" : "mdi:check"}"></ha-icon></button>`;
        }).join("") : `<p class="hint">${esc(t.empty_bed)}</p>`}
      </section>`).join("");
    const missing = this._proposal.missing.map((m) => `<li>${esc(t.missing[m.reason](t.answers.foods[m.food]))}</li>`).join("");
    return `
      <h2 tabindex="-1">${esc(t.proposal)}</h2>
      <p class="hint">${place === "balcony" ? "" : `${esc(t.neighbours)} `}${esc(t.proposal_hint)}</p>
      <div class="beds ${place}">${beds}</div>
      ${this._proposal.left_out ? `<p class="hint">${esc(this._proposal.left_out)}</p>` : ""}
      ${missing ? `<ul class="missing">${missing}</ul>` : ""}
      <div class="tip"><span aria-hidden="true">💡</span><span>${esc(t.soil_tip[place === "garden" ? soil : place])}</span></div>
      ${this._message ? `<p class="error" role="alert">${esc(this._message)}</p>` : ""}
      <div class="buttons">
        <button class="ghost" id="back" ${saving ? "disabled" : ""}>${esc(t.back)}</button>
        <button class="primary" id="use" ${saving || !left ? "disabled" : ""}>${esc(saving ? t.saving : t.use)}</button>
      </div>`;
  }

  _doneHtml(t) {
    const month = new Date().getMonth() + 1;
    const crops = this._proposal.beds.flatMap((bed) => bed.crops);
    const jobs = [...crops].sort((a, b) => ((a.start_month - month + 12) % 12) - ((b.start_month - month + 12) % 12)).slice(0, 4);
    return `
      <div class="welcome"><img src="${ICONS}/sprout.svg${ICON_VERSION}" alt=""><div><h2 tabindex="-1">${esc(t.done)}</h2>
        <p>${esc(t.done_text(crops.length, t.beds[this._answers.place](this._proposal.beds.length)))}</p></div></div>
      <h3>${esc(t.first)}</h3>
      <div class="jobs">${jobs.map((c) => `<div class="job"><img src="${ICONS}/${esc(c.id)}.svg${ICON_VERSION}" alt=""><span><b>${esc(c.name)}</b><small>${esc(this._when(t, c))}</small></span></div>`).join("")}</div>
      <div class="buttons"><span></span><button class="primary" id="finish">${esc(t.open)}</button></div>`;
  }

  _wire() {
    const root = this.shadowRoot;
    const on = (selector, handler) => root.querySelectorAll(selector).forEach((el) => el.addEventListener("click", () => handler(el)));
    on("[data-answer]", (el) => {
      this._answers[this._step] = el.dataset.answer;
      this._go(1);
    });
    on("[data-food]", (el) => {
      const { food } = el.dataset;
      const foods = this._answers.foods;
      const chosen = !foods.includes(food);
      this._answers.foods = chosen ? [...foods, food] : foods.filter((f) => f !== food);
      el.classList.toggle("on", chosen);
      el.setAttribute("aria-pressed", String(chosen));
    });
    on("[data-crop]", (el) => {
      const id = el.dataset.crop;
      this._leaveOut.has(id) ? this._leaveOut.delete(id) : this._leaveOut.add(id);
      this._render();
      root.querySelector(`[data-crop="${id}"]`)?.focus({ preventScroll: true });
    });
    on("#back", () => {
      if (this._step === "proposal") {
        this._step = "foods";
        this._message = "";
        this._render(true);
      } else this._go(-1);
    });
    on("#next", () => this._go(1));
    on("#examples", () => {
      this._step = "examples";
      this._render();
    });
    on("#questions", () => {
      this._step = this._steps[0];
      this._render(true);
    });
    on("#later", () => this._close(false));
    on("#suggest", () => this._suggest());
    on("#use", () => this._use());
    on("#finish", () => this._close(true));
  }
}

const STYLES = `
  :host {
    --w-surface: #ffffff; --w-text: #263022; --w-muted: #6f7a66; --w-green: #3f8f4a; --w-soft: #e3f2d9; --w-line: #dfe5d3;
    --w-soil: #f3e7d6; --w-soil-line: #c9a77e;
    display: block; color: var(--w-text);
  }
  :host([dark]) {
    --w-surface: #2a2e23; --w-text: #eef0e4; --w-muted: #aab39b; --w-green: #7cc36d; --w-soft: #34432b; --w-line: #454c3a;
    --w-soil: #3a3226; --w-soil-line: #7a6345;
  }
  * { box-sizing: border-box; }
  .wizard { max-width: 860px; margin: 0 auto; container-type: inline-size; }
  h1, h2, h3, p { margin: 0; }
  h1 { font-size: 1.5rem; }
  h2 { font-size: 1.35rem; margin-bottom: 4px; outline: none; }
  h3 { font-size: 1rem; }
  small { display: block; color: var(--w-muted); font-size: 0.85rem; }
  button { font: inherit; color: inherit; cursor: pointer; }
  button:focus-visible { outline: 3px solid var(--w-green); outline-offset: 2px; }
  button:disabled { cursor: default; opacity: 0.6; }
  .welcome { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
  .welcome img { width: 64px; height: 64px; flex: none; }
  .welcome p, .hint { color: var(--w-muted); }
  .bar { display: flex; gap: 6px; margin-bottom: 8px; }
  .bar i { flex: 1; height: 6px; border-radius: 3px; background: var(--w-line); }
  .bar i.on { background: var(--w-green); }
  .count { color: var(--w-muted); font-size: 0.85rem; margin-bottom: 10px; }
  .options { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 10px; margin-top: 14px; }
  .options.foods { grid-template-columns: repeat(3, 1fr); }
  .option {
    display: flex; align-items: center; gap: 12px; text-align: left; padding: 14px; border-radius: 16px;
    background: var(--w-surface); border: 2px solid var(--w-line);
  }
  .option:hover { border-color: var(--w-green); }
  .option.on { border-color: var(--w-green); background: var(--w-soft); }
  .option.food { flex-direction: column; text-align: center; gap: 6px; padding: 12px 8px; }
  .option.food b { font-size: 0.92rem; }
  .option.food img { width: 48px; height: 48px; }
  .round { width: 44px; height: 44px; border-radius: 50%; background: var(--w-soft); color: var(--w-green); display: flex; align-items: center; justify-content: center; flex: none; }
  .option.on .round { background: var(--w-surface); }
  .buttons { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 20px; flex-wrap: wrap; }
  .primary, .ghost { border: none; border-radius: 999px; padding: 12px 22px; font-weight: 700; }
  .primary { background: #3f8f4a; color: #fff; margin-left: auto; }
  .ghost { background: transparent; color: var(--w-muted); padding-left: 6px; }
  .busy { text-align: center; padding: 60px 10px; font-weight: 700; }
  .error { color: #c0503a; font-weight: 700; margin-top: 12px; }
  .beds { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-top: 14px; }
  .bed { background: var(--w-soil); border: 2px solid var(--w-soil-line); border-radius: 14px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
  .crop { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; border: none; border-radius: 12px; padding: 8px 10px; background: var(--w-surface); }
  .crop span, .job span { flex: 1; min-width: 0; }
  .crop img, .job img { width: 36px; height: 36px; flex: none; }
  .crop ha-icon { color: var(--w-green); --mdc-icon-size: 20px; flex: none; }
  .crop.off { background: transparent; box-shadow: inset 0 0 0 1px var(--w-soil-line); }
  .crop.off b { text-decoration: line-through; }
  .crop.off img { filter: grayscale(1); opacity: 0.5; }
  .missing { margin: 14px 0 0; padding-left: 20px; color: var(--w-muted); }
  .tip { display: flex; gap: 10px; margin-top: 14px; padding: 12px 14px; border-radius: 14px; background: #fff3c9; color: #4a3d10; }
  .jobs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 10px; margin-top: 10px; }
  .job { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px; background: var(--w-surface); }
  @container (min-width: 700px) {
    .beds { grid-template-columns: repeat(3, 1fr); }
    .beds.balcony { grid-template-columns: repeat(4, 1fr); }
  }
  @container (max-width: 430px) {
    .options.foods { grid-template-columns: repeat(2, 1fr); }
    .beds:not(.balcony) { grid-template-columns: 1fr; }
    .beds.balcony .crop { flex-direction: column; text-align: center; }
  }
`;

if (!customElements.get("moestuin-wizard")) {
  customElements.define("moestuin-wizard", MoestuinWizard);
}
