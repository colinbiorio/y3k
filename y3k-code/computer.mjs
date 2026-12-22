// THE ORB'S HANDS ON THIS COMPUTER. Colin, 2026-10-19: "give option for full
// control over computer with your orb as a transparent entity with its own
// cursor that floats around showing what is being accessed / clicked /
// interacted with ... make it visually appealing to the user in a way that
// shows what you're doing as best you can."
//
// What this file is: the engine's three verbs for that, on this machine only.
//   computer.look  a picture of the main screen (so the presence can see it)
//   computer.act   one action: move, click, double, right, scroll, type, key,
//                  or open (0.3.27: a public page in the person's own browser,
//                  where they are signed in, through the engine's one checked
//                  opener, browser.mjs; no picture is needed for it)
//   computer.stop  stop at once, and forget the yes
// The deciding happens elsewhere (the page asks the presence's own brain for
// one action at a time); this file only does what it is told, one step at a
// time, and only after the person said yes here.
//
// THE LINES IT KEEPS.
//  - Off until asked, then asked on THIS computer (consent 'computer.control',
//    a native dialog in the y3k app, defaulting to no). The yes lasts until
//    stop, an engine restart, or ten idle minutes; then it is asked again.
//  - Every action is announced BEFORE it happens ('computer.action', with what
//    and where), so the overlay can fly the orb's cursor there and say what it
//    is about to do, and the audit log keeps the same line.
//  - A stop is immediate and sticky: anything in flight is refused after it.
//    (0.3.36) A question about the computer still open when it was stopped
//    stays open on the computer, but a yes to it, given after the stop, is no
//    yes: it grants nothing and does not undo the stop.
//    (0.3.38) The stop also takes that question back: where it was asked can
//    let it go (y3kode's terminal and approval page; the y3k app's dialog,
//    from the app that knows how), it goes, so the person need not say no
//    there. Any answer to it after the stop, a yes or a no, ends that run as
//    stopped.
//  - (0.3.36) It never acts while a question is waiting for the person's
//    answer (busy: the engine's own asks, every conversation's cards, the push
//    card). Its clicks are real clicks, and one could answer such a question
//    for them. Checked before and after the yes, and again just before the
//    action lands.
//  - macOS first (screencapture, sips, CoreGraphics through osascript; typing
//    and keys through System Events, which macOS lets an app drive only once
//    the person allows it under Automation: without that, said as such, 0.3.38).
//    Other systems say plainly that they are not supported yet.
//  - (0.3.39) The first time an app drives System Events, macOS asks the
//    person first, and what was sent waits on that question inside System
//    Events, where ending y3kode's wait does not take it back. So until System
//    Events has answered here, a typing or key step first sends it an empty
//    keystroke (PROBE: the same event, nothing typed). One still waiting at
//    ACT_MS ends the run saying macOS may be asking (that question is the
//    person's to answer), and only the empty keystroke waits behind it. From
//    when one goes out until one answers (one ended by its time, a stop or a
//    crash, or never started, is no answer), every step but an open sends one
//    first, clicks too, even one from another page meanwhile. Text goes
//    TYPE_CHUNK characters at a time, each waited for, so a stop ends typing at
//    a piece's edge (the piece begun is typed to its end).
//  - (0.3.40) Each shown step says its end ('computer.acted', whatever the
//    outcome) and, when shown, the most it can take (holdMs): the y3k app's
//    window over the screen holds its bar and Esc until then, not a fixed 8 s
//    (an empty keystroke may wait 15 s, and an Esc after the bar went would
//    land on macOS's question as Don't Allow). An empty keystroke unanswered
//    after ASK_HINT_MS says 'computer.asking' { on: true } (the bar: macOS may
//    be asking, and the answer is the person's), and { on: false } when one
//    answers.
//  - (0.3.41) Each run has a ticket: computer.status gives one when no run is
//    named, and the page carries it on that run's looks and acts. A stop ends
//    every ticket given before it, wherever it was pressed (the y3k app's Esc
//    and its menu too, which the page does not hear), so that run's next look
//    or act answers stopped at once: it is not asked again, and a yes given to a
//    new run carries on neither it nor a step of it under way. status({ run })
//    says whether that run is over, and why, and gives nothing (the page asks
//    while the presence thinks). A ticket from before y3kode started again is
//    over too, and is said so (why 'restarted'), never as a stop. A page from
//    before carries no ticket and is answered as before.
//  - (0.3.43) The page does not hear 'computer.asking' (the room asks y3kode
//    and is not sent its events), so computer.status says it too, of the run
//    it is asked about: asking is true while a step of that run has its empty
//    keystroke out, unanswered past ASK_HINT_MS (the moment the bar says macOS
//    may be asking), and the page asks while a step is under way, so its
//    window says it as well. Another run's step waiting is not this run's (an
//    open, or typing already past its own keystroke, waits on no question).
//    A stop ends the empty keystroke but cannot take macOS's question back: a
//    step stopped while its empty keystroke had no answer says stopped with
//    asking: true, before the hint too (macOS asks the moment the keystroke
//    goes out, and a person may stop at the sight of its question), so the
//    page's last words say the question may still be up.
//  - Typing is capped, keys are one combination at a time, coordinates must be
//    on the picture it was given. Nothing here reads files or runs commands
//    the presence chose.

