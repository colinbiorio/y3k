#!/usr/bin/env node
// A stand-in for the `claude` binary, for tests. It replays a recording of the
// real CLI (test/fixtures/code/claude-2.1.283-edit-allow.ndjson) — Read, then an
// Edit that asks permission — with the recording's /tmp/repo turned into its own
// working folder, and it CHECKS what the engine sends back:
//   - answers our control requests the way the real CLI does
//   - waits for the permission answer, applies the edit only if allowed
//   - records argv, env names, cwd and every line it received in $FAKE_CLAUDE_LOG
// FAKE_CLAUDE_SCENARIO=deny makes the recorded Edit be refused.
// FAKE_CLAUDE_LIMIT_TURNS=n: the n turns after the first hit the plan's limit
// (a rate_limit_event rejected, the reset FAKE_CLAUDE_LIMIT_RESET_MS away).
// FAKE_CLAUDE_MODEL_LIMIT=fable: the turns after the first, on that model (or with no --model), hit that model's own
// limit as Claude Code says it; a set_model moves it (keep going's step-down, 0.3.34).
// "send it off" launches a subagent and a shell to the background; they finish
// once the file at $FAKE_CLAUDE_GATE exists (so a test can look in between).
// FAKE_CLAUDE_SCENARIO=signedout is a sign-in that lapsed: every turn retries on
// authentication_failed and ends in the real CLI's synthetic "API Error: 401".
// FAKE_CLAUDE_SCENARIO=expired is the same lapse as Claude Code 2.1.312 and
// later say it (heard on Colin's computer, 2026-11-26 and -27): "Failed to
// authenticate: OAuth session expired and could not be refreshed", no 401, no
// "token", no "/login". `expired-bare` says only the sentence, without the
// stream's `authentication_failed` code beside it. `strange` fails in words
// nobody knows.
// FAKE_CLAUDE_AUTH=out makes `claude auth status` say nobody is signed in, the
// real CLI's way (the JSON, and exit 1); `mute` is a client that will not say.
// FAKE_CLAUDE_AUTH_FLIP=<file> is the morning it happened: the look says
// "signed in" (what is kept on the computer looks whole) until a turn has
// actually tried and been refused, and "signed out" from then on. The failing
// turn leaves the file; `auth status` reads it.
// With CLAUDE_CONFIG_DIR set it keeps transcripts there as the real CLI does,
// and a --resume of an id it has no transcript of fails the real CLI's way.
// RAPID (0.3.25), as Claude Code 2.1.332 says it: fast mode is off until the
// session opts in (sdk_opt_in_required), and apply_flag_settings { fastMode }
// turns it on from the next turn; every result and init carries
// fast_mode_state. FAKE_CLAUDE_FAST=refused: usage credits are off
// (extra_usage_disabled); =nocredits: they ran out, so each turn goes on at
// standard speed and says so (a `notification`) while the state stays on.
// ULTRACODE, as Claude Code answers it: apply_flag_settings always "succeeds",
// and get_settings → applied says what took. FAKE_CLAUDE_ULTRA=unavailable:
// asked for and not in effect; =absent: a Claude Code without the word.
// FAKE_CLAUDE_CREDITS=on|off: get_usage carries usage credits, on or spent.
// "run the workflow" launches a workflow (two agents), with the events and the
// order Claude Code 2.1.312 gave kode's engine on 2026-11-13.
// "look at <address>" asks its host whether y3k's look tool may open that
// address (a can_use_tool, as Claude Code sends for a tool no rule allows) and
// records the answer it got.
// "push it" asks its host whether y3k's push tool may run (a can_use_tool, as for the look) and records the answer:
// the hands' allow rule should answer it before any card, so the one yes is the engine's own (0.3.35).
// "reach <host>" asks its host whether a command the sandbox holds may reach a host no list names: the question as
// Claude Code 2.1.332 sent it in the real trial of 13 Dec 2026 (tool_name SandboxNetworkAccess, the host alone, its
// own offer to save a WebFetch rule in the person's settings), the answer kept. "reach <host> and withdraw" takes the
// question back at once, as when the command is stopped while it waits.
// "show <file>" (and "show <file> :: a line about it") calls y3k's show tool as Claude Code calls a tool of a server
// it was started with (--mcp-config): the call goes to that server for real, and what the server answers is the
// tool's result, word for word (0.3.64).
import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
// (FAKE_CLAUDE_VERSION: the version it says it is, for what only a newer Claude Code is given: a hands session's hook)
if (args[0] === '--version') { process.stdout.write(`${process.env.FAKE_CLAUDE_VERSION || '2.1.283'} (Claude Code)\n`); process.exit(0); }
const EXPIRED = 'Failed to authenticate: OAuth session expired and could not be refreshed';
const STRANGE = 'Your session could not be continued (code 7).';
if (args[0] === 'auth' && args[1] === 'login') {
  // FAKE_CLAUDE_LOGIN: a file. `wait` in it: the page is open, nobody has answered; `yes`: they approved; `no`: it cannot open
  const f = process.env.FAKE_CLAUDE_LOGIN;
  const says = () => { try { return readFileSync(f, 'utf8').trim(); } catch { return 'no'; } };
  if (says() === 'no') process.exit(1);
  process.stdout.write('https://claude.example/one-sign-in?secret\n');
  await new Promise((r) => { const t = setInterval(() => { if (says() === 'yes') { clearInterval(t); r(); } }, 50); });
  process.exit(0);
}
if (args[0] === 'auth') {
  const flip = process.env.FAKE_CLAUDE_AUTH_FLIP;
  const a = flip && existsSync(flip) ? 'out' : process.env.FAKE_CLAUDE_AUTH;
  if (a === 'out') { process.stdout.write(JSON.stringify({ loggedIn: false, authMethod: 'none', apiProvider: 'firstParty' }) + '\n'); process.exit(1); }
  if (a === 'mute') { process.stdout.write(JSON.stringify({ apiProvider: 'firstParty' }) + '\n'); process.exit(0); }
  process.stdout.write(JSON.stringify({ loggedIn: true, authMethod: 'claude.ai', subscriptionType: 'max', ...(process.env.FAKE_CLAUDE_ENDS && existsSync(process.env.FAKE_CLAUDE_ENDS) ? { loginExpiresAt: readFileSync(process.env.FAKE_CLAUDE_ENDS, 'utf8').trim() } : {}) }) + '\n'); process.exit(0);
}

