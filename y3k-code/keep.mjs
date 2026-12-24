// KEEP GOING — the switch in the room that lets the coder go on by itself.
//
// Colin, 2026-10-31: "build yourself a system that when a switch is turned on
// in the kode screen, you intelligently continue working as soon as rates
// refresh, and if you have nothing to work on, you have free reign to continue
// working, building, watching the life, etc."
//
// THE SWITCH IS THE PERSON'S WORD, GIVEN ONCE (CODE.md, line 9). While it is
// on, the engine speaks for them to the one conversation — "go on" when the
// plan's limit lifts, "you have free reign" when a turn has ended and nothing
// has been asked for a while, "go on" again after the engine restarted — and
// every line it sends is shown in the room as its own ("keep going, on its
// own"), never as the person's. The person speaking puts the clock back: their
// turn is answered, and only when the room has been quiet again for a while
// does it choose. One press switches it off.
//
// IT LIVES HERE, in the engine on the person's computer, so it works with the
// page closed; it is remembered across the engine's restarts (config.json
// `keep`), and the conversation it keeps is revived from the index when it is
// not live (a crash, an update) — the same conversation, as "continue the last
// conversation" revives it. Three turns of its own failing in a row pause it,
// and say so; the person stopping the conversation pauses it until they speak,
// and so does their "Stop every coding session" in the y3k app (0.3.42), which
// is not a crash or an update: the engine after it does not take it up by itself.
//
// WHEN THE LIMIT LIFTS: Claude Code says the plan's windows as it goes
// (rate_limit_event → usage.limits: each window's utilization and reset), and
// a refused turn ends in an error that names the limit. The wait is until the
// latest reset among the windows that are full — a full week waits for the
// week — plus a little grace; a limit with no reset known is tried again in a
// quarter of an hour.
//
// WHEN ONE MODEL'S OWN LIMIT IS REACHED (0.3.34). Colin, 2026-12-15: "let's
// make sure that the model picker starts automatically switching to the next
// highest model (from fable to opus 5.5) when keep going is on". A turn refused
// by one model's own limit ("You've hit your Fable limit · resets …"), not the
// whole plan's, moves the kept conversation one step down the ladder (Fable,
// Opus, Sonnet, Haiku), says so in the room, and goes on; the picker follows
// (model.changed). The step uses Claude Code's own short names for the models
// (opus is Opus 5.5 today), so it does not go stale. When the model it left
// has reset, it moves back the next time it speaks. A limit of the whole plan
// (the five hours, the week) waits, as before, and so does the last step. The
// person choosing a model themselves wins: it never moves them back over their
// choice. Plan models only: nothing here spends.
//
// WHEN THE CONNECTION DROPS (0.3.52). Colin, 2026-12-24: "i keep leaving my
// computer running and i come back to see that the work has stopped". A turn
// cut off because the provider could not be reached (the network went, the
// computer slept in the middle of a reply) used to be left where it fell when
// the turn was the person's, and counted towards the three failures when it
// was the switch's own. Now either is tried again: after a minute, then two,
// five, ten, fifteen, and every half hour, with a line that says why, until a
// turn gets through. The person speaking takes it back, as always.
//
// THE CHECKLIST FIRST (0.3.52). With nothing asked, the coder is told to take
// the first thing still open on the checklist it keeps with the person
// (orb.mjs LIST_TOOL), and to say in one line what the person can do now that
// they could not before. It has free reign only when that list is empty, or
// when it has no such tool.

