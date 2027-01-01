/*
 * Harvestino harvests: what a year gave per kind and variety, and which variety, bed or year gave the most per plant.
 * Used by moestuin-card.js in the planting diary. The numbers come from harvests.py.
 */

const TEXTS = {
  nl: {
    hot_peppers: "Hete pepers",
    title: "Opbrengst vergelijken", crop: "Gewas", by: { variety: "Ras", bed: "Bed", year: "Jaar" }, compare: "Vergelijk per",
    none: { variety: "Ras niet ingevuld", bed: "Zonder bed" }, per_plant: (a) => `${a} per plant`,
    from: (a, n) => `${a} van ${n} ${n === 1 ? "plant" : "planten"}`, uncounted: (a) => `${a}, aantal planten niet ingevuld`,
    partly: (a) => `${a} in totaal, niet overal is het aantal planten ingevuld`,
    single: { variety: "Je hebt van dit gewas nog maar één ras geoogst.", bed: "Je hebt dit gewas nog maar in één bed geoogst.", year: "Je hebt dit gewas nog maar één jaar geoogst." },
    counts: "Aantal planten", counts_hint: "Vul in hoeveel planten er stonden. Dan is een klein bed eerlijk te vergelijken met een groot bed.",
    units: { pieces: "stuks", bunches: "bossen" }, failed: "Dat is niet gelukt. Probeer het nog eens.",
  },
  en: {
    hot_peppers: "Hot peppers",
    title: "Compare harvests", crop: "Crop", by: { variety: "Variety", bed: "Bed", year: "Year" }, compare: "Compare by",
    none: { variety: "Variety not filled in", bed: "No bed" }, per_plant: (a) => `${a} per plant`,
    from: (a, n) => `${a} from ${n} ${n === 1 ? "plant" : "plants"}`, uncounted: (a) => `${a}, number of plants not filled in`,
    partly: (a) => `${a} in total, the number of plants is not filled in everywhere`,
    single: { variety: "You have harvested only one variety of this crop so far.", bed: "You have harvested this crop from only one bed so far.", year: "You have harvested this crop in only one year so far." },
    counts: "Number of plants", counts_hint: "Fill in how many plants there were. Then you can compare a small bed fairly with a large one.",
    units: { pieces: "pieces", bunches: "bunches" }, failed: "That did not work. Please try again.",
  },
  fr: {
    hot_peppers: "Piments",
    title: "Comparer les récoltes", crop: "Culture", by: { variety: "Variété", bed: "Planche", year: "Année" }, compare: "Comparer par",
    none: { variety: "Variété non indiquée", bed: "Sans planche" }, per_plant: (a) => `${a} par plante`,
    from: (a, n) => `${a} de ${n} ${n === 1 ? "plante" : "plantes"}`, uncounted: (a) => `${a}, nombre de plantes non indiqué`,
    partly: (a) => `${a} au total, le nombre de plantes n'est pas indiqué partout`,
    single: { variety: "Vous n'avez récolté qu'une seule variété de cette culture.", bed: "Vous n'avez récolté cette culture que dans une seule planche.", year: "Vous n'avez récolté cette culture qu'une seule année." },
    counts: "Nombre de plantes", counts_hint: "Indiquez combien de plantes il y avait. Une petite planche se compare alors équitablement à une grande.",
    units: { pieces: "pièces", bunches: "bottes" }, failed: "Cela n'a pas fonctionné. Veuillez réessayer.",
  },
  de: {
    hot_peppers: "Scharfe Paprika und Chili",
    title: "Ernte vergleichen", crop: "Kultur", by: { variety: "Sorte", bed: "Beet", year: "Jahr" }, compare: "Vergleichen nach",
    none: { variety: "Sorte nicht angegeben", bed: "Ohne Beet" }, per_plant: (a) => `${a} pro Pflanze`,
    from: (a, n) => `${a} von ${n} ${n === 1 ? "Pflanze" : "Pflanzen"}`, uncounted: (a) => `${a}, Anzahl Pflanzen nicht angegeben`,
    partly: (a) => `${a} insgesamt, die Anzahl Pflanzen ist nicht überall angegeben`,
    single: { variety: "Du hast bisher nur eine Sorte dieser Kultur geerntet.", bed: "Du hast diese Kultur bisher nur in einem Beet geerntet.", year: "Du hast diese Kultur bisher nur in einem Jahr geerntet." },
    counts: "Anzahl Pflanzen", counts_hint: "Trag ein, wie viele Pflanzen es waren. Dann lässt sich ein kleines Beet fair mit einem großen vergleichen.",
    units: { pieces: "Stück", bunches: "Bund" }, failed: "Das hat nicht geklappt. Bitte versuche es noch einmal.",
  },
  it: {
    hot_peppers: "Peperoncini",
    title: "Confronta i raccolti", crop: "Coltura", by: { variety: "Varietà", bed: "Aiuola", year: "Anno" }, compare: "Confronta per", none: { variety: "Varietà non indicata", bed: "Senza aiuola" }, per_plant: (a) => `${a} per pianta`,
    from: (a, n) => `${a} da ${n} ${n === 1 ? "pianta" : "piante"}`, uncounted: (a) => `${a}, numero di piante non indicato`, partly: (a) => `${a} in tutto, il numero di piante non è indicato ovunque`,
    single: { variety: "Finora hai raccolto una sola varietà di questa coltura.", bed: "Finora hai raccolto questa coltura da una sola aiuola.", year: "Finora hai raccolto questa coltura in un solo anno." },
    counts: "Numero di piante", counts_hint: "Indica quante piante c'erano. Così il confronto tra un'aiuola piccola e una grande è alla pari.", units: { pieces: "pezzi", bunches: "mazzi" }, failed: "Non ha funzionato. Riprova.",
  },
  pl: {
    hot_peppers: "Ostre papryki",
    title: "Porównaj zbiory", crop: "Roślina", by: { variety: "Odmiana", bed: "Grządka", year: "Rok" }, compare: "Porównaj według", none: { variety: "Nie podano odmiany", bed: "Bez grządki" }, per_plant: (a) => `${a} z rośliny`,
    from: (a, n) => `${a} z ${n} ${n === 1 ? "rośliny" : "roślin"}`, uncounted: (a) => `${a}, nie podano liczby roślin`, partly: (a) => `razem ${a}, liczbę roślin podano nie wszędzie`,
    single: { variety: "Na razie zebrano tylko jedną odmianę tej rośliny.", bed: "Na razie zebrano tę roślinę tylko z jednej grządki.", year: "Na razie zebrano tę roślinę tylko w jednym roku." },
    counts: "Liczba roślin", counts_hint: "Podaj, ile było roślin. Wtedy można uczciwie porównać małą grządkę z dużą.", units: { pieces: "szt.", bunches: "pęczki" }, failed: "Nie udało się. Spróbuj ponownie.",
  },
  pt: {
    hot_peppers: "Pimentos picantes",
    title: "Comparar colheitas", crop: "Cultura", by: { variety: "Variedade", bed: "Canteiro", year: "Ano" }, compare: "Comparar por", none: { variety: "Variedade não indicada", bed: "Sem canteiro" }, per_plant: (a) => `${a} por planta`,
    from: (a, n) => `${a} de ${n} ${n === 1 ? "planta" : "plantas"}`, uncounted: (a) => `${a}, número de plantas não indicado`, partly: (a) => `${a} no total, o número de plantas não está indicado em todo o lado`,
    single: { variety: "Até agora só colheu uma variedade desta cultura.", bed: "Até agora só colheu esta cultura num canteiro.", year: "Até agora só colheu esta cultura num ano." },
    counts: "Número de plantas", counts_hint: "Indique quantas plantas havia. Assim compara de forma justa um canteiro pequeno com um grande.", units: { pieces: "unidades", bunches: "molhos" }, failed: "Não resultou. Tente de novo.",
  },
  es: {
    hot_peppers: "Pimientos picantes",
    title: "Comparar cosechas", crop: "Cultivo", by: { variety: "Variedad", bed: "Bancal", year: "Año" }, compare: "Comparar por",
    none: { variety: "Variedad sin indicar", bed: "Sin bancal" }, per_plant: (a) => `${a} por planta`,
    from: (a, n) => `${a} de ${n} ${n === 1 ? "planta" : "plantas"}`, uncounted: (a) => `${a}, sin indicar el número de plantas`,
    partly: (a) => `${a} en total; el número de plantas no está indicado en todas`,
    single: { variety: "De momento solo has cosechado una variedad de este cultivo.", bed: "De momento solo has cosechado este cultivo en un bancal.", year: "De momento solo has cosechado este cultivo un año." },
    counts: "Número de plantas", counts_hint: "Indica cuántas plantas había. Así podrás comparar con justicia un bancal pequeño y uno grande.",
    units: { pieces: "piezas", bunches: "manojos" }, failed: "No ha funcionado. Inténtalo de nuevo.",
  },
  gl: {
    hot_peppers: "Pementos picantes",
    title: "Comparar colleitas", crop: "Cultivo", by: { variety: "Variedade", bed: "Bancal", year: "Ano" }, compare: "Comparar por",
    none: { variety: "Variedade sen indicar", bed: "Sen bancal" }, per_plant: (a) => `${a} por planta`,
    from: (a, n) => `${a} de ${n} ${n === 1 ? "planta" : "plantas"}`, uncounted: (a) => `${a}, sen indicar o número de plantas`,
    partly: (a) => `${a} en total; o número de plantas non está indicado en todas`,
    single: { variety: "Polo de agora só colleitaches unha variedade deste cultivo.", bed: "Polo de agora só colleitaches este cultivo nun bancal.", year: "Polo de agora só colleitaches este cultivo un ano." },
    counts: "Número de plantas", counts_hint: "Indica cantas plantas había. Así poderás comparar con xustiza un bancal pequeno e un grande.",
    units: { pieces: "pezas", bunches: "mollos" }, failed: "Non funcionou. Téntao de novo.",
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

  // context: { hass, language, locale, dark, state, icon, units, amount: (value, unit) => text, year, words: { title, total, empty } }
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (old && ["language", "units", "year"].some((key) => old[key] !== context[key])) this._draw();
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
    return this._context.amount(value, unit);
  }

  // What the chosen year gave: every kind with its varieties below it. Pieces and weight have a total each.
  _overview() {
    const t = this._t, { words, year, icon } = this._context;
    const kinds = this._data?.years.find((y) => y.year === year)?.kinds || [];
    const kilos = kinds.reduce((sum, k) => sum + (k.totals.kg || 0), 0);
    const most = Math.max(...kinds.map((k) => k.totals.kg || 0), 0.0001);
    const amounts = (totals) => ["kg", "pieces", "bunches"].filter((u) => totals[u]).map((u) => this._amount(totals[u], u)).join(" + ");
    const name = (k) => (k.group ? t[k.key] : k.name);
    const varieties = (k) => (!k.group && k.varieties.length === 1 && !k.varieties[0].name ? "" : `<ul class="sorts">${k.varieties.map((v) => `<li><span>${esc(v.name || t.none.variety)}</span><span>${esc(amounts(v.totals))}</span></li>`).join("")}</ul>`);
    return `<section id="year">
      <h3>🧺 ${esc(words.title)}</h3>
      ${kilos ? `<p class="total">${esc(words.total(this._amount(kilos, "kg")))}</p>` : ""}
      ${kinds.length ? `<ul>${kinds.map((k) => `<li class="kind"><span class="picture">${icon({ crop_id: k.crop_id, name: name(k) })}</span>
        <b>${esc(name(k))}</b><span class="value">${esc(amounts(k.totals))}</span>
        ${k.totals.kg ? `<div class="bar"><i style="width:${Math.max(3, (k.totals.kg / most) * 100)}%"></i></div>` : ""}
        ${varieties(k)}</li>`).join("")}</ul>` : `<p class="muted">${esc(words.empty)}</p>`}
    </section>`;
  }

  // Where the garden year does not begin in January, it covers two years.
  _year(year) {
    return this._data.season_start > 1 ? `${year}/${year + 1}` : String(year);
  }

  _draw() {
    const crops = this._data?.crops || [];
    if (!crops.length) {
      this.shadowRoot.innerHTML = `<style>${STYLES}</style>${this._overview()}`;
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
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>${this._overview()}<section id="compare">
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
  #compare { margin-top: 12px; }
  .total { font-weight: 800; color: var(--green-dark); }
  .kind { grid-template-columns: 32px minmax(0, 1fr) auto; align-items: center; }
  .kind .picture img { width: 30px; height: 30px; }
  .kind .bar, .sorts { grid-column: 2 / -1; }
  .sorts { gap: 2px; }
  .sorts li { font-size: 0.9rem; color: var(--muted); grid-template-columns: minmax(0, 1fr) auto; }
  .sorts span:first-child { overflow-wrap: anywhere; }
  .sorts span:last-child { white-space: nowrap; }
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
