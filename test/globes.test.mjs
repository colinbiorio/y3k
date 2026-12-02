// THE SOLAR SYSTEM'S BASE LAYER, ITS FIRST SLICE: THE PLANETS AS GLOBES (src/game/solar/globes.js, globemaps.js and the
// maps beside them; sky.js draws them; SOLAR.md "The solar system's base layer"). Colin, 22 November 2026: "render the
// whole solar system at a very basic level very quickly -- just like the spheres with surface level imagery but no
// actual detail on the surface yet"; and quality over quantity still holds: basic means no detail beyond the map, not a
// wrong colour, a wrong size or a wrong light.
//
// What is pinned here is what can be checked without a GPU:
//
//   - the maps are the files measured, small, and the fixture's cells are theirs;
//   - a look meets each body's true shape: its limb where the clockwork's sky() says its disc ends, Jupiter flattened by
//     its own radii, from far off and from beside it;
//   - the face is turned by the IAU's rotation: the place under the eye, the north pole's angle, the phase angle and the
//     bright limb are the clockwork's own (which it measured against JPL Horizons);
//   - the light law, summed over each body's own shape and map (the fixture's 3 degree cells), gives the clockwork's
//     magnitude at phase 0, 45 and 90 degrees, and at real instants from the island;
//   - when a body is a point, a disc, a sphere, and when its map is asked for; the eye's rule; the GLSL written from the
//     constants; behind the switch, the maps fetched only when near.
//
// The numbers these checks measure are printed at the end, and are the lines in SOLAR.md.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as Gl from '../src/game/solar/globes.js';
import { GLOBE_MAPS, GLOBE_PHI_STEP } from '../src/game/solar/globemaps.js';
import { createDaylight } from '../src/game/solar/daylight.js';
import { sky, horizonMatrix, magnitudeOf, AU, BODIES } from '../src/game/solar/ephemeris.js';
import { ORDER } from '../src/game/solar/bodies.js';
import { luminance, sunIlluminance, shown } from '../src/game/solar/air.js';
import { magLux } from '../src/game/solar/night.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
let passed = 0;
const ok = (name, fn) => { fn(); passed += 1; console.log('  ✓ ' + name); };
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} got ${a}, wanted ${b} ± ${eps}`);
const within = (a, lo, hi, msg) => assert.ok(a >= lo && a <= hi, `${msg}: ${a} is not in ${lo} .. ${hi}`);
const D2R = Math.PI / 180, R2D = 180 / Math.PI, LAT = -31.5503, LON = 159.0761;      // the island
const measured = [];
const wrap180 = (a) => ((a % 360) + 540) % 360 - 180;
const fx = JSON.parse(read('test/fixtures/solar/globes.json'));
// the first slice's three (SOLAR.md's first slice keeps their lines), and since the second every other body: the moons,
// the planets with no map and the dwarfs (SOLAR.md's second slice keeps theirs)
const IDS = ['mercury', 'mars', 'jupiter'], NAME = { mercury: 'Mercury', mars: 'Mars', jupiter: 'Jupiter' };
const ALL = Gl.GLOBES, REST = ALL.filter((id) => !IDS.includes(id)), name = (id) => BODIES[id].name, measured2 = [];
const signed = (x, n = 3) => (x >= 0 ? '+' : '') + x.toFixed(n);

// ------------------------------------------------------------------------------------------------- the maps
ok('the three maps are the files globemaps.js describes and the fixture was read from: whole spheres, 2048 x 1024 or smaller, 1.2 MB together', () => {
  let total = 0;
  for (const id of IDS) {
    const m = GLOBE_MAPS[id], buf = readFileSync(join(ROOT, 'src/game/solar', m.file)), sha = createHash('sha256').update(buf).digest('hex');
    assert.equal(sha, m.sha256, id + ': the file is the one globemaps.js describes'); assert.equal(sha, fx.bodies[id].sha256, id + ': and the one the fixture was read from');
    assert.equal(buf.length, m.bytes); assert.equal(m.w, 2 * m.h, 'a whole sphere, plate carree'); assert.ok(m.w <= 2048 && m.h <= 1024, 'no larger than 2048 x 1024');
    assert.equal(m.file, `maps/${id}.jpg`); assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8, 'a JPEG');
    assert.equal(fx.bodies[id].RHO_MAX, m.RHO_MAX); assert.equal(fx.bodies[id].cell, 3); assert.equal(fx.bodies[id].rho.length, 180 / 3); assert.equal(fx.bodies[id].rho[0].length, 360 / 3);
    total += m.bytes;
    // the whole globe's mean albedo is near the body's geometric albedo (bodies.js), and its colour is its own
    within(luminance(m.rhoMean) / BODIES[id].albedo, 0.9, 1.1, id + ': the mean albedo over the geometric');
    assert.ok(m.credit.length > 20 && m.note.length > 20, 'its source and what is not true of it are said');
  }
  assert.ok(total < 1.3e6, 'the three together under 1.3 MB: ' + total);
  const c = (id) => GLOBE_MAPS[id].rhoMean;
  assert.ok(c('mars')[0] > 1.3 * c('mars')[1] && c('mars')[1] > 1.3 * c('mars')[2], 'Mars is red');
  assert.ok(c('mercury')[0] > c('mercury')[1] && c('mercury')[1] > c('mercury')[2], 'Mercury a warm grey');
  assert.ok(c('jupiter')[0] > c('jupiter')[2], 'Jupiter cream');
  // known places stand where the maps' layout says (column 0 at longitude -180, east to the right): Mars' Syrtis Major
  // dark and Tharsis bright (about 1 to 1.8, as in V: the map's own contrast was three times that, and was eased), its
  // northern cap white; Mercury's rayed crater Kuiper bright; Jupiter's equatorial zone bright between two dark belts
  const cell = (id, lat, lon) => { const B = fx.bodies[id]; return B.rho[Math.floor((lat + 90) / B.cell)][Math.floor((lon + 180) / B.cell)] * fx.scale; };
  within(cell('mars', 0, -112) / cell('mars', 8.4, 69.5), 1.5, 2.1, 'Tharsis over Syrtis Major');
  within(cell('mars', -42.4, 70.5) / cell('mars', 8.4, 69.5), 1.4, 2.1, 'Hellas over Syrtis Major');
  assert.ok(cell('mars', 88, 0) > 2.5 * cell('mars', 0, -112), 'the northern cap is ice');
  assert.ok(cell('mercury', -11.35, -31.2) > 1.2 * cell('mercury', -11.35, -45), 'Kuiper and its rays');
  const row = (id, lat) => { const B = fx.bodies[id]; return B.rho[Math.floor((lat + 90) / B.cell)].reduce((s, x) => s + x, 0) / (360 / B.cell) * fx.scale; };
  assert.ok(row('jupiter', -4) > 1.8 * row('jupiter', 12) && row('jupiter', -4) > 1.8 * row('jupiter', -13), 'the equatorial zone over the two equatorial belts');
  measured.push(`the maps: ${IDS.map((id) => `${NAME[id]} ${GLOBE_MAPS[id].w} x ${GLOBE_MAPS[id].h} (${(GLOBE_MAPS[id].bytes / 1024).toFixed(0)} KB)`).join(', ')}, ${(total / 1e6).toFixed(2)} MB together; each globe's mean albedo (red, green, blue): ${IDS.map((id) => `${NAME[id]} ${GLOBE_MAPS[id].rhoMean.map((x) => x.toFixed(3)).join(', ')}`).join('; ')}; Mars' Syrtis Major ${cell('mars', 8.4, 69.5).toFixed(3)} and Tharsis ${cell('mars', 0, -112).toFixed(3)}, Jupiter's equatorial zone ${row('jupiter', -4).toFixed(2)} between belts of ${row('jupiter', 12).toFixed(2)} and ${row('jupiter', -13).toFixed(2)}`);
});

