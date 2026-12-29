// When Jupiter's Great Red Spot faces us. The turn of the cloud tops (System II) is Meeus, Astronomical Algorithms, chapter 43, the lower-accuracy method.
// The spot drifts, so its longitude is a measured figure that has to be updated now and then: Sky & Telescope (from JUPOS) gives 91 degrees on 1 June 2026, moving 1.75 a month.
const D = Math.PI / 180, sin = (a) => Math.sin(a * D), cos = (a) => Math.cos(a * D);
export const SPOT = { on: Date.UTC(2026, 5, 1), lon: 91, perMonth: 1.75 };
export const spotLongitude = (t) => SPOT.lon + (t - SPOT.on) / 86400e3 / 30.44 * SPOT.perMonth;
export function centralMeridian(t) {     // System II longitude in the middle of Jupiter's disc, as lit by the Sun
  const d = t / 86400000 + 2440587.5 + 69 / 86400 - 2451545;
  const V = 172.74 + 0.00111588 * d, M = 357.529 + 0.9856003 * d, N = 20.02 + 0.0830853 * d + 0.329 * sin(V), J = 66.115 + 0.9025179 * d - 0.329 * sin(V);
  const A = 1.915 * sin(M) + 0.02 * sin(2 * M), B = 5.555 * sin(N) + 0.168 * sin(2 * N), K = J + A - B;
  const R = 1.00014 - 0.01671 * cos(M) - 0.00014 * cos(2 * M), r = 5.20872 - 0.25208 * cos(N) - 0.00611 * cos(2 * N);
  const dist = Math.sqrt(r * r + R * R - 2 * r * R * cos(K)), psi = Math.asin(R / dist * sin(K)) / D;
  const w = 187.23 + 870.1869088 * (d - dist / 173) + psi - B - Math.sign(sin(K)) * 57.3 * sin(psi / 2) ** 2;
  return ((w % 360) + 360) % 360;
}
export function spotTimes(from, to) {     // each time the spot is in the middle; well placed for about an hour either side
  const off = (t) => ((centralMeridian(t) - spotLongitude(t) + 540) % 360) - 180, out = [];
  for (let t = from; t < to; t += 600e3) { const a = off(t), b = off(t + 600e3); if (a <= 0 && b > 0 && b - a < 90) out.push(t - a / (b - a) * 600e3); }
  return out;
}
if (globalThis.process?.argv?.[1]?.endsWith('red-spot.mjs')) console.log('book 72.74, ours', centralMeridian(Date.UTC(1992, 11, 16) - 10e3).toFixed(2));     // the book's example 43.a
