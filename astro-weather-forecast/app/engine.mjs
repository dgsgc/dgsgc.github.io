// Works out everything the pages show for a place: seven nights of Sun, Moon, planets and forecast.
// Times are the place's own clock times held as if they were UTC ("local"), so the pages can print them simply; real() turns one back into a true moment.
import { altAz, sunPosition, moonAltitude, moonIllumination, moonWaxing, fromJ2000 } from './sky/sky.js';
import { planetPosition } from './sky/planets.js';
import { jupiterMoons } from './sky/jupiter-moons.mjs';
import { saturnMoons, ringTilt } from './sky/saturn-moons.mjs';
import { moonEvents } from './sky/moon-events.mjs';
import { bestNight } from './sky/best-date.mjs';
import { spotTimes } from './sky/red-spot.mjs';
import { plutoPosition } from './sky/pluto.mjs';

export const H = 3600e3, DAY = 24 * H, IDS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const cross = (f, a, b, level, up) => {     // to the minute: ten-minute steps, then the minute inside
  const S = 600e3; for (let t = a; t < b; t += S) { const p = f(t) - level, q = f(t + S) - level;
    if (up ? p < 0 && q >= 0 : p >= 0 && q < 0) for (let u = t; u < t + S; u += 60e3) { const r = f(u + 60e3) - level; if (up ? r >= 0 : r < 0) return u; } } return null; };

export function clockFor(tz) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }), memo = new Map();
  const off = (t) => { const k = Math.floor(t / 900e3); if (!memo.has(k)) { const p = Object.fromEntries(f.formatToParts(k * 900e3).map((x) => [x.type, +x.value])); memo.set(k, Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - k * 900e3); } return memo.get(k); };
  return { toLocal: (t) => t + off(t), toReal: (l) => l - off(l - off(l)) };
}
export function skyFor(place) {
  const { lat, lon } = place, { toLocal, toReal } = clockFor(place.tz), real = (l) => new Date(toReal(+l));
  const where = (id, d) => id === 'pluto' ? { ...plutoPosition(d), lit: 1 } : planetPosition(id, d);
  const now = (id, d) => { const p = where(id, d); return fromJ2000(p.ra, p.dec, d); };     // in today's coordinates
  const sunAlt = (l) => { const d = real(l), s = sunPosition(d); return altAz(s.ra, s.dec, lat, lon, d).alt; };
  return { place, toLocal, toReal, real, where, now, sunAlt, moonAlt: (l) => moonAltitude(lat, lon, real(l)), planetAlt: (id, l) => { const d = real(l), n = now(id, d); return altAz(n.ra, n.dec, lat, lon, d).alt; } };
}

const SEE = [0, 0.4, 0.6, 0.9, 1.1, 1.4, 1.75, 2.25, 3];     // 7Timer's seeing steps 1 to 8, in arcseconds
// wx: what forecast.mjs fetched. Gives one hour's weather in the shape the pages use, or null when there's no forecast for it.
function weather(wx, sky) {
  if (!wx) return () => null;
  const F = wx.forecast.hourly, at = new Map(F.time.map((t, i) => [t * 1000, i])), S = wx.seeing;
  return (l) => {
    const t = Math.floor(sky.toReal(l) / H) * H, i = at.get(t); if (i === undefined || ['cloud_cover', 'wind_speed_10m', 'temperature_2m', 'dew_point_2m', 'relative_humidity_2m'].some((k) => F[k][i] == null)) return null;
    const j = Math.min(i + 1, F.time.length - 1), v = (k, n = i) => { const x = F[k][n] ?? F[k][i]; return x == null ? null : Math.round(x); };     // rain and gusts are given for the hour before, so the next one's
    const mm = F.precipitation[j] ?? 0, chance = v('precipitation_probability', j), s = S?.steps.find((q) => Math.abs(q[0] - t - H / 2) <= 1.5 * H);
    return { low: v('cloud_cover_low'), mid: v('cloud_cover_mid'), high: v('cloud_cover_high'), cloud: v('cloud_cover'), chance, rain: chance >= 50 || mm >= 0.2,
      wind: v('wind_speed_10m'), gust: v('wind_gusts_10m', j), air: v('temperature_2m'), gap: F.temperature_2m[i] - F.dew_point_2m[i], hum: v('relative_humidity_2m'), see: s ? SEE[s[1]] ?? null : null };
  };
}

