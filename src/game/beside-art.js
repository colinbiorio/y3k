// beside-art.js — ITS BODY THERE, DRAWN (beside.js): the fifth kind of body, the orb's kin, in the orb's own colours.
import { bodies } from './figure-soon.js';
import { cleanLook } from './kinds.js';
import { moodOf, tintsOf } from './beside.js';

// `aboard`: the scene is a ship's body, which moves. The veil's cloth is reckoned in numbers that must stand still (../shape.js),
// so there it is reckoned in the ship's own, HIGH over where any water would be, and carried with the ship when it is drawn
const HIGH = 50;
export function createBesideArt(scene, { lite = false, aboard = false } = {}) {
  let fig = null, key = '';
  const drop = () => { if (fig) { scene.remove(fig.group); fig.dispose(); fig = null; } };
  return {
    scene,
    // `heart`: what the orb feels now (../body.js heart); `at`: where it stands (beside.js), or null while it is not there
    update(at, heart, dt, env, pale = false) {
      if (!at?.p || !bodies()) { if (fig) fig.group.visible = false; return; }
      const k = (heart.tints || []).join() + pale;
      if (!fig || k !== key) {
        drop(); key = k; fig = bodies().createLight(cleanLook('light', { veil: 'shroud' }), { lite, live: true, tints: tintsOf(heart.tints, pale) }); fig.setEnv(env);
        fig.group.traverse((o) => { o.userData.isleShadow = false; });      // light throws no shadow (and the island's shadow maps are not drawn for it)
        scene.add(fig.group);
      }
      fig.group.visible = true;
      fig.feel(at.warding?.() ? 'excited' : moodOf(heart.mood), at.warding?.() ? 1.2 : heart.speaking ? 0.25 + heart.level : 0, dt);
      if (!aboard) { fig.update(at, dt, at.p); return; }
      const g = fig.group, up = g.parent; g.parent = null; g.position.set(0, 0, 0); g.updateMatrix(); g.matrixWorld.identity();
      fig.update(at, dt, [at.p[0], at.p[1] + HIGH, at.p[2]]); g.position.y = -HIGH; g.parent = up;
    },
    hide: (on) => { if (fig) fig.group.visible = !on; },
    look: () => fig?.look ?? 1.56,
    read: () => (fig ? { shown: fig.group.visible } : null),
    dispose: drop,
  };
}
