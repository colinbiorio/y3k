// How the y3kode screen reaches the engine on the person's own computer.
//
//  - In the y3k desktop app: the local bridge (window.y3kCode, from the preload),
//    no network at all.
//  - In a browser: the companion (`y3k-code`) on http://127.0.0.1:<port>, paired
//    once with a code the person sees on their computer (REACH.md §5).
//
// Either way the screen gets the same two things: `cmd(obj)` → a promise of the
// engine's answer, and a stream of numbered events that resumes where it left
// off after a drop. Nothing here ever talks to yearthreethousand.com.
// (One other file does, with the person's yes on their computer: far.js, kode
// from another device, whose frames the site carries and cannot read.)

export const PORTS = [47821, 47822, 47823, 47824, 47825, 47826, 47827, 47828, 47829, 47830];
const PAIR_KEY = 'y3k-code:pair';        // { port, token, by } — this browser's pairing, and the account that made it
const PENDING_KEY = 'y3k-code:pending';  // { port, code, at } — from the link the engine opened
export const PAIR_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;

// A pairing code made HERE, for the start command this page copies
// (`… --pair <CODE>`): running that command on the computer is the yes, so the
// page can pair the moment the engine answers — nothing to type, no y to press.
// 8 of 31 letters from the browser's CSPRNG; bytes of 248 and up are dropped so
// every letter is equally likely (256 is not a multiple of 31).
export function randomCode(bytes = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  let s = '';
  while (s.length < 8) for (const b of bytes(16)) if (b < 248 && s.length < 8) s += PAIR_ALPHABET[b % 31];
  return s;
}

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } },
  set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  sget(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch { return null; } },
  sset(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};

export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// The engine opens yearthreethousand.com/#y3k-code=<port>-<code>. A fragment is
// never sent to any server; this takes it out of the address bar at once so it
// is not left in history or a screenshot, and keeps it for the Code screen.
export function takePairingFromHash(loc = location, hist = history) {
  const m = /(?:^#|&)y3k-code=(\d{2,5})-([A-Za-z0-9]{8})(?:&|$)/.exec(loc.hash || '');
  if (!m) return null;
  try { hist.replaceState(null, '', loc.pathname + loc.search); } catch { /* ignore */ }
  const port = Number(m[1]);
  const code = cleanCode(m[2]);
  if (!(port > 1023 && port < 65536) || !CODE_RE.test(code)) return null;
  const p = { port, code, at: Date.now() };
  store.sset(PENDING_KEY, p);
  return p;
}

export function pendingPairing() {
  const p = store.sget(PENDING_KEY);
  if (!p || Date.now() - p.at > 5 * 60 * 1000) { store.sset(PENDING_KEY, null); return null; }
  return p;
}
export const clearPending = () => store.sset(PENDING_KEY, null);
// WHOSE PAIRING THIS IS. The pairing, and y3kode's one yes to thinking for a
// presence, belong to the computer, not to a y3k account: anyone who signs in
// on this browser reaches the same y3kode with it. So the account that made it
// is kept with it (`by`, its y3k id), and your presence thinks on the Claude
// plan behind it by default only for that account (own-brain.js mayDefault).
// kode itself uses the pairing as before, whoever is signed in. Each change is
// told to the page ('y3k:pairing'): a default that waited for one can start.
export const savedPairing = () => store.get(PAIR_KEY);
function savePairing(v) {
  store.set(PAIR_KEY, v);
  try { window.dispatchEvent(new Event('y3k:pairing')); } catch { /* no page (tests) */ }
}
export const forgetPairing = () => savePairing(null);
// The engine came back on another of the ten ports: same token, new port, and
// the same account it was made by (a new token is a new pairing: pair, below).
export const movePairing = (port, token) => {
  const was = savedPairing();
  savePairing({ port, token, ...(was?.token === token && was.by ? { by: was.by } : {}) });
};

const base = (port) => `http://127.0.0.1:${port}`;

// The engine's own page for answering what it asks (a companion started from a
// terminal): the site can open it, never script it — it is another origin, and
// it refuses to be framed. Opened by a click, in a window of its own.
export const approvalUrl = (port) => `${base(port)}/approve`;
export function openApproval(port) {
  try { return window.open(approvalUrl(port), 'y3k-approve'); } catch { return null; }
}

// Is an engine answering on this port? Only ever called after the person asks
// (a click), never on page load: probing localhost unasked is what trips the
// browser's local-network prompt for every visitor.
// With `token`, it also says whether that token is still paired there.
export async function probe(port, { timeoutMs = 1500, token = null } = {}) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const r = await fetch(`${base(port)}/v1/hello`, { signal: ac.signal, cache: 'no-store', credentials: 'omit', ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}) });
    const j = await r.json();
    return j?.name === 'y3k-code' ? { port, ...j } : null;
  } catch { return null; } finally { clearTimeout(t); }
}