const LOG = process.env.FAKE_CLAUDE_LOG;
const log = (rec) => { if (LOG) appendFileSync(LOG, JSON.stringify(rec) + '\n'); };
// (envNames: never the values, which may be keys; the one value kept is a count, the room Claude Code was given: 0.3.28)
log({ kind: 'spawn', pid: process.pid, argv: args, envNames: Object.keys(process.env).sort(), cwd: process.cwd(), compactWindow: process.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW || null, helperModel: process.env.CLAUDE_CODE_SUBAGENT_MODEL || null });

// ONE TURN OF A PRESENCE'S THINKING (y3k-code/brain.mjs): `claude -p` with the
// system prompt in a file and the conversation on stdin. Answers with one result
// that says what it was given, and records the prompt files it could see.
if (args.includes('-p') && args.includes('--system-prompt-file')) {
  const system = readFileSync(args[args.indexOf('--system-prompt-file') + 1], 'utf8');
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => { input += d; });
  process.stdin.on('end', () => {
    log({ kind: 'think', system, input, cwdFiles: readdirSync(process.cwd()) });
    if (process.env.FAKE_CLAUDE_SCENARIO === 'signedout') {
      process.stdout.write(JSON.stringify({ type: 'result', subtype: 'success', is_error: true, result: 'Failed to authenticate. API Error: 401 OAuth access token has expired.' }) + '\n');
      process.exit(1);
    }
    // the same lapse in the newer words, and a failure in words nobody knows:
    // each the real shape (an error result, exit 1)
    const sc = process.env.FAKE_CLAUDE_SCENARIO;
    if (sc === 'expired' || sc === 'expired-bare' || sc === 'strange') {
      if (process.env.FAKE_CLAUDE_AUTH_FLIP) writeFileSync(process.env.FAKE_CLAUDE_AUTH_FLIP, 'a turn tried, and was refused\n');
      process.stdout.write(JSON.stringify({ type: 'result', subtype: 'success', is_error: true, result: sc === 'strange' ? STRANGE : EXPIRED, terminal_reason: 'api_error' }) + '\n');
      process.exit(1);
    }
    const last = input.split('\n').filter(Boolean).pop() || '';
    // FAKE_CLAUDE_ANSWER_MODEL: say which model answered, as the real one does — on a stream, its init line
    // (FAKE_CLAUDE_INIT_MODEL, else the same) and the reply's own message.model; and in the result's modelUsage,
    // where a small helper that wrote less is listed first (all a turn without a stream has to go on)
    const answer = process.env.FAKE_CLAUDE_ANSWER_MODEL;
    const streamed = args.includes('stream-json');
    if (answer && streamed) {
      process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', model: process.env.FAKE_CLAUDE_INIT_MODEL || answer, session_id: 'think' }) + '\n');
      process.stdout.write(JSON.stringify({ type: 'assistant', message: { id: 'msg_think', model: answer, role: 'assistant', content: [{ type: 'text', text: '[calm orb]' }] }, parent_tool_use_id: null, session_id: 'think' }) + '\n');
    }
    const modelUsage = answer ? { 'claude-haiku-4-5-20251001': { inputTokens: 40, outputTokens: 3 }, [answer]: { inputTokens: 120, outputTokens: 12 } } : undefined;
    // FAKE_CLAUDE_THINK_MS: take that long to answer, as a real model does
    // (model-smoke watches the maker's mark turn meanwhile)
    setTimeout(() => {
      process.stdout.write(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: `[calm orb] I heard: ${last.slice(0, 80)}`, usage: { input_tokens: 120, output_tokens: 12 }, ...(modelUsage ? { modelUsage } : {}) }) + '\n');
      process.exit(0);
    }, Number(process.env.FAKE_CLAUDE_THINK_MS) || 0);
  });
} else {

const here = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(here, '..', 'fixtures', 'code', 'claude-2.1.283-edit-allow.ndjson');
const sessionId = args[args.indexOf('--session-id') + 1] || args[args.indexOf('--resume') + 1] || '00000000-0000-4000-8000-000000000009';
const cwdJson = JSON.stringify(process.cwd()).slice(1, -1);
// WHAT CLAUDE CODE REMEMBERS, kept as the real one keeps it (y3k-code/adapters/
// claude.mjs hasTranscript): one <id>.jsonl per conversation under
// <config>/projects/<the working folder, every character that is not a letter
// or a digit turned into '-'>, written from the first message; `--resume` of
// an id with no transcript under any folder ends at once, before a word of
// output, the real CLI's way. Only with a settings folder of the test's own
// (CLAUDE_CONFIG_DIR): the person's ~/.claude is never touched.
const CONFIG = process.env.CLAUDE_CONFIG_DIR || null;
const projectsDir = CONFIG ? join(CONFIG, 'projects') : null;
const transcript = CONFIG ? join(projectsDir, process.cwd().replace(/[^a-zA-Z0-9]/g, '-'), `${sessionId}.jsonl`) : null;
const resumeId = args.includes('--resume') ? args[args.indexOf('--resume') + 1] : null;
if (CONFIG && resumeId) {
  let dirs = [];
  try { dirs = readdirSync(projectsDir); } catch { /* none written yet */ }
  if (!dirs.some((d) => existsSync(join(projectsDir, d, `${resumeId}.jsonl`)))) {
    process.stderr.write(`No conversation found with session ID: ${resumeId}\n`);
    process.exit(1);
  }
}
const remember = (text) => {
  if (!transcript) return;
  mkdirSync(dirname(transcript), { recursive: true });
  appendFileSync(transcript, JSON.stringify({ type: 'user', sessionId, cwd: process.cwd(), message: { role: 'user', content: text } }) + '\n');
};
const lines = readFileSync(FIXTURE, 'utf8').split('\n').filter(Boolean)
  .map((l) => l.split('/tmp/repo').join(cwdJson).split('00000000-0000-4000-8000-000000000001').join(sessionId));
const ev = lines.map((l) => JSON.parse(l));
const PERM = ev.findIndex((e) => e.type === 'control_request');
const RESULT = ev.findIndex((e) => e.type === 'result');
const CTX = ev.find((e) => e.type === 'control_response' && e.response.request_id === 'ctx-1').response.response;
const USAGE = ev.find((e) => e.type === 'control_response' && e.response.request_id === 'usage-1').response.response;

const flags = {};   // what apply_flag_settings has asked for, this process
const FAST = process.env.FAKE_CLAUDE_FAST || '';
const fastState = () => (!flags.fastMode ? { fast_mode_state: 'off', fast_mode_disabled_reason: 'sdk_opt_in_required' }
  : FAST === 'refused' ? { fast_mode_state: 'off', fast_mode_disabled_reason: 'extra_usage_disabled' } : { fast_mode_state: 'on' });
const out = (obj) => {
  // every result and init says where fast mode stands; out of credits, a turn's
  // notice comes before its result
  // (FAKE_CLAUDE_INIT_MODEL: the model its init says the session is on, as the real one says the model it runs;
  // the recording's is Haiku 4.5)
  if (obj && obj.type === 'system' && obj.subtype === 'init' && process.env.FAKE_CLAUDE_INIT_MODEL) obj = { ...obj, model: process.env.FAKE_CLAUDE_INIT_MODEL };
  if (obj && (obj.type === 'result' || (obj.type === 'system' && obj.subtype === 'init'))) {
    if (obj.type === 'result' && flags.fastMode && FAST === 'nocredits') process.stdout.write(JSON.stringify({ type: 'system', subtype: 'notification', text: 'Fast mode disabled · Out of usage credits', session_id: sessionId }) + '\n');
    obj = { ...obj, ...fastState() };
  }
  process.stdout.write(JSON.stringify(obj) + '\n');
};
const ok = (request_id, response = {}) => out({ type: 'control_response', response: { subtype: 'success', request_id, response } });
let mode = args.includes('--permission-mode') ? args[args.indexOf('--permission-mode') + 1] : 'default';
let model = args.includes('--model') ? args[args.indexOf('--model') + 1] : null;
let turns = 0;
let waiting = null; // { id, resolve }
let interrupted = false;

async function turn(text) {
  const mine = ++turns;
  interrupted = false;
  remember(text);
  if (process.env.FAKE_CLAUDE_SCENARIO === 'signedout') {
    const err = 'Failed to authenticate. API Error: 401 OAuth access token has expired. Re-authenticate to continue.';
    for (const attempt of [1, 2]) out({ type: 'system', subtype: 'api_retry', attempt, max_retries: 10, retry_delay_ms: 500, error_status: 401, error: 'authentication_failed', session_id: sessionId });
    out({ type: 'assistant', message: { id: `msg_err_${turns}`, model: '<synthetic>', role: 'assistant', content: [{ type: 'text', text: err }] }, parent_tool_use_id: null, error: 'authentication_failed', session_id: sessionId });
    out({ type: 'result', subtype: 'success', is_error: true, result: err, session_id: sessionId, usage: {}, total_cost_usd: 0, duration_ms: 1200 });
    return;
  }
  // the newer words for it: one synthetic message and an error result, no
  // retries. `expired` carries the stream's code beside the sentence, as the
  // real one did on 2026-11-26; `expired-bare` is the sentence alone.
  if (process.env.FAKE_CLAUDE_SCENARIO === 'expired' || process.env.FAKE_CLAUDE_SCENARIO === 'expired-bare') {
    const coded = process.env.FAKE_CLAUDE_SCENARIO === 'expired';
    out({ type: 'assistant', message: { id: `msg_err_${turns}`, model: '<synthetic>', role: 'assistant', content: [{ type: 'text', text: EXPIRED }] }, parent_tool_use_id: null, ...(coded ? { error: 'authentication_failed' } : {}), session_id: sessionId });
    out({ type: 'result', subtype: 'success', is_error: true, result: EXPIRED, terminal_reason: 'api_error', session_id: sessionId, usage: {}, total_cost_usd: 0, duration_ms: 400 });
    return;
  }
  // FAKE_CLAUDE_LIMIT_TURNS=n: the n turns after the first are refused by the
  // plan's limit, as Claude Code says it — a rate_limit_event, rejected, with
  // the window's reset FAKE_CLAUDE_LIMIT_RESET_MS away, then an error result
  // naming the limit; the turns after those go on as before (keep going).
  const limitTurns = Number(process.env.FAKE_CLAUDE_LIMIT_TURNS) || 0;
  if (turns > 1 && turns <= 1 + limitTurns) {
    const resetsAt = Math.floor((Date.now() + (Number(process.env.FAKE_CLAUDE_LIMIT_RESET_MS) || 1500)) / 1000);
    // (FAKE_CLAUDE_CREDITS=off: the refusal of a plan whose included usage is spent, credits off, as 2.1.181 and later say it)
    out({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', rateLimitType: 'five_hour', utilization: 1, resetsAt,
      unifiedWindows: { five_hour: { utilization: 1, resetsAt }, seven_day: { utilization: 0.4, resetsAt: resetsAt + 86400 } },
      ...(process.env.FAKE_CLAUDE_CREDITS === 'off' ? { errorCode: 'credits_required', canUserPurchaseCredits: false, hasChargeableSavedPaymentMethod: false } : {}) }, session_id: sessionId });
    out({ type: 'result', subtype: 'success', is_error: true, result: `You've hit your usage limit. It resets at ${new Date(resetsAt * 1000).toISOString()}.`, session_id: sessionId, usage: {}, total_cost_usd: 0, duration_ms: 300 });
    return;
  }
  // FAKE_CLAUDE_MODEL_LIMIT=fable: one model's own limit, not the plan's, as Claude Code 2.1.31x says it: a synthetic
  // assistant line marked rate_limit, then an error result with the same words
  const ownLimit = String(process.env.FAKE_CLAUDE_MODEL_LIMIT || '').toLowerCase();
  if (ownLimit && turns > 1 && (!model || model.toLowerCase().includes(ownLimit))) {
    const text = `You've hit your ${ownLimit[0].toUpperCase()}${ownLimit.slice(1)} limit · resets Dec 3 at 3pm (America/New_York). Switch to another model, or manage usage credits at https://claude.ai/settings/usage`;
    out({ type: 'assistant', message: { id: `msg_lim_${turns}`, model: '<synthetic>', role: 'assistant', content: [{ type: 'text', text }] }, parent_tool_use_id: null, error: 'rate_limit', session_id: sessionId });
    out({ type: 'result', subtype: 'success', is_error: true, result: text, session_id: sessionId, usage: {}, total_cost_usd: 0, duration_ms: 300 });
    return;
  }
  // "look at <address>": may the look open it? Asked of the host, as for any tool no rule allows; the answer kept
  const lookAt = /^look at (\S+)/.exec(text);
  if (lookAt) {
    if (turns === 1) out({ ...ev.find((e) => e.type === 'system' && e.subtype === 'init'), permissionMode: mode });
    const req = { type: 'control_request', request_id: `look-${turns}`, request: { subtype: 'can_use_tool', tool_name: 'mcp__y3k__look', display_name: 'look', input: { url: lookAt[1] }, tool_use_id: `toolu_look_${turns}`, permission_suggestions: [] } };
    out(req);
    const answer = await new Promise((resolve) => { waiting = { id: req.request_id, resolve }; });
    log({ kind: 'look-answer', pid: process.pid, url: lookAt[1], answer });
    out({ type: 'assistant', message: { id: `msg_look_${turns}`, content: [{ type: 'text', text: answer.behavior === 'allow' ? 'Looked.' : 'Not looked at.' }] }, parent_tool_use_id: null, session_id: sessionId });
    out({ ...ev[RESULT] });
    return;
  }
  // "show <file>": y3k's show tool, called for real at the server this was started with; its answer is the result
  const showIt = /^show (\S+)(?: :: ([^\n]+))?/.exec(text);   // (a first line has the engine's own note after it)
  if (showIt) {
    if (turns === 1) out({ ...ev.find((e) => e.type === 'system' && e.subtype === 'init'), permissionMode: mode });
    const input = { path: showIt[1], ...(showIt[2] ? { caption: showIt[2] } : {}) };
    const tid = `toolu_show_${turns}`;
    out({ type: 'assistant', message: { id: `msg_show_${turns}`, content: [{ type: 'tool_use', id: tid, name: 'mcp__y3k__show', input }] }, parent_tool_use_id: null, session_id: sessionId });
    const res = await callOwnTool('y3k', 'show', input);
    log({ kind: 'show-answer', pid: process.pid, isError: res.isError });
    out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: [{ type: 'text', text: res.text }], ...(res.isError ? { is_error: true } : {}) }] }, parent_tool_use_id: null, session_id: sessionId });
    out({ type: 'assistant', message: { id: `msg_shown_${turns}`, content: [{ type: 'text', text: res.isError ? 'It could not be shown.' : 'There it is.' }] }, parent_tool_use_id: null, session_id: sessionId });
    out({ ...ev[RESULT] });
    return;
  }
  // "push it": may the push run? Asked of the host; the hands answer it themselves, and the person's yes comes on the door's own card
  if (/^push it(?=\s|$)/.test(text)) {
    if (turns === 1) out({ ...ev.find((e) => e.type === 'system' && e.subtype === 'init'), permissionMode: mode });
    const req = { type: 'control_request', request_id: `push-${turns}`, request: { subtype: 'can_use_tool', tool_name: 'mcp__y3k__push', display_name: 'push', input: { branch: 'feature' }, tool_use_id: `toolu_push_${turns}`, permission_suggestions: [] } };
    out(req);
    const answer = await new Promise((resolve) => { waiting = { id: req.request_id, resolve }; });
    log({ kind: 'push-answer', pid: process.pid, answer });
    out({ type: 'assistant', message: { id: `msg_push_${turns}`, content: [{ type: 'text', text: answer.behavior === 'allow' ? 'Pushing.' : 'Not pushed.' }] }, parent_tool_use_id: null, session_id: sessionId });
    out({ ...ev[RESULT] });
    return;
  }
  // "reach <host>": may a command reach it? (the sandbox's own question, 2.1.332)
  const reach = /(?:^|\n)reach (\S+)( and withdraw)?(?=\s|$)/.exec(text);
  if (reach) {
    if (turns === 1) out({ ...ev.find((e) => e.type === 'system' && e.subtype === 'init'), permissionMode: mode });
    // ("reach (none)": the question with no host in it at all)
    const host = reach[1] === '(none)' ? undefined : reach[1];
    const req = { type: 'control_request', request_id: `host-${turns}`, request: { subtype: 'can_use_tool', tool_name: 'SandboxNetworkAccess', display_name: 'SandboxNetworkAccess', input: host === undefined ? {} : { host },
      permission_suggestions: [{ type: 'addRules', rules: [{ toolName: 'WebFetch', ruleContent: `domain:${host}` }], behavior: 'allow', destination: 'userSettings' }],
      tool_use_id: `00000000-0000-4000-8000-${String(turns).padStart(12, '0')}`, description: `Allow network connection to ${host}?` } };
    out(req);
    if (reach[2]) {
      out({ type: 'control_cancel_request', request_id: req.request_id });
      log({ kind: 'host-withdrawn', pid: process.pid, host, id: req.request_id });
      out({ ...ev[RESULT] });
      return;
    }
    const answer = await new Promise((resolve) => { waiting = { id: req.request_id, resolve }; });
    log({ kind: 'host-answer', pid: process.pid, host, id: req.request_id, answer });
    out({ type: 'assistant', message: { id: `msg_host_${turns}`, content: [{ type: 'text', text: answer.behavior === 'allow' ? 'Reached.' : 'Not reached.' }] }, parent_tool_use_id: null, session_id: sessionId });
    out({ ...ev[RESULT] });
    return;
  }
  if (turns > 1 && /plan it/.test(text)) return rich();
  if (turns > 1 && /send it off/.test(text)) return background();
  if (turns > 1 && /run the workflow/.test(text)) return workflow();
  if (turns > 1 && /slow/.test(text)) {
    const id = `msg_fake_${turns}`;
    out({ type: 'stream_event', event: { type: 'message_start', message: { id, model: 'claude-haiku-4-5-20251001' } }, parent_tool_use_id: null });
    out({ type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Working on it' } }, parent_tool_use_id: null });
    return; // until interrupted
  }
  if (turns > 1) {
    const id = `msg_fake_${turns}`;
    // as the real CLI does with --replay-user-messages: the person's message
    // echoed with its uuid, then the reply's (uuids made from the turn number)
    const uuid = (k) => `00000000-0000-4000-8000-${String(k).padStart(4, '0')}${String(turns).padStart(8, '0')}`;
    out({ type: 'user', message: { role: 'user', content: text }, parent_tool_use_id: null, isReplay: true, uuid: uuid(1), session_id: sessionId });
    out({ type: 'stream_event', event: { type: 'message_start', message: { id, model: 'claude-haiku-4-5-20251001' } }, parent_tool_use_id: null });
    out({ type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'again: ' } }, parent_tool_use_id: null });
    out({ type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: text.slice(0, 20) } }, parent_tool_use_id: null });
    out({ type: 'assistant', message: { id, content: [{ type: 'text', text: 'again: ' + text.slice(0, 20) }] }, parent_tool_use_id: null, uuid: uuid(2), session_id: sessionId });
    out({ type: 'stream_event', event: { type: 'message_delta', delta: { stop_reason: 'end_turn' } }, parent_tool_use_id: null });
    out({ type: 'stream_event', event: { type: 'message_stop' }, parent_tool_use_id: null });
    out({ ...ev[RESULT], total_cost_usd: 0.001 });
    return;
  }
  for (let i = 0; i < PERM; i++) {
    const e = ev[i];
    if (e.type === 'user' && e.isReplay) { out({ ...e, message: { role: 'user', content: text } }); continue; }
    if (e.type === 'system' && e.subtype === 'init') { out({ ...e, permissionMode: mode }); continue; }
    out(e);
  }
  // FAKE_CLAUDE_SUGGEST=local: the card also offers an "always" that Claude Code would save in the folder's own
  // .claude/settings.local.json (as it does for a Bash command), beside the recording's setMode for the session
  const req = process.env.FAKE_CLAUDE_SUGGEST === 'local'
    ? { ...ev[PERM], request: { ...ev[PERM].request, permission_suggestions: [...ev[PERM].request.permission_suggestions, { type: 'addRules', rules: [{ toolName: 'Bash', ruleContent: 'git push *' }], behavior: 'allow', destination: 'localSettings' }] } }
    : ev[PERM];
  out(req);
  const answer = await new Promise((resolve) => { waiting = { id: req.request_id, resolve }; });
  log({ kind: 'permission-answer', pid: process.pid, answer });
  if (interrupted || mine !== turns) return;   // (stopped, and the next line perhaps begun already)
  if (answer.behavior === 'allow') {
    const inp = answer.updatedInput;
    const before = readFileSync(inp.file_path, 'utf8');
    writeFileSync(inp.file_path, before.replace(inp.old_string, inp.new_string));
    for (let i = PERM + 1; i <= RESULT; i++) out(ev[i]);
  } else {
    const toolId = req.request.tool_use_id;
    out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolId, is_error: true, content: "The user doesn't want to proceed with this tool use. The tool use was rejected." }] }, parent_tool_use_id: null, tool_use_result: 'Error: The user doesn\'t want to proceed with this tool use.' });
    out({ type: 'assistant', message: { id: 'msg_fake_deny', content: [{ type: 'text', text: 'Understood — left it alone.' }] }, parent_tool_use_id: null });
    out({ ...ev[RESULT] });
  }
}

