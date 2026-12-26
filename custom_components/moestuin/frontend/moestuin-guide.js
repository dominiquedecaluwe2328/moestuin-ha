/*
 * Moestuin encyclopedia: look up every plant and variety, and add it to your garden.
 * Used by moestuin-card.js; data comes from the websocket commands in guide.py.
 */

const PAGE = 60;
const ACTIONS = {
  sow_indoors: { color: "#e07a3f", soft: "#fde6d6" },
  sow_outdoors: { color: "#e8a317", soft: "#fdf0c8" },
  plant_out: { color: "#3f9a4a", soft: "#dcf1d6" },
  harvest: { color: "#b8456f", soft: "#f8dde7" },
};
const GROUPS = {
  herb: "oregano", flower: "sunflower", vegetable: "carrot", tomato: "tomato", potato: "potato", fruit: "grape", field: "wheat",
};

const TEXTS = {
  nl: {
    intro: (n) => `Zoek in ${n.toLocaleString("nl")} planten en rassen.`,
    search: "Zoek op naam, bijv. viooltje of Charlotte",
    all: "Alles",
    groups: { herb: "Kruiden", flower: "Eetbare bloemen", vegetable: "Groenten", tomato: "Tomaten", potato: "Aardappelen", fruit: "Fruit en noten", field: "Granen en groenbemesters" },
    when: "Wanneer",
    any: "Hele jaar",
    now: { sow: "Nu zaaien", plant_out: "Nu planten", harvest: "Nu oogsten" },
    sun: "Standplaats",
    any_sun: "Elke plek",
    suns: { full_sun: "Volle zon", partial_shade: "Halfschaduw", shade: "Schaduw" },
    count: (n) => (n === 1 ? "1 plant gevonden" : `${n} planten gevonden`),
    none: "Niets gevonden. Probeer een andere naam of haal een filter weg.",
    more: "Meer tonen",
    back: "Terug naar de lijst",
    add: "Voeg toe aan mijn moestuin",
    adding: "Bezig…",
    added: "Toegevoegd aan je moestuin.",
    add_failed: "Toevoegen is niet gelukt. Probeer het opnieuw.",
    failed: "De encyclopedie kon niet laden.",
    retry: "Opnieuw proberen",
    loading: "Encyclopedie laden…",
    buy: "Zaden kopen",
    actions: { sow_indoors: "Binnen zaaien", sow_outdoors: "Buiten zaaien", plant_out: "Uitplanten of poten", harvest: "Oogsten" },
    calendar: "Kalender",
    needs: "In het kort",
    facts: { sun: "Standplaats", water: "Water", feeding: "Voeding", soil: "Grond", germ: "Kiemt vanaf", soil_temp: "Poten vanaf", min: "Verdraagt tot", row: "In de rij", rows: "Tussen de rijen", days: "Tot de oogst" },
    levels: { low: "weinig", medium: "gemiddeld", high: "veel", light: "weinig", heavy: "veel" },
    soils: { rich: "humusrijk", loose: "los en steenvrij", well_drained: "goed doorlatend", any: "elke tuingrond" },
    days: (n) => `±${n} dagen`,
    week: "l/m² per week",
    grow: "Teeltinfo",
    kitchen: "In de keuken",
    tips: { thinning: "Zaaien en uitdunnen", water: "Water geven", fertilizer: "Bemesten", care: "Extra aandacht", taste: "Smaak", cooking: "Bereiding", dishes: "Gerechten", flower: "Bloemen eten" },
    caution: "Let op",
    about: "Over dit ras",
    varieties: "Rassen",
    all_varieties: (n) => `Bekijk alle ${n} rassen`,
    varieties_of: (name) => `Rassen van ${name}`,
    clear: "Filter weghalen",
    variety_of: (name) => `Ras van ${name}`,
    flower_note: "Eet alleen bloemen die je zeker herkent en die niet bespoten zijn, dus niet uit de bloemist of het tuincentrum. Begin met een klein beetje, zeker bij een pollenallergie.",
    regions_title: "Kalender in andere streken",
    regions_hint: "Je eigen streek is vetgedrukt.",
    // The climate zones of climate.py: name, and where that is.
    regions: {
      temperate: ["West-Europa", "Nederland, België, Engeland, Ierland, grootste deel van Frankrijk; noordwestkust van de VS"],
      continental: ["Midden-Europa", "Oost- en Zuid-Duitsland, Polen, Oostenrijk; noordoosten en midwesten van de VS, zuiden van Ontario en Quebec"],
      cool: ["Noord-Europa", "Schotland, Denemarken, zuiden van Noorwegen en Zweden, hooggelegen gebieden; oostkust van Canada"],
      nordic: ["Hoge noorden", "noorden van Scandinavië, Finland, IJsland; prairies van Canada, Alaska"],
      mild: ["Zuid-Europa", "Zuid-Frankrijk, Italië, kust van Spanje; binnenland van het zuidoosten van de VS, midden van Californië"],
      warm: ["Uiterste zuiden", "Andalusië, Algarve, Sicilië, Kreta; Golfkust, grootste deel van Florida, zuiden van Californië"],
      tropical: ["Zonder vorst", "Zuid-Florida, Hawaï"],
    },
    friends: "Goede buren",
    enemies: "Liever niet naast",
    months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
    months_long: ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"],
  },
  en: {
    intro: (n) => `Search ${n.toLocaleString("en")} plants and varieties.`,
    search: "Search by name, e.g. pansy or Charlotte",
    all: "All",
    groups: { herb: "Herbs", flower: "Edible flowers", vegetable: "Vegetables", tomato: "Tomatoes", potato: "Potatoes", fruit: "Fruit and nuts", field: "Grains and green manure" },
    when: "When",
    any: "All year",
    now: { sow: "Sow now", plant_out: "Plant now", harvest: "Harvest now" },
    sun: "Position",
    any_sun: "Any position",
    suns: { full_sun: "Full sun", partial_shade: "Partial shade", shade: "Shade" },
    count: (n) => (n === 1 ? "1 plant found" : `${n} plants found`),
    none: "Nothing found. Try another name or remove a filter.",
    more: "Show more",
    back: "Back to the list",
    add: "Add to my garden",
    adding: "Adding…",
    added: "Added to your garden.",
    add_failed: "Could not add the plant. Please try again.",
    failed: "The plant guide could not load.",
    retry: "Try again",
    loading: "Loading the plant guide…",
    buy: "Buy seeds",
    actions: { sow_indoors: "Sow indoors", sow_outdoors: "Sow outdoors", plant_out: "Plant out", harvest: "Harvest" },
    calendar: "Calendar",
    needs: "At a glance",
    facts: { sun: "Position", water: "Water", feeding: "Feeding", soil: "Soil", germ: "Germinates from", soil_temp: "Plant from", min: "Hardy to", row: "In the row", rows: "Between rows", days: "To harvest" },
    levels: { low: "low", medium: "medium", high: "high", light: "light", heavy: "heavy" },
    soils: { rich: "rich in humus", loose: "loose and stone-free", well_drained: "well drained", any: "any garden soil" },
    days: (n) => `about ${n} days`,
    week: "l/m² per week",
    grow: "Growing info",
    kitchen: "In the kitchen",
    tips: { thinning: "Sowing and thinning", water: "Watering", fertilizer: "Feeding", care: "Extra attention", taste: "Taste", cooking: "Cooking", dishes: "Dishes", flower: "Eating the flowers" },
    caution: "Caution",
    about: "About this variety",
    varieties: "Varieties",
    all_varieties: (n) => `See all ${n} varieties`,
    varieties_of: (name) => `Varieties of ${name}`,
    clear: "Remove filter",
    variety_of: (name) => `Variety of ${name}`,
    flower_note: "Only eat flowers you can identify with certainty and that have not been sprayed, so none from a florist or garden centre. Start with a little, especially with a pollen allergy.",
    regions_title: "Calendar in other regions",
    regions_hint: "Your own region is in bold.",
    // The climate zones of climate.py: name, and where that is.
    regions: {
      temperate: ["West Europe", "Netherlands, Belgium, England, Ireland, most of France; Pacific Northwest"],
      continental: ["Central Europe", "east and south Germany, Poland, Austria; Northeast and Midwest USA, southern Ontario and Quebec"],
      cool: ["North Europe", "Scotland, Denmark, south of Norway and Sweden, high ground; Atlantic Canada"],
      nordic: ["Far north", "north of Scandinavia, Finland, Iceland; Canadian prairies, Alaska"],
      mild: ["South Europe", "south of France, Italy, coast of Spain; inland south-east of the USA, central California"],
      warm: ["Far south", "Andalusia, Algarve, Sicily, Crete; Gulf coast, most of Florida, southern California"],
      tropical: ["No frost", "south Florida, Hawaii"],
    },
    friends: "Good neighbours",
    enemies: "Better not next to",
    months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
    months_long: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  },
  fr: {
    intro: (n) => `Cherchez parmi ${n.toLocaleString("fr")} plantes et variétés.`,
    search: "Chercher un nom, par ex. pensée ou Charlotte",
    all: "Tout",
    groups: { herb: "Aromatiques", flower: "Fleurs comestibles", vegetable: "Légumes", tomato: "Tomates", potato: "Pommes de terre", fruit: "Fruits et noix", field: "Céréales et engrais verts" },
    when: "Quand",
    any: "Toute l'année",
    now: { sow: "À semer maintenant", plant_out: "À planter maintenant", harvest: "À récolter maintenant" },
    sun: "Exposition",
    any_sun: "Toute exposition",
    suns: { full_sun: "Plein soleil", partial_shade: "Mi-ombre", shade: "Ombre" },
    count: (n) => (n === 1 ? "1 plante trouvée" : `${n} plantes trouvées`),
    none: "Rien trouvé. Essayez un autre nom ou retirez un filtre.",
    more: "Afficher plus",
    back: "Retour à la liste",
    add: "Ajouter à mon potager",
    adding: "Ajout…",
    added: "Ajouté à votre potager.",
    add_failed: "Impossible d'ajouter la plante. Réessayez.",
    failed: "Impossible de charger l'encyclopédie.",
    retry: "Réessayer",
    loading: "Chargement de l'encyclopédie…",
    buy: "Acheter des graines",
    actions: { sow_indoors: "Semer à l'intérieur", sow_outdoors: "Semer dehors", plant_out: "Planter dehors", harvest: "Récolter" },
    calendar: "Calendrier",
    needs: "En un coup d'œil",
    facts: { sun: "Exposition", water: "Eau", feeding: "Engrais", soil: "Sol", germ: "Germe à partir de", soil_temp: "Planter à partir de", min: "Résiste jusqu'à", row: "Sur la ligne", rows: "Entre les lignes", days: "Avant récolte" },
    levels: { low: "peu", medium: "moyen", high: "beaucoup", light: "peu", heavy: "beaucoup" },
    soils: { rich: "riche en humus", loose: "meuble et sans cailloux", well_drained: "bien drainé", any: "toute terre de jardin" },
    days: (n) => `environ ${n} jours`,
    week: "l/m² par semaine",
    grow: "Conseils de culture",
    kitchen: "En cuisine",
    tips: { thinning: "Semis et éclaircissage", water: "Arrosage", fertilizer: "Fertilisation", care: "À surveiller", taste: "Goût", cooking: "Préparation", dishes: "Plats", flower: "Manger les fleurs" },
    caution: "Attention",
    about: "À propos de cette variété",
    varieties: "Variétés",
    all_varieties: (n) => `Voir les ${n} variétés`,
    varieties_of: (name) => `Variétés de : ${name}`,
    clear: "Retirer le filtre",
    variety_of: (name) => `Variété de : ${name}`,
    flower_note: "Ne mangez que des fleurs que vous reconnaissez avec certitude et qui n'ont pas été traitées, donc pas celles d'un fleuriste ou d'une jardinerie. Commencez par une petite quantité, surtout en cas d'allergie au pollen.",
    regions_title: "Calendrier dans d'autres régions",
    regions_hint: "Votre région est en gras.",
    // The climate zones of climate.py: name, and where that is.
    regions: {
      temperate: ["Europe de l'Ouest", "plus grande partie de la France, Belgique, Pays-Bas, Angleterre, Irlande ; côte nord-ouest des États-Unis"],
      continental: ["Europe centrale", "est et sud de l'Allemagne, Pologne, Autriche ; nord-est et Midwest des États-Unis, sud de l'Ontario et du Québec"],
      cool: ["Europe du Nord", "Écosse, Danemark, sud de la Norvège et de la Suède, zones d'altitude ; côte est du Canada"],
      nordic: ["Grand Nord", "nord de la Scandinavie, Finlande, Islande ; Prairies canadiennes, Alaska"],
      mild: ["Europe du Sud", "sud de la France, Italie, côte espagnole ; intérieur du sud-est des États-Unis, centre de la Californie"],
      warm: ["Extrême Sud", "Andalousie, Algarve, Sicile, Crète ; côte du Golfe, majeure partie de la Floride, sud de la Californie"],
      tropical: ["Sans gel", "sud de la Floride, Hawaï"],
    },
    friends: "Bons voisins",
    enemies: "Plutôt pas à côté de",
    months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
    months_long: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  },
  de: {
    intro: (n) => `Suche in ${n.toLocaleString("de")} Pflanzen und Sorten.`,
    search: "Name suchen, z. B. Stiefmütterchen oder Charlotte",
    all: "Alle",
    groups: { herb: "Kräuter", flower: "Essbare Blüten", vegetable: "Gemüse", tomato: "Tomaten", potato: "Kartoffeln", fruit: "Obst und Nüsse", field: "Getreide und Gründüngung" },
    when: "Wann",
    any: "Ganzes Jahr",
    now: { sow: "Jetzt säen", plant_out: "Jetzt pflanzen", harvest: "Jetzt ernten" },
    sun: "Standort",
    any_sun: "Jeder Standort",
    suns: { full_sun: "Volle Sonne", partial_shade: "Halbschatten", shade: "Schatten" },
    count: (n) => (n === 1 ? "1 Pflanze gefunden" : `${n} Pflanzen gefunden`),
    none: "Nichts gefunden. Versuche einen anderen Namen oder entferne einen Filter.",
    more: "Mehr anzeigen",
    back: "Zurück zur Liste",
    add: "In meinen Garten",
    adding: "Wird hinzugefügt…",
    added: "Zu deinem Garten hinzugefügt.",
    add_failed: "Die Pflanze konnte nicht hinzugefügt werden. Versuche es noch einmal.",
    failed: "Das Pflanzenlexikon konnte nicht geladen werden.",
    retry: "Noch einmal versuchen",
    loading: "Pflanzenlexikon wird geladen…",
    buy: "Saatgut kaufen",
    actions: { sow_indoors: "Drinnen säen", sow_outdoors: "Draußen säen", plant_out: "Auspflanzen", harvest: "Ernten" },
    calendar: "Kalender",
    needs: "Auf einen Blick",
    facts: { sun: "Standort", water: "Wasser", feeding: "Dünger", soil: "Boden", germ: "Keimt ab", soil_temp: "Pflanzen ab", min: "Verträgt bis", row: "In der Reihe", rows: "Zwischen den Reihen", days: "Bis zur Ernte" },
    levels: { low: "wenig", medium: "mittel", high: "viel", light: "wenig", heavy: "viel" },
    soils: { rich: "humusreich", loose: "locker und steinfrei", well_drained: "durchlässig", any: "jeder Gartenboden" },
    days: (n) => `etwa ${n} Tage`,
    week: "l/m² pro Woche",
    grow: "Anbautipps",
    kitchen: "In der Küche",
    tips: { thinning: "Säen und ausdünnen", water: "Gießen", fertilizer: "Düngen", care: "Besonders beachten", taste: "Geschmack", cooking: "Zubereitung", dishes: "Gerichte", flower: "Blüten essen" },
    caution: "Vorsicht",
    about: "Über diese Sorte",
    varieties: "Sorten",
    all_varieties: (n) => `Alle ${n} Sorten ansehen`,
    varieties_of: (name) => `Sorten von: ${name}`,
    clear: "Filter entfernen",
    variety_of: (name) => `Sorte von: ${name}`,
    flower_note: "Iss nur Blüten, die du sicher erkennst und die nicht gespritzt sind, also keine vom Floristen oder aus dem Gartencenter. Fang mit wenig an, besonders bei einer Pollenallergie.",
    regions_title: "Kalender in anderen Regionen",
    regions_hint: "Deine Region ist fett gedruckt.",
    // The climate zones of climate.py: name, and where that is.
    regions: {
      temperate: ["Westeuropa", "Westdeutschland, Niederlande, Belgien, England, Irland, größter Teil Frankreichs; Nordwestküste der USA"],
      continental: ["Mitteleuropa", "Ost- und Süddeutschland, Polen, Österreich; Nordosten und Mittlerer Westen der USA, Süden von Ontario und Quebec"],
      cool: ["Nordeuropa", "Schottland, Dänemark, Süden von Norwegen und Schweden, Höhenlagen; Ostküste Kanadas"],
      nordic: ["Hoher Norden", "Norden Skandinaviens, Finnland, Island; kanadische Prärie, Alaska"],
      mild: ["Südeuropa", "Südfrankreich, Italien, spanische Küste; Binnenland im Südosten der USA, Mitte Kaliforniens"],
      warm: ["Tiefer Süden", "Andalusien, Algarve, Sizilien, Kreta; Golfküste, größter Teil Floridas, Süden Kaliforniens"],
      tropical: ["Ohne Frost", "Südflorida, Hawaii"],
    },
    friends: "Gute Nachbarn",
    enemies: "Lieber nicht neben",
    months: ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"],
    months_long: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
  },
};

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Ignore case and accents, so "frisee" finds "Frisée".
const plain = (value) => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

