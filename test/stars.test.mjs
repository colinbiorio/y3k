// OTHER STARS (2026-12-25; src/game/stars/, src/universe.mjs): the stars, how a system forms, that it is kept once for everyone, and
// the way there, as numbers. What is drawn is looked at in a browser.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COUNT, known, nearestTo, star, starAt, places } from '../src/game/stars/star.mjs';
import { disc, finish, step } from '../src/game/stars/making.mjs';
import { readSystem, settle } from '../src/game/stars/settle.mjs';
import { createSystem, roundTime } from '../src/game/stars/system.mjs';
import { createFace, paint } from '../src/game/stars/face.mjs';
import { airOf, hueOf, ringOf } from '../src/game/stars/look.mjs';
import { createCross, crossAt, stepCross } from '../src/game/stars/cross.mjs';
import { OWN, topAt } from '../src/game/stars/own.mjs';
import { madeRecipe, solid, worldFrom } from '../src/game/stars/ground.mjs';
import { addWorld } from '../src/game/worlds/recipe.mjs';
import { createWorldGround } from '../src/game/worlds/ground.js';
import { createUniverse, LEAST, MOST } from '../src/universe.mjs';
import { thereFrom, THERE_HINT } from '../src/there.mjs';

let passed = 0; const ok = async (name, f) => { await f(); passed += 1; console.log('  ✓ ' + name); }, near = (a, b, k) => assert.ok(Math.abs(a - b) <= k * Math.abs(b), `${a} is not near ${b}`);
const page = (seed, id) => settle(finish(disc(seed)), star(id));

