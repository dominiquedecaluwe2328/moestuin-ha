/*
 * Harvestino backup: download the garden with its photos, and put it back from that file.
 * Used by moestuin-preferences.js, for administrators only. The work is done in backup.py: a file is
 * looked at first, and only replaces the garden after the user said yes.
 */

const TEXTS = {
  nl: {
    title: "Reservekopie", intro: "Bewaar je hele moestuin in één bestand: planten, bedden, plantagenda, notities, zaden, kiemgroenten, jaarplan en foto's.",
    note: "Je voorkeuren zitten er niet in. Harvestino zit ook in de reservekopieën van Home Assistant zelf.",
    download: "Download mijn moestuin", preparing: "Klaarzetten…", choose: "Reservekopie inlezen…", reading: "Bestand bekijken…",
    found: "Dit staat in het bestand", made: (d) => `Gemaakt op ${d}`, replace: "Dit komt in de plaats van je moestuin van nu. Daarna kun je nog terug.",
    missing: (n) => (n === 1 ? "Eén foto ontbreekt in dit bestand." : `${n} foto's ontbreken in dit bestand.`),
    yes: "Ja, zet deze moestuin terug", no: "Toch niet", busy: "Terugzetten…", done: "Je moestuin is teruggezet.",
    previous: (d, what) => `Je moestuin van vóór ${d} is bewaard: ${what}.`, back: "Terug naar die moestuin", sure: "Zeker weten? Je moestuin van nu wordt dan bewaard.", back_yes: "Ja, wissel om",
    counts: { plants: ["plant", "planten"], beds: ["bed", "bedden"], diary: ["regel in de plantagenda", "regels in de plantagenda"], tasks: ["eigen taak", "eigen taken"], notes: ["notitie", "notities"], seeds: ["zakje zaad", "zakjes zaad"], trays: ["kweekschaal", "kweekschalen"], plans: ["jaarplan", "jaarplannen"], photos: ["foto", "foto's"] },
    empty: "een lege moestuin",
    errors: {
      not_a_backup: "Dit is geen reservekopie van Harvestino. Kies het zipbestand dat je hier hebt gedownload.", other_app: "Deze reservekopie komt van de website van Harvestino. Die kun je alleen daar inlezen.",
      newer: "Deze reservekopie komt uit een nieuwere versie. Werk Harvestino eerst bij.", damaged: "Dit bestand is beschadigd. Er is niets veranderd.", too_large: "Dit bestand is te groot.",
      photos_failed: "De foto's konden niet worden opgeslagen. Is er nog ruimte vrij? Er is niets veranderd.", expired: "Dit heeft te lang geduurd. Kies het bestand opnieuw.", failed: "Het is niet gelukt. Je moestuin is niet veranderd.",
      download: "Downloaden is niet gelukt. Probeer het opnieuw.",
    },
  },
  en: {
    title: "Backup", intro: "Keep your whole garden in one file: plants, beds, planting diary, notes, seeds, microgreens, year plan and photos.",
    note: "Your preferences are not in it. Harvestino is also part of the backups of Home Assistant itself.",
    download: "Download my garden", preparing: "Getting it ready…", choose: "Read a backup…", reading: "Looking at the file…",
    found: "This is in the file", made: (d) => `Made on ${d}`, replace: "It takes the place of your garden as it is now. You can still go back afterwards.",
    missing: (n) => (n === 1 ? "One photo is missing from this file." : `${n} photos are missing from this file.`),
    yes: "Yes, put this garden back", no: "Never mind", busy: "Putting it back…", done: "Your garden is back.",
    previous: (d, what) => `Your garden from before ${d} was kept: ${what}.`, back: "Go back to that garden", sure: "Are you sure? Your garden as it is now is kept instead.", back_yes: "Yes, swap them",
    counts: { plants: ["plant", "plants"], beds: ["bed", "beds"], diary: ["diary entry", "diary entries"], tasks: ["own task", "own tasks"], notes: ["note", "notes"], seeds: ["seed packet", "seed packets"], trays: ["tray", "trays"], plans: ["year plan", "year plans"], photos: ["photo", "photos"] },
    empty: "an empty garden",
    errors: {
      not_a_backup: "This is not a Harvestino backup. Choose the zip file you downloaded here.", other_app: "This backup comes from the Harvestino website. You can only read it there.",
      newer: "This backup comes from a newer version. Update Harvestino first.", damaged: "This file is damaged. Nothing was changed.", too_large: "This file is too large.",
      photos_failed: "The photos could not be saved. Is there any space left? Nothing was changed.", expired: "This took too long. Please choose the file again.", failed: "It did not work. Your garden was not changed.",
      download: "Downloading did not work. Please try again.",
    },
  },
  fr: {
    title: "Sauvegarde", intro: "Gardez tout votre potager dans un seul fichier : plantes, parcelles, journal, notes, graines, micropousses, plan annuel et photos.",
    note: "Vos préférences n'y figurent pas. Harvestino fait aussi partie des sauvegardes de Home Assistant.",
    download: "Télécharger mon potager", preparing: "Préparation…", choose: "Lire une sauvegarde…", reading: "Lecture du fichier…",
    found: "Contenu du fichier", made: (d) => `Créée le ${d}`, replace: "Il remplacera votre potager actuel. Vous pourrez encore revenir en arrière ensuite.",
    missing: (n) => (n === 1 ? "Une photo manque dans ce fichier." : `${n} photos manquent dans ce fichier.`),
    yes: "Oui, rétablir ce potager", no: "Finalement non", busy: "Rétablissement…", done: "Votre potager est rétabli.",
    previous: (d, what) => `Votre potager d'avant le ${d} a été conservé : ${what}.`, back: "Revenir à ce potager", sure: "Êtes-vous sûr ? Votre potager actuel sera alors conservé à sa place.", back_yes: "Oui, échanger",
    counts: { plants: ["plante", "plantes"], beds: ["parcelle", "parcelles"], diary: ["ligne du journal", "lignes du journal"], tasks: ["tâche", "tâches"], notes: ["note", "notes"], seeds: ["sachet de graines", "sachets de graines"], trays: ["barquette", "barquettes"], plans: ["plan annuel", "plans annuels"], photos: ["photo", "photos"] },
    empty: "un potager vide",
    errors: {
      not_a_backup: "Ce n'est pas une sauvegarde de Harvestino. Choisissez le fichier zip téléchargé ici.", other_app: "Cette sauvegarde vient du site de Harvestino. Elle ne peut être lue que là-bas.",
      newer: "Cette sauvegarde vient d'une version plus récente. Mettez d'abord Harvestino à jour.", damaged: "Ce fichier est endommagé. Rien n'a été modifié.", too_large: "Ce fichier est trop volumineux.",
      photos_failed: "Les photos n'ont pas pu être enregistrées. Reste-t-il de la place ? Rien n'a été modifié.", expired: "Cela a pris trop de temps. Choisissez à nouveau le fichier.", failed: "Cela n'a pas fonctionné. Votre potager n'a pas été modifié.",
      download: "Le téléchargement a échoué. Veuillez réessayer.",
    },
  },
  de: {
    title: "Sicherung", intro: "Bewahre deinen ganzen Garten in einer Datei auf: Pflanzen, Beete, Tagebuch, Notizen, Samen, Microgreens, Jahresplan und Fotos.",
    note: "Deine Einstellungen sind nicht dabei. Harvestino steckt auch in den Sicherungen von Home Assistant selbst.",
    download: "Meinen Garten herunterladen", preparing: "Wird vorbereitet…", choose: "Sicherung einlesen…", reading: "Datei wird angesehen…",
    found: "Das steckt in der Datei", made: (d) => `Erstellt am ${d}`, replace: "Das ersetzt deinen jetzigen Garten. Danach kannst du noch zurück.",
    missing: (n) => (n === 1 ? "Ein Foto fehlt in dieser Datei." : `${n} Fotos fehlen in dieser Datei.`),
    yes: "Ja, diesen Garten zurückholen", no: "Doch nicht", busy: "Wird zurückgeholt…", done: "Dein Garten ist wieder da.",
    previous: (d, what) => `Dein Garten von vor dem ${d} wurde aufbewahrt: ${what}.`, back: "Zurück zu diesem Garten", sure: "Sicher? Dein jetziger Garten wird dann stattdessen aufbewahrt.", back_yes: "Ja, tauschen",
    counts: { plants: ["Pflanze", "Pflanzen"], beds: ["Beet", "Beete"], diary: ["Tagebucheintrag", "Tagebucheinträge"], tasks: ["eigene Aufgabe", "eigene Aufgaben"], notes: ["Notiz", "Notizen"], seeds: ["Samentüte", "Samentüten"], trays: ["Anzuchtschale", "Anzuchtschalen"], plans: ["Jahresplan", "Jahrespläne"], photos: ["Foto", "Fotos"] },
    empty: "ein leerer Garten",
    errors: {
      not_a_backup: "Das ist keine Sicherung von Harvestino. Wähle die Zip-Datei, die du hier heruntergeladen hast.", other_app: "Diese Sicherung kommt von der Harvestino-Website. Du kannst sie nur dort einlesen.",
      newer: "Diese Sicherung kommt aus einer neueren Version. Aktualisiere Harvestino zuerst.", damaged: "Diese Datei ist beschädigt. Es wurde nichts geändert.", too_large: "Diese Datei ist zu groß.",
      photos_failed: "Die Fotos konnten nicht gespeichert werden. Ist noch Platz frei? Es wurde nichts geändert.", expired: "Das hat zu lange gedauert. Wähle die Datei noch einmal.", failed: "Es hat nicht geklappt. Dein Garten wurde nicht geändert.",
      download: "Das Herunterladen hat nicht geklappt. Bitte versuche es noch einmal.",
    },
  },
};