// ------------------------------------------------------------------------------------------------- the law
ok('the law: Lommel-Seeliger for the airless, Minnaert for Jupiter (its full disc\'s mean kept at rho), PHI from the fitted tables', () => {
  assert.equal(GLOBE_PHI_STEP, 2);
  for (const id of IDS) {
    const m = GLOBE_MAPS[id]; assert.equal(m.phi.length, 91);
    near(Gl.phi(id, 90), m.phi[45], 1e-12); near(Gl.phi(id, 91), (m.phi[45] + m.phi[46]) / 2, 1e-12);
    near(Gl.phi(id, 180), Gl.phi(id, m.held), 1e-12, 'held past where the magnitude equation ends');
    within(Gl.phi(id, 0), 0.9, 1.05, id + ': PHI at full (the map\'s scale against the magnitude\'s)');
    assert.equal(Gl.shade(id, 0, 0.5), 0); assert.equal(Gl.shade(id, -0.1, 0.5), 0); assert.equal(Gl.shade(id, 0.5, 0), 0);
    // a white place facing the Sun and the eye, under pi lux: PHI, times the law's own factor there (1 for the airless, k + 1/2 at the middle of a darkened disc)
    near(Gl.globeLuminance(id, Math.PI, 1, 0, 1, 1), Gl.phi(id, 0) * (GLOBE_MAPS[id].law === Gl.MINNAERT ? GLOBE_MAPS[id].k + 0.5 : 1), 1e-12);
  }
  assert.equal(GLOBE_MAPS.mercury.law, 'lommel-seeliger'); assert.equal(GLOBE_MAPS.mars.law, 'lommel-seeliger'); assert.equal(GLOBE_MAPS.jupiter.law, Gl.MINNAERT);
  near(Gl.shade('mars', 0.3, 0.3), 1, 1e-12, 'no darkening to the limb at full'); near(Gl.shade('mars', 0.2, 0.6), 0.5, 1e-12);
  near(Gl.shade('jupiter', 1, 1), GLOBE_MAPS.jupiter.k + 0.5, 1e-12); assert.ok(Gl.shade('jupiter', 0.2, 0.2) < Gl.shade('jupiter', 0.9, 0.9), 'darkened to the limb');
  // Minnaert's factor keeps a uniform full disc's mean at rho: the mean of f over the disc (mu from 0 to 1, weight 2 mu)
  let s = 0; const N = 4000; for (let i = 0; i < N; i += 1) { const mu = (i + 0.5) / N; s += Gl.shade('jupiter', mu, mu) * 2 * mu / N; }
  near(s, 1, 1e-6, 'the full disc\'s mean');
  // the airless fall steeply with phase (the opposition surge and the roughness), Jupiter's clouds do not
  assert.ok(Gl.phi('mercury', 90) < 0.25 && Gl.phi('mars', 90) < 0.65 && Gl.phi('jupiter', 90) > 0.7);
  measured.push(`the phase functions (PHI at 0, 45, 90 degrees, and where each is held): ${IDS.map((id) => `${NAME[id]} ${[0, 45, 90].map((a) => Gl.phi(id, a).toFixed(3)).join(', ')} (held past ${GLOBE_MAPS[id].held})`).join('; ')}`);
});

