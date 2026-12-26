// NOTIFICATIONS (notices.mjs, src/notice-words.mjs, src/code/away.mjs): what one may hold, how it is kept, how it is
// said, and when kode's page sends one.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DIR = mkdtempSync(join(tmpdir(), 'y3k-notices-'));
process.env.DATA_DIR = DIR;   // (the site's own store is made when the file is read: it must not look at a real one)
const { createNotices, KEEP, LASTS, A_DAY, SAME_MS, TELLS_A_DAY } = await import('../notices.mjs');
const { checkTell, TELL_BOUNDS } = await import('../code-handoff.mjs');
const { tidy, sayOf, fromOf, inKode, clock, plain, KINDS, FROM_PAGE, WHERE_MAX, TEXT_MAX, KODE_TELLS, kodeTells, setKodeTells, FROM_CODER, CODER_TELLS, coderTells, setCoderTells, tellable, SHOWS, showsHere, setShowsHere, SHOWN_T, toShow, SHOW_MOST, SHOW_FRESH_MS } = await import('../src/notice-words.mjs');
const { createAway, sharedTouch, ASK_MS, SETTLE_MS, IDLE_MS, CHECK_MS, AGAIN_MS, TRIES, TOUCH_KEY } = await import('../src/code/away.mjs');

const ROOT = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };
const T0 = new Date(2026, 11, 24, 18, 41).getTime();   // (this computer's own clock, as a reader's would be)
const RLO = String.fromCodePoint(0x202e), ZW = String.fromCodePoint(0x200b);

// --- what one may hold -----------------------------------------------------------------------------------------------
await ok('a notice from kode is a kind and a few facts: there is no field a conversation\'s words could travel in', () => {
  assert.deepEqual(tidy('kode.ask', { where: 'p-vs-np', text: 'WORDS OF THE CONVERSATION', said: 'x', title: 'y', kind: 'word' }), { where: 'p-vs-np' });
  assert.deepEqual(tidy('kode.limit', { where: 'a', until: T0, auto: true, why: 'errors' }), { where: 'a', until: T0, auto: true });
  assert.deepEqual(tidy('kode.done', { ok: false, where: 7 }), { where: '7', ok: false });
  assert.deepEqual(tidy('kode.done', { ok: 'no' }), {});
  assert.deepEqual(tidy('kode.ask', { where: { toString: 0 } }), {}); assert.deepEqual(tidy('kode.ask', { where: ['a'] }), {}); assert.equal(tidy('word', { text: { toString: 0 } }), null);
  for (const k of FROM_PAGE) assert.ok(!KINDS[k].includes('text') && !KINDS[k].includes('name'), k + ' could carry words');
  assert.deepEqual(FROM_PAGE.slice().sort(), Object.keys(KINDS).filter((k) => k !== 'word' && k !== 'kode.tell').sort());
  assert.deepEqual(FROM_CODER, ['kode.tell']); assert.ok(!FROM_PAGE.includes('kode.tell'), 'a page could add the coder\'s words by itself');
});
await ok('what is not a notice is refused, and a fact that is not one is dropped', () => {
  for (const k of ['kode.other', 'constructor', '__proto__', '', null, 7]) assert.equal(tidy(k, {}), null);
  for (const f of [null, 'x', 7]) assert.equal(tidy('kode.ask', f), null);
  assert.equal(tidy('kode.paused', { why: 'because' }), null);
  assert.deepEqual(tidy('kode.paused', { why: 'ended' }), { why: 'ended' });
  assert.deepEqual(tidy('kode.net', { until: 5 }), {});               // not a time
  assert.deepEqual(tidy('kode.net', { until: '1798000000000' }), {}); // nor a string
  assert.deepEqual(tidy('kode.slept', { from: T0, to: T0 - 1 }), {});   // its two times, or neither
  assert.deepEqual(tidy('kode.slept', { from: T0 }), {});
  assert.deepEqual(tidy('kode.slept', { from: T0, to: T0 + 60000.4 }), { from: T0, to: T0 + 60000 });
  assert.equal(tidy('word', { name: 'Nova' }), null);                 // a word with no words
});
await ok('a folder\'s name is one short line of plain characters', () => {
  assert.equal(plain(`a${RLO}b${ZW}\n\tc   d`, 60), 'a b c d');
  assert.equal(tidy('kode.ask', { where: 'x'.repeat(200) }).where.length, WHERE_MAX);
  assert.equal(tidy('word', { text: 'y'.repeat(999) }).text.length, TEXT_MAX);
  assert.deepEqual(tidy('kode.ask', { where: ` ${RLO} ` }), {});
  const HIDDEN = new RegExp('[' + [[0x202a, 0x202e], [0x2066, 0x2069], [0x200b, 0x200f]].map(([a, b]) => String.fromCodePoint(a) + '-' + String.fromCodePoint(b)).join('') + ']');
  for (const f of ['src/notice-words.mjs', 'notices.mjs', 'src/notices.js', 'src/code/away.mjs', 'test/notices.test.mjs']) assert.ok(!HIDDEN.test(read(f)), f + ' holds a hidden character');
});

