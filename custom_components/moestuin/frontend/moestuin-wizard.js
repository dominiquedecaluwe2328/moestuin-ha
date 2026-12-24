/*
 * Moestuin setup wizard: a few questions, a suggestion, and your garden is ready.
 * Shown by the card and the sidebar app while the garden is still empty.
 */

const ICONS = "/moestuin_static/icons";
const LATER_KEY = "moestuin-wizard-later";
const FOODS = ["salad", "fruiting", "roots", "legumes", "cabbages", "leafy", "onions", "herbs", "fruit"];

// Icon per answer: mdi icons, or a crop drawing for the food groups.
const ANSWER_ICONS = {
  place: { garden: "mdi:shovel", raised: "mdi:package-variant", balcony: "mdi:balcony" },
  size: { small: "mdi:size-s", medium: "mdi:size-m", large: "mdi:size-l" },
  soil: { sand: "mdi:beach", clay: "mdi:pot-mix-outline", loam: "mdi:layers", peat: "mdi:water", unknown: "mdi:help" },
  sun: { full_sun: "mdi:white-balance-sunny", partial_shade: "mdi:weather-partly-cloudy", shade: "mdi:tree" },
  experience: { beginner: "mdi:sprout", experienced: "mdi:tree" },
};
const FOOD_ICONS = {
  salad: "lettuce", fruiting: "tomato", roots: "carrot", legumes: "green_bean", cabbages: "broccoli",
  leafy: "spinach", onions: "onion", herbs: "basil", fruit: "strawberry",
};