// ------------------------------------------------------------------------------------------------- the shape
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// where the limb is along a direction of the picture (an angle from its right, anticlockwise): the |p| at which the look stops meeting the body
function limbAt(V, ang) { let lo = 0, hi = 1.5; for (let i = 0; i < 60; i += 1) { const m = (lo + hi) / 2; if (Gl.globeHit(V, m * Math.cos(ang), m * Math.sin(ang)) < 1) lo = m; else hi = m; } return (lo + hi) / 2; }
// the limb's longest and shortest half-widths round the picture (a coarse turn, then each closed in on)
function extremes(V) {
  const best = (sign) => {
    let at = 0, top = -Infinity; for (let k = 0; k < 180; k += 1) { const r = sign * limbAt(V, k * D2R); if (r > top) { top = r; at = k * D2R; } }
    let lo = at - D2R, hi = at + D2R; for (let i = 0; i < 40; i += 1) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (sign * limbAt(V, a) < sign * limbAt(V, b)) lo = a; else hi = b; }
    return limbAt(V, (lo + hi) / 2);
  };
  return { most: best(1), least: best(-1) };
}
ok('a look meets the body\'s true shape: a sphere\'s limb at its tangent from any distance, Jupiter flattened by its own radii, and each place where the look goes', () => {
  // seen from over its equator, north up: the limb along the equator is the equatorial radius, along the axis the polar
  for (const id of IDS) for (const D of [1.5, 3.878, 100, 8e3, 6e5]) {
    const R = BODIES[id].radii, P = Gl.overPlace(0, 30), V = Gl.globeView(id, P.toward, P.right, P.up, D * R[0]);
    near(limbAt(V, 0), 1, 1e-9, id + ': the equator\'s limb');
    // the pole's limb, exactly: the line from the eye (D radii out, over the equator) that touches the meridian's ellipse
    // x^2 + (z / c)^2 = 1 touches it at x = 1 / D, z = c sqrt(1 - 1 / D^2), so its tangent from the way to the middle is
    // c / sqrt(D^2 - 1): the polar radius over the equatorial, in the limb's own units, from any distance
    near(limbAt(V, Math.PI / 2), R[2] / R[0], 1e-9, id + ': the pole\'s limb from ' + D + ' radii');
    near(V.limb, Math.asin(1 / D), 1e-12); near(Math.tan(V.limb), V.tan, 1e-12);
  }
  near(BODIES.jupiter.radii[2] / BODIES.jupiter.radii[0], 0.93513, 1e-5, 'Jupiter\'s polar radius over its equatorial');
  // the middle of the picture is the place under the eye; a look to the right meets a place to its east; the normal of
  // a flattened body leans toward its pole more than the place does
  const h = {}, P = Gl.overPlace(20, -48), V = Gl.globeView('jupiter', P.toward, P.right, P.up, 71492 * 3.878);
  assert.ok(Gl.globeHit(V, 0, 0, h) < 1e-20); near(h.lat, 20, 1e-9); near(h.lon, -48, 1e-9);
  near(Math.asin(h.normal[2]) * R2D, Math.atan(Math.tan(20 * D2R) * (71492 / 66854) ** 2) * R2D, 1e-9, 'the planetographic latitude there');
  Gl.globeHit(V, 0.4, 0, h); assert.ok(wrap180(h.lon + 48) > 5, 'east to the right'); Gl.globeHit(V, 0, 0.4, h); assert.ok(h.lat > 30, 'north up');
  // every place met is on the look: the eye, the place on the body's own surface and the look's direction in one line,
  // from beside a flattened body and a nearly round one; and the normal there is the surface's own
  for (const [id, D] of [['jupiter', 2], ['mercury', 2], ['mars', 30]]) {
    const R = BODIES[id].radii, S = [1, R[0] / R[1], R[0] / R[2]], Pm = Gl.overPlace(-10, 100), Vm = Gl.globeView(id, Pm.toward, Pm.right, Pm.up, R[0] * D);
    for (const [x, y] of [[0.3, 0.2], [-0.7, 0.5], [0.1, -0.9]]) {
      assert.ok(Gl.globeHit(Vm, x, y, h) < 1, 'the look meets the body');
      const k = 1 / Math.hypot(h.place[0] * S[0], h.place[1] * S[1], h.place[2] * S[2]), at = h.place.map((v) => v * k);      // the place itself, in equatorial radii
      const eye = Pm.eye.map((v) => v * D), look = [0, 1, 2].map((q) => Pm.toward[q] + (x * Pm.right[q] + y * Pm.up[q]) * Vm.tan), n = Math.hypot(...look), to = sub(at, eye), t = Math.hypot(...to);
      near(dot(to, look) / (t * n), 1, 1e-13, id + ': the place is along the look');
      near(dot(h.eye, to) / t, -1, 1e-13, 'and the way back to the eye is the look reversed');
      const g = [at[0] * S[0] * S[0], at[1] * S[1] * S[1], at[2] * S[2] * S[2]], gl = Math.hypot(...g);
      near(dot(h.normal, g) / gl, 1, 1e-13, 'the normal is the ellipsoid\'s own there');
    }
  }
});

