/*
 * Harvestino pests and diseases: what to watch for each month, for the plants in your own garden.
 * Per pest: how to recognise it, how to keep it away, what to do about it and which plants help.
 * Used by moestuin-card.js, which keeps one element alive so the chosen month survives a redraw.
 * What is active when is worked out in pests.py.
 */

import { inWords, localeFor } from "./moestuin-garden-words.js";

const TEXTS = {
  nl: {
    title: "Let op per maand", intro: "Plagen en ziektes die bij jouw planten voorkomen. Tik op een maand.",
    loading: "Laden…", failed: "De plagen en ziektes konden niet geladen worden.", retry: "Opnieuw proberen",
    empty: "Er staan de komende twaalf maanden nog geen planten in je moestuin. Voeg planten toe of maak een jaarplan, dan zie je hier waar je op moet letten.",
    quiet: "Geen bekende plagen of ziektes voor je planten in deze maand. Mooi!",
    now: "Nu", active: "Nu opletten", active_other: "Opletten in deze maand", upcoming: "Komt eraan: nu voorkomen", upcoming_other: "De maand erna: nu voorkomen",
    kinds: { pest: "plaag", disease: "ziekte", disorder: "groeiprobleem" },
    on: "Bij", symptoms: "Zo herken je het", prevent: "Voorkomen", remedies: "Als het er zit", helpers: "Planten die helpen",
    tested: "Onderzocht", tradition: "Tuinierservaring", tradition_hint: "Tuiniers doen dit al lang, maar het effect is niet goed bewezen.",
    in_garden: "staat in je tuin", can_now: "kan nu buiten", from: (m) => `buiten in ${m}`, add: "Toevoegen", added: "Toegevoegd", add_failed: "Toevoegen is niet gelukt. Probeer het nog eens.",
    count: (n) => `${n} om op te letten`,
  },
  en: {
    title: "Watch out each month", intro: "Pests and diseases that affect your plants. Tap a month.",
    loading: "Loading…", failed: "The pests and diseases could not be loaded.", retry: "Try again",
    empty: "There are no plants in your garden in the coming twelve months yet. Add plants or make a year plan to see what to watch for.",
    quiet: "No known pests or diseases for your plants this month. Nice!",
    now: "Now", active: "Watch out now", active_other: "Watch out this month", upcoming: "Coming up: prevent it now", upcoming_other: "The month after: prevent it now",
    kinds: { pest: "pest", disease: "disease", disorder: "growing problem" },
    on: "On", symptoms: "How to recognise it", prevent: "Prevent it", remedies: "If you have it", helpers: "Plants that help",
    tested: "Tested", tradition: "Gardeners' tradition", tradition_hint: "Gardeners have long done this, but the effect is not well proven.",
    in_garden: "in your garden", can_now: "can go outside now", from: (m) => `outside in ${m}`, add: "Add", added: "Added", add_failed: "Adding did not work. Please try again.",
    count: (n) => `${n} to watch for`,
  },
  fr: {
    title: "À surveiller chaque mois", intro: "Les ravageurs et maladies qui touchent vos plantes. Touchez un mois.",
    loading: "Chargement…", failed: "Les ravageurs et maladies n'ont pas pu être chargés.", retry: "Réessayer",
    empty: "Il n'y a pas encore de plantes dans votre potager pour les douze prochains mois. Ajoutez des plantes ou créez un plan annuel pour voir quoi surveiller.",
    quiet: "Aucun ravageur ni maladie connu pour vos plantes ce mois-ci. Parfait !",
    now: "Maintenant", active: "À surveiller maintenant", active_other: "À surveiller ce mois-là", upcoming: "Bientôt : à prévenir maintenant", upcoming_other: "Le mois suivant : à prévenir dès ce mois",
    kinds: { pest: "ravageur", disease: "maladie", disorder: "trouble de croissance" },
    on: "Sur", symptoms: "Comment le reconnaître", prevent: "Prévenir", remedies: "En cas d'attaque", helpers: "Plantes qui aident",
    tested: "Testé", tradition: "Tradition de jardiniers", tradition_hint: "Les jardiniers le font depuis longtemps, mais l'effet n'est pas bien prouvé.",
    in_garden: "dans votre potager", can_now: "peut aller dehors maintenant", from: (m) => `dehors en ${m}`, add: "Ajouter", added: "Ajouté", add_failed: "L'ajout a échoué. Veuillez réessayer.",
    count: (n) => `${n} à surveiller`,
  },
  de: {
    title: "Darauf jeden Monat achten", intro: "Schädlinge und Krankheiten, die deine Pflanzen treffen. Tippe auf einen Monat.",
    loading: "Wird geladen…", failed: "Die Schädlinge und Krankheiten konnten nicht geladen werden.", retry: "Erneut versuchen",
    empty: "In den nächsten zwölf Monaten stehen noch keine Pflanzen in deinem Garten. Füge Pflanzen hinzu oder erstelle einen Jahresplan, dann siehst du hier, worauf du achten musst.",
    quiet: "Diesen Monat keine bekannten Schädlinge oder Krankheiten für deine Pflanzen. Schön!",
    now: "Jetzt", active: "Jetzt aufpassen", active_other: "In diesem Monat aufpassen", upcoming: "Kommt bald: jetzt vorbeugen", upcoming_other: "Im Monat danach: jetzt vorbeugen",
    kinds: { pest: "Schädling", disease: "Krankheit", disorder: "Wachstumsstörung" },
    on: "An", symptoms: "So erkennst du es", prevent: "Vorbeugen", remedies: "Bei Befall", helpers: "Pflanzen, die helfen",
    tested: "Untersucht", tradition: "Gärtnererfahrung", tradition_hint: "Gärtner machen das schon lange, aber die Wirkung ist nicht gut belegt.",
    in_garden: "steht in deinem Garten", can_now: "kann jetzt nach draußen", from: (m) => `draußen im ${m}`, add: "Hinzufügen", added: "Hinzugefügt", add_failed: "Hinzufügen hat nicht geklappt. Bitte versuche es noch einmal.",
    count: (n) => `${n} Mal aufpassen`,
  },
  it: {
    title: "Da tenere d'occhio ogni mese", intro: "Parassiti e malattie che colpiscono le tue piante. Tocca un mese.", loading: "Carico…", failed: "Non è stato possibile caricare parassiti e malattie.", retry: "Riprova",
    empty: "Nei prossimi dodici mesi non ci sono ancora piante nel tuo orto. Aggiungi piante o crea un piano annuale per vedere a che cosa stare attenti.", quiet: "Questo mese nessun parassita o malattia nota per le tue piante. Bene!",
    now: "Ora", active: "Attenzione adesso", active_other: "Attenzione in questo mese", upcoming: "In arrivo: previeni ora", upcoming_other: "Il mese dopo: previeni ora",
    kinds: { pest: "parassita", disease: "malattia", disorder: "problema di crescita" }, on: "Su", symptoms: "Come si riconosce", prevent: "Come prevenire", remedies: "Se ce l'hai",
    helpers: "Piante che aiutano", tested: "Provato", tradition: "Tradizione degli orticoltori", tradition_hint: "Si fa da tanto tempo, ma l'effetto non è ben dimostrato.", in_garden: "nel tuo orto", can_now: "può andare fuori ora", from: (m) => `fuori in ${m}`, add: "Aggiungi", added: "Aggiunta", add_failed: "Non è stato possibile aggiungerla. Riprova.",
    count: (n) => `${n} da tenere d'occhio`,
  },
  pl: {
    title: "Na co uważać w każdym miesiącu", intro: "Szkodniki i choroby, które atakują Twoje rośliny. Dotknij miesiąca.", loading: "Wczytuję…", failed: "Nie udało się wczytać szkodników i chorób.", retry: "Spróbuj ponownie",
    empty: "W najbliższych dwunastu miesiącach nie ma jeszcze roślin w Twoim ogrodzie. Dodaj rośliny lub utwórz plan roczny, aby zobaczyć, na co uważać.", quiet: "W tym miesiącu nie są znane szkodniki ani choroby Twoich roślin. Świetnie!",
    now: "Teraz", active: "Uważaj teraz", active_other: "Uważaj w tym miesiącu", upcoming: "Nadchodzi: zapobiegaj już teraz", upcoming_other: "Miesiąc później: zapobiegaj już teraz",
    kinds: { pest: "szkodnik", disease: "choroba", disorder: "zaburzenie wzrostu" }, on: "Na", symptoms: "Jak rozpoznać", prevent: "Jak zapobiegać", remedies: "Gdy już jest",
    helpers: "Rośliny, które pomagają", tested: "Sprawdzone", tradition: "Tradycja ogrodników", tradition_hint: "Ogrodnicy robią to od dawna, ale działanie nie jest dobrze potwierdzone.", in_garden: "w Twoim ogrodzie", can_now: "może już trafić na zewnątrz", from: (m) => `na zewnątrz: ${m}`, add: "Dodaj", added: "Dodano", add_failed: "Nie udało się dodać. Spróbuj ponownie.",
    count: (n) => `uwaga na ${n}`,
  },
  pt: {
    title: "A que estar atento em cada mês", intro: "Pragas e doenças que afetam as suas plantas. Toque num mês.", loading: "A carregar…", failed: "Não foi possível carregar as pragas e doenças.", retry: "Tentar de novo",
    empty: "Nos próximos doze meses ainda não há plantas na sua horta. Adicione plantas ou faça um plano anual para ver a que estar atento.", quiet: "Este mês não há pragas nem doenças conhecidas para as suas plantas. Ótimo!",
    now: "Agora", active: "Atenção agora", active_other: "Atenção neste mês", upcoming: "A caminho: previna já", upcoming_other: "No mês seguinte: previna já",
    kinds: { pest: "praga", disease: "doença", disorder: "problema de crescimento" }, on: "Em", symptoms: "Como reconhecer", prevent: "Como prevenir", remedies: "Se já tem",
    helpers: "Plantas que ajudam", tested: "Comprovado", tradition: "Tradição dos hortelãos", tradition_hint: "Faz-se há muito tempo, mas o efeito não está bem provado.", in_garden: "na sua horta", can_now: "já pode ir lá para fora", from: (m) => `lá fora em ${m}`, add: "Adicionar", added: "Adicionada", add_failed: "Não foi possível adicionar. Tente de novo.",
    count: (n) => `${n} a vigiar`,
  },
  es: {
    title: "A qué estar atento cada mes", intro: "Plagas y enfermedades que afectan a tus plantas. Toca un mes.",
    loading: "Cargando…", failed: "No se han podido cargar las plagas y enfermedades.", retry: "Reintentar",
    empty: "Aún no hay plantas en tu huerto para los próximos doce meses. Añade plantas o haz un plan anual para ver qué vigilar.",
    quiet: "Este mes no hay plagas ni enfermedades conocidas para tus plantas. ¡Bien!",
    now: "Ahora", active: "Atención ahora", active_other: "Atención este mes", upcoming: "Lo que viene: prevenlo ya", upcoming_other: "El mes siguiente: prevenlo ya",
    kinds: { pest: "plaga", disease: "enfermedad", disorder: "problema de cultivo" },
    on: "En", symptoms: "Cómo reconocerlo", prevent: "Cómo evitarlo", remedies: "Si ya lo tienes", helpers: "Plantas que ayudan",
    tested: "Comprobado", tradition: "Tradición hortelana", tradition_hint: "Se hace desde hace mucho en los huertos, pero el efecto no está bien demostrado.",
    in_garden: "en tu huerto", can_now: "ya puede salir fuera", from: (m) => `fuera en ${m}`, add: "Añadir", added: "Añadida", add_failed: "No se ha podido añadir. Inténtalo de nuevo.",
    count: (n) => `${n} por vigilar`,
  },
  gl: {
    title: "A que estar atento cada mes", intro: "Pragas e enfermidades que afectan ás túas plantas. Toca un mes.",
    loading: "Cargando…", failed: "Non se puideron cargar as pragas e enfermidades.", retry: "Tentar de novo",
    empty: "Aínda non hai plantas na túa horta para os próximos doce meses. Engade plantas ou fai un plan anual para ver que vixiar.",
    quiet: "Este mes non hai pragas nin enfermidades coñecidas para as túas plantas. Ben!",
    now: "Agora", active: "Atención agora", active_other: "Atención este mes", upcoming: "O que vén: prevéno xa", upcoming_other: "O mes seguinte: prevéno xa",
    kinds: { pest: "praga", disease: "enfermidade", disorder: "problema de cultivo" },
    on: "En", symptoms: "Como recoñecelo", prevent: "Como evitalo", remedies: "Se xa o tes", helpers: "Plantas que axudan",
    tested: "Comprobado", tradition: "Tradición hortelá", tradition_hint: "Faise desde hai moito nas hortas, pero o efecto non está ben demostrado.",
    in_garden: "na túa horta", can_now: "xa pode saír fóra", from: (m) => `fóra en ${m}`, add: "Engadir", added: "Engadida", add_failed: "Non se puido engadir. Téntao de novo.",
    count: (n) => `${n} por vixiar`,
  },
};

