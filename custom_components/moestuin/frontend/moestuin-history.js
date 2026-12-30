/*
 * Harvestino weather history: temperature and rain of the past years at the garden.
 * Four views: the last 30 days, one month per day, one year per month and all years.
 * Used by moestuin-card.js, which keeps one element alive so the chosen period survives a redraw.
 * The figures are worked out in history.py.
 */

import { inWords, localeFor } from "./moestuin-garden-words.js";

const TEXTS = {
  nl: {
    intro: "Hoe warm en hoe nat het was op de plek van je moestuin.",
    loading: "Weer van de afgelopen jaren ophalen. De eerste keer duurt dat even…",
    failed: "De weerhistorie kon niet opgehaald worden. Controleer de internetverbinding.", retry: "Opnieuw proberen",
    stale: "De laatste dagen konden niet opgehaald worden. Je ziet wat er eerder is opgehaald.",
    recent: "30 dagen", month: "Per maand", year: "Per jaar", years: "Alle jaren",
    previous: "Vorige", next: "Volgende", whole_year: (y) => `Heel ${y}`,
    temperature: "Temperatuur", temperature_help: "van gemiddelde nacht tot gemiddelde dag", temperature_day: "van laagste tot hoogste", rain: "Neerslag",
    average: (n) => `gemiddelde van ${n} jaar`, usually_number: (n) => `gemiddeld ${n}`, day: "overdag", night: "'s nachts",
    high: "Gemiddeld overdag", low: "Gemiddeld 's nachts", dry: "Droge dagen",
    more: (v) => `${v} meer dan gemiddeld`, less: (v) => `${v} minder dan gemiddeld`, same: "zoals gemiddeld",
    warmer: (v) => `${v} warmer dan gemiddeld`, colder: (v) => `${v} kouder dan gemiddeld`,
    warmest: "Warmste dag", coldest: "Koudste nacht", wettest: "Natste dag", frost: "Nachten met vorst",
    last_frost: "Laatste nachtvorst in het voorjaar", first_frost: "Eerste nachtvorst in het najaar", usual: (d) => `meestal rond ${d}`,
    tap_day: "Tik op een dag voor de cijfers.", tap_month: "Tik op een maand om de dagen te zien.", tap_year: "Tik op een jaar om de maanden te zien.",
    so_far: "tot nu toe", table: "Bekijk als tabel", period: "Periode", unknown: "Van deze periode zijn geen gegevens.",
    by_day: "Dag voor dag", day_name: "Dag", year_name: "Jaar", freezing: "vorst", choose_month: "Maand kiezen", choose_year: "Jaar kiezen",
    all_years: (m) => `${m} in alle jaren`, rain_short: "Regen",
    place: "Locatie", change: "Locatie wijzigen",
    source: "Berekend voor jouw omgeving uit metingen en weermodellen. Een regenmeter in je tuin kan iets anders aangeven.", credit: "Weergegevens van",
  },
  en: {
    intro: "How warm and how wet it was where your garden is.",
    loading: "Fetching the weather of the past years. The first time takes a moment…",
    failed: "The weather history could not be fetched. Check the internet connection.", retry: "Try again",
    stale: "The last few days could not be fetched. You are looking at what was fetched before.",
    recent: "30 days", month: "By month", year: "By year", years: "All years",
    previous: "Previous", next: "Next", whole_year: (y) => `All of ${y}`,
    temperature: "Temperature", temperature_help: "from average night to average day", temperature_day: "from lowest to highest", rain: "Rain",
    average: (n) => `average of ${n} years`, usually_number: (n) => `on average ${n}`, day: "by day", night: "at night",
    high: "Average by day", low: "Average at night", dry: "Dry days",
    more: (v) => `${v} more than average`, less: (v) => `${v} less than average`, same: "about average",
    warmer: (v) => `${v} warmer than average`, colder: (v) => `${v} colder than average`,
    warmest: "Warmest day", coldest: "Coldest night", wettest: "Wettest day", frost: "Nights with frost",
    last_frost: "Last frost in spring", first_frost: "First frost in autumn", usual: (d) => `usually around ${d}`,
    tap_day: "Tap a day for its figures.", tap_month: "Tap a month to see its days.", tap_year: "Tap a year to see its months.",
    so_far: "so far", table: "Show as a table", period: "Period", unknown: "There are no figures for this period.",
    by_day: "Day by day", day_name: "Day", year_name: "Year", freezing: "frost", choose_month: "Choose a month", choose_year: "Choose a year",
    all_years: (m) => `${m} in every year`, rain_short: "Rain",
    place: "Location", change: "Change location",
    source: "Worked out for your area from measurements and weather models. A rain gauge in your garden may read differently.", credit: "Weather data by",
  },
  fr: {
    intro: "La chaleur et la pluie à l'endroit de votre potager.",
    loading: "Récupération de la météo des dernières années. La première fois, cela prend un instant…",
    failed: "L'historique météo n'a pas pu être récupéré. Vérifiez la connexion internet.", retry: "Réessayer",
    stale: "Les derniers jours n'ont pas pu être récupérés. Vous voyez les données déjà enregistrées.",
    recent: "30 jours", month: "Par mois", year: "Par année", years: "Toutes les années",
    previous: "Précédent", next: "Suivant", whole_year: (y) => `Toute l'année ${y}`,
    temperature: "Température", temperature_help: "de la nuit moyenne au jour moyen", temperature_day: "du minimum au maximum", rain: "Précipitations",
    average: (n) => `moyenne de ${n} ans`, usually_number: (n) => `en moyenne ${n}`, day: "le jour", night: "la nuit",
    high: "Moyenne le jour", low: "Moyenne la nuit", dry: "Jours secs",
    more: (v) => `${v} de plus que la moyenne`, less: (v) => `${v} de moins que la moyenne`, same: "dans la moyenne",
    warmer: (v) => `${v} de plus que la moyenne`, colder: (v) => `${v} de moins que la moyenne`,
    warmest: "Jour le plus chaud", coldest: "Nuit la plus froide", wettest: "Jour le plus humide", frost: "Nuits de gel",
    last_frost: "Dernier gel du printemps", first_frost: "Premier gel de l'automne", usual: (d) => `d'habitude vers le ${d}`,
    tap_day: "Touchez un jour pour voir ses chiffres.", tap_month: "Touchez un mois pour voir ses jours.", tap_year: "Touchez une année pour voir ses mois.",
    so_far: "jusqu'à présent", table: "Afficher en tableau", period: "Période", unknown: "Il n'y a pas de données pour cette période.",
    by_day: "Jour par jour", day_name: "Jour", year_name: "Année", freezing: "gel", choose_month: "Choisir un mois", choose_year: "Choisir une année",
    all_years: (m) => `${m}, toutes les années`, rain_short: "Pluie",
    place: "Emplacement", change: "Changer l'emplacement",
    source: "Calculé pour votre région à partir de mesures et de modèles météo. Un pluviomètre dans votre potager peut indiquer autre chose.", credit: "Données météo de",
  },
  de: {
    intro: "Wie warm und wie nass es dort war, wo dein Garten liegt.",
    loading: "Das Wetter der letzten Jahre wird abgerufen. Beim ersten Mal dauert das einen Moment…",
    failed: "Der Wetterrückblick konnte nicht abgerufen werden. Prüfe die Internetverbindung.", retry: "Erneut versuchen",
    stale: "Die letzten Tage konnten nicht abgerufen werden. Du siehst, was vorher abgerufen wurde.",
    recent: "30 Tage", month: "Pro Monat", year: "Pro Jahr", years: "Alle Jahre",
    previous: "Zurück", next: "Weiter", whole_year: (y) => `Ganz ${y}`,
    temperature: "Temperatur", temperature_help: "von der mittleren Nacht bis zum mittleren Tag", temperature_day: "vom Tiefst- bis zum Höchstwert", rain: "Niederschlag",
    average: (n) => `Durchschnitt aus ${n} Jahren`, usually_number: (n) => `im Durchschnitt ${n}`, day: "tagsüber", night: "nachts",
    high: "Mittel tagsüber", low: "Mittel nachts", dry: "Trockene Tage",
    more: (v) => `${v} mehr als im Durchschnitt`, less: (v) => `${v} weniger als im Durchschnitt`, same: "wie im Durchschnitt",
    warmer: (v) => `${v} wärmer als im Durchschnitt`, colder: (v) => `${v} kälter als im Durchschnitt`,
    warmest: "Wärmster Tag", coldest: "Kälteste Nacht", wettest: "Nassester Tag", frost: "Nächte mit Frost",
    last_frost: "Letzter Frost im Frühjahr", first_frost: "Erster Frost im Herbst", usual: (d) => `meist um den ${d}`,
    tap_day: "Tippe auf einen Tag für die Werte.", tap_month: "Tippe auf einen Monat, um die Tage zu sehen.", tap_year: "Tippe auf ein Jahr, um die Monate zu sehen.",
    so_far: "bis jetzt", table: "Als Tabelle anzeigen", period: "Zeitraum", unknown: "Für diesen Zeitraum gibt es keine Daten.",
    by_day: "Tag für Tag", day_name: "Tag", year_name: "Jahr", freezing: "Frost", choose_month: "Monat wählen", choose_year: "Jahr wählen",
    all_years: (m) => `${m} in allen Jahren`, rain_short: "Regen",
    place: "Standort", change: "Standort ändern",
    source: "Berechnet für deine Gegend aus Messungen und Wettermodellen. Ein Regenmesser in deinem Garten kann etwas anderes anzeigen.", credit: "Wetterdaten von",
  },
  it: {
    intro: "Quanto caldo ha fatto e quanto ha piovuto dov'è il tuo orto.", loading: "Prendo il meteo degli anni passati. La prima volta ci vuole un momento…", failed: "Non è stato possibile caricare lo storico del meteo. Controlla la connessione a internet.", retry: "Riprova",
    stale: "Non è stato possibile caricare gli ultimi giorni. Vedi i dati caricati in precedenza.",
    recent: "30 giorni", month: "Per mese", year: "Per anno", years: "Tutti gli anni", previous: "Precedente", next: "Successivo", whole_year: (y) => `Tutto il ${y}`,
    temperature: "Temperatura", temperature_help: "dalla media di notte alla media di giorno", temperature_day: "dalla più bassa alla più alta", rain: "Pioggia", average: (n) => `media di ${n} anni`, usually_number: (n) => `in media ${n}`,
    day: "di giorno", night: "di notte", high: "Media di giorno", low: "Media di notte", dry: "Giorni asciutti", more: (v) => `${v} più della media`, less: (v) => `${v} meno della media`, same: "circa nella media",
    warmer: (v) => `${v} più caldo della media`, colder: (v) => `${v} più freddo della media`, warmest: "Giorno più caldo", coldest: "Notte più fredda", wettest: "Giorno più piovoso", frost: "Notti di gelo",
    last_frost: "Ultimo gelo di primavera", first_frost: "Primo gelo d'autunno", usual: (d) => `di solito verso il ${d}`,
    tap_day: "Tocca un giorno per vedere i dati.", tap_month: "Tocca un mese per vedere i giorni.", tap_year: "Tocca un anno per vedere i mesi.", so_far: "finora", table: "Mostra come tabella", period: "Periodo",
    unknown: "Non ci sono dati per questo periodo.", by_day: "Giorno per giorno", day_name: "Giorno", year_name: "Anno", freezing: "gelo", choose_month: "Scegli un mese", choose_year: "Scegli un anno", all_years: (m) => `${m} in tutti gli anni`,
    rain_short: "Pioggia", place: "Posizione", change: "Cambia posizione", source: "Calcolato per la tua zona da misure e modelli meteo. Un pluviometro nel tuo orto può segnare altro.", credit: "Dati meteo di",
  },
  pl: {
    intro: "Jak ciepło i jak mokro było tam, gdzie jest Twój ogród.", loading: "Pobieram pogodę z ostatnich lat. Za pierwszym razem chwilę to trwa…", failed: "Nie udało się pobrać historii pogody. Sprawdź połączenie z internetem.", retry: "Spróbuj ponownie",
    stale: "Nie udało się pobrać ostatnich dni. Widzisz dane pobrane wcześniej.",
    recent: "30 dni", month: "Według miesięcy", year: "Według lat", years: "Wszystkie lata", previous: "Poprzedni", next: "Następny", whole_year: (y) => `Cały rok ${y}`,
    temperature: "Temperatura", temperature_help: "od średniej nocą do średniej w dzień", temperature_day: "od najniższej do najwyższej", rain: "Opady", average: (n) => `średnia z ${n} lat`, usually_number: (n) => `średnio ${n}`,
    day: "w dzień", night: "nocą", high: "Średnio w dzień", low: "Średnio nocą", dry: "Dni bez deszczu", more: (v) => `${v} więcej niż średnio`, less: (v) => `${v} mniej niż średnio`, same: "mniej więcej średnio",
    warmer: (v) => `${v} cieplej niż średnio`, colder: (v) => `${v} chłodniej niż średnio`, warmest: "Najcieplejszy dzień", coldest: "Najzimniejsza noc", wettest: "Najbardziej mokry dzień", frost: "Noce z mrozem",
    last_frost: "Ostatni wiosenny mróz", first_frost: "Pierwszy jesienny mróz", usual: (d) => `zwykle około ${d}`,
    tap_day: "Dotknij dnia, aby zobaczyć liczby.", tap_month: "Dotknij miesiąca, aby zobaczyć jego dni.", tap_year: "Dotknij roku, aby zobaczyć jego miesiące.", so_far: "do tej pory", table: "Pokaż jako tabelę", period: "Okres",
    unknown: "Brak danych za ten okres.", by_day: "Dzień po dniu", day_name: "Dzień", year_name: "Rok", freezing: "mróz", choose_month: "Wybierz miesiąc", choose_year: "Wybierz rok", all_years: (m) => `${m} we wszystkich latach`,
    rain_short: "Deszcz", place: "Położenie", change: "Zmień położenie", source: "Obliczone dla Twojej okolicy z pomiarów i modeli pogody. Deszczomierz w ogrodzie może pokazać co innego.", credit: "Dane pogodowe:",
  },
  pt: {
    intro: "Quanto calor fez e quanto choveu no sítio da sua horta.", loading: "A buscar o tempo dos últimos anos. Da primeira vez demora um pouco…", failed: "Não foi possível carregar o histórico do tempo. Verifique a ligação à internet.", retry: "Tentar de novo",
    stale: "Não foi possível carregar os últimos dias. Está a ver o que foi carregado antes.",
    recent: "30 dias", month: "Por mês", year: "Por ano", years: "Todos os anos", previous: "Anterior", next: "Seguinte", whole_year: (y) => `O ano de ${y}`,
    temperature: "Temperatura", temperature_help: "da média à noite à média de dia", temperature_day: "da mais baixa à mais alta", rain: "Chuva", average: (n) => `média de ${n} anos`, usually_number: (n) => `em média ${n}`,
    day: "de dia", night: "à noite", high: "Média de dia", low: "Média à noite", dry: "Dias secos", more: (v) => `${v} mais do que a média`, less: (v) => `${v} menos do que a média`, same: "perto da média",
    warmer: (v) => `${v} mais quente do que a média`, colder: (v) => `${v} mais frio do que a média`, warmest: "Dia mais quente", coldest: "Noite mais fria", wettest: "Dia mais chuvoso", frost: "Noites de geada",
    last_frost: "Última geada da primavera", first_frost: "Primeira geada do outono", usual: (d) => `normalmente por volta de ${d}`,
    tap_day: "Toque num dia para ver os números.", tap_month: "Toque num mês para ver os dias.", tap_year: "Toque num ano para ver os meses.", so_far: "até agora", table: "Mostrar como tabela", period: "Período",
    unknown: "Não há dados para este período.", by_day: "Dia a dia", day_name: "Dia", year_name: "Ano", freezing: "geada", choose_month: "Escolher um mês", choose_year: "Escolher um ano", all_years: (m) => `${m} em todos os anos`,
    rain_short: "Chuva", place: "Localização", change: "Mudar localização", source: "Calculado para a sua zona a partir de medições e modelos do tempo. Um pluviómetro na sua horta pode marcar outra coisa.", credit: "Dados do tempo de",
  },
  es: {
    intro: "Cuánto calor hizo y cuánto llovió donde está tu huerto.",
    loading: "Descargando el tiempo de los últimos años. La primera vez tarda un poco…",
    failed: "No se ha podido descargar el historial del tiempo. Comprueba la conexión a internet.", retry: "Reintentar",
    stale: "No se han podido descargar los últimos días. Estás viendo lo que se descargó antes.",
    recent: "30 días", month: "Por mes", year: "Por año", years: "Todos los años",
    previous: "Anterior", next: "Siguiente", whole_year: (y) => `Todo ${y}`,
    temperature: "Temperatura", temperature_help: "de la media nocturna a la media diurna", temperature_day: "de la más baja a la más alta", rain: "Lluvia",
    average: (n) => `media de ${n} años`, usually_number: (n) => `de media ${n}`, day: "de día", night: "de noche",
    high: "Media de día", low: "Media de noche", dry: "Días secos",
    more: (v) => `${v} más que la media`, less: (v) => `${v} menos que la media`, same: "cerca de la media",
    warmer: (v) => `${v} por encima de la media`, colder: (v) => `${v} por debajo de la media`,
    warmest: "Día más cálido", coldest: "Noche más fría", wettest: "Día más lluvioso", frost: "Noches con helada",
    last_frost: "Última helada de primavera", first_frost: "Primera helada de otoño", usual: (d) => `normalmente hacia el ${d}`,
    tap_day: "Toca un día para ver sus datos.", tap_month: "Toca un mes para ver sus días.", tap_year: "Toca un año para ver sus meses.",
    so_far: "hasta ahora", table: "Ver como tabla", period: "Periodo", unknown: "No hay datos de este periodo.",
    by_day: "Día a día", day_name: "Día", year_name: "Año", freezing: "helada", choose_month: "Elige un mes", choose_year: "Elige un año",
    all_years: (m) => `${m} de todos los años`, rain_short: "Lluvia",
    place: "Ubicación", change: "Cambiar ubicación",
    source: "Calculado para tu zona a partir de mediciones y modelos meteorológicos. Un pluviómetro en tu huerto puede marcar otra cosa.", credit: "Datos meteorológicos de",
  },
  gl: {
    intro: "Canta calor foi e canto choveu onde está a túa horta.",
    loading: "Descargando o tempo dos últimos anos. A primeira vez tarda un pouco…",
    failed: "Non se puido descargar o historial do tempo. Comproba a conexión a internet.", retry: "Tentar de novo",
    stale: "Non se puideron descargar os últimos días. Estás a ver o que se descargou antes.",
    recent: "30 días", month: "Por mes", year: "Por ano", years: "Todos os anos",
    previous: "Anterior", next: "Seguinte", whole_year: (y) => `Todo ${y}`,
    temperature: "Temperatura", temperature_help: "da media nocturna á media diúrna", temperature_day: "da máis baixa á máis alta", rain: "Chuvia",
    average: (n) => `media de ${n} anos`, usually_number: (n) => `de media ${n}`, day: "de día", night: "de noite",
    high: "Media de día", low: "Media de noite", dry: "Días secos",
    more: (v) => `${v} máis ca a media`, less: (v) => `${v} menos ca a media`, same: "preto da media",
    warmer: (v) => `${v} por riba da media`, colder: (v) => `${v} por debaixo da media`,
    warmest: "Día máis cálido", coldest: "Noite máis fría", wettest: "Día máis chuvioso", frost: "Noites con xeada",
    last_frost: "Última xeada de primavera", first_frost: "Primeira xeada de outono", usual: (d) => `normalmente cara ao ${d}`,
    tap_day: "Toca un día para ver os seus datos.", tap_month: "Toca un mes para ver os seus días.", tap_year: "Toca un ano para ver os seus meses.",
    so_far: "ata agora", table: "Ver como táboa", period: "Período", unknown: "Non hai datos deste período.",
    by_day: "Día a día", day_name: "Día", year_name: "Ano", freezing: "xeada", choose_month: "Escolle un mes", choose_year: "Escolle un ano",
    all_years: (m) => `${m} de todos os anos`, rain_short: "Chuvia",
    place: "Localización", change: "Cambiar localización",
    source: "Calculado para a túa zona a partir de medicións e modelos meteorolóxicos. Un pluviómetro na túa horta pode marcar outra cousa.", credit: "Datos meteorolóxicos de",
  },
};

