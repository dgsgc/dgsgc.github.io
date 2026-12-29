// The next night each planet is at its best: opposite the Sun for Mars and beyond, furthest from the Sun in our sky for Mercury and Venus.
// where(id, date) gives { ra, dec }, sun(date) the same for the Sun, both in today's coordinates. Returns noon on that date (for Mars and beyond, the evening of the night it falls in).
const D = Math.PI / 180, O = 23.4393 * D, DAY = 86400e3;
const lon = (p) => Math.atan2(Math.sin(p.ra * D) * Math.cos(O) + Math.tan(p.dec * D) * Math.sin(O), Math.cos(p.ra * D)) / D;
const apart = (p, q) => Math.acos(Math.sin(p.dec * D) * Math.sin(q.dec * D) + Math.cos(p.dec * D) * Math.cos(q.dec * D) * Math.cos((p.ra - q.ra) * D)) / D;
export function bestNight(id, from, where, sun) {
  const step = DAY / 4, inner = id === 'mercury' || id === 'venus', at = (t) => new Date(t);
  const ahead = (t) => (((lon(where(id, at(t))) - lon(sun(at(t)))) % 360) + 540) % 360 - 180, far = (t) => apart(where(id, at(t)), sun(at(t)));
  for (let t = from; t < from + 1000 * DAY; t += step) {
    if (inner ? far(t) >= far(t - step) && far(t) > far(t + step) : ahead(t) < -90 && ahead(t + step) > 90) {
      const when = inner ? t : t + step * (ahead(t) + 180) / (ahead(t) + 180 + 180 - ahead(t + step));
      return Math.floor(when / DAY - (inner ? 0 : 0.5)) * DAY + DAY / 2;
    }
  }
  return null;
}
