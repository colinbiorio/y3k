// "TAKE ME SOMEWHERE BEAUTIFUL" (src/show.mjs, src/game/space/lead.mjs; GAME.md "It is your guide")
import assert from 'node:assert/strict';
import { BEEN_KEY, SAY_MAX, SHOWS, SHOW_HINT, SHOW_IDS, parseShow, readBeen, showFrom, shownAt, toldFrom, toldOf } from '../src/show.mjs';
import { bodyOf, phaseOf, vantage, waysFrom } from '../src/game/space/lead.mjs';
import { createSol, sunSeen } from '../src/game/space/sol.mjs';
import { dot, len, sub, unit } from '../src/game/space/flight.mjs';
import { readSight } from '../src/game/sights/sights.mjs';
import { thereFrom, thereOf } from '../src/there.mjs';
import { readsIn, scrubTags } from '../src/tags.mjs';
let n = 0; const ok = (name, f) => { f(); n += 1; console.log('ok', name); };
const sys = createSol(), MS = Date.UTC(2027, 0, 1), deg = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) * 180 / Math.PI;

ok('each place has one way of being come to, and it is there', () => {
  for (const id of SHOW_IDS) {
    const s = SHOWS[id]; assert.equal(['on', 'by', 'deep', 'sight', 'place'].filter((k) => s[k]).length, 1, id); assert.ok(s.name && (s.is || s.also), id); assert.match(id, /^[a-z]{2,16}$/);
    if (s.sight) assert.ok(readSight(s.sight), id); else assert.ok(sys.by[bodyOf(s)], id);
    if (s.on) for (const k of ['lat', 'lon', 'to', 'high', 'pitch']) assert.ok(Number.isFinite(s[k]), `${id} ${k}`);
    assert.doesNotMatch(s.name + (s.is || ''), /—/);
  }
});
ok('a reply asks for a place of the list, and its words for the arrival come clean', () => {
  assert.deepEqual(parseShow('Come. <<take: earthrise | There. Everyone you know is in that.>>'), { id: 'earthrise', say: 'There. Everyone you know is in that.' });
  assert.deepEqual(parseShow('<<take:Saturn>>'), { id: 'saturn', say: '' });
  for (const s of ['', null, 'take: saturn', '<<take: narnia | x>>', '<<take: constructor | x>>', '<<take: __proto__>>', '<<take: saturn']) assert.equal(parseShow(s), null, String(s));
  assert.equal(showFrom({ id: 'saturn', say: 'x'.repeat(999) }).say.length, SAY_MAX); assert.equal(showFrom({ id: 'saturn', say: 'a <<built: x>> b' }).say, 'a b'); assert.equal(showFrom({ id: 'toString' }), null); assert.deepEqual(parseShow('Of course. <<take: stay>>'), { id: 'stay', say: '' }); assert.equal(toldFrom({ lead: { id: 'stay' } }).lead, undefined);
  assert.deepEqual(readsIn('Yes. <<take: fuji | Look.>>').take, { id: 'fuji', say: 'Look.' }); assert.equal(scrubTags('Yes. <<take: fuji | Look.>>').trim(), 'Yes.');
});
ok('where one stands is outside the world, and sees what it is for', () => {
  for (const d of [0, 40, 200, 3000]) {
    sys.update(MS + d * 864e5);
    for (const id of SHOW_IDS.filter((x) => SHOWS[x].by)) {
      const s = SHOWS[id], b = sys.by[s.by], v = vantage(sys, s); assert.ok(len(v.rel) > b.r * 1.02, id); assert.ok(Math.abs(len(v.look) - 1) < 1e-9 && v.rel.every(Number.isFinite), id);
      if (s.phase) { assert.ok(Math.abs(phaseOf(b, v.rel) - s.phase) < 1, `${id} ${phaseOf(b, v.rel)}`); assert.ok(deg(v.look, v.rel.map((x) => -x)) < 8, id); }
      if (s.rise) { const p = v.rel, e = sub(sys.by[s.rise].at, b.at.map((x, i) => x + p[i])), over = 90 - deg(p, e) + Math.acos(b.r / len(p)) * 180 / Math.PI; assert.ok(over > s.above - 1.5 && over < s.above + 1.5, `${id} ${over}`); assert.ok(deg(v.look, e) < 6, id); }
      if (s.before) { const J = sys.by[s.before], at = b.at.map((x, i) => x + v.rel[i]); assert.ok(deg(sub(J.at, at), sub(b.at, at)) < 34, id); assert.ok(len(sub(J.at, at)) > len(sub(b.at, at)), id); }
    }
    const S = sys.by.saturn, v = vantage(sys, SHOWS.nightside); assert.ok(sunSeen(S.at.map((x, i) => x + v.rel[i]), S) >= 0);
  }
});
ok('the way is as long as light takes, and the night is told', () => {
  const a = waysFrom('earth', MS); assert.ok(a.way.fuji < 1 && a.way.earthrise < 1); assert.ok(a.way.saturn > 60 && a.way.saturn < 95, a.way.saturn); assert.ok(a.way.neptune > 230 && a.way.neptune < 262); assert.ok(a.way.nebula < 2);
  assert.ok(waysFrom('saturn', MS).way.nightside < 1); assert.ok(waysFrom('', MS).way.earthrise < 12); assert.ok(waysFrom('nonsense', MS).way.saturn > 60);
  let dark = 0; for (let i = 0; i < 20; i++) dark += waysFrom('earth', MS + i * 4e6).dark.includes('enceladus'); assert.ok(dark > 2 && dark < 18, dark);
});
ok('where they are, where they have been, and where they stayed', () => {
  assert.deepEqual(shownAt({ place: 'island' }), ['island']); assert.deepEqual(shownAt({ place: 'earth', spot: { lat: 35.2, lon: 138.9 } }), ['fuji']); assert.deepEqual(shownAt({ place: 'earth', spot: { body: 'mars', lat: 35.2, lon: 138.9 } }), []);
  assert.deepEqual(shownAt({ place: 'space', by: 'saturn', far: 4, phase: 55 }), ['saturn']); assert.deepEqual(shownAt({ place: 'space', by: 'saturn', far: 5, phase: 130 }), ['nightside']); assert.deepEqual(shownAt({ place: 'space', by: 'jupiter', far: 1, phase: 40, bar: 3 }), ['jupiter', 'deep']);
  assert.deepEqual(shownAt({ place: 'space', by: '', sight: 'orion-nebula', spotIn: 'heart' }), ['nebula', 'trapezium']); assert.deepEqual(shownAt({ place: 'space', by: 'moon', far: 9 }), []); assert.deepEqual(shownAt({ place: 'space', by: 'mars', far: 3, phase: 50 }), ['mars']); assert.deepEqual(shownAt(null), []);
  const b = readBeen('{"fuji":400,"saturn":20,"io":4,"narnia":99,"deep":-3}'); assert.deepEqual(b, { fuji: 400, saturn: 20, io: 4 }); for (const x of ['', '[]', 'x', '7', null]) assert.deepEqual(readBeen(x), {});
  assert.deepEqual(toldOf(b), { been: ['fuji', 'saturn'], stayed: ['fuji'] }); assert.equal(BEEN_KEY, 'y3k.been');
});
ok('only ids of the list travel, by the page and at the site', () => {
  const t = thereFrom({ place: 'space', space: { by: 'moon', km: 5 }, show: { been: ['fuji', 'my secret', 4], stayed: 'fuji', lead: { id: 'saturn', there: 'yes', min: 1e9, say: 'x' }, path: [1] } });
  assert.deepEqual(t.show, { been: ['fuji'], stayed: [], lead: { id: 'saturn', there: false, min: 1e5 } }); assert.equal(toldFrom([]), null); assert.equal(thereFrom({ place: 'void' }).show, undefined);
  assert.deepEqual(thereOf({ place: 'void', show: toldOf({ io: 500 }) }).show, { been: ['io'], stayed: ['io'] });
});
ok('its AI is told the list, the times, and when to be quiet', () => {
  const { way, dark } = waysFrom('earth', MS), h = SHOW_HINT('Ann', { show: { been: ['io'], stayed: ['fuji'] } }, way, dark); for (const id of SHOW_IDS) assert.ok(h.includes(SHOWS[id].also ? `${id} (` : `- ${id}: `), id);
  assert.match(h, /- saturn: .*\((\d\d minutes|1\.\d hours)\)/); assert.match(h, /- fuji: .*stayed there a good while/); assert.match(h, /- io: .*they have been/); assert.doesNotMatch(h, /be quiet/); const lean = (k) => /let it be (\w+) or (\w+) this time/.exec(SHOW_HINT('Ann', { place: 'island', show: { been: ['fuji'], stayed: [] } }, way, dark, k)).slice(1), all = new Set(); for (let k = 0; k < 40; k++) { const [a, b] = lean(k); assert.notEqual(a, b); all.add(a); all.add(b); } assert.ok(all.size > 8 && !all.has('fuji') && !all.has('island') && !all.has('saturn'), [...all].join()); assert.ok(h.length < 6500, h.length);
  assert.match(SHOW_HINT('Ann', { show: { been: [], stayed: [], lead: { id: 'fuji', there: true, min: 3 } } }), /Now be quiet/); assert.match(SHOW_HINT('Ann', { show: { been: [], stayed: [], lead: { id: 'fuji', there: false, min: 0 } } }), /at this moment/); assert.equal(SHOW_HINT('Ann', {}), '');
});
console.log(`${n} checks passed.`);
