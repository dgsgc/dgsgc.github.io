// The next hour of cloud, worked out from how the last hour's moved: each part of the map is matched with where it was, and the newest picture is slid on the same way.
// Experimental. Pictures are square, SIZE by SIZE, twice as wide as the map so that cloud can come in from outside it.
// How the cloud is moving: pictures of the last hour, oldest first, evenly spaced. Gives a grid of [x, y] steps, in pixels for one gap between pictures.
export function movement(pics, size, { cells = 3, reach = 7, calm = .15 } = {}) {
  const n = pics.length - 1, H = size / 2, W = size / (cells + 1), out = [];
  const soft = pics.map((p) => smooth(p, size));
  for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {     // overlapping windows, half the picture wide
    const x0 = Math.round(cx * (size - H) / Math.max(1, cells - 1)), y0 = Math.round(cy * (size - H) / Math.max(1, cells - 1));
    const cost = (u, v) => {     // how badly the pictures match if everything moved by u, v each step
      let s = 0, m = 0;
      for (let k = 1; k <= n; k++) { const a = soft[n - k], b = soft[n], dx = Math.round(u * k), dy = Math.round(v * k); for (let y = y0; y < y0 + H; y += 3) { const q = y - dy; if (q < 0 || q >= size) continue; for (let x = x0; x < x0 + H; x += 3) { const p = x - dx; if (p < 0 || p >= size) continue; s += Math.abs(b[y * size + x] - a[q * size + p]); m++; } } }
      return m ? s / m : Infinity; };
    const still = cost(0, 0); let best = [0, 0, still];
    for (const [step, r] of [[1, reach], [.25, .75]]) { const [bu, bv] = best; for (let v = -r; v <= r; v += step) for (let u = -r; u <= r; u += step) { const c = cost(bu + u, bv + v); if (c < best[2]) best = [bu + u, bv + v, c]; } }
    out.push({ u: best[0], v: best[1], sure: still > 0 ? Math.max(0, 1 - best[2] / still) : 0 });     // sure: how much better than nothing moving
  }
  const T = out.reduce((s, c) => s + c.sure, 0), mean = T ? [out.reduce((s, c) => s + c.u * c.sure, 0) / T, out.reduce((s, c) => s + c.v * c.sure, 0) / T] : [0, 0];
  return { cells, steps: out.map((c) => { const w = c.sure / (c.sure + calm); return [w * c.u + (1 - w) * mean[0], w * c.v + (1 - w) * mean[1]]; }) };     // an unsure part follows the rest
}
// The newest picture moved on by so many gaps.
export function moved(pic, size, m, gaps) {
  const out = new Float32Array(size * size), c = m.cells - 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (i) => Math.min(c, Math.max(0, (i / size - .25) * 2 * c)), gx = at(x), gy = at(y), i = Math.min(Math.floor(gx), Math.max(0, c - 1)), j = Math.min(Math.floor(gy), Math.max(0, c - 1)), f = gx - i, g = gy - j;
    const mix = (k) => { const s = (a, b) => m.steps[Math.min(c, b) * m.cells + Math.min(c, a)][k]; return (s(i, j) * (1 - f) + s(i + 1, j) * f) * (1 - g) + (s(i, j + 1) * (1 - f) + s(i + 1, j + 1) * f) * g; };
    const p = Math.min(size - 1, Math.max(0, Math.round(x - mix(0) * gaps))), q = Math.min(size - 1, Math.max(0, Math.round(y - mix(1) * gaps)));
    out[y * size + x] = pic[q * size + p];
  }
  return out;
}
// Small patches and gaps rarely last, so the further ahead, the more of them go: each point becomes whatever most of the square around it is, r pixels each way.
export function settled(pic, size, r) {
  let s = pic;
  for (const [along, across] of [[1, size], [size, 1]]) {
    const o = new Float32Array(s.length);
    for (let i = 0; i < size; i++) { let sum = 0, n = 0; const at = (j) => i * across + j * along; for (let j = 0; j < Math.min(r, size); j++) { sum += s[at(j)]; n++; } for (let j = 0; j < size; j++) { if (j + r < size) { sum += s[at(j + r)]; n++; } if (j - r > 0) { sum -= s[at(j - r - 1)]; n--; } o[at(j)] = sum / n; } }
    s = o;
  }
  return s.map((v) => v >= 127.5 ? 255 : 0);
}
function smooth(a, n) {     // softened, so that edges a pixel or two apart still match
  let s = Float32Array.from(a);
  for (let k = 0; k < 2; k++) { const b = new Float32Array(s.length); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const l = Math.max(0, x - 1), r = Math.min(n - 1, x + 1), u = Math.max(0, y - 1) * n, d = Math.min(n - 1, y + 1) * n; b[y * n + x] = (s[y * n + l] + s[y * n + x] * 2 + s[y * n + r] + s[u + x] + s[d + x]) / 6; } s = b; }
  return s;
}
