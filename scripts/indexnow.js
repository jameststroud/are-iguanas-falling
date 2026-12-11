// Tells search engines that use IndexNow (Bing, which feeds ChatGPT search, Copilot and DuckDuckGo;
// also Yandex, Naver, Seznam) which public pages changed, so they recrawl them soon instead of whenever.
// https://www.indexnow.org/documentation
//
// Run from the repo root, after the workflow's commit is pushed:
//   node scripts/indexnow.js <commit>            pages changed between <commit> and HEAD
//   node scripts/indexnow.js                     every public page (no commit, or one git doesn't know)
//   node scripts/indexnow.js <commit> --dry-run  print what it would send, send nothing
// The key is the name and content of the <32 hex characters>.txt file at the repo root. It is public on
// purpose: search engines fetch it from the site to check that the ping really comes from us.
// Never fails the workflow: problems are printed and it exits 0.
const fs = require("fs");
const { execFileSync } = require("child_process");

// The same public pages as scripts/make_sitemap.js
const EN = ["index.html", "cold.html", "why.html", "seen.html", "who.html", "press.html"];
const PAGES = [...EN, ...EN.map(p => "es/" + p)];

const args = process.argv.slice(2), dry = args.includes("--dry-run");
const from = args.find(a => !a.startsWith("--")) || "";
const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

(async () => {
  try {
    const keyFile = fs.readdirSync(".").find(f => /^[0-9a-f]{32}\.txt$/.test(f));
    if (!keyFile) { console.log("IndexNow: no key file at the repo root, nothing sent"); return; }
    const key = fs.readFileSync(keyFile, "utf8").trim();
    if (key + ".txt" !== keyFile) { console.log(`IndexNow: ${keyFile} must contain its own name (without .txt), nothing sent`); return; }

    let files = PAGES;
    if (/^[0-9a-f]{7,40}$/.test(from) && !/^0+$/.test(from)) {
      try { files = git("diff", "--name-only", from, "HEAD", "--", ...PAGES).split("\n").filter(Boolean); }
      catch (e) { console.log(`IndexNow: git doesn't know ${from}, sending every page`); }
    }
    const urls = files.map(f => {
      const m = fs.readFileSync(f, "utf8").match(/<link rel="canonical" href="([^"]+)">/);
      return m && m[1];
    }).filter(Boolean);
    if (!urls.length) { console.log("IndexNow: no public page changed, nothing sent"); return; }

    const host = new URL(urls[0]).host;
    const body = { host, key, keyLocation: `https://${host}/${keyFile}`, urlList: urls };
    if (dry) { console.log("IndexNow (dry run), would send:\n" + JSON.stringify(body, null, 1)); return; }
    const r = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(body)
    });
    // 200 and 202 mean received. 403: key file not found on the site yet (e.g. GitHub Pages still deploying)
    console.log(`IndexNow: sent ${urls.length} page(s), answer ${r.status} ${r.statusText}\n  ${urls.join("\n  ")}`);
  } catch (e) {
    console.log("IndexNow: not sent: " + e.message);
  }
})();
