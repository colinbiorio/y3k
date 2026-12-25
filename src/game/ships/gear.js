// gear.js — A SHIP'S LANDING GEAR, DRAWN (three.js). Colin, 19 Nov 2026: "landing gear would be sick". ../ships.js says
// where each kind's legs are and how far they are down (GEAR, s.gear: 0 folded away, 1 down); this draws a leg for each
// (a sleeve and the bright piston in it, a brace, a splayed foot), hinged under the hull, folded back along it and put away
// in flight. `mat` is the ship's own hull material (hull.js), so its feet are as worn as the rest of it.
import * as THREE from 'three';
import { createForge, STUFF } from './forge.js';

export function createGear(body, G, keel, mat) {
  const L = keel + G.len + G.y, r = G.r, legs = [], F = createForge({ unit: r * 1.2, seed: 5 });   // L: from its hinge down to its foot
  F.bar([0, 0, 0], [0, -L * 0.55, 0], r * 1.25, r * 1.1, { n: 8, stuff: STUFF.frame });
  F.bar([0, -L * 0.5, 0], [0, -L + r, 0], r * 0.72, r * 0.72, { n: 10, stuff: STUFF.trim });
  F.bar([0, -L * 0.52, 0], [0, -L * 0.58, 0], r * 1.45, r * 1.45, { n: 8, stuff: STUFF.trim });
  for (const s of [-1, 1]) F.bar([s * r * 1.1, 0, -L * 0.42], [s * r * 0.9, -L * 0.5, 0], r * 0.42, r * 0.42, { n: 6 });
  // the foot: a flat eight-sided pad with a toe ahead and a heel behind
  const pad = [[1.6, 3.6], [2.7, 1.8], [2.7, -1.6], [1.6, -3], [-1.6, -3], [-2.7, -1.6], [-2.7, 1.8], [-1.6, 3.6]].map(([x, z]) => [x * r, z * r]), y0 = -L, y1 = -L + r * 0.7;
  for (let i = 0; i < 8; i++) { const [ax, az] = pad[i], [bx, bz] = pad[(i + 1) % 8], k = 0.72; F.quad([[ax, y0, az], [bx, y0, bz], [bx * k, y1, bz * k], [ax * k, y1, az * k]].reverse(), STUFF.plate, [1, 1, 0.4, 0.4]); F.tri([0, y1 + r * 0.5, 0], [bx * k, y1, bz * k], [ax * k, y1, az * k].slice(), STUFF.frame); F.tri([0, y0, 0], [ax, y0, az], [bx, y0, bz], STUFF.frame); }
  const g = F.geometry({ shade: 0.7 });
  for (const [x, z] of G.legs) {
    const p = new THREE.Group(); p.position.set(x, G.y, z); p.add(new THREE.Mesh(g, mat)); body.add(p); legs.push(p);
  }
  return {
    geos: [g],
    update(down = 0) { for (const p of legs) { p.visible = down > 0.02; p.rotation.x = (1 - down) * 1.5; } },
  };
}
