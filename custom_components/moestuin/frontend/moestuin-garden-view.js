/* The living drawing of the garden: every plant on its own spot, through the seasons.
 *
 * <moestuin-garden-view> draws beds and plants on a canvas, from above or at an angle, in the
 * watercolour style of the app. It stores nothing itself. Set `looks` and `data`, and listen to:
 *   garden-bed    {id | null}                        a bed was opened or closed
 *   garden-move   {id, x, y}                         a bed was dragged
 *   garden-area   {bed, plants: [{plant, area, spots, count}]}  plants got another spot in their bed. spots: null for
 *                                                    rows, or [[x, y], ...] when every plant was put down on its own;
 *                                                    only then there is a count
 *   garden-shape  {id, bed, plants: [{plant, area, spots}]} a bed got another shape: bed has x, y, width, length,
 *                                                    outline and cutouts (moestuin-garden-shape.js), and plants
 *                                                    those that keep their place in the garden while the box moved
 *   garden-surface {surface, areas}                  what lies between the beds changed: one of SURFACES for all of it,
 *                                                    and areas [{surface, points: [[x, y], ...] in cm, width}] that were
 *                                                    drawn on top. With a width it is a path along the points
 *   garden-time   {date}                             the slider moved
 *   garden-screen {full}                             full screen was asked for, or closed again
 * Home Assistant and the website use this same file.
 */
import {
  EDGE, MOST_CORNERS, MOST_CUTOUTS, PRESETS, bedsTouch, canCut, canShape, corners, cutoutsOf, fitted, holeCorners, isShaped, soilShare, soilTest, surface, tangled,
  thin, tidied, turned,
} from "./moestuin-garden-shape.js";

import { inWords, localeFor } from "./moestuin-garden-words.js";

const INK = "#5b4632";
const BOX = 16; // height of a raised edge in cm
const RAISED = 45; // the same for a raised bed
const HOLD = 350; // how long a finger rests on a bed before it comes along, in ms
const BESIDE = 60; // how far from the finger a bed may land when it does not fit, in cm
const LEAST = 900; // cm² of soil that a bed keeps
const MOST_UNDO = 10; // steps back that are kept

// Polish counts in three ways: 1 roślina, 2 rośliny, 5 roślin.
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

// What lies between the beds. Grass is what every garden started with.
const SURFACES = ["grass", "soil", "wood_chips", "straw", "gravel", "tiles", "bricks"];
const TINTS = { grass: "#a9cc78", soil: "#c4a27c", wood_chips: "#c99f6c", straw: "#e6d08c", gravel: "#cfcabd", tiles: "#d6d3c8", bricks: "#c3846a" };
const JOINTS = { tiles: "#b5b2a8", bricks: "#a98d7b" };
const MOST_AREAS = 40;

const TEXT = {
  nl: {
    ground: "Ondergrond tussen de bakken", surfaces: { grass: "Gras", soil: "Aarde", wood_chips: "Houtsnippers", straw: "Stro", gravel: "Grind", tiles: "Tegels", bricks: "Klinkers" },
    lay: "Ondergrond intekenen", layHint: "Kies een ondergrond en teken met je vinger of muis een pad, of in één keer rond een vlak. Tik op een stuk om het aan te passen.", layPicked: "Gekozen stuk", field: "Vlak", wide: "Breedte van het pad", layFull: "Meer stukken intekenen kan niet. Haal er eerst een weg.",
    top: "Van boven", angle: "Schuin", view: "Aanzicht", all: "Hele tuin", move: "Bakken verplaatsen", undo: "Ongedaan maken",
    play: "Speel het seizoen af", stop: "Stop", today: "Vandaag", moment: "Moment in het jaar", drawing: "Tekening van je moestuin",
    pick: "Tik op een bak om in te zoomen.", pickup: "Tik op een bak om in te zoomen, of sleep hem naar een andere plek. Met je vinger houd je de bak eerst even vast.", drag: "Sleep een bak naar een andere plek.", hint: "Sleep het vak om het te verplaatsen, of trek aan de gele punt om het groter of kleiner te maken.",
    empty: "Hier staat nog niets.", taken: "Daar staat al iets. Het vak is teruggezet.", noroom: "Daar is geen ruimte meer voor.", full: "Dit past niet meer in de bak.",
    shape: "Vorm aanpassen", form: "Vorm", box: "Rechthoek", round: "Rond", triangle: "Driehoek", corner: "Schuine hoek", l: "L-vorm", u: "U-vorm", free: "Zelf tekenen", turn: "Kwartslag draaien",
    holes: "Uitsparing toevoegen", path: "Pad", hole: "Vak", roundhole: "Rond vak", picked: "Gekozen uitsparing", gone: "Weghalen", less: "Hoek weghalen",
    corners: "Sleep een gele punt om de vorm te veranderen. Met een witte punt maak je er een hoek bij.", cuts: "Een uitsparing is een plek zonder aarde, zoals een pad of een boom. Sleep hem naar de goede plek.",
    pen: "Teken met je vinger of muis in één keer rond het bed.", stop_pen: "Niet tekenen", nopen: "Dat werd geen dichte vorm. Teken één lijn helemaal rond.", noshape: "Zo kan het bed niet. De vorm is teruggezet.", beside: "Dit vak ligt helemaal naast de aarde.",
    loose: "Los neerzetten", inrows: "In rijen zetten", more: "Plant erbij", fewer: "Plant weghalen", apart: (n) => `${n} ${n === 1 ? "plant" : "planten"}, los neergezet.`,
    looseHint: "Sleep elke plant naar de plek die je wilt. Ze mogen tussen andere planten staan.", close_by: "Daar staat al een plant of is geen aarde. De plant is teruggezet.",
    some: (n, m) => `${n} ${n === 1 ? "plant" : "planten"}. In dit vak is ruimte voor ${m}.`, toomany: (n, m) => `Je hebt ${n} planten ingevuld, in dit vak passen er ${m}.`,
    wider: "Breder", narrower: "Smaller", longer: "Langer", shorter: "Korter", done: "Klaar",
    plants: (n, r) => `${n} ${n === 1 ? "plant" : "planten"} in ${r} ${r === 1 ? "rij" : "rijen"}`, spacing: (a, b) => `${a} cm uit elkaar, rijen ${b} cm`,
    good: (l) => `Staat goed bij ${l}.`, bad: (l) => `Staat liever niet bij ${l}.`, and: "en",
    screen: "Volledig scherm", close: "Sluiten", friends: "Goede buren", enemies: "Liever niet naast",
    planned: (d) => `vanaf ${d}`, grows: "groeit", ripe: "oogsten", bloom: "bloeit", over: "voorbij",
    early: "begin", half: "half", late: "eind",
  },
  en: {
    ground: "Ground between the beds", surfaces: { grass: "Grass", soil: "Bare soil", wood_chips: "Wood chips", straw: "Straw", gravel: "Gravel", tiles: "Paving slabs", bricks: "Bricks" },
    lay: "Draw the ground", layHint: "Choose a surface and draw a path with your finger or mouse, or go around an area in one go. Tap a part to change it.", layPicked: "Chosen part", field: "Area", wide: "Width of the path", layFull: "You can't draw any more parts. Remove one first.",
    top: "From above", angle: "At an angle", view: "View", all: "Whole garden", move: "Move beds", undo: "Undo",
    play: "Play the season", stop: "Stop", today: "Today", moment: "Moment in the year", drawing: "Drawing of your garden",
    pick: "Tap a bed to zoom in.", pickup: "Tap a bed to zoom in, or drag it to another spot. With your finger, hold the bed for a moment first.", drag: "Drag a bed to another spot.", hint: "Drag the patch to move it, or pull the yellow dot to resize it.",
    empty: "Nothing here yet.", taken: "Something already grows there. The patch was put back.", noroom: "There is no room for that.", full: "This no longer fits in the bed.",
    shape: "Change shape", form: "Shape", box: "Rectangle", round: "Round", triangle: "Triangle", corner: "Slanted corner", l: "L-shape", u: "U-shape", free: "Draw it yourself", turn: "Quarter turn",
    holes: "Add a cut-out", path: "Path", hole: "Square", roundhole: "Circle", picked: "Chosen cut-out", gone: "Remove", less: "Remove corner",
    corners: "Drag a yellow dot to change the shape. A white dot adds a corner.", cuts: "A cut-out is a spot without soil, such as a path or a tree. Drag it to the right place.",
    pen: "Draw around the bed in one go, with your finger or mouse.", stop_pen: "Don't draw", nopen: "That did not become a closed shape. Draw one line all the way round.", noshape: "The bed can't be like that. The shape was put back.", beside: "This patch lies entirely beside the soil.",
    loose: "Place one by one", inrows: "Put in rows", more: "Add a plant", fewer: "Remove a plant", apart: (n) => `${n} ${n === 1 ? "plant" : "plants"}, placed one by one.`,
    looseHint: "Drag each plant to the spot you want. They may stand between other plants.", close_by: "There is a plant there already, or no soil. The plant was put back.",
    some: (n, m) => `${n} ${n === 1 ? "plant" : "plants"}. This patch has room for ${m}.`, toomany: (n, m) => `You filled in ${n} plants, this patch has room for ${m}.`,
    wider: "Wider", narrower: "Narrower", longer: "Longer", shorter: "Shorter", done: "Done",
    plants: (n, r) => `${n} ${n === 1 ? "plant" : "plants"} in ${r} ${r === 1 ? "row" : "rows"}`, spacing: (a, b) => `${a} cm apart, rows ${b} cm`,
    good: (l) => `Grows well next to ${l}.`, bad: (l) => `Better not next to ${l}.`, and: "and",
    screen: "Full screen", close: "Close", friends: "Good neighbours", enemies: "Keep away from",
    planned: (d) => `from ${d}`, grows: "growing", ripe: "harvest", bloom: "in bloom", over: "finished",
    early: "early", half: "mid", late: "late",
  },
  fr: {
    ground: "Sol entre les planches", surfaces: { grass: "Herbe", soil: "Terre nue", wood_chips: "Copeaux de bois", straw: "Paille", gravel: "Gravier", tiles: "Dalles", bricks: "Pavés" },
    lay: "Dessiner le sol", layHint: "Choisissez un sol, puis dessinez une allée au doigt ou à la souris, ou faites le tour d'une zone d'un seul trait. Touchez une partie pour la modifier.", layPicked: "Partie choisie", field: "Zone", wide: "Largeur de l'allée", layFull: "Vous ne pouvez plus rien ajouter. Enlevez d'abord une partie.",
    top: "Vue de dessus", angle: "De biais", view: "Vue", all: "Tout le potager", move: "Déplacer les planches", undo: "Annuler",
    play: "Voir la saison défiler", stop: "Arrêter", today: "Aujourd'hui", moment: "Moment de l'année", drawing: "Dessin de votre potager",
    pick: "Touchez une planche pour zoomer.", pickup: "Touchez une planche pour zoomer, ou faites-la glisser vers un autre endroit. Avec le doigt, maintenez-la d'abord un instant.", drag: "Faites glisser une planche vers un autre endroit.", hint: "Faites glisser la zone pour la déplacer, ou tirez sur le point jaune pour changer sa taille.",
    empty: "Rien ici pour l'instant.", taken: "La place est déjà prise. La zone a été remise à sa place.", noroom: "Il n'y a plus assez de place.", full: "Cela ne tient plus dans la planche.",
    shape: "Modifier la forme", form: "Forme", box: "Rectangle", round: "Rond", triangle: "Triangle", corner: "Coin coupé", l: "Forme en L", u: "Forme en U", free: "Dessiner soi-même", turn: "Quart de tour",
    holes: "Ajouter une découpe", path: "Allée", hole: "Carré", roundhole: "Cercle", picked: "Découpe choisie", gone: "Enlever", less: "Enlever le coin",
    corners: "Faites glisser un point jaune pour changer la forme. Un point blanc ajoute un coin.", cuts: "Une découpe est un endroit sans terre, comme une allée ou un arbre. Faites-la glisser au bon endroit.",
    pen: "Dessinez le tour de la planche d'un seul trait, au doigt ou à la souris.", stop_pen: "Ne pas dessiner", nopen: "Le trait ne forme pas un contour fermé. Dessinez une seule ligne tout autour.", noshape: "Cette forme n'est pas possible. La forme précédente a été remise.", beside: "Cette zone est entièrement hors de la terre.",
    loose: "Placer une à une", inrows: "Mettre en rangs", more: "Ajouter une plante", fewer: "Enlever une plante", apart: (n) => `${n} ${n === 1 ? "plante placée" : "plantes placées"} une à une.`,
    looseHint: "Faites glisser chaque plante à l'endroit voulu. Elles peuvent se trouver entre d'autres plantes.", close_by: "Il y a déjà une plante ici, ou pas de terre. La plante a été remise à sa place.",
    some: (n, m) => `${n} ${n === 1 ? "plante" : "plantes"}. Il y a de la place pour ${m} dans cette zone.`, toomany: (n, m) => `Vous avez indiqué ${n} plantes, cette zone en contient ${m}.`,
    wider: "Plus large", narrower: "Moins large", longer: "Plus long", shorter: "Plus court", done: "Terminé",
    plants: (n, r) => `${n} ${n === 1 ? "plante" : "plantes"} sur ${r} ${r === 1 ? "rang" : "rangs"}`, spacing: (a, b) => `${a} cm d'écart, rangs à ${b} cm`,
    good: (l) => `Bon voisinage : ${l}.`, bad: (l) => `À éloigner de : ${l}.`, and: "et",
    screen: "Plein écran", close: "Fermer", friends: "Bons voisins", enemies: "À éloigner de",
    planned: (d) => `dès ${d}`, grows: "pousse", ripe: "à récolter", bloom: "en fleur", over: "terminé",
    early: "début", half: "mi-", late: "fin",
  },
  de: {
    ground: "Boden zwischen den Beeten", surfaces: { grass: "Gras", soil: "Erde", wood_chips: "Holzhackschnitzel", straw: "Stroh", gravel: "Kies", tiles: "Gehwegplatten", bricks: "Klinker" },
    lay: "Boden einzeichnen", layHint: "Wähle einen Boden und zeichne mit Finger oder Maus einen Weg, oder umrande eine Fläche in einem Zug. Tippe auf ein Stück, um es zu ändern.", layPicked: "Gewähltes Stück", field: "Fläche", wide: "Breite des Wegs", layFull: "Mehr Stücke gehen nicht. Entferne zuerst eines.",
    top: "Von oben", angle: "Schräg", view: "Ansicht", all: "Ganzer Garten", move: "Beete verschieben", undo: "Rückgängig",
    play: "Saison abspielen", stop: "Stopp", today: "Heute", moment: "Zeitpunkt im Jahr", drawing: "Zeichnung deines Gartens",
    pick: "Tippe auf ein Beet, um hineinzuzoomen.", pickup: "Tippe auf ein Beet, um hineinzuzoomen, oder ziehe es an eine andere Stelle. Mit dem Finger hältst du es zuerst kurz gedrückt.", drag: "Ziehe ein Beet an eine andere Stelle.", hint: "Ziehe die Fläche, um sie zu verschieben, oder ziehe am gelben Punkt, um die Größe zu ändern.",
    empty: "Hier wächst noch nichts.", taken: "Dort wächst schon etwas. Die Fläche wurde zurückgesetzt.", noroom: "Dafür ist kein Platz mehr.", full: "Das passt nicht mehr ins Beet.",
    shape: "Form ändern", form: "Form", box: "Rechteck", round: "Rund", triangle: "Dreieck", corner: "Schräge Ecke", l: "L-Form", u: "U-Form", free: "Selbst zeichnen", turn: "Vierteldrehung",
    holes: "Aussparung hinzufügen", path: "Weg", hole: "Viereck", roundhole: "Kreis", picked: "Gewählte Aussparung", gone: "Entfernen", less: "Ecke entfernen",
    corners: "Ziehe an einem gelben Punkt, um die Form zu ändern. Ein weißer Punkt fügt eine Ecke hinzu.", cuts: "Eine Aussparung ist eine Stelle ohne Erde, zum Beispiel ein Weg oder ein Baum. Ziehe sie an die richtige Stelle.",
    pen: "Zeichne mit dem Finger oder der Maus in einem Zug um das Beet herum.", stop_pen: "Nicht zeichnen", nopen: "Das wurde keine geschlossene Form. Zeichne eine Linie ganz herum.", noshape: "So geht das Beet nicht. Die Form wurde zurückgesetzt.", beside: "Diese Fläche liegt ganz neben der Erde.",
    loose: "Einzeln setzen", inrows: "In Reihen setzen", more: "Pflanze dazu", fewer: "Pflanze entfernen", apart: (n) => `${n} ${n === 1 ? "Pflanze" : "Pflanzen"}, einzeln gesetzt.`,
    looseHint: "Ziehe jede Pflanze an die gewünschte Stelle. Sie dürfen zwischen anderen Pflanzen stehen.", close_by: "Dort steht schon eine Pflanze oder es ist keine Erde da. Die Pflanze wurde zurückgesetzt.",
    some: (n, m) => `${n} ${n === 1 ? "Pflanze" : "Pflanzen"}. Auf dieser Fläche ist Platz für ${m}.`, toomany: (n, m) => `Du hast ${n} Pflanzen eingetragen, auf diese Fläche passen ${m}.`,
    wider: "Breiter", narrower: "Schmaler", longer: "Länger", shorter: "Kürzer", done: "Fertig",
    plants: (n, r) => `${n} ${n === 1 ? "Pflanze" : "Pflanzen"} in ${r} ${r === 1 ? "Reihe" : "Reihen"}`, spacing: (a, b) => `${a} cm Abstand, Reihen ${b} cm`,
    good: (l) => `Gute Nachbarn: ${l}.`, bad: (l) => `Besser nicht neben: ${l}.`, and: "und",
    screen: "Vollbild", close: "Schließen", friends: "Gute Nachbarn", enemies: "Nicht neben",
    planned: (d) => `ab ${d}`, grows: "wächst", ripe: "ernten", bloom: "blüht", over: "vorbei",
    early: "Anfang", half: "Mitte", late: "Ende",
  },
  it: {
    ground: "Suolo tra le aiuole", surfaces: { grass: "Erba", soil: "Terra nuda", wood_chips: "Cippato di legno", straw: "Paglia", gravel: "Ghiaia", tiles: "Lastre", bricks: "Mattoni" },
    lay: "Disegna il suolo", layHint: "Scegli un suolo e traccia un vialetto con il dito o il mouse, o fai il giro di una zona in un solo gesto. Tocca una parte per modificarla.", layPicked: "Parte scelta", field: "Zona", wide: "Larghezza del vialetto", layFull: "Non puoi aggiungere altre parti. Togline prima una.",
    top: "Dall'alto", angle: "In prospettiva", view: "Vista", all: "Tutto l'orto", move: "Sposta aiuole", undo: "Annulla", play: "Fai scorrere la stagione", stop: "Ferma", today: "Oggi", moment: "Momento dell'anno",
    drawing: "Disegno del tuo orto", pick: "Tocca un'aiuola per ingrandirla.", pickup: "Tocca un'aiuola per ingrandirla, o trascinala in un altro punto. Con il dito, tienila prima premuta un momento.", drag: "Trascina un'aiuola in un altro punto.", hint: "Trascina la zona per spostarla, o tira il punto giallo per cambiarne la misura.", empty: "Qui non c'è ancora niente.",
    taken: "Lì cresce già qualcosa. La zona è tornata al suo posto.", noroom: "Non c'è spazio.", full: "Questo non entra più nell'aiuola.",
    shape: "Cambia forma", form: "Forma", box: "Rettangolo", round: "Tondo", triangle: "Triangolo", corner: "Angolo smussato", l: "A L", u: "A U", free: "Disegna tu", turn: "Un quarto di giro",
    holes: "Aggiungi un ritaglio", path: "Vialetto", hole: "Quadrato", roundhole: "Cerchio", picked: "Ritaglio scelto", gone: "Togli", less: "Togli angolo",
    corners: "Trascina un punto giallo per cambiare la forma. Un punto bianco aggiunge un angolo.", cuts: "Un ritaglio è un punto senza terra, come un vialetto o un albero. Trascinalo dove serve.",
    pen: "Traccia il contorno dell'aiuola in un solo gesto, con il dito o il mouse.", stop_pen: "Non disegnare", nopen: "Non è venuta una forma chiusa. Fai una sola linea tutto intorno.",
    noshape: "L'aiuola non può essere così. La forma è tornata com'era.", beside: "Questa zona è tutta fuori dalla terra.",
    loose: "Metti una per una", inrows: "Metti in fila", more: "Aggiungi una pianta", fewer: "Togli una pianta", apart: (n) => `${n} ${n === 1 ? "pianta" : "piante"}, messe una per una.`,
    looseHint: "Trascina ogni pianta dove vuoi. Possono stare anche tra altre piante.", close_by: "Lì c'è già una pianta o non c'è terra. La pianta è tornata al suo posto.",
    some: (n, m) => `${n} ${n === 1 ? "pianta" : "piante"}. In questa zona ce ne stanno ${m}.`, toomany: (n, m) => `Hai indicato ${n} piante, in questa zona ce ne stanno ${m}.`,
    wider: "Più larga", narrower: "Più stretta", longer: "Più lunga", shorter: "Più corta", done: "Fatto",
    plants: (n, r) => `${n} ${n === 1 ? "pianta" : "piante"} in ${r} ${r === 1 ? "fila" : "file"}`, spacing: (a, b) => `${a} cm tra le piante, file a ${b} cm`,
    good: (l) => `Sta bene vicino a: ${l}.`, bad: (l) => `Meglio lontano da: ${l}.`, and: "e", screen: "Schermo intero", close: "Chiudi", friends: "Buoni vicini", enemies: "Da tenere lontani",
    planned: (d) => `dal ${d}`, grows: "cresce", ripe: "da raccogliere", bloom: "in fiore", over: "finita", early: "inizio", half: "metà", late: "fine",
  },
  pl: {
    ground: "Podłoże między grządkami", surfaces: { grass: "Trawa", soil: "Goła ziemia", wood_chips: "Zrębki drzewne", straw: "Słoma", gravel: "Żwir", tiles: "Płyty", bricks: "Cegły" },
    lay: "Narysuj podłoże", layHint: "Wybierz podłoże i narysuj ścieżkę palcem lub myszą albo obrysuj pole jednym ruchem. Dotknij fragmentu, aby go zmienić.", layPicked: "Wybrany fragment", field: "Pole", wide: "Szerokość ścieżki", layFull: "Nie można dodać więcej fragmentów. Najpierw usuń jeden.",
    top: "Z góry", angle: "Pod kątem", view: "Widok", all: "Cały ogród", move: "Przesuń grządki", undo: "Cofnij", play: "Odtwórz sezon", stop: "Zatrzymaj", today: "Dzisiaj", moment: "Pora roku",
    drawing: "Rysunek Twojego ogrodu", pick: "Dotknij grządki, aby ją powiększyć.", pickup: "Dotknij grządki, aby ją powiększyć, lub przeciągnij ją w inne miejsce. Palcem najpierw chwilę ją przytrzymaj.", drag: "Przeciągnij grządkę w inne miejsce.", hint: "Przeciągnij pole, aby je przesunąć, lub pociągnij żółtą kropkę, aby zmienić wielkość.", empty: "Tu jeszcze nic nie ma.",
    taken: "Tam już coś rośnie. Pole wróciło na miejsce.", noroom: "Nie ma na to miejsca.", full: "To już nie zmieści się na grządce.",
    shape: "Zmień kształt", form: "Kształt", box: "Prostokąt", round: "Koło", triangle: "Trójkąt", corner: "Ścięty róg", l: "Kształt L", u: "Kształt U", free: "Narysuj własny", turn: "Ćwierć obrotu",
    holes: "Dodaj wycięcie", path: "Ścieżka", hole: "Kwadrat", roundhole: "Koło", picked: "Wybrane wycięcie", gone: "Usuń", less: "Usuń róg",
    corners: "Przeciągnij żółtą kropkę, aby zmienić kształt. Biała kropka dodaje róg.", cuts: "Wycięcie to miejsce bez ziemi, na przykład ścieżka lub drzewo. Przeciągnij je tam, gdzie trzeba.",
    pen: "Obrysuj grządkę jednym ruchem, palcem lub myszą.", stop_pen: "Nie rysuj", nopen: "Kształt nie został zamknięty. Narysuj jedną linię dookoła.",
    noshape: "Grządka nie może tak wyglądać. Kształt wrócił do poprzedniego.", beside: "To pole leży całe poza ziemią.",
    loose: "Rozmieść pojedynczo", inrows: "Ustaw w rzędach", more: "Dodaj roślinę", fewer: "Usuń roślinę", apart: (n) => `${n} ${plural(n, "roślina", "rośliny", "roślin")}, rozmieszczone pojedynczo.`,
    looseHint: "Przeciągnij każdą roślinę w wybrane miejsce. Mogą stać między innymi roślinami.", close_by: "Tam już stoi roślina albo nie ma ziemi. Roślina wróciła na miejsce.",
    some: (n, m) => `${n} ${plural(n, "roślina", "rośliny", "roślin")}. Na tym polu mieści się: ${m}.`, toomany: (n, m) => `Podana liczba roślin: ${n}, a na tym polu mieści się: ${m}.`,
    wider: "Szersze", narrower: "Węższe", longer: "Dłuższe", shorter: "Krótsze", done: "Gotowe",
    plants: (n, r) => `${n} ${plural(n, "roślina", "rośliny", "roślin")} w ${r} ${r === 1 ? "rzędzie" : "rzędach"}`, spacing: (a, b) => `co ${a} cm, rzędy co ${b} cm`,
    good: (l) => `Dobre sąsiedztwo: ${l}.`, bad: (l) => `Lepiej nie obok: ${l}.`, and: "i", screen: "Pełny ekran", close: "Zamknij", friends: "Dobrzy sąsiedzi", enemies: "Trzymaj z dala",
    planned: (d) => `od ${d}`, grows: "rośnie", ripe: "do zbioru", bloom: "kwitnie", over: "po sezonie", early: "początek", half: "połowa", late: "koniec",
  },
  pt: {
    ground: "Chão entre os canteiros", surfaces: { grass: "Relva", soil: "Terra nua", wood_chips: "Aparas de madeira", straw: "Palha", gravel: "Gravilha", tiles: "Lajes", bricks: "Tijolos" },
    lay: "Desenhar o chão", layHint: "Escolha um chão e desenhe um caminho com o dedo ou o rato, ou contorne uma zona de uma só vez. Toque numa parte para a alterar.", layPicked: "Parte escolhida", field: "Zona", wide: "Largura do caminho", layFull: "Não pode acrescentar mais partes. Retire primeiro uma.",
    top: "De cima", angle: "Em perspetiva", view: "Vista", all: "A horta toda", move: "Mover canteiros", undo: "Anular", play: "Ver passar a época", stop: "Parar", today: "Hoje", moment: "Altura do ano",
    drawing: "Desenho da sua horta", pick: "Toque num canteiro para o aumentar.", pickup: "Toque num canteiro para o aumentar, ou arraste-o para outro sítio. Com o dedo, mantenha-o primeiro premido um momento.", drag: "Arraste um canteiro para outro sítio.", hint: "Arraste a zona para a mover, ou puxe o ponto amarelo para mudar o tamanho.", empty: "Ainda não há nada aqui.",
    taken: "Já cresce ali alguma coisa. A zona voltou ao seu lugar.", noroom: "Não há espaço para isso.", full: "Isto já não cabe no canteiro.",
    shape: "Mudar a forma", form: "Forma", box: "Retângulo", round: "Redondo", triangle: "Triângulo", corner: "Canto cortado", l: "Em L", u: "Em U", free: "Desenhar à mão", turn: "Um quarto de volta",
    holes: "Acrescentar um recorte", path: "Caminho", hole: "Quadrado", roundhole: "Círculo", picked: "Recorte escolhido", gone: "Retirar", less: "Retirar canto",
    corners: "Arraste um ponto amarelo para mudar a forma. Um ponto branco acrescenta um canto.", cuts: "Um recorte é um sítio sem terra, como um caminho ou uma árvore. Arraste-o para o lugar certo.",
    pen: "Desenhe o contorno do canteiro de uma só vez, com o dedo ou o rato.", stop_pen: "Não desenhar", nopen: "Não ficou uma forma fechada. Faça uma só linha a toda a volta.",
    noshape: "O canteiro não pode ficar assim. A forma voltou ao que era.", beside: "Esta zona está toda fora da terra.",
    loose: "Pôr uma a uma", inrows: "Pôr em filas", more: "Acrescentar uma planta", fewer: "Retirar uma planta", apart: (n) => `${n} ${n === 1 ? "planta" : "plantas"}, postas uma a uma.`,
    looseHint: "Arraste cada planta para onde quiser. Podem ficar entre outras plantas.", close_by: "Já há ali uma planta, ou não há terra. A planta voltou ao seu lugar.",
    some: (n, m) => `${n} ${n === 1 ? "planta" : "plantas"}. Nesta zona cabem ${m}.`, toomany: (n, m) => `Indicou ${n} plantas, nesta zona cabem ${m}.`,
    wider: "Mais larga", narrower: "Mais estreita", longer: "Mais comprida", shorter: "Mais curta", done: "Pronto",
    plants: (n, r) => `${n} ${n === 1 ? "planta" : "plantas"} em ${r} ${r === 1 ? "fila" : "filas"}`, spacing: (a, b) => `a ${a} cm, filas a ${b} cm`,
    good: (l) => `Dá-se bem ao lado de: ${l}.`, bad: (l) => `Melhor longe de: ${l}.`, and: "e", screen: "Ecrã inteiro", close: "Fechar", friends: "Bons vizinhos", enemies: "Manter longe de",
    planned: (d) => `a partir de ${d}`, grows: "a crescer", ripe: "a colher", bloom: "em flor", over: "terminada", early: "início", half: "meados", late: "fim",
  },
  es: {
    ground: "Suelo entre los bancales", surfaces: { grass: "Césped", soil: "Tierra", wood_chips: "Astillas de madera", straw: "Paja", gravel: "Grava", tiles: "Losas", bricks: "Ladrillos" },
    lay: "Dibujar el suelo", layHint: "Elige un suelo y dibuja un camino con el dedo o el ratón, o rodea una zona de una vez. Toca una parte para cambiarla.", layPicked: "Parte elegida", field: "Zona", wide: "Ancho del camino", layFull: "No se pueden añadir más partes. Quita antes una.",
    top: "Desde arriba", angle: "En ángulo", view: "Vista", all: "Todo el huerto", move: "Mover bancales", undo: "Deshacer",
    play: "Ver la temporada", stop: "Parar", today: "Hoy", moment: "Momento del año", drawing: "Dibujo de tu huerto",
    pick: "Toca un bancal para acercarte.", pickup: "Toca un bancal para acercarte o arrástralo a otro sitio. Con el dedo, mantenlo pulsado un momento primero.", drag: "Arrastra un bancal a otro sitio.", hint: "Arrastra la parcela para moverla o tira del punto amarillo para cambiar su tamaño.",
    empty: "Aún no hay nada aquí.", taken: "Ahí ya crece algo. La parcela ha vuelto a su sitio.", noroom: "Ahí no hay sitio.", full: "Esto ya no cabe en el bancal.",
    shape: "Cambiar la forma", form: "Forma", box: "Rectángulo", round: "Redondo", triangle: "Triángulo", corner: "Esquina cortada", l: "En L", u: "En U", free: "Dibújalo tú", turn: "Cuarto de vuelta",
    holes: "Añadir un hueco", path: "Camino", hole: "Cuadrado", roundhole: "Círculo", picked: "Hueco elegido", gone: "Quitar", less: "Quitar esquina",
    corners: "Arrastra un punto amarillo para cambiar la forma. Un punto blanco añade una esquina.", cuts: "Un hueco es un sitio sin tierra, como un camino o un árbol. Arrástralo a su sitio.",
    pen: "Dibuja el contorno del bancal de una vez, con el dedo o el ratón.", stop_pen: "No dibujar", nopen: "No ha quedado una forma cerrada. Dibuja una sola línea todo alrededor.", noshape: "El bancal no puede quedar así. Se ha recuperado la forma anterior.", beside: "Esta parcela queda entera fuera de la tierra.",
    loose: "Colocar una a una", inrows: "Poner en líneas", more: "Añadir una planta", fewer: "Quitar una planta", apart: (n) => `${n} ${n === 1 ? "planta colocada" : "plantas colocadas"} una a una.`,
    looseHint: "Arrastra cada planta al sitio que quieras. Pueden estar entre otras plantas.", close_by: "Ahí ya hay una planta o no hay tierra. La planta ha vuelto a su sitio.",
    some: (n, m) => `${n} ${n === 1 ? "planta" : "plantas"}. En esta parcela caben ${m}.`, toomany: (n, m) => `Has puesto ${n} plantas y en esta parcela caben ${m}.`,
    wider: "Más ancha", narrower: "Más estrecha", longer: "Más larga", shorter: "Más corta", done: "Listo",
    plants: (n, r) => `${n} ${n === 1 ? "planta" : "plantas"} en ${r} ${r === 1 ? "línea" : "líneas"}`, spacing: (a, b) => `a ${a} cm, líneas a ${b} cm`,
    good: (l) => `Crece bien junto a ${l}.`, bad: (l) => `Mejor no junto a ${l}.`, and: "y",
    screen: "Pantalla completa", close: "Cerrar", friends: "Buenas vecinas", enemies: "Lejos de",
    planned: (d) => `desde ${d}`, grows: "creciendo", ripe: "cosecha", bloom: "en flor", over: "terminada",
    early: "principios de", half: "mediados de", late: "finales de",
  },
  gl: {
    ground: "Chan entre os bancais", surfaces: { grass: "Herba", soil: "Terra", wood_chips: "Labras de madeira", straw: "Palla", gravel: "Grava", tiles: "Lousas", bricks: "Ladrillos" },
    lay: "Debuxar o chan", layHint: "Escolle un chan e debuxa un camiño co dedo ou o rato, ou rodea unha zona dunha vez. Toca unha parte para cambiala.", layPicked: "Parte escollida", field: "Zona", wide: "Largura do camiño", layFull: "Non se poden engadir máis partes. Quita antes unha.",
    top: "Desde arriba", angle: "En ángulo", view: "Vista", all: "Toda a horta", move: "Mover bancais", undo: "Desfacer",
    play: "Ver a tempada", stop: "Parar", today: "Hoxe", moment: "Momento do ano", drawing: "Debuxo da túa horta",
    pick: "Toca un bancal para achegarte.", pickup: "Toca un bancal para achegarte ou arrástrao a outro sitio. Co dedo, mantéñeo premido un momento primeiro.", drag: "Arrastra un bancal a outro sitio.", hint: "Arrastra a parcela para movela ou tira do punto amarelo para cambiar o seu tamaño.",
    empty: "Aínda non hai nada aquí.", taken: "Aí xa medra algo. A parcela volveu ao seu sitio.", noroom: "Aí non hai sitio.", full: "Isto xa non cabe no bancal.",
    shape: "Cambiar a forma", form: "Forma", box: "Rectángulo", round: "Redondo", triangle: "Triángulo", corner: "Esquina cortada", l: "En L", u: "En U", free: "Debúxao ti", turn: "Cuarto de volta",
    holes: "Engadir un oco", path: "Camiño", hole: "Cadrado", roundhole: "Círculo", picked: "Oco escollido", gone: "Quitar", less: "Quitar esquina",
    corners: "Arrastra un punto amarelo para cambiar a forma. Un punto branco engade unha esquina.", cuts: "Un oco é un sitio sen terra, como un camiño ou unha árbore. Arrástrao ao seu sitio.",
    pen: "Debuxa o contorno do bancal dunha vez, co dedo ou o rato.", stop_pen: "Non debuxar", nopen: "Non quedou unha forma pechada. Debuxa unha soa liña todo arredor.", noshape: "O bancal non pode quedar así. Recuperouse a forma anterior.", beside: "Esta parcela queda enteira fóra da terra.",
    loose: "Colocar unha a unha", inrows: "Poñer en liñas", more: "Engadir unha planta", fewer: "Quitar unha planta", apart: (n) => `${n} ${n === 1 ? "planta colocada" : "plantas colocadas"} unha a unha.`,
    looseHint: "Arrastra cada planta ao sitio que queiras. Poden estar entre outras plantas.", close_by: "Aí xa hai unha planta ou non hai terra. A planta volveu ao seu sitio.",
    some: (n, m) => `${n} ${n === 1 ? "planta" : "plantas"}. Nesta parcela caben ${m}.`, toomany: (n, m) => `Puxeches ${n} plantas e nesta parcela caben ${m}.`,
    wider: "Máis ancha", narrower: "Máis estreita", longer: "Máis longa", shorter: "Máis curta", done: "Listo",
    plants: (n, r) => `${n} ${n === 1 ? "planta" : "plantas"} en ${r} ${r === 1 ? "liña" : "liñas"}`, spacing: (a, b) => `a ${a} cm, liñas a ${b} cm`,
    good: (l) => `Medra ben a carón de ${l}.`, bad: (l) => `Mellor non a carón de ${l}.`, and: "e",
    screen: "Pantalla completa", close: "Pechar", friends: "Boas veciñas", enemies: "Lonxe de",
    planned: (d) => `desde ${d}`, grows: "medrando", ripe: "colleita", bloom: "en flor", over: "rematada",
    early: "principios de", half: "mediados de", late: "finais de",
  },
};

