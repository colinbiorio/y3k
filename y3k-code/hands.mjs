// THE HANDS ASK BEFORE ANYTHING GOES LIVE (0.3.27). Colin, 6 Dec 2026: "... with anything that changes the live site
// or pushes code needing the user's okay first." A hands conversation (engine.mjs: the presence's own, reached for
// from its room) runs Claude Code with permissions of its own (adapters/claude.mjs denyRules { hands }):
//   - ask rules for pushing, merging, publishing and deploying, in the spellings Claude Code usually writes
//     (HANDS_ASK). An ask rule prompts in every mode, auto included, and on any part of a compound command;
//   - deny rules for reading .env files and for the founder's screenshot scripts (HANDS_DENY);
//   - and, because a Bash rule matches the words as written and not the program (`git -C . push`, `sh -c '...'`,
//     `/usr/bin/git push` slip past it: code.claude.com/docs/en/permissions), a PreToolUse hook that reads every
//     command however it is spelled (handsVerdict) and answers Claude Code's own way: `ask`, with the reason the
//     person reads on the card, or `deny`, with the reason Claude reads. A hook that cannot run blocks the command
//     (onFailure "block"), so a missing node never lets a push through.
// The hook is a small script of its own (HANDS_HOOK_SOURCE), written beside the session's settings in a private
// folder and gone with the session, run by this engine's own node with no shell between (exec form, `args`).
//
// What it is not: a wall. A program that pushes under another name, or a shell alias, can still get past words;
// the hard edges are the person's own (their git credentials, GitHub's branch rules). This makes the usual ways,
// and the unusual spellings of them, ask first.

import { resolveBin } from './proc.mjs';

// onFailure: "block" came with Claude Code 2.1.295 (and exec form, `args`, with 2.1.139): an older one gets the rules
export const HANDS_HOOK_MIN = '2.1.295';
export const HOOK_FILE = 'hands-hook.mjs';
export const HOOK_TIMEOUT_S = 15;

export const HANDS_ASK = [
  'Bash(git push *)', 'Bash(git * push)', 'Bash(git * push *)',
  'Bash(gh pr merge *)', 'Bash(gh pr create *)', 'Bash(gh api *)', 'Bash(gh release *)', 'Bash(gh workflow run *)',
  'Bash(npm publish *)', 'Bash(npm run ship *)', 'Bash(node *ship.mjs*)', 'Bash(render *)',
];
export const HANDS_DENY = ['Read(**/.env)', 'Read(**/.env.*)', 'Read(//**/.env)', 'Read(//**/.env.*)', 'Bash(*kode-shot*)', 'Bash(*room-shot*)'];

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