const TEXTS = {
  nl: {
    title: "Welkom bij Moestuin!",
    intro: "Beantwoord een paar vragen en je moestuin staat klaar.",
    later: "Liever zelf beginnen",
    back: "Terug",
    next: "Verder",
    step: (n, total) => `Vraag ${n} van ${total}`,
    questions: {
      place: "Waar ga je tuinieren?",
      size: { garden: "Hoe groot is je moestuin?", raised: "Hoeveel ruimte heb je voor bakken?", balcony: "Hoeveel potten passen er?" },
      soil: "Wat voor grond heb je?",
      sun: "Hoeveel zon krijgt de plek?",
      experience: "Heb je al vaker een moestuin gehad?",
      foods: "Wat eet je graag?",
    },
    foods_hint: "Kies er zoveel je wilt. Kies je niets, dan krijg je van alles wat.",
    answers: {
      place: { garden: ["Tuin", "in de volle grond"], raised: ["Verhoogde bakken", "met potgrond"], balcony: ["Balkon of terras", "in potten"] },
      size: {
        garden: { small: ["Klein", "2 bedden, tot 10 m²"], medium: ["Gemiddeld", "4 bedden, 10 tot 30 m²"], large: ["Groot", "6 bedden, meer dan 30 m²"] },
        raised: { small: ["2 bakken", "een klein begin"], medium: ["4 bakken", "genoeg voor afwisseling"], large: ["6 bakken", "een flinke moestuin"] },
        balcony: { small: ["4 potten", "een klein begin"], medium: ["8 potten", "een groen balkon"], large: ["12 potten", "zoveel mogelijk"] },
      },
      soil: {
        sand: ["Zand", "los, water zakt snel weg"], clay: ["Klei", "zwaar en plakkerig"], loam: ["Leem", "kruimelig en vruchtbaar"],
        peat: ["Veen", "donker en vochtig"], unknown: ["Weet ik niet", "geen probleem"],
      },
      sun: { full_sun: ["Volle zon", "6 uur of meer per dag"], partial_shade: ["Halfschaduw", "3 tot 6 uur per dag"], shade: ["Schaduw", "minder dan 3 uur per dag"] },
      experience: { beginner: ["Nee, ik begin net", "we kiezen makkelijke gewassen"], experienced: ["Ja, ik heb ervaring", "er mag ook iets lastigers bij"] },
      foods: {
        salad: "Salades", fruiting: "Tomaat, courgette en meer", roots: "Wortels en aardappelen", legumes: "Bonen en erwten",
        cabbages: "Kolen", leafy: "Bladgroenten", onions: "Uien, prei en knoflook", herbs: "Kruiden", fruit: "Fruit",
      },
    },
    show: "Laat mijn moestuin zien",
    busy: "Even kijken wat bij je past…",
    proposal: "Dit past bij jou",
    neighbours: "Goede buren staan bij elkaar.",
    proposal_hint: "Tik op een gewas als je het niet wilt. Alles is later aan te passen.",
    empty_bed: "Nog vrij",
    first: "Je eerste klussen",
    actions: { sow_indoors: "binnen zaaien", sow_outdoors: "buiten zaaien", plant_out: "uitplanten", set_out: "poten" },
    now: "nu",
    months: ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
    missing: {
      pots: (food) => `${food}: groeit niet goed in potten.`,
      shade: (food) => `${food}: heeft meer zon nodig dan deze plek krijgt.`,
      space: (food) => `${food}: heeft meer ruimte nodig.`,
      difficult: (food) => `${food}: is nog lastig als je net begint.`,
      room: (food) => `${food}: hier was geen plek meer voor.`,
    },
    soil_tip: {
      sand: "Zandgrond droogt snel uit. Werk in het voorjaar compost door de grond en geef bij droogte wat vaker water.",
      clay: "Loop niet op natte klei en spit hem niet als hij plakt. Met elk jaar een laag compost wordt hij losser.",
      loam: "Leem is fijne grond voor bijna alles. Een laagje compost per jaar is genoeg.",
      peat: "Veen houdt veel water vast en is vaak zuur. Een beetje kalk in de winter helpt.",
      unknown: "Knijp een handje vochtige grond samen. Valt het uit elkaar, dan is het zand. Blijft het een gladde bal, dan is het klei.",
      raised: "Vul je bakken met een mengsel van potgrond en compost, en vul ze elk voorjaar bij.",
      balcony: "Neem potten met gaten in de bodem en geef in de zomer elke dag water. Voor tomaten en aardappelen is een grote pot nodig.",
    },
    use: "Zet mijn moestuin klaar",
    saving: "Moestuin klaarzetten…",
    failed: "Dat lukte niet. Probeer het nog eens.",
    done: "Je moestuin staat klaar!",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "gewas" : "gewassen"} in ${beds}. Leg in de plantagenda vast wanneer je zaait of plant, dan houdt Moestuin de rest bij.`,
    beds: { garden: (n) => `${n} bedden`, raised: (n) => `${n} bakken`, balcony: (n) => `${n} potten` },
    open: "Naar mijn moestuin",
  },
  en: {
    title: "Welcome to Moestuin!",
    intro: "Answer a few questions and your vegetable garden is ready.",
    later: "I'd rather start myself",
    back: "Back",
    next: "Next",
    step: (n, total) => `Question ${n} of ${total}`,
    questions: {
      place: "Where are you going to garden?",
      size: { garden: "How big is your vegetable garden?", raised: "How much room do you have for raised beds?", balcony: "How many pots fit?" },
      soil: "What kind of soil do you have?",
      sun: "How much sun does it get?",
      experience: "Have you grown vegetables before?",
      foods: "What do you like to eat?",
    },
    foods_hint: "Choose as many as you like. Choose none and you get a bit of everything.",
    answers: {
      place: { garden: ["Garden", "in open ground"], raised: ["Raised beds", "with potting soil"], balcony: ["Balcony or patio", "in pots"] },
      size: {
        garden: { small: ["Small", "2 beds, up to 10 m²"], medium: ["Medium", "4 beds, 10 to 30 m²"], large: ["Large", "6 beds, over 30 m²"] },
        raised: { small: ["2 raised beds", "a small start"], medium: ["4 raised beds", "enough for variety"], large: ["6 raised beds", "a serious garden"] },
        balcony: { small: ["4 pots", "a small start"], medium: ["8 pots", "a green balcony"], large: ["12 pots", "as many as possible"] },
      },
      soil: {
        sand: ["Sand", "loose, drains quickly"], clay: ["Clay", "heavy and sticky"], loam: ["Loam", "crumbly and fertile"],
        peat: ["Peat", "dark and moist"], unknown: ["I don't know", "no problem"],
      },
      sun: { full_sun: ["Full sun", "6 hours a day or more"], partial_shade: ["Partial shade", "3 to 6 hours a day"], shade: ["Shade", "less than 3 hours a day"] },
      experience: { beginner: ["No, I'm just starting", "we choose easy crops"], experienced: ["Yes, I have experience", "something harder is fine too"] },
      foods: {
        salad: "Salads", fruiting: "Tomatoes, courgettes and more", roots: "Roots and potatoes", legumes: "Beans and peas",
        cabbages: "Cabbages", leafy: "Leafy greens", onions: "Onions, leeks and garlic", herbs: "Herbs", fruit: "Fruit",
      },
    },
    show: "Show my garden",
    busy: "Finding what suits you…",
    proposal: "This suits you",
    neighbours: "Good neighbours are together.",
    proposal_hint: "Tap a crop if you don't want it. You can change everything later.",
    empty_bed: "Still free",
    first: "Your first jobs",
    actions: { sow_indoors: "sow indoors", sow_outdoors: "sow outdoors", plant_out: "plant out", set_out: "set out" },
    now: "now",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    missing: {
      pots: (food) => `${food}: does not grow well in pots.`,
      shade: (food) => `${food}: needs more sun than this place gets.`,
      space: (food) => `${food}: needs more space.`,
      difficult: (food) => `${food}: still tricky when you are just starting.`,
      room: (food) => `${food}: there was no room left for this.`,
    },
    soil_tip: {
      sand: "Sandy soil dries out quickly. Work in compost in spring and water a little more often in dry weather.",
      clay: "Don't walk on wet clay and don't dig it while it is sticky. A layer of compost every year makes it looser.",
      loam: "Loam suits almost everything. A thin layer of compost a year is enough.",
      peat: "Peat holds a lot of water and is often acidic. A little lime in winter helps.",
      unknown: "Squeeze a handful of moist soil. If it falls apart it is sand. If it stays a smooth ball it is clay.",
      raised: "Fill your raised beds with a mix of potting soil and compost, and top them up every spring.",
      balcony: "Use pots with holes in the bottom and water every day in summer. Tomatoes and potatoes need a large pot.",
    },
    use: "Set up my garden",
    saving: "Setting up your garden…",
    failed: "That didn't work. Please try again.",
    done: "Your garden is ready!",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "crop" : "crops"} in ${beds}. Record in the planting diary when you sow or plant, and Moestuin keeps track of the rest.`,
    beds: { garden: (n) => `${n} beds`, raised: (n) => `${n} raised beds`, balcony: (n) => `${n} pots` },
    open: "Go to my garden",
  },
};

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const storage = {
  get: () => { try { return localStorage.getItem(LATER_KEY); } catch { return null; } },
  set: (on) => { try { on ? localStorage.setItem(LATER_KEY, "1") : localStorage.removeItem(LATER_KEY); } catch { /* private mode */ } },
};

