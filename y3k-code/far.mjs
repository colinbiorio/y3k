// FAR — kode, from another device: this computer's half (0.3.56; the site's half is far.mjs in its root).
//
// Colin, 23 Dec 2026: "i can leave my laptop running from home, and if you run
// into a question that you deem askable ... i can respond from anywhere. i can
// also check in while i'm out and see how things are going ... from mobile,
// opening the kode screen serves as a remote ... basically everything that i
// could do from my laptop, except the work is still just running on my laptop
// and my phone is just showing the work."
//
// THE SECOND PLACE y3kode SPEAKS TO THE SITE BY ITSELF (CODE.md, line 2; the
// first is hours.mjs). With the person's yes on this computer it holds one line
// open to the site, and the site carries frames between it and the person's own
// signed-in page on another device. What goes over it is sealed with a key the
// site is never given (far-box.mjs), made between this computer and that
// device.
//
// A DEVICE IS PAIRED BY THE PERSON, IN y3kode's OWN QUESTION. The page that
// shows kode is served by the site, so nothing the page says can be the
// person's yes to a new device (a second reader, 24 Dec 2026: a page that
// typed the digits in could have paired a device of the site's own). The
// device and this computer each make the six digits; the device shows its own;
// y3kode shows this computer's in the question it asks here, on the computer,
// and the person allows it only if they are the same. One device may ask for
// each pressing of "pair a device": whoever carries the frames gets one chance
// in a million, once, not as many as it can send.
//
// WHAT A FAR DEVICE MAY ASK is a list, and short (FAR_CMDS): to read the
// conversations of the account that turned this on, to say a line in one, to
// answer its cards for that once, to stop it, to pick it up again. What it says
// to a coder the coder does, on this computer, as when the person sits at it:
// that is what the door is for, and the question that opens it says so. Never a
// key, a sign-in, an install, a new folder, a line in a shell of its own, the
// presence's hands, the orb's hands on this computer, an update, or this door
// itself: those are asked for at the computer. Each thing asked is written in
// the activity record as come from afar.
//
// A LINE IS IN ORDER, WHOLE AND NOW. Frames are counted and none may be
// missing; each end says something every little while, and an end that has
// heard nothing for a minute lets the line go. So a frame the carrier held back
// is not taken later, and one it dropped is missed at once.
//
// NOTHING GOES WHEN NOBODY IS THERE. The line to the site is held; a frame is
// sent only to a device that is on it, has the key, and has asked.

import { events as sseEvents } from './hours.mjs';
import { half, keptTo, agree, whoOf, box, line, pieces, joiner, b64, unb64, UP, DOWN, PUB_BYTES, NONCE_BYTES } from './far-box.mjs';

