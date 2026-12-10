// Writes sitemap.xml: one entry per public page, at the page's own canonical URL,
// with lastmod = the date of the last commit that changed that page (today, if the
// page has uncommitted changes, e.g. when run by the workflow right after prerender.js).
// Run from the repo root: node scripts/make_sitemap.js
// Needs full git history (actions/checkout with fetch-depth: 0).
const fs = require("fs");
const { execFileSync } = require("child_process");

// Every public page. Not listed on purpose: iykyk.html (full-screen animation opened
// from the Live tab), animations/ (unlinked reserve pages), stats/ (private, noindex).
const EN = ["index.html", "cold.html", "why.html", "seen.html", "who.html", "press.html"];
const PAGES = [...EN, ...EN.map(p => "es/" + p)]; // es/: the Spanish copies made by prerender.js

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const today = new Date().toISOString().slice(0, 10);

const urls = PAGES.map(f => {
  const html = fs.readFileSync(f, "utf8");
  const m = html.match(/<link rel="canonical" href="([^"]+)">/);
  if (!m) throw new Error(f + " has no canonical link");
  const dirty = git("status", "--porcelain", "--", f) !== "";
  const lastmod = dirty ? today : git("log", "-1", "--format=%cs", "--", f) || today;
  return `  <url>\n    <loc>${m[1]}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
});

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
const old = fs.existsSync("sitemap.xml") ? fs.readFileSync("sitemap.xml", "utf8") : "";
if (xml !== old) { fs.writeFileSync("sitemap.xml", xml); console.log("sitemap.xml updated"); }
else console.log("sitemap.xml unchanged");
