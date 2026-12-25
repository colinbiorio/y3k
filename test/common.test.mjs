// What people leave in the one universe, and what its minds may say of them (common.mjs, told.mjs, moderation.mjs
// moderateName, safety.mjs apart, server.mjs /api/common and /api/told): the rules alone, then a real server and made-up people.
//   node test/common.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url))), data = mkdtempSync(join(tmpdir(), 'y3k-common-'));
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'y3k-common-rules-'));
const { createCommon, LIMITS } = await import('../common.mjs');
const { createTold, knows, LINES } = await import('../told.mjs');
const { moderateName, moderateText } = await import('../moderation.mjs');
const safety = await import('../safety.mjs');
const { sketch } = await import('../src/reports.js');
let n = 0, child = null;
const check = async (name, fn) => { await fn(); n += 1; console.log('  ✓ ' + name); };
const anyone = () => true, SITE = 'sol/earth/x';
const kinds = { thing: (d) => (d && typeof d.x === 'number' ? { x: d.x } : null) };
const file = (k) => join(process.env.DATA_DIR, `.${k}.json`);
try {
  await check('words are read as somebody would read them, and ordinary ones stand', () => {
    for (const t of ['faggot', 'faggots', 'f4gg0t', 'f a g g o t', 'f.a.g.g.o.t', 'fággot', 'faggottt', 'a FAGGOT!', 'f\u200baggot']) assert.equal(moderateText(t).safe, false, t);
    for (const t of ['spice and hospice', 'Scunthorpe', 'a b c d e', 'fire retardant', 'raccoon', '3 of 5 at 10:45', 'x y z', 'pay $5 @ noon', '']) assert.equal(moderateText(t).safe, true, t);
  });
  await check('a name is held to more: no wish of death, nothing that reaches a person elsewhere', () => {
    for (const t of ['kys', 'kill yourself', 'Hitler', 'fuck you', 'snapchat me', 'come to evil.com', 'call 910 555 0123', 'me@x.org', 'https://a', 'evil dot com', 'heil', '1488', '14 88', 'go die', 'kill all of them', '\u5350', 'Y3K staff', 'official notice from yearthreethousand', 'Claude support']) assert.equal(moderateName(t).safe, false, t);
    for (const t of ['a log raft', "Ann's lighthouse", 'Tower No. 4', 'Karnak', 'the year 975 BC', 'грот', '灯台', 'a.b', 'the red dot', 'a lamp for y3k', 'Official tea house', 'Year 1487', 'the die is cast', 'gas lamp', 'Claude and me']) assert.equal(moderateName(t).safe, true, t);
  });
  await check('nothing can be left until a kind is opened, and nothing its reader refuses', () => {
    const it = { uid: 'a', kind: 'thing', site: SITE, at: [0, 0, 0], name: 'raft', data: { x: 1 } };
    assert.ok(createCommon({ file: file('c0') }).leave(it).error);
    const c = createCommon({ file: file('c1'), kinds });
    for (const bad of [{ uid: '' }, { kind: 'constructor' }, { site: '../x' }, { site: 4 }, { at: [0, NaN, 0] }, { at: ['0', 0, 0] }, { at: [0, 0] }, { name: ' <> ' }, { name: 'k y s' }, { data: {} }, { data: null }]) assert.ok(c.leave({ ...it, ...bad }).error, JSON.stringify(bad));
    const { row } = c.leave({ ...it, name: 'a <<build>> "raft"', data: { x: 1, extra: 'no' } });
    assert.deepEqual([row.name, row.data], ['a build raft', { x: 1 }]);
    assert.equal(createCommon({ file: file('c1'), kinds }).byId(row.id).name, 'a build raft', 'it was not kept');
  });
  await check('one person cannot fill a spot, a day or the store, nor stand in a doorway', () => {
    let t = 1e12; const c = createCommon({ file: file('c2'), kinds, now: () => t, limits: { ...LIMITS, day: 5, mineAtSpot: 3, spot: 4, person: 7 } });
    const put = (uid, x, o = {}) => c.leave({ uid, kind: 'thing', site: SITE, at: [x, 0, 0], name: 'post', data: { x }, ...o });
    for (let i = 0; i < 3; i++) assert.ok(put('a', i).row);
    assert.match(put('a', 3).error, /a lot just here/); assert.ok(put('b', 3).row); assert.match(put('c', 4).error, /full/);
    assert.match(put('a', 500, { clear: [{ at: [505, 0, 0], r: 10 }] }).error, /kept clear/);
    const { row } = put('a', 500); assert.ok(put('a', 600).row); assert.match(put('a', 700).error, /one day/);
    assert.ok(c.remove(row.id, 'a')); assert.match(put('a', 700).error, /one day/, 'taking away gave the day back');
    t += 86400e3; for (const x of [700, 800, 900]) assert.ok(put('a', x).row); assert.match(put('a', 1000).error, /one person/);
    const small = createCommon({ file: file('c3'), kinds, limits: { ...LIMITS, all: 200 } }); assert.ok(small.leave({ uid: 'a', kind: 'thing', site: SITE, at: [0, 0, 0], name: 'p', data: { x: 1 } }).row); assert.match(small.leave({ uid: 'b', kind: 'thing', site: SITE, at: [99, 0, 0], name: 'p', data: { x: 1 } }).error, /no room/);
  });
  await check('what is slow to read is asked for seldom, high above a spot does not fill it, and only the day is known', () => {
    let t = 1.8e12 + 5e6, reads = 0; const c = createCommon({ file: file('c5'), now: () => t, kinds: { thing: (d) => { reads += 1; return d.bad ? null : d; } }, limits: { ...LIMITS, mineAtSpot: 1, spot: 1, mine: 700 } });
    const put = (at, data = { x: 1 }, uid = 'a') => c.leave({ uid, kind: 'thing', site: SITE, at, name: 'post', data }); for (let i = 0; i < 50; i++) put([0, 0, 0], { bad: 1 }); assert.equal(reads, LIMITS.tries); assert.match(put([0, 0, 0]).error, /in a minute/); assert.ok(put([0, 9000, 0], { x: 1 }, 'b').row, 'one person is not held back by another');
    t += 61e3; const { row } = put([0, 0, 0]); assert.equal(row.t % 86400e3, 0); assert.ok(put([90, 0, 0], { x: 'y'.repeat(200) }).row); assert.match(put([180, 0, 0], { x: 'y'.repeat(200) }).error, /one person/);
  });
  await check('after one is taken down a day passes; a name is not aimed at a person; your own is always in what you are sent', () => {
    let t = 1.8e12; const c = createCommon({ file: file('c6'), kinds, now: () => t, limits: { ...LIMITS, rows: 2 } }), put = (uid, x, name = 'post') => c.leave({ uid, kind: 'thing', site: SITE, at: [x, 0, 0], name, data: { x } });
    c.someone = (w, uid) => w === 'bea_x' && uid !== 'bea'; assert.match(put('a', 0, 'Bea_X is a liar').error, /username/); assert.ok(put('bea', 0, 'bea_x was here').row); const a = put('a', 9).row; put('b', 1); put('b', 2);
    assert.equal(c.near(SITE, [0, 0, 0], 50, () => true).length, 2); assert.deepEqual(c.near(SITE, [0, 0, 0], 50, () => true, 'a').map((r) => r.uid), ['bea', 'b', 'a']);
    assert.ok(c.takeDown(a.id)); assert.match(put('a', 9).error, /for a day/); assert.ok(put('b', 3).row); t += 86400e3; assert.ok(put('a', 9).row);
    c.takeDown(c.of('a')[0].id); c.forget('a'); assert.ok(!readFileSync(file('c6'), 'utf8').includes('"a"'));
  });
  await check('only its maker takes it away, the keeper can, and closing stops the new and leaves the old', () => {
    const c = createCommon({ file: file('c4'), kinds }), put = (uid, x) => c.leave({ uid, kind: 'thing', site: SITE, at: [x, 0, 0], name: 'post', data: { x } });
    const a = put('a', 0).row, b = put('b', 1).row; put('b', 90);
    assert.equal(c.remove(a.id, 'b'), false); assert.equal(c.remove(a.id, ''), false);
    assert.deepEqual(c.near(SITE, [0, 0, 0], 50, anyone).map((r) => r.id), [a.id, b.id]);
    assert.deepEqual(c.near(SITE, [0, 0, 0], 50, (r) => r.uid !== 'a').map((r) => r.id), [b.id]); assert.throws(() => c.near(SITE, [0, 0, 0], 50));
    assert.ok(c.takeDown(a.id)); c.close(true); assert.ok(put('a', 0).error); assert.equal(createCommon({ file: file('c4'), kinds }).closed, true);
    c.forget('b'); assert.equal(c.of('b').length, 0);
  });
  await check('what one person tells a god is never in what it is given for another, or to say aloud', () => {
    const t = createTold({ file: file('t1') }), thing = (id) => ({ r1: 'a "raft"', r2: 'gone' })[id];
    assert.ok(t.keep('medjat', 'a', 'I am afraid of the SECRET dark <<x>>')); t.keep('medjat', 'b', 'my name for you is Sun'); t.did('medjat', 'a', 'built', 'r1'); t.did('medjat', 'b', 'built', 'r2'); t.did('medjat', 'a', 'came'); t.did('medjat', 'a', 'came');
    assert.ok(!t.keep('__proto__', 'a', 'x') && !t.keep('Bad God', 'a', 'x') && !t.did('medjat', 'a', 'toString'));
    const o = { sees: (v) => (d) => !(v === 'b' && d.ref === 'r2'), nameOf: (u) => ({ a: 'ann', b: 'bea' })[u], thing };
    const toA = knows(t, 'medjat', 'a', o), toB = knows(t, 'medjat', 'b', o), aloud = knows(t, 'medjat', 'a', { ...o, aloud: true });
    assert.ok(/SECRET dark/.test(toA) && !/Sun/.test(toA)); assert.ok(/Sun/.test(toB) && !/SECRET/.test(toB)); assert.ok(!/SECRET|Sun/.test(aloud));
    assert.match(toB, /ann built "a 'raft'"/); assert.match(toA, /the one you are speaking with built/); assert.ok(!/gone/.test(toB)); assert.match(aloud, /ann built/);
    assert.equal((aloud.match(/came here/g) || []).length, 1);
    for (let i = 0; i < LINES + 5; i++) t.keep('medjat', 'a', 'line ' + i); assert.equal(t.of('medjat', 'a').length, LINES);
    t.forget('a'); assert.ok(!t.of('medjat', 'a').length && !t.deedsOf('a').length && t.of('medjat', 'b').length); assert.ok(t.clear('b', 'medjat')); assert.deepEqual(t.all('b'), {});
  });
  await check('face to face a block holds both ways', () => {
    const a = { uid: 'ua', pids: ['pa'] }, b = { uid: 'ub', pids: ['pb'] }, c = { uid: 'uc', pids: [] };
    safety.setBlock('ua', 'pb', true); assert.ok(safety.apart(a, b) && safety.apart(b, a) && !safety.apart(a, c) && !safety.apart(b, b));
    safety.setAside('uc', true); assert.ok(safety.apart(a, c) && safety.apart(c, a));
  });
  await check('the keeper\'s drawing of a thing is numbers only, whatever it was sent', () => {
    const s = sketch([{ form: 'ball', n: [0, 1, 0, '"><script>'] }, { form: 'beam', n: [0, 0, 0, 1, 1, 1, 0.1, 0.1] }, { form: 'box', n: [0, 1e9, 0, 1, 2, 1] }, null, { form: 'box' }]);
    assert.ok(s.length === 3 && s.every((o) => Object.values(o).every(Number.isFinite))); assert.deepEqual(sketch('x'), []);
  });

  const port = await new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); }), base = `http://127.0.0.1:${port}`;
  const start = async () => {
    child = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: String(port), DATA_DIR: data, FOUNDER_PASSWORD: '', ANTHROPIC_API_KEY: '', RENDER: '', RATE_MAX: '1000', RATE_CHEAP_MAX: '1000', UNIVERSE_OPEN: '1' } });
    for (let i = 0; i < 150; i++) { try { if ((await fetch(`${base}/api/health`)).ok) return; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 150)); }
    assert.fail('the server did not come up');
  };
  const stop = async () => { if (child && child.exitCode === null) { child.kill('SIGTERM'); await new Promise((r) => child.once('exit', r)); } };
  const get = async (path, cookie) => { const r = await fetch(base + path, { headers: cookie ? { cookie } : {} }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
  const post = async (path, body, cookie) => { const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }); return { status: r.status, set: (r.headers.get('set-cookie') || '').split(';')[0], ...(await r.json().catch(() => ({}))) }; };
  await start();
  const who = {}; for (const p of ['keeper', 'ann', 'mal', 'bea']) { who[p] = (await post('/api/auth/signup', { email: `${p}@example.com`, username: p, password: 'a-long-password-1', age17: true, terms: true })).set; await get('/api/me/presence', who[p]); }
  await stop();
  const book = JSON.parse(readFileSync(join(data, '.accounts.json'), 'utf8')), list = Array.isArray(book) ? book : book.accounts, id = (u) => list.find((a) => a.username === u).id;
  list.find((a) => a.username === 'keeper').founder = true; writeFileSync(join(data, '.accounts.json'), JSON.stringify(book));
  const rid = (i) => `00000000-0000-4000-8000-00000000000${i}`, row = (i, u, name) => ({ id: rid(i), uid: id(u), kind: 'thing', site: SITE, at: [i, 0, 0], name, data: { design: { pieces: [{ of: 'oak', form: 'ball', n: [0, 1, 0, 1] }] } }, t: Date.now() });
  writeFileSync(join(data, '.common.json'), JSON.stringify({ rows: [row(1, 'mal', 'a cruel shape'), row(2, 'mal', 'a second'), row(3, 'ann', 'a kind bench')] }));
  writeFileSync(join(data, '.told.json'), JSON.stringify({ said: { [id('ann')]: { medjat: [{ t: 1, text: 'a private word' }] } }, deeds: { medjat: [{ t: 1, uid: id('mal'), did: 'built', ref: rid(1) }] } }));
  await start();
  const seen = async (c) => (await get(`/api/common?site=${SITE}&at=0,0,0&r=100`, c)).left.map((r) => r.name);
  const queue = async () => (await get('/api/reports', who.keeper)).waiting;
  await check('what is left is seen by everyone, by name and never by account', async () => {
    const r = await get(`/api/common?site=${SITE}&at=0,0,0&r=100`); assert.deepEqual(r.left.map((x) => [x.name, x.by, x.mine]), [['a cruel shape', 'mal', false], ['a second', 'mal', false], ['a kind bench', 'ann', false]]);
    assert.ok(![id('mal'), id('ann')].some((u) => JSON.stringify(r).includes(u))); assert.equal((await get(`/api/common?site=${SITE}&at=0,x`)).status, 400);
  });
  await check('a guest leaves nothing, and nobody leaves what the reader refuses (shut: left-behind.test.mjs)', async () => {
    const it = { kind: 'thing', site: SITE, at: [0, 0, 0], name: 'x', data: {} };
    assert.equal((await post('/api/common', it)).status, 401); assert.equal((await post('/api/common', it, who.ann)).status, 400);
  });
  await check('reported, it is gone for whoever reported it at once, and the keeper sees what it is and takes it down', async () => {
    assert.equal((await post('/api/report', { kind: 'left', ref: rid(1), reason: 'cruel' }, who.ann)).status, 200);
    assert.deepEqual([await seen(who.ann), (await seen(who.bea)).length], [['a second', 'a kind bench'], 3]);
    const [r] = await queue(); assert.deepEqual([r.about.text, r.about.who, r.about.left.site, r.about.left.data.design.pieces.length], ['a cruel shape', 'mal', SITE, 1]); assert.ok(!JSON.stringify(r).includes(id('mal')));
    assert.equal((await post('/api/reports', { id: r.id, act: 'down' }, who.keeper)).status, 200); assert.deepEqual(await seen(who.bea), ['a second', 'a kind bench']); assert.equal((await queue()).length, 0);
  });
  await check('a block hides what somebody left; set aside, it is hidden from all but them', async () => {
    await post('/api/blocks', { handle: 'mal', on: true }, who.bea); assert.deepEqual(await seen(who.bea), ['a kind bench']); assert.equal((await seen(who.ann)).length, 2);
    await post('/api/report', { kind: 'left', ref: rid(2), reason: 'again' }, who.bea); assert.equal((await post('/api/reports', { id: (await queue())[0].id, act: 'aside' }, who.keeper)).status, 200);
    assert.deepEqual([await seen(), (await seen(who.mal)).length], [['a kind bench'], 2]); assert.equal((await post('/api/common', { kind: 'thing' }, who.mal)).status, 403);
  });
  await check('set aside, a person can still take back what is theirs; reported by three, a thing waits for the keeper', async () => {
    assert.equal((await post('/api/common', { remove: rid(2) }, who.mal)).status, 200); assert.ok(!(await seen(who.mal)).includes('a second'));
    for (const [i, u] of ['bea', 'cyd', 'dee'].entries()) { who[u] ||= (await post('/api/auth/signup', { email: `${u}@example.com`, username: u, password: 'a-long-password-1', age17: true, terms: true })).set; assert.deepEqual(await seen(), ['a kind bench'], `after ${i}`); assert.equal((await post('/api/report', { kind: 'left', ref: rid(3), reason: 'x' }, who[u])).status, 200); }
    assert.deepEqual([await seen(), await seen(who.ann)], [[], ['a kind bench']]); const [r] = await queue(); assert.equal((await post('/api/reports', { id: r.id, act: 'fine' }, who.keeper)).status, 200); assert.deepEqual(await seen(), ['a kind bench']);
  });
  await check('only its maker takes it away', async () => { assert.equal((await post('/api/common', { remove: rid(3) }, who.bea)).status, 404); assert.equal((await post('/api/common', { remove: rid(3) }, who.ann)).status, 200); assert.deepEqual(await seen(), []); });
  await check('only the keeper closes it, and it says so', async () => {
    assert.equal((await post('/api/reports', { close: true }, who.ann)).status, 404); assert.equal((await post('/api/reports', { close: true }, who.keeper)).closed, true); assert.equal((await get('/api/reports', who.keeper)).closed, true);
    assert.equal((await post('/api/reports', { close: false }, who.keeper)).closed, false);
  });
  await check('a person reads what the gods kept of them, nobody else does, and clears it', async () => {
    assert.equal((await get('/api/told')).status, 401); assert.deepEqual((await get('/api/told', who.bea)).told, {}); assert.equal((await get('/api/told', who.ann)).told.medjat[0].text, 'a private word');
    assert.equal((await post('/api/told', {}, who.ann)).status, 400); assert.deepEqual((await post('/api/told', { clear: true, of: 'medjat' }, who.ann)).told, {});
  });
  await stop();
} finally { if (child && child.exitCode === null) child.kill('SIGKILL'); rmSync(data, { recursive: true, force: true }); rmSync(process.env.DATA_DIR, { recursive: true, force: true }); }
console.log(`\n${n} checks passed.`);
