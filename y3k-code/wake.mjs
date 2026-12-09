// AFTER A LIMIT, GO ON BY ITSELF (0.3.27). Colin, 7 Dec 2026: "we need a way to automatically keep u going when the
// rate resets lmao, keep going and add that when you can".
//
// Keep going (keep.mjs) waits out the plan's limit, but only while its switch is on, and it does much more besides (it
// chooses work when nothing is asked). This is the narrow part alone, and only when the person has said so: when the
// plan's limit refuses a conversation they are working in, and keep going is not on for it, y3kode says one line to
// it when the limit resets (its own line, WAKE_LINE, drawn as an automatic line and never the person's) and,
// if the conversation has ended by then, picks it up first. One line for each refusal.
//
// A REFUSAL is a turn that ends in an error naming the limit (LIMIT_TEXT); the plan saying it refused (usage.limits
// 'rejected'), or its windows full, while a turn runs and that turn then ends in an error (a turn can go on, on the
// next model, after one model's limit: 0.3.15); or either while only a background task runs. The line goes at the
// reset plus a little grace (limitUntil + KEEP_GRACE_MS), or, with no reset known, a quarter of an hour on
// (KEEP_RETRY_MS).
//
// WHETHER IT DOES IS THE PERSON'S CHOICE, asked in the house's way (always · just this time · no). The page offers it
// where the refusal is shown ('wake.changed', state 'offered'); "just this time" arms that refusal (wake.arm);
// "always" is kept here, in the engine's settings, for the account the conversation belongs to (its owner hash), so
// it acts with no page open, and it arms each refusal of that account's conversations by itself (wake.set). An offer
// nobody took is gone at the reset.
// CALLED OFF by a line of the person's before the reset (they are back), by stopping the conversation, by keep going
// taken on for it, or by "no" / "cancel" (wake.cancel).
// NEVER: the presence's hands or a second opinion; anything that spends (its line is automatic, so rapid is switched
// off and ultracode held first, engine.mjs holdForKeep); more than three of its own lines refused in a row (then it
// offers again instead of going on).

import { LIMIT_TEXT, limitUntil, KEEP_GRACE_MS, KEEP_RETRY_MS, KEEP_BUSY_MS, KEEP_RESTART_MS } from './keep.mjs';

// ITS ONE LINE (8 Dec 2026): its own, never keep going's GO_ON (which chooses new work when nothing is left, and ships):
// this one goes on with what the limit cut off and stops at a clean point, as the sheet (kode's WAKE_NOTE) and the
// terms (legal.html #terms-wake) say, word for word.
export const WAKE_LINE = '[after the limit] The plan\'s limit has reset. Go on from where it stopped you: pick up any background work it cut off, and carry the task on to a clean point. If everything was already done, say so and stop.';
export const WAKE_FAILS = 3;              // its own lines refused in a row: it stops arming by itself
export const WAKE_RECENT_MS = 120_000;    // the plan refused this recently: a turn ending in an error was that refusal

