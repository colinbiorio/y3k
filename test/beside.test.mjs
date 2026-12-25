// IT WALKS WITH YOU (2026-12-24; src/game/beside.js, GAME.md): the person's own AI, in a body of light beside theirs.
// The drawing (beside-art.js, bodies/light.js) is looked at in a real browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBeside, tintsOf, hueTo, moodOf, SIDE, AHEAD, LEFT, CLEAR } from '../src/game/beside.js';
import * as CB from '../src/game/combat.js';
import { createBody } from '../src/game/body.js';
import { loadState, saveState, STATE_KEY } from '../src/game/state.js';
let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const D = 1 / 60;
const them = (o = {}) => ({ p: [0, 0, 0], v: [0, 0, 0], yaw: 0, grounded: true, flying: false, ...o });
const go = (b, body, secs, opts, each) => { for (let i = 0; i < secs * 60; i++) { for (const k of [0, 1, 2]) body.p[k] += body.v[k] * D; b.step(D, body, opts); each?.(); } };
const gap = (b, body) => Math.hypot(b.p[0] - body.p[0], b.p[2] - body.p[2]);
const facing = (b, x, z) => Math.cos(b.yaw - Math.atan2(x - b.p[0], z - b.p[2]));

ok('it stands at their right and a little ahead, whichever way they face', () => {
  for (const yaw of [0, 1.2, Math.PI, -2]) {
    const b = createBeside(), body = them({ yaw }); go(b, body, 2);
    const right = -Math.cos(yaw) * b.p[0] + Math.sin(yaw) * b.p[2], ahead = Math.sin(yaw) * b.p[0] + Math.cos(yaw) * b.p[2];
    assert.ok(Math.abs(right - SIDE) < 0.35 && Math.abs(ahead - AHEAD) < 0.35, `${yaw}: ${right} ${ahead}`);
  }
});
ok('it keeps up with them: running, and once they stop it comes to rest', () => {
  const b = createBeside(), body = them(); go(b, body, 1); body.v = [0, 0, 9]; let far = 0; go(b, body, 6, {}, () => { far = Math.max(far, gap(b, body)); });
  assert.ok(far < 6, 'never far behind: ' + far); assert.ok(facing(b, b.p[0], b.p[2] + 10) > 0.95, 'and faces the way it goes');
  body.v = [0, 0, 0]; go(b, body, 4); const at = [...b.p]; go(b, body, 2);
  assert.ok(gap(b, body) < 2.2 && Math.hypot(at[0] - b.p[0], at[2] - b.p[2]) < 0.05, 'still');
});
ok('left far behind, or first come to, it is simply there; with no time passing nothing moves', () => {
  const b = createBeside(), body = them(); b.step(0, body); assert.ok(b.p && gap(b, body) < 2);
  body.p = [LEFT * 3, 0, 0]; b.step(D, body); assert.ok(gap(b, body) < 2);
  const at = [...b.p]; body.p[0] += 3; b.step(0, body); assert.deepEqual(b.p, at);
});
ok('it turns to them when either speaks, to another who speaks, and to them after a while of quiet', () => {
  const b = createBeside(), body = them(); go(b, body, 2); assert.ok(facing(b, 0, 0) < 0.9, 'at first it looks where they look');
  go(b, body, 2, { speaking: true }); assert.ok(facing(b, 0, 0) > 0.98);
  go(b, body, 2, { other: [6, 6] }); assert.ok(facing(b, 6, 6) > 0.98);
  go(b, body, 2, { speaking: true, other: [6, 6] }); assert.ok(facing(b, 0, 0) > 0.98, 'the two of them first');
  const c = createBeside(); go(c, body, 9); assert.ok(facing(c, 0, 0) > 0.95);
});
ok('in a fight it stands behind them; in the air it is as high as they are; on land it stands on the ground', () => {
  const b = createBeside(), body = them(); go(b, body, 4, { fight: true }); assert.ok(b.p[2] < -0.7 && Math.cos(b.yaw) < -0.95, 'back to back');
  const c = createBeside(), up = them({ p: [0, 12, 0], flying: true, grounded: false }); go(c, up, 2); assert.ok(Math.abs(c.p[1] - 12) < 0.05 && c.flying);
  up.p[1] = 0; up.flying = false; up.grounded = true; go(c, up, 2); assert.ok(c.p[1] < 0.05 && !c.flying);
  const d = createBeside(), hill = (x) => 5 + x * 0.1, on = them({ p: [0, 5, 0] }); go(d, on, 2, { floor: hill }); assert.ok(Math.abs(d.p[1] - hill(d.p[0])) < 0.05);
  const e = createBeside(), hop = them({ p: [0, 0.8, 0], grounded: false }); go(e, them(), 1); go(e, hop, 0.5); assert.ok(e.p[1] < 0.05, 'a jump of theirs does not lift it');
});
ok('it never stands behind a picture they are looking at', () => {
  const b = createBeside(), body = them(); go(b, body, 4, { sheet: [0, 1] }); assert.ok(b.p[2] <= 1 - CLEAR + 0.32, String(b.p[2]));
});
ok('it goes with the origin when the numbers begin again', () => {
  const b = createBeside(), body = them(); go(b, body, 1); const at = [...b.p]; b.shift(500, 0, -200); assert.deepEqual(b.p, [at[0] - 500, at[1], at[2] + 200]); createBeside().shift(1, 1, 1);
});
ok('it wears the orb\'s colours, deeper where the world is pale, and any palette gives two colours', () => {
  const light = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return (Math.max(...c) + Math.min(...c)) / 2; };
  const all = [...read('src/body.js').matchAll(/key: '(\w+)'.*?preview: (\[[^\]]+\])/g)].map((m) => JSON.parse(m[2].replaceAll("'", '"')));
  assert.ok(all.length >= 10);
  for (const p of [...all, null, [], ['red', 3]]) for (const pale of [true, false]) { const t = tintsOf(p, pale); assert.ok(t.length === 2 && t.every((c) => /^#[0-9a-f]{6}$/.test(c)), JSON.stringify([p, t])); }
  for (const p of all) assert.ok(light(tintsOf(p, true)[1]) < 0.55 && light(tintsOf(p)[1]) > 0.65);
  const red = hueTo('#ff0000', 0.5, 0.3, 0.6); assert.ok(parseInt(red.slice(1, 3), 16) > parseInt(red.slice(3, 5), 16) + 100, 'the hue is kept');
});
ok('it feels what the orb feels: every mood of the orb is one this body can hold', () => {
  const own = read('src/game/bodies/light.js');
  for (const m of read('src/body.js').match(/export const MOODS = \{([\s\S]*?)\n\};/)[1].matchAll(/^ {2}(\w+):/gm)) assert.ok(own.includes(`  ${moodOf(m[1])}: { pulse:`), m[1]);
  assert.equal(moodOf('wondering'), 'listening'); assert.equal(moodOf(undefined), 'calm');
});
ok('they can walk alone: kept between visits, together at first', () => {
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(loadState(st).beside, true); saveState(st, { ...loadState(st), beside: false }); assert.equal(loadState(st).beside, false);
  m.set(STATE_KEY, '{"beside":"junk"}'); assert.equal(loadState(st).beside, true);
});
ok('the orb\'s feeling reaches the game, and the game asks nothing of a mind', () => {
  assert.ok(read('src/social.js').includes('heart: () => body.heart()')); assert.ok(read('src/game/gate.js').includes('storage, heart,'));
  for (const f of ['src/game/beside.js', 'src/game/beside-art.js']) assert.ok(!/fetch\(|engineCmd/.test(read(f)), f);
});
ok('at their back in a fight: it turns the bolt their guard does not cover, once, and strikes nothing', () => {
  const run = (friend, at, v, gap = 0) => {
    const c = CB.createCombat({ seed: 3 }), body = createBody({ yaw: Math.PI }), aim = { from: [0.3, 1.9, 5.5], dir: [0, 0, -1] }, b = CB.spawnBot(c, body, 0, 1);
    Object.assign(b, { p: [0, 1.1, 20], alt: 1.1, mode: 'fight', fire: 99, strafeT: 99, v: [0, 0, 0] }); c.events.length = 0;
    const evs = [], near = createBeside(); let there = false; near.step(1 / 60, body);
    const shoot = () => c.bolts.push({ p: [...at], v: [...v], owner: 'bot', from: b.id, level: 1, damage: 6, life: 3 });
    const pass = (s) => { for (let i = 0; i < s * 60; i++) {
      near.step(1 / 60, body, { fight: true, from: friend ? CB.comingAt(c, body, Math.PI) : null }); CB.stepCombat(c, 1 / 60, { body, aim, hands: {}, friend }); b.fire = 99;
      for (const e of c.events.splice(0)) { evs.push(e.type); if (e.type === 'ward') there = Math.hypot(near.p[0] - e.at[0], near.p[2] - e.at[2]) < 1.2; } } };
    pass(2); shoot(); pass(1.2); if (gap) { pass(gap); shoot(); pass(1.2); }
    return { ward: evs.filter((x) => x === 'ward').length, hurt: evs.filter((x) => x === 'hurt').length, bot: b.max - b.hp, there, turned: c.ward.turned };
  };
  assert.deepEqual(run(true, [0, 1.1, 9], [0, 0, -13]), { ward: 1, hurt: 0, bot: 0, there: true, turned: 1 }, 'from behind: turned, and it stood there');
  assert.deepEqual(run(false, [0, 1.1, 9], [0, 0, -13]), { ward: 0, hurt: 1, bot: 0, there: false, turned: 0 }, 'alone: it strikes');
  assert.equal(run(true, [0, 1.1, -9], [0, 0, 13]).hurt, 1, 'from the front the guard is yours');
  assert.equal(run(true, [9, 1.1, 0], [-26, 0, 0]).there, true, 'the fastest bolt there is, from the side');
  { const r = run(true, [0, 1.1, 9], [0, 0, -13], 1); assert.deepEqual([r.ward, r.hurt], [1, 1], 'its light has not gathered yet'); }
  assert.equal(run(true, [0, 1.1, 9], [0, 0, -13], 8).ward, 2, 'gathered again');
  assert.equal(run(true, [3, 1.1, 9], [0, 0, -13]).ward, 0, 'one that would miss is let by');
});
console.log(`beside: ${passed} checks passed`);
