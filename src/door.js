// door.js — WHEN THE SITE HAS NOT SAID WHO THIS IS.
//
// The entrance asks the site one thing before it shows anything: is someone
// signed in here (GET /api/auth/me)? Until 22 Dec 2026 every way of not hearing
// the answer was read as "nobody". A network that failed, a 502 while a deploy
// turned over, an error page, or silence past two and a half seconds all put up
// the sign-in card as if the person were signed out, and nothing asked again.
// Two things followed. Someone signed in was greeted as a stranger, with no
// word that the site had simply not answered. And if they then pressed "or
// remain mysterious…", the door took them for a guest and forgot what this
// browser kept for their account: their own key, their choices (brain.js
// claimBrowser). When the answer came late they were signed in after all, with
// the keys already gone.
//
// So the door tells three answers apart (answerOf, below): someone, nobody, and
// no answer. Only the site saying "nobody" is nobody. While there is no answer
// the card says so in a line of its own, and the page goes on asking for ten
// minutes: sooner at first, then every twenty seconds. It asks at once, and the
// ten minutes begin afresh, when the network comes back, the tab is seen again,
// a press on the guest's door is answered with the warning (below), or a
// sign-in by hand ends without taking anyone in (unless an ask is already on
// its way: then that one is heard out). The first real answer wins, with one
// exception after "nobody" (below): someone comes in, as after a sign-in;
// nobody takes the line away.
//
// THE GUEST'S DOOR NEVER FORGETS WITHOUT SAYING SO FIRST (23 Dec 2026). In a
// browser that keeps something for an account, a press on it is answered with
// what a guest's entry would forget, and a second press, not too soon and not
// too late, goes in. That holds whether the site has not answered or has said
// "nobody": a sign-in ends by itself after thirty days, with the account's keys
// still here (someone who signs out has them forgotten then, and is asked
// nothing). But "nobody" can be old news by then, for they may have signed in
// from another tab: so that first press asks the site once more, and a
// "someone" takes the place of the "nobody". The words go by what the site has
// said, so an answer or a refused sign-in changes them, and sending the sign-in
// form takes them back; a press counts only when the words on the card are
// still the right ones.
//
// One more thing can stand between an answer and the way in: a sign-in by hand
// already on its way when the site says who this is. The page says "not now",
// and the door keeps the answer as owed. Until the page takes it, a press on
// the guest's door is never a guest's entry: it asks the page again, and if the
// sign-in is still on its way the card says what it is waiting for.
//
// Colin, 20 Dec 2026, in the room: "let's work on getting a desktop application
// and also a mobile application that work really smoothly as much as possible
// on your own machine". A page that may one day load without the site has to
// know "nobody" from "no answer" first.
//
// Nothing here touches the page: the fetch, the clock, the timers, the window
// and the document come in, so the door is tested on made-up ones, and once
// more on the browser's own names, which are what the page runs it on
// (test/door.test.mjs). main.js gives it the card's line, the way in, and
// what brain.js keeps.

export const SILENT_MS = 8_000;                           // how long the first ask may say nothing before the card says so
export const ASK_LIMIT_MS = 10_000;                       // every later ask has this long to answer
export const WAITS_MS = [1_500, 3_000, 6_000, 12_000];    // the waits between asks, at first
export const THEN_EVERY_MS = 20_000;                      // and after those
export const GIVE_UP_MS = 600_000;                        // ten minutes with no answer, and the page stops asking (STOPPED_LINE says ten)
export const PRESS_MIN_MS = 1_500;                        // a second press sooner than this is a slip, not a yes
export const PRESS_MAX_MS = 30_000;                       // and after this long the warning is taken back, so a press warns again

export const SOMEONE = 'someone';
export const NOBODY = 'nobody';
export const NO_ANSWER = 'no answer';

// The card's line. Each is true for every way of not hearing: a failed network,
// an error page, a deploy turning over, silence.
export const WAITING_LINE = 'The site has not said yet whether you are signed in here. If you are, you will come in when it answers.';
export const STOPPED_LINE = 'The site has not answered for ten minutes, and this page has stopped asking. Reload the page to ask again.';
export const WARNING_LINE = 'The site has not said yet whether you are signed in here. Going in as a guest forgets the AI keys and settings the last account saved here. Press again to go in as a guest.';
export const NOT_SIGNED_IN_LINE = 'You are not signed in here. Going in as a guest forgets the AI keys and settings the last account saved here; signing in to it keeps them. Press again to go in as a guest.';
// (said only when a press on the guest's door finds the site's "someone" still owed to the page: true whether
// the sign-in by hand that is on its way then works, is refused or never arrives)
export const SIGNING_IN_LINE = 'The site says you are signed in here. You will come in once it has answered the form you sent.';

