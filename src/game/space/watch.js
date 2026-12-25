// watch.js: WHAT THE SKY IS ABOUT TO DO over where one stands, kept ready: a worker looks ahead (events-worker.js), again when one
// has gone some way or an event is over. The page asks it for a quiet line, and for what its AI is told (../../there.mjs SKY).
import { when } from '../solar/clock.js';
import { skyLine } from '../../there.mjs';

export function createSkyWatch() {
  let worker = null, key = '', list = [], from = 0, asked = 0, busy = false, settled = 0; const said = new Set();
  const open = () => { if (worker) return; worker = new Worker(new URL('./events-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { busy = false; if (data.failed) console.error('[sky]', data.failed); if (data.key === key) { list = data.list; from = performance.now(); } }; worker.onerror = (e) => { busy = false; console.error('[sky] nobody looks ahead', e.message); }; };
  /** what is on or coming, small: { k, by, ids, id, much, at, from, to } with the times in minutes from now */
  const news = (ms = when()) => list.filter((e) => e.to > ms).map((e) => ({ k: e.kind, ...(e.by ? { by: e.by } : {}), ...(e.ids ? { ids: e.ids } : {}), ...(e.id ? { id: e.id } : {}), much: Math.round(e.much * 100) / 100, from: Math.round((e.from - ms) / 60000), at: Math.round((e.at - ms) / 60000), to: Math.round((e.to - ms) / 60000) })).sort((a, b) => a.from - b.from).slice(0, 6);
  return {
    news, read: () => ({ key, list, busy }),
    /** a frame: where one stands ({ body, lat, lon }, or null where there is no true sky), and is the page free to say something */
    step(at, free) {
      const now = performance.now(); if (now - asked < 1000) return null; asked = now; if (!at) { key = ''; list = []; settled = 0; return null; }
      const ms = when(), k = `${at.body},${Math.round(at.lat)},${Math.round(at.lon)}`;
      if (!busy && (k !== key || now - from > 1800000 || (list.length && list.some((e) => e.to < ms)))) { if (k !== key) list = []; key = k; from = now; busy = true; open(); worker.postMessage({ key, body: at.body, lat: at.lat, lon: at.lon, ms }); return null; }
      if (!list.length || !free) { settled = 0; return null; } if (!(settled ||= now) || now - settled < 5000) return null;
      for (const e of news(ms)) { const id = `${e.k},${e.by || e.id || e.ids},${Math.round((ms / 60000 + e.at) / 1440)},${e.from <= 0}`, line = said.has(id) ? '' : skyLine(e); if (line) { said.add(id); return line; } }
      return null;
    },
    dispose() { worker?.terminate(); worker = null; busy = false; key = ''; },
  };
}
