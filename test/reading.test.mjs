// THE READING WINDOW COMES BACK (6 Dec 2026). Colin: "komputer seems to be
// degraded ... it wasn't opening a browsing window anymore". A mind window
// closed with its close light was display:none for the rest of the visit, so
// every page opened after that went to a window nobody could see. Showing a
// window now undoes the closing of it: a new page opens the reading window
// again, and the other mind windows open again when their gate does.
// Run: node test/reading.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDom } from './fakes/mini-dom.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

// a page's worth of DOM: the mini DOM, found by id, and a window that only listens
const document = installDom();
const byId = (n, id) => { for (const c of n.childNodes || []) { if (c.nodeType === 1 && c.id === id) return c; const f = byId(c, id); if (f) return f; } return null; };
document.getElementById = (id) => byId(document.body, id);
globalThis.window ||= { addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; } };
const make = (id, parent = document.body) => { const e = document.createElement('div'); e.id = id; parent.appendChild(e); return e; };
const readerWin = make('reader');
readerWin.className = 'mind-win';
for (const id of ['reader-title', 'reader-url', 'reader-text', 'reader-clips', 'reader-gaze']) make(id, readerWin);
const view = make('reader-view', readerWin);
make('reader-frame', view);

const { unshut, gatesOpened } = await import('../src/windows.js');
const { createReader } = await import('../src/reader.js');

console.log('a closed window opens again:');

await ok('showing a window undoes its close light, and a minimized one comes back at the height it had', () => {
  const w = make('w1');
  w.className = 'mind-win shut';
  unshut(w);
  assert.ok(!w.classList.contains('shut'));
  w.classList.add('min');
  w._tall = '320px'; w.style.height = '';
  unshut(w);
  assert.ok(!w.classList.contains('min'), 'it came back minimized');
  assert.equal(w.style.height, '320px', 'it came back as a title bar');
  assert.equal(w._tall, undefined);
  unshut(null);   // nothing to show is nothing to do
});

await ok('each gate opens its own window, and only when it opens', () => {
  assert.deepEqual(gatesOpened('in-home', 'in-home alive').sort(), ['win-memory', 'win-monologue']);
  assert.deepEqual(gatesOpened('in-home', 'in-home alive dancing'), [], 'a dance has no workspace');
  assert.deepEqual(gatesOpened('alive dancing', 'alive').sort(), ['win-memory', 'win-monologue'], 'a dance turned to thought');
  assert.deepEqual(gatesOpened('viewing', 'viewing awake-mirror').sort(), ['win-memory', 'win-monologue']);
  assert.deepEqual(gatesOpened('alive', 'alive reading'), ['reader']);
  assert.deepEqual(gatesOpened('alive', 'alive feed-open'), ['win-feed']);
  assert.deepEqual(gatesOpened('alive', 'alive work-open'), ['win-work']);
  assert.deepEqual(gatesOpened('alive reading', 'alive reading feed-open'), ['win-feed'], 'a gate already open holds its close');
  assert.deepEqual(gatesOpened('alive reading', 'alive'), [], 'a gate closing opens nothing');
  assert.deepEqual(gatesOpened('', ''), []);
});

await ok('the window manager hears every gate on the body, and the gates are the stylesheet\'s', () => {
  const w = read('src/windows.js');
  const watch = w.slice(w.indexOf('// A GATE THAT OPENS SHOWS ITS WINDOW AGAIN'), w.indexOf('// A MEMORY, OPENED FROM THE ORB.'));
  assert.match(watch, /new MutationObserver\(/);
  assert.match(watch, /for \(const id of gatesOpened\(was, now\)\) unshut\(\$\(id\)\);/);
  assert.match(watch, /observe\(document\.body, \{ attributes: true, attributeFilter: \['class'\] \}\)/);
  // the memory window's own opening uses the same unshut
  assert.match(w, /if \(el\) \{ unshut\(el\); raise\(el\); \}/);
  const css = read('styles.css');
  for (const rule of ['body.alive:not(.dancing) #win-monologue', 'body.awake-mirror #win-monologue', 'body.reading #reader { display: flex; }',
    'body.feed-open #win-feed { display: flex; }', 'body.work-open #win-work { display: flex; }', '.mind-win.shut { display: none !important; }']) {
    assert.ok(css.includes(rule), 'styles.css no longer has: ' + rule);
  }
});

await ok('a new page opens the reading window again; the same page read further down leaves a close standing', () => {
  const reader = createReader({ renderSrc: (u) => `/api/fetch/render?url=${encodeURIComponent(u)}` });
  readerWin.classList.add('shut', 'min');
  reader.showPage({ url: 'https://example.com/a', title: 'A', text: 'one', total: 30000 });
  assert.ok(!readerWin.classList.contains('shut') && !readerWin.classList.contains('min'), 'a new page went to a closed window');
  readerWin.classList.add('shut');   // closed on that page
  reader.showPage({ url: 'https://example.com/a', title: 'A', text: 'two', total: 30000, offset: 20000 });
  assert.ok(readerWin.classList.contains('shut'), 'reading on down the page it was closed on opened it again');
  reader.showPage({ url: 'https://example.com/b', title: 'B', text: 'three' });
  assert.ok(!readerWin.classList.contains('shut'), 'the next page stayed in a closed window');
  readerWin.classList.add('shut');
  reader.clear();   // the room put the page away (leaving, a viewer's stream ending)
  reader.showPage({ url: 'https://example.com/b', title: 'B', text: 'three' });
  assert.ok(!readerWin.classList.contains('shut'), 'the same page, opened afresh, stayed closed');
});

console.log(`\n${passed} passed`);
