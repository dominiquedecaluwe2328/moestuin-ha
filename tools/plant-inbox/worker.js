/*
 * Moestuin plant inbox: a small Cloudflare Worker.
 *
 * The Moestuin integration sends plants that are not in the built-in list here (only when the
 * user turned "Share new plants" on). Each new plant becomes one GitHub issue with the label
 * "nieuw-gewas", so it can be added to crops.json in a later release.
 *
 * Nothing about the sender is stored: no IP address, no location, no user.
 * Secrets (set in the Cloudflare dashboard): GITHUB_TOKEN = fine-grained token with only
 * "Issues: read and write" on dominiquedecaluwe2328/moestuin-ha.
 */

const REPO = "dominiquedecaluwe2328/moestuin-ha";
const LABEL = "nieuw-gewas";
const CHOICES = {
  sun: ["full_sun", "partial_shade"],
  water: ["low", "medium", "high"],
  feeding: ["light", "medium", "heavy"],
  soil: ["rich", "loose", "well_drained", "any"],
};
const MONTH_FIELDS = ["sow_indoors", "sow_outdoors", "plant_out", "harvest"];

function clean(body) {
  if (!body || typeof body !== "object") return null;
  const name = String(body.name || "").trim();
  // Plant names only: letters (also accented), spaces, hyphens, apostrophes, brackets.
  if (!name || name.length > 60 || !/^[\p{L}][\p{L} '\-()]*$/u.test(name)) return null;
  const language = ["nl", "en"].includes(body.language) ? body.language : "nl";
  const d = body.details || {};
  const details = {};
  for (const [key, options] of Object.entries(CHOICES)) if (options.includes(d[key])) details[key] = d[key];
  for (const key of ["min_temp_c", "spacing_cm"]) {
    const v = Number(d[key]);
    if (Number.isFinite(v) && v > -50 && v < 1000) details[key] = Math.round(v);
  }
  for (const key of MONTH_FIELDS) {
    if (Array.isArray(d[key])) {
      details[key] = [...new Set(d[key].map(Number).filter((m) => m >= 1 && m <= 12))].sort((a, b) => a - b);
    }
  }
  const version = String(body.version || "").slice(0, 20).replace(/[^0-9a-z.\-]/gi, "");
  return { name, language, details, version };
}

async function github(env, path, init = {}) {
  return fetch(`https://api.github.com/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "moestuin-plant-inbox",
      ...(init.headers || {}),
    },
  });
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response("Moestuin plant inbox", { status: 200 });
    const text = await request.text();
    if (text.length > 4000) return new Response("Too large", { status: 413 });
    let plant;
    try {
      plant = clean(JSON.parse(text));
    } catch {
      plant = null;
    }
    if (!plant) return new Response("Invalid", { status: 400 });

    const title = `Nieuw gewas: ${plant.name}`;
    // One issue per plant: count repeats as a comment on the existing issue.
    const q = encodeURIComponent(`repo:${REPO} is:issue label:${LABEL} in:title "${plant.name}"`);
    const found = await (await github(env, `search/issues?q=${q}`)).json();
    const existing = (found.items || []).find((i) => i.title.toLowerCase() === title.toLowerCase());
    const table = "```json\n" + JSON.stringify(plant.details, null, 1) + "\n```";
    if (existing) {
      await github(env, `repos/${REPO}/issues/${existing.number}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: `Opnieuw ingestuurd (taal: ${plant.language}, versie ${plant.version}).\n\n${table}` }),
      });
      return Response.json({ ok: true, issue: existing.number });
    }
    const resp = await github(env, `repos/${REPO}/issues`, {
      method: "POST",
      body: JSON.stringify({
        title,
        labels: [LABEL],
        body: `Een gebruiker voegde **${plant.name}** toe aan de moestuin; de AI vulde deze gegevens in (taal: ${plant.language}, versie ${plant.version}).\n\n${table}\n\nControleer de gegevens en voeg het gewas toe aan \`data/crops.json\` (met icoon) voor een volgende versie.`,
      }),
    });
    return resp.ok ? Response.json({ ok: true }) : new Response("GitHub error", { status: 502 });
  },
};
