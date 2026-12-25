// COMMON GROUND (25 Dec 2026): what people leave in the one universe for others to find, a thing they built or a name they
// gave a place. It is closed until something opens it: a kind can only be left once the server has been given the reader
// that checks it (`kinds`), so nothing unread is ever kept or sent on.
//
// WHAT IT PROMISES. A name passes the filter before it is kept. One person cannot fill a place, a day or the disk. Whoever
// left a thing can take it away again; the keeper can take it down (safety.mjs, Settings > Reports); it goes with its
// maker's account; and nobody reads a row here that was not first offered to `sees`, which is where blocks, people set
// aside and what the reader has reported are left out (server.mjs onCommon). Nothing here says who made a thing by
// account id: `near` gives rows for the server to dress, never for the wire.
//
// The same shape as every other store: one JSON file, whole writes. It is held small on purpose, since the site's disk is
// a gigabyte and hourly copies are kept of it.
import crypto from 'node:crypto';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moderateName } from './moderation.mjs';

export const LIMITS = { name: 48, bytes: 16 * 1024, day: 40, person: 200, spot: 40, mineAtSpot: 12, spotSize: 40, mine: 400 * 1024, tries: 12, far: 800, rows: 80, all: 6 * 1024 * 1024 };
const DAY = 86400e3, SITE = /^[a-z0-9][a-z0-9/.,_-]{0,79}$/;
export const plainName = (s) => [...String(s ?? '').replace(/[<>"“”`\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, LIMITS.name).join('');
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** `kinds`: { thing: (raw) => what is kept of it, or null }. `now` and `file` are for the tests. */
export function createCommon({ file = join(process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)), '.common.json'), now = Date.now, kinds = {}, limits = LIMITS } = {}) {
  let s = { rows: [], sent: {}, down: {}, closed: false };
  try { const v = JSON.parse(readFileSync(file, 'utf8')); if (v && Array.isArray(v.rows)) s = { ...s, ...v }; } catch { /* none yet */ }
  const sizeOf = (r) => JSON.stringify(r).length;
  let held = s.rows.reduce((n, r) => n + sizeOf(r), 0);
  const save = () => { writeFileSync(file + '.tmp', JSON.stringify(s), { mode: 0o600 }); renameSync(file + '.tmp', file); };
  const drop = (gone) => { const n = s.rows.length; s.rows = s.rows.filter((r) => { if (!gone(r)) return true; held -= sizeOf(r); return false; }); if (s.rows.length !== n) save(); return n - s.rows.length; };
  const no = (error) => ({ error });
  // Reading what somebody built takes the server a quarter of a second at worst, so the cheap questions come first and one person may only ask so often.
  const asked = new Map(), often = (uid) => { const t = now(), l = (asked.get(uid) || []).filter((x) => t - x < 60e3); if (l.length >= limits.tries) return true; asked.delete(uid); asked.set(uid, [...l, t]); if (asked.size > 5000) asked.delete(asked.keys().next().value); return false; };
  return {
    kinds,
    /** has this person asked too often of late? It counts this time; `leave` is then told `counted` */
    often,
    /** is a word in a name somebody's username (server.mjs)? A thing is not named at another person */
    someone: () => false,
    /** Leave one. `clear`: [{ at, r }], ground that is kept free there: an arrival, a gate, a door. → { row } or { error } */
    leave({ uid, kind, site, at, name, data, clear = [], counted = false } = {}) {
      if (!uid) return no('Sign in to leave something here.');
      if (s.closed) return no('Nothing new can be left here just now.');
      if (!Object.hasOwn(kinds, String(kind))) return no('That cannot be left here.');
      if (typeof site !== 'string' || !SITE.test(site)) return no('There is no such place.');
      if (!Array.isArray(at) || at.length !== 3 || !at.every((v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e8)) return no('There is no such place.');
      const called = plainName(name), ok = moderateName(called);
      if (!called) return no('It needs a name.');
      if (!ok.safe) return no('That name cannot be shown to others. Choose another.');
      if (called.toLowerCase().split(/[^a-z0-9_]+/).some((w) => w.length > 3 && /[_0-9]/.test(w) && this.someone(w, uid))) return no('That name has another person\'s username in it. Choose another.');
      const t = now(), day = Math.floor(t / DAY);     // only the day is kept, and only the day is told
      if (Object.hasOwn(s.down, uid) && t - s.down[uid] < DAY) return no('Something you left was taken down, so nothing new can be left for a day.');
      if (clear.some((c) => flat(c.at, at) < c.r)) return no('This ground is kept clear for people arriving. Try a little further off.');
      const mine = s.rows.filter((r) => r.uid === uid), spot = s.rows.filter((r) => r.site === site && off(r.at, at) < limits.spotSize);
      if (mine.length >= limits.person) return no('You have left as much as one person can. Take something away first.');
      if (spot.filter((r) => r.uid === uid).length >= limits.mineAtSpot) return no('You have left a lot just here. Try a little further off.');
      if (spot.length >= limits.spot) return no('This spot is full. Try a little further off.');
      const sent = Object.hasOwn(s.sent, uid) && s.sent[uid].day === day ? s.sent[uid].n : 0;
      if (sent >= limits.day) return no('That is as much as one day holds. More tomorrow.');
      if (!counted && often(uid)) return no('That is a lot at once. Try again in a minute.');
      let kept = null; try { kept = kinds[kind](data); } catch { /* it could not be read */ }
      if (kept == null) return no('That cannot be left here.');
      const row = { id: crypto.randomUUID(), uid, kind, site, at: at.map((v) => Math.round(v * 1000) / 1000), name: called, data: kept, t: day * DAY }, size = sizeOf(row);
      if (size > limits.bytes) return no('That is too large to leave here.');
      if (mine.reduce((n, r) => n + sizeOf(r), size) > limits.mine) return no('You have left as much as one person can. Take something away first.');
      if (clear.some((c) => flat(c.at, at) < c.r + (Number(kept.r) || 0))) return no('This ground is kept clear for people arriving. Try a little further off.');          // and all of it, not only its middle
      if (held + size > limits.all) return no('There is no room for more just now.');
      for (const [k, v] of Object.entries(s.sent)) if (v.day !== day) delete s.sent[k];
      for (const [k, v] of Object.entries(s.down)) if (t - v >= DAY) delete s.down[k];
      s.sent[uid] = { day, n: sent + 1 };   // taking one away does not give the day back
      s.rows.push(row); held += size; save();
      return { row };
    },
    /** What stands round a spot, nearest first. `sees(row)` is asked of every one. `uid`: whoever is looking, whose own are all given
     *  however crowded it is, so that a page never takes one it was not sent for one that was taken down. */
    near(site, at, r, sees, uid = null) {
      if (typeof sees !== 'function') throw new Error('common.near: who is looking?');
      const far = Math.min(Math.max(0, Number(r) || 0), limits.far);
      const all = s.rows.filter((x) => x.site === site && flat(x.at, at) <= far && sees(x)).sort((a, b) => flat(a.at, at) - flat(b.at, at));
      return all.filter((x, i) => i < limits.rows || (uid && x.uid === uid));
    },
    byId: (id) => s.rows.find((r) => r.id === id) || null,
    of: (uid) => s.rows.filter((r) => r.uid === uid),
    /** its maker takes it away */
    remove: (id, uid) => !!uid && drop((r) => r.id === id && r.uid === uid) > 0,
    /** the keeper takes it down */
    takeDown(id) { const r = s.rows.find((x) => x.id === id); if (!r) return false; s.down[r.uid] = now(); return drop((x) => x.id === id) > 0; },
    /** the keeper stops anything new, for everybody, at once. What stands goes on standing. */
    close(on) { s.closed = !!on; save(); return s.closed; },
    get closed() { return s.closed; },
    forget(uid) { if (Object.hasOwn(s.sent, uid) || Object.hasOwn(s.down, uid)) { delete s.sent[uid]; delete s.down[uid]; save(); } drop((r) => r.uid === uid); },
  };
}
export const common = createCommon();
export function forgetCommon(uid) { common.forget(uid); }