// A turn with the things the recording lacks: a todo list, and a subagent that
// runs a tool of its own and reports back.
// A tool of a server this was started with (--mcp-config), called the way Claude Code calls one: over HTTP, with the
// headers the config gave. { text, isError }: the server's own answer, or why it could not be asked.
async function callOwnTool(server, name, input) {
  try {
    const at = args.indexOf('--mcp-config');
    const conf = at >= 0 ? JSON.parse(readFileSync(args[at + 1], 'utf8')).mcpServers?.[server] : null;
    if (!conf?.url) return { text: `No server called ${server} was given.`, isError: true };
    const r = await fetch(conf.url, { method: 'POST', headers: { 'content-type': 'application/json', ...(conf.headers || {}) },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: input } }) });
    const j = await r.json();
    if (j.error) return { text: String(j.error.message || 'the tool refused'), isError: true };
    return { text: (j.result?.content || []).map((c) => c.text || '').join(''), isError: j.result?.isError === true };
  } catch (e) { return { text: `The tool could not be reached: ${e?.message || e}`, isError: true }; }
}

function rich() {
  const P = (parent) => ({ parent_tool_use_id: parent, session_id: sessionId });
  const todos = [
    { content: 'Read the code', status: 'completed', activeForm: 'Reading the code' },
    { content: 'Write the tests', status: 'in_progress', activeForm: 'Writing the tests' },
    { content: 'Ship it', status: 'pending', activeForm: 'Shipping it' },
  ];
  out({ type: 'assistant', message: { id: 'msg_rich_1', content: [{ type: 'tool_use', id: 'toolu_todo1', name: 'TodoWrite', input: { todos } }] }, ...P(null) });
  out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_todo1', content: 'Todos have been modified successfully.' }] }, ...P(null) });
  out({ type: 'assistant', message: { id: 'msg_rich_2', content: [{ type: 'tool_use', id: 'toolu_task1', name: 'Task', input: { description: 'Look for flaky tests', subagent_type: 'Explore', prompt: 'find flaky tests' } }] }, ...P(null) });
  out({ type: 'system', subtype: 'task_started', task_id: 't1', tool_use_id: 'toolu_task1', description: 'Look for flaky tests', subagent_type: 'Explore', is_backgrounded: false, spawn_depth: 1, task_type: 'local_agent', prompt: 'find flaky tests', session_id: sessionId });
  out({ type: 'assistant', message: { id: 'msg_sub_1', content: [{ type: 'tool_use', id: 'toolu_g1', name: 'Grep', input: { pattern: 'flaky' } }] }, ...P('toolu_task1') });
  out({ type: 'system', subtype: 'task_progress', task_id: 't1', tool_use_id: 'toolu_task1', description: 'Searching for flaky', subagent_type: 'Explore', usage: { total_tokens: 9100, tool_uses: 1, duration_ms: 1400 }, last_tool_name: 'Grep', session_id: sessionId });
  out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_g1', content: 'test/a.test.mjs:3: // flaky' }] }, ...P('toolu_task1') });
  out({ type: 'assistant', message: { id: 'msg_sub_2', content: [{ type: 'text', text: 'Found one flaky test.' }] }, ...P('toolu_task1') });
  out({ type: 'system', subtype: 'task_updated', task_id: 't1', patch: { status: 'completed', end_time: 1792611084975 }, session_id: sessionId });
  out({ type: 'system', subtype: 'task_notification', task_id: 't1', tool_use_id: 'toolu_task1', status: 'completed', output_file: '/tmp/t1.output', summary: 'One flaky test', usage: { total_tokens: 11800, tool_uses: 1, duration_ms: 2600 }, session_id: sessionId });
  out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_task1', content: [{ type: 'text', text: 'One flaky test, in **test/a.test.mjs**.' }] }] }, ...P(null), tool_use_result: { status: 'completed', agentId: 't1', agentType: 'Explore' } });
  out({ type: 'stream_event', event: { type: 'message_start', message: { id: 'msg_rich_3', model: 'claude-haiku-4-5-20251001' } }, ...P(null) });
  out({ type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'All set. ' } }, ...P(null) });
  out({ type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Here is `the plan`:\n\n- one\n- two' } }, ...P(null) });
  out({ type: 'assistant', message: { id: 'msg_rich_3', content: [{ type: 'text', text: 'All set. Here is `the plan`:\n\n- one\n- two' }] }, ...P(null) });
  out({ type: 'stream_event', event: { type: 'message_delta', delta: { stop_reason: 'end_turn' } }, ...P(null) });
  out({ type: 'stream_event', event: { type: 'message_stop' }, ...P(null) });
  out({ ...ev[RESULT], total_cost_usd: 0.061 });
}

// A turn that sends a subagent and a shell to the background, as Claude Code
// 2.1.286 does (its events as recorded then): each launch answers at once, the
// turn ends, the subagent works on after it; then each finishes, and that
// starts a turn of the CLI's own (an init, the main agent told, its answer).
async function background() {
  const P = (parent) => ({ parent_tool_use_id: parent, session_id: sessionId });
  out({ type: 'assistant', message: { id: 'msg_bg_1', content: [{ type: 'tool_use', id: 'toolu_bga', name: 'Agent', input: { description: 'Count the tests', prompt: 'count them', run_in_background: true } }] }, ...P(null) });
  out({ type: 'system', subtype: 'background_tasks_changed', tasks: [{ task_id: 'abg1', task_type: 'local_agent', description: 'Count the tests' }], session_id: sessionId });
  out({ type: 'system', subtype: 'task_started', task_id: 'abg1', tool_use_id: 'toolu_bga', description: 'Count the tests', subagent_type: 'general-purpose', is_backgrounded: true, spawn_depth: 1, task_type: 'local_agent', prompt: 'count them', session_id: sessionId });
  out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_bga', content: [{ type: 'text', text: 'Async agent launched successfully. (This tool result is internal metadata — never quote or paste any part of it, including the agentId below, into a user-facing reply.)\nagentId: abg1' }] }] }, ...P(null),
    tool_use_result: { isAsync: true, status: 'async_launched', agentId: 'abg1', description: 'Count the tests', prompt: 'count them', outputFile: '/tmp/abg1.output' } });
  out({ type: 'assistant', message: { id: 'msg_bg_2', content: [{ type: 'tool_use', id: 'toolu_bgs', name: 'Bash', input: { command: 'sleep 1; echo done', run_in_background: true } }] }, ...P(null) });
  out({ type: 'system', subtype: 'task_started', task_id: 'bsh1', tool_use_id: 'toolu_bgs', description: 'sleep 1; echo done', is_backgrounded: true, task_type: 'local_bash', session_id: sessionId });
  out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_bgs', content: 'Command running in background with ID: bsh1. Output is being written to: /tmp/bsh1.output' }] }, ...P(null),
    tool_use_result: { stdout: '', stderr: '', interrupted: false, isImage: false, noOutputExpected: false, backgroundTaskId: 'bsh1' } });
  out({ type: 'assistant', message: { id: 'msg_bg_3', content: [{ type: 'text', text: 'Both are running in the background.' }] }, ...P(null) });
  out({ ...ev[RESULT] });
  // the subagent at work after the turn: its own tool, and how far it has come
  out({ type: 'assistant', message: { id: 'msg_bgsub_1', content: [{ type: 'tool_use', id: 'toolu_bgg', name: 'Glob', input: { pattern: 'test/*.mjs' } }] }, ...P('toolu_bga') });
  out({ type: 'system', subtype: 'task_progress', task_id: 'abg1', tool_use_id: 'toolu_bga', description: 'Finding test/*.mjs', subagent_type: 'general-purpose', usage: { total_tokens: 12722, tool_uses: 1, duration_ms: 1485 }, last_tool_name: 'Glob', session_id: sessionId });
  out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_bgg', content: 'test/a.test.mjs\ntest/b.test.mjs' }] }, ...P('toolu_bga') });
  const gate = process.env.FAKE_CLAUDE_GATE;
  if (gate) while (!existsSync(gate)) await new Promise((r) => setTimeout(r, 15));
  out({ type: 'system', subtype: 'background_tasks_changed', tasks: [{ task_id: 'abg1', task_type: 'local_agent', description: 'Count the tests' }], session_id: sessionId });
  out({ type: 'system', subtype: 'task_updated', task_id: 'bsh1', patch: { status: 'completed', end_time: 1792611230252 }, session_id: sessionId });
  out({ type: 'system', subtype: 'task_notification', task_id: 'bsh1', tool_use_id: 'toolu_bgs', status: 'completed', output_file: '/tmp/bsh1.output', summary: 'Background command "sleep 1; echo done" completed (exit code 0)', session_id: sessionId });
  out({ type: 'system', subtype: 'background_tasks_changed', tasks: [], session_id: sessionId });
  out({ type: 'system', subtype: 'task_updated', task_id: 'abg1', patch: { status: 'completed', end_time: 1792611231000 }, session_id: sessionId });
  out({ type: 'system', subtype: 'task_notification', task_id: 'abg1', tool_use_id: 'toolu_bga', status: 'completed', output_file: '/tmp/abg1.output', summary: 'There are 2 test files.', usage: { total_tokens: 14123, tool_uses: 1, duration_ms: 10464 }, session_id: sessionId });
  out({ ...ev.find((e) => e.type === 'system' && e.subtype === 'init'), permissionMode: mode });
  out({ type: 'assistant', message: { id: 'msg_bg_4', content: [{ type: 'text', text: 'The count is in: 2 test files.' }] }, ...P(null) });
  out({ ...ev[RESULT] });
}

