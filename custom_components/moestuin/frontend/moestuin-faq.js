/*
 * Harvestino frequently asked questions, with a field to search them.
 * The questions are in faq/<language>.json; the website uses the same ones (npm run icons -w web there).
 * Used by moestuin-card.js, which keeps one element alive so what is open survives a redraw.
 */

const TEXTS = {
  nl: {
    search: "Zoek in de vragen", none: "Geen vraag gevonden. Probeer een ander woord.",
    loading: "Laden…", failed: "De vragen konden niet geladen worden.", retry: "Opnieuw proberen",
    more: "Staat je vraag er niet bij?", ask: "Stel hem op GitHub",
    groups: { start: "Beginnen", plants: "Planten en kalender", beds: "Bedden en tekening", weather: "Water en meldingen", about: "Je gegevens en Harvestino", trouble: "Als iets niet werkt" },
  },
  en: {
    search: "Search the questions", none: "No question found. Try another word.",
    loading: "Loading…", failed: "The questions could not be loaded.", retry: "Try again",
    more: "Is your question not here?", ask: "Ask it on GitHub",
    groups: { start: "Getting started", plants: "Plants and calendar", beds: "Beds and drawing", weather: "Water and notifications", about: "Your data and Harvestino", trouble: "When something doesn't work" },
  },
  fr: {
    search: "Chercher dans les questions", none: "Aucune question trouvée. Essayez un autre mot.",
    loading: "Chargement…", failed: "Les questions n'ont pas pu être chargées.", retry: "Réessayer",
    more: "Votre question n'y est pas ?", ask: "Posez-la sur GitHub",
    groups: { start: "Pour commencer", plants: "Plantes et calendrier", beds: "Planches et dessin", weather: "Eau et notifications", about: "Vos données et Harvestino", trouble: "Si quelque chose ne marche pas" },
  },
  de: {
    search: "Fragen durchsuchen", none: "Keine Frage gefunden. Versuch ein anderes Wort.",
    loading: "Wird geladen…", failed: "Die Fragen konnten nicht geladen werden.", retry: "Erneut versuchen",
    more: "Ist deine Frage nicht dabei?", ask: "Stell sie auf GitHub",
    groups: { start: "Erste Schritte", plants: "Pflanzen und Kalender", beds: "Beete und Zeichnung", weather: "Wasser und Mitteilungen", about: "Deine Daten und Harvestino", trouble: "Wenn etwas nicht geht" },
  },
  it: {
    search: "Cerca tra le domande", none: "Nessuna domanda trovata. Prova un'altra parola.",
    loading: "Caricamento…", failed: "Non è stato possibile caricare le domande.", retry: "Riprova",
    more: "La tua domanda non c'è?", ask: "Falla su GitHub",
    groups: { start: "Per cominciare", plants: "Piante e calendario", beds: "Aiuole e disegno", weather: "Acqua e notifiche", about: "I tuoi dati e Harvestino", trouble: "Se qualcosa non funziona" },
  },
  pl: {
    search: "Szukaj w pytaniach", none: "Nie znaleziono pytania. Spróbuj innego słowa.",
    loading: "Wczytywanie…", failed: "Nie udało się wczytać pytań.", retry: "Spróbuj ponownie",
    more: "Nie ma Twojego pytania?", ask: "Zadaj je na GitHubie",
    groups: { start: "Pierwsze kroki", plants: "Rośliny i kalendarz", beds: "Grządki i rysunek", weather: "Woda i powiadomienia", about: "Twoje dane i Harvestino", trouble: "Gdy coś nie działa" },
  },
  pt: {
    search: "Procurar nas perguntas", none: "Nenhuma pergunta encontrada. Tente outra palavra.",
    loading: "A carregar…", failed: "Não foi possível carregar as perguntas.", retry: "Tentar de novo",
    more: "A sua pergunta não está aqui?", ask: "Faça-a no GitHub",
    groups: { start: "Começar", plants: "Plantas e calendário", beds: "Canteiros e desenho", weather: "Água e notificações", about: "Os seus dados e o Harvestino", trouble: "Quando algo não funciona" },
  },
  es: {
    search: "Buscar en las preguntas", none: "No se ha encontrado ninguna pregunta. Prueba con otra palabra.",
    loading: "Cargando…", failed: "No se han podido cargar las preguntas.", retry: "Reintentar",
    more: "¿No está tu pregunta?", ask: "Hazla en GitHub",
    groups: { start: "Empezar", plants: "Plantas y calendario", beds: "Bancales y dibujo", weather: "Agua y avisos", about: "Tus datos y Harvestino", trouble: "Cuando algo no funciona" },
  },
  gl: {
    search: "Buscar nas preguntas", none: "Non se atopou ningunha pregunta. Proba con outra palabra.",
    loading: "Cargando…", failed: "Non se puideron cargar as preguntas.", retry: "Tentar de novo",
    more: "Non está a túa pregunta?", ask: "Faina en GitHub",
    groups: { start: "Comezar", plants: "Plantas e calendario", beds: "Bancais e debuxo", weather: "Auga e avisos", about: "Os teus datos e Harvestino", trouble: "Cando algo non funciona" },
  },
};

