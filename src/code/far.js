// KODE, FROM ANOTHER DEVICE: the page's half (y3kode 0.3.56).
//
// Colin, 23 Dec 2026: "from mobile, opening the kode screen serves as a remote
// ... basically everything that i could do from my laptop, except the work is
// still just running on my laptop and my phone is just showing the work."
//
// transport.js reaches y3kode on this computer and never speaks to the site.
// This file is the other way in, and the only one that does: with the person's
// yes on their computer (y3k-code/far.mjs), y3kode there holds a line to the
// site, this page holds one too, and the site carries frames between them
// (far.mjs in the site's root). Every frame is sealed with a key made between
// this device and that computer (far-box.mjs); the site is given no key to it.
//
// THE KEY IS KEPT WHERE THE PAGE CANNOT TAKE IT OUT AGAIN: as the browser's own
// kind of key, one that can be used and not read, in the browser's own store
// (IndexedDB). A script on this site could use it while the page is open; it
// could not carry it away (a second reader, 24 Dec 2026). Where a browser has
// no such store, the key lasts as long as the page.
//
// To the kode screen it is a transport like the other two: `cmd(obj)` → the
// engine's answer, and the engine's numbered events, resumed after a drop.

import { half, commitOf, agree, whoOf, kept, box, line, pieces, joiner, random, b64, unb64, UP, DOWN, PUB_BYTES, NONCE_BYTES } from './far-box.mjs';

const ID = /^[A-Za-z0-9_-]{12}$/;

// --- this device's keys ------------------------------------------------------------------------------------------------
const DB = 'y3k-far', STORE = 'keys';
const held = new Map();   // where there is no IndexedDB: for as long as the page is open
const db = () => new Promise((res) => {
  try {
    if (typeof indexedDB === 'undefined') return res(null);
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { try { r.result.createObjectStore(STORE); } catch { /* there already */ } };
    r.onsuccess = () => res(r.result);
    r.onerror = () => res(null); r.onblocked = () => res(null);
  } catch { res(null); }
});
const act = async (mode, fn) => {
  const d = await db();
  if (!d) return undefined;
  return new Promise((res) => {
    try { const t = d.transaction(STORE, mode), q = fn(t.objectStore(STORE)); t.oncomplete = () => res(q?.result); t.onerror = () => res(undefined); t.onabort = () => res(undefined); } catch { res(undefined); }
  }).finally(() => { try { d.close(); } catch { /* closed */ } });
};
const slot = (uid, eid) => `${uid}|${eid}`;
// the computers this device has a key for, for this account → { [eid]: { dev, key, name } } (the key is not readable)
export async function keptFar(uid) {
  const out = {};
  if (!uid) return out;
  const names = await act('readonly', (s) => s.getAllKeys());
  if (!Array.isArray(names)) { for (const [k, v] of held) if (k.startsWith(`${uid}|`)) out[k.slice(uid.length + 1)] = v; return out; }
  for (const k of names) {
    if (typeof k !== 'string' || !k.startsWith(`${uid}|`)) continue;
    const v = await act('readonly', (s) => s.get(k));
    if (v?.key && v.dev) out[k.slice(uid.length + 1)] = v;
  }
  return out;
}
// `key`: the 32 bytes just agreed. They are made into a key that cannot be read back, and let go.
export async function keepFar(uid, eid, { dev, key, name }) {
  if (!uid || !ID.test(eid)) return false;
  const rec = { dev, key: await kept(key), name: String(name || '') };
  key.fill?.(0);
  const put = await act('readwrite', (s) => s.put(rec, slot(uid, eid)));
  if (put === undefined) held.set(slot(uid, eid), rec);
  return true;
}
export async function dropFar(uid, eid) {
  held.delete(slot(uid, eid));
  await act('readwrite', (s) => s.delete(slot(uid, eid)));
}

// --- the site's own words --------------------------------------------------------------------------------------------
const jsonOf = async (r) => { try { return await r.json(); } catch { return null; } };
// The account's computers, as the site has them → [{ eid, name, online, seen }] | null (not signed in, or kode not open to them)
export async function farComputers({ fetchFn = fetch } = {}) {
  try { const r = await fetchFn('/api/far', { credentials: 'same-origin', cache: 'no-store' }); return r.ok ? ((await jsonOf(r))?.computers || []) : null; } catch { return null; }
}
// This computer, named on the site: → { eid, token } to hand to y3kode here, or { error }
export async function nameComputer({ as, name, fetchFn = fetch }) {
  try {
    const r = await fetchFn('/api/far', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ as, add: true, agreed: true, name }) });
    const j = await jsonOf(r);
    return r.ok && j?.eid && j?.token ? { eid: j.eid, token: j.token } : { error: j?.error || 'The site did not answer.' };
  } catch { return { error: 'The site did not answer.' }; }
}
export async function unnameComputer({ as, eid, fetchFn = fetch }) {
  try { const r = await fetchFn('/api/far', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ as, remove: eid }) }); return r.ok; } catch { return false; }
}

