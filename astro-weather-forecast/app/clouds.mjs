// The cloud map: 300 km across with the place in the middle. What's up there comes from the Meteosat satellites (EUMETSAT's cloud mask: simply cloud or clear,
// every 15 minutes, day and night). The next hour is the last hour's movement carried on (drift.mjs). Pictures are fetched twice as wide as they're shown, so that cloud can drift in from outside.
import { get } from './net.mjs';
import { movement, moved, settled } from './drift.mjs';
const R = 6378137, RAD = Math.PI / 180, MIN = 60e3, STEP = 15 * MIN, BACK = 12, PX = 200, WIDE = PX * 2, FADE = [4, 8, 12, 14, 18, 22], FAR = FADE.length, H = 3600e3;
const SAT = 'https://view.eumetsat.int/geoserver/', LAYER = 'msg_fes:clm';
// Too near the edge of what the satellite over Africa can see, or beyond it.
export const covered = (p) => Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD) > Math.cos(68 * RAD);
const mercY = (lat) => R * Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)), half = (p) => 150e3 / Math.cos(p.lat * RAD);     // web map metres stretch away from the equator
const map = (p, layer, size, more = '', wide = 1) => { const x = p.lon * RAD * R, y = mercY(p.lat), h = half(p) * wide;
  return `${SAT}wms?service=WMS&version=1.3.0&request=GetMap&crs=EPSG:3857&styles=&format=image/png&layers=${layer}&width=${size}&height=${size}&bbox=${[x - h, y - h, x + h, y + h].map(Math.round)}${more}`; };
