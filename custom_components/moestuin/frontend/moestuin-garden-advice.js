// The sowing advice: pick crops and see where they go, what can follow a harvest, and the
// layout written out per crop. The same window for Home Assistant and the website; the rules
// are in moestuin-garden-planting.js.
//
// Use: el.context = {language, dark, region, fahrenheit, persons, icon, load, apply, planner}, then el.open(tab).
//   icon({crop_id, icon}) -> address of a picture, load() -> facts, apply({crops, arrange}) -> saves the layout,
//   planner() -> optional, opens the garden planner. The host may put el.rules in place before opening.

import { corners, cutoutsOf, holeCorners, isShaped } from "./moestuin-garden-shape.js";

const TEXTS = {
  nl: {
    title: "Zaai- en plantadvies", close: "Sluiten", loading: "Even rekenen…", failed: "Dit lukte niet. Probeer het nog een keer.",
    tabs: { advice: "Zaaiadvies", next: "Na de oogst", guide: "Plantbeschrijving" },
    based: (parts) => `Gerekend met ${parts}.`, region: (r) => `je streek (${r})`, soil: (s) => `de grond in je tuin (${s})`, no_soil: "gewone tuingrond, want je hebt nog geen grondsoort gekozen", and: "en",
    choose: "Wat wil je zaaien, planten of poten?", choose_hint: "Kies je gewassen. Daarna zie je wat waar het beste kan staan, en wat goede en slechte buren zijn.",
    search: "Zoek een gewas", now_only: "Kan deze maand", persons: "Voor hoeveel mensen?", fewer: "Minder", more: "Meer", chosen: "Gekozen", none: "Nog niets gekozen.", nothing: "Niets gevonden.",
    go: (n) => (n ? `Geef zaaiadvies voor ${n} ${n === 1 ? "gewas" : "gewassen"}` : "Kies eerst een gewas"), remove: (n) => `${n} weghalen`,
    no_beds: "Je hebt nog geen bedden. Teken ze eerst in de tuinplanner, dan zeggen we wat waar komt.", planner: "Naar de tuinplanner",
    result: "Zo passen ze het beste", friends: "Goede buren", enemies: "Liever niet naast elkaar", no_pairs: "Deze gewassen zitten elkaar niet in de weg.",
    scale: "Alles in de gewone hoeveelheid past niet. Daarom rekenen we met minder planten per gewas.",
    unplaced: { room: "Geen plek meer voor", place: "Kan in geen van je bedden:" },
    again: "Andere keuze", apply: "Zet dit in mijn moestuin", applied: "Staat in je moestuin. In de tuinplanner kun je alles nog verschuiven.", to_guide: "Lees de plantbeschrijving",
    now_there: "Staat er al", order: "Zelfde plek, later in het jaar",
    amount: (s) => `${s.count} ${s.count === 1 ? "plant" : "planten"}: ${s.rows} ${s.rows === 1 ? "rij" : "rijen"} van ${s.count < s.rows * s.columns ? "hoogstens " : ""}${s.columns}`,
    where: (a) => `Vak van ${a.width} × ${a.length} cm, ${a.x} cm van links en ${a.y} cm van boven.`,
    space: (p, r) => `${p} cm tussen de planten en ${r} cm tussen de rijen.`,
    when: { sow_indoors: (m) => `Zaai binnen voor in ${m}`, sow_bed: (m) => `Zaai voor op een zaaibedje in ${m}`, sow_outdoors: (m) => `Zaai op deze plek in ${m}`, plant_out: (m) => `Plant op deze plek in ${m}`, set_out: (m) => `Poot op deze plek in ${m}`, buy: (m) => `Koop jonge plantjes en zet ze hier in ${m}`, harvest: (m) => `Oogst vanaf ${m}` },
    batches: (n) => `Zaai dit een paar keer opnieuw, steeds twee tot drie weken later (${n} keer). Dan oogst je langer.`,
    reasons: { friends: (r) => `Goede buren: ${r.list}`, soil: (r) => `Groeit goed op ${r.soil}`, sun: () => "De zon klopt hier", glass: () => "Doet het beter in de kas", green: () => "Groenbemester: maakt de grond weer rijk" },
    cautions: {
      rotation: (c) => `Dezelfde familie stond hier in ${c.year}. Beter pas na vier jaar terug, maar er is geen betere plek.`, after_family: (c) => `Komt na ${c.name}, van dezelfde familie. Let extra op ziektes.`,
      enemies: (c) => `Geen goede buur van ${c.list}. Zet er iets anders tussen als dat kan.`, soil_ok: (c) => c.help, soil_poor: (c) => c.help, small: () => "Het is hier krap. Zet er minder neer.",
      sun_less: (c) => `Wil ${c.wants}, dit bed krijgt ${c.sun}. De oogst is dan kleiner.`, sun_poor: (c) => `Wil ${c.wants}, dit bed krijgt ${c.sun}. Dat gaat meestal mis.`,
    },
    tall: "Wordt hoog. Zet het aan de noordkant van het bed, dan houdt het geen zon weg.", tall_south: "Wordt hoog. Zet het aan de zuidkant van het bed, dan houdt het geen zon weg.",
    then: (m) => `Daarna, vanaf ${m}`, stays: "Blijft jaren staan. Hier komt niets achteraan.", rest: "Tot die tijd: dek de grond af met compost of blad.", no_next: "In die tijd kan er niets meer in. Dek de grond af met compost of blad.",
    next_title: "Wat kan er na de oogst?", next_hint: "Op een plek waar vroeg geoogst wordt, past vaak nog een laat gewas. Hier zie je per plek wat dan goed kan.",
    next_none: "Zet eerst planten in je bedden. Dan zie je hier wat er na de oogst kan.", free_now: "Nu vrij", free_from: (m) => `Vrij vanaf ${m}`, empty: "Lege plek", behind: (n) => `Na ${n}`, clear: (n) => `${n} is klaar. Haal de resten weg voor je iets nieuws zaait.`,
    add: "Zet hier neer", winter: "Nu kan er niets in de grond.",
    guide_title: "Zo zet je alles in de moestuin", guide_none: "Er staan nog geen planten in je bedden. Begin met het zaaiadvies, dan staat hier de beschrijving.", print: "Afdrukken",
    guessed: "Deze plant heeft nog geen eigen plek in de tekening. Dit is een voorstel.",
    labels: { place: "Plek in het bed", when: "Wanneer", depth: "Zo diep", sun: "Zon", soil: "Grond", water: "Water", feeding: "Voeding", thinning: "Uitdunnen", care: "Verzorging", friends: "Goede buren", enemies: "Slechte buren", rotation: "Wisselteelt", next: "Na de oogst" },
    calendar: { sow_indoors: "binnen voorzaaien", sow_outdoors: "in de grond zaaien", plant_out: "planten", harvest: "oogsten" }, calendar_now: "In jouw streek", through: "t/m", standing: "Staat er al.", ready: "Kan nu geoogst worden.", over: "Is klaar. Haal hem weg, dan is er weer plek.",
    depth: (d) => (d ? `Zaai ${d} cm diep.` : "Zaai boven op de grond en druk licht aan."), plant_depth: (d) => `Poot ${d} cm diep.`, sprouts: (a, b) => `De eerste plantjes zie je na ${a} tot ${b} dagen`, warm: (c) => `bij minstens ${c}`,
    sun: { full_sun: "volle zon", partial_shade: "halfschaduw", shade: "schaduw" }, sun_text: { full_sun: "Volle zon, minstens 6 uur per dag.", partial_shade: "Halfschaduw is goed: een paar uur zon per dag is genoeg.", shade: "Kan in de schaduw." },
    sun_fit: { good: "Dat past bij dit bed.", ok: "Dit bed krijgt meer zon. Dat kan, als je op warme dagen water geeft.", less: (s) => `Dit bed krijgt ${s}. De oogst is dan kleiner.`, poor: (s) => `Dit bed krijgt ${s}. Kies liever een ander bed.` }, sun_unknown: "Kies bij het bed hoeveel zon het krijgt, dan rekenen we dat mee.",
    ground: { sand: "zand", loam: "leem", clay: "klei", peat: "veen", mixed: "zelf gemengd", potting: "potgrond" }, soil_good: (g) => `Groeit goed op ${g}.`, soil_none: "Losse grond met compost is goed.",
    feeding: { light: "Heeft weinig voeding nodig.", medium: "Heeft gewone voeding nodig.", heavy: "Heeft veel voeding nodig." }, feed_days: (d) => `Geef in het groeiseizoen ongeveer elke ${d} dagen voeding.`,
    water: { low: "Heeft weinig water nodig.", medium: "Heeft gewoon water nodig.", high: "Heeft veel water nodig." }, litres: (l) => `Ongeveer ${l} liter per vierkante meter per week, regen meegerekend.`,
    no_friends: "In dit bed staan nu geen uitgesproken goede buren.", good_ideas: (l) => `Zet er bijvoorbeeld ${l} bij.`, apart: (l) => `${l} staat in hetzelfde bed, maar ver genoeg weg.`, no_enemies: "Geen slechte buren in dit bed.", keep_away: (l) => `Houd dit uit de buurt van ${l}.`,
    rotation: (y) => `Dezelfde familie stond hier in ${y}. Kies volgend jaar een ander bed.`, places: { open: "open grond", raised: "verhoogd bed", greenhouse: "kas", cold_frame: "koude bak", pot: "pot" },
    drawing: (n) => `Plattegrond van ${n}`, or: "of",
  },
  en: {
    title: "Sowing and planting advice", close: "Close", loading: "Working it out…", failed: "That did not work. Please try again.",
    tabs: { advice: "Sowing advice", next: "After the harvest", guide: "Planting guide" },
    based: (parts) => `Based on ${parts}.`, region: (r) => `your region (${r})`, soil: (s) => `the soil in your garden (${s})`, no_soil: "ordinary garden soil, because you have not chosen a soil yet", and: "and",
    choose: "What would you like to sow or plant?", choose_hint: "Choose your crops. Then you see what does best where, and which are good and bad neighbours.",
    search: "Find a crop", now_only: "Possible this month", persons: "For how many people?", fewer: "Fewer", more: "More", chosen: "Chosen", none: "Nothing chosen yet.", nothing: "Nothing found.",
    go: (n) => (n ? `Get advice for ${n} ${n === 1 ? "crop" : "crops"}` : "Choose a crop first"), remove: (n) => `Remove ${n}`,
    no_beds: "You have no beds yet. Draw them in the garden planner first, then we can say what goes where.", planner: "To the garden planner",
    result: "This is how they fit best", friends: "Good neighbours", enemies: "Better kept apart", no_pairs: "These crops do not bother each other.",
    scale: "The usual amounts do not all fit. So this uses fewer plants per crop.",
    unplaced: { room: "No room left for", place: "Does not suit any of your beds:" },
    again: "Choose again", apply: "Put this in my garden", applied: "It is in your garden. You can still move everything in the garden planner.", to_guide: "Read the planting guide",
    now_there: "Already there", order: "Same spot, later in the year",
    amount: (s) => `${s.count} ${s.count === 1 ? "plant" : "plants"}: ${s.rows} ${s.rows === 1 ? "row" : "rows"} of ${s.count < s.rows * s.columns ? "at most " : ""}${s.columns}`,
    where: (a) => `Patch of ${a.width} × ${a.length} cm, ${a.x} cm from the left and ${a.y} cm from the top.`,
    space: (p, r) => `${p} cm between plants and ${r} cm between rows.`,
    when: { sow_indoors: (m) => `Sow indoors in ${m}`, sow_bed: (m) => `Sow in a seedbed in ${m}`, sow_outdoors: (m) => `Sow in this spot in ${m}`, plant_out: (m) => `Plant in this spot in ${m}`, set_out: (m) => `Plant in this spot in ${m}`, buy: (m) => `Buy young plants and put them here in ${m}`, harvest: (m) => `Harvest from ${m}` },
    batches: (n) => `Sow this a few times, two to three weeks apart (${n} times). That gives a longer harvest.`,
    reasons: { friends: (r) => `Good neighbours: ${r.list}`, soil: (r) => `Grows well on ${r.soil}`, sun: () => "The sun is right here", glass: () => "Does better in the greenhouse", green: () => "Green manure: makes the soil rich again" },
    cautions: {
      rotation: (c) => `The same family grew here in ${c.year}. Four years apart is better, but there is no better spot.`, after_family: (c) => `Comes after ${c.name}, from the same family. Watch out for diseases.`,
      enemies: (c) => `Not a good neighbour of ${c.list}. Put something else in between if you can.`, soil_ok: (c) => c.help, soil_poor: (c) => c.help, small: () => "Space is tight here. Put in fewer.",
      sun_less: (c) => `Wants ${c.wants}, this bed gets ${c.sun}. The harvest will be smaller.`, sun_poor: (c) => `Wants ${c.wants}, this bed gets ${c.sun}. That usually goes wrong.`,
    },
    tall: "Grows tall. Put it on the north side of the bed, so it does not take the sun away.", tall_south: "Grows tall. Put it on the south side of the bed, so it does not take the sun away.",
    then: (m) => `After that, from ${m}`, stays: "Stays for years. Nothing follows here.", rest: "Until then: cover the soil with compost or leaves.", no_next: "Nothing can go in at that time. Cover the soil with compost or leaves.",
    next_title: "What can follow the harvest?", next_hint: "Where you harvest early, a late crop often still fits. Here you see per spot what does well then.",
    next_none: "Put plants in your beds first. Then you see here what can follow the harvest.", free_now: "Free now", free_from: (m) => `Free from ${m}`, empty: "Empty spot", behind: (n) => `After ${n}`, clear: (n) => `${n} is finished. Clear what is left before you sow something new.`,
    add: "Put here", winter: "Nothing can go into the ground now.",
    guide_title: "How to put everything in the garden", guide_none: "There are no plants in your beds yet. Start with the sowing advice, then the guide appears here.", print: "Print",
    guessed: "This plant has no spot of its own in the drawing yet. This is a suggestion.",
    labels: { place: "Place in the bed", when: "When", depth: "How deep", sun: "Sun", soil: "Soil", water: "Water", feeding: "Feeding", thinning: "Thinning", care: "Care", friends: "Good neighbours", enemies: "Bad neighbours", rotation: "Crop rotation", next: "After the harvest" },
    calendar: { sow_indoors: "sow indoors", sow_outdoors: "sow in the ground", plant_out: "plant", harvest: "harvest" }, calendar_now: "In your region", through: "to", standing: "Already there.", ready: "Ready to harvest now.", over: "Finished. Take it out and there is room again.",
    depth: (d) => (d ? `Sow ${d} cm deep.` : "Sow on top of the soil and press down lightly."), plant_depth: (d) => `Plant ${d} cm deep.`, sprouts: (a, b) => `The first seedlings show after ${a} to ${b} days`, warm: (c) => `at ${c} or more`,
    sun: { full_sun: "full sun", partial_shade: "partial shade", shade: "shade" }, sun_text: { full_sun: "Full sun, at least 6 hours a day.", partial_shade: "Partial shade is fine: a few hours of sun a day is enough.", shade: "Can grow in the shade." },
    sun_fit: { good: "That suits this bed.", ok: "This bed gets more sun. That is fine if you water on warm days.", less: (s) => `This bed gets ${s}. The harvest will be smaller.`, poor: (s) => `This bed gets ${s}. Better choose another bed.` }, sun_unknown: "Choose how much sun the bed gets, then we take that into account.",
    ground: { sand: "sand", loam: "loam", clay: "clay", peat: "peat", mixed: "own mix", potting: "potting soil" }, soil_good: (g) => `Grows well on ${g}.`, soil_none: "Loose soil with compost is fine.",
    feeding: { light: "Needs little feeding.", medium: "Needs normal feeding.", heavy: "Needs a lot of feeding." }, feed_days: (d) => `In the growing season, feed about every ${d} days.`,
    water: { low: "Needs little water.", medium: "Needs a normal amount of water.", high: "Needs a lot of water." }, litres: (l) => `About ${l} litres per square metre a week, rain included.`,
    no_friends: "There are no real good neighbours in this bed now.", good_ideas: (l) => `You could add ${l}.`, apart: (l) => `${l} is in the same bed, but far enough away.`, no_enemies: "No bad neighbours in this bed.", keep_away: (l) => `Keep this away from ${l}.`,
    rotation: (y) => `The same family grew here in ${y}. Choose another bed next year.`, places: { open: "open ground", raised: "raised bed", greenhouse: "greenhouse", cold_frame: "cold frame", pot: "pot" },
    drawing: (n) => `Plan of ${n}`, or: "or",
  },
  fr: {
    title: "Conseils de semis et de plantation", close: "Fermer", loading: "Calcul en cours…", failed: "Cela n'a pas marché. Réessayez.",
    tabs: { advice: "Conseil de semis", next: "Après la récolte", guide: "Guide de plantation" },
    based: (parts) => `Calculé avec ${parts}.`, region: (r) => `votre région (${r})`, soil: (s) => `le sol de votre potager (${s})`, no_soil: "une terre de jardin ordinaire, car vous n'avez pas encore choisi de sol", and: "et",
    choose: "Que voulez-vous semer ou planter ?", choose_hint: "Choisissez vos cultures. Vous verrez ensuite ce qui va le mieux où, et quels sont les bons et mauvais voisins.",
    search: "Chercher une culture", now_only: "Possible ce mois-ci", persons: "Pour combien de personnes ?", fewer: "Moins", more: "Plus", chosen: "Choisies", none: "Rien de choisi.", nothing: "Rien trouvé.",
    go: (n) => (n ? `Obtenir un conseil pour ${n} ${n === 1 ? "culture" : "cultures"}` : "Choisissez d'abord une culture"), remove: (n) => `Retirer : ${n}`,
    no_beds: "Vous n'avez pas encore de planches. Dessinez-les d'abord dans le planificateur, nous dirons ensuite quoi mettre où.", planner: "Vers le planificateur",
    result: "Voici la meilleure disposition", friends: "Bons voisins", enemies: "À ne pas mettre côte à côte", no_pairs: "Ces cultures ne se gênent pas.",
    scale: "Les quantités habituelles ne tiennent pas toutes. Nous comptons donc moins de plants par culture.",
    unplaced: { room: "Plus de place pour", place: "Ne convient à aucune de vos planches :" },
    again: "Autre choix", apply: "Mettre dans mon potager", applied: "C'est dans votre potager. Vous pouvez encore tout déplacer dans le planificateur.", to_guide: "Lire le guide de plantation",
    now_there: "Déjà en place", order: "Même place, plus tard dans l'année",
    amount: (s) => `${s.count} ${s.count === 1 ? "plant" : "plants"} : ${s.rows} ${s.rows === 1 ? "rang" : "rangs"} de ${s.columns}${s.count < s.rows * s.columns ? " au plus" : ""}`,
    where: (a) => `Zone de ${a.width} × ${a.length} cm, à ${a.x} cm de la gauche et ${a.y} cm du haut.`,
    space: (p, r) => `${p} cm entre les plants et ${r} cm entre les rangs.`,
    when: { sow_indoors: (m) => `Semez à l'intérieur (${m})`, sow_bed: (m) => `Semez en pépinière (${m})`, sow_outdoors: (m) => `Semez en place (${m})`, plant_out: (m) => `Plantez ici (${m})`, set_out: (m) => `Plantez ici (${m})`, buy: (m) => `Achetez de jeunes plants et mettez-les ici (${m})`, harvest: (m) => `Récolte à partir de : ${m}` },
    batches: (n) => `Semez en plusieurs fois, à deux ou trois semaines d'intervalle (${n} fois). La récolte dure plus longtemps.`,
    reasons: { friends: (r) => `Bons voisins : ${r.list}`, soil: (r) => `Pousse bien sur ce sol (${r.soil})`, sun: () => "L'ensoleillement convient", glass: () => "Pousse mieux en serre", green: () => "Engrais vert : enrichit de nouveau le sol" },
    cautions: {
      rotation: (c) => `La même famille poussait ici en ${c.year}. Mieux vaut attendre quatre ans, mais il n'y a pas de meilleure place.`, after_family: (c) => `Vient après une culture de la même famille : ${c.name}. Surveillez les maladies.`,
      enemies: (c) => `Mauvais voisin : ${c.list}. Mettez autre chose entre les deux si possible.`, soil_ok: (c) => c.help, soil_poor: (c) => c.help, small: () => "La place est limitée ici. Mettez-en moins.",
      sun_less: (c) => `Demande : ${c.wants}. Cette planche reçoit : ${c.sun}. La récolte sera plus petite.`, sun_poor: (c) => `Demande : ${c.wants}. Cette planche reçoit : ${c.sun}. Cela échoue le plus souvent.`,
    },
    tall: "Devient haut. Mettez-le au nord de la planche pour ne pas faire d'ombre.", tall_south: "Devient haut. Mettez-le au sud de la planche pour ne pas faire d'ombre.",
    then: (m) => `Ensuite, à partir de : ${m}`, stays: "Reste en place des années. Rien ne suit ici.", rest: "D'ici là : couvrez le sol de compost ou de feuilles.", no_next: "Rien ne peut être mis en terre à ce moment-là. Couvrez le sol de compost ou de feuilles.",
    next_title: "Que mettre après la récolte ?", next_hint: "Là où la récolte est précoce, une culture tardive trouve souvent encore sa place. Voici ce qui convient à chaque endroit.",
    next_none: "Mettez d'abord des plantes dans vos planches. Vous verrez ici ce qui peut suivre la récolte.", free_now: "Libre maintenant", free_from: (m) => `Libre à partir de : ${m}`, empty: "Place vide", behind: (n) => `Après : ${n}`, clear: (n) => `${n} : terminé. Enlevez les restes avant de semer autre chose.`,
    add: "Mettre ici", winter: "Rien ne peut être mis en terre maintenant.",
    guide_title: "Comment tout installer au potager", guide_none: "Il n'y a pas encore de plantes dans vos planches. Commencez par le conseil de semis, le guide apparaîtra ici.", print: "Imprimer",
    guessed: "Cette plante n'a pas encore sa place dans le dessin. Ceci est une proposition.",
    labels: { place: "Place dans la planche", when: "Quand", depth: "Profondeur", sun: "Soleil", soil: "Sol", water: "Eau", feeding: "Fertilisation", thinning: "Éclaircissage", care: "Entretien", friends: "Bons voisins", enemies: "Mauvais voisins", rotation: "Rotation", next: "Après la récolte" },
    calendar: { sow_indoors: "semer à l'intérieur", sow_outdoors: "semer en pleine terre", plant_out: "planter", harvest: "récolter" }, calendar_now: "Dans votre région", through: "à", standing: "Déjà en place.", ready: "Peut être récolté maintenant.", over: "Terminé. Enlevez-le pour libérer la place.",
    depth: (d) => (d ? `Semez à ${d} cm de profondeur.` : "Semez à la surface et tassez légèrement."), plant_depth: (d) => `Plantez à ${d} cm de profondeur.`, sprouts: (a, b) => `Les premières plantules apparaissent après ${a} à ${b} jours`, warm: (c) => `à ${c} au moins`,
    sun: { full_sun: "plein soleil", partial_shade: "mi-ombre", shade: "ombre" }, sun_text: { full_sun: "Plein soleil, au moins 6 heures par jour.", partial_shade: "La mi-ombre convient : quelques heures de soleil par jour suffisent.", shade: "Peut pousser à l'ombre." },
    sun_fit: { good: "Cela convient à cette planche.", ok: "Cette planche reçoit plus de soleil. C'est possible si vous arrosez les jours chauds.", less: (s) => `Cette planche reçoit : ${s}. La récolte sera plus petite.`, poor: (s) => `Cette planche reçoit : ${s}. Choisissez plutôt une autre planche.` }, sun_unknown: "Indiquez l'ensoleillement de la planche et nous en tiendrons compte.",
    ground: { sand: "sable", loam: "limon", clay: "argile", peat: "tourbe", mixed: "mélange maison", potting: "terreau" }, soil_good: (g) => `Pousse bien sur ce sol (${g}).`, soil_none: "Une terre meuble avec du compost convient.",
    feeding: { light: "Demande peu d'engrais.", medium: "Demande une fertilisation normale.", heavy: "Demande beaucoup d'engrais." }, feed_days: (d) => `Pendant la saison, fertilisez environ tous les ${d} jours.`,
    water: { low: "Demande peu d'eau.", medium: "Demande un arrosage normal.", high: "Demande beaucoup d'eau." }, litres: (l) => `Environ ${l} litres par mètre carré et par semaine, pluie comprise.`,
    no_friends: "Pas de très bons voisins dans cette planche pour le moment.", good_ideas: (l) => `Vous pouvez ajouter par exemple : ${l}.`, apart: (l) => `Dans la même planche mais assez loin : ${l}.`, no_enemies: "Pas de mauvais voisins dans cette planche.", keep_away: (l) => `À tenir éloigné de : ${l}.`,
    rotation: (y) => `La même famille poussait ici en ${y}. Choisissez une autre planche l'an prochain.`, places: { open: "pleine terre", raised: "bac surélevé", greenhouse: "serre", cold_frame: "châssis froid", pot: "pot" },
    drawing: (n) => `Plan : ${n}`, or: "ou",
  },
  de: {
    title: "Aussaat- und Pflanzberatung", close: "Schließen", loading: "Wird berechnet…", failed: "Das hat nicht geklappt. Versuch es noch einmal.",
    tabs: { advice: "Aussaatberatung", next: "Nach der Ernte", guide: "Pflanzanleitung" },
    based: (parts) => `Berechnet mit: ${parts}.`, region: (r) => `deine Region (${r})`, soil: (s) => `der Boden in deinem Garten (${s})`, no_soil: "gewöhnlicher Gartenboden, weil du noch keine Bodenart gewählt hast", and: "und",
    choose: "Was möchtest du säen oder pflanzen?", choose_hint: "Wähle deine Kulturen. Danach siehst du, was wo am besten steht und wer gute und schlechte Nachbarn sind.",
    search: "Kultur suchen", now_only: "Diesen Monat möglich", persons: "Für wie viele Personen?", fewer: "Weniger", more: "Mehr", chosen: "Gewählt", none: "Noch nichts gewählt.", nothing: "Nichts gefunden.",
    go: (n) => (n ? `Beratung für ${n} ${n === 1 ? "Kultur" : "Kulturen"}` : "Wähle zuerst eine Kultur"), remove: (n) => `${n} entfernen`,
    no_beds: "Du hast noch keine Beete. Zeichne sie zuerst im Gartenplaner, dann sagen wir dir, was wohin kommt.", planner: "Zum Gartenplaner",
    result: "So passen sie am besten", friends: "Gute Nachbarn", enemies: "Lieber nicht nebeneinander", no_pairs: "Diese Kulturen stören einander nicht.",
    scale: "Die üblichen Mengen passen nicht alle hinein. Deshalb rechnen wir mit weniger Pflanzen pro Kultur.",
    unplaced: { room: "Kein Platz mehr für", place: "Passt in keines deiner Beete:" },
    again: "Andere Auswahl", apply: "In meinen Garten setzen", applied: "Steht in deinem Garten. Im Gartenplaner kannst du alles noch verschieben.", to_guide: "Pflanzanleitung lesen",
    now_there: "Steht schon da", order: "Gleicher Platz, später im Jahr",
    amount: (s) => `${s.count} ${s.count === 1 ? "Pflanze" : "Pflanzen"}: ${s.rows} ${s.rows === 1 ? "Reihe" : "Reihen"} mit je ${s.count < s.rows * s.columns ? "höchstens " : ""}${s.columns}`,
    where: (a) => `Fläche von ${a.width} × ${a.length} cm, ${a.x} cm von links und ${a.y} cm von oben.`,
    space: (p, r) => `${p} cm zwischen den Pflanzen und ${r} cm zwischen den Reihen.`,
    when: { sow_indoors: (m) => `Im Haus vorziehen im ${m}`, sow_bed: (m) => `In einem Saatbeet vorziehen im ${m}`, sow_outdoors: (m) => `Hier säen im ${m}`, plant_out: (m) => `Hier pflanzen im ${m}`, set_out: (m) => `Hier stecken im ${m}`, buy: (m) => `Jungpflanzen kaufen und hier einsetzen im ${m}`, harvest: (m) => `Ernte ab ${m}` },
    batches: (n) => `Säe mehrmals nach, immer zwei bis drei Wochen später (${n}-mal). Dann erntest du länger.`,
    reasons: { friends: (r) => `Gute Nachbarn: ${r.list}`, soil: (r) => `Wächst gut auf diesem Boden (${r.soil})`, sun: () => "Die Sonne passt hier", glass: () => "Wächst besser im Gewächshaus", green: () => "Gründüngung: macht den Boden wieder fruchtbar" },
    cautions: {
      rotation: (c) => `Dieselbe Familie stand hier ${c.year}. Besser sind vier Jahre Abstand, aber es gibt keinen besseren Platz.`, after_family: (c) => `Kommt nach ${c.name} aus derselben Familie. Achte besonders auf Krankheiten.`,
      enemies: (c) => `Kein guter Nachbar: ${c.list}. Setz wenn möglich etwas anderes dazwischen.`, soil_ok: (c) => c.help, soil_poor: (c) => c.help, small: () => "Hier ist es eng. Setz weniger Pflanzen.",
      sun_less: (c) => `Braucht: ${c.wants}. Dieses Beet bekommt: ${c.sun}. Die Ernte wird kleiner.`, sun_poor: (c) => `Braucht: ${c.wants}. Dieses Beet bekommt: ${c.sun}. Das geht meistens schief.`,
    },
    tall: "Wird hoch. Setz es an die Nordseite des Beets, dann nimmt es keine Sonne weg.", tall_south: "Wird hoch. Setz es an die Südseite des Beets, dann nimmt es keine Sonne weg.",
    then: (m) => `Danach, ab ${m}`, stays: "Bleibt jahrelang stehen. Hier folgt nichts.", rest: "Bis dahin: Decke den Boden mit Kompost oder Laub ab.", no_next: "In dieser Zeit kann nichts mehr hinein. Decke den Boden mit Kompost oder Laub ab.",
    next_title: "Was kann nach der Ernte folgen?", next_hint: "Wo du früh erntest, passt oft noch eine späte Kultur. Hier siehst du für jeden Platz, was dann gut geht.",
    next_none: "Setz zuerst Pflanzen in deine Beete. Dann siehst du hier, was nach der Ernte folgen kann.", free_now: "Jetzt frei", free_from: (m) => `Frei ab ${m}`, empty: "Leerer Platz", behind: (n) => `Nach ${n}`, clear: (n) => `${n} ist fertig. Räum die Reste weg, bevor du etwas Neues säst.`,
    add: "Hierher setzen", winter: "Jetzt kann nichts in den Boden.",
    guide_title: "So setzt du alles in den Garten", guide_none: "In deinen Beeten stehen noch keine Pflanzen. Beginne mit der Aussaatberatung, dann steht hier die Anleitung.", print: "Drucken",
    guessed: "Diese Pflanze hat in der Zeichnung noch keinen eigenen Platz. Das hier ist ein Vorschlag.",
    labels: { place: "Platz im Beet", when: "Wann", depth: "Wie tief", sun: "Sonne", soil: "Boden", water: "Wasser", feeding: "Düngen", thinning: "Vereinzeln", care: "Pflege", friends: "Gute Nachbarn", enemies: "Schlechte Nachbarn", rotation: "Fruchtfolge", next: "Nach der Ernte" },
    calendar: { sow_indoors: "im Haus vorziehen", sow_outdoors: "ins Beet säen", plant_out: "pflanzen", harvest: "ernten" }, calendar_now: "In deiner Region", through: "bis", standing: "Steht schon da.", ready: "Kann jetzt geerntet werden.", over: "Ist fertig. Nimm sie heraus, dann ist wieder Platz.",
    depth: (d) => (d ? `${d} cm tief säen.` : "Obenauf säen und leicht andrücken."), plant_depth: (d) => `${d} cm tief stecken.`, sprouts: (a, b) => `Die ersten Pflänzchen zeigen sich nach ${a} bis ${b} Tagen`, warm: (c) => `bei mindestens ${c}`,
    sun: { full_sun: "volle Sonne", partial_shade: "Halbschatten", shade: "Schatten" }, sun_text: { full_sun: "Volle Sonne, mindestens 6 Stunden am Tag.", partial_shade: "Halbschatten ist gut: ein paar Stunden Sonne am Tag reichen.", shade: "Kann im Schatten stehen." },
    sun_fit: { good: "Das passt zu diesem Beet.", ok: "Dieses Beet bekommt mehr Sonne. Das geht, wenn du an warmen Tagen gießt.", less: (s) => `Dieses Beet bekommt: ${s}. Die Ernte wird kleiner.`, poor: (s) => `Dieses Beet bekommt: ${s}. Wähle lieber ein anderes Beet.` }, sun_unknown: "Wähle beim Beet, wie viel Sonne es bekommt, dann rechnen wir das mit ein.",
    ground: { sand: "Sand", loam: "Lehm", clay: "Ton", peat: "Moorboden", mixed: "eigene Mischung", potting: "Pflanzerde" }, soil_good: (g) => `Wächst gut auf diesem Boden (${g}).`, soil_none: "Lockerer Boden mit Kompost ist gut.",
    feeding: { light: "Braucht wenig Dünger.", medium: "Braucht normal viel Dünger.", heavy: "Braucht viel Dünger." }, feed_days: (d) => `Dünge in der Wachstumszeit etwa alle ${d} Tage.`,
    water: { low: "Braucht wenig Wasser.", medium: "Braucht normal viel Wasser.", high: "Braucht viel Wasser." }, litres: (l) => `Etwa ${l} Liter pro Quadratmeter und Woche, Regen mitgerechnet.`,
    no_friends: "In diesem Beet stehen gerade keine besonders guten Nachbarn.", good_ideas: (l) => `Gut dazu passen zum Beispiel: ${l}.`, apart: (l) => `Im selben Beet, aber weit genug weg: ${l}.`, no_enemies: "Keine schlechten Nachbarn in diesem Beet.", keep_away: (l) => `Halte Abstand zu: ${l}.`,
    rotation: (y) => `Dieselbe Familie stand hier ${y}. Wähle nächstes Jahr ein anderes Beet.`, places: { open: "Freiland", raised: "Hochbeet", greenhouse: "Gewächshaus", cold_frame: "Frühbeet", pot: "Topf" },
    drawing: (n) => `Plan von ${n}`, or: "oder",
  },
};

