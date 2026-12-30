/*
 * Harvestino microgreens: grow on a tray indoors, all year round.
 * Used by moestuin-card.js; the list comes from the websocket command in microgreens.py,
 * the user's trays from the microgreens sensor.
 */

import { inWords, localeFor } from "./moestuin-garden-words.js";

const TEXTS = {
  nl: {
    intro: "Vers groen van je vensterbank, het hele jaar door.",
    mine: "Mijn kweekschalen",
    none_yet: "Je hebt nog geen kweekschaal staan. Kies hieronder een soort en zaai je eerste schaal.",
    choose: "Wat wil je kweken?",
    filters: { all: "Alles", easy: "Makkelijk", fast: "Snel klaar", special: "Eens iets anders" },
    levels: { easy: "Makkelijk", medium: "Gemiddeld", hard: "Voor gevorderden" },
    days: ([a, b]) => `${a} tot ${b} dagen`,
    special: "Bijzonder",
    back: "Terug naar kiemgroenten",
    loading: "Kiemgroenten laden…",
    failed: "De kiemgroenten konden niet laden.",
    retry: "Opnieuw proberen",
    action_failed: "Dat is niet gelukt. Probeer het opnieuw.",
    day: (n) => (n === 0 ? "Vandaag gezaaid" : `Dag ${n}`),
    stage: { dark: "Staat donker", light: "Staat in het licht", ready: "Klaar om te oogsten", late: "Oogst snel" },
    next: {
      dark: (d) => `${d} in het licht zetten`,
      harvest: (d) => `Oogsten vanaf ${d}`,
      ready: (d) => `Op zijn best tot en met ${d}`,
      late: "Later worden ze taai of bitter",
    },
    care: { tray: "Vernevel elke dag en houd de grond vochtig, niet nat.", sprouter: "Spoel 2 keer per dag en laat goed uitlekken." },
    harvest: "Geoogst",
    amount: "Hoeveel gram? (mag leeg)",
    save: "Opslaan",
    cancel: "Annuleren",
    remove: "Verwijderen",
    remove_sure: "Echt verwijderen?",
    history: "Eerder geoogst",
    harvested_after: (n) => `na ${n} dagen`,
    again: "Opnieuw zaaien",
    start: "Zaai een schaal",
    sown_on: "Gezaaid op",
    started: "Je schaal staat bij Mijn kweekschalen.",
    buy: "Zaden kopen",
    how: "Zo kweek je het",
    steps: { soak: "Weken", sow: "Zaaien", dark: "Donker", light: "Licht", harvest: "Oogsten" },
    soak: ([a, b]) => `Laat het zaad ${a === b ? a : `${a} tot ${b}`} uur weken in koud water.`,
    soak_time: ([a, b]) => `${a === b ? a : `${a}-${b}`} uur`,
    sow: {
      tray: (g) => `Vul een schaal van 20 × 30 cm met 2 à 3 cm vochtige potgrond of een kweekmatje. Strooi er ongeveer ${g} gram zaad gelijkmatig over en druk het aan.`,
      sprouter: (g) => `Verdeel ongeveer ${g} gram zaad over een kiemschaal met rooster, zonder grond. Spoel 2 keer per dag met koud water en laat goed uitlekken.`,
    },
    dark: "Dek de schaal af zodat het donker blijft. Houd vochtig en kijk elke dag even.",
    dark_always: "Houd de schaal tot de oogst donker.",
    light: "Haal het deksel eraf en zet de schaal licht, zonder felle middagzon.",
    light_now: "Zet de schaal meteen licht, zonder felle middagzon.",
    harvest_step: { tray: "Knip met een schone schaar vlak boven de grond en spoel af. In de koelkast blijft het een paar dagen goed.", sprouter: "Spoel nog een keer goed, laat uitlekken en bewaar in de koelkast. Eet ze binnen een paar dagen." },
    day_n: (n) => `dag ${n}`,
    day_range: (a, b) => `dag ${a}-${b}`,
    facts: { level: "Moeilijkheid", harvest: "Klaar na", seed: "Zaad per schaal", temp: "Temperatuur", regrow: "Groeit terug" },
    once: "Ja, één keer",
    tips: { grow: "Tip", taste: "Smaak", dishes: "Lekker bij" },
    caution: "Let op",
    safe_title: "Veilig eten",
    safe: "Gebruik zaad dat voor kiemgroenten is bedoeld, want gewoon tuinzaad kan behandeld zijn. Werk met een schone schaal en schone handen. Ben je zwanger, ouder of heb je weinig weerstand, of kook je voor jonge kinderen? Eet kiemgroenten dan alleen goed verhit.",
    safe_sprouts: "Kiemen uit een kiemschaal groeien warm en vochtig, en daar houden bacteriën ook van. Verhit ze daarom kort voor je ze eet.",
    safe_never: "Kweek nooit kiemen van tomaat, paprika, aubergine of aardappel: die zijn giftig.",
    fuzz: "Witte haartjes vlak bij het zaad zijn meestal wortelhaartjes. Verdwijnen ze als je water vernevelt, dan is het geen schimmel.",
  },
  en: {
    intro: "Fresh greens from your windowsill, all year round.",
    mine: "My trays",
    none_yet: "You have no tray growing yet. Choose a kind below and sow your first tray.",
    choose: "What would you like to grow?",
    filters: { all: "All", easy: "Easy", fast: "Quick", special: "Something different" },
    levels: { easy: "Easy", medium: "Medium", hard: "Advanced" },
    days: ([a, b]) => `${a} to ${b} days`,
    special: "Unusual",
    back: "Back to microgreens",
    loading: "Loading microgreens…",
    failed: "The microgreens could not load.",
    retry: "Try again",
    action_failed: "That did not work. Please try again.",
    day: (n) => (n === 0 ? "Sown today" : `Day ${n}`),
    stage: { dark: "In the dark", light: "In the light", ready: "Ready to harvest", late: "Harvest soon" },
    next: {
      dark: (d) => `Move into the light ${d}`,
      harvest: (d) => `Harvest from ${d}`,
      ready: (d) => `At its best until ${d}`,
      late: "They turn tough or bitter later on",
    },
    care: { tray: "Mist every day and keep the soil moist, not wet.", sprouter: "Rinse twice a day and drain well." },
    harvest: "Harvested",
    amount: "How many grams? (optional)",
    save: "Save",
    cancel: "Cancel",
    remove: "Remove",
    remove_sure: "Really remove?",
    history: "Harvested before",
    harvested_after: (n) => `after ${n} days`,
    again: "Sow again",
    start: "Sow a tray",
    sown_on: "Sown on",
    started: "Your tray is now under My trays.",
    buy: "Buy seeds",
    how: "How to grow it",
    steps: { soak: "Soak", sow: "Sow", dark: "Dark", light: "Light", harvest: "Harvest" },
    soak: ([a, b]) => `Soak the seed in cold water for ${a === b ? a : `${a} to ${b}`} hours.`,
    soak_time: ([a, b]) => `${a === b ? a : `${a}-${b}`} hours`,
    sow: {
      tray: (g) => `Fill a 20 × 30 cm tray with 2 to 3 cm of moist potting soil or a growing mat. Spread about ${g} grams of seed evenly and press it down.`,
      sprouter: (g) => `Spread about ${g} grams of seed over a sprouting tray with a grid, without soil. Rinse twice a day with cold water and drain well.`,
    },
    dark: "Cover the tray to keep it dark. Keep it moist and check it every day.",
    dark_always: "Keep the tray dark until harvest.",
    light: "Take the cover off and put the tray in the light, away from harsh midday sun.",
    light_now: "Put the tray in the light straight away, away from harsh midday sun.",
    harvest_step: { tray: "Cut just above the soil with clean scissors and rinse. It keeps for a few days in the fridge.", sprouter: "Rinse well once more, drain and keep in the fridge. Eat within a few days." },
    day_n: (n) => `day ${n}`,
    day_range: (a, b) => `day ${a}-${b}`,
    facts: { level: "Difficulty", harvest: "Ready after", seed: "Seed per tray", temp: "Temperature", regrow: "Grows back" },
    once: "Yes, once",
    tips: { grow: "Tip", taste: "Taste", dishes: "Good with" },
    caution: "Caution",
    safe_title: "Eating safely",
    safe: "Use seed sold for sprouting or microgreens, because ordinary garden seed may be treated. Work with a clean tray and clean hands. Pregnant, older or with a weak immune system, or cooking for young children? Then only eat them well heated.",
    safe_sprouts: "Sprouts from a sprouting tray grow warm and moist, and bacteria like that too. So heat them briefly before eating.",
    safe_never: "Never sprout tomato, pepper, aubergine or potato: those are poisonous.",
    fuzz: "White fuzz close to the seed is usually root hair. If it disappears when you mist it, it is not mould.",
  },
  fr: {
    intro: "De la verdure fraîche sur le rebord de la fenêtre, toute l'année.",
    mine: "Mes plateaux",
    none_yet: "Aucun plateau en cours. Choisissez une sorte ci-dessous et semez votre premier plateau.",
    choose: "Que voulez-vous faire pousser ?",
    filters: { all: "Tout", easy: "Facile", fast: "Rapide", special: "Original" },
    levels: { easy: "Facile", medium: "Moyen", hard: "Avancé" },
    days: ([a, b]) => `${a} à ${b} jours`,
    special: "Original",
    back: "Retour aux micropousses",
    loading: "Chargement des micropousses…",
    failed: "Impossible de charger les micropousses.",
    retry: "Réessayer",
    action_failed: "Cela n'a pas fonctionné. Réessayez.",
    day: (n) => (n === 0 ? "Semé aujourd'hui" : `Jour ${n}`),
    stage: { dark: "À l'obscurité", light: "À la lumière", ready: "Prêt à récolter", late: "À récolter vite" },
    next: {
      dark: (d) => `À mettre à la lumière ${d}`,
      harvest: (d) => `À récolter à partir de ${d}`,
      ready: (d) => `Au mieux jusqu'à ${d}`,
      late: "Ensuite, elles deviennent dures ou amères",
    },
    care: { tray: "Vaporisez chaque jour et gardez la terre humide, pas détrempée.", sprouter: "Rincez deux fois par jour et égouttez bien." },
    harvest: "Récolté",
    amount: "Combien de grammes ? (facultatif)",
    save: "Enregistrer",
    cancel: "Annuler",
    remove: "Supprimer",
    remove_sure: "Vraiment supprimer ?",
    history: "Récoltes précédentes",
    harvested_after: (n) => `après ${n} jours`,
    again: "Semer à nouveau",
    start: "Semer un plateau",
    sown_on: "Semé le",
    started: "Votre plateau se trouve maintenant sous Mes plateaux.",
    buy: "Acheter des graines",
    how: "Comment faire",
    steps: { soak: "Trempage", sow: "Semis", dark: "Obscurité", light: "Lumière", harvest: "Récolte" },
    soak: ([a, b]) => `Faites tremper les graines dans l'eau froide pendant ${a === b ? a : `${a} à ${b}`} heures.`,
    soak_time: ([a, b]) => `${a === b ? a : `${a}-${b}`} heures`,
    sow: {
      tray: (g) => `Remplissez un plateau de 20 × 30 cm avec 2 à 3 cm de terreau humide ou un tapis de culture. Répartissez environ ${g} grammes de graines et appuyez légèrement.`,
      sprouter: (g) => `Répartissez environ ${g} grammes de graines sur un germoir à grille, sans terre. Rincez deux fois par jour à l'eau froide et égouttez bien.`,
    },
    dark: "Couvrez le plateau pour le garder à l'obscurité. Gardez-le humide et vérifiez-le chaque jour.",
    dark_always: "Gardez le plateau à l'obscurité jusqu'à la récolte.",
    light: "Retirez le couvercle et placez le plateau à la lumière, à l'abri du fort soleil de midi.",
    light_now: "Placez le plateau tout de suite à la lumière, à l'abri du fort soleil de midi.",
    harvest_step: { tray: "Coupez juste au-dessus de la terre avec des ciseaux propres et rincez. Se garde quelques jours au réfrigérateur.", sprouter: "Rincez bien une dernière fois, égouttez et gardez au réfrigérateur. À manger en quelques jours." },
    day_n: (n) => `jour ${n}`,
    day_range: (a, b) => `jours ${a}-${b}`,
    facts: { level: "Difficulté", harvest: "Prêt après", seed: "Graines par plateau", temp: "Température", regrow: "Repousse" },
    once: "Oui, une fois",
    tips: { grow: "Conseil", taste: "Goût", dishes: "Va bien avec" },
    caution: "Attention",
    safe_title: "Manger sans risque",
    safe: "Utilisez des graines vendues pour la germination ou les micropousses, car les graines de jardin ordinaires peuvent être traitées. Travaillez avec un plateau et des mains propres. Vous êtes enceinte, âgé ou avez des défenses affaiblies, ou vous cuisinez pour de jeunes enfants ? Mangez-les uniquement bien cuites.",
    safe_sprouts: "Les graines germées poussent dans un milieu chaud et humide, que les bactéries aiment aussi. Chauffez-les brièvement avant de les manger.",
    safe_never: "Ne faites jamais germer de tomate, poivron, aubergine ou pomme de terre : c'est toxique.",
    fuzz: "Un duvet blanc près de la graine, ce sont en général des poils racinaires. S'il disparaît quand vous vaporisez, ce n'est pas de la moisissure.",
  },
  de: {
    intro: "Frisches Grün von der Fensterbank, das ganze Jahr.",
    mine: "Meine Schalen",
    none_yet: "Bei dir wächst noch keine Schale. Wähle unten eine Sorte und säe deine erste Schale.",
    choose: "Was möchtest du ziehen?",
    filters: { all: "Alle", easy: "Einfach", fast: "Schnell", special: "Mal was anderes" },
    levels: { easy: "Einfach", medium: "Mittel", hard: "Fortgeschritten" },
    days: ([a, b]) => `${a} bis ${b} Tage`,
    special: "Besonders",
    back: "Zurück zu den Microgreens",
    loading: "Microgreens werden geladen…",
    failed: "Die Microgreens konnten nicht geladen werden.",
    retry: "Noch einmal versuchen",
    action_failed: "Das hat nicht geklappt. Versuche es noch einmal.",
    day: (n) => (n === 0 ? "Heute ausgesät" : `Tag ${n}`),
    stage: { dark: "Im Dunkeln", light: "Im Licht", ready: "Erntereif", late: "Bald ernten" },
    next: {
      dark: (d) => `Ins Licht stellen: ${d}`,
      harvest: (d) => `Ernten ab ${d}`,
      ready: (d) => `Am besten bis ${d}`,
      late: "Später werden sie zäh oder bitter",
    },
    care: { tray: "Täglich besprühen und die Erde feucht halten, nicht nass.", sprouter: "Zweimal täglich spülen und gut abtropfen lassen." },
    harvest: "Geerntet",
    amount: "Wie viel Gramm? (optional)",
    save: "Speichern",
    cancel: "Abbrechen",
    remove: "Entfernen",
    remove_sure: "Wirklich entfernen?",
    history: "Früher geerntet",
    harvested_after: (n) => `nach ${n} Tagen`,
    again: "Noch einmal säen",
    start: "Schale säen",
    sown_on: "Ausgesät am",
    started: "Deine Schale steht jetzt unter Meine Schalen.",
    buy: "Saatgut kaufen",
    how: "So geht's",
    steps: { soak: "Einweichen", sow: "Säen", dark: "Dunkel", light: "Licht", harvest: "Ernten" },
    soak: ([a, b]) => `Weiche die Samen ${a === b ? a : `${a} bis ${b}`} Stunden in kaltem Wasser ein.`,
    soak_time: ([a, b]) => `${a === b ? a : `${a}-${b}`} Stunden`,
    sow: {
      tray: (g) => `Fülle eine Schale von 20 × 30 cm mit 2 bis 3 cm feuchter Erde oder einer Anzuchtmatte. Verteile etwa ${g} Gramm Samen gleichmäßig und drücke sie leicht an.`,
      sprouter: (g) => `Verteile etwa ${g} Gramm Samen auf einer Keimschale mit Gitter, ohne Erde. Spüle zweimal täglich mit kaltem Wasser und lass alles gut abtropfen.`,
    },
    dark: "Decke die Schale ab, damit es dunkel bleibt. Halte sie feucht und schau jeden Tag nach.",
    dark_always: "Halte die Schale bis zur Ernte dunkel.",
    light: "Nimm die Abdeckung ab und stelle die Schale ins Licht, aber nicht in die grelle Mittagssonne.",
    light_now: "Stelle die Schale gleich ins Licht, aber nicht in die grelle Mittagssonne.",
    harvest_step: { tray: "Mit einer sauberen Schere knapp über der Erde abschneiden und abspülen. Hält sich ein paar Tage im Kühlschrank.", sprouter: "Noch einmal gut spülen, abtropfen lassen und in den Kühlschrank stellen. Innerhalb weniger Tage essen." },
    day_n: (n) => `Tag ${n}`,
    day_range: (a, b) => `Tag ${a}-${b}`,
    facts: { level: "Schwierigkeit", harvest: "Fertig nach", seed: "Samen pro Schale", temp: "Temperatur", regrow: "Wächst nach" },
    once: "Ja, einmal",
    tips: { grow: "Tipp", taste: "Geschmack", dishes: "Passt zu" },
    caution: "Vorsicht",
    safe_title: "Sicher essen",
    safe: "Nimm Saatgut, das für Sprossen oder Microgreens verkauft wird, denn normales Gartensaatgut kann behandelt sein. Arbeite mit sauberer Schale und sauberen Händen. Schwanger, älter oder mit schwachem Immunsystem, oder kochst du für kleine Kinder? Dann nur gut erhitzt essen.",
    safe_sprouts: "Sprossen aus der Keimschale wachsen warm und feucht, und das mögen auch Bakterien. Erhitze sie deshalb vor dem Essen kurz.",
    safe_never: "Lass niemals Tomate, Paprika, Aubergine oder Kartoffel keimen: Die sind giftig.",
    fuzz: "Weißer Flaum nah am Samen sind meist Wurzelhaare. Verschwindet er beim Besprühen, ist es kein Schimmel.",
  },
  it: {
    intro: "Verde fresco dal davanzale, tutto l'anno.", mine: "I miei vassoi", none_yet: "Non hai ancora vassoi in crescita. Scegli un tipo qui sotto e semina il primo.", choose: "Che cosa vuoi coltivare?",
    filters: { all: "Tutti", easy: "Facili", fast: "Veloci", special: "Qualcosa di diverso" }, levels: { easy: "Facile", medium: "Medio", hard: "Per esperti" }, days: ([a, b]) => `da ${a} a ${b} giorni`,
    special: "Insolito", back: "Torna ai microgreens", loading: "Carico i microgreens…", failed: "Non è stato possibile caricare i microgreens.", retry: "Riprova", action_failed: "Non ha funzionato. Riprova.",
    day: (n) => (n === 0 ? "Seminato oggi" : `Giorno ${n}`), stage: { dark: "Al buio", light: "Alla luce", ready: "Da raccogliere", late: "Raccogli presto" },
    next: { dark: (d) => `Alla luce ${d}`, harvest: (d) => `Raccolto da ${d}`, ready: (d) => `Al meglio fino a ${d}`, late: "Più avanti diventano duri o amari" },
    care: { tray: "Spruzza ogni giorno e tieni la terra umida, non bagnata.", sprouter: "Sciacqua due volte al giorno e fai scolare bene." },
    harvest: "Raccolto", amount: "Quanti grammi? (facoltativo)", save: "Salva", cancel: "Annulla", remove: "Togli", remove_sure: "Lo togli davvero?",
    history: "Raccolti in passato", harvested_after: (n) => `dopo ${n} giorni`, again: "Semina di nuovo", start: "Semina un vassoio", sown_on: "Seminato il", started: "Il tuo vassoio ora è in I miei vassoi.",
    buy: "Compra i semi", how: "Come si coltiva", steps: { soak: "Ammollo", sow: "Semina", dark: "Buio", light: "Luce", harvest: "Raccolto" },
    soak: ([a, b]) => `Metti i semi a bagno in acqua fredda per ${a === b ? a : `${a}-${b}`} ore.`, soak_time: ([a, b]) => `${a === b ? a : `${a}-${b}`} ore`,
    sow: {
      tray: (g) => `Riempi un vassoio di 20 × 30 cm con 2-3 cm di terriccio umido o un tappetino di coltivazione. Distribuisci in modo uniforme circa ${g} grammi di semi e premi.`,
      sprouter: (g) => `Distribuisci circa ${g} grammi di semi su un germogliatore con griglia, senza terra. Sciacqua due volte al giorno con acqua fredda e fai scolare bene.`,
    },
    dark: "Copri il vassoio per tenerlo al buio. Tienilo umido e controllalo ogni giorno.", dark_always: "Tieni il vassoio al buio fino al raccolto.", light: "Togli il coperchio e metti il vassoio alla luce, lontano dal sole forte di mezzogiorno.", light_now: "Metti subito il vassoio alla luce, lontano dal sole forte di mezzogiorno.",
    harvest_step: { tray: "Taglia appena sopra la terra con forbici pulite e sciacqua. In frigo dura qualche giorno.", sprouter: "Sciacqua bene ancora una volta, fai scolare e metti in frigo. Consuma entro pochi giorni." },
    day_n: (n) => `giorno ${n}`, day_range: (a, b) => `giorno ${a}-${b}`, facts: { level: "Difficoltà", harvest: "Pronto dopo", seed: "Semi per vassoio", temp: "Temperatura", regrow: "Ricresce" }, once: "Sì, una volta",
    tips: { grow: "Consiglio", taste: "Sapore", dishes: "Buono con" }, caution: "Attenzione", safe_title: "Mangiare in sicurezza",
    safe: "Usa semi venduti per germogli o microgreens: quelli normali da orto possono essere trattati. Lavora con vassoio e mani puliti. Sei incinta, in età avanzata o hai difese deboli, oppure cucini per bambini piccoli? Allora mangiali solo ben cotti.",
    safe_sprouts: "I germogli nel germogliatore crescono al caldo e all'umido, e piace anche ai batteri. Scaldali quindi brevemente prima di mangiarli.", safe_never: "Non far mai germogliare pomodoro, peperone, melanzana o patata: sono velenosi.",
    fuzz: "La peluria bianca vicino al seme di solito sono radichette. Se sparisce quando spruzzi, non è muffa.",
  },
  pl: {
    intro: "Świeża zielenina z parapetu, przez cały rok.", mine: "Moje tacki", none_yet: "Nie masz jeszcze żadnej tacki. Wybierz rodzaj poniżej i wysiej pierwszą.", choose: "Co chcesz wyhodować?",
    filters: { all: "Wszystkie", easy: "Łatwe", fast: "Szybkie", special: "Coś innego" }, levels: { easy: "Łatwe", medium: "Średnie", hard: "Dla wprawnych" }, days: ([a, b]) => `${a} do ${b} dni`,
    special: "Nietypowe", back: "Wróć do mikroliści", loading: "Wczytuję mikroliście…", failed: "Nie udało się wczytać mikroliści.", retry: "Spróbuj ponownie", action_failed: "Nie udało się. Spróbuj ponownie.",
    day: (n) => (n === 0 ? "Wysiane dzisiaj" : `Dzień ${n}`), stage: { dark: "W ciemności", light: "Na świetle", ready: "Do zbioru", late: "Zbierz wkrótce" },
    next: { dark: (d) => `Na światło: ${d}`, harvest: (d) => `Zbiór od: ${d}`, ready: (d) => `Najlepsze do: ${d}`, late: "Później robią się twarde lub gorzkie" },
    care: { tray: "Zraszaj codziennie i utrzymuj ziemię wilgotną, nie mokrą.", sprouter: "Płucz dwa razy dziennie i dobrze odsącz." },
    harvest: "Zebrano", amount: "Ile gramów? (opcjonalnie)", save: "Zapisz", cancel: "Anuluj", remove: "Usuń", remove_sure: "Na pewno usunąć?",
    history: "Wcześniejsze zbiory", harvested_after: (n) => `po ${n} ${n === 1 ? "dniu" : "dniach"}`, again: "Wysiej ponownie", start: "Wysiej tackę", sown_on: "Data siewu", started: "Twoja tacka jest teraz w części Moje tacki.",
    buy: "Kup nasiona", how: "Jak uprawiać", steps: { soak: "Moczenie", sow: "Siew", dark: "Ciemność", light: "Światło", harvest: "Zbiór" },
    soak: ([a, b]) => `Mocz nasiona w zimnej wodzie, liczba godzin: ${a === b ? a : `${a}-${b}`}.`, soak_time: ([a, b]) => `${a === b ? a : `${a}-${b}`} godz.`,
    sow: {
      tray: (g) => `Napełnij tackę 20 × 30 cm wilgotnym podłożem (2-3 cm) lub wyłóż ją matą. Rozsyp równo około ${g} g nasion i dociśnij.`,
      sprouter: (g) => `Rozsyp około ${g} g nasion na kiełkownicy z siatką, bez ziemi. Płucz dwa razy dziennie zimną wodą i dobrze odsącz.`,
    },
    dark: "Przykryj tackę, żeby było ciemno. Utrzymuj wilgoć i zaglądaj codziennie.", dark_always: "Trzymaj tackę w ciemności aż do zbioru.", light: "Zdejmij przykrycie i postaw tackę na świetle, z dala od ostrego południowego słońca.", light_now: "Od razu postaw tackę na świetle, z dala od ostrego południowego słońca.",
    harvest_step: { tray: "Zetnij tuż nad ziemią czystymi nożyczkami i opłucz. W lodówce wytrzyma kilka dni.", sprouter: "Jeszcze raz dobrze opłucz, odsącz i włóż do lodówki. Zjedz w ciągu kilku dni." },
    day_n: (n) => `dzień ${n}`, day_range: (a, b) => `dzień ${a}-${b}`, facts: { level: "Trudność", harvest: "Gotowe po", seed: "Nasiona na tackę", temp: "Temperatura", regrow: "Odrasta" }, once: "Tak, raz",
    tips: { grow: "Wskazówka", taste: "Smak", dishes: "Pasuje do" }, caution: "Uwaga", safe_title: "Bezpieczne jedzenie",
    safe: "Używaj nasion na kiełki lub mikroliście, bo zwykłe nasiona ogrodowe mogą być zaprawiane. Pracuj z czystą tacką i czystymi rękami. Ciąża, starszy wiek, słaba odporność albo gotowanie dla małych dzieci? Wtedy jedz je tylko dobrze podgrzane.",
    safe_sprouts: "Kiełki w kiełkownicy rosną w cieple i wilgoci, a to lubią też bakterie. Dlatego krótko podgrzej je przed jedzeniem.", safe_never: "Nigdy nie kiełkuj pomidora, papryki, bakłażana ani ziemniaka: są trujące.",
    fuzz: "Biały meszek przy nasionie to zwykle włośniki korzeni. Jeśli znika po zroszeniu, to nie pleśń.",
  },
  pt: {
    intro: "Verdes frescos do parapeito da janela, todo o ano.", mine: "Os meus tabuleiros", none_yet: "Ainda não tem nenhum tabuleiro a crescer. Escolha um tipo em baixo e semeie o primeiro.", choose: "O que gostaria de cultivar?",
    filters: { all: "Todos", easy: "Fáceis", fast: "Rápidos", special: "Algo diferente" }, levels: { easy: "Fácil", medium: "Médio", hard: "Para experientes" }, days: ([a, b]) => `${a} a ${b} dias`,
    special: "Invulgar", back: "Voltar aos microverdes", loading: "A carregar os microverdes…", failed: "Não foi possível carregar os microverdes.", retry: "Tentar de novo", action_failed: "Não resultou. Tente de novo.",
    day: (n) => (n === 0 ? "Semeado hoje" : `Dia ${n}`), stage: { dark: "No escuro", light: "À luz", ready: "Pronto a colher", late: "Colher em breve" },
    next: { dark: (d) => `Pôr à luz: ${d}`, harvest: (d) => `Colher a partir de ${d}`, ready: (d) => `No ponto até ${d}`, late: "Depois ficam duros ou amargos" },
    care: { tray: "Borrife todos os dias e mantenha a terra húmida, não encharcada.", sprouter: "Passe por água duas vezes por dia e escorra bem." },
    harvest: "Colhido", amount: "Quantos gramas? (opcional)", save: "Guardar", cancel: "Cancelar", remove: "Retirar", remove_sure: "Retirar mesmo?",
    history: "Colhidos antes", harvested_after: (n) => `ao fim de ${n} dias`, again: "Semear outra vez", start: "Semear um tabuleiro", sown_on: "Semeado em", started: "O seu tabuleiro está agora em Os meus tabuleiros.",
    buy: "Comprar sementes", how: "Como se cultiva", steps: { soak: "Demolhar", sow: "Semear", dark: "Escuro", light: "Luz", harvest: "Colheita" },
    soak: ([a, b]) => `Demolhe as sementes em água fria durante ${a === b ? a : `${a} a ${b}`} horas.`, soak_time: ([a, b]) => `${a === b ? a : `${a}-${b}`} horas`,
    sow: {
      tray: (g) => `Encha um tabuleiro de 20 × 30 cm com 2 a 3 cm de substrato húmido ou uma manta de cultivo. Espalhe por igual cerca de ${g} gramas de sementes e calque.`,
      sprouter: (g) => `Espalhe cerca de ${g} gramas de sementes num germinador com grelha, sem terra. Passe por água fria duas vezes por dia e escorra bem.`,
    },
    dark: "Tape o tabuleiro para o manter no escuro. Mantenha-o húmido e espreite todos os dias.", dark_always: "Mantenha o tabuleiro no escuro até à colheita.", light: "Destape o tabuleiro e ponha-o à luz, longe do sol forte do meio-dia.", light_now: "Ponha logo o tabuleiro à luz, longe do sol forte do meio-dia.",
    harvest_step: { tray: "Corte logo acima da terra com uma tesoura limpa e passe por água. No frigorífico aguenta uns dias.", sprouter: "Passe bem por água mais uma vez, escorra e guarde no frigorífico. Coma dentro de poucos dias." },
    day_n: (n) => `dia ${n}`, day_range: (a, b) => `dia ${a}-${b}`, facts: { level: "Dificuldade", harvest: "Pronto ao fim de", seed: "Sementes por tabuleiro", temp: "Temperatura", regrow: "Volta a crescer" }, once: "Sim, uma vez",
    tips: { grow: "Dica", taste: "Sabor", dishes: "Bom com" }, caution: "Cuidado", safe_title: "Comer em segurança",
    safe: "Use sementes vendidas para germinados ou microverdes, porque as sementes normais de horta podem estar tratadas. Trabalhe com tabuleiro e mãos limpos. Está grávida, tem idade avançada ou defesas fracas, ou cozinha para crianças pequenas? Então coma-os só bem aquecidos.",
    safe_sprouts: "Os germinados crescem com calor e humidade, e as bactérias também gostam disso. Por isso aqueça-os um pouco antes de comer.", safe_never: "Nunca germine tomate, pimento, beringela ou batata: são venenosos.",
    fuzz: "A penugem branca junto à semente costuma ser de raízes. Se desaparece ao borrifar, não é bolor.",
  },
  es: {
    intro: "Verde fresco en el alféizar, todo el año.",
    mine: "Mis bandejas",
    none_yet: "Aún no tienes ninguna bandeja en marcha. Elige un tipo abajo y siembra la primera.",
    choose: "¿Qué te gustaría cultivar?",
    filters: { all: "Todos", easy: "Fáciles", fast: "Rápidos", special: "Algo distinto" },
    levels: { easy: "Fácil", medium: "Media", hard: "Avanzada" },
    days: ([a, b]) => `de ${a} a ${b} días`,
    special: "Poco común",
    back: "Volver a microbrotes",
    loading: "Cargando los microbrotes…",
    failed: "No se han podido cargar los microbrotes.",
    retry: "Reintentar",
    action_failed: "No ha funcionado. Inténtalo de nuevo.",
    day: (n) => (n === 0 ? "Sembrado hoy" : `Día ${n}`),
    stage: { dark: "A oscuras", light: "A la luz", ready: "Listo para cosechar", late: "Cosecha pronto" },
    next: {
      dark: (d) => `Pasar a la luz: ${d}`,
      harvest: (d) => `Cosecha desde: ${d}`,
      ready: (d) => `En su mejor momento hasta: ${d}`,
      late: "Más adelante se ponen duros o amargos",
    },
    care: { tray: "Pulveriza agua cada día y mantén la tierra húmeda, no empapada.", sprouter: "Enjuaga dos veces al día y escurre bien." },
    harvest: "Cosechado",
    amount: "¿Cuántos gramos? (opcional)",
    save: "Guardar",
    cancel: "Cancelar",
    remove: "Quitar",
    remove_sure: "¿Seguro que lo quitas?",
    history: "Cosechas anteriores",
    harvested_after: (n) => `a los ${n} días`,
    again: "Sembrar otra vez",
    start: "Sembrar una bandeja",
    sown_on: "Sembrado el",
    started: "Tu bandeja ya está en Mis bandejas.",
    buy: "Comprar semillas",
    how: "Cómo se cultiva",
    steps: { soak: "Remojo", sow: "Siembra", dark: "Oscuridad", light: "Luz", harvest: "Cosecha" },
    soak: ([a, b]) => `Deja la semilla en agua fría ${a === b ? a : `de ${a} a ${b}`} horas.`,
    soak_time: ([a, b]) => `${a === b ? a : `${a}-${b}`} horas`,
    sow: {
      tray: (g) => `Llena una bandeja de 20 × 30 cm con 2 o 3 cm de sustrato húmedo o una esterilla de cultivo. Reparte por igual unos ${g} gramos de semilla y presiónala.`,
      sprouter: (g) => `Reparte unos ${g} gramos de semilla en un germinador con rejilla, sin tierra. Enjuaga dos veces al día con agua fría y escurre bien.`,
    },
    dark: "Tapa la bandeja para que quede a oscuras. Mantenla húmeda y revísala cada día.",
    dark_always: "Mantén la bandeja a oscuras hasta la cosecha.",
    light: "Destapa la bandeja y ponla a la luz, lejos del sol fuerte del mediodía.",
    light_now: "Pon la bandeja a la luz desde el principio, lejos del sol fuerte del mediodía.",
    harvest_step: { tray: "Corta justo por encima de la tierra con unas tijeras limpias y enjuaga. Aguanta unos días en la nevera.", sprouter: "Enjuaga bien una vez más, escurre y guarda en la nevera. Cómelo en pocos días." },
    day_n: (n) => `día ${n}`,
    day_range: (a, b) => `días ${a}-${b}`,
    facts: { level: "Dificultad", harvest: "Listo en", seed: "Semilla por bandeja", temp: "Temperatura", regrow: "Rebrota" },
    once: "Sí, una vez",
    tips: { grow: "Consejo", taste: "Sabor", dishes: "Va bien con" },
    caution: "Precaución",
    safe_title: "Comer con seguridad",
    safe: "Usa semilla vendida para germinados o microbrotes, porque la semilla normal de huerto puede estar tratada. Trabaja con la bandeja y las manos limpias. ¿Embarazo, edad avanzada, defensas bajas o niños pequeños en la mesa? Entonces cómelos solo bien calentados.",
    safe_sprouts: "Los germinados crecen con calor y humedad, y eso también gusta a las bacterias. Caliéntalos un momento antes de comerlos.",
    safe_never: "Nunca germines tomate, pimiento, berenjena ni patata: son venenosos.",
    fuzz: "La pelusa blanca pegada a la semilla suelen ser pelos de la raíz. Si desaparece al pulverizar agua, no es moho.",
  },
  gl: {
    intro: "Verde fresco no peitoril da ventá, todo o ano.",
    mine: "As miñas bandexas",
    none_yet: "Aínda non tes ningunha bandexa en marcha. Escolle un tipo abaixo e sementa a primeira.",
    choose: "Que che gustaría cultivar?",
    filters: { all: "Todos", easy: "Doados", fast: "Rápidos", special: "Algo distinto" },
    levels: { easy: "Doada", medium: "Media", hard: "Avanzada" },
    days: ([a, b]) => `de ${a} a ${b} días`,
    special: "Pouco común",
    back: "Volver a microbrotes",
    loading: "Cargando os microbrotes…",
    failed: "Non se puideron cargar os microbrotes.",
    retry: "Tentar de novo",
    action_failed: "Non funcionou. Téntao de novo.",
    day: (n) => (n === 0 ? "Sementado hoxe" : `Día ${n}`),
    stage: { dark: "Ás escuras", light: "Á luz", ready: "Listo para colleitar", late: "Colleita axiña" },
    next: {
      dark: (d) => `Pasar á luz: ${d}`,
      harvest: (d) => `Colleita desde: ${d}`,
      ready: (d) => `No seu mellor momento ata: ${d}`,
      late: "Máis adiante póñense duros ou amargos",
    },
    care: { tray: "Pulveriza auga cada día e mantén a terra húmida, non enchoupada.", sprouter: "Enxauga dúas veces ao día e escorre ben." },
    harvest: "Colleitado",
    amount: "Cantos gramos? (opcional)",
    save: "Gardar",
    cancel: "Cancelar",
    remove: "Quitar",
    remove_sure: "Seguro que o quitas?",
    history: "Colleitas anteriores",
    harvested_after: (n) => `aos ${n} días`,
    again: "Sementar outra vez",
    start: "Sementar unha bandexa",
    sown_on: "Sementado o",
    started: "A túa bandexa xa está nas Miñas bandexas.",
    buy: "Mercar sementes",
    how: "Como se cultiva",
    steps: { soak: "Remollo", sow: "Sementeira", dark: "Escuridade", light: "Luz", harvest: "Colleita" },
    soak: ([a, b]) => `Deixa a semente en auga fría ${a === b ? a : `de ${a} a ${b}`} horas.`,
    soak_time: ([a, b]) => `${a === b ? a : `${a}-${b}`} horas`,
    sow: {
      tray: (g) => `Enche unha bandexa de 20 × 30 cm con 2 ou 3 cm de substrato húmido ou unha esteira de cultivo. Reparte por igual uns ${g} gramos de semente e prémea.`,
      sprouter: (g) => `Reparte uns ${g} gramos de semente nun xerminador con reixa, sen terra. Enxauga dúas veces ao día con auga fría e escorre ben.`,
    },
    dark: "Tapa a bandexa para que quede ás escuras. Manténa húmida e revísaa cada día.",
    dark_always: "Mantén a bandexa ás escuras ata a colleita.",
    light: "Destapa a bandexa e ponna á luz, lonxe do sol forte do mediodía.",
    light_now: "Pon a bandexa á luz desde o principio, lonxe do sol forte do mediodía.",
    harvest_step: { tray: "Corta xusto por riba da terra cunhas tesoiras limpas e enxauga. Aguanta uns días na neveira.", sprouter: "Enxauga ben unha vez máis, escorre e garda na neveira. Cómeo en poucos días." },
    day_n: (n) => `día ${n}`,
    day_range: (a, b) => `días ${a}-${b}`,
    facts: { level: "Dificultade", harvest: "Listo en", seed: "Semente por bandexa", temp: "Temperatura", regrow: "Rebrota" },
    once: "Si, unha vez",
    tips: { grow: "Consello", taste: "Sabor", dishes: "Vai ben con" },
    caution: "Precaución",
    safe_title: "Comer con seguridade",
    safe: "Usa semente vendida para xermolos ou microbrotes, porque a semente normal de horta pode estar tratada. Traballa coa bandexa e as mans limpas. Embarazo, idade avanzada, defensas baixas ou nenos pequenos na mesa? Daquela cómeos só ben quentados.",
    safe_sprouts: "Os xermolos medran con calor e humidade, e iso tamén lles gusta ás bacterias. Quéntaos un momento antes de comelos.",
    safe_never: "Nunca xermines tomate, pemento, berenxena nin pataca: son velenosos.",
    fuzz: "A peluxe branca pegada á semente adoitan ser pelos da raíz. Se desaparece ao pulverizar auga, non é balor.",
  },
};

