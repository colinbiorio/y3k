// Copies of the stores, and the way back (safekeep.mjs, hull.mjs, scripts/bring-back.mjs, RESTORE.md). On folders and a server of its own, with made-up people.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COPIED, NOBODYS } from '../my-copy.mjs';
import { ASIDE_FOR, KEPT_FOR, LISTS, PAGES, createSafekeep } from '../safekeep.mjs';
import { LEAST, createUniverse } from '../src/universe.mjs';
import { createEarthLight } from '../src/game/earth/light.mjs';

const ROOT = new URL('../', import.meta.url).pathname, HOUR = 3600e3, DAY = 24 * HOUR;
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };
const quiet = { error() {} }, folders = [], folder = () => { const d = mkdtempSync(join(tmpdir(), 'y3k-keep-')); folders.push(d); return d; };
let clock = Date.parse('2026-12-24T12:00:00Z');
const put = (d, f, v, t = clock) => { writeFileSync(join(d, f), typeof v === 'string' ? v : JSON.stringify(v)); utimesSync(join(d, f), t / 1000, t / 1000); };
const has = (d, f) => JSON.parse(readFileSync(join(d, f), 'utf8'));

try {
  await ok('every store the site keeps is swept, so every one can be mended', () => {
    const hull = readFileSync(join(ROOT, 'hull.mjs'), 'utf8');
    for (const f of [...Object.keys(COPIED), ...Object.keys(NOBODYS)]) if (!['.hull.json', '.desk-market.json', '.gone.json', '.bring-back.json'].includes(f)) assert.ok(hull.includes(`'${f}'`), `${f} is not in hull.mjs STORES`);
  });

  await ok('what has changed is copied, what has not is not, and a broken one never is', async () => {
    const d = folder(), k = createSafekeep({ dir: d, now: () => clock, log: quiet });
    put(d, '.accounts.json', [{ id: 'a' }]); put(d, '.posts.json', []); put(d, '.half.json', '[{"id":'); put(d, '.session_secret', 'not a store');
    assert.deepEqual((await k.take()).sort(), ['.accounts.json', '.posts.json']); clock += HOUR; assert.deepEqual(await k.take(), []);
    put(d, '.accounts.json', [{ id: 'a' }, { id: 'b' }]); assert.deepEqual(await k.take(), ['.accounts.json']);
    // another process, with nothing remembered, does not copy it all again
    clock += HOUR; assert.deepEqual(await createSafekeep({ dir: d, now: () => clock, log: quiet }).take(), []);
    assert.equal(k.copies('.accounts.json').length, 2); assert.equal(JSON.parse(k.asOf('.accounts.json', clock - 2 * HOUR).text).length, 1); assert.equal(k.asOf('.accounts.json', 5), null);
    assert.equal(statSync(join(d, '.copies')).mode & 0o077, 0); assert.equal(statSync(join(d, '.copies/accounts.json', `${k.copies('.accounts.json')[0]}.gz`)).mode & 0o077, 0);
    // a copy that cannot be read is passed over for the one before it
    writeFileSync(join(d, '.copies/accounts.json', `${k.copies('.accounts.json')[1]}.gz`), 'not a copy'); assert.equal(JSON.parse(k.asOf('.accounts.json').text).length, 1);
  });

  await ok('they thin out, and nothing outlives its week; the newest always stays', () => {
    const k = createSafekeep({ dir: folder(), log: quiet }), t0 = Date.parse('2026-12-01T00:30:00Z'); let list = [], now = t0;
    for (let h = 0; h < 24 * 20; h++) { now = t0 + h * HOUR; list.push(now); const go = new Set(k.spent(list, now)); list = list.filter((c) => !go.has(c)); }
    assert.ok(list.filter((c) => now - c <= DAY).length >= 24); assert.ok(list.length < 36, String(list.length)); assert.ok(now - list[1] <= KEPT_FOR && now - list[0] < KEPT_FOR + 2 * DAY);
    assert.deepEqual(k.spent([5], now), []);                                                      // never changed since: it stays
    assert.deepEqual(k.spent([now - 40 * DAY, now - KEPT_FOR], now), [now - 40 * DAY]);            // changed a week ago: what was before it goes
    assert.deepEqual(k.spent([now - 40 * DAY, now - KEPT_FOR + 1], now), []);
  });

  await ok('they keep within their share of the disk, and stop when it is nearly full', async () => {
    const d = folder(), k = createSafekeep({ dir: d, now: () => clock, most: 400, log: quiet });
    for (let i = 0; i < 8; i++) { clock += HOUR; put(d, '.posts.json', [String(Math.sin(i)).repeat(9)]); put(d, '.mind.json', { i }); await k.take(); }
    assert.ok(k.state().bytes <= 400, String(k.state().bytes)); assert.equal(has(d, '.mind.json').i, JSON.parse(k.asOf('.mind.json').text).i); assert.ok(k.asOf('.posts.json'));
    const full = folder(); put(full, '.posts.json', []); assert.deepEqual(await createSafekeep({ dir: full, room: Infinity, log: quiet }).take(), []);
  });

  await ok('what was set aside goes after a month', async () => {
    const d = folder(), k = createSafekeep({ dir: d, now: () => clock, log: quiet }), old = `.posts.json.corrupt-${clock - ASIDE_FOR - 1}`, young = `.posts.json.before-${clock - DAY}`;
    put(d, old, 'x'); put(d, young, 'x'); put(d, '.gone.json', { u: { at: clock - ASIDE_FOR - 1, pids: [] }, v: { at: clock, pids: [] } }); await k.tidy();
    assert.ok(!existsSync(join(d, old)) && existsSync(join(d, young))); assert.deepEqual(Object.keys(k.gone()), ['v']);
  });

  // ---- the whole site, broken and brought back -------------------------------
  await ok('what the first to come fixed for everyone is copied and comes back the same: ground, stars, their worlds, a seed on the way', async () => {
    const d = folder(), k = createSafekeep({ dir: d, now: () => clock, log: quiet }), stars = join(d, PAGES); let t = clock, n = 100; const mk = () => createUniverse({ dir: d, now: () => t, seed: () => ++n });
    const U = mk(), E = createEarthLight({ dir: d }), { ticket, system } = await U.cross('hr509'), far = await U.cross('hr7001'); t += LEAST.forming; await U.arrive('hr509', ticket); await U.save(); E.arrive(46, 7); await E.save();
    mkdirSync(join(d, 'first-light/earth/9'), { recursive: true }); writeFileSync(join(d, 'first-light/earth/9/1.y3e'), 'ground');
    assert.deepEqual((await k.take()).sort(), [...Object.keys(LISTS), PAGES].sort()); assert.deepEqual(await k.take(), []); assert.ok(!readdirSync(join(d, '.copies'), { recursive: true }).some((f) => /y3e|earth/.test(f)), 'the ground is not copied');
    const page = join(stars, '9', 'hr509.json'), was = readFileSync(page, 'utf8'), lit = readFileSync(join(d, 'first-light/lit.json'), 'utf8');
    for (const spoil of [() => rmSync(join(d, 'first-light'), { recursive: true }), () => { writeFileSync(page, was.slice(0, 40)); writeFileSync(join(stars, 'index.json'), ''); writeFileSync(join(d, 'first-light/lit.json'), '{'); }]) {
      spoil(); const r = spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./hull.mjs')"], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, DATA_DIR: d } }); assert.equal(r.status, 0, r.stderr);
      assert.equal(readFileSync(page, 'utf8'), was); assert.equal(readFileSync(join(d, 'first-light/lit.json'), 'utf8'), lit); const V = mk(), again = await V.cross('hr509'); assert.ok(again.lit); assert.deepEqual(again.system, system); assert.deepEqual((await V.cross('hr7001', far.ticket)).system, far.system, 'the seed on the way'); assert.equal(createEarthLight({ dir: d }).arrive(46, 7).first, false);
    }
    // the list went back to before it was reached: its page says it was, and nobody makes other worlds there
    writeFileSync(join(stars, 'index.json'), '{"v":1,"lit":{}}'); const W = mk(); assert.deepEqual(W.list().lit, ['hr509']); assert.deepEqual((await W.cross('hr509')).system, system);
    const to = folder(); assert.ok(k.writeOut(to).some((o) => o.name === 'first-light/lit.json')); assert.equal(readFileSync(join(to, 'first-light/lit.json'), 'utf8'), lit);
    clock += KEPT_FOR * 3; await k.tidy(); assert.ok(existsSync(join(d, '.copies/first-light-pages/9/hr509.json.gz')), 'a page is kept for good');
  });

  const data = folder(), PW = 'a-made-up-password', port = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); }), base = `http://127.0.0.1:${port}`;
  let child;
  const boot = async () => { child = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: String(port), DATA_DIR: data, FOUNDER_PASSWORD: '', ANTHROPIC_API_KEY: '', RENDER: '' } }); for (let i = 0; i < 100; i++) { try { if ((await fetch(base + '/api/health')).ok) return; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 100)); } throw new Error('it did not start'); };
  const halt = async () => { if (child?.exitCode === null) { child.kill('SIGTERM'); await new Promise((r) => child.once('exit', r)); } };
  const post = async (p, b, cookie) => { const r = await fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(b) }); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0] }; };
  const join_ = (u) => post('/api/auth/signup', { email: `${u}@example.com`, username: u, password: PW, age17: true, terms: true });
  const comesIn = async (u) => (await post('/api/auth/login', { identifier: u, password: PW })).status;
  const real = createSafekeep({ dir: data, log: quiet });
  try {
    await boot(); await join_('ann'); await join_('bob'); await halt(); await real.take(); const T = Date.now(); await new Promise((r) => setTimeout(r, 20));
    await ok('accounts damaged, emptied or gone: the next start brings them back, and everybody can sign in', async () => {
      for (const how of [(f) => writeFileSync(f, readFileSync(f, 'utf8').slice(0, 90)), (f) => writeFileSync(f, ''), (f) => unlinkSync(f)]) {
        how(join(data, '.accounts.json')); await boot(); assert.equal(await comesIn('ann'), 200); assert.equal(await comesIn('bob'), 200); await halt();
      }
      assert.equal(readdirSync(data).filter((f) => f.startsWith('.accounts.json.corrupt-')).length, 1, 'the damaged one is still there to look at');
      assert.ok(has(data, '.hull.json').some((i) => i.where === 'store-put-back' && /\.accounts\.json was corrupt: put back/.test(i.what)));
    });
    await ok('back to a moment, asked for by hand: it is looked at first, it happens once, and whoever left stays gone', async () => {
      await boot(); const bob = (await post('/api/auth/login', { identifier: 'bob', password: PW })).cookie; assert.equal((await join_('cat')).status, 200);
      assert.equal((await post('/api/me/delete', { password: PW }, bob)).status, 200); await halt();
      const run = (...a) => { const r = spawnSync(process.execPath, ['scripts/bring-back.mjs', '--dir', data, ...a], { cwd: ROOT, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
      assert.match(run().out, /\.accounts\.json\s+\d+ copies/); const at = new Date(T).toISOString(), there = join(folder(), 'then');
      assert.equal(run('--at', at, '--to', there).code, 0); assert.deepEqual(has(there, '.accounts.json').map((a) => a.username).sort(), ['ann', 'bob']); assert.equal(run('--at', at, '--to', there).code, 1);
      assert.equal(run('--at', 'yesterday-ish', '--ask').code, 1); assert.equal(run('--at', at, '--ask', '--only', '.nothing.json').code, 1); assert.equal(run('--at', '2020-01-01', '--ask').code, 1);
      assert.equal(run('--at', at, '--ask').code, 0); assert.deepEqual(has(data, '.accounts.json').map((a) => a.username).sort(), ['ann', 'cat'], 'asking changes nothing');
      await boot(); assert.equal(await comesIn('ann'), 200); assert.equal(await comesIn('cat'), 401); assert.equal(await comesIn('bob'), 401, 'bob closed his account, and no copy undoes that'); await halt();
      const pres = has(data, '.presences.json'), ids = has(data, '.accounts.json').map((a) => a.id); assert.ok(pres.length && pres.every((p) => ids.includes(p.ownerUid)));
      assert.ok(!existsSync(join(data, '.bring-back.json'))); assert.ok(readdirSync(data).some((f) => f.startsWith('.accounts.json.before-')));
      await boot(); assert.equal((await join_('dee')).status, 200); await halt(); await boot(); assert.equal(await comesIn('dee'), 200, 'it happened once');
    });
    await ok('none of it can be asked for over the web', async () => {
      for (const p of ['/.copies/accounts.json', '/.gone.json', '/.bring-back.json', '/safekeep.mjs', `/.copies/accounts.json/${real.copies('.accounts.json')[0]}.gz`]) assert.equal((await fetch(base + p)).status, 403, p);
      assert.equal((await fetch(base + '/api/hull')).status, 403);
    });
  } finally { await halt(); }
  console.log(`\n${passed} checks passed.`);
} finally { for (const d of folders) rmSync(d, { recursive: true, force: true }); }
