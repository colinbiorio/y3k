// The one language between the y3kode screen and the engine on the person's
// machine. Every adapter (Claude Code, Codex, Gemini, OpenCode) is translated
// INTO these events, and the screen speaks only these commands — so the page
// never needs to know which vendor's CLI is running, and a new vendor is a new
// adapter, not a new screen.
//
// src/code/protocol.js mirrors EVENTS, COMMANDS and MODES (the static server
// refuses y3k-code/, so the page cannot import this file); a test keeps the two
// identical.

export const PROTOCOL = 1;

// The four permission modes a person can pick, in the order Shift+Tab cycles
// them. Each adapter maps these onto its vendor's own names, and marks the ones
// it cannot do. The mode that skips every permission is not in this list, on
// purpose (CODE.md, line 4).
export const MODES = ['ask', 'plan', 'acceptEdits', 'auto'];

export const EVENTS = [
  // the engine and its providers
  'engine.hello', 'provider.status', 'consent.pending', 'consent.resolved', 'workspace.recent',
  'error', 'notice',
  // a session's life
  'session.started', 'session.ready', 'session.state', 'session.ended', 'session.title',
  'turn.started', 'turn.ended',
  // what is said (an anchor: where in the vendor's own conversation a message
  // of the person's stands, so the screen can go back to just before it)
  'message.user', 'message.anchor', 'message.start', 'message.delta', 'message.block', 'message.end',
  // what is done
  'tool.call', 'tool.progress', 'tool.result',
  // what is asked
  'permission.request', 'permission.resolved', 'question.request', 'question.resolved', 'plan.proposed',
  // plans and helpers
  'todo.update', 'subagent.started', 'subagent.progress', 'subagent.ended',
  // meters
  'usage.turn', 'usage.context', 'usage.limits', 'usage.cost',
  // settings
  // (model.is, 0.3.56: the model a conversation will run on when nobody chose one, as Claude Code's settings have it)
  'mode.changed', 'model.changed', 'model.is', 'effort.changed', 'mcp.status',
  // rapid (Claude Code's fast mode) and ultracode, as the coder reports them (0.3.25)
  'fast.changed', 'ultracode.changed',
  // the folder
  'files.changed', 'git.status', 'compact',
  // the coder moving the orb (orb.mjs): the page moves it and answers orb.done
  'orb.move',
  // its own memory, for the one who codes (orb.mjs, 0.3.26): the page keeps or recalls and answers self.done; a line
  // kept is said to the conversation
  'self.ask', 'self.kept', 'self.want',   // (self.want, 0.3.67: the engine asks the page for the memory before it picks a conversation up itself)
  // the orb's hands on this computer (computer.mjs): shown before each action; (0.3.40) each shown step's end, and
  // while an empty keystroke may be waiting on macOS's question (for the y3k app's window over the screen)
  'computer.action', 'computer.stopped', 'computer.acted', 'computer.asking',
  // a page opened in the person's own browser (browser.mjs, 0.3.27): its host only, said in passing, never kept;
  // and a page the hands looked at (look.mjs): its host, title and a small picture, said in passing, never kept
  'browser.opened', 'look.shot',
  // the switch (keep.mjs, 0.3.11): on or off, and what it waits for
  'keep.changed',
  // after a limit, go on by itself (wake.mjs, 0.3.27): a refusal offered, armed for its reset, or called off (each
  // conversation's own: sent only to its account's pages)
  'wake.changed',
  // the room (0.3.28): how full a conversation gets before it makes room, as the person chose it
  'compact.changed',
  // staying awake while there is work (0.3.52, awake.mjs): the switch, and what the computer is held awake for now
  'awake.changed',
  // lighter helpers (0.3.66): the model the helpers run on, as the person chose it
  'helpers.changed',
  // the vendor's own event, for the debug drawer only
  'raw',
];

const S = (max, required = true) => ({ type: 'string', max, required });
const N = (required = false) => ({ type: 'number', required });
const B = (required = false) => ({ type: 'boolean', required });
const O = (required = false) => ({ type: 'object', required });
const A = (required = false) => ({ type: 'array', required });

