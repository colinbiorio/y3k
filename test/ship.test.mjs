// SHIPPED, AND ON THE SCREEN (2026-10-24). Colin: "give yourself the ability to
// push changes to the website and reload lmao -- frictionless is the goal --
// obviously only give that ability to me tho lmao".
//
// The page's half (src/ship.js): what a health answer means, when the founder's
// page reloads itself, that nobody else's does. The machine's half
// (scripts/ship.mjs): what each answer means while waiting for a pushed
// commit, when the wait ends, how the tabs here are reloaded, and that nothing
// of it reaches the site as something anyone could call.
import assert from 'node:assert';
import { readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync, chmodSync, realpathSync, openSync, closeSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { createServer } from 'node:http';
import { decide, createVersionWatch, EVERY_MS } from '../src/ship.js';
import { judge, waitLive, reloadTabs, RELOAD_SCRIPTS, fmt, SITE, REPO, run, ended, mainOf, followMain, opening, gitLimit, GIT_LIMIT_MS, GIT_HINT, STILL_AT_IT, NOT_FOLLOWED, cutShort, liveLimit, LIVE_LIMIT_MS } from '../scripts/ship.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const tick = () => new Promise((r) => setTimeout(r, 0));

console.log('\nthe page (src/ship.js):');

await ok('the first commit heard is the version this page is; the same again is nothing', () => {
  assert.deepEqual(decide(null, { ok: true, commit: 'aaa' }), { known: 'aaa', reload: false });
  assert.deepEqual(decide('aaa', { ok: true, commit: 'aaa' }), { known: 'aaa', reload: false });
});
await ok('a different commit, once one is known, is a reload', () => {
  assert.deepEqual(decide('aaa', { ok: true, commit: 'bbb' }), { known: 'aaa', reload: true });
});
await ok('no answer, a 502, a server that cannot say, or ok:false is never a change', () => {
  for (const h of [null, undefined, {}, { ok: true }, { ok: true, commit: '' }, { ok: false, commit: 'bbb' }, { ok: true, commit: 7 }]) {
    assert.deepEqual(decide('aaa', h), { known: 'aaa', reload: false }, JSON.stringify(h));
    assert.deepEqual(decide(null, h), { known: null, reload: false }, JSON.stringify(h));
  }
});
await ok('the watch learns its version, waits through the deploy, notes the new one and reloads', async () => {
  const answers = [{ ok: true, commit: 'aaa' }, null, { status: 502 }, { ok: true, commit: 'aaa' }, { ok: true, commit: 'bbb' }];
  const fetchFn = async () => { const a = answers.shift(); if (a === null) throw new Error('down'); if (a?.status) return { ok: false }; return { ok: true, json: async () => a }; };
  let reloaded = 0, noted = null;
  const doc = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
  const w = createVersionWatch({ fetchFn, reload: () => { reloaded += 1; }, note: (c) => { noted = c; }, doc, delay: 0, every: 60_000 });
  assert.equal(await w.tick(), false); assert.equal(w.known, 'aaa');
  assert.equal(await w.tick(), false, 'no answer: the deploy is in flight');
  assert.equal(await w.tick(), false, '502: still in flight');
  assert.equal(await w.tick(), false, 'back on the same version: nothing');
  assert.equal(await w.tick(), true, 'back on another: reload');
  assert.equal(noted, 'aaa', 'the note is given the version this page was');
  await tick(); await tick();
  assert.equal(reloaded, 1);
  assert.equal(await w.tick(), false, 'stopped: it asks no more');
});
await ok('a hidden tab asks nothing', async () => {
  let asked = 0;
  const doc = { visibilityState: 'hidden', addEventListener() {}, removeEventListener() {} };
  const w = createVersionWatch({ fetchFn: async () => { asked += 1; return { ok: true, json: async () => ({ ok: true, commit: 'aaa' }) }; }, doc, reload() {} });
  assert.equal(await w.tick(), false); assert.equal(asked, 0);
  doc.visibilityState = 'visible';
  await w.tick(); assert.equal(asked, 1);
});
await ok('it asks every twenty seconds, not more', () => assert.equal(EVERY_MS, 20_000));
await ok('main.js starts the watch for the founder and for no one else; it is the only caller', () => {
  const main = readFileSync(join(ROOT, 'src/main.js'), 'utf8');
  const line = main.split('\n').find((l) => l.includes('createVersionWatch('));
  assert.ok(line, 'main.js starts the watch');
  assert.match(line, /account\?\.founder/, 'gated on the founder');
  const page = readFileSync(join(ROOT, 'src/ship.js'), 'utf8');
  assert.equal((page.match(/fetchFn\(/g) || []).length, 1, 'one fetch, of /api/health');
  assert.ok(page.includes("'/api/health'"));
});
await ok('the server names the commit it runs, and never a secret', () => {
  const srv = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
  assert.match(srv, /commit: COMMIT, since: SINCE/, 'health carries commit and since');
  assert.match(srv, /process\.env\.RENDER_GIT_COMMIT/, 'from Render on a deploy');
  assert.doesNotMatch(srv.slice(srv.indexOf('const COMMIT'), srv.indexOf('const COMMIT') + 600), /PASSWORD|SECRET|KEY/, 'nothing secret near it');
});

console.log('\nthe machine (scripts/ship.mjs):');

await ok('each answer while waiting: down, old, blind, live', () => {
  assert.equal(judge('bbb', null), 'down');
  assert.equal(judge('bbb', { ok: false }), 'down');
  assert.equal(judge('bbb', { ok: true }), 'blind');
  assert.equal(judge('bbb', { ok: true, commit: 'aaa' }), 'old');
  assert.equal(judge('bbb', { ok: true, commit: 'bbb' }), 'live');
});
const fake = (seq) => {
  let i = 0; const log = [];
  const fetchFn = async () => { const a = seq[Math.min(i++, seq.length - 1)]; if (a === null) throw new Error('down'); if (a?.status) return { ok: false }; return { ok: true, json: async () => a }; };
  let t = 0;
  return { fetchFn, log, now: () => t, sleep: async (ms) => { t += ms; }, logFn: (l) => log.push(l) };
};
await ok('the wait ends on the new commit heard twice in a row, with the deploy told as it went', async () => {
  const f = fake([{ ok: true, commit: 'aaa' }, null, { status: 502 }, { ok: true, commit: 'bbb' }, { ok: true, commit: 'bbb' }]);
  const got = await waitLive('bbb', { fetchFn: f.fetchFn, every: 5000, now: f.now, sleep: f.sleep, log: f.logFn });
  assert.deepEqual(got, { ok: true, ms: 20_000, how: 'commit' });
  assert.deepEqual(f.log.map((l) => l.trim().replace(/^\d+:\d\d\s+/, '')), ['up, still the version before', 'no answer: deploying', 'live on the new commit']);
});
await ok('one answer on the new commit followed by a fall is not live yet', async () => {
  const f = fake([{ ok: true, commit: 'bbb' }, null, { ok: true, commit: 'bbb' }, { ok: true, commit: 'bbb' }]);
  const got = await waitLive('bbb', { fetchFn: f.fetchFn, every: 5000, now: f.now, sleep: f.sleep, log: () => {} });
  assert.deepEqual(got, { ok: true, ms: 15_000, how: 'commit' });
});
await ok('a site from before this script, which cannot name its commit, is live once it has gone down and come back', async () => {
  const f = fake([{ ok: true }, null, null, { ok: true }]);
  const got = await waitLive('bbb', { fetchFn: f.fetchFn, every: 5000, now: f.now, sleep: f.sleep, log: () => {} });
  assert.deepEqual(got, { ok: true, ms: 15_000, how: 'blind' });
});
await ok('a wait has an end', async () => {
  const f = fake([{ ok: true, commit: 'aaa' }]);
  const got = await waitLive('bbb', { fetchFn: f.fetchFn, every: 5000, limit: 12_000, now: f.now, sleep: f.sleep, log: () => {} });
  assert.deepEqual(got, { ok: false, ms: 15_000, how: 'old' });
});
await ok('while the site\'s answer stays the same that is said again each minute, with how long the wait still has; an answer that changes says itself, and the minute starts again', async () => {
  let f = fake([{ ok: true, commit: 'aaa' }]);
  let got = await waitLive('bbb', { fetchFn: f.fetchFn, every: 5000, limit: 130_000, now: f.now, sleep: f.sleep, log: f.logFn });
  assert.deepEqual(got, { ok: false, ms: 130_000, how: 'old' });
  assert.deepStrictEqual(f.log, ['  0:00  up, still the version before', '  1:00  the same; this waits 1:10 more at most', '  2:00  the same; this waits 0:10 more at most']);
  // nine answers on the version before (0:00 to 0:40), then the deploy begins and stays
  f = fake([...Array(9).fill({ ok: true, commit: 'aaa' }), null]);
  got = await waitLive('bbb', { fetchFn: f.fetchFn, every: 5000, limit: 130_000, now: f.now, sleep: f.sleep, log: f.logFn });
  assert.deepEqual(got, { ok: false, ms: 130_000, how: 'down' });
  assert.deepStrictEqual(f.log, ['  0:00  up, still the version before', '  0:45  no answer: deploying', '  1:45  the same; this waits 0:25 more at most']);
  // and with no limit said the wait is twelve minutes: eleven such lines
  f = fake([{ ok: true, commit: 'aaa' }]);
  got = await waitLive('bbb', { fetchFn: f.fetchFn, now: f.now, sleep: f.sleep, log: f.logFn });
  assert.deepEqual(got, { ok: false, ms: 720_000, how: 'old' });
  assert.equal(f.log.length, 12);
  assert.equal(f.log[1], '  1:00  the same; this waits 11:00 more at most'); assert.equal(f.log[11], '  11:00  the same; this waits 1:00 more at most');
});
await ok('the tabs here: Safari and Chrome asked by name, counted when they answer, nothing off a Mac', () => {
  const asked = [];
  const run = (args) => { asked.push(args[1]); return args[1].includes('Safari') ? { status: 0, stdout: '2\n' } : { status: 1, stdout: '' }; };
  assert.deepEqual(reloadTabs('yearthreethousand.com', run, 'darwin'), [{ app: 'Safari', tabs: 2 }]);
  assert.equal(asked.length, 2);
  assert.ok(asked[0].includes('contains "yearthreethousand.com"'));
  assert.deepEqual(reloadTabs('yearthreethousand.com', run, 'linux'), []);
  assert.match(RELOAD_SCRIPTS('x.com').Safari, /set URL of t to \(URL of t\)/, 'Safari reloads by its own address, no Develop setting');
  assert.match(RELOAD_SCRIPTS('x.com')['Google Chrome'], /reload t/);
});
await ok('a merge GitHub is still working out is asked again, not given up on', () => {
  const src = readFileSync(join(ROOT, 'scripts/ship.mjs'), 'utf8');
  assert.match(src, /Base branch was modified/i);
  assert.match(src, /tries >= 4/);
});
await ok('the repo is the one the script lives in, wherever it is called from (2026-10-25: so it can run by its full path, from anywhere)', () => {
  const src = readFileSync(join(ROOT, 'scripts/ship.mjs'), 'utf8');
  assert.match(src, /export const REPO = join\(dirname\(fileURLToPath\(import\.meta\.url\)\), '\.\.'\);/);
  assert.match(src, /rev-parse', '--show-toplevel'\], \{ cwd: REPO[ ,]/);
  assert.ok(!/rev-parse', '--show-toplevel'\]\)/.test(src), 'never the shell\'s own folder');
});
await ok('times read as minutes and seconds', () => { assert.equal(fmt(0), '0:00'); assert.equal(fmt(130_000), '2:10'); });
await ok('REPO is this repo', () => assert.equal(readFileSync(join(REPO, 'package.json'), 'utf8').includes('"ship": "node scripts/ship.mjs"'), true));
await ok('the script reads no .env and adds nothing to the site; it is npm run ship; README says so', () => {
  const src = readFileSync(join(ROOT, 'scripts/ship.mjs'), 'utf8');
  assert.doesNotMatch(src, /load-env|'\.env'|readFile|FOUNDER_PASSWORD|ANTHROPIC/, 'no .env, no file read, no secret');
  assert.ok(SITE.startsWith('https://'));
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.ship, 'node scripts/ship.mjs');
  assert.ok(pkg.scripts.test.includes('node test/ship.test.mjs'));
  const srv = readFileSync(join(ROOT, 'server.mjs'), 'utf8');
  assert.doesNotMatch(srv, /\/api\/ship|\/api\/reload|\/api\/deploy/, 'no endpoint for any of it');
  assert.ok(readFileSync(join(ROOT, 'README.md'), 'utf8').includes('npm run ship'));
});

console.log('\nnever a wait nobody can see (scripts/ship.mjs, 21 Dec 2026):');

// The limits are the thing tested, so these wait on real clocks, a little: real commands that end by themselves
// (/bin/sleep), real git in a temp folder, and at the end the script itself, run among a made-up git, gh, sleep and
// osascript (its PATH is one temp folder and nothing else, so the real ones cannot be reached) against a health answer
// on 127.0.0.1. No pid read from a file is ever signalled here except with 0, which sends nothing and only asks
// whether it is there; a child this test started is ended by its own handle, the script ends what it stopped waiting
// for (that is the thing tested), and a made-up command may end itself.
const SCRIPT = join(ROOT, 'scripts/ship.mjs');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = async (p) => { let said; try { said = await p; } catch (e) { return e; } return assert.fail(`it answered ${JSON.stringify(said)} where it should have failed`); };
const soon = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error(`${what}: nothing in ${ms} ms`), { code: 'TEST_WAITED' })), ms); })]).finally(() => clearTimeout(t)); };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const gone = async (pid, within = 3000) => { for (const t0 = Date.now(); alive(pid) && Date.now() - t0 < within;) await wait(25); return !alive(pid); };
const lines = (s) => (s ? s.replace(/\n$/, '').split('\n') : []);
const sameLines = (got, want, what) => {
  const all = `${what}: ${JSON.stringify(got)}`;
  assert.equal(got.length, want.length, all);
  want.forEach((w, i) => assert.ok(w instanceof RegExp ? w.test(got[i]) : got[i] === w, `${all}; line ${i + 1} should be ${w}`));
};

