// beside-art.js — ITS BODY THERE, DRAWN (beside.js): the fifth kind of body, the orb's kin, in the orb's own colours.
import { createLight } from './bodies/light.js';
import { cleanLook } from './kinds.js';
import { moodOf, tintsOf } from './beside.js';

export function createBesideArt(scene, { lite = false } = {}) {
  let fig = null, key = '';
  const drop = () => { if (fig) { scene.remove(fig.group); fig.dispose(); fig = null; } };
  return {
    scene,
    // `heart`: what the orb feels now (../body.js heart); `at`: where it stands (beside.js), or null while it is not there
    update(at, heart, dt, env, pale = false) {
      if (!at?.p) { if (fig) fig.group.visible = false; return; }
      const k = (heart.tints || []).join() + pale;
      if (!fig || k !== key) {
        drop(); key = k; fig = createLight(cleanLook('light', { veil: 'shroud' }), { lite, live: true, tints: tintsOf(heart.tints, pale) }); fig.setEnv(env);
        fig.group.traverse((o) => { o.userData.isleShadow = false; });      // light throws no shadow (and the island's shadow maps are not drawn for it)
        scene.add(fig.group);
      }
      fig.group.visible = true;
      fig.feel(at.warding?.() ? 'excited' : moodOf(heart.mood), at.warding?.() ? 1.2 : heart.speaking ? 0.25 + heart.level : 0, dt);
      fig.update(at, dt, at.p);
    },
    hide: (on) => { if (fig) fig.group.visible = !on; },
    look: () => fig?.look ?? 1.56,
    read: () => (fig ? { shown: fig.group.visible } : null),
    dispose: drop,
  };
}
