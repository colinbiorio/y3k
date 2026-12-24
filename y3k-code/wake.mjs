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
// CALLED OFF by a line of the person's before the reset (they are back), by stopping the conversation (or every one:
// the y3k app's "Stop every coding session", 0.3.42), by keep going taken on for it, or by "no" / "cancel" (wake.cancel).
// NEVER: the presence's hands or a second opinion; anything that spends (its line is automatic, so rapid is switched
// off and ultracode held first, engine.mjs holdForKeep); more than three of its own lines refused in a row (then it
// offers again instead of going on).
//
// ONE MODEL'S OWN LIMIT (0.3.37). A refusal that names one model's own limit ("You've hit your Fable limit · resets
// …"), in a Claude Code conversation on that model, is not waited out: that limit can last days, and a line at a
// guessed reset is refused again. Where the person said so, y3kode moves the conversation one step down keep going's
// ladder (keep.mjs MODEL_STEPS: Fable, Opus, Sonnet, Haiku) a few seconds after the refusal, as the picker would, and
// then sends its line for that (wakeStepLine), which names both models. Its yes is its own: the sheet for it names the
// move, so "always" for the reset's line does not cover it; it is kept for the account beside that one (steps), and
// "ask me each time" takes both back. It never moves back by itself (the picker shows the model; the person moves
// it). A model the person chooses before it moves calls it off; one chosen while it moves wins (theirs is put back
// over its move, and no line goes).

import { LIMIT_TEXT, limitUntil, KEEP_GRACE_MS, KEEP_RETRY_MS, KEEP_BUSY_MS, KEEP_RESTART_MS, MODEL_STEPS, MODEL_NAMES, STEP_MS, limitFamily, famModel } from './keep.mjs';

// ITS ONE LINE (8 Dec 2026): its own, never keep going's GO_ON (which chooses new work when nothing is left, and ships):
// this one goes on with what the limit cut off and stops at a clean point, as the sheet (kode's WAKE_NOTE) and the
// terms (legal.html #terms-wake) say, word for word.
export const WAKE_LINE = '[after the limit] The plan\'s limit has reset. Go on from where it stopped you: pick up any background work it cut off, and carry the task on to a clean point. If everything was already done, say so and stop.';
// ITS LINE AFTER A STEP (0.3.37): the same ask, told what changed and why; word for word in the sheet (kode's
// WAKE_STEP_NOTE) and the terms (legal.html #terms-wake).
export function wakeStepLine(from, to) {
  return `[after the limit] ${MODEL_NAMES[from] || from}'s own limit was reached, so y3kode moved this conversation to ${MODEL_NAMES[to] || to}. `
    + 'Go on from where it stopped you: pick up any background work it cut off, and carry the task on to a clean point. If everything was already done, say so and stop.';
}
// A step remembered on disk, if it is whole: one rung down the ladder
export function wholeStep(x) {
  const i = MODEL_STEPS.indexOf(x?.from);
  return i >= 0 && i < MODEL_STEPS.length - 1 && x.to === MODEL_STEPS[i + 1] ? { from: x.from, to: x.to } : null;
}
export const WAKE_FAILS = 3;              // its own lines refused in a row: it stops arming by itself
export const WAKE_RECENT_MS = 120_000;    // the plan refused this recently: a turn ending in an error was that refusal