await ok('the stars stand where they are: the nearest are the ones that are nearest, each once', () => {
  assert.ok(COUNT > 9900); const ids = places().map((s) => s[0]); assert.equal(new Set(ids).size, ids.length);
  const n = nearestTo([0, 0, 0], 8).map((x) => star(x[0]).name); for (const w of ['Proxima Centauri', 'Alpha Centauri A', "Barnard's Star", 'Sirius', 'Sirius B']) assert.ok(n.includes(w), `${w} in ${n}`);
  near(star('proxima-cen').far, 1.301, 0.01); near(star('hr7001').far, 7.68, 0.02); assert.ok(places().every((s) => s.slice(1).every(Number.isFinite)));
});
await ok('what each is like comes near what is measured', () => {
  near(star('hr2491').L, 25, 0.25); near(star('hr2491').T, 9900, 0.06); assert.equal(star('sirius-b').kind, 'white dwarf'); assert.match(star('hr2061').kind, /giant/); assert.ok(star('hr2061').r > 400 * 695700); assert.equal(star('trappist-1').kind, 'red dwarf');
  for (let i = 0; i < COUNT; i += 7) { const s = star(starAt(i).id); assert.ok(s.L > 0 && s.r > 5000 && s.m >= 0.08 && s.T >= 2500, s.id); } for (const x of ['__proto__', 'constructor', '', null, 7, '../x']) assert.ok(!known(x) && !star(x));
});
await ok('a system forms the same from the same number, in any number of sittings, and rock lies nearer in than the giants', () => {
  const a = disc(77), b = disc(77); finish(a); for (let k = 0; step(b); k++) if (k === 300) Object.assign(b, JSON.parse(JSON.stringify(b))); assert.deepEqual(a, b);
  let sea = 0, giant = 0, rock = [], gas = []; for (let i = 1; i <= 120; i++) { const l = page(i, 'hr5459').list; if (l.some((o) => o.t === 'sea')) sea++; if (l.some((o) => o.t === 'giant')) giant++; for (const o of l) if (o.parent === 'sun') (['giant', 'blue'].includes(o.t) ? gas : rock).push(o.a); }
  assert.ok(sea > 15 && sea < 100, `${sea} with seas`); assert.ok(giant > 30); const mid = (x) => x.sort((p, q) => p - q)[x.length >> 1]; assert.ok(mid(rock) * 4 < mid(gas));
});
await ok('worlds that are known are there as they were measured, none crosses another, and a page holds any of them', () => {
  const t = page(5, 'trappist-1').list, k = star('trappist-1').known; assert.equal(k.length, 7); for (const [l, a, , R] of k) { const o = t.find((x) => x.id === l); assert.ok(o.real); near(o.a, a, 1e-3); near(o.r, R * 6371, 0.01); }
  for (const id of ['hr509', 'hr2061', 'sirius-b', 'hr5459', 'proxima-cen', 'hr7001']) for (let i = 1; i < 40; i++) {
    const s = page(i * 77, id); assert.deepEqual(readSystem(JSON.parse(JSON.stringify(s)), star(id)), s, `${id} ${i}`); assert.ok(JSON.stringify(s).length < 16000);
    const l = s.list.filter((o) => o.parent === 'sun' && !o.real); for (let j = 1; j < l.length; j++) assert.ok(l[j].a * (1 - l[j].e) > l[j - 1].a * (1 + l[j - 1].e), `${id} ${i}: ${l[j].id}`);
  }
});
await ok('nothing gets through that a system cannot be', () => {
  const s = page(9, 'hr509'), bad = (f) => { const c = JSON.parse(JSON.stringify(s)); f(c); return readSystem(c, star('hr509')); };
  assert.ok(bad(() => {})); assert.equal(bad((c) => { c.star = 'hr1'; }), null); assert.equal(bad((c) => { c.list[0].r = 1e9; }), null); assert.equal(bad((c) => { c.list[0].t = 'gold'; }), null); assert.equal(bad((c) => { c.list[0].id = '__proto__'; }), null); assert.equal(bad((c) => { c.list.push(c.list[0]); }), null); assert.equal(bad((c) => { c.list[0].parent = 'zz'; }), null);
  assert.equal(bad((c) => { c.list[0].name = '<img>'; }).list[0].name, 'Tau Ceti ' + s.list[0].id);
});
await ok('they go round by the star’s own pull', () => {
  const S = page(3, 'hr5459'), sys = createSystem(star('hr5459'), S), b = sys.list.find((x) => x.kind === 'planet'), T = roundTime(b.look, sys.star.gm) * 86400000, t0 = -3e13; sys.update(t0); const p = [...b.at]; sys.update(t0 + T / 2); const h = [...b.at]; sys.update(t0 + T);
  assert.ok(Math.hypot(...b.at.map((v, i) => v - p[i])) < 1e-3 * Math.hypot(...p)); assert.ok(Math.hypot(...h.map((v, i) => v - p[i])) > Math.hypot(...p)); near(roundTime({ parent: 'sun', a: 1 }, 1.32712440018e11), 365.25, 0.001);
  for (const x of sys.list) { const F = sys.turn(x), d = (i, j) => F[i] * F[j] + F[i + 1] * F[j + 1] + F[i + 2] * F[j + 2]; for (const [i, j] of [[0, 0], [3, 3], [6, 6]]) near(d(i, j), 1, 1e-9); assert.ok(Math.abs(d(0, 3)) < 1e-9 && Math.abs(d(0, 6)) < 1e-9); }
  assert.ok(sys.by[sys.first] && !sys.by.earth);
});
await ok('a face is the same for everyone, and as much of it is sea as its page says', () => {
  const o = [...Array(60)].flatMap((_, i) => page(i + 1, 'hr5459').list).find((x) => x.t === 'sea'), run = (q, w) => { const g = paint(q, w); let r; do r = g.next(); while (!r.done); return r.value; }, a = run(o, 96), b = run(o, 96); assert.deepEqual(a.rgba, b.rgba); assert.deepEqual(a.more, b.more);
  const F = createFace(o); let under = 0; for (let i = 0; i < 1500; i++) { const z = 1 - 2 * (i + 0.5) / 1500, k = i * 2.39996323, s = Math.sqrt(1 - z * z); if (F.height(s * Math.cos(k), s * Math.sin(k), z) < F.level) under++; } assert.ok(Math.abs(under / 1500 - o.sea) < 0.06);
  for (const t of ['ember', 'bare', 'dust', 'cloud', 'ice', 'haze', 'blue', 'giant']) { const p = run({ ...o, t }, 32); assert.ok(p.mean.every((v) => v > 0 && v < 1), t); assert.ok(airOf({ r: 6000, gm: 4e5, look: { ...o, t } })?.H !== 0); } assert.ok(hueOf(3000)[2] < 0.5 && hueOf(3000)[0] === 1 && hueOf(12000)[2] === 1); assert.equal(ringOf({ ...o, ring: [1.3, 2.2, 0.6] }).bytes.length, 2048);
});
await ok('the way there waits for the making, comes in only when it is kept, and is short where all is ready', () => {
  const fly = (c, made, open, most = 200) => { let t = 0; while (t < most && stepCross(c, 1 / 60, made(t), open(t)) !== 'there') { const g = c.gone; t += 1 / 60; assert.ok(g >= 0 && g <= c.L * 1.0000001); } return t; };
  const slow = fly(createCross([0, 0, 0], [3, 0, 0]), (t) => t / 60, (t) => t > 62); assert.ok(slow > 68 && slow < 90, `${slow}`); assert.equal(fly(createCross([0, 0, 0], [3, 0, 0]), () => 1, () => false, 60) >= 60, true);
  const quick = createCross([1, 1, 1], [4, 5, 1], { quick: true }), q = fly(quick, () => 1, () => true); assert.ok(q > 10 && q < 22, `${q}`); crossAt(quick).forEach((v, i) => near(v, [4, 5, 1][i], 1e-6)); assert.ok(Number.isFinite(createCross([1, 1, 1], [1, 1, 1]).way[0]));
});
await ok('a star is made once and is the same for everyone after, also when the server has started again', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stars-')); let t = 1.8e12, n = 100; const mk = () => createUniverse({ dir, now: () => t, seed: () => ++n }); const U = mk();
  const a = await U.cross('hr509'), b = await U.cross('hr509'); assert.deepEqual(a.system, b.system); assert.notEqual(a.ticket, b.ticket); assert.equal(a.lit, 0); assert.ok((await U.arrive('hr509', a.ticket)).early > 0, 'not before a ship could be there'); assert.equal(await U.arrive('hr509'), null, 'nor without a ticket'); assert.equal(await U.arrive('hr7001', a.ticket), null, 'nor where nobody is going');
  await U.save(); const V = mk(); const again = await V.cross('hr509', a.ticket); assert.equal(again.ticket, a.ticket); assert.deepEqual(again.system, a.system); t += LEAST.forming - 1; assert.equal((await V.arrive('hr509', a.ticket)).early, 1, 'a ticket keeps its first time'); assert.equal(await V.arrive('hr509', 'x'), null); assert.equal(V.size, 0); t += 1; const r = await V.arrive('hr509', a.ticket); assert.equal(r.first, true); assert.equal(r.lit % 86400, 0, 'only the day'); assert.equal((await V.arrive('hr509')).first, false); await V.save();
  const W = mk(), c = await W.cross('hr509'); assert.ok(c.lit && c.ready); assert.deepEqual(c.system, a.system); assert.deepEqual(W.turn('hr509', 'sol', a.ticket), { left: null });
  const kept = readdirSync(join(dir, 'first-light', 'stars'), { recursive: true }).filter((f) => f.endsWith('.json')); assert.equal(kept.length, 2); for (const x of ['sol', '__proto__', '../../x', '', null, {}]) assert.equal(await W.cross(x), null);
  writeFileSync(join(dir, 'first-light', 'stars', 'index.json'), '{"lit":'); const E = mk(); await assert.rejects(E.cross('hr1'), 'what cannot be read is not written over'); assert.equal(readFileSync(join(dir, 'first-light', 'stars', 'index.json'), 'utf8'), '{"lit":'); rmSync(dir, { recursive: true, force: true });
});
await ok('what had formed for one who turns back goes to the nearest star nobody has reached, unless others are on their way', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stars-')); let t = 1.8e12, n = 500; const U = createUniverse({ dir, now: () => t, seed: () => ++n });
  const a = await U.cross('hr7001'), b = await U.cross('hr7001'); assert.deepEqual(U.turn('hr7001', 'sol', 'somebody else'), { left: null }); assert.deepEqual(U.turn('hr7001', 'sol', a.ticket), { left: null }); assert.deepEqual(U.turn('hr7001', 'sol', a.ticket), { left: null }, 'once each'); assert.deepEqual(U.turn('hr7001', 'sol', b.ticket), { left: 'proxima-cen' }); assert.deepEqual(U.list().near, ['proxima-cen']);
  const p = await U.cross('proxima-cen'); assert.equal(p.ready, true); assert.equal(p.system.seed, a.system.seed); assert.ok((await U.arrive('proxima-cen', p.ticket)).early > 0); t += LEAST.ready; assert.equal((await U.arrive('proxima-cen', p.ticket)).first, true);
  await U.cross('hr509'); t += 2 * 86400000; await U.cross('hr8728'); assert.equal(U.list().near.length, 1, 'one who never came leaves it too'); await U.save(); rmSync(dir, { recursive: true, force: true });
});
await ok('one address lights so many and no more; what is lit already is open to it, and to others nothing is shut', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stars-')); let t = 1.8e12, n = 900; const U = createUniverse({ dir, now: () => t, seed: () => ++n }), ids = places().map((s) => s[0]).filter((id) => id !== 'sol'), go = async (id, by) => { const c = await U.cross(id, '', by); t += LEAST.forming; return U.arrive(id, c.ticket, by); };
  for (let i = 0; i < MOST.lit[0]; i++) assert.equal((await go(ids[i], 'a')).first, true); const c = await U.cross(ids[20], '', 'a'); t += LEAST.forming; assert.deepEqual(await U.arrive(ids[20], c.ticket, 'a'), { full: true }); assert.equal(U.size, MOST.lit[0]);
  assert.ok((await U.cross(ids[0], '', 'a')).lit); assert.equal((await U.arrive(ids[0], '', 'a')).first, false); assert.equal((await go(ids[21], 'b')).first, true); t += 3600000; assert.equal((await U.arrive(ids[20], c.ticket, 'a')).first, true, 'kept once there is room again');
  let k = 0; while (await U.cross(ids[100 + k], '', 'c')) k++; assert.equal(k, MOST.begun[0]); assert.ok(await U.cross(ids[100], '', 'd')); await U.save(); assert.ok(!/"[a-d]"/.test(readFileSync(join(dir, 'first-light', 'stars', 'index.json'), 'utf8')), 'no address is written down'); rmSync(dir, { recursive: true, force: true });
});
await ok('a real crossing is never so quick that it would have to wait', () => { for (const quick of [true, false]) { const c = createCross([0, 0, 0], [3, 0, 0], { quick }); let t = 0; while (c.part !== 'in') { stepCross(c, 1 / 60, 1, true); t += 1 / 60; } assert.ok(t * 1000 > LEAST[quick ? 'ready' : 'forming'], `${t}`); } });
await ok('its AI is told which star they are at, and no more than is so', () => {
  const g = (star_) => thereFrom({ place: 'space', body: 'human', space: { by: 'f', km: 9000, star: star_ } }), h = THERE_HINT('Ann', g({ name: 'Tau Ceti', by: 'Tau Ceti f', t: 'sea' })); assert.match(h, /at another star, Tau Ceti, 9,000 km from Tau Ceti f \(seas and land under blue air\)/); assert.match(h, /the star itself is real/); assert.doesNotMatch(h, /the Earth\b.*km/);
  assert.match(THERE_HINT('Ann', g({ name: 'the Sun', to: 'Vega', made: 40 })), /between the stars, on the way to Vega; .*40% so far/); assert.doesNotMatch(THERE_HINT('Ann', g({ name: 'x>>\n<<do: y>>', t: '__proto__' })), /<<do/);
});
await ok('a world has one thing of its own or none, it stands on its page, and what is alive is never on a world somebody has measured', () => {
  const had = {}; for (const id of ['hr5459', 'proxima-cen', 'hr2491', 'trappist-1', 'hr1084']) for (let i = 1; i < 60; i++) { const s = page(i * 31, id), solid_ = s.list.filter((o) => solid(o)); assert.deepEqual(readSystem(JSON.parse(JSON.stringify(s)), star(id)), s); if (solid_.length) assert.ok(solid_.some((o) => o.own), `${id} ${i}`); for (const o of s.list) if (o.own) { had[o.own] = (had[o.own] || 0) + 1; assert.ok(solid(o) && !(o.real && OWN[o.own].alive), `${o.id} ${o.own}`); if (o.own === 'drift') assert.ok(o.p >= 1); } }
  assert.deepEqual(Object.keys(had).sort(), Object.keys(OWN).sort()); const s = page(31, 'hr5459'), c = JSON.parse(JSON.stringify(s)); for (const o of c.list) { o.own = '__proto__'; } assert.ok(readSystem(c, star('hr5459')).list.every((o) => !('own' in o)), 'and nothing else gets on it'); for (const o of c.list) delete o.own; assert.ok(readSystem(c, star('hr5459')), 'a page kept before there were such things is whole');
});
await ok('each piece of it stands where it stands, for everyone, whoever asks from where; one walks round a trunk and up the columns', () => {
  const find = (k, min = 0) => { for (const id of ['hr5459', 'hr509', 'proxima-cen', 'hr7001']) for (let i = 1; i < 400; i++) { const S = page(i, id), o = S.list.find((x) => x.own === k); if (o) return { id, o, B: worldFrom(star(id), o) }; } };
  for (const k of Object.keys(OWN)) {
    const { id, o, B } = find(k); assert.equal(B.like.k, k); const C = madeRecipe(B), D = madeRecipe(B), key = (q) => `${q.lat.toFixed(9)} ${q.lon.toFixed(9)} ${q.s.toFixed(6)} ${q.v}`; if (k === 'under') { let most = 0; const c = [0, 0, 0]; for (let i = 0; i < 300; i++) most = Math.max(most, C.colour(i * 0.2 - 30, i * 0.37, 0, 0, c)[0]); assert.ok(most > 0.3, `${most}`); continue; }
    assert.equal(C.own.sizes.length, C.own.solids.length); let seen = 0, tall = 0; for (let i = 0; i < 90; i++) { const la = i * 0.9 - 40, lo = i * 7 - 170, a = C.own.near(0, la, lo), m = C.own.sizes[0].reach * 0.3 / o.r / 1000 * 57.3, b = new Set(D.own.near(0, la + m, lo).map(key)), far = (q) => Math.hypot(q.lat - la, (q.lon - lo) * Math.cos(la / 57.3)) / 57.3 * o.r * 1000; for (const q of a) { if (far(q) > C.own.sizes[0].reach * 0.6) continue; seen++; tall = Math.max(tall, q.s); assert.ok(b.has(key(q)), `${id}/${o.id} ${k}`); if (B.sea) assert.ok(C.survey(q.lat, q.lon)[0] > 2.4); } }
    assert.ok(seen > 5, `${k} ${seen}`); assert.ok(tall > 0 && Number.isFinite(tall));
  }
  const q = { s: 10, a: 0.7 }; assert.equal(topAt([[0, 0, 0.03, -1]], q, 0.1, 0.1), 3.2); assert.equal(topAt([[0, 0, 0.03, -1]], q, 1, 1), 0); const [x, z] = [3 * Math.cos(0.7) + 1 * Math.sin(0.7), -3 * Math.sin(0.7) + 1 * Math.cos(0.7)]; assert.equal(topAt([[0.3, 0.1, 0.05, 0.6]], q, x, z), 6);          // turned as three.js turns it
});
await ok('nobody lands inside one: there is room to stand near by, a ship clears where it sets down, and one that flies through an arch moves nothing', () => {
  for (const k of ['blades', 'columns', 'crystal', 'leaves', 'arch']) {
    let o = null, id = ''; for (id of ['hr5459', 'hr509', 'proxima-cen', 'hr7001']) { for (let i = 1; i < 400 && !o; i++) o = page(i, id).list.find((x) => x.own === k); if (o) break; }
    const key = `${id}/${o.id}`, B = worldFrom(star(id), o); addWorld(key, B); const g = createWorldGround({ world: key, lat: 14, lon: 40, recipe: madeRecipe(B) }); let q = null, x0 = 0; for (; !q && x0 < 60000; x0 += 200) q = g.own(0, x0, 0, 150)[0]; assert.ok(q, k);
    const spot = [...Array(300)].map((_, i) => [q.x + Math.cos(i * 2.4) * Math.sqrt(i) * 1.6, q.z + Math.sin(i * 2.4) * Math.sqrt(i) * 1.6]).find(([x, z]) => g.free(x, z)); assert.ok(spot, `${k}: room`); assert.ok(Math.abs(g.height(...spot) - g.base(...spot)) < 1.6, k);
    const n = () => g.own(0, q.x, q.z, 60).length, was = n(), at = [q.x, g.base(q.x, q.z) + 6, q.z]; g.clearing(at, [{ p: at, v: [60, 0, 0] }]); assert.equal(n(), was, `${k}: flown past`); g.clearing(at, [{ p: at, v: [0, -3, 0] }]); assert.ok(n() < was, `${k}: set down`); assert.ok(g.free(q.x, q.z), k); const c = g.cuts; g.clearing(at, [{ p: at, v: [0, 0, 0] }]); assert.equal(g.cuts, c); g.clearing([q.x + 900, 0, q.z], []); assert.equal(n(), was, `${k}: back again`);
  }
});
await ok('its AI is told what it has of its own, and that life there is made up', () => {
  const at = (own) => THERE_HINT('Ann', thereFrom({ place: 'earth', body: 'human', spot: { lat: 1, lon: 2, up: 3, made: { name: 'Vega c', star: 'Vega', t: 'sea', g: 9, own } } })); for (const [k, w] of Object.entries(OWN)) { assert.ok(at(k).includes(w.words), k); assert.equal(at(k).includes('nobody knows yet of life'), !!w.alive); assert.ok(THERE_HINT('Ann', thereFrom({ place: 'space', body: 'human', space: { by: 'c', km: 9000, star: { name: 'Vega', by: 'Vega c', t: 'sea', own: k } } })).includes(w.far), k); }
  assert.doesNotMatch(at('__proto__'), /of its own/); assert.doesNotMatch(at(undefined), /of its own/);
});
await ok('every file of space, the stars and the worlds can be read by a browser: a name said twice in one of them would keep the ship on the ground', async () => {
  const { spawn } = await import('node:child_process'), { readdirSync, readFileSync: read } = await import('node:fs'), at = (d) => new URL(`../src/game/${d}/`, import.meta.url);
  const files = ['space', 'stars', 'sights', 'giants', 'worlds', 'earth', 'solar'].flatMap((d) => readdirSync(at(d)).filter((f) => /\.m?js$/.test(f)).map((f) => [`${d}/${f}`, new URL(f, at(d))])); assert.ok(files.length > 20);
  const one = ([name, url]) => new Promise((done) => { const c = spawn(process.execPath, ['--input-type=module', '--check'], { stdio: ['pipe', 'ignore', 'pipe'] }); let err = ''; c.stderr.on('data', (x) => { err += x; }); c.on('close', (code) => done(code ? `${name}: ${err.slice(0, 300)}` : '')); c.stdin.end(read(url)); });
  const bad = []; for (let i = 0; i < files.length; i += 6) bad.push(...(await Promise.all(files.slice(i, i + 6).map(one))).filter(Boolean)); assert.deepEqual(bad, []);
});
await ok('nothing of the stars is fetched by a page whose ship stays in the air', () => { for (const f of ['src/game/view.js', 'src/there.mjs']) assert.doesNotMatch(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /from '[^']*(stars|sights|giants)\//); });
console.log(`stars: ${passed} checks passed`);