// One Bash (or PowerShell) command → { decision: 'deny' | 'ask', reason } | null (nothing to say: Claude Code's own
// rules and the person's mode decide). Written to stand alone: the hook script carries this very function, as text.
export function handsVerdict(command) {
  const text = String(command || '');
  const base = (t) => String(t).replace(/^.*[\\/]/, '').toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');
  const say = {
    env: 'A .env file holds keys and passwords, so the hands leave it to the person. Ask them if something in it is needed.',
    shot: 'kode-shot and room-shot sign in to the site as its founder, so the hands leave them to the person.',
    push: 'This pushes code. Your presence\'s hands ask you before anything leaves this computer.',
    merge: 'This merges on GitHub, which can change the live site. Your presence\'s hands ask you first.',
    github: 'This changes something on GitHub. Your presence\'s hands ask you first.',
    publish: 'This publishes a package for everyone. Your presence\'s hands ask you first.',
    deploy: 'This deploys, which changes the live site. Your presence\'s hands ask you first.',
  };
  // every word of it, quotes and escapes taken away, for what is never done
  const words = text.replace(/["'`\\]/g, ' ').split(/[\s;&|()<>{}=,:[\]]+/).filter(Boolean);
  if (words.some((w) => /^\.env($|[.*?[])/i.test(base(w)))) return { decision: 'deny', reason: say.env };
  if (/kode-shot|room-shot/i.test(text)) return { decision: 'deny', reason: say.shot };

  const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'fish', 'pwsh', 'powershell', 'cmd']);
  const WRAP = new Set(['sudo', 'doas', 'env', 'command', 'builtin', 'exec', 'nohup', 'time', 'timeout', 'nice', 'ionice', 'stdbuf', 'xargs',
    'eval', 'watch', 'caffeinate', 'chronic', 'unbuffer', 'npx', 'bunx', 'pnpx', ...SHELLS]);
  // a wrapper's options that take the next word as their value
  const VALUED = { sudo: ['-u', '-g', '-C', '-D', '-h', '-p', '-r', '-t', '-U', '--user', '--group'], doas: ['-u', '-C'], env: ['-u', '-C', '-S', '--unset', '--chdir', '--split-string'],
    nice: ['-n', '--adjustment'], ionice: ['-c', '-n', '-p'], timeout: ['-k', '-s', '--kill-after', '--signal'], xargs: ['-n', '-I', '-L', '-P', '-d', '-E', '-s', '-a'],
    watch: ['-n', '--interval'], caffeinate: ['-t', '-w'] };
  const DEPLOYERS = { render: null, vercel: null, surge: null, netlify: ['deploy'], fly: ['deploy'], flyctl: ['deploy'], firebase: ['deploy'], wrangler: ['deploy', 'publish'] };
  const SCRIPT = /^(ship|deploy|release|publish)([:._-].*)?$/i;
  const PM_VALUED = ['--prefix', '-C', '--dir', '--cwd', '--workspace', '-w', '--filter', '-F'];
  const options = (list, i, valued) => { while (i < list.length && list[i].startsWith('-')) i += valued.includes(list[i]) ? 2 : 1; return i; };
  const ask = (reason) => ({ decision: 'ask', reason });
  let found = null;
  const take = (v) => { if (v && (!found || (v.decision === 'deny' && found.decision !== 'deny'))) found = v; };

  // THE SHELL'S OWN READING: words as the shell takes them (quotes, escapes), a command ending at ; & | ( ) or a
  // newline, and what runs inside $( ) or backticks read as commands of their own
  const closing = (s, at) => { let n = 0; for (let k = at; k < s.length; k++) { if (s[k] === '(') n++; else if (s[k] === ')' && --n === 0) return k; } return s.length; };
  function commands(s, depth) {
    const out = [];
    let list = [], cur = '', has = false, i = 0;
    const word = () => { if (has) list.push(cur); cur = ''; has = false; };
    const end = () => { word(); if (list.length) out.push(list); list = []; };
    const inner = (from, to) => { if (depth < 4) out.push(...commands(s.slice(from, to), depth + 1)); };
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') { if (i + 1 < s.length && s[i + 1] !== '\n') { cur += s[i + 1]; has = true; } i += 2; continue; }
      if (c === "'") { const k = s.indexOf("'", i + 1); const e = k < 0 ? s.length : k; cur += s.slice(i + 1, e); has = true; i = e + 1; continue; }
      if (c === '"') {
        i++; has = true;
        while (i < s.length && s[i] !== '"') {
          if (s[i] === '\\' && i + 1 < s.length && '$`"\\\n'.includes(s[i + 1])) { cur += s[i + 1]; i += 2; continue; }
          if (s[i] === '$' && s[i + 1] === '(') { const k = closing(s, i + 1); inner(i + 2, k); cur += s.slice(i, k + 1); i = k + 1; continue; }
          if (s[i] === '`') { const k = s.indexOf('`', i + 1); const e = k < 0 ? s.length : k; inner(i + 1, e); i = e + 1; continue; }
          cur += s[i]; i++;
        }
        i++; continue;
      }
      if (c === '$' && s[i + 1] === '(') { const k = closing(s, i + 1); inner(i + 2, k); cur += s.slice(i, k + 1); has = true; i = k + 1; continue; }
      if (c === '`') { const k = s.indexOf('`', i + 1); const e = k < 0 ? s.length : k; inner(i + 1, e); i = e + 1; continue; }
      if (/[;&|\n(){}]/.test(c)) { end(); i++; continue; }
      if (/[\s<>]/.test(c)) { word(); i++; continue; }
      cur += c; has = true; i++;
    }
    end();
    return out;
  }

  // one simple command (its words) → a verdict, or null; a shell's -c line, eval's words and find's -exec are read too
  function judge(list, depth) {
    let i = 0;
    for (;;) {
      if (i >= list.length) return null;
      if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(list[i])) { i++; continue; }   // FOO=bar git push
      const w = base(list[i]);
      if (!WRAP.has(w)) break;
      if (SHELLS.has(w) || w === 'eval') {
        // sh -c 'git push', pwsh -Command "...", cmd /c ..., eval git push: the line it runs, read as a command line
        let j = i + 1;
        while (j < list.length && /^[-/]/.test(list[j]) && !/^(-\w*c|-command|\/c|\/k)$/i.test(list[j])) j++;
        const line = w === 'eval' ? list.slice(i + 1).join(' ') : /^(-\w*c|-command|\/c|\/k)$/i.test(list[j] || '') ? list.slice(j + 1).join(' ') : null;
        if (line == null) return null;   // a script file: what it holds is not read here
        if (depth >= 4) return null;
        let v = null;
        for (const sub of commands(line, depth + 1)) { const x = judgeAll(sub, depth + 1); if (x && (!v || x.decision === 'deny')) v = x; }
        return v;
      }
      i = options(list, i + 1, VALUED[w] || []);
      if (w === 'timeout' && i < list.length && /^\d/.test(list[i])) i++;   // its duration
    }
    const prog = base(list[i]);
    const rest = list.slice(i + 1);
    if (prog === 'git') {
      // git's own options before the subcommand: -C <dir>, -c <name=value>, --git-dir <dir>, ...
      let j = 0;
      while (j < rest.length && rest[j].startsWith('-')) {
        if (rest[j] === '-c' && /^alias\.[^=]*=.*\bpush\b/i.test(rest[j + 1] || '')) return ask(say.push);
        j += ['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env'].includes(rest[j]) ? 2 : 1;
      }
      const sub = (rest[j] || '').toLowerCase();
      if (sub === 'push' || sub === 'send-pack' || ((sub === 'subtree' || sub === 'lfs') && rest.slice(j + 1).some((x) => x.toLowerCase() === 'push'))) return ask(say.push);
      return null;
    }
    if (prog === 'gh') {
      const subs = [];
      for (let j = 0; j < rest.length && subs.length < 2; j++) {
        if (rest[j].startsWith('-')) { if (['-R', '--repo', '--hostname'].includes(rest[j])) j++; continue; }
        subs.push(rest[j].toLowerCase());
      }
      const [a, b] = subs;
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
      return null;
    }
    if (['npm', 'pnpm', 'yarn', 'bun'].includes(prog)) {
      let j = options(rest, 0, PM_VALUED);
      const sub = (rest[j] || '').toLowerCase();
      if (sub === 'publish' || (prog === 'yarn' && sub === 'npm' && (rest[j + 1] || '').toLowerCase() === 'publish')) return ask(say.publish);
      if (['run', 'run-script', 'rum', 'urn'].includes(sub)) { j = options(rest, j + 1, PM_VALUED); return SCRIPT.test(rest[j] || '') ? ask(say.deploy) : null; }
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
    // a Render deploy hook, called by hand
    if (['curl', 'wget', 'http', 'https', 'xh'].includes(prog) && rest.some((x) => /(^|\.)render\.com$/i.test(x.replace(/^[a-z]+:\/\//i, '').split(/[/?#:]/)[0] || ''))) return ask(say.deploy);
    return null;
  }
  // find ... -exec <command> ;  starts a command of its own
  function judgeAll(list, depth) {
    let v = null, start = 0;
    for (let k = 0; k <= list.length; k++) {
      if (k === list.length || ['-exec', '-execdir', '-ok', '-okdir'].includes(list[k])) {
        const x = judge(list.slice(start, k), depth);
        if (x && (!v || x.decision === 'deny')) v = x;
        start = k + 1;
      }
    }
    return v;
  }

  for (const list of commands(text, 0)) take(judgeAll(list, 0));
  // AND A PLAINER READING, for a command written inside another language's string (node -e "execSync('git push')",
  // python -c "subprocess.run(['git', 'push'])"): quotes taken away, and brackets and commas as breaks
  for (const seg of text.replace(/\\\n/g, ' ').replace(/["'\\]/g, ' ').split(/[;&|\n`(){}<>]+/)) take(judgeAll(seg.split(/[\s,[\]]+/).filter(Boolean), 0));
  return found;
}

// The hook itself: Claude Code hands it the call as JSON on stdin and reads its answer on stdout (exit 0). Input it
// cannot read makes it fail, and a failing hook blocks the command (onFailure "block"): never a silent yes.
export const HANDS_HOOK_SOURCE = `// y3kode: your presence's hands ask before anything goes live (written by the engine; gone with the session).
const handsVerdict = ${handsVerdict.toString()};
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { input += d; if (input.length > 4e6) process.exit(1); });
process.stdin.on('end', () => {
  const e = JSON.parse(input);
  const command = e && e.tool_input && e.tool_input.command;
  if (typeof command !== 'string') process.exit(0);
  const v = handsVerdict(command);
  if (v) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: v.decision, permissionDecisionReason: v.reason } }));
  process.exit(0);
});
`;

// How the hook is run: this engine's own node, with no shell (exec form). Inside the y3k app the engine's node is
// Electron, which runs a script as node when told to; a node of the person's own is the last resort. → { command,
// args } | null (no way to run it: the session keeps its rules, without the hook).
export function hookCommand(hookPath, { execPath = process.execPath, electron = process.versions?.electron, platform = process.platform, env = process.env, resolve = resolveBin } = {}) {
  if (!electron) return { command: execPath, args: [hookPath] };
  if (platform !== 'win32') return { command: '/usr/bin/env', args: ['ELECTRON_RUN_AS_NODE=1', execPath, hookPath] };
  const node = resolve('node', { env });
  return node ? { command: node, args: [hookPath] } : null;
}