class MoestuinWizard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._later = Boolean(storage.get());
    this._reset();
  }

  _reset() {
    this._answers = { foods: [] };
    this._step = "place";
    this._proposal = null;
    this._leaveOut = new Set();
    this._message = "";
  }

  set language(language) {
    this._language = language;
  }

  set hass(hass) {
    const language = this._lang;
    const first = !this._hass;
    this._hass = hass;
    this.toggleAttribute("dark", Boolean(hass.themes?.darkMode));
    if (first || language !== this._lang) this._render();
  }

  get _lang() {
    const lang = (this._language || this._hass?.locale?.language || this._hass?.language || "nl").slice(0, 2);
    return TEXTS[lang] ? lang : "en";
  }

  // Whether the wizard should be on screen, given the state of the garden sensor.
  visible(garden) {
    if (["saving", "done"].includes(this._step)) return true;
    const a = garden?.attributes;
    return !this._later && Array.isArray(a?.plants) && Array.isArray(a?.beds) && !a.plants.length && !a.beds.length;
  }

  // Start (again) after "later".
  open() {
    this._later = false;
    storage.set(false);
    this._reset();
    if (this._hass) this._render();
  }

  _close(finished) {
    if (!finished) {
      this._later = true;
      storage.set(true);
    }
    this._reset();
    this._render();
    this.dispatchEvent(new CustomEvent("moestuin-wizard-closed", { detail: { finished } }));
  }

  get _steps() {
    // Pots and raised beds are filled with potting soil, so the ground does not matter there.
    const garden = !this._answers.place || this._answers.place === "garden";
    return ["place", "size", ...(garden ? ["soil"] : []), "sun", "experience", "foods"];
  }

  _go(offset) {
    const steps = this._steps;
    this._step = steps[steps.indexOf(this._step) + offset];
    this._render(true);
  }

  async _call(preview) {
    const { place, size, soil, sun, experience, foods } = this._answers;
    const data = { place, size, sun, experience, foods, preview };
    if (place === "garden") data.soil = soil;
    if (!preview) data.leave_out = [...this._leaveOut];
    const result = await this._hass.callService("moestuin", "setup_garden", data, undefined, false, true);
    return result.response;
  }

  async _suggest() {
    this._step = "busy";
    this._message = "";
    this._leaveOut = new Set();
    this._render(true);
    try {
      this._proposal = await this._call(true);
      this._step = "proposal";
    } catch (err) {
      console.error("Moestuin: no suggestion", err);
      this._message = err?.message || TEXTS[this._lang].failed;
      this._step = "foods";
    }
    this._render(true);
  }

  async _use() {
    this._step = "saving";
    this._message = "";
    this._render();
    try {
      this._proposal = await this._call(false);
      this._step = "done";
    } catch (err) {
      console.error("Moestuin: could not set up the garden", err);
      this._message = err?.message || TEXTS[this._lang].failed;
      this._step = "proposal";
    }
    this._render(true);
  }

  // ---------- rendering ----------

  _render(focus = false) {
    const t = TEXTS[this._lang];
    const body = this._step === "busy" ? `<p class="busy" role="status">🌱 ${esc(t.busy)}</p>`
      : this._step === "done" ? this._doneHtml(t)
      : ["proposal", "saving"].includes(this._step) ? this._proposalHtml(t)
      : this._questionHtml(t);
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="wizard">${body}</div>`;
    this._wire();
    if (focus) this.shadowRoot.querySelector("h2")?.focus({ preventScroll: true });
  }

  _questionHtml(t) {
    const step = this._step;
    const { place } = this._answers;
    const steps = this._steps;
    const index = steps.indexOf(step);
    const question = step === "size" ? t.questions.size[place] : t.questions[step];
    const labels = step === "size" ? t.answers.size[place] : t.answers[step];
    const options = step === "foods"
      ? `<div class="options foods">${FOODS.map((food) => {
          const on = this._answers.foods.includes(food);
          return `<button class="option food ${on ? "on" : ""}" data-food="${food}" aria-pressed="${on}">
            <img src="${ICONS}/${FOOD_ICONS[food]}.svg" alt=""><b>${esc(labels[food])}</b></button>`;
        }).join("")}</div>`
      : `<div class="options">${Object.entries(labels).map(([key, [name, hint]]) => {
          const on = this._answers[step] === key;
          return `<button class="option ${on ? "on" : ""}" data-answer="${key}" aria-pressed="${on}">
            <span class="round"><ha-icon icon="${ANSWER_ICONS[step][key]}"></ha-icon></span>
            <span><b>${esc(name)}</b><small>${esc(hint)}</small></span></button>`;
        }).join("")}</div>`;
    return `
      ${index === 0 ? `<div class="welcome"><img src="${ICONS}/sprout.svg" alt=""><div><h1>${esc(t.title)}</h1><p>${esc(t.intro)}</p></div></div>` : ""}
      <div class="bar" aria-hidden="true">${steps.map((_, i) => `<i class="${i <= index ? "on" : ""}"></i>`).join("")}</div>
      <div class="count">${esc(t.step(index + 1, steps.length))}</div>
      <h2 tabindex="-1">${esc(question)}</h2>
      ${step === "foods" ? `<p class="hint">${esc(t.foods_hint)}</p>` : ""}
      ${options}
      ${this._message ? `<p class="error" role="alert">${esc(this._message)}</p>` : ""}
      <div class="buttons">
        ${index ? `<button class="ghost" id="back">${esc(t.back)}</button>` : `<button class="ghost" id="later">${esc(t.later)}</button>`}
        ${step === "foods" ? `<button class="primary" id="suggest">${esc(t.show)}</button>`
          : this._answers[step] ? `<button class="primary" id="next">${esc(t.next)}</button>` : ""}
      </div>`;
  }

  _when(t, crop) {
    const now = crop.start_month === new Date().getMonth() + 1;
    return `${t.actions[crop.start_action]}, ${now ? t.now : t.months[crop.start_month - 1]}`;
  }

  _proposalHtml(t) {
    const saving = this._step === "saving";
    const { place, soil } = this._answers;
    const crops = this._proposal.beds.flatMap((bed) => bed.crops);
    const left = crops.filter((c) => !this._leaveOut.has(c.id)).length;
    const beds = this._proposal.beds.map((bed) => `
      <section class="bed"><h3>${esc(bed.name)}</h3>
        ${bed.crops.length ? bed.crops.map((c) => {
          const off = this._leaveOut.has(c.id);
          return `<button class="crop ${off ? "off" : ""}" data-crop="${esc(c.id)}" aria-pressed="${!off}" ${saving ? "disabled" : ""}>
            <img src="${ICONS}/${esc(c.id)}.svg" alt=""><span><b>${esc(c.name)}</b><small>${esc(this._when(t, c))}</small></span>
            <ha-icon icon="${off ? "mdi:plus" : "mdi:check"}"></ha-icon></button>`;
        }).join("") : `<p class="hint">${esc(t.empty_bed)}</p>`}
      </section>`).join("");
    const missing = this._proposal.missing.map((m) => `<li>${esc(t.missing[m.reason](t.answers.foods[m.food]))}</li>`).join("");
    return `
      <h2 tabindex="-1">${esc(t.proposal)}</h2>
      <p class="hint">${place === "balcony" ? "" : `${esc(t.neighbours)} `}${esc(t.proposal_hint)}</p>
      <div class="beds ${place}">${beds}</div>
      ${missing ? `<ul class="missing">${missing}</ul>` : ""}
      <div class="tip"><span aria-hidden="true">💡</span><span>${esc(t.soil_tip[place === "garden" ? soil : place])}</span></div>
      ${this._message ? `<p class="error" role="alert">${esc(this._message)}</p>` : ""}
      <div class="buttons">
        <button class="ghost" id="back" ${saving ? "disabled" : ""}>${esc(t.back)}</button>
        <button class="primary" id="use" ${saving || !left ? "disabled" : ""}>${esc(saving ? t.saving : t.use)}</button>
      </div>`;
  }

  _doneHtml(t) {
    const month = new Date().getMonth() + 1;
    const crops = this._proposal.beds.flatMap((bed) => bed.crops);
    const jobs = [...crops].sort((a, b) => ((a.start_month - month + 12) % 12) - ((b.start_month - month + 12) % 12)).slice(0, 4);
    return `
      <div class="welcome"><img src="${ICONS}/sprout.svg" alt=""><div><h2 tabindex="-1">${esc(t.done)}</h2>
        <p>${esc(t.done_text(crops.length, t.beds[this._answers.place](this._proposal.beds.length)))}</p></div></div>
      <h3>${esc(t.first)}</h3>
      <div class="jobs">${jobs.map((c) => `<div class="job"><img src="${ICONS}/${esc(c.id)}.svg" alt=""><span><b>${esc(c.name)}</b><small>${esc(this._when(t, c))}</small></span></div>`).join("")}</div>
      <div class="buttons"><span></span><button class="primary" id="finish">${esc(t.open)}</button></div>`;
  }

  _wire() {
    const root = this.shadowRoot;
    const on = (selector, handler) => root.querySelectorAll(selector).forEach((el) => el.addEventListener("click", () => handler(el)));
    on("[data-answer]", (el) => {
      this._answers[this._step] = el.dataset.answer;
      this._go(1);
    });
    on("[data-food]", (el) => {
      const { food } = el.dataset;
      const foods = this._answers.foods;
      const chosen = !foods.includes(food);
      this._answers.foods = chosen ? [...foods, food] : foods.filter((f) => f !== food);
      el.classList.toggle("on", chosen);
      el.setAttribute("aria-pressed", String(chosen));
    });
    on("[data-crop]", (el) => {
      const id = el.dataset.crop;
      this._leaveOut.has(id) ? this._leaveOut.delete(id) : this._leaveOut.add(id);
      this._render();
      root.querySelector(`[data-crop="${id}"]`)?.focus({ preventScroll: true });
    });
    on("#back", () => {
      if (this._step === "proposal") {
        this._step = "foods";
        this._message = "";
        this._render(true);
      } else this._go(-1);
    });
    on("#next", () => this._go(1));
    on("#later", () => this._close(false));
    on("#suggest", () => this._suggest());
    on("#use", () => this._use());
    on("#finish", () => this._close(true));
  }
}

const STYLES = `
  :host {
    --w-surface: #ffffff; --w-text: #263022; --w-muted: #6f7a66; --w-green: #3f8f4a; --w-soft: #e3f2d9; --w-line: #dfe5d3;
    --w-soil: #f3e7d6; --w-soil-line: #c9a77e;
    display: block; color: var(--w-text);
  }
  :host([dark]) {
    --w-surface: #2a2e23; --w-text: #eef0e4; --w-muted: #aab39b; --w-green: #7cc36d; --w-soft: #34432b; --w-line: #454c3a;
    --w-soil: #3a3226; --w-soil-line: #7a6345;
  }
  * { box-sizing: border-box; }
  .wizard { max-width: 860px; margin: 0 auto; container-type: inline-size; }
  h1, h2, h3, p { margin: 0; }
  h1 { font-size: 1.5rem; }
  h2 { font-size: 1.35rem; margin-bottom: 4px; outline: none; }
  h3 { font-size: 1rem; }
  small { display: block; color: var(--w-muted); font-size: 0.85rem; }
  button { font: inherit; color: inherit; cursor: pointer; }
  button:focus-visible { outline: 3px solid var(--w-green); outline-offset: 2px; }
  button:disabled { cursor: default; opacity: 0.6; }
  .welcome { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
  .welcome img { width: 64px; height: 64px; flex: none; }
  .welcome p, .hint { color: var(--w-muted); }
  .bar { display: flex; gap: 6px; margin-bottom: 8px; }
  .bar i { flex: 1; height: 6px; border-radius: 3px; background: var(--w-line); }
  .bar i.on { background: var(--w-green); }
  .count { color: var(--w-muted); font-size: 0.85rem; margin-bottom: 10px; }
  .options { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 10px; margin-top: 14px; }
  .options.foods { grid-template-columns: repeat(3, 1fr); }
  .option {
    display: flex; align-items: center; gap: 12px; text-align: left; padding: 14px; border-radius: 16px;
    background: var(--w-surface); border: 2px solid var(--w-line);
  }
  .option:hover { border-color: var(--w-green); }
  .option.on { border-color: var(--w-green); background: var(--w-soft); }
  .option.food { flex-direction: column; text-align: center; gap: 6px; padding: 12px 8px; }
  .option.food b { font-size: 0.92rem; }
  .option.food img { width: 48px; height: 48px; }
  .round { width: 44px; height: 44px; border-radius: 50%; background: var(--w-soft); color: var(--w-green); display: flex; align-items: center; justify-content: center; flex: none; }
  .option.on .round { background: var(--w-surface); }
  .buttons { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 20px; flex-wrap: wrap; }
  .primary, .ghost { border: none; border-radius: 999px; padding: 12px 22px; font-weight: 700; }
  .primary { background: #3f8f4a; color: #fff; margin-left: auto; }
  .ghost { background: transparent; color: var(--w-muted); padding-left: 6px; }
  .busy { text-align: center; padding: 60px 10px; font-weight: 700; }
  .error { color: #c0503a; font-weight: 700; margin-top: 12px; }
  .beds { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-top: 14px; }
  .bed { background: var(--w-soil); border: 2px solid var(--w-soil-line); border-radius: 14px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
  .crop { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; border: none; border-radius: 12px; padding: 8px 10px; background: var(--w-surface); }
  .crop span, .job span { flex: 1; min-width: 0; }
  .crop img, .job img { width: 36px; height: 36px; flex: none; }
  .crop ha-icon { color: var(--w-green); --mdc-icon-size: 20px; flex: none; }
  .crop.off { background: transparent; box-shadow: inset 0 0 0 1px var(--w-soil-line); }
  .crop.off b { text-decoration: line-through; }
  .crop.off img { filter: grayscale(1); opacity: 0.5; }
  .missing { margin: 14px 0 0; padding-left: 20px; color: var(--w-muted); }
  .tip { display: flex; gap: 10px; margin-top: 14px; padding: 12px 14px; border-radius: 14px; background: #fff3c9; color: #4a3d10; }
  .jobs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 10px; margin-top: 10px; }
  .job { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px; background: var(--w-surface); }
  @container (min-width: 700px) {
    .beds { grid-template-columns: repeat(3, 1fr); }
    .beds.balcony { grid-template-columns: repeat(4, 1fr); }
  }
  @container (max-width: 430px) {
    .options.foods { grid-template-columns: repeat(2, 1fr); }
    .beds:not(.balcony) { grid-template-columns: 1fr; }
    .beds.balcony .crop { flex-direction: column; text-align: center; }
  }
`;

if (!customElements.get("moestuin-wizard")) {
  customElements.define("moestuin-wizard", MoestuinWizard);
}
