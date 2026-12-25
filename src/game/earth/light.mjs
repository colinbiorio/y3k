// light.mjs: FIRST LIGHT ON THE EARTH, on the server. A square of the ground is not there until somebody comes to it; then it is
// made, kept, and the same for everyone after (Colin, 25 December 2026). What it is made from: the open Terrain Tiles (Mapzen,
// on AWS; from SRTM, 3DEP, GMTED, ETOPO1 and others: NOTICE.md), the real heights of the land and the sea's floor, with nothing of
// today's cities in them. The same square always comes out the same, so an old one may be let go of when there is no more room.
//
// Kept of a person: nothing. A country remembers only the day it was first lit.
import { isMade, landable } from '../worlds/recipe.mjs';
import { anchorIn } from '../worlds/ground.js';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rename, stat, statfs, unlink, utimes, writeFile } from 'node:fs/promises';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateRaw, inflateSync } from 'node:zlib';
import { promisify } from 'node:util';
import { HEAD, SIDE, anchorOf, cleanSquare, packRaw, stepAt } from './lay.mjs';

const press = promisify(deflateRaw), FROM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
// the site's disk is small and people's accounts and memories live on it: the ground takes 150 MB at most, and nothing at all of the
// last 300 MB; it gives its own back if others fill the disk. What it cannot keep it still draws, and makes again, the same.
const ROOM = 150e6, SPARE = 300e6, AT_HAND = 48, AT_ONCE = 16, MANY = 40000, WAITING = 400;

/** a PNG of 8-bit RGB, 256 x 256, as its bytes: only what these squares are */
export function readPng(b) {
  if (b.length < 60 || b.readUInt32BE(0) !== 0x89504e47 || b.readUInt32BE(16) !== SIDE || b.readUInt32BE(20) !== SIDE || b[24] !== 8 || b[25] !== 2 || b[28] !== 0) throw new Error('not a square of heights');
  const parts = []; for (let at = 8; at + 12 <= b.length;) { const n = b.readUInt32BE(at), t = b.toString('latin1', at + 4, at + 8); if (t === 'IDAT') parts.push(b.subarray(at + 8, at + 8 + n)); at += 12 + n; if (t === 'IEND') break; }
  const row = SIDE * 3, raw = inflateSync(Buffer.concat(parts), { maxOutputLength: (row + 1) * SIDE + 64 }), out = new Uint8Array(row * SIDE); if (raw.length < (row + 1) * SIDE) throw new Error('a square is cut short');
  for (let j = 0; j < SIDE; j++) {
    const f = raw[j * (row + 1)], s = j * (row + 1) + 1, o = j * row;
    for (let i = 0; i < row; i++) {
      const a = i >= 3 ? out[o + i - 3] : 0, u = j ? out[o + i - row] : 0, c = i >= 3 && j ? out[o + i - row - 3] : 0; let p = 0;
      if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1; else if (f === 4) { const q = a + u - c, x = Math.abs(q - a), y = Math.abs(q - u), z = Math.abs(q - c); p = x <= y && x <= z ? a : y <= z ? u : c; }
      out[o + i] = raw[s + i] + p;
    }
  }
  return out;
}
/** its heights (m), and where still water lies: ground dead level over a wide stretch (the surveys level a lake to one height) */
export function heightsFrom(rgb, z, y) {
  const n = SIDE * SIDE, h = new Float32Array(n), v = new Int32Array(n), lake = new Uint8Array(n);
  for (let k = 0; k < n; k++) { v[k] = rgb[3 * k] << 16 | rgb[3 * k + 1] << 8 | rgb[3 * k + 2]; h[k] = v[k] / 256 - 32768; }
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / 2 ** z))), px = 156543 * Math.cos(lat) / 2 ** z;
  // a hole or a spike of the surveys': a height standing off every one round it by more than any ground does
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const k = j * SIDE + i, most = Math.max(120, px * 1.5), near = []; let off = 0, n8 = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b || i + a < 0 || i + a >= SIDE || j + b < 0 || j + b >= SIDE) continue; n8++; if (Math.abs(h[k + b * SIDE + a] - h[k]) > most) off++; }
    if (off < n8 * 0.6) continue;
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (i + a >= 0 && i + a < SIDE && j + b >= 0 && j + b < SIDE) near.push(v[k + b * SIDE + a]);
    near.sort((a, b) => a - b); h[k] = near[near.length >> 1] / 256 - 32768;
  }
  if (z < 9) return { h, lake };
  const need = Math.max(24, 0.35e6 / (px * px)), seen = new Uint8Array(n), stack = new Int32Array(n);
  for (let k = 0; k < n; k++) {
    if (seen[k] || h[k] < 2.5 && h[k] > -2.5) continue; let top = 0, m = 0; stack[top++] = k; seen[k] = 1; const at = v[k], list = []; let shore = 0;
    while (top) { const q = stack[--top], i = q % SIDE; list.push(q); m++; for (const o of [i ? q - 1 : q, i < SIDE - 1 ? q + 1 : q, q >= SIDE ? q - SIDE : q, q < n - SIDE ? q + SIDE : q]) if (v[o] !== at) shore++; if (i && !seen[q - 1] && v[q - 1] === at) { seen[q - 1] = 1; stack[top++] = q - 1; } if (i < SIDE - 1 && !seen[q + 1] && v[q + 1] === at) { seen[q + 1] = 1; stack[top++] = q + 1; } if (q >= SIDE && !seen[q - SIDE] && v[q - SIDE] === at) { seen[q - SIDE] = 1; stack[top++] = q - SIDE; } if (q < n - SIDE && !seen[q + SIDE] && v[q + SIDE] === at) { seen[q + SIDE] = 1; stack[top++] = q + SIDE; } }
    // a lake is all of a piece: a plain the survey wrote in whole metres breaks into rags (measured on 13 places: a lake's edge is under
    // 7.3 times its width, a plain's over 8)
    if (m >= need && shore < 7.6 * Math.sqrt(m)) for (const q of list) lake[q] = 1;
  }
  return { h, lake };
}
export async function makeSquare(png, z, y) {
  const { h, lake } = heightsFrom(readPng(png), z, y), step = stepAt(z), head = Buffer.alloc(HEAD); head.write('Y3E1', 0, 'latin1'); head.writeFloatLE(step, 4);
  return Buffer.concat([head, await press(packRaw(h, lake, step), { level: 7 })]);
}

