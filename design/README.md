# Shared design

One look for every tool: [suite.css](suite.css) is the master copy of the colours, font, corners,
buttons, labels and title style. Each tool copies it into its own stylesheet (they all have to
work without the internet), so change it here first and then copy it on.

- **Dark** everywhere; the planner also has the light version when the computer is in light mode.
  The monitor's screens stay dark, with their red Night mode.
- **Each tool has its own colour:** the monitor green `#4fb06d`, the planner teal `#3bb3a1`, Star Tracker Controller blue `#5b8ff0` (the blue its own phone page already uses), Automatic Dew Controller sky blue `#62c3e6` (text on it `#04161d`), Astro Session Downloader violet `#a98bf0` (text on it `#140d26`), and Solar Finder & Tracker orange `#f2802e` (`#c4560e` on light backgrounds; text on it `#1a0c02` on dark, white on light). It's used for
  the tool's icon, its title, its main buttons and focus rings. Everything else is neutral.
- **Guiding levels** (OK, warn, alert, RA, Dec) are the same on the web page, the morning report
  and the ESP32 display.
- **Font:** the computer's own. 15 px on app screens, 17 px on web pages.
- **Corners:** 12 px for cards, 8 px for buttons and fields, round for chips.
- **Buttons:** `.btn.main` (filled, the tool's colour), `.btn` (dark with an outline), `.btn.quiet`.
- **Labels:** small capitals (`.label`) for card and section headings.
- **Title icons:** simple line icons in the tool's colour, next to its name.

## Icons

Astro Rig Monitor, a crosshair:

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 2v8M16 22v8M2 16h8M22 16h8" stroke="currentColor" stroke-width="3"/></svg>
```

Astro Target Planner, two overlapping frames:

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="6" width="14" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="14" y="15" width="14" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>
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

Solar Finder & Tracker, the Sun in a finder's corner brackets:

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 10V5a2 2 0 0 1 2-2h5M22 3h5a2 2 0 0 1 2 2v5M29 22v5a2 2 0 0 1-2 2h-5M10 29H5a2 2 0 0 1-2-2v-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="16" r="4.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M16 7.5v1.5M16 23v1.5M7.5 16h1.5M23 16h1.5M10 10l1 1M21 21l1 1M22 10l-1 1M11 21l-1 1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
```

The suite home, three stars in the tools' colours with a green target on an SFT-orange star (owner, 2 Dec 2026; it was white), so all four tools' colours are in it (the tab icon drops the crosshair ticks):

```html
<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 24L14 9L26 20" fill="none" stroke="#c9d1ff" stroke-width="1.6" stroke-opacity=".55"/><circle cx="14" cy="9" r="6.2" fill="none" stroke="#4fb06d" stroke-width="1.6"/><path d="M14 1v3.2M14 13.8V17M6 9h3.2M18.8 9H22" stroke="#4fb06d" stroke-width="1.6"/><circle cx="6" cy="24" r="3.2" fill="#3bb3a1"/><circle cx="14" cy="9" r="2.4" fill="#f2802e"/><circle cx="26" cy="20" r="3.2" fill="#5b8ff0"/></svg>
```

Set `color` to the tool's colour (`color: var(--accent)`); the suite home icon keeps its own colours. Astro Rig Monitor's app icons (iPhone, Mac, Windows) and its web page icon are the green crosshair on a dark `#171b21` tile; Astro Plan Sender's icon (1.0.1 on) is the Target Planner's two frames in teal on a dark tile, with a send badge. Other tools' app icons stay as they are.

## Feedback form

Every project page has a **Feedback** section straight after Questions: a short intro, the private form and,
for tools with public code, one line sending download, firmware or 3D print file problems to GitHub issues.
Styles and script are shared: `design/feedback.css` and `design/feedback.js`, loaded from
`https://astroimagingtools.com/design/…?v=N` (bump `N` when either changes). The section sets `--fb` (the
tool's colour) and `--fbt` (text on it). The form posts `kind=feedback` and the tool's id (`arm`, `atp`,
`stc`, `adc`, `asd`, `sft`) to the interest-form Worker (`tools/interest-form/` in the private
astro-guiding-monitor repo), which emails the owner. A new tool needs its id added to the Worker's `TOOLS`.
