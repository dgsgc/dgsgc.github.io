// The pages. Everything they show comes from live.mjs: seven nights (N), the hours, the moons, the Sun now and what's coming up.
import { H, DAY, differ, skyFor, planetsOn } from './engine.mjs';
import { live, start, setPlace, dropPlace, starPlace, follow, setModel, usePlace, saveNight, inApp } from './live.mjs';
import { findPlace, listFor, MODELS, REGIONS, regionOf } from './forecast.mjs';
import { covered, newest, failed, frames, paint } from './clouds.mjs';
let N, PREV, HOURS, NOW, MADE, MOONS, SOON, SUN;
const take = () => ({ N, PREV, HOURS, NOW, MADE, MOONS, SOON, SUN } = live);
const app = document.getElementById('app');
const hm = (t) => new Date(t).toISOString().slice(11, 16);
const dn = (n, s) => new Date(n.noon).toLocaleDateString('en-GB', { weekday: s ? 'short' : 'long', timeZone: 'UTC' });
const dd = (n) => `${dn(n, 1)} <i>${new Date(n.noon).getUTCDate()}</i>`;     // above each circle: the day and its date
const chev = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
const logo = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path transform="translate(-1.200 -5.300) scale(.62)" stroke-width="4.100" d="M9.5 27.5a5.8 5.8 0 0 1-.6-11.5 7.8 7.8 0 0 1 15 1.7A5 5 0 0 1 23.5 27.5z"/><g transform="translate(18.6 17.2) rotate(-28) scale(1.08)" fill="currentColor" stroke="none"><rect x="-7.600" y="-3.100" width="9.200" height="6.200" rx="1.100"/><rect x="2.300" y="-4.500" width="6.300" height="9" rx="1.300"/><rect x="-10.800" y="-1.500" width="4" height="3" rx=".900"/></g><path d="M17.300 21.500L12.800 29.700M18.900 21.500L23.400 29.700"/></svg>';     // the app icon's symbol (apple/tools/icon.svg)
// A clear hour: dark (Sun 12 degrees down) with under a third of the sky covered.
const good = (h) => h.dk && h.cloud < 33 && !h.rain;
const rate = (h) => h.rain ? 'w' : h.cloud < 33 ? 'c' : 'o';       // the sky: clear, cloud or rain
// Every clear hour while it's dark, in one spell or several. Once the night is under way only those still to come (the hour you're in counts until it's half gone).
const ahead = (h) => h.t + H / 2 > NOW;
const clearHours = (n) => n.hours.filter((h) => good(h) && ahead(h)).length;
const darkLeft = (n) => n.hours.filter((h) => h.dk && ahead(h)).length;
const enough = (n) => Math.floor(darkLeft(n) / 2) + 1;     // clear hours for green: more than half the dark hours still to come
const hue = (n) => ({ c: 'good', few: 'some', windy: 'some' })[kind(n)] ?? '';     // the number matches the circle
// The kind of night in words, which always match the circle's colour, and the hours behind them. Clear is nine tenths or more.
const word = (n) => { const k = kind(n), part = clearHours(n) / darkLeft(n); return k === 'none' ? 'No forecast yet' : k === 'no' ? 'Cloudy' : part <= 0.5 ? 'Partly clear' : k === 'windy' ? 'Clear but windy' : part < 0.9 ? 'Mostly clear' : 'Clear'; };
const count = (n) => n.none ? '' : clearHours(n) ? `${clearHours(n)} of ${darkLeft(n)} hour${darkLeft(n) === 1 ? '' : 's'}` : 'No clear hours';
const heading = (n, label, more = '', pic = '') => `<div class="tn"><b>${label}</b><span>${new Date(n.noon).toLocaleDateString('en-GB', { ...(label === 'Tonight' && { weekday: 'short' }), day: 'numeric', month: 'long', timeZone: 'UTC' })}</span></div><div class="count ${hue(n)}">${pic}<div class="wd"><h2>${word(n)}</h2><small>${count(n)}</small></div>${more}</div>`;


function moonIcon(n) {
  const k = 1 - 2 * n.lit, r = 9, side = n.waxing ? 1 : 0;
  return `<svg class="g" viewBox="0 0 24 24"><circle cx="12" cy="12" r="${r}" fill="var(--panel-2)" stroke="var(--line)"/><path fill="var(--moon)" d="M12 3A${r} ${r} 0 0 ${side} 12 21A${Math.abs(k * r)} ${r} 0 0 ${(k > 0) === !!side ? 0 : 1} 12 3z"/></svg>`;
}
const phasePic = (p) => moonIcon(p).replace('class="g"', `class="g ph1" style="--moon:var(--${p.id === 'venus' ? 'ven' : 'merc'})" aria-hidden="true"`);     // Venus and Mercury, north up: lit on the right in the evening, the left in the morning
function phase(n) { const l = n.lit; return l > .97 ? 'Full' : l < .03 ? 'New' : Math.abs(l - .5) < .06 ? (n.waxing ? 'First quarter' : 'Last quarter') : `${Math.round(l * 100)}% lit`; }
// The night as three labelled bars on one clock: the sky, when it's dark, when the Moon is up.
const pct = (n, t) => (Math.min(n.rise, Math.max(n.set, t)) - n.set) / (n.rise - n.set) * 100;
function runs(n, f) { const out = []; for (const h of n.hours) { if (h.t + H <= n.set || h.t >= n.rise) continue; const k = f(h), l = out.at(-1); if (l?.k === k) { l.b = h.t + H; l.hs.push(h); } else out.push({ k, a: h.t, b: h.t + H, hs: [h] }); } return out; }
// Wind (steady speed, mph) and dew (degrees above the dew point): green, amber, red.
const windy = (h) => h.wind < 10 ? 'c' : h.wind < 18 ? 'p' : 'x';
const dewy = (h) => h.hum < 85 ? 'c' : h.hum < 93 ? 'p' : 'x';     // humidity, %: about 2.5° and 1° above the dew point
const cover = (h) => h.cloud < 33 ? 'c' : h.cloud <= 66 ? 'p' : 'x';     // cloud, %, on the hours page
const wet = (h) => h.chance === null ? 'na' : h.chance === 0 ? 'c' : h.chance <= 10 ? 'p' : 'x';     // chance of rain, % 
const stars = (h) => h.see < 1 ? 5 : h.see < 1.5 ? 4 : h.see <= 2 ? 3 : h.see <= 2.5 ? 2 : 1;     // seeing out of 5, 5 is best, from arcseconds
const steady = (h) => stars(h) >= 4 ? 'c' : stars(h) === 3 ? 'p' : 'x';
const SAY = { c: 'good', p: 'fair', x: 'poor', na: 'no forecast' };
const colours = (n, name, f) => { const rs = runs(n, f); return `<div class="tr slim" role="img" aria-label="${name}: ${rs.map((r) => `${SAY[r.k]} from ${hm(Math.max(r.a, n.set))}`).join(', ')}">${rs.map((r) => bar(n, r.a, r.b, r.k)).join('')}</div>`; };
// A bright Moon (over half lit) fades in as it climbs to 15° and out as it sinks; not where the night just cuts it off.
function moonFade(n, a, b) {
  const glow = `;--moonbar:color-mix(in srgb, var(--moonfull) ${Math.round(100 * n.lit)}%, var(--empty));--mk:${n.lit < .5 ? '#ffb3a6' : '#000'}`;     // an even scale: a new Moon is hardly there, a full one is brightest
  if (n.lit <= .5) return glow;
  const high = n.moon.filter((m) => m[0] >= a && m[0] <= b && m[1] >= 15).map((m) => m[0]), pc = (t) => Math.round((t - a) / (b - a) * 100);
  const up = a > n.set ? Math.min(45, high.length ? pc(high[0]) : 45) : 0, down = b < n.rise ? Math.max(55, high.length ? pc(high.at(-1)) : 55) : 100;
  return glow + (up || down < 100 ? `;background:linear-gradient(90deg, ${up ? `var(--empty), var(--moonbar) ${up}%` : 'var(--moonbar)'}, ${down < 100 ? `var(--moonbar) ${down}%, var(--empty)` : 'var(--moonbar)'})` : '');
}
const bar = (n, a, b, cls) => { const l = pct(n, a); return `<i class="${cls}" style="left:${l}%;width:${pct(n, b) - l}%${cls === 'm' ? moonFade(n, a, b) : ''}"></i>`; };     // no words on the bars: the colours and the clock above say it
// The snapshot's icons, and what each means in the key (the hours page's own key gives the figures behind the colours).
// Half a sun on the horizon with an arrow: down for sunset, up for sunrise.
const HALF = '<path d="M7 19a5 5 0 0 1 10 0M2 19h20M3.500 12.500l1.600 1.200M20.500 12.500l-1.600 1.200', GOES_DOWN = HALF + 'M12 2.500v7.500M8.800 7l3.200 3.200L15.200 7"/>', COMES_UP = HALF + 'M12 10.200V2.700M8.800 5.700L12 2.500l3.200 3.200"/>';
const col = (name) => COLS.find((c) => c[0] === name);
const SNAP = {
  Cloud: ['', () => icon(col('Cloud')[2]), [['c', 'Clear'], ['o', 'Cloud']]], Rain: ['% chance', () => icon(col('Rain')[2]), [['w', '50+']]], Moon: ['When it’s up. Brighter bar, brighter Moon', moonIcon],
  Wind: ['mph', () => icon(col('Wind')[2]), 'Wind'], Dew: ['humidity', () => icon(col('Humidity')[2]), 'Humidity'], Seeing: ['out of 5', () => icon(col('Seeing')[2]), 'Seeing'] };
