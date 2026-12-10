# Are iguanas falling?

A one-question website: is it cold enough tonight for iguanas to fall out of the trees in Florida?

From the Stroud Lab at Georgia Tech.

## What's in here

| File | What it does |
|---|---|
| `index.html` | Tab 1, "Live iguana-cast" (the home page): the question, YES/NO answer with a small cartoon iguana, a tracker (cities in the falling zone, last update), ZIP check, share button, and the live map of tonight's lows |
| `cold.html` | Tab 2, "Make it cold!": the cold-snap simulator (a slider for tonight's low in Miami that moves every place on the map by the same amount) and the animated cartoon, which follows the slider: sunglasses when warm, scarf when chilly, falls when it reaches 44°F |
| `why.html` | Tab 3, "Why do iguanas fall?": the biology, "Are iguanas adapting?", and the photo slideshow |
| `seen.html` | Tab 4, "Did you see one fall?": what to do if you find one, how to post it on iNaturalist, the Instagram card, Story stickers and the "Seen on Instagram" gallery |
| `assets/app.js` | The script behind the four tab pages (forecast, maps, cartoon, simulator, ZIP, share image, slideshow, gallery). Every tab page loads it; each page simply lacks the parts it doesn't show |
| `assets/home.css` | Styles for the four tab pages |
| `assets/nav.js` | The phone menu button in the top bar (every page) |
| `assets/instagram.js` | **Your hand-picked Instagram posts** for the "Seen on Instagram" gallery on `seen.html`. Paste post links there (instructions at the top of the file) |
| `assets/stickers/` | Transparent Instagram Story stickers (made by `scripts/make_stickers.py`) |
| `press.html` | Press & contact page for reporters: media contact and Georgia Tech press office, "In the news" coverage list, pitch, story angles, key facts with citations, bio, downloadable graphics. Linked as "Press & contact" in every footer |
| `assets/press/` | Press-kit downloads: link cards, square logo, transparent iguana, YES/NO screenshots (and your headshot, once uploaded) |
| `assets/press/cold-snap/` | Cold-snap graphics for reporters and social media, in English and Spanish: 1920×1080 (TV, X), 1080×1350 (Instagram feed), 1080×1920 (Stories). Listed under Graphics on `press.html` |
| `scripts/make_graphics.js` | Redraws the cold-snap graphics (and the Instagram profile-picture options in `social/profile-pic/`) from the iguana scene in `index.html`, the site's colours and the fonts in `assets/fonts/`. Dev tool; needs Playwright: `node scripts/make_graphics.js` |
| `scripts/press_screenshots.js` | Optional dev tool that re-takes the two press screenshots with Playwright |
| `assets/people/` | Profile photos for "Who are we?": `james_profile.jpg`, `guillermo_profile.jpg`, `taylor_profile.jpg`, `emma_profile.jpg` (see the README in that folder) |
| `assets/photos/` | Iguana photos for the home page slideshow. Captions, order and credits are in `assets/photos/slides.js`; web-sized copies are made automatically (see the README in that folder) |
| `who.html` | "Who are we?" page. Lab roster is near the bottom of the file (`PEOPLE` and `ALUMNI`) |
| `assets/i18n.js` | Every piece of English and Spanish text on the site. Edit wording here |
| `assets/analytics.js` | GoatCounter visit counter and event tracking. Your GoatCounter code goes at the top |
| `stats/` | Private visitor dashboard (see Visitor counts below) |
| `assets/fl-zips.json` | Florida ZIP codes (1,473) with latitude, longitude and place name, for the ZIP code forecast. From GeoNames, CC BY 4.0 |
| `assets/stroud-lab-logo.png` | Stroud Lab @ Georgia Tech logo (1600 px wide, transparent). On the home page it replaces the site name at the top left of the menu bar; the other pages show it in the footer (on a white card, so it reads in dark mode), and bottom right of the share image |
| `iykyk.html` | Retro "arepublixchickentendersubsonsale.com style" falling-iguana animation (photo cut-outs, embedded). Opens full screen from a button under the answer on the Live tab when the answer is YES, and from the Make it cold! tab whenever its slider is at 44°F or below |
| `assets/site.css` | Shared look (colours, fonts, top bar, tabs, buttons). The four tabs sit under the top bar on computers and along the bottom of the screen on phones; every page has the same tab bar, so to rename a tab change `tab_live`, `tab_cold`, `tab_why` or `tab_seen` in `assets/i18n.js` |
| `animations/` | Three reserve animations (field guide, thermal camera, night silhouette). Not linked from the site; visit `/animations/` to see them |
| `scripts/update_forecast.py` | Pulls overnight lows (Open-Meteo) and this winter's iNaturalist reports, writes `status.json` and `falls.json`, swaps the preview image, posts to Bluesky on a NO→YES flip |
| `falls.json` | This winter's fallen-iguana reports for the map: total count, number hidden for privacy, and public points (2-decimal coordinates, date, observation link) |
| `scripts/prerender.js` | Copies the English text from `assets/i18n.js` (and the roster and news lists) into the HTML of the six pages, so search engines can read it without running JavaScript. Visitors see no difference: the page scripts write the same text over it, or Spanish |
| `es/` | The Spanish copies of the six main pages (`/es/`, `/es/why.html` ...), **generated** by `scripts/prerender.js` from the English pages: same pages, Spanish text written in, and a Spanish title, description and link-preview card (`og-image-es.png`), so a link shared from the Spanish site previews in Spanish in WhatsApp and the like. Edit the English page, never these files; the Spanish titles and descriptions are in `ES_META` in `scripts/prerender.js`. Spanish visitors to an English page (Spanish chosen before, phone set to Spanish, or `?lang=es`) are sent to its Spanish copy, and the Español/English button switches between the two |
| `.github/workflows/prerender.yml` | Runs `prerender.js` and `make_sitemap.js` whenever `assets/i18n.js` or a page changes on `main`, and commits the result |
| `embed/index.html` | The embeddable widget ("Are iguanas falling tonight?" for other sites, in an `<iframe>`): tonight's answer, one line of context and a credit. Its strings and forecast thresholds are copied in from `assets/i18n.js` and `assets/app.js` by `scripts/prerender.js` |
| `assets/press/embed-snippets.html` | Copy-paste embed code, with live previews, for the press kit |
| `assets/fonts/` | Archivo and Archivo Black, cut down to Latin letters (woff2), used only by the widget so it loads nothing from Google (SIL Open Font License) |
| `robots.txt`, `sitemap.xml` | For search engines. `sitemap.xml` is written by `scripts/make_sitemap.js` (the six public pages, each with the date it last changed) |
| `.github/workflows/update.yml` | Runs that script once a day, at 20:43 UTC (3:43 PM in Florida in winter, 4:43 PM in summer). Change the `cron` line to change the time; run it by hand any time from the Actions tab |
| `inaturalist-description.md` | Text to paste into the iNaturalist project. Not used by the site |
| `og-yes.png`, `og-no.png` | 1200×630 link-preview cards (what Bluesky, X, iMessage etc. show) |
| `og-image.png` | The card the pages actually point to. The daily job copies the YES or NO card here whenever the answer changes |
| `og-yes-es.png`, `og-no-es.png`, `og-image-es.png` | The same in Spanish, for the pages in `es/`; the daily job swaps `og-image-es.png` alongside `og-image.png` |
| `favicon.svg`, `apple-touch-icon.png` | Browser-tab and phone home-screen icons |
| `scripts/make_og.py` | Redraws the preview cards and icons. Only needed if you change the artwork or wording (see below) |
| `scripts/fonts/` | Archivo and Archivo Black (SIL Open Font License), used by `make_og.py` |

`status.json` and `falls.json` are written by the workflow; you never need to make them.

## After editing a shared file

Every page loads `assets/site.css`, `assets/i18n.js` and `assets/analytics.js` with a version number, e.g. `assets/i18n.js?v=20261117a`. Browsers keep these files for about 10 minutes, so after you change one of them, bump the version in all three pages (`index.html`, `who.html`, `press.html`); a search-and-replace of the old `?v=` value is enough. Otherwise visitors can briefly see a new page with an old text file, which shows raw labels like `map_how`.

## Search engines

The text on every page comes from `assets/i18n.js`, but it is also written into each page's HTML, so Google and Bing can read it without running JavaScript. After you edit `assets/i18n.js`, the roster in `who.html` or the news list in `press.html` on `main`, the "Prerender English text" workflow does this for you within a minute or two and commits it. On your own computer: `node scripts/prerender.js`, then `node scripts/make_sitemap.js`.

## Embeddable widget

TV stations, weather blogs and news sites can show tonight's answer on their own pages. The widget lives at `/embed/` and reads the same `status.json` as the home page, with the same rule (the coldest of the 11 cities; YES at 44°F and below, NOT YET up to 60°F). It sets no cookies, loads no analytics and makes no requests outside this site. If `status.json` is more than a day old it shows that forecast with the "may be out of date" note; unlike the home page, it does not ask Open-Meteo itself, so other sites' readers never send requests there.

Options, added to the `src` address: `size=small` (300×250, the default) or `size=wide` (728×120); `lang=es`; `units=c`. The page has `noindex` and a canonical link to the home page, and is not in `sitemap.xml`, so search engines send people to the real site.

The link under each `<iframe>` is part of the code on purpose: links inside an iframe don't count as links from the host site, but this one does. Live previews of all four are in `assets/press/embed-snippets.html`.

English, 300×250:

```html
<iframe src="https://www.areiguanasfallinginflorida.com/embed/?size=small" width="300" height="250" style="display:block;border:0;max-width:100%" title="Are iguanas falling? Live forecast" loading="lazy"></iframe>
<p style="margin:4px 0 0;font-size:14px"><a href="https://www.areiguanasfallinginflorida.com/">Are iguanas falling? Live forecast from the Stroud Lab</a></p>
```

English, 728×120:

```html
<iframe src="https://www.areiguanasfallinginflorida.com/embed/?size=wide" width="728" height="120" style="display:block;border:0;max-width:100%" title="Are iguanas falling? Live forecast" loading="lazy"></iframe>
<p style="margin:4px 0 0;font-size:14px"><a href="https://www.areiguanasfallinginflorida.com/">Are iguanas falling? Live forecast from the Stroud Lab</a></p>
```

Español, 300×250:

```html
<iframe src="https://www.areiguanasfallinginflorida.com/embed/?size=small&amp;lang=es" width="300" height="250" style="display:block;border:0;max-width:100%" title="¿Se caen las iguanas?" loading="lazy"></iframe>
<p style="margin:4px 0 0;font-size:14px"><a href="https://www.areiguanasfallinginflorida.com/">Are iguanas falling? Live forecast from the Stroud Lab</a></p>
```

Español, 728×120:

```html
<iframe src="https://www.areiguanasfallinginflorida.com/embed/?size=wide&amp;lang=es" width="728" height="120" style="display:block;border:0;max-width:100%" title="¿Se caen las iguanas?" loading="lazy"></iframe>
<p style="margin:4px 0 0;font-size:14px"><a href="https://www.areiguanasfallinginflorida.com/">Are iguanas falling? Live forecast from the Stroud Lab</a></p>
```

The credit line inside the widget (`embed_credit` in `assets/i18n.js`) and the link text under it have no Spanish version yet, so the Spanish widget shows them in English.

## v1 launch (December 2026): what is switched off

To keep v1 simple, these are off the live site but kept:

- **Classroom page** and its nav/footer links, and the **Report a fall** nav link: removed from `main`. The full earlier site, including `classroom.html`, is on the `archive/v1-full-site` branch. To bring the classroom back: `git checkout archive/v1-full-site -- classroom.html`, then re-add the nav and footer links.
- **"Seen one fall?"** iNaturalist band and counter: replaced by the "Did you see one fall?" tab (`seen.html`). The old band is on the `archive/v1-full-site` branch.
- **Earlier lab roster** (lab manager, students, undergraduates, alumni): on the `archive/v1-full-site` branch, in `who.html`.

## Settings you might change

- Thresholds: top of the script in `index.html`. `FALL = 44` means a low of 44°F or below shows YES; `CHILLY = 60`: from 45°F to 60°F the iguana is chilly and sluggish with no sunglasses; above 60°F it basks in sunglasses.
- iNaturalist project: `INAT_PROJECT` in `scripts/update_forecast.py`. The counter counts observations since 1 November each winter.
- Lab photos: upload images to `assets/people/` and add `photo:"assets/people/name.jpg"` to that person in `who.html`.


## Press kit

- Wording: `assets/i18n.js`, keys starting `press_`.
- **Headshot:** upload a square photo as `assets/press/stroud-headshot.jpg`, then in `press.html` change `const HAS_HEADSHOT=false;` to `true`.
- **Contacts:** the media contact and press-office cards are near the top of `press.html` (`id="contact"`). Link straight to them with `press.html#contact`.
- **In the news:** the `NEWS` list near the bottom of `press.html`, newest first. Add an item with the outlet, date, headline, link and a note type (interview, quoted, TV interview, feature, article by James).
- Downloads list: the `FILES` array near the bottom of `press.html`.
- `make_og.py` also writes the logo, the transparent iguana and copies of the link cards into `assets/press/`.

## Temperature map

The Florida map on the home page is coloured by the forecast overnight low. Each day the job also fetches the low for 118 forecast points across the state (`GRID` in `scripts/update_forecast.py`, 2 extra Open-Meteo calls) and stores them as `grid` in `status.json`. The page interpolates between those points (inverse-distance weighting), clips the result to the Florida outline, and draws:

- **44°F and below** as one blue class (darker = colder), outlined in white;
- **above 44°F** as a ramp from pale cream (45°F) to deep orange (80°F), with a vertical scale bar to the right of the map;
- the **approximate northern range limit of green iguanas** as a dashed line (`RANGE` in `index.html`), traced from iNaturalist observations;
- the 11 cities (Key West, Miami, Fort Lauderdale, West Palm Beach, Port St. Lucie, Orlando, Tampa, Sarasota, Fort Myers, Naples, Sebring) with their lows, and the date in the top-right corner. To add or remove a city, edit `CITIES` in both `index.html` (with the side its label goes on) and `scripts/update_forecast.py`, in the same order.

If the grid fetch fails, the page colours the map from the 11 cities instead.

**The cartoon** is a night scene (moon, stars, the iguana asleep with "z z z"), since the forecast is the overnight low. Warm nights keep the sunglasses; chilly nights add the scarf; on a YES night the iguana wakes, shivers and falls.

**The answer** has three states: YES (44°F and below), an orange NOT YET. (45–60°F, the same "chilly" band as the cartoon and map iguanas, `CHILLY` in `index.html`) and NO (above 60°F). The big answer always shows the real forecast; the simulator further down never changes it. The share image follows the real forecast; Bluesky only ever posts on a YES.

**Picking a city.** Visitors can click a city on the map (or choose it from the "Pick a city" list under the map). The heading, YES/NO, explanation, cartoon iguana and the share image then follow that city's forecast; clicking it again, or choosing "All of Florida", goes back to the coldest city. The scale bar's captions (Basking, Sluggish, Iguana falling zone, Timber!) are the `zone_` keys in `assets/i18n.js`. Colours are set in `COLD_STOPS` and `WARM_STOPS` in `index.html`.

## ZIP code forecast

Under the big answer, visitors can type a Florida ZIP code. The page looks it up in `assets/fl-zips.json` (downloaded only when someone uses the box), interpolates the overnight low at that spot from the same forecast grid that colors the map, and switches the heading, YES/NO, explanation, cartoon, share image and map pin to that place. If the grid is missing it asks Open-Meteo for that one point instead.

- **Privacy:** the ZIP never leaves the visitor's browser. GoatCounter only records that a lookup happened (`zip-lookup`), not which ZIP.
- **North of the iguana range** (the dashed line), the answer is always NO, with a note that green iguanas don't usually live that far north, even if it is cold.
- **Links:** `?zip=33139` at the end of the address opens straight to that ZIP, e.g. `https://www.areiguanasfallinginflorida.com/?zip=33139`.
- **Data credit:** ZIP locations are from GeoNames (https://www.geonames.org/, CC BY 4.0); the credit line under the box is required by that license. To refresh the table, download `US.zip` from https://download.geonames.org/export/zip/ and keep the rows whose state code is `FL`.

## Map of reported falls

Each day the job fetches this winter's observations (since 1 November) from the iNaturalist project, 200 per page with a 1-second pause between pages, and writes `falls.json`. Obscured and private records (by the observer or because of the taxon) are never written with coordinates; they only add to the count. Public coordinates are rounded to 2 decimals (about 1 km).

On the home page each report is a small dark diamond on the Florida map (city forecasts stay round dots). Tapping one shows its date and a link to the observation. The counter and the markers both read `falls.json`, so they always agree, and a note under the map says how many reports are hidden for privacy. With no reports, there are no markers and no "Reported fall" legend entry.

## Visitor counts (GoatCounter)

GoatCounter counts visits without cookies or personal data. Until you add your code, nothing is loaded. If an ad blocker stops it, the site works as normal.

**Setting it up**

1. Sign up at https://www.goatcounter.com/signup (a free, donation-supported service). Pick a code, e.g. `iguanas`; your dashboard becomes `https://iguanas.goatcounter.com`.
2. In `assets/analytics.js`, change `var GOATCOUNTER_CODE = "GOATCOUNTER_CODE";` to your code, e.g. `var GOATCOUNTER_CODE = "iguanas";`. That one line covers every page.
3. Visit the site; pageviews appear in the dashboard within a few seconds (turn off your own ad blocker to check).

**Events counted** (they show up in the dashboard like pages):

| Event name | When |
|---|---|
| `share` | "Share tonight's answer" made an image |
| `sim-<n>` | Simulator slider released at n°F |
| `iykyk-sim` | iykyk button in the simulator |
| `unit-F`, `unit-C` | °F/°C switch |
| `lang-switch-to-es` / `lang-switch-to-en` | Language button |
| `inaturalist-click` | Any link to iNaturalist |
| `press-download-<file>` | A press-kit download |
| `classroom-visit` | Someone opened the Classroom page |

To count another button or link, add `data-track="some-name"` to it.

**Private dashboard: `/stats/`**

`www.areiguanasfallinginflorida.com/stats/` is a private visitor dashboard. It uses the same design as the lab site's dashboard, plus a US map, Florida and Spanish-language tiles, and the raw visit log. It is not linked from anywhere, search engines are told to skip it, and it shows only a lock screen until you paste a GoatCounter API key (make one under **User → API**, ticking **Read statistics** and **Export**). The key stays in your browser; it is never in this repository.

- Click **Stop counting my visits** once on each device and browser you use, so your own testing stays out of the numbers.
- Click any country, source, page, browser or system for a breakdown in a side panel.
- Events show in plain words (for example `sim-40` reads "Simulator set to 40°F"). A new `data-track` name shows as it is until a label is added in `eventLabel()` in `stats/dashboard.js`.
- Files: `stats/index.html`, `stats/dashboard.js`, `stats/dashboard.css`, and the map shapes in `stats/geo.json`.

**Numbers for NSF Broader Impacts reports**

- Quick totals: in the dashboard, set the date range to your reporting period. It shows total visits, visits per page (e.g. `/classroom.html`), the event counts above, and visitor locations by country and US state.
- Full export: in your GoatCounter site settings, use **Export** to download a ZIP of JSON files (you can set a start date). The CSV export only works if "Individual pageviews" is turned on in the site settings, so turn that on now if you'll want per-visit rows later.
- Useful lines for a report: total visits in the period, visits during named cold snaps, classroom page visits, share images made, and iNaturalist click-throughs (alongside the iNaturalist observation count on the home page).

## Cold-snap posts on Bluesky

When the answer flips from NO to YES, the daily job posts to the lab's Bluesky account: an English post with the YES card attached, and a Spanish reply. It posts at most once every 12 hours and never posts an "all clear". The wording is in `post_texts()` in `scripts/update_forecast.py`.

**Setting it up**

1. Log in to the lab's Bluesky account → **Settings → Privacy and security → App passwords → Add App Password**. Name it `iguana-bot`, leave "Allow access to your direct messages" off, and copy the password it shows (you only see it once).
2. In this repo: **Settings → Secrets and variables → Actions → New repository secret**, twice:
   - `BSKY_HANDLE`: the account handle, e.g. `stroudlab.bsky.social` (no @)
   - `BSKY_APP_PASSWORD`: the app password from step 1
3. Test it: **Actions → Update iguana forecast → Run workflow**, tick **dry_run**, Run. Open the run's log: the "Bluesky DRY RUN" lines show exactly what would be posted. Nothing is sent.

Without the secrets the job skips posting quietly. To stop posting, delete either secret (or revoke the app password in Bluesky).

`status.json` fields used for this: `answer` (`"yes"`/`"no"`), `coldest` (`{n, min}`) and `last_posted` (time of the last post).

**X/Twitter** is not wired up. As of November 2026 the X API is pay-per-use with no free posting tier (creating a post costs credits, more if it contains a link), so it would need a paid account.

## Share button

"Share tonight's answer" draws a 1080×1350 PNG in the browser (code in `index.html`, under `Share tonight's answer`). It always uses the real forecast, never the simulator, and follows the °F/°C switch. On phones it opens the system share sheet; elsewhere it shows a preview with **Download image** and **Copy text**. The wording lives in `assets/i18n.js` under the `share_` keys.

## Link previews (Open Graph)

Every page has `og:` and `twitter:` tags pointing at `og-image.png`. Social sites cache previews, so a link shared yesterday may keep showing yesterday's answer for a while; that's expected.

To change the cards: edit the text in `og_card()` in `scripts/make_og.py`, then on your computer run

```
pip install resvg-py
python scripts/make_og.py
```

and commit the new PNGs. If you redraw the iguana in `index.html`, copy the new paths into `make_og.py` too.

## Deploy

1. Upload everything to the repo (see the upload note below).
2. Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save.
3. Settings → Actions → General → Workflow permissions → **Read and write permissions** → Save.
4. Actions tab → "Update iguana forecast" → Run workflow. This creates the first `status.json`.
5. The site appears at https://www.areiguanasfallinginflorida.com/ within a few minutes.
6. Custom domain later: Settings → Pages → Custom domain, then point your DNS at GitHub Pages.

## Upload note

The browser uploader skips the hidden `.github` folder. Create `.github/workflows/update.yml` by hand: Add file → Create new file, type the full path `.github/workflows/update.yml` as the name (the slashes make the folders), and paste in the contents.

## Instagram (@iguanasarefalling)

- The handle is in the footer of every page, on the press page contacts, on the "Share tonight's answer" image (a white tag over the picture) and in its ready-made caption (`share_text_` keys in `assets/i18n.js`, with `#iguanasarefalling`).
- `seen.html` has a "Post it? Tag us!" card, a "Copy the tags" button, a three-step guide to mentioning the account in a Story, and four downloadable Story stickers.
- **Gallery:** paste links to tagged posts you like into `assets/instagram.js`. Visitors see them only after pressing "Show posts from Instagram", because Instagram's embeds load content and cookies from Instagram (the site itself stays cookie-free). Until there is a link, the page shows a "Be the first!" card.
- To redraw the stickers: `pip install resvg-py`, then `cd scripts && python make_stickers.py`.
- The Stroud Lab logo (on a small white card) is on every Story sticker, on the link-preview cards (`og-yes.png`, `og-no.png`, made by `scripts/make_og.py`) and on the "Share tonight's answer" image.
- `assets/inaturalist-logo.png` is iNaturalist's logo, used only to link to iNaturalist from `seen.html`.

## Map outline

The Florida outline on both maps is the U.S. Census Bureau 2010 cartographic boundary (1:500,000; public domain), and Lake Okeechobee is from Natural Earth (1:10m lakes; public domain). Both are projected and simplified once and stored as `FL` and `LAKE` near the top of `assets/app.js`.