import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { run } from './proc.mjs';
import { checkLookUrl } from './look.mjs';

export const ACTIONS = ['move', 'click', 'double', 'right', 'scroll', 'type', 'key', 'open'];
export const MAX_TYPE = 2000;
export const LOOK_MAX = 1280;               // the picture's longest side, in pixels
export const IDLE_MS = 10 * 60 * 1000;      // a yes left unused this long is asked again
export const SHOW_MS = 420;                 // the cursor's flight before the action lands
export const ACT_MS = 15000;                // the longest a step may run (typing: more, by its length); then it is ended (0.3.39)
export const TYPE_MS = 100;                 // a typing step's time grows by this for each character (0.3.39)
export const TYPE_CHUNK = 20;               // text is typed this many characters at a time, so a stop ends typing at a piece's edge (0.3.39)
export const ASK_HINT_MS = 5000;            // an empty keystroke unanswered this long may be waiting on macOS's question: the window over the screen says so (0.3.40)
export const HOLD_GRACE_MS = 2000;          // a step's end may be said this long after its time ran out (its command's exit) (0.3.40)
// a step's own time: typing's grows with its length (0.3.39)
export const stepMs = (x) => (x.action === 'type' ? ACT_MS + TYPE_MS * x.text.length : ACT_MS);
// (0.3.40) the most a shown step can take, from being shown to its end: its flight, an empty keystroke (an open sends
// none), its own time, and the grace. The y3k app's window over the screen holds its bar and Esc no longer than this,
// even if the step's end is never said
export const holdFor = (x) => SHOW_MS + (x.action === 'open' ? 0 : ACT_MS) + stepMs(x) + HOLD_GRACE_MS;
// System Events asked for nothing: an empty keystroke, the event typing sends (so the same question of macOS), nothing typed (0.3.39)
export const PROBE = `Application('System Events').keystroke("");`;
// what it says when the empty keystroke is still waiting at ACT_MS: macOS may be asking the person (0.3.39)
export const ASKING = `Nothing was done: macOS may be asking whether the y3k app can control System Events (no answer came within ${ACT_MS / 1000} seconds). If it is, answer it yourself, then ask again.`;
// what it says while a question is waiting for the person (0.3.36)
export const WAITING = 'A question is waiting for your answer: on a card in y3k, or from y3kode on this computer. Nothing is clicked or typed while one is open, so the answer stays yours. Answer it, then ask again.';

// macOS virtual key codes for the named keys a presence may press
const KEYS = {
  return: 36, enter: 36, tab: 48, space: 49, delete: 51, backspace: 51, escape: 53, esc: 53,
  left: 123, right: 124, down: 125, up: 126, home: 115, end: 119, pageup: 116, pagedown: 121,
  f1: 122, f2: 120, f3: 99, f4: 118, f5: 96,
};
const MODS = { cmd: 'command down', command: 'command down', ctrl: 'control down', control: 'control down', alt: 'option down', option: 'option down', shift: 'shift down' };

