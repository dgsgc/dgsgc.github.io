// What's coming up in the next two months that can be seen from the place: meteor showers, the Moon or two planets close together, planets at their best, eclipses.
import { sunPosition, moonPosition, altAz, fromJ2000, moonIllumination } from './sky/sky.js';
import { bestNight } from './sky/best-date.mjs';
import { H, DAY } from './engine.mjs';
const D = Math.PI / 180, turn = (a) => ((a + 540) % 360 + 360) % 360 - 180;
const apart = (a, b) => 2 * Math.asin(Math.min(1, Math.hypot(...['x', 'y', 'z'].map((k) => a[k] - b[k])) / 2)) / D;
const dir = (az, alt) => ({ x: Math.cos(alt * D) * Math.cos(az * D), y: Math.cos(alt * D) * Math.sin(az * D), z: Math.sin(alt * D) });
// name, the Sun's longitude (J2000) at the peak: International Meteor Organization working list
const SHOWERS = [['Quadrantid', 283.15], ['Lyrid', 32.32], ['Eta Aquariid', 45.5], ['Delta Aquariid', 127], ['Perseid', 140], ['Orionid', 208], ['Leonid', 235.27], ['Geminid', 262.2], ['Ursid', 270.7]];
const NAMES = { mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune' };
export function coming({ sky, NOW, START }, days = 60, most = 8) {
  const { lat, lon } = sky.place, out = [], hm = (t) => new Date(Math.round(t / 60e3) * 60e3).toISOString().slice(11, 16), end = START + days * DAY, night = (t) => Math.floor((t - DAY / 2) / DAY) * DAY + DAY / 2;     // the evening's date
  const add = (t, what, more, pic, day = night(t)) => { if (t > NOW && t < end) out.push({ t, day, what, more, pic }); };
  const up = (id, l) => { const d = sky.real(l), n = sky.now(id, d); return altAz(n.ra, n.dec, lat, lon, d); }, moonUp = (l) => { const d = sky.real(l), m = moonPosition(d), a = altAz(m.ra, m.dec, lat, lon, d); return { az: a.az, alt: a.alt - 0.95 * Math.cos(a.alt * D) }; };
  for (const [name, at] of SHOWERS) for (let t = START - DAY; t < end; t += H) {
    const f = (l) => turn(sunPosition(sky.real(l)).lambda - 0.0139697 * (sky.toReal(l) / DAY - 10957.5) / 365.25 - at), a = f(t), b = f(t + H); if (!(a <= 0 && b > 0 && b - a < 1)) continue;
    const peak = t - a / (b - a) * H, dark = sky.sunAlt(peak) < -12, lit = moonIllumination(sky.real(peak)), moon = lit < 0.3 ? 'little Moon' : lit < 0.7 ? 'half Moon' : 'bright Moon';
    add(Math.max(peak, NOW + 1), `${name} meteors`, `${dark ? `Peak ${hm(Math.round(peak / 1800e3) * 1800e3)}` : 'Peak in daylight'}, ${moon}`, 'meteors', night(peak)); break;
  }
  const close = Object.fromEntries(['mars', 'venus', 'jupiter', 'saturn'].map((id) => ['moon ' + id, []])), pairs = [['venus', 'mars'], ['venus', 'jupiter'], ['venus', 'saturn'], ['mars', 'jupiter'], ['mars', 'saturn'], ['jupiter', 'saturn']];
  for (let k = 0; k < days; k++) { const best = {};
    for (let t = START + k * DAY; t < START + (k + 1) * DAY; t += 1200e3) { if (t < NOW || sky.sunAlt(t) > -6) continue;
      const m = moonUp(t), p = Object.fromEntries(['venus', 'mars', 'jupiter', 'saturn'].map((id) => [id, up(id, t)])), look = (key, a, b, lim) => { if (a.alt < 8 || b.alt < 8) return; const s = apart(dir(a.az, a.alt), dir(b.az, b.alt)); if (s < lim && s < (best[key]?.s ?? 99)) best[key] = { t, s }; };
      for (const id in p) look('moon ' + id, m, p[id], 4); for (const [a, b] of pairs) look(a + ' ' + b, p[a], p[b], 1.5); }
    for (const key in best) (close[key] ??= []).push(best[key]); }
  for (const key in close) for (const run of close[key].reduce((g, x) => { const l = g.at(-1); if (l && x.t - l.at(-1).t < 1.6 * DAY) l.push(x); else g.push([x]); return g; }, [])) {     // nights running count once, on the closest
    const b = run.reduce((a, x) => (x.s < a.s ? x : a)), [p, q] = key.split(' '); add(b.t, p === 'moon' ? `Moon and ${NAMES[q]}` : `${NAMES[p]} and ${NAMES[q]}`, `${b.s < 0.95 ? 'Under 1°' : `${Math.round(b.s)}°`} apart at ${hm(b.t)}`, key); }
  for (const id in NAMES) { const t = bestNight(id, START, sky.now, sunPosition); if (!t || t >= end) continue;
    const inner = id === 'mercury' || id === 'venus', east = turn(sky.now(id, sky.real(t)).ra - sunPosition(sky.real(t)).ra) > 0;
    add(Math.max(t, NOW + 1), `${NAMES[id]} at its best`, inner ? (east ? 'Low, just after sunset' : 'Before sunrise') : id === 'uranus' || id === 'neptune' ? 'Up all night, needs a scope' : 'Brightest, up all night', id, t); }
  // Eclipses: the Moon against the Earth's shadow, or against the Sun as seen from here.
  let was = null; for (let t = NOW; t < end; t += H) { const d = sky.real(t), s = sunPosition(d), m = moonPosition(d), e = turn(m.lambda - s.lambda);
    if (was !== null && was > 90 && e < -90) lunar(t); if (was !== null && was < 0 && was > -90 && e >= 0) solar(t); was = e; }
  function lunar(t0) { let b = { s: 9 }; for (let t = t0 - 5 * H; t < t0 + 5 * H; t += 120e3) { const d = sky.real(t), m = moonPosition(d), s = sunPosition(d), q = Math.hypot(turn(m.lambda - s.lambda - 180), m.beta); if (q < b.s) b = { s: q, t, m }; }
    const par = Math.asin(6378.14 / b.m.dist) / D, r = 0.2725 * par, um = 1.02 * (par - 0.264), pen = 1.02 * (par + 0.269); if (b.s > pen + 0.3 * r) return; if (moonUp(b.t).alt < 0) return;
    add(b.t, b.s < um - r ? 'Total lunar eclipse' : b.s < um + r ? 'Partial lunar eclipse' : 'Faint lunar eclipse', `${b.s < um + r ? 'Deepest' : 'Slight shading, deepest'} ${hm(b.t)}`, 'eclipse'); }
  function solar(t0) { let b = { s: 9 }; for (let t = t0 - 5 * H; t < t0 + 5 * H; t += 120e3) { const d = sky.real(t), s = sunPosition(d), a = altAz(s.ra, s.dec, lat, lon, d); if (a.alt < 0) continue; const m = moonUp(t), q = apart(dir(a.az, a.alt), dir(m.az, m.alt)); if (q < b.s) b = { s: q, t }; }
    if (b.s < 0.5) add(b.t, 'Partial solar eclipse', `Deepest near ${hm(Math.round(b.t / 600e3) * 600e3)}. Solar filter needed`, 'solar', Math.floor(b.t / DAY) * DAY); }
  return out.sort((a, b) => a.day - b.day || a.t - b.t).slice(0, most);
}