const TABS = ["advice", "next", "guide"];
const ACTIONS = ["sow_indoors", "sow_outdoors", "plant_out", "harvest"];
const SHOWN = 24; // crops in the list before searching
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const STYLES = `
  :host { --surface: #fffdf6; --inner: #f4f1e4; --text: #263022; --muted: #5d6854; --green: #2f6f38; --soft: #e3f2d9; --line: #d9dfcb; --good: #dcf1d6; --good-text: #28602f; --warn: #fdf0c8; --warn-text: #5c4400; --bad: #f9d9d2; --bad-text: #8a2b16; --soil: #e9dcc3; --there: #cfc7b2; }
  :host([dark]) { --surface: #23281d; --inner: #2d3425; --text: #eef0e4; --muted: #b3bca5; --green: #a5dc97; --soft: #34432b; --line: #46523b; --good: #2c4a2a; --good-text: #c4ecba; --warn: #4a3f1c; --warn-text: #f6dfa0; --bad: #56291f; --bad-text: #ffc9bc; --soil: #3d3524; --there: #5a5441; }
  * { box-sizing: border-box; }
  dialog { width: min(1040px, 100vw); height: min(900px, 100dvh); max-width: none; max-height: none; padding: 0; border: 0; border-radius: 22px; background: var(--surface); color: var(--text); font: 400 1rem/1.5 inherit; font-family: inherit; box-shadow: 0 20px 60px rgba(0,0,0,.35); overflow: hidden; }
  dialog[open] { display: flex; flex-direction: column; }
  dialog::backdrop { background: rgba(20,28,16,.55); }
  header { display: flex; align-items: center; gap: 12px; padding: 16px 20px 0; }
  h2, h3, h4, p, ul, dl, dd { margin: 0; }
  h2 { flex: 1; font-size: 1.3rem; line-height: 1.25; text-wrap: balance; }
  h3 { font-size: 1.12rem; }
  h4 { font-size: 1rem; }
  button { font: inherit; font-weight: 700; color: var(--green); background: var(--soft); border: 0; border-radius: 999px; padding: 8px 16px; min-height: 44px; cursor: pointer; }
  button.main, button[aria-selected="true"], button[aria-pressed="true"] { background: #2f6f38; color: #fff; }
  button:disabled { opacity: .55; cursor: default; }
  :focus-visible { outline: 3px solid #e0a92b; outline-offset: 2px; }
  .x { width: 44px; padding: 0; font-size: 1.4rem; line-height: 1; flex: none; }
  nav { display: flex; gap: 8px; padding: 12px 20px; overflow-x: auto; border-bottom: 1px solid var(--line); flex: none; }
  nav button { white-space: nowrap; }
  main { flex: 1; overflow-y: auto; padding: 18px 20px 28px; display: flex; flex-direction: column; gap: 18px; overscroll-behavior: contain; }
  .mut { color: var(--muted); font-size: .92rem; }
  .head { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: end; justify-content: space-between; }
  .head > div { flex: 1 1 320px; max-width: 68ch; }
  .tools { display: flex; flex-wrap: wrap; gap: 10px 20px; align-items: end; }
  label.find { flex: 1 1 240px; display: grid; gap: 4px; font-weight: 700; }
  input[type="search"] { font: inherit; color: inherit; background: var(--inner); border: 1px solid var(--line); border-radius: 12px; padding: 9px 12px; min-height: 44px; width: 100%; }
  .step { display: grid; gap: 4px; font-weight: 700; }
  .step div { display: flex; align-items: center; gap: 10px; }
  .step button { width: 44px; padding: 0; }
  .step output { min-width: 1.5em; text-align: center; font-variant-numeric: tabular-nums; }
  .crops { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 8px; padding: 0; list-style: none; }
  .crops button { width: 100%; height: 100%; display: flex; align-items: center; gap: 8px; text-align: start; border-radius: 14px; padding: 6px 10px; background: var(--inner); color: var(--text); font-weight: 600; line-height: 1.25; }
  .crops span { min-width: 0; overflow-wrap: anywhere; hyphens: auto; }
  .crops button[aria-pressed="true"] { background: #2f6f38; color: #fff; }
  .crops img { width: 34px; height: 34px; flex: none; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; padding: 0; list-style: none; }
  .chips button { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; }
  .chips img { width: 26px; height: 26px; }
  .go { position: sticky; bottom: -28px; margin: 0 -20px -28px; padding: 12px 20px; background: var(--surface); border-top: 1px solid var(--line); display: flex; flex-wrap: wrap; gap: 10px; }
  .pairs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 10px; }
  .pairs > div, .msg { border-radius: 14px; padding: 10px 14px; }
  .pairs ul { padding-inline-start: 1.1em; }
  .good { background: var(--good); color: var(--good-text); }
  .bad { background: var(--bad); color: var(--bad-text); }
  .warn { background: var(--warn); color: var(--warn-text); }
  .bed { display: grid; grid-template-columns: minmax(150px, 260px) minmax(0, 1fr); gap: 14px 22px; padding-top: 18px; border-top: 1px solid var(--line); }
  .bed > header { grid-column: 1 / -1; padding: 0; display: block; }
  .bed svg { width: 100%; height: auto; max-height: 420px; position: sticky; top: 0; }
  .list { display: grid; gap: 18px; padding: 0; list-style: none; align-content: start; }
  .list > li, .plant { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 4px 12px; }
  .list img, .plant > img { width: 44px; height: 44px; }
  .num { display: inline-grid; place-items: center; min-width: 1.6em; height: 1.6em; border-radius: 999px; background: #2f6f38; color: #fff; font-size: .82rem; font-weight: 700; padding: 0 .4em; margin-inline-end: 6px; }
  .notes { display: grid; gap: 4px; padding: 0; list-style: none; margin-top: 6px; }
  .notes li { padding-inline-start: 22px; position: relative; font-size: .94rem; }
  .notes li::before { position: absolute; inset-inline-start: 0; font-weight: 700; content: "✓"; color: var(--green); }
  .notes li.c::before { content: "!"; color: var(--bad-text); inset-inline-start: 5px; }
  .then { margin-top: 8px; padding: 8px 12px; border-radius: 12px; background: var(--inner); font-size: .94rem; }
  .then ul { margin-top: 2px; padding-inline-start: 1.1em; }
  .free { display: grid; gap: 8px; padding-top: 16px; border-top: 1px solid var(--line); }
  .free .picks { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr)); gap: 10px; padding: 0; list-style: none; }
  .free .picks > li { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 2px 10px; background: var(--inner); border-radius: 14px; padding: 10px 12px; align-content: start; }
  .free .picks > li > div { min-width: 0; }
  .free .picks img { width: 40px; height: 40px; }
  .free .picks button { grid-column: 2; justify-self: start; margin-top: 4px; }
  .tag { display: inline-block; border-radius: 999px; padding: 1px 10px; font-size: .86rem; font-weight: 700; background: var(--inner); color: var(--text); }
  .tag.now { background: var(--good); color: var(--good-text); }
  .plant + .plant { margin-top: 22px; }
  .plant dl { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 10px 20px; margin-top: 6px; }
  dt { font-weight: 700; color: var(--green); font-size: .92rem; }
  dd { font-size: .95rem; }
  dd.hot { color: var(--bad-text); }
  :host([dark]) dd.hot, :host([dark]) .notes li.c::before { color: var(--bad-text); }
  @media (max-width: 640px) {
    dialog { width: 100vw; height: 100dvh; border-radius: 0; }
    header { padding: 12px 14px 0; }
    nav { gap: 6px; padding: 10px 14px; }
    nav button { padding: 8px 11px; font-size: .92rem; }
    main { padding-inline: 14px; }
    .go { margin-inline: -14px; padding-inline: 14px; }
    .bed { grid-template-columns: minmax(0, 1fr); }
    .bed svg { position: static; max-height: 300px; }
    .crops { grid-template-columns: repeat(auto-fill, minmax(142px, 1fr)); }
  }
`;