// "cmd+shift+t" → { key: 't' | code, using: [...] } or null
export function parseKey(s) {
  const parts = String(s || '').toLowerCase().split('+').map((p) => p.trim()).filter(Boolean);
  if (!parts.length || parts.length > 4) return null;
  const key = parts.pop();
  const using = [];
  for (const m of parts) { if (!MODS[m]) return null; using.push(MODS[m]); }
  if (Object.hasOwn(KEYS, key)) return { code: KEYS[key], using };
  if (/^[a-z0-9]$/.test(key) || /^[`\-=[\]\\;',./]$/.test(key)) return { char: key, using };
  return null;
}

// Text in pieces of n, never splitting what a person sees as one character (an emoji, a letter and its accent) (0.3.39)
const GRAPHEMES = globalThis.Intl?.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
export function chunks(text, n = TYPE_CHUNK) {
  const all = GRAPHEMES ? Array.from(GRAPHEMES.segment(String(text)), (g) => g.segment) : Array.from(String(text));
  const out = [];
  for (let i = 0; i < all.length; i += n) out.push(all.slice(i, i + n).join(''));
  return out;
}

// macOS's Automation refusal (-1743): this app may not drive System Events (0.3.38)
const AUTOMATION_NO = /(?<!\d)-1743(?!\d)|not authori[sz]ed to send apple events/i;
const BLOCKED = () => ({ ok: false, code: 'no-access', need: 'automation', error: 'macOS blocked it: let the y3k app control System Events in System Settings → Privacy & Security → Automation.' });

// The JavaScript-for-Automation that does one action. Pure: a test reads it.
export function script(a) {
  const P = (x, y) => `$.CGPointMake(${x}, ${y})`;
  const post = (type, x, y, btn = 0, clicks = 1) =>
    `(()=>{const e=$.CGEventCreateMouseEvent($(), ${type}, ${P(x, y)}, ${btn}); $.CGEventSetIntegerValueField(e, 1, ${clicks}); $.CGEventPost(0, e);})();`;
  const head = "ObjC.import('CoreGraphics');";
  switch (a.action) {
    case 'move': return `${head}${post(5, a.x, a.y)}`;
    case 'click': return `${head}${post(5, a.x, a.y)}${post(1, a.x, a.y)}${post(2, a.x, a.y)}`;
    case 'right': return `${head}${post(5, a.x, a.y)}${post(3, a.x, a.y, 1)}${post(4, a.x, a.y, 1)}`;
    case 'double': return `${head}${post(5, a.x, a.y)}${post(1, a.x, a.y)}${post(2, a.x, a.y)}${post(1, a.x, a.y, 0, 2)}${post(2, a.x, a.y, 0, 2)}`;
    case 'scroll': return `${head}${post(5, a.x, a.y)}$.CGEventPost(0, $.CGEventCreateScrollWheelEvent2($(), 0, 1, ${Math.round(-a.dy)}, 0, 0));`;
    case 'type': return `const se=Application('System Events');for(const c of ${JSON.stringify(chunks(a.text))})se.keystroke(c);`;
    case 'key': {
      const k = a.parsed;
      const using = k.using.length ? `, {using: ${JSON.stringify(k.using)}}` : '';
      return k.code != null ? `Application('System Events').keyCode(${k.code}${using});` : `Application('System Events').keystroke(${JSON.stringify(k.char)}${using});`;
    }
    default: return '';
  }
}

// Check and normalise one action against the last picture's size. → { action } | { error }
export function checkAction(a, shot) {
  if (!a || typeof a !== 'object' || !ACTIONS.includes(a.action)) return { error: `Unknown action. One of: ${ACTIONS.join(', ')}.` };
  const out = { action: a.action, label: typeof a.label === 'string' ? a.label.replace(/[\u0000-\u001f]+/g, ' ').slice(0, 120) : '' };
  if (['move', 'click', 'double', 'right', 'scroll'].includes(a.action)) {
    if (!shot) return { error: 'Look first: a position is on the last picture.' };
    const x = Number(a.x), y = Number(a.y);
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > shot.w || y > shot.h) return { error: 'That position is not on the picture.' };
    // picture pixels → screen points
    out.x = Math.round(x * shot.screenW / shot.w);
    out.y = Math.round(y * shot.screenH / shot.h);
    if (a.action === 'scroll') {
      const dy = Number(a.dy ?? a.amount ?? 3);
      if (!Number.isFinite(dy) || Math.abs(dy) > 50) return { error: 'Scroll by -50 to 50 lines.' };
      out.dy = dy;
    }
  }
  if (a.action === 'type') {
    if (typeof a.text !== 'string' || !a.text) return { error: 'Type what?' };
    if (a.text.length > MAX_TYPE) return { error: `At most ${MAX_TYPE} characters at a time.` };
    out.text = a.text;
  }
  if (a.action === 'key') {
    const k = parseKey(a.key);
    if (!k) return { error: 'A key like "return", "cmd+t" or "shift+tab".' };
    out.key = String(a.key).toLowerCase(); out.parsed = k;
  }
  // a public page in the person's own browser (0.3.27): no position, so no picture is needed; shown by its host,
  // always (a label of the presence's own could name one place and open another)
  if (a.action === 'open') {
    const u = checkLookUrl(a.url);
    if (u.error) return { error: u.error };
    out.url = u.href;
    out.label = u.host;
  }
  return { action: out };
}

// later(fn, ms) → cancel(): a timer that never keeps the engine alive (0.3.40; a test's own)
const laterReal = (fn, ms) => { const t = setTimeout(fn, ms); t.unref?.(); return () => clearTimeout(t); };

// open(url): the engine's one checked opener (browser.mjs), which says { ok } or why not; none, and `open` is refused.
// busy(): whether any question is waiting for the person's answer (the engine's questionOpen, 0.3.36).
export function createComputer({ ask, emit, audit, tmpDir, os = process.platform, runner = run, open = null, busy = () => false, now = () => Date.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)), later = laterReal }) {
  let granted = 0;          // when the yes was given (0: none)
  let lastUse = 0;
  let stopped = false;
  let stops = 0;            // how many stops so far: a yes to a question asked before the latest one is no yes (0.3.36)
  // (0.3.41) each run's ticket, `${boot}.${n}`: boot is this engine's own, so a ticket from before a restart is none
  const boot = randomBytes(6).toString('hex');
  let issued = 0;           // the tickets given so far
  let endedTo = 0;          // a stop ended every ticket up to this one
  let asking = null;
  let askedAt = 0;          // the stops when the open question was asked
  let takeBack = null;      // takes the open question back (a stop, 0.3.38)
  let shot = null;          // the last picture's sizes: { w, h, screenW, screenH }
  let settled = false;      // System Events has answered here: macOS's first question is behind it (0.3.39)
  let osAsks = false;       // an empty keystroke went out and none has answered since: macOS may be asking (0.3.39)
  const inFlight = new Set();   // ends the System Events calls now running (a stop, 0.3.39)
  let acts = 0;             // the steps shown so far: each one's end is said with its number (0.3.40)
  let hinting = false;      // the window over the screen was told macOS may be asking, and no answer has come since (0.3.40)
  const probing = [];       // the runs whose empty keystroke is out now (null: a step with no ticket): one while hinting is that run's step waiting on macOS's question (0.3.43)
  // (0.3.40) telling the window over the screen is a nicety: a fault in it never ends or changes a step
  const tell = (ev) => { try { emit(ev); } catch { /* said nowhere */ } };
  const able = os === 'darwin';
  const NOT_HERE = { ok: false, code: 'unsupported', error: 'Computer control works on macOS for now.' };

  const STOPPED = () => ({ ok: false, code: 'stopped', error: 'Stopped.' });
  // (0.3.41) a run from before y3kode started again: over. This engine cannot tell whether the one before it was shut
  // down (the app's "Stop every coding session") or restarted, so the words say both
  const RESTARTED = () => ({ ok: false, code: 'stopped', why: 'restarted', error: 'y3kode stopped or restarted, so this run ended. Ask again to go on.' });
  // (0.3.41) why the run with this ticket is over: null while it goes on (a ticket this engine gave that no stop has
  // ended since); 'stopped' when a stop ended it (or this engine has not given it yet); 'restarted' when this engine
  // never gave it (another engine's, from before a restart, or of another shape)
  const ticketWhy = (t) => {
    const m = /^([0-9a-f]{12})\.([1-9]\d{0,11})$/.exec(String(t));
    if (!m || m[1] !== boot) return 'restarted';
    const n = Number(m[2]);
    return n > endedTo && n <= issued ? null : 'stopped';
  };
  const ticketOk = (t) => ticketWhy(t) === null;
  // a look or act from a run that is over: stopped at once, saying why
  const ended = (c) => c?.run != null && !ticketOk(c.run);
  const endedAnswer = (c) => (ticketWhy(c.run) === 'restarted' ? RESTARTED() : STOPPED());
  // → null when allowed, else what to answer: not allowed, or stopped (a yes to a question asked before a stop)
  const standing = () => !!granted && now() - lastUse < IDLE_MS;   // a yes still good: nothing to ask
  async function yes() {
    if (standing()) return null;
    granted = 0;
    // (a question asked before the latest stop is the stopped run's: a new run waits for it, then asks its own, unless
    // it is stopped too while it waits)
    const entry = stops;
    while (asking && askedAt !== stops) {
      await asking;
      if (stops !== entry) return STOPPED();
    }
    if (!asking) {
      const before = stops;
      askedAt = stops;
      // (0.3.38) a stop takes the question back (the engine tells where it was asked), and any answer after the stop,
      // a yes or a no, is the stopped run's: stale
      const ctl = new AbortController();
      const mine = () => ctl.abort();
      takeBack = mine;
      asking = ask('computer.control', {}, { signal: ctl.signal })
        .then((ok) => (before !== stops || ctl.signal.aborted ? 'stale' : ok === true ? 'yes' : 'no'))
        .finally(() => { asking = null; if (takeBack === mine) takeBack = null; });
    }
    const said = await asking;
    if (said === 'yes') { granted = now(); lastUse = now(); stopped = false; return null; }
    return said === 'stale' ? STOPPED() : { ok: false, code: 'declined', error: 'Not allowed on the computer.' };
  }
  // a question waiting for the person: nothing is done, and the record says why
  const waiting = () => { if (!busy()) return null; audit?.write('computer.held', { why: 'question-open' }); return { ok: false, code: 'question-open', error: WAITING }; };

  // (0.3.39) an empty keystroke to System Events before a step: null when it answered (the step may go on), else what to
  // answer. Still waiting at ACT_MS, macOS may be asking the person: the run ends, and only this waits on the question
  async function probe(se, run = null) {
    const ctl = new AbortController();
    inFlight.add(ctl);
    probing.push(run);
    osAsks = true;   // until an answer, macOS may be asking: every step sends one first, another page's too
    // (0.3.40) still unanswered after ASK_HINT_MS, it may be waiting on macOS's question: the window over the screen says so
    const unhint = later(() => { hinting = true; tell({ type: 'computer.asking', on: true }); }, ASK_HINT_MS);
    let r;
    try { r = await runner('osascript', ['-l', 'JavaScript', '-e', PROBE], { timeout: ACT_MS, signal: ctl.signal }); } finally { unhint(); inFlight.delete(ctl); probing.splice(probing.indexOf(run), 1); }
    // ended by a stop: nothing learned; (0.3.43) and the answer says macOS may still be asking, before the hint too:
    // its empty keystroke had no answer, and the stop does not take macOS's question back
    if (ctl.signal.aborted) return { ...STOPPED(), asking: true };
    if (r.timedOut) {
      audit?.write('computer.held', { why: 'os-asking' });
      return { ok: false, code: 'no-access', need: 'automation', asking: true, error: ASKING };
    }
    if (r.code === null) return { ok: false, code: 'failed', error: 'It ended before finishing.' };   // a crash: nothing learned
    if (r.code < 0) return { ok: false, code: 'failed', error: String(r.stderr || '').split('\n')[0].slice(0, 200) || 'It did not start.' };   // proc could not start it: no answer either
    settled = true; osAsks = false;   // an answer came: nothing waits on macOS's question
    if (hinting) { hinting = false; tell({ type: 'computer.asking', on: false }); }   // (0.3.40) and the window over the screen says so
    // (a no from macOS stops typing and keys; a click is not System Events, so it goes on)
    if (r.code !== 0 && se && AUTOMATION_NO.test(String(r.stderr || ''))) return BLOCKED();
    return null;
  }

  async function screenSize() {
    const r = await runner('osascript', ['-l', 'JavaScript', '-e', "ObjC.import('AppKit'); const f=$.NSScreen.mainScreen.frame; JSON.stringify({w:f.size.width,h:f.size.height})"], { timeout: 8000 });
    try { const s = JSON.parse(String(r.stdout).trim()); if (s.w > 0 && s.h > 0) return s; } catch { /* below */ }
    return null;
  }

  async function look(c = {}) {
    if (!able) return NOT_HERE;
    // (0.3.41) its run was ended by a stop: it is not asked again, and nothing is looked at
    const over = () => stopped || ended(c);
    if (ended(c)) return endedAnswer(c);
    // (with no yes standing it would ask one, on top of a question already waiting; a picture alone clicks nothing, so a
    // look on a yes it has goes on)
    if (!standing()) { const held = waiting(); if (held) return held; }
    const no = await yes();
    if (no) return no;
    if (over()) return STOPPED();
    const dir = mkdtempSync(join(tmpDir, 'look-'));
    try {
      const f = join(dir, 'screen.jpg');
      const cap = await runner('screencapture', ['-x', '-m', '-t', 'jpg', f], { timeout: 15000 });
      if (cap.code !== 0) return { ok: false, code: 'no-picture', error: 'The screen could not be captured. Give the y3k app Screen Recording in System Settings → Privacy & Security.' };
      await runner('sips', ['-Z', String(LOOK_MAX), f], { timeout: 15000 });
      const dims = await runner('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', f], { timeout: 8000 });
      const w = Number(/pixelWidth:\s*(\d+)/.exec(dims.stdout)?.[1]), h = Number(/pixelHeight:\s*(\d+)/.exec(dims.stdout)?.[1]);
      const screen = await screenSize();
      if (!w || !h || !screen) return { ok: false, code: 'no-picture', error: 'The screen could not be measured.' };
      if (over()) return STOPPED();   // (0.3.41) stopped while it looked: the picture is neither kept nor given
      shot = { w, h, screenW: screen.w, screenH: screen.h };
      lastUse = now();
      audit?.write('computer.look', { w, h });
      return { ok: true, image: readFileSync(f).toString('base64'), w, h };
    } finally { try { rmSync(dir, { recursive: true, force: true }); } catch { /* gone */ } }
  }

  async function act(a, ctx = {}) {
    if (!able) return NOT_HERE;
    // (0.3.41) stopped, or its run ended by a stop: a yes given to a new run since does not carry it on
    const over = () => stopped || ended(a);
    if (ended(a)) return endedAnswer(a);
    if (over()) return STOPPED();
    const held = waiting();   // (asked first, it would only add a question to the one waiting)
    if (held) return held;
    const no = await yes();
    if (no) return no;
    const heldNow = waiting();   // (one may have come while it asked)
    if (heldNow) return heldNow;
    const c = checkAction(a, shot);
    if (c.error) return { ok: false, code: 'invalid', error: c.error };
    const x = c.action;
    if (x.action === 'open' && typeof open !== 'function') return { ok: false, code: 'unsupported', error: 'Opening a page is not available here.' };
    // shown first: the cursor flies there and says what it is about to do; (0.3.40) with its number and the most it can
    // take (holdMs), and whatever happens next its end is said with the same number ('computer.acted'), so the y3k app's
    // window over the screen holds its bar and Esc while the step is under way
    const id = ++acts;
    emit({ type: 'computer.action', id, holdMs: holdFor(x), action: x.action, x: x.x ?? null, y: x.y ?? null, label: x.label || '', text: x.action === 'type' ? x.text.slice(0, 80) : '', key: x.key || '' });
    try { return await carry(x, ctx, over, a.run ?? null); } finally { tell({ type: 'computer.acted', id }); }
  }

  // a shown step, from its flight to its end (run: its run's ticket, or null)
  async function carry(x, ctx, over, run = null) {
    audit?.write('computer.act', { action: x.action, x: x.x ?? null, y: x.y ?? null, chars: x.text?.length || 0, key: x.key || null, label: x.label });
    await wait(SHOW_MS);
    if (over()) return STOPPED();
    const heldLast = waiting();   // (or while it was shown)
    if (heldLast) return heldLast;
    if (x.action === 'open') {
      // (whose page asked: what was opened is said to that account's pages only; and the opener looks the name up
      // first, which can take a few seconds, so it asks this last check again just before the page opens)
      const o = await open(x.url, ctx, () => (over() ? STOPPED() : waiting()));
      lastUse = now();
      return o?.ok ? { ok: true } : { ok: false, code: o?.code || 'failed', error: o?.error || 'The page did not open.' };
    }
    // (0.3.39) the first time this app drives System Events, macOS asks the person, and what was sent waits on that
    // question inside System Events, where ending the wait here does not take it back. So until System Events has
    // answered here, a typing or key step first sends it an empty keystroke (the same event: the same question, nothing
    // typed); and from when one goes out until one answers, every step but an open sends one first, clicks too (another
    // page's step meanwhile included), so nothing lands while the question may be on the screen
    const se = x.action === 'type' || x.action === 'key';
    if (osAsks || (se && !settled)) {
      const p = await probe(se, run);
      if (p) return p;
      if (over()) return STOPPED();
      const heldAfter = waiting();   // (or while macOS was asked)
      if (heldAfter) return heldAfter;
    }
    // Typing goes in pieces, each waited for, so a stop (which ends the osascript sending them) ends it at a piece's
    // edge; a key is one event. A click's events are posted one by one, and one cut off between them could leave the
    // button held, so a click (a moment's work) is left to finish
    const ctl = se ? new AbortController() : null;
    if (ctl) inFlight.add(ctl);
    const limit = stepMs(x);
    const r = await runner('osascript', ['-l', 'JavaScript', '-e', script(x)], { timeout: limit, ...(ctl ? { signal: ctl.signal } : {}) });
    if (ctl) inFlight.delete(ctl);
    lastUse = now();
    if (ctl?.signal.aborted) return STOPPED();
    // ended at its time (proc's run says timedOut), or some other way: either way the step did not finish
    const part = x.action === 'type' ? ' Part of the text may have been typed.' : '';
    if (r.code === null) return { ok: false, code: 'failed', error: (r.timedOut ? `That did not finish within ${Math.floor(limit / 1000)} seconds.` : 'It ended before finishing.') + part };
    if (r.code !== 0) {
      const why = String(r.stderr || '');
      // (0.3.38) typing and keys drive System Events, which needs the person's yes under Automation: without it macOS
      // answers -1743, and every typed step after would fail the same way, so it is no-access (the run ends) with its own
      // words
      if (AUTOMATION_NO.test(why)) return BLOCKED();
      if (/not allowed|assistive|accessibility|1002|-1719|-25211/i.test(why)) return { ok: false, code: 'no-access', error: 'macOS blocked it: give the y3k app Accessibility in System Settings → Privacy & Security.' };
      return { ok: false, code: 'failed', error: why.split('\n')[0].slice(0, 200) || 'It did not work.' };
    }
    return { ok: true };
  }

  function stop() {
    stopped = true; granted = 0; shot = null; stops += 1;
    endedTo = issued;   // (0.3.41) every run going on now is over, wherever it was asked from
    try { takeBack?.(); } catch { /* taken back already */ }
    for (const c of inFlight) { try { c.abort(); } catch { /* ended already */ } }   // System Events calls still running end here: typing at a piece's edge (0.3.39)
    emit({ type: 'computer.stopped' });
    audit?.write('computer.stop', {});
    return { ok: true };
  }

  // (0.3.41) asked about a run (c.run): whether it is over, and why ('stopped', or 'restarted': this engine never gave
  // it), and nothing is given; else a new run's ticket. (0.3.43) asking: a step of that run waits on an empty keystroke
  // unanswered past ASK_HINT_MS, so macOS may be asking the person (the page's window says so, as the bar does); another
  // run's step waiting is not this run's, and a run that starts now has none (false: said, so the page knows to ask)
  function status(c = {}) {
    const base = { ok: true, able, granted: !!granted && now() - lastUse < IDLE_MS, stopped };
    if (c?.run != null) { const why = ticketWhy(c.run); return { ...base, asking: hinting && probing.includes(c.run), ended: why !== null, ...(why ? { why } : {}) }; }
    issued += 1;
    return { ...base, asking: false, run: `${boot}.${issued}` };
  }

  return { look, act, stop, status };
}
