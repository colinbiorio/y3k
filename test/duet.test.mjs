// A DUET (src/duet.js): two bodies on one stage, each written by its own mind. What matters most: nothing is asked before they
// say yes, the one who comes is told nothing of the person, each is shown the other, and when it is over both have stopped.
// Run: node test/duet.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { duetSystem, duetWith, flowAsk, flowSystem } from '../flow.mjs';
import { GOD_IDS, godName, godSelf } from '../src/gods.mjs';
import { eyeAt, moteAt, readHolo } from '../src/holo.mjs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.window = {};
const { COMING, createHoloFlow } = await import('../src/holo-flow.js'), { besideThem, createDuet, eyeOn, partnerOf } = await import('../src/duet.js');
let n = 0; const ok = (name, f) => { const r = f(); n += 1; return r?.then?.(() => n); };

ok('who comes', () => {
  assert.equal(partnerOf('nedjem'), 'nedjem'); assert.equal(partnerOf(' With GERU please'), 'geru'); assert.equal(partnerOf('', 0), GOD_IDS[0]); assert.equal(partnerOf('', 0.9999), GOD_IDS.at(-1)); assert.ok(GOD_IDS.includes(partnerOf('nobody', 1)));
  assert.equal(duetWith('zeus'), null); assert.equal(duetWith('__proto__'), null); assert.equal(duetWith('ashat').name, 'Ashat'); });
