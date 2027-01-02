/*
 * Harvestino notebook: write down anything about the garden, with or without a plant, bed or photo.
 * Notes from the planting diary, the plants and the reviews are listed as well, so a search finds everything.
 * Used by moestuin-card.js, which keeps one element alive so a half-written note survives.
 * The notes are kept in notebook.py.
 */

import { inWords, localeFor } from "./moestuin-garden-words.js";
import { quoted, sure } from "./moestuin-sure.js";

const TEXTS = {
  nl: {
    write: "Notitie schrijven", new_title: "Nieuwe notitie", edit_title: "Notitie aanpassen",
    title: "Titel", optional: "Mag leeg blijven", text: "Notitie",
    text_hint: "Een idee, iets wat je opviel of iets voor volgend jaar", date: "Datum",
    about: "Waar gaat het over?", whole: "De hele tuin", beds: "Bedden", plants: "Planten", past: "Eerdere planten",
    pin: "Bovenaan vastzetten", pinned: "Vastgezet",
    photo: "Foto toevoegen", other_photo: "Andere foto", no_photo: "Foto weghalen", photo_alt: "Foto bij de notitie",
    save: "Opslaan", saving: "Opslaan…", cancel: "Annuleren", edit: "Aanpassen", remove: "Verwijderen",
    removed: "Notitie verwijderd.", undo: "Ongedaan maken",
    search: "Zoeken in je notities", show: "Tonen", all: "Alles", own: "Alleen het notitieboek",
    empty: "Je notitieboek is nog leeg. Schrijf op wat je wilt onthouden: welk ras lekker was, waar de zon staat of wat je volgend jaar anders doet.",
    nothing: "Geen notities gevonden.", more: "Toon meer",
    diary: "Uit je plantagenda", plant: "Bij de plant", review: "Terugblik",
    need: "Schrijf eerst iets op of voeg een foto toe.", failed: "Dat is niet gelukt. Probeer het nog eens.",
    load_failed: "Je notities konden niet worden geladen.", again: "Opnieuw proberen",
  },
  en: {
    write: "Write a note", new_title: "New note", edit_title: "Change note",
    title: "Title", optional: "Optional", text: "Note",
    text_hint: "An idea, something you noticed or something for next year", date: "Date",
    about: "What is it about?", whole: "The whole garden", beds: "Beds", plants: "Plants", past: "Earlier plants",
    pin: "Keep at the top", pinned: "Pinned",
    photo: "Add photo", other_photo: "Other photo", no_photo: "Remove photo", photo_alt: "Photo with the note",
    save: "Save", saving: "Saving…", cancel: "Cancel", edit: "Change", remove: "Delete",
    removed: "Note deleted.", undo: "Undo",
    search: "Search your notes", show: "Show", all: "Everything", own: "Only the notebook",
    empty: "Your notebook is still empty. Write down what you want to remember: which variety tasted good, where the sun falls or what you will do differently next year.",
    nothing: "No notes found.", more: "Show more",
    diary: "From your planting diary", plant: "With the plant", review: "Review",
    need: "Write something first or add a photo.", failed: "That did not work. Please try again.",
    load_failed: "Your notes could not be loaded.", again: "Try again",
  },
  fr: {
    write: "Écrire une note", new_title: "Nouvelle note", edit_title: "Modifier la note",
    title: "Titre", optional: "Facultatif", text: "Note",
    text_hint: "Une idée, une observation ou quelque chose pour l'an prochain", date: "Date",
    about: "De quoi s'agit-il ?", whole: "Tout le potager", beds: "Planches", plants: "Plantes", past: "Anciennes plantes",
    pin: "Garder en haut", pinned: "Épinglée",
    photo: "Ajouter une photo", other_photo: "Autre photo", no_photo: "Retirer la photo", photo_alt: "Photo de la note",
    save: "Enregistrer", saving: "Enregistrement…", cancel: "Annuler", edit: "Modifier", remove: "Supprimer",
    removed: "Note supprimée.", undo: "Annuler la suppression",
    search: "Chercher dans vos notes", show: "Afficher", all: "Tout", own: "Le carnet seulement",
    empty: "Votre carnet est encore vide. Notez ce que vous voulez retenir : la variété la plus savoureuse, les coins ensoleillés ou ce que vous ferez autrement l'an prochain.",
    nothing: "Aucune note trouvée.", more: "Afficher plus",
    diary: "De votre journal", plant: "Avec la plante", review: "Bilan",
    need: "Écrivez d'abord quelque chose ou ajoutez une photo.", failed: "Cela n'a pas fonctionné. Veuillez réessayer.",
    load_failed: "Vos notes n'ont pas pu être chargées.", again: "Réessayer",
  },
  de: {
    write: "Notiz schreiben", new_title: "Neue Notiz", edit_title: "Notiz ändern",
    title: "Titel", optional: "Darf leer bleiben", text: "Notiz",
    text_hint: "Eine Idee, eine Beobachtung oder etwas fürs nächste Jahr", date: "Datum",
    about: "Worum geht es?", whole: "Der ganze Garten", beds: "Beete", plants: "Pflanzen", past: "Frühere Pflanzen",
    pin: "Oben anheften", pinned: "Angeheftet",
    photo: "Foto hinzufügen", other_photo: "Anderes Foto", no_photo: "Foto entfernen", photo_alt: "Foto zur Notiz",
    save: "Speichern", saving: "Speichern…", cancel: "Abbrechen", edit: "Ändern", remove: "Löschen",
    removed: "Notiz gelöscht.", undo: "Rückgängig",
    search: "Notizen durchsuchen", show: "Anzeigen", all: "Alles", own: "Nur das Notizbuch",
    empty: "Dein Notizbuch ist noch leer. Schreib auf, was du dir merken möchtest: welche Sorte gut geschmeckt hat, wo die Sonne steht oder was du nächstes Jahr anders machst.",
    nothing: "Keine Notizen gefunden.", more: "Mehr anzeigen",
    diary: "Aus deinem Gartentagebuch", plant: "Bei der Pflanze", review: "Rückblick",
    need: "Schreib zuerst etwas oder füge ein Foto hinzu.", failed: "Das hat nicht geklappt. Bitte versuche es noch einmal.",
    load_failed: "Deine Notizen konnten nicht geladen werden.", again: "Noch einmal versuchen",
  },
  it: {
    write: "Scrivi una nota", new_title: "Nuova nota", edit_title: "Modifica nota", title: "Titolo", optional: "Facoltativo", text: "Nota", text_hint: "Un'idea, qualcosa che hai notato o qualcosa per l'anno prossimo", date: "Data", about: "Di che cosa parla?", whole: "Tutto l'orto", beds: "Aiuole", plants: "Piante", past: "Piante di prima",
    pin: "Tieni in alto", pinned: "In evidenza", photo: "Aggiungi foto", other_photo: "Altra foto", no_photo: "Togli foto", photo_alt: "Foto della nota", save: "Salva", saving: "Salvo…", cancel: "Annulla", edit: "Modifica", remove: "Elimina", removed: "Nota eliminata.", undo: "Annulla",
    search: "Cerca nelle tue note", show: "Mostra", all: "Tutto", own: "Solo il quaderno", empty: "Il tuo quaderno è ancora vuoto. Scrivi quello che vuoi ricordare: quale varietà era buona, dove batte il sole o che cosa farai diversamente l'anno prossimo.", nothing: "Nessuna nota trovata.", more: "Mostra altro",
    diary: "Dal tuo diario", plant: "Con la pianta", review: "Valutazione", need: "Prima scrivi qualcosa o aggiungi una foto.", failed: "Non ha funzionato. Riprova.", load_failed: "Non è stato possibile caricare le note.", again: "Riprova",
  },
  pl: {
    write: "Napisz notatkę", new_title: "Nowa notatka", edit_title: "Zmień notatkę", title: "Tytuł", optional: "Opcjonalnie", text: "Notatka", text_hint: "Pomysł, spostrzeżenie albo coś na przyszły rok", date: "Data", about: "Czego dotyczy?", whole: "Cały ogród", beds: "Grządki", plants: "Rośliny", past: "Dawne rośliny",
    pin: "Trzymaj na górze", pinned: "Przypięte", photo: "Dodaj zdjęcie", other_photo: "Inne zdjęcie", no_photo: "Usuń zdjęcie", photo_alt: "Zdjęcie do notatki", save: "Zapisz", saving: "Zapisuję…", cancel: "Anuluj", edit: "Zmień", remove: "Usuń", removed: "Usunięto notatkę.", undo: "Cofnij",
    search: "Szukaj w notatkach", show: "Pokaż", all: "Wszystko", own: "Tylko notatnik", empty: "Twój notatnik jest jeszcze pusty. Zapisz to, co chcesz zapamiętać: która odmiana smakowała, gdzie pada słońce albo co zrobisz inaczej za rok.", nothing: "Nie znaleziono notatek.", more: "Pokaż więcej",
    diary: "Z dziennika ogrodu", plant: "Przy roślinie", review: "Ocena", need: "Najpierw coś napisz lub dodaj zdjęcie.", failed: "Nie udało się. Spróbuj ponownie.", load_failed: "Nie udało się wczytać notatek.", again: "Spróbuj ponownie",
  },
  pt: {
    write: "Escrever uma nota", new_title: "Nova nota", edit_title: "Alterar nota", title: "Título", optional: "Opcional", text: "Nota", text_hint: "Uma ideia, algo em que reparou ou algo para o próximo ano", date: "Data", about: "É sobre o quê?", whole: "A horta toda", beds: "Canteiros", plants: "Plantas", past: "Plantas anteriores",
    pin: "Manter no topo", pinned: "Afixadas", photo: "Juntar foto", other_photo: "Outra foto", no_photo: "Retirar foto", photo_alt: "Foto da nota", save: "Guardar", saving: "A guardar…", cancel: "Cancelar", edit: "Alterar", remove: "Eliminar", removed: "Nota eliminada.", undo: "Anular",
    search: "Procurar nas suas notas", show: "Mostrar", all: "Tudo", own: "Só o caderno", empty: "O seu caderno ainda está vazio. Escreva o que quer recordar: que variedade era boa, onde bate o sol ou o que vai fazer de outra forma no próximo ano.", nothing: "Nenhuma nota encontrada.", more: "Mostrar mais",
    diary: "Do seu diário", plant: "Junto à planta", review: "Avaliação", need: "Escreva primeiro alguma coisa ou junte uma foto.", failed: "Não resultou. Tente de novo.", load_failed: "Não foi possível carregar as suas notas.", again: "Tentar de novo",
  },
  es: {
    write: "Escribir una nota", new_title: "Nota nueva", edit_title: "Cambiar la nota",
    title: "Título", optional: "Opcional", text: "Nota",
    text_hint: "Una idea, algo que has visto o algo para el año que viene", date: "Fecha",
    about: "¿De qué trata?", whole: "Todo el huerto", beds: "Bancales", plants: "Plantas", past: "Plantas anteriores",
    pin: "Mantener arriba", pinned: "Fijada",
    photo: "Añadir foto", other_photo: "Otra foto", no_photo: "Quitar foto", photo_alt: "Foto de la nota",
    save: "Guardar", saving: "Guardando…", cancel: "Cancelar", edit: "Cambiar", remove: "Eliminar",
    removed: "Nota eliminada.", undo: "Deshacer",
    search: "Buscar en tus notas", show: "Mostrar", all: "Todo", own: "Solo el cuaderno",
    empty: "Tu cuaderno todavía está vacío. Apunta lo que quieras recordar: qué variedad estaba rica, dónde da el sol o qué harás distinto el año que viene.",
    nothing: "No se han encontrado notas.", more: "Ver más",
    diary: "De tu diario de cultivo", plant: "De la planta", review: "Valoración",
    need: "Escribe algo antes o añade una foto.", failed: "No ha funcionado. Inténtalo de nuevo.",
    load_failed: "No se han podido cargar tus notas.", again: "Reintentar",
  },
  gl: {
    write: "Escribir unha nota", new_title: "Nota nova", edit_title: "Cambiar a nota",
    title: "Título", optional: "Opcional", text: "Nota",
    text_hint: "Unha idea, algo que viches ou algo para o ano que vén", date: "Data",
    about: "De que trata?", whole: "Toda a horta", beds: "Bancais", plants: "Plantas", past: "Plantas anteriores",
    pin: "Manter arriba", pinned: "Fixada",
    photo: "Engadir foto", other_photo: "Outra foto", no_photo: "Quitar foto", photo_alt: "Foto da nota",
    save: "Gardar", saving: "Gardando…", cancel: "Cancelar", edit: "Cambiar", remove: "Eliminar",
    removed: "Nota eliminada.", undo: "Desfacer",
    search: "Buscar nas túas notas", show: "Mostrar", all: "Todo", own: "Só o caderno",
    empty: "O teu caderno aínda está baleiro. Apunta o que queiras lembrar: que variedade estaba rica, onde dá o sol ou que farás distinto o ano que vén.",
    nothing: "Non se atoparon notas.", more: "Ver máis",
    diary: "Do teu diario de cultivo", plant: "Da planta", review: "Valoración",
    need: "Escribe algo antes ou engade unha foto.", failed: "Non funcionou. Téntao de novo.",
    load_failed: "Non se puideron cargar as túas notas.", again: "Tentar de novo",
  },
};
const PAGE = 30; // notes at a time

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// So a search for "creme" finds "crème".
const plain = (value) => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

