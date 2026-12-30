/*
 * Harvestino supporting plants: flowers you grow for what they do, and crops that help each other.
 * Two ways to look: by what you want (keep whitefly away), or by plant (what does a marigold do).
 * Used by moestuin-card.js, which keeps one element alive so what is open survives a redraw.
 * Which plant helps against what is worked out in support.py.
 */

import { inWords, localeFor } from "./moestuin-garden-words.js";

// Polish counts in three ways: 1 roślina, 2 rośliny, 5 roślin.
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

const TEXTS = {
  nl: {
    title: "Ondersteunende planten", intro: "Bloemen die je niet voor het eten zet maar voor hun werk, en gewassen die elkaar helpen.",
    loading: "Laden…", failed: "De ondersteunende planten konden niet geladen worden.", retry: "Opnieuw proberen",
    view: "Bekijk per", views: { goals: "Waar het voor helpt", plants: "Per plant" },
    filter: "Welke planten", filters: { all: "Alles", support: "Bloemen en helpers", crop: "Groenten en kruiden" },
    own: "Voor jouw tuin", other: "Verder in de lijst", all_goals: "Waar planten bij helpen",
    kinds: { pest: "plaag", disease: "ziekte", disorder: "groeiprobleem", garden: "voor de tuin" },
    protects: "Beschermt", helps: "Goed voor", every: "de hele tuin", most: "bijna alle planten",
    tested: "Onderzocht", tradition: "Tuinierservaring", proof_note: "Onderzocht: in proeven is een effect gemeten. Tuinierservaring: tuiniers doen dit al lang, maar het effect is niet goed bewezen. Een helpende plant maakt de kans kleiner, maar houdt een plaag nooit helemaal weg.",
    in_garden: "staat in je tuin", can_now: "kan nu buiten", from: (m) => `buiten in ${m}`, add: "Toevoegen", added: "Toegevoegd", add_failed: "Toevoegen is niet gelukt. Probeer het nog eens.",
    not_eaten: "Eet je niet", where: "Waar zet je het", avoid: "Niet naast", caution: "Let op:", open: "Bekijk in de encyclopedie", plants: (n) => `${n} ${n === 1 ? "plant" : "planten"}`,
  },
  en: {
    title: "Supporting plants", intro: "Flowers you grow for the work they do instead of for eating, and crops that help each other.",
    loading: "Loading…", failed: "The supporting plants could not be loaded.", retry: "Try again",
    view: "Show by", views: { goals: "What it helps with", plants: "By plant" },
    filter: "Which plants", filters: { all: "All", support: "Flowers and helpers", crop: "Vegetables and herbs" },
    own: "For your garden", other: "More in the list", all_goals: "What plants help with",
    kinds: { pest: "pest", disease: "disease", disorder: "growing problem", garden: "for the garden" },
    protects: "Protects", helps: "Good for", every: "the whole garden", most: "almost all plants",
    tested: "Tested", tradition: "Gardeners' tradition", proof_note: "Tested: trials measured an effect. Gardeners' tradition: gardeners have long done this, but the effect is not well proven. A helping plant lowers the risk, but never keeps a pest away completely.",
    in_garden: "in your garden", can_now: "can go outside now", from: (m) => `outside in ${m}`, add: "Add", added: "Added", add_failed: "Adding did not work. Please try again.",
    not_eaten: "Not for eating", where: "Where to put it", avoid: "Not next to", caution: "Careful:", open: "Open in the plant guide", plants: (n) => `${n} ${n === 1 ? "plant" : "plants"}`,
  },
  fr: {
    title: "Plantes compagnes", intro: "Des fleurs que l'on cultive pour leur action plutôt que pour les manger, et des cultures qui s'entraident.",
    loading: "Chargement…", failed: "Les plantes compagnes n'ont pas pu être chargées.", retry: "Réessayer",
    view: "Afficher par", views: { goals: "Utilité", plants: "Plante" },
    filter: "Quelles plantes", filters: { all: "Toutes", support: "Fleurs et auxiliaires", crop: "Légumes et herbes" },
    own: "Pour votre potager", other: "Le reste de la liste", all_goals: "À quoi servent les plantes",
    kinds: { pest: "ravageur", disease: "maladie", disorder: "trouble de croissance", garden: "pour le jardin" },
    protects: "Protège", helps: "Utile pour", every: "tout le potager", most: "presque toutes les plantes",
    tested: "Testé", tradition: "Tradition de jardiniers", proof_note: "Testé : des essais ont mesuré un effet. Tradition de jardiniers : on le fait depuis longtemps, mais l'effet n'est pas bien prouvé. Une plante compagne réduit le risque, mais n'écarte jamais totalement un ravageur.",
    in_garden: "dans votre potager", can_now: "peut aller dehors maintenant", from: (m) => `dehors en ${m}`, add: "Ajouter", added: "Ajouté", add_failed: "L'ajout a échoué. Veuillez réessayer.",
    not_eaten: "Ne se mange pas", where: "Où la placer", avoid: "Pas à côté de", caution: "Attention :", open: "Ouvrir dans l'encyclopédie", plants: (n) => `${n} ${n === 1 ? "plante" : "plantes"}`,
  },
  de: {
    title: "Unterstützende Pflanzen", intro: "Blumen, die du nicht zum Essen, sondern für ihre Wirkung setzt, und Kulturen, die einander helfen.",
    loading: "Wird geladen…", failed: "Die unterstützenden Pflanzen konnten nicht geladen werden.", retry: "Erneut versuchen",
    view: "Anzeigen nach", views: { goals: "Wobei es hilft", plants: "Nach Pflanze" },
    filter: "Welche Pflanzen", filters: { all: "Alle", support: "Blumen und Helfer", crop: "Gemüse und Kräuter" },
    own: "Für deinen Garten", other: "Weiter in der Liste", all_goals: "Wobei Pflanzen helfen",
    kinds: { pest: "Schädling", disease: "Krankheit", disorder: "Wachstumsstörung", garden: "für den Garten" },
    protects: "Schützt", helps: "Gut für", every: "den ganzen Garten", most: "fast alle Pflanzen",
    tested: "Untersucht", tradition: "Gärtnererfahrung", proof_note: "Untersucht: In Versuchen wurde eine Wirkung gemessen. Gärtnererfahrung: Gärtner machen das schon lange, aber die Wirkung ist nicht gut belegt. Eine helfende Pflanze senkt das Risiko, hält einen Schädling aber nie ganz fern.",
    in_garden: "steht in deinem Garten", can_now: "kann jetzt nach draußen", from: (m) => `draußen im ${m}`, add: "Hinzufügen", added: "Hinzugefügt", add_failed: "Hinzufügen hat nicht geklappt. Bitte versuche es noch einmal.",
    not_eaten: "Nicht zum Essen", where: "Wohin damit", avoid: "Nicht neben", caution: "Achtung:", open: "Im Pflanzenlexikon öffnen", plants: (n) => `${n} ${n === 1 ? "Pflanze" : "Pflanzen"}`,
  },
  it: {
    title: "Piante alleate", intro: "Fiori che coltivi per il lavoro che fanno e non per mangiarli, e colture che si aiutano a vicenda.", loading: "Carico…", failed: "Non è stato possibile caricare le piante alleate.", retry: "Riprova", view: "Mostra per", views: { goals: "A che cosa servono", plants: "Per pianta" },
    filter: "Quali piante", filters: { all: "Tutte", support: "Fiori e aiutanti", crop: "Ortaggi ed erbe" }, own: "Per il tuo orto", other: "Altre nell'elenco", all_goals: "In che cosa aiutano le piante", kinds: { pest: "parassita", disease: "malattia", disorder: "problema di crescita", garden: "per l'orto" },
    protects: "Protegge", helps: "Utile per", every: "tutto l'orto", most: "quasi tutte le piante", tested: "Provato", tradition: "Tradizione degli orticoltori",
    proof_note: "Provato: delle prove hanno misurato un effetto. Tradizione degli orticoltori: si fa da tanto tempo, ma l'effetto non è ben dimostrato. Una pianta alleata riduce il rischio, ma non tiene mai lontano del tutto un parassita.",
    in_garden: "nel tuo orto", can_now: "può andare fuori ora", from: (m) => `fuori in ${m}`, add: "Aggiungi", added: "Aggiunta", add_failed: "Non è stato possibile aggiungerla. Riprova.", not_eaten: "Non si mangia", where: "Dove metterla", avoid: "Non vicino a", caution: "Attenzione:", open: "Apri nell'enciclopedia", plants: (n) => `${n} ${n === 1 ? "pianta" : "piante"}`,
  },
  pl: {
    title: "Rośliny pomocne", intro: "Kwiaty, które sadzi się dla pożytku, a nie do jedzenia, oraz warzywa, które sobie pomagają.", loading: "Wczytuję…", failed: "Nie udało się wczytać roślin pomocnych.", retry: "Spróbuj ponownie", view: "Pokaż według", views: { goals: "W czym pomagają", plants: "Według roślin" },
    filter: "Które rośliny", filters: { all: "Wszystkie", support: "Kwiaty i pomocnicy", crop: "Warzywa i zioła" }, own: "Dla Twojego ogrodu", other: "Więcej na liście", all_goals: "W czym pomagają rośliny", kinds: { pest: "szkodnik", disease: "choroba", disorder: "zaburzenie wzrostu", garden: "dla ogrodu" },
    protects: "Chroni", helps: "Dobre dla", every: "całego ogrodu", most: "prawie wszystkich roślin", tested: "Sprawdzone", tradition: "Tradycja ogrodników",
    proof_note: "Sprawdzone: w próbach zmierzono działanie. Tradycja ogrodników: robi się to od dawna, ale działanie nie jest dobrze potwierdzone. Roślina pomocna zmniejsza ryzyko, ale nigdy nie odstraszy szkodnika całkowicie.",
    in_garden: "w Twoim ogrodzie", can_now: "może już trafić na zewnątrz", from: (m) => `na zewnątrz: ${m}`, add: "Dodaj", added: "Dodano", add_failed: "Nie udało się dodać. Spróbuj ponownie.", not_eaten: "Nie do jedzenia", where: "Gdzie ją posadzić", avoid: "Nie obok", caution: "Uwaga:", open: "Otwórz w encyklopedii", plants: (n) => `${n} ${plural(n, "roślina", "rośliny", "roślin")}`,
  },
  pt: {
    title: "Plantas companheiras", intro: "Flores que se cultivam pelo trabalho que fazem e não para comer, e culturas que se ajudam umas às outras.", loading: "A carregar…", failed: "Não foi possível carregar as plantas companheiras.", retry: "Tentar de novo", view: "Mostrar por", views: { goals: "Em que ajudam", plants: "Por planta" },
    filter: "Que plantas", filters: { all: "Todas", support: "Flores e ajudantes", crop: "Legumes e ervas" }, own: "Para a sua horta", other: "Mais na lista", all_goals: "Em que ajudam as plantas", kinds: { pest: "praga", disease: "doença", disorder: "problema de crescimento", garden: "para a horta" },
    protects: "Protege", helps: "Bom para", every: "a horta toda", most: "quase todas as plantas", tested: "Comprovado", tradition: "Tradição dos hortelãos",
    proof_note: "Comprovado: houve ensaios que mediram um efeito. Tradição dos hortelãos: faz-se há muito tempo, mas o efeito não está bem provado. Uma planta companheira reduz o risco, mas nunca afasta uma praga por completo.",
    in_garden: "na sua horta", can_now: "já pode ir lá para fora", from: (m) => `lá fora em ${m}`, add: "Adicionar", added: "Adicionada", add_failed: "Não foi possível adicionar. Tente de novo.", not_eaten: "Não é para comer", where: "Onde a pôr", avoid: "Não ao lado de", caution: "Cuidado:", open: "Abrir na enciclopédia", plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`,
  },
  es: {
    title: "Plantas auxiliares", intro: "Flores que se cultivan por el trabajo que hacen y no para comer, y cultivos que se ayudan entre sí.",
    loading: "Cargando…", failed: "No se han podido cargar las plantas auxiliares.", retry: "Reintentar",
    view: "Ver por", views: { goals: "Para qué sirven", plants: "Por planta" },
    filter: "Qué plantas", filters: { all: "Todas", support: "Flores y auxiliares", crop: "Hortalizas y aromáticas" },
    own: "Para tu huerto", other: "Más en la lista", all_goals: "En qué ayudan las plantas",
    kinds: { pest: "plaga", disease: "enfermedad", disorder: "problema de cultivo", garden: "para el huerto" },
    protects: "Protege", helps: "Sirve para", every: "todo el huerto", most: "casi todas las plantas",
    tested: "Comprobado", tradition: "Tradición hortelana", proof_note: "Comprobado: hay ensayos que han medido el efecto. Tradición hortelana: se hace desde hace mucho en los huertos, pero el efecto no está bien demostrado. Una planta auxiliar reduce el riesgo, pero nunca aleja del todo una plaga.",
    in_garden: "en tu huerto", can_now: "ya puede salir fuera", from: (m) => `fuera en ${m}`, add: "Añadir", added: "Añadida", add_failed: "No se ha podido añadir. Inténtalo de nuevo.",
    not_eaten: "No se come", where: "Dónde ponerla", avoid: "No junto a", caution: "Cuidado:", open: "Abrir en la guía de plantas", plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`,
  },
  gl: {
    title: "Plantas auxiliares", intro: "Flores que se cultivan polo traballo que fan e non para comer, e cultivos que se axudan entre si.",
    loading: "Cargando…", failed: "Non se puideron cargar as plantas auxiliares.", retry: "Tentar de novo",
    view: "Ver por", views: { goals: "Para que serven", plants: "Por planta" },
    filter: "Que plantas", filters: { all: "Todas", support: "Flores e auxiliares", crop: "Hortalizas e aromáticas" },
    own: "Para a túa horta", other: "Máis na lista", all_goals: "En que axudan as plantas",
    kinds: { pest: "praga", disease: "enfermidade", disorder: "problema de cultivo", garden: "para a horta" },
    protects: "Protexe", helps: "Serve para", every: "toda a horta", most: "case todas as plantas",
    tested: "Comprobado", tradition: "Tradición hortelá", proof_note: "Comprobado: hai ensaios que mediron o efecto. Tradición hortelá: faise desde hai moito nas hortas, pero o efecto non está ben demostrado. Unha planta auxiliar reduce o risco, pero nunca afasta de todo unha praga.",
    in_garden: "na túa horta", can_now: "xa pode saír fóra", from: (m) => `fóra en ${m}`, add: "Engadir", added: "Engadida", add_failed: "Non se puido engadir. Téntao de novo.",
    not_eaten: "Non se come", where: "Onde poñela", avoid: "Non a carón de", caution: "Coidado:", open: "Abrir na guía de plantas", plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`,
  },
};

const MAX_NAMES = 6;

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinSupport extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._view = "goals";
    this._filter = "all";
    this._open = null; // the goals that are open; at first the first one
    this._added = new Set();
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, dark, states, icon, open }. States are replaced only when they change.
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
      const data = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/support", language: this._lang });
      if (request !== this._request) return; // a newer answer is on its way
      this._data = data;
      this._open ??= new Set(data.goals.length ? [(data.goals.find((goal) => goal.own) || data.goals[0]).id] : []);
      this._render();
    } catch (err) {
      console.error("Harvestino: could not load the supporting plants", err);
      if (request !== this._request) return;
      this._frame(`<p>${esc(this._t.failed)}</p><button class="add" id="retry">${esc(this._t.retry)}</button>`);
      this.shadowRoot.querySelector("#retry").addEventListener("click", () => this._load());
    }
  }

  _frame(html) {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><section><h3>🌼 ${esc(this._t.title)}</h3>${html}</section>`;
  }

  // [4, 5, 6] becomes "apr–jun"; months that run across the new year stay together.
  _range(months) {
    const name = (month) => inWords(new Date(2027, month - 1, 15).toLocaleDateString(localeFor(this._lang === "en" ? "en-GB" : this._lang), { month: "short" }), this._lang === "en" ? "en-GB" : this._lang);
    const has = new Set(months);
    const starts = months.filter((m) => !has.has(((m + 10) % 12) + 1));
    if (!starts.length) return `${name(1)}–${name(12)}`;
    return starts.map((start) => {
      let end = start;
      while (has.has((end % 12) + 1)) end = (end % 12) + 1;
      return start === end ? name(start) : `${name(start)}–${name(end)}`;
    }).join(", ");
  }

  _shown(id) {
    return this._filter === "all" || this._data.plants[id].support === (this._filter === "support");
  }

  _names(names) {
    return names.length > MAX_NAMES + 1 ? `${names.slice(0, MAX_NAMES).join(", ")} +${names.length - MAX_NAMES}` : names.join(", ");
  }

  _when(plant) {
    const t = this._t;
    return plant.in_garden ? t.in_garden : plant.now ? t.can_now : plant.months.length ? t.from(this._range(plant.months)) : "";
  }

  _addButton(plant) {
    const t = this._t;
    if (plant.in_garden) return "";
    const added = this._added.has(plant.crop_id);
    return `<button class="add" data-add="${esc(plant.crop_id)}" ${added || this._busy ? "disabled" : ""}
      aria-label="${esc(`${t.add}: ${plant.name}`)}">${esc(added ? t.added : t.add)}</button>`;
  }

  _name(plant) {
    return `<button class="name" data-open="${esc(plant.crop_id)}" title="${esc(this._t.open)}">${esc(plant.name)}</button>`;
  }

  _proof(proof) {
    return `<span class="proof ${esc(proof)}">${esc(this._t[proof])}</span>`;
  }

  _goal(goal) {
    const t = this._t;
    const helpers = goal.helpers.map((helper) => ({ ...helper, plants: helper.plants.filter((id) => this._shown(id)) })).filter((helper) => helper.plants.length);
    if (!helpers.length) return "";
    const count = new Set(helpers.flatMap((helper) => helper.plants)).size;
    const crops = goal.crops.length ? this._names(goal.crops) : goal.kind === "garden" ? t.every : t.most;
    return `<details data-goal="${esc(goal.id)}" ${this._open.has(goal.id) ? "open" : ""}>
      <summary><span class="emoji">${esc(goal.emoji)}</span><span class="who"><b>${esc(goal.name)}</b>
        <span class="muted">${esc(`${goal.kind === "garden" ? t.helps : t.protects} ${crops}`)}</span></span><span class="kind ${esc(goal.kind)}">${esc(t.plants(count))}</span></summary>
      <div class="body">${helpers.map((helper) => `<div class="helper"><p>${esc(helper.text)} ${this._proof(helper.proof)}</p>
        <ul class="plants">${helper.plants.map((id) => {
          const plant = this._data.plants[id];
          return `<li class="${plant.in_garden || plant.now ? "ready" : ""}">${this._context.icon(plant)}
            <span class="who">${this._name(plant)}<span class="muted">${esc(this._when(plant))}</span></span>${this._addButton(plant)}</li>`;
        }).join("")}</ul></div>`).join("")}
        ${this._data.notes[goal.kind] ? `<p class="hint">${esc(this._data.notes[goal.kind])}</p>` : ""}</div></details>`;
  }

  _goals() {
    const t = this._t;
    const { goals } = this._data;
    const block = (title, list) => {
      const html = list.map((goal) => this._goal(goal)).join("");
      return html && `<h4>${esc(title)}</h4><div class="list">${html}</div>`;
    };
    const own = goals.filter((goal) => goal.own);
    return own.length ? block(t.own, own) + block(t.other, goals.filter((goal) => !goal.own)) : block(t.all_goals, goals);
  }

  _plants() {
    const t = this._t;
    const { goals, plants } = this._data;
    const cards = Object.values(plants).filter((plant) => this._shown(plant.crop_id))
      .sort((a, b) => Number(b.support) - Number(a.support) || a.name.localeCompare(b.name, this._lang))
      .map((plant) => {
        const uses = goals.flatMap((goal) => goal.helpers.filter((helper) => helper.plants.includes(plant.crop_id)).map((helper) => ({ goal, helper })));
        return `<article><header>${this._context.icon(plant)}<span class="who">${this._name(plant)}
            <span class="muted ${plant.in_garden || plant.now ? "ready-text" : ""}">${esc(this._when(plant))}</span></span>${this._addButton(plant)}</header>
          ${plant.eaten ? "" : `<p><span class="kind garden">${esc(t.not_eaten)}</span></p>`}
          <ul class="uses">${uses.map(({ goal, helper }) => `<li><b>${esc(goal.emoji)} ${esc(goal.name)}</b> ${this._proof(helper.proof)}<br>${esc(helper.text)}</li>`).join("")}</ul>
          ${plant.place ? `<h5>${esc(t.where)}</h5><p>${esc(plant.place)}</p>` : ""}
          ${plant.avoid.length ? `<p class="muted">🚫 ${esc(t.avoid)}: ${esc(this._names(plant.avoid))}</p>` : ""}
          ${plant.caution ? `<p class="caution"><b>${esc(t.caution)}</b> ${esc(plant.caution)}</p>` : ""}</article>`;
      }).join("");
    return `<div class="cards">${cards}</div>`;
  }

  _segments(name, label, options, value) {
    return `<div class="seg" role="group" aria-label="${esc(label)}">${Object.entries(options)
      .map(([key, text]) => `<button data-${name}="${key}" aria-pressed="${key === value}">${esc(text)}</button>`).join("")}</div>`;
  }

  _render(focus) {
    const t = this._t;
    this._frame(`<p class="muted">${esc(t.intro)}</p>
      <div class="choices">${this._segments("view", t.view, t.views, this._view)}${this._segments("filter", t.filter, t.filters, this._filter)}</div>
      <div role="alert">${this._error ? `<p class="caution">${esc(t.add_failed)}</p>` : ""}</div>
      ${this._view === "goals" ? this._goals() : this._plants()}
      <p class="muted note">${esc(t.proof_note)}</p>`);
    const root = this.shadowRoot;
    for (const name of ["view", "filter"]) {
      root.querySelectorAll(`[data-${name}]`).forEach((el) => el.addEventListener("click", () => {
        this[`_${name}`] = el.dataset[name];
        this._render(`[data-${name}="${el.dataset[name]}"]`);
      }));
    }
    root.querySelectorAll("details").forEach((el) => el.addEventListener("toggle", () => this._open[el.open ? "add" : "delete"](el.dataset.goal)));
    root.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => this._context.open(el.dataset.open)));
    root.querySelectorAll("[data-add]").forEach((el) => el.addEventListener("click", () => this._add(el.dataset.add)));
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
  }

  async _add(cropId) {
    this._busy = true;
    this._error = false;
    this._render();
    try {
      const { hass, dark, language } = this._context;
      const { addWithStart } = await import(new URL(`./moestuin-start.js${new URL(import.meta.url).search}`, import.meta.url).href);
      if (await addWithStart({ hass, dark, language, crop: cropId })) this._added.add(cropId);
    } catch (err) {
      console.error("Harvestino: could not add the plant", err);
      this._error = true;
    }
    this._busy = false;
    this._render();
  }
}

