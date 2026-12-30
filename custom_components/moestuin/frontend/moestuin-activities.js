/*
 * Harvestino activity calendar: everything to do in your own garden in the coming twelve months.
 * An overview of the year per kind of work, and the jobs of one month with the plants they are for.
 * Used by moestuin-card.js, which keeps one element alive so the chosen month survives a redraw.
 * The calendar itself is worked out in activities.py.
 */

import { inWords, localeFor } from "./moestuin-garden-words.js";

// Polish counts in three ways: 1 roślina, 2 rośliny, 5 roślin.
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

const TEXTS = {
  nl: {
    intro: "Alles wat er in jouw moestuin te doen is, voor jouw planten en het klimaat bij jou. Tik op een maand.",
    loading: "Kalender laden…", failed: "De kalender kon niet geladen worden.", retry: "Opnieuw proberen",
    action_failed: "Vastleggen is niet gelukt. Probeer het nog eens.",
    empty: "Er staan nog geen planten in je moestuin. Voeg planten toe of maak een jaarplan, dan zie je hier wat je wanneer kunt doen.",
    quiet: "Een rustige maand, je hoeft niets te doen.", quiet_filter: "Hiervoor is er deze maand niets te doen.",
    next: (m) => `Eerstvolgende klussen: ${m}`,
    now: "Nu", all: "Alles", previous: "Vorige maand", following: "Volgende maand", overview: "Overzicht van twaalf maanden",
    short: { sow: "Zaaien", plant: "Planten", thin: "Uitdunnen", cuttings: "Stekken", water: "Water", feed: "Bemesten", care: "Klussen", harvest: "Oogsten" },
    categories: { sow: "Zaaien", plant: "Poten en planten", thin: "Uitdunnen en verspenen", cuttings: "Stekken en scheuren", water: "Water", feed: "Bemesten", care: "Andere klussen", harvest: "Oogsten" },
    show_how: "Bekijk hoe je dit doet", hide_how: "Plaatjes verbergen",
    done: "Gedaan", is_done: "Gedaan", due: "Nu doen", planned: "jaarplan",
    count: (n) => `${n} ${n === 1 ? "klus" : "klussen"}`,
    spacing: (cm) => `tot ${cm} cm`, litres: (l) => `±${l} liter per m² per week`,
    every: (d) => (d % 7 === 0 ? (d === 7 ? "elke week" : `elke ${d / 7} weken`) : `elke ${d} dagen`), and: "en",
    later: "Uitstellen", put_off: (day) => `uitgesteld tot ${day}`, sooner: "Toch nu", own: "Eigen taken",
    places: { greenhouse: "kas", cold_frame: "koude bak", pot: "pot" },
  },
  en: {
    intro: "Everything there is to do in your garden, for your plants and your climate. Tap a month.",
    loading: "Loading the calendar…", failed: "The calendar could not be loaded.", retry: "Try again",
    action_failed: "Saving did not work. Please try again.",
    empty: "There are no plants in your garden yet. Add plants or make a year plan to see what you can do when.",
    quiet: "A quiet month, there is nothing you need to do.", quiet_filter: "Nothing of this kind to do this month.",
    next: (m) => `Next jobs: ${m}`,
    now: "Now", all: "Everything", previous: "Previous month", following: "Next month", overview: "Overview of twelve months",
    short: { sow: "Sowing", plant: "Planting", thin: "Thinning", cuttings: "Cuttings", water: "Water", feed: "Feeding", care: "Jobs", harvest: "Harvest" },
    categories: { sow: "Sowing", plant: "Planting", thin: "Thinning and pricking out", cuttings: "Cuttings and dividing", water: "Water", feed: "Feeding", care: "Other jobs", harvest: "Harvest" },
    show_how: "See how to do this", hide_how: "Hide the pictures",
    done: "Done", is_done: "Done", due: "Do it now", planned: "year plan",
    count: (n) => `${n} ${n === 1 ? "job" : "jobs"}`,
    spacing: (cm) => `to ${cm} cm`, litres: (l) => `about ${l} litres per m² per week`,
    every: (d) => (d % 7 === 0 ? (d === 7 ? "every week" : `every ${d / 7} weeks`) : `every ${d} days`), and: "and",
    later: "Put off", put_off: (day) => `put off until ${day}`, sooner: "Now after all", own: "Own tasks",
    places: { greenhouse: "greenhouse", cold_frame: "cold frame", pot: "pot" },
  },
  fr: {
    intro: "Tout ce qu'il y a à faire dans votre potager, pour vos plantes et votre climat. Touchez un mois.",
    loading: "Chargement du calendrier…", failed: "Le calendrier n'a pas pu être chargé.", retry: "Réessayer",
    action_failed: "L'enregistrement a échoué. Veuillez réessayer.",
    empty: "Il n'y a pas encore de plantes dans votre potager. Ajoutez des plantes ou créez un plan annuel pour voir quoi faire et quand.",
    quiet: "Un mois calme, vous n'avez rien à faire.", quiet_filter: "Rien de ce type à faire ce mois-ci.",
    next: (m) => `Prochaines tâches : ${m}`,
    now: "Maintenant", all: "Tout", previous: "Mois précédent", following: "Mois suivant", overview: "Aperçu de douze mois",
    short: { sow: "Semer", plant: "Planter", thin: "Éclaircir", cuttings: "Bouturer", water: "Arroser", feed: "Fertiliser", care: "Tâches", harvest: "Récolter" },
    categories: { sow: "Semer", plant: "Planter", thin: "Éclaircir et repiquer", cuttings: "Bouturer et diviser", water: "Arroser", feed: "Fertiliser", care: "Autres tâches", harvest: "Récolter" },
    show_how: "Voir comment faire", hide_how: "Masquer les images",
    done: "Fait", is_done: "Fait", due: "À faire maintenant", planned: "plan annuel",
    count: (n) => `${n} ${n === 1 ? "tâche" : "tâches"}`,
    spacing: (cm) => `à ${cm} cm`, litres: (l) => `environ ${l} litres par m² par semaine`,
    every: (d) => (d % 7 === 0 ? (d === 7 ? "chaque semaine" : `toutes les ${d / 7} semaines`) : `tous les ${d} jours`), and: "et",
    later: "Reporter", put_off: (day) => `reporté à ${day}`, sooner: "Finalement maintenant", own: "Mes tâches",
    places: { greenhouse: "serre", cold_frame: "châssis froid", pot: "pot" },
  },
  de: {
    intro: "Alles, was in deinem Garten zu tun ist, für deine Pflanzen und dein Klima. Tippe auf einen Monat.",
    loading: "Kalender wird geladen…", failed: "Der Kalender konnte nicht geladen werden.", retry: "Erneut versuchen",
    action_failed: "Speichern hat nicht geklappt. Bitte versuche es noch einmal.",
    empty: "In deinem Garten stehen noch keine Pflanzen. Füge Pflanzen hinzu oder erstelle einen Jahresplan, dann siehst du hier, was wann zu tun ist.",
    quiet: "Ein ruhiger Monat, du musst nichts tun.", quiet_filter: "Davon ist in diesem Monat nichts zu tun.",
    next: (m) => `Nächste Aufgaben: ${m}`,
    now: "Jetzt", all: "Alles", previous: "Voriger Monat", following: "Nächster Monat", overview: "Übersicht über zwölf Monate",
    short: { sow: "Säen", plant: "Pflanzen", thin: "Ausdünnen", cuttings: "Stecklinge", water: "Gießen", feed: "Düngen", care: "Aufgaben", harvest: "Ernten" },
    categories: { sow: "Säen", plant: "Pflanzen und stecken", thin: "Ausdünnen und pikieren", cuttings: "Stecklinge und teilen", water: "Gießen", feed: "Düngen", care: "Andere Aufgaben", harvest: "Ernten" },
    show_how: "So geht es", hide_how: "Bilder ausblenden",
    done: "Erledigt", is_done: "Erledigt", due: "Jetzt tun", planned: "Jahresplan",
    count: (n) => `${n} ${n === 1 ? "Aufgabe" : "Aufgaben"}`,
    spacing: (cm) => `auf ${cm} cm`, litres: (l) => `etwa ${l} Liter pro m² pro Woche`,
    every: (d) => (d % 7 === 0 ? (d === 7 ? "jede Woche" : `alle ${d / 7} Wochen`) : `alle ${d} Tage`), and: "und",
    later: "Verschieben", put_off: (day) => `verschoben auf ${day}`, sooner: "Doch jetzt", own: "Eigene Aufgaben",
    places: { greenhouse: "Gewächshaus", cold_frame: "Frühbeet", pot: "Topf" },
  },
  it: {
    intro: "Tutto quello che c'è da fare nel tuo orto, per le tue piante e il tuo clima. Tocca un mese.", loading: "Carico il calendario…", failed: "Non è stato possibile caricare il calendario.", retry: "Riprova", action_failed: "Salvataggio non riuscito. Riprova.",
    empty: "Nel tuo orto non ci sono ancora piante. Aggiungi piante o crea un piano annuale per vedere che cosa fare e quando.", quiet: "Un mese tranquillo, non c'è niente da fare.", quiet_filter: "Questo mese non c'è niente di questo tipo da fare.",
    next: (m) => `Prossimi lavori: ${m}`, now: "Ora", all: "Tutto", previous: "Mese precedente", following: "Mese successivo", overview: "Panoramica di dodici mesi",
    short: { sow: "Semina", plant: "Trapianto", thin: "Dirado", cuttings: "Talee", water: "Acqua", feed: "Concime", care: "Lavori", harvest: "Raccolto" },
    categories: { sow: "Semina", plant: "Trapianto", thin: "Diradare e ripicchettare", cuttings: "Talee e divisione", water: "Acqua", feed: "Concime", care: "Altri lavori", harvest: "Raccolto" },
    show_how: "Guarda come si fa", hide_how: "Nascondi le immagini", done: "Fatto", is_done: "Fatto", due: "Da fare ora", planned: "piano annuale", count: (n) => `${n} ${n === 1 ? "lavoro" : "lavori"}`, spacing: (cm) => `a ${cm} cm`,
    litres: (l) => `circa ${l} litri per m² a settimana`, every: (d) => (d % 7 === 0 ? (d === 7 ? "ogni settimana" : `ogni ${d / 7} settimane`) : `ogni ${d} giorni`), and: "e",
    later: "Rimanda", put_off: (day) => `rimandato a ${day}`, sooner: "Meglio adesso", own: "Le mie attività", places: { greenhouse: "serra", cold_frame: "cassone", pot: "vaso" },
  },
  pl: {
    intro: "Wszystko, co jest do zrobienia w Twoim ogrodzie, dla Twoich roślin i klimatu. Dotknij miesiąca.", loading: "Wczytuję kalendarz…", failed: "Nie udało się wczytać kalendarza.", retry: "Spróbuj ponownie", action_failed: "Nie udało się zapisać. Spróbuj ponownie.",
    empty: "W Twoim ogrodzie nie ma jeszcze roślin. Dodaj rośliny lub utwórz plan roczny, aby zobaczyć, co i kiedy zrobić.", quiet: "Spokojny miesiąc, nic nie trzeba robić.", quiet_filter: "W tym miesiącu nie ma takich prac.",
    next: (m) => `Następne prace: ${m}`, now: "Teraz", all: "Wszystko", previous: "Poprzedni miesiąc", following: "Następny miesiąc", overview: "Przegląd dwunastu miesięcy",
    short: { sow: "Siew", plant: "Sadzenie", thin: "Przerywanie", cuttings: "Sadzonki", water: "Woda", feed: "Nawóz", care: "Prace", harvest: "Zbiory" },
    categories: { sow: "Siew", plant: "Sadzenie", thin: "Przerywanie i pikowanie", cuttings: "Sadzonki i dzielenie", water: "Podlewanie", feed: "Nawożenie", care: "Inne prace", harvest: "Zbiory" },
    show_how: "Zobacz, jak to zrobić", hide_how: "Ukryj obrazki", done: "Zrobione", is_done: "Zrobione", due: "Zrób teraz", planned: "plan roczny", count: (n) => `${n} ${plural(n, "praca", "prace", "prac")}`, spacing: (cm) => `co ${cm} cm`,
    litres: (l) => `około ${l} litrów na m² tygodniowo`, every: (d) => (d % 7 === 0 ? (d === 7 ? "co tydzień" : `co ${d / 7} ${plural(d / 7, "tydzień", "tygodnie", "tygodni")}`) : `co ${d} dni`), and: "i",
    later: "Odłóż", put_off: (day) => `odłożone do ${day}`, sooner: "Jednak teraz", own: "Własne zadania", places: { greenhouse: "szklarnia", cold_frame: "inspekt", pot: "donica" },
  },
  pt: {
    intro: "Tudo o que há para fazer na sua horta, para as suas plantas e o seu clima. Toque num mês.", loading: "A carregar o calendário…", failed: "Não foi possível carregar o calendário.", retry: "Tentar de novo", action_failed: "Não foi possível guardar. Tente de novo.",
    empty: "Ainda não há plantas na sua horta. Adicione plantas ou faça um plano anual para ver o que fazer e quando.", quiet: "Um mês calmo, não há nada que tenha de fazer.", quiet_filter: "Este mês não há nada deste tipo para fazer.",
    next: (m) => `Próximos trabalhos: ${m}`, now: "Agora", all: "Tudo", previous: "Mês anterior", following: "Mês seguinte", overview: "Resumo de doze meses",
    short: { sow: "Semear", plant: "Plantar", thin: "Desbaste", cuttings: "Estacas", water: "Água", feed: "Adubo", care: "Trabalhos", harvest: "Colheita" },
    categories: { sow: "Semear", plant: "Plantar", thin: "Desbastar e repicar", cuttings: "Estacas e divisão", water: "Água", feed: "Adubo", care: "Outros trabalhos", harvest: "Colheita" },
    show_how: "Ver como se faz", hide_how: "Esconder as imagens", done: "Feito", is_done: "Feito", due: "Fazer agora", planned: "plano anual", count: (n) => `${n} ${n === 1 ? "trabalho" : "trabalhos"}`, spacing: (cm) => `a ${cm} cm`,
    litres: (l) => `cerca de ${l} litros por m² por semana`, every: (d) => (d % 7 === 0 ? (d === 7 ? "todas as semanas" : `a cada ${d / 7} semanas`) : `a cada ${d} dias`), and: "e",
    later: "Adiar", put_off: (day) => `adiado para ${day}`, sooner: "Afinal, agora", own: "As minhas tarefas", places: { greenhouse: "estufa", cold_frame: "estufim", pot: "vaso" },
  },
  es: {
    intro: "Todo lo que hay que hacer en tu huerto, según tus plantas y tu clima. Toca un mes.",
    loading: "Cargando el calendario…", failed: "No se ha podido cargar el calendario.", retry: "Reintentar",
    action_failed: "No se ha podido guardar. Inténtalo de nuevo.",
    empty: "Todavía no hay plantas en tu huerto. Añade plantas o haz un plan anual para ver qué puedes hacer y cuándo.",
    quiet: "Un mes tranquilo: no tienes que hacer nada.", quiet_filter: "Este mes no hay nada de este tipo.",
    next: (m) => `Próximas labores: ${m}`,
    now: "Ahora", all: "Todo", previous: "Mes anterior", following: "Mes siguiente", overview: "Resumen de doce meses",
    short: { sow: "Siembra", plant: "Plantación", thin: "Aclareo", cuttings: "Esquejes", water: "Riego", feed: "Abonado", care: "Labores", harvest: "Cosecha" },
    categories: { sow: "Siembra", plant: "Plantación", thin: "Aclareo y repicado", cuttings: "Esquejes y división", water: "Riego", feed: "Abonado", care: "Otras labores", harvest: "Cosecha" },
    show_how: "Ver cómo se hace", hide_how: "Ocultar las imágenes",
    done: "Hecho", is_done: "Hecho", due: "Toca ahora", planned: "plan anual",
    count: (n) => `${n} ${n === 1 ? "labor" : "labores"}`,
    spacing: (cm) => `a ${cm} cm`, litres: (l) => `unos ${l} litros por m² a la semana`,
    every: (d) => (d % 7 === 0 ? (d === 7 ? "cada semana" : `cada ${d / 7} semanas`) : `cada ${d} días`), and: "y",
    later: "Aplazar", put_off: (day) => `aplazado hasta el ${day}`, sooner: "Mejor ahora", own: "Tareas propias",
    places: { greenhouse: "invernadero", cold_frame: "cajonera", pot: "maceta" },
  },
  gl: {
    intro: "Todo o que hai que facer na túa horta, segundo as túas plantas e o teu clima. Toca un mes.",
    loading: "Cargando o calendario…", failed: "Non se puido cargar o calendario.", retry: "Tentar de novo",
    action_failed: "Non se puido gardar. Téntao de novo.",
    empty: "Aínda non hai plantas na túa horta. Engade plantas ou fai un plan anual para ver que podes facer e cando.",
    quiet: "Un mes tranquilo: non tes que facer nada.", quiet_filter: "Este mes non hai nada deste tipo.",
    next: (m) => `Próximas labores: ${m}`,
    now: "Agora", all: "Todo", previous: "Mes anterior", following: "Mes seguinte", overview: "Resumo de doce meses",
    short: { sow: "Sementeira", plant: "Plantación", thin: "Rareo", cuttings: "Gallos", water: "Rega", feed: "Aboamento", care: "Labores", harvest: "Colleita" },
    categories: { sow: "Sementeira", plant: "Plantación", thin: "Rareo e repicado", cuttings: "Gallos e división", water: "Rega", feed: "Aboamento", care: "Outras labores", harvest: "Colleita" },
    show_how: "Ver como se fai", hide_how: "Agochar as imaxes",
    done: "Feito", is_done: "Feito", due: "Toca agora", planned: "plan anual",
    count: (n) => `${n} ${n === 1 ? "labor" : "labores"}`,
    spacing: (cm) => `a ${cm} cm`, litres: (l) => `uns ${l} litros por m² á semana`,
    every: (d) => (d % 7 === 0 ? (d === 7 ? "cada semana" : `cada ${d / 7} semanas`) : `cada ${d} días`), and: "e",
    later: "Aprazar", put_off: (day) => `aprazado ata o ${day}`, sooner: "Mellor agora", own: "Tarefas propias",
    places: { greenhouse: "invernadoiro", cold_frame: "caixoeira", pot: "testo" },
  },
};