/** What one answer from /api/auth/me says. Pure, so it is tested.
 *  Someone: a 200 whose body is { user: { id, … } }. Nobody: a 200 whose body says user: null, exactly
 *  (auth.mjs sends nothing else for a browser with no session). Everything else is no answer. */
export function answerOf(status, body) {
  if (status !== 200 || !body || typeof body !== 'object' || Array.isArray(body)) return { is: NO_ANSWER };
  const u = body.user;
  if (u === null) return { is: NOBODY };
  if (u && typeof u === 'object' && !Array.isArray(u) && u.id) return { is: SOMEONE, who: u };
  return { is: NO_ANSWER };
}

/** One ask, for the places that show an account without being a door (Settings, the phone's page): what the site says
 *  about who is signed in here (answerOf). It never rejects, and it ends: a failed network, or silence past
 *  ASK_LIMIT_MS where the browser can end a request, is no answer. */
export async function askWho(fetchFn = (...a) => fetch(...a)) {
  try {
    const signal = globalThis.AbortSignal?.timeout?.(ASK_LIMIT_MS);
    const r = await fetchFn('/api/auth/me', signal ? { cache: 'no-store', signal } : { cache: 'no-store' });
    return answerOf(r.status, await r.json());
  } catch { return { is: NO_ANSWER }; }
}

/** The door. `kept()` says whether this browser keeps something for an account (brain.js keptForAccount);
 *  `busy()` whether a sign-in by hand is on its way now;
 *  `say(line, caution)` puts the card's line up ('' takes it away) and is called only when the line
 *  changes; `caution` is true for the two lines that say what a guest's entry would forget;
 *  `someone(who)` takes a signed-in person in, and may answer false for "not now" (a sign-in by hand is
 *  on its way): the answer then stays owed until the page takes it; `nobody()` is the site saying nobody
 *  is signed in here.
 *
 *    ask()      the first ask, made once. A promise of the user, or null for nobody and for no answer.
 *               It never rejects, and the door never cuts this ask short.
 *    watch()    the card is coming up without an answer that took someone in: from here the door says
 *               what it hears, asks again, and delivers the first real answer.
 *    press()    the guest's door was pressed. True: go in as a guest. False: it was answered with what a
 *               guest's entry would forget (and the site is asked at once, unless an ask is on its way: with
 *               no answer yet, or once more after "nobody"), or swallowed, or the site has said who this is
 *               and the page has not taken them in yet (the page is asked again; a press is never a guest's
 *               entry then).
 *    sent()     a sign-in by hand is on its way: a warning on the card is taken back (the next press warns
 *               anew).
 *    offer()    the page is free again (the sign-in by hand ended without taking anyone in): an answer
 *               still owed is offered to `someone` again, and with no answer yet the site is asked at once;
 *               after "nobody", a warning on the card takes its words again. Nothing happens before watch().
 *    entered()  the person went in (any way): nothing more is asked or said. An ask already on its way
 *               may still answer, and once the card is the door's (watch()) "someone" is still delivered.
 *    stop()     everything ends. (The page itself never calls it.) */
