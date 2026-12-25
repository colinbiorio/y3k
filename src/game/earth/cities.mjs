// cities.mjs — THE CITIES THAT STAND ON THE EARTH'S OWN GROUND, as numbers. A city here is no place apart (as Karnak is, ../city/):
// it stands where it stood, in the country the survey knows, and one walks, sails or flies to it with nothing in between. The
// ground asks this (ground.js, in its worker too) what lies under each. Pure. A new city is a plan like ../tyre/plan.js, and a line here.
import { ARRIVE, TYRE, inLot, landAt, layOver, onLand } from '../tyre/plan.js';
import * as B from '../babylon/plan.js';          // BABYLON
import * as Z from '../zhou/plan.js';          // ZHOU

export const CITIES = [{ ...TYRE, lay: layOver, height: landAt, on: onLand, kept: inLot, arrive: ARRIVE },
  { ...B.BABYLON, lay: B.layOver, height: B.landAt, on: B.onLand, kept: B.inLot, arrive: B.ARRIVE, wide: 6500 },
  { ...Z.ZHOU, lay: Z.layOver, height: Z.landAt, on: Z.onLand, kept: Z.inLot, arrive: Z.ARRIVE }];          // (wide: how far off nothing wild grows; level: how high its river lies over the sea)
/** where one comes to a city, for the map: { lat, lon, yaw } */
export const wayTo = (id) => { const c = CITIES.find((q) => q.id === id); return c ? { lat: c.lat - c.arrive.z / 111195, lon: c.lon + c.arrive.x / (111195 * Math.cos(c.lat * Math.PI / 180)), yaw: c.arrive.yaw } : null; };
/** the city in a country's numbers (a frame of lay.mjs), or null: { id, name, x, z (its middle), lay(x, z, h), height, on, kept } */
export function cityBy(F) {
  for (const c of CITIES) { if (Math.abs(F.lat - c.lat) > 0.6 || Math.abs(F.lon - c.lon) > 0.8) continue; const [ox, oz] = F.to(c.lat, c.lon), far = c.reach + 400, wide = c.wide || far; return { id: c.id, name: c.name, lift: c.level ? -c.level : 0, x: ox, z: oz, lay: (x, z, h) => c.lay(x - ox, z - oz, h), on: (x, z) => Math.abs(x - ox) < far && Math.abs(z - oz) < far && c.on(x - ox, z - oz), height: (x, z) => c.height(x - ox, z - oz), kept: (x, z) => Math.abs(x - ox) < wide && Math.abs(z - oz) < wide && c.kept(x - ox, z - oz) }; }
  return null;
}
/** the city a point of the Earth is in reach of, or null */
export const cityAt = (lat, lon) => CITIES.find((c) => Math.hypot((lat - c.lat) * 111195, (lon - c.lon) * 111195 * Math.cos(c.lat * Math.PI / 180)) < c.reach) || null;
