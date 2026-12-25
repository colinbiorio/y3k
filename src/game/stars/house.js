// house.js: what the page asks of the server about the stars (../../universe.mjs), and the faces painted for the worlds it is told of.
import { readSystem } from './settle.mjs';
import { star } from './star.mjs';

async function ask(what, body) { const r = await fetch(`/api/universe${what ? '/' + what : ''}`, what ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); if (r.status === 404) return null; if (!r.ok) throw new Error(`the stars: ${r.status}`); return r.json(); }
export const starsLit = async () => { const k = await ask(''); return { lit: new Set(k?.lit), near: new Set(k?.near) }; };
/** setting out: { S, lit, ready, ticket }, or an error */
export async function setOut(id, ticket = '') { const k = await ask('cross', { star: id, ticket }), S = k && readSystem(k.system, star(id)); if (!S) throw new Error('no such star'); return { S, lit: +k.lit || 0, ready: !!k.ready, ticket: String(k.ticket || '') }; }
/** coming to it: { first, lit }, { early: ms still to wait }, { full: not kept for now }, or null */
export const comeTo = (id, ticket) => ask('arrive', { star: id, ticket });
export const turnBack = (id, from, ticket) => ask('turn', { star: id, from, ticket });

/** the painter: one at work at a time. on: { face(id, picture), made(0..1) } */
export function createPainter() {
  let w = null, run = 0;
  function paint(S, { first, fine = true, lite = false, rest = 0 }, on) {
    stop(); const mine = ++run, k = lite ? 0.5 : 1, list = [...S.list].sort((a, b) => (b.id === first) - (a.id === first) || (b.parent === first) - (a.parent === first)).map((o) => ({ o, w: fine ? k * (o.id === first && o.t === 'sea' ? 2048 : o.parent === 'sun' ? 1024 : 512) : o.id === first ? 1024 * k : o.parent === 'sun' ? 256 : 128 }));       // coarse: all but the one it comes to
    if (!list.length) { on.made(1); return; }
    w = new Worker(new URL('./paint-worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { if (data.run !== run) return; if (data.id) on.face(data.id, data); on.made(data.k); if (data.all) stop(); };
    w.onerror = (e) => { console.error('[stars] the painter stopped:', e.message); if (mine === run) { stop(); on.made(1); } }; w.postMessage({ run: mine, list, rest });
  }
  function stop() { w?.terminate(); w = null; }
  return { paint, stop };
}