const ICONS = {
  box: "M1 4H23V20H1Z", round: "M12 1A11 11 0 1 1 11.9 1Z", triangle: "M12 2L23 22H1Z", corner: "M1 2H13L23 11V22H1Z", l: "M2 1H10V14H23V23H2Z", u: "M1 1H8V15H16V1H23V23H1Z",
  free: "M3 8C6 0 13 5 18 3C25 4 23 12 21 17C18 25 9 21 5 21C-1 19 1 13 3 8Z",
};

const PALETTE = {
  g: ["#39752f", "#559542", "#80b557"], d: ["#2f6f37", "#458b42", "#69a552"], l: ["#5f9f3f", "#86bd50", "#bcdb78"], b: ["#4d8272", "#6f9f86", "#a3c69c"],
  s: ["#56796a", "#7c9b84", "#a9bfa2"], k: ["#2c4a45", "#41655a", "#64877a"], p: ["#5d3560", "#7c4b7e", "#a273a0"], r: ["#6f2740", "#93385a", "#c47a90"],
};

const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const mix = (a, b, f) => '#' + [1, 3, 5].map(i => { const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16); return Math.round(x + (y - x) * f).toString(16).padStart(2, '0'); }).join('');

function smooth(c, p) {
  c.beginPath(); const L = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let s = m(p[L - 1], p[0]); c.moveTo(...s);
  for (let i = 0; i < L; i++) c.quadraticCurveTo(...p[i], ...m(p[i], p[(i + 1) % L])); c.closePath();
}
// Paint: a light wash, darker where the pigment pools at the edge, and a thin ink line on top.
function wash(c, col, x0, y0, x1, y1, px, ink = .75) {
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, mix(col, '#2c3a1c', .22)); g.addColorStop(.45, col); g.addColorStop(1, mix(col, '#fffbe6', .34));
  c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.lineWidth = 5 * px; c.strokeStyle = mix(col, '#22301a', .45); c.globalAlpha = .3; c.stroke(); c.restore();
  c.lineWidth = px; c.strokeStyle = INK; c.globalAlpha = ink; c.stroke(); c.globalAlpha = 1;
}
// A leaf from (x, y) in direction a (radians).
function leaf(c, x, y, a, len, wid, col, px, o = {}) {
  const e = o.edge, r = o.r || Math.random, n = e === 'ruffle' || e === 'curl' ? 15 : e === 'lobe' || e === 'saw' ? 11 : e === 'palm' ? 9 : 7, pts = [], ph = r() * 6;
  const prof = t => e === 'round' || e === 'palm' ? Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) : e === 'ruffle' || e === 'curl' || e === 'wave' ? Math.sin(Math.PI * Math.min(1, t ** .75)) ** .6 * (.45 + .65 * t) : Math.sin(Math.PI * t ** .8) ** .85;
  for (const s of [1, -1]) for (let i = 0; i <= n; i++) {
    const t = s > 0 ? i / n : 1 - i / n; let w = prof(t) * wid / 2;
    if (e === 'ruffle') w *= 1 + .13 * Math.sin(t * 34 + ph * s); else if (e === 'curl') w *= .85 + .34 * Math.sin(t * 40 + ph * s); else if (e === 'lobe') w *= i % 2 ? 1.25 : .5; else if (e === 'palm') w *= i % 2 ? 1.12 : .84; else if (e === 'saw') w *= i % 2 ? 1.1 : .9; else if (e === 'wave') w *= 1 + .06 * Math.sin(t * 16 + ph);
    const u = t * len, b = (o.bend || 0) * t * t * len; pts.push([x + Math.cos(a) * u - Math.sin(a) * (w * s + b), y + Math.sin(a) * u + Math.cos(a) * (w * s + b)]);
  }
  const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len;
  smooth(c, pts); wash(c, col, x, y, X, Y, px);
  if (len / px > 9) { // veins
    c.strokeStyle = o.vein || mix(col, '#fffce0', .5); c.globalAlpha = .75; c.lineWidth = px * (o.vein ? 2 : 1.3); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * len * .5 - Math.sin(a) * (o.bend || 0) * len * .25, y + Math.sin(a) * len * .5 + Math.cos(a) * (o.bend || 0) * len * .25, x + Math.cos(a) * len * .86 - Math.sin(a) * (o.bend || 0) * len * .74, y + Math.sin(a) * len * .86 + Math.cos(a) * (o.bend || 0) * len * .74);
    if (len / px > 20) for (let i = 1; i < 5; i++) for (const s of [1, -1]) { const t = i / 5.5, bx = x + Math.cos(a) * len * t, by = y + Math.sin(a) * len * t, q = prof(t + .1) * wid * .33; c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + s * .9) * q, by + Math.sin(a + s * .9) * q); }
    c.stroke(); c.globalAlpha = 1;
  }
}
function blob(c, x, y, rx, ry, col, px, a = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); wash(c, col, x + rx * .7, y + ry * .7, x - rx * .8, y - ry * .8, px); if (rx / px > 3) { c.fillStyle = '#fff'; c.globalAlpha = .6; c.beginPath(); c.ellipse(x - rx * .35, y - ry * .4, rx * .25, ry * .18, a, 0, 7); c.fill(); c.globalAlpha = 1; } }
function flower(c, x, y, r, col, px, mid = '#e8a51c') { for (let i = 0; i < 5; i++) { const a = i * 1.257; blob(c, x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .52, r * .4, col, px, a); } c.fillStyle = mid; c.beginPath(); c.arc(x, y, r * .28, 0, 7); c.fill(); }
function stroke(c, pts, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(pts[0], pts[1]); c.quadraticCurveTo(...pts.slice(2)); c.stroke(); }
function frond(c, x, y, a, len, col, px, up) {
  const bx = x + Math.cos(a) * len, by = y + Math.sin(a) * len + (up ? len * .12 : 0); stroke(c, [x, y, x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .6, bx, by], mix(col, '#3a3a1a', .25), px * 1.4);
  for (let i = 1; i < 7; i++) for (const s of [1, -1]) { const t = i / 6.3, q = len * .3 * (1.15 - t), X = x + (bx - x) * t, Y = y + (by - y) * t; for (const k of [.55, 1.05]) stroke(c, [X, Y, X + Math.cos(a + s * k) * q * .6, Y + Math.sin(a + s * k) * q * .6, X + Math.cos(a + s * k * .8) * q, Y + Math.sin(a + s * k * .8) * q], col, Math.max(px * 1.5, len * .035)); }
}

