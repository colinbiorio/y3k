// stage.js — THE SEA ROAD, UNDER WAY: Oni (../tyre/oni.js) sailing plan.js's way with somebody on her deck, and the days going round
// as she goes. While they are ashore, or in the water, she waits, and the sun waits with her. view.js asks the same of this as of any
// other place; `onward()` tells it when they have come to the other end.
import * as THREE from 'three';
import { createStuff } from '../tyre/stuff.js';
import { createOni, SHIP } from '../tyre/oni.js';
import { createBlows } from '../city/blows.js';
import { LENGTH, POLE, hourAt, inRock, moonAt, paceAt, stretchAt, sunAt, wayAt } from './plan.js';
import { createSky, createWater } from './sky.js';
import { BOX, createLand } from './land.js';
import { createThings } from './things.js';

const THICK = 0.0016, SIGHT = 1500, HANDS = new Set(['cast', 'recall', 'whirl', 'dive', 'slam', 'guard', 'nock', 'loose', 'volley', 'toll', 'circle', 'lash', 'line', 'throw', 'flame', 'jet', 'bind', 'bind-miss']);
/** `to`: 'karnak' or 'tyre'; `from`: metres of the way already behind her, when it is taken up again */
export async function createStage({ renderer, lite = false, to = 'karnak', from = 0, page = null, alive = () => true }) {
  const back = to === 'tyre', scene = new THREE.Scene(), wasShadow = [renderer.shadowMap.enabled, renderer.shadowMap.type]; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; scene.fog = new THREE.FogExp2(0xffffff, THICK);
  const key = new THREE.DirectionalLight(0xffffff, 2), fill = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(key, key.target, fill); key.castShadow = true; { const c = key.shadow.camera, r = lite ? 34 : 46; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 420; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; }
  const time = { value: 0 }, sky = createSky({ scene, lite }), S = createStuff({ time, lite }), done = []; let gone = false; const close = () => { gone = true; for (const d of done.splice(0)) d(); sky.dispose(); key.shadow.map?.dispose(); key.dispose(); fill.dispose(); [renderer.shadowMap.enabled, renderer.shadowMap.type] = wasShadow; }, live = () => alive() && !gone;
  const land = await createLand({ scene, renderer, sky, lite, alive: live }); if (!land) { close(); return null; } done.push(land.dispose);
  const things = await createThings({ scene, S, sky, lite, alive: live }); if (!things) { close(); return null; } done.push(things.dispose);
  const water = createWater({ scene, sky, map: land.map.texture, box: BOX, lite, land: new THREE.Color(0.42, 0.33, 0.20) }); done.push(water.dispose);

  // ---- where she is, and what hour it is there
  let s = Math.max(0, Math.min(LENGTH - 40, from)), here = '', over = false, stay = 0; const spotOf = (d) => { const w = wayAt(back ? LENGTH - d : d); return back ? { ...w, yaw: w.yaw + Math.PI } : w; };
  const out = [], tell = (e) => { out.push(e); }, who = { here: false, p: new THREE.Vector3(0, -99, 0), head: new THREE.Vector3(), v: new THREE.Vector3(), speed: 0, still: 0, yaw: 0, indoor: 0 };
  function drive(dt, p, g) {
    const u = spotOf(s).u, ends = Math.min(1, (LENGTH - s) / 70 + 0.3), want = over ? 3 : g.on || stay > 0 ? paceAt(u) * ends : 0; stay = g.on ? 1.2 : Math.max(0, stay - dt); p.v += (want - p.v) * (1 - Math.exp(-dt / (want ? 3.2 : 1.6))); if (p.v < 0.02) p.v = 0; g.mode = p.v > 0.3 ? 'go' : 'lie'; g.open = p.v > 5 ? 1 : 0.05; s = Math.min(LENGTH, s + p.v * dt);
    const w = spotOf(s); p.x = w.x; p.z = w.z; p.yaw = w.yaw; if (!over && s >= LENGTH - 6) { over = true; } const q = stretchAt(w.u); if (q.id !== here) { here = q.id; tell({ type: 'line', id: 'oni', of: 'stretch', place: q.id, day: back ? 30 - q.day : q.day, line: q.line }); }
  }
  const root = new THREE.Group(); scene.add(root); const O = createOni({ root, S, lite, who, tell, rand: Math.random, drive }); done.push(() => O.dispose()); { const w = spotOf(s); Object.assign(O.p, { x: w.x, z: w.z, yaw: w.yaw }); } if (from > 0) here = stretchAt(spotOf(s).u).id;
  const blows = createBlows({ to: (x, z) => [x, z], turn: (x, z) => [x, z] }), open = (p, q) => { for (let i = 1; i < 30; i++) { const k = i / 30; if (inRock(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k)) return false; } return true; }, marks = () => { const l = []; O.marks(l); return l; }; // her mast and her sail, to an eye that follows somebody before them: it comes in on this side of the cloth
  const sail = (a, b) => { const [x0, z0] = O.local(a[0], a[2]), [x1, z1] = O.local(b[0], b[2]), z = z0 > 1.3 ? 1.75 : z0 < 0.4 ? 0.1 : null; if (z === null || (z0 - z) * (z1 - z) >= 0) return 1; const k = (z - z0) / (z1 - z0), x = Math.abs(x0 + (x1 - x0) * k), y = a[1] + (b[1] - a[1]) * k; return (x < 0.6 && y < 9.8) || (O.g.open > 0.5 && x < 4.8 && y > 3 && y < 9.3) ? k : 1; };
  let world = null, step = 1 / 60, cast = null;
  const gods = {
    O, who, marks,
    update(dt, t, body, night) {
      step = dt; dt = Math.min(dt, 0.05); who.here = true; who.p.set(...body.p); who.head.set(body.p[0], body.p[1] + 1.58, body.p[2]); who.v.set(...body.v); who.speed = who.v.length(); who.still = who.speed < 0.35 ? who.still + dt : 0; who.yaw = body.yaw; if (body.world && body.world !== world) { world = body.world; world.raft = O.raft; world.sail = sail; } O.update(dt, t, body, night); return out.splice(0);
    },
    fought(c, evs, body, cam) { const list = marks(), R = c.ring, hits = blows.read(c, body, list, evs, step, open); if (cam && R.mode === 'out' && !R.target && R.went < 3 && cast !== R.struck) { cast = R.struck; const m = blows.aim(list, cam, R.reach); if (m?.a) R.target = { mode: 'god', get p() { return [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2, (m.a[2] + m.b[2]) / 2]; } }; } for (const b of hits) { O.struck(b, body, c, evs); tell({ type: 'struck', id: b.id, kind: b.kind }); } return hits; },
    near() { return O.g.on || O.far < 9 ? { id: 'oni', name: 'Oni', d: O.far } : null; },
    seen: () => [`sea road ${to}`, `by ${here || 'lebanon'}`, ...(O.g.on ? [] : ['ashore'])],
    heed(id, secs = 20) { O.g.heed = secs; }, think(id, on) { if (on) O.g.heed = Math.max(O.g.heed, 8); }, answer(id, { acts = [], secs = 6 } = {}) { O.g.heed = Math.min(O.g.heed, secs); for (const a of acts) if (['toss', 'bow'].includes(a)) O.does[a](); return gods; },
    where() { const [x, z] = O.world(0, 11.3); return { p: [x, 5.8, z], wide: 1.8 }; }, places: () => [{ id: 'oni', at: [O.p.x, O.p.z] }], does: { oni: ['toss', 'bow'] }, dispose() { if (world?.raft === O.raft) world.raft = null; },
  }; done.push(gods.dispose);
  let talk = null, heard = null; done.push(() => talk?.dispose()); if (page) { const [K, W, H] = await Promise.all([import('../city/speak.js'), import('./talk.js'), import('../tyre/sounds.js')]); if (!live()) { close(); return null; } talk = K.createTalk({ ...page, gods, light: () => sky.now.light, city: W.talkOf({ gods, to }) }); heard = H.createVoices(page.play, [0, 0], []); }

  // ---- its light. What a body mirrors of the sky is made three times over: by day, at the day's ends, by night
  const pmrem = new THREE.PMREMGenerator(renderer), envs = {}, hour = () => hourAt(spotOf(s).u, back); const light = (h) => sky.set(sunAt(h), moonAt(h), POLE, (h / 24) * Math.PI * 2);
  for (const [n, h] of [['pale', 10], ['dusk', 17.9], ['night', 23]]) { light(h); const q = new THREE.Scene(), d = new THREE.Mesh(sky.geo, sky.mat); d.frustumCulled = false; q.add(d); envs[n] = pmrem.fromScene(q, 0, 0.1, 100); } pmrem.dispose(); done.push(() => { for (const e of Object.values(envs)) e.dispose(); });
  light(hour()); let indoor = 1, bodyAt = [0, 0, 0], seen = new WeakSet(), adoptN = 0; scene.environment = envs[sky.now.light].texture;
  const V = {
    scene, place: 'road', air: null, gods, land, things, sky, get key() { return key; }, get light() { return sky.now.light; }, get talk() { return talk; }, get s() { return s; }, set s(v) { s = v; }, to, get hour() { return hour(); },
    drops: null, setLight: () => sky.now.light, setIndoor(k) { indoor = k; }, drop() {}, rebase() {}, resize() {}, setScale() {}, renderMirror() {},
    city: { id: 'road', line: back ? 'Oni is sailing home, down the river and along the coast to Tyre' : 'Oni is under way, for Egypt', near: () => true }, start: () => { const w = spotOf(s), [x, z] = O.world(0, 5.2);          // (before the mast: the sail is behind them)
       return { p: [x, SHIP.deck + 0.02, z], yaw: w.yaw }; },
    onward: () => (over ? to : null), speak: () => !!talk?.open(), talking: () => !!talk?.on(), busy: () => !!talk?.busy(), fought(c, evs, b, aim) { if (talk && evs.some((e) => HANDS.has(e.type))) talk.hands(); gods.fought(c, evs, b, aim); },
    tell: () => ({ town: 'road', at: here || 'lebanon', to, gods: gods.places() }), read: () => ({ s: Math.round(s), of: Math.round(LENGTH), here, hour: hour(), land: Math.round(land.count()), ...things.read() }),
    live(dt, t, body) { bodyAt = body.p; const e = gods.update(dt, t, body, sky.now.night), look = page?.eye?.(); if (look && O.g.on) look.yaw += O.g.turned || 0;          // (whoever looks out from her turns as she turns)
      talk?.step(dt, e, page.can?.() ?? true); heard?.step(dt, e, gods, body, page.yaw?.() ?? 0, sky.now.night); },
    update(t, camera) {
      time.value = t; const n = light(hour()); scene.fog.color.copy(n.haze); sky.update(t, camera); water.update(t, camera, THICK); S.U.uEye3.value.copy(camera.position); S.U.uLamp.value = n.night * 0.95; S.U.uGlow.value = n.night * 0.001; things.update(t, n.night, camera.position);
      key.color.copy(n.key); key.intensity = n.amt * indoor; fill.color.copy(n.sky); fill.groundColor.copy(n.ground); fill.intensity = n.hemi * indoor; const env = envs[n.light].texture; if (scene.environment !== env) scene.environment = env;
      const tx = key.shadow.camera.right * 2 / key.shadow.mapSize.x, X = Math.round(bodyAt[0] / tx) * tx, Z = Math.round(bodyAt[2] / tx) * tx; key.target.position.set(X, 1, Z); key.position.copy(n.dir).multiplyScalar(200).add(key.target.position); if (camera.near !== 0.1) { camera.near = 0.1; camera.updateProjectionMatrix(); }
      if (adoptN % 12 === 0) for (const o of [...land.group.children, ...things.root.children]) { const b = o.boundingSphere || o.geometry.boundingSphere; if (b && o.matrixAutoUpdate === false || o.boundingSphere) o.visible = Math.hypot(b.center.x - camera.position.x, b.center.z - camera.position.z) - b.radius < SIGHT; }
      if (adoptN++ % 20 === 0) scene.traverse((o) => { if (o.isMesh && !seen.has(o)) { seen.add(o); if (!o.userData.road && o !== sky.dome && [].concat(o.material).every((m) => m && !m.transparent && m.type !== 'ShaderMaterial')) o.castShadow = o.receiveShadow = true; } });
    },
    dispose() { close(); },
  };
  V.drops = null; return V;
}
