// Copies the English text into the static HTML, so search engines (and anyone without
// JavaScript) can read every page without running assets/i18n.js.
//
// What it does, for index.html, cold.html, why.html, seen.html, who.html and press.html:
//  1. Every element with data-i18n="key" gets the English text of that key from
//     assets/i18n.js, exactly as the page's own script would put it there.
//     Keys whose text has a {placeholder} are skipped (the page fills those in itself).
//  2. alt and aria-label attributes set from data-i18n-alt / data-i18n-aria get their English text.
//  3. The lists drawn by a page's own script (lab roster on who.html, "In the news" and
//     downloads on press.html) are drawn once here, in English, by running that same
//     script, and the result is written into the page.
// When a visitor's browser runs the scripts, they replace this text with the same
// English (or with Spanish), so what visitors see does not change.
// The live forecast, map, ZIP lookup, simulator, slideshow and Instagram gallery stay dynamic.
//
// Run from the repo root after editing assets/i18n.js or a roster/news list:
//   node scripts/prerender.js          (rewrites the pages)
//   node scripts/prerender.js --check  (changes nothing; exits 1 if a page is out of date)
// The "Prerender English text" workflow runs it on every push to main.
// It also writes es/, the Spanish copy of each page (see below).
const fs = require("fs");
const vm = require("vm");

const PAGES = ["index.html", "cold.html", "why.html", "seen.html", "who.html", "press.html"];
// Elements filled by a page's own inline script: page -> ids
const SCRIPTED = { "who.html": ["people", "jamesInfo"], "press.html": ["newsCold", "newsEvo", "files"] };

// A tiny stand-in for the browser, enough for i18n.js and the inline roster/news scripts.
function sandbox(lang = "en") {
  const els = {};
  const el = () => ({ innerHTML: "", textContent: "", hidden: false, dataset: {}, style: {},
    appendChild() {}, setAttribute() {}, addEventListener() {}, classList: { toggle() {}, add() {}, remove() {} } });
  const ctx = {
    console, Date, Intl, String, Array, Object, JSON, Math,
    localStorage: { getItem: () => lang, setItem() {} },
    navigator: { language: "en-US" },
    Image: function () { return el(); },
    document: {
      documentElement: {},
      getElementById: id => (els[id] = els[id] || el()),
      createElement: () => el(),
      querySelectorAll: () => [],
      addEventListener() {}
    }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("assets/i18n.js", "utf8"), ctx, { filename: "assets/i18n.js" });
  return { ctx, els };
}

// Find the end of the element whose opening tag ends at `from`, counting nested
// elements with the same tag name. Returns the index of its closing tag.
function closeIndex(html, tag, from) {
  const re = new RegExp(`<(/?)${tag}(?=[\\s>/])[^>]*>`, "gi");
  re.lastIndex = from;
  let depth = 1, m;
  while ((m = re.exec(html))) {
    if (m[1]) { if (--depth === 0) return m.index; }
    else if (!m[0].endsWith("/>")) depth++;
  }
  throw new Error(`no closing </${tag}> after offset ${from}`);
}

// Replace the contents of every element whose opening tag matches `open`
// (group 1 = tag name, group 2 = key). `content(key)` returns the new inner HTML,
// or null to leave the element alone. Skips <script> blocks.
function fill(html, open, content) {
  const parts = html.split(/(<script\b[\s\S]*?<\/script>)/i);
  return parts.map((part, i) => {
    if (i % 2) return part; // a <script> block
    let out = "", pos = 0, m;
    open.lastIndex = 0;
    while ((m = open.exec(part))) {
      if (m.index < pos) continue; // nested inside an element we already filled
      const start = m.index + m[0].length, end = closeIndex(part, m[1], start);
      const inner = content(m[2]);
      if (inner === null) continue;
      out += part.slice(pos, start) + inner;
      pos = end;
      open.lastIndex = end;
    }
    return out + part.slice(pos);
  }).join("");
}

const check = process.argv.includes("--check");
const { ctx: base } = sandbox();
const EN = base.I18N.en;
const skipped = new Set(), missing = new Set();
let stale = [];

