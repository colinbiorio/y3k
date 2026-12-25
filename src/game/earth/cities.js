// cities.js — A CITY SET DOWN IN ITS OWN COUNTRY (cities.mjs says which, and where). What is lit of the Earth there (door.js) is
// given the city: its walls to the body, its picture when somebody is near, and whoever lives in it. view.js asks for this file only
// where the ground says that there is a city; every hook of the city hangs on the land's own object, so nothing else need know.
import { solveBoxes, inBox, rayBox } from '../solids.js';
import { BODY } from '../world.js';

// each city's own files. `world`: its walls and its parts, as numbers
const FILES = {
  tyre: { world: () => import('../tyre/plan.js'), stage: () => import('../tyre/stage.js'), gods: () => import('../tyre/gods.js'), talk: () => import('../tyre/talk.js'), sounds: () => import('../tyre/sounds.js'), wide: 1400 },
  babylon: { world: async () => ({ ...await import('../babylon/plan.js'), ...await import('../babylon/town.js') }), stage: () => import('../babylon/stage.js'), gods: () => import('../babylon/gods.js'), talk: () => import('../babylon/talk.js'), sounds: () => import('../babylon/sounds.js'), wide: 2100 },          // BABYLON
  zhou: { world: async () => ({ ...await import('../zhou/plan.js'), ...await import('../zhou/town.js') }), stage: () => import('../zhou/stage.js'), gods: () => import('../zhou/gods.js'), talk: () => import('../zhou/talk.js'), sounds: () => import('../zhou/sounds.js'), wide: 1500 },          // ZHOU
};
// what somebody does with what is in their hand (../combat.js events)
const LINES = { tyre: 'Tyre, 974 BC · an island in the sea · its gods are about, and one of them is a ship', babylon: 'Babylon, 974 BC · mud brick by the Euphrates, in lean years · its gods are about, and one of them is the bricks', zhou: 'Zhouyuan, 974 BC · the walled city of the Zhou under Mount Qi · its gods are about, and one of them is a field' };
const HANDS = new Set(['cast', 'recall', 'whirl', 'dive', 'slam', 'guard', 'nock', 'loose', 'volley', 'toll', 'circle', 'lash', 'line', 'throw', 'flame', 'jet', 'bind', 'bind-miss']);
const COME = 6500, GONE = 9000, WAIT = 2600, NIGHT = { dusk: 0.55, night: 1 };
const own = (b) => (b.own ||= { x0: -b.hx, x1: b.hx, z0: -b.hz, z1: b.hz, y0: b.y0, y1: b.y1 }), out = (b, u, v) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); return [b.x + u * c + v * s, b.z - u * s + v * c]; };

