// THE CONVERSATION IS STILL THERE after a reload (src/thread.mjs), and only for whom it was.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } };
const { THREAD_KEY, KEEP, LINE_MAX, LASTS, keepThread, keptThread, whole } = await import('../src/thread.mjs');
const brain = await import('../src/brain.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const T = 1.8e12, u = (content, t = T, x = {}) => ({ role: 'user', content, t, ...x }), a = (content, t = T, x = {}) => ({ role: 'assistant', content, t, ...x });

ok('what was said comes back as it was, with when, unasked, and whose words were in it', () => {
  const l = [u('hi', T - 5), a('[calm] hello', T - 4), u('read this', T - 3, { stranger: true }), a('[calm] done', T - 2, { stranger: true, spoken: 'done', page: 'x' })];
  keepThread(localStorage, 'a:o', l, T);
  assert.deepEqual(keptThread(localStorage, 'a:o', T), [l[0], l[1], l[2], a('[calm] done', T - 2, { stranger: true, spoken: 'done' })]);
});
ok('nobody else\'s, not an old one, and nothing that is not what was written', () => {
  assert.deepEqual(keptThread(localStorage, 'b:o', T), []); assert.deepEqual(keptThread(localStorage, '', T), []); assert.deepEqual(keptThread(localStorage, null, T), []);
  assert.deepEqual(keptThread(localStorage, 'a:o', T + LASTS + 1), []);
  for (const bad of ['', '{', '[]', 'null', '{"whose":"a:o"}', '{"whose":"a:o","l":[1,null,{"role":"system","content":"x","t":1},{"role":"user","content":5,"t":1}]}']) { store.set(THREAD_KEY, bad); assert.deepEqual(keptThread(localStorage, 'a:o', T), [], bad); }
});
ok('whole exchanges only, the newest, and no line without end', () => {
  assert.deepEqual(whole([a('x'), u('q'), a('y'), u('unanswered')]).map((m) => m.content), ['q', 'y']);
  const many = Array.from({ length: 80 }, (_, i) => (i % 2 ? a('[calm] ' + i) : u('' + i)));
  keepThread(localStorage, 'a:o', many, T); assert.equal(keptThread(localStorage, 'a:o', T).length, KEEP);
  keepThread(localStorage, 'a:o', [u('z'.repeat(LINE_MAX * 3)), a('ok')], T); assert.equal(keptThread(localStorage, 'a:o', T)[0].content.length, LINE_MAX + 1);
});
ok('storage that refuses is a page that forgets, not one that breaks', () => {
  const no = { setItem() { throw new Error('full'); }, getItem() { throw new Error('denied'); } };
  keepThread(no, 'a:o', [u('x'), a('y')]); assert.deepEqual(keptThread(no, 'a:o'), []);
});
ok('brain.js: said at home, there after a reload; the marks still guard; a room keeps nothing', () => {
  store.clear();
  assert.deepEqual(brain.openThread('a:o'), []);
  brain.noteSpoken('I was thinking of the sea.', { foreign: true });
  assert.ok(brain.strangerInWindow());
  brain.resetHistory();                                       // into someone's room
  brain.noteSpoken('said in a room'); assert.ok(!store.get(THREAD_KEY).includes('said in a room'));
  assert.deepEqual(brain.openThread('a:o'), [{ who: 'y3k', text: 'I was thinking of the sea.' }]);   // home, or a new page: the cue is not shown
  assert.ok(brain.strangerInWindow(), 'a reload washes off that someone else\'s words were in it');
  assert.deepEqual(brain.openThread('b:o'), [], 'another account here is shown it');
  brain.openThread('a:o'); brain.newThread(); assert.deepEqual(brain.openThread('a:o'), []);
});
ok('it goes with the account, and the privacy page says it is kept', () => {
  brain.openThread('a:o'); brain.noteSpoken('hello'); assert.ok(store.has(THREAD_KEY));
  brain.forgetAccount(); assert.ok(!store.has(THREAD_KEY));
  assert.match(readFileSync(new URL('../legal.html', import.meta.url), 'utf8'), /The last few lines of\s+a conversation are kept in your own browser/);
});
ok('coming home picks it up, before anything can be said', () => {
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), h = m.slice(m.indexOf('\nfunction homeContext('), m.indexOf('\nfunction homeContext(') + 1500);
  assert.match(h, /resetHistory\(\); history\.clear\(\);[\s\S]{0,140}openThread\(myPresence \? `\$\{account\?\.id \|\| ''\}:\$\{myPresence\.handle\}` : 'guest'\)/);
});
console.log(`\n${n} checks passed.`);
