// The real forecast, fetched for the rounded place only. Cloud, rain, wind and dew: Open-Meteo, from the model chosen in Settings. How sure it is: whether the region's main models agree with it. Seeing: 7Timer.
import { get, inApp } from './net.mjs';
const HOURLY = 'cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation,precipitation_probability,temperature_2m,dew_point_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m';
// Every model used, each with what the pages need. The number is about how many nights it covers. GFS and GEM have finer local forecasts built in (HRRR for the US, HRDPS for Canada).
export const MODELS = { ecmwf_ifs: ['ECMWF', 'Europe', 14], ecmwf_aifs025_single: ['ECMWF AI', 'Europe', 14], ukmo_seamless: ['Met Office', 'UK', 6], gem_seamless: ['GEM', 'Canada', 9], icon_seamless: ['ICON', 'Germany', 6], knmi_seamless: ['KNMI', 'Netherlands', 14], gfs_seamless: ['GFS', 'US', 15], ncep_nbm_conus: ['NBM', 'US', 10], jma_seamless: ['JMA', 'Japan', 10] };
// Which are offered where. North America's are in the order they scored there. The first is the default, and the first three check each other: they scored best in Europe and in North America (BRIEF.md). KNMI's own forecast is European; elsewhere GFS takes its place. JMA has a fine local forecast for Japan, so Asia has it in place of GEM; it gives no gusts or chance of rain, only amounts. NBM, the US weather service's blend, was the best of all for tonight in 11 US cities, and level with ECMWF within a point or two; it gives no low, mid and high cloud, and covers only the mainland US and its edges (NBM_AT).
const WORLD = ['ecmwf_ifs', 'ecmwf_aifs025_single', 'ukmo_seamless', 'gfs_seamless', 'gem_seamless', 'icon_seamless'];
export const REGIONS = {
  europe: ['Europe', ['ecmwf_ifs', 'ecmwf_aifs025_single', 'ukmo_seamless', 'gem_seamless', 'icon_seamless', 'knmi_seamless']],
  northamerica: ['North America', ['ecmwf_ifs', 'ecmwf_aifs025_single', 'ukmo_seamless', 'ncep_nbm_conus', 'icon_seamless', 'gfs_seamless', 'gem_seamless']], southamerica: ['South America', WORLD], asia: ['Asia', WORLD.map((m) => m === 'gem_seamless' ? 'jma_seamless' : m)], africa: ['Africa', WORLD], australia: ['Australia', WORLD] };
// A place's region, from its time zone's name (Asia/Tokyo). The Americas divide at Panama; islands go with their nearest continent.
export function regionOf(p) {
  const z = p?.tz?.split('/')[0]; if (['America', 'US', 'Canada', 'Mexico', 'Atlantic', 'Pacific'].includes(z) && p.lon < -30 && p.lon > -170) return p.lat < (p.lon > -77.5 ? 13 : 7) ? 'southamerica' : 'northamerica';
  return { Asia: 'asia', Africa: 'africa', Indian: 'africa', Australia: 'australia', Pacific: 'australia', Antarctica: 'australia' }[z] ?? 'europe';
}
const NBM_AT = (p) => p.lat >= 24.4 && p.lat <= 50 && p.lon >= -125 && p.lon <= -66.5;     // not Alaska, Hawaii or Puerto Rico
export const listFor = (place) => REGIONS[regionOf(place)][1].filter((m) => m !== 'ncep_nbm_conus' || NBM_AT(place));
export const cacheKey = (place, model) => `${place.lat},${place.lon},${model}`;
const query = (place) => `https://api.open-meteo.com/v1/forecast?latitude=${place.lat.toFixed(2)}&longitude=${place.lon.toFixed(2)}&timeformat=unixtime&past_days=2&forecast_days=16`, SHORT = 'cloud_cover,precipitation,precipitation_probability';
const panelFor = (place, model) => listFor(place).slice(0, 3).filter((m) => m !== model), othersUrl = (place, model) => `${query(place)}&hourly=${SHORT}&models=${panelFor(place, model)}`;
export const widgetUrls = (place, model) => ({ main: `${query(place)}&wind_speed_unit=mph&hourly=${SHORT},wind_speed_10m&models=${model}`, others: othersUrl(place, model), models: panelFor(place, model) });     // the widgets fetch only what they show
export async function forecast(place, model) {
  const panel = panelFor(place, model);
  const [f, e, s] = await Promise.allSettled([
    get(`${query(place)}&wind_speed_unit=mph&hourly=${HOURLY}&models=${model}`),
    get(othersUrl(place, model)),
    inApp ? get(`https://www.7timer.info/bin/api.pl?lon=${place.lon.toFixed(2)}&lat=${place.lat.toFixed(2)}&product=astro&output=json`) : Promise.reject('web'),
  ]);
  if (f.status === 'rejected') throw f.reason;
  const out = { made: Date.now(), at: cacheKey(place, model), forecast: { hourly: f.value.hourly } };
  out.others = e.status === 'fulfilled' ? panel.map((m) => ({ time: e.value.hourly.time, cloud: e.value.hourly[`cloud_cover_${m}`], mm: e.value.hourly[`precipitation_${m}`], chance: e.value.hourly[`precipitation_probability_${m}`] })) : [];
  if (s.status === 'fulfilled') { const i = s.value.init, t0 = Date.UTC(+i.slice(0, 4), +i.slice(4, 6) - 1, +i.slice(6, 8), +i.slice(8, 10)); out.seeing = { steps: s.value.dataseries.map((d) => [t0 + d.timepoint * 3600e3, d.seeing]) }; }
  out.missing = [e.status === 'rejected' && `other models: ${e.reason}`, inApp && s.status === 'rejected' && `seeing: ${s.reason}`].filter(Boolean);
  return out;
}
// Where people know places by their state or province, that; elsewhere the county.
export const findPlace = async (name) => ((await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=6&language=en`)).results ?? []).map((r) => ({ name: r.name, more: [['US', 'CA', 'MX', 'AU'].includes(r.country_code) ? r.admin1 : r.admin2 ?? r.admin1, r.country].filter(Boolean).join(', '), lat: +r.latitude.toFixed(2), lon: +r.longitude.toFixed(2), tz: r.timezone }));
