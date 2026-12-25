// door.js: the way to the city for view.js: nothing of it is fetched until somebody goes there.
import { yearWords, when } from '../solar/clock.js';
import { frameOf } from '../earth/lay.mjs';
let stage = null, world = null;
// where on the Earth it stands (plan.js CITY, earth/door.js OWN); past LEAVE m of the temple its own fields end and the wild country
// begins: cityEdge says where on the Earth one is by then, or null while one is still here
export const CITY_NAME = 'Karnak', CITY_AT = { lat: 25.7188, lon: 32.6573 }, LEAVE = 12000;
const frame = frameOf(CITY_AT.lat, CITY_AT.lon);
export const cityEdge = (p) => { if (Math.hypot(p[0], p[2]) < LEAVE) return null; const [lat, lon] = frame.from(p[0], p[2]); return { lat, lon }; };
// all the code it is drawn with, asked for together: found one file inside another it came in five rounds, each as long as the line is
// (test/city.test.mjs holds this list to what stage.js and world.js bring)
export const CODE = ['./stage.js', './plan.js', '../giants/air.mjs', './land.js', './stone.js', './build.js', './statues.js', './figure.js', './around.js', './noise.js', './flames.js', './underfoot.js', './town.js', './pack.js', './light.js', './maps.js', './light-code.js', './arrive.js', './gods.js', '../../shapes.mjs', './ways.js', './blows.js', './nedjem.js', './geru.js', './geru-shape.js', './geru-life.js', './seshem.js', './seshem-life.js', './remet-town.js', './remet.js', './remet-life.js', './remet-things.js', './hearth.js', './paths.js', './water.js', './rig.js', './medjat.js', './ashat.js', './world.js', './night.js', './overhead.js', '../space/heavens.js', '../space/events.mjs', '../space/sol.mjs', '../space/way.mjs',
  '../sky.js', '../solar/air.js', '../solar/daylight.js', '../solar/ephemeris.js', '../solar/vsop87b.js', '../solar/elp2000.js', '../solar/orbits.js', '../solar/globes.js', '../solar/globemaps.js', '../solar/ringmaps.js', '../solar/night.js', '../solar/milkyway.js', '../solar/moon.js', '../solar/moonmaps.js', '../solar/stars.js'];
// and with it what the first look needs: the rams beside the way, every wall's paint in small, and at night the fires' light on the gate.
// The rest comes in its turn (arrive.js)
export const FIRST = (light) => ['ram.pack', 'first.webp', ...(light === 'night' ? ['light-out-fire.pack'] : [])];
let asked = false;
function ahead(light) {
  if (!asked) { asked = true; for (const f of CODE) { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = import.meta.resolve ? import.meta.resolve(f) : new URL(f, import.meta.url).href; document.head.append(l); } }
  const file = (f) => { const p = fetch(new URL('./art/' + f, import.meta.url).href, { priority: 'low' }).then((r) => { if (!r.ok) throw new Error(`${f} did not arrive (${r.status})`); return r.arrayBuffer(); }); p.catch(() => {}); return p; };
  return { files: Object.fromEntries(FIRST(light).map((f) => [f, file(f)])), tables: tables() };
}
// the air's two tables, worked out in a worker meanwhile (solar/air-worker.js); without one they are worked out where the sky is opened
let tabled = null;
const tables = () => (tabled ||= new Promise((done) => {
  try { const w = new Worker(new URL('../solar/air-worker.js', import.meta.url).href, { type: 'module' }), end = () => { w.terminate(); done(); }; w.onerror = end; setTimeout(end, 9000); w.onmessage = async (e) => { try { (await import('../solar/air.js')).giveTables(e.data); } finally { end(); } }; } catch { done(); }
}));
export const openCity = async (o) => { const already = ahead(o.light); stage ||= import('./stage.js').catch((e) => { stage = null; throw e; }); return (await stage).createCity({ ...o, already }); };
export const cityWorld = async () => { const m = await (world ||= import('./world.js').catch((e) => { world = null; throw e; })); return m.createCityWorld(); };
// where one comes in: on foot off the landing; aboard, `over` the far bank, a mile out, the river and the gate ahead
export const cityArrival = async () => { const { ARRIVE, toWorld, yawOf } = await import('./plan.js'), [x, z] = toWorld(ARRIVE.a, ARRIVE.c), [ox, oz] = toWorld(-1650, 0); return { p: [x, 0, z], yaw: yawOf(1, 0), over: [ox, 260, oz] }; };
// where a ship called here waits, since there is no room among the rams: on the river, its side to the landing. `half`: half its width
export const cityMooring = async (half) => { const { RIVER, toWorld, yawOf } = await import('./plan.js'), [x, z] = toWorld(RIVER.shore - 1.2 - half, 0); return { x, z, yaw: yawOf(0, 1) }; };
export const cityLine = (aboard) => `Karnak, in Thebes, ${yearWords(when())} · the temple is ahead · ${aboard ? 'set down on the river, by its landing' : 'walk in between the rams'}`;