// ------------------------------------------------------------------------------------------------- the face, turned
const DAY = createDaylight({ lat: LAT, lon: LON, stars: null }), GLOBES = Gl.createGlobes(IDS), HZ = new Array(9);
// a direction's angle on the sky round a body, from "up", anticlockwise, as sky() gives position angles' differences
function fromUp(v, m) {
  const proj = (a) => { const k = dot(a, m), p = [a[0] - k * m[0], a[1] - k * m[1], a[2] - k * m[2]], n = Math.hypot(...p); return p.map((x) => x / n); };
  const a = proj(v), u = proj([0, 1, 0]), c = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]];
  return -Math.atan2(dot(c, m), dot(u, a)) * R2D;
}
const at = (t, pixel = 1e-12) => { const ms = Date.parse(t), L = DAY.at(ms, 2); horizonMatrix(LAT, LON, ms, HZ); return { ms, L, list: GLOBES.at(ms, L, HZ, pixel), sky: sky(LAT, LON, ms, {}, { ids: ['sun', ...IDS], height: 2 }) }; };
const INSTANTS = ['2026-11-28T16:30:00Z', '2026-11-28T17:50:00Z', '2027-02-19T13:00:00Z', '2027-02-11T12:00:00Z', '2026-03-03T11:00:00Z', '2025-01-16T10:00:00Z', '2030-06-01T08:00:00Z', '2003-08-27T12:00:00Z', '1999-08-11T11:00:00Z', '2040-09-08T09:00:00Z'];
ok('each body\'s size is the clockwork\'s, and its face is turned by the IAU\'s rotation: the place under the eye, the north pole, the phase and the bright limb as sky() has them', () => {
  const worst = { size: 0, sub: 0, axis: 0, phase: 0, limb: 0, flat: 0 };
  for (const t of INSTANTS) {
    const A = at(t);
    for (const g of A.list) {
      const s = A.sky[g.id], V = g.view;
      // its angular size: the limb the GPU draws (|p| = 1 along the equator, by the look itself) against sky()'s diameter
      const { most, least } = extremes(V), drawn = 2 * Math.atan(most * V.tan) * R2D;
      worst.size = Math.max(worst.size, Math.abs(drawn / s.diameter - 1));
      // its flattening as seen: the polar radius over the equatorial, by the latitude under the eye
      const R = BODIES[g.id].radii, B = s.subLat * D2R, want = Math.sqrt((R[2] * Math.cos(B)) ** 2 + (R[0] * Math.sin(B)) ** 2) / R[0];
      worst.flat = Math.max(worst.flat, Math.abs(least / most - want));
      // the place under the eye, the clockwork's own (which it measured against Horizons)
      worst.sub = Math.max(worst.sub, Math.abs(wrap180(g.subLon - s.subLon)), Math.abs(g.subLat - s.subLat));
      // the north pole on the sky, from up; the phase angle; the bright limb (toward the Sun from the body, on the sky)
      const z = [g.frame[6], g.frame[7], g.frame[8]];
      worst.axis = Math.max(worst.axis, Math.abs(wrap180(fromUp(z, g.dir) - (s.axis - s.zenith))));
      worst.phase = Math.max(worst.phase, Math.abs(g.alpha - s.phaseAngle));
      const S = [0, 1, 2].map((k) => A.L.trueSun[k] * A.L.sunDistance - g.dir[k] * g.distance);
      if (s.phaseAngle > 3) worst.limb = Math.max(worst.limb, Math.abs(wrap180(fromUp(S, g.dir) - (s.limb - s.zenith))));
      // the frame is a rotation, and the picture's axes are square
      const fr = g.frame, row = (i) => [fr[3 * i], fr[3 * i + 1], fr[3 * i + 2]];
      for (let i = 0; i < 3; i += 1) { near(dot(row(i), row(i)), 1, 1e-12); for (let j = i + 1; j < 3; j += 1) near(dot(row(i), row(j)), 0, 1e-12); }
      near(dot(g.e1, g.seen), 0, 1e-12); near(dot(g.e2, g.seen), 0, 1e-12); near(dot(g.e1, g.e2), 0, 1e-12); near(Math.hypot(...g.e1), V.tan, 1e-15); assert.ok(g.e2[1] > 0, 'up is up');
    }
  }
  assert.ok(worst.size < 1e-6, 'the drawn size against sky(): ' + worst.size);
  assert.ok(worst.flat < 1e-6, 'the flattening as seen: ' + worst.flat);
  assert.ok(worst.sub < 0.02, 'the place under the eye, degrees from the clockwork\'s: ' + worst.sub);
  assert.ok(worst.axis < 0.01 && worst.limb < 0.01, `the north pole's angle ${worst.axis}, the bright limb's ${worst.limb}`);
  assert.ok(worst.phase < 0.01, 'the phase angle: ' + worst.phase);
  const A = at('2026-11-28T16:30:00Z'), j = A.list.find((g) => g.id === 'jupiter'), m = A.list.find((g) => g.id === 'mars'), sj = A.sky.jupiter, sm = A.sky.mars;
  const { most: hi, least: lo } = extremes(j.view);
  measured.push(`size and turn at ${INSTANTS.length} instants from 1999 to 2040, the three bodies: the drawn limb within ${worst.size.toExponential(0)} of sky()'s diameter, the flattening as seen within ${worst.flat.toExponential(0)}, the place under the eye within ${worst.sub.toFixed(3)} degrees of the clockwork's (aberration, which moves the disc and not its face, is not in the frame), the north pole's angle within ${worst.axis.toFixed(4)} degrees, the bright limb's ${worst.limb.toFixed(4)}, the phase angle ${worst.phase.toFixed(4)}`);
  measured.push(`on 28 November 2026 at 16:30 UTC (03:30 on the island, before dawn): Jupiter ${sj.alt.toFixed(1)} degrees up, ${(sj.diameter * 3600).toFixed(1)} arcsec across its equator and ${(sj.diameter * 3600 * lo / hi).toFixed(1)} through its poles, V ${sj.magnitude.toFixed(2)}, phase angle ${sj.phaseAngle.toFixed(1)}, longitude ${j.subLon.toFixed(1)} (System III, east) under the eye; Mars ${sm.alt.toFixed(1)} degrees up, ${(sm.diameter * 3600).toFixed(1)} arcsec, V ${sm.magnitude.toFixed(2)}, phase angle ${sm.phaseAngle.toFixed(1)}, ${(100 * sm.phase).toFixed(0)}% lit, longitude ${wrap180(m.subLon).toFixed(1)} and latitude ${m.subLat.toFixed(1)} under the eye`);
});

