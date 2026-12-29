// Fetching. Inside the iPhone and iPad app the app does it (so sites that block web pages still work); in a browser the page does.
const native = globalThis.webkit?.messageHandlers?.awf;
export const inApp = !!native;
export const ask = (op, more = {}) => native.postMessage({ op, ...more });
export async function get(url, kind = 'json') {     // kind: json, text or date (when a file last changed)
  if (native) { const r = await ask('get', { url, head: kind === 'date' }); if (!r.ok) throw new Error(r.error ?? `HTTP ${r.status}`); return kind === 'json' ? JSON.parse(r.text) : kind === 'date' ? Date.parse(r.modified) : r.text; }
  const r = await fetch(url, { signal: AbortSignal.timeout(20e3) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return kind === 'json' ? r.json() : r.text();
}
