/* Advice while placing a plant: does it fit the season here and now?
 *
 * The months come from the calendar of the garden's own region and of the spot (greenhouse, pot),
 * so the same crop gets another answer in the south of Europe than in the north. It is advice only:
 * nothing is blocked. Home Assistant and the website use this same file.
 */

const TEXTS = {
  nl: {
    sow_outdoors: "zaaien", plant_out: "planten", to: "t/m", or: "of",
    now: (what) => `Goed moment: je kunt dit nu ${what}.`,
    inside: (from) => `Zaai nu alleen binnen voor. Naar buiten kan in jouw streek vanaf ${from}.`,
    inside_short: (from) => `Nu alleen binnen, buiten vanaf ${from}`,
    wait: (when) => `Nu is niet het beste moment. In jouw streek kan het wel: ${when}.`,
    wait_short: (from) => `Beter vanaf ${from}`,
    tender: "Het is nu te koud: deze plant kan niet tegen vorst.",
    half: (temp) => `Het is nu te koud: jonge planten kunnen bevriezen. Hier verdraagt deze plant tot ongeveer ${temp}.`,
    hardy: "Deze plant kan tegen kou, maar groeit nu bijna niet omdat de grond te koud is.",
    cool: "Het is nu te koel om goed te groeien.",
    hot: "Het is nu te heet om goed te groeien.",
    late: "Voor dit seizoen is het te laat.",
    plan: "Inplannen kan nu al.",
    cover: "Staat hij er al? Dek hem dan af met vliesdoek.",
  },
  en: {
    sow_outdoors: "sow", plant_out: "plant", to: "to", or: "or",
    now: (what) => `Good timing: you can ${what} this now.`,
    inside: (from) => `Only sow this indoors for now. In your region it can go outside from ${from}.`,
    inside_short: (from) => `Indoors for now, outside from ${from}`,
    wait: (when) => `This is not the best time. In your region the right time is: ${when}.`,
    wait_short: (from) => `Better from ${from}`,
    tender: "It is too cold now: this plant cannot take frost.",
    half: (temp) => `It is too cold now: young plants may freeze. Here this plant takes about ${temp} at the lowest.`,
    hardy: "This plant can take the cold, but hardly grows now because the soil is too cold.",
    cool: "It is too cool now to grow well.",
    hot: "It is too hot now to grow well.",
    late: "It is too late for this season.",
    plan: "You can already plan it.",
    cover: "Already in the ground? Cover it with fleece.",
  },
  fr: {
    sow_outdoors: "semer", plant_out: "planter", to: "à", or: "ou",
    now: (what) => `Bon moment : vous pouvez ${what} maintenant.`,
    inside: (from) => `Pour l'instant, semez seulement à l'intérieur. Dans votre région, dehors c'est possible dès ${from}.`,
    inside_short: (from) => `À l'intérieur pour l'instant, dehors dès ${from}`,
    wait: (when) => `Ce n'est pas le meilleur moment. Dans votre région, la bonne période est : ${when}.`,
    wait_short: (from) => `Plutôt dès ${from}`,
    tender: "Il fait trop froid maintenant : cette plante ne supporte pas le gel.",
    half: (temp) => `Il fait trop froid maintenant : les jeunes plants peuvent geler. Ici, cette plante supporte environ ${temp} au minimum.`,
    hardy: "Cette plante supporte le froid, mais elle ne pousse presque pas maintenant car le sol est trop froid.",
    cool: "Il fait trop frais maintenant pour une bonne croissance.",
    hot: "Il fait trop chaud maintenant pour une bonne croissance.",
    late: "Il est trop tard pour cette saison.",
    plan: "Vous pouvez déjà la prévoir.",
    cover: "Déjà en place ? Couvrez-la d'un voile d'hivernage.",
  },
  de: {
    sow_outdoors: "säen", plant_out: "pflanzen", to: "bis", or: "oder",
    now: (what) => `Guter Zeitpunkt: Das kannst du jetzt ${what}.`,
    inside: (from) => `Jetzt nur drinnen vorziehen. Nach draußen geht es in deiner Region ab ${from}.`,
    inside_short: (from) => `Jetzt nur drinnen, draußen ab ${from}`,
    wait: (when) => `Jetzt ist nicht der beste Zeitpunkt. In deiner Region passt es so: ${when}.`,
    wait_short: (from) => `Besser ab ${from}`,
    tender: "Es ist jetzt zu kalt: Diese Pflanze verträgt keinen Frost.",
    half: (temp) => `Es ist jetzt zu kalt: Junge Pflanzen können erfrieren. Hier verträgt diese Pflanze bis etwa ${temp}.`,
    hardy: "Diese Pflanze verträgt Kälte, wächst jetzt aber kaum, weil der Boden zu kalt ist.",
    cool: "Es ist jetzt zu kühl, um gut zu wachsen.",
    hot: "Es ist jetzt zu heiß, um gut zu wachsen.",
    late: "Für diese Saison ist es zu spät.",
    plan: "Einplanen kannst du sie schon jetzt.",
    cover: "Steht sie schon? Dann decke sie mit Vlies ab.",
  },
};

