/*
 * Moestuin dashboard card for Home Assistant.
 * Plain web component, no build step. Loaded automatically by the Moestuin integration.
 */

const CARD_VERSION = "0.7.0";

const ACTIONS = ["sow_indoors", "sow_outdoors", "plant_out", "harvest"];

const I18N = {
  nl: {
    title: "Moestuin",
    tabs: { today: "Vandaag", month: "Deze maand", garden: "Mijn moestuin", calendar: "Kalender" },
    greet: { morning: "Goedemorgen, tuinier!", afternoon: "Goedemiddag, tuinier!", evening: "Goedenavond, tuinier!", night: "Welterusten, tuinier!" },
    cheer_sow: (n) => `Deze maand kun je ${n} gewassen zaaien. Tijd om aan de slag te gaan!`,
    cheer_harvest: (n) => `${n} gewassen zijn nu klaar om te oogsten. Smakelijk!`,
    cheer_rest: "Rustige maand in de tuin: tijd om plannen te maken voor het nieuwe seizoen.",
    cheer_garden: (n) => `Er groeien ${n} planten in je moestuin.`,
    sow_indoors: "Binnen zaaien",
    sow_outdoors: "Buiten zaaien",
    plant_out: "Uitplanten",
    harvest: "Oogsten",
    frost: "Kans op nachtvorst",
    frost_plants: "Dek af",
    water: "Droog en warm: geef water",
    no_warnings: "Alles in orde in de tuin",
    tip: "Tip van de dag",
    add_placeholder: "Wat ga je planten? Bijv. Tomaat",
    add: "Toevoegen",
    adding: "Bezig…",
    harvested: "Geoogst",
    mark_harvested: "Geoogst",
    remove: "Verwijderen",
    planted: "Geplant",
    days_left: (n) => (n <= 0 ? "Klaar om te oogsten!" : `Nog ±${n} dagen tot de oogst`),
    empty_garden: "Je moestuin is nog leeg. Voeg hierboven je eerste plant toe en zie hem groeien!",
    ai_note: "Aangevuld door AI",
    yours: "in je tuin",
    nothing: "Niets deze maand",
    not_setup: "Moestuin is niet gevonden. Installeer en stel de Moestuin-integratie in.",
    no_weather: "Geen weergegevens. Kies een weerbron in de instellingen van Moestuin.",
    all_crops: "Alle gewassen. Voeg planten toe aan je moestuin om alleen die te zien.",
    now: "nu",
    months: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
    months_long: ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
    days: ["zo", "ma", "di", "wo", "do", "vr", "za"],
    today: "Vandaag",
    buy: "Zaden kopen",
  },
  en: {
    title: "Vegetable garden",
    tabs: { today: "Today", month: "This month", garden: "My garden", calendar: "Calendar" },
    greet: { morning: "Good morning, gardener!", afternoon: "Good afternoon, gardener!", evening: "Good evening, gardener!", night: "Good night, gardener!" },
    cheer_sow: (n) => `You can sow ${n} crops this month. Time to get going!`,
    cheer_harvest: (n) => `${n} crops are ready to harvest now. Enjoy!`,
    cheer_rest: "A quiet month in the garden: time to plan the new season.",
    cheer_garden: (n) => `${n} plants are growing in your garden.`,
    sow_indoors: "Sow indoors",
    sow_outdoors: "Sow outdoors",
    plant_out: "Plant out",
    harvest: "Harvest",
    frost: "Night frost possible",
    frost_plants: "Cover",
    water: "Dry and warm: water your garden",
    no_warnings: "All is well in the garden",
    tip: "Tip of the day",
    add_placeholder: "What are you planting? E.g. Tomato",
    add: "Add",
    adding: "Adding…",
    harvested: "Harvested",
    mark_harvested: "Harvested",
    remove: "Remove",
    planted: "Planted",
    days_left: (n) => (n <= 0 ? "Ready to harvest!" : `About ${n} days to harvest`),
    empty_garden: "Your garden is still empty. Add your first plant above and watch it grow!",
    ai_note: "Filled in by AI",
    yours: "in your garden",
    nothing: "Nothing this month",
    not_setup: "Moestuin was not found. Install and set up the Moestuin integration.",
    no_weather: "No weather data. Choose a weather source in the Moestuin settings.",
    all_crops: "All crops. Add plants to your garden to see only those.",
    now: "now",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    months_long: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    today: "Today",
    buy: "Buy seeds",
  },
};

const TAB_ICONS = {
  today: "mdi:white-balance-sunny",
  month: "mdi:calendar-star",
  garden: "mdi:sprout",
  calendar: "mdi:calendar-month",
};

