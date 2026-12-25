// door.js — the way onto the sea road for view.js: nothing of it is fetched until somebody sails.
import { cameTo, keepRoad, readRoad } from './came.js';
export { cameTo } from './came.js';
/** set out for 'karnak' or 'tyre', from the beginning of the way */
export const setOut = (storage, to) => keepRoad(storage, { to, s: 0 });
/** come in at the other end: which city they are at now, and that they sailed there */
export const cameIn = (storage, to) => keepRoad(storage, { to, s: 0, from: to === 'tyre' ? 'karnak' : 'tyre' });
export async function openRoad({ storage, ...o }) {
  const k = readRoad(storage), [{ createStage }, { createRoadWorld }] = await Promise.all([import('./stage.js'), import('./world.js')]), stage = await createStage({ ...o, to: k.to, from: k.s }); if (!stage) return null;
  const { live, dispose } = stage, save = () => keepRoad(storage, { to: k.to, s: stage.onward() ? 0 : stage.s }); let t2 = 0; stage.live = (dt, t, body, w) => { live(dt, t, body, w); if ((t2 += dt) > 2) { t2 = 0; save(); } }; stage.dispose = () => { save(); dispose(); };
  return { stage, at: stage.start(), world: createRoadWorld() };
}
/** Karnak, for somebody who sailed there: she lies at its landing, and takes them home when they stand still on her deck */
export async function atKarnak({ stage, world, storage, lite, say = () => {} }) {
  if (!cameTo(storage, 'karnak').length) return; const { moor } = await import('./moored.js'); moor({ stage, world, lite, say });
}