export const PAIR_OPEN_MS = 10 * 60_000;   // "pair a device", once pressed at the computer, stays open this long
export const MAX_DEVICES = 5;              // far devices one computer keeps a key for
export const MAX_LINES = 8;                // lines held at once, all devices together
export const MAX_LINES_EACH = 3;           // ...and by one device
export const BATCH_MS = 150;               // what happens here is sent in small batches, this far apart
export const BACKLOG_MAX = 2_000_000;      // a device that fell further behind than this reads the conversation again instead
export const CMD_MAX = 2_000_000;          // the longest thing a far device may ask, pieces together
export const TICK_MS = 20_000;             // a line with nothing to say says so this often
export const QUIET_MS = 70_000;            // a line nothing has come on for this long is let go
export const WAITING_MAX = 4000;           // frames waiting to go to the site; past it, the line with the most is let go
const RETRY_MS = [1000, 2000, 5000, 15_000, 30_000, 60_000];
const TOKEN = /^y3kf_[A-Za-z0-9_-]{43}$/, ID = /^[A-Za-z0-9_-]{12}$/, DEV = /^[A-Za-z0-9_-]{22}$/;
const clean = (s, n = 40) => String(s ?? '').replace(/[^\x20-\x7e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// What a far device may ask (the rest answers `code: 'far'`): to read, and to steer a conversation.
export const FAR_CMDS = new Set([
  'engine.hello', 'provider.list', 'provider.refresh', 'models.list', 'workspace.recent', 'workspace.open', 'workspace.files', 'git.status', 'git.diff',
  'session.list', 'session.load', 'session.contextUsage', 'session.limits', 'wake.status', 'burn.status', 'mcp.list', 'hours.status',
  'session.start', 'session.send', 'session.interrupt', 'session.stop', 'session.setMode', 'session.setModel', 'session.setEffort', 'session.resume', 'session.rename',
  'permission.answer', 'question.answer', 'keep.set', 'wake.set', 'wake.arm', 'wake.cancel', 'self.claim', 'self.done',
]);
// (Not on it, though a page asks them: compact.set, a setting of the whole computer's; orb.done, which names no
// conversation, so it could answer the hands' or another account's.)
// what happens here that a far device is not told: this door's own state, the vendor's raw stream, and the
// questions y3kode asks at the computer (they name no account, and one may be another's: a line of its shell, a folder)
const NOT_SENT = new Set(['far.changed', 'raw', 'consent.pending', 'consent.resolved']);
export const FAR_REFUSED = { ok: false, code: 'far', error: 'That is asked for at the computer, not from another device.' };

// handle(cmd, ctx), since(after), subscribe(fn), epoch(), seq(): the engine's own. allow(cmd): the engine's last look
// at one that is on the list (engine.mjs farAllows). hide(e): an event a far device is not sent (the presence's hands).
export function createFar({ store, ask, audit = { write() {} }, emit = () => {}, notice = () => {}, sites = [], handle, since, subscribe, epoch, seq, ownerHash, ownerOf,
  allow = () => true, hide = () => false, version = '', fetchFn = globalThis.fetch, now = Date.now, retryMs = RETRY_MS, batchMs = BATCH_MS, pairOpenMs = PAIR_OPEN_MS,
  tickMs = TICK_MS, quietMs = QUIET_MS, pieceMax = undefined }) {
  const conf = () => { const c = store.config().far; return c && typeof c === 'object' ? c : {}; };
  const token = () => store.secrets().far || null;
  const keys = () => { try { const k = JSON.parse(store.secrets()['far.keys'] || '{}'); return k && typeof k === 'object' ? k : {}; } catch { return {}; } };
  const devices = () => (Array.isArray(conf().devices) ? conf().devices.filter((d) => d && DEV.test(d.id) && keys()[d.id]) : []);
  const on = () => conf().on === true && !!token();
  let online = false;            // the line to the site is up
  let ac = null, running = false, disposed = false, attempt = 0, retry = null, wake = null;
  // the wait between two tries, and the way to cut it short (turned on again, turned off, going down)
  const nap = (ms) => new Promise((res) => { wake = res; retry = setTimeout(res, ms); retry.unref?.(); });
  const stir = () => { clearTimeout(retry); const w = wake; wake = null; w?.(); };
  let pairing = null;            // { until, used, asking: null | { cid, dev, name, who, commit, mine, key?, digits?, stop? } }
  const conns = new Map();       // cid → { dev, ln, join, last, unsub, batch, timer, bytes, tail, heard, said, born, dead }
  const told = new Set();        // lines told once, in the clear, that there is nothing for them here (so they begin again, or stop)
  const out = [];                // frames waiting to go to the site, in order
  let sending = false;
  let beat = null;               // the one clock of every line here

  const status = () => ({
    on: on(), site: conf().site || null, name: conf().name || null, eid: conf().eid || null, online: on() && online,
    devices: devices().map((d) => ({ id: d.id, name: d.name, added: d.added, here: [...conns.values()].some((c) => c.dev === d.id && c.ln?.theirs && !c.dead) })),
    pairing: pairing && now() < pairing.until ? { until: pairing.until, asking: pairing.asking?.digits ? { name: pairing.asking.name } : null } : null,
  });
  const changed = () => { try { emit({ type: 'far.changed', ...status() }); } catch { /* a page's trouble */ } };
  const tellOnce = (cid, frame) => { if (told.has(cid)) return; if (told.size > 400) told.clear(); told.add(cid); post(cid, frame); };

  // --- to the site, one frame after another -----------------------------------------------------------------------
  async function pump() {
    if (sending) return;
    sending = true;
    try {
      while (out.length && on() && !disposed) {
        const { cid, frame } = out.shift();
        const c = conns.get(cid);
        if (c) c.bytes = Math.max(0, c.bytes - (frame.c?.length || 0));
        let r = null;
        try {
          r = await fetchFn(`${conf().site}/api/far/computer`, { method: 'POST', headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' }, body: JSON.stringify({ to: cid, frame }) });
        } catch { r = null; }
        // the device is no longer on the line (or the line is down): what was meant for it is let go; it asks again
        if (!r || r.status === 404 || r.status === 413) dropConn(cid);
        else if (r.status === 429) { out.unshift({ cid, frame }); await new Promise((res) => setTimeout(res, 1000)); }
      }
    } finally { sending = false; }
  }
  function post(cid, frame) {
    out.push({ cid, frame });
    // more waiting than a line should ever have: the one with the most is let go (it begins again when it can read)
    if (out.length > WAITING_MAX) {
      const n = new Map();
      for (const o of out) n.set(o.cid, (n.get(o.cid) || 0) + 1);
      const worst = [...n].sort((a, b) => b[1] - a[1])[0][0];
      if (conns.has(worst)) dropConn(worst); else for (let i = out.length - 1; i >= 0; i--) if (out[i].cid === worst) out.splice(i, 1);
    }
    pump();
  }
  // One thing at a time on a line: its frames are counted, and the pieces of one thing go together. (Two answers
  // sealed at once could reach the site the other way round, and the second would be taken for a frame out of turn.)
  function say(c, cid, obj) {
    c.tail = c.tail.then(async () => {
      if (conns.get(cid) !== c) return;
      for (const p of pieces(obj, pieceMax)) {
        const f = await c.ln.seal(p);
        c.bytes += f.c.length;
        c.said = now();
        post(cid, { k: 'far', ...f });
      }
      // a device that reads slower than this computer writes is let go, and reads again when it is back
      if (c.bytes > 24_000_000) dropConn(cid, true);
    }).catch(() => {});
    return c.tail;
  }
  // `tell`: the device is told, in the clear, that this line is gone here, so it begins another now and not at a timeout
  function dropConn(cid, tell = false) {
    const c = conns.get(cid);
    if (!c) return;
    conns.delete(cid);
    c.dead = true;
    c.unsub?.(); clearTimeout(c.timer);
    for (let i = out.length - 1; i >= 0; i--) if (out[i].cid === cid) out.splice(i, 1);
    if (tell) tellOnce(cid, { k: 'lost' });
    if (!conns.size) { clearInterval(beat); beat = null; }
    changed();
  }
  // every line says something each little while, and one nothing has come on for a minute is let go: a frame the
  // carrier held back is not taken later
  function pulse() {
    const t = now();
    for (const [cid, c] of [...conns]) {
      if (t - c.heard > quietMs) dropConn(cid, true);
      else if (t - c.said >= tickMs) say(c, cid, { t: 'tick' });
    }
  }

  // --- a device on the line ----------------------------------------------------------------------------------------
  const mineH = () => ownerHash(conf().owner);
  // (an event of another account's conversation is not sent: as the local door, http.mjs; nor one the engine hides)
  const theirs = (e) => { const h = e.sid ? ownerOf(e.sid) : (e.ownerH || null); return !!h && h !== mineH(); };
  function flush(cid) {
    const c = conns.get(cid);
    if (!c || !c.batch.length) return;
    const batch = c.batch; c.batch = [];
    say(c, cid, { t: 'events', events: batch });
  }
  function watch(cid, c, hello) {
    const after = Number.isInteger(hello.after) && hello.after > 0 ? hello.after : 0;
    let backlog = after > 0 && hello.epoch === epoch() ? since(after) : null;
    if (backlog && JSON.stringify(backlog).length > BACKLOG_MAX) backlog = null;
    c.last = after;
    // a device new to this engine, or too far behind: it starts from now, and reads what it shows from the files
    if (backlog === null) { c.last = seq(); say(c, cid, { t: 'reset', epoch: epoch(), seq: c.last }); backlog = []; }
    const take = (e) => {
      if (e.seq <= c.last) return;
      c.last = e.seq;
      let skip = NOT_SENT.has(e.type) || theirs(e);
      if (!skip) { try { skip = hide(e) === true; } catch { skip = true; } }
      if (skip) return;
      c.batch.push(e);
      if (!c.timer) c.timer = setTimeout(() => { c.timer = null; flush(cid); }, batchMs);
    };
    for (const e of backlog) take(e);
    c.unsub = subscribe(take);
  }
  async function onFar(cid, frame) {
    const dev = frame.dev;
    let c = conns.get(cid);
    if (!c) {
      // its first frame names the device, and is opened with that device's key: one this computer keeps no key for is
      // not answered at all
      const k = typeof dev === 'string' && DEV.test(dev) && devices().some((d) => d.id === dev) ? unb64(keys()[dev], 64) : null;
      if (!k) return;
      const ln = line(await box(k), DOWN, UP);
      const hello = await ln.open(frame, { first: true });
      if (!hello || hello.t !== 'hello' || !ln.meet(hello.me)) {
        // a device this computer knows, going on with a line it let go of (it read too slowly, or was quiet too long):
        // told once, in the clear, to begin again. Said by anyone else it would only make the device say hello again.
        tellOnce(cid, { k: 'lost' });
        return;
      }
      if (conns.has(cid)) return;   // (two firsts at once: the one that got here is the line)
      // so many lines and no more: the oldest of this device's, or of all, makes room
      const mine = [...conns].filter(([, x]) => x.dev === dev);
      if (mine.length >= MAX_LINES_EACH) dropConn(mine.sort((a, b) => a[1].born - b[1].born)[0][0], true);
      if (conns.size >= MAX_LINES) dropConn([...conns].sort((a, b) => a[1].born - b[1].born)[0][0], true);
      const t = now();
      c = { dev, ln, join: joiner(CMD_MAX), last: 0, unsub: null, batch: [], timer: null, bytes: 0, tail: Promise.resolve(), heard: t, said: t, born: t, dead: false };
      conns.set(cid, c);
      if (!beat) { beat = setInterval(pulse, Math.max(20, Math.min(tickMs, quietMs) / 2)); beat.unref?.(); }
      audit.write('far.here', { device: dev });
      say(c, cid, { t: 'welcome', me: ln.mine, epoch: epoch(), seq: seq(), version });
      watch(cid, c, hello);
      changed();
      return;
    }
    if (c.dead) return;
    const opened = await c.ln.open(frame);
    // one that came too soon: a frame before it was held back or dropped on the way. The line ends here.
    if (opened === false) { dropConn(cid, true); return; }
    if (!opened) return;
    c.heard = now();
    const got = c.join.take(opened);
    if (got === false) { dropConn(cid, true); return; }
    if (!got) return;
    if (got.t === 'cmd' && (Number.isInteger(got.id) || typeof got.id === 'string')) {
      const cmd = got.cmd;
      let fine = false;
      try { fine = !!cmd && typeof cmd === 'object' && !Array.isArray(cmd) && FAR_CMDS.has(cmd.cmd) && allow(cmd) === true; } catch { fine = false; }
      if (!fine) {
        audit.write('far.refused', { cmd: clean(cmd?.cmd, 40), device: c.dev });
        say(c, cid, { t: 'reply', id: got.id, result: FAR_REFUSED });
        return;
      }
      // (not waited for here: a slow one does not hold up the frames behind it. Whose conversations: the account
      // that turned this on, whatever the frame says.)
      Promise.resolve().then(() => handle({ ...cmd, owner: conf().owner }, { via: 'far', device: c.dev }))
        .catch(() => ({ ok: false, error: 'Something went wrong in the engine.' }))
        .then((result) => { if (conns.get(cid) === c) say(c, cid, { t: 'reply', id: got.id, result }); });
    } else if (got.t === 'bye') dropConn(cid);
  }

  // --- pairing: the person is at the computer, and pressed "pair a device" -----------------------------------------
  const endPairing = (why = null) => {
    const a = pairing?.asking;
    pairing = null;
    try { a?.stop?.(); } catch { /* already answered */ }
    if (a && why) post(a.cid, { k: 'pair', step: 0, why });
  };
  async function onPair(cid, f) {
    const no = (why) => tellOnce(cid, { k: 'pair', step: 0, why });
    if (!pairing || now() >= pairing.until) { if (pairing) { endPairing(); changed(); } return no('closed'); }
    if (f.step === 1) {
      // ONE DEVICE A PRESSING: the first to ask is the one. A second asker, or the same one asking again, is told the
      // door is closed, so whoever carries the frames cannot try the digits again and again with halves of its own.
      if (pairing.used) return no('closed');
      if (devices().length >= MAX_DEVICES) return no('full');
      const name = typeof f.name === 'string' ? f.name : null;
      if (!DEV.test(String(f.dev)) || name === null || name.length > 60 || typeof f.commit !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(f.commit)) return no('bad');
      pairing.used = true;
      const pressed = pairing;
      const mine = await half();
      if (pairing !== pressed || pressed.asking) return;   // (pressed again, or stopped, meanwhile: that pressing is not this one)
      // (who it says it is goes into the digits as it was sent; what the person is shown of it is plain letters)
      pairing.asking = { cid, dev: f.dev, name: clean(name, 30) || 'A device', who: whoOf(f.dev, name), commit: f.commit, mine };
      return post(cid, { k: 'pair', step: 2, pub: b64(mine.pub), nonce: b64(mine.nonce) });
    }
    const a = pairing.asking;
    if (f.step === 3 && a && a.cid === cid && !a.digits && !a.revealed) {
      a.revealed = true;   // (its half is shown once)
      const pub = unb64(f.pub, PUB_BYTES), nonce = unb64(f.nonce, NONCE_BYTES);
      const made = pub && nonce && pub.length === PUB_BYTES && nonce.length === NONCE_BYTES && (await keptTo(a.commit, pub, nonce, a.who))
        ? await agree(a.mine.priv, pub, { pub, nonce }, { pub: a.mine.pub, nonce: a.mine.nonce }, a.who) : null;
      if (pairing?.asking !== a) return;
      if (!made) { endPairing('bad'); changed(); return; }
      a.key = made.key; a.digits = made.digits;
      changed();
      confirm(a);   // (not waited for: the person takes their time, and the line goes on)
    }
  }
  // THE PERSON'S YES, IN y3kode's OWN QUESTION, AT THE COMPUTER. They are shown the six digits this computer made,
  // and allow the device only if the one in their hand shows the same.
  async function confirm(a) {
    const stop = new AbortController();
    a.stop = () => stop.abort();
    const over = setTimeout(() => stop.abort(), Math.max(0, pairing.until - now()));
    over.unref?.();
    let yes = false;
    try { yes = (await ask('far.pair', { name: a.name, digits: a.digits }, { signal: stop.signal })) === true; } catch { yes = false; }
    clearTimeout(over);
    if (pairing?.asking !== a || disposed || !on()) return;   // stopped, or the pressing ran out, meanwhile
    pairing = null;
    if (!yes) {
      post(a.cid, { k: 'pair', step: 0, why: 'declined' });
      audit.write('far.pair', { ok: false, name: a.name });
      changed();
      return;
    }
    const kept = devices().filter((d) => d.id !== a.dev);
    store.setSecret('far.keys', JSON.stringify({ ...Object.fromEntries(kept.map((d) => [d.id, keys()[d.id]])), [a.dev]: b64(a.key) }));
    store.setConfig({ far: { ...conf(), devices: [...kept.map((d) => ({ id: d.id, name: d.name, added: d.added })), { id: a.dev, name: a.name, added: now() }] } });
    audit.write('far.pair', { ok: true, device: a.dev, name: a.name });
    // said to the device under the key they now share: a "paired" from anyone else does not open
    const proof = await (await box(a.key)).seal(DOWN, { t: 'paired', dev: a.dev });
    post(a.cid, { k: 'pair', step: 4, ...proof });
    changed();
  }

  // --- the line to the site ----------------------------------------------------------------------------------------
  async function run() {
    if (running || disposed) return;
    running = true;
    try {
      while (on() && !disposed) {
        ac = new AbortController();
        let ended = null;
        try {
          const r = await fetchFn(`${conf().site}/api/far/computer`, { headers: { authorization: `Bearer ${token()}`, accept: 'text/event-stream' }, signal: ac.signal });
          // the key opens nothing any more: it was turned off from the site
          if (r.status === 401 || r.status === 403) { ended = 'off'; }
          else if (!r.ok || !r.body) throw new Error(String(r.status));
          else {
            online = true; attempt = 0; changed();
            for await (const ev of sseEvents(r.body)) {
              if (!on() || disposed) break;
              let d = null;
              try { d = JSON.parse(ev.data); } catch { continue; }
              if (ev.type === 'in' && ID.test(String(d?.cid)) && d.frame && typeof d.frame === 'object') {
                const f = d.frame;
                // (one at a time, in the order they came: a line counts its frames)
                try { if (f.k === 'pair') await onPair(d.cid, f); else if (f.k === 'far') await onFar(d.cid, f); } catch { /* a frame that is not one */ }
              } else if (ev.type === 'gone' && typeof d?.cid === 'string') {
                dropConn(d.cid); told.delete(d.cid);
                // the device that was asking left: this pressing is over (it is pressed again for another try)
                if (pairing?.asking?.cid === d.cid) { endPairing(); changed(); }
              } else if (ev.type === 'end') { ended = d?.why === 'off' ? 'off' : 'again'; break; }
            }
          }
        } catch { /* dropped: again, below */ }
        online = false;
        for (const cid of [...conns.keys()]) dropConn(cid);
        if (pairing) endPairing();
        if (ended === 'off') {
          if (on()) { forget(); notice('Reaching kode from another device was turned off for this computer.', 'info', 'far'); }
          break;
        }
        changed();
        if (!on() || disposed) break;
        await nap(retryMs[Math.min(attempt++, retryMs.length - 1)]);
      }
    } finally { running = false; online = false; }
  }
  function forget() {
    if (token()) store.setSecret('far', null);
    if (store.secrets()['far.keys']) store.setSecret('far.keys', null);
    if (conf().on || conf().devices?.length) { store.setConfig({ far: { on: false } }); audit.write('far.off', {}); }
    endPairing();
    for (const cid of [...conns.keys()]) dropConn(cid);
    out.length = 0;
    ac?.abort(); stir();
    changed();
  }

  return {
    status,
    // On: the key the person's page was given by the site, for this computer. Asked here, on the computer.
    async set({ token: t, site, eid, name, owner }) {
      if (!TOKEN.test(String(t || '')) || !sites.includes(site) || !ID.test(String(eid || ''))) return { ok: false, error: 'That is not something this y3kode can turn on.' };
      if (!(await ask('far.on', { site, name: clean(name) || 'this computer' }))) return { ok: false, code: 'declined', error: 'Not allowed on the computer.' };
      // (a computer named again starts with no devices: the old keys were for the old name)
      store.setSecret('far', t);
      store.setSecret('far.keys', null);
      // (whose conversations a far device reaches: the account of the page that turned this on. A page that is
      // nobody's turns it on for the conversations that are nobody's, and no others.)
      store.setConfig({ far: { on: true, site, eid, name: clean(name) || 'this computer', owner: ownerHash(owner) ? owner : null, devices: [] } });
      audit.write('far.on', { site });
      attempt = 0; ac?.abort(); stir();
      run();
      changed();
      return { ok: true, ...status() };
    },
    off() { forget(); return { ok: true, ...status() }; },
    // "pair a device", pressed at the computer: ONE device may ask, for the next ten minutes. Pressed again, or
    // stopped, whatever was under way is over, and its question here is taken back.
    pairing({ open }) {
      if (!on()) return { ok: false, error: 'Turn it on first.' };
      if (open === true && devices().length >= MAX_DEVICES) return { ok: false, code: 'full', error: `This computer keeps ${MAX_DEVICES} devices at most. Take one off first.` };
      endPairing(open === true ? 'closed' : 'declined');
      pairing = open === true ? { until: now() + pairOpenMs, used: false, asking: null } : null;
      changed();
      return { ok: true, ...status() };
    },
    // one device's key is thrown away: it reaches nothing here again until it is paired anew
    forget({ device }) {
      if (!devices().some((d) => d.id === device)) return { ok: false, error: 'No such device.' };
      const kept = devices().filter((d) => d.id !== device);
      // its lines take nothing more from now, and are told why under the key it is about to lose
      const lines = [...conns].filter(([, c]) => c.dev === device);
      for (const [, c] of lines) c.dead = true;
      store.setSecret('far.keys', JSON.stringify(Object.fromEntries(kept.map((d) => [d.id, keys()[d.id]]))));
      store.setConfig({ far: { ...conf(), devices: kept.map((d) => ({ id: d.id, name: d.name, added: d.added })) } });
      for (const [cid, c] of lines) say(c, cid, { t: 'bye', why: 'forgotten' }).then(() => dropConn(cid));
      audit.write('far.forget', { device });
      changed();
      return { ok: true, ...status() };
    },
    // the engine came up: a door left on is opened again
    init() { if (on()) run(); },
    dispose() { disposed = true; endPairing(); ac?.abort(); stir(); for (const cid of [...conns.keys()]) dropConn(cid); },
  };
}