const SOLAR = { Height: ['How high it is through the day', () => orb(ORB.Sun)], Cloud: SNAP.Cloud, Rain: SNAP.Rain, Wind: SNAP.Wind, Seeing: SNAP.Seeing };     // the Sun page's
const tip = (name, n, set = SNAP) => `<button class="tip" aria-haspopup="dialog" aria-label="${name}. Show the key">${set[name][1](n)}</button>`;
// The seeing's bar. 7Timer's and GONG's sites block web pages, so a browser has no seeing and no H-alpha.
if (!inApp) { delete SNAP.Seeing; delete SOLAR.Seeing; }
const steadyBar = (n, set, night = n) => !inApp ? '' : `${tip('Seeing', night, set)}${n.seeing ? colours(n, 'Seeing', (h) => h.see ? steady(h) : 'na') : '<div class="tr slim none">No forecast yet</div>'}`;
// Under the bars: sunset, the hours of astronomical night (Sun 18 degrees down) and sunrise.
const sunTimes = (n) => `<div class="ends st"><time aria-label="Sunset ${hm(n.set)}">${icon(GOES_DOWN)}${hm(n.set)}</time><span>${n.dark[0] ? `Dark ${hm(n.dark[0])} to ${hm(n.dark[1])}` : 'Never fully dark'}</span><time aria-label="Sunrise ${hm(n.rise)}">${hm(n.rise)}${icon(COMES_UP)}</time></div>`;
// Cloud is green where it's clear enough, red where it isn't (rain counts as cloud). Rain has a bar of its own, blank unless it's likely.
const cloudBar = (n) => { const rs = runs(n, (h) => rate(h) === 'c' ? 'c' : 'o'); return `<div class="tr" role="img" aria-label="Cloud: ${rs.map((r) => `${r.k === 'c' ? 'clear' : 'cloudy'} from ${hm(Math.max(r.a, n.set))}`).join(', ')}">${rs.map((r) => bar(n, r.a, r.b, r.k)).join('')}</div>`; };
const rainBar = (n) => { const rs = runs(n, (h) => h.rain ? 'w' : '').filter((r) => r.k); return `<div class="tr" role="img" aria-label="Rain: ${rs.map((r) => `likely ${hm(Math.max(r.a, n.set))} to ${hm(Math.min(r.b, n.rise))}`).join(', ') || 'not likely'}">${rs.map((r) => bar(n, r.a, r.b, r.k)).join('')}</div>`; };
function sky(n, now) {
  const ticks = []; for (let t = Math.ceil(n.set / H) * H; t < n.rise; t += H) if (new Date(t).getUTCHours() % 3 === 0) ticks.push(t);
  const early = n.moon[0][1] > 0, moonA = early ? n.set : n.moonRise ?? n.rise, moonB = n.moonSet > moonA ? n.moonSet : n.rise;
  return `<div class="nb"${now ? ` style="--gone:${pct(n, now)}%"` : ''}><span></span><div class="tk">${ticks.map((t) => `<b style="left:${pct(n, t)}%">${hm(t)}</b>`).join('')}</div>
  ${tip('Cloud', n)}${cloudBar(n)}
  ${tip('Rain', n)}${rainBar(n)}
  ${tip('Moon', n)}<div class="tr" role="img" aria-label="Moon: ${moonA >= n.rise ? 'not up' : early ? `until ${hm(moonB)}` : `up from ${hm(moonA)}`}">${moonA < n.rise ? bar(n, moonA, moonB, 'm') : ''}</div>
  ${tip('Wind', n)}${colours(n, 'Wind', windy)}
  ${tip('Dew', n)}${colours(n, 'Dew', dewy)}
  ${steadyBar(n, SNAP)}
  ${now ? `<div class="nw"><i style="left:${pct(n, now)}%"><b>Now</b></i></div>` : ''}</div>` + sunTimes(n);
}
// The Sun page, for solar observing: a day's light on the snapshot's bars. light() puts sunrise and sunset where the bars expect a clock's start and end.
const light = (n) => ({ set: n.light.rise, rise: n.light.set, hours: n.light.hours, seeing: n.light.hours.some((h) => h.see) });
const sunHours = (n) => n.light.hours.filter((h) => h.t + H / 2 > n.light.rise && h.t + H / 2 < n.light.set && ahead(h) && rate(h) === 'c'), sunny = (n) => sunHours(n).length;
// A forecast circle: green with enough clear hours, amber with only a few or when most of them are too windy (the wind bar's red), red with none.
const circle = (clear, enough, none) => none ? 'none' : !clear.length ? 'no' : clear.filter((h) => windy(h) === 'x').length > clear.length / 2 ? 'windy' : clear.length < enough ? 'few' : 'c';
const LOOK = { c: ['c', 'Clear'], few: ['p', 'Partly clear'], windy: ['p', 'Clear but windy'], no: ['x', 'Not clear'], none: ['na', 'No forecast yet'] };
const CROSS = '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11" style="stroke-width:2.4"/>';     // red is simply no, whatever the cause     // colour, and what it says out loud
const PART = '<path d="M7 19.500a4 4 0 0 1-.4-8 5.500 5.500 0 0 1 10.600 1.300 3.400 3.400 0 0 1-.2 6.700z"/>';     // a cloud with room for the Sun behind it
const SOME = '<path d="M6 21a3.800 3.800 0 0 1-.3-7.600 5 5 0 0 1 9.700 1.100A3.300 3.300 0 0 1 15 21z"/><path style="fill:currentColor;stroke:none" d="M17.800.8L19.480 4.720 23.400 6.400 19.480 8.080 17.800 12 16.120 8.080 12.200 6.400 16.120 4.720z"/>', SOMESUN = PART + '<path d="M13.500 6.500a3.300 3.300 0 0 1 5.600 3.200M16 1.700v1.300M21.200 3.800l-.9.9M23 8.700h-1.300M10.800 3.800l.9.9"/>';
const DASH = '<path d="M7 12h10"/>', noSun = (n) => n.light.hours.length < (n.light.set - n.light.rise) / H * .7;
const sunKind = (n) => circle(sunHours(n), 3, noSun(n));     // 3 hours is a guess
function sunSky(n, now) {
  const d = light(n), ticks = []; for (let t = Math.ceil(d.set / H) * H; t < d.rise; t += H) if (new Date(t).getUTCHours() % 3 === 0) ticks.push(t);
  return `<div class="nb"${now ? ` style="--gone:${pct(d, now)}%"` : ''}><span></span><div class="tk">${ticks.map((t) => `<b style="left:${pct(d, t)}%">${hm(t)}</b>`).join('')}</div>
  ${tip('Height', n, SOLAR)}${arc(d, [[d.set, 0], ...n.light.alts.slice(1), [d.rise, 0]], n.top, 'su', orb(ORB.Sun), now)}
  ${tip('Cloud', n, SOLAR)}${cloudBar(d)}
  ${tip('Rain', n, SOLAR)}${rainBar(d)}
  ${tip('Wind', n, SOLAR)}${colours(d, 'Wind', windy)}
  ${steadyBar(d, SOLAR, n)}
  ${now ? `<div class="nw"><i style="left:${pct(d, now)}%"><b>Now</b></i></div>` : ''}</div>`;
}
// The home page's two ways on: how many planets are up tonight, and the clear hours of daylight today (tomorrow once the Sun has set).
// Today or tomorrow by the clock, so after midnight the coming day is today.
const dayName = (n) => { const d = Math.floor(n.noon / 864e5) - Math.floor(NOW / 864e5); return d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : dn(n); };
const links = () => { const i = sunFirst(), c = sunny(N[i]), p = N[0].planets.length; return `<div class="links">${[['planets', 'Planets', orb(ORB.Saturn), `${p} up tonight`], ['sun', 'Sun', orb(ORB.Sun), noSun(N[i]) ? 'No forecast yet' : `${c || 'Not'} clear${c ? ` hour${c === 1 ? '' : 's'}` : ''} ${dayName(N[i]).toLowerCase()}`]].map(([go, name, pic, say]) => `<button class="card" data-go="${go}"><span>${pic}${chev}</span><b>${name}</b><small>${say}</small></button>`).join('')}</div>`; };
// A height curve as a filled hill: x is the clock (sunset to sunrise, or sunrise to sunset for the Sun), y is degrees above the horizon, up to top.
// On a planet's own page the hill is coloured by the weather while it's dark (pl). On the list of planets there's no weather: plain white (pn). Both have the sky behind them.
// The sky from sunset to sunrise: a glow at each end that's gone once it's dark enough to observe.
const skyBehind = (n) => ` style="--a:${pct(n, n.dim[0]).toFixed(1)}%;--b:${pct(n, n.dim[1]).toFixed(1)}%"`;
let hillId = 0;
function hill(n, alts, top, cls) {
  const y = (a) => (100 - Math.max(0, a) / top * 100).toFixed(1), pts = [];
  alts.forEach(([t, a], i) => { const q = alts[i - 1]; if (q && (q[1] < 0) !== (a < 0)) pts.push([q[0] + (t - q[0]) * q[1] / (q[1] - a), 0]); if (a >= 0) pts.push([t, a]); });     // meet the horizon exactly
  if (!pts.length) return '';
  const xy = pts.map(([t, a]) => `${pct(n, t).toFixed(1)} ${y(a)}`), x0 = pct(n, pts[0][0]).toFixed(1), x1 = pct(n, pts.at(-1)[0]).toFixed(1);
  const id = `h${++hillId}`, stops = (a, c) => { let q = `<stop offset="0" style="stop-color:var(--${a})"/>`; n.hours.filter((h) => h.dk).forEach((h) => { const s = good(h) ? c : a + (h.rain ? '-wet' : '-bad'); const u = Math.max(0, pct(n, h.t)), v = Math.min(100, pct(n, h.t + H)); q += [[u, a], [u, s], [v, s], [v, a]].map(([o, k]) => `<stop offset="${o.toFixed(2)}%" style="stop-color:var(--${k})"/>`).join(''); }); return q; };
  const grad = (k, a, c) => `<linearGradient id="${id}${k}" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">${stops(a, c)}</linearGradient>`, use = (p, k) => cls === 'pl' ? ` style="${p}:url(#${id}${k})"` : '';
  return `<svg class="hill ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${cls === 'pl' ? `<defs>${grad('f', 'hf', 'hfc')}${grad('e', 'he', 'ok')}</defs>` : ''}<path class="f"${use('fill', 'f')} d="M${x0} 100L${xy.join('L')}L${x1} 100z"/><path class="e"${use('stroke', 'e')} d="M${xy.join('L')}"/></svg>`;
}
const altNow = (alts, now) => { const i = alts.findIndex((q) => q[0] >= now); if (i < 1) return -1; const [a, b] = [alts[i - 1], alts[i]]; return a[1] + (b[1] - a[1]) * (now - a[0]) / (b[0] - a[0]); };
// One big height chart with its scale, and the body's picture where it is now.
function arc(n, alts, best, cls, pic, now) {
  const top = Math.max(20, Math.ceil((best.alt + 3) / 10) * 10), lines = []; for (let a = top > 30 ? 20 : 10; a < top; a += top > 30 ? 20 : 10) lines.push(a);
  const side = alts.at(-1)[1] > alts[0][1] + 1 ? ' class="l"' : '';     // scale on the lower side, clear of the hill
  const at = now ? altNow(alts, now) : -1, mid = Math.min(82, Math.max(18, pct(n, best.t))), nx = now ? pct(n, now) : -99;
  const x = Math.abs(mid - nx) > 16 ? mid : nx < 62 ? nx + 17 : nx - 17;     // the label steps aside for the Now line
  return `<div class="arc${cls === 'pl' ? ' dusky' : ''}"${cls === 'pl' ? skyBehind(n) : ''} role="img" aria-label="Highest at ${hm(best.t)}, ${Math.round(best.alt)}° up">${hill(n, alts, top, cls)}${lines.map((a) => `<s style="bottom:${a / top * 100}%"><small${side}>${a}°</small></s>`).join('')}${cls === 'su' ? `<b style="left:${x}%">${Math.round(best.alt)}° at ${hm(best.t)}</b>` : ''}${at > 0 ? `<span style="left:${pct(n, now)}%;bottom:${at / top * 100}%">${pic}</span>` : ''}</div>`;
}
const clock = (n) => { const ticks = []; for (let t = Math.ceil(n.set / H) * H; t < n.rise; t += H) if (new Date(t).getUTCHours() % 3 === 0) ticks.push(t); return `<div class="tk">${ticks.map((t) => `<b style="left:${pct(n, t)}%">${hm(t)}</b>`).join('')}</div>`; };
const LEGEND = '<p class="pkey"><span><i class="c"></i>Clear</span><span><i class="b"></i>Cloud</span><span><i class="r"></i>Rain</span></p>';     // what the hills' colours mean
// A slim card for each planet: its name, when it's up, and its height through the night, all to one scale so they compare. The clock is shown once, on top. A tap opens its page.
// Every planet is always listed, in order from the Sun; one that's never up in the dark is greyed out and has no page.
const inOrder = (n) => { const all = [...n.planets, ...n.low, ...n.hidden, n.pluto]; return ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].map((id) => all.find((p) => p.id === id)); };
// The slider runs six months ahead, a week at a time, as the planets hardly move from one night to the next.
const WEEKS = 26; let weekOn = 0, far = {};
function nightAhead(w) { if (!w) return N[0]; const p = live.place, k = `${p.lat},${p.lon} ${N[0].noon}`; if (far.k !== k) far = { k, sky: skyFor(p) }; return far[w] ??= planetsOn(far.sky, N[0].noon + w * 7 * DAY); }
const aheadSay = (w) => w ? new Date(N[0].noon + w * 7 * DAY).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '') : 'Tonight';
const monthOf = (w) => new Date(N[0].noon + w * 7 * DAY).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
const planetsAhead = () => planetCards(nightAhead(weekOn), weekOn ? 0 : during(0));
const planetList = () => `<div class="pls">${planetsAhead()}</div><div class="card mo ah"><input type="range" min="0" max="${WEEKS}" value="${weekOn}" data-ahead aria-label="Weeks ahead" aria-valuetext="${aheadSay(weekOn)}"><div class="me"><span>${monthOf(0)}</span><b aria-live="polite">${aheadSay(weekOn)}</b><span>${monthOf(WEEKS)}</span></div></div>`;
function planetCards(n, now) {
  const top = Math.max(60, Math.min(90, 117 - Math.abs(live.place.lat))), step = n.rise - n.set > 10 * H ? 6 : 3, ticks = []; for (let t = Math.ceil(n.set / H) * H; t < n.rise; t += H) if (new Date(t).getUTCHours() % step === 0 && Math.abs(t - now) > 3.5 * H && pct(n, t) > 6 && pct(n, t) < 94) ticks.push(t);     // one scale for every date, so a planet's climb shows
  return `<div class="pc pt"><span class="tk">${ticks.map((t) => `<b style="left:${pct(n, t)}%">${hm(t)}</b>`).join('')}${now ? `<b class="n" style="left:${pct(n, now)}%">Now</b>` : ''}</span></div>` + inOrder(n).map((p) => { if (!p.best) return `<div class="card pc off">${orb(ORB[p.name])}<span class="ph"><b>${p.name}</b></span><small>Too close to the Sun</small></div>`;
    return `<button class="card pc" data-go="${p.id}" ${n === N[0] ? '' : 'disabled'}>${orb(ORB[p.name])}<span class="ph"><b>${p.name}</b><small>${p.id === 'pluto' ? '(still a planet)' : upTimes(p)}</small><small>Highest ${p.best.alt}°</small></span>
    <span class="hb dusky"${skyBehind(n)} role="img" aria-label="Highest at ${hm(p.best.t)}, ${p.best.alt}° up">${hill(n, p.alts, top, 'pn')}${now ? `<i style="left:${pct(n, now)}%"></i>` : ''}</span>${chev}</button>`; }).join('');
}
// One planet's page: its height tonight, then figures, and for Jupiter its four big moons.
const hm5 = (t) => hm(Math.round(t / 300e3) * 300e3);
const upWhen = (p) => p.best.alt < 8 ? 'Too low' : upTimes(p);
const upTimes = (p) => p.atSet && p.atRise ? 'All night' : p.atSet ? `Until ${hm5(p.to)}` : p.atRise ? `From ${hm5(p.from)}` : `${hm5(p.from)}–${hm5(p.to)}`;
// Moons: one picture to scale, north up, and a slider for as long as the planet is up on the night you're on: from its rise (or sunset, or now) to its set (or sunrise). Moons behind the planet or in its shadow aren't drawn. Each moon keeps its own label height so the names never jump about.
const LEVEL = { Io: 116, Europa: 40, Ganymede: 138, Callisto: 18, Titan: 40, Rhea: 116, Dione: 18, Tethys: 138 };
const RINGS = () => { const k = Math.sin(MOONS.tilt * Math.PI / 180), oval = (w) => `M${-w} 0A${w} ${w * k} 0 1 0 ${w} 0A${w} ${w * k} 0 1 0 ${-w} 0z`;
  const both = `<path d="${oval(2.27)}${oval(1.4)}" style="fill:var(--sat2);fill-rule:evenodd"/>`; return `<svg viewBox="-2.4 -1.2 4.8 2.4" aria-hidden="true"><defs><clipPath id="near"><rect x="-2.4" y="-1.2" width="4.8" height="1.2"/></clipPath></defs>${both}<ellipse rx="1" ry=".9" style="fill:var(--sat)"/><g clip-path="url(#near)">${both}</g></svg>`; };     // we see the south side, so the near half is on top