const CATEGORY_STYLE = {
  sow: { icon: "mdi:seed", color: "#e8a317" },
  plant: { icon: "mdi:shovel", color: "#3f9a4a" },
  thin: { icon: "mdi:content-cut", color: "#d9713a" },
  cuttings: { icon: "mdi:source-branch", color: "#7a5fb5" },
  water: { icon: "mdi:watering-can", color: "#3d8bd4" },
  feed: { icon: "mdi:sack", color: "#2f8f8a" },
  care: { icon: "mdi:tools", color: "#8a5a3c" },
  harvest: { icon: "mdi:basket", color: "#b8456f" },
};
// Steps of the year plan that can be ticked off there.
const PLAN_ACTIONS = ["sow_indoors", "sow_outdoors", "plant_out", "set_out"];

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinActivities extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._selected = null; // "2027-5"
    this._filter = null; // a category, or null for everything
    this._busy = false;
    this._error = false;
    this._later = null; // the job being put off: "job plant"
    this._how = new Set(); // jobs with their pruning pictures open
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, dark, version, states, icon, today }. States are replaced only when they change.
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!old || old.language !== context.language || context.states.some((state, i) => state !== old.states[i])) this._load();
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
    if (!this._data) this._frame(`<p class="muted">${esc(this._t.loading)}</p>`);
    const request = (this._request = (this._request || 0) + 1);
    try {
      const data = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/activities", language: this._lang });
      if (request !== this._request) return; // a newer answer is on its way
      this._data = data;
      if (!data.months.some((m) => this._key(m) === this._selected)) this._selected = this._key(data.months[0]);
      this._render();
    } catch (err) {
      console.error("Harvestino: could not load the activities", err);
      if (request !== this._request) return;
      this._frame(`<p>${esc(this._t.failed)}</p><button class="primary" id="retry">${esc(this._t.retry)}</button>`);
      this.shadowRoot.querySelector("#retry").addEventListener("click", () => this._load());
    }
  }

  _frame(html) {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="act">${html}</div>`;
  }

  _key(month) {
    return `${month.year}-${month.month}`;
  }

  _name(month, options) {
    const locale = this._lang === "en" ? "en-GB" : this._lang;
    return inWords(new Date(month.year, month.month - 1, 15).toLocaleDateString(localeFor(locale), options), locale);
  }

  _of(month, category) {
    return month.jobs.filter((job) => job.category === category);
  }

  // ---------- the year ----------

  _overview() {
    const t = this._t;
    const { months, categories } = this._data;
    const cls = (m, i) => `${this._key(m) === this._selected ? "sel" : ""} ${i === 0 ? "now" : ""} ${i && m.month === 1 ? "newyear" : ""}`;
    const head = months.map((m, i) => {
      const short = this._name(m, { month: "short" }).replace(".", "").slice(0, 4);
      const year = i === 0 || m.month === 1 ? `<small>${m.year}</small>` : "<small>&nbsp;</small>";
      return `<th scope="col" class="${cls(m, i)}"><button data-month="${this._key(m)}" aria-pressed="${this._key(m) === this._selected}" aria-label="${esc(this._name(m, { month: "long", year: "numeric" }))}">${year}<span class="full">${esc(short)}</span><span class="brief">${esc(short[0].toUpperCase())}</span></button></th>`;
    }).join("");
    const rows = categories.map((category) => {
      const style = CATEGORY_STYLE[category];
      const cells = months.map((m, i) => {
        const jobs = this._of(m, category);
        const due = jobs.some((job) => job.plants.some((p) => p.due));
        const label = `${t.categories[category]}, ${this._name(m, { month: "long" })}: ${t.count(jobs.length)}`;
        return `<td class="${cls(m, i)}" data-month="${this._key(m)}" data-category="${category}">${jobs.length ? `<i class="${due ? "due" : ""}" title="${esc(label)}"></i>` : ""}</td>`;
      }).join("");
      const dim = this._filter && this._filter !== category;
      return `<tr style="--c:${style.color}" class="${dim ? "dim" : ""}">
        <th scope="row"><button data-filter="${category}" aria-pressed="${this._filter === category}"><span class="dot"><ha-icon icon="${style.icon}"></ha-icon></span><span class="full">${esc(t.categories[category])}</span><span class="brief">${esc(t.short[category])}</span></button></th>${cells}</tr>`;
    }).join("");
    return `<div class="scroll"><table aria-label="${esc(t.overview)}">
      <thead><tr><th><button data-filter="" aria-pressed="${!this._filter}">${esc(t.all)}</button></th>${head}</tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  }

  // ---------- one month ----------

  _days(dates) {
    const locale = this._lang === "en" ? "en-GB" : this._lang;
    const long = (iso, options) => inWords(new Date(`${iso}T12:00:00`).toLocaleDateString(localeFor(locale), options), locale);
    const texts = dates.map((iso, i) =>
      i === dates.length - 1 || iso.slice(0, 7) !== dates[i + 1].slice(0, 7) ? long(iso, { day: "numeric", month: "long" }) : long(iso, { day: "numeric" })
    );
    return texts.length > 1 ? `${texts.slice(0, -1).join(", ")} ${this._t.and} ${texts.at(-1)}` : texts[0];
  }

  _plant(plant, job, current) {
    const t = this._t;
    const info = [];
    if (plant.spacing_cm) info.push(t.spacing(plant.spacing_cm));
    if (plant.litres) info.push(t.litres(plant.litres));
    if (plant.dates.length) info.push(this._days(plant.dates));
    else if (plant.every_days) info.push(t.every(plant.every_days));
    if (plant.postponed) info[info.length - 1] = t.put_off(this._days([plant.postponed])); // instead of the bare date
    if (plant.bed) info.push(plant.bed);
    if (plant.block_id) info.push(t.planned);
    // Watering is only asked when a bed is dry; the year plan only knows sowing and planting.
    const can = current && !plant.done && (job.job !== "water" || plant.due) && (!plant.block_id || PLAN_ACTIONS.includes(job.job));
    const ref = plant.uid || plant.block_id;
    const choosing = this._later === `${job.job} ${ref}`;
    // Whether a bed is dry changes by the day, so watering has no later date.
    const move = !can && !plant.postponed ? "" : job.job === "water" || plant.done ? "" : plant.postponed
      ? `<button class="move" data-sooner="${esc(job.job)}" data-ref="${esc(ref)}" ${this._busy ? "disabled" : ""}>${esc(t.sooner)}</button>`
      : `<button class="move" data-later="${esc(job.job)}" data-ref="${esc(ref)}" aria-expanded="${choosing}" aria-label="${esc(`${t.later}: ${this._data.jobs[job.job].title}, ${plant.name}`)}">${esc(t.later)}</button>`;
    const end = plant.done
      ? `<span class="ready"><ha-icon icon="mdi:check-circle"></ha-icon>${esc(t.is_done)}</span>`
      : can ? `<button class="tick" data-job="${esc(job.job)}" data-plant="${esc(plant.uid || "")}" data-block="${esc(plant.block_id || "")}" ${this._busy ? "disabled" : ""} aria-label="${esc(`${t.done}: ${this._data.jobs[job.job].title}, ${plant.name}`)}">${esc(t.done)}</button>` : "";
    return `<li class="${plant.done ? "done" : ""}">${this._context.icon(plant)}
      <span class="who"><b>${esc(plant.name)}</b>${plant.due && !plant.done ? ` <em>${esc(t.due)}</em>` : ""}${info.length ? `<span class="muted">${esc(info.join(" · "))}</span>` : ""}</span>${move}${end}${choosing ? "<moestuin-later></moestuin-later>" : ""}</li>`;
  }

  // Nearly every plant needs water: one line per amount instead of a line per plant.
  _watering(plants) {
    const t = this._t;
    const groups = new Map();
    for (const plant of plants) groups.set(plant.litres || 0, [...(groups.get(plant.litres || 0) || []), plant]);
    return [...groups].sort((a, b) => b[0] - a[0]).map(([litres, group]) => {
      const names = [...new Map(group.map((p) => [`${p.name}|${p.location}`, p])).values()];
      return `<div class="amount">${litres ? `<b>${esc(t.litres(litres))}</b>` : ""}<div>${names
        .map((p) => `<span>${this._context.icon(p)}${esc(p.name)}${t.places[p.location] ? ` (${esc(t.places[p.location])})` : ""}</span>`).join("")}</div></div>`;
    }).join("");
  }

  _plants(job, current) {
    const together = job.job === "water" ? job.plants.filter((p) => !p.due) : [];
    const rows = job.plants.filter((p) => !together.includes(p));
    return `${rows.length ? `<ul>${rows.map((p) => this._plant(p, job, current)).join("")}</ul>` : ""}${this._watering(together)}`;
  }

  // Jobs such as pruning have pictures (moestuin-pruning.js).
  _pictures(job) {
    if (!this._data.jobs[job.job].pictures || !job.plants.some((p) => p.crop_id)) return "";
    const open = this._how.has(job.job);
    return `<button class="how" data-how="${esc(job.job)}" aria-expanded="${open}"><ha-icon icon="mdi:${open ? "chevron-up" : "image-multiple-outline"}"></ha-icon>${esc(open ? this._t.hide_how : this._t.show_how)}</button>
      ${open ? `<div data-pictures="${esc(job.job)}"></div>` : ""}`;
  }

  _month() {
    const t = this._t;
    const { months, categories, jobs } = this._data;
    const index = months.findIndex((m) => this._key(m) === this._selected);
    const month = months[index];
    const shown = categories.filter((c) => (!this._filter || c === this._filter) && this._of(month, c).length);
    const title = this._name(month, { month: "long", year: "numeric" });
    const cards = shown.map((category) => {
      const style = CATEGORY_STYLE[category];
      const list = this._of(month, category).map((job) => `<div class="job">
        <h4>${esc(jobs[job.job].title)}</h4><p class="muted">${esc(jobs[job.job].tip)}</p>
        ${this._pictures(job)}${this._plants(job, index === 0)}</div>`).join("");
      return `<section style="--c:${style.color}"><h3><span class="dot"><ha-icon icon="${style.icon}"></ha-icon></span>${esc(t.categories[category])}</h3>${list}</section>`;
    }).join("");
    // This month the own tasks are in the list above the calendar.
    const own = index && !this._filter && month.tasks?.length ? `<section style="--c:#5f7a2f"><h3><span class="dot"><ha-icon icon="mdi:clipboard-check-outline"></ha-icon></span>${esc(t.own)}</h3><ul>${month.tasks
      .map((task) => `<li><span class="who"><b>${esc(task.title)}</b><span class="muted">${esc(this._days(task.dates))}</span></span></li>`).join("")}</ul></section>` : "";
    let quiet = "";
    if (!shown.length && !own) {
      const upcoming = months.slice(index + 1).find((m) => (this._filter ? this._of(m, this._filter) : m.jobs).length);
      quiet = `<div class="empty"><p>${esc(this._filter ? t.quiet_filter : t.quiet)}</p>${upcoming
        ? `<button class="primary" data-month="${this._key(upcoming)}">${esc(t.next(this._name(upcoming, { month: "long" })))}</button>` : ""}</div>`;
    }
    return `<div class="month-head">
        <button class="nav" data-step="-1" aria-label="${esc(t.previous)}" ${index === 0 ? "disabled" : ""}>‹</button>
        <h2 aria-live="polite">${esc(title[0].toUpperCase() + title.slice(1))}${index === 0 ? ` <span class="pill">${esc(t.now)}</span>` : ""}</h2>
        <button class="nav" data-step="1" aria-label="${esc(t.following)}" ${index === months.length - 1 ? "disabled" : ""}>›</button>
      </div>
      <div class="cards">${own}${cards}</div>${quiet}`;
  }

  // ---------- drawing and clicking ----------

  _render(focus) {
    const t = this._t;
    if (!this._data.months.some((m) => m.jobs.length || m.tasks?.length)) {
      this._frame(`<p class="empty">${esc(t.empty)}</p>`);
      return;
    }
    const left = this.shadowRoot.querySelector(".scroll")?.scrollLeft || 0;
    this._frame(`<p class="muted intro">${esc(t.intro)}</p>${this._overview()}
      <div role="alert">${this._error ? `<div class="caution">${esc(t.action_failed)}</div>` : ""}</div>${this._month()}`);
    const root = this.shadowRoot;
    root.querySelector(".scroll").scrollLeft = left;
    const on = (selector, handler) => root.querySelectorAll(selector).forEach((el) => el.addEventListener("click", () => handler(el)));
    on("[data-month]", (el) => {
      this._selected = el.dataset.month;
      if (el.dataset.category && this._filter && this._filter !== el.dataset.category) this._filter = null;
      this._render(`thead [data-month="${this._selected}"]`);
    });
    on("[data-filter]", (el) => {
      this._filter = el.dataset.filter && el.dataset.filter !== this._filter ? el.dataset.filter : null;
      this._render(`[data-filter="${el.dataset.filter}"]`);
    });
    on("[data-step]", (el) => {
      const months = this._data.months;
      const index = months.findIndex((m) => this._key(m) === this._selected) + Number(el.dataset.step);
      this._selected = this._key(months[index]);
      this._render(`[data-step="${el.dataset.step}"]`);
    });
    on("[data-job]", (el) => this._done(el.dataset));
    on("[data-later]", ({ dataset }) => {
      const key = `${dataset.later} ${dataset.ref}`;
      this._later = this._later === key ? null : key;
      this._render();
      this.shadowRoot.querySelector("moestuin-later")?.focus();
    });
    on("[data-sooner]", ({ dataset }) => this._put_off(dataset.sooner, dataset.ref, ""));
    const later = root.querySelector("moestuin-later");
    if (later) {
      later.options = this._context;
      later.toggleAttribute("dark", this._context.dark);
      later.addEventListener("later", (ev) => {
        const [job, ref] = this._later.split(" ");
        this._later = null;
        if (ev.detail) this._put_off(job, ref, ev.detail);
        else this._render();
      });
    }
    on("[data-how]", (el) => {
      const job = el.dataset.how;
      if (!this._how.delete(job)) this._how.add(job);
      this._render(`[data-how="${job}"]`);
    });
    root.querySelectorAll("[data-pictures]").forEach((el) => {
      const month = this._data.months.find((m) => this._key(m) === this._selected);
      const { plants } = month.jobs.find((job) => job.job === el.dataset.pictures);
      el.replaceWith(this._context.pruning({ job: el.dataset.pictures, crops: [...new Set(plants.map((p) => p.crop_id).filter(Boolean))].sort() }));
    });
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
  }

  _put_off(job, plant, date) {
    return this._change((hass) => hass.callService("moestuin", "postpone_job", { job, plant, date }));
  }

  _done({ job, plant, block }) {
    const info = this._data.jobs[job];
    return this._change(async (hass) => {
      if (block) await hass.callService("moestuin", "complete_plan_task", { block_id: block, action: job });
      else {
        const data = { plant, action: info.action };
        // The diary knows "cared for" and "cuttings"; the note says which job it was.
        if (info.action !== job) Object.assign(data, { job, notes: info.title });
        await hass.callService("moestuin", "log_action", data);
      }
    });
  }

  async _change(work) {
    this._busy = true;
    this._error = false;
    this._render();
    try {
      await work(this._context.hass);
    } catch (err) {
      console.error("Harvestino: could not record the job", err);
      this._error = true;
    }
    this._busy = false;
    if (this._error) this._render();
    else await this._load();
  }
}

