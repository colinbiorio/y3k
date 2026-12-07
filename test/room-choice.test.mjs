// THE ROOM'S MODEL, CHOSEN FROM THE ORB SCREEN (src/room-choice.js, src/model-picker.js). Run:
// node test/room-choice.test.mjs
//
// Colin, 6 Dec 2026: "add a model dropdown from the orb screen, also making sure that the model name at the top is
// accurate (it says fable now, but i'm using opus 5.5)". A press on the name under the wordmark opens the room's
// models in a row under it, the same two clicks as kode's picker (one module, model-picker.js); a drag only turns the
// metal; the keys and a screen reader reach it too; and it is offered only while your own Claude Code thinks here.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDom } from './fakes/mini-dom.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

// the stand-in page: a window whose listeners are kept by type (capture ones first, as a browser runs them), and the
// document's, so a press reaches the window, the document (glass-select.js closes a list on a press outside it), then
// the element pressed
const document = installDom();
const docOn = {};
document.addEventListener = (t, fn) => { (docOn[t] ||= []).push(fn); };
document.removeEventListener = (t, fn) => { docOn[t] = (docOn[t] || []).filter((f) => f !== fn); };
const winOn = {};
const win = {
  innerWidth: 1200, innerHeight: 800,
  addEventListener: (t, fn) => { (winOn[t] ||= []).push(fn); },
  removeEventListener: (t, fn) => { winOn[t] = (winOn[t] || []).filter((f) => f !== fn); },
};
globalThis.window = win;   // glass-select.js places its list against the window
// (a pick fires the select's own 'change', as a browser's does; the stand-in has no dispatchEvent of its own)
const elProto = Object.getPrototypeOf(document.createElement('select'));
elProto.dispatchEvent = function (e) { this.dispatch(e.type); return true; };
// …and a value set from code goes through the select's own setter, as in a browser (glass-select.js redraws its button)
globalThis.HTMLSelectElement = function HTMLSelectElement() {};
Object.defineProperty(globalThis.HTMLSelectElement.prototype, 'value', Object.getOwnPropertyDescriptor(elProto, 'value'));
const fire = (list, ev) => { for (const fn of [...(list || [])]) fn(ev); };
const ev = (type, target, extra = {}) => ({ type, target, clientX: 100, clientY: 50, detail: 1, preventDefault() { this.prevented = true; }, stopPropagation() {}, ...extra });
// a press where the pointer goes down and comes up `moved` px away (more than a few px is a turn), then its click
function pressOn(el, moved = 0) {
  const down = ev('pointerdown', el);
  fire(winOn.pointerdown, down); fire(docOn.pointerdown, down); el.dispatch('pointerdown', down);
  if (moved) fire(winOn.pointermove, ev('pointermove', el, { clientX: 100 + moved, clientY: 50 }));
  fire(winOn.pointerup, ev('pointerup', el));
  // the click lands on the element (the spin holds the pointer) and rises through its parents, as a browser's does
  for (let n = el; n; n = n.parentNode) n.dispatch?.('click', { target: el, detail: 1 });
}
// a key, at the focused element and then up through its parents until a listener stops it, as a browser delivers it
const key = (el, k) => {
  let stopped = false;
  const e = ev('keydown', el, { key: k, stopPropagation() { stopped = true; } });
  for (let n = el; n && !stopped; n = n.parentNode) for (const fn of [...(n.listeners?.keydown || [])]) fn({ ...e, currentTarget: n });
  return e;
};

const { wireRoomChoice, MARK_HINT } = await import('../src/room-choice.js');
const { TURNED } = await import('../src/download-glyph.js');

// what Claude Code offered on Colin's plan (kode's picker test uses the same, 12 Nov shape)
const OFFERED = [
  { id: 'default', label: 'Default (recommended)', description: 'Fable 5.1', resolved: 'claude-fable-5-1' },
  { id: 'opus', label: 'Opus 5.5', description: 'For complex work and everyday tasks', resolved: 'claude-opus-5-5' },
  { id: 'claude-fable-5-2', label: 'Fable 5.2', description: 'For your toughest challenges', resolved: 'claude-fable-5-2' },
  { id: 'sonnet', label: 'Sonnet 5.5', description: 'Most efficient for simpler tasks', resolved: 'claude-sonnet-5-5' },
  { id: 'haiku', label: 'Haiku 5.5', description: 'Fastest for quick answers', resolved: 'claude-haiku-5-5' },
  { id: 'claude-opus-4-8', label: 'Opus 4.8', description: 'Best for everyday, complex tasks', resolved: 'claude-opus-4-8' },
];

