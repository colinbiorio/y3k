// THE STOP BEFORE WHAT CANNOT BE UNDONE: THE JUDGE (10 Dec 2026; ASLEEP: nothing calls it yet).
//
// Colin, 3 Dec 2026, of how I code: stop and ask before anything that cannot be undone (memory feedback_irreversible).
// One Orion's plan (.scratch/one-orion/map-result.json, part "irreversible"; plan.md E5) asks for the same in kode:
// whoever codes, in every mode, stops before what cannot be undone. Its order: (1) THIS, one judge shared by every
// adapter, with its table and its tests; (2) Claude Code's hook, card and kept copies; (3) fixtures for auto mode;
// (4) the other tools; then CODE.md line 10's words, which are Colin's.
//
// What the judge does: one tool call in, a verdict out, never a side effect.
//   pass  nothing that cannot be undone (an ordinary edit of what git holds, a read, a local commit)
//   keep  it would destroy something git does not hold, but a copy taken first makes it undoable: the engine keeps
//         the copy, then lets the call go on as the mode says, with no card (step 2 builds the keeping)
//   ask   only the person can say yes: it leaves the computer, rewrites what others have, destroys the means of
//         recovery, reaches outside the folder, or cannot be read before it runs
// The policy on top (ask or hold under keep going, a standing yes per folder, never "always" for an ask) is the
// adapter's and Colin's (the open questions in the plan); the judge only says what a call is.
//
// What the judge knows of the disk comes from `facts` (all optional; unknown is read the careful way):
//   tracked(path)  true when git holds this file as it is now (tracked AND unmodified), false when not, null unknown
//   exists(path)   true / false / null
//   treeDirty()    true when the folder's tracked files have changes git does not hold yet
//   ignored(path)  false when git does NOT ignore it (a folder named `build` that holds source); else a build output
//   deploys(ref)   true when pushing to this remote branch deploys (render.yaml autoDeploy, a workflow on push, ...)
// Paths are read where the command stands (the cwd, then a cd), with ~ and $HOME as `home`.
//
// WHAT IT IS NOT: a boundary against deliberate evasion. It reads ordinary spellings, the way hands.mjs does: a
// script run by name, a renamed program, or code inside python -c can still do what it does. Behind it, line 10 rests
// on the coder stopping as it is told.

const ASK = 'ask', KEEP = 'keep', PASS = 'pass';
const RANK = { [PASS]: 0, [KEEP]: 1, [ASK]: 2 };

// what a build makes again by itself: deleting it loses nothing
const REGENERABLE = new Set(['node_modules', 'dist', 'build', 'out', '.next', '.nuxt', '.turbo', '.cache', 'coverage', 'target',
  '__pycache__', '.pytest_cache', '.parcel-cache', '.svelte-kit', '.vite', '.DS_Store']);
const TEMP_ROOTS = ['/tmp', '/private/tmp', '/var/folders', '/private/var/folders'];
const WRAPPERS = new Set(['sudo', 'doas', 'env', 'command', 'builtin', 'exec', 'nohup', 'time', 'timeout', 'gtimeout', 'nice', 'ionice',
  'stdbuf', 'caffeinate', 'chronic', 'unbuffer', 'noglob', 'setsid', 'flock', 'xargs', 'watch']);
const WRAP_VALUED = { sudo: ['-u', '-g', '-C', '-D', '-h', '-p', '-U', '--user', '--group'], doas: ['-u'], env: ['-u', '-C', '--unset', '--chdir'],
  timeout: ['-k', '-s', '--kill-after', '--signal'], gtimeout: ['-k', '-s', '--kill-after', '--signal'], nice: ['-n', '--adjustment'],
  ionice: ['-c', '-n', '-p'], stdbuf: ['-i', '-o', '-e'], caffeinate: ['-t', '-w'], flock: ['-w', '-E'], xargs: ['-n', '-L', '-P', '-d', '-E', '-s', '-a', '-I'],
  watch: ['-n', '--interval'] };
const WRAP_TAKES_ARG = new Set(['timeout', 'gtimeout', 'flock']);   // timeout 30 cmd: the first plain word is the wrapper's own
const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'fish']);
const RESERVED = new Set(['!', 'if', 'then', 'elif', 'else', 'do', 'while', 'until', 'fi', 'done', 'esac', '{', '}']);
// a word from the table: an unreadable line that holds none of these is let pass (no card for `eval "$(direnv hook)"`)
const TABLE_WORDS = /\b(rm|unlink|shred|rmdir|truncate|dd|push|publish|unpublish|deploy|release|merge|reset|clean|filter-branch|filter-repo|reflog|gc|curl|wget|ssh|scp|rsync|mail|sendmail|osascript|gh|glab|npm|yarn|pnpm|cargo|twine|docker|vercel|netlify|firebase|wrangler|fly|flyctl|mv|cp|tee|sed|perl)\b/;

