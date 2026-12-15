/*
 * Moestuin dashboard card for Home Assistant.
 * Plain web component, no build step. Loaded automatically by the Moestuin integration.
 */

const CARD_VERSION = "0.5.0";

const ACTIONS = ["sow_indoors", "sow_outdoors", "plant_out", "harvest"];

const I18N = {
  nl: {
    title: "Moestuin",
    tabs: { today: "Vandaag", month: "Deze maand", garden: "Mijn moestuin", calendar: "Kalender" },
    sow_indoors: "Binnen zaaien",
    sow_outdoors: "Buiten zaaien",
    plant_out: "Uitplanten",
    harvest: "Oogsten",
    frost: "Kans op nachtvorst",
    frost_plants: "Dek af",
    water: "Droog en warm: geef water",
    no_warnings: "Geen waarschuwingen",
    tip: "Tip van de dag",
    add_placeholder: "Plant toevoegen, bijv. Tomaat",
    add: "Toevoegen",
    adding: "Bezig…",
    harvested: "Geoogst",
    mark_harvested: "Geoogst",
    remove: "Verwijderen",
    planted: "Geplant",
    empty_garden: "Je moestuin is nog leeg. Voeg hierboven je eerste plant toe.",
    ai_note: "Aangevuld door AI",
    yours: "in je tuin",
    nothing: "Niets deze maand",
    not_setup: "Moestuin is niet gevonden. Installeer en stel de Moestuin-integratie in.",
    no_weather: "Geen weergegevens. Kies een weerbron in de instellingen van Moestuin.",
    all_crops: "Alle gewassen",
    legend_sow: "Zaaien",
    legend_plant: "Uitplanten",
    legend_harvest: "Oogsten",
    months: ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],
    days: ["zo", "ma", "di", "wo", "do", "vr", "za"],
    water_label: "Water",
    sun_label: "Zon",
    buy: "Zaden kopen",
  },
  en: {
    title: "Vegetable garden",
    tabs: { today: "Today", month: "This month", garden: "My garden", calendar: "Calendar" },
    sow_indoors: "Sow indoors",
    sow_outdoors: "Sow outdoors",
    plant_out: "Plant out",
    harvest: "Harvest",
    frost: "Night frost possible",
    frost_plants: "Cover",
    water: "Dry and warm: water your garden",
    no_warnings: "No warnings",
    tip: "Tip of the day",
    add_placeholder: "Add a plant, e.g. Tomato",
    add: "Add",
    adding: "Adding…",
    harvested: "Harvested",
    mark_harvested: "Harvested",
    remove: "Remove",
    planted: "Planted",
    empty_garden: "Your garden is still empty. Add your first plant above.",
    ai_note: "Filled in by AI",
    yours: "in your garden",
    nothing: "Nothing this month",
    not_setup: "Moestuin was not found. Install and set up the Moestuin integration.",
    no_weather: "No weather data. Choose a weather source in the Moestuin settings.",
    all_crops: "All crops",
    legend_sow: "Sow",
    legend_plant: "Plant out",
    legend_harvest: "Harvest",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    water_label: "Water",
    sun_label: "Sun",
    buy: "Buy seeds",
  },
};

const TAB_ICONS = {
  today: "mdi:weather-partly-cloudy",
  month: "mdi:calendar-today",
  garden: "mdi:sprout",
  calendar: "mdi:calendar-month",
};

const ACTION_ICONS = {
  sow_indoors: "mdi:home-variant-outline",
  sow_outdoors: "mdi:seed-outline",
  plant_out: "mdi:shovel",
  harvest: "mdi:basket-outline",
};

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

// Natural, recognisable colours per weather condition.
const WEATHER_COLORS = {
  "clear-night": "#5a6ea8",
  cloudy: "#8f969c",
  exceptional: "#c0503a",
  fog: "#a3a8a6",
  hail: "#7fa7c4",
  lightning: "#8a6bb8",
  "lightning-rainy": "#7a64a8",
  partlycloudy: "#d9a441",
  pouring: "#3f74a3",
  rainy: "#5b8aa6",
  snowy: "#8ec1df",
  "snowy-rainy": "#78a9c9",
  sunny: "#e8a317",
  windy: "#6f9a8d",
  "windy-variant": "#6f9a8d",
};