// Every engine answering on the ten ports.
export async function scanPorts() {
  return (await Promise.all(PORTS.map((p) => probe(p)))).filter(Boolean);
}

export async function findEngine() {
  return (await scanPorts())[0] || null;
}

// The engine this browser is paired with, wherever it is now listening. The
// token goes only to ports that already answered as y3kode — never to
// whatever else might be listening on one of the ten.
//   { engine }         an engine knows this token: connect there
//   { refused: true }  an engine answered with the token and said "not paired"
//   {}                 nothing answered — or the answer with the token did not
//                      come back in time (1.5 s; a busy machine), which is no
//                      reason to throw a working pairing away
export async function findPaired(token) {
  if (!token) return {};
  let refused = false;
  for (const e of await scanPorts()) {
    const again = await probe(e.port, { token });
    if (again?.paired) return { engine: again };
    if (again?.paired === false) refused = true;
  }
  return refused ? { refused } : {};
}

// Trade the code for a token. The engine asks the person on their computer
// first, so this can wait as long as they take to answer. `by`: the y3k
// account signed in here, kept with the pairing (savedPairing, above).
export async function pair(port, code, { by = null } = {}) {
  const c = cleanCode(code);
  if (!CODE_RE.test(c)) return { error: 'The code is 8 letters and numbers.' };
  try {
    const r = await fetch(`${base(port)}/v1/pair`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: c }), credentials: 'omit', cache: 'no-store',
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.token) return { error: j.error || `The engine said no (${r.status}).`, status: r.status };
    savePairing({ port, token: j.token, ...(by ? { by: String(by) } : {}) });
    clearPending();
    return { ok: true, port, token: j.token };
  } catch {
    return { error: 'Could not reach y3kode on this computer. Is it running?' };
  }
}

