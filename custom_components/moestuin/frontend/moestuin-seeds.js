/*
 * Harvestino seed stock: which packets you have, where they are, how well they germinate and what to sow now.
 * Used by moestuin-card.js, which keeps one element alive so a half-filled form survives.
 * The seeds are kept in seeds.py.
 */

import { inWords, localeFor } from "./moestuin-garden-words.js";

const TEXTS = {
  nl: {
    add: "Zakje toevoegen", new_title: "Zakje toevoegen", edit_title: "Zakje aanpassen",
    crop: "Gewas", crop_hint: "Bijvoorbeeld Wortel", variety: "Ras", optional: "Mag leeg blijven",
    year: "Gekocht in", use_by: "Goed tot en met", computed: "Rekenen wij uit", amount: "Hoeveel", amount_hint: "Bijvoorbeeld 1 zakje",
    storage: "Bewaarplaats", storage_hint: "Bijvoorbeeld blik in de schuur", germination: "Kiemkracht in %", germination_hint: "Staat soms op het zakje",
    test: "Zelf de kiemkracht testen", test_how: "Leg 10 zaden op vochtig keukenpapier in een zakje, op een warme plek. Tel na één tot drie weken hoeveel er kiemen.",
    came_up: "Gekiemd", out_of: "Van de", tested: (p) => `Kiemkracht: ${p}%, vandaag getest`,
    save: "Opslaan", cancel: "Annuleren", edit: "Aanpassen",
    now: "Nu zaaien uit je voorraad", now_none: "Van je zaden hoeft deze maand niets gezaaid te worden.", all: "Je voorraad", place: "Bewaarplaats", everywhere: "Overal",
    empty: "Nog geen zaden. Voeg je zakjes toe, dan zie je wanneer je ze kunt zaaien en hoe lang ze goed blijven.",
    status: { ok: (y) => `goed tot ${y}`, use_this_year: () => "dit jaar opmaken", old: (y) => `over datum (${y})` },
    bought: (y) => `uit ${y}`, germ: (p) => `Kiemkracht ${p}%`, germ_tested: (p, d) => `Kiemkracht ${p}%, getest op ${d}`,
    advice: { thicker: "zaai wat dichter", double: "zaai twee keer zo dicht", replace: "komt nauwelijks op, koop nieuw zaad" },
    sown: "Gezaaid", done: "Op", buy: "Nieuw zaad", failed: "Dat is niet gelukt. Probeer het nog eens.",
  },
  en: {
    add: "Add a packet", new_title: "Add a packet", edit_title: "Change packet",
    crop: "Crop", crop_hint: "For example Carrot", variety: "Variety", optional: "Optional",
    year: "Bought in", use_by: "Good until end of", computed: "We work it out", amount: "How much", amount_hint: "For example 1 packet",
    storage: "Storage place", storage_hint: "For example tin in the shed", germination: "Germination in %", germination_hint: "Sometimes on the packet",
    test: "Test the germination yourself", test_how: "Put 10 seeds on damp kitchen paper in a bag, somewhere warm. Count how many sprout after one to three weeks.",
    came_up: "Sprouted", out_of: "Out of", tested: (p) => `Germination: ${p}%, tested today`,
    save: "Save", cancel: "Cancel", edit: "Change",
    now: "Sow now from your stock", now_none: "None of your seeds need sowing this month.", all: "Your stock", place: "Storage place", everywhere: "Everywhere",
    empty: "No seeds yet. Add your packets to see when to sow them and how long they keep.",
    status: { ok: (y) => `good until ${y}`, use_this_year: () => "use this year", old: (y) => `past date (${y})` },
    bought: (y) => `from ${y}`, germ: (p) => `Germination ${p}%`, germ_tested: (p, d) => `Germination ${p}%, tested on ${d}`,
    advice: { thicker: "sow a little thicker", double: "sow twice as thickly", replace: "hardly comes up, buy new seeds" },
    sown: "Sown", done: "Used up", buy: "New seeds", failed: "That did not work. Please try again.",
  },
  fr: {
    add: "Ajouter un sachet", new_title: "Ajouter un sachet", edit_title: "Modifier le sachet",
    crop: "Culture", crop_hint: "Par exemple Carotte", variety: "Variété", optional: "Facultatif",
    year: "Acheté en", use_by: "Bon jusqu'à fin", computed: "Nous le calculons", amount: "Quantité", amount_hint: "Par exemple 1 sachet",
    storage: "Lieu de conservation", storage_hint: "Par exemple boîte à la cave", germination: "Germination en %", germination_hint: "Parfois sur le sachet",
    test: "Tester la germination vous-même", test_how: "Posez 10 graines sur du papier absorbant humide dans un sachet, au chaud. Comptez les graines germées après une à trois semaines.",
    came_up: "Germées", out_of: "Sur", tested: (p) => `Germination : ${p} %, testée aujourd'hui`,
    save: "Enregistrer", cancel: "Annuler", edit: "Modifier",
    now: "À semer maintenant dans votre stock", now_none: "Aucune de vos graines n'est à semer ce mois-ci.", all: "Votre stock", place: "Lieu de conservation", everywhere: "Partout",
    empty: "Pas encore de graines. Ajoutez vos sachets pour savoir quand les semer et combien de temps ils se gardent.",
    status: { ok: (y) => `bon jusqu'en ${y}`, use_this_year: () => "à utiliser cette année", old: (y) => `périmé (${y})` },
    bought: (y) => `de ${y}`, germ: (p) => `Germination ${p} %`, germ_tested: (p, d) => `Germination ${p} %, testée le ${d}`,
    advice: { thicker: "semez un peu plus serré", double: "semez deux fois plus serré", replace: "ne lève presque plus, rachetez des graines" },
    sown: "Semé", done: "Terminé", buy: "Nouvelles graines", failed: "Cela n'a pas fonctionné. Veuillez réessayer.",
  },
  de: {
    add: "Tütchen hinzufügen", new_title: "Tütchen hinzufügen", edit_title: "Tütchen ändern",
    crop: "Kultur", crop_hint: "Zum Beispiel Möhre", variety: "Sorte", optional: "Darf leer bleiben",
    year: "Gekauft", use_by: "Gut bis Ende", computed: "Berechnen wir", amount: "Wie viel", amount_hint: "Zum Beispiel 1 Tütchen",
    storage: "Aufbewahrungsort", storage_hint: "Zum Beispiel Dose im Schuppen", germination: "Keimfähigkeit in %", germination_hint: "Steht manchmal auf dem Tütchen",
    test: "Keimfähigkeit selbst testen", test_how: "Lege 10 Samen auf feuchtes Küchenpapier in einen Beutel, an einen warmen Ort. Zähle nach ein bis drei Wochen, wie viele keimen.",
    came_up: "Gekeimt", out_of: "Von", tested: (p) => `Keimfähigkeit: ${p} %, heute getestet`,
    save: "Speichern", cancel: "Abbrechen", edit: "Ändern",
    now: "Jetzt aus deinem Vorrat säen", now_none: "Aus deinem Vorrat muss diesen Monat nichts gesät werden.", all: "Dein Vorrat", place: "Aufbewahrungsort", everywhere: "Überall",
    empty: "Noch kein Saatgut. Füge deine Tütchen hinzu, dann siehst du, wann du sie säen kannst und wie lange sie halten.",
    status: { ok: (y) => `gut bis ${y}`, use_this_year: () => "dieses Jahr verbrauchen", old: (y) => `abgelaufen (${y})` },
    bought: (y) => `von ${y}`, germ: (p) => `Keimfähigkeit ${p} %`, germ_tested: (p, d) => `Keimfähigkeit ${p} %, getestet am ${d}`,
    advice: { thicker: "säe etwas dichter", double: "säe doppelt so dicht", replace: "keimt kaum noch, kauf neues Saatgut" },
    sown: "Ausgesät", done: "Aufgebraucht", buy: "Neues Saatgut", failed: "Das hat nicht geklappt. Bitte versuche es noch einmal.",
  },
  it: {
    add: "Aggiungi una bustina", new_title: "Aggiungi una bustina", edit_title: "Modifica bustina", crop: "Coltura", crop_hint: "Per esempio Carota", variety: "Varietà", optional: "Facoltativo", year: "Comprata nel", use_by: "Buona fino a fine", computed: "Lo calcoliamo noi",
    amount: "Quanto", amount_hint: "Per esempio 1 bustina", storage: "Dove sta", storage_hint: "Per esempio scatola nel capanno", germination: "Germinabilità in %", germination_hint: "A volte è sulla bustina",
    test: "Prova tu la germinabilità", test_how: "Metti 10 semi su carta da cucina umida in un sacchetto, al caldo. Dopo una-tre settimane conta quanti sono germogliati.", came_up: "Germogliati", out_of: "Su", tested: (p) => `Germinabilità: ${p}%, provata oggi`,
    save: "Salva", cancel: "Annulla", edit: "Modifica", now: "Da seminare ora dalla tua scorta", now_none: "Questo mese nessuno dei tuoi semi va seminato.", all: "La tua scorta", place: "Dove sta", everywhere: "Ovunque", empty: "Ancora nessun seme. Aggiungi le tue bustine per vedere quando seminarle e quanto durano.",
    status: { ok: (y) => `buona fino al ${y}`, use_this_year: () => "da usare quest'anno", old: (y) => `scaduta (${y})` }, bought: (y) => `del ${y}`, germ: (p) => `Germinabilità ${p}%`, germ_tested: (p, d) => `Germinabilità ${p}%, provata il ${d}`,
    advice: { thicker: "semina un po' più fitto", double: "semina fitto il doppio", replace: "quasi non germina, compra semi nuovi" }, sown: "Seminata", done: "Finita", buy: "Semi nuovi", failed: "Non ha funzionato. Riprova.",
  },
  pl: {
    add: "Dodaj torebkę", new_title: "Dodaj torebkę", edit_title: "Zmień torebkę", crop: "Roślina", crop_hint: "Na przykład Marchew", variety: "Odmiana", optional: "Opcjonalnie", year: "Rok zakupu", use_by: "Dobre do końca roku", computed: "Obliczymy to",
    amount: "Ile", amount_hint: "Na przykład 1 torebka", storage: "Miejsce przechowywania", storage_hint: "Na przykład puszka w altanie", germination: "Zdolność kiełkowania w %", germination_hint: "Czasem podana na torebce",
    test: "Sprawdź kiełkowanie samodzielnie", test_how: "Połóż 10 nasion na wilgotnym ręczniku papierowym w woreczku, w ciepłym miejscu. Po tygodniu do trzech policz, ile wykiełkowało.", came_up: "Wykiełkowało", out_of: "Z", tested: (p) => `Kiełkowanie: ${p}%, sprawdzone dzisiaj`,
    save: "Zapisz", cancel: "Anuluj", edit: "Zmień", now: "Do wysiewu teraz z Twojego zapasu", now_none: "W tym miesiącu żadne z Twoich nasion nie wymagają wysiewu.", all: "Twój zapas", place: "Miejsce przechowywania", everywhere: "Wszędzie", empty: "Nie masz jeszcze nasion. Dodaj torebki, aby zobaczyć, kiedy je wysiać i jak długo są dobre.",
    status: { ok: (y) => `dobre do ${y}`, use_this_year: () => "zużyj w tym roku", old: (y) => `po terminie (${y})` }, bought: (y) => `z ${y}`, germ: (p) => `Kiełkowanie ${p}%`, germ_tested: (p, d) => `Kiełkowanie ${p}%, sprawdzone ${d}`,
    advice: { thicker: "siej trochę gęściej", double: "siej dwa razy gęściej", replace: "prawie nie kiełkuje, kup nowe nasiona" }, sown: "Wysiane", done: "Zużyte", buy: "Nowe nasiona", failed: "Nie udało się. Spróbuj ponownie.",
  },
  pt: {
    add: "Acrescentar um pacote", new_title: "Acrescentar um pacote", edit_title: "Alterar pacote", crop: "Cultura", crop_hint: "Por exemplo Cenoura", variety: "Variedade", optional: "Opcional", year: "Comprado em", use_by: "Bom até ao fim de", computed: "Nós calculamos",
    amount: "Quanto", amount_hint: "Por exemplo 1 pacote", storage: "Onde está guardado", storage_hint: "Por exemplo lata no barracão", germination: "Germinação em %", germination_hint: "Às vezes vem no pacote",
    test: "Teste a germinação em casa", test_how: "Ponha 10 sementes em papel de cozinha húmido dentro de um saco, num sítio quente. Ao fim de uma a três semanas conte quantas germinaram.", came_up: "Germinaram", out_of: "De", tested: (p) => `Germinação: ${p}%, testada hoje`,
    save: "Guardar", cancel: "Cancelar", edit: "Alterar", now: "Para semear agora, das suas sementes", now_none: "Este mês não há sementes suas para semear.", all: "As suas sementes", place: "Onde está guardado", everywhere: "Em todo o lado", empty: "Ainda não há sementes. Acrescente os seus pacotes para ver quando os semear e quanto tempo duram.",
    status: { ok: (y) => `bom até ${y}`, use_this_year: () => "usar este ano", old: (y) => `fora de prazo (${y})` }, bought: (y) => `de ${y}`, germ: (p) => `Germinação ${p}%`, germ_tested: (p, d) => `Germinação ${p}%, testada em ${d}`,
    advice: { thicker: "semeie um pouco mais junto", double: "semeie o dobro", replace: "quase não nasce, compre sementes novas" }, sown: "Semeado", done: "Gasto", buy: "Sementes novas", failed: "Não resultou. Tente de novo.",
  },
  es: {
    add: "Añadir un sobre", new_title: "Añadir un sobre", edit_title: "Cambiar el sobre",
    crop: "Cultivo", crop_hint: "Por ejemplo Zanahoria", variety: "Variedad", optional: "Opcional",
    year: "Comprado en", use_by: "Bueno hasta finales de", computed: "Lo calculamos nosotros", amount: "Cantidad", amount_hint: "Por ejemplo 1 sobre",
    storage: "Dónde se guarda", storage_hint: "Por ejemplo lata del cobertizo", germination: "Germinación en %", germination_hint: "A veces lo pone en el sobre",
    test: "Prueba tú la germinación", test_how: "Pon 10 semillas en papel de cocina húmedo dentro de una bolsa, en un sitio cálido. Cuenta cuántas brotan entre una y tres semanas después.",
    came_up: "Han brotado", out_of: "De", tested: (p) => `Germinación: ${p} %, probada hoy`,
    save: "Guardar", cancel: "Cancelar", edit: "Cambiar",
    now: "Sembrar ahora de lo que tienes", now_none: "Este mes no toca sembrar ninguna de tus semillas.", all: "Tus semillas", place: "Dónde se guarda", everywhere: "En todas partes",
    empty: "Aún no hay semillas. Añade tus sobres para ver cuándo sembrarlos y cuánto aguantan.",
    status: { ok: (y) => `buenas hasta ${y}`, use_this_year: () => "úsalas este año", old: (y) => `caducadas (${y})` },
    bought: (y) => `de ${y}`, germ: (p) => `Germinación ${p} %`, germ_tested: (p, d) => `Germinación ${p} %, probada el ${d}`,
    advice: { thicker: "siembra algo más denso", double: "siembra el doble de denso", replace: "casi no brotan, compra semillas nuevas" },
    sown: "Sembrado", done: "Gastado", buy: "Semillas nuevas", failed: "No ha funcionado. Inténtalo de nuevo.",
  },
  gl: {
    add: "Engadir un sobre", new_title: "Engadir un sobre", edit_title: "Cambiar o sobre",
    crop: "Cultivo", crop_hint: "Por exemplo Cenoria", variety: "Variedade", optional: "Opcional",
    year: "Mercado en", use_by: "Bo ata finais de", computed: "Calculámolo nós", amount: "Cantidade", amount_hint: "Por exemplo 1 sobre",
    storage: "Onde se garda", storage_hint: "Por exemplo lata do alpendre", germination: "Xerminación en %", germination_hint: "Ás veces ponno no sobre",
    test: "Proba ti a xerminación", test_how: "Pon 10 sementes en papel de cociña húmido dentro dunha bolsa, nun sitio cálido. Conta cantas brotan entre unha e tres semanas despois.",
    came_up: "Brotaron", out_of: "De", tested: (p) => `Xerminación: ${p} %, probada hoxe`,
    save: "Gardar", cancel: "Cancelar", edit: "Cambiar",
    now: "Sementar agora do que tes", now_none: "Este mes non toca sementar ningunha das túas sementes.", all: "As túas sementes", place: "Onde se garda", everywhere: "En todas partes",
    empty: "Aínda non hai sementes. Engade os teus sobres para ver cando sementalos e canto aguantan.",
    status: { ok: (y) => `boas ata ${y}`, use_this_year: () => "úsaas este ano", old: (y) => `caducadas (${y})` },
    bought: (y) => `de ${y}`, germ: (p) => `Xerminación ${p} %`, germ_tested: (p, d) => `Xerminación ${p} %, probada o ${d}`,
    advice: { thicker: "sementa algo máis mesto", double: "sementa o dobre de mesto", replace: "case non brotan, merca sementes novas" },
    sown: "Sementado", done: "Gastado", buy: "Sementes novas", failed: "Non funcionou. Téntao de novo.",
  },
};

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const FIELDS = ["crop", "variety", "year", "use_by", "amount", "storage", "germination"];

