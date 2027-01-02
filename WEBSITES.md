# Websites: where each page lives

All public pages at https://astroimagingtools.com/ are built, changed and published from one
place: the **Websites** chat. The tool projects keep building the tools and send that chat the
facts and requests for their pages. This file is the map.

## Pages

| Page | Source | Published by | Facts from |
|---|---|---|---|
| Suite home `/`, plus `robots.txt`, `sitemap.xml`, `img/og.jpg`, `404.html` | this repo | push to `main` (GitHub Pages, custom domain in `CNAME`) | all tool projects |
| Old-address forwards: `astro-mosaic-planner/`, `asiair-mosaic-planner/` (and `404.html` for any page under them), `tracker-pilot/`; short link `arm/` → `astro-rig-monitor/` (10 Dec 2026) | this repo | push to `main` | — |
| Astro Session Downloader (ASD) `/astro-session-downloader/` | this repo | push to `main` | ASD project |
| Astro Weather Forecast (AWF) `/astro-weather-forecast/`, with `app/` (browser version), `support/`, `privacy/` | this repo | push to `main` | Weather Forecast project; `app/` is a copy of the folder it sends, never edited here |
| Solar system Finder & Tracker (SFT) `/solar-finder-tracker/` | this repo | push to `main` | Solar Finder project |
| SFT user guide `/solar-finder-tracker/guide/` | this repo | push to `main` | Solar Finder project; the full setup and use guide (the project page only has a short How you use it) |
| SFT build guide `/solar-finder-tracker/build/` | this repo | push to `main` | Solar Finder project; split from the user guide (owner, 13 Dec 2026): print files, solar filter, firmware installer (a copy of the project page's), focus |
| SFT 3D view `/solar-finder-tracker/build/3d/` | this repo | push to `main` | Solar Finder project: `models.js` and the viewer come from astro-controllers `solar-finder/cad/print/viewer/` (made by its `build_viewer.py`); copy a new `models.js` in when the project sends one (the riser is coming) |
| Star Tracker Controller (STC) `/star-tracker-controller/` | this repo | push to `main` | Star Tracker Controller project |
| Automatic Dew Controller (ADC) `/automatic-dew-controller/`, `build/`, `build/wiring/`, `build/case/` (3D case mockup, 13 Dec 2026; three.js from jsDelivr) (+ release firmware) | the `automatic-dew-controller` repo: `docs/home/` and `docs/guide/` | its `tools/publish_site.sh` copies them here, then push this repo. **Never hand-edit `automatic-dew-controller/` here**: change the source and run the script | ADC project |
| Astro Rig Monitor (ARM) `/astro-rig-monitor/` | the `astro-rig-monitor` repo, `site/` | its `.github/workflows/site.yml` on a push to `main` touching `site/` | ARM project |
| Astro Target Planner (ATP) project page `/astro-target-planner/` and `send/` | the `astro-target-planner` repo, `site/` | its `.github/workflows/pages.yml` on push | ATP project |
| ATP planner app `/astro-target-planner/app/` | the `astro-target-planner` repo | same workflow | **not a web page: the ATP project changes it** |

**Publishing the ADC pages**
1. In the ADC repo, commit and push the source change (`docs/home/`, `docs/guide/index.html`,
   `docs/guide/wiring/`). The wiring sheets in `docs/guide/img/` are made by
   `diagram/make_guide_diagrams.py` and the firmware in `docs/guide/firmware/` by
   `tools/build_release.sh`: never edit those by hand.
2. Pull this repo first and make sure it's clean (the script doesn't pull, and a rebase fails
   once its copies are in place).
3. Run the ADC repo's `tools/publish_site.sh` (it copies with `rsync --delete` and refuses if a
   home-folder path is in the pages).
4. Here: `git add automatic-dew-controller`, commit, push, then check the live page.
The build page's installer talks to boxes over Web Serial and reads `firmware/manifest.json`:
test layout changes there in a local preview before publishing.

Things to keep in step when they change:
- **ARM download buttons** find the newest `mac-v…` / `win-v…` release themselves, but the
  fallback links in `site/index.html` name a version: bump them at each app release.
