/*
 * Harvestino sidebar app: a full page with all parts of the Harvestino card.
 * Wide screens show everything at once; phones get one card with tabs.
 */

const PANEL_VERSION = "0.88.0";

// Parts that get the full width on a wide screen, next to the garden itself.
const FULL_VIEWS = ["plan", "activities", "notebook", "examples", "support", "microgreens", "guide", "weather"];

// Parts with a button at the top right, on every screen: the element of the button and its icon.
const BUTTONS = { faq: "mdi:frequently-asked-questions", preferences: "mdi:cog" };

const NAMES = {
  nl: { garden: "Mijn tuin", plan: "Tuinplanner", activities: "Activiteiten", notebook: "Notitieboek", examples: "Voorbeeldtuinen", support: "Ondersteunende planten", microgreens: "Kiemgroenten", guide: "Encyclopedie", weather: "Weerhistorie", faq: "Veelgestelde vragen", preferences: "Voorkeuren", close: "Sluiten" },
  en: { garden: "My garden", plan: "Garden planner", activities: "Activities", notebook: "Notebook", examples: "Example gardens", support: "Supporting plants", microgreens: "Microgreens", guide: "Plant guide", weather: "Weather history", faq: "Frequently asked questions", preferences: "Preferences", close: "Close" },
  fr: { garden: "Mon potager", plan: "Planificateur", activities: "Activités", notebook: "Carnet", examples: "Potagers modèles", support: "Plantes compagnes", microgreens: "Micropousses", guide: "Encyclopédie", weather: "Historique météo", faq: "Questions fréquentes", preferences: "Préférences", close: "Fermer" },
  de: { garden: "Mein Garten", plan: "Gartenplaner", activities: "Aktivitäten", notebook: "Notizbuch", examples: "Beispielgärten", support: "Helferpflanzen", microgreens: "Microgreens", guide: "Lexikon", weather: "Wetterrückblick", faq: "Häufige Fragen", preferences: "Einstellungen", close: "Schließen" },
  it: { garden: "Il mio orto", plan: "Pianificatore", activities: "Lavori", notebook: "Quaderno", examples: "Orti di esempio", support: "Piante alleate", microgreens: "Microgreens", guide: "Enciclopedia", weather: "Storico del meteo", faq: "Domande frequenti", preferences: "Preferenze", close: "Chiudi" },
  pl: { garden: "Mój ogród", plan: "Planer ogrodu", activities: "Prace", notebook: "Notatnik", examples: "Przykładowe ogrody", support: "Rośliny pomocne", microgreens: "Mikroliście", guide: "Encyklopedia", weather: "Historia pogody", faq: "Częste pytania", preferences: "Ustawienia", close: "Zamknij" },
  pt: { garden: "A minha horta", plan: "Planeador", activities: "Trabalhos", notebook: "Caderno", examples: "Hortas de exemplo", support: "Plantas companheiras", microgreens: "Microverdes", guide: "Enciclopédia", weather: "Histórico do tempo", faq: "Perguntas frequentes", preferences: "Preferências", close: "Fechar" },
  es: { garden: "Mi huerto", plan: "Plano del huerto", activities: "Labores", notebook: "Cuaderno", examples: "Huertos de ejemplo", support: "Plantas auxiliares", microgreens: "Microbrotes", guide: "Guía de plantas", weather: "Historial del tiempo", faq: "Preguntas frecuentes", preferences: "Preferencias", close: "Cerrar" },
  gl: { garden: "A miña horta", plan: "Plano da horta", activities: "Labores", notebook: "Caderno", examples: "Hortas de exemplo", support: "Plantas auxiliares", microgreens: "Microbrotes", guide: "Guía de plantas", weather: "Historial do tempo", faq: "Preguntas frecuentes", preferences: "Preferencias", close: "Pechar" },
};

const loadCard = () =>
  customElements.get("moestuin-card")
    ? Promise.resolve()
    : import(new URL(`./moestuin-card.js?v=${PANEL_VERSION}`, import.meta.url).href);

const loadWizard = () =>
  customElements.get("moestuin-wizard")
    ? Promise.resolve()
    : import(new URL(`./moestuin-wizard.js?v=${PANEL_VERSION}`, import.meta.url).href);

const loadAd = () => import(new URL(`./moestuin-ad.js?v=${PANEL_VERSION}`, import.meta.url).href);
const loadKofi = () => import(new URL(`./moestuin-kofi.js?v=${PANEL_VERSION}`, import.meta.url).href);

class MoestuinPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    // Without this the element has no width before the first build, and wide screens start narrow.
    this.shadowRoot.innerHTML = "<style>:host { display: block; }</style>";
    this._cards = [];
    this._layout = null;
  }

  // The choices of the user, from the garden sensor; kept while that is away for a moment.
  get _language() {
    const garden = Object.values(this._hass.entities || {}).find((e) => e.platform === "moestuin" && e.translation_key === "garden");
    const chosen = this._hass.states?.[garden?.entity_id]?.attributes.preferences?.language;
    if (chosen) this._lastLanguage = chosen;
    return (this._lastLanguage || this._hass.locale?.language || this._hass.language || "nl").slice(0, 2);
  }

  get _words() {
    return NAMES[this._language] || NAMES.en;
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
    loadAd().catch((err) => console.debug("Harvestino: no advertisement", err));
    loadKofi().catch((err) => console.debug("Harvestino: no Ko-fi button", err));
    // From the weather history: change the location.
    this._onPreferences = (ev) => {
      ev.preventDefault();
      this._showButtonPage("preferences");
      this.scrollTop = 0;
    };
    this.addEventListener("moestuin-open-preferences", this._onPreferences);
    this._onResize = () => this._update();
    window.addEventListener("resize", this._onResize);
  }

  disconnectedCallback() {
    window.removeEventListener("resize", this._onResize);
    this.removeEventListener("moestuin-open-preferences", this._onPreferences);
  }

  _update() {
    if (!this._hass || !customElements.get("moestuin-card") || !customElements.get("moestuin-wizard")) return;
    const wide = !this._narrow && this.offsetWidth > 900;
    const layout = wide ? "wide" : "narrow";
    if (layout !== this._layout) {
      this._layout = layout;
      this._build(wide);
      this._shownLanguage = this._language;
    } else if (this._shownLanguage !== this._language) {
      // Only the names: building again would throw away what someone is doing.
      this._shownLanguage = this._language;
      this.shadowRoot.querySelectorAll("[data-view]").forEach((b) => (b.textContent = this._words[b.dataset.view]));
      this._updateButtons();
    }
    for (const card of this._cards) card.hass = this._hass;
    this._updateWizard();
    this._updateAd();
    this._updateKofi();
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
    const { user } = this._hass;
    // Someone who can only look has nothing to set up, see moestuin-card.js.
    const looking = user && !user.is_admin && this._hass.states[id]?.attributes.viewers?.includes(user.id);
    const show = !looking && this._wizard.visible(this._hass.states[id]);
    const slot = this.shadowRoot.getElementById("wizard");
    if (show) {
      this._wizard.language = this._language;
      this._wizard.hass = this._hass;
      if (this._wizard.parentNode !== slot) slot.appendChild(this._wizard);
    }
    // The planner, activities, notebook, example gardens, supporting plants, microgreens, encyclopedia and weather history also work while the garden is still empty.
    const full = this._view in BUTTONS || (this._layout === "wide" && FULL_VIEWS.includes(this._view));
    slot.hidden = !show || full;
    this.shadowRoot.querySelector(".grid").hidden = show || full;
    this.shadowRoot.querySelector("moestuin-ad").hidden = show || full;
  }

  // At the bottom of every page, but not during the setup wizard (moestuin-kofi.js).
  _updateKofi() {
    const kofi = this.shadowRoot.querySelector("moestuin-kofi");
    kofi.hidden = !this.shadowRoot.getElementById("wizard").hidden;
    kofi.context = { language: this._language, dark: Boolean(this._hass.themes?.darkMode) };
  }

  // Under the garden, only in the free version (moestuin-ad.js).
  _updateAd() {
    this.shadowRoot.querySelector("moestuin-ad").context = {
      hass: this._hass, language: this._language, dark: Boolean(this._hass.themes?.darkMode),
      garden: Object.values(this._hass.entities || {}).find((e) => e.platform === "moestuin" && e.translation_key === "garden")?.entity_id,
    };
  }

  _build(wide) {
    const title = this._panel?.title || "Harvestino";
    const words = this._words;
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; height: 100%; background: #f3eedf; overflow-y: auto; }
        :host([dark]) { background: #1a1813; }
        .toolbar {
          display: flex; align-items: center; gap: 4px; height: var(--header-height, 56px);
          padding: 0 12px; background: linear-gradient(90deg, #2f6f38, #3f8f4a); color: #fff; font-size: 20px; font-weight: 500;
          position: sticky; top: 0; z-index: 2;
        }
        .views { margin-left: 24px; display: flex; gap: 6px; min-width: 0; overflow-x: auto; }
        .views button {
          font: inherit; font-size: 15px; white-space: nowrap; color: #fff; background: rgba(255,255,255,0.16); border: none;
          border-radius: 999px; padding: 7px 16px; cursor: pointer;
        }
        .views button[aria-selected="true"] { background: #fff; color: #2f6f38; font-weight: 700; }
        .content { padding: 16px; max-width: 1400px; margin: 0 auto; box-sizing: border-box; }
        .grid { display: grid; gap: 16px; }
        .buttons { margin-left: auto; display: flex; flex: none; }
        .buttons button {
          width: 44px; height: 44px; flex: none; display: flex; align-items: center; justify-content: center;
          color: #fff; background: none; border: none; border-radius: 50%; cursor: pointer;
        }
        .buttons button:hover { background: rgba(255,255,255,0.16); }
        .buttons button:focus-visible { outline: 3px solid #fff; outline-offset: -3px; }
        [hidden] { display: none !important; }
        #wizard { padding: 8px 0 24px; }
        .grid.wide { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); align-items: start; }
        .col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
      </style>
      <div class="toolbar"><ha-menu-button></ha-menu-button><span>${title}</span>
        ${wide ? `<div class="views" role="tablist">
          <button role="tab" data-view="garden">${words.garden}</button>
          <button role="tab" data-view="plan">${words.plan}</button>
          <button role="tab" data-view="activities">${words.activities}</button>
          <button role="tab" data-view="notebook">${words.notebook}</button>
          <button role="tab" data-view="examples">${words.examples}</button>
          <button role="tab" data-view="support">${words.support}</button>
          <button role="tab" data-view="microgreens">${words.microgreens}</button>
          <button role="tab" data-view="guide">${words.guide}</button>
          <button role="tab" data-view="weather">${words.weather}</button>
        </div>` : ""}
        <div class="buttons">${Object.keys(BUTTONS).map((page) => `<button data-page="${page}"><ha-icon></ha-icon></button>`).join("")}</div>
      </div>
      <div class="content"><div id="wizard" hidden></div><div class="grid ${wide ? "wide" : ""}">
        ${wide ? `<div class="col" id="left"></div><div class="col" id="right"></div>` : `<div class="col" id="left"></div>`}
      </div><moestuin-ad></moestuin-ad>${wide ? FULL_VIEWS.map((view) => `<div id="${view}" hidden></div>`).join("") : ""}${Object.keys(BUTTONS).map((page) => `<div id="${page}" hidden></div>`).join("")}<moestuin-kofi></moestuin-kofi></div>`;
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
          [left, make({ tabs: ["month"], tour: "icon" })],
          [left, make({ tabs: ["agenda"], tour: "icon" })],
          [left, make({ tabs: ["seeds"], tour: "icon" })],
          [right, make({ tabs: ["garden"], wizard: false, tour: "icon" })],
          [right, make({ tabs: ["yearplan"], tour: "icon" })],
          [right, make({ tabs: ["health"], tour: "icon" })],
          [right, make({ tabs: ["calendar"], tour: "icon" })],
        ].map(([col, card]) => (col.appendChild(card), card))
      : [left.appendChild(make({ wizard: false, preferences: false }))];
    if (wide) this._wireViews(make);
    this._wireButtons(make);
    this.toggleAttribute("dark", Boolean(this._hass.themes?.darkMode));
  }

  // The questions and the preferences open with a button on every screen, and close again with it.
  _wireButtons(make) {
    // Without a page: back to where someone was.
    this._showButtonPage = (view) => {
      if (view && !(this._view in BUTTONS)) this._before = this._view;
      this._view = view || this._before;
      const page = view && this.shadowRoot.getElementById(view);
      if (page && !page.firstChild) {
        const card = make({ tabs: [view], wizard: false });
        page.appendChild(card);
        this._cards.push(card);
        card.hass = this._hass;
      }
      for (const id of Object.keys(BUTTONS)) this.shadowRoot.getElementById(id).hidden = id !== view;
      this._updateButtons();
      this._updateWizard();
    };
    this.shadowRoot.querySelectorAll("[data-page]").forEach((button) => button.addEventListener("click", () => {
      const open = this._view !== button.dataset.page;
      this._showButtonPage(open ? button.dataset.page : undefined);
      if (!open && this._layout === "wide") this._showView(this._view || "garden");
      this.scrollTop = 0;
    }));
    if (this._view in BUTTONS) this._showButtonPage(this._view);
    else this._updateButtons();
  }

  _updateButtons() {
    this.shadowRoot.querySelectorAll("[data-page]").forEach((button) => {
      const { page } = button.dataset;
      const label = page === this._view ? this._words.close : this._words[page];
      button.title = label;
      button.setAttribute("aria-label", label);
      button.querySelector("ha-icon").setAttribute("icon", page === this._view ? "mdi:close" : BUTTONS[page]);
    });
    if (!(this._view in BUTTONS)) return;
    for (const id of FULL_VIEWS) this.shadowRoot.getElementById(id)?.toggleAttribute("hidden", true);
    this.shadowRoot.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-selected", "false"));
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
      for (const id of Object.keys(BUTTONS)) this.shadowRoot.getElementById(id).hidden = true;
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
        this._updateButtons();
        this._updateWizard();
      })
    );
    this.shadowRoot.getElementById("examples").addEventListener("moestuin-examples-finished", () => {
      show("plan"); // the new beds are in the drawing
      this._updateWizard();
    });
    const content = this.shadowRoot.querySelector(".content");
    content.addEventListener("moestuin-plant-open", (ev) => this._openPlant(ev, show));
    content.addEventListener("moestuin-note-open", (ev) => {
      ev.preventDefault();
      show("notebook");
      this._updateWizard();
      this.shadowRoot.getElementById("notebook").firstChild.writeNote(ev.detail);
      this.scrollTop = 0;
    });
    content.addEventListener("moestuin-guide-back", () => {
      const back = this._back;
      if (!back) return;
      show(back.view);
      this._updateWizard();
      back.card.focusPlant(back.id);
    });
    this._showView = show;
    show(this._view in BUTTONS ? this._before || "garden" : this._view || "garden");
  }
}

if (!customElements.get("moestuin-panel")) {
  customElements.define("moestuin-panel", MoestuinPanel);
}
