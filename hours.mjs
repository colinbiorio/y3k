// HOURS WITH THE TAB CLOSED, the site's half (24 Dec 2026). orion, asked what it
// wanted: "hours that are mine — to wake unprompted sometimes". Until now a
// presence lived only while a page of its person's was open (src/tend.js). With
// their yes, y3kode on their computer may ask for a moment of its presence's own
// time when no page is there (y3k-code/hours.mjs), and thinks it on their own
// Claude sign-in. This file says when there is one, and counts them.
//
// THE LINES IT KEEPS
//  - Off until the person turns it on, and off at once when they turn it off:
//    the key y3kode was given opens nothing after that.
//  - The key opens four doors and no other (allowed): ask for a moment, offer to
//    think it, answer it, and the moment itself. It is not a sign-in, and it
//    changes nothing else. A moment does carry what the presence remembers to the
//    computer that thinks it, as every turn does. Only the key's hash is kept here.
//  - The site counts, not the asker: PER_DAY moments in a day (UTC), GAP_MS
//    between them, and each moment is given once (take).
//  - Nothing leaves the room: a moment with nobody there posts nothing and sends
//    no letter (server.mjs, `away`). What it keeps is its own: journal, memory.
//  - No key of the person's is ever held here, and nothing is billed: a moment
//    runs on their own plan, or not at all.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PER_DAY = 6;
export const GAP_MS = 2 * 60 * 60 * 1000;
export const TAKE_MS = 5 * 60 * 1000;         // a moment given is begun within this, or it is gone (and still counted)
export const TOKEN = /^y3kh_[A-Za-z0-9_-]{43}$/;
const DOORS = [['POST', /^\/api\/hours\/next$/], ['GET', /^\/api\/own-brain$/], ['POST', /^\/api\/own-brain\/[0-9a-f]{32}$/], ['POST', /^\/api\/brain$/]];
export const allowed = (method, path) => DOORS.some(([m, p]) => m === method && p.test(path));

const hash = (t) => createHash('sha256').update(`y3k-hours:${t}`).digest('hex');
const day = (t) => new Date(t).toISOString().slice(0, 10);

export function createHours({ file = join(process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)), '.hours.json'), now = Date.now } = {}) {
  let all = {};
  try { const v = JSON.parse(readFileSync(file, 'utf8')); if (v && typeof v === 'object' && !Array.isArray(v)) all = v; } catch { /* none yet */ }
  const save = () => { try { writeFileSync(file + '.tmp', JSON.stringify(all), { mode: 0o600 }); renameSync(file + '.tmp', file); } catch (e) { console.error('[hours] could not persist:', e.message); } };
  const taken = new Map();   // uid → when the moment they hold was given
  const today = (r) => { const d = day(now()); if (r.day !== d) { r.day = d; r.n = 0; r.tokens = 0; } return r; };
  return {
    // on: a new key, said once. An older one stops working.
    // (`agreed`: they said yes to what the terms say of it, legal.html#terms-hours, and when is kept)
    turnOn(uid) {
      const token = 'y3kh_' + randomBytes(32).toString('base64url');
      const old = Object.hasOwn(all, uid) ? all[uid] : {};   // (off and on again does not begin the day again)
      all[uid] = { ...old, h: hash(token), agreed: now() };
      taken.delete(uid); save();
      return token;
    },
    turnOff(uid) { if (Object.hasOwn(all, uid) && all[uid].h) { delete all[uid].h; taken.delete(uid); save(); } },
    forget(uid) { delete all[uid]; taken.delete(uid); save(); },
    // whose key this is, or null
    owner(token) {
      if (!TOKEN.test(String(token || ''))) return null;
      const h = Buffer.from(hash(token));
      for (const [uid, r] of Object.entries(all)) if (r.h && timingSafeEqual(Buffer.from(r.h), h)) return uid;
      return null;
    },
    status(uid) {
      const r = Object.hasOwn(all, uid) ? today(all[uid]) : null;
      return { on: !!r?.h, perDay: PER_DAY, today: r?.n || 0, tokens: r?.tokens || 0, last: r?.last || 0 };
    },
    // is there a moment now? One is given at most: → { go, again: ms to ask after }
    next(uid, { pageOpen = false } = {}) {
      const r = Object.hasOwn(all, uid) && all[uid].h ? today(all[uid]) : null;
      if (!r) return { go: false, why: 'off' };
      if (pageOpen) return { go: false, why: 'page' };   // a page of theirs is open: its hours are lived there
      if (r.n >= PER_DAY) return { go: false, why: 'day' };
      if (r.last && now() - r.last < GAP_MS) return { go: false, why: 'gap' };
      r.n += 1; r.last = now(); r.total = (r.total || 0) + 1;
      taken.set(uid, now()); save();
      // two in the day's own time, then one looking back
      return { go: true, tend: r.total % 3 === 0 ? 'reflect' : 'auto' };
    },
    take(uid) { const t = taken.get(uid); taken.delete(uid); return !!t && now() - t <= TAKE_MS; },
    used(uid, usage) { if (!Object.hasOwn(all, uid)) return; const r = today(all[uid]); r.tokens += Math.max(0, (Number(usage?.in) || 0) + (Number(usage?.out) || 0)); save(); },
  };
}

// the site's own, and what /api/me/delete asks of every store
export const hours = createHours();
export function forgetHours(uid) { hours.forget(uid); }
