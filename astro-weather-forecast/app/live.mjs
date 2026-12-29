// Keeps everything the pages show up to date: the place, the forecast (kept on the device, so the last one still shows without a connection) and the sums made from them.
import { work, moons, clockFor } from './engine.mjs';
import { coming } from './coming.mjs';
import { forecast, cacheKey, REGIONS, regionOf } from './forecast.mjs';
import { sunNow } from './sun.mjs';
import { widgetFeed } from './widget.mjs';
import * as clouds from './clouds.mjs';
import { ask, inApp } from './net.mjs';
export { inApp };
const MIN = 60e3, load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or blocked: carry on without */ } };
// The saved places. The starred one (fav) opens first and is the widgets'; the device's own (here) moves with it.
const PLACES = load('places') ?? [load('place')].filter(Boolean).map((p) => ({ ...p, fav: true }));
// The model chosen for each region; its default until one is.
let picked = load('models') ?? (load('model') ? { europe: load('model') } : {});
const modelFor = (p) => { const r = regionOf(p), list = REGIONS[r][1]; return list.includes(picked[r]) ? picked[r] : list[0]; };
export const live = { places: PLACES, place: PLACES.find((p) => p.fav) ?? PLACES[0] ?? null, get model() { return modelFor(this.place); }, SOON: [], SUN: null, busy: false, wantSun: () => sun(), wantClouds: () => sky() };
let wx = load('forecast'), changed = () => {}, tried = 0, sunAt = 0, sunBusy = false, night = null;
const key = (p) => `${p.lat},${p.lon}`, wanted = () => cacheKey(live.place, live.model), seen = {};     // seen: each model's latest, so going back to one is instant
if (live.place && (wx?.at !== wanted() || !wx.others)) wx = null; if (wx) seen[wx.at] = wx;

function sums(all) {     // the lot when the forecast, place or night is new; otherwise just the clock
  if (!live.place) return;
  Object.assign(live, clockFor(live.place.tz)); const now = Date.now();
  if (!all && live.N && live.toLocal(now) < live.N[0].rise) { live.NOW = live.toLocal(now); return; }
  const w = work(live.place, wx, now); Object.assign(live, { N: w.N, PREV: w.prev, HOURS: w.hours, NOW: w.NOW, MADE: w.MADE });
  feed(w);
  const k = `${key(live.place)} ${w.START}`; if (k !== night) { night = k; live.MOONS = moons(w); live.SOON = coming(w, 60, 6); }     // these don't depend on the weather
}
const star = () => live.places.find((p) => p.fav) ?? live.place;
const hold = () => { const w = seen[cacheKey(star(), modelFor(star()))]; if (w) save('forecast', w); };     // the starred place's forecast is the one kept for next time
function feed(w) { if (!inApp) return; const p = star(), x = p === live.place ? wx : seen[cacheKey(p, modelFor(p))] ?? null; if (p !== live.place || !w) w = work(p, x, Date.now()); ask('widget', { text: JSON.stringify(widgetFeed(w, p, modelFor(p), x)) }).catch(() => {}); }
let running = null;
export function refresh(force) {     // a new forecast once an hour while it's being looked at; after a failure, again in 5 minutes. force: pulled down, so now
  if (running) return running;
  if (!live.place || (!force && ((wx && Math.abs(Date.now() - wx.made) < 60 * MIN) || Date.now() - tried < 5 * MIN))) return Promise.resolve(true);
  return running = fetchNow(live.place, live.model).finally(() => { running = null; });
}
async function fetchNow(p, model) {
  live.busy = true; tried = Date.now(); if (!wx) changed();
  let ok = false; try { const got = await forecast(p, model); seen[got.at] = got; if (wanted() === got.at) { wx = got; hold(); tried = 0; if (got.missing.length) console.warn('Missing:', got.missing.join('; ')); } ok = true; } catch (e) { console.warn('No forecast:', e.message); }
  live.busy = false; sums(true); changed(); if (wanted() !== cacheKey(p, model)) { tried = 0; setTimeout(refresh); } return ok;
}
async function sun(force) {     // the Sun's photos and figures, only while its page is open
  if (sunBusy || (!force && Date.now() - sunAt < 15 * MIN)) return; sunBusy = true; const s = await sunNow(force, (p) => { if (!live.SUN) { live.SUN = p; changed(); } }); live.SUN = s; sunAt = Date.now(); sunBusy = false; changed(); }
