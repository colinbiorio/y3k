// What the Code screen knows, built only from the engine's events. `apply()`
// folds one event in and says what changed, so the view redraws just those
// items — a long session is thousands of events and must not re-render whole.
//
// No DOM here: test/code-client.test.mjs replays recorded sessions through it.

export function createState() {
  return {
    conn: 'off',          // off | connecting | connected | reconnecting | unpaired | offline
    epoch: null, seq: 0,
    providers: [], recent: [], models: {}, commands: {},
    consent: new Map(),   // id → { kind, text } while the person is being asked on their computer
    sessions: new Map(),  // sid → session
    order: [],            // sids, newest last
    active: null,
    notices: [],
    keep: null,           // the switch (keep going): { on, sid, since, waiting, paused } from the engine's hello and keep.changed
    awake: null,          // staying awake while there is work (y3kode 0.3.52): { able, on, held, why, plugged } from the engine's hello and awake.changed
    compact: null,        // the room (y3kode 0.3.28): { window, own, choices, default } from the engine's hello and compact.changed
    helpers: null,        // lighter helpers (2026-12-10): { model, own, choices } from the hello and helpers.changed
    // after a limit, go on by itself (y3kode 0.3.27, wake.mjs): sid → { state: 'offered' | 'armed', resetsAt, until, by },
    // from wake.changed and wake.status; and the account's own "always", as the engine keeps it
    wake: new Map(), wakeAlways: null, wakeSteps: null,   // (0.3.37: an entry's step { from, to }; the account's "always" for steps)
    compares: new Map(),  // id → a /compare group: the question, the session it was asked from, the ones asked beside it (openCompare)
  };
}

function newSession(sid, e = {}) {
  return {
    sid, provider: e.provider || 'claude', cwd: e.cwd || '', title: e.title || null, named: !!e.named,   // named: the person gave the title (session.rename), not the first line
    mode: e.mode || null, model: e.model || null, effort: e.effort || null,
    // rapid and ultracode as the coder reports them (y3kode 0.3.25): asked is the person's switch, state and why
    // Claude Code's own fast_mode_state and its reason; ultracode as get_settings read it back
    fast: null, ultracode: null,
    state: 'starting', ended: null, version: null, providerSessionId: e.providerSessionId || null,
    items: [],            // top-level transcript items, in order
    byKey: new Map(),     // 'm:<id>' | 't:<callId>' | 'p:<requestId>' → item
    todos: [], agents: new Map(), files: [], turnFiles: new Set(), mcp: [], tools: [],
    usage: { context: null, limits: null, cost: null, lastTurn: null, turns: 0, fastTurns: 0 },
    waiting: 0,           // permission/question/plan cards open
    unread: false,
    turn: null,           // the turn under way (openTurn), until it ends
    openReply: new Map(), // thread (a subagent card's uid, or 0: the conversation itself) → the reply being written in it
  };
}

let itemNo = 0;
const item = (kind, fields) => ({ uid: ++itemNo, kind, ...fields });
// an item the view makes itself (the line between a conversation and the one it continues)
export const localItem = (kind, fields) => item(kind, fields);

// Put an item where it belongs: inside the subagent that produced it, or at the top.
// The Task card it lands in is NOT marked changed: the view adds the new item to
// that card's list of children itself. Marking the card redrew the whole card —
// every child's markdown, every Read's coloured output — once per frame for as
// long as a subagent was writing.
function place(s, it, parentCallId) {
  const parent = parentCallId ? s.byKey.get('t:' + parentCallId) : null;
  if (parent) { (parent.children ||= []).push(it); it.parentUid = parent.uid; return parent; }
  s.items.push(it);
  return null;
}

// A reply is over, and every block in it with it. A block left open on a reply
// that had ended read "thinking…" for good: the turn's end closed the reply
// and not its blocks, and nothing came for them afterwards (2026-11-15).
// Says whether anything changed.
function closeReply(it) {
  let changed = !it.done;
  it.done = true;
  for (const b of it.blocks) if (!b.done) { b.done = true; changed = true; }
  return changed;
}

// ONE REPLY AT A TIME, in the conversation itself and in each subagent's: a
// reply that begins ends the one before it in its thread, if that one was
// still open (its end never came: lost with a gap in the stream, or it was a
// reply made from a stray fragment). Open replies used to gather, each one
// "thinking…" under every reply that followed it (2026-11-15).
function begun(s, it, touch) {
  const k = it.parentUid ?? 0;
  const before = s.openReply.get(k);
  if (before && before !== it && closeReply(before)) touch(before);
  s.openReply.set(k, it);
}

// the numbers Claude Code gives as a task goes on: tokens, tool uses, time
function taskNumbers(a, e) {
  for (const k of ['tokens', 'tools', 'ms']) if (Number.isFinite(e[k])) a[k] = e[k];
}

// THE TURN UNDER WAY (2026-10-08). The view draws its line while it works
// (code-view.js workLine) and items.js its summary when it lands, from what
// the tools already say and nothing else: the files each edit's diff touched,
// the tokens and the time in `usage.turn`, and the session's running cost
// before and after. Events read back from the engine's file carry no times,
// so a reloaded turn has the tool's own duration or none.
// `mark`: the newest item when it began; every item of this turn is newer.
function openTurn(s, at, queued = 0) {
  return { at: at || null, mark: itemNo, files: new Map(), tin: 0, tout: 0, cread: 0, cwrite: 0, ms: 0, apiMs: 0, costFrom: s.usage.cost?.totalUsd ?? null, costTo: null, queued };
}

function countFile(t, d) {
  if (!d?.path) return;
  let added = d.added, removed = d.removed;
  if (!Number.isFinite(added) || !Number.isFinite(removed)) {
    added = 0; removed = 0;
    for (const hk of d.hunks || []) for (const l of hk.lines || []) { if (l[0] === '+') added++; else if (l[0] === '-') removed++; }
  }
  const f = t.files.get(d.path) || { path: d.path, added: 0, removed: 0 };
  f.added += added; f.removed += removed;
  t.files.set(d.path, f);
}

// What a turn amounted to, or null when no tool said anything about it.
export function turnSummary(t, endedAt) {
  const ms = t.ms > 0 ? t.ms : t.at && endedAt > t.at ? endedAt - t.at : null;
  const files = [...t.files.values()];
  const tokens = t.tin + t.tout || null;
  const cost = turnCost(t.costFrom, t.costTo);
  if (ms == null && !files.length && tokens == null && cost == null && !t.cread) return null;
  return { ms, files, tokens, tin: t.tin, tout: t.tout, reread: t.cread || null, cwrite: t.cwrite || 0, cost, ...turnRate(t, ms) };
}

