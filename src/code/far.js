// KODE, FROM ANOTHER DEVICE: the page's half (y3kode 0.3.53).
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
// this device and that computer while the person sat at it (far-box.mjs): the
// site cannot read one or write one.
//
// To the kode screen it is a transport like the other two: `cmd(obj)` → the
// engine's answer, and the engine's numbered events, resumed after a drop.

import { half, commitOf, agree, box, line, pieces, joiner, random, b64, unb64, UP, DOWN, PUB_BYTES, NONCE_BYTES } from './far-box.mjs';

const KEPT = 'y3k-far';   // localStorage: { [account id]: { [eid]: { dev, key, name } } } — this device's keys
const ID = /^[A-Za-z0-9_-]{12}$/;
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEPT) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(KEPT, JSON.stringify(v)); } catch { /* private mode: it lasts as long as the page */ } };
// the computers this device has a key for, for this account → { [eid]: { dev, key, name } }
export const keptFar = (uid) => { const own = uid ? read()[uid] : null; return own && typeof own === 'object' ? own : {}; };
export function keepFar(uid, eid, rec) { if (!uid || !ID.test(eid)) return; const all = read(); all[uid] = { ...(all[uid] || {}), [eid]: rec }; write(all); }
export function dropFar(uid, eid) { const all = read(); if (!all[uid]?.[eid]) return; delete all[uid][eid]; if (!Object.keys(all[uid]).length) delete all[uid]; write(all); }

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
    if (!closed) { closed = true; on.down?.(why); }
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
// and the person types them into kode there. → { ok: true, dev, key } to keep (keepFar), or { ok: false, why }:
// 'offline' (the computer is not on the line), 'closed' ("pair a device" was not pressed there), 'wrong' (another
// number was typed), 'full', 'bad', 'gone' (the line dropped), 'stopped' (stop() was called).
export function pairFar({ eid, as, name = 'A device', fetchFn = fetch, onDigits = () => {}, waitMs = 10 * 60_000 }) {
  let l = null, done = null, timer = null;
  const result = new Promise((res) => { done = res; });
  const end = (r) => { clearTimeout(timer); l?.close(); done(r); };
  (async () => {
    const mine = await half(), dev = b64(random(16));
    let made = null;
    l = openLine({ eid, as, fetchFn, on: {
      open: async ({ online }) => {
        if (!online) return end({ ok: false, why: 'offline' });
        const r = await l.send({ k: 'pair', step: 1, dev, name, commit: await commitOf(mine.pub, mine.nonce) });
        if (r !== 'ok') end({ ok: false, why: r === 'offline' ? 'offline' : 'gone' });
      },
      frame: async (f) => {
        if (f.k !== 'pair') return;
        if (f.step === 2 && !made) {
          const pub = unb64(f.pub, PUB_BYTES), nonce = unb64(f.nonce, NONCE_BYTES);
          made = pub && nonce ? await agree(mine.priv, pub, { pub: mine.pub, nonce: mine.nonce }, { pub, nonce }) : null;
          if (!made) return end({ ok: false, why: 'bad' });
          const r = await l.send({ k: 'pair', step: 3, pub: b64(mine.pub), nonce: b64(mine.nonce) });
          if (r !== 'ok') return end({ ok: false, why: 'gone' });
          onDigits(made.digits);
        } else if (f.step === 4 && made) end({ ok: true, dev, key: b64(made.key) });
        else if (f.step === 0) end({ ok: false, why: ['closed', 'wrong', 'full', 'bad'].includes(f.why) ? f.why : 'bad' });
      },
      computer: (online) => { if (!online) end({ ok: false, why: 'offline' }); },
      down: () => end({ ok: false, why: 'gone' }),
    } });
    timer = setTimeout(() => end({ ok: false, why: 'closed' }), waitMs);
  })();
  return { result, stop: () => end({ ok: false, why: 'stopped' }) };
}

// THE TRANSPORT. Statuses, as the kode screen knows them: 'connecting', 'connected', 'reconnecting' (the line to the
// site dropped, or the computer left it: it comes back by itself), 'offline' (the computer is not on the line),
// 'unpaired' (the computer does not answer this device's key: it was taken off there, or far was turned off).
export const FAR_HELLO_MS = 12_000;   // a hello the computer does not answer in this long: this device's key is not kept there
export function createFar({ eid, dev, key, as, onEvent, onStatus, onReset, fetchFn = fetch, cmdMs = 60_000, helloMs = FAR_HELLO_MS, retry = (n) => Math.min(15_000, 500 * 2 ** n) }) {
  let closed = false, status = 'connecting', l = null, ln = null, join = null, tail = Promise.resolve();
  let epoch = null, seq = 0, attempt = 0, n = 0, helloTimer = null, again = null, unanswered = 0;
  let greeted = null;          // the line a hello has gone out on: one hello a line, until the computer leaves it
  const waiting = new Map();   // id → { done, timer }
  const setStatus = (s, detail) => { if (s !== status || detail) { status = s; onStatus?.(s, detail); } };
  const bx = box(unb64(key, 64) || new Uint8Array(0)).catch(() => null);
  const failAll = (why) => { for (const [id, w] of waiting) { clearTimeout(w.timer); w.done({ ok: false, code: 'offline', error: why }); waiting.delete(id); } };

  // one thing at a time, in order: the line counts its frames, and the pieces of one thing go together
  const say = (lineNow, sealer, obj) => (tail = tail.then(async () => {
    for (const p of pieces(obj)) {
      if (l !== lineNow || closed) return 'gone';
      const r = await lineNow.send({ k: 'far', dev, ...(await sealer.seal(p)) });
      if (r !== 'ok') return r;
    }
    return 'ok';
  }).catch(() => 'gone'));

  async function hello(lineNow) {
    if (greeted === lineNow) return;
    greeted = lineNow;
    const b = await bx;
    if (!b) { setStatus('unpaired'); return; }
    ln = line(b, UP, DOWN); join = joiner();
    clearTimeout(helloTimer);
    helloTimer = setTimeout(() => {
      if (l !== lineNow || closed || ln?.theirs) return;
      // twice unanswered while the computer is on the line: it keeps no key for this device
      if (++unanswered >= 2) { setStatus('unpaired'); close(); } else { lineNow.close(); down(); }
    }, helloMs);
    await say(lineNow, ln, { t: 'hello', me: ln.mine, after: seq, epoch });
  }
  async function onFrame(lineNow, f) {
    // the computer let go of this line (it says so once, in the clear): begin again, with a new hello
    if (l === lineNow && f.k === 'lost') { if (ln?.theirs) { lineNow.close(); down(); } return; }
    if (l !== lineNow || f.k !== 'far' || !ln) return;
    const got = join.take(await ln.open(f));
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
      // taken off at the computer: this device's key is thrown away there
      if (got.why === 'forgotten') { setStatus('unpaired'); close(); } else { lineNow.close(); down(); }
    } else if (got.t === 'reply') {
      const w = waiting.get(got.id);
      if (w) { waiting.delete(got.id); clearTimeout(w.timer); w.done(got.result && typeof got.result === 'object' ? got.result : { ok: false, error: 'No answer.' }); }
    }
  }
  function down(why = null) {
    if (closed) return;
    clearTimeout(helloTimer);
    l = null; ln = null;
    failAll('The line to your computer dropped.');
    if (why === 'none' || why === 'off') { setStatus('unpaired'); close(); return; }   // the computer was taken off the account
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
  function close() { if (closed) return; closed = true; clearTimeout(helloTimer); clearTimeout(again); l?.close(); l = null; failAll('Closed.'); }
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
