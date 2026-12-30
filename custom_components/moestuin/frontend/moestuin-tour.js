/*
 * A short tour of a screen: it lights up one part at a time and says in a sentence or two what it is
 * for. Used by the Home Assistant app (texts in moestuin-tours.js) and by the website.
 *
 *   startTour({ steps: [{ find: () => Element | null, text }], language, dark })
 *
 * Steps whose part is not on the screen are left out. Resolves when the tour is closed.
 */

const TEXTS = {
  nl: { next: "Volgende", back: "Vorige", done: "Klaar", close: "Rondleiding sluiten", label: "Rondleiding", count: (i, n) => `${i} van ${n}` },
  en: { next: "Next", back: "Back", done: "Done", close: "Close the tour", label: "Tour", count: (i, n) => `${i} of ${n}` },
  fr: { next: "Suivant", back: "Précédent", done: "Terminé", close: "Fermer la visite", label: "Visite guidée", count: (i, n) => `${i} sur ${n}` },
  de: { next: "Weiter", back: "Zurück", done: "Fertig", close: "Rundgang schließen", label: "Rundgang", count: (i, n) => `${i} von ${n}` },
  it: { next: "Avanti", back: "Indietro", done: "Fatto", close: "Chiudi il tour", label: "Tour", count: (i, n) => `${i} di ${n}` },
  pl: { next: "Dalej", back: "Wstecz", done: "Gotowe", close: "Zamknij przewodnik", label: "Przewodnik", count: (i, n) => `${i} z ${n}` },
  pt: { next: "Seguinte", back: "Voltar", done: "Pronto", close: "Fechar a visita", label: "Visita guiada", count: (i, n) => `${i} de ${n}` },
  es: { next: "Siguiente", back: "Atrás", done: "Listo", close: "Cerrar la visita", label: "Visita guiada", count: (i, n) => `${i} de ${n}` },
  gl: { next: "Seguinte", back: "Atrás", done: "Listo", close: "Pechar a visita", label: "Visita guiada", count: (i, n) => `${i} de ${n}` },
};

const GAP = 10; // between the part and the text
const EDGE = 12; // between the text and the side of the window

let open = null;

const shown = (element) => {
  const box = element?.getBoundingClientRect();
  return Boolean(box && box.width && box.height);
};

class MoestuinTour extends HTMLElement {
  start({ steps, language, dark }) {
    this._t = TEXTS[language] || TEXTS.en;
    this._steps = steps;
    this._index = 0;
    this._before = document.activeElement;
    while (this._before?.shadowRoot?.activeElement) this._before = this._before.shadowRoot.activeElement;
    this.toggleAttribute("dark", Boolean(dark));
    this.attachShadow({ mode: "open" }).innerHTML = `<style>${STYLES}</style><div class="shade"></div><div class="light"></div>
      <div class="bubble" role="dialog" aria-modal="true" aria-label="${this._t.label}" aria-describedby="text">
        <button class="close" aria-label="${this._t.close}" title="${this._t.close}">×</button>
        <p id="text" aria-live="polite"></p>
        <div class="row"><span class="count"></span><button class="back">${this._t.back}</button><button class="next"></button></div>
      </div>`;
    this._part = (name) => this.shadowRoot.querySelector(`.${name}`);
    this._part("next").addEventListener("click", () => this._go(1));
    this._part("back").addEventListener("click", () => this._go(-1));
    this._part("close").addEventListener("click", () => this.close());
    this._key = (ev) => this._onKey(ev);
    this._place = () => this._draw();
    window.addEventListener("keydown", this._key, true);
    window.addEventListener("scroll", this._place, true);
    window.addEventListener("resize", this._place);
    // The screen under it can be drawn again at any time: keep up with it.
    this._timer = setInterval(this._place, 400);
    this._show();
    return new Promise((resolve) => (this._resolve = resolve));
  }

  _go(step) {
    if (this._index + step >= this._steps.length) return this.close();
    this._index = Math.max(0, this._index + step);
    this._show();
  }

  _show() {
    const last = this._index === this._steps.length - 1;
    this.shadowRoot.getElementById("text").textContent = this._steps[this._index].text;
    this._part("count").textContent = this._t.count(this._index + 1, this._steps.length);
    this._part("back").hidden = this._index === 0;
    this._part("next").textContent = last ? this._t.done : this._t.next;
    const target = this._steps[this._index].find();
    if (target) {
      const tall = target.getBoundingClientRect().height > innerHeight * 0.5;
      target.scrollIntoView({ block: tall ? "start" : "center", inline: "nearest" });
      // Below a bar that stays at the top of the page.
      if (tall) this._scroller(target)?.scrollBy(0, -80);
    }
    this._draw();
    this._part("next").focus({ preventScroll: true });
  }

