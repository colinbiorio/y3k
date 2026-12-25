// WHEN KODE'S PAGE TELLS THEM (24 Dec 2026): the notifications a coder's work earns while its person is elsewhere.
//
// Colin, 24 Dec 2026: "the most harmful glitch is that i keep leaving my computer running and i come back to see
// that the work has stopped for whatever reason." The reason is said in the conversation, on the computer. This says
// THAT it happened where they can see it from anywhere: the site's notifications (notices.mjs), which their phone
// reads too.
//
// HOW IT DECIDES (made over the same night, after two readers went through the first version: it told at the moment
// a thing happened or never, so the commonest leaving, a line sent and the room walked out of, with the limit
// reached half a minute later, was never told; and it kept one state for every conversation).
//  - IT HOLDS WHAT IS TRUE NOW and worth telling, one thing for each conversation and kind, with the moment it began:
//    a coder waiting on an answer; a turn that ended with nothing to carry it on; the plan's limit; a dropped
//    connection; keep going paused; the computer slept.
//  - A THING IS TOLD ONCE, when it has lasted long enough, they are away, and the site has kept it (a telling the
//    site did not take is tried again, a few times).
//  - IT IS LET GO UNTOLD when it stops being true first (they answered, the work went on), or when they were at the
//    page after it began: they saw it. A waiting coder is the one thing seeing does not settle: it still waits when
//    they leave.
//  - AWAY is the page hidden, or shown and not touched for two minutes, in every tab of kode they have open (the last
//    touch is kept where each tab reads it); a line they sent or said aloud is a touch.
//  - A KIND AND A FEW FACTS (src/notice-words.mjs): the folder's name and a time. Never a word of the conversation:
//    there is no field for one, here or on the site.
//  - NEVER the presence's hands (their asks are answered in the room). What is played back (a reconnect, a
//    conversation read from its file) says only whether a coder waits now: that is the page's state, not news.
//
// heard(e, s, { late }): one engine event (its `sid` tells conversations apart), with what the page holds then:
//   s = { where (the folder of the event's conversation), waiting (THAT conversation waits on an answer), hands (it is
//   the hands'), keep (the switch's state: { on, sid, paused, waiting }), keepWhere (the folder of the conversation keep
//   going carries), goesOn (work of that conversation goes on by itself: a task in the background), wake (its line armed
//   for the limit's reset: { state, until }) }.

export const ASK_MS = 60_000;          // a coder that has waited this long is told
export const SETTLE_MS = 5_000;        // a turn's end is told once nothing has carried it on for this long
export const IDLE_MS = 120_000;        // a page shown and not touched for this long is one nobody is at
export const CHECK_MS = 20_000;        // how often it looks again while something is not told yet
export const AGAIN_MS = 6 * 3600_000;  // a limit or a dropped connection, told once, is told again only after this long
export const TRIES = 5;                // times the site is asked to keep one before it is let go
export const TOUCH_KEY = 'y3k.kode.touched';   // the last touch, where every tab of kode reads it

// the last touch, kept for every tab (a number of milliseconds in the browser's own store; nothing of it leaves)
export function sharedTouch(store = globalThis.localStorage) {
  return {
    get() { try { const t = Number(store?.getItem(TOUCH_KEY)); return Number.isFinite(t) ? t : 0; } catch { return 0; } },
    set(t) { try { store?.setItem(TOUCH_KEY, String(t)); } catch { /* a page that keeps nothing */ } },
  };
}

