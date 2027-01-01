/**
 * Asks when a plant is sown or planted: today, on a date, or not known yet. And for a new plant: in which
 * beds, and how many in each.
 * The card, the encyclopedia, the pests page and the year plan all open this same window.
 * What is possible, and when to expect the harvest, comes from the integration (start.py).
 */

import { errorText } from "./moestuin-error.js";

const TEXTS = {
  nl: {
    belongs: "Bij welk gewas hoort dit?", belongs_none: "Weet ik niet, of geen van deze",
    belongs_hint: "Harvestino kent deze naam niet. Kies het gewas, dan krijgt je plant de juiste zaaitijden en verzorging en telt hij daar mee bij de oogst.",
    title: "Wanneer zaai of plant je dit?", today: "Vandaag", date: "Op een datum", none: "Weet ik nog niet", day: "Datum",
    actions: { sow_indoors: "Binnen zaaien", sow_outdoors: "Buiten zaaien", plant_out: "Uitplanten", set_out: "Poten" },
    how: "Hoe", when: "Wanneer", unknown: "Geen probleem. We vragen pas hoe het gaat als je een datum hebt gekozen. Dat kan later, bij de plant.",
    fits: (m) => `Dit kan hier in ${m}.`, late: (m) => `Deze datum valt buiten het seizoen. Hier is de goede tijd: ${m}.`,
    harvest: (d) => `Oogst vanaf ongeveer ${d}.`, add: "Toevoegen", save: "Opslaan", cancel: "Annuleren", busy: "Bezig…",
    failed: "Dit is niet gelukt. Probeer het nog eens.", year: "het hele jaar", range: (a, b) => `${a} t/m ${b}`,
    where: "Waar en hoeveel?", bed: "Bed", no_bed: "Nog geen bed", count: "Aantal planten", more: "Nog een bed", drop: (b) => `${b} weghalen`,
  },
  en: {
    belongs: "Which crop does this belong to?", belongs_none: "Not sure, or none of these",
    belongs_hint: "Harvestino does not know this name. Choose the crop and your plant gets the right sowing times and care, and counts towards its harvest.",
    title: "When do you sow or plant this?", today: "Today", date: "On a date", none: "Not sure yet", day: "Date",
    actions: { sow_indoors: "Sow indoors", sow_outdoors: "Sow outdoors", plant_out: "Plant out", set_out: "Plant bulbs or tubers" },
    how: "How", when: "When", unknown: "No problem. We only ask how it is doing once you have picked a date. You can do that later, on the plant itself.",
    fits: (m) => `Here the time for this is ${m}.`, late: (m) => `This date is out of season. The right time here: ${m}.`,
    harvest: (d) => `Harvest from around ${d}.`, add: "Add", save: "Save", cancel: "Cancel", busy: "Working…",
    failed: "That did not work. Please try again.", year: "the whole year", range: (a, b) => `${a} to ${b}`,
    where: "Where and how many?", bed: "Bed", no_bed: "No bed yet", count: "Number of plants", more: "Another bed", drop: (b) => `Remove ${b}`,
  },
  fr: {
    belongs: "À quelle culture cela appartient-il ?", belongs_none: "Je ne sais pas, ou aucune",
    belongs_hint: "Harvestino ne connaît pas ce nom. Choisissez la culture : votre plante reprend ses périodes de semis et ses soins, et compte dans sa récolte.",
    title: "Quand semez-vous ou plantez-vous ?", today: "Aujourd'hui", date: "À une date", none: "Je ne sais pas encore", day: "Date",
    actions: { sow_indoors: "Semer à l'intérieur", sow_outdoors: "Semer dehors", plant_out: "Repiquer", set_out: "Planter bulbes ou tubercules" },
    how: "Comment", when: "Quand", unknown: "Pas de problème. Nous ne demandons des nouvelles que lorsque vous avez choisi une date. Vous pourrez le faire plus tard, sur la fiche de la plante.",
    fits: (m) => `Ici, la bonne période est : ${m}.`, late: (m) => `Cette date est hors saison. La bonne période ici : ${m}.`,
    harvest: (d) => `Récolte à partir du ${d} environ.`, add: "Ajouter", save: "Enregistrer", cancel: "Annuler", busy: "En cours…",
    failed: "Cela n'a pas fonctionné. Réessayez.", year: "toute l'année", range: (a, b) => `${a} à ${b}`,
    where: "Où et combien ?", bed: "Planche", no_bed: "Pas encore de planche", count: "Nombre de plantes", more: "Une autre planche", drop: (b) => `Enlever ${b}`,
  },
  de: {
    belongs: "Zu welcher Kultur gehört das?", belongs_none: "Weiß ich nicht, oder keine davon",
    belongs_hint: "Harvestino kennt diesen Namen nicht. Wähle die Kultur, dann bekommt deine Pflanze die richtigen Aussaatzeiten und die Pflege und zählt dort zur Ernte.",
    title: "Wann säst oder pflanzt du das?", today: "Heute", date: "An einem Datum", none: "Weiß ich noch nicht", day: "Datum",
    actions: { sow_indoors: "Drinnen säen", sow_outdoors: "Draußen säen", plant_out: "Auspflanzen", set_out: "Knollen oder Zwiebeln stecken" },
    how: "Wie", when: "Wann", unknown: "Kein Problem. Wir fragen erst, wie es läuft, wenn du ein Datum gewählt hast. Das geht später bei der Pflanze.",
    fits: (m) => `Hier passt das in diese Zeit: ${m}.`, late: (m) => `Dieses Datum liegt außerhalb der Saison. Die richtige Zeit hier: ${m}.`,
    harvest: (d) => `Ernte etwa ab ${d}.`, add: "Hinzufügen", save: "Speichern", cancel: "Abbrechen", busy: "Moment…",
    failed: "Das hat nicht geklappt. Bitte versuche es noch einmal.", year: "das ganze Jahr", range: (a, b) => `${a} bis ${b}`,
    where: "Wo und wie viele?", bed: "Beet", no_bed: "Noch kein Beet", count: "Anzahl Pflanzen", more: "Noch ein Beet", drop: (b) => `${b} entfernen`,
  },
  it: {
    belongs: "A quale coltura appartiene?", belongs_none: "Non lo so, o nessuna di queste",
    belongs_hint: "Harvestino non conosce questo nome. Scegli la coltura: la tua pianta avrà i periodi di semina e le cure giuste e conterà nel suo raccolto.",
    title: "Quando la semini o la pianti?", today: "Oggi", date: "In una data", none: "Non lo so ancora", day: "Data", actions: { sow_indoors: "Seminare al chiuso", sow_outdoors: "Seminare all'aperto", plant_out: "Trapiantare fuori", set_out: "Piantare bulbi o tuberi" }, how: "Come", when: "Quando",
    unknown: "Nessun problema. Ti chiederemo come sta solo quando avrai scelto una data. Puoi farlo più tardi, dalla pianta stessa.", fits: (m) => `Qui il periodo giusto è ${m}.`, late: (m) => `Questa data è fuori stagione. Il periodo giusto qui: ${m}.`, harvest: (d) => `Raccolto dal ${d} circa.`,
    add: "Aggiungi", save: "Salva", cancel: "Annulla", busy: "Un attimo…", failed: "Non ha funzionato. Riprova.", year: "tutto l'anno", range: (a, b) => `${a}-${b}`, where: "Dove e quante?", bed: "Aiuola", no_bed: "Ancora senza aiuola", count: "Numero di piante", more: "Un'altra aiuola", drop: (b) => `Togli ${b}`,
  },
  pl: {
    belongs: "Do jakiej rośliny to należy?", belongs_none: "Nie wiem albo żadna z tych",
    belongs_hint: "Harvestino nie zna tej nazwy. Wybierz roślinę, a Twoja odmiana dostanie właściwe terminy siewu i pielęgnację i będzie się liczyć do jej zbiorów.",
    title: "Kiedy to wysiejesz lub posadzisz?", today: "Dzisiaj", date: "W wybranym dniu", none: "Jeszcze nie wiem", day: "Data", actions: { sow_indoors: "Siew w domu", sow_outdoors: "Siew do gruntu", plant_out: "Wysadzanie", set_out: "Sadzenie cebul lub bulw" }, how: "Jak", when: "Kiedy",
    unknown: "Nic nie szkodzi. O to, jak rośnie, zapytamy dopiero po wybraniu daty. Możesz to zrobić później, przy samej roślinie.", fits: (m) => `Właściwa pora tutaj: ${m}.`, late: (m) => `Ta data jest poza sezonem. Właściwa pora tutaj: ${m}.`, harvest: (d) => `Zbiory od około ${d}.`,
    add: "Dodaj", save: "Zapisz", cancel: "Anuluj", busy: "Chwileczkę…", failed: "Nie udało się. Spróbuj ponownie.", year: "cały rok", range: (a, b) => `${a}-${b}`, where: "Gdzie i ile?", bed: "Grządka", no_bed: "Jeszcze bez grządki", count: "Liczba roślin", more: "Kolejna grządka", drop: (b) => `Usuń: ${b}`,
  },
  pt: {
    belongs: "A que cultura pertence?", belongs_none: "Não sei, ou nenhuma destas",
    belongs_hint: "O Harvestino não conhece este nome. Escolha a cultura e a sua planta fica com as épocas de sementeira e os cuidados certos, e conta para essa colheita.",
    title: "Quando a semeia ou planta?", today: "Hoje", date: "Numa data", none: "Ainda não sei", day: "Data", actions: { sow_indoors: "Semear dentro de casa", sow_outdoors: "Semear lá fora", plant_out: "Plantar lá fora", set_out: "Plantar bolbos ou tubérculos" }, how: "Como", when: "Quando",
    unknown: "Não faz mal. Só perguntamos como está depois de escolher uma data. Pode fazê-lo mais tarde, na própria planta.", fits: (m) => `Aqui a época certa é ${m}.`, late: (m) => `Esta data está fora de época. A época certa aqui: ${m}.`, harvest: (d) => `Colheita a partir de cerca de ${d}.`,
    add: "Adicionar", save: "Guardar", cancel: "Cancelar", busy: "Um momento…", failed: "Não resultou. Tente de novo.", year: "todo o ano", range: (a, b) => `${a} a ${b}`, where: "Onde e quantas?", bed: "Canteiro", no_bed: "Ainda sem canteiro", count: "Número de plantas", more: "Outro canteiro", drop: (b) => `Retirar ${b}`,
  },
  es: {
    belongs: "¿A qué cultivo pertenece?", belongs_none: "No lo sé, o ninguno de estos",
    belongs_hint: "Harvestino no conoce este nombre. Elige el cultivo y tu planta tendrá las fechas de siembra y los cuidados correctos, y contará en su cosecha.",
    title: "¿Cuándo siembras o plantas esto?", today: "Hoy", date: "En una fecha", none: "Aún no lo sé", day: "Fecha",
    actions: { sow_indoors: "Sembrar en semillero", sow_outdoors: "Sembrar fuera", plant_out: "Trasplantar", set_out: "Plantar bulbos o tubérculos" },
    how: "Cómo", when: "Cuándo", unknown: "No pasa nada. Solo preguntaremos cómo va cuando elijas una fecha. Puedes hacerlo más tarde, en la propia planta.",
    fits: (m) => `Aquí la época para esto es: ${m}.`, late: (m) => `Esta fecha está fuera de temporada. La época buena aquí: ${m}.`,
    harvest: (d) => `Cosecha a partir del ${d}, más o menos.`, add: "Añadir", save: "Guardar", cancel: "Cancelar", busy: "Un momento…",
    failed: "No ha funcionado. Inténtalo de nuevo.", year: "todo el año", range: (a, b) => `de ${a} a ${b}`,
    where: "¿Dónde y cuántas?", bed: "Bancal", no_bed: "Aún sin bancal", count: "Número de plantas", more: "Otro bancal", drop: (b) => `Quitar ${b}`,
  },
  gl: {
    belongs: "A que cultivo pertence?", belongs_none: "Non o sei, ou ningún destes",
    belongs_hint: "Harvestino non coñece este nome. Escolle o cultivo e a túa planta terá as datas de sementeira e os coidados correctos, e contará na súa colleita.",
    title: "Cando sementas ou plantas isto?", today: "Hoxe", date: "Nunha data", none: "Aínda non o sei", day: "Data",
    actions: { sow_indoors: "Sementar en sementeiro", sow_outdoors: "Sementar fóra", plant_out: "Transplantar", set_out: "Plantar bulbos ou tubérculos" },
    how: "Como", when: "Cando", unknown: "Non pasa nada. Só preguntaremos como vai cando escollas unha data. Podes facelo máis tarde, na propia planta.",
    fits: (m) => `Aquí a época para isto é: ${m}.`, late: (m) => `Esta data está fóra de tempada. A época boa aquí: ${m}.`,
    harvest: (d) => `Colleita a partir do ${d}, máis ou menos.`, add: "Engadir", save: "Gardar", cancel: "Cancelar", busy: "Un momento…",
    failed: "Non funcionou. Téntao de novo.", year: "todo o ano", range: (a, b) => `de ${a} a ${b}`,
    where: "Onde e cantas?", bed: "Bancal", no_bed: "Aínda sen bancal", count: "Número de plantas", more: "Outro bancal", drop: (b) => `Quitar ${b}`,
  },
};