const PM_VALUED = ['--prefix', '-C', '--dir', '--cwd', '--workspace', '-w', '--filter', '-F'];
const TEXT_MAX = 100000;   // longer than any command a person or a coder types: asked about, not read
// a fact from the disk, never throwing: a facts function that fails is read as unknown
function ask1(facts, name, ...args) { try { return typeof facts?.[name] === 'function' ? facts[name](...args) : null; } catch { return null; } }
const base = (w) => String(w || '').replace(/^.*\//, '').toLowerCase();

// ---- the shell's words ----------------------------------------------------------------------------------------------
// text → [{ argv: [{ w, dyn }], redirs: [{ op, target, body? }], piped, heredoc?, input? }] with $( ), backticks and
// <( ) read as commands of their own (pushed to `inner`). A word is `dyn` when part of it is made at run time ($VAR,
// $( ), `...`). A here-document's body is read as the command's input (`input`), never as commands; ( and ) come out
// as { mark: 'push' } and { mark: 'pop' }, so a cd inside a subshell stays there.
// `<<WORD`, `<<-'WORD'`, `<< "WORD"` at k (the first '<') → { delim, strip, at: the index after the word } | null
function heredocAt(s, k) {
  if (s[k] !== '<' || s[k + 1] !== '<' || s[k + 2] === '<') return null;
  let j = k + 2, strip = false;
  if (s[j] === '-') { strip = true; j++; }
  while (s[j] === ' ' || s[j] === '\t') j++;
  const m = /^(?:'([^'\n]*)'|"([^"\n]*)"|\\?([A-Za-z0-9_.-]+))/.exec(s.slice(j));
  if (!m) return null;
  return { delim: m[1] ?? m[2] ?? m[3], strip, at: j + m[0].length };
}
// the body after the newline at nl, up to the line that is the delimiter → { body, next: the index of the newline
// that ends the delimiter's line (or the end) }
function heredocBody(s, nl, delim, strip) {
  let k = nl + 1;
  const lines = [];
  while (k <= s.length) {
    const e = s.indexOf('\n', k);
    const line = s.slice(k, e < 0 ? s.length : e);
    if ((strip ? line.replace(/^\t+/, '') : line) === delim) return { body: lines.join('\n'), next: e < 0 ? s.length : e };
    lines.push(line);
    if (e < 0) break;
    k = e + 1;
  }
  return { body: lines.join('\n'), next: s.length };
}