export const KEEP_GRACE_MS = 20_000;        // after a window resets, before going on
export const KEEP_IDLE_MS = 5 * 60_000;     // a turn ended and nothing asked: this long before it chooses
export const KEEP_RETRY_MS = 15 * 60_000;   // a limit with no reset time known
export const KEEP_RESTART_MS = 30_000;      // the engine came up with the switch on: this long before it goes on
export const KEEP_BUSY_MS = 60_000;         // a turn was running when its time came: look again after this
export const KEEP_FAILS = 3;                // its own turns failing in a row: it pauses
export const KEEP_NET_STEPS = [60_000, 2 * 60_000, 5 * 60_000, 10 * 60_000, 15 * 60_000, 30 * 60_000];   // (0.3.52) a turn the connection cut off: this long before each new try, the last over and over
// (0.3.52) a turn cut off because the provider could not be reached, as Claude Code says it: "Can't reach the API
// server — check your internet or DNS (ENOTFOUND)", "Your computer went to sleep mid-response", "Connection dropped
// (ECONNRESET)"; and a provider that is overloaded, or answers with an error of its own (5xx)
export const NET_TEXT = /can.t reach the api server|went to sleep mid-response|connection (?:dropped|error|reset|refused|closed|timed out)|\b(?:ENOTFOUND|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|EHOSTUNREACH|ENETUNREACH|ENETDOWN|EPIPE)\b|fetch failed|socket hang up|network (?:error|is unreachable|connection)|check your internet|overloaded|\bAPI Error: 5\d\d\b|request timed out/i;
// how Claude Code names it: "You've hit your limit · resets 4pm", "Claude AI usage limit reached", "rate_limit_error", 429
export const LIMIT_TEXT = /rate[_ -]?limit|usage limit|\blimit\b.*\b(reset|reached|hit)|\bresets? (at|in)\b|too many requests|\b429\b|reached your [\w .'-]{0,40}limit|switch to another model/i;

// What it says, on the person's behalf. Said as the person's standing word —
// the switch — not as the coder's own thought, so the coder knows who asked.
// (0.3.52) the checklist first: what the person and the coder planned together comes before what the coder would choose
const LIST_FIRST = 'take the first thing still open on the checklist we keep (your checklist tool, if you have it: do show)';
const GO_ON_REST = 'Go on from where you stopped, as if nothing had interrupted you: '
  + 'if a task was in the middle, finish it to a clean, tested, shipped point. If nothing is left, ' + LIST_FIRST + '; with nothing on it, choose what is worth doing next '
  + '— the open work in your memory and the READMEs, the life (lived in short sessions), the site — and do one session\'s worth of it, '
  + 'then say plainly what you did and what comes next. Stop short of what only I decide: outward posts, sharing the life, keys. '
  + 'When the limit is near, stop at a clean point.';
export const GO_ON = '[keep going] The plan\'s limit has lifted. ' + GO_ON_REST;
export const FREE_REIGN = '[keep going] Nothing is waiting from me. T' + LIST_FIRST.slice(1) + ' and do one session\'s worth of it '
  + 'to a clean, tested, shipped point. Mark it done only when it is done, and say in one line what I can do now that I could not before. '
  + 'If nothing is open on it, or you have no such tool, you have free reign: choose the one thing most worth doing now '
  + '— the open work in your memory and the READMEs\' owed lists, the life (go live it, in short sessions, and improve it), the site — '
  + 'add it to the checklist if you can, and do one session\'s worth of it to a clean, tested, shipped point. Then say plainly what you did and what comes next, and stop; '
  + 'the switch brings you back. Stop short of what only I decide: outward posts, sharing the life, keys.';
// (0.3.52) after a turn the connection cut off
export const NET_GO_ON = '[keep going] The connection dropped and the last turn was cut off. ' + GO_ON_REST;
export const RESTARTED = '[keep going] y3kode restarted and the switch is still on. Go on from where you stopped: '
  + 'if a task was in the middle, finish it; if nothing is left, ' + LIST_FIRST + ', or with nothing on it choose what is worth doing next, and do one session\'s worth, '
  + 'then say plainly what you did and what comes next. Stop short of what only I decide: outward posts, sharing the life, keys.';
export const SAYS = { limit: GO_ON, idle: FREE_REIGN, restart: RESTARTED, busy: FREE_REIGN, net: NET_GO_ON };

// THE STEP-DOWN (0.3.34): the ladder, in Claude Code's own short names for the models.
export const MODEL_STEPS = ['fable', 'opus', 'sonnet', 'haiku'];
export const STEP_MS = 3_000;                  // one model's own limit was reached: this long before the step
export const STEP_BACK_MS = 5 * 60 * 60_000;   // a step whose reset is not known: the model it left is tried again after this
export const MODEL_NAMES = { fable: 'Fable', opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku' };
const NAMES = MODEL_NAMES;
// The model a refusal names as its own limit ("You've hit your Fable limit · resets Dec 3 at 3pm"), or null for
// the whole plan's ("your 5-hour limit", "your weekly limit", "Claude AI usage limit reached").
export function limitFamily(text) {
  const m = /\b(fable|opus|sonnet|haiku)(?:[ -]\d+(?:\.\d+)?)?(?: (?:weekly|usage))? limit\b/i.exec(String(text || ''));
  return m ? m[1].toLowerCase() : null;
}
// What it says after a step: the line for the limit lifting, told what changed and why.
export function stepLine(from, to) {
  return `[keep going] ${NAMES[from] || from}'s own limit was reached, so keep going moved this conversation to ${NAMES[to] || to}. ${GO_ON_REST}`;
}
// The model a model's name is ('claude-opus-5-5', 'opus', 'sonnet[1m]'), or null (the default, or a mix like opusplan).
export function famModel(m) {
  const x = /\b(fable|opus|sonnet|haiku)\b/i.exec(String(m ?? ''));
  return x ? x[1].toLowerCase() : null;
}
const modelName = (m) => (m == null ? 'the default model' : NAMES[famModel(m)] || String(m).slice(0, 60));
// What it says when the person chose the model themselves while a step was coming: their choice, named.
export function pickedLine(from, model) {
  return `[keep going] ${NAMES[from] || from}'s own limit was reached, and I moved this conversation to ${modelName(model)}. ${GO_ON_REST}`;
}
// What it says after waiting for one model's own limit (the picker refused a step): a reset it only guessed, as a guess.
export function famLine(fam, known) {
  return `[keep going] ${NAMES[fam] || fam}'s own limit ${known ? 'has reset' : 'may have reset by now'}. ${GO_ON_REST}`;
}
// The model a window of the plan is for (a poll's "Fable" row, "seven_day_opus"), or null.
function famOf(w) {
  const m = /\b(fable|opus|sonnet|haiku)\b/i.exec(`${String(w?.kind || '').replace(/_/g, ' ')} ${String(w?.label || '')}`);
  return m ? m[1].toLowerCase() : null;
}

// When the plan is full and the last full window resets (ms): the named
// windows (the five hours, the week) at their ceiling — a model's own weekly
// window is left out of a poll, since the conversation may not be on that
// model — or, for a turn refused outright (status 'rejected'), the windows
// near their ceiling, else the earliest reset. Null when nothing is full.
export function limitUntil(ev) {
  const all = (ev?.windows || []).filter((w) => typeof w.resetsAt === 'number' && w.resetsAt > 0);
  const full = all.filter((w) => w.kind !== 'seven_day_model' && typeof w.utilization === 'number' && w.utilization >= 0.999);
  if (full.length) return Math.max(...full.map((w) => w.resetsAt));
  if (ev?.status !== 'rejected' || !all.length) return null;
  const near = all.filter((w) => typeof w.utilization === 'number' && w.utilization >= 0.9);
  return near.length ? Math.max(...near.map((w) => w.resetsAt)) : Math.min(...all.map((w) => w.resetsAt));
}

// held(sid): the person is doing something with that conversation right now that the switch must not walk into
// (going back in it, until the new one is up: engine.mjs session.rewind): it looks again, as when a turn is running.
// setModel(s, model) moves a conversation's model ({ ok } back; the picker follows its model.changed) and modelOf(s)
// says the model it is on (undefined when it cannot tell): the step-down's two hands on the picker (0.3.34).
export function createKeeper({ config, setConfig, now = () => Date.now(), emit, notice = () => {}, sessions, row = () => null, revive, send, audit = null, held = () => false,
  setModel = null, modelOf = null,
  graceMs = KEEP_GRACE_MS, idleMs = KEEP_IDLE_MS, retryMs = KEEP_RETRY_MS, restartMs = KEEP_RESTART_MS, busyMs = KEEP_BUSY_MS, fails = KEEP_FAILS,
  stepMs = STEP_MS, stepBackMs = STEP_BACK_MS, netSteps = KEEP_NET_STEPS } = {}) {
  const off = () => ({ on: false, sid: null, cwd: null, provider: null, since: null, waiting: null, paused: null, fails: 0, stepped: null });
  let st = off();
  let timer = null;
  let disposed = false;             // the engine shut down: inert, whatever still arrives
  let autoTurn = false;             // the turn now running (or next) is one it asked for
  let nets = 0;                     // (0.3.52) turns in a row that the connection cut off
  const limits = new Map();         // sid -> the newest usage.limits (to know a reset when a turn is refused)
  const lastEnd = new Map();        // sid -> how its last turn ended ('limit' when refused by the plan)
  const lastErr = new Map();        // sid -> what a refusal said, when its last turn was refused by a limit
  const seen = new Map();           // kind|label -> the newest of each of Claude Code's windows: when one model's own limit resets

  let moving = null;                // { model, prev, picked? }: the move it is making now, the step it was on before, and a model the person chose meanwhile
  let refusedKey = null;            // 'from>to': a move the picker refused, said once rather than each time it tries again

  function status() {
    return { on: st.on, sid: st.sid, since: st.since, waiting: st.waiting, paused: st.paused, fails: st.fails | 0, ...(st.stepped ? { stepped: st.stepped } : {}) };
  }
  function persist() {
    try { setConfig(st.on ? { on: true, sid: st.sid, cwd: st.cwd, provider: st.provider, since: st.since, waiting: st.waiting, paused: st.paused, fails: st.fails | 0, ...(st.stepped ? { stepped: st.stepped } : {}) } : { on: false }); } catch { /* the switch still works for this run */ }
  }
  function changed() { persist(); emit({ type: 'keep.changed', ...status() }); }
  function clear() { if (timer) { clearTimeout(timer); timer = null; } }
  function wait(until, reason, extra = null) {
    clear();
    if (disposed) return;
    st.waiting = { until, reason, ...(extra || {}) };
    // (an error in here is said, not swallowed: a switch that fails silently is a switch that is off)
    timer = setTimeout(() => { fire().catch((e) => { notice(`Keep going hit an error: ${String(e?.message || e).slice(0, 200)}`, 'error', 'keep'); }); }, Math.max(0, until - now()));
    timer.unref?.();
    changed();
  }
  function pause(why, text) {
    clear();
    st.paused = why; st.waiting = null;
    if (text) notice(text, 'info', 'keep');
    changed();
  }
  function limited(sid, extra = null) {
    const l = limits.get(sid);
    const until = l?.until && l.until > now() ? l.until + graceMs : now() + retryMs;
    wait(until, 'limit', extra);
  }

  // THE STEP-DOWN (0.3.34). st.stepped = { from: the model before the first step (null: the person's default),
  // steps: [{ fam: a model it left at that model's own limit, until: when that limit resets (null: not known), at }],
  // now: the model it moved to last }. Each step is one down the ladder from the one before.
  // (that model's own windows at their ceiling only: a window not full resets on its own clock, not the limit's)
  function famReset(fam) {
    const t = [...seen.values()].filter((w) => famOf(w) === fam && w.resetsAt > now() && typeof w.utilization === 'number' && w.utilization >= 0.999).map((w) => w.resetsAt);
    return t.length ? Math.max(...t) : null;
  }
  // A turn refused by a limit, in the kept conversation: a step down if the refusal names one model's own limit and
  // there is a step below it (true), else false (it waits for the reset, as before).
  function stepDown(s, ev) {
    if (!setModel || s.provider !== 'claude' || s.hands) return false;
    const fam = limitFamily(ev?.error);
    const i = MODEL_STEPS.indexOf(fam);
    if (i < 0 || i >= MODEL_STEPS.length - 1) return false;
    // stepped already: only the model it moved to steps again. A refusal naming a model it left: if the conversation
    // is no longer on the model it moved to (picked up on its first model after a restart), the step is put back (a
    // second reader, 15 Dec 2026); else the move did not take, and it waits for the reset rather than go round
    const last = st.stepped?.steps.at(-1)?.fam;
    if (last && MODEL_STEPS.indexOf(last) + 1 !== i) {
      if (!st.stepped.steps.some((x) => x.fam === fam) || famModel(modelOf?.(s)) === st.stepped.now) return false;
      wait(now() + stepMs, 'step', { from: fam, to: st.stepped.now, again: true });
      return true;
    }
    wait(now() + stepMs, 'step', { from: fam, to: MODEL_STEPS[i + 1] });
    return true;
  }
  // Moves the model with st.stepped set first, so the model.changed that follows is known as its own, whenever it comes.
  // A model the person chooses meanwhile wins, whichever the picker heard last: theirs is put back after it, and the
  // move counts as not made ({ picked }) (a second reader, 15 Dec 2026).
  async function move(s, model, next) {
    const prev = st.stepped;
    st.stepped = next;
    const mv = moving = { model: model ?? null, prev };
    let r;
    try { r = await setModel(s, model); } catch (e) { r = { ok: false, error: String(e?.message || e) }; }
    finally { if (moving === mv) moving = null; }
    if ('picked' in mv) {
      if (r?.ok) { try { await setModel(s, mv.picked); } catch { /* the picker says the model it is on */ } }
      return { ok: false, picked: true, error: 'you chose a model' };
    }
    if (r?.ok) { refusedKey = null; return { ok: true }; }
    if (st.stepped === next) st.stepped = prev;
    return { ok: false, error: String(r?.error || 'it was refused').slice(0, 160) };
  }
  // A step remembered across a restart, if it is whole.
  function steppedFrom(x) {
    if (!x || typeof x !== 'object' || !Array.isArray(x.steps) || !x.steps.length || x.steps.length >= MODEL_STEPS.length) return null;
    const steps = [];
    for (const y of x.steps) {
      const i = MODEL_STEPS.indexOf(y?.fam);
      if (i < 0 || (steps.length && MODEL_STEPS.indexOf(steps.at(-1).fam) + 1 !== i)) return null;
      steps.push({ fam: y.fam, until: Number.isFinite(y.until) ? y.until : null, at: Number.isFinite(y.at) ? y.at : now() });
    }
    const below = MODEL_STEPS.indexOf(steps.at(-1).fam) + 1;
    if (below >= MODEL_STEPS.length) return null;
    return { from: typeof x.from === 'string' && x.from.length <= 120 ? x.from : null, steps, now: MODEL_STEPS[below] };
  }

  async function fire() {
    timer = null;
    if (disposed || !st.on || st.paused) return;
    const w = st.waiting || {};
    const reason = w.reason || 'idle';
    // what the wait carries (a step's models, the model whose own limit it waits for): kept when it looks again
    const { until: _until, reason: _reason, ...extra } = w;
    const step = reason === 'step' ? extra : null;
    // the wait it fired for: if another is set, or none, while it moves the model (the person spoke, or chose a
    // model), that governs and nothing is sent (a second reader, 15 Dec 2026)
    const ticket = st.waiting;
    const gone = () => st.waiting !== ticket;
    // (9 Dec 2026) the person is going back in it at this moment: look again, rather than pick up or speak to the
    // conversation they are leaving (the switch is moved once the one gone back to is up)
    if (held(st.sid)) { wait(now() + busyMs, reason, extra); return; }
    let s = sessions.get(st.sid);
    // its turn is still on, or it waits on the person (a permission, a question): look again; it spoke over an
    // open card before (a second reader, 2026-11-08), where the README says it waits for you at the first question
    if (s && ['running', 'waiting'].includes(s.adapter?.state)) { wait(now() + busyMs, reason, extra); return; }
    if (!s) {
      let r = null;
      try { r = await revive(st); } catch (e) { r = { ok: false, error: String(e?.message || e) }; }
      // (0.3.42) the person stopped it, or every coding session, while it was being picked up (a second reader, 15 Dec
      // 2026): their stop stands. Gone down, nothing more is done or written; a pick-up that failed meanwhile is not
      // said over the stop; one that came back is followed (a line of theirs there is heard), and nothing is sent
      if (disposed) return;
      if (!r?.ok || !sessions.get(r.sid)) { if (st.on && !st.paused) pause('ended', `Keep going paused: the conversation could not be picked up (${r?.error || 'it is gone'}).`); return; }
      follow(st.sid, r.sid);
      if (!st.on || st.paused) return;
      s = sessions.get(r.sid);
    }
    // never the presence's hands (0.3.27): they work while the person is in the room, and nothing speaks for them there
    if (s.hands) { pause('hands', 'Keep going paused: the conversation it reached is your presence\'s hands, which it never speaks to.'); return; }
    let line = SAYS[reason] || FREE_REIGN;
    // it waited for one model's own limit (the picker refused a step): the line names that model, and says a reset it
    // only guessed as a guess
    if (reason === 'limit' && MODEL_STEPS.includes(w.fam)) line = famLine(w.fam, w.known === true);
    if (step && 'picked' in step && MODEL_STEPS.includes(step.from)) {
      // the person chose the model themselves while the step was coming (a second reader, 15 Dec 2026): theirs is the
      // step, and nothing is moved, then or later
      line = pickedLine(step.from, step.picked);
    } else if (step && setModel && MODEL_STEPS.includes(step.from) && MODEL_STEPS.includes(step.to)) {
      // (0.3.34) one model's own limit: a step down, said in the room; the line it sends says why. Again: a model it
      // left was refused once more (the conversation was picked up on it after a restart): the step it was on is put back
      const prev = st.stepped;
      const again = step.again === true && !!prev;
      const from = prev ? prev.from : (modelOf?.(s) ?? null);
      const r = await move(s, step.to, again ? prev : { from, steps: [...(prev?.steps || []), { fam: step.from, until: famReset(step.from), at: now() }], now: step.to });
      // (a model the person chose meanwhile waits as its own step)
      if (disposed || !st.on || st.paused || r.picked) return;
      const said = again ? `${NAMES[step.from]}'s own limit has not reset yet, so keep going moved this conversation back to ${NAMES[step.to]}`
        : `${NAMES[step.from]}'s own limit was reached, so keep going moved this conversation to ${NAMES[step.to]}`;
      if (gone()) { if (r.ok) notice(`${said}. It moves back to ${NAMES[step.from]} once that limit has reset.`, 'info', 'keep'); return; }
      if (!r.ok) {
        // said once, not each time it tries again
        const key = `${step.from}>${step.to}`;
        if (refusedKey !== key) { refusedKey = key; notice(`Keep going could not move this conversation to ${NAMES[step.to]} (${r.error}), so it waits for ${NAMES[step.from]}'s limit to reset instead.`, 'info', 'keep'); }
        // (until that model's own reset when a poll of the plan's windows said it, else as for any limit: tried again
        // every quarter hour)
        const back = famReset(step.from);
        if (back) wait(back + graceMs, 'limit', { fam: step.from, known: true }); else limited(s.sid, { fam: step.from, known: false });
        return;
      }
      audit?.write?.('keep.step', { sid: s.sid, from: step.from, to: step.to, ...(again ? { again: true } : {}) });
      notice(`${said} and goes on. It moves back to ${NAMES[step.from]} once that limit has reset.`, 'info', 'keep');
      line = stepLine(step.from, step.to);
    } else if (step) { limited(s.sid); return; }
    else if (st.stepped && setModel) {
      // a model it stepped down from has reset: back to the best of them that has, said as it is (a reset a window
      // said, or a try after a while when none did). After a pick-up (a restart, a revive) the conversation is on its
      // first model again: the step is put back, quietly.
      const { from, steps } = st.stepped;
      const k = steps.findIndex((x) => now() >= (x.until ? x.until + graceMs : x.at + stepBackMs));
      if (k >= 0) {
        const fam = steps[k].fam;
        const r = await move(s, k === 0 ? from : fam, k === 0 ? null : { from, steps: steps.slice(0, k), now: fam });
        if (disposed || !st.on || st.paused) return;
        if (r.ok) {
          audit?.write?.('keep.back', { sid: s.sid, to: fam });
          notice(steps[k].until ? `${NAMES[fam]}'s limit has reset, so keep going moved this conversation back to ${NAMES[fam]}.`
            : `Keep going moved this conversation back to ${NAMES[fam]} to try it again; if that limit has not reset, it steps down again.`, 'info', 'keep');
        }
        // (a move back that does not take is tried again the next time it speaks)
      } else {
        // the model's family, not its name: the picker's 'opus' and Claude Code's 'claude-opus-5-5' are one model
        const cur = modelOf?.(s);
        if (cur !== undefined && famModel(cur) !== st.stepped.now) {
          await move(s, st.stepped.now, st.stepped);
          if (disposed || !st.on || st.paused) return;
        }
      }
      if (gone()) return;   // the person spoke while it moved: their turn is answered, not spoken over
    }
    st.waiting = null; autoTurn = true;
    audit?.write?.('keep.send', { sid: s.sid, reason });
    try { await send(s, line, [], null, 'keep'); }
    catch (e) { autoTurn = false; failed(String(e?.message || e)); return; }
    changed();
  }
  // The conversation went on under a new id (continued, revived): keep that one.
  function follow(oldSid, newSid) {
    if (!st.on || st.sid !== oldSid || !newSid || oldSid === newSid) return;
    if (sessions.get(newSid)?.hands) return;   // (never into the presence's hands, 0.3.27)
    st.sid = newSid; changed();
  }
  function failed(error) {
    st.fails = (st.fails | 0) + 1;
    if (st.fails >= fails) { pause('errors', `Keep going paused: ${st.fails} turns of its own failed in a row (${String(error || '').slice(0, 160)}).`); return; }
    wait(now() + Math.min(idleMs, 60_000), 'idle');
  }

  return {
    status,
    sid: () => (st.on ? st.sid : null),
    // (0.3.37) the person chose a model in the picker, heard as it is asked (the engine's session.setModel): its word
    // back can come after a move it crossed has finished and the line has gone (a second reader, 15 Dec 2026)
    picking(sid, model) { if (moving && st.on && sid === st.sid && (model ?? null) !== moving.model) moving.picked = model ?? null; },
    // The switch. On needs the conversation it keeps: the one on the screen.
    set({ on, sid } = {}) {
      if (!on) {
        const was = st.on ? st.stepped : null;
        clear(); st = off(); autoTurn = false; refusedKey = null; changed(); audit?.write?.('keep.set', { on: false });
        // (a second reader, 15 Dec 2026) a step it took stays as it is: said, so the person knows which model to choose back
        if (was) notice(`Keep going is off. This conversation stays on ${NAMES[was.now]}, where keep going moved it when ${NAMES[was.steps[0].fam]}'s own limit was reached: choose ${NAMES[was.steps[0].fam]} again in the model picker once that limit has reset.`, 'info', 'keep');
        return { ok: true, ...status() };
      }
      // the conversation on the screen: live, or known to the index (one that
      // has ended stays the conversation — it is revived when its time comes)
      const s = sessions.get(sid);
      const known = s ? { cwd: s.cwd, provider: s.provider } : row(sid);
      if (!known) return { ok: false, error: 'Open a conversation first: the switch keeps the one on the screen.' };
      clear();
      st = { on: true, sid, cwd: known.cwd, provider: known.provider, since: now(), waiting: null, paused: null, fails: 0, stepped: null };
      refusedKey = null;
      audit?.write?.('keep.set', { on: true, sid });
      const l = limits.get(sid);
      if (!s) wait(now() + idleMs, 'idle');
      else if (s.adapter?.state !== 'running') {
        // its last turn was refused by the plan and the window has not reset: it goes on when it does; refused by one
        // model's own limit: a step down now (0.3.34)
        if (lastEnd.get(s.sid) === 'limit' && stepDown(s, { error: lastErr.get(s.sid) })) { /* stepping */ }
        else if (lastEnd.get(s.sid) === 'limit' && l?.until && l.until > now()) wait(l.until + graceMs, 'limit');
        else wait(now() + idleMs, 'idle');
      } else changed();
      return { ok: true, ...status() };
    },
    follow,
    // The person stopped the conversation: wait for them to speak again.
    stopped(sid) {
      if (st.on && st.sid === sid) pause('stopped', null);
    },
    // (0.3.42) The person stopped every coding session (the y3k app's menu), this one with them: the same pause, kept
    // on disk, so the engine that comes up after it waits for them to speak. Quitting, an update or a crash is not this.
    stoppedAll() {
      if (disposed || !st.on) return;
      // a move under way is not kept as taken: the engine goes down before it is known (a second reader, 15 Dec 2026)
      if (moving) st.stepped = moving.prev ?? null;
      pause('stopped', null);
    },
    // Every session's events pass through here; only the kept one is acted on.
    onEvent(s, ev) {
      if (disposed) return;
      if (ev.type === 'usage.limits') {
        const until = limitUntil(ev); if (until) limits.set(s.sid, { until, at: now(), rejected: ev.status === 'rejected' }); else if (ev.status !== 'rejected') limits.delete(s.sid);
        // (the plan's windows are the account's, whichever conversation hears of them: Claude Code's only)
        if (s.provider === 'claude') for (const x of ev.windows || []) if (x && typeof x.resetsAt === 'number' && famOf(x)) seen.set(`${x.kind}|${x.label || ''}`, x);
        // a step whose reset no window said: a later poll that says it fills it in (a second reader, 15 Dec 2026)
        if (s.provider === 'claude' && st.stepped) {
          let ch = false;
          for (const x of st.stepped.steps) if (!x.until) { const u = famReset(x.fam); if (u) { x.until = u; ch = true; } }
          if (ch) changed();
        }
      }
      if (ev.type === 'turn.ended') {
        const l = limits.get(s.sid);
        lastEnd.set(s.sid, ev.status === 'error' && (LIMIT_TEXT.test(String(ev.error || '')) || (l?.rejected && now() - l.at < 120_000)) ? 'limit' : ev.status);
        if (lastEnd.get(s.sid) === 'limit') lastErr.set(s.sid, String(ev.error || '').slice(0, 500)); else lastErr.delete(s.sid);
      }
      if (!st.on || s.sid !== st.sid) return;
      switch (ev.type) {
        case 'message.user':
          // the person is here: their turn is answered; the clock starts again when it ends
          if (!ev.auto) { clear(); st.waiting = null; st.fails = 0; nets = 0; autoTurn = false; if (st.paused === 'stopped' || st.paused === 'errors') st.paused = null; changed(); }
          break;
        case 'turn.ended': {
          const mine = autoTurn; autoTurn = false;
          if (lastEnd.get(s.sid) === 'limit') { if (!stepDown(s, ev)) limited(s.sid); break; }
          if (ev.status === 'success') { st.fails = 0; nets = 0; if (!st.paused) wait(now() + idleMs, 'idle'); break; }
          // (0.3.52) cut off because the provider could not be reached (the network went, the computer slept): tried
          // again, the person's turn as its own, and not counted towards the three. Their next word takes it back.
          if (ev.status === 'error' && !ev.auth && NET_TEXT.test(String(ev.error || ''))) {
            if (!st.paused) wait(now() + netSteps[Math.min(nets, netSteps.length - 1)], 'net');
            nets++;
            break;
          }
          if (ev.status === 'error' && mine) { failed(ev.error); break; }
          // interrupted, or the person's own turn failing: theirs to see to
          clear(); st.waiting = null; changed();
          break;
        }
        case 'model.changed': {
          // (0.3.34) a model the person chose, not the one it moved to: theirs wins, and it never moves them back over it
          const m = ev.model ?? null;
          if (moving && m === moving.model) break;   // its own move
          if (moving) moving.picked = m;             // theirs, while it moved one: put back after it (move)
          let ch = false;
          if (st.stepped && m !== st.stepped.now) { st.stepped = null; ch = true; }
          // a step it was about to take: their choice is the step, and nothing is moved (a second reader, 15 Dec 2026)
          const w = st.waiting;
          if (w?.reason === 'step' && !('picked' in w && w.picked === m)) wait(Math.max(w.until, now() + stepMs), 'step', { from: w.from, to: famModel(m), picked: m });
          else if (ch) changed();
          break;
        }
        case 'session.ended':
          clear();
          if (st.paused) break;
          st.waiting = null;
          wait(now() + restartMs, 'restart');   // revived when its time comes
          break;
        default: break;
      }
    },
    // The engine came up: a switch left on goes on soon.
    init() {
      const k = config()?.keep;
      if (!k?.on || !k.sid) { st = off(); return; }
      st = { on: true, sid: k.sid, cwd: k.cwd || null, provider: k.provider || null, since: k.since || now(), waiting: null, paused: ['errors', 'stopped'].includes(k.paused) ? k.paused : null, fails: k.fails | 0, stepped: steppedFrom(k.stepped) };   // a stop by the person outlives a restart (a second reader, 2026-11-08)
      if (st.paused) { changed(); return; }
      const until = k.waiting?.until && k.waiting.until > now() + restartMs ? k.waiting.until : now() + restartMs;
      const lim = k.waiting?.reason === 'limit' && until > now() + restartMs;
      wait(until, lim ? 'limit' : 'restart', lim && MODEL_STEPS.includes(k.waiting.fam) ? { fam: k.waiting.fam, known: k.waiting.known === true } : null);
    },
    // The engine is going down: nothing more is scheduled or sent, and what is
    // on disk stays as it was, for the next engine to pick up (init).
    dispose() { disposed = true; clear(); },
  };
}