class MoestuinSeeds extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._place = ""; // only show the packets that are kept here
    this._draft = null; // the packet in the form
    this._sown = new Set(); // sown just now
    this._error = "";
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const value = this.context;
      delete this.context;
      this.context = value;
    }
  }

  // context: { hass, language, locale, dark, state, crops, today, icon, sow }
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!old || old.language !== context.language) {
      this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="seeds"><div id="form"></div><div id="list"></div></div>`;
      this._drawForm();
      this._drawList();
    } else if (old.state !== context.state || old.dark !== context.dark) this._drawList();
  }

  get context() {
    return this._context;
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  get _seeds() {
    return this._context.state?.attributes.seeds || [];
  }

  get _places() {
    return [...new Set(this._seeds.map((s) => s.storage).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  }

  _call(service, data) {
    return this._context.hass.callService("moestuin", service, data);
  }

  _on(selector, event, handler) {
    this.shadowRoot.querySelectorAll(selector).forEach((el) => el.addEventListener(event, (ev) => handler(el, ev)));
  }

  // ---------- the form ----------

  _drawForm() {
    const part = this.shadowRoot.getElementById("form");
    const t = this._t;
    const d = this._draft;
    if (!d) {
      part.innerHTML = `<button class="primary" id="add"><ha-icon icon="mdi:plus"></ha-icon>${esc(t.add)}</button>`;
      this._on("#add", "click", () => this._open({ year: Number(this._context.today.slice(0, 4)) }));
      return;
    }
    const year = Number(this._context.today.slice(0, 4));
    const field = (name, label, attributes) => `<label>${esc(label)}<input name="${name}" value="${esc(d[name])}" ${attributes}></label>`;
    part.innerHTML = `<form class="card">
      <h3>${esc(d.seed_id ? t.edit_title : t.new_title)}</h3>
      <div class="grid">
        ${field("crop", t.crop, `required list="crops" maxlength="80" placeholder="${esc(t.crop_hint)}"`)}
        ${field("variety", t.variety, `maxlength="80" placeholder="${esc(t.optional)}"`)}
        ${field("year", t.year, `type="number" min="1990" max="${year}"`)}
        ${field("use_by", t.use_by, `type="number" min="1990" max="2100" placeholder="${esc(t.computed)}"`)}
        ${field("amount", t.amount, `maxlength="60" placeholder="${esc(t.amount_hint)}"`)}
        ${field("storage", t.storage, `list="places" maxlength="80" placeholder="${esc(t.storage_hint)}"`)}
        ${field("germination", t.germination, `type="number" min="0" max="100" placeholder="${esc(t.germination_hint)}"`)}
      </div>
      <datalist id="crops">${this._context.crops.map((c) => `<option value="${esc(c.name)}"></option>`).join("")}</datalist>
      <datalist id="places">${this._places.map((p) => `<option value="${esc(p)}"></option>`).join("")}</datalist>
      <details ${d.up ? "open" : ""}><summary>${esc(t.test)}</summary>
        <p class="muted">${esc(t.test_how)}</p>
        <div class="row test">
          <label>${esc(t.came_up)}<input name="up" type="number" min="0" max="1000" value="${esc(d.up)}"></label>
          <label>${esc(t.out_of)}<input name="of" type="number" min="1" max="1000" value="${esc(d.of)}"></label>
          <span id="result" role="status"></span>
        </div>
      </details>
      <p class="error" role="alert">${esc(this._error)}</p>
      <div class="row"><button class="primary" ${this._busy ? "disabled" : ""}>${esc(t.save)}</button>
        <button type="button" class="quiet" id="cancel">${esc(t.cancel)}</button></div>
    </form>`;
    const form = part.querySelector("form");
    for (const name of FIELDS) form.elements[name].addEventListener("input", (ev) => (d[name] = ev.target.value));
    // Another number is no longer the result of the test.
    form.elements.germination.addEventListener("input", () => (d.tested_on = null));
    for (const name of ["up", "of"]) {
      form.elements[name].addEventListener("input", (ev) => {
        d[name] = ev.target.value;
        const [up, of] = [Number(d.up), Number(d.of)];
        const valid = d.up !== "" && of > 0 && up >= 0 && up <= of;
        if (valid) {
          d.germination = form.elements.germination.value = Math.round((up / of) * 100);
          d.tested_on = this._context.today;
        }
        part.querySelector("#result").textContent = valid ? t.tested(d.germination) : "";
      });
    }
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      this._save();
    });
    this._on("#cancel", "click", () => this._close());
  }

  _open(values) {
    this._draft = { crop: "", variety: "", year: "", use_by: "", amount: "", storage: this._place, germination: "", tested_on: null, up: "", of: 10, ...values };
    this._error = "";
    this._drawForm();
    const form = this.shadowRoot.querySelector("form");
    form.scrollIntoView({ block: "center" });
    form.elements[values.seed_id ? "germination" : "crop"].focus({ preventScroll: true });
  }

  _edit(id) {
    const seed = this._seeds.find((s) => s.id === id);
    const values = Object.fromEntries(FIELDS.map((name) => [name, (name === "crop" ? seed.name : seed[name]) ?? ""]));
    this._open({ ...values, seed_id: id, tested_on: seed.tested_on || null, name: seed.name });
  }

  _close() {
    this._draft = null;
    this._drawForm();
  }

  async _save() {
    const d = this._draft;
    if (this._busy || !d.crop.trim()) return;
    this._busy = true;
    this._error = "";
    this._drawForm();
    const number = (value) => (value === "" || value === null ? null : Number(value));
    const word = (value) => String(value).trim() || null;
    const data = {
      variety: word(d.variety), year: number(d.year), use_by: number(d.use_by), amount: word(d.amount),
      storage: word(d.storage), germination: number(d.germination), tested_on: d.tested_on,
    };
    if (d.seed_id) data.seed_id = d.seed_id;
    // The name of a variety as crop fills in the variety, unless that was filled in as well.
    if (!d.seed_id || d.crop.trim() !== d.name) data.crop = d.crop.trim();
    if (data.crop && !data.variety) delete data.variety;
    try {
      await this._call("save_seed", data);
      this._busy = false;
      this._close();
    } catch (err) {
      console.error("Harvestino: could not save the seeds", err);
      this._busy = false;
      this._error = this._t.failed;
      this._drawForm();
    }
  }

  // ---------- the lists ----------

  _card(seed) {
    const t = this._t;
    const usable = seed.sow_now && seed.status !== "old";
    const facts = [seed.year && t.bought(seed.year), seed.amount].filter(Boolean).join(" · ");
    const date = seed.tested_on && inWords(new Date(`${seed.tested_on}T12:00:00`).toLocaleDateString(localeFor(this._context.locale), { day: "numeric", month: "short", year: "numeric" }), this._context.locale);
    const advice = t.advice[seed.sow_advice];
    const germ = seed.germination === null || seed.germination === undefined ? ""
      : `<div class="small ${seed.sow_advice === "replace" ? "warn" : ""}">🌱 ${esc((date ? t.germ_tested(seed.germination, date) : t.germ(seed.germination)) + (advice ? `: ${advice}` : ""))}</div>`;
    return `<article class="seed ${esc(seed.status)}">
      <span class="pack">${this._context.icon(seed.crop_id ? { crop_id: seed.crop_id } : seed.name)}</span>
      <div class="what"><b>${esc(seed.name)}</b>${seed.variety ? ` <span class="muted">· ${esc(seed.variety)}</span>` : ""}
        ${facts ? `<div class="muted small">${esc(facts)}</div>` : ""}
        ${seed.storage ? `<div class="muted small">📦 ${esc(seed.storage)}</div>` : ""}${germ}</div>
      ${seed.last_good_year ? `<span class="due ${esc(seed.status)}">${esc(t.status[seed.status](seed.last_good_year))}</span>` : ""}
      <div class="actions">
        ${usable ? `<button class="pill" data-sow="${esc(seed.id)}" ${this._sown.has(seed.id) ? "disabled" : ""}><ha-icon icon="${this._sown.has(seed.id) ? "mdi:check" : "mdi:seed"}"></ha-icon>${esc(t.sown)}</button>` : ""}
        ${seed.shop_url && (seed.status !== "ok" || seed.sow_advice === "replace") ? `<a class="pill buy" href="${esc(seed.shop_url)}" target="_blank" rel="noopener sponsored"><ha-icon icon="mdi:cart-outline"></ha-icon>${esc(t.buy)}</a>` : ""}
        <button class="icon" data-edit="${esc(seed.id)}" title="${esc(t.edit)}" aria-label="${esc(`${t.edit}: ${seed.name}`)}"><ha-icon icon="mdi:pencil-outline"></ha-icon></button>
        <button class="pill quiet" data-done="${esc(seed.id)}"><ha-icon icon="mdi:check"></ha-icon>${esc(t.done)}</button>
      </div>
    </article>`;
  }

  _drawList() {
    const part = this.shadowRoot.getElementById("list");
    const t = this._t;
    const places = this._places;
    if (!places.includes(this._place)) this._place = "";
    const seeds = this._seeds.filter((s) => !this._place || s.storage === this._place);
    const now = this._seeds.filter((s) => s.sow_now && s.status !== "old");
    part.innerHTML = `<section class="box"><h3>🌱 ${esc(t.now)}</h3>
        ${now.length ? now.map((s) => this._card(s)).join("") : `<p class="muted">${esc(this._seeds.length ? t.now_none : t.empty)}</p>`}</section>
      ${this._seeds.length ? `<section class="box"><h3>📦 ${esc(t.all)} (${this._seeds.length})</h3>
        ${places.length > 1 ? `<label class="filter">${esc(t.place)}<select id="place"><option value="">${esc(t.everywhere)}</option>${places.map((p) => `<option ${p === this._place ? "selected" : ""}>${esc(p)}</option>`).join("")}</select></label>` : ""}
        ${seeds.map((s) => this._card(s)).join("")}</section>` : ""}`;
    const seedOf = (id) => this._seeds.find((s) => s.id === id);
    this._on("#place", "change", (el) => {
      this._place = el.selectedIndex ? el.value : "";
      this._drawList();
    });
    this._on("[data-edit]", "click", (el) => this._edit(el.dataset.edit));
    this._on("[data-done]", "click", (el) => {
      if (this._draft?.seed_id === el.dataset.done) this._close();
      this._call("delete_seed", { seed_id: el.dataset.done });
    });
    this._on("[data-sow]", "click", async (el) => {
      if (!(await this._context.sow(seedOf(el.dataset.sow)))) return;
      this._sown.add(el.dataset.sow);
      this._drawList();
    });
  }
}

const STYLES = `
  :host { display: block; --bg: #fbf7ec; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.35); --warn: #a8442f; }
  :host([dark]) { color-scheme: dark; --bg: #1f2219; --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --warn: #f0a08e; }
  * { box-sizing: border-box; }
  .seeds, #list, form { display: grid; gap: 14px; color: var(--text); min-width: 0; }
  h3, p { margin: 0; }
  h3 { font-size: 1.05rem; }
  .muted { color: var(--muted); line-height: 1.45; }
  .small { font-size: 0.86rem; line-height: 1.45; }
  .warn, .error { color: var(--warn); font-weight: 700; }
  .error:empty { display: none; }
  .box, .card { background: var(--surface); border-radius: 18px; padding: 14px; box-shadow: 0 2px 10px rgba(60,70,40,0.08); display: grid; gap: 8px; }
  .card { gap: 12px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); gap: 10px 14px; }
  label { display: grid; gap: 5px; font-size: 0.9rem; font-weight: 700; min-width: 0; }
  input, select { font: inherit; font-size: 1rem; font-weight: 400; color: inherit; background: var(--bg); border: 1px solid var(--line); border-radius: 12px; padding: 9px 12px; width: 100%; min-height: 44px; }
  summary { cursor: pointer; color: var(--green-dark); font-weight: 700; padding: 8px 0; }
  .row { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; }
  .test { margin-top: 10px; align-items: flex-end; }
  .test input { width: 96px; }
  #result { padding: 11px 0; font-weight: 700; color: var(--green-dark); }
  .filter { max-width: 280px; }
  button, .pill { font: inherit; color: inherit; cursor: pointer; background: none; border: none; }
  button:disabled { opacity: 0.55; cursor: default; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  .primary { justify-self: start; display: inline-flex; align-items: center; gap: 8px; background: var(--green-dark); color: var(--surface); font-weight: 700; border-radius: 999px; padding: 10px 20px; min-height: 44px; }
  .quiet { color: var(--green-dark); font-weight: 700; padding: 10px 12px; min-height: 44px; border-radius: 999px; }
  .seed { display: flex; align-items: center; gap: 8px 10px; padding: 8px 10px; border-radius: 14px; background: var(--bg); flex-wrap: wrap; }
  .seed.old { background: #fbe9e4; }
  :host([dark]) .seed.old { background: #3c2a25; }
  .pack { width: 38px; height: 44px; border-radius: 6px 6px 10px 10px; background: linear-gradient(180deg, #f3e3c3, #e2c99a); display: flex; align-items: center; justify-content: center; box-shadow: inset 0 6px 0 rgba(0,0,0,0.06); }
  .pack img { width: 30px; height: 30px; }
  .what { flex: 1; min-width: 150px; overflow-wrap: anywhere; }
  .due { font-size: 0.8rem; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: var(--soft); color: var(--green-dark); }
  .due.use_this_year { background: #fdf0c8; color: #7a5a00; }
  .due.old { background: #f6cfc4; color: #8a2f1b; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-left: auto; }
  .pill { display: inline-flex; align-items: center; gap: 6px; font-size: 0.86rem; font-weight: 700; border-radius: 999px; padding: 8px 14px; min-height: 40px; background: var(--soft); color: var(--green-dark); text-decoration: none; --mdc-icon-size: 18px; }
  .pill.quiet { background: none; color: var(--muted); }
  .pill.buy { background: #fdf0c8; color: #7a5a00; }
  .icon { width: 40px; height: 40px; padding: 0; border-radius: 12px; color: var(--muted); --mdc-icon-size: 20px; }
`;

if (!customElements.get("moestuin-seeds")) customElements.define("moestuin-seeds", MoestuinSeeds);
