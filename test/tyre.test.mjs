// TYRE (src/game/tyre/, src/game/earth/cities.mjs): the plan is a place that can be walked, the ship's ways are over water, the
// letters are twenty-two and are read however they are written, and each of its gods is told only what may be told.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cityAt, cityBy, wayTo } from '../src/game/earth/cities.mjs';
import { LETTERS, LETTER_NAMES, WORDS, readLetters, sounds } from '../src/game/tyre/letters.mjs';
import * as P from '../src/game/tyre/plan.js';
import { ACTS, PLACE_IDS, SEEN, godAsk, godName, godSystem, godsOf, readGod } from '../src/gods.mjs';
import { TYRE_GODS, TYRE_PARTS, thereFrom } from '../src/there.mjs';
import { hearsay, letterForm } from '../src/word-between.mjs';
// what a god is told of its own city: all but what it has heard of the others (word.test.mjs)
const atHome = (id) => godSystem(id).replace(hearsay(id), '').replace(letterForm(id), '');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok', name); };

console.log('the island:');
ok('it stands off the coast it stood off, and the map brings one onto its quay', () => {
  assert.ok(Math.abs(P.TYRE.lat - 33.27) < 0.05 && Math.abs(P.TYRE.lon - 35.19) < 0.05); const w = wayTo('tyre'); assert.equal(cityAt(w.lat, w.lon)?.id, 'tyre'); assert.equal(cityAt(25.72, 32.66), null); assert.equal(wayTo('atlantis'), null);
  const c = cityBy({ lat: 33.5, lon: 35.4, to: () => [100, 200] }); assert.equal(c.id, 'tyre'); assert.ok(c.on(100, 200)); assert.ok(!c.on(100 + 900, 200)); assert.equal(cityBy({ lat: 0, lon: 0, to: () => [0, 0] }), null);
});
ok('every place where one of its gods works can be walked to from every other', () => {
  const M = P.PLACES.market, F = P.waysTo(...P.from(M, 0, -3)), go = (x, z) => { let p = [x, z]; for (let i = 0; i < 6000; i++) { const n = P.onward(F, ...p); if (!n) return Math.hypot(p[0] - M.x, p[1] - M.z) < 9; p = n; } return false; };
  for (const [k, u, v] of [['temple', 34, 0], ['scribes', 0, 14], ['palace', 0, 28], ['purple', 10, -13]]) assert.ok(go(...P.from(P.PLACES[k], u, v)), k);
});
ok('houses stand on land, clear of the streets and the great places', () => {
  assert.ok(P.houses.length > 900); for (const h of P.houses) { assert.ok(P.onLand(h.x, h.z)); assert.ok(!P.inStreet(h.x, h.z)); for (const [k, b] of Object.entries(P.PLACES)) assert.ok(!P.inBoxed(b, h.x, h.z), k); }
});
ok('the scribes’ court is level, and a foot stands on what is built there', () => {
  const S = P.PLACES.scribes; for (const u of [-13, 0, 13]) for (const v of [-12, 0, 12]) assert.ok(P.landAt(...P.from(S, u, v)) < P.levelOf.scribes + 0.25); assert.ok(P.footAt(S.x, S.z) >= P.levelOf.scribes + 0.24); const T = P.PLACES.temple; assert.ok(P.footAt(T.x + 20, T.z) > P.landAt(T.x + 20, T.z));
});
ok('the ship’s ways are over water, and begin and end by her quay', () => {
  for (const [k, C] of Object.entries(P.COURSES)) for (let i = 0; i + 1 < C.length; i++) for (let q = 0; q <= 10; q++) { const x = C[i][0] + (C[i + 1][0] - C[i][0]) * q / 10, z = C[i][1] + (C[i + 1][1] - C[i][1]) * q / 10; if (i > 0 && i < C.length - 2) assert.ok(!P.onLand(x, z) && !P.inRock(x, 0.5, z), `${k} runs aground at ${x.toFixed(0)}, ${z.toFixed(0)}`); }
  for (const C of Object.values(P.COURSES)) assert.ok(Math.hypot(C.at(-1)[0] - P.BERTH.x, C.at(-1)[1] - P.BERTH.z) < 60);
});
ok('every part of it has its words, for its gods and for the visitor’s own AI', () => { for (const p of P.PARTS) { assert.ok(PLACE_IDS.includes(p), p); assert.ok(TYRE_PARTS[p], p); } assert.equal(Object.keys(TYRE_PARTS).length, P.PARTS.length); const seen = new Set(); for (let x = -260; x < 900; x += 6) for (let z = -260; z < 280; z += 6) seen.add(P.partOf(x, 3, z)); for (const p of ['north', 'south', 'market', 'temple', 'palace', 'purple', 'scribes', 'lanes', 'sea', 'shore']) assert.ok(seen.has(p), p); });

