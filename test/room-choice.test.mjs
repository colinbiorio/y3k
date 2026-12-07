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
// what watches the body's class (room-choice.js puts its row away when the home goes): told by bodyChanged()
const watching = [];
const win = {
  innerWidth: 1200, innerHeight: 800,
  addEventListener: (t, fn) => { (winOn[t] ||= []).push(fn); },
  removeEventListener: (t, fn) => { winOn[t] = (winOn[t] || []).filter((f) => f !== fn); },
  MutationObserver: class { constructor(fn) { this.fn = fn; } observe(target, o) { watching.push({ target, o, fn: this.fn }); } disconnect() {} },
};
const bodyChanged = () => { for (const w of watching) if (w.target === document.body && w.o?.attributeFilter?.includes('class')) w.fn([{ type: 'attributes', attributeName: 'class' }]); };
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

const { wireRoomChoice, MARK_HINT, EFFORT_CHOICES, LEVELS, levelsOf, shownLevel, ultraNote, ultraTitle } = await import('../src/room-choice.js');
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

//   ultra    how ultracode's sheet is asked: a stand-in answering `sheet` by default (the real one: the test below)
//   offered  the models the list offers (with the levels Claude Code listed for each, or none)
//   hold     a promise the models wait on before they come (a y3kode just woken, a slow catalog)
function rig({ room = 'claude-opus-4-8', effort = '', sheet = 'once', ultra = null, offered = OFFERED, hold = null } = {}) {
  document.body.textContent = '';
  document.body.className = 'in-home';   // the home, where the name is (main.js; styles.css hides it anywhere else)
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
  const state = { room, asked: 0, chosen: [], effort, efforts: [], sheets: 0, sheet };
  const choice = wireRoomChoice({ mark, row, win, doc: document,
    current: () => state.room,
    options: async () => { state.asked += 1; if (hold) await hold; return offered; },
    choose: (m) => { state.chosen.push(m); state.room = m; },
    effort: { current: () => state.effort, choose: (p) => { state.efforts.push(p); state.effort = p; }, ultra: ultra || (async () => { state.sheets += 1; return state.sheet; }) } });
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

// A pick made anywhere stood for good, and the room never followed kode again (Colin, 2 Nov: "it should always route
// to whatever the user is currently using"). The list is wired here as main.js wires it, on own-brain.js itself.
await ok('"Same as kode" heads the list, on while nothing is chosen for the room, its line saying what kode is on; choosing it follows kode again', async () => {
  const kept = new Map();
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const own = await import('../src/own-brain.js');
  const { ownName } = await import('../src/model-mark.js');
  try {
    own.setLiveModel('claude', 'claude-opus-5-5');      // kode's conversation
    own.setRoomModel('claude', 'claude-fable-5-2');     // chosen once, here or in Settings → Brain
    document.body.textContent = '';
    document.body.className = 'in-home';
    const mark = document.createElement('div'), name = document.createElement('span'), rowEl = document.createElement('div');
    mark.appendChild(name); rowEl.hidden = true; rowEl.id = 'home-choice';
    document.body.append(mark, rowEl);
    const choice = wireRoomChoice({ mark, row: rowEl, win, doc: document,
      current: () => own.roomPick('claude'),
      options: async () => OFFERED,
      choose: (m) => own.setRoomModel('claude', m),
      follow: { id: own.SAME_AS_KODE, label: own.SAME_AS_KODE_LABEL, chosen: () => own.roomChosen('claude'),
        line: () => own.sameAsKodeLine('claude', (m) => ownName({ model: m, heard: OFFERED })) } });
    const btn = () => rowEl.querySelector('button.gs-btn');
    choice.available(true);
    pressOn(name);
    await settle();
    assert.deepEqual(rows(), ['Same as kode', 'Fable 5.2', 'Opus 5.5', 'Sonnet 5.5', 'Haiku 5.5', 'More models'], 'not first on the short list');
    assert.match(row('Same as kode').textContent, /kode is on Claude Opus 5\.5 now/, 'its line does not say what kode is on');
    assert.deepEqual(document.querySelectorAll('div.gs-pop div.gs-opt.on').map((x) => x.querySelector('span.gs-label').textContent), ['Fable 5.2']);
    row('Same as kode').click();
    await settle();
    assert.equal(own.roomChosen('claude'), null, 'the room\'s choice was kept');
    assert.equal(own.roomPick('claude'), 'claude-opus-5-5', 'the room does not think on kode\'s model');
    assert.equal(btn().getAttribute('aria-label'), 'Model, Same as kode');
    // kode moves on: the room follows, and the list, opened again, says so
    choice.close();
    own.setLiveModel('claude', 'claude-sonnet-5-5');
    assert.equal(own.roomPick('claude'), 'claude-sonnet-5-5');
    pressOn(name);
    await settle();
    assert.match(row('Same as kode').textContent, /kode is on Claude Sonnet 5\.5 now/, 'its line says where kode was');
    assert.deepEqual(document.querySelectorAll('div.gs-pop div.gs-opt.on').map((x) => x.querySelector('span.gs-label').textContent), ['Same as kode']);
    // and the whole list keeps it first, outside the families
    pressOn(name);
    await settle();
    assert.equal(rows()[0], 'Same as kode');
    row('Opus 5.5').click();
    await settle();
    assert.equal(own.roomChosen('claude'), 'opus', 'a model picked after it was not the room\'s');
    own.setLiveModel('claude', 'claude-fable-5-2');
    assert.equal(own.roomPick('claude'), 'opus', 'a choice made since no longer stands over kode\'s');
    choice.close();
  } finally { delete globalThis.localStorage; }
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

// The row only fades where the name hides (styles.css), and an open list sits over everything (glass-select.js).
await ok('the home going away some other way (a reply moving to a room, a panel, the door) puts the row and its list away, and the name says so', async () => {
  for (const how of [(c) => c.remove('in-home'), (c) => c.add('panel-open'), (c) => c.add('gated')]) {
    document.body.className = 'in-home';
    const r = rig();
    r.choice.available(true);
    pressOn(r.name);
    await settle();
    assert.ok(!r.row.hidden && pop());
    bodyChanged();   // a class the home keeps changed: nothing goes away
    assert.ok(!r.row.hidden && pop(), 'the row went away on the home');
    how(document.body.classList);
    bodyChanged();
    assert.ok(r.row.hidden, `the row stayed up (body: "${document.body.className}")`);
    assert.ok(!pop(), `its list stayed over the new view (body: "${document.body.className}")`);
    assert.equal(r.mark.getAttribute('aria-expanded'), 'false', 'the name still says the row is open');
  }
  document.body.className = 'in-home';
});

// The first press waits for the models when they have not come yet (up to 1.5 s: a y3kode just woken, a slow catalog),
// and the home can go meanwhile. The row was put away only as the body's class changed, while it was still closed, so
// when the models came the press opened the row and its list over the view that came instead (review, 7 Dec 2026).
await ok('the home going away while a first press waits for the models: nothing opens over the view that came instead', async () => {
  for (const how of [(c) => c.remove('in-home'), (c) => c.add('panel-open'), (c) => c.add('gated')]) {
    let come;
    const r = rig({ hold: new Promise((go) => { come = go; }) });
    r.choice.available(true);   // (asked for the models, which have not come)
    pressOn(r.name);
    await settle();
    assert.ok(r.row.hidden && !pop(), 'it opened before the models came');
    how(document.body.classList);
    bodyChanged();
    come();
    await settle();
    assert.equal(r.state.asked, 1, 'the models were asked again');
    assert.ok(r.row.hidden, `the row opened over the new view (body: "${document.body.className}")`);
    assert.ok(!pop(), `its list opened over the new view (body: "${document.body.className}")`);
    assert.notEqual(r.mark.getAttribute('aria-expanded'), 'true', 'the name says the row is open');
  }
  // …at home, the same wait ends with the list open
  let come;
  const r = rig({ hold: new Promise((go) => { come = go; }) });
  r.choice.available(true);
  pressOn(r.name);
  await settle();
  come();
  await settle();
  assert.ok(!r.row.hidden && pop(), 'a press at home opened nothing once the models came');
  assert.equal(r.mark.getAttribute('aria-expanded'), 'true');
  r.choice.close();
});

// Colin, 6 Dec 2026: "effort level with ultracode as an option should be available from the orb screen too".
const effortBtn = (r) => r.row.querySelector('span.home-choice-effort button.gs-btn');
await ok('the effort, beside the model in the same glass: Claude Code\'s own /effort, ultracode last, each with its line', async () => {
  const r = rig({ effort: 'high' });
  r.choice.available(true);
  pressOn(r.name);
  await settle();
  const btn = effortBtn(r);
  assert.ok(btn, 'no effort beside the model');
  assert.equal(btn.getAttribute('aria-label'), 'Effort, high', 'the effort does not say the room\'s');
  assert.deepEqual(r.row.children.map((c) => ['home-choice-model', 'home-choice-effort'].find((k) => c.classList.contains(k))), ['home-choice-model', 'home-choice-effort'], 'the model first, then the effort');
  pressOn(btn);   // (its press closes the model's list, as a browser's does)
  assert.deepEqual(rows(), ['default', 'low', 'medium', 'high', 'extra high', 'max', 'ultracode'], 'not the levels Claude Code\'s /effort lists');
  assert.deepEqual(EFFORT_CHOICES.map(([v]) => v), ['', 'low', 'medium', 'high', 'xhigh', 'max', 'ultracode']);
  assert.ok(document.querySelectorAll('div.gs-pop div.gs-opt span.gs-desc').length === 7, 'a level with no line');
  assert.ok(!/rapid/i.test(rows().join(' ')), 'rapid offered on the orb screen');
  row('extra high').click();
  await settle();
  assert.deepEqual(r.state.efforts, ['xhigh']);
  assert.ok(!r.row.hidden, 'a pick closed the row');
  r.choice.close();
});

// kode's effort list offers a model's own levels when Claude Code lists them (code-view.js effortSelect), and so does
// this one: the levels came with the models heard (own-brain.js heardModels, y3kode 0.3.27). Claude Code lowers a
// level a model lacks by itself (to high, or the model's top), so the list says the level it will think at.
await ok('the effort offers the levels the room\'s model has, as kode\'s does; a level it lacks is said as the one it thinks at', async () => {
  const has = { opus: LEVELS, 'claude-opus-4-8': ['low', 'medium', 'high', 'xhigh'], haiku: ['low', 'medium', 'high'], sonnet: [] };
  const listed = OFFERED.map((o) => ({ ...o, efforts: has[o.id] ?? LEVELS }));
  const r = rig({ room: 'claude-opus-4-8', effort: 'max', offered: listed });
  r.choice.available(true);
  pressOn(r.name);
  await settle();
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, extra high', 'max on a model without it is not said as what it thinks at');
  pressOn(effortBtn(r));
  assert.deepEqual(rows(), ['default', 'low', 'medium', 'high', 'extra high', 'ultracode'], 'a level the model does not have is offered');
  r.choice.close();
  // another model, chosen in the row: the effort beside it offers that one's levels at once
  pressOn(r.name);
  await settle();
  row('Opus 5.5').click();
  await settle();
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, max', 'the choice made for a model that has it does not come back');
  pressOn(effortBtn(r));
  assert.deepEqual(rows(), ['default', 'low', 'medium', 'high', 'extra high', 'max', 'ultracode']);
  r.choice.close();
  pressOn(r.name);
  await settle();
  row('Haiku 5.5').click();
  await settle();
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, high');
  pressOn(effortBtn(r));
  assert.deepEqual(rows(), ['default', 'low', 'medium', 'high', 'ultracode']);
  r.choice.close();
  assert.deepEqual(r.state.efforts, [], 'saying another level chose it: the choice is kept for a model that has it');
  // a model Claude Code listed no levels for (or a y3kode before 0.3.27): all five, as kode's
  pressOn(r.name);
  await settle();
  row('Sonnet 5.5').click();
  await settle();
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, max');
  r.choice.close();
  // the rule, alone
  assert.deepEqual(LEVELS, ['low', 'medium', 'high', 'xhigh', 'max']);
  assert.deepEqual(levelsOf(null, 'opus'), LEVELS, 'nothing heard: all five');
  assert.deepEqual(levelsOf(listed, 'claude-opus-4-8[1m]'), has['claude-opus-4-8'], 'the 1M window is the same model');
  assert.deepEqual(levelsOf(listed, 'claude-haiku-5-5'), has.haiku, 'by the model an alias stands for');
  assert.deepEqual(levelsOf(listed, 'claude-mythos-5-2'), LEVELS, 'a model not offered: all five');
  assert.deepEqual(levelsOf([{ id: 'x', efforts: ['turbo'] }], 'x'), LEVELS, 'only levels Claude Code takes');
  assert.equal(shownLevel('max', ['low', 'medium', 'high']), 'high');
  assert.equal(shownLevel('xhigh', ['low', 'medium', 'high', 'max']), 'high');
  assert.equal(shownLevel('low', ['medium', 'high']), 'medium', 'below its lowest: its lowest');
  for (const p of ['', 'ultracode', 'medium']) assert.equal(shownLevel(p, ['low', 'medium', 'high']), p);
});

// A level kept that the room's model lacks is said as the one it thinks at, and picking that one makes it the choice
// (review, 7 Dec 2026). The list's value was the level said, and a pick tells 'change' only for a new value
// (glass-select.js pick), so the pick chose nothing, and the kept level came back on the next model that has it.
await ok('the level said for a model without the one kept can be chosen: the list lights it, a pick makes it the room\'s, and it holds on the next model', async () => {
  const has = { opus: LEVELS, haiku: ['low', 'medium', 'high'] };
  const listed = OFFERED.map((o) => ({ ...o, efforts: has[o.id] ?? LEVELS }));
  const lit = () => document.querySelectorAll('div.gs-pop div.gs-opt.on').map((x) => x.querySelector('span.gs-label').textContent);
  const r = rig({ room: 'haiku', effort: 'max', offered: listed });
  r.choice.available(true);
  pressOn(r.name);
  await settle();
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, high');
  pressOn(effortBtn(r));
  assert.deepEqual(rows(), ['default', 'low', 'medium', 'high', 'ultracode'], 'the level kept is offered on a model without it');
  assert.deepEqual(lit(), ['high'], 'the list does not light the level the button says');
  row('high').click();
  await settle();
  assert.deepEqual(r.state.efforts, ['high'], 'picking the level said chose nothing');
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, high');
  // the next model has max: the level picked holds there
  r.choice.close();
  pressOn(r.name);
  await settle();
  row('Opus 5.5').click();
  await settle();
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, high', 'the level kept before came back over the one picked');
  pressOn(effortBtn(r));
  assert.deepEqual(rows(), ['default', 'low', 'medium', 'high', 'extra high', 'max', 'ultracode']);
  r.choice.close();
  // ultracode's sheet answered no over a level kept: the list says again the level it thinks at, and nothing is chosen
  const s = rig({ room: 'haiku', effort: 'max', offered: listed, sheet: null });
  s.choice.available(true);
  pressOn(s.name);
  await settle();
  pressOn(effortBtn(s));
  row('ultracode').click();
  await settle();
  assert.equal(s.state.sheets, 1);
  assert.deepEqual(s.state.efforts, [], 'a no chose something');
  assert.equal(effortBtn(s).getAttribute('aria-label'), 'Effort, high', 'a no left the list on ultracode');
  s.choice.close();
});

await ok('ultracode only through its sheet: a no puts the list back and chooses nothing; a yes chooses it', async () => {
  const r = rig({ effort: 'medium', sheet: null });
  r.choice.available(true);
  pressOn(r.name);
  await settle();
  pressOn(effortBtn(r));   // (its press closes the model's list, as a browser's does)
  row('ultracode').click();
  await settle();
  assert.equal(r.state.sheets, 1, 'ultracode went on without its sheet');
  assert.deepEqual(r.state.efforts, [], 'a no chose it anyway');
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, medium', 'the list says ultracode after a no');
  r.state.sheet = 'always';
  pressOn(effortBtn(r));
  row('ultracode').click();
  await settle();
  assert.deepEqual(r.state.efforts, ['ultracode']);
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, ultracode');
  // another level: no sheet, ultracode off (own-brain.js setRoomEffort)
  pressOn(effortBtn(r));
  row('default').click();
  await settle();
  assert.deepEqual(r.state.efforts, ['ultracode', '']);
  assert.equal(r.state.sheets, 2, 'a level asked the sheet');
  // reopened later, the dropdown says what the room is on now (chosen elsewhere since)
  r.choice.close();
  r.state.effort = 'max';
  pressOn(r.name);
  await settle();
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, max');
  r.choice.close();
});

// The list's pick tells 'change' first and then gives the focus back to its button (glass-select.js pick): a sheet
// asked inside 'change' lost the focus to a button behind it, where Enter opened the list over the sheet.
await ok('the sheet ultracode asks has the keys once the list has closed; behind it, nothing else is chosen until it is answered', async () => {
  const { consent } = await import('../src/consent.js');
  const kept = new Map();
  const store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const r = rig({ effort: 'medium', ultra: () => consent({ kind: 'room-ultracode', title: 'Switch ultracode on?', note: 'n', doc: document, store }) });
  const sheet = () => document.querySelector('div.consent-scrim');
  r.choice.available(true);
  pressOn(r.name);
  await settle();
  pressOn(effortBtn(r));
  row('ultracode').click();
  await settle();
  assert.ok(sheet() && !pop(), 'no sheet, or the list left open over it');
  assert.equal(document.activeElement, sheet().querySelector('button.consent-cancel'), 'the sheet does not have the keys: its own Cancel should');
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, ultracode', 'the list does not say what the sheet asks');
  // the keys reach the list behind the sheet all the same (Shift+Tab): a level picked there chooses nothing
  effortBtn(r).click();
  row('high').click();
  await settle();
  assert.deepEqual(r.state.efforts, [], 'a level was chosen while the sheet was asking');
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, ultracode', 'the list and the sheet disagree');
  // …so its answer is what holds, and the list says it
  sheet().querySelector('button.consent-once').click();
  await settle();
  assert.deepEqual(r.state.efforts, ['ultracode']);
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, ultracode');
  // a no, from a level: the list goes back to it
  pressOn(effortBtn(r));
  row('low').click();
  await settle();
  pressOn(effortBtn(r));
  row('ultracode').click();
  await settle();
  assert.equal(document.activeElement, sheet().querySelector('button.consent-cancel'));
  sheet().querySelector('button.consent-cancel').click();
  await settle();
  assert.deepEqual(r.state.efforts, ['ultracode', 'low'], 'a no chose it anyway');
  assert.equal(effortBtn(r).getAttribute('aria-label'), 'Effort, low');
  assert.ok(!sheet());
  r.choice.close();
});

await ok('the sheet is the orb screen\'s own kind, said of the hands, and the terms say the same, from the home screen too', () => {
  const note = ultraNote('Orion');
  assert.equal(ultraTitle('Orion'), 'Switch ultracode on for Orion\'s hands?');
  for (const said of ['Orion\'s hands', 'many agents at once', 'several times faster', '5-hour and weekly limits', 'max effort', 'until you choose another effort here']) assert.ok(note.includes(said), 'the sheet does not say: ' + said);
  assert.ok(!/—|NEVER|you must/.test(note), 'the sheet shouts, or uses a dash');
  const legal = read('legal.html');
  const ultra = (/<li id="terms-ultracode">([\s\S]*?)<\/li>/.exec(legal) || [])[1] || '';
  for (const said of ['in kode or from the home screen', 'several times faster', 'your presence\'s hands', 'max effort', 'until you choose another effort there', 'once or always', 'kode and the home screen each ask for themselves', 'signing out forgets both']) assert.ok(ultra.includes(said), 'the terms do not say: ' + said);
  // (kode's "always" too, since 7 Dec 2026: brain.js ACCOUNT_KEYS, test/client-audit.test.mjs)
  assert.ok(!/forgets the home screen's/.test(ultra), 'the terms say kode\'s "always" outlives signing out');
  assert.ok(!/in either place/.test(ultra), 'the terms still say one yes holds in both places');
  // (kode's own sheet and terms keep theirs: test/kode-more.test.mjs)
  const main = read('src/main.js');
  assert.match(main, /ultra: \(\) => consent\(\{ kind: 'room-ultracode', title: ultraTitle\(presenceName\(\)\), note: ultraNote\(presenceName\(\)\),\n\s*always: 'always allow', once: 'allow just this time', cancel: 'cancel' \}\),/);
  assert.match(main, /effort: \{\n\s*current: \(\) => roomEffortPick\(\),\n\s*choose: \(pick\) => setRoomEffort\(pick\),/);
  // no rapid here: billed to usage credits, it stays kode's, asked every time
  const block = main.slice(main.indexOf('const roomChoice = wireRoomChoice({'), main.indexOf('function showThinking() {'));
  assert.ok(block.length > 200 && !/rapid|setFast|kode-rapid/i.test(block), 'rapid is on the orb screen');
  assert.ok(!/setFast|kode-rapid|fastMode/.test(read('src/room-choice.js')), 'rapid is on the orb screen');
});

// A remembered "always" holds only for what its own sheet said (src/consent.js): kode's ultracode sheet speaks of one
// conversation, held off under keep going; the orb screen's of the hands, on until another effort, the voice at max.
await ok('an "always" given to kode\'s ultracode sheet never switches it on from the orb screen, nor the orb screen\'s kode\'s', async () => {
  const room = /ultra: \(\) => consent\(\{ kind: '([a-z-]+)'/.exec(read('src/main.js'))?.[1];
  const kode = /const answer = await consent\(\{ kind: '([a-z-]+)', title: 'Switch ultracode on\?'/.exec(read('src/code/code-view.js'))?.[1];
  assert.equal(kode, 'kode-ultracode', '(kode keeps its own kind)');
  assert.ok(room && room !== kode, 'the orb screen asks with kode\'s kind');
  const { consent } = await import('../src/consent.js');
  const kept = new Map();
  const store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const sheet = () => document.querySelector('div.consent-scrim');
  document.body.textContent = '';
  kept.set(`y3k.consent.${kode}`, 'always');   // allowed always, in kode
  const here = consent({ kind: room, title: 't', note: 'n', doc: document, store });
  assert.ok(sheet(), 'kode\'s "always" switched ultracode on from the orb screen with no sheet shown');
  sheet().querySelector('button.consent-always').click();
  assert.equal(await here, 'always');
  kept.delete(`y3k.consent.${kode}`);
  const there = consent({ kind: kode, title: 't', note: 'n', doc: document, store });
  assert.ok(sheet(), 'the orb screen\'s "always" answered kode\'s sheet');
  sheet().querySelector('button.consent-cancel').click();
  assert.equal(await there, false);
  assert.ok(!sheet());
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
  // "Same as kode" wired as the test above wires it, its line by the name Claude Code offered
  assert.match(main, /follow: \{ id: SAME_AS_KODE, label: SAME_AS_KODE_LABEL, chosen: \(\) => roomChosen\('claude'\),\n\s*line: \(\) => sameAsKodeLine\('claude', \(m\) => ownName\(\{ model: m, heard \}\)\) \},/);
  assert.match(main, /roomChoice\?\.available\(!!own\);/, 'offered where the name is not your own Claude Code\'s');
  // the levels Claude Code listed for each model go with it to the list
  assert.match(main, /resolved: m\.resolved \|\| '',\n\s*efforts: Array\.isArray\(m\.efforts\) \? m\.efforts : \[\] \}\)\);/, 'the levels each model has do not reach the effort list');
  // one picker: kode's and this one are the same module
  assert.match(read('src/room-choice.js'), /import \{ modelPicker, pickOption \} from '\.\/model-picker\.js';/);
  assert.match(read('src/code/code-view.js'), /const \{ wrap \} = modelPicker\(sel, \{/);
});

delete globalThis.window; delete globalThis.HTMLSelectElement;
console.log(`\n${passed} checks passed.`);