const STYLES = `
  :host { display: block; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.25); }
  :host([dark]) { --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; }
  * { box-sizing: border-box; }
  .act { color: var(--text); container-type: inline-size; }
  .brief { display: none; }
  button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; padding: 0; }
  button:disabled { cursor: default; opacity: 0.35; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  h2, h3, h4, p { margin: 0; }
  p { line-height: 1.45; }
  .muted { color: var(--muted); }
  .intro { margin-bottom: 12px; }
  .scroll { overflow-x: auto; background: var(--surface); border-radius: 18px; padding: 8px 10px 10px 0; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  table { border-collapse: separate; border-spacing: 0; width: 100%; min-width: 610px; }
  th { font-weight: 400; padding: 0; }
  tr > th:first-child { position: sticky; left: 0; background: var(--surface); z-index: 1; text-align: left; width: 1%; padding: 0 10px; }
  thead button { width: 100%; font-weight: 700; font-size: 0.86rem; line-height: 1.25; padding: 5px 3px; }
  thead small { display: block; font-weight: 400; font-size: 0.68rem; color: var(--muted); }
  thead th:first-child button { width: auto; padding: 7px 12px; border-radius: 999px; }
  thead th:first-child button[aria-pressed="true"] { background: var(--soft); color: var(--green-dark); }
  tbody th button { display: flex; align-items: center; gap: 8px; min-height: 36px; text-align: left; font-size: 0.9rem; line-height: 1.15; min-width: 172px; }
  tbody th button[aria-pressed="true"] { font-weight: 700; }
  .dot { flex: none; width: 26px; height: 26px; border-radius: 50%; background: var(--c); color: #fff; display: inline-flex; align-items: center; justify-content: center; --mdc-icon-size: 16px; }
  td { padding: 3px 2px; cursor: pointer; border-top: 1px solid var(--line); min-width: 34px; }
  tbody th { border-top: 1px solid var(--line); }
  td i { display: block; height: 20px; border-radius: 6px; background: var(--c); opacity: 0.85; }
  td i.due { box-shadow: inset 0 0 0 3px #fff8; outline: 2px solid var(--c); }
  .dim i, .dim .dot { opacity: 0.22; }
  .sel { background: var(--soft); }
  thead .sel { border-radius: 10px 10px 0 0; color: var(--green-dark); }
  tbody tr:last-child .sel { border-radius: 0 0 10px 10px; }
  .newyear { border-left: 2px dotted var(--line); }
  .how { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: var(--green-dark); font-weight: 700; --mdc-icon-size: 20px; }
  .cards > section:has(moestuin-pruning) { column-span: all; margin-top: 14px; }
  moestuin-pruning { margin: 6px 0 16px; }
  .month-head { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 18px 0 12px; }
  h2 { font-size: 1.4rem; flex: 0 1 11em; text-align: center; }
  .pill { font-size: 0.8rem; vertical-align: middle; background: var(--soft); color: var(--green-dark); border-radius: 999px; padding: 3px 10px; }
  .nav { flex: none; width: 42px; height: 42px; border-radius: 50%; background: var(--surface); font-size: 1.6rem; line-height: 1; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  .cards { columns: 340px; column-gap: 14px; }
  section { break-inside: avoid; background: var(--surface); border-radius: 18px; padding: 14px 16px; margin: 0 0 14px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  h3 { display: flex; align-items: center; gap: 10px; font-size: 1.08rem; }
  h3 .dot { width: 32px; height: 32px; --mdc-icon-size: 19px; }
  .job { margin-top: 12px; }
  .job + .job { border-top: 1px solid var(--line); padding-top: 12px; }
  h4 { font-size: 0.98rem; }
  .job p { font-size: 0.88rem; }
  ul { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 2px; }
  li { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; min-height: 40px; }
  li img { width: 32px; height: 32px; flex: none; }
  .who { flex: 1 1 84px; min-width: 0; line-height: 1.25; }
  .who .muted { display: block; font-size: 0.84rem; }
  .who em { font-style: normal; font-size: 0.78rem; font-weight: 700; background: #fdf0c8; color: #5c4400; border-radius: 999px; padding: 2px 8px; }
  li.done b { font-weight: 400; color: var(--muted); }
  .tick { flex: none; border-radius: 12px; padding: 7px 13px; font-weight: 700; font-size: 0.88rem; background: var(--soft); color: var(--green-dark); }
  .move { flex: none; margin-left: auto; padding: 7px 2px; font-weight: 700; font-size: 0.84rem; color: var(--muted); }
  .ready { flex: none; display: inline-flex; align-items: center; gap: 4px; color: var(--green-dark); font-size: 0.88rem; --mdc-icon-size: 18px; }
  .amount { margin-top: 8px; font-size: 0.9rem; }
  .amount div { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 2px; }
  .amount span { display: inline-flex; align-items: center; gap: 4px; }
  .amount img { width: 24px; height: 24px; }
  .empty { background: var(--surface); border-radius: 18px; padding: 18px; text-align: center; }
  .primary { background: var(--green); color: #fff; border-radius: 12px; padding: 9px 16px; font-weight: 700; margin-top: 12px; }
  :host([dark]) .primary { color: #15200f; }
  .caution { background: #fdf0c8; color: #5c4400; border-radius: 14px; padding: 10px 14px; margin-top: 12px; }
  @container (max-width: 600px) { /* the whole year fits on a phone */
    .full { display: none; }
    .brief { display: inline; }
    table { min-width: 0; table-layout: fixed; }
    .scroll { padding: 6px 6px 8px 0; }
    tr > th:first-child { width: 112px; padding: 0 4px 0 8px; }
    thead small { visibility: hidden; font-size: 0.5rem; }
    thead button { padding: 5px 0; }
    tbody th button { min-width: 0; gap: 6px; font-size: 0.84rem; }
    .dot { width: 22px; height: 22px; --mdc-icon-size: 14px; }
    td { min-width: 0; padding: 3px 1px; }
    td i { border-radius: 4px; }
  }
`;

if (!customElements.get("moestuin-activities")) customElements.define("moestuin-activities", MoestuinActivities);