const GROUPS = {
  start: ["begin", "dashboard", "ai", "voice"],
  plants: ["times", "season", "where", "missing", "houseplants"],
  beds: ["many", "shape", "invisible", "ground"],
  weather: ["water", "sensor", "few", "none"],
  about: ["free", "privacy", "backup", "who", "languages", "name"],
  trouble: ["card_missing", "language_mix", "report"],
};

const ISSUES = "https://github.com/dominiquedecaluwe2328/moestuin-ha/issues";

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// "Café" is found with "cafe".
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").toLowerCase();
const link = (words, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${words}</a>`;
// An answer has paragraphs, and links written as [words](address).
const answer = (text) => text.split("\n").map((part) => `<p>${esc(part).replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, (_, words, url) => link(words, url))}</p>`).join("");

class MoestuinFaq extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._query = "";
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { language, dark }
  set context({ language, dark }) {
    this.toggleAttribute("dark", dark);
    const lang = TEXTS[language] ? language : "en";
    if (lang === this._lang) return;
    this._lang = lang;
    this._load();
  }

  get _t() {
    return TEXTS[this._lang];
  }

  async _load() {
    const lang = this._lang;
    this._frame(`<p>${esc(this._t.loading)}</p>`);
    try {
      const response = await fetch(new URL(`./faq/${lang}.json${new URL(import.meta.url).search}`, import.meta.url).href);
      if (!response.ok) throw new Error(`status ${response.status}`);
      const items = await response.json();
      if (lang !== this._lang) return; // another language was chosen meanwhile
      this._items = items;
      this._render();
    } catch (err) {
      console.error("Harvestino: could not load the questions", err);
      if (lang !== this._lang) return;
      this._frame(`<p>${esc(this._t.failed)}</p><button id="retry">${esc(this._t.retry)}</button>`);
      this.shadowRoot.querySelector("#retry").addEventListener("click", () => this._load());
    }
  }

  _frame(html) {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><section>${html}</section>`;
  }

  _render() {
    const t = this._t;
    this._frame(`
      <input id="query" type="search" autocomplete="off" placeholder="${esc(t.search)}" aria-label="${esc(t.search)}" value="${esc(this._query)}">
      <div id="list">${Object.entries(GROUPS).map(([group, ids]) => `<div class="group"><h4>${esc(t.groups[group])}</h4>
        ${ids.map((id) => `<details data-id="${id}"><summary>${esc(this._items[id][0])}</summary><div class="answer">${answer(this._items[id][1])}</div></details>`).join("")}</div>`).join("")}</div>
      <p id="none" role="status"></p>
      <p class="more">${esc(t.more)} ${link(esc(t.ask), ISSUES)}</p>`);
    this.shadowRoot.querySelector("#query").addEventListener("input", (ev) => {
      this._query = ev.target.value;
      this._filter();
    });
    this._filter();
  }

  _filter() {
    const words = plain(this._query).split(/\s+/).filter(Boolean);
    let count = 0;
    this.shadowRoot.querySelectorAll(".group").forEach((group) => {
      let shown = 0;
      group.querySelectorAll("details").forEach((el) => {
        const text = plain(this._items[el.dataset.id].join(" "));
        el.hidden = !words.every((word) => text.includes(word));
        shown += !el.hidden;
      });
      group.hidden = !shown;
      count += shown;
    });
    this.shadowRoot.querySelector("#none").textContent = count ? "" : this._t.none;
  }
}

const STYLES = `
  :host { display: block; --surface: #fff; --inner: #f7f4ea; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --line: rgba(120,130,100,0.45); }
  :host([dark]) { --surface: #2a2e23; --inner: #22261c; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  section { color: var(--text); background: var(--surface); border-radius: 18px; padding: 16px 18px 20px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); line-height: 1.5; }
  h4, p { margin: 0; }
  h4 { font-size: 1rem; margin: 22px 0 8px; color: var(--green-dark); }
  input { font: inherit; color: inherit; width: 100%; max-width: 460px; min-height: 44px; padding: 8px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--inner); }
  input::placeholder { color: var(--muted); opacity: 1; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  details { background: var(--inner); border-radius: 14px; max-width: 860px; }
  details + details { margin-top: 8px; }
  summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; padding: 10px 16px; font-weight: 700; cursor: pointer; list-style: none; border-radius: 14px; }
  summary::-webkit-details-marker { display: none; }
  summary::after { content: ""; flex: none; width: 8px; height: 8px; margin: -4px 4px 0 0; border: solid var(--green-dark); border-width: 0 2px 2px 0; transform: rotate(45deg); }
  details[open] summary::after { margin-top: 4px; transform: rotate(225deg); }
  .answer { padding: 0 16px 14px; max-width: 70ch; }
  .answer p + p { margin-top: 10px; }
  a { color: var(--green-dark); font-weight: 700; }
  button { font: inherit; font-weight: 700; min-height: 44px; margin-top: 10px; padding: 8px 16px; border: none; border-radius: 12px; cursor: pointer; background: var(--inner); color: var(--green-dark); }
  #none:not(:empty) { margin-top: 18px; }
  .more { margin-top: 22px; }
`;

if (!customElements.get("moestuin-faq")) customElements.define("moestuin-faq", MoestuinFaq);
