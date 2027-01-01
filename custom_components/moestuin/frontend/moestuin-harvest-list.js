/*
 * Harvestino harvest list: write down what you picked of several plants in one go.
 * Used by moestuin-card.js in the planting diary. Every row becomes an ordinary diary entry.
 */

import { localeFor } from "./moestuin-garden-words.js";

const plural = (n, one, few, many) => (n === 1 ? one : n % 10 > 1 && n % 10 < 5 && !(n % 100 > 11 && n % 100 < 15) ? few : many);

const TEXTS = {
  nl: {
    title: "Oogstlijst", hint: "Meer dan één ding geoogst? Vul in hoeveel en bewaar alles in één keer. Wat je leeg laat, telt niet mee.", day: "Datum", find: "Zoek een plant",
    amount: "Hoeveel", unit: "Eenheid", none: "Zet eerst een plant in je tuin.", no_match: "Geen plant met die naam in je tuin.",
    save: (n) => (n ? `Bewaar ${n} ${n === 1 ? "oogst" : "oogsten"}` : "Bewaar"), saved: (n) => `${n} ${n === 1 ? "oogst" : "oogsten"} vastgelegd.`, failed: (n) => `Dit is niet gelukt: ${n}. Probeer het nog eens.`,
  },
  en: {
    title: "Harvest list", hint: "Picked more than one thing? Fill in how much and save it all in one go. What you leave empty does not count.", day: "Date", find: "Find a plant",
    amount: "How much", unit: "Unit", none: "Add a plant to your garden first.", no_match: "No plant with that name in your garden.",
    save: (n) => (n ? `Save ${n} ${n === 1 ? "harvest" : "harvests"}` : "Save"), saved: (n) => `${n} ${n === 1 ? "harvest" : "harvests"} recorded.`, failed: (n) => `This did not work: ${n}. Please try again.`,
  },
  fr: {
    title: "Liste de récolte", hint: "Vous avez récolté plusieurs choses ? Indiquez les quantités et enregistrez tout en une fois. Ce qui reste vide ne compte pas.", day: "Date", find: "Chercher une plante",
    amount: "Combien", unit: "Unité", none: "Ajoutez d'abord une plante à votre potager.", no_match: "Aucune plante de ce nom dans votre potager.",
    save: (n) => (n ? `Enregistrer ${n} ${n === 1 ? "récolte" : "récoltes"}` : "Enregistrer"), saved: (n) => `${n} ${n === 1 ? "récolte enregistrée" : "récoltes enregistrées"}.`, failed: (n) => `Cela n'a pas fonctionné : ${n}. Veuillez réessayer.`,
  },
  de: {
    title: "Ernteliste", hint: "Mehr als eine Sache geerntet? Trag die Mengen ein und speichere alles auf einmal. Was leer bleibt, zählt nicht mit.", day: "Datum", find: "Pflanze suchen",
    amount: "Wie viel", unit: "Einheit", none: "Setz zuerst eine Pflanze in deinen Garten.", no_match: "Keine Pflanze mit diesem Namen in deinem Garten.",
    save: (n) => (n ? `${n} ${n === 1 ? "Ernte" : "Ernten"} speichern` : "Speichern"), saved: (n) => `${n} ${n === 1 ? "Ernte" : "Ernten"} eingetragen.`, failed: (n) => `Das hat nicht geklappt: ${n}. Bitte versuche es noch einmal.`,
  },
  it: {
    title: "Lista del raccolto", hint: "Hai raccolto più cose? Indica le quantità e salva tutto in una volta. Quello che lasci vuoto non conta.", day: "Data", find: "Cerca una pianta",
    amount: "Quanto", unit: "Unità", none: "Prima aggiungi una pianta al tuo orto.", no_match: "Nessuna pianta con questo nome nel tuo orto.",
    save: (n) => (n ? `Salva ${n} ${n === 1 ? "raccolto" : "raccolti"}` : "Salva"), saved: (n) => `${n} ${n === 1 ? "raccolto annotato" : "raccolti annotati"}.`, failed: (n) => `Non ha funzionato: ${n}. Riprova.`,
  },
  pl: {
    title: "Lista zbiorów", hint: "Zebrano więcej niż jedną rzecz? Podaj ilości i zapisz wszystko naraz. Puste pola się nie liczą.", day: "Data", find: "Szukaj rośliny",
    amount: "Ile", unit: "Jednostka", none: "Najpierw dodaj roślinę do ogrodu.", no_match: "W ogrodzie nie ma rośliny o tej nazwie.",
    save: (n) => (n ? `Zapisz ${n} ${plural(n, "zbiór", "zbiory", "zbiorów")}` : "Zapisz"), saved: (n) => `Zapisano ${n} ${plural(n, "zbiór", "zbiory", "zbiorów")}.`, failed: (n) => `Nie udało się: ${n}. Spróbuj ponownie.`,
  },
  pt: {
    title: "Lista da colheita", hint: "Colheu mais do que uma coisa? Indique as quantidades e guarde tudo de uma vez. O que ficar vazio não conta.", day: "Data", find: "Procurar uma planta",
    amount: "Quanto", unit: "Unidade", none: "Adicione primeiro uma planta à sua horta.", no_match: "Nenhuma planta com esse nome na sua horta.",
    save: (n) => (n ? `Guardar ${n} ${n === 1 ? "colheita" : "colheitas"}` : "Guardar"), saved: (n) => `${n} ${n === 1 ? "colheita registada" : "colheitas registadas"}.`, failed: (n) => `Não resultou: ${n}. Tente de novo.`,
  },
  es: {
    title: "Lista de cosecha", hint: "¿Has cosechado varias cosas? Pon las cantidades y guárdalo todo de una vez. Lo que dejes vacío no cuenta.", day: "Fecha", find: "Buscar una planta",
    amount: "Cuánto", unit: "Unidad", none: "Añade primero una planta a tu huerto.", no_match: "No hay ninguna planta con ese nombre en tu huerto.",
    save: (n) => (n ? `Guardar ${n} ${n === 1 ? "cosecha" : "cosechas"}` : "Guardar"), saved: (n) => `${n} ${n === 1 ? "cosecha apuntada" : "cosechas apuntadas"}.`, failed: (n) => `No ha funcionado: ${n}. Inténtalo de nuevo.`,
  },
  gl: {
    title: "Lista da colleita", hint: "Colleitaches varias cousas? Pon as cantidades e gárdao todo dunha vez. O que deixes baleiro non conta.", day: "Data", find: "Buscar unha planta",
    amount: "Canto", unit: "Unidade", none: "Engade primeiro unha planta á túa horta.", no_match: "Non hai ningunha planta con ese nome na túa horta.",
    save: (n) => (n ? `Gardar ${n} ${n === 1 ? "colleita" : "colleitas"}` : "Gardar"), saved: (n) => `${n} ${n === 1 ? "colleita apuntada" : "colleitas apuntadas"}.`, failed: (n) => `Non funcionou: ${n}. Téntao de novo.`,
  },
};
// With fewer plants than this there is nothing to search.
const SEARCH_FROM = 9;

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const plain = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

