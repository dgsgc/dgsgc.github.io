// The Sun now: the latest photos, sunspot count and flare level. NASA's SDO, the GONG telescopes (app only: they block web pages) and NOAA.
import { get, inApp } from './net.mjs';
const SDO = 'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_', NOAA = 'https://services.swpc.noaa.gov/json/', GONG = 'https://gong2.nso.edu/ftp/HA/hag/';
const level = (w) => { const k = Math.min(4, Math.max(0, Math.floor(Math.log10(w) + 8 + 1e-9))); return 'ABCMX'[k] + (w / 10 ** (k - 8)).toFixed(1); };
const early = {};     // photos fetched before they're asked for, so changing view is instant
const ready = (v) => { early[v.src] ??= Object.assign(new Image(), { src: v.src }); };
export async function sunNow(fresh, first) {     // first: called straight away with the photos, before the figures have come
  for (const k in early) delete early[k];
  const slot = fresh ? Date.now() : Math.floor(Date.now() / 900e3), out = { white: { src: `${SDO}HMIIC.jpg?${slot}` }, flares: { src: `${SDO}0131.jpg?${slot}` } }, day = (t) => new Date(t).toISOString().slice(0, 10).replaceAll('-', '');
  const halpha = async () => { for (const t of [Date.now(), Date.now() - 864e5]) { const d = `${GONG}${day(t).slice(0, 6)}/${day(t)}/`; const f = [...(await get(d, 'text').catch(() => '')).matchAll(/href="((\d{14})[A-Za-z]+\.jpg)"/g)].at(-1);
    if (f) { const s = f[2]; return { src: d + f[1], t: Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10), +s.slice(10, 12)) }; } } };
  first(out); ready(out.white); ready(out.flares);
  await Promise.allSettled([
    inApp && get(`${SDO}HMIIC.jpg`, 'date').then((t) => { if (t) out.white.t = t; }), inApp && get(`${SDO}0131.jpg`, 'date').then((t) => { if (t) out.flares.t = t; }), inApp && halpha().then((h) => { if (h) { out.ha = h; ready(h); } }),
    get(NOAA + 'solar_regions.json').then((r) => { const last = r.map((x) => x.observed_date).sort().at(-1), g = r.filter((x) => x.observed_date === last && x.number_spots > 0), n = g.reduce((a, x) => a + x.number_spots, 0); out.spots = n ? `${n} spot${n === 1 ? '' : 's'} in ${g.length} group${g.length === 1 ? '' : 's'}` : 'No sunspots'; }),
    get(NOAA + 'goes/primary/xrays-1-day.json').then((r) => { const x = r.filter((q) => q.energy === '0.1-0.8nm' && q.flux > 0).at(-1); if (x) out.now = level(x.flux); }),
    get(NOAA + 'goes/primary/xray-flares-7-day.json').then((r) => { const d = new Date().toISOString().slice(0, 10), f = r.filter((x) => x.max_time?.startsWith(d) && x.max_class).sort((a, b) => 'ABCMX'.indexOf(b.max_class[0]) - 'ABCMX'.indexOf(a.max_class[0]) || b.max_class.slice(1) - a.max_class.slice(1))[0]; out.big = f ? [f.max_class, Date.parse(f.max_time)] : null; }),
    get(NOAA + 'solar_probabilities.json').then((r) => { const x = r.sort((a, b) => (a.date < b.date ? 1 : -1))[0]; if (x) out.chance = x.m_class_1_day; }),
  ]);
  return out;
}
