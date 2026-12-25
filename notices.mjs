// NOTIFICATIONS: where they are kept (24 Dec 2026). What one is, and how it is said, is in src/notice-words.mjs.
//
// Colin, 23 Dec 2026: "y3k should have a way to contact the user too, honestly. it should be able to send
// notifications to the user." And the night after: "i keep leaving my computer running and i come back to see that
// the work has stopped for whatever reason." This is where the reason waits for them, on whichever device they open.
//
// THE LINES IT KEEPS
//  - AN ACCOUNT'S OWN, read by its person alone (server.mjs /api/notices), gone with the account, and in their copy
//    (my-copy.mjs).
//  - FACTS, NOT WORDS. A person's own page may add only the kinds kode's page sees (FROM_PAGE), and each is a kind and
//    a few cleaned facts (tidy): there is no field a conversation's words could travel in. The one kind with words
//    is the line a presence left (left.mjs), added by the site itself; and one more is the coder's own line to its
//    person (`tell`), which comes through a door of its own, a few a day, and never with a key or a password in it.
//  - BOUNDED. The newest KEEP for an account; one nobody cleared is let go after a month; so many a day from a
//    page; and the same thing said again within ten minutes is the same notice, not another.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tidy, FROM_PAGE, FROM_CODER } from './src/notice-words.mjs';

export const KEEP = 100;
export const LASTS = 30 * 24 * 60 * 60 * 1000;
export const A_DAY = 200;
export const TELLS_A_DAY = 20;                  // lines a coder may leave its person in a day
export const SAME_MS = 10 * 60 * 1000;

export function createNotices({ file = join(process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)), '.notices.json'), now = Date.now } = {}) {
  let all = {};   // uid → [ { id, t, kind, ...facts, seen? } ], oldest first
  try { const v = JSON.parse(readFileSync(file, 'utf8')); if (v && typeof v === 'object' && !Array.isArray(v)) all = v; } catch { /* none yet */ }
  const save = () => { try { writeFileSync(file + '.tmp', JSON.stringify(all), { mode: 0o600 }); renameSync(file + '.tmp', file); return true; } catch (e) { console.error('[notices] could not be kept:', e.message); return false; } };
  const days = new Map();   // uid → { day, n }: what its pages added today
  const told = new Map();   // uid → { day, n }: the lines its coder left today
  // one more of something today, or false when that is enough
  const within = (map, uid, t, max) => {
    const day = Math.floor(t / 86400000), d = map.get(uid);
    if (!d || d.day !== day) { if (map.size > 5000) map.clear(); map.set(uid, { day, n: 1 }); return true; }
    return ++d.n <= max;
  };
  const who = (uid) => typeof uid === 'string' && !!uid && uid !== '__proto__';
  // theirs, with what is over a month old let go (→ an array that is in `all`, or an empty one that is not)
  const mine = (uid) => {
    if (!who(uid) || !Object.hasOwn(all, uid) || !Array.isArray(all[uid])) return [];
    const kept = all[uid].filter((n) => n && now() - n.t <= LASTS);
    if (kept.length !== all[uid].length) { if (kept.length) all[uid] = kept; else delete all[uid]; save(); }
    return kept.length ? all[uid] : [];
  };
  const put = (uid, list) => { if (list.length) all[uid] = list; else delete all[uid]; return save(); };

  // one kept for this account (the same thing said again within ten minutes is the one already there) → it, or null
  const keep = (uid, kind, facts, page) => {
    const body = tidy(kind, facts);
    if (!body) return null;
    const list = mine(uid).slice(), t = now();
    if (page && !within(days, uid, t, A_DAY)) return null;   // (counted whether or not it turns out to be the same thing again: each one is a write)
    const same = list.findLast((n) => n.kind === kind && (n.where || '') === (body.where || '') && !n.seen && t - n.t < SAME_MS && (n.text || '') === (body.text || ''));
    if (same) {
      const next = { id: same.id, t: same.t, kind, ...body };   // the newest facts (a later reset time), its first moment
      list[list.indexOf(same)] = next;
      return put(uid, list) ? { ...next } : null;
    }
    const n = { id: randomBytes(9).toString('base64url'), t, kind, ...body };
    list.push(n);
    return put(uid, list.slice(-KEEP)) ? { ...n } : null;
  };

  return {
    // One more for this account. `page`: it came from their own page, which may say only so much, so often.
    // → the notice as it is kept (the one already there, when this is the same thing said again), or null
    add(uid, kind, facts, { page = false } = {}) {
      if (!who(uid)) return null;
      if (page && !FROM_PAGE.includes(kind)) return null;
      if (!page && FROM_CODER.includes(kind)) return null;   // (the coder's line has its own way in: tell)
      return keep(uid, kind, facts, page);
    },
    // The coder's own line to its person. → { ok: true, notice } | { ok: false, why: 'empty' | 'cap' | 'disk' }
    tell(uid, text, where) {
      if (!who(uid)) return { ok: false, why: 'empty' };
      const body = tidy('kode.tell', { text, where });
      if (!body) return { ok: false, why: 'empty' };
      if (!within(told, uid, now(), TELLS_A_DAY)) return { ok: false, why: 'cap' };
      const n = keep(uid, 'kode.tell', body, false);
      return n ? { ok: true, notice: n } : { ok: false, why: 'disk' };
    },
    // theirs, newest first
    list: (uid) => mine(uid).map((n) => ({ ...n })).reverse(),
    unread: (uid) => mine(uid).filter((n) => !n.seen).length,
    // they have looked: everything up to `upTo` (or all of it) is seen. → how many that was
    seen(uid, upTo) {
      const list = mine(uid), to = Number.isFinite(upTo) ? upTo : Infinity;
      let k = 0;
      const next = list.map((n) => (!n.seen && n.t <= to ? (k++, { ...n, seen: true }) : n));
      if (k) put(uid, next);
      return k;
    },
    remove(uid, id) {
      const list = mine(uid), next = list.filter((n) => n.id !== id);
      return next.length !== list.length && put(uid, next);
    },
    clear(uid) { return mine(uid).length ? put(uid, []) : true; },
    // the account is closed (/api/me/delete asks this of every store)
    forget(uid) { days.delete(uid); told.delete(uid); if (who(uid) && Object.hasOwn(all, uid)) { delete all[uid]; save(); } },
  };
}

// the site's own, and what /api/me/delete asks of every store
export const notices = createNotices();
export function forgetNotices(uid) { notices.forget(uid); }
