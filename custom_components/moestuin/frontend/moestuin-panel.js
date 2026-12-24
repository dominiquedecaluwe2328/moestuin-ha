/*
 * Moestuin sidebar app: a full page with all parts of the Moestuin card.
 * Wide screens show everything at once; phones get one card with tabs.
 */

const PANEL_VERSION = "0.25.0";

const loadCard = () =>
  customElements.get("moestuin-card")
    ? Promise.resolve()
    : import(new URL(`./moestuin-card.js?v=${PANEL_VERSION}`, import.meta.url).href);

const loadWizard = () =>
  customElements.get("moestuin-wizard")
    ? Promise.resolve()
    : import(new URL(`./moestuin-wizard.js?v=${PANEL_VERSION}`, import.meta.url).href);

class MoestuinPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    // Without this the element has no width before the first build, and wide screens start narrow.
    this.shadowRoot.innerHTML = "<style>:host { display: block; }</style>";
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
    Promise.all([loadCard(), loadWizard()]).then(() => this._update());
    this._onResize = () => this._update();
    window.addEventListener("resize", this._onResize);
  }

  disconnectedCallback() {
    window.removeEventListener("resize", this._onResize);
  }

  _update() {
    if (!this._hass || !customElements.get("moestuin-card") || !customElements.get("moestuin-wizard")) return;
    const wide = !this._narrow && this.offsetWidth > 900;
    const layout = wide ? "wide" : "narrow";
    if (layout !== this._layout) {
      this._layout = layout;
      this._build(wide);
    }
    for (const card of this._cards) card.hass = this._hass;
    this._updateWizard();
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) {
      menu.hass = this._hass;
      menu.narrow = this._narrow;
    }
  }

  // The setup wizard takes the whole page. One wizard for every layout, so resizing keeps the answers.
  _updateWizard() {
    if (!this._wizard) {
      this._wizard = document.createElement("moestuin-wizard");
      this._wizard.addEventListener("moestuin-wizard-closed", (ev) => {
        if (ev.detail.finished && this._layout === "narrow") this._cards[0].showTab("garden");
        this._update();
      });
      this.shadowRoot.addEventListener("moestuin-wizard-open", () => {
        this._wizard.open();
        this._update();
      });
    }
    const id = Object.values(this._hass.entities || {}).find((e) => e.platform === "moestuin" && e.translation_key === "garden")?.entity_id;
    const show = this._wizard.visible(this._hass.states[id]);
    const slot = this.shadowRoot.getElementById("wizard");
    if (show) {
      this._wizard.hass = this._hass;
      if (this._wizard.parentNode !== slot) slot.appendChild(this._wizard);
    }
    slot.hidden = !show;
    this.shadowRoot.querySelector(".grid").hidden = show;
  }

  _build(wide) {
    const title = this._panel?.title || "Moestuin";
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; height: 100%; background: #f3eedf; overflow-y: auto; }
        :host([dark]) { background: #1a1813; }
        .toolbar {
          display: flex; align-items: center; gap: 4px; height: var(--header-height, 56px);
          padding: 0 12px; background: linear-gradient(90deg, #2f6f38, #3f8f4a); color: #fff; font-size: 20px; font-weight: 500;
          position: sticky; top: 0; z-index: 2;
        }
        .content { padding: 16px; max-width: 1400px; margin: 0 auto; box-sizing: border-box; }
        .grid { display: grid; gap: 16px; }
        [hidden] { display: none !important; }
        #wizard { padding: 8px 0 24px; }
        .grid.wide { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); align-items: start; }
        .col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
      </style>
      <div class="toolbar"><ha-menu-button></ha-menu-button><span>${title}</span></div>
      <div class="content"><div id="wizard" hidden></div><div class="grid ${wide ? "wide" : ""}">
        ${wide ? `<div class="col" id="left"></div><div class="col" id="right"></div>` : `<div class="col" id="left"></div>`}
      </div></div>`;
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
          [right, make({ tabs: ["garden"], wizard: false })],
          [right, make({ tabs: ["plan"] })],
          [right, make({ tabs: ["yearplan"] })],
          [right, make({ tabs: ["health"] })],
          [right, make({ tabs: ["calendar"] })],
        ].map(([col, card]) => (col.appendChild(card), card))
      : [left.appendChild(make({ wizard: false }))];
    this.toggleAttribute("dark", Boolean(this._hass.themes?.darkMode));
  }
}

if (!customElements.get("moestuin-panel")) {
  customElements.define("moestuin-panel", MoestuinPanel);
}
