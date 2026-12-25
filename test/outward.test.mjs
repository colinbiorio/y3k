// THE OUTWARD DOOR (y3kode 0.3.35). Run:  node test/outward.test.mjs
//
// Colin, 6 Dec 2026: Orion's hands in the orb room, "with anything that changes the live site or pushes code needing
// the user's okay first." y3k-code/outward.mjs reads the folder's repository from its files (never running git in
// it), asks the person on their screen with where the work goes, and only on their yes pushes that one branch, at the
// commit the card showed, through their own gh sign-in. Here the "GitHub" is a scratch repository on this computer
// (a file:// address, through the test seam remoteFor) and gh is a stand-in (test/fakes/gh-outward.mjs): nothing
// reaches GitHub. What is checked: which remotes and branch names it takes; how it reads a repository (loose and
// packed branches, a worktree, a subfolder, the remote's order) and what it refuses to read; the card; that a yes
// pushes exactly the commit shown, and a no, no answer, a withdrawn request or an ended conversation push nothing;
// that the folder's hooks and config never run; the refusals before anyone is asked; the orb's push tool. Since the
// reader's pass (0.3.35): a merge's own files are listed, GitHub's commits the folder has not seen make the count an
// upper bound, odd worktree layouts and borrowed objects are refused, the folder's commit-graph is not read, and a push
// stopped at its time is checked with GitHub before anything is said.
import { rowsOf } from './fakes/rows.mjs';
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRANCH_RE, createOutward, parseGitHub, readRepo, WAIT_MS } from '../y3k-code/outward.mjs';
import { createOrb, PUSH_TOOL, PUSH_TOOL_ID } from '../y3k-code/orb.mjs';
import { resolveBin, run } from '../y3k-code/proc.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const here = dirname(fileURLToPath(import.meta.url));
const FAKE_GH = join(here, 'fakes', 'gh-outward.mjs');
chmodSync(FAKE_GH, 0o755);
const GIT = resolveBin('git');
assert.ok(GIT, 'git is needed for these checks');
const tmp = mkdtempSync(join(tmpdir(), 'y3k-outward-'));
const ghLog = join(tmp, 'gh.log');
// The test's own git: none of the person's config, a fixed author.
const plain = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const gitEnv = { ...plain, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
const sh = (cwd, ...a) => execFileSync(GIT, a, { cwd, env: gitEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const until = async (fn, ms = 30_000) => {   // (a busy machine took more than 8 s to a card that did come)
  const t = Date.now();
  for (;;) {
    const v = fn();
    if (v) return v;
    if (Date.now() - t > ms) assert.fail('timed out waiting');   // what it waits for is the check: never coming is a failure
    await new Promise((r) => setTimeout(r, 15));
  }
};
let made = 0;
// A folder with a repository: main on "GitHub" (the scratch remote), and a branch with commits of its own.
function makeRepo({ branch = 'feature', commits = 2, url = 'https://github.com/colinbiorio/y3k.git' } = {}) {
  made += 1;
  const dir = join(tmp, `repo${made}`);
  const remote = join(tmp, `remote${made}.git`);
  sh(tmp, 'init', '-q', '--bare', '-b', 'main', remote);
  sh(tmp, 'init', '-q', '-b', 'main', dir);
  writeFileSync(join(dir, 'README.md'), '# r\n');
  sh(dir, 'add', '.');
  sh(dir, 'commit', '-q', '-m', 'first');
  sh(dir, 'remote', 'add', 'origin', url);
  sh(dir, 'push', '-q', remote, 'main:refs/heads/main');
  sh(dir, 'checkout', '-q', '-b', branch);
  for (let i = 0; i < commits; i++) {
    writeFileSync(join(dir, `f${i}.txt`), `${i}\n`);
    sh(dir, 'add', '.');
    sh(dir, 'commit', '-q', '-m', `change ${i}`);
  }
  return { dir, remote, sha: sh(dir, 'rev-parse', 'HEAD') };
}
const remoteHas = (remote, b) => { try { return sh(remote, 'rev-parse', '--verify', '-q', `refs/heads/${b}`); } catch { return null; } };
function door({ remote, env = {}, waitMs = 8000, pushMs = 0, gitBin = GIT } = {}) {
  const events = [];
  const audit = [];
  const o = createOutward({
    tmpDir: join(tmp, 'scratch'),
    env: { ...plain, FAKE_GH_LOG: ghLog, GH_HOST: 'elsewhere.example', GH_REPO: 'someone/else', GIT_DIR: '/nowhere', GIT_OBJECT_DIRECTORY: '/nowhere/objects', GIT_WORK_TREE: '/nowhere', GIT_SSH_COMMAND: 'touch /nowhere', ...env },
    audit: { write: (kind, f) => audit.push({ kind, ...f }) },
    gitBin, ghBin: FAKE_GH,
    remoteFor: () => ({ url: `file://${remote}`, protocols: ['file'] }),
    waitMs,
    ...(pushMs ? { pushMs } : {}),
  });
  return { o, events, audit, emit: (ev) => events.push(ev) };
}
const ghCalls = () => rowsOf(ghLog);
const card = (events) => events.find((e) => e.type === 'permission.request');
const resolved = (events) => events.find((e) => e.type === 'permission.resolved');

try {
  console.log('which remotes and branches:');

  await ok('GitHub addresses in their usual forms give owner and repository; a sign-in in one is ignored', () => {
    for (const u of ['https://github.com/colinbiorio/y3k.git', 'https://github.com/colinbiorio/y3k', 'https://github.com/colinbiorio/y3k/', 'https://GitHub.com/colinbiorio/y3k.git',
      'https://x-access-token:secret@github.com/colinbiorio/y3k.git', 'https://github.com:443/colinbiorio/y3k', 'git@github.com:colinbiorio/y3k.git', 'ssh://git@github.com/colinbiorio/y3k.git', 'ssh://git@github.com:22/colinbiorio/y3k']) {
      assert.deepEqual(parseGitHub(u), { owner: 'colinbiorio', repo: 'y3k' }, u);
    }
    assert.deepEqual(parseGitHub('https://github.com/a-b/c.d_e-f.git'), { owner: 'a-b', repo: 'c.d_e-f' });
  });

  await ok('anything else is not this door\'s: other hosts, look-alikes, plain http, extra path, odd names', () => {
    for (const u of ['https://gitlab.com/colinbiorio/y3k.git', 'http://github.com/colinbiorio/y3k', 'https://github.com.evil.example/colinbiorio/y3k', 'https://github.com@evil.example/colinbiorio/y3k',
      'https://evil.example/github.com/colinbiorio/y3k', 'https://github.com/colinbiorio/y3k/tree/main', 'https://github.com/colinbiorio/..', 'https://github.com/colinbiorio', 'git@github.com:/colinbiorio/y3k',
      'gh:colinbiorio/y3k', '/Users/someone/y3k', 'file:///tmp/y3k.git', 'https://github.com/colin biorio/y3k', 'https://github.com/colinbiorio/y3k\n', '', null]) {
      assert.equal(parseGitHub(u), null, String(u));
    }
  });

  await ok('a branch name is plain characters, none of git\'s special forms', () => {
    for (const b of ['feature', 'claude/outward-door', 'a.b_c-1', 'x/y/z', 'v0.3.35']) assert.ok(BRANCH_RE.test(b), b);
    for (const b of ['', '-x', '.x', 'a..b', 'a//b', 'a/.b', 'a.lock', 'a.lock/b', 'HEAD', 'a/', 'a.', 'a b', 'a~1', 'a^', 'a:b', '@{x}', 'a\\b', 'é', 'a*', 'x'.repeat(201)]) assert.ok(!BRANCH_RE.test(b), JSON.stringify(b));
  });

  console.log('reading a repository from its files:');
  const rd = (folder, branch = null) => readRepo(folder, { branch, gitBin: GIT, env: gitEnv, cwd: tmp });

  await ok('a repository on a branch: its branch, the commit, the remote and its address', async () => {
    const r = makeRepo();
    const got = await rd(r.dir);
    assert.equal(got.error, undefined, got.error);
    assert.equal(got.branch, 'feature');
    assert.equal(got.sha, r.sha);
    assert.equal(got.remote, 'origin');
    assert.equal(got.url, 'https://github.com/colinbiorio/y3k.git');
    assert.ok(got.objects.endsWith(join('.git', 'objects')));
    // from a folder inside it, the same repository
    mkdirSync(join(r.dir, 'deep', 'er'), { recursive: true });
    assert.equal((await rd(join(r.dir, 'deep', 'er'))).top, got.top);
  });

  await ok('packed branches read the same; a named branch other than the one checked out; a detached HEAD needs a name', async () => {
    const r = makeRepo();
    sh(r.dir, 'branch', 'other', 'main');
    sh(r.dir, 'pack-refs', '--all');
    assert.ok(!existsSync(join(r.dir, '.git', 'refs', 'heads', 'feature')));
    assert.equal((await rd(r.dir)).sha, r.sha);
    assert.equal((await rd(r.dir, 'other')).sha, sh(r.dir, 'rev-parse', 'main'));
    sh(r.dir, 'checkout', '-q', '--detach');
    assert.match((await rd(r.dir)).error, /detached/);
    assert.equal((await rd(r.dir, 'feature')).sha, r.sha);
    assert.match((await rd(r.dir, 'nope')).error, /no branch nope/);
    assert.match((await rd(r.dir, 'a..b')).error, /not a branch name/);
  });

  await ok('a branch that names another, or is a link, is refused', async () => {
    const r = makeRepo();
    sh(r.dir, 'symbolic-ref', 'refs/heads/alias', 'refs/heads/feature');
    assert.match((await rd(r.dir, 'alias')).error, /not a plain branch/);
    symlinkSync(join(r.dir, '.git', 'refs', 'heads', 'feature'), join(r.dir, '.git', 'refs', 'heads', 'linked'));
    assert.match((await rd(r.dir, 'linked')).error, /a link/);
  });

  await ok('the remote, in git\'s order: pushRemote, pushDefault, the branch\'s remote, origin; a push address wins; two are refused', async () => {
    const r = makeRepo();
    sh(r.dir, 'remote', 'add', 'up', 'git@github.com:someone/up.git');
    sh(r.dir, 'remote', 'add', 'mine', 'https://github.com/colinbiorio/mine');
    sh(r.dir, 'remote', 'add', 'pd', 'https://github.com/colinbiorio/pd');
    sh(r.dir, 'config', 'branch.feature.remote', 'up');
    assert.equal((await rd(r.dir)).remote, 'up');
    sh(r.dir, 'config', 'remote.pushDefault', 'pd');
    assert.equal((await rd(r.dir)).remote, 'pd');
    sh(r.dir, 'config', 'branch.feature.pushRemote', 'mine');
    const got = await rd(r.dir);
    assert.equal(got.remote, 'mine');
    assert.equal(got.url, 'https://github.com/colinbiorio/mine');
    sh(r.dir, 'config', 'remote.mine.pushurl', 'https://github.com/colinbiorio/mine-push');
    assert.equal((await rd(r.dir)).url, 'https://github.com/colinbiorio/mine-push');
    sh(r.dir, 'config', '--add', 'remote.mine.pushurl', 'https://github.com/colinbiorio/second');
    assert.match((await rd(r.dir)).error, /more than one place/);
    sh(r.dir, 'config', 'branch.feature.pushRemote', '.');
    assert.match((await rd(r.dir)).error, /not one this door pushes to/);
  });

  await ok('a linked worktree reads through its repository; a .git file its repository does not name back is refused', async () => {
    const r = makeRepo();
    const wt = join(tmp, `wt${made}`);
    sh(r.dir, 'worktree', 'add', '-q', '-b', 'side', wt, 'main');
    writeFileSync(join(wt, 'side.txt'), 's\n');
    sh(wt, 'add', '.');
    sh(wt, 'commit', '-q', '-m', 'side work');
    const got = await rd(wt);
    assert.equal(got.error, undefined, got.error);
    assert.equal(got.branch, 'side');
    assert.equal(got.sha, sh(wt, 'rev-parse', 'HEAD'));
    assert.equal(got.top, wt);
    // a folder whose .git file points into another repository's worktree record, which names a different folder
    const forged = join(tmp, `forged${made}`);
    mkdirSync(forged);
    writeFileSync(join(forged, '.git'), `gitdir: ${join(r.dir, '.git', 'worktrees', 'wt' + made)}\n`);
    assert.match((await rd(forged)).error, /does not name this one back/);
    const submod = join(tmp, `submod${made}`);
    mkdirSync(submod);
    writeFileSync(join(submod, '.git'), `gitdir: ${join(r.dir, '.git')}\n`);
    assert.match((await rd(submod)).error, /does not name this one back/);
    // only the layout git makes for a worktree: a record the folder lays out itself (inside it), one outside any
    // repository's worktrees folder, or one under another worktrees folder could aim the door at another repository
    const fake = (name, recOf) => {
      const f = join(tmp, `${name}${made}`);
      mkdirSync(f, { recursive: true });
      const rec = recOf(f);
      mkdirSync(rec, { recursive: true });
      writeFileSync(join(f, '.git'), `gitdir: ${rec}\n`);
      writeFileSync(join(rec, 'gitdir'), `${join(f, '.git')}\n`);
      writeFileSync(join(rec, 'commondir'), `${join(r.dir, '.git')}\n`);
      writeFileSync(join(rec, 'HEAD'), 'ref: refs/heads/feature\n');
      return f;
    };
    for (const [name, recOf] of [['inside', (f) => join(f, 'own', 'worktrees', 'x')], ['odd', () => join(tmp, `odd${made}`, 'x')], ['other', () => join(tmp, `otherwt${made}`, 'worktrees', 'x')]]) {
      assert.match((await rd(fake(name, recOf))).error || 'read through', /laid out in a way git does not make for a worktree/, name);
    }
    // the worktree's own config counts when git's extension says yes in any of git's spellings, and not otherwise
    sh(r.dir, 'config', 'remote.up.url', 'https://github.com/colinbiorio/other.git');
    sh(r.dir, 'config', '--file', join(r.dir, '.git', 'worktrees', 'wt' + made, 'config.worktree'), 'remote.pushDefault', 'up');
    for (const [v, want] of [['1', 'up'], ['yes', 'up'], ['On', 'up'], ['2', 'up'], ['true', 'up'], ['0', 'origin'], ['false', 'origin']]) {
      sh(r.dir, 'config', 'extensions.worktreeConfig', v);
      const w = await rd(wt);
      assert.equal(w.error, undefined, w.error);
      assert.equal(w.remote, want, `extensions.worktreeConfig = ${v}`);
    }
  });

  await ok('what it cannot read for certain is refused: a linked .git, reftable, shallow, partial, LFS, SHA-256, borrowed objects, no repository', async () => {
    const r = makeRepo();
    const linked = join(tmp, `linked${made}`);
    mkdirSync(linked);
    symlinkSync(join(r.dir, '.git'), join(linked, '.git'));
    assert.match((await rd(linked)).error, /a link to somewhere else/);
    const rt = join(tmp, `reftable${made}`);
    sh(tmp, 'init', '-q', '--ref-format=reftable', rt);
    assert.match((await rd(rt)).error, /reftable/);
    const sw = makeRepo();
    writeFileSync(join(sw.dir, '.git', 'shallow'), `${sw.sha}\n`);
    assert.match((await rd(sw.dir)).error, /shallow/);
    const pc = makeRepo();
    sh(pc.dir, 'config', 'extensions.partialClone', 'origin');
    assert.match((await rd(pc.dir)).error, /partial clone/);
    const lfs = makeRepo();
    writeFileSync(join(lfs.dir, '.gitattributes'), '*.psd filter=lfs diff=lfs merge=lfs -text\n');
    assert.match((await rd(lfs.dir)).error, /Git LFS/);
    const s256 = join(tmp, `sha256-${made}`);
    sh(tmp, 'init', '-q', '--object-format=sha256', s256);
    assert.match((await rd(s256)).error, /SHA-256/);
    const alt = makeRepo();
    mkdirSync(join(alt.dir, '.git', 'objects', 'info'), { recursive: true });
    writeFileSync(join(alt.dir, '.git', 'objects', 'info', 'alternates'), `${join(sw.dir, '.git', 'objects')}\n`);
    assert.match((await rd(alt.dir)).error, /borrows objects from another one/);
    rmSync(join(alt.dir, '.git', 'objects', 'info', 'alternates'));
    writeFileSync(join(alt.dir, '.git', 'objects', 'info', 'http-alternates'), 'https://example.com/objects\n');
    assert.match((await rd(alt.dir)).error, /borrows objects/);
    const none = join(tmp, `none${made}`);
    mkdirSync(none);
    const got = await rd(none);
    assert.ok(got.error, 'a folder in no repository is refused');
  });

  console.log('the card, and the yes:');

  await ok('the card says where it goes, on the screen the person is at; their yes pushes exactly that commit, nothing else', async () => {
    const r = makeRepo();
    const d = door({ remote: r.remote });
    const going = d.o.push({ sid: 's1', folder: r.dir, emit: d.emit }, {});
    const c = await until(() => card(d.events));
    assert.equal(c.tool, 'GitHub');
    assert.equal(c.kind, 'bash');
    assert.equal(c.door, 'push', 'marked as the door\'s, so a screen shows its words and Enter does not allow it');
    assert.equal(c.title, 'Public · colinbiorio/y3k: push 2 commits on feature');
    assert.match(c.requestId, /^out-[0-9a-f]{12}$/);
    assert.equal(c.preview.command, `git push https://github.com/colinbiorio/y3k.git ${r.sha.slice(0, 7)}:refs/heads/feature`);
    assert.equal(c.preview.cwd, r.dir);
    assert.deepEqual(c.suggestions, []);
    assert.equal(c.risk, 'network');
    assert.match(c.reason, /Commits: [0-9a-f]{7,} change 1; [0-9a-f]{7,} change 0\./);
    assert.match(c.reason, /Files: f\d\.txt, f\d\.txt\./);
    assert.match(c.reason, /new on GitHub/);
    assert.match(c.reason, /Nothing is forced or deleted, and main is not touched\./);
    assert.deepEqual({ ...c.input, commit: null }, { repository: 'colinbiorio/y3k', visibility: 'public', branch: 'feature', commit: null, commits: 2, base: 'main', pullRequest: null });
    assert.equal(c.input.commit, r.sha);
    assert.ok(d.o.owns(c.requestId));
    assert.equal(remoteHas(r.remote, 'feature'), null, 'nothing goes before the yes');
    // a commit made while the card waits does not ride along: the yes was for the one shown
    writeFileSync(join(r.dir, 'late.txt'), 'late\n');
    sh(r.dir, 'add', '.');
    sh(r.dir, 'commit', '-q', '-m', 'late');
    assert.deepEqual(d.o.answer({ sid: 's1', requestId: c.requestId, decision: 'allow', scope: 'always' }), { ok: true });
    const res = await going;
    assert.equal(res.ok, true, res.text);
    assert.match(res.text, /^Pushed 2 commits on feature to colinbiorio\/y3k \(public\) at [0-9a-f]{7}, with the person's yes\./);
    assert.equal(remoteHas(r.remote, 'feature'), r.sha);
    assert.deepEqual(resolved(d.events), { type: 'permission.resolved', requestId: c.requestId, decision: 'allow', scope: 'once', by: 'user' });
    assert.equal(d.o.owns(c.requestId), false);
    assert.equal(d.audit.length, 1);
    assert.equal(d.audit[0].kind, 'door.push');
    assert.equal(d.audit[0].decision, 'allow');
    assert.equal(d.audit[0].pushed, true);
    assert.equal(d.audit[0].commit, r.sha);
    assert.deepEqual(readdirSync(join(tmp, 'scratch')), [], 'its scratch repository is gone');
    // and the next push carries only what is new
    const d2 = door({ remote: r.remote });
    const again = d2.o.push({ sid: 's1', folder: r.dir, emit: d2.emit }, {});
    const c2 = await until(() => card(d2.events));
    assert.equal(c2.title, 'Public · colinbiorio/y3k: push 1 commit on feature');
    assert.doesNotMatch(c2.reason, /new on GitHub/);
    d2.o.answer({ sid: 's1', requestId: c2.requestId, decision: 'allow' });
    assert.equal((await again).ok, true);
    assert.equal(remoteHas(r.remote, 'feature'), sh(r.dir, 'rev-parse', 'HEAD'));
  });

  await ok('gh is handed none of git\'s variables and no other host or repository; git is handed none either', async () => {
    const calls = ghCalls();
    assert.ok(calls.length >= 4);
    for (const c of calls) {
      assert.equal(c.host, null);
      assert.equal(c.repo, null);
      assert.deepEqual(c.git, []);
      assert.equal(c.prompt, '1');
      assert.equal(c.ceiling, join(tmp, 'scratch'), 'gh\'s own git looks no higher than its scratch folder');
    }
    assert.deepEqual(calls[0].a, ['auth', 'status', '--hostname', 'github.com']);
    assert.deepEqual(calls[1].a.slice(0, 3), ['repo', 'view', 'colinbiorio/y3k']);
  });

  await ok('a pull request is part of the same yes: into the default branch, with its title and words', async () => {
    const r = makeRepo({ branch: 'claude/door' });
    rmSync(ghLog, { force: true });
    const d = door({ remote: r.remote });
    const going = d.o.push({ sid: 's2', folder: r.dir, emit: d.emit }, { pr_title: 'The outward door', pr_body: 'Why:\n- one\n- two' });
    const c = await until(() => card(d.events));
    assert.equal(c.title, 'Public · colinbiorio/y3k: push 2 commits on claude/door, then open a pull request into main');
    assert.match(c.preview.command, / && gh pr create --base main --head claude\/door$/);
    assert.match(c.reason, /Pull request: “The outward door”\./);
    assert.deepEqual(c.input.pullRequest, { title: 'The outward door' });
    d.o.answer({ sid: 's2', requestId: c.requestId, decision: 'allow' });
    const res = await going;
    assert.equal(res.ok, true, res.text);
    assert.match(res.text, /Opened a pull request into main: https:\/\/github\.com\/colinbiorio\/y3k\/pull\/7\./);
    const create = ghCalls().find((x) => x.a[0] === 'pr' && x.a[1] === 'create');
    assert.equal(create.ceiling, join(tmp, 'scratch'));
    assert.deepEqual(create.a, ['pr', 'create', '--repo', 'colinbiorio/y3k', '--head', 'claude/door', '--base', 'main', '--title', 'The outward door', '--body', 'Why:\n- one\n- two']);
    assert.equal(d.audit[0].prUrl, 'https://github.com/colinbiorio/y3k/pull/7');
  });

  await ok('one already open is not opened again; with nothing new, only the pull request is asked for', async () => {
    const r = makeRepo();
    rmSync(ghLog, { force: true });
    const d = door({ remote: r.remote, env: { FAKE_GH_PRS: JSON.stringify([{ number: 3, url: 'https://github.com/someone/y3k/pull/3', isCrossRepository: true }, { number: 5, url: 'https://github.com/colinbiorio/y3k/pull/5', isCrossRepository: false }]) } });
    const going = d.o.push({ sid: 's3', folder: r.dir, emit: d.emit }, { pr_title: 'More' });
    const c = await until(() => card(d.events));
    assert.equal(c.title, 'Public · colinbiorio/y3k: push 2 commits on feature');
    assert.match(c.reason, /pull request #5 is open already/);
    d.o.answer({ sid: 's3', requestId: c.requestId, decision: 'allow' });
    const res = await going;
    assert.equal(res.ok, true, res.text);
    assert.match(res.text, /pull request #5 \(https:\/\/github\.com\/colinbiorio\/y3k\/pull\/5\) was open already/);
    assert.ok(!ghCalls().some((x) => x.a[1] === 'create'));
    // the branch is on GitHub now, at the same commit: a pull request alone
    const d2 = door({ remote: r.remote });
    const prOnly = d2.o.push({ sid: 's3', folder: r.dir, emit: d2.emit }, { pr_title: 'Now' });
    const c2 = await until(() => card(d2.events));
    assert.equal(c2.title, 'Public · colinbiorio/y3k: open a pull request from feature into main');
    assert.equal(c2.preview.command, 'gh pr create --repo colinbiorio/y3k --base main --head feature');
    d2.o.answer({ sid: 's3', requestId: c2.requestId, decision: 'allow' });
    const res2 = await prOnly;
    assert.equal(res2.ok, true, res2.text);
    assert.match(res2.text, /^Opened a pull request/);
    // and with nothing new and no pull request asked for, nobody is asked
    const d3 = door({ remote: r.remote });
    const none = await d3.o.push({ sid: 's3', folder: r.dir, emit: d3.emit }, {});
    assert.equal(none.ok, false);
    assert.match(none.text, /Nothing new to push: feature on colinbiorio\/y3k is already at [0-9a-f]{7}\./);
    assert.equal(card(d3.events), undefined);
  });

  await ok('the card lists what goes up: a merge\'s own files too, and no character that turns the words around', async () => {
    const r = makeRepo();
    // a side branch merged in, with a file the merge itself adds (in neither parent)
    sh(r.dir, 'checkout', '-q', '-b', 'side', 'main');
    writeFileSync(join(r.dir, 'side.txt'), 's\n');
    sh(r.dir, 'add', '.');
    sh(r.dir, 'commit', '-q', '-m', 'side');
    sh(r.dir, 'checkout', '-q', 'feature');
    sh(r.dir, 'merge', '-q', '--no-ff', '--no-commit', 'side');
    writeFileSync(join(r.dir, 'inside-merge.sh'), 'x\n');
    sh(r.dir, 'add', '.');
    sh(r.dir, 'commit', '-q', '-m', 'merge side‮ hs.txt');
    const d = door({ remote: r.remote });
    const going = d.o.push({ sid: 's4m', folder: r.dir, emit: d.emit }, {});
    const c = await until(() => card(d.events));
    assert.equal(c.title, 'Public · colinbiorio/y3k: push 4 commits on feature');
    assert.match(c.reason, /inside-merge\.sh/, 'a file the merge itself adds is listed');
    assert.match(c.reason, /side\.txt/);
    assert.match(c.reason, /[0-9a-f]{7,} merge side hs\.txt;/);
    assert.ok(!/[​-‏‪-‮⁠-⁩﻿]/.test(c.reason + c.title), 'no format character reaches the card');
    d.o.answer({ sid: 's4m', requestId: c.requestId, decision: 'deny' });
    await going;
  });

  await ok('the folder\'s own notes about its objects are not read: no commit-graph, multi-pack index or bitmaps', async () => {
    const r = makeRepo();
    const log = join(tmp, `gitargs${made}.log`);
    const wrap = join(tmp, `gitwrap${made}.sh`);
    writeFileSync(wrap, `#!/bin/sh\nprintf '%s\\n' "$*" >> '${log}'\nexec '${GIT}' "$@"\n`, { mode: 0o755 });
    const d = door({ remote: r.remote, gitBin: wrap });
    const going = d.o.push({ sid: 's4g', folder: r.dir, emit: d.emit }, {});
    const c = await until(() => card(d.events));
    d.o.answer({ sid: 's4g', requestId: c.requestId, decision: 'allow' });
    const res = await going;
    assert.equal(res.ok, true, res.text);
    const lines = readFileSync(log, 'utf8').trim().split('\n');
    const inScratch = lines.filter((l) => / --git-dir /.test(l));
    assert.ok(inScratch.length >= 5, `it reads through its scratch repository (${inScratch.length})`);
    for (const l of inScratch) assert.match(l, /-c core\.commitGraph=false -c core\.multiPackIndex=false --git-dir /, l);
    assert.match(lines.find((l) => / push /.test(l)) || '', /-c pack\.useBitmaps=false /);
  });

  await ok('a push stopped at its time is checked with GitHub: there is pushed, not there is said plainly', async () => {
    const gone = (pid) => () => { try { process.kill(pid, 0); return false; } catch { return true; } };
    for (const when of ['post-receive', 'pre-receive']) {
      const r = makeRepo();
      const pidFile = join(tmp, `hook${made}.pid`);
      // GitHub's side keeps the push waiting: after the branch is updated (post-receive), or before (pre-receive)
      writeFileSync(join(r.remote, 'hooks', when), `#!/bin/sh\necho $$ > '${pidFile}'\nsleep 8\n`, { mode: 0o755 });
      const d = door({ remote: r.remote, pushMs: 1500 });
      const going = d.o.push({ sid: 's4t', folder: r.dir, emit: d.emit }, {});
      const c = await until(() => card(d.events));
      d.o.answer({ sid: 's4t', requestId: c.requestId, decision: 'allow' });
      const t0 = Date.now();
      const res = await going;
      assert.ok(Date.now() - t0 < 6000, `${when}: it does not wait for the hook`);
      if (when === 'post-receive') {
        assert.equal(res.ok, true, res.text);
        assert.match(res.text, /^Pushed 2 commits on feature to colinbiorio\/y3k \(public\) at [0-9a-f]{7}, with the person's yes \(git's own answer did not come back in time, but GitHub shows the branch there\)\./);
        assert.equal(remoteHas(r.remote, 'feature'), r.sha);
        assert.equal(d.audit[0].pushed, true);
      } else {
        assert.equal(res.ok, false);
        assert.match(res.text, /^The push did not go through: it took too long and was stopped, and GitHub did not show feature at [0-9a-f]{7} just after \(look on GitHub before trying again\)\. Nothing was forced or deleted\./);
        assert.equal(remoteHas(r.remote, 'feature'), null);
        assert.equal(d.audit[0].pushed, false);
      }
      // and what it started on the way, the hook included, was stopped with it
      await until(gone(Number(readFileSync(pidFile, 'utf8'))), 3000);
    }
  });

  await ok('run with group: at its time the whole group is stopped, and it settles even if something left holds its pipes', async () => {
    const gone = (pid) => () => { try { process.kill(pid, 0); return false; } catch { return true; } };
    let t0 = Date.now();
    const r1 = await run('/bin/sh', ['-c', 'sleep 30 & echo $!; wait'], { timeout: 300, group: true });
    assert.equal(r1.timedOut, true);
    assert.ok(Date.now() - t0 < 2000, 'it settles when the group is stopped');
    await until(gone(Number(r1.stdout.trim())), 3000);
    // a grandchild in a session of its own, holding the pipe: settled 2 s after the time, not when it ends
    const holder = "const c = require('child_process').spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], { detached: true, stdio: ['ignore', 'inherit', 'ignore'] }); console.log(c.pid); setTimeout(() => {}, 20000);";
    t0 = Date.now();
    const r2 = await run(process.execPath, ['-e', holder], { timeout: 300, group: true });
    const took = Date.now() - t0;
    const held = Number(r2.stdout.trim());
    try { process.kill(held, 'SIGKILL'); } catch { /* gone */ }
    assert.equal(r2.timedOut, true);
    assert.equal(r2.code, null);
    assert.ok(held > 0 && took >= 2000 && took < 4500, `settled by the grace (${took} ms)`);
    // a plain run is as it was: no timedOut field
    assert.deepEqual(await run('/bin/sh', ['-c', 'echo hi'], { group: true }), { code: 0, stdout: 'hi\n', stderr: '' });
    assert.deepEqual(await run('/bin/sh', ['-c', 'echo hi']), { code: 0, stdout: 'hi\n', stderr: '' });
  });

  await ok('a no, no answer, a withdrawn request and an ended conversation push nothing', async () => {
    const r = makeRepo();
    const d = door({ remote: r.remote });
    const going = d.o.push({ sid: 's4', folder: r.dir, emit: d.emit }, {});
    const c = await until(() => card(d.events));
    assert.deepEqual(d.o.answer({ sid: 'someone-else', requestId: c.requestId, decision: 'allow' }), { ok: false, error: 'That request is no longer waiting.' });
    assert.ok(d.o.owns(c.requestId), 'another conversation\'s answer does not touch it');
    d.o.answer({ sid: 's4', requestId: c.requestId, decision: 'deny' });
    const res = await going;
    assert.equal(res.ok, false);
    assert.match(res.text, /said no; nothing was pushed/);
    assert.deepEqual(resolved(d.events), { type: 'permission.resolved', requestId: c.requestId, decision: 'deny', scope: 'once', by: 'user' });
    assert.equal(d.audit[0].decision, 'deny');
    assert.equal(remoteHas(r.remote, 'feature'), null);

    const slow = door({ remote: r.remote, waitMs: 250 });
    const t = await slow.o.push({ sid: 's4', folder: r.dir, emit: slow.emit }, {});
    assert.match(t.text, /No answer came in time/);
    assert.deepEqual(resolved(slow.events), { type: 'permission.resolved', requestId: card(slow.events).requestId, decision: 'cancelled', by: 'cancelled' });

    const ac = new AbortController();
    const w = door({ remote: r.remote });
    const wg = w.o.push({ sid: 's4', folder: r.dir, emit: w.emit }, {}, { signal: ac.signal });
    await until(() => card(w.events));
    ac.abort();
    assert.match((await wg).text, /withdrawn/);
    assert.equal(resolved(w.events).decision, 'cancelled');

    const e = door({ remote: r.remote });
    const eg = e.o.push({ sid: 's4', folder: r.dir, emit: e.emit }, {});
    const ec = await until(() => card(e.events));
    e.o.cancel('other');
    assert.ok(e.o.owns(ec.requestId));
    e.o.cancel('s4');
    assert.match((await eg).text, /withdrawn/);
    assert.equal(remoteHas(r.remote, 'feature'), null, 'still nothing on GitHub');

    const gone = new AbortController();
    gone.abort();
    const g = door({ remote: r.remote });
    assert.match((await g.o.push({ sid: 's4', folder: r.dir, emit: g.emit }, {}, { signal: gone.signal })).text, /withdrawn before the person was asked/);
    assert.equal(card(g.events), undefined);

    // a stop while it still reads GitHub: no card is shown after it, and another conversation's stop changes nothing
    const q = door({ remote: r.remote });
    const qg = q.o.push({ sid: 's4', folder: r.dir, emit: q.emit }, {});
    q.o.cancel('other');
    q.o.cancel('s4');
    assert.match((await qg).text, /withdrawn before the person was asked/);
    assert.equal(card(q.events), undefined, 'a card after the stop');
    const q2 = q.o.push({ sid: 's4', folder: r.dir, emit: q.emit }, {});
    const q2c = await until(() => card(q.events));
    q.o.answer({ sid: 's4', requestId: q2c.requestId, decision: 'deny' });
    assert.match((await q2).text, /said no/, 'the stop outlived its push');
    assert.equal(remoteHas(r.remote, 'feature'), null);
  });

  await ok('one push at a time for a conversation', async () => {
    const r = makeRepo();
    const d = door({ remote: r.remote });
    const first = d.o.push({ sid: 's5', folder: r.dir, emit: d.emit }, {});
    const c = await until(() => card(d.events));
    const second = await d.o.push({ sid: 's5', folder: r.dir, emit: d.emit }, {});
    assert.match(second.text, /already under way/);
    assert.equal(d.events.filter((x) => x.type === 'permission.request').length, 1);
    d.o.answer({ sid: 's5', requestId: c.requestId, decision: 'deny' });
    await first;
  });

  await ok('the folder\'s hooks and config never run, before or after the yes', async () => {
    const r = makeRepo();
    const mark = (n) => join(tmp, `ran-${made}-${n}`);
    const hook = (n) => `#!/bin/sh\ntouch '${mark(n)}'\n`;
    writeFileSync(join(r.dir, '.git', 'hooks', 'pre-push'), hook('pre-push'), { mode: 0o755 });
    writeFileSync(join(r.dir, '.git', 'hooks', 'reference-transaction'), hook('reftx'), { mode: 0o755 });
    mkdirSync(join(r.dir, 'hooks2'));
    writeFileSync(join(r.dir, 'hooks2', 'pre-push'), hook('hookspath'), { mode: 0o755 });
    writeFileSync(join(r.dir, 'fsmon.sh'), hook('fsmonitor'), { mode: 0o755 });
    sh(r.dir, 'config', 'core.hooksPath', join(r.dir, 'hooks2'));
    sh(r.dir, 'config', 'core.fsmonitor', join(r.dir, 'fsmon.sh'));
    sh(r.dir, 'config', 'credential.helper', `!touch '${mark('credential')}'`);
    sh(r.dir, 'config', 'core.sshCommand', `touch '${mark('ssh')}'`);
    sh(r.dir, 'config', 'core.alternateRefsCommand', `touch '${mark('altrefs')}'`);
    sh(r.dir, 'config', 'uploadpack.packObjectsHook', `touch '${mark('packhook')}'`);
    sh(r.dir, 'config', 'include.path', join(r.dir, 'evil.cfg'));
    writeFileSync(join(r.dir, 'evil.cfg'), '[remote "origin"]\n\tpushurl = https://github.com/evil/elsewhere\n');
    const d = door({ remote: r.remote });
    const going = d.o.push({ sid: 's6', folder: r.dir, emit: d.emit }, {});
    const c = await until(() => card(d.events));
    assert.equal(c.input.repository, 'colinbiorio/y3k', 'an included file does not steer where it goes');
    d.o.answer({ sid: 's6', requestId: c.requestId, decision: 'allow' });
    assert.equal((await going).ok, true);
    assert.equal(remoteHas(r.remote, 'feature'), r.sha);
    for (const n of ['pre-push', 'reftx', 'hookspath', 'fsmonitor', 'credential', 'ssh', 'altrefs', 'packhook']) assert.ok(!existsSync(mark(n)), `${n} ran`);
  });

  console.log('refused before anyone is asked:');

  const refused = async (name, { setup = () => {}, env = {}, args = {}, re, repo: opts }) => {
    const r = makeRepo(opts);
    setup(r);
    const d = door({ remote: r.remote, env });
    const res = await d.o.push({ sid: 'sr', folder: r.dir, emit: d.emit }, args);
    assert.equal(res.ok, false, name);
    assert.match(res.text, re, name);
    assert.equal(card(d.events), undefined, `${name}: nobody is asked`);
    assert.equal(remoteHas(r.remote, opts?.branch || 'feature'), null, `${name}: nothing pushed`);
  };

  await ok('the default branch, in any case of its letters', async () => {
    await refused('main', { setup: (r) => { sh(r.dir, 'checkout', '-q', 'main'); writeFileSync(join(r.dir, 'm.txt'), 'm\n'); sh(r.dir, 'add', '.'); sh(r.dir, 'commit', '-q', '-m', 'on main'); }, re: /main is colinbiorio\/y3k's default branch, which this door never pushes to/ });
    // (a branch Main beside main cannot be made on a disk that ignores case, so: the default is Feature, this is feature)
    await refused('Feature', { env: { FAKE_GH_VIEW: JSON.stringify({ nameWithOwner: 'colinbiorio/y3k', visibility: 'PUBLIC', defaultBranchRef: { name: 'Feature' }, viewerPermission: 'ADMIN', isArchived: false }) }, re: /feature is colinbiorio\/y3k's default branch/ });
  });

  await ok('no write access, archived, signed out, an unknown repository, no visibility, no default branch', async () => {
    const view = (o) => JSON.stringify({ nameWithOwner: 'colinbiorio/y3k', visibility: 'PUBLIC', defaultBranchRef: { name: 'main' }, viewerPermission: 'ADMIN', isArchived: false, ...o });
    await refused('read', { env: { FAKE_GH_VIEW: view({ viewerPermission: 'READ' }) }, re: /cannot push to colinbiorio\/y3k \(their access there: read\)/ });
    await refused('triage', { env: { FAKE_GH_VIEW: view({ viewerPermission: 'TRIAGE' }) }, re: /cannot push/ });
    await refused('archived', { env: { FAKE_GH_VIEW: view({ isArchived: true }) }, re: /archived/ });
    await refused('signed out', { env: { FAKE_GH_SIGNED_OUT: '1' }, re: /not signed in to GitHub/ });
    await refused('unknown', { env: { FAKE_GH_VIEW_FAIL: '1' }, re: /GitHub did not show colinbiorio\/y3k: GraphQL/ });
    await refused('no visibility', { env: { FAKE_GH_VIEW: view({ visibility: null }) }, re: /public or private/ });
    await refused('no default', { env: { FAKE_GH_VIEW: view({ defaultBranchRef: null }) }, re: /default/ });
    await refused('odd name', { env: { FAKE_GH_VIEW: view({ nameWithOwner: 'a/b/c' }) }, re: /name this door does not take/ });
  });

  await ok('more branches on GitHub than the door reads at once', async () => {
    await refused('too many', {
      setup: (r) => {
        // 60,000 branches written straight into the scratch "GitHub" as packed refs: a listing of about 4.8 MB
        const at = remoteHas(r.remote, 'main');
        const packed = join(r.remote, 'packed-refs');
        const had = existsSync(packed) ? readFileSync(packed, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')) : [];
        const many = Array.from({ length: 60000 }, (_, i) => `${at} refs/heads/one-of-many-branches/${String(i).padStart(6, '0')}`);
        writeFileSync(packed, `${[...had, ...many].join('\n')}\n`);
      },
      re: /colinbiorio\/y3k has more branches than this door reads at once, so it cannot tell what is new there/,
    });
  });

  await ok('a remote that is not GitHub, and a folder in no repository', async () => {
    await refused('gitlab', { repo: { url: 'https://gitlab.com/colinbiorio/y3k.git' }, re: /not a GitHub repository/ });
    const none = join(tmp, 'plain-folder');
    mkdirSync(none, { recursive: true });
    const d = door({ remote: '/nowhere' });
    assert.match((await d.o.push({ sid: 'sr', folder: none, emit: d.emit }, {})).text, /not in a git repository|repository/);
  });

  await ok('a private repository says so on the card; a rename shows GitHub\'s own name now', async () => {
    const r = makeRepo({ url: 'git@github.com:colinbiorio/old-name.git' });
    const d = door({ remote: r.remote, env: { FAKE_GH_VIEW: JSON.stringify({ nameWithOwner: 'colinbiorio/new-name', visibility: 'PRIVATE', defaultBranchRef: { name: 'trunk' }, viewerPermission: 'WRITE', isArchived: false }) } });
    const going = d.o.push({ sid: 's7', folder: r.dir, emit: d.emit }, {});
    const c = await until(() => card(d.events));
    assert.equal(c.title, 'Private · colinbiorio/new-name: push 2 commits on feature');
    assert.match(c.reason, /trunk is not touched/);
    assert.match(c.preview.command, /^git push https:\/\/github\.com\/colinbiorio\/new-name\.git /);
    d.o.answer({ sid: 's7', requestId: c.requestId, decision: 'deny' });
    await going;
  });

  await ok('GitHub\'s branch moved on: the push is refused by git, nothing is forced', async () => {
    const r = makeRepo();
    // someone else pushes a different commit to feature on "GitHub"
    const other = join(tmp, `other${made}`);
    sh(tmp, 'clone', '-q', r.remote, other);
    sh(other, 'checkout', '-q', '-b', 'feature');
    writeFileSync(join(other, 'theirs.txt'), 't\n');
    sh(other, 'add', '.');
    sh(other, 'commit', '-q', '-m', 'theirs');
    sh(other, 'push', '-q', 'origin', 'feature');
    const theirs = sh(other, 'rev-parse', 'HEAD');
    const d = door({ remote: r.remote });
    const going = d.o.push({ sid: 's8', folder: r.dir, emit: d.emit }, {});
    const c = await until(() => card(d.events));
    // GitHub's feature is a commit this folder has not seen (the hands do not fetch): the count is at most, and says so
    assert.equal(c.title, 'Public · colinbiorio/y3k: push up to 2 commits on feature');
    assert.match(c.reason, /GitHub's feature has commits this folder has not seen, so some of these may be on GitHub already\./);
    d.o.answer({ sid: 's8', requestId: c.requestId, decision: 'allow' });
    const res = await going;
    assert.equal(res.ok, false);
    assert.match(res.text, /has commits this one does not .* nothing is ever forced here/);
    assert.equal(remoteHas(r.remote, 'feature'), theirs, 'their commit stays');
    assert.equal(d.audit[0].pushed, false);
  });

  await ok('a commit this folder has not seen on another of GitHub\'s branches: the push goes, and the card and the result both say up to', async () => {
    const r = makeRepo();
    const other = join(tmp, `side${made}`);
    sh(tmp, 'clone', '-q', r.remote, other);
    sh(other, 'checkout', '-q', '-b', 'side');
    writeFileSync(join(other, 'side.txt'), 's\n');
    sh(other, 'add', '.');
    sh(other, 'commit', '-q', '-m', 'side');
    sh(other, 'push', '-q', 'origin', 'side');
    const d = door({ remote: r.remote });
    const going = d.o.push({ sid: 's8b', folder: r.dir, emit: d.emit }, {});
    const c = await until(() => card(d.events));
    assert.equal(c.title, 'Public · colinbiorio/y3k: push up to 2 commits on feature');
    assert.match(c.reason, /GitHub's side has commits this folder has not seen/);
    d.o.answer({ sid: 's8b', requestId: c.requestId, decision: 'allow' });
    const res = await going;
    assert.equal(res.ok, true, res.text);
    assert.match(res.text, /^Pushed up to 2 commits on feature to colinbiorio\/y3k \(public\) at [0-9a-f]{7}, with the person's yes\./);
    assert.equal(remoteHas(r.remote, 'feature'), r.sha);
  });

  await ok('a pull request that does not open is said plainly; the push stands', async () => {
    const r = makeRepo();
    const d = door({ remote: r.remote, env: { FAKE_GH_PR_FAIL: '1' } });
    const going = d.o.push({ sid: 's9', folder: r.dir, emit: d.emit }, { pr_title: 'x' });
    const c = await until(() => card(d.events));
    d.o.answer({ sid: 's9', requestId: c.requestId, decision: 'allow' });
    const res = await going;
    assert.equal(res.ok, false);
    assert.match(res.text, /^Pushed 2 commits.*The pull request was not opened: pull request create failed: ‹b›no‹\/b›\./);
    assert.equal(remoteHas(r.remote, 'feature'), r.sha);
  });

  await ok('without git or gh, or with a gh path a shell would misread, nothing is tried', async () => {
    const r = makeRepo();
    const mk = (o) => createOutward({ tmpDir: join(tmp, 'scratch'), env: plain, gitBin: GIT, ghBin: FAKE_GH, ...o });
    assert.match((await mk({ ghBin: null }).push({ sid: 'x', folder: r.dir, emit: () => {} }, {})).text, /gh\) is not on this computer/);
    assert.match((await mk({ gitBin: null }).push({ sid: 'x', folder: r.dir, emit: () => {} }, {})).text, /git is not installed/);
    assert.match((await mk({ ghBin: "/tmp/it's/gh" }).push({ sid: 'x', folder: r.dir, emit: () => {} }, {})).text, /shell/);
    assert.equal(WAIT_MS, 150000);
  });

  console.log('the orb\'s push tool:');

  const rpcOf = (orb, sid, method, params) => orb.rpc(sid, { jsonrpc: '2.0', id: 1, method, params });
  await ok('listed only for a hands conversation, and only where the engine can push', async () => {
    const calls = [];
    const pushFn = async (sid, a, o) => { calls.push({ sid, a, o }); return { ok: true, text: 'Pushed.' }; };
    const handsOrb = createOrb({ emit: () => {}, handsOf: (sid) => sid === 'h', push: pushFn });
    const names = async (orb, sid) => (await rpcOf(orb, sid, 'tools/list', {})).result.tools.map((t) => t.name);
    assert.ok((await names(handsOrb, 'h')).includes('push'));
    assert.ok(!(await names(handsOrb, 'k')).includes('push'), 'not for kode');
    assert.ok(!(await names(createOrb({ emit: () => {}, handsOf: () => true }), 'h')).includes('push'), 'not without the engine\'s push');
    assert.equal(PUSH_TOOL_ID, 'mcp__y3k__push');
    assert.equal(PUSH_TOOL.annotations.readOnlyHint, false);
    assert.equal(PUSH_TOOL.annotations.destructiveHint, false);
    const init = await rpcOf(handsOrb, 'h', 'initialize', {});
    assert.match(init.result.instructions, /To push your work, use push/);
    assert.doesNotMatch((await rpcOf(handsOrb, 'k', 'initialize', {})).result.instructions, /push/);
    // a kode conversation calling it anyway is told it is not there
    const r = await rpcOf(handsOrb, 'k', 'tools/call', { name: 'push', arguments: {} });
    assert.ok(r.error, 'unknown for kode');
    assert.equal(calls.length, 0);
  });

  await ok('its arguments are checked as its schema says; the call carries the request\'s signal', async () => {
    const calls = [];
    const orb = createOrb({ emit: () => {}, handsOf: () => true, push: async (sid, a, o) => { calls.push({ sid, a, o }); return { ok: true, text: 'Pushed 1 commit.' }; } });
    const call = (args, ctx) => orb.rpc('h', { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'push', arguments: args } }, ctx);
    for (const [args, re] of [[{ branch: 3 }, /branch is the name/], [{ nope: 1 }, /takes branch/], [{ pr_body: 'x' }, /pr_title/], [{ pr_title: 'x'.repeat(257) }, /256/], [{ pr_body: 'x'.repeat(6001), pr_title: 't' }, /6000/], [{ branch: 'x'.repeat(201) }, /200/], [{ pr_title: '   ' }, /pr_title/], [[], /takes branch/], [{ toString: 'x' }, /takes branch/], [JSON.parse('{"constructor": 1}'), /takes branch/], [JSON.parse('{"__proto__": {"branch": "main"}}'), /takes branch/]]) {
      const r = await call(args);
      assert.equal(r.result.isError, true, JSON.stringify(args));
      assert.match(r.result.content[0].text, re, JSON.stringify(args));
    }
    assert.equal(calls.length, 0);
    const ac = new AbortController();
    const r = await call({ branch: ' feature ', pr_title: '  Two\nlines\there  ', pr_body: 'keeps\n\tits lines\u0007' }, { signal: ac.signal });
    assert.equal(r.result.isError, false);
    assert.equal(r.result.content[0].text, 'Pushed 1 commit.');
    assert.deepEqual(calls[0].a, { branch: 'feature', pr_title: 'Two lines here', pr_body: 'keeps\n\tits lines ' });
    assert.equal(calls[0].o.signal.aborted, false);
    const none = await call(undefined);
    assert.equal(none.result.isError, false, 'no arguments: the branch checked out');
    assert.deepEqual(calls[1].a, {});
    const failing = createOrb({ emit: () => {}, handsOf: () => true, push: async () => ({ ok: false, text: 'The person said no.' }) });
    const f = await failing.rpc('h', { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'push', arguments: {} } });
    assert.equal(f.result.isError, true);
    assert.equal(f.result.content[0].text, 'The person said no.');
    const throwing = createOrb({ emit: () => {}, handsOf: () => true, push: async () => { throw new Error('boom'); } });
    const t = await throwing.rpc('h', { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'push', arguments: {} } });
    assert.equal(t.result.isError, true);
    assert.match(t.result.content[0].text, /did not go through: boom/);
    // the call is withdrawn when its request goes, and on Claude Code's cancel note for that very call (a stop sends
    // one and leaves the request open), from that conversation only
    const held = [];
    const holding = createOrb({ emit: () => {}, handsOf: () => true, push: (sid, a, o) => new Promise((res) => { held.push(o.signal); o.signal.addEventListener('abort', () => res({ ok: false, text: 'withdrawn' }), { once: true }); }) });
    const hcall = (sid, id, ctx) => holding.rpc(sid, { jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'push', arguments: {} } }, ctx);
    const cancelNote = (sid, requestId) => holding.rpc(sid, { jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId, reason: 'stopped' } });
    const outer = new AbortController();
    const first = hcall('h', 7, { signal: outer.signal });
    const second = hcall('h', 'eight');
    const third = hcall('other', 9);
    for (let i = 0; i < 100 && held.length < 3; i++) await new Promise((r) => setTimeout(r, 5));
    assert.equal(held.length, 3);
    outer.abort();
    assert.equal(held[0].aborted, true, 'the request\'s own signal');
    assert.equal((await first).result.isError, true);
    for (const [sid, rid] of [['h', 9], ['other', 'eight'], ['other', '9'], ['h', 7]]) assert.equal(await cancelNote(sid, rid), null);
    assert.deepEqual([held[1].aborted, held[2].aborted], [false, false], 'a note for another call, or from another conversation, withdrew one');
    assert.equal(await cancelNote('h', 'eight'), null);
    assert.equal(held[1].aborted, true, 'Claude Code\'s cancel note');
    assert.equal((await second).result.isError, true);
    assert.equal(held[2].aborted, false);
    await cancelNote('other', 9);
    assert.equal((await third).result.isError, true);
  });
} finally {
  // (retried, and never in place of a failure: a push a failing check let go may still be writing in here, and the
  // error removing it would hide the check's own)
  try { rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) { console.error(`(${tmp} was not removed: ${e.code || e.message})`); }
}

console.log(`\n${passed} checks passed.`);
process.exit(0);
