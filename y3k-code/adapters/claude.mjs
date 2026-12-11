// Claude Code, driven through the UNMODIFIED `claude` binary — not the Agent SDK —
// in its long-lived streaming mode, answering its permission prompts from the
// y3kode screen.
//
// Why the binary and not the SDK: the binary is the Claude Code the person
// installed and signed into. y3kode drives it as it is — on their own `claude`
// login, the default — or, only if they chose one on this machine, on an API
// key of theirs. Never set from the page (CODE.md).
//
// The protocol (verified against claude 2.1.283, fixture in
// test/fixtures/code/claude-2.1.283-edit-allow.ndjson):
//   stdin:  {"type":"user","message":{role,content},"parent_tool_use_id":null}
//           {"type":"control_request","request_id","request":{"subtype":…}}
//           {"type":"control_response","response":{"subtype":"success","request_id","response":…}}
//   stdout: system/init, stream_event (partial deltas), assistant (one content
//           block per event), user (tool_result + tool_use_result), result,
//           rate_limit_event, control_request (can_use_tool, …), control_response.
//
// The person's own configuration applies — their CLAUDE.md, memory, hooks and
// connectors — so none of --safe-mode, --bare, --restricted, --strict-mcp-config
// or --tools is ever passed, and neither is anything that skips permissions.
// (The one exception: the presence's hands, 0.3.27, carry y3k's own server alone, --strict-mcp-config by buildArgs'
// strictMcp. Kode never does.)

import { randomUUID } from 'node:crypto';
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { resolve as resolvePath, isAbsolute, join, dirname } from 'node:path';
import { homedir, platform as osPlatform } from 'node:os';
import { spawnChild, stopChild, childEnv, ndjson, resolveBin, run, tempFile } from '../proc.mjs';
import { editPreview, writePreview, fromStructuredPatch, countChanges, parseUnified, previewable } from '../diff.mjs';
import { toolKind, riskOf, resultText, capOutput, toolTitle } from './base.mjs';
import { ORB_TOOL_ID, SELF_TOOL_IDS, LOOK_TOOL_ID } from '../orb.mjs';
import { PROVIDERS } from '../providers.mjs';
import { HANDS_ASK, HANDS_DENY, HANDS_KEEP_DIRS, HANDS_KEEP_FILES, HANDS_HOOK_MIN, HANDS_HOOK_SOURCE, HANDS_WEB_TOOLS, HANDS_OUTWARD_TOOLS, HOOK_FILE, HOOK_TIMEOUT_S, versionAtLeast, hookCommand, webVerdict } from '../hands.mjs';
import { playwrightCaches, SECRETISH } from '../look.mjs';
import { SITE_ORIGINS } from '../http.mjs';
import { judgeTool } from '../stop.mjs';

// y3k's generic modes → Claude Code's. ('default' is what the control channel
// calls the mode that asks; newer CLIs name it 'manual' on the command line.)
const MODE_TO_CLAUDE = { ask: 'default', plan: 'plan', acceptEdits: 'acceptEdits', auto: 'auto' };
const CLAUDE_TO_MODE = { default: 'ask', manual: 'ask', plan: 'plan', acceptEdits: 'acceptEdits', auto: 'auto', dontAsk: 'ask' };
// Only a table's own names count: 'constructor' or 'toString' would otherwise
// be found on every object and taken for a mode.
const toClaude = (m) => (Object.hasOwn(MODE_TO_CLAUDE, m) ? MODE_TO_CLAUDE[m] : null);
const fromClaude = (m) => (Object.hasOwn(CLAUDE_TO_MODE, m) ? CLAUDE_TO_MODE[m] : null);

export const CAPS = Object.freeze({
  modes: ['ask', 'plan', 'acceptEdits', 'auto'], permissionPrompts: true, questions: true, planApproval: true,
  todos: true, subagents: true, diffs: true, contextUsage: true, limits: true, cost: true, mcpLive: true,
  resume: true, fork: true, models: true, effort: true, images: true, rewind: true,
  // rapid (Claude Code's fast mode) and ultracode, 0.3.25: each switched by the person only
  fast: true, ultracode: true,
});

export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];

// Never sent, whatever a caller asks for. Checked by test/code-claude.test.mjs.
export const FORBIDDEN_ARGS = ['--safe-mode', '--bare', '--restricted', '--strict-mcp-config', '--tools', '--setting-sources',
  '--dangerously-skip-permissions', '--allow-dangerously-skip-permissions', 'bypassPermissions'];

export async function detect({ override, env } = {}) {
  const bin = resolveBin('claude', { override, env });
  if (!bin) return { installed: false };
  const v = await run(bin, ['--version'], { timeout: 10000 });
  return { installed: v.code === 0, bin, version: (v.stdout.match(/\d+\.\d+\.\d+/) || [null])[0] };
}

// WHAT `claude auth status --json` SAYS, READ STRICTLY (2026-11-27). Only a
// boolean is an answer. This used to take anything falsy for "signed out", so a
// reply that carried neither field (a newer client renaming one, or some other
// object on stdout) would have told a signed-in person to sign in. A reply
// that does not say either way is 'unknown', and unknown goes ahead: a session
// that cannot get in says so in the client's own words.
export function readAuthStatus(stdout) {
  try {
    const j = JSON.parse(stdout);
    const said = typeof j?.loggedIn === 'boolean' ? j.loggedIn : typeof j?.authenticated === 'boolean' ? j.authenticated : null;
    if (said === null) return { state: 'unknown', method: null };
    return { state: said ? 'signed-in' : 'signed-out', method: j.authMethod || j.method || null, account: j.email || j.account || null, raw: j };
  } catch { return { state: 'unknown', method: null }; } // an older CLI without `auth status` says nothing either way
}
export async function authStatus(bin, env) {
  const r = await run(bin, ['auth', 'status', '--json'], { env, timeout: 15000 });
  return readAuthStatus(r.stdout);
}