// createWaker → { onEvent, arm, cancel, setAlways, status, stopped, follow, init, dispose }
// keeping(sid): keep going is on for that conversation. revive(sid): pick an ended conversation up → { ok, sid }.
// send(s, text, attachments, handoff, auto): engine.mjs send. setTimer/clearTimer: for tests, a clock of their own.
// hold(s, still): what the engine puts down before a line that is not the person's (rapid, ultracode: engine.mjs
// holdForKeep); still() says whether the line is still to go, so a hold called off half way puts down no more.
// held(sid): the person is going back in that conversation right now (engine.mjs session.rewind): it looks again.
export function createWaker({ config = () => ({}), setConfig = () => {}, now = () => Date.now(), emit = () => {}, notice = () => {}, sessions = new Map(),
  ownerOf = () => null, keeping = () => false, revive = async () => ({ ok: false }), send = async () => ({ ok: true }), hold = async () => {}, held = () => false, audit = null,
  graceMs = KEEP_GRACE_MS, retryMs = KEEP_RETRY_MS, busyMs = KEEP_BUSY_MS, restartMs = KEEP_RESTART_MS, fails = WAKE_FAILS,
  setTimer = (fn, ms) => { const t = setTimeout(fn, ms); t.unref?.(); return t; }, clearTimer = (t) => clearTimeout(t) } = {}) {
  const limits = new Map();      // sid → { resetsAt, at, rejected }: what the plan last said for it
  const tasks = new Map();       // sid → the background tasks running in it
  const suspect = new Map();     // sid → { resetsAt }: refused or full while a turn ran; how the turn ends decides
  const pending = new Map();     // sid → { resetsAt, until, by: null | 'once' | 'always', cwd, provider }
  const timers = new Map();      // sid → its timer
  const ours = new Set();        // sids whose running turn is one of its own lines
  const shots = new Map();       // sid → its own lines refused in a row
  let disposed = false;

  const cfg = () => config()?.wake || {};
  const keyOf = (ownerH) => ownerH || '';   // a conversation begun before accounts: the key of no account
  const alwaysFor = (ownerH) => cfg().always?.[keyOf(ownerH)] === true;
  // (its notices are said to the account whose conversation it is, and to no other's pages: 8 Dec 2026)
  const whose = (sid) => ({ ownerH: ownerOf(sid) || null });
  const visible = (sid, ownerH) => { const h = ownerOf(sid); return !h || h === (ownerH || null); };
  function persist() {
    const armed = {};
    for (const [sid, p] of pending) if (p.by && !p.firing) armed[sid] = { until: p.until, resetsAt: p.resetsAt, by: p.by, cwd: p.cwd, provider: p.provider };
    try { setConfig({ ...cfg(), armed }); } catch { /* it still goes on for this run */ }
  }
  const view = (sid) => {
    const p = pending.get(sid);
    return p ? { state: p.by ? 'armed' : 'offered', resetsAt: p.resetsAt, until: p.until, by: p.by } : { state: 'none', resetsAt: null, until: null, by: null };
  };
  const say = (sid, why = null) => emit({ type: 'wake.changed', sid, ...view(sid), ...(why ? { why } : {}) });
  const untilFor = (resetsAt) => (resetsAt && resetsAt > now() ? resetsAt + graceMs : now() + retryMs);
  function unschedule(sid) { const t = timers.get(sid); if (t) { clearTimer(t); timers.delete(sid); } }
  function schedule(sid) {
    unschedule(sid);
    const p = pending.get(sid);
    if (disposed || !p || p.firing) return;   // (one on its way is not timed again: fire() sees it through)
    timers.set(sid, setTimer(() => {
      timers.delete(sid);
      // (an error in here is said, not swallowed: a line that silently never goes is worse than none)
      fire(sid).catch((e) => notice(`It could not go on by itself: ${String(e?.message || e).slice(0, 200)}`, 'error', 'wake', whose(sid)));
    }, Math.max(0, p.until - now())));
  }

  // A REFUSAL by the plan's limit, in a conversation of the person's: offered, or armed where they said "always"
  function refused(s, resetsAt) {
    if (disposed || !s || s.hands || s.aside || keeping(s.sid)) return;
    const known = resetsAt && resetsAt > now() ? resetsAt : null;
    const cur = pending.get(s.sid);
    if (cur) {
      // the same refusal, said twice (the plan's word, then the turn's end): its reset, if newly known, and no more
      if (known && known !== cur.resetsAt) { cur.resetsAt = known; cur.until = untilFor(known); schedule(s.sid); if (cur.by) persist(); say(s.sid); }
      return;
    }
    pending.set(s.sid, { resetsAt: known, until: untilFor(known), by: null, cwd: s.cwd, provider: s.provider });
    audit?.write('wake.offer', { sid: s.sid, resetsAt: known });
    if (alwaysFor(ownerOf(s.sid)) && (shots.get(s.sid) | 0) < fails) { arm(s.sid, 'always'); return; }
    schedule(s.sid);   // an offer nobody takes is gone at the reset
    say(s.sid);
  }

  function arm(sid, by = 'once') {
    const p = pending.get(sid);
    if (!p) return { ok: false, code: 'nothing', error: 'Nothing to go on from: the plan\'s limit has not stopped this conversation, or it has reset.' };
    if (keeping(sid)) return { ok: false, code: 'keep', error: 'Keep going is on for this conversation: it goes on when the limit lifts.' };
    p.by = by;
    schedule(sid);
    persist();
    audit?.write('wake.arm', { sid, until: p.until, by });
    say(sid);
    return { ok: true, sid, ...view(sid) };
  }

  function cancel(sid, why = 'cancel') {
    if (!pending.has(sid)) return false;
    const was = pending.get(sid);
    pending.delete(sid);
    unschedule(sid);
    if (was.by) persist();
    audit?.write('wake.cancel', { sid, why });
    say(sid, why);
    return true;
  }

  async function fire(sid) {
    const p = pending.get(sid);
    if (disposed || !p) return;
    if (!p.by) { pending.delete(sid); say(sid, 'reset'); return; }   // an offer nobody took
    if (keeping(sid)) { cancel(sid, 'keep'); return; }
    // (9 Dec 2026) the person is going back in it at this moment: look again when that is done (a going back that
    // comes up calls this off; one that does not leaves it as it was)
    if (held(sid)) { p.until = now() + busyMs; schedule(sid); persist(); say(sid); return; }
    let s = sessions.get(sid);
    const live = !!s && s.adapter?.state !== 'ended';
    // (the presence's hands are never woken, whatever armed it: keep.mjs's rule. 8 Dec 2026)
    if (live && s.hands) { cancel(sid, 'hands'); return; }
    // a turn is on, or it waits on the person (a permission, a question): look again in a minute
    if (live && ['running', 'waiting'].includes(s.adapter?.state)) { p.until = now() + busyMs; schedule(sid); persist(); say(sid); return; }
    // ON ITS WAY (8 Dec 2026): the entry stays, marked, until the line is sent, so a cancel, a stop, an Esc or a line
    // of the person's while the conversation is picked up still calls it off (and moves with it, follow)
    p.firing = true;
    persist();   // (one on its way is not kept on disk: an engine that goes down now does not send it twice)
    if (!live) {
      let r = null;
      try { r = await revive(sid); } catch (e) { r = { ok: false, error: String(e?.message || e) }; }
      s = r?.ok ? sessions.get(r.sid) : null;
      const at = pending.get(sid) === p ? sid : s && pending.get(s.sid) === p ? s.sid : null;
      if (!at) return;   // called off while it was picked up: cancel() has said so
      pending.delete(at);
      if (!s) {
        audit?.write('wake.cancel', { sid, why: 'gone' });
        say(sid, 'gone');
        notice(`It did not go on by itself: the conversation could not be picked up (${String(r?.error || 'it is gone').slice(0, 160)}).`, 'error', 'wake', whose(sid));
        return;
      }
      // what was picked up turned out to be the presence's hands: no line goes into it
      if (s.hands) { audit?.write('wake.cancel', { sid, why: 'hands' }); say(sid, 'hands'); return; }
      // a turn began while it was picked up (the person's own line): theirs, not a line of its own on top
      if (['running', 'waiting'].includes(s.adapter?.state)) { audit?.write('wake.cancel', { sid, why: 'back' }); say(sid, 'back'); return; }
    } else {
      // (9 Dec 2026) what the person chose for their own lines is put down before this one goes, which can take a
      // moment (rapid, ultracode); a line of theirs landing in that moment still calls this off, as on the way up.
      // Before, the entry was gone by then, and their line was followed by this one.
      try { await hold(s, () => pending.get(sid) === p); } catch { /* send holds again, and says what it could not */ }
      if (pending.get(sid) !== p) {
        // called off meanwhile: cancel() has said so. Or it moved with the conversation under a new id while the
        // hold was put down (nothing does that today): then it is let go there, never left on its way for good.
        for (const [k, v] of [...pending]) if (v === p) { pending.delete(k); unschedule(k); audit?.write('wake.cancel', { sid: k, why: 'moved' }); say(k, 'moved'); }
        return;
      }
      pending.delete(sid);   // one line for the refusal: taken now, whatever follows
    }
    ours.add(s.sid);
    audit?.write('wake.send', { sid: s.sid, ...(s.sid !== sid ? { of: sid } : {}), by: p.by });
    say(sid, 'sent');
    // (a line that did not go, the person having spoken first: the turn that follows is theirs, not one of its own)
    try { const r = await send(s, WAKE_LINE, [], null, 'wake'); if (r && r.ok === false) ours.delete(s.sid); }
    catch (e) { ours.delete(s.sid); notice(`It could not go on by itself: ${String(e?.message || e).slice(0, 200)}`, 'error', 'wake', whose(s.sid)); }
  }

  // The conversation went on under a new id (picked up, revived): what was armed for it goes with it
  function follow(oldSid, newSid) {
    if (!newSid || oldSid === newSid || !pending.has(oldSid) || pending.has(newSid)) return;
    if (sessions.get(newSid)?.hands) return;
    pending.set(newSid, pending.get(oldSid));
    pending.delete(oldSid);
    unschedule(oldSid);
    if (shots.has(oldSid)) { shots.set(newSid, shots.get(oldSid)); shots.delete(oldSid); }
    schedule(newSid);
    persist();
    say(oldSid, 'moved');
    say(newSid);
  }

  function onEvent(s, ev) {
    if (disposed || !s) return;
    const sid = s.sid;
    switch (ev.type) {
      case 'usage.limits': {
        const resetsAt = limitUntil(ev);
        const rejected = ev.status === 'rejected';
        if (resetsAt) limits.set(sid, { resetsAt, at: now(), rejected });
        else if (!rejected) limits.delete(sid);
        else limits.set(sid, { resetsAt: null, at: now(), rejected });
        const running = ['running', 'waiting'].includes(s.adapter?.state);
        const background = (tasks.get(sid)?.size || 0) > 0;
        // (usage credits on carry a full window: nothing is refused)
        const full = !!resetsAt && ev.credits?.on !== true;
        if (running && (rejected || full)) suspect.set(sid, { resetsAt: resetsAt || suspect.get(sid)?.resetsAt || null });
        else if (background && (rejected || full)) refused(s, resetsAt);
        break;
      }
      case 'subagent.started':
        if (ev.background && ev.taskId) { if (!tasks.has(sid)) tasks.set(sid, new Set()); tasks.get(sid).add(ev.taskId); }
        break;
      case 'subagent.ended':
        tasks.get(sid)?.delete(ev.taskId);
        break;
      case 'turn.ended': {
        const l = limits.get(sid);
        const byLimit = ev.status === 'error' && (LIMIT_TEXT.test(String(ev.error || '')) || (!!l?.rejected && now() - l.at < WAKE_RECENT_MS));
        const sus = suspect.get(sid);
        suspect.delete(sid);
        if (ours.delete(sid)) shots.set(sid, byLimit ? (shots.get(sid) | 0) + 1 : 0);
        if (byLimit || (sus && ev.status === 'error')) refused(s, (l?.resetsAt && l.resetsAt > now() ? l.resetsAt : null) || sus?.resetsAt || null);
        break;
      }
      case 'message.user':
        // the person is back: whatever was waiting for the reset is theirs again
        if (!ev.auto) { shots.delete(sid); cancel(sid, 'back'); }
        break;
      case 'session.ended':
        tasks.delete(sid); suspect.delete(sid); ours.delete(sid);
        break;
      default: break;
    }
  }

  return {
    onEvent, arm, cancel, follow,
    // the person stopped the conversation
    stopped: (sid) => cancel(sid, 'stopped'),
    // ACCOUNT BY ACCOUNT. "Always" for the account asking (its owner hash), and the offers and armed lines of its own
    // conversations (and of those begun before accounts, as session.list shows them); never another account's.
    status(ownerH = null) {
      const entries = [...pending.keys()].filter((sid) => visible(sid, ownerH)).map((sid) => ({ sid, ...view(sid) }));
      return { always: alwaysFor(ownerH), entries };
    },
    setAlways(ownerH, on) {
      const all = { ...(cfg().always || {}) };
      if (on) all[keyOf(ownerH)] = true; else delete all[keyOf(ownerH)];
      try { setConfig({ ...cfg(), always: all }); } catch { /* it still holds for this run */ }
      audit?.write('wake.set', { always: !!on, account: !!ownerH });
      // "always" said where a refusal is offered arms it too, and every other one of this account's
      if (on) for (const [sid, p] of [...pending]) if (!p.by && visible(sid, ownerH)) arm(sid, 'always');
      return { ok: true, always: alwaysFor(ownerH) };
    },
    // the engine came up: what was armed before it went down goes on (an engine that was down at the reset goes on
    // soon after it is back)
    init() {
      const armed = cfg().armed || {};
      for (const [sid, a] of Object.entries(armed)) {
        if (!a || !['once', 'always'].includes(a.by) || typeof a.until !== 'number') continue;
        pending.set(sid, { resetsAt: typeof a.resetsAt === 'number' ? a.resetsAt : null, until: Math.max(a.until, now() + restartMs), by: a.by, cwd: a.cwd || null, provider: a.provider || null });
        schedule(sid);
      }
    },
    // the engine is going down: nothing more is sent, and what is armed stays on disk for the next one (init)
    dispose() { disposed = true; for (const t of timers.values()) clearTimer(t); timers.clear(); },
  };
}