// One zoom for all seven nights, so the planet stays the same size. Jupiter's fits Ganymede; Callisto may go out of view, leaving its name and an arrow at the edge.
function moonPic(id, t) {
  const set = MOONS[id], k = (x) => Math.max(0, Math.min(1080, Math.round((x - MOONS.from) / 600e3))), at = k(t);
  const far = { jupiter: 16.2, saturn: 21.5 }[id], body = id === 'saturn' ? 4.8 : 2;
  return `<em style="width:${body / far * 50}%">${id === 'saturn' ? RINGS() : MOONS.spot.some((s) => Math.abs(s - t) < 50 * 60e3) ? orb(ORB.Jupiter) : orb(ORB.Jupiter).replace('var(--spot)', 'none')}</em>${Object.entries(set).map(([name, m]) => { const [x, y, hid] = m[at], X = 50 + x / far * 50, L = LEVEL[name]; if (hid) return ''; if (Math.abs(x) > far - .3) return `<small class="off" style="${x < 0 ? 'left' : 'right'}:6px;top:${L}px">${x < 0 ? `← ${name}` : `${name} →`}</small>`;
    const Y = `(85px - ${(y / far * 50).toFixed(2)}cqw)`; return `<u style="left:${X}%;${L < 85 ? `top:${L + 16}px;height:calc(${Y} - ${L + 16}px)` : `top:calc${Y};height:calc(${L}px - ${Y})`}"></u><i style="left:${X}%;top:calc${Y}"></i><small style="left:${Math.min(88, Math.max(12, X))}%;top:${L}px">${name}</small>`; }).join('')}`;
}
const tidy = (t) => N.some((n) => t === n.set || t === n.rise) ? t : Math.round(t / 300e3) * 300e3;     // to 5 minutes, but sunset and sunrise as on the graph
const moonWhen = (t) => t === NOW ? 'Now' : `${new Date(tidy(t)).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })} ${hm(tidy(t))}`;
const moonUp = (id, t) => { const n = N.find((n) => t >= n.set && t <= n.rise), p = n?.planets.find((p) => p.id === id); if (!n) return 'Daytime'; const a = p ? altNow(p.alts, Math.min(p.alts.at(-1)[0], Math.max(p.alts[0][0] + 1, t))) : -1; return p && t >= p.from && t <= p.to + 300e3 ? `${Math.max(0, Math.round(a))}° up` : 'Not up'; };
const moonAt = (g) => { const T = 600e3, a = +g.dataset.from; return +g.value ? Math.min(Math.floor(a / T) * T + g.value * T, +g.dataset.to) : a; };     // on the tens of minutes, ending exactly when it sets or the Sun rises
const moonsCard = (p, n, now) => { const T = 600e3, a = Math.max(now, p.from), end = p.atRise ? n.rise : p.to, steps = Math.ceil((end - Math.floor(a / T) * T) / T); if (end <= a) return '';     // it has set
  return `<h3 class="cap">Moons</h3><div class="card mo"><div class="tn"><b>${moonWhen(a)}</b><span>${moonUp(p.id, a)}</span></div><div class="mb">${moonPic(p.id, a)}</div><input type="range" min="0" max="${steps}" value="0" data-moons="${p.id}" data-from="${a}" data-to="${end}" aria-label="Time" aria-valuetext="${moonWhen(a)}"><div class="me"><span>${a === now ? 'Now' : hm(tidy(a))}</span><span>${hm(tidy(end))}</span></div></div>`; };