// The folders every session is kept out of, whatever mode: keys, cloud
// credentials, and y3kode's own settings.
// (8 Dec 2026: anchored at the root of the disk, `Read(//Users/x/.ssh/**)`, as the hands' are. They were written
// `Read(/Users/x/.ssh/**)` before, and in a file passed with --settings a single leading slash is that file's own folder,
// not the root (code.claude.com/docs/en/permissions, "Where a pattern anchors"), so they matched nothing. They were
// always meant to keep every session out of the keys' folders and y3kode's own: now they do, kode's included.)
// `hands` (0.3.27): a hands conversation's settings, and only theirs (a kode conversation's are exactly as before).
// Colin, 6 Dec 2026: "with anything that changes the live site or pushes code needing the user's okay first". So
// pushing, merging, publishing and deploying ask (hands.mjs HANDS_ASK: an ask rule prompts in every mode, auto
// included), and .env files and the founder's screenshot scripts are kept out (HANDS_DENY).
// THE WEB. Searching it, and fetching or looking at the site's own pages (`site`: http.mjs SITE_ORIGINS), go on
// without a card, so the talk is not stopped by them. Any other host is left to the person's mode, a card or auto
// mode's own review: an address the hands wrote can carry what the presence knows to whoever owns the page, and an
// allow rule would answer before either looked (code.claude.com/docs/en/permission-modes, "How auto mode evaluates
// actions"). So WebFetch is allowed by host (a `domain:` rule matches that host alone, so www is named too), the look
// is in no allow rule (the adapter answers for the site's own pages, ownPage below), and the hook asks about any
// address long enough to carry more than a page's name (hands.mjs webVerdict).
// The keys' folders and files (HANDS_KEEP_DIRS, HANDS_KEEP_FILES) and y3kode's own folder (where the hands' hook and
// settings are) are neither read nor changed, and the folders of the browsers the look runs are not changed. And
// nothing outside the folder it works in is read by its file tools, with a shell command that reads there asking
// first, in every mode (permissions.blockReadsOutsideWorkingDirectories, Claude Code 2.1.257 and later:
// code.claude.com/docs/en/settings-reference): the person's other folders are not the hands' to read unasked.
// hands.hook: { command, args } runs the PreToolUse hook (hands.mjs) on every Bash, PowerShell and Monitor command,
// for the spellings a rule misses, and on WebFetch and the look; a hook that cannot run blocks the call instead of
// letting it through (onFailure "block"), and hooks stay on whatever the folder's own settings say (disableAllHooks
// false: a --settings file outranks project and local settings, code.claude.com/docs/en/hooks).
// `compact` (0.3.29): { command, args } runs the hook that says what to keep when Claude Code makes room by itself
// (COMPACT_KEEP above), for a kode conversation and a hands one alike; without it the settings are the rules alone.
export function denyRules(configDir, { hands = null, compact = null, platform = osPlatform(), home = homedir(), env = process.env, site = SITE_ORIGINS } = {}) {
  const dirs = ['.ssh', '.aws', '.gnupg', '.config/gcloud', '.kube', '.docker'].map((d) => join(home, d));
  if (configDir) dirs.push(configDir);
  const rules = [];
  // (9 Dec 2026: Read and Edit alone. Claude Code warns at every start that a `Write(path)` deny rule is never matched,
  // seven lines of it here, checked with 2.1.332; an Edit rule is the one every tool that changes a file answers to,
  // Write among them: code.claude.com/docs/en/permissions.)
  for (const d of dirs) for (const t of ['Read', 'Edit']) rules.push(`${t}(${rootPattern(d, platform)}/**)`);
  // y3k's own tool, the orb (orb.mjs), is never asked about: it moves the orb
  // beside the chat and touches nothing on the computer
  // the orb, and the presence's own memory tools (0.3.26): none touches this computer; each line kept goes to the
  // person's own account through their own page, shown to them with a strike
  const allow = [ORB_TOOL_ID, ...SELF_TOOL_IDS];
  const keeping = keepHook(compact);
  if (!hands) return { permissions: { deny: rules, allow }, ...(keeping ? { hooks: { PreCompact: keeping } } : {}) };
  // (on Windows Claude Code may run a command as PowerShell: the same words ask there too)
  const ask = platform === 'win32' ? [...HANDS_ASK, ...HANDS_ASK.map((r) => r.replace(/^Bash\(/, 'PowerShell('))] : [...HANDS_ASK];
  const kept = [];
  for (const d of HANDS_KEEP_DIRS) for (const t of ['Read', 'Edit']) kept.push(`${t}(${rootPattern(join(home, d), platform)}/**)`);
  for (const f of HANDS_KEEP_FILES) for (const t of ['Read', 'Edit']) kept.push(`${t}(${rootPattern(join(home, f), platform)})`);
  if (configDir) for (const t of ['Read', 'Edit']) kept.push(`${t}(${rootPattern(configDir, platform)}/**)`);
  const programs = browserHomes({ platform, home, env }).map((d) => `Edit(${rootPattern(d, platform)}/**)`);
  const deny = [...kept, ...HANDS_DENY, ...(platform === 'win32' ? HANDS_DENY.filter((r) => r.startsWith('Bash(')).map((r) => r.replace(/^Bash\(/, 'PowerShell(')) : []), ...programs];
  // (8 Dec 2026) a skill's injected shell commands do not pass a PreToolUse hook, so the hands run none
  // (disableSkillShellExecution: code.claude.com/docs/en/settings-reference); and the connectors Claude Code fetches
  // from claude.ai are not theirs (disableClaudeAiConnectors; servers passed with --mcp-config, y3k's own, stay; the
  // person's other servers are left out by --strict-mcp-config, buildArgs strictMcp)
  const out = { permissions: { deny, ask, allow: [...allow, ...siteHosts(site).map((h) => `WebFetch(domain:${h})`), 'WebSearch'], blockReadsOutsideWorkingDirectories: true },
    disableSkillShellExecution: true, disableClaudeAiConnectors: true };
  if (hands.hook?.command) {
    out.disableAllHooks = false;
    const run = () => [{ type: 'command', command: hands.hook.command, args: hands.hook.args || [], timeout: HOOK_TIMEOUT_S, onFailure: 'block' }];
    out.hooks = { PreToolUse: [{ matcher: 'Bash|PowerShell|Monitor', hooks: run() }, { matcher: HANDS_WEB_TOOLS.join('|'), hooks: run() },
      { matcher: HANDS_OUTWARD_TOOLS.join('|'), hooks: run() }] };
  }
  if (keeping) out.hooks = { ...(out.hooks || {}), PreCompact: keeping };
  return out;
}

// The site's own hosts, from the origins the engine's door already trusts (http.mjs SITE_ORIGINS): never a second list.
export const siteHosts = (origins = SITE_ORIGINS) => [...new Set(origins.map((o) => { try { return new URL(o).hostname; } catch { return null; } }).filter(Boolean))];
// A page of the site's own, by an address that carries no more than its name: the one look the adapter answers
// without a card (any other is left to Claude Code's own permission flow: a card, or auto mode's review).
export function ownPage(url, origins = SITE_ORIGINS) {
  let u;
  try { u = new URL(String(url ?? '').trim()); } catch { return false; }
  return origins.includes(u.origin) && !u.username && !u.password && webVerdict(u.href) === null;
}

// A path as a rule anchored at the root of the disk: `//` (a single `/` would be the settings file's own folder); on
// Windows the drive as Claude Code writes it, /c/... (code.claude.com/docs/en/permissions).
export function rootPattern(p, platform = osPlatform()) {
  let s = String(p);
  if (platform === 'win32') {
    s = s.replace(/\\/g, '/');
    const m = /^([A-Za-z]):\/?(.*)$/.exec(s);
    if (m) s = `/${m[1].toLowerCase()}/${m[2]}`;
  }
  s = s.replace(/\/+$/, '');
  return '/' + (s.startsWith('/') ? s : `/${s}`);
}
// Where the browsers the look may run are kept (look.mjs findBrowser): the hands never change what is there
export function browserHomes({ platform = osPlatform(), home = homedir(), env = process.env } = {}) {
  return [...(platform === 'darwin' ? ['/Applications', join(home, 'Applications')] : []), ...playwrightCaches({ platform, home, env })];
}
// What the hands' hook keeps them out of (hands.mjs handsVerdict `keep`): the keys' folders and files, y3kode's own
// folder, and where the look's browsers are kept, other than the system's own /Applications (a command may name
// that to open an app; the rules above keep it unchanged)
export function handsKeep(configDir, { platform = osPlatform(), home = homedir(), env = process.env } = {}) {
  const paths = [...HANDS_KEEP_DIRS.map((d) => join(home, d)), ...HANDS_KEEP_FILES.map((f) => join(home, f)), ...(configDir ? [configDir] : []),
    ...browserHomes({ platform, home, env }).filter((d) => d !== '/Applications')];
  return { home, paths };
}
// Whether this Claude Code can be the hands: one new enough to block on a hook that cannot run (HANDS_HOOK_MIN),
// and a way to run the hook. → null, or { code, error } said as the reason the hands were not started.
export function handsReady({ version, env = process.env, hook = (p) => hookCommand(p, { env }) } = {}) {
  if (!versionAtLeast(version, HANDS_HOOK_MIN)) {
    return { ok: false, code: 'old-client', error: `Your presence's hands need Claude Code ${HANDS_HOOK_MIN} or newer, which can be made to ask you before anything is pushed or deployed${version ? ` (this one is ${version})` : ''}. To update it, run claude update in Terminal, then try again.` };
  }
  if (!hook('/hands-hook.mjs')) {
    return { ok: false, code: 'no-hook', error: 'Your presence\'s hands need Node.js on this computer to read each command before it runs. Install it from nodejs.org, then try again.' };
  }
  return null;
}

// Values that reach the command line come from the page, so each must look like
// what it claims to be — above all, never like a flag.
const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MODEL = /^[A-Za-z0-9][A-Za-z0-9._:\[\]-]{0,119}$/;
export const isSessionId = (s) => typeof s === 'string' && SESSION_ID.test(s);
export const isModel = (s) => typeof s === 'string' && MODEL.test(s);

// WHAT CLAUDE CODE REMEMBERS. Its transcript of a conversation lives in its own
// settings folder (~/.claude, or CLAUDE_CONFIG_DIR), under projects/, one
// folder per working folder — the folder's path with every character that is
// not a letter or a digit turned into '-' (/Users/colin/y3k-code/p-vs-np →
// -Users-colin-y3k-code-p-vs-np) — as <session id>.jsonl, written from the
// first message. A session stopped before its first turn never gets one, and
// Claude Code throws old ones away (cleanupPeriodDays, 30 by default).
// `claude --resume` of an id with no transcript ends at once, before a word
// of output: "No conversation found with session ID: …", exit 1 — and on
// 2026-10-29 the engine then wrote a crashed row pointing at the same id,
// which the room's "continue the last conversation" took again, forever. So
// it is looked for first: under this folder's transcripts, then, as Claude
// Code itself does, under every other folder's; and a resume with none is
// refused before anything is spawned (engine.mjs, code 'lost'). Best-effort:
// null when it cannot tell (no transcripts folder, or one it cannot read),
// never a guess.
export const NO_TRANSCRIPT = /No conversation found with session ID/i;
export const projectDirName = (cwd) => String(cwd).replace(/[^a-zA-Z0-9]/g, '-');
export const transcriptHome = (env = process.env) => env.CLAUDE_CONFIG_DIR || join(env.HOME || homedir(), '.claude');
export function hasTranscript({ cwd, id, env = process.env } = {}) {
  if (!isSessionId(id)) return false;
  const projects = join(transcriptHome(env), 'projects');
  const file = `${String(id).toLowerCase()}.jsonl`;
  const has = (dir) => { try { return statSync(join(dir, file)).isFile(); } catch { return false; } };
  let dirs;
  try { dirs = readdirSync(projects); } catch { return null; }
  if (has(join(projects, projectDirName(cwd)))) return true;
  if (dirs.length > 5000) return null;   // too many to look through: not known, not "no"
  for (const d of dirs) if (has(join(projects, d))) return true;
  return false;
}

// The model's time on one turn, from the process's running total of it
// (duration_api_ms, onResult below): what the total grew by, or, when it went
// down (a new process counting again), the total itself.
export const turnApiMs = (total, before) => (total >= before ? total - before : total);

// A task of the CLI's, as the page names it: a subagent, a shell left running
// in the background, or something newer the page calls a task.
// (0.3.25: a workflow, as ultracode runs one, is its own kind: many agents in
// phases, run by a script Claude wrote, working on behind the turn)
const TASK_KINDS = { local_agent: 'agent', remote_agent: 'agent', local_bash: 'shell', local_workflow: 'workflow' };
export const taskKind = (t) => TASK_KINDS[t] || (t ? 'task' : 'agent');
// How far a task has come, as Claude Code counts it under each one: tokens,
// tool uses, time. Only the numbers it gave.
export function taskUsage(u) {
  const n = (x) => (Number.isFinite(x) && x >= 0 ? Math.round(x) : null);
  const out = {};
  if (u && typeof u === 'object') {
    if (n(u.total_tokens) != null) out.tokens = n(u.total_tokens);
    if (n(u.tool_uses) != null) out.tools = n(u.tool_uses);
    if (n(u.duration_ms) != null) out.ms = n(u.duration_ms);
  }
  return out;
}
// a finished task's card: done, stopped, or failed
export const taskStatus = (s) => (s === 'completed' ? 'ok' : /^(killed|stopped|cancelled)$/.test(String(s)) ? 'stopped' : 'error');

// EXTRAS a Claude Code version may not have. Each makes the screen richer —
// live text as it is written, the person's own message echoed back, a
// subagent's words as it works, a named session, a thinking level — and none is
// needed for a session to run. Versions differ (a person's install is rarely
// the one this was built against, and some of these are hidden from --help, so
// asking --help cannot tell), so an extra the binary rejects at startup is
// dropped and the session is started again without it (see start() below).
const UNSUPPORTED = new Map();   // bin path → Set of extras it rejected
// (--append-system-prompt-file, 0.3.26: the presence's own memory, engine.mjs selfBlock. Dropped by a Claude Code
// that does not know it, the engine puts the memory on the first line instead: carriesSystem() says which.)
export const OPTIONAL_FLAGS = ['--include-partial-messages', '--replay-user-messages', '--forward-subagent-text', '-n', '--effort', '--append-system-prompt-file'];
const VALUED = new Set(['-n', '--effort', '--append-system-prompt-file']);   // an optional flag whose value goes with it

// GOING BACK (resumeAt): Claude Code's own truncating resume, --resume-session-at
// <message uuid> — the conversation up to and including that message, nothing
// after it. Hidden from --help; verified against claude 2.1.286, where a fork
// keeps the history's message ids, so a session can go back more than once.
// Never one of the OPTIONAL_FLAGS: dropped, it would resume the whole
// conversation the person asked to leave behind.
// `strictMcp` (0.3.27, the presence's hands only): only the servers passed here, y3k's own, never the person's other
// connectors. It is one of the FORBIDDEN_ARGS for kode on purpose (kode carries the person's own configuration), so it
// is added after that check, by this one named path alone.
export function buildArgs({ mode, model, effort, name, sessionId, resumeId, resumeAt, fork, mcpConfigPath, settingsPath, systemAppendPath, skip = null, strictMcp = false } = {}) {
  if (model != null && !isModel(model)) throw new Error('bad model name');
  if (resumeId != null && !isSessionId(resumeId)) throw new Error('bad session id');
  if (sessionId != null && !isSessionId(sessionId)) throw new Error('bad session id');
  if (resumeAt != null && (!resumeId || !isSessionId(resumeAt))) throw new Error('bad message id');
  const args = ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
    '--permission-prompt-tool', 'stdio', '--replay-user-messages', '--forward-subagent-text'];
  const m = toClaude(mode);
  if (m && m !== 'default') args.push('--permission-mode', m);
  if (model) args.push('--model', model);
  if (effort && EFFORTS.includes(effort)) args.push('--effort', effort);
  if (name) args.push('-n', name.replace(/^-+/, ''));
  if (resumeId) {
    args.push('--resume', resumeId);
    if (resumeAt) args.push('--resume-session-at', resumeAt);
    if (fork) args.push('--fork-session', '--session-id', sessionId || randomUUID());
  } else {
    args.push('--session-id', sessionId || randomUUID());
  }
  if (mcpConfigPath) args.push('--mcp-config', mcpConfigPath);
  if (settingsPath) args.push('--settings', settingsPath);
  if (systemAppendPath) args.push('--append-system-prompt-file', systemAppendPath);
  for (const a of args) if (FORBIDDEN_ARGS.some((f) => a === f || a.startsWith(f + '='))) throw new Error(`refusing to pass ${a}`);
  if (strictMcp === true) args.push('--strict-mcp-config');
  if (!skip || !skip.size) return args;
  const out = [];
  for (let i = 0; i < args.length; i++) {
    if (!skip.has(args[i])) { out.push(args[i]); continue; }
    if (VALUED.has(args[i])) i++;   // its value goes with it
  }
  return out;
}

// Build the env for the child. Their own login (the default): an API key in the
// environment would silently win over it and bill that key instead, so it is
// removed. A key they chose here: that key, from the engine's store. Never
// another provider's key.
//
// HOW MANY AGENTS A WORKFLOW RUNS AT ONCE (0.3.25, from the parked slider of
// 13 Nov). Claude Code's own ceiling is sixteen, whatever the computer, and
// sixteen agents each running tools of their own is more than a small one
// carries: so half its gigabytes, never under two. Four on 8 GB, eight on 16,
// Claude Code's own sixteen from 32 up. A number the person set themselves (the
// variable, in their own environment) stays theirs.
export const WORKFLOW_AGENTS_ENV = 'CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS';
export function workflowAgents(totalBytes) {
  const gb = Math.round(Number(totalBytes) / 2 ** 30);
  if (!Number.isFinite(gb) || gb <= 0) return 16;   // not known: Claude Code's own
  return Math.min(16, Math.max(2, Math.floor(gb / 2)));
}
// HOW FULL A CONVERSATION GETS BEFORE CLAUDE CODE MAKES ROOM (0.3.28). Every step of a turn re-reads the whole
// conversation, so its size is what a turn costs. Left to itself in these sessions, Claude Code makes room only when
// the model's window is nearly full: 967,000 tokens of a million (asked of 2.1.332: get_context_usage, "model-default").
// Measured on one long conversation of Colin's and Orion's (11,291 steps, 3 Nov to 9 Dec 2026): the middle step re-read
// 390,000 tokens, and re-reading was three quarters of everything the plan was spent on. With the room set, Claude
// Code makes room by itself, in the middle of a turn if it must, 33,000 tokens before it is full (tried with 2.1.332:
// a room of 100,000 made room three times in one turn, at 76,000). The variable is Claude Code's own, and outranks its
// command, flag and setting (code.claude.com/docs/en/model-config, "Set the auto-compact window"); it takes a count
// of 100,000 or more, and is capped at the model's window. One the person set themselves, outside y3k, is left alone.
export const COMPACT_ENV = 'CLAUDE_CODE_AUTO_COMPACT_WINDOW';
// WHAT TO KEEP WHEN CLAUDE CODE MAKES ROOM BY ITSELF (0.3.29). With a room of 200,000 it does so often, in the middle
// of a turn, and until now with a summary of its own choosing: kode's words for what to keep reached only the
// compactions kode asked for (/compact with them, between turns). Claude Code takes what a PreCompact hook prints as
// the instructions for its summary (code.claude.com/docs/en/hooks; tried with 2.1.332 in a stream-json session, the
// hook in a --settings file: three automatic summaries in one turn, each begun with the line the hook asked for). So
// every conversation is given one, for automatic compactions only (`auto`): a compaction someone asked for is told
// what to keep by whoever asked. The words are kode's own (src/code/code-view.js COMPACT_FOCUS), and one sentence
// more, for the middle of a task. The hook is a file of two lines beside the session's settings, run with no shell
// (hands.mjs hookCommand); where it cannot be run, or the person has hooks off, the summary is Claude Code's own, as
// it was. A hook that fails stops nothing (only an exit of 2 would, and this one prints and ends).
export const COMPACT_KEEP = 'Keep what matters to continuing this one conversation: what we are building and why; the decisions made and their reasons; what is open and what comes next; the file paths, commands, names and numbers that matter; how this person likes to work and what they have asked for; and what has passed between us. Drop tool output, resolved errors and superseded attempts. If this comes in the middle of a task, say exactly what was being done, the step it had reached and what remains, so the work goes on without a break.';
export const KEEP_HOOK_FILE = 'compact-keep.mjs';
export const KEEP_HOOK_SOURCE = `// y3kode: what to keep when Claude Code makes room by itself (written by the engine; gone with the session).\nprocess.stdout.write(${JSON.stringify(COMPACT_KEEP)});\n`;
export const KEEP_HOOK_TIMEOUT_S = 10;
// Only a Claude Code known to read a hook written this way is given one: the hands' own floor (hands.mjs
// HANDS_HOOK_MIN; tried on 2.1.332). An older one, or one whose version is not known, is given the rules alone, as
// before: a settings file it could not read whole would lose it the rules that keep it out of the keys' folders.
export const KEEP_HOOK_MIN = HANDS_HOOK_MIN;
// the hook as a session's settings name it: { command, args } (hookCommand) → the PreCompact entry, or null
export const keepHook = (run) => (run?.command ? [{ matcher: 'auto', hooks: [{ type: 'command', command: run.command, args: run.args || [], timeout: KEEP_HOOK_TIMEOUT_S }] }] : null);
export const COMPACT_MIN = 100_000;
export const COMPACT_MAX = 1_000_000;
// `hands` (0.3.27): the presence's hands get less of it (handsEnv, below). A kode conversation's is as it was.
// `compactWindow` (0.3.28): the room, in tokens; null leaves it to Claude Code.
export function claudeEnv(base, { auth, apiKey, totalMem = null, hands = false, compactWindow = null } = {}) {
  const OTHER = /^(OPENAI_API_KEY|CODEX_API_KEY|GEMINI_API_KEY|GOOGLE_API_KEY|OPENROUTER_API_KEY|DEEPSEEK_API_KEY|MOONSHOT_API_KEY|XAI_API_KEY|MISTRAL_API_KEY|GROQ_API_KEY|DASHSCOPE_API_KEY|ZHIPU_API_KEY)$/;
  const drop = auth === 'subscription' ? ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN'] : [];
  const env = childEnv(base, { drop, dropPattern: OTHER });
  if (auth !== 'subscription' && apiKey) env.ANTHROPIC_API_KEY = apiKey;
  const agents = totalMem ? workflowAgents(totalMem) : 16;
  if (agents < 16 && !env[WORKFLOW_AGENTS_ENV]) env[WORKFLOW_AGENTS_ENV] = String(agents);
  if (Number.isInteger(compactWindow) && compactWindow >= COMPACT_MIN && compactWindow <= COMPACT_MAX && !env[COMPACT_ENV]) env[COMPACT_ENV] = String(compactWindow);
  return hands ? handsEnv(env) : env;
}

// WHAT A HANDS CONVERSATION IS STARTED WITH (0.3.27). A command the hands run inherits Claude Code's environment, and
// whatever is in it can be printed (`env`) and sent on. So a variable named like a secret (look.mjs SECRETISH: a
// token for GitHub, npm or a host that deploys, a database's password) is not handed to a hands conversation at all.
// What Claude Code itself signs in or is set up with stays: its own (ANTHROPIC_*, CLAUDE_*), the sign-in of a cloud
// it was pointed at (and only then), and the counts that only sound like a secret (MAX_THINKING_TOKENS). And Claude
// Code is told to keep even those from the commands it runs (CLAUDE_CODE_SUBPROCESS_ENV_SCRUB:
// code.claude.com/docs/en/env-vars, "What the subprocess environment scrub removes"), so its sign-in stays its own.
// git and gh go on with the sign-in they keep themselves (the keychain, `gh auth login`), and ask first as ever.
const CLOUD_SIGN_INS = [[/^CLAUDE_CODE_USE_(BEDROCK|MANTLE|ANTHROPIC_AWS)$/, /^AWS_/], [/^CLAUDE_CODE_USE_(VERTEX|ANTHROPIC_GOOGLE_CLOUD)$/, /^(GOOGLE|GCLOUD|CLOUDSDK)_/],
  [/^CLAUDE_CODE_USE_FOUNDRY$/, /^AZURE_/]];
export function handsEnv(env) {
  const on = (v) => !!v && !/^(0|false|no|off)$/i.test(String(v));
  const clouds = CLOUD_SIGN_INS.filter(([flag]) => Object.keys(env).some((k) => flag.test(k) && on(env[k]))).map(([, theirs]) => theirs);
  const own = (k) => /^(ANTHROPIC|CLAUDE)_/.test(k) || /^MAX_\w*TOKENS$/.test(k) || clouds.some((re) => re.test(k));
  const out = {};
  for (const [k, v] of Object.entries(env)) if (!SECRETISH.test(k) || own(k)) out[k] = v;
  out.CLAUDE_CODE_SUBPROCESS_ENV_SCRUB = '1';
  return out;
}

// SIGNED OUT MID-SESSION. Claude Code keeps its sign-in on the computer, and it
// can lapse — an OAuth token that expired and would not refresh. Then every
// turn fails the same way: ten "Retrying: authentication_failed" lines and a
// raw "API Error: 401 OAuth access token has expired". Retrying cannot fix it
// and a status code tells nobody what to do, so it is said once, in words,
// with the fix — which is Claude Code's own, on the computer.
//
// AND THE WORDS CHANGE (2026-11-27). Claude Code 2.1.312 and later end such a
// turn with "Failed to authenticate: OAuth session expired and could not be
// refreshed": no 401, no "token", no "/login", so nothing in the pattern knew
// it. Colin's sign-in in the terminal had lapsed (its refresh token was no
// longer accepted; the Claude app, which keeps a sign-in of its own, was fine)
// and on the orb screen every turn of his presence was filed as a plain
// refusal: four in that morning's activity log, none of them saying "sign in".
// A session was spared only because the stream also carries the code
// `authentication_failed`; a thought (`claude -p`) carries the sentence alone.
// The sentence is here now, with the debug log's "refresh token is no longer
// valid" and the plain "Not logged in". And because the next rewording will not
// be here either, a thought no longer trusts the wording alone: brain.mjs asks
// `claude auth status` before it calls a failed turn a refusal.
export const AUTH_FAIL = /authentication_failed|failed to authenticate|\bAPI Error: 401\b|OAuth (?:access |refresh )?(?:token|session)|could not be refreshed|not logged in|invalid (?:x-)?api[ -]?key|\brun \/login\b|re-?authenticate/i;
// (its own, apart from the Claude app's: a person who uses the app all day is
// signed in THERE and reads "sign in to Claude Code" as a fault in y3kode)
// (the command is the table's: `claude` alone opens an ordinary prompt when the
// sign-in has lapsed, and asks for nothing; see providers.mjs)
export const SIGNED_OUT_TEXT = `Claude Code's sign-in on this computer has expired, so your message never reached Claude. It is the terminal's own sign-in, kept apart from the Claude app's. To fix it: open Terminal, type ${PROVIDERS.claude.login} and press Return, then approve the page that opens in your browser. Then send your message again here.`;

// THE PLAN'S WINDOWS, AS CLAUDE CODE ITSELF SHOWS THEM. get_usage's
// rate_limits carries the 5-hour and weekly windows, a weekly window for each
// model the server names (model_scoped, with the server's own label), and,
// beside them, windows kept under the server's internal code names. Those were
// drawn as they came: Colin's plan panel grew a row called "iguana necktie",
// at 0%, resetting in 33 days. Claude Code's own /usage leaves them out — they
// have no name a person would know — so they are left out here too: only the
// windows it names itself, and the server's labelled ones.
// The slash commands Claude Code reports at initialize, bounded: a name, its
// argument hint, a line of description, its aliases, and whether it is one of
// Claude Code's own. Anything that is not a plain name is dropped.
export function commandsOf(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const c of list.slice(0, 400)) {
    const name = String(c?.name || '');
    if (!/^[\w:.-]{1,80}$/.test(name) || name.startsWith('__')) continue;
    out.push({
      name,
      hint: String(c.argumentHint || '').slice(0, 120),
      description: String(c.description || '').split('\n')[0].slice(0, 240),
      aliases: Array.isArray(c.aliases) ? c.aliases.filter((x) => /^[\w:.-]{1,40}$/.test(String(x))).slice(0, 6).map(String) : [],
      builtin: !!c.builtin,
    });
  }
  return out;
}