// ------------------------------------------------------------------------------------------------- the light
// each body's surface in the fixture's cells, each cut 2 by 2 (as the generator fitted it): for every point its outward
// normal, its area (km2) and its albedo
// (each body's own cell: 3 degrees for the first three, 6 for the rest; a body with no map has one albedo all over)
const SURF = {};
for (const id of ALL) {
  const [a, b, c] = BODIES[id].radii, B = fx.bodies[id], cell = B.cell, G = B.rho, nl = 180 / cell, nm = 360 / cell, S = fx.sub, n = [], dA = [], rho = [], st = cell / S * D2R;
  for (let j = 0; j < nl * S; j += 1) for (let i = 0; i < nm * S; i += 1) {
    const la = (-90 + (j + 0.5) * cell / S) * D2R, lo = (-180 + (i + 0.5) * cell / S) * D2R, d = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
    const r = 1 / Math.hypot(d[0] / a, d[1] / b, d[2] / c), g = [d[0] * r / (a * a), d[1] * r / (b * b), d[2] * r / (c * c)], gl = Math.hypot(...g), nn = g.map((x) => x / gl);
    n.push(nn); dA.push(r * r * Math.cos(la) * st * st / dot(nn, d)); rho.push(G ? G[Math.floor(j / S)][Math.floor(i / S)] * fx.scale : B.uniform);
  }
  SURF[id] = { n, dA, rho };
}
// the whole disc's light at the eye (lux): the eye toward `v` from the body and the Sun toward `s` (the body's axes),
// the body `r` km from the Sun and `d` from the eye, the phase angle `alpha`
function discLux(id, v, s, r, d, alpha) {
  const { n, dA, rho } = SURF[id]; let sum = 0;
  for (let k = 0; k < n.length; k += 1) { const mu = dot(n[k], v); if (mu <= 0) continue; sum += rho[k] * Gl.shade(id, dot(n[k], s), mu) * mu * dA[k]; }
  return sunIlluminance(r) * Gl.phi(id, alpha) * sum / Math.PI / (d * d);
}
const faceLux = (id, lon, alpha, side, lat = 0) => { const P = Gl.overPlace(lat, lon); return discLux(id, P.eye, Gl.sunAtPhase(P, alpha, side), AU, AU, alpha); };
ok('each disc\'s light under the law, over its own shape and map, is the clockwork\'s magnitude at phase 0, 45 and 90 degrees (and at 20 and 120): the mean of its faces within 0.01 mag, and every face of every body within 0.1 (0.15 at 120)', () => {
  const rows = [];
  for (const id of IDS) for (const a of [0, 20, 45, 90, 120]) {
    const law = Gl.lawLux(id, AU, AU, a), faces = [];
    for (let lon = 0; lon < 360; lon += 30) for (const side of [1, -1]) faces.push(faceLux(id, lon, a, side));
    const mean = -2.5 * Math.log10(faces.reduce((x, y) => x + y, 0) / faces.length / law), each = faces.map((f) => -2.5 * Math.log10(f / law));
    near(mean, 0, 0.01, `${id} at ${a} degrees: the mean of its faces from the law (mag)`);
    rows.push({ id, a, mean, lo: Math.min(...each), hi: Math.max(...each) });
    // every face within 0.1 mag at every phase the body shows the Earth, and at 90 degrees; past that the lit part is one
    // patch of the map and counts for more (Mars, which the Earth never sees past 47 degrees: 0.11 at 90; all: 0.15 at 120)
    const most = a < 90 ? 0.1 : a > 90 ? 0.15 : id === 'mars' ? 0.11 : 0.1;
    assert.ok(Math.max(...each.map(Math.abs)) < most, `${id} at ${a}: every face within ${most} mag (${Math.min(...each).toFixed(3)} to ${Math.max(...each).toFixed(3)})`);
  }
  // Mars from the Earth's most tilted view (25 degrees of latitude under the eye, either way): printed, and held to 0.12.
  // The magnitude law is one number a phase, and Mars' own turning and seasons move it by several hundredths
  const tilted = [0, 45].map((a) => { const law = Gl.lawLux('mars', AU, AU, a), each = []; for (const lat of [25, -25]) for (let lon = 0; lon < 360; lon += 15) for (const side of [1, -1]) each.push(-2.5 * Math.log10(faceLux('mars', lon, a, side, lat) / law)); return { a, lo: Math.min(...each), hi: Math.max(...each) }; });
  for (const r of tilted) assert.ok(Math.max(-r.lo, r.hi) < 0.12, `Mars from latitude 25 at ${r.a} degrees: ${r.lo.toFixed(3)} to ${r.hi.toFixed(3)}`);
  // the clockwork's own: lawLux is magLux of its magnitude
  near(Gl.lawLux('jupiter', 5.2 * AU, 4.2 * AU, 5), magLux(magnitudeOf('jupiter', 5.2, 4.2, 5)), 1e-18);
  const line = (id) => rows.filter((r) => r.id === id && [0, 45, 90].includes(r.a)).map((r) => `${signed(r.mean, 4)} (${signed(r.lo, 2)} to ${signed(r.hi, 2)} by the face turned)`).join(', ');
  const far = (id) => { const r = rows.find((x) => x.id === id && x.a === 120); return `${NAME[id]} ${signed(r.lo, 2)} to ${signed(r.hi, 2)}`; };
  measured.push(`each disc's light under the law against the clockwork's magnitude (mag; the mean over twelve faces and both sides, then the brightest and the darkest face) at phase 0, 45 and 90 degrees: ${IDS.map((id) => `${NAME[id]} ${line(id)}`).join('; ')}; at 120 degrees, where the lit part is a crescent, the faces stand ${IDS.map(far).join(', ')}; Mars from 25 degrees of latitude, the most it tilts to the Earth: ${tilted.map((r) => `${signed(r.lo)} to ${signed(r.hi)} at ${r.a}`).join(', ')}`);
});

