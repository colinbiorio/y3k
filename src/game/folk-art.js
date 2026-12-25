// folk-art.js — THE PEOPLE OF THE TOWN, DRAWN (folk.js): each a body on the same bones as the human one (bodies/human.js),
// in the clothes the life remembers them in. One is made at a time, so that nobody's coming costs a stutter, and always at the
// lighter weight (`lite`): side by side it is hard to tell, it is made in a third of the time, and ten of them can stand together.
import * as THREE from 'three';
import { bodies } from './figure-soon.js';

const EVERY = 0.35;                  // s: at the soonest, one body and then another
export function createFolkArt() {
  const group = new THREE.Group(), made = new Map();
  let wait = 0, env = null;
  const drop = (a) => { const d = made.get(a); made.delete(a); group.remove(d.group); d.dispose(); };
  return {
    group,
    // the people as they are now → where feet came down this frame, [[x, z], …]
    update(folk, dt, light) {
      const falls = [];
      for (const a of [...made.keys()]) if (!folk.here.includes(a)) drop(a);
      wait -= dt;
      if (wait <= 0 && bodies()) { const a = folk.here.find((x) => !made.has(x)); if (a) { wait = EVERY; const d = bodies().createHuman(a.as.look, { lite: true, as: a.as }); d.setEnv(light); made.set(a, d); group.add(d.group); } }
      if (env !== light) { env = light; for (const d of made.values()) d.setEnv(light); }
      for (const [a, d] of made) { for (const f of d.update(a, dt, a.p)) if (Math.hypot(a.v[0], a.v[2]) > 0.3) falls.push(f); }
      return falls;
    },
    read: () => made.size,
    dispose() { for (const a of [...made.keys()]) drop(a); group.removeFromParent(); },
  };
}