// Where a night starts and ends, by the Sun.
function edges({ sunAlt }, noon) {
  const end = noon + DAY;
  let least = [90, noon]; for (let t = noon; t < end; t += 600e3) { const a = sunAlt(t); if (a < least[0]) least = [a, t]; }
  let set = cross(sunAlt, noon, end, -0.833, false), rise = cross(sunAlt, noon, end, -0.833, true);
  if (set === null || rise === null) [set, rise] = least[0] > -0.833 ? [least[1] - 600e3, least[1] + 600e3] : [set ?? noon, rise ?? end];     // the far north: no night, or no day
  const dark = [cross(sunAlt, noon, end, -18, false), cross(sunAlt, noon, end, -18, true)], dusk = [cross(sunAlt, noon, end, -6, false) ?? set, cross(sunAlt, noon, end, -6, true) ?? rise];
  const limit = Math.min(-6, Math.max(-12, least[0] + 4));     // dark enough to count: the Sun 12 below, or near midsummer the darkest few hours
  return { set, rise, dark, dusk, limit, dim: [cross(sunAlt, noon, end, limit, false) ?? set, cross(sunAlt, noon, end, limit, true) ?? rise] };
}
// Each planet's height through a night, when it's up, and its best while it's reasonably dark.
function planets(sky, n) {
  const { set, rise, dusk } = n, ps = IDS.map((id) => {
    let b = null, from = null, to = null; const alts = [];
    for (let t = set, k = 0; t <= rise; t += 300e3, k++) { const alt = sky.planetAlt(id, t); if (k % 3 === 0 || t + 300e3 > rise) alts.push([t, +alt.toFixed(1)]);
      if (alt > 0) { from ??= t; to = t; if (t >= dusk[0] && t <= dusk[1] && (!b || alt > b.alt)) b = { t, alt }; } }
    if (b) b.alt = Math.round(b.alt);
    return { id, name: id[0].toUpperCase() + id.slice(1), from, to, atSet: from === set, atRise: to !== null && to > rise - 360e3, best: b, alts };
  });
  n.pluto = ps.pop(); n.planets = ps.filter((p) => p.best?.alt >= 8); n.low = ps.filter((p) => p.best && p.best.alt < 8); n.hidden = ps.filter((p) => !p.best);
  return n;
}
// Only the planets on a night further ahead, for the slider on the Planets page.
export const planetsOn = (sky, noon) => planets(sky, { noon, ...edges(sky, noon) });

export function work(place, wx, moment) {
  const sky = skyFor(place), { real, sunAlt, where } = sky, NOW = sky.toLocal(moment), wxAt = weather(wx, sky);
  // Tonight: from sunrise on it's the coming night, before that it's still last night's.
  const midnight = Math.floor(NOW / DAY) * DAY, up = cross(sunAlt, midnight, midnight + 12 * H, -0.833, true);
  const START = midnight + 12 * H - (up !== null && NOW < up ? DAY : 0);
  const best = Object.fromEntries(IDS.map((id) => [id, bestNight(id, START, sky.now, sunPosition)]));
  const evening = (id, d) => (((sky.now(id, d).ra - sunPosition(d).ra) % 360) + 540) % 360 - 180 > 0;     // east of the Sun, so lit on its right
  const hour = (t, limit) => { const w = wxAt(t), sun = sunAlt(t); return w && { t, ...w, sun, dk: sun < limit }; };
  const all = [];
  for (let i = -1; i < 15; i++) {     // tonight and the next 6, then as many more as the forecast reaches
    const noon = START + i * DAY, end = noon + DAY;
    const { set, rise, dark, dusk, limit, dim } = edges(sky, noon);
    const day = []; for (let t = noon; t < end; t += H) { const h = hour(t, limit); if (h) day.push(h); }
    const n = { noon, set, rise, dark, dusk, limit, dim, day, hours: day.filter((h) => h.t >= Math.floor(set / H) * H && h.t <= Math.ceil(rise / H) * H) };
    n.none = n.hours.length < (rise - set) / H * 0.7; if (n.none && i > 6) break;
    let top = null; for (let t = noon - 2 * H; t < noon + 2.5 * H; t += 60e3) { const alt = sunAlt(t); if (!top || alt > top.alt) top = { t, alt }; } n.top = top;
    n.moon = []; for (let t = set; t <= rise; t += 600e3) n.moon.push([t, sky.moonAlt(t)]);
    n.moonRise = cross(sky.moonAlt, noon, end, -0.3, true); n.moonSet = cross(sky.moonAlt, noon, end, -0.3, false);
    const mid = real((set + rise) / 2); n.lit = moonIllumination(mid); n.waxing = moonWaxing(mid);
    all.push(n);
    if (i < 0) continue;
    n.seeing = n.hours.filter((h) => h.see).length >= n.hours.length / 2;
    planets(sky, n);
    for (const p of [...n.planets, ...n.low, n.pluto]) if (p.best) { const d = real(p.best.t), w = where(p.id, d); Object.assign(p, { mag: +w.mag.toFixed(1), size: +w.size.toFixed(1), km: Math.round(w.distAu * 149.5979), lit: +w.lit.toFixed(2), next: best[p.id], waxing: evening(p.id, d) }); }
  }
  const early = []; for (let t = all[0].noon - 12 * H; t < all[0].noon; t += H) { const h = hour(t, -12); if (h) early.push(h); }
  const hours = [...early, ...all.flatMap((n) => n.day)], N = all.slice(1);
  // Each date's daylight, for the Sun page.
  for (const n of N) { const rise = cross(sunAlt, n.noon - 12 * H, n.noon, -0.833, true) ?? n.noon - 12 * H, alts = []; for (let t = rise; t <= n.set; t += 20 * 60e3) alts.push([t, +sunAlt(t).toFixed(1)]);
    n.light = { rise, set: n.set, alts, hours: hours.filter((h) => h.t + H > rise && h.t <= n.set) }; }
  sureness(N, wx?.others, sky);
  return { N, prev: all[0], hours, NOW, MADE: wx ? sky.toLocal(wx.made) : null, sky, START };
}

