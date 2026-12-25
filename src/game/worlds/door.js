// door.js: the way to the ground of another world, for ../earth/door.js. Nothing of it is fetched until somebody comes down there.
import { anchorIn, createWorldGround, surveyOf } from './ground.js';
import { isMade, surveyed, worldAt } from './recipe.mjs';

/** a country of another world, lit: what ../earth/door.js lightEarth gives */
export async function lightWorld({ body, lat, lon, high = 0 }, { renderer, lite, light, alive = () => true }, lit) {
  // (a world of another star has no survey and no picture: ../stars/ground.mjs)
  const down = isMade(body) ? await import('../stars/down.js') : null, recipe = down && await down.recipeOf(body), over = down && down.skyOf(body);
  const a = anchorIn(body, lat, lon), [{ createWorldLand, groundTint }, survey] = await Promise.all([import('./land.js'), surveyed(body) ? surveyOf(body) : null]), { tint, rho } = recipe ? { tint: null, rho: 1 } : await groundTint(body, a.lat, a.lon); if (!alive()) return null;
  const ground = createWorldGround({ world: body, lat: a.lat, lon: a.lon, survey, tint, rho, recipe }), [x, z] = ground.frame.to(lat, lon), make = (o) => createWorldLand({ ...o, ground, survey, tint, rho, over }), land = make({ renderer, lite, light });
  try {
    const eye = { x, y: 0, z }, t0 = performance.now();
    for (;;) { if (!alive()) { land.dispose(); return null; } land.look(eye, Math.max(2, high)); if (land.has(high > 400 ? 5 : 0)) break; if (performance.now() - t0 > 40000) throw new Error('the ground did not come'); await new Promise((r) => setTimeout(r, 90)); }
    return { make, body, g: worldAt(body).g, site: a.site, lat: a.lat, lon: a.lon, ground, tint, land, x, z, first: (await lit)?.first === true };
  } catch (e) { land.dispose(); throw e; }
}
