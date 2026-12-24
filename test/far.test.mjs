// KODE, FROM ANOTHER DEVICE (y3kode 0.3.56). Run: node test/far.test.mjs
//
// Colin, 23 Dec 2026: "from mobile, opening the kode screen serves as a remote ... basically everything that i could
// do from my laptop, except the work is still just running on my laptop and my phone is just showing the work."
//
// What can go wrong here does real harm: whoever can write a frame can speak to a coder on someone's computer. So
// this file tries the whole of it, each part where it lives and then all of it together, over a real site on this
// computer (127.0.0.1, its own DATA_DIR) and a real engine against the stand-in `claude`:
//   the sealing (far-box.mjs, the same file for the engine and the page), the site's carrying (far.mjs and its
//   routes), the engine's door (y3k-code/far.mjs), and the page's transport (src/code/far.js).
//
// A second reader (24 Dec 2026) found the first version wanting, and each thing found has its row here: the digits
// were typed into a page the site serves (now the computer's own question names them, and the person says yes
// there); the carrier could try the digits again and again (now one device a pressing); a "paired" in the clear was
// believed (now it is said under the new key); the presence's hands could be reached (now nothing of theirs but a
// stop); an "always" could be said from afar (now a yes is for that once); a frame could be held back or dropped
// unseen (now frames come in order with none missing, and a quiet line is let go); and a device's key could be
// thrown away on the carrier's word (now only on the computer's, under that key).
import assert from 'node:assert';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, writeFileSync, readFileSync, appendFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as E from '../y3k-code/far-box.mjs';
import * as P from '../src/code/far-box.mjs';
import { createFar as createSite, allowed, carriable, cleanName, TOKEN, MAX_COMPUTERS, MAX_PAGES, FRAME_MAX, UP_A_MINUTE } from '../far.mjs';
import { FAR_CMDS } from '../y3k-code/far.mjs';
import { createFar as createTransport, pairFar, farComputers, nameComputer, unnameComputer } from '../src/code/far.js';
import { createStore } from '../y3k-code/store.mjs';
import { COMMANDS, EVENTS, validateCommand } from '../y3k-code/protocol.mjs';
import * as pageProtocol from '../src/code/protocol.js';
import { createEngine } from '../y3k-code/engine.mjs';
import { describe, KINDS } from '../y3k-code/consent.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
let passed = 0, child = null;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, what = 'it', ms = 8000) => { for (let i = 0; i < ms / 20; i++) { if (await fn()) return; await tick(20); } assert.fail('timed out waiting for ' + (typeof what === 'function' ? what() : what)); };
const base = mkdtempSync(join(tmpdir(), 'y3k-far-'));
const DATA = join(base, 'data');
process.on('exit', () => { try { child?.kill(); } catch { /* gone */ } try { rmSync(base, { recursive: true, force: true }); } catch { /* gone */ } });

