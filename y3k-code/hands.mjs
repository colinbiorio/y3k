// THE HANDS ASK BEFORE ANYTHING GOES LIVE (0.3.27). Colin, 6 Dec 2026: "... with anything that changes the live site
// or pushes code needing the user's okay first." A hands conversation (engine.mjs: the presence's own, reached for
// from its room) runs Claude Code with permissions of its own (adapters/claude.mjs denyRules { hands }):
//   - ask rules for pushing, merging, publishing and deploying, in the spellings Claude Code usually writes
//     (HANDS_ASK). An ask rule prompts in every mode, auto included, and on any part of a compound command;
//   - deny rules for reading .env files and for the founder's screenshot scripts (HANDS_DENY);
//   - and, because a Bash rule matches the words as written and not the program (`git -C . push`, `sh -c '...'`,
//     `/usr/bin/git push` slip past it: code.claude.com/docs/en/permissions), a PreToolUse hook on every Bash,
//     PowerShell and Monitor command (Monitor runs a shell command under Bash's rules) that reads it as the shell
//     would (handsVerdict) and answers Claude Code's own way: `ask`, with the reason the person reads on the card,
//     or `deny`, with the reason Claude reads. A hook that cannot run blocks the command (onFailure "block"), so a
//     missing node never lets a push through, and the hands' settings keep hooks on (disableAllHooks false), so a
//     folder's own settings cannot switch it off.
// The hook is a small script of its own (HANDS_HOOK_SOURCE), written beside the session's settings in a private
// folder and gone with the session, run by this engine's own node with no shell between (exec form, `args`).
//
// What it reads: the shell's words (quotes, escapes, $'...'), every part of a compound command, what runs inside
// $( ), backticks, <( ), if/while/for bodies, sh -c and eval lines, env -S strings, aliases being made, find -exec,
// a command inside another language's string, and git, gh, npm and the deployers by their own options. What it
// cannot read it asks about: a shell reading its input (echo ... | sh, sh <<EOF), an encoded PowerShell command, a
// program named by a variable with a word that pushes, xargs supplying the part that matters.
// Paths are read as the shell would find them (~ and ~user, $HOME, '.', '..', repeated slashes, a cd before them, and
// the folder the command runs in), and a recursive reader (grep -r, rg, find, tar, zip -r, cp -r) aimed at a folder
// that holds a kept one is kept out too. And behind all of that, A COARSE BACKSTOP (8 Dec 2026) that fails closed: the
// raw text is judged as well, and any pushing, merging, publishing or deploying word-pair in it (git push, git-push,
// gh pr merge, npm publish, ship.mjs, vercel --prod, ...), inside quotes or another language's string included, asks.
// A false alarm costs one card; a miss changes the live site.
// WHAT IT IS NOT: a boundary against deliberate evasion. It covers ordinary spellings. A script file run by name, a
// renamed program, or a variable holding the words can still get past it and push with the person's own sign-in;
// branch protection on the main branch is the only lock that holds.

import { resolveBin } from './proc.mjs';
import { LOOK_TOOL_ID } from './orb.mjs';
import { isPrivateV4, isPrivateAddr, embeddedV4, NEARBY } from './look.mjs';

// onFailure: "block" came with Claude Code 2.1.295 (and exec form, `args`, with 2.1.139): an older one is not given
// the hands at all (adapters/claude.mjs handsReady), since its rules alone would miss the unusual spellings
export const HANDS_HOOK_MIN = '2.1.295';
export const HOOK_FILE = 'hands-hook.mjs';
export const HOOK_TIMEOUT_S = 15;

// THE SANDBOX (0.3.31). Every command the hands run is run inside Claude Code's own sandbox (adapters/claude.mjs
// handsSandbox): it writes only in the folder it works in, and it reaches the network only through the sandbox's own
// proxy. The hook above reads a command's words; the sandbox holds whatever the words did not say.
// Tried for real with Claude Code 2.1.332 on a Mac (the seatbelt), fourteen rounds: an older one, or another system,
// is not given the hands at all (handsReady), since what holds there has not been tried.
export const HANDS_SANDBOX_MIN = '2.1.332';
export const HANDS_SANDBOX_PLATFORMS = ['darwin'];
// This computer by its own names: never reached by a command of the hands, whatever the port. (The engine's own
// ports are shut by number beside these, whatever the name: that is the lock. These keep the computer's other doors
// shut too: a database, a dev server, another program's page.) '::' is the address that means "any of mine".
export const HANDS_SANDBOX_NEARBY = ['localhost', '*.localhost', '127.0.0.1', '0.0.0.0', '::1', '::'];

export const HANDS_ASK = [
  'Bash(git push *)', 'Bash(git * push)', 'Bash(git * push *)',
  'Bash(gh pr merge *)', 'Bash(gh pr create *)', 'Bash(gh api *)', 'Bash(gh release *)', 'Bash(gh workflow run *)',
  'Bash(npm publish *)', 'Bash(npm run ship *)', 'Bash(node *ship.mjs*)', 'Bash(render *)',
];
// (0.3.31: and Claude Code's own settings files, in the folder or anywhere, are not the hands' to change: they are
// what holds the sandbox, and Claude Code reads a change to one while a conversation runs. The person's own file,
// wherever it is kept, is added beside these: adapters/claude.mjs denyRules, `hands.settings`.)
// And the parts of a folder's .claude/ that tell Claude Code what to run: a skill, an agent or a command can carry
// hooks and tools of its own, and a hook's script is run outside the sandbox. Not all of .claude/: Claude Code keeps
// its worktrees there. (Tried with the real Claude Code, 13 Dec: neither the file tools nor a command writes there,
// and nothing is asked; a command still writes elsewhere in .claude/. A link does not get round it, nor a folder
// moved into place as .claude/hooks, nor moving the folder's whole .claude away; a folder moved into place as a
// subfolder's .claude does. Rules on paths, not a lock. scripts/hands-trial.mjs, its fourth part; HANDS.md.)
export const HANDS_CONFIG_DIRS = ['skills', 'agents', 'commands', 'hooks'];
export const HANDS_DENY = ['Read(**/.env)', 'Read(**/.env.*)', 'Read(//**/.env)', 'Read(//**/.env.*)', 'Bash(*kode-shot*)', 'Bash(*room-shot*)',
  'Edit(**/.claude/settings.json)', 'Edit(**/.claude/settings.local.json)', 'Edit(//**/.claude/settings.json)', 'Edit(//**/.claude/settings.local.json)',
  ...HANDS_CONFIG_DIRS.flatMap((d) => [`Edit(**/.claude/${d}/**)`, `Edit(//**/.claude/${d}/**)`])];
// The folders and files under the home folder that hold keys and sign-ins: never read or changed by the hands (by
// their file tools, adapters/claude.mjs denyRules; by a command that names one, handsVerdict's `keep`). Kode's own
// list (the first six) is unchanged; the hands add GitHub's CLI sign-in and the files tokens are kept in.
export const HANDS_KEEP_DIRS = ['.ssh', '.aws', '.gnupg', '.config/gcloud', '.kube', '.docker', '.config/gh'];
export const HANDS_KEEP_FILES = ['.netrc', '.git-credentials', '.npmrc', '.pypirc'];

// WHAT GOES OUT WITH AN ADDRESS (8 Dec 2026). WebFetch and the look open an address the hands wrote, and an address
// can carry what the presence knows (its memory, a file it read) to whoever owns the page: in its path, its query, its
// fragment, or a long made-up host name. So only the site's own pages are fetched or looked at with no card
// (adapters/claude.mjs denyRules, ownPage); any other host meets the person's mode (a card, or auto mode's own
// review); and an address long enough to carry more than a page's name asks in every mode, the site's own included
// (webVerdict, run by the same hook on these two tools).
export const HANDS_WEB_TOOLS = ['WebFetch', LOOK_TOOL_ID];
// THE HARNESS'S OWN WAYS OUT (8 Dec 2026): tools Claude Code may have that send something beyond this conversation (a
// remote run, a message to another session or project, a notification). Where they exist by these names, the hands
// ask first (the hook answers 'ask' for each); where they do not, the matcher matches nothing.
// (0.3.31: DesignSync too, which reads and changes the person's design projects on claude.ai through their own
// sign-in there. It is on offer to a conversation started as the hands' are; asking was not tried with it for real.)
export const HANDS_OUTWARD_TOOLS = ['RemoteTrigger', 'SendMessage', 'SendToProject', 'PushNotification', 'DesignSync'];
const OUTWARD_REASON = 'This reaches beyond this conversation (a message, a notification, a run somewhere else, or your design projects on claude.ai). Your presence\'s hands ask you first.';
export const WEB_ADDRESS_MAX = 160;   // its path, query and fragment together (a GitHub link to a line of a commit is about 140)
export const WEB_HOST_MAX = 80;       // its host name (a real one is seldom past 40)

// "2.1.332" is at least "2.1.295"; anything unreadable is not.
export function versionAtLeast(version, min) {
  const a = String(version || '').split('.').map((x) => parseInt(x, 10));
  const b = String(min).split('.').map((x) => parseInt(x, 10));
  if (!a.length || a.some((x) => Number.isNaN(x))) return false;
  for (let i = 0; i < b.length; i++) {
    const x = a[i] || 0;
    if (x !== b[i]) return x > b[i];
  }
  return true;
}