class MoestuinGuide extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._filter = { query: "", group: "", when: "", sun: "", crop: "" };
    this._shown = PAGE;
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  set context(context) {
    const first = !this._context;
    const changed = !first && context.language !== this._context.language;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (first || changed) this._load();
  }

  get context() {
    return this._context;
  }

  get _t() {
    return TEXTS[this._context.language] || TEXTS.en;
  }

  _call(message) {
    return this._context.hass.connection.sendMessagePromise({ ...message, language: TEXTS[this._context.language] ? this._context.language : "en" });
  }

  async _load() {
    this._plant = null;
    this._frame(`<p class="muted">${esc(this._t.loading)}</p>`);
    try {
      const { plants } = await this._call({ type: "moestuin/guide/list" });
      // Plants first, then their varieties.
      this._plants = plants
        .map((p) => ({ ...p, find: plain(`${p.name} ${p.search} ${p.type || ""}`) }))
        .sort((a, b) => (a.id !== a.crop_id) - (b.id !== b.crop_id));
      this._renderList();
    } catch (err) {
      console.error("Moestuin: could not load the encyclopedia", err);
      this._frame(`<p>${esc(this._t.failed)}</p><button class="primary" id="retry">${esc(this._t.retry)}</button>`);
      this.shadowRoot.querySelector("#retry").addEventListener("click", () => this._load());
    }
  }

  _frame(html) {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="guide">${html}</div>`;
  }

  _icon(id, cls) {
    return `<img class="${cls}" src="/moestuin_static/icons/${esc(id)}.svg?v=${esc(this._context.version)}" alt="" loading="lazy">`;
  }

  // ---------- list ----------

  _matches() {
    const { query, group, when, sun, crop } = this._filter;
    const month = new Date().getMonth() + 1;
    const words = plain(query).split(/\s+/).filter(Boolean);
    const found = this._plants.filter((p) => {
      if (crop && (p.crop_id !== crop || p.id === crop)) return false;
      if (group && !p.groups.includes(group)) return false;
      if (sun && p.sun !== sun) return false;
      if (when === "sow" && ![...p.months.sow_indoors, ...p.months.sow_outdoors].includes(month)) return false;
      if ((when === "plant_out" || when === "harvest") && !p.months[when].includes(month)) return false;
      return words.every((word) => p.find.includes(word));
    });
    // Plants whose own name starts with the search come first.
    const start = words.join(" ");
    return start ? found.sort((a, b) => plain(b.name).startsWith(start) - plain(a.name).startsWith(start)) : found;
  }

  _strip(months) {
    const now = new Date().getMonth() + 1;
    return `<div class="strip" aria-hidden="true">${this._t.months
      .map((_, i) => {
        const active = Object.keys(ACTIONS).filter((a) => months[a].includes(i + 1));
        return `<span class="${i + 1 === now ? "now" : ""}">${active.map((a) => `<i style="background:${ACTIONS[a].color}"></i>`).join("")}</span>`;
      })
      .join("")}</div>`;
  }

  _renderList() {
    const t = this._t;
    const f = this._filter;
    const option = (value, label, current) => `<option value="${value}" ${value === current ? "selected" : ""}>${esc(label)}</option>`;
    const size = (group) => this._plants.filter((p) => !group || p.groups.includes(group)).length;
    this._frame(`
      <p class="muted intro">${esc(t.intro(this._plants.length))}</p>
      <input id="query" type="search" placeholder="${esc(t.search)}" aria-label="${esc(t.search)}" value="${esc(f.query)}">
      <div class="groups">${["", ...Object.keys(GROUPS)]
        .map((g) => `<button class="group" data-group="${g}" aria-pressed="${g === f.group}">${g ? this._icon(GROUPS[g], "gi") : ""}${esc(g ? t.groups[g] : t.all)} <small>${size(g)}</small></button>`)
        .join("")}</div>
      <div class="selects">
        <label>${esc(t.when)}<select id="when">${option("", t.any, f.when)}${Object.entries(t.now).map(([k, v]) => option(k, v, f.when)).join("")}</select></label>
        <label>${esc(t.sun)}<select id="sun">${option("", t.any_sun, f.sun)}${Object.entries(t.suns).map(([k, v]) => option(k, v, f.sun)).join("")}</select></label>
      </div>
      ${f.crop ? `<p class="only"><b>${esc(t.varieties_of(this._cropName(f.crop)))}</b> <button class="chip" id="clear">${esc(t.clear)} ✕</button></p>` : ""}
      <div class="legend">${Object.keys(ACTIONS).map((a) => `<span><i style="background:${ACTIONS[a].color}"></i>${esc(t.actions[a])}</span>`).join("")}</div>
      <div id="results"></div>`);
    const root = this.shadowRoot;
    const change = (key, value) => {
      this._filter[key] = value;
      this._shown = PAGE;
      this._renderResults();
    };
    root.querySelector("#query").addEventListener("input", (ev) => change("query", ev.target.value));
    root.querySelector("#when").addEventListener("change", (ev) => change("when", ev.target.value));
    root.querySelector("#sun").addEventListener("change", (ev) => change("sun", ev.target.value));
    root.querySelector("#clear")?.addEventListener("click", () => {
      this._filter.crop = "";
      this._shown = PAGE;
      this._renderList();
    });
    root.querySelectorAll("[data-group]").forEach((btn) =>
      btn.addEventListener("click", () => {
        root.querySelectorAll("[data-group]").forEach((other) => other.setAttribute("aria-pressed", String(other === btn)));
        change("group", btn.dataset.group);
      })
    );
    this._renderResults();
  }

  _cropName(id) {
    return this._plants.find((p) => p.id === id)?.name || id;
  }

  _showVarieties(crop) {
    this._plant = null;
    this._filter = { query: "", group: "", when: "", sun: "", crop };
    this._shown = PAGE;
    this._renderList();
    this.scrollIntoView({ block: "start" });
  }

  _renderResults() {
    const t = this._t;
    const found = this._matches();
    const results = this.shadowRoot.querySelector("#results");
    results.innerHTML = found.length
      ? `<p class="muted count" role="status">${esc(t.count(found.length))}</p>
        <div class="grid">${found
          .slice(0, this._shown)
          .map((p) => `<button class="item" data-plant="${esc(p.id)}">
            ${this._icon(p.icon, "ii")}
            <span class="text"><b>${esc(p.name)}</b><span class="sub ${p.type ? "" : "latin"}">${esc(p.type || p.latin)}</span>${this._strip(p.months)}</span>
          </button>`)
          .join("")}</div>
        ${found.length > this._shown ? `<button class="primary more" id="more">${esc(t.more)}</button>` : ""}`
      : `<p class="none" role="status">${esc(t.none)}</p>`;
    results.querySelectorAll("[data-plant]").forEach((btn) => btn.addEventListener("click", () => this._open(btn.dataset.plant)));
    results.querySelector("#more")?.addEventListener("click", () => {
      this._shown += PAGE;
      this._renderResults();
    });
  }

  // ---------- one plant ----------

  async _open(id) {
    this._from = this._plant ? this._from : id;
    try {
      this._plant = await this._call({ type: "moestuin/guide/plant", plant_id: id });
      this._renderPlant();
    } catch (err) {
      console.error("Moestuin: could not open plant", err);
      this._frame(`<button class="link" id="back">‹ ${esc(this._t.back)}</button><p>${esc(this._t.failed)}</p>`);
      this.shadowRoot.querySelector("#back").addEventListener("click", () => this._close());
    }
  }

  _close() {
    this._plant = null;
    this._renderList();
    const button = [...this.shadowRoot.querySelectorAll("[data-plant]")].find((b) => b.dataset.plant === this._from);
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "center" });
  }

  _renderPlant() {
    const t = this._t;
    const p = this._plant;
    const now = new Date().getMonth() + 1;
    const tuber = p.plant_out.length && !p.sow_indoors.length && !p.sow_outdoors.length;
    const facts = [
      [t.facts.sun, t.suns[p.sun]],
      [t.facts.water, `${t.levels[p.water]}, ±${p.water_l_m2_week} ${t.week}`],
      [t.facts.feeding, t.levels[p.feeding]],
      [t.facts.soil, t.soils[p.soil]],
      [tuber ? t.facts.soil_temp : t.facts.germ, p.germination_min_c === null || p.germination_min_c === undefined ? null : `${p.germination_min_c} °C`],
      [t.facts.min, `${p.min_temp_c} °C`],
      [t.facts.row, `${p.spacing_cm} cm`],
      [t.facts.rows, p.row_spacing_cm ? `${p.row_spacing_cm} cm` : null],
      [t.facts.days, p.days_to_harvest ? t.days(p.days_to_harvest) : null],
    ].filter(([, value]) => value);
    const tips = (keys) => keys.filter((k) => p.tips[k]).map((k) => `<h4>${esc(t.tips[k])}</h4><p>${esc(p.tips[k])}</p>`).join("");
    const rows = Object.keys(ACTIONS).filter((a) => p[a]?.length);
    const neighbours = (list, label, cls) =>
      list.length ? `<div class="nb"><h4>${esc(label)}</h4>${list.map((o) => `<button class="chip ${cls}" data-plant="${esc(o.id)}">${esc(o.name)}</button>`).join("")}</div>` : "";
    const variety = p.id !== p.crop_id;
    const kinds = variety ? [] : this._plants.filter((o) => o.crop_id === p.id && o.id !== p.id);
    const short = (o) => o.name.match(/'(.+)'/)?.[1] || o.name;
    this._frame(`
      <button class="link" id="back">‹ ${esc(t.back)}</button>
      <div class="head">
        ${this._icon(p.icon, "hero")}
        <div>
          <h2 tabindex="-1">${esc(p.name)}</h2>
          ${p.type ? `<div>${esc(p.type)}</div>` : ""}
          <div class="latin muted">${esc(p.latin)}</div>
          ${variety ? `<button class="link" data-plant="${esc(p.crop_id)}">${esc(t.variety_of(this._cropName(p.crop_id)))}</button>` : ""}
          <div class="tags">${p.groups.map((g) => `<span>${esc(t.groups[g])}</span>`).join("")}</div>
          <div class="act">
            <button class="primary" id="add">${esc(t.add)}</button>
            ${p.shop_url ? `<a class="link" href="${esc(p.shop_url)}" target="_blank" rel="noopener sponsored">${esc(t.buy)}</a>` : ""}
          </div>
          <div id="message" role="status"></div>
        </div>
      </div>
      ${p.tips.caution ? `<div class="caution"><b>${esc(t.caution)}</b> ${esc(p.tips.caution)}</div>` : ""}
      ${p.groups.includes("flower") ? `<div class="caution soft">${esc(t.flower_note)}</div>` : ""}
      ${p.tips.about ? `<section><h3>${esc(t.about)}</h3><p>${esc(p.tips.about)}</p></section>` : ""}
      <section><h3>${esc(t.calendar)}</h3>
        <table><thead><tr><th></th>${t.months.map((m, i) => `<th class="${i + 1 === now ? "now" : ""}" title="${esc(t.months_long[i])}">${m}</th>`).join("")}</tr></thead>
        <tbody>${rows
          .map((a) => `<tr><th>${esc(t.actions[a])}</th>${t.months
            .map((_, i) => `<td class="${i + 1 === now ? "now" : ""}">${p[a].includes(i + 1) ? `<i style="background:${ACTIONS[a].color}" title="${esc(t.actions[a])}: ${esc(t.months_long[i])}"></i>` : ""}</td>`)
            .join("")}</tr>`)
          .join("")}</tbody></table>
      </section>
      ${this._regions(p)}
      <section><h3>${esc(t.needs)}</h3><dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></section>
      <div class="two">
        <section><h3>${esc(t.grow)}</h3>${tips(["thinning", "water", "fertilizer", "care"])}</section>
        <section><h3>${esc(t.kitchen)}</h3>${tips(["taste", "cooking", "dishes", "flower"])}</section>
      </div>
      ${kinds.length ? `<section class="nb"><h3>${esc(t.varieties)}</h3>${kinds.slice(0, 12).map((o) => `<button class="chip" data-plant="${esc(o.id)}">${esc(short(o))}</button>`).join("")}
        ${kinds.length > 12 ? `<div><button class="link" id="kinds">${esc(t.all_varieties(kinds.length))}</button></div>` : ""}</section>` : ""}
      ${p.friends.length || p.enemies.length ? `<section>${neighbours(p.friends, t.friends, "friend")}${neighbours(p.enemies, t.enemies, "enemy")}</section>` : ""}`);
    const root = this.shadowRoot;
    root.querySelector("#back").addEventListener("click", () => this._close());
    root.querySelector("#kinds")?.addEventListener("click", () => this._showVarieties(p.id));
    root.querySelector("#add").addEventListener("click", (ev) => this._add(ev.currentTarget));
    root.querySelectorAll("[data-plant]").forEach((btn) => btn.addEventListener("click", () => this._open(btn.dataset.plant)));
    root.querySelector("h2").focus({ preventScroll: true });
    this.scrollIntoView({ block: "start" });
  }

  // The months of this plant in every climate zone, closed until someone wants to compare.
  _regions(p) {
    const t = this._t;
    const zones = Object.keys(t.regions).filter((zone) => p.regions?.[zone]);
    const actions = Object.keys(ACTIONS).filter((a) => p[a]?.length);
    if (!zones.length || (!p.sow_outdoors.length && !p.plant_out.length)) return "";
    const cell = (months, i) => {
      const active = actions.filter((a) => months[a]?.includes(i + 1));
      const label = active.map((a) => t.actions[a]).join(", ");
      return `<td${label ? ` title="${esc(`${t.months_long[i]}: ${label}`)}"` : ""}>${active.map((a) => `<i style="background:${ACTIONS[a].color}"></i>`).join("")}</td>`;
    };
    return `<section class="regions"><details><summary>${esc(t.regions_title)}</summary>
      <div class="legend">${actions.map((a) => `<span><i style="background:${ACTIONS[a].color}"></i>${esc(t.actions[a])}</span>`).join("")}</div>
      <div class="muted small">${esc(t.regions_hint)}</div>
      ${zones.map((zone) => `<div class="region ${zone === p.region ? "own" : ""}"><div><span class="name">${esc(t.regions[zone][0])}</span><span class="muted small"> · ${esc(t.regions[zone][1])}</span></div>
        <table><thead><tr>${t.months.map((m, i) => `<th title="${esc(t.months_long[i])}">${m}</th>`).join("")}</tr></thead>
        <tbody><tr>${t.months.map((_, i) => cell(p.regions[zone], i)).join("")}</tr></tbody></table></div>`).join("")}
    </details></section>`;
  }

  async _add(button) {
    const t = this._t;
    const message = this.shadowRoot.querySelector("#message");
    button.disabled = true;
    button.textContent = t.adding;
    try {
      await this._context.hass.callService("moestuin", "add_plant", { crop: this._plant.id });
      message.textContent = t.added;
    } catch (err) {
      console.error("Moestuin: could not add plant", err);
      message.textContent = t.add_failed;
    }
    button.disabled = false;
    button.textContent = t.add;
  }
}

const STYLES = `
  :host { display: block; scroll-margin-top: 64px; --bg: #fbf7ec; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.3); }
  :host([dark]) { --bg: #1f2219; --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; }
  * { box-sizing: border-box; }
  .guide { color: var(--text); }
  button, input, select { font: inherit; color: inherit; }
  button { cursor: pointer; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  h2:focus { outline: none; }
  .muted { color: var(--muted); }
  .intro { margin: 0 0 8px; }
  #query { width: 100%; padding: 12px 14px; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); }
  .groups { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0; }
  .group { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 6px 12px; font-weight: 700; }
  .group small { font-weight: 400; color: var(--muted); }
  .group[aria-pressed="true"] { background: var(--soft); border-color: var(--green); color: var(--green-dark); }
  .gi { width: 22px; height: 22px; }
  .selects { display: flex; flex-wrap: wrap; gap: 12px; }
  .selects label { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; color: var(--muted); }
  select { padding: 7px 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--text); }
  .regions summary { cursor: pointer; font-weight: 700; padding: 6px 0; }
  .regions thead th:first-child { width: auto; text-align: center; font-weight: 700; }
  .regions td { height: 24px; vertical-align: top; }
  .regions td i { height: 7px; border-radius: 3px; margin: 1px 0 0; }
  .region { margin-top: 12px; }
  .region .small, .regions .small { font-size: 0.85rem; }
  .region.own .name { font-weight: 700; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 12px 0 0; font-size: 0.82rem; color: var(--muted); }
  .legend span { display: inline-flex; align-items: center; gap: 5px; }
  .legend i { width: 11px; height: 11px; border-radius: 3px; }
  .count { margin: 10px 0 8px; font-size: 0.9rem; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr)); gap: 10px; }
  .item { display: flex; gap: 12px; align-items: center; text-align: left; border: 1px solid transparent; background: var(--surface); border-radius: 16px; padding: 10px 12px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  .item:hover { border-color: var(--green); }
  .ii { width: 52px; height: 52px; flex: none; }
  .text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
  .sub { font-size: 0.82rem; color: var(--muted); }
  .latin { font-style: italic; }
  .strip { display: grid; grid-template-columns: repeat(12, 1fr); gap: 2px; margin-top: 4px; }
  .strip span { height: 9px; border-radius: 3px; background: rgba(120,130,100,0.15); display: flex; overflow: hidden; }
  .strip span.now { box-shadow: 0 0 0 1.5px var(--green); }
  .strip i { flex: 1; }
  .primary { background: var(--green); color: #fff; font-weight: 700; border: none; border-radius: 12px; padding: 10px 18px; }
  :host([dark]) .primary { color: #15200f; }
  .primary:disabled { opacity: 0.6; }
  .more { display: block; margin: 16px auto 0; }
  .none { padding: 24px 0; text-align: center; color: var(--muted); }
  .link { background: none; border: none; color: var(--green-dark); font-weight: 700; padding: 6px 0; text-decoration: none; }
  .link:hover { text-decoration: underline; }
  .head { display: flex; gap: 20px; align-items: center; margin: 8px 0 14px; flex-wrap: wrap; }
  .head > div { flex: 1; min-width: 220px; }
  .hero { width: 128px; height: 128px; background: radial-gradient(closest-side, rgba(214, 226, 188, 0.9), rgba(214, 226, 188, 0)), #fbf6e9; border-radius: 24px; padding: 14px; }
  h2 { margin: 0 0 2px; font-size: 1.5rem; line-height: 1.2; }
  h3 { margin: 0 0 8px; font-size: 1.05rem; }
  h4 { margin: 10px 0 2px; font-size: 0.9rem; }
  p { line-height: 1.45; }
  section p { margin: 0; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
  .tags span { background: var(--soft); color: var(--green-dark); border-radius: 999px; padding: 2px 10px; font-size: 0.82rem; font-weight: 700; }
  .act { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
  #message { font-weight: 700; color: var(--green-dark); margin-top: 6px; }
  #message:empty { display: none; }
  .caution { background: #fdf0c8; color: #5c4400; border-radius: 14px; padding: 10px 14px; margin-bottom: 10px; line-height: 1.4; }
  .caution.soft { background: var(--soft); color: var(--text); font-size: 0.9rem; }
  section { background: var(--surface); border-radius: 18px; padding: 14px 16px; margin-bottom: 12px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 0 12px; align-items: start; }
  table { width: 100%; color: inherit; border-collapse: separate; border-spacing: 2px; table-layout: fixed; font-size: 0.85rem; }
  th:first-child { width: 30%; text-align: left; font-weight: 400; overflow-wrap: anywhere; }
  thead th { font-weight: 700; color: var(--muted); }
  thead th.now { color: var(--green-dark); text-decoration: underline; }
  td { height: 20px; padding: 0; border-radius: 5px; background: rgba(120,130,100,0.13); }
  td i { display: block; height: 20px; border-radius: 5px; }
  dl { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px 14px; margin: 0; }
  dt { font-size: 0.8rem; color: var(--muted); }
  dd { margin: 0; font-weight: 700; }
  .only { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; margin: 12px 0 0; }
  .nb h4 { margin-top: 4px; }
  .chip { border: none; border-radius: 999px; padding: 5px 12px; margin: 4px 6px 4px 0; font-size: 0.85rem; background: #dcf1d6; color: #2f6f38; }
  .chip.enemy { background: #f9d9d2; color: #94301a; }
`;

if (!customElements.get("moestuin-guide")) customElements.define("moestuin-guide", MoestuinGuide);
