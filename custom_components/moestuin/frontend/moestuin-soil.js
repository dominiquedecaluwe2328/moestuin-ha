/*
 * Harvestino soil: which kind of soil is in the garden, what it asks for, and which plants do well on it.
 *
 * <moestuin-soil>      choose the soil of the garden, with advice for that soil (garden plan tab)
 * <moestuin-soil-fit>  sand, loam, clay and peat for one plant: grows well, needs help or not suitable
 *
 * The texts per soil come from data/soils.json, over the websocket. The sums are in soils.py.
 */

const ORDER = ["sand", "loam", "clay", "peat"];
// Mixed by the user: a choice for the garden, but nothing to recognise and no verdict per plant.
const CHOICES = [...ORDER, "mixed", "unknown"];

const TEXTS = {
  nl: {
    title: "Grondsoort van je tuin", intro: "Harvestino past het water geven en bemesten aan je grond aan.",
    names: { sand: "Zand", loam: "Leem", clay: "Klei", peat: "Veen", mixed: "Zelf gemengd", potting: "Potgrond", unknown: "Weet ik niet" },
    fit: { good: "groeit goed", ok: "kan met hulp", poor: "niet geschikt" }, grows: "Groeit op",
    look: "Zo herken je je grond", look_hint: "Neem een handje vochtige grond en knijp het samen.",
    water: "Water", feeding: "Voeding", acidity: "Zuurgraad (pH)", improve: "Verbeteren",
    help: "Planten die hier hulp nodig hebben", all_good: "Alle planten in je tuin groeien goed op hun grond.",
    bed_note: "Is de grond in een bed anders, zoals in een verhoogde bak? Tik op dat bed in de tuinplanner en kies daar de grond.",
    failed: "Dat lukte niet. Probeer het nog eens.",
  },
  en: {
    title: "Soil in your garden", intro: "Harvestino adjusts watering and feeding to your soil.",
    names: { sand: "Sand", loam: "Loam", clay: "Clay", peat: "Peat", mixed: "Own mix", potting: "Potting soil", unknown: "Not sure" },
    fit: { good: "grows well", ok: "needs some help", poor: "not suitable" }, grows: "Grows on",
    look: "How to recognise your soil", look_hint: "Take a handful of moist soil and squeeze it.",
    water: "Water", feeding: "Feeding", acidity: "Acidity (pH)", improve: "Improving it",
    help: "Plants that need help here", all_good: "All plants in your garden do well in their soil.",
    bed_note: "Is the soil in one bed different, such as in a raised bed? Tap that bed in the plan and choose its soil there.",
    failed: "That did not work. Please try again.",
  },
  fr: {
    title: "Le sol de votre potager", intro: "Harvestino adapte l'arrosage et la fertilisation à votre sol.",
    names: { sand: "Sable", loam: "Limon", clay: "Argile", peat: "Tourbe", mixed: "Mélange maison", potting: "Terreau", unknown: "Je ne sais pas" },
    fit: { good: "pousse bien", ok: "possible avec de l'aide", poor: "ne convient pas" }, grows: "Pousse sur",
    look: "Reconnaître votre sol", look_hint: "Prenez une poignée de terre humide et pressez-la.",
    water: "Eau", feeding: "Fertilisation", acidity: "Acidité (pH)", improve: "Amélioration",
    help: "Plantes qui ont besoin d'aide ici", all_good: "Toutes les plantes de votre potager poussent bien dans leur sol.",
    bed_note: "Le sol d'une planche est différent, par exemple dans un bac surélevé ? Touchez cette planche sur le plan et choisissez son sol.",
    failed: "Cela n'a pas marché. Veuillez réessayer.",
  },
  de: {
    title: "Der Boden in deinem Garten", intro: "Harvestino passt das Gießen und Düngen an deinen Boden an.",
    names: { sand: "Sand", loam: "Lehm", clay: "Ton", peat: "Moorboden", mixed: "Eigene Mischung", potting: "Pflanzerde", unknown: "Weiß ich nicht" },
    fit: { good: "wächst gut", ok: "geht mit Hilfe", poor: "nicht geeignet" }, grows: "Wächst auf",
    look: "So erkennst du deinen Boden", look_hint: "Nimm eine Handvoll feuchte Erde und drücke sie zusammen.",
    water: "Wasser", feeding: "Düngen", acidity: "Säuregrad (pH)", improve: "Verbessern",
    help: "Pflanzen, die hier Hilfe brauchen", all_good: "Alle Pflanzen in deinem Garten kommen mit ihrem Boden gut zurecht.",
    bed_note: "Ist der Boden in einem Beet anders, zum Beispiel in einem Hochbeet? Tippe dieses Beet im Plan an und wähle dort den Boden.",
    failed: "Das hat nicht geklappt. Bitte versuche es noch einmal.",
  },
  it: {
    title: "Il terreno del tuo orto", intro: "Harvestino adatta annaffiatura e concimazione al tuo terreno.", names: { sand: "Sabbia", loam: "Medio impasto", clay: "Argilla", peat: "Torba", mixed: "Miscela propria", potting: "Terriccio", unknown: "Non lo so" }, fit: { good: "cresce bene", ok: "ha bisogno di aiuto", poor: "non adatto" },
    grows: "Cresce su", look: "Come riconoscere il terreno", look_hint: "Prendi un pugno di terra umida e stringilo.", water: "Acqua", feeding: "Concime", acidity: "Acidità (pH)", improve: "Come migliorarlo", help: "Piante che qui hanno bisogno di aiuto", all_good: "Tutte le piante del tuo orto stanno bene nel loro terreno.",
    bed_note: "In un'aiuola il terreno è diverso, per esempio in una rialzata? Tocca quell'aiuola nella pianta e scegli lì il suo terreno.", failed: "Non ha funzionato. Riprova.",
  },
  pl: {
    title: "Gleba w Twoim ogrodzie", intro: "Harvestino dopasowuje podlewanie i nawożenie do gleby.", names: { sand: "Piasek", loam: "Glina uprawna", clay: "Ił", peat: "Torf", mixed: "Własna mieszanka", potting: "Podłoże do donic", unknown: "Nie wiem" }, fit: { good: "rośnie dobrze", ok: "wymaga pomocy", poor: "nieodpowiednia" },
    grows: "Rośnie na", look: "Jak rozpoznać glebę", look_hint: "Weź garść wilgotnej ziemi i ściśnij ją.", water: "Woda", feeding: "Nawożenie", acidity: "Kwasowość (pH)", improve: "Jak ją poprawić", help: "Rośliny, które potrzebują tu pomocy", all_good: "Wszystkie rośliny w ogrodzie dobrze czują się w swojej ziemi.",
    bed_note: "Czy na którejś grządce ziemia jest inna, na przykład na podwyższonej? Dotknij jej na planie i tam wybierz glebę.", failed: "Nie udało się. Spróbuj ponownie.",
  },
  pt: {
    title: "O solo da sua horta", intro: "O Harvestino adapta a rega e a adubação ao seu solo.", names: { sand: "Areia", loam: "Terra franca", clay: "Argila", peat: "Turfa", mixed: "Mistura própria", potting: "Substrato", unknown: "Não sei" }, fit: { good: "cresce bem", ok: "precisa de ajuda", poor: "não serve" },
    grows: "Cresce em", look: "Como reconhecer o seu solo", look_hint: "Pegue num punhado de terra húmida e aperte-o.", water: "Água", feeding: "Adubo", acidity: "Acidez (pH)", improve: "Como melhorá-lo", help: "Plantas que aqui precisam de ajuda", all_good: "Todas as plantas da sua horta estão bem no seu solo.",
    bed_note: "O solo de algum canteiro é diferente, por exemplo num elevado? Toque nesse canteiro na planta e escolha lá o solo.", failed: "Não resultou. Tente de novo.",
  },
  es: {
    title: "El suelo de tu huerto", intro: "Harvestino adapta el riego y el abonado a tu suelo.",
    names: { sand: "Arenoso", loam: "Franco", clay: "Arcilloso", peat: "Turboso", mixed: "Mezcla propia", potting: "Sustrato", unknown: "No lo sé" },
    fit: { good: "crece bien", ok: "necesita algo de ayuda", poor: "no es adecuado" }, grows: "Crece en suelo",
    look: "Cómo reconocer tu suelo", look_hint: "Coge un puñado de tierra húmeda y apriétalo.",
    water: "Riego", feeding: "Abonado", acidity: "Acidez (pH)", improve: "Cómo mejorarlo",
    help: "Plantas que aquí necesitan ayuda", all_good: "Todas las plantas de tu huerto van bien en su suelo.",
    bed_note: "¿El suelo de algún bancal es distinto, por ejemplo en un bancal elevado? Toca ese bancal en el plano y elige allí su suelo.",
    failed: "No ha funcionado. Inténtalo de nuevo.",
  },
  gl: {
    title: "O solo da túa horta", intro: "Harvestino adapta a rega e o aboamento ao teu solo.",
    names: { sand: "Areoso", loam: "Franco", clay: "Arxiloso", peat: "Turboso", mixed: "Mestura propia", potting: "Substrato", unknown: "Non o sei" },
    fit: { good: "medra ben", ok: "precisa algo de axuda", poor: "non é axeitado" }, grows: "Medra en solo",
    look: "Como recoñecer o teu solo", look_hint: "Colle un puñado de terra húmida e apértao.",
    water: "Rega", feeding: "Aboamento", acidity: "Acidez (pH)", improve: "Como melloralo",
    help: "Plantas que aquí precisan axuda", all_good: "Todas as plantas da túa horta van ben no seu solo.",
    bed_note: "O solo dalgún bancal é distinto, por exemplo nun bancal elevado? Toca ese bancal no plano e escolle alí o seu solo.",
    failed: "Non funcionou. Téntao de novo.",
  },
};

