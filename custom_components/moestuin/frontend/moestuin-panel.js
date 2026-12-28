/*
 * Harvestino sidebar app: a full page with all parts of the Harvestino card.
 * Wide screens show everything at once; phones get one card with tabs.
 */

const PANEL_VERSION = "0.52.0";

// Parts that get the full width on a wide screen, next to the garden itself.
const FULL_VIEWS = ["activities", "examples", "microgreens", "guide", "weather"];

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
      this.shadowRoot.addEventListener("moestuin-wizard-open", (ev) => {
        ev.preventDefault(); // the card does not need to show the wizard itself
        this._wizard.open();
        this._update();
        this._wizard.scrollIntoView({ block: "center" });
      });
    }
    const id = Object.values(this._hass.entities || {}).find((e) => e.platform === "moestuin" && e.translation_key === "garden")?.entity_id;
    const show = this._wizard.visible(this._hass.states[id]);
    const slot = this.shadowRoot.getElementById("wizard");
    if (show) {
      this._wizard.hass = this._hass;
      if (this._wizard.parentNode !== slot) slot.appendChild(this._wizard);
    }
    // The activities, example gardens, microgreens, encyclopedia and weather history also work while the garden is still empty.
    const full = this._layout === "wide" && FULL_VIEWS.includes(this._view);
    slot.hidden = !show || full;
    this.shadowRoot.querySelector(".grid").hidden = show || full;
  }

  _build(wide) {
    const title = this._panel?.title || "Harvestino";
    const lang = (this._hass.locale?.language || this._hass.language || "nl").slice(0, 2);
    const names = {
      nl: { garden: "Mijn tuin", activities: "Activiteiten", examples: "Voorbeeldtuinen", microgreens: "Kiemgroenten", guide: "Encyclopedie", weather: "Weerhistorie" },
      en: { garden: "My garden", activities: "Activities", examples: "Example gardens", microgreens: "Microgreens", guide: "Plant guide", weather: "Weather history" },
      fr: { garden: "Mon potager", activities: "Activités", examples: "Potagers modèles", microgreens: "Micropousses", guide: "Encyclopédie", weather: "Historique météo" },
      de: { garden: "Mein Garten", activities: "Aktivitäten", examples: "Beispielgärten", microgreens: "Microgreens", guide: "Lexikon", weather: "Wetterrückblick" },
    };
    const words = names[lang] || names.en;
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
        .content { padding: 16px; max-width: 1400px; margin: 0 auto; box-sizing: border-box; }
        .grid { display: grid; gap: 16px; }
        [hidden] { display: none !important; }
        #wizard { padding: 8px 0 24px; }
        .grid.wide { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); align-items: start; }
        .col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
      </style>
      <div class="toolbar"><ha-menu-button></ha-menu-button><span>${title}</span>
        ${wide ? `<div class="views" role="tablist">
          <button role="tab" data-view="garden">${words.garden}</button>
          <button role="tab" data-view="activities">${words.activities}</button>
          <button role="tab" data-view="examples">${words.examples}</button>
          <button role="tab" data-view="microgreens">${words.microgreens}</button>
          <button role="tab" data-view="guide">${words.guide}</button>
          <button role="tab" data-view="weather">${words.weather}</button>
        </div>` : ""}
      </div>
      <div class="content"><div id="wizard" hidden></div><div class="grid ${wide ? "wide" : ""}">
        ${wide ? `<div class="col" id="left"></div><div class="col" id="right"></div>` : `<div class="col" id="left"></div>`}
      </div>${wide ? FULL_VIEWS.map((view) => `<div id="${view}" hidden></div>`).join("") : ""}</div>`;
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
    if (wide) this._wireViews(make);
    this.toggleAttribute("dark", Boolean(this._hass.themes?.darkMode));
  }

  // A plant that was tapped in one of the cards opens on the encyclopedia page.
  _openPlant(ev, show) {
    ev.preventDefault();
    const back = { view: this._view, id: ev.detail.id, card: ev.composedPath().find((el) => el.localName === "moestuin-card") };
    show("guide");
    this._updateWizard();
    this.shadowRoot.getElementById("guide").firstChild.showPlant(back.id);
    this._back = back;
  }

  // Wide screens: switch between the garden and the parts that get the full width.
  _wireViews(make) {
    const buttons = [...this.shadowRoot.querySelectorAll("[data-view]")];
    const show = (view) => {
      this._view = view;
      this._back = null;
      const page = FULL_VIEWS.includes(view) && this.shadowRoot.getElementById(view);
      if (page && !page.firstChild) {
        const card = make({ tabs: [view], wizard: false });
        page.appendChild(card);
        this._cards.push(card);
        card.hass = this._hass;
      }
      for (const id of FULL_VIEWS) this.shadowRoot.getElementById(id).hidden = view !== id;
      buttons.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === view)));
    };
    buttons.forEach((b) =>
      b.addEventListener("click", () => {
        show(b.dataset.view);
        this._updateWizard();
      })
    );
    this.shadowRoot.getElementById("examples").addEventListener("moestuin-examples-finished", () => {
      show("garden");
      this._updateWizard();
    });
    const content = this.shadowRoot.querySelector(".content");
    content.addEventListener("moestuin-plant-open", (ev) => this._openPlant(ev, show));
    content.addEventListener("moestuin-guide-back", () => {
      const back = this._back;
      if (!back) return;
      show(back.view);
      this._updateWizard();
      back.card.focusPlant(back.id);
    });
    show(this._view || "garden");
  }
}

if (!customElements.get("moestuin-panel")) {
  customElements.define("moestuin-panel", MoestuinPanel);
}