function rig({ room = 'claude-opus-4-8' } = {}) {
  document.body.textContent = '';
  const mark = document.createElement('div');
  mark.id = 'home-model';
  mark.setAttribute('role', 'img');
  const name = document.createElement('span');
  name.className = 'home-model-name mercury';
  mark.appendChild(name);
  const row = document.createElement('div');
  row.id = 'home-choice';
  row.hidden = true;
  const elsewhere = document.createElement('div');   // the orb, say
  document.body.append(mark, row, elsewhere);
  const state = { room, asked: 0, chosen: [] };
  const choice = wireRoomChoice({ mark, row, win, doc: document,
    current: () => state.room,
    options: async () => { state.asked += 1; return OFFERED; },
    choose: (m) => { state.chosen.push(m); state.room = m; } });
  return { mark, name, row, elsewhere, choice, state };
}
const pop = () => document.querySelector('div.gs-pop');
const rows = () => document.querySelectorAll('div.gs-pop div.gs-opt').map((r) => r.querySelector('span.gs-label')?.textContent || r.textContent);
const row = (t) => document.querySelectorAll('div.gs-pop div.gs-opt').find((r) => (r.querySelector('span.gs-label')?.textContent || r.textContent) === t);

console.log('the room\'s model, from the orb screen:');

await ok('offered only while your own Claude Code thinks here: then the name is a button, to the keys and a screen reader', async () => {
  const r = rig();
  pressOn(r.name);
  await settle();
  assert.ok(r.row.hidden && !pop(), 'a name that thinks on a key, or on nothing, opened a list');
  assert.equal(r.mark.getAttribute('role'), 'img');
  r.choice.available(true);
  assert.equal(r.mark.getAttribute('role'), 'button');
  assert.equal(r.mark.getAttribute('tabindex'), '0', 'the keys cannot reach it');
  assert.equal(r.mark.getAttribute('aria-haspopup'), 'listbox');
  assert.equal(r.mark.getAttribute('aria-controls'), 'home-choice');
  assert.equal(r.mark.getAttribute('aria-expanded'), 'false');
  assert.equal(r.mark.getAttribute('title'), MARK_HINT);
  assert.ok(r.mark.classList.contains('choosable'));
  await settle();
  assert.equal(r.state.asked, 1, 'the models are not asked for ahead of the press');
  r.choice.available(false);
  for (const a of ['tabindex', 'aria-haspopup', 'aria-controls', 'aria-expanded', 'title']) assert.equal(r.mark.getAttribute(a), null, a);
  assert.equal(r.mark.getAttribute('role'), 'img');
});

await ok('a press opens the short list under the name, kode\'s first click; a second the whole list; a third closes it', async () => {
  const r = rig();
  r.choice.available(true);
  await settle();
  pressOn(r.name);
  await settle();
  assert.ok(!r.row.hidden, 'the row did not open');
  assert.equal(r.mark.getAttribute('aria-expanded'), 'true');
  const btn = r.row.querySelector('button.gs-btn');
  assert.equal(btn.getAttribute('aria-label'), 'Model, Opus 4.8', 'the dropdown does not say the room\'s model');
  // the same rows kode's picker shows on its first click for the same models (test/code-client.test.mjs, the picker)
  assert.deepEqual(rows(), ['Fable 5.2', 'Opus 5.5', 'Opus 4.8', 'Sonnet 5.5', 'Haiku 5.5', 'More models']);
  assert.deepEqual(document.querySelectorAll('div.gs-pop div.gs-opt.on').map((x) => x.querySelector('span.gs-label').textContent), ['Opus 4.8']);
  assert.match(row('Fable 5.2').textContent, /For your toughest challenges/, 'each row carries its line');
  pressOn(r.name);
  await settle();
  assert.deepEqual(document.querySelectorAll('div.gs-pop div.gs-group').map((g) => g.getAttribute('aria-label')), ['Fable', 'Opus', 'Sonnet', 'Haiku'], 'the second press is not the whole list');
  assert.equal(rows().at(-1), 'Another model…');
  pressOn(r.name);
  await settle();
  assert.ok(!pop() && r.row.hidden, 'the third press left it open');
  assert.equal(r.mark.getAttribute('aria-expanded'), 'false');
});

await ok('a drag only turns the metal: nothing opens, and the next press still does', async () => {
  const r = rig();
  r.choice.available(true);
  pressOn(r.name, TURNED + 30);
  await settle();
  assert.ok(r.row.hidden && !pop(), 'a turn opened the list');
  pressOn(r.name, 3);   // a hand's shake is still a press
  await settle();
  assert.ok(!r.row.hidden && pop());
  r.choice.close();
});

