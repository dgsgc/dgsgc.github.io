// Where Saturn's four brightest moons are, in Saturn radii from its centre: x to the west (right, facing south), y to the north along its axis.
// Orbits taken as level with the rings and round (Titan's slightly oval), at their known speeds, started from NASA JPL Horizons positions for 28 December 2026.
// Checked against NASA for March 2027, October 2027 and December 2028: within 0.09 radii (Titan 0.16).
import { heliocentric } from './planets.js';
const D = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((v) => v / Math.hypot(...a));
const eq = ([x, y, z]) => { const c = Math.cos(23.43928 * D), s = Math.sin(23.43928 * D); return [x, y * c - z * s, y * s + z * c]; };
const POLE = [Math.cos(83.537 * D) * Math.cos(40.589 * D), Math.cos(83.537 * D) * Math.sin(40.589 * D), Math.sin(83.537 * D)], E1 = unit(x3([0, 0, 1], POLE)), E2 = x3(POLE, E1);
export const T0 = Date.UTC(2026, 11, 28), DAY = 86400e3;
// name, distance, degrees a day, where it was at T0, then for Titan how oval and where it is closest
export const ORBITS = [['Tethys', 4.889, 190.6979085, 75.264], ['Dione', 6.262, 131.5349316, 62.666], ['Rhea', 8.745, 79.6900478, 76.922], ['Titan', 20.274, 22.5769768, 80.309, 0.0288, 219.5]];
function views(date) {     // the directions of Saturn from the Earth and the Sun, and the light time in days
  const t = date.getTime(), earth = heliocentric('earth', date); let sun = heliocentric('saturn', date), geo = sun.map((v, i) => v - earth[i]);
  const lag = Math.hypot(...geo) * 499.005 / 86400; sun = heliocentric('saturn', new Date(t - lag * DAY)); geo = sun.map((v, i) => v - earth[i]);
  return { geo: unit(eq(geo)), sun: unit(eq(sun)), lag };
}
const seen = (r, s) => { const n = unit(POLE.map((v, i) => v - dot(POLE, s) * s[i])), e = x3(n, s); return [-dot(r, e), dot(r, n), dot(r, s)]; };
export function saturnMoons(date, orbits = ORBITS) {
  const { geo, sun, lag } = views(date), t = (date.getTime() - T0) / DAY - lag;
  return orbits.map(([name, a, rate, start, e = 0, near = 0]) => {
    const L = start + rate * t, M = (L - near) * D, l = (L + 2 * e / D * Math.sin(M)) * D, q = a * (1 - e * Math.cos(M)), r = E1.map((v, i) => q * (v * Math.cos(l) + E2[i] * Math.sin(l)));
    const g = seen(r, geo), s = seen(r, sun), on = ([x, y]) => x * x + (y / 0.903) ** 2 < 1;     // Saturn is flattened
    return { name, x: +g[0].toFixed(3), y: +g[1].toFixed(3), near: g[2] < 0, on: on(g), sunSide: s[2] < 0, lit: !on(s) };
  });
}
export const ringTilt = (date) => Math.asin(-dot(POLE, views(date).geo)) / D;     // plus: we see the north side