const FILTERS = {
  all: () => true,
  easy: (m) => m.level === "easy",
  fast: (m) => m.harvest_days[0] <= 7,
  special: (m) => m.special,
};

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const isoToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

class MoestuinMicrogreens extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._filter = "all";
    this._open = null; // id of the microgreen that is shown in full
    this._harvesting = null; // id of the tray whose amount is asked
    this._removing = null;
    this._error = false;
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  set context(context) {
    const first = !this._context;
    const language = !first && context.language !== this._context.language;
    // The state object is replaced only when a tray changed, so other updates never redraw.
    const trays = first || context.state !== this._context.state || context.dark !== this._context.dark;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (first || language) this._load();
    else if (trays && this._list && !this._open) this._render();
  }

  get context() {
    return this._context;
  }

  get _lang() {
    return TEXTS[this._context.language] ? this._context.language : "en";
  }

  get _t() {
    return TEXTS[this._lang];
  }

  async _load() {
    this._frame(`<p class="muted">${esc(this._t.loading)}</p>`);
    try {
      const { microgreens } = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/microgreens/list", language: this._lang });
      this._list = microgreens.sort((a, b) => a.name.localeCompare(b.name));
      this._render();
    } catch (err) {
      console.error("Harvestino: could not load the microgreens", err);
      this._frame(`<p>${esc(this._t.failed)}</p><button class="primary" id="retry">${esc(this._t.retry)}</button>`);
      this.shadowRoot.querySelector("#retry").addEventListener("click", () => this._load());
    }
  }

  _frame(html) {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="micro">${html}</div>`;
  }

  _picture(id, cls) {
    return `<img class="${cls}" src="/moestuin_static/microgreens/${esc(id)}.webp?v=${esc(this._context.version)}" alt="" loading="lazy">`;
  }

  _date(iso) {
    const options = { weekday: "long", day: "numeric", month: "long" };
    return inWords(new Date(`${iso}T12:00:00`).toLocaleDateString(localeFor(this._lang === "en" ? "en-GB" : this._lang), options), this._lang === "en" ? "en-GB" : this._lang);
  }

  async _act(service, data) {
    this._error = false;
    try {
      await this._context.hass.callService("moestuin", service, data);
      return true;
    } catch (err) {
      console.error(`Harvestino: ${service} failed`, err);
      this._error = true;
      return false;
    }
  }

  _render() {
    const item = this._open && this._list.find((m) => m.id === this._open);
    if (item) this._renderItem(item);
    else this._renderList();
  }

  // ---------- trays and list ----------

  _bar(tray) {
    const [from, until] = tray.harvest_days;
    const dark = tray.dark_days === null ? from : tray.dark_days;
    const part = (days, cls) => (days > 0 ? `<span class="${cls}" style="flex:${days}"></span>` : "");
    const at = Math.min(100, (tray.day / until) * 100);
    return `<div class="bar" aria-hidden="true">${part(dark, "p-dark")}${part(from - dark, "p-light")}${part(until - from, "p-ready")}<i style="left:${at}%"></i></div>`;
  }

  _tray(tray) {
    const t = this._t;
    const s = tray.stage;
    const next = s === "late" ? t.next.late
      : s === "ready" ? t.next.ready(this._date(tray.ready_until))
      : s === "dark" && tray.light_on ? t.next.dark(this._date(tray.light_on))
      : t.next.harvest(this._date(tray.ready_from));
    const actions = this._harvesting === tray.id
      ? `<form class="amount" data-amount="${esc(tray.id)}"><label>${esc(t.amount)}<input type="number" min="0" step="1" inputmode="numeric"></label>
          <button class="primary">${esc(t.save)}</button><button type="button" class="soft" data-cancel>${esc(t.cancel)}</button></form>`
      : `<div class="buttons"><button class="${s === "ready" || s === "late" ? "primary" : "soft"}" data-harvest="${esc(tray.id)}">${esc(t.harvest)}</button>
          <button class="quiet" data-remove="${esc(tray.id)}">${esc(this._removing === tray.id ? t.remove_sure : t.remove)}</button></div>`;
    return `<article class="tray ${s}">
      <button class="shot" data-open="${esc(tray.crop_id)}" aria-label="${esc(tray.name)}">${this._picture(tray.crop_id, "")}<span class="badge">${esc(t.day(tray.day))}</span></button>
      <div class="in"><h4>${esc(tray.name)}</h4>
        <div class="state">${esc(t.stage[s])}</div>
        ${this._bar(tray)}
        <p>${esc(next[0].toUpperCase() + next.slice(1))}</p>
        ${s === "dark" || s === "light" ? `<p class="muted">${esc(t.care[tray.method])}</p>` : ""}
        ${actions}</div>
    </article>`;
  }

  _renderList() {
    const t = this._t;
    const { trays = [], harvested = [] } = this._context.state?.attributes || {};
    const shown = this._list.filter(FILTERS[this._filter]);
    this._frame(`
      <p class="muted intro">${esc(t.intro)}</p>
      <div role="alert">${this._error ? `<div class="caution">${esc(t.action_failed)}</div>` : ""}</div>
      <h3>${esc(t.mine)}</h3>
      ${trays.length ? `<div class="trays">${trays.map((tray) => this._tray(tray)).join("")}</div>` : `<p class="empty">${esc(t.none_yet)}</p>`}
      ${harvested.length ? `<details ${this._history ? "open" : ""}><summary>${esc(t.history)} (${harvested.length})</summary><ul>${harvested
        .map((h) => `<li><span><b>${esc(h.name)}</b> <span class="muted">${esc(this._date(h.harvested_on))}, ${esc(t.harvested_after(daysBetween(h.sown_on, h.harvested_on)))}${h.amount_g ? `, ${esc(h.amount_g)} g` : ""}</span></span>
          <button class="soft" data-again="${esc(h.crop_id)}">${esc(t.again)}</button></li>`)
        .join("")}</ul></details>` : ""}
      <h3>${esc(t.choose)}</h3>
      <div class="filters">${Object.keys(FILTERS)
        .map((f) => `<button data-filter="${f}" aria-pressed="${f === this._filter}">${esc(t.filters[f])} <small>${this._list.filter(FILTERS[f]).length}</small></button>`)
        .join("")}</div>
      <div class="grid">${shown
        .map((m) => `<button class="item" data-open="${esc(m.id)}">${this._picture(m.id, "")}
          <span class="text"><b>${esc(m.name)}</b><span class="muted">${esc(t.days(m.harvest_days))} · ${esc(t.levels[m.level].toLowerCase())}</span></span></button>`)
        .join("")}</div>
      ${this._safety(null)}`);
    const root = this.shadowRoot;
    const on = (selector, handler) => root.querySelectorAll(selector).forEach((el) => el.addEventListener("click", () => handler(el)));
    on("[data-open]", (el) => {
      this._from = el.dataset.open;
      this._show(el.dataset.open);
    });
    on("[data-filter]", (el) => {
      this._filter = el.dataset.filter;
      this._render();
      this.shadowRoot.querySelector(`[data-filter="${this._filter}"]`).focus({ preventScroll: true });
    });
    on("[data-harvest]", (el) => {
      this._harvesting = el.dataset.harvest;
      this._removing = null;
      this._render();
      this.shadowRoot.querySelector("[data-amount] input").focus({ preventScroll: true });
    });
    on("[data-cancel]", () => {
      this._harvesting = null;
      this._render();
    });
    on("[data-remove]", async (el) => {
      const id = el.dataset.remove;
      const sure = this._removing === id;
      this._removing = sure ? null : id;
      if (sure) await this._act("delete_microgreens", { tray: id });
      this._render();
      this.shadowRoot.querySelector(`[data-remove="${id}"]`)?.focus({ preventScroll: true });
    });
    on("[data-again]", async (el) => {
      el.disabled = true;
      await this._act("start_microgreens", { crop: el.dataset.again });
      this._render();
    });
    root.querySelector("details")?.addEventListener("toggle", (ev) => (this._history = ev.target.open));
    root.querySelector("[data-amount]")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const amount = ev.target.querySelector("input").value;
      this._harvesting = null;
      await this._act("harvest_microgreens", { tray: ev.target.dataset.amount, ...(amount ? { amount: Number(amount) } : {}) });
      this._render();
    });
  }

  _safety(item) {
    const t = this._t;
    return `<section class="safe"><h3>${esc(t.safe_title)}</h3>
      ${item?.method === "sprouter" ? `<p>${esc(t.safe_sprouts)}</p>` : ""}<p>${esc(t.safe)}</p>
      ${item ? "" : `<p>${esc(t.safe_never)}</p>`}<p>${esc(t.fuzz)}</p></section>`;
  }

  // ---------- one microgreen ----------

  _show(id) {
    this._open = id;
    this._error = false;
    this._render();
    this.shadowRoot.querySelector("h2")?.focus({ preventScroll: true });
    this.scrollIntoView({ block: "start" });
  }

  _close() {
    this._open = null;
    this._render();
    const button = this.shadowRoot.querySelector(`.item[data-open="${this._from}"]`);
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "center" });
  }

  _steps(m) {
    const t = this._t;
    const [from, until] = m.harvest_days;
    const steps = [];
    if (m.soak_hours) steps.push(["soak", t.soak_time(m.soak_hours), t.soak(m.soak_hours)]);
    steps.push(["sow", t.day_n(0), t.sow[m.method](m.seed_g)]);
    if (m.dark_days === null) steps.push(["dark", t.day_range(0, from), t.dark_always]);
    else if (m.dark_days === 0) steps.push(["light", t.day_range(0, from), t.light_now]);
    else steps.push(["dark", t.day_range(0, m.dark_days), t.dark], ["light", t.day_range(m.dark_days, from), t.light]);
    steps.push(["harvest", t.day_range(from, until), t.harvest_step[m.method]]);
    return steps;
  }

  _renderItem(m) {
    const t = this._t;
    const facts = [
      [t.facts.harvest, t.days(m.harvest_days)],
      [t.facts.level, t.levels[m.level]],
      [t.facts.seed, `±${m.seed_g} g`],
      [t.facts.temp, `${m.temp_c.map((c) => Math.round(this._context.units.degrees(c))).join("-")} ${this._context.units.sign}`],
      ...(m.regrow ? [[t.facts.regrow, t.once]] : []),
    ];
    this._frame(`
      <button class="link" id="back">‹ ${esc(t.back)}</button>
      <div class="head">${this._picture(m.id, "hero")}
        <div class="who"><h2 tabindex="-1">${esc(m.name)}</h2><div class="latin muted">${esc(m.latin)}</div>
          ${m.special ? `<span class="tag">${esc(t.special)}</span>` : ""}
          <dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
          <form id="start"><label>${esc(t.sown_on)}<input type="date" value="${isoToday()}" max="${isoToday()}" required></label><button class="primary">${esc(t.start)}</button>
            ${m.shop_url ? `<a class="link" href="${esc(m.shop_url)}" target="_blank" rel="noopener sponsored">${esc(t.buy)}</a>` : ""}</form>
          <div id="message" role="status"></div></div></div>
      ${m.tips.caution ? `<div class="caution"><b>${esc(t.caution)}</b> ${esc(m.tips.caution)}</div>` : ""}
      <section><h3>${esc(t.how)}</h3><ol class="steps">${this._steps(m)
        .map(([key, when, text]) => `<li class="s-${key}"><div><b>${esc(t.steps[key])}</b> <span class="muted">${esc(when)}</span></div><p>${esc(text)}</p></li>`)
        .join("")}</ol></section>
      <section class="three">${["grow", "taste", "dishes"].map((k) => `<div><h4>${esc(t.tips[k])}</h4><p>${esc(m.tips[k])}</p></div>`).join("")}</section>
      ${this._safety(m)}`);
    const root = this.shadowRoot;
    root.querySelector("#back").addEventListener("click", () => this._close());
    root.querySelector("#start").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const button = ev.target.querySelector("button");
      button.disabled = true;
      const done = await this._act("start_microgreens", { crop: m.id, date: ev.target.querySelector("input").value });
      button.disabled = false;
      root.querySelector("#message").textContent = done ? t.started : t.action_failed;
    });
  }
}

const STYLES = `
  :host { display: block; scroll-margin-top: 64px; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.3); --p-dark: #6d6489; --p-light: #f0c33c; --p-ready: #4fa552; }
  :host([dark]) { --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --p-dark: #8c82ad; }
  * { box-sizing: border-box; }
  .micro { color: var(--text); }
  button, input { font: inherit; color: inherit; }
  button { cursor: pointer; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  h2:focus { outline: none; }
  h2 { margin: 0; font-size: 1.5rem; line-height: 1.2; }
  h3 { margin: 18px 0 8px; font-size: 1.05rem; }
  h4 { margin: 0 0 2px; font-size: 1rem; }
  p { margin: 0; line-height: 1.45; }
  .muted { color: var(--muted); }
  .empty { background: var(--surface); border-radius: 16px; padding: 14px 16px; }
  .trays { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 12px; }
  .tray { background: var(--surface); border-radius: 18px; overflow: hidden; box-shadow: 0 2px 8px rgba(60,70,40,0.08); display: flex; flex-direction: column; }
  .tray.ready, .tray.late { box-shadow: 0 0 0 2px var(--p-ready); }
  .shot { position: relative; border: none; padding: 0; display: block; background: none; }
  .shot img { display: block; width: 100%; aspect-ratio: 16 / 8; object-fit: cover; object-position: 50% 75%; }
  .badge { position: absolute; left: 10px; top: 10px; background: #fff; color: #2f6f38; border-radius: 999px; padding: 3px 11px; font-weight: 700; font-size: 0.85rem; }
  .in { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
  .in p { font-size: 0.92rem; }
  .state { font-weight: 700; color: var(--green-dark); font-size: 0.92rem; }
  .bar { position: relative; display: flex; gap: 2px; height: 10px; margin: 4px 0; }
  .bar span:first-child { border-radius: 6px 0 0 6px; } .bar span:nth-last-child(2) { border-radius: 0 6px 6px 0; }
  .p-dark { background: var(--p-dark); } .p-light { background: var(--p-light); } .p-ready { background: var(--p-ready); }
  .bar i { position: absolute; top: -4px; width: 18px; height: 18px; margin-left: -9px; border-radius: 50%; background: #fff; border: 4px solid #2f6f38; }
  .buttons { margin-top: auto; padding-top: 6px; display: flex; flex-wrap: wrap; gap: 8px; }
  .primary, .soft, .quiet { border: none; border-radius: 12px; padding: 9px 16px; font-weight: 700; }
  .primary { background: var(--green); color: #fff; }
  :host([dark]) .primary { color: #15200f; }
  .primary:disabled { opacity: 0.6; }
  .soft { background: var(--soft); color: var(--green-dark); }
  .quiet { background: none; color: var(--muted); font-weight: 400; padding-inline: 8px; }
  .amount { display: flex; flex-wrap: wrap; gap: 8px; align-items: end; }
  label { display: flex; flex-direction: column; gap: 4px; font-size: 0.85rem; color: var(--muted); }
  input { padding: 9px 12px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-size: 1rem; min-width: 0; }
  :host([dark]) input { color-scheme: dark; }
  .amount label { flex: 1 1 100%; }
  details { margin-top: 12px; }
  summary { cursor: pointer; font-weight: 700; color: var(--green-dark); }
  ul { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 6px; }
  li { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  ul .soft { padding: 6px 12px; font-size: 0.88rem; flex: none; }
  .filters { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .filters button { border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 6px 13px; font-weight: 700; }
  .filters small { font-weight: 400; color: var(--muted); }
  .filters button[aria-pressed="true"] { background: var(--soft); border-color: var(--green); color: var(--green-dark); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(46%, 190px), 1fr)); gap: 12px; }
  .item { display: flex; flex-direction: column; text-align: left; padding: 0; border: none; border-radius: 16px; overflow: hidden; background: var(--surface); box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  .item:hover { box-shadow: 0 0 0 2px var(--green); }
  .item img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; }
  .text { padding: 8px 12px 11px; display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
  .text .muted { font-size: 0.82rem; }
  .link { background: none; border: none; color: var(--green-dark); font-weight: 700; padding: 6px 0; text-decoration: none; }
  .head { display: flex; flex-wrap: wrap; gap: 18px; margin: 8px 0 14px; align-items: center; }
  .hero { flex: 1 1 300px; min-width: 0; width: 100%; max-width: 560px; border-radius: 20px; display: block; }
  .who { flex: 1 1 260px; min-width: 0; }
  .latin { font-style: italic; }
  .tag { display: inline-block; margin-top: 6px; background: var(--soft); color: var(--green-dark); border-radius: 999px; padding: 2px 10px; font-size: 0.82rem; font-weight: 700; }
  dl { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px 14px; margin: 14px 0; }
  dt { font-size: 0.8rem; color: var(--muted); }
  dd { margin: 0; font-weight: 700; }
  #start { display: flex; flex-wrap: wrap; gap: 10px; align-items: end; }
  #message { font-weight: 700; color: var(--green-dark); margin-top: 8px; }
  #message:empty { display: none; }
  section { background: var(--surface); border-radius: 18px; padding: 14px 16px; margin-bottom: 12px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  section h3 { margin-top: 0; }
  .steps { list-style: none; margin: 0; padding: 0; }
  .steps li { display: block; border-left: 6px solid var(--p-ready); padding: 2px 0 2px 14px; margin-bottom: 10px; }
  .steps li:last-child { margin-bottom: 0; }
  .steps .s-soak { border-color: #5aa5cf; } .steps .s-sow { border-color: #a07a55; } .steps .s-dark { border-color: var(--p-dark); } .steps .s-light { border-color: var(--p-light); }
  .three { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 12px 20px; }
  .safe { margin-top: 18px; background: var(--soft); box-shadow: none; }
  .safe p + p { margin-top: 8px; }
  .caution { background: #fdf0c8; color: #5c4400; border-radius: 14px; padding: 10px 14px; margin-bottom: 12px; line-height: 1.4; }
`;

if (!customElements.get("moestuin-microgreens")) customElements.define("moestuin-microgreens", MoestuinMicrogreens);
