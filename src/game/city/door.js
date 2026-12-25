// door.js: the way to the city for view.js: nothing of it is fetched until somebody goes there.
import { yearWords, when } from '../solar/clock.js';
let stage = null, world = null, gods = null;
export const CITY_NAME = 'Karnak';
export const openCity = async (o) => { stage ||= import('./stage.js').catch((e) => { stage = null; throw e; }); return (await stage).createCity(o); };
export const cityWorld = async () => { const m = await (world ||= import('./world.js').catch((e) => { world = null; throw e; })); return m.createCityWorld(); };
// where one comes in: on foot off the landing; aboard, `over` the river, a mile and a half out, the gate ahead
export const cityArrival = async () => { const { ARRIVE, toWorld, yawOf } = await import('./plan.js'), [x, z] = toWorld(ARRIVE.a, ARRIVE.c), [ox, oz] = toWorld(-2400, 0); return { p: [x, 0, z], yaw: yawOf(1, 0), over: [ox, 420, oz] }; };
export const cityLine = () => `Karnak, in Thebes, ${yearWords(when())} · the temple is ahead · walk in between the rams`;
void gods;