const MARKS = { good: "✓", ok: "~", poor: "✕" };

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const COLORS = `
  :host { display: block; --surface: #fff; --inner: #f7f4ea; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.3);
    --good: #dcf1d6; --good-text: #2f6f38; --ok: #fdf0c8; --ok-text: #5c4400; --poor: #f9d9d2; --poor-text: #94301a; }
  :host([dark]) { --surface: #2a2e23; --inner: #22261c; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; }
  * { box-sizing: border-box; }
  h3, h4, p, ul { margin: 0; }
  .muted { color: var(--muted); font-size: 0.88rem; }
`;

// ---------- one plant ----------

class MoestuinSoilFit extends HTMLElement {
  // soils: {sand: {fit, help}, ...}, or {sand: "good", ...}; own: the soil the plant stands in;
  // help: "all" also explains the soils it does not stand in; acidity: {low, high, level, note}.
  static get observedAttributes() {
    return ["soils", "own", "language", "help", "acidity"];
  }

  connectedCallback() {
    this._render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this._render();
  }

  _render() {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    const t = TEXTS[this.getAttribute("language")] || TEXTS.en;
    const soils = JSON.parse(this.getAttribute("soils") || "{}");
    const own = this.getAttribute("own");
    const ph = JSON.parse(this.getAttribute("acidity") || "null");
    const number = (value) => value.toFixed(1).replace(".", this.getAttribute("language") === "en" ? "." : ",");
    const known = ORDER.filter((soil) => soils[soil]);
    const fit = (soil) => soils[soil].fit || soils[soil];
    const chips = known.map((soil) => `<li class="${fit(soil)} ${soil === own ? "own" : ""}" title="${esc(`${t.names[soil]}: ${t.fit[fit(soil)]}`)}">
      <span aria-hidden="true">${MARKS[fit(soil)]}</span> ${esc(t.names[soil])}<span class="hidden">: ${esc(t.fit[fit(soil)])}</span></li>`).join("");
    const explain = known.filter((soil) => soils[soil].help && (this.getAttribute("help") === "all" || soil === own));
    // The soil of the garden goes first.
    explain.sort((a, b) => Number(b === own) - Number(a === own));
    this.shadowRoot.innerHTML = `<style>${COLORS}${FIT_STYLES}</style>
      ${chips ? `<div class="row"><span class="muted">${esc(t.grows)}</span><ul class="chips">${chips}</ul></div>` : ""}
      ${explain.map((soil) => `<p class="help"><b>${esc(t.names[soil])}, ${esc(t.fit[fit(soil)])}:</b> ${esc(soils[soil].help)}</p>`).join("")}
      ${ph ? `<p class="help"><b>${esc(t.acidity)} ${number(ph.low)} – ${number(ph.high)}, ${esc(ph.level)}.</b> ${esc(ph.note)}</p>` : ""}`;
  }
}

