// Pluto (still a planet): RA and Dec (J2000), distance, size and brightness, the same way as Target Planner's planets.js:
// JPL's approximate orbital elements (Standish, valid 1800-2050) with light time.
const { heliocentric } = await import('./planets.js');
const D = Math.PI / 180, E0 = [39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684], RATE = [-0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482];
function helio(ms) {
  const T = (ms / 86400000 + 2440587.5 - 2451545) / 36525, [a, e, I, L, peri, node] = E0.map((v, k) => v + RATE[k] * T), w = (peri - node) * D, M = (L - peri) * D;
  let E = M; for (let k = 0; k < 30; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(node * D), sO = Math.sin(node * D), cI = Math.cos(I * D), sI = Math.sin(I * D);
  return [(cw * cO - sw * sO * cI) * x - (sw * cO + cw * sO * cI) * y, (cw * sO + sw * cO * cI) * x + (cw * cO * cI - sw * sO) * y, sw * sI * x + cw * sI * y];
}
export function plutoPosition(date) {
  const earth = heliocentric('earth', date), geo = (ms) => helio(ms).map((v, k) => v - earth[k]);
  let g = geo(date.getTime()); g = geo(date.getTime() - Math.hypot(...g) * 499005);
  const distAu = Math.hypot(...g), r = Math.hypot(...helio(date.getTime())), o = 23.43928 * D, [x, y, z] = g, yq = y * Math.cos(o) - z * Math.sin(o), zq = y * Math.sin(o) + z * Math.cos(o);
  return { ra: (Math.atan2(yq, x) / D + 360) % 360, dec: Math.atan2(zq, Math.hypot(x, yq)) / D, distAu, size: 3.28 / distAu, mag: -1.0 + 5 * Math.log10(r * distAu) };
}
