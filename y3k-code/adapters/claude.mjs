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
// (The two exceptions, both for the presence's hands alone and each by one named path in buildArgs: they carry y3k's
// own server alone, --strict-mcp-config by strictMcp, 0.3.27; and they are started without the folder's own Claude
// Code setup, --setting-sources user by noFolderSetup, 0.3.32. The person's own settings stay. Kode passes neither.)

import { randomUUID } from 'node:crypto';
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { isIP } from 'node:net';
import { resolve as resolvePath, isAbsolute, join, dirname } from 'node:path';
import { homedir, platform as osPlatform, networkInterfaces } from 'node:os';
import { spawnChild, killTree, stopChild, childEnv, ndjson, resolveBin, run, versionOf, tempFile } from '../proc.mjs';
import { editPreview, writePreview, fromStructuredPatch, countChanges, parseUnified, previewable } from '../diff.mjs';
import { toolKind, riskOf, resultText, capOutput, toolTitle } from './base.mjs';
import { ORB_TOOL_ID, SELF_TOOL_IDS, EARLIER_TOOL_ID, SHOW_TOOL_ID, LOOK_TOOL_ID, PUSH_TOOL_ID } from '../orb.mjs';
import { PROVIDERS } from '../providers.mjs';
import { HANDS_ASK, HANDS_DENY, HANDS_KEEP_DIRS, HANDS_KEEP_FILES, HANDS_HOOK_MIN, HANDS_HOOK_SOURCE, HANDS_WEB_TOOLS, HANDS_OUTWARD_TOOLS, HOOK_FILE, HOOK_TIMEOUT_S, HANDS_SANDBOX_MIN, HANDS_SANDBOX_PLATFORMS, HANDS_SANDBOX_NEARBY, versionAtLeast, hookCommand, webVerdict } from '../hands.mjs';
import { playwrightCaches, SECRETISH, checkLookUrl } from '../look.mjs';
import { nearbyName } from '../browser.mjs';
import { SITE_ORIGINS, PORTS } from '../http.mjs';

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
  return versionOf(bin, { timeout: 10000 });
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
    // when this sign-in ends, if the client says (2.1.3xx: loginExpiresAt): the page can offer to renew it before it does
    const ends = said ? Date.parse(j.loginExpiresAt) : NaN;
    return { state: said ? 'signed-in' : 'signed-out', method: j.authMethod || j.method || null, account: j.email || j.account || null, ...(ends > 0 ? { endsAt: ends } : {}), raw: j };
  } catch { return { state: 'unknown', method: null }; } // an older CLI without `auth status` says nothing either way
}
export async function authStatus(bin, env) {
  const r = await run(bin, ['auth', 'status', '--json'], { env, timeout: 15000 });
  return readAuthStatus(r.stdout);
}