const accentAt = (c, k, x, y, px, r, side) => {
  if (k.m === "pod") leaf(c, x, y, side ? 1.4 + r() * 0.4 : r() * 6, 9, 1.8, k.a, px, { r });
  else if (k.m === "bloom") flower(c, x, y, k.r, k.a, px);
  else if (k.m === "long") { c.save(); c.translate(x, y); c.rotate(side ? 1.45 : r() * 6); blob(c, 8, 0, 10, 2.7, k.a, px); c.restore(); }
  else blob(c, x, y, k.r, k.r, k.a, px);
};

// Describe a plant for the painter: colours, size and what it bears.
function describe(look, spacing) {
  const [shape, palette, w, h, o = {}] = look || ["bush", "g", Math.min(90, spacing + 6), Math.min(90, 15 + spacing), {}];
  return { t: shape, c: PALETTE[palette] || PALETTE.g, d: w, h, edge: o.edge, n: o.n, a: o.a, m: o.m, r: o.m === "bloom" ? Math.min(o.r || 3, w * 0.13) : o.r || 3, f: o.f || (o.m === "flower" ? o.a : null), v: o.v, big: o.big || 1, p: o.p };
}

// Paint one plant around (0, 0) from above. g = growth 0..1, ripe = can be picked, open = in flower.
function paintTop(c, k, g, ripe, open, r, px) {
  const R = (k.d / 2) * (0.16 + 0.84 * g ** 0.85), C = k.c, o = { edge: k.edge, vein: k.v, r }, off = r() * 6;
  const bears = ripe && k.a && k.m !== "flower" && k.m !== "root" && k.m !== "ear";
  if (g < 0.14 && k.t !== "tree") { for (let i = 0; i < 2; i++) leaf(c, 0, 0, off + i * 3.1, Math.max(2, Math.min(R, 7)), Math.max(1.4, Math.min(R, 7) * 0.7), C[2], px, { r }); return; }
  const ring = (n, rad, len, w, col, j = 0.25) => { const s = r() * 6; for (let i = 0; i < n; i++) { const a = s + (i * 6.283) / n; leaf(c, Math.cos(a) * rad, Math.sin(a) * rad, a + (r() - 0.5) * j, len * (0.88 + r() * 0.2), w, col, px, { ...o, bend: (r() - 0.5) * 0.25 }); } };
  const dots = (n, big) => { const size = Math.min(big, R * 0.26); for (let i = 0; i < n; i++) { const a = off + i * 2.4, q = R * (0.15 + r() * 0.65); flower(c, Math.cos(a) * q, Math.sin(a) * q, size, k.f, px); } };
  if (k.t === "rosette") {
    const n = k.n || 7, slim = Boolean(k.n);
    if (k.m === "root" && ripe) blob(c, 0, 0, R * 0.32, R * 0.32, k.a, px);
    ring(n, R * 0.04, R * 0.97, R * (slim ? 0.74 : 0.92), C[0]); ring(n, R * 0.02, R * 0.72, R * (slim ? 0.5 : 0.74), C[1]);
    if (!slim) { ring(6, 0, R * 0.5, R * 0.56, C[2]); ring(4, 0, R * 0.28, R * 0.34, mix(C[2], "#fff8c8", 0.35)); }
    if (k.m === "root" && ripe) blob(c, 0, 0, R * 0.2, R * 0.2, k.a, px);
    if (bears) for (let i = 0; i < 3; i++) accentAt(c, k, Math.cos(off + i * 2.1) * R * 0.3, Math.sin(off + i * 2.1) * R * 0.3, px, r);
  } else if (k.t === "cabbage") {
    ring(7, R * 0.08, R * 0.92, R * 0.95, C[0]); ring(6, R * 0.05, R * 0.7, R * 0.82, C[1]);
    if (g > 0.55) {
      const q = R * 0.42 * Math.min(1, (g - 0.3) / 0.6), col = k.a || C[2]; blob(c, 0, 0, q, q, col, px);
      if (k.a) for (let i = 0; i < 14; i++) { const a = off + i * 2.4, u = q * 0.85 * Math.sqrt(i / 14); blob(c, Math.cos(a) * u, Math.sin(a) * u, q * 0.24, q * 0.22, col, px * 0.7); }
      else for (let i = 0; i < 5; i++) stroke(c, [q * 0.1, q * 0.5, Math.cos(off + i) * q * 0.5, Math.sin(off + i) * q * 0.5, Math.cos(off + i * 1.25) * q * 0.9, Math.sin(off + i * 1.25) * q * 0.9], mix(C[2], "#ffffff", 0.6), px);
    } else ring(4, 0, R * 0.4, R * 0.45, C[2]);
  } else if (k.t === "kale") {
    ring(8, R * 0.1, R * 0.9, R * (k.edge ? 0.56 : 0.32), C[0]); ring(7, R * 0.05, R * 0.66, R * (k.edge ? 0.5 : 0.28), C[1]); ring(5, 0, R * 0.4, R * 0.36, C[2]);
  } else if (k.t === "feather") {
    if (ripe && k.m === "root") blob(c, 0, 0, k.r * 0.6, k.r * 0.6, k.a, px);
    for (let i = 0; i < 9; i++) frond(c, 0, 0, off + i * 0.7 + r() * 0.2, R * (0.75 + r() * 0.3), C[i % 3], px);
    if (k.f && open) dots(5, Math.max(1.6, R * 0.13));
  } else if (k.t === "strap" || k.t === "grass") {
    const n = k.n || (k.t === "grass" ? 12 : 7);
    for (let i = 0; i < n; i++) leaf(c, 0, 0, off + (i * 6.283) / n + r() * 0.3, R * (0.7 + r() * 0.4), Math.max(0.9, Math.min(4, (R * 1.1) / n)), C[i % 3], px, { r, bend: (r() - 0.5) * 0.6 });
    if (k.m === "root" && g > 0.5) blob(c, 0, 0, 2.6 * g, 2.6 * g, k.a, px);
    if (k.m === "ear" && ripe) for (let i = 0; i < 4; i++) leaf(c, 0, 0, off + i * 1.6, R * 0.75, 2.2, k.a, px, { r });
    if (k.f && open) dots(5, Math.max(1.5, R * 0.16)); else if (bears) for (let i = 0; i < 3; i++) accentAt(c, k, Math.cos(off + i * 2) * R * 0.4, Math.sin(off + i * 2) * R * 0.4, px, r);
  } else if (k.t === "fan") {
    const a = 0.5 + r() * 0.5; for (let i = 0; i < 7; i++) leaf(c, 0, 0, a + (i % 2 ? 3.14 : 0) + (r() - 0.5) * 0.6, R * (1.05 - i * 0.1), R * 0.2, C[i % 3], px, { r, bend: (r() - 0.5) * 0.3 });
    if (k.a) blob(c, 0, 0, 1.7, 1.7, k.a, px);
  } else if (k.t === "corn") {
    for (let i = 0; i < 9; i++) leaf(c, 0, 0, off + i * 2.75, R * (1.05 - i * 0.05), R * 0.2, C[i % 3], px, { r, bend: (r() - 0.5) * 0.5 });
    if (g > 0.75) for (let i = 0; i < 7; i++) stroke(c, [0, 0, Math.cos(i) * R * 0.14, Math.sin(i) * R * 0.14, Math.cos(i * 0.9) * R * 0.3, Math.sin(i * 0.9) * R * 0.3], "#d6b25c", 1.2);
  } else if (k.t === "needle") {
    for (let i = 0; i < 26; i++) { const a = off + i * 2.4, L = R * (1 - i / 34); for (let j = 1; j < 9; j++) for (const s of [1, -1]) { const x = (Math.cos(a) * L * j) / 9, y = (Math.sin(a) * L * j) / 9; stroke(c, [x, y, x, y, x + Math.cos(a + s * 0.8) * 3.4, y + Math.sin(a + s * 0.8) * 3.4], C[(i + j) % 3], Math.max(px, 0.7)); } }
    if (k.f && open) dots(12, Math.max(1.4, R * 0.08));
  } else if (k.t === "squash") {
    for (let i = 0; i < 11; i++) { const a = off + i * 2.4, q = R * (0.68 - i * 0.045); stroke(c, [0, 0, Math.cos(a) * q * 0.5, Math.sin(a) * q * 0.4, Math.cos(a) * q, Math.sin(a) * q], k.v || C[2], R * 0.03); }
    for (let i = 0; i < 11; i++) { const a = off + i * 2.4, q = R * (0.5 - i * 0.035), l = R * (0.62 - i * 0.02); leaf(c, Math.cos(a) * q, Math.sin(a) * q, a, l, l * 1.05, C[i % 3], px, o); }
    if (bears) for (let i = 0; i < 3; i++) accentAt(c, k, Math.cos(off + i * 2.1) * R * 0.42, Math.sin(off + i * 2.1) * R * 0.42, px, r);
    if (!k.v && g > 0.75) for (let i = 0; i < 2; i++) flower(c, Math.cos(off + 1 + i * 2.6) * R * 0.28, Math.sin(off + 1 + i * 2.6) * R * 0.28, 7, "#f5b92a", px, "#d98613");
  } else if (k.t === "tree") {
    for (let i = 0; i < 90; i++) { const a = off + i * 2.4, l = Math.max(9, R * 0.3), q = R * 0.86 * Math.sqrt(1 - i / 90) - (i / 90) * l * 0.5; leaf(c, Math.cos(a) * q, Math.sin(a) * q, a + (r() - 0.5) * 1.6, l, l * 0.6, C[Math.min(2, ((i / 90) * 3 + r() * 0.8) | 0)], px, o); }
    if (bears) for (let i = 0; i < 16; i++) { const a = off + i * 2.4, q = R * 0.85 * Math.sqrt(r()); accentAt(c, k, Math.cos(a) * q, Math.sin(a) * q, px, r); }
  } else { // bush, cushion, vine, tall
    const small = k.t === "cushion", n = k.t === "vine" ? 24 : small ? 90 : 20, b = k.big, L = small ? Math.max(2.6, R * 0.24) : R * (k.t === "vine" ? 0.62 : 0.56) * b, reach = small ? 0.86 : (1 - 0.56 * b) * 1.05;
    const wide = k.edge === "lobe" ? 0.8 : k.edge === "round" || k.edge === "palm" ? 0.95 : 0.62;
    for (let i = 0; i < n; i++) { const a = off + i * 2.4, q = R * reach * Math.sqrt(1 - i / n) - (i / n) * L * 0.4; leaf(c, Math.cos(a) * q, Math.sin(a) * q, a + (r() - 0.5) * 0.7, L * (1 - (i / n) * 0.45), L * wide * (1 - (i / n) * 0.4), C[Math.min(2, ((i / n) * 3 + r() * 0.8) | 0)], px, o); }
    if (k.f && open) dots(small ? 9 : 4, small ? 1.6 : 2.6);
    if (k.m === "bloom" ? open && k.a : bears) for (let i = 0; i < (k.t === "vine" ? 7 : k.t === "tall" ? 1 : 5); i++) { const a = off + i * 2.4, q = k.t === "tall" ? 0 : R * (0.25 + r() * 0.5); accentAt(c, k, Math.cos(a) * q, Math.sin(a) * q, px, r); }
  }
}

// Paint one plant from the side, standing on (0, 0).
function paintSide(c, k, g, ripe, open, r, px) {
  const f = 0.14 + 0.86 * g ** 0.85, H = k.h * f, W = (k.d / 2) * f, C = k.c, o = { edge: k.edge, vein: k.v, r }, U = -Math.PI / 2;
  const bears = ripe && k.a && k.m !== "flower" && k.m !== "root" && k.m !== "ear";
  if (g < 0.14 && k.t !== "tree") { stroke(c, [0, 0, 0, -1, 0, -2.5], C[1], Math.max(px, 0.7)); for (const s of [-1, 1]) leaf(c, 0, -2.3, U + s * 1.1, 3.4, 2, C[2], px, { r }); return; }
  const fan = (n, a, len, w, col, y0 = 0) => { for (let i = 0; i < n; i++) { const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, an = t * a + (r() - 0.5) * 0.15; leaf(c, t * W * 0.1, y0, U + an, len * (0.9 + r() * 0.18) * (1 + Math.abs(Math.sin(an)) * Math.max(-0.3, Math.min(0.8, W / H - 1))), w, col, px, { ...o, bend: t * 0.3 }); } };
  const crown = (n, big) => { const size = Math.min(big, W * 0.26); for (let i = 0; i < n; i++) flower(c, (r() - 0.5) * W * 1.3, -H * (0.6 + r() * 0.4), size, k.f, px); };
  if (k.t === "rosette") {
    const n = k.n || 7, slim = Boolean(k.n); fan(n, slim ? 0.8 : 1.35, H, W * (slim ? 0.8 : 1), C[0]); fan(Math.max(2, n - 1), slim ? 0.6 : 1.2, H * 0.8, W * (slim ? 0.7 : 0.85), C[1]); if (!slim) fan(4, 0.8, H * 0.62, W * 0.6, C[2]);
    if (k.m === "root" && ripe) blob(c, 0, -W * 0.12, W * 0.32, W * 0.28, k.a, px); if (k.f && open) crown(3, 2.4); if (bears) accentAt(c, k, 0, -H * 0.95, px, r, 1);
  } else if (k.t === "cabbage") {
    fan(7, 1.4, H, W, C[0]);
    if (g > 0.5) { blob(c, 0, -H * 0.5, W * 0.46, H * 0.44, k.a || C[2], px); if (k.a) for (let i = 0; i < 12; i++) blob(c, (r() - 0.5) * W * 0.75, -H * (0.6 + r() * 0.3), W * 0.11, W * 0.1, k.a, px * 0.7); }
    fan(6, 1.35, H * 0.62, W * 0.85, C[1]);
  } else if (k.t === "kale") {
    stroke(c, [0, 0, 1, -H * 0.3, 0, -H * 0.5], "#9fb383", 3 * f); if (bears) for (let i = 0; i < 12; i++) accentAt(c, k, (i % 2 ? 1 : -1) * (2 + r() * 2), -H * (0.08 + i * 0.045), px, r, 1);
    for (let i = 0; i < 4; i++) fan(6 - i, 1.7 - i * 0.3, W * (1.05 - i * 0.1), W * (k.edge ? 0.5 : 0.28), C[Math.min(2, i)], -H * (0.25 + i * 0.15));
  } else if (k.t === "feather") {
    if (ripe && k.m === "root") blob(c, 0, -k.r * 0.2, k.r * 0.7, k.r * 0.6, k.a, px); for (let i = 0; i < 8; i++) frond(c, 0, 0, U + (i / 7 - 0.5) * 1.5, H * (0.8 + r() * 0.25), C[i % 3], px, 1); if (k.f && open) crown(4, Math.max(2, W * 0.14));
  } else if (k.t === "strap" || k.t === "grass") {
    const n = k.n || (k.t === "grass" ? 10 : 7); for (let i = 0; i < n; i++) leaf(c, 0, -1, U + (i / (n - 1) - 0.5) * 1.2, H * (0.75 + r() * 0.28), Math.max(1.2, 2.6 * f), C[i % 3], px, { r, bend: (i / (n - 1) - 0.5) * 0.5 });
    if (k.m === "root" && g > 0.5) blob(c, 0, -1.6, 3 * g, 2.7 * g, k.a, px); if (k.m === "ear" && ripe) for (let i = 0; i < 3; i++) leaf(c, (i - 1) * W * 0.3, -H * 0.82, U + (i - 1) * 0.25, H * 0.16, 3, k.a, px, { r });
    if (k.f && open) crown(4, Math.max(2, W * 0.16)); else if (bears) for (let i = 0; i < 3; i++) accentAt(c, k, (i - 1) * W * 0.5, -H * (0.85 + r() * 0.15), px, r, 1);
  } else if (k.t === "fan") {
    stroke(c, [0, 0, 0, -H * 0.15, 0, -H * 0.3], "#e9ecd4", 3.4 * f); for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; leaf(c, 0, -H * (0.18 + i * 0.025), U + s * (0.95 - i * 0.1), H * 0.72, 4 * f, C[i % 3], px, { r, bend: s * 0.35 }); }
  } else if (k.t === "corn") {
    stroke(c, [0, 0, 1, -H * 0.5, 0, -H * 0.92], C[1], 3 * f); for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; leaf(c, 0, -H * (0.08 + i * 0.1), U + s * (0.9 - i * 0.05), W * 1.25, 5.5 * f, C[i % 3], px, { r, bend: s * 0.55 }); }
    if (g > 0.75) for (let i = -2; i <= 2; i++) stroke(c, [0, -H * 0.9, i * 2, -H * 0.97, i * 4.5, -H * (1.04 - Math.abs(i) * 0.02)], "#d6b25c", 1.2); if (ripe && k.a) for (const s of [-1, 1]) leaf(c, s * 1.5, -H * (0.4 + s * 0.05), U + s * 0.4, 19, 7, k.a, px, { r });
  } else if (k.t === "needle") {
    for (let i = 0; i < 15; i++) { const a = U + (i / 14 - 0.5) * 1.9, L = H * (0.7 + r() * 0.35); stroke(c, [0, 0, Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.4, Math.cos(a) * L, Math.sin(a) * L], "#8a745a", px * 1.4); for (let j = 3; j < 14; j++) for (const s of [1, -1]) { const x = (Math.cos(a) * L * j) / 13, y = (Math.sin(a) * L * j) / 13; stroke(c, [x, y, x, y, x + Math.cos(a + s * 0.8) * 4, y + Math.sin(a + s * 0.8) * 4], C[(i + j) % 3], Math.max(px, 0.7)); } if (k.f && open) for (let j = 0; j < 4; j++) blob(c, Math.cos(a) * L * (1 - j * 0.06), Math.sin(a) * L * (1 - j * 0.06), 1.8, 1.6, k.f, px); }
  } else if (k.t === "squash") {
    for (let i = 0; i < 11; i++) { const t = (i % 2 ? 1 : -1) * (1 - i / 12), y = -H * (0.35 + 0.5 * (i / 11)); stroke(c, [0, 0, t * W * 0.36, y * 1.1, t * W * 0.72, y], k.v || C[2], k.v ? 3 : 1.8); }
    for (let i = 0; i < 11; i++) { const t = (i % 2 ? 1 : -1) * (1 - i / 12), y = -H * (0.38 + 0.45 * (i / 11)); leaf(c, t * W * 0.6, y + 4, U + t * 1.25, W * 0.52, W * 0.56, C[i % 3], px, o); }
    if (bears) for (const s of [-1, 1]) k.m === "long" ? accentAt(c, k, s * 12 - 8, -4, px, () => 0.02) : accentAt(c, k, s * W * 0.3, -k.r * 0.8, px, r, 1); if (!k.v && g > 0.75) flower(c, W * 0.1, -H * 0.3, 7, "#f5b92a", px, "#d98613");
  } else if (k.t === "vine" || k.t === "tall") {
    if (k.t === "vine") stroke(c, [2, 0, 2, -k.h * 0.5, 2, -k.h * 1.06], "#b99463", 2); stroke(c, [0, 0, -3, -H * 0.5, 0, -H], C[0], 2.2);
    const n = Math.round(5 + 11 * g), wide = k.edge === "lobe" ? 0.62 : k.edge ? 0.85 : 0.6; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, l = W * (0.95 - (i / n) * 0.45); leaf(c, 0, (-H * (i + 1)) / n, U + s * (1.15 + r() * 0.5), l, l * wide, C[i % 3], px, { ...o, bend: s * 0.2 }); }
    if (k.t === "tall") { if (k.a && open) flower(c, 0, -H, k.r, k.a, px, "#7a4a22"); }
    else {
      if (k.f && open) for (let i = 0; i < 4; i++) flower(c, (i % 2 ? 1 : -1) * W * 0.3, -H * (0.45 + i * 0.14), 3, k.f, px);
      if (k.m === "bloom" ? open && k.a : bears) for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, y = -H * (0.14 + i * 0.12); if (k.m === "long") { if (i % 2) accentAt(c, k, s * 9, y - 8, px, r, 1); } else if (k.m === "ball") for (const q of [0, 1, 2]) blob(c, s * (7 + q * 2), y + q * k.r * 1.4, k.r, k.r, q === 2 && i > 3 ? mix(k.a, "#f0b050", 0.5) : k.a, px); else accentAt(c, k, s * W * 0.35, y, px, r, 1); }
    }
  } else if (k.t === "tree") {
    stroke(c, [0, 0, 1, -H * 0.2, 0, -H * 0.5], "#8a6a4a", Math.max(5, W * 0.09)); for (const s of [-1, 1]) stroke(c, [0, -H * 0.3, s * W * 0.2, -H * 0.45, s * W * 0.4, -H * 0.6], "#8a6a4a", Math.max(3, W * 0.05));
    for (let i = 0; i < 80; i++) { const a = r() * 6.283, q = Math.sqrt(r()), l = Math.max(9, W * 0.28); leaf(c, Math.cos(a) * q * W * 0.8, -H * 0.66 + Math.sin(a) * q * H * 0.3, U + Math.cos(a) * q * 1.6, l, l * 0.6, C[Math.min(2, ((i / 80) * 3) | 0)], px, o); }
    if (bears) for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt(r()) * 0.9; accentAt(c, k, Math.cos(a) * q * W * 0.85, -H * 0.66 + Math.sin(a) * q * H * 0.3, px, r, 1); }
  } else { // bush, cushion
    const small = k.t === "cushion", n = small ? 60 : 20, b = k.big; for (let i = -2; i <= 2; i++) stroke(c, [0, 0, i * W * 0.1, -H * 0.3, i * W * 0.26, -H * 0.55], C[0], 1.2);
    for (let i = 0; i < n; i++) { const t = r() * 2 - 1, v = i / n, x = t * W * (small ? 0.9 : 0.62) * (1 - v * 0.25), y = -H * (0.82 - v * 0.68) * (1 - t * t * 0.25), l = small ? Math.max(2.6, W * 0.22) : W * 0.55 * b; leaf(c, x, y, U + t * 1.3 + (r() - 0.5) * 0.5, l, l * (k.edge === "round" ? 0.95 : 0.6), C[2 - Math.min(2, (v * 3) | 0)], px, o); }
    if (k.f && open) crown(small ? 8 : 4, small ? 1.6 : 2.6); if (k.m === "bloom" ? open && k.a : bears) for (let i = 0; i < 5; i++) accentAt(c, k, (i - 2) * W * 0.34, -H * ((k.m === "bloom" ? 0.45 : 0.2) + r() * 0.55), px, r, 1);
  }
}