try {
console.log('what the two ends say is sealed, and the site has no key to it (far-box.mjs):');
await ok('the engine and the page have the same file', async () => {
  assert.equal(read('y3k-code/far-box.mjs'), read('src/code/far-box.mjs'));
});

await ok('pairing: both ends come to the same key and the same six digits, and neither is sent', async () => {
  const dev = await P.half(), eng = await E.half(), who = P.whoOf('d'.repeat(22), 'iPhone');
  const commit = await P.commitOf(dev.pub, dev.nonce, who);
  assert.equal(await E.keptTo(commit, dev.pub, dev.nonce, who), true);
  const d = await P.agree(dev.priv, eng.pub, dev, eng, who), e = await E.agree(eng.priv, dev.pub, dev, eng, who);
  assert.equal(E.b64(d.key), E.b64(e.key));
  assert.deepEqual([d.key.length, d.digits, /^\d{6}$/.test(d.digits)], [32, e.digits, true]);
  assert.equal(E.spaced('483921'), '483 921');
  // what went over the line (two halves, two nonces, a commitment, who asks) gives neither
  const said = [commit, E.b64(dev.pub), E.b64(dev.nonce), E.b64(eng.pub), E.b64(eng.nonce)].join(' ');
  assert.ok(!said.includes(E.b64(d.key)));
});

await ok('someone in the middle gets other digits; a half shown after another was promised is refused; who asks cannot be changed on the way', async () => {
  const dev = await P.half(), eng = await E.half(), mid1 = await E.half(), mid2 = await E.half(), who = P.whoOf('d'.repeat(22), 'iPhone');
  // the device thinks the middle is the computer; the computer thinks the middle is the device
  const d = await P.agree(dev.priv, mid1.pub, dev, mid1, who);
  const e = await E.agree(eng.priv, mid2.pub, mid2, eng, who);
  assert.notEqual(d.digits + E.b64(d.key), e.digits + E.b64(e.key));
  assert.notEqual(E.b64(d.key), E.b64(e.key));
  const commit = await P.commitOf(dev.pub, dev.nonce, who);
  assert.equal(await E.keptTo(commit, mid2.pub, mid2.nonce, who), false, 'another half than the one committed to');
  assert.equal(await E.keptTo(commit, dev.pub, mid2.nonce, who), false);
  assert.equal(await E.keptTo('x', dev.pub, dev.nonce, who), false);
  // the device's name for itself, or the name the person is shown, changed by whoever carries it: other digits, another
  // key, and the commitment does not hold (it could have put a new key in an old device's place)
  const honest = await E.agree(eng.priv, dev.pub, dev, eng, who);
  for (const other of [P.whoOf('e'.repeat(22), 'iPhone'), P.whoOf('d'.repeat(22), 'Colin\'s iPhone')]) {
    const bent = await E.agree(eng.priv, dev.pub, dev, eng, other);
    assert.notEqual(E.b64(bent.key), E.b64(honest.key));
    assert.equal(await E.keptTo(commit, dev.pub, dev.nonce, other), false);
  }
  // a half that is not a point on the curve, or the wrong size; and nobody asking at all
  assert.equal(await E.agree(eng.priv, new Uint8Array(65).fill(4), dev, eng, who), null);
  assert.equal(await E.agree(eng.priv, dev.pub, { pub: dev.pub.slice(1), nonce: dev.nonce }, eng, who), null);
  assert.equal(await E.agree(eng.priv, dev.pub, dev, eng), null);
});

await ok('a frame cannot be read without the key, changed, turned round, played again, or taken by another connection', async () => {
  const key = E.random(32);
  const dev = P.line(await P.box(key), P.UP, P.DOWN), eng = E.line(await E.box(key), E.DOWN, E.UP);
  const hello = await dev.seal({ t: 'hello', me: dev.mine });
  assert.ok(!JSON.stringify(hello).includes('hello'), 'the words are not in what is carried');
  assert.equal(await E.line(await E.box(E.random(32)), E.DOWN, E.UP).open(hello, { first: true }), null, 'another key');
  assert.equal(await eng.open(hello), null, 'a first frame is only taken as a first frame');
  const h = await eng.open(hello, { first: true });
  assert.deepEqual([h.t, h.me, h.s, h.i], ['hello', dev.mine, null, 0]);
  assert.equal(eng.meet(h.me), true);
  const w = await dev.open(await eng.seal({ t: 'welcome', me: eng.mine }));
  assert.equal(dev.meet(w.me), true);
  const a = await dev.seal({ t: 'cmd', id: 1 }), b = await dev.seal({ t: 'cmd', id: 2 }), c3 = await dev.seal({ t: 'cmd', id: 3 }), c4 = await dev.seal({ t: 'cmd', id: 4 });
  assert.equal((await eng.open(a)).id, 1);
  assert.equal(await eng.open(a), null, 'played again');
  assert.equal(await dev.open(a), null, 'turned round');
  const bent = { n: b.n, c: b.c.slice(0, -2) + (b.c.endsWith('AA') ? 'BB' : 'AA') };
  assert.equal(await eng.open(bent), null, 'changed');
  assert.equal((await eng.open(b)).id, 2);
  // one held back or dropped on the way: the next is a true frame of this line come too soon, and says so (false),
  // so the end that sees it lets the line go; nothing is taken out of turn, then or after
  assert.equal(await eng.open(c4), false);
  assert.equal((await eng.open(c3)).id, 3, 'the one that was held back is still the next');
  assert.equal((await eng.open(c4)).id, 4);
  // a key kept as a far device keeps it (one the page can use and cannot read) seals and opens the same
  const put = await P.kept(key);
  assert.deepEqual([put.type, put.extractable], ['secret', false]);
  const again = P.line(await P.box(put), P.UP, P.DOWN);
  assert.equal((await E.line(await E.box(key), E.DOWN, E.UP).open(await again.seal({ t: 'hello', me: again.mine }), { first: true })).t, 'hello');
  await assert.rejects(() => P.box({ type: 'public' }));
  // a later connection of the same device: nothing from this one is taken there, but its own first frame
  const later = E.line(await E.box(key), E.DOWN, E.UP);
  assert.equal(await later.open(b), null);
  assert.equal(await later.open(a), null);
  assert.equal((await later.open(hello, { first: true })).t, 'hello', 'an old hello is answered to the name it gave, which nobody holds any more');
  for (const junk of [null, {}, { n: 'x', c: 'y' }, { n: a.n }, { n: a.n, c: '*' }, { n: a.n, c: 5 }]) assert.equal(await eng.open(junk), null);
  assert.equal(eng.meet('short'), false);
  await assert.rejects(() => E.box(new Uint8Array(5)));
});

await ok('what is too long for a frame goes in pieces and comes together whole, in order or not at all', async () => {
  const big = { t: 'reply', id: 7, result: { text: 'héllo 🙂 '.repeat(40000) } };
  const ps = E.pieces(big);
  assert.ok(ps.length > 2 && ps.every((p) => p.t === 'piece' && JSON.stringify(p).length < 200_000));
  const j = P.joiner();
  let out = null;
  for (const p of ps) { assert.equal(out, null); out = j.take(JSON.parse(JSON.stringify(p))); }
  assert.deepEqual(out, big);
  assert.deepEqual(E.pieces({ a: 1 }), [{ a: 1 }]);
  assert.deepEqual(j.take({ t: 'events', events: [] }), { t: 'events', events: [] }, 'what is not a piece passes as it is');
  const k = P.joiner();
  assert.equal(k.take(ps[1]), false, 'a piece with no beginning');
  assert.equal(k.take(ps[0]), null); assert.equal(k.take(ps[2]), false, 'one skipped');
  assert.equal(P.joiner(1000).take(ps[0]), false, 'more than this end will hold');
  assert.equal(P.joiner().take({ t: 'piece', id: 'x', k: 0, of: 1, data: '{}' }), false);
  const inner = E.pieces({ t: 'piece', id: 'q', k: 0, of: 2, data: 'x'.repeat(300000) });
  const m = P.joiner(); let last = null; for (const p of inner) last = m.take(p);
  assert.equal(last, false, 'pieces of pieces are not unwrapped');
});

console.log('the site carries frames, and that is all (far.mjs):');
const clock = { t: 1_800_000_000_000 };
const mkEnd = () => { const e = { got: [], ended: false, cut: false, write(ev, data) { if (e.ended || e.cut) return false; e.got.push([ev, data]); return true; }, end() { e.ended = true; } }; return e; };
await ok('a computer is named with the person\'s yes, by a key said once; three at most; off ends its lines', async () => {
  const file = join(base, 'far-a.json');
  const site = createSite({ file, now: () => clock.t });
  const one = site.add('u1', '  Colin\u2019s  Air\u202e\n ');
  assert.ok(TOKEN.test(one.token) && /^[A-Za-z0-9_-]{12}$/.test(one.eid));
  assert.deepEqual(site.list('u1').map((c) => [c.name, c.online]), [['Colin’s Air', false]]);
  assert.deepEqual(site.owner(one.token), { uid: 'u1', eid: one.eid });
  assert.equal(site.owner('y3kf_' + 'A'.repeat(43)), null);
  assert.equal(site.owner(one.token.slice(0, -1)), null);
  // on disk: a name and the key's hash, never the key
  const disk = readFileSync(file, 'utf8');
  assert.ok(!disk.includes(one.token) && !disk.includes(one.token.slice(5)) && disk.includes('Air'));
  assert.ok(site.add('u1', 'b') && site.add('u1', 'c'));
  assert.equal(site.add('u1', 'd'), null, `more than ${MAX_COMPUTERS}`);
  assert.equal(site.add('u2', 'theirs') !== null, true, 'another account has its own three');
  // off: the key opens nothing, and whoever was on its line is let go
  const comp = mkEnd(), page = mkEnd();
  assert.ok(site.computerOn('u1', one.eid, comp));
  assert.ok(site.pageOn('u1', one.eid, page).cid);
  assert.equal(site.remove('u2', one.eid), false, 'not by another account');
  assert.equal(site.remove('u1', one.eid), true);
  assert.deepEqual([site.owner(one.token), comp.ended, page.ended, comp.got.at(-1), page.got.at(-1)], [null, true, true, ['end', { why: 'off' }], ['end', { why: 'off' }]]);
  assert.equal(site.computerOn('u1', one.eid, mkEnd()), null);
  // and it is remembered across a restart of the site, with nobody on a line
  const again = createSite({ file, now: () => clock.t });
  assert.equal(again.list('u1').length, 2);
  assert.deepEqual(again.lines(), { computers: 0, pages: 0 });
  // the account closed: everything of theirs goes
  again.forget('u1');
  assert.deepEqual([again.list('u1'), again.list('u2').length], [[], 1]);
  assert.equal(cleanName(''), 'A computer');
});

await ok('a frame goes only between an account\'s own page and its own computer, as it came', async () => {
  const site = createSite({ file: join(base, 'far-b.json'), now: () => clock.t });
  const mine = site.add('u1', 'Air'), theirs = site.add('u2', 'Other');
  const comp = mkEnd(), page = mkEnd(), otherComp = mkEnd();
  site.computerOn('u1', mine.eid, comp); site.computerOn('u2', theirs.eid, otherComp);
  const on = site.pageOn('u1', mine.eid, page);
  assert.deepEqual(page.got[0], ['open', { cid: on.cid, online: true }]);
  assert.deepEqual(comp.got.at(-1), ['here', { cid: on.cid }]);
  const frame = { k: 'far', dev: 'd', n: 'nnn', c: 'ccc' };
  assert.equal(site.up('u1', mine.eid, on.cid, frame), 'ok');
  assert.deepEqual(comp.got.at(-1), ['in', { cid: on.cid, frame }]);
  assert.equal(site.down('u1', mine.eid, on.cid, { k: 'far', n: '1', c: '2' }), 'ok');
  assert.deepEqual(page.got.at(-1), ['in', { frame: { k: 'far', n: '1', c: '2' } }]);
  // never across accounts, whoever asks and whatever they name
  assert.deepEqual(site.pageOn('u2', mine.eid, mkEnd()), { error: 'none' });
  assert.equal(site.up('u2', mine.eid, on.cid, frame), 'none');
  assert.equal(site.up('u2', theirs.eid, on.cid, frame), 'none', 'a line of another computer\'s');
  assert.equal(site.down('u2', theirs.eid, on.cid, frame), 'none');
  assert.equal(site.down('u2', mine.eid, on.cid, frame), 'none');
  assert.equal(otherComp.got.length, 0);
  // what is not a frame, or too much of one, is not carried
  for (const bad of [null, 'x', [1], { c: 'x'.repeat(FRAME_MAX) }]) { assert.equal(carriable(bad), false); assert.equal(site.up('u1', mine.eid, on.cid, bad), 'large'); }
  // the page leaves: the computer is told, and its line takes nothing more
  on.off();
  assert.deepEqual(comp.got.at(-1), ['gone', { cid: on.cid }]);
  assert.equal(site.down('u1', mine.eid, on.cid, frame), 'none');
  // the computer leaves and comes back: the pages on its line are told both
  const p2 = mkEnd(), on2 = site.pageOn('u1', mine.eid, p2);
  const comp2 = mkEnd();
  site.computerOn('u1', mine.eid, comp2);
  assert.deepEqual([comp.ended, comp.got.at(-1)], [true, ['end', { why: 'replaced' }]], 'a newer line of the same computer takes the older one\'s place');
  assert.deepEqual(comp2.got, [['here', { cid: on2.cid }]]);
  assert.deepEqual(p2.got.at(-1), ['computer', { online: true }]);
  assert.equal(site.up('u1', mine.eid, on2.cid, frame), 'ok');
});

await ok('it is bounded: pages on a line, frames a minute, and a reader that fell behind is cut, not waited for', async () => {
  const site = createSite({ file: join(base, 'far-c.json'), now: () => clock.t });
  const c = site.add('u1', 'Air');
  const comp = mkEnd();
  site.computerOn('u1', c.eid, comp);
  const pages = Array.from({ length: MAX_PAGES }, () => site.pageOn('u1', c.eid, mkEnd()));
  assert.ok(pages.every((p) => p.cid));
  assert.deepEqual(site.pageOn('u1', c.eid, mkEnd()), { error: 'full' });
  pages[0].off();
  assert.ok(site.pageOn('u1', c.eid, mkEnd()).cid, 'one left: there is room again');
  const f = { k: 'far', n: 'n', c: 'c' };
  for (let i = 0; i < UP_A_MINUTE; i++) assert.equal(site.up('u1', c.eid, pages[1].cid, f), 'ok');
  assert.equal(site.up('u1', c.eid, pages[1].cid, f), 'slow');
  clock.t += 60_000;
  assert.equal(site.up('u1', c.eid, pages[1].cid, f), 'ok', 'the next minute');
  comp.cut = true;
  assert.equal(site.up('u1', c.eid, pages[1].cid, f), 'cut');
  // with no computer on the line the page is told so
  const d = site.add('u1', 'Desk'), lone = site.pageOn('u1', d.eid, mkEnd());
  assert.equal(site.up('u1', d.eid, lone.cid, f), 'offline');
});

await ok('the computer\'s key opens its own two doors and no other', async () => {
  for (const [m, p] of [['GET', '/api/far/computer'], ['POST', '/api/far/computer']]) assert.ok(allowed(m, p));
  for (const [m, p] of [['GET', '/api/far'], ['POST', '/api/far'], ['GET', '/api/far/page'], ['POST', '/api/far/page'], ['POST', '/api/brain'], ['GET', '/api/auth/me'], ['POST', '/api/code/list'], ['GET', '/api/far/computer/']]) assert.ok(!allowed(m, p), m + p);
});

// --- all of it together: a real site on this computer, a real engine, the page's own transport -------------------------
const port = await new Promise((r) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const BASE = `http://127.0.0.1:${port}`;
child = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: String(port), DATA_DIR: DATA, RENDER: '', MODEL: '', FOUNDER_PASSWORD: '', RATE_MAX: '100000', RATE_CHEAP_MAX: '100000', CODE_ROLLOUT: 'all' } });
for (let i = 0; i < 150; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch { /* booting */ } await tick(120); }
const call = (path, body, headers = {}) => fetch(BASE + path, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) });
async function person(name) {
  const up = await call('/api/auth/signup', { email: `${name}@example.com`, username: name, password: 'a-long-password-1', age17: true, terms: true });
  const cookie = (up.headers.get('set-cookie') || '').split(';')[0];
  const id = (await (await call('/api/auth/me', null, { cookie })).json()).user.id;
  // the page's fetch, as this person: same-origin, with their session
  const fetchFn = (path, init = {}) => fetch(BASE + path, { ...init, headers: { ...(init.headers || {}), cookie } });
  return { cookie, id, fetchFn };
}
const wren = await person('wren'), finch = await person('finch');
const OWNER = 'owner-tag-of-wren-0001';