// For the widget with the map, which fetches its own (Widget/Clouds.swift): the newest picture's address, and the coast's
export const mapUrls = (p) => covered(p) ? { map: map(p, LAYER, PX), coast: map(p, 'backgrounds:ne_10m_coastline', 600, '&transparent=true') } : null;
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('No picture')); i.src = src; });
const sheet = (size) => Object.assign(document.createElement('canvas'), { width: size, height: size });
// amount(k): cloud at each point, 0 to 255, as the see-through part of a white picture
function cloudy(size, amount) { const c = sheet(size), g = c.getContext('2d'), d = g.createImageData(size, size); for (let k = 0; k < size * size; k++) { d.data.fill(255, k * 4, k * 4 + 3); d.data[k * 4 + 3] = amount(k); } g.putImageData(d, 0, 0); return c; }
// Cloud or clear in small squares, with just the corners taken off, for real and predicted pictures alike
function blocks(a) {
  for (let n = 0; n < 2; n++) { const b = new Float32Array(a.length); for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { let s = 0, m = 0; for (let v = Math.max(0, y - 1); v <= Math.min(PX - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(PX - 1, x + 1); u++) { s += a[v * PX + u]; m++; } b[y * PX + x] = s / m; } a = b; }
  return cloudy(PX, (k) => a[k]);
}
const middle = (a) => Float32Array.from({ length: PX * PX }, (_, k) => a[(Math.floor(k / PX) + PX / 2) * WIDE + k % PX + PX / 2]);     // the part that's shown
async function seen(p, t) {
  const g = sheet(WIDE).getContext('2d', { willReadFrequently: true }); g.drawImage(await picture(map(p, LAYER, WIDE, `&time=${new Date(t).toISOString().slice(0, 19)}Z`, 2)), 0, 0);
  const d = g.getImageData(0, 0, WIDE, WIDE).data, a = new Float32Array(WIDE * WIDE); let blank = 0;
  for (let k = 0; k < a.length; k++) { if (d[k * 4 + 3] >= 128) a[k] = Math.min(d[k * 4], d[k * 4 + 1], d[k * 4 + 2]) > 200 ? 255 : 0; else if (Math.abs(k % WIDE - PX) < PX / 2 && Math.abs(Math.floor(k / WIDE) - PX) < PX / 2) blank++; }     // white is cloud; clear is green over land, blue over sea
  if (blank > PX * PX / 4) throw new Error('Not covered');
  return Object.assign(blocks(middle(a)), { raw: Uint8Array.from(a) });
}
// (Tested on partly cloudy moments in 2026: better than ECMWF for about 90 minutes after the picture. FAR stops it there. FADE: how far around, in pixels of 1.5 km, small patches are smoothed away at each step; 84% of the map right after an hour, 82% without.)
// In squares of 3 by 4.5 km, about the satellite's own, so that a predicted picture looks like a real one
const squares = (a) => a.map((_, k) => a[Math.min(PX - 1, Math.floor(Math.floor(k / PX) / 3) * 3 + 1) * PX + Math.floor(k % PX / 2) * 2]);
// The next hour, in the satellite's own 15-minute steps: the newest picture moved on the way the last hour's went. Needs at least three pictures in a row.
function predicted(s, now) {
  if (!s.last) return []; const run = []; for (let t = s.last; run.length < 5 && s.pics.get(t); t -= STEP) run.unshift(s.pics.get(t).raw); if (run.length < 3) return [];
  const id = `${s.last} ${run.length}`; if (s.next?.id !== id) { const m = movement(run.map((a) => Float32Array.from({ length: PX * PX }, (_, k) => a[Math.floor(k / PX) * 2 * WIDE + k % PX * 2])), PX); s.next = { id, m: { ...m, steps: m.steps.map(([u, v]) => [u * 2, v * 2]) }, pics: [] }; }
  const out = []; for (let k = 1; k <= FAR && s.last + k * STEP <= now + H; k++) out.push([s.last + k * STEP, 'Predicted', s.next.pics[k] ??= blocks(squares(middle(settled(moved(run.at(-1), WIDE, s.next.m, k), WIDE, FADE[k - 1]))))]); return out;
}

const key = (p) => `${p.lat},${p.lon}`;
let S = { at: null };
const fresh = (p) => { if (S.at !== key(p)) S = { at: key(p), pics: new Map(), last: null, checked: 0, coast: null, next: null, failed: false, busy: false }; return S; };
export const newest = (p) => fresh(p).last;     // when the newest picture was taken, or null
export const failed = (p) => fresh(p).failed;
// Everything there is to show, oldest first: [moment, 'Satellite' or 'Predicted', picture].
export function frames(p, now) {
  const s = fresh(p); if (!s.last) return [];
  return [...[...s.pics].filter(([t]) => t > s.last - (BACK + .5) * STEP).sort((x, y) => x[0] - y[0]).map(([t, c]) => [t, 'Satellite', c]), ...predicted(s, now)];
}
// The newest picture, looked for every 5 minutes; all: the three hours before it as well.
export async function look(p, all, force) {
  const s = fresh(p); if (!covered(p) || s.busy) return false; const want = () => all && s.last && [...Array(BACK).keys()].some((i) => !s.pics.has(s.last - (i + 1) * STEP)) && !s.tried?.has(s.last);
  if (!force && Date.now() - s.checked < 5 * MIN && !want()) return false; s.busy = true;
  try {
    if (force || Date.now() - s.checked >= 5 * MIN) {
      s.checked = Date.now(); const t = Date.parse((await get(`${SAT}${LAYER.replace(':', '/')}/wms?service=WMS&version=1.3.0&request=GetCapabilities`, 'text')).match(/name="time" default="([^"]+)"/)?.[1]);
      if (!t) throw new Error('No time given'); if (!s.pics.has(t)) s.pics.set(t, await seen(p, t)); s.last = Math.max(t, s.last ?? 0); s.failed = false;
      s.coast ??= await picture(map(p, 'backgrounds:ne_10m_coastline', 1024, '&transparent=true')).catch(() => null);
      for (const k of s.pics.keys()) if (k < s.last - (BACK + 1) * STEP) s.pics.delete(k);
    }
    if (all && s.last) { (s.tried ??= new Set()).add(s.last); await Promise.allSettled([...Array(BACK).keys()].map(async (i) => { const t = s.last - (i + 1) * STEP; if (!s.pics.has(t)) s.pics.set(t, await seen(p, t)); })); }
  } catch (e) { console.warn('No satellite picture:', e.message); s.failed = true; }
  s.busy = false; return true;
}
// Draws one picture in the page's own colours (the Night view has only reds), the coast on top.
export function paint(canvas, pic, p) {
  const W = canvas.width, g = canvas.getContext('2d'), css = getComputedStyle(canvas), tint = (img, colour) => { const c = sheet(W), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(img, 0, 0, W, W); q.globalCompositeOperation = 'source-in'; q.fillStyle = css.getPropertyValue(colour); q.fillRect(0, 0, W, W); g.drawImage(c, 0, 0); };
  if (!pic) { g.fillStyle = css.getPropertyValue('--empty'); return g.fillRect(0, 0, W, W); }     // nothing yet: plain grey, as dark would mean clear
  g.fillStyle = css.getPropertyValue('--mapsky'); g.fillRect(0, 0, W, W); tint(pic, '--mapcloud'); const c = fresh(p).coast; if (c) tint(c, '--mapcoast');
}