// --- the companion ------------------------------------------------------------
export const RESYNC_GRACE_MS = 1200;
// `owner()`: this page's account tag (y3kode 0.3.26), so the engine sends it only its own account's conversations
export function createCompanion({ port, token, onEvent, onStatus, onReset, owner = () => null }) {
  const auth = { authorization: `Bearer ${token}` };
  let closed = false;
  let ac = null;
  let epoch = null;
  let seq = 0;
  let attempt = 0;
  let resyncing = false;   // dropped on purpose (resync): back at once, on a new socket
  let resyncTimer = null;  // the moment a stream has to name its engine (resync)
  let status = 'connecting';
  const setStatus = (s, detail) => { if (s !== status || detail) { status = s; onStatus?.(s, detail); } };

  async function cmd(obj) {
    try {
      const r = await fetch(`${base(port)}/v1/cmd`, {
        method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(obj), credentials: 'omit', cache: 'no-store',
      });
      if (r.status === 401) { setStatus('unpaired'); return { ok: false, error: 'This browser is no longer paired.', code: 'unpaired' }; }
      return await r.json();
    } catch {
      return { ok: false, error: 'y3kode on this computer is not answering.', code: 'offline' };
    }
  }

  // Server-sent events over fetch, so the token rides in a header instead of the URL.
  async function loop() {
    while (!closed) {
      ac = new AbortController();
      try {
        const q = new URLSearchParams({ after: String(seq) });
        if (epoch) q.set('epoch', epoch);
        const o = owner();
        if (o) q.set('owner', o);
        const r = await fetch(`${base(port)}/v1/events?${q}`, { headers: auth, signal: ac.signal, credentials: 'omit', cache: 'no-store' });
        if (r.status === 401) { setStatus('unpaired'); return; }
        if (!r.ok || !r.body) throw new Error(String(r.status));
        attempt = 0;
        resyncing = false;
        setStatus('connected');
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
            let ev = 'message';
            let data = '';
            for (const line of block.split('\n')) {
              if (line.startsWith('event: ')) ev = line.slice(7);
              else if (line.startsWith('data: ')) data += line.slice(6);
            }
            if (!data) continue;
            let obj;
            try { obj = JSON.parse(data); } catch { continue; }
            // `fresh`: the reset names another epoch than this stream had — a
            // new engine, not only a ring that rolled past (code-view.js: the
            // conversation that ended with the old engine goes on)
            if (ev === 'reset') { const fresh = !!epoch && obj.epoch !== epoch; epoch = obj.epoch; seq = obj.seq; onReset?.({ ...obj, fresh }); continue; }
            if (obj.epoch && obj.epoch !== epoch) epoch = obj.epoch;
            if (obj.seq <= seq) continue; // already seen
            seq = obj.seq;
            onEvent(obj);
          }
        }
      } catch { /* dropped — reconnect below */ }
      if (closed) return;
      setStatus('reconnecting');
      const quick = resyncing;
      resyncing = false;
      const wait = quick ? 50 : Math.min(10000, 400 * 2 ** attempt++);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  loop();

  // THE STREAM IS ONLY AS GOOD AS THE ENGINE BEHIND IT. When the engine is
  // replaced in place (an update: the old process hands the port to the new
  // one and stays as its parent), the browser could reopen the stream on a
  // keep-alive socket it still held to the old process — which went on
  // answering, with pings and nothing in them — while every command reached
  // the new engine (2026-11-01: the room went blind to the conversation it had
  // just continued, and offered the folders over it). A hello that names
  // another epoch than the stream hears says so (code-view.js doHello): this
  // drops the stream, and it comes back on a new socket, to whoever answers
  // the port now — with a reset, since its epoch is not theirs.
  //
  // `want` is the epoch the hello named. A stream says 'connected' at its
  // headers, before its first line, so one just opened on that very engine has
  // not named it yet: it is given a moment, and only a stream still naming
  // another engine after it is dropped.
  function resync(want) {
    if (closed || resyncing || resyncTimer || !ac || !want || epoch === want) return false;
    resyncTimer = setTimeout(() => {
      resyncTimer = null;
      if (closed || resyncing || !ac || epoch === want) return;
      resyncing = true;
      ac.abort();
    }, RESYNC_GRACE_MS);
    resyncTimer.unref?.();
    return true;
  }

  return {
    kind: 'companion', port, cmd, resync,
    // the stream again, now (the page has learned whose it is): it comes back at once, saying so
    reconnect() { if (closed || !ac) return false; resyncing = true; ac.abort(); return true; },
    // the epoch of the engine this stream hears (null until its first event)
    get epoch() { return epoch; },
    close() { closed = true; clearTimeout(resyncTimer); ac?.abort(); },
    get status() { return status; },
    async revoke() { try { await fetch(`${base(port)}/v1/revoke`, { method: 'POST', headers: auth, credentials: 'omit' }); } catch { /* offline */ } forgetPairing(); },
  };
}

// --- the desktop app's local bridge -------------------------------------------
export function createDesktop({ onEvent, onStatus, onReset }) {
  const bridge = window.y3kCode;
  let seq = 0;
  let epoch = null;
  // A new epoch is a new engine (a crash, "Stop every coding session"), and it
  // numbers its events from 1 again: the count starts over with it, or every
  // event it sent would read as already seen until it passed the old count.
  const take = (e) => {
    if (e.epoch !== epoch) { if (epoch) { seq = 0; onReset?.({ epoch: e.epoch, seq: e.seq, fresh: true }); } epoch = e.epoch; }
    if (e.seq <= seq) return;
    seq = e.seq;
    onEvent(e);
  };
  const off = bridge.onEvent(take);
  bridge.since(0).then((events) => { for (const e of events || []) take(e); onStatus?.('connected'); }).catch(() => onStatus?.('offline'));
  return {
    kind: 'desktop', cmd: (obj) => bridge.cmd(obj),
    // (the bridge is in this process: its stream cannot be on an engine that left)
    get epoch() { return epoch; },
    resync() { return false; },
    close() { off?.(); },
    get status() { return 'connected'; },
    async revoke() {},
  };
}

export const hasDesktopBridge = () => typeof window !== 'undefined' && !!window.y3kCode?.cmd;
