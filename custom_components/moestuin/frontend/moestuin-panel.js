/*
 * Moestuin sidebar app: a full page with all parts of the Moestuin card.
 * Wide screens show everything at once; phones get one card with tabs.
 */

const PANEL_VERSION = "0.26.0";

const loadCard = () =>
  customElements.get("moestuin-card")
    ? Promise.resolve()
    : import(new URL(`./moestuin-card.js?v=${PANEL_VERSION}`, import.meta.url).href);

class MoestuinPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._cards = [];
    this._layout = null;
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  set narrow(narrow) {
    this._narrow = narrow;
    this._update();
  }

  set panel(panel) {
    this._panel = panel;
    this._update();
  }

  connectedCallback() {
    loadCard().then(() => this._update());
    this._onResize = () => this._update();
    window.addEventListener("resize", this._onResize);
  }

  disconnectedCallback() {
    window.removeEventListener("resize", this._onResize);
  }

  _update() {
    if (!this._hass || !customElements.get("moestuin-card")) return;
    const wide = !this._narrow && this.offsetWidth > 900;
    const layout = wide ? "wide" : "narrow";
    if (layout !== this._layout) {
      this._layout = layout;
      this._build(wide);
    }
    for (const card of this._cards) card.hass = this._hass;
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) {
      menu.hass = this._hass;
      menu.narrow = this._narrow;
    }
  }

  _build(wide) {
    const title = this._panel?.title || "Moestuin";
    const lang = (this._hass.locale?.language || this._hass.language || "nl").slice(0, 2);
    const words = lang === "nl" ? { garden: "Mijn tuin", guide: "Encyclopedie" } : { garden: "My garden", guide: "Plant guide" };
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; height: 100%; background: #f3eedf; overflow-y: auto; }
        :host([dark]) { background: #1a1813; }
        .toolbar {
          display: flex; align-items: center; gap: 4px; height: var(--header-height, 56px);
          padding: 0 12px; background: linear-gradient(90deg, #2f6f38, #3f8f4a); color: #fff; font-size: 20px; font-weight: 500;
          position: sticky; top: 0; z-index: 2;
        }
        .views { margin-left: 24px; display: flex; gap: 6px; }
        .views button {
          font: inherit; font-size: 15px; color: #fff; background: rgba(255,255,255,0.16); border: none;
          border-radius: 999px; padding: 7px 16px; cursor: pointer;
        }
        .views button[aria-selected="true"] { background: #fff; color: #2f6f38; font-weight: 700; }
        [hidden] { display: none !important; }
        .content { padding: 16px; max-width: 1400px; margin: 0 auto; box-sizing: border-box; }
        .grid { display: grid; gap: 16px; }
        .grid.wide { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); align-items: start; }
        .col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
      </style>
      <div class="toolbar"><ha-menu-button></ha-menu-button><span>${title}</span>
        ${wide ? `<div class="views" role="tablist">
          <button role="tab" data-view="garden">${words.garden}</button>
          <button role="tab" data-view="guide">${words.guide}</button>
        </div>` : ""}
      </div>
      <div class="content"><div class="grid ${wide ? "wide" : ""}">
        ${wide ? `<div class="col" id="left"></div><div class="col" id="right"></div>` : `<div class="col" id="left"></div>`}
      </div>${wide ? `<div id="guide" hidden></div>` : ""}</div>`;
    const make = (config) => {
      const card = document.createElement("moestuin-card");
      card.setConfig(config);
      return card;
    };
    const left = this.shadowRoot.getElementById("left");
    const right = this.shadowRoot.getElementById("right");
    this._cards = wide
      ? [
          [left, make({ tabs: ["today"], hero: true })],
          [left, make({ tabs: ["month"] })],
          [left, make({ tabs: ["agenda"] })],
          [left, make({ tabs: ["seeds"] })],
          [right, make({ tabs: ["garden"] })],
          [right, make({ tabs: ["plan"] })],
          [right, make({ tabs: ["health"] })],
          [right, make({ tabs: ["calendar"] })],
        ].map(([col, card]) => (col.appendChild(card), card))
      : [left.appendChild(make({}))];
    if (wide) this._wireViews(make);
    this.toggleAttribute("dark", Boolean(this._hass.themes?.darkMode));
  }

  // Wide screens: switch between the garden and the encyclopedia, which gets the full width.
  _wireViews(make) {
    const grid = this.shadowRoot.querySelector(".grid");
    const guide = this.shadowRoot.getElementById("guide");
    const buttons = [...this.shadowRoot.querySelectorAll("[data-view]")];
    const show = (view) => {
      this._view = view;
      if (view === "guide" && !guide.firstChild) {
        const card = make({ tabs: ["guide"] });
        guide.appendChild(card);
        this._cards.push(card);
        card.hass = this._hass;
      }
      grid.hidden = view === "guide";
      guide.hidden = view !== "guide";
      buttons.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === view)));
    };
    buttons.forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));
    show(this._view || "garden");
  }
}

if (!customElements.get("moestuin-panel")) {
  customElements.define("moestuin-panel", MoestuinPanel);
}