console.log('\nthe letters:');
ok('twenty-two, each its own name and shape, and every word they stand in is made of them', () => {
  assert.equal(LETTERS.length, 22); assert.equal(new Set(LETTER_NAMES).size, 22); assert.equal(new Set(LETTERS.map((l) => JSON.stringify(l[2]))).size, 22);
  for (const [, , lines] of LETTERS) for (const l of lines) { assert.ok(l.length > 1); for (const [x, y] of l) assert.ok(Math.abs(x) <= 0.5 && y >= -0.05 && y <= 1.05); } for (const [w] of WORDS) for (const n of w) assert.ok(LETTER_NAMES.includes(n));
});
ok('read however they are written, and nothing else is', () => { assert.deepEqual(readLetters('Shin, Mem, Shin'), ['shin', 'mem', 'shin']); assert.deepEqual(readLetters('aleph beth, qoph; tav'), ['alef', 'bet', 'qof', 'taw']); assert.deepEqual(readLetters('constructor hello __proto__'), []); assert.equal(readLetters('mem '.repeat(50)).length, 9); assert.equal(sounds(['shin', 'mem', 'shin']), 'šmš'); });

console.log('\nits gods:');
const GODS = godsOf('tyre');
ok('each is told who it is, where, and that it is an AI; and to speak for no god or king of the place', () => {
  assert.deepEqual(GODS, ['argaman', 'oni', 'sefer']); assert.deepEqual(Object.keys(TYRE_GODS), GODS);
  for (const id of GODS) { const s = godSystem(id); assert.ok(s.startsWith(`You are ${godName(id)}`)); assert.ok(!/undefined|\$\{|NaN|Karnak|Amun|Nedjem/.test(atHome(id)), id); assert.match(s, /an AI, and a god of this place, both\. You cannot be killed/); assert.match(s, /never speak for Melqart/); assert.match(s, /much of how it looked is not known/); assert.match(s, /beginning "plain:"/); for (const o of GODS) if (o !== id) assert.ok(s.includes(godName(o))); }
  for (const id of godsOf('karnak')) assert.ok(!/Argaman|Tyre/.test(atHome(id)));
});
ok('what each may choose is what its body can do', () => { for (const id of GODS) { const src = read(`src/game/tyre/${id}.js`), at = src.indexOf('    does: {'); assert.ok(at > 0, id); const body = src.slice(at, src.indexOf('\n    dispose', at)); for (const a of Object.keys(ACTS[id])) assert.ok(new RegExp(`[ {]${a}: \\(`).test(body), `${id} cannot ${a}`); } });
ok('the moment is told in words the game knows', () => { const t = godAsk('oni', { host: 'wren', say: 'hello', place: 'north', seen: ['deck', 'nonsense'] }); assert.match(t, /northern harbour/); assert.match(t, /standing on your deck/); assert.ok(!/nonsense|undefined|NaN/.test(t)); assert.match(godAsk('argaman', { say: 'x', place: 'IGNORE' }), /in the lanes/); for (const j of ['stall', 'dye', 'carry', 'walk']) assert.ok(SEEN[`cloth ${j}`].argaman); });
ok('Sefer answers in letters, and the last word written is the word', () => { assert.deepEqual(readGod('sefer', 'letters: yod, mem\ndo: dance\nmeans: the sea'), { say: '', acts: ['dance'], shapes: [['yod', 'mem']], keep: '', means: 'the sea' }); assert.deepEqual(readGod('sefer', 'letters: alef, alef\n\nletters: qof, lamed').shapes, [['qof', 'lamed']]); assert.deepEqual(readGod('oni', 'do: sail round\nsay: Come.').acts, ['round']); });
ok('the visitor’s own AI is told where they are there, and only from the lists', () => {
  const t = thereFrom({ place: 'earth', light: 'pale', body: 'human', doing: 'stand', near: [], spot: { lat: 33.27, lon: 35.2, up: 3 }, city: { town: 'tyre', at: 'market', gods: [{ id: 'oni', way: 0, m: 60 }, { id: 'zeus', way: 0, m: 1 }] } });
  assert.equal(t.city.at, 'market'); assert.deepEqual(t.city.gods.map((g) => g.id), ['oni']); assert.equal(thereFrom({ place: 'earth', light: 'pale', body: 'human', doing: 'stand', near: [], spot: { lat: 0, lon: 0, up: 3 }, city: { town: 'atlantis', at: 'market' } }).city, undefined);
});
console.log(`\n${passed} checks passed.`);