const NAMED_WINDOWS = ['five_hour', 'seven_day', 'seven_day_opus', 'seven_day_sonnet'];
export function planWindows(rl) {
  if (!rl || typeof rl !== 'object') return [];
  const rows = [];
  for (const kind of NAMED_WINDOWS) {
    const w = rl[kind];
    if (w && typeof w === 'object' && typeof w.utilization === 'number') rows.push({ kind, utilization: w.utilization, resetsAt: w.resets_at || null });
  }
  for (const m of Array.isArray(rl.model_scoped) ? rl.model_scoped : []) {
    const label = String(m?.display_name || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
    if (!label || typeof m.utilization !== 'number') continue;
    // a model already among the named windows (seven_day_opus) is not drawn twice
    if (rows.some((w) => w.kind.slice(10).toLowerCase() === label.toLowerCase())) continue;
    rows.push({ kind: 'seven_day_model', label, utilization: m.utilization, resetsAt: m.resets_at || null });
  }
  return rows;
}

// USAGE CREDITS, AS get_usage SAYS THEM (0.3.25). What carries a Claude plan
// past its limits, and what rapid is paid from: on or off, why off, and this
// month's spend and cap. Read only: they are turned on, capped and bought on the
// person's own page (claude.ai/settings/usage), never from here. Amounts come as
// minor units with their exponent (`spend`), or as cents (`extra_usage`).
export function creditsOf(rl) {
  const x = rl && typeof rl.extra_usage === 'object' ? rl.extra_usage : null;
  const sp = rl && typeof rl.spend === 'object' ? rl.spend : null;
  if (!x && !sp) return null;
  const on = typeof x?.is_enabled === 'boolean' ? x.is_enabled : typeof sp?.enabled === 'boolean' ? sp.enabled : null;
  const why = String(x?.disabled_reason || sp?.disabled_reason || '').replace(/[^\w-]/g, '').slice(0, 40) || null;
  const money = (m) => (m && Number.isFinite(m.amount_minor) ? m.amount_minor / 10 ** (Number.isFinite(m.exponent) ? m.exponent : 2) : null);
  const cents = (v) => (Number.isFinite(v) ? v / 100 : null);
  const currency = String(sp?.limit?.currency || sp?.used?.currency || x?.currency || 'USD').replace(/[^A-Z]/g, '').slice(0, 3) || 'USD';
  return { on, why: on === false ? why : null, used: money(sp?.used) ?? cents(x?.used_credits), cap: money(sp?.limit) ?? cents(x?.monthly_limit), currency };
}

// THE STOP BEFORE WHAT CANNOT BE UNDONE (CODE.md line 10, One Orion step 2; ASLEEP: only `opts.stop` wakes it, and
// nothing sets it yet). y3kode registers a PreToolUse hook of its own in `initialize` (no matcher: every tool, the
// subagents' too), with onFailure 'block' (probed 10 Dec 2026 against Claude Code 2.1.332,
// .scratch/one-orion/stop-probe/FINDINGS.md: without it a failed answer lets the call run). Claude Code calls it back
// before each tool; the judge (stop.mjs) reads the call:
//   pass  no decision: the person's mode and rules go on as ever
//   keep  the engine keeps a copy first (opts.stop.keep), then no decision; a copy that fails asks instead
//   ask   permissionDecision 'ask' with the judge's words: Claude Code asks through the same card as any permission,
//         in every mode, auto included, and the person's own allow rules cannot wave it through (probed). Its card
//         offers no "always": an irreversible step is said yes to once.
export const STOP_HOOK_ID = 'y3k-stop';
export const STOP_HOOK_MIN = HANDS_HOOK_MIN;
const STOP_KEEP_MS = 12000;   // a copy is waited for this long, inside the hook's 15 s   // onFailure 'block' (2.1.295)
export function stopHookAnswer(verdict, findings = []) {
  if (verdict !== 'ask') return {};
  const top = findings.find((f) => f.verdict === 'ask') || findings[0] || {};
  const reason = `y3kode stops here: this ${top.words || 'cannot be undone'}${top.targets?.length ? ` (${top.targets.slice(0, 3).join(', ').slice(0, 200)})` : ''}. It goes on only with the person's yes.`;
  return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: reason } };
}