// A night is certain only when every other model that reaches it gives it the same colour: plenty of clear hours, a few or none. With no other to ask, it's less certain.
// Tested on a year of nights against satellite cloud maps: solid greens were right 94% of the time on the day, 92% a day ahead and 86% at three days; ringed ones 67, 65 and 52%.
export const clear = (h) => h.dk && h.cloud < 33 && !h.rain;
export const enough = (n) => Math.floor(n.hours.filter((h) => h.dk).length / 2) + 1;     // more than half
// Would another model give these hours a different colour? Yes too if none reaches that far.
export function differ(hours, ok, need) {
  const sort = (c) => !c ? 0 : c < need ? 1 : 2, shown = sort(hours.filter(ok).length), said = (hours[0]?.says ?? []).map((_, m) => hours.some((h) => h.says[m] === null) ? null : sort(hours.filter((h) => h.says[m]).length)).filter((x) => x !== null);
  return !said.length || said.some((x) => x !== shown);
}
function sureness(N, others = [], sky) {     // for each night, and for its daylight (the Sun page)
  const all = others.map((o) => ({ ...o, at: new Map(o.time.map((t, i) => [t * 1000, i])) }));
  const says = (h) => all.map((o) => { const k = o.at.get(Math.floor(sky.toReal(h.t) / H) * H); return k === undefined || o.cloud?.[k] == null ? null : o.cloud[k] < 33 && !((o.mm[k + 1] ?? 0) >= 0.2 || (o.chance[k + 1] ?? 0) >= 50); });     // each other model: clear, not, or no forecast. The same clear hour as ours; rain is given for the hour before
  for (const n of N) {
    for (const h of n.hours) if (h.dk) h.says = says(h);
    n.unsure = differ(n.hours.filter((h) => h.dk), clear, enough(n));
    const lit = n.light.hours.filter((h) => h.t + H / 2 > n.light.rise && h.t + H / 2 < n.light.set); for (const h of lit) h.says = says(h);
    n.light.unsure = differ(lit, (h) => h.cloud < 33 && !h.rain, 3);
  }
}

// The big moons every 10 minutes, and their events that can be seen from here: planet at least 10 degrees up and the Sun 6 below.
export function moons({ sky, START }) {
  const from = START - DAY / 2, out = { from, jupiter: {}, saturn: {}, events: {} }, end = START + 7 * DAY, five = (t) => Math.round(t / 300e3) * 300e3;
  for (const [id, f] of [['jupiter', jupiterMoons], ['saturn', saturnMoons]]) {
    for (let k = 0; k <= 1080; k++) for (const m of f(sky.real(from + k * 600e3))) (out[id][m.name] ??= []).push([m.x, m.y, (!m.near && m.on) || (!m.sunSide && !m.lit) ? 1 : 0]);
    const ok = (t) => sky.sunAlt(t) < -6 && sky.planetAlt(id, t) >= 10, list = moonEvents((t) => f(sky.real(t)), START, end), got = [];
    if (id === 'jupiter') { out.spot = spotTimes(sky.toReal(START), sky.toReal(end)).map((t) => Math.round(sky.toLocal(t) / 60e3) * 60e3); for (const t of out.spot) list.push({ moon: '', kind: 'spot', from: t - 50 * 60e3, to: t + 50 * 60e3 }); }
    for (const e of list) {
      if (e.kind === 'gone') { if (ok(e.from)) got.push({ moon: e.moon, kind: 'goes', a: five(e.from), b: five(e.from) }); if (ok(e.to)) got.push({ moon: e.moon, kind: 'back', a: five(e.to), b: five(e.to) }); continue; }
      let a = null, z = null; for (let t = e.from; t <= e.to; t += 60e3) if (ok(t)) { a ??= t; z = t; }
      if (a !== null) got.push({ moon: e.moon, kind: e.kind, a: five(a), b: five(z), ...(a > e.from && { late: 1 }), ...(z < e.to && { cut: 1 }) });
    }
    out.events[id] = got.sort((p, q) => p.a - q.a);
  }
  out.tilt = Math.abs(ringTilt(sky.real(START + 3.5 * DAY)));
  return out;
}