ok('and at real instants from the island, with the face, the phase and the distance as they are: each within 0.1 mag of sky()\'s magnitude', () => {
  const rows = [];
  for (const t of INSTANTS) {
    const A = at(t);
    for (const g of A.list) {
      const s = A.sky[g.id], P = Gl.overPlace(g.subLat, g.subLon), r = Math.sqrt(A.L.lux / g.sunLux) * A.L.sunDistance;
      const lux = discLux(g.id, P.eye, g.sun, r, g.distance, g.alpha), d = -2.5 * Math.log10(lux / magLux(s.magnitude));
      rows.push({ id: g.id, t, d, alpha: g.alpha });
      near(g.sunLux, sunIlluminance(r), 1e-9 * g.sunLux); near(g.lux, magLux(s.magnitude), 1e-12 * g.lux);
      assert.ok(Math.abs(d) < 0.1, `${g.id} at ${t}: ${d.toFixed(3)} mag from the clockwork's`);
    }
  }
  const w = (id) => { const r = rows.filter((x) => x.id === id).map((x) => x.d); return `${signed(Math.min(...r))} to ${signed(Math.max(...r))}`; };
  const one = (id, t) => rows.find((x) => x.id === id && x.t === t);
  measured.push(`the same at ${INSTANTS.length} real instants from the island (the face, the phase and the distances as they were): Mercury ${w('mercury')} mag from sky()'s magnitude, Mars ${w('mars')}, Jupiter ${w('jupiter')}; on 28 November 2026 at 16:30 UTC Jupiter ${signed(one('jupiter', INSTANTS[0]).d)} and Mars ${signed(one('mars', INSTANTS[0]).d)}`);
});