const FIT_STYLES = `
  .muted { color: inherit; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 4px; list-style: none; padding: 0; }
  .chips li { border-radius: 999px; padding: 2px 9px; font-size: 0.78rem; font-weight: 700; background: var(--good); color: var(--good-text); }
  .chips .ok { background: var(--ok); color: var(--ok-text); }
  .chips .poor { background: var(--poor); color: var(--poor-text); }
  .chips .own { box-shadow: 0 0 0 2px var(--green); }
  .help { font-size: 0.88rem; line-height: 1.4; margin-top: 6px; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
`;

// ---------- the garden ----------

class MoestuinSoil extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    // Set before the element was defined.
    if (Object.hasOwn(this, "context")) {
      const { context } = this;
      delete this.context;
      this.context = context;
    }
  }

  // {hass, language, dark, soil, plants, icon}; set on every redraw of the card.
  set context(context) {
    const before = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (before?.language !== context.language) this._load();
    else if (before.soil !== context.soil || before.plants !== context.plants || before.dark !== context.dark) this._render();
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  async _load() {
    const { language, hass } = this._context;
    this._render();
    try {
      const { soils, measure } = await hass.connection.sendMessagePromise({ type: "moestuin/soils", language });
      if (language !== this._context.language) return;
      this._soils = soils;
      this._measure = measure;
    } catch (err) {
      // Choosing still works without the advice.
      console.error("Harvestino: could not load the kinds of soil", err);
    }
    this._render();
  }

  _advice(soil) {
    const t = this._t;
    return ["water", "feeding", "improve", "acidity"].map((key) => `<div><h4>${esc(t[key])}</h4><p>${esc(soil[key])}</p></div>`).join("");
  }

  // Plants that do not do well in the soil they stand in, the worst first.
  _struggling() {
    const t = this._t;
    const { plants, icon } = this._context;
    const known = plants.filter((p) => !p.harvested && p.ground && p.soils?.[p.ground]);
    if (!known.length) return "";
    const found = known.filter((p) => p.soils[p.ground] !== "good").sort((a, b) => Number(b.soils[b.ground] === "poor") - Number(a.soils[a.ground] === "poor"));
    if (!found.length) return `<p class="fine">✓ ${esc(t.all_good)}</p>`;
    return `<h4>${esc(t.help)}</h4><ul class="plants">${found.map((p) => {
      const fit = p.soils[p.ground];
      return `<li>${icon(p)}<div><b>${esc(p.name)}</b> <span class="tag ${fit}">${esc(t.names[p.ground])}: ${esc(t.fit[fit])}</span><p>${esc(p.ground_help)}</p></div></li>`;
    }).join("")}</ul>`;
  }

  _render() {
    const t = this._t;
    const chosen = this._context.soil || "unknown";
    const soil = this._soils?.find((s) => s.id === chosen);
    const look = !soil && this._soils
      ? `<h4>${esc(t.look)}</h4><p class="muted">${esc(t.look_hint)}</p><dl>${this._soils.filter((s) => ORDER.includes(s.id)).map((s) => `<div><dt>${esc(s.name)}</dt><dd>${esc(s.look)}</dd></div>`).join("")}</dl>` : "";
    const focused = this.shadowRoot.activeElement?.dataset?.soil;
    this.shadowRoot.innerHTML = `<style>${COLORS}${STYLES}</style><section>
      <h3>${esc(t.title)}</h3><p class="muted">${esc(t.intro)}</p>
      <div class="choices" role="group" aria-label="${esc(t.title)}">${CHOICES.map((id) =>
        `<button data-soil="${id}" aria-pressed="${id === chosen}">${esc(t.names[id])}</button>`).join("")}</div>
      <div role="alert">${this._error ? `<p class="caution">${esc(t.failed)}</p>` : ""}</div>
      ${soil ? `<p class="look">${esc(soil.look)}</p><div class="advice">${this._advice(soil)}</div>` : look}
      ${this._measure ? `<p class="muted measure">${esc(this._measure)}</p>` : ""}
      ${this._struggling()}
      <p class="muted note">${esc(t.bed_note)}</p></section>`;
    this.shadowRoot.querySelectorAll("[data-soil]").forEach((el) => el.addEventListener("click", () => this._choose(el.dataset.soil)));
    if (focused) this.shadowRoot.querySelector(`[data-soil="${focused}"]`)?.focus({ preventScroll: true });
  }

  async _choose(soil) {
    this._error = false;
    try {
      await this._context.hass.callService("moestuin", "set_soil", { soil });
    } catch (err) {
      console.error("Harvestino: could not save the soil", err);
      this._error = true;
      this._render();
    }
  }
}

