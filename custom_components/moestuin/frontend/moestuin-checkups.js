/*
 * Harvestino check-ups: short questions on the Today page about how the plants are doing.
 * After sowing and planting, while they grow, and after severe weather. One tap answers a question;
 * then there is advice when things go wrong, and room for a photo.
 * Used by moestuin-card.js, which keeps one element alive so the answers survive a redraw.
 * The questions themselves are worked out in checkups.py.
 */

import { inWords, localeFor } from "./moestuin-garden-words.js";

// Polish counts in three ways: 1 roślina, 2 rośliny, 5 roślin.
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

const TEXTS = {
  nl: {
    title: "Hoe staat je moestuin erbij?",
    weather: "Zwaar weer gehad", tap: "Tik aan welke planten schade hebben.",
    all_good: "Alles staat er goed bij", save: (n) => `Schade opslaan bij ${n} ${n === 1 ? "plant" : "planten"}`,
    later: "Later", more: (n) => `Nog ${n} ${n === 1 ? "vraag" : "vragen"}`,
    saved: "Opgeslagen", great: "Mooi zo! Het staat in je plantagenda.", safe: "Fijn, geen schade.",
    photo: "Foto toevoegen", photo_of: (name) => `Foto van ${name}`, uploading: "Foto uploaden…", photo_saved: "Foto toegevoegd",
    photo_hint: "Voeg een foto toe, dan zie je later hoe je plant gegroeid is.",
    previous: (date) => `Vorige foto: ${date}`,
    health: "Weet je niet wat er aan de hand is? Maak een foto bij Gezondheid, dan kijkt de AI mee.",
    done: "Klaar", failed: "Opslaan is niet gelukt. Probeer het nog eens.", photo_failed: "De foto kon niet worden opgeslagen. Probeer het nog eens.",
  },
  en: {
    title: "How is your garden doing?",
    weather: "Severe weather", tap: "Tap the plants that are damaged.",
    all_good: "Everything looks fine", save: (n) => `Save damage to ${n} ${n === 1 ? "plant" : "plants"}`,
    later: "Later", more: (n) => `${n} more ${n === 1 ? "question" : "questions"}`,
    saved: "Saved", great: "Lovely! It is in your planting diary.", safe: "Good, no damage.",
    photo: "Add photo", photo_of: (name) => `Photo of ${name}`, uploading: "Uploading photo…", photo_saved: "Photo added",
    photo_hint: "Add a photo, so you can see later how your plant has grown.",
    previous: (date) => `Previous photo: ${date}`,
    health: "Not sure what is wrong? Take a photo under Health and the AI will have a look.",
    done: "Done", failed: "Saving did not work. Please try again.", photo_failed: "The photo could not be saved. Please try again.",
  },
  fr: {
    title: "Comment va votre potager ?",
    weather: "Météo violente", tap: "Touchez les plantes abîmées.",
    all_good: "Tout va bien", save: (n) => `Enregistrer les dégâts sur ${n} ${n === 1 ? "plante" : "plantes"}`,
    later: "Plus tard", more: (n) => `Encore ${n} ${n === 1 ? "question" : "questions"}`,
    saved: "Enregistré", great: "Parfait ! C'est noté dans votre journal.", safe: "Tant mieux, pas de dégâts.",
    photo: "Ajouter une photo", photo_of: (name) => `Photo : ${name}`, uploading: "Envoi de la photo…", photo_saved: "Photo ajoutée",
    photo_hint: "Ajoutez une photo pour voir plus tard comment votre plante a poussé.",
    previous: (date) => `Photo précédente : ${date}`,
    health: "Vous ne savez pas ce qui se passe ? Prenez une photo dans Santé, l'IA l'examinera.",
    done: "Terminé", failed: "L'enregistrement a échoué. Veuillez réessayer.", photo_failed: "La photo n'a pas pu être enregistrée. Veuillez réessayer.",
  },
  de: {
    title: "Wie geht es deinem Garten?",
    weather: "Unwetter", tap: "Tippe auf die Pflanzen, die Schaden haben.",
    all_good: "Alles sieht gut aus", save: (n) => `Schaden bei ${n} ${n === 1 ? "Pflanze" : "Pflanzen"} speichern`,
    later: "Später", more: (n) => `Noch ${n} ${n === 1 ? "Frage" : "Fragen"}`,
    saved: "Gespeichert", great: "Schön! Es steht in deinem Gartentagebuch.", safe: "Gut, kein Schaden.",
    photo: "Foto hinzufügen", photo_of: (name) => `Foto: ${name}`, uploading: "Foto wird hochgeladen…", photo_saved: "Foto hinzugefügt",
    photo_hint: "Füge ein Foto hinzu, dann siehst du später, wie deine Pflanze gewachsen ist.",
    previous: (date) => `Voriges Foto: ${date}`,
    health: "Du weißt nicht, was los ist? Mach ein Foto unter Gesundheit, dann schaut die KI es sich an.",
    done: "Fertig", failed: "Speichern hat nicht geklappt. Bitte versuche es noch einmal.", photo_failed: "Das Foto konnte nicht gespeichert werden. Bitte versuche es noch einmal.",
  },
  it: {
    title: "Come sta il tuo orto?", weather: "Maltempo", tap: "Tocca le piante danneggiate.", all_good: "Tutto a posto", save: (n) => `Salva danni a ${n} ${n === 1 ? "pianta" : "piante"}`,
    later: "Più tardi", more: (n) => (n === 1 ? "un'altra domanda" : `altre ${n} domande`), saved: "Salvato", great: "Che bello! È nel tuo diario.", safe: "Bene, nessun danno.",
    photo: "Aggiungi foto", photo_of: (name) => `Foto di ${name}`, uploading: "Carico la foto…", photo_saved: "Foto aggiunta", photo_hint: "Aggiungi una foto: più avanti vedrai quanto è cresciuta la pianta.", previous: (date) => `Foto precedente: ${date}`,
    health: "Non sai che cosa non va? Fai una foto in Salute e l'IA la guarderà.", done: "Fatto", failed: "Salvataggio non riuscito. Riprova.", photo_failed: "Non è stato possibile salvare la foto. Riprova.",
  },
  pl: {
    title: "Jak się ma Twój ogród?", weather: "Niepogoda", tap: "Dotknij uszkodzonych roślin.", all_good: "Wszystko w porządku", save: (n) => `Zapisz szkody: ${n} ${plural(n, "roślina", "rośliny", "roślin")}`,
    later: "Później", more: (n) => `jeszcze ${n} ${plural(n, "pytanie", "pytania", "pytań")}`, saved: "Zapisano", great: "Świetnie! Zapisano w dzienniku ogrodu.", safe: "Dobrze, bez szkód.",
    photo: "Dodaj zdjęcie", photo_of: (name) => `Zdjęcie: ${name}`, uploading: "Przesyłam zdjęcie…", photo_saved: "Dodano zdjęcie", photo_hint: "Dodaj zdjęcie, a później zobaczysz, jak roślina urosła.", previous: (date) => `Poprzednie zdjęcie: ${date}`,
    health: "Nie wiesz, co jej dolega? Zrób zdjęcie w części Zdrowie, a SI je obejrzy.", done: "Gotowe", failed: "Nie udało się zapisać. Spróbuj ponownie.", photo_failed: "Nie udało się zapisać zdjęcia. Spróbuj ponownie.",
  },
  pt: {
    title: "Como está a sua horta?", weather: "Mau tempo", tap: "Toque nas plantas danificadas.", all_good: "Está tudo bem", save: (n) => `Guardar danos em ${n} ${n === 1 ? "planta" : "plantas"}`,
    later: "Mais tarde", more: (n) => `mais ${n} ${n === 1 ? "pergunta" : "perguntas"}`, saved: "Guardado", great: "Que bom! Está no seu diário.", safe: "Ainda bem, sem danos.",
    photo: "Juntar foto", photo_of: (name) => `Foto de ${name}`, uploading: "A enviar a foto…", photo_saved: "Foto adicionada", photo_hint: "Junte uma foto, para mais tarde ver como a planta cresceu.", previous: (date) => `Foto anterior: ${date}`,
    health: "Não sabe o que se passa? Tire uma foto em Saúde e a IA dá uma vista de olhos.", done: "Pronto", failed: "Não foi possível guardar. Tente de novo.", photo_failed: "Não foi possível guardar a foto. Tente de novo.",
  },
  es: {
    title: "¿Cómo va tu huerto?",
    weather: "Mal tiempo", tap: "Toca las plantas dañadas.",
    all_good: "Todo parece estar bien", save: (n) => `Guardar daños en ${n} ${n === 1 ? "planta" : "plantas"}`,
    later: "Más tarde", more: (n) => `${n} ${n === 1 ? "pregunta más" : "preguntas más"}`,
    saved: "Guardado", great: "¡Estupendo! Queda en tu diario de cultivo.", safe: "Bien, sin daños.",
    photo: "Añadir foto", photo_of: (name) => `Foto de ${name}`, uploading: "Subiendo la foto…", photo_saved: "Foto añadida",
    photo_hint: "Añade una foto para ver más adelante cómo ha crecido tu planta.",
    previous: (date) => `Foto anterior: ${date}`,
    health: "¿No sabes qué le pasa? Haz una foto en Salud y la IA la mirará.",
    done: "Hecho", failed: "No se ha podido guardar. Inténtalo de nuevo.", photo_failed: "No se ha podido guardar la foto. Inténtalo de nuevo.",
  },
  gl: {
    title: "Como vai a túa horta?",
    weather: "Mal tempo", tap: "Toca as plantas danadas.",
    all_good: "Todo parece estar ben", save: (n) => `Gardar danos en ${n} ${n === 1 ? "planta" : "plantas"}`,
    later: "Máis tarde", more: (n) => `${n} ${n === 1 ? "pregunta máis" : "preguntas máis"}`,
    saved: "Gardado", great: "Estupendo! Queda no teu diario de cultivo.", safe: "Ben, sen danos.",
    photo: "Engadir foto", photo_of: (name) => `Foto de ${name}`, uploading: "Subindo a foto…", photo_saved: "Foto engadida",
    photo_hint: "Engade unha foto para ver máis adiante como medrou a túa planta.",
    previous: (date) => `Foto anterior: ${date}`,
    health: "Non sabes que lle pasa? Fai unha foto en Saúde e a IA mirará que ten.",
    done: "Feito", failed: "Non se puido gardar. Téntao de novo.", photo_failed: "Non se puido gardar a foto. Téntao de novo.",
  },
};