const weatherIcon = (condition, cls = "") =>
  `<ha-icon class="${cls}" icon="${WEATHER_ICONS[condition] || "mdi:weather-partly-cloudy"}" style="color:${WEATHER_COLORS[condition] || "#d9a441"}"></ha-icon>`;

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
    const key = Object.values(this._ids || {})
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
    const entities = this._hass.entities || {};
    for (const entry of Object.values(entities)) {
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

  // ---------- rendering ----------

  _render() {
    if (!this._config || !this._hass) return;
    const t = this._t;
    const dark = Boolean(this._hass.themes?.darkMode);
    const found = this._state("garden") || this._state("crop_database");
    const tabs = this._config.tabs;
    const body = !found
      ? `<p class="muted">${esc(t.not_setup)}</p>`
      : this[`_render_${this._tab}`]?.() ?? "";

    // Keep what the user typed while re-rendering.
    const input = this.shadowRoot.querySelector("#plant-input");
    const typed = input ? input.value : "";
    const focused = input && this.shadowRoot.activeElement === input;

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <ha-card class="${dark ? "dark" : ""}">
        <div class="header">
          <ha-icon icon="${tabs.length === 1 ? TAB_ICONS[tabs[0]] : "mdi:sprout"}"></ha-icon>
          <span>${esc(this._config.title || (tabs.length === 1 ? t.tabs[tabs[0]] : t.title))}</span>
        </div>
        ${tabs.length > 1 ? `<nav>${tabs
          .map((tab) => `<button class="tab ${tab === this._tab ? "active" : ""}" data-tab="${tab}">${esc(t.tabs[tab])}</button>`)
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

  _render_today() {
    const t = this._t;
    const weather = this._state("weather_today");
    const frost = this._state("frost_warning");
    const water = this._state("water_warning");
    const tip = this._state("tip");
    let html = "";

    if (weather && weather.state !== "unavailable") {
      const a = weather.attributes;
      html += `
        <div class="weather" data-more="${esc(a.weather_entity || this._ids.weather_today)}">
          ${weatherIcon(a.condition, "big")}
          <div class="now">
            <div class="temp">${round(weather.state)}°</div>
            <div class="muted">↑ ${round(a.high)}°  ↓ ${round(a.low)}°  ·  ${round(a.precipitation)} mm</div>
          </div>
        </div>
        <div class="forecast">${(a.forecast || [])
          .map((day) => {
            const date = new Date(day.date + "T12:00:00");
            return `<div class="day">
              <div class="muted">${esc(t.days[date.getDay()])}</div>
              ${weatherIcon(day.condition)}
              <div>${round(day.temperature)}°</div>
              <div class="muted small">${round(day.templow)}°</div>
              <div class="rain small">${day.precipitation ? round(day.precipitation) + " mm" : ""}</div>
            </div>`;
          })
          .join("")}</div>`;
    } else {
      html += `<p class="muted">${esc(t.no_weather)}</p>`;
    }

    const warnings = [];
    if (frost?.state === "on") {
      const plants = frost.attributes.plants_at_risk || [];
      warnings.push(`<div class="chip warn cold"><ha-icon icon="mdi:snowflake-alert"></ha-icon>
        <span>${esc(t.frost)} (${round(frost.attributes.lowest_temperature)}°)${plants.length ? ` · ${esc(t.frost_plants)}: ${esc(plants.join(", "))}` : ""}</span></div>`);
    }
    if (water?.state === "on") {
      warnings.push(`<div class="chip warn dry"><ha-icon icon="mdi:watering-can"></ha-icon><span>${esc(t.water)}</span></div>`);
    }
    html += `<div class="warnings">${warnings.length ? warnings.join("") : `<div class="chip ok"><ha-icon icon="mdi:check-circle-outline"></ha-icon><span>${esc(t.no_warnings)}</span></div>`}</div>`;

    if (tip && tip.state && tip.state !== "unavailable") {
      html += `<div class="tip"><ha-icon icon="mdi:lightbulb-on-outline"></ha-icon><div><div class="label">${esc(t.tip)}</div>${esc(tip.state)}</div></div>`;
    }
    return html;
  }

  _render_month() {
    const t = this._t;
    const shop = {};
    for (const crop of this._state("crop_database")?.attributes.crops || []) {
      if (crop.shop_url) shop[crop.name] = crop.shop_url;
    }
    const tag = (name, mine, action) => {
      const cls = `tag ${mine ? "mine" : ""}`;
      const title = mine ? esc(t.yours) : "";
      return action.startsWith("sow") && shop[name]
        ? `<a class="${cls}" href="${esc(shop[name])}" target="_blank" rel="noopener sponsored" title="${esc(t.buy)}">${esc(name)}</a>`
        : `<span class="${cls}" title="${title}">${esc(name)}</span>`;
    };
    return `<div class="month-grid">${ACTIONS.map((action) => {
      const state = this._state(`this_month_${action}`);
      const crops = state?.attributes.crops || [];
      const mine = new Set(state?.attributes.in_my_garden || []);
      return `<section class="group">
        <h3><ha-icon icon="${ACTION_ICONS[action]}"></ha-icon>${esc(t[action])}<span class="count">${crops.length}</span></h3>
        <div class="tags">${crops.length
          ? crops.map((name) => tag(name, mine.has(name), action)).join("")
          : `<span class="muted">${esc(t.nothing)}</span>`}</div>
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
    const card = (p) => `
      <div class="plant ${p.harvested ? "done" : ""}">
        <div class="photo" style="${p.photo_url ? `background-image:url('${esc(p.photo_url)}')` : ""}">
          ${p.photo_url ? "" : `<ha-icon icon="mdi:sprout"></ha-icon>`}
        </div>
        <div class="info">
          <div class="name">${esc(p.name)}</div>
          <div class="facts">
            ${p.sun ? `<span title="${esc(t.sun_label)}"><ha-icon icon="mdi:white-balance-sunny"></ha-icon>${esc(p.sun)}</span>` : ""}
            ${p.water ? `<span title="${esc(t.water_label)}"><ha-icon icon="mdi:water-outline"></ha-icon>${esc(p.water)}</span>` : ""}
            ${p.min_temp_c !== null && p.min_temp_c !== undefined ? `<span><ha-icon icon="mdi:thermometer-low"></ha-icon>${round(p.min_temp_c)}°</span>` : ""}
          </div>
          <div class="muted small">
            ${p.planted_on ? `${esc(t.planted)}: ${esc(new Date(p.planted_on + "T12:00:00").toLocaleDateString(this._hass.locale?.language))}` : ""}
            ${p.source === "ai" ? ` · ${esc(t.ai_note)}` : ""}
          </div>
        </div>
        <div class="actions">
          ${p.shop_url ? `<a class="icon" href="${esc(p.shop_url)}" target="_blank" rel="noopener sponsored" title="${esc(t.buy)}"><ha-icon icon="mdi:cart-outline"></ha-icon></a>` : ""}
          ${p.harvested ? `<span class="muted small">${esc(t.harvested)}</span>` : `<button class="icon" data-harvest="${esc(p.uid)}" title="${esc(t.mark_harvested)}"><ha-icon icon="mdi:basket-check-outline"></ha-icon></button>`}
          <button class="icon" data-remove="${esc(p.uid)}" title="${esc(t.remove)}"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button>
        </div>
      </div>`;
    return `
      <div class="add">
        <input id="plant-input" list="crop-list" placeholder="${esc(t.add_placeholder)}" ${this._busy ? "disabled" : ""}>
        <datalist id="crop-list">${crops.map((c) => `<option value="${esc(c.name)}"></option>`).join("")}</datalist>
        <button id="plant-add" class="primary" ${this._busy ? "disabled" : ""}>${esc(this._busy ? t.adding : t.add)}</button>
      </div>
      ${growing.length || harvested.length
        ? `<div class="plants">${growing.map(card).join("")}${harvested.map(card).join("")}</div>`
        : `<p class="muted">${esc(t.empty_garden)}</p>`}`;
  }

  _render_calendar() {
    const t = this._t;
    const plants = (this._state("garden")?.attributes.plants || []).filter((p) => !p.harvested);
    const rows = plants.length ? plants : this._state("crop_database")?.attributes.crops || [];
    const now = new Date().getMonth() + 1;
    const cell = (months, m) => {
      const has = (a) => (months?.[a] || []).includes(m);
      const cls = [
        has("sow_indoors") || has("sow_outdoors") ? "c-sow" : "",
        has("plant_out") ? "c-plant" : "",
        has("harvest") ? "c-harvest" : "",
      ].filter(Boolean);
      return `<td class="${m === now ? "now" : ""}"><div class="bar">${cls.map((c) => `<i class="${c}"></i>`).join("")}</div></td>`;
    };
    return `
      ${plants.length ? "" : `<div class="muted small">${esc(t.all_crops)}</div>`}
      <div class="table-wrap"><table class="cal">
        <thead><tr><th></th>${t.months.map((m, i) => `<th class="${i + 1 === now ? "now" : ""}">${esc(m)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((r) => `<tr><th>${esc(r.name)}</th>${t.months.map((_, i) => cell(r.months, i + 1)).join("")}</tr>`).join("")}</tbody>
      </table></div>
      <div class="legend">
        <span><i class="c-sow"></i>${esc(t.legend_sow)}</span>
        <span><i class="c-plant"></i>${esc(t.legend_plant)}</span>
        <span><i class="c-harvest"></i>${esc(t.legend_harvest)}</span>
      </div>`;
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
      const field = this.shadowRoot.querySelector("#plant-input");
      if (field) field.value = "";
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
    --mt-bg: #f6f1e4;
    --mt-surface: #fffdf6;
    --mt-text: #2f2a22;
    --mt-muted: #7a6f5d;
    --mt-green: #4a7c3f;
    --mt-leaf: #6a994e;
    --mt-leaf-soft: #e3ecd3;
    --mt-soil: #7a5238;
    --mt-clay: #c27a46;
    --mt-sky: #5b8aa6;
    --mt-sun: #d9a441;
    --mt-line: #e4dac4;
  }
  ha-card.dark {
    --mt-bg: #23201a;
    --mt-surface: #2d2921;
    --mt-text: #efe8d8;
    --mt-muted: #b3a78f;
    --mt-green: #8cbf6e;
    --mt-leaf: #7fae5e;
    --mt-leaf-soft: #34402a;
    --mt-soil: #c49a76;
    --mt-clay: #d99566;
    --mt-sky: #86b3cc;
    --mt-sun: #e5bb5f;
    --mt-line: #3d372c;
  }
  ha-card {
    background: var(--mt-bg);
    color: var(--mt-text);
    border-radius: 16px;
    overflow: hidden;
    font-family: var(--paper-font-body1_-_font-family, inherit);
  }
  .header {
    display: flex; align-items: center; gap: 8px;
    padding: 16px 16px 8px; font-size: 1.25rem; font-weight: 600; color: var(--mt-green);
  }
  nav { display: flex; gap: 4px; padding: 0 12px; overflow-x: auto; }
  .tab {
    border: none; background: transparent; color: var(--mt-muted); font: inherit; font-weight: 500;
    padding: 8px 12px; border-radius: 999px; cursor: pointer; white-space: nowrap;
  }
  .tab.active { background: var(--mt-green); color: #fff; }
  .dark .tab.active, .dark .tag.mine, .dark button.primary { color: #1d1a14; }
  .body { padding: 12px 16px 16px; }
  .muted { color: var(--mt-muted); }
  .small { font-size: 0.8rem; }
  ha-icon { --mdc-icon-size: 18px; }

  .weather { display: flex; align-items: center; gap: 16px; cursor: pointer; }
  .weather .big { --mdc-icon-size: 56px; }
  .temp { font-size: 2.4rem; font-weight: 300; line-height: 1; }
  .forecast { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-top: 14px; }
  .day {
    background: var(--mt-surface); border: 1px solid var(--mt-line); border-radius: 12px;
    text-align: center; padding: 8px 4px; display: flex; flex-direction: column; gap: 2px; align-items: center;
  }
  .day ha-icon { --mdc-icon-size: 26px; }
  .rain { color: var(--mt-sky); min-height: 1em; }

  .warnings { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .chip { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; font-size: 0.9rem; }
  .chip.ok { background: var(--mt-leaf-soft); color: var(--mt-green); }
  .chip.cold { background: #dfeaf1; color: #2f5d78; }
  .chip.dry { background: #f6e3c8; color: #8a5420; }
  .dark .chip.cold { background: #2a3a44; color: #a9cde0; }
  .dark .chip.dry { background: #45351f; color: #f0c48c; }

  .tip {
    display: flex; gap: 10px; margin-top: 14px; padding: 12px; border-radius: 12px;
    background: var(--mt-surface); border-left: 4px solid var(--mt-sun);
  }
  .tip ha-icon { color: var(--mt-sun); --mdc-icon-size: 22px; }
  .label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--mt-muted); margin-bottom: 2px; }

  .month-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
  .group { background: var(--mt-surface); border: 1px solid var(--mt-line); border-radius: 12px; padding: 10px 12px; }
  .group h3 { display: flex; align-items: center; gap: 6px; margin: 0 0 8px; font-size: 1rem; color: var(--mt-soil); }
  .count { margin-left: auto; font-size: 0.8rem; color: var(--mt-muted); font-weight: 400; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .tag { background: var(--mt-bg); border: 1px solid var(--mt-line); border-radius: 999px; padding: 2px 10px; font-size: 0.85rem; }
  .tag.mine { background: var(--mt-green); border-color: var(--mt-green); color: #fff; }

  .add { display: flex; gap: 8px; margin-bottom: 12px; }
  .add input {
    flex: 1; min-width: 0; font: inherit; padding: 10px 12px; border-radius: 10px;
    border: 1px solid var(--mt-line); background: var(--mt-surface); color: var(--mt-text);
  }
  .add input:focus { outline: 2px solid var(--mt-leaf); border-color: transparent; }
  button.primary {
    font: inherit; font-weight: 600; border: none; border-radius: 10px; padding: 0 16px;
    background: var(--mt-green); color: #fff; cursor: pointer;
  }
  button:disabled { opacity: 0.6; cursor: default; }
  .plants { display: flex; flex-direction: column; gap: 8px; }
  .plant {
    display: flex; align-items: center; gap: 12px; padding: 8px; border-radius: 12px;
    background: var(--mt-surface); border: 1px solid var(--mt-line);
  }
  .plant.done { opacity: 0.55; }
  .photo {
    width: 56px; height: 56px; flex: none; border-radius: 10px; background: var(--mt-leaf-soft) center/cover no-repeat;
    display: flex; align-items: center; justify-content: center; color: var(--mt-green);
  }
  .info { flex: 1; min-width: 0; }
  .name { font-weight: 600; }
  .facts { display: flex; flex-wrap: wrap; gap: 10px; font-size: 0.85rem; color: var(--mt-muted); margin: 2px 0; }
  .facts span { display: inline-flex; align-items: center; gap: 3px; }
  .facts ha-icon { --mdc-icon-size: 15px; color: var(--mt-leaf); }
  .actions { display: flex; align-items: center; gap: 2px; }
  a.tag { color: inherit; text-decoration: none; }
  a.tag:hover { border-color: var(--mt-leaf); }
  a.icon { color: var(--mt-muted); padding: 6px; border-radius: 8px; display: inline-flex; }
  a.icon:hover { background: var(--mt-leaf-soft); color: var(--mt-green); }
  button.icon { border: none; background: transparent; color: var(--mt-muted); cursor: pointer; padding: 6px; border-radius: 8px; }
  button.icon:hover { background: var(--mt-leaf-soft); color: var(--mt-green); }

  .table-wrap { overflow-x: auto; }
  table.cal { border-collapse: collapse; width: 100%; font-size: 0.8rem; }
  .cal th { font-weight: 500; color: var(--mt-muted); padding: 4px 2px; }
  .cal tbody th { text-align: left; color: var(--mt-text); white-space: nowrap; padding-right: 8px; font-weight: 500; }
  .cal td { padding: 3px 1px; min-width: 18px; }
  .cal .now { background: var(--mt-leaf-soft); }
  .bar { display: flex; flex-direction: column; gap: 1px; height: 14px; justify-content: center; }
  .bar i, .legend i { display: block; height: 4px; border-radius: 2px; }
  i.c-sow { background: var(--mt-sun); }
  i.c-plant { background: var(--mt-leaf); }
  i.c-harvest { background: var(--mt-clay); }
  .legend { display: flex; gap: 16px; margin-top: 10px; font-size: 0.8rem; color: var(--mt-muted); }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .legend i { width: 18px; height: 6px; }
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
  console.info(`%c MOESTUIN-CARD %c ${CARD_VERSION} `, "background:#4a7c3f;color:#fff", "background:#f6f1e4;color:#4a7c3f");
}