- **ATP download buttons** are picked by `site/pick.js` from the newest `sender-v…`,
  `sender-win-v…` and `nina-v…` releases; the fallback links in `site/index.html` and
  `site/send/index.html` name versions: bump them at each release. Since 11 Dec 2026 the
  Windows Plan Sender's main button is the Microsoft Store (9N6F9ZGMDSDR, owner's choice);
  the GitHub installer is the smaller "download the installer" link. Direct send (Mac or
  Windows) is the main ASIAIR route, and the pages say the planner only ever adds plans.
  When Mac signing lands and when the N.I.N.A. plugin joins N.I.N.A.'s plugin list, the
  first-open and install wording on both pages changes (the ATP project has the list).
- **Sitemap** listed 20 pages on 13 Dec 2026 (ARM and ATP help pages added 12 Dec 2026, ADC case mockup, SFT build guide and SFT 3D view 13 Dec); add any new page to it (SFT and AWF help and privacy pages added 29 Dec).
- **Google Search Console** (7 Dec 2026): Domain property for astroimagingtools.com, verified by a `google-site-verification` TXT record at Cloudflare (keep it), sitemap submitted as the full address. No analytics or cookies on any page (owner: no cookie banners).
- **Structured data** (7 Dec 2026): a JSON-LD `SoftwareApplication` block after the canonical link on the ARM, ATP, STC, ADC and ASD pages, and `WebSite` on the home page; its description copies the page's meta description, so update both together.
- **404 page** lists the tools: keep it in step with the home page's tools.

## Tools: colour, icon, short name

| Tool | Short | Colour | Text on colour | Icon |
|---|---|---|---|---|
| Astro Rig Monitor | ARM | `#4fb06d` | | crosshair |
| Astro Target Planner | ATP | `#3bb3a1` (light mode `#1f8a7a`) | | two overlapping frames |
| Star Tracker Controller | STC | `#5b8ff0` | | camera with a star |
| Automatic Dew Controller | ADC | `#62c3e6` | `#04161d` | drop in a circle |
| Astro Session Downloader | ASD | `#a98bf0` | `#140d26` | arrow into a tray, with a star |
| Astro Weather Forecast | AWF | `#9db0f2` | `#10142a` | cloud and telescope |
| Solar system Finder & Tracker | SFT | `#f2802e` (`#c4560e` on light) | `#1a0c02` | finder brackets, half Sun and half Moon |

Menu order of short names (owner, 24 Dec 2026: apps, then hardware builds, as on the home page): ARM · ATP · ASD · AWF · STC · ADC · SFT. Footer GitHub lists follow it too. The icons' SVG and the rest of the
look are in [design/README.md](design/README.md) and [design/suite.css](design/suite.css), the
master copy. Each tool keeps its own copy of the colours (they must work offline): change the
master first, then copy on.

## Shared rules

- **Section layouts follow the Target Planner page** (owner, 9 Dec 2026). Where a tool page has the same section, use the same format:
  **Features** as picture cards (`.feats` / `.feat`: a picture, a heading, a paragraph, two columns, pictures zoom); **How you use it** as numbered text steps (`ol.steps`, no pictures);
  **Get started** as cards; **Questions** as `.faq` on every tool page; smaller extra points as `.minis` / `.mini` cards ("And also"; `.minis.three` for 3 or 6),
  never the old bordered `.points` list; the hero has a lead, then `.dl` buttons (primary first), then its picture. Pages may have extra sections of their own. The Session Downloader keeps text Features (nothing to picture);
  the Rig Monitor has six cards plus an "Also" list, and a "Where you see it" section.