const STYLES = `
  :host { display: block; --surface: #fff; --inner: #f7f4ea; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.25); }
  :host([dark]) { --surface: #2a2e23; --inner: #22261c; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; }
  * { box-sizing: border-box; }
  section { color: var(--text); background: var(--surface); border-radius: 18px; padding: 14px 16px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); line-height: 1.45; }
  h3, h4, h5, p { margin: 0; }
  h3 { font-size: 1.08rem; margin-bottom: 4px; }
  h4 { font-size: 0.98rem; margin: 16px 0 8px; }
  h5 { font-size: 0.9rem; margin: 10px 0 2px; color: var(--green-dark); }
  .muted { color: var(--muted); font-size: 0.88rem; }
  button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; padding: 0; text-align: left; }
  button:disabled { cursor: default; opacity: 0.55; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  .choices { display: flex; flex-wrap: wrap; gap: 8px 16px; margin-top: 12px; }
  .seg { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 3px; border-radius: 16px; background: var(--inner); }
  .seg button { padding: 8px 13px; min-height: 40px; border-radius: 13px; font-weight: 700; font-size: 0.86rem; color: var(--muted); }
  .seg button[aria-pressed="true"] { background: var(--soft); color: var(--green-dark); }
  .list { display: grid; gap: 8px; }
  details, article { background: var(--inner); border-radius: 14px; }
  summary { display: flex; align-items: center; gap: 10px; padding: 9px 12px; cursor: pointer; list-style: none; border-radius: 14px; }
  summary::-webkit-details-marker { display: none; }
  .emoji { font-size: 1.4rem; flex: none; }
  .who { flex: 1; min-width: 0; line-height: 1.25; }
  .who .muted { display: block; }
  .name { font-weight: 700; overflow-wrap: anywhere; hyphens: auto; text-decoration: underline; text-decoration-color: var(--line); text-underline-offset: 3px; }
  .kind { flex: none; font-size: 0.76rem; font-weight: 700; border-radius: 999px; padding: 3px 9px; background: #fbe3d3; color: #7a3410; }
  .kind.disease { background: #eadff2; color: #57307a; }
  .kind.garden { background: #dcebf5; color: #1f4d6e; }
  .body { padding: 0 14px 12px; font-size: 0.92rem; }
  .helper + .helper { border-top: 1px solid var(--line); margin-top: 8px; padding-top: 8px; }
  .proof { display: inline-block; font-size: 0.74rem; font-weight: 700; border-radius: 999px; padding: 1px 8px; border: 1px solid var(--line); color: var(--muted); }
  .proof.tested { background: var(--soft); color: var(--green-dark); border-color: transparent; }
  .plants { list-style: none; margin: 6px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 4px 16px; }
  .plants li { display: flex; align-items: center; gap: 9px; min-height: 42px; }
  img { width: 34px; height: 34px; flex: none; }
  .ready .who .muted, .ready-text { color: var(--green-dark); font-weight: 700; }
  .add { flex: none; border-radius: 12px; padding: 7px 11px; font-weight: 700; font-size: 0.82rem; background: var(--soft); color: var(--green-dark); }
  .hint { margin-top: 10px; padding: 8px 12px; border-radius: 12px; background: var(--surface); }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 12px; margin-top: 16px; }
  article { padding: 12px 14px; font-size: 0.92rem; }
  article header { display: flex; align-items: center; gap: 11px; margin-bottom: 6px; }
  article header img { width: 52px; height: 52px; }
  article header .name { font-size: 1.05rem; }
  .uses { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 8px; }
  article .muted, article .caution { margin-top: 8px; }
  article header .muted { margin-top: 0; }
  .note { margin-top: 16px; }
  .caution { background: #fdf0c8; color: #5c4400; border-radius: 12px; padding: 8px 12px; margin-top: 10px; }
`;

if (!customElements.get("moestuin-support")) customElements.define("moestuin-support", MoestuinSupport);