// HOW FAST IT WROTE (Colin, 2026-10-19: "as an ai harness, i wonder about token
// speed and cross-model collaboration -- could we display tokens per second
// and also figure out how to maximize that number?"). The tool's own output
// count over the time the model spent on the turn: Claude Code reports that
// apart from the tools it ran (duration_api_ms → apiMs); a tool that reports
// only the turn's length is timed on all of it, tools included, and marked
// rough, because that undercounts the model.
export function turnRate(t, ms) {
  const over = t.apiMs > 0 ? t.apiMs : ms;
  if (!(t.tout > 1) || !(over >= 500)) return { tps: null };
  return { tps: Math.round((t.tout / over) * 10000) / 10, tpsRough: !(t.apiMs > 0) };
}

// …and how fast it is writing NOW: the characters each coder streamed in the
// last few seconds, on the engine's own clock (every event carries its t), at
// about four to a token. An estimate, shown with ~; the summary above has the
// tool's count. A coder that has written nothing for a window shows nothing.
export const RATE_WINDOW_MS = 4000;
export function noteWritten(s, t, n) {
  if (!(n > 0) || !Number.isFinite(t)) return;
  const r = (s.rate ||= []);
  r.push([t, n]);
  while (r.length && r[0][0] < t - RATE_WINDOW_MS) r.shift();
}
export function writingRate(s, now) {
  const r = s?.rate;
  if (!r?.length || r[r.length - 1][0] < now - RATE_WINDOW_MS) return null;
  let n = 0;
  for (const [t, c] of r) if (t >= now - RATE_WINDOW_MS) n += c;
  const span = Math.max(1000, Math.min(RATE_WINDOW_MS, now - r[0][0]));
  return n / 4 / (span / 1000);
}
// WHO GIVES A SECOND OPINION (kode's /compare, code-view.js compare): every
// other coding tool y3kode knows that is ready here and set up (`usable`),
// each in plan mode, where it reads and proposes and changes nothing, or, for
// a tool without one, ask mode, where every change waits for a yes. A tool
// with neither is left out: it would act on its own beside the person's own
// session, which a second opinion must never do. → [{ id, label, mode }]
export const ASIDE_MODES = ['plan', 'ask'];
export function asideTools(providers, current, usable = () => true) {
  const out = [];
  for (const p of Array.isArray(providers) ? providers : []) {
    if (!p || p.id === current || p.ready === false || !usable(p)) continue;
    const modes = Array.isArray(p.modes) ? p.modes : ASIDE_MODES;
    const mode = ASIDE_MODES.find((m) => modes.includes(m));
    if (mode) out.push({ id: p.id, label: p.label || p.id, mode });
  }
  return out;
}

// Every coder at once: the harness's own total, the number that grows when
// more of them write together. → { tps, writing } (writing: how many are)
export function harnessRate(S, now) {
  let tps = 0, writing = 0;
  for (const s of S.sessions.values()) {
    const r = s.state === 'running' ? writingRate(s, now) : null;
    if (r) { tps += r; writing++; }
  }
  return { tps, writing };
}

// THE ANSWERS, SIDE BY SIDE (code-view.js, the compare view). Colin asked
// about "cross-model collaboration" on 2026-10-19, and on 2026-10-21 said
// kode "can be majorly improved": /compare put each second opinion in a tab
// of its own, with no way to see the answers together and no way to act on
// one. A group is opened when /compare starts its asides; it holds the
// question, the session it was asked from (main) and the sessions asked
// beside it (asides), each joining as it takes the question. It ends when the
// person closes it or every aside has ended. A session can be in more than
// one group; the newest open one is its own.
let compareNo = 0;
export function openCompare(S, { question, main, asides = [], at = Date.now() } = {}) {
  const g = { id: 'cmp' + (++compareNo), question: String(question || ''), at, main, asides: [...asides], closed: false };
  S.compares.set(g.id, g);
  return g;
}
export function closeCompare(S, id) {
  const g = S.compares.get(id);
  if (g) g.closed = true;
  return g || null;
}
// Ended: closed by the person, or every aside has ended. One whose asides are
// still being started has none yet and is not ended; one that starts none at
// all is closed by compare() itself.
export function compareEnded(S, g) {
  if (!g || g.closed) return true;
  if (!g.asides.length) return false;
  return g.asides.every((sid) => S.sessions.get(sid)?.state === 'ended');
}
export function compareOf(S, sid) {
  if (!sid) return null;
  let found = null;
  for (const g of S.compares.values()) if (!compareEnded(S, g) && (g.main === sid || g.asides.includes(sid))) found = g;
  return found;
}

