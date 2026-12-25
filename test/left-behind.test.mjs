// A thing left for others (src/game/things/left.mjs, left.js; common.mjs; server.mjs UNIVERSE_OPEN): the reader, what stands and cannot
// be moved, leaving and taking back, then a real server with the switch off and with it on.
//   node test/left-behind.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { createGroundAt } from '../src/game/things/ground-at.mjs';
import { anchorOf, frameOf } from '../src/game/earth/lay.mjs';
import { anchorIn } from '../src/game/worlds/ground.js';
import { boxOf, cleanLeft, clearAt, keptForm, leaveForm, mayLeaveAt, nearGround } from '../src/game/things/left.mjs';
import { AGAIN, COPIES, createLeft } from '../src/game/things/left.js';
import { PROMISE } from '../src/game/things/left-sheet.js';
import { ISLAND } from '../src/game/space/site.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url))), data = mkdtempSync(join(tmpdir(), 'y3k-left-behind-'));
let n = 0, child = null; const check = async (name, fn) => { await fn(); n += 1; console.log('  ✓ ' + name); };
const HUT = 'a hut\noak post -1.5 0 -1.5 -1.5 2.2 -1.5 .16 .16 times 2 3 0 0\noak post -1.5 0 1.5 -1.5 2.2 1.5 .16 .16 times 2 3 0 0\npine beam -1.8 2.3 -1.5 1.8 2.3 -1.5 .2 .2 times 2 0 0 3\nthatch box 0 2.55 0 3.8 .3 3.8';
const BLOCK = 'a block\ngranite box 0 .5 0 2 1 2', BALLS = 'balls\nloose\noak ball 0 .5 0 .5 lit\noak ball 2 .5 0 .5', SITE = 'sol/earth/51,-2.384', MOON = anchorIn('moon', 10, 20).site;
const at = (site, floor = () => 0) => createThings({ site, floor }), run = (T, s = 8, body = null) => { for (let i = 0; i < s * 60; i++) T.step(1 / 60, body, {}); };
const built = (text, p = [10, 0, 5], floor = () => 0, site = SITE) => { const T = at(site, floor), r = T.build(readBuild(text), { p, yaw: 0.6 }); assert.equal(r.did, 'up'); run(T); return { T, t: r.t, ...leaveForm(T.keep([r.t])[0], T.bodies(r.t)) }; };
const copy = (v) => JSON.parse(JSON.stringify(v));
try {
  await check('what is kept is what our own code makes of it, the same each time, and it stands where it stood', () => {
    for (const s of [HUT, BLOCK, BALLS]) {
      const { T, t, at: a, data } = built(s), kept = cleanLeft(copy(data)); assert.ok(kept, s); assert.deepEqual(cleanLeft(copy(kept)), kept);
      const m = at(SITE).raise(keptForm({ site: SITE, name: 'n', at: a, data: kept })), was = boxOf(T.bodies(t)), is = boxOf(m.bodies);
      for (let k = 0; k < 3; k++) assert.ok(Math.abs(was.lo[k] - is.lo[k]) < 0.01 && Math.abs(was.hi[k] - is.hi[k]) < 0.01, `${s}: ${was.lo} ${is.lo}`);
    }
  });
  await check('no word of its maker and no flame is in it, and nothing that was not asked for', () => {
    const { data } = built(BALLS), kept = cleanLeft({ ...copy(data), design: { ...copy(data.design), name: 'call me', odd: ['words'], note: 'words' }, note: 'words', name: 'words', site: 'words' }), s = JSON.stringify(kept);
    assert.ok(!/words|call me|lit/.test(s), s); assert.ok(Object.keys(kept).every((k) => ['v', 'off', 'design', 'q0', 'broke', 'n', 'snaps', 'bodies', 'r'].includes(k)), Object.keys(kept).join());
  });
  await check('what is not one thing at rest, all in one place, is refused', () => {
    const { data } = built(BALLS), bad = (fn) => { const d = copy(data); fn(d); let r = null; try { r = cleanLeft(d); } catch { /* the store refuses what throws */ } assert.equal(r, null, String(fn)); };
    bad((d) => { d.bodies[0].at[0] = null; }); bad((d) => { d.bodies[0].at[0] += 300; }); bad((d) => { d.bodies[1].at[1] = 9000; }); bad((d) => { for (const b of d.bodies) b.at[0] += 5; });
    bad((d) => { d.bodies[1].of = d.bodies[0].of; }); bad((d) => { d.bodies[0].of = [99]; }); bad((d) => { d.bodies[0].of = ['0']; }); bad((d) => { d.bodies[0].q = [3, 0, 0, 0]; }); bad((d) => { d.bodies = []; }); bad((d) => { delete d.bodies; });
    bad((d) => { d.design.pieces[0].of = 'constructor'; }); bad((d) => { d.design.pieces = []; }); bad((d) => { d.design = null; }); for (const v of [null, 1, 'x', [], {}]) assert.equal(cleanLeft(v), null);
  });
  await check('the longest thing it could be sent is read in a moment', () => {
    const d = { design: { name: '', on: 'land', pieces: Array.from({ length: 72 }, () => ({ of: 'oak', form: 'pole', n: [-2, 1, 0, 2, 1, 0, 0.5, 0.5] })) }, q0: [0, 0, 0, 1], bodies: [{ of: Array.from({ length: 72 }, (_, i) => i), joints: [], at: [0, 0, 0], q: [0, 0, 0, 1] }] };
    const t = process.cpuUsage(); try { cleanLeft(d); } catch { /* refused */ } const c = process.cpuUsage(t); assert.ok(c.user + c.system < 1.5e6, `${(c.user + c.system) / 1e3} ms`);
  });
  await check('it may be left on real ground somebody has come to, and nowhere else', () => {
    const lit = (s) => s === SITE;
    assert.ok(mayLeaveAt(SITE, [0, 0, 0], lit) && mayLeaveAt(ISLAND, [900, 3, 40], lit));
    for (const [s, a] of [['void', [0, 0, 0]], ['sol/earth/10,10', [0, 0, 0]], ['sol/earth/51.0,-2.384', [0, 0, 0]], ['sol/jupiter/1,1', [0, 0, 0]], [SITE, [1e6, 0, 0]], [SITE, [0, 1e6, 0]], [SITE, null], [7, [0, 0, 0]]]) assert.ok(!mayLeaveAt(s, a, lit), String(s));
    assert.ok(clearAt(ISLAND).some((c) => Math.hypot(c.at[0] + 224, c.at[2] + 1296) < c.r), 'the beach where people arrive'); assert.deepEqual(clearAt('constructor'), []);
  });

  // the page's half, with a store of our own at the other end of the wire
  const world = (o = {}) => { const rows = [], w = { rows, shut: false, asked: 0, send: async (path, b) => { w.asked += 1; if (!b) return { ok: true, status: 200, you: w.you ?? null, left: copy(rows), ...(w.shut ? { shut: true } : {}) }; if (b.remove) { const i = rows.findIndex((r) => r.id === b.remove && r.mine); if (i < 0) return { ok: false, status: 404, error: 'gone' }; rows.splice(i, 1); return { ok: true, status: 200 }; } const data = cleanLeft(copy(b.data)); if (!data) return { ok: false, status: 400, error: 'no' }; const r = { id: 'r' + w.asked, kind: 'thing', site: b.site, at: b.at, name: b.name, data, by: 'ann', handle: null, mine: true }; rows.push(r); return { ok: true, status: 200, left: copy(r) }; }, ...o }; return w; };
  const theirs = (text, p, more = {}) => { const { at: a, data } = built(text, p); return { id: 'x' + p, kind: 'thing', site: SITE, at: a, name: 'theirs', data: cleanLeft(copy(data)), by: 'bea', handle: 'bea-ai', mine: false, ...more }; };
  const settle = () => new Promise((r) => setTimeout(r, 5)), store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
  await check('what somebody left is solid and nobody moves it: not a weight on it, not a hand, not a shove, not a blow', async () => {
    const T = at(SITE), w = world(), L = createLeft({ T, site: SITE, floor: () => 0, send: w.send }); w.rows.push(theirs(BLOCK, [0, 0, 0])); L.step(0.1, [30, 0, 0]); await settle(); assert.equal(L.list.length, 1);
    const b = L.list[0].bodies[0], was = [...b.p], c = [b.p[0], b.p[2]], r = T.build(readBuild('a stone\ngranite ball 0 .4 0 .4'), { p: [c[0], 6, c[1]], yaw: 0 }); assert.equal(r.did, 'up'); const own = T.bodies(r.t)[0]; own.p = [c[0], 3, c[1]]; own.asleep = false; run(T, 6);
    assert.ok(own.p[1] > 1.2, 'it fell through: ' + own.p); T.strike([...was], [0, 0, 9000]); T.physics.heat([...was], 2, 900); run(T, 1); assert.deepEqual(b.p, was); assert.ok(!T.reach([c[0] + 1.5, 0, c[1]]) || T.reach([c[0] + 1.5, 0, c[1]]).id === r.t.id);
    assert.ok(T.solid(was) && T.clear([c[0] - 9, 0.5, c[1]], [c[0] + 9, 0.5, c[1]]) < 0.6); assert.equal(T.keep().length, 1, 'it was kept as one of theirs'); L.off(); assert.ok(!T.solid(was));
  });
  await check('one that stands up round somebody lets them out, and is solid after', async () => {
    const T = at(SITE), w = world(), L = createLeft({ T, site: SITE, floor: () => 0, send: w.send }), row = theirs(BLOCK, [0, 0, 0]), p = [row.at[0], 0, row.at[2]]; w.rows.push(row); L.step(0.1, p); await settle();
    const mid = [p[0], 0.5, p[2]]; assert.ok(!T.solid(mid)); L.step(0.1, p); assert.ok(!T.solid(mid)); L.step(0.1, [p[0] + 9, 0, p[2]]); assert.ok(T.solid(mid));
  });
  await check('what hangs in the air is not shown; what stands on another is; hidden stays hidden on the next visit', async () => {
    const T = at(SITE), w = world(), S = store(), one = theirs(BLOCK, [0, 0, 0]), up = { ...one, id: 'up', at: [one.at[0], 1, one.at[2]] }, air = { ...one, id: 'air', at: [one.at[0] + 20, 9, one.at[2]] }; w.rows.push(up, one, air);
    const L = createLeft({ T, site: SITE, floor: () => 0, storage: S, send: w.send }), p = [12, 0, 0]; L.step(0.1, p); await settle(); assert.deepEqual(L.tell(p).map((r) => r.id).sort(), [one.id, 'up'].sort());
    L.hide('up', p); assert.deepEqual(L.tell(p).map((r) => r.id), [one.id]); L.off(); const M = createLeft({ T, site: SITE, floor: () => 0, storage: S, send: w.send }); M.step(0.1, p); await settle(); assert.deepEqual(M.tell(p).map((r) => r.id), [one.id]);
    M.show(false, p); assert.equal(T.physics.fixed.length, 0); M.show(true, p); assert.equal(M.list.length, 1);
  });
  await check('left, it goes from this browser to everyone; taken back, it is this browser\'s again and gone from the world', async () => {
    const { T, t } = built(HUT), w = world(), L = createLeft({ T, site: SITE, floor: () => 0, send: w.send }), p = [0, 0, 0], was = boxOf(T.bodies(t)); L.step(0.1, p); await settle();
    assert.deepEqual(await L.leave(t, 'our hut', p), { ok: true }); assert.deepEqual([T.list.length, w.rows.length, L.tell(p)[0].name, L.tell(p)[0].mine], [0, 1, 'our hut', true]);
    const r = await L.back(w.rows[0].id, p); assert.ok(r.ok && r.t); assert.deepEqual([T.list.length, w.rows.length, L.list.length, T.list[0].name], [1, 0, 0, 'our hut']); const is = boxOf(T.bodies(r.t)); for (let k = 0; k < 3; k++) assert.ok(Math.abs(is.lo[k] - was.lo[k]) < 0.01);
    run(T, 5); assert.equal(T.how(r.t), 'standing');
  });
  await check('refused or out of reach, nothing is lost: it is still theirs, here', async () => {
    const { T, t } = built(HUT), L = createLeft({ T, site: SITE, floor: () => 0, send: async () => { throw new Error('the line is down'); } }); assert.match((await L.leave(t, 'x', [0, 0, 0])).error, /did not reach/); assert.equal(T.list.length, 1);
    const w = world(), M = createLeft({ T, site: SITE, floor: () => 0, send: w.send }); w.rows.push(theirs(BLOCK, [40, 0, 0])); M.step(0.1, [0, 0, 0]); await settle(); assert.match((await M.back(w.rows[0].id, [0, 0, 0])).error, /not yours/); assert.equal(w.rows.length, 1);
  });
  await check('what hovers, or lies under the ground, is not shown to anybody', async () => {
    const T = at(SITE), w = world(), L = createLeft({ T, site: SITE, floor: () => 0, send: w.send }), row = theirs(BALLS, [0, 0, 0]), up = copy(row), low = { ...copy(row), id: 'low', at: [60, -9, 0] }; up.id = 'up'; up.at[0] += 30; up.data.bodies[1].at[1] += 5; w.rows.push(row, up, low);
    L.step(0.1, [15, 0, 0]); await settle(); assert.deepEqual(L.tell([15, 0, 0]).map((r) => r.id), [row.id]);
  });
  await check('a person\'s own is always listed for them to take back, standing or not, shown or not', async () => {
    const T = at(SITE), w = world(), L = createLeft({ T, site: SITE, floor: () => 0, send: w.send }), p = [0, 0, 0]; w.rows.push(theirs(BLOCK, [0, 0, 9], { id: 'hung', mine: true, at: [0, 30, 9] }), theirs(BLOCK, [90, 0, 0], { id: 'far', mine: true })); L.step(0.1, p); await settle();
    assert.deepEqual(L.tell(p, 40).map((r) => r.id), ['hung', 'far']); L.show(false, p); assert.equal(L.tell(p, 40).length, 2); assert.ok((await L.back('hung', p)).ok); assert.equal(T.list.length, 1);
  });
  await check('one maker\'s heap does not push everyone else\'s out of sight', async () => {
    const T = at(SITE), w = world(), L = createLeft({ T, site: SITE, floor: () => 0, send: w.send }), wall = theirs('a wall\n' + Array.from({ length: 8 }, (_, j) => `granite box ${-2.4 + (j % 2) * 0.3} ${0.25 + j * 0.5} 0 .6 .5 .5 times 9 .6 0 0`).join('\n'), [0, 0, 0]);
    for (let i = 0; i < 8; i++) w.rows.push({ ...wall, id: 'w' + i, at: [i * 8, 0, 20] }); w.rows.push(theirs(BLOCK, [0, 0, -60], { id: 'kind', by: 'cal' })); L.step(0.1, [0, 0, 20]); await settle(); const ids = L.list.map((r) => r.row.id); assert.ok(ids.includes('kind'), ids.join()); assert.ok(ids.length >= 6, 'room was left empty: ' + ids);
  });
  await check('taken down, or back from elsewhere, it is its maker\'s again here, and they are told; never on another\'s account', async () => {
    const { T, t } = built(HUT), w = world({ you: 'ann' }), S = store(), L = createLeft({ T, site: SITE, floor: () => 0, storage: S, send: w.send }), p = [0, 0, 0]; await L.fresh(p); assert.ok((await L.leave(t, 'our hut', p)).ok); w.rows.length = 0;
    for (const you of [null, 'bea']) { w.you = you; await L.fresh(p); assert.deepEqual([T.list.length, L.said], [0, undefined]); }
    w.you = 'ann'; await L.fresh(p); assert.deepEqual([T.list.length, T.list[0].name, L.said.name], [1, 'our hut', 'our hut']); L.said = null; await L.fresh(p); assert.deepEqual([T.list.length, L.said], [1, null]);
    // in a crowded place too: what is theirs is always sent (server.mjs), so what is not among them is gone; and a copy of all that one person may leave is kept
    for (let i = 0; i < 230; i++) w.rows.push({ ...theirs(BLOCK, [300, 0, i]), id: 'c' + i });
    const old = Object.fromEntries(Array.from({ length: 199 }, (_, i) => ['old' + i, { by: 'ann', at: [0, 0, 0], entry: { site: 'elsewhere' } }])); S.setItem(COPIES, JSON.stringify(old)); w.you = 'ann'; const N = built(BLOCK, [30, 0, 5]), K = createLeft({ T: N.T, site: SITE, floor: () => 0, storage: S, send: w.send }); await K.fresh(p); assert.ok((await K.leave(N.t, 'mine', p)).ok);
    assert.equal(Object.keys(JSON.parse(S.getItem(COPIES))).length, 200); await K.fresh(p); assert.equal(N.T.list.length, 0, 'it stands: nothing comes back'); w.rows.splice(w.rows.findIndex((r) => r.mine), 1); await K.fresh(p); assert.deepEqual([N.T.list.length, K.said.name], [1, 'mine']);
    assert.match(readFileSync(join(ROOT, 'server.mjs'), 'utf8'), /UNIVERSE_OPEN \? onCommon\(me\?\.id \|\| null\)\.row : \(r\) => !!me && r\.uid === me\.id, me\?\.id\)\.map/);
  });
  await check('nothing is left that stands on what others cannot see', async () => {
    const { T, t } = built(BLOCK), c = T.bodies(t)[0].p, r = T.build(readBuild('a stone\ngranite box 0 .3 0 .6 .6 .6'), { p: [c[0], 1.2, c[2]], yaw: 0 }); const b = T.bodies(r.t)[0]; b.p = [c[0], 1.4, c[2]]; b.asleep = false; run(T); assert.ok(b.p[1] > 1.1, String(b.p));
    const w = world(), L = createLeft({ T, site: SITE, floor: () => 0, send: w.send }), p = [0, 0, 0]; assert.match((await L.leave(r.t, 'x', p)).error, /only you can see/); assert.ok((await L.leave(t, 'y', p)).ok); assert.ok((await L.leave(r.t, 'x', p)).ok);
  });
  await check('the server knows the ground: not far over it, nor under it, nor over a place made by hand', async () => {
    const g = createGroundAt({ square: async () => null, made: async () => null, ms: 100 }), G = await g(ISLAND, -235, -1390), h = G.height(-235, -1390), M = await g(MOON, 10, 10), m = M.height(10, 10); assert.equal(await g(SITE, 0, 0), null);
    for (const [y, ok] of [[h, true], [h + 40, true], [h + 200, false], [h - 200, false]]) assert.equal(nearGround([-235, y, -1390], G), ok, String(y)); for (const [y, ok] of [[m, true], [m + 9000, false], [0, false]]) assert.equal(nearGround([10, y, 10], M), ok);
    assert.ok(!mayLeaveAt(anchorOf(25.7188, 32.6573).site, frameOf(anchorOf(25.7188, 32.6573).lat, anchorOf(25.7188, 32.6573).lon).to(25.7188, 32.6573).toSpliced(1, 0, 0), () => true), 'over Karnak');
  });
  await check('while it is shut the page asks once for a place and not again by the clock', async () => {
    const w = world({ shut: true }), L = createLeft({ T: at(SITE), site: SITE, floor: () => 0, send: w.send }); for (let i = 0; i < 400; i++) { L.step(1, [0, 0, 0]); if (i < 3) await settle(); } assert.deepEqual([w.asked, L.shut], [1, true]);
  });

  // a real server
  const port = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); }), base = `http://127.0.0.1:${port}`;
  const start = async (open) => {
    child = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: String(port), DATA_DIR: data, FOUNDER_PASSWORD: '', ANTHROPIC_API_KEY: '', RENDER: '', RATE_MAX: '1000', RATE_CHEAP_MAX: '1000', UNIVERSE_OPEN: open } });
    for (let i = 0; i < 200; i++) { try { if ((await fetch(`${base}/api/health`)).ok) return; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 150)); } assert.fail('the server did not come up');
  };
  const stop = async () => { if (child && child.exitCode === null) { child.kill('SIGTERM'); await new Promise((r) => child.once('exit', r)); } };
  const get = async (path, cookie) => { const r = await fetch(base + path, { headers: cookie ? { cookie } : {} }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
  const post = async (path, body, cookie) => { const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }); return { status: r.status, set: (r.headers.get('set-cookie') || '').split(';')[0], ...(await r.json().catch(() => ({}))) }; };
  // (on the Moon: its heights are a file here, and the suite asks nobody else for any)
  const lift = (await createGroundAt({})(MOON, 10, 5)).height(10, 5), { at: a, data: d } = built(HUT, [10, lift, 5], () => lift), body = { kind: 'thing', site: MOON, at: a, name: 'our hut', data: d }, look = (c) => get(`/api/common?site=${MOON}&at=0,0,0&r=500`, c), FILE = join(data, '.common.json'), who = {};
  await check('shut, as it is unless somebody opens it: nothing is kept, and nothing is shown', async () => {
    for (const off of ['', '0', 'yes']) { await start(off); if (!who.ann) for (const p of ['ann', 'bea']) { who[p] = (await post('/api/auth/signup', { email: `${p}@example.com`, username: p, password: 'a-long-password-1', age17: true, terms: true })).set; assert.ok(who[p]); }
      assert.ok((await post('/api/earth/light', { lat: 10, lon: 20, body: 'moon' })).site === MOON); assert.equal((await post('/api/common', body)).status, 401); assert.equal((await post('/api/common', body, who.ann)).status, 403); assert.ok(!existsSync(FILE) || !JSON.parse(readFileSync(FILE, 'utf8')).rows.length); const r = await look(who.ann); assert.deepEqual([r.status, r.left, r.shut], [200, [], true]); await new Promise((r) => setTimeout(r, off ? 0 : 1700)); await stop(); }
  });
  let id = null;
  await check('open: left by one, seen by all by name, read by our own code, and only where somebody has come', async () => {
    await start('1'); assert.equal((await post('/api/common', body)).status, 401);
    for (const bad of [{ site: 'void' }, { site: 'sol/earth/10,10' }, { site: 'sol/earth/x' }, { at: [1e6, 0, 0] }, { at: [10, lift + 900, 5] }, { at: [10, 0, 5] }, { data: { ...d, bodies: [] } }, { name: 'come to evil.com' }, { kind: 'words' }]) assert.equal((await post('/api/common', { ...body, ...bad }, who.ann)).status, 400, JSON.stringify(bad).slice(0, 60));
    assert.match((await post('/api/common', { ...body, site: ISLAND, at: [-264, 4, -1296] }, who.ann)).error, /kept clear/);
    const r = await post('/api/common', { ...body, data: { ...d, note: 'words' } }, who.ann); assert.equal(r.status, 200); id = r.left.id;
    for (const [c, mine] of [[undefined, false], [who.bea, false], [who.ann, true]]) { const l = (await look(c)).left; assert.deepEqual(l.map((x) => [x.name, x.by, x.mine]), [['our hut', 'ann', mine]]); assert.deepEqual(l[0].data, cleanLeft(copy(d))); }
  });
  await check('nobody else takes it away, and shut again it is seen by its maker alone, who can', async () => {
    assert.equal((await post('/api/common', { remove: id }, who.bea)).status, 404); await stop(); await start('');
    assert.deepEqual([(await look()).left.length, (await look(who.bea)).left.length, (await look(who.ann)).left.length], [0, 0, 1]); assert.equal((await post('/api/common', { remove: id }, who.ann)).status, 200); assert.deepEqual((await look(who.ann)).left, []); await stop();
  });
  await check('what is promised is what is done: public, under a name, until taken back, copies within 30 days', () => {
    const s = PROMISE.map((x) => x.join(' ')).join(' '); assert.match(s, /signed in or not/); assert.match(s, /under your username/); assert.match(s, /Until you take it back or close your account/); assert.match(s, /three people report it, it is hidden/); assert.match(s, /within a minute or so/); assert.ok(!/at once/.test(s)); assert.ok(AGAIN <= 75); assert.match(s, /30 days/); assert.match(readFileSync(join(ROOT, 'legal.html'), 'utf8'), /Backups roll off within 30 days/);
  });
  console.log(`left-behind: ${n} checks passed`);
} finally { if (child && child.exitCode === null) child.kill('SIGKILL'); rmSync(data, { recursive: true, force: true }); }
