// moored.js — ONI AT KARNAK, by the landing, for whoever came with her (door.js): the same ship as in Tyre, in the city's own light.
import * as THREE from 'three';
import { RIVER, QUAY, toCity, toWorld } from '../city/plan.js';
import { createStuff } from '../tyre/stuff.js';
import { createOni } from '../tyre/oni.js';

export function moor({ stage, world, lite, say }) {
  const time = { value: 0 }, S = createStuff({ time, lite }), who = { here: false, p: new THREE.Vector3(0, -99, 0), head: new THREE.Vector3(), v: new THREE.Vector3(), speed: 0, still: 0, yaw: 0, indoor: 0 };
  let off = 0, gone = false, both = null, under = null, t0 = 0; const berth = { a: RIVER.shore - 9.5, c: QUAY.c + 4 }, Y = RIVER.level, afloat = new THREE.Group(); afloat.position.y = Y; stage.root.add(afloat);          // (at the foot of the landing's stair)
  const O = createOni({ root: afloat, S, lite, who, tell: () => {}, rand: Math.random, drive(dt, p, g) { if (!off) { p.x = berth.a; p.z = berth.c; p.yaw = Math.PI; g.mode = 'lie'; g.open = 0.05; return; } off += dt; p.v += (5 - p.v) * (1 - Math.exp(-dt / 3)); g.mode = 'go'; g.open = 1; p.yaw = Math.PI - 0.5 * Math.min(1, off / 7); p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; } });
  O.p.x = berth.a; O.p.z = berth.c; O.p.yaw = Math.PI; O.g.been = true;
  const { live, dispose } = stage;
  stage.live = (dt, t, body, w) => {
    live(dt, t, body, w); if (gone) return; if (world.raft !== both) { under = world.raft; world.raft = both = (a, y, c, s) => { const r = O.raft(a, y - Y, c, s); if (!r) return under?.(a, y, c, s) || null; if (r.out && r.floor > 0) s.p[1] += Y; return { ...r, floor: r.floor + Y }; }; }
    const [a, c] = toCity(body.p[0], body.p[2]); who.here = true; who.p.set(a, body.p[1] - Y, c); who.head.set(a, body.p[1] - Y + 1.58, c); who.v.set(...body.v); who.speed = who.v.length(); who.still = who.speed < 0.35 ? who.still + dt : 0; who.yaw = body.yaw; time.value = t; { const b = { p: [0, body.p[1], 0], v: body.v, yaw: 0, grounded: body.grounded, seated: body.seated }; O.update(Math.min(dt, 0.05), t, b, stage.light === 'night' ? 1 : 0); if (b.was) { const [mx, mz] = toWorld(b.p[0], b.p[2]); body.p[0] += mx; body.p[2] += mz; body.carried = [mx, mz]; body.p[1] = b.p[1]; body.yaw += b.yaw; body.was = [...body.p]; } }          // (she lies as the city lies, askew to the world: what she carries is turned with her)
    if (O.g.on && !off) { if (O.g.still > 1 && !t0) { t0 = 1; say('Oni · stand still on her deck, and she will take you home to Tyre', 5); } if (O.g.still > 5) { off = 0.01; say('Oni is taking you home, down the river to the sea', 6); } } else if (!O.g.on) { t0 = 0; if (off) { off = 0; O.p.v = 0; } }
  };
  stage.onward = () => (off > 7 && O.g.on ? 'road' : null); stage.heads = 'tyre'; stage.oni = O;
  stage.dispose = () => { gone = true; if (world.raft === both) world.raft = null; O.dispose(); stage.root.remove(afloat); dispose(); };
}
