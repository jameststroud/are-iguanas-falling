// Makes the shareable graphics from the site's own artwork, colours and fonts:
//   assets/press/cold-snap/   cold-snap graphics, English and Spanish, in three sizes
//                             1920x1080 (TV, X), 1080x1350 (Instagram feed), 1080x1920 (Stories)
//   social/profile-pic/       Instagram profile picture options, 1080x1080, each with a
//                             110 px circular preview (not linked from the site)
// Dev tool only; the site does not use it. From the repo folder:
//   npm install playwright && npx playwright install chromium   (first time only)
//   node scripts/make_graphics.js
//
// Nothing is drawn by hand here. The night scene and the cartoon iguana are copied from the
// "Live iguana-cast" scene in index.html (with the crest spikes and snowflakes that assets/app.js
// draws into it), the colours come from assets/site.css and assets/home.css, the fonts are the
// self-hosted Archivo files in assets/fonts/, and the Spanish is the existing wording in
// assets/i18n.js. Redraw the iguana in index.html and re-run this to update every graphic.
const { chromium } = require("playwright");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const index = read("index.html"), app = read("assets/app.js"), home = read("assets/home.css");
const site = read("assets/site.css");

// ---- artwork from index.html --------------------------------------------------------------
const sceneStart = index.indexOf('<svg class="scene"');
const sceneEnd = index.indexOf("</svg>", sceneStart) + 6;
if (sceneStart < 0) throw new Error('no <svg class="scene"> in index.html');
const crestCtx = {};
vm.runInNewContext(app.match(/let d="";for\(.*?\}\n/)[0] + ";out=d", crestCtx);
const flakeCtx = {};
vm.runInNewContext("out=" + app.match(/\$\("flakes"\)\.innerHTML=(Array\.from\(.*?\)\.join\(""\));/)[1], flakeCtx);
// the scene's inner markup, ready to drop into a new <svg>; ids made unique per copy
function sceneInner(tag) {
  return index.slice(index.indexOf(">", sceneStart) + 1, sceneEnd - 6)
    .replace(/<title[\s\S]*?<\/title>/, "")
    .replace(/<path id="(crest|crestFrost)"/g, (m, id) => `<path id="${id}" d="${crestCtx.out}"`)
    .replace('<g class="flake" fill="#fff" id="flakes"></g>', `<g class="flake" fill="#fff">${flakeCtx.out}</g>`)
    .replace(/\bid="([\w-]+)"/g, `id="$1-${tag}"`)
    .replace(/url\(#([\w-]+)\)/g, `url(#$1-${tag})`);
}
const igStart = index.indexOf('<g class="ig" id="ig">');
const iguanaInner = index.slice(igStart, index.indexOf("</g></g>", igStart) + 8)
  .replace(/<path id="(crest|crestFrost)"/g, (m, id) => `<path d="${crestCtx.out}"`)
  .replace(/ id="ig"/, "");

// ---- colours ------------------------------------------------------------------------------
const vars = (css, sel) => {
  const m = css.match(new RegExp("^" + sel.replace(/[.:]/g, "\\$&") + "\\{([^}]*)\\}", "m"));
  if (!m) throw new Error(`no ${sel} rule`);
  return Object.fromEntries([...m[1].matchAll(/--([\w-]+):([^;]+)/g)].map(x => [x[1], x[2].trim()]));
};
const light = v => (v.match(/^light-dark\(([^,]+),/) || [, v])[1].trim(); // the light-mode half
const SITE = vars(site, ":root"), HOME = vars(home, ":root"), CHILLY = vars(home, "body.chilly");
const COLD = Object.fromEntries(Object.entries(Object.assign({}, ...[...home.matchAll(/^body\.cold\{([\s\S]*?)\}/gm)]
  .map(m => Object.fromEntries([...m[1].matchAll(/--([\w-]+):([^;]+)/g)].map(x => [x[1], x[2].trim()]))))).map(([k, v]) => [k, light(v)]));
const C = {
  ink: light(SITE.ink), soft: light(SITE.soft), bg: light(SITE.bg), hot: SITE.hot, ice: SITE.ice,
  coldBg: COLD.bg, coldLine: COLD.line,
  yes: "#2f7fc0", // the YES blue of the link cards (scripts/make_og.py)
};

// ---- Spanish wording from assets/i18n.js --------------------------------------------------
const i18n = { window: {} }; i18n.window = i18n;
vm.runInNewContext(read("assets/i18n.js"), Object.assign(i18n, { document: { documentElement: {}, querySelectorAll: () => [], addEventListener() {} },
  localStorage: { getItem: () => "en", setItem() {} }, navigator: { language: "en" } }));
const ES = i18n.I18N.es;

// ---- pose CSS: the same classes the site's animation uses ---------------------------------
const POSE = `
.shades,.spark,.mouth,.puff,.unflip,.scarf,.frost,.brow{opacity:0}
.ice{transform-box:fill-box;transform-origin:50% 0;transform:scaleY(0)}
.zzz{font-family:"Archivo Black";fill:#e8eefc}
.flake{opacity:0}
.cold .frost{opacity:1}.cold .ice{transform:none}.cold .brow{opacity:1}.cold .flake{opacity:1}
.chilly .scarf{opacity:1}.chilly .brow{opacity:.8}
.warm .shades{opacity:1}
.asleep .unflip{opacity:1}
`;
const pal = p => `--sky1:${p.sky1};--sky2:${p.sky2};--ground:${p.ground || HOME.ground};--ig:${p.ig};--ig2:${p.ig2};--belly:${p.belly}`;

// The night scene with the frozen iguana falling from the branch (upside down, as in the
// site's YES animation). viewBox picks the part of the scene to show.
function fallingScene(tag, viewBox, fallY = 318) { // x moved right of the trunk, so it falls clear of it
  return `<svg class="cold" viewBox="${viewBox}" preserveAspectRatio="xMidYMid slice" style="${pal(COLD)}" aria-hidden="true">${
    sceneInner(tag)
      .replace('<g transform="translate(318,180)">', `<g transform="translate(400,${fallY}) rotate(180 -58 4)">`)
  }</svg>`;
}

const FONTS = ["ArchivoBlack-Regular", "Archivo-Regular", "Archivo-Bold"].map(f => "file://" + path.join(ROOT, "assets/fonts", f + ".woff2"));
const HEAD = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Archivo Black";src:url(${FONTS[0]})}
@font-face{font-family:Archivo;src:url(${FONTS[1]});font-weight:400}
@font-face{font-family:Archivo;src:url(${FONTS[2]});font-weight:700}
*{box-sizing:border-box;margin:0}
html,body{width:var(--w);height:var(--h);overflow:hidden}
body{font-family:Archivo,sans-serif;color:${C.ink};background:${C.coldBg}}
${POSE}
`;

// ---- cold-snap graphics -------------------------------------------------------------------
const URL_TEXT = "areiguanasfallinginflorida.com";
const CREDIT = "Stroud Lab, Georgia Tech";
const TEXT = {
  en: { q1: "Cold tonight?", q2: "Are iguanas falling?" },
  es: { q1: "", q2: ES.share_q }, // "¿Se caen las iguanas?" (no Spanish for "Cold tonight?" yet)
};

function coldSnap(w, h, lang) {
  const t = TEXT[lang];
  const card = `border-radius:${Math.round(w / 40)}px;overflow:hidden;box-shadow:0 0 0 3px ${C.coldLine}`;
  const url = `<div class="url"><i></i><span>${URL_TEXT}</span></div>`;
  const credit = `<p class="cr">${CREDIT}</p>`;
  const head = `<h1>${t.q1 ? `<span class="q1">${t.q1}</span>` : ""}<span class="q2">${t.q2}</span></h1>`;
  let css, body;
  if (w > h) { // 1920x1080: words on the left, scene on the right, URL across the bottom
    css = `.page{position:absolute;inset:0;padding:96px 110px 84px}
      h1{position:absolute;left:110px;top:${lang === "es" ? 180 : 200}px;width:860px;font:400 ${lang === "es" ? 150 : 120}px/1.02 "Archivo Black";letter-spacing:-1.5px}
      .q1{display:block;color:${C.ink};font-size:96px;margin-bottom:26px}.q2{display:block;color:${C.yes}}
      .scene{position:absolute;right:110px;top:96px;width:800px;height:640px;${card}}.scene svg{width:100%;height:100%;display:block}
      .url{position:absolute;left:110px;right:110px;bottom:84px;display:flex;align-items:center;gap:30px}
      .url i{width:14px;height:96px;border-radius:7px;background:${C.hot};flex:none}
      .url span{font:700 92px/1 Archivo;letter-spacing:-1px}
      .cr{position:absolute;right:110px;top:770px;font:700 34px/1 Archivo;color:${C.soft}}`;
    body = `${head}<div class="scene">${fallingScene("a", "0 0 600 480")}</div>${credit}${url}`;
  } else { // portrait: words, scene, URL, credit stacked; Stories keep clear of the top and bottom 250 px
    const story = h / w > 1.6;
    const top = story ? 260 : 80, bottom = story ? 270 : 70;
    const sceneH = story ? 900 : 690;
    css = `.page{position:absolute;inset:${top}px 60px ${bottom}px;display:flex;flex-direction:column;gap:${story ? 46 : 34}px}
      h1{font:400 ${story ? (lang === "es" ? 128 : 112) : (lang === "es" ? 104 : 96)}px/1.04 "Archivo Black";letter-spacing:-1px}
      .q1{display:block;color:${C.ink};font-size:${story ? 78 : 72}px;margin-bottom:14px}.q2{display:block;color:${C.yes}}
      .scene{height:${sceneH}px;flex:none;${card}}.scene svg{width:100%;height:100%;display:block}
      .url{display:flex;align-items:center;gap:22px;margin-top:auto}
      .url i{width:12px;height:76px;border-radius:6px;background:${C.hot};flex:none}
      .url span{font:700 64px/1 Archivo;letter-spacing:-1.5px;white-space:nowrap}
      .cr{font:700 32px/1 Archivo;color:${C.soft};padding-left:34px;margin-top:-14px}`;
    const vb = story ? "0 -100 600 562" : "0 22 600 431";
    body = `${head}<div class="scene">${fallingScene("a", vb)}</div>${url}${credit}`;
  }
  return `${HEAD}${css}</style></head><body style="--w:${w}px;--h:${h}px"><div class="page">${body}</div></body></html>`;
}

// ---- profile pictures ---------------------------------------------------------------------
// One subject filling about 70% of the circle Instagram crops to, strong contrast, no text.
// viewBox of the iguana's own drawing: x -238..118, y -36..34 (centre about -60, 0)
function iguanaSvg(cls, palette, transform, viewBox) {
  return `<svg class="${cls}" viewBox="${viewBox}" style="${pal(palette)}" aria-hidden="true"><g transform="${transform}">${iguanaInner}</g></svg>`;
}
const HEAD_VB = "28 -60 120 120"; // the head end of the iguana, centred
const PROFILE = {
  // 1: head and dewlap with the sunglasses, NO-night green on sunny sky blue (the favicon's colours)
  "1-shades": { bg: "#8fd3ef", svg: iguanaSvg("warm", HOME, "", "26 -52 116 104") },
  // 2: the icy-blue frozen iguana's head on the night sky
  "2-frozen": { bg: HOME.sky2, svg: iguanaSvg("cold", COLD, "", "26 -52 116 104") },
  // 3: head in the red NOT YET scarf, on the warm cream background
  "3-scarf": { bg: C.bg, svg: iguanaSvg("chilly", CHILLY, "", "26 -52 116 104") },
  // 4: the whole iguana, belly-up and frozen, curled into the circle by the night-scene sky
  "4-whole": { bg: COLD.sky2, svg: iguanaSvg("cold", COLD, "rotate(-35 -60 0)", "-205 -150 290 290") },
};
function profile(p, circle) {
  return `${HEAD}.wrap{position:absolute;inset:0;background:${p.bg};${circle ? "border-radius:50%" : ""}}
    .wrap svg{position:absolute;inset:0;width:100%;height:100%}</style></head>
    <body style="--w:1080px;--h:1080px;background:${circle ? "transparent" : p.bg}"><div class="wrap">${p.svg}</div></body></html>`;
}

// ---- render -------------------------------------------------------------------------------
(async () => {
  const only = process.argv[2]; // "cold-snap" or "profile" to make just one set
  const browser = await chromium.launch();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "graphics-"));
  async function shot(html, w, h, out, opts = {}) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: opts.scale || 1 });
    const f = path.join(tmp, "page.html"); fs.writeFileSync(f, html);
    await page.goto("file://" + f); await page.evaluate(() => document.fonts.ready);
    if (!(await page.evaluate(() => document.fonts.check('40px "Archivo Black"')))) throw new Error("fonts did not load");
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await page.screenshot({ path: out, omitBackground: !!opts.transparent });
    await page.close();
    console.log("wrote", path.relative(ROOT, out));
  }
  if (only !== "profile") {
    for (const [w, h] of [[1920, 1080], [1080, 1350], [1080, 1920]])
      for (const lang of ["en", "es"])
        await shot(coldSnap(w, h, lang), w, h, path.join(ROOT, "assets/press/cold-snap", `cold-snap-${w}x${h}-${lang}.png`));
  }
  if (only !== "cold-snap") {
    for (const [name, p] of Object.entries(PROFILE)) {
      await shot(profile(p, false), 1080, 1080, path.join(ROOT, "social/profile-pic", `profile-${name}.png`));
      // 110 px circular preview, as Instagram shows it on a profile page
      await shot(profile(p, true), 1080, 1080, path.join(ROOT, "social/profile-pic", `profile-${name}-preview-110.png`), { scale: 110 / 1080, transparent: true });
    }
  }
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
})();