const URL_PATH = "/api/moestuin/backup";
const ORDER = ["plants", "beds", "diary", "photos", "notes", "tasks", "seeds", "trays", "plans"];

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinBackup extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._busy = ""; // what is going on: preparing, reading or busy
    this._error = "";
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, dark }
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!old) this._load();
    if (!old || old.language !== context.language) this._render();
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  async _load() {
    try {
      this._previous = (await this._context.hass.callWS({ type: "moestuin/backup" })).previous;
    } catch (err) {
      console.error("Harvestino: could not ask for an earlier garden", err);
    }
    this._render();
  }

  _date(iso) {
    const day = new Date(iso);
    const locale = this._context.language === "en" ? "en-GB" : this._context.language;
    return isNaN(day) ? "" : day.toLocaleString(locale, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  _what(counts) {
    const names = this._t.counts;
    return ORDER.filter((key) => counts[key]).map((key) => `${counts[key]} ${names[key][counts[key] === 1 ? 0 : 1]}`);
  }

  // ---------- actions ----------

  async _run(busy, work) {
    if (this._busy) return;
    this._busy = busy;
    this._error = "";
    this._done = false;
    this._render();
    try {
      await work();
    } catch (err) {
      if (!this._t.errors[err.code]) console.error("Harvestino: backup", err);
      this._error = this._t.errors[err.code] ? err.code : busy === "preparing" ? "download" : "failed";
      if (err.code === "expired") this._found = null;
    }
    this._busy = "";
    this._render();
  }

  // A signed link, so that the browser (or the app) saves the file itself, however large it is.
  _download() {
    return this._run("preparing", async () => {
      const { path } = await this._context.hass.callWS({ type: "auth/sign_path", path: URL_PATH, expires: 300 });
      const link = document.createElement("a");
      link.href = this._context.hass.hassUrl ? this._context.hass.hassUrl(path) : path;
      link.download = "";
      this.shadowRoot.append(link);
      link.click();
      link.remove();
    });
  }

  _read(file) {
    return this._run("reading", async () => {
      this._found = null;
      const answer = await this._context.hass.fetchWithAuth(URL_PATH, { method: "POST", body: file, headers: { "Content-Type": "application/zip" } });
      const found = await answer.json().catch(() => ({}));
      if (!answer.ok) throw Object.assign(new Error(`Upload failed (${answer.status})`), { code: answer.status === 413 ? "too_large" : found.code });
      this._found = found;
    });
  }

  _swap(message) {
    return this._run("busy", async () => {
      await this._context.hass.callWS(message);
      this._found = null;
      this._asked = false;
      this._done = true;
      await this._load();
    });
  }

  // ---------- drawing ----------

  _foundHtml(t) {
    const { created, counts, photos, photos_missing: missing } = this._found;
    const what = this._what({ ...counts, photos });
    const made = created && this._date(created);
    return `<div class="found" role="group" aria-labelledby="found">
      <b id="found" tabindex="-1">${esc(t.found)}</b>
      ${made ? `<span class="muted">${esc(t.made(made))}</span>` : ""}
      <ul>${(what.length ? what : [t.empty]).map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
      ${missing ? `<p class="warn">${esc(t.missing(missing))}</p>` : ""}
      <p>${esc(t.replace)}</p>
      <div class="row"><button class="primary" id="yes" ${this._off}>${esc(this._busy === "busy" ? t.busy : t.yes)}</button>
        <button class="link" id="no" ${this._off}>${esc(t.no)}</button></div></div>`;
  }

  _previousHtml(t) {
    const { created, counts } = this._previous;
    const what = this._what(counts).slice(0, 3).join(", ") || t.empty;
    return `<div class="previous"><p class="muted">${esc(t.previous(this._date(created), what))}</p>
      ${this._asked
        ? `<p>${esc(t.sure)}</p><div class="row"><button class="plain" id="back-yes" ${this._off}>${esc(this._busy === "busy" ? t.busy : t.back_yes)}</button><button class="link" id="back-no" ${this._off}>${esc(t.no)}</button></div>`
        : `<button class="link" id="back" ${this._off}>${esc(t.back)}</button>`}</div>`;
  }

  _render() {
    const t = this._t;
    this._off = this._busy ? "disabled" : "";
    const active = this.shadowRoot.activeElement?.id;
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><section>
      <h3><ha-icon icon="mdi:archive-arrow-down-outline"></ha-icon>${esc(t.title)}</h3>
      <p>${esc(t.intro)}</p>
      <button class="plain" id="download" ${this._off}>${esc(this._busy === "preparing" ? t.preparing : t.download)}</button>
      <button class="outline" id="choose" ${this._off}>${esc(this._busy === "reading" ? t.reading : t.choose)}</button>
      <input type="file" id="file" accept=".zip,application/zip" hidden>
      <div role="status">${this._done ? `<p class="ok">✓ ${esc(t.done)}</p>` : ""}</div>
      <div role="alert">${this._error ? `<p class="warn">${esc(t.errors[this._error])}</p>` : ""}</div>
      ${this._found ? this._foundHtml(t) : this._previous ? this._previousHtml(t) : ""}
      <p class="muted">${esc(t.note)}</p></section>`;
    const on = (id, handler) => this.shadowRoot.getElementById(id)?.addEventListener("click", handler);
    const file = this.shadowRoot.getElementById("file");
    on("download", () => this._download());
    on("choose", () => file.click());
    file.addEventListener("change", async () => {
      if (!file.files[0]) return;
      await this._read(file.files[0]);
      this.shadowRoot.getElementById("found")?.focus();
    });
    on("yes", () => this._swap({ type: "moestuin/backup/restore", backup_id: this._found.backup_id }));
    on("no", () => { this._found = null; this._render(); });
    on("back", () => { this._asked = true; this._render(); this.shadowRoot.getElementById("back-yes").focus(); });
    on("back-yes", () => this._swap({ type: "moestuin/backup/undo" }));
    on("back-no", () => { this._asked = false; this._render(); });
    if (active) this.shadowRoot.getElementById(active)?.focus({ preventScroll: true });
  }
}

const STYLES = `
  :host { display: block; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: #8b957c; }
  :host([dark]) { --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; }
  * { box-sizing: border-box; }
  section { color: var(--text); background: var(--surface); border-radius: 18px; padding: 16px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); display: flex; flex-direction: column; gap: 8px; }
  h3, p, ul { margin: 0; }
  h3 { font-size: 1.1rem; display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
  h3 ha-icon { color: var(--green); }
  p { line-height: 1.45; }
  .muted { color: var(--muted); font-size: 0.88rem; }
  button { font: inherit; color: inherit; cursor: pointer; border: none; background: none; }
  button:disabled { cursor: default; opacity: 0.6; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  .plain, .outline, .primary { border-radius: 12px; min-height: 44px; padding: 8px 18px; font-weight: 700; }
  .plain { background: var(--soft); color: var(--green-dark); }
  .outline { border: 1px solid var(--line); }
  .primary { background: var(--green); color: #fff; }
  :host([dark]) .primary { color: #15200f; }
  .link { color: var(--green-dark); text-decoration: underline; padding: 10px 0; text-align: left; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; }
  .found { border: 2px solid var(--green); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; }
  .found b:focus { outline: none; }
  ul { padding-left: 20px; line-height: 1.5; }
  .warn { background: #fdf0c8; color: #5c4400; border-radius: 12px; padding: 9px 13px; }
  .ok { background: var(--soft); color: var(--green-dark); border-radius: 12px; padding: 9px 13px; font-weight: 600; }
`;

if (!customElements.get("moestuin-backup")) customElements.define("moestuin-backup", MoestuinBackup);