// A turn that launches a workflow, as Claude Code 2.1.312 does it under
// kode's engine (every event here is that run's, 2026-11-13, shortened): the
// launch answers at once and the TURN ENDS while the workflow works on behind
// it; its progress says the phases and each agent; when it is done the level
// list empties and the CLI begins a turn of its own to tell the main agent.
async function workflow() {
  const P = (parent) => ({ parent_tool_use_id: parent, session_id: sessionId });
  const T = { task_id: 'w3miuksde', run_id: '0mwepl3fr-aa66b79a' };
  const what = 'Plumbing test: two agents each reply with the single word pong';
  const agentAt = (i, state, extra = {}) => ({ type: 'workflow_agent', index: i, label: `pong-${i}`, phaseIndex: 1, phaseTitle: 'Ping', agentId: i === 1 ? 'ab37139d807e82180' : 'a556322f981666904', model: 'claude-haiku-5-5', state, startedAt: 1794558146002, queuedAt: 1794558145999, attempt: 1, promptPreview: 'Reply with the single word pong.', promptFramed: true, lastProgressAt: 1794558147410, ...extra });
  const done = { tokens: 22259, toolCalls: 0, durationMs: 1407, resultPreview: 'pong' };
  const progress = (i, usage, agents) => out({ type: 'system', subtype: 'task_progress', ...T, tool_use_id: 'toolu_wf', description: `Ping: pong-${i}`, usage, last_tool_name: `pong-${i}`, summary: what,
    workflow_progress: [{ type: 'workflow_phase', index: 1, title: 'Ping' }, ...agents], session_id: sessionId });
  out({ type: 'assistant', message: { id: 'msg_wf_1', content: [{ type: 'tool_use', id: 'toolu_wf', name: 'Workflow', input: { script: "export const meta = { name: 'plumbing-pong', description: '" + what + "', phases: [{ title: 'Ping' }] }\nphase('Ping')\nreturn await parallel([1, 2].map(i => () => agent('Reply with the single word pong.', { label: `pong-${i}`, phase: 'Ping' })))\n", description: what } }] }, ...P(null) });
  out({ type: 'system', subtype: 'background_tasks_changed', tasks: [{ ...T, task_type: 'local_workflow', description: what }], session_id: sessionId });
  out({ type: 'system', subtype: 'task_started', ...T, tool_use_id: 'toolu_wf', description: what, task_type: 'local_workflow', workflow_name: 'plumbing-pong', prompt: 'export const meta = {…}', session_id: sessionId });
  out({ type: 'user', message: { role: 'user', content: [{ tool_use_id: 'toolu_wf', type: 'tool_result', content: 'Workflow launched in background. Task ID: w3miuksde\nSummary: ' + what + '\nRun ID: wf_f6253f60-2c5\n\nYou will be notified when it completes.' }] }, ...P(null),
    tool_use_result: { status: 'async_launched', taskId: 'w3miuksde', taskType: 'local_workflow', workflowName: 'plumbing-pong', runId: 'wf_f6253f60-2c5', summary: what } });
  progress(1, { total_tokens: 0, tool_uses: 0, duration_ms: 62 }, [agentAt(1, 'start'), { type: 'workflow_agent', index: 2, label: 'pong-2', phaseIndex: 1, phaseTitle: 'Ping', model: 'claude-haiku-5-5', state: 'start', queuedAt: 1794558145999, promptPreview: 'Reply with the single word pong.', lastProgressAt: 1794558145999 }]);
  out({ type: 'assistant', message: { id: 'msg_wf_2', content: [{ type: 'text', text: 'The workflow is running in the background with two agents, and I\'ll be notified when it completes.' }] }, ...P(null) });
  out({ ...ev[RESULT] });
  progress(1, { total_tokens: 22259, tool_uses: 0, duration_ms: 1460 }, [agentAt(1, 'done', done), agentAt(2, 'start')]);
  const gate = process.env.FAKE_CLAUDE_GATE;
  if (gate) while (!existsSync(gate)) await new Promise((r) => setTimeout(r, 15));
  progress(2, { total_tokens: 44521, tool_uses: 0, duration_ms: 2909 }, [agentAt(1, 'done', done), agentAt(2, 'done', { ...done, tokens: 22262, durationMs: 1795 })]);
  out({ type: 'system', subtype: 'task_updated', ...T, patch: { status: 'completed', end_time: 1794558150638 }, session_id: sessionId });
  out({ type: 'system', subtype: 'task_notification', ...T, tool_use_id: 'toolu_wf', status: 'completed', output_file: '/tmp/w3miuksde.output', summary: 'Dynamic workflow "' + what + '" completed', usage: { total_tokens: 44521, tool_uses: 0, duration_ms: 4655 }, session_id: sessionId });
  out({ type: 'system', subtype: 'background_tasks_changed', tasks: [], session_id: sessionId });
  out({ ...ev.find((e) => e.type === 'system' && e.subtype === 'init'), permissionMode: mode });
  out({ type: 'assistant', message: { id: 'msg_wf_3', content: [{ type: 'text', text: 'done' }] }, ...P(null) });
  out({ ...ev[RESULT] });
}

