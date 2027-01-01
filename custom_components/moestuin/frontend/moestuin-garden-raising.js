/*
 * Harvestino sowing indoors: what to sow now, trays to draw crops in, and the sowing calendar.
 * Shared by Home Assistant (moestuin-card.js) and the website. The host gives a context with the facts and
 * the actions; the rules are in moestuin-garden-raising-rules.js, the words in moestuin-garden-raising-words.js.
 */

import { about, ahead, cameUp, doubts, germination, hotMonths, lanes, monthOf, occupied, outMonths, outlook, perCell, plus, search, stage, suggestions, timeline, waiting } from "./moestuin-garden-raising-rules.js";
import { wordsOf } from "./moestuin-garden-raising-words.js";
import { inWords, localeFor } from "./moestuin-garden-words.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const SIZES = [[4, 3], [6, 4], [10, 4], [12, 7]];
const MAX_SIDE = 20;
const FEW = 12;
const LANES = ["sow", "grow", "harden", "out"];

// What is in a cell: seeds, a seedling or the crop itself.
const SEEDS = `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="#f3dfa9" stroke="#6b4a2a" stroke-width="1.2"><ellipse cx="14" cy="23" rx="3.4" ry="2.3" transform="rotate(-25 14 23)"/><ellipse cx="25" cy="18" rx="3.4" ry="2.3" transform="rotate(20 25 18)"/><ellipse cx="23" cy="28" rx="3.4" ry="2.3"/></g></svg>`;
const SPROUT = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 33V19" stroke="#8fc46a" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M20 20C9 21 7 13 7 10c8-1 13 3 13 10Z" fill="#8fc46a"/><path d="M20 20c11 1 13-7 13-10-8-1-13 3-13 10Z" fill="#a9d884"/></svg>`;

const STYLES = `
  :host { --surface: #fffdf6; --inner: #f4f1e4; --text: #263022; --muted: #5d6854; --green: #2f6f38; --soft: #e3f2d9; --line: #d9dfcb; --good: #dcf1d6; --good-text: #28602f; --warn: #fdf0c8; --warn-text: #5c4400; --pot: #7a5537; --pot-edge: #5d3f27; --tray: #3c423a; --sow: #e07a3f; --grow: #c5dfae; --harden: #7fb2dc; --out: #3f9a4a; display: block; color: var(--text); font: 400 1rem/1.5 inherit; font-family: inherit; }
  :host([dark]) { --surface: #23281d; --inner: #2d3425; --text: #eef0e4; --muted: #b3bca5; --green: #a5dc97; --soft: #34432b; --line: #46523b; --good: #2c4a2a; --good-text: #c4ecba; --warn: #4a3f1c; --warn-text: #f6dfa0; --tray: #171a15; --grow: #5d7a4b; --harden: #4f83ad; --out: #4fae5a; }
  * { box-sizing: border-box; }
  section { background: var(--surface); border: 1px solid var(--line); border-radius: 20px; padding: 16px 18px; margin-bottom: 14px; display: grid; gap: 12px; }
  h2, h3, h4, p, ul, ol, dl, dd { margin: 0; }
  h2 { font-size: 1.35rem; line-height: 1.25; }
  h3 { font-size: 1.12rem; line-height: 1.3; }
  h4 { font-size: 1rem; }
  ul, ol { padding: 0; list-style: none; }
  .mut { color: var(--muted); font-size: .92rem; }
  button, input, select { font: inherit; color: inherit; }
  button { font-weight: 700; color: var(--green); background: var(--soft); border: 0; border-radius: 999px; padding: 8px 16px; min-height: 44px; cursor: pointer; }
  button.main, button[aria-pressed="true"]:not(.cell) { background: #2f6f38; color: #fff; }
  button.plain { background: none; text-decoration: underline; text-underline-offset: 3px; padding-inline: 8px; }
  button:disabled { opacity: .55; cursor: default; }
  :focus-visible { outline: 3px solid #e0a92b; outline-offset: 2px; }
  input, select { background: var(--inner); border: 1px solid var(--line); border-radius: 12px; padding: 8px 12px; min-height: 44px; max-width: 100%; }
  label { display: grid; gap: 4px; font-weight: 700; font-size: .95rem; }
  label small { font-weight: 400; color: var(--muted); }
  .row { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: center; }
  .row.end { align-items: end; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chips button { display: inline-flex; align-items: center; gap: 7px; padding: 4px 14px 4px 8px; text-align: start; line-height: 1.25; }
  .chips img { width: 30px; height: 30px; flex: none; }
  .chips small { font-weight: 400; display: block; }
  .chips .quiet { background: var(--inner); color: var(--text); font-weight: 600; }
  #doubts { display: grid; gap: 8px; } #doubts:empty, #early:empty { display: none; }
  .msg { border-radius: 14px; padding: 10px 14px; }
  .warn { background: var(--warn); color: var(--warn-text); }
  .panel { background: var(--inner); border-radius: 16px; padding: 14px; display: grid; gap: 12px; }
  .panel input, .panel select { background: var(--surface); }
  .panel .quiet { background: var(--surface); }
  .work { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 16px; align-items: start; }
  .scroll { overflow-x: auto; padding: 4px; margin: -4px; }
  .tray { display: grid; grid-template-columns: repeat(var(--columns), minmax(var(--least, 26px), 1fr)); gap: 5px; background: var(--tray); padding: 10px; border-radius: 14px; max-width: calc(var(--columns) * 84px); user-select: none; -webkit-user-select: none; }
  .tray.pen { touch-action: pan-y; }
  .cell { position: relative; display: grid; place-items: center; aspect-ratio: 1; min-height: 0; padding: 0; border-radius: 22%; background: radial-gradient(circle at 50% 38%, var(--pot), var(--pot-edge)); box-shadow: inset 0 2px 5px rgba(0,0,0,.45); overflow: hidden; }
  .cell:focus-visible { z-index: 1; }
  .cell img { width: 82%; height: 82%; object-fit: contain; pointer-events: none; }
  .cell svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .cell.seeds img { width: 46%; height: 46%; position: absolute; right: 3%; top: 3%; }
  .cell.up img { width: 46%; height: 46%; position: absolute; right: 3%; top: 3%; }
  .cell.planned img { opacity: .6; }
  .cell.draft { background: radial-gradient(circle at 50% 38%, #6fae5f, #3a7a3f); }
  .cell.mine { box-shadow: 0 0 0 3px #f2c14e; }
  .cell.empty::after { content: "×"; position: absolute; inset: 0; display: grid; place-items: center; color: #ffd9cf; font-size: 1.5rem; line-height: 1; background: rgba(50,25,15,.55); }
  .cell.stay::after { content: ""; position: absolute; inset: 0; background: rgba(40,44,36,.72); }
  .sowings { display: grid; gap: 8px; }
  .sowings button { width: 100%; display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 0 10px; align-items: center; text-align: start; border-radius: 14px; padding: 6px 12px 6px 8px; background: var(--inner); color: var(--text); font-weight: 400; line-height: 1.35; }
  .sowings img { width: 40px; height: 40px; }
  .sowings small { display: block; color: var(--muted); }
  .sowings button[aria-pressed="true"] small { color: inherit; }
  .who { display: flex; align-items: center; gap: 10px; }
  .who img { width: 44px; height: 44px; flex: none; }
  .who > :nth-child(2) { flex: 1; min-width: 0; }
  .tag { display: inline-block; border-radius: 999px; padding: 1px 10px; font-size: .86rem; font-weight: 700; background: var(--good); color: var(--good-text); }
  dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); gap: 10px 20px; }
  dt { font-weight: 700; color: var(--green); font-size: .92rem; }
  dd { font-size: .95rem; }
  .cal { display: grid; gap: 2px; }
  .line { display: grid; grid-template-columns: minmax(112px, 190px) minmax(0, 1fr); gap: 8px; align-items: center; }
  .line > button { min-height: 44px; width: 100%; display: flex; align-items: center; gap: 8px; text-align: start; padding: 2px 8px 2px 4px; border-radius: 12px; background: none; color: var(--text); font-weight: 600; line-height: 1.2; font-size: .95rem; }
  .line > button:hover, .line > button[aria-expanded="true"] { background: var(--soft); }
  .line > button span { min-width: 0; overflow-wrap: anywhere; }
  .line img { width: 32px; height: 32px; flex: none; }
  .year { position: relative; display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); height: 28px; border-radius: 8px; background: repeating-linear-gradient(90deg, var(--inner) 0 calc(100%/12 - 1px), var(--line) calc(100%/12 - 1px) calc(100%/12)); overflow: hidden; }
  .year i { height: 11px; align-self: start; margin-top: 2px; }
  .year i.b { align-self: end; margin: 0 0 2px; }
  .year .sow, .key .sow { background: var(--sow); } .year .grow, .key .grow { background: var(--grow); } .year .harden, .key .harden { background: var(--harden); } .year .out, .key .out { background: var(--out); }
  .year .hot, .key .hot { background-image: repeating-linear-gradient(135deg, transparent 0 3px, rgba(140,20,0,.75) 3px 5px); }
  .year .s { border-start-start-radius: 6px; border-end-start-radius: 6px; } .year .e { border-start-end-radius: 6px; border-end-end-radius: 6px; }
  .today { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--text); opacity: .75; }
  .months { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); text-align: center; font-size: .82rem; color: var(--muted); }
  .months b { color: var(--text); }
  .key { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: .9rem; }
  .key span { display: inline-flex; align-items: center; gap: 6px; }
  .key i { width: 22px; height: 11px; border-radius: 4px; }
  .detail { margin: 4px 0 10px; }
  .how { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 14px 22px; counter-reset: how; }
  .how li { counter-increment: how; display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 2px 10px; align-content: start; grid-template-rows: auto 1fr; }
  .how li::before { content: counter(how); grid-row: span 2; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: #2f6f38; color: #fff; font-weight: 700; }
  .how p { font-size: .95rem; grid-column: 2; }
  @media (max-width: 760px) { .work { grid-template-columns: minmax(0, 1fr); } section { padding: 14px 12px; } .line { grid-template-columns: 124px minmax(0, 1fr); gap: 4px; } .line > button { font-size: .88rem; gap: 4px; padding-inline: 2px; hyphens: auto; } .line img { width: 24px; height: 24px; } .tray { padding: 7px; gap: 3px; } }
  @media (forced-colors: active) { .year i, .key i { forced-color-adjust: none; } }
`;