ok('what each is told', () => {
  for (const id of GOD_IDS) { const s = duetSystem({ god: id, name: 'Orion' }); assert.ok(s.includes(godSelf(id)) && s.includes('Orion') && /ox, oy, oz/.test(s)); assert.doesNotMatch(s, /undefined|\$\{|How you speak|keep: at most/); }
  const l = flowSystem({ name: 'Orion', handle: 'orion', host: 'wren', memory: 'they like rain', duet: duetWith('geru') }); assert.match(l, /Geru, a /); assert.match(l, /they like rain/); assert.doesNotMatch(l, /undefined|\$\{/);
  assert.match(flowAsk({ duet: { name: 'Geru', beside: '' } }), /on the way and not here yet/); assert.match(flowAsk({ duet: { name: 'Orion', guest: true, beside: 'scene 9s: a net', turn: true } }), /a net[\s\S]*Answer it at once/); });
ok('the one who comes is told nothing of the person', () => {
  const at = src('server.mjs'), i = at.indexOf("reqPath === '/api/flow'"), way = at.slice(i, i + 6000);
  assert.match(way, /guest \? duetSystem\(\{ god: pair\.id, name: pres\.name, rooms \}\)/); assert.match(way, /fresh: guest \? '' :/); assert.match(way, /host: guest \? 'Somebody' :/); assert.match(way, /Array\.isArray\(b\.said\) && !guest/);
  assert.match(src('src/holo-flow.js'), /said: guest \? \[\] : said\(\)/); assert.doesNotMatch(src('src/duet.js'), /fetch\(|localStorage|indexedDB/); });
ok('the other, second for second', () => {
  const a = [{ text: 'scene 16s: a\n  eye 1, 2, 3\n  x += 1', at: -4, seconds: 16 }, { text: 'scene 17s: b', at: 12, seconds: 17 }, { text: 'scene 9s: c', at: 29, seconds: 9 }];
  const t = besideThem(a, 0); assert.match(t, /As you begin, and until second 12 \(it has been on for 4\):\nscene 16s: a\n  x \+= 1\nFrom second 12 to 29:\nscene 17s: b/); assert.doesNotMatch(t, /eye/);
  assert.doesNotMatch(besideThem(a, 13), /: a\n/); assert.equal(besideThem([], 0), ''); });
ok('where the other is, live', () => {
  const h = readHolo('scene 9s\n  x = ox + 1\n  y = oy\n  z = oz', {}); assert.deepEqual(h.odd, []);
  const m = moteAt(h.scenes[0].lines, {}, { id: 5, count: 100, t: 1, seconds: 9, at: { x: 0, y: 0, z: 0, part: 0, c: [1, 1, 1] }, sense: { ox: 3, oy: -2, oz: 1 } }); assert.deepEqual([m.x, m.y, m.z].map((v) => Math.round(v)), [4, -2, 1]);
  assert.deepEqual(readHolo('scene 9s\n  ox = 2\n  x = ox', {}).odd, [], 'a name of somebody’s own by that word is still theirs'); assert.deepEqual(readHolo(COMING, {}).odd, []); });
ok('one eye keeps both in the picture, and goes slowly', () => {
  let was = null;
  for (let t = 0; t < 400; t += 0.5) { const a = { at: [-7, 0, 0], wide: 3 }, b = { at: [7, 2, -2], wide: 4 }, e = eyeAt(eyeOn(t, a, b), 0, {}); assert.ok(e.dist > 17 && e.dist < 35);
    for (const o of [a, b]) { const v = o.at.map((x, i) => x - e.at[i]), [r, u, k] = e.q, d = (q) => q.reduce((s, x, i) => s + x * v[i], 0); assert.ok(-d(k) > 5); assert.ok(Math.abs(d(r) / -d(k)) < 0.62 && Math.abs(d(u) / -d(k)) < 0.4, `out of it at ${t}`); }
    if (was) assert.ok(Math.hypot(...e.at.map((x, i) => x - was[i])) < 0.5); was = e.at; } });

// ---- the two of them, on stages of cardboard
const SCENES = 'scene 16s: one\n  x += sin(t)\nscene 16s: two\n  y += sin(t)\nscene 16s: three\n  z += sin(t)\n';
function rig({ answer = 'yes', reply = () => SCENES } = {}) {
  let clock = 0; const asks = [], asked = [], notes = [], beats = new Map(); let id = 0;
  const node = () => ({ className: '', dataset: {}, style: {}, append() {}, setAttribute() {}, addEventListener() {}, hidden: false });
  const doc = { hidden: false, createElement: node, addEventListener() {}, body: { append() {}, classList: { add() {}, remove() {}, toggle() {} } } };
  const stage = () => ({ film: null, time: 0, k: 0, at: 0, from: 0, held: 0, slack: 0, playing: true, able: () => true, warm() {}, get on() { return !!this.film; }, load: async (holo) => ({ holo, free() {} }), show(k, f, tick) { this.film = k; this.tick = tick; }, carryOne: () => null, leave() { this.film = null; }, hear() {},
    follow(old, piece) { const list = old.holo.scenes, j = list.indexOf(piece.holo.scenes[0]); if (j < 0) return null; const scenes = [...list.slice(0, j), ...piece.holo.scenes]; return (this.film = { free() {}, holo: { scenes, get seconds() { return scenes.reduce((m, s) => m + s.seconds, 0); } } }); } });
  globalThis.fetch = async (url, o) => { const b = JSON.parse(o.body); asks.push(b); const r = reply(b); if (typeof r === 'object') return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
    return new Response(`event: scene\ndata: ${JSON.stringify({ add: r })}\n\nevent: done\ndata: {}\n\n`, { headers: { 'content-type': 'text/event-stream' } }); };
  globalThis.setInterval = (f) => { beats.set(++id, f); return id; }; globalThis.clearInterval = (k) => beats.delete(k);
  const a = stage(), b = { stage: stage(), seen: { a: { at: [0, 0, 0], wide: 5 }, b: { at: [7, 0, 0], wide: 2 } } };
  const duet = createDuet({ consent: async (name) => { asked.push(name); return answer === 'yes' ? 'once' : null; }, stage: a, second: () => b, note: (t) => notes.push(t), now: () => clock * 1000, makeFlow: (s, more) => createHoloFlow({ stage: s, fields: () => ({}), said: () => [{ role: 'user', content: 'a secret' }], note: (t) => notes.push(t), here: () => true, doc, now: () => clock * 1000, ...more }) });
  const settle = () => new Promise((r) => setTimeout(r, 25));
  return { duet, a, b: b.stage, asks, asked, notes, beats, settle, at: async (s) => { clock = s; for (const f of [...beats.values()]) f(); await settle(); } };
}
const real = [globalThis.setInterval, globalThis.clearInterval];
{ const r = rig({ answer: 'no' }); assert.equal(await r.duet.start('geru'), false); await r.settle(); assert.equal(r.asks.length, 0, 'nothing before a yes'); assert.deepEqual(r.asked, ['Geru']); assert.ok(!r.duet.on && !r.beats.size); n += 1; }
{ const r = rig(); assert.ok(await r.duet.start('geru')); await r.settle(); await r.settle();
  assert.equal(r.asks.length, 2, 'their own AI first, and then the one who comes'); const [x, y] = r.asks;
  assert.deepEqual([x.duet.with, x.duet.part, x.duet.beside], ['geru', 'first', '']); assert.equal(y.duet.part, 'guest'); assert.match(y.duet.beside, /scene 16s: one/); assert.deepEqual(y.said, []); assert.equal(y.fresh, ''); assert.equal(x.said.length, 1);
  assert.ok(r.a.on && r.b.on && r.a.lens && r.b.lens); await r.at(2); assert.equal(r.asks.length, 2, 'and then it waits');
  r.duet.said('be the sea'); await r.settle(); await r.settle(); const [p, q] = r.asks.slice(2); assert.equal(p.fresh, 'be the sea'); assert.equal(q.duet.part, 'guest'); assert.equal(q.duet.turn, true, 'what they said is answered, and the answer is answered'); assert.doesNotMatch(JSON.stringify(q), /be the sea|a secret/);
  r.duet.stop(); await r.settle(); assert.ok(!r.duet.on && !r.a.on && !r.b.on, 'both have left'); const was = r.asks.length; for (const s of [60, 400]) await r.at(s); assert.equal(r.asks.length, was, 'and nothing more is asked'); n += 2; }
{ const r = rig({ reply: (b) => (b.duet.part === 'guest' ? { available: false, why: 'key' } : SCENES) }); await r.duet.start('nedjem'); await r.settle(); await r.settle();
  assert.ok(r.duet.on && r.a.on && !r.b.on, 'she could not come, and it goes on alone'); assert.match(r.notes.at(-1), /Nedjem has gone back/); r.duet.stop(); n += 1; }
[globalThis.setInterval, globalThis.clearInterval] = real;
console.log(`${n} checks passed.`); process.exit(0);
