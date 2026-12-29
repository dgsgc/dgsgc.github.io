// The cloud map: 300 km across with the place in the middle. What's up there comes from the Meteosat satellites (EUMETSAT's cloud mask: simply cloud or clear,
// every 15 minutes, day and night), what's coming from the chosen forecast model, asked for on a 20 km grid. Both are kept as "how much cloud" pictures, so the page can colour them alike.
import { get, inApp } from './net.mjs';
const R = 6378137, RAD = Math.PI / 180, MIN = 60e3, STEP = 15 * MIN, BACK = 12, GRID = 15, PX = 200, H = 3600e3;
const SAT = 'https://view.eumetsat.int/geoserver/', LAYER = 'msg_fes:clm';
// Too near the edge of what the satellite over Africa can see, or beyond it.
export const covered = (p) => Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD) > Math.cos(68 * RAD);
const mercY = (lat) => R * Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)), half = (p) => 150e3 / Math.cos(p.lat * RAD);     // web map metres stretch away from the equator
const map = (p, layer, size, more = '') => { const x = p.lon * RAD * R, y = mercY(p.lat), h = half(p);
  return `${SAT}wms?service=WMS&version=1.3.0&request=GetMap&crs=EPSG:3857&styles=&format=image/png&layers=${layer}&width=${size}&height=${size}&bbox=${[x - h, y - h, x + h, y + h].map(Math.round)}${more}`; };
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('No picture')); i.src = src; });
const sheet = (size) => Object.assign(document.createElement('canvas'), { width: size, height: size });
// amount(k): cloud at each point, 0 to 255, as the see-through part of a white picture
function cloudy(size, amount) { const c = sheet(size), g = c.getContext('2d'), d = g.createImageData(size, size); for (let k = 0; k < size * size; k++) { d.data.fill(255, k * 4, k * 4 + 3); d.data[k * 4 + 3] = amount(k); } g.putImageData(d, 0, 0); return c; }
// Cloud or clear in small squares, with just the corners taken off, for the satellite and the forecast alike
function blocks(a) {
  for (let n = 0; n < 2; n++) { const b = new Float32Array(a.length); for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { let s = 0, m = 0; for (let v = Math.max(0, y - 1); v <= Math.min(PX - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(PX - 1, x + 1); u++) { s += a[v * PX + u]; m++; } b[y * PX + x] = s / m; } a = b; }
  return cloudy(PX, (k) => a[k]);
}
async function seen(p, t) {
  const g = sheet(PX).getContext('2d', { willReadFrequently: true }); g.drawImage(await picture(map(p, LAYER, PX, `&time=${new Date(t).toISOString().slice(0, 19)}Z`)), 0, 0);
  const d = g.getImageData(0, 0, PX, PX).data; let a = new Float32Array(PX * PX), blank = 0;
  for (let k = 0; k < a.length; k++) { if (d[k * 4 + 3] < 128) blank++; else a[k] = Math.min(d[k * 4], d[k * 4 + 1], d[k * 4 + 2]); }     // white is cloud; clear is green over land, blue over sea
  if (blank > a.length / 4) throw new Error('Not covered');
  return blocks(a);
}
// The forecast drawn as the satellite would show it: cloud or clear (33% or more is cloud, as on the bars) in squares of 3 by 4.5 km. Between the grid's points, 20 km apart, it's a weighted mix of the nine around.
function drawn(v) {
  const at = (i) => Math.min(GRID - 1, Math.max(0, i)), mix = (side) => [...Array(PX).keys()].map((n) => { const u = (Math.floor(n / side) + .5) * side / PX * GRID - .5, i = Math.round(u), f = u - i; return [[at(i - 1), .5 * (.5 - f) ** 2], [at(i), .75 - f * f], [at(i + 1), .5 * (.5 + f) ** 2]]; }), X = mix(2), Y = mix(3);
  return blocks(Float32Array.from({ length: PX * PX }, (_, k) => { let s = 0; for (const [j, w] of Y[Math.floor(k / PX)]) for (const [i, q] of X[k % PX]) s += w * q * v[j * GRID + i]; return Math.round(s) < 33 ? 0 : 255; }));
}

const key = (p) => `${p.lat},${p.lon}`;
let S = { at: null, model: null };
const fresh = (p) => { if (S.at !== key(p)) S = { at: key(p), pics: new Map(), last: null, checked: 0, coast: null, grid: null, gridAt: 0, model: null, failed: false, busy: false }; return S; };
export const newest = (p) => fresh(p).last;     // when the newest picture was taken, or null
export const failed = (p) => fresh(p).failed;
// Everything there is to show, oldest first: [moment, 'Satellite' or 'Forecast', picture]. until: the end of the night.
export function frames(p, model, until, now) {
  const s = fresh(p), a = s.last ? [...s.pics].filter(([t]) => t > s.last - (BACK + .5) * STEP).sort((x, y) => x[0] - y[0]).map(([t, c]) => [t, 'Satellite', c]) : [];
  return [...a, ...(s.model === model ? s.grid : null)?.filter(([t]) => t > (s.last ?? now - H) && t <= until + H / 2).map(([t, c]) => [t, 'Forecast', c]) ?? []];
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
// The forecast on a grid, only for the full map: once an hour, as each of its 225 points counts towards the forecast service's free allowance. In the app only: on the web the map is the satellite alone.
export async function ahead(p, model) {
  const s = fresh(p); if (!inApp || !covered(p) || s.asking || Date.now() - s.gridAt < (s.model === model ? 60 : 0) * MIN) return false; s.asking = true; s.gridAt = Date.now();
  try {
    const h = half(p), y0 = mercY(p.lat), pts = [...Array(GRID * GRID).keys()].map((k) => { const x = (k % GRID + .5) / GRID * 2 - 1, y = 1 - (Math.floor(k / GRID) + .5) / GRID * 2; return [(2 * Math.atan(Math.exp((y0 + y * h) / R)) - Math.PI / 2) / RAD, p.lon + x * h / R / RAD]; });
    const part = (q) => get(`https://api.open-meteo.com/v1/forecast?latitude=${q.map((a) => a[0].toFixed(2))}&longitude=${q.map((a) => a[1].toFixed(2))}&hourly=cloud_cover&models=${model}&timeformat=unixtime&past_hours=2&forecast_hours=30`);
    const all = (await Promise.all([part(pts.slice(0, 113)), part(pts.slice(113))])).flat(), time = all[0].hourly.time;
    s.grid = time.map((t, i) => [t * 1000, all.map((a) => a.hourly.cloud_cover[i])]).filter(([, v]) => v.every((x) => x !== null)).map(([t, v]) => [t, drawn(v)]); s.model = model;
  } catch (e) { console.warn('No forecast map:', e.message); s.gridAt = Date.now() - 55 * MIN; s.model = model; s.grid = null; }     // try again in 5 minutes
  s.asking = false; return true;
}
// Draws one picture in the page's own colours (the Night view has only reds), the coast on top.
export function paint(canvas, pic, p) {
  const W = canvas.width, g = canvas.getContext('2d'), css = getComputedStyle(canvas), tint = (img, colour) => { const c = sheet(W), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(img, 0, 0, W, W); q.globalCompositeOperation = 'source-in'; q.fillStyle = css.getPropertyValue(colour); q.fillRect(0, 0, W, W); g.drawImage(c, 0, 0); };
  if (!pic) { g.fillStyle = css.getPropertyValue('--empty'); return g.fillRect(0, 0, W, W); }     // nothing yet: plain grey, as dark would mean clear
  g.fillStyle = css.getPropertyValue('--mapsky'); g.fillRect(0, 0, W, W); tint(pic, '--mapcloud'); const c = fresh(p).coast; if (c) tint(c, '--mapcoast');
}