// Tonight's answer on the home page (index.html and es/index.html), written from status.json, so
// search engines and AI tools that don't run JavaScript read the real YES / NOT YET / NO, the sentence
// under it and the forecast date, not a fixed "NO." and "Checking the forecast…".
// Same rule as assets/app.js shows by default (words(), setAnswer(), drawDate()): the coldest city in
// status.json, rounded, against FALL and CHILLY. The page's own script replaces all of it when it runs.
// The daily "Update iguana forecast" job runs this script after writing status.json.
function stampAnswer(html, page, lang) {
  let s;
  try { s = JSON.parse(fs.readFileSync("status.json", "utf8")); } catch (e) { s = null; }
  const rows = s && Array.isArray(s.cities) ? s.cities.filter(c => c && c.n && Number.isFinite(c.min)) : [];
  const updated = s && new Date(s.updated);
  const D = base.I18N[lang] || EN;
  const tr = (key, vars = {}) => Object.entries(vars).reduce((x, [k, v]) => x.split(`{${k}}`).join(v), key in D ? D[key] : EN[key]);
  const esc = x => String(x).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const set = (h, re, val, what) => {
    if ((h.match(new RegExp(re.source, "g")) || []).length !== 1) throw new Error(`answer: ${page} needs exactly one ${what}`);
    return h.replace(re, (all, a, b) => a + val + b);
  };
  const WHY = /(<p class="sub" id="why">)[\s\S]*?(<\/p>)/, DATE = /(<div class="mapdate" id="mapdate">)[^<]*(<\/div>)/, CAP = /(<p class="cap" id="mapcap">)[^<]*(<\/p>)/;
  if (!rows.length || !updated || isNaN(updated)) {
    // no forecast to show: back to the page's own "Checking the forecast…", with no date
    console.log(`WARNING: ${page}: no usable status.json, so no answer written`);
    html = set(html, WHY, tr("checking"), '<p class="sub" id="why">');
    return set(set(html, DATE, "", '<div class="mapdate" id="mapdate">'), CAP, "", '<p class="cap" id="mapcap">');
  }
  const m = fs.readFileSync("assets/app.js", "utf8").match(/const FALL=(\d+), CHILLY=(\d+);/);
  if (!m) throw new Error("answer: could not find FALL/CHILLY in assets/app.js");
  const FALL = +m[1], CHILLY = +m[2];
  const c = rows.reduce((a, b) => (b.min < a.min ? b : a)), t = Math.round(c.min);
  const L = t <= FALL ? "cold" : t <= CHILLY ? "chilly" : "warm";
  const tz = { timeZone: "America/New_York" };
  const word = tr(L === "cold" ? "yes" : L === "chilly" ? "notyet" : "no");
  html = set(html, /(<div class="big(?: notyet)?" id="answer"[^>]*>)[\s\S]*?(<\/div>)/, word.split(" ").map(w => `<span>${esc(w)}</span>`).join(" "), '<div class="big" id="answer">');
  html = html.replace(/<div class="big(?: notyet)?" id="answer"/, `<div class="big${L === "chilly" ? " notyet" : ""}" id="answer"`);
  html = set(html, WHY, tr("why_" + L, { c: esc(c.n), t: t + "°F" }), '<p class="sub" id="why">');
  html = set(html, DATE,
    updated.toLocaleDateString(lang === "es" ? "es-US" : "en-US", { ...tz, weekday: "short", month: "short", day: "numeric", year: "numeric" }), '<div class="mapdate" id="mapdate">');
  html = set(html, CAP,
    esc(tr("map_live", { d: updated.toLocaleString(lang === "es" ? "es" : "en", { ...tz, weekday: "short", hour: "numeric", minute: "2-digit" }) })), '<p class="cap" id="mapcap">');
  return html;
}

