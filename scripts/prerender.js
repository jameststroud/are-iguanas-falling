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
const fs = require("fs");
const vm = require("vm");

const PAGES = ["index.html", "cold.html", "why.html", "seen.html", "who.html", "press.html"];
// Elements filled by a page's own inline script: page -> ids
const SCRIPTED = { "who.html": ["people", "jamesInfo"], "press.html": ["newsCold", "newsEvo", "files"] };

// A tiny stand-in for the browser, enough for i18n.js and the inline roster/news scripts.
function sandbox() {
  const els = {};
  const el = () => ({ innerHTML: "", textContent: "", hidden: false, dataset: {}, style: {},
    appendChild() {}, setAttribute() {}, addEventListener() {}, classList: { toggle() {}, add() {}, remove() {} } });
  const ctx = {
    console, Date, Intl, String, Array, Object, JSON, Math,
    localStorage: { getItem: () => "en", setItem() {} },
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

for (const page of PAGES) {
  const before = fs.readFileSync(page, "utf8");
  let html = fill(before, /<([a-zA-Z][\w-]*)\b[^>]*?\sdata-i18n="([^"]+)"[^>]*>/g, key => {
    if (!(key in EN)) { missing.add(`${page}: ${key}`); return null; }
    if (/\{\w+\}/.test(EN[key])) { skipped.add(key); return null; }
    return EN[key];
  });

  // alt="" and aria-label="" set by i18n.js from data-i18n-alt / data-i18n-aria
  html = html.split(/(<script\b[\s\S]*?<\/script>)/i).map((part, i) => i % 2 ? part :
    part.replace(/<[a-zA-Z][\w-]*\b[^>]*\sdata-i18n-(alt|aria)="([^"]+)"[^>]*>/g, (tag, kind, key) => {
      if (!(key in EN)) { missing.add(`${page}: ${key}`); return tag; }
      const attr = kind === "alt" ? "alt" : "aria-label";
      const val = EN[key].replace(/&/g, "&amp;").replace(/"/g, "&quot;");
      const re = new RegExp(`(\\s${attr}=")[^"]*(")`);
      return re.test(tag) ? tag.replace(re, `$1${val}$2`) : tag.replace(/\s*\/?>$/, m => ` ${attr}="${val}"${m}`);
    })).join("");

  if (SCRIPTED[page]) {
    const { ctx, els } = sandbox();
    const inline = [...before.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    for (const code of inline) vm.runInContext(code, ctx, { filename: page });
    for (const id of SCRIPTED[page]) {
      if (!els[id] || !els[id].innerHTML) throw new Error(`${page}: the script drew nothing into #${id}`);
      html = fill(html, new RegExp(`<([a-zA-Z][\\w-]*)\\b[^>]*?\\sid="(${id})"[^>]*>`, "g"), () => els[id].innerHTML);
    }
  }

  if (html !== before) {
    // The page's readable text changed: move the Article's dateModified (why.html) to today
    html = html.replace(/("dateModified": ")[^"]*(")/, `$1${new Date().toISOString().slice(0, 10)}$2`);
    stale.push(page);
    if (!check) fs.writeFileSync(page, html);
  }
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
