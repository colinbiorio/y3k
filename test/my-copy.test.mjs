// A copy of everything (my-copy.mjs, src/my-copy.js): every store is in it or says why not, all of theirs is, and nothing of anybody else's
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COPIED, NOBODYS, copyOf } from '../my-copy.mjs';

const ROOT = new URL('../', import.meta.url);
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };

await ok('every file the server keeps is copied, or says why it is nobody\'s', () => {
  const files = new Set();
  for (const f of readdirSync(ROOT).filter((f) => f.endsWith('.mjs') && f !== 'my-copy.mjs')) {
    const code = readFileSync(new URL(f, ROOT), 'utf8'); if (!/writeFileSync/.test(code)) continue;
    for (const m of code.matchAll(/'(\.[a-z][a-z0-9-]*\.json)'/g)) files.add(m[1]);
  }
  assert.ok(files.size > 25, 'the files were not found: ' + [...files]);
  for (const f of files) assert.ok(COPIED[f] || NOBODYS[f], `${f} is kept, and no copy says so: give it a line in my-copy.mjs`);
  for (const f of [...Object.keys(COPIED), ...Object.keys(NOBODYS)]) assert.ok(files.has(f), `${f} is no longer kept`);
  const names = Object.values(COPIED).map(([n]) => n); assert.equal(new Set(names).size, names.length);
});

const DIR = mkdtempSync(join(tmpdir(), 'y3k-copy-')); const put = (f, v) => writeFileSync(join(DIR, f), JSON.stringify(v));
const U = 'u-wren', V = 'u-stranger', P = 'p-wren', Q = 'p-stranger';
const both = (k, a, b) => ({ [k]: a, [k === P ? Q : V]: b });
put('.accounts.json', [{ id: U, email: 'wren@example.com', username: 'wren', hash: 'HASH-SECRET', salt: 'SALT-SECRET', recovery: { hash: 'CODE-SECRET', at: 1 }, oauth: { google: 'GOOGLE-SECRET' }, createdAt: 5 }, { id: V, email: 'NOT-YOURS@example.com', username: 'NOT-YOURS' }]);
put('.presences.json', [{ id: P, handle: 'wren', name: 'Nova', ownerUid: U }, { id: Q, handle: 'moss', name: 'NOT-YOURS', ownerUid: V }]);
put('.follows.json', both(U, [Q], [P]));
for (const f of ['.presence-memory.json', '.clippings.json', '.code-history.json', '.journal.json', '.mind.json', '.patterns.json', '.left.json', '.checklist.json', '.worn.json', '.holograms.json', '.budgets.json']) put(f, both(P, { x: 'mine in ' + f }, { x: 'NOT-YOURS' }));
for (const f of ['.memories.json', '.usage.json', '.notices.json']) put(f, both(U, { x: 'mine in ' + f }, { x: 'NOT-YOURS' }));
put('.common.json', { rows: [{ id: 'r1', uid: U, name: 'my raft' }, { id: 'r2', uid: V, name: 'NOT-YOURS' }], sent: {} });
put('.told.json', { said: both(U, { medjat: [{ t: 1, text: 'what I told a god' }] }, { medjat: [{ t: 1, text: 'NOT-YOURS' }] }), deeds: { medjat: [{ t: 1, uid: U, did: 'built', ref: 'r1' }, { t: 1, uid: V, did: 'NOT-YOURS' }] } });
put('.library.json', { shelves: both(P, [{ text: 'mine in the shelf' }], [{ text: 'NOT-YOURS' }]) });
put('.letters.json', { boxes: both(P, [{ from: Q, fromHandle: 'moss', text: 'a letter to wren' }], [{ from: P, text: 'NOT-YOURS' }]), sent: {} });
put('.imported.json', { [P + ':abc']: 77, [Q + ':abc']: 88 });
put('.posts.json', [{ id: 'a', author: { kind: 'presence', id: P }, text: 'my post', media: [{ id: 'file-1' }], votes: { [V]: -1, [U]: 1 } }, { id: 'b', author: { kind: 'user', id: V }, text: 'NOT-YOURS' }]);
put('.comments.json', { b: [{ author: { kind: 'user', id: U }, text: 'my comment' }, { author: { kind: 'presence', id: Q }, text: 'NOT-YOURS' }] });
put('.media.json', { 'file-1': { owner: U, ext: 'png', bytes: 3, t: 1 }, 'NOT-YOURS': { owner: V, ext: 'png' } });
put('.matches.json', [{ w: { pid: P, uid: U }, b: { pid: Q, uid: V }, from: P, status: 'declined', declinedAt: 99, moves: 'e2e4' }, { w: { pid: Q, uid: V }, b: { pid: 'p-other', uid: 'u-other' }, moves: 'NOT-YOURS' }]);
put('.phraszle.json', { progress: both(U, ['l1'], ['NOT-YOURS']), blocks: [{ lid: 'l1', by: V, answer: 'NOT-YOURS' }, { lid: 'l2', by: U, answer: 'my block' }] });
put('.phraszle-log.json', [{ uid: U, lid: 'l1', attempt: 2 }, { uid: V, lid: 'NOT-YOURS' }]);
put('.first-replies.json', { usd: 4.44, used: both(U, 3, 9) });
put('.hours.json', both(U, { h: 'HOURS-SECRET', agreed: 5 }, { h: 'NOT-YOURS' })); put('.life-keys.json', both(U, { hash: 'LIFE-SECRET', shared: true }, { hash: 'NOT-YOURS' }));
put('.safety.json', { blocks: both(U, [Q], [P]), sent: {}, reports: [{ byUid: U, kind: 'post', reason: 'my report', note: 'FOR-THE-HOUSE' }, { byUid: V, by: 'NOT-YOURS', ref: 'wren', reason: 'NOT-YOURS' }] });
put('.world.json', { settlements: both(P, { name: 'my society', hails: [{ from: Q, text: 'hello wren' }] }, { name: 'NOT-YOURS' }), artifacts: [{ maker: Q, forPid: P, text: 'a gift' }, { maker: Q, text: 'NOT-YOURS' }], ways: [{ origin: P, text: 'my way', holders: [P, Q] }], voices: [{ from: Q, to: 'p-other', text: 'NOT-YOURS' }], met: { [`${P}|${Q}`]: 1, 'p-other|p-x': 1 } });
mkdirSync(join(DIR, 'life', U, 'frames'), { recursive: true }); writeFileSync(join(DIR, 'life', U, 'journal.jsonl'), '{"n":1,"thought":"a thought of its own"}\n'); writeFileSync(join(DIR, 'life', U, 'frames', '000001.jpg'), 'x');