export function createClaudeAdapter({ sid, cwd, emit, audit, bin, env, tmpDir, configDir, opts = {} }) {
  if (opts.resumeId && !isSessionId(opts.resumeId)) throw new Error('bad session id');
  const sessionId = opts.fork || !opts.resumeId ? randomUUID() : opts.resumeId;
  let mode = toClaude(opts.mode) ? opts.mode : 'ask';
  let model = opts.model || null;
  let effort = opts.effort || null;
  let child = null;
  let state = 'idle';
  let ended = false;
  let stopping = false;
  let reqNo = 0;
  const pendingOurs = new Map();   // our control requests → resolver
  const pendingTheirs = new Map(); // CLI's permission/question/plan requests → {tool, input, kind, callId}
  const calls = new Map();         // tool_use_id → {name, input, kind, parentCallId, preview}
  const streaming = new Map();     // parent call id ('' for the main agent) → message id streaming now
  let turnNo = 0;
  let signedOutSaid = false;   // said once per failing stretch; a good turn resets it
  // THE PLAN'S METER, KEPT CURRENT. Claude Code reports the 5-hour and weekly
  // windows of its own accord only now and then (a rate_limit_event), so the
  // bars sat on whatever it said last while the plan moved on — a turn here, a
  // chat on claude.ai, another session (Colin: "why does it still say 92% if it
  // went up to 93%"). So they are asked for: once the session is up, after
  // every turn, and every few minutes while it is open — at most once in ten
  // seconds, since each ask is one small request to Anthropic.
  let limitsTimer = null, limitsAt = 0;
  const freshLimits = () => {
    if (ended || Date.now() - limitsAt < 10000) return;
    limitsAt = Date.now();
    limits().catch(() => { /* the bars keep their last numbers */ });
  };
  const signedOut = () => { if (signedOutSaid) return; signedOutSaid = true; emit({ type: 'notice', level: 'error', code: 'signed-out', text: SIGNED_OUT_TEXT }); };
  // RAPID AND ULTRACODE (0.3.25; Colin, 29 Nov 2026: "you can't select ultracode
  // or rapid mode -- those would be great"). Each is the person's to switch, and
  // each is said as Claude Code reports it, never as the wish. Rapid is Claude
  // Code's fast mode: `asked` is what was asked of it (apply_flag_settings), and
  // `state` and `why` are its own fast_mode_state and fast_mode_disabled_reason,
  // from its initialize answer, its init and every result (on, off, cooldown).
  // Out of usage credits it goes on at standard speed and says so once a turn
  // (a `notification`); that turn did not run fast, whatever its result says.
  // Ultracode is read back from get_settings' `applied` after each ask.
  const fast = { asked: false, state: null, why: null };
  let fastTurnRefused = false;      // this turn: "out of usage credits", so it ran at standard speed
  const ultra = { on: false, requested: false, available: null };
  const fastSaid = () => emit({ type: 'fast.changed', asked: fast.asked, state: fast.state, why: fast.why });
  function fastFrom(e) {
    if (!e || typeof e.fast_mode_state !== 'string') return;
    const state = e.fast_mode_state.slice(0, 20);
    const why = typeof e.fast_mode_disabled_reason === 'string' ? e.fast_mode_disabled_reason.replace(/[^\w-]/g, '').slice(0, 60) || null : null;
    if (state === fast.state && why === fast.why) return;
    fast.state = state; fast.why = why;
    fastSaid();
  }
  let files = [];                  // temp files to remove at the end
  let systemFile = null;           // the presence's memory, for --append-system-prompt-file (0.3.26)
  const changed = new Set();
  const agentsSeen = new Set();    // subagent ids already announced
  // The CLI sends each finished block as its own `assistant` event, so a block's
  // place in its message comes from the stream (content_block_start order),
  // falling back to a count when there was no stream.
  const blockOrder = new Map();    // message id → { starts: [index…], next }
  const partial = new Map();       // 'id:block' → streamed text not yet finished
  const taskAlias = new Map();     // the CLI's task id → the Task call's id
  // BACKGROUND TASKS (a subagent or a shell sent off with run_in_background,
  // which is the CLI's default for agents): the call's result comes back at
  // once ("launched"), and the task goes on working. Its card stays running
  // until the CLI's task_notification says it is done, and that is when the
  // card gets its result.
  const bgCalls = new Set();       // call ids of tasks launched to the background, not yet done
  const tasksDone = new Set();     // call ids whose task_notification has come
  // A notification that lands while no turn is running starts one of the
  // CLI's own (the main agent is told the task finished); no message of the
  // person's began it, so the next `init` is that turn starting.
  let toldWhileIdle = false;
  // WHERE THE CONVERSATION STANDS: the uuid of the main agent's newest message
  // in Claude Code's own transcript (an assistant block, a tool result, the
  // person's message). Each message of the person's is anchored to the one
  // before it (message.anchor), which is where going back to just before it
  // resumes. A session that resumes another starts where that one stood.
  let lastMain = [opts.resumeAt, opts.startAfter].find((x) => isSessionId(x)) || null;
  // `up`: the process said its first word ({ ok: true }), or ended before it
  // did ({ ok: false, why }) — what the engine waits on before letting go of
  // the session a new one replaces.
  let upSaid = null;
  const up = new Promise((resolve) => { upSaid = resolve; });
  let whyNotUp = null;

  const setState = (s) => { if (s !== state) { state = s; emit({ type: 'session.state', state: s }); } };

  // What was written to a process that has not said a word yet: if it turns
  // out to be one that refuses an extra at startup (start(), below), the next
  // one is handed the same words — the first message is never lost to a retry.
  let early = [];
  let heardFromChild = false;
  function write(obj) {
    if (!child || child.stdin.destroyed) return false;
    if (!heardFromChild) early.push(obj);
    try { child.stdin.write(JSON.stringify(obj) + '\n'); return true; } catch { return false; }
  }

  function control(request, timeoutMs = 15000) {
    const request_id = `y3k-${++reqNo}`;
    return new Promise((resolve) => {
      const t = setTimeout(() => { pendingOurs.delete(request_id); resolve({ ok: false, error: 'timeout' }); }, timeoutMs);
      t.unref?.();
      pendingOurs.set(request_id, (r) => { clearTimeout(t); resolve(r); });
      if (!write({ type: 'control_request', request_id, request })) { clearTimeout(t); pendingOurs.delete(request_id); resolve({ ok: false, error: 'not running' }); }
    });
  }

  function reply(request_id, response) {
    write({ type: 'control_response', response: { subtype: 'success', request_id, response } });
  }

  // --- the preview shown on a permission card, computed BEFORE asking ---------
  function previewFor(name, input = {}) {
    const kind = toolKind(name);
    const abs = (p) => (p ? (isAbsolute(p) ? p : resolvePath(cwd, p)) : p);
    try {
      // A PREVIEW READS ONLY INSIDE THE FOLDER (diff.mjs previewable): outside it, the card names the path, no diff
      if ((name === 'Edit' || name === 'Write') && !previewable(abs(input.file_path), cwd)) return { path: input.file_path, diff: null, outside: true };
      if (name === 'Edit') {
        const d = editPreview(abs(input.file_path), input.old_string, input.new_string, !!input.replace_all);
        return { path: input.file_path, diff: d ? [d] : null };
      }
      if (name === 'MultiEdit') {
        return { path: input.file_path, diff: null, edits: (input.edits || []).length };
      }
      if (name === 'Write') return { path: input.file_path, diff: [writePreview(abs(input.file_path), input.content)] };
      if (kind === 'bash') return { command: input.command, cwd, description: input.description || null, background: !!input.run_in_background };
      if (kind === 'web') return { url: input.url || null, query: input.query || null };
      if (kind === 'search') return { pattern: input.pattern || input.query || null, path: input.path || null };
      if (kind === 'read') return { path: input.file_path || input.path };
    } catch { /* a preview that cannot be computed is simply absent */ }
    return {};
  }

  // --- stdout ----------------------------------------------------------------
  function onEvent(e) {
    const t = e?.type;
    if (t === 'system') return onSystem(e);
    if (t === 'stream_event') return onStream(e);
    if (t === 'assistant') return onAssistant(e);
    if (t === 'user') return onUser(e);
    if (t === 'result') return onResult(e);
    if (t === 'rate_limit_event') return onRateLimit(e.rate_limit_info || e);
    if (t === 'control_request') return onControlRequest(e);
    if (t === 'control_response') {
      const r = e.response || {};
      const fn = pendingOurs.get(r.request_id);
      if (fn) { pendingOurs.delete(r.request_id); fn(r.subtype === 'success' ? { ok: true, response: r.response } : { ok: false, error: r.error || 'error' }); }
      return; // otherwise: the echo of one of our own replies
    }
    if (t === 'control_cancel_request') {
      const id = e.request_id;
      if (pendingTheirs.has(id)) { pendingTheirs.delete(id); emit({ type: 'permission.resolved', requestId: id, decision: 'cancelled', by: 'cancelled' }); }
    }
  }

  function onSystem(e) {
    switch (e.subtype) {
      case 'init':
        mode = fromClaude(e.permissionMode) || mode;
        model = e.model || model;
        fastFrom(e);
        emit({ type: 'session.ready', providerSessionId: e.session_id || sessionId, tools: e.tools || [], mcp: e.mcp_servers || [], model: e.model, mode, cwd: e.cwd, version: e.claude_code_version, auth: e.apiKeySource || null });
        emit({ type: 'mcp.status', servers: (e.mcp_servers || []).map((s) => ({ name: s.name, status: s.status, source: s.source || null })) });
        // a turn the CLI began itself, to tell the main agent a background
        // task finished: the page sees it start like any other
        if (state === 'idle' && toldWhileIdle) { toldWhileIdle = false; turnNo++; emit({ type: 'turn.started', turnId: turnNo, by: 'task' }); setState('running'); }
        return;
      case 'status':
        if (e.permissionMode) { const m = fromClaude(e.permissionMode) || mode; if (m !== mode) { mode = m; emit({ type: 'mode.changed', mode }); } }
        return;
      // Claude Code's own notices on the stream: "Fast mode disabled · Out of
      // usage credits" (once a turn while rapid is asked for and the credits are
      // spent: the turn goes on at standard speed and is not billed), and others
      case 'notification': {
        const text = String(e.text || e.message || e.notification || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300);
        if (!text) return;
        if (/usage credits/i.test(text) && /fast/i.test(text)) fastTurnRefused = true;
        emit({ type: 'notice', level: 'info', code: /fast/i.test(text) ? 'fast' : 'notification', text });
        return;
      }
      case 'compact_boundary':
        emit({ type: 'compact', trigger: e.compact_metadata?.trigger || null, preTokens: e.compact_metadata?.pre_tokens || null });
        return;
      case 'api_retry':
        if (AUTH_FAIL.test(String(e.error || ''))) { signedOut(); return; }   // retrying will not sign anyone in
        emit({ type: 'notice', level: 'info', code: 'retry', text: `Retrying (${e.attempt || '?'}${e.max_retries ? '/' + e.max_retries : ''})${e.error ? ': ' + String(e.error).slice(0, 120) : ''}` });
        return;
      // One subagent, two announcements: the Task tool call, and the CLI's own
      // task events. The tool call's id is the one the screen nests under. The
      // CLI's says more (the agent's type, whether it went to the background),
      // so it is sent even when the call said it first; the page merges them.
      // Background shells come the same way (task_type local_bash).
      case 'task_started': {
        const tid = e.tool_use_id || e.task_id;
        taskAlias.set(e.task_id, tid);
        agentsSeen.add(tid);
        if (e.is_backgrounded && e.tool_use_id) bgCalls.add(e.tool_use_id);
        emit({ type: 'subagent.started', taskId: tid, callId: e.tool_use_id || null, description: String(e.description || '').slice(0, 300),
          agentType: e.subagent_type || null, kind: taskKind(e.task_type), background: !!e.is_backgrounded });
        return;
      }
      // what it is doing now, and how far it has come: tokens, tool uses, time
      case 'task_progress':
        emit({ type: 'subagent.progress', taskId: taskAlias.get(e.task_id) || e.tool_use_id || e.task_id, text: String(e.description || e.summary || '').slice(0, 300),
          ...(e.last_tool_name ? { tool: String(e.last_tool_name).slice(0, 80) } : {}), ...taskUsage(e.usage) });
        return;
      case 'task_notification': {
        const tid = taskAlias.get(e.task_id) || e.tool_use_id || e.task_id;
        const summary = String(e.summary || '').slice(0, 4000);
        emit({ type: 'subagent.ended', taskId: tid, status: e.status || 'completed', summary, ...taskUsage(e.usage) });
        if (e.tool_use_id) {
          tasksDone.add(e.tool_use_id);
          // a background task's card has waited since its launch: it is done now
          if (bgCalls.delete(e.tool_use_id)) {
            const call = calls.get(e.tool_use_id) || {};
            const said = call.kind === 'task' ? summary : [call.launched, summary].filter(Boolean).join('\n');
            emit({ type: 'tool.result', callId: e.tool_use_id, status: taskStatus(e.status), output: capOutput(said), diff: null, exitCode: null });
          }
        }
        if (state === 'idle') toldWhileIdle = true;
        return;
      }
      default:
        return;
    }
  }

  // Subagents stream alongside the main agent (--forward-subagent-text), so the
  // message being streamed is tracked per parent.
  function onStream(e) {
    const ev = e.event || {};
    const parentCallId = e.parent_tool_use_id || null;
    const key = parentCallId || '';
    const id = streaming.get(key);
    if (ev.type === 'message_start') {
      const mid = ev.message?.id || `m-${Date.now()}`;
      streaming.set(key, mid);
      emit({ type: 'message.start', id: mid, model: ev.message?.model || model, parentCallId });
    } else if (ev.type === 'content_block_start' && id) {
      const bo = blockOrder.get(id) || { starts: [], next: 0 };
      bo.starts.push(ev.index | 0);
      blockOrder.set(id, bo);
      // The thinking itself may be withheld; the screen still shows that it is happening.
      if (ev.content_block?.type === 'thinking') emit({ type: 'message.delta', id, block: ev.index | 0, kind: 'thinking', text: ev.content_block.thinking || '' });
    } else if (ev.type === 'content_block_delta' && id) {
      const d = ev.delta || {};
      const kind = d.type === 'text_delta' ? 'text' : d.type === 'thinking_delta' ? 'thinking' : null;
      const text = kind === 'text' ? d.text : kind === 'thinking' ? d.thinking : '';
      if (kind && text) {
        const key = `${id}:${ev.index | 0}`;
        const p = partial.get(key) || { id, block: ev.index | 0, kind, text: '', parentCallId };
        p.text += text;
        partial.set(key, p);
        emit({ type: 'message.delta', id, block: ev.index | 0, kind, text });
      }
    } else if (ev.type === 'message_delta' && id) {
      if (ev.delta?.stop_reason) emit({ type: 'message.end', id, stopReason: ev.delta.stop_reason, usage: ev.usage || null });
    } else if (ev.type === 'message_stop') {
      streaming.delete(key);
    }
  }

  function onAssistant(e) {
    const msg = e.message || {};
    // Claude Code reports an API failure as a message of its own (model
    // '<synthetic>'); a sign-in failure is said in words instead
    if (msg.model === '<synthetic>' || e.error || e.isApiErrorMessage) {
      const said = (msg.content || []).filter((b) => b.type === 'text').map((b) => b.text).join(' ');
      if (e.error === 'authentication_failed' || AUTH_FAIL.test(said)) { signedOut(); return; }
    }
    const parentCallId = e.parent_tool_use_id || null;
    if (!parentCallId && isSessionId(e.uuid) && msg.model !== '<synthetic>') lastMain = e.uuid;
    const bo = blockOrder.get(msg.id) || { starts: [], next: 0, count: 0 };
    blockOrder.set(msg.id, bo);
    for (const b of msg.content || []) {
      const i = bo.next < bo.starts.length ? bo.starts[bo.next++] : (bo.count = (bo.count || bo.starts.length) + 1) - 1;
      partial.delete(`${msg.id}:${i}`);
      if (b.type === 'text') emit({ type: 'message.block', id: msg.id, block: i, kind: 'text', text: b.text, parentCallId });
      else if (b.type === 'thinking') emit({ type: 'message.block', id: msg.id, block: i, kind: 'thinking', text: b.thinking || '', parentCallId });
      else if (b.type === 'tool_use') {
        const kind = toolKind(b.name);
        const preview = previewFor(b.name, b.input);
        calls.set(b.id, { name: b.name, input: b.input, kind, parentCallId, preview });
        emit({ type: 'tool.call', callId: b.id, messageId: msg.id, parentCallId, name: b.name, kind, title: toolTitle(b.name, b.input), input: b.input, preview });
        audit?.write('tool.call', { sid, tool: b.name, input: b.input });
        if (b.name === 'TodoWrite' && Array.isArray(b.input?.todos)) {
          emit({ type: 'todo.update', items: b.input.todos.map((x) => ({ text: x.content, status: x.status, activeForm: x.activeForm || null })) });
        }
        if (kind === 'task' && !agentsSeen.has(b.id)) { agentsSeen.add(b.id); emit({ type: 'subagent.started', taskId: b.id, callId: b.id, description: String(b.input?.description || '').slice(0, 300), agentType: b.input?.subagent_type || null, kind: 'agent' }); }
      }
    }
  }

  function onUser(e) {
    const main = !e.parent_tool_use_id && isSessionId(e.uuid);
    if (e.isReplay) {
      // our own message, echoed back: where it stands, and nothing to draw
      if (main) { emit({ type: 'message.anchor', uuid: e.uuid, after: lastMain }); lastMain = e.uuid; }
      return;
    }
    if (main) lastMain = e.uuid;
    const blocks = Array.isArray(e.message?.content) ? e.message.content : [];
    const tur = e.tool_use_result;
    for (const b of blocks) {
      if (b.type !== 'tool_result') continue;
      const call = calls.get(b.tool_use_id) || {};
      const text = resultText(b.content);
      // launched to the background: the card goes on running (see bgCalls).
      // A subagent's launch text is the CLI's own bookkeeping, written for
      // the model and not to be shown; a shell's says where its output goes.
      if (!b.is_error && (bgCalls.has(b.tool_use_id) || tur?.isAsync === true || tur?.status === 'async_launched' || typeof tur?.backgroundTaskId === 'string')) {
        if (tasksDone.has(b.tool_use_id)) continue;   // it finished before its launch was reported
        bgCalls.add(b.tool_use_id);
        if (call.kind !== 'task') call.launched = text.slice(0, 1000);
        emit({ type: 'tool.result', callId: b.tool_use_id, status: 'running', background: true, output: call.kind === 'task' ? null : capOutput(text), diff: null, exitCode: null });
        continue;
      }
      let diff = null;
      if (tur && typeof tur === 'object') {
        if (Array.isArray(tur.structuredPatch) && tur.structuredPatch.length) {
          const hunks = fromStructuredPatch(tur.structuredPatch);
          diff = [{ path: tur.filePath || call.input?.file_path, hunks, ...countChanges(hunks), created: tur.type === 'create' }];
        } else if (tur.gitDiff?.patch) {
          diff = parseUnified(`diff --git a/x b/${tur.gitDiff.filename}\n${tur.gitDiff.patch}`);
        }
      }
      if (diff) for (const d of diff) if (d.path) changed.add(d.path);
      const status = b.is_error ? (/denied|rejected|permission/i.test(text) ? 'denied' : 'error') : 'ok';
      emit({
        type: 'tool.result', callId: b.tool_use_id, status, output: capOutput(text), diff,
        exitCode: typeof tur?.exitCode === 'number' ? tur.exitCode : (tur?.interrupted ? 130 : null),
      });
      if (call.kind === 'task') emit({ type: 'subagent.ended', taskId: b.tool_use_id, status: status === 'ok' ? 'completed' : status, summary: text.slice(0, 500) });
    }
    if (changed.size) emit({ type: 'files.changed', paths: [...changed].slice(-50) });
  }

  // Text streamed but never finished (the turn was stopped) is written down as a
  // finished block, so the session reads the same after a reload.
  function settlePartial() {
    for (const p of partial.values()) emit({ type: 'message.block', id: p.id, block: p.block, kind: p.kind, text: p.text, parentCallId: p.parentCallId });
    partial.clear();
    blockOrder.clear();
  }

  // duration_api_ms is the PROCESS's running total, not the turn's (checked on
  // 2.1.286, 2026-10-19: two turns in one process said 1501, then 3047, while
  // duration_ms said 1543, then 1568). The turn's is the difference; a total
  // that went down is a new process counting again, and is taken as given.
  let apiMsSoFar = 0;
  function onResult(e) {
    settlePartial();
    const u = e.usage || {};
    const mu = e.modelUsage && typeof e.modelUsage === 'object' ? Object.entries(e.modelUsage)[0] : null;
    // apiMs: the time the model spent on this turn, apart from the tools it
    // ran — what kode's tok/s is timed on (src/code/state.js turnRate)
    const apiTotal = e.duration_api_ms | 0;
    const apiMs = turnApiMs(apiTotal, apiMsSoFar);
    apiMsSoFar = apiTotal;
    // a turn ran fast when Claude Code says rapid was on at its end and no
    // notice said the credits had run out under it (then it was standard speed)
    // (on, however it came to be on: what ran fast was billed fast)
    if (fastTurnRefused) fastFrom({ fast_mode_state: 'off', fast_mode_disabled_reason: 'out_of_credits' });
    else fastFrom(e);
    const ranFast = !fastTurnRefused && fast.state === 'on';
    fastTurnRefused = false;
    emit({ type: 'usage.turn', inputTokens: u.input_tokens | 0, outputTokens: u.output_tokens | 0, cacheRead: u.cache_read_input_tokens | 0, cacheWrite: u.cache_creation_input_tokens | 0, costUsd: e.total_cost_usd ?? null, durationMs: e.duration_ms | 0, apiMs, model: mu ? mu[0] : model, ...(ranFast ? { fast: true } : {}) });
    if (e.total_cost_usd != null) emit({ type: 'usage.cost', totalUsd: e.total_cost_usd, apiEquivalent: true });
    const status = e.is_error ? (e.terminal_reason === 'aborted' || /interrupt/i.test(e.subtype || '') ? 'interrupted' : 'error') : 'success';
    const auth = !!e.is_error && AUTH_FAIL.test(String(e.result || ''));
    if (auth) signedOut();
    else if (status === 'success') signedOutSaid = false;
    emit({ type: 'turn.ended', turnId: turnNo, status, error: e.is_error ? String(e.result || e.subtype || '').slice(0, 500) : null, ...(auth ? { auth: true } : {}), ...(lastMain ? { lastUuid: lastMain } : {}) });
    setState('idle');
    if (mu && mu[1]?.contextWindow) emit({ type: 'usage.context', used: null, limit: mu[1].contextWindow, percent: null, source: 'modelUsage' });
    contextUsage();
    freshLimits();
  }

  function onRateLimit(info) {
    if (!info) return;
    const windows = [];
    const uw = info.unifiedWindows || {};
    for (const [kind, w] of Object.entries(uw)) windows.push({ kind, utilization: w.utilization, resetsAt: w.resetsAt ? w.resetsAt * 1000 : null });
    if (!windows.length && info.rateLimitType) windows.push({ kind: info.rateLimitType, utilization: info.utilization ?? null, resetsAt: info.resetsAt ? info.resetsAt * 1000 : null });
    // (0.3.25) a refusal of a plan whose included usage is spent says whether
    // usage credits would carry it (`credits_required`), and a warning whether
    // they are on (`overageEnabled`); the room says so, with the person's page
    const credits = info.errorCode === 'credits_required' ? { on: false, why: 'credits_required', required: true }
      : typeof info.overageEnabled === 'boolean' ? { on: info.overageEnabled } : null;
    emit({ type: 'usage.limits', provider: 'claude', status: info.status || null, windows, ...(credits ? { credits } : {}) });
  }

  // what the judge says of a call, for the card that follows (read again there, not remembered: no ids to match, nothing
  // to leak when an ask never becomes a card)
  // the calls whose copy was kept (by tool_use_id: the hook's and the card's match, subagents' too, measured 11 Dec
  // 2026): a card Claude shows for one of those anyway (the ask mode) is an ordinary card. Bounded.
  const keptIds = new Set();
  const judged = (name, input, at) => {
    try { return judgeTool({ tool: name, input, cwd: at || cwd, folder: cwd, home: homedir(), facts: opts.stop?.facts }); }
    catch { return { verdict: 'ask', findings: [{ rule: 'U', verdict: 'ask', words: 'could not be read by the stop', targets: [] }], keep: [] }; }
  };
  async function onStopHook(id, r) {
    const input = r.input || {};
    let { verdict, findings, keep, keepGit } = judged(input.tool_name, input.tool_input, input.cwd);
    if (verdict === 'keep') {
      let kept = false;
      // (within the hook's own 15 s: a copy that takes longer is not waited for, and the call is asked about instead)
      const late = new Promise((res) => { const t = setTimeout(() => res('late'), STOP_KEEP_MS); t.unref?.(); });
      try { kept = typeof opts.stop?.keep === 'function' && (await Promise.race([opts.stop.keep(keep, { sid, git: !!keepGit, tool: input.tool_name, toolUseId: r.tool_use_id || input.tool_use_id || null }), late])) === true; } catch { kept = false; }
      if (kept) {
        const key = r.tool_use_id || input.tool_use_id;
        if (key) { keptIds.add(key); if (keptIds.size > 500) keptIds.delete(keptIds.values().next().value); } audit?.write('stop.kept', { sid, tool: input.tool_name, paths: keep.slice(0, 50) }); reply(id, {}); return; }
      verdict = 'ask';
      findings = findings.map((f) => ({ ...f, verdict: 'ask', words: f.words + ', and its copy could not be kept' }));
    }
    if (verdict === 'ask') {
      const top = findings.find((f) => f.verdict === 'ask') || findings[0] || null;
      audit?.write('stop.ask', { sid, tool: input.tool_name, rule: top?.rule || null });
    }
    reply(id, stopHookAnswer(verdict, findings));
  }

  function onControlRequest(e) {
    const r = e.request || {};
    const id = e.request_id;
    if (r.subtype === 'hook_callback' && r.callback_id === STOP_HOOK_ID && opts.stop) { onStopHook(id, r); return; }
    if (r.subtype === 'can_use_tool') {
      const name = r.tool_name;
      const input = r.input || {};
      const call = calls.get(r.tool_use_id) || { name, input, kind: toolKind(name), preview: previewFor(name, input) };
      if (name === ORB_TOOL_ID || SELF_TOOL_IDS.includes(name) || (opts.hands && name === LOOK_TOOL_ID && ownPage(input.url))) {
        // the orb, and its own memory: nothing to ask (and the allow rule above usually means Claude never does)
        // (and the hands' look at a page of the site's own, 0.3.27, by a short address. A look at any other host, or
        // by an address long enough to carry something out with it, gets the card below like any other tool: no
        // allow rule names the look, so in auto mode Claude Code's own review has seen it before it comes here.)
        reply(id, { behavior: 'allow', updatedInput: input });
        return;
      }
      if (name === 'AskUserQuestion') {
        pendingTheirs.set(id, { tool: name, input, kind: 'question', callId: r.tool_use_id });
        emit({ type: 'question.request', requestId: id, callId: r.tool_use_id || null, questions: (input.questions || []).map((q) => ({ header: q.header, question: q.question, multiSelect: !!q.multiSelect, options: (q.options || []).map((o) => ({ label: o.label, description: o.description || '' })) })) });
      } else if (name === 'ExitPlanMode') {
        pendingTheirs.set(id, { tool: name, input, kind: 'plan', callId: r.tool_use_id });
        emit({ type: 'plan.proposed', requestId: id, callId: r.tool_use_id || null, plan: String(input.plan || '') });
      } else {
        const kind = call.kind || toolKind(name);
        // Only suggestions Claude itself offered can become "always allow" — the
        // screen cannot invent a rule.
        // (In the presence's hands, 0.3.27, a yes lasts this conversation at most: Claude Code saves an "always" in the
        // folder's own .claude/settings.local.json, where kode would then push without asking. So each suggestion is
        // offered, and kept, for this session only.)
        // (a step the stop asked about is said yes to once: no suggestion is offered, so none can be kept)
        // (anything the judge does not pass: a card for it never offers "always", whatever Claude suggests)
        const j = opts.stop ? judged(name, input) : null;
        const copied = !!r.tool_use_id && keptIds.delete(r.tool_use_id);
        const top = j && j.verdict !== 'pass' && !(j.verdict === 'keep' && copied) ? (j.findings.find((f) => f.verdict === 'ask') || j.findings[0] || null) : null;
        const stop = top ? { rule: top.rule, words: top.words + (j.verdict === 'keep' ? ', and its copy could not be kept' : ''), targets: (top.targets || []).slice(0, 5) } : null;
        const offered = stop ? [] : (r.permission_suggestions || []).map((s) => (opts.hands && s && typeof s === 'object' ? { ...s, destination: 'session' } : s));
        pendingTheirs.set(id, { tool: name, input, kind, callId: r.tool_use_id, rules: offered, ...(stop ? { stop } : {}) });
        const suggestions = offered.map((s) => ({ label: suggestionLabel(s), scope: s.destination === 'session' ? 'session' : 'always', rule: s }));
        emit({ type: 'permission.request', requestId: id, callId: r.tool_use_id || null, tool: r.display_name || name, kind, title: r.description || toolTitle(name, input), input, preview: call.preview || previewFor(name, input), suggestions, risk: riskOf(kind), reason: r.decision_reason || null, blockedPath: r.blocked_path || null, ...(stop ? { stop } : {}) });
      }
      setState(pendingTheirs.size ? 'waiting' : state);
      return;
    }
    // Anything else the CLI asks the host that the screen does not handle yet is
    // declined at once and said out loud — never left hanging.
    reply(id, r.subtype === 'elicitation' ? { action: 'decline' } : { behavior: 'deny', message: 'Not available from y3kode yet.' });
    emit({ type: 'notice', level: 'info', code: 'unhandled-request', text: `Claude asked for something y3kode cannot show yet (${r.subtype}); it was declined.` });
  }

  function suggestionLabel(s) {
    if (s.type === 'setMode') return `Switch to ${fromClaude(s.mode) || s.mode} for this session`;
    if (s.type === 'addRules') return `Always allow ${(s.rules || []).map((x) => x.toolName + (x.ruleContent ? `(${x.ruleContent})` : '')).join(', ')}`;
    if (s.type === 'addDirectories') return `Allow access to ${(s.directories || []).join(', ')}`;
    return s.type;
  }

  // --- lifecycle ---------------------------------------------------------------
  async function start() {
    // THE HANDS' OWN SETTINGS (0.3.27, a hands conversation only): their rules, and the hook that reads every
    // command as the shell would, for a Claude Code that blocks on a hook that fails (HANDS_HOOK_MIN; an older one
    // is refused before this, engine.mjs handsReady). The hook is a private file beside the settings, in a folder of
    // their own, gone with the session like the rest.
    // (and what to keep when Claude Code makes room by itself, 0.3.29: a file of its own, run as the hands' hook is)
    let compact = null;
    if (versionAtLeast(opts.version, KEEP_HOOK_MIN)) {
      const keepFile = tempFile(tmpDir, KEEP_HOOK_FILE, KEEP_HOOK_SOURCE);
      files.push(keepFile);
      compact = hookCommand(keepFile.path, { env });
    }
    let settings;
    if (opts.hands) {
      // (the engine has checked this Claude Code can be the hands, handsReady; never the rules without the hook)
      const why = handsReady({ version: opts.hands.version, env });
      if (why) throw new Error(why.error);
      const hook = tempFile(tmpDir, HOOK_FILE, HANDS_HOOK_SOURCE);
      files.push(hook);
      const path = join(dirname(hook.path), 'settings.json');
      writeFileSync(path, JSON.stringify(denyRules(configDir, { hands: { hook: hookCommand(hook.path, { env, keep: handsKeep(configDir) }) }, compact })), { mode: 0o600 });
      settings = { path };
    } else {
      settings = tempFile(tmpDir, 'settings.json', JSON.stringify(denyRules(configDir, { compact })));
      files.push(settings);
    }
    // its presence's memory, as its own (engine.mjs selfBlock): a private file (0600, its own folder), named on the
    // command line and gone with the session, so the memory is never in argv, `ps` or the audit
    systemFile = null;
    if (opts.systemAppend) { systemFile = tempFile(tmpDir, 'self.md', opts.systemAppend); files.push(systemFile); }
    let mcpConfigPath = null;
    if (opts.mcp && Object.keys(opts.mcp.mcpServers || {}).length) {
      const m = tempFile(tmpDir, 'mcp.json', JSON.stringify(opts.mcp));
      files.push(m);
      mcpConfigPath = m.path;
    }
    const launch = () => {
      const skip = UNSUPPORTED.get(bin) || new Set();
      const args = buildArgs({ mode, model, effort, name: opts.name, sessionId, resumeId: opts.resumeId, resumeAt: opts.resumeAt, fork: opts.fork, mcpConfigPath, settingsPath: settings.path, systemAppendPath: systemFile?.path || null, skip, strictMcp: !!opts.hands });
      audit?.write('session.spawn', { sid, provider: 'claude', cwd, args });
      const me = child = spawnChild(bin, args, { cwd, env });
      let stderr = '';
      let heard = false;
      heardFromChild = false;
      me.stderr.setEncoding('utf8').on('data', (d) => { if (stderr.length < 8000) stderr += d; });
      ndjson(me.stdout, (e) => { if (!heard) { heard = heardFromChild = true; early = []; upSaid({ ok: true }); } onEvent(e); }, (line) => emit({ type: 'raw', provider: 'claude', event: { line: line.slice(0, 500) } }));
      me.on('error', (err) => finish(err.code === 'ENOENT' ? 'not-installed' : 'spawn-error', null, String(err.message || err)));
      me.on('exit', (code, signal) => {
        // An extra this Claude Code does not know: it refuses at startup,
        // before a word of output. Remember that for this binary, say so once,
        // and start again without it — the person never sees the crash.
        const flag = (/unknown option '(-{1,2}[\w-]+)'/.exec(stderr) || [])[1];
        if (!stopping && !heard && code !== 0 && flag && OPTIONAL_FLAGS.includes(flag) && !skip.has(flag)) {
          UNSUPPORTED.set(bin, new Set([...skip, flag]));
          emit({ type: 'notice', level: 'info', code: 'old-client', text: `Your Claude Code is an older version, so one newer option (${flag}) is off. Everything else works; to update it, run claude update in Terminal.` });
          const replay = early.filter((o) => !(o.type === 'control_request' && o.request?.subtype === 'initialize'));
          early = [];
          launch();
          initialize();
          for (const o of replay) write(o);
          return;
        }
        // going back needs a Claude Code that can: say what to do, not a crash
        if (!stopping && !heard && flag === '--resume-session-at') {
          whyNotUp = 'This Claude Code cannot go back to an earlier message yet. To update it, run claude update in Terminal, then try again.';
          emit({ type: 'notice', level: 'error', code: 'cannot-go-back', text: whyNotUp });
        }
        finish(stopping ? 'stopped' : code === 0 ? 'exited' : 'crashed', code ?? signal, stopping ? null : stderr.trim().slice(-1000));
      });
    };
    // (the stop's hook, asleep until opts.stop; never on a Claude Code too old to block on a hook that fails)
    // (an unknown or older version is refused, never run without the stop: it would fail open, as the hands do not)
    const stopOn = !!opts.stop && versionAtLeast(opts.version, STOP_HOOK_MIN);
    if (opts.stop && !stopOn) {
      whyNotUp = opts.version ? `This Claude Code (${opts.version}) is too old for y3kode to stop it before something that cannot be undone. To update it, run claude update in Terminal, then try again.`
        : 'y3kode could not tell which Claude Code this is, so it cannot be sure to stop it before something that cannot be undone. Run claude update in Terminal, then try again.';
      emit({ type: 'notice', level: 'error', code: 'stop-old-client', text: whyNotUp });
      throw new Error(whyNotUp);
    }
    const initialize = () => control({ subtype: 'initialize', ...(stopOn ? { hooks: { PreToolUse: [{ hookCallbackIds: [STOP_HOOK_ID], timeout: 15, onFailure: 'block' }] } } : {}) }, 20000).then((r) => {
      if (r.ok) fastFrom(r.response);
      if (r.ok && r.response?.models) emit({ type: 'provider.status', provider: 'claude', models: r.response.models.map((m) => ({ id: m.value, label: m.displayName, description: m.description, efforts: m.supportedEffortLevels || [], autoMode: !!m.supportsAutoMode, resolved: m.resolvedModel || '', ...(m.supportsFastMode ? { fast: true } : {}) })), account: r.response.account ? { type: r.response.account.subscriptionType || null } : null,
        // THE SLASH COMMANDS this Claude Code has here — its built-ins, the
        // person's own commands and skills, the project's — for the composer's
        // "/" menu. Names and lines only; sending one is sending its text, as
        // typing it in the terminal is. Internal ones (__…) are left out.
        commands: commandsOf(r.response.commands) });
    });
    launch();
    emit({ type: 'session.started', provider: 'claude', cwd, model, effort, mode, providerSessionId: sessionId, resumeOf: opts.resumeId || null, forkOf: opts.fork ? opts.resumeId : null, title: opts.title || null });
    setState('idle');
    initialize().then(() => { freshLimits(); readUltra().catch(() => {}); });
    limitsTimer = setInterval(freshLimits, opts.limitsEveryMs || 3 * 60 * 1000);
    limitsTimer.unref?.();
    return { providerSessionId: sessionId };
  }

  function finish(reason, exitCode, detail) {
    if (ended) return;
    ended = true;
    upSaid({ ok: false, why: whyNotUp || detail || `Claude Code ${reason === 'stopped' ? 'was stopped' : 'did not start'}.` });
    clearInterval(limitsTimer);
    settlePartial();
    for (const [id] of pendingTheirs) emit({ type: 'permission.resolved', requestId: id, decision: 'cancelled', by: 'cancelled' });
    pendingTheirs.clear();
    for (const [, fn] of pendingOurs) fn({ ok: false, error: 'ended' });
    pendingOurs.clear();
    for (const f of files) f.remove();
    files = [];
    setState('ended');
    // a resume of a conversation Claude Code has no transcript of ends here,
    // before a word of output — said as such, so the engine marks its index
    // (NO_TRANSCRIPT; the look that comes before any spawn is hasTranscript)
    const lost = reason === 'crashed' && !!opts.resumeId && NO_TRANSCRIPT.test(detail || '');
    emit({ type: 'session.ended', reason, exitCode: exitCode ?? null, detail: detail || null, ...(lost ? { lost: true } : {}) });
    audit?.write('session.ended', { sid, reason, exitCode, ...(lost ? { lost: true } : {}) });
  }

  // `human`: a line the person typed (or chose to send) in kode, stamped as such
  // (origin: human, 0.3.25), so Claude Code takes the word "ultracode" in it as
  // the person's own opt-in to a workflow. Keep going's lines are not stamped:
  // nothing the switch says can ask for one.
  function send({ text, attachments = [], human = false }) {
    if (ended) return { ok: false, error: 'This session has ended.' };
    const content = [];
    for (const a of attachments || []) {
      if (a?.type === 'image' && typeof a.data === 'string' && /^image\/(png|jpeg|gif|webp)$/.test(a.mediaType)) {
        content.push({ type: 'image', source: { type: 'base64', media_type: a.mediaType, data: a.data } });
      }
    }
    content.push({ type: 'text', text });
    turnNo++;
    toldWhileIdle = false;   // this message's turn is the next to start, not one of the CLI's own
    emit({ type: 'turn.started', turnId: turnNo });
    setState('running');
    return write({ type: 'user', message: { role: 'user', content }, parent_tool_use_id: null, ...(human ? { origin: { kind: 'human' } } : {}) }) ? { ok: true } : { ok: false, error: 'The session is not running.' };
  }

  async function interrupt() {
    const r = await control({ subtype: 'interrupt' }, 8000);
    audit?.write('session.interrupt', { sid, ok: r.ok });
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  }

  function stop() {
    if (!child) return { ok: true };
    stopping = true;
    try { child.stdin.end(); } catch { /* ignore */ }
    stopChild(child, 5000);
    return { ok: true };
  }

  async function setMode(m) {
    if (!toClaude(m)) return { ok: false, error: 'unknown mode' };
    const r = await control({ subtype: 'set_permission_mode', mode: toClaude(m) });
    if (r.ok) { mode = m; emit({ type: 'mode.changed', mode }); }
    audit?.write('mode.set', { sid, mode: m, ok: r.ok });
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  }

  async function setModel(mdl) {
    if (mdl && !isModel(mdl)) return { ok: false, error: 'unknown model' };
    const r = await control({ subtype: 'set_model', model: mdl || 'default' });
    if (r.ok) { model = mdl; emit({ type: 'model.changed', model: mdl }); }
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  }

  // RAPID: asked of Claude Code for this session (apply_flag_settings, from its
  // next turn), never saved as the person's default, and said back as asked.
  // Whether it took is Claude Code's to say, on that turn's result.
  async function setFast(on) {
    const r = await control({ subtype: 'apply_flag_settings', settings: { fastMode: !!on } });
    audit?.write('fast.set', { sid, on: !!on, ok: r.ok });
    if (!r.ok) return { ok: false, error: r.error };
    fast.asked = !!on;
    fastSaid();
    return { ok: true, asked: fast.asked, state: fast.state, why: fast.why };
  }
  // ULTRACODE (from the parked slider of 13 Nov, confirmed on Claude Code
  // 2.1.332): asking always "succeeds"; what is in effect is read back
  // (get_settings → applied). A model or plan without it leaves it asked for and
  // not on; a Claude Code that does not know the word answers no
  // `applied.ultracode` at all.
  async function readUltra() {
    const g = await control({ subtype: 'get_settings' });
    const a = g.ok ? g.response?.applied : null;
    if (!a || typeof a.ultracode !== 'boolean') return null;
    const next = { on: a.ultracode, requested: !!a.ultracodeRequested, available: a.ultracodeAvailable !== false };
    if (next.on !== ultra.on || next.requested !== ultra.requested || next.available !== ultra.available) {
      Object.assign(ultra, next);
      emit({ type: 'ultracode.changed', ...ultra });
    }
    return next;
  }
  async function setUltracode(on) {
    const r = await control({ subtype: 'apply_flag_settings', settings: { ultracode: !!on } });
    if (!r.ok) { audit?.write('ultracode.set', { sid, on: !!on, ok: false }); return { ok: false, error: r.error }; }
    const a = await readUltra();
    audit?.write('ultracode.set', { sid, on: !!on, ok: true, took: a ? a.on : null });
    if (!a) return { ok: false, code: 'no-ultracode', error: 'This Claude Code has no ultracode yet: run claude update in Terminal.' };
    return { ok: true, ...a };
  }

  async function setEffort(eff) {
    if (!EFFORTS.includes(eff)) return { ok: false, error: 'unknown effort' };
    const r = await control({ subtype: 'apply_flag_settings', settings: { effortLevel: eff } });
    if (r.ok) { effort = eff; emit({ type: 'effort.changed', effort: eff }); }
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  }

  // The tool runs with exactly the input the card showed; the page cannot change it.
  function answerPermission({ requestId, decision, scope, message }) {
    const p = pendingTheirs.get(requestId);
    if (!p) return { ok: false, error: 'That request is no longer waiting.' };
    pendingTheirs.delete(requestId);
    let response;
    if (p.kind === 'plan') {
      response = decision === 'allow' ? { behavior: 'allow', updatedInput: p.input } : { behavior: 'deny', message: message || 'Not yet — keep planning.' };
    } else if (decision === 'allow') {
      response = { behavior: 'allow', updatedInput: p.input };
      if ((scope === 'always' || scope === 'session') && p.rules?.length && !p.stop) {
        // (the hands' "always" is this session's: their rules were made so when they were offered)
        response.updatedPermissions = scope === 'session' || opts.hands ? p.rules.map((r) => ({ ...r, destination: 'session' })) : p.rules;
      }
    } else {
      response = { behavior: 'deny', message: message || 'The person declined this.' };
    }
    reply(requestId, response);
    const kept = p.stop ? 'once' : opts.hands && scope === 'always' ? 'session' : scope || 'once';
    emit({ type: 'permission.resolved', requestId, decision: decision === 'allow' ? 'allow' : 'deny', scope: kept, by: 'user' });
    audit?.write('permission', { sid, tool: p.tool, decision, scope: kept, input: p.input, ...(p.stop ? { stop: p.stop.rule } : {}) });
    if (!pendingTheirs.size && state === 'waiting') setState('running');
    return { ok: true };
  }

  function answerQuestion({ requestId, answers }) {
    const p = pendingTheirs.get(requestId);
    if (!p || p.kind !== 'question') return { ok: false, error: 'That question is no longer waiting.' };
    pendingTheirs.delete(requestId);
    reply(requestId, { behavior: 'allow', updatedInput: { ...p.input, answers } });
    emit({ type: 'question.resolved', requestId, answers });
    audit?.write('question', { sid, answers });
    if (!pendingTheirs.size && state === 'waiting') setState('running');
    return { ok: true };
  }

  async function contextUsage() {
    const r = await control({ subtype: 'get_context_usage' });
    if (r.ok && r.response) {
      const c = r.response;
      // (`threshold`, 0.3.28: where Claude Code makes room by itself, a little before the room is full; the page asks
      // first, between turns, with what to keep said)
      emit({ type: 'usage.context', used: c.totalTokens ?? null, limit: c.maxTokens ?? null, percent: c.percentage ?? null, breakdown: (c.categories || []).map((x) => ({ name: x.name, tokens: x.tokens, kind: x.kind })),
        ...(c.isAutoCompactEnabled !== false && Number.isFinite(c.autoCompactThreshold) && c.autoCompactThreshold > 0 ? { threshold: c.autoCompactThreshold } : {}), source: 'context' });
    }
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  }

  async function limits() {
    const r = await control({ subtype: 'get_usage' });
    const rows = planWindows(r.ok ? r.response?.rate_limits : null);
    if (rows.length) {
      // percentages (13 for 13%), as Claude's /usage shows them, always: a set guessed to be fractions when
      // every window was at 1% or less drew a fresh plan at 1% as 100% full, and keep going read it as spent
      // (a second reader, 2026-11-08). If a CLI ever sends fractions this reads low, the safer way to be wrong.
      const windows = rows.map((w) => ({ kind: w.kind, ...(w.label ? { label: w.label } : {}), utilization: Math.min(1, w.utilization / 100), resetsAt: w.resetsAt ? Date.parse(w.resetsAt) : null }));
      const credits = creditsOf(r.response?.rate_limits);
      emit({ type: 'usage.limits', provider: 'claude', status: null, windows, ...(credits ? { credits } : {}) });
    }
    return { ok: r.ok };
  }

  async function mcpToggle(name, enabled) {
    const r = await control({ subtype: 'mcp_toggle', serverName: name, enabled: !!enabled });
    if (r.ok) { const s = await control({ subtype: 'mcp_status' }); if (s.ok) emit({ type: 'mcp.status', servers: (s.response?.mcpServers || []).map((x) => ({ name: x.name, status: x.status, source: x.source || null })) }); }
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  }

  async function mcpReconnect(name) {
    const r = await control({ subtype: 'mcp_reconnect', serverName: name });
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  }

  // Its memory is in the system prompt: the file was named, and this Claude Code did not refuse the flag.
  const carriesSystem = () => !!systemFile && !(UNSUPPORTED.get(bin)?.has('--append-system-prompt-file'));
  // A newer memory: the same file, rewritten, which Claude Code reads again when the conversation is compacted.
  function setSystemAppend(text) {
    if (!systemFile || typeof text !== 'string' || !text) return false;
    try { writeFileSync(systemFile.path, text, { mode: 0o600 }); return true; } catch { return false; }
  }

  return {
    caps: CAPS, start, send, interrupt, stop, setMode, setModel, setEffort, setFast, setUltracode, answerPermission, answerQuestion,
    contextUsage, limits, mcpToggle, mcpReconnect, up, carriesSystem, setSystemAppend,
    get state() { return state; }, get providerSessionId() { return sessionId; },
  };
}

// The names every adapter module exports, for the engine.
export { createClaudeAdapter as createAdapter, claudeEnv as envFor };
