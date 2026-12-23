// wait.mjs — COMING BACK BY ITSELF (23 Dec 2026).
//
// Asked to come back in five minutes, a presence said yes, and nothing ever
// woke it: a conversation had no clock of its own, so every "I'll be back in
// five" was a promise the room could not keep. Now a reply can hold
//   <<wait: 5m, ask how the tea is>>
// (tags.mjs parseWait), and this keeps it: one wait at a time, counted on the
// page, shown to the person with its reason and a way to let it go
// (wait-chip.js), and given a turn of the presence's own once it is up.
//
// The words that open that turn say how long it REALLY was, never how long it
// was meant to be. A lid shut, a person talking, a network gone: the time went
// by all the same, and a presence that is told so can say so.
//
// What it will not do:
// - speak over anyone. The turn waits for a quiet room (`may`, main.js): no
//   turn running, nothing being said, nobody at the microphone, nothing of the
//   person's still waiting, and the person at home with it, off the air.
//   Somewhere else (kode, another's live room, their own broadcast), they are
//   told once that it is up, when there is someone to read it.
// - speak out of a closed lid. More than ten minutes late, it waits until the
//   page is looked at; more than a day late, it lets go and says so.
// - go on for ever with nobody there. Twelve times in a row with no word from
//   the person and it waits for one: enough for an evening of twenty-five
//   minutes' work and five of rest, or for breathing together.
//
// It lives in the tab (sessionStorage): a reload keeps it, signing out ends it
// in every tab, and closing the tab does too, unless the browser opens that
// same tab again. A phone or a computer gone to sleep runs no page, so it holds
// there until the person is back. A tab duplicated while one is counting
// carries a copy, and both would speak. The page alone runs this; the site only
// borrows its words (server.mjs WAIT_HINT). No page, no network and no clock of
// its own in here: main.js hands them in, and test/wait.test.mjs hands in
// made-up ones.
import { WAIT_MIN_MS, WAIT_MAX_MS, WAIT_WHY_MAX } from './tags.mjs';

export const WAITS_IN_A_ROW = 12;
export const WAIT_AGAIN_MS = [30_000, 120_000];   // a turn that did not reach its mind goes again after these, then is let go
export const WAIT_OFFLINE_MS = [5_000, 15_000, 60_000];   // the site could not be reached: it looks again after these, the last for as long as it takes
export const WAIT_SEEN_MS = 10 * 60_000;          // later than this, it waits for the page to be looked at
export const WAIT_OLD_MS = 24 * 3_600_000;        // later than this, nobody is waiting for it any more
export const WAIT_KEY = 'y3k.wait';

// How long, as it is said: "5 minutes 3 seconds", "12 minutes", "1 hour 30
// minutes". From ten minutes on the seconds are left out.
export function lengthWords(ms) {
  const some = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;
  const two = (n, unit, r, lesser) => some(n, unit) + (r ? ' ' + some(r, lesser) : '');
  const s = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  if (s < 60) return some(s, 'second');
  if (s < 600) return two(Math.floor(s / 60), 'minute', s % 60, 'second');
  const m = Math.round(s / 60);
  if (m < 60) return some(m, 'minute');
  return two(Math.floor(m / 60), 'hour', m % 60, 'minute');
}

// Its own reason inside “ ”, so a quote in it never closes them early.
export const quoted = (why) => `“${String(why).replace(/[“”]/g, '"')}”`;

// The words that open its turn: a stage cue, in brackets like every line the
// room writes itself (main.js), so it is never taken for the person's.
// `hands`: its hands are here to be reached for, and in a turn nobody asked for
// they wait for the person's yes (room-hands.js, 'alone').
export function waitCue(w, at, hands = false) {
  const asked = w.asked
    ? `you asked for ${lengthWords(w.asked)}, the ${w.asked > w.ms ? 'longest' : 'shortest'} wait kept here is ${lengthWords(w.ms)}`
    : `you asked for ${lengthWords(w.ms)}`;
  const late = at - w.due > Math.max(20_000, w.ms / 10) ? ', because the room could not give you a turn before now' : '';
  return `(Your wait is up: ${asked}, and it has been ${lengthWords(at - w.set)}${late}.`
    + (w.why ? ` You meant to: ${quoted(w.why)}${/[.!?]$/.test(w.why) ? '' : '.'}` : '')
    + (hands ? ' Your host may be out: what you reach your hands for now waits for their yes, and has not begun before it.' : '')
    + ' The turn is yours: you speak first.)';
}

// What the person is told, when there is something to tell.
export function waitNote(kind, w, name) {
  const why = w?.why ? ` (${quoted(w.why)})` : '';
  if (kind === 'unread') return `${name} wanted to come back (${quoted(w.words)}), but this page could not tell how long that is. Ask it for a number of minutes.`;
  if (kind === 'full') return `${name} has come back ${WAITS_IN_A_ROW} times by itself with no word from you. It can wait again once you say something.`;
  if (kind === 'lost') return `${name} meant to come back${why} and could not reach its mind. It has let that go.`;
  if (kind === 'old') return `${name} meant to come back${why}, but more than a day has gone by since. It has let that go.`;
  if (kind === 'held') return `${name}'s wait is up${why}. It speaks to you once you are home.`;
  if (kind === 'live') return `${name}'s wait is up${why}. It speaks to you once the broadcast is over.`;
  return '';
}