// ---------- time ----------

const DAY = 86400000;
const dayOf = (iso) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return Date.UTC(y, m - 1, d) / DAY; };
const isoOf = (day) => new Date(Math.round(day) * DAY).toISOString().slice(0, 10);
const at = (year, month) => Date.UTC(year, month - 1, 1) / DAY; // month may run past 12
const monthOf = (day) => new Date(day * DAY).getUTCMonth() + 1;
const yearOf = (day) => new Date(day * DAY).getUTCFullYear();
const SEASON = [0.6, 0.6, 0.7, 0.8, 0.95, 1, 1, 1, 1, 0.9, 0.75, 0.6]; // how full a perennial stands, per month

// When a plant is in the ground, can be picked, and is finished (day numbers).
export function lifeOf(plant, look, today) {
  const m = plant.months || {}, harvest = m.harvest || [], sown = m.sow_outdoors || [], out = m.plant_out || [];
  const forever = Boolean(look?.p), direct = !out.length && sown.length > 0;
  const until = (start) => {
    // Sown plants need their full time; young plants already had part of it.
    const least = start + Math.min(300, Math.max(21, (plant.days || 60) * (direct ? 0.8 : 0.55)));
    let ready = least;
    if (harvest.length) {
      for (let i = 0; i < 24; i++) { const first = at(yearOf(start), monthOf(start) + i), last = at(yearOf(start), monthOf(start) + i + 1); if (harvest.includes(monthOf(first + 5)) && last > least) { ready = Math.max(least, first); break; } }
    }
    let end = ready + 30;
    for (let i = 0; harvest.length && i < 12; i++) { const next = at(yearOf(ready), monthOf(ready) + i); if (!harvest.includes(monthOf(next + 5))) break; end = at(yearOf(ready), monthOf(ready) + i + 1); }
    return { start, ready, end: Math.max(end, ready + 21), forever, direct };
  };
  if (plant.start) {
    const life = until(dayOf(plant.start));
    if (plant.gone) life.end = dayOf(plant.gone);
    else life.end = Math.max(life.end, today + 1); // it stands there until you say it is gone
    return life;
  }
  const months = out.length ? out : sown.length ? sown : m.sow_indoors || [];
  if (forever || !months.length) return { ...until(at(yearOf(today), months[0] || 3)), forever: true, planned: true };
  // Not in the ground yet: the first start that is still to come, or this season's if that is still running.
  const starts = [-1, 0, 1].flatMap((y) => months.map((month) => at(yearOf(today) + y, month) + 10)).sort((a, b) => a - b);
  const runs = starts.filter((s, i) => i === 0 || monthOf(s) !== (monthOf(starts[i - 1]) % 12) + 1);
  const next = runs.find((s) => until(s).end > today + 30) ?? starts.at(-1);
  return { ...until(next < today && starts.some((s) => s >= today && s - next < 120) ? starts.find((s) => s >= today) : next), planned: true };
}

// In the south the seasons are half a year apart from those in the north.
const seasonOf = (day, south) => (south ? ((monthOf(day) + 5) % 12) + 1 : monthOf(day));

function stateAt(life, look, plant, day, south) {
  if (life.forever) {
    if (plant.start && day < life.start) return null;
    if (plant.gone && day > life.end) return null;
    const age = plant.start && !life.planned ? Math.min(1, 0.45 + (day - life.start) / 400) : 1, month = seasonOf(day, south);
    return { g: age * SEASON[month - 1], ripe: (plant.months?.harvest || []).includes(monthOf(day)) && age > 0.6, open: month >= 5 && month <= 9, seed: false };
  }
  if (day < life.start || day > life.end) return null;
  const g = Math.min(1, (day - life.start) / Math.max(1, life.ready - life.start));
  const ripe = day >= life.ready;
  return { g, ripe, open: g > 0.75, seed: life.direct && day - life.start < 12 };
}

// ---------- layout ----------

const rim = (b) => (b?.location === "raised" ? RAISED : BOX); // how high the soil lies
const inner = (b) => ({ x: EDGE, y: EDGE, w: Math.max(5, b.width - 2 * EDGE), h: Math.max(5, b.length - 2 * EDGE) });
const crossing = (a, b) => a.life.forever || b.life.forever || (a.life.start < b.life.end && b.life.start < a.life.end);
const touching = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// Columns and rows of a patch, how many plants that is and in how many rows. What falls beside the soil does not count.
function rows(q) {
  const nx = Math.max(1, Math.floor((q.w + 0.5) / q.sp)), ny = Math.max(1, Math.floor((q.h + 0.5) / q.row));
  if (!q.bed || !isShaped(q.bed)) return { nx, ny, n: nx * ny, lines: ny };
  const key = [q.x, q.y, q.w, q.h, q.bed.width, q.bed.length, JSON.stringify([q.bed.outline, q.bed.cutouts])].join();
  if (q.count?.key !== key) {
    const soil = soilTest(q.bed, EDGE); let n = 0, lines = 0;
    for (let j = 0; j < ny; j++) { let row = 0; for (let i = 0; i < nx; i++) if (soil(q.x + (q.w * (i + 0.5)) / nx, q.y + (q.h * (j + 0.5)) / ny)) row++; n += row; if (row) lines++; }
    q.count = { key, nx, ny, n, lines };
  }
  return q.count;
}

// Where each plant of a patch stands, in cm in the bed: on its own spot, or spread over the patch when the number is
// known. null: the patch is full of rows.
function standing(q) {
  if (q.spots) return q.spots;
  const n = rows(q);
  if (!q.many || q.many >= n.n) return null;
  const key = [q.x, q.y, q.w, q.h, q.many, n.n, q.bed && JSON.stringify([q.bed.outline, q.bed.cutouts])].join();
  if (q.stand?.key === key) return q.stand.points;
  let points = [];
  if (q.bed && isShaped(q.bed)) {
    const soil = soilTest(q.bed, EDGE), all = [];
    for (let j = 0; j < n.ny; j++) for (let i = 0; i < n.nx; i++) { const x = q.x + (q.w * (i + 0.5)) / n.nx, y = q.y + (q.h * (j + 0.5)) / n.ny; if (soil(x, y)) all.push([x, y]); }
    points = Array.from({ length: q.many }, (_, i) => all[Math.floor(((i + 0.5) * all.length) / q.many)]);
  } else {
    // As many columns as give each plant about the same room both ways.
    let best = null;
    for (let nx = Math.min(n.nx, q.many); nx > 0; nx--) { const ny = Math.ceil(q.many / nx); if (ny > n.ny) break; const off = Math.abs(Math.log(q.w / nx / q.sp / (q.h / ny / q.row))) + (nx * ny - q.many) / q.many; if (!best || off < best.off) best = { nx, ny, off }; }
    for (let j = 0; j < best.ny; j++) { const here = Math.min(best.nx, q.many - j * best.nx); for (let i = 0; i < here; i++) points.push([q.x + (q.w * (i + 0.5)) / here, q.y + (q.h * (j + 0.5)) / best.ny]); }
  }
  q.stand = { key, points };
  return points;
}
const number = (q) => (q.spots ? q.spots.length : q.many || rows(q).n); // how many plants there are
const everyPlant = (q) => standing(q) || gridOf(q);
function gridOf(q) {
  const n = rows(q), soil = q.bed && isShaped(q.bed) ? soilTest(q.bed, EDGE) : () => true, points = [];
  for (let j = 0; j < n.ny; j++) for (let i = 0; i < n.nx; i++) { const x = q.x + (q.w * (i + 0.5)) / n.nx, y = q.y + (q.h * (j + 0.5)) / n.ny; if (soil(x, y)) points.push([x, y]); }
  return points;
}
// The box around plants that stand on their own.
function around(bed, q) {
  const room = inner(bed), half = Math.min(q.sp / 2, room.w / 2, room.h / 2), xs = q.spots.map((p) => p[0]), ys = q.spots.map((p) => p[1]);
  q.x = Math.max(room.x, Math.min(...xs) - half); q.y = Math.max(room.y, Math.min(...ys) - half);
  q.w = Math.max(1, Math.min(room.x + room.w, Math.max(...xs) + half) - q.x); q.h = Math.max(1, Math.min(room.y + room.h, Math.max(...ys) + half) - q.y);
}
// The roomiest spots that are left for more plants of a patch, between everything that stands there at the same time.
function roomiest(bed, q, wanted) {
  const room = inner(bed), soil = isShaped(bed) ? soilTest(bed, EDGE) : () => true, step = Math.max(5, Math.round(Math.max(room.w, room.h) / 45)), edge = (size) => Math.min(q.sp * 0.4, size / 2), spots = [];
  for (let y = room.y + edge(room.h); y <= room.y + room.h - edge(room.h) + 0.1; y += step) for (let x = room.x + edge(room.w); x <= room.x + room.w - edge(room.w) + 0.1; x += step) if (soil(x, y)) spots.push({ x: Math.round(x), y: Math.round(y), far: 9 });
  const near = (px, py, sp) => { for (const s of spots) s.far = Math.min(s.far, Math.hypot(s.x - px, s.y - py) / ((sp + q.sp) / 2)); };
  for (const o of bed.patches) if (o !== q && !o.full && crossing(o, q)) for (const [px, py] of everyPlant(o)) near(px, py, o.sp);
  for (const [px, py] of q.spots || []) near(px, py, q.sp);
  const found = [];
  while (found.length < wanted && spots.length) { const s = spots.reduce((a, b) => (b.far > a.far ? b : a)); if (s.far < 0.3) break; found.push([s.x, s.y]); near(s.x, s.y, q.sp); }
  return found;
}
const MOST_SPOTS = 100; // more plants than this stand in rows

// Give the plants of a bed a spot. A saved spot counts; the others share what is left.
export function layout(bed, patches) {
  const room = inner(bed), fit = (q) => { q.w = Math.min(q.w, room.w); q.h = Math.min(q.h, room.h); q.x = Math.max(room.x, Math.min(q.x, room.x + room.w - q.w)); q.y = Math.max(room.y, Math.min(q.y, room.y + room.h - q.h)); };
  const placed = [], open = [];
  const shaped = isShaped(bed), soil = shaped && soilTest(bed, EDGE);
  for (const q of patches) {
    q.bed = bed; q.full = false;
    if (q.area) { Object.assign(q, { x: q.area.x, y: q.area.y, w: q.area.width, h: q.area.length }); fit(q); if (q.spots) q.spots = q.spots.map(([x, y]) => [clamp(x, room.x, room.x + room.w), clamp(y, room.y, room.y + room.h)]); if (q.spots || rows(q).n) { placed.push(q); continue; } q.area = null; } // no soil there any more
    q.spots = null; open.push(q);
  }
  if (!placed.length && open.length) {
    // Side by side along the longest side; crops that follow each other may share a strip.
    const strips = [];
    for (const q of [...open].sort((a, b) => a.life.start - b.life.start)) { const free = open.length > 3 && strips.find((s) => s.every((o) => !crossing(o, q))); if (free) free.push(q); else strips.push([q]); }
    const long = room.w >= room.h, size = (long ? room.w : room.h) / strips.length;
    strips.forEach((s, i) => s.forEach((q) => Object.assign(q, long ? { x: room.x + i * size, y: room.y, w: size, h: room.h } : { x: room.x, y: room.y + i * size, w: room.w, h: size })));
    if (open.every((q) => rows(q).n)) return patches;
  }
  for (const q of open) {
    const across = q.many && Math.max(1, Math.min(q.many, Math.floor((room.w + 0.5) / q.sp)));
    const sizes = [...(q.many ? [[across * q.sp, Math.ceil(q.many / across) * q.row]] : []), [Math.max(q.sp, 60), Math.max(q.row, 50)], [q.sp, q.row], [Math.min(q.sp, 25), Math.min(q.row, 25)], [10, 10]];
    find: for (const [w, h] of sizes) {
      const o = { w: Math.min(w, room.w), h: Math.min(h, room.h), life: q.life }, step = Math.max(5, Math.round(Math.max(room.w, room.h) / 60));
      for (o.y = room.y; o.y + o.h <= room.y + room.h + 0.1; o.y += step) for (o.x = room.x; o.x + o.w <= room.x + room.w + 0.1; o.x += step) if ((!shaped || [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]].every(([i, j]) => soil(o.x + i * o.w, o.y + j * o.h))) && !placed.some((p) => crossing(p, o) && (p.spots ? p.spots.some(([x, y]) => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h) : touching(p, o)))) { Object.assign(q, { x: o.x, y: o.y, w: o.w, h: o.h }); placed.push(q); break find; }
    }
    if (!placed.includes(q)) Object.assign(q, { x: room.x, y: room.y, w: Math.min(20, room.w), h: Math.min(20, room.h), full: true });
  }
  return patches;
}

// ---------- the ground between the beds ----------

// The line of an area (closed) or of a path (flowing through its points), in cm.
function trail(c, a, to = (p) => p) {
  const p = a.points.map(to), last = p.length - 1; c.beginPath(); c.moveTo(...p[0]);
  if (!a.width) { for (const q of p.slice(1)) c.lineTo(...q); c.closePath(); return; }
  for (let i = 1; i < last; i++) c.quadraticCurveTo(...p[i], ...(i === last - 1 ? p[last] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]));
  if (last === 1) c.lineTo(...p[1]);
}

// Does this area or path lie here?
function lies(a, x, y) {
  const p = a.points;
  if (a.width) return p.slice(1).some(([u, v], i) => { const [s, t] = p[i], dx = u - s, dy = v - t, f = clamp(((x - s) * dx + (y - t) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(s + f * dx - x, t + f * dy - y) <= Math.max(a.width / 2, 12); });
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
  return inside;
}

// Slabs of 40 cm or bricks of 20 by 10 cm, with the joints in the colour below. They get larger in a very large
// garden, or they would turn into noise.
function pave(g, kind, w, h, r) {
  const brick = kind === "bricks", big = Math.max(1, Math.round(Math.max(w, h) / 1200)), a = (brick ? 20 : 40) * big, b = (brick ? 10 : 40) * big, gap = (brick ? 1.2 : 2) * big;
  const colours = brick ? ["#c98a6c", "#bd7a5d", "#d29a7b", "#b57257"] : ["#dcd9ce", "#d3d0c5", "#e3e0d6", "#cbc8be"];
  g.globalAlpha = 0.85;
  for (let row = 0, y = -60; y < h + 60; y += b, row++) {
    for (let x = -60 - (brick && row % 2 ? a / 2 : 0); x < w + 60; x += a) { g.fillStyle = colours[(r() * 4) | 0]; g.fillRect(x + gap / 2, y + gap / 2, a - gap, b - gap); }
  }
}

// Chips, stalks, pebbles or crumbs, spread over all of the ground.
function scatter(g, kind, w, h, u, r) {
  const [colours, room, alpha] = {
    soil: [["#7c5a3a", "#8f6b47", "#e3cba6"], 260, 0.4],
    wood_chips: [["#8a5f35", "#e0bd8a", "#a8764a", "#f0d6a8", "#b98a55"], 85, 0.75],
    straw: [["#b8953f", "#f7e9b4", "#cfae55", "#fff4c9"], 110, 0.7],
    gravel: [["#9d988c", "#efece3", "#b8b2a4", "#8a8578", "#dcd2bd"], 75, 0.7],
  }[kind];
  const n = Math.min(9000, ((w + 80) * (h + 80)) / (room * u * u));
  g.lineCap = "round"; g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const x = r() * (w + 80) - 40, y = r() * (h + 80) - 40, turn = r() * Math.PI;
    g.fillStyle = g.strokeStyle = colours[(r() * colours.length) | 0]; g.beginPath();
    if (kind === "straw") { const l = (6 + r() * 9) * u; g.lineWidth = 0.9 * u; g.moveTo(x, y); g.lineTo(x + Math.cos(turn) * l, y + Math.sin(turn) * l); g.stroke(); continue; }
    if (kind === "wood_chips") g.ellipse(x, y, (2.6 + r() * 3) * u, (1 + r() * 1.1) * u, turn, 0, 7);
    else if (kind === "gravel") g.ellipse(x, y, (1.5 + r() * 2) * u, (1.2 + r() * 1.3) * u, turn, 0, 7);
    else g.arc(x, y, (0.6 + r() * 1.6) * u, 0, 7);
    g.fill();
  }
}

// ---------- the element ----------

const canvasOf = (w, h) => { const o = document.createElement("canvas"); o.width = Math.max(1, Math.ceil(w)); o.height = Math.max(1, Math.ceil(h)); return o; };
const el = (tag, props = {}, ...children) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v); e.append(...children.filter((c) => c != null)); return e; };
const clamp = (v, a, z) => Math.max(a, Math.min(z, v));

const CSS = `
:host { display: block; --gv-ink: #1b2f22; --gv-soft: #53665a; --gv-bg: #fffdf6; --gv-line: #d5dfcf; --gv-tint: #eaf3df; --gv-green: #2f7a35; --gv-bad: #b3341d; color: var(--gv-ink); }
:host([dark]) { --gv-ink: #eaf3e2; --gv-soft: #a9bfae; --gv-bg: #23301f; --gv-line: #41543a; --gv-tint: #2a3a25; --gv-green: #9ad67a; --gv-bad: #ff9c86; }
[hidden] { display: none !important; }
#stage { position: relative; border-radius: 16px; overflow: hidden; background: #fbf6e9; }
canvas { display: block; width: 100%; height: 400px; max-height: var(--gv-height, max(320px, min(66vh, 620px))); touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
button { font: inherit; font-weight: 700; min-height: 40px; padding: 0 14px; border-radius: 20px; border: 1px solid var(--gv-line); background: var(--gv-bg); color: var(--gv-ink); cursor: pointer; }
button:focus-visible, input:focus-visible, select:focus-visible { outline: 3px solid #ffc93c; outline-offset: 2px; }
button:disabled { opacity: 0.45; cursor: default; }
button[aria-pressed="true"] { background: #14432f; border-color: #14432f; color: #fff; }
.bar, .chips { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.bar { margin-bottom: 10px; }
.seg { display: flex; margin-inline-start: auto; }
.seg button:first-child { border-radius: 20px 0 0 20px; }
.seg button:last-child { border-radius: 0 20px 20px 0; border-inline-start: 0; }
#time { margin-top: 10px; padding: 8px 14px 10px; border-radius: 16px; background: var(--gv-tint); }
#time .bar { margin: 0; justify-content: space-between; }
output { font-weight: 800; font-size: 1.1rem; }
input[type="range"] { width: 100%; height: 30px; margin: 0; accent-color: var(--gv-green); }
#ticks { display: flex; font-size: 13px; color: var(--gv-soft); }
#ticks span { flex: 1; overflow: hidden; }
#ground { margin-top: 10px; }
#ground label { flex-wrap: wrap; font-weight: 700; }
.tint { width: 20px; height: 20px; border-radius: 50%; border: 1px solid #5b463266; flex: none; }
select { font: inherit; min-height: 40px; padding: 0 10px; border-radius: 20px; border: 1px solid var(--gv-line); background: var(--gv-bg); color: var(--gv-ink); }
#info { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
#info p { margin: 0; }
#info b.name { font-size: 1.1rem; }
.soft { color: var(--gv-soft); font-size: 0.9rem; }
.quiet { background: none; }
.chips > b { flex-basis: 100%; }
.form { display: inline-flex; align-items: center; gap: 8px; }
#play { padding: 0 12px; line-height: 0; }
.good { color: var(--gv-green); font-weight: 700; }
.bad { color: var(--gv-bad); font-weight: 700; }
.wait { margin: 0; padding: 8px 12px; border-radius: 12px; background: #fdeccd; color: #6d4506; }
:host([dark]) .wait { background: #45391f; color: #f4cd85; }
:host([fill]) { display: flex; flex-direction: column; height: 100%; min-height: 0; }
:host([fill]) #stage { flex: 1; min-height: 160px; }
:host([fill]) canvas { position: absolute; inset: 0; height: 100%; max-height: none; }
:host([fill]) #info[data-shape] { height: 210px; }
:host([fill]) #info[data-lay] { height: 270px; }
:host([fill]) #info { height: 150px; overflow-y: auto; flex: none; }
.chips small { font-weight: 400; color: var(--gv-soft); margin-inline-start: 6px; }
`;