  _scroller(element) {
    for (let node = element; node; node = node.assignedSlot || node.parentNode || node.host) {
      if (node instanceof Element && node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
    }
    return document.scrollingElement;
  }

  // Around the part, with the text on the side that has the most room.
  _draw() {
    const target = this._steps[this._index].find();
    const light = this._part("light");
    const bubble = this._part("bubble");
    const has = shown(target);
    light.hidden = !has;
    this._part("shade").classList.toggle("full", !has);
    const height = bubble.offsetHeight;
    const width = bubble.offsetWidth;
    if (!has) {
      Object.assign(bubble.style, { left: `${(innerWidth - width) / 2}px`, top: `${(innerHeight - height) / 2}px` });
      return;
    }
    const box = target.getBoundingClientRect();
    const [top, bottom] = [Math.max(box.top - 6, 4), Math.min(box.bottom + 6, innerHeight - 4)];
    const [left, right] = [Math.max(box.left - 6, 4), Math.min(box.right + 6, innerWidth - 4)];
    Object.assign(light.style, { left: `${left}px`, top: `${top}px`, width: `${Math.max(right - left, 0)}px`, height: `${Math.max(bottom - top, 0)}px` });
    const below = innerHeight - bottom;
    let y = below >= height + GAP + EDGE ? bottom + GAP : top >= height + GAP + EDGE ? top - GAP - height : innerHeight - height - EDGE;
    y = Math.min(Math.max(y, EDGE), innerHeight - height - EDGE);
    const x = Math.min(Math.max((left + right - width) / 2, EDGE), innerWidth - width - EDGE);
    Object.assign(bubble.style, { left: `${x}px`, top: `${y}px` });
  }

  _onKey(ev) {
    if (ev.key === "Tab") {
      const buttons = [...this.shadowRoot.querySelectorAll("button")].filter((b) => !b.hidden);
      const at = buttons.indexOf(this.shadowRoot.activeElement);
      buttons[(at + (ev.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
    } else if (ev.key === "Escape") this.close();
    else if (ev.key === "ArrowRight") this._go(1);
    else if (ev.key === "ArrowLeft") this._go(-1);
    else return;
    ev.preventDefault();
    ev.stopPropagation();
  }

  close() {
    if (open !== this) return;
    open = null;
    clearInterval(this._timer);
    window.removeEventListener("keydown", this._key, true);
    window.removeEventListener("scroll", this._place, true);
    window.removeEventListener("resize", this._place);
    this.remove();
    if (this._before?.isConnected) this._before.focus({ preventScroll: true });
    this._resolve();
  }
}

const STYLES = `
  :host { position: fixed; inset: 0; z-index: 9999; font-family: inherit; --surface: #fff; --text: #263022; --muted: #626d59; --accent: #2f6f38; --on-accent: #fff; }
  :host([dark]) { --surface: #2f3427; --text: #eef0e4; --muted: #aab39b; --accent: #a5dc97; --on-accent: #1c2a18; }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  .shade { position: absolute; inset: 0; }
  .shade.full { background: rgba(20,26,16,0.55); }
  .light { position: absolute; border-radius: 16px; box-shadow: 0 0 0 200vmax rgba(20,26,16,0.55); outline: 3px solid #fff; pointer-events: none; }
  .bubble { position: absolute; width: min(360px, calc(100vw - 24px)); background: var(--surface); color: var(--text); border-radius: 18px; padding: 16px 18px 14px; box-shadow: 0 10px 34px rgba(0,0,0,0.3); }
  p { margin: 0; padding-right: 34px; font-size: 1rem; line-height: 1.5; }
  .row { display: flex; align-items: center; gap: 6px; margin-top: 12px; }
  .count { margin-right: auto; color: var(--muted); font-size: 0.9rem; }
  button { font: inherit; font-weight: 700; color: var(--accent); background: none; border: none; border-radius: 999px; min-height: 44px; padding: 0 16px; cursor: pointer; }
  .next { background: var(--accent); color: var(--on-accent); }
  .close:focus-visible { outline-offset: -6px; }
  .close { position: absolute; top: 4px; right: 4px; width: 44px; padding: 0; font-size: 1.5rem; font-weight: 400; color: var(--muted); }
  :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
`;

if (!customElements.get("moestuin-tour")) customElements.define("moestuin-tour", MoestuinTour);

export function startTour({ steps, language, dark }) {
  open?.close();
  const here = steps.filter((step) => shown(step.find()));
  if (!here.length) return Promise.resolve();
  open = document.createElement("moestuin-tour");
  document.body.appendChild(open);
  return open.start({ steps: here, language, dark });
}