class MoestuinHarvestList extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._filled = new Map(); // name of the plant -> { amount, unit }
    this._day = "";
    this._open = false;
    this._message = "";
    this._failed = false;
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const value = this.context;
      delete this.context;
      this.context = value;
    }
  }

  // context: { hass, language, locale, dark, today, plants, units: [[unit, name]], icon }
  set context(context) {
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    const key = JSON.stringify([context.language, context.today, context.units, this._rows().map((r) => [r.name, r.beds, r.unit])]);
    if (key === this._key) return; // nothing new to show: leave alone what someone is filling in
    this._key = key;
    this._draw();
  }

  get context() {
    return this._context;
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  // One row per variety, whatever bed it is in, with the unit it was last harvested in.
  _rows() {
    const { plants, units, locale } = this._context;
    const rows = new Map();
    for (const plant of plants.filter((p) => !p.harvested)) {
      const row = rows.get(plant.name.toLowerCase()) || { name: plant.name, plant, beds: 0, last: null };
      row.beds++;
      for (const e of plant.log || []) if (e.action === "harvest" && e.amount && (!row.last || e.date >= row.last.date)) row.last = e;
      rows.set(plant.name.toLowerCase(), row);
    }
    const known = units.map(([unit]) => unit);
    return [...rows.values()]
      .map((row) => ({ ...row, unit: known.includes(row.last?.unit) ? row.last.unit : known[0] }))
      .sort((a, b) => a.name.localeCompare(b.name, localeFor(locale)));
  }

  get _ready() {
    return [...this._filled].filter(([, v]) => Number(v.amount) > 0);
  }

  _draw() {
    const t = this._t;
    const { units, today, icon } = this._context;
    const rows = this._rows();
    const active = this.shadowRoot.activeElement;
    const focus = active?.id ? `#${active.id}` : active?.dataset.name ? `[data-name="${CSS.escape(active.dataset.name)}"]${active.tagName === "SELECT" ? "select" : "input"}` : null;
    this._find ??= "";
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><section><details ${this._open ? "open" : ""}>
      <summary>🧺 ${esc(t.title)}</summary>
      <p class="muted">${esc(rows.length ? t.hint : t.none)}</p>
      ${rows.length ? `<form novalidate>
        <div class="tools"><label>${esc(t.day)}<input id="day" type="date" required max="${esc(today)}" value="${esc(this._day || today)}"></label>
          ${rows.length >= SEARCH_FROM ? `<label>${esc(t.find)}<input id="find" type="search" value="${esc(this._find)}"></label>` : ""}</div>
        <ul>${rows.map((row) => {
          const filled = this._filled.get(row.name);
          const unit = units.some(([u]) => u === filled?.unit) ? filled.unit : row.unit;
          return `<li data-row="${esc(row.name)}"><span class="picture">${icon(row.plant)}</span><b>${esc(row.name)}</b>
            <span class="fields"><input data-name="${esc(row.name)}" type="number" min="0" max="100000" step="any" inputmode="decimal" aria-label="${esc(`${row.name}: ${t.amount}`)}" placeholder="0" value="${esc(filled?.amount ?? "")}">
            <select data-name="${esc(row.name)}" aria-label="${esc(`${row.name}: ${t.unit}`)}">${units.map(([u, name]) => `<option value="${u}" ${u === unit ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></span></li>`;
        }).join("")}</ul>
        <p class="muted" id="nothing" hidden>${esc(t.no_match)}</p>
        <button id="save"></button>
      </form>` : ""}
      <p class="message ${this._failed ? "bad" : ""}" role="status">${esc(this._message)}</p>
    </details></section>`;
    const root = this.shadowRoot;
    root.querySelector("details").addEventListener("toggle", (ev) => (this._open = ev.target.open));
    root.querySelector("#day")?.addEventListener("input", (ev) => (this._day = ev.target.value));
    root.querySelector("#find")?.addEventListener("input", (ev) => {
      this._find = ev.target.value;
      this._search();
    });
    root.querySelectorAll("li").forEach((li) => {
      const keep = () => {
        this._filled.set(li.dataset.row, { amount: li.querySelector("input").value, unit: li.querySelector("select").value });
        this._say("");
        this._count();
      };
      li.querySelector("input").addEventListener("input", keep);
      li.querySelector("select").addEventListener("change", keep);
    });
    root.querySelector("form")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      this._save();
    });
    this._search();
    this._count();
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
  }

  _search() {
    const find = plain(this._find.trim());
    let shown = 0;
    this.shadowRoot.querySelectorAll("li").forEach((li) => {
      li.hidden = !plain(li.dataset.row).includes(find);
      if (!li.hidden) shown++;
    });
    const nothing = this.shadowRoot.querySelector("#nothing");
    if (nothing) nothing.hidden = shown > 0;
  }

  _count() {
    const button = this.shadowRoot.querySelector("#save");
    if (!button) return;
    const ready = this._ready.length;
    button.textContent = this._t.save(ready);
    button.disabled = !ready || this._busy;
  }

  _say(message, failed = false) {
    this._message = message;
    this._failed = failed;
    const place = this.shadowRoot.querySelector(".message");
    place.textContent = message;
    place.classList.toggle("bad", failed);
  }

  async _save() {
    const day = this.shadowRoot.querySelector("#day");
    if (this._busy || !this._ready.length || !day.reportValidity()) return;
    this._busy = true;
    this._count();
    const date = day.value, missed = [];
    let saved = 0;
    for (const [name, { amount, unit }] of this._ready) {
      const same = this._context.plants.filter((p) => !p.harvested && p.name.toLowerCase() === name.toLowerCase());
      if (!same.length) {
        this._filled.delete(name);
        continue;
      }
      try {
        // A variety in several beds is shared out over them, like in the diary.
        await this._context.hass.callService("moestuin", "log_action", { plant: same[0].uid, action: "harvest", date, amount: Number(amount), unit, ...(same.length > 1 && { everywhere: true }) });
        this._filled.delete(name);
        saved++;
      } catch (err) {
        console.error("Harvestino: could not record the harvest", err);
        missed.push(name); // stays filled in, to try again
      }
    }
    this._busy = false;
    this._message = [saved && this._t.saved(saved), missed.length && this._t.failed(missed.join(", "))].filter(Boolean).join(" ");
    this._failed = missed.length > 0;
    this._draw();
  }
}