// Write the text of language `D` (falling back to English, as i18n.js does) into a page's HTML
function translate(html, page, D) {
  const txt = key => (key in D ? D[key] : EN[key]);
  html = fill(html, /<([a-zA-Z][\w-]*)\b[^>]*?\sdata-i18n="([^"]+)"[^>]*>/g, key => {
    if (!(key in EN)) { missing.add(`${page}: ${key}`); return null; }
    if (/\{\w+\}/.test(txt(key))) { skipped.add(key); return null; }
    return txt(key);
  });

  // alt="" and aria-label="" set by i18n.js from data-i18n-alt / data-i18n-aria
  html = html.split(/(<script\b[\s\S]*?<\/script>)/i).map((part, i) => i % 2 ? part :
    part.replace(/<[a-zA-Z][\w-]*\b[^>]*\sdata-i18n-(alt|aria)="([^"]+)"[^>]*>/g, (tag, kind, key) => {
      if (!(key in EN)) { missing.add(`${page}: ${key}`); return tag; }
      const attr = kind === "alt" ? "alt" : "aria-label";
      const val = txt(key).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
      const re = new RegExp(`(\\s${attr}=")[^"]*(")`);
      return re.test(tag) ? tag.replace(re, `$1${val}$2`) : tag.replace(/\s*\/?>$/, m => ` ${attr}="${val}"${m}`);
    })).join("");
  return faqLd(html, page, txt);
}

