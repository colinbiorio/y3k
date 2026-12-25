// WHAT ITS OWN TOOLS COULD NOT SEND WAITS FOR A WINDOW (y3kode 0.3.62). Run:  node test/code-waits.test.mjs
//
// The coder's journal line, a thing it noticed and a change to the checklist go to its person's page, which keeps them
// with their account. With no y3k window open they were dropped: a night of keep going could not mark what it had
// finished, nor keep why. Now they wait on the computer and go to the first page of the same account that answers.
//   With none open: a line and a change wait, in the order asked, and the coder is told so; a look at the list is
//   answered from the copy that came with its memory, with what waits; a conversation of no account, a recall, a
//   line for its person and the orb do not wait; forty at most.
//   When a page comes: each goes once, oldest first, one at a time for an account; an answered one is gone; one nobody
//   takes stays and is asked again; one the site could not be reached with stays; one a page took and never answered is
//   let go (a line is kept once). One account's silence does not hold another's.
//   Order: a change asked while others still wait goes behind them, though a page is here by then.
//   A window that is open and takes nothing (asleep, another account's): as with none open.
//   Only what may wait is believed of the disk, a week at most.
//   Through the engine: only its own account's page can take one; the line is said to its conversation.
import assert from 'node:assert';
import { request } from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOrb, cleanWaiting, sayListOp, WAIT_MOST, WAIT_MS } from '../y3k-code/orb.mjs';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine } from '../y3k-code/engine.mjs';
import { createPairing } from '../y3k-code/pair.mjs';
import { createHttp } from '../y3k-code/http.mjs';
import { fixedConsent } from '../y3k-code/consent.mjs';
import { validateCommand } from '../y3k-code/protocol.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const rpc = (method, params, id = 1) => ({ jsonrpc: '2.0', id, method, ...(params ? { params } : {}) });
const call = (name, args, id = 1) => rpc('tools/call', { name, arguments: args }, id);
const said = (r) => r.result.content[0].text;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, what) => { for (let i = 0; i < 400; i++) { const v = fn(); if (v) return v; await sleep(5); } throw new Error('never: ' + what); };

// conversations: two of one account, one of another, one of nobody's
const A1 = 'a'.repeat(16), A2 = 'a'.repeat(15) + '1', B1 = 'b'.repeat(16), NONE = 'c'.repeat(16);
const OWN = { [A1]: 'hash-of-a', [A2]: 'hash-of-a', [B1]: 'hash-of-b' };
const T0 = 1_800_000_000_000;
const LIST = '#1 Mend the door\n#2 Paint it';
function make({ page = false, kept = null, answer = 60, again = 40, first = 2 } = {}) {
  const seen = [], disk = { items: kept, saves: 0 };
  let open = page, t = T0;
  const orb = createOrb({ emit: (e) => seen.push(e), hasPage: () => open, selfOf: () => true, ownerOf: (sid) => OWN[sid] || null,
    listOf: (sid) => (OWN[sid] ? LIST : ''), waitingStore: { load: () => disk.items, save: (x) => { disk.items = x; disk.saves += 1; } },
    selfAnswerMs: answer, againMs: again, firstMs: first, now: () => t });
  return { orb, seen, disk, open: (v) => { open = v; }, tick: (d) => { t += d; }, asks: () => seen.filter((e) => e.type === 'self.ask') };
}
const CLOSED = 'No y3k window is open on this computer right now';
const ASLEEP = 'No y3k window answered just now (one is open on this computer, but it may be asleep, or signed in to another account)';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

console.log('with no window open:');