- **House style (wording review, 9 Dec 2026):** British spelling; sentence-case headings; no serial comma; curly quotes “ ”;
  menu paths with → (breadcrumbs may use ›); "Dec" in prose (DEC+/DEC− only for pins and buttons); autofocus, all-sky camera,
  slews (GoTo only for the mount type); 12V / 2A with no space, 16 mm / 400 mA / 7 °C with one;
  times in words in sentences ("20 seconds"), s / min only in tables and settings lists; "(MIT licence)"; "such as", not e.g.;
  the pages speak as "I" (the footer's Dave), except SFT's "We'll email you" (owner kept it). Review notes: astro-guiding-monitor `ideas/websites/review/language-2026-12-09.md`.
- **All web changes are made here (owner, 9 Dec 2026):** anything that shows on the website, including pictures
  and diagrams made in a tool's repo (iPhone screenshots from the app's demo mode, STC's `tools/draw_diagrams.py`),
  is changed from the Websites chat; project chats send facts. The site isn't announced yet (owner, 9 Dec 2026), so
  pages may describe a release that is about to land, such as iPhone 0.3.4 while it was in App Store review.
- **Interest forms:** pages post to the Cloudflare Worker `astro-interest-form` (code and setup in the private
  repo's `tools/interest-form/`), which emails the owner through Resend from hello@astroimagingtools.com. Another
  tool's form: add its id to `TOOLS` in `worker.js`, deploy, and use it in the form's hidden `tool` field. The SFT
  page's "Buy one ready to use" form went live 9 Dec 2026.

- **Browser installers (SFT, ADC):** Chrome remembers serial port permission for the whole site, so a page must
  only reuse a port picked on that page during the same visit; the first press always asks (owner found the
  bug on 9 Dec 2026: the SFT installer silently reused the ADC board).

**Layout**
- Every page: `.hero { padding-top: 36px; padding-bottom: 56px; }` with side padding from
  `.wrap`, so logo, heading and text line up (16 px from the edge on phones). `.lead` has no
  max-width.
- Menus: each tool page lists its own section links, then "More tools" last. GitHub links only
  in footers.
- **No buttons in heroes** (owner, 13 Dec 2026): a hero is headline, lead, short lines and the picture; visitors scroll to the buttons (downloads in How you use it or Get started). Tool cards on the suite home keep theirs.
- **Space above the footer** (owner, 13 Dec 2026): at least about 60 px between the last content and the footer band on desktop (about 48 px on phones, where section padding shrinks); pages that end tight (the SFT sub pages) get `margin-top` on `footer`.
- **Sub-page breadcrumbs**: `<p class="crumbs">Tool name › Page</p>` above the h1, as on the ADC build pages (SFT guide, build guide and 3D view use it too).
- Suite home: only the tool cards widen on screens 1180 px and up (6 columns, up to 1440 px);
  heading and intro stay in the column. Card subtitles don't start with a time of day.

**Search and sharing tags (every page)**
- Own favicon (the tool's icon).
- Title about 50–65 characters, "Full Name (ABBR): benefit"; description under 160 characters.
- `canonical`, `og:url`, `og:type` website, `og:site_name` "Astro imaging tools", `og:image`,
  `twitter:card` summary_large_image.

**Share pictures (1200 × 630)**
- Background `#0f1216` with a radial glow in the tool's colour.
- Left block at left 72 / top 150: icon and short name at 72 px in the tool's colour, heading
  40 px, one line 25 px in `#a9b2bf`. Footer "ASTRO IMAGING TOOLS · ASTROIMAGINGTOOLS.COM",
  16 px, 0.1em letter spacing.
- Right side: either two phones (262 px wide, 9 px `#23282f` frame, one light, one dark) or one
  wide screenshot (left 600, top 120, width 560).
- Render with headless Chrome (`--headless=new --hide-scrollbars --force-device-scale-factor=1
  --window-size=1200,630 --screenshot=…`), then `sips -s format jpeg -s formatOptions 85`.
  Take phone screenshots in a real 390 × 844 browser window (headless Chrome lays mobile pages
  out too wide).

**Content**
- Nothing personal on any page or in any of these repos: no home or network addresses, no
  details of the author's own rigs or devices, no personal email. Commits use the GitHub
  no-reply address.
- Say "example", not "made-up".
- No "works from firmware x.y" notes.
- ASD: no "Where it's at" section and no "untested" or "not yet tried" wording (nothing is
  published until it's finished); no fixed download time.
- SFT: solar filters come off only for the Moon and planets, once the Sun has set (owner, 27 Dec 2026); never say the finder can check them. Keep the Sun-safety box current ("hasn't been tested on the Sun yet" removed 13 Dec 2026: it found the Sun on 11 Dec, owner); no status line under the hero
  (owner removed "In development." on 13 Dec 2026, and the suite home card's tag the same day); only the ASIAIR route has
  driven a real mount, so other mount routes are "designed for", and no "few minutes" centring figure (SFT chat, 13 Dec); case renders and print files are public (owner, 13 Dec 2026: CC BY-NC 4.0; files in `solar-finder-tracker/files/`, from astro-controllers `solar-finder/cad/print/`); the full printed case block (photos, part pictures, download) is in the build guide (`build/#print`), the page keeps a short pointer; the close-up photo is the hero inset (owner, 13 Dec 2026; photo location data stripped); the page describes the basic phone-controlled build, wireless (PC through ASCOM
  Remote, the ASIAIR, or an INDI rig since 8 Dec 2026), with ST-4 relays only as an optional add-on.
  The A5 quick start and the status sticker are for bought finders only: never publish or link them (owner, 8 Dec 2026).
  Firmware for the browser installer lives in `solar-finder-tracker/firmware/` (manifest.json + four parts,
  copied from astro-controllers `solar-finder/docs/install/firmware/` when the Solar Finder chat names a release;
  delete the old version's .bin files). The page reads the version and the app file name from the manifest.
  Its "Status" table says what works and what's next, kept current from the project's facts; the
  ST-4 add-on's GPIO numbers stay marked as "may still change" until the project confirms them; the
  ASIAIR route is described as unofficial. The safety box's "hasn't been tested on the Sun yet"
  was removed on 13 Dec 2026 (it found the Sun on 11 Dec, owner).
- No "tested on X" wording on any page (owner, 8 Dec 2026: it doesn't look professional): no lists
  of the devices, mounts or cameras something was tested with, no "being tested now", no test counts.
  Say what works and what's coming instead. Status tags such as "In testing" on a card are fine.
- ASD: released (1.0.0 on 7 Dec 2026; 1.0.5 current on 12 Dec 2026, which the owner calls final and ready for the public; repo public, MIT). Download links use
  `releases/latest/download/<file>`, so they need no version bumps. Devices other than ASIAIRs
  are "test versions" until the ASD project says otherwise. Working with Astro Rig Monitor is
  confirmed (11–12 Dec 2026, three rigs: each plan end heard through the relay); it needs ARM 0.3.25 or
  later with its relay on, and finds the monitor by itself. Windows: live in the Microsoft Store
  since 14 Dec 2026 (9P1SQ57SFX3H), the main Windows install on the page; the GitHub installer is the alternative with its warning steps. No version number beside the Store badge. ToupTek StellaVita was dropped in 1.0.1 (owner, 7 Dec 2026): don't list it.
- STC: hero shows "In development." (amber pill at the top right of the hero, above the heading below 1080 px; owner 13 Dec 2026); remove it only when the owner says.
- STC: the page is a DIY build guide since 31 Dec 2026 (owner): advice, steps and software, never a kit or a complete solution; don't promise a ready-made card or case files. "In development" stays on the page and home card until the owner says. The note under the Star Adventurer steps says to stay with the first Go to, and that 0.11.1 fixes the 0.11.0 Go to fault.
- STC app: 1.0 for iPhone and iPad on the App Store since 31 Dec 2026 (badge in Software, `#app`; help and privacy pages linked). There's no Mac app (owner, 1 Jan 2027): desktop apps are only for ARM, ATP and ASD. On a computer, people open the controller's page in a browser.
- STC: no "not tested yet" notes on its page (owner, 27 Dec 2026), and nothing claimed as tested or proven in their place.
- STC: two ways since 26 Dec 2026: Full control (the original Star Adventurer) and Camera only (any other star tracker; never "no tracker"); ST-4 is removed. Call
  something tested only once the project's README says so. Not yet tried on hardware (12 Dec 2026; for our own reference, not marked on the page): Canon bodies with Bulb in M, the installer, Go to with a Dec stepper (not on the page). Never quote the test count, and keep the personal rig's narrowband features off (the page does say that focus, alignment and Go to photos can be set up to 30 s for narrowband filters: that's in the public code, 27 Dec 2026).
- ATP: no exposure advice.
- Facts about a tool come from its project; when unsure, ask rather than guess.

**Publishing**
- Preview first. Once the author has agreed to a change, push it; no second go-ahead is needed. A project's request alone isn't the author's agreement.
- After a push, wait until the live file has changed, then check the live page.

- **Unlisted downloads** (`/downloads/`, owner, 16 Dec 2026): files for testers, linked from no page or sitemap (still visible in the public repo). `tracker-probe.zip` from the Star Tracker Controller chat (Windows USB probe, read-only); replace it when that chat sends a new copy. `wifi-probe.zip` (26 Dec 2026, same chat): the same for Wi-Fi mounts.
- AWF (on the home page since 29 Dec 2026, owner): not open source, so no GitHub link, and the home page says "all but the forecast". The home page shows the four apps two by two, then the three builds. The iPhone and iPad app is on the App Store since 31 Dec 2026 (1.0), and the In development mark came off the same day (owner). 1.1 is out since 2 Jan 2027 and the pages describe it. The browser version has no seeing, H-alpha, widgets or iCloud sync, and its wide-screen layout differs, so never call the two identical.
