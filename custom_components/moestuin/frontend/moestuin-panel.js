/*
 * Harvestino sidebar app: a full page with all parts of the Harvestino card.
 * Wide screens show everything at once; phones get one card with tabs.
 */

const PANEL_VERSION = "1.12.0";

// Parts that get the full width on a wide screen, next to the garden itself.
const FULL_VIEWS = ["plan", "activities", "raising", "notebook", "examples", "support", "microgreens", "guide", "weather"];

// Parts with a button at the top right, on every screen: the element of the button and its icon.
const BUTTONS = { faq: "mdi:frequently-asked-questions", preferences: "mdi:cog" };

// Every language in its own words, for the globe at the top right.
const LANGUAGES = { nl: "Nederlands", en: "English", fr: "Français", de: "Deutsch", it: "Italiano", pl: "Polski", pt: "Português", es: "Español", gl: "Galego" };

const NAMES = {
  nl: { garden: "Mijn tuin", plan: "Tuinplanner", activities: "Activiteiten", raising: "Voorzaaien", notebook: "Notitieboek", examples: "Voorbeeldtuinen", support: "Ondersteunende planten", microgreens: "Kiemgroenten", guide: "Encyclopedie", weather: "Weerhistorie", faq: "Veelgestelde vragen", preferences: "Voorkeuren", close: "Sluiten", language: "Taal", language_failed: "Opslaan is niet gelukt. Probeer het opnieuw." },
  en: { garden: "My garden", plan: "Garden planner", activities: "Activities", raising: "Sowing indoors", notebook: "Notebook", examples: "Example gardens", support: "Supporting plants", microgreens: "Microgreens", guide: "Plant guide", weather: "Weather history", faq: "Frequently asked questions", preferences: "Preferences", close: "Close", language: "Language", language_failed: "Saving did not work. Please try again." },
  fr: { garden: "Mon potager", plan: "Planificateur", activities: "Activités", raising: "Semis à l'abri", notebook: "Carnet", examples: "Potagers modèles", support: "Plantes compagnes", microgreens: "Micropousses", guide: "Encyclopédie", weather: "Historique météo", faq: "Questions fréquentes", preferences: "Préférences", close: "Fermer", language: "Langue", language_failed: "L'enregistrement a échoué. Veuillez réessayer." },
  de: { garden: "Mein Garten", plan: "Gartenplaner", activities: "Aktivitäten", raising: "Vorziehen", notebook: "Notizbuch", examples: "Beispielgärten", support: "Helferpflanzen", microgreens: "Microgreens", guide: "Lexikon", weather: "Wetterrückblick", faq: "Häufige Fragen", preferences: "Einstellungen", close: "Schließen", language: "Sprache", language_failed: "Das Speichern hat nicht geklappt. Bitte versuche es noch einmal." },
  it: { garden: "Il mio orto", plan: "Pianificatore", activities: "Lavori", raising: "Semina al riparo", notebook: "Quaderno", examples: "Orti di esempio", support: "Piante alleate", microgreens: "Microgreens", guide: "Enciclopedia", weather: "Storico del meteo", faq: "Domande frequenti", preferences: "Preferenze", close: "Chiudi", language: "Lingua", language_failed: "Salvataggio non riuscito. Riprova." },
  pl: { garden: "Mój ogród", plan: "Planer ogrodu", activities: "Prace", raising: "Rozsada", notebook: "Notatnik", examples: "Przykładowe ogrody", support: "Rośliny pomocne", microgreens: "Mikroliście", guide: "Encyklopedia", weather: "Historia pogody", faq: "Częste pytania", preferences: "Ustawienia", close: "Zamknij", language: "Język", language_failed: "Nie udało się zapisać. Spróbuj ponownie." },
  pt: { garden: "A minha horta", plan: "Planeador", activities: "Trabalhos", raising: "Sementeira protegida", notebook: "Caderno", examples: "Hortas de exemplo", support: "Plantas companheiras", microgreens: "Microverdes", guide: "Enciclopédia", weather: "Histórico do tempo", faq: "Perguntas frequentes", preferences: "Preferências", close: "Fechar", language: "Língua", language_failed: "Não foi possível guardar. Tente de novo." },
  es: { garden: "Mi huerto", plan: "Plano del huerto", activities: "Labores", raising: "Semilleros", notebook: "Cuaderno", examples: "Huertos de ejemplo", support: "Plantas auxiliares", microgreens: "Microbrotes", guide: "Guía de plantas", weather: "Historial del tiempo", faq: "Preguntas frecuentes", preferences: "Preferencias", close: "Cerrar", language: "Idioma", language_failed: "No se ha podido guardar. Inténtalo de nuevo." },
  gl: { garden: "A miña horta", plan: "Plano da horta", activities: "Labores", raising: "Sementeiros", notebook: "Caderno", examples: "Hortas de exemplo", support: "Plantas auxiliares", microgreens: "Microbrotes", guide: "Guía de plantas", weather: "Historial do tempo", faq: "Preguntas frecuentes", preferences: "Preferencias", close: "Pechar", language: "Idioma", language_failed: "Non se puido gardar. Téntao de novo." },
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
    // From the bottom of the page: report a problem.
    this._onReport = () => {
      this._showButtonPage("faq");
      this.shadowRoot.getElementById("faq").firstChild.reportProblem();
    };
    this.addEventListener("moestuin-report", this._onReport);
    this._onResize = () => this._update();
    window.addEventListener("resize", this._onResize);
  }

  disconnectedCallback() {
    this._showLanguages?.(false);
    window.removeEventListener("resize", this._onResize);
    this.removeEventListener("moestuin-open-preferences", this._onPreferences);
    this.removeEventListener("moestuin-report", this._onReport);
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
      this._updateLanguages();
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
        .world { position: relative; }
        .buttons .world > button[aria-expanded="true"] { background: rgba(255,255,255,0.2); }
        .tongues {
          position: absolute; top: calc(100% + 8px); right: 0; width: 200px; box-sizing: border-box; padding: 8px;
          max-height: calc(100vh - 90px); overflow-y: auto; border-radius: 16px; font-size: 16px; font-weight: 500;
          background: var(--card-background-color, #fff); color: var(--primary-text-color, #2b2b22); box-shadow: 0 8px 30px rgba(0,0,0,0.3);
        }
        .buttons .tongues button { width: 100%; justify-content: flex-start; padding: 0 14px; border-radius: 10px; font: inherit; color: inherit; }
        .buttons .tongues button:hover { background: rgba(120,150,90,0.18); }
        .buttons .tongues button:focus-visible { outline-color: #3f8f4a; }
        .buttons .tongues button[aria-pressed="true"] { background: #2f6f38; color: #fff; }
        .buttons .tongues button:disabled { cursor: default; }
        .buttons .tongues button:disabled:not([aria-pressed="true"]) { opacity: 0.5; }
        .tongues p { margin: 6px 14px; font-size: 14px; }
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
          <button role="tab" data-view="raising">${words.raising}</button>
          <button role="tab" data-view="notebook">${words.notebook}</button>
          <button role="tab" data-view="examples">${words.examples}</button>
          <button role="tab" data-view="support">${words.support}</button>
          <button role="tab" data-view="microgreens">${words.microgreens}</button>
          <button role="tab" data-view="guide">${words.guide}</button>
          <button role="tab" data-view="weather">${words.weather}</button>
        </div>` : ""}
        <div class="buttons">${Object.keys(BUTTONS).map((page) => `${page === "preferences" ? this._languageMenu() : ""}<button data-page="${page}"><ha-icon></ha-icon></button>`).join("")}</div>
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
    this._wireLanguages();
    this.toggleAttribute("dark", Boolean(this._hass.themes?.darkMode));
  }

  // The globe next to the preferences. The language is one setting for everybody, so only an administrator can change it.
  _languageMenu() {
    if (!this._hass.user?.is_admin) return "";
    return `<div class="world"><button id="globe" aria-expanded="false"><ha-icon icon="mdi:web"></ha-icon></button>
      <div class="tongues" role="group" hidden>${Object.entries(LANGUAGES).map(([id, name]) => `<button lang="${id}">${name}</button>`).join("")}<p role="alert" hidden></p></div></div>`;
  }

  _wireLanguages() {
    if (!this._hass.user?.is_admin) return;
    const globe = this.shadowRoot.getElementById("globe");
    const menu = this.shadowRoot.querySelector(".tongues");
    const failed = menu.querySelector("p");
    const outside = (ev) => {
      if (!ev.composedPath().includes(globe.parentNode)) this._showLanguages(false);
    };
    const key = (ev) => {
      if (ev.key !== "Escape") return;
      this._showLanguages(false);
      globe.focus();
    };
    this._showLanguages?.(false); // of the layout before this one
    this._showLanguages = (open) => {
      menu.hidden = !open;
      failed.hidden = true;
      globe.setAttribute("aria-expanded", String(open));
      for (const [type, listener] of [["pointerdown", outside], ["focusin", outside], ["keydown", key]]) {
        if (open) document.addEventListener(type, listener);
        else document.removeEventListener(type, listener);
      }
      if (open) menu.querySelector('[aria-pressed="true"]')?.focus();
    };
    globe.addEventListener("click", () => this._showLanguages(menu.hidden));
    menu.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => this._chooseLanguage(button.lang)));
    this._updateLanguages();
  }

  _updateLanguages(chosen = this._language) {
    const globe = this.shadowRoot.getElementById("globe");
    if (!globe) return;
    const label = `${this._words.language}: ${LANGUAGES[chosen] || LANGUAGES.en}`;
    globe.title = label;
    globe.setAttribute("aria-label", label);
    const menu = this.shadowRoot.querySelector(".tongues");
    menu.setAttribute("aria-label", this._words.language);
    menu.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.lang === chosen));
      button.disabled = Boolean(this._savingLanguage);
    });
  }

  // Harvestino starts again in the new language; that takes a moment.
  async _chooseLanguage(language) {
    if (language === this._language) return this._showLanguages(false);
    this._savingLanguage = true;
    this._updateLanguages(language);
    let saved = true;
    try {
      await this._hass.connection.sendMessagePromise({ type: "moestuin/preferences/save", changes: { language } });
      this._lastLanguage = language;
    } catch (err) {
      console.error("Harvestino: could not save the language", err);
      saved = false;
    }
    this._savingLanguage = false;
    this._updateLanguages(saved ? language : undefined);
    if (saved) return this._showLanguages(false);
    const failed = this.shadowRoot.querySelector(".tongues p");
    failed.textContent = this._words.language_failed;
    failed.hidden = false;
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