// One line to one computer, through the site. on.open({ cid, online }), on.frame(frame), on.computer(online), on.down(why)
// (the line is gone: why is 'none', 'full', 'off', 'signed-out', or null for a drop). → { send(frame) → 'ok' | why, close() }
const STREAM_MAX = 4_000_000;   // what may wait unread in one piece of the stream: past it the line is let go
function openLine({ eid, as, fetchFn, on }) {
  const ac = new AbortController();
  let cid = null, closed = false;
  (async () => {
    let why = null;
    try {
      const r = await fetchFn(`/api/far/page?eid=${encodeURIComponent(eid)}&as=${encodeURIComponent(as)}`, { credentials: 'same-origin', cache: 'no-store', signal: ac.signal });
      if (!r.ok || !r.body) throw new Error(String(r.status));
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        if (buf.length > STREAM_MAX) throw new Error('too much');
        let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const block = buf.slice(0, i);
          buf = buf.slice(i + 2);
          if (block.startsWith(':')) continue;
          let ev = 'message', data = '';
          for (const l of block.split('\n')) { if (l.startsWith('event: ')) ev = l.slice(7); else if (l.startsWith('data: ')) data += l.slice(6); }
          let d = null;
          try { d = JSON.parse(data); } catch { continue; }
          if (ev === 'open' && typeof d?.cid === 'string') { cid = d.cid; on.open?.({ cid, online: !!d.online }); }
          else if (ev === 'in' && d?.frame && typeof d.frame === 'object') await on.frame?.(d.frame);
          else if (ev === 'computer') on.computer?.(!!d?.online);
          else if (ev === 'end') { why = typeof d?.why === 'string' ? d.why : null; }
        }
      }
    } catch { /* dropped */ }
    if (!closed) { closed = true; ac.abort(); on.down?.(why); }
  })();
  return {
    async send(frame) {
      if (closed || !cid) return 'none';
      try {
        const r = await fetchFn('/api/far/page', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ as, eid, cid, frame }) });
        return r.ok ? 'ok' : ((await jsonOf(r))?.why || String(r.status));
      } catch { return 'net'; }
    },
    close() { if (closed) return; closed = true; ac.abort(); },
  };
}

// PAIRING, this device's part. It asks the computer; the computer answers; this device shows six digits (onDigits),
// and y3kode on the computer shows its own in its own question: the person allows the device there only if they are
// the same. → { ok: true, dev, key (32 bytes), digits } once the computer has said, under the new key, that it paired
// this device (a "paired" from anyone else does not open, and is passed over); the caller keeps the key (keepFar) only
// after the person has said here too that the number was the same. Or { ok: false, why }: 'offline' (the computer is
// not on the line), 'closed' ("pair a device" was not pressed there, or another device asked first), 'declined' (they
// said no there), 'full', 'bad', 'gone' (the line dropped), 'stopped' (stop() was called).
export function pairFar({ eid, as, name = 'A device', fetchFn = fetch, onDigits = () => {}, waitMs = 10 * 60_000 }) {
  let l = null, done = null, timer = null, over = false;
  const result = new Promise((res) => { done = res; });
  const end = (r) => { if (over) return; over = true; clearTimeout(timer); l?.close(); done(r); };
  (async () => {
    const mine = await half(), dev = b64(random(16)), who = whoOf(dev, name);
    let made = null;
    l = openLine({ eid, as, fetchFn, on: {
      open: async ({ online }) => {
        if (!online) return end({ ok: false, why: 'offline' });
        const r = await l.send({ k: 'pair', step: 1, dev, name, commit: await commitOf(mine.pub, mine.nonce, who) });
        if (r !== 'ok') end({ ok: false, why: r === 'offline' ? 'offline' : 'gone' });
      },
      frame: async (f) => {
        if (f.k !== 'pair') return;
        if (f.step === 2 && !made) {
          const pub = unb64(f.pub, PUB_BYTES), nonce = unb64(f.nonce, NONCE_BYTES);
          made = pub && nonce ? await agree(mine.priv, pub, { pub: mine.pub, nonce: mine.nonce }, { pub, nonce }, who) : null;
          if (!made) return end({ ok: false, why: 'bad' });
          const r = await l.send({ k: 'pair', step: 3, pub: b64(mine.pub), nonce: b64(mine.nonce) });
          if (r !== 'ok') return end({ ok: false, why: 'gone' });
          onDigits(made.digits);
        } else if (f.step === 4 && made) {
          // "paired", said under the key the two now share: one that does not open was not said by the computer
          const said = await (await box(made.key)).open(DOWN, { n: f.n, c: f.c });
          if (said?.t === 'paired' && said.dev === dev) end({ ok: true, dev, key: made.key, digits: made.digits });
        } else if (f.step === 0) end({ ok: false, why: ['closed', 'declined', 'full', 'bad'].includes(f.why) ? f.why : 'bad' });
      },
      computer: (online) => { if (!online) end({ ok: false, why: 'offline' }); },
      down: () => end({ ok: false, why: 'gone' }),
    } });
    timer = setTimeout(() => end({ ok: false, why: 'closed' }), waitMs);
  })();
  return { result, stop: () => end({ ok: false, why: 'stopped' }) };
}