// Each garden action has its own cheerful colour, used everywhere (tiles, calendar, legend).
const ACTION_STYLE = {
  sow_indoors: { icon: "mdi:home-variant", color: "#e07a3f", soft: "#fde6d6" },
  sow_outdoors: { icon: "mdi:seed", color: "#e8a317", soft: "#fdf0c8" },
  plant_out: { icon: "mdi:shovel", color: "#3f9a4a", soft: "#dcf1d6" },
  harvest: { icon: "mdi:basket", color: "#b8456f", soft: "#f8dde7" },
};

// Every crop has its own drawn icon in frontend/icons (made by tools/make_icons.py).
// Plants without a drawing of their own (for example added by AI) get the sprout icon.
const ICON_BASE = "/moestuin_static/icons";
const CROP_ICONS = new Set([
  "tomato", "cucumber", "courgette", "pumpkin", "bell_pepper", "chili_pepper", "eggplant", "lettuce",
  "endive", "spinach", "rocket", "lambs_lettuce", "swiss_chard", "kale", "brussels_sprouts", "broccoli",
  "cauliflower", "cabbage", "kohlrabi", "radish", "carrot", "beetroot", "parsnip", "celeriac", "leek",
  "onion", "shallot", "garlic", "potato", "pea", "snow_pea", "broad_bean", "green_bean", "runner_bean",
  "sweet_corn", "strawberry", "rhubarb", "asparagus", "basil", "parsley", "chives", "dill", "coriander",
  "thyme", "gherkin", "melon", "ground_cherry", "summer_purslane", "winter_purslane", "turnip", "salsify",
  "celery", "leaf_celery", "cress", "alfalfa", "fennel", "chicory", "red_cabbage", "savoy_cabbage",
  "chinese_cabbage", "onion_seed", "spring_onion", "chervil", "oregano", "sage", "rosemary", "mint",
  "mustard", "phacelia", "lovage", "tarragon", "lemon_balm", "savory", "marjoram", "bay_laurel", "sorrel",
  "borage", "nasturtium", "chamomile", "lemongrass", "lavender", "garlic_chives", "stevia", "calendula",
]);

const WEATHER_ICONS = {
  "clear-night": "mdi:weather-night",
  cloudy: "mdi:weather-cloudy",
  exceptional: "mdi:alert-circle-outline",
  fog: "mdi:weather-fog",
  hail: "mdi:weather-hail",
  lightning: "mdi:weather-lightning",
  "lightning-rainy": "mdi:weather-lightning-rainy",
  partlycloudy: "mdi:weather-partly-cloudy",
  pouring: "mdi:weather-pouring",
  rainy: "mdi:weather-rainy",
  snowy: "mdi:weather-snowy",
  "snowy-rainy": "mdi:weather-snowy-rainy",
  sunny: "mdi:weather-sunny",
  windy: "mdi:weather-windy",
  "windy-variant": "mdi:weather-windy-variant",
};

const WEATHER_COLORS = {
  "clear-night": "#5a6ea8",
  cloudy: "#8f969c",
  exceptional: "#c0503a",
  fog: "#a3a8a6",
  hail: "#7fa7c4",
  lightning: "#8a6bb8",
  "lightning-rainy": "#7a64a8",
  partlycloudy: "#e8a317",
  pouring: "#2f6fa8",
  rainy: "#3f8fd0",
  snowy: "#7cbde3",
  "snowy-rainy": "#6aa8d4",
  sunny: "#f2a516",
  windy: "#4f9a86",
  "windy-variant": "#4f9a86",
};

// Background of the weather banner per condition: sunny is warm, rain is blue, etc.
const WEATHER_BANNER = {
  sunny: "linear-gradient(135deg, #ffe08a 0%, #ffc15e 55%, #ffa74f 100%)",
  partlycloudy: "linear-gradient(135deg, #ffe7a3 0%, #bfe0f7 100%)",
  cloudy: "linear-gradient(135deg, #e7ecf0 0%, #c3ced7 100%)",
  rainy: "linear-gradient(135deg, #c3e2f8 0%, #84b9e0 100%)",
  pouring: "linear-gradient(135deg, #a3cdee 0%, #5b93c6 100%)",
  snowy: "linear-gradient(135deg, #f4f9fd 0%, #cfe7f5 100%)",
  "clear-night": "linear-gradient(135deg, #4a5a96 0%, #2a3566 100%)",
  fog: "linear-gradient(135deg, #eceeed 0%, #cdd3d1 100%)",
};

const weatherIcon = (condition, cls = "") =>
  `<ha-icon class="${cls}" icon="${WEATHER_ICONS[condition] || "mdi:weather-partly-cloudy"}" style="color:${WEATHER_COLORS[condition] || "#e8a317"}"></ha-icon>`;

const KEYS = [
  "garden",
  "crop_database",
  "weather_today",
  "tip",
  "frost_warning",
  "water_warning",
  "my_garden",
  "this_month_sow_indoors",
  "this_month_sow_outdoors",
  "this_month_plant_out",
  "this_month_harvest",
];

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const round = (value) => (value === null || value === undefined || value === "" ? "–" : Math.round(Number(value)));

class MoestuinCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = null;
    this._busy = false;
    this._lastKey = null;
  }

  static getStubConfig() {
    return {};
  }

  setConfig(config) {
    this._config = { tabs: ["today", "month", "garden", "calendar"], ...config };
    if (!this._tab || !this._config.tabs.includes(this._tab)) {
      this._tab = this._config.default_tab || this._config.tabs[0];
    }
    this._lastKey = null;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._findEntities();
    // Only re-render when one of our entities changed, so typing is never interrupted.
    const key =
      Object.values(this._ids || {})
        .map((id) => hass.states[id]?.last_updated + (hass.states[id]?.state ?? ""))
        .join("|") + (hass.themes?.darkMode ? "d" : "l") + (hass.locale?.language ?? "");
    if (key !== this._lastKey) {
      this._lastKey = key;
      this._render();
    }
  }

  getCardSize() {
    return 8;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  get _lang() {
    const lang = (this._config?.language || this._hass?.locale?.language || this._hass?.language || "nl").slice(0, 2);
    return I18N[lang] ? lang : "en";
  }

  get _t() {
    return I18N[this._lang];
  }

  _findEntities() {
    if (this._ids && Object.keys(this._ids).length === KEYS.length) return;
    const ids = {};
    for (const entry of Object.values(this._hass.entities || {})) {
      if (entry.platform === "moestuin" && KEYS.includes(entry.translation_key)) {
        ids[entry.translation_key] = entry.entity_id;
      }
    }
    this._ids = ids;
  }

  _state(key) {
    const id = this._ids?.[key];
    return id ? this._hass.states[id] : undefined;
  }

  // Map crop names (in the configured language) to their database entry.
  _cropsByName() {
    const db = this._state("crop_database");
    if (this._cropIndexFor !== db) {
      this._cropIndexFor = db;
      this._cropIndex = {};
      for (const crop of db?.attributes.crops || []) this._cropIndex[crop.name] = crop;
    }
    return this._cropIndex;
  }

  _icon(item, cls = "ci") {
    const id = typeof item === "object" ? item.crop_id || item.id || this._cropsByName()[item.name]?.id : this._cropsByName()[item]?.id;
    const name = CROP_ICONS.has(id) ? id : "sprout";
    return `<img class="${cls}" src="${ICON_BASE}/${name}.svg?v=${CARD_VERSION}" alt="" loading="lazy" draggable="false">`;
  }

  // ---------- rendering ----------

  _render() {
    if (!this._config || !this._hass) return;
    const t = this._t;
    const dark = Boolean(this._hass.themes?.darkMode);
    const found = this._state("garden") || this._state("crop_database");
    const tabs = this._config.tabs;
    const single = tabs.length === 1;
    const body = !found ? `<p class="muted">${esc(t.not_setup)}</p>` : this[`_render_${this._tab}`]?.() ?? "";

    // Keep what the user typed while re-rendering.
    const input = this.shadowRoot.querySelector("#plant-input");
    const typed = input ? input.value : "";
    const focused = input && this.shadowRoot.activeElement === input;

    const header = single && !this._config.hero
      ? `<div class="header small"><span class="badge"><ha-icon icon="${TAB_ICONS[tabs[0]]}"></ha-icon></span><span>${esc(this._config.title || t.tabs[tabs[0]])}</span></div>`
      : this._config.hero === false ? "" : this._hero();

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <ha-card class="${dark ? "dark" : ""}">
        ${header}
        ${!single ? `<nav>${tabs
          .map((tab) => `<button class="tab ${tab === this._tab ? "active" : ""}" data-tab="${tab}"><ha-icon icon="${TAB_ICONS[tab]}"></ha-icon>${esc(t.tabs[tab])}</button>`)
          .join("")}</nav>` : ""}
        <div class="body">${body}</div>
      </ha-card>`;

    this.shadowRoot.querySelectorAll("button.tab").forEach((btn) =>
      btn.addEventListener("click", () => {
        this._tab = btn.dataset.tab;
        this._render();
      })
    );
    const newInput = this.shadowRoot.querySelector("#plant-input");
    if (newInput) {
      newInput.value = typed;
      if (focused) newInput.focus();
      newInput.addEventListener("keydown", (ev) => ev.key === "Enter" && this._addPlant());
      this.shadowRoot.querySelector("#plant-add").addEventListener("click", () => this._addPlant());
    }
    this.shadowRoot.querySelectorAll("[data-harvest]").forEach((btn) =>
      btn.addEventListener("click", () => this._todo("update_item", { item: btn.dataset.harvest, status: "completed" }))
    );
    this.shadowRoot.querySelectorAll("[data-remove]").forEach((btn) =>
      btn.addEventListener("click", () => this._todo("remove_item", { item: btn.dataset.remove }))
    );
    this.shadowRoot.querySelectorAll("[data-more]").forEach((el) =>
      el.addEventListener("click", () => this._moreInfo(el.dataset.more))
    );
  }

  // Friendly greeting with an encouraging line about this month.
  _hero() {
    const t = this._t;
    const hour = new Date().getHours();
    const greet = hour < 6 ? t.greet.night : hour < 12 ? t.greet.morning : hour < 18 ? t.greet.afternoon : t.greet.evening;
    const count = (a) => Number(this._state(`this_month_${a}`)?.state) || 0;
    const sow = count("sow_indoors") + count("sow_outdoors");
    const harvest = count("harvest");
    const growing = Number(this._state("garden")?.state) || 0;
    const lines = [];
    if (sow) lines.push(t.cheer_sow(sow));
    else if (harvest) lines.push(t.cheer_harvest(harvest));
    else lines.push(t.cheer_rest);
    if (growing) lines.push(t.cheer_garden(growing));
    const month = t.months_long[new Date().getMonth()];
    return `
      <div class="hero">
        <div class="hero-text">
          <div class="hero-month">${esc(month)}</div>
          <div class="hero-greet">${esc(this._config.title || greet)}</div>
          <div class="hero-cheer">${esc(lines.join(" "))}</div>
        </div>
        <div class="hero-art" aria-hidden="true">🌱</div>
      </div>`;
  }

  _render_today() {
    const t = this._t;
    const weather = this._state("weather_today");
    const frost = this._state("frost_warning");
    const water = this._state("water_warning");
    const tip = this._state("tip");
    let html = "";

    if (weather && weather.state !== "unavailable") {
      const a = weather.attributes;
      const banner = WEATHER_BANNER[a.condition] || WEATHER_BANNER.partlycloudy;
      const night = a.condition === "clear-night";
      html += `
        <div class="weather ${night ? "night" : ""}" style="background:${banner}" data-more="${esc(a.weather_entity || this._ids.weather_today)}">
          <div class="w-main">
            <div class="w-icon">${weatherIcon(a.condition, "big")}</div>
            <div>
              <div class="w-label">${esc(t.today)}</div>
              <div class="temp">${round(weather.state)}°</div>
              <div class="w-sub">↑ ${round(a.high)}°  ↓ ${round(a.low)}°  ·  ${round(a.precipitation)} mm</div>
            </div>
          </div>
          <div class="forecast">${(a.forecast || [])
            .map((day) => {
              const date = new Date(day.date + "T12:00:00");
              const cold = day.templow !== null && day.templow !== undefined && day.templow <= 0;
              return `<div class="day ${cold ? "cold" : ""}">
                <div class="d-name">${esc(t.days[date.getDay()])}</div>
                ${weatherIcon(day.condition)}
                <div class="d-high">${round(day.temperature)}°</div>
                <div class="d-low">${cold ? "❄️ " : ""}${round(day.templow)}°</div>
                <div class="rain">${day.precipitation ? "💧 " + round(day.precipitation) + " mm" : ""}</div>
              </div>`;
            })
            .join("")}</div>
        </div>`;
    } else {
      html += `<p class="muted">${esc(t.no_weather)}</p>`;
    }

    const warnings = [];
    if (frost?.state === "on") {
      const plants = frost.attributes.plants_at_risk || [];
      warnings.push(`<div class="alert cold"><span class="a-icon">❄️</span>
        <div><b>${esc(t.frost)} (${round(frost.attributes.lowest_temperature)}°)</b>${plants.length ? `<div>${esc(t.frost_plants)}: ${esc(plants.join(", "))}</div>` : ""}</div></div>`);
    }
    if (water?.state === "on") {
      warnings.push(`<div class="alert dry"><span class="a-icon">💧</span><div><b>${esc(t.water)}</b></div></div>`);
    }
    if (!warnings.length) {
      warnings.push(`<div class="alert ok"><span class="a-icon">✅</span><div><b>${esc(t.no_warnings)}</b></div></div>`);
    }
    html += `<div class="alerts">${warnings.join("")}</div>`;

    if (tip && tip.state && tip.state !== "unavailable") {
      html += `<div class="tip"><span class="tip-icon">💡</span><div><div class="label">${esc(t.tip)}</div>${esc(tip.state)}</div></div>`;
    }
    return html;
  }

  _render_month() {
    const t = this._t;
    const crops = this._cropsByName();
    return `<div class="tiles">${ACTIONS.map((action) => {
      const style = ACTION_STYLE[action];
      const state = this._state(`this_month_${action}`);
      const names = state?.attributes.crops || [];
      const mine = new Set(state?.attributes.in_my_garden || []);
      // Own plants first.
      const ordered = [...names.filter((n) => mine.has(n)), ...names.filter((n) => !mine.has(n))];
      const chip = (name) => {
        const url = action.startsWith("sow") ? crops[name]?.shop_url : null;
        const inner = `${this._icon(name)}${esc(name)}${mine.has(name) ? ` <span class="star" title="${esc(t.yours)}">★</span>` : ""}`;
        const cls = `chip ${mine.has(name) ? "mine" : ""}`;
        return url
          ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener sponsored" title="${esc(t.buy)}">${inner}</a>`
          : `<span class="${cls}">${inner}</span>`;
      };
      return `<section class="tile" style="--c:${style.color};--soft:${style.soft}">
        <div class="tile-head">
          <span class="circle"><ha-icon icon="${style.icon}"></ha-icon></span>
          <span class="tile-title">${esc(t[action])}</span>
          <span class="tile-count">${names.length}</span>
        </div>
        <div class="chips">${names.length ? ordered.map(chip).join("") : `<span class="muted">${esc(t.nothing)}</span>`}</div>
      </section>`;
    }).join("")}</div>`;
  }

  _render_garden() {
    const t = this._t;
    const garden = this._state("garden");
    const crops = this._state("crop_database")?.attributes.crops || [];
    const plants = garden?.attributes.plants || [];
    const growing = plants.filter((p) => !p.harvested);
    const harvested = plants.filter((p) => p.harvested);
    const today = new Date();
    const progress = (p) => {
      if (!p.planted_on || !p.days_to_harvest) return null;
      const days = Math.floor((today - new Date(p.planted_on + "T12:00:00")) / 86400000);
      const pct = Math.max(3, Math.min(100, Math.round((days / p.days_to_harvest) * 100)));
      return { pct, left: p.days_to_harvest - days };
    };
    const card = (p) => {
      const prog = p.harvested ? null : progress(p);
      return `
      <div class="plant ${p.harvested ? "done" : ""}">
        <div class="photo" style="${p.photo_url ? `background-image:url('${esc(p.photo_url)}')` : ""}">
          ${p.photo_url ? `<span class="photo-badge">${this._icon(p)}</span>` : this._icon(p, "big-icon")}
          ${p.harvested ? `<span class="ribbon">${esc(t.harvested)}</span>` : ""}
        </div>
        <div class="info">
          <div class="name">${esc(p.name)}</div>
          <div class="facts">
            ${p.sun ? `<span class="fact sun">☀️ ${esc(p.sun)}</span>` : ""}
            ${p.water ? `<span class="fact water">💧 ${esc(p.water)}</span>` : ""}
            ${p.min_temp_c !== null && p.min_temp_c !== undefined ? `<span class="fact temp">🌡️ ${round(p.min_temp_c)}°</span>` : ""}
          </div>
          ${prog ? `<div class="progress"><div class="bar"><i style="width:${prog.pct}%"></i></div><div class="p-text">${esc(t.days_left(prog.left))}</div></div>` : ""}
          <div class="muted small">
            ${p.planted_on ? `${esc(t.planted)}: ${esc(new Date(p.planted_on + "T12:00:00").toLocaleDateString(this._hass.locale?.language))}` : ""}
            ${p.source === "ai" ? ` · ${esc(t.ai_note)}` : ""}
          </div>
          <div class="actions">
            ${p.shop_url ? `<a class="pill" href="${esc(p.shop_url)}" target="_blank" rel="noopener sponsored"><ha-icon icon="mdi:cart-outline"></ha-icon>${esc(t.buy)}</a>` : ""}
            ${p.harvested ? "" : `<button class="pill harvest" data-harvest="${esc(p.uid)}"><ha-icon icon="mdi:basket-check"></ha-icon>${esc(t.mark_harvested)}</button>`}
            <button class="pill ghost" data-remove="${esc(p.uid)}" title="${esc(t.remove)}"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button>
          </div>
        </div>
      </div>`;
    };
    return `
      <div class="add">
        <span class="add-emoji">🌱</span>
        <input id="plant-input" list="crop-list" placeholder="${esc(t.add_placeholder)}" ${this._busy ? "disabled" : ""}>
        <datalist id="crop-list">${crops.map((c) => `<option value="${esc(c.name)}"></option>`).join("")}</datalist>
        <button id="plant-add" class="primary" ${this._busy ? "disabled" : ""}>${esc(this._busy ? t.adding : t.add)}</button>
      </div>
      ${growing.length || harvested.length
        ? `<div class="plants">${growing.map(card).join("")}${harvested.map(card).join("")}</div>`
        : `<div class="empty"><div class="empty-art">🪴</div>${esc(t.empty_garden)}</div>`}`;
  }

  _render_calendar() {
    const t = this._t;
    const plants = (this._state("garden")?.attributes.plants || []).filter((p) => !p.harvested);
    const rows = plants.length ? plants : this._state("crop_database")?.attributes.crops || [];
    const now = new Date().getMonth() + 1;
    // One coloured block per action, stacked inside the month cell.
    const cell = (months, m) => {
      const blocks = ACTIONS.filter((a) => (months?.[a] || []).includes(m))
        .map((a) => `<i style="background:${ACTION_STYLE[a].color}" title="${esc(t[a])}"></i>`)
        .join("");
      return `<td class="${m === now ? "now" : ""}"><div class="blocks">${blocks}</div></td>`;
    };
    return `
      <div class="legend">
        ${ACTIONS.map((a) => `<span class="lg" style="--c:${ACTION_STYLE[a].color};--soft:${ACTION_STYLE[a].soft}"><i></i>${esc(t[a])}</span>`).join("")}
      </div>
      ${plants.length ? "" : `<div class="muted small hint">${esc(t.all_crops)}</div>`}
      <div class="table-wrap"><table class="cal">
        <thead><tr><th></th>${t.months
          .map((m, i) => `<th class="${i + 1 === now ? "now" : ""}">${i + 1 === now ? `<span class="now-flag">${esc(m)}</span>` : esc(m)}</th>`)
          .join("")}</tr></thead>
        <tbody>${rows
          .map((r) => `<tr><th>${this._icon(r)}${esc(r.name)}</th>${t.months.map((_, i) => cell(r.months, i + 1)).join("")}</tr>`)
          .join("")}</tbody>
      </table></div>`;
  }

  // ---------- actions ----------

  async _addPlant() {
    const input = this.shadowRoot.querySelector("#plant-input");
    const name = input?.value.trim();
    if (!name || this._busy) return;
    this._busy = true;
    this._render();
    try {
      await this._hass.callService("moestuin", "add_plant", { crop: name });
    } catch (err) {
      console.error("Moestuin: could not add plant", err);
    } finally {
      this._busy = false;
      this._lastKey = null;
      this._render();
      const field = this.shadowRoot.querySelector("#plant-input");
      if (field) field.value = "";
    }
  }

  _todo(service, data) {
    const entity = this._ids.my_garden;
    if (!entity) return;
    this._hass.callService("todo", service, data, { entity_id: entity });
  }

  _moreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }
}

const STYLES = `
  :host {
    --mt-bg: #fbf7ec;
    --mt-surface: #ffffff;
    --mt-text: #263022;
    --mt-muted: #6f7a66;
    --mt-green: #3f8f4a;
    --mt-green-dark: #2f6f38;
    --mt-leaf-soft: #e3f2d9;
    --mt-shadow: 0 2px 10px rgba(60, 70, 40, 0.08);
  }
  ha-card.dark {
    --mt-bg: #1f2219;
    --mt-surface: #2a2e23;
    --mt-text: #eef0e4;
    --mt-muted: #aab39b;
    --mt-green: #7cc36d;
    --mt-green-dark: #5ea852;
    --mt-leaf-soft: #34432b;
    --mt-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
  }
  ha-card {
    background: var(--mt-bg); color: var(--mt-text); border-radius: 20px; overflow: hidden;
    font-family: var(--paper-font-body1_-_font-family, inherit); border: none;
  }
  ha-icon { --mdc-icon-size: 18px; }
  .muted { color: var(--mt-muted); }
  .small { font-size: 0.8rem; }

  /* Header */
  .hero {
    display: flex; align-items: center; gap: 12px; padding: 20px 20px 18px;
    background: linear-gradient(120deg, #3f8f4a 0%, #6fb85a 60%, #a8d46f 100%); color: #fff;
  }
  .dark .hero { background: linear-gradient(120deg, #2c5f33 0%, #46803c 60%, #6b8f3e 100%); }
  .hero-text { flex: 1; min-width: 0; }
  .hero-month { text-transform: uppercase; letter-spacing: 0.12em; font-size: 0.75rem; opacity: 0.85; font-weight: 700; }
  .hero-greet { font-size: 1.45rem; font-weight: 800; margin: 2px 0 4px; }
  .hero-cheer { font-size: 0.95rem; opacity: 0.95; line-height: 1.35; }
  .hero-art { font-size: 3.2rem; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.15)); }
  .header.small { display: flex; align-items: center; gap: 10px; padding: 16px 16px 2px; font-size: 1.15rem; font-weight: 800; }
  .badge {
    width: 34px; height: 34px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center;
    background: var(--mt-green); color: #fff;
  }

  /* Tabs */
  nav { display: flex; gap: 6px; padding: 12px 14px 0; overflow-x: auto; }
  .tab {
    display: inline-flex; align-items: center; gap: 6px; border: none; background: var(--mt-surface); color: var(--mt-muted);
    font: inherit; font-weight: 700; padding: 8px 14px; border-radius: 999px; cursor: pointer; white-space: nowrap;
    box-shadow: var(--mt-shadow);
  }
  .tab.active { background: var(--mt-green); color: #fff; }
  .body { padding: 14px 16px 18px; }

  /* Weather */
  .weather { border-radius: 18px; padding: 16px; color: #2b2a20; cursor: pointer; box-shadow: var(--mt-shadow); }
  .weather.night { color: #fff; }
  .w-main { display: flex; align-items: center; gap: 14px; }
  .w-icon { width: 76px; height: 76px; border-radius: 50%; background: rgba(255,255,255,0.6); display: flex; align-items: center; justify-content: center; flex: none; }
  .w-icon .big { --mdc-icon-size: 54px; }
  .w-label { font-weight: 700; opacity: 0.75; }
  .temp { font-size: 2.8rem; font-weight: 800; line-height: 1; }
  .w-sub { opacity: 0.85; margin-top: 2px; }
  .forecast { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 14px; }
  .day {
    background: rgba(255,255,255,0.78); border-radius: 14px; text-align: center; padding: 8px 2px;
    display: flex; flex-direction: column; align-items: center; gap: 1px; color: #2b2a20;
  }
  .day.cold { box-shadow: inset 0 0 0 2px #7cbde3; }
  .day ha-icon { --mdc-icon-size: 28px; }
  .d-name { font-weight: 800; font-size: 0.78rem; text-transform: uppercase; }
  .d-high { font-weight: 800; }
  .d-low { font-size: 0.8rem; opacity: 0.75; }
  .rain { font-size: 0.72rem; color: #2f6fa8; min-height: 1em; }

  .alerts { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
  .alert { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 14px; font-size: 0.92rem; }
  .a-icon { font-size: 1.3rem; }
  .alert.ok { background: var(--mt-leaf-soft); color: var(--mt-green-dark); }
  .alert.cold { background: #dcecf8; color: #1f5a85; }
  .alert.dry { background: #fdeccd; color: #8a5a10; }
  .dark .alert.ok { color: var(--mt-green); }
  .dark .alert.cold { background: #233746; color: #a9d4f0; }
  .dark .alert.dry { background: #45391f; color: #f4cd85; }

  .tip {
    display: flex; gap: 12px; margin-top: 12px; padding: 14px; border-radius: 16px;
    background: linear-gradient(135deg, #fff6d2 0%, #ffe9a8 100%); color: #4a3d10; box-shadow: var(--mt-shadow);
  }
  .dark .tip { background: linear-gradient(135deg, #4a4220 0%, #5a4b1a 100%); color: #f7e7b0; }
  .tip-icon { font-size: 1.6rem; }
  .label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 800; opacity: 0.75; margin-bottom: 2px; }

  /* This month */
  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
  .tile { background: var(--mt-surface); border-radius: 18px; padding: 12px; box-shadow: var(--mt-shadow); border-top: 5px solid var(--c); }
  .tile-head { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
  .circle { width: 36px; height: 36px; border-radius: 50%; background: var(--soft); color: var(--c); display: inline-flex; align-items: center; justify-content: center; }
  .circle ha-icon { --mdc-icon-size: 20px; }
  .tile-title { font-weight: 800; font-size: 1.02rem; }
  .tile-count { margin-left: auto; background: var(--c); color: #fff; font-weight: 800; border-radius: 999px; padding: 2px 10px; font-size: 0.85rem; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip {
    display: inline-flex; align-items: center; gap: 4px; background: var(--soft); color: #2b2a20; border-radius: 999px;
    padding: 3px 10px 3px 6px; font-size: 0.86rem; text-decoration: none;
  }
  .dark .chip { background: rgba(255,255,255,0.08); color: var(--mt-text); }
  .ci { width: 20px; height: 20px; flex: none; display: inline-block; vertical-align: middle; }
  .chip .ci { width: 22px; height: 22px; margin: -2px 0; }
  .chip.mine { background: var(--c); color: #fff; font-weight: 700; }
  .chip .star { color: #fff3b0; }
  a.chip:hover { filter: brightness(0.95); }

  /* My garden */
  .add {
    display: flex; align-items: center; gap: 8px; margin-bottom: 14px; padding: 6px 6px 6px 12px; border-radius: 16px;
    background: var(--mt-surface); box-shadow: var(--mt-shadow);
  }
  .add-emoji { font-size: 1.3rem; }
  .add input { flex: 1; min-width: 0; font: inherit; padding: 10px 4px; border: none; background: transparent; color: var(--mt-text); outline: none; }
  button.primary {
    font: inherit; font-weight: 800; border: none; border-radius: 12px; padding: 10px 18px;
    background: var(--mt-green); color: #fff; cursor: pointer;
  }
  .dark button.primary, .dark .tab.active { color: #15200f; }
  button:disabled { opacity: 0.6; cursor: default; }
  .plants { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; }
  .plant { display: flex; flex-direction: column; border-radius: 18px; background: var(--mt-surface); box-shadow: var(--mt-shadow); overflow: hidden; }
  .plant.done { opacity: 0.6; }
  .photo {
    position: relative; height: 110px; background: linear-gradient(135deg, #e3f2d9 0%, #c8e6b5 100%) center/cover no-repeat;
    display: flex; align-items: center; justify-content: center;
  }
  .big-icon { width: 84px; height: 84px; filter: drop-shadow(0 3px 4px rgba(60, 50, 20, 0.18)); }
  .photo-badge {
    position: absolute; left: 10px; bottom: 10px; width: 40px; height: 40px; border-radius: 50%; background: var(--mt-surface);
    box-shadow: var(--mt-shadow); display: flex; align-items: center; justify-content: center;
  }
  .photo-badge .ci { width: 30px; height: 30px; }
  .ribbon { position: absolute; top: 10px; right: 10px; background: #b8456f; color: #fff; font-size: 0.75rem; font-weight: 800; padding: 3px 10px; border-radius: 999px; }
  .info { padding: 10px 12px 12px; display: flex; flex-direction: column; gap: 6px; }
  .name { font-weight: 800; font-size: 1.05rem; }
  .facts { display: flex; flex-wrap: wrap; gap: 6px; }
  .fact { font-size: 0.78rem; padding: 2px 8px; border-radius: 999px; }
  .fact.sun { background: #fdf0c8; color: #7a5a00; }
  .fact.water { background: #dcecf8; color: #1f5a85; }
  .fact.temp { background: #fde6d6; color: #8a4a1f; }
  .progress .bar { height: 8px; border-radius: 999px; background: var(--mt-leaf-soft); overflow: hidden; }
  .progress .bar i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #a8d46f, #3f8f4a); }
  .p-text { font-size: 0.8rem; color: var(--mt-green-dark); font-weight: 700; margin-top: 3px; }
  .dark .p-text { color: var(--mt-green); }
  .actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
  .pill {
    display: inline-flex; align-items: center; gap: 4px; font: inherit; font-size: 0.82rem; font-weight: 700; border: none;
    border-radius: 999px; padding: 5px 12px; cursor: pointer; text-decoration: none;
    background: var(--mt-leaf-soft); color: var(--mt-green-dark);
  }
  .pill ha-icon { --mdc-icon-size: 16px; }
  .pill.harvest { background: #f8dde7; color: #8a2f52; }
  .pill.ghost { background: transparent; color: var(--mt-muted); margin-left: auto; }
  .pill.ghost:hover { color: #c0503a; }
  .empty { text-align: center; padding: 26px 10px; color: var(--mt-muted); }
  .empty-art { font-size: 3rem; margin-bottom: 6px; }

  /* Calendar */
  .legend { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
  .lg { display: inline-flex; align-items: center; gap: 6px; background: var(--soft); color: #2b2a20; padding: 4px 10px; border-radius: 999px; font-size: 0.82rem; font-weight: 700; }
  .dark .lg { background: rgba(255,255,255,0.08); color: var(--mt-text); }
  .lg i { width: 14px; height: 14px; border-radius: 4px; background: var(--c); display: inline-block; }
  .hint { margin-bottom: 8px; }
  .table-wrap { overflow-x: auto; background: var(--mt-surface); border-radius: 16px; box-shadow: var(--mt-shadow); padding: 6px 8px 8px; }
  table.cal { border-collapse: separate; border-spacing: 3px 4px; width: 100%; font-size: 0.85rem; }
  .cal thead th { font-weight: 800; color: var(--mt-muted); padding: 6px 2px 4px; text-transform: uppercase; font-size: 0.7rem; }
  .now-flag { background: var(--mt-green); color: #fff; padding: 2px 6px; border-radius: 8px; }
  .cal tbody th { text-align: left; white-space: nowrap; padding-right: 10px; font-weight: 700; }
  .cal tbody th .ci { width: 22px; height: 22px; margin-right: 6px; }
  .cal td { padding: 0; min-width: 28px; background: rgba(120, 130, 100, 0.08); border-radius: 7px; }
  .cal td.now { background: var(--mt-leaf-soft); box-shadow: inset 0 0 0 2px var(--mt-green); }
  .blocks { display: flex; flex-direction: column; gap: 2px; height: 28px; padding: 3px; box-sizing: border-box; }
  .blocks i { flex: 1; border-radius: 4px; display: block; }
`;

if (!customElements.get("moestuin-card")) {
  customElements.define("moestuin-card", MoestuinCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "moestuin-card",
    name: "Moestuin",
    description: "Sowing calendar, weather, your garden and tips in natural colours.",
    preview: true,
    documentationURL: "https://github.com/dominiquedecaluwe2328/moestuin-ha",
  });
  console.info(`%c MOESTUIN-CARD %c ${CARD_VERSION} `, "background:#3f8f4a;color:#fff", "background:#fbf7ec;color:#3f8f4a");
}
