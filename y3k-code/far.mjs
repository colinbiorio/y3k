// FAR — kode, from another device: this computer's half (0.3.53; the site's half is far.mjs in its root).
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
// site never has (far-box.mjs), made between this computer and that device
// while the person sat here and typed in six digits the device showed.
//
// WHAT A FAR DEVICE MAY ASK is a list, and short (FAR_CMDS): to read the
// conversations of the account that turned this on, to say a line in one, to
// answer its cards, to stop it, to pick it up again. Never a key, a sign-in, an
// install, a new folder, a line in a shell, the orb's hands on this computer,
// an update, or this door itself: those are asked for at the computer. Each is
// written in the activity record as come from afar.
//
// NOTHING GOES WHEN NOBODY IS THERE. The line to the site is held; a frame is
// sent only to a device that is on it, has the key, and has asked.

import { events as sseEvents } from './hours.mjs';
import { half, keptTo, agree, digitsMatch, box, line, pieces, joiner, b64, unb64, UP, DOWN, PUB_BYTES, NONCE_BYTES } from './far-box.mjs';

export const PAIR_OPEN_MS = 10 * 60_000;   // "pair a device", once pressed at the computer, stays open this long
export const MAX_DEVICES = 5;              // far devices one computer keeps a key for
export const BATCH_MS = 150;               // what happens here is sent in small batches, this far apart
export const BACKLOG_MAX = 2_000_000;      // a device that fell further behind than this reads the conversation again instead
export const CMD_MAX = 2_000_000;          // the longest thing a far device may ask, pieces together
const RETRY_MS = [1000, 2000, 5000, 15_000, 30_000, 60_000];
const TOKEN = /^y3kf_[A-Za-z0-9_-]{43}$/, ID = /^[A-Za-z0-9_-]{12}$/, DEV = /^[A-Za-z0-9_-]{22}$/;
const clean = (s, n = 40) => String(s ?? '').replace(/[^\x20-\x7e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// What a far device may ask (the rest answers `code: 'far'`). Reading, and steering a conversation.
export const FAR_CMDS = new Set([
  'engine.hello', 'provider.list', 'provider.refresh', 'models.list', 'workspace.recent', 'workspace.open', 'workspace.files', 'git.status', 'git.diff',
  'session.list', 'session.load', 'session.contextUsage', 'session.limits', 'session.toolOutput', 'agents.list', 'wake.status', 'burn.status', 'mcp.list', 'audit.tail',
  'hours.status',
  'session.start', 'session.send', 'session.interrupt', 'session.stop', 'session.setMode', 'session.setModel', 'session.setEffort', 'session.resume', 'session.rename',
  'permission.answer', 'question.answer', 'keep.set', 'wake.set', 'wake.arm', 'wake.cancel', 'compact.set', 'orb.done', 'self.claim', 'self.done',
]);
// what happens here that a far device is not told: this door's own state, and the vendor's raw stream
const NOT_SENT = new Set(['far.changed', 'raw']);
const REFUSED = { ok: false, code: 'far', error: 'That is asked for at the computer, not from another device.' };

// handle(cmd, ctx), since(after), subscribe(fn), epoch(), seq(): the engine's own. allow(cmd): a last look at one that
// is on the list (workspace.open only of a folder already trusted: a new one is trusted at the computer).
export function createFar({ store, ask, audit = { write() {} }, emit = () => {}, notice = () => {}, sites = [], handle, since, subscribe, epoch, seq, ownerHash, ownerOf,
  allow = () => true, version = '', fetchFn = globalThis.fetch, now = Date.now, retryMs = RETRY_MS, batchMs = BATCH_MS, pairOpenMs = PAIR_OPEN_MS, pieceMax = undefined }) {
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
  let pairing = null;            // { until, asking: null | { cid, dev, name, commit, mine, key?, digits? } }
  const conns = new Map();       // cid → { dev, ln, join, last, unsub, batch, timer, bytes }
  const lost = new Set();        // lines told once that this computer no longer has them (so the device begins again)
  const out = [];                // frames waiting to go to the site, in order
  let sending = false;

  const status = () => ({
    on: on(), site: conf().site || null, name: conf().name || null, eid: conf().eid || null, online: on() && online,
    devices: devices().map((d) => ({ id: d.id, name: d.name, added: d.added, here: [...conns.values()].some((c) => c.dev === d.id && c.ln?.theirs) })),
    pairing: pairing && now() < pairing.until ? { until: pairing.until, asking: pairing.asking?.digits ? { name: pairing.asking.name } : null } : null,
  });
  const changed = () => { try { emit({ type: 'far.changed', ...status() }); } catch { /* a page's trouble */ } };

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
  const post = (cid, frame) => { out.push({ cid, frame }); pump(); };
  // One thing at a time on a line: its frames are counted, and the pieces of one thing go together. (Two answers
  // sealed at once could reach the site the other way round, and the second would be taken for a frame played again.)
  function say(c, cid, obj) {
    c.tail = c.tail.then(async () => {
      if (conns.get(cid) !== c) return;
      for (const p of pieces(obj, pieceMax)) {
        const f = await c.ln.seal(p);
        c.bytes += f.c.length;
        post(cid, { k: 'far', ...f });
      }
      // a device that reads slower than this computer writes is let go, and reads again when it is back
      if (c.bytes > 24_000_000) dropConn(cid);
    }).catch(() => {});
    return c.tail;
  }
  function dropConn(cid) {
    const c = conns.get(cid);
    if (!c) return;
    conns.delete(cid);
    c.unsub?.(); clearTimeout(c.timer);
    for (let i = out.length - 1; i >= 0; i--) if (out[i].cid === cid) out.splice(i, 1);
    changed();
  }

  // --- a device on the line ----------------------------------------------------------------------------------------
  const mineH = () => ownerHash(conf().owner);
  // (an event of another account's conversation is not sent: as the local door, http.mjs)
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
      if (NOT_SENT.has(e.type) || theirs(e)) return;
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
        // a device this computer knows, going on with a line it let go of (it read too slowly, or was dropped): told
        // once, in the clear, to begin again. Said by anyone else it would only make the device say hello again.
        if (!lost.has(cid)) { if (lost.size > 200) lost.clear(); lost.add(cid); post(cid, { k: 'lost' }); }
        return;
      }
      if (conns.has(cid)) return;   // (two firsts at once: the one that got here is the line)
      c = { dev, ln, join: joiner(CMD_MAX), last: 0, unsub: null, batch: [], timer: null, bytes: 0, tail: Promise.resolve() };
      conns.set(cid, c);
      audit.write('far.here', { device: dev });
      say(c, cid, { t: 'welcome', me: ln.mine, epoch: epoch(), seq: seq(), version });
      watch(cid, c, hello);
      changed();
      return;
    }
    const got = c.join.take(await c.ln.open(frame));
    if (got === false) { dropConn(cid); return; }
    if (!got) return;
    if (got.t === 'cmd' && (Number.isInteger(got.id) || typeof got.id === 'string')) {
      const cmd = got.cmd;
      if (!cmd || typeof cmd !== 'object' || Array.isArray(cmd) || !FAR_CMDS.has(cmd.cmd) || !allow(cmd)) {
        audit.write('far.refused', { cmd: clean(cmd?.cmd, 40), device: c.dev });
        say(c, cid, { t: 'reply', id: got.id, result: REFUSED });
        return;
      }
      // (not waited for here: a slow one does not hold up the frames behind it. Whose conversations: the account
      // that turned this on, whatever the frame says.)
      Promise.resolve().then(() => handle({ ...cmd, owner: conf().owner }, { via: 'far', device: c.dev }))
        .catch(() => ({ ok: false, error: 'Something went wrong in the engine.' }))
        .then((result) => { if (conns.get(cid) === c) say(c, cid, { t: 'reply', id: got.id, result }); });
    } else if (got.t === 'bye') dropConn(cid);
  }

  // --- pairing: the person is at the computer, and typed "pair a device" -------------------------------------------
  async function onPair(cid, f) {
    const no = (why) => post(cid, { k: 'pair', step: 0, why });
    if (!pairing || now() >= pairing.until) { pairing = null; return no('closed'); }
    if (f.step === 1) {
      if (devices().length >= MAX_DEVICES) return no('full');
      if (!DEV.test(String(f.dev)) || typeof f.commit !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(f.commit)) return no('bad');
      const mine = await half();
      // (a newer asker takes the older one's place: the number the person types is the one on the device in their hand)
      pairing.asking = { cid, dev: f.dev, name: clean(f.name, 30) || 'A device', commit: f.commit, mine };
      return post(cid, { k: 'pair', step: 2, pub: b64(mine.pub), nonce: b64(mine.nonce) });
    }
    const a = pairing.asking;
    if (f.step === 3 && a && a.cid === cid && !a.digits) {
      const pub = unb64(f.pub, PUB_BYTES), nonce = unb64(f.nonce, NONCE_BYTES);
      const made = pub && nonce && pub.length === PUB_BYTES && nonce.length === NONCE_BYTES && (await keptTo(a.commit, pub, nonce))
        ? await agree(a.mine.priv, pub, { pub, nonce }, { pub: a.mine.pub, nonce: a.mine.nonce }) : null;
      if (pairing?.asking !== a) return;
      if (!made) { pairing.asking = null; return no('bad'); }
      a.key = made.key; a.digits = made.digits;
      changed();   // the page here now asks for the number
    }
  }
  // the six digits the device shows, typed at the computer. One try: a wrong number ends this pairing.
  function pair({ digits }) {
    const a = pairing && now() < pairing.until ? pairing.asking : null;
    if (!a?.digits) return { ok: false, code: 'none', error: 'No device is asking right now. Start on the device first.' };
    pairing = null;
    if (!digitsMatch(digits, a.digits)) {
      post(a.cid, { k: 'pair', step: 0, why: 'wrong' });
      audit.write('far.pair', { ok: false });
      changed();
      return { ok: false, code: 'wrong', error: 'That is not the number the device shows. Start again on the device.' };
    }
    const kept = devices().filter((d) => d.id !== a.dev);
    store.setSecret('far.keys', JSON.stringify({ ...Object.fromEntries(kept.map((d) => [d.id, keys()[d.id]])), [a.dev]: b64(a.key) }));
    store.setConfig({ far: { ...conf(), devices: [...kept.map((d) => ({ id: d.id, name: d.name, added: d.added })), { id: a.dev, name: a.name, added: now() }] } });
    audit.write('far.pair', { ok: true, device: a.dev, name: a.name });
    post(a.cid, { k: 'pair', step: 4 });
    changed();
    return { ok: true, device: { id: a.dev, name: a.name } };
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
                dropConn(d.cid); lost.delete(d.cid);
                if (pairing?.asking?.cid === d.cid) { pairing.asking = null; changed(); }
              } else if (ev.type === 'end') { ended = d?.why === 'off' ? 'off' : 'again'; break; }
            }
          }
        } catch { /* dropped: again, below */ }
        online = false;
        for (const cid of [...conns.keys()]) dropConn(cid);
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
    pairing = null;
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
    // "pair a device", pressed at the computer: a device may ask for the next ten minutes
    pairing({ open }) {
      if (!on()) return { ok: false, error: 'Turn it on first.' };
      if (open === true && devices().length >= MAX_DEVICES) return { ok: false, code: 'full', error: `This computer keeps ${MAX_DEVICES} devices at most. Take one off first.` };
      pairing = open === true ? { until: now() + pairOpenMs, asking: null } : null;
      changed();
      return { ok: true, ...status() };
    },
    pair,
    // one device's key is thrown away: it reaches nothing here again until it is paired anew
    forget({ device }) {
      if (!devices().some((d) => d.id === device)) return { ok: false, error: 'No such device.' };
      const kept = devices().filter((d) => d.id !== device);
      store.setSecret('far.keys', JSON.stringify(Object.fromEntries(kept.map((d) => [d.id, keys()[d.id]]))));
      store.setConfig({ far: { ...conf(), devices: kept.map((d) => ({ id: d.id, name: d.name, added: d.added })) } });
      // (told, under the key it is about to lose, so it says so there instead of waiting for answers that will not come)
      for (const [cid, c] of [...conns]) if (c.dev === device) say(c, cid, { t: 'bye', why: 'forgotten' }).then(() => dropConn(cid));
      audit.write('far.forget', { device });
      changed();
      return { ok: true, ...status() };
    },
    // the engine came up: a door left on is opened again
    init() { if (on()) run(); },
    dispose() { disposed = true; ac?.abort(); stir(); for (const cid of [...conns.keys()]) dropConn(cid); },
  };
}