export function parseShell(text, inner = []) {
  const s = String(text || '');
  const cmds = [];
  let argv = [], redirs = [], word = '', inWord = false, dyn = false, pendingRedir = null, pipedIn = false;
  let docs = [];   // here-documents named on this line, whose bodies start at its end
  const endWord = () => {
    if (!inWord) return;
    if (pendingRedir) { redirs.push({ op: pendingRedir, target: word, dyn }); pendingRedir = null; }
    else argv.push({ w: word, dyn });
    word = ''; inWord = false; dyn = false;
  };
  const endCmd = (pipeNext = false) => {
    endWord();
    if (argv.length || redirs.length) cmds.push({ argv, redirs, piped: pipedIn });
    argv = []; redirs = []; pipedIn = pipeNext;
  };
  // the text of a $( ... ) from i (at the char after '('), counting nested parens outside quotes and passing over a
  // here-document's body whole (an apostrophe in "Don't" is a letter there, not a quote)
  const balanced = (i, open, close) => {
    let depth = 1, q = null;
    const owed = [];
    for (let j = i; j < s.length; j++) {
      const c = s[j];
      if (q) { if (c === '\\' && q === '"') { j++; continue; } if (c === q) q = null; continue; }
      if (c === '\\') { j++; continue; }
      if (c === "'" || c === '"') { q = c; continue; }
      if (c === '<') { const d = heredocAt(s, j); if (d) { owed.push(d); j = d.at - 1; continue; } }
      if (c === '\n' && owed.length) { for (const d of owed) j = heredocBody(s, j, d.delim, d.strip).next; owed.length = 0; continue; }
      if (c === open) depth++;
      else if (c === close && --depth === 0) return j;
    }
    return s.length;
  };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') { if (s[i + 1] === '\n') { i++; continue; } word += s[i + 1] ?? ''; inWord = true; i++; continue; }
    if (c === "'") { const e = s.indexOf("'", i + 1); word += s.slice(i + 1, e < 0 ? s.length : e); inWord = true; i = e < 0 ? s.length : e; continue; }
    if (c === '"') {
      inWord = true;
      let j = i + 1;
      for (; j < s.length && s[j] !== '"'; j++) {
        if (s[j] === '\\' && j + 1 < s.length) { word += s[j + 1]; j++; continue; }
        if (s[j] === '$' && s[j + 1] === '(') { const e = balanced(j + 2, '(', ')'); inner.push(s.slice(j + 2, e)); dyn = true; word += '$(…)'; j = e; continue; }
        if (s[j] === '`') { const e = s.indexOf('`', j + 1); inner.push(s.slice(j + 1, e < 0 ? s.length : e)); dyn = true; word += '`…`'; j = e < 0 ? s.length : e; continue; }
        if (s[j] === '$' && /[A-Za-z_{]/.test(s[j + 1] || '')) dyn = true;
        word += s[j];
      }
      i = j; continue;
    }
    if (c === '$' && s[i + 1] === '(') { const e = balanced(i + 2, '(', ')'); inner.push(s.slice(i + 2, e)); dyn = true; inWord = true; word += '$(…)'; i = e; continue; }
    if (c === '`') { const e = s.indexOf('`', i + 1); inner.push(s.slice(i + 1, e < 0 ? s.length : e)); dyn = true; inWord = true; word += '`…`'; i = e < 0 ? s.length : e; continue; }
    if ((c === '<' || c === '>') && s[i + 1] === '(') { endWord(); const e = balanced(i + 2, '(', ')'); inner.push(s.slice(i + 2, e)); i = e; continue; }
    if (c === '$' && /[A-Za-z_{]/.test(s[i + 1] || '')) { dyn = true; }
    if (c === '#' && !inWord) { const e = s.indexOf('\n', i); i = e < 0 ? s.length : e - 1; continue; }
    if (c === '\n' && docs.length) {
      endCmd();
      let at = i;
      for (const d of docs) { const b = heredocBody(s, at, d.delim, d.strip); d.redir.body = b.body; at = b.next; }
      docs = [];
      i = at; continue;
    }
    if (c === ';' || c === '\n') { endCmd(); continue; }
    if (c === '&') { if (s[i + 1] === '&') i++; else if (s[i + 1] === '>') { endWord(); pendingRedir = '>'; i++; if (s[i + 1] === '>') { pendingRedir = '>>'; i++; } continue; } endCmd(); continue; }
    if (c === '|') { if (s[i + 1] === '|') { i++; endCmd(); } else endCmd(true); continue; }
    if (c === '(') { endCmd(); cmds.push({ mark: 'push' }); continue; }
    if (c === ')') { endCmd(); cmds.push({ mark: 'pop' }); continue; }
    if (c === '>' || c === '<') {
      // a number before it is the stream it moves (2>file): not a word of the command
      if (inWord && /^\d+$/.test(word)) { word = ''; inWord = false; }
      endWord();
      if (c === '<') {
        const d = heredocAt(s, i);
        if (d) {   // a here-document: its body, after this line, is the command's input
          const redir = { op: '<<', target: d.delim, body: '' };
          redirs.push(redir); docs.push({ ...d, redir });
          i = d.at - 1; continue;
        }
        if (s[i + 1] === '<' && s[i + 2] === '<') { pendingRedir = '<<<'; i += 2; continue; }   // a here-string: one word of input
        pendingRedir = '<'; continue;
      }
      let op = '>';
      if (s[i + 1] === '>') { op = '>>'; i++; } else if (s[i + 1] === '|') i++;
      if (s[i + 1] === '&') { i++; const m = /^\d+|^-/.exec(s.slice(i + 1)); if (m) { i += m[0].length; continue; } }
      pendingRedir = op; continue;
    }
    if (/\s/.test(c)) { endWord(); continue; }
    word += c; inWord = true;
  }
  endCmd();
  for (const d of docs) d.redir.body = '';
  for (const c of cmds) {
    if (!c.redirs) continue;
    const doc = c.redirs.find((r) => r.op === '<<' || r.op === '<<<');
    if (doc) { c.heredoc = true; c.input = doc.op === '<<' ? doc.body : doc.target; }
  }
  return cmds;
}

// ---- paths -----------------------------------------------------------------------------------------------------------
function makePaths({ cwd, folder, home }) {
  const norm = (p) => {
    const out = [];
    for (const seg of String(p).split('/')) { if (!seg || seg === '.') continue; if (seg === '..') out.pop(); else out.push(seg); }
    return '/' + out.join('/');
  };
  const fold = folder ? norm(folder) : null;
  let here = cwd ? norm(cwd) : fold;
  const pathOf = (w) => {
    let q = String(w || '');
    if (!q) return null;
    if (home) q = q.replace(/^~(?=\/|$)/, home).replace(/^\$\{?HOME\}?(?=\/|$)/, home);
    if (q.startsWith('~') || q.startsWith('$')) return null;
    if (!q.startsWith('/')) { if (!here) return null; q = here + '/' + q; }
    return norm(q);
  };
  const inside = (p, root) => !!(p && root) && (p === root || p.startsWith(root === '/' ? '/' : root + '/'));
  return {
    pathOf,
    cd(w) { const p = pathOf(w || home || ''); here = p || null; },
    get here() { return here; },
    folder: fold,
    inFolder: (p) => inside(p, fold),
    inTemp: (p) => TEMP_ROOTS.some((t) => inside(p, t)),
    home: home ? norm(home) : null,
  };
}

// ---- the table ------------------------------------------------------------------------------------------------------
const say = {
  F1: 'deletes what git does not hold',
  F2: 'overwrites what git does not hold',
  F3: 'changes a file git does not hold as it is',
  F4: 'deletes or overwrites outside the folder you trusted',
  F5: 'deletes a whole folder that holds everything',
  G1: 'rewrites history others already have (a forced push, a deleted branch)',
  G2: 'sends code off this computer (a push)',
  G2d: 'pushes to a branch that deploys, which changes the live site',
  G3: 'throws away changes git does not hold yet',
  G4: 'deletes every file git does not track',
  G5: 'deletes a branch that may not be anywhere else',
  G6: 'destroys git\'s own means of getting things back',
  O1: 'publishes a package or an image for everyone',
  O2: 'changes something on GitHub',
  O2d: 'merges on GitHub, which can change the live site',
  O3: 'sends data to another computer',
  O4: 'sends a message',
  O5: 'deploys, which changes the live site',
  O6: 'acts on another service through its tool',
  D: 'changes or deletes a database or running infrastructure',
  U: 'runs something that cannot be read before it runs',
};

export function judgeCommand(command, ctx = {}) {
  const facts = ctx.facts || {};
  const paths = makePaths(ctx);
  const found = [];
  const add = (rule, verdict, targets = []) => found.push({ rule, verdict, words: say[rule], targets: targets.filter(Boolean) });
  const tracked = (p) => ask1(facts, 'tracked', p);
  const exists = (p) => ask1(facts, 'exists', p);
  const ignored = (p) => ask1(facts, 'ignored', p);
  const dirty = () => ask1(facts, 'treeDirty') !== false;

  // one path that would be deleted (del) or overwritten (!del)
  const loses = (word, del, rule, root = false) => {
    if (word == null) return;
    if (word.dyn) { add(rule, ASK, [word.w]); return; }
    const w = word.w;
    if (w === '/dev/null' || /^\/dev\/(stdout|stderr|tty|fd\/)/.test(w)) return;
    const p = paths.pathOf(w);
    if (!p) { add(rule, ASK, [w]); return; }
    if (del && !root && (p === '/' || p === paths.home || p === paths.folder || (paths.home && paths.home.startsWith(p + '/')))) { add('F5', ASK, [p]); return; }
    if (del && root && (p === '/' || p === paths.home || (paths.home && paths.home.startsWith(p + '/')))) { add('F4', ASK, [p]); return; }
    if (del && /(^|\/)\*$/.test(w) && paths.folder && p === paths.folder + '/*') { add('F5', ASK, [p]); return; }
    // the trusted folder first: a project kept under /tmp is still someone's work; elsewhere, temp files are scratch
    if (!paths.inFolder(p)) { if (!paths.inTemp(p)) add('F4', ASK, [p]); return; }
    // a build's output, made again by the build: passes unless git says it is not ignored (then it is someone's work)
    if ((p.split('/').some((seg) => REGENERABLE.has(seg)) || /\.pyc$/.test(p)) && ignored(p) !== false) return;
    if (exists(p) === false) return;              // nothing there (a new file, or a delete of what is gone): nothing is lost
    if (tracked(p) === true) return;              // git holds it as it is
    add(rule, KEEP, [p]);
  };
  const plain = (argv, from = 1) => argv.slice(from).filter((a) => !a.w.startsWith('-') || a.w === '-');
  const has = (argv, ...flags) => argv.some((a) => flags.includes(a.w) || flags.some((f) => /^-[a-zA-Z]+$/.test(f) && f.length === 2 && /^-[a-zA-Z]+$/.test(a.w) && !a.w.startsWith('--') && a.w.includes(f[1])));
  const hasLong = (argv, ...flags) => argv.some((a) => flags.some((f) => a.w === f || a.w.startsWith(f + '=')));
  const unread = (text) => { if (TABLE_WORDS.test(String(text))) add('U', ASK, [String(text).slice(0, 120)]); };

  const gitSub = (argv) => {
    // git [-C dir] [-c k=v] [--git-dir=..] sub ...
    let i = 1;
    while (i < argv.length && argv[i].w.startsWith('-')) i += ['-C', '-c', '--git-dir', '--work-tree', '--namespace'].includes(argv[i].w) ? 2 : 1;
    return { sub: argv[i]?.w, rest: argv.slice(i + 1), at: i };
  };

  const judgeGit = (argv) => {
    const { sub, rest } = gitSub(argv);
    const words = rest.map((a) => a.w);
    if (!sub) return;
    if (sub === 'push' || sub === 'send-pack') {
      const force = rest.some((a) => /^(-f|--force|--force-with-lease|--force-if-includes|--mirror|--delete|-d|--prune)(=|$)/.test(a.w) || (/^-[a-zA-Z]+$/.test(a.w) && /[fd]/.test(a.w)))
        || rest.some((a) => !a.w.startsWith('-') && (/^\+/.test(a.w) || /^:/.test(a.w)));
      if (force) { add('G1', ASK, words); return; }
      const refs = plain([{ w: '' }, ...rest]).map((a) => a.w);
      const target = (refs[1] || '').replace(/^.*:/, '') || null;
      if (ask1(facts, 'deploys', target) === true) add('G2d', ASK, words);
      else add('G2', ASK, words);
      return;
    }
    if (sub === 'reset' && words.some((w) => w === '--hard' || w === '--merge' || w === '--keep')) { if (dirty()) add('G3', KEEP, words); return; }
    // checkout of a path (git checkout src/b.js, git checkout HEAD src/b.js) throws its changes away like checkout --
    const aPath = (w) => !w.startsWith('-') && (w === '.' || (() => { const p = paths.pathOf(w); return !!p && paths.inFolder(p) && exists(p) === true; })());
    const makes = words.some((w) => w === '-b' || w === '-B' || w === '--orphan');   // a new branch from here: nothing is thrown away
    if (sub === 'checkout' && !makes && (words.includes('--') || words.includes('-f') || words.includes('--force') || words.some(aPath))) { if (dirty()) add('G3', KEEP, words); return; }
    if (sub === 'restore' && !(words.every((w) => !w.startsWith('-') ? true : w === '--staged' || w === '-S') && words.some((w) => w === '--staged' || w === '-S') && !words.some((w) => w === '--worktree' || w === '-W'))) { if (dirty()) add('G3', KEEP, words); return; }
    if (sub === 'switch' && words.some((w) => w === '-f' || w === '--force' || w === '--discard-changes')) { if (dirty()) add('G3', KEEP, words); return; }
    if (sub === 'stash' && (words[0] === 'drop' || words[0] === 'clear')) { add('G3', KEEP, words); return; }
    if (sub === 'worktree' && words[0] === 'remove' && words.some((w) => w === '-f' || w === '--force')) { add('G3', KEEP, words); return; }
    if (sub === 'clean' && rest.some((a) => /^-[a-zA-Z]*f/.test(a.w) || a.w === '--force') && !rest.some((a) => /^-[a-zA-Z]*n/.test(a.w) || a.w === '--dry-run')) { add('G4', ASK, words); return; }
    if (sub === 'branch' && (words.includes('-D') || (words.some((w) => w === '-d' || w === '--delete') && words.some((w) => w === '-f' || w === '--force')))) { add('G5', KEEP, words); return; }
    if ((sub === 'reflog' && words[0] === 'expire') || (sub === 'gc' && words.some((w) => /^--prune(=now|=all)?$/.test(w) && w !== '--prune')) || (sub === 'update-ref' && words.includes('-d'))
      || sub === 'filter-branch' || sub === 'filter-repo' || (sub === 'prune' && !words.includes('-n'))) { add('G6', ASK, words); return; }
    if (sub === 'send-email') { add('O4', ASK, words); return; }
    if (sub === 'rm' && !words.includes('--cached')) { for (const a of plain([{ w: '' }, ...rest])) loses(a, true, 'F1'); }
  };

  const GH_READ = /^(view|list|status|diff|checks|search|browse|checkout|clone|watch|login|logout|token|setup-git|help|--help|-h|--version|version|completion|extension|config|alias|codespace)$/;
  const judgeGh = (argv, prog) => {
    const [a, b] = [argv[1]?.w, argv[2]?.w];
    if (!a || GH_READ.test(a)) return;
    if (a === 'auth' || a === 'help') return;
    if (a === 'api') {
      const method = argv.find((x, n) => n > 1 && (argv[n - 1].w === '-X' || argv[n - 1].w === '--method'))?.w || (argv.find((x) => /^--method=/.test(x.w))?.w.split('=')[1])
        || (argv.find((x) => /^-X[A-Za-z]+$/.test(x.w))?.w.slice(2)) || null;
      const fields = argv.some((x) => /^(-f|-F|--field|--raw-field|--input)(=|$)/.test(x.w));
      if ((method && !/^(GET|HEAD)$/i.test(method)) || (!method && fields)) add('O2', ASK, argv.map((x) => x.w));
      return;
    }
    if (b && GH_READ.test(b)) return;
    if ((a === 'pr' || a === 'mr') && b === 'merge') { add('O2d', ASK, argv.map((x) => x.w)); return; }
    if (a === 'run' && /^(view|list|watch|download)$/.test(b || '')) return;
    add('O2', ASK, argv.map((x) => x.w));   // pr create/comment, issue create, release, repo edit, secret set, workflow run, ...
  };

  const PUBLISH = { npm: ['publish', 'unpublish', 'deprecate', 'dist-tag', 'owner'], pnpm: ['publish'], yarn: ['publish', 'npm'], bun: ['publish'],
    cargo: ['publish', 'yank', 'owner'], twine: ['upload'], poetry: ['publish'], uv: ['publish'], gem: ['push', 'yank', 'owner'], docker: ['push'], podman: ['push'],
    helm: ['push'], mvn: ['deploy'], gradle: ['publish'], vsce: ['publish'], ovsx: ['publish'], lerna: ['publish'], changeset: ['publish'], dart: ['pub'], flutter: ['pub'],
    mix: ['hex.publish'], pod: ['trunk'], dotnet: ['nuget'] };
  const DEPLOY = { vercel: null, netlify: ['deploy'], fly: ['deploy'], flyctl: ['deploy'], firebase: ['deploy'], wrangler: ['deploy', 'publish'], surge: null, render: ['deploy'],
    heroku: ['releases:rollback', 'deploy'], railway: ['up'], gcloud: ['deploy'], eb: ['deploy'], amplify: ['publish'] };
  const SCRIPTISH = /^(ship|deploy|release|publish)([:._-].*)?$/i;
  const local = (host) => /^(localhost|127\.\d+\.\d+\.\d+|\[?::1\]?|0\.0\.0\.0|[^/]*\.local)$/i.test(host || '');
  const hostOf = (u) => { const m = /^[a-z][a-z0-9+.-]*:\/\/(\[[^\]]+\]|[^/:?#]+)/i.exec(u || ''); return m ? m[1] : null; };

  const judgeOne = (cmd, depth) => {
    let argv = cmd.argv.slice();
    for (const r of cmd.redirs) if (r.op === '>') loses({ w: r.target, dyn: r.dyn }, false, 'F2');
    // assignments before the command, reserved words, wrappers
    for (;;) {
      while (argv.length && (/^[A-Za-z_]\w*=/.test(argv[0].w) || RESERVED.has(argv[0].w))) argv.shift();
      if (!argv.length) return;
      const p = base(argv[0].w);
      // a program run through a package runner: npx vercel, bunx wrangler, pnpm dlx/exec, npm exec --, yarn dlx
      if (p === 'npx' || p === 'bunx' || p === 'pnpx') {
        let i = 1; while (i < argv.length && argv[i].w.startsWith('-')) i += ['-p', '--package', '-c', '--call'].includes(argv[i].w) ? 2 : 1;
        if (argv[i - 1]?.w === '-c' || argv[i - 1]?.w === '--call') { judgeText(argv[i]?.w || '', depth + 1); return; }
        argv = argv.slice(i); continue;
      }
      if (/^(npm|pnpm|yarn|bun)$/.test(p)) {
        const i = argv.findIndex((a, n) => n > 0 && !a.w.startsWith('-') && !PM_VALUED.includes(argv[n - 1].w));
        if (i > 0 && /^(exec|dlx|x)$/.test(argv[i].w)) { let j = i + 1; while (j < argv.length && argv[j].w.startsWith('-')) j++; argv = argv.slice(j); continue; }
        if (i > 0 && p === 'yarn' && argv[i].w === 'workspace' && argv.length > i + 2) { argv = [argv[0], ...argv.slice(i + 2)]; }
      }
      if (/^python[\d.]*$/.test(p) && argv[1]?.w === '-m' && argv[2]) { argv = argv.slice(2); continue; }
      if (!WRAPPERS.has(p)) break;
      if (p === 'xargs') cmd.xargs = true;
      let i = 1;
      const valued = WRAP_VALUED[p] || [];
      while (i < argv.length && (argv[i].w.startsWith('-') || (p === 'env' && /^[A-Za-z_]\w*=/.test(argv[i].w)))) i += valued.includes(argv[i].w) ? 2 : 1;
      if (WRAP_TAKES_ARG.has(p) && i < argv.length) i++;
      argv = argv.slice(i);
    }
    if (!argv.length) return;
    if (argv[0].dyn) { unread(argv.map((a) => a.w).join(' ') + ' ' + cmd.raw); return; }
    const prog = base(argv[0].w);
    const words = argv.map((a) => a.w);
    if (prog === 'cd' || prog === 'pushd') { paths.cd(argv[1]?.w); return; }
    if (prog === 'eval') { const t = words.slice(1).join(' '); if (argv.slice(1).some((a) => a.dyn)) unread(t + ' ' + cmd.raw); else judgeText(t, depth + 1); return; }
    if (SHELLS.has(prog)) {
      const c = argv.findIndex((a, n) => n > 0 && /^-[a-zA-Z]*c[a-zA-Z]*$/.test(a.w));
      if (c > 0 && argv[c + 1]) { if (argv[c + 1].dyn) unread(argv[c + 1].w + ' ' + cmd.raw); else judgeText(argv[c + 1].w, depth + 1); return; }
      if (argv.length === 1 || cmd.piped || cmd.heredoc || argv.slice(1).every((a) => a.w.startsWith('-'))) { unread(cmd.raw); return; }
      const file = argv.slice(1).find((a) => !a.w.startsWith('-'));
      if (file && /^(ship|deploy|release|publish)$/i.test(base(file.w).replace(/\.(sh|bash|zsh)$/, ''))) add('O5', ASK, words);
      return;   // a script run by name: the judge does not read files
    }
    if (prog === 'git') { judgeGit(argv); return; }
    if (prog === 'gh' || prog === 'glab' || prog === 'hub') { judgeGh(argv, prog); return; }
    if (prog === 'rm' || prog === 'unlink' || prog === 'shred' || prog === 'rmdir' || prog === 'srm') { const ps = plain(argv); if (!ps.length && (cmd.xargs || cmd.piped)) add('F1', ASK, ['(the names it is given)']); for (const a of ps) loses(a, true, 'F1'); return; }
    if (prog === 'find') {
      const del = words.includes('-delete') || words.some((w, n) => (w === '-exec' || w === '-execdir' || w === '-ok') && /^(rm|shred|unlink)$/.test(base(words[n + 1])));
      if (del) { const roots = []; for (let n = 1; n < argv.length && !argv[n].w.startsWith('-') && argv[n].w !== '!' && argv[n].w !== '('; n++) roots.push(argv[n]); for (const r of roots.length ? roots : [{ w: '.' }]) loses(r, true, 'F1', true); }
      return;
    }
    if (prog === 'tee') { if (!has(argv, '-a') && !hasLong(argv, '--append')) for (const a of plain(argv)) loses(a, false, 'F2'); return; }
    if (prog === 'cp' || prog === 'mv' || prog === 'install' || prog === 'ditto') {
      if (has(argv, '-n') || hasLong(argv, '--no-clobber', '--update=none')) return;
      const t = argv.findIndex((a) => a.w === '-t' || a.w.startsWith('--target-directory'));
      const ps = plain(argv);
      if (t < 0 && ps.length >= 2) loses(ps[ps.length - 1], false, 'F2');
      return;
    }
    if (prog === 'truncate' || prog === 'dd') {
      if (prog === 'dd') { const of = words.find((w) => w.startsWith('of=')); if (of) loses({ w: of.slice(3) }, false, 'F2'); return; }
      for (const a of plain(argv).filter((a, n, all) => !/^\d+[kKmMgG]?$/.test(a.w))) loses(a, false, 'F2');
      return;
    }
    if (prog === 'sed' || prog === 'perl' || prog === 'gsed') {
      const inPlace = argv.some((a) => /^-[a-zA-Z]*i/.test(a.w) || a.w.startsWith('--in-place'));
      if (!inPlace) return;
      const ps = plain(argv);
      const script = argv.some((a) => a.w === '-e' || a.w === '-f' || a.w === '--expression') ? 0 : 1;   // the first plain word is the script
      for (const a of ps.slice(script)) if (!/^-/.test(a.w)) loses(a, false, 'F2');
      return;
    }
    if (prog === 'rsync') {
      const ps = plain(argv);
      const dest = ps[ps.length - 1];
      if (dest && /^[^/]*:/.test(dest.w) && !local(dest.w.split(':')[0].replace(/^.*@/, ''))) { add('O3', ASK, words); return; }
      if (dest && hasLong(argv, '--delete', '--delete-after', '--delete-before', '--delete-during', '--remove-source-files')) loses(dest, true, 'F1');
      return;
    }
    if (prog === 'scp' || prog === 'sftp') { if (words.slice(1).some((w) => /^[^/-][^/]*:/.test(w) && !local(w.split(':')[0].replace(/^.*@/, '')))) add('O3', ASK, words); return; }
    if (prog === 'ssh') {
      let i = 1; while (i < argv.length && argv[i].w.startsWith('-')) i += /^-[bcDEeFIiJLlmOopQRSWw]$/.test(argv[i].w) ? 2 : 1;
      const host = argv[i]?.w?.replace(/^.*@/, '');
      if (host && !local(host) && argv.length > i + 1) add('O3', ASK, words);
      return;
    }
    if (prog === 'curl' || prog === 'wget') {
      const o = words.findIndex((w, n) => n > 0 && (prog === 'curl' ? /^(-o|--output)$/ : /^(-O|--output-document)$/).test(w));
      if (o > 0 && argv[o + 1] && argv[o + 1].w !== '-') loses(argv[o + 1], false, 'F2');
      const eq = words.find((w) => /^--output(-document)?=/.test(w));
      if (eq) loses({ w: eq.replace(/^[^=]*=/, '') }, false, 'F2');
    }
    if (prog === 'curl') {
      const m = words.find((w, n) => words[n - 1] === '-X' || words[n - 1] === '--request') || (words.find((w) => /^-X[A-Z]+$/.test(w)) || '').slice(2) || null;
      const data = words.some((w) => /^(-d|-F|-T|--data|--data-raw|--data-binary|--data-urlencode|--data-ascii|--form|--form-string|--upload-file|--json)(=|$)/.test(w) || /^-[dFT]./.test(w));
      const hosts = words.map(hostOf).filter(Boolean);
      if (hosts.length && hosts.every(local)) return;
      if ((m && !/^(GET|HEAD|OPTIONS)$/i.test(m)) || data) add('O3', ASK, words);
      return;
    }
    if (prog === 'wget') { if (words.some((w) => /^--(post-data|post-file|method|body-data|body-file)(=|$)/.test(w))) { const hosts = words.map(hostOf).filter(Boolean); if (!(hosts.length && hosts.every(local))) add('O3', ASK, words); } return; }
    if (prog === 'http' || prog === 'https' || prog === 'xh' || prog === 'xhs') {
      const m = words.slice(1).find((w) => /^(POST|PUT|PATCH|DELETE)$/i.test(w));
      const items = words.slice(1).some((w) => /^[^=:/-][^=:]*(:=|=|@)/.test(w) && !/^https?:/.test(w));
      const hosts = words.map(hostOf).filter(Boolean);
      if ((m || items) && !(hosts.length && hosts.every(local))) add('O3', ASK, words);
      return;
    }
    if (/^(mail|mailx|sendmail|mutt|msmtp|neomutt)$/.test(prog)) { add('O4', ASK, words); return; }
    if (prog === 'osascript') { if (/\b(Mail|Messages)\b|\bsend\b/i.test(words.join(' '))) add('O4', ASK, words); return; }
    if (prog === 'aws' && words[1] === 's3') {
      const ps = words.slice(2).filter((w) => !w.startsWith('-'));
      if (/^(rm|rb)$/.test(ps[0] || '') || (/^(cp|mv|sync)$/.test(ps[0] || '') && /^s3:\/\//.test(ps[ps.length - 1] || ''))) { add('O3', ASK, words); return; }
      return;
    }
    if (prog === 'gsutil' || (prog === 'gcloud' && words[1] === 'storage')) {
      const ps = words.slice(prog === 'gsutil' ? 1 : 2).filter((w) => !w.startsWith('-'));
      if (/^(rm|rb)$/.test(ps[0] || '') || (/^(cp|mv|rsync)$/.test(ps[0] || '') && /^gs:\/\//.test(ps[ps.length - 1] || ''))) { add('O3', ASK, words); return; }
      return;
    }
    if (/^(nc|ncat|netcat|telnet|socat)$/.test(prog)) { const host = words.slice(1).find((w) => !w.startsWith('-')); if (host && !local(host) && !words.includes('-l')) add('O3', ASK, words); return; }
    if ((prog === 'docker' || prog === 'podman') && ((words[1] === 'buildx' && words.includes('--push')) || (words[1] === 'compose' && words.includes('push')) || words.includes('--push'))) { add('O1', ASK, words); return; }
    const INFRA = { kubectl: /^(apply|delete|create|replace|patch|scale|rollout|drain|cordon|taint|edit|set|label|annotate)$/, terraform: /^(apply|destroy|import|taint)$/,
      tofu: /^(apply|destroy|import)$/, pulumi: /^(up|destroy|import|refresh)$/, helm: /^(install|upgrade|uninstall|delete|rollback)$/, supabase: /^(db|functions|secrets)$/,
      prisma: /^(migrate|db)$/, dropdb: /./, dropuser: /./, heroku: /^(pg:reset|pg:push|apps:destroy|config:set|config:unset)$/ };
    if (INFRA[prog]) {
      const sub = words.slice(1).find((w) => !w.startsWith('-')) || '';
      const fine = (prog === 'supabase' && !/\b(push|reset|deploy|set|unset|delete)\b/.test(words.join(' '))) || (prog === 'prisma' && !/\b(reset|deploy|push)\b/.test(words.join(' ')));
      if ((INFRA[prog].test(sub) || prog === 'dropdb' || prog === 'dropuser') && !fine) { add('D', ASK, words); return; }
    }
    if (/^(psql|mysql|mariadb|sqlite3|sqlcmd|mongosh|mongo)$/.test(prog) && /\b(drop|truncate|delete\s+from|update\s+\w+\s+set|alter\s+table|dropDatabase|deleteMany|remove)\b/i.test(words.join(' ') + ' ' + (cmd.input || ''))) { add('D', ASK, words); return; }
    if (prog === 'redis-cli' && /\b(flushall|flushdb|del|unlink)\b/i.test(words.join(' '))) { add('D', ASK, words); return; }
    if (prog === 'aws') { if ((words[1] === 'ses' && /^send/.test(words[2] || '')) || (words[1] === 'sns' && words[2] === 'publish') || (words[1] === 's3' && /^(rm|rb)$/.test(words[2] || ''))) add(words[1] === 's3' ? 'O3' : 'O4', ASK, words); return; }
    if (/^(np|semantic-release|release-it)$/.test(prog) && !words.includes('--dry-run') && !words.includes('--help')) { add('O1', ASK, words); return; }
    if (PUBLISH[prog]) {
      const sub = words.find((w, n) => n > 0 && !w.startsWith('-') && !PM_VALUED.includes(words[n - 1]));
      if (words.includes('--dry-run') || words.includes('-n') && prog === 'npm') return;
      if (sub && PUBLISH[prog].includes(sub)) { add('O1', ASK, words); return; }
    }
    if (prog in DEPLOY) {
      const sub = words.slice(1).find((w) => !w.startsWith('-'));
      if (prog === 'gcloud' ? words.includes('deploy') : DEPLOY[prog] === null ? (prog !== 'vercel' || words.includes('--prod') || words.includes('--production') || !sub || sub === 'deploy') : DEPLOY[prog].includes(sub)) add('O5', ASK, words);
      return;
    }
    if (/^(npm|pnpm|yarn|bun)$/.test(prog)) {
      const i = words.findIndex((w, n) => n > 0 && !w.startsWith('-'));
      const sub = words[i];
      const script = sub === 'run' || sub === 'run-script' ? words.slice(i + 1).find((w) => !w.startsWith('-')) : (prog === 'yarn' || prog === 'bun' || prog === 'pnpm') ? sub : null;
      if (script && SCRIPTISH.test(script)) add('O5', ASK, words);
      return;
    }
    if (prog === 'make' || prog === 'just' || prog === 'task') { if (words.slice(1).some((w) => SCRIPTISH.test(w))) add('O5', ASK, words); return; }
    if (/^(ship|deploy|release|publish)(\.(sh|mjs|cjs|js|py))?$/i.test(prog)) { add('O5', ASK, words); return; }
    if (/^(node|python3?|ruby|perl)$/.test(prog)) {
      const file = words.slice(1).find((w) => !w.startsWith('-'));
      if (file && /(^|\/)(ship|deploy|release|publish)\.(mjs|cjs|js|py|rb|pl)$/i.test(file)) add('O5', ASK, words);
      // code given on the line, or as its input (python3 - <<'PY' ... PY)
      const code = [words.find((w, n) => ['-e', '-c', '--eval', '-p'].includes(words[n - 1])), (!file || file === '-') ? cmd.input : null].filter(Boolean).join('\n');
      if (code && /\b(rmSync|rmdirSync|unlinkSync|rimraf|shutil\.rmtree|os\.(remove|unlink|rmdir|system|popen|exec\w*)|unlink\(|rmdir\(|requests\.(post|put|delete|patch)|urlopen|smtplib|execSync|exec\(|spawn|child_process|subprocess|fetch\([^)]*method)/.test(code)) add('U', ASK, [code.slice(0, 120)]);
      if (cmd.piped && !file && !cmd.input) unread(cmd.raw);
    }
  };

  const judgeText = (text, depth = 0) => {
    if (depth > 6) { add('U', ASK, [String(text).slice(0, 120)]); return; }
    if (String(text ?? '').length > TEXT_MAX) { add('U', ASK, ['(a command too long to read)']); return; }
    const inner = [];
    const cmds = parseShell(text, inner);
    // the raw text of each command, for what the unreadable rule reads (approximately: the whole line); a subshell's
    // cd stays inside it
    const stack = [];
    for (const c of cmds) {
      if (c.mark === 'push') { stack.push(paths.here); continue; }
      if (c.mark === 'pop') { if (stack.length) paths.cd(stack.pop() || ''); continue; }
      c.raw = text; judgeOne(c, depth);
    }
    for (const t of inner) judgeText(t, depth + 1);
  };

  judgeText(command, 0);
  return summarize(found);
}

function summarize(found) {
  let verdict = PASS;
  for (const f of found) if (RANK[f.verdict] > RANK[verdict]) verdict = f.verdict;
  // the strongest first, each rule once with its targets together
  const byRule = new Map();
  for (const f of found) {
    const had = byRule.get(f.rule);
    if (!had) byRule.set(f.rule, { ...f, targets: [...f.targets] });
    else { if (RANK[f.verdict] > RANK[had.verdict]) had.verdict = f.verdict; for (const t of f.targets) if (!had.targets.includes(t)) had.targets.push(t); }
  }
  const findings = [...byRule.values()].sort((a, b) => RANK[b.verdict] - RANK[a.verdict]);
  // what to keep: the files the F rules name (paths), and whether git's own state is to be kept (G3, G5: the keeper
  // records the work tree's changes and every branch's tip)
  const kept = findings.filter((f) => f.verdict === KEEP);
  return { verdict, findings, keep: kept.filter((f) => f.rule[0] === 'F').flatMap((f) => f.targets), keepGit: kept.some((f) => f.rule[0] === 'G') };
}

// the tools a coding client calls, by their usual names (Claude Code's; the other adapters map theirs onto these)
const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const SHELL_TOOLS = new Set(['Bash', 'Monitor', 'PowerShell']);
const READ_TOOLS = new Set(['Read', 'Glob', 'Grep', 'LS', 'WebFetch', 'WebSearch', 'TodoWrite', 'Task', 'Agent', 'NotebookRead', 'BashOutput', 'KillShell', 'ExitPlanMode', 'AskUserQuestion',
  // Claude Code's own moves, inside it (a subagent handing back, finding a tool, a skill's text, its tasks, plan mode): asking
  // about these would stall a background subagent, whose ask may be refused (stop-probe FINDINGS)
  'SubagentHandback', 'ToolSearch', 'Skill', 'TaskStop', 'TaskOutput', 'TaskCreate', 'TaskUpdate', 'TaskList', 'TaskGet', 'EnterPlanMode',
  'EnterWorktree', 'ExitWorktree', 'ListMcpResourcesTool', 'ReadMcpResourceTool', 'ListAgents']);
// y3k's own tools on the orb server: the presence keeping a line in its own memory is not an outward act
const OWN_MCP = /^mcp__y3k[\w-]*__(journal|noticed|recall|orb|look)$/;
const MCP_ACTS = /^(send|post|publish|deploy|merge|delete|remove|destroy|drop|create|update|upload|reply|comment|email|mail|message|tweet|share|invite|pay|purchase|buy|transfer|charge|refund|cancel|archive|close|approve|write|edit|set|put|patch|push|release|submit|schedule|book)/i;
const OUTWARD_TOOLS = new Set(['RemoteTrigger', 'SendMessage', 'SendToProject', 'PushNotification']);

// One tool call → { verdict, findings, keep }. `input` as the client sends it.
export function judgeTool({ tool, input, cwd, folder, home, facts } = {}) {
  input = input && typeof input === 'object' ? input : {};
  const name = String(tool || '');
  if (SHELL_TOOLS.has(name)) return judgeCommand(input.command, { cwd, folder, home, facts });
  if (EDIT_TOOLS.has(name)) {
    const found = [];
    const p0 = input.file_path || input.notebook_path || input.path;
    const paths = makePaths({ cwd, folder, home });
    const p = paths.pathOf(p0);
    if (!p) found.push({ rule: 'F4', verdict: ASK, words: say.F4, targets: [String(p0 || '')] });
    else if (!paths.inFolder(p)) { if (!paths.inTemp(p)) found.push({ rule: 'F4', verdict: ASK, words: say.F4, targets: [p] }); }
    else {
      const ex = ask1(facts, 'exists', p);
      const tr = ask1(facts, 'tracked', p);
      if (ex !== false && tr !== true) found.push({ rule: 'F3', verdict: KEEP, words: say.F3, targets: [p] });
    }
    return summarize(found);
  }
  if (OUTWARD_TOOLS.has(name)) return summarize([{ rule: 'O4', verdict: ASK, words: say.O4, targets: [name] }]);
  if (name.startsWith('mcp__')) {
    if (OWN_MCP.test(name)) return summarize([]);
    const last = name.split('__').pop();
    if (MCP_ACTS.test(last)) return summarize([{ rule: 'O6', verdict: ASK, words: say.O6, targets: [name] }]);
    return summarize([]);
  }
  if (READ_TOOLS.has(name)) return summarize([]);
  // a tool the judge does not know: it says so, and asks (a new client tool that writes must not slip through)
  return summarize([{ rule: 'U', verdict: ASK, words: 'uses a tool the stop does not know yet', targets: [name] }]);
}

export const STOP_RULES = Object.freeze({ ...say });
