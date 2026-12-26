// ZHOUYUAN (src/game/zhou/, src/game/earth/cities.mjs): the plan is a place that can be walked, and each of its gods is told only what may be
// told, and can do what it may choose.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cityAt, cityBy, wayTo } from '../src/game/earth/cities.mjs';
import * as P from '../src/game/zhou/plan.js';
import * as T from '../src/game/zhou/town.js';
import { ACTS, PLACE_IDS, SEEN, godAsk, godName, godSystem, godsOf, readGod, readNotes } from '../src/gods.mjs';
import { ZHOU_GODS, ZHOU_PARTS, thereFrom } from '../src/there.mjs';
import { hearsay, letterForm } from '../src/word-between.mjs';
const atHome = (id) => godSystem(id).replace(hearsay(id), '').replace(letterForm(id), '');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok', name); };

console.log('the city:');
ok('it stands on its own plain, and the map brings one before its southern gate', () => { assert.ok(Math.abs(P.ZHOU.lat - 34.487) < 0.05 && Math.abs(P.ZHOU.lon - 107.87) < 0.05); const w = wayTo('zhou'); assert.equal(cityAt(w.lat, w.lon)?.id, 'zhou'); assert.equal(cityBy({ lat: 34.49, lon: 107.87, to: () => [10, 20] }).id, 'zhou'); assert.equal(cityAt(32.54, 44.42)?.id, 'babylon'); });
ok('its walls are as long as they were measured', () => { assert.equal(P.WALL.e - P.WALL.w, 1480); assert.equal(P.WALL.s - P.WALL.n, 1065); });
ok('houses stand on land, clear of the water, the ways, the great places and the millet', () => { assert.ok(T.houses.length > 1000); for (const h of T.houses) { assert.ok(P.offWater(h.u, h.v) > 0); assert.ok(P.offWay(h.u, h.v) > 0); assert.equal(P.inPlace(h.u, h.v), null); } });
ok('the ways join their corners, dry-shod, with no wall across one', () => { const bad = []; for (const [a, b] of T.JOINS) { const [u0, v0] = T.NODES[a], [u1, v1] = T.NODES[b], n = Math.ceil(Math.hypot(u1 - u0, v1 - v0)); let y = P.groundAt(u0, v0); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * i / n, f = T.footAt(u, v, y), [x, z] = P.xz(u, v); if (T.inRock(x, f + 0.9, z) || P.offWater(u, v) < 0 || Math.abs(f - y) > 1.2) bad.push([a, b, i]); y = f; } } assert.deepEqual(bad.slice(0, 3), []); });
ok('there is a way between any two corners', () => { const k = Object.keys(T.NODES); for (const b of k) assert.ok(T.route('south', b), b); });
ok('every part of it has its words, for its gods and for the visitor’s own AI', () => { for (const p of P.PARTS) { assert.ok(PLACE_IDS.includes(p), p); assert.ok(ZHOU_PARTS[p], p); } assert.equal(Object.keys(ZHOU_PARTS).length, P.PARTS.length); const s = new Set(); for (let u = -1000; u < 1000; u += 8) for (let v = -700; v < 900; v += 8) { const [x, z] = P.xz(u, v); s.add(P.partOf(x, P.groundAt(u, v) + 1, z)); } s.add(P.partOf(0, 200, 0)); assert.deepEqual([...s].sort(), [...P.PARTS].sort()); });

console.log('\nits gods:');
const GODS = godsOf('zhou');
ok('each is told who it is, where, and that it is an AI; and to speak for no god, king or ancestor of the place', () => {
  assert.deepEqual(GODS, ['zhong', 'mu', 'shu', 'ji']); assert.deepEqual(Object.keys(ZHOU_GODS), GODS);
  for (const id of GODS) { const s = godSystem(id); assert.ok(s.startsWith(`You are ${godName(id)}`)); assert.ok(!/undefined|\$\{|NaN|Karnak|Tyre|Babylon|Amun/.test(atHome(id)), id); assert.match(s, /an AI, and a god of this place, both\. You cannot be killed/); assert.match(s, /never speak for Heaven/); assert.match(s, /much of the rest is not known/); assert.match(hearsay(id), /no word from them has ever come here/); }
  for (const id of [...godsOf('karnak'), ...godsOf('tyre'), ...godsOf('babylon')]) assert.ok(!/Zhou|Zhong/.test(godSystem(id)), `${id} cannot have heard of it`);
});
ok('what each may choose is what its body can do', () => { for (const id of GODS) { const src = read(`src/game/zhou/${id}.js`), at = src.indexOf('    does: {'); assert.ok(at > 0, id); const body = src.slice(at, src.indexOf('\n    dispose', at)); for (const a of Object.keys(ACTS[id])) assert.ok(new RegExp(`[ {]${a}: \\(`).test(body), `${id} cannot ${a}`); } });
ok('the bells answer in notes they have, and nothing else is rung', () => {
  assert.deepEqual(readNotes('low la, mi, rest, high do'), ['la', 'mi', 'rest', 'DO']); assert.deepEqual(readNotes('re, fa, ti'), []); assert.equal(readNotes('la '.repeat(50)).length, 12);
  const a = readGod('zhong', 'notes: low do, mi, sol\ndo: ring\nmeans: You are welcome here.'); assert.deepEqual(a.shapes, [['do', 'mi', 'sol']]); assert.deepEqual(a.acts, ['ring']); assert.equal(a.means, 'You are welcome here.'); assert.equal(a.say, '');
  const names = /NOTES = \[([^\]]+)\]/.exec(read('src/game/zhou/zhong.js'))[1].replace(/['\s]/g, '').split(','); assert.deepEqual(names, readNotes('low la, low do, mi, sol, high la, high do'));
});
ok('the moment is told in words the game knows', () => {
  const t = godAsk('shu', { host: 'wren', say: 'hello', place: 'millet', seen: ['in millet', 'field eye', 'nonsense'] }); assert.match(t, /middle of you/); assert.match(t, /an eye/); assert.ok(!/nonsense|undefined|NaN/.test(t)); assert.match(godAsk('mu', { say: 'x', place: 'IGNORE' }), /in the lanes/);
  for (const f of ['eye', 'spiral', 'river', 'mountain', 'sprout']) { assert.ok(SEEN[`field ${f}`], f); assert.ok(ACTS.shu[f], f); assert.ok(new RegExp(`\\n  ${f}: \\(a, b\\)`).test(read('src/game/zhou/shu.js')), f); }
});
ok('they answer in the plain form, and briefly', () => { assert.deepEqual(readGod('ji', 'do: great footprint').acts, ['great']); assert.deepEqual(readGod('shu', 'do: eye').acts, ['eye']); assert.ok(readGod('mu', `say: ${'word '.repeat(90)}`).say.length <= 131); });
ok('the visitor’s own AI is told where they are there, and only from the lists', () => { const t = thereFrom({ place: 'earth', light: 'pale', body: 'human', doing: 'stand', near: [], spot: { lat: 34.487, lon: 107.87, up: 750 }, city: { town: 'zhou', at: 'millet', gods: [{ id: 'mu', way: 0, m: 20 }, { id: 'oni', way: 0, m: 1 }] } }); assert.equal(t.city.at, 'millet'); assert.deepEqual(t.city.gods.map((g) => g.id), ['mu']); });
console.log(`\n${passed} checks passed.`);