/** E: a country lit (door.js), with a city in it → the same, its land and its world to be told of the city */
export async function settled(E, { renderer, lite, page = null }) {
  const T = E.ground.town; if (!T || E.settled) return E; E.settled = true; const F = FILES[T.id], { inBoxed, inRock, into, near, partOf } = await F.world(), WIDE = F.wide;
  let stage = null, coming = null, land = null, gods = null, talk = null, heard = null, body = null, night = 0, shelfStuff = null, feast = null;          // FEASTS: ../city/feast-day.js
  let feastT = 0; const at = [T.x, T.z], leave = () => { feast?.dispose(); feast = null; talk?.dispose(); gods?.dispose(); stage?.dispose(); talk = gods = stage = heard = null; shelfStuff?.dispose(); shelfStuff = null; };
  const far = (p) => Math.hypot(p.x - T.x, p.z - T.z);
  // the picture: begun when somebody is near enough to make it out, let go when they are far away again
  function come(L, o) {
    if (stage || coming) return coming; const mine = L;
    return coming = (async () => { try { const { createStage } = await F.stage(); const s = await createStage({ scene: mine.scene, renderer: o.renderer, at: [T.x, T.z], lite: o.lite, alive: () => land === mine }); if (!s) return; if (land !== mine) { s.dispose(); return; } stage = s;
      const { createGods } = await F.gods(); if (land !== mine || stage !== s) return; gods = createGods({ root: s.root, S: s.S, lite: o.lite, at }); import('../city/feast-day.js').then((D) => { if (land === mine && stage === s) feast = D.keepFeasts({ home: T.id, root: s.root, time: s.time, glow: s.glow, lite: o.lite }); }).catch((e) => console.error('[feast]', e)); if (!page) return;
      const [K, W, H] = await Promise.all([import('../city/speak.js'), F.talk(), F.sounds()]); if (land !== mine || stage !== s) return; const city = W.talkOf({ gods, at }); talk = K.createTalk({ ...page, gods, light: () => mine.light, city, ...(city.sky ? { sky: city.sky } : {}) }); const { createShelf } = await import('../city/shelf.js'); if (land !== mine || stage !== s) return; talk.shelve(createShelf({ root: s.root, at: W.SHELF, home: T.id, post: talk.post, material: shelfStuff = s.S.dress(s.S.material()) })); heard = H.createVoices(page.play, at, s.gulls?.homes || [], s); } catch (e) { console.error(`[${T.id}] the city could not be drawn`, e); await new Promise((r) => setTimeout(r, 8000)); } finally { coming = null; } })();
  }
  function decorate(L, o) {
    leave(); land = L; const { update, dispose, live } = L;
    L.city = { id: T.id, name: T.name, x: T.x, z: T.z, get stage() { return stage; }, get feast() { return feast?.on; }, get gods() { return gods; }, line: LINES[T.id], near: (p) => far({ x: p[0], z: p[2] }) < WIDE - 200 };
    // its gods, as ../city/stage.js gives Karnak's to the game: lived, struck, spoken to, told of
    L.live = (dt, t, b, w) => { live(dt, t, b, w); body = b; if (!gods) return; const e = gods.update(dt, t, b, night); talk?.step(dt, e, page.can?.() ?? true); heard?.step(dt, e, gods, b, page.yaw?.() ?? 0, night); };
    Object.defineProperty(L, 'gods', { get: () => gods, configurable: true }); Object.defineProperty(L, 'talk', { get: () => talk, configurable: true });
    L.onward = () => (gods?.O?.bound() ? 'road' : null); if (T.id === 'tyre') L.heads = 'karnak';          // ROAD: Oni, for Egypt
    L.speak = () => !!talk?.open(); L.talking = () => !!talk?.on(); L.busy = () => !!talk?.busy(); L.fought = (c, evs, b, aim) => { if (talk && evs.some((e) => HANDS.has(e.type))) talk.hands(); gods?.fought(c, evs, b, aim); };
    L.tell = (p) => (gods && far({ x: p[0], z: p[2] }) < WIDE + 100 ? { town: T.id, at: partOf(p[0] - T.x, p[1], p[2] - T.z), gods: gods.places() } : null);
    L.update = (t, camera) => { update(t, camera); const d = far(camera.position); if (!stage && !coming && d < COME) come(L, o); else if (stage && d > GONE) leave(); night = NIGHT[L.light] || 0; stage?.update(t, camera, night); if (feast) { const p = camera.position; feast.step(Math.min(0.1, Math.max(0, t - feastT)), t, { x: p.x - T.x, y: p.y, z: p.z - T.z }, night); } feastT = t; gods?.see?.(camera); };
    L.dispose = () => { if (land === L) { leave(); land = null; } dispose(); };
    return L;
  }
  const make = E.make; E.make = (o) => decorate(make(o), o); decorate(E.land, { renderer, lite });
  if (far(E) < WAIT) await come(E.land, { renderer, lite });

  /** the body's world given the city's walls, roofs and quays */
  E.dress = (w) => {
    const { solve, eye, solid, wall, site, wet } = w; w.town = T; w.raft = null;
    const top = (s) => { const x = s.p[0] - T.x, z = s.p[2] - T.z; let floor = -Infinity, ceiling = Infinity; for (let pass = 0; pass < 2; pass++) { let moved = false; for (const b of near(s.p[0] - T.x, s.p[2] - T.z)) { const [u, v] = into(b, s.p[0] - T.x, s.p[2] - T.z); if (Math.abs(u) > b.hx + 0.5 || Math.abs(v) > b.hz + 0.5) continue; const r = solveBoxes([own(b)], u, v, s.p[1], (s.was || s.p)[1], BODY.rad, BODY.tall, 0.35); if (r.hit) { const q = out(b, r.lx, r.lz); s.p[0] = q[0] + T.x; s.p[2] = q[1] + T.z; moved = true; } if (!pass || moved) { floor = Math.max(floor, r.floor); ceiling = Math.min(ceiling, r.ceiling); } } if (!moved) break; } void x; void z; return { floor, ceiling }; };
    return Object.assign(w, {
      solve(s) {
        let f = solve(s); if (far({ x: s.p[0], z: s.p[2] }) > WIDE) return f;
        const r = top(s); if (r.floor > f) { f = r.floor; s.swim = false; s.depth = 0; s.on = null; }
        const on = w.raft?.(s.p[0] - T.x, s.p[1], s.p[2] - T.z, s); if (on?.out) { s.p[0] = on.out[0] + T.x; s.p[2] = on.out[1] + T.z; } if (on && on.floor > f) { f = on.floor; s.swim = false; s.depth = 0; s.on = null; }
        if (s.p[1] + BODY.tall > r.ceiling) { s.p[1] = Math.max(f, r.ceiling - BODY.tall); if (s.v?.[1] > 0) s.v[1] = 0; s.rising = false; } return f;
      },
      eye(from, to, seated) {
        let t = eye(from, to, seated); if (far({ x: from[0], z: from[2] }) > WIDE) return t; const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2], len = Math.hypot(dx, dy, dz) || 1, n = Math.min(12, Math.ceil(len / 6)), seen = new Set();
        for (let i = 0; i <= n; i++) for (const b of near(from[0] + dx * i / n - T.x, from[2] + dz * i / n - T.z)) { if (seen.has(b)) continue; seen.add(b); const a = into(b, from[0] - T.x, from[2] - T.z), c = into(b, to[0] - T.x, to[2] - T.z), B = own(b); if (inBox(B, a[0], from[1], a[1])) continue; const h = rayBox(B, [a[0], from[1], a[1]], [c[0] - a[0], dy, c[1] - a[1]]); if (h < t) t = Math.max(0, h - 0.12 / len); }
        return t;
      },
      solid: (p) => solid(p) || inRock(p[0] - T.x, p[1], p[2] - T.z, 0.02),
      wall(p) { let best = wall(p); for (const b of near(p[0] - T.x, p[2] - T.z)) { if (p[1] + 1 > b.y1 || p[1] < b.y0 - 0.2 || b.y1 - b.y0 < 3) continue; const [u, v] = into(b, p[0] - T.x, p[2] - T.z), du = u - Math.max(-b.hx, Math.min(u, b.hx)), dv = v - Math.max(-b.hz, Math.min(v, b.hz)), d = Math.hypot(du, dv); if (d > 1e-6 && d < BODY.rad + 0.7 && (!best || d < best.d) && (Math.abs(du) < 1e-6 || Math.abs(dv) < 1e-6)) { const q = out(b, du / d, dv / d); best = { n: [q[0] - b.x, q[1] - b.z], d }; } } return best; },
      site(body, kind, at) { const r = site(body, kind, at), b = r.b || r.at; return b && T.kept(b.x, b.z) ? { did: 'blocked', b: { kind: 'temple' }, at: null } : r; },
      wet: (x, z) => wet(x, z) && !near(x - T.x, z - T.z).some((b) => b.y1 < 4 && inBoxed(b, x - T.x, z - T.z)),
    });
  };
  /** somebody set down here: on the quay or the mole that is there, not in the water under it */
  E.stand = (p) => { for (const b of near(p[0] - T.x, p[2] - T.z)) if (b.y1 < 4 && b.y1 > p[1] && inBoxed(b, p[0] - T.x, p[2] - T.z)) p[1] = b.y1; };
  void body; return E;
}