// --- how it is kept --------------------------------------------------------------------------------------------------
let now = T0;
const FILE = join(DIR, 'n.json');
const make = () => createNotices({ file: FILE, now: () => now });
await ok('an account\'s notices are its own: newest first, counted until seen, kept across a restart', () => {
  const s = make();
  const a = s.add('u-wren', 'kode.ask', { where: 'p-vs-np' }, { page: true });
  assert.match(a.id, /^[A-Za-z0-9_-]{12}$/); assert.equal(a.t, T0);
  now += 60000; s.add('u-wren', 'kode.done', { where: 'p-vs-np' }, { page: true });
  s.add('u-moss', 'kode.ask', { where: 'NOT-YOURS' }, { page: true });
  assert.deepEqual(s.list('u-wren').map((n) => n.kind), ['kode.done', 'kode.ask']);
  assert.equal(s.unread('u-wren'), 2); assert.equal(s.unread('u-moss'), 1); assert.equal(s.unread('u-nobody'), 0);
  assert.ok(!JSON.stringify(s.list('u-wren')).includes('NOT-YOURS'));
  assert.equal(statSync(FILE).mode & 0o777, 0o600);
  const again = make();
  assert.deepEqual(again.list('u-wren'), s.list('u-wren'));
  s.list('u-wren')[0].kind = 'changed'; assert.equal(s.list('u-wren')[0].kind, 'kode.done');   // a copy is given, not the store's own
});
await ok('seen up to a moment, one removed, all cleared', () => {
  const s = make();
  assert.equal(s.seen('u-wren', T0), 1);
  assert.deepEqual(s.list('u-wren').map((n) => !!n.seen), [false, true]);
  assert.equal(s.unread('u-wren'), 1);
  assert.equal(s.seen('u-wren'), 1); assert.equal(s.seen('u-wren'), 0); assert.equal(s.unread('u-wren'), 0);
  const id = s.list('u-wren')[0].id;
  assert.equal(s.remove('u-wren', 'no-such'), false); assert.equal(s.remove('u-moss', id), false);
  assert.equal(s.remove('u-wren', id), true); assert.equal(s.list('u-wren').length, 1);
  assert.equal(s.clear('u-wren'), true); assert.deepEqual(s.list('u-wren'), []); assert.equal(s.unread('u-moss'), 1);
});
await ok('a page may add only what kode\'s page sees; a word is the site\'s own to add', () => {
  const s = make();
  assert.equal(s.add('u-wren', 'word', { text: 'I was thinking of you.' }, { page: true }), null);
  assert.equal(s.add('u-wren', 'kode.other', {}, { page: true }), null);
  for (const u of ['', null, undefined, 7, '__proto__']) assert.equal(s.add(u, 'kode.ask', {}), null);
  const w = s.add('u-wren', 'word', { text: 'I was thinking of you.', name: 'Nova', foreign: true });
  assert.deepEqual([w.text, w.name, w.foreign], ['I was thinking of you.', 'Nova', true]);
  s.clear('u-wren');
});
await ok('the same thing said again within ten minutes is the same notice, with its newest facts', () => {
  const s = make();
  const a = s.add('u-wren', 'kode.limit', { where: 'p', until: T0 + 3600000 }, { page: true });
  now += SAME_MS - 1;
  const b = s.add('u-wren', 'kode.limit', { where: 'p', until: T0 + 7200000, auto: true }, { page: true });
  assert.deepEqual([b.id, b.t, b.until, b.auto], [a.id, now, T0 + 7200000, true], 'its newest facts, at its newest moment');
  assert.equal(s.seen('u-wren', a.t), 0, 'a look that came before its newest facts marked it seen');
  assert.equal(s.list('u-wren').length, 1);
  s.add('u-wren', 'kode.limit', { where: 'another folder' }, { page: true });   // another folder is another notice
  s.add('u-wren', 'kode.ask', { where: 'p' }, { page: true });                  // and another kind
  assert.equal(s.list('u-wren').length, 3);
  now += SAME_MS + 1;
  s.add('u-wren', 'kode.limit', { where: 'p' }, { page: true });                // and so is one ten minutes after it was last said
  assert.equal(s.list('u-wren').length, 4);
  s.seen('u-wren'); s.add('u-wren', 'kode.limit', { where: 'p' }, { page: true });   // and one after they looked
  assert.equal(s.list('u-wren').length, 5); assert.equal(s.unread('u-wren'), 1);
  s.clear('u-wren');
  // a different outcome is another thing: an end that went wrong is not written over by one that went well
  s.add('u-wren', 'kode.done', { where: 'p', ok: false }, { page: true }); now += 1000; s.add('u-wren', 'kode.done', { where: 'p' }, { page: true });
  s.add('u-wren', 'kode.paused', { where: 'p', why: 'errors' }, { page: true }); s.add('u-wren', 'kode.paused', { where: 'p', why: 'ended' }, { page: true });
  assert.deepEqual(s.list('u-wren').map((n) => [n.kind, n.ok, n.why]), [['kode.paused', undefined, 'ended'], ['kode.paused', undefined, 'errors'], ['kode.done', undefined, undefined], ['kode.done', false, undefined]]);
  s.clear('u-wren');
});
await ok('bounded: the newest hundred, a month, and so many a day from a page', () => {
  const s = make();
  for (let i = 0; i < KEEP + 5; i++) { now += SAME_MS + 1; s.add('u-wren', 'kode.done', { where: 'f' + i }); }
  assert.equal(s.list('u-wren').length, KEEP); assert.equal(s.list('u-wren')[0].where, 'f' + (KEEP + 4)); assert.equal(s.list('u-wren').at(-1).where, 'f5');
  s.clear('u-wren');
  s.add('u-wren', 'kode.ask', { where: 'old' }); now += LASTS - 5; s.add('u-wren', 'kode.ask', { where: 'new' });
  now += 10; assert.deepEqual(s.list('u-wren').map((n) => n.where), ['new']);
  now += LASTS + 1; assert.deepEqual(s.list('u-wren'), []); assert.equal(s.unread('u-wren'), 0);
  now = Math.ceil(now / 86400000) * 86400000;   // the start of a day
  let kept = 0;
  for (let i = 0; i < A_DAY + 20; i++) if (s.add('u-wren', 'kode.ask', { where: 'w' + i }, { page: true })) kept += 1;
  assert.equal(kept, A_DAY);
  assert.ok(s.add('u-moss', 'kode.ask', {}, { page: true }), 'one account\'s day is not another\'s');
  assert.ok(s.add('u-wren', 'kode.ask', { where: 'the site itself' }), 'the site\'s own are not counted as a page\'s');
  now += 86400000; assert.ok(s.add('u-wren', 'kode.ask', { where: 'tomorrow' }, { page: true }));
  s.forget('u-wren'); assert.deepEqual(s.list('u-wren'), []); assert.equal(make().unread('u-wren'), 0); assert.ok(make().unread('u-moss') > 0);
  // the month is kept for an account that never looks again too: the sweep, and nothing of anyone else's goes with it
  s.add('u-gone', 'kode.ask', { where: 'old' }); now += LASTS - 10; s.add('u-moss', 'kode.ask', { where: 'kept' }); now += 20;
  assert.ok(readFileSync(FILE, 'utf8').includes('u-gone')); assert.ok(s.sweep() >= 1); assert.equal(s.sweep(), 0);
  const disk = readFileSync(FILE, 'utf8'); assert.ok(!disk.includes('u-gone') && disk.includes('"where":"kept"'));
});