const STYLES = `
  section { color: var(--text); background: var(--surface); border-radius: 18px; padding: 14px 16px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); line-height: 1.45; }
  h3 { font-size: 1.08rem; margin-bottom: 4px; }
  h4 { font-size: 0.9rem; margin: 12px 0 2px; color: var(--green-dark); }
  button { font: inherit; font-weight: 700; color: var(--green-dark); background: var(--soft); border: none; border-radius: 999px; padding: 9px 16px; min-height: 42px; cursor: pointer; }
  button[aria-pressed="true"] { background: #2f6f38; color: #fff; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  .choices { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .look { margin-top: 12px; }
  .advice, dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 0 20px; }
  .advice p, dd, .plants p { font-size: 0.92rem; }
  dl { margin: 8px 0 0; gap: 10px 20px; }
  dt { font-weight: 700; }
  dd { margin: 0; }
  .plants { list-style: none; padding: 0; display: grid; gap: 10px; margin-top: 6px; }
  .plants li { display: flex; gap: 10px; }
  .plants img { width: 38px; height: 38px; flex: none; }
  .tag { display: inline-block; border-radius: 999px; padding: 1px 9px; font-size: 0.78rem; font-weight: 700; background: var(--ok); color: var(--ok-text); }
  .tag.poor { background: var(--poor); color: var(--poor-text); }
  .fine { margin-top: 12px; font-weight: 700; color: var(--green-dark); }
  .note, .measure { margin-top: 14px; }
  .caution { background: var(--ok); color: var(--ok-text); border-radius: 14px; padding: 10px 14px; margin-top: 10px; }
`;

if (!customElements.get("moestuin-soil-fit")) customElements.define("moestuin-soil-fit", MoestuinSoilFit);
if (!customElements.get("moestuin-soil")) customElements.define("moestuin-soil", MoestuinSoil);