// ------------------------------------------------------------------------------------------------- a point, a disc, a sphere
ok('a point, a disc, a sphere: from the beach every planet is a point and nothing more is worked out; the sphere comes in between 1.5 and 4 pixels, the map is asked for at 5', () => {
  assert.equal(Gl.sphereShare(0.5), 0); assert.equal(Gl.sphereShare(Gl.GROW.disc[0]), 0); assert.equal(Gl.sphereShare(Gl.GROW.disc[1]), 1); assert.equal(Gl.sphereShare(40), 1);
  let was = 0; for (let p = 1.5; p <= 4; p += 0.05) { const s = Gl.sphereShare(p); assert.ok(s >= was, 'it only grows'); assert.ok(s - was < 0.04, 'and never jumps'); was = s; }
  assert.ok(Gl.GROW.map > Gl.GROW.disc[1], 'the map is asked for once the body is all sphere'); assert.ok(Gl.MAP_IN > 0.2, 'and comes in over a moment');
  // as played: the game's view (55 degrees high) in a window 1912 pixels high; each planet at its largest in the two centuries
  const pixel = 2 * Math.tan(27.5 * D2R) / 1912, most = { mercury: 82127443, mars: 55757982, jupiter: 591295049 }, px = {};
  for (const id of IDS) { px[id] = 2 * Math.asin(BODIES[id].radii[0] / most[id]) / pixel; assert.equal(Gl.sphereShare(px[id]), 0, id + ' is a point from the beach at its nearest'); }
  // (the records at() fills are the same objects every call: what is kept from one is copied)
  const jup = (zoom) => { const g = at('2026-11-28T16:30:00Z', pixel / zoom).list.find((x) => x.id === 'jupiter'); return { pixels: g.pixels, share: g.share }; };
  for (const g of at('2026-11-28T16:30:00Z', pixel).list) { assert.equal(g.share, 0); assert.ok(g.pixels > 0 && g.pixels < 0.5); }
  // through a telescope ten times narrower Jupiter begins to be a sphere; at forty it is all sphere and its map is asked for
  const j1 = jup(1), j10 = jup(10), j40 = jup(40);
  within(j10.share, 0.3, 0.9, 'Jupiter at ten times'); assert.ok(j10.pixels < Gl.GROW.map); assert.equal(j40.share, 1); assert.ok(j40.pixels > Gl.GROW.map);
  measured.push(`a point, a disc, a sphere: from the beach (a pixel ${(pixel * R2D * 60).toFixed(2)} arcminutes) the planets at their nearest in two centuries are ${IDS.map((id) => `${NAME[id]} ${px[id].toFixed(2)}`).join(', ')} pixels across: points; the sphere comes in from ${Gl.GROW.disc[0]} to ${Gl.GROW.disc[1]} pixels as the point goes out, the map is asked for at ${Gl.GROW.map}; on 28 November 2026 Jupiter is ${j1.pixels.toFixed(2)} pixels as played, ${j10.pixels.toFixed(1)} through a telescope ten times narrower (${(100 * j10.share).toFixed(0)}% sphere) and ${j40.pixels.toFixed(1)} at forty`);
});

ok('the eye looking at a planet, as at the Moon: the cube root over the adapted level, its face in proportion in a frame of its own, its brightest tenth where the curve puts it', () => {
  const k = 0.01;
  near(Gl.adaptedLight(0.005, k), 0.005, 1e-15); near(Gl.adaptedLight(8 * k, k), 2 * k, 1e-12, 'eight times the light, twice as bright'); assert.equal(Gl.adaptedLight(5, 0), 5);
  near(Gl.linearShare(0.2), 0, 1e-12); near(Gl.linearShare(0.7), 1, 1e-12);
  const tenth = {};
  for (const id of IDS) {
    const X = 1.3, s = Gl.faceScale(id, X); near(s * GLOBE_MAPS[id].bright * X, shown(GLOBE_MAPS[id].bright * X), 1e-12, 'its brightest tenth where the curve puts it');
    // the anchor is the full disc's own brightest tenth as the law draws it (every face pooled, each place by the share of
    // the disc it covers): the albedo's spread for the airless, and a darkened disc's bright middle for Jupiter
    const { n, dA, rho } = SURF[id], pool = []; let all = 0, sum = 0;
    for (let lon = 0; lon < 360; lon += 30) { const v = Gl.overPlace(0, lon).eye; for (let q = 0; q < n.length; q += 1) { const mu = dot(n[q], v); if (mu <= 0) continue; const y = rho[q] * Gl.shade(id, mu, mu), w = mu * dA[q]; pool.push([y, w]); all += w; sum += y * w; } }
    pool.sort((a, b) => a[0] - b[0]); let acc = 0, at90 = 0; for (const [y, w] of pool) { acc += w; if (acc >= 0.9 * all) { at90 = y; break; } }
    tenth[id] = at90 / (sum / all); near(GLOBE_MAPS[id].bright / tenth[id], 1, 0.01, id + ': its brightest tenth over its mean');
  }
  assert.ok(GLOBE_MAPS.jupiter.bright > 1.5 * GLOBE_MAPS.mars.bright, 'a darkened disc\'s middle stands well over its mean');
  // Jupiter on a moonless night (the eye adapted to 3.3e-4 cd/m2): its face, 800 cd/m2, is a scene value of tens of
  // thousands; seen by the cube root it is shown with its belts and zones, not as a white disc
  const A = at('2026-11-28T16:30:00Z'), j = A.list.find((g) => g.id === 'jupiter');
  within(j.litMean, 500, 1200, 'Jupiter\'s face (cd/m2)'); within(A.list.find((g) => g.id === 'mars').litMean, 800, 3000, 'Mars\' face');
  const jl = Math.round(j.litMean), ml = Math.round(A.list.find((g) => g.id === 'mars').litMean);      // (kept before at() is asked again: its records are the same objects)
  measured.push(`the faces' mean luminance above the air on 28 November 2026 (the clockwork's light over the lit disc's solid angle): Jupiter ${jl} cd/m2, Mars ${ml}; Mercury on 28 November at 17:50 UTC ${Math.round(at('2026-11-28T17:50:00Z').list.find((g) => g.id === 'mercury').litMean)}; each full disc's brightest tenth over its mean, as its law draws it (the eye's anchor): ${IDS.map((id) => `${NAME[id]} ${GLOBE_MAPS[id].bright.toFixed(2)}`).join(', ')}`);
});