// --- the coder's own line ----------------------------------------------------------------------------------------------
await ok('the coder\'s own line has one way in, a few a day, and is said as it was written', () => {
  now = Math.ceil(now / 86400000) * 86400000 + 86400000;   // the start of a day nobody has used
  const s = make(); s.clear('u-wren'); s.clear('u-moss');
  const line = 'The release is ready to land. Shall I queue it for tonight, or wait for you?';
  assert.equal(s.add('u-wren', 'kode.tell', { text: line }, { page: true }), null, 'a page added the coder\'s words by itself');
  assert.equal(s.add('u-wren', 'kode.tell', { text: line }), null, 'the site\'s general way in took the coder\'s words');
  const r = s.tell('u-wren', line, 'p-vs-np');
  assert.equal(r.ok, true); assert.deepEqual([r.notice.kind, r.notice.text, r.notice.where], ['kode.tell', line, 'p-vs-np']);
  assert.deepEqual([sayOf(r.notice, now), fromOf(r.notice), inKode(r.notice)], [line, 'kode · p-vs-np', true]);
  assert.deepEqual(s.tell('u-wren', '   ', 'p'), { ok: false, why: 'empty' }); assert.deepEqual(s.tell('', line), { ok: false, why: 'empty' });
  assert.equal(s.tell('u-wren', line, 'p-vs-np').notice.id, r.notice.id, 'said twice within ten minutes, kept once');
  assert.equal(s.list('u-wren').length, 1);
  let kept = 2;   // (the two above count: each is a write)
  for (let i = 0; i < TELLS_A_DAY + 5; i++) if (s.tell('u-wren', `line number ${i} of the day`, 'p').ok) kept += 1;
  assert.equal(kept, TELLS_A_DAY); assert.deepEqual(s.tell('u-wren', 'one more for today', 'p'), { ok: false, why: 'cap' });
  assert.equal(s.tell('u-moss', 'theirs is their own day', 'p').ok, true);
  // the site restarts and forgets what it counted: what is kept from today still counts
  const again = make();
  assert.equal(again.tell('u-wren', 'after a restart, the twentieth', 'p').ok, true);
  assert.deepEqual(again.tell('u-wren', 'and then no more today', 'p'), { ok: false, why: 'cap' }, 'a restart handed out twenty more');
  now += 86400000; assert.equal(again.tell('u-wren', 'tomorrow is another day', 'p').ok, true);
  again.clear('u-wren'); again.clear('u-moss');
});
await ok('a line for them is a sentence with no key, no password and no path in it, vetted as it will be kept', () => {
  assert.deepEqual(checkTell('  The tests   pass:\nshall I land it?  '), { text: 'The tests pass: shall I land it?' });
  assert.deepEqual(tellable('The tests pass: shall I land it?'), { text: 'The tests pass: shall I land it?' });
  for (const t of ['ok', '', null, 7, { toString: 0 }, 'ok' + ZW.repeat(6)]) { assert.equal(tellable(t).why, 'too short'); assert.equal(checkTell(t).why, 'too short'); }
  assert.equal(checkTell('x'.repeat(TELL_BOUNDS[1])).text.length, TELL_BOUNDS[1]); assert.equal(checkTell('y '.repeat(TELL_BOUNDS[1])).why, 'too long');
  const SHY = String.fromCodePoint(0xad);
  const secrets = ['The key is sk-ant-' + 'a1B2'.repeat(12) + ' if you need it', 'Set DB_PASSWORD=hunter2hunter2 in the env file, or shall I?',
    'It wants {"password": "hunter2hunter2"} there', 'Use postgres://app:hunter2hunter2@db.internal:5432/prod for it', 'JWT_SECRET: abcdef123456 is what it reads',
    'The commit is ' + 'a1b2c3d4e5'.repeat(4) + ' if you want it', 'password' + ZW + '= hunter2hunter2 is in the notes', 'token' + SHY + ': abcdef123456 was in the log',
    'The hook is https://hooks.example.com/services/T00000000/B00000000/a1b2c3d4e5f6g7h8i9j0k1l2 now', '-----BEGIN OPENSSH PRIVATE KEY----- is in that file'];
  for (const t of secrets) { assert.equal(tellable(t).why, 'looks like a secret', t); assert.equal(checkTell(t).why, 'looks like a secret', t); }
  const paths = ['I left the notes in /Users/someone/notes.md for you', 'It is in ~/work/plan.md, have a look', 'The build is at path=/Users/someone/work/acme/dist',
    'Look at /usr/local/etc/app.conf first', 'It reads /root/.ssh/id_rsa, is that meant?', 'It is under C:/Users/ada/x on that machine', 'It is under C:\\Users\\ada on that machine',
    'Open file:///Users/ada/x in a browser', 'see' + ZW + '/Users/someone/.ssh/config', '[/home/ada/x] is where it wrote'];
  for (const t of paths) { assert.equal(tellable(t).why, 'a path', t); assert.equal(checkTell(t).why, 'a path', t); }
  // an address on the web, a fraction and a slash between two words are none of these
  for (const t of ['The pull request is https://github.com/someone/a-rather-long-repository-name/pull/291, shall I merge it?', 'About 3/4 of the tests pass, and/or the rest are slow.', 'Version 0.3.60 is ready: land it tonight or tomorrow?']) {
    assert.deepEqual(tellable(t), { text: t }); assert.deepEqual(checkTell(t), { text: t });
  }
  // the switch for it is its own, off until they turn it on
  const kept = new Map(), store = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  assert.equal(coderTells(store), false); setKodeTells(true, store); assert.equal(coderTells(store), false, 'the first switch turned on the second');
  assert.equal(setCoderTells(true, store), true); assert.equal(kept.get(CODER_TELLS), 'on'); assert.equal(coderTells(store), true);
  setCoderTells(false, store); assert.equal(coderTells(store), false); assert.equal(kodeTells(store), true); assert.notEqual(CODER_TELLS, KODE_TELLS);
});
// --- shown as the device's own -------------------------------------------------------------------------------------------
await ok('the device\'s own notification: what is new since this browser last had anything, a few at most, never old news', () => {
  const n = (t, o = {}) => ({ id: 'i' + t, t: T0 + t, kind: 'kode.ask', ...o });
  const list = [n(5000), n(4000, { seen: true }), n(3000), n(-SHOW_FRESH_MS - 1)];   // newest first, as the door gives them
  assert.deepEqual(toShow(list, 0, T0 + 6000), { ones: [n(3000), n(5000)], more: 0, upTo: T0 + 5000 });
  assert.deepEqual(toShow(list, T0 + 3000, T0 + 6000).ones, [n(5000)]);
  assert.deepEqual(toShow(list, T0 + 5000, T0 + 6000), { ones: [], more: 0, upTo: T0 + 5000 });
  const r = toShow([6, 5, 4, 3, 2, 1].map((k) => n(k * 1000)), 0, T0 + 7000);
  assert.deepEqual([r.ones.map((x) => x.t - T0), r.more, r.upTo - T0], [[4000, 5000, 6000], 3, 6000]); assert.equal(r.ones.length, SHOW_MOST);
  for (const bad of [null, undefined, 'x', [null, { t: 'no' }]]) assert.deepEqual(toShow(bad, 7, T0), { ones: [], more: 0, upTo: 7 });
  // its switch is a third yes, kept as the others are and apart from them
  const kept = new Map(), store = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  assert.equal(showsHere(store), false); setKodeTells(true, store); assert.equal(showsHere(store), false);
  setShowsHere(true, store); assert.equal(kept.get(SHOWS), 'on'); assert.equal(showsHere(store), true); setShowsHere(false, store); assert.equal(showsHere(store), false);
  assert.equal(new Set([SHOWS, SHOWN_T, KODE_TELLS]).size, 3);
  // the page rings only with their yes and the browser's, only while they are not looking at it, and writes down what it
  // has had either way; out of sight it looks only where they asked for this
  const bell = read('src/notices.js'), at = bell.indexOf('function ring()'), ring = bell.slice(at, bell.indexOf('function row(n)'));
  const o = ['const { ones, more, upTo } = toShow(list, since, now());', 'localStorage.setItem(SHOWN_T, String(upTo))', "if (!ones.length || !N || !showsHere() || N.permission !== 'granted') return;",
    "if (document.visibilityState !== 'hidden' && document.hasFocus()) return;", 'new N(fromOf(n), { body: sayOf(n, now()), tag:'].map((x) => ring.indexOf(x));
  assert.ok(at > 0 && o.every((v, i) => v > 0 && (!i || v > o[i - 1])), 'what ring() asks, in order: ' + o);
  assert.match(bell, /const shown = \(\) => \{ if \(document\.visibilityState !== 'hidden' \|\| showsHere\(\)\) look\(\); \};/);
  assert.match(bell, /try \{ p = await N\.requestPermission\(\); \}/); assert.match(bell, /setShowsHere\(can\); input\.checked = can;/);
  assert.match(read('src/brain.js'), /'y3k\.notices\.show', 'y3k\.notices\.shownT',/);
  const terms = /<li id="terms-notices">.*?<\/li>/s.exec(read('legal.html'))?.[0] || '';
  for (const w of ['Show them on this device', 'your browser asks you first', 'with its words, while a page of this site is open']) assert.ok(terms.includes(w), 'the terms do not say: ' + w);
});