export function createDoor({
  fetchFn = (...a) => fetch(...a),
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (t) => clearTimeout(t),
  win = typeof window === 'undefined' ? null : window,
  doc = typeof document === 'undefined' ? null : document,
  abortable = () => (typeof AbortController === 'undefined' ? null : new AbortController()),
  kept = () => false,
  busy = () => false,
  say = () => {},
  someone = () => {},
  nobody = () => {},
} = {}) {
  let first = null, askedAt = 0, firstEnded = false;       // the first ask
  let answer = null, delivered = false, held = false;
  let watching = false, listening = false, gone = false, ended = false;
  let again = false, stopped = false, parked = false, began = 0, tries = 0;   // asking again
  let inAir = null, waitTimer = null, silentTimer = null;
  let warnedAt = null, pressedAt = 0, warnTimer = null;    // the guest's door
  let line = '';

  const hidden = () => !!doc && doc.visibilityState === 'hidden';
  const sending = () => { try { return !!busy(); } catch { return false; } };
  const drop = (t) => { if (t !== null) clearTimer(t); return null; };
  const cut = (a) => { try { a.ctl?.abort(); } catch { /* nothing to cut */ } };

  // THE LINE is worked out from where the door stands, and said only when it changes.
  // (In every step below the door's own state and timers are set before the page is told. One thing could still leave
  // it half moved: a say() that throws just as "someone" lands. The page's own only sets a text and a class.)
  const lineNow = () => {
    if (ended || gone) return '';
    if (answer && answer.is === SOMEONE) return held ? SIGNING_IN_LINE : '';
    // what a guest's entry would forget, after what the site has said by now ("nobody" is old news while a sign-in by hand is on its way)
    if (warnedAt !== null) return answer && !sending() ? NOT_SIGNED_IN_LINE : WARNING_LINE;
    if (answer) return '';
    if (stopped) return STOPPED_LINE;
    return again ? WAITING_LINE : '';
  };
  const tell = () => { const l = lineNow(); if (l !== line) { line = l; say(l, l === WARNING_LINE || l === NOT_SIGNED_IN_LINE); } };

  // ONE ASK. It never throws and never rejects: whatever is not an answer is no answer.
  const one = (signal) => {
    let p;
    try { p = Promise.resolve(fetchFn('/api/auth/me', signal ? { cache: 'no-store', signal } : { cache: 'no-store' })); } catch (e) { p = Promise.reject(e); }
    return p.then(async (r) => {
      if (!r || r.status !== 200) return { is: NO_ANSWER };
      return answerOf(r.status, await r.json());
    }).catch(() => ({ is: NO_ANSWER }));
  };

  // the network is back, the tab is seen again, a press was warned, or a sign-in by hand ended: ask now (unless an ask
  // is on its way already), and the ten minutes begin afresh
  const wake = () => {
    if (!again || answer || gone || ended || hidden()) return;
    stopped = false; began = now(); tries = 0;
    if (!inAir) { waitTimer = drop(waitTimer); askAgain(); }
    tell();
  };
  const onOnline = () => wake();
  const onSeen = () => wake();
  const listen = () => {
    if (listening) return;
    listening = true;
    win?.addEventListener?.('online', onOnline);
    doc?.addEventListener?.('visibilitychange', onSeen);
  };
  const unlisten = () => {
    if (!listening) return;
    listening = false;
    win?.removeEventListener?.('online', onOnline);
    doc?.removeEventListener?.('visibilitychange', onSeen);
  };

  // everything the door holds is let go. An ask already on its way is cut only when `cutIt` says so.
  const letGo = (cutIt) => {
    waitTimer = drop(waitTimer); silentTimer = drop(silentTimer); warnTimer = drop(warnTimer);
    warnedAt = null; parked = false;
    if (inAir) { const a = inAir; inAir = null; clearTimer(a.limit); if (cutIt) cut(a); }
    unlisten();
  };

  // THE WARNING goes up, and is taken back after a while so the words on the card always match what a press does.
  const warn = () => {
    warnedAt = now();
    warnTimer = drop(warnTimer);
    warnTimer = setTimer(() => { warnTimer = null; warnedAt = null; tell(); }, PRESS_MAX_MS);
  };

  // THE FIRST REAL ANSWER WINS, whichever ask it came from; every later one is ignored (but a "someone" asked for after
  // a "nobody": askOnceMore, below).
  const deliver = () => {
    if (delivered || !answer || ended) return;
    delivered = true;
    tell();
    if (answer.is === SOMEONE) {
      // the page may say "not now" (false: a sign-in by hand is on its way). Then the answer stays owed:
      // offer() and press() ask the page again, and until it is taken a press is never a guest's entry
      if (someone(answer.who) === false) delivered = false;
      else if (held) { held = false; tell(); }
    } else if (!gone) nobody();
  };
  const settle = (o) => {
    if (answer || ended) return;
    const warned = warnedAt !== null;
    answer = o;
    // what was running ends; the time of the last press is kept, so a double click past an answer is still no yes
    letGo(true);
    if (warned && o.is === NOBODY) warn();                 // the words change with the answer, and have their own half minute
    if (watching) deliver(); else tell();                  // (not watching yet: watch() delivers it; a warning already said still follows the answer)
  };

  // "NOBODY" CAN BE OLD NEWS: they may have signed in from another tab since. So a press that is answered with the words
  // asks the site once more beside them, and a "someone" takes the place of the "nobody". Anything else changes nothing.
  const askOnceMore = () => {
    if (inAir || hidden()) return;
    const mine = { ctl: abortable(), limit: null };
    inAir = mine;
    const over = () => { if (inAir === mine) { inAir = null; clearTimer(mine.limit); } };
    mine.limit = setTimer(() => { over(); cut(mine); }, ASK_LIMIT_MS);
    one(mine.ctl ? mine.ctl.signal : null).then((o) => {
      over();
      if (ended || o.is !== SOMEONE || answer.is === SOMEONE) return;
      answer = null; delivered = false;                    // (this ask was sent after the "nobody", so it is the newer word)
      settle(o);
    });
  };

  // ASKING AGAIN. One at a time, each with its own limit; the waits grow, then hold.
  const wait = () => {
    const ms = tries < WAITS_MS.length ? WAITS_MS[tries] : THEN_EVERY_MS;
    tries += 1;
    waitTimer = setTimer(() => { waitTimer = null; askAgain(); }, ms);
  };
  function askAgain() {
    if (answer || gone || ended || stopped || inAir) return;
    if (hidden()) { parked = true; return; }               // a hidden tab asks nothing; it asks when it is seen again
    parked = false;
    const mine = { ctl: abortable(), limit: null };
    inAir = mine;
    const noAnswer = () => {
      if (inAir !== mine) return;                          // counted already (its limit), or the door has moved on
      inAir = null; clearTimer(mine.limit);
      // (looked at right after an ask failed, so "has not answered" is fresh when it is said)
      if (now() - began >= GIVE_UP_MS) { stopped = true; tell(); return; }
      wait();
    };
    mine.limit = setTimer(() => { cut(mine); noAnswer(); }, ASK_LIMIT_MS);
    // (a real answer counts whenever it comes, past its limit too: the site said it)
    one(mine.ctl ? mine.ctl.signal : null).then((o) => (o.is === NO_ANSWER ? noAnswer() : settle(o)));
  }
  const begin = (atOnce) => {
    if (again || answer || gone || ended) return;
    again = true; stopped = false; began = now(); tries = 0;
    silentTimer = drop(silentTimer);
    if (atOnce) askAgain(); else wait();
    tell();
  };

  function ask() {
    if (!first) {
      askedAt = now();
      const p = one(null);
      // (kept apart from the promise handed back, so nothing the page does with an answer can make that one reject)
      p.then((o) => {
        firstEnded = true;
        if (o.is !== NO_ANSWER) settle(o);
        else if (watching) begin(false);                   // it ended without an answer: say so, and ask again in a moment
      });
      first = p.then((o) => (o.is === SOMEONE ? o.who : null));
    }
    return first;
  }

  function watch() {
    if (watching || ended) return;
    watching = true;
    ask();
    // an answer that is already in is delivered in a moment, as a late one would be
    if (answer) { Promise.resolve().then(deliver); return; }
    if (gone) return;                                      // they went in before the card came up: only the ask already made can still answer
    listen();
    if (firstEnded) { begin(false); return; }
    // the first ask is still on its way: it has SILENT_MS from when it was made, then the door asks beside it
    silentTimer = setTimer(() => { silentTimer = null; begin(true); }, Math.max(0, SILENT_MS - (now() - askedAt)));
  }

  function press() {
    if (ended || gone || !first) return true;
    if (answer && answer.is === SOMEONE) {
      // THE SITE HAS SAID WHO THIS IS, and the page has not taken them in yet: a press is never a guest's entry
      if (delivered) return true;
      if (watching) {
        deliver();                                         // the page is asked again: free now, it takes them in as themselves
        if (!delivered && !held) { held = true; tell(); }  // still not now: the card says what it is waiting for
      }
      return false;
    }
    let has = false;
    try { has = !!kept(); } catch { has = false; }
    if (!has) return true;                                 // nothing here a guest's entry would forget
    const t = now(), since = t - pressedAt;
    pressedAt = t;                                         // every press counts as the last one, so a double click or a run of quick presses never becomes a yes (the page swallows a held key's repeats)
    if (warnedAt !== null && lineNow() === line) {         // the words are up and still the right ones (a sign-in by hand sent since, or one that ended, changes them)
      if (since < PRESS_MIN_MS) return false;
      if (t - warnedAt <= PRESS_MAX_MS) return true;
    }
    warn();
    wake();                                                // with no answer yet the site is asked now: its answer may be in before the second press
    if (answer) askOnceMore();                             // after "nobody" it is asked once more: they may have signed in from another tab since
    tell();
    return false;
  }

  function entered() {
    if (gone || ended) return;
    gone = true;
    letGo(false);
    tell();
  }

  // a sign-in by hand is on its way: that is another answer to what the words asked, so they are taken back (the next press warns anew)
  function sent() {
    if (warnedAt === null) return;
    warnTimer = drop(warnTimer); warnedAt = null;
    tell();
  }

  // the page is free again: an answer still owed is offered to it once more
  function offer() {
    if (!watching) return;
    if (!answer) { wake(); return; }                       // with no answer yet, the site is asked at once
    if (warnedAt !== null) { warn(); tell(); return; }     // (only after "nobody") the sign-in was refused: the words follow, with their own half minute
    deliver();
  }

  function stop() {
    if (ended) return;
    ended = true;
    letGo(true);
    tell();
  }

  return {
    ask, watch, press, entered, sent, offer, stop,
    get line() { return line; },
    get answer() { return answer ? answer.is : null; },
    get asking() { return again && !stopped && !answer && !gone && !ended; },
    get stopped() { return stopped && !answer && !gone && !ended; },
    get parked() { return parked; },
    get warning() { return warnedAt !== null; },
  };
}