export class MoestuinGardenView extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style>
      <div class="bar"><button id="back"></button><button id="undo"></button><button id="screen"></button><div class="seg" role="group"><button id="v0"></button><button id="v1"></button></div></div>
      <div id="stage"><canvas role="img"></canvas></div>
      <div id="time"><div class="bar"><output></output><span class="chips"><button id="now"></button><button id="play"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor"/></svg></button></span></div><input id="when" type="range" min="0" step="1"><div id="ticks" aria-hidden="true"></div></div>
      <div id="ground" class="chips" hidden><label class="form"><span></span><select></select></label><button></button></div>
      <div id="info" aria-live="polite"></div>`;
    this._el = (q) => root.querySelector(q);
    this._cv = root.querySelector("canvas");
    this._c = this._cv.getContext("2d");
    Object.assign(this, { _beds: [], _size: { width: 700, length: 450 }, _bed: null, _plant: null, _spot: null, _view: 0, _tilt: 0, _moving: false, _drag: null, _hist: [], _msg: "", _shaping: false, _hole: null, _corner: null, _pen: null, _laying: false, _line: null, _part: null, _brush: "wood_chips", _lane: true, _wide: 40, _store: new Map(), _cam: null, _W: 0, _H: 0, _dpr: 1, _raf: 0, _last: 0, _timer: 0, _lang: "nl", _day: null, _today: 0 });
    this._still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._bind();
  }

  connectedCallback() {
    this._ro = new ResizeObserver(() => this._fit());
    this._ro.observe(this._cv);
    this._fit();
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    clearTimeout(this._hold);
    this._stop();
  }

  set looks(value) { this._looks = value; this._store.clear(); if (this._data) this.data = this._data; }

  /** {language, dark, today, size, surface, beds, plants, bed, full}. With `full` (true or false) there is a full screen
   *  button, with `surface` (one of SURFACES, or null for grass) and `areas` the user can choose and draw the ground. */
  set data(data) {
    this._data = data;
    if (data.look || (this._laying && data.bed)) { this._moving = false; this._calm(); } // someone who may only look cannot move anything
    if (this._drag?.on) return; // never pull a patch from under someone's finger
    this._lang = TEXT[data.language] ? data.language : "en";
    this.toggleAttribute("dark", Boolean(data.dark));
    this.toggleAttribute("fill", Boolean(data.full));
    const today = dayOf(data.today);
    if (today !== this._today) {
      this._today = today;
      // From October on the drawing runs through to the end of next year, so the coming season is in view.
      const month = monthOf(today), year = yearOf(today);
      this._from = month >= 10 ? at(year, 10) : at(year, 1);
      this._to = month >= 10 ? at(year + 2, 1) - 1 : at(year + 1, 1) - 1;
      this._day = this._day === null ? today : clamp(this._day, this._from, this._to);
    }
    this._size = data.size;
    this._beds = data.beds.map((b) => {
      const patches = data.plants.filter((p) => p.bed_id === b.id).map((p) => {
        const look = this._looks?.[p.crop_id] || this._looks?.[p.icon], sp = Math.max(1, p.spacing || 30), k = describe(look, sp);
        return { id: p.id, plant: p, area: p.area, spots: p.area && p.spots?.length ? p.spots.map((s) => [...s]) : null, many: p.count || null, sp, row: Math.max(1, p.row || sp), k, key: look ? p.crop_id || p.icon : `?${sp}`, life: lifeOf(p, k, today) };
      });
      const bed = { ...b, patches };
      layout(bed, patches);
      // The number was changed somewhere else: the last ones go, or new ones get the roomiest spots.
      for (const q of patches) if (q.spots && q.many && q.many !== q.spots.length) { q.spots = q.many < q.spots.length ? q.spots.slice(0, q.many) : [...q.spots, ...roomiest(bed, q, Math.min(q.many, MOST_SPOTS) - q.spots.length)]; around(bed, q); }
      return bed;
    });
    if (data.bed !== undefined && data.bed !== this._bed) { this._bed = data.bed; this._plant = null; this._msg = ""; this._calm(); }
    if (this._bed && !this._beds.some((b) => b.id === this._bed)) this._bed = null;
    if (!this._patch()) this._plant = null;
    if (!(this._spot < this._patch()?.spots?.length)) this._spot = null;
    if (this._shaping && !canCut(this._open() || { location: "pot" })) this._calm();
    if (this._hole !== null && !cutoutsOf(this._open() || {})[this._hole]) this._hole = null;
    if (this._corner !== null && !(this._corner < this._corners().length)) this._corner = null;
    if (this.isConnected) this._fit();
    this._ui();
  }

  /** Show another day (YYYY-MM-DD). */
  set date(iso) { this._day = clamp(dayOf(iso), this._from, this._to); this._ui(); }

  /** True while a bed or patch is being dragged: do not move the element then. */
  get dragging() { return Boolean(this._drag); }

  get _t() { return TEXT[this._lang]; }
  _open() { return this._beds.find((b) => b.id === this._bed) || null; }
  _patch() { return this._open()?.patches.find((q) => q.id === this._plant) || null; }
  _state(q, day = this._day) { return stateAt(q.life, q.k, q.plant, day, this._data?.south); }
  // Plants of the open bed that are not there on this day (still to come, or finished). They are drawn as an empty
  // spot, so a plant that was just added can always be found. Spots that another plant has now are left out.
  _absent(b) {
    const here = b.patches.filter((q) => this._state(q)), taken = [...here];
    return b.patches.filter((q) => {
      if (here.includes(q) || (q !== this._patch() && !q.spots && taken.some((o) => !o.spots && touching({ ...o, x: o.x + 0.5, y: o.y + 0.5, w: o.w - 1, h: o.h - 1 }, q)))) return false;
      taken.push(q);
      return true;
    });
  }
  _fire(name, detail) { this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true })); }

  // ---------- camera ----------

  get _ky() { return 1 - 0.4 * this._tilt; }
  get _kz() { return 0.85 * this._tilt; }
  _X(x) { return (x - this._cam.x) * this._cam.s + this._W / 2; }
  _Y(y, z = 0) { return ((y - this._cam.y) * this._ky - z * this._kz) * this._cam.s + this._H / 2; }
  _back(sx, sy, z = 0) { return [(sx - this._W / 2) / this._cam.s + this._cam.x, ((sy - this._H / 2) / this._cam.s + z * this._kz) / this._ky + this._cam.y]; }

  // Width and length of what is drawn, in cm.
  _extent() { return this._drag?.extent || [Math.max(this._size.width, ...this._beds.map((e) => e.x + e.width)), Math.max(this._size.length, ...this._beds.map((e) => e.y + e.length))]; }
  _tall(e) { return e.location === "greenhouse" ? 195 : Math.max(40, ...e.patches.map((q) => q.k.h * 0.9 + rim(e))); }
  // How far plants and glass stick out above the back of the garden at an angle (a = how flat the ground lies).
  _headroom(a) { return Math.max(0, ...this._beds.map((e) => this._tall(e) * 0.85 - e.y * a)); }

  _target() {
    if (this._drag?.still) return this._drag.still; // the bed changes size under your finger: keep the view
    const b = this._open(), t = this._view, a = 1 - 0.4 * t, r = b ? [b.x, b.y, b.width, b.length] : [0, 0, ...this._extent()];
    const up = t * (b ? this._tall(b) * 0.85 : this._headroom(a));
    const pad = !b ? 26 : this._pen ? Math.max(60, Math.max(b.width, b.length) * 0.3) : this._shaping ? 60 : 22, h = r[3] * a + up + pad * 2, s = Math.min(this._W / (r[2] + pad * 2), (this._H - 34) / h, 4.2);
    return { x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 - (up / 2 - 12 / s) / a, s: Math.max(0.02, s) };
  }

  _fit() {
    // As tall as the garden needs at this width, from above and at an angle.
    const wide = this._cv.clientWidth, [w, h] = this._extent();
    const need = Math.round(Math.max(280, (Math.max(h, h * 0.6 + this._headroom(0.6)) + 52) * Math.min(4.2, wide / (w + 52)) + 34));
    const height = this.hasAttribute("fill") ? "" : `${need}px`; // on a full screen it takes what there is
    if (wide && this._cv.style.height !== height) this._cv.style.height = height;
    const r = this._cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this._cam && r.width === this._W && r.height === this._H && dpr === this._dpr) return this._kick(); // put back after a redraw of the card
    this._dpr = dpr;
    this._W = r.width; this._H = r.height;
    this._cv.width = Math.round(r.width * this._dpr); this._cv.height = Math.round(r.height * this._dpr);
    this._cam = this._target(); this._tilt = this._view;
    this._draw();
  }

  _kick() { if (!this._raf && this.isConnected) { this._last = 0; this._raf = requestAnimationFrame((n) => this._frame(n)); } }

  _frame(now) {
    this._raf = 0;
    if (!this._cam || !this._W) return;
    const t = this._target(), f = this._still || !this._last ? (this._still ? 1 : 0.12) : 1 - Math.exp(-Math.min(120, now - this._last) / 110);
    this._last = now;
    let m = Math.abs(this._view - this._tilt);
    this._tilt += (this._view - this._tilt) * f;
    for (const i of ["x", "y", "s"]) { const d = t[i] - this._cam[i]; this._cam[i] += d * f; m += Math.abs(d) / (i === "s" ? 1 : 100); }
    if (m < 0.004) { this._cam = t; this._tilt = this._view; }
    this._draw();
    if (m >= 0.004) this._raf = requestAnimationFrame((n) => this._frame(n));
  }

  // ---------- painting ----------

  _memo(key, make) {
    if (!this._store.has(key)) { if (this._store.size > 500) this._store.clear(); this._store.set(key, make()); }
    return this._store.get(key);
  }

  _grain() {
    return this._memo("grain", () => { const o = canvasOf(256, 256), g = o.getContext("2d"), d = g.createImageData(256, 256), r = rng(5); for (let i = 0; i < d.data.length; i += 4) { const v = 214 + r() * 41; d.data[i] = v; d.data[i + 1] = v; d.data[i + 2] = v - 6; d.data[i + 3] = 70; } g.putImageData(d, 0, 0); return o; });
  }

  // A sheet of one surface, as large as the garden with a margin of 60 cm.
  _sheet(kind, w, h, S, u) {
    const m = seasonOf(this._day, this._data?.south), base = kind !== "grass" ? JOINTS[kind] || TINTS[kind] : m < 3 || m > 11 ? "#c3cc9c" : m < 5 ? "#b9cd8e" : m < 9 ? TINTS.grass : m < 11 ? "#b5c477" : "#c0c48a";
    return this._memo(`sheet${kind}${w}x${h}${base}`, () => {
      const o = canvasOf((w + 120) * S, (h + 120) * S), g = o.getContext("2d"), r = rng(9), paved = Boolean(JOINTS[kind]), dark = kind === "grass" ? "#4f8a3c" : "#5d4630";
      g.scale(S, S); g.translate(60, 60); g.fillStyle = base; g.globalAlpha = kind === "grass" ? 0.75 : 0.9; g.fillRect(-60, -60, w + 120, h + 120);
      if (paved) pave(g, kind, w, h, r);
      for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, R = (25 + r() * 80) * u, q = g.createRadialGradient(x, y, 0, x, y, R), col = r() < 0.5 ? "#fdfbe0" : mix(base, dark, 0.55); q.addColorStop(0, col); q.addColorStop(0.8, col); q.addColorStop(1, `${col}00`); g.globalAlpha = 0.1; g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
      if (kind === "grass") {
        g.globalAlpha = 0.45; g.strokeStyle = "#4d7a35"; g.lineWidth = 0.8 * u;
        for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h; g.beginPath(); for (const d of [-2.4, 0, 2.4]) { g.moveTo(x + d * 0.4 * u, y); g.lineTo(x + d * u, y - (4 + r() * 3) * u); } g.stroke(); }
      } else if (!paved) scatter(g, kind, w, h, u, r);
      return o;
    });
  }

  // The open ground: one surface with a loose edge, and on top the areas and paths that were drawn.
  _ground(w, h) {
    const S = Math.min(1.6, 1500 / Math.max(w, h)), u = Math.max(1, Math.max(w, h) / 760), all = this._surfaceNow(), areas = this._areas();
    const sheet = (kind) => this._sheet(kind, w, h, S, u), key = JSON.stringify([w, h, all, areas, seasonOf(this._day, this._data?.south)]);
    if (this._laid?.key === key) return this._laid.o;
    const o = canvasOf((w + 120) * S, (h + 120) * S), g = o.getContext("2d"), r = rng(9), p = [], line = (kind) => (kind === "grass" ? "#5d8a3e" : mix(TINTS[kind], "#4a3520", 0.6));
    // Lay a sheet, cut to what `draw` paints.
    const lay = (kind, draw) => { const cut = canvasOf(o.width, o.height), k = cut.getContext("2d"); k.scale(S, S); k.translate(60, 60); draw(k); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = "source-in"; k.drawImage(sheet(kind), 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(cut, 0, 0); g.restore(); };
    g.scale(S, S); g.translate(60, 60); g.lineJoin = g.lineCap = "round";
    for (let i = 0; i < 80; i++) { const t = (i / 80) * 4, k = t | 0, f = t - k, j = r() * 20; p.push(k === 0 ? [f * w, -22 - j] : k === 1 ? [w + 22 + j, f * h] : k === 2 ? [(1 - f) * w, h + 22 + j] : [-22 - j, (1 - f) * h]); }
    lay(all, (k) => { smooth(k, p); k.fill(); });
    g.globalAlpha = 0.35; g.strokeStyle = line(all); g.lineWidth = 2; smooth(g, p); g.stroke();
    for (const a of areas) {
      const trace = (k) => { trail(k, a); if (a.width) { k.lineWidth = a.width; k.lineCap = k.lineJoin = "round"; k.stroke(); } else k.fill(); };
      // Take away what was there, so that thin paint does not show the surface below.
      g.save(); g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1; trace(g); g.restore();
      lay(a.surface, trace);
      g.globalAlpha = 0.45; g.strokeStyle = line(a.surface); g.lineWidth = 1.6 * u;
      if (!a.width) { trail(g, a); g.stroke(); continue; }
      // The two sides of a path: a wider line with the path itself cut out of it.
      const rim = canvasOf(o.width, o.height), k = rim.getContext("2d"); k.scale(S, S); k.translate(60, 60); k.lineCap = k.lineJoin = "round"; k.strokeStyle = line(a.surface);
      trail(k, a); k.lineWidth = a.width + 1.5 * u; k.stroke(); k.globalCompositeOperation = "destination-out"; k.lineWidth = a.width - 1.5 * u; k.stroke();
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(rim, 0, 0); g.restore();
    }
    this._laid = { key, o };
    return o;
  }

  _surfaceNow() { return SURFACES.includes(this._data?.surface) ? this._data.surface : "grass"; }
  _areas() { return (this._data?.areas || []).filter((a) => SURFACES.includes(a.surface) && a.points?.length > (a.width ? 1 : 2)); }

  _soil(w, h) {
    return this._memo(`soil${w}x${h}`, () => {
      const S = Math.min(2, 1200 / Math.max(w, h)), o = canvasOf(w * S, h * S), g = o.getContext("2d"), r = rng(w * 7 + h), n = Math.min(4000, w * h);
      g.scale(S, S); g.fillStyle = "#a27a55"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < Math.min(300, (w * h) / 500); i++) { g.globalAlpha = 0.13; g.fillStyle = r() < 0.55 ? "#6d4a2e" : "#d9b78d"; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 26, 6 + r() * 16, r() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < Math.min(n, (w * h) / 45); i++) { g.globalAlpha = 0.4; g.fillStyle = r() < 0.7 ? "#5d3f27" : "#ecd3ac"; g.beginPath(); g.arc(r() * w, r() * h, 0.3 + r() * 0.8, 0, 7); g.fill(); }
      g.globalAlpha = 0.25; g.strokeStyle = "#4b301b"; g.lineWidth = 9; g.strokeRect(0, 0, w, h); return o;
    });
  }

  _sprite(q, st, i) {
    const up = this._tilt > 0.5, stage = Math.round(st.g * 9), va = i % 3, k = q.k;
    // One picture per size step, sharp enough for the zoom level we are heading for.
    const want = Math.min(this._target().s * this._dpr, 900 / Math.max(k.d * 1.5, up ? k.h * 1.35 : 1)), sc = 2 ** (Math.round(Math.log2(want) * 2) / 2);
    return this._memo(`${q.key}|${stage}|${st.ripe}|${st.open}|${up}|${va}|${sc}`, () => {
      const w = k.d * 1.5 + 10, h = up ? k.h * 1.35 + 14 : w, o = canvasOf(w * sc, h * sc), g = o.getContext("2d"), base = up ? h - Math.min(9, k.d * 0.3 + 3) : h / 2;
      g.scale(sc, sc); g.translate(w / 2, base); g.lineJoin = "round";
      let seed = va * 97; for (const ch of q.key) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
      (up ? paintSide : paintTop)(g, k, stage / 9, st.ripe, st.open, rng(seed), Math.max(0.28, 0.8 / sc));
      return { o, w, h, base };
    });
  }

  _poly(pts, fill, a = 1, line = null, lw = 1, la = 1) {
    const c = this._c; c.beginPath(); pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](this._X(p[0]), this._Y(p[1], p[2] || 0))); c.closePath();
    if (fill) { c.globalAlpha = a; c.fillStyle = fill; c.fill(); } if (line) { c.globalAlpha = la; c.strokeStyle = line; c.lineWidth = lw; c.stroke(); } c.globalAlpha = 1;
  }

  _drawBed(b) {
    const c = this._c, { x, y, width: w, length: h } = b, s = this._cam.s, ky = this._ky, tilt = this._tilt, on = b.id === this._bed, pot = b.location === "pot", glass = b.location === "greenhouse" || b.location === "cold_frame";
    if (this._X(x + w) < -80 || this._X(x) > this._W + 80 || this._Y(y + h) < -40 || this._Y(y) > this._H + 260 * s) return;
    const z = pot ? Math.min(34, w * 0.6) : rim(b), deep = z / BOX, T = Math.min(EDGE, w / 8, h / 8), ink = Math.max(1, s * 0.55), box = (px, py, pw, ph, pz) => [[px, py, pz], [px + pw, py, pz], [px + pw, py + ph, pz], [px, py + ph, pz]];
    const edge = this._drag?.bed === b.id && this._drag.bad ? "#c22f17" : b.warn ? "#d0603a" : INK, bold = edge === INK ? ink : Math.max(3, ink * 2);
    if (pot) {
      const cx = this._X(x + w / 2), rx = (w / 2) * s, cy = this._Y(y + h / 2, z), ry = (h / 2) * s * ky, by = this._Y(y + h / 2, 0);
      c.globalAlpha = 0.2; c.fillStyle = "#3a3a20"; c.beginPath(); c.ellipse(cx + 8 * s, by + 6 * s, rx, ry, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      if (tilt > 0.02) { c.beginPath(); c.moveTo(cx - rx, cy); c.lineTo(cx - rx * 0.72, by); c.ellipse(cx, by, rx * 0.72, ry * 0.72, 0, Math.PI, 0, true); c.lineTo(cx + rx, cy); c.closePath(); wash(c, "#c8714a", cx + rx, by, cx - rx, cy, ink); }
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); wash(c, "#d5835b", cx + rx, cy + ry, cx - rx, cy - ry, bold);
      c.save(); c.beginPath(); c.ellipse(cx, cy, rx * 0.84, ry * 0.84, 0, 0, 7); c.clip(); c.drawImage(this._soil(60, 60), cx - rx, cy - ry, rx * 2, ry * 2); c.restore();
    } else if (isShaped(b)) {
      if (glass) this._glass(b, 0);
      this._shapedBed(b, z, ink, edge, bold);
    } else {
      this._poly(box(x + 4 + 3 * deep, y + 4 + 3 * deep, w + 3, h + 3, 0), "#3a3a20", 0.2);
      if (glass) this._glass(b, 0);
      if (tilt > 0.02) {
        this._poly([[x, y + h, z], [x + w, y + h, z], [x + w, y + h, 0], [x, y + h, 0]], "#b98c5c", 1, edge, bold, 0.8); this._poly([[x, y + h, z / 2], [x + w, y + h, z / 2], [x + w, y + h, 0], [x, y + h, 0]], "#8d6238", 0.22, INK, ink * 0.6, 0.5);
        const step = Math.max(40, w / 30); for (let gx = x + step * 0.6; gx + 20 < x + w; gx += step) this._poly([[gx, y + h, z * 0.75], [gx + 20, y + h, z * 0.72]], null, 0, "#7a5531", ink * 0.6, 0.5);
        for (let gz = BOX; gz < z - 5; gz += BOX) this._poly([[x, y + h, gz], [x + w, y + h, gz]], null, 0, INK, ink * 0.8, 0.6); // the planks of a raised bed
      }
      this._poly(box(x, y, w, h, z), "#cfa671", 1, edge, bold, 0.85); c.drawImage(this._soil(w, h), this._X(x + T), this._Y(y + T, z), (w - 2 * T) * s, (h - 2 * T) * s * ky); this._poly(box(x + T, y + T, w - 2 * T, h - 2 * T, z), null, 0, INK, ink * 0.8, 0.7);
      for (const [a, d] of [[0, 0], [w, 0], [w, h], [0, h]]) this._poly([[x + a, y + d, z], [x + a + (a ? -T : T), y + d + (d ? -T : T), z]], null, 0, INK, ink * 0.7, 0.6);
    }
    const here = b.patches.map((q) => [q, this._state(q)]).filter((e) => e[1]), focus = on ? this._patch() : null, shaped = isShaped(b), soil = shaped && soilTest(b, EDGE);
    c.save(); if (on && shaped) this._clipSoil(b, z); // a patch may stick out over the edge: that part stays empty
    if (on && !pot) for (const [q] of here) {
      const sel = q === focus, tie = !sel && focus ? this._tie(focus, q) : 0, col = sel ? (this._drag?.bad ? "#c22f17" : "#fff3c4") : tie > 0 ? "#d6f59a" : tie < 0 ? "#ff8a70" : "#f6e6c6";
      if (q.spots) { this._rings(b, q, z, col, sel || tie ? 0.34 : 0.08, !sel); continue; }
      c.setLineDash(sel ? [] : [6, 5]); this._poly(box(x + q.x + 1, y + q.y + 1, q.w - 2, q.h - 2, z), col, sel || tie ? 0.34 : 0.08, col, sel ? 3 : 1.6, 0.95); c.setLineDash([]);
    }
    if (on && !pot) for (const q of this._absent(b)) {
      const sel = q.id === this._plant, col = sel ? (this._drag?.bad ? "#c22f17" : "#fff3c4") : "#f6e6c6";
      if (q.spots) { this._rings(b, q, z, col, sel ? 0.34 : 0.14, true); continue; }
      c.setLineDash([3, 5]); this._poly(box(x + q.x + 1, y + q.y + 1, q.w - 2, q.h - 2, z), col, sel ? 0.34 : 0.14, col, sel ? 3 : 1.6, 0.7); c.setLineDash([]);
    }
    c.restore();
    if (focus && shaped && !focus.spots && !this._shaping) this._poly(box(x + focus.x + 1, y + focus.y + 1, focus.w - 2, focus.h - 2, z), null, 0, this._drag?.bad ? "#c22f17" : "#fff3c4", 3, 0.9);
    const list = [];
    for (const [q, st] of here) {
      const own = standing(q);
      if (own) {
        const thin = Math.ceil(own.length / 700);
        if (st.seed && !shaped && !q.spots) for (const py of new Set(own.map((p) => p[1]))) this._poly([[x + q.x + 3, y + py, z], [x + q.x + q.w - 3, y + py, z]], null, 0, "#5a3b22", Math.max(2, 3 * s), 0.4);
        own.forEach(([px, py], m) => {
          if (m % thin) return;
          if (st.seed) { c.fillStyle = "#f3e2b8"; c.beginPath(); c.arc(this._X(x + px), this._Y(y + py, z), Math.max(1, s * 0.9), 0, 7); c.fill(); } else list.push([q, st, m, x + px, y + py]);
        });
        continue;
      }
      const n = rows(q); let nx = n.nx, ny = n.ny; while (nx * ny > 700) { nx = Math.ceil(nx / 2); ny = Math.ceil(ny / (ny > 6 ? 2 : 1)); } // very full patches are drawn a little thinner
      const dx = q.w / nx, dy = q.h / ny;
      for (let j = 0; j < ny; j++) {
        const py = y + q.y + dy * (j + 0.5); if (st.seed && !shaped) this._poly([[x + q.x + 3, py, z], [x + q.x + q.w - 3, py, z]], null, 0, "#5a3b22", Math.max(2, 3 * s), 0.4);
        for (let i = 0; i < nx; i++) {
          if (shaped && !soil(q.x + dx * (i + 0.5), q.y + dy * (j + 0.5))) continue;
          const m = i + j * nx, px = x + q.x + dx * (i + 0.5) + Math.sin(m * 12.9 + q.x) * q.sp * 0.05;
          if (st.seed) { c.fillStyle = "#f3e2b8"; c.beginPath(); c.arc(this._X(px), this._Y(py, z), Math.max(1, s * 0.9), 0, 7); c.fill(); } else list.push([q, st, m, px, py + Math.sin(m * 7.7) * q.sp * 0.04]);
        }
      }
    }
    list.sort((a, e) => a[4] - e[4] || a[2] - e[2]);
    c.fillStyle = "#3d2814";
    for (const [q, st, , px, py] of list) { const R = q.k.d * 0.5 * (0.16 + 0.84 * st.g); c.globalAlpha = q.sp < 12 ? 0.07 : 0.2; c.beginPath(); c.ellipse(this._X(px + R * 0.16), this._Y(py + R * 0.16, z), R * s, R * s * ky * (tilt > 0.5 ? 0.7 : 1), 0, 0, 7); c.fill(); }
    const v = tilt > 0.5 ? 0.85 : 1;
    for (const [q, st, m, px, py] of list) { const p = this._sprite(q, st, m); c.globalAlpha = focus && focus !== q ? 0.8 : 1; c.drawImage(p.o, this._X(px) - (p.w / 2) * s, this._Y(py, z) - p.base * s * v, p.w * s, p.h * s * v); }
    c.globalAlpha = 1; if (glass) this._glass(b, 1);
  }

  // A ring around every plant that stands on its own.
  _rings(b, q, z, col, a, dashed) {
    const c = this._c, R = Math.max(6, q.sp * 0.42) * this._cam.s;
    q.spots.forEach(([x, y], i) => {
      const on = q.id === this._plant && i === this._spot;
      c.setLineDash(dashed ? [4, 5] : []); c.beginPath(); c.ellipse(this._X(b.x + x), this._Y(b.y + y, z), R, R * this._ky, 0, 0, 7);
      c.globalAlpha = a; c.fillStyle = col; c.fill(); c.globalAlpha = 0.95; c.strokeStyle = on && !this._drag?.bad ? "#ffc93c" : col; c.lineWidth = on ? 4 : dashed ? 1.6 : 2.5; c.stroke();
    });
    c.setLineDash([]); c.globalAlpha = 1;
  }

  _path(points, z) { const c = this._c; points.forEach((p, i) => c[i ? "lineTo" : "moveTo"](this._X(p[0]), this._Y(p[1], z))); c.closePath(); }

  // The outline and the holes of a bed, in cm in the garden.
  _lines(b) { const lay = (points) => points.map(([x, y]) => [x + b.x, y + b.y]); return { around: lay(corners(b)), holes: cutoutsOf(b).map((o) => lay(holeCorners(o))) }; }

  // Paint only where there is soil. Each hole is a clip of its own, so holes may overlap.
  _clipSoil(b, z, { around, holes } = this._lines(b)) {
    const c = this._c; c.beginPath(); this._path(around, z); c.clip();
    for (const hole of holes) { c.beginPath(); c.rect(-10, -10, this._W + 20, this._H + 20); this._path(hole, z); c.clip("evenodd"); }
  }

  // A bed that is not a plain rectangle: the ground in the holes, the sides you can see, and the soil on top.
  _shapedBed(b, z, ink, edge, bold) {
    const c = this._c, s = this._cam.s, ky = this._ky, deep = z / BOX, lines = this._lines(b), { around, holes } = lines, T = Math.min(EDGE, b.width / 8, b.length / 8);
    const shift = (points, d) => points.map((p) => [p[0] + d, p[1] + d]);
    this._poly(shift(around, 4 + 3 * deep), "#3a3a20", 0.2);
    c.save(); c.beginPath(); this._path(around, 0); c.clip(); // a hole may stick out of the bed
    for (const hole of holes) { this._poly(hole, "#ddcfab", 1); this._poly(hole, null, 0, "#8d7a55", ink, 0.5); }
    c.restore();
    if (this._tilt > 0.02) {
      const walls = [], soil = soilTest(b), step = Math.max(0.5, Math.max(b.width, b.length) / 150);
      const wall = (points) => points.forEach((p, i) => {
        const q = points[(i + 1) % points.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (Math.abs(q[0] - p[0]) < 0.01) return;
        // Soil just behind this side and none before it: you look against the plank. Holes may open a part of it.
        const n = Math.max(1, Math.min(60, Math.ceil(long / 6))), at = (k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
        let from = null;
        for (let k = 0; k <= n; k++) {
          const [mx, my] = at(k + 0.5), seen = k < n && soil(mx - b.x, my - b.y - step) && !soil(mx - b.x, my - b.y + step);
          if (seen && from === null) from = k;
          if (!seen && from !== null) { walls.push([at(from), at(k)]); from = null; }
        }
      });
      wall(around); holes.forEach(wall);
      walls.sort((p, q) => p[0][1] + p[1][1] - q[0][1] - q[1][1]);
      for (const [p, q] of walls) {
        const face = (top, low) => [[...p, top], [...q, top], [...q, low], [...p, low]];
        this._poly(face(z, 0), "#b98c5c", 1, "#b98c5c", 1); this._poly(face(z / 2, 0), "#8d6238", 0.22);
        for (let gz = BOX; gz < z - 5; gz += BOX) this._poly([[...p, gz], [...q, gz]], null, 0, INK, ink * 0.8, 0.6);
        this._poly([[...p, 0], [...q, 0]], null, 0, edge, bold, 0.8);
      }
    }
    c.save(); this._clipSoil(b, z, lines);
    const x = this._X(b.x), y = this._Y(b.y, z), w = b.width * s, h = b.length * s * ky;
    c.drawImage(this._soil(b.width, b.length), x, y, w, h);
    // The plank: a line along the edge, of which the clip only leaves the inner half.
    c.lineJoin = "miter";
    for (const [width, col, a] of [[T + 0.8 / s, INK, 0.55], [T, "#cfa671", 1]]) {
      c.save(); c.translate(x, y); c.scale(s, s * ky); c.beginPath();
      for (const points of [around, ...holes]) { points.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0] - b.x, p[1] - b.y)); c.closePath(); }
      c.lineWidth = 2 * width; c.strokeStyle = col; c.globalAlpha = a; c.stroke(); c.restore();
    }
    for (const points of [around, ...holes]) this._poly(points.map((p) => [...p, z]), null, 0, edge, bold * 2, 0.85);
    c.restore();
  }

  // The dots and lines to change the shape with.
  _shapeTools(b) {
    const c = this._c, z = rim(b), bad = this._drag?.bad, dot = (x, y, r, fill, line = "#2b2300") => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); c.strokeStyle = line; c.lineWidth = 1.5; c.stroke(); };
    if (this._pen) {
      if (this._pen.length > 1) { c.beginPath(); this._pen.forEach((p, i) => c[i ? "lineTo" : "moveTo"](this._X(p[0]), this._Y(p[1], z))); c.lineJoin = c.lineCap = "round"; c.strokeStyle = "#2b2300"; c.lineWidth = 7; c.stroke(); c.strokeStyle = "#ffc93c"; c.lineWidth = 4; c.stroke(); }
      return;
    }
    cutoutsOf(b).forEach((o, i) => {
      const on = i === this._hole; if (!on) c.setLineDash([6, 5]);
      this._poly(holeCorners(o).map(([x, y]) => [x + b.x, y + b.y, z]), on ? "#fff3c4" : null, 0.3, on && bad ? "#c22f17" : on ? "#ffc93c" : "#fffdf4", on ? 3 : 2, 1); c.setLineDash([]);
      if (on) dot(this._X(b.x + o.x + o.width), this._Y(b.y + o.y + o.length, z), 9, "#ffc93c");
    });
    const points = this._corners(); if (!points.length) return;
    this._poly(points.map((p) => [...p, z]), null, 0, bad ? "#c22f17" : "#ffc93c", 2.5, 1);
    if (points.length < MOST_CORNERS) for (const [x, y] of this._middles(points)) dot(this._X(x), this._Y(y, z), 6, "#ffffff");
    points.forEach(([x, y], i) => dot(this._X(x), this._Y(y, z), i === this._corner ? 11 : 9, i === this._corner ? "#e08a00" : "#ffc93c"));
  }

  // Corners that can be dragged, in cm in the garden. A round bed has none, a rectangle has four.
  _corners() { const b = this._open(); return b && canShape(b) && b.outline !== "round" ? corners(b).map(([x, y]) => [x + b.x, y + b.y]) : []; }
  _middles(points) { return points.map((p, i) => { const q = points[(i + 1) % points.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }); }

  // Panes of a greenhouse, or the low lid of a cold frame.
  _glass(b, front) {
    const { x, y, width: w, length: h } = b, frame = b.location === "cold_frame", my = frame ? y : y + h / 2, w1 = frame ? 26 : 142, r1 = frame ? 52 : 206, a = this._bed ? 0.4 : 1, n = Math.max(2, Math.round(w / 64)), L = Math.max(1.2, this._cam.s * 2), d = [], pane = (p, f, o) => this._poly(p, f, o);
    if (this._tilt < 0.5) {
      if (!front) return; pane([[x, y, BOX], [x + w, y, BOX], [x + w, y + h, BOX], [x, y + h, BOX]], "#dff1ee", 0.2 * a);
      for (let i = 0; i <= n; i++) d.push([[x + (w * i) / n, y, BOX], [x + (w * i) / n, y + h, BOX]]); d.push([[x, y, BOX], [x + w, y, BOX]], [[x, y + h, BOX], [x + w, y + h, BOX]]); if (!frame) d.push([[x, my, BOX], [x + w, my, BOX]]);
      for (const l of d) { this._poly(l, null, 0, INK, L + 1.4, 0.45 * a); this._poly(l, null, 0, "#ffffff", L, 0.9 * a); } return;
    }
    const y0 = front ? y + h : y, E = Math.min(1, (this._tilt - 0.5) * 2) * a; if (frame && !front) return;
    pane([[x, y0, 0], [x + w, y0, 0], [x + w, y0, w1], [x, y0, w1]], "#d3ebe8", 0.2 * E); pane([[x, y0, w1], [x + w, y0, w1], [x + w, my, r1], [x, my, r1]], "#eef8f5", 0.22 * E);
    if (front) for (const gx of [x, x + w]) d.push([[gx, y, 0], [gx, y, frame ? r1 : w1]], [[gx, y, frame ? r1 : w1], [gx, my, r1]]);
    for (let i = 0; i <= n; i++) { const gx = x + (w * i) / n; d.push([[gx, y0, 0], [gx, y0, w1]], [[gx, y0, w1], [gx, my, r1]]); }
    d.push([[x, y0, w1], [x + w, y0, w1]], [[x, my, r1], [x + w, my, r1]]);
    for (const l of d) { this._poly(l, null, 0, INK, L + 1.4, 0.4 * E); this._poly(l, null, 0, "#fffef8", L, 0.95 * E); }
  }

  _tag(text, x, y, o = {}) {
    const c = this._c, fs = o.fs || 14; c.font = `700 ${fs}px ${getComputedStyle(this).fontFamily}`;
    const w = c.measureText(text).width + 16, h = fs + 11; x = clamp(x, w / 2 + 3, Math.max(w / 2 + 3, this._W - w / 2 - 3)); y = Math.min(this._H - h - 3, y);
    c.fillStyle = o.bg || "#fffdf4"; c.strokeStyle = INK; c.lineWidth = 1; c.globalAlpha = 0.95; c.beginPath(); c.roundRect(x - w / 2, y, w, h, 7); c.fill(); c.globalAlpha = 0.5; c.stroke(); c.globalAlpha = 1;
    c.fillStyle = o.fg || "#2d2a1c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, x, y + h / 2 + 0.5);
  }

  _draw() {
    if (!this._W || !this._cam || this._day === null) return;
    const c = this._c, s = this._cam.s, [w, h] = this._extent();
    c.setTransform(this._dpr, 0, 0, this._dpr, 0, 0); c.globalAlpha = 1; c.fillStyle = "#fbf6e9"; c.fillRect(0, 0, this._W, this._H);
    c.drawImage(this._ground(w, h), this._X(-60), this._Y(-60), (w + 120) * s, (h + 120) * s * this._ky);
    const held = this._drag?.held ? this._drag.bed : null; // the bed in your hand goes over the others
    for (const b of [...this._beds].sort((p, q) => (p.id === held) - (q.id === held) || p.y + p.length - q.y - q.length)) this._drawBed(b);
    c.globalCompositeOperation = "multiply"; c.fillStyle = c.createPattern(this._grain(), "repeat"); c.fillRect(0, 0, this._W, this._H); c.globalCompositeOperation = "source-over";
    const b = this._open(), small = this._W < 500;
    if (this._laying) return this._layTools();
    if (!b) {
      // The spot where a bed will land, when that is not where it is held.
      const d = this._drag, e = held && this._beds.find((o) => o.id === held), frame = ({ x, y }, more, ...paint) => { const z = rim(e), r = x + e.width + more, f = y + e.length + more; this._poly([[x - more, y - more, z], [r, y - more, z], [r, f, z], [x - more, f, z]], ...paint); };
      if (e && d.land && (d.land.x !== e.x || d.land.y !== e.y)) frame(d.land, 0, "#ffc93c", 0.45, "#2b2300", 2, 0.9);
      if (e) frame(e, 4, null, 0, d.bad ? "#c22f17" : "#ffc93c", 4); // picked up
      // Names that would cover another name are left out; the buttons below the drawing have them all.
      const fs = small ? 12 : 15, taken = []; c.font = `700 ${fs}px ${getComputedStyle(this).fontFamily}`;
      for (const e of this._beds) {
        const mark = `${e.warn ? "⚠️ " : ""}${e.dry ? "💧 " : ""}`, wide = Math.max(44, e.width * s + 12); let name = e.name;
        while (name.length > 3 && c.measureText(mark + name).width + 14 > wide) name = `${name.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
        if (name.length < 4 && name !== e.name) name = "";
        if (!name && !mark) continue;
        const x = this._X(e.x + e.width / 2), y = this._Y(e.y + e.length) + 3, w2 = c.measureText(mark + name).width / 2 + 8;
        if (taken.some((o) => Math.abs(o.x - x) < o.w + w2 && Math.abs(o.y - y) < fs + 11)) continue;
        taken.push({ x, y, w: w2 }); this._tag((mark + name).trim(), x, y, { fs });
      }
      return;
    }
    if (this._shaping) return this._shapeTools(b);
    const pot = b.location === "pot";
    const absent = this._absent(b);
    for (const q of b.patches) {
      const away = absent.includes(q); if (!away && !this._state(q)) continue; if (away && pot) continue; const wide = pot ? 400 : q.w * s, n = number(q), sel = q.id === this._plant; const cold = q.plant.start && q.plant.tip?.cold ? "❄️ " : ""; let t = `${cold}${q.plant.name} · ${away ? this._doing(q) : n}`; c.font = `700 14px ${getComputedStyle(this).fontFamily}`;
      if (c.measureText(t).width + 20 > wide) t = cold + q.plant.name; while (t.length > 3 && c.measureText(t).width + 18 > wide) t = `${t.replace(/…$/, "").slice(0, -1)}…`;
      this._tag(t, this._X(b.x + q.x + q.w / 2), this._Y(b.y + q.y + q.h, rim(b)) - 15, sel ? { bg: "#14432f", fg: "#ffffff" } : away ? { bg: "#efe6cd", fg: "#5d5540" } : {});
      if (sel && !pot && !q.spots) { c.fillStyle = "#ffc93c"; c.strokeStyle = "#2b2300"; c.lineWidth = 1.5; c.beginPath(); c.arc(this._X(b.x + q.x + q.w), this._Y(b.y + q.y + q.h, rim(b)), 9, 0, 7); c.fill(); c.stroke(); }
    }
  }

  // ---------- neighbours, words ----------

  // 1 = good neighbours, -1 = bad neighbours, 0 = neither.
  _tie(a, b) {
    const x = a.plant, y = b.plant, has = (p, list, q) => (p[list] || []).includes(q.crop_id);
    if (!x.crop_id || !y.crop_id || x.crop_id === y.crop_id || !crossing(a, b)) return 0;
    return has(x, "enemies", y) || has(y, "enemies", x) ? -1 : has(x, "friends", y) || has(y, "friends", x) ? 1 : 0;
  }

  _say(day) {
    const d = new Date(day * DAY), name = inWords(new Intl.DateTimeFormat(localeFor(this._lang), { month: "long", timeZone: "UTC" }).format(d), this._lang), n = d.getUTCDate(), part = n < 11 ? this._t.early : n < 21 ? this._t.half : this._t.late;
    return `${part}${part.endsWith("-") ? "" : " "}${name}`;
  }

  _names(list) { const n = [...new Set(list)]; return n.length > 1 ? `${n.slice(0, -1).join(", ")} ${this._t.and} ${n.at(-1)}` : n[0]; }

  _doing(q) {
    const st = this._state(q), t = this._t;
    if (!st) return this._day < q.life.start ? t.planned(this._say(q.life.start)) : t.over;
    if (["picked", "over"].includes(q.plant.state) && this._day >= this._today) return t.over;
    // Herbs that stay for years have no harvest months: pick what you need.
    if (q.plant.state === "pick") return t.grows;
    return st.ripe ? (q.k.m === "bloom" ? t.bloom : t.ripe) : t.grows;
  }

  // ---------- controls ----------

  _bind() {
    const $ = this._el, cv = this._cv, spot = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    $("#back").onclick = () => this._go(null);
    $("#undo").onclick = () => this._undo();
    $("#screen").onclick = () => this._fire("garden-screen", { full: !this._data.full });
    $("#v0").onclick = () => { this._view = 0; this._ui(); };
    $("#v1").onclick = () => { this._view = 1; this._ui(); };
    $("#now").onclick = () => { this._stop(); this._setDay(this._today); };
    $("#play").onclick = () => (this._timer ? this._stop() : this._play());
    $("#ground select").onchange = (e) => { this._lay({ surface: e.target.value }); };
    $("#ground button").onclick = () => { this._calm(); this._laying = true; this._moving = false; this._msg = ""; this._ui(); };
    $("#when").oninput = (e) => { this._stop(); this._setDay(this._from + Number(e.target.value)); };
    // Only hold back scrolling when a touch starts on something that can be dragged.
    cv.addEventListener("touchstart", (e) => { const p = this._cam && this._pick(...spot(e.touches[0])); if (this._pen || this._laying || (p && !this._data.look && (this._shaping || this._moving || (p.patch && p.patch === this._plant)))) e.preventDefault(); }, { passive: false });
    // Once a bed is picked up, the finger moves the bed and not the page.
    cv.addEventListener("touchmove", (e) => { if (this._drag?.held && e.cancelable) e.preventDefault(); }, { passive: false });
    cv.addEventListener("contextmenu", (e) => { if (this._drag?.held) e.preventDefault(); });
    cv.addEventListener("pointerdown", (e) => { if (!this._cam || !e.isPrimary) return; // a second finger changes nothing
      clearTimeout(this._hold); const [sx, sy] = spot(e); if (this._pen) return this._startPen(e, sx, sy); if (this._laying) return this._startLine(e, sx, sy); const p = this._pick(sx, sy); this._drag = { ...p, none: !p, sx, sy, from: this._back(sx, sy, BOX) }; if (p?.bed) this._grab(this._drag, e.pointerType); if (p) try { cv.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } });
    cv.addEventListener("pointermove", (e) => { if (e.isPrimary) this._dragging(e, ...spot(e)); });
    cv.addEventListener("pointerup", (e) => { if (e.isPrimary) this._drop(false); });
    cv.addEventListener("pointercancel", (e) => { if (e.isPrimary) this._drop(true); });
    this.addEventListener("keydown", (e) => { if (e.key === "Escape" && this._laying) { e.stopPropagation(); this._calm(); this._msg = ""; this._ui(); } else if (e.key === "Escape" && this._bed) { e.stopPropagation(); if (this._pen) { this._pen = null; this._ui(); } else if (this._shaping) { this._calm(); this._ui(); } else if (this._plant) this._select(null); else this._go(null); } });
  }

  _go(id) { this._bed = id; this._plant = null; this._msg = ""; this._moving = false; this._calm(); this._ui(); this._fire("garden-bed", { id }); }
  _select(id, spot = null) { this._plant = id; this._spot = spot; this._msg = ""; this._ui(); }
  _setDay(day) { this._day = clamp(day, this._from, this._to); if (this._open()?.location === "pot" && this._patch() && !this._state(this._patch())) this._plant = null; this._ui(); this._fire("garden-time", { date: isoOf(this._day) }); }
  _stop() { clearInterval(this._timer); this._timer = 0; this._playing(); }
  _playing() { const text = this._timer ? this._t.stop : this._t.play, b = this._el("#play"); b.title = text; b.setAttribute("aria-label", text); b.querySelector("path").setAttribute("d", this._timer ? "M5 4h5v16H5zM14 4h5v16h-5z" : "M6 3l15 9-15 9z"); }
  _play() { if (this._day > this._to - 10) this._setDay(this._from); this._plant = null; this._timer = setInterval(() => { if (this._day >= this._to) return this._stop(); this._setDay(this._day + 7); }, 260); this._ui(); }

  _pick(sx, sy) {
    const b = this._open(), [x, y] = this._back(sx, sy, rim(b));
    if (b && this._shaping) return this._pickShape(b, sx, sy, x - b.x, y - b.y);
    if (b) {
      const q = this._patch(), one = b.location === "pot" ? null : this._pickSpot(b, sx, sy);
      if (one && (one.patch === this._plant || !q || q.spots)) return one;
      if (q && !q.spots && b.location !== "pot" && Math.hypot(this._X(b.x + q.x + q.w) - sx, this._Y(b.y + q.y + q.h, rim(b)) - sy) < 24) return { patch: q.id, size: true };
      const spots = b.location === "pot" ? [] : this._absent(b), inside = b.patches.filter((o) => (!o.spots || b.location === "pot") && (this._state(o) || spots.includes(o)) && x >= b.x + o.x && x <= b.x + o.x + o.w && y >= b.y + o.y && y <= b.y + o.y + o.h); return one && !inside.includes(q) ? one : inside.length ? { patch: (inside.find((o) => o === q) || inside[0]).id } : null;
    }
    const near = 10 / this._cam.s, all = [...this._beds].reverse();
    // A bed may stand in the bend of another: first the one whose soil is under the finger.
    const e = all.find((o) => isShaped(o) && soilTest(o)(x - o.x, y - o.y)) || all.find((o) => x >= o.x - near && x <= o.x + o.width + near && y >= o.y - near - this._view * 25 && y <= o.y + o.length + near + 14); return e ? { bed: e.id } : null;
  }

  // The plant on its own spot that is under the finger; one of the chosen patch goes first.
  _pickSpot(b, sx, sy) {
    let best = null;
    for (const q of b.patches) {
      if (!q.spots || (!this._state(q) && !this._absent(b).includes(q))) continue;
      q.spots.forEach(([x, y], spot) => {
        const far = Math.hypot(this._X(b.x + x) - sx, this._Y(b.y + y, rim(b)) - sy) / Math.max(16, q.sp * 0.42 * this._cam.s) - (q.id === this._plant ? 0.3 : 0);
        if (far < 1 && (!best || far < best.far)) best = { patch: q.id, spot, far };
      });
    }
    return best && { patch: best.patch, spot: best.spot };
  }

  _was(q) { return { x: q.x, y: q.y, w: q.w, h: q.h, spots: q.spots && q.spots.map((p) => [...p]) }; }

  _dragging(e, sx, sy) {
    const d = this._drag; if (!this._cam) return;
    if (d?.pen) { const [x, y] = this._back(sx, sy, rim(this._open())), last = this._pen.at(-1); if (Math.hypot(x - last[0], y - last[1]) * this._cam.s > 3) { this._pen.push([clamp(x, 0, this._size.width), clamp(y, 0, this._size.length)]); this._kick(); } return; }
    if (d?.line) {
      if (!d.on && Math.hypot(sx - d.sx, sy - d.sy) < 6) return;
      const at = this._onGround(sx, sy), last = this._line.at(-1); d.on = true;
      if (Math.hypot(at[0] - last[0], at[1] - last[1]) * this._cam.s > 3) { this._line.push(at); this._kick(); }
      return;
    }
    if (!d) { if (this._laying) { this._cv.style.cursor = "crosshair"; return; } if (e.pointerType === "mouse") { const p = this._pick(sx, sy); this._cv.style.cursor = this._pen ? "crosshair" : !p ? "default" : p.size ? "nwse-resize" : this._shaping || (p.bed && !this._data.look) || p.patch === this._plant ? "grab" : "pointer"; } return; }
    if (d.none || this._data.look || (!d.on && Math.hypot(sx - d.sx, sy - d.sy) < 6)) return;
    if (d.bed && !d.held) return clearTimeout(this._hold); // this finger scrolls the page
    if (d.shape) return this._dragShape(d, sx, sy);
    if (d.patch ? d.patch !== this._plant && e.pointerType !== "mouse" : !d.held) return;
    const [x, y] = this._back(sx, sy, BOX), dx = Math.round((x - d.from[0]) / 5) * 5, dy = Math.round((y - d.from[1]) / 5) * 5;
    if (d.patch) {
      const b = this._open(), q = b.patches.find((o) => o.id === d.patch); if (b.location === "pot") return;
      if (!d.on) { d.on = true; d.old = this._was(q); this._plant = q.id; this._spot = d.spot ?? null; }
      const o = d.old, room = inner(b);
      if (d.spot !== undefined) {
        const [px, py] = o.spots[d.spot], at = [clamp(px + dx, room.x, room.x + room.w), clamp(py + dy, room.y, room.y + room.h)];
        q.spots[d.spot] = at; around(b, q); d.bad = !this._free(b, q, d.spot);
        return this._ui();
      }
      if (d.size) { q.w = clamp(o.w + dx, Math.min(q.sp, o.w, room.w), room.x + room.w - o.x); q.h = clamp(o.h + dy, Math.min(q.row, o.h, room.h), room.y + room.h - o.y); }
      else { q.x = clamp(o.x + dx, room.x, room.x + room.w - q.w); q.y = clamp(o.y + dy, room.y, room.y + room.h - q.h); }
      d.gone = !rows(q).n; d.bad = d.gone || this._clash(b, q);
    } else {
      const b = this._beds.find((o) => o.id === d.bed); if (!b) return;
      if (!d.on) { const room = this._room(); Object.assign(d, { on: true, old: { x: b.x, y: b.y }, room, still: this._target(), extent: this._extent() }); }
      b.x = clamp(d.old.x + dx, 0, Math.max(0, d.room[0] - b.width)); b.y = clamp(d.old.y + dy, 0, Math.max(0, d.room[1] - b.length));
      d.land = this._landing(b, d.room); d.bad = !d.land;
    }
    this._ui();
  }

  // A mouse takes a bed along at once. A finger first rests on it, because it also scrolls the page.
  _grab(d, pointer) {
    if (this._data.look) return;
    if (pointer === "mouse" || this._moving) { d.held = true; return; }
    this._hold = setTimeout(() => { if (this._drag !== d) return; d.held = true; navigator.vibrate?.(15); this._kick(); }, HOLD);
  }

  // How far beds can be moved, in cm. Without a size the drawing is only as large as the beds, so there is more.
  _room() { const [w, h] = this._extent(); return [Math.max(w, this._size.width || 1000), Math.max(h, this._size.length || 600)]; }

  // Where a bed ends up when it is let go here: on this spot, or else on the nearest free one.
  _landing(b, room) {
    const free = (x, y) => !this._beds.some((o) => o !== b && bedsTouch(o, { ...b, x, y }));
    if (free(b.x, b.y)) return { x: b.x, y: b.y };
    const spots = [];
    for (let dx = -BESIDE; dx <= BESIDE; dx += 5) for (let dy = -BESIDE; dy <= BESIDE; dy += 5) {
      const x = b.x + dx, y = b.y + dy, far = Math.hypot(dx, dy);
      if (far <= BESIDE && x >= 0 && y >= 0 && x + b.width <= room[0] && y + b.length <= room[1]) spots.push({ x, y, far });
    }
    const best = spots.sort((p, q) => p.far - q.far).find((p) => free(p.x, p.y));
    return best ? { x: best.x, y: best.y } : null;
  }

  // Can this plant stand here? Close together is up to the gardener, on top of each other is not.
  _free(b, q, spot) {
    const [x, y] = q.spots[spot];
    if (isShaped(b) && !soilTest(b, EDGE)(x, y)) return false;
    const on = (sp) => ([px, py]) => Math.hypot(px - x, py - y) < Math.min(sp, q.sp) * 0.3;
    return !q.spots.some((p, i) => i !== spot && on(q.sp)(p)) && !b.patches.some((o) => o !== q && !o.full && crossing(o, q) && everyPlant(o).some(on(o.sp)));
  }

  _clash(b, q) { return b.patches.some((o) => o !== q && !o.full && !o.spots && !q.spots && crossing(o, q) && touching({ ...o, x: o.x + 0.5, y: o.y + 0.5, w: o.w - 1, h: o.h - 1 }, q)); }

  _drop(cancelled) {
    clearTimeout(this._hold);
    const d = this._drag; this._drag = null; if (!d) return;
    if (d.pen) return this._endPen(cancelled);
    if (d.line) return this._endLine(d, cancelled);
    if (d.shape || this._shaping) return this._dropShape(d, cancelled);
    if (d.on) {
      const b = d.patch ? this._open() : this._beds.find((o) => o.id === d.bed), q = d.patch && b?.patches.find((o) => o.id === d.patch), thing = q || b;
      if (thing && (d.bad || cancelled)) { Object.assign(thing, d.old); this._msg = cancelled ? "" : d.spot !== undefined ? this._t.close_by : d.gone ? this._t.beside : this._t.taken; }
      else if (q) this._place(b, q, d.old);
      else if (b) { Object.assign(b, d.land); this._msg = ""; if (b.x === d.old.x && b.y === d.old.y) return this._ui(); this._remember({ bed: b.id, x: d.old.x, y: d.old.y }); this._fire("garden-move", { id: b.id, x: Math.round(b.x), y: Math.round(b.y) }); }
      return this._ui();
    }
    if (cancelled) return;
    if (d.patch) this._select(d.patch, d.spot); else if (d.bed && !this._moving) this._go(d.bed); else if (this._bed) this._select(null);
  }

  // Every plant on a spot of its own, or back in rows.
  _loosen(b, q) {
    const old = this._was(q), wanted = q.many || (q.full ? 1 : number(q)), spots = q.full ? [] : everyPlant(q).map((p) => p.map(Math.round));
    // What does not fit in the rows gets the roomiest spots, also between other plants.
    if (spots.length < wanted) { q.spots = spots; spots.push(...roomiest(b, q, wanted - spots.length)); q.spots = null; }
    if (spots.length < wanted) { this._msg = this._t.noroom; return this._ui(); }
    q.spots = spots; q.many = spots.length; around(b, q); this._spot = null; this._place(b, q, old); this._ui();
  }
  _align(b, q) {
    const old = this._was(q), area = q.area; q.spots = null; this._spot = null;
    if (rows(q).n < q.many || this._clash(b, q)) { q.area = null; layout(b, b.patches); }
    if (q.full) { Object.assign(q, old, { area, full: false }); this._msg = this._t.noroom; } else this._place(b, q, old);
    this._ui();
  }
  _addSpot(b, q) {
    const more = roomiest(b, q, 1), old = this._was(q);
    if (!more.length) this._msg = this._t.noroom; else { q.spots.push(...more); q.many = q.spots.length; this._spot = q.many - 1; around(b, q); this._place(b, q, old); }
    this._ui();
  }
  _dropSpot(b, q) {
    const old = this._was(q); q.spots.splice(this._spot ?? q.spots.length - 1, 1); q.many = q.spots.length; this._spot = null; around(b, q); this._place(b, q, old); this._ui();
  }

  // Save the spot of a patch. The other plants without a spot are fixed too, so they stay where they are drawn.
  _place(b, q, old) {
    this._msg = ""; this._remember({ patch: q.id, in: b.id, old });
    this._keep(b, [q, ...b.patches.filter((o) => o !== q && !o.area && !o.full)]);
  }

  _keep(b, patches) {
    const plants = patches.map((q) => {
      q.area = { x: Math.round(q.x), y: Math.round(q.y), width: Math.max(1, Math.round(q.w)), length: Math.max(1, Math.round(q.h)) };
      q.full = false;
      const spots = q.spots && q.spots.map((p) => p.map(Math.round));
      return { plant: q.id, area: q.area, spots, ...(spots && { count: spots.length }) };
    });
    this._fire("garden-area", { bed: b.id, plants });
  }

  // ---------- drawing the ground ----------

  _onGround(sx, sy) { const [x, y] = this._back(sx, sy), [w, h] = this._extent(); return [clamp(Math.round(x), 0, w), clamp(Math.round(y), 0, h)]; }

  _startLine(e, sx, sy) {
    this._msg = ""; this._line = [this._onGround(sx, sy)]; this._drag = { line: true, sx, sy, still: this._target() };
    try { this._cv.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
  }

  _endLine(d, cancelled) {
    const line = this._line, areas = this._areas(); this._line = null;
    if (!cancelled && !d.on) this._part = ((i) => (i < 0 ? null : i))(areas.findLastIndex((a) => lies(a, ...line[0])));
    else if (!cancelled) {
      let points = null;
      if (!this._lane) points = tidied(line);
      else if (Math.hypot(line.at(-1)[0] - line[0][0], line.at(-1)[1] - line[0][1]) > 15 || line.length > 12) for (let off = 3; !points || points.length > 60; off *= 1.4) points = thin(line, off);
      if (areas.length >= MOST_AREAS) this._msg = this._t.layFull;
      else if (points) { this._part = null; this._lay({ areas: [...areas, { surface: this._brush, points: points.map((p) => p.map(Math.round)), width: this._lane ? this._wide : null }] }); return; }
      else if (!this._lane) this._msg = this._t.nopen;
    }
    this._ui();
  }

  // Another surface for all of the ground, or other areas on top of it.
  _lay(change, keep = true) {
    const old = { surface: this._surfaceNow(), areas: this._areas() }, now = { ...old, ...change };
    if (keep) this._remember({ ground: old });
    this._data = { ...this._data, ...now }; this._msg = ""; this._ui(); this._fire("garden-surface", now);
  }

  _layInfo(msg) {
    const t = this._t, areas = this._areas(), part = areas[this._part], change = (fields) => this._lay({ areas: areas.map((a, i) => (i === this._part ? { ...a, ...fields } : a)) });
    const button = (text, work, props = {}) => el("button", { onclick: work, ...props }, text), group = (name, ...list) => el("div", { class: "chips", role: "group", "aria-label": name }, el("b", {}, name), ...list);
    const kind = part ? part.surface : this._brush, wide = part ? part.width : this._lane ? this._wide : null, set = (width) => () => { if (part) change({ width }); else { this._wide = width; this._ui(); } };
    const tool = (lane) => button(lane ? t.path : t.field, () => { this._lane = lane; this._msg = ""; this._ui(); }, { "aria-pressed": String(this._lane === lane) });
    return [
      this._undoKey(), el("p", { class: "soft" }, t.layHint), msg, part ? null : el("div", { class: "chips" }, tool(true), tool(false)),
      group(part ? t.layPicked : t.lay, ...SURFACES.map((k) => { const e = button("", () => { if (part) change({ surface: k }); else { this._brush = k; this._ui(); } }, { class: "form", "aria-pressed": String(k === kind) }); e.append(el("span", { class: "tint", style: `background:${TINTS[k]}` }), t.surfaces[k]); return e; })),
      wide ? group(`${t.wide}: ${wide} cm`, button("− 10 cm", set(wide - 10), { disabled: wide <= 20 }), button("+ 10 cm", set(wide + 10), { disabled: wide >= 300 })) : null,
      el("div", { class: "chips" }, part ? button(t.gone, () => { const left = areas.filter((_, i) => i !== this._part); this._part = null; this._lay({ areas: left }); }) : null, button(t.done, () => { if (part) this._part = null; else this._calm(); this._msg = ""; this._ui(); })),
    ];
  }

  // The part that was tapped, or the line that is being drawn.
  _layTools() {
    const c = this._c, s = this._cam.s, areas = this._areas(), part = areas[this._part], to = (p) => [this._X(p[0]), this._Y(p[1])];
    c.save(); c.lineCap = c.lineJoin = "round";
    if (part) { c.strokeStyle = "#ffc93c"; c.lineWidth = 3; c.setLineDash([8, 7]); trail(c, part, to); c.stroke(); }
    if (this._line?.length > 1) {
      const width = this._lane ? this._wide : null; trail(c, { points: this._line, width }, to); c.strokeStyle = c.fillStyle = TINTS[this._brush];
      if (width) { c.globalAlpha = 0.85; c.lineWidth = Math.max(3, width * s); c.stroke(); } else { c.globalAlpha = 0.5; c.fill(); c.globalAlpha = 1; c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
    }
    c.restore();
  }

  // ---------- the shape of a bed ----------

  _calm() { this._shaping = this._laying = false; this._line = this._part = null; this._hole = this._corner = this._pen = null; }

  _pickShape(b, sx, sy, x, y) {
    const z = rim(b), far = (p) => Math.hypot(this._X(p[0]) - sx, this._Y(p[1], z) - sy), nearest = (points, most) => { let best = null, off = most; points.forEach((p, i) => { const d = far(p); if (d < off) { off = d; best = i; } }); return best; };
    const holes = cutoutsOf(b), own = holes[this._hole], points = this._corners();
    if (own && far([b.x + own.x + own.width, b.y + own.y + own.length]) < 22) return { shape: "hole", hole: this._hole, size: true };
    const corner = nearest(points, 22); if (corner !== null) return { shape: "corner", corner };
    const add = points.length < MOST_CORNERS ? nearest(this._middles(points), 16) : null; if (add !== null) return { shape: "corner", corner: add + 1, add: true };
    const at = (o) => x >= o.x && x <= o.x + o.width && y >= o.y && y <= o.y + o.length, hole = own && at(own) ? this._hole : holes.findLastIndex(at);
    return hole >= 0 ? { shape: "hole", hole } : null;
  }

  _snap(b) { return { x: b.x, y: b.y, width: b.width, length: b.length, outline: b.outline ?? null, cutouts: (b.cutouts || []).map((c) => ({ ...c })), areas: new Map(b.patches.map((q) => [q.id, q.area && { ...q.area }])), spots: new Map(b.patches.map((q) => [q.id, q.spots])) }; }
  _putBack(b, old) {
    const { areas, spots, ...fields } = old; Object.assign(b, fields, { cutouts: old.cutouts.map((c) => ({ ...c })) });
    for (const q of b.patches) if (areas.has(q.id)) { const area = areas.get(q.id); q.area = area && { ...area }; q.spots = spots.get(q.id) || null; }
    layout(b, b.patches);
  }

  // Give the bed other corners. Its box follows, and plants and holes keep their place in the garden.
  _setCorners(b, old, points) {
    const next = fitted(points), dx = old.x - next.x, dy = old.y - next.y;
    Object.assign(b, next, { cutouts: old.cutouts.map((c) => ({ ...c, x: Math.max(0, c.x + dx), y: Math.max(0, c.y + dy) })) });
    for (const q of b.patches) { const area = old.areas.get(q.id); q.area = area && { ...area, x: Math.max(0, area.x + dx), y: Math.max(0, area.y + dy) }; q.spots = old.spots.get(q.id)?.map(([x, y]) => [Math.max(0, x + dx), Math.max(0, y + dy)]) || null; }
    layout(b, b.patches);
  }

  // Can the bed be like this?
  _fits(b) {
    const points = corners(b);
    return b.width >= 20 && b.length >= 20 && surface(points) >= LEAST && !tangled(points) && soilShare(b) * b.width * b.length >= LEAST && !this._beds.some((o) => o !== b && bedsTouch(o, b));
  }

  // Keep the new shape, or put the old one back.
  _reshape(b, old, change) {
    change?.();
    if (change) layout(b, b.patches);
    if (!this._fits(b)) { this._putBack(b, old); this._msg = this._t.noshape; return false; }
    this._msg = ""; this._remember({ shape: b.id, old }); this._sendShape(b, old);
    return true;
  }

  // With `all`, the plants go along even when the bed kept its place: quick steps back may pass each other on the way.
  _sendShape(b, old, all = false) {
    const moved = all || b.x !== old.x || b.y !== old.y;
    this._fire("garden-shape", {
      id: b.id, bed: { x: b.x, y: b.y, width: b.width, length: b.length, outline: b.outline ?? null, cutouts: (b.cutouts || []).map((c) => ({ ...c })) },
      plants: moved ? b.patches.filter((q) => q.area).map((q) => ({ plant: q.id, area: q.area, spots: q.spots && q.spots.map((p) => p.map(Math.round)) })) : [],
    });
  }

  _dragShape(d, sx, sy) {
    const b = this._open(), [x, y] = this._back(sx, sy, BOX), dx = Math.round((x - d.from[0]) / 5) * 5, dy = Math.round((y - d.from[1]) / 5) * 5;
    if (!d.on) { d.still = this._target(); d.on = true; d.old = this._snap(b); d.points = this._corners(); d.first = cutoutsOf(b)[d.hole]; }
    if (d.shape === "corner") {
      const points = d.add ? d.points.toSpliced(d.corner, 0, this._middles(d.points)[d.corner - 1]) : [...d.points], [px, py] = points[d.corner];
      points[d.corner] = [clamp(Math.round(px + dx), 0, this._size.width), clamp(Math.round(py + dy), 0, this._size.length)];
      this._hole = null; this._corner = d.corner; this._setCorners(b, d.old, points);
    } else {
      this._corner = null; this._hole = d.hole; const o = d.first, c = { ...o };
      if (d.size) { c.width = clamp(o.width + dx, 10, b.width - o.x); c.length = clamp(o.length + dy, 10, b.length - o.y); }
      else { c.x = clamp(o.x + dx, 0, b.width - o.width); c.y = clamp(o.y + dy, 0, b.length - o.length); }
      b.cutouts = d.old.cutouts.map((e, i) => (i === d.hole ? this._whole(c) : e)); layout(b, b.patches);
    }
    d.bad = !this._fits(b);
    this._ui();
  }

  _whole(c) { return { x: Math.round(c.x), y: Math.round(c.y), width: Math.max(1, Math.round(c.width)), length: Math.max(1, Math.round(c.length)), round: Boolean(c.round) }; }

  _dropShape(d, cancelled) {
    const b = this._open();
    if (b && d.on && cancelled) { this._putBack(b, d.old); this._corner = null; }
    else if (b && d.on) { if (!this._reshape(b, d.old)) this._corner = null; }
    else if (b && !cancelled) {
      this._hole = this._corner = null; this._msg = "";
      if (d.shape === "hole") this._hole = d.hole;
      else if (d.shape) {
        this._corner = d.corner;
        if (d.add) { const points = this._corners(), old = this._snap(b); this._reshape(b, old, () => this._setCorners(b, old, points.toSpliced(d.corner, 0, this._middles(points)[d.corner - 1]))); }
      }
    }
    this._ui();
  }

  _startPen(e, sx, sy) {
    this._pen = [this._back(sx, sy, rim(this._open()))]; this._msg = ""; this._drag = { pen: true, still: this._target() };
    try { this._cv.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
  }

  _endPen(cancelled) {
    const b = this._open(), points = cancelled || !b ? null : tidied(this._pen);
    this._pen = points ? null : [];
    if (points) { const old = this._snap(b); this._corner = null; this._reshape(b, old, () => this._setCorners(b, old, points)); } else if (!cancelled) this._msg = this._t.nopen;
    this._ui();
  }

  // One of the buttons with a shape.
  _form(kind) {
    const b = this._open(), old = this._snap(b); this._pen = null; this._corner = null; this._msg = "";
    if (kind === "free") this._pen = [];
    else this._reshape(b, old, () => { b.outline = kind === "box" ? null : kind === "round" ? "round" : kind === "turn" ? turned(b.outline) : PRESETS[kind].map((p) => [...p]); });
    this._ui();
  }

  _addHole(kind) {
    const b = this._open(), old = this._snap(b), size = Math.min(60, b.width / 3, b.length / 3), wide = b.width >= b.length, path = Math.min(40, Math.max(b.width, b.length) / 4);
    // A path runs across the bed; the others start in the middle.
    const c = kind !== "path" ? { x: (b.width - size) / 2, y: (b.length - size) / 2, width: size, length: size, round: kind === "roundhole" }
      : wide ? { x: (b.width - path) / 2, y: 0, width: path, length: b.length } : { x: 0, y: (b.length - path) / 2, width: b.width, length: path };
    this._pen = this._corner = null;
    if (this._reshape(b, old, () => { b.cutouts = [...old.cutouts, this._whole(c)]; })) this._hole = b.cutouts.length - 1;
    this._ui();
  }

  // Change the chosen hole: other size, a quarter turn, or gone.
  _changeHole(work) {
    const b = this._open(), old = this._snap(b), at = this._hole, c = cutoutsOf(b)[at], next = work && { ...c, ...work(c, b) };
    if (next) { next.width = clamp(next.width, 10, b.width); next.length = clamp(next.length, 10, b.length); next.x = clamp(next.x, 0, b.width - next.width); next.y = clamp(next.y, 0, b.length - next.length); }
    this._reshape(b, old, () => { b.cutouts = next ? old.cutouts.map((o, i) => (i === at ? this._whole(next) : o)) : old.cutouts.filter((_, i) => i !== at); });
    if (!next) this._hole = null;
    this._ui();
  }

  _dropCorner() {
    const b = this._open(), old = this._snap(b), points = this._corners().filter((_, i) => i !== this._corner); this._corner = null;
    this._reshape(b, old, () => this._setCorners(b, old, points)); this._ui();
  }

  // Which button belongs to the shape that the bed has now.
  _kind(b) {
    if (!b.outline) return "box"; if (b.outline === "round") return "round";
    const same = (points) => points.length === b.outline.length && points.every((p) => b.outline.some((o) => Math.abs(o[0] - p[0]) < 3 && Math.abs(o[1] - p[1]) < 3));
    return Object.keys(PRESETS).find((k) => { let points = PRESETS[k]; for (let i = 0; i < 4; i++) { if (same(points)) return true; points = turned(points); } return false; }) || "free";
  }

  _shapeInfo(b, msg) {
    const t = this._t, kids = [], button = (text, work, props = {}) => el("button", { onclick: work, ...props }, text), group = (name, ...list) => el("div", { class: "chips", role: "group", "aria-label": name }, el("b", {}, name), ...list);
    if (this._pen) return [this._undoKey(), el("p", {}, t.pen), msg, el("div", { class: "chips" }, button(t.stop_pen, () => { this._pen = null; this._msg = ""; this._ui(); }))];
    const hole = this._hole === null ? null : cutoutsOf(b)[this._hole], kind = this._kind(b);
    kids.push(this._undoKey(), msg);
    if (hole) {
      const step = (dw, dl) => () => this._changeHole((c) => ({ width: c.width + dw, length: c.length + dl })), move = (dx, dy) => () => this._changeHole((c) => ({ x: c.x + dx, y: c.y + dy }));
      const turn = () => this._changeHole((c, o) => ({ width: c.length >= o.length ? o.width : c.length, length: c.width >= o.width ? o.length : c.width, x: c.x + (c.width - c.length) / 2, y: c.y + (c.length - c.width) / 2 }));
      kids.push(group(`${t.picked}: ${hole.width} × ${hole.length} cm`, button(t.wider, step(10, 0)), button(t.narrower, step(-10, 0), { disabled: hole.width <= 10 }), button(t.longer, step(0, 10)), button(t.shorter, step(0, -10), { disabled: hole.length <= 10 }),
        ...[["←", -10, 0], ["→", 10, 0], ["↑", 0, -10], ["↓", 0, 10]].map(([sign, x, y]) => button(sign, move(x, y))), button(t.turn, turn), button(t.gone, () => this._changeHole(null)), button(t.done, () => { this._hole = null; this._msg = ""; this._ui(); })));
      return kids;
    }
    if (canShape(b)) {
      const forms = ["box", "round", "triangle", "corner", "l", "u", "free"].map((k) => { const e = button("", () => this._form(k), { "aria-pressed": String(k === kind), class: "form" }); e.innerHTML = `<svg viewBox="-2 -2 28 28" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" d="${ICONS[k]}"/></svg>`; e.append(t[k]); return e; });
      kids.push(group(t.form, ...forms));
      if (Array.isArray(b.outline)) kids.push(el("div", { class: "chips" }, button(t.turn, () => this._form("turn")), this._corner !== null && this._corners().length > 3 ? button(t.less, () => this._dropCorner()) : null));
    }
    const full = (b.cutouts?.length || 0) >= MOST_CUTOUTS;
    kids.push(group(t.holes, ...["path", "hole", "roundhole"].map((k) => button(`+ ${t[k]}`, () => this._addHole(k), { disabled: full }))));
    kids.push(el("p", { class: "soft" }, this._corners().length ? `${t.corners} ${t.cuts}` : t.cuts), el("div", { class: "chips" }, button(t.done, () => { this._calm(); this._msg = ""; this._ui(); })));
    return kids;
  }

  // Keep what there was before a change. The user can go back this many steps.
  _remember(old) { this._hist = [...this._hist, old].slice(-MOST_UNDO); }

  // How many steps back belong to what is being drawn now: the shape of this bed, or the ground.
  _steps() {
    const own = (h) => (this._laying ? Boolean(h.ground) : h.shape === this._bed), other = this._hist.findLastIndex((h) => !own(h));
    return this._hist.length - 1 - other;
  }

  // The button among the shapes, so that it is at hand on a phone, where the one above the drawing is out of sight.
  _undoKey() { const n = this._steps(); return el("div", { class: "chips" }, el("button", { id: "back-one", onclick: () => this._undo(), disabled: !n }, n ? `↶ ${this._t.undo} (${n})` : `↶ ${this._t.undo}`)); }

  _undo() {
    const h = this._hist.pop(); if (!h) return; this._msg = "";
    if (h.ground) { this._part = null; return this._lay(h.ground, false); }
    if (h.shape) { const b = this._beds.find((o) => o.id === h.shape); if (b) { const now = this._snap(b); this._hole = this._corner = null; this._putBack(b, h.old); this._sendShape(b, now, true); } return this._ui(); }
    if (h.bed) { const b = this._beds.find((o) => o.id === h.bed); if (b) { Object.assign(b, { x: h.x, y: h.y }); this._fire("garden-move", { id: b.id, x: h.x, y: h.y }); } }
    else { const b = this._beds.find((o) => o.id === h.in), q = b?.patches.find((o) => o.id === h.patch); if (q) { Object.assign(q, h.old); if (q.spots) q.many = q.spots.length; this._spot = null; this._keep(b, [q]); } }
    this._ui();
  }

  // Buttons do the same as pulling the yellow dot: one plant or row more or less.
  _resize(cols, lines) {
    const b = this._open(), q = this._patch(), room = inner(b), n = rows(q), old = this._was(q);
    if (cols) q.w = Math.min(room.w, Math.max(1, n.nx + cols) * q.sp); if (lines) q.h = Math.min(room.h, Math.max(1, n.ny + lines) * q.row);
    q.x = clamp(q.x, room.x, room.x + room.w - q.w); q.y = clamp(q.y, room.y, room.y + room.h - q.h);
    if (this._clash(b, q) || !rows(q).n || ((cols > 0 || lines > 0) && rows(q).n <= n.n)) { Object.assign(q, old); this._msg = this._t.noroom; } else this._place(b, q, old);
    this._ui();
  }

  _ui() {
    if (!this._data || this._day === null) return;
    const $ = this._el, t = this._t, b = this._open(), q = this._patch(), set = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
    set("#back", t.all); set("#screen", this._data.full ? t.close : t.screen); $("#screen").hidden = this._data.full === undefined; set("#undo", t.undo); set("#v0", t.top); set("#v1", t.angle); set("#now", t.today); this._playing();
    $("#back").hidden = !b; $("#undo").hidden = !this._hist.length || this._shaping || this._laying; $("#v0").setAttribute("aria-pressed", !this._view); $("#v1").setAttribute("aria-pressed", Boolean(this._view));
    $(".seg").setAttribute("aria-label", t.view); this._cv.setAttribute("aria-label", t.drawing); $("#now").disabled = this._day === this._today;
    const say = this._day === this._today ? t.today : this._say(this._day), full = `${say[0].toUpperCase()}${say.slice(1)}${yearOf(this._day) !== yearOf(this._today) ? ` ${yearOf(this._day)}` : ""}`;
    set("output", full); const when = $("#when"); when.max = this._to - this._from; when.value = this._day - this._from; when.setAttribute("aria-label", t.moment); when.setAttribute("aria-valuetext", full);
    const months = Math.round((this._to + 1 - this._from) / 30.4), ticks = Array.from({ length: months }, (_, i) => inWords(new Intl.DateTimeFormat(localeFor(this._lang), { month: months > 12 || this._W < 480 ? "narrow" : "short", timeZone: "UTC" }).format(new Date(at(yearOf(this._from), monthOf(this._from) + i) * DAY)), this._lang));
    if ($("#ticks").textContent !== ticks.join("")) $("#ticks").replaceChildren(...ticks.map((m) => el("span", {}, m)));
    this._pickGround(b); $("#time").hidden = this._laying; // room for the drawing
    if (!this._drag?.on) this._info(b, q);
    this._kick();
  }

  // The list of surfaces stays in place between redraws, or it would close while someone is choosing.
  _pickGround(b) {
    const box = this._el("#ground"), list = box.querySelector("select"), t = this._t;
    box.hidden = Boolean(b || this._laying || this._moving || this._data.look || this._data.surface === undefined);
    if (list.lang !== this._lang) { list.lang = this._lang; box.querySelector("span").textContent = t.ground; box.querySelector("button").textContent = t.lay; list.replaceChildren(...SURFACES.map((k) => el("option", { value: k }, t.surfaces[k]))); }
    const now = this._surfaceNow(); if (list.value !== now) list.value = now;
  }

  _info(b, q) {
    const t = this._t, box = this._el("#info"), msg = this._msg ? el("p", { class: "bad" }, this._msg) : null, kids = [];
    if (this._laying) kids.push(...this._layInfo(msg));
    else if (!b) { if (this._beds.length) kids.push(el("p", { class: "soft" }, this._moving ? t.drag : this._data.look ? t.pick : t.pickup), msg, el("div", { class: "chips" }, ...(this._moving ? [] : this._beds.map((e) => el("button", { onclick: () => this._go(e.id) }, e.name))), this._data.look ? null : el("button", { class: "quiet", "aria-pressed": String(this._moving), onclick: () => { this._moving = !this._moving; this._msg = ""; this._ui(); } }, this._moving ? t.done : t.move))); }
    else if (this._shaping) kids.push(...this._shapeInfo(b, msg));
    else if (q) {
      const n = rows(q), near = b.patches.filter((o) => o !== q), good = near.filter((o) => this._tie(q, o) > 0).map((o) => o.plant.name), bad = near.filter((o) => this._tie(q, o) < 0).map((o) => o.plant.name), pot = b.location === "pot";
      kids.push(el("p", {}, el("b", { class: "name" }, q.plant.name), el("span", { class: "soft" }, ` ${this._doing(q)}`)), el("p", {}, q.spots ? t.apart(q.spots.length) : `${!q.many || q.many === n.n ? `${t.plants(n.n, n.lines)}.` : (q.many < n.n ? t.some : t.toomany)(q.many, n.n)} ${t.spacing(Math.round(q.sp), Math.round(q.row))}.`));
      if (good.length) kids.push(el("p", { class: "good" }, t.good(this._names(good)))); if (bad.length) kids.push(el("p", { class: "bad" }, t.bad(this._names(bad))));
      if (q.plant.tip) kids.push(el("p", { class: q.plant.tip.level === "wait" ? "wait" : "soft" }, `${q.plant.tip.cold ? "❄️ " : ""}${q.plant.tip.text}`));
      if (q.plant.good?.length) kids.push(el("p", { class: "soft" }, el("b", { class: "good" }, `${t.friends}: `), q.plant.good.join(", ")));
      if (q.plant.bad?.length) kids.push(el("p", { class: "soft" }, el("b", { class: "bad" }, `${t.enemies}: `), q.plant.bad.join(", ")));
      if (q.full) kids.push(el("p", { class: "bad" }, t.full)); kids.push(msg); if (!pot && !this._data.look) kids.push(el("p", { class: "soft" }, q.spots ? t.looseHint : t.hint));
      const size = (text, cols, lines, off) => el("button", { onclick: () => this._resize(cols, lines), disabled: off }, text);
      kids.push(el("div", { class: "chips" }, ...(pot || this._data.look ? [] : q.spots ? [el("button", { onclick: () => this._addSpot(b, q), disabled: q.spots.length >= MOST_SPOTS }, t.more), el("button", { onclick: () => this._dropSpot(b, q), disabled: q.spots.length < 2 }, t.fewer), el("button", { onclick: () => this._align(b, q) }, t.inrows)] : [number(q) <= MOST_SPOTS ? el("button", { onclick: () => this._loosen(b, q) }, t.loose) : null, size(t.wider, 1, 0), size(t.narrower, -1, 0, n.nx < 2), size(t.longer, 0, 1), size(t.shorter, 0, -1, n.ny < 2)]), el("button", { onclick: () => this._select(null) }, t.done)));
    } else {
      kids.push(msg, b.patches.length ? null : el("p", { class: "soft" }, t.empty));
      kids.push(el("div", { class: "chips" }, ...b.patches.map((o) => el("button", { onclick: () => { if (!this._state(o)) { this._plant = o.id; this._setDay((o.life.start + o.life.ready) / 2); this._plant = o.id; } this._select(o.id); } }, o.plant.name, el("small", {}, o.plant.start && o.plant.tip ? `${o.plant.tip.cold ? "❄️ " : ""}${o.plant.tip.short}` : this._doing(o)))),
        canCut(b) && !this._data.look ? el("button", { class: "quiet", onclick: () => { this._shaping = true; this._msg = ""; this._ui(); } }, t.shape) : null));
    }
    box.toggleAttribute("data-shape", Boolean(b && this._shaping)); box.toggleAttribute("data-lay", this._laying);
    box.replaceChildren(...kids.filter(Boolean));
  }
}

if (!customElements.get("moestuin-garden-view")) customElements.define("moestuin-garden-view", MoestuinGardenView);