const WEATHER_STYLE = {
  hail: "mdi:weather-hail", storm: "mdi:weather-windy", rain: "mdi:weather-pouring", heat: "mdi:thermometer-high", frost: "mdi:snowflake",
};
const ANSWER_ICONS = { good: "mdi:emoticon-happy-outline", partly: "mdi:emoticon-neutral-outline", bad: "mdi:emoticon-sad-outline" };
// "Is it still there?" has no good or bad answer.
const STANDING_ICONS = { good: "mdi:sprout", partly: "mdi:basket", bad: "mdi:close" };
const BEGUN_ICONS = { good: "mdi:check", partly: "mdi:calendar-clock", bad: "mdi:close" };
const SHOWN = 3; // questions at a time

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinCheckups extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._damaged = new Set();
    this._result = null; // what was just saved: { title, advice, plants, photos, bad }
    this._busy = false;
    this._error = "";
    this._all = false;
    this._urls = {};
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, dark, state, day, icon, upload }. The state is replaced only when it changes.
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!old || old.language !== context.language || old.state !== context.state || old.day !== context.day) this._load();
  }

  get context() {
    return this._context;
  }

  get _lang() {
    return TEXTS[this._context.language] ? this._context.language : "en";
  }

  async _load() {
    const request = (this._request = (this._request || 0) + 1);
    try {
      const data = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/checkups", language: this._lang });
      if (request !== this._request) return; // a newer answer is on its way
      this._data = data;
      const known = new Set((data.weather?.plants || []).map((p) => p.uid));
      this._damaged = new Set([...this._damaged].filter((uid) => known.has(uid)));
      this._render();
    } catch (err) {
      // The rest of the page works without the questions.
      console.error("Harvestino: could not load the check-ups", err);
    }
  }

  // ---------- drawing ----------

  _weather(t) {
    const w = this._data.weather;
    if (!w) return "";
    const count = this._damaged.size;
    return `<section class="card weather">
      <h3><span class="dot"><ha-icon icon="${WEATHER_STYLE[w.kinds[0]]}"></ha-icon></span>${esc(t.weather)}</h3>
      <p><b>${esc(w.what)}</b></p><p class="muted">${esc(t.tap)}</p>
      <div class="chips">${w.plants.map((p) => `<button class="chip" data-damaged="${esc(p.uid)}" aria-pressed="${this._damaged.has(p.uid)}">${this._context.icon(p)}${esc(p.name)}</button>`).join("")}</div>
      <div class="row"><button class="primary" data-weather="${count ? "bad" : "good"}" ${this._off}>${esc(count ? t.save(count) : t.all_good)}</button>
        <button class="quiet" data-weather="later" ${this._off}>${esc(t.later)}</button></div>
    </section>`;
  }

  _question(t, item, index) {
    const photo = item.last_photo && this._url(item.last_photo.photo);
    const locale = this._lang === "en" ? "en-GB" : this._lang;
    const date = item.last_photo && inWords(new Date(`${item.last_photo.date}T12:00:00`).toLocaleDateString(localeFor(locale), { day: "numeric", month: "long" }), locale);
    return `<section class="card">
      <div class="ask">${this._context.icon(item)}<b>${esc(item.text)}</b>
        <button class="quiet" data-answer="later" data-index="${index}" ${this._off} aria-label="${esc(`${t.later}: ${item.text}`)}">${esc(t.later)}</button></div>
      ${photo ? `<figure><img src="${esc(photo)}" alt=""><figcaption class="muted">${esc(t.previous(date))}</figcaption></figure>` : ""}
      <div class="answers">${Object.entries(item.answers).map(([key, label]) =>
        `<button class="${key}" data-answer="${key}" data-index="${index}" ${this._off}><ha-icon icon="${({ standing: STANDING_ICONS, begun: BEGUN_ICONS }[item.question] || ANSWER_ICONS)[key]}"></ha-icon><span>${esc(label)}</span></button>`).join("")}</div>
    </section>`;
  }

  _saved(t) {
    const r = this._result;
    if (!r) return "";
    const photos = r.plants.map((p) => {
      const state = r.photos[p.uid];
      if (state === "done") return `<span class="ok"><ha-icon icon="mdi:check-circle"></ha-icon>${esc(t.photo_saved)}${r.plants.length > 1 ? `: ${esc(p.name)}` : ""}</span>`;
      return `<label class="photo ${state === "busy" ? "off" : ""}"><ha-icon icon="mdi:camera-plus-outline"></ha-icon>${esc(
        state === "busy" ? t.uploading : r.plants.length > 1 ? t.photo_of(p.name) : t.photo
      )}<input type="file" accept="image/*" data-photo="${esc(p.uid)}" ${state === "busy" ? "disabled" : ""}></label>`;
    }).join("");
    return `<section class="card saved" role="status">
      <h3><span class="dot"><ha-icon icon="mdi:check"></ha-icon></span>${esc(r.title)}</h3>
      <p>${esc(r.advice || r.good)}</p>
      ${r.bad ? `<p class="muted">${esc(t.health)}</p>` : ""}
      ${r.plants.length ? `<p class="muted">${esc(t.photo_hint)}</p>` : ""}
      <div class="row">${photos}<button class="quiet" id="done">${esc(t.done)}</button></div>
    </section>`;
  }

  get _off() {
    return this._busy ? "disabled" : "";
  }

  _render() {
    if (!this._data) return;
    const t = TEXTS[this._lang];
    const { weather, questions } = this._data;
    if (!weather && !questions.length && !this._result) {
      this.shadowRoot.innerHTML = "";
      return;
    }
    const shown = this._all ? questions : questions.slice(0, SHOWN);
    const rest = questions.length - shown.length;
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="checkups">
      <h2>${esc(t.title)}</h2>
      ${this._saved(t)}
      <div role="alert">${this._error ? `<p class="error">${esc(this._error)}</p>` : ""}</div>
      ${this._weather(t)}
      ${shown.map((item, index) => this._question(t, item, index)).join("")}
      ${rest > 0 ? `<button class="quiet more" id="more">${esc(t.more(rest))}</button>` : ""}
    </div>`;
    const root = this.shadowRoot;
    const on = (selector, handler) => root.querySelectorAll(selector).forEach((el) => el.addEventListener("click", () => handler(el)));
    on("[data-damaged]", (el) => {
      const uid = el.dataset.damaged;
      if (!this._damaged.delete(uid)) this._damaged.add(uid);
      this._render();
      this.shadowRoot.querySelector(`[data-damaged="${CSS.escape(uid)}"]`)?.focus({ preventScroll: true });
    });
    on("[data-weather]", (el) => this._answerWeather(el.dataset.weather));
    on("[data-answer]", (el) => this._answerPlant(questions[Number(el.dataset.index)], el.dataset.answer));
    on("#more", () => {
      this._all = true;
      this._render();
    });
    on("#done", () => {
      this._result = null;
      this._render();
    });
    root.querySelectorAll("[data-photo]").forEach((input) =>
      input.addEventListener("change", () => input.files?.[0] && this._photo(input.dataset.photo, input.files[0]))
    );
  }

  // Turn a media-source id into a signed URL, and draw again once it is known.
  _url(id) {
    if (this._urls[id] === undefined) {
      this._urls[id] = null;
      this._context.hass
        .callWS({ type: "media_source/resolve_media", media_content_id: id })
        .then((res) => {
          this._urls[id] = res.url;
          this._render();
        })
        .catch(() => {}); // the photo was removed: the question works without it
    }
    return this._urls[id];
  }

  // ---------- answering ----------

  async _send(data, result) {
    if (this._busy) return;
    this._busy = true;
    this._error = "";
    this._render();
    try {
      const reply = await this._context.hass.callService("moestuin", "answer_checkup", data, undefined, false, true);
      this._result = result && { ...result, advice: reply?.response?.advice || "", photos: {} };
      this._damaged.clear();
      this._busy = false;
      await this._load();
    } catch (err) {
      console.error("Harvestino: could not save the answer", err);
      this._error = TEXTS[this._lang].failed;
      this._busy = false;
      this._render();
    }
  }

  _answerWeather(answer) {
    const t = TEXTS[this._lang];
    const w = this._data.weather;
    const plants = answer === "bad" ? w.plants.filter((p) => this._damaged.has(p.uid)) : [];
    return this._send(
      { question: "weather", answer, damaged: plants.map((p) => p.uid), until: w.until },
      answer === "later" ? null : { title: t.saved, good: t.safe, plants, bad: false }
    );
  }

  _answerPlant(item, answer) {
    const t = TEXTS[this._lang];
    return this._send(
      { question: item.question, answer, plant: item.uid },
      answer === "later" ? null : { title: item.name, good: t.great, plants: item.question === "begun" && answer !== "good" ? [] : [item], bad: answer === "bad" && !["begun", "sprouted", "standing"].includes(item.question) }
    );
  }

  async _photo(uid, file) {
    const result = this._result;
    result.photos[uid] = "busy";
    this._error = "";
    this._render();
    try {
      const photo = await this._context.upload(file);
      await this._context.hass.callService("moestuin", "log_action", { plant: uid, action: "photo", photo });
      result.photos[uid] = "done";
    } catch (err) {
      console.error("Harvestino: could not add the photo", err);
      delete result.photos[uid];
      this._error = err?.code === "plus_needed" ? err.message : TEXTS[this._lang].photo_failed;
    }
    this._render();
  }
}

const STYLES = `
  :host { display: block; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.3); --storm: #44617f; --storm-soft: #e4edf6; --warn: #a8442f; }
  :host([dark]) { --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --storm: #a9c6e3; --storm-soft: #263442; --warn: #f0a08e; }
  * { box-sizing: border-box; }
  .checkups { color: var(--text); margin: 14px 0; display: grid; gap: 10px; container-type: inline-size; }
  h2, h3, p, figure { margin: 0; }
  [role="alert"]:empty { display: none; }
  h2 { font-size: 1.12rem; }
  h3 { display: flex; align-items: center; gap: 10px; font-size: 1.02rem; margin-bottom: 8px; }
  p { line-height: 1.45; }
  p + p { margin-top: 6px; }
  .muted { color: var(--muted); font-size: 0.9rem; }
  button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; padding: 0; }
  button:disabled { cursor: default; opacity: 0.55; }
  :focus-visible, .photo:focus-within { outline: 3px solid var(--green); outline-offset: 2px; }
  .card { background: var(--surface); border: 1px solid var(--line); border-radius: 18px; padding: 14px 16px; }
  .weather { background: var(--storm-soft); border-color: transparent; }
  .weather .dot { background: var(--storm); color: var(--storm-soft); }
  .saved { background: var(--soft); border-color: transparent; }
  .dot { flex: none; width: 32px; height: 32px; border-radius: 50%; background: var(--green); color: var(--surface); display: inline-flex; align-items: center; justify-content: center; --mdc-icon-size: 19px; }
  .ci, .ask img, .chip img { width: 30px; height: 30px; flex: none; }
  .chips, .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; background: var(--surface); border: 2px solid transparent; border-radius: 999px; padding: 5px 13px 5px 6px; min-height: 42px; }
  .chip[aria-pressed="true"] { border-color: var(--warn); color: var(--warn); font-weight: 700; }
  .primary { background: var(--green-dark); color: var(--surface); font-weight: 700; border-radius: 999px; padding: 10px 18px; min-height: 42px; }
  .quiet { color: var(--green-dark); font-weight: 700; padding: 10px 12px; min-height: 42px; border-radius: 999px; }
  .more { justify-self: center; }
  .ask { display: flex; align-items: center; gap: 10px; }
  .ask b { flex: 1; min-width: 0; line-height: 1.3; }
  figure { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
  figure img { width: 84px; height: 60px; object-fit: cover; border-radius: 10px; }
  .answers { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
  .answers button { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 7px 10px; border-radius: 14px; background: var(--soft); line-height: 1.2; font-size: 0.93rem; }
  .answers ha-icon { flex: none; }
  .answers .good ha-icon { color: var(--green); }
  .answers .partly ha-icon { color: #c98a12; }
  .answers .bad ha-icon { color: var(--warn); }
  .photo { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; background: var(--surface); border-radius: 999px; padding: 9px 16px; min-height: 42px; font-weight: 700; }
  .photo.off { opacity: 0.6; }
  .photo input { position: absolute; width: 1px; height: 1px; opacity: 0; }
  .ok { display: inline-flex; align-items: center; gap: 6px; color: var(--green-dark); font-weight: 700; }
  .error { color: var(--warn); font-weight: 700; }
  @container (max-width: 460px) {
    .answers button { flex-direction: column; gap: 4px; font-size: 0.86rem; }
  }
`;

if (!customElements.get("moestuin-checkups")) customElements.define("moestuin-checkups", MoestuinCheckups);