// the engine, with one conversation of the stand-in's
const repo = realpathSync(mkdtempSync(join(base, 'repo-')));
writeFileSync(join(repo, 'hello.txt'), 'hello\n');
const { CLAUDE_CODE_AUTO_COMPACT_WINDOW: _room, ...outer } = process.env;
const none = join(base, 'not-installed');
const asked = [];
let yes = true;
const desk = { sees: null, asked: 0 };   // the digits on the device in their hand; how often y3kode asked them about a device
const store = createStore(join(base, 'cfg'));
const engine = createEngine({ store, consent: async (kind, d) => { asked.push({ kind, d }); if (kind !== 'far.pair') return yes; desk.asked += 1; for (let k = 0; k < 150 && desk.sees === null; k++) await tick(20); return d.digits === desk.sees; },   // (they look at the device in their hand, then answer) env: { ...outer, CLAUDE_CONFIG_DIR: join(base, 'claude'), FAKE_CLAUDE_LOG: join(base, 'claude.log') },
  bins: { claude: FAKE, codex: none, gemini: none, opencode: none }, far: { sites: [BASE], retryMs: [40, 80], batchMs: 15, pieceMax: 3000, tickMs: 150, quietMs: 1200 } });
const live = [];
const here = (c) => engine.handle({ ...c, owner: OWNER }, { via: 'test' });   // a page on the computer itself
let answers = 'here';   // who answers the coder's cards: a page on the computer, or the far one
engine.subscribe((e) => { live.push(e); if (e.type === 'permission.request' && answers === 'here') here({ cmd: 'permission.answer', sid: e.sid, requestId: e.requestId, decision: 'allow' }); });
assert.equal((await here({ cmd: 'workspace.open', path: repo })).ok, true);
const st = await here({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'auto' });
assert.equal(st.ok, true, st.error);