await ok('a git that only asks has 45 s to answer; Y3K_GIT_LIMIT_MS says another, from 1 ms to ten minutes, and anything else is 45 s', () => {
  for (const said of [undefined, null, '', 'abc', '0', '-5', '0.4', 'Infinity', '600001', '9999999999', NaN, {}, '12 s']) assert.equal(gitLimit(said), 45_000, String(said));
  for (const [said, n] of [['1', 1], ['0.6', 1], ['300', 300], ['250.4', 250], [1500, 1500], ['600000', 600_000], ['45000', 45_000]]) assert.equal(gitLimit(said), n, String(said));
  assert.equal(GIT_LIMIT_MS, gitLimit(process.env.Y3K_GIT_LIMIT_MS));
  // and it is the environment's word that is heard, by the script as it is
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'Y3K_GIT_LIMIT_MS'));
  const asked = (more) => spawnSync(process.execPath, ['--input-type=module', '-e', `import { GIT_LIMIT_MS } from ${JSON.stringify(pathToFileURL(SCRIPT).href)}; console.log(GIT_LIMIT_MS);`], { env: { ...env, ...more }, encoding: 'utf8', timeout: 30_000 });
  for (const [more, n] of [[{}, '45000'], [{ Y3K_GIT_LIMIT_MS: '300' }, '300'], [{ Y3K_GIT_LIMIT_MS: 'abc' }, '45000'], [{ Y3K_GIT_LIMIT_MS: '0' }, '45000']]) {
    const r = asked(more);
    assert.equal(r.status, 0, r.stderr || r.error?.message); assert.equal(r.stdout.trim(), n, JSON.stringify(more));
  }
});
await ok('the site has twelve minutes to be live; Y3K_LIVE_LIMIT_MS says another, from 1 ms to an hour, and anything else is twelve minutes', () => {
  for (const said of [undefined, null, '', 'abc', '0', '-5', '0.4', 'Infinity', '3600001', '9999999999', NaN, {}, '12 min']) assert.equal(liveLimit(said), 720_000, String(said));
  for (const [said, n] of [['1', 1], ['0.6', 1], ['1000', 1000], ['250.4', 250], [90_000, 90_000], ['3600000', 3_600_000], ['720000', 720_000]]) assert.equal(liveLimit(said), n, String(said));
  assert.equal(LIVE_LIMIT_MS, liveLimit(process.env.Y3K_LIVE_LIMIT_MS));
  // (that the script as it runs hears the environment's word is shown at the end of this file, where a site that stays
  // on the version before is given one second: the run then waits about five, one look and the 5 s to the next, and
  // not twelve minutes)
});
await ok('the first line says which of the three this run is, before anything is waited for; anything else is none of them', () => {
  assert.equal(opening('--watch'), 'asking GitHub where main is…');
  assert.equal(opening('51'), 'merging #51…');
  assert.equal(opening(undefined), 'looking at this checkout…');
  assert.equal(opening(''), 'looking at this checkout…');
  for (const what of ['bogus', '--help', '5a', '-1', '--Watch', '5 1', '#51']) assert.equal(opening(what), null, what);
});

// --- run(), on real commands
await ok('a command is run in its folder with its environment, and its answer comes back trimmed', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'y3k-ship-'));
  try {
    assert.equal(await run('/bin/sh', ['-c', 'echo "  hello  "; echo more']), 'hello  \nmore');
    assert.equal(await run('/bin/sh', ['-c', 'pwd -P'], { cwd: tmp }), realpathSync(tmp));
    assert.equal(await run('/bin/sh', ['-c', 'echo "$SHIP_T"'], { env: { SHIP_T: 'told' } }), 'told');
    assert.equal(await run('/bin/sh', ['-c', 'echo in time'], { limit: 5000 }), 'in time');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});
await ok('a command that fails says so, with its code and what it said; one that is not there says that', async () => {
  const e = await fails(run('/bin/sh', ['-c', 'echo out; echo err >&2; exit 3']));
  assert.equal(e.message, 'Command failed: /bin/sh -c echo out; echo err >&2; exit 3');
  assert.equal(e.status, 3); assert.equal(e.signal, null); assert.equal(e.stdout, 'out\n'); assert.equal(e.stderr, 'err\n');
  const none = await fails(run('/nowhere/y3k-no-such-command', ['x'], { limit: 5000 }));
  assert.equal(none.code, 'ENOENT');
});
await ok('one that gives no answer is not waited for past its limit: the wait ends saying which command, it is asked to end, and it is gone', async () => {
  const t0 = Date.now();
  const e = await fails(soon(run('/bin/sh', ['-c', 'exec /bin/sleep 20'], { limit: 150 }), 5000, 'the limit'));
  const took = Date.now() - t0;
  assert.equal(e.code, 'ETIMEDOUT');
  assert.equal(e.message, '/bin/sh -c exec /bin/sleep 20 gave no answer in 150 ms, so this stopped waiting for it.');
  assert.ok(took >= 140 && took < 5000, `the wait took ${took} ms`);
  assert.ok(Number.isInteger(e.pid) && e.pid > 1);
  const t1 = Date.now(); await soon(ended(), 5000, 'ended()');
  assert.ok(Date.now() - t1 < 1500, 'it was asked to end and did: the hard end, 2 s later, was not needed');
  assert.equal(await gone(e.pid), true);
});
await ok('one that does not listen is still there when the wait ends, is made to go after the grace, and ended() waits for exactly that', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'y3k-ship-'));
  try {
    let e = null, mark = '', t0 = 0;
    for (const limit of [600, 2000, 6000]) {   // (a longer limit only if the machine was too busy to start the command in time)
      mark = join(tmp, `ready-${limit}`);
      e = await fails(soon(run('/bin/sh', ['-c', 'trap "" TERM; : > "$1"; exec /bin/sleep 20', 'sh', mark], { limit, grace: 300 }), limit + 5000, 'the limit'));
      t0 = Date.now();
      if (existsSync(mark)) break;
      await ended();
    }
    assert.ok(existsSync(mark), 'the command had started and set itself not to listen');
    assert.equal(e.code, 'ETIMEDOUT');
    assert.equal(alive(e.pid), true, 'still there when the wait ended');
    await soon(ended(), 5000, 'ended()');
    const took = Date.now() - t0;
    assert.ok(took >= 250 && took < 5000, `made to go ${took} ms after the wait ended`);
    assert.equal(await gone(e.pid), true, 'and gone');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});
await ok('a command that ended while something it started still holds its output is not waited for either, and nothing of it is kept', async () => {
  await wait(150);
  const pipes = () => process.getActiveResourcesInfo().filter((x) => x === 'PipeWrap').length;
  const before = pipes(), t0 = Date.now();
  const e = await fails(soon(run('/bin/sh', ['-c', '/bin/sleep 3 & exit 0'], { limit: 400 }), 5000, 'the limit'));
  const took = Date.now() - t0;
  assert.equal(e.code, 'ETIMEDOUT');
  assert.match(e.message, /^\/bin\/sh -c \/bin\/sleep 3 & exit 0 (ended, but something it started still held its output after|gave no answer in) 400 ms, so this stopped waiting for it\.$/);
  assert.ok(took >= 390 && took < 2500, `the wait took ${took} ms, not the 3 s the output was held`);
  const t1 = Date.now(); await soon(ended(), 5000, 'ended()'); assert.ok(Date.now() - t1 < 1500);
  await wait(150);
  assert.ok(pipes() <= before, `its pipes are let go of: ${pipes()} open, ${before} before`);
});

// --- run(), with a command that is only a stand-in (so every signal and every letting go can be counted)
const fakeChild = ({ streams = true } = {}) => {
  const c = Object.assign(new EventEmitter(), { pid: 4242, exitCode: null, signalCode: null, signals: [], unrefs: 0, letGo: 0 });
  c.kill = (s) => { c.signals.push(s); return true; };
  c.unref = () => { c.unrefs += 1; };
  if (streams) for (const name of ['stdout', 'stderr']) c[name] = Object.assign(new EventEmitter(), { setEncoding(enc) { this.enc = enc; }, destroy() { c.letGo += 1; } });
  return c;
};
const spawns = (child) => { const seen = []; return Object.assign((cmd, args, opts) => { seen.push({ cmd, args, opts }); return child; }, { seen }); };