// The moon events that can be seen from here on the night you're on, each with a small picture of what happens. No weather here: too specific.
const DOES = { spot: () => 'Great Red Spot', transit: (m) => `${m} crosses`, shadow: (m) => `${m}’${m.endsWith('s') ? '' : 's'} shadow`, goes: (m) => `${m} disappears`, back: (m) => `${m} reappears` };
// The pictures: the planet with the moon (white) or its shadow (black) on it, or the moon going in behind it or coming out.
const evPic = (kind, id) => { const [c, band] = id === 'jupiter' ? ['jup', 'jup3'] : ['sat', 'sat2'], disc = (x, q) => `<circle cx="${x}" cy="16" r="${q}" style="fill:var(--${c})"/><path d="M${x - q * .9} ${16 - q * .42}h${q * 1.8}M${x - q * .9} ${16 + q * .42}h${q * 1.8}" style="stroke:var(--${band});stroke-width:2;opacity:.6"/>`;
  const dot = (x, q = 3.4) => `<circle cx="${x}" cy="16" r="${q}" style="fill:var(--dot);stroke:var(--panel);stroke-width:1.4"/>`, arrow = (x) => `<path d="M${x} 16h7m-3.200-3.200l3.200 3.200-3.200 3.200" style="fill:none;stroke:var(--dot);stroke-width:2;stroke-linecap:round;stroke-linejoin:round"/>`;
  return `<svg viewBox="0 0 40 32" aria-hidden="true">${{ spot: disc(20, 13) + '<ellipse cx="20" cy="20.500" rx="5" ry="3.200" style="fill:var(--spot)"/>', transit: disc(20, 13) + dot(20, 4.2), shadow: disc(20, 13) + '<circle cx="20" cy="16" r="4.200" style="fill:#000"/>', goes: disc(29, 10) + dot(4.5) + arrow(9.5), back: disc(11, 10) + arrow(23) + dot(35.5) }[kind]}</svg>`; };