console.log('turning it on, at the computer (y3k-code/far.mjs, the site\'s routes):');
let named = null;
await ok('the site names a computer only for a signed-in person who agreed, and says its key once', async () => {
  assert.equal((await call('/api/far')).status, 401);
  assert.deepEqual(await farComputers({ fetchFn: wren.fetchFn }), []);
  assert.equal((await call('/api/far', { as: wren.id, add: true, name: 'Air' }, { cookie: wren.cookie })).status, 403, 'not without agreeing');
  assert.equal((await call('/api/far', { add: true, agreed: true, name: 'Air' }, { cookie: wren.cookie })).status, 409, 'the page says whose it is');
  assert.equal((await call('/api/far', { as: finch.id, add: true, agreed: true, name: 'Air' }, { cookie: wren.cookie })).status, 409, 'a page loaded for someone else');
  named = await nameComputer({ as: wren.id, name: 'Wren’s Air', fetchFn: wren.fetchFn });
  assert.ok(TOKEN.test(named.token) && named.eid);
  assert.deepEqual((await farComputers({ fetchFn: wren.fetchFn })).map((c) => [c.eid, c.name, c.online]), [[named.eid, 'Wren’s Air', false]]);
  assert.deepEqual(await farComputers({ fetchFn: finch.fetchFn }), [], 'nobody else sees it');
  assert.ok(!JSON.stringify(await (await call('/api/far', null, { cookie: wren.cookie })).json()).includes(named.token.slice(5)), 'the key is said once, when it is made');
  assert.match((await call('/api/far', null, { cookie: wren.cookie })).headers.get('cache-control') || '', /no-store/);
});

await ok('the key is not a sign-in: it opens the computer\'s line and nothing else, and a made-up one opens nothing', async () => {
  const auth = { authorization: `Bearer ${named.token}` };
  assert.equal((await call('/api/auth/me', null, auth)).status, 403);
  assert.equal((await call('/api/far', null, auth)).status, 403);
  assert.equal((await call('/api/far/page', { as: wren.id, eid: named.eid, cid: 'x', frame: {} }, auth)).status, 403);
  assert.equal((await call('/api/far/computer', null, { authorization: 'Bearer y3kf_' + 'A'.repeat(43) })).status, 401);
  assert.equal((await call('/api/far/computer', { to: 'x', frame: {} }, { authorization: 'Bearer y3kf_' + 'A'.repeat(43) })).status, 401);
  assert.equal((await call('/api/far/computer', null, { cookie: wren.cookie })).status, 401, 'a session is not the computer\'s key');
});

await ok('y3kode turns it on only for a key and a site it knows, with a yes on the computer, and says what it does', async () => {
  assert.deepEqual([(await here({ cmd: 'far.status' })).on, (await here({ cmd: 'engine.hello' })).far.on], [false, false]);
  for (const bad of [{ token: 'y3kf_short', site: BASE, eid: named.eid }, { token: named.token, site: 'https://elsewhere.example', eid: named.eid }, { token: named.token, site: BASE, eid: 'nope' }]) {
    assert.equal((await here({ cmd: 'far.set', ...bad, name: 'Air' })).ok, false);
  }
  assert.equal(asked.filter((a) => a.kind === 'far.on').length, 0, 'none of those was even asked');
  yes = false;
  assert.equal((await here({ cmd: 'far.set', token: named.token, site: BASE, eid: named.eid, name: 'Air' })).code, 'declined');
  assert.equal((await here({ cmd: 'far.status' })).on, false);
  yes = true;
  const on = await here({ cmd: 'far.set', token: named.token, site: BASE, eid: named.eid, name: 'Air' });
  assert.deepEqual([on.ok, on.on, on.name, on.eid, on.devices], [true, true, 'Air', named.eid, []]);
  const sheet = describe('far.on', asked.at(-1).d);
  // (said as it is: the site carries it and is given no key; and what a paired device can do is what the person can do in kode)
  for (const words of ['Let your other devices reach kode on this computer?', BASE, 'the site carries it, keeps none of it, and is given no key to it',
    'tell your coder what to do, and the coder runs commands on this computer as it does when you sit at it',
    'Keys, sign-ins, installs, new folders and your presence\'s hands stay at this computer', 'kept awake', 'turn it off in kode']) assert.ok(sheet.includes(words), words);
  assert.ok(!/cannot read/.test(sheet), 'nothing is promised of a site that served other code than this');
  assert.ok(KINDS.includes('far.on'));
  // its key is with the engine's other secrets, never in what a page is told
  assert.equal(store.secrets().far, named.token);
  assert.ok(!JSON.stringify([on, await here({ cmd: 'engine.hello' }), store.config()]).includes(named.token.slice(5)));
  await until(async () => (await farComputers({ fetchFn: wren.fetchFn }))[0].online, 'the computer on its line');
  assert.equal((await here({ cmd: 'far.status' })).online, true);
  assert.ok(live.some((e) => e.type === 'far.changed' && e.on === true));
});

console.log('pairing a device, with the person at the computer:');
let kept = null;
await ok('a device that asks while "pair a device" was not pressed gets nothing, and the person is not asked', async () => {
  const p = pairFar({ eid: named.eid, as: wren.id, name: 'iPhone', fetchFn: wren.fetchFn });
  assert.deepEqual(await p.result, { ok: false, why: 'closed' });
  assert.equal(desk.asked, 0);
  // the page on the computer has no way to say yes to a device: that command is gone, and what is left opens a door
  assert.ok(!Object.hasOwn(COMMANDS, 'far.pair'));
  assert.equal((await here({ cmd: 'far.pair', digits: '123456' })).code, 'invalid');
});

await ok('the person is asked by y3kode itself, with its own digits; another number on the device in their hand, and they say no: nothing is kept', async () => {
  assert.equal((await here({ cmd: 'far.pairing', open: true })).pairing.asking, null);
  let shown = null;
  desk.sees = null;
  const p = pairFar({ eid: named.eid, as: wren.id, name: 'iPhone', fetchFn: wren.fetchFn, onDigits: (d) => { shown = d; } });
  await until(() => shown, 'the digits');
  desk.sees = String((Number(shown) + 1) % 1e6).padStart(6, '0');   // (as if someone in the middle had its own exchange with each end)
  assert.deepEqual(await p.result, { ok: false, why: 'declined' });
  const q = asked.at(-1);
  assert.deepEqual([q.kind, q.d.digits, q.d.name, desk.asked], ['far.pair', shown, 'iPhone', 1]);
  const words = describe('far.pair', q.d);
  for (const part of ['Pair “iPhone” with this computer?', `Allow it only if they are ${shown.slice(0, 3)} ${shown.slice(3)}`, 'the device is in your hand, and you began this yourself', 'tell your coder what to do', 'say no']) assert.ok(words.includes(part), part);
  assert.deepEqual([(await here({ cmd: 'far.status' })).devices, (await here({ cmd: 'far.status' })).pairing], [[], null], 'and that pressing is over');
  assert.equal(store.secrets()['far.keys'], undefined);
  assert.ok((await here({ cmd: 'audit.tail', n: 40 })).entries.some((x) => x.kind === 'far.pair' && x.ok === false));
});

await ok('one device a pressing: a second asker, or the same one again, is told the door is closed, however many halves it brings', async () => {
  await here({ cmd: 'far.pairing', open: true });
  let first = null;
  desk.sees = null;   // (they have not answered yet)
  const a = pairFar({ eid: named.eid, as: wren.id, name: 'first', fetchFn: wren.fetchFn, onDigits: (d) => { first = d; } });
  await until(() => first, 'the first asker\'s digits');
  const before = desk.asked;
  // whoever carries the frames, trying again and again with new halves to hit the same six digits
  const more = [];
  for (let k = 0; k < 6; k++) more.push(await pairFar({ eid: named.eid, as: wren.id, name: 'again', fetchFn: wren.fetchFn }).result);   // (one after another: the site holds four pages on a line at most)
  assert.deepEqual(more, Array(6).fill({ ok: false, why: 'closed' }));
  await until(async () => (await here({ cmd: 'far.status' })).pairing?.asking, 'y3kode to ask about the first');
  assert.equal((await here({ cmd: 'far.status' })).pairing.asking.name, 'first', 'the one that asked first is still the one');
  // the first one leaves: the pressing is over, and nothing is asked in its place
  a.stop();
  await until(async () => (await here({ cmd: 'far.status' })).pairing === null, 'the pressing to end with its asker');
  assert.deepEqual(await pairFar({ eid: named.eid, as: wren.id, fetchFn: wren.fetchFn }).result, { ok: false, why: 'closed' });
  assert.ok(desk.asked <= before + 1, 'the person was asked about one device at most');
  assert.equal(store.secrets()['far.keys'], undefined);
});

