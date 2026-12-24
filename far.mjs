// KODE, FROM ANOTHER DEVICE: the site's half (24 Dec 2026; y3kode 0.3.56).
//
// Colin, 23 Dec 2026: "i can leave my laptop running from home ... i can also
// check in while i'm out and see how things are going, ask what has been
// finished, add ideas ... from mobile, opening the kode screen serves as a
// remote ... the work is still just running on my laptop and my phone is just
// showing the work. like claude code remote control cloud sessions. i want the
// y3k version."
//
// kode's engine listens only on the person's own computer (CODE.md, line 2),
// so a phone cannot reach it. With their yes, on that computer, y3kode holds a
// line open to this file, and their own signed-in page on another device holds
// one too. This file carries frames between the two, and that is all it does.
//
// THE LINES IT KEEPS
//  - IT IS GIVEN NO KEY. Everything between the two ends is sealed with a key
//    made between them (y3k-code/far-box.mjs), and none is ever sent here: this
//    file cannot read a frame or write one. It can drop one, hold one back or
//    refuse to carry it, and each end sees that at once (frames are counted,
//    and a quiet line is let go).
//  - AND THE PAGES ARE THE SITE'S TOO, so that promise is kept at the ends, not
//    here: a device is paired by the person in y3kode's own question on their
//    computer, which names the six digits (never in a page, which a site that
//    served other code than this could answer for them); one device may ask
//    for each pressing; and a device keeps its key as one its page can use and
//    cannot take out. (A second reader, 24 Dec 2026, found each of these
//    wanting in the first version.)
//  - NOTHING IS KEPT. A frame is passed on or dropped. What is on disk is which
//    computers an account has named, the hash of each one's key to this door,
//    and when it was last here.
//  - AN ACCOUNT'S OWN, AND NO ONE ELSE'S. A far page reaches only a computer of
//    the account it is signed in as; a computer's key opens only its own line.
//    The key is not a sign-in: it opens two doors (allowed) and nothing else.
//  - OFF UNTIL THE PERSON TURNS IT ON, and off at once when they turn it off:
//    the computer's key opens nothing after that, and its lines are ended.
//  - BOUNDED. A few computers an account, a few far pages a computer, a frame
//    no larger than y3kode would send, so many a minute; a line whose reader
//    has fallen behind is cut, never buffered without end.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TOKEN = /^y3kf_[A-Za-z0-9_-]{43}$/;
export const ID = /^[A-Za-z0-9_-]{12}$/;         // a computer's name on this door, and a far page's line
export const MAX_COMPUTERS = 3;                   // computers one account may name
export const MAX_PAGES = 4;                       // far pages on one computer's line at once
export const FRAME_MAX = 300_000;                 // one frame as it is carried, in characters (far-box.mjs keeps its own under this)
export const BUFFER_MAX = 2_000_000;              // what may wait unread on one line before it is cut
export const UP_A_MINUTE = 600;                   // frames a far page may send
export const DOWN_A_MINUTE = 3000;                // frames a computer may send
const DOORS = [['GET', /^\/api\/far\/computer$/], ['POST', /^\/api\/far\/computer$/]];
export const allowed = (method, path) => DOORS.some(([m, p]) => m === method && p.test(path));