// What each coder in a group has answered so far, the one asked from first:
//   [{ sid, main, provider, label, model, text, state, plan, tps, tpsRough, cost, tokens, ms, live }]
//   text    every text block, and any plan it proposed, written after the
//           question, in order, up to the next message of the person's
//   state   starting · thinking · writing · waiting · done · stopped · failed
//   tps, cost, tokens, ms   from the turn's own summary (turnSummary), once it
//           landed — the tool's own numbers, never estimated
//   live    how fast it is writing now (writingRate), while it is
export const ANSWERING = new Set(['starting', 'thinking', 'writing', 'waiting']);
export const stillAnswering = (a) => ANSWERING.has(a?.state);
// THE CODING HISTORY (code-handoff.mjs checkTurn; CODE.md): the newest turn of a session as one short entry for the
// person's presence: where (the folder's name, never its path), what was asked, what was done (the coder's first words
// back, plain), which files (their names, when the turn changed any), and how it ended. null when there is no turn.
const plainOf = (t) => String(t || '').replace(/```[\s\S]*?```/g, ' ').replace(/`([^`]*)`/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*|__|^#+\s*|^>\s*/gm, '').replace(/\s+/g, ' ').trim();
export function turnToRemember(s, status = 'success') {
  if (!s || !Array.isArray(s.items)) return null;
  let u = -1;
  for (let i = s.items.length - 1; i >= 0; i--) if (s.items[i].kind === 'user') { u = i; break; }
  if (u < 0) return null;
  const parts = [];
  for (let i = u + 1; i < s.items.length; i++) {
    const it = s.items[i];
    if (it.kind === 'user') break;
    if (it.kind === 'assistant') for (const b of it.blocks || []) if (b.kind === 'text' && b.text) parts.push(b.text);
  }
  const reply = plainOf(parts.join('\n\n'));
  // the first sentence or two of the answer: the coder leads with what it did
  let did = '';
  for (const x of reply.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || []) { const next = (did + x).trim(); if (next.length > 280) break; did = next; if (did.length >= 120) break; }
  if (!did && reply) did = reply.slice(0, 279) + '…';
  const ask = plainOf(s.items[u].text).slice(0, 240);
  if (!ask && !did) return null;
  const files = [...new Set([...(s.turnFiles || [])].map((p) => String(p).split(/[\\/]/).pop()).filter(Boolean))].slice(0, 6);
  return { project: String(s.cwd || '').split(/[\\/]/).filter(Boolean).pop() || '', ask, did, files, outcome: status === 'success' ? 'done' : status === 'interrupted' ? 'stopped' : 'failed' };
}

export function compareAnswers(S, g, now = Date.now()) {
  if (!g) return [];
  return [g.main, ...g.asides].map((sid) => answerOf(S, g, sid, now));
}
function answerOf(S, g, sid, now) {
  const s = S.sessions.get(sid);
  const prov = Array.isArray(S.providers) ? S.providers.find((p) => p?.id === s?.provider) : null;
  const a = { sid, main: sid === g.main, provider: s?.provider || null, label: prov?.label || s?.provider || '', model: s?.model || null,
    text: '', state: 'starting', plan: false, tps: null, tpsRough: false, cost: null, tokens: null, ms: null, live: null };
  if (!s) return a;
  // where the question stands: the newest message of the person's that is the
  // question (else the newest at all — a tool may echo it trimmed)
  let from = -1, newest = -1;
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i];
    if (it.kind !== 'user') continue;
    if (newest < 0) newest = i;
    if (it.text === g.question) { from = i; break; }
  }
  if (from < 0) from = newest;
  if (from < 0) { if (s.state === 'ended') a.state = 'failed'; return a; }
  const parts = [];
  let end = null, sum = null, writing = false;
  for (let i = from + 1; i < s.items.length; i++) {
    const it = s.items[i];
    if (it.kind === 'user') break;   // the next thing asked: the answer stops here
    if (it.kind === 'assistant') {
      if (it.model && !/^<.*>$/.test(it.model)) a.model = it.model;
      for (const b of it.blocks) if (b.kind === 'text' && b.text) parts.push(b.text);
      if (!it.done) writing = true;
    } else if (it.kind === 'plan') { if (it.plan) parts.push(it.plan); a.plan = true; }
    else if (it.kind === 'turn-end') end = it;
    else if (it.kind === 'turn-sum') sum = it;
  }
  a.text = parts.join('\n\n');
  if (sum) { a.tps = sum.tps ?? null; a.tpsRough = !!sum.tpsRough; a.cost = sum.cost ?? null; a.tokens = sum.tokens ?? null; a.ms = sum.ms ?? null; }
  if (end) a.state = end.status === 'interrupted' ? 'stopped' : 'failed';
  else if (s.state === 'ended') a.state = a.text ? 'done' : 'failed';
  else if (sum) a.state = 'done';
  else if (s.waiting > 0) a.state = a.plan ? 'done' : 'waiting';   // a plan proposed is the answer; its card waits in its own session
  else if (s.state === 'running') { a.state = writing ? 'writing' : 'thinking'; a.live = writingRate(s, now); }
  else if (s.state === 'idle') a.state = a.text ? 'done' : 'thinking';
  // (else starting: the tool has not taken the question yet)
  return a;
}

// the helpers' choice as the engine says it (hello's `helpers`, helpers.changed, helpers.set's answer), or null
export function helpersOf(e) {
  if (!e || !Array.isArray(e.choices)) return null;
  const choices = e.choices.filter((c) => typeof c === 'string');
  return { model: choices.includes(e.model) ? e.model : null, own: typeof e.own === 'string' && e.own ? e.own : null, choices };
}

// THE COST OF ONE TURN, NEVER ESTIMATED. Claude Code and OpenCode report the
// session's running total, so a turn's cost is the total after it less the
// total before. A tool that said no total during the turn gives none (null:
// the summary leaves it out). A total that went DOWN is not a running total
// (a tool that reports each query on its own, or one that started counting
// again), so it is taken as given rather than subtracted into a negative.
export function turnCost(from, to) {
  if (typeof to !== 'number' || !Number.isFinite(to)) return null;
  if (typeof from !== 'number' || !Number.isFinite(from) || to < from) return to;
  return to - from;
}

// → { sid, changed: [items], meta: bool, engine: bool }
// `replay`: events reloaded from the engine's disk for one session — they carry
// old sequence numbers and must not move the live stream's position.
const picSide = (n) => (Number.isInteger(n) && n > 0 && n <= 100000 ? n : 0);   // (a picture's measure, or 0: not said)

export function apply(S, e, { replay = false } = {}) {
  const out = { sid: e.sid || null, changed: [], meta: false, engine: false };
  if (!replay) {
    if (typeof e.seq === 'number') { if (e.seq <= S.seq && e.epoch === S.epoch) return out; S.seq = e.seq; }
    if (e.epoch) S.epoch = e.epoch;
  }
  const touch = (...its) => { for (const it of its) if (it && !out.changed.includes(it)) out.changed.push(it); };

  // --- engine-wide ------------------------------------------------------------
  switch (e.type) {
    case 'engine.hello': out.engine = true; return out;
    case 'compact.changed':
      S.compact = { window: e.window | 0, own: e.own || null, choices: Array.isArray(e.choices) ? e.choices : [], default: e.default | 0 };
      out.engine = true; return out;
    // staying awake while there is work (y3kode 0.3.52): the switch, and what the computer is held awake for now
    case 'awake.changed':
      S.awake = e.able ? { able: true, on: !!e.on, held: e.held || null, why: e.why || null, plugged: e.plugged ?? null } : null;
      out.engine = true; return out;
    case 'helpers.changed':
      S.helpers = helpersOf(e);
      out.engine = true; return out;
    case 'keep.changed':
      S.keep = { on: !!e.on, sid: e.sid || null, since: e.since || null, waiting: e.waiting || null, paused: e.paused || null, fails: e.fails | 0,
        ...(e.stepped && typeof e.stepped === 'object' ? { stepped: e.stepped } : {}) };   // (0.3.34: on a lower model while one model's own limit resets)
      out.engine = true; return out;
    // (the conversation's own line in the dock: drawn with it, `meta`)
    case 'wake.changed':
      if (e.sid) {
        if (e.state === 'offered' || e.state === 'armed') S.wake.set(e.sid, { state: e.state, resetsAt: typeof e.resetsAt === 'number' ? e.resetsAt : null, until: typeof e.until === 'number' ? e.until : null, by: e.by || null,
          step: e.step && typeof e.step === 'object' && typeof e.step.from === 'string' && typeof e.step.to === 'string' ? { from: e.step.from, to: e.step.to } : null });
        else S.wake.delete(e.sid);
      }
      out.meta = true; return out;
    case 'provider.status':
      if (Array.isArray(e.providers)) S.providers = e.providers;
      if (e.provider && Array.isArray(e.models)) S.models = { ...S.models, [e.provider]: e.models };
      if (e.provider && Array.isArray(e.commands)) S.commands = { ...S.commands, [e.provider]: e.commands };
      // the plan a tool is signed in on (Claude Code: max, pro, …) — what the cost chip needs to say who pays
      if (e.provider && e.account !== undefined) S.accounts = { ...(S.accounts || {}), [e.provider]: e.account };
      out.engine = true;
      return out;
    case 'workspace.recent': S.recent = e.folders || []; out.engine = true; return out;
    case 'consent.pending': S.consent.set(e.id, { kind: e.kind, text: e.text }); out.engine = true; return out;
    case 'consent.resolved': S.consent.delete(e.id); out.engine = true; return out;
    default: break;
  }
  if (!e.sid) {
    if (e.type === 'notice' || e.type === 'error') { S.notices.push({ level: e.level || 'error', text: e.text || e.error || '' }); S.notices = S.notices.slice(-20); out.engine = true; }
    return out;
  }

  let s = S.sessions.get(e.sid);
  if (!s) {
    s = newSession(e.sid, e);
    S.sessions.set(e.sid, s);
    S.order.push(e.sid);
    out.meta = true;
  }

  switch (e.type) {
    case 'session.started':
      if (!s.startedAt) s.startedAt = e.t || Date.now();
      Object.assign(s, { provider: e.provider, cwd: e.cwd, mode: e.mode || s.mode, model: e.model || s.model, effort: e.effort || s.effort, providerSessionId: e.providerSessionId || s.providerSessionId, title: e.title || s.title });
      if (e.named) s.named = true;
      // the presence's hands (y3kode 0.3.27): a conversation reached for from
      // its room, never taken for the conversation here (code-view.js handsFromRoom)
      if (e.hands) s.hands = true;
      // continuing another session (Continue it, or gone back to before a
      // message): which one, and up to which of the person's messages — the
      // view draws that conversation above this one (code-view.js linkPrior)
      if (e.prior) { s.prior = e.prior; s.priorCut = Number.isInteger(e.priorCut) ? e.priorCut : null; }
      out.meta = true;
      break;
    case 'session.ready':
      // ready: it takes a message now (Codex, Gemini CLI and OpenCode refuse
      // one before; kode's /compare waits for this)
      Object.assign(s, { ready: true, version: e.version, model: e.model || s.model, mode: e.mode || s.mode, tools: e.tools || [], providerSessionId: e.providerSessionId || s.providerSessionId });
      if (e.auth !== undefined) s.authSource = e.auth;   // Claude Code's apiKeySource: 'none' is its own sign-in, anything else a key
      if (e.mcp) s.mcp = e.mcp;
      out.meta = true;
      break;
    case 'session.state': s.state = e.state; out.meta = true; break;
    case 'session.title': s.title = e.title; if ('named' in e) s.named = !!e.named; out.meta = true; break;
    case 'session.ended': {
      s.ended = { reason: e.reason, detail: e.detail || null };
      s.state = 'ended';
      s.turn = null;
      // anything still asking can no longer be answered
      for (const it of s.byKey.values()) if (/^(permission|question|plan)$/.test(it.kind) && !it.resolved) { it.resolved = 'cancelled'; touch(it); }
      for (const it of s.byKey.values()) if (it.kind === 'tool' && it.status === 'running') { it.status = 'stopped'; touch(it); }
      for (const a of s.agents.values()) if (a.status === 'running') a.status = 'stopped';
      // ...and nothing more is coming for a reply it was in the middle of
      for (const it of s.byKey.values()) if (it.kind === 'assistant' && closeReply(it)) touch(it);
      s.openReply.clear();
      s.waiting = 0;
      if (e.reason && !/^(exited|stopped)$/.test(e.reason)) {
        const n = item('notice', { level: 'error', text: e.reason === 'not-installed' ? 'The coding tool is not installed on this computer.' : `The session ended (${e.reason})${e.detail ? ': ' + String(e.detail).split('\n').slice(-3).join(' ') : ''}` });
        s.items.push(n); touch(n);
      }
      out.meta = true;
      break;
    }

    case 'turn.started':
      // A message sent while it works does not start the clock again. If the
      // tool then ends a second turn for it (a second result), that turn is
      // counted from where this one ended.
      if (s.turn && (s.state === 'running' || s.state === 'waiting')) s.turn.queued++;
      else s.turn = openTurn(s, e.t);
      s.state = 'running'; s.turnFiles = new Set(); out.meta = true;
      break;
    case 'turn.ended': {
      s.usage.turns++;
      for (const it of s.byKey.values()) if (it.kind === 'assistant' && closeReply(it)) touch(it);
      s.openReply.clear();
      // what was followed up while it ran goes now: no longer waiting
      if (s.queued?.length) { for (const it of s.queued) { it.queued = false; touch(it); } s.queued = []; }
      if (e.status !== 'success') {
        const n = item('turn-end', { status: e.status, error: e.error || null, auth: !!e.auth, at: e.t || null });
        s.items.push(n); touch(n);
        // stopped (or failed) part way: a command it was waiting on is not running any more, whatever was last heard of it
        // (one sent to the background goes on, and says when it ends)
        for (const it of s.byKey.values()) if (it.kind === 'tool' && it.status === 'running' && !it.background) { it.status = 'stopped'; touch(it); }
      }
      const t = s.turn;
      const sum = t && e.status === 'success' ? turnSummary(t, e.t) : null;
      if (sum) { const n = item('turn-sum', sum); s.items.push(n); touch(n); }
      s.turn = t?.queued && e.status === 'success' ? openTurn(s, e.t, t.queued - 1) : null;
      if (s.state !== 'ended') s.state = 'idle';
      out.meta = true;
      break;
    }

    case 'message.user': {
      // (`auto`: a line the switch sent on the person's behalf — drawn as its own, keep.mjs)
      // (`pics`, y3kode 0.3.65: the engine's names for the pictures of this message that it kept, drawn in the
      // person's own words, render/items.js: only names of the engine's own kind, and no more than it keeps of one)
      const pics = (Array.isArray(e.pics) ? e.pics : []).filter((p) => p && typeof p.id === 'string' && /^[a-f0-9]{16}$/.test(p.id)).slice(0, 8)
        .map((p) => ({ id: p.id, w: picSide(p.w), h: picSide(p.h) }));
      const it = item('user', { text: e.text, images: e.images || 0, ...(pics.length ? { pics } : {}), withNote: !!e.withNote, auto: e.auto || null, at: e.t || null });
      // FOLLOWED UP (slice 5): said while a turn is running, it waits for that turn's end (Claude Code's own queue),
      // and is drawn as waiting until then
      if (s.state === 'running' || s.state === 'waiting') { it.queued = true; (s.queued ||= []).push(it); }
      s.items.push(it); touch(it);
      break;
    }
    // Where a message of the person's stands in the coder's own conversation
    // (adapters/claude.mjs): `after` is what going back to just before it
    // resumes from (null: it was the first). The echoes come in the order the
    // messages went, so each anchors the oldest message still without one —
    // never one drawn from a conversation this one continues (before priorLen).
    case 'message.anchor': {
      let target = null;
      for (let i = s.items.length - 1; i >= (s.priorLen || 0); i--) {
        const it = s.items[i];
        if (it.kind !== 'user') continue;
        if (it.after !== undefined) break;
        target = it;
      }
      if (target) { target.after = e.after ?? null; target.uuid = e.uuid || null; touch(target); }
      break;
    }
    case 'message.start': {
      let it = s.byKey.get('m:' + e.id);
      if (!it) {
        it = item('assistant', { id: e.id, model: e.model || null, blocks: [], done: false, at: e.t || null });
        s.byKey.set('m:' + e.id, it);
        place(s, it, e.parentCallId);
        begun(s, it, touch);
      }
      touch(it);
      break;
    }
    case 'message.delta': case 'message.block': {
      let it = s.byKey.get('m:' + e.id);
      if (!it) {
        it = item('assistant', { id: e.id, model: null, blocks: [], done: false, at: e.t || null });
        s.byKey.set('m:' + e.id, it);
        place(s, it, e.parentCallId);
        begun(s, it, touch);
      }
      const i = e.block | 0;
      let b = it.blocks.find((x) => x.i === i);
      // (a block that begins on a reply that has ended begins closed: a late
      // fragment may still bring its words, and can never leave it "thinking…")
      if (!b) { b = { i, kind: e.kind, text: '', done: !!it.done }; it.blocks.push(b); it.blocks.sort((a, c) => a.i - c.i); }
      // A block the coder sent whole takes no more fragments: one that comes
      // after it is a late copy (held while the session was read from disk,
      // which already had the whole block) and would write its words twice.
      // One only ever streamed (Gemini CLI's, over ACP) and closed by its
      // message's end still takes them: its file has none of its words, so a
      // held fragment is the only copy there is.
      if (e.type === 'message.delta') { if (b.whole) break; b.text += e.text || ''; if (!replay) noteWritten(s, e.t, (e.text || '').length); }
      else { b.text = e.text || b.text; b.done = true; b.whole = true; b.kind = e.kind; }
      touch(it);
      break;
    }
    case 'message.end': {
      const it = s.byKey.get('m:' + e.id);
      if (it) { closeReply(it); if (s.openReply.get(it.parentUid ?? 0) === it) s.openReply.delete(it.parentUid ?? 0); touch(it); }
      break;
    }

    case 'tool.call': {
      let it = s.byKey.get('t:' + e.callId);
      if (!it) {
        it = item('tool', { callId: e.callId, name: e.name, tkind: e.kind, title: e.title, input: e.input, preview: e.preview || {}, status: 'running', output: null, diff: null, children: [], at: e.t || (replay ? null : Date.now()) });
        s.byKey.set('t:' + e.callId, it);
        place(s, it, e.parentCallId);
      }
      touch(it);
      break;
    }
    // Kept, but not a change on screen: nothing draws `progress`, and Codex and
    // OpenCode send one per chunk of a command's output — each was redrawing
    // the tool card (or the whole Task card around it) for nothing.
    case 'tool.progress': {
      const it = s.byKey.get('t:' + e.callId);
      if (it) it.progress = e.text;
      break;
    }
    case 'tool.result': {
      const it = s.byKey.get('t:' + e.callId);
      // sent to the background: the card goes on running until the task is done
      // (y3kode before 0.3.5 said it was done at launch, with the CLI's own note)
      const launched = e.background || (it?.tkind === 'task' && e.status === 'ok' && /^Async agent launched/.test(e.output?.text || ''));
      if (it && launched) {
        if (it.status !== 'ok' && it.status !== 'error') { Object.assign(it, { status: 'running', background: true, output: it.tkind === 'task' ? null : e.output || null }); touch(it); }
        const a = it.agent; if (a) a.background = true;
        out.meta = true;   // (the strip beside the composer lists it from now on: code-view.js besideTasks)
        break;
      }
      if (it) {
        Object.assign(it, { status: e.status, output: e.output || null, diff: e.diff || it.diff, exitCode: e.exitCode ?? null, ms: e.t && it.at ? e.t - it.at : null });
        touch(it);
      }
      // what this turn's edits did, file by file, for its summary
      if (Array.isArray(e.diff) && e.status !== 'error' && e.status !== 'denied') for (const d of e.diff) { if (s.turn) countFile(s.turn, d); if (d?.path) s.turnFiles.add(d.path); }
      break;
    }

    case 'permission.request': {
      const it = item('permission', { requestId: e.requestId, callId: e.callId, tool: e.tool, tkind: e.kind, title: e.title, input: e.input, preview: e.preview || {}, suggestions: e.suggestions || [], risk: e.risk, reason: e.reason || null,
        // (a host a command asks to reach, y3kode 0.3.31: a yes lasts the conversation, and every card says so: askedHost)
        lasts: e.lasts === 'session' ? 'session' : null,
        // (the outward door's card, y3kode 0.3.35: shown with where it goes, and answered by a click, never by Enter)
        door: e.door === 'push' ? 'push' : null, resolved: null });
      s.byKey.set('p:' + e.requestId, it);
      const tool = e.callId ? s.byKey.get('t:' + e.callId) : null;
      place(s, it, tool?.parentUid ? findCallOf(s, tool.parentUid) : null);
      if (tool) { tool.status = 'waiting'; touch(tool); }
      s.waiting++;
      touch(it);
      out.meta = true;
      break;
    }
    case 'permission.resolved': {
      const it = s.byKey.get('p:' + e.requestId);
      if (it && !it.resolved) {
        it.resolved = e.decision; it.scope = e.scope || 'once';
        s.waiting = Math.max(0, s.waiting - 1);
        const tool = it.callId ? s.byKey.get('t:' + it.callId) : null;
        if (tool && tool.status === 'waiting') { tool.status = e.decision === 'allow' ? 'running' : 'denied'; touch(tool); }
        touch(it);
        out.meta = true;
      }
      break;
    }
    case 'question.request': {
      const it = item('question', { requestId: e.requestId, callId: e.callId, questions: e.questions || [], resolved: null, answers: null });
      s.byKey.set('p:' + e.requestId, it);
      s.items.push(it); s.waiting++; touch(it); out.meta = true;
      break;
    }
    case 'question.resolved': {
      const it = s.byKey.get('p:' + e.requestId);
      if (it && !it.resolved) { it.resolved = 'answered'; it.answers = e.answers; s.waiting = Math.max(0, s.waiting - 1); touch(it); out.meta = true; }
      break;
    }
    case 'plan.proposed': {
      const it = item('plan', { requestId: e.requestId, callId: e.callId, plan: e.plan || '', resolved: null });
      s.byKey.set('p:' + e.requestId, it);
      s.items.push(it); s.waiting++; touch(it); out.meta = true;
      break;
    }

    case 'todo.update': s.todos = e.items || []; out.meta = true; break;
    // SUBAGENTS AND BACKGROUND TASKS, as Claude Code shows them (Colin,
    // 2026-10-21: "make sure that there is a way to display to the user how
    // many subagents are running, progress, etc -- everything that would be
    // shown in claude code"): each one's type, what it is doing now, its tool
    // uses, tokens and time, and when one sent to the background finishes, a
    // line saying so where the conversation is. A task is announced twice
    // (its call, then the CLI's own word, which knows more), so what comes is
    // merged into what is known.
    case 'subagent.started': {
      // (its clock runs from the engine's stamp; a live one without a stamp, from when it was first heard of)
      const a = s.agents.get(e.taskId) || { taskId: e.taskId, status: 'running', text: '', at: e.t || (replay ? null : Date.now()) };
      for (const k of ['callId', 'description', 'agentType', 'kind', 'background']) if (e[k] != null && e[k] !== '') a[k] = e[k];
      s.agents.set(e.taskId, a);
      const t = a.callId && s.byKey.get('t:' + a.callId);
      if (t) { t.agent = a; touch(t); }
      out.meta = true;
      break;
    }
    case 'subagent.progress': {
      const a = s.agents.get(e.taskId);
      if (a) { a.text = e.text; if (e.tool) a.tool = e.tool; taskNumbers(a, e); out.meta = true; }
      break;
    }
    case 'subagent.ended': {
      const a = s.agents.get(e.taskId);
      if (!a) { out.meta = true; break; }
      // y3kode before 0.3.5 ended a background subagent when it was launched
      if (/^Async agent launched/.test(e.summary || '')) { a.background = true; out.meta = true; break; }
      const was = a.status;
      a.status = e.status; if (e.summary) a.summary = e.summary;
      taskNumbers(a, e);
      a.end = e.t || a.end || null;
      const t = a.callId && s.byKey.get('t:' + a.callId);
      if (t) {
        // a background task's card waited for this (the engine sends its result
        // next; one before 0.3.5 never does)
        if (a.background && t.status === 'running') { t.status = e.status === 'completed' ? 'ok' : 'error'; if (e.summary) t.output = { text: e.summary }; }
        touch(t);
      }
      if (a.background && was === 'running' && !a.told) {
        a.told = true;
        // (what it was, kept as it ended: the line is drawn from this alone)
        const task = { kind: a.kind || null, agentType: a.agentType || null, status: a.status, tokens: a.tokens ?? null, tools: a.tools ?? null, ms: a.ms ?? (a.end && a.at ? a.end - a.at : null) };
        const n = item('task-done', { taskId: a.taskId, callId: a.callId || null, description: a.description || '', task, at: e.t || null });
        s.items.push(n); touch(n);
      }
      out.meta = true;
      break;
    }

    // Claude Code's end-of-turn reading knows only the window's size (used:
    // null) and the full one follows a moment later; taken whole, it emptied
    // the ring and an open context panel for that round trip. A count already
    // known is kept until the next one.
    case 'usage.context':
      if (e.used == null && s.usage.context?.used != null) break;
      s.usage.context = { used: e.used, limit: e.limit, percent: e.percent ?? (e.used && e.limit ? Math.round((100 * e.used) / e.limit) : null), breakdown: e.breakdown || null, ...(e.threshold > 0 ? { threshold: e.threshold } : {}) };
      out.meta = true;
      break;
    case 'usage.limits': {
      // A whole answer (Claude Code asked for its windows, status null) replaces them. A turn's own rate_limit_event
      // names only the 5-hour and weekly windows: it updates those and keeps the rest, or a model's own weekly window
      // (get_usage's) went from the panel at every turn (found by scripts/code-smoke.mjs, 17 Nov 2026).
      const next = Array.isArray(e.windows) ? e.windows : [], was = s.usage.limits?.windows || [];
      const same = (a, b) => a.kind === b.kind && (a.label || '') === (b.label || '');
      const all = e.status == null ? next.slice() : [...was.map((w) => next.find((n) => same(n, w)) || w), ...next.filter((n) => !was.some((w) => same(n, w)))];
      // "seven_day_overage_included" comes beside a model's own window with the same reset: the same limit under the
      // server's working name for it, and nobody's words (24 Dec 2026). Alone, it is kept.
      const extra = (w) => /overage/.test(String(w.kind || ''));
      const windows = all.filter((w) => !extra(w) || !all.some((o) => !extra(o) && o.kind !== 'five_hour' && Math.abs((o.resetsAt || 0) - (w.resetsAt || 0)) < 60000));
      // usage credits (0.3.25): get_usage says them whole; a refusal says only whether they would carry it, kept beside
      const credits = e.credits && typeof e.credits === 'object' ? (e.status == null ? e.credits : { ...(s.usage.limits?.credits || {}), ...e.credits }) : s.usage.limits?.credits || null;
      s.usage.limits = { status: e.status, windows, credits };
      // REFUSED BY THE PLAN'S LIMIT (0.3.25; Colin: "you can't reset your limit in y3k"). Nobody can reset it; the room
      // says when it resets, and where usage credits are his to turn on. Once a refusal: a second word of the same
      // refusal while that line is the newest thing in the room is not a second line.
      if (e.status === 'rejected' && !(s.items.at(-1)?.kind === 'limit')) {
        const it = item('limit', { windows: windows.filter((w) => w.resetsAt), credits, at: e.t || (replay ? null : Date.now()) });
        s.items.push(it); touch(it);
      }
      out.meta = true; break;
    }
    case 'usage.cost':
      s.usage.cost = { totalUsd: e.totalUsd, apiEquivalent: !!e.apiEquivalent };
      if (s.turn && typeof e.totalUsd === 'number' && Number.isFinite(e.totalUsd)) s.turn.costTo = e.totalUsd;
      out.meta = true;
      break;
    case 'usage.turn':
      s.usage.lastTurn = e;
      if (e.fast) s.usage.fastTurns = (s.usage.fastTurns | 0) + 1;   // a rapid turn: billed to usage credits (the cost chip)
      // the whole conversation's re-reading so far, and over how many turns (the context panel says it beside the
      // room's choice, which is what keeps it down); counted as a turn's own is, below
      if ((s.provider === 'claude' || e.cacheApart === true) && Number(e.cacheRead) > 0) {
        s.usage.reread = { tokens: (s.usage.reread?.tokens || 0) + Number(e.cacheRead), turns: (s.usage.reread?.turns || 0) + 1 };
      }
      if (s.turn) {
        s.turn.tin += e.inputTokens | 0; s.turn.tout += e.outputTokens | 0;
        // the conversation read again from the cache (2026-12-10): most of what a long one costs.
        // Claude Code's count is the whole turn's and apart from the input. Codex's and OpenCode's
        // adapters put the cache inside the input (Codex's for the last step alone), so theirs
        // would say the same tokens twice: only an engine that says `cacheApart` is believed for
        // them (none does yet, 25 Dec 2026: the adapters' half is on claude/turn-reread).
        if (s.provider === 'claude' || e.cacheApart === true) { s.turn.cread += Number(e.cacheRead) || 0; s.turn.cwrite += Number(e.cacheWrite) || 0; }
        if (e.durationMs > 0) s.turn.ms = e.durationMs;
        if (e.apiMs > 0) s.turn.apiMs += e.apiMs;   // the model's own time (turnRate)
      }
      out.meta = true;
      break;

    case 'mode.changed': s.mode = e.mode; out.meta = true; break;
    // the model nobody chose, said before the first line (0.3.56): one chosen, or already heard, stands
    case 'model.is': if (!s.model && e.model) { s.model = e.model; out.meta = true; } break;
    case 'model.changed': s.model = e.model; out.meta = true; break;
    case 'effort.changed': s.effort = e.effort; out.meta = true; break;
    case 'fast.changed': s.fast = { asked: !!e.asked, state: e.state || null, why: e.why || null }; out.meta = true; break;
    case 'ultracode.changed': s.ultracode = { on: !!e.on, requested: !!e.requested, available: e.available !== false }; out.meta = true; break;
    case 'mcp.status': s.mcp = e.servers || []; out.meta = true; break;
    case 'files.changed': {
      // The list is of the whole conversation (Claude Code's), and y3kode before 0.3.61 said it again after every step:
      // only a name that is new to it is this turn's. A file edited again is told by its step's own diff (tool.result).
      const had = new Set(s.files || []);
      for (const p of e.paths || []) if (!had.has(p)) s.turnFiles.add(p);
      s.files = e.paths || []; out.meta = true; break;
    }
    case 'git.status': s.git = { branch: e.branch, ahead: e.ahead | 0, behind: e.behind | 0, files: e.files || [] }; s.branch = e.branch; out.meta = true; break;
    // Said to or by the presence from the Code screen. Local to this page —
    // never sent to the engine, never on the coder's transcript.
    // THE ROOM'S OWN LINES (2026-10-30; code-view.js localCommand): a note the
    // room answers itself (/status), and a shell line (`!`) with its output —
    // kept with the conversation on screen, never sent to the coder.
    case 'local.note': {
      const it = item('note', { text: String(e.text || ''), title: e.title || null, at: Date.now() });
      s.items.push(it); touch(it);
      break;
    }
    case 'local.shell': {
      const it = item('shell', { id: e.id, command: String(e.command || ''), output: '', status: 'running', code: null, error: null, ms: 0, truncated: false, at: Date.now() });
      s.byKey.set('sh:' + e.id, it);
      s.items.push(it); touch(it);
      break;
    }
    case 'local.shell.done': {
      const it = s.byKey.get('sh:' + e.id);
      if (!it) break;
      Object.assign(it, { output: String(e.output || ''), status: e.error ? 'failed' : 'done', code: e.code ?? null, error: e.error || null, ms: e.ms || 0, truncated: !!e.truncated });
      touch(it);
      break;
    }
    case 'local.orion': {
      const it = item('orion', { who: e.who, text: e.text, name: e.name || null });
      if (e.id != null) s.byKey.set('or:' + e.id, it);
      s.items.push(it); touch(it);
      break;
    }
    // a line of the presence's still being written (code-view.js caption): grown in place
    case 'local.orion.update': {
      const it = s.byKey.get('or:' + e.id);
      if (!it) break;
      it.text = String(e.text || '');
      touch(it);
      break;
    }
    case 'compact': { const it = item('compact', { trigger: e.trigger, preTokens: e.preTokens }); s.items.push(it); touch(it); s.compactedAt = e.t || Date.now(); break; }
    // a line the presence kept as it worked here (y3kode 0.3.26): shown under the composer with a strike for a day
    // (code-view.js keptCard); its time is the handle to strike it by
    case 'self.kept': {
      if (!['journal', 'noticed'].includes(e.kind) || !Number.isFinite(e.t)) break;
      s.kept = [...(s.kept || []).filter((k) => k.t !== e.t), { kind: e.kind, t: e.t, text: String(e.text || '').slice(0, 600) }].slice(-12);
      out.meta = true;   // the dock redraws it
      break;
    }
    case 'notice': case 'error': {
      const it = item('notice', { level: e.level || (e.type === 'error' ? 'error' : 'info'), text: e.text || e.error || '', code: e.code || null });
      s.items.push(it); touch(it);
      break;
    }
    default: break;
  }
  if (out.changed.length && S.active !== s.sid) s.unread = true;
  return out;
}

function findCallOf(s, uid) {
  for (const [k, v] of s.byKey) if (v.uid === uid && k.startsWith('t:')) return v.callId;
  return null;
}

// --- selectors ----------------------------------------------------------------
export const activeSession = (S) => (S.active ? S.sessions.get(S.active) : null);
// Asked on every event and every keystroke, so no arrays are made to answer.
export function needsYou(S) {
  for (const s of S.sessions.values()) if (s.waiting > 0) return true;
  return false;
}
export const liveSessions = (S) => [...S.sessions.values()].filter((s) => s.state !== 'ended');

// The open card the keyboard answers: the newest unanswered one. `waiting`
// counts the open cards, so a session asking nothing is not walked at all.
// A HOST A COMMAND ASKS TO REACH (y3kode 0.3.31). Where Claude Code's sandbox keeps commands off the network it asks
// before a host it was not told of, and a yes to one lasts the conversation, not the one command. The engine says so
// on the ask (`lasts: 'session'`), and each card that shows it says so in plain words instead of "this once": the
// room's own (render/items.js permissionCard), the home screen's (home-run.js) and the one over the presence's chat
// bar (room-hands.js). An older y3kode never sends `lasts`, and its cards read as they always have.
// The host is shown as one only when it reads as one, a name or an address and nothing else: anything odd falls back
// to the card as it was, with the request shown whole. A long one is shown by its end, which says whose it is.
export const HOST_SHOWN = 80;
export function askedHost(it) {
  const host = it && it.lasts === 'session' && typeof it.input?.host === 'string' ? it.input.host : '';
  return host.length <= 255 && /^[A-Za-z0-9._:-]+$/.test(host) ? host : '';
}
export const hostTail = (host, max = HOST_SHOWN) => (host.length <= max ? host : '…' + host.slice(-(max - 1)));

export function openRequest(s) {
  if (!s || !s.waiting) return null;
  let found = null;
  for (const it of s.byKey.values()) if (/^(permission|question|plan)$/.test(it.kind) && !it.resolved) found = it;
  return found;
}

// WHAT IT IS DOING NOW, for the turn's own line: read from the transcript,
// with no event of its own. A card waiting on the person first; then the
// newest tool of this turn still running (inside a subagent's card, the
// subagent's own newest); then a thought or a reply still being written.
// Only this turn's items are read (newer than its mark), and the newest 80 at
// most: it is asked once a second.
export function nowDoing(s) {
  if (!s) return '';
  if (s.waiting > 0) return 'Waiting on you';
  const mark = s.turn ? s.turn.mark : Infinity;
  const recent = [];
  for (let i = s.items.length - 1; i >= 0 && recent.length < 80; i--) {
    const it = s.items[i];
    if (it.uid <= mark || it.code === 'prior') break;
    recent.push(it);
  }
  // (a task sent to the background is not what the turn is doing: the agents strip shows it)
  const tool = recent.find((it) => it.kind === 'tool' && it.status === 'running' && !it.background);
  if (tool) return toolDoing(innermost(tool));
  for (const it of recent) {
    if (it.kind !== 'assistant' || it.done) continue;
    const b = it.blocks[it.blocks.length - 1];
    if (b && !b.done) return b.kind === 'thinking' ? 'Thinking' : 'Writing';
  }
  return '';
}

function innermost(t) {
  if (t.tkind !== 'task' || !t.children?.length) return t;
  for (let i = t.children.length - 1; i >= 0; i--) {
    const c = t.children[i];
    if (c.kind === 'tool' && c.status === 'running') return innermost(c);
  }
  return t;
}

const baseName = (p) => String(p || '').split(/[\\/]/).filter(Boolean).pop() || '';
const clip = (t, n = 60) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
function toolDoing(t) {
  const inp = t.input || {};
  const file = baseName(inp.file_path || inp.path || inp.notebook_path || t.preview?.path);
  switch (t.tkind) {
    case 'bash': { const c = String(inp.command || '').trim().split('\n')[0]; return c ? 'Running ' + clip(c) : 'Running a command'; }
    case 'edit': case 'write': return file ? 'Editing ' + file : 'Editing a file';
    case 'read': return file ? 'Reading ' + file : 'Reading a file';
    case 'search': return 'Searching';
    case 'web': return 'On the web';
    case 'task': return inp.description ? 'Running a subagent: ' + clip(String(inp.description)) : 'Running a subagent';
    case 'todo': return 'Updating its todo list';
    case 'mcp': return 'Using ' + String(t.name || '').replace(/^mcp__/, '').replace(/__/, ' · ');
    default: return t.name ? 'Using ' + t.name : '';
  }
}

// `label`: the server's own name for a model's weekly window, where it gave one.
export function limitLabel(kind, label) {
  if (typeof label === 'string' && label) return 'weekly ' + label;
  if (kind === 'five_hour') return '5-hour';
  if (kind === 'seven_day') return 'weekly';
  // a window of its own for one model: seven_day_opus, seven_day_fable, …
  const m = /^seven_day_([a-z0-9]+)$/.exec(String(kind));
  if (m) return 'weekly ' + m[1][0].toUpperCase() + m[1].slice(1);
  return String(kind).replace(/_/g, ' ');
}

export function shortPath(p, home) {
  if (!p) return '';
  const s = home && p.startsWith(home) ? '~' + p.slice(home.length) : p;
  return s;
}