const STYLES = `
  :host { display: block; --bg: #fbf7ec; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --line: rgba(120,130,100,0.35); --warn: #a8442f; }
  :host([dark]) { color-scheme: dark; --bg: #1f2219; --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --warn: #f0a08e; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  section { background: var(--surface); color: var(--text); border-radius: 18px; padding: 6px 14px; box-shadow: 0 2px 10px rgba(60,70,40,0.08); }
  p, ul { margin: 0; padding: 0; }
  summary { cursor: pointer; font-size: 1.05rem; font-weight: 800; padding: 10px 0; }
  .muted { color: var(--muted); line-height: 1.45; font-size: 0.9rem; }
  form { display: grid; gap: 12px; padding: 12px 0; }
  .tools { display: flex; flex-wrap: wrap; gap: 10px 14px; }
  label { display: grid; gap: 5px; font-size: 0.9rem; font-weight: 700; flex: 1; min-width: 150px; max-width: 280px; }
  input, select { font: inherit; font-size: 1rem; font-weight: 400; color: inherit; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 9px 10px; width: 100%; min-height: 44px; }
  ul { list-style: none; max-height: 60vh; overflow-y: auto; }
  li { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 6px 10px; align-items: center; padding: 6px 2px; border-top: 1px solid var(--line); }
  li b { overflow-wrap: anywhere; }
  .picture img { width: 32px; height: 32px; display: block; }
  .fields { display: flex; gap: 6px; }
  .fields input { width: 84px; }
  .fields select { width: 104px; }
  button { font: inherit; font-weight: 800; color: var(--surface); background: var(--green-dark); border: none; border-radius: 999px; padding: 10px 22px; min-height: 46px; cursor: pointer; justify-self: start; }
  button:disabled { opacity: 0.5; cursor: default; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  .message { font-weight: 700; color: var(--green-dark); padding-bottom: 8px; }
  .message.bad { color: var(--warn); }
  .message:empty { display: none; }
  @media (max-width: 480px) { li { grid-template-columns: 34px minmax(0, 1fr); } .fields { grid-column: 2; } }
`;

if (!customElements.get("moestuin-harvest-list")) customElements.define("moestuin-harvest-list", MoestuinHarvestList);
