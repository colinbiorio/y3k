// universe.mjs: THE STARS THAT HAVE BEEN REACHED, on the server. Everyone is in the same universe (Colin, 25 December 2026): a star's
// worlds do not exist until somebody sets out for it; then they form (game/stars/making.mjs), and once somebody has arrived they are
// kept, the same for everyone after. Whoever turns back on the way leaves what had formed to the nearest star nobody has reached, so
// that short ways are the likelier to be ready.
//
// Kept of a star: its page of numbers (3 or 4 kB) and the day it was first reached. Kept of a person: nothing. Nothing here is written
// by a page: a page says only which star, and the server makes the worlds itself.
import { mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomBytes, randomInt } from 'node:crypto';
import { known, nearestTo, star } from './game/stars/star.mjs';
import { disc, finish } from './game/stars/making.mjs';
import { solid } from './game/stars/ground.mjs';
import { isMade } from './game/worlds/recipe.mjs';
import { readSystem, settle } from './game/stars/settle.mjs';

const SPARES = 200, ON_THE_WAY = 600, TOGETHER = 60, GONE = 86400000;
/** a star is lit by a real crossing: ms from setting out until one may come in (a little under what cross.mjs takes to get that far),
 *  to one that lies ready and to one that must form */
export const LEAST = { ready: 9000, forming: 18000 };
/** [an hour, a day], for one address: stars lit, and ways begun to unlit ones. Counted in memory, and never written down */
export const MOST = { lit: [12, 40], begun: [60, 200] };
export function createUniverse({ dir, now = () => Date.now(), seed = () => randomInt(1, 4294967295) } = {}) {
  const home = join(dir, 'first-light', 'stars'), INDEX = join(home, 'index.json'), at = (id) => join(home, id.slice(-1), id + '.json');
  let lit = new Map(), spare = new Map(), t = null, read = false; const way = new Map();      // way: star -> { seed, who (a ticket for each on the way there, a number drawn for the crossing and no one's name -> when it was given), at }
  const ls = (d) => { try { return readdirSync(d); } catch { return []; } };
  function open() {
    if (read) return; read = true;
    try { const k = JSON.parse(readFileSync(INDEX, 'utf8')); lit = new Map(Object.entries(k.lit || {}).filter(([id, d]) => known(id) && Number.isFinite(d))); spare = new Map(Object.entries(k.spare || {}).filter(([id, s]) => known(id) && Number.isInteger(s) && s > 0));
      for (const [id, w] of Object.entries(k.way || {})) if (known(id) && !lit.has(id) && Number.isInteger(w?.seed) && w.seed > 0 && Array.isArray(w.who)) way.set(id, { seed: w.seed, who: new Map(w.who.filter((x) => Array.isArray(x) && typeof x[0] === 'string' && Number.isFinite(x[1])).slice(0, TOGETHER)), at: +w.at || 0, ready: !!w.ready }); }
    catch (e) { if (e.code !== 'ENOENT') { console.error('[universe] what was lit could not be read:', e.message); read = false; throw new Error('the stars could not be read'); } }
    // a star's page is written before the list is: one with a page has been reached, though the list went back to an older copy
    for (const d of ls(home)) if (d.length === 1) for (const f of ls(join(home, d))) { const id = f.replace(/\.json$/, ''); if (f.endsWith('.json') && known(id) && id !== 'sol' && !lit.has(id)) { try { lit.set(id, Math.floor(statSync(at(id)).mtimeMs / 86400000) * 86400); way.delete(id); spare.delete(id); } catch { /* not its place */ } } }
  }
  const later = () => { clearTimeout(t); t = setTimeout(() => save().catch((e) => console.error('[universe]', e.message)), 1500); t.unref?.(); };
  async function put(file, v) { await mkdir(join(file, '..'), { recursive: true }); const tmp = `${file}.${process.pid}.${randomInt(1e9)}.tmp`; await writeFile(tmp, v); await rename(tmp, file); }
  let saving = Promise.resolve(); const save = () => (saving = saving.catch(() => {}).then(() => { if (read) { mkdirSync(home, { recursive: true }); return put(INDEX, JSON.stringify({ v: 1, lit: Object.fromEntries(lit), spare: Object.fromEntries(spare), way: Object.fromEntries([...way].map(([id, w]) => [id, { seed: w.seed, who: [...w.who], at: w.at, ready: w.ready }])) })); } }));
  // how often of late, by address: is there room for one more; add: it is counted
  const counts = { lit: new Map(), begun: new Map() };
  function room(what, by, add = false) {
    const all = counts[what], [hour, day] = MOST[what], T = now(), l = (all.get(by) || []).filter((x) => T - x < 86400000), ok = l.length < day && l.filter((x) => T - x < 3600000).length < hour;
    if (ok && add) { all.delete(by); all.set(by, [...l, T]); if (all.size > 20000) all.delete(all.keys().next().value); } return ok;
  }
  const form = (s, n) => settle(finish(disc(n)), s);
  // left by whoever turned back: it goes to the nearest star that has none
  function leave(id, from) { const w = way.get(id); if (!w) return null; way.delete(id); if (spare.size >= SPARES) return null; const p = (star(from) || star('sol')).p, to = nearestTo(p, 1, (x) => !lit.has(x) && !spare.has(x) && !way.has(x))[0]?.[0]; if (!to) return null; spare.set(to, w.seed); later(); return to; }
  function sweep() { const old = now() - GONE; for (const [id, w] of way) if (w.at < old) leave(id, 'sol'); while (way.size >= ON_THE_WAY) leave(way.keys().next().value, 'sol'); }
  /** somebody sets out for a star, or (with the ticket they had) goes on: { star, system, lit (the day, or 0), ready (it need not be made: it was lit, or lay spare), ticket } or null. by: the address it is asked from */
  async function cross(id, had = '', by = '') {
    const s = typeof id === 'string' && id !== 'sol' ? star(id) : null; if (!s) return null; open();
    if (lit.has(id)) { const k = readSystem(JSON.parse(await readFile(at(id), 'utf8')), s); if (!k) throw new Error(`${id} could not be read`); return { star: id, system: k, lit: lit.get(id), ready: true, ticket: '' }; }
    const on = way.get(id)?.who.has(had); if (!on && !room('begun', by, true)) return null;
    sweep(); let w = way.get(id); if (!w) { const left = spare.get(id); spare.delete(id); way.set(id, w = { seed: left || seed(), who: new Map(), at: now(), ready: !!left }); }
    w.at = now(); let ticket = had; if (!w.who.has(had)) { ticket = randomBytes(9).toString('base64url'); if (w.who.size < TOGETHER) w.who.set(ticket, now()); } later();
    return { star: id, system: w.system ||= form(s, w.seed), lit: 0, ready: w.ready, ticket };
  }
  /** somebody has come to it: from now on it is so for everyone. { first, lit }; { early }: ms until it may be; { full }: one address has lit
   *  as many as it may for now, so this one is seen and not kept; or null: that is no one on their way there */
  async function arrive(id, ticket, by = '') {
    if (!known(id) || id === 'sol') return null; open(); if (lit.has(id)) return { first: false, lit: lit.get(id) }; const w = way.get(id), since = w?.who.get(ticket); if (since === undefined) return null;
    const early = since + LEAST[w.ready ? 'ready' : 'forming'] - now(); if (early > 0) return { early };
    if (w.keep) { await w.keep; return { first: false, lit: lit.get(id) }; }
    if (!room('lit', by, true)) return { full: true };
    const day = Math.floor(now() / 86400000) * 86400; w.keep = put(at(id), JSON.stringify(w.system ||= form(star(id), w.seed))); try { await w.keep; } catch (e) { w.keep = null; throw e; }
    lit.set(id, day); way.delete(id); later(); return { first: true, lit: day };
  }
  /** somebody turned back: { left: the star that what had formed went to }, or null where others are still on their way there */
  function turn(id, from, ticket) { open(); const w = typeof id === 'string' ? way.get(id) : null; if (!w || w.keep || !w.who.delete(ticket)) return { left: null }; later(); return { left: w.who.size ? null : leave(id, known(from) ? from : 'sol') }; }
  /** how large a world of a star that was reached is (m), if there is ground on it; or 0 */
  async function groundOf(key) {
    if (!isMade(key)) return 0; const [id, w] = key.split('/'); if (!known(id)) return 0; open(); if (!lit.has(id)) return 0;
    const k = readSystem(JSON.parse(await readFile(at(id), 'utf8')), star(id)), o = k?.list.find((x) => x.id === w); return solid(o) ? o.r * 1000 : 0;
  }
  return { cross, arrive, turn, groundOf, save, list: () => { open(); return { lit: [...lit.keys()], near: [...spare.keys()] }; }, get size() { return lit.size; } };
}