export class MoestuinGardenRaising extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `<style>${STYLES}</style><div id="all"></div>`;
    Object.assign(this, { _facts: null, _state: "loading", _tray: null, _form: null, _pen: null, _draft: new Set(), _sowing: null, _mode: null, _marks: new Set(), _filter: "common", _query: "", _calQuery: "", _open: null, _all: false, _busy: false, _error: null, _date: null, _bed: undefined, _sure: null });
    const root = this.shadowRoot;
    root.addEventListener("click", (ev) => this._click(ev));
    root.addEventListener("input", (ev) => this._input(ev));
    root.addEventListener("change", (ev) => this._input(ev));
    root.addEventListener("submit", (ev) => { ev.preventDefault(); this._submit(ev.target); });
    root.addEventListener("pointerdown", (ev) => this._down(ev));
    root.addEventListener("pointermove", (ev) => this._drag(ev));
    for (const end of ["pointerup", "pointercancel"]) root.addEventListener(end, (ev) => this._up(ev));
  }

  /** `version` is anything that changes when the garden does; then the facts are loaded again. */
  set context(context) {
    const before = this._context;
    this._context = context;
    this.toggleAttribute("dark", Boolean(context.dark));
    this.lang = context.language; // to break long words in the right place
    if (before?.language !== context.language) this._t = wordsOf(context.language);
    if (!before || before.version !== context.version || before.language !== context.language) this._load();
    else if (before.look !== context.look || before.fahrenheit !== context.fahrenheit) this._render();
  }

  async _load() {
    const round = (this._round = (this._round ?? 0) + 1);
    if (!this._facts) this._render();
    try {
      const facts = await this._context.load();
      if (round !== this._round) return;
      this._facts = facts;
      this._crops = new Map(facts.crops.map((crop) => [crop.id, crop]));
      this._state = "ready";
    } catch (err) {
      if (round !== this._round) return;
      console.error("Harvestino: could not load sowing indoors", err);
      if (!this._facts) this._state = "failed";
    }
    this._render();
  }

  // ---------- words ----------

  _format(iso, options) { return inWords(new Intl.DateTimeFormat(localeFor(this._context.language), { timeZone: "UTC", ...options }).format(new Date(`${iso}T00:00:00Z`)), this._context.language); }
  _day(iso) { return this._format(iso, { day: "numeric", month: "long", ...(iso.slice(0, 4) === this._facts.today.slice(0, 4) ? {} : { year: "numeric" }) }); }
  _month(month, style = "long") { return this._format(`2027-${String(month).padStart(2, "0")}-01`, { month: style }); }
  _degrees(c) { return this._context.fahrenheit ? `${Math.round(c * 1.8 + 32)} °F` : `${c} °C`; }
  _best(info) { const [a, b] = info.best; return this._context.fahrenheit ? `${Math.round(a * 1.8 + 32)}–${Math.round(b * 1.8 + 32)} °F` : `${a}–${b} °C`; }
  _range(months) {
    return months.filter((m) => !months.includes(((m + 10) % 12) + 1)).map((first) => {
      let last = first;
      while (months.includes((last % 12) + 1) && last % 12 + 1 !== first) last = (last % 12) + 1;
      return first === last ? this._month(first) : this._t.through({ a: this._month(first), b: this._month(last) });
    }).join(", ");
  }
  _img(crop_id, icon) { const src = this._context.icon({ crop_id, icon }); return src ? `<img src="${esc(src)}" alt="" loading="lazy">` : ""; }

  // ---------- drawing the page ----------

  _render() {
    const box = this.shadowRoot.querySelector("#all"), t = this._t;
    if (!this._facts) {
      box.innerHTML = this._state === "failed" ? `<section><p role="alert">${esc(t.failed)}</p><div class="row"><button data-retry>${esc(t.retry)}</button></div></section>` : `<section><p>${esc(t.loading)}</p></section>`;
      return;
    }
    this._settle();
    // Redrawing must not take away the place on the screen, or what somebody is typing.
    const active = this.shadowRoot.activeElement, key = active?.dataset.k, at = active?.type === "search" ? active.selectionStart : null, left = box.querySelector(".scroll")?.scrollLeft ?? 0;
    box.innerHTML = `${this._nowPart()}${this._traysPart()}${this._calendarPart()}${this._howPart()}`;
    const scroll = box.querySelector(".scroll");
    if (scroll) scroll.scrollLeft = left;
    const again = key && box.querySelector(`[data-k="${CSS.escape(key)}"]`);
    if (again) { again.focus({ preventScroll: true }); if (at != null) again.setSelectionRange(at, at); }
  }

  // What was chosen may be gone since the last time.
  _settle() {
    const { trays, plants } = this._facts;
    if (!trays.some((tray) => tray.id === this._tray)) this._tray = trays[0]?.id ?? null;
    if (this._sowing && !plants.some((p) => p.id === this._sowing && p.tray?.id === this._tray)) this._sowing = this._mode = null;
    const taken = occupied(this._facts, this._tray);
    this._draft = new Set([...this._draft].filter((cell) => !taken.has(cell)));
    if (this._context.look) this._pen = this._form = this._mode = null;
  }

  _nowPart() {
    const t = this._t, facts = this._facts, lists = suggestions(facts), month = this._month(monthOf(facts.today)), look = this._context.look;
    const shown = this._all ? lists.now : lists.now.slice(0, FEW), tag = look ? "data-open" : "data-pen";
    const chip = ({ crop, month: m }, attr, quiet, extra) => `<li><button ${quiet ? 'class="quiet"' : ""} ${attr}="${esc(crop.id)}">${this._img(crop.id, crop.icon)}<span>${esc(crop.name)}${extra ? `<small>${esc(extra(m))}</small>` : ""}</span></button></li>`;
    const soon = lists.soon.filter(({ crop }) => crop.common || facts.plants.some((p) => p.crop_id === crop.id)).slice(0, 10), hot = lists.hot.filter(({ crop }) => crop.common).slice(0, 10);
    return `<section aria-labelledby="h-now"><div><h2>${esc(t.title)}</h2><p class="mut">${esc(t.intro)}</p></div>
      <h3 id="h-now">${esc(t.now_title)}</h3>${lists.now.length ? `<p>${esc(t.now_hint({ month }))}</p><ul class="chips" id="now">${shown.map((item) => chip(item, tag)).join("")}</ul>` : `<p>${esc(t.now_none({ month }))}</p>`}
      ${lists.now.length > FEW ? `<div class="row"><button class="plain" data-all data-k="all">${esc(this._all ? t.less : t.more({ n: lists.now.length }))}</button></div>` : ""}
      ${hot.length ? `<h4>${esc(t.hot_now)}</h4><p class="mut">${esc(t.hot_hint)}</p><ul class="chips">${hot.map((item) => chip(item, "data-open", true, (m) => t.from({ month: this._month(m) }))).join("")}</ul>` : ""}
      ${soon.length ? `<h4>${esc(t.soon)}</h4><ul class="chips" id="soon">${soon.map((item) => chip(item, "data-open", true, (m) => t.from({ month: this._month(m) }))).join("")}</ul>` : ""}</section>`;
  }

  _traysPart() {
    const t = this._t, { trays } = this._facts, look = this._context.look, tray = trays.find((item) => item.id === this._tray);
    const tabs = trays.length ? `<div class="row" role="group" aria-label="${esc(t.trays)}">${trays.map((item) => `<button data-tray="${esc(item.id)}" data-k="tray-${esc(item.id)}" aria-pressed="${item.id === this._tray}">${esc(item.name)}</button>`).join("")}${look ? "" : `<button data-new data-k="new">+ ${esc(t.new_tray)}</button>`}</div>` : `<p>${esc(look ? t.no_trays_look : t.no_trays)}</p>`;
    const form = this._form || (!trays.length && !look) ? this._trayForm() : "";
    return `<section id="trays" aria-labelledby="h-trays"><h3 id="h-trays">${esc(t.trays)}</h3>${this._error ? `<p class="msg warn" role="alert">${esc(this._error)}</p>` : ""}${tabs}${form}${tray && !this._form ? this._trayView(tray) : ""}</section>`;
  }

  _trayForm() {
    const t = this._t, facts = this._facts, old = this._form?.id ? facts.trays.find((item) => item.id === this._form.id) : null;
    const form = (this._form ??= { fresh: true, name: t.tray({ n: facts.trays.length + 1 }), columns: 6, rows: 4, temperature: null }), fixed = old && occupied(facts, old.id).size > 0;
    const shown = form.temperature == null ? "" : this._context.fahrenheit ? Math.round(form.temperature * 1.8 + 32) : form.temperature, preset = SIZES.some(([c, r]) => c === form.columns && r === form.rows);
    return `<form class="panel" id="tray-form"><h4>${esc(old ? t.edit_tray : t.new_tray)}</h4>
      <label>${esc(t.name)}<input name="name" data-k="f-name" maxlength="60" required value="${esc(form.name)}"></label>
      ${fixed ? `<p class="mut">${esc(t.size_fixed)}</p>` : `<div role="group" aria-label="${esc(t.size)}" class="row">${SIZES.map(([c, r]) => `<button type="button" class="${c === form.columns && r === form.rows ? "" : "quiet"}" data-size="${c},${r}" data-k="size-${c}" aria-pressed="${c === form.columns && r === form.rows}">${c} × ${r}</button>`).join("")}</div>
      <div class="row end"><label>${esc(t.across)}<input name="columns" data-k="f-columns" type="number" inputmode="numeric" min="1" max="${MAX_SIDE}" required value="${form.columns}"></label><label>${esc(t.down)}<input name="rows" data-k="f-rows" type="number" inputmode="numeric" min="1" max="${MAX_SIDE}" required value="${form.rows}"></label></div>`}
      <label>${esc(t.temperature({ unit: this._context.fahrenheit ? "°F" : "°C" }))}<small>${esc(t.optional)}</small><input name="temperature" data-k="f-temperature" type="number" inputmode="numeric" min="${this._context.fahrenheit ? 32 : 0}" max="${this._context.fahrenheit ? 113 : 45}" value="${shown}"></label>
      <div class="row"><button class="main" ${this._busy ? "disabled" : ""}>${esc(t.save)}</button>${facts.trays.length ? `<button type="button" data-cancel>${esc(t.cancel)}</button>` : ""}${old ? `<button type="button" class="plain" data-sure="tray">${esc(t.remove_tray)}</button>` : ""}</div>
      ${old && this._sure === "tray" ? `<div class="msg warn" role="alert"><p>${esc(t.sure_tray)}</p><div class="row"><button type="button" data-remove-tray>${esc(t.yes_remove)}</button><button type="button" data-sure="">${esc(t.cancel)}</button></div></div>` : ""}</form>`;
  }

  _trayView(tray) {
    const t = this._t, facts = this._facts, look = this._context.look, taken = occupied(facts, tray.id), total = tray.columns * tray.rows;
    const cells = Array.from({ length: total }, (_, i) => {
      const plant = taken.get(i), draft = this._draft.has(i), crop = plant && this._crops.get(plant.crop_id);
      const where = t.cell({ row: Math.floor(i / tray.columns) + 1, column: (i % tray.columns) + 1 }), name = plant ? plant.name : draft ? this._pen?.name : t.free;
      const how = plant ? (crop ? stage(facts, crop, plant) : "up") : "", marked = plant && plant.id === this._sowing && this._mode && this._marks.has(i), gone = plant && (this._mode === "check" && plant.id === this._sowing ? marked : plant.tray.empty.includes(i));
      const inside = draft ? this._img(this._pen?.crop_id, this._pen?.icon) : !plant ? "" : gone ? "" : how === "seeds" || how === "planned" ? SEEDS + this._img(plant.crop_id, plant.icon) : how === "up" ? SPROUT + this._img(plant.crop_id, plant.icon) : this._img(plant.crop_id, plant.icon);
      const classes = ["cell", how, draft && "draft", plant && plant.id === this._sowing && "mine", gone && "empty", marked && this._mode === "move" && "stay"].filter(Boolean).join(" ");
      return `<button type="button" class="${classes}" data-cell="${i}" data-k="cell-${i}" title="${esc(name)}" aria-label="${esc(`${where}: ${name}${gone ? `, ${t.not_up}` : ""}`)}" aria-pressed="${draft || Boolean(marked) || Boolean(plant && plant.id === this._sowing && !this._mode)}">${inside}</button>`;
    }).join("");
    const sowings = [...new Set(taken.values())];
    return `<div class="row"><p>${esc(t.free_cells({ n: total - taken.size, total }))}${tray.temperature == null ? "" : ` · ${esc(this._degrees(tray.temperature))}`}</p>${look ? "" : `<button class="plain" data-edit data-k="edit">${esc(t.edit_tray)}</button>`}</div>
      <div class="work"><div><div class="scroll"><div class="tray ${this._pen || this._mode ? "pen" : ""}" role="group" aria-label="${esc(tray.name)}" style="--columns:${tray.columns}${tray.columns > 12 ? ";--least:30px" : ""}">${cells}</div></div></div>
      <div class="side">${this._sowing ? this._sowingPanel(tray) : look ? "" : this._penPanel(tray, taken)}</div></div>
      ${sowings.length ? `<ul class="sowings">${sowings.map((plant) => this._sowingLine(plant)).join("")}</ul>` : ""}`;
  }

  _sowingLine(plant) {
    const t = this._t, crop = this._crops.get(plant.crop_id), how = crop ? stage(this._facts, crop, plant) : "up", alive = plant.tray.cells.length - plant.tray.empty.length;
    let next = "";
    if (crop && plant.sown) {
      const when = timeline(this._facts, crop, plant.sown, plant);
      next = how === "seeds" ? `${t.comes_up}: ${t.around({ date: this._day(when.up[0]) })}` : how === "up" ? `${t.hardens}: ${t.around({ date: this._day(when.harden) })}` : how === "harden" ? `${t.plants_out}: ${t.around({ date: this._day(when.out) })}` : "";
    } else if (plant.planned) next = t.planned({ date: this._day(plant.planned) });
    return `<li><button data-sowing="${esc(plant.id)}" data-k="sowing-${esc(plant.id)}" aria-pressed="${plant.id === this._sowing}">${this._img(plant.crop_id, plant.icon) || "<span></span>"}<span><b>${esc(plant.name)}</b> × ${alive}<small>${esc([t.stages[how], next].filter(Boolean).join(" · "))}</small></span></button></li>`;
  }

  // Choosing what to sow, and then how.
  _penPanel(tray, taken) {
    const t = this._t, facts = this._facts, pen = this._pen;
    if (!pen) {
      const own = waiting(facts).filter((p) => p.sown || ["now", "soon"].includes(outlook(facts, this._crops.get(p.crop_id)).state)).slice(0, 10), now = suggestions(facts).now.slice(0, FEW), found = search(facts, this._query);
      const chip = (attrs, crop_id, icon, name) => `<li><button class="quiet" ${attrs}>${this._img(crop_id, icon)}<span>${esc(name)}</span></button></li>`;
      return `<div class="panel" id="pen"><h4>${esc(t.pick)}</h4><label>${esc(t.search)}<input type="search" data-find data-k="find" autocomplete="off" value="${esc(this._query)}"></label>
        ${this._query.trim() ? (found.length ? `<ul class="chips">${found.map(({ crop, variety, name }) => chip(`data-pen="${esc(crop.id)}" ${variety ? `data-variety="${esc(variety)}"` : ""}`, crop.id, crop.icon, name)).join("")}</ul>` : `<p>${esc(t.none_found)}</p>`)
          : `${own.length ? `<p class="mut">${esc(t.yours)}</p><ul class="chips">${own.map((p) => chip(`data-own="${esc(p.id)}"`, p.crop_id, p.icon, p.name)).join("")}</ul>` : ""}${now.length ? `<p class="mut">${esc(t.now_title)}</p><ul class="chips">${now.map(({ crop }) => chip(`data-pen="${esc(crop.id)}"`, crop.id, crop.icon, crop.name)).join("")}</ul>` : ""}`}</div>`;
    }
    const crop = this._crops.get(pen.crop_id), info = about(crop), date = this._date ?? facts.today, rate = germination(facts, crop, pen.variety), sown = pen.sown;
    const open = tray.columns * tray.rows - taken.size;
    return `<form class="panel" id="sow-form"><div class="who">${this._img(crop.id, crop.icon)}<h4>${esc(pen.name)}</h4><button type="button" class="plain" data-drop data-k="drop">${esc(t.cancel)}</button></div>
      <p>${esc(t.draw({ name: pen.name }))}</p>
      <div class="row"><b id="chosen">${esc(t.chosen({ n: this._draft.size }))}</b>${open ? `<button type="button" class="plain" data-fill data-k="fill">${esc(t.row_all)}</button>` : ""}</div>
      ${sown ? `<p>${esc(t.sown({ date: this._day(sown) }))}</p>` : `<label>${esc(t.sow_date)}<input type="date" name="date" data-k="date" required min="${plus(facts.today, -200)}" max="${plus(facts.today, 365)}" value="${esc(date)}"></label>
      <div id="doubts" aria-live="polite">${this._doubts(crop, date, tray)}</div>
      <p class="mut">${esc([`${t.facts.heat}: ${this._best(info)}.`, this._depth(crop), rate ? t.per_cell({ n: perCell(rate.rate) }) : ""].filter(Boolean).join(" "))}</p>`}
      <div class="row"><button class="main" id="sow" ${this._draft.size && !this._busy ? "" : "disabled"}>${esc(sown ? t.put : t.sow)}</button></div></form>`;
  }

  _depth(crop) {
    const t = this._t;
    if (crop.depth === 0) return t.light;
    if (crop.depth == null) return "";
    const number = (n, unit) => new Intl.NumberFormat(localeFor(this._context.language), { maximumFractionDigits: 1 }).format(n) + ` ${unit}`;
    return `${t.facts.depth}: ${this._context.fahrenheit ? number(crop.depth / 2.54, "in") : number(crop.depth, "cm")}.`;
  }

  _doubts(crop, date, tray) {
    const t = this._t, best = this._best(about(crop));
    return doubts(this._facts, crop, date, tray).map(({ code, month }) => `<p class="msg warn" data-doubt="${code}">${esc(t[code]({ month: this._month(code === "hot" ? monthOf(date) : month ?? 1), have: tray?.temperature == null ? "" : this._degrees(tray.temperature), best }))}</p>`).join("");
  }

  _early(crop, plant, bed, date) {
    const months = crop ? outMonths(crop, plant, bed?.location ?? "open") : [];
    return !months.length || months.includes(monthOf(date)) ? "" : `<p class="msg warn">${esc(this._t.move_early({ month: this._month(ahead(months, monthOf(date)).month) }))}</p>`;
  }

  // One sowing in the tray, with what comes next and what you can do with it.
  _sowingPanel(tray) {
    const t = this._t, facts = this._facts, look = this._context.look, plant = facts.plants.find((p) => p.id === this._sowing), crop = this._crops.get(plant.crop_id);
    const how = crop ? stage(facts, crop, plant) : "up", when = crop && plant.sown ? timeline(facts, crop, plant.sown, plant) : null, rate = cameUp(plant), { cells, empty } = plant.tray, alive = cells.length - empty.length;
    const head = `<div class="who">${this._img(plant.crop_id, plant.icon)}<div><h4>${esc(plant.name)}</h4><span class="tag">${esc(t.stages[how])}</span></div><button type="button" class="plain" data-drop data-k="drop">${esc(t.close)}</button></div>`;
    if (this._mode === "check") return `<div class="panel">${head}<p>${esc(t.check_hint)}</p><p aria-live="polite"><b>${esc(t.came_up({ n: cells.length - this._marks.size, total: cells.length, rate: Math.round((100 * (cells.length - this._marks.size)) / cells.length) }))}</b></p><div class="row"><button class="main" data-check ${this._busy ? "disabled" : ""}>${esc(t.save)}</button><button data-mode="">${esc(t.cancel)}</button></div></div>`;
    if (this._mode === "move") {
      const date = this._date ?? facts.today, bed = facts.beds.find((b) => b.id === (this._bed === undefined ? plant.bed_id : this._bed)), moving = alive - this._marks.size;
      return `<form class="panel" id="move-form">${head}${alive > 1 ? `<p>${esc(t.move_hint)}</p>` : ""}<p aria-live="polite"><b>${esc(t.moving({ n: moving }))}</b></p>
        <label>${esc(t.to_bed)}<select name="bed" data-k="bed"><option value="">${esc(t.no_bed)}</option>${facts.beds.map((b) => `<option value="${esc(b.id)}" ${b.id === bed?.id ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</select></label>
        <label>${esc(t.move_date)}<input type="date" name="date" data-k="date" required min="${esc(plant.sown ?? plus(facts.today, -200))}" max="${facts.today}" value="${esc(date)}"></label>
        <div id="early" aria-live="polite">${this._early(crop, plant, bed, date)}</div>
        <div class="row"><button class="main" ${moving && !this._busy ? "" : "disabled"}>${esc(t.move)}</button><button type="button" data-mode="">${esc(t.cancel)}</button></div></form>`;
    }
    const line = (name, text) => `<div><dt>${esc(name)}</dt><dd>${esc(text)}</dd></div>`;
    return `<div class="panel">${head}<p>${esc(plant.sown ? t.sown({ date: this._day(plant.sown) }) : plant.planned ? t.planned({ date: this._day(plant.planned) }) : "")}</p>
      ${when ? `<dl>${line(t.comes_up, t.between({ a: this._day(when.up[0]), b: this._day(when.up[1]) }))}${plant.pricked ? line(t.pricks, t.is_done({ date: this._day(plant.pricked) })) : when.prick ? line(t.pricks, t.around({ date: this._day(when.prick) })) : ""}${line(t.hardens, t.around({ date: this._day(when.harden) }))}${line(t.plants_out, t.around({ date: this._day(when.out) }))}</dl>` : ""}
      ${rate == null ? "" : `<p>${esc(t.came_up({ n: alive, total: cells.length, rate }))}</p>`}
      ${look ? "" : `<div class="row">${plant.sown && alive ? `<button class="${how === "ready" ? "main" : ""}" data-mode="move" data-k="m-move">${esc(t.move)}</button>` : ""}${plant.sown ? `<button data-mode="check" data-k="m-check">${esc(t.check)}</button>` : ""}${when?.prick && !plant.pricked && facts.today >= when.up[0] ? `<button data-prick data-k="m-prick">${esc(t.pricked)}</button>` : ""}<button class="plain" data-sure="sowing">${esc(t.remove_sowing)}</button></div>
      ${this._sure === "sowing" ? `<div class="msg warn" role="alert"><p>${esc(t.sure_sowing({ name: plant.name }))}</p><div class="row"><button data-remove-sowing>${esc(t.yes_remove)}</button><button data-sure="">${esc(t.cancel)}</button></div></div>` : ""}`}</div>`;
  }

  // ---------- calendar ----------

  _calendarPart() {
    const t = this._t, letters = Array.from({ length: 12 }, (_, i) => this._month(i + 1, "narrow")), now = monthOf(this._facts.today), heat = this._facts.heat.months.length > 0;
    return `<section id="calendar" aria-labelledby="h-cal"><div><h3 id="h-cal">${esc(t.calendar)}</h3><p class="mut">${esc(t.calendar_hint)}</p></div>
      <div class="row" role="group" aria-label="${esc(t.show)}">${Object.entries(t.filters).map(([key, name]) => `<button data-filter="${key}" data-k="filter-${key}" aria-pressed="${!this._calQuery && this._filter === key}">${esc(name)}</button>`).join("")}</div>
      <label>${esc(t.search)}<input type="search" data-cal data-k="cal" autocomplete="off" value="${esc(this._calQuery)}"></label>
      <div class="key">${[...LANES, ...(heat ? ["hot"] : [])].map((key) => `<span><i class="${key}"></i>${esc(t.legend[key])}</span>`).join("")}</div>
      <div class="cal"><div class="line" aria-hidden="true"><span></span><div class="months">${letters.map((letter, i) => (i + 1 === now ? `<b>${esc(letter)}</b>` : `<span>${esc(letter)}</span>`)).join("")}</div></div><div id="lines">${this._lines()}</div></div></section>`;
  }

  _listed() {
    const facts = this._facts, mine = new Set(facts.plants.map((p) => p.crop_id));
    if (this._calQuery.trim()) return [...new Set(search(facts, this._calQuery, 60).map(({ crop }) => crop))];
    const keep = { common: (c) => c.common, now: (c) => outlook(facts, c).state === "now", mine: (c) => mine.has(c.id), all: () => true }[this._filter];
    const found = facts.crops.filter((crop) => keep(crop) || crop.id === this._open);
    // In the order in which they are sown, from this month on.
    const turn = (crop) => (this._filter === "all" ? 0 : ahead(crop.sow, monthOf(facts.today)).away);
    return found.sort((a, b) => turn(a) - turn(b) || a.name.localeCompare(b.name));
  }

  _lines() {
    const t = this._t, facts = this._facts, list = this._listed(), day = Number(facts.today.slice(8, 10)), at = ((monthOf(facts.today) - 1 + (day - 1) / 31) / 12) * 100;
    if (!list.length) return `<p>${esc(this._calQuery.trim() ? t.none_found : t.nothing_here)}</p>`;
    return `<ul>${list.map((crop) => {
      const row = lanes(facts, crop), open = crop.id === this._open;
      const bars = LANES.flatMap((key) => row[key].map((on, i) => (on ? `<i class="${key} ${key === "sow" ? "" : "b"} ${row.hot[i] && (key === "sow" || key === "out") ? "hot" : ""} ${row[key][i - 1] ? "" : "s"} ${row[key][i + 1] ? "" : "e"}" style="grid-column:${i + 1};grid-row:1"></i>` : ""))).join("");
      const label = `${t.facts.sow}: ${this._range(crop.sow)}. ${t.facts.out}: ${this._range(crop.out)}.`;
      return `<li><div class="line"><button data-row="${esc(crop.id)}" data-k="row-${esc(crop.id)}" aria-expanded="${open}">${this._img(crop.id, crop.icon)}<span>${esc(crop.name)}</span></button><div class="year" role="img" aria-label="${esc(label)}">${bars}<span class="today" style="left:${at.toFixed(1)}%"></span></div></div>${open ? this._detail(crop) : ""}</li>`;
    }).join("")}</ul>`;
  }

  _detail(crop) {
    const t = this._t, f = t.facts, info = about(crop), rate = germination(this._facts, crop), hot = hotMonths(this._facts, crop).filter((m) => crop.sow.includes(m) || crop.out.includes(m));
    const line = (key, text) => (text ? `<div><dt>${esc(f[key])}</dt><dd>${esc(text)}</dd></div>` : "");
    const warmth = t.best({ best: this._best(info) }) + (info.minimum == null ? "" : `, ${t.at_least({ min: this._degrees(info.minimum) })}`);
    const sprouting = rate ? `${rate.from === "packet" ? t.rate_packet({ rate: rate.rate }) : t.rate_norm({ rate: rate.rate })} ${t.per_cell({ n: perCell(rate.rate) })}` : t.rate_none;
    return `<div class="panel detail"><dl>${line("sow", this._range(crop.sow))}${line("out", this._range(crop.out))}${line("heat", warmth)}${line("days", t.days({ a: info.days[0], b: info.days[1] }))}${line("rate", sprouting)}${line("depth", crop.depth === 0 ? t.light : this._depth(crop).replace(/^.*?: /, "").replace(/\.$/, ""))}${line("weeks", t.weeks({ a: info.weeks[0], b: info.weeks[1] }))}${line("prick", crop.pricks ? t.prick_yes : t.prick_no)}${line("keeps", t.keeps({ n: crop.keeps }))}</dl>
      ${hot.length ? `<p class="msg warn">${esc(t.hot_months({ months: this._range(hot) }))}</p>` : ""}
      <div class="row">${this._context.look ? "" : `<button class="main" data-pen="${esc(crop.id)}">${esc(t.draw_it)}</button>`}${this._context.openPlant ? `<button data-plant="${esc(crop.id)}">${esc(t.all_about)}</button>` : ""}</div></div>`;
  }

  _howPart() {
    const { test, ...steps } = this._t.steps;
    return `<section aria-labelledby="h-how"><h3 id="h-how">${esc(this._t.how)}</h3><ol class="how">${Object.values(steps).map(([title, text]) => `<li><h4>${esc(title)}</h4><p>${esc(text)}</p></li>`).join("")}</ol><div class="panel"><h4>${esc(test[0])}</h4><p>${esc(test[1])}</p></div></section>`;
  }

  // ---------- what the user does ----------

  _take(crop, variety = null, plant = null) {
    const name = plant?.name ?? (variety ? this._facts.varieties.find(([id]) => id === variety)?.[2] : null) ?? crop.name;
    Object.assign(this, { _pen: { crop_id: crop.id, icon: crop.icon, variety, name, plant: plant?.id ?? null, sown: plant?.sown ?? null }, _sowing: null, _mode: null, _query: "", _date: null, _error: null, _sure: null });
    if (this._facts.trays.length) this._form = null;
    this._render();
    this.shadowRoot.querySelector("#trays").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  _click(ev) {
    const button = ev.target.closest("button");
    if (!button || button.disabled) return;
    const d = button.dataset, set = (values) => { Object.assign(this, { _sure: null, _error: null }, values); this._render(); };
    if ("retry" in d) this._load();
    else if ("all" in d) set({ _all: !this._all });
    else if (d.pen) this._take(this._crops.get(d.pen), d.variety ?? null);
    else if (d.own) { const plant = this._facts.plants.find((p) => p.id === d.own); this._take(this._crops.get(plant.crop_id), null, plant); }
    else if (d.open) {
      set({ _open: d.open, _calQuery: "" });
      this.shadowRoot.querySelector(`[data-row="${CSS.escape(d.open)}"]`)?.scrollIntoView({ block: "center" });
      this.shadowRoot.querySelector(`[data-row="${CSS.escape(d.open)}"]`)?.focus({ preventScroll: true });
    }
    else if (d.row) set({ _open: this._open === d.row ? null : d.row });
    else if (d.plant) this._context.openPlant(d.plant);
    else if (d.filter) set({ _filter: d.filter, _calQuery: "", _open: null });
    else if (d.tray) set({ _tray: d.tray, _form: null, _draft: new Set(), _sowing: null, _mode: null });
    else if ("new" in d) set({ _form: { name: this._t.tray({ n: this._facts.trays.length + 1 }), columns: 6, rows: 4, temperature: null } });
    else if ("edit" in d) set({ _form: { ...this._facts.trays.find((tray) => tray.id === this._tray) } });
    else if (d.size) { const [columns, rows] = d.size.split(",").map(Number); set({ _form: { ...this._form, columns, rows } }); }
    else if ("cancel" in d) set({ _form: null });
    else if ("sure" in d) { this._sure = d.sure || null; this._render(); }
    else if ("removeTray" in d) this._do(() => this._context.deleteTray(this._tray), { _form: null, _tray: null });
    else if ("removeSowing" in d) this._do(() => this._context.remove(this._sowing), { _sowing: null, _mode: null });
    else if (d.sowing) this._choose(d.sowing === this._sowing ? null : d.sowing);
    else if ("drop" in d) set({ _pen: null, _draft: new Set(), _sowing: null, _mode: null, _date: null });
    else if ("fill" in d) {
      const tray = this._facts.trays.find((item) => item.id === this._tray), taken = occupied(this._facts, tray.id);
      set({ _draft: new Set(Array.from({ length: tray.columns * tray.rows }, (_, i) => i).filter((i) => !taken.has(i))) });
    }
    else if ("mode" in d) {
      const plant = this._facts.plants.find((p) => p.id === this._sowing);
      set({ _mode: d.mode || null, _marks: new Set(d.mode === "check" ? plant.tray.empty : []), _date: null, _bed: undefined });
    }
    else if ("check" in d) this._do(() => this._context.check({ plant: this._sowing, empty: [...this._marks].sort((a, b) => a - b) }), { _mode: null });
    else if ("prick" in d) this._do(() => this._context.prick(this._sowing));
    // With a mouse or finger the cell was already handled; this is the keyboard.
    else if (d.cell && ev.detail === 0) { this._stroke = null; this._touch(Number(d.cell)); this._render(); }
  }

  _choose(id) {
    Object.assign(this, { _sowing: id, _mode: null, _pen: null, _draft: new Set(), _sure: null, _error: null });
    this._render();
  }

  // Draw in a cell. The first cell of a stroke decides whether the stroke draws or wipes.
  _touch(cell) {
    const plant = occupied(this._facts, this._tray).get(cell);
    if (this._mode) {
      if (plant?.id !== this._sowing || (this._mode === "move" && plant.tray.empty.includes(cell))) return;
      this._paint(this._marks, cell);
    } else if (plant) {
      if (this._stroke?.cells) return;
      if (this._stroke) this._stroke.done = true;
      this._choose(plant.id === this._sowing ? null : plant.id);
    } else {
      if (this._pen) this._paint(this._draft, cell);
    }
  }

  _paint(set, cell) {
    const draws = this._stroke?.draws ?? !set.has(cell);
    if (draws) set.add(cell); else set.delete(cell);
    if (!this._stroke) return;
    Object.assign(this._stroke, { draws, cells: (this._stroke.cells ?? 0) + 1 });
    // A full redraw would take the cell from under the finger, so that waits until the stroke ends.
    const button = this.shadowRoot.querySelector(`[data-cell="${cell}"]`);
    button.classList.toggle(this._mode === "check" ? "empty" : this._mode ? "stay" : "draft", draws);
    if (!this._mode) button.innerHTML = draws ? this._img(this._pen.crop_id, this._pen.icon) : "";
  }

  _cellAt(ev) { return this.shadowRoot.elementFromPoint(ev.clientX, ev.clientY)?.closest?.("[data-cell]")?.dataset.cell; }

  _down(ev) {
    const cell = ev.target.closest?.("[data-cell]")?.dataset.cell;
    if (cell == null || ev.button > 0) return;
    this._stroke = { id: ev.pointerId, last: cell, before: [new Set(this._draft), new Set(this._marks)] };
    this._touch(Number(cell));
  }

  _drag(ev) {
    const stroke = this._stroke;
    if (!stroke || stroke.id !== ev.pointerId || stroke.done || !(this._pen || this._mode)) return;
    const cell = this._cellAt(ev);
    if (cell == null || cell === stroke.last) return;
    stroke.last = cell;
    this._touch(Number(cell));
  }

  _up(ev) {
    // The finger scrolled the page instead: nothing was drawn.
    const stroke = this._stroke;
    this._stroke = null;
    if (ev.type === "pointercancel" && stroke?.cells) [this._draft, this._marks] = stroke.before;
    if (stroke?.cells) this._render();
  }

  _input(ev) {
    const el = ev.target, form = el.closest("form")?.id;
    if (el.matches("[data-find]")) { if (ev.type === "input") { this._query = el.value; this._render(); } }
    else if (el.matches("[data-cal]")) { if (ev.type === "input") { this._calQuery = el.value; this.shadowRoot.querySelector("#lines").innerHTML = this._lines(); } }
    else if (form === "tray-form") {
      if (ev.type === "input") this._read(el);
      else if (["columns", "rows"].includes(el.name) && el.checkValidity()) this._render();
    }
    else if (ev.type === "change" && el.name === "date" && el.checkValidity() && el.value) this._dated(el.value);
    else if (ev.type === "change" && el.name === "bed") { this._bed = el.value || null; this._render(); }
  }

  // Only the warnings, so the date stays ready to type in.
  _dated(date) {
    this._date = date;
    const facts = this._facts, box = (id, html) => { const el = this.shadowRoot.querySelector(id); if (el) el.innerHTML = html; };
    if (this._pen) box("#doubts", this._doubts(this._crops.get(this._pen.crop_id), date, facts.trays.find((tray) => tray.id === this._tray)));
    if (this._mode !== "move") return;
    const plant = facts.plants.find((p) => p.id === this._sowing);
    box("#early", this._early(this._crops.get(plant.crop_id), plant, facts.beds.find((b) => b.id === (this._bed === undefined ? plant.bed_id : this._bed)), date));
  }

  _read(el) {
    if (el.name === "name") this._form.name = el.value;
    else if (el.name === "temperature") this._form.temperature = el.value === "" ? null : Math.round(this._context.fahrenheit ? (Number(el.value) - 32) / 1.8 : Number(el.value));
    else this._form[el.name] = Number(el.value);
  }

  _submit(form) {
    const facts = this._facts;
    if (form.id === "tray-form") {
      const { id, name, columns, rows, temperature } = this._form;
      this._do(async () => { const made = await this._context.saveTray({ ...(id ? { id } : {}), name: name.trim(), columns, rows, temperature }); if (made) this._tray = made; }, { _form: null, _draft: new Set() });
    } else if (form.id === "sow-form") {
      const pen = this._pen, date = form.elements.date?.value || facts.today;
      if (this._draft.size) this._do(() => this._context.sow({ tray: this._tray, crop_id: pen.crop_id, variety: pen.variety, plant: pen.plant, cells: [...this._draft].sort((a, b) => a - b), date }), { _pen: null, _draft: new Set(), _date: null });
    } else if (form.id === "move-form") {
      const plant = facts.plants.find((p) => p.id === this._sowing), cells = plant.tray.cells.filter((cell) => !plant.tray.empty.includes(cell) && !this._marks.has(cell));
      this._do(() => this._context.move({ plant: plant.id, bed: form.elements.bed.value || null, cells, date: form.elements.date.value }), { _sowing: null, _mode: null, _date: null, _bed: undefined });
    }
  }

  async _do(work, after = {}) {
    if (this._busy) return;
    this._busy = true;
    this._error = null;
    try {
      await work();
      Object.assign(this, { _sure: null }, after);
      this._busy = false;
      await this._load();
    } catch (err) {
      this._busy = false;
      this._error = err?.message || this._t.not_saved;
      this._render();
    }
  }
}

if (!customElements.get("moestuin-garden-raising")) customElements.define("moestuin-garden-raising", MoestuinGardenRaising);