import { inWords, localeFor } from "./moestuin-garden-words.js";

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const isoToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

class MoestuinStart extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._mode = null; // today, date or none; null until we know what is possible
    this._choice = {};
    this._crop = ""; // for a name we do not know: the crop it is a variety of
    this._busy = false;
    this._error = "";
  }

  // options: { hass, language, dark, crop or plant, bed, submit }. submit gets { action, date }, or null without a date,
  // and for a new plant the beds: [{ bed, count }], and the crop that an unknown name belongs to.
  async open(options) {
    this._options = options;
    this._rows = [{ bed: options.bed || "", count: "" }];
    this._lang = TEXTS[options.language] ? options.language : "en";
    this._locale = this._lang === "en" ? "en-GB" : this._lang;
    this.toggleAttribute("dark", Boolean(options.dark));
    await this._load();
    const planned = this._info.planned;
    this._mode = planned || this._info.date !== isoToday() ? "date" : "today";
    if (planned) {
      this._choice = { action: planned.action, date: planned.date };
      await this._load();
    }
    this._render();
    this.shadowRoot.querySelector("dialog").showModal();
    return new Promise((resolve) => (this._resolve = resolve));
  }

  async _load() {
    const { hass, crop, plant } = this._options, bed = this._rows[0].bed;
    const request = (this._request = (this._request || 0) + 1);
    const info = await hass.connection.sendMessagePromise({
      type: "moestuin/start", language: this._lang, ...(plant ? { plant } : { crop }), ...(this._crop ? { belongs_to: this._crop } : {}), ...(bed ? { bed } : {}), ...this._choice,
    });
    if (request === this._request) this._info = info;
  }

  async _pick(mode, choice) {
    this._mode = mode;
    this._choice = choice;
    this._error = "";
    try {
      await this._load();
    } catch (err) {
      console.error("Harvestino: could not load the dates", err);
      this._error = TEXTS[this._lang].failed;
    }
    this._render();
  }

  _close(done) {
    this.shadowRoot.querySelector("dialog").close();
    this.remove();
    this._resolve(done);
  }

  async _submit() {
    if (this._busy) return;
    if ([...this.shadowRoot.querySelectorAll("input")].some((el) => !el.reportValidity())) return;
    this._busy = true;
    this._error = "";
    this._render();
    try {
      const beds = this._rows.map(({ bed, count }) => ({ ...(bed ? { bed } : {}), ...(count ? { count: Number(count) } : {}) }));
      await this._options.submit(this._mode === "none" ? null : { action: this._info.action, date: this._info.date }, beds, this._crop);
      this._close(true);
    } catch (err) {
      console.error("Harvestino: could not save the date", err);
      this._busy = false;
      this._error = await errorText(this._options.hass, err, this._lang, TEXTS[this._lang].failed);
      this._render();
    }
  }

  // For example: March to May and September.
  _months(months) {
    const t = TEXTS[this._lang];
    if (months.length === 12) return t.year;
    const name = (m) => inWords(new Date(2027, m - 1, 1).toLocaleDateString(localeFor(this._locale), { month: "long" }), this._locale);
    const has = (m) => months.includes(((m + 11) % 12) + 1);
    const runs = months.filter((m) => !has(m - 1)).sort((a, b) => a - b).flatMap((first) => {
      let last = first;
      while (has(last + 1)) last++;
      if (last === first + 1) return [name(first), name((first % 12) + 1)];
      return last === first ? name(first) : t.range(name(first), name(((last - 1) % 12) + 1));
    });
    return inWords(new Intl.ListFormat(localeFor(this._locale), { type: "conjunction" }).format(runs), this._locale);
  }

  _segments(label, key, options, value) {
    return `<div class="seg" role="group" aria-label="${esc(label)}">${options.map(([id, text]) =>
      `<button type="button" data-${key}="${esc(id)}" aria-pressed="${id === value}" ${this._busy ? "disabled" : ""}>${esc(text)}</button>`).join("")}</div>`;
  }

  // In which beds, and how many in each. The number may stay empty.
  _places() {
    const t = TEXTS[this._lang], beds = this._info.beds || [], off = this._busy ? "disabled" : "";
    const free = (row) => beds.filter((b) => b.id === row.bed || !this._rows.some((r) => r.bed === b.id));
    const name = (row) => beds.find((b) => b.id === row.bed)?.name || t.no_bed;
    return `<fieldset><legend>${esc(t.where)}</legend>${this._rows.map((row, i) => `<div class="place">
        ${beds.length ? `<label>${esc(t.bed)}<select id="bed${i}" ${off}>${free(row).map((b) => `<option value="${esc(b.id)}" ${b.id === row.bed ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
          ${!row.bed || !this._rows.some((r) => !r.bed) ? `<option value="" ${row.bed ? "" : "selected"}>${esc(t.no_bed)}</option>` : ""}</select></label>` : ""}
        <label>${esc(t.count)}<input id="count${i}" type="number" inputmode="numeric" min="1" max="10000" step="1" value="${esc(row.count)}" ${off}></label>
        ${this._rows.length > 1 ? `<button type="button" class="quiet drop" data-drop="${i}" aria-label="${esc(t.drop(name(row)))}" ${off}>✕</button>` : ""}
      </div>`).join("")}
      ${beds.some((b) => !this._rows.some((r) => r.bed === b.id)) && this._rows.some((r) => r.bed) ? `<button type="button" class="quiet more" id="more" ${off}>＋ ${esc(t.more)}</button>` : ""}</fieldset>`;
  }

  _render() {
    const t = TEXTS[this._lang];
    const info = this._info;
    const months = info.options.find((o) => o.action === info.action)?.months || [];
    const harvest = info.harvest_from && inWords(new Date(`${info.harvest_from}T12:00:00`).toLocaleDateString(localeFor(this._locale), { day: "numeric", month: "long", year: "numeric" }), this._locale);
    const details = this._mode === "none" ? `<p class="muted">${esc(t.unknown)}</p>` : `
      ${info.options.length > 1 ? this._segments(t.how, "action", info.options.map((o) => [o.action, t.actions[o.action]]), info.action) : ""}
      ${this._mode === "date" ? `<label>${esc(t.day)}<input type="date" id="date" required value="${esc(info.date)}" ${this._busy ? "disabled" : ""}></label>` : ""}
      <p class="${info.fits ? "muted" : "late"}" role="status">${months.length ? esc((info.fits ? t.fits : t.late)(this._months(months))) : ""}
        ${harvest ? `<b>${esc(t.harvest(harvest))}</b>` : ""}</p>`;
    const inside = `
      <h2 id="title">${esc(info.name)}</h2>${info.crops ? `<label>${esc(t.belongs)}<select id="belongs" ${this._busy ? "disabled" : ""}><option value="">${esc(t.belongs_none)}</option>${info.crops.map((c) => `<option value="${esc(c.id)}" ${c.id === this._crop ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label><p class="muted">${esc(t.belongs_hint)}</p>` : ""}${this._options.plant ? "" : this._places()}<p class="lead">${esc(t.title)}</p>
      ${this._segments(t.when, "mode", ["today", "date", "none"].map((mode) => [mode, t[mode]]), this._mode)}
      ${details}
      <div role="alert">${this._error ? `<p class="late">${esc(this._error)}</p>` : ""}</div>
      <div class="row"><button type="button" class="quiet" id="cancel" ${this._busy ? "disabled" : ""}>${esc(t.cancel)}</button>
        <button type="button" class="primary" id="save" ${this._busy ? "disabled" : ""}>${esc(this._busy ? t.busy : this._options.plant ? t.save : t.add)}</button></div>`;
    const root = this.shadowRoot;
    if (!root.querySelector("dialog")) {
      root.innerHTML = `<style>${STYLES}</style><dialog aria-labelledby="title"><div id="inside"></div></dialog>`;
      root.querySelector("dialog").addEventListener("cancel", (ev) => {
        ev.preventDefault();
        if (!this._busy) this._close(false);
      });
    }
    // Keep the focus where it was, so the window also works with the keyboard.
    const active = root.activeElement;
    const again = active?.id ? `#${active.id}` : ["mode", "action"].map((k) => active?.dataset?.[k] && `[data-${k}="${active.dataset[k]}"]`).find(Boolean);
    root.querySelector("#inside").innerHTML = inside;
    if (again) root.querySelector(again)?.focus();
    root.querySelectorAll("[data-mode]").forEach((el) => el.addEventListener("click", () => {
      const mode = el.dataset.mode;
      const { action } = this._info;
      this._pick(mode, mode === "today" ? { action, date: isoToday() } : mode === "date" ? { action } : this._choice);
    }));
    root.querySelectorAll("[data-action]").forEach((el) => el.addEventListener("click", () =>
      this._pick(this._mode, { action: el.dataset.action, ...(this._mode === "today" ? { date: isoToday() } : {}) })));
    this._rows.forEach((row, i) => {
      root.querySelector(`#count${i}`)?.addEventListener("input", (ev) => (row.count = ev.target.value));
      root.querySelector(`#bed${i}`)?.addEventListener("change", (ev) => {
        row.bed = ev.target.value;
        if (i) this._render();
        else this._pick(this._mode, this._mode === "none" ? this._choice : { action: this._info.action, date: this._info.date }); // a greenhouse has other months
      });
    });
    root.querySelector("#more")?.addEventListener("click", () => {
      this._rows.push({ bed: (this._info.beds.find((b) => !this._rows.some((r) => r.bed === b.id))).id, count: "" });
      this._render();
      root.querySelector(`#count${this._rows.length - 1}`).focus();
    });
    root.querySelectorAll("[data-drop]").forEach((el) => el.addEventListener("click", () => {
      this._rows.splice(Number(el.dataset.drop), 1);
      this._render();
      root.querySelector("#count0").focus();
    }));
    root.querySelector("#belongs")?.addEventListener("change", async (ev) => {
      this._crop = ev.target.value;
      await this._pick("date", {}); // another crop has other months
      if (this._info.date === isoToday()) this._mode = "today";
      this._render();
    });
    root.querySelector("#date")?.addEventListener("change", (ev) => ev.target.value && this._pick("date", { action: this._info.action, date: ev.target.value }));
    root.querySelector("#cancel").addEventListener("click", () => this._close(false));
    root.querySelector("#save").addEventListener("click", () => this._submit());
  }
}

const STYLES = `
  :host { --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.4); --warn-soft: #fdeccd; --warn: #6d4506; }
  :host([dark]) { --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --warn-soft: #45391f; --warn: #f4cd85; }
  * { box-sizing: border-box; }
  dialog { border: none; border-radius: 22px; padding: 22px; width: min(480px, calc(100vw - 24px)); background: var(--surface); color: var(--text); font-family: var(--paper-font-body1_-_font-family, Roboto, sans-serif); box-shadow: 0 12px 40px rgba(0,0,0,0.3); }
  dialog::backdrop { background: rgba(20, 28, 16, 0.5); }
  #inside { display: grid; gap: 14px; }
  h2, p { margin: 0; } h2 { font-size: 1.3rem; } p { line-height: 1.45; }
  .lead { font-size: 1.05rem; font-weight: 700; }
  fieldset { border: none; margin: 0; padding: 0; min-width: 0; display: grid; gap: 10px; }
  legend { font-size: 1.05rem; font-weight: 700; padding: 0; margin-bottom: 10px; }
  .place { display: flex; align-items: flex-end; gap: 8px; }
  .place label { flex: 1 1 0; min-width: 0; font-size: 0.9rem; }
  .place .drop { padding: 0; width: 44px; flex: none; }
  .more { justify-self: start; }
  .muted { color: var(--muted); } .muted b { color: var(--text); }
  .late { background: var(--warn-soft); color: var(--warn); border-radius: 12px; padding: 10px 14px; }
  [role="alert"]:empty { display: none; }
  button, input, select { font: inherit; color: inherit; }
  button { cursor: pointer; border: none; background: none; min-height: 44px; }
  button:disabled { cursor: default; opacity: 0.55; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  .seg { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 4px; background: var(--soft); border-radius: 16px; padding: 4px; }
  .seg button { border-radius: 13px; padding: 6px 8px; font-weight: 600; line-height: 1.2; }
  .seg [aria-pressed="true"] { background: var(--green-dark); color: var(--surface); }
  label { display: grid; gap: 6px; font-weight: 600; }
  input, select { min-height: 46px; border-radius: 12px; border: 1.5px solid var(--line); background: transparent; padding: 8px 12px; width: 100%; color-scheme: light; }
  :host([dark]) input, :host([dark]) select { color-scheme: dark; } select option { background: var(--surface); color: var(--text); }
  .row { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
  .primary { background: var(--green-dark); color: var(--surface); font-weight: 700; border-radius: 999px; padding: 10px 20px; }
  .quiet { color: var(--green-dark); font-weight: 700; padding: 10px 14px; border-radius: 999px; }
`;

if (!customElements.get("moestuin-start")) customElements.define("moestuin-start", MoestuinStart);

const openWindow = (options) => {
  const el = document.createElement("moestuin-start");
  document.body.append(el);
  return el.open(options).catch((err) => {
    el.remove();
    throw err;
  });
};

/** Add a plant, after asking where, how many, and when it is sown or planted. Returns false when the user changed their mind. */
export function addWithStart({ hass, language, dark, crop, bed }) {
  return openWindow({
    hass, language, dark, crop, bed,
    submit: (start, beds, belongs) => hass.callService("moestuin", "add_plant", {
      crop, beds, ...(belongs ? { belongs_to: belongs } : {}), ...(start ? { action: start.action, planted_on: start.date } : {}),
    }),
  });
}

/** Pick or change the date of a plant that is on the list already. */
export function changeStart({ hass, language, dark, plant, plants = [plant] }) {
  return openWindow({
    hass, language, dark, plant: plant.uid,
    submit: (start) => {
      // `plants`: the same plant in all its beds, one after the other.
      return plants.reduce((before, { uid, planned }) => before.then(() => {
        if (start) return hass.callService("moestuin", "log_action", { plant: uid, action: start.action, date: start.date });
        return planned ? hass.callService("moestuin", "answer_checkup", { plant: uid, question: "begun", answer: "bad" }, undefined, false, true) : null;
      }), Promise.resolve());
    },
  });
}
