/*
 * Harvestino example gardens: ready-made beds to look at and take over.
 * Used by the card (a part of its own) and by the setup wizard.
 */

import { errorText } from "./moestuin-error.js";
import { localeFor } from "./moestuin-garden-words.js";

const ICONS = "/moestuin_static/icons";
// The version of this file, so that the browser can keep the pictures until the next update.
const ICON_VERSION = new URL(import.meta.url).search;
const PLACES = ["garden", "raised", "balcony", "greenhouse"];

// Polish counts in three ways: 1 roślina, 2 rośliny, 5 roślin.
const plural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

const TEXTS = {
  nl: {
    intro: "Neem een kant-en-klare moestuin over, met elke plant al op zijn plek.",
    filter: "Soort tuin",
    all: "Alles",
    places: { garden: "Volle grond", raised: "Verhoogde bak", balcony: "Balkon", greenhouse: "Kas" },
    sun: { full_sun: "Volle zon", partial_shade: "Halfschaduw" },
    levels: { 1: "Makkelijk", 2: "Iets meer werk" },
    crops: (n) => `${n} ${n === 1 ? "gewas" : "gewassen"}`,
    loading: "Voorbeeldtuinen laden…",
    failed: "Dat lukte niet. Probeer het nog eens.",
    back: "Alle voorbeeldtuinen",
    size: (w, l) => `${w} bij ${l} m`,
    plants_title: "Dit staat erin",
    hint: "Tik op een gewas als je het niet wilt.",
    plants: (n) => `${n} ${n === 1 ? "plant" : "planten"}`,
    actions: { sow_indoors: "binnen zaaien", sow_outdoors: "buiten zaaien", plant_out: "uitplanten", set_out: "poten" },
    now: "nu",
    months: ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
    tip: "Tip",
    use: "Neem deze tuin over",
    saving: "Tuin overnemen…",
    own: "Je eigen bedden blijven staan. De nieuwe komen er op de plattegrond onder.",
    done: "De tuin staat in je moestuin",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "gewas" : "gewassen"} in ${beds} ${beds === 1 ? "bed" : "bedden"}. Leg in de plantagenda vast wanneer je zaait of plant.`,
    first: "Je eerste klussen",
    open: "Naar mijn moestuin",
    undo: "Ongedaan maken",
    undone: "De tuin is weer weggehaald.",
  },
  en: {
    intro: "Take over a ready-made garden, with every plant already in its place.",
    filter: "Kind of garden",
    all: "All",
    places: { garden: "Open ground", raised: "Raised bed", balcony: "Balcony", greenhouse: "Greenhouse" },
    sun: { full_sun: "Full sun", partial_shade: "Partial shade" },
    levels: { 1: "Easy", 2: "A bit more work" },
    crops: (n) => `${n} ${n === 1 ? "crop" : "crops"}`,
    loading: "Loading the example gardens…",
    failed: "That didn't work. Please try again.",
    back: "All example gardens",
    size: (w, l) => `${w} by ${l} m`,
    plants_title: "What's in it",
    hint: "Tap a crop if you don't want it.",
    plants: (n) => `${n} ${n === 1 ? "plant" : "plants"}`,
    actions: { sow_indoors: "sow indoors", sow_outdoors: "sow outdoors", plant_out: "plant out", set_out: "set out" },
    now: "now",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    tip: "Tip",
    use: "Take over this garden",
    saving: "Taking over the garden…",
    own: "Your own beds stay. The new ones go below them on the garden plan.",
    done: "The garden has been added to yours",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "crop" : "crops"} in ${beds} ${beds === 1 ? "bed" : "beds"}. Record in the planting diary when you sow or plant.`,
    first: "Your first jobs",
    open: "Go to my garden",
    undo: "Undo",
    undone: "The garden has been removed again.",
  },
  fr: {
    intro: "Reprenez un potager tout prêt, avec chaque plante déjà à sa place.",
    filter: "Type de potager",
    all: "Tous",
    places: { garden: "Pleine terre", raised: "Bac", balcony: "Balcon", greenhouse: "Serre" },
    sun: { full_sun: "Plein soleil", partial_shade: "Mi-ombre" },
    levels: { 1: "Facile", 2: "Un peu plus de travail" },
    crops: (n) => `${n} ${n === 1 ? "culture" : "cultures"}`,
    loading: "Chargement des potagers modèles…",
    failed: "Cela n'a pas fonctionné. Réessayez.",
    back: "Tous les potagers modèles",
    size: (w, l) => `${w} sur ${l} m`,
    plants_title: "Ce qu'il contient",
    hint: "Touchez une culture si vous n'en voulez pas.",
    plants: (n) => `${n} ${n === 1 ? "plante" : "plantes"}`,
    actions: { sow_indoors: "semer à l'intérieur", sow_outdoors: "semer dehors", plant_out: "planter dehors", set_out: "planter" },
    now: "maintenant",
    months: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    tip: "Conseil",
    use: "Reprendre ce potager",
    saving: "Ajout du potager…",
    own: "Vos planches restent en place. Les nouvelles s'ajoutent en dessous sur le plan.",
    done: "Le potager a été ajouté au vôtre",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "culture" : "cultures"} dans ${beds} ${beds === 1 ? "planche" : "planches"}. Notez dans le journal quand vous semez ou plantez.`,
    first: "Vos premières tâches",
    open: "Aller à mon potager",
    undo: "Annuler",
    undone: "Le potager a été retiré.",
  },
  de: {
    intro: "Übernimm einen fertigen Garten, in dem jede Pflanze schon ihren Platz hat.",
    filter: "Art des Gartens",
    all: "Alle",
    places: { garden: "Freiland", raised: "Hochbeet", balcony: "Balkon", greenhouse: "Gewächshaus" },
    sun: { full_sun: "Volle Sonne", partial_shade: "Halbschatten" },
    levels: { 1: "Einfach", 2: "Etwas mehr Arbeit" },
    crops: (n) => `${n} ${n === 1 ? "Kultur" : "Kulturen"}`,
    loading: "Beispielgärten werden geladen…",
    failed: "Das hat nicht geklappt. Versuche es noch einmal.",
    back: "Alle Beispielgärten",
    size: (w, l) => `${w} mal ${l} m`,
    plants_title: "Das wächst darin",
    hint: "Tippe eine Kultur an, wenn du sie nicht möchtest.",
    plants: (n) => `${n} ${n === 1 ? "Pflanze" : "Pflanzen"}`,
    actions: { sow_indoors: "drinnen säen", sow_outdoors: "draußen säen", plant_out: "auspflanzen", set_out: "stecken" },
    now: "jetzt",
    months: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
    tip: "Tipp",
    use: "Diesen Garten übernehmen",
    saving: "Garten wird übernommen…",
    own: "Deine eigenen Beete bleiben. Die neuen kommen im Gartenplan darunter.",
    done: "Der Garten ist jetzt in deinem Gemüsegarten",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "Kultur" : "Kulturen"} in ${beds} ${beds === 1 ? "Beet" : "Beeten"}. Trage im Gartentagebuch ein, wann du säst oder pflanzt.`,
    first: "Deine ersten Aufgaben",
    open: "Zu meinem Garten",
    undo: "Rückgängig machen",
    undone: "Der Garten wurde wieder entfernt.",
  },
  it: {
    intro: "Copia un orto già pronto, con ogni pianta al suo posto.", filter: "Tipo di orto", all: "Tutti", places: { garden: "Piena terra", raised: "Aiuola rialzata", balcony: "Balcone", greenhouse: "Serra" },
    sun: { full_sun: "Pieno sole", partial_shade: "Mezz'ombra" }, levels: { 1: "Facile", 2: "Un po' più di lavoro" }, crops: (n) => `${n} ${n === 1 ? "coltura" : "colture"}`,
    loading: "Carico gli orti di esempio…", failed: "Non ha funzionato. Riprova.", back: "Tutti gli orti di esempio", size: (w, l) => `${w} per ${l} m`, plants_title: "Che cosa c'è", hint: "Tocca una coltura se non la vuoi.", plants: (n) => `${n} ${n === 1 ? "pianta" : "piante"}`,
    actions: { sow_indoors: "semina al chiuso", sow_outdoors: "semina all'aperto", plant_out: "trapianta fuori", set_out: "pianta" }, now: "ora", months: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
    tip: "Consiglio", use: "Copia questo orto", saving: "Copio l'orto…", own: "Le tue aiuole restano. Quelle nuove vanno sotto, nella pianta dell'orto.", done: "L'orto è stato aggiunto al tuo",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "coltura" : "colture"} in ${beds} ${beds === 1 ? "aiuola" : "aiuole"}. Annota nel diario quando semini o pianti.`,
    first: "I primi lavori", open: "Vai al mio orto", undo: "Annulla", undone: "L'orto è stato tolto di nuovo.",
  },
  pl: {
    intro: "Przejmij gotowy ogród, w którym każda roślina ma już swoje miejsce.", filter: "Rodzaj ogrodu", all: "Wszystkie", places: { garden: "Grunt", raised: "Podwyższona grządka", balcony: "Balkon", greenhouse: "Szklarnia" },
    sun: { full_sun: "Pełne słońce", partial_shade: "Półcień" }, levels: { 1: "Łatwy", 2: "Trochę więcej pracy" }, crops: (n) => `${n} ${plural(n, "gatunek", "gatunki", "gatunków")}`,
    loading: "Wczytuję przykładowe ogrody…", failed: "Nie udało się. Spróbuj ponownie.", back: "Wszystkie przykładowe ogrody", size: (w, l) => `${w} na ${l} m`, plants_title: "Co w nim rośnie", hint: "Dotknij rośliny, jeśli jej nie chcesz.", plants: (n) => `${n} ${plural(n, "roślina", "rośliny", "roślin")}`,
    actions: { sow_indoors: "siew w domu", sow_outdoors: "siew do gruntu", plant_out: "wysadzanie", set_out: "sadzenie" }, now: "teraz", months: ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"],
    tip: "Wskazówka", use: "Przejmij ten ogród", saving: "Przejmuję ogród…", own: "Twoje grządki zostają. Nowe znajdą się pod nimi na planie ogrodu.", done: "Ogród dodano do Twojego",
    done_text: (plants, beds) => `${plants} ${plural(plants, "gatunek", "gatunki", "gatunków")} na ${beds} ${beds === 1 ? "grządce" : "grządkach"}. Zapisuj w dzienniku ogrodu, kiedy siejesz lub sadzisz.`,
    first: "Pierwsze prace", open: "Przejdź do mojego ogrodu", undo: "Cofnij", undone: "Ogród został usunięty.",
  },
  pt: {
    intro: "Use uma horta já feita, com cada planta no seu lugar.", filter: "Tipo de horta", all: "Todas", places: { garden: "Plena terra", raised: "Canteiro elevado", balcony: "Varanda", greenhouse: "Estufa" },
    sun: { full_sun: "Pleno sol", partial_shade: "Meia-sombra" }, levels: { 1: "Fácil", 2: "Um pouco mais de trabalho" }, crops: (n) => `${n} ${n === 1 ? "cultura" : "culturas"}`,
    loading: "A carregar as hortas de exemplo…", failed: "Não resultou. Tente de novo.", back: "Todas as hortas de exemplo", size: (w, l) => `${w} por ${l} m`, plants_title: "O que tem", hint: "Toque numa cultura se não a quiser.", plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`,
    actions: { sow_indoors: "semear dentro de casa", sow_outdoors: "semear lá fora", plant_out: "plantar lá fora", set_out: "plantar" }, now: "agora", months: ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"],
    tip: "Dica", use: "Usar esta horta", saving: "A copiar a horta…", own: "Os seus canteiros ficam. Os novos vão para baixo deles na planta da horta.", done: "A horta foi acrescentada à sua",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "cultura" : "culturas"} em ${beds} ${beds === 1 ? "canteiro" : "canteiros"}. Registe no diário quando semear ou plantar.`,
    first: "Os primeiros trabalhos", open: "Ir para a minha horta", undo: "Anular", undone: "A horta foi retirada.",
  },
  es: {
    intro: "Copia un huerto ya preparado, con cada planta en su sitio.",
    filter: "Tipo de huerto",
    all: "Todos",
    places: { garden: "Tierra", raised: "Bancal elevado", balcony: "Balcón", greenhouse: "Invernadero" },
    sun: { full_sun: "Pleno sol", partial_shade: "Semisombra" },
    levels: { 1: "Fácil", 2: "Algo más de trabajo" },
    crops: (n) => `${n} ${n === 1 ? "cultivo" : "cultivos"}`,
    loading: "Cargando los huertos de ejemplo…",
    failed: "No ha funcionado. Inténtalo de nuevo.",
    back: "Todos los huertos de ejemplo",
    size: (w, l) => `${w} por ${l} m`,
    plants_title: "Qué incluye",
    hint: "Toca un cultivo si no lo quieres.",
    plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`,
    actions: { sow_indoors: "sembrar en semillero", sow_outdoors: "sembrar fuera", plant_out: "trasplantar", set_out: "plantar" },
    now: "ahora",
    months: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
    tip: "Consejo",
    use: "Copiar este huerto",
    saving: "Copiando el huerto…",
    own: "Tus bancales se quedan. Los nuevos se colocan debajo en el plano.",
    done: "El huerto se ha añadido al tuyo",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "cultivo" : "cultivos"} en ${beds} ${beds === 1 ? "bancal" : "bancales"}. Apunta en el diario de cultivo cuándo siembras o plantas.`,
    first: "Tus primeras labores",
    open: "Ir a mi huerto",
    undo: "Deshacer",
    undone: "Se ha quitado el huerto.",
  },
  gl: {
    intro: "Copia unha horta xa preparada, con cada planta no seu sitio.",
    filter: "Tipo de horta",
    all: "Todas",
    places: { garden: "Terra", raised: "Bancal elevado", balcony: "Balcón", greenhouse: "Invernadoiro" },
    sun: { full_sun: "Pleno sol", partial_shade: "Media sombra" },
    levels: { 1: "Doada", 2: "Algo máis de traballo" },
    crops: (n) => `${n} ${n === 1 ? "cultivo" : "cultivos"}`,
    loading: "Cargando as hortas de exemplo…",
    failed: "Non funcionou. Téntao de novo.",
    back: "Todas as hortas de exemplo",
    size: (w, l) => `${w} por ${l} m`,
    plants_title: "Que inclúe",
    hint: "Toca un cultivo se non o queres.",
    plants: (n) => `${n} ${n === 1 ? "planta" : "plantas"}`,
    actions: { sow_indoors: "sementar en sementeiro", sow_outdoors: "sementar fóra", plant_out: "transplantar", set_out: "plantar" },
    now: "agora",
    months: ["xaneiro", "febreiro", "marzo", "abril", "maio", "xuño", "xullo", "agosto", "setembro", "outubro", "novembro", "decembro"],
    tip: "Consello",
    use: "Copiar esta horta",
    saving: "Copiando a horta…",
    own: "Os teus bancais quedan. Os novos colócanse debaixo no plano.",
    done: "A horta engadiuse á túa",
    done_text: (plants, beds) => `${plants} ${plants === 1 ? "cultivo" : "cultivos"} en ${beds} ${beds === 1 ? "bancal" : "bancais"}. Apunta no diario de cultivo cando sementas ou plantas.`,
    first: "As túas primeiras labores",
    open: "Ir á miña horta",
    undo: "Desfacer",
    undone: "Quitouse a horta.",
  },
};

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinExamples extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._gardens = null;
    this._place = "all";
    this._open = null; // id of the garden on screen
    this._leaveOut = new Set();
    this._step = "browse"; // browse, saving or done
    this._message = "";
    // Set before this file was loaded: hand it to the setter.
    if (Object.hasOwn(this, "context")) {
      const { context } = this;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, dark, hasBeds }
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!old || old.language !== context.language) {
      this._gardens = null;
      this._load();
    } else if (old.hasBeds !== context.hasBeds && this._step === "browse") this._render();
  }

  async _load() {
    const { hass, language } = this._context;
    this._message = "";
    this._render();
    try {
      const { gardens } = await hass.callWS({ type: "moestuin/example_gardens", language });
      if (language !== this._context.language) return;
      this._gardens = gardens;
    } catch (err) {
      console.error("Harvestino: could not load the example gardens", err);
      this._message = TEXTS[language].failed;
    }
    this._render();
  }

  get _garden() {
    return this._gardens?.find((g) => g.id === this._open);
  }

  async _use() {
    this._step = "saving";
    this._message = "";
    this._render();
    try {
      const result = await this._context.hass.callService(
        "moestuin", "use_example_garden", { garden: this._open, leave_out: [...this._leaveOut] }, undefined, false, true
      );
      this._added = result.response;
      this._step = "done";
    } catch (err) {
      console.error("Harvestino: could not take over the garden", err);
      this._message = await errorText(this._context.hass, err, this._context.language, TEXTS[this._context.language].failed);
      this._step = "browse";
    }
    this._render(true);
  }

  async _undo() {
    const { hass, language } = this._context;
    const todo = Object.values(hass.entities || {}).find((e) => e.platform === "moestuin" && e.translation_key === "my_garden")?.entity_id;
    this._step = "undoing";
    this._render();
    try {
      await hass.callService("todo", "remove_item", { item: this._added.plants.map((p) => p.uid) }, { entity_id: todo });
      for (const bed of this._added.beds) await hass.callService("moestuin", "delete_bed", { bed_id: bed.id });
      this._message = TEXTS[language].undone;
      this._step = "browse";
    } catch (err) {
      console.error("Harvestino: could not undo", err);
      this._message = await errorText(hass, err, language, TEXTS[language].failed);
      this._step = "done";
    }
    this._render(true);
  }

  _finish() {
    this._open = null;
    this._step = "browse";
    this._message = "";
    this._render();
    this.dispatchEvent(new CustomEvent("moestuin-examples-finished", { bubbles: true, composed: true }));
  }

  // ---------- drawing ----------

  // The garden from above. Small drawings show one picture per crop, large ones every plant.
  _plan(garden, large) {
    const pad = 14;
    const plants = (bed) => bed.plants.filter((p) => !large || !this._leaveOut.has(p.crop_id)).map((p) => {
      const { x, y, width, length } = p.area;
      const left = bed.x + x;
      const top = bed.y + y;
      const image = (cx, cy, size) => `<image href="${ICONS}/${esc(p.crop_id)}.svg${ICON_VERSION}" x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}"/>`;
      let icons = "";
      if (large) {
        // Carrots stand 5 cm apart: draw as many as stay recognisable.
        const columns = Math.min(p.columns, Math.max(1, Math.floor(width / 19)));
        const rows = Math.min(p.rows, Math.max(1, Math.floor(length / 19)));
        const size = Math.min(width / columns, length / rows, 72) * 0.94;
        for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) icons += image(left + (width * (c + 0.5)) / columns, top + (length * (r + 0.5)) / rows, size);
      } else {
        const size = Math.min(width, length, 90) * 0.94;
        const count = Math.max(1, Math.min(3, Math.floor(Math.max(width, length) / size / 1.3)));
        for (let i = 0; i < count; i++) icons += width >= length ? image(left + (width * (i + 0.5)) / count, top + length / 2, size) : image(left + width / 2, top + (length * (i + 0.5)) / count, size);
      }
      return `<g>${bed.location === "pot" ? "" : `<rect class="patch" x="${left + 2}" y="${top + 2}" width="${width - 4}" height="${length - 4}" rx="6"/>`}${icons}${large ? `<title>${esc(p.name)}</title>` : ""}</g>`;
    }).join("");
    const beds = garden.beds.map((bed) => {
      const pot = bed.location === "pot";
      return `<rect class="soil ${bed.location} ${garden.place}" x="${bed.x - 3}" y="${bed.y - 3}" width="${bed.width + 6}" height="${bed.length + 6}" rx="${pot ? bed.width / 2 + 3 : 9}"/>${plants(bed)}`;
    }).join("");
    return `<svg viewBox="${-pad} ${-pad} ${garden.width + 2 * pad} ${garden.length + 2 * pad}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(garden.name)}">${beds}</svg>`;
  }

  _facts(t, garden) {
    const crops = new Set(garden.beds.flatMap((b) => b.plants.map((p) => p.crop_id))).size;
    return [t.places[garden.place], t.crops(crops), t.sun[garden.sun], t.levels[garden.level]].map((f) => `<span>${esc(f)}</span>`).join("");
  }

  _when(t, plant) {
    const now = plant.start_month === new Date().getMonth() + 1;
    return `${t.actions[plant.start_action]}, ${now ? t.now : t.months[plant.start_month - 1]}`;
  }

  // ---------- rendering ----------

  _render(focus = false) {
    const t = TEXTS[this._context.language];
    const garden = this._garden;
    const body = !this._gardens ? `<p class="busy" role="status">${esc(this._message || t.loading)}</p>`
      : !garden ? this._listHtml(t)
      : ["done", "undoing"].includes(this._step) ? this._doneHtml(t, garden)
      : this._gardenHtml(t, garden);
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="examples">${body}</div>`;
    this._wire();
    if (focus) {
      this.shadowRoot.querySelector("h2")?.focus({ preventScroll: true });
      this.scrollIntoView({ block: "start" });
    }
  }

  _listHtml(t) {
    const shown = this._gardens.filter((g) => this._place === "all" || g.place === this._place);
    return `
      <p class="intro">${esc(t.intro)}</p>
      <div class="filter" role="group" aria-label="${esc(t.filter)}">${["all", ...PLACES].map((p) =>
        `<button class="pill" data-place="${p}" aria-pressed="${p === this._place}">${esc(p === "all" ? t.all : t.places[p])}</button>`).join("")}</div>
      <div class="cards">${shown.map((g) => `
        <button class="card" data-open="${esc(g.id)}">
          <span class="lawn">${this._plan(g, false)}</span>
          <span class="about"><b>${esc(g.name)}</b><span class="facts">${this._facts(t, g)}</span></span>
        </button>`).join("")}</div>`;
  }

  _gardenHtml(t, garden) {
    const saving = this._step === "saving";
    const metres = (cm) => (cm / 100).toLocaleString(localeFor(this._context.language), { maximumFractionDigits: 1 });
    const left = garden.beds.some((b) => b.plants.some((p) => !this._leaveOut.has(p.crop_id)));
    const beds = garden.place === "balcony" ? [{ name: "", plants: garden.beds.flatMap((b) => b.plants) }] : garden.beds;
    const list = beds.map((bed) => `
      <section>${garden.beds.length > 1 && bed.name ? `<h4>${esc(bed.name)}</h4>` : ""}
        ${bed.plants.map((p) => {
          const off = this._leaveOut.has(p.crop_id);
          return `<button class="crop" data-crop="${esc(p.crop_id)}" aria-pressed="${!off}" ${saving ? "disabled" : ""}>
            <img src="${ICONS}/${esc(p.crop_id)}.svg${ICON_VERSION}" alt="">
            <span><b>${esc(p.name)}</b><small>${esc(t.plants(p.columns * p.rows))} · ${esc(this._when(t, p))}</small></span>
            <ha-icon icon="${off ? "mdi:plus" : "mdi:check"}"></ha-icon></button>`;
        }).join("")}
      </section>`).join("");
    return `
      <button class="back" id="back" ${saving ? "disabled" : ""}><ha-icon icon="mdi:arrow-left"></ha-icon>${esc(t.back)}</button>
      <h2 tabindex="-1">${esc(garden.name)}</h2>
      <p class="facts">${this._facts(t, garden)}<span>${esc(t.size(metres(garden.width), metres(garden.length)))}</span></p>
      <p class="text">${esc(garden.text)}</p>
      ${this._message ? `<p class="message" role="status">${esc(this._message)}</p>` : ""}
      <div class="detail">
        <div class="lawn large">${this._plan(garden, true)}</div>
        <div class="side">
          <h3>${esc(t.plants_title)}</h3>
          <p class="muted">${esc(t.hint)}</p>
          ${list}
          <p class="tip"><b>${esc(t.tip)}</b> ${esc(garden.tip)}</p>
          ${this._context.hasBeds ? `<p class="muted">${esc(t.own)}</p>` : ""}
          <button class="primary" id="use" ${saving || !left ? "disabled" : ""}>${esc(saving ? t.saving : t.use)}</button>
        </div>
      </div>`;
  }

  _doneHtml(t, garden) {
    const month = new Date().getMonth() + 1;
    const wait = (p) => (p.start_month - month + 12) % 12;
    const seen = new Set();
    const jobs = garden.beds.flatMap((b) => b.plants)
      .filter((p) => !this._leaveOut.has(p.crop_id) && !seen.has(p.crop_id) && seen.add(p.crop_id))
      .sort((a, b) => wait(a) - wait(b)).slice(0, 4);
    const busy = this._step === "undoing" ? "disabled" : "";
    return `
      <h2 tabindex="-1">${esc(t.done)}</h2>
      <p class="text">${esc(t.done_text(this._added.plants.length, this._added.beds.length))}</p>
      ${this._message ? `<p class="message" role="alert">${esc(this._message)}</p>` : ""}
      <h3>${esc(t.first)}</h3>
      <div class="jobs">${jobs.map((p) => `<div class="crop"><img src="${ICONS}/${esc(p.crop_id)}.svg${ICON_VERSION}" alt=""><span><b>${esc(p.name)}</b><small>${esc(this._when(t, p))}</small></span></div>`).join("")}</div>
      <div class="buttons"><button class="primary" id="finish" ${busy}>${esc(t.open)}</button><button class="ghost" id="undo" ${busy}>${esc(t.undo)}</button></div>`;
  }

  _wire() {
    const root = this.shadowRoot;
    const on = (selector, handler) => root.querySelectorAll(selector).forEach((el) => el.addEventListener("click", () => handler(el)));
    on("[data-place]", (el) => {
      this._place = el.dataset.place;
      this._render();
      root.querySelector(`[data-place="${this._place}"]`).focus({ preventScroll: true });
    });
    on("[data-open]", (el) => {
      this._open = el.dataset.open;
      this._leaveOut = new Set();
      this._message = "";
      this._render(true);
    });
    on("[data-crop]", (el) => {
      const id = el.dataset.crop;
      this._leaveOut.has(id) ? this._leaveOut.delete(id) : this._leaveOut.add(id);
      this._render();
      root.querySelector(`[data-crop="${id}"]`)?.focus({ preventScroll: true });
    });
    on("#back", () => {
      const id = this._open;
      this._open = null;
      this._message = "";
      this._render();
      root.querySelector(`[data-open="${id}"]`)?.focus();
    });
    on("#use", () => this._use());
    on("#undo", () => this._undo());
    on("#finish", () => this._finish());
  }
}

const STYLES = `
  :host { display: block; scroll-margin-top: 70px; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.25); --lawn: #dbe8c6; --soil: #b48a62; --patch: rgba(255,246,230,0.55); --edge: #8a6442; }
  :host([dark]) { --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; --lawn: #2f3b26; --soil: #6b5039; --patch: rgba(255,240,215,0.2); --edge: #92704e; }
  * { box-sizing: border-box; }
  .examples { color: var(--text); container-type: inline-size; }
  button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; padding: 0; text-align: left; }
  button:disabled { cursor: default; opacity: 0.6; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  h2, h3, h4, p { margin: 0; }
  h2 { font-size: 1.45rem; outline: none; }
  h3 { font-size: 1.08rem; }
  h4 { font-size: 0.95rem; margin: 14px 0 2px; }
  p { line-height: 1.45; }
  small { display: block; color: var(--muted); font-size: 0.85rem; }
  .muted { color: var(--muted); font-size: 0.9rem; }
  .busy { padding: 24px; text-align: center; color: var(--muted); }
  .filter { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; }
  .pill { background: var(--surface); border: 1px solid var(--line); border-radius: 999px; padding: 8px 15px; font-weight: 600; font-size: 0.92rem; }
  .pill[aria-pressed="true"] { background: var(--green); border-color: var(--green); color: #fff; }
  :host([dark]) .pill[aria-pressed="true"], :host([dark]) .primary { color: #15200f; }
  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 250px), 1fr)); gap: 16px; }
  .card { display: flex; flex-direction: column; background: var(--surface); border-radius: 18px; overflow: hidden; box-shadow: 0 2px 8px rgba(60,70,40,0.1); }
  .card:hover { box-shadow: 0 4px 16px rgba(60,70,40,0.2); }
  .lawn { display: block; background: var(--lawn); }
  .card .lawn { padding: 10px; }
  .card svg { display: block; width: 100%; height: 190px; }
  .about { padding: 12px 16px 16px; }
  .about b { font-size: 1.05rem; }
  .facts { display: flex; flex-wrap: wrap; color: var(--muted); font-size: 0.86rem; margin-top: 4px; line-height: 1.5; }
  .facts span:not(:last-child)::after { content: "·"; margin: 0 6px; }
  .soil { fill: var(--soil); }
  .soil.raised, .soil.pot { stroke: var(--edge); stroke-width: 6; }
  .soil.greenhouse { stroke: #9cc3d1; stroke-width: 7; }
  .patch { fill: var(--patch); }
  .back { display: inline-flex; align-items: center; gap: 6px; color: var(--green-dark); font-weight: 600; padding: 6px 0; margin-bottom: 8px; --mdc-icon-size: 20px; }
  .text { margin: 10px 0 14px; max-width: 65ch; }
  .message { background: var(--soft); border-radius: 12px; padding: 10px 14px; margin-bottom: 14px; }
  .detail { display: grid; gap: 18px; align-items: start; }
  .lawn.large { border-radius: 18px; padding: 8px; }
  .lawn.large svg { display: block; width: 100%; max-height: 72vh; }
  .crop { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 6px 4px; }
  button.crop { border-bottom: 1px solid var(--line); }
  .crop img { width: 38px; height: 38px; flex: none; }
  .crop > span { flex: 1; min-width: 0; line-height: 1.3; }
  .crop ha-icon { color: var(--green); flex: none; }
  .crop[aria-pressed="false"] img { opacity: 0.3; }
  .crop[aria-pressed="false"] b { text-decoration: line-through; color: var(--muted); }
  .tip { background: #fdf0c8; color: #4a3800; border-radius: 14px; padding: 12px 14px; margin: 16px 0 12px; font-size: 0.94rem; }
  .primary { background: var(--green); color: #fff; border-radius: 14px; padding: 12px 20px; font-weight: 700; text-align: center; }
  .side .primary { width: 100%; margin-top: 12px; }
  .ghost { padding: 12px 16px; font-weight: 600; color: var(--green-dark); }
  .jobs { max-width: 480px; margin: 6px 0 18px; }
  .buttons { display: flex; flex-wrap: wrap; gap: 8px; }
  @container (min-width: 760px) {
    .detail { grid-template-columns: minmax(0, 1.3fr) minmax(300px, 1fr); }
    .lawn.large { position: sticky; top: 70px; }
  }
`;

if (!customElements.get("moestuin-examples")) {
  customElements.define("moestuin-examples", MoestuinExamples);
}