await ok('a line and a change wait, in the order asked, and the coder is told so', async () => {
  const { orb, seen, disk } = make();
  const j = await orb.rpc(A1, call('journal', { text: 'why the door fix mattered' }));
  assert.equal(j.result.isError, false);
  assert.equal(said(j), `${CLOSED}, so it waits: it will be kept in your journal when a y3k window next answers here (1 waiting in all). Do not write it again.`);
  const d = await orb.rpc(A1, call('checklist', { do: 'done', n: 1 }));
  assert.equal(d.result.isError, false);
  assert.equal(said(d), `${CLOSED}, so this waits: it will be done when a y3k window next answers here. Do not ask it again.\nWaiting for a y3k window, to be done then in this order:\n- done #1\nThe list as it stood when your memory was last read (before what waits); it may have changed since:\n${LIST}`);
  // another conversation of the same account sees what waits for that account
  const a = await orb.rpc(A2, call('checklist', { do: 'add', text: 'Oil the hinge', at: 'top' }));
  assert.match(said(a), /\n- done #1\n- add: Oil the hinge \(at top\)\n/);
  const n = await orb.rpc(A1, call('noticed', { text: 'I reach for the test first' }));
  assert.match(said(n), /it will be kept in your noticings when a y3k window next answers here \(4 waiting in all\)/);
  assert.equal(seen.length, 0, 'nothing is sent to nobody');
  assert.deepEqual(disk.items.map((w) => [w.sid, w.op]), [[A1, 'journal'], [A1, 'checklist'], [A2, 'checklist'], [A1, 'noticed']]);
  assert.deepEqual(Object.keys(disk.items[0]).sort(), ['at', 'op', 'sid', 'text'], 'what is kept of one: whose, what, its words, when');
  assert.equal(disk.items[0].at, T0);
  assert.equal(orb.later, 4);

  // a look at the list: the copy that came with its memory, and what waits to be done to it
  const s = await orb.rpc(A1, call('checklist', { do: 'show' }));
  assert.equal(s.result.isError, false);
  assert.equal(said(s), `${CLOSED}, so the list itself could not be reached.\nThe list as it stood when your memory was last read (before what waits); it may have changed since:\n${LIST}\nWaiting for a y3k window, to be done then in this order:\n- done #1\n- add: Oil the hinge (at top)`);
  assert.equal(orb.later, 4, 'a look does not wait');
});

await ok('a conversation of no account, a recall, a line for its person and the orb do not wait', async () => {
  const { orb, seen } = make();
  const j = await orb.rpc(NONE, call('journal', { text: 'whose is this' }));
  assert.equal(j.result.isError, true);
  assert.match(said(j), /^Not kept: no y3k window is open on this computer right now, so nothing was kept\.$/);
  const c = await orb.rpc(NONE, call('checklist', { do: 'done', n: 1 }));
  assert.equal(c.result.isError, true);
  assert.match(said(c), /^Nothing was changed: no y3k window is open on this computer right now, so the list could not be reached\./);
  assert.equal((await orb.rpc(NONE, call('checklist', { do: 'show' }))).result.isError, true, 'nor is nobody\'s list read from a copy');
  assert.equal((await orb.rpc(A1, call('recall', { query: 'door' }))).result.isError, true, 'a recall is for now');
  assert.match(said(await orb.rpc(A1, call('orb', { kommand: 'mood/calm' }))), /did not move/);
  // a line for its person (0.3.67) is for now too: it is said in the conversation instead, and never kept on the disk
  const t = await orb.rpc(A1, call('tell', { text: 'The tests pass; shall I open the pull request?' }));
  assert.equal(t.result.isError, true);
  assert.equal(said(t), 'Not sent: no y3k window is open on this computer right now, so nothing was sent. Say it in the conversation instead; they will read it when they are back.');
  assert.equal(orb.later, 0);
  assert.equal(seen.length, 0);
});

await ok(`${WAIT_MOST} at most: the next is refused plainly`, async () => {
  const { orb } = make();
  for (let i = 0; i < WAIT_MOST; i++) assert.equal((await orb.rpc(i % 2 ? A1 : B1, call('journal', { text: `line ${i}` }))).result.isError, false);
  assert.equal(orb.later, WAIT_MOST);
  const j = await orb.rpc(A1, call('journal', { text: 'one too many' }));
  assert.equal(j.result.isError, true);
  assert.equal(said(j), `Not kept: no y3k window is open on this computer right now, and ${WAIT_MOST} things already wait for one, so nothing was kept.`);
  const c = await orb.rpc(A1, call('checklist', { do: 'done', n: 1 }));
  assert.equal(c.result.isError, true);
  assert.match(said(c), /^Nothing was changed: no y3k window is open on this computer right now, and \d+ things already wait for one, so nothing was changed\./);
  assert.equal(orb.later, WAIT_MOST);
});

console.log('\nwhen a page comes:');

await ok('each goes once, oldest first, one at a time for an account, and one account\'s silence does not hold another\'s', async () => {
  const { orb, disk, open, asks } = make({ answer: 400 });
  await orb.rpc(A1, call('journal', { text: 'first' }));
  assert.match(said(await orb.rpc(B1, call('journal', { text: 'of B' }))), /\(1 waiting in all\)/, 'what waits for another account is neither counted nor shown');
  await orb.rpc(A1, call('checklist', { do: 'done', n: 2 }));
  await orb.rpc(A2, call('noticed', { text: 'third of A' }));
  open(true);
  orb.pageCame();
  assert.equal(asks().length, 0, 'the page is given a moment to listen');
  await until(() => asks().length === 2, 'the first of each account');
  assert.deepEqual(asks().map((e) => [e.sid, e.op, e.text, e.late, e.at]), [[A1, 'journal', 'first', true, T0], [B1, 'journal', 'of B', true, T0]]);
  await sleep(30);
  assert.equal(asks().length, 2, 'the next for an account waits for this one\'s answer');
  // a late one is claimed and answered only by naming its conversation
  const one = asks()[0].id;
  assert.equal(orb.claim(one, undefined, 'p1'), false);
  assert.equal(orb.claim(one, B1, 'p1'), false);
  assert.equal(orb.claim(one, A1, 'p1'), true);
  assert.equal(orb.claim(one, A1, 'p2'), false, 'once');
  assert.equal(orb.selfDone({ id: one, ok: true, t: 5 }), false);
  assert.equal(orb.selfDone({ id: one, sid: B1, ok: true, t: 5 }), false);
  assert.deepEqual(orb.selfDone({ id: one, sid: A1, ok: true, t: 5, text: 'first' }), { sid: A1, op: 'journal' });
  // answered: gone from the disk, and A's next goes while B's is still unanswered
  await until(() => asks().length === 3, 'the next for A');
  assert.deepEqual([asks()[2].sid, asks()[2].op, JSON.parse(asks()[2].text), asks()[2].late], [A1, 'checklist', { do: 'done', n: 2 }, true]);
  assert.deepEqual(disk.items.map((w) => `${w.op} ${w.sid}`), [`journal ${B1}`, `checklist ${A1}`, `noticed ${A2}`]);
  assert.ok(orb.claim(asks()[2].id, A1, 'p1'));
  assert.ok(orb.selfDone({ id: asks()[2].id, sid: A1, ok: true, text: '#1 Mend the door' }));
  await until(() => asks().length === 4, 'the last for A, of its other conversation');
  assert.deepEqual([asks()[3].sid, asks()[3].op, asks()[3].text], [A2, 'noticed', 'third of A']);
  assert.ok(orb.selfDone({ id: asks()[3].id, sid: A2, ok: true, t: 9 }), 'one nobody claimed is answered by the first to answer, as ever');
  assert.ok(orb.selfDone({ id: asks()[1].id, sid: B1, ok: true, t: 10 }));
  assert.equal(orb.later, 0);
  assert.deepEqual(disk.items, []);
  await sleep(120);
  assert.equal(asks().length, 4, 'and nothing is asked again');
  assert.equal(new Set(asks().map((e) => e.id)).size, 4);
});

await ok('one nobody takes stays and is asked again; one a page took and never answered is let go', async () => {
  const { orb, disk, open, asks } = make({ answer: 30, again: 60, first: 1 });
  await orb.rpc(A1, call('journal', { text: 'stays' }));
  open(true);
  orb.pageCame();
  await until(() => asks().length === 2, 'asked again');
  assert.notEqual(asks()[0].id, asks()[1].id);
  assert.equal(asks()[1].text, 'stays');
  assert.equal(orb.later, 1);
  assert.equal(disk.items.length, 1);
  assert.equal(orb.claim(asks()[0].id, A1, 'p'), false, 'the first asking is over: a page that answers it late keeps nothing');
  assert.equal(orb.claim(asks()[1].id, A1, 'p'), true);
  await until(() => orb.later === 0, 'let go');
  assert.deepEqual(disk.items, []);
  await sleep(150);
  assert.equal(asks().length, 2, 'never asked again: it may have been kept, and a line is kept once');
  // asked less often each time nobody takes it, and as often as at first once a page comes again
  const slow = make({ answer: 5, again: 20, first: 1 });
  await slow.orb.rpc(A1, call('journal', { text: 'nobody here takes it' }));
  slow.open(true);
  slow.orb.pageCame();
  await sleep(330);   // at a steady 20 ms that would be sixteen askings: the gap doubles (20, 40, 80, 160, 320)
  const n = slow.asks().length;
  assert.ok(n >= 2 && n <= 7, `asked ${n} times`);
  slow.orb.pageCame();
  await until(() => slow.asks().length > n, 'asked again soon after a page comes');
  assert.equal(slow.orb.later, 1);
});

await ok('one the site could not be reached with stays; one the site refused is let go', async () => {
  const { orb, open, asks } = make({ answer: 400, again: 40, first: 1 });
  await orb.rpc(A1, call('journal', { text: 'not reached' }));
  await orb.rpc(A1, call('journal', { text: 'refused' }));
  open(true);
  orb.pageCame();
  await until(() => asks().length === 1, 'the first');
  assert.ok(orb.claim(asks()[0].id, A1, 'p'));
  assert.deepEqual(orb.selfDone({ id: asks()[0].id, sid: A1, ok: false, again: true, why: 'the site could not be reached' }), { sid: A1, op: 'journal' });
  assert.equal(orb.later, 2);
  await until(() => asks().length === 2, 'tried again');
  assert.equal(asks()[1].text, 'not reached', 'the same one, still first');
  assert.ok(orb.selfDone({ id: asks()[1].id, sid: A1, ok: true, again: true, t: 3 }), '(kept: `again` means nothing then)');
  await until(() => asks().length === 3, 'the next');
  assert.equal(asks()[2].text, 'refused');
  assert.ok(orb.selfDone({ id: asks()[2].id, sid: A1, ok: false, why: 'a dozen a day at most' }));
  assert.equal(orb.later, 0);
  // and for one that never waited, `again` is not a way to make it wait
  const p = orb.rpc(A1, call('journal', { text: 'asked with a page here' }));
  await until(() => asks().length === 4, 'the direct ask');
  assert.equal(asks()[3].late, undefined);
  orb.selfDone({ id: asks()[3].id, sid: A1, ok: false, again: true, why: 'the site could not be reached' });
  const r = await p;
  assert.equal(r.result.isError, true);
  assert.equal(said(r), 'Not kept: the site could not be reached.');
  assert.equal(orb.later, 0);
  assert.equal(validateCommand({ cmd: 'self.done', ask: 'w1', sid: A1, ok: false, again: true }).ok, true);
});

console.log('\norder, and a window that takes nothing:');

await ok('a change asked while others still wait goes behind them, though a page is here by then', async () => {
  const { orb, open, asks } = make({ answer: 400, first: 5000 });
  await orb.rpc(A1, call('checklist', { do: 'done', n: 1 }));
  open(true);   // a page has come; the waiting one is not yet sent
  const r = await orb.rpc(A2, call('checklist', { do: 'done', n: 2 }));
  assert.equal(r.result.isError, false);
  assert.match(said(r), /^Things you asked for earlier still wait for a y3k window, and this waits behind them so the order holds: it will be done when a y3k window next answers here\. Do not ask it again\.\nWaiting for a y3k window, to be done then in this order:\n- done #1\n- done #2\nThe list as it stood/);
  assert.deepEqual(asks().map((e) => [e.late, JSON.parse(e.text).n]), [[true, 1]], 'and the sending is begun at once, the oldest first');
  const j = await orb.rpc(A1, call('journal', { text: 'a line, behind them too' }));
  assert.match(said(j), /^Things you asked for earlier still wait .* \(3 waiting in all\)\. Do not write it again\.$/);
  // a look goes to the page, and says what still waits to be done to what it shows
  const look = orb.rpc(A1, call('checklist', { do: 'show' }));
  await until(() => asks().some((e) => !e.late), 'the look');
  const shown = asks().find((e) => !e.late);
  assert.equal(JSON.parse(shown.text).do, 'show');
  orb.selfDone({ id: shown.id, sid: A1, ok: true, text: LIST });
  assert.match(said(await look), new RegExp(`^The list as it stands [^\\n]*:\\n${esc(LIST)}\\nWaiting for a y3k window, to be done then in this order:\\n- done #1\\n- done #2$`));
  // another account's line is not behind anything
  const b = orb.rpc(B1, call('journal', { text: 'of B, straight to its page' }));
  await until(() => asks().some((e) => e.sid === B1), 'B\'s ask');
  const bs = asks().find((e) => e.sid === B1);
  assert.equal(bs.late, undefined);
  orb.selfDone({ id: bs.id, sid: B1, ok: true, t: 4 });
  assert.match(said(await b), /^Kept in your journal\./);
  // answered in order, the three are done in the order asked
  const order = [];
  for (let i = 0; i < 3; i++) {
    const e = await until(() => asks().filter((x) => x.late)[i], `the ${i + 1}th`);
    order.push(e.op === 'checklist' ? `done ${JSON.parse(e.text).n}` : e.op);
    orb.selfDone({ id: e.id, sid: e.sid, ok: true, t: 1, text: LIST });
  }
  assert.deepEqual(order, ['done 1', 'done 2', 'journal']);
  assert.equal(orb.later, 0);
  // with nothing waiting, a look says nothing of waiting
  const again = orb.rpc(A1, call('checklist', { do: 'show' }));
  const e = await until(() => asks().filter((x) => !x.late && x.sid === A1)[1], 'a second look');
  orb.selfDone({ id: e.id, sid: A1, ok: true, text: LIST });
  assert.doesNotMatch(said(await again), /Waiting for a y3k window/);
});

await ok('a window that is open and takes nothing: as with none open, and one a page took is never doubled', async () => {
  const { orb, disk, asks } = make({ page: true, answer: 25, again: 5000 });
  const r = await orb.rpc(A1, call('journal', { text: 'nobody took this' }));
  assert.equal(r.result.isError, false);
  assert.equal(said(r), `${ASLEEP}, so it waits: it will be kept in your journal when a y3k window next answers here (1 waiting in all). Do not write it again.`);
  assert.equal(disk.items.length, 1);
  assert.deepEqual(asks().map((e) => !!e.late), [false, true], 'asked again at once, as one that waited');
  assert.equal(orb.claim(asks()[0].id, A1, 'p'), false, 'a page that wakes to the first asking keeps nothing by it');
  const s = await orb.rpc(A1, call('checklist', { do: 'show' }));
  assert.equal(s.result.isError, false);
  assert.match(said(s), new RegExp(`^${esc(ASLEEP)}, so the list itself could not be reached\\.\\nThe list as it stood when your memory was last read; it may have changed since:\\n${esc(LIST)}$`));
  // a conversation of no account: as before, it may not have been kept and it does not wait
  const none = await orb.rpc(NONE, call('journal', { text: 'nobody\'s' }));
  assert.equal(none.result.isError, true);
  assert.match(said(none), /may not have been kept/);
  assert.equal(orb.later, 1);
  // one a page took and never answered may have been kept: that is said, and it does not wait
  const two = make({ page: true, answer: 25 });
  const p = two.orb.rpc(A1, call('journal', { text: 'taken' }));
  await until(() => two.asks().length === 1, 'the ask');
  assert.ok(two.orb.claim(two.asks()[0].id, A1, 'p'));
  const t = await p;
  assert.equal(t.result.isError, true);
  assert.match(said(t), /did not answer in time, so it may not have been kept/);
  assert.equal(two.orb.later, 0);
  assert.equal(two.asks().length, 1);
});

console.log('\nthe disk:');

await ok('only what may wait is believed of it, a week at most, and it is kept across a restart', async () => {
  const good = { sid: A1, op: 'journal', text: 'kept', at: T0 - 1000 };
  const junk = [null, 5, 'x', [], { ...good, sid: 'not-a-sid' }, { ...good, sid: 'A'.repeat(16) }, { ...good, op: 'recall' }, { ...good, op: 'orb' }, { ...good, text: '' }, { ...good, text: '   ' }, { ...good, text: 7 },
    { ...good, text: 'x'.repeat(1201) }, { ...good, at: T0 - WAIT_MS - 1 }, { ...good, at: T0 + 3600_000 }, { ...good, at: 'now' },
    { sid: A1, op: 'checklist', text: '{"do":"show"}', at: T0 }, { sid: A1, op: 'checklist', text: 'not json', at: T0 }, { sid: A1, op: 'checklist', text: '{"do":"explode"}', at: T0 }];
  const list = { sid: B1, op: 'checklist', text: '{"do":"done","n":3}', at: T0 };
  assert.deepEqual(cleanWaiting([...junk, good, { ...good, text: 'two', extra: 'dropped', out: 'w9' }, list], T0), [good, { ...good, text: 'two' }, list]);
  assert.deepEqual(cleanWaiting('nonsense', T0), []);
  assert.deepEqual(cleanWaiting({ items: [good] }, T0), []);
  assert.deepEqual(cleanWaiting(undefined, T0), []);
  assert.equal(cleanWaiting(Array.from({ length: 60 }, () => good), T0).length, WAIT_MOST);
  assert.equal(sayListOp('{"do":"edit","n":3,"text":"New words"}'), 'edit #3: New words');
  assert.equal(sayListOp('{"do":"move","n":2,"at":"top"}'), 'move #2 (at top)');
  assert.equal(sayListOp('nonsense'), 'a change');
  // a second orb on the same disk has what the first left, and sends it when a page comes
  const first = make();
  await first.orb.rpc(A1, call('journal', { text: 'before the restart' }));
  const second = make({ kept: JSON.parse(JSON.stringify(first.disk.items)), page: true, answer: 400 });
  assert.equal(second.orb.later, 1);
  second.orb.pageCame();
  await until(() => second.asks().length === 1, 'sent after the restart');
  assert.deepEqual([second.asks()[0].sid, second.asks()[0].text, second.asks()[0].late], [A1, 'before the restart', true]);
  // a disk that cannot be read or written: nothing waits from it, and the orb still stands
  const broken = createOrb({ emit: () => {}, hasPage: () => false, selfOf: () => true, ownerOf: () => 'h', waitingStore: { load: () => { throw new Error('unreadable'); }, save: () => { throw new Error('full'); } } });
  assert.equal(broken.later, 0);
  assert.equal((await broken.rpc(A1, call('journal', { text: 'waits in memory' }))).result.isError, false);
  assert.equal(broken.later, 1);
  // one older than a week is dropped, not sent
  const old = make({ kept: [{ ...good, at: T0 - WAIT_MS + 1000 }], page: true });
  assert.equal(old.orb.later, 1);
  old.tick(2000);
  old.orb.flush();
  assert.equal(old.orb.later, 0);
  assert.deepEqual(old.disk.items, []);
  assert.equal(old.asks().length, 0);
  // the real store keeps it in a file of its own
  const dir = mkdtempSync(join(tmpdir(), 'y3k-code-waits-store-'));
  try {
    const st = createStore(dir);
    assert.deepEqual(st.waiting(), {});
    st.setWaiting({ v: 1, items: [good] });
    assert.deepEqual(createStore(dir).waiting(), { v: 1, items: [good] });
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'waiting.json'), 'utf8')).items, [good]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

console.log('\nthe page, as written:');

await ok('it claims before it keeps, says nothing where its memory is off, and tells its person what came in', async () => {
  const view = readFileSync(join(ROOT, 'src', 'code', 'code-view.js'), 'utf8');
  const fn = view.slice(view.indexOf('  async function answerSelf(e) {'), view.indexOf('  // Asked once for this presence'));
  assert.ok(fn.length > 500 && fn.length < 5000, 'the function is found');
  assert.match(fn, /if \(!selfOn\(\)\) return;/, 'memory off here: silence, so it waits for a page where it is on');
  const claim = fn.indexOf("cmd: 'self.claim'"), stop = fn.indexOf('if (!c?.ok) return;');
  assert.ok(claim > 0 && stop > claim && fn.indexOf('link.keep(') > stop && fn.indexOf('link.list(') > stop, 'nothing is kept before the claim is won');
  assert.match(fn, /if \(e\.late === true && r\.unreached\) return done\(\{ ok: false, again: true/, 'a line the site was not reached with goes on waiting');
  assert.match(fn, /if \(e\.late === true && op && link\.list && \(!r \|\| r\.unreached\)\) return done\(\{ ok: false, again: true/, 'and a change to the list');
  assert.match(fn, /if \(e\.late === true\) lateSaid\(!!r\?\.ok\);/);
  assert.match(fn, /if \(e\.late === true && \(r\.t \|\| !r\.ok\)\) lateSaid\(!!r\.ok\);/);
  assert.match(view, /while y3k was out of reach \(its journal, the checklist\)/);
  const main = readFileSync(join(ROOT, 'src', 'main.js'), 'utf8');
  assert.match(main, /catch \{ return \{ ok: false, why: 'the site could not be reached', unreached: true \}; \}/);
  assert.equal((main.match(/r\.status >= 500 \? \{ unreached: true \} : \{\}/g) || []).length, 2, 'a site that is restarting is not a refusal');
});

console.log('\nthrough the engine:');

const base = mkdtempSync(join(tmpdir(), 'y3k-code-waits-'));
const repo = join(base, 'repo');
mkdirSync(repo);
writeFileSync(join(repo, 'a.txt'), 'a\n');
const store = createStore(join(base, 'config'));
store.setConfig({ signIn: true });
let port = 0;
const engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: join(base, 'fake.log'), CLAUDE_CONFIG_DIR: join(base, 'claude-home') }, bins: { claude: FAKE },
  door: () => (port ? `http://127.0.0.1:${port}` : null), openUrl: async () => ({ ok: true }), waits: { firstMs: 20, againMs: 150 } });
const pairing = createPairing({ load: store.tokens, save: store.setTokens });
const http = createHttp({ engine, pairing });
port = await http.listen(0);
const watchdog = setTimeout(() => { console.error('watchdog'); process.exit(3); }, 60000);
const SELF = { v: 'v1aaaaaa', host: 'colin', presence: { handle: 'orion', name: 'Orion', bio: '', scheme: null }, tiers: { glimpse: 'glad', short: 'the door', long: 'I am the one who stays.' },
  journal: { count: 1, recent: [] }, noticed: { total: 0, recent: [] }, codeHistory: '', canWriteTiers: false, bind: 'x'.repeat(32), kept: [], left: { journal: 12, noticed: 3 }, list: LIST };
const A = 'A'.repeat(20) + 'aaaaaaaaaaaa', B = 'B'.repeat(20) + 'bbbbbbbbbbbb';

try {
  await ok('with no page it waits on the computer; only its own account\'s page can take it; the line is said to its conversation', async () => {
    assert.equal((await engine.handle({ cmd: 'workspace.open', path: repo })).ok, true);
    const r = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask', self: SELF, owner: A });
    assert.equal(r.ok, true, r.error);
    const sid = r.sid;
    const auth = { authorization: engine.orb.server(sid, `http://127.0.0.1:${port}`).headers.Authorization };
    const j = await post(`/mcp/${sid}`, call('journal', { text: 'The night\'s fix mattered.' }, 2), auth);
    assert.match(j.json.result.content[0].text, /^No y3k window is open on this computer right now, so it waits: it will be kept in your journal/);
    const c = await post(`/mcp/${sid}`, call('checklist', { do: 'done', n: 1 }, 3), auth);
    assert.match(c.json.result.content[0].text, /so this waits: .*\n- done #1\nThe list as it stood when your memory was last read \(before what waits\); it may have changed since:\n#1 Mend the door\n#2 Paint it$/s);
    assert.deepEqual(store.waiting().items.map((w) => [w.sid, w.op]), [[sid, 'journal'], [sid, 'checklist']]);
    assert.equal(engine.orb.later, 2);
    // a page comes
    const asks = [];
    const un = engine.subscribe((e) => { if (e.type === 'self.ask') asks.push(e); });
    assert.equal((await engine.handle({ cmd: 'engine.hello', owner: A })).ok, true);
    await until(() => asks.length === 1, 'the first waiting one');
    assert.deepEqual([asks[0].sid, asks[0].op, asks[0].text, asks[0].late], [sid, 'journal', 'The night\'s fix mattered.', true]);
    // another account's page, and one that says nothing, can neither take it nor answer it
    const no = { ok: false, code: 'other-account', error: 'That conversation belongs to another account on this site.' };
    for (const owner of [B, undefined]) {
      assert.deepEqual(await engine.handle({ cmd: 'self.claim', ask: asks[0].id, sid, page: 'pb', ...(owner ? { owner } : {}) }), no);
      assert.deepEqual(await engine.handle({ cmd: 'self.done', ask: asks[0].id, sid, page: 'pb', ok: true, t: 1, text: 'stolen', ...(owner ? { owner } : {}) }), no);
    }
    assert.equal(engine.orb.later, 2);
    // its own takes it, and keeps it
    assert.equal((await engine.handle({ cmd: 'self.claim', ask: asks[0].id, sid, page: 'pa', owner: A })).ok, true);
    assert.equal((await engine.handle({ cmd: 'self.done', ask: asks[0].id, sid, page: 'pa', ok: true, t: 91, text: 'The night\'s fix mattered.', owner: A })).ok, true);
    await until(() => asks.length === 2, 'the change to the list');
    assert.deepEqual([asks[1].op, JSON.parse(asks[1].text), asks[1].late], ['checklist', { do: 'done', n: 1 }, true]);
    assert.equal((await engine.handle({ cmd: 'self.claim', ask: asks[1].id, sid, page: 'pa', owner: A })).ok, true);
    assert.equal((await engine.handle({ cmd: 'self.done', ask: asks[1].id, sid, page: 'pa', ok: true, text: '#2 Paint it', owner: A })).ok, true);
    assert.equal(engine.orb.later, 0);
    assert.deepEqual(store.waiting().items, []);
    un();
    const events = readFileSync(join(store.sessionsDir, `${sid}.jsonl`), 'utf8');
    assert.match(events, /"type":"self.kept","kind":"journal","t":91,"text":"The night's fix mattered\."/);
    assert.ok(!/"self.ask"/.test(events), 'the asks are not kept in the conversation\'s file');
    await engine.handle({ cmd: 'session.stop', sid, owner: A });
  });

  await ok('what waited is there after a restart of the engine', async () => {
    store.setWaiting({ v: 1, items: [{ sid: 'd'.repeat(16), op: 'journal', text: 'left by the last run', at: Date.now() - 5000 }, { nonsense: true }] });
    const next = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, CLAUDE_CONFIG_DIR: join(base, 'claude-home') }, bins: { claude: FAKE }, openUrl: async () => ({ ok: true }) });
    try { assert.equal(next.orb.later, 1); } finally { next.shutdown(); }
  });
} finally {
  clearTimeout(watchdog);
  engine.shutdown();
  await http.close();
  rmSync(base, { recursive: true, force: true });
}

function post(path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = request({ host: '127.0.0.1', port, method: 'POST', path, headers: { host: `127.0.0.1:${port}`, 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), ...headers } }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { text += c; });
      res.on('end', () => { let json = null; try { json = JSON.parse(text); } catch { /* none */ } resolve({ status: res.statusCode, json }); });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

console.log(`\n${passed} checks passed.`);
process.exit(0);
