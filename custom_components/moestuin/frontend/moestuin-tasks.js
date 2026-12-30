/*
 * Harvestino tasks: what the user wants to do, once or repeating, with a tick and a way to put it off.
 * On the Today page only what is to do now; above the activity calendar everything, with a form.
 * Used by moestuin-card.js, which keeps one element alive so a half-written task survives.
 * Also has <moestuin-later>, the choice of a later day, which moestuin-activities.js uses too.
 * The tasks are kept in tasks.py.
 */

const TEXTS = {
  nl: {
    title: "Eigen taken", now: "Vandaag te doen", add: "Taak toevoegen", new_title: "Nieuwe taak", edit_title: "Taak aanpassen",
    empty: "Zet hier wat je zelf wilt onthouden, zoals elke zaterdag gras maaien of één keer de kas schoonmaken. Je krijgt een melding op de dag zelf.",
    what: "Wat wil je doen?", what_hint: "Bijvoorbeeld gras maaien", date: "Wanneer?", first: "Eerste keer", next: "Volgende keer",
    repeat: "Herhalen", once: "Eén keer", every: "Elke", units: { day: ["dag", "dagen"], week: ["week", "weken"], month: ["maand", "maanden"], year: ["jaar", "jaar"] },
    until: "Tot en met", optional: "Mag leeg blijven", about: "Hoort bij", whole: "De hele tuin", beds: "Bedden", plants: "Planten", note: "Notitie",
    save: "Opslaan", saving: "Opslaan…", cancel: "Annuleren", edit: "Aanpassen", remove: "Verwijderen",
    done: "Gedaan", later: "Uitstellen", finished: "Afgerond", again: "Opnieuw",
    ticked: (name) => `${name}: gedaan.`, ticked_next: (name, day) => `${name}: gedaan. Volgende keer ${day}.`, moved: (name, day) => `${name}: uitgesteld tot ${day}.`, removed: "Taak verwijderd.", undo: "Ongedaan maken",
    today: "vandaag", tomorrow: "morgen", since: (day) => `sinds ${day}`, last: (day) => `laatst gedaan ${day}`, till: (day) => `tot en met ${day}`,
    rhythm: (n, unit) => (n === 1 ? (unit[0] === "jaar" ? "elk jaar" : `elke ${unit[0]}`) : `elke ${n} ${unit[1]}`),
    choose: "Uitstellen tot", days: { 1: "Morgen", 7: "Over een week", 14: "Over twee weken" }, other: "Andere dag", ok: "Kies",
    failed: "Dat is niet gelukt. Probeer het nog eens.", ends_early: "De einddatum ligt voor de eerste keer.", load_failed: "Je taken konden niet worden geladen.", retry: "Opnieuw proberen",
  },
  en: {
    title: "Own tasks", now: "To do today", add: "Add task", new_title: "New task", edit_title: "Change task",
    empty: "Put here what you want to remember yourself, such as mowing the lawn every Saturday or cleaning the greenhouse once. You get a notification on the day itself.",
    what: "What do you want to do?", what_hint: "For example mow the lawn", date: "When?", first: "First time", next: "Next time",
    repeat: "Repeat", once: "Once", every: "Every", units: { day: ["day", "days"], week: ["week", "weeks"], month: ["month", "months"], year: ["year", "years"] },
    until: "Until", optional: "Optional", about: "Belongs to", whole: "The whole garden", beds: "Beds", plants: "Plants", note: "Note",
    save: "Save", saving: "Saving…", cancel: "Cancel", edit: "Change", remove: "Delete",
    done: "Done", later: "Put off", finished: "Finished", again: "Again",
    ticked: (name) => `${name}: done.`, ticked_next: (name, day) => `${name}: done. Next time ${day}.`, moved: (name, day) => `${name}: put off until ${day}.`, removed: "Task deleted.", undo: "Undo",
    today: "today", tomorrow: "tomorrow", since: (day) => `since ${day}`, last: (day) => `last done ${day}`, till: (day) => `until ${day}`,
    rhythm: (n, unit) => (n === 1 ? `every ${unit[0]}` : `every ${n} ${unit[1]}`),
    choose: "Put off until", days: { 1: "Tomorrow", 7: "In a week", 14: "In two weeks" }, other: "Another day", ok: "Choose",
    failed: "That did not work. Please try again.", ends_early: "The end date is before the first time.", load_failed: "Your tasks could not be loaded.", retry: "Try again",
  },
  fr: {
    title: "Mes tâches", now: "À faire aujourd'hui", add: "Ajouter une tâche", new_title: "Nouvelle tâche", edit_title: "Modifier la tâche",
    empty: "Notez ici ce dont vous voulez vous souvenir, comme tondre la pelouse chaque samedi ou nettoyer la serre une fois. Vous recevez une notification le jour même.",
    what: "Que voulez-vous faire ?", what_hint: "Par exemple tondre la pelouse", date: "Quand ?", first: "Première fois", next: "Prochaine fois",
    repeat: "Répéter", once: "Une fois", every: "Tous les", units: { day: ["jour", "jours"], week: ["semaine", "semaines"], month: ["mois", "mois"], year: ["an", "ans"] },
    until: "Jusqu'au", optional: "Facultatif", about: "Concerne", whole: "Tout le potager", beds: "Planches", plants: "Plantes", note: "Note",
    save: "Enregistrer", saving: "Enregistrement…", cancel: "Annuler", edit: "Modifier", remove: "Supprimer",
    done: "Fait", later: "Reporter", finished: "Terminées", again: "Refaire",
    ticked: (name) => `${name} : fait.`, ticked_next: (name, day) => `${name} : fait. Prochaine fois : ${day}.`, moved: (name, day) => `${name} : reporté à ${day}.`, removed: "Tâche supprimée.", undo: "Annuler",
    today: "aujourd'hui", tomorrow: "demain", since: (day) => `depuis ${day}`, last: (day) => `dernière fois ${day}`, till: (day) => `jusqu'au ${day}`,
    rhythm: (n, unit) => (n === 1 ? (unit[0] === "semaine" ? "chaque semaine" : `chaque ${unit[0]}`) : `${unit[0] === "semaine" ? "toutes" : "tous"} les ${n} ${unit[1]}`),
    choose: "Reporter à", days: { 1: "Demain", 7: "Dans une semaine", 14: "Dans deux semaines" }, other: "Autre jour", ok: "Choisir",
    failed: "Cela n'a pas fonctionné. Veuillez réessayer.", ends_early: "La date de fin est avant la première fois.", load_failed: "Vos tâches n'ont pas pu être chargées.", retry: "Réessayer",
  },
  de: {
    title: "Eigene Aufgaben", now: "Heute zu tun", add: "Aufgabe hinzufügen", new_title: "Neue Aufgabe", edit_title: "Aufgabe ändern",
    empty: "Notiere hier, woran du selbst denken möchtest, zum Beispiel jeden Samstag Rasen mähen oder einmal das Gewächshaus putzen. Am Tag selbst bekommst du eine Mitteilung.",
    what: "Was möchtest du tun?", what_hint: "Zum Beispiel Rasen mähen", date: "Wann?", first: "Erstes Mal", next: "Nächstes Mal",
    repeat: "Wiederholen", once: "Einmal", every: "Alle", units: { day: ["Tag", "Tage"], week: ["Woche", "Wochen"], month: ["Monat", "Monate"], year: ["Jahr", "Jahre"] },
    until: "Bis", optional: "Darf leer bleiben", about: "Gehört zu", whole: "Der ganze Garten", beds: "Beete", plants: "Pflanzen", note: "Notiz",
    save: "Speichern", saving: "Speichern…", cancel: "Abbrechen", edit: "Ändern", remove: "Löschen",
    done: "Erledigt", later: "Verschieben", finished: "Abgeschlossen", again: "Noch einmal",
    ticked: (name) => `${name}: erledigt.`, ticked_next: (name, day) => `${name}: erledigt. Nächstes Mal: ${day}.`, moved: (name, day) => `${name}: verschoben auf ${day}.`, removed: "Aufgabe gelöscht.", undo: "Rückgängig",
    today: "heute", tomorrow: "morgen", since: (day) => `seit ${day}`, last: (day) => `zuletzt erledigt: ${day}`, till: (day) => `bis ${day}`,
    rhythm: (n, unit) => (n === 1 ? { Tag: "jeden Tag", Woche: "jede Woche", Monat: "jeden Monat", Jahr: "jedes Jahr" }[unit[0]] : `alle ${n} ${unit[1]}`),
    choose: "Verschieben auf", days: { 1: "Morgen", 7: "In einer Woche", 14: "In zwei Wochen" }, other: "Anderer Tag", ok: "Wählen",
    failed: "Das hat nicht geklappt. Bitte versuche es noch einmal.", ends_early: "Das Enddatum liegt vor dem ersten Mal.", load_failed: "Deine Aufgaben konnten nicht geladen werden.", retry: "Erneut versuchen",
  },
};
const UNITS = ["day", "week", "month", "year"];

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const addDays = (iso, days) => {
  const day = new Date(`${iso}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
};

/** Choose a later day. Fires "later" with the day, or with null when the user changes their mind. */
class MoestuinLater extends HTMLElement {
  // options: { language, today }
  set options({ language, today }) {
    const t = TEXTS[language] || TEXTS.en;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    const tomorrow = addDays(today, 1);
    this.shadowRoot.innerHTML = `<style>${BASE}
      :host { display: block; width: 100%; }
      form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; background: var(--soft); border-radius: 14px; padding: 10px 12px; margin: 6px 0; }
      b { flex-basis: 100%; font-size: 0.9rem; }
      input { width: auto; }</style>
      <form><b>${esc(t.choose)}</b>
        ${Object.entries(t.days).map(([days, name]) => `<button type="button" class="chip" data-days="${days}">${esc(name)}</button>`).join("")}
        <input type="date" required min="${tomorrow}" aria-label="${esc(t.other)}"><button class="chip">${esc(t.ok)}</button>
        <button type="button" class="quiet">${esc(t.cancel)}</button></form>`;
    const tell = (day) => this.dispatchEvent(new CustomEvent("later", { detail: day }));
    this.shadowRoot.querySelectorAll("[data-days]").forEach((el) => el.addEventListener("click", () => tell(addDays(today, Number(el.dataset.days)))));
    this.shadowRoot.querySelector(".quiet").addEventListener("click", () => tell(null));
    this.shadowRoot.querySelector("form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      tell(this.shadowRoot.querySelector("input").value);
    });
  }

  focus() {
    this.shadowRoot?.querySelector("button")?.focus({ preventScroll: true });
  }
}

class MoestuinTasks extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tasks = null;
    this._draft = null; // the task being written
    this._later = null; // the task being put off
    this._message = null; // { text, undo } or { text, error: true }
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, locale, dark, state, today, compact, icon }
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!old || old.language !== context.language || old.compact !== context.compact) this._build();
    else if (old.today !== context.today) this._drawList();
    if (!old || old.state !== context.state) this._load();
  }

  get context() {
    return this._context;
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  get _garden() {
    return this._context.state?.attributes || {};
  }

  async _load() {
    const request = (this._request = (this._request || 0) + 1);
    try {
      const { tasks } = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/tasks" });
      if (request !== this._request) return; // a newer answer is on its way
      this._tasks = tasks;
      this._loadFailed = false;
    } catch (err) {
      if (request !== this._request) return;
      console.error("Harvestino: could not load the tasks", err);
      this._loadFailed = !this._tasks;
    }
    this._drawList();
  }

  // ---------- drawing ----------

  // The form and the list are drawn apart, so nobody loses the text they are writing.
  _build() {
    this.shadowRoot.innerHTML = `<style>${BASE}${STYLES}</style><section class="${this._context.compact ? "now" : ""}"><div id="list"></div><div id="message" role="status"></div><div id="form"></div></section>`;
    this._drawList();
    this._drawMessage();
    this._drawForm();
  }

  _part(id) {
    return this.shadowRoot.getElementById(id);
  }

  _on(part, selector, handler) {
    part.querySelectorAll(selector).forEach((el) => el.addEventListener("click", () => handler(el)));
  }

  _day(iso) {
    const { today, locale } = this._context;
    if (iso === today) return this._t.today;
    if (iso === addDays(today, 1)) return this._t.tomorrow;
    return new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", ...(iso.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }) });
  }

  // Nothing to do now: then the Today page stays as it was.
  _show() {
    this.shadowRoot.querySelector("section").hidden = this._context.compact && !this._message && !this._part("list").childElementCount;
  }

  _drawList() {
    const part = this._part("list");
    const t = this._t;
    const { today, compact } = this._context;
    if (this._loadFailed) {
      part.innerHTML = compact ? "" : `<h3>${esc(t.title)}</h3><p class="error">${esc(t.load_failed)}</p><button class="quiet" id="retry">${esc(t.retry)}</button>`;
      this._on(part, "#retry", () => this._load());
      return this._show();
    }
    if (!this._tasks) return this._show();
    const open = this._tasks.filter((task) => !task.done_on && (!compact || task.date <= today)).sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
    const finished = compact ? [] : this._tasks.filter((task) => task.done_on).sort((a, b) => b.done_on.localeCompare(a.done_on));
    part.innerHTML = compact && !open.length ? "" : `<h3>${esc(compact ? t.now : t.title)}</h3>
      ${open.length ? `<ul>${open.map((task) => this._row(task)).join("")}</ul>` : finished.length ? "" : `<p class="muted">${esc(t.empty)}</p>`}
      ${finished.length ? `<details ${this._open ? "open" : ""}><summary>${esc(t.finished)} (${finished.length})</summary><ul>${finished.map((task) => this._finished(task)).join("")}</ul></details>` : ""}`;
    part.querySelector("details")?.addEventListener("toggle", (ev) => (this._open = ev.target.open));
    this._on(part, "[data-done]", (el) => this._done(this._find(el.dataset.done)));
    this._on(part, "[data-later]", (el) => {
      this._later = this._later === el.dataset.later ? null : el.dataset.later;
      this._drawList();
      this._part("list").querySelector("moestuin-later")?.focus();
    });
    this._on(part, "[data-edit]", (el) => this._edit(this._find(el.dataset.edit)));
    this._on(part, "[data-delete]", (el) => this._remove(this._find(el.dataset.delete)));
    const later = part.querySelector("moestuin-later");
    if (later) {
      later.options = this._context;
      later.toggleAttribute("dark", this._context.dark);
      later.addEventListener("later", (ev) => this._postpone(this._find(this._later), ev.detail));
    }
    this._show();
  }

  _find(id) {
    return this._tasks.find((task) => task.id === id);
  }

  _about(task) {
    return (task.plant_id && this._garden.plants?.find((p) => p.uid === task.plant_id)) || (task.bed_id && this._garden.beds?.find((b) => b.id === task.bed_id)) || null;
  }

  _row(task) {
    const t = this._t;
    const { today, compact } = this._context;
    const late = task.date < today;
    const about = this._about(task);
    const info = [
      about?.name, task.every && t.rhythm(task.every, t.units[task.unit]), task.until && !compact && t.till(this._day(task.until)),
      task.done?.length && !compact && t.last(this._day(task.done.at(-1))),
    ].filter(Boolean);
    return `<li>
      <span class="who"><b>${esc(task.title)}</b> <em class="${late || task.date === today ? "due" : ""}">${esc(late ? t.since(this._day(task.date)) : this._day(task.date))}</em>
        ${info.length ? `<span class="muted">${esc(info.join(" · "))}</span>` : ""}${task.notes ? `<span class="muted note">${esc(task.notes)}</span>` : ""}</span>
      <span class="actions">
        ${compact ? "" : `<button class="icon" data-edit="${esc(task.id)}" title="${esc(t.edit)}" aria-label="${esc(`${t.edit}: ${task.title}`)}"><ha-icon icon="mdi:pencil-outline"></ha-icon></button>
        <button class="icon" data-delete="${esc(task.id)}" title="${esc(t.remove)}" aria-label="${esc(`${t.remove}: ${task.title}`)}"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button>`}
        <button class="quiet" data-later="${esc(task.id)}" aria-expanded="${this._later === task.id}" aria-label="${esc(`${t.later}: ${task.title}`)}">${esc(t.later)}</button>
        <button class="chip" data-done="${esc(task.id)}" aria-label="${esc(`${t.done}: ${task.title}`)}">${esc(t.done)}</button>
      </span>
      ${this._later === task.id ? "<moestuin-later></moestuin-later>" : ""}</li>`;
  }

  _finished(task) {
    const t = this._t;
    return `<li><span class="who">${esc(task.title)} <span class="muted">${esc(this._day(task.done_on))}</span></span>
      <span class="actions"><button class="quiet" data-edit="${esc(task.id)}">${esc(t.again)}</button>
      <button class="icon" data-delete="${esc(task.id)}" title="${esc(t.remove)}" aria-label="${esc(`${t.remove}: ${task.title}`)}"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button></span></li>`;
  }

  _drawMessage() {
    const part = this._part("message");
    const m = this._message;
    part.innerHTML = m ? `<div class="message ${m.error ? "error" : ""}"><span>${esc(m.text)}</span>${m.undo ? `<button class="quiet" id="undo">${esc(this._t.undo)}</button>` : ""}</div>` : "";
    this._on(part, "#undo", () => this._try(m.undo));
    this._show();
  }

  _drawForm() {
    const part = this._part("form");
    const t = this._t;
    const d = this._draft;
    if (this._context.compact) {
      part.innerHTML = "";
      return;
    }
    if (!d) {
      part.innerHTML = `<button class="primary" id="add"><ha-icon icon="mdi:plus"></ha-icon>${esc(t.add)}</button>`;
      this._on(part, "#add", () => this._write());
      return;
    }
    const option = (value, label, chosen) => `<option value="${esc(value)}" ${value === chosen ? "selected" : ""}>${esc(label)}</option>`;
    const group = (label, options) => (options.length ? `<optgroup label="${esc(label)}">${options.join("")}</optgroup>` : "");
    const plants = [...(this._garden.plants || [])].filter((p) => !p.harvested || `plant:${p.uid}` === d.about).sort((a, b) => a.name.localeCompare(b.name));
    const beds = this._garden.beds || [];
    part.innerHTML = `<form class="card">
      <h3>${esc(d.task_id ? t.edit_title : t.new_title)}</h3>
      <label>${esc(t.what)}<input name="title" required maxlength="120" placeholder="${esc(t.what_hint)}" value="${esc(d.title)}"></label>
      <div class="duo">
        <label>${esc(!d.repeat ? t.date : d.task_id ? t.next : t.first)}<input name="date" type="date" required value="${esc(d.date)}"></label>
        <label>${esc(t.repeat)}<span class="every"><select name="repeat" aria-label="${esc(t.repeat)}">${option("", t.once, d.repeat ? "yes" : "")}${option("yes", t.every, d.repeat ? "yes" : "")}</select>
          ${d.repeat ? `<input name="every" type="number" min="1" max="365" required value="${esc(d.every)}" aria-label="${esc(t.every)}"><select name="unit" aria-label="${esc(t.units[d.unit][1])}">${UNITS.map((unit) => option(unit, t.units[unit][Number(d.every) === 1 ? 0 : 1], d.unit)).join("")}</select>` : ""}</span></label>
        ${d.repeat ? `<label>${esc(t.until)}<input name="until" type="date" value="${esc(d.until)}" aria-describedby="hint"><small id="hint">${esc(t.optional)}</small></label>` : ""}
        <label>${esc(t.about)}<select name="about">${option("", t.whole, d.about)}${group(t.plants, plants.map((p) => option(`plant:${p.uid}`, [p.name, beds.find((b) => b.id === p.bed_id)?.name].filter(Boolean).join(", "), d.about)))}${group(t.beds, beds.map((b) => option(`bed:${b.id}`, b.name, d.about)))}</select></label>
      </div>
      <label>${esc(t.note)}<textarea name="notes" rows="2" maxlength="2000" placeholder="${esc(t.optional)}">${esc(d.notes)}</textarea></label>
      <div role="alert">${this._error ? `<p class="error">${esc(this._error)}</p>` : ""}</div>
      <div class="row"><button class="primary" ${this._busy ? "disabled" : ""}>${esc(this._busy ? t.saving : t.save)}</button>
        <button type="button" class="quiet" id="cancel" ${this._busy ? "disabled" : ""}>${esc(t.cancel)}</button></div>
    </form>`;
    const form = part.querySelector("form");
    for (const name of ["title", "date", "every", "unit", "until", "about", "notes"]) form.elements[name]?.addEventListener("input", (ev) => (d[name] = ev.target.value));
    form.elements.repeat.addEventListener("change", (ev) => {
      d.repeat = Boolean(ev.target.value);
      this._drawForm();
      this._part("form").querySelector("[name=repeat]").focus();
    });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      this._save();
    });
    this._on(part, "#cancel", () => this._close());
  }

  // ---------- changing ----------

  _write(values = {}) {
    this._draft = { title: "", date: this._context.today, repeat: false, every: 1, unit: "week", until: "", about: "", notes: "", ...values };
    this._error = "";
    this._message = null;
    this._drawMessage();
    this._drawForm();
    const title = this.shadowRoot.querySelector("[name=title]");
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: "center" });
  }

  _edit(task) {
    this._write({
      task_id: task.id, title: task.title, date: task.done_on ? this._context.today : task.date, repeat: Boolean(task.every) && !task.done_on,
      every: task.every || 1, unit: task.unit || "week", until: task.done_on ? "" : task.until || "", notes: task.notes || "",
      about: task.plant_id ? `plant:${task.plant_id}` : task.bed_id ? `bed:${task.bed_id}` : "", finished: Boolean(task.done_on), was: task.date,
    });
  }

  _close() {
    this._draft = null;
    this._drawForm();
  }

  _call(service, data) {
    return this._context.hass.callService("moestuin", service, data, undefined, false);
  }

  async _save() {
    const d = this._draft;
    if (this._busy) return;
    if (d.repeat && d.until && d.until < d.date) {
      this._error = this._t.ends_early;
      return this._drawForm();
    }
    const [kind, id] = d.about.split(":");
    const task = {
      title: d.title, date: d.date, every: d.repeat ? Number(d.every) : 0, unit: d.repeat ? d.unit : "", until: (d.repeat && d.until) || "",
      notes: d.notes, plant: kind === "plant" ? id : "", bed: kind === "bed" ? id : "",
    };
    // A finished task that is done again on the same day is a new one; otherwise nothing would change.
    if (d.task_id && !(d.finished && d.was === d.date)) task.task_id = d.task_id;
    this._error = "";
    this._busy = true;
    this._drawForm();
    try {
      await this._call("save_task", task);
      this._busy = false;
      this._close();
      await this._load();
    } catch (err) {
      console.error("Harvestino: could not save the task", err);
      this._busy = false;
      this._error = this._t.failed;
      this._drawForm();
    }
  }

  // Do something with a task; `message` is worked out afterwards, when the new date is known.
  async _try(work, message) {
    this._message = null;
    this._later = null;
    let failed = false;
    try {
      await work();
    } catch (err) {
      console.error("Harvestino: could not change the task", err);
      failed = true;
    }
    await this._load();
    this._message = failed ? { text: this._t.failed, error: true } : message?.() || null;
    this._drawMessage();
  }

  _done(task) {
    const t = this._t;
    return this._try(() => this._call("complete_task", { task_id: task.id }), () => {
      const now = this._find(task.id);
      return {
        text: now && !now.done_on ? t.ticked_next(task.title, this._day(now.date)) : t.ticked(task.title),
        undo: () => this._call("complete_task", { task_id: task.id, undo: true }),
      };
    });
  }

  _postpone(task, day) {
    if (!day || !task) {
      this._later = null;
      return this._drawList();
    }
    const { today } = this._context;
    return this._try(() => this._call("postpone_task", { task_id: task.id, date: day }), () => ({
      text: this._t.moved(task.title, this._day(day)),
      undo: task.date >= today ? () => this._call("postpone_task", { task_id: task.id, date: task.date }) : null,
    }));
  }

  _remove(task) {
    const { title, date, every, unit, until, notes, plant_id: plant, bed_id: bed } = task;
    if (this._draft?.task_id === task.id) this._close();
    return this._try(() => this._call("delete_task", { task_id: task.id }), () => ({
      text: this._t.removed,
      undo: task.done_on ? null : () => this._call("save_task", { title, date, every: every || 0, unit: unit || "", until: until || "", notes: notes || "", plant: plant || "", bed: bed || "" }),
    }));
  }
}

const BASE = `
  :host { --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.35); --warn: #a8442f; color: var(--text); }
  :host([dark]) { color-scheme: dark; --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --warn: #f0a08e; }
  * { box-sizing: border-box; }
  button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; padding: 0; }
  button:disabled { cursor: default; opacity: 0.55; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  input, select, textarea { font: inherit; font-size: 1rem; font-weight: 400; color: inherit; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 8px 12px; width: 100%; min-height: 44px; }
  .chip { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; min-height: 40px; padding: 6px 14px; font-weight: 700; font-size: 0.9rem; color: var(--green-dark); }
  .quiet { color: var(--green-dark); font-weight: 700; font-size: 0.9rem; padding: 6px 10px; min-height: 40px; border-radius: 12px; }
`;
const STYLES = `
  :host { display: block; }
  section { background: var(--surface); border-radius: 18px; padding: 14px 16px; margin-bottom: 14px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); display: grid; gap: 10px; }
  section.now { margin-top: 14px; }
  section[hidden] { display: none; }
  #message:empty, #form:empty, #list:empty, [role="alert"]:empty { display: none; }
  h3, p { margin: 0; }
  h3 { font-size: 1.08rem; }
  .muted { color: var(--muted); font-size: 0.9rem; line-height: 1.45; }
  p.muted { margin-top: 6px; }
  ul { list-style: none; margin: 6px 0 0; padding: 0; }
  li { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 8px 0; }
  li + li { border-top: 1px solid var(--line); }
  .who { flex: 1 1 210px; min-width: 0; line-height: 1.35; overflow-wrap: anywhere; }
  .who > .muted { display: block; }
  .note { white-space: pre-wrap; }
  em { font-style: normal; font-size: 0.82rem; font-weight: 700; color: var(--muted); margin-left: 4px; white-space: nowrap; }
  em.due { background: #fdf0c8; color: #5c4400; border-radius: 999px; padding: 2px 9px; }
  .actions { display: flex; align-items: center; margin-left: auto; }
  .actions .chip { background: var(--soft); border-color: transparent; }
  .icon { width: 40px; height: 40px; border-radius: 12px; color: var(--muted); --mdc-icon-size: 20px; }
  .icon:hover { background: var(--soft); color: var(--text); }
  summary { cursor: pointer; padding: 8px 0; font-weight: 700; font-size: 0.9rem; color: var(--muted); }
  .primary { display: inline-flex; align-items: center; gap: 8px; background: var(--green-dark); color: var(--surface); font-weight: 700; border-radius: 999px; padding: 10px 20px; min-height: 44px; }
  .card { display: grid; gap: 12px; border-top: 1px solid var(--line); padding-top: 14px; }
  .duo { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 12px 14px; align-items: start; }
  label { display: grid; gap: 5px; font-size: 0.9rem; font-weight: 700; min-width: 0; }
  label small { font-weight: 400; color: var(--muted); }
  .every { display: flex; gap: 8px; }
  .every input { width: 76px; flex: none; }
  textarea { resize: vertical; line-height: 1.5; }
  .row { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; }
  .message { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; background: var(--soft); border-radius: 14px; padding: 4px 16px; min-height: 48px; }
  .error { color: var(--warn); font-weight: 700; }
`;

if (!customElements.get("moestuin-later")) customElements.define("moestuin-later", MoestuinLater);
if (!customElements.get("moestuin-tasks")) customElements.define("moestuin-tasks", MoestuinTasks);