class MoestuinNotebook extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._query = "";
    this._show = ""; // "", "own", "plant:<uid>" or "bed:<id>"
    this._limit = PAGE;
    this._urls = {};
    this._draft = null; // the note being written: { note_id, title, text, date, about, photo, pinned, file, preview }
    this._message = null; // { text, undo } or { text, error }
    // Set before the element was defined? Then run them through the setters now.
    for (const key of ["context", "about"]) {
      if (!Object.prototype.hasOwnProperty.call(this, key)) continue;
      const value = this[key];
      delete this[key];
      this[key] = value;
    }
  }

  // context: { hass, language, locale, dark, state, today, actions, icon, upload }
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!old || old.language !== context.language) this._build();
    if (!old || old.state !== context.state) this._load();
  }

  get context() {
    return this._context;
  }

  // Start a note about this plant. Something that was being written is kept.
  set about(uid) {
    if (!this._draft) this._write({ about: `plant:${uid}` });
    else this._focusForm();
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  get _plants() {
    return this._context.state?.attributes.plants || [];
  }

  get _beds() {
    return this._context.state?.attributes.beds || [];
  }

  async _load() {
    const request = (this._request = (this._request || 0) + 1);
    try {
      const data = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/notebook" });
      if (request !== this._request) return; // a newer answer is on its way
      this._data = data;
      this._loadFailed = false;
    } catch (err) {
      if (request !== this._request) return;
      console.error("Harvestino: could not load the notes", err);
      this._loadFailed = !this._data;
    }
    this._drawTools();
    this._drawList();
  }

  // ---------- drawing ----------

  // The form, the tools and the list are drawn apart, so nobody loses the text they are writing.
  _build() {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="book"><div id="form"></div><div id="message" role="status"></div><div id="tools"></div><div id="list"></div></div>`;
    this._drawForm();
    this._drawMessage();
    this._drawTools();
    this._drawList();
  }

  _part(id) {
    return this.shadowRoot.getElementById(id);
  }

  _on(part, selector, event, handler) {
    part.querySelectorAll(selector).forEach((el) => el.addEventListener(event, () => handler(el)));
  }

  // Everything a note can be about, as options of a select.
  _subjects(chosen) {
    const t = this._t;
    const option = (value, label) => `<option value="${esc(value)}" ${value === chosen ? "selected" : ""}>${esc(label)}</option>`;
    const bedOf = (p) => this._beds.find((b) => b.id === p.bed_id)?.name;
    const group = (label, options) => (options.length ? `<optgroup label="${esc(label)}">${options.join("")}</optgroup>` : "");
    const byName = [...this._plants].sort((a, b) => a.name.localeCompare(b.name));
    return group(t.plants, byName.filter((p) => !p.harvested).map((p) => option(`plant:${p.uid}`, [p.name, bedOf(p)].filter(Boolean).join(", "))))
      + group(t.beds, this._beds.map((b) => option(`bed:${b.id}`, b.name)))
      + group(t.past, byName.filter((p) => p.harvested).map((p) => option(`plant:${p.uid}`, [p.name, p.year].filter(Boolean).join(", "))));
  }

  _drawForm() {
    const part = this._part("form");
    const t = this._t;
    const d = this._draft;
    if (!d) {
      part.innerHTML = `<button class="primary" id="write"><ha-icon icon="mdi:pencil-outline"></ha-icon>${esc(t.write)}</button>`;
      this._on(part, "#write", "click", () => this._write());
      return;
    }
    const photo = d.preview || (d.photo && this._url(d.photo));
    part.innerHTML = `<form class="card">
      <h3>${esc(d.note_id ? t.edit_title : t.new_title)}</h3>
      <label>${esc(t.text)}<textarea name="text" rows="5" maxlength="10000" placeholder="${esc(t.text_hint)}">${esc(d.text)}</textarea></label>
      <div class="duo">
        <label>${esc(t.title)}<input name="title" maxlength="120" placeholder="${esc(t.optional)}" value="${esc(d.title)}"></label>
        <label>${esc(t.date)}<input name="date" type="date" required value="${esc(d.date)}"></label>
      </div>
      <label>${esc(t.about)}<select name="about"><option value="">${esc(t.whole)}</option>${this._subjects(d.about)}</select></label>
      ${photo ? `<img class="photo" src="${esc(photo)}" alt="${esc(t.photo_alt)}">` : ""}
      <div class="row">
        <label class="pill"><ha-icon icon="mdi:camera-plus-outline"></ha-icon>${esc(photo || d.photo ? t.other_photo : t.photo)}<input type="file" accept="image/*" name="file"></label>
        ${d.photo || d.file ? `<button type="button" class="quiet" id="no-photo">${esc(t.no_photo)}</button>` : ""}
        <label class="tick"><input type="checkbox" name="pinned" ${d.pinned ? "checked" : ""}>${esc(t.pin)}</label>
      </div>
      <div role="alert">${this._error ? `<p class="error">${esc(this._error)}</p>` : ""}</div>
      <div class="row"><button class="primary" ${this._busy ? "disabled" : ""}>${esc(this._busy ? t.saving : t.save)}</button>
        <button type="button" class="quiet" id="cancel" ${this._busy ? "disabled" : ""}>${esc(t.cancel)}</button></div>
    </form>`;
    const form = part.querySelector("form");
    for (const name of ["text", "title", "date", "about"]) form.elements[name].addEventListener("input", (ev) => (d[name] = ev.target.value));
    form.elements.pinned.addEventListener("change", (ev) => (d.pinned = ev.target.checked));
    form.elements.file.addEventListener("change", (ev) => ev.target.files?.[0] && this._choosePhoto(ev.target.files[0]));
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      this._save();
    });
    this._on(part, "#no-photo", "click", () => this._choosePhoto(null));
    this._on(part, "#cancel", "click", () => this._close());
  }

  _drawMessage() {
    const part = this._part("message");
    const m = this._message;
    part.innerHTML = m ? `<div class="message ${m.undo ? "" : "error"}"><span>${esc(m.text)}</span>${m.undo ? `<button class="quiet" id="undo">${esc(this._t.undo)}</button>` : ""}</div>` : "";
    this._on(part, "#undo", "click", () => this._undo(m.undo));
  }

  _drawTools() {
    const part = this._part("tools");
    const t = this._t;
    if (!this._data || !(this._data.notes.length + this._data.elsewhere.length)) {
      part.innerHTML = "";
      return;
    }
    // Drawn before: only the choices can have changed, and someone may be typing in the search box.
    const choices = `<option value="">${esc(t.all)}</option><option value="own" ${this._show === "own" ? "selected" : ""}>${esc(t.own)}</option>${this._subjects(this._show)}`;
    const select = part.querySelector("select");
    if (select) {
      if (this.shadowRoot.activeElement !== select) select.innerHTML = choices;
      return;
    }
    part.innerHTML = `<div class="duo tools"><label>${esc(t.search)}<input type="search" value="${esc(this._query)}"></label>
      <label>${esc(t.show)}<select>${choices}</select></label></div>`;
    part.querySelector("input").addEventListener("input", (ev) => this._filter({ _query: ev.target.value }));
    part.querySelector("select").addEventListener("change", (ev) => this._filter({ _show: ev.target.value }));
  }

  _filter(change) {
    Object.assign(this, change, { _limit: PAGE });
    this._drawList();
  }

  _found() {
    const plants = new Map(this._plants.map((p) => [p.uid, p]));
    const beds = new Map(this._beds.map((b) => [b.id, b]));
    const all = [...this._data.notes, ...this._data.elsewhere].map((note) => ({
      ...note, plant: plants.get(note.plant_id), bed: beds.get(note.bed_id),
    }));
    const [kind, id] = this._show.split(":");
    const words = plain(this._query).split(/\s+/).filter(Boolean);
    return all
      .filter((note) => !kind || (kind === "own" ? !note.kind : note[`${kind}_id`] === id))
      .filter((note) => {
        const text = plain([note.title, note.text, note.plant?.name, note.bed?.name].join(" "));
        return words.every((word) => text.includes(word));
      })
      .sort((a, b) => Boolean(b.pinned) - Boolean(a.pinned) || (b.date || "").localeCompare(a.date || ""));
  }

  _drawList() {
    const part = this._part("list");
    const t = this._t;
    if (this._loadFailed) {
      part.innerHTML = `<p class="error">${esc(t.load_failed)}</p><button class="quiet" id="again">${esc(t.again)}</button>`;
      this._on(part, "#again", "click", () => this._load());
      return;
    }
    if (!this._data) return;
    if (!(this._data.notes.length + this._data.elsewhere.length)) {
      part.innerHTML = this._draft ? "" : `<p class="muted">${esc(t.empty)}</p>`;
      return;
    }
    const found = this._found();
    let last = null;
    const rows = found.slice(0, this._limit).map((note) => {
      const head = note.pinned ? t.pinned : note.date ? this._date(note.date, { month: "long", year: "numeric" }) : "";
      const title = head && head !== last ? `<h3>${esc(head)}</h3>` : "";
      last = head;
      return title + this._note(note);
    });
    part.innerHTML = rows.length
      ? rows.join("") + (found.length > this._limit ? `<button class="quiet more" id="more">${esc(t.more)}</button>` : "")
      : `<p class="muted">${esc(t.nothing)}</p>`;
    this._on(part, "[data-edit]", "click", (el) => this._edit(el.dataset.edit));
    this._on(part, "[data-delete]", "click", (el) => this._remove(el.dataset.delete));
    this._on(part, "#more", "click", () => {
      this._limit += PAGE;
      this._drawList();
    });
  }

  _note(note) {
    const t = this._t;
    // Several people write here: then it helps to know who.
    const together = new Set([...this._data.notes, ...this._data.elsewhere].map((n) => n.by).filter(Boolean)).size > 1;
    const photo = note.photo && this._url(note.photo);
    const about = note.plant ? `${this._context.icon(note.plant)}${esc(note.plant.name)}` : note.bed ? esc(note.bed.name) : "";
    const source = note.kind && (note.kind === "diary" ? `${t.diary}: ${this._context.actions[note.action] || note.action}` : t[note.kind]);
    const facts = [note.date && this._date(note.date, { weekday: "short", day: "numeric", month: "short", ...(note.pinned && { year: "numeric" }) }), source, together && note.by];
    return `<article class="card ${note.kind ? "elsewhere" : ""}">
      ${note.title ? `<h4>${esc(note.title)}</h4>` : ""}
      ${note.text ? `<p class="text">${esc(note.text)}</p>` : ""}
      ${photo ? `<a href="${esc(photo)}" target="_blank" rel="noopener"><img class="photo" src="${esc(photo)}" alt="${esc(t.photo_alt)}" loading="lazy"></a>` : ""}
      <div class="foot">${about ? `<span class="about">${about}</span>` : ""}<span class="muted">${facts.filter(Boolean).map(esc).join(" · ")}</span>
        ${note.kind ? "" : `<span class="actions"><button class="icon" data-edit="${esc(note.id)}" title="${esc(t.edit)}" aria-label="${esc(t.edit)}"><ha-icon icon="mdi:pencil-outline"></ha-icon></button>
          <button class="icon" data-delete="${esc(note.id)}" title="${esc(t.remove)}" aria-label="${esc(t.remove)}"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button></span>`}</div>
    </article>`;
  }

  _date(iso, options) {
    return inWords(new Date(`${iso}T12:00:00`).toLocaleDateString(localeFor(this._context.locale), options), this._context.locale);
  }

  // Turn a media-source id into a signed URL, and draw again once it is known.
  _url(id) {
    if (this._urls[id] === undefined) {
      this._urls[id] = null;
      this._context.hass
        .callWS({ type: "media_source/resolve_media", media_content_id: id })
        .then((res) => {
          this._urls[id] = res.url;
          this._drawList();
          if (this._draft?.photo === id) this._drawForm();
        })
        .catch(() => {}); // the photo was removed: the note works without it
    }
    return this._urls[id];
  }

  // ---------- writing ----------

  _write(values = {}) {
    this._draft = { title: "", text: "", date: this._context.today, about: /^(plant|bed):/.test(this._show) ? this._show : "", photo: null, pinned: false, ...values };
    this._error = "";
    this._message = null;
    this._drawForm();
    this._drawMessage();
    this._drawList();
    this._focusForm();
  }

  _focusForm() {
    const text = this.shadowRoot.querySelector("textarea");
    text?.focus({ preventScroll: true });
    text?.scrollIntoView({ block: "center" });
  }

  _edit(id) {
    const note = this._data.notes.find((n) => n.id === id);
    const about = note.plant_id ? `plant:${note.plant_id}` : note.bed_id ? `bed:${note.bed_id}` : "";
    this._write({ note_id: id, title: note.title || "", text: note.text || "", date: note.date, about, photo: note.photo, pinned: note.pinned });
  }

  _close() {
    if (this._draft?.preview) URL.revokeObjectURL(this._draft.preview);
    this._draft = null;
    this._error = "";
    this._drawForm();
    this._drawList();
  }

  _choosePhoto(file) {
    const d = this._draft;
    if (d.preview) URL.revokeObjectURL(d.preview);
    Object.assign(d, file ? { file, preview: URL.createObjectURL(file) } : { file: null, preview: null, photo: null });
    this._drawForm();
  }

  _send(data) {
    return this._context.hass.callService("moestuin", "save_note", data, undefined, false);
  }

  async _save() {
    const d = this._draft;
    const t = this._t;
    if (this._busy) return;
    this._error = d.text.trim() || d.title.trim() || d.photo || d.file ? "" : t.need;
    if (this._error) return this._drawForm();
    this._busy = true;
    this._drawForm();
    try {
      if (d.file) {
        d.photo = await this._context.upload(d.file);
        d.file = null; // when saving fails, the photo is not sent again
      }
      const [kind, id] = d.about.split(":");
      await this._send({
        ...(d.note_id && { note_id: d.note_id }), title: d.title, text: d.text, date: d.date, pinned: d.pinned,
        photo: d.photo || "", plant: kind === "plant" ? id : "", bed: kind === "bed" ? id : "",
      });
      this._busy = false;
      this._close();
      await this._load();
    } catch (err) {
      console.error("Harvestino: could not save the note", err);
      this._busy = false;
      this._error = err?.code === "plus_needed" ? err.message : t.failed;
      this._drawForm();
    }
  }

  async _remove(id) {
    const note = this._data.notes.find((n) => n.id === id);
    if (!(await sure({ language: this._context.language, dark: Boolean(this._context.dark), name: quoted(note.title || note.text) }))) return;
    try {
      await this._context.hass.callService("moestuin", "delete_note", { note_id: id }, undefined, false);
      if (this._draft?.note_id === id) this._close();
      this._message = { text: this._t.removed, undo: note };
    } catch (err) {
      console.error("Harvestino: could not delete the note", err);
      this._message = { text: this._t.failed };
    }
    this._drawMessage();
    await this._load();
  }

  async _undo(note) {
    this._message = null;
    try {
      await this._send({
        title: note.title || "", text: note.text || "", date: note.date, pinned: note.pinned,
        photo: note.photo || "", plant: note.plant_id || "", bed: note.bed_id || "", pruning: note.pruning || "",
      });
    } catch (err) {
      console.error("Harvestino: could not put the note back", err);
      this._message = { text: this._t.failed };
    }
    this._drawMessage();
    await this._load();
  }
}

const STYLES = `
  :host { display: block; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --paper: #fbf6e6; --line: rgba(120,130,100,0.35); --warn: #a8442f; }
  :host([dark]) { color-scheme: dark; --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --paper: #302d22; --warn: #f0a08e; }
  * { box-sizing: border-box; }
  .book { color: var(--text); display: grid; gap: 14px; container-type: inline-size; }
  #form > .primary { justify-self: start; }
  #message:empty, #tools:empty, #list:empty, [role="alert"]:empty { display: none; }
  #list { display: grid; gap: 10px; }
  h3, h4, p { margin: 0; }
  h3 { font-size: 1.05rem; }
  #list h3 { margin-top: 8px; }
  #list h3::first-letter { text-transform: uppercase; }
  h4 { font-size: 1.05rem; overflow-wrap: anywhere; }
  .muted { color: var(--muted); font-size: 0.9rem; line-height: 1.45; }
  .card { background: var(--paper); border: 1px solid var(--line); border-radius: 18px; padding: 14px 16px; display: grid; gap: 10px; }
  .elsewhere { background: none; }
  .text { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.5; max-width: 75ch; }
  .photo { display: block; max-width: 100%; max-height: 260px; border-radius: 12px; }
  a { justify-self: start; }
  .foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; min-height: 40px; }
  .about { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; }
  .about .ci, .about img { width: 26px; height: 26px; flex: none; }
  .actions { margin-left: auto; display: flex; }
  .duo { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 10px 14px; }
  label { display: grid; gap: 5px; font-size: 0.9rem; font-weight: 700; min-width: 0; }
  input, select, textarea { font: inherit; font-size: 1rem; font-weight: 400; color: inherit; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 9px 12px; width: 100%; min-height: 44px; }
  textarea { resize: vertical; line-height: 1.5; }
  .row { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; }
  button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; padding: 0; }
  button:disabled { cursor: default; opacity: 0.55; }
  :focus-visible, .pill:focus-within { outline: 3px solid var(--green); outline-offset: 2px; }
  .primary { display: inline-flex; align-items: center; gap: 8px; background: var(--green-dark); color: var(--surface); font-weight: 700; border-radius: 999px; padding: 10px 20px; min-height: 44px; }
  .quiet { color: var(--green-dark); font-weight: 700; padding: 10px 12px; min-height: 44px; border-radius: 999px; }
  .more { justify-self: center; }
  .icon { width: 44px; height: 40px; border-radius: 12px; color: var(--muted); --mdc-icon-size: 21px; }
  .icon:hover { background: var(--soft); color: var(--text); }
  .pill { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; background: var(--soft); border-radius: 999px; padding: 9px 16px; min-height: 44px; }
  .pill input { position: absolute; width: 1px; height: 1px; min-height: 0; padding: 0; opacity: 0; }
  .tick { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; min-height: 44px; }
  .tick input { width: 20px; height: 20px; min-height: 0; accent-color: var(--green); }
  .message { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; background: var(--soft); border-radius: 14px; padding: 4px 16px; min-height: 48px; }
  .error { color: var(--warn); font-weight: 700; }
`;

if (!customElements.get("moestuin-notebook")) customElements.define("moestuin-notebook", MoestuinNotebook);