await ok('the same digits on the device and in y3kode\'s question, and their yes there, pair it; the key is at both ends and never with the site', async () => {
  await here({ cmd: 'far.pairing', open: true });
  let shown = null;
  desk.sees = null;
  const p = pairFar({ eid: named.eid, as: wren.id, name: 'Wren\u2019s iPhone\u202e', fetchFn: wren.fetchFn, onDigits: (d) => { shown = d; desk.sees = d; } });
  kept = await p.result;
  assert.deepEqual([kept.ok, kept.digits, kept.key.length, /^\d{6}$/.test(shown)], [true, shown, 32, true]);
  assert.equal(asked.at(-1).d.digits, shown, 'what y3kode named is what the device showed');
  assert.equal(JSON.parse(store.secrets()['far.keys'])[kept.dev], E.b64(kept.key));
  const s = await here({ cmd: 'far.status' });
  assert.deepEqual([s.devices.map((d) => [d.id, d.name, d.here]), s.pairing], [[[kept.dev, 'Wren s iPhone', false]], null]);
  assert.ok(!JSON.stringify([s, store.config(), await here({ cmd: 'engine.hello' })]).includes(E.b64(kept.key)), 'the key is not in what a page is told');
  assert.ok(!readFileSync(join(DATA, '.far.json'), 'utf8').includes(E.b64(kept.key)), 'nor anywhere on the site');
  // one device a pressing: the window closed with it
  assert.deepEqual(await pairFar({ eid: named.eid, as: wren.id, fetchFn: wren.fetchFn }).result, { ok: false, why: 'closed' });
});

