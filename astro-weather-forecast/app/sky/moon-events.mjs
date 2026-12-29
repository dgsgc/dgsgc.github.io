// Moon events from positions, in steps: at(t) gives each moon's { name, near, on, lit, sunSide } (see jupiter-moons.mjs).
// transit: the moon crosses the planet. shadow: its shadow does. gone: it can't be seen, being behind the planet or in its shadow.
export function moonEvents(at, from, to, step = 60e3) {
  const open = {}, out = [];
  for (let t = from; t <= to; t += step) for (const m of at(t)) {
    const now = { transit: m.near && m.on, shadow: m.sunSide && !m.lit, gone: (!m.near && m.on) || (!m.sunSide && !m.lit) };
    for (const kind in now) { const k = m.name + kind; if (now[kind]) open[k] ??= t; else if (open[k]) { out.push({ moon: m.name, kind, from: open[k], to: t }); delete open[k]; } }
  }
  return out.sort((a, b) => a.from - b.from);
}