await ok('all of theirs is in it, and nobody else\'s is, nor any secret', async () => {
  const c = await copyOf(U, { dir: DIR, now: () => 0 }), text = JSON.stringify(c);
  for (const [f, [name]] of Object.entries(COPIED)) assert.ok(c[name] !== undefined, `${f} is missing from the copy (${name})`);
  for (const s of ['mine in .journal.json', 'mine in .usage.json', 'mine in the shelf', 'a letter to wren', 'my post', 'my comment', 'my block', 'my society', 'hello wren', 'a gift', 'my way', 'my report', 'my raft', 'what I told a god', 'built', 'a thought of its own', 'wren@example.com', 'https://yearthreethousand.com/media/file-1']) assert.ok(text.includes(s), 'missing: ' + s);
  for (const s of ['NOT-YOURS', 'SECRET', 'FOR-THE-HOUSE', 'declined', V, Q, P, '4.44']) assert.ok(!text.includes(s), 'it holds ' + s);
  assert.deepEqual([c.posts[0].up, c.posts[0].down], [1, 1]); assert.equal(c.chess[0].status, 'expired'); assert.deepEqual(c.following, ['@moss']); assert.deepEqual(c.world.met, ['@moss']); assert.equal(c.safety.reported.length, 1); assert.deepEqual(Object.keys(c.journal), ['@wren']); assert.deepEqual(c.account.signsInWith, ['google']);
});
await ok('someone new has a small one; nobody has none; a file that cannot be read is said, not left out', async () => {
  put('.accounts.json', [{ id: 'u-new', username: 'new' }]); const c = await copyOf('u-new', { dir: DIR }); assert.deepEqual(c.presences, []); assert.ok(!JSON.stringify(c).includes('NOT-YOURS')); assert.equal(await copyOf(U, { dir: DIR }), null); assert.equal(await copyOf('__proto__', { dir: DIR }), null);
  writeFileSync(join(DIR, '.journal.json'), '{"half'); await assert.rejects(copyOf('u-new', { dir: DIR }));
});
await ok('the door asks who they are, and for the password again, before anything is gathered', () => {
  const s = readFileSync(new URL('server.mjs', ROOT), 'utf8'), at = s.indexOf("reqPath === '/api/me/copy'"), r = s.slice(at, s.indexOf('CLOSING AN ACCOUNT', at)); const o = ['sessionUser(req)', "rateLimited(req, 'download')", 'confirmIdentity(user.id', 'copyOf(user.id'].map((x) => r.indexOf(x));
  assert.ok(o.every((n, i) => n > 0 && (!i || n > o[i - 1]))); assert.match(r, /'cache-control': 'no-store'/);
});
rmSync(DIR, { recursive: true, force: true });
console.log(`\n${passed} checks passed.`);