// ------------------------------------------------------------------------------------------------- how it is written
ok('the GPU reads the same numbers: the chunk is written from the constants, sky.js draws with it, and a map is fetched only when its body is near', () => {
  const g = Gl.GLOBE_GLSL;
  assert.ok(!/NaN|undefined|Infinity/.test(g), 'no number failed to print');
  for (const fn of ['globePass', 'globeUV', 'globeShade', 'globeLight']) assert.ok(new RegExp(`\\b(vec2|vec3|float|void) ${fn}\\(`).test(g), fn);
  const s = read('src/game/sky.js');
  assert.match(s, /from '\.\/solar\/globes\.js'/);
  assert.match(s, /new URL\('\.\/solar\/' \+ GLOBE_MAPS\[G\.id\]\.file, import\.meta\.url\)/, 'a map is fetched by the sky itself, by its name in globemaps.js');
  assert.match(s, /if \(g\.pixels >= GROW\.map\) askMap\(G\);/, 'and only once its body is large enough to show it');
  assert.equal((s.replace('function askMap(G)', '').match(/askMap\(/g) || []).length, 2, 'asked for in two places only: there, and by a probe');
  assert.match(s, /G\.mesh\.visible = on && api\.debug\.globes;/, 'a body that is a point is not drawn as a globe at all');
  assert.match(s, /t\.colorSpace = THREE\.SRGBColorSpace; t\.flipY = false; t\.generateMipmaps = true;/, 'the map filtered in light, with its smaller levels');
  assert.match(s, /lux\[NS \+ G\.i\] = L\.planets\[G\.i\]\.lux \* G\.fade/, 'its point goes out as its sphere comes in');
  assert.match(s, /planetFade\[b\[4\]\]/, 'and its veil with it');
  assert.match(s, /if \(length\(d - uMoonDir\) < uGCut\.x \|\| length\(d - uSun\) < uGCut\.y\) discard;/, 'behind the Moon\'s disc, or the Sun\'s, it is not drawn');
  assert.match(s, /g\.distance > L\.sunDistance \? 2 \* Math\.sin\(L\.radius \* D2R \/ 2\) : -1/, 'the Sun hides only what is beyond it');
});

ok('no page and no three in the globes\' numbers; they ask no clock; only sky.js reads them, behind the switch', () => {
  for (const f of ['globes.js', 'globemaps.js']) {
    const code = read('src/game/solar/' + f).replace(/^\s*\/\/.*$/gm, '');
    assert.ok(!/from 'three'|document\.|window\./.test(code), 'no page and no three in ' + f);
    assert.ok(!/Date\.now\(|Math\.random\(|new Date\(|performance\.now\(/.test(code), f + ' asks no clock');
  }
  assert.ok(!/^\s*import\b/m.test(read('src/game/solar/globemaps.js')), 'globemaps.js imports nothing');
  const view = read('src/game/view.js'), island = read('src/game/island/island.js');
  for (const [name, text] of [['view.js', view], ['island.js', island]]) assert.ok(!/globes\.js|globemaps|solar\/maps/.test(text.replace(/^\s*\/\/.*$/gm, '')), name + ' reads none of the globes\' files');
  const n = read('src/game/solar/globes.js');
  for (const src of ['Mallama', 'Minnaert', 'Lommel-Seeliger', 'Stevens', 'CHOSEN']) assert.ok(n.includes(src), 'the source is named: ' + src);
  assert.match(read('package.json'), /node test\/moon\.test\.mjs( && node test\/[\w-]+\.test\.mjs)* && node test\/globes\.test\.mjs/);
  for (const f of ['base.py', 'base-reduce.py', 'base-overrides.json', 'globe-maps.py']) assert.ok(read('scripts/solar/' + f).length > 200, 'the maps can be made again: scripts/solar/' + f);
  assert.ok(!/\/Users\/|\.scratch/.test(read('scripts/solar/base.py') + read('scripts/solar/base-overrides.json') + read('scripts/solar/globe-maps.py')), 'no path of one machine in them');
});

// `node test/globes.test.mjs --measured` prints only the lines measured so far, for writing them into SOLAR.md
if (process.argv.includes('--measured')) { for (const line of measured) console.log(line); process.exit(0); }

ok('SOLAR.md and the README say what was built, with each map\'s credit, in the numbers these checks just measured', () => {
  const md = read('SOLAR.md'), readme = read('README.md');
  assert.match(md, /## The solar system's base layer, its first slice: the planets as globes \(29 November 2026\)/);
  for (const part of ['Lommel-Seeliger', 'Minnaert', 'Mallama', 'PIA07782', 'MESSENGER', 'NASA 3D Resources', 'globe-maps.py', 'base.py', '### What is approximated in the globes', '### What the next slices need from here']) assert.ok(md.includes(part), 'SOLAR.md says: ' + part);
  for (const id of IDS) assert.ok(md.includes(GLOBE_MAPS[id].credit), 'SOLAR.md credits the map of ' + id);
  for (const line of measured) assert.ok(md.includes(line[0].toUpperCase() + line.slice(1)), 'SOLAR.md is behind the measurement: ' + line);
  assert.match(readme, /- \*\*2026-11-29\*\*( \(latest\))? — \*\*The solar system's base layer, its first slice: the planets as globes/, 'its line (the latest until the next)');
  assert.ok(readme.indexOf('the planets as globes') < readme.indexOf('Lord Howe Island\'s rocks, and what the sea leaves'), 'newest first');
});

console.log('\n  what was measured (SOLAR.md keeps these):');
for (const line of measured) console.log('    ' + line);
console.log(`\n${passed} checks passed.`);
