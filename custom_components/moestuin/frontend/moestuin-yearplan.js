/*
 * Harvestino year plan: choose what you want to eat, get a plan with amounts, months and beds.
 * Used by moestuin-card.js, which keeps one element alive so choices survive a redraw.
 * mode "plan" shows the whole plan, mode "suggest" only the crop suggestions.
 */

import { errorText } from "./moestuin-error.js";
import { localeFor } from "./moestuin-garden-words.js";

// Polish counts in three ways: 1 roślina, 2 rośliny, 5 roślin.
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

const T = {
  nl: {
    title: "Wat wil je eten?",
    intro: "Kies je gewassen en voor hoeveel personen. Harvestino rekent uit hoeveel planten je nodig hebt, wanneer je begint en in welk bed ze passen.",
    persons: "Personen", year: "Jaar", pick: "Zoek een gewas, bijv. Prei", popular: "Veel gekozen", chosen: (n) => `Jouw keuze (${n})`,
    amount: { little: "weinig", normal: "gewoon", lots: "veel" }, amount_hint: "Tik op weinig, gewoon of veel om de hoeveelheid aan te passen.",
    make: "Maak mijn jaarplan", remake: "Plan opnieuw maken", making: "Even rekenen…", cancel: "Annuleren", edit: "Aanpassen",
    from_garden: "Neem mijn moestuin over",
    unknown: (n) => `${n} staat niet in de gewassenlijst.`, failed: "Het plan maken is niet gelukt.",
    heading: (y) => `Jaarplan ${y}`, summary: (p, c) => `${p} ${p === 1 ? "persoon" : "personen"} · ${c} ${c === 1 ? "gewas" : "gewassen"}`,
    no_beds: (m) => `Je hebt nog geen bedden getekend. Voor dit plan heb je ongeveer ${m} m² nodig. Teken je bedden op de tuinplanner en maak het plan opnieuw, dan krijgt elk gewas een plek.`,
    scaled: (pct, need, have) => `Alles tegelijk past niet: op het drukste moment is ongeveer ${need} m² nodig en je bedden zijn samen ${have} m². Daarom staat er ongeveer ${pct}% van de hoeveelheid in het plan.`,
    unplaced: (n) => `Geen plek gevonden voor ${n}. Kies minder gewassen of maak een bed erbij.`,
    present: (n) => `Groeit al in je moestuin en is niet opnieuw ingepland: ${n}.`,
    too_late: (n) => `Te laat om dit jaar nog te beginnen: ${n}.`,
    tasks: "Wat doe je wanneer", beds: "Wat staat waar", shopping: "Boodschappenlijst",
    action: { sow_indoors: "binnen zaaien", sow_outdoors: "buiten zaaien", plant_out: "uitplanten", set_out: "poten" },
    plants: (n) => `${n} ${n === 1 ? "plant" : "planten"}`, row: (m) => `${m} m rij`,
    seedlings: "koop jonge plantjes", done: "Gedaan", is_done: "Gedaan", harvest: "Oogsten", no_bed: "Nog geen bed",
    move: "Ander bed", friends: (n) => `goede buren: ${n}`, enemies: (n) => `slechte buur in dit bed: ${n}`,
    rotation: (n) => `zelfde familie stond hier al: ${n}`, stays: "blijft staan",
    first_harvest: (n) => (n === 1 ? "eerste oogst volgend jaar" : `eerste oogst over ${n} jaar`),
    legend: { raise: "voorzaaien", grow: "groeit in het bed", pick: "oogsten" },
    show_all: "Hele jaar tonen", show_less: "Minder tonen", empty_bed: "Dit bed blijft vrij. Ruimte voor een extra gewas of een groenbemester.",
    in_stock: "zaad in huis", buy: "Kopen", all_there: "Je hebt alles al in huis of in de grond.",
    kind: { seed: "zaad", bulb: "plantgoed", tuber: "pootgoed", plant: "plantjes" },
    for_n: (n) => `voor ${n} ${n === 1 ? "plant" : "planten"}`,
    suggest: "Past goed bij jouw moestuin", suggest_hint: "Voorstellen op basis van wat er bij jou groeit of in je plan staat.",
    why: { friends: (r) => `goede buur van ${r.names.join(", ")}`, repeat: () => "wilde je weer telen", rotation: () => "nieuwe familie, goed voor de wisselteelt", soil: (r) => `groeit goed op ${{ sand: "zand", loam: "leem", clay: "klei", peat: "veen" }[r.soil]}`, soon: (r, t) => `${t.action[r.action]} in ${t.months[r.month - 1]}` },
    add_plan: "In plan", add_garden: "Toevoegen", added: "Toegevoegd",
    pending: (n) => `${n} toegevoegd aan je keuze. Maak het plan opnieuw om de plek te bepalen.`,
    months: ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
    letters: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
  },
  en: {
    title: "What do you want to eat?",
    intro: "Choose your crops and for how many people. Harvestino works out how many plants you need, when to start and which bed they fit in.",
    persons: "People", year: "Year", pick: "Find a crop, e.g. Leek", popular: "Often chosen", chosen: (n) => `Your choice (${n})`,
    amount: { little: "a little", normal: "normal", lots: "a lot" }, amount_hint: "Tap a little, normal or a lot to change the amount.",
    make: "Make my year plan", remake: "Make the plan again", making: "Working it out…", cancel: "Cancel", edit: "Change",
    from_garden: "Copy from my garden",
    unknown: (n) => `${n} is not in the crop list.`, failed: "Making the plan did not work.",
    heading: (y) => `Year plan ${y}`, summary: (p, c) => `${p} ${p === 1 ? "person" : "people"} · ${c} ${c === 1 ? "crop" : "crops"}`,
    no_beds: (m) => `You have not drawn any beds yet. This plan needs about ${m} m². Draw your beds in the garden planner and make the plan again to give every crop a spot.`,
    scaled: (pct, need, have) => `Not everything fits: the busiest moment needs about ${need} m² and your beds are ${have} m² together. The plan has about ${pct}% of the amounts.`,
    unplaced: (n) => `No spot found for ${n}. Choose fewer crops or add a bed.`,
    present: (n) => `Already in your garden, so not planned again: ${n}.`,
    too_late: (n) => `Too late to start this year: ${n}.`,
    tasks: "What to do when", beds: "What grows where", shopping: "Shopping list",
    action: { sow_indoors: "sow indoors", sow_outdoors: "sow outdoors", plant_out: "plant out", set_out: "set out" },
    plants: (n) => `${n} ${n === 1 ? "plant" : "plants"}`, row: (m) => `${m} m row`,
    seedlings: "buy young plants", done: "Done", is_done: "Done", harvest: "Harvest", no_bed: "No bed yet",
    move: "Other bed", friends: (n) => `good neighbours: ${n}`, enemies: (n) => `bad neighbour in this bed: ${n}`,
    rotation: (n) => `same family grew here before: ${n}`, stays: "stays",
    first_harvest: (n) => (n === 1 ? "first harvest next year" : `first harvest in ${n} years`),
    legend: { raise: "raising", grow: "in the bed", pick: "harvest" },
    show_all: "Show whole year", show_less: "Show less", empty_bed: "This bed stays free. Room for another crop or green manure.",
    in_stock: "seed in stock", buy: "Buy", all_there: "You have everything in stock or in the ground.",
    kind: { seed: "seed", bulb: "sets", tuber: "tubers", plant: "young plants" },
    for_n: (n) => `for ${n} ${n === 1 ? "plant" : "plants"}`,
    suggest: "Goes well with your garden", suggest_hint: "Suggestions based on what you grow or have in your plan.",
    why: { friends: (r) => `good neighbour of ${r.names.join(", ")}`, repeat: () => "you wanted to grow it again", rotation: () => "a new family, good for crop rotation", soil: (r) => `does well on ${{ sand: "sand", loam: "loam", clay: "clay", peat: "peat" }[r.soil]}`, soon: (r, t) => `${t.action[r.action]} in ${t.months[r.month - 1]}` },
    add_plan: "Plan it", add_garden: "Add", added: "Added",
    pending: (n) => `${n} added to your choice. Make the plan again to give it a spot.`,
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    letters: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
  },
  fr: {
    title: "Que voulez-vous manger ?",
    intro: "Choisissez vos cultures et le nombre de personnes. Harvestino calcule combien de plantes il vous faut, quand commencer et dans quelle planche elles tiennent.",
    persons: "Personnes", year: "Année", pick: "Chercher une culture, par ex. Poireau", popular: "Souvent choisi", chosen: (n) => `Votre choix (${n})`,
    amount: { little: "un peu", normal: "normal", lots: "beaucoup" }, amount_hint: "Touchez un peu, normal ou beaucoup pour changer la quantité.",
    make: "Créer mon plan annuel", remake: "Refaire le plan", making: "Calcul en cours…", cancel: "Annuler", edit: "Modifier",
    from_garden: "Reprendre de mon potager",
    unknown: (n) => `${n} n'est pas dans la liste des cultures.`, failed: "Impossible de créer le plan.",
    heading: (y) => `Plan annuel ${y}`, summary: (p, c) => `${p} ${p === 1 ? "personne" : "personnes"} · ${c} ${c === 1 ? "culture" : "cultures"}`,
    no_beds: (m) => `Vous n'avez pas encore dessiné de planches. Ce plan demande environ ${m} m². Dessinez vos planches dans le planificateur et refaites le plan pour donner une place à chaque culture.`,
    scaled: (pct, need, have) => `Tout ne tient pas : au moment le plus chargé, il faut environ ${need} m² et vos planches font ${have} m² au total. Le plan contient environ ${pct} % des quantités.`,
    unplaced: (n) => `Pas de place trouvée pour ${n}. Choisissez moins de cultures ou ajoutez une planche.`,
    present: (n) => `Déjà dans votre potager, donc pas prévu de nouveau : ${n}.`,
    too_late: (n) => `Trop tard pour commencer cette année : ${n}.`,
    tasks: "Que faire et quand", beds: "Ce qui pousse où", shopping: "Liste d'achats",
    action: { sow_indoors: "semer à l'intérieur", sow_outdoors: "semer dehors", plant_out: "planter dehors", set_out: "planter" },
    plants: (n) => `${n} ${n === 1 ? "plante" : "plantes"}`, row: (m) => `${m} m de ligne`,
    seedlings: "acheter de jeunes plants", done: "Fait", is_done: "Fait", harvest: "Récolter", no_bed: "Pas encore de planche",
    move: "Autre planche", friends: (n) => `bons voisins : ${n}`, enemies: (n) => `mauvais voisin dans cette planche : ${n}`,
    rotation: (n) => `même famille ici auparavant : ${n}`, stays: "reste en place",
    first_harvest: (n) => (n === 1 ? "première récolte l'an prochain" : `première récolte dans ${n} ans`),
    legend: { raise: "semis en pépinière", grow: "dans la planche", pick: "récolte" },
    show_all: "Voir toute l'année", show_less: "Voir moins", empty_bed: "Cette planche reste libre. De la place pour une autre culture ou un engrais vert.",
    in_stock: "graines en stock", buy: "Acheter", all_there: "Vous avez tout en stock ou en terre.",
    kind: { seed: "graines", bulb: "bulbilles", tuber: "tubercules", plant: "jeunes plants" },
    for_n: (n) => `pour ${n} ${n === 1 ? "plante" : "plantes"}`,
    suggest: "Va bien avec votre potager", suggest_hint: "Suggestions d'après ce que vous cultivez ou avez dans votre plan.",
    why: { friends: (r) => `bon voisin de : ${r.names.join(", ")}`, repeat: () => "vous vouliez le refaire", rotation: () => "une nouvelle famille, bon pour la rotation", soil: (r) => `pousse bien sur ${{ sand: "le sable", loam: "le limon", clay: "l'argile", peat: "la tourbe" }[r.soil]}`, soon: (r, t) => `${t.action[r.action]} en ${t.months[r.month - 1]}` },
    add_plan: "Prévoir", add_garden: "Ajouter", added: "Ajouté",
    pending: (n) => `${n} ajouté à votre choix. Refaites le plan pour lui donner une place.`,
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    letters: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
  },
  de: {
    title: "Was möchtest du essen?",
    intro: "Wähle deine Kulturen und für wie viele Personen. Harvestino rechnet aus, wie viele Pflanzen du brauchst, wann du anfängst und in welches Beet sie passen.",
    persons: "Personen", year: "Jahr", pick: "Kultur suchen, z. B. Lauch", popular: "Oft gewählt", chosen: (n) => `Deine Auswahl (${n})`,
    amount: { little: "wenig", normal: "normal", lots: "viel" }, amount_hint: "Tippe auf wenig, normal oder viel, um die Menge zu ändern.",
    make: "Jahresplan erstellen", remake: "Plan neu erstellen", making: "Wird berechnet…", cancel: "Abbrechen", edit: "Ändern",
    from_garden: "Aus meinem Garten übernehmen",
    unknown: (n) => `${n} steht nicht in der Liste.`, failed: "Der Plan konnte nicht erstellt werden.",
    heading: (y) => `Jahresplan ${y}`, summary: (p, c) => `${p} ${p === 1 ? "Person" : "Personen"} · ${c} ${c === 1 ? "Kultur" : "Kulturen"}`,
    no_beds: (m) => `Du hast noch keine Beete gezeichnet. Dieser Plan braucht etwa ${m} m². Zeichne deine Beete im Gartenplaner und erstelle den Plan neu, dann bekommt jede Kultur einen Platz.`,
    scaled: (pct, need, have) => `Es passt nicht alles: In der vollsten Zeit braucht es etwa ${need} m², deine Beete haben zusammen ${have} m². Der Plan enthält etwa ${pct} % der Mengen.`,
    unplaced: (n) => `Kein Platz gefunden für ${n}. Wähle weniger Kulturen oder füge ein Beet hinzu.`,
    present: (n) => `Schon in deinem Garten, deshalb nicht noch einmal geplant: ${n}.`,
    too_late: (n) => `Dieses Jahr zu spät zum Anfangen: ${n}.`,
    tasks: "Was wann zu tun ist", beds: "Was wo wächst", shopping: "Einkaufsliste",
    action: { sow_indoors: "drinnen säen", sow_outdoors: "draußen säen", plant_out: "auspflanzen", set_out: "stecken" },
    plants: (n) => `${n} ${n === 1 ? "Pflanze" : "Pflanzen"}`, row: (m) => `${m} m Reihe`,
    seedlings: "Jungpflanzen kaufen", done: "Erledigt", is_done: "Erledigt", harvest: "Ernten", no_bed: "Noch kein Beet",
    move: "Anderes Beet", friends: (n) => `gute Nachbarn: ${n}`, enemies: (n) => `schlechter Nachbar in diesem Beet: ${n}`,
    rotation: (n) => `gleiche Familie stand hier schon: ${n}`, stays: "bleibt stehen",
    first_harvest: (n) => (n === 1 ? "erste Ernte nächstes Jahr" : `erste Ernte in ${n} Jahren`),
    legend: { raise: "Anzucht", grow: "im Beet", pick: "Ernte" },
    show_all: "Ganzes Jahr zeigen", show_less: "Weniger zeigen", empty_bed: "Dieses Beet bleibt frei. Platz für eine weitere Kultur oder Gründüngung.",
    in_stock: "Saatgut im Vorrat", buy: "Kaufen", all_there: "Du hast alles im Vorrat oder in der Erde.",
    kind: { seed: "Saatgut", bulb: "Steckzwiebeln", tuber: "Knollen", plant: "Jungpflanzen" },
    for_n: (n) => `für ${n} ${n === 1 ? "Pflanze" : "Pflanzen"}`,
    suggest: "Passt gut in deinen Garten", suggest_hint: "Vorschläge nach dem, was bei dir wächst oder in deinem Plan steht.",
    why: { friends: (r) => `guter Nachbar von: ${r.names.join(", ")}`, repeat: () => "das wolltest du wieder anbauen", rotation: () => "eine neue Familie, gut für die Fruchtfolge", soil: (r) => `wächst gut auf ${{ sand: "Sand", loam: "Lehm", clay: "Ton", peat: "Moorboden" }[r.soil]}`, soon: (r, t) => `${t.action[r.action]} im ${t.months[r.month - 1]}` },
    add_plan: "Einplanen", add_garden: "Hinzufügen", added: "Hinzugefügt",
    pending: (n) => `${n} zu deiner Auswahl hinzugefügt. Erstelle den Plan neu, dann bekommt die Kultur einen Platz.`,
    months: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
    letters: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
  },
  it: {
    title: "Che cosa vuoi mangiare?", intro: "Scegli le colture e per quante persone. Harvestino calcola quante piante servono, quando cominciare e in quale aiuola stanno.", persons: "Persone", year: "Anno", pick: "Cerca una coltura, per es. Porro", popular: "Le più scelte", chosen: (n) => `La tua scelta (${n})`,
    amount: { little: "poco", normal: "normale", lots: "molto" }, amount_hint: "Tocca poco, normale o molto per cambiare la quantità.", make: "Crea il mio piano annuale", remake: "Rifai il piano", making: "Sto calcolando…", cancel: "Annulla", edit: "Modifica", from_garden: "Copia dal mio orto", unknown: (n) => `${n} non è nell'elenco.`, failed: "Non è stato possibile creare il piano.",
    heading: (y) => `Piano annuale ${y}`, summary: (p, c) => `${p} ${p === 1 ? "persona" : "persone"} · ${c} ${c === 1 ? "coltura" : "colture"}`,
    no_beds: (m) => `Non hai ancora disegnato aiuole. Questo piano richiede circa ${m} m². Disegnale nel pianificatore e rifai il piano, così ogni coltura avrà il suo posto.`, scaled: (pct, need, have) => `Non ci sta tutto: nel momento più pieno servono circa ${need} m² e le tue aiuole insieme sono ${have} m². Il piano ha circa il ${pct}% delle quantità.`,
    unplaced: (n) => `Nessun posto trovato per: ${n}. Scegli meno colture o aggiungi un'aiuola.`, present: (n) => `Già nel tuo orto, quindi non previsti di nuovo: ${n}.`, too_late: (n) => `Quest'anno è troppo tardi per iniziare: ${n}.`,
    tasks: "Che cosa fare e quando", beds: "Che cosa cresce e dove", shopping: "Lista della spesa", action: { sow_indoors: "semina al chiuso", sow_outdoors: "semina all'aperto", plant_out: "trapianta fuori", set_out: "pianta" }, plants: (n) => `${n} ${n === 1 ? "pianta" : "piante"}`, row: (m) => `${m} m di fila`, seedlings: "compra le piantine", done: "Fatto", is_done: "Fatto", harvest: "Raccolto", no_bed: "Ancora senza aiuola", move: "Altra aiuola",
    friends: (n) => `buoni vicini: ${n}`, enemies: (n) => `cattivo vicino in questa aiuola: ${n}`, rotation: (n) => `qui c'era già la stessa famiglia: ${n}`, stays: "resta", first_harvest: (n) => (n === 1 ? "primo raccolto l'anno prossimo" : `primo raccolto tra ${n} anni`),
    legend: { raise: "in crescita al chiuso", grow: "nell'aiuola", pick: "raccolto" }, show_all: "Mostra tutto l'anno", show_less: "Mostra meno", empty_bed: "Questa aiuola resta libera. C'è posto per un'altra coltura o per il sovescio.", in_stock: "semi in casa", buy: "Compra", all_there: "Hai già tutto in casa o in terra.", kind: { seed: "semi", bulb: "bulbilli", tuber: "tuberi", plant: "piantine" }, for_n: (n) => `per ${n} ${n === 1 ? "pianta" : "piante"}`,
    suggest: "Sta bene nel tuo orto", suggest_hint: "Suggerimenti in base a quello che coltivi o hai nel piano.", why: { friends: (r) => `buon vicino di: ${r.names.join(", ")}`, repeat: () => "volevi rifarlo", rotation: () => "una famiglia nuova, utile per la rotazione", soil: (r) => `va bene su ${{ sand: "sabbia", loam: "medio impasto", clay: "argilla", peat: "torba" }[r.soil]}`, soon: (r, t) => `${t.action[r.action]}: ${t.months[r.month - 1]}` },
    add_plan: "Metti nel piano", add_garden: "Aggiungi", added: "Aggiunto", pending: (n) => `${n}: aggiunto alla tua scelta. Rifai il piano per dargli un posto.`,
    months: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"], letters: ["G", "F", "M", "A", "M", "G", "L", "A", "S", "O", "N", "D"],
  },
  pl: {
    title: "Co chcesz jeść?", intro: "Wybierz rośliny i liczbę osób. Harvestino obliczy, ile roślin potrzebujesz, kiedy zacząć i na której grządce się zmieszczą.", persons: "Osoby", year: "Rok", pick: "Znajdź roślinę, np. Por", popular: "Często wybierane", chosen: (n) => `Twój wybór (${n})`,
    amount: { little: "mało", normal: "normalnie", lots: "dużo" }, amount_hint: "Dotknij mało, normalnie lub dużo, aby zmienić ilość.", make: "Utwórz mój plan roczny", remake: "Utwórz plan ponownie", making: "Liczę…", cancel: "Anuluj", edit: "Zmień", from_garden: "Skopiuj z mojego ogrodu", unknown: (n) => `${n}: nie ma na liście.`, failed: "Nie udało się utworzyć planu.",
    heading: (y) => `Plan roczny ${y}`, summary: (p, c) => `${p} ${plural(p, "osoba", "osoby", "osób")} · ${c} ${plural(c, "roślina", "rośliny", "roślin")}`,
    no_beds: (m) => `Nie narysowano jeszcze grządek. Ten plan wymaga około ${m} m². Narysuj grządki w planerze ogrodu i utwórz plan ponownie, aby każda roślina miała miejsce.`, scaled: (pct, need, have) => `Nie wszystko się zmieści: w najpełniejszym momencie potrzeba około ${need} m², a Twoje grządki mają razem ${have} m². Plan obejmuje około ${pct}% ilości.`,
    unplaced: (n) => `Nie znaleziono miejsca dla: ${n}. Wybierz mniej roślin lub dodaj grządkę.`, present: (n) => `Już w Twoim ogrodzie, więc nie planujemy ponownie: ${n}.`, too_late: (n) => `W tym roku za późno, żeby zacząć: ${n}.`,
    tasks: "Co i kiedy zrobić", beds: "Co gdzie rośnie", shopping: "Lista zakupów", action: { sow_indoors: "siew w domu", sow_outdoors: "siew do gruntu", plant_out: "wysadzanie", set_out: "sadzenie" }, plants: (n) => `${n} ${plural(n, "roślina", "rośliny", "roślin")}`, row: (m) => `${m} m rzędu`, seedlings: "kup sadzonki", done: "Zrobione", is_done: "Zrobione", harvest: "Zbiory", no_bed: "Jeszcze bez grządki", move: "Inna grządka",
    friends: (n) => `dobrzy sąsiedzi: ${n}`, enemies: (n) => `zły sąsiad na tej grządce: ${n}`, rotation: (n) => `rosła tu już ta sama rodzina: ${n}`, stays: "zostaje", first_harvest: (n) => (n === 1 ? "pierwsze zbiory za rok" : `pierwsze zbiory za ${n} ${plural(n, "rok", "lata", "lat")}`),
    legend: { raise: "rozsada", grow: "na grządce", pick: "zbiory" }, show_all: "Pokaż cały rok", show_less: "Pokaż mniej", empty_bed: "Ta grządka pozostaje wolna. Jest miejsce na inną roślinę lub nawóz zielony.", in_stock: "nasiona w zapasie", buy: "Kup", all_there: "Masz już wszystko w zapasie lub w ziemi.", kind: { seed: "nasiona", bulb: "dymka", tuber: "bulwy", plant: "sadzonki" }, for_n: (n) => `na ${n} ${plural(n, "roślinę", "rośliny", "roślin")}`,
    suggest: "Pasuje do Twojego ogrodu", suggest_hint: "Propozycje na podstawie tego, co uprawiasz lub masz w planie.", why: { friends: (r) => `dobry sąsiad dla: ${r.names.join(", ")}`, repeat: () => "miało być znowu", rotation: () => "nowa rodzina, dobra dla płodozmianu", soil: (r) => `dobra gleba: ${{ sand: "piasek", loam: "glina uprawna", clay: "ił", peat: "torf" }[r.soil]}`, soon: (r, t) => `${t.action[r.action]}: ${t.months[r.month - 1]}` },
    add_plan: "Zaplanuj", add_garden: "Dodaj", added: "Dodano", pending: (n) => `${n}: dodano do wyboru. Utwórz plan ponownie, aby znaleźć miejsce.`,
    months: ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"], letters: ["S", "L", "M", "K", "M", "C", "L", "S", "W", "P", "L", "G"],
  },
  pt: {
    title: "O que quer comer?", intro: "Escolha as culturas e para quantas pessoas. O Harvestino calcula de quantas plantas precisa, quando começar e em que canteiro cabem.", persons: "Pessoas", year: "Ano", pick: "Procurar uma cultura, por ex. Alho-francês", popular: "Mais escolhidas", chosen: (n) => `A sua escolha (${n})`,
    amount: { little: "pouco", normal: "normal", lots: "muito" }, amount_hint: "Toque em pouco, normal ou muito para mudar a quantidade.", make: "Fazer o meu plano anual", remake: "Fazer o plano de novo", making: "A calcular…", cancel: "Cancelar", edit: "Alterar", from_garden: "Copiar da minha horta", unknown: (n) => `${n} não está na lista.`, failed: "Não foi possível fazer o plano.",
    heading: (y) => `Plano anual ${y}`, summary: (p, c) => `${p} ${p === 1 ? "pessoa" : "pessoas"} · ${c} ${c === 1 ? "cultura" : "culturas"}`,
    no_beds: (m) => `Ainda não desenhou canteiros. Este plano precisa de cerca de ${m} m². Desenhe os canteiros no planeador e faça o plano de novo, para cada cultura ter o seu lugar.`, scaled: (pct, need, have) => `Não cabe tudo: no momento mais cheio são precisos cerca de ${need} m² e os seus canteiros somam ${have} m². O plano tem cerca de ${pct}% das quantidades.`,
    unplaced: (n) => `Sem lugar para: ${n}. Escolha menos culturas ou acrescente um canteiro.`, present: (n) => `Já na sua horta, por isso não planeado de novo: ${n}.`, too_late: (n) => `Este ano já é tarde para começar: ${n}.`,
    tasks: "O que fazer e quando", beds: "O que cresce onde", shopping: "Lista de compras", action: { sow_indoors: "semear dentro de casa", sow_outdoors: "semear lá fora", plant_out: "plantar lá fora", set_out: "plantar" }, plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`, row: (m) => `${m} m de fila`, seedlings: "comprar plantas novas", done: "Feito", is_done: "Feito", harvest: "Colheita", no_bed: "Ainda sem canteiro", move: "Outro canteiro",
    friends: (n) => `bons vizinhos: ${n}`, enemies: (n) => `mau vizinho neste canteiro: ${n}`, rotation: (n) => `a mesma família já cresceu aqui: ${n}`, stays: "fica", first_harvest: (n) => (n === 1 ? "primeira colheita no próximo ano" : `primeira colheita daqui a ${n} anos`),
    legend: { raise: "a germinar em casa", grow: "no canteiro", pick: "colheita" }, show_all: "Mostrar o ano todo", show_less: "Mostrar menos", empty_bed: "Este canteiro fica livre. Há lugar para outra cultura ou adubo verde.", in_stock: "sementes em casa", buy: "Comprar", all_there: "Já tem tudo em casa ou na terra.", kind: { seed: "sementes", bulb: "bolbilhos", tuber: "tubérculos", plant: "plantas novas" }, for_n: (n) => `para ${n} ${n === 1 ? "planta" : "plantas"}`,
    suggest: "Fica bem na sua horta", suggest_hint: "Sugestões com base no que cultiva ou tem no plano.", why: { friends: (r) => `bom vizinho de: ${r.names.join(", ")}`, repeat: () => "queria repetir", rotation: () => "uma família nova, boa para a rotação", soil: (r) => `dá-se bem em ${{ sand: "areia", loam: "terra franca", clay: "argila", peat: "turfa" }[r.soil]}`, soon: (r, t) => `${t.action[r.action]}: ${t.months[r.month - 1]}` },
    add_plan: "Planear", add_garden: "Adicionar", added: "Adicionado", pending: (n) => `${n}: acrescentado à sua escolha. Faça o plano de novo para lhe dar um lugar.`,
    months: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"], letters: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
  },
  es: {
    title: "¿Qué quieres comer?",
    intro: "Elige tus cultivos y para cuántas personas. Harvestino calcula cuántas plantas necesitas, cuándo empezar y en qué bancal caben.",
    persons: "Personas", year: "Año", pick: "Busca un cultivo, p. ej. Puerro", popular: "Los más elegidos", chosen: (n) => `Tu selección (${n})`,
    amount: { little: "poco", normal: "normal", lots: "mucho" }, amount_hint: "Toca poco, normal o mucho para cambiar la cantidad.",
    make: "Hacer mi plan anual", remake: "Rehacer el plan", making: "Calculando…", cancel: "Cancelar", edit: "Cambiar",
    from_garden: "Copiar de mi huerto",
    unknown: (n) => `${n} no está en la lista de cultivos.`, failed: "No se ha podido hacer el plan.",
    heading: (y) => `Plan anual ${y}`, summary: (p, c) => `${p} ${p === 1 ? "persona" : "personas"} · ${c} ${c === 1 ? "cultivo" : "cultivos"}`,
    no_beds: (m) => `Aún no has dibujado bancales. Este plan necesita unos ${m} m². Dibuja tus bancales en el plano y rehaz el plan para dar sitio a cada cultivo.`,
    scaled: (pct, need, have) => `No cabe todo: en el momento de más ocupación hacen falta unos ${need} m² y tus bancales suman ${have} m². El plan lleva alrededor del ${pct} % de las cantidades.`,
    unplaced: (n) => `Sin sitio para ${n}. Elige menos cultivos o añade un bancal.`,
    present: (n) => `Ya en tu huerto, así que no se planea otra vez: ${n}.`,
    too_late: (n) => `Demasiado tarde para empezar este año: ${n}.`,
    tasks: "Qué hacer y cuándo", beds: "Qué crece y dónde", shopping: "Lista de la compra",
    action: { sow_indoors: "sembrar en semillero", sow_outdoors: "sembrar fuera", plant_out: "trasplantar", set_out: "plantar" },
    plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`, row: (m) => `línea de ${m} m`,
    seedlings: "comprar plantones", done: "Hecho", is_done: "Hecho", harvest: "Cosecha", no_bed: "Aún sin bancal",
    move: "Otro bancal", friends: (n) => `buenas vecinas: ${n}`, enemies: (n) => `mala vecina en este bancal: ${n}`,
    rotation: (n) => `aquí hubo antes la misma familia: ${n}`, stays: "se queda",
    first_harvest: (n) => (n === 1 ? "primera cosecha el año que viene" : `primera cosecha dentro de ${n} años`),
    legend: { raise: "semillero", grow: "en el bancal", pick: "cosecha" },
    show_all: "Ver todo el año", show_less: "Ver menos", empty_bed: "Este bancal queda libre. Hay sitio para otro cultivo o abono verde.",
    in_stock: "ya tienes semilla", buy: "Comprar", all_there: "Ya lo tienes todo guardado o en la tierra.",
    kind: { seed: "semillas", bulb: "bulbos", tuber: "tubérculos", plant: "plantones" },
    for_n: (n) => `para ${n} ${n === 1 ? "planta" : "plantas"}`,
    suggest: "Va bien con tu huerto", suggest_hint: "Sugerencias según lo que cultivas o tienes en tu plan.",
    why: { friends: (r) => `buena vecina de ${r.names.join(", ")}`, repeat: () => "querías repetirlo", rotation: () => "una familia nueva, buena para la rotación", soil: (r) => `se da bien en suelo ${{ sand: "arenoso", loam: "franco", clay: "arcilloso", peat: "turboso" }[r.soil]}`, soon: (r, t) => `${t.action[r.action]} en ${t.months[r.month - 1]}` },
    add_plan: "Planear", add_garden: "Añadir", added: "Añadido",
    pending: (n) => (n === 1 ? "1 añadido a tu selección. Rehaz el plan para darle sitio." : `${n} añadidos a tu selección. Rehaz el plan para darles sitio.`),
    months: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
    letters: ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
  },
  gl: {
    title: "Que queres comer?",
    intro: "Escolle os teus cultivos e para cantas persoas. Harvestino calcula cantas plantas precisas, cando empezar e en que bancal caben.",
    persons: "Persoas", year: "Ano", pick: "Busca un cultivo, p. ex. Allo porro", popular: "Os máis escollidos", chosen: (n) => `A túa selección (${n})`,
    amount: { little: "pouco", normal: "normal", lots: "moito" }, amount_hint: "Toca pouco, normal ou moito para cambiar a cantidade.",
    make: "Facer o meu plan anual", remake: "Refacer o plan", making: "Calculando…", cancel: "Cancelar", edit: "Cambiar",
    from_garden: "Copiar da miña horta",
    unknown: (n) => `${n} non está na lista de cultivos.`, failed: "Non se puido facer o plan.",
    heading: (y) => `Plan anual ${y}`, summary: (p, c) => `${p} ${p === 1 ? "persoa" : "persoas"} · ${c} ${c === 1 ? "cultivo" : "cultivos"}`,
    no_beds: (m) => `Aínda non debuxaches bancais. Este plan precisa uns ${m} m². Debuxa os teus bancais no plano e refai o plan para dar sitio a cada cultivo.`,
    scaled: (pct, need, have) => `Non cabe todo: no momento de máis ocupación fan falta uns ${need} m² e os teus bancais suman ${have} m². O plan leva arredor do ${pct} % das cantidades.`,
    unplaced: (n) => `Sen sitio para ${n}. Escolle menos cultivos ou engade un bancal.`,
    present: (n) => `Xa na túa horta, así que non se planea outra vez: ${n}.`,
    too_late: (n) => `Demasiado tarde para empezar este ano: ${n}.`,
    tasks: "Que facer e cando", beds: "Que medra e onde", shopping: "Lista da compra",
    action: { sow_indoors: "sementar en sementeiro", sow_outdoors: "sementar fóra", plant_out: "transplantar", set_out: "plantar" },
    plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`, row: (m) => `liña de ${m} m`,
    seedlings: "mercar plantóns", done: "Feito", is_done: "Feito", harvest: "Colleita", no_bed: "Aínda sen bancal",
    move: "Outro bancal", friends: (n) => `boas veciñas: ${n}`, enemies: (n) => `mala veciña neste bancal: ${n}`,
    rotation: (n) => `aquí houbo antes a mesma familia: ${n}`, stays: "queda",
    first_harvest: (n) => (n === 1 ? "primeira colleita o ano que vén" : `primeira colleita dentro de ${n} anos`),
    legend: { raise: "sementeiro", grow: "no bancal", pick: "colleita" },
    show_all: "Ver todo o ano", show_less: "Ver menos", empty_bed: "Este bancal queda libre. Hai sitio para outro cultivo ou abono verde.",
    in_stock: "xa tes semente", buy: "Mercar", all_there: "Xa o tes todo gardado ou na terra.",
    kind: { seed: "sementes", bulb: "bulbos", tuber: "tubérculos", plant: "plantóns" },
    for_n: (n) => `para ${n} ${n === 1 ? "planta" : "plantas"}`,
    suggest: "Vai ben coa túa horta", suggest_hint: "Suxestións segundo o que cultivas ou tes no teu plan.",
    why: { friends: (r) => `boa veciña de ${r.names.join(", ")}`, repeat: () => "querías repetilo", rotation: () => "unha familia nova, boa para a rotación", soil: (r) => `dáse ben en solo ${{ sand: "areoso", loam: "franco", clay: "arxiloso", peat: "turboso" }[r.soil]}`, soon: (r, t) => `${t.action[r.action]} en ${t.months[r.month - 1]}` },
    add_plan: "Planear", add_garden: "Engadir", added: "Engadido",
    pending: (n) => (n === 1 ? "1 engadido á túa selección. Refai o plan para darlle sitio." : `${n} engadidos á túa selección. Refai o plan para darlles sitio.`),
    months: ["xaneiro", "febreiro", "marzo", "abril", "maio", "xuño", "xullo", "agosto", "setembro", "outubro", "novembro", "decembro"],
    letters: ["X", "F", "M", "A", "M", "X", "X", "A", "S", "O", "N", "D"],
  },
};

const POPULAR = [
  "tomato", "lettuce", "potato", "carrot", "onion", "courgette", "green_bean", "leek", "cucumber", "radish",
  "beetroot", "spinach", "strawberry", "pea", "kale", "bell_pepper", "basil", "parsley",
];
const AMOUNTS = ["little", "normal", "lots"];
const COLORS = { sow_indoors: "#e07a3f", sow_outdoors: "#e8a317", plant_out: "#3f9a4a", set_out: "#8a5a3c" };
const ICONS = { sow_indoors: "mdi:home-variant", sow_outdoors: "mdi:seed", plant_out: "mdi:shovel", set_out: "mdi:tray-arrow-down", harvest: "mdi:basket" };

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinYearPlan extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._wishes = null; // Map crop id -> amount, while choosing
    this._persons = null;
    this._year = null;
    this._editing = false;
    this._made = false; // a plan was just made
    this._message = "";
    this._busy = false;
    this._all = false;
    this._added = new Set();
  }

  // data: { hass, mode, lang, dark, plan state, crops, beds, plants, icon(id) }
  set data(data) {
    this._d = data;
    this.toggleAttribute("dark", Boolean(data.dark));
    this.toggleAttribute("compact", data.mode === "suggest");
    this._render();
  }

  get _t() {
    return T[this._d.lang] || T.en;
  }

  get _attrs() {
    return this._d.state?.attributes || {};
  }

  _num(value) {
    return Number(value).toLocaleString(localeFor(this._d.lang), { maximumFractionDigits: 1 });
  }

  _crop(id) {
    return this._d.crops.find((c) => c.id === id);
  }

  _startEditing() {
    const plan = this._attrs.plan;
    this._wishes = new Map((plan?.wishes || []).map((w) => [w.crop_id, w.amount]));
    this._persons = plan?.persons || 2;
    this._year = plan?.year || this._attrs.default_year;
    this._editing = true;
  }

  _call(service, data) {
    return this._d.hass.callService("moestuin", service, data, undefined, true);
  }

  _render() {
    if (!this._d) return;
    const plan = this._attrs.plan;
    // Home Assistant can answer before the new plan is here: keep the choices on screen until it is.
    if (plan && this._made) this._editing = this._made = false;
    let html = "";
    if (this._d.mode === "suggest") {
      html = this._suggestions();
    } else {
      if (!plan && !this._editing) this._startEditing();
      html = this._editing ? this._form() : this._summary(plan) + this._tasks(plan) + this._beds(plan) + this._shopping(plan);
      html += this._suggestions();
    }
    const search = this.shadowRoot.querySelector("#search");
    const typed = search?.value || "";
    const focused = search && this.shadowRoot.activeElement === search;
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>${html}`;
    const field = this.shadowRoot.querySelector("#search");
    if (field) {
      field.value = typed;
      if (focused) field.focus();
    }
    this._wire();
  }

  // ---------- choosing ----------

  _form() {
    const t = this._t;
    const plannable = new Set(this._attrs.plannable || []);
    const names = this._d.crops.filter((c) => plannable.has(c.id));
    const start = this._attrs.season_start || 1;
    const now = new Date().getFullYear() - (new Date().getMonth() + 1 < start ? 1 : 0);
    const years = [...new Set([now, now + 1, this._year])].sort();
    const chosen = [...this._wishes].map(([id, amount]) => {
      const crop = this._crop(id);
      return crop ? `<div class="wish">${this._d.icon(crop)}<b>${esc(crop.name)}</b>
        <span class="seg">${AMOUNTS.map((a) => `<button data-amount="${esc(id)}|${a}" class="${a === amount ? "on" : ""}" aria-pressed="${a === amount}">${esc(t.amount[a])}</button>`).join("")}</span>
        <button class="x" data-drop="${esc(id)}" aria-label="×"><ha-icon icon="mdi:close"></ha-icon></button></div>` : "";
    }).join("");
    const popular = POPULAR.filter((id) => plannable.has(id) && !this._wishes.has(id)).map((id) => this._crop(id)).filter(Boolean);
    const own = (this._d.plants || []).some((p) => !p.harvested && plannable.has(p.crop_id) && !this._wishes.has(p.crop_id));
    return `<section class="box">
      <h3>🍽️ ${esc(t.title)}</h3>
      <p class="muted">${esc(t.intro)}</p>
      <div class="settings">
        <div class="setting"><span>${esc(t.persons)}</span><span class="stepper"><button data-persons="-1" aria-label="−">−</button><b>${this._persons}</b><button data-persons="1" aria-label="+">+</button></span></div>
        <div class="setting"><span>${esc(t.year)}</span><span class="seg">${years.map((y) => `<button data-year="${y}" class="${y === this._year ? "on" : ""}">${this._yearName(y, start)}</button>`).join("")}</span></div>
      </div>
      <div class="search"><ha-icon icon="mdi:magnify"></ha-icon><input id="search" list="plan-crops" placeholder="${esc(t.pick)}">
        <datalist id="plan-crops">${names.map((c) => `<option value="${esc(c.name)}"></option>`).join("")}</datalist></div>
      ${popular.length ? `<div class="sub">${esc(t.popular)}</div><div class="chips">${popular.map((c) => `<button class="chip" data-pick="${esc(c.id)}">${this._d.icon(c)}${esc(c.name)}</button>`).join("")}</div>` : ""}
      ${own ? `<button class="link" id="own">🪴 ${esc(t.from_garden)}</button>` : ""}
      ${chosen ? `<div class="sub">${esc(t.chosen(this._wishes.size))}</div><div class="muted small">${esc(t.amount_hint)}</div><div class="wishes">${chosen}</div>` : ""}
      ${this._message ? `<div class="note warn">${esc(this._message)}</div>` : ""}
      <div class="buttons"><button class="primary" id="make" ${this._busy || !this._wishes.size ? "disabled" : ""}>${esc(this._busy ? t.making : this._attrs.plan ? t.remake : t.make)}</button>
        ${this._attrs.plan ? `<button class="pill" id="cancel">${esc(t.cancel)}</button>` : ""}</div>
    </section>`;
  }

  // ---------- the plan ----------

  _summary(plan) {
    const t = this._t;
    const notes = this._message ? [["warn", this._message]] : [];
    if (!plan.beds_m2) notes.push(["warn", t.no_beds(this._num(plan.needed_m2))]);
    else if (plan.scale < 1) notes.push(["warn", t.scaled(Math.round(plan.scale * 100), this._num(plan.needed_m2), this._num(plan.beds_m2))]);
    if (plan.unplaced.length) notes.push(["warn", t.unplaced(plan.unplaced.join(", "))]);
    if (plan.too_late.length) notes.push(["info", t.too_late(plan.too_late.join(", "))]);
    if (plan.present.length) notes.push(["info", t.present(plan.present.join(", "))]);
    return `<section class="box head">
      <div class="head-row"><div><h3>📅 ${esc(t.heading(this._yearName(plan.year, plan.start_month)))}</h3>
        <div class="muted">${esc(t.summary(plan.persons, new Set(plan.blocks.map((b) => b.crop_id)).size))}</div></div>
        <button class="pill" id="edit"><ha-icon icon="mdi:pencil"></ha-icon>${esc(t.edit)}</button></div>
      ${notes.map(([cls, text]) => `<div class="note ${cls}">${esc(text)}</div>`).join("")}
    </section>`;
  }

  _amount(item) {
    const t = this._t;
    return item.row_m ? `${t.plants(item.count)} (${t.row(this._num(item.row_m))})` : t.plants(item.count);
  }

  // Where winter is the growing season, a garden year runs from August up to and including July.
  _yearName(year, start) {
    return (start || 1) > 1 ? `${year}/${year + 1}` : `${year}`;
  }

  // The months of a plan are counted from its first month: turn a list of January to December around.
  _inOrder(plan, list) {
    const first = (plan.start_month || 1) - 1;
    return [...list.slice(first), ...list.slice(0, first)];
  }

  // Counts the months from now to a month of the plan, negative when it has passed.
  _away(plan, month) {
    const now = new Date();
    return (plan.year - now.getFullYear()) * 12 + (plan.start_month || 1) + month - 2 - now.getMonth();
  }

  _tasks(plan) {
    const t = this._t;
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const tasks = plan.tasks.filter((x) => x.month === m);
      const picks = [...new Map(plan.blocks.filter((b) => b.harvest_from <= m && Math.min(b.end_month, 12) >= m).map((b) => [b.crop_id, b])).values()];
      if (tasks.length || picks.length) months.push({ m, tasks, picks });
    }
    // Past months stay visible only while something in them still has to be done.
    const open = months.filter(({ m, tasks }) => this._away(plan, m) >= 0 || tasks.some((x) => !x.done));
    const shown = this._all ? months : open.slice(0, 3);
    return `<section class="box"><h3>🗓️ ${esc(t.tasks)}</h3>
      ${shown.map(({ m, tasks, picks }) => `<div class="month ${this._away(plan, m) === 0 ? "now" : ""}"><div class="m-name">${esc(this._inOrder(plan, t.months)[m - 1])}</div>
        ${tasks.map((x) => `<div class="task ${x.done ? "done" : ""}">
          <span class="a-dot" style="--c:${COLORS[x.action]}"><ha-icon icon="${ICONS[x.action]}"></ha-icon></span>
          <div class="grow"><b>${esc(x.name)}</b> ${esc(t.action[x.action])}
            <div class="muted small">${esc(this._amount(x))}${x.seedlings ? ` · ${esc(t.seedlings)}` : ""}${x.bed && x.action !== "sow_indoors" ? ` · ${esc(x.bed)}` : ""}</div></div>
          ${x.done ? `<span class="ok">✓ ${esc(t.is_done)}</span>` : this._away(plan, m) <= 1 ? `<button class="pill" data-done="${esc(x.block_id)}|${x.action}">${esc(t.done)}</button>` : ""}
        </div>`).join("")}
        ${picks.length ? `<div class="picks"><ha-icon icon="${ICONS.harvest}"></ha-icon><span><b>${esc(t.harvest)}:</b> ${esc(picks.map((b) => b.name).join(", "))}</span></div>` : ""}
      </div>`).join("")}
      ${months.length > shown.length || this._all ? `<button class="link" id="all">${esc(this._all ? t.show_less : t.show_all)}</button>` : ""}
    </section>`;
  }

  _beds(plan) {
    const t = this._t;
    const groups = (this._d.beds || []).map((bed) => ({ bed, blocks: plan.blocks.filter((b) => b.bed_id === bed.id) }));
    const loose = plan.blocks.filter((b) => !b.bed_id);
    if (loose.length) groups.push({ bed: null, blocks: loose });
    // Sowings of the same crop in one bed share a row.
    const perCrop = (blocks) => {
      const crops = new Map();
      for (const b of [...blocks].sort((x, y) => x.ground_month - y.ground_month)) crops.set(b.crop_id, [...(crops.get(b.crop_id) || []), b]);
      return [...crops.values()];
    };
    const names = (list, key) => [...new Set(list.flatMap((b) => b[key]))].join(", ");
    const row = (list) => {
      const first = list[0];
      const phase = (b, m) => {
        if (m >= b.ground_month && m <= b.end_month) return m >= b.harvest_from ? 3 : 2;
        return b.sow_month && m >= b.sow_month && m < b.ground_month ? 1 : 0;
      };
      const cells = t.letters.map((_, i) => ["", "raise", "grow", "pick"][Math.max(...list.map((b) => phase(b, i + 1)))]);
      const away = Math.floor((first.harvest_from - 1) / 12);
      const same = list.every((b) => b.count === first.count);
      const amount = same ? `${list.length > 1 ? `${list.length} × ` : ""}${this._amount(first)}` : list.map((b) => this._amount(b)).join(" + ");
      const extra = [first.perennial ? t.stays : "", away > 0 ? t.first_harvest(away) : ""].filter(Boolean).join(", ");
      const beds = (this._d.beds || []).filter((x) => x.id !== first.bed_id);
      const [rotation, enemies, friends] = [names(list, "rotation"), names(list, "enemies"), names(list, "friends")];
      return `<div class="g-row"><div class="g-name">${this._d.icon({ crop_id: first.crop_id, name: first.name })}<div class="grow"><b>${esc(first.name)}</b>
          <div class="muted small">${esc(amount)}${extra ? ` · ${esc(extra)}` : ""}</div></div>
          ${beds.length ? `<select data-move="${esc(list.map((b) => b.id).join("|"))}" aria-label="${esc(`${t.move}: ${first.name}`)}"><option value="">${esc(t.move)}</option>${beds.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}</select>` : ""}</div>
        <div class="g-bar">${cells.map((c) => `<i class="${c}"></i>`).join("")}</div>
        ${rotation ? `<div class="bad small">🔄 ${esc(t.rotation(rotation))}</div>` : ""}
        ${enemies ? `<div class="bad small">⚠️ ${esc(t.enemies(enemies))}</div>` : ""}
        ${friends ? `<div class="good small">💚 ${esc(t.friends(friends))}</div>` : ""}</div>`;
    };
    return `<section class="box"><h3>🧑‍🌾 ${esc(t.beds)}</h3>
      <div class="legend">${["raise", "grow", "pick"].map((k) => `<span><i class="${k}"></i>${esc(t.legend[k])}</span>`).join("")}</div>
      ${groups.map(({ bed, blocks }) => `<div class="bed"><div class="bed-title"><b>${esc(bed ? bed.name : t.no_bed)}</b>${bed ? `<span class="muted small">${this._num(bed.width / 100)} × ${this._num(bed.length / 100)} m</span>` : ""}</div>
        ${blocks.length ? `<div class="g-bar letters">${this._inOrder(plan, t.letters).map((l) => `<span>${l}</span>`).join("")}</div>${perCrop(blocks).map(row).join("")}` : `<div class="muted small">${esc(t.empty_bed)}</div>`}
      </div>`).join("")}
    </section>`;
  }

  _shopping(plan) {
    const t = this._t;
    return `<section class="box"><h3>🛒 ${esc(t.shopping)}</h3>
      ${plan.shopping.length ? plan.shopping.map((s) => `<div class="task ${s.in_stock ? "done" : ""}">${this._d.icon({ crop_id: s.crop_id, name: s.name })}
        <div class="grow"><b>${esc(s.name)}</b><div class="muted small">${esc(t.kind[s.kind] || t.kind.seed)} ${esc(t.for_n(s.count))}</div></div>
        ${s.in_stock ? `<span class="ok">✓ ${esc(t.in_stock)}</span>` : s.shop_url ? `<a class="pill" href="${esc(s.shop_url)}" target="_blank" rel="noopener sponsored">${esc(t.buy)}</a>` : ""}</div>`).join("") : `<div class="muted">${esc(t.all_there)}</div>`}
    </section>`;
  }

  // ---------- suggestions ----------

  _suggestions() {
    const t = this._t;
    const inPlan = this._d.mode !== "suggest";
    const list = (this._attrs.suggestions || []).filter((s) => !(this._editing && this._wishes?.has(s.crop_id))).slice(0, inPlan ? 8 : 4);
    if (!list.length) return "";
    return `<section class="box suggest"><h3>💡 ${esc(t.suggest)}</h3><div class="muted small">${esc(t.suggest_hint)}</div>
      <div class="ideas">${list.map((s) => `<div class="idea">${this._d.icon({ crop_id: s.crop_id, name: s.name })}
        <div class="grow"><b>${esc(s.name)}</b><div class="muted small">${esc(s.reasons.map((r) => t.why[r.key]?.(r, t)).filter(Boolean).join(" · "))}</div></div>
        <button class="pill" data-idea="${esc(s.crop_id)}" ${this._added.has(s.crop_id) ? "disabled" : ""}>${this._added.has(s.crop_id) ? esc(t.added) : `＋ ${esc(inPlan ? t.add_plan : t.add_garden)}`}</button></div>`).join("")}</div>
    </section>`;
  }

  // ---------- actions ----------

  _wire() {
    const root = this.shadowRoot;
    const on = (selector, event, handler) => root.querySelectorAll(selector).forEach((el) => el.addEventListener(event, () => handler(el)));
    const pick = (id) => {
      if (!this._wishes.has(id)) this._wishes.set(id, "normal");
      this._message = "";
      this._render();
    };
    on("#edit", "click", () => {
      this._startEditing();
      this._message = "";
      this._render();
    });
    on("#cancel", "click", () => {
      this._editing = false;
      this._message = "";
      this._render();
    });
    on("#all", "click", () => ((this._all = !this._all), this._render()));
    on("#make", "click", () => this._make());
    on("#own", "click", () => {
      const plannable = new Set(this._attrs.plannable || []);
      for (const p of this._d.plants) if (!p.harvested && plannable.has(p.crop_id) && !this._wishes.has(p.crop_id)) this._wishes.set(p.crop_id, "normal");
      this._render();
    });
    on("[data-persons]", "click", (el) => {
      this._persons = Math.max(1, Math.min(20, this._persons + Number(el.dataset.persons)));
      this._render();
    });
    on("[data-year]", "click", (el) => ((this._year = Number(el.dataset.year)), this._render()));
    on("[data-pick]", "click", (el) => pick(el.dataset.pick));
    on("[data-drop]", "click", (el) => (this._wishes.delete(el.dataset.drop), this._render()));
    on("[data-amount]", "click", (el) => {
      const [id, amount] = el.dataset.amount.split("|");
      this._wishes.set(id, amount);
      this._render();
    });
    on("[data-done]", "click", async (el) => {
      el.disabled = true;
      const [block_id, action] = el.dataset.done.split("|");
      await this._try(() => this._call("complete_plan_task", { block_id, action }));
    });
    on("[data-move]", "change", (el) => el.value && this._try(async () => {
      for (const block_id of el.dataset.move.split("|")) await this._call("move_plan_block", { block_id, bed: el.value });
    }));
    on("[data-idea]", "click", async (el) => {
      const id = el.dataset.idea;
      if (this._d.mode === "suggest") {
        el.disabled = true;
        await this._try(async () => {
          const { addWithStart } = await import(new URL(`./moestuin-start.js${new URL(import.meta.url).search}`, import.meta.url).href);
          if (await addWithStart({ hass: this._d.hass, dark: this._d.dark, language: this._d.lang, crop: id })) this._added.add(id);
        });
        this._render();
        return;
      }
      if (!this._editing) this._startEditing();
      this._wishes.set(id, "normal");
      this._message = this._t.pending(this._crop(id)?.name || id);
      this._render();
      this.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    // Choosing from the list picks right away; typing needs Enter.
    const search = root.querySelector("#search");
    const find = (strict) => {
      const wanted = search.value.trim().toLowerCase();
      if (!wanted) return;
      const plannable = new Set(this._attrs.plannable || []);
      const options = this._d.crops.filter((c) => plannable.has(c.id));
      const crop = options.find((c) => c.name.toLowerCase() === wanted) || (strict ? null : options.find((c) => c.name.toLowerCase().startsWith(wanted)));
      if (crop) {
        search.value = "";
        pick(crop.id);
      } else if (!strict) {
        this._message = this._t.unknown(search.value.trim());
        this._render();
      }
    };
    search?.addEventListener("input", (ev) => (ev.inputType === "insertReplacementText" || !ev.inputType) && find(true));
    search?.addEventListener("keydown", (ev) => ev.key === "Enter" && find(false));
  }

  async _try(action) {
    try {
      await action();
      return true;
    } catch (err) {
      console.error("Harvestino year plan", err);
      this._message = await errorText(this._d.hass, err, this._d.lang, this._t.failed);
      this._render();
      return false;
    }
  }

  async _make() {
    if (this._busy) return;
    this._busy = true;
    this._message = "";
    this._render();
    const crops = [...this._wishes].map(([crop, amount]) => ({ crop, amount }));
    const ok = await this._try(() => this._call("make_year_plan", { crops, persons: this._persons, year: this._year }));
    this._busy = false;
    this._made = ok;
    this._render();
  }
}

const STYLES = `
  :host { container-type: inline-size; display: flex; flex-direction: column; gap: 14px; color: var(--mt-text); }
  :host([compact]) { margin-top: 14px; }
  h3 { margin: 0 0 4px; font-size: 1.08rem; font-weight: 800; }
  p { margin: 0 0 10px; line-height: 1.4; }
  .muted { color: var(--mt-muted); } .small { font-size: 0.82rem; }
  .grow { flex: 1; min-width: 0; }
  .box { background: var(--mt-surface); border-radius: 18px; padding: 14px 16px; box-shadow: var(--mt-shadow); }
  .sub { font-weight: 800; margin: 14px 0 6px; }
  img.ci { width: 26px; height: 26px; flex: none; }
  button, select, input { font: inherit; color: inherit; }
  button { cursor: pointer; } button:disabled { opacity: 0.55; cursor: default; }
  button:focus-visible, select:focus-visible, a:focus-visible { outline: 2px solid var(--mt-green); outline-offset: 2px; }
  .primary { border: none; border-radius: 12px; padding: 11px 18px; font-weight: 800; background: var(--mt-green); color: #fff; }
  :host([dark]) .primary, :host([dark]) .seg button.on { color: #15200f; }
  .pill { display: inline-flex; align-items: center; gap: 5px; border: none; border-radius: 999px; padding: 6px 13px; font-size: 0.86rem; font-weight: 700;
    background: var(--mt-leaf-soft); color: var(--mt-green-dark); text-decoration: none; white-space: nowrap; }
  :host([dark]) .pill { color: #cfe8c2; }
  .pill ha-icon { --mdc-icon-size: 16px; }
  .link { border: none; background: none; padding: 8px 0 0; font-weight: 700; color: var(--mt-green); }
  .settings { display: flex; flex-wrap: wrap; gap: 10px 24px; margin-bottom: 12px; }
  .setting { display: flex; align-items: center; gap: 10px; font-weight: 700; }
  .stepper { display: inline-flex; align-items: center; gap: 12px; }
  .stepper button { width: 34px; height: 34px; border: none; border-radius: 50%; background: var(--mt-leaf-soft); font-size: 1.2rem; font-weight: 800; }
  .seg { display: inline-flex; background: var(--mt-bg); border-radius: 999px; padding: 3px; }
  .seg button { border: none; background: none; border-radius: 999px; padding: 5px 11px; font-size: 0.84rem; font-weight: 700; color: var(--mt-muted); white-space: nowrap; }
  .seg button.on { background: var(--mt-green); color: #fff; }
  .search { display: flex; align-items: center; gap: 8px; background: var(--mt-bg); border-radius: 14px; padding: 4px 12px; color: var(--mt-muted); }
  .search input { flex: 1; min-width: 0; border: none; background: none; outline: none; padding: 9px 0; color: var(--mt-text); }
  .search:focus-within { box-shadow: inset 0 0 0 2px var(--mt-green); }
  .chips { display: flex; flex-wrap: wrap; gap: 7px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; border: none; border-radius: 999px; padding: 6px 13px 6px 8px; background: var(--mt-bg); font-size: 0.9rem; font-weight: 600; }
  .chip img.ci { width: 22px; height: 22px; }
  .chip:hover { background: var(--mt-leaf-soft); }
  .wishes { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 4px 20px; margin-top: 6px; }
  .wish { display: flex; align-items: center; gap: 8px; padding: 4px 0; min-width: 0; }
  .wish b { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .x { border: none; background: none; color: var(--mt-muted); padding: 6px; }
  .buttons { display: flex; gap: 10px; align-items: center; margin-top: 16px; }
  .note { border-radius: 12px; padding: 10px 12px; margin-top: 10px; font-size: 0.92rem; line-height: 1.4; }
  .note.warn { background: #fdeccd; color: #6e470a; } .note.info { background: var(--mt-leaf-soft); }
  :host([dark]) .note.warn { background: #45391f; color: #f4cd85; }
  .head-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .month { padding: 10px 0 6px; }
  .month + .month { border-top: 1px solid rgba(120, 130, 100, 0.2); }
  .m-name { font-weight: 800; text-transform: capitalize; margin-bottom: 4px; }
  .month.now .m-name { color: var(--mt-green); }
  .task { display: flex; align-items: center; gap: 10px; padding: 6px 0; }
  .task.done > :not(.ok) { opacity: 0.55; }
  .a-dot { width: 32px; height: 32px; flex: none; border-radius: 50%; background: var(--c); color: #fff; display: inline-flex; align-items: center; justify-content: center; --mdc-icon-size: 17px; }
  .ok { color: var(--mt-green); font-weight: 700; font-size: 0.86rem; white-space: nowrap; }
  .picks { display: flex; gap: 10px; padding: 6px 0; font-size: 0.92rem; } .picks ha-icon { color: #b8456f; width: 32px; text-align: center; --mdc-icon-size: 20px; flex: none; }
  .legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.82rem; margin: 6px 0 2px; }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .legend i { width: 18px; height: 10px; border-radius: 4px; }
  i.raise { background: #e07a3f; } i.grow { background: #6cb06a; } i.pick { background: #b8456f; }
  .bed { padding: 12px 0 4px; } .bed + .bed { border-top: 1px solid rgba(120, 130, 100, 0.2); }
  .bed-title { display: flex; align-items: baseline; gap: 10px; margin-bottom: 4px; font-size: 1.02rem; }
  .g-bar { display: grid; grid-template-columns: repeat(12, 1fr); gap: 2px; }
  .g-bar i { height: 10px; border-radius: 3px; } .g-bar i:not([class]), .g-bar i[class=""] { background: rgba(120, 130, 100, 0.13); }
  .letters span { text-align: center; font-size: 0.7rem; font-weight: 700; color: var(--mt-muted); }
  .g-row { padding: 6px 0 8px; } .g-name { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; }
  .g-row > .small { margin-top: 4px; }
  select { border: none; border-radius: 999px; background: var(--mt-bg); color: var(--mt-muted); padding: 5px 8px; font-size: 0.8rem; max-width: 110px; }
  .bad { color: #a8412c; } .good { color: var(--mt-green-dark); }
  :host([dark]) .picks ha-icon { color: #e58bae; }
  :host([dark]) .bad { color: #f0a08f; } :host([dark]) .good { color: var(--mt-green); }
  .ideas { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 4px 20px; margin-top: 8px; }
  .idea { display: flex; align-items: center; gap: 10px; padding: 6px 0; }
  .idea img.ci { width: 32px; height: 32px; }
  @container (max-width: 420px) {
    .box { padding: 12px; } .wishes, .ideas { grid-template-columns: 1fr; }
    .wish { flex-wrap: wrap; } .wish .x { order: 1; } .wish .seg { order: 2; flex-basis: 100%; } .wish .seg button { flex: 1; }
  }
`;

if (!customElements.get("moestuin-year-plan")) {
  customElements.define("moestuin-year-plan", MoestuinYearPlan);
}