const hash = (t) => createHash('sha256').update(`y3k-far:${t}`).digest('hex');
const newId = () => randomBytes(9).toString('base64url');
// a computer's name, as the person will read it: one short line of plain characters
export const cleanName = (s) => String(s ?? '').replace(/[\x00-\x1f\x7f-\x9f\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'A computer';
// a frame is carried as it came: an object of its own, not too large (what is in it is not this file's to read)
export function carriable(frame) {
  if (!frame || typeof frame !== 'object' || Array.isArray(frame)) return false;
  try { return JSON.stringify(frame).length <= FRAME_MAX; } catch { return false; }
}

// A line's end here is { write(event, data) → false when it had to be cut, end() }: server.mjs makes one of a response.
export function createFar({ file = join(process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)), '.far.json'), now = Date.now } = {}) {
  let all = {};   // uid → { [eid]: { h, name, added, seen } }
  try { const v = JSON.parse(readFileSync(file, 'utf8')); if (v && typeof v === 'object' && !Array.isArray(v)) all = v; } catch { /* none yet */ }
  const save = () => { try { writeFileSync(file + '.tmp', JSON.stringify(all), { mode: 0o600 }); renameSync(file + '.tmp', file); } catch (e) { console.error('[far] could not persist:', e.message); } };
  const lines = new Map();    // eid → { uid, computer: end | null, pages: Map(cid → end) }
  const counts = new Map();   // 'up:uid' | 'down:eid' → { minute, n }
  const mine = (uid, eid) => (typeof eid === 'string' && ID.test(eid) && Object.hasOwn(all, uid) && Object.hasOwn(all[uid], eid) ? all[uid][eid] : null);
  const lineOf = (uid, eid) => { let l = lines.get(eid); if (!l) { l = { uid, computer: null, pages: new Map() }; lines.set(eid, l); } return l; };
  const within = (key, max) => {
    const minute = Math.floor(now() / 60000), c = counts.get(key);
    if (!c || c.minute !== minute) { counts.set(key, { minute, n: 1 }); if (counts.size > 5000) for (const [k, v] of counts) if (v.minute !== minute) counts.delete(k); return true; }
    return ++c.n <= max;
  };
  const endLine = (eid, why) => {
    const l = lines.get(eid);
    if (!l) return;
    lines.delete(eid);
    for (const end of [l.computer, ...l.pages.values()]) { if (!end) continue; try { end.write('end', { why }); } catch { /* gone */ } try { end.end(); } catch { /* gone */ } }
  };

  return {
    // The person turned it on for a computer: its name here and its key, said once. → { eid, token } | null (too many)
    add(uid, name) {
      const own = Object.hasOwn(all, uid) ? all[uid] : (all[uid] = {});
      if (Object.keys(own).length >= MAX_COMPUTERS) return null;
      const eid = newId(), token = 'y3kf_' + randomBytes(32).toString('base64url');
      own[eid] = { h: hash(token), name: cleanName(name), added: now(), seen: 0 };
      save();
      return { eid, token };
    },
    // Off for one computer: its key opens nothing, and whoever is on its line is let go.
    remove(uid, eid) {
      if (!mine(uid, eid)) return false;
      delete all[uid][eid];
      if (!Object.keys(all[uid]).length) delete all[uid];
      save(); endLine(eid, 'off');
      return true;
    },
    // the account is closed (/api/me/delete asks this of every store)
    forget(uid) {
      if (!Object.hasOwn(all, uid)) return;
      const eids = Object.keys(all[uid]);
      delete all[uid]; save();
      for (const eid of eids) endLine(eid, 'off');
    },
    // whose key this is → { uid, eid } | null
    owner(token) {
      if (!TOKEN.test(String(token || ''))) return null;
      const h = Buffer.from(hash(token));
      for (const [uid, own] of Object.entries(all)) for (const [eid, r] of Object.entries(own)) if (r.h && timingSafeEqual(Buffer.from(r.h), h)) return { uid, eid };
      return null;
    },
    // what an account's far page is shown: its computers, and whether each is on its line now
    list(uid) {
      return Object.entries(Object.hasOwn(all, uid) ? all[uid] : {}).map(([eid, r]) => ({ eid, name: r.name, online: !!lines.get(eid)?.computer, seen: r.seen || 0, added: r.added || 0 }))
        .sort((a, b) => a.added - b.added);
    },

    // y3kode's line. A newer one of the same computer takes the older one's place. → off(), or null (no such computer)
    computerOn(uid, eid, end) {
      const r = mine(uid, eid);
      if (!r) return null;
      const l = lineOf(uid, eid);
      if (l.computer) { try { l.computer.write('end', { why: 'replaced' }); } catch { /* gone */ } try { l.computer.end(); } catch { /* gone */ } }
      l.computer = end;
      r.seen = now(); save();
      // who is already waiting for it
      for (const [cid, page] of l.pages) { end.write('here', { cid }); page.write('computer', { online: true }); }
      return () => {
        if (l.computer !== end) return;
        l.computer = null;
        const still = mine(uid, eid);
        if (still) { still.seen = now(); save(); }
        for (const page of l.pages.values()) page.write('computer', { online: false });
        if (!l.pages.size) lines.delete(eid);
      };
    },
    // A far page's line to one computer of its own account. → { cid, off } | { error }
    pageOn(uid, eid, end) {
      if (!mine(uid, eid)) return { error: 'none' };
      const l = lineOf(uid, eid);
      if (l.pages.size >= MAX_PAGES) return { error: 'full' };
      const cid = newId();
      l.pages.set(cid, end);
      end.write('open', { cid, online: !!l.computer });
      l.computer?.write('here', { cid });
      return {
        cid,
        off: () => {
          if (l.pages.get(cid) !== end) return;
          l.pages.delete(cid);
          l.computer?.write('gone', { cid });
          if (!l.pages.size && !l.computer) lines.delete(eid);
        },
      };
    },
    // a frame from a far page to its computer → 'ok' | 'none' | 'offline' | 'large' | 'slow' | 'cut'
    up(uid, eid, cid, frame) {
      const l = mine(uid, eid) ? lines.get(eid) : null;
      if (!l || typeof cid !== 'string' || !l.pages.has(cid)) return 'none';
      if (!carriable(frame)) return 'large';
      if (!within('up:' + uid, UP_A_MINUTE)) return 'slow';
      if (!l.computer) return 'offline';
      return l.computer.write('in', { cid, frame }) ? 'ok' : 'cut';
    },
    // a frame from the computer to one far page on its line → 'ok' | 'none' | 'large' | 'slow' | 'cut'
    down(uid, eid, cid, frame) {
      const l = mine(uid, eid) ? lines.get(eid) : null;
      const page = l && typeof cid === 'string' ? l.pages.get(cid) : null;
      if (!page) return 'none';
      if (!carriable(frame)) return 'large';
      if (!within('down:' + eid, DOWN_A_MINUTE)) return 'slow';
      return page.write('in', { frame }) ? 'ok' : 'cut';
    },
    // (for the tests, and the health line)
    lines: () => ({ computers: [...lines.values()].filter((l) => l.computer).length, pages: [...lines.values()].reduce((n, l) => n + l.pages.size, 0) }),
  };
}

// the site's own, and what /api/me/delete asks of every store
export const far = createFar();
export function forgetFar(uid) { far.forget(uid); }
