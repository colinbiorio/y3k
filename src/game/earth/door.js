// door.js: the way to the ground of the Earth, for view.js: nothing of it is fetched until somebody comes down somewhere.
import { anchorOf, depthOf, frameOf } from './lay.mjs';
import { isMade, landable, worldAt } from '../worlds/recipe.mjs';
import { nameAt } from '../worlds/moons.mjs';
export const AIR = 9000, ENTER = 5200, MOVE_ON = 44000;      // m up where a ship leaves the air there; where one coming down is let into it; m from an anchor where the next is made ready (past any corner of its own country, 39 km)
/** places on the Earth that are made by hand, each by its own files: a ship that comes within `near` m of one is taken to it, and
 *  first light leaves that ground to it. A new one is a line here (`place`: its name in state.js PLACES). `by`: how near a ship that
 *  flies along the ground must come, where that is less than one coming down out of space needs */
export const OWN = [{ place: 'island', lat: -31.55, lon: 159.08, near: 30000 }, { place: 'city', lat: 25.7188, lon: 32.6573, near: 25000, by: 8000 }];          // (Lord Howe; Karnak, ../city/)
export const ownAt = (lat, lon, body, low = false) => (body ? null : OWN.find((o) => Math.hypot(...frameOf(o.lat, o.lon).to(lat, lon)) < (low && o.by || o.near))?.place || null);
/** `body`: another world than the Earth */
export const degrees = (lat, lon, body) => `${body ? `${worldAt(body)?.name || 'another star'} · ${nameAt(body, lat, lon).replace(/(.+)/, '$1 · ')}` : ''}${Math.abs(lat).toFixed(2)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}° ${lon < 0 ? 'W' : 'E'}`;
export function cleanSpot(s) { return s && Number.isFinite(s.lat) && Number.isFinite(s.lon) && Math.abs(s.lat) <= 90 && Math.abs(s.lon) <= 180 ? { lat: s.lat, lon: s.lon, yaw: Number.isFinite(s.yaw) ? s.yaw : 0, ...(landable(s.body) || isMade(s.body) ? { body: s.body } : {}) } : null; }

/** a country, lit: { site, ground, land, x, z, first } ; `high`: m over it the eye will be; or it throws */
export async function lightEarth({ lat, lon, high = 0, body }, { renderer, lite, light, alive = () => true, tell = () => {} }) {
  const said = () => fetch('/api/earth/light', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lat, lon, ...(body ? { body } : {}) }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (body) return (await import('../worlds/door.js')).lightWorld({ body, lat, lon, high }, { renderer, lite, light, alive }, said());
  const [{ createEarthGround }, { createLand, tintFor }] = await Promise.all([import('./ground.js'), import('./land.js')]), a = anchorOf(lat, lon), ground = createEarthGround(a), [x, z] = ground.frame.to(lat, lon);
  const lit = said();
  const tint = await tintFor(a.lat, a.lon); if (!alive()) return null;
  let land = null;
  try {
    const under = ground.ready(x, z, 45000), t0 = performance.now(); land = createLand({ renderer, lite, light, ground, tint });
    const cam = { position: { x, y: 0, z }, near: 0.1, updateProjectionMatrix() {} }; cam.position.copy = () => {}; let known = false; under.then((ok) => { known = ok; });
    for (;;) {
      if (!alive()) { land.dispose(); return null; }
      cam.position.y = (known ? ground.height(x, z) : ground.lift) + Math.max(2, high); land.look(cam.position, Math.max(2, high)); const since = performance.now() - t0; if (since > 18000 && !known && ground.corner(x, z, 4, depthOf(0, a.lat))[2] >= (since > 30000 ? 6 : depthOf(5, a.lat))) known = true;          // a slow line: it is stood on as soon as its shape is known, and sharpens underfoot
      const need = Math.max(high > 400 ? 5 : 2, since > 30000 ? 9 : since > 18000 ? 6 : since > 9000 ? 4 : 0);
      if (known && high < 400) land.trees.live([x, ground.height(x, z), z], 0);
      if (known && land.has(need) && (high >= 400 || since > 9000 || !land.trees.read().waiting)) break; if (since > 75000) throw new Error('the ground did not come');
      await new Promise((r) => setTimeout(r, 90));
    }
    return { make: (o) => createLand({ ...o, ground, tint }), site: a.site, lat: a.lat, lon: a.lon, ground, tint, land, x, z, first: (await lit)?.first === true };
  } catch (e) { land?.dispose(); throw e; }
}