// --- how it is said --------------------------------------------------------------------------------------------------
await ok('every kind has its sentence, in the reader\'s own clock', () => {
  const at = new Date(2026, 11, 24, 0, 7).getTime(), later = new Date(2026, 11, 24, 1, 0).getTime();
  const say = (kind, f = {}) => sayOf({ kind, t: at, ...f }, T0);
  assert.equal(say('kode.ask'), 'The coder is waiting for your answer.');
  assert.equal(say('kode.limit', { until: later, auto: true }), 'The work reached your plan\'s limit. It carries on by itself at 1:00 AM.');
  assert.equal(say('kode.limit', { until: later }), 'The work reached your plan\'s limit, which lifts at 1:00 AM.');
  assert.equal(say('kode.limit'), 'The work reached your plan\'s limit.');
  assert.match(say('kode.paused', { why: 'errors' }), /three turns of its own failed/);
  assert.match(say('kode.paused', { why: 'ended' }), /could not be picked up/);
  assert.equal(say('kode.net', { until: later }), 'The connection dropped. Keep going tries again at 1:00 AM.');
  assert.match(say('kode.done'), /finished its turn/); assert.match(say('kode.done', { ok: false }), /ended with an error/);
  assert.equal(say('kode.slept', { from: at, to: later }), 'Your computer slept from 12:07 AM to 1:00 AM. The work waited.');
  assert.equal(say('kode.slept'), 'Your computer slept while there was work to do. The work waited.');
  assert.equal(say('word', { text: 'Come and see.' }), 'Come and see.');
  for (const k of Object.keys(KINDS)) assert.ok(sayOf({ kind: k, t: at, from: at, to: later, text: 'x' }, T0), k + ' has no sentence');
  assert.equal(sayOf({ kind: 'kode.other' }), ''); assert.equal(sayOf(null), '');
  assert.deepEqual([fromOf({ kind: 'kode.ask', where: 'p-vs-np' }), fromOf({ kind: 'kode.slept' }), fromOf({ kind: 'word', name: 'Nova' }), fromOf({ kind: 'word' })], ['kode · p-vs-np', 'kode', 'Nova', 'your AI']);
  assert.ok(inKode({ kind: 'kode.ask' })); assert.ok(!inKode({ kind: 'word' }));
});
await ok('a time is short today, has its day this week, and its date before that', () => {
  assert.equal(clock(T0, T0), '6:41 PM');
  assert.equal(clock(new Date(2026, 11, 24, 0, 0).getTime(), T0), '12:00 AM'); assert.equal(clock(new Date(2026, 11, 24, 12, 5).getTime(), T0), '12:05 PM');
  assert.equal(clock(new Date(2026, 11, 22, 9, 3).getTime(), T0), 'Tue 9:03 AM');
  assert.equal(clock(new Date(2026, 11, 3, 21, 30).getTime(), T0), 'Dec 3, 9:30 PM');
});

// --- when kode's page tells --------------------------------------------------------------------------------------------
// One page: its clock, whether it is shown, what it asks the site to keep (and whether the site takes it).
const tick = () => new Promise((r) => setImmediate(r));
function page({ hidden = false, shared = null } = {}) {
  const p = { hidden, sent: [], ok: true }; let t = T0, timers = [];
  p.away = createAway({
    now: () => t, hidden: () => p.hidden, shared, post: (kind, facts) => { p.sent.push({ kind, ...facts }); return p.ok; },
    later: (fn, ms) => { const x = { fn, at: t + ms }; timers.push(x); return x; }, never: (x) => { timers = timers.filter((y) => y !== x); },
  });
  // time passes: every look that falls due on the way is made at its own moment, and what it began is let finish
  p.pass = async (ms) => {
    const end = t + ms;
    for (;;) {
      await tick();
      const next = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      timers = timers.filter((x) => x !== next); t = Math.max(t, next.at); next.fn();
    }
    t = end; await tick();
  };
  p.hear = async (e, st, o) => { p.away.heard(e, st, o); await tick(); };
  p.touch = () => p.away.touched();
  p.now = () => t;
  return p;
}
const S = (over = {}) => ({ where: 'p-vs-np', waiting: false, hands: false, keep: null, keepWhere: 'p-vs-np', goesOn: false, wake: null, ...over });
const K = (o = {}) => S({ keep: { on: true, sid: 'a', paused: null, waiting: null, ...o } });
const ASK = { kind: 'kode.ask', where: 'p-vs-np' };