const HOT_SUMMER = ["warm", "subtropical", "tropical"]; // here winter is the growing season
const WARMTH = { greenhouse: 3, cold_frame: 2 }; // °C warmer at night, see locations.py
const POT_LOSS = 5;
const RECENT = 45; // days in which a plant still counts as just put in the ground

const cycle = (month) => ((month - 1 + 12) % 12) + 1;
const monthName = (month, language) => new Intl.DateTimeFormat(language, { month: "long", timeZone: "UTC" }).format(Date.UTC(2027, month - 1, 1));

function ranges(months, t, language) {
  if (months.length > 11) return [1, 12].map((m) => monthName(m, language)).join(` ${t.to} `);
  return months.filter((m) => !months.includes(cycle(m - 1))).map((from) => {
    let end = from;
    while (months.includes(cycle(end + 1))) end = cycle(end + 1);
    return from === end ? monthName(from, language) : `${monthName(from, language)} ${t.to} ${monthName(end, language)}`;
  }).join(", ");
}

/**
 * Advice for a crop on a spot, or null when its calendar is unknown.
 *
 * months: the calendar for this region and spot; month: the current one; place: where the bed is;
 * zone: the climate region; planted: it is already in the ground; fahrenheit: show °F.
 * Returns {level: "now" | "inside" | "wait", cold, short, text}.
 */
export function seasonTip({ months, min_temp_c: lowest, month, place = "open", zone = "temperate", language = "en", planted = false, fahrenheit = false }) {
  const t = TEXTS[language] || TEXTS.en, lang = TEXTS[language] ? language : "en";
  const jobs = ["sow_outdoors", "plant_out"].filter((job) => months?.[job]?.length);
  if (!jobs.length) return null; // grown indoors, or nothing known
  const fits = jobs.filter((job) => months[job].includes(month));
  if (fits.length) return { level: "now", cold: false, short: "", text: t.now(fits.map((job) => t[job]).join(` ${t.or} `)) };

  const wait = Math.min(...jobs.flatMap((job) => months[job]).map((m) => (m - month + 12) % 12));
  const from = monthName(cycle(month + wait), lang);
  // Everything about cold and heat is reasoned for the north; in the south the year is half a year ahead.
  const season = zone.endsWith("_south") ? cycle(month + 6) : month, turned = HOT_SUMMER.includes(zone.replace("_south", ""));
  const cold = season >= 11 || season <= 3 || (season <= 5 && wait <= 2 && !turned);
  if (!planted && (months.sow_indoors || []).includes(month)) return { level: "inside", cold, short: t.inside_short(from), text: t.inside(from) };

  const parts = [t.wait(jobs.map((job) => `${t[job]} ${ranges(months[job], t, lang)}`).join(", "))];
  if (turned) {
    if (season >= 6 && season <= 9) parts.push(t.hot);
    else if (season === 12 || season <= 2) parts.push(t.cool);
  } else if (cold) {
    let limit = lowest ?? 1;
    if (place === "pot" && limit < 0) limit = Math.min(0, limit + POT_LOSS);
    if (limit <= 0) limit -= WARMTH[place] || 0;
    parts.push(limit > 0 ? t.tender : limit > -10 ? t.half(fahrenheit ? `${Math.round(limit * 1.8 + 32)} °F` : `${Math.round(limit)} °C`) : t.hardy);
  } else if (season >= 7 && wait >= 6) parts.push(t.late);
  parts.push(planted ? (cold && !turned ? t.cover : "") : t.plan);
  return { level: "wait", cold: cold && !turned, short: t.wait_short(from), text: parts.filter(Boolean).join(" ") };
}

/**
 * The same for a plant that is in the garden already: judged by the day it went into the ground,
 * and silent once it has been there for a while.
 */
export function plantTip({ start, today, ...plant }) {
  const age = start ? (Date.parse(today) - Date.parse(start)) / 864e5 : 0;
  if (age > RECENT) return null;
  const tip = seasonTip({ ...plant, planted: Boolean(start) && age >= 0, month: Number((start || today).slice(5, 7)) });
  return tip?.level === "now" ? null : tip;
}