await ok('a "paired" that the computer did not say under the new key is passed over, whoever sends it', async () => {
  // the site in the middle of a device's pairing: it answers as the computer would, then says "paired" in the clear,
  // then sealed under some other key. The device takes neither. (Sealed under the key it shares with this middle it
  // would open: that is what the digits are for, and why the person is asked on the device as well.)
  const enc = new TextEncoder();
  let ctl = null, steps = [];
  const push = (ev, data) => ctl.enqueue(enc.encode(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`));
  const mid = await E.half();
  const fetchFn = async (path, init = {}) => {
    if (!init.method) { const body = new ReadableStream({ start(c) { ctl = c; } }); setTimeout(() => push('open', { cid: 'c'.repeat(12), online: true }), 5); return new Response(body, { status: 200 }); }
    const { frame } = JSON.parse(init.body);
    steps.push(frame.step);
    if (frame.step === 1) setTimeout(() => push('in', { frame: { k: 'pair', step: 2, pub: E.b64(mid.pub), nonce: E.b64(mid.nonce) } }), 5);
    if (frame.step === 3) setTimeout(async () => {
      push('in', { frame: { k: 'pair', step: 4 } });
      push('in', { frame: { k: 'pair', step: 4, ...(await (await E.box(E.random(32))).seal(E.DOWN, { t: 'paired', dev: 'x' })) } });
    }, 5);
    return new Response(JSON.stringify({ ok: true, why: 'ok' }), { status: 200 });
  };
  let shown = null, done = null;
  const p = pairFar({ eid: 'A'.repeat(12), as: 'u', name: 'iPhone', fetchFn, onDigits: (d) => { shown = d; }, waitMs: 60_000 });
  p.result.then((r) => { done = r; });
  await until(() => shown && steps.includes(3), 'the exchange with the middle');
  await tick(200);
  assert.equal(done, null, 'neither "paired" was believed');
  p.stop();
  assert.deepEqual(await p.result, { ok: false, why: 'stopped' });
});

await ok('someone else\'s account cannot ask, even while pairing is open', async () => {
  await here({ cmd: 'far.pairing', open: true });
  assert.deepEqual(await pairFar({ eid: named.eid, as: finch.id, fetchFn: finch.fetchFn }).result, { ok: false, why: 'gone' });
  assert.equal((await here({ cmd: 'far.status' })).pairing.asking, null);
  await here({ cmd: 'far.pairing', open: false });
});

console.log('kode, from the paired device (src/code/far.js):');
const far = { events: [], statuses: [], resets: [], answered: [] };
const open = (over = {}) => createTransport({ eid: named.eid, dev: kept.dev, key: kept.key, as: wren.id, fetchFn: wren.fetchFn, helloMs: 400, retry: () => 40, tickMs: 150, quietMs: 1200,
  onEvent: (e) => { far.events.push(e); if (e.type === 'permission.request' && answers === 'far') far.answered.push(t.cmd({ cmd: 'permission.answer', sid: e.sid, requestId: e.requestId, decision: 'allow' })); },
  onStatus: (s) => far.statuses.push(s), onReset: (r) => far.resets.push(r), ...over });
let t = null;
await ok('it connects, is told where the engine stands, and is answered as the account that turned it on', async () => {
  t = open();
  await until(() => t.status === 'connected', 'the far page to connect');
  assert.equal(t.kind, 'far');
  await until(() => far.resets.length === 1, 'the reset a new page gets');
  assert.deepEqual([far.resets[0].fresh, far.resets[0].epoch], [false, engine.epoch]);
  const hello = await t.cmd({ cmd: 'engine.hello' });
  assert.equal(hello.ok, true);
  assert.ok(hello.sessions.some((s) => s.sid === st.sid), 'the conversation on the computer is there');
  assert.equal((await here({ cmd: 'far.status' })).devices[0].here, true);
  // a long answer comes in pieces and is whole (this engine cuts at 3,000 characters: the hello above was several)
  const file = await t.cmd({ cmd: 'session.load', sid: st.sid });
  assert.equal(file.ok, true);
  assert.deepEqual(file.events.map((e) => e.type), (await here({ cmd: 'session.load', sid: st.sid })).events.map((e) => e.type));
  assert.ok(JSON.stringify(hello).length > 6000, 'the hello was long enough to have come in pieces');
});

await ok('a line said from afar runs on the computer, its card is answered from afar, and what happens there is seen as it happens', async () => {
  const before = far.events.length;
  answers = 'far';
  const r = await t.cmd({ cmd: 'session.send', sid: st.sid, text: 'hello from the far side of town' });
  assert.equal(r.ok, true, r.error);
  await until(() => far.events.some((e) => e.type === 'turn.ended' && e.sid === st.sid), () => 'the turn to end, as seen from afar; seen there: ' + far.events.slice(before).map((e) => e.type).join(',') + ' | here: ' + live.slice(-8).map((e) => e.type).join(','));
  const seen = far.events.slice(before).filter((e) => e.sid === st.sid);
  assert.ok(seen.some((e) => e.type === 'message.user' && e.text === 'hello from the far side of town'));
  assert.ok(seen.some((e) => e.type === 'message.block' || e.type === 'message.start'));
  // the coder asked before it wrote, and the yes came from the far device
  assert.ok(far.answered.length >= 1 && (await Promise.all(far.answered)).every((r) => r.ok));
  assert.ok(seen.some((e) => e.type === 'permission.request') && seen.some((e) => e.type === 'permission.resolved'));
  answers = 'here';
  // in the order they happened, each once
  const seqs = far.events.map((e) => e.seq);
  assert.deepEqual(seqs, [...new Set(seqs)].sort((a, b) => a - b));
  // and the engine's record says where it came from
  const audit = (await here({ cmd: 'audit.tail', n: 60 })).entries;
  assert.ok(audit.some((x) => x.kind === 'cmd' && x.cmd === 'session.send' && x.via === 'far'));
});

await ok('the site carried all of that and could read none of it', async () => {
  const seenBySite = [];
  // every frame both ways, as the site's own module sees them, for one more exchange
  const probe = createSite({ file: join(base, 'far-probe.json') });
  const c = probe.add('u', 'x');
  const comp = { write: (ev, d) => { seenBySite.push(JSON.stringify(d)); return true; }, end() {} }, page = { write: (ev, d) => { seenBySite.push(JSON.stringify(d)); return true; }, end() {} };
  probe.computerOn('u', c.eid, comp);
  const on = probe.pageOn('u', c.eid, page);
  const key = E.random(32), dev = P.line(await P.box(key), P.UP, P.DOWN);
  probe.up('u', c.eid, on.cid, { k: 'far', dev: 'd', ...(await dev.seal({ t: 'cmd', id: 1, cmd: { cmd: 'session.send', sid: st.sid, text: 'the secret plan' } })) });
  assert.ok(seenBySite.length >= 3 && !seenBySite.join().includes('secret') && !seenBySite.join().includes('session.send'));
});

await ok('what is not on the list is refused, whatever it is, and written down; the list has no key, install, folder, shell or hands in it', async () => {
  for (const cmd of [{ cmd: 'shell.run', sid: st.sid, line: 'ls' }, { cmd: 'provider.setKey', provider: 'opencode', key: 'k' }, { cmd: 'far.off' }, { cmd: 'far.pairing', open: true },
    { cmd: 'audit.tail', n: 5 }, { cmd: 'agents.list' }, { cmd: 'engine.update' }, { cmd: 'computer.act', run: 'x' }, { cmd: 'awake.set', on: false }, { cmd: 'burn.set', on: true }, { cmd: 'workspace.pick' },
    { cmd: 'hours.off' }, { cmd: 'browser.open', url: 'https://example.com' }, { cmd: 'made.up' }, null, 'engine.hello', []]) {
    const r = await t.cmd(cmd);
    assert.deepEqual([r.ok, r.code], [false, 'far'], JSON.stringify(cmd));
  }
  assert.equal((await here({ cmd: 'far.status' })).on, true, 'it is still on');
  assert.ok((await here({ cmd: 'audit.tail', n: 80 })).entries.some((x) => x.kind === 'far.refused' && x.cmd === 'shell.run'));
  for (const never of ['provider.install', 'provider.login', 'provider.setKey', 'provider.clearKey', 'workspace.pick', 'workspace.browse', 'workspace.forget', 'github.clone', 'files.put', 'shell.run',
    'mcp.add', 'mcp.remove', 'cloud.bring', 'awake.set', 'burn.set', 'session.setFast', 'session.setUltracode', 'brain.complete', 'hours.set', 'hours.off', 'computer.look', 'computer.act',
    'browser.open', 'life.start', 'life.do', 'engine.update', 'audit.tail', 'agents.list', 'session.fork', 'session.rewind', 'compact.set', 'orb.done', 'far.status', 'far.set', 'far.off', 'far.pairing', 'far.forget']) assert.ok(!FAR_CMDS.has(never), never);
  for (const c of FAR_CMDS) assert.ok(Object.hasOwn(COMMANDS, c), `${c} is not a command`);
  // a folder nobody trusted at the computer is not opened from afar (it would ask there, with nobody to answer)
  const stranger = realpathSync(mkdtempSync(join(base, 'stranger-')));
  const n = asked.length;
  assert.equal((await t.cmd({ cmd: 'workspace.open', path: stranger })).code, 'far');
  assert.equal(asked.length, n);
  assert.equal((await t.cmd({ cmd: 'workspace.open', path: repo })).ok, true, 'one already trusted is');
  // and the engine holds the same line itself, whoever lets a command through
  for (const c of [{ cmd: 'awake.set', on: false }, { cmd: 'far.pairing', open: true }, { cmd: 'hours.off' }]) assert.equal((await engine.handle({ ...c, owner: OWNER }, { via: 'far' })).code, 'far', c.cmd);
  assert.equal((await here({ cmd: 'far.status' })).pairing, null);
});

await ok('a frame played again by whoever carries it does nothing, and a conversation of another account is not reached', async () => {
  // the site's own view of the line: take the next sealed command as it passes, and send it once more
  const users = () => live.filter((e) => e.type === 'message.user' && e.sid === st.sid).length;
  const was = users();
  let passed = null;
  const spy = (path, init = {}) => { if (init.method === 'POST' && path === '/api/far/page') passed = JSON.parse(init.body); return wren.fetchFn(path, init); };
  const t2 = open({ fetchFn: spy, onEvent: () => {}, onStatus: () => {}, onReset: () => {} });   // (a second far page, with its own ears)
  await until(() => t2.status === 'connected', 'a second far page');
  assert.equal((await t2.cmd({ cmd: 'session.send', sid: st.sid, text: 'said once' })).ok, true);
  await until(() => users() === was + 1, 'the line to be said');
  assert.equal(passed.frame.k, 'far');
  for (let i = 0; i < 3; i++) assert.equal((await call('/api/far/page', passed, { cookie: wren.cookie })).status, 200, 'the site carries it');
  await tick(300);
  assert.equal(users(), was + 1, 'the engine took it once');
  assert.equal((await t2.cmd({ cmd: 'session.list' })).ok, true, 'and the line it was played on still works');
  t2.close();
  // a conversation that belongs to another account on this computer
  const other = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'auto', owner: 'owner-tag-of-finch-0002' }, { via: 'test' });
  assert.equal(other.ok, true, other.error);
  assert.equal((await t.cmd({ cmd: 'session.send', sid: other.sid, text: 'x' })).code, 'other-account');
  assert.ok(!(await t.cmd({ cmd: 'engine.hello' })).sessions.some((s) => s.sid === other.sid));
  await tick(200);
  assert.ok(!far.events.some((e) => e.sid === other.sid), 'nor is anything of it sent');
});

await ok('a line that drops comes back by itself and misses nothing; a computer that leaves is waited for', async () => {
  const before = far.events.length;
  assert.equal(t.reconnect(), true);
  await until(() => t.status === 'connected' && far.statuses.at(-1) === 'connected', 'the line back');
  assert.ok(far.statuses.includes('reconnecting'));
  await here({ cmd: 'session.send', sid: st.sid, text: 'while you were away' });
  await until(() => far.events.slice(before).some((e) => e.type === 'message.user' && e.text === 'while you were away'), 'what happened since');
  const seqs = far.events.map((e) => e.seq);
  assert.deepEqual(seqs, [...new Set(seqs)].sort((a, b) => a - b), 'nothing twice, nothing out of order');
  assert.equal(far.resets.length, 1, 'no reset: it went on from where it was');
});

await ok('a device the computer keeps no key for is not answered; it says so and leaves its key alone (only the computer\'s own word, under that key, throws it away)', async () => {
  const stranger = [], saidOf = (list) => (st, detail) => list.push([st, detail || '']);
  const a = [], b = [], c = [];
  const s = createTransport({ eid: named.eid, dev: E.b64(E.random(16)), key: E.b64(E.random(32)), as: wren.id, fetchFn: wren.fetchFn, helloMs: 150, retry: () => 30, onEvent: (e) => stranger.push(e), onStatus: saidOf(a) });
  await until(() => s.status === 'stale', 'it to give up', 5000);
  assert.deepEqual([stranger.length, (await s.cmd({ cmd: 'engine.hello' })).code, a.at(-1)], [0, 'offline', ['stale', 'unanswered']]);
  // the right device, the wrong key
  const w = createTransport({ eid: named.eid, dev: kept.dev, key: E.b64(E.random(32)), as: wren.id, fetchFn: wren.fetchFn, helloMs: 150, retry: () => 30, onEvent: (e) => stranger.push(e), onStatus: saidOf(b) });
  await until(() => w.status === 'stale', 'it to give up', 5000);
  assert.deepEqual([stranger.length, b.at(-1)], [0, ['stale', 'unanswered']]);
  // someone else's account, with the key in hand: the site gives them no line to this computer
  const f = createTransport({ eid: named.eid, dev: kept.dev, key: kept.key, as: finch.id, fetchFn: finch.fetchFn, helloMs: 150, retry: () => 30, onEvent: (e) => stranger.push(e), onStatus: saidOf(c) });
  await until(() => f.status === 'stale', 'it to be turned away', 5000);
  assert.deepEqual([stranger.length, c.at(-1)], [0, ['stale', 'gone']]);
  assert.ok(![...a, ...b, ...c].some(([st]) => st === 'unpaired'), 'none of them was told its key is gone: nobody with the key said so');
});

await ok('a frame dropped on the way is missed at the next, and one held back is not taken later: the line is begun again, and what was lost never runs', async () => {
  const users = () => live.filter((e) => e.type === 'message.user' && e.sid === st.sid).map((e) => e.text);
  // whoever carries the frames lets one command fall, and passes the rest
  let drop = false, dropped = 0;
  const lossy = (path, init = {}) => {
    if (drop && init.method === 'POST' && path === '/api/far/page') { drop = false; dropped += 1; return Promise.resolve(new Response(JSON.stringify({ ok: true, why: 'ok' }), { status: 200 })); }
    return wren.fetchFn(path, init);
  };
  const said = [];
  const t3 = open({ fetchFn: lossy, cmdMs: 1500, onEvent: () => {}, onStatus: (s) => said.push(s), onReset: () => {} });
  await until(() => t3.status === 'connected', 'a third far page');
  drop = true;
  const lost = t3.cmd({ cmd: 'session.send', sid: st.sid, text: 'this one fell on the way' });
  await until(() => dropped === 1, 'the frame to fall');
  const next = await t3.cmd({ cmd: 'session.list' });
  assert.equal(next.ok, false, 'the one after it came too soon, and was not taken');
  assert.equal((await lost).ok, false);
  await until(() => said.includes('reconnecting') && t3.status === 'connected', 'the line begun again');
  assert.equal((await t3.cmd({ cmd: 'session.list' })).ok, true);
  assert.ok(!users().includes('this one fell on the way'));
  // a device that goes quiet (its frames held back, or gone): this computer lets the line go after a little while,
  // so nothing held back is taken when it finally comes
  const quiet = [];
  const t4 = open({ tickMs: 1e9, onEvent: () => {}, onStatus: (s) => quiet.push(s), onReset: () => {} });
  await until(() => t4.status === 'connected', 'a quiet far page');
  await until(() => quiet.includes('reconnecting'), 'the quiet line to be let go', 6000);
  t3.close(); t4.close();
});

await ok('the presence\'s hands stay at the computer, and a yes from afar is for that once', async () => {
  // none is begun from afar, by any of the commands that could
  for (const cmd of [{ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'auto', hands: true }, { cmd: 'session.resume', provider: 'claude', cwd: repo, sid: st.sid, hands: true }]) {
    assert.equal((await t.cmd(cmd)).code, 'far', cmd.cmd);
    assert.equal((await engine.handle({ ...cmd, owner: OWNER }, { via: 'far' })).code, 'far', `${cmd.cmd}, whoever let it through`);
  }
  // "always" is a rule kept in the coder's own settings: it is said at the computer
  for (const scope of ['always', 'session', 'forever']) assert.equal((await t.cmd({ cmd: 'permission.answer', sid: st.sid, requestId: 'r1', decision: 'allow', scope })).code, 'far', scope);
  assert.notEqual((await t.cmd({ cmd: 'permission.answer', sid: st.sid, requestId: 'no-such-card', decision: 'allow', scope: 'once' })).code, 'far');
  assert.notEqual((await t.cmd({ cmd: 'permission.answer', sid: st.sid, requestId: 'no-such-card', decision: 'allow' })).code, 'far');
  assert.ok((await here({ cmd: 'audit.tail', n: 60 })).entries.some((x) => x.kind === 'far.refused' && x.cmd === 'permission.answer'));
  // and the code that decides it says the rest: a conversation that is the hands' takes nothing from afar but a stop
  const eng = read('y3k-code/engine.mjs');
  assert.match(eng, /if \(\(theirs\(c\.sid\) \|\| theirs\(c\.resumeOf\)\) && c\.cmd !== 'session\.interrupt' && c\.cmd !== 'session\.stop'\) return false;/);
  assert.match(eng, /hide: \(e\) => !!e\.sid && \(sessions\.get\(e\.sid\)\?\.hands === true \|\| handsSids\.has\(e\.sid\)\),/);
  assert.match(eng, /if \(s\.hands\) handsSids\.add\(sid\);/);
  assert.match(eng, /if \(ctx\.via === 'far' && !farAllows\(\{ cmd, \.\.\.args \}\)\) return/);
});

await ok('what would outlast the device stays at the computer: the folder\'s own mode, "always" for the account, the whole computer\'s settings', async () => {
  const folderMode = () => store.folders()[repo]?.mode;
  assert.equal(folderMode(), 'auto', 'as it was chosen at the computer');
  // a mode chosen from afar is that conversation's, and is not kept as the folder's own
  const was = far.events.length;
  assert.equal((await t.cmd({ cmd: 'session.setMode', sid: st.sid, mode: 'plan' })).ok, true);
  await until(() => far.events.slice(was).some((e) => e.type === 'mode.changed' && e.mode === 'plan'), 'the mode to change, as seen from afar');
  assert.equal(folderMode(), 'auto');
  // ...nor is the mode of a conversation begun from afar
  const begun = await t.cmd({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' });
  assert.equal(begun.ok, true, begun.error);
  assert.equal(folderMode(), 'auto');
  await here({ cmd: 'session.stop', sid: begun.sid });
  // chosen at the computer, it is kept, as ever
  assert.equal((await here({ cmd: 'session.setMode', sid: st.sid, mode: 'acceptEdits' })).ok, true);
  await until(() => folderMode() === 'acceptEdits', 'the folder to keep the mode chosen at the computer');
  await here({ cmd: 'session.setMode', sid: st.sid, mode: 'auto' });
  await until(() => folderMode() === 'auto', 'the mode put back');
  // "always, for every conversation of mine" is said at the computer; taking it back is not
  assert.equal((await t.cmd({ cmd: 'wake.set', always: true })).code, 'far');
  assert.equal((await engine.handle({ cmd: 'wake.set', always: true, owner: OWNER }, { via: 'far' })).code, 'far');
  assert.equal((await t.cmd({ cmd: 'wake.set', always: false })).ok, true);
  for (const cmd of [{ cmd: 'compact.set', window: 300000 }, { cmd: 'orb.done', id: 'o1', ok: true, text: 'x' }]) assert.equal((await t.cmd(cmd)).code, 'far', cmd.cmd);
});

await ok('the hands by any other name: their coder\'s own id is not picked up from afar, and a far device is not shown them', async () => {
  // a conversation that was the presence's hands, as the engine keeps it (a row of its list)
  const handsId = '11111111-2222-4333-8444-555555555555', handsSid = st.sid.slice(0, -4) + (st.sid.endsWith('aaaa') ? 'bbbb' : 'aaaa');
  appendFileSync(join(base, 'cfg', 'sessions', 'index.jsonl'), JSON.stringify({ sid: handsSid, provider: 'claude', cwd: repo, providerSessionId: handsId, hands: true, started: Date.now(), title: 'hands' }) + '\n');
  assert.ok((await here({ cmd: 'session.list' })).sessions.some((r) => r.sid === handsSid && r.hands), 'at the computer it is listed, as theirs');
  const listed = await t.cmd({ cmd: 'session.list' });
  assert.equal(listed.ok, true);
  assert.ok(!listed.sessions.some((r) => r.hands || r.sid === handsSid || r.providerSessionId === handsId), 'not from afar, nor its coder\'s id');
  assert.ok(!(await t.cmd({ cmd: 'engine.hello' })).sessions.some((x) => x.hands));
  for (const cmd of [{ cmd: 'session.resume', provider: 'claude', cwd: repo, providerSessionId: handsId }, { cmd: 'session.resume', provider: 'claude', cwd: repo, providerSessionId: handsId, fork: true },
    { cmd: 'session.resume', provider: 'claude', cwd: repo, sid: handsSid }, { cmd: 'session.send', sid: handsSid, text: 'x' }, { cmd: 'session.load', sid: handsSid }]) {
    assert.equal((await t.cmd(cmd)).code, 'far', JSON.stringify(cmd));
    assert.equal((await engine.handle({ ...cmd, owner: OWNER }, { via: 'far' })).code, 'far');
  }
  // a stop is the one thing it takes from afar
  assert.notEqual((await t.cmd({ cmd: 'session.stop', sid: handsSid })).code, 'far');
});

await ok('the questions y3kode asks at the computer are not sent afar, and the digits of a pairing are named in its own question only', async () => {
  const wasFar = far.events.length, wasHere = live.length;
  await here({ cmd: 'far.pairing', open: true });
  let shown = null;
  desk.sees = null;
  const p = pairFar({ eid: named.eid, as: wren.id, name: 'iPad', fetchFn: wren.fetchFn, onDigits: (d) => { shown = d; } });
  await until(() => shown, 'the digits');
  await until(() => live.slice(wasHere).some((e) => e.type === 'consent.pending' && e.kind === 'far.pair'), 'y3kode to ask');
  const asked = live.slice(wasHere).find((e) => e.type === 'consent.pending' && e.kind === 'far.pair');
  assert.ok(!/\d{3}/.test(asked.text) && !asked.text.includes(shown), 'what a page is told of the question has no digits in it');
  desk.sees = '000000' === shown ? '111111' : '000000';
  assert.deepEqual(await p.result, { ok: false, why: 'declined' });
  await tick(200);
  assert.ok(!far.events.slice(wasFar).some((e) => /^consent\./.test(e.type)), 'and a far device is told nothing of it');
  assert.ok(live.slice(wasHere).some((e) => e.type === 'consent.resolved'), '(a page at the computer is)');
});

await ok('taken off at the computer, a device reaches nothing; turned off, the key to the site is thrown away and the line ends', async () => {
  assert.equal((await here({ cmd: 'far.forget', device: 'nope' })).ok, false);
  const gone = await here({ cmd: 'far.forget', device: kept.dev });
  assert.deepEqual([gone.ok, gone.devices], [true, []]);
  assert.equal(store.secrets()['far.keys'], '{}');
  await until(() => t.status === 'unpaired', 'the far page to be told, under its key, that it was taken off', 6000);
  assert.equal(far.statuses.at(-1), 'unpaired');
  assert.equal((await t.cmd({ cmd: 'engine.hello' })).code, 'offline');
  const off = await here({ cmd: 'far.off' });
  assert.deepEqual([off.ok, off.on, off.online, off.devices], [true, false, false, []]);
  assert.deepEqual([store.secrets().far, store.secrets()['far.keys'], store.config().far], [undefined, undefined, { on: false }]);
  await until(async () => !(await farComputers({ fetchFn: wren.fetchFn }))[0].online, 'the computer off its line');
  // and from the site's side: the computer's name taken off ends what the key opened
  assert.equal(await unnameComputer({ as: wren.id, eid: named.eid, fetchFn: wren.fetchFn }), true);
  assert.deepEqual(await farComputers({ fetchFn: wren.fetchFn }), []);
  assert.equal((await call('/api/far/computer', null, { authorization: `Bearer ${named.token}` })).status, 401);
});

await ok('turned off from the site while y3kode is on its line, y3kode turns it off here too and says so', async () => {
  const again = await nameComputer({ as: wren.id, name: 'Air', fetchFn: wren.fetchFn });
  assert.equal((await here({ cmd: 'far.set', token: again.token, site: BASE, eid: again.eid, name: 'Air' })).ok, true);
  await until(async () => (await here({ cmd: 'far.status' })).online, 'the line up again');
  assert.equal(await unnameComputer({ as: wren.id, eid: again.eid, fetchFn: wren.fetchFn }), true);
  await until(async () => !(await here({ cmd: 'far.status' })).on, 'y3kode to hear it was turned off');
  assert.equal(store.secrets().far, undefined);
  assert.ok(live.some((e) => e.type === 'notice' && e.code === 'far'));
});

console.log('what goes with it:');
await ok('both lists of the engine\'s words agree, the door is asked for at the computer only, and this file is in npm test', async () => {
  for (const c of ['far.status', 'far.set', 'far.off', 'far.pairing', 'far.forget']) assert.ok(Object.hasOwn(COMMANDS, c) && pageProtocol.COMMANDS.includes(c), c);
  assert.ok(!pageProtocol.COMMANDS.includes('far.pair'));
  assert.ok(EVENTS.includes('far.changed') && pageProtocol.EVENTS.includes('far.changed'));
  assert.equal(validateCommand({ cmd: 'far.pairing', open: 'yes' }).ok, false);
  assert.equal(validateCommand({ cmd: 'far.set', token: 'x', site: 'y', eid: 'z', more: 1 }).ok, false);
  assert.match(read('package.json'), / && node test\/far\.test\.mjs(?: && |")/, 'this file is not in npm test');
  assert.ok(read('hull.mjs').includes("'.far.json'"), 'the site\'s store is swept with the others');
  assert.match(read('server.mjs'), /forgetHours\(uid\);\n\s*forgetFar\(uid\);/, 'and goes with a closed account');
});

engine.shutdown();
} finally { try { child?.kill(); } catch { /* gone */ } }
console.log(`\nfar.test: ${passed} checks passed`);
process.exit(0);