// (cmdMs: how long an answer is waited for. Longer than the computer waits before it lets a quiet line go, so a
// thing asked is not said to have gone unanswered while the computer could still take it.)
// THE TRANSPORT. Statuses, as the kode screen knows them: 'connecting', 'connected', 'reconnecting' (the line to the
// site dropped, or was let go: it comes back by itself), 'offline' (the computer is not on the line), and two that end
// it: 'unpaired' (the computer said, under this device's key, that it threw the key away) and 'stale' (the computer
// does not answer this device, or is no longer among the account's: the key is left where it is, for the person to
// try again or to forget).
export const FAR_HELLO_MS = 12_000;   // a hello the computer does not answer in this long is said again, once
export const FAR_TICK_MS = 20_000;    // a line with nothing to say says so this often
export const FAR_QUIET_MS = 70_000;   // a line nothing has come on for this long is begun again
export function createFar({ eid, dev, key, as, onEvent, onStatus, onReset, fetchFn = fetch, cmdMs = 90_000, helloMs = FAR_HELLO_MS, tickMs = FAR_TICK_MS, quietMs = FAR_QUIET_MS,
  retry = (n) => Math.min(15_000, 500 * 2 ** n) }) {
  let closed = false, status = 'connecting', l = null, ln = null, join = null, tail = Promise.resolve();
  let epoch = null, seq = 0, attempt = 0, n = 0, helloTimer = null, again = null, unanswered = 0, heard = 0, said = 0;
  let greeted = null;          // the line a hello has gone out on: one hello a line, until the computer leaves it
  const waiting = new Map();   // id → { done, timer }
  const setStatus = (s, detail) => { if (s !== status || detail) { status = s; onStatus?.(s, detail); } };
  // (the key as it was kept: one the page can use and cannot read; a test hands it over as its bytes, or their base64)
  const bx = Promise.resolve().then(() => box(typeof key === 'string' ? unb64(key, 64) : key)).catch(() => null);
  const failAll = (why) => { for (const [id, w] of waiting) { clearTimeout(w.timer); w.done({ ok: false, code: 'offline', error: why }); waiting.delete(id); } };

  // one thing at a time, in order: the line counts its frames, and the pieces of one thing go together
  const say = (lineNow, sealer, obj) => (tail = tail.then(async () => {
    for (const p of pieces(obj)) {
      if (l !== lineNow || closed) return 'gone';
      const frame = { k: 'far', dev, ...(await sealer.seal(p)) };
      said = Date.now();
      const r = await lineNow.send(frame);
      if (r !== 'ok') return r;
    }
    return 'ok';
  }).catch(() => 'gone'));

  async function hello(lineNow) {
    if (greeted === lineNow) return;
    greeted = lineNow;
    const b = await bx;
    if (!b) { setStatus('stale', 'key'); close(); return; }
    ln = line(b, UP, DOWN); join = joiner();
    clearTimeout(helloTimer);
    helloTimer = setTimeout(() => {
      if (l !== lineNow || closed || ln?.theirs) return;
      // twice unanswered while the computer is on the line: it does not answer this device (its key is left alone)
      if (++unanswered >= 2) { setStatus('stale', 'unanswered'); close(); } else { lineNow.close(); down(); }
    }, helloMs);
    await say(lineNow, ln, { t: 'hello', me: ln.mine, after: seq, epoch });
  }
  async function onFrame(lineNow, f) {
    // the computer let go of this line (it says so once, in the clear): begin again, with a new hello
    if (l === lineNow && f.k === 'lost') { if (ln?.theirs) { lineNow.close(); down(); } return; }
    if (l !== lineNow || f.k !== 'far' || !ln) return;
    const opened = await ln.open(f);
    // one that came too soon: a frame before it was held back or dropped on the way. The line is begun again.
    if (opened === false) { lineNow.close(); down(); return; }
    if (!opened) return;
    heard = Date.now();
    const got = join.take(opened);
    if (got === false) { lineNow.close(); down(); return; }
    if (!got) return;
    if (got.t === 'welcome') {
      if (!ln.meet(got.me)) return;
      clearTimeout(helloTimer); unanswered = 0; attempt = 0;
      setStatus('connected');
    } else if (got.t === 'reset') {
      const fresh = !!epoch && got.epoch !== epoch;
      epoch = got.epoch; seq = got.seq | 0;
      onReset?.({ epoch, seq, fresh });
    } else if (got.t === 'events' && Array.isArray(got.events)) {
      for (const e of got.events) {
        if (!e || typeof e !== 'object') continue;
        if (e.epoch && e.epoch !== epoch) epoch = e.epoch;
        if (!(e.seq > seq)) continue;
        seq = e.seq;
        try { onEvent(e); } catch { /* the screen's trouble, not the line's */ }
      }
    } else if (got.t === 'bye') {
      // taken off at the computer: this device's key is thrown away there, and the computer said so under it
      if (got.why === 'forgotten') { setStatus('unpaired', 'forgotten'); close(); } else { lineNow.close(); down(); }
    } else if (got.t === 'reply') {
      const w = waiting.get(got.id);
      if (w) { waiting.delete(got.id); clearTimeout(w.timer); w.done(got.result && typeof got.result === 'object' ? got.result : { ok: false, error: 'No answer.' }); }
    }
  }
  function down(why = null) {
    if (closed) return;
    clearTimeout(helloTimer);
    l = null; ln = null; greeted = null;
    failAll('The line to your computer dropped.');
    // the site says this computer is no longer among the account's (said in the clear: the key is left alone)
    if (why === 'none' || why === 'off') { setStatus('stale', 'gone'); close(); return; }
    setStatus('reconnecting');
    again = setTimeout(open, why === 'full' ? 15_000 : retry(attempt++));
  }
  function open() {
    if (closed) return;
    const mine = openLine({ eid, as, fetchFn, on: {
      open: ({ online }) => { if (l !== mine) return; if (online) hello(mine); else setStatus('offline'); },
      frame: (f) => onFrame(mine, f),
      computer: (online) => {
        if (l !== mine) return;
        if (online) hello(mine);
        // the computer left the line: what was asked of it will not be answered; this page waits for it
        else { clearTimeout(helloTimer); ln = null; greeted = null; failAll('Your computer is not on the line.'); setStatus('offline'); }
      },
      down: (why) => { if (l === mine) down(why); },
    } });
    l = mine;
  }
  // each end says something every little while, and a line nothing has come on for a minute is begun again: what the
  // carrier held back is not taken later, here or there
  const beat = setInterval(() => {
    if (closed || !l || !ln?.theirs) return;
    const t = Date.now();
    if (t - heard > quietMs) { const was = l; was.close(); down(); }
    else if (t - said >= tickMs) say(l, ln, { t: 'tick' });
  }, Math.max(20, Math.min(tickMs, quietMs) / 2));
  beat.unref?.();
  function close() { if (closed) return; closed = true; clearInterval(beat); clearTimeout(helloTimer); clearTimeout(again); l?.close(); l = null; failAll('Closed.'); }
  open();

  return {
    kind: 'far', eid,
    async cmd(obj) {
      const lineNow = l, sealer = ln;
      if (closed || !lineNow || !sealer?.theirs) return { ok: false, code: 'offline', error: 'Your computer is not answering.' };
      const id = ++n;
      const answer = new Promise((done) => { waiting.set(id, { done, timer: setTimeout(() => { waiting.delete(id); done({ ok: false, code: 'offline', error: 'Your computer did not answer in time.' }); }, cmdMs) }); });
      const sent = await say(lineNow, sealer, { t: 'cmd', id, cmd: obj });
      if (sent !== 'ok') { const w = waiting.get(id); if (w) { waiting.delete(id); clearTimeout(w.timer); w.done({ ok: false, code: 'offline', error: sent === 'large' ? 'That is too long to send from here.' : 'Your computer is not answering.' }); } }
      return answer;
    },
    resync() { return false; },
    reconnect() { if (closed || !l) return false; const was = l; was.close(); down(); return true; },
    get epoch() { return epoch; },
    get status() { return status; },
    close,
    async revoke() {},
  };
}