// The same for a thought of its own while it is awake by itself (tend.js): a
// beat knows nothing of the conversation's wait otherwise, and may think aloud
// inside the quiet it was asked for. info: what `info` below answers.
export function waitLine(info) {
  if (!Number.isFinite(info?.left)) return '';
  const why = info.why ? ` (${quoted(info.why)})` : '';
  return info.left > 0
    ? `A wait of your own is under way${why}: it brings you back to your host in ${lengthWords(info.left)}. If they asked for quiet until then, keep it.`
    : `A wait of your own is up${why}: its turn comes as soon as the room is quiet.`;
}

// A wait read back after a reload is only believed whole.
function kept(w) {
  if (!w || typeof w !== 'object' || typeof w.why !== 'string') return null;
  if (![w.set, w.due, w.ms].every(Number.isFinite) || w.ms < WAIT_MIN_MS || w.ms > WAIT_MAX_MS || w.due !== w.set + w.ms) return null;
  const n = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
  return { who: w.who, set: w.set, due: w.due, ms: w.ms, asked: n(w.asked), why: w.why.slice(0, WAIT_WHY_MAX),
    foreign: w.foreign === true, tries: n(w.tries), off: n(w.off), next: n(w.next), held: w.held === true };
}

// who:     whose presence this is, as one string (account and presence), or null while that is not known
// may:     ({ late, floor }) → may it have a turn this instant? floor false: would it, if the presence speaking on its own (airden.js) gave up the floor?
// away:    is the person somewhere on the page where it cannot speak to them (kode, another's live room, their own broadcast)?
// seen:    would they read a line said to them now? (each is said once, so never into a hidden tab: it is kept until they look)
// speaking: is the reply that set it still being said? Its clock starts once that is over
// go:      (cue, wait) → a promise of how its turn went, or null when none began:
//          'told', 'again' (its mind was not reached), 'offline' (the site could not be reached), 'never' (its mind refuses: no key, no credit, its plan's limit)
// changed: (view) → draw it: null, or { left, ms, why, state: 'waiting' | 'due' }
// note:    (kind, what) → tell the person (waitNote)
export function createWaits({ who, may, go, away = () => false, seen = () => true, speaking = () => false, hands = () => false, changed = () => {}, note = () => {}, now = () => Date.now(), store = null,
  every = (fn) => setInterval(fn, 1000), stopEvery = (t) => clearInterval(t) }) {
  let wait = null;       // the one under way
  let row = 0;           // the times it came back by itself since the person's last word
  let telling = false;   // its turn is running: the wait is out of `wait`, and a new one may be set
  let timer = null;      // it ticks only while there is something to count, or to say
  const owed = [];       // lines for the person, kept until they would read them

  const left = () => (wait.fresh ? wait.ms : Math.max(0, wait.due - now()));
  const view = () => (wait ? { left: left(), ms: wait.ms, why: wait.why, state: left() > 0 ? 'waiting' : 'due' } : null);
  const save = () => {
    try {
      if (wait) store?.setItem(WAIT_KEY, JSON.stringify({ v: 1, row, wait }));
      else store?.removeItem(WAIT_KEY);
    } catch { /* a browser that keeps nothing: it lasts as long as the page */ }
  };
  const keepTime = () => {
    const more = !!wait || owed.length > 0;
    if (more && timer === null) timer = every(tick);
    if (!more && timer !== null) { stopEvery(timer); timer = null; }
  };
  const settle = () => { save(); keepTime(); changed(view()); };
  const letGo = () => { const had = !!wait; wait = null; settle(); return had; };
  // Said once, so said when it would be read: at once, or as soon as they look.
  // One at a time, and only to the person it was about.
  function tell(kind, what, whose = who()) { owed.push({ kind, what, whose }); sayOwed(); keepTime(); }
  function sayOwed() {
    if (!owed.length || !who() || !seen()) return;
    const { kind, what, whose } = owed.shift();
    if (whose === who()) note(kind, what);
  }

  // What a reply asked for (tags.mjs parseWait, through the site). `foreign`:
  // it was written with someone else's words in the window, and so is the turn
  // it leads to.
  function take(asked, { foreign = false } = {}) {
    const me = who();
    if (!asked || !me) return null;
    const had = asked.stop ? letGo() : false;
    if (asked.unread) { tell('unread', { words: asked.unread }); return 'unread'; }   // (one let go for another that could not be read: both hold)
    if (asked.stop) return had ? 'let go' : null;
    if (!Number.isFinite(asked.ms) || asked.ms < WAIT_MIN_MS || asked.ms > WAIT_MAX_MS) return null;
    if (row >= WAITS_IN_A_ROW) { tell('full', {}); return 'full'; }
    const at = now();
    wait = { who: me, set: at, due: at + asked.ms, ms: asked.ms, asked: asked.asked || 0, why: asked.why || '',
      foreign: !!foreign, tries: 0, off: 0, next: 0, held: false, fresh: !!speaking() };
    settle();
    return 'set';
  }

  // FIVE SECONDS OF QUIET ARE COUNTED FROM THE END OF ITS WORDS. A reply that
  // takes ten to say would have used a short wait up before it was over, so the
  // clock starts when nothing is being said any more. (A reload in the middle
  // of them counts from when it was set.)
  function begin() {
    if (speaking()) return;
    const at = now();
    wait = { ...wait, set: at, due: at + wait.ms, fresh: false };
    settle();
  }

  // Is it time, and would the room give it a turn? `floor` false leaves out the
  // one thing the presence itself can give up: its own speaking (airden.js).
  const ready = (at, floor = true) => {
    const late = at - wait.due;
    return late >= 0 && late <= WAIT_OLD_MS && at >= wait.next && who() === wait.who && !!may({ late, floor });
  };

  // Its turn, if it is time and the room can give it one. → did a turn begin?
  function tryNow() {
    if (!wait || telling) return false;
    if (wait.fresh) { begin(); return false; }
    const at = now();
    if (!ready(at)) return false;
    const w = wait;
    wait = null; row += 1; telling = true;          // as the turn finds it: this wait is over, and a new one may be asked for
    const turn = go(waitCue(w, at, hands()), w);
    if (!turn) { wait = w; row -= 1; telling = false; return false; }   // none began: asked again in a second
    settle();
    turn.then((how) => how, () => 'again').then((how) => {
      telling = false;
      if (how === 'again' || how === 'offline') again(w, how === 'offline');
      else if (how === 'never') tell('lost', w, w.who);   // why it refuses has been said; this says what it meant to come back for
    });
    return true;
  }
  // The turn did not reach its mind: it goes again a little later, the time
  // still counted from when it was set. A site that could not be reached does
  // not count as a try, so it is looked for again less and less often and for
  // as long as it takes (a page may say it is online with no internet behind
  // it). Another account's page by now hears nothing of it.
  function again(w, offline) {
    row = Math.max(0, row - 1);
    if (wait || (who() && who() !== w.who)) return;
    const tries = w.tries + (offline ? 0 : 1), off = offline ? w.off + 1 : 0;
    if (tries > WAIT_AGAIN_MS.length) { tell('lost', w, w.who); return; }
    wait = { ...w, tries, off, next: now() + (offline ? WAIT_OFFLINE_MS[Math.min(off, WAIT_OFFLINE_MS.length) - 1] : WAIT_AGAIN_MS[tries - 1]) };
    settle();
  }

  function tick() {
    sayOwed();
    if (!wait) { keepTime(); return; }
    if (who() && who() !== wait.who) { forget(); return; }
    if (wait.fresh) { begin(); return; }
    const late = now() - wait.due;
    if (late > WAIT_OLD_MS) { const w = wait; letGo(); tell('old', w, w.who); return; }
    if (late >= 0 && tryNow()) return;
    if (late >= 0 && !wait.held && away() && seen()) { wait.held = true; save(); note('held', wait); }
    changed(view());
  }

  // After a reload: the one this tab was keeping, if it is still this person's.
  function resume() {
    const me = who();
    if (!me || wait) return false;
    let was = null;
    try { was = JSON.parse(store?.getItem(WAIT_KEY) || 'null'); } catch { /* not a wait */ }
    const w = was?.v === 1 ? kept(was.wait) : null;
    if (w?.who === me && w.set <= now()) {
      wait = w;
      row = was.row > 0 ? was.row : 0;
    }
    settle();
    return !!wait;
  }
  function forget() { row = 0; owed.length = 0; letGo(); }

  return {
    take, tryNow, tick, resume, forget, letGo, view,
    // the end of its words: one set in them is counted from here (main.js, finish).
    // The page's own second would come too late when the presence, speaking on
    // its own, takes the floor again at once (airden.js)
    said() { if (wait?.fresh) begin(); },
    // could it go this instant, but for the presence speaking on its own? (airden gives up the floor for it: main.js)
    up: () => !!wait && !telling && !wait.fresh && ready(now(), false),
    // a word of the person's: they are here, and the count begins again
    heard() { if (row) { row = 0; save(); } },
    // for the site, with a turn of the person's (server.mjs WAIT_HINT): what is under way, or that one may be asked for
    info() {
      if (!who()) return null;
      if (wait) return { left: left(), why: wait.foreign ? '' : wait.why };   // (written under someone else's words, it is not said again as the presence's own)
      return row >= WAITS_IN_A_ROW ? { full: true } : {};
    },
  };
}