// The quick answers on why.html as FAQPage JSON-LD, in the page's language, built from the same
// faq_q1/faq_a1 ... keys as the visible questions and answers, so the two always match.
// Fills <script type="application/ld+json" id="faq-ld"> on any page that has one.
function faqLd(html, page, txt) {
  const re = /(<script type="application\/ld\+json" id="faq-ld">)[\s\S]*?(<\/script>)/;
  if (!re.test(html)) return html;
  const plain = x => x.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const qa = [];
  for (let i = 1; `faq_q${i}` in EN; i++) {
    if (!html.includes(`data-i18n="faq_q${i}"`)) continue; // only the questions the page shows
    qa.push({ "@type": "Question", "name": plain(txt(`faq_q${i}`)),
      "acceptedAnswer": { "@type": "Answer", "text": plain(txt(`faq_a${i}`)) } });
  }
  const url = "https://www.areiguanasfallinginflorida.com/" + page;
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", "@id": url + "#faq", "url": url,
    "inLanguage": page.startsWith("es/") ? "es" : "en", "mainEntity": qa };
  return html.replace(re, (m, a, b) => a + "\n" + JSON.stringify(ld, null, 1).replace(/<\//g, "<\\/") + "\n" + b);
}

// The lists a page's own inline script draws (SCRIPTED), drawn once here in language `lang`
function drawScripted(html, page, lang) {
  if (!SCRIPTED[page]) return html;
  const { ctx, els } = sandbox(lang);
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  for (const code of inline) vm.runInContext(code, ctx, { filename: page });
  for (const id of SCRIPTED[page]) {
    if (!els[id] || !els[id].innerHTML) throw new Error(`${page}: the script drew nothing into #${id}`);
    html = fill(html, new RegExp(`<([a-zA-Z][\\w-]*)\\b[^>]*?\\sid="(${id})"[^>]*>`, "g"), () => els[id].innerHTML);
  }
  return html;
}

const written = {};
for (const page of PAGES) {
  const before = fs.readFileSync(page, "utf8");
  let html = translate(before, page, EN);

  html = drawScripted(html, page, "en");
  if (page === "index.html") html = stampAnswer(html, page, "en");

  if (html !== before) {
    // The page's readable text changed: move the Article's dateModified (why.html) to today
    html = html.replace(/("dateModified": ")[^"]*(")/, `$1${new Date().toISOString().slice(0, 10)}$2`);
    stale.push(page);
    if (!check) fs.writeFileSync(page, html);
  }
  written[page] = html;
}

// The Spanish copies, es/index.html, es/cold.html ...: each page with the Spanish text written in,
// and a Spanish title, description and link-preview image, because chat apps (WhatsApp, iMessage,
// Facebook) build a link's preview from the page's HTML and never run its scripts.
// Generated: edit the English page (and the Spanish strings in assets/i18n.js or ES_META below), never es/.
// <base href="../"> makes every relative address (assets/, status.json, og images) mean the same as on the English page;
// links between the main pages are pointed at their Spanish copies.
{
  const ES_META = {
    "index.html": {
      title: "¿Se están cayendo las iguanas en Florida esta noche? Pronóstico en vivo",
      desc: "¿Hace suficiente frío esta noche para que las iguanas se caigan de los árboles en Florida? Un pronóstico en vivo de SÍ o NO del Stroud Lab de Georgia Tech."
    },
    "cold.html": {
      title: "¡Haz que haga frío! Simulador de olas de frío para las iguanas de Florida",
      desc: "Arrastra el termómetro y mira cómo las iguanas de Florida se caen de los árboles cuando llega una ola de frío."
    },
    "why.html": {
      title: "¿Por qué se caen las iguanas de los árboles en Florida?",
      desc: "Por qué las iguanas verdes se caen de los árboles en las noches frías de Florida (nuestra regla: 44°F o menos), y cómo nuestro laboratorio estudia si se están adaptando."
    },
    "seen.html": {
      title: "¿Encontraste una iguana congelada en Florida? Qué hacer", // CHECK (James): new Spanish title, with "congelada"
      desc: "¿Encontraste una iguana congelada o paralizada por el frío en Florida? Qué hacer, y cómo compartir tu foto con los científicos en iNaturalist y con nosotros en Instagram."
    },
    "who.html": {
      title: "Quiénes somos: el Stroud Lab de Georgia Tech",
      desc: "El Stroud Lab de Georgia Tech: quiénes somos y qué estudiamos."
    },
    "press.html": {
      title: "Kit de prensa: las iguanas que caen en Florida | Stroud Lab",
      desc: "Contacto de prensa y medios de ¿Se caen las iguanas? y el Stroud Lab de Georgia Tech: contactos, cobertura, enfoques para reportajes, datos clave con citas, biografía y gráficos para descargar.",
      ogDesc: "Enfoques para reportajes, datos clave, biografía y gráficos sobre las iguanas que caen y la ciencia de las olas de frío en Florida."
    }
  };
  const IMG_ALT = "La respuesta de esta noche a «¿Se caen las iguanas?» en letras grandes, junto a una iguana verde de caricatura dormida en la rama de un árbol de noche, o panza arriba en el suelo cuando hace frío.";
  const SITE = "https://www.areiguanasfallinginflorida.com/";
  const attr = v => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  // same ?v= as scripts/update_forecast.py gives og-image-es.png, so this script and the forecast job agree
  const v = require("crypto").createHash("sha1").update(fs.readFileSync("og-image-es.png")).digest("hex").slice(0, 8);
  const twin = p => (p === "index.html" ? "es/" : "es/" + p);
  for (const src of PAGES) {
    const page = "es/" + src, M = ES_META[src];
    if (!M) throw new Error(`es: no Spanish title and description for ${src} in ES_META (scripts/prerender.js)`);
    const set = (h, re, val, what) => { if (!re.test(h)) throw new Error(`${page}: no ${what} in ${src}`); return h.replace(re, (m, a, b) => a + val + b); };
    let html = drawScripted(translate(written[src], page, base.I18N.es), src, "es");
    if (src === "index.html") html = stampAnswer(html, page, "es");
    html = set(html, /(<html lang=")en(")/, "es", "<html lang=\"en\">");
    html = set(html, /(<meta charset="utf-8">)()/, '\n<base href="../">', "<meta charset>");
    html = html.replace(/^<!DOCTYPE html>\n/, `<!DOCTYPE html>\n<!-- Generated by scripts/prerender.js from ${src}. Edit ${src}, not this file. -->\n`);
    html = set(html, /(<title>)[^<]*(<\/title>)/, M.title, "<title>");
    html = set(html, /(<meta name="description" content=")[^"]*(")/, attr(M.desc), "description");
    html = set(html, /(<link rel="canonical" href=")[^"]*(")/, SITE + twin(src), "canonical link");
    html = set(html, /(<meta property="og:locale" content=")[^"]*(")/, "es_US", "og:locale");
    html = set(html, /(<meta property="og:locale:alternate" content=")[^"]*(")/, "en_US", "og:locale:alternate");
    html = set(html, /(<meta property="og:title" content=")[^"]*(")/, attr(M.title), "og:title");
    html = set(html, /(<meta property="og:description" content=")[^"]*(")/, attr(M.ogDesc || M.desc), "og:description");
    html = set(html, /(<meta property="og:url" content=")[^"]*(")/, SITE + twin(src), "og:url");
    html = set(html, /(<meta property="og:image" content=")[^"]*(")/, `${SITE}og-image-es.png?v=${v}`, "og:image");
    html = set(html, /(<meta property="og:image:alt" content=")[^"]*(")/, attr(IMG_ALT), "og:image:alt");
    html = set(html, /(<meta name="twitter:title" content=")[^"]*(")/, attr(M.title), "twitter:title");
    html = set(html, /(<meta name="twitter:description" content=")[^"]*(")/, attr(M.ogDesc || M.desc), "twitter:description");
    html = set(html, /(<meta name="twitter:image" content=")[^"]*(")/, `${SITE}og-image-es.png?v=${v}`, "twitter:image");
    html = syncLd(html, page);
    // links between the main pages go to their Spanish copies (an #anchor is kept)
    const names = PAGES.map(p => p.replace(".", "\\.")).join("|");
    html = html.replace(new RegExp(`(<a\\b[^>]*\\shref=")(${names})(#[^"]*)?(")`, "g"), (m, a, p, h, b) => a + twin(p) + (h || "") + b);
    // and same-page links (#contact) must name this page, or <base> would send them to the English home page
    html = html.replace(/(<a\b[^>]*\shref=")(#[^"]*)(")/g, (m, a, h, b) => a + twin(src) + h + b);
    const before = fs.existsSync(page) ? fs.readFileSync(page, "utf8") : "";
    if (html !== before) { stale.push(page); if (!check) { fs.mkdirSync("es", { recursive: true }); fs.writeFileSync(page, html); } }
  }
}

// Keep each page's JSON-LD in step with the page itself: the WebPage (or AboutPage) and the Article
// take their address, name, description, language and image from the page's own canonical link,
// <title>, description and og:image. So the Spanish copies say Spanish, and a new title or
// description never leaves an old one behind in the JSON-LD.
function syncLd(html, page) {
  const re = /(<script type="application\/ld\+json">\n)([\s\S]*?)(\n<\/script>)/;
  const m = html.match(re);
  if (!m) return html;
  const un = x => x.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const head = (r, what) => { const x = html.match(r); if (!x) throw new Error(`json-ld: ${page} has no ${what}`); return un(x[1]); };
  const url = head(/<link rel="canonical" href="([^"]*)"/, "canonical link"), title = head(/<title>([^<]*)<\/title>/, "<title>");
  const desc = head(/<meta name="description" content="([^"]*)"/, "description"), lang = head(/<html lang="([^"]*)"/, "<html lang>");
  const img = head(/<meta property="og:image" content="([^"]*)"/, "og:image");
  const ld = JSON.parse(m[2]);
  for (const n of ld["@graph"] || []) {
    if (n["@type"] === "WebPage" || n["@type"] === "AboutPage") {
      Object.assign(n, { "@id": url + "#webpage", url, name: title, description: desc, inLanguage: lang });
      if (n.mainEntity) n.mainEntity = { "@id": url + "#article" };
    } else if (n["@type"] === "Article") {
      Object.assign(n, { "@id": url + "#article", mainEntityOfPage: url, headline: title, description: desc, inLanguage: lang, image: img });
    }
  }
  return html.replace(re, (all, a, b, c) => a + JSON.stringify(ld, null, 1).replace(/<\//g, "<\\/") + c);
}
for (const page of PAGES) {
  const html = syncLd(written[page], page), disk = fs.readFileSync(page, "utf8");
  if (html !== disk) { if (!stale.includes(page)) stale.push(page); if (!check) fs.writeFileSync(page, html); }
}

// The embeddable widget (embed/index.html) carries its own copy of the strings it needs and
// of the forecast thresholds and the cartoon iguana in assets/app.js, so it loads one small page and nothing else.
{
  const page = "embed/index.html", before = fs.readFileSync(page, "utf8");
  const app = fs.readFileSync("assets/app.js", "utf8");
  const grab = (re, what) => { const m = app.match(re); if (!m) throw new Error(`embed: could not find ${what} in assets/app.js`); return m; };
  const [, FALL, CHILLY] = grab(/const FALL=(\d+), CHILLY=(\d+);/, "FALL/CHILLY");
  const STALE_MS = vm.runInNewContext(grab(/const STALE_MS=([\d*]+);/, "STALE_MS")[1]);
  // the cartoon iguana from the scene animation: its markup from index.html, the crest spikes
  // that app.js draws into it, and its three colour sets from home.css
  const index = fs.readFileSync("index.html", "utf8"), css = fs.readFileSync("assets/home.css", "utf8");
  const igStart = index.indexOf('<g class="ig" id="ig">');
  if (igStart < 0) throw new Error('embed: no <g class="ig" id="ig"> in index.html');
  const crestCtx = {};
  vm.runInNewContext(grab(/let d="";for\(.*?\}\n/, "the crest loop")[0] + ";out=d", crestCtx);
  const iguana = index.slice(igStart, closeIndex(index, "g", igStart + 22) + 4)
    .replace(/<path id="(crest|crestFrost)"/g, (m, id) => `<path id="${id}" d="${crestCtx.out}"`);
  const pal = sel => {
    const m = css.match(new RegExp("^" + sel.replace(/[.:]/g, "\\$&") + "\\{([^}]*)\\}", "m"));
    if (!m) throw new Error(`embed: no ${sel} rule in home.css`);
    return m[1].split(";").filter(d => /^\s*--(ig|ig2|belly):/.test(d)).map(d => d.trim()).join(";");
  };
  const palette = `.igsvg{${pal(":root")}}body.chilly .igsvg{${pal("body.chilly")}}body.cold .igsvg{${pal("body.cold")}}`;
  const KEYS = ["q", "yes", "notyet", "no", "why_cold", "why_chilly", "why_warm", "checking", "map_stale", "embed_credit"];
  const strings = {};
  for (const lang of ["en", "es"]) {
    strings[lang] = {};
    for (const k of KEYS) if (base.I18N[lang][k] !== undefined) strings[lang][k] = base.I18N[lang][k];
  }
  for (const k of KEYS) if (EN[k] === undefined) throw new Error(`embed: i18n.js has no English "${k}"`);
  const data = JSON.stringify({ FALL: +FALL, CHILLY: +CHILLY, STALE_MS, strings }).replace(/<\//g, "<\\/");
  let html = before
    .replace(/(<script id="embed-data" type="application\/json">)[\s\S]*?(<\/script>)/, (m, a, b) => a + data + b)
    .replace(/(<!--@shared-iguana-->)[\s\S]*?(<!--@end-->)/, (m, a, b) => a + iguana + b)
    .replace(/(\/\*@shared-palette\*\/)[\s\S]*?(\/\*@end\*\/)/, (m, a, b) => a + palette + b);
  // English text for anyone whose browser does not run the script
  html = html.replace(/(<p class="q" id="q">)[^<]*(<\/p>)/, `$1${EN.q}$2`)
    .replace(/(<p class="why" id="why">)[^<]*(<\/p>)/, `$1${EN.checking}$2`)
    .replace(/(id="cr">)[^<]*(<\/a>)/, `$1${EN.embed_credit}$2`);
  if (html !== before) { stale.push(page); if (!check) fs.writeFileSync(page, html); }
}

if (skipped.size) console.log("Left to the page script (has {placeholders}):", [...skipped].join(", "));
if (missing.size) console.log("WARNING: data-i18n keys missing from i18n.js:\n  " + [...missing].join("\n  "));
if (check) {
  if (stale.length) { console.log("Out of date: " + stale.join(", ") + ". Run node scripts/prerender.js"); process.exit(1); }
  console.log("All pages up to date.");
} else console.log(stale.length ? "Updated: " + stale.join(", ") : "No changes.");