// One Bash, PowerShell or Monitor command → { decision: 'deny' | 'ask', reason } | null (nothing to say: Claude Code's
// own rules and the person's mode decide). Written to stand alone: the hook script carries this very function, as text.
// `keep` ({ home, paths: [absolute paths] }): the folders and files that hold keys, sign-ins and y3kode's own settings,
// and the programs y3kode runs for the look (adapters/claude.mjs handsKeep): a command that names one, however the
// path is written (~, $HOME, a glob), is never run by the hands.
// `cwd`: the folder the command runs in (the hook's input says it), so a relative path is read where it lands.
export function handsVerdict(command, keep = null, cwd = null) {
  const text = String(command || '');
  const base = (t) => String(t).replace(/^.*[\\/]/, '').toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');
  const say = {
    env: 'A .env file holds keys and passwords, so the hands leave it to the person. Ask them if something in it is needed.',
    shot: 'kode-shot and room-shot sign in to the site as its founder, so the hands leave them to the person.',
    keys: 'This reaches a folder or file that holds keys, sign-ins, or y3kode\'s own settings and programs, so the hands leave it to the person. Ask them if something there is needed.',
    creds: 'This reads a saved sign-in or password, so the hands leave it to the person.',
    push: 'This pushes code. Your presence\'s hands ask you before anything leaves this computer.',
    merge: 'This merges on GitHub, which can change the live site. Your presence\'s hands ask you first.',
    github: 'This changes something on GitHub. Your presence\'s hands ask you first.',
    publish: 'This publishes a package for everyone. Your presence\'s hands ask you first.',
    deploy: 'This deploys, which changes the live site. Your presence\'s hands ask you first.',
    unread: 'This runs something that cannot be read before it runs (a shell reading its input, an encoded command, or a program named by a variable), so your presence\'s hands ask you first.',
    secrets: 'This searches a whole folder for words like a key or a password, which a .env file there would answer. Your presence\'s hands ask you first.',
    maybe: 'This may push, merge, publish or deploy, so your presence\'s hands ask you first.',
  };
  // every word of it, quotes and escapes taken away, for what is never done
  const words = text.replace(/["'`\\]/g, ' ').split(/[\s;&|()<>{}=,:[\]]+/).filter(Boolean);
  if (words.some((w) => /^\.env($|[.*?[])/i.test(base(w)))) return { decision: 'deny', reason: say.env };
  // (and the words as the shell takes them, below: .e''nv, .e\nv, $'\x2eenv', and a glob such as .en* or .[e]nv)
  if (/kode-shot|room-shot/i.test(text)) return { decision: 'deny', reason: say.shot };

  const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'fish', 'pwsh', 'powershell', 'cmd']);
  const WRAP = new Set(['sudo', 'doas', 'env', 'command', 'builtin', 'exec', 'nohup', 'time', 'timeout', 'nice', 'ionice', 'stdbuf', 'xargs',
    'eval', 'watch', 'caffeinate', 'chronic', 'unbuffer', 'npx', 'bunx', 'pnpx', 'noglob', 'setsid', 'flock', 'xcrun', 'arch', 'script', 'parallel', 'gtimeout',
    ...SHELLS]);
  // the shell's own words that come before a command (if git push; then ...; while ! git push; do ...)
  const RESERVED = new Set(['!', 'if', 'then', 'elif', 'else', 'do', 'while', 'until', 'coproc', 'fi', 'done', 'esac']);
  // a wrapper's options that take the next word as their value
  const VALUED = { sudo: ['-u', '-g', '-C', '-D', '-h', '-p', '-r', '-t', '-U', '--user', '--group'], doas: ['-u', '-C'], env: ['-u', '-C', '--unset', '--chdir'],
    nice: ['-n', '--adjustment'], ionice: ['-c', '-n', '-p'], timeout: ['-k', '-s', '--kill-after', '--signal'], xargs: ['-n', '-L', '-P', '-d', '-E', '-s', '-a'],
    watch: ['-n', '--interval'], caffeinate: ['-t', '-w'], flock: ['-w', '-E', '--timeout', '--conflict-exit-code'], exec: ['-a'], stdbuf: ['-i', '-o', '-e'],
    gtimeout: ['-k', '-s', '--kill-after', '--signal'], xcrun: ['--sdk', '--toolchain', '-sdk', '-toolchain'], arch: ['-arch', '-e'], script: ['-t', '-T', '-F', '-I', '-O', '-B', '-E', '-m'],
    npx: ['-p', '--package', '-c', '--call'], bunx: ['-p', '--package'], pnpx: [] };
  const DEPLOYERS = { render: null, vercel: null, surge: null, netlify: ['deploy'], fly: ['deploy'], flyctl: ['deploy'], firebase: ['deploy'], wrangler: ['deploy', 'publish'] };
  // publishing a package or an image, in the other places it is done
  const PUBLISHERS = { np: null, 'release-it': null, 'semantic-release': null, lerna: ['publish'], changeset: ['publish'], changesets: ['publish'], vsce: ['publish'], ovsx: ['publish'],
    cargo: ['publish'], twine: ['upload'], gem: ['push'], poetry: ['publish'], docker: ['push'], podman: ['push'] };
  const SCRIPT = /^(ship|deploy|release|publish)([:._-].*)?$/i;
  const SCRIPT_FILE = /^(ship|deploy|release|publish)$/i;   // a script run by name, its extension aside (./deploy.sh)
  const stem = (t) => base(t).replace(/\.(sh|bash|zsh|mjs|cjs|js|ts|py|rb|pl)$/, '');
  // the programs the plainer reading starts a command at, wherever it finds them: those that need a word of their own to
  // push or deploy (a bare `render` or `vercel` in a sentence is not a command; the backstop reads those with --prod)
  const KNOWN = new Set(['git', 'hub', 'gh', 'npm', 'pnpm', 'yarn', 'bun', 'npx', 'node', 'curl', 'wget', 'make', 'just', 'task',
    ...[DEPLOYERS, PUBLISHERS].flatMap((t) => Object.keys(t).filter((k) => t[k]))]);
  const PM_VALUED = ['--prefix', '-C', '--dir', '--cwd', '--workspace', '-w', '--filter', '-F'];
  const PUSHISH = /^(push|merge|publish|deploy|release|ship|send-pack)$/i;
  const XARGS_IN = '__y3k_xargs_input__';
  const options = (list, i, valued) => { while (i < list.length && list[i].startsWith('-')) i += valued.includes(list[i]) ? 2 : 1; return i; };
  const ask = (reason) => ({ decision: 'ask', reason });
  const deny = (reason) => ({ decision: 'deny', reason });
  // a line that is one expansion and nothing else (bash -c "$CMD", eval "$(printf ...)"): what it runs is made at run time
  const wholeExpansion = (x) => /^\s*"?(\$\([\s\S]*\)|\$\{[^}]*\}|\$[A-Za-z_]\w*|`[\s\S]*`)"?\s*$/.test(String(x || ''));
  const expansion = (x) => /^\$|^`|\$\(|`/.test(String(x || '')) || String(x || '').includes(XARGS_IN);
  const stronger = (a, b) => (!a ? b : !b ? a : (b.decision === 'deny' && a.decision !== 'deny') ? b : a);
  let found = null;
  const take = (v) => { found = stronger(found, v); };

  // A PATH THE HANDS NEVER REACH (keep): ~, $HOME and ${HOME} read as the home folder; a glob in a part of the path
  // matches what it could stand for; a path inside one of the kept ones, or the kept one itself, is refused
  const home = keep && typeof keep.home === 'string' ? keep.home.replace(/[\\/]+$/, '') : null;
  const kept = keep && Array.isArray(keep.paths) ? keep.paths.filter((p) => typeof p === 'string' && p).map((p) => p.replace(/\\/g, '/').replace(/\/+$/, '').split('/')) : [];
  const globPart = (g, part) => {
    if (!/[*?[]/.test(g)) return g.toLowerCase() === part.toLowerCase();
    let re = '^';
    for (let k = 0; k < g.length; k++) {
      const ch = g[k];
      if (ch === '*') re += '.*';
      else if (ch === '?') re += '.';
      else if (ch === '[') { const e = g.indexOf(']', k + 1); if (e > k) { re += '[' + g.slice(k + 1, e).replace(/^!/, '^').replace(/\\/g, '\\\\') + ']'; k = e; } else re += '\\['; }
      else re += ch.replace(/[.+^${}()|\\\]]/g, '\\$&');
    }
    try { return new RegExp(re + '$', 'i').test(part); } catch { return true; }
  };
  // where the command stands: the folder it runs in, then wherever a cd took it (null: not known)
  let here = typeof cwd === 'string' && cwd ? cwd.replace(/\\/g, '/') : null;
  // a word as the path it names: ~, ~user and $HOME read; '.', '..' and repeated slashes taken out; a relative one read
  // where the command stands (null when that is not known, or the word is not a path)
  const pathOf = (w) => {
    let q = String(w).replace(/\\/g, '/');
    if (!q || /^[a-z][a-z0-9+.-]*:\/\//i.test(q)) return null;
    if (home) {
      q = q.replace(/^~(?=\/|$)/, home).replace(/^\$\{?HOME\}?(?=\/|$)/, home);
      q = q.replace(/^~([A-Za-z0-9._-]+)(?=\/|$)/, (m, u) => home.replace(/\/[^/]*$/, '') + '/' + u);
    }
    const drive = /^[a-z]:\//i.test(q);
    if (!q.startsWith('/') && !drive) { if (!here || q.startsWith('-') || q.startsWith('~') || q.startsWith('$')) return null; q = here.replace(/\/+$/, '') + '/' + q; }
    const out = [];
    for (const seg of q.split('/')) {
      if (seg === '' || seg === '.') continue;
      if (seg === '..') { out.pop(); continue; }
      out.push(seg);
    }
    return (drive ? '' : '/') + out.join('/');
  };
  // a kept path inside this one (a recursive reader aimed here reads it too)
  const holdsKept = (p) => {
    if (!p) return false;
    const segs = p === '/' ? [''] : p.split('/');
    return kept.some((k) => k.length > segs.length && segs.every((x, n) => globPart(x, k[n])));
  };
  const reaches = (w) => {
    if (!kept.length) return false;
    const p = String(w).replace(/\\/g, '/');
    const eq = p.indexOf('=');
    const parts = eq > 0 && /^-{0,2}[\w.-]+=/.test(p) ? [p, p.slice(eq + 1)] : [p];   // --file=~/.ssh/id: the value too
    for (const raw of parts) {
      const q = pathOf(raw);
      if (!q) continue;
      const segs = q.split('/');
      for (const k of kept) {
        if (segs.length < k.length) continue;
        let all = true;
        for (let n = 0; n < k.length && all; n++) all = segs[n] === '**' ? true : globPart(segs[n], k[n]);
        if (all) return true;
      }
    }
    return false;
  };

  // THE SHELL'S OWN READING: words as the shell takes them (quotes, escapes, $'...'), a command ending at ; & | ( ) or
  // a newline, what runs inside $( ), backticks or <( ) read as commands of their own, and a redirection's target kept
  // apart from the command's words (so `sh < file` and `sh <<EOF` are a shell reading its input, not a script)
  const closing = (s, at) => { let n = 0; for (let k = at; k < s.length; k++) { if (s[k] === '(') n++; else if (s[k] === ')' && --n === 0) return k; } return s.length; };
  const ansiC = (body) => body.replace(/\\(x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{1,4}|U[0-9a-fA-F]{1,8}|[0-7]{1,3}|.)/g, (m, e) => {
    if (/^x/.test(e)) return String.fromCharCode(parseInt(e.slice(1), 16));
    if (/^[uU]/.test(e)) { try { return String.fromCodePoint(parseInt(e.slice(1), 16)); } catch { return ''; } }
    if (/^[0-7]/.test(e)) return String.fromCharCode(parseInt(e, 8));
    return ({ n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', v: '\v' })[e] ?? e;
  });
  function commands(s, depth) {
    const out = [];
    let list = [], cur = '', has = false, i = 0, redirect = false;
    const word = () => { if (has) { if (redirect) redirect = false; else list.push(cur); } cur = ''; has = false; };
    const end = () => { word(); redirect = false; if (list.length) out.push(list); list = []; };
    const inner = (from, to) => { if (depth < 4) out.push(...commands(s.slice(from, to), depth + 1)); };
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') { if (i + 1 < s.length && s[i + 1] !== '\n') { cur += s[i + 1]; has = true; } i += 2; continue; }
      if (c === '$' && s[i + 1] === "'") { const k = s.indexOf("'", i + 2); const e = k < 0 ? s.length : k; cur += ansiC(s.slice(i + 2, e)); has = true; i = e + 1; continue; }
      if (c === "'") { const k = s.indexOf("'", i + 1); const e = k < 0 ? s.length : k; cur += s.slice(i + 1, e); has = true; i = e + 1; continue; }
      if (c === '"') {
        i++; has = true;
        while (i < s.length && s[i] !== '"') {
          if (s[i] === '\\' && i + 1 < s.length && '$`"\\\n'.includes(s[i + 1])) { cur += s[i + 1]; i += 2; continue; }
          if (s[i] === '$' && s[i + 1] === '(') { const k = closing(s, i + 1); inner(i + 2, k); cur += s.slice(i, k + 1); i = k + 1; continue; }
          if (s[i] === '`') { const k = s.indexOf('`', i + 1); const e = k < 0 ? s.length : k; inner(i + 1, e); cur += '`'; i = e + 1; continue; }
          cur += s[i]; i++;
        }
        i++; continue;
      }
      if (c === '$' && s[i + 1] === '{') { const k = s.indexOf('}', i + 2); const e = k < 0 ? s.length : k; cur += s.slice(i, e + 1); has = true; i = e + 1; continue; }
      if (c === '$' && s[i + 1] === '(') { const k = closing(s, i + 1); inner(i + 2, k); cur += s.slice(i, k + 1); has = true; i = k + 1; continue; }
      if (c === '`') { const k = s.indexOf('`', i + 1); const e = k < 0 ? s.length : k; inner(i + 1, e); cur += '`'; has = true; i = e + 1; continue; }
      if ((c === '<' || c === '>') && s[i + 1] === '(') { word(); const k = closing(s, i + 1); inner(i + 2, k); i = k + 1; continue; }   // <( ) >( ): what runs there, read; the word it stands for is a file
      if (c === '<' || c === '>') {
        if (has && /^\d+$/.test(cur)) { cur = ''; has = false; } else word();   // 2>&1: the 2 is the shell's, not the command's
        while (s[i] === '<' || s[i] === '>') i++;
        if (s[i] === '&' || s[i] === '|') i++;   // >& <& >|
        redirect = true; continue;
      }
      // { cmd; } is a group, a word of its own; {} and {a,b} are words (find -exec ... {}, xargs -I{})
      if ((c === '{' || c === '}') && !has && (c === '}' || i + 1 >= s.length || /\s/.test(s[i + 1]))) { end(); i++; continue; }
      if (/[;&|\n()]/.test(c)) { end(); i++; continue; }
      if (/\s/.test(c)) { word(); i++; continue; }
      cur += c; has = true; i++;
    }
    end();
    return out;
  }

  // a shell's -c line, with the words after it as $0, $1, ... (bash -c 'git "$@"' _ push)
  const withParams = (line, params) => line.replace(/"?\$(?:\{([@*]|\d+)\}|([@*]|\d+))"?/g, (m, a, b) => {
    const k = a ?? b;
    return k === '@' || k === '*' ? params.slice(1).join(' ') : (params[Number(k)] ?? '');
  });
  const lineVerdict = (line, depth, ctx) => {
    if (depth >= 4) return ask(say.unread);
    let v = null;
    for (const sub of commands(line, depth + 1)) v = stronger(v, judgeAll(sub, depth + 1, ctx));
    return v;
  };

  // one simple command (its words) → a verdict, or null; a shell's -c line, eval's words, env -S's string, an alias's
  // value and find's -exec are read too
  function judge(list, depth, ctx = {}) {
    let i = 0;
    let xargs = !!ctx.xargs, rep = ctx.rep || null;
    for (const w of list) if (reaches(w)) return deny(say.keys);
    for (;;) {
      if (i >= list.length) return null;
      if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(list[i])) { i++; continue; }   // FOO=bar git push
      if (RESERVED.has(list[i])) { i++; continue; }
      const w = base(list[i]);
      if (!WRAP.has(w)) break;
      if (SHELLS.has(w) || w === 'eval') {
        // sh -c 'git push', pwsh -Command "...", cmd /c ..., eval git push: the line it runs, read as a command line.
        // A shell with no line and no script reads its input (echo 'git push' | sh, sh <<EOF, bash -s): unreadable, so asked.
        if (w === 'eval') return wholeExpansion(list.slice(i + 1).join(' ')) ? ask(say.unread) : lineVerdict(list.slice(i + 1).join(' '), depth, ctx);
        const ps = w === 'pwsh' || w === 'powershell';
        const isOpt = (x) => (w === 'cmd' ? /^\//.test(x) : ps ? /^[-/]/.test(x) : /^[-+]/.test(x));
        const CMDFLAG = w === 'cmd' ? /^\/[ckr]$/i : ps ? /^[-/](c|com\w*)$/i : /^(-\w*c|--command)$/;
        let j = i + 1, stdin = false, info = false;
        while (j < list.length && isOpt(list[j]) && !CMDFLAG.test(list[j])) {
          const x = list[j];
          if (ps && /^[-/](e|ec|en|enc\w*)$/i.test(x)) return ask(say.unread);   // -EncodedCommand: unreadable
          if (ps && /^[-/](f|file)$/i.test(x)) { if (list[j + 1] === '-') return ask(say.unread); return null; }   // a script file
          if (x === '-' || x === '--') { if (x === '-') stdin = true; j++; break; }
          if (/^-\w*s\w*$/.test(x) && !ps && w !== 'cmd') stdin = true;   // bash -s: commands from its input
          if (/^--?(version|help)$/i.test(x)) info = true;
          j += (/^[-+]o$/.test(x) || /^--(rcfile|init-file)$/.test(x) || (ps && /^[-/](executionpolicy|ep|workingdirectory|wd|configurationname|settingsfile|outputformat|of|inputformat|if)$/i.test(x))) ? 2 : 1;
        }
        if (CMDFLAG.test(list[j] || '')) {
          if (j + 1 >= list.length) return ask(say.unread);   // its line comes from elsewhere (xargs sh -c)
          let line = w === 'cmd' || ps ? list.slice(j + 1).join(' ') : withParams(list[j + 1], list.slice(j + 2));
          if (wholeExpansion(line)) return ask(say.unread);
          if (rep) line = line.split(rep).join(XARGS_IN);
          return lineVerdict(line, depth, ctx);
        }
        if (info) return null;
        if (stdin || j >= list.length) return ask(say.unread);
        if (wholeExpansion(list[j])) return ask(say.unread);
        return SCRIPT_FILE.test(stem(list[j])) ? ask(say.deploy) : null;   // a script file: what it holds is not read here, but its name is
      }
      if (w === 'env') {
        // env -S 'git push' (and --split-string): its string is a command line, the words after it added to it
        let k = i + 1, split = null;
        while (k < list.length) {
          const x = list[k];
          if (x === '--') { k++; break; }
          if (!x.startsWith('-') || x === '-') break;
          let m;
          if ((m = /^--split-string(?:=([\s\S]*))?$/.exec(x))) { split = m[1] != null ? m[1] : (list[k + 1] ?? ''); k += m[1] != null ? 1 : 2; break; }
          if (!x.startsWith('--') && (m = /^-[A-Za-z0-9]*S([\s\S]*)$/.exec(x))) { split = m[1] ? m[1] : (list[k + 1] ?? ''); k += m[1] ? 1 : 2; break; }
          k += VALUED.env.includes(x) ? 2 : 1;
        }
        if (split != null) { list = [...commands(split, depth + 1).flat(), ...list.slice(k)]; i = 0; continue; }
        i = k; continue;
      }
      if (w === 'xargs') {
        // xargs runs the command with words of its input added: a program with nothing to do of its own
        // (echo push | xargs git) or a line built around its input (xargs -I{} sh -c '{}') cannot be read
        xargs = true;
        let k = i + 1;
        while (k < list.length && list[k].startsWith('-')) {
          const x = list[k];
          let m;
          if ((m = /^(?:-I|-J|--replace=?)(.*)$/.exec(x))) { rep = m[1] || (x === '--replace' ? '{}' : list[k + 1]); k += m[1] || x === '--replace' ? 1 : 2; continue; }
          if (x === '-i' || /^-i./.test(x)) { rep = x.slice(2) || '{}'; k++; continue; }
          k += VALUED.xargs.includes(x) ? 2 : 1;
        }
        i = k;
        ctx = { ...ctx, xargs, rep };
        if (rep) list = [...list.slice(0, i), ...list.slice(i).map((x) => x.split(rep).join(XARGS_IN))];
        continue;
      }
      // script -c 'line' and flock -c 'line' run a line (Linux's); npx -c too
      if (['script', 'flock', 'npx'].includes(w)) {
        const c = list.slice(i + 1).findIndex((x) => x === '-c' || x === '--command' || x === '--call');
        if (c >= 0) return list[i + 2 + c] == null ? ask(say.unread) : lineVerdict(list[i + 2 + c], depth, ctx);
      }
      i = options(list, i + 1, VALUED[w] || []);
      if ((w === 'timeout' || w === 'gtimeout') && i < list.length && /^\d/.test(list[i])) i++;   // its duration
      if ((w === 'flock' || w === 'script') && i < list.length) i++;   // the lock file, the typescript file: not the program
    }
    const prog = base(list[i]);
    const rest = list.slice(i + 1);
    // git's own programs by their own names (git-push, "$(git --exec-path)"/git-push), whatever names the folder
    if (/^git-(push|send-pack|http-push)$/.test(prog)) return ask(say.push);
    if (prog === 'cd' || prog === 'pushd') {
      const to = rest.find((x) => !x.startsWith('-'));
      here = to == null ? home : expansion(to) || to === '-' ? null : pathOf(to);
      return null;
    }
    // a program named by a variable or built at run time ($g push, "$(which git)" push): it cannot be read, so a
    // command that pushes, merges, publishes or deploys by its words is asked about
    if (expansion(list[i])) return (xargs && list[i].includes(XARGS_IN)) || rest.some((x) => PUSHISH.test(x)) ? ask(say.unread) : null;
    if (prog === 'alias') {
      let v = null;
      for (const a of rest) { const e = a.indexOf('='); if (e > 0) v = stronger(v, lineVerdict(a.slice(e + 1), depth, ctx)); }
      return v;
    }
    if ((prog === 'source' || prog === '.') && !rest.some((x) => !x.startsWith('-'))) return ask(say.unread);   // . <(...): its input
    // A RECURSIVE READER aimed at a folder that holds a kept one reads that too (find ~, grep -r ... ~, tar cz ~/.config);
    // and a search across a folder for words like a key asks (a .env there would answer it)
    {
      const flags = rest.filter((x) => x.startsWith('-'));
      const pos = rest.filter((x) => !x.startsWith('-'));
      const grep = ['grep', 'egrep', 'fgrep', 'zgrep'].includes(prog) && flags.some((x) => /^-[A-Za-z]*[rR]/.test(x) || x === '--recursive' || x === '--dereference-recursive');
      const searcher = ['rg', 'ag', 'ack', 'ripgrep'].includes(prog);
      const copier = ['cp', 'rsync', 'scp', 'zip', 'ditto'].includes(prog) && (prog === 'ditto' || flags.some((x) => /^-[A-Za-z]*[rRa]/.test(x) || x === '--recursive' || x === '--archive'));
      let paths = null;
      if (grep || searcher) {
        const given = flags.some((x) => /^-[A-Za-z]*[ef]$/.test(x) || /^--(regexp|file)(=|$)/.test(x));
        const pattern = given ? null : pos[0];
        if ((pattern && /(KEY|TOKEN|SECRET|PASSW|PRIVATE|CREDENTIAL)/i.test(pattern)) || (given && rest.some((x) => /(KEY|TOKEN|SECRET|PASSW|PRIVATE|CREDENTIAL)/i.test(x)))) take(ask(say.secrets));
        paths = given ? pos : pos.slice(1);
        if (!paths.length) paths = ['.'];
      } else if (prog === 'find') {
        paths = [];
        for (const x of rest) { if (x.startsWith('-') || x === '(' || x === '!') break; paths.push(x); }
        if (!paths.length) paths = ['.'];
      } else if (prog === 'tar' || prog === 'bsdtar' || prog === 'gtar' || copier || (['du', 'ls'].includes(prog) ? false : false)) {
        paths = pos;
      }
      if (paths && paths.some((x) => holdsKept(pathOf(x)))) return deny(say.keys);
    }
    if (prog === 'git' || prog === 'hub') {
      // git's own options before the subcommand: -C <dir>, -c <name=value>, --git-dir <dir>, ...
      let j = 0;
      while (j < rest.length && rest[j].startsWith('-')) {
        if (rest[j] === '-c' && /^alias\.[^=]*=.*(\bpush\b|send-pack)/i.test(rest[j + 1] || '')) return ask(say.push);
        j += ['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env', '--exec-path'].includes(rest[j]) ? 2 : 1;
      }
      const sub = (rest[j] || '').toLowerCase();
      if (!sub) return xargs ? ask(say.unread) : null;
      if (expansion(rest[j])) return ask(say.unread);
      if (sub === 'push' || sub === 'send-pack' || ((sub === 'subtree' || sub === 'lfs') && rest.slice(j + 1).some((x) => x.toLowerCase() === 'push'))) return ask(say.push);
      // a git alias made to push (git config alias.ship push), and git's own saved sign-ins
      if (sub === 'config' && rest.slice(j + 1).some((x) => /^alias\./i.test(x)) && rest.slice(j + 1).some((x) => /(\bpush\b|send-pack)/i.test(x))) return ask(say.push);
      if (sub === 'credential' && ['fill', 'get'].includes((rest[j + 1] || '').toLowerCase())) return deny(say.creds);
      if (/^credential-/.test(sub) && rest.slice(j + 1).some((x) => x.toLowerCase() === 'get')) return deny(say.creds);
      return null;
    }
    if (prog === 'make' || prog === 'gmake' || prog === 'just' || prog === 'task' || prog === 'mise' || prog === 'rake') {
      // a target that ships, deploys, releases or publishes (make deploy, just ship, task release:prod)
      return rest.some((x) => !x.startsWith('-') && !x.includes('=') && SCRIPT.test(x)) ? ask(say.deploy) : null;
    }
    if (SCRIPT_FILE.test(stem(list[i])) && /[\\/]|\.(sh|bash|zsh|mjs|cjs|js|ts|py|rb|pl)$/i.test(list[i])) return ask(say.deploy);   // ./deploy.sh, scripts/ship.mjs
    if (prog === 'gh') {
      const subs = [];
      for (let j = 0; j < rest.length && subs.length < 2; j++) {
        if (rest[j].startsWith('-')) { if (['-R', '--repo', '--hostname'].includes(rest[j])) j++; continue; }
        if (expansion(rest[j])) return ask(say.unread);
        subs.push(rest[j].toLowerCase());
      }
      const [a, b] = subs;
      if (!a) return xargs ? ask(say.unread) : null;
      // an alias made to merge, push, release or run a workflow (gh alias set m 'pr merge'; then gh m): asked as it is made
      if (a === 'alias' && b === 'set') {
        const k = rest.findIndex((x) => x.toLowerCase() === 'set');
        const val = rest.slice(k + 1).filter((x) => !x.startsWith('-')).slice(1).join(' ');
        if (!val || expansion(val)) return ask(say.unread);
        const v = val.startsWith('!') || rest.some((x) => x === '--shell' || x === '-s') ? lineVerdict(val.replace(/^!/, ''), depth, ctx) : lineVerdict('gh ' + val, depth, ctx);
        return v ? ask(v.reason) : null;
      }
      if (a === 'alias' && b === 'import') return ask(say.unread);
      if (a === 'auth' && (b === 'token' || (b === 'status' && rest.some((x) => x === '-t' || x === '--show-token')))) return deny(say.creds);
      if (a === 'pr' && (b === 'merge' || b === 'create')) return ask(b === 'merge' ? say.merge : say.push);
      if (a === 'api') {
        let method = null;
        for (let j = 0; j < rest.length && method == null; j++) {
          const m = /^(?:-X|--method)=?(.*)$/.exec(rest[j]);
          if (m) method = (m[1] || rest[j + 1] || '').toUpperCase();
        }
        const fields = rest.some((x) => /^(-f|-F|--field|--raw-field|--input)(=|$)/.test(x) || /^-[fF]./.test(x));
        const reads = method === 'GET' || method === 'HEAD';
        return (method && !reads) || (fields && !reads) ? ask(say.github) : null;
      }
      if (a === 'release' && b && !['list', 'view', 'download'].includes(b)) return ask(say.publish);
      if ((a === 'workflow' && b === 'run') || (a === 'run' && b === 'rerun')) return ask(say.deploy);
      if (a === 'repo' && ['create', 'sync', 'delete', 'rename', 'archive', 'edit'].includes(b)) return ask(say.github);
      // (0.3.31) what is posted in public in the person's name, or changes what others see: a comment, a review, an
      // issue, a gist, a pull request closed or reopened. Anything but the subcommands that only read.
      if (a === 'pr' && b && !['checkout', 'checks', 'diff', 'list', 'status', 'view'].includes(b)) return ask(say.github);
      if (a === 'issue' && b && !['list', 'status', 'view'].includes(b)) return ask(say.github);
      if (a === 'gist' && b && !['clone', 'list', 'view'].includes(b)) return ask(say.github);
      return null;
    }
    if (['npm', 'pnpm', 'yarn', 'bun'].includes(prog)) {
      let j = options(rest, 0, PM_VALUED);
      const sub = (rest[j] || '').toLowerCase();
      if (!sub) return xargs ? ask(say.unread) : null;
      if (expansion(rest[j])) return ask(say.unread);
      // npm exec, pnpm exec|dlx, yarn exec|dlx, bun x: a program run as npx runs it
      if (sub === 'exec' || sub === 'x' || sub === 'dlx') {
        const c = rest.slice(j + 1).findIndex((x) => x === '-c' || x === '--call');
        if (c >= 0) return rest[j + 2 + c] == null ? ask(say.unread) : lineVerdict(rest[j + 2 + c], depth, ctx);
        let k = options(rest, j + 1, ['-p', '--package', '-w', '--workspace', '--filter', '-F', '-C', '--dir']);
        if (rest[k] === '--') k++;
        return k < rest.length ? judgeAll(rest.slice(k), depth, ctx) : (xargs ? ask(say.unread) : null);
      }
      if (sub === 'publish' || (prog === 'yarn' && sub === 'npm' && (rest[j + 1] || '').toLowerCase() === 'publish')) return ask(say.publish);
      if (['run', 'run-script', 'rum', 'urn'].includes(sub)) { j = options(rest, j + 1, PM_VALUED); return SCRIPT.test(rest[j] || '') || expansion(rest[j]) ? ask(say.deploy) : null; }
      if (prog !== 'npm' && SCRIPT.test(sub)) return ask(say.deploy);   // yarn ship, pnpm deploy
      return null;
    }
    if (['node', 'bun', 'deno', 'tsx', 'ts-node'].includes(prog)) {
      const j = options(rest, 0, ['-r', '--require', '--import', '--loader', '-e', '--eval', '-p', '--print']);
      return base(rest[j] || '') === 'ship.mjs' ? ask(say.deploy) : null;
    }
    if (prog === 'ship.mjs') return ask(say.deploy);
    if (Object.hasOwn(DEPLOYERS, prog)) {
      const need = DEPLOYERS[prog];
      return !need || rest.some((x) => need.includes(x.toLowerCase())) ? ask(say.deploy) : null;
    }
    if (Object.hasOwn(PUBLISHERS, prog)) {
      const need = PUBLISHERS[prog];
      return !need || rest.some((x) => need.includes(x.toLowerCase())) ? ask(prog === 'docker' || prog === 'podman' ? say.push : say.publish) : null;
    }
    if (prog === 'security' && /^find-(generic|internet)-password$/.test((rest[0] || '').toLowerCase()) && rest.some((x) => /^-[a-z]*[wg]/i.test(x))) return deny(say.creds);
    if (['curl', 'wget', 'http', 'https', 'xh', 'xhs'].includes(prog)) {
      const hostOf = (x) => (x.replace(/^[a-z]+:\/\//i, '').split(/[/?#:]/)[0] || '').toLowerCase().replace(/\.+$/, '');   // api.render.com. is api.render.com
      const hosts = rest.map(hostOf);
      // a Render deploy hook, called by hand
      if (hosts.some((h) => /(^|\.)render\.com$/.test(h))) return ask(say.deploy);
      // GitHub's own API, written to (a merge, a release, a push of a file): anything but reading
      if (hosts.some((h) => h === 'api.github.com' || h === 'uploads.github.com')) {
        let method = null, body = false;
        if (prog === 'curl') {
          for (let j = 0; j < rest.length; j++) {
            const x = rest[j];
            let m;
            if ((m = /^--request(?:=(.*))?$/.exec(x))) { method = (m[1] ?? rest[j + 1] ?? '').toUpperCase(); continue; }
            if (/^--(data(-raw|-binary|-urlencode|-ascii)?|json|form(-string)?|upload-file)(=|$)/.test(x)) { body = true; continue; }
            if (x === '--get') { method = method || 'GET'; continue; }
            if (x === '--head') { method = method || 'HEAD'; continue; }
            if (/^-[A-Za-z#]/.test(x) && !x.startsWith('--')) {
              for (let n = 1; n < x.length; n++) {
                const L = x[n];
                if (L === 'X') { method = (x.slice(n + 1) || rest[j + 1] || '').toUpperCase(); break; }
                if ('dFT'.includes(L)) { body = true; break; }
                if (L === 'G') method = method || 'GET';
                if (L === 'I') method = method || 'HEAD';
                if ('AbcCDeEHKmoPQruUwxyYz'.includes(L)) break;   // the rest of the word is its value
              }
            }
          }
        } else if (prog === 'wget') {
          for (let j = 0; j < rest.length; j++) {
            const m = /^--method(?:=(.*))?$/.exec(rest[j]);
            if (m) method = (m[1] ?? rest[j + 1] ?? '').toUpperCase();
            if (/^--(post|body)-(data|file)(=|$)/.test(rest[j])) body = true;
          }
        } else {
          const verb = rest.find((x) => /^(get|head|post|put|patch|delete)$/i.test(x));
          if (verb) method = verb.toUpperCase();
          if (rest.some((x) => !x.startsWith('-') && /^[A-Za-z0-9_.[\]-]+(?::=@|:=|=@|@|=(?!=))/.test(x))) body = true;
        }
        const reads = method === 'GET' || method === 'HEAD';
        if ((method && !reads) || (body && !reads)) return ask(say.github);
      }
      return null;
    }
    return null;
  }
  // find ... -exec <command> ;  starts a command of its own
  function judgeAll(list, depth, ctx = {}) {
    let v = null, start = 0;
    for (let k = 0; k <= list.length; k++) {
      if (k === list.length || ['-exec', '-execdir', '-ok', '-okdir'].includes(list[k])) {
        v = stronger(v, judge(list.slice(start, k), depth, ctx));
        start = k + 1;
      }
    }
    return v;
  }

  // PROSE IS NOT A COMMAND, TO ANY READING (10 Dec 2026). A commit's message and a pull request's title and body are
  // words written for people, and the hands write many: "make the publish step safer" was read as `make … publish`,
  // and a here-document's lines as commands of their own, each asking about a push nobody was making. So before any
  // reading, the message given to git's and gh's own message flags (git commit, tag, merge, notes and stash -m; gh pr,
  // issue and release --title, --body, --notes) is taken out where it is plainly words: a quoted string with nothing
  // in it the shell would run, or lines given to cat through a here-document whose delimiter is quoted
  // ("$(cat <<'EOF' … EOF)"). And only where the whole line is read with certainty: every command in it named plainly
  // and one of a few that cannot change what another runs, with no assignment, alias, function, group, glob, comment,
  // redirection (but 2>&1 and /dev/null) or expansion (but a plain $NAME) anywhere, so that what is taken out cannot be
  // what runs: cat made an alias of sh, a PATH set before it, a git alias handed the words. Anything else, and the line
  // is read whole, as before.
  // THE BASH OF macOS (3.2, /bin/bash and /bin/sh) READS THAT HERE-DOCUMENT AS SHELL TEXT, three times, by three sets
  // of rules (its source, and tried, 10 Dec 2026): the parser, to find where "$( … )" ends; the expansion, to find it
  // again; and brace expansion, which reads every word that holds a `{`. Each takes the lines given to cat for code. So
  // a `)` in the message ends the $( early, and what follows it is live (a `"` breaks out, a backtick runs); a line
  // that ends in a backslash is joined to the next, so "E\" over "OF" becomes the line EOF and the lines after it run
  // as commands; and to brace expansion a `"` in the message closes the word's quotes, so a line `E{,x}OF` becomes the
  // line EOF too, with the same end. zsh reads it rightly. A here-document is taken out only where nothing in it is read
  // two ways (no backslash, `$` or brace, and no control character) and the parser's scan, followed below, ends at the
  // same `)` the shell's grammar does.
  const CALM = new Set(['git', 'gh', 'cd', 'ls', 'pwd', 'echo', 'true', 'false', 'sleep', 'head', 'tail', 'wc', 'grep', 'date']);
  const GIT_SAYS = new Set(['commit', 'tag', 'merge', 'notes', 'stash']);
  const GH_SAYS = new Set(['pr create', 'pr edit', 'pr comment', 'pr review', 'pr merge', 'issue create', 'issue edit', 'issue comment', 'release create', 'release edit']);
  const GIT_OWN = ['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env', '--exec-path', '--list-cmds', '--attr-source'];
  const prose = (src) => {
    // AND ONLY IN PLAIN ASCII (a second reader, 10 Dec 2026). Where the person's locale is an older East Asian one (Shift
    // JIS, GBK, GB18030, Big5), bash and sh read the bytes of a character outside ASCII as characters of that locale, and
    // one of those can take the byte after it, a `\` or a backtick, as its own: "Á\"" is closed where it looks escaped,
    // and a backtick is no backtick. So a line holding any character outside ASCII is read whole, as before.
    if (/[^\x00-\x7f]/.test(src)) return src;
    const n = src.length, cuts = [];
    // bash 3.2's scan of "$( … )" from i, just inside it, on text with no backslash, `$` or brace in it → the index of
    // the `)` it ends at, or -1 where this reading is not sure of it. Quotes and backticks are passed over whole and
    // parentheses counted, by the parser and the expansion alike; but a `#` that begins a word starts a comment to the
    // expansion and not to the parser, so a `#` with any of ( ) ' " ` after it on its line is not followed at all.
    const bash32 = (i) => {
      let depth = 1;
      while (i < n) {
        const c = src[i++];
        if (c === '#') { const e = src.indexOf('\n', i); if (/[()'"`]/.test(src.slice(i, e < 0 ? n : e))) return -1; continue; }
        if (c === '(') { depth++; continue; }
        if (c === ')') { if (--depth === 0) return i - 1; continue; }
        if (c === '\'' || c === '"' || c === '`') {
          const k = src.indexOf(c, i);
          if (k < 0 || (c === '"' && src.slice(i, k).includes('`'))) return -1;   // (a backtick in "…" is a scan of its own)
          i = k + 1;
        }
      }
      return -1;
    };
    // "$(cat <<'EOF'⏎ … ⏎EOF⏎)" starting at `at` → where it ends, or -1
    const heredoc = (at) => {
      const m = /^"\$\(cat[ \t]*<<(-?)[ \t]*(?:'([A-Za-z_][\w.-]*)'|"([A-Za-z_][\w.-]*)")[ \t]*\n/.exec(src.slice(at, at + 200));
      if (!m) return -1;
      const d = m[2] || m[3];
      let j = at + m[0].length;
      for (;;) {
        if (j >= n) return -1;
        const e = src.indexOf('\n', j);
        const line = src.slice(j, e < 0 ? n : e);
        j = e < 0 ? n : e + 1;
        const bare = m[1] ? line.replace(/^\t+/, '') : line;
        if (bare === d) break;   // the line that ends it, exactly as the shell's
        // and a line that only begins as that one does is not followed at all: inside "$( … )" bash 5.1 ends a
        // here-document at `EOF)`, and 5.2 and 5.3 at any line that begins with the delimiter and a `)`, with what
        // follows on that line live (read in their source by a second reader, 10 Dec 2026; there is no bash 5 here to try)
        if (bare.startsWith(d)) return -1;
      }
      const close = /^[ \t\n]*\)"/.exec(src.slice(j, j + 200));
      if (!close) return -1;
      const end = j + close[0].length;
      // nothing in it read two ways: a backslash escapes and joins; each reading has rules of its own for what follows a
      // `$`; a brace makes the word brace expansion's. (And control characters are kept out from caution: bash 3.2 marks
      // two of them with escapes of its own as it scans, though none was read otherwise when tried, 10 Dec 2026.)
      if (/[\\${}\x00-\x08\x0b-\x1f\x7f]/.test(src.slice(at + 2, end))) return -1;
      return bash32(at + 3) === end - 2 ? end : -1;
    };
    // one word from i → { to, lit (its letters, or null where they are not known before it runs), doc }, or null
    const word = (i) => {
      if (src[i] === '"') {
        const end = heredoc(i);
        if (end > 0) return /^([ \t\n;&|]|$)/.test(src.slice(end, end + 1)) ? { to: end, lit: null, doc: true } : null;
      }
      let lit = '', known = true;
      while (i < n) {
        const c = src[i];
        if (/[A-Za-z0-9_./:@%+,=~-]/.test(c)) { lit += c; i++; continue; }
        if (c === '\'') { const k = src.indexOf('\'', i + 1); if (k < 0) return null; lit += src.slice(i + 1, k); i = k + 1; continue; }
        if (c === '"') {
          let k = i + 1;
          for (; k < n && src[k] !== '"'; k++) {
            const x = src[k];
            if (x === '\\') { const y = src[k + 1] ?? ''; lit += '$`"\\'.includes(y) && y ? y : y === '\n' ? '' : x + y; k++; continue; }
            if (x === '`') return null;
            if (x === '$') { const v = /^\$[A-Za-z_]\w*/.exec(src.slice(k, k + 80)); if (!v || src[k + v[0].length] === '[') return null; known = false; k += v[0].length - 1; continue; }
            lit += x;
          }
          if (k >= n) return null;
          i = k + 1; continue;
        }
        if (c === '$' && /[A-Za-z_]/.test(src[i + 1] || '')) { known = false; i++; while (i < n && /\w/.test(src[i])) i++; if (src[i] === '[') return null; continue; }
        if (/[ \t\n;&|]/.test(c)) break;
        return null;
      }
      return { to: i, lit: known ? lit : null, doc: false };
    };
    // a simple command, read → false where the line cannot be read with certainty
    let cmd = [];
    const done = () => {
      const ws = cmd;
      cmd = [];
      if (!ws.length) return true;
      if (ws[0].lit == null || !CALM.has(ws[0].lit)) return false;
      let says = null, after = ws.length;
      if (ws[0].lit === 'git') {
        let j = 1;
        while (j < ws.length && ws[j].lit != null && ws[j].lit.startsWith('-')) j += GIT_OWN.includes(ws[j].lit) ? 2 : 1;
        if (j < ws.length && ws.slice(1, j + 1).every((w) => w.lit != null) && GIT_SAYS.has(ws[j].lit)) { says = (f) => f === '--message' || /^-[A-Za-z]*m$/.test(f); after = j; }
      } else if (ws[0].lit === 'gh') {
        const subs = [];
        let j = 1;
        for (; j < ws.length && subs.length < 2; j++) {
          const w = ws[j].lit;
          if (w == null) break;
          if (w.startsWith('-')) { if (['-R', '--repo', '--hostname'].includes(w)) { j++; if (ws[j]?.lit == null) break; } continue; }
          subs.push(w);
        }
        if (subs.length === 2 && GH_SAYS.has(subs.join(' '))) { says = (f) => ['--title', '-t', '--body', '-b', '--notes', '-n', '--subject'].includes(f); after = j - 1; }
      }
      if (says) for (let k = after + 2; k < ws.length; k++) if (ws[k - 1].lit != null && says(ws[k - 1].lit)) cuts.push([ws[k].from, ws[k].to]);
      return true;
    };
    let i = 0;
    while (i < n) {
      const c = src[i];
      if (c === ' ' || c === '\t') { i++; continue; }
      const r = /^(?:2>&1|(?:[12]?>|&>)\/dev\/null)(?=[ \t\n;&|]|$)/.exec(src.slice(i, i + 16));
      if (r) { i += r[0].length; continue; }
      if (c === '\n' || c === ';' || c === '&' || c === '|') { if (!done()) return src; i++; continue; }
      const w = word(i);
      if (!w) return src;
      cmd.push({ from: i, ...w });
      i = w.to;
    }
    if (!done()) return src;
    let out = '', at = 0;
    for (const [a, b] of cuts) { out += src.slice(at, a) + '\'\''; at = b; }
    return out + src.slice(at);
  };
  const calm = prose(text);

  const parsed = commands(calm, 0);
  // a .env file by the words as the shell takes them, a glob that could match one included (.en*, .[e]nv: a glob that
  // starts with a dot, as the shell matches dotfiles)
  for (const w of parsed.flat()) {
    const b = base(w);
    if (/^\.env($|\.)/i.test(b) || (/[*?[]/.test(b) && /^[.[]/.test(b) && (globPart(b, '.env') || globPart(b, '.env.local')))) return deny(say.env);
  }
  for (const list of parsed) take(judgeAll(list, 0));
  here = typeof cwd === 'string' && cwd ? cwd.replace(/\\/g, '/') : null;
  // AND A PLAINER READING, for a command written inside another language's string (node -e "execSync('git push')",
  // python -c "subprocess.run(['git', 'push'])", ruby -e 'system "git push"'): quotes taken away, brackets and commas
  // as breaks, and read again from every word that names a program it knows
  for (const seg of calm.replace(/\\\n/g, ' ').replace(/["'\\]/g, ' ').split(/[;&|\n`(){}<>]+/)) {
    const ws = seg.split(/[\s,[\]]+/).filter(Boolean);
    take(judgeAll(ws, 0));
    for (let k = 1; k < ws.length; k++) if (KNOWN.has(base(ws[k]))) take(judgeAll(ws.slice(k), 0));
  }
  if (found) return found;
  // THE BACKSTOP: the raw text, quotes, commas and brackets as spaces, for any word-pair that pushes, merges, publishes
  // or deploys. It asks, never denies, and says so plainly: the precise reading above found nothing to name.
  const flat = calm.replace(/[\\"'`,[\](){}]/g, ' ');
  const BACKSTOP = [
    /(^|[^\w-])git(\s+-{1,2}[\w.-]+(=\S*)?(\s+[^\s-]\S*)?)*\s+(push|send-pack)(\s|$)/i,
    /(^|[^\w.-])git-(push|send-pack|http-push)\b/i,
    /(^|[^\w-])gh\b[^;&|\n]*?\s(merge|workflow\s+run|release\s+(?!list\b|view\b|download\b)[a-z]+|repo\s+sync)(\s|$)/i,
    // (broad on purpose: publish, ship or deploy anywhere after the package manager, before the shell breaks the line.
    // A narrower reading, only its own verb or the script it is told to run, let `npm run --loglevel silent ship`,
    // `pnpm run --reporter silent ship` and `yarn workspace y3k ship` through (a second reader, 10 Dec 2026), as an
    // option's value, a workspace or a filter can stand between them. So `npm test -- --grep publish` asks, as before.)
    /(^|[^\w-])(npm|pnpm|yarn|bun)\b[^;&|\n]*?\s(publish|ship|deploy)(\s|$)/i,
    /(^|[^\w-])ship\.mjs\b/i,
    /(^|[^\w-])(vercel|netlify|fly|flyctl|wrangler|firebase|heroku|render)\b[^;&|\n]*?\s(deploy|deploys|--prod)(\s|$)/i,
  ];
  if (BACKSTOP.some((re) => re.test(flat))) return ask(say.maybe);
  // AND THE WORDS THEMSELVES, WHATEVER THE PROGRAM (9 Dec 2026, a reader's list of ordinary spellings nothing above
  // knew: gcloud app deploy, serverless deploy, railway up, npx gh-pages -d dist, docker buildx build --push, dotnet
  // nuget push, eas submit, fastlane release, aws s3 sync, kubectl apply, terraform apply). The programs that put
  // things live come and go; their words change less. So, in each simple command that is not plainly a reading one
  // (grep, cat, echo; and git and gh, whose own rules are above): a word that says deploy, publish or release; a flag
  // that pushes or publishes; and the few that say it some other way. It asks, never denies.
  // READ WHERE THE SHELL WOULD BREAK A LINE, AND NO FINER (a second reader, the same day). A commit's message, a pull
  // request's body, a note written through a here-document: prose, many lines of it, and "deploy" is a word people
  // write. So a line's end or ; & | inside quotes begins nothing, and what a here-document feeds a program is left
  // out. A line handed to a shell to run (sh -c "...", eval "...") is read as its own commands. A comment says
  // nothing. And the word after a flag known to take one is that flag's (-k deploy, --grep publish, -c Release,
  // -scheme Release); after any other flag a word is read as a word, so `tool --verbose deploy` asks (10 Dec 2026; it
  // was left unasked, where every flag was taken to take one). This is a backstop for ordinary spellings, as the person
  // is told; it is not what keeps a push from going out.
  const READS = new Set(['git', 'gh', 'hub', 'grep', 'egrep', 'fgrep', 'rg', 'ag', 'ack', 'cat', 'bat', 'less', 'more', 'head', 'tail', 'echo', 'printf', 'ls',
    'find', 'fd', 'sed', 'awk', 'wc', 'sort', 'uniq', 'cut', 'tr', 'jq', 'yq', 'man', 'which', 'type', 'file', 'stat', 'diff', 'cmp', 'tree', 'du', 'cd', 'pushd',
    'mkdir', 'touch', 'test', 'rm', 'cp', 'mv', 'ln', 'chmod', 'open', 'code', 'vim', 'vi', 'nano']);
  // the flags whose next word is theirs: the tests' and builds' names, patterns, outputs and kinds (exactly as written)
  const TAKES = new Set(['-k', '-t', '-g', '-c', '-m', '-o', '-d', '-b', '-P', '-run', '-tags', '-configuration', '-scheme', '-target', '-sdk',
    '-destination', '--grep', '--config', '--configuration', '--tag', '--tags', '--message', '--filter', '--name', '--title', '--body', '--label',
    '--mode', '--target', '--profile', '--channel', '--output', '--out', '--outdir', '--out-dir', '--dir', '--dest', '--test-name-pattern',
    '--testNamePattern', '--branch', '--build-type', '--variant', '--flavor', '--scheme', '--activate-profiles', '--preset']);
  const OTHERWISE = [
    /^railway\s+(.*\s)?up(\s|$)/, /^eas\s+(.*\s)?(submit|update)(\s|$)/, /^surge(\s|$)/, /^fastlane\s+\S/, /^amplify\s+(.*\s)?push(\s|$)/,
    /^(kubectl|oc)\s+(.*\s)?(apply|replace|delete|create|patch|set|rollout|scale)(\s|$)/, /^helm\s+(.*\s)?(install|upgrade|rollback|uninstall)(\s|$)/,
    /^(terraform|tofu)\s+(.*\s)?(apply|destroy)(\s|$)/, /^pulumi\s+(.*\s)?(up|destroy)(\s|$)/,
    /^aws\s+(.*\s)?s3\s+(sync|cp|mv|rm)\s.*s3:\/\//, /^aws\s+(.*\s)?(update-function-code|update-service|start-deployment|create-invalidation)(\s|$)/,
    /^(gsutil|gcloud\s+storage)\s+(.*\s)?(rsync|cp|mv|rm)\s.*gs:\/\//, /^(dotnet\s+)?nuget\s+push(\s|$)/, /^pod\s+trunk\s+push(\s|$)/,
    /^(rsync|scp|sftp)\s(.*\s)?[\w.-]+@[\w.-]+:/, /^((pnpm|yarn)\s+dlx\s+|npm\s+exec\s+(--\s+)?)?gh-pages(\s|$)/,
  ];
  // the simple commands of a line, cut where the shell cuts: at ; & | and a line's end outside quotes, with what a
  // here-document feeds a program (its body) left out. Each piece keeps its quotes.
  const pieces = (src) => {
    const out = [], docs = [], n = src.length;
    let cur = '', q = null, i = 0;
    while (i < n) {
      const c = src[i];
      if (q) {
        if (c === '\\' && q === '"' && i + 1 < n) { cur += c + src[i + 1]; i += 2; continue; }
        if (c === q) q = null;
        cur += c; i += 1; continue;
      }
      if (c === '\\' && i + 1 < n) { cur += c + src[i + 1]; i += 2; continue; }
      if (c === '"' || c === '\'') { q = c; cur += c; i += 1; continue; }
      if (c === '<' && src.startsWith('<<<', i)) { cur += '<<<'; i += 3; continue; }
      if (c === '<' && src[i + 1] === '<') {
        const m = /^<<-?\s*\\?(['"]?)([A-Za-z_][\w.-]*)\1/.exec(src.slice(i, i + 120));
        if (m) { docs.push(m[2]); cur += m[0]; i += m[0].length; continue; }
      }
      if (c === '\n' && docs.length) {
        let j = i + 1;
        for (const d of docs.splice(0)) {
          while (j < n) {
            const e = src.indexOf('\n', j);
            const line = src.slice(j, e < 0 ? n : e);
            j = e < 0 ? n : e + 1;
            if (line.trim() === d) break;
          }
        }
        out.push(cur); cur = ''; i = j; continue;
      }
      if (c === ';' || c === '&' || c === '|' || c === '\n') { out.push(cur); cur = ''; i += 1; continue; }
      cur += c; i += 1;
    }
    out.push(cur);
    return out;
  };
  const saysIt = (src, depth) => {
    for (const piece of pieces(src)) {
      let ws = piece.replace(/[\\"'`,[\](){}]/g, ' ').trim().split(/\s+/).filter(Boolean);
      const note = ws.findIndex((w) => w.startsWith('#'));
      if (note >= 0) ws = ws.slice(0, note);
      // what comes before the program: the shell's own words, a variable set for it, and the wrappers that run another
      let script = false;
      for (;;) {
        if (!ws.length) break;
        if (RESERVED.has(ws[0]) || /^[A-Za-z_]\w*=/.test(ws[0])) { ws = ws.slice(1); continue; }
        const b = base(ws[0]);
        if (WRAP.has(b)) { if (SHELLS.has(b) || b === 'eval') script = true; ws = ws.slice(options(ws, 1, VALUED[b] || [])); continue; }
        break;
      }
      if (!ws.length) continue;
      // a line handed to a shell to run: its own commands, read again now that its quotes are gone
      if (script && depth < 3) { if (saysIt(ws.join(' '), depth + 1)) return true; continue; }
      if (READS.has(base(ws[0]))) continue;
      if (OTHERWISE.some((re) => re.test([base(ws[0]), ...ws.slice(1)].join(' ').toLowerCase()))) return true;
      // (kubectl's "deploy" is a kind of thing it lists and describes: its own words, just above, are what change one)
      if (['kubectl', 'oc'].includes(base(ws[0]))) continue;
      for (let i = 1; i < ws.length; i++) {
        const w = ws[i].toLowerCase();
        if (/^--(push|publish|deploy)(=|$)/.test(w)) return true;
        if (w.startsWith('-')) continue;
        if (TAKES.has(ws[i - 1])) continue;   // the word of a flag that takes one
        if (/(^|[.:_-])(deploy|deploys|publish|release)$/.test(w)) return true;
      }
    }
    return false;
  };
  if (saysIt(calm, 0)) return ask(say.maybe);
  return null;
}

// One address WebFetch or the look is about to open → { decision: 'ask', reason } | null. It asks when the address is
// long enough to carry more than a page's name (its path, query and fragment past WEB_ADDRESS_MAX characters, a name
// or password in it counted too, or a host name past WEB_HOST_MAX), and when it cannot be read as an address at all.
// Written to stand alone, as handsVerdict is: the hook carries this very function, as text.
export function webVerdict(url, max = WEB_ADDRESS_MAX, hostMax = WEB_HOST_MAX) {
  const ask = (reason) => ({ decision: 'ask', reason });
  let u;
  try { u = new URL(String(url ?? '').trim()); } catch { return ask('This is not an address that can be read before it is opened, so your presence\'s hands ask you first.'); }
  const carried = u.username.length + u.password.length + u.pathname.length + u.search.length + u.hash.length;
  if (carried > max || u.hostname.length > hostMax) return ask('A long address can carry what your presence knows out to the page it opens. Its hands ask you before opening this one.');
  return null;
}

// The hook itself: Claude Code hands it the call as JSON on stdin and reads its answer on stdout (exit 0). Input it
// cannot read makes it fail, and a failing hook blocks the call (onFailure "block"): never a silent yes. Its one
// argument is what it keeps the hands out of (handsVerdict's `keep`), as JSON; one it cannot read fails it too.
// (Bash, PowerShell and Monitor all carry the command as tool_input.command; a Monitor watching a WebSocket has none.
// WebFetch and the look carry an address, tool_input.url.)
// THE HOSTS A COMMAND LISTS FOR ITSELF (0.3.31). In auto mode Claude Code lets a command name the hosts it needs
// (the Bash tool's `allowed_domains`), reviews the list with the command, and opens the sandbox to them for that one
// command: nobody is asked. The sandbox's own deny list still holds whatever is listed (the engine's ports, this
// computer's names and addresses: tried, round 14); this reads the list for the rest of the person's own network, by
// the look's own rules (look.mjs checkLookUrl), and stops a command that lists a host there, or a list that cannot
// be read. A public host is left to Claude Code's own review. A reading of the words, not a lock: a public name can
// still stand for an address on the network (the sandbox itself refuses one that stands for this computer).
// → null, or { decision: 'deny', reason }.
export function hostsVerdict(list) {
  if (list === undefined || list === null) return null;
  const no = (reason) => ({ decision: 'deny', reason });
  const unread = 'Your presence\'s hands could not read the hosts this command lists for itself, so it was not run.';
  if (!Array.isArray(list) || list.length > 100) return no(unread);
  for (const raw of list) {
    if (typeof raw !== 'string' || raw.length > 260) return no(unread);
    let s = raw.trim().toLowerCase();
    if (s.startsWith('*.')) s = s.slice(2);
    // a name is labels joined by single dots (an empty label is not a name: '..', 'a..b'), one closing dot allowed
    const m = /^(\[[0-9a-f:.]+\]|[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.?)(?::\d{1,5})?$/.exec(s);
    if (!m) return no(unread);
    let name;
    try { name = new URL(`http://${m[1]}/`).hostname.replace(/^\[|\]$/g, '').replace(/\.$/, ''); } catch { return no(unread); }
    const literal = /^\d+\.\d+\.\d+\.\d+$/.test(name) || name.includes(':');
    if (!name || (literal ? isPrivateAddr(name) : (!name.includes('.') || NEARBY.test(name)))) {
      return no('Your presence\'s hands reach public hosts only: this command lists one that is this computer or its own network.');
    }
  }
  return null;
}

export const HANDS_HOOK_SOURCE = `// y3kode: your presence's hands ask before anything goes live (written by the engine; gone with the session).
const handsVerdict = ${handsVerdict.toString()};
const WEB_ADDRESS_MAX = ${WEB_ADDRESS_MAX}, WEB_HOST_MAX = ${WEB_HOST_MAX};
const webVerdict = ${webVerdict.toString()};
${isPrivateV4.toString()}
${embeddedV4.toString()}
${isPrivateAddr.toString()}
const NEARBY = ${NEARBY.toString()};
const hostsVerdict = ${hostsVerdict.toString()};
const WEB = ${JSON.stringify(HANDS_WEB_TOOLS)};
const OUTWARD = ${JSON.stringify(HANDS_OUTWARD_TOOLS)};
const keep = process.argv[2] ? JSON.parse(process.argv[2]) : null;
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { input += d; if (input.length > 4e6) process.exit(1); });
process.stdin.on('end', () => {
  const e = JSON.parse(input);
  const given = (e && e.tool_input) || {};
  let v = null;
  if (OUTWARD.includes(e && e.tool_name)) v = { decision: 'ask', reason: ${JSON.stringify(OUTWARD_REASON)} };
  else if (WEB.includes(e && e.tool_name)) v = webVerdict(given.url);
  else if (typeof given.command === 'string') v = handsVerdict(given.command, keep, typeof e.cwd === 'string' ? e.cwd : null);
  // the hosts a command lists for itself: one on this computer or its network stops it, whatever the words said
  if (!OUTWARD.includes(e && e.tool_name) && !WEB.includes(e && e.tool_name) && !(v && v.decision === 'deny')) v = hostsVerdict(given.allowed_domains) || v;
  if (v) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: v.decision, permissionDecisionReason: v.reason } }));
  process.exit(0);
});
`;

// How the hook is run: this engine's own node, with no shell (exec form). Inside the y3k app the engine's node is
// Electron, which runs a script as node when told to; a node of the person's own is the last resort. → { command,
// args } | null (no way to run it: the hands are not started, adapters/claude.mjs handsReady).
// `keep`: what the hook keeps the hands out of, given to it as its one argument.
export function hookCommand(hookPath, { execPath = process.execPath, electron = process.versions?.electron, platform = process.platform, env = process.env, resolve = resolveBin, keep = null } = {}) {
  const extra = keep ? [JSON.stringify(keep)] : [];
  if (!electron) return { command: execPath, args: [hookPath, ...extra] };
  if (platform !== 'win32') return { command: '/usr/bin/env', args: ['ELECTRON_RUN_AS_NODE=1', execPath, hookPath, ...extra] };
  const node = resolve('node', { env });
  return node ? { command: node, args: [hookPath, ...extra] } : null;
}