await ok('a command is started with its folder and environment and its output piped whatever the caller says; an answer in time ends the limit', async () => {
  const c = fakeChild(), sp = spawns(c), env = { A: '1' };
  const p = run('git', ['status', '--porcelain'], { cwd: '/r', env, stdio: 'inherit', limit: 40, grace: 10, spawnFn: sp });
  assert.deepStrictEqual(sp.seen, [{ cmd: 'git', args: ['status', '--porcelain'], opts: { cwd: '/r', env, stdio: ['ignore', 'pipe', 'pipe'] } }]);
  assert.equal(c.stdout.enc, 'utf8'); assert.equal(c.stderr.enc, 'utf8');
  c.stdout.emit('data', '  one\n'); c.stdout.emit('data', 'two  \n'); c.stderr.emit('data', 'a note\n');
  c.exitCode = 0; c.emit('exit', 0, null); c.emit('close', 0, null);
  assert.equal(await p, 'one\ntwo');
  await wait(90);
  assert.deepStrictEqual(c.signals, []); assert.equal(c.unrefs, 0); assert.equal(c.letGo, 0);
  const t0 = Date.now(); await ended(); assert.ok(Date.now() - t0 < 100, 'nothing to wait for');
  // the limit's own clock is put away with the answer, or with the failure: a limit that was not needed holds nothing
  // open (left running, it would keep the script from ending for as long as the limit is)
  const clocks = () => process.getActiveResourcesInfo().filter((x) => x === 'Timeout').length;
  for (const code of [0, 1]) {
    const c2 = fakeChild(), before = clocks();
    const p2 = run('git', ['x'], { limit: 60_000, spawnFn: spawns(c2) });
    assert.equal(clocks(), before + 1, 'the limit is a clock running');
    c2.exitCode = code; c2.emit('exit', code, null); c2.emit('close', code, null);
    if (code === 0) assert.equal(await p2, ''); else assert.equal((await fails(p2)).status, 1);
    assert.equal(clocks(), before, `and it is put away when the command ends with ${code}`);
  }
});
await ok('a failure carries the code or the signal, and everything said on both streams', async () => {
  const c = fakeChild(), p = run('gh', ['x'], { spawnFn: spawns(c) });
  c.stdout.emit('data', 'o1'); c.stdout.emit('data', 'o2\n'); c.stderr.emit('data', 'bad\n'); c.emit('close', 1, null);
  const e = await fails(p);
  assert.equal(e.message, 'Command failed: gh x'); assert.equal(e.status, 1); assert.equal(e.signal, null); assert.equal(e.stdout, 'o1o2\n'); assert.equal(e.stderr, 'bad\n');
  const c2 = fakeChild(), p2 = run('gh', ['x'], { spawnFn: spawns(c2) });
  c2.emit('close', null, 'SIGTERM');
  const e2 = await fails(p2);
  assert.equal(e2.status, null); assert.equal(e2.signal, 'SIGTERM');
});
await ok('at its limit a command still there is asked to end, once, and let go of (its output and itself); the wait is over at once; if it goes, nothing harder follows', async () => {
  const c = fakeChild(), t0 = Date.now();
  const e = await fails(soon(run('sh', ['-c', 'x'], { limit: 40, grace: 300, spawnFn: spawns(c) }), 3000, 'the limit'));
  assert.ok(Date.now() - t0 >= 35, 'not before the limit');
  assert.ok(e instanceof Error); assert.equal(e.code, 'ETIMEDOUT'); assert.equal(e.pid, 4242);
  assert.equal(e.message, 'sh -c x gave no answer in 40 ms, so this stopped waiting for it.');
  assert.deepStrictEqual(c.signals, ['SIGTERM']); assert.equal(c.letGo, 2); assert.equal(c.unrefs, 1);
  let over = false; const w = ended().then(() => { over = true; });
  await wait(40); assert.equal(over, false, 'ended() waits while the command is still there');
  c.signalCode = 'SIGTERM'; c.emit('exit', null, 'SIGTERM');
  await soon(w, 1000, 'ended()');
  await wait(350);
  assert.deepStrictEqual(c.signals, ['SIGTERM'], 'it went by itself: never the hard way');
});
await ok('one that does not go is made to, after the grace and not before, and ended() waits for exactly that', async () => {
  const c = fakeChild();
  await fails(soon(run('sh', ['-c', 'x'], { limit: 30, grace: 150, spawnFn: spawns(c) }), 3000, 'the limit'));
  assert.deepStrictEqual(c.signals, ['SIGTERM']);
  const t0 = Date.now(); await soon(ended(), 3000, 'ended()');
  const took = Date.now() - t0;
  assert.ok(took >= 120 && took < 2000, `the hard end came after ${took} ms`);
  assert.deepStrictEqual(c.signals, ['SIGTERM', 'SIGKILL']);
});
// (Told by order and not by the clock, so a busy machine cannot bend it: each of Node's clocks starts when it is set, so
// a shorter wait set before another ends before it, and a longer wait set after it ends after it.)
await ok('the limit is the limit: the wait ends after it, and not at some longer time (a shorter wait set before it ends first, a longer one set after it ends later)', async () => {
  const c = fakeChild(), order = [];
  setTimeout(() => order.push('before'), 240);
  const p = run('git', ['x'], { limit: 300, grace: 20, spawnFn: spawns(c) });
  p.catch(() => order.push('the limit'));
  await new Promise((over) => { setTimeout(() => { order.push('after'); over(); }, 380); });
  assert.deepStrictEqual(order, ['before', 'the limit', 'after']);
  c.exitCode = 0; c.emit('exit', 0, null); await ended();
});
await ok('with no other grace said, one that does not go has two seconds: it is made to go after 1.8 s and before 2.3 s (by order again), and ended() answers right then', async () => {
  const c = fakeChild(), order = [];
  let later = null;
  // (the stand-in is asked to end just after the clock of its hard end is set: the longer wait set here ends after it)
  c.kill = (sig) => { order.push(sig); if (sig === 'SIGTERM') later = new Promise((over) => { setTimeout(() => { order.push('2.3 s'); over(); }, 2300); }); return true; };
  setTimeout(() => order.push('1.8 s'), 30 + 1800);   // set before the limit's clock: it ends before the limit and two seconds, whenever those begin
  await fails(soon(run('git', ['x'], { limit: 30, spawnFn: spawns(c) }), 3000, 'the limit'));
  ended().then(() => order.push('ended()'));
  await later;
  assert.deepStrictEqual(order, ['SIGTERM', '1.8 s', 'SIGKILL', 'ended()', '2.3 s']);
});
await ok('a command that had already ended at its limit is sent nothing: only its output is let go of, and the words say what happened', async () => {
  for (const [exitCode, signalCode] of [[0, null], [null, 'SIGTERM']]) {
    const c = fakeChild(); c.exitCode = exitCode; c.signalCode = signalCode;
    const e = await fails(soon(run('git', ['fetch', '-q'], { limit: 40, grace: 20, spawnFn: spawns(c) }), 3000, 'the limit'));
    assert.equal(e.code, 'ETIMEDOUT'); assert.equal(e.pid, 4242);
    assert.equal(e.message, 'git fetch -q ended, but something it started still held its output after 40 ms, so this stopped waiting for it.');
    assert.deepStrictEqual(c.signals, []); assert.equal(c.letGo, 2); assert.equal(c.unrefs, 1);
    const t0 = Date.now(); await ended(); assert.ok(Date.now() - t0 < 100, 'nothing to wait for');
    await wait(60); assert.deepStrictEqual(c.signals, [], 'and nothing later');
  }
});
await ok('the words: the limit in ms under a second and in seconds from there; for git, what no answer most likely means on this Mac', async () => {
  const late = (cmd, limit) => { const c = fakeChild(); return fails(soon(run(cmd, ['fetch', '-q'], { limit, grace: 20, spawnFn: spawns(c) }), limit + 3000, 'the limit')).then((e) => { c.exitCode = 0; c.emit('exit', 0, null); return e; }); };
  const [a, b, d, g] = await Promise.all([late('git', 400), late('git', 1000), late('git', 1500), late('gh', 400)]);
  assert.equal(a.message, `git fetch -q gave no answer in 400 ms, so this stopped waiting for it. ${GIT_HINT}`);
  assert.equal(b.message, `git fetch -q gave no answer in 1 s, so this stopped waiting for it. ${GIT_HINT}`);
  assert.equal(d.message, `git fetch -q gave no answer in 1.5 s, so this stopped waiting for it. ${GIT_HINT}`);
  assert.equal(g.message, 'gh fetch -q gave no answer in 400 ms, so this stopped waiting for it.');
  assert.match(GIT_HINT, /network/); assert.match(GIT_HINT, /iCloud/); assert.match(GIT_HINT, /Free some space or have Finder keep this folder downloaded/);
  await ended();
});
await ok('once the wait is over nothing reopens it; and a command that could not be started says its own error, with or without output streams', async () => {
  const c = fakeChild(), p = run('git', ['x'], { limit: 30, grace: 20, spawnFn: spawns(c) });
  const e = await fails(soon(p, 3000, 'the limit'));
  c.exitCode = 0; c.emit('exit', 0, null); c.emit('close', 0, null);
  await ended();
  assert.equal(e.code, 'ETIMEDOUT'); assert.equal(await fails(p), e);
  const boom = Object.assign(new Error('spawn gh ENOENT'), { code: 'ENOENT' });
  const c2 = fakeChild(), p2 = run('gh', ['pr'], { limit: 30, grace: 20, spawnFn: spawns(c2) });
  c2.emit('error', boom); c2.emit('close', -2, null);
  assert.equal(await fails(p2), boom);
  await wait(80); assert.deepStrictEqual(c2.signals, []); assert.equal(c2.unrefs, 0);
  const c3 = fakeChild({ streams: false }), p3 = run('gh', ['pr'], { spawnFn: spawns(c3) });
  c3.emit('error', boom);
  assert.equal(await fails(p3), boom);
});