const SETTINGS_URL = "/config/integrations/integration/moestuin";
const RELOAD_AFTER_MS = 60000;

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

class MoestuinHistory extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._view = "recent"; // recent, month, year or years
    this._year = null;
    this._month = null; // 1-12, in the month view
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  // context: { hass, language, dark, units }
  set context(context) {
    const old = this._context;
    this._context = context;
    this.toggleAttribute("dark", context.dark);
    if (!this._busy && !this._failed && Date.now() - (this._loaded || 0) > RELOAD_AFTER_MS) this._load();
    else if (old && (old.language !== context.language || old.units.key !== context.units.key)) {
      if (this._data) this._render();
      else this._message();
    }
  }

  get context() {
    return this._context;
  }

  get _lang() {
    return TEXTS[this._context.language] ? this._context.language : "en";
  }

  get _t() {
    return TEXTS[this._lang];
  }

  async _load() {
    this._busy = true;
    this._failed = false;
    if (!this._data) this._message();
    try {
      const data = await this._context.hass.connection.sendMessagePromise({ type: "moestuin/weather_history" });
      const changed = !this._data || JSON.stringify([data.end, data.place, data.stale]) !== JSON.stringify([this._data.end, this._data.place, this._data.stale]);
      this._data = data;
      this._loaded = Date.now();
      if (changed) this._render();
    } catch (err) {
      console.error("Harvestino: could not load the weather history", err);
      this._failed = !this._data;
      this._plus = err?.code === "plus_needed" ? err.message : "";
      this._loaded = Date.now();
      if (this._failed) this._message();
    }
    this._busy = false;
  }

  _frame(html) {
    this.shadowRoot.innerHTML = `<style>${STYLES}</style><div class="history">${html}</div>`;
  }

  _message() {
    const t = this._t;
    if (!this._failed) {
      this._frame(`<p class="muted" role="status">${esc(t.loading)}</p>`);
      return;
    }
    this._frame(`<div class="panel"><p>${esc(this._plus || t.failed)}</p><button class="primary" id="retry">${esc(t.retry)}</button></div>`);
    this.shadowRoot.querySelector("#retry").addEventListener("click", () => this._load());
  }

  // ---------- words and numbers ----------

  _number(value, digits = 0) {
    const rounded = Number(value.toFixed(digits)) || 0; // no "-0"
    return rounded.toLocaleString(localeFor(this._locale), { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  // The figures are in °C and mm; the units of the user only matter for what is written down.
  _degrees(value, digits = 0, difference = false) {
    return `${this._number(this._context.units.degrees(value, difference), digits)}°`;
  }

  _mm(value) {
    const { mmPerUnit, rainDigits, rainName } = this._context.units;
    return `${this._number(value / mmPerUnit, value > 0 && value < 10 ? rainDigits || 1 : rainDigits)} ${rainName}`;
  }

  get _locale() {
    return this._lang === "en" ? "en-GB" : this._lang;
  }

  _date(iso, options = { day: "numeric", month: "long" }) {
    return inWords(new Date(`${iso}T12:00:00`).toLocaleDateString(localeFor(this._locale), options), this._locale);
  }

  // ---------- what is shown ----------

  _yearData() {
    return this._data.years.find((y) => y.year === this._year) || this._data.years[0];
  }

  _monthName(month) {
    return this._date(`2027-${String(month).padStart(2, "0")}-15`, { month: "long" });
  }

  _days(start, end) {
    const { high, low, rain } = this._data;
    const day = 86400000;
    const first = Date.parse(this._data.start);
    const items = [];
    for (let at = Date.parse(start); at <= Date.parse(end); at += day) {
      const i = Math.round((at - first) / day);
      const iso = new Date(at).toISOString().slice(0, 10);
      const number = Number(iso.slice(8));
      items.push({
        key: iso, name: this._date(iso, { weekday: "short", day: "numeric", month: "long" }),
        label: number % 5 === 0 && number !== 30 || number === 1 ? String(number) : "", high: high[i], low: low[i], rain: rain[i],
      });
    }
    return items;
  }

  // The columns of the chart and the figures of the whole period.
  _selection() {
    const t = this._t;
    if (this._view === "recent") {
      const total = this._data.recent;
      const range = total && `${this._date(total.start)} – ${this._date(total.end)}`;
      return { items: total ? this._days(total.start, total.end) : [], total, title: range || "", hint: t.tap_day };
    }
    if (this._view === "years") {
      const items = this._data.years.filter((y) => y.total).reverse().map(({ year, total }) => {
        const partial = !total.end.endsWith("-12-31");
        return { key: String(year), go: { year }, name: partial ? `${year} (${t.so_far})` : String(year), label: String(year), short: `'${String(year).slice(2)}`, partial, high: total.high, low: total.low, rain: total.rain };
      });
      return { items, total: null, title: items.length ? `${items[0].label} – ${items.at(-1).label}` : "", hint: t.tap_year };
    }
    const year = this._yearData();
    if (this._view === "month") {
      const total = year.months[this._month - 1];
      return { items: total ? this._days(total.start, total.end) : [], total, hint: t.tap_day };
    }
    const items = Array.from({ length: 12 }, (_, i) => {
      const month = year.months[i];
      const iso = `${year.year}-${String(i + 1).padStart(2, "0")}-15`;
      const short = this._date(iso, { month: "short" }).replace(".", "").slice(0, 4);
      return { key: String(i + 1), go: month && { month: i + 1 }, name: this._date(iso, { month: "long" }), label: short, short: short[0].toUpperCase(), normal: month?.normal, high: month?.high ?? null, low: month?.low ?? null, rain: month?.rain ?? null };
    });
    return { items, total: year.total, title: String(year.year), hint: t.tap_month, year };
  }

  // ---------- drawing ----------

  _controls(title) {
    const t = this._t;
    const tabs = ["recent", "month", "year", "years"].map((view) => `<button data-show="${view}" aria-pressed="${view === this._view}">${esc(t[view])}</button>`).join("");
    let nav = `<h2>${esc(title)}</h2>`;
    if (this._view === "month") {
      const { year, months } = this._yearData();
      const option = (value, text, chosen, off) => `<option value="${value}" ${chosen ? "selected" : ""} ${off ? "disabled" : ""}>${esc(text)}</option>`;
      const names = Array.from({ length: 12 }, (_, i) => option(i + 1, capital(this._monthName(i + 1)), i + 1 === this._month, i >= months.length));
      const years = this._data.years.map((y) => option(y.year, y.year, y.year === year));
      nav = `<select data-choose="month" aria-label="${esc(t.choose_month)}">${names.join("")}</select><select data-choose="year" aria-label="${esc(t.choose_year)}">${years.join("")}</select>`;
    }
    if (this._view === "month" || this._view === "year") {
      nav = `<button class="nav" data-step="-1" aria-label="${esc(t.previous)}" ${this._stepped(-1) ? "" : "disabled"}>‹</button>${nav}
        <button class="nav" data-step="1" aria-label="${esc(t.next)}" ${this._stepped(1) ? "" : "disabled"}>›</button>`;
      if (this._view === "month") nav += `<button class="chip" data-whole>${esc(t.whole_year(this._yearData().year))}</button>`;
    }
    return `<div class="tabs" role="group" aria-label="${esc(t.period)}">${tabs}</div><div class="head">${nav}</div>`;
  }

  // The year or month before or after the one on the screen, if there is one.
  _stepped(step) {
    let year = this._yearData().year;
    let month = this._view === "month" ? this._month : null;
    if (month) {
      month += step;
      if (month < 1) [year, month] = [year - 1, 12];
      if (month > 12) [year, month] = [year + 1, 1];
    } else year += step;
    const data = this._data.years.find((y) => y.year === year);
    return data && (!month || month <= data.months.length) ? { year, month } : null;
  }

  _tile(color, label, value, compared) {
    return `<div class="tile" style="--c:${color}"><span>${esc(label)}</span><b>${esc(value)}</b><small>${esc(compared)}</small></div>`;
  }

  _tiles(total) {
    const t = this._t;
    const normal = total.normal;
    const { mmPerUnit, rainDigits, rainName } = this._context.units;
    const compare = (key, format, digits, up, down) => {
      if (!normal) return "";
      const gap = total[key] - normal[key];
      return Number(Math.abs(gap).toFixed(digits)) === 0 ? t.same : (gap > 0 ? up : down)(format(Math.abs(gap)));
    };
    return `<div class="tiles">
      ${this._tile("var(--rain)", t.rain, this._mm(total.rain), compare("rain", (v) => `${this._number(v / mmPerUnit, rainDigits)} ${rainName}`, 0, t.more, t.less))}
      ${this._tile("var(--warm)", t.high, this._degrees(total.high, 1), compare("high", (v) => this._degrees(v, 1, true), 1, t.warmer, t.colder))}
      ${this._tile("var(--warm)", t.low, this._degrees(total.low, 1), compare("low", (v) => this._degrees(v, 1, true), 1, t.warmer, t.colder))}
      ${this._tile("var(--rain)", t.dry, this._number(total.dry_days), compare("dry_days", (v) => this._number(v), 0, t.more, t.less))}
    </div>`;
  }

  _chart(items, hint) {
    const t = this._t;
    const known = items.filter((item) => item.high !== null);
    if (!known.length) return `<p class="panel">${esc(t.unknown)}</p>`;
    const normals = known.map((item) => item.normal).filter(Boolean);
    const step = 5;
    const bottom = Math.min(0, Math.floor(Math.min(...known.map((i) => i.low), ...normals.map((n) => n.low)) / step) * step);
    const top = Math.max(bottom + 10, Math.ceil(Math.max(...known.map((i) => i.high), ...normals.map((n) => n.high)) / step) * step);
    const { fahrenheit, mmPerUnit, rainName } = this._context.units;
    const wettest = Math.max(4, ...known.map((i) => i.rain), ...normals.map((n) => n.rain)) / mmPerUnit;
    const power = 10 ** Math.floor(Math.log10(wettest));
    const rainTop = [1, 2, 4, 6, 8, 10].map((n) => n * power).find((n) => n >= wettest) * mmPerUnit;
    const y = (value) => ((value - bottom) / (top - bottom)) * 100;
    const gap = top - bottom > 30 ? 20 : 10;
    const lines = [];
    const line = (at, label, zero) => lines.push(`<i class="${zero ? "zero" : ""}" style="bottom:${y(at)}%"><span>${label}°</span></i>`);
    if (fahrenheit) {
      // Round numbers of Fahrenheit, and always the freezing point.
      line(0, 32, true);
      const jump = top - bottom > 30 ? 30 : 15;
      const celsius = (f) => (f - 32) / 1.8;
      for (let f = Math.ceil((bottom * 1.8 + 32) / jump) * jump; celsius(f) <= top; f += jump) if (Math.abs(f - 32) > jump / 3) line(celsius(f), f, false);
    } else for (let v = Math.ceil(bottom / gap) * gap; v <= top; v += gap) line(v, v, v === 0);
    const rainLines = [0, rainTop / 2, rainTop].map((v) => `<i style="bottom:${(v / rainTop) * 100}%"><span>${Number((v / mmPerUnit).toFixed(2)).toLocaleString(localeFor(this._locale))}</span></i>`).join("");
    const many = items.length > 12;
    const columns = items.map((item) => {
      if (item.high === null) return `<span class="column"><span class="x"><span class="full">${esc(item.label)}</span><span class="brief">${esc(item.short ?? item.label)}</span></span></span>`;
      const mark = (value) => (item.normal ? `<u style="bottom:${value}%"></u>` : "");
      return `<button class="column ${item.partial ? "partial" : ""}" data-key="${item.key}" aria-label="${esc(this._reading(item))}">
        <span class="lane temp"><s style="bottom:${y(item.low)}%;height:${Math.max(y(item.high) - y(item.low), 1.5)}%"></s>${item.normal ? mark(y(item.normal.high)) + mark(y(item.normal.low)) : ""}</span>
        <span class="lane wet">${item.rain ? `<s style="height:${(item.rain / rainTop) * 100}%"></s>` : ""}${item.normal ? mark((item.normal.rain / rainTop) * 100) : ""}</span>
        <span class="x"><span class="full">${esc(item.label)}</span><span class="brief">${esc(item.short ?? item.label)}</span></span></button>`;
    }).join("");
    const years = normals.length ? Math.max(...normals.map((n) => n.years)) : 0;
    return `<div class="panel chart">
      <div class="reading" id="reading">${esc(hint)}</div>
      <h3 class="t1"><em style="background:var(--warm)"></em>${esc(t.temperature)} <small>${esc(this._view === "year" || this._view === "years" ? t.temperature_help : t.temperature_day)}</small></h3>
      <div class="plot ${many ? "many" : ""}">
        <div class="lines temp">${lines.join("")}</div>
        <h3 class="t2"><em style="background:var(--rain)"></em>${esc(t.rain)} <small>${esc(rainName)}</small></h3>
        <div class="lines wet">${rainLines}</div>
        <div class="columns">${columns}</div>
      </div>
      ${years ? `<p class="legend"><u></u>${esc(t.average(years))}</p>` : ""}
      ${this._view === "month" ? "" : `<details><summary>${esc(t.table)}</summary><div class="scroll"><table>
        <thead><tr><th scope="col">${esc(t.period)}</th><th scope="col">${esc(t.day)}</th><th scope="col">${esc(t.night)}</th><th scope="col">${esc(t.rain)}</th></tr></thead>
        <tbody>${known.map((i) => `<tr><th scope="row">${esc(i.name)}</th><td>${this._degrees(i.high, 1)}</td><td>${this._degrees(i.low, 1)}</td><td>${this._mm(i.rain)}</td></tr>`).join("")}</tbody>
      </table></div></details>`}
    </div>`;
  }

  // A number with a bar behind it, so the wet days and years stand out.
  _rainCell(value, most) {
    return `<td class="amount">${value ? `<s style="width:${(value / most) * 100}%"></s>` : ""}<span>${this._mm(value)}</span></td>`;
  }

  // Every day of the month, written out.
  _dayList(items) {
    const t = this._t;
    const known = items.filter((item) => item.high !== null);
    const most = Math.max(4, ...known.map((item) => item.rain));
    return `<section class="panel"><h3>${esc(t.by_day)}</h3><table>
      <thead><tr><th scope="col">${esc(t.day_name)}</th><th scope="col">${esc(capital(t.day))}</th><th scope="col">${esc(capital(t.night))}</th><th scope="col">${esc(t.rain_short)}</th></tr></thead>
      <tbody>${known.map((item) => `<tr><th scope="row">${esc(this._date(item.key, { weekday: "short", day: "numeric" }))}</th><td>${this._degrees(item.high, 1)}</td>
        <td>${item.low < 0 ? `<em class="frost">${esc(t.freezing)}</em> ` : ""}${this._degrees(item.low, 1)}</td>${this._rainCell(item.rain, most)}</tr>`).join("")}</tbody>
    </table></section>`;
  }

  // The same month in every year.
  _monthInYears() {
    const t = this._t;
    const rows = this._data.years.map(({ year, months }) => ({ year, total: months[this._month - 1] })).filter((row) => row.total);
    const most = Math.max(4, ...rows.map((row) => row.total.rain));
    const frost = rows.some((row) => row.total.frost_nights);
    const partial = ({ end }) => new Date(Date.parse(end) + 86400000).getUTCDate() !== 1;
    return `<section class="panel"><h3>${esc(t.all_years(capital(this._monthName(this._month))))}</h3><table>
      <thead><tr><th scope="col">${esc(t.year_name)}</th><th scope="col">${esc(capital(t.day))}</th><th scope="col">${esc(capital(t.night))}</th>${frost ? `<th scope="col">${esc(capital(t.freezing))}</th>` : ""}<th scope="col">${esc(t.rain_short)}</th></tr></thead>
      <tbody>${rows.map(({ year, total }) => `<tr class="${year === this._year ? "now" : ""}"><th scope="row"><button class="link" data-year="${year}" ${year === this._year ? 'aria-current="true"' : ""}>${year}</button>${partial(total) ? `<small>${esc(t.so_far)}</small>` : ""}</th>
        <td>${this._degrees(total.high, 1)}</td><td>${this._degrees(total.low, 1)}</td>${frost ? `<td>${total.frost_nights}</td>` : ""}${this._rainCell(total.rain, most)}</tr>`).join("")}</tbody>
    </table></section>`;
  }

  _reading(item) {
    const t = this._t;
    return `${item.name}: ${this._degrees(item.high)} ${t.day}, ${this._degrees(item.low)} ${t.night}, ${this._mm(item.rain)}`;
  }

  _facts(total, year) {
    const t = this._t;
    const rows = [
      [t.warmest, `${this._degrees(total.warmest.value, 1)}, ${this._date(total.warmest.date)}`],
      [t.coldest, `${this._degrees(total.coldest.value, 1)}, ${this._date(total.coldest.date)}`],
    ];
    if (total.wettest.value > 0) rows.push([t.wettest, `${this._mm(total.wettest.value)}, ${this._date(total.wettest.date)}`]);
    if (total.frost_nights || total.normal?.frost_nights >= 0.5) {
      const normal = total.normal ? t.usually_number(this._number(total.normal.frost_nights)) : "";
      rows.push([t.frost, this._number(total.frost_nights), normal]);
    }
    if (year) {
      for (const key of ["last_frost", "first_frost"]) {
        const usual = year[`usual_${key}`];
        if (year[key] || usual) rows.push([t[key], year[key] ? this._date(year[key]) : "–", usual ? t.usual(this._date(usual)) : ""]);
      }
    }
    return `<dl class="panel facts">${rows.map(([name, value, extra]) => `<div><dt>${esc(name)}</dt><dd>${esc(value)}${extra ? `<small>${esc(extra)}</small>` : ""}</dd></div>`).join("")}</dl>`;
  }

  _footer() {
    const t = this._t;
    const { latitude, longitude, name } = this._data.place;
    const spot = `${this._number(latitude, 2)}, ${this._number(longitude, 2)}`;
    const change = this._context.hass.user?.is_admin ? ` · <a href="${SETTINGS_URL}" id="change-place">${esc(t.change)}</a>` : "";
    return `<p class="muted foot"><ha-icon icon="mdi:map-marker"></ha-icon> ${esc(t.place)}: ${esc(name ? `${name} (${spot})` : spot)}${change}<br>${esc(t.source)}
      ${esc(t.credit)} <a href="https://power.larc.nasa.gov/" target="_blank" rel="noopener">NASA POWER</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>).</p>`;
  }

  _render(focus) {
    const t = this._t;
    if (!this._year) this._year = this._data.years[0].year;
    if (this._view === "month") this._month = Math.min(this._month || 12, this._yearData().months.length);
    const { items, total, title, hint, year } = this._selection();
    const facts = total ? this._facts(total, year) : "";
    const month = this._view === "month" && total;
    this._frame(`<p class="muted intro">${esc(t.intro)}</p>${this._controls(title)}
      ${this._data.stale ? `<div class="caution" role="status">${esc(t.stale)}</div>` : ""}
      ${total ? this._tiles(total) : ""}${this._chart(items, hint)}${month ? `<div class="detail">${this._dayList(items)}<div>${this._monthInYears()}${facts}</div></div>` : facts}${this._footer()}`);
    const root = this.shadowRoot;
    const on = (selector, handler) => root.querySelectorAll(selector).forEach((el) => el.addEventListener("click", () => handler(el)));
    on("[data-show]", (el) => {
      const view = el.dataset.show;
      const kept = ["month", "year"].includes(view) && ["month", "year"].includes(this._view);
      if (!kept) [this._year, this._month] = [this._data.years[0].year, null];
      this._view = view;
      this._render(`[data-show="${view}"]`);
    });
    on("[data-step]", (el) => {
      const to = this._stepped(Number(el.dataset.step));
      if (to) [this._year, this._month] = [to.year, to.month];
      this._render(`[data-step="${el.dataset.step}"]`);
    });
    root.querySelectorAll("[data-choose]").forEach((el) => el.addEventListener("change", () => {
      this[`_${el.dataset.choose}`] = Number(el.value);
      this._render(`[data-choose="${el.dataset.choose}"]`);
    }));
    on("[data-year]", (el) => {
      this._year = Number(el.dataset.year);
      this._render(`[data-year="${el.dataset.year}"]`);
    });
    on("[data-whole]", () => {
      this._view = "year";
      this._render('[data-show="year"]');
    });
    // The preferences are part of the app; a card without them goes to the settings of the integration.
    root.querySelector("#change-place")?.addEventListener("click", (ev) => {
      if (!this.dispatchEvent(new CustomEvent("moestuin-open-preferences", { bubbles: true, composed: true, cancelable: true }))) ev.preventDefault();
    });
    const reading = root.querySelector("#reading");
    root.querySelectorAll("[data-key]").forEach((el) => {
      const item = items.find((i) => i.key === el.dataset.key);
      const read = () => {
        reading.textContent = this._reading(item);
        root.querySelector(".column.on")?.classList.remove("on");
        el.classList.add("on");
      };
      el.addEventListener("pointerenter", read);
      el.addEventListener("focus", read);
      el.addEventListener("click", () => {
        if (!item.go) return read();
        this._view = item.go.month ? "month" : "year";
        if (item.go.year) this._year = item.go.year;
        this._month = item.go.month || null;
        this._render(`[data-show="${this._view}"]`);
      });
    });
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
  }
}

const STYLES = `
  :host { display: block; --surface: #fff; --text: #263022; --muted: #626d59; --green: #3a8345; --green-dark: #2f6f38; --soft: #e3f2d9; --line: rgba(120,130,100,0.25); --warm: #d9713a; --rain: #3d8bd4; }
  :host([dark]) { --surface: #2a2e23; --text: #eef0e4; --muted: #aab39b; --green: #7cc36d; --green-dark: #a5dc97; --soft: #34432b; }
  * { box-sizing: border-box; }
  .history { color: var(--text); container-type: inline-size; }
  button { font: inherit; color: inherit; cursor: pointer; background: none; border: none; padding: 0; }
  button:disabled { cursor: default; opacity: 0.35; }
  :focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
  h2, h3, p, dl, dd { margin: 0; }
  p { line-height: 1.45; }
  a { color: var(--green-dark); }
  .muted, small { color: var(--muted); }
  .intro { margin-bottom: 12px; }
  .brief { display: none; }
  .panel, .tile { background: var(--surface); border-radius: 18px; padding: 14px 16px; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  .tabs { display: flex; gap: 4px; background: var(--surface); border-radius: 999px; padding: 4px; max-width: 480px; margin: 0 auto; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  .tabs button { flex: 1; padding: 9px 6px; border-radius: 999px; font-size: 0.92rem; line-height: 1.15; }
  .tabs [aria-pressed="true"] { background: var(--soft); color: var(--green-dark); font-weight: 700; }
  .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px 14px; margin: 16px 0 12px; }
  h2 { font-size: 1.3rem; text-align: center; }
  .nav { width: 42px; height: 42px; border-radius: 50%; background: var(--surface); font-size: 1.6rem; line-height: 1; box-shadow: 0 2px 8px rgba(60,70,40,0.08); }
  .chip { border-radius: 999px; padding: 8px 14px; background: var(--soft); color: var(--green-dark); font-weight: 700; font-size: 0.9rem; }
  .tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 12px; }
  .tile { border-top: 4px solid var(--c); padding: 11px 14px 12px; }
  .tile span, .tile b, .tile small { display: block; }
  .tile span { font-size: 0.88rem; }
  .tile b { font-size: 1.6rem; line-height: 1.3; }
  .tile small { font-size: 0.82rem; line-height: 1.25; }
  .reading { background: var(--soft); border-radius: 12px; padding: 9px 13px; margin-bottom: 12px; min-height: 40px; }
  h3 { font-size: 1rem; }
  h3 small { font-weight: 400; }
  h3 em { display: inline-block; width: 11px; height: 11px; border-radius: 3px; margin-right: 6px; }
  .plot { position: relative; margin-top: 12px; padding-left: 34px; height: 352px; }
  .lines { position: absolute; left: 34px; right: 0; }
  .lines.temp { top: 0; height: 170px; }
  .t2 { position: absolute; left: 0; top: 190px; }
  .lines.wet { top: 224px; height: 100px; }
  .lines i { position: absolute; left: 0; right: 0; border-top: 1px solid var(--line); }
  .lines i.zero { border-top: 2px solid var(--muted); }
  .lines span { position: absolute; right: 100%; margin-right: 7px; transform: translateY(-50%); font-style: normal; font-size: 0.76rem; color: var(--muted); }
  .columns { position: relative; display: flex; height: 100%; }
  .column { flex: 1; min-width: 0; position: relative; display: block; border-radius: 8px; }
  .column.on { background: color-mix(in srgb, var(--green) 14%, transparent); }
  .lane { position: absolute; left: 0; right: 0; }
  .lane.temp { top: 0; height: 170px; }
  .lane.wet { top: 224px; height: 100px; }
  .lane s { position: absolute; left: 50%; width: min(62%, 26px); transform: translateX(-50%); border-radius: 4px; }
  .temp s { background: var(--warm); }
  .wet s { background: var(--rain); bottom: 0; border-radius: 4px 4px 0 0; }
  .many .lane s { width: 70%; border-radius: 3px; }
  .many .wet s { border-radius: 3px 3px 0 0; }
  .partial s { opacity: 0.55; }
  u { text-decoration: none; height: 3px; background: var(--text); border-radius: 2px; box-shadow: 0 0 0 1px var(--surface); }
  .lane u { position: absolute; left: 50%; width: min(86%, 34px); transform: translate(-50%, 50%); }
  .x { position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); font-size: 0.8rem; color: var(--muted); white-space: nowrap; }
  .legend { display: flex; align-items: center; gap: 8px; font-size: 0.86rem; color: var(--muted); margin-top: 8px; }
  .legend u { width: 22px; }
  details { margin-top: 10px; font-size: 0.9rem; }
  summary { cursor: pointer; color: var(--green-dark); padding: 4px 0; }
  .scroll { overflow-x: auto; }
  table { border-collapse: collapse; width: 100%; margin-top: 6px; font-variant-numeric: tabular-nums; }
  th, td { text-align: right; padding: 5px 4px; border-top: 1px solid var(--line); }
  th:first-child { text-align: left; }
  tbody th { font-weight: 400; }
  .facts { margin-top: 12px; columns: 300px; column-gap: 32px; padding-block: 8px; }
  .facts > div { break-inside: avoid; display: flex; justify-content: space-between; gap: 14px; padding: 7px 0; }
  .facts dd { font-weight: 700; text-align: right; }
  .facts small { display: block; font-weight: 400; }
  .detail { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; margin-top: 12px; }
  .detail .facts { columns: auto; }
  select { font: inherit; font-size: 1.1rem; font-weight: 700; color: var(--text); background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 9px 10px; min-height: 42px; }
  .amount { position: relative; width: 28%; }
  .amount s { position: absolute; right: 4px; bottom: 1px; height: 4px; max-width: calc(100% - 8px); background: var(--rain); border-radius: 2px; }
  .amount span { white-space: nowrap; }
  .frost { font-style: normal; font-size: 0.78rem; font-weight: 700; background: color-mix(in srgb, var(--rain) 20%, transparent); border-radius: 6px; padding: 1px 6px; }
  .now { background: var(--soft); }
  .now th, .now td { font-weight: 700; }
  .link { color: var(--green-dark); text-decoration: underline; padding: 5px 8px 5px 0; }
  th small { font-weight: 400; }
  .foot { margin-top: 14px; font-size: 0.84rem; --mdc-icon-size: 16px; }
  .primary { background: var(--green); color: #fff; border-radius: 12px; padding: 9px 16px; font-weight: 700; margin-top: 12px; }
  :host([dark]) .primary { color: #15200f; }
  .caution { background: #fdf0c8; color: #5c4400; border-radius: 14px; padding: 10px 14px; margin-bottom: 12px; }
  @container (max-width: 600px) {
    .full { display: none; }
    .brief { display: inline; }
    .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .panel { padding: 12px; }
    .detail { grid-template-columns: minmax(0, 1fr); }
    .head { gap: 8px; }
  }
`;

if (!customElements.get("moestuin-history")) customElements.define("moestuin-history", MoestuinHistory);