const MAX_NAMES = 4;

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinPests extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = new Set();
    this._added = new Set();
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, dark, states, icon }. States are replaced only when they change.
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
      const data = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/pests", language: this._lang });
      if (request !== this._request) return; // a newer answer is on its way
      this._data = data;
      if (!data.months.some((m) => this._key(m) === this._selected)) this._selected = this._key(data.months[0]);
      this._render();
    } catch (err) {
      console.error("Harvestino: could not load the pests and diseases", err);
      if (request !== this._request) return;
      this._frame(`<p>${esc(this._t.failed)}</p><button class="add" id="retry">${esc(this._t.retry)}</button>`);
      this.shadowRoot.querySelector("#retry").addEventListener("click", () => this._load());
    }
  }

  _frame(html) {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><section><h3>🐛 ${esc(this._t.title)}</h3>${html}</section>`;
  }

  _key(month) {
    return `${month.year}-${month.month}`;
  }

  _name(month, options, year = 2027) {
    return inWords(new Date(year, month - 1, 15).toLocaleDateString(localeFor(this._lang === "en" ? "en-GB" : this._lang), options), this._lang === "en" ? "en-GB" : this._lang);
  }

  // [4, 5, 6] becomes "apr–jun"; months that run across the new year stay together.
  _range(months) {
    const has = new Set(months);
    const starts = months.filter((m) => !has.has(((m + 10) % 12) + 1));
    if (!starts.length) return `${this._name(1, { month: "short" })}–${this._name(12, { month: "short" })}`;
    return starts.map((start) => {
      let end = start;
      while (has.has((end % 12) + 1)) end = (end % 12) + 1;
      return start === end ? this._name(start, { month: "short" }) : `${this._name(start, { month: "short" })}–${this._name(end, { month: "short" })}`;
    }).join(", ");
  }

  _helper(plant) {
    const t = this._t;
    const info = plant.in_garden ? t.in_garden : plant.now ? t.can_now : plant.months.length ? t.from(this._range(plant.months)) : "";
    const added = this._added.has(plant.crop_id);
    const button = plant.in_garden ? "" : `<button class="add" data-add="${esc(plant.crop_id)}" ${added || this._busy ? "disabled" : ""}
      aria-label="${esc(`${t.add}: ${plant.name}`)}">${esc(added ? t.added : t.add)}</button>`;
    return `<li class="${plant.in_garden || plant.now ? "ready" : ""}">${this._context.icon(plant)}
      <span class="who"><b>${esc(plant.name)}</b><span class="muted">${esc(info)}</span></span>${button}</li>`;
  }

  // Aphids can be on every plant: a few names are enough until the row is opened.
  _names(names) {
    return names.length > MAX_NAMES + 1 ? `${names.slice(0, MAX_NAMES).join(", ")} +${names.length - MAX_NAMES}` : names.join(", ");
  }

  _pest(entry, upcoming) {
    const t = this._t;
    const pest = this._data.pests[entry.id];
    const list = (title, items) => (items.length ? `<h5>${esc(title)}</h5><ul class="tips">${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
    const helpers = entry.helpers.map((helper) => `<div class="helper"><p>${esc(helper.text)}
        <span class="proof ${helper.proof}" ${helper.proof === "tradition" ? `title="${esc(t.tradition_hint)}"` : ""}>${esc(t[helper.proof])}</span></p>
        <ul class="plants">${helper.plants.map((plant) => this._helper(plant)).join("")}</ul></div>`).join("");
    const tradition = entry.helpers.some((helper) => helper.proof === "tradition");
    const prevent = list(t.prevent, pest.prevent);
    // What is still to come can be prevented; what is there needs to be recognised and treated.
    const recognise = `<h5>${esc(t.symptoms)}</h5><p>${esc(pest.symptoms)}</p>`;
    const body = upcoming ? prevent + (helpers && `<h5>${esc(t.helpers)}</h5>${helpers}`) + recognise
      : recognise + prevent + list(t.remedies, pest.remedies) + (helpers && `<h5>${esc(t.helpers)}</h5>${helpers}`);
    return `<details data-pest="${esc(entry.id)}" ${this._open.has(entry.id) ? "open" : ""}>
      <summary><span class="emoji">${esc(pest.emoji)}</span><span class="who"><b>${esc(pest.name)}</b>
        <span class="muted">${esc(`${t.on}: ${this._names(entry.plants)}`)}</span></span><span class="kind ${esc(pest.kind)}">${esc(t.kinds[pest.kind])}</span></summary>
      <div class="body">${body}${tradition ? `<p class="muted note">${esc(`${t.tradition}: ${t.tradition_hint}`)}</p>` : ""}</div></details>`;
  }

  _render(focus) {
    const t = this._t;
    const { months } = this._data;
    if (!months.some((m) => m.active.length || m.upcoming.length)) {
      this._frame(`<p class="muted">${esc(t.empty)}</p>`);
      return;
    }
    const month = months.find((m) => this._key(m) === this._selected);
    const current = month === months[0];
    const strip = months.map((m, i) => `<button data-month="${this._key(m)}" aria-pressed="${m === month}"
        aria-label="${esc(`${this._name(m.month, { month: "long", year: "numeric" }, m.year)}: ${t.count(m.active.length)}`)}">
        <small>${i === 0 ? esc(t.now) : m.month === 1 ? m.year : "&nbsp;"}</small>${esc(this._name(m.month, { month: "short" }).replace(".", ""))}
        <i class="n${m.active.length > 12 ? 3 : m.active.length > 4 ? 2 : m.active.length ? 1 : 0}">${m.active.length || "·"}</i></button>`).join("");
    const title = this._name(month.month, { month: "long", year: "numeric" }, month.year);
    const block = (heading, entries, upcoming) => (entries.length
      ? `<h4>${esc(heading)}</h4><div class="list">${entries.map((entry) => this._pest(entry, upcoming)).join("")}</div>` : "");
    const left = this.shadowRoot.querySelector(".strip")?.scrollLeft || 0;
    this._frame(`<p class="muted">${esc(t.intro)}</p><div class="strip">${strip}</div>
      <h2 aria-live="polite">${esc(title[0].toUpperCase() + title.slice(1))}</h2>
      <div role="alert">${this._error ? `<p class="caution">${esc(t.add_failed)}</p>` : ""}</div>
      ${month.active.length ? "" : `<p class="muted">${esc(t.quiet)}</p>`}
      ${block(current ? t.active : t.active_other, month.active, false)}${block(current ? t.upcoming : t.upcoming_other, month.upcoming, true)}`);
    const root = this.shadowRoot;
    root.querySelector(".strip").scrollLeft = left;
    root.querySelectorAll("[data-month]").forEach((el) => el.addEventListener("click", () => {
      this._selected = el.dataset.month;
      this._render(`[data-month="${this._selected}"]`);
    }));
    root.querySelectorAll("details").forEach((el) => el.addEventListener("toggle", () => this._open[el.open ? "add" : "delete"](el.dataset.pest)));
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
  h2, h3, h4, h5, p { margin: 0; }
  h3 { font-size: 1.08rem; margin-bottom: 4px; }
  h2 { font-size: 1.3rem; margin-top: 14px; }
  h4 { font-size: 0.98rem; margin: 14px 0 8px; }
  h5 { font-size: 0.9rem; margin: 10px 0 2px; color: var(--green-dark); }
  .muted { color: var(--muted); font-size: 0.88rem; }
  button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; padding: 0; }
  button:disabled { cursor: default; opacity: 0.55; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  .strip { display: grid; grid-template-columns: repeat(12, minmax(44px, 1fr)); gap: 4px; overflow-x: auto; margin-top: 10px; padding: 3px; }
  .strip button { display: flex; flex-direction: column; align-items: center; padding: 4px 0 7px; border-radius: 12px; font-weight: 700; font-size: 0.86rem; }
  .strip button[aria-pressed="true"] { background: var(--soft); color: var(--green-dark); }
  .strip small { font-weight: 400; font-size: 0.68rem; color: var(--muted); }
  .strip i { font-style: normal; font-size: 0.8rem; width: 28px; line-height: 22px; border-radius: 11px; margin-top: 3px; color: var(--muted); }
  .strip .n1 { background: #fdf0c8; color: #5c4400; }
  .strip .n2 { background: #f8d28c; color: #4d3200; }
  .strip .n3 { background: #eda85e; color: #3d2200; }
  .list { display: grid; gap: 8px; }
  details { background: var(--inner); border-radius: 14px; }
  summary { display: flex; align-items: center; gap: 10px; padding: 9px 12px; cursor: pointer; list-style: none; border-radius: 14px; }
  summary::-webkit-details-marker { display: none; }
  .emoji { font-size: 1.4rem; flex: none; }
  .who { flex: 1; min-width: 0; line-height: 1.25; }
  .who .muted { display: block; }
  .kind { flex: none; font-size: 0.76rem; font-weight: 700; border-radius: 999px; padding: 3px 9px; background: #fbe3d3; color: #7a3410; }
  .kind.disease { background: #eadff2; color: #57307a; }
  .kind.disorder { background: #dcebf5; color: #1f4d6e; }
  .body { padding: 0 14px 12px; font-size: 0.92rem; }
  .tips { margin: 2px 0 0; padding-left: 1.2em; }
  .helper + .helper { border-top: 1px solid var(--line); margin-top: 8px; padding-top: 8px; }
  .proof { display: inline-block; font-size: 0.74rem; font-weight: 700; border-radius: 999px; padding: 1px 8px; border: 1px solid var(--line); color: var(--muted); }
  .proof.tested { background: var(--soft); color: var(--green-dark); border-color: transparent; }
  .plants { list-style: none; margin: 6px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 4px 16px; }
  .plants li { display: flex; align-items: center; gap: 9px; min-height: 42px; }
  .plants img { width: 34px; height: 34px; flex: none; }
  .ready .who .muted { color: var(--green-dark); font-weight: 700; }
  .add { flex: none; border-radius: 12px; padding: 7px 11px; font-weight: 700; font-size: 0.82rem; background: var(--soft); color: var(--green-dark); }
  .note { margin-top: 10px; }
  .caution { background: #fdf0c8; color: #5c4400; border-radius: 14px; padding: 10px 14px; margin-top: 10px; }
`;

if (!customElements.get("moestuin-pests")) customElements.define("moestuin-pests", MoestuinPests);
