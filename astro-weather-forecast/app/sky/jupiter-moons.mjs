// Where Jupiter's four big moons are, in Jupiter radii from its centre: x to the west (right, facing south), y to the north.
// Meeus, Astronomical Algorithms, chapter 44, the low-accuracy method. Self-test: node jupiter-moons.mjs
const D = Math.PI / 180, sin = (a) => Math.sin(a * D), cos = (a) => Math.cos(a * D);
export function jupiterMoons(date) {
  const d = date.getTime() / 86400000 + 2440587.5 + 69 / 86400 - 2451545;
  const V = 172.74 + 0.00111588 * d, M = 357.529 + 0.9856003 * d, N = 20.02 + 0.0830853 * d + 0.329 * sin(V), J = 66.115 + 0.9025179 * d - 0.329 * sin(V);
  const A = 1.915 * sin(M) + 0.02 * sin(2 * M), B = 5.555 * sin(N) + 0.168 * sin(2 * N), K = J + A - B;
  const R = 1.00014 - 0.01671 * cos(M) - 0.00014 * cos(2 * M), r = 5.20872 - 0.25208 * cos(N) - 0.00611 * cos(2 * N);
  const dist = Math.sqrt(r * r + R * R - 2 * r * R * cos(K)), psi = Math.asin(R / dist * sin(K)) / D;
  const lam = 34.35 + 0.083091 * d + 0.329 * sin(V) + B, DS = 3.12 * sin(lam + 42.8);
  const DE = DS - 2.22 * sin(psi) * cos(lam + 22) - 1.3 * (r - dist) / dist * sin(lam - 100.5);
  const t = d - dist / 173, u = [163.8069 + 203.4058646 * t, 358.414 + 101.2916335 * t, 5.7176 + 50.234518 * t, 224.8092 + 21.48798 * t].map((x) => x + psi - B);
  const G = 331.18 + 50.310482 * t, Q = 87.45 + 21.569231 * t, a = 2 * (u[0] - u[1]), b = 2 * (u[1] - u[2]);
  const rad = [5.9057 - 0.0244 * cos(a), 9.3966 - 0.0882 * cos(b), 14.9883 - 0.0216 * cos(G), 26.3627 - 0.1939 * cos(Q)];
  const add = [0.473 * sin(a), 1.065 * sin(b), 0.165 * sin(G), 0.843 * sin(Q)];
  return ['Io', 'Europa', 'Ganymede', 'Callisto'].map((name, i) => { const w = u[i] + add[i], x = rad[i] * sin(w), y = -rad[i] * cos(w) * sin(DE), v = w - psi, sx = rad[i] * sin(v), sy = -rad[i] * cos(v) * sin(DS);     // sx, sy: the same as seen from the Sun, for shadows and eclipses
    return { name, x: +x.toFixed(2), y: +y.toFixed(2), hidden: cos(w) < 0 && Math.hypot(x, y) < 1, front: cos(w) > 0 && Math.hypot(x, y) < 1,
      near: cos(w) > 0, on: x * x + (y * 1.069) ** 2 < 1, lit: sx * sx + (sy * 1.069) ** 2 >= 1, sunSide: cos(v) > 0 }; });     // on: in line with the disc (Jupiter is a little flattened)
}
if (globalThis.process?.argv?.[1]?.endsWith('jupiter-moons.mjs')) {     // the book's example 44.a: 16 December 1992, 0h
  const want = [[-3.44, 0.21], [7.44, 0.25], [1.24, 0.65], [7.08, 1.1]], got = jupiterMoons(new Date(Date.UTC(1992, 11, 16) - 10e3));
  got.forEach((m, i) => console.log(m.name, m.x, m.y, 'book', want[i].join(' '), Math.abs(m.x - want[i][0]) < 0.05 && Math.abs(m.y - want[i][1]) < 0.05 ? 'ok' : 'WRONG'));
}