// THE SIGN-IN, WITHOUT A TERMINAL (24 Dec 2026; Colin: "making the claude terminal command a one-click start instead of
// having to open up terminal"). `claude auth login` needs none: it opens the sign-in page in the person's own browser and
// waits on a port of this computer for their yes there. So y3kode runs it for them, and it ends when they have approved,
// or after LOGIN_MS. The command is fixed, nothing from the page reaches it, and what it prints is kept nowhere: it
// carries the address of this one sign-in. → { child, done: Promise<{ ok, timedOut? }> }
export const LOGIN_MS = 10 * 60 * 1000;
export function openLogin(bin, env, { ms = LOGIN_MS } = {}) {
  const child = spawnChild(bin, ['auth', 'login'], { env, stdio: ['ignore', 'ignore', 'ignore'] });
  const done = new Promise((resolve) => {
    let timedOut = false;
    const t = setTimeout(() => { timedOut = true; killTree(child); }, ms);
    t.unref?.();
    child.once('error', () => { clearTimeout(t); resolve({ ok: false }); });
    child.once('exit', (code) => { clearTimeout(t); resolve({ ok: code === 0, ...(timedOut ? { timedOut } : {}) }); });
  });
  return { child, done };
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
// Nor does a file tool change anything outside that folder (0.3.31), in every mode and with no question
// (permissions.blockWritesOutsideWorkingDirectories, Claude Code 2.1.332; its own words: "Refuse file-tool writes
// (Write, Edit, NotebookEdit) outside the working directories in every permission mode ... No allow rule lifts it").
// The sandbox holds the commands and this holds the file tools, which auto mode left to Claude Code's own review.
// Claude Code lets through what it keeps for the session itself (its plans, scratchpad and background jobs), refuses
// a file-tool write to one of its settings files inside the folder too, and takes EnterWorktree and ExitWorktree
// off the tools on offer.
// hands.hook: { command, args } runs the PreToolUse hook (hands.mjs) on every Bash, PowerShell and Monitor command,
// for the spellings a rule misses, and on WebFetch and the look; a hook that cannot run blocks the call instead of
// letting it through (onFailure "block"), and `disableAllHooks: false` keeps hooks on against a folder's settings (a
// --settings file outranks project and local settings, code.claude.com/docs/en/hooks; from 0.3.32 the folder's own
// are not loaded for the hands at all, buildArgs noFolderSetup, so this is a second hold and no longer the only one).
// `compact` (0.3.29): { command, args } runs the hook that says what to keep when Claude Code makes room by itself
// (COMPACT_KEEP above), for a kode conversation and a hands one alike; without it the settings are the rules alone.
export function denyRules(configDir, { hands = null, compact = null, look = null, platform = osPlatform(), home = homedir(), env = process.env, site = SITE_ORIGINS } = {}) {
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
  // (and kode's look at this conversation's own record, 0.3.53: it only reads what y3kode wrote of it)
  // (and the picture it shows its person, 0.3.64: only a picture is read, a copy is kept in y3kode's own folder for
  // their page to draw, and nothing of it is handed back to the coder)
  const allow = [ORB_TOOL_ID, ...SELF_TOOL_IDS, ...(hands ? [] : [EARLIER_TOOL_ID, SHOW_TOOL_ID])];
  const keeping = keepHook(compact);
  const looking = lookHook(look);
  if (!hands) return { permissions: { deny: rules, allow }, ...(keeping || looking ? { hooks: { ...(keeping ? { PreCompact: keeping } : {}), ...(looking ? { SessionStart: looking } : {}) } } : {}) };
  // (on Windows Claude Code may run a command as PowerShell: the same words ask there too)
  const ask = platform === 'win32' ? [...HANDS_ASK, ...HANDS_ASK.map((r) => r.replace(/^Bash\(/, 'PowerShell('))] : [...HANDS_ASK];
  const kept = [];
  for (const d of HANDS_KEEP_DIRS) for (const t of ['Read', 'Edit']) kept.push(`${t}(${rootPattern(join(home, d), platform)}/**)`);
  for (const f of HANDS_KEEP_FILES) for (const t of ['Read', 'Edit']) kept.push(`${t}(${rootPattern(join(home, f), platform)})`);
  if (configDir) for (const t of ['Read', 'Edit']) kept.push(`${t}(${rootPattern(configDir, platform)}/**)`);
  // (0.3.31) and the settings that hold their sandbox are not theirs to change: the person's own Claude Code
  // settings file (`hands.settings`), and the folder's (HANDS_DENY)
  if (hands.settings) kept.push(`Edit(${rootPattern(hands.settings, platform)})`);
  const programs = browserHomes({ platform, home, env }).map((d) => `Edit(${rootPattern(d, platform)}/**)`);
  const deny = [...kept, ...HANDS_DENY, ...(platform === 'win32' ? HANDS_DENY.filter((r) => r.startsWith('Bash(')).map((r) => r.replace(/^Bash\(/, 'PowerShell(')) : []), ...programs];
  // (8 Dec 2026) a skill's injected shell commands do not pass a PreToolUse hook, so the hands run none
  // (disableSkillShellExecution: code.claude.com/docs/en/settings-reference); and the connectors Claude Code fetches
  // from claude.ai are not theirs (disableClaudeAiConnectors; servers passed with --mcp-config, y3k's own, stay; the
  // person's other servers are left out by --strict-mcp-config, buildArgs strictMcp)
  // (0.3.35) and the push, whose yes is the person's own on the engine's card (outward.mjs): asked once, there, not twice
  const out = { permissions: { deny, ask, allow: [...allow, PUSH_TOOL_ID, ...siteHosts(site).map((h) => `WebFetch(domain:${h})`), 'WebSearch'], blockReadsOutsideWorkingDirectories: true,
    blockWritesOutsideWorkingDirectories: true },
    disableSkillShellExecution: true, disableClaudeAiConnectors: true,
    // (0.3.31) and every command they run is held in Claude Code's sandbox (handsSandbox, below)
    sandbox: handsSandbox({ ports: hands.ports, addresses: hands.addresses }) };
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
// THE HANDS' SANDBOX (0.3.31). Claude Code's own (code.claude.com/docs/en/sandboxing), switched on for a hands
// conversation and no other: every command the hands run is held by the system itself inside the folder they work in
// (nothing written outside it, the keys' folders not read) and reaches no host that nothing has let it reach. Tried
// for real on macOS with Claude Code 2.1.332, fourteen rounds (13 Dec 2026); each line is one of them, or the
// client's own words:
//  - `failIfUnavailable`: a Claude Code that cannot start its sandbox runs nothing, rather than running it loose.
//  - `allowUnsandboxedCommands: false`: a command cannot ask to run outside it, and with it Claude Code ignores what
//    a folder's own settings would open (commands taken out, hosts, sockets).
//  - No command is taken out of it (no excludedCommands) and no host is opened beforehand (no allowedDomains). So a
//    push, gh and a private fetch do not work from the hands yet: they are the engine's to run after the person's
//    yes (the outward door, next), never a hole in this.
//  - THE ENGINE'S OWN DOOR IS SHUT BY PORT. The engine answers on this computer (http.mjs PORTS, or the port it
//    really got: `ports`), and its approval page can be read and answered there. `*:<port>` in deniedDomains refuses
//    that port at every host, however the host is spelled, and the deny list is read before everything that allows:
//    the person's yes to a host, a host their own settings allow, a command's own list.
//  - THIS COMPUTER'S OTHER PORTS, BY ITS NAMES: localhost, 127.0.0.1, ::1, the addresses that mean "here", and the
//    addresses of this computer's own network cards (`addresses`: ownAddresses, read as the conversation starts).
//    Claude Code itself refuses a name that stands for one of them. And no local port can be opened
//    (allowLocalBinding false): a test that starts a server does not run in the hands.
//  - The switches that would loosen it are written shut here, because this file outranks the person's own settings
//    for a single value. Lists are added together across files instead: handsLoose, below, reads theirs.
// What it does not lock: another device on the person's own network, reached by its address. That is read, not
// locked (the hook's hostsVerdict, hands.mjs, and the host card, askHost below).
export function handsSandbox({ ports = [], addresses = [] } = {}) {
  const shut = [...new Set([...PORTS, ...(Array.isArray(ports) ? ports : [])].filter((p) => Number.isInteger(p) && p > 0 && p < 65536))];
  const hosts = [...new Set([...HANDS_SANDBOX_NEARBY, ...(Array.isArray(addresses) ? addresses : []).filter((a) => typeof a === 'string' && a)])];
  return {
    enabled: true, failIfUnavailable: true, allowUnsandboxedCommands: false, autoAllowBashIfSandboxed: false,
    enableWeakerNestedSandbox: false, allowNestedUserNamespaces: false, enableWeakerNetworkIsolation: false, allowAppleEvents: false,
    filesystem: { disabled: false },
    network: { allowLocalBinding: false, allowAllUnixSockets: false, deniedDomains: [...shut.map((p) => `*:${p}`), ...hosts] },
  };
}
// This computer's own addresses, as entries of that list: each network card's, an IPv6 one in its canonical spelling
// and in brackets (the form the list reads: `[::1]`, tried). The ones that reach furthest first, should `max` cut it.
export function ownAddresses(interfaces = networkInterfaces(), max = 64) {
  const found = [];
  for (const list of Object.values(interfaces || {})) {
    for (const a of Array.isArray(list) ? list : []) {
      const raw = String(a?.address || '').split('%')[0];
      const v = isIP(raw);
      if (!v) continue;
      let host = raw;
      if (v === 6) { try { host = new URL(`http://[${raw}]/`).hostname; } catch { continue; } }
      if (host === '127.0.0.1' || host === '[::1]' || found.includes(host)) continue;   // (those two are on the list by name)
      found.push(host);
    }
  }
  const rank = (h) => (!h.startsWith('[') ? 0 : /^\[fe[89ab]/.test(h) ? 2 : 1);
  return found.sort((a, b) => rank(a) - rank(b)).slice(0, max);
}

// WHAT IN THE PERSON'S OWN CLAUDE CODE SETTINGS WOULD OPEN THE HANDS' SANDBOX (0.3.31). The hands' file outranks
// theirs for a single value, but lists are added together across files, and some of their values have none here to
// outrank them. So a hands conversation is not started while their settings hold one of these (HANDS_LOOSE_KEYS):
//   sandbox.excludedCommands            commands run outside the sandbox altogether (tried: even with the way out shut)
//   sandbox.network.allowUnixSockets    a socket of this computer's (Docker's is the whole machine)
//   sandbox.network.allowMachLookup     a service of this computer's, outside the sandbox
//   sandbox.network.httpProxyPort, socksProxyPort   their own proxy in place of Claude Code's: the list above is not read by it
//   sandbox.filesystem.allowRead        reading opened again inside what the rules keep (it outranks a deny)
// Read: the person's own file (~/.claude/settings.json, or CLAUDE_CONFIG_DIR's), and the folder's two. Claude Code
// says it ignores these values from a folder while this file sets allowUnsandboxedCommands false (its settings
// schema, 2.1.332); they are read here anyway, a second look, since that was not tried in a folder it trusts.
// A file that is there and cannot be read counts as one that opens it; one that is not JSON, only if it names a key
// or could spell one another way (it holds a backslash: an escape, for a reader more forgiving than JSON's own).
// NOT refused, and said in HANDS.md: where their settings already let Claude Code write (sandbox.filesystem.allowWrite,
// Edit allow rules, added folders), and the hosts they allow (reached without a question; the deny list still first).
// NOT seen: settings an organisation manages for the computer, and a change made while a conversation runs (the
// hands cannot make one themselves: those files are kept from them, denyRules).
export const HANDS_LOOSE_KEYS = ['sandbox.excludedCommands', 'sandbox.network.allowUnixSockets', 'sandbox.network.allowMachLookup',
  'sandbox.network.httpProxyPort', 'sandbox.network.socksProxyPort', 'sandbox.filesystem.allowRead'];
export const HANDS_SETTINGS_MAX = 2_000_000;
function readSettings(path) {
  let size;
  try { size = statSync(path).size; } catch (err) { if (err?.code === 'ENOENT' || err?.code === 'ENOTDIR') return null; throw err; }
  if (size > HANDS_SETTINGS_MAX) throw new Error('too large to read');
  return readFileSync(path, 'utf8');
}
// The settings files handsLoose looks at for a conversation in `cwd`, the person's own first: that one a hands
// conversation loads. The folder's two it has not loaded since 0.3.32 (--setting-sources user); they are looked at
// all the same, as a second check that does not rest on that option. Whose file it is decides the refusal's words
// (handsReady).
export const handsSettingsFiles = ({ cwd = null, env = process.env } = {}) => [join(transcriptHome(env), 'settings.json'),
  ...(cwd ? [join(cwd, '.claude', 'settings.json'), join(cwd, '.claude', 'settings.local.json')] : [])];
// → null, or { file, key } (key null: the file is there and could not be read).  read(path) → its text, or null.
export function handsLoose({ cwd = null, env = process.env, read = readSettings } = {}) {
  const set = (v) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== false);
  const at = (o, path) => path.split('.').reduce((x, k) => (x && typeof x === 'object' && !Array.isArray(x) ? x[k] : undefined), o);
  // (a CLAUDE_CONFIG_DIR that is not a whole path: which folder Claude Code would read it against is not ours to guess,
  //  so their settings count as unread)
  if (env?.CLAUDE_CONFIG_DIR && !isAbsolute(String(env.CLAUDE_CONFIG_DIR))) return { file: join(String(env.CLAUDE_CONFIG_DIR), 'settings.json'), key: null };
  for (const file of handsSettingsFiles({ cwd, env })) {
    let text;
    try { text = read(file); } catch { return { file, key: null }; }
    if (text === null || text === undefined) continue;
    text = String(text);
    let o;
    try { o = JSON.parse(text.replace(/^\uFEFF/, '')); } catch {
      if (text.includes('\\') || HANDS_LOOSE_KEYS.some((k) => text.includes(k.split('.').pop()))) return { file, key: null };
      continue;
    }
    const key = HANDS_LOOSE_KEYS.find((k) => set(at(o, k)));
    if (key) return { file, key };
  }
  return null;
}

// Whether this Claude Code can be the hands (0.3.31: and whether this computer and its settings can hold them):
//  - a system where the sandbox has been tried (HANDS_SANDBOX_PLATFORMS);
//  - a Claude Code new enough to block on a hook that cannot run (HANDS_HOOK_MIN), and new enough to be the one the
//    sandbox was tried with (HANDS_SANDBOX_MIN);
//  - a way to run the hook;
//  - and nothing in the person's own settings, or in the folder's, that opens the sandbox (handsLoose; `cwd`: the
//    folder, `read`: a test's).
// → null, or { code, error } said as the reason the hands were not started.
export function handsReady({ version, env = process.env, hook = (p) => hookCommand(p, { env }), platform = osPlatform(), cwd = null, read = undefined } = {}) {
  if (!HANDS_SANDBOX_PLATFORMS.includes(platform)) {
    return { ok: false, code: 'no-sandbox', error: 'Your presence\'s hands work only on a Mac for now: that is where what they run has been tried and is kept inside the folder they work in. Kode works here as it always has.' };
  }
  // (one floor is named, the sandbox's: a test keeps it at or above the hook's own, HANDS_HOOK_MIN, so nobody updates twice)
  if (!versionAtLeast(version, HANDS_SANDBOX_MIN)) {
    return { ok: false, code: 'old-client', error: `Your presence's hands need Claude Code ${HANDS_SANDBOX_MIN} or newer, which keeps what they run inside the folder they work in${version ? ` (this one is ${version})` : ''}. To update it, run claude update in Terminal, then try again.` };
  }
  if (!hook('/hands-hook.mjs')) {
    return { ok: false, code: 'no-hook', error: 'Your presence\'s hands need Node.js on this computer to read each command before it runs. Install it from nodejs.org, then try again.' };
  }
  const loose = handsLoose({ cwd, env, ...(read ? { read } : {}) });
  if (loose) {
    // (0.3.32) Whose file it is decides the words. The person's own settings are loaded for the hands, so a loose one
    // there does loosen them. The folder's two are not loaded (--setting-sources user): one found there, or a file
    // there that cannot be read, stops the start all the same, as a second check that does not rest on that option,
    // and is said as the folder's and as a check. (It used to be said as "a setting of your own Claude Code", of a
    // file somebody else may have written and that loosens nothing any more: a reader's find, 14 Dec 2026.)
    const [own, ...folders] = handsSettingsFiles({ cwd, env });
    const ofFolder = loose.file !== own && folders.includes(loose.file);
    const error = ofFolder
      ? (loose.key
        ? `Your presence's hands were not started: a setting in this folder's own Claude Code settings (${loose.key}, in ${loose.file}) would loosen what keeps their commands inside the folder they work in. The hands do not load a folder's settings, and y3k checks them all the same. Kode works as it always has.`
        : `Your presence's hands were not started: this folder's own Claude Code settings at ${loose.file} could not be read. The hands do not load a folder's settings, and y3k checks them all the same: unread, it cannot tell what they hold. Kode works as it always has.`)
      : (loose.key
        ? `Your presence's hands were not started: a setting of your own Claude Code (${loose.key}, in ${loose.file}) loosens what keeps their commands inside the folder they work in. Kode works as it always has.`
        : `Your presence's hands were not started: they could not read your Claude Code settings at ${loose.file}, so they cannot tell that their commands would stay inside the folder they work in. Kode works as it always has.`);
    return { ok: false, code: 'loose-sandbox', file: loose.file, key: loose.key, error };
  }
  return null;
}

// Values that reach the command line come from the page, so each must look like
// what it claims to be — above all, never like a flag.
// What a host ask of the hands is answered with when the address is this computer or its network (to Claude), and
// what the card says of a yes (to the person).
export const HOST_NEARBY = 'Your presence\'s hands reach public hosts only: that address is this computer or its own network.';
export const HOST_LASTS = 'If you allow it, the commands in this conversation can reach this host until the conversation ends.';
export const HOST_UNREAD = 'Your presence\'s hands could not read the host this command asked to reach, so it was not reached.';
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
// `noFolderSetup` (0.3.32, the presence's hands only): `--setting-sources user`, so Claude Code loads the person's own
// settings and leaves out the folder's (its project and local sources): the folder's .claude/settings.json and
// settings.local.json with their hooks, its skills, commands and agents, its CLAUDE.md. Why: a hook the folder itself
// sets is run by Claude Code OUTSIDE the sandbox on what the hands do (tried on 13 Dec 2026, every run of the trial),
// and the hands are sent into folders the person did not write. Tried with Claude Code 2.1.332, the hands' floor:
// with the flag none of the folder's hooks ran and none of its skills, commands, agents or CLAUDE.md was loaded, at
// the start, from a subfolder of a repository, or when a file in a subfolder with a .claude of its own was read; a
// hook passed with --settings (y3k's own is) still ran. It is one of the FORBIDDEN_ARGS for kode (kode carries the
// folder's setup as it always has), so it too is added after that check. And it is NOT one of the OPTIONAL_FLAGS: a
// Claude Code that refused it would not be started again without it (the start fails instead).
export function buildArgs({ mode, model, effort, name, sessionId, resumeId, resumeAt, fork, mcpConfigPath, settingsPath, systemAppendPath, skip = null, strictMcp = false, noFolderSetup = false } = {}) {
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
  if (noFolderSetup === true) args.push('--setting-sources', 'user');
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
// (24 Dec 2026: tried against a rewrite, on copies of five real stretches of one long conversation, 24 questions each on
// what whoever goes on would need. These words kept 107.5 of 120, the rewrite 104.5 with a summary a third shorter. So
// they stand: what a compression keeps was not the trouble, how often it came was; engine.mjs COMPACT_DEFAULT.)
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
// WHERE TO LOOK AFTERWARDS (0.3.58). Claude Code ends its summary by naming its own transcript file as the place for an
// exact detail, so that is where a coder went, with scripts of its own, tens of thousands of tokens at a time. What a
// SessionStart hook prints after a compaction (`compact`: automatic, or asked for) is given to the model beside that
// summary, and this names the shorter way. Not for the hands, who do not have the tool.
export const LOOK_BACK = `For an exact thing from before this summary (a number, an error, a command, what someone said), use the ${EARLIER_TOOL_ID} tool: a few words that stood together there bring back short passages in about a second, and a passage's mark opens it whole. It holds the same conversation as the transcript file the summary names. Reading that file yourself takes many times more of your room; keep it for what the tool does not find. Look before you guess, and before you run something again only to learn what it said.`;
export const LOOK_HOOK_FILE = 'compact-look.mjs';
export const LOOK_HOOK_SOURCE = `// y3kode: where to look for what a summary lost (written by the engine; gone with the session).\nprocess.stdout.write(${JSON.stringify(LOOK_BACK)});\n`;
export const lookHook = (run) => (run?.command ? [{ matcher: 'compact', hooks: [{ type: 'command', command: run.command, args: run.args || [], timeout: KEEP_HOOK_TIMEOUT_S }] }] : null);
// THE LIST OF SKILLS, IN PROPORTION TO THE ROOM (0.3.51). Claude Code describes the person's skills to the model at the
// start and again each time it makes room, in up to 1% of the context window; but it measures that against the model's
// window (a million), not the room it was given, so 65 skills took 9,472 tokens of a room of 200,000. Given its own
// variable for it, 1% of the room (four characters a token), it shortens the descriptions of the skills used least and
// keeps every name (code.claude.com/docs/en/skills; tried with 2.1.332, a first turn in a room of 250,000: 26,673
// tokens where it was 32,762, all 65 still listed). A budget the person set themselves, by the variable or in their Claude Code settings, is left alone.
export const SKILLS_ENV = 'SLASH_COMMAND_TOOL_CHAR_BUDGET';
export const skillChars = (room) => Math.round(room * 4 * 0.01);
function ownSkillBudget(env) {
  if (env[SKILLS_ENV]) return true;
  if (!env.HOME && !env.CLAUDE_CONFIG_DIR) return false;
  try { return JSON.parse(readFileSync(join(transcriptHome(env), 'settings.json'), 'utf8')).skillListingBudgetFraction != null; } catch { return false; }
}
// LIGHTER HELPERS, BY CHOICE (2026-12-10; ~/y3k-code/.scratch/throughput/lighter-helpers.md). A helper (the Agent
// tool's subagent) that names no model runs on CLAUDE_CODE_SUBAGENT_MODEL when it is set, else on the coder's own.
// Measured over 14 days of this Mac's transcripts: helpers were about a fifth of all re-reading, almost all on the
// largest models. Read from Claude Code 2.1.332's own source: a helper or agent definition that names a model keeps
// it (the call's `model`, then the definition's, then this variable), and setting it at all turns off Claude Code's
// own server-chosen moves of its built-in helpers to other models. So nothing is set until the person chooses, and
// never _FORCE: the coder may still give a hard brief the model it needs. One set outside y3k is left alone.
export const HELPERS_ENV = 'CLAUDE_CODE_SUBAGENT_MODEL';
export const HELPER_CHOICES = ['sonnet', 'haiku', 'opus', 'inherit'];   // Claude Code's own aliases, and its 'inherit'
export const COMPACT_MIN = 100_000;
export const COMPACT_MAX = 1_000_000;
// `hands` (0.3.27): the presence's hands get less of it (handsEnv, below). A kode conversation's is as it was.
// `compactWindow` (0.3.28): the room, in tokens; null leaves it to Claude Code.
// `helperModel` (2026-12-10): one of HELPER_CHOICES, or null to leave the helpers to Claude Code.
export function claudeEnv(base, { auth, apiKey, totalMem = null, hands = false, compactWindow = null, helperModel = null } = {}) {
  const OTHER = /^(OPENAI_API_KEY|CODEX_API_KEY|GEMINI_API_KEY|GOOGLE_API_KEY|OPENROUTER_API_KEY|DEEPSEEK_API_KEY|MOONSHOT_API_KEY|XAI_API_KEY|MISTRAL_API_KEY|GROQ_API_KEY|DASHSCOPE_API_KEY|ZHIPU_API_KEY)$/;
  const drop = auth === 'subscription' ? ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN'] : [];
  const env = childEnv(base, { drop, dropPattern: OTHER });
  if (auth !== 'subscription' && apiKey) env.ANTHROPIC_API_KEY = apiKey;
  const agents = totalMem ? workflowAgents(totalMem) : 16;
  if (agents < 16 && !env[WORKFLOW_AGENTS_ENV]) env[WORKFLOW_AGENTS_ENV] = String(agents);
  if (Number.isInteger(compactWindow) && compactWindow >= COMPACT_MIN && compactWindow <= COMPACT_MAX && !env[COMPACT_ENV]) {
    env[COMPACT_ENV] = String(compactWindow);
    if (!ownSkillBudget(env)) env[SKILLS_ENV] = String(skillChars(compactWindow));
  }
  if (HELPER_CHOICES.includes(helperModel) && !env[HELPERS_ENV]) env[HELPERS_ENV] = helperModel;
  return hands ? handsEnv(env) : env;
}

// WHAT A HANDS CONVERSATION IS STARTED WITH (0.3.27). A command the hands run inherits Claude Code's environment, and
// whatever is in it can be printed (`env`) and sent on. So a variable named like a secret (look.mjs SECRETISH: a
// token for GitHub, npm or a host that deploys, a database's password) is not handed to a hands conversation at all.
// What Claude Code itself signs in or is set up with stays: its own (ANTHROPIC_*, CLAUDE_*), the sign-in of a cloud
// it was pointed at (and only then), and the counts that only sound like a secret (MAX_THINKING_TOKENS). And Claude
// Code is told to keep even those from the commands it runs (CLAUDE_CODE_SUBPROCESS_ENV_SCRUB:
// code.claude.com/docs/en/env-vars, "What the subprocess environment scrub removes"), so its sign-in stays its own.
// git and gh keep their own sign-in (the keychain, `gh auth login`), and a push or a gh call asks first as ever. Since
// 0.3.31 neither sign-in is reached from inside the hands' sandbox (handsSandbox), so after the yes it fails there:
// pushing is the engine's to do, at its own outward door (next).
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

export function createClaudeAdapter({ sid, cwd, emit, audit, bin, env, tmpDir, configDir, opts = {} }) {
  if (opts.resumeId && !isSessionId(opts.resumeId)) throw new Error('bad session id');
  const sessionId = opts.fork || !opts.resumeId ? randomUUID() : opts.resumeId;
  let mode = toClaude(opts.mode) ? opts.mode : 'ask';
  let model = opts.model || null;
  // (0.3.34) the model chosen for it, as chosen (at its start or by setModel: 'opus', an id, or null for the default),
  // where `model` turns into the name Claude Code gives it at each start: keep going's step-down reads this one
  let chosen = opts.model || null;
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
  // A STOP BEFORE IT HAS BEGUN (0.3.57). Claude Code reads nothing until it has finished starting (its connections,
  // on a busy computer: 13 seconds once), so a stop pressed in a conversation's first seconds went unheard, with
  // "Working" on the screen. What it does with one that waited, measured on 2.1.332: the line before the stop is never
  // run, it ends with one aborted result, and a line sent after the stop runs as it should. So with nothing heard of
  // the turn (`heard`) and the stop not answered in STOP_SAID_MS, the turn is said to be over there and then, and the
  // aborted result it still owes (`owed`) is taken in without a word when it comes.
  const STOP_SAID_MS = 300;
  let heard = false, owed = 0;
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
      if (hostLooks.delete(id)) return;   // (a host ask withdrawn before its card: nothing was shown)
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
    heard = true;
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
    heard = true;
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
    let edited = false;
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
      if (diff) for (const d of diff) if (d.path) { changed.add(d.path); edited = true; }
      const status = b.is_error ? (/denied|rejected|permission/i.test(text) ? 'denied' : 'error') : 'ok';
      emit({
        type: 'tool.result', callId: b.tool_use_id, status, output: capOutput(text), diff,
        exitCode: typeof tur?.exitCode === 'number' ? tur.exitCode : (tur?.interrupted ? 130 : null),
      });
      if (call.kind === 'task') emit({ type: 'subagent.ended', taskId: b.tool_use_id, status: status === 'ok' ? 'completed' : status, summary: text.slice(0, 500) });
    }
    // (0.3.61) only when a step changed one: said after every step, it told the page that a turn which only answered a
    // question had changed files, and was a sixth of a long conversation's file
    if (edited) emit({ type: 'files.changed', paths: [...changed].slice(-50) });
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
    // (0.3.56: a stop is `aborted_streaming` or `aborted_tools`, heard from 2.1.332; the word was looked for alone, so
    // every Esc said "Something went wrong: error_during_execution", and a turn of keep going's was taken for a failure)
    const status = e.is_error ? (/^aborted(_|$)/.test(e.terminal_reason || '') || /interrupt/i.test(e.subtype || '') ? 'interrupted' : 'error') : 'success';
    // (the end of a turn already said to be over: the state is the next line's now. Any other end means nothing is owed.)
    if (owed && status === 'interrupted') { owed--; return; }
    owed = 0;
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

  function onControlRequest(e) {
    const r = e.request || {};
    const id = e.request_id;
    if (r.subtype === 'can_use_tool') {
      const name = r.tool_name;
      const input = r.input || {};
      const call = calls.get(r.tool_use_id) || { name, input, kind: toolKind(name), preview: previewFor(name, input) };
      if (name === ORB_TOOL_ID || SELF_TOOL_IDS.includes(name) || (!opts.hands && (name === EARLIER_TOOL_ID || name === SHOW_TOOL_ID)) || (opts.hands && name === LOOK_TOOL_ID && ownPage(input.url)) || (opts.hands && name === PUSH_TOOL_ID)) {
        // the orb, and its own memory: nothing to ask (and the allow rule above usually means Claude never does)
        // (and the hands' look at a page of the site's own, 0.3.27, by a short address. A look at any other host, or
        // by an address long enough to carry something out with it, gets the card below like any other tool: no
        // allow rule names the look, so in auto mode Claude Code's own review has seen it before it comes here.)
        // (and the hands' push, 0.3.35: the engine asks the person itself, on its own card, with where it goes)
        reply(id, { behavior: 'allow', updatedInput: input });
        return;
      }
      if (opts.hands && name === 'SandboxNetworkAccess') {
        askHost(id, r, input).catch(() => { if (hostLooks.delete(id) || pendingTheirs.delete(id)) reply(id, { behavior: 'deny', message: HOST_UNREAD }); });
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
        const offered = (r.permission_suggestions || []).map((s) => (opts.hands && s && typeof s === 'object' ? { ...s, destination: 'session' } : s));
        // (a host the sandbox asks about, where the person's own settings switch one on: a yes lasts the conversation,
        // and the card is of the network, whatever kind its tool reads as)
        const lasts = name === 'SandboxNetworkAccess' ? 'session' : null;
        pendingTheirs.set(id, { tool: name, input, kind, callId: r.tool_use_id, rules: offered, ...(lasts ? { lasts } : {}) });
        const suggestions = offered.map((s) => ({ label: suggestionLabel(s), scope: s.destination === 'session' ? 'session' : 'always', rule: s }));
        emit({ type: 'permission.request', requestId: id, callId: r.tool_use_id || null, tool: r.display_name || name, kind, title: r.description || toolTitle(name, input), input, preview: call.preview || previewFor(name, input), suggestions, risk: lasts ? 'network' : riskOf(kind), reason: r.decision_reason || null, blockedPath: r.blocked_path || null, ...(lasts ? { lasts } : {}) });
      }
      setState(pendingTheirs.size ? 'waiting' : state);
      return;
    }
    // Anything else the CLI asks the host that the screen does not handle yet is
    // declined at once and said out loud — never left hanging.
    reply(id, r.subtype === 'elicitation' ? { action: 'decline' } : { behavior: 'deny', message: 'Not available from y3kode yet.' });
    emit({ type: 'notice', level: 'info', code: 'unhandled-request', text: `Claude asked for something y3kode cannot show yet (${r.subtype}); it was declined.` });
  }

  // A HOST A COMMAND OF THE HANDS WANTS TO REACH (0.3.31). In their sandbox a command reaches no host that nothing
  // has let it reach, and where the person is asked, Claude Code asks about each new one (`SandboxNetworkAccess`,
  // input { host }: no port, an IPv6 address without brackets; a yes lasts the conversation. Tried, 13 Dec 2026).
  // The card says that in plain words (`lasts: 'session'`) and offers nothing kept beyond it: Claude Code's own offer
  // is a WebFetch rule saved in the person's settings, which is not what was asked.
  // An address on this computer or its own network gets a no and no card: by how it is written (look.mjs
  // checkLookUrl, as the look and the person's browser are held), then by what its name stands for (browser.mjs
  // nearbyName). The deny list in the settings is the lock for this computer itself (handsSandbox); this is the
  // reading for the rest of the person's network, and not a lock: the sandbox asks for the name again by itself.
  const hostLooks = new Set();   // the requests whose host's name is being asked for (no card yet)
  async function askHost(id, r, input) {
    const host = typeof input.host === 'string' ? input.host.trim() : '';
    const callId = r.tool_use_id || null;
    hostLooks.add(id);
    let why = null;
    try {
      // a host as Claude Code names one: an address, or labels joined by dots. Anything else is not guessed at, and
      // so the card never shows words that only look like a host.
      if (host.length > 300 || !(isIP(host) !== 0 || /^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.?$/i.test(host))) why = 'unread';
      else {
        const c = checkLookUrl(`http://${isIP(host) === 6 ? `[${host}]` : host}/`, { refusePorts: opts.hands.ports || [] });
        if (c.error) why = 'address';
        else if (await nearbyName(c.hostname, opts.hands.lookup)) why = 'name';
      }
    } catch { why = 'unread'; }
    if (!hostLooks.delete(id)) return;   // withdrawn, or the conversation stopped, while the name was asked for
    if (why) {
      reply(id, { behavior: 'deny', message: why === 'unread' ? HOST_UNREAD : HOST_NEARBY });
      audit?.write('permission', { sid, tool: 'SandboxNetworkAccess', decision: 'deny', scope: 'once', by: 'engine', why, input: { host: host.slice(0, 300) } });
      return;
    }
    pendingTheirs.set(id, { tool: 'SandboxNetworkAccess', input, kind: 'web', callId, rules: [], lasts: 'session' });
    emit({ type: 'permission.request', requestId: id, callId, tool: 'the network', kind: 'web', title: `Reach ${host}`, input: { host }, preview: { url: host, query: null }, suggestions: [],
      risk: 'network', reason: HOST_LASTS, blockedPath: null, lasts: 'session' });
    setState('waiting');
  }

  function suggestionLabel(s) {
    if (s.type === 'setMode') return `Switch to ${fromClaude(s.mode) || s.mode} for this session`;
    if (s.type === 'addRules') return `Always allow ${(s.rules || []).map((x) => x.toolName + (x.ruleContent ? `(${x.ruleContent})` : '')).join(', ')}`;
    if (s.type === 'addDirectories') return `Allow access to ${(s.directories || []).join(', ')}`;
    return s.type;
  }

  // --- lifecycle ---------------------------------------------------------------
  async function start() {
    // (0.3.31, a hands conversation: asked once more whether this computer and the person's own settings can hold the
    // hands, handsReady. The engine asked before it chose a sign-in, and those settings may have changed since. Asked
    // before anything is written, so a start that is refused leaves nothing behind.)
    if (opts.hands) {
      const why = handsReady({ version: opts.hands.version, env, platform: opts.hands.platform, cwd });
      if (why) throw new Error(why.error);
    }
    // THE HANDS' OWN SETTINGS (0.3.27, a hands conversation only): their rules, and the hook that reads every
    // command as the shell would, for a Claude Code that blocks on a hook that fails (HANDS_HOOK_MIN; an older one
    // is refused before this, engine.mjs handsReady). The hook is a private file beside the settings, in a folder of
    // their own, gone with the session like the rest.
    // (and what to keep when Claude Code makes room by itself, 0.3.29: a file of its own, run as the hands' hook is)
    let compact = null, look = null;
    if (versionAtLeast(opts.version, KEEP_HOOK_MIN)) {
      const keepFile = tempFile(tmpDir, KEEP_HOOK_FILE, KEEP_HOOK_SOURCE);
      files.push(keepFile);
      compact = hookCommand(keepFile.path, { env });
      if (!opts.hands) {
        const lookFile = tempFile(tmpDir, LOOK_HOOK_FILE, LOOK_HOOK_SOURCE);
        files.push(lookFile);
        look = hookCommand(lookFile.path, { env });
      }
    }
    let settings;
    if (opts.hands) {
      // (the engine has checked this Claude Code can be the hands, and the start has, above; never the rules without the hook)
      const hook = tempFile(tmpDir, HOOK_FILE, HANDS_HOOK_SOURCE);
      files.push(hook);
      const path = join(dirname(hook.path), 'settings.json');
      writeFileSync(path, JSON.stringify(denyRules(configDir, { hands: { hook: hookCommand(hook.path, { env, keep: handsKeep(configDir) }), ports: opts.hands.ports || [], addresses: ownAddresses(),
        settings: join(transcriptHome(env), 'settings.json') }, compact })), { mode: 0o600 });
      settings = { path };
    } else {
      settings = tempFile(tmpDir, 'settings.json', JSON.stringify(denyRules(configDir, { compact, look })));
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
      const args = buildArgs({ mode, model, effort, name: opts.name, sessionId, resumeId: opts.resumeId, resumeAt: opts.resumeAt, fork: opts.fork, mcpConfigPath, settingsPath: settings.path, systemAppendPath: systemFile?.path || null, skip, strictMcp: !!opts.hands, noFolderSetup: !!opts.hands });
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
        // the hands' line asks that the folder's own setup be left out (--setting-sources user, 0.3.32: buildArgs,
        // noFolderSetup). A Claude Code that refuses the option is not started again without it (it is not one of the
        // OPTIONAL_FLAGS above): the conversation ends here, and the person is told why in plain words.
        if (!stopping && !heard && opts.hands && flag === '--setting-sources') {
          // (the words do not say to update Claude Code: this is only reached on one that passed the floor the
          // option was tried with, so a Claude Code newer than this y3kode knows is the likelier cause. A reader's find.)
          whyNotUp = 'This Claude Code refused the option that leaves a folder\'s own Claude Code setup out, and the hands are not started without it. It may be a newer Claude Code than this y3kode knows: updating y3kode may help. Kode works as it always has.';
          emit({ type: 'notice', level: 'error', code: 'no-folder-setup', text: whyNotUp });
        }
        // going back needs a Claude Code that can: say what to do, not a crash
        if (!stopping && !heard && flag === '--resume-session-at') {
          whyNotUp = 'This Claude Code cannot go back to an earlier message yet. To update it, run claude update in Terminal, then try again.';
          emit({ type: 'notice', level: 'error', code: 'cannot-go-back', text: whyNotUp });
        }
        finish(stopping ? 'stopped' : code === 0 ? 'exited' : 'crashed', code ?? signal, stopping ? null : stderr.trim().slice(-1000));
      });
    };
    const initialize = () => control({ subtype: 'initialize' }, 20000).then((r) => {
      if (r.ok) fastFrom(r.response);
      if (r.ok && r.response?.models) emit({ type: 'provider.status', provider: 'claude', models: r.response.models.map((m) => ({ id: m.value, label: m.displayName, description: m.description, efforts: m.supportedEffortLevels || [], autoMode: !!m.supportsAutoMode, resolved: m.resolvedModel || '', ...(m.supportsFastMode ? { fast: true } : {}) })), account: r.response.account ? { type: r.response.account.subscriptionType || null } : null,
        // THE SLASH COMMANDS this Claude Code has here — its built-ins, the
        // person's own commands and skills, the project's — for the composer's
        // "/" menu. Names and lines only; sending one is sending its text, as
        // typing it in the terminal is. Internal ones (__…) are left out.
        commands: commandsOf(r.response.commands) });
      if (r.ok && !chosen) sayModel(r.response?.models);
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
    hostLooks.clear();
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
    if (state === 'idle') heard = false;   // (a line sent into a turn at work joins it)
    toldWhileIdle = false;   // this message's turn is the next to start, not one of the CLI's own
    emit({ type: 'turn.started', turnId: turnNo });
    setState('running');
    return write({ type: 'user', message: { role: 'user', content }, parent_tool_use_id: null, ...(human ? { origin: { kind: 'human' } } : {}) }) ? { ok: true } : { ok: false, error: 'The session is not running.' };
  }

  async function interrupt() {
    if (owed && state === 'idle') return { ok: true };   // (stopped already, and Claude Code still to hear of it)
    const turn = turnNo;
    let answered = false;
    const asked = control({ subtype: 'interrupt' }, 60_000).then((r) => { answered = true; audit?.write('session.interrupt', { sid, ok: r.ok }); return r; });
    let t = 0;
    const r = await Promise.race([asked, new Promise((res) => { t = setTimeout(res, heard ? 8000 : STOP_SAID_MS); })]) || { ok: false, error: 'timeout' };
    clearTimeout(t);
    if (!answered && !heard && !ended && turn === turnNo && state === 'running') {
      owed++;
      audit?.write('session.interrupt', { sid, ok: true, early: true });
      emit({ type: 'turn.ended', turnId: turn, status: 'interrupted', error: null });
      setState('idle');
      return { ok: true };
    }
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

  // THE MODEL NOBODY CHOSE (0.3.56). Its list calls the plan's own default "default", whatever the person's settings.json
  // says, and the first turn's start is the first to name the real one: so the bar said Opus 5.5 until the first line
  // had gone, to Fable 5.2 with a million-token window, the dearer of the two. Its settings say it before a line is sent,
  // at no cost. The settings' own name is kept when it is that model's ("fable[1m]" says the window too).
  async function sayModel(list) {
    const g = await control({ subtype: 'get_settings' });
    const on = g.ok ? g.response?.applied?.model : null;
    if (typeof on !== 'string' || !isModel(on) || chosen || turnNo) return;
    const own = g.response?.effective?.model;
    const same = typeof own === 'string' && isModel(own) && (list || []).some((m) => m.value === own && m.resolvedModel === on);
    emit({ type: 'model.is', model: same ? own : on });
  }
  async function setModel(mdl) {
    if (mdl && !isModel(mdl)) return { ok: false, error: 'unknown model' };
    const r = await control({ subtype: 'set_model', model: mdl || 'default' });
    if (r.ok) { model = mdl; chosen = mdl || null; emit({ type: 'model.changed', model: mdl }); }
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
      if ((scope === 'always' || scope === 'session') && p.rules?.length) {
        // (the hands' "always" is this session's: their rules were made so when they were offered)
        response.updatedPermissions = scope === 'session' || opts.hands ? p.rules.map((r) => ({ ...r, destination: 'session' })) : p.rules;
      }
    } else {
      response = { behavior: 'deny', message: message || 'The person declined this.' };
    }
    reply(requestId, response);
    // what the yes really lasts, for the page and the record: the hands' "always" is this conversation's; a yes to a
    // host lasts the conversation whatever the button said (Claude Code's sandbox keeps it so), unless it is kode's
    // "always" with the rule Claude Code offered, which is saved as it always was
    const saved = !opts.hands && scope === 'always' && !!p.rules?.length;
    const kept = opts.hands && scope === 'always' ? 'session' : decision === 'allow' && p.lasts === 'session' && !saved ? 'session' : scope || 'once';
    emit({ type: 'permission.resolved', requestId, decision: decision === 'allow' ? 'allow' : 'deny', scope: kept, by: 'user' });
    audit?.write('permission', { sid, tool: p.tool, decision, scope: kept, input: p.input });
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
    get background() { return bgCalls.size; },   // (0.3.52) commands and helpers still working in the background: the computer stays awake for them
    currentModel: () => model,   // the model it is on, as Claude Code last named it (its start's resolved name, or as set)
    chosenModel: () => chosen,   // (0.3.34) the model chosen for it, as chosen (null: the default): keep going's step-down
  };
}

// The names every adapter module exports, for the engine.
export { createClaudeAdapter as createAdapter, claudeEnv as envFor };