// --- where main is, and bringing the local main up to date
const fakeRun = (answers) => {
  const calls = [];
  return Object.assign(async (cmd, args, opts) => {
    calls.push({ cmd, args, opts });
    const a = answers[calls.length - 1];
    if (a && typeof a === 'object' && 'fail' in a) throw a.fail;
    return a;
  }, { calls });
};
await ok('where main is, is asked of GitHub itself (ls-remote), with the limit, and only its exact answer is taken', async () => {
  const H = 'a'.repeat(40), H64 = 'b'.repeat(64);
  let r = fakeRun([`${H}\trefs/heads/main`]);
  assert.equal(await mainOf({ cwd: '/r' }, r), H);
  assert.deepStrictEqual(r.calls, [{ cmd: 'git', args: ['ls-remote', 'origin', 'refs/heads/main'], opts: { cwd: '/r', limit: GIT_LIMIT_MS } }]);
  r = fakeRun([`${H}\trefs/heads/main`]);
  assert.equal(await mainOf(undefined, r), H);
  assert.deepStrictEqual(r.calls[0].opts, { limit: GIT_LIMIT_MS });
  assert.equal(await mainOf({}, fakeRun([`${H64}\trefs/heads/main`])), H64);
  assert.equal(await mainOf({}, fakeRun([`${'c'.repeat(40)}\trefs/heads/main-old\n${'d'.repeat(40)}\trefs/remotes/x/refs/heads/main\n${H}\trefs/heads/main\n${'e'.repeat(40)}\trefs/heads/mainline`])), H);
  for (const bad of ['', 'nope', `${H}\trefs/heads/main-old`, `${'a'.repeat(39)}\trefs/heads/main`, `${'a'.repeat(65)}\trefs/heads/main`, `x${H}\trefs/heads/main`, `${'A'.repeat(40)}\trefs/heads/main`,
    `${H}\trefs/remotes/x/refs/heads/main`, `${H}refs/heads/main`, undefined]) {
    const e = await fails(mainOf({}, fakeRun([bad])));
    assert.equal(e.message, 'GitHub did not say where main is', JSON.stringify(bad));
  }
  const late = Object.assign(new Error('git ls-remote origin refs/heads/main gave no answer'), { code: 'ETIMEDOUT' });
  assert.equal(await fails(mainOf({}, fakeRun([{ fail: late }]))), late);
});
await ok('bringing the local main up to date: branch, changes, fetch, how it stands, then the fast-forward; each has the limit but the fast-forward, which is never cut short', async () => {
  const r = fakeRun(['main', '', '', '0\t2', '']), said = [];
  assert.equal(await followMain({ cwd: '/r' }, r, { say: (l) => said.push(l), after: 30 }), 'local main brought up to date');
  const lim = { cwd: '/r', limit: GIT_LIMIT_MS };
  assert.deepStrictEqual(r.calls, [
    { cmd: 'git', args: ['rev-parse', '--abbrev-ref', 'HEAD'], opts: lim },
    { cmd: 'git', args: ['--no-optional-locks', 'status', '--porcelain'], opts: lim },
    { cmd: 'git', args: ['fetch', '-q', 'origin', 'main'], opts: lim },
    { cmd: 'git', args: ['rev-list', '--left-right', '--count', 'HEAD...origin/main'], opts: lim },
    { cmd: 'git', args: ['merge', '-q', '--ff-only', 'origin/main'], opts: { cwd: '/r' } },
  ]);
  await wait(90);
  assert.deepStrictEqual(said, [], 'a fast-forward that ended in time says nothing more, then or later');
});
await ok('it never throws, and moves only a clean main with no commit of its own: every other way it can go is a line that says why, and a checkout that will not follow has nothing fetched into it', async () => {
  const LEFT = 'local main left as it is: ';
  let r = fakeRun(['claude/x']);
  assert.equal(await followMain({ cwd: '/r' }, r), `${LEFT}this checkout is on claude/x, not main`); assert.equal(r.calls.length, 1, 'asked its branch, and nothing after');
  assert.equal(await followMain({}, fakeRun(['HEAD'])), `${LEFT}this checkout is on HEAD, not main`);
  assert.equal(await followMain({}, fakeRun([''])), `${LEFT}this checkout is on no branch, not main`);
  r = fakeRun(['main', 'M a.txt']);
  assert.equal(await followMain({}, r), `${LEFT}this checkout has changes of its own`); assert.equal(r.calls.length, 2, 'no fetch');
  // how it stands against origin's main, as git counts it: the commits only here, then the commits only there
  const UNSAID = `${LEFT}git did not say how it stands against origin's main`;
  for (const [apart, line] of [
    ['0\t0', 'local main was already up to date'],
    ['2\t0', `${LEFT}it has 2 commits of its own that origin's main does not`],
    ['1\t0', `${LEFT}it has 1 commit of its own that origin's main does not`],
    ['1\t3', `${LEFT}it has 1 commit of its own that origin's main does not`],
    ['12\t1', `${LEFT}it has 12 commits of its own that origin's main does not`],
    ['', UNSAID], ['nope', UNSAID], ['3', UNSAID], ['1\t2\t3', UNSAID], ['0\t1\nmore', UNSAID], ['-1\t2', UNSAID], ['0\tx', UNSAID], [undefined, UNSAID],
  ]) {
    r = fakeRun(['main', '', '', apart]);
    assert.equal(await followMain({}, r), line, JSON.stringify(apart)); assert.equal(r.calls.length, 4, `no fast-forward after ${JSON.stringify(apart)}`);
  }
  const late = Object.assign(new Error(`git fetch -q origin main gave no answer in 45 s, so this stopped waiting for it. ${GIT_HINT}`), { code: 'ETIMEDOUT' });
  for (const [answers, calls] of [[[{ fail: late }], 1], [['main', { fail: late }], 2], [['main', '', { fail: late }], 3], [['main', '', '', { fail: late }], 4]]) {
    r = fakeRun(answers);
    assert.equal(await followMain({}, r), `${LEFT}${late.message}`); assert.equal(r.calls.length, calls);
  }
  const failed = (stderr) => ({ fail: Object.assign(new Error('Command failed: git'), { status: 128, stderr }) });
  const HINTS = 'hint: Diverging branches can\'t be fast-forwarded, you need to either:\nhint:\nhint: \tgit merge --no-ff\n';
  // A step that only asked or fetched moved nothing here, so its failure leaves the checkout as it is. The
  // fast-forward's own failure is never said so: git may have given up on it part-way (real git, below).
  const FF = 'local main\'s fast-forward did not go through (git status here says how it was left): ';
  const UNSAID_WHY = 'git could not bring it up to date', UNSAID_FF = 'git did not say why';
  for (const [stderr, why] of [
    [`${HINTS}fatal: Not possible to fast-forward, aborting.\n`, 'fatal: Not possible to fast-forward, aborting.'],
    ['error: unable to create file sub/new.txt: Permission denied\n', 'error: unable to create file sub/new.txt: Permission denied'],
    ['error: cannot lock ref\nfatal: later\n', 'error: cannot lock ref'],
    ['warning: something else\nfatal: the reason\n', 'fatal: the reason'],
    [`${HINTS}  some other line  \n`, 'some other line'],
    [HINTS, ''],
    ['', ''],
    [undefined, ''],
  ]) {
    assert.equal(await followMain({}, fakeRun(['main', '', '', '0\t1', failed(stderr)])), `${FF}${why || UNSAID_FF}`, `at the fast-forward: ${JSON.stringify(stderr)}`);
    assert.equal(await followMain({}, fakeRun(['main', '', '', failed(stderr)])), `${LEFT}${why || UNSAID_WHY}`, `at the count: ${JSON.stringify(stderr)}`);
    assert.equal(await followMain({}, fakeRun(['main', '', failed(stderr)])), `${LEFT}${why || UNSAID_WHY}`, `at the fetch: ${JSON.stringify(stderr)}`);
    assert.equal(await followMain({}, fakeRun(['main', failed(stderr)])), `${LEFT}${why || UNSAID_WHY}`, `at the look at its changes: ${JSON.stringify(stderr)}`);
    assert.equal(await followMain({}, fakeRun([failed(stderr)])), `${LEFT}${why || UNSAID_WHY}`, `at the first question: ${JSON.stringify(stderr)}`);
  }
  assert.equal(NOT_FOLLOWED('fatal: x'), `${FF}fatal: x`);
  for (const none of ['', undefined, null]) assert.equal(NOT_FOLLOWED(none), `${FF}${UNSAID_FF}`, String(none));
  // a git that was ended from outside while it moved the checkout says nothing, and is not "left as it is" either
  const ended_ = { fail: Object.assign(new Error('Command failed: git merge -q --ff-only origin/main'), { status: null, signal: 'SIGTERM', stdout: '', stderr: '' }) };
  assert.equal(await followMain({}, fakeRun(['main', '', '', '0\t1', ended_])), `${FF}${UNSAID_FF}`);
  for (const thrown of [null, undefined, 'boom', new Error('x')]) {
    assert.equal(await followMain({}, fakeRun([{ fail: thrown }])), `${LEFT}${UNSAID_WHY}`, String(thrown));
    assert.equal(await followMain({}, fakeRun(['main', '', '', '0\t1', { fail: thrown }])), `${FF}${UNSAID_FF}`, `at the fast-forward: ${String(thrown)}`);
  }
});
await ok('the words for a command cut short once it had begun: the signal that ended it is named, or that it said more than is kept of a command (whatever the signal); with no signal named it still says it was ended by one', () => {
  assert.equal(cutShort('SIGKILL'), 'was cut short (ended by SIGKILL)');
  assert.equal(cutShort('SIGTERM', undefined), 'was cut short (ended by SIGTERM)');
  assert.equal(cutShort('SIGTERM', 'EACCES'), 'was cut short (ended by SIGTERM)');
  assert.equal(cutShort('SIGTERM', 'ENOBUFS'), 'was cut short (it said more than the megabyte kept of what a command says)');
  assert.equal(cutShort(null, 'ENOBUFS'), 'was cut short (it said more than the megabyte kept of what a command says)');
  for (const none of [null, undefined, '']) assert.equal(cutShort(none), 'was cut short (ended by a signal)', String(none));
});
await ok('a fast-forward still going after the limit an asking git has says so, once, and is waited for to its end; one that ends or fails sooner says nothing, and its clock is put away', async () => {
  assert.equal(STILL_AT_IT(45_000), '  still at it after 45 s. What is left is this checkout\'s fast-forward, which has no limit here: one stopped part-way can leave a checkout half moved. Nothing of the site waits on it.');
  const clocks = () => process.getActiveResourcesInfo().filter((x) => x === 'Timeout').length;
  const answers = { 'rev-parse': 'main', '--no-optional-locks': '', fetch: '', 'rev-list': '0\t1' };
  const order = [];
  // (by order, as the limit is above: the shorter wait is set before the fast-forward's clock; the longer one is set
  // after it, at the moment the fast-forward is asked for, and is that fast-forward's own end)
  const slow = async (cmd, args) => (args[0] !== 'merge' ? answers[args[0]]
    : new Promise((over) => { setTimeout(() => { order.push('the fast-forward ends'); over(''); }, 200); }));
  setTimeout(() => order.push('before'), 90);
  assert.equal(await followMain({}, slow, { say: (l) => order.push(l), after: 120 }), 'local main brought up to date');
  assert.deepStrictEqual(order, ['before', STILL_AT_IT(120), 'the fast-forward ends']);
  await wait(150);
  assert.equal(order.length, 3, 'said once');
  for (const how of ['in time', 'by failing']) {
    const said = [], before = clocks();
    let during = -1;
    const quick = async (cmd, args) => {
      if (args[0] !== 'merge') return answers[args[0]];
      during = clocks();
      if (how === 'by failing') throw Object.assign(new Error('Command failed: git'), { status: 128, stderr: 'fatal: no\n' });
      return '';
    };
    assert.equal(await followMain({}, quick, { say: (l) => said.push(l), after: 40 }), how === 'by failing' ? NOT_FOLLOWED('fatal: no') : 'local main brought up to date');
    assert.equal(during, before + 1, 'its clock runs while the fast-forward does');
    assert.equal(clocks(), before, `and is put away when the fast-forward ends ${how}`);
    await wait(100);
    assert.deepStrictEqual(said, [], `nothing is said later (${how})`);
  }
});