await ok('a coder left waiting is told once it has waited a minute, once, and only while they are away', async () => {
  const p = page({ hidden: true });
  await p.hear({ type: 'permission.request', sid: 'a' }, S({ waiting: true }));
  await p.pass(ASK_MS - 1); assert.deepEqual(p.sent, []);
  await p.pass(1); assert.deepEqual(p.sent, [ASK]);
  await p.hear({ type: 'question.request', sid: 'a' }, S({ waiting: true })); await p.pass(ASK_MS * 3);
  assert.equal(p.sent.length, 1, 'one waiting, told once');
  // answered before the minute: nothing
  const q = page({ hidden: true });
  await q.hear({ type: 'permission.request', sid: 'a' }, S({ waiting: true })); await q.pass(ASK_MS / 2);
  await q.hear({ type: 'permission.resolved', sid: 'a' }, S()); await q.pass(ASK_MS * 2);
  assert.deepEqual(q.sent, []);
  // they are here, looking: nothing. Then they leave it shown and untouched, and it still waits: told then, once.
  // (seeing a card does not answer it: this is the one thing their being there does not settle)
  const r = page();
  r.touch(); await r.hear({ type: 'permission.request', sid: 'a' }, S({ waiting: true })); await r.pass(ASK_MS);
  assert.deepEqual(r.sent, []);
  await r.pass(IDLE_MS); assert.deepEqual(r.sent, [ASK]);
  await r.pass(ASK_MS * 5); assert.equal(r.sent.length, 1);
});
await ok('waiting is each conversation\'s own: the one still waiting is named, and one that asks later is told too', async () => {
  const p = page();
  await p.hear({ type: 'permission.request', sid: 'a' }, S({ waiting: true, where: 'alpha' }));
  await p.pass(30_000); await p.hear({ type: 'permission.request', sid: 'b' }, S({ waiting: true, where: 'beta' }));
  await p.pass(10_000); p.touch(); await p.hear({ type: 'permission.resolved', sid: 'a' }, S({ where: 'alpha' }));   // they answer alpha, and leave
  await p.pass(IDLE_MS + CHECK_MS);
  assert.deepEqual(p.sent, [{ kind: 'kode.ask', where: 'beta' }], 'the one answered was told, or the one still waiting was not');
  await p.hear({ type: 'permission.request', sid: 'c' }, S({ waiting: true, where: 'gamma' })); await p.pass(ASK_MS + CHECK_MS);
  assert.deepEqual(p.sent[1], { kind: 'kode.ask', where: 'gamma' }, 'a coder that asks after another was told is never told');
  // a card open in one conversation does not swallow another's end
  await p.hear({ type: 'turn.ended', sid: 'd', status: 'success' }, S({ where: 'delta' })); await p.pass(SETTLE_MS + CHECK_MS);
  assert.deepEqual(p.sent[2], { kind: 'kode.done', where: 'delta' });
});
await ok('what begins just after they walk out is still told; what they were there for is not, then or later', async () => {
  const lim = K({ waiting: { reason: 'limit', until: T0 + 3600e3 } });
  const p = page();
  p.touch();                                                   // a line sent, the room left, the page still showing
  await p.pass(5000); await p.hear({ type: 'keep.changed' }, lim);
  await p.pass(60_000); assert.deepEqual(p.sent, [], 'told while they may still be there');
  await p.pass(IDLE_MS); assert.deepEqual(p.sent, [{ kind: 'kode.limit', where: 'p-vs-np', until: T0 + 3600e3, auto: true }]);
  const q = page();
  await q.hear({ type: 'keep.changed' }, lim);
  await q.pass(10_000); q.touch(); await q.pass(IDLE_MS * 3); q.hidden = true; await q.pass(IDLE_MS);
  await q.hear({ type: 'keep.changed' }, lim); await q.pass(IDLE_MS);
  assert.deepEqual(q.sent, [], 'they were at the page after it began: they saw it');
});
await ok('keep going: a limit or a dropped connection is told once for as long as it lasts, a pause is told, their own stop is not', async () => {
  const p = page({ hidden: true });
  const net = (n) => K({ waiting: { reason: 'net', until: T0 + n * 600e3 } });
  await p.hear({ type: 'keep.changed' }, net(1));
  assert.deepEqual(p.sent, [{ kind: 'kode.net', where: 'p-vs-np', until: T0 + 600e3 }]);
  // a night without the provider: each retry lets the wait go, sends its line, fails and waits again
  for (let i = 2; i < 8; i++) {
    await p.hear({ type: 'keep.changed' }, K());
    await p.hear({ type: 'turn.started', sid: 'a' }, K()); await p.hear({ type: 'turn.ended', sid: 'a', status: 'error' }, K());
    await p.hear({ type: 'keep.changed' }, net(i)); await p.pass(600e3);
  }
  assert.equal(p.sent.length, 1, 'one outage was told at every retry');
  await p.pass(AGAIN_MS); await p.hear({ type: 'keep.changed' }, K()); await p.hear({ type: 'keep.changed' }, net(60));
  assert.equal(p.sent.length, 2, 'hours on, it is said once more');
  // it ends well, and the next one is another
  await p.hear({ type: 'turn.started', sid: 'a' }, K()); await p.hear({ type: 'turn.ended', sid: 'a', status: 'success' }, K({ waiting: { reason: 'idle', until: 1 } }));
  await p.hear({ type: 'keep.changed' }, K({ waiting: { reason: 'limit', until: T0 + 9e6 } }));
  assert.deepEqual(p.sent[2], { kind: 'kode.limit', where: 'p-vs-np', until: T0 + 9e6, auto: true });
  await p.hear({ type: 'keep.changed' }, K({ paused: 'errors' })); await p.hear({ type: 'keep.changed' }, K({ paused: 'errors' }));
  await p.hear({ type: 'keep.changed' }, K({ paused: 'stopped' }));   // their own stop: they know
  await p.hear({ type: 'keep.changed' }, K({ paused: 'ended' }));
  assert.deepEqual(p.sent.slice(3), [{ kind: 'kode.paused', where: 'p-vs-np', why: 'errors' }, { kind: 'kode.paused', where: 'p-vs-np', why: 'ended' }]);
  await p.hear({ type: 'keep.changed' }, K({ waiting: { reason: 'idle', until: 5 } })); await p.hear({ type: 'keep.changed' }, K({ waiting: { reason: 'step', until: 5 } }));
  await p.pass(IDLE_MS); assert.equal(p.sent.length, 5, 'choosing what to do next, or stepping down a model, is not news');
});
await ok('a turn that ends is told when nothing carries it on, and keep going carries on one conversation only', async () => {
  const idle = { on: true, sid: 'a', paused: null, waiting: { reason: 'idle', until: T0 + 9 } };
  const p = page({ hidden: true });
  // its own conversation, whichever of the two events comes first
  await p.hear({ type: 'turn.ended', sid: 'a', status: 'success' }, K()); await p.hear({ type: 'keep.changed' }, S({ keep: idle }));
  await p.hear({ type: 'turn.started', sid: 'a' }, S({ keep: idle })); await p.hear({ type: 'turn.ended', sid: 'a', status: 'success' }, S({ keep: idle }));
  await p.pass(SETTLE_MS + CHECK_MS); assert.deepEqual(p.sent, []);
  // another conversation's end; its own when it leaves the end to them (an error that is neither the network nor the
  // limit); and any end while it is paused
  await p.hear({ type: 'turn.ended', sid: 'b', status: 'success' }, S({ where: 'other', keep: idle }));
  await p.hear({ type: 'turn.started', sid: 'a' }, S({ keep: idle })); await p.hear({ type: 'turn.ended', sid: 'a', status: 'error' }, K());
  await p.hear({ type: 'turn.ended', sid: 'c', status: 'success' }, S({ where: 'third', keep: { ...idle, paused: 'hands' } }));
  await p.pass(SETTLE_MS - 1); assert.deepEqual(p.sent, [], 'told before anything had the time to carry it on');
  await p.pass(CHECK_MS);
  assert.deepEqual(p.sent, [{ kind: 'kode.done', where: 'other' }, { kind: 'kode.done', where: 'p-vs-np', ok: false }, { kind: 'kode.done', where: 'third' }]);
  // told once for that turn; the next turn's end is another
  await p.hear({ type: 'turn.ended', sid: 'b', status: 'success' }, S({ where: 'other' })); await p.pass(CHECK_MS * 2); assert.equal(p.sent.length, 3);
  await p.hear({ type: 'turn.started', sid: 'b' }, S({ where: 'other' })); await p.hear({ type: 'turn.ended', sid: 'b', status: 'success' }, S({ where: 'other' }));
  await p.pass(CHECK_MS * 2); assert.equal(p.sent.length, 4);
  // not their own stop, not an end on a question (told as one), not while a task of it works on in the background
  const q = page({ hidden: true });
  await q.hear({ type: 'turn.ended', sid: 'a', status: 'interrupted' }, S());
  await q.hear({ type: 'turn.ended', sid: 'b', status: 'success' }, S({ goesOn: true }));
  await q.hear({ type: 'turn.ended', sid: 'c', status: 'success' }, S({ waiting: true, where: 'asks' }));
  await q.pass(ASK_MS + CHECK_MS); assert.deepEqual(q.sent, [{ kind: 'kode.ask', where: 'asks' }]);
});
await ok('the plan\'s limit is decided at the turn\'s end, for its own conversation; a line armed for the reset is said', async () => {
  const p = page({ hidden: true });
  // refused, and the turn ends in an error: the limit. Refused on one model, went on on the next and ended well: finished.
  await p.hear({ type: 'turn.started', sid: 'a' }, S()); await p.hear({ type: 'usage.limits', sid: 'a', status: 'rejected' }, S()); await p.hear({ type: 'usage.limits', sid: 'a', status: 'rejected' }, S());
  await p.hear({ type: 'turn.started', sid: 'b' }, S({ where: 'other' })); await p.hear({ type: 'usage.limits', sid: 'b', status: 'rejected' }, S({ where: 'other' }));
  await p.hear({ type: 'usage.limits', sid: 'b', status: null }, S({ where: 'other' }));   // (a reading of the windows is not a refusal)
  await p.hear({ type: 'turn.ended', sid: 'b', status: 'success' }, S({ where: 'other' }));
  await p.hear({ type: 'turn.ended', sid: 'a', status: 'error' }, S());
  await p.pass(SETTLE_MS + CHECK_MS);
  assert.deepEqual(p.sent, [{ kind: 'kode.done', where: 'other' }, { kind: 'kode.limit', where: 'p-vs-np' }]);
  // its line is armed for the reset (known at the end, or a moment after it): it carries on by itself, and that is said
  await p.hear({ type: 'turn.started', sid: 'c' }, S({ where: 'c' })); await p.hear({ type: 'turn.ended', sid: 'c', status: 'error' }, S({ where: 'c', wake: { state: 'armed', until: T0 + 7e6 } }));
  await p.hear({ type: 'turn.started', sid: 'd' }, S({ where: 'd' })); await p.hear({ type: 'turn.ended', sid: 'd', status: 'error' }, S({ where: 'd' }));
  await p.hear({ type: 'wake.changed', sid: 'd', state: 'armed', resetsAt: T0 + 8e6 }, S({ where: 'd' }));
  await p.hear({ type: 'wake.changed', sid: 'e', state: 'armed', until: 5 }, S({ where: 'e' }));   // (nothing was ending there)
  await p.pass(SETTLE_MS + CHECK_MS);
  assert.deepEqual(p.sent.slice(2), [{ kind: 'kode.limit', where: 'c', until: T0 + 7e6, auto: true }, { kind: 'kode.limit', where: 'd', until: T0 + 8e6, auto: true }]);
  // keep going takes the same refusal over: one notice, with when it carries on
  const q = page({ hidden: true });
  await q.hear({ type: 'turn.started', sid: 'a' }, K()); await q.hear({ type: 'usage.limits', sid: 'a', status: 'rejected' }, K());
  await q.hear({ type: 'turn.ended', sid: 'a', status: 'error' }, K()); await q.hear({ type: 'keep.changed' }, K({ waiting: { reason: 'limit', until: T0 + 6e6 } }));
  await q.pass(SETTLE_MS + CHECK_MS);
  assert.deepEqual(q.sent, [{ kind: 'kode.limit', where: 'p-vs-np', until: T0 + 6e6, auto: true }]);
});
await ok('a conversation that dies in the middle of a turn is told; a sleep is told, each one, with its times when they are known', async () => {
  const p = page({ hidden: true });
  await p.hear({ type: 'turn.started', sid: 'a' }, S()); await p.hear({ type: 'session.ended', sid: 'a', reason: 'crashed' }, S());
  await p.hear({ type: 'turn.started', sid: 'b' }, S({ where: 'b' })); await p.hear({ type: 'session.ended', sid: 'b', reason: 'stopped' }, S({ where: 'b' }));   // their own stop
  await p.hear({ type: 'session.ended', sid: 'c', reason: 'crashed' }, S({ where: 'c' }));   // (no turn was under way)
  await p.hear({ type: 'turn.started', sid: 'd' }, K({ sid: 'd' })); await p.hear({ type: 'session.ended', sid: 'd', reason: 'crashed' }, K({ sid: 'd', waiting: { reason: 'restart', until: 9 } }));   // (keep going picks it up)
  await p.pass(SETTLE_MS + CHECK_MS);
  assert.deepEqual(p.sent, [{ kind: 'kode.done', where: 'p-vs-np', ok: false }]);
  await p.hear({ type: 'notice', code: 'slept', sid: 'a', from: T0 - 7200e3, to: T0 - 60e3 }, S());
  await p.hear({ type: 'notice', code: 'slept', sid: 'b', from: T0 - 7200e3, to: T0 - 60e3 }, S());   // (said in each conversation: one sleep)
  await p.hear({ type: 'notice', code: 'slept', sid: 'a' }, S()); await p.hear({ type: 'notice', code: 'other', from: 1, to: 2 }, S());
  assert.deepEqual(p.sent.slice(1), [{ kind: 'kode.slept', from: T0 - 7200e3, to: T0 - 60e3 }, { kind: 'kode.slept' }]);
});
await ok('what is played back says only whether a coder waits now; never the hands; a telling the site did not take is tried again', async () => {
  const p = page({ hidden: true });
  await p.hear({ type: 'turn.ended', sid: 'a', status: 'success' }, S(), { late: true });
  await p.hear({ type: 'keep.changed' }, K({ paused: 'errors' }), { late: true });
  await p.hear({ type: 'turn.ended', sid: 'h', status: 'success' }, S({ hands: true }));
  await p.hear({ type: 'permission.request', sid: 'h' }, S({ waiting: true, hands: true }));
  await p.pass(ASK_MS * 2); assert.deepEqual(p.sent, []);
  // a card that was open when the page was loaded waits all the same; one answered in what was played back does not
  await p.hear({ type: 'permission.request', sid: 'a' }, S({ waiting: true }), { late: true });
  await p.hear({ type: 'permission.request', sid: 'b' }, S({ waiting: true, where: 'other' }), { late: true });
  await p.hear({ type: 'permission.resolved', sid: 'b' }, S({ where: 'other' }), { late: true });
  await p.pass(ASK_MS + CHECK_MS); assert.deepEqual(p.sent, [ASK]);
  // the site does not take it (it is restarting): asked again at the next look, until it does; given up after a few
  const q = page({ hidden: true }); q.ok = false;
  await q.hear({ type: 'permission.request', sid: 'a' }, S({ waiting: true })); await q.pass(ASK_MS + CHECK_MS);
  assert.equal(q.sent.length, 2); q.ok = true; await q.pass(CHECK_MS); assert.equal(q.sent.length, 3);
  await q.pass(ASK_MS * 5); assert.equal(q.sent.length, 3, 'told again after the site had kept it');
  const r = page({ hidden: true }); r.ok = false;
  await r.hear({ type: 'permission.request', sid: 'a' }, S({ waiting: true })); await r.pass(ASK_MS * 10);
  assert.equal(r.sent.length, TRIES);
  const z = page({ hidden: true }); z.away = createAway({ now: z.now, hidden: () => true, post: () => { throw new Error('no site'); }, later: () => 0, never: () => {} });
  await z.hear({ type: 'turn.ended', sid: 'a', status: 'success' }, S());   // (a telling that throws is not an error of the page's)
});
await ok('away is asked of every tab of kode, and a line of their own is a touch', async () => {
  const kept = new Map(), store = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)) };
  // this tab is hidden, and they are at kode in another: nothing is told while that one is touched
  const p = page({ hidden: true, shared: sharedTouch(store) });
  await p.pass(30_000); kept.set(TOUCH_KEY, String(p.now()));
  await p.hear({ type: 'turn.ended', sid: 'a', status: 'success' }, S());
  await p.pass(IDLE_MS - 30_000); assert.deepEqual(p.sent, []);
  await p.pass(30_000 + CHECK_MS); assert.deepEqual(p.sent, [{ kind: 'kode.done', where: 'p-vs-np' }], 'the other tab was left too');
  // a touch here is kept for the others, not at every move of the pointer
  const q = page({ shared: sharedTouch(store) });
  await q.pass(20_000); q.touch(); const first = kept.get(TOUCH_KEY); await q.pass(3000); q.touch();
  assert.equal(kept.get(TOUCH_KEY), first); assert.equal(Number(first), q.now() - 3000);
  assert.equal(sharedTouch({ getItem() { throw new Error('none'); }, setItem() { throw new Error('none'); } }).get(), 0);
  // hands-free: nothing is touched, and each line they say is their being there
  const r = page();
  await r.pass(IDLE_MS * 2);
  await r.hear({ type: 'message.user', sid: 'a', text: 'go on', auto: 'keep' }, S());   // (keep going's own line is not theirs)
  await r.hear({ type: 'turn.ended', sid: 'a', status: 'success' }, S()); await r.pass(SETTLE_MS + CHECK_MS);
  assert.equal(r.sent.length, 1);
  await r.hear({ type: 'message.user', sid: 'a', text: 'and then?' }, S()); await r.hear({ type: 'turn.started', sid: 'a' }, S());
  await r.hear({ type: 'turn.ended', sid: 'a', status: 'success' }, S()); await r.pass(30_000);
  await r.hear({ type: 'message.user', sid: 'a', text: 'good' }, S()); await r.pass(IDLE_MS * 2);
  assert.equal(r.sent.length, 1, 'a turn of the conversation they were having aloud was told');
});

