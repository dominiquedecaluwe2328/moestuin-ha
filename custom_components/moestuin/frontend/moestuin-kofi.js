/*
 * Harvestino: quiet buttons to support the maker on Ko-fi and Buy Me a Coffee, icons to YouTube and Instagram,
 * and a button to report a problem, at the bottom of the sidebar app.
 *
 * <moestuin-kofi>  plain links. Not the widgets of those sites: they would run a script of someone else inside
 *                  Home Assistant, with access to everything the user can see and control there.
 */

const TEXTS = {
  nl: { text: "Harvestino is gratis te gebruiken. Een kleine bijdrage helpt om het verder te maken.", button: "Steun mij op Ko-fi", report: "Probleem melden" },
  en: { text: "Harvestino is free to use. A small contribution helps to keep building it.", button: "Support me on Ko-fi", report: "Report a problem" },
  fr: { text: "Harvestino est gratuit. Une petite contribution aide à le faire évoluer.", button: "Soutenez-moi sur Ko-fi", report: "Signaler un problème" },
  de: { text: "Harvestino ist kostenlos. Ein kleiner Beitrag hilft, es weiterzuentwickeln.", button: "Unterstütze mich auf Ko-fi", report: "Problem melden" },
  it: { text: "Harvestino è gratuito. Un piccolo contributo aiuta a farlo crescere.", button: "Sostienimi su Ko-fi", report: "Segnala un problema" },
  pl: { text: "Harvestino jest bezpłatne. Drobne wsparcie pomaga je dalej rozwijać.", button: "Wesprzyj mnie na Ko-fi", report: "Zgłoś problem" },
  pt: { text: "O Harvestino é gratuito. Uma pequena contribuição ajuda a continuar a desenvolvê-lo.", button: "Apoie-me no Ko-fi", report: "Comunicar um problema" },
  es: { text: "Harvestino es gratis. Una pequeña aportación ayuda a seguir desarrollándolo.", button: "Apóyame en Ko-fi", report: "Informar de un problema" },
  gl: { text: "Harvestino é de balde. Unha pequena achega axuda a seguir desenvolvéndoo.", button: "Apóiame en Ko-fi", report: "Informar dun problema" },
};

const KOFI_URL = "https://ko-fi.com/harvestinoapp";
const COFFEE_URL = "https://buymeacoffee.com/harvestino.app";
const SOCIAL = [
  { name: "YouTube", url: "https://www.youtube.com/@harvestinoapp", icon: "mdi:youtube" },
  { name: "Instagram", url: "https://www.instagram.com/harvestino.app", icon: "mdi:instagram" },
];

class MoestuinKofi extends HTMLElement {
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

  /** { language, dark } */
  set context({ language, dark }) {
    const key = `${language} ${dark}`;
    if (key === this._key) return;
    this._key = key;
    const t = TEXTS[language] || TEXTS.en;
    this.shadowRoot.innerHTML = `
      <style>
        aside { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 20px; margin-top: 24px; font-size: 15px; line-height: 1.45; color: ${dark ? "#ece6d6" : "#33402f"}; }
        a {
          display: inline-flex; align-items: center; gap: 8px; min-height: 44px; box-sizing: border-box; padding: 8px 18px;
          border-radius: 999px; background: #5bc0de; color: #323842; font-weight: 700; text-decoration: none;
        }
        .coffee { background: #ffdd00; color: #1a1a1a; }
        .social { display: inline-flex; gap: 10px; }
        .social a { width: 44px; padding: 0; justify-content: center; background: ${dark ? "#ffffff1f" : "#33402f1a"}; color: inherit; }
        button {
          display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 6px; border: none; background: none;
          color: inherit; font: inherit; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; cursor: pointer;
        }
        a:hover { filter: brightness(1.06); }
        a:focus-visible, button:focus-visible { outline: 3px solid #3f8f4a; outline-offset: 2px; }
      </style>
      <aside aria-label="Ko-fi, Buy Me a Coffee, YouTube, Instagram">
        <span>${t.text}</span>
        <a href="${KOFI_URL}" target="_blank" rel="noopener noreferrer"><ha-icon icon="mdi:coffee-outline"></ha-icon>${t.button}</a>
        <a class="coffee" href="${COFFEE_URL}" target="_blank" rel="noopener noreferrer"><ha-icon icon="mdi:coffee"></ha-icon>Buy Me a Coffee</a>
        <span class="social">${SOCIAL.map(({ name, url, icon }) => `<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${name}" title="${name}"><ha-icon icon="${icon}"></ha-icon></a>`).join("")}</span>
        <button><ha-icon icon="mdi:message-alert-outline"></ha-icon>${t.report}</button>
      </aside>`;
    // The panel opens the contact form.
    this.shadowRoot.querySelector("button").addEventListener("click", () => this.dispatchEvent(new CustomEvent("moestuin-report", { bubbles: true, composed: true })));
  }
}

if (!customElements.get("moestuin-kofi")) customElements.define("moestuin-kofi", MoestuinKofi);