function eventsCard(id, n, now) {
  const list = MOONS.events[id].filter((e) => e.a >= n.set && e.a <= n.rise && e.b >= now);
  return `<h3 class="cap">Events</h3><div class="card ml">${list.map((e) => `<div>${evPic(e.kind, id)}<b>${DOES[e.kind](e.moon)}</b><time>${e.a === e.b ? hm(e.a) : e.late ? `until ${hm(e.b)}` : e.cut ? `from ${hm(e.a)}` : `${hm(e.a)}–${hm(e.b)}`}</time></div>`).join('') || '<p>None you could see</p>'}</div>`;
}
// The planet pages run through the 7 nights: #jupiter is tonight, #jupiter3 three nights on. Back goes to the Planets page, which is tonight's.
const planetOn = (id, i) => [...N[i].planets, ...N[i].low, N[i].pluto].find((p) => p.id === id);
function planetPage(n, p, now) {
  const facts = [['Highest', `${p.best.alt}° at ${hm5(p.best.t)}`], ['Brightness', `Mag ${p.mag < 0 ? '−' : ''}${Math.abs(p.mag).toFixed(1)}`], ['Apparent size', `${p.size}″`], ...(['mercury', 'venus'].includes(p.id) ? [['Lit', `${phasePic(p)}${Math.round(p.lit * 100)}%`]] : []), ...(p.id === 'saturn' && MOONS.tilt ? [['Ring tilt', `${Math.round(MOONS.tilt)}°`]] : []), ['Distance', `${p.km.toLocaleString('en-GB')} million km`], ['Next at its best', new Date(p.next).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })]];
  const i = N.indexOf(n), arrow = (to, say, d) => `<button data-night="${p.id}${to || ''}" aria-label="${say}" ${to < 7 && N[to] && planetOn(p.id, to) ? '' : 'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return two(`<div class="card"><div class="tn nn">${arrow(i - 1, 'The night before', 'M15 5l-7 7 7 7')}<b aria-live="polite">${i ? new Date(n.noon).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) : 'Tonight'}</b>${arrow(i + 1, 'The next night', 'M9 5l7 7-7 7')}<span>${upWhen(p)}</span></div><div class="nb pg">${clock(n)}${arc(n, p.alts, p.best, 'pl', orb(ORB[p.name]), now)}${now ? `<div class="nw"><i style="left:${pct(n, now)}%"><b>Now</b></i></div>` : ''}</div><div class="ss"><span class="ends${now && (pct(n, now) < 26 || pct(n, now) > 74) ? ' below' : ''}"><time aria-label="Sunset ${hm(n.set)}">${icon(GOES_DOWN)}${hm(n.set)}</time><time aria-label="Sunrise ${hm(n.rise)}">${icon(COMES_UP)}${hm(n.rise)}</time></span></div>${LEGEND}</div>`
    + (MOONS[p.id] ? moonsCard(p, n, now) : ''), `<h3 class="cap">Figures</h3><div class="card fa">${facts.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>` + (MOONS.events[p.id] ? eventsCard(p.id, n, now) : ''));
}
// The Sun now: the latest photos. White light and flares (extreme ultraviolet) from NASA, H-alpha from the GONG telescopes (grey, tinted red here; only in the app, as its site blocks web pages). A tap opens it bigger.
const SDO = ['NASA/SDO', 'Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams'];
const VIEWS = { white: ['Sunspots', ...SDO], ha: ['H-alpha', 'NSO/GONG', 'NSO/AURA/NSF'], flares: ['Flares', ...SDO] };
const taken = (k) => { const t = SUN[k]?.t; return `${t ? short(live.toLocal(t)) + ', ' + hm(live.toLocal(t)) : 'Latest'}. ${VIEWS[k][1]}`; };
const short = (t, week) => new Date(t).toLocaleDateString('en-GB', { ...(week && { weekday: 'short' }), day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '');
const flare = () => [['Now', SUN.now ?? '–'], ['Biggest today', SUN.big ? `${SUN.big[0]} at ${hm(live.toLocal(SUN.big[1]))}` : SUN.big === null ? 'None yet' : '–'], ['M flare chance', SUN.chance === undefined ? '–' : `${SUN.chance}%`]];
let view = 'white';
const spots = () => { if (!SUN) return '<h3 class="cap">Sun now</h3><div class="card sp"><small>Getting the latest photos</small></div>'; if (!SUN[view]) view = 'white';
  return `<h3 class="cap">Sun now</h3><div class="card sp"><div class="seg" role="group" aria-label="View">${Object.entries(VIEWS).filter(([k]) => SUN[k]).map(([k, w]) => `<button data-view="${k}" aria-pressed="${k === view}">${w[0]}</button>`).join('')}</div><button class="pic ${view}" aria-haspopup="dialog" aria-label="Photo of the Sun in ${VIEWS[view][0]}. Show it bigger"><img src="${SUN[view].src}" alt=""></button><small>${taken(view)}</small>${view === 'flares' ? `<dl>${flare().map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : view === 'white' && SUN.spots ? `<p>${SUN.spots}</p>` : ''}</div>`; };
const sunFirst = () => NOW > N[0].set ? 1 : 0;     // after sunset, on to tomorrow
// The Sun page (all) has the first day with the days ahead and the photos. A day's own page has its bars, then its hours.
function sunPage(i, all) {
  const n = N[i], first = sunFirst(), now = NOW >= n.light.rise && NOW <= n.light.set ? NOW : 0, c = sunny(n), name = i > first ? dn(n) : dayName(n);
  return two(`<div class="card"><div class="tn"><b>${name}</b><span>${new Date(n.noon).toLocaleDateString('en-GB', { ...(i === first && { weekday: 'short' }), day: 'numeric', month: 'long', timeZone: 'UTC' })}</span></div><div class="count ${c && c >= Math.min(3, n.light.hours.filter((h) => ahead(h) && h.t + H / 2 < n.light.set).length) ? 'good' : c ? 'some' : ''}"><h2>${noSun(n) ? 'No forecast yet' : `${c || 'No'} clear hour${c === 1 ? '' : 's'}`}</h2>${all ? `<button class="day24" data-go="sun${i}" aria-label="${name}, hour by hour">Hourly${chev}</button>` : ''}</div>${sunSky(n, now)}</div>${all && now ? cloudCard() : ''}`
    + (all ? `<h3 class="cap">Forecast</h3><div class="slide">${N.map((n, j) => j <= first ? '' : `<button data-go="sun${j}" aria-label="${dn(n)}: ${LOOK[sunKind(n)][1]}${n.light.unsure ? ' (less certain)' : ''}, ${sunny(n)} clear hours of daylight"><b>${dd(n)}</b><span class="${LOOK[sunKind(n)][0]}${n.light.unsure ? ' un' : ''}">${icon({ c: SUNNY, few: SOMESUN, windy: col('Wind')[2], no: CROSS, none: DASH }[sunKind(n)])}</span><small>${sunny(n)}h</small></button>`).join('')}</div>` : ''),
    (all ? spots() : '<h3 class="cap">Hour by hour</h3>' + table(n, now, light(n))));
}
const SUNNY = '<circle cx="12" cy="12" r="4.200"/><path d="M12 2.800v2.400M12 18.800v2.400M2.800 12h2.400M18.800 12h2.400M5.500 5.500l1.700 1.700M16.800 16.800l1.700 1.700M5.500 18.500l1.700-1.700M16.800 7.200l1.700-1.700"/>';
// The solar system: a picture of each planet (the Sun and Moon are in the snapshot) and a bar for when it's up, on the snapshot's clock (sunset to sunrise).
const orb = (d) => `<svg class="orb" viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
const disc = (r, fill) => `<circle cx="16" cy="16" r="${r}" style="fill:var(--${fill})"/>`;
const band = (y, w, k, r) => { const h = Math.sqrt(r * r - (Math.abs(y - 16) + w / 2) ** 2); return `<path d="M${16 - h} ${y}H${16 + h}" style="stroke:var(--${k});stroke-width:${w}"/>`; };
const ORB = {
  Sun: disc(7.5, 'sun') + `<path d="${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const c = Math.cos(a * Math.PI / 180), q = Math.sin(a * Math.PI / 180); return `M${(16 + 10.5 * c).toFixed(1)} ${(16 + 10.5 * q).toFixed(1)}L${(16 + 14 * c).toFixed(1)} ${(16 + 14 * q).toFixed(1)}`; }).join('')}" style="stroke:var(--sun);stroke-width:2.4;stroke-linecap:round"/>`,
  Mercury: disc(8, 'merc') + '<g style="fill:var(--merc2)"><circle cx="13" cy="13" r="2"/><circle cx="19" cy="17" r="2.6"/><circle cx="13.500" cy="20" r="1.300"/></g>',
  Venus: disc(11, 'ven') + '<path d="M7 12c5-3 9 2 17-1M6 18c6-3 11 3 20-1M9 23.500c4-2 8 1 13-1" style="stroke:var(--ven2);stroke-width:2;fill:none;stroke-linecap:round"/>',
  Mars: disc(10, 'mars') + '<path d="M11.500 7.100Q16 9.800 20.500 7.100A10 10 0 0 0 11.500 7.100z" style="fill:var(--ice)"/><path d="M8 16c3-3 5 1 8-1s5 0 7 2c-2 3-5 1-7 3s-6 0-8-4z" style="fill:var(--mars2)"/>',
  Jupiter: disc(13, 'jup') + band(9, 2.4, 'jup2', 13) + band(13.6, 3, 'jup3', 13) + band(19, 2.2, 'jup2', 13) + band(23.4, 2, 'jup3', 13) + '<ellipse cx="20.500" cy="19" rx="3.200" ry="2" style="fill:var(--spot)"/>',
  Pluto: disc(9, 'plu') + '<path d="M17 23.500c-5-3-6.500-5.500-6-8 .6-2.600 4-3 5.500-.6 1.600-2.200 5-1.700 5.400 1 .4 2.600-1.600 5-4.900 7.600z" style="fill:var(--plu2)"/>',
  Saturn: '<g transform="rotate(-18 16 16)"><path d="M1.500 16a14.500 4.600 0 0 1 29 0" style="stroke:var(--sat2);stroke-width:2.600;fill:none"/>' + disc(8.5, 'sat') + band(14, 1.8, 'sat2', 8.5) + '<path d="M1.500 16a14.500 4.600 0 0 0 29 0" style="stroke:var(--sat2);stroke-width:2.600;fill:none"/></g>',
  Uranus: disc(9.5, 'ura') + '<ellipse cx="16" cy="16" rx="3" ry="14" transform="rotate(12 16 16)" style="stroke:var(--ura2);stroke-width:1.300;fill:none"/>',
  Neptune: disc(9.5, 'nep') + '<path d="M9 13h8M13 20h9" style="stroke:var(--nep2);stroke-width:1.600;stroke-linecap:round"/><ellipse cx="19" cy="16" rx="2.600" ry="1.600" style="fill:var(--nep3)"/>',
};
// Coming up: worked out by coming.mjs for this place, by the night they fall on.
const pair = (a, b) => orb(`<g transform="translate(-2 4) scale(.8)">${a}</g><g transform="translate(16.500 0) scale(.5)">${b}</g>`);
const SOONPIC = { meteors: '<path d="M14 17L28 3M17.500 21L27 11.500M10.500 13.500L18 6" style="stroke:var(--sun);stroke-width:2;stroke-linecap:round;opacity:.75"/><circle cx="10" cy="21" r="5" style="fill:var(--sun)"/>', eclipse: disc(12, 'moon') + '<path d="M16 4A12 12 0 0 1 16 28A17 17 0 0 0 16 4z" style="fill:#000;opacity:.45"/>', solar: disc(12, 'sun') + '<circle cx="22" cy="11" r="11" style="fill:var(--panel)"/>', moon: disc(12, 'moon') };
const bodyPic = (id) => SOONPIC[id] ?? ORB[id[0].toUpperCase() + id.slice(1)], soonPic = (p) => { const [a, b] = p.split(' '); return b ? pair(bodyPic(a), bodyPic(b)) : orb(bodyPic(a)); };
const soon = () => !SOON.length ? '' : `<h3 class="cap">Coming up</h3><div class="card soon">${SOON.map((e) => `<div>${soonPic(e.pic)}<p><b>${e.what}</b><small>${e.more}</small></p><time>${short(e.day, 1)}</time></div>`).join('')}</div>`;
// One circle a night: green when more than half the dark hours are clear, amber when fewer are or most of those are windy, red when none is.
const kind = (n) => circle(n.hours.filter((h) => good(h) && ahead(h)), enough(n), n.none);
const SCOPE = '<g transform="rotate(-24 12 9)"><rect x="2.500" y="7.300" width="4" height="3.400" rx=".800"/><rect x="6.500" y="6.300" width="8" height="5.400" rx=".800"/><rect x="14.500" y="5" width="6.500" height="8" rx="1.200"/></g><path d="M11.500 12.200L7.500 21M11.500 12.200L15.500 21"/>';
const nightPic = (k) => icon({ c: SCOPE, few: SOME, windy: col('Wind')[2], no: CROSS, none: DASH }[k]);
// Tonight's own circle, beside the number: the hours still to come, ringed when the models disagree about them.
function tonight(n) { const k = kind(n), left = n.hours.filter((h) => h.dk && ahead(h)), un = !n.none && left.length && differ(left, good, enough(n)); return `<span class="dot ${LOOK[k][0]}${un ? ' un' : ''}" role="img" aria-label="${un ? 'Less certain' : 'The models agree'}">${nightPic(k)}</span>`; }
const weekDot = (n) => `<span class="dot ${LOOK[kind(n)][0]}${n.unsure ? ' un' : ''}" role="img" aria-label="${n.unsure ? 'Less certain' : 'The models agree'}">${nightPic(kind(n))}</span>`;
const week = () => `<h3 class="cap">Forecast</h3><div class="slide">${N.slice(1).map((n, i) => { const k = kind(n), lit = Math.round(n.lit * 100); return `<button data-go="${i + 1}" aria-label="${dn(n)} night: ${word(n)}${n.unsure ? ' (less certain)' : ''}, ${count(n) && count(n) + ', '}Moon ${lit}% lit"><b>${dd(n)}</b><span class="${LOOK[k][0]}${n.unsure ? ' un' : ''}">${nightPic(k)}</span><small>${moonIcon(n)}${lit}%</small></button>`; }).join('')}</div>`;
// Hour by hour: the snapshot's bars turned on their side, with the figures in them. Tap an hour for the rest.
let opened = null;
const per = (v) => v === null ? '–' : v + '%';
const deg = (v) => `${String(Math.round(v)).replace('-', '−')}°`;
const COLS = [     // name and unit, icon, then what counts as green, amber and red (shown in the key; keep in step with the rules above)
  ['Time', 'Start of each hour', '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>'],
  ['Cloud', '%', '<path d="M7 18.5a4.2 4.2 0 0 1-.4-8.4 5.6 5.6 0 0 1 10.8 1.2 3.7 3.7 0 0 1-.4 7.2z"/>', ['0–32', '33–66', '67+']],
  ['Rain', '% chance', '<path d="M7 14.5a4 4 0 0 1-.4-7.9 5.6 5.6 0 0 1 10.8 1.1 3.5 3.5 0 0 1-.4 6.8z"/><path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3"/>', ['0', '1–10', '11+']],
  ['Wind', 'mph', '<path d="M3 9h11.5a2.8 2.8 0 1 0-2.7-3.6M3 13h15.5a2.8 2.8 0 1 1-2.7 3.6M3 17h7"/>', ['0–9', '10–17', '18+']],
  ['Humidity', '%', '<path d="M12 3.5c3.4 4 5.6 7 5.6 10.2a5.6 5.6 0 0 1-11.2 0C6.4 10.500 8.600 7.500 12 3.500z"/><path d="M9.300 14a2.800 2.800 0 0 0 2.400 2.700"/>', ['0–84', '85–92', '93+']],
  ['Seeing', 'out of 5', '<path d="M2.500 12S6 5.800 12 5.800 21.500 12 21.500 12 18 18.200 12 18.200 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', ['4–5', '3', '1–2']],
  ['Air temperature', '°C', '<path d="M14.500 13.800V5.500a2.500 2.500 0 0 0-5 0v8.300a4.300 4.300 0 1 0 5 0z"/><path d="M12 9v8"/>'],
].filter((c) => inApp || c[0] !== 'Seeing');
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const big = document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'sunbox', ariaLabel: 'The Sun, bigger' }));
const bigger = () => { big.innerHTML = `<div><span class="pic ${view}"><img src="${SUN[view].src}" alt="The Sun in ${VIEWS[view][0]}"></span></div><button aria-label="Close">×</button><p>${VIEWS[view][2]}</p>`; big.showModal(); const v = big.firstChild; v.scrollTo((v.scrollWidth - v.clientWidth) / 2, (v.scrollHeight - v.clientHeight) / 2); };
const key = document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'keybox', ariaLabel: 'What the icons and colours mean' }));
const krow = (pic, name, unit, lim) => `<div class="kr${lim ? '' : ' wide'}">${pic}<div><b>${name}</b><small>${unit}</small></div>${(lim ?? []).map(([k, v]) => `<span class="${k}">${v}</span>`).join('')}</div>`;
const limits = (c) => c[3]?.map((v, i) => ['cpx'[i], v]);
const hoursKey = () => COLS.slice(1).map((c) => krow(icon(c[2]), c[0], c[1], limits(c))).join('');
const snapKey = (n, set = SNAP) => Object.entries(set).map(([name, [unit, pic, lim]]) => krow(pic(n), name, unit, typeof lim === 'string' ? limits(col(lim)) : lim)).join('');
function table(n, now, day) {
  if (now && !day ? !HOURS.some((h) => h.t + H > now) : !(day ?? n).hours.length) return '<div class="card">No forecast yet</div>';     // day: that date's daylight instead (the Sun page)
  // 24 hours, day and night (solar observing too), 08:00 to 08:00: a day, then its night. Today's leaves out the hours that have passed (and keeps the hour you're in, when the Sun rises after 08:00).
  const [from, to] = day ? [now || day.set, day.rise] : [now || n.noon - 4 * H, Math.max(n.noon + 20 * H - 1, now)];
  const evs = [PREV, ...N].flatMap((n) => [[n.top.t, `Sun highest, ${Math.round(n.top.alt)}° up`], [n.set, 'Sunset'], [n.dark[0], 'Astronomical night starts'], [n.moonRise, 'Moon rises'], [n.moonSet, 'Moon sets'], [n.dark[1], 'Astronomical night ends'], [n.rise, 'Sunrise'], ...(day ? [[day.set, 'Sunrise']] : [])]).filter((e, i, all) => !(day && /Moon/.test(e[1])) && e[0] >= from && e[0] <= to && all.findIndex((q) => q[1] === e[1] && Math.abs(q[0] - e[0]) < H) === i).sort((a, b) => a[0] - b[0]);
  const hs = day ? day.hours.filter((h) => h.t + H > from) : HOURS.filter((h) => h.t + H > from && h.t <= to);
  // d marks a row in astronomical night (a strip down its left edge), its start and end lines included. The first date and each new one get a line of their own.
  const d = (t) => !day && [PREV, ...N].some((q) => t >= (q.dark[0] ?? Infinity) && t <= q.dark[1]) ? ' d' : '';
  const date = (h, i) => !day && (!i || new Date(h.t).getUTCHours() === 0) ? `<tr class="ev date${d(h.t)}"><td colspan="${COLS.length}"><b>${new Date(h.t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' })}</b></td></tr>` : '';
  const cell = (k, v) => `<td><span class="${k}">${v}</span></td>`;
  return `<table class="hours"><thead><tr>${COLS.map(([name, unit, d]) => `<th scope="col"><button class="tip" aria-haspopup="dialog" aria-label="${name}, ${unit}. Show the key">${icon(d)}</button></th>`).join('')}</tr></thead><tbody>${hs.map((h, i) => {
    const isNow = now >= h.t && now < h.t + H, on = opened === h.t, k = d(Math.max(h.t, now || 0));
    return date(h, i) + `<tr class="h${isNow ? ' now' : ''}${on ? ' on' : ''}${k}" data-h="${h.t}"><td><button aria-expanded="${on}">${isNow ? 'Now' : hm(h.t)}</button></td>${cell(cover(h), h.cloud)}${cell(wet(h), h.chance ?? '–')}${cell(windy(h), h.wind)}${cell(dewy(h), h.hum)}${!inApp ? '' : h.see ? cell(steady(h), stars(h)) : cell('na', '–')}<td>${deg(h.air)}</td></tr>`
      + (on ? `<tr class="more${k}"><td colspan="${COLS.length}"><dl>${[...h.low === null ? [] : [['Low cloud', per(h.low)], ['Mid cloud', per(h.mid)], ['High cloud', per(h.high)]], ['Gusts', h.gust === null ? '–' : h.gust + '<small> mph</small>'], ['Dew point', deg(h.air - h.gap)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></td></tr>` : '')
      + evs.filter((e) => e[0] >= h.t && e[0] < h.t + H).map((e) => `<tr class="ev${d(e[0])}"><td colspan="${COLS.length}"><b>${hm(e[0])}</b> ${e[1]}</td></tr>`).join('');
  }).join('')}</tbody></table>`;
}
// The cloud map. On the home page a strip of the newest satellite picture; a tap opens it all: three hours of pictures, then the next hour as the clouds are moving, on one slider. Also on the Sun page while the Sun is up.
const mapTime = (t) => hm(live.toLocal(t)), stale = (t) => NOW - live.toLocal(t) > 1.5 * H;
const cloudCard = () => { const p = live.place, t = newest(p); return !covered(p) ? '' : `<button class="card cw" data-go="clouds" aria-label="Clouds${t ? `, satellite picture from ${mapTime(t)}` : ''}. Open the map"><span class="cm"><canvas width="686" height="686" data-map></canvas><i></i></span><span class="ft"><b>Clouds</b><small${t && stale(t) ? ' class="old"' : ''}>${t ? mapTime(t) : failed(p) ? 'No picture right now' : ''}</small>${chev}</span></button>`; };
let mapAt = null, playing = 0;     // the moment shown (none: the newest picture), and the timer while it plays
const mapFrames = () => frames(live.place, Date.now()), mapIndex = (f) => { const t = mapAt ?? newest(live.place), i = f.findLastIndex((x) => x[0] <= t); return Math.max(0, i); };
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>';
function cloudPage() {
  const f = mapFrames(), i = mapIndex(f), last = f.length - 1, real = live.toReal(NOW), k = f.findLastIndex((x) => x[0] <= real), z = f[k + 1], cut = Math.max(0, f.findLastIndex((x) => x[1] === 'Satellite')) / (last || 1);
  const at = k < 0 ? 0 : (k + (z ? (real - f[k][0]) / (z[0] - f[k][0]) : 0)) / (last || 1);     // where Now falls between two pictures
  return `<div class="card mo cl"><div class="tn"><b>${f[i] ? mapTime(f[i][0]) : failed(live.place) ? 'No pictures right now' : ''}</b><span>${f[i]?.[1] ?? ''}</span></div><div class="cm"><canvas width="686" height="686" data-map></canvas><i></i></div>
  ${last > 0 ? `<div class="pl"><button data-play aria-label="${playing ? 'Pause' : 'Play'}">${playing ? PAUSE : PLAY}</button><div style="--at:${at};--cut:${cut}"><input type="range" min="0" max="${last}" value="${i}" data-clouds aria-label="Time" aria-valuetext="${mapTime(f[i][0])}, ${f[i][1]}"><s></s><div class="me"><span>${mapTime(f[0][0])}</span><b>Now</b><span>${at < .82 ? mapTime(f[last][0]) : ''}</span></div></div></div>` : ''}
  <p class="pkey"><span><i class="k0"></i>Clear</span><span><i class="k1"></i>Cloud</span></p></div><p class="under">Predicted carries on the last hour’s movement. Experimental.</p><p class="under">Contains modified EUMETSAT Meteosat data ${new Date().getFullYear()}</p>`;
}
const paintMaps = () => { for (const c of app.querySelectorAll('[data-map]')) { const f = mapFrames(); paint(c, c.closest('.cl') ? f[mapIndex(f)]?.[2] : f.findLast((x) => x[1] === 'Satellite')?.[2], live.place); } };
function showMap(i) { const f = mapFrames(), c = app.querySelector('.cl'), x = f[i]; if (!c || !x) return; mapAt = x[0]; c.querySelector('.tn b').textContent = mapTime(x[0]); c.querySelector('.tn span').textContent = x[1]; const r = c.querySelector('input'); r.value = i; r.setAttribute('aria-valuetext', `${mapTime(x[0])}, ${x[1]}`); paintMaps(); }
function play(on) { clearInterval(playing); playing = 0; const b = app.querySelector('[data-play]');
  if (on) { const f = mapFrames(); if (mapIndex(f) >= f.length - 1) showMap(0); playing = setInterval(() => { const f = mapFrames(), i = mapIndex(f) + 1; if (i >= f.length) return play(false); showMap(i); }, 350); }
  if (b) { b.innerHTML = playing ? PAUSE : PLAY; b.setAttribute('aria-label', playing ? 'Pause' : 'Play'); } }
// Settings: the Night view (red on black) and which forecast to use.
const isRed = () => document.documentElement.dataset.theme === 'night';
const gear = '<button class="icon gear" data-go="settings" aria-label="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM9 14.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';     // the suite's settings icon
const settings = () => `<div class="rows"><label class="row"><div><b>Night view</b><small>Red on black, to keep your night vision</small></div><input class="sw" type="checkbox" role="switch" data-red ${isRed() ? 'checked' : ''}></label></div><h3 class="cap" id="fm">Forecast model for ${REGIONS[regionOf(live.place)][0]}</h3><div class="rows models" role="group" aria-labelledby="fm">${listFor(live.place).map((k) => { const [name, from, nights] = MODELS[k]; return `<button class="row" data-model="${k}" aria-pressed="${k === live.model}"><div><b>${name}</b><small>${from}, ${nights} nights</small></div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button>`; }).join('')}</div>`;
// The guide: the real circles and the bars' own key, so they can't drift from what the pages show. Keep the words in step with circle(), word() and differ().
const gdot = (k, un = '') => `<span class="dot ${LOOK[k][0]}${un}">${nightPic(k)}</span>`;
const grow = ([pic, name, say]) => `<div class="row">${pic}<div><b>${name}</b><small>${say}</small></div></div>`;
const guide = () => `<h3 class="cap">Circles</h3><div class="rows gd">${[
  [gdot('c'), 'Clear', 'More than half the dark hours are clear'],
  [gdot('few'), 'Partly clear', 'Half the dark hours or fewer are clear'],
  [gdot('windy'), 'Clear but windy', 'Strong wind for most of the clear hours'],
  [gdot('no'), 'Cloudy', 'No clear hours']].map(grow).join('')}</div>
  <h3 class="cap">Solid or shaded</h3><div class="rows gd">${[
  [gdot('c'), 'Solid', 'The forecast models agree'],
  [gdot('c', ' un'), 'Shaded with a ring', 'Less certain: they disagree, or it’s too far ahead to compare']].map(grow).join('')}</div>
  <h3 class="cap">Bars</h3><div class="card gk">${snapKey(N[0])}</div>`;
// Where everything comes from, as each licence asks, and what leaves the phone. The links open in the browser.
const SITE = 'https://astroimagingtools.com/astro-weather-forecast/', out = (url, name) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
const SOURCES = [
  ['Forecasts', () => `${out('https://open-meteo.com/', 'Weather data by Open-Meteo.com')} (${out('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}), from ECMWF, the Met Office, the Canadian Meteorological Centre, DWD, KNMI, NOAA and the Japan Meteorological Agency. AWF works out the clear hours from it.`],
  ...inApp ? [['Seeing', () => `${out('https://www.7timer.info/', '7Timer!')}`]] : [],
  ['Clouds', () => `Contains modified EUMETSAT Meteosat data ${new Date().getFullYear()}. Coastline: Natural Earth.`],
  ['Sun', () => `Sunspots and flares courtesy of NASA/SDO and the AIA, EVE, and HMI science teams.${inApp ? ' H-alpha: GONG, NSF/NSO/AURA.' : ''} Flare figures: NOAA Space Weather Prediction Center.`],
  ['Places', () => `${out('https://www.geonames.org/', 'GeoNames')}, through Open-Meteo`]];
const about = () => `<h3 class="cap">Privacy</h3><div class="rows"><div class="row"><div><small>No account, no ads and no tracking. Only a rough location, or a town you search for, is sent, to get the forecast and pictures.</small></div></div></div><div class="rows more"><a class="row" href="${SITE}privacy/" target="_blank" rel="noopener"><b>Privacy policy</b>${chev}</a><a class="row" href="${SITE}support/" target="_blank" rel="noopener"><b>Support</b>${chev}</a></div><h3 class="cap">Sources</h3><div class="rows src">${SOURCES.map(([what, say]) => `<div class="row"><div><b>${what}</b><small>${say()}</small></div></div>`).join('')}</div>`;
const back = (title, to = '') => `<header><button class="icon back" data-go="${to}" aria-label="Back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><h1>${title}</h1></header>`;
// On an iPad or a computer the page's parts sit side by side; on a phone they follow each other.
const two = (...parts) => `<div class="side">${parts.map((p) => `<div>${p}</div>`).join('')}</div>`;
// The 24 hour pages, tonight's and each night's after it, all alike: the night's bars, then the hours. The arrows or a swipe go from one night to the next.
const isNight = (v) => /^\d{1,2}$/.test(v) && !!N[+v];
const during = (i) => !i && NOW >= N[0].set && NOW <= N[0].rise ? NOW : 0;     // tonight's Now line
const isDay = (v) => /^sun\d{1,2}$/.test(v) && +v.slice(3) >= sunFirst() && !!N[+v.slice(3)];     // the Sun's day pages, sunrise to sunset, work the same way
const opens = (v) => v === '0' || (isDay(v) && !+v.slice(3)) ? Math.floor(NOW / H) * H : null;     // tonight's, or today's, opens at the hour you're in
const turning = (v) => isNight(v) || isDay(v), turnPage = (v) => isDay(v) ? sunPage(+v.slice(3)) : nightPage(+v), beside = (v, by) => v.replace(/\d+$/, (i) => +i + by);     // beside: the address of the page before or after
const arrow = (to, say, d, ok) => `<button class="icon" data-night="${to}" aria-label="${say}" ${ok ? '' : 'disabled'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
function nightPage(i) {
  const n = N[i];
  return two(`<div class="card">${heading(n, i ? dn(n) + ' night' : 'Tonight', '', i ? weekDot(n) : tonight(n))}${sky(n, during(i))}</div>`, `<h3 class="cap">Hour by hour</h3>` + table(n, i ? 0 : NOW));
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);
let shown = null, cloudsFrom = '';     // the Clouds page goes back to where it was opened from
let stay = false;     // the arrows keep your place on the page
function draw() {
  if (!live.place) return welcome();
  take(); const v = location.hash.slice(1), slid = app.querySelector('.slide')?.scrollLeft, same = v === shown;
  if (!same) { play(false); mapAt = null; weekOn = 0; }
  if (!v || v === 'sun') cloudsFrom = v;
  if (!same) opened = opens(v);
  app.className = ['planets', 'settings', 'guide', 'about', 'clouds'].includes(v) ? 'one' : '';
  if (v === 'clouds') { app.innerHTML = back('Clouds', cloudsFrom) + cloudPage(); live.wantClouds(); }
  else if (v === 'settings') app.innerHTML = back('Settings') + settings() + `<div class="rows more"><button class="row" data-go="guide"><b>Guide to the circles and bars</b>${chev}</button><button class="row" data-go="about"><b>About, privacy and sources</b>${chev}</button></div>`;
  else if (v === 'guide') app.innerHTML = back('Guide', 'settings') + guide();
  else if (v === 'about') app.innerHTML = back('About', 'settings') + about();
  else if (v === 'planets') app.innerHTML = back('Planets') + planetList();
  else if (turning(v)) { const day = isDay(v), to = (by, say, pic) => arrow(beside(v, by), say, pic, turning(beside(v, by)));
    app.innerHTML = back(day ? 'Sun' : '24h detail', day ? 'sun' : '').replace('</header>', `<span class="ar">${to(-1, day ? 'The day before' : 'The night before', 'M15 5l-7 7 7 7')}${to(1, day ? 'The next day' : 'The next night', 'M9 5l7 7-7 7')}</span></header>`) + `<div class="nights"><div>${turnPage(v)}</div></div>`; }
  else if (/^[a-z]+[1-6]?$/.test(v) && planetOn(v.replace(/\d/, ''), +v.replace(/\D/g, ''))?.best) { const i = +v.replace(/\D/g, ''), n = N[i], p = planetOn(v.replace(/\d/, ''), i); app.innerHTML = back(p.name, 'planets') + planetPage(n, p, !i && NOW >= n.set && NOW <= n.rise ? NOW : 0); }
  else if (v === 'sun' || /^sun(hours|\d+)$/.test(v)) { app.innerHTML = back('Sun') + sunPage(sunFirst(), true); live.wantSun(); live.wantClouds(); }     // a day that has gone shows the Sun page
  else { const n = N[0], on = NOW >= n.set && NOW <= n.rise ? NOW : 0;     // by day the clock is all still to come, so no Now line
    const old = !MADE || NOW - MADE > 6 * H, day = Math.floor(NOW / 864e5) === Math.floor(MADE / 864e5) ? '' : short(MADE) + ', ';
    app.innerHTML = `<header><div class="brand">${logo}AWF</div><button class="mid${old || live.note ? ' old' : ''}" data-place aria-haspopup="dialog" aria-label="Place: ${esc(live.place.name)}. Change it"><span>${live.note ? live.note : !old ? esc(live.place.name) : !MADE ? live.busy ? 'Getting the forecast' : 'No forecast' : `Updated ${day}${hm(MADE)}`}</span>${chev}</button>${gear}</header>` + two(`<div class="card">${heading(n, 'Tonight', `<button class="day24" data-go="0" aria-label="24 hour detail for tonight">24h detail${chev}</button>`, tonight(n))}${sky(n, on)}</div>` + cloudCard() + week(), links() + soon()); live.wantClouds(); }
  paintMaps();
  if (same && slid) { const s = app.querySelector('.slide'); if (s) s.scrollLeft = slid; }
  if (!same) { app.style.minHeight = ''; if (!stay) scrollTo(0, 0); shown = v; } stay = false;
}
// The places: one is asked for the first time the app opens. Tapping its name later shows the saved ones, to switch between, add to or remove.
const placeForm = (say = '') => `<button class="go" data-here>Use my location</button><form><label for="town">Or type a town</label><input id="town" type="search" autocomplete="off" enterkeyhint="search"></form><div class="found" aria-live="polite">${say}</div>`;
function welcome() { app.className = 'one'; app.innerHTML = `<header><div class="brand">${logo}AWF</div></header><div class="card where"><h2>Where do you observe?</h2>${placeForm()}</div>`; }
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.600l2.600 5.300 5.800.850-4.200 4.100 1 5.800-5.200-2.750-5.200 2.750 1-5.800-4.200-4.100 5.800-.850z"/></svg>';
const places = () => { const many = live.places.length > 1; return `<h2>Places</h2><div class="places">${live.places.map((p, i) => { const on = p === live.place; return `<div>${many ? `<button class="st" data-star="${i}" aria-pressed="${!!p.fav}" aria-label="Favourite: ${esc(p.name)}">${STAR}</button>` : ''}<button data-saved="${i}"${on ? ' aria-current="true"' : ''}><span><b>${esc(p.name)}</b>${p.here && p.name !== 'My location' ? '<small>My location</small>' : p.more ? `<small>${esc(p.more)}</small>` : ''}</span></button>${on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>' : p.fav ? '' : `<button class="rm" data-drop="${i}" aria-label="Remove ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>`}</div>`; }).join('')}</div>${many ? `<p>The starred place opens first${inApp ? ' and is on your widgets' : ''}.</p>` : ''}
<form><label for="town">Add a place</label><input id="town" type="search" placeholder="Type a town" autocomplete="off" enterkeyhint="search"></form>${live.places.some((p) => p.here) ? '' : '<button class="go alt" data-here>Use my location</button>'}<div class="found" aria-live="polite"></div>`; };
const where = document.body.appendChild(Object.assign(document.createElement('dialog'), { className: 'keybox where', ariaLabel: 'Places', tabIndex: -1 }));
let found = [];
async function here(box) { const out = box.querySelector('.found'); out.textContent = 'Finding you'; try { await usePlace(); } catch (e) { out.textContent = e.message; return; } where.close(); shown = null; draw(); }
async function look(box) { const q = box.querySelector('input').value.trim(), out = box.querySelector('.found'); if (!q) return; box.querySelector('input').blur(); out.textContent = 'Searching';
  try { found = await findPlace(q); out.innerHTML = found.map((p, i) => `<button data-found="${i}"><b>${esc(p.name)}</b><small>${esc(p.more)}</small></button>`).join('') || 'Nothing found. Try the nearest town.'; } catch { out.textContent = 'Can’t search without a connection.'; } }
addEventListener('submit', (e) => { e.preventDefault(); look(e.target.closest('.where')); });
for (const el of [app, key, where]) el.addEventListener('click', () => {});     // iOS only passes on a tap outside a button (an hour's row, a popup's text) if something in the page itself is listening
if (inApp) document.querySelector('meta[name=viewport]').content += ', maximum-scale=1, user-scalable=no';     // no pinch or double-tap zoom in the app; a browser keeps its own
addEventListener('click', (e) => {     // any icon opens the key, any tap closes it
  if (key.open) return key.close();
  const sv = e.target.closest('[data-saved]'); if (sv) { const p = live.places[+sv.dataset.saved]; where.close(); setPlace(p); if (p.here) follow(); shown = null; return draw(); }
  const ch = e.target.closest('[data-drop], [data-star]'); if (ch) { const { drop, star } = ch.dataset, town = where.querySelector('input').value; if (drop) dropPlace(live.places[+drop]); else starPlace(live.places[+star]); where.innerHTML = places(); where.querySelector('input').value = town; return (e.detail ? where : where.querySelector(star ? `[data-star="${star}"]` : '[aria-current]')).focus({ preventScroll: true }); }     // a tap (detail) needs no highlight, a keyboard does
  const box = e.target.closest('.where'); if (box && e.target.closest('[data-here]')) return here(box); const f = e.target.closest('[data-found]'); if (f) { setPlace(found[+f.dataset.found]); where.close(); shown = null; return draw(); }
  const m = e.target.closest('[data-model]'); if (m) { setModel(m.dataset.model); stay = true; draw(); return app.querySelector(`[data-model=${live.model}]`).focus({ preventScroll: true }); }
  if (e.target === where) return where.close(); if (box) return; if (e.target.closest('[data-place]')) { where.innerHTML = places(); where.showModal(); return where.focus({ preventScroll: true }); }
  const t = e.target.closest('.tip'); if (t) { key.innerHTML = t.closest('.nb') ? /sun/.test(location.hash) ? snapKey(N[0], SOLAR) : snapKey(N[+location.hash.slice(1) || 0]) : hoursKey(); return key.showModal(); }
  if (e.target.closest('[data-play]')) return play(!playing);
  if (e.target.closest('.sp .pic')) return bigger(); const w = e.target.closest('[data-view]'); if (w) { app.style.minHeight = `${app.offsetHeight}px`; view = w.dataset.view; w.closest('.sp').previousElementSibling.remove(); w.closest('.sp').outerHTML = spots(); return; } if (e.target.closest('.sunbox > button')) return big.close();
  const a = e.target.closest('[data-night]'); if (a) { const next = a.getAttribute('aria-label'); stay = true; history.replaceState(null, '', `#${a.dataset.night}`); draw(); (app.querySelector(`[aria-label="${next}"]:not(:disabled)`) ?? app.querySelector('[data-night]:not(:disabled)'))?.focus({ preventScroll: true }); return; }
  const b = e.target.closest('[data-go]'); if (b) location.hash = b.dataset.go; const h = e.target.closest('tr.h'); if (h) { opened = opened === +h.dataset.h ? null : +h.dataset.h; draw(); } });
addEventListener('input', (e) => { if (e.target.matches('[data-red]')) { document.documentElement.dataset.theme = e.target.checked ? 'night' : ''; saveNight(isRed()); return e.target.blur(); } if (e.target.matches('[data-clouds]')) { if (playing) play(false); return showMap(+e.target.value); } if (e.target.matches('[data-ahead]')) { weekOn = +e.target.value; const say = aheadSay(weekOn); e.target.setAttribute('aria-valuetext', say); app.querySelector('.ah b').textContent = say; app.querySelector('.pls').innerHTML = planetsAhead(); return; } const id = e.target.dataset.moons; if (!id) return; const t = moonAt(e.target), c = e.target.closest('.mo'); c.querySelector('.tn b').textContent = moonWhen(t); c.querySelector('.tn span').textContent = moonUp(id, t); c.querySelector('.mb').innerHTML = moonPic(id, t); e.target.setAttribute('aria-valuetext', moonWhen(t)); });
addEventListener('hashchange', draw);
document.addEventListener('load', (e) => { if (e.target.matches?.('.pic img')) e.target.parentElement.classList.add('in'); }, true);     // the photo is here: stop the loading ring
addEventListener('error', (e) => { if (e.target.matches?.('.pic img')) e.target.parentElement.classList.add('in'); if (e.target.matches?.('.sp .pic img')) e.target.closest('.sp').querySelector('small').textContent = 'No photo right now'; }, true);
// Every minute, and whenever new figures arrive: redraw, unless a popup is open or the moons' slider is in use.
// A swipe on a 24 hour page or one of the Sun's days: the next one follows the finger in, and takes over past a quarter of the way or on a flick. Not from the screen's edge, where a swipe goes back.
let drag = null;
const pull = (x, how) => { for (const [el, at] of [[drag.el, 0], [drag.next, drag.dir]]) if (el) { el.style.transition = how; el.style.transform = `translateX(calc(${at * 100}% + ${at * 16 + x}px))`; } };
app.addEventListener('touchstart', (e) => { if (drag?.dir) return; const t = e.touches[0], el = e.target.closest('.nights > div'); drag = el && e.touches.length === 1 && t.clientX > 30 && t.clientX < innerWidth - 30 ? { el, x: t.clientX, y: t.clientY, at: e.timeStamp, v: location.hash.slice(1), dir: 0 } : null; }, { passive: true });
app.addEventListener('touchmove', (e) => {
  if (!drag || drag.done) return; const x = e.touches[0].clientX - drag.x, y = e.touches[0].clientY - drag.y;
  if (!drag.dir) { if (Math.hypot(x, y) < 10) return; if (Math.abs(x) < 1.5 * Math.abs(y)) { drag = null; return; } }
  const dir = x < 0 ? 1 : -1;
  if (dir !== drag.dir) { drag.dir = dir; drag.next?.remove(); drag.next = null; const to = beside(drag.v, dir); if (turning(to)) { const was = opened; opened = opens(to); drag.to = to; drag.next = drag.el.parentElement.appendChild(Object.assign(document.createElement('div'), { className: 'nx', inert: true, innerHTML: turnPage(to) })); opened = was; } }
  drag.dx = drag.next ? x : x / 4; pull(drag.dx, 'none');
}, { passive: true });
const letGo = (e) => {
  if (!drag || drag.done || !drag.dir) { if (!drag?.done) drag = null; return; }
  const far = Math.abs(drag.dx), go = e.type === 'touchend' && drag.next && (far > innerWidth / 4 || far > 30 && far / (e.timeStamp - drag.at) > .4), d = drag; d.done = true;
  pull(go ? -d.dir * (d.el.offsetWidth + 16) : 0, matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'transform .22s ease-out');
  setTimeout(() => { if (drag !== d) return; drag = null; if (!d.el.isConnected) return; if (go) { stay = true; history.replaceState(null, '', `#${d.to}`); draw(); } else { d.next?.remove(); d.el.style.transform = ''; } }, 230);
};
app.addEventListener('touchend', letGo); app.addEventListener('touchcancel', letGo);
const calm = () => !drag && !document.querySelector('dialog[open]') && !document.activeElement?.matches('input');
start(() => { if (live.place ? calm() || !N : !app.innerHTML) { stay = true; draw(); } });
