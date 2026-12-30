// What the Home Screen widgets need, handed to the app whenever it changes (app/apple/Widget reads it): the coming nights with their dark hours,
// the last forecast, and the addresses to fetch the next one from, so the widgets can keep themselves fresh. Times are true moments, in seconds.
// The rules for a clear hour and a night's colour are repeated in Widget/Nights.swift: keep the two in step (app/apple/tools/check_widget.sh compares them).
import { H } from './engine.mjs';
import { widgetUrls, cacheKey } from './forecast.mjs';
import { mapUrls } from './clouds.mjs';
export function widgetFeed(w, place, model, wx) {
  const real = (l) => Math.round(w.sky.toReal(l) / 1000), hourly = wx?.forecast.hourly;
  return { name: place.name === 'My location' ? '' : place.name, tz: place.tz, at: cacheKey(place, model), ...widgetUrls(place, model), clouds: mapUrls(place),
    nights: w.N.map((n) => { const hours = []; for (let t = Math.floor(n.set / H) * H; t <= Math.ceil(n.rise / H) * H; t += H) hours.push({ t: real(t), dark: w.sky.sunAlt(t) < n.limit }); return { noon: real(n.noon), set: real(n.set), rise: real(n.rise), hours }; }),
    wx: wx ? { made: Math.round(wx.made / 1000), at: wx.at, main: { time: hourly.time, cloud: hourly.cloud_cover, mm: hourly.precipitation, chance: hourly.precipitation_probability, wind: hourly.wind_speed_10m }, others: wx.others } : null };
}