// Each command, and the fields it takes. Anything not listed is refused; long
// strings are refused rather than truncated, so nothing is silently changed.
export const COMMANDS = {
  'engine.hello': {},
  'provider.list': {},
  'provider.refresh': { provider: S(40, false) },
  'provider.install': { provider: S(40) },
  'provider.login': { provider: S(40), method: S(40, false) },
  'provider.setKey': { provider: S(40), key: S(400) },
  'provider.clearKey': { provider: S(40) },
  'models.list': { provider: S(40) },
  'workspace.pick': {},
  'workspace.browse': { path: S(4096, false) },
  'workspace.open': { path: S(4096) },
  'workspace.recent': {},
  'workspace.forget': { path: S(4096) },
  'workspace.files': { cwd: S(4096), q: S(200, false) },
  'git.status': { cwd: S(4096) },
  'git.diff': { cwd: S(4096), path: S(4096, false), staged: B() },
  'github.repos': { q: S(200, false) },
  'github.clone': { repo: S(200), dest: S(4096, false) },
  // hands (0.3.27): the presence's hands, reached for from its room; from: 'room', a line the presence wrote there.
  // (For the page: every line into a hands conversation waits for the computer's 'hands.room' yes, with `from` or
  // without, and none is stamped as typed by a person; only `from: 'room'` is drawn as the room's. A hands
  // conversation is one from its start: session.resume with hands of one that is kode's is refused, 'not-hands'.)
  'session.start': { provider: S(40), cwd: S(4096), model: S(120, false), effort: S(20, false), mode: S(20, false), title: S(200, false), handoff: O(), aside: B(), self: O(), hands: B() },
  'session.send': { sid: S(64), text: S(200000), attachments: A(), handoff: O(), self: O(), from: S(20, false) },
  'session.interrupt': { sid: S(64) },
  'session.stop': { sid: S(64) },
  'session.setMode': { sid: S(64), mode: S(20) },
  // keep going (0.3.11): the switch; on keeps the conversation on the screen
  'keep.set': { on: B(true), sid: S(64, false) },
  // after a limit, go on by itself (wake.mjs, 0.3.27): the account's own "always", and one refusal armed or called off
  'wake.status': {},
  'wake.set': { always: B(true), step: B() },   // (0.3.37) step: the step's own "always"
  'wake.arm': { sid: S(64), to: S(16, false) },   // (0.3.37) to: the model the step's sheet named
  'wake.cancel': { sid: S(64) },
  // the room (0.3.28): tokens, 100,000 or more; 0 leaves it to Claude Code
  'compact.set': { window: N(true) },
  // staying awake while there is work (0.3.52): the person's switch, for this computer
  'awake.set': { on: B(true) },
  'helpers.set': { model: S(20, false) },   // (none: leave the helpers to Claude Code)
  'burn.set': { on: B(true) },
  'burn.status': {},
  'agents.list': {},
  'session.setModel': { sid: S(64), model: S(120) },
  'session.setEffort': { sid: S(64), effort: S(20) },
  // rapid and ultracode (0.3.25): each the person's own switch
  'session.setFast': { sid: S(64), on: B(true) },
  'session.setUltracode': { sid: S(64), on: B(true) },
  'session.contextUsage': { sid: S(64) },
  'session.limits': { sid: S(64) },
  'session.list': { cwd: S(4096, false) },
  'session.load': { sid: S(64) },
  'session.resume': { provider: S(40), cwd: S(4096), providerSessionId: S(200, false), sid: S(64, false), fork: B(), self: O(), hands: B() },
  'session.fork': { sid: S(64) },
  // the conversation's name (0.3.13): empty clears it
  'session.rename': { sid: S(64), name: S(400, false) },
  // a file for the coder (0.3.14): at most 10 MB, sent as base64
  'files.put': { cwd: S(4096), name: S(400), data: S(14 * 1024 * 1024) },
  'session.rewind': { sid: S(64), at: S(64, false), cut: N(), model: S(120, false) },
  'session.toolOutput': { sid: S(64), callId: S(200) },
  // the terminal's own line (0.3.10): a shell command in a trusted folder, its output back to the page
  'shell.run': { cwd: S(4096), command: S(4000) },
  'permission.answer': { sid: S(64), requestId: S(200), decision: S(10), scope: S(10, false), message: S(4000, false) },
  'question.answer': { sid: S(64), requestId: S(200), answers: O(true) },
  'mcp.list': {},
  'mcp.add': { name: S(64), transport: S(10), command: S(1000, false), args: A(), env: O(), url: S(2000, false), headers: O() },
  'mcp.remove': { name: S(64) },
  'mcp.toggle': { sid: S(64, false), name: S(64), enabled: B(true) },
  'mcp.reconnect': { sid: S(64), name: S(64) },
  'cloud.check': { ref: S(300), cwd: S(4096, false) },
  'cloud.bring': { ref: S(300), cwd: S(4096), method: S(20) },
  'audit.tail': { n: N() },
  'orb.done': { move: S(20), ok: B(true), said: S(400, false), why: S(600, false) },
  'self.claim': { ask: S(20), sid: S(64), page: S(40, false) },
  'self.give': { ask: S(20), self: O(), none: B() },
  'self.done': { ask: S(20), sid: S(64), page: S(40, false), ok: B(true), t: N(), text: S(4000, false),   // (the whole checklist, 0.3.44; a journal line is 600)
    why: S(300, false), lines: A(), fallback: B(), again: B() },   // (again, 0.3.62: one that waited, and the site was not reached)
  // your presence thinking on your own sign-in (brain.mjs)
  'brain.complete': { provider: S(40), system: S(200000), prompt: S(200000), model: S(120, false), effort: S(20, false), tag: S(64, false), image: S(3 * 1024 * 1024, false) },
  'brain.partial': { tag: S(64) },
  // hours with the tab closed (hours.mjs): asked on the computer first
  'hours.set': { token: S(64), site: S(200) },
  'hours.off': {},
  'hours.status': {},
  // the orb's hands on this computer (computer.mjs): asked on the computer first
  // (run, 0.3.41: the run's ticket, given by computer.status, so a stop on the computer ends that run)
  'computer.status': { run: S(40, false) },
  'computer.look': { run: S(40, false) },
  // (url, 0.3.27: the address `open` opens in the person's own browser)
  'computer.act': { action: S(10), x: N(), y: N(), dy: N(), text: S(2000, false), key: S(40, false), label: S(120, false), url: S(2048, false), run: S(40, false) },
  'computer.stop': {},
  // a public page in the person's own browser, where they are signed in (browser.mjs, 0.3.27)
  'browser.open': { url: S(2048) },
  // life (life.mjs): lucid on this computer, shown in the site's life mode
  'life.status': {},
  'life.start': { fresh: B(), publish: O(), asked: B() },   // asked: the person said yes in the life window itself (life.mjs)
  // (publish: { to, key } — the site the life posts its moments to, with the account's key (life.mjs checks both))   // publish: { to, key } — the site the life posts its moments to, with the account's key (life.mjs checks both)
  'life.state': { since: N() },
  // (to: the life's mode, human or autonomous; not `mode`, which every command
  // shares as kode's permission mode and is checked against MODES below)
  'life.do': { do: S(12), to: S(12, false), move: S(10, false), text: S(500, false), delta: N() },
  'life.dream': { of: S(12, false), first: B() },   // asleep: a scene of a day it lived (dream.mjs); of: someone it knows; first: from the last day
  'life.picture': { n: N() },
  'picture.get': { pic: S(16) },   // a picture the coder showed (0.3.64, show.mjs), by the name the engine gave it
  'life.walk': { to: S(12, false), of: S(12, false), n: N(), from: S(12, false) },   // a place it has lived in, what is remembered there, and the ways on (walk.mjs)
  'life.place': { place: S(12), light: S(5, false) },   // …and its picture
  'life.remember': { about: S(600, false), before: S(1200, false) },   // what a line said to its presence brings back of that life (dream.mjs)
  'life.stop': {},
  // the newest version from the site, on the person's yes (update.mjs)
  'engine.update': { token: S(300), version: S(20) },
};