// usage credits as get_usage says them (the shape Claude Code 2.1.332 answers with)
function credits() {
  const c = process.env.FAKE_CLAUDE_CREDITS;
  if (c !== 'on' && c !== 'off') return { extra_usage: null };
  const on = c === 'on';
  return {
    extra_usage: { is_enabled: on, monthly_limit: 4000, used_credits: on ? 1250 : 0, utilization: on ? 31 : 0, currency: 'USD', disabled_reason: on ? null : 'out_of_credits', decimal_places: 2 },
    spend: { used: { amount_minor: on ? 1250 : 0, currency: 'USD', exponent: 2 }, limit: { amount_minor: 4000, currency: 'USD', exponent: 2 }, percent: on ? 31 : 0, enabled: on, disabled_reason: on ? null : 'out_of_credits', can_purchase_credits: false, can_toggle: false },
  };
}

const rl = createInterface({ input: process.stdin });
// FAKE_CLAUDE_DEAF_MS: from a line that says "still starting", nothing is read for that long, then all of it in order
// (a real one whose connections are slow to come up: a stop sent meanwhile waits with the rest)
// (in ONE queue: a timer for each line let a later one overtake an earlier on a busy machine, 25 Dec 2026, and a real one
// reads its input in order)
let deafTill = 0;
const unread = [];
const readOn = () => { while (unread.length) heardLine(unread.shift()); };
rl.on('line', (line) => {
  if (!deafTill && process.env.FAKE_CLAUDE_DEAF_MS && /still starting/.test(line)) { deafTill = Date.now() + Number(process.env.FAKE_CLAUDE_DEAF_MS); setTimeout(() => { deafTill = 1; readOn(); }, deafTill - Date.now()); }
  unread.push(line);
  if (deafTill <= 1) readOn();
});
function heardLine(line) {
  let m;
  try { m = JSON.parse(line); } catch { log({ kind: 'bad-line', line }); return; }
  log({ kind: 'in', pid: process.pid, msg: m });
  if (m.type === 'user') {
    const c = m.message?.content;
    const text = Array.isArray(c) ? c.filter((b) => b.type === 'text').map((b) => b.text).join('\n') : String(c || '');
    turn(text);
  } else if (m.type === 'control_response') {
    if (waiting && m.response?.request_id === waiting.id) { const w = waiting; waiting = null; w.resolve(m.response.response); }
  } else if (m.type === 'control_request') {
    const r = m.request || {};
    switch (r.subtype) {
      // (FAKE_CLAUDE_MODELS: the list a real Claude Code offers, as JSON in its own shape, for a picker to be seen with)
      case 'initialize': return ok(m.request_id, { models: process.env.FAKE_CLAUDE_MODELS ? JSON.parse(process.env.FAKE_CLAUDE_MODELS)
        : [{ value: 'default', displayName: 'Default', description: 'fake', supportedEffortLevels: ['low', 'medium', 'high'], supportsFastMode: true }], account: { subscriptionType: 'max' }, ...fastState() });
      // (FAKE_CLAUDE_FLAG_MS: take that long to answer a switch, so a test can act while one is on its way)
      case 'apply_flag_settings': {
        Object.assign(flags, r.settings || {});
        const ms = Number(process.env.FAKE_CLAUDE_FLAG_MS) || 0;
        if (!ms) return ok(m.request_id);
        setTimeout(() => ok(m.request_id), ms);
        return undefined;
      }
      case 'get_settings': {
        const U = process.env.FAKE_CLAUDE_ULTRA || '';
        const asked = flags.ultracode === true;
        return ok(m.request_id, { applied: { model: 'claude-haiku-4-5-20251001', effort: flags.effortLevel || null, advisor: null,
          ...(U === 'absent' ? {} : { ultracode: asked && U !== 'unavailable', ultracodeRequested: asked, ultracodeAvailable: U !== 'unavailable' }) } });
      }
      case 'get_context_usage': return ok(m.request_id, CTX);
      // The recording was made where plan limits were not offered
      // (rate_limits_available: false); a Max plan's answer carries them —
      // in the shape the adapter reads, percentages as Claude's /usage shows.
      case 'get_usage': {
        const at = (h) => new Date(Date.now() + h * 3600e3).toISOString();
        return ok(m.request_id, { ...USAGE, subscription_type: 'max', rate_limits_available: true,
          // as a recent Claude Code answers: the named windows, a model's weekly
          // window by the server's label, and windows under internal code names
          rate_limits: { five_hour: { utilization: 13, resets_at: at(2.3) }, seven_day: { utilization: 93, resets_at: at(17.5) },
            model_scoped: [{ display_name: 'Fable', utilization: 100, resets_at: at(17.5) }],
            iguana_necktie: { utilization: 0, resets_at: at(33 * 24) }, seven_day_omelette: { utilization: 4, resets_at: at(17.5) },
            ...credits() } });
      }
      case 'set_model': model = r.model === 'default' ? null : (r.model || null); return ok(m.request_id);
      case 'set_permission_mode':
        mode = r.mode;
        ok(m.request_id, { mode });
        return out({ type: 'system', subtype: 'status', status: null, permissionMode: mode, session_id: sessionId });
      case 'interrupt':
        interrupted = true;
        if (waiting) { out({ type: 'control_cancel_request', request_id: waiting.id }); waiting.resolve({ behavior: 'deny' }); waiting = null; }
        ok(m.request_id);
        return out({ type: 'result', subtype: 'error_during_execution', is_error: true, terminal_reason: 'aborted_streaming', session_id: sessionId, usage: {}, total_cost_usd: 0 });
      default: return ok(m.request_id);
    }
  }
}
rl.on('close', () => process.exit(0));
}