const PRINT = `@page { margin: 12mm; } body { font: 9pt/1.35 system-ui, sans-serif; color: #111; margin: 0; } h1 { font-size: 16pt; margin: 0 0 4mm; } h3 { font-size: 13pt; margin: 0; } h4 { font-size: 11pt; margin: 0; } ul { margin: 0; padding-inline-start: 4mm; } .num { margin-inline-end: 1.5mm; } .num::after { content: "."; } p, dd, dl { margin: 0; } img { width: 9mm; height: 9mm; float: inline-start; margin-inline-end: 2mm; }
  .bed { break-before: page; } .bed:first-of-type { break-before: auto; } .bed svg { width: 60mm; max-height: 90mm; margin: 4mm 0; } .plant { break-inside: avoid; border-top: 1px solid #bbb; padding: 3mm 0; } dl { clear: both; columns: 3; column-gap: 6mm; padding-top: 1mm; } dl > div { break-inside: avoid; margin-bottom: 2mm; } dt { font-weight: 700; }
  :root { --soil: #efe6d2; --there: #ddd5c0; --good: #dcf1d6; --text: #111; --line: #999; --green: #2f6f38; }`;

export class MoestuinGardenAdvice extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `<style>${STYLES}</style><dialog aria-labelledby="t"><header><h2 id="t"></h2><button class="x" data-close>×</button></header><nav role="tablist"></nav><main tabindex="-1"></main></dialog>`;
    Object.assign(this, { _tab: "advice", _chosen: [], _query: "", _now: false, _persons: 2, _result: null, _facts: null, _state: "loading", _done: false, _busy: false });
    const root = this.shadowRoot;
    root.addEventListener("click", (ev) => this._click(ev));
    root.addEventListener("input", (ev) => { if (ev.target.type === "search") { this._query = ev.target.value; this._list(); } });
    root.querySelector("dialog").addEventListener("click", (ev) => ev.target === ev.currentTarget && ev.currentTarget.close());
    root.querySelector("dialog").addEventListener("close", () => this.dispatchEvent(new CustomEvent("advice-closed")));
  }

  set context(context) {
    const before = this._context;
    this._context = context;
    this.toggleAttribute("dark", Boolean(context.dark));
    if (!before && context.persons) this._persons = context.persons;
  }

  /** The rules, when the host has them already. */
  set rules(rules) { this._rules = rules; }

  get _t() { return TEXTS[this._context.language] || TEXTS.en; }

  /** Open the window on one of the parts: advice, next or guide. */
  async open(tab = "advice") {
    this._tab = tab;
    this._result = null;
    this._done = false;
    const dialog = this.shadowRoot.querySelector("dialog");
    if (!dialog.open) dialog.showModal();
    await this._load();
  }

  async _load() {
    this._state = this._facts ? "ready" : "loading";
    this._render();
    try {
      this._rules ??= await import(new URL(`./moestuin-garden-planting.js${new URL(import.meta.url).search}`, import.meta.url).href);
      this._facts = await this._context.load();
      this._crops = new Map(this._facts.crops.map((crop) => [crop.id, crop]));
      this._chosen = this._chosen.filter((id) => this._crops.has(id));
      this._state = "ready";
    } catch (err) {
      console.error("Harvestino: could not make the sowing advice", err);
      this._state = "failed";
    }
    this._render();
  }

  // ---------- words ----------

  // A month of the garden year, with the year when it is not this one.
  _month(month) {
    const { start, year, now } = this._facts, calendar = (m) => year + Math.floor((m + start - 2) / 12);
    const name = new Intl.DateTimeFormat(this._context.language, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2027, (month + start - 2) % 12, 1)));
    return calendar(month) === calendar(now) ? name : `${name} ${calendar(month)}`;
  }

  _names(list, word = this._t.and) { return list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} ${word} ${list.at(-1)}`; }

  _range(months) {
    if (months.length === 12) return "";
    const name = (m) => new Intl.DateTimeFormat(this._context.language, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2027, m - 1, 1)));
    return months.filter((m) => !months.includes(((m + 10) % 12) + 1)).map((first) => {
      let last = first;
      while (months.includes((last % 12) + 1)) last = (last % 12) + 1;
      return first === last ? name(first) : `${name(first)} ${this._t.through} ${name(last)}`;
    }).join(", ");
  }

  _degrees(c) { return this._context.fahrenheit ? `${Math.round(c * 1.8 + 32)} °F` : `${c} °C`; }

  // What to do when: raise it first, then into the bed, then the harvest.
  _steps(option, harvest = true) {
    const w = this._t.when, parts = [];
    if (option.sow != null) parts.push(w[option.sow_action === "sow_indoors" ? "sow_indoors" : "sow_bed"](this._month(option.sow)));
    parts.push(w[option.buy ? "buy" : option.action](this._month(option.ground)));
    if (harvest && option.harvest != null) parts.push(w.harvest(this._month(option.harvest)));
    return `${parts.join(". ")}.`;
  }

  _notes(item) {
    const t = this._t;
    const fill = (n) => ({ ...n, list: this._names(n.names ?? []), soil: t.ground[n.ground], sun: t.sun[n.sun], wants: t.sun[n.wants] });
    return `<ul class="notes">${item.reasons.map((r) => `<li>${esc(t.reasons[r.code](fill(r)))}</li>`).join("")}${(item.cautions ?? []).map((c) => [t.cautions[c.code](fill(c))]).filter(([text]) => text).map(([text]) => `<li class="c">${esc(text)}</li>`).join("")}</ul>`;
  }

  _next(next) {
    const t = this._t;
    if (!next) return `<p>${esc(t.stays)}</p>`;
    if (!next.picks.length) return `<p><b>${esc(t.then(this._month(next.from)))}:</b> ${esc(t.no_next)}</p>`;
    const first = Math.min(...next.picks.map((p) => p.option.ground));
    return `<p><b>${esc(t.then(this._month(first)))}</b></p>${first > next.from + 1 ? `<p>${esc(t.rest)}</p>` : ""}<ul>${next.picks.map((p) => `<li><b>${esc(p.name)}</b>. ${esc(p.green ? t.reasons.green() : this._steps(p.option))}</li>`).join("")}</ul>`;
  }

  // ---------- drawing ----------

  // A bed from above. Something that comes later in the same spot is a dashed line.
  _plan(bed, things, numbers = new Map()) {
    const drawn = [], icon = (o, s) => { const src = this._src(o.crop_id); return src ? `<image href="${esc(src)}" x="${o.x + o.width / 2 - s / 2}" y="${o.y + o.length / 2 - s / 2}" width="${s}" height="${s}"/>` : ""; };
    const unit = Math.max(bed.width, bed.length) / 100, labels = [];
    // What is already picked makes room in the advice.
    const parts = things.filter((o) => !(this._result && o.done)).sort((a, b) => a.from - b.from).map((o) => {
      const later = drawn.some((d) => o.x < d.x + d.width && d.x < o.x + o.width && o.y < d.y + d.length && d.y < o.y + o.length);
      drawn.push(o);
      const s = Math.min(o.width * 0.8, o.length * 0.8, 22 * unit), number = numbers.get(o);
      // In the corner of the spot, and never bigger than a low row of plants.
      const font = Math.max(3 * unit, Math.min(6 * unit, o.length * 0.5, o.width * 0.5)), edge = Math.min(font, o.length / 2, o.width / 2);
      if (number) labels.push(`<g transform="translate(${later ? o.x + o.width - edge : o.x + edge} ${later ? o.y + o.length - edge : o.y + edge})"><circle r="${font * 0.75}" fill="#2f6f38"/><text text-anchor="middle" dominant-baseline="central" font-size="${font}" font-weight="700" fill="#fff">${number}</text></g>`);
      return `<g><title>${esc(o.name)}</title><rect x="${o.x + unit / 2}" y="${o.y + unit / 2}" width="${Math.max(1, o.width - unit)}" height="${Math.max(1, o.length - unit)}" rx="${2 * unit}" fill="${later ? "none" : o.fresh || !this._result ? "var(--good)" : "var(--there)"}" stroke="${later ? "var(--text)" : "var(--green)"}" stroke-width="${unit * 0.6}" ${later ? `stroke-dasharray="${2.5 * unit}"` : ""}/>${later ? "" : icon(o, s)}</g>`;
    });
    const path = (points) => `M${points.map((p) => p.map((v) => Math.round(v * 10) / 10).join(" ")).join("L")}Z`;
    const ground = isShaped(bed)
      ? `<path d="${path(corners(bed))}" fill="var(--soil)" stroke="var(--line)" stroke-width="${unit}"/>${cutoutsOf(bed).map((c) => `<path d="${path(holeCorners(c))}" fill="var(--surface, #fff)" stroke="var(--line)" stroke-width="${unit}"/>`).join("")}`
      : `<rect width="${bed.width}" height="${bed.length}" rx="${2 * unit}" fill="var(--soil)" stroke="var(--line)" stroke-width="${unit}"/>`;
    return `<svg viewBox="${-unit} ${-unit} ${bed.width + 2 * unit} ${bed.length + 2 * unit}" role="img" aria-label="${esc(this._t.drawing(bed.name))}">${ground}${parts.join("")}${labels.join("")}</svg>`;
  }

  _src(id) { return id && this._context.icon({ crop_id: id, icon: this._crops.get(id)?.icon }); }

  _img(id) { const src = this._src(id); return src ? `<img src="${esc(src)}" alt="" loading="lazy">` : "<span></span>"; }

  _bedLine(bed) {
    const t = this._t, metres = (cm) => (cm / 100).toLocaleString(this._context.language);
    return [t.places[bed.location], `${metres(bed.width)} × ${metres(bed.length)} m`, bed.ground && t.ground[bed.ground], bed.sun && t.sun[bed.sun]].filter(Boolean).join(" · ");
  }

  // ---------- the parts ----------

  _render() {
    const t = this._t, root = this.shadowRoot, main = root.querySelector("main");
    root.querySelector("dialog").lang = this._context.language;
    root.querySelector("h2").textContent = t.title;
    root.querySelector("[data-close]").setAttribute("aria-label", t.close);
    root.querySelector("nav").innerHTML = TABS.map((tab) => `<button role="tab" data-tab="${tab}" aria-selected="${tab === this._tab}">${esc(t.tabs[tab])}</button>`).join("");
    main.innerHTML = this._state === "loading" ? `<p class="mut">${esc(t.loading)}</p>` : this._state === "failed" ? `<p class="msg bad">${esc(t.failed)}</p>` : this[`_part_${this._tab}`]();
    main.scrollTop = 0;
    if (main.querySelector(".crops")) this._list();
  }

  _based() {
    const t = this._t, { soil } = this._facts;
    return `<p class="mut">${esc(t.based(this._names([this._context.region && t.region(this._context.region), soil ? t.soil(t.ground[soil]) : t.no_soil].filter(Boolean))))}</p>`;
  }

  _part_advice() {
    const t = this._t;
    if (this._result) return this._advice();
    return `<div class="head"><div><h3>${esc(t.choose)}</h3><p>${esc(t.choose_hint)}</p>${this._based()}</div></div>
      ${this._facts.beds.length ? "" : this._noBeds()}
      <div class="tools"><label class="find">${esc(t.search)}<input type="search" value="${esc(this._query)}" autocomplete="off"></label>
        <button data-now aria-pressed="${this._now}">${esc(t.now_only)}</button>
        <div class="step" role="group" aria-label="${esc(t.persons)}">${esc(t.persons)}<div><button data-persons="-1" aria-label="${esc(t.fewer)}">−</button><output>${this._persons}</output><button data-persons="1" aria-label="${esc(t.more)}">+</button></div></div></div>
      <ul class="crops"></ul>
      <div class="go"><div style="flex: 1 1 100%"><ul class="chips" aria-label="${esc(t.chosen)}"></ul></div><button class="main" data-go></button></div>`;
  }

  _noBeds() {
    const t = this._t;
    return `<div class="msg warn"><p>${esc(t.no_beds)}</p>${this._context.planner ? `<button data-planner style="margin-top: 8px">${esc(t.planner)}</button>` : ""}</div>`;
  }

  // Only the list and the choice, so the search field keeps its cursor.
  _list() {
    const t = this._t, root = this.shadowRoot, words = plain(this._query).split(/\s+/).filter(Boolean), { now, beds } = this._facts;
    const places = beds.length ? [...new Set(beds.map((b) => b.location))] : ["open"];
    const starts = (crop) => places.some((p) => crop.options[p]?.some((o) => (o.sow ?? o.ground) === now));
    const found = this._facts.crops.filter((crop) => crop.kind !== "green_manure" && (words.length ? words.every((w) => plain(crop.name).includes(w)) : crop.common || (this._now && !crop.extended)) && (!this._now || starts(crop)));
    found.sort((a, b) => Number(!plain(a.name).startsWith(words[0] ?? "")) - Number(!plain(b.name).startsWith(words[0] ?? "")) || Number(b.common) - Number(a.common) || a.name.localeCompare(b.name));
    root.querySelector(".crops").innerHTML = found.slice(0, words.length || this._now ? SHOWN * 2 : SHOWN * 3).map((crop) => `<li><button data-crop="${crop.id}" aria-pressed="${this._chosen.includes(crop.id)}">${this._img(crop.id)}<span>${esc(crop.name)}</span></button></li>`).join("") || `<li class="mut">${esc(t.nothing)}</li>`;
    this._choice();
  }

  _choice() {
    const t = this._t, root = this.shadowRoot, go = root.querySelector("[data-go]");
    for (const button of root.querySelectorAll("[data-crop]")) button.setAttribute("aria-pressed", this._chosen.includes(button.dataset.crop));
    root.querySelector(".chips").innerHTML = this._chosen.map((id) => { const { name } = this._crops.get(id); return `<li><button data-drop="${id}" aria-label="${esc(t.remove(name))}">${this._img(id)}${esc(name)} ×</button></li>`; }).join("") || `<li class="mut">${esc(t.none)}</li>`;
    go.textContent = t.go(this._chosen.length);
    go.disabled = !this._chosen.length;
  }

  _advice() {
    const t = this._t, r = this._result, name = (id) => this._crops.get(id).name;
    const pair = (list) => `<ul>${list.map(([a, b]) => `<li>${esc(`${name(a)} ${t.and} ${name(b)}`)}</li>`).join("")}</ul>`;
    let number = 0;
    const beds = r.beds.map((bed) => {
      const spots = r.spots.filter((s) => s.bed_id === bed.id).sort((a, b) => a.option.ground - b.option.ground || a.area.y - b.area.y || a.area.x - b.area.x);
      if (!spots.length) return "";
      const numbers = new Map(), own = this._facts.beds.find((b) => b.id === bed.id);
      const rows = spots.map((s) => {
        number += 1;
        numbers.set(bed.things.find((o) => o.fresh && o.crop_id === s.crop_id), number);
        const crop = this._crops.get(s.crop_id);
        return `<li>${this._img(s.crop_id)}<div><h4><span class="num">${number}</span>${esc(s.name)}</h4>
          <p><b>${esc(this._steps(s.option))}</b></p><p>${esc(t.amount(s))}. ${esc(t.space(crop.spacing_cm, crop.row_spacing_cm || Math.max(crop.spacing_cm, 20)))}</p><p class="mut">${esc(t.where(s.area))}</p>
          ${this._notes(s)}${s.tall && own.length + own.width > 150 ? `<p class="mut">${esc(this._facts.south ? t.tall_south : t.tall)}</p>` : ""}${s.batches > 1 ? `<p class="mut">${esc(t.batches(s.batches))}</p>` : ""}
          <div class="then">${this._next(s.next)}</div></div></li>`;
      }).join("");
      return `<section class="bed"><header><h3>${esc(bed.name)}</h3><p class="mut">${esc(this._bedLine(own))}</p></header><div>${this._plan(bed, bed.things, numbers)}</div><ul class="list">${rows}</ul></section>`;
    }).join("");
    const { friends, enemies } = r.pairs;
    return `<div class="head"><div><h3>${esc(t.result)}</h3>${this._based()}</div></div>
      ${this._facts.beds.length ? "" : this._noBeds()}
      ${friends.length || enemies.length ? `<div class="pairs">${friends.length ? `<div class="good"><h4>${esc(t.friends)}</h4>${pair(friends)}</div>` : ""}${enemies.length ? `<div class="bad"><h4>${esc(t.enemies)}</h4>${pair(enemies)}</div>` : ""}</div>` : this._chosen.length > 1 ? `<p class="msg good">${esc(t.no_pairs)}</p>` : ""}
      ${r.scale < 1 ? `<p class="msg warn">${esc(t.scale)}</p>` : ""}
      ${["room", "place"].map((reason) => { const list = r.unplaced.filter((u) => u.reason === reason); return list.length ? `<p class="msg bad">${esc(t.unplaced[reason])} ${esc(this._names(list.map((u) => name(u.crop_id))))}.</p>` : ""; }).join("")}
      ${this._error ? `<p class="msg bad" role="alert">${esc(this._error)}</p>` : ""}
      ${beds}
      <div class="go">${this._done ? `<p class="msg good" role="status">${esc(t.applied)}</p><button class="main" data-tab="guide">${esc(t.to_guide)}</button>` : r.spots.length ? `<button class="main" data-apply ${this._busy ? "disabled" : ""}>${esc(t.apply)}</button>` : ""}<button data-again>${esc(t.again)}</button></div>`;
  }

  _part_next() {
    const t = this._t, { now, beds } = this._facts;
    if (!beds.length) return this._noBeds();
    const spots = this._rules.followUps(this._facts, this._persons);
    this._free = spots;
    return `<div class="head"><div><h3>${esc(t.next_title)}</h3><p>${esc(t.next_hint)}</p>${this._based()}</div></div>
      ${this._error ? `<p class="msg bad" role="alert">${esc(this._error)}</p>` : ""}
      ${spots.map((s, i) => {
        const first = Math.min(...s.picks.map((p) => p.option.ground)), wait = s.picks.length && first > s.from + 1;
        return `<section class="free"><div><span class="tag ${s.from === now ? "now" : ""}">${esc(s.from === now ? t.free_now : t.free_from(this._month(s.from)))}</span></div>
          <h4>${esc(s.bed)}: ${esc(s.after ? t.behind(s.after) : t.empty)}</h4><p class="mut">${esc(t.where(s.area))}</p>
          ${s.clear ? `<p>${esc(t.clear(s.after))}</p>` : ""}${!s.picks.length ? `<p>${esc(t.no_next)}</p>` : wait ? `<p>${s.from === now ? `${esc(t.winter)} ` : ""}${esc(t.rest)}</p>` : ""}
          <ul class="picks">${s.picks.map((p, j) => `<li>${this._img(p.crop_id)}<div><b>${esc(p.name)}</b><p>${esc(this._steps(p.option))}</p>${this._notes({ reasons: p.reasons.filter((r) => r.code !== "sun") })}</div><button data-add="${i}:${j}" ${this._busy ? "disabled" : ""}>${esc(t.add)}</button></li>`).join("")}</ul></section>`;
      }).join("") || `<p class="msg warn">${esc(t.next_none)}</p>`}`;
  }

  _part_guide() {
    const t = this._t, beds = this._rules.guide(this._facts, this._persons).filter((b) => b.plants.length);
    if (!beds.length) return `<p class="msg warn">${esc(t.guide_none)}</p><div><button class="main" data-tab="advice">${esc(t.tabs.advice)}</button></div>`;
    return `<div class="head"><div><h3>${esc(t.guide_title)}</h3>${this._based()}</div><button data-print>${esc(t.print)}</button></div>${beds.map((b) => this._guideBed(b)).join("")}`;
  }

  _guideBed({ bed, plants, things }) {
    const numbers = new Map();
    const items = plants.map((p, i) => { numbers.set(things.find((o) => o.id === p.plant.id), i + 1); return `<article class="plant">${this._img(p.plant.crop_id)}<div><h4><span class="num">${i + 1}</span>${esc(p.plant.name)}</h4><p>${esc(this._state_line(p))}</p></div>${this._facts_of(p, bed)}</article>`; }).join("");
    return `<section class="bed"><header><h3>${esc(bed.name)}</h3><p class="mut">${esc(this._bedLine(bed))}</p></header><div>${this._plan(bed, things, numbers)}</div><div>${items}</div></section>`;
  }

  _state_line({ plant, start }) {
    const t = this._t;
    if (plant.start || plant.state === "planned") return start ? this._steps(start) : "";
    return plant.state === "ready" ? t.ready : plant.state === "over" || plant.state === "picked" ? t.over : t.standing;
  }

  _facts_of(p, bed) {
    const t = this._t, { plant, crop } = p, tips = plant.tips ?? {}, done = plant.state === "over" || plant.state === "picked";
    const names = (ids) => ids.map((id) => this._crops.get(id)).filter((c) => c && !c.extended).slice(0, 4).map((c) => c.name);
    const months = ACTIONS.filter((a) => plant.months?.[a]?.length && this._range(plant.months[a])).map((a) => `${t.calendar[a]}: ${this._range(plant.months[a])}`);
    const depth = crop && [crop.depth != null && t.depth(crop.depth.toLocaleString(this._context.language) === "0" ? 0 : crop.depth.toLocaleString(this._context.language)), crop.sprouts && `${t.sprouts(...crop.sprouts)}${plant.germination_min_c != null ? `, ${t.warm(this._degrees(plant.germination_min_c))}` : ""}.`, crop.plant_depth && t.plant_depth(crop.plant_depth)].filter(Boolean).join(" ");
    const fit = p.sun && t.sun_fit[p.sun], sun = plant.sun && [t.sun_text[plant.sun], fit ? (typeof fit === "function" ? fit(t.sun[bed.sun]) : fit) : bed.sun ? "" : t.sun_unknown].filter(Boolean).join(" ");
    const ideas = crop ? names(crop.friends) : [], foes = crop ? names(crop.enemies) : [];
    const rows = [
      ["place", [`${t.where(p.area)} ${t.amount(p)}. ${t.space(p.spacing_cm, p.row_cm)}`, p.tall && (this._facts.south ? t.tall_south : t.tall), p.guessed && t.guessed]],
      ["when", [months.length && `${t.calendar_now}: ${months.join("; ")}.`]],
      ["depth", [(plant.start || plant.state === "planned") && depth]],
      ["sun", [sun], p.sun === "less" || p.sun === "poor"],
      ["soil", [p.soil ? (p.soil.fit === "good" ? t.soil_good(t.ground[bed.ground]) : p.soil.help) : t.soil_none], p.soil?.fit === "poor"],
      ["thinning", [tips.thinning]],
      ["water", [t.water[plant.water], plant.water_l_m2_week && t.litres(plant.water_l_m2_week), tips.water]],
      ["feeding", [t.feeding[plant.feeding], plant.feed_days && t.feed_days(plant.feed_days), tips.fertilizer]],
      ["friends", crop ? [p.friends.length ? `${this._names(p.friends)}.` : t.no_friends, !p.friends.length && ideas.length && t.good_ideas(this._names(ideas, t.or))] : []],
      ["enemies", crop ? [p.enemies.length ? `${this._names(p.enemies)}. ${t.cautions.enemies({ list: this._names(p.enemies) })}` : p.apart.length ? t.apart(this._names(p.apart)) : t.no_enemies, !p.enemies.length && foes.length && t.keep_away(this._names(foes, t.and))] : [], p.enemies.length > 0],
      ["rotation", [p.rotation && t.rotation(p.rotation)], true],
      ["care", [tips.care]],
    ];
    const text = (done ? [] : rows).map(([key, lines, hot]) => [key, lines.filter(Boolean).join(" "), hot]).filter(([, line]) => line);
    return `<dl>${text.map(([key, line, hot]) => `<div><dt>${esc(t.labels[key])}</dt><dd class="${hot ? "hot" : ""}">${esc(line)}</dd></div>`).join("")}${crop ? `<div><dt>${esc(t.labels.next)}</dt><dd>${this._next(p.next)}</dd></div>` : ""}</dl>`;
  }

  // ---------- actions ----------

  _click(ev) {
    const el = ev.target.closest?.("button");
    if (!el || el.disabled) return;
    const d = el.dataset;
    if ("close" in d) this.shadowRoot.querySelector("dialog").close();
    else if (d.tab) { this._tab = d.tab; this._error = null; this._render(); this.shadowRoot.querySelector(`nav [data-tab="${d.tab}"]`).focus(); }
    else if (d.crop || d.drop) { const id = d.crop ?? d.drop; this._chosen = this._chosen.includes(id) ? this._chosen.filter((o) => o !== id) : [...this._chosen, id]; this._choice(); }
    else if ("now" in d) { this._now = !this._now; el.setAttribute("aria-pressed", this._now); this._list(); }
    else if (d.persons) { this._persons = Math.max(1, Math.min(12, this._persons + Number(d.persons))); this.shadowRoot.querySelector("output").textContent = this._persons; }
    else if ("go" in d) { this._result = this._rules.advise(this._facts, this._chosen, this._persons); this._done = false; this._error = null; this._render(); this.shadowRoot.querySelector("main").focus(); }
    else if ("again" in d) { this._result = null; if (this._done) this._chosen = []; this._done = false; this._error = null; this._render(); }
    else if ("apply" in d) this._save(this._result.spots.map((s) => ({ crop_id: s.crop_id, bed_id: s.bed_id, area: s.area, ...(s.count ? { count: s.count } : {}) })), true);
    else if (d.add) { const [i, j] = d.add.split(":").map(Number), spot = this._free[i]; this._save([{ crop_id: spot.picks[j].crop_id, bed_id: spot.bed_id, area: spot.picks[j].area }]); }
    else if ("planner" in d) { this.shadowRoot.querySelector("dialog").close(); this._context.planner(); }
    else if ("print" in d) this._print();
  }

  async _save(crops, all = false) {
    this._busy = true;
    this._error = null;
    this._render();
    try {
      const saved = await this._context.apply({ crops, arrange: this._rules.guessedSpots(this._facts, crops.map((c) => c.bed_id), this._persons) });
      if (saved !== false) {
        if (all) this._done = true;
        const result = this._result;
        this._facts = await this._context.load();
        this._result = result;
      }
    } catch (err) {
      console.error("Harvestino: could not save the layout", err);
      this._error = err?.message || this._t.failed;
    }
    this._busy = false;
    this._render();
    const main = this.shadowRoot.querySelector("main");
    if (all && !this._error) main.scrollTop = main.scrollHeight;
  }

  // In a page of its own, because the garden around it does not belong on paper.
  _print() {
    const t = this._t, frame = document.createElement("iframe");
    frame.style.cssText = "position:fixed;width:0;height:0;border:0;visibility:hidden";
    document.body.append(frame);
    const page = frame.contentDocument;
    page.open();
    page.write(`<!DOCTYPE html><html lang="${this._context.language}"><head><meta charset="utf-8"><base href="${esc(document.baseURI)}"><title>${esc(t.guide_title)}</title><style>${PRINT}</style></head><body><h1>${esc(t.guide_title)}</h1>${this._based()}${this._rules.guide(this._facts, this._persons).filter((b) => b.plants.length).map((b) => this._guideBed(b)).join("").replaceAll(' loading="lazy"', "")}</body></html>`);
    page.close();
    const done = () => frame.remove();
    frame.contentWindow.addEventListener("afterprint", done);
    setTimeout(() => { frame.contentWindow.focus(); frame.contentWindow.print(); }, 400);
  }
}

if (!customElements.get("moestuin-garden-advice")) customElements.define("moestuin-garden-advice", MoestuinGardenAdvice);