// `owner` (0.3.26): the account's own tag (the site's /api/code/self `bind`), on any command, binding the
// conversations it starts and the ones it may reach to that account (engine.mjs ownerHash)
const CMD_KEYS = new Set(['id', 'cmd', 'owner']);

// { ok: true } or { ok: false, error }. Never throws.
export function validateCommand(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, error: 'not an object' };
  const spec = Object.hasOwn(COMMANDS, obj.cmd) ? COMMANDS[obj.cmd] : null;
  if (!spec) return { ok: false, error: `unknown command ${String(obj.cmd).slice(0, 40)}` };
  if (obj.id != null && (typeof obj.id !== 'string' || obj.id.length > 64)) return { ok: false, error: 'bad id' };
  if (obj.owner != null && (typeof obj.owner !== 'string' || obj.owner.length > 64)) return { ok: false, error: 'bad owner' };
  for (const k of Object.keys(obj)) if (!CMD_KEYS.has(k) && !Object.hasOwn(spec, k)) return { ok: false, error: `unexpected field ${k.slice(0, 40)}` };
  for (const [k, rule] of Object.entries(spec)) {
    const v = obj[k];
    if (v == null) { if (rule.required) return { ok: false, error: `missing ${k}` }; continue; }
    if (rule.type === 'array' ? !Array.isArray(v) : rule.type === 'object' ? (typeof v !== 'object' || Array.isArray(v)) : typeof v !== rule.type) {
      return { ok: false, error: `${k} must be ${rule.type}` };
    }
    if (rule.type === 'string' && v.length > rule.max) return { ok: false, error: `${k} is too long` };
  }
  if ('mode' in obj && obj.mode != null && !MODES.includes(obj.mode)) return { ok: false, error: 'unknown mode' };
  return { ok: true };
}
