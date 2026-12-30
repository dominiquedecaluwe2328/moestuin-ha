/*
 * Harvestino harvest comparison: which variety, bed or year gave the most per plant.
 * Used by moestuin-card.js in the planting diary. The numbers come from harvests.py.
 */

const TEXTS = {
  nl: {
    title: "Opbrengst vergelijken", crop: "Gewas", by: { variety: "Ras", bed: "Bed", year: "Jaar" }, compare: "Vergelijk per",
    none: { variety: "Ras niet ingevuld", bed: "Zonder bed" }, per_plant: (a) => `${a} per plant`,
    from: (a, n) => `${a} van ${n} ${n === 1 ? "plant" : "planten"}`, uncounted: (a) => `${a}, aantal planten niet ingevuld`,
    partly: (a) => `${a} in totaal, niet overal is het aantal planten ingevuld`,
    single: { variety: "Je hebt van dit gewas nog maar één ras geoogst.", bed: "Je hebt dit gewas nog maar in één bed geoogst.", year: "Je hebt dit gewas nog maar één jaar geoogst." },
    counts: "Aantal planten", counts_hint: "Vul in hoeveel planten er stonden. Dan is een klein bed eerlijk te vergelijken met een groot bed.",
    units: { pieces: "stuks", bunches: "bossen" }, failed: "Dat is niet gelukt. Probeer het nog eens.",
  },
  en: {
    title: "Compare harvests", crop: "Crop", by: { variety: "Variety", bed: "Bed", year: "Year" }, compare: "Compare by",
    none: { variety: "Variety not filled in", bed: "No bed" }, per_plant: (a) => `${a} per plant`,
    from: (a, n) => `${a} from ${n} ${n === 1 ? "plant" : "plants"}`, uncounted: (a) => `${a}, number of plants not filled in`,
    partly: (a) => `${a} in total, the number of plants is not filled in everywhere`,
    single: { variety: "You have harvested only one variety of this crop so far.", bed: "You have harvested this crop from only one bed so far.", year: "You have harvested this crop in only one year so far." },
    counts: "Number of plants", counts_hint: "Fill in how many plants there were. Then you can compare a small bed fairly with a large one.",
    units: { pieces: "pieces", bunches: "bunches" }, failed: "That did not work. Please try again.",
  },
  fr: {
    title: "Comparer les récoltes", crop: "Culture", by: { variety: "Variété", bed: "Planche", year: "Année" }, compare: "Comparer par",
    none: { variety: "Variété non indiquée", bed: "Sans planche" }, per_plant: (a) => `${a} par plante`,
    from: (a, n) => `${a} de ${n} ${n === 1 ? "plante" : "plantes"}`, uncounted: (a) => `${a}, nombre de plantes non indiqué`,
    partly: (a) => `${a} au total, le nombre de plantes n'est pas indiqué partout`,
    single: { variety: "Vous n'avez récolté qu'une seule variété de cette culture.", bed: "Vous n'avez récolté cette culture que dans une seule planche.", year: "Vous n'avez récolté cette culture qu'une seule année." },
    counts: "Nombre de plantes", counts_hint: "Indiquez combien de plantes il y avait. Une petite planche se compare alors équitablement à une grande.",
    units: { pieces: "pièces", bunches: "bottes" }, failed: "Cela n'a pas fonctionné. Veuillez réessayer.",
  },
  de: {
    title: "Ernte vergleichen", crop: "Kultur", by: { variety: "Sorte", bed: "Beet", year: "Jahr" }, compare: "Vergleichen nach",
    none: { variety: "Sorte nicht angegeben", bed: "Ohne Beet" }, per_plant: (a) => `${a} pro Pflanze`,
    from: (a, n) => `${a} von ${n} ${n === 1 ? "Pflanze" : "Pflanzen"}`, uncounted: (a) => `${a}, Anzahl Pflanzen nicht angegeben`,
    partly: (a) => `${a} insgesamt, die Anzahl Pflanzen ist nicht überall angegeben`,
    single: { variety: "Du hast bisher nur eine Sorte dieser Kultur geerntet.", bed: "Du hast diese Kultur bisher nur in einem Beet geerntet.", year: "Du hast diese Kultur bisher nur in einem Jahr geerntet." },
    counts: "Anzahl Pflanzen", counts_hint: "Trag ein, wie viele Pflanzen es waren. Dann lässt sich ein kleines Beet fair mit einem großen vergleichen.",
    units: { pieces: "Stück", bunches: "Bund" }, failed: "Das hat nicht geklappt. Bitte versuche es noch einmal.",
  },
};
const GROUPS = ["variety", "bed", "year"];

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinHarvests extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._by = null; // null: whatever has something to compare
    this._crop = null;
    this._error = "";
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const value = this.context;
      delete this.context;
      this.context = value;
    }
  }

  // context: { hass, language, locale, dark, state, icon }
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (old && old.language !== context.language) this._draw();
    if (!old || old.state !== context.state) this._load();
  }

  get context() {
    return this._context;
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  async _load() {
    const request = (this._request = (this._request || 0) + 1);
    try {
      const data = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/harvests" });
      if (request !== this._request) return; // a newer answer is on its way
      this._data = data;
    } catch (err) {
      console.error("Harvestino: could not compare the harvests", err);
      return;
    }
    this._draw();
  }

  _amount(value, unit) {
    const number = (n, digits) => n.toLocaleString(this._context.locale, { maximumFractionDigits: digits });
    if (unit !== "kg") return `${number(value, 1)} ${this._t.units[unit] || unit}`;
    return value < 1 ? `${number(value * 1000, 0)} g` : `${number(value, 2)} kg`;
  }

  // Where the garden year does not begin in January, it covers two years.
  _year(year) {
    return this._data.season_start > 1 ? `${year}/${year + 1}` : String(year);
  }

  _draw() {
    const crops = this._data?.crops || [];
    this.hidden = !crops.length;
    if (!crops.length) {
      this.shadowRoot.innerHTML = "";
      return;
    }
    const t = this._t;
    const id = (c) => `${c.key}|${c.unit}`;
    const crop = crops.find((c) => id(c) === this._crop) || crops[0];
    const by = this._by || GROUPS.find((g) => crop[g].length > 1) || "variety";
    const groups = crop[by];
    // Drawing again must not take the field away that someone is filling in.
    const busy = this.shadowRoot.activeElement?.dataset.count;
    const typed = busy && this.shadowRoot.activeElement.value;
    const open = this.shadowRoot.querySelector("details")?.open ?? crop.plantings.some((p) => !p.count);
    const most = Math.max(...groups.map((g) => g.per_plant || 0), 0.0001);
    const name = (g) => (by === "year" ? this._year(g.key) : g.label || t.none[by]);
    const twice = (c) => crops.filter((x) => x.key === c.key).length > 1;
    const row = (g) => `<li>
        <b>${esc(name(g))}</b><span class="value">${g.per_plant === null ? "" : esc(t.per_plant(this._amount(g.per_plant, crop.unit)))}</span>
        ${g.per_plant === null ? "" : `<div class="bar"><i style="width:${Math.max(3, (g.per_plant / most) * 100)}%"></i></div>`}
        <small>${esc(g.per_plant === null ? t.uncounted(this._amount(g.amount, crop.unit)) : g.missing ? t.partly(this._amount(g.amount, crop.unit)) : t.from(this._amount(g.amount, crop.unit), g.count))}</small>
      </li>`;
    const plantings = [...new Map(crop.plantings.map((p) => [p.plant_id, p])).values()];
    const facts = (p) => [p.variety_name || crop.name, p.bed || t.none.bed, crop.plantings.filter((x) => x.plant_id === p.plant_id).map((x) => this._year(x.year)).reverse().join(", ")].join(" · ");
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><section>
      <h3>⚖️ ${esc(t.title)}</h3>
      <div class="tools">
        <span class="picture">${this._context.icon({ crop_id: crop.crop_id, name: crop.name })}</span>
        <label>${esc(t.crop)}<select>${crops.map((c) => `<option value="${esc(id(c))}" ${c === crop ? "selected" : ""}>${esc(twice(c) ? `${c.name} (${t.units[c.unit] || c.unit})` : c.name)}</option>`).join("")}</select></label>
        <div class="by" role="group" aria-label="${esc(t.compare)}">${GROUPS.map((g) => `<button data-by="${g}" aria-pressed="${g === by}">${esc(t.by[g])}</button>`).join("")}</div>
      </div>
      <ul>${groups.map(row).join("")}</ul>
      ${groups.length < 2 ? `<p class="muted">${esc(t.single[by])}</p>` : ""}
      <details ${open ? "open" : ""}><summary>${esc(t.counts)}</summary>
        <p class="muted">${esc(t.counts_hint)}</p>
        ${plantings.map((p) => `<label class="count"><span>${esc(facts(p))}</span><input type="number" min="1" max="10000" step="1" inputmode="numeric" data-count="${esc(p.plant_id)}" value="${esc(p.count ?? "")}"></label>`).join("")}
      </details>
      <p class="error" role="alert">${esc(this._error)}</p>
    </section>`;
    const root = this.shadowRoot;
    root.querySelector("select").addEventListener("change", (ev) => {
      this._crop = ev.target.value;
      this._by = null;
      this._draw();
      root.querySelector("select").focus();
    });
    root.querySelectorAll("[data-by]").forEach((el) =>
      el.addEventListener("click", () => {
        this._by = el.dataset.by;
        this._draw();
        root.querySelector(`[data-by="${this._by}"]`).focus();
      })
    );
    root.querySelectorAll("[data-count]").forEach((el) => {
      el.addEventListener("change", () => this._count(el));
      if (el.dataset.count !== busy) return;
      el.value = typed;
      el.focus({ preventScroll: true });
    });
  }

  async _count(el) {
    if (!el.checkValidity()) return void el.reportValidity();
    try {
      await this._context.hass.callService("moestuin", "set_plant_count", { plant: el.dataset.count, count: el.value ? Number(el.value) : null });
      this._error = "";
    } catch (err) {
      console.error("Harvestino: could not save the number of plants", err);
      this._error = this._t.failed;
      this._draw();
    }
  }
}

const STYLES = `
  :host { display: block; --bg: #fbf7ec; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.35); --track: #f8dde7; --bar: linear-gradient(90deg, #e58aa9, #b8456f); --warn: #a8442f; }
  :host([hidden]) { display: none; }
  :host([dark]) { color-scheme: dark; --bg: #1f2219; --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --track: #4a333c; --warn: #f0a08e; }
  * { box-sizing: border-box; }
  section { background: var(--surface); color: var(--text); border-radius: 18px; padding: 14px; box-shadow: 0 2px 10px rgba(60,70,40,0.08); display: grid; gap: 12px; }
  h3, p, ul { margin: 0; padding: 0; }
  h3 { font-size: 1.05rem; }
  .muted, small { color: var(--muted); line-height: 1.45; font-size: 0.86rem; }
  .tools { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px 14px; }
  .picture img { width: 44px; height: 44px; display: block; }
  label { display: grid; gap: 5px; font-size: 0.9rem; font-weight: 700; min-width: 0; }
  .tools label { flex: 1; min-width: 150px; max-width: 280px; }
  input, select { font: inherit; font-size: 1rem; font-weight: 400; color: inherit; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 9px 12px; width: 100%; min-height: 44px; }
  .by { display: flex; background: var(--bg); border-radius: 999px; padding: 3px; }
  .by button { font: inherit; font-weight: 700; color: var(--muted); background: none; border: none; border-radius: 999px; padding: 8px 16px; min-height: 40px; cursor: pointer; }
  .by [aria-pressed="true"] { background: var(--green-dark); color: var(--surface); }
  ul { list-style: none; display: grid; gap: 12px; }
  li { display: grid; grid-template-columns: 1fr auto; gap: 4px 10px; }
  li b { overflow-wrap: anywhere; min-width: 0; }
  .value { font-weight: 800; white-space: nowrap; }
  .bar { grid-column: 1 / -1; height: 12px; border-radius: 999px; background: var(--track); overflow: hidden; }
  .bar i { display: block; height: 100%; border-radius: 999px; background: var(--bar); }
  small { grid-column: 1 / -1; }
  summary { cursor: pointer; color: var(--green-dark); font-weight: 700; padding: 8px 0; }
  .count { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 5px 0; font-weight: 400; }
  .count span { min-width: 0; overflow-wrap: anywhere; }
  .count input { width: 96px; flex: none; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  .error { color: var(--warn); font-weight: 700; }
  .error:empty { display: none; }
`;

if (!customElements.get("moestuin-harvests")) customElements.define("moestuin-harvests", MoestuinHarvests);
