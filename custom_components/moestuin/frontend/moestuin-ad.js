/*
 * Harvestino: one quiet advertisement under the garden, only in the free version.
 *
 * <moestuin-ad>  asks the integration what to show; stays away with Plus, in an empty garden and without internet.
 *
 * The texts come from our own server (see plans.py): no scripts, pictures or cookies of others, nothing that moves.
 */

const TEXTS = {
  nl: { label: "Advertentie", plus: "Met Harvestino Plus is er geen reclame." },
  en: { label: "Advertisement", plus: "Harvestino Plus has no advertising." },
  fr: { label: "Publicité", plus: "Avec Harvestino Plus, il n'y a pas de publicité." },
  de: { label: "Anzeige", plus: "Mit Harvestino Plus gibt es keine Werbung." },
  it: { label: "Pubblicità", plus: "Con Harvestino Plus non c'è pubblicità." },
  pl: { label: "Reklama", plus: "W Harvestino Plus nie ma reklam." },
  pt: { label: "Publicidade", plus: "O Harvestino Plus não tem publicidade." },
  es: { label: "Publicidad", plus: "Harvestino Plus no tiene publicidad." },
  gl: { label: "Publicidade", plus: "Harvestino Plus non ten publicidade." },
};

const HOUR = 3600_000;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

class MoestuinAd extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    // Set before the element was defined? Then run it through the setter now.
    if (Object.prototype.hasOwnProperty.call(this, "context")) {
      const context = this.context;
      delete this.context;
      this.context = context;
    }
  }

  /** { hass, language, dark, garden }: garden is the entity id of the garden sensor. */
  set context(context) {
    const other = this._context?.language !== context.language || this._context?.dark !== context.dark;
    this._context = context;
    // The garden can get its first plant, and Plus can start or stop, while the page is open.
    const key = `${context.language} ${context.hass.states[context.garden]?.state}`;
    if (key !== this._key || Date.now() - this._asked > HOUR) {
      this._key = key;
      this._load();
    } else if (other) this._render();
  }

  async _load() {
    this._asked = Date.now();
    const key = this._key;
    let ad = null;
    try {
      ({ ad } = await this._context.hass.callWS({ type: "moestuin/ad" }));
    } catch (err) {
      console.debug("Harvestino: no advertisement", err);
    }
    if (key !== this._key) return;
    this._ad = ad;
    this._render();
  }

  _render() {
    const { language, dark } = this._context;
    const t = TEXTS[language] || TEXTS.en;
    const ad = this._ad;
    this.shadowRoot.innerHTML = ad ? `
      <style>
        aside {
          box-sizing: border-box; max-width: 760px; margin-top: 24px; padding: 14px 18px; border-radius: 16px; display: grid; gap: 6px;
          border: 1px solid ${dark ? "#4a4636" : "#d8cfb4"}; color: ${dark ? "#ece6d6" : "#33402f"}; font-size: 15px; line-height: 1.45;
        }
        small { font-size: 13px; color: ${dark ? "#b9b19b" : "#645d49"}; }
        a { color: inherit; font-weight: 700; justify-self: start; }
        a:focus-visible { outline: 3px solid #3f8f4a; outline-offset: 2px; }
      </style>
      <aside aria-label="${esc(t.label)}">
        <small>${esc(t.label)} · ${esc(ad.sponsor)}</small>
        <a href="${esc(ad.url)}" target="_blank" rel="noopener noreferrer sponsored">${esc(ad.title)}</a>
        <span>${esc(ad.text)}</span>
        <small>${esc(t.plus)}</small>
      </aside>` : "";
  }
}

if (!customElements.get("moestuin-ad")) customElements.define("moestuin-ad", MoestuinAd);
