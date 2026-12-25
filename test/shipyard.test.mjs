// The five ships' looks (src/game/ships/looks.js) and the shipyard they are chosen in (src/game/shipyard.js). The drawings
// import three, so they are read here as text; what they look like is looked at (scripts/void-smoke.mjs yard).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../src/game/ships/looks.js';
import * as S from '../src/game/ships/seat.js';
import { KIND, SHIPS, DHOW_CARGO, shipBoxes, DHOW } from '../src/game/ships.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const store = (first = null) => { let v = first; return { getItem: () => v, setItem: (k, x) => { assert.equal(k, L.LOOK_KEY); v = x; } }; };

ok('six choices for each of the five ships, and each as it came is made of real ones', () => {
  assert.deepEqual(L.SHIP_KINDS, SHIPS.map((s) => s.kind));
  assert.deepEqual(L.CHOICES.map((c) => c.id), ['paint', 'trim', 'marks', 'finish', 'fins', 'drive']);
  for (const k of L.SHIP_KINDS) for (const c of L.CHOICES) assert.ok(c.options.includes(L.freshLook(k)[c.id]), `${k} ${c.id}`);
});
ok('what was kept is believed only where it is what it should be; each ship keeps its own', () => {
  assert.deepEqual(L.cleanLook('dart', { paint: 'ember', trim: 'wood', fins: 3, more: 'x' }), { ...L.freshLook('dart'), paint: 'ember' });
  for (const bad of [null, '{', '[]', '7', '{"dart":"red"}']) assert.deepEqual(L.loadLooks(store(bad)), Object.fromEntries(L.SHIP_KINDS.map((k) => [k, L.freshLook(k)])), String(bad));
  assert.deepEqual(L.loadLooks({ getItem() { throw new Error('no storage'); } }).ark, L.freshLook('ark'));
  assert.equal(L.saveLooks({ setItem() { throw new Error('full'); } }, {}), false);
  const s = store(), all = L.loadLooks(s); all.dhow = { ...all.dhow, paint: 'indigo', fins: 'twin' }; assert.equal(L.saveLooks(s, all), true);
  const back = L.loadLooks(s); assert.equal(back.dhow.paint, 'indigo'); assert.equal(back.dhow.fins, 'twin'); assert.deepEqual(back.skiff, L.freshLook('skiff'));
});
ok('surprise me gives a look that can be worn, whatever the dice say', () => {
  for (const r of [0, 0.31, 0.77, 0.999999, 1]) { const l = L.randomLook(() => r); assert.deepEqual(L.cleanLook('ark', l), l); }
});
ok('only other fins make a ship again', () => {
  const a = L.freshLook('dart');
  for (const c of L.CHOICES) { const other = c.options.find((o) => o !== a[c.id]); assert.equal(L.reshapes(a, { ...a, [c.id]: other }), c.id === 'fins', c.id); }
});
ok('the rows: one on in each, the colours as the screen writes them', () => {
  const rows = L.rowsOf('ark', L.freshLook('ark')); assert.equal(rows.length, 6);
  for (const r of rows) { assert.equal(r.options.filter((o) => o.on).length, 1, r.id); for (const o of r.options) { assert.equal(!!o.swatch, ['paint', 'trim', 'drive'].includes(r.id)); for (const c of o.swatch || []) assert.match(c, /^#[0-9a-f]{6}$/); } }
});
ok('the ship stands in what the sheet leaves: beside it on a wide screen, over it on a phone, never in nothing', () => {
  const box = (left, top, right, bottom) => ({ left, top, right, bottom });
  assert.deepEqual(L.roomLeft(box(0, 0, 1000, 500), box(100, 50, 900, 450), box(600, 0, 1000, 500)), [0.1, 0.1, 0.6, 0.9]);
  assert.deepEqual(L.roomLeft(box(0, 0, 400, 800), box(0, 80, 400, 720), box(0, 400, 400, 800)), [0, 0.1, 1, 0.5]);
  assert.deepEqual(L.roomLeft(box(0, 0, 400, 800), box(0, 0, 0, 0), box(0, 0, 400, 800)), [0, 0, 1, 1]);
  assert.deepEqual(L.roomLeft(box(0, 0, 0, 0), box(0, 0, 0, 0), box(0, 0, 0, 0)), [0, 0, 1, 1]);
});
ok('every ship is drawn from the one kit, wears a look, and says which it wears', () => {
  for (const k of L.SHIP_KINDS) { const art = read(`src/game/ships/${k}.js`);
    assert.match(art, new RegExp(`shipKit\\('${k}', S, `), k); assert.ok(art.includes('{ lite = false, look = null }'), k); assert.ok(art.includes('FINS[K.look.fins]'), k + ': its fins are chosen');
    assert.ok(art.includes('wear: K.wear, within: K.within, look: () => K.look'), k); assert.ok(art.includes('dispose: K.dispose'), k); }
});
ok("the dhow's crates are solid where they are drawn, and none stands where a body steps off the helm", () => {
  const boxes = shipBoxes('dhow').slice(-DHOW_CARGO.length);
  DHOW_CARGO.forEach(([x, z, w, h, d], i) => { assert.deepEqual([boxes[i].x0, boxes[i].x1, boxes[i].z0, boxes[i].z1], [x - w / 2, x + w / 2, z - d / 2, z + d / 2]); assert.ok(Math.abs(boxes[i].y1 - boxes[i].y0 - h) < 1e-9);
    assert.ok(!(boxes[i].x0 < 1.7 && boxes[i].x1 > -0.4 && boxes[i].z0 < -0.9), 'in the way from the helm: ' + i); });
  assert.ok(DHOW.seat[2] < -0.9); assert.ok(read('src/game/ships/dhow.js').includes('DHOW_CARGO.forEach'));
});
ok('the shipyard is a sheet the page keeps, and has the canvas while it is open', () => {
  const html = read('index.html'), view = read('src/game/view.js'), yard = read('src/game/shipyard.js'), css = read('styles.css');
  assert.ok(html.includes('<div id="game-yard" class="modal" hidden>')); assert.ok(html.includes('id="game-yard-close" class="x mercury" aria-label="Close"')); assert.match(read('src/mercury-mount.js'), /\['game-yard-close', [\d.]+\]/);
  assert.ok(view.includes('if (yard.isOpen()) { yard.frame(dt); still = 0; return; }')); assert.ok(view.includes("else if (k === 'yard') openYard();")); assert.ok(view.includes('look: looks[sh.kind] })')); assert.ok(view.includes('yard?.off(); yard = null;'));
  assert.ok(!/WebGLRenderer\(/.test(yard + read('src/game/ships/hangar.js')), "it draws with the game's own renderer");
  for (const s of ['role="radiogroup"', 'role="radio"', 'aria-checked="${isOn}"', 'aria-labelledby="game-yard-l-${esc(r.id)}"', 'prefers-reduced-motion']) assert.ok(yard.includes(s), s);
  assert.ok(css.includes('#game-yard .sheet { width: 100vw; max-height: 52vh;'));
});
ok('in space too: the ship there wears its look, and the shipyard opens there', () => {
  const view = read('src/game/view.js'), space = read('src/game/space/space.js');
  assert.ok(view.includes('look: (k) => looks[k]')); assert.ok(view.includes('K.space?.wear(kind, look);')); assert.ok(view.includes("if (K.space && k !== 'yard')")); assert.ok(space.includes('look: look(sh.kind)'));
  assert.ok(read('src/game/ships/hangar.js').includes('renderer.autoClear = true;'), 'space leaves the clearing to itself: the hangar clears its own');
});
ok("from the pilot's seat: an eye, a pane before it and a companion for each ship, all of them where they can be", () => {
  assert.deepEqual(Object.keys(S.SEATS), L.SHIP_KINDS);
  for (const k of L.SHIP_KINDS) { const e = S.eyeOf(k), m = S.mateOf(k), far = Math.hypot(m.p[0] - e[0], m.p[2] - e[2]); assert.ok(e[1] > KIND[k].seat[1] + 0.5, k); assert.ok(far > 0.6 && far < 5, k + ' ' + far); if (k !== 'dart') assert.ok(m.p[2] > e[2], k + ': where it can be seen');
    for (const [aspect, fov] of [[1.6, 62], [0.46, 62], [0.46, 80]]) { const [, y, z, w] = S.paneAt(k, aspect, fov), t = Math.tan(fov * Math.PI / 360) * z; assert.ok(y < 0 && w / 2 < t * aspect, `${k} at ${aspect}: the whole pane is in the picture`); } }
  assert.deepEqual(['flying', 'seated'].map((h) => L.SHIP_KINDS.filter((k) => S.SEATS[k].mate.how === h)), [['skiff'], ['dart']]);
  const m = S.mateOf('dart'); m.p[0] = 9; assert.equal(S.mateOf('dart').p[0], KIND.dart.rear[0]);
});
ok('the head turns while it is held and comes back when it is let go; nearer than near is the seat', () => {
  const h = { yaw: 0, pitch: 0 }; assert.equal(S.turnHead(h, [0.5, -0.2], true, 0.016), true); assert.deepEqual(h, { yaw: 0.5, pitch: -0.2 }); S.turnHead(h, [9, 9], true, 0.016); assert.deepEqual(h, { yaw: S.NECK.yaw, pitch: S.NECK.pitch });
  for (let i = 0; i < 200; i++) S.turnHead(h, [0, 0], false, 1 / 60); assert.deepEqual(h, { yaw: 0, pitch: 0 });
  assert.equal(S.stepIn(false, -1, false), false); assert.equal(S.stepIn(false, -1, true), true); assert.equal(S.stepIn(true, 0, false), true); assert.equal(S.stepIn(true, 1, true), false);
});
ok('the pane says how fast, where and how high', () => {
  assert.deepEqual(S.paneOf({ line: '10,205 km from the Earth · 3.54 km/s', thr: 0.3 }), { big: '3.54 km/s', top: '10,205 km from the Earth', low: '', thr: 0.3 });
  assert.deepEqual(S.paneOf({ v: 100, high: 1234, place: 'the island' }), { big: '360 km/h', top: 'the island', low: '1.2 km up', thr: 0 });
  assert.equal(S.paneOf({ high: -3 }).low, '0 m up'); assert.deepEqual(S.paneOf({ line: '10,205 km from the Earth · going round it at 4.90 km/s' }), { big: '4.90 km/s', top: '10,205 km from the Earth', low: 'going round it', thr: 0 });
});
ok('the seat is in the view and in space, and one can always get out of it', () => {
  const view = read('src/game/view.js'), space = read('src/game/space/space.js'), css = read('styles.css');
  for (const s of ['id="game-seat"', "press('#game-seat'", 'eyeOf(', 'mateOf(', 'art?.within(seated)']) assert.ok(view.includes(s), s);
  assert.ok(space.includes('seat = null')); assert.ok(css.includes('.game-seat[hidden] { display: none; }')); assert.ok(css.includes('.game-root:has(#game-ship-list:not([hidden])) :is(.space-open, .game-light) { visibility: hidden; }'), 'the ships list is not covered');
  for (const k of L.SHIP_KINDS) assert.ok(read(`src/game/ships/${k}.js`).includes('group: K.group, body, wear: K.wear, within: K.within'), k);
});
console.log(`\n${n} checks passed.`);
