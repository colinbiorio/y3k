// door.js: the way to the city for view.js: nothing of it is fetched until somebody goes there.
import { yearWords, when } from '../solar/clock.js';
import { frameOf } from '../earth/lay.mjs';
let stage = null, world = null;
// where on the Earth it stands (plan.js CITY, earth/door.js OWN); past LEAVE m of the temple its own fields end and the wild country
// begins: cityEdge says where on the Earth one is by then, or null while one is still here
export const CITY_NAME = 'Karnak', CITY_AT = { lat: 25.7188, lon: 32.6573 }, LEAVE = 12000;
const frame = frameOf(CITY_AT.lat, CITY_AT.lon);
export const cityEdge = (p) => { if (Math.hypot(p[0], p[2]) < LEAVE) return null; const [lat, lon] = frame.from(p[0], p[2]); return { lat, lon }; };
export const openCity = async (o) => { stage ||= import('./stage.js').catch((e) => { stage = null; throw e; }); return (await stage).createCity(o); };
export const cityWorld = async () => { const m = await (world ||= import('./world.js').catch((e) => { world = null; throw e; })); return m.createCityWorld(); };
// where one comes in: on foot off the landing; aboard, `over` the far bank, a mile out, the river and the gate ahead
export const cityArrival = async () => { const { ARRIVE, toWorld, yawOf } = await import('./plan.js'), [x, z] = toWorld(ARRIVE.a, ARRIVE.c), [ox, oz] = toWorld(-1650, 0); return { p: [x, 0, z], yaw: yawOf(1, 0), over: [ox, 260, oz] }; };
// where a ship called here waits, since there is no room among the rams: on the river, its side to the landing. `half`: half its width
export const cityMooring = async (half) => { const { RIVER, toWorld, yawOf } = await import('./plan.js'), [x, z] = toWorld(RIVER.shore - 1.2 - half, 0); return { x, z, yaw: yawOf(0, 1) }; };
export const cityLine = (aboard) => `Karnak, in Thebes, ${yearWords(when())} · the temple is ahead · ${aboard ? 'set down on the river, by its landing' : 'walk in between the rams'}`;