await ok('kode tells nothing until its person turns it on, in the browser kode runs in', () => {
  const kept = new Map(), store = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  assert.equal(kodeTells(store), false);
  assert.equal(setKodeTells(true, store), true); assert.equal(kept.get(KODE_TELLS), 'on'); assert.equal(kodeTells(store), true);
  assert.equal(setKodeTells(false, store), true); assert.equal(kept.has(KODE_TELLS), false); assert.equal(kodeTells(store), false);
  kept.set(KODE_TELLS, 'yes'); assert.equal(kodeTells(store), false, 'only its own word turns it on');
  const broken = { getItem() { throw new Error('no storage'); }, setItem() { throw new Error('no storage'); } };
  assert.equal(kodeTells(broken), false); assert.equal(setKodeTells(true, broken), false); assert.equal(kodeTells(null), false);
  // kode's page asks it before every one, and sends through the one road; the engine has no part in it
  const view = read('src/code/code-view.js');
  assert.match(view, /const away = createAway\(\{ post: \(kind, facts\) => \(kodeTells\(\) && link\?\.notice \? link\.notice\(kind, facts\) : true\), shared: sharedTouch\(\) \}\);/);
  assert.equal(view.split('link.notice(').length - 1, 1); assert.match(view, /\n    tellAway\(e, late\);\n/);
  // each conversation's own state goes to it: its cards, its folder, whether its work goes on by itself
  const heard = view.slice(view.indexOf('function tellAway(e, late)'), view.indexOf('// (anything they do on the page says they are here'));
  for (const w of ['waiting: !!of && of.waiting > 0,', 'hands: !!of?.hands,', 'keep: S.keep,', 'wake: ends ? S.wake.get(e.sid) || null : null,']) assert.ok(heard.includes(w), 'tellAway does not pass: ' + w);
  // seen means opened or touched: the page's own look, once a minute or after kode posted, marks nothing
  const bell = read('src/notices.js');
  assert.match(bell, /async open\(g\) \{ grid = g; draw\(\); await refresh\(true\); \}/); assert.match(bell, /const look = \(\) => \(grid \? refresh\(false\) : ask\(null\)\);/);
  assert.equal(bell.split("do: 'seen'").length - 1, 1, 'one place says they were seen'); assert.match(bell, /if \(mark\) await seenNow\(\);/);
  assert.match(bell, /if \(marking \|\| !grid \|\| !unread \|\| !list\.length \|\| document\.visibilityState === 'hidden'\) return;/);
  // the switch is the account's yes: it leaves the browser with the account
  assert.match(read('src/brain.js'), /'y3k\.notices\.kode', 'y3k\.notices\.coder', 'y3k\.kode\.touched',/);
  assert.match(read('.gitignore'), /^\.notices\.json$/m);
  const main = read('src/main.js'), at = main.indexOf('async notice(kind, facts = {})'), road = main.slice(at, main.indexOf('async list(', at));
  assert.ok(at > 0 && /body: JSON\.stringify\(\{ \.\.\.facts, as: account\.id, do: 'add', kind \}\)/.test(road), 'the page names its account, its kind and nothing over the facts');
  for (const f of ['engine.mjs', 'orb.mjs', 'keep.mjs', 'awake.mjs']) assert.ok(!/api\/notices/.test(read('y3k-code/' + f)), f + ' tells the site');
  // the switch says what it sends, and the terms say the same
  const page = read('src/notices.js'), terms = /<li id="terms-notices">.*?<\/li>/s.exec(read('legal.html'))?.[0] || '';
  assert.match(page, /terms\.href = '\/legal\.html#terms-notices'/); assert.match(page, /input\.checked = on\(\);/);
  assert.match(page, /aSwitch\(\{ id: 'nt-kode-on', name: 'Let kode on this computer tell you here', on: kodeTells, set: setKodeTells,/);
  assert.match(page, /aSwitch\(\{ id: 'nt-coder-on', name: 'Let the coder write to you here', on: coderTells, set: setCoderTells,/);
  assert.match(page, /a few a day, with the folder\\'s name, and nothing else of the conversation\./, 'the second switch does not say the folder\'s name goes with the line');
  for (const w of ['Let the coder write to you here', 'is separate and off until you turn it on too', 'up to 280 characters, at most twenty a day', 'with the name of the folder and kept with your notifications', 'a key, a password or a place on your disk is refused']) assert.ok(terms.includes(w), 'the terms do not say of the coder\'s line: ' + w);
  for (const w of ['kode sends nothing there until you turn on', 'the same switch turns it off', 'It never sends a word of a conversation', 'with the name of the folder and the time', 'gone with your account']) assert.ok(terms.includes(w), 'the terms do not say: ' + w);
});

// --- the door, as it is written ----------------------------------------------------------------------------------------
await ok('the door is its person\'s alone, says whose page asked, and lets a page add only as a page', () => {
  const s = read('server.mjs'), at = s.indexOf("reqPath === '/api/notices'"), r = s.slice(at, s.indexOf("reqPath === '/api/hours'", at));
  assert.ok(at > 0 && r.length < 6000);
  const o = ['sessionUser(req)', "return json(401, { error: 'sign in' })", 'forAnother(req, body?.as)', 'body?.as == null', "'Cache-Control': 'private, no-store'", 'notices.list(user.id)'].map((x) => r.indexOf(x));
  assert.ok(o.every((n, i) => n > 0 && (!i || n > o[i - 1])), 'the door\'s order: ' + o);
  assert.match(r, /notices\.add\(user\.id, body\.kind, \{ \.\.\.body, where: folder\(body\.where\) \}, \{ page: true \}\)/);
  assert.match(r, /const folder = \(v\) => \(typeof v === 'string' && !\/\[\\\\\/\]\/\.test\(v\) && !looksSecret\(v\) \? v : undefined\);/);
  assert.ok(!/readJsonBody\([^)]*\)\.catch/.test(r), 'a body it cannot read is answered with the pages\' word to reload');
  assert.match(r, /typeof body\.upTo === 'number' \? body\.upTo : NaN/); assert.match(r, /typeof body\.id === 'string' \? body\.id : ''/);
  assert.equal(r.split('notices.add(').length - 1, 1);
  assert.ok(!/presence|handle/.test(r.replace(/\/\/.*$/gm, '')), 'the door takes nobody\'s name from the page');
  // the one kind with words is added by the site, for the presence's owner, from the line it already keeps
  assert.match(s, /if \(out\.tell && \(away \|\| aloneExtra\)\) noteWord\(presence\);/);
  assert.match(s, /function noteWord\(presence\) \{\n  const kept = left\.waiting\(presence\.id\);\n  if \(kept && Date\.now\(\) - kept\.t < 10_000\) notices\.add\(presence\.ownerUid, 'word', \{ text: kept\.text, name: presence\.name, foreign: kept\.foreign === true \}\);\n\}/);
  assert.equal(s.split("notices.add(").length - 1, 2, 'two roads in: a page\'s own, and the site\'s for a word');
  assert.match(s, /forgetNotices\(uid\);/);
  assert.match(read('hull.mjs'), /'\.notices\.json'/);
  // the coder's own line: only where kode is open to them, vetted, then kept through its own way in, its folder a name
  const t = ['body.do === \'tell\'', 'if (!codeOpenTo(user)) return jsonNS(404', 'const c = checkTell(body.text);', 'if (c.error) return jsonNS(400', 'notices.tell(user.id, c.text, folder(body.where))'].map((x) => r.indexOf(x));
  assert.ok(t.every((n, i) => n > 0 && (!i || n > t[i - 1])), 'the coder\'s door, in order: ' + t);
  // the page asks its person's switch, then vets the line itself, and only then sends it: a key never leaves to be refused
  const link = read('src/main.js'), la = link.indexOf('async tell(text, where = \'\')'), lr = link.slice(la, link.indexOf('tellOn:', la));
  const lo = ['if (!account) return', 'if (!coderTells()) return { ok: false, why: \'off\' }', 'const line = tellable(text);', 'if (line.why) return { ok: false, why: line.why };', 'fetch(\'/api/notices\'', 'body: JSON.stringify({ as: account.id, do: \'tell\', text: line.text, where })'].map((x) => lr.indexOf(x));
  assert.ok(la > 0 && lo.every((n, i) => n > 0 && (!i || n > lo[i - 1])), 'the page\'s road for the coder\'s line, in order: ' + lo);
  // the words are fetched when a line is sent, not at the front door; the switch is read there by the same key
  assert.ok(!/^import [^\n]*notice-words\.mjs/m.test(link) && lr.includes("await import('./notice-words.mjs')"), 'not loaded up front');
  assert.ok(link.includes(`localStorage.getItem('${CODER_TELLS}') === 'on'`), 'the same key');
  // a page that has not been given that yes lets another of theirs answer first
  assert.match(read('src/code/code-view.js'), /if \(e\.op === 'tell' && link\.tellOn && !link\.tellOn\(\)\) await new Promise\(\(r\) => setTimeout\(r, 1500\)\);\n    const c = await cmd\(\{ cmd: 'self\.claim'/);
  assert.match(read('my-copy.mjs'), /'\.notices\.json': \['notifications', \(d, me\) => own\(d, me\.uid\)\]/);
});

rmSync(DIR, { recursive: true, force: true });
console.log(`\n${passed} checks passed.`);