await ok('a pick is the room\'s, by the name Claude Code offered for it; the row stays for the next choice, and a press elsewhere puts it away', async () => {
  const r = rig();
  r.choice.available(true);
  pressOn(r.name);
  await settle();
  row('Opus 5.5').click();
  await settle();
  assert.deepEqual(r.state.chosen, ['opus'], 'the family\'s newest is set by the name the plan offered for it');
  assert.ok(!pop() && !r.row.hidden, 'a pick closed the row as well as the list');
  assert.equal(r.row.querySelector('button.gs-btn').getAttribute('aria-label'), 'Model, Opus 5.5');
  // the same one again: nothing is set
  r.row.querySelector('button.gs-btn').click();
  row('Opus 5.5').click();
  await settle();
  assert.equal(r.state.chosen.length, 1, 'the model it is on was set again');
  // "More models", then an older one
  r.row.querySelector('button.gs-btn').click();
  row('More models').click();
  row('Fable 5.1').click();
  await settle();
  assert.deepEqual(r.state.chosen, ['opus', 'default'], 'Fable 5.1 is what this plan\'s default stands for, and the name it offered for it');
  pressOn(r.elsewhere);
  assert.ok(r.row.hidden, 'a press on the orb left the row up');
});

await ok('the keys: Enter or Space on the name opens it, Escape closes the list and then the row, back to the name', async () => {
  const r = rig();
  r.choice.available(true);
  r.mark.focus();
  key(r.mark, 'Enter');
  await settle();
  assert.ok(!r.row.hidden && pop(), 'Enter did not open it');
  const btn = r.row.querySelector('button.gs-btn');
  assert.equal(document.activeElement, btn, 'the list has the keys');
  key(btn, 'Escape');
  assert.ok(!pop() && !r.row.hidden, 'the first Escape is the list\'s');
  key(btn, 'Escape');
  assert.ok(r.row.hidden, 'the second Escape left the row up');
  assert.equal(document.activeElement, r.mark, 'focus was lost, not given back to the name');
  key(r.mark, ' ');
  await settle();
  assert.ok(!r.row.hidden && pop(), 'Space did not open it');
  r.choice.close();
  // a screen reader's click has no press: it opens as a press does
  r.mark.dispatch('click', { target: r.mark, detail: 0 });
  await settle();
  assert.ok(!r.row.hidden && pop());
  r.choice.close();
});

await ok('no longer offered (the room thinks on a key now, or nothing): the open row goes away', async () => {
  const r = rig();
  r.choice.available(true);
  pressOn(r.name);
  await settle();
  r.choice.available(false);
  assert.ok(r.row.hidden && !pop());
});

await ok('the page: the row is under the name, hidden until asked, in the house glass, hiding where the name hides; main.js offers it with the room\'s model', () => {
  const html = read('index.html');
  assert.match(html, /<div id="home-model" class="home-model" role="img" hidden>[\s\S]*?<\/div>\n[\s\S]*?<div id="home-choice" class="home-choice" role="group" aria-label="How your presence thinks" hidden><\/div>/);
  const css = read('styles.css');
  assert.ok(css.includes('body:not(.in-home) .home-choice, body.panel-open .home-choice, body.gated .home-choice { opacity: 0; pointer-events: none; }'));
  assert.match(css, /\.home-choice \{ position: fixed; left: 50%; translate: -50% 0;/, 'centred by transform, which its entrance animates');
  assert.match(css, /animation: cx-in 0\.14s ease-out backwards;/, 'an entrance kept after it ends holds the row visible over a panel');
  assert.match(css, /\.home-model\.choosable:focus-visible \{/);
  const { BY_POINTER } = { BY_POINTER: read('src/inert-hidden.js').match(/export const BY_POINTER = \[([^\]]*)\]/)[1] };
  assert.ok(BY_POINTER.includes("'home-model'") && BY_POINTER.includes("'home-choice'"), 'the name and its row take the keys while hidden');
  const main = read('src/main.js');
  assert.match(main, /const roomChoice = wireRoomChoice\(\{\n  mark: \$\('home-model'\), row: \$\('home-choice'\),\n  current: \(\) => roomPick\('claude'\),/);
  assert.match(main, /choose: \(m\) => setRoomModel\('claude', m\),/);
  assert.match(main, /roomChoice\?\.available\(!!own\);/, 'offered where the name is not your own Claude Code\'s');
  // one picker: kode's and this one are the same module
  assert.match(read('src/room-choice.js'), /import \{ modelPicker \} from '\.\/model-picker\.js';/);
  assert.match(read('src/code/code-view.js'), /const \{ wrap \} = modelPicker\(sel, \{/);
});

delete globalThis.window; delete globalThis.HTMLSelectElement;
console.log(`\n${passed} checks passed.`);
