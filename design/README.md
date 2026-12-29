# Shared design

One look for every tool: [suite.css](suite.css) is the master copy of the colours, font, corners,
buttons, rows and Night view. Each tool copies it into its own stylesheet (they all have to work
without the internet), so change it here first and then copy it on.

**Version 2 (23 December 2026)** is the phone-page look that Solar system Finder & Tracker, Star Tracker
Controller and Automatic Dew Controller share (owner: "use the new look for all the tools"). The tools
already have it; these notes caught up. The project web pages at astroimagingtools.com keep their own
layout and were not restyled.

## Layout rules

- **One job per screen.** The state picks what Home shows: setting up, ready, running, a problem.
- **One headline and one sentence** say what is happening (30 px headline, coloured by the state).
  A problem replaces the headline and says what happens next.
- **One main button** per screen. **Stop is always in reach** while something runs.
- **Occasional things live behind Settings** (one icon at the top right). No tabs or bottom navigation;
  a two-way choice is a segmented control.
- **First-time setup** asks one question a screen, with a step bar.
- **Night view** (red on black, pictures included) on every tool used at the telescope: today the
  monitor, the planner, Star Tracker Controller, Solar system Finder & Tracker and Automatic Dew Controller.
- **Wide map or dashboard tools** (the planner, the monitor's web page) take the colours, cards,
  captions and Night view but not the one-job layout, and keep compact 8 px buttons (`.compact`).
  The planner also keeps its own light version, teal outline buttons, dashed add rows and the
  night-sky Suggest a target button.

## Colours, type and shape

- **Dark** everywhere; the planner also has the light version when the computer is in light mode.
- **Each tool has its own colour:** the monitor green `#4fb06d`, the planner teal `#3bb3a1`, Star Tracker Controller blue `#5b8ff0` (`#2f6fdf` on light backgrounds), Automatic Dew Controller sky blue `#62c3e6` (text on it `#04161d`), Astro Session Downloader violet `#a98bf0` (text on it `#140d26`), Astro Weather Forecast periwinkle `#9db0f2` (text on it `#10142a`), and Solar system Finder & Tracker orange `#f2802e` (`#c4560e` on light backgrounds; text on it `#1a0c02` on dark, white on light). All of them are variables in suite.css. It's used for
  the tool's icon and name, its main button, progress bars and focus rings. Everything else is neutral.
- **States:** OK `#4fb06d`, warning `#f0a530`, problem and Stop `#ef6a62`.
- **Guiding levels** (OK, warn, alert, RA, Dec) are the same on the monitor's web page, the morning
  report and the ESP32 display (alert stays `#e5534b` there).
- **Font:** the computer's own. 16 px on app and phone screens, 17 px on web pages. Headline 30 px,
  setup questions 28 px, captions 14 px.
- **Corners:** 14 px for cards and pictures, 12 px for buttons, big fields and small figure tiles, 9 px for `.mini`, 8 px for small fields in rows.
- **Cards:** no border; hairlines between rows; rows at least 54 px high.
- **Buttons:** `.btn.main` (filled in the tool's colour, 58 px), `.btn.stop` (red outline, 58 px),
  `.btn` (dark, 50 px), `.btn.quiet`; `.mini` (40 px) inside rows. While something runs, a sticky
  `.bar` at the bottom says what and holds Stop.
- **Captions** (`.cap`) above each group of rows, in sentence case. The small capitals of version 1
  (`.label`) are now only for the project web pages.
- **Title icons:** simple line icons in the tool's colour, next to its name.

Where the three tools differ, version 2 takes the value two of them share:

| | Star Tracker Controller | Solar system Finder & Tracker | Automatic Dew Controller | Version 2 |
|---|---|---|---|---|
| Problem and Stop red | `#e5534b` | `#ef6a62` | `#ef6a62` | `#ef6a62` |
| Segmented control, chosen side | raised, outlined | raised, outlined | filled in the tool's colour | raised, outlined |
| Segmented control height | 38 px | 42 px | 48 px | 42 px |
| Night view hint text | `#a8362b` | `#a8362b` | `#b63b2e` | `#a8362b` |
| Small fields and `.mini` | 40 px | 40 px | 42 px | 40 px |
| Stop button | 58 px | 58 px | 50 px | 58 px |
| Night view switch | `data-theme="night"` | `data-theme="night"` | `data-view="night"` | `data-theme="night"` |
| Picture red at night | yes | yes | no picture | yes |

The dew controller also names its variables differently (`--raised`, `--text2`, `--on`) and uses
shorter class names (`.b`, `.r`); the values are the same.

## Icons

Astro Rig Monitor, a crosshair:

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 2v8M16 22v8M2 16h8M22 16h8" stroke="currentColor" stroke-width="3"/></svg>
```

Astro Target Planner, two overlapping frames:

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="4.8" width="15.2" height="12.4" rx="1.5" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="13.8" y="14.8" width="15.2" height="12.4" rx="1.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>
```

Star Tracker Controller, a camera with a star:

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="12" width="20" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14" cy="19" r="4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 12l2-3h6l2 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M26.5 2.2l1.06 2.74 2.74 1.06-2.74 1.06-1.06 2.74-1.06-2.74-2.74-1.06 2.74-1.06z" fill="currentColor"/></svg>
```

Automatic Dew Controller, a water drop in a circle:

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M16 8c3 4.2 5 7 5 9.6a5 5 0 0 1-10 0C11 15 13 12.2 16 8z" fill="currentColor"/></svg>
```

Astro Session Downloader, a down arrow into a tray, with a star:

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 19v6a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 4v15M10 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M26.5 2.2l1.06 2.74 2.74 1.06-2.74 1.06-1.06 2.74-1.06-2.74-2.74-1.06 2.74-1.06z" fill="currentColor"/></svg>
```

Astro Weather Forecast, a cloud and a telescope:

```html
<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path transform="translate(-1.200 -5.300) scale(.62)" stroke-width="4.100" d="M9.5 27.5a5.8 5.8 0 0 1-.6-11.5 7.8 7.8 0 0 1 15 1.7A5 5 0 0 1 23.5 27.5z"/><g transform="translate(18.6 17.2) rotate(-28) scale(1.08)" fill="currentColor" stroke="none"><rect x="-7.600" y="-3.100" width="9.200" height="6.200" rx="1.100"/><rect x="2.300" y="-4.500" width="6.300" height="9" rx="1.300"/><rect x="-10.800" y="-1.500" width="4" height="3" rx=".900"/></g><path d="M17.300 21.500L12.800 29.700M18.900 21.500L23.400 29.700"/></svg>
```

Solar system Finder & Tracker, the Sun in a finder's corner brackets:

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10V5a2 2 0 0 1 2-2h5M22 3h5a2 2 0 0 1 2 2v5M29 22v5a2 2 0 0 1-2 2h-5M10 29H5a2 2 0 0 1-2-2v-5"/><path stroke-width="1.8" d="M12.9 23.7L12.4 24.9M9.1 20.6L8.0 21.4M7.7 16.0L6.4 16.0M9.1 11.4L8.0 10.6M12.9 8.3L12.4 7.1"/><path fill="currentColor" stroke="none" d="M15.6 9.8a6.2 6.2 0 0 0 0 12.4z"/><path fill="currentColor" fill-rule="evenodd" stroke="none" d="M16.4 9.8a6.2 6.2 0 0 1 0 12.4zM17.25 13.6a1.05 1.05 0 1 0 2.1 0a1.05 1.05 0 1 0 -2.1 0zM18.85 17.2a0.75 0.75 0 1 0 1.5 0a0.75 0.75 0 1 0 -1.5 0zM16.85 19.2a0.85 0.85 0 1 0 1.7 0a0.85 0.85 0 1 0 -1.7 0z"/></g></svg>
```

The suite home, three stars in the tools' colours with a green target on an SFT-orange star (owner, 2 Dec 2026; it was white), so all four tools' colours are in it (the tab icon drops the crosshair ticks):

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 24L14 9L26 20" fill="none" stroke="#c9d1ff" stroke-width="1.6" stroke-opacity=".55"/><circle cx="14" cy="9" r="6.2" fill="none" stroke="#4fb06d" stroke-width="1.6"/><path d="M14 1v3.2M14 13.8V17M6 9h3.2M18.8 9H22" stroke="#4fb06d" stroke-width="1.6"/><circle cx="6" cy="24" r="3.2" fill="#3bb3a1"/><circle cx="14" cy="9" r="2.4" fill="#f2802e"/><circle cx="26" cy="20" r="3.2" fill="#5b8ff0"/></svg>
```

Set `color` to the tool's colour (`color: var(--accent)`); the suite home icon keeps its own colours. Every app icon is the tool's symbol in its colour on a `#171b21` tile, with the 32-unit grid over 70 % of the tile (iPhone, Mac, Windows and Android alike). Astro Plan Sender's is the Target Planner's two frames with a send badge.

## Store pictures

Every picture in the App Store, the Microsoft Store and Google Play is made with
[store-pictures/](store-pictures/README.md): one layout and one script for all the tools.

## Feedback form

Every project page has a **Feedback** section straight after Questions: one sentence above the private form that,
for tools with public code, also sends download, firmware or 3D print file problems to GitHub issues.
Styles and script are shared: `design/feedback.css` and `design/feedback.js`, loaded from
`https://astroimagingtools.com/design/…?v=N` (bump `N` when either changes). The section sets `--fb` (the
tool's colour) and `--fbt` (text on it). The form posts `kind=feedback` and the tool's id (`arm`, `atp`,
`stc`, `adc`, `asd`, `sft`) to the interest-form Worker (`tools/interest-form/` in the private
astro-guiding-monitor repo), which emails the owner. A new tool needs its id added to the Worker's `TOOLS`.

## Pictures and zoom (28 Dec 2026)

Feature pictures never zoom, and nor do the cropped step pictures in "A night with it": no button, no tap to enlarge.
Crop each one so it makes sense by itself at phone width. Wiring drawings, diagrams, checklists and the
step pictures in the guides keep their zoom.

## Install tabs (28 Dec 2026)

Where a page offers the same thing for several systems (Mac, Windows, NAS…), show one at a time in tabs, with the
visitor's own system picked first. `design/tabs.css` and `design/tabs.js` are the masters, with the markup in the
comment at the top; each page carries its own copy. A link to a card's `#id` opens its tab, and without JavaScript every card shows.
Keep one install walkthrough per page: "How you use it" describes, "Get started" has the downloads.

## Project page footer (23 Dec 2026)

Every project page ends with the same footer: the suite name and the maker's note with the coffee button on the left; plain link columns on the right (`.fside`, each a small-capital `.flabel` over a `.fbtns.fstack` list: "On GitHub", plus "Help" where a tool has help pages; the suite home uses "Links"); and a `.fbottom` bar under a thin line for the small print (licence, "not made by or connected with…", data sources). No boxed buttons. On phones the columns stack. The CSS each page carries (after its older footer rules):

```css
/* footer v2 (23 Dec 2026): plain link columns, small print in a bottom bar */
footer { padding: 44px 0 40px; }
footer .fgrid { grid-template-columns: minmax(0, 1fr) auto; gap: 28px 64px; }
footer .fside { display: grid; grid-auto-flow: column; grid-template-rows: auto 1fr; gap: 10px 48px; align-content: start; }
footer .fside .flabel, footer .fside > .flabel:first-child { margin: 6px 0 0; }
footer .fside .flabel + .fbtns { margin-top: 0; }
footer .fstack { gap: 2px; margin: 0; }
footer a.fbtn, footer a.fbtn.gh { padding: 5px 0; border: 0; background: none; color: var(--text2); font-weight: 500; font-size: 14.5px; }
footer a.fbtn:hover, footer a.fbtn.gh:hover { background: none; border: 0; color: var(--text); }
footer a.fbtn.gh { color: var(--text); }
footer .fbottom { grid-column: 1 / -1; border-top: 1px solid var(--line); padding-top: 18px; margin-top: 8px; }
footer .fbottom p { margin: 0 0 6px; max-width: none; font-size: 13.5px; color: var(--muted, #8a94a3); }
footer .fbottom p:last-child { margin-bottom: 0; }
@media (max-width: 760px) { footer .fgrid { grid-template-columns: 1fr; } footer .fside { display: block; } footer .fside .flabel + .fbtns { margin-top: 8px; } footer .fside .fbtns + .flabel { margin-top: 20px; } footer .fstack { align-items: flex-start; } }
```