// --- the same, with real git in a temp folder (no network: the origin is a folder beside the clone)
{
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'y3k-ship-git-')));
  try {
    const plain = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
    // (LC_ALL=C: git answers in the machine's own language otherwise, and its words are read below)
    const env = { ...plain, LC_ALL: 'C', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
    // (each real git this test runs by itself has 30 s, and so has the node above: a test of waits that end must not
    // be able to wait without end itself)
    const git = (cwd, ...a) => { const r = spawnSync('git', a, { cwd, env, encoding: 'utf8', timeout: 30_000 }); if (r.status !== 0) throw new Error(`git ${a.join(' ')}: ${r.stderr || r.error?.message}`); return r.stdout.trim(); };
    const commit = (where, file, msg) => { writeFileSync(join(where, file), `${msg}\n`); git(where, 'add', file); git(where, 'commit', '-q', '-m', msg); return git(where, 'rev-parse', 'HEAD'); };
    const origin = join(dir, 'origin.git'), clone = join(dir, 'clone'), other = join(dir, 'other'), at = { cwd: clone, env };
    git(dir, 'init', '-q', '--bare', '-b', 'main', origin);
    git(dir, 'init', '-q', '-b', 'main', clone);
    const one = commit(clone, 'a.txt', 'one');
    git(clone, 'remote', 'add', 'origin', origin); git(clone, 'push', '-q', 'origin', 'main');
    git(dir, 'clone', '-q', origin, other);
    const two = commit(other, 'b.txt', 'two'); git(other, 'push', '-q', 'origin', 'main');
    let three = '';

    await ok('real git: where main is comes from the remote itself, while this clone has fetched nothing', async () => {
      assert.equal(await mainOf(at), two);
      assert.equal(git(clone, 'rev-parse', 'HEAD'), one); assert.equal(git(clone, 'rev-parse', 'origin/main'), one);
    });
    await ok('real git: a main checkout that is clean and has no commit of its own is brought up to date; asked again, it already was', async () => {
      assert.equal(await followMain(at), 'local main brought up to date');
      assert.equal(git(clone, 'rev-parse', 'HEAD'), two);
      assert.equal(await followMain(at), 'local main was already up to date');
      assert.equal(git(clone, 'rev-parse', 'HEAD'), two);
    });
    await ok('real git: on another branch, or with changes of its own, the checkout is left where it is, the line says which, and nothing is fetched into it; the look at its changes leaves no lock', async () => {
      three = commit(other, 'c.txt', 'three'); git(other, 'push', '-q', 'origin', 'main');
      git(clone, 'checkout', '-q', '-b', 'topic');
      assert.equal(await followMain(at), 'local main left as it is: this checkout is on topic, not main');
      git(clone, 'checkout', '-q', 'main');
      writeFileSync(join(clone, 'a.txt'), 'changed\n');
      assert.equal(await followMain(at), 'local main left as it is: this checkout has changes of its own');
      assert.equal(existsSync(join(clone, '.git', 'index.lock')), false);
      assert.equal(git(clone, 'rev-parse', 'HEAD'), two, 'not moved');
      assert.equal(git(clone, 'rev-parse', 'origin/main'), two, 'and nothing was fetched: what this clone knows of origin\'s main is as it was');
      git(clone, 'checkout', '-q', '--', 'a.txt');
    });
    await ok('real git: a commit made here between the count and the fast-forward is not walked over: git refuses, nothing is moved, and the line says the fast-forward did not go through, with git\'s own reason and not the advice it prints first', async () => {
      let mine = '';
      const racing = async (cmd, args, opts) => { if (args[0] === 'merge') mine = commit(clone, 'd.txt', 'mine'); return run(cmd, args, opts); };
      assert.equal(await followMain(at, racing), 'local main\'s fast-forward did not go through (git status here says how it was left): fatal: Not possible to fast-forward, aborting.');
      assert.ok(mine, 'the fast-forward was asked for');
      assert.equal(git(clone, 'rev-parse', 'HEAD'), mine, 'not moved');
      assert.equal(git(clone, 'rev-parse', 'origin/main'), three, 'the fetch had come');
      const r = spawnSync('git', ['merge', '-q', '--ff-only', 'origin/main'], { cwd: clone, env, encoding: 'utf8', timeout: 30_000 });
      assert.match(r.stderr, /^hint: /m, 'the control: git does print advice before its reason here (if this fails, git changed, and the line above shows less than it says)');
    });
    await ok('real git: a main with commits of its own is left where it is, and the line counts them: one beside origin\'s, then two ahead of it', async () => {
      const mine = git(clone, 'rev-parse', 'HEAD');
      assert.equal(await followMain(at), 'local main left as it is: it has 1 commit of its own that origin\'s main does not');
      assert.equal(git(clone, 'rev-parse', 'HEAD'), mine, 'not moved');
      git(clone, 'reset', '-q', '--hard', 'origin/main');
      commit(clone, 'e.txt', 'ahead one'); const ahead = commit(clone, 'f.txt', 'ahead two');
      assert.equal(await followMain(at), 'local main left as it is: it has 2 commits of its own that origin\'s main does not');
      assert.equal(git(clone, 'rev-parse', 'HEAD'), ahead, 'not moved');
      git(clone, 'reset', '-q', '--hard', 'origin/main');
      assert.equal(git(clone, 'rev-parse', 'HEAD'), three);
    });
    await ok('real git: a fast-forward git gives up on part-way (one of its files cannot be written here) leaves HEAD where it was and the checkout part-way, so the line never says "left as it is": it says to look, with git\'s reason', async () => {
      mkdirSync(join(other, 'sub')); commit(other, 'sub/keep.txt', 'four'); git(other, 'push', '-q', 'origin', 'main');
      assert.equal(await followMain(at), 'local main brought up to date');   // this clone has sub/ now
      writeFileSync(join(other, 'a.txt'), 'five\n'); writeFileSync(join(other, 'sub', 'new.txt'), 'five\n');
      git(other, 'add', 'a.txt', 'sub/new.txt'); git(other, 'commit', '-q', '-m', 'five'); git(other, 'push', '-q', 'origin', 'main');
      const five = git(other, 'rev-parse', 'HEAD'), before = git(clone, 'rev-parse', 'HEAD');
      chmodSync(join(clone, 'sub'), 0o555);   // git may not create sub/new.txt here
      // (where that holds nobody back, as root say, the scene cannot be made: that is said, and nothing is claimed of it)
      let open = true;
      try { writeFileSync(join(clone, 'sub', 'can-write.txt'), ''); rmSync(join(clone, 'sub', 'can-write.txt')); } catch { open = false; }
      if (open) {
        chmodSync(join(clone, 'sub'), 0o755);
        console.log('    (the next check shows nothing on this machine: a folder set not to be written to can still be written to here, as for root)');
        assert.equal(await followMain(at), 'local main brought up to date'); assert.equal(git(clone, 'rev-parse', 'HEAD'), five);
        return;
      }
      let said = '';
      try { said = await followMain(at); } finally { chmodSync(join(clone, 'sub'), 0o755); }
      assert.equal(said, 'local main\'s fast-forward did not go through (git status here says how it was left): error: unable to create file sub/new.txt: Permission denied');
      assert.equal(git(clone, 'rev-parse', 'HEAD'), before, 'HEAD is where it was');
      assert.equal(readFileSync(join(clone, 'a.txt'), 'utf8'), 'five\n', 'the control: and yet a file of the new commit is already here (if this fails, git changed and no longer leaves a checkout part-way, and the line could say more)');
      assert.notEqual(git(clone, '--no-optional-locks', 'status', '--porcelain'), '', 'which git status does say');
      // the way back a person would take; then it follows
      git(clone, 'reset', '-q', '--hard', 'HEAD'); git(clone, 'clean', '-fdq');
      assert.equal(await followMain(at), 'local main brought up to date');
      assert.equal(git(clone, 'rev-parse', 'HEAD'), five);
    });
    await ok('real git: an origin that is not there is said in git\'s own words, and nothing is thrown; asking where main is fails with them', async () => {
      git(clone, 'remote', 'set-url', 'origin', join(dir, 'nowhere.git'));
      const said = await followMain(at);
      assert.ok(said.startsWith('local main left as it is: fatal: ') && said.includes('does not appear to be a git repository'), said);
      const e = await fails(mainOf(at));
      assert.equal(e.message, 'Command failed: git ls-remote origin refs/heads/main'); assert.match(e.stderr, /does not appear to be a git repository/);
      git(clone, 'remote', 'set-url', 'origin', origin);
    });
    await ok('real git: asking where main is reads nothing of this clone\'s packs (one that cannot be read does not disturb it), where a fetch does', async () => {
      const pack = join(clone, '.git', 'objects', 'pack'), name = `pack-${'0'.repeat(40)}`;
      const tip = git(other, 'rev-parse', 'HEAD');   // origin's main, as the clone that pushed it knows it
      mkdirSync(pack, { recursive: true });
      writeFileSync(join(pack, `${name}.idx`), 'not an index'); writeFileSync(join(pack, `${name}.pack`), 'not a pack');
      const ls = spawnSync('git', ['ls-remote', 'origin', 'refs/heads/main'], { cwd: clone, env, encoding: 'utf8', timeout: 30_000 });
      assert.equal(ls.status, 0, ls.stderr || ls.error?.message); assert.equal(ls.stderr, ''); assert.ok(ls.stdout.startsWith(tip));
      assert.equal(await mainOf(at), tip);
      const fe = spawnSync('git', ['fetch', '-q', 'origin', 'main'], { cwd: clone, env, encoding: 'utf8', timeout: 30_000 });
      assert.ok(fe.stderr.includes(name), 'the control: a fetch does read that pack (if this fails, git changed, and the lines above show nothing)');
    });
    // (last of these: the clone is of no use to a git after it)
    await ok('real git: the 21 Dec scene itself. This clone\'s one pack index is a pipe nobody writes to, so a git that opens it waits, as for a file that is not on this Mac: where main is still answers, and the first git that waits is the look at this checkout\'s changes, which is stopped at its limit and is gone, with the line that says so and no lock left', async () => {
      const pack = join(clone, '.git', 'objects', 'pack'), tip = git(other, 'rev-parse', 'HEAD');
      for (const f of readdirSync(pack)) if (f.startsWith(`pack-${'0'.repeat(40)}`)) rmSync(join(pack, f));   // (the pack that cannot be read, from above)
      git(clone, 'repack', '-adq');   // all this clone has is in one pack now
      const idx = readdirSync(pack).filter((f) => f.endsWith('.idx'));
      assert.equal(idx.length, 1, `one pack to stand in for: ${idx}`);
      const pipe = join(pack, idx[0]);
      rmSync(pipe);
      const mk = spawnSync('mkfifo', [pipe], { encoding: 'utf8', timeout: 10_000 });
      assert.equal(mk.status, 0, mk.stderr || mk.error?.message);
      // (should this test be ended while a git waits there, nobody would be left to stop that git. So one more is
      // started first, which ends by itself whatever happens: after 20 s it opens the pipe and holds it 4 s, and a git
      // let through that way ends by itself, as measured; if the folder is gone by then, as it should be, it only ends)
      spawn('/bin/sh', ['-c', '/bin/sleep 20; exec 3<> "$1" && exec /bin/sleep 4', 'sh', pipe], { stdio: 'ignore' }).unref();
      const stopped = [];
      const quick = async (cmd, args, o = {}) => {
        try { return await run(cmd, args, o.limit ? { ...o, limit: 2500 } : o); }
        catch (e) { if (e?.code === 'ETIMEDOUT') stopped.push([args.join(' '), e.pid]); throw e; }
      };
      assert.equal(await mainOf(at, quick), tip, 'GitHub\'s word needs nothing of this clone\'s packs');
      assert.deepStrictEqual(stopped, []);
      assert.equal(await followMain(at, quick), `local main left as it is: git --no-optional-locks status --porcelain gave no answer in 2.5 s, so this stopped waiting for it. ${GIT_HINT}`);
      await ended();
      assert.equal(stopped.length, 1, JSON.stringify(stopped)); assert.equal(stopped[0][0], '--no-optional-locks status --porcelain', 'the branch\'s name had answered: it needs no pack');
      assert.ok(stopped[0][1] > 1); assert.equal(await gone(stopped[0][1]), true, 'the git that waited is gone');
      assert.equal(existsSync(join(clone, '.git', 'index.lock')), false);
    });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// --- the script itself, end to end, among a made-up git, gh, sleep and osascript
{
  const SHA = `c0ffee1${'b'.repeat(33)}`, OLD = `0ddba11${'a'.repeat(33)}`;
  const MAC = process.platform === 'darwin';
  const tabsSaid = MAC ? ['reloading the site\'s tabs on this Mac…'] : [];
  const tabsAsked = MAC ? ['osascript', 'osascript'] : [];
  const NO_TAB = 'no tab of the site open in Safari or Chrome here (the founder\'s page reloads itself anyway)';
  const LIVE = [/^ {2}0:0\d {2}live on the new commit$/, /^live in 0:[01]\d$/];
  const TOP = `git rev-parse --show-toplevel @ ${realpathSync(REPO)}`;
  const MODIFIED = 'GraphQL: Base branch was modified. Review and try the merge again. (mergePullRequest)';
  const LATER = 'Once it is merged, to wait for the site: npm run ship -- --watch';
  // Each made-up command writes what it was asked, and where, to the run's log; a stuck one is a sleep that ends by
  // itself. SHIP_STUCK_AT names the one git (by exactly what it is asked) that gives no answer; SHIP_STUCK_DEAF makes
  // that one not listen when asked to end, either. Each other SHIP_ word bends one answer: how the local main stands
  // against origin's (SHIP_APART), a fast-forward that takes its time (SHIP_SLOW_MERGE, in seconds), what gh says of a
  // merge or of the commit it became (SHIP_GH_...; SHIP_GH_LOUD says more than Node keeps of a command, 1 MB, by two
  // system tools named by their full paths, and SHIP_PUSH_LOUD does the same for a push; SHIP_GH_LOUD_ENDS and
  // SHIP_PUSH_LOUD_ENDS say as much, catch the signal Node sends them there and end with the code they name, 0 or 1),
  // a merge or a push cut short once it has begun (SHIP_GH_KILLED, SHIP_PUSH_KILLED: the made-up command says half a
  // line and ends itself with the signal nothing can refuse; the merge's half line is the start of the very one that
  // otherwise means: ask again), a git that cannot be started by the time of the push (SHIP_PUSH_GONE: once it has
  // said the commit, the made-up git makes itself a file that may not be run, so that run has a folder of made-up
  // commands to itself), how many tabs each browser says it reloaded (SHIP_TABS_...).
  const PUSH_NO = ['remote: Permission to the made-up origin denied.', 'fatal: the made-up origin refused the push'];
  const FAKES = {
    git: `#!/bin/sh
echo "git $* @ $(pwd -P)" >> "$SHIP_LOG"
if [ -n "$SHIP_STUCK_AT" ] && [ "$*" = "$SHIP_STUCK_AT" ]; then
  if [ -n "$SHIP_STUCK_DEAF" ]; then trap '' TERM; fi
  echo $$ > "$SHIP_PID"; exec /bin/sleep 30
fi
case "$*" in
  "rev-parse --show-toplevel") echo "$SHIP_ROOT" ;;
  "ls-remote origin refs/heads/main")
    if [ -z "$SHIP_NO_MAIN" ]; then printf '%s\\trefs/heads/main\\n' "$SHIP_SHA"; fi ;;
  "fetch -q origin main") ;;
  "rev-list --left-right --count HEAD...origin/main")
    if [ -n "$SHIP_APART" ]; then echo "$SHIP_APART"; else printf '0\\t1\\n'; fi ;;
  "rev-parse --abbrev-ref HEAD")
    if [ -n "$SHIP_BRANCH" ]; then echo "$SHIP_BRANCH"; else echo main; fi ;;
  "--no-optional-locks status --porcelain")
    if [ -n "$SHIP_DIRTY" ]; then echo " M a.txt"; fi ;;
  "rev-parse HEAD")
    echo "$SHIP_SHA"
    if [ -n "$SHIP_PUSH_GONE" ]; then /bin/chmod 644 "$0"; fi ;;
  "merge -q --ff-only origin/main")
    if [ -n "$SHIP_SLOW_MERGE" ]; then /bin/sleep "$SHIP_SLOW_MERGE"; fi ;;
  "push -q origin main")
    if [ -n "$SHIP_PUSH_KILLED" ]; then echo "remote: half a wo" >&2; kill -KILL $$; /bin/sleep 5; fi
    if [ -n "$SHIP_PUSH_LOUD" ]; then /usr/bin/yes "remote: no" | /usr/bin/head -c 1200000 >&2; exit 1; fi
    if [ -n "$SHIP_PUSH_LOUD_ENDS" ]; then trap "exit $SHIP_PUSH_LOUD_ENDS" TERM; /usr/bin/yes "remote: no" | /usr/bin/head -c 1200000 >&2; exit "$SHIP_PUSH_LOUD_ENDS"; fi
    if [ -n "$SHIP_PUSH_NO" ]; then echo "${PUSH_NO[0]}" >&2; echo "${PUSH_NO[1]}" >&2; exit 128; fi ;;
  *) echo "made-up git: not expected: $*" >&2; exit 97 ;;
esac
exit 0
`,
    gh: `#!/bin/sh
echo "gh $* @ $(pwd -P)" >> "$SHIP_LOG"
case "$1 $2" in
  "pr merge")
    if [ -n "$SHIP_GH_KILLED" ]; then echo "GraphQL: Base branch was modified. Review and try the mer" >&2; kill -KILL $$; /bin/sleep 5; fi
    if [ -n "$SHIP_GH_SILENT" ]; then exit 1; fi
    if [ -n "$SHIP_GH_LOUD" ]; then /usr/bin/yes "GraphQL: no" | /usr/bin/head -c 1200000 >&2; exit 1; fi
    if [ -n "$SHIP_GH_LOUD_ENDS" ]; then trap "exit $SHIP_GH_LOUD_ENDS" TERM; /usr/bin/yes "GraphQL: Base branch was modified. Review and try the merge again." | /usr/bin/head -c 1200000 >&2; exit "$SHIP_GH_LOUD_ENDS"; fi
    if [ -n "$SHIP_GH_NO" ]; then echo "a line on the other stream, which is not the reason"; echo "GraphQL: Pull request is not mergeable (mergePullRequest)" >&2; exit 1; fi
    if [ -n "$SHIP_GH_NO_OUT" ]; then echo "Pull request is not mergeable: the base branch policy prohibits the merge."; exit 1; fi
    if [ -n "$SHIP_GH_ALWAYS" ]; then echo "${MODIFIED}" >&2; exit 1; fi
    if [ -n "$SHIP_GH_RETRY" ] && [ ! -e "$SHIP_GH_RETRY" ]; then : > "$SHIP_GH_RETRY"; echo "${MODIFIED}" >&2; exit 1; fi ;;
  "pr view")
    if [ -n "$SHIP_GH_VIEW_STUCK" ]; then echo $$ > "$SHIP_PID"; exec /bin/sleep 30; fi
    if [ -n "$SHIP_GH_VIEW_NO" ]; then echo "GraphQL: Could not resolve to a PullRequest (repository.pullRequest)" >&2; exit 1; fi
    if [ -n "$SHIP_GH_VIEW_SILENT" ]; then exit 1; fi
    if [ -n "\${SHIP_GH_OID+x}" ]; then echo "$SHIP_GH_OID"; else echo "$SHIP_SHA"; fi ;;
  *) echo "made-up gh: not expected: $*" >&2; exit 97 ;;
esac
exit 0
`,
    osascript: `#!/bin/sh
echo "osascript" >> "$SHIP_LOG"
case "$2" in
  *Safari*) echo "\${SHIP_TABS_SAFARI:-0}" ;;
  *) echo "\${SHIP_TABS_CHROME:-0}" ;;
esac
exit 0
`,
    sleep: '#!/bin/sh\necho "sleep $*" >> "$SHIP_LOG"\nexit 0\n',
  };
  const e2e = realpathSync(mkdtempSync(join(tmpdir(), 'y3k-ship-run-')));
  let srv = null;
  try {
    const bin = join(e2e, 'bin'), binNoGh = join(e2e, 'bin-no-gh'), binDeadGh = join(e2e, 'bin-gh-not-to-run'), binGitGoes = join(e2e, 'bin-git-goes');
    const ALL = ['git', 'gh', 'osascript', 'sleep'];
    for (const [where, names] of [[bin, ALL], [binNoGh, ['git', 'osascript', 'sleep']], [binDeadGh, ALL], [binGitGoes, ALL]]) {
      mkdirSync(where);
      for (const name of names) { writeFileSync(join(where, name), FAKES[name]); chmodSync(join(where, name), 0o755); }
    }
    chmodSync(join(binDeadGh, 'gh'), 0o644);   // (there, and not to be run)
    // the made-up site: it is on the commit asked for, and says so. Asked under /old it is still on the version
    // before, and under /down it is in the middle of a deploy (502), for as long as it is asked. Under /blind it is
    // down the first time it is asked and up from then on, on a version that cannot name its commit.
    let blindAsked = 0;
    for (let i = 0; !srv; i += 1) {
      assert.ok(i < 20, 'a port for the made-up site');
      const s = createServer((req, res) => {
        const body = req.url === '/api/health' ? JSON.stringify({ ok: true, commit: SHA })
          : req.url === '/old/api/health' ? JSON.stringify({ ok: true, commit: OLD })
            : req.url === '/blind/api/health' && (blindAsked += 1) > 1 ? JSON.stringify({ ok: true }) : '';
        res.writeHead(body ? 200 : /^\/(down|blind)\/api\/health$/.test(req.url) ? 502 : 404, { 'content-type': 'application/json' }); res.end(body);
      });
      await new Promise((yes, no) => { s.once('error', no); s.listen(0, '127.0.0.1', yes); });
      if (s.address().port < 47821 || s.address().port > 47830) srv = s;   // (those ten are y3kode's own)
      else await new Promise((r) => s.close(r));
    }
    const site = `http://127.0.0.1:${srv.address().port}`;
    let runs = 0;
    // (oneFile: what the script says goes into the very file the made-up commands write to, each line added at its
    // end as it is said, so the file is everything that happened in the order it happened. Node writes to a file at
    // once, and that is what the order check rests on; to a pipe it was seen to do the same on this Node, and no check
    // here rests on that. Where a run says no other, the site has 25 s: a run left behind if this test died ends by
    // itself)
    const ship = (args, vars = {}, binDir = bin, oneFile = false) => new Promise((resolve) => {
      const home = join(e2e, `run-${runs += 1}`), root = join(home, 'root'), log = join(home, 'log'), pidFile = join(home, 'pid');
      mkdirSync(root, { recursive: true }); writeFileSync(log, '');
      const said = oneFile ? openSync(log, 'a') : 'pipe';
      const t0 = Date.now();
      const child = spawn(process.execPath, [SCRIPT, ...args], { cwd: home, stdio: ['ignore', said, 'pipe'],
        env: { PATH: binDir, HOME: home, Y3K_SITE: site, Y3K_GIT_LIMIT_MS: '10000', Y3K_LIVE_LIMIT_MS: '25000', SHIP_LOG: log, SHIP_ROOT: root, SHIP_SHA: SHA, SHIP_PID: pidFile, ...vars } });
      if (oneFile) closeSync(said);   // (the script has its own hold on it)
      let out = '', err = '';
      child.stdout?.setEncoding('utf8'); child.stdout?.on('data', (d) => { out += d; });
      child.stderr.setEncoding('utf8'); child.stderr.on('data', (d) => { err += d; });
      const guard = setTimeout(() => child.kill('SIGKILL'), 60_000);   // (this test's own child, by its handle)
      child.once('close', (code, signal) => { clearTimeout(guard); resolve({ code, signal, ms: Date.now() - t0, out: lines(out), err: lines(err), log: lines(readFileSync(log, 'utf8')), root, pidFile }); });
    });
    // (a made-up command that was to wait and left no pid was never started, or was stopped before it began (its file
    // is then not there, or there and empty): on a machine too busy for the limits here that can happen, and it is said
    // as that, not as a file that is missing or a pid that is none)
    const pidOf = (r) => {
      const busy = 'the made-up command that was to wait left no pid: it was never started, or it was stopped before it began (a machine too busy for this test\'s limits: run the test again)';
      assert.ok(existsSync(r.pidFile), busy);
      const pid = Number(readFileSync(r.pidFile, 'utf8'));
      assert.ok(Number.isInteger(pid) && pid > 1, busy);
      return pid;
    };

    const FETCH = 'fetch -q origin main', OLD_SITE = { Y3K_SITE: `${site}/old`, Y3K_LIVE_LIMIT_MS: '1000' };
    // what bringing the local main up to date asks of git, in its order; and its line when the fetch gave no answer
    const FOLLOW = ['rev-parse --abbrev-ref HEAD', '--no-optional-locks status --porcelain', FETCH, 'rev-list --left-right --count HEAD...origin/main', 'merge -q --ff-only origin/main'];
    const LATE_FETCH = `local main left as it is: git ${FETCH} gave no answer in 2.5 s, so this stopped waiting for it. ${GIT_HINT}`;
    const [w, p1, p2, m, o1, o2, n1, n2, n3, sm, df] = await Promise.all([
      ship(['--watch'], { SHIP_STUCK_AT: FETCH, Y3K_GIT_LIMIT_MS: '5000' }),
      ship(['51'], { SHIP_GH_RETRY: join(e2e, 'asked-once'), SHIP_STUCK_AT: FETCH, Y3K_GIT_LIMIT_MS: '2500' }),
      ship(['52']),
      ship([]),
      ship(['57'], { SHIP_GH_RETRY: join(e2e, 'asked-once-57'), Y3K_GIT_LIMIT_MS: '30000' }, bin, true),
      ship([], { Y3K_GIT_LIMIT_MS: '30000' }, bin, true),
      ship(['58'], { Y3K_SITE: `${site}/down`, Y3K_LIVE_LIMIT_MS: '1000' }),
      ship(['59'], { ...OLD_SITE, SHIP_STUCK_AT: FETCH, SHIP_STUCK_DEAF: '1', Y3K_GIT_LIMIT_MS: '2500' }),
      ship(['--watch'], OLD_SITE),
      ship(['60'], { SHIP_SLOW_MERGE: '6', Y3K_GIT_LIMIT_MS: '2500' }),
      ship(['61'], { SHIP_STUCK_AT: FETCH, SHIP_STUCK_DEAF: '1', Y3K_GIT_LIMIT_MS: '2500' }),
    ]);
    await ok('--watch asks GitHub where main is and fetches nothing here: a clone whose fetch would never answer is waited for all the same', () => {
      sameLines(w.out, ['asking GitHub where main is…', 'waiting for main as it is (c0ffee1)', ...LIVE, ...tabsSaid, NO_TAB], 'said');
      assert.deepStrictEqual(w.err, []); assert.equal(w.code, 0);
      assert.deepStrictEqual(w.log, [TOP, `git ls-remote origin refs/heads/main @ ${w.root}`, ...tabsAsked]);
    });
    await ok('a merge: GitHub is asked again while it works the merge out; the wait and the reload come first; then the local main, whose fetch gives no answer, is left with a line that says why, and that git is gone', async () => {
      sameLines(p1.out, ['merging #51…', '  GitHub is still working out the merge; asking again in 8 s', 'merged as c0ffee1', ...LIVE, ...tabsSaid, NO_TAB,
        'bringing local main up to date…', LATE_FETCH], 'said');
      assert.deepStrictEqual(p1.err, []); assert.equal(p1.code, 0);
      const at = ` @ ${p1.root}`;
      assert.deepStrictEqual(p1.log, [TOP, `gh pr merge 51 --merge${at}`, 'sleep 8', `gh pr merge 51 --merge${at}`, `gh pr view 51 --json mergeCommit --jq .mergeCommit.oid${at}`, ...tabsAsked,
        ...FOLLOW.slice(0, 3).map((s) => `git ${s}${at}`)]);
      assert.ok(pidOf(p1) > 1); assert.equal(await gone(pidOf(p1)), true, 'the git it stopped waiting for is gone');
    });
    await ok('a merge on a healthy clone ends by bringing the local main up to date: branch, changes, fetch, how it stands, fast-forward, in that order, and last', () => {
      sameLines(p2.out, ['merging #52…', 'merged as c0ffee1', ...LIVE, ...tabsSaid, NO_TAB, 'bringing local main up to date…', 'local main brought up to date'], 'said');
      assert.deepStrictEqual(p2.err, []); assert.equal(p2.code, 0);
      const at = ` @ ${p2.root}`;
      assert.deepStrictEqual(p2.log, [TOP, `gh pr merge 52 --merge${at}`, `gh pr view 52 --json mergeCommit --jq .mergeCommit.oid${at}`, ...tabsAsked,
        ...FOLLOW.map((s) => `git ${s}${at}`)]);
    });
    await ok('a push: the branch and the changes are looked at and the commit asked for before the push, so no git with a limit comes after it', () => {
      sameLines(m.out, ['looking at this checkout…', 'pushing main…', 'pushed c0ffee1', ...LIVE, ...tabsSaid, NO_TAB], 'said');
      assert.deepStrictEqual(m.err, []); assert.equal(m.code, 0);
      const at = ` @ ${m.root}`;
      assert.deepStrictEqual(m.log, [TOP, `git rev-parse --abbrev-ref HEAD${at}`, `git --no-optional-locks status --porcelain${at}`, `git rev-parse HEAD${at}`, `git push -q origin main${at}`, ...tabsAsked]);
    });
    await ok('each line is said before what it tells of begins: the merge, the wait before GitHub is asked again, the push, the tabs\' reload, the local main (what was said and what was run, in one file, in the order it happened); and the script ends when its work does', () => {
      const reload = MAC ? ['reloading the site\'s tabs on this Mac…', 'osascript', 'osascript'] : [];
      let at = ` @ ${o1.root}`;
      sameLines(o1.log, ['merging #57…', TOP, `gh pr merge 57 --merge${at}`, '  GitHub is still working out the merge; asking again in 8 s', 'sleep 8', `gh pr merge 57 --merge${at}`,
        `gh pr view 57 --json mergeCommit --jq .mergeCommit.oid${at}`, 'merged as c0ffee1', ...LIVE, ...reload, NO_TAB, 'bringing local main up to date…',
        ...FOLLOW.map((s) => `git ${s}${at}`), 'local main brought up to date'], 'a merge');
      at = ` @ ${o2.root}`;
      sameLines(o2.log, ['looking at this checkout…', TOP, `git rev-parse --abbrev-ref HEAD${at}`, `git --no-optional-locks status --porcelain${at}`, `git rev-parse HEAD${at}`,
        'pushing main…', `git push -q origin main${at}`, 'pushed c0ffee1', ...LIVE, ...reload, NO_TAB], 'a push');
      for (const r of [o1, o2]) {
        assert.deepStrictEqual(r.out, []); assert.deepStrictEqual(r.err, []); assert.equal(r.code, 0);
        assert.ok(r.ms < 20_000, `it ended ${r.ms} ms in, though each of its gits had 30 s: a limit that was not needed holds nothing open`);
      }
    });
    await ok('a site that is not live in time: said so, with what it last answered, and no tab is reloaded; after a merge the local main follows all the same; the script ends with 3, and only once a git it stopped waiting for is gone', async () => {
      const notLive = (last) => new RegExp(`^not live after 0:0[5-9] \\(last: ${last}\\); Render's dashboard has the log$`);
      let at = ` @ ${n1.root}`;
      sameLines(n1.out, ['merging #58…', 'merged as c0ffee1', /^ {2}0:0\d {2}no answer: deploying$/, 'bringing local main up to date…', 'local main brought up to date'], 'said');
      sameLines(n1.err, [notLive('down')], 'said as an error'); assert.equal(n1.code, 3);
      assert.deepStrictEqual(n1.log, [TOP, `gh pr merge 58 --merge${at}`, `gh pr view 58 --json mergeCommit --jq .mergeCommit.oid${at}`,
        ...FOLLOW.map((s) => `git ${s}${at}`)]);
      at = ` @ ${n2.root}`;
      sameLines(n2.out, ['merging #59…', 'merged as c0ffee1', /^ {2}0:0\d {2}up, still the version before$/, 'bringing local main up to date…',
        LATE_FETCH], 'said');
      sameLines(n2.err, [notLive('old')], 'said as an error'); assert.equal(n2.code, 3);
      assert.deepStrictEqual(n2.log, [TOP, `gh pr merge 59 --merge${at}`, `gh pr view 59 --json mergeCommit --jq .mergeCommit.oid${at}`, ...FOLLOW.slice(0, 3).map((s) => `git ${s}${at}`)]);
      assert.ok(pidOf(n2) > 1);   // (before the time is judged: a machine too busy to start the made-up git is said as that)
      // (one look at the site and 5 s to the next; the fetch's 2.5 s; then the 2 s given to a git that does not listen)
      assert.ok(n2.ms >= 5000 + 2500 + 1800 && n2.ms < 5000 + 2500 + 2000 + 10_000, `it left ${n2.ms} ms in`);
      assert.equal(await gone(pidOf(n2)), true, 'the git it stopped waiting for is gone');
      sameLines(n3.out, ['asking GitHub where main is…', 'waiting for main as it is (c0ffee1)', /^ {2}0:0\d {2}up, still the version before$/], 'said');
      sameLines(n3.err, [notLive('old')], 'said as an error'); assert.equal(n3.code, 3);
      assert.deepStrictEqual(n3.log, [TOP, `git ls-remote origin refs/heads/main @ ${n3.root}`]);
    });
    await ok('a fast-forward that takes longer than an asking git may is not cut short: the script says once that it is still at it, waits for it to end, and says it is done', () => {
      sameLines(sm.out, ['merging #60…', 'merged as c0ffee1', ...LIVE, ...tabsSaid, NO_TAB, 'bringing local main up to date…', STILL_AT_IT(2500), 'local main brought up to date'], 'said');
      assert.ok(STILL_AT_IT(2500).startsWith('  still at it after 2.5 s. What is left is this checkout\'s fast-forward'));
      assert.deepStrictEqual(sm.err, []); assert.equal(sm.code, 0);
      const at = ` @ ${sm.root}`;
      assert.deepStrictEqual(sm.log, [TOP, `gh pr merge 60 --merge${at}`, `gh pr view 60 --json mergeCommit --jq .mergeCommit.oid${at}`, ...tabsAsked, ...FOLLOW.map((s) => `git ${s}${at}`)]);
      assert.ok(sm.ms >= 6000, `it left ${sm.ms} ms in, and the fast-forward took 6 s`);
    });
    await ok('a run that went live, whose fetch then gives no answer and does not listen: the line says why the local main was left, the script ends well, and only once that git has been made to go', async () => {
      sameLines(df.out, ['merging #61…', 'merged as c0ffee1', ...LIVE, ...tabsSaid, NO_TAB, 'bringing local main up to date…', LATE_FETCH], 'said');
      assert.deepStrictEqual(df.err, []); assert.equal(df.code, 0);
      const at = ` @ ${df.root}`;
      assert.deepStrictEqual(df.log, [TOP, `gh pr merge 61 --merge${at}`, `gh pr view 61 --json mergeCommit --jq .mergeCommit.oid${at}`, ...tabsAsked, ...FOLLOW.slice(0, 3).map((s) => `git ${s}${at}`)]);
      assert.ok(pidOf(df) > 1);   // (before the time is judged: a machine too busy to start the made-up git is said as that)
      // (one look at the site and 5 s to the next; the fetch's 2.5 s; then the 2 s given to a git that does not listen)
      assert.ok(df.ms >= 5000 + 2500 + 1800 && df.ms < 5000 + 2500 + 2000 + 10_000, `it left ${df.ms} ms in`);
      assert.equal(await gone(pidOf(df)), true, 'the git it stopped waiting for is gone');
    });
    await ok('a first git that gives no answer and does not listen: the opening line is already said, the wait ends at the limit saying which git and what it likely means, and the script leaves only once that git is gone', async () => {
      let r = null, limit = 0;
      for (limit of [400, 1500, 5000]) {   // (a longer limit only if the machine was too busy to start the made-up git in time)
        r = await ship(['--watch'], { SHIP_STUCK_AT: 'rev-parse --show-toplevel', SHIP_STUCK_DEAF: '1', Y3K_GIT_LIMIT_MS: String(limit) });
        if (existsSync(r.pidFile)) break;
      }
      assert.ok(existsSync(r.pidFile), 'the made-up git had started and set itself not to listen');
      sameLines(r.out, ['asking GitHub where main is…'], 'said');
      sameLines(r.err, [`git rev-parse --show-toplevel gave no answer in ${limit >= 1000 ? `${limit / 1000} s` : `${limit} ms`}, so this stopped waiting for it. ${GIT_HINT}`], 'said as an error');
      assert.equal(r.code, 1);
      assert.deepStrictEqual(r.log, [TOP]);
      assert.ok(r.ms >= limit + 1800 && r.ms < limit + 10_000, `it left ${r.ms} ms in, with a limit of ${limit} and 2 s for that git to go`);
      assert.equal(await gone(pidOf(r)), true, 'that git is gone');
    });

    const BEFORE_PUSH = ['rev-parse --abbrev-ref HEAD', '--no-optional-locks status --porcelain', 'rev-parse HEAD'], LS = 'ls-remote origin refs/heads/main';
    const [d, b, u, n, q, a, g, gx, gl, e, pn, xw, ...xs] = await Promise.all([
      ship([], { SHIP_DIRTY: '1' }),
      ship([], { SHIP_BRANCH: 'topic' }),
      ship(['bogus']),
      ship(['53'], { SHIP_GH_NO: '1' }),
      ship(['56'], { SHIP_GH_SILENT: '1' }),
      ship(['54'], { SHIP_GH_ALWAYS: '1' }),
      ship(['55'], {}, binNoGh),
      ship(['68'], {}, binDeadGh),
      ship(['69'], { SHIP_GH_LOUD: '1' }),
      ship(['--watch'], { SHIP_NO_MAIN: '1' }),
      ship([], { SHIP_PUSH_NO: '1' }),
      ship(['--watch'], { SHIP_STUCK_AT: LS, Y3K_GIT_LIMIT_MS: '2500' }),
      ...BEFORE_PUSH.map((at) => ship([], { SHIP_STUCK_AT: at, Y3K_GIT_LIMIT_MS: '2500' })),
    ]);
    await ok('each git before a push has its limit in the script as it runs, and so has asking where main is: one that gives no answer ends the run there, saying which, with nothing pushed, and that git is gone', async () => {
      const late = (what) => `git ${what} gave no answer in 2.5 s, so this stopped waiting for it. ${GIT_HINT}`;
      for (const [i, r] of xs.entries()) {
        sameLines(r.out, ['looking at this checkout…'], `said (${BEFORE_PUSH[i]})`); sameLines(r.err, [late(BEFORE_PUSH[i])], 'said as an error'); assert.equal(r.code, 1);
        assert.deepStrictEqual(r.log, [TOP, ...BEFORE_PUSH.slice(0, i + 1).map((s) => `git ${s} @ ${r.root}`)], 'asked up to the one that gave no answer: nothing pushed');
        assert.ok(r.ms >= 2500 && r.ms < 2500 + 8000, `it left ${r.ms} ms in, with a limit of 2.5 s`);
        assert.ok(pidOf(r) > 1); assert.equal(await gone(pidOf(r)), true, 'that git is gone');
      }
      sameLines(xw.out, ['asking GitHub where main is…'], 'said'); sameLines(xw.err, [late(LS)], 'said as an error'); assert.equal(xw.code, 1);
      assert.deepStrictEqual(xw.log, [TOP, `git ${LS} @ ${xw.root}`]);
      assert.ok(xw.ms >= 2500 && xw.ms < 2500 + 8000, `it left ${xw.ms} ms in, with a limit of 2.5 s`);
      assert.ok(pidOf(xw) > 1); assert.equal(await gone(pidOf(xw)), true, 'that git is gone');
    });
    await ok('a push the origin refuses: "pushing main…" was said before it began, git\'s own words are the error, and nothing comes after', () => {
      sameLines(pn.out, ['looking at this checkout…', 'pushing main…'], 'said'); sameLines(pn.err, PUSH_NO, 'said as an error'); assert.equal(pn.code, 1);
      const at = ` @ ${pn.root}`;
      assert.deepStrictEqual(pn.log, [TOP, `git rev-parse --abbrev-ref HEAD${at}`, `git --no-optional-locks status --porcelain${at}`, `git rev-parse HEAD${at}`, `git push -q origin main${at}`]);
    });
    await ok('nothing is pushed from a checkout with changes, or from another branch, or for a word that is none of the three', () => {
      sameLines(d.out, ['looking at this checkout…'], 'said'); sameLines(d.err, ['uncommitted changes here: commit first'], 'error'); assert.equal(d.code, 2);
      assert.deepStrictEqual(d.log, [TOP, `git rev-parse --abbrev-ref HEAD @ ${d.root}`, `git --no-optional-locks status --porcelain @ ${d.root}`]);
      sameLines(b.out, ['looking at this checkout…'], 'said'); sameLines(b.err, ['on topic, not main: open a PR and ship its number, or ship --watch'], 'error'); assert.equal(b.code, 2);
      assert.deepStrictEqual(b.log, [TOP, `git rev-parse --abbrev-ref HEAD @ ${b.root}`]);
      sameLines(u.out, [], 'said'); sameLines(u.err, ['what is bogus? a PR number, --watch, or nothing (push main)'], 'error'); assert.equal(u.code, 2);
      assert.deepStrictEqual(u.log, []);
    });
    await ok('a merge GitHub refuses ends there, in GitHub\'s words, or in plain ones when it said nothing or gh is not there; one it is still working out is asked five times, no more', () => {
      sameLines(n.out, ['merging #53…'], 'said'); sameLines(n.err, ['GraphQL: Pull request is not mergeable (mergePullRequest)'], 'error'); assert.equal(n.code, 1);
      assert.deepStrictEqual(n.log, [TOP, `gh pr merge 53 --merge @ ${n.root}`]);
      sameLines(q.out, ['merging #56…'], 'said'); sameLines(q.err, ['gh pr merge 56 did not go through, and said nothing'], 'error'); assert.equal(q.code, 1);
      assert.deepStrictEqual(q.log, [TOP, `gh pr merge 56 --merge @ ${q.root}`]);
      const again = '  GitHub is still working out the merge; asking again in 8 s', merge = `gh pr merge 54 --merge @ ${a.root}`;
      sameLines(a.out, ['merging #54…', again, again, again, again], 'said'); sameLines(a.err, [MODIFIED], 'error'); assert.equal(a.code, 1);
      assert.deepStrictEqual(a.log, [TOP, merge, 'sleep 8', merge, 'sleep 8', merge, 'sleep 8', merge, 'sleep 8', merge]);
      sameLines(g.out, ['merging #55…'], 'said'); sameLines(g.err, ['gh, GitHub\'s command line tool, was not found on this machine: nothing was merged'], 'error'); assert.equal(g.code, 1);
      assert.deepStrictEqual(g.log, [TOP]);
    });
    await ok('a gh that is there and cannot be started (a file that may not be run): the run ends there, saying so in plain words with what the system said and that nothing was merged, and nothing is asked after it', () => {
      sameLines(gx.out, ['merging #68…'], 'said'); sameLines(gx.err, ['gh could not be started here (spawnSync gh EACCES): nothing was merged'], 'error'); assert.equal(gx.code, 1);
      assert.deepStrictEqual(gx.log, [TOP]);
    });
    await ok('a gh that did run and said more than is kept of a command (Node ends it there, though it might have ended well): it is never said as one that could not be started, nor that nothing was merged, nor in a megabyte of its own words as if they were a refusal; the line says it was cut short and why, that GitHub may or may not have taken the merge, how to look and what to run later, and gh is not asked again', () => {
      sameLines(gl.out, ['merging #69…'], 'said');
      sameLines(gl.err, ['gh pr merge 69 was cut short (it said more than the megabyte kept of what a command says): GitHub may or may not have taken the merge. gh pr view 69 says whether it is merged.', LATER], 'said as an error'); assert.equal(gl.code, 1);
      assert.deepStrictEqual(gl.log, [TOP, `gh pr merge 69 --merge @ ${gl.root}`]);
    });
    await ok('--watch with no word from GitHub on where main is ends saying so, and waits for nothing', () => {
      sameLines(e.out, ['asking GitHub where main is…'], 'said'); sameLines(e.err, ['GitHub did not say where main is'], 'error'); assert.equal(e.code, 1);
      assert.deepStrictEqual(e.log, [TOP, `git ls-remote origin refs/heads/main @ ${e.root}`]);
    });

    const VIEW = (n) => `gh pr view ${n} --json mergeCommit --jq .mergeCommit.oid`;
    const [bl, tb, gq, ge, gv, gvs, gs, go, gk, pk, pl, px] = await Promise.all([
      ship(['--watch'], { Y3K_SITE: `${site}/blind` }),
      ship(['--watch'], { SHIP_TABS_SAFARI: '1', SHIP_TABS_CHROME: '3' }),
      ship(['62'], { SHIP_GH_OID: 'null' }),
      ship(['63'], { SHIP_GH_OID: '' }),
      ship(['64'], { SHIP_GH_VIEW_NO: '1' }),
      ship(['65'], { SHIP_GH_VIEW_SILENT: '1' }),
      ship(['66'], { SHIP_GH_VIEW_STUCK: '1', Y3K_GIT_LIMIT_MS: '2500' }),
      ship(['67'], { SHIP_GH_NO_OUT: '1' }),
      ship(['70'], { SHIP_GH_KILLED: '1' }),
      ship([], { SHIP_PUSH_KILLED: '1' }),
      ship([], { SHIP_PUSH_LOUD: '1' }),
      ship([], { SHIP_PUSH_GONE: '1' }, binGitGoes),
    ]);
    await ok('a site that went down and came back on a version that cannot name its commit is taken as live, and the line says how that was told', () => {
      sameLines(bl.out, ['asking GitHub where main is…', 'waiting for main as it is (c0ffee1)', /^ {2}0:0\d {2}no answer: deploying$/, /^ {2}0:0\d {2}up, but this version cannot say which commit it is$/,
        /^live in 0:[01]\d \(it went down and came back; from now on the site says its commit\)$/, ...tabsSaid, NO_TAB], 'said');
      assert.deepStrictEqual(bl.err, []); assert.equal(bl.code, 0);
      assert.deepStrictEqual(bl.log, [TOP, `git ls-remote origin refs/heads/main @ ${bl.root}`, ...tabsAsked]);
    });
    await ok('the tabs that were reloaded are counted in the line, each browser by its name: one tab, and three tabs', () => {
      sameLines(tb.out, ['asking GitHub where main is…', 'waiting for main as it is (c0ffee1)', ...LIVE, ...tabsSaid, MAC ? 'reloaded 1 tab in Safari, 3 tabs in Google Chrome' : NO_TAB], 'said');
      assert.deepStrictEqual(tb.err, []); assert.equal(tb.code, 0);
      assert.deepStrictEqual(tb.log, [TOP, `git ls-remote origin refs/heads/main @ ${tb.root}`, ...tabsAsked]);
    });
    await ok('a merge gh took that has no merge commit yet, or whose commit gh cannot say (at all, or in time): said so, with what to run later on a line of its own; nothing is waited for, no tab is reloaded and no checkout is touched', async () => {
      const queued = (n) => `gh took the merge of #${n}, but GitHub names no merge commit for it yet (it may be queued, or waiting for checks), so there is nothing to wait for here.`;
      const unsaid = (n, why) => `gh took the merge of #${n}, but could not say which commit it became: ${why}`;
      for (const [r, n, first] of [
        [gq, 62, queued(62)],
        [ge, 63, queued(63)],
        [gv, 64, unsaid(64, 'GraphQL: Could not resolve to a PullRequest (repository.pullRequest)')],
        [gvs, 65, unsaid(65, `Command failed: ${VIEW(65)}`)],
        [gs, 66, unsaid(66, `${VIEW(66)} gave no answer in 2.5 s, so this stopped waiting for it.`)],
      ]) {
        sameLines(r.out, [`merging #${n}…`], `said (#${n})`); sameLines(r.err, [first, LATER], `said as an error (#${n})`); assert.equal(r.code, 1);
        assert.deepStrictEqual(r.log, [TOP, `gh pr merge ${n} --merge @ ${r.root}`, `${VIEW(n)} @ ${r.root}`], `asked (#${n})`);
      }
      assert.ok(gs.ms >= 2500 && gs.ms < 2500 + 8000, `it left ${gs.ms} ms in, with a limit of 2.5 s`);
      assert.ok(pidOf(gs) > 1); assert.equal(await gone(pidOf(gs)), true, 'the gh it stopped waiting for is gone');
    });
    await ok('a refusal gh says on its other stream is still the error (and where it speaks on both, the error stream\'s words are the reason: the refused merge above had a line on the other stream too)', () => {
      sameLines(go.out, ['merging #67…'], 'said'); sameLines(go.err, ['Pull request is not mergeable: the base branch policy prohibits the merge.'], 'error'); assert.equal(go.code, 1);
      assert.deepStrictEqual(go.log, [TOP, `gh pr merge 67 --merge @ ${go.root}`]);
    });
    await ok('a merge cut short once it had begun (gh ended by a signal, half a line said, the start of the very one that otherwise means: ask again): it is never said as refused or as not gone through, and its half line is no reason; the line says it was cut short and by what, that GitHub may or may not have taken the merge, how to look and what to run later, and gh is not asked again', () => {
      sameLines(gk.out, ['merging #70…'], 'said');
      sameLines(gk.err, ['gh pr merge 70 was cut short (ended by SIGKILL): GitHub may or may not have taken the merge. gh pr view 70 says whether it is merged.', LATER], 'said as an error'); assert.equal(gk.code, 1);
      assert.deepStrictEqual(gk.log, [TOP, `gh pr merge 70 --merge @ ${gk.root}`]);
    });
    await ok('a push cut short once it had begun (git ended by a signal, half a word said): it is never said as pushed, nor in git\'s half word as if origin had refused; the line says it was cut short and by what, that origin may or may not have taken it, and to run this again; nothing comes after', () => {
      sameLines(pk.out, ['looking at this checkout…', 'pushing main…'], 'said');
      sameLines(pk.err, ['git push was cut short (ended by SIGKILL): origin may or may not have taken it. Run this again: what origin already has is not sent twice.'], 'said as an error'); assert.equal(pk.code, 1);
      const at = ` @ ${pk.root}`;
      assert.deepStrictEqual(pk.log, [TOP, `git rev-parse --abbrev-ref HEAD${at}`, `git --no-optional-locks status --porcelain${at}`, `git rev-parse HEAD${at}`, `git push -q origin main${at}`]);
    });
    await ok('a push that said more than is kept of a command (Node ends it there, though it might have ended well): the line says it was cut short and why, never a megabyte of git\'s words as if origin had refused, and nothing comes after', () => {
      sameLines(pl.out, ['looking at this checkout…', 'pushing main…'], 'said');
      sameLines(pl.err, ['git push was cut short (it said more than the megabyte kept of what a command says): origin may or may not have taken it. Run this again: what origin already has is not sent twice.'], 'said as an error'); assert.equal(pl.code, 1);
      const at = ` @ ${pl.root}`;
      assert.deepStrictEqual(pl.log, [TOP, `git rev-parse --abbrev-ref HEAD${at}`, `git --no-optional-locks status --porcelain${at}`, `git rev-parse HEAD${at}`, `git push -q origin main${at}`]);
    });
    await ok('a push whose git could not be started (by then a file that may not be run): nothing of it ran, so it is never said as cut short, nor as pushed; what the system said is the error, and nothing comes after', () => {
      sameLines(px.out, ['looking at this checkout…', 'pushing main…'], 'said'); sameLines(px.err, ['spawnSync git EACCES'], 'said as an error'); assert.equal(px.code, 1);
      const at = ` @ ${px.root}`;
      assert.deepStrictEqual(px.log, [TOP, `git rev-parse --abbrev-ref HEAD${at}`, `git --no-optional-locks status --porcelain${at}`, `git rev-parse HEAD${at}`], 'asked up to the commit: no push ran');
    });

    // A command that said more than is kept of a command and still ended with a code. First, that the made-up scene
    // is that one: asked directly, the made-up command gives Node the megabyte, ENOBUFS and its own exit code.
    await ok('the scene of the two checks below is the one they claim: a made-up command that says more than is kept of a command, catches the signal Node sends it there and ends with a code gives that code (0 as well as 1) together with ENOBUFS, a pid and no signal; one that died of the signal instead would make the two checks below show nothing', () => {
      const scene = (cmd, args, vars) => spawnSync(join(bin, cmd), args, { cwd: e2e, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30_000,
        env: { PATH: bin, SHIP_LOG: join(e2e, 'scene.log'), ...vars } });
      for (const ends of [0, 1]) {
        for (const [what, r] of [
          ['gh', scene('gh', ['pr', 'merge', '9', '--merge'], { SHIP_GH_LOUD_ENDS: String(ends) })],
          ['git', scene('git', ['push', '-q', 'origin', 'main'], { SHIP_PUSH_LOUD_ENDS: String(ends) })],
        ]) {
          const tag = `the made-up ${what}, to end with ${ends}`;
          assert.equal(r.error?.code, 'ENOBUFS', `${tag}: ${r.error?.code || 'no error'}`);
          assert.equal(r.status, ends, `${tag}: status ${r.status}, signal ${r.signal}`);
          assert.equal(r.signal, null, tag); assert.ok(r.pid > 0, tag);
          assert.ok(r.stderr.length > 1024 * 1024, `${tag}: ${r.stderr.length} characters kept`);
        }
      }
    });
    const [gle1, gle0, ple0, ple1] = await Promise.all([
      ship(['71'], { SHIP_GH_LOUD_ENDS: '1' }),
      ship(['72'], { SHIP_GH_LOUD_ENDS: '0' }),
      ship([], { SHIP_PUSH_LOUD_ENDS: '0' }),
      ship([], { SHIP_PUSH_LOUD_ENDS: '1' }),
    ]);
    await ok('a merge whose gh said more than is kept of a command and then ended with a code (its megabyte made of the very line that otherwise means: ask again): it is said as cut short whatever the code, for whether GitHub took the merge is not known; no megabyte is said as a refusal, gh is not asked again, and one that ended with 0 is not taken as merged', () => {
      for (const [r, n] of [[gle1, 71], [gle0, 72]]) {
        sameLines(r.out, [`merging #${n}…`], `said (#${n})`);
        sameLines(r.err, [`gh pr merge ${n} was cut short (it said more than the megabyte kept of what a command says): GitHub may or may not have taken the merge. gh pr view ${n} says whether it is merged.`, LATER], `said as an error (#${n})`);
        assert.equal(r.code, 1, `#${n}`);
        assert.deepStrictEqual(r.log, [TOP, `gh pr merge ${n} --merge @ ${r.root}`], `asked once, and nothing after (#${n})`);
      }
    });
    await ok('a push whose git said more than is kept of a command and then ended with a code, 0 or 1: it is said as cut short, never as pushed and never in a megabyte of git\'s words; nothing comes after', () => {
      for (const [r, ends] of [[ple0, 0], [ple1, 1]]) {
        sameLines(r.out, ['looking at this checkout…', 'pushing main…'], `said (ended with ${ends})`);
        sameLines(r.err, ['git push was cut short (it said more than the megabyte kept of what a command says): origin may or may not have taken it. Run this again: what origin already has is not sent twice.'], `said as an error (ended with ${ends})`);
        assert.equal(r.code, 1, `ended with ${ends}`);
        const at = ` @ ${r.root}`;
        assert.deepStrictEqual(r.log, [TOP, `git rev-parse --abbrev-ref HEAD${at}`, `git --no-optional-locks status --porcelain${at}`, `git rev-parse HEAD${at}`, `git push -q origin main${at}`], `asked (ended with ${ends})`);
      }
    });
  } finally {
    if (srv) { srv.closeAllConnections?.(); await new Promise((r) => srv.close(r)); }
    rmSync(e2e, { recursive: true, force: true });
  }
}
await ok('in the script itself: the one git waited for in one piece is the push; no fetch stands before a wait; the end that is not live waits for what it stopped', () => {
  const src = readFileSync(SCRIPT, 'utf8');
  assert.equal((src.match(/\bsh\('git',/g) || []).length, 1);
  assert.match(src, /sh\('git', \['push', '-q', 'origin', 'main'\], at\)/);
  assert.equal((src.match(/execFileSync\(/g) || []).length, 1, 'one synchronous runner, for the push');
  assert.doesNotMatch(src, /\bsh\('gh'/);
  assert.doesNotMatch(src, /spawnSync\('git'/);
  assert.equal((src.match(/'fetch', '-q', 'origin', 'main'/g) || []).length, 1, 'one fetch, in followMain');
  assert.match(src, /if \(!got\.ok\) \{ await ended\(\); process\.exit\(3\); \}/);
});

console.log(`\n${passed} checks passed`);