export function createAway({ post, now = Date.now, hidden = () => globalThis.document?.visibilityState === 'hidden',
  later = (fn, ms) => setTimeout(fn, ms), never = (x) => clearTimeout(x), shared = null } = {}) {
  let touchedAt = now(), wrote = 0, timer = null;
  const things = new Map();    // key → { kind, facts, at, due, sees, told, toldAt, tries, busy }
  const running = new Set();   // conversations with a turn under way
  const refused = new Set();   // conversations whose turn the plan's limit refused: decided at that turn's end
  const keeps = new Set();     // the keys keep going's own things are held under

  const elsewhere = () => { const t = shared ? shared.get() : 0; return t > 0 && t <= now() + 5000 ? t : 0; };
  const lastTouch = () => Math.max(touchedAt, elsewhere());
  // Hidden, they are away unless another tab of kode was touched since this one was; shown, once nothing has been
  // touched anywhere for two minutes.
  const away = () => {
    const other = elsewhere();
    if (hidden()) return !(other > touchedAt && now() - other < IDLE_MS);
    return now() - Math.max(touchedAt, other) >= IDLE_MS;
  };
  const touch = () => { touchedAt = now(); if (shared && touchedAt - wrote > 10_000) { wrote = touchedAt; shared.set(touchedAt); } };
  const at = (where) => (where ? { where } : {});
  const carried = (k, sid) => !!k?.on && !k.paused && !!k.waiting && (!k.sid || k.sid === sid);

  // Something is true now. One already held under that name is the same thing: its facts are brought up to date while
  // it is not told yet, and it is never told twice. `sees`: their being at the page after it began settles it.
  function put(key, kind, facts, delay = 0, sees = true) {
    const was = things.get(key);
    if (was) { if (!was.told) { was.kind = kind; was.facts = facts; } return was; }
    const th = { kind, facts, at: now(), due: now() + delay, sees, told: false, toldAt: 0, tries: 0, busy: false };
    things.set(key, th);
    if (things.size > 200) for (const [k, x] of things) { if (x.told) things.delete(k); if (things.size <= 150) break; }
    return th;
  }
  const drop = (key) => { things.delete(key); };
  const arm = () => { if (!timer) timer = later(() => { timer = null; check(); }, CHECK_MS); };

  function check() {
    let open = false, t = 0, last = 0, gone = null;
    for (const th of things.values()) {
      if (th.told || th.busy) continue;
      if (!t) { t = now(); last = lastTouch(); }
      if (th.sees && last > th.at) { th.told = true; th.toldAt = t; continue; }   // they were at the page after it began
      if (t < th.due) { open = true; continue; }
      if (gone === null) gone = away();
      if (!gone) { open = true; continue; }
      th.busy = true;
      Promise.resolve().then(() => post(th.kind, th.facts)).then((ok) => ok !== false, () => false).then((ok) => {
        th.busy = false;
        if (ok || ++th.tries >= TRIES) { th.told = true; th.toldAt = now(); } else arm();
      });
    }
    if (open) arm();
  }

  // keep going, as it stands: paused for good is told; while it waits it carries its conversation on by itself, and
  // a limit or a dropped connection it waits out is told once for as long as that lasts
  function keepNow(s) {
    const k = s.keep, sid = k?.sid ?? '', where = at(s.keepWhere ?? s.where);
    if (!k?.on) { for (const key of keeps) drop(key); keeps.clear(); return; }
    const hold = (key, kind, facts) => {
      const th = things.get(key);
      if (th?.told && now() - th.toldAt >= AGAIN_MS) drop(key);
      keeps.add(key); put(key, kind, facts);
    };
    if (k.paused === 'errors' || k.paused === 'ended') { drop('done:' + sid); hold('paused:' + sid, 'kode.paused', { ...where, why: k.paused }); return; }
    drop('paused:' + sid);
    if (k.paused) return;                         // their own stop, or the hands': they know
    if (!k.waiting) return;                       // (a limit or a connection it was waiting out stays told until a turn ends well)
    drop('done:' + sid);                          // it carries this conversation on by itself
    const until = Number.isFinite(k.waiting.until) ? { until: k.waiting.until } : {};
    if (k.waiting.reason === 'limit') hold('limit:' + sid, 'kode.limit', { ...where, ...until, auto: true });
    else if (k.waiting.reason === 'net') hold('net:' + sid, 'kode.net', { ...where, ...until });
  }

  return {
    // they moved, typed or pressed something on the page, or came back to it
    touched: touch,
    heard(e, s, { late = false } = {}) {
      if (!e || !s || s.hands) return;
      const sid = e.sid ?? '';
      // a coder waiting on an answer is what the page holds now, played back or not: told once it has waited a minute
      if (e.sid) { if (s.waiting) put('ask:' + sid, 'kode.ask', at(s.where), ASK_MS, false); else drop('ask:' + sid); }
      if (late) { check(); return; }
      switch (e.type) {
        case 'message.user': if (!e.auto && !e.by) touch(); break;   // a line of their own, typed or said aloud: they are here
        case 'turn.started': running.add(sid); refused.delete(sid); drop('done:' + sid); break;
        case 'usage.limits': if (e.status === 'rejected') refused.add(sid); break;
        case 'turn.ended': {
          running.delete(sid);
          const was = refused.delete(sid);
          if (e.status === 'success') { drop('limit:' + sid); drop('net:' + sid); }   // what it was waiting out is over
          // their own stop; a turn that ended on a question (told as one); work that goes on by itself
          if (e.status === 'interrupted' || s.waiting || s.goesOn || carried(s.keep, sid)) break;
          const reset = s.wake?.state === 'armed' ? s.wake.until ?? s.wake.resetsAt : null;
          const armed = Number.isFinite(reset) ? { until: reset, auto: true } : null;
          if ((was && e.status === 'error') || armed) put('limit:' + sid, 'kode.limit', { ...at(s.where), ...(armed || {}) }, SETTLE_MS);
          else put('done:' + sid, 'kode.done', { ...at(s.where), ...(e.status === 'error' ? { ok: false } : {}) }, SETTLE_MS);
          break;
        }
        // a conversation that dies in the middle of a turn has no turn's end to tell
        case 'session.ended':
          drop('ask:' + sid); refused.delete(sid);
          if (running.delete(sid) && e.reason !== 'stopped' && e.reason !== 'exited' && !carried(s.keep, sid)) put('done:' + sid, 'kode.done', { ...at(s.where), ok: false }, SETTLE_MS);
          break;
        // its line is armed for the limit's reset: it goes on by itself then, which is said instead of an end
        case 'wake.changed': {
          const d = things.get('done:' + sid), l = things.get('limit:' + sid), reset = e.until ?? e.resetsAt;
          if (e.state === 'armed' && ((d && !d.told) || (l && !l.told))) {
            drop('done:' + sid);
            put('limit:' + sid, 'kode.limit', { ...at(s.where), ...(Number.isFinite(reset) ? { until: reset, auto: true } : {}) }, SETTLE_MS);
          }
          break;
        }
        case 'keep.changed': keepNow(s); break;
        // the computer slept though there was work (y3kode 0.3.52 says so when it wakes)
        case 'notice':
          if (e.code === 'slept') put('slept:' + (Number.isFinite(e.to) ? e.to : now()), 'kode.slept', Number.isFinite(e.from) && Number.isFinite(e.to) && e.to > e.from ? { from: e.from, to: e.to } : {});
          break;
        default:
      }
      check();
    },
    stop() { if (timer) { never(timer); timer = null; } },
  };
}
