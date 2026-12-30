/*
 * Harvestino pruning guides: pictures of what to cut and how the plant looks afterwards, with short
 * instructions and pictures of your own. Shown with a plant in the encyclopedia and with a pruning
 * job in the activity calendar; moestuin-card.js makes the elements.
 * The guides are in data/pruning.json. A picture of your own is a note in the notebook.
 */

import { inWords, localeFor } from "./moestuin-garden-words.js";

const TEXTS = {
  nl: {
    own: "Jouw plaatjes", add: "Eigen plaatje toevoegen", hint: "Bijvoorbeeld een foto van jouw plant voor en na het snoeien.",
    caption: "Wat zie je? Mag leeg blijven", save: "Opslaan", saving: "Opslaan…", cancel: "Annuleren", remove: "Verwijderen",
    removed: "Plaatje verwijderd.", undo: "Ongedaan maken", alt: "Eigen plaatje bij het snoeien",
    failed: "Dat is niet gelukt. Probeer het nog eens.", load_failed: "De snoeiplaatjes konden niet geladen worden.",
    marks: "De rode streepjes laten zien waar je knipt. Rood gekleurd hout gaat weg.",
  },
  en: {
    own: "Your pictures", add: "Add your own picture", hint: "For example a photo of your plant before and after pruning.",
    caption: "What does it show? Optional", save: "Save", saving: "Saving…", cancel: "Cancel", remove: "Delete",
    removed: "Picture deleted.", undo: "Undo", alt: "Your own pruning picture",
    failed: "That did not work. Please try again.", load_failed: "The pruning pictures could not be loaded.",
    marks: "The red dashes show where to cut. Reddish wood goes.",
  },
  fr: {
    own: "Vos images", add: "Ajouter votre image", hint: "Par exemple une photo de votre plante avant et après la taille.",
    caption: "Que voit-on ? Facultatif", save: "Enregistrer", saving: "Enregistrement…", cancel: "Annuler", remove: "Supprimer",
    removed: "Image supprimée.", undo: "Annuler la suppression", alt: "Votre image de taille",
    failed: "Cela n'a pas fonctionné. Veuillez réessayer.", load_failed: "Les images de taille n'ont pas pu être chargées.",
    marks: "Les traits rouges montrent où couper. Le bois rougeâtre est à retirer.",
  },
  de: {
    own: "Deine Bilder", add: "Eigenes Bild hinzufügen", hint: "Zum Beispiel ein Foto deiner Pflanze vor und nach dem Schnitt.",
    caption: "Was ist zu sehen? Darf leer bleiben", save: "Speichern", saving: "Speichern…", cancel: "Abbrechen", remove: "Löschen",
    removed: "Bild gelöscht.", undo: "Rückgängig", alt: "Eigenes Bild zum Schnitt",
    failed: "Das hat nicht geklappt. Bitte versuche es noch einmal.", load_failed: "Die Schnittbilder konnten nicht geladen werden.",
    marks: "Die roten Striche zeigen, wo du schneidest. Rötliches Holz kommt weg.",
  },
  it: { own: "Le tue immagini", add: "Aggiungi una tua immagine", hint: "Per esempio una foto della tua pianta prima e dopo la potatura.", caption: "Che cosa si vede? Facoltativo", save: "Salva", saving: "Salvo…", cancel: "Annulla", remove: "Elimina", removed: "Immagine eliminata.", undo: "Annulla", alt: "La tua immagine di potatura", failed: "Non ha funzionato. Riprova.", load_failed: "Non è stato possibile caricare le immagini di potatura.", marks: "I tratti rossi mostrano dove tagliare. Il legno rossastro va tolto.", },
  pl: { own: "Twoje zdjęcia", add: "Dodaj własne zdjęcie", hint: "Na przykład zdjęcie rośliny przed przycięciem i po nim.", caption: "Co na nim widać? Opcjonalnie", save: "Zapisz", saving: "Zapisuję…", cancel: "Anuluj", remove: "Usuń", removed: "Usunięto zdjęcie.", undo: "Cofnij", alt: "Własne zdjęcie z przycinania", failed: "Nie udało się. Spróbuj ponownie.", load_failed: "Nie udało się wczytać obrazków przycinania.", marks: "Czerwone kreski pokazują, gdzie ciąć. Czerwonawe drewno się usuwa.", },
  pt: { own: "As suas imagens", add: "Juntar uma imagem sua", hint: "Por exemplo uma foto da sua planta antes e depois da poda.", caption: "O que mostra? Opcional", save: "Guardar", saving: "A guardar…", cancel: "Cancelar", remove: "Eliminar", removed: "Imagem eliminada.", undo: "Anular", alt: "A sua imagem de poda", failed: "Não resultou. Tente de novo.", load_failed: "Não foi possível carregar as imagens de poda.", marks: "Os traços vermelhos mostram onde cortar. A madeira avermelhada sai.", },
  es: {
    own: "Tus imágenes", add: "Añadir una imagen propia", hint: "Por ejemplo, una foto de tu planta antes y después de podarla.",
    caption: "¿Qué se ve? Opcional", save: "Guardar", saving: "Guardando…", cancel: "Cancelar", remove: "Eliminar",
    removed: "Imagen eliminada.", undo: "Deshacer", alt: "Tu propia imagen de poda",
    failed: "No ha funcionado. Inténtalo de nuevo.", load_failed: "No se han podido cargar las imágenes de poda.",
    marks: "Las rayas rojas indican dónde cortar. La madera rojiza se quita.",
  },
  gl: {
    own: "As túas imaxes", add: "Engadir unha imaxe propia", hint: "Por exemplo, unha foto da túa planta antes e despois de podala.",
    caption: "Que se ve? Opcional", save: "Gardar", saving: "Gardando…", cancel: "Cancelar", remove: "Eliminar",
    removed: "Imaxe eliminada.", undo: "Desfacer", alt: "A túa propia imaxe de poda",
    failed: "Non funcionou. Téntao de novo.", load_failed: "Non se puideron cargar as imaxes de poda.",
    marks: "As raias vermellas indican onde cortar. A madeira avermellada quítase.",
  },
};

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinPruning extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._urls = {};
    this._draft = null; // { guide, file, preview, text }
    this._message = null; // { guide, text, undo } or { guide, text }
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, locale, dark, version, upload, crops, job }.
  // Shows the guides for these crops, and for one job when that is given.
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!old || old.language !== context.language || old.job !== context.job || old.crops.join() !== context.crops.join()) this._load();
  }

  get context() {
    return this._context;
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  // Attached again: a picture may have been added or deleted elsewhere.
  connectedCallback() {
    if (this._data) this._load();
  }

  async _load() {
    const request = (this._request = (this._request || 0) + 1);
    const language = TEXTS[this._context.language] ? this._context.language : "en";
    try {
      const data = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/pruning", language });
      if (request !== this._request) return; // a newer answer is on its way
      this._data = data;
      if (!this._draft) this._render();
    } catch (err) {
      if (request !== this._request) return;
      console.error("Harvestino: could not load the pruning pictures", err);
      if (!this._data) this.shadowRoot.innerHTML = `<style>${STYLES}</style><p class="error">${esc(this._t.load_failed)}</p>`;
    }
  }

  get _guides() {
    const { crops, job } = this._context;
    return this._data.guides.filter((g) => (!job || g.jobs.includes(job)) && g.crops.some((id) => crops.includes(id)));
  }

  // ---------- drawing ----------

  _guide(guide) {
    const t = this._t;
    const url = (name) => new URL(`./pruning/${name}.webp?v=${this._context.version}`, import.meta.url).href;
    const steps = guide.steps.map((step) => `<li><img src="${esc(url(step.picture))}" alt="" width="800" height="450" loading="lazy"><p>${esc(step.text)}</p></li>`).join("");
    return `<article><h4>${esc(guide.title)}</h4><p><b>${esc(guide.when)}</b></p>
      <ol>${steps}</ol><p class="muted">${esc(t.marks)}</p><p class="tip">${esc(guide.tip)}</p>${this._own(guide)}</article>`;
  }

  _own(guide) {
    const t = this._t;
    const pictures = this._data.pictures.filter((p) => p.guide === guide.id);
    const list = pictures.map((p) => {
      const url = this._url(p.photo);
      const date = inWords(new Date(`${p.date}T12:00:00`).toLocaleDateString(localeFor(this._context.locale), { day: "numeric", month: "long", year: "numeric" }), this._context.locale);
      return `<li>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${esc(p.text || t.alt)}" loading="lazy"></a>` : ""}
        <p>${p.text ? `${esc(p.text)}<br>` : ""}<span class="muted">${esc(date)}</span></p>
        <button class="quiet" data-remove="${esc(p.id)}" aria-label="${esc(`${t.remove}: ${p.text || date}`)}">${esc(t.remove)}</button></li>`;
    }).join("");
    const m = this._message?.guide === guide.id ? this._message : null;
    const d = this._draft?.guide === guide.id ? this._draft : null;
    const form = d
      ? `<form><img src="${esc(d.preview)}" alt=""><input name="text" maxlength="300" aria-label="${esc(t.caption)}" placeholder="${esc(t.caption)}" value="${esc(d.text)}">
          <div class="row"><button class="primary" ${this._busy ? "disabled" : ""}>${esc(this._busy ? t.saving : t.save)}</button><button type="button" class="quiet" data-cancel ${this._busy ? "disabled" : ""}>${esc(t.cancel)}</button></div></form>`
      : `<div class="row"><label class="pill"><ha-icon icon="mdi:camera-plus-outline"></ha-icon>${esc(t.add)}<input type="file" accept="image/*" data-add="${esc(guide.id)}" ${this._busy ? "disabled" : ""}></label>
          ${pictures.length ? "" : `<span class="muted">${esc(t.hint)}</span>`}</div>`;
    return `<div class="own">${pictures.length ? `<h5>${esc(t.own)}</h5><ul>${list}</ul>` : ""}
      <div role="status">${m ? `<p class="${m.undo ? "" : "error"}">${esc(m.text)}${m.undo ? ` <button class="quiet" data-undo>${esc(t.undo)}</button>` : ""}</p>` : ""}</div>${form}</div>`;
  }

  _render() {
    if (!this._data) return;
    this.shadowRoot.innerHTML = `<style>${STYLES}</style>${this._guides.map((g) => this._guide(g)).join("")}`;
    const root = this.shadowRoot;
    root.querySelectorAll("[data-add]").forEach((input) =>
      input.addEventListener("change", () => input.files?.[0] && this._choose(input.dataset.add, input.files[0]))
    );
    root.querySelectorAll("[data-remove]").forEach((btn) => btn.addEventListener("click", () => this._remove(btn.dataset.remove)));
    root.querySelector("[data-undo]")?.addEventListener("click", () => this._undo());
    root.querySelector("[data-cancel]")?.addEventListener("click", () => this._close());
    const form = root.querySelector("form");
    form?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      this._save();
    });
    form?.elements.text.addEventListener("input", (ev) => (this._draft.text = ev.target.value));
  }

  // Turn a media-source id into a signed URL, and draw again once it is known.
  _url(id) {
    if (this._urls[id] === undefined) {
      this._urls[id] = null;
      this._context.hass
        .callWS({ type: "media_source/resolve_media", media_content_id: id })
        .then((res) => {
          this._urls[id] = res.url;
          if (!this._draft) this._render();
        })
        .catch(() => {}); // the photo was removed: the text stays
    }
    return this._urls[id];
  }

  // ---------- your own pictures ----------

  _choose(guide, file) {
    this._close(false);
    this._message = null;
    this._draft = { guide, file, preview: URL.createObjectURL(file), text: "" };
    this._render();
    this.shadowRoot.querySelector("form input").focus();
  }

  _close(draw = true) {
    if (this._draft) URL.revokeObjectURL(this._draft.preview);
    this._draft = null;
    if (draw) this._render();
  }

  _send(data) {
    return this._context.hass.callService("moestuin", "save_note", data, undefined, false);
  }

  async _save() {
    const d = this._draft;
    if (this._busy) return;
    this._busy = true;
    this._message = null;
    this._render();
    try {
      d.photo ??= await this._context.upload(d.file); // when saving fails, the photo is not sent again
      const title = this._data.guides.find((g) => g.id === d.guide).title;
      await this._send({ pruning: d.guide, photo: d.photo, title, text: d.text });
      this._close(false);
    } catch (err) {
      console.error("Harvestino: could not save the picture", err);
      this._message = { guide: d.guide, text: err?.code === "plus_needed" ? err.message : this._t.failed };
    }
    this._busy = false;
    this._render();
    if (!this._draft) await this._load();
  }

  async _remove(id) {
    const picture = this._data.pictures.find((p) => p.id === id);
    try {
      await this._context.hass.callService("moestuin", "delete_note", { note_id: id }, undefined, false);
      this._message = { guide: picture.guide, text: this._t.removed, undo: picture };
    } catch (err) {
      console.error("Harvestino: could not delete the picture", err);
      this._message = { guide: picture.guide, text: this._t.failed };
    }
    await this._load();
  }

  async _undo() {
    const { guide, undo } = this._message;
    this._message = null;
    try {
      const title = this._data.guides.find((g) => g.id === guide).title;
      await this._send({ pruning: guide, photo: undo.photo, title, text: undo.text || "", date: undo.date });
    } catch (err) {
      console.error("Harvestino: could not put the picture back", err);
      this._message = { guide, text: this._t.failed };
    }
    await this._load();
  }
}

const STYLES = `
  :host { display: block; container-type: inline-size; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.35); --warn: #a8442f; color: var(--text); }
  :host([dark]) { color-scheme: dark; --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --warn: #f0a08e; }
  * { box-sizing: border-box; }
  h4, h5, p, ol, ul { margin: 0; padding: 0; }
  h4 { font-size: 1.1rem; }
  h5 { font-size: 1rem; }
  p { line-height: 1.5; max-width: 70ch; }
  article { display: grid; gap: 10px; }
  article + article { margin-top: 26px; }
  .muted { color: var(--muted); font-size: 0.9rem; }
  ol, ul { list-style: none; display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr)); }
  li { display: grid; gap: 6px; align-content: start; }
  li img, form img { display: block; width: 100%; height: auto; border-radius: 14px; }
  ul img { aspect-ratio: 16 / 9; object-fit: cover; }
  .tip { background: var(--soft); border-radius: 14px; padding: 10px 14px; }
  .own { display: grid; gap: 10px; }
  .own [role="status"]:empty { display: none; }
  form { display: grid; gap: 10px; max-width: 420px; }
  input[name] { font: inherit; color: inherit; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 9px 12px; min-height: 44px; width: 100%; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
  button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; padding: 0; }
  button:disabled { cursor: default; opacity: 0.55; }
  :focus-visible, .pill:focus-within { outline: 3px solid var(--green); outline-offset: 2px; }
  .primary { background: var(--green-dark); color: var(--surface); font-weight: 700; border-radius: 999px; padding: 10px 20px; min-height: 44px; }
  .quiet { color: var(--green-dark); font-weight: 700; min-height: 44px; justify-self: start; }
  .pill { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; background: var(--soft); border-radius: 999px; padding: 9px 16px; min-height: 44px; }
  .pill input { position: absolute; width: 1px; height: 1px; opacity: 0; }
  .error { color: var(--warn); font-weight: 700; }
`;

if (!customElements.get("moestuin-pruning")) customElements.define("moestuin-pruning", MoestuinPruning);
