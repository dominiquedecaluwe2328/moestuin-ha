/*
 * Harvestino frequently asked questions, with a field to search them.
 * The questions are in faq/<language>.json; the website uses the same ones (npm run icons -w web there).
 * Under the questions is a contact form with a small link to GitHub, as soon as our server accepts messages (contact.py).
 * Until then there is only the link.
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

// The contact form. It only shows when our server answers, see contact.py.
const FORM = {
  nl: {
    title: "Stuur ons een bericht", lead: "Heb je een vraag of een idee, of werkt er iets niet? Laat het ons weten.",
    topic: "Waar gaat het over?", topics: { question: "Een vraag", idea: "Een idee", problem: "Er werkt iets niet", other: "Iets anders" },
    message: "Je bericht", email: "Je e-mailadres, als je antwoord wilt",
    privacy: "Alleen wat je hier invult gaat naar Harvestino, met je taal en het versienummer. Niets over je tuin of je huis. We bewaren het hooguit een jaar.",
    send: "Versturen", busy: "Bezig…", sent: "Bedankt, je bericht is verstuurd.", again: "Nog een bericht sturen",
    too_many: "Je hebt net al een paar berichten gestuurd. Probeer het over een uur nog eens.", bad_email: "Dit lijkt geen e-mailadres. Kijk het nog even na.",
    cannot_connect: "Versturen is niet gelukt. Controleer je internet en probeer het nog eens.",
    github: "Ken je GitHub? Dan kun je het [daar ook melden](U). Iedereen kan daar meelezen.",
  },
  en: {
    title: "Send us a message", lead: "Do you have a question or an idea, or is something not working? Let us know.",
    topic: "What is it about?", topics: { question: "A question", idea: "An idea", problem: "Something is not working", other: "Something else" },
    message: "Your message", email: "Your email address, if you want a reply",
    privacy: "Only what you fill in here goes to Harvestino, with your language and the version number. Nothing about your garden or your home. We keep it for at most a year.",
    send: "Send", busy: "Working…", sent: "Thank you, your message has been sent.", again: "Send another message",
    too_many: "You have just sent a few messages. Try again in an hour.", bad_email: "This does not look like an email address. Please check it.",
    cannot_connect: "Your message could not be sent. Check your internet and try again.",
    github: "Do you use GitHub? You can [report it there too](U). Everyone can read along there.",
  },
  fr: {
    title: "Envoyez-nous un message", lead: "Une question, une idée, ou quelque chose ne marche pas ? Dites-le-nous.",
    topic: "De quoi s'agit-il ?", topics: { question: "Une question", idea: "Une idée", problem: "Quelque chose ne marche pas", other: "Autre chose" },
    message: "Votre message", email: "Votre adresse e-mail, si vous souhaitez une réponse",
    privacy: "Seul ce que vous écrivez ici est envoyé à Harvestino, avec votre langue et le numéro de version. Rien sur votre potager ni votre maison. Nous le gardons un an au maximum.",
    send: "Envoyer", busy: "Un instant…", sent: "Merci, votre message est envoyé.", again: "Envoyer un autre message",
    too_many: "Vous venez d'envoyer plusieurs messages. Réessayez dans une heure.", bad_email: "Cela ne ressemble pas à une adresse e-mail. Vérifiez-la.",
    cannot_connect: "L'envoi n'a pas réussi. Vérifiez votre connexion et réessayez.",
    github: "Vous utilisez GitHub ? Vous pouvez [aussi le signaler là-bas](U). Tout le monde peut y lire votre message.",
  },
  de: {
    title: "Schreib uns eine Nachricht", lead: "Hast du eine Frage oder eine Idee, oder geht etwas nicht? Schreib uns.",
    topic: "Worum geht es?", topics: { question: "Eine Frage", idea: "Eine Idee", problem: "Etwas geht nicht", other: "Etwas anderes" },
    message: "Deine Nachricht", email: "Deine E-Mail-Adresse, wenn du eine Antwort möchtest",
    privacy: "Nur was du hier eingibst, geht an Harvestino, mit deiner Sprache und der Versionsnummer. Nichts über deinen Garten oder dein Zuhause. Wir bewahren es höchstens ein Jahr auf.",
    send: "Senden", busy: "Moment…", sent: "Danke, deine Nachricht ist verschickt.", again: "Noch eine Nachricht senden",
    too_many: "Du hast gerade schon mehrere Nachrichten geschickt. Versuch es in einer Stunde noch einmal.", bad_email: "Das sieht nicht nach einer E-Mail-Adresse aus. Schau noch einmal nach.",
    cannot_connect: "Das Senden hat nicht geklappt. Prüf dein Internet und versuch es noch einmal.",
    github: "Nutzt du GitHub? Dann kannst du es [auch dort melden](U). Alle können dort mitlesen.",
  },
  it: {
    title: "Mandaci un messaggio", lead: "Hai una domanda o un'idea, o qualcosa non funziona? Faccelo sapere.",
    topic: "Di che cosa si tratta?", topics: { question: "Una domanda", idea: "Un'idea", problem: "Qualcosa non funziona", other: "Altro" },
    message: "Il tuo messaggio", email: "Il tuo indirizzo e-mail, se vuoi una risposta",
    privacy: "A Harvestino arriva solo quello che scrivi qui, con la lingua e il numero di versione. Niente sul tuo orto o sulla tua casa. Lo conserviamo al massimo per un anno.",
    send: "Invia", busy: "Un attimo…", sent: "Grazie, il tuo messaggio è stato inviato.", again: "Invia un altro messaggio",
    too_many: "Hai appena inviato alcuni messaggi. Riprova tra un'ora.", bad_email: "Non sembra un indirizzo e-mail. Ricontrollalo.",
    cannot_connect: "L'invio non è riuscito. Controlla la connessione e riprova.",
    github: "Usi GitHub? Puoi [segnalarlo anche lì](U). Lì tutti possono leggere.",
  },
  pl: {
    title: "Napisz do nas", lead: "Masz pytanie lub pomysł albo coś nie działa? Daj nam znać.",
    topic: "Czego to dotyczy?", topics: { question: "Pytanie", idea: "Pomysł", problem: "Coś nie działa", other: "Coś innego" },
    message: "Twoja wiadomość", email: "Twój adres e-mail, jeśli chcesz dostać odpowiedź",
    privacy: "Do Harvestino trafia tylko to, co tu wpiszesz, z językiem i numerem wersji. Nic o Twoim ogrodzie ani domu. Przechowujemy to najwyżej rok.",
    send: "Wyślij", busy: "Chwila…", sent: "Dziękujemy, wiadomość została wysłana.", again: "Wyślij kolejną wiadomość",
    too_many: "Przed chwilą wysłano już kilka wiadomości. Spróbuj ponownie za godzinę.", bad_email: "To nie wygląda na adres e-mail. Sprawdź go.",
    cannot_connect: "Nie udało się wysłać. Sprawdź internet i spróbuj ponownie.",
    github: "Korzystasz z GitHuba? Możesz [zgłosić to także tam](U). Tam każdy może to przeczytać.",
  },
  pt: {
    title: "Envie-nos uma mensagem", lead: "Tem uma pergunta ou uma ideia, ou algo não funciona? Diga-nos.",
    topic: "De que se trata?", topics: { question: "Uma pergunta", idea: "Uma ideia", problem: "Algo não funciona", other: "Outra coisa" },
    message: "A sua mensagem", email: "O seu e-mail, se quiser uma resposta",
    privacy: "Só o que escrever aqui segue para o Harvestino, com o idioma e o número da versão. Nada sobre a sua horta ou a sua casa. Guardamos no máximo um ano.",
    send: "Enviar", busy: "Um momento…", sent: "Obrigado, a sua mensagem foi enviada.", again: "Enviar outra mensagem",
    too_many: "Acabou de enviar algumas mensagens. Tente de novo dentro de uma hora.", bad_email: "Isto não parece um endereço de e-mail. Verifique-o.",
    cannot_connect: "Não foi possível enviar. Verifique a internet e tente de novo.",
    github: "Usa o GitHub? Pode [comunicá-lo também lá](U). Lá, qualquer pessoa pode ler.",
  },
  es: {
    title: "Envíanos un mensaje", lead: "¿Tienes una pregunta o una idea, o algo no funciona? Cuéntanoslo.",
    topic: "¿De qué se trata?", topics: { question: "Una pregunta", idea: "Una idea", problem: "Algo no funciona", other: "Otra cosa" },
    message: "Tu mensaje", email: "Tu correo, si quieres una respuesta",
    privacy: "A Harvestino solo llega lo que escribes aquí, con tu idioma y el número de versión. Nada sobre tu huerto ni tu casa. Lo guardamos un año como máximo.",
    send: "Enviar", busy: "Un momento…", sent: "Gracias, tu mensaje se ha enviado.", again: "Enviar otro mensaje",
    too_many: "Acabas de enviar varios mensajes. Prueba otra vez dentro de una hora.", bad_email: "Esto no parece una dirección de correo. Revísala.",
    cannot_connect: "No se ha podido enviar. Comprueba tu conexión y prueba otra vez.",
    github: "¿Usas GitHub? Puedes [contarlo también allí](U). Allí lo puede leer todo el mundo.",
  },
  gl: {
    title: "Envíanos unha mensaxe", lead: "Tes unha pregunta ou unha idea, ou algo non funciona? Cóntanolo.",
    topic: "De que se trata?", topics: { question: "Unha pregunta", idea: "Unha idea", problem: "Algo non funciona", other: "Outra cousa" },
    message: "A túa mensaxe", email: "O teu correo, se queres unha resposta",
    privacy: "A Harvestino só chega o que escribes aquí, co teu idioma e o número de versión. Nada sobre a túa horta nin a túa casa. Gardámolo un ano como máximo.",
    send: "Enviar", busy: "Un momento…", sent: "Grazas, a túa mensaxe enviouse.", again: "Enviar outra mensaxe",
    too_many: "Acabas de enviar varias mensaxes. Proba outra vez dentro dunha hora.", bad_email: "Isto non parece un enderezo de correo. Revísao.",
    cannot_connect: "Non se puido enviar. Comproba a túa conexión e proba outra vez.",
    github: "Usas GitHub? Podes [contalo tamén alí](U). Alí pode lelo todo o mundo.",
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
    this._draft = { topic: "question", message: "", email: "" };
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, dark }
  set context({ hass, language, dark }) {
    this._hass = hass;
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
    this._askForm();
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
      <p class="more" hidden>${esc(t.more)} ${link(esc(t.ask), ISSUES)}</p>
      <div id="contact"></div>`);
    this.shadowRoot.querySelector("#query").addEventListener("input", (ev) => {
      this._query = ev.target.value;
      this._filter();
    });
    this._filter();
    this._renderForm();
  }

  async _askForm() {
    let available = false;
    try {
      ({ available } = await this._hass.callWS({ type: "moestuin/contact" }));
    } catch (err) {
      console.debug("Harvestino: no contact form", err);
    }
    if (available === this._available) return;
    this._available = available;
    this._renderForm();
  }

  _renderForm() {
    const box = this.shadowRoot.querySelector("#contact");
    if (!box || this._available === undefined) return;
    const f = FORM[this._lang];
    // Without the form, GitHub is the place to go.
    this.shadowRoot.querySelector(".more").hidden = this._available;
    if (this._asked) requestAnimationFrame(() => this._toForm());
    if (!this._available) {
      box.innerHTML = "";
      return;
    }
    if (this._sent) {
      box.innerHTML = `<h4>${esc(f.title)}</h4><p class="note" role="status">${esc(f.sent)}</p><button id="again">${esc(f.again)}</button>`;
      box.querySelector("#again").addEventListener("click", () => {
        this._sent = false;
        this._renderForm();
        box.querySelector("textarea").focus();
      });
      return;
    }
    const draft = this._draft;
    box.innerHTML = `<h4>${esc(f.title)}</h4><p>${esc(f.lead)}</p>
      <form>
        <label>${esc(f.topic)}<select name="topic">${Object.entries(f.topics).map(([key, name]) => `<option value="${key}"${key === draft.topic ? " selected" : ""}>${esc(name)}</option>`).join("")}</select></label>
        <label>${esc(f.message)}<textarea name="message" rows="6" maxlength="3000" required>${esc(draft.message)}</textarea></label>
        <label>${esc(f.email)}<input name="email" type="email" autocomplete="email" maxlength="254" value="${esc(draft.email)}"></label>
        <p class="small">${esc(f.privacy)}</p>
        <p class="note bad" role="alert" hidden></p>
        <button class="send">${esc(f.send)}</button>
      </form>
      <div class="small github">${answer(f.github.replace("(U)", `(${ISSUES})`))}</div>`;
    const form = box.querySelector("form");
    form.addEventListener("input", (ev) => {
      draft[ev.target.name] = ev.target.value;
      form.querySelector(".bad").hidden = true;
    });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      this._send();
    });
  }

  // From "Report a problem" at the bottom of the app: go straight to the form, as soon as it is there.
  report() {
    this._asked = true;
    this._sent = false;
    this._draft.topic = "problem";
    this._renderForm();
  }

  _toForm() {
    const target = this.shadowRoot.querySelector("#contact textarea") || this.shadowRoot.querySelector(".more a");
    if (!this._asked || !target) return;
    this._asked = false;
    target.focus({ preventScroll: true });
    (target.closest("form")?.parentNode || target).scrollIntoView({ block: "start" });
  }

  async _send() {
    const draft = this._draft;
    if (this._sending || !draft.message.trim()) return;
    this._sending = true;
    const find = (what) => this.shadowRoot.querySelector(`#contact ${what}`);
    find(".send").disabled = true;
    find(".send").textContent = FORM[this._lang].busy;
    find(".bad").hidden = true;
    let error = "cannot_connect";
    try {
      ({ error } = await this._hass.callWS({ type: "moestuin/contact/send", ...draft, language: this._lang }));
    } catch (err) {
      console.error("Harvestino: could not send the message", err);
    }
    this._sending = false;
    if (!error) {
      this._sent = true;
      draft.message = "";
    }
    this._renderForm();
    if (error) {
      find(".bad").textContent = FORM[this._lang][error];
      find(".bad").hidden = false;
    }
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
  :host { display: block; --surface: #fff; --inner: #f7f4ea; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --red: #a3301e; --line: rgba(120,130,100,0.45); }
  :host([dark]) { --surface: #2a2e23; --inner: #22261c; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --red: #ffb4a3; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  section { color: var(--text); background: var(--surface); border-radius: 18px; padding: 16px 18px 20px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); line-height: 1.5; }
  h4, p { margin: 0; }
  h4 { font-size: 1rem; margin: 22px 0 8px; color: var(--green-dark); }
  input, select, textarea { font: inherit; color: inherit; width: 100%; max-width: 460px; min-height: 44px; padding: 8px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--inner); }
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
  form { display: grid; gap: 14px; margin-top: 12px; }
  label { display: grid; gap: 5px; font-weight: 700; }
  label > * { font-weight: 400; }
  textarea { max-width: 640px; resize: vertical; }
  .small { color: var(--muted); font-size: 0.9rem; max-width: 640px; }
  .github { margin-top: 16px; }
  #contact { scroll-margin-top: 72px; }
  .note { padding: 10px 14px; border-radius: 12px; background: var(--inner); max-width: 640px; }
  .bad { color: var(--red); }
  .send { justify-self: start; margin: 0; min-width: 130px; background: var(--green-dark); color: var(--surface); }
  .send:disabled { opacity: 0.6; cursor: default; }
`;

if (!customElements.get("moestuin-faq")) customElements.define("moestuin-faq", MoestuinFaq);