const freeOf = async (d) => { const s = await statfs(d); return s.bavail * s.bsize; };
export function createEarthLight({ dir, get = fetch, room = ROOM, spare = SPARE, free = () => freeOf(dir) } = {}) {
  const home = join(dir, 'first-light'), at = (key) => join(home, 'earth', ...key.split('/')) + '.y3e', making = new Map(), queue = []; let busy = 0, size = -1, clearing = null;
  const LIT = join(home, 'lit.json'); let lit = null, litT = null;
  const readLit = () => { if (!lit) { try { const k = JSON.parse(readFileSync(LIT, 'utf8')); lit = new Map(Object.entries(k && typeof k === 'object' && !Array.isArray(k) ? k : {})); } catch (e) { if (e.code !== 'ENOENT') console.error('[first light] what was lit could not be read:', e.message); lit = new Map(); } } return lit; };
  const turn = () => new Promise((go, no) => { if (busy < AT_ONCE) { busy++; go(); } else if (queue.length < WAITING) queue.push(go); else no(Object.assign(new Error('busy'), { busy: true })); });
  const done = () => { const next = queue.shift(); if (next) next(); else busy--; };
  async function files() { const all = [], walk = async (d) => { for (const e of await readdir(d, { withFileTypes: true }).catch(() => [])) { const p = join(d, e.name); if (e.isDirectory()) await walk(p); else { const s = await stat(p).catch(() => null); if (s) all.push({ p, n: s.size, t: s.mtimeMs }); } } }; await walk(join(home, 'earth')); return all; }
  // the longest unvisited are let go of first, to four fifths of the room
  async function clear() { const all = await files(); size = all.reduce((a, f) => a + f.n, 0); if (size > room) { all.sort((a, b) => a.t - b.t); for (const f of all) { if (size <= room * 0.8) break; await unlink(f.p).catch(() => {}); size -= f.n; } } }
  // is there room on the disk for n more bytes; where there is not, the oldest squares are let go of until there is, or none is left
  let leftT = 0, left = 0, giving = null;
  async function roomFor(n) {
    if (Date.now() - leftT > 5000) { left = await free().catch(() => 0); leftT = Date.now(); }
    if (left - n >= spare) { left -= n; return true; }
    giving ||= (async () => { let want = spare - left; for (const f of (await files()).sort((a, b) => a.t - b.t)) { if (want <= 0) break; await unlink(f.p).catch(() => {}); want -= f.n; if (size >= 0) size = Math.max(0, size - f.n); } leftT = 0; })().catch(() => {}).finally(() => { giving = null; });
    return false;
  }
  // the last few made that could not be kept, so that one is not asked of the survey for every person who comes
  const hand = new Map(), hold = (key, b) => { hand.delete(key); hand.set(key, b); if (hand.size > AT_HAND) hand.delete(hand.keys().next().value); };
  async function square(z, x, y) {
    const key = cleanSquare(z, x, y); if (!key) return null; const file = at(key);
    try { const b = await readFile(file); if (b.length > HEAD) { const now = new Date(); utimes(file, now, now).catch(() => {}); return b; } } catch { /* unlit */ }
    if (hand.has(key)) return hand.get(key);
    if (making.has(key)) return making.get(key);
    const job = (async () => {
      await turn();
      try {
        const r = await get(FROM + key + '.png', { signal: AbortSignal.timeout(15000), redirect: 'error' }); if (!r.ok) throw new Error(`the heights answered ${r.status}`);
        const raw = Buffer.from(await r.arrayBuffer()); if (raw.length > 400000) throw new Error('too large to be a square'); const b = await makeSquare(raw, z, y);
        if (!(await roomFor(b.length))) { hold(key, b); return b; }
        try { await mkdir(join(file, '..'), { recursive: true }); const tmp = `${file}.${process.pid}.tmp`; await writeFile(tmp, b); await rename(tmp, file); if (size < 0) clearing ||= clear().finally(() => { clearing = null; }); else if ((size += b.length) > room) clearing ||= clear().finally(() => { clearing = null; }); } catch (e) { hold(key, b); console.error('[first light] a square could not be kept:', e.message); }
        return b;
      } finally { done(); }
    })().finally(() => making.delete(key));
    making.set(key, job); return job;
  }
  /** R: how large a made world is (m), which only the stars' own keeper knows (../../universe.mjs).
   *  Somebody has come to a country: { site, first, at } ; `first`: nobody had */
  function arrive(lat, lon, body = 'earth', now = Date.now(), R = 0) {
    if (body !== 'earth' && !landable(body) && !(R > 0 && isMade(body))) return null;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    const a = body === 'earth' ? anchorOf(lat, lon) : anchorIn(body, lat, lon, R || undefined), all = readLit(), was = all.get(a.site); if (was) return { site: a.site, first: false, at: was }; if (R && all.size > MANY) return { site: a.site, first: false, at: 0 };
    all.set(a.site, Math.round(now / 1000)); clearTimeout(litT); litT = setTimeout(() => { save().catch((e) => console.error('[first light]', e.message)); }, 1500); litT.unref?.();
    return { site: a.site, first: true, at: Math.round(now / 1000) };
  }
  async function save() { if (!lit) return; mkdirSync(home, { recursive: true }); const tmp = `${LIT}.${process.pid}.tmp`; await writeFile(tmp, JSON.stringify(Object.fromEntries(lit))); await rename(tmp, LIT); }
  return { square, arrive, save, clear, tag: (b) => `"${createHash('sha1').update(b).digest('hex').slice(0, 16)}"`, lit: () => readLit().size,
    /** has somebody come to this country (its site, as arrive gives it) */
    has: (site) => readLit().has(site), get size() { return size; } };
}