// The cloud map: the newest satellite picture for the home page; with the full map open, the three hours before it and the forecast to come.
async function sky(force) { const v = location.hash.slice(1), p = live.place; if (!p || document.hidden || !['', 'clouds'].includes(v)) return; const full = v === 'clouds';
  await Promise.all([clouds.look(p, false, force).then((x) => { if (x) changed(); return full && clouds.look(p, true); }).then((x) => { if (x) changed(); }), full && clouds.ahead(p, live.model).then((x) => { if (x) changed(); })]); }
// Pulling down in the app: fetch it all again now. If it can't, the home page says so for a few seconds and keeps the last forecast.
globalThis.awfRefresh = async () => { const [ok] = await Promise.all([refresh(true), /^#sun\d*$/.test(location.hash) && sun(true), sky(true)]);
  if (!ok) { live.note = 'Couldn’t update'; changed(); setTimeout(() => { live.note = ''; changed(); }, 5000); } return ok; };
// Puts a place among the saved ones, or finds it there. The first one gets the star.
function keep(p) {
  const old = live.places.find((q) => p.here ? q.here : key(q) === key(p)); if (old && !p.here) return old;
  const same = live.places.filter((q) => q === old || key(q) === key(p)); p = { ...p, fav: !live.places.length || same.some((q) => q.fav) };
  live.places = same.length ? live.places.filter((q) => q === same[0] || !same.includes(q)).map((q) => q === same[0] ? p : q) : [...live.places, p]; save('places', live.places); return p;
}
export function setPlace(q) { const p = keep(q), moved = !live.place || key(p) !== key(live.place); live.place = p; if (moved) { wx = seen[wanted()] ?? null; hold(); tried = 0; } sums(true); refresh(); }
export function dropPlace(p) { if (p.fav || p === live.place) return; live.places = live.places.filter((q) => q !== p); save('places', live.places); }
export function starPlace(p) { for (const q of live.places) q.fav = q === p; save('places', live.places); hold(); feed(); }
export function setModel(m) { if (m === live.model) return; picked = { ...picked, [regionOf(live.place)]: m }; save('models', picked); wx = seen[wanted()] ?? null; hold(); tried = 0; sums(true); refresh(); }
// The device's own place, rounded to about a kilometre before it is kept or sent anywhere.
const locate = async () => { if (inApp) { const r = await ask('place'); if (!r.ok) throw new Error(r.error); return r; }
  return new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition((g) => ok({ lat: g.coords.latitude, lon: g.coords.longitude }), (e) => no(new Error(e.code === 1 ? 'Location is turned off for this page. Type a town instead.' : 'Couldn’t find you. Type a town instead.')), { maximumAge: 36e5, timeout: 15e3 }) : no(new Error('This browser can’t say where you are. Type a town instead.'))); };
export async function usePlace() { setPlace(own(await locate())); }
const own = (r) => ({ name: r.name || 'My location', lat: +r.lat.toFixed(2), lon: +r.lon.toFixed(2), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, here: true });
// Coming back to the app: follow the device if it has moved about 5 km or more, when its place is the one shown or the starred one.
export async function follow() {
  const mine = () => live.places.find((p) => p.here && (p.fav || p === live.place)); if (!inApp || !mine()) return;
  try { const r = await locate(), p = mine(); if (!p || Math.hypot(r.lat - p.lat, (r.lon - p.lon) * Math.cos(p.lat * Math.PI / 180)) <= 0.045) return; if (p === live.place) setPlace(own(r)); else { keep(own(r)); feed(); } } catch { /* stay where we were */ }
}
export const saveNight = (on) => { try { localStorage.night = on ? '1' : ''; } catch { /* fine */ } if (inApp) ask('night', { on }); };
export function start(f) {
  changed = f; if (inApp) ask('night', { on: document.documentElement.dataset.theme === 'night' }); sums(true); changed(); refresh();
  const tick = () => { if (document.hidden) return; sums(); changed(); refresh(); if (/^#sun\d*$/.test(location.hash)) sun(); sky(); };
  setInterval(tick, MIN); const front = () => { tick(); follow(); }; document.addEventListener('visibilitychange', () => { if (!document.hidden) front(); }); globalThis.awfActive = front;
}