// createWaker → { onEvent, arm, cancel, setAlways, status, stopped, stoppedAll, follow, init, dispose }
// keeping(sid): keep going is on for that conversation. revive(sid): pick an ended conversation up → { ok, sid }.
// send(s, text, attachments, handoff, auto): engine.mjs send. setTimer/clearTimer: for tests, a clock of their own.
// hold(s, still): what the engine puts down before a line that is not the person's (rapid, ultracode: engine.mjs
// holdForKeep); still() says whether the line is still to go, so a hold called off half way puts down no more.
// held(sid): the person is going back in that conversation right now (engine.mjs session.rewind): it looks again.
// setModel(s, model) → { ok, error }, modelOf(s): the model chosen for it (0.3.37, the step; without setModel, none).
export function createWaker({ config = () => ({}), setConfig = () => {}, now = () => Date.now(), emit = () => {}, notice = () => {}, sessions = new Map(),
  ownerOf = () => null, keeping = () => false, revive = async () => ({ ok: false }), send = async () => ({ ok: true }), hold = async () => {}, held = () => false, audit = null,
  setModel = null, modelOf = null,
  graceMs = KEEP_GRACE_MS, retryMs = KEEP_RETRY_MS, busyMs = KEEP_BUSY_MS, restartMs = KEEP_RESTART_MS, fails = WAKE_FAILS, stepMs = STEP_MS,
  setTimer = (fn, ms) => { const t = setTimeout(fn, ms); t.unref?.(); return t; }, clearTimer = (t) => clearTimeout(t) } = {}) {
  const limits = new Map();      // sid → { resetsAt, at, rejected }: what the plan last said for it
  const tasks = new Map();       // sid → the background tasks running in it
  const suspect = new Map();     // sid → { resetsAt }: refused or full while a turn ran; how the turn ends decides
  const pending = new Map();     // sid → { resetsAt, until, by: null | 'once' | 'always', cwd, provider, step?: { from, to } }
  const timers = new Map();      // sid → its timer
  const ours = new Set();        // sids whose running turn is one of its own lines
  const shots = new Map();       // sid → its own lines refused in a row
  const moving = new Map();      // sid → { model, picked? }: a step's move on its way (stepModel)
  let disposed = false;

  const cfg = () => config()?.wake || {};
  const keyOf = (ownerH) => ownerH || '';   // a conversation begun before accounts: the key of no account
  const alwaysFor = (ownerH) => cfg().always?.[keyOf(ownerH)] === true;
  const stepsFor = (ownerH) => cfg().steps?.[keyOf(ownerH)] === true;   // (0.3.37) "always" for the step: its own
  // (its notices are said to the account whose conversation it is, and to no other's pages: 8 Dec 2026)
  const whose = (sid) => ({ ownerH: ownerOf(sid) || null });
  const visible = (sid, ownerH) => { const h = ownerOf(sid); return !h || h === (ownerH || null); };
  function persist() {
    const armed = {};
    for (const [sid, p] of pending) if (p.by && !p.firing) armed[sid] = { until: p.until, resetsAt: p.resetsAt, by: p.by, cwd: p.cwd, provider: p.provider, ...(p.step ? { step: p.step } : {}) };
    try { setConfig({ ...cfg(), armed }); } catch { /* it still goes on for this run */ }
  }
  const view = (sid) => {
    const p = pending.get(sid);
    return p ? { state: p.by ? 'armed' : 'offered', resetsAt: p.resetsAt, until: p.until, by: p.by, ...(p.step ? { step: p.step } : {}) } : { state: 'none', resetsAt: null, until: null, by: null };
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

  // (0.3.37) One model's own limit, in a Claude Code conversation on that model, with a model below it: { from, to }.
  // A refusal naming a model the conversation is not on, as far as it knows, is not this conversation's to step.
  function stepFor(s, error) {
    if (!setModel || s.provider !== 'claude' || s.hands) return null;
    const from = limitFamily(error);
    const i = MODEL_STEPS.indexOf(from);
    if (i < 0 || i >= MODEL_STEPS.length - 1) return null;
    let on = null;
    try { on = famModel(modelOf?.(s)); } catch { /* not known: the refusal's word is taken */ }
    return on && on !== from ? null : { from, to: MODEL_STEPS[i + 1] };
  }
  const mayArm = (sid, p) => (p.step ? stepsFor : alwaysFor)(ownerOf(sid)) && (shots.get(sid) | 0) < fails;

  // A REFUSAL by the plan's limit, in a conversation of the person's: offered, or armed where they said "always"
  function refused(s, resetsAt, error = null) {
    if (disposed || !s || s.hands || s.aside || keeping(s.sid)) return;
    const known = resetsAt && resetsAt > now() ? resetsAt : null;
    const step = stepFor(s, error);
    const cur = pending.get(s.sid);
    if (cur) {
      // (0.3.37) an offer the plan's word made first, whose turn then ended naming one model's own limit: a step
      if (step && !cur.step && !cur.by && !cur.firing) { cur.step = step; if (mayArm(s.sid, cur)) { arm(s.sid, 'always'); return; } say(s.sid); }
      // the same refusal, said twice (the plan's word, then the turn's end): its reset, if newly known, and no more
      // (a step armed goes a few seconds on, whatever the reset: arm)
      if (known && known !== cur.resetsAt) {
        cur.resetsAt = known;
        if (!(cur.step && cur.by)) { cur.until = untilFor(known); schedule(s.sid); }
        if (cur.by) persist();
        say(s.sid);
      }
      return;
    }
    const p = { resetsAt: known, until: untilFor(known), by: null, cwd: s.cwd, provider: s.provider, ...(step ? { step } : {}) };
    pending.set(s.sid, p);
    audit?.write('wake.offer', { sid: s.sid, resetsAt: known, ...(step ? { from: step.from, to: step.to } : {}) });
    if (mayArm(s.sid, p)) { arm(s.sid, 'always'); return; }
    schedule(s.sid);   // an offer nobody takes is gone at the reset
    say(s.sid);
  }

  // to: the model the person's sheet said it would move to (null: the reset's sheet, which moves none)
  function arm(sid, by = 'once', to = null) {
    const p = pending.get(sid);
    if (!p) return { ok: false, code: 'nothing', error: 'Nothing to go on from: the plan\'s limit has not stopped this conversation, or it has reset.' };
    if (keeping(sid)) return { ok: false, code: 'keep', error: 'Keep going is on for this conversation: it goes on when the limit lifts.' };
    // (0.3.37) a yes is to what its sheet showed: the reset's sheet never arms a step, nor a step's sheet anything but
    // that step (an offer that became a step while its sheet was open; a page from before steps. A second reader)
    if (by === 'once' && (p.step?.to ?? null) !== (to ?? null)) return { ok: false, code: 'changed', error: 'The offer changed while you were answering it, so nothing was armed: look at it again.' };
    if (p.firing) return { ok: true, sid, ...view(sid) };   // (on its way already: nothing to arm)
    p.by = by;
    // (0.3.37) a step goes a few seconds on, not at the reset: the model below is not refused
    if (p.step) p.until = now() + stepMs;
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
    if (!p.by) { pending.delete(sid); say(sid, p.step ? 'lapsed' : 'reset'); return; }   // an offer nobody took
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
    let key = sid;   // where the entry is while it is on its way (picked up under a new id: there)
    if (!live) {
      let r = null;
      try { r = await revive(sid); } catch (e) { r = { ok: false, error: String(e?.message || e) }; }
      s = r?.ok ? sessions.get(r.sid) : null;
      const at = pending.get(sid) === p ? sid : s && pending.get(s.sid) === p ? s.sid : null;
      if (!at) return;   // called off while it was picked up: cancel() has said so
      key = at;
      if (!s) {
        pending.delete(at);
        audit?.write('wake.cancel', { sid, why: 'gone' });
        say(at, 'gone');
        notice(`It did not go on by itself: the conversation could not be picked up (${String(r?.error || 'it is gone').slice(0, 160)}).`, 'error', 'wake', whose(sid));
        return;
      }
      // what was picked up turned out to be the presence's hands: no line goes into it
      // (said where the entry is now, the conversation picked up: its page showed it armed there. A second reader)
      if (s.hands) { pending.delete(at); audit?.write('wake.cancel', { sid, why: 'hands' }); say(at, 'hands'); return; }
      // a turn began while it was picked up (the person's own line): theirs, not a line of its own on top
      if (['running', 'waiting'].includes(s.adapter?.state)) { pending.delete(at); audit?.write('wake.cancel', { sid, why: 'back' }); say(at, 'back'); return; }
    } else {
      // (9 Dec 2026) what the person chose for their own lines is put down before this one goes, which can take a
      // moment (rapid, ultracode); a line of theirs landing in that moment still calls this off, as on the way up.
      // Before, the entry was gone by then, and their line was followed by this one.
      try { await hold(s, () => pending.get(sid) === p); } catch { /* send holds again, and says what it could not */ }
      if (pending.get(sid) !== p) { letGo(p); return; }
    }
    // (0.3.37) ONE MODEL'S OWN LIMIT: the conversation is moved one step down first, and the line goes only if it moved.
    // The entry stays until then, so a line of the person's, a stop or cancel while it moves still calls the line off
    // (the move stands: the picker shows it).
    if (p.step) {
      const m = await stepModel(s, p.step.to);
      if (pending.get(key) !== p) { letGo(p); return; }
      // a turn Claude Code began by itself while it moved (a background task's word; a line of the person's has called
      // this off above): looked at again in a minute, as on the way in, and moved again then, which changes nothing
      // where it is already (a second reader, 15 Dec 2026)
      if (m.ok && ['running', 'waiting'].includes(s.adapter?.state)) { p.firing = false; p.until = now() + busyMs; schedule(key); persist(); say(key); return; }
      if (!m.ok) {
        const why = m.picked ? 'picked' : 'step-failed';
        pending.delete(key);
        audit?.write('wake.cancel', { sid: key, why });
        say(key, why);
        if (why === 'step-failed') notice(`It did not go on by itself: it could not move this conversation to ${MODEL_NAMES[p.step.to] || p.step.to} (${m.error}).`, 'error', 'wake', whose(key));
        return;
      }
    }
    pending.delete(key);   // one line for the refusal: taken now, whatever follows
    ours.add(s.sid);
    audit?.write('wake.send', { sid: s.sid, ...(s.sid !== sid ? { of: sid } : {}), by: p.by, ...(p.step ? { from: p.step.from, to: p.step.to } : {}) });
    say(key, 'sent');
    // (a line that did not go, the person having spoken first: the turn that follows is theirs, not one of its own)
    try { const r = await send(s, p.step ? wakeStepLine(p.step.from, p.step.to) : WAKE_LINE, [], null, 'wake'); if (r && r.ok === false) ours.delete(s.sid); }
    catch (e) { ours.delete(s.sid); notice(`It could not go on by itself: ${String(e?.message || e).slice(0, 200)}`, 'error', 'wake', whose(s.sid)); }
  }
  // Called off while it was on its way: cancel() has said so. Or it moved with the conversation under a new id
  // meanwhile (nothing does that today): then it is let go there, never left on its way for good.
  function letGo(p) {
    for (const [k, v] of [...pending]) if (v === p) { pending.delete(k); unschedule(k); audit?.write('wake.cancel', { sid: k, why: 'moved' }); say(k, 'moved'); }
  }
  // (0.3.37) Moves the model with the move marked first, so the model.changed that follows is known as its own,
  // whenever it comes. A model the person chooses meanwhile wins, whichever the picker heard last: theirs is put back
  // after it, and the move counts as not made (keep.mjs move, the same rule).
  async function stepModel(s, model) {
    const mv = { model };
    moving.set(s.sid, mv);
    let r;
    try { r = await setModel(s, model); } catch (e) { r = { ok: false, error: String(e?.message || e) }; }
    finally { if (moving.get(s.sid) === mv) moving.delete(s.sid); }
    if ('picked' in mv) {
      if (r?.ok) { try { await setModel(s, mv.picked); } catch { /* the picker says the model it is on */ } }
      return { ok: false, picked: true };
    }
    return r?.ok ? { ok: true } : { ok: false, error: String(r?.error || 'it was refused').slice(0, 160) };
  }

  // A model the person chose, heard when the picker asks for it (picking) and again at its word back (model.changed):
  // the word back can come after a move it crossed has finished and its line has gone (a second reader, 15 Dec 2026)
  function picked(sid, m) {
    m = m ?? null;
    const mv = moving.get(sid);
    if (mv) { if (m !== mv.model) mv.picked = m; return; }
    if (pending.get(sid)?.step) cancel(sid, 'picked');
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
        if (byLimit || (sus && ev.status === 'error')) refused(s, (l?.resetsAt && l.resetsAt > now() ? l.resetsAt : null) || sus?.resetsAt || null, ev.error);
        break;
      }
      case 'message.user':
        // the person is back: whatever was waiting for the reset is theirs again
        if (!ev.auto) { shots.delete(sid); cancel(sid, 'back'); }
        break;
      case 'model.changed': {
        // (0.3.37) a model the person chose: theirs wins. While it moves one, theirs is put back after it (stepModel);
        // before a step it was about to take, or while it is on its way to it (put down, picked up), the step is called
        // off: they are here, and chose (a second reader, 15 Dec 2026: on its way, it was missed)
        picked(sid, ev.model);
        break;
      }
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
    // (0.3.42) every coding session stopped by the person (the y3k app's menu): each one waiting for a reset is called
    // off as its own stop would, and the disk with it, so the engine after it sends no line. "Always" stays their word.
    // (0.3.51) a line is armed and waits for its reset: the computer is kept awake for it (awake.mjs)
    waiting: () => !disposed && [...pending.values()].some((p) => !!p.by),
    stoppedAll: () => { if (disposed) return 0; let n = 0; for (const sid of [...pending.keys()]) if (cancel(sid, 'stopped')) n++; return n; },
    // (0.3.37) the person chose a model in the picker: heard as it is asked (the engine's session.setModel)
    picking: (sid, model) => picked(sid, model),
    // ACCOUNT BY ACCOUNT. "Always" for the account asking (its owner hash), and the offers and armed lines of its own
    // conversations (and of those begun before accounts, as session.list shows them); never another account's.
    status(ownerH = null) {
      const entries = [...pending.keys()].filter((sid) => visible(sid, ownerH)).map((sid) => ({ sid, ...view(sid) }));
      return { always: alwaysFor(ownerH), steps: stepsFor(ownerH), entries };
    },
    // (0.3.37) step: the "always" said on the step's own sheet, kept apart (steps); "ask me each time" (on false)
    // takes both back
    setAlways(ownerH, on, step = false) {
      const c = cfg();
      const all = { ...(c.always || {}) }, steps = { ...(c.steps || {}) };
      if (on) (step ? steps : all)[keyOf(ownerH)] = true; else { delete all[keyOf(ownerH)]; delete steps[keyOf(ownerH)]; }
      try { setConfig({ ...c, always: all, steps }); } catch { /* it still holds for this run */ }
      audit?.write('wake.set', { always: !!on, ...(on && step ? { step: true } : {}), account: !!ownerH });
      // "always" said where a refusal is offered arms it too, and every other one of this account's of its kind
      if (on) for (const [sid, p] of [...pending]) if (!p.by && !p.step === !step && visible(sid, ownerH)) arm(sid, 'always');
      return { ok: true, always: alwaysFor(ownerH), steps: stepsFor(ownerH) };
    },
    // the engine came up: what was armed before it went down goes on (an engine that was down at the reset goes on
    // soon after it is back)
    init() {
      const armed = cfg().armed || {};
      for (const [sid, a] of Object.entries(armed)) {
        if (!a || !['once', 'always'].includes(a.by) || typeof a.until !== 'number') continue;
        // (0.3.37) a yes to a step whose step is not whole: nothing goes on it (not the reset's line in its place)
        const step = a.step == null ? null : wholeStep(a.step);
        if (a.step != null && !step) continue;
        pending.set(sid, { resetsAt: typeof a.resetsAt === 'number' ? a.resetsAt : null, until: Math.max(a.until, now() + restartMs), by: a.by, cwd: a.cwd || null, provider: a.provider || null, ...(step ? { step } : {}) });
        schedule(sid);
      }
    },
    // the engine is going down: nothing more is sent, and what is armed stays on disk for the next one (init)
    dispose() { disposed = true; for (const t of timers.values()) clearTimer(t); timers.clear(); },
  };
}
