// Dates and numbers in Galician. Chrome and the Home Assistant app do not know that language and write "M06"
// and a decimal point. There we format in Spanish, which looks the same, and put the Galician names in.

const missing = (locale) => /^gl\b/.test(locale || "") && !Intl.DateTimeFormat.supportedLocalesOf("gl").length;

const NAMES = {
  enero: "xaneiro", febrero: "febreiro", mayo: "maio", junio: "xuño", julio: "xullo", septiembre: "setembro", octubre: "outubro",
  noviembre: "novembro", diciembre: "decembro", ene: "xan", may: "maio", jun: "xuño", jul: "xul", sept: "set", oct: "out", dic: "dec",
  lunes: "luns", "miércoles": "mércores", jueves: "xoves", viernes: "venres", "mié": "mér", jue: "xov", vie: "ven", lun: "lun", y: "e",
  E: "X", J: "X", // the first letter of January, June and July, in a row of months
};

/** The language to ask the browser for. */
export const localeFor = (locale) => (missing(locale) ? "es" : locale);

/** A date or list the browser wrote in `localeFor(locale)`, in the words of the language itself. */
export const inWords = (text, locale) => (missing(locale) ? text.replace(/\p{L}+/gu, (word) => NAMES[word] ?? word) : text);
