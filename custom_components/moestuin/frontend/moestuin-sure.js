/**
 * Asks before something is deleted. Shared by Home Assistant and the website.
 *   await sure({ language, name, dark?, bed? })   true when the user chose to delete
 * It is a window of its own, so a screen that is drawn again meanwhile does not close the question.
 */

const TEXT = {
  nl: { remove: "Verwijderen", ask: (n) => `${n} verwijderen?`, this: "Dit verwijderen?", yes: "Ja, verwijderen", no: "Annuleren", bed: "De planten in dit bed blijven in je tuin staan." },
  en: { remove: "Delete", ask: (n) => `Delete ${n}?`, this: "Delete this?", yes: "Yes, delete", no: "Cancel", bed: "The plants in this bed stay in your garden." },
  fr: { remove: "Supprimer", ask: (n) => `Supprimer ${n} ?`, this: "Supprimer ceci ?", yes: "Oui, supprimer", no: "Annuler", bed: "Les plantes de cette planche restent dans votre potager." },
  de: { remove: "Löschen", ask: (n) => `${n} löschen?`, this: "Das löschen?", yes: "Ja, löschen", no: "Abbrechen", bed: "Die Pflanzen in diesem Beet bleiben in deinem Garten." },
  it: { remove: "Elimina", ask: (n) => `Eliminare ${n}?`, this: "Eliminare questo?", yes: "Sì, elimina", no: "Annulla", bed: "Le piante di questa aiuola restano nel tuo orto." },
  pl: { remove: "Usuń", ask: (n) => `Usunąć: ${n}?`, this: "Usunąć to?", yes: "Tak, usuń", no: "Anuluj", bed: "Rośliny z tej grządki zostaną w ogrodzie." },
  pt: { remove: "Eliminar", ask: (n) => `Eliminar ${n}?`, this: "Eliminar isto?", yes: "Sim, eliminar", no: "Cancelar", bed: "As plantas deste canteiro ficam na sua horta." },
  es: { remove: "Eliminar", ask: (n) => `¿Eliminar ${n}?`, this: "¿Eliminar esto?", yes: "Sí, eliminar", no: "Cancelar", bed: "Las plantas de este bancal se quedan en tu huerto." },
  gl: { remove: "Eliminar", ask: (n) => `Eliminar ${n}?`, this: "Eliminar isto?", yes: "Si, eliminar", no: "Cancelar", bed: "As plantas deste bancal quedan na túa horta." },
};
const STYLE = `
  dialog { box-sizing: border-box; width: min(360px, calc(100vw - 32px)); margin: auto; padding: 20px; border: 0; border-radius: 18px; background: #fff; color: #14291f; font: inherit; font-size: 1rem; line-height: 1.45; box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35); }
  dialog::backdrop { background: rgba(10, 33, 24, 0.6); }
  h2 { margin: 0; font-size: 1.15rem; line-height: 1.3; overflow-wrap: anywhere; }
  p { margin: 8px 0 0; }
  div { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 20px; }
  button { min-height: 44px; padding: 0 18px; border: 1px solid #b9c7b4; border-radius: 99px; background: none; color: inherit; font: inherit; font-weight: 700; cursor: pointer; }
  button:focus-visible { outline: 3px solid #7cc36d; outline-offset: 2px; }
  #yes { border-color: #b3271a; background: #b3271a; color: #fff; }
  .dark { background: #1c2b22; color: #eaf3e6; }
  .dark button { border-color: #4b6353; }`;

const words = (language) => TEXT[language] || TEXT.en;
export const deleteWord = (language) => words(language).remove;

/** The first line of a note or task, in quotation marks and not too long. Empty for a note with only a photo. */
export const quoted = (text) => {
  const line = (text || "").trim().split("\n")[0];
  return line && `“${line.length > 60 ? `${line.slice(0, 57)}…` : line}”`;
};

const isDark = () => {
  const own = document.documentElement.dataset.theme;
  return own ? own === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
};

export function sure({ language, name, dark = isDark(), bed = false }) {
  const t = words(language), host = document.createElement("div"), root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>${STYLE}</style><dialog aria-labelledby="ask" class="${dark ? "dark" : ""}"><h2 id="ask"></h2><p></p><div><button id="no" autofocus></button><button id="yes"></button></div></dialog>`;
  const at = (id) => root.querySelector(id), dialog = at("dialog"), before = document.activeElement;
  at("h2").textContent = name ? t.ask(name) : t.this;
  if (bed) at("p").textContent = t.bed;
  else at("p").remove();
  at("#no").textContent = t.no;
  at("#yes").textContent = t.yes;
  document.body.append(host);
  return new Promise((done) => {
    at("#no").addEventListener("click", () => dialog.close());
    at("#yes").addEventListener("click", () => dialog.close("yes"));
    dialog.addEventListener("click", (ev) => { if (ev.target === dialog && ev.detail) { const r = dialog.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) dialog.close(); } });
    dialog.addEventListener("close", () => { host.remove(); before?.isConnected && before.focus?.({ preventScroll: true }); done(dialog.returnValue === "yes"); });
    dialog.showModal();
  });
}
