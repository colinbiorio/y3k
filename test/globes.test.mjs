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
import { createDaylight, MOON_POINTS } from '../src/game/solar/daylight.js';
import { sky, horizonMatrix, magnitudeOf, position, AU, BODIES } from '../src/game/solar/ephemeris.js';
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

// ================================================================================================= THE SECOND SLICE
// Every other body of bodies.js (SOLAR.md "The solar system's base layer, its second slice"): the moons, Pluto and the far
// dwarfs, and the planets with no map. Their numbers are SOLAR.md's second slice's (measured2).
const NOMAP = ['venus', 'titan', 'uranus', 'neptune', 'eris', 'haumea', 'makemake'];
const clampU = (x) => (x < -1 ? -1 : x > 1 ? 1 : x);
const cell2 = (id, lat, lon) => { const B = fx.bodies[id]; return B.rho[Math.floor((lat + 90) / B.cell)][Math.min(360 / B.cell - 1, Math.floor((lon + 180) / B.cell))] * fx.scale; };
const row2 = (id, lat) => { const B = fx.bodies[id], r = B.rho[Math.floor((lat + 90) / B.cell)]; return r.reduce((x, y) => x + y, 0) / r.length * fx.scale; };
ok('the second slice: every body but the Sun, the Earth and the Moon is a globe; 24 have a map, the files globemaps.js describes, each fetched only when near; 7 have none and ask for none; each wears its measured albedo, and its colour where one is measured', () => {
  assert.deepEqual(Gl.GLOBES, ORDER.filter((id) => !['sun', 'earth', 'moon'].includes(id)), 'every body of bodies.js but the Sun, the Earth and the Moon, in its order');
  assert.deepEqual(ALL.filter((id) => !GLOBE_MAPS[id].file), NOMAP, 'these have no map');
  assert.deepEqual(Gl.MAPPED, ALL.filter((id) => !NOMAP.includes(id)));
  let total = 0, largest = ['', 0];
  for (const id of ALL) {
    const m = GLOBE_MAPS[id], B = fx.bodies[id];
    if (m.file) {
      const buf = readFileSync(join(ROOT, 'src/game/solar', m.file)), sha = createHash('sha256').update(buf).digest('hex');
      assert.equal(sha, m.sha256, id + ': the file is the one globemaps.js describes'); assert.equal(sha, B.sha256, id + ': and the one the fixture was read from');
      assert.equal(buf.length, m.bytes); assert.equal(m.w, 2 * m.h, 'a whole sphere'); assert.ok(m.w <= 2048 && m.h <= 1024); assert.equal(m.file, `maps/${id}.jpg`); assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8, 'a JPEG');
      assert.equal(B.RHO_MAX, m.RHO_MAX); assert.equal(B.rho.length, 180 / B.cell); assert.equal(B.rho[0].length, 360 / B.cell);
      total += m.bytes; if (m.bytes > largest[1]) largest = [id, m.bytes];
    } else {
      assert.equal(m.bytes, 0); assert.equal(m.sha256, null); near(B.uniform, luminance(m.rhoMean), 1e-4, id);
      assert.ok(/^none: no map/.test(m.credit), id + ': its credit says it has no map');
    }
    within(luminance(m.rhoMean) / Gl.fullAlbedo(id), 0.9, 1.1, id + ': the mean albedo over the geometric');
    assert.ok(m.credit.length > 30 && m.note.length > 30, id + ': its source and what is not true of it are said');
  }
  assert.deepEqual(readdirSync(join(ROOT, 'src/game/solar/maps')).sort(), Gl.MAPPED.map((id) => id + '.jpg').sort(), 'the folder holds these maps and nothing else');
  assert.ok(total < 6.5e6, 'the maps together under 6.5 MB: ' + total);
  // the stopgaps say so: every map that is NASA 3D Resources' (but Mars', eased and said in the first slice)
  for (const id of Gl.MAPPED) if (/NASA 3D Resources/.test(GLOBE_MAPS[id].credit) && id !== 'mars') assert.ok(/STOPGAP/.test(GLOBE_MAPS[id].note), id + ' is said to be a stopgap');
  // colours: where one is measured (bodies.js) the globe wears it exactly; where not, grey, or its map's own (said)
  const c = (id) => GLOBE_MAPS[id].rhoMean, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  for (const id of ['venus', 'uranus', 'titan', 'eris', 'haumea', 'makemake']) { const h = BODIES[id].color, t = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(lin); near(c(id)[0] / c(id)[1], t[0] / t[1], 2e-3, id + ': its measured colour'); near(c(id)[2] / c(id)[1], t[2] / t[1], 2e-3); }
  assert.ok(c('titan')[0] > c('titan')[1] && c('titan')[1] > 1.4 * c('titan')[2], 'Titan orange');
  assert.ok(c('uranus')[2] > 1.4 * c('uranus')[0] && c('neptune')[2] > 1.4 * c('neptune')[0], 'Uranus and Neptune blue');
  assert.ok(c('saturn')[0] > 1.4 * c('saturn')[2], 'Saturn butterscotch');
  // Jupiter's four, measured by Cassini (Mayorga et al. 2020, bodies.js): their maps wear it, within what their JPEG shifts
  for (const id of ['io', 'europa', 'ganymede', 'callisto']) { const h = BODIES[id].color, t = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(lin); near(c(id)[0] / c(id)[1], t[0] / t[1], 0.015, id + ': its measured colour, red over green'); near(c(id)[2] / c(id)[1], t[2] / t[1], 0.015, id + ': its measured colour, blue over green'); }
  assert.ok(c('io')[0] > c('io')[1] && c('io')[1] > 1.3 * c('io')[2], 'Io yellow (pale, as measured: green 1.45 times blue)');
  // Saturn's five mid-sized moons, measured by Cassini VIMS (Filacchione et al. 2022, bodies.js): their grey maps take it
  // whole, but a tint of 1-2% on white is under one step of the JPEG's colour (at quality 92 its colour's mean is kept in
  // steps of about 3 levels), and the encoding rounds the faintest away (Mimas' and Dione's come out white, Enceladus'
  // half): held to 3%, VIMS' own wiggle from band to band, no finer than they were measured
  for (const id of ['mimas', 'enceladus', 'tethys', 'dione', 'rhea']) { const h = BODIES[id].color, t = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(lin); near(c(id)[0] / c(id)[1], t[0] / t[1], 0.03, id + ': its measured colour, red over green'); near(c(id)[2] / c(id)[1], t[2] / t[1], 0.03, id + ': its measured colour, blue over green'); }
  near(c('rhea')[2] / c('rhea')[1], 0.973, 0.006, 'Rhea\'s warmth, the largest of the five tints, survives the JPEG');
  assert.ok(c('makemake')[2] < 0.86 * c('makemake')[1] && c('haumea')[2] > c('haumea')[0], 'Makemake reddish, Haumea a little blue');
  for (const id of ['phobos', 'deimos', 'iapetus', 'miranda', 'ariel', 'umbriel', 'titania', 'oberon', 'triton']) near(c(id)[0], c(id)[2], 1e-4, id + ': grey, its colour owed');
  // known places stand where the maps' layout says: Iapetus' leading face dark and its trailing bright (Cassini Regio on
  // the leading); Pluto's heart (Sputnik Planitia) bright and Cthulhu dark; Charon's north (Mordor Macula) darker than its
  // middle; Saturn's bright equatorial zone over the latitudes on either side
  const lead = cell2('iapetus', 0, -90), trail = cell2('iapetus', 0, 90), sputnik = cell2('pluto', 20, 175), cthulhu = cell2('pluto', -5, 80);
  assert.ok(trail > 8 * lead, `Iapetus' trailing face over its leading: ${trail} ${lead}`);
  assert.ok(sputnik > 3 * cthulhu, `Sputnik Planitia over Cthulhu: ${sputnik} ${cthulhu}`);
  assert.ok(row2('charon', 85) < 0.6 * row2('charon', 0), 'Mordor Macula darker than Charon\'s middle');
  assert.ok(row2('saturn', 3) > 1.05 * row2('saturn', 20) && row2('saturn', 3) > 1.05 * row2('saturn', -20), 'Saturn\'s equatorial zone');
  measured2.push(`the maps: ${Gl.MAPPED.length} of the ${ALL.length} bodies have one, ${(total / 1e6).toFixed(2)} MB together (the largest ${name(largest[0])}'s, ${(largest[1] / 1024).toFixed(0)} KB; Saturn's ${(GLOBE_MAPS.saturn.bytes / 1024).toFixed(0)} KB), each fetched only when its body is ${Gl.GROW.map} pixels across; ${NOMAP.length} have none and ask for none: ${NOMAP.map(name).join(', ')}; Iapetus' leading face ${lead.toFixed(3)} and trailing ${trail.toFixed(3)}, Pluto's Sputnik Planitia ${sputnik.toFixed(2)} and Cthulhu ${cthulhu.toFixed(2)}, Charon's middle ${row2('charon', 0).toFixed(2)} and Mordor Macula ${row2('charon', 85).toFixed(2)}, Saturn's equatorial zone ${row2('saturn', 3).toFixed(3)} between ${row2('saturn', 20).toFixed(3)} (20 N) and ${row2('saturn', -20).toFixed(3)} (20 S)`);
});

ok('the second slice\'s law: Saturn\'s globe alone by Mallama and Hilton\'s Eq. 11 and 12; the moons and dwarfs by their albedo at full phase, falling as the Moon\'s light falls; PHI fitted to each and held where its equation ends', () => {
  // Saturn's globe: the paper's numbers (Astronomy and Computing 25, 10, 2018, section 3.6), typed here from it
  const eq11 = (a) => -8.95 - 3.7e-4 * a + 6.16e-4 * a * a, eq12 = (a) => -8.94 + 2.446e-4 * a + 2.672e-4 * a * a - 1.505e-6 * a ** 3 + 4.767e-9 * a ** 4;
  for (const a of [0, 2, 5.5]) near(Gl.globeMagnitude('saturn', 1, 1, a), eq11(a), 1e-12, 'Eq. 11 at ' + a);
  for (const a of [7, 30, 90, 149]) near(Gl.globeMagnitude('saturn', 1, 1, a), eq12(a), 1e-12, 'Eq. 12 at ' + a);
  near(eq11(6), eq12(6), 0.002, 'the two meet at 6 degrees');
  near(Gl.globeMagnitude('saturn', 9.5, 8.6, 3), eq11(3) + 5 * Math.log10(9.5 * 8.6), 1e-12, 'at its distances');
  assert.ok(magnitudeOf('saturn', 9.5, 8.6, 0.5, -7, -5) < Gl.globeMagnitude('saturn', 9.5, 8.6, 0.5) - 0.1, 'its point keeps the rings (Eq. 10): brighter while they are open, near opposition most');
  for (const id of ['mercury', 'venus', 'mars', 'jupiter', 'uranus', 'neptune']) for (const a of [0, 40, 100]) near(Gl.globeMagnitude(id, 2, 3, a), magnitudeOf(id, 2, 3, a), 1e-12, id + ': the clockwork\'s own');
  // the rest: the geometric albedo at full phase on the sphere of their volume, falling as the Moon's light falls
  const moonLaw = (a) => magnitudeOf('moon', 1, 1, a) - magnitudeOf('moon', 1, 1, 0);
  near(moonLaw(20), 0.026 * 20 + 4e-9 * 20 ** 4, 1e-12);
  near(Gl.fullAlbedo('iapetus'), (0.05 + 0.5) / 2, 1e-12, 'Iapetus is held to the mean of its two faces');
  const odd = ['phobos', 'deimos', 'iapetus', 'haumea'];
  for (const id of REST) {
    const m = GLOBE_MAPS[id]; assert.equal(m.phi.length, 91);
    near(Gl.phi(id, 180), Gl.phi(id, m.held), 1e-12, id + ': held past where its equation ends');
    if (Number.isFinite(magnitudeOf(id, 1, 1, 0))) continue;
    const R = Gl.volumeRadius(id) / AU;
    for (const a of [0, 30, 90]) near(Gl.globeMagnitude(id, 2, 3, a), -26.74 - 2.5 * Math.log10(Gl.fullAlbedo(id) * R * R) + 5 * Math.log10(6) + moonLaw(a), 1e-12, id);
    assert.equal(m.held, 160, id + ': held at the Moon\'s own 160');
    // its full disc at full phase is its albedo's: PHI there near 1, as base.py put the map on the same albedo; more for a
    // body far from a sphere seen along its equator (Phobos, Deimos) and for Iapetus against the mean of its faces
    within(Gl.phi(id, 0), odd.includes(id) ? 1.05 : 0.97, odd.includes(id) ? 1.25 : 1.03, id + ': PHI at full');
  }
  // the airless fall steeply with phase, as the Moon; the cloud decks the paper measured do not
  assert.deepEqual(REST.filter((id) => GLOBE_MAPS[id].law === Gl.MINNAERT), ['venus', 'saturn', 'titan', 'uranus', 'neptune'], 'the cloud decks: Minnaert');
  for (const id of ['venus', 'saturn', 'titan', 'uranus', 'neptune']) assert.equal(GLOBE_MAPS[id].k, 1, id + ': k chosen 1, as Jupiter\'s');
  for (const id of REST) if (GLOBE_MAPS[id].law !== Gl.MINNAERT) assert.ok(Gl.phi(id, 90) < 0.3, id); else if (id !== 'titan') assert.ok(Gl.phi(id, 90) > 0.7, id);
  assert.deepEqual(['venus', 'saturn', 'uranus', 'neptune'].map((id) => GLOBE_MAPS[id].held), [179, 150, 154, 133], 'where the paper ends each');
  measured2.push(`the phase functions (PHI at 0, 45, 90 degrees, and where each is held): ${['venus', 'saturn', 'uranus', 'neptune', 'titan', 'io', 'europa', 'phobos', 'iapetus', 'pluto'].map((id) => `${name(id)} ${[0, 45, 90].map((a) => Gl.phi(id, a).toFixed(3)).join(', ')} (${GLOBE_MAPS[id].held})`).join('; ')}`);
});

ok('the second slice: each disc\'s light under the law, over its own shape and map, is the magnitude its globe is held to at phase 0, 45 and 90 degrees (the mean of its faces within 0.01 mag); at full phase, a body held to its albedo gives that albedo\'s light', () => {
  const rows = [];
  for (const id of REST) {
    for (const a of [0, 45, 90]) {
      const law = Gl.lawLux(id, AU, AU, a), faces = [];
      for (let lon = 0; lon < 360; lon += 30) for (const side of [1, -1]) faces.push(faceLux(id, lon, a, side));
      const mean = -2.5 * Math.log10(faces.reduce((x, y) => x + y, 0) / faces.length / law), each = faces.map((f) => -2.5 * Math.log10(f / law));
      near(mean, 0, 0.01, `${id} at ${a} degrees: the mean of its faces from the law (mag)`);
      rows.push({ id, a, mean, lo: Math.min(...each), hi: Math.max(...each) });
    }
    if (!Number.isFinite(magnitudeOf(id, 1, 1, 0))) { const R = Gl.volumeRadius(id); near(Gl.lawLux(id, AU, AU, 0) / (sunIlluminance(AU) * Gl.fullAlbedo(id) * R * R / (AU * AU)), 1, 1e-9, id + ': p E R^2 / d^2 at full phase'); }
  }
  const worst = Math.max(...rows.map((r) => Math.abs(r.mean)));
  const spread = (id) => { const r = rows.find((x) => x.id === id && x.a === 0); return `${name(id)} ${signed(r.lo, 2)} to ${signed(r.hi, 2)}`; };
  measured2.push(`each disc's light under the law against the magnitude its globe is held to (the mean of twelve faces and both sides) at phase 0, 45 and 90 degrees: all ${REST.length} within ${worst.toFixed(4)} mag; the face turned moves it by the map's own pattern, at full phase ${['iapetus', 'deimos', 'callisto', 'pluto', 'io', 'europa', 'rhea', 'saturn'].map(spread).join(', ')}; a body with no map not at all`);
});

const GLOBES2 = Gl.createGlobes(ALL, { lat: LAT, lon: LON });
const at2 = (t, pixel = 1e-12) => { const ms = Date.parse(t), L = DAY.at(ms, 2); horizonMatrix(LAT, LON, ms, HZ); return { ms, L, list: GLOBES2.at(ms, L, HZ, pixel), sky: sky(LAT, LON, ms, {}, { ids: ['sun', ...ALL], height: 2 }) }; };
ok('the second slice: each body\'s size and place are the clockwork\'s and its face is turned by the IAU\'s rotation, the moons and the dwarfs placed by sky() itself', () => {
  const worst = { size: 0, sub: 0, axis: 0, phase: 0, limb: 0, flat: 0, place: 0 }, n = { tri: 0, round: 0 };
  for (const t of INSTANTS.slice(0, 5)) {
    const A = at2(t);
    for (const g of A.list) {
      if (IDS.includes(g.id)) continue;
      const s = A.sky[g.id], V = g.view, R = BODIES[g.id].radii;
      assert.equal(g.share, 1, g.id + ' is a sphere through so narrow a view');
      const { most, least } = extremes(V), drawn = 2 * Math.atan(most * V.tan) * R2D;
      if (R[0] === R[1]) {
        n.round += 1; worst.size = Math.max(worst.size, Math.abs(drawn / s.diameter - 1));
        const B = (Number.isFinite(s.subLat) ? s.subLat : 0) * D2R, want = Math.sqrt((R[2] * Math.cos(B)) ** 2 + (R[0] * Math.sin(B)) ** 2) / R[0];
        if (Math.abs(least / most - want) > worst.flat) { worst.flat = Math.abs(least / most - want); worst.flatId = g.id; }
      } else { n.tri += 1; assert.ok(drawn <= s.diameter * (1 + 1e-9) && drawn >= s.diameter * R[2] / R[0] * (1 - 1e-9), g.id + ': a triaxial body is seen no wider than its longest axis, no narrower than its shortest'); }
      // where it is drawn, against where sky() sees it (the same air's lift); and the phase
      worst.place = Math.max(worst.place, Math.acos(clampU(dot([s.east, s.up, -s.north], g.seen))) * R2D * 3600);
      worst.phase = Math.max(worst.phase, Math.abs(g.alpha - s.phaseAngle));
      if (!Number.isFinite(s.subLat)) continue;      // no rotation adopted (Eris, Haumea, Makemake)
      worst.sub = Math.max(worst.sub, Math.abs(wrap180(g.subLon - s.subLon)), Math.abs(g.subLat - s.subLat));
      worst.axis = Math.max(worst.axis, Math.abs(wrap180(fromUp([g.frame[6], g.frame[7], g.frame[8]], g.dir) - (s.axis - s.zenith))));
      const S = [0, 1, 2].map((k) => A.L.trueSun[k] * A.L.sunDistance - g.dir[k] * g.distance);
      if (s.phaseAngle > 3) worst.limb = Math.max(worst.limb, Math.abs(wrap180(fromUp(S, g.dir) - (s.limb - s.zenith))));
    }
  }
  assert.ok(worst.size < 1e-6, 'the drawn size against sky(): ' + worst.size); assert.ok(worst.flat < 1e-5, 'the flattening as seen (the search for the limb\'s narrowest is good to a few millionths): ' + worst.flat + ' ' + worst.flatId);
  assert.ok(worst.place < 0.5, 'the place, arcseconds from sky()\'s: ' + worst.place);
  assert.ok(worst.sub < 0.05, 'the place under the eye: ' + worst.sub); assert.ok(worst.axis < 0.01 && worst.limb < 0.01, `the north pole ${worst.axis}, the bright limb ${worst.limb}`);
  assert.ok(worst.phase < 0.01, 'the phase angle: ' + worst.phase);
  measured2.push(`size, place and turn at 5 instants from 1999 to 2030, the ${REST.length} bodies: the drawn limb within ${worst.size.toExponential(0)} of sky()'s diameter for the ${n.round / 5} round ones (the ${n.tri / 5} triaxial ones never wider than their longest axis nor narrower than their shortest), the flattening as seen within ${worst.flat.toExponential(0)}, the place within ${worst.place.toFixed(3)} arcseconds of sky()'s, the place under the eye within ${worst.sub.toFixed(3)} degrees, the north pole's angle within ${worst.axis.toFixed(4)}, the bright limb's ${worst.limb.toFixed(4)}, the phase angle ${worst.phase.toFixed(4)}`);
});

ok('the second slice: as played from the beach no moon is placed at all (only the far ones, once a minute, to know how far they are), and every one is a point; through a view narrowed on a planet its moons are placed only once they could be more than one', () => {
  const G3 = Gl.createGlobes(ALL, { lat: LAT, lon: LON }), pixel = 2 * Math.tan(27.5 * D2R) / 1912, t0 = Date.parse('2026-12-02T03:00:00Z');
  const step = (dt, px) => { const ms = t0 + dt * 1000, L = DAY.at(ms, 2); horizonMatrix(LAT, LON, ms, HZ); G3.at(ms, L, HZ, px); return G3.list; };
  const placed = (since) => G3.list.filter((g) => g.own && g.own.when >= since).map((g) => g.id);
  let list = step(0, pixel);
  assert.deepEqual(placed(t0), ['pluto', 'charon', 'eris', 'haumea', 'makemake'], 'as played, only the far ones, to know how far they are');
  for (const g of list) assert.equal(g.share, 0, g.id + ' is a point as played');
  list = step(1, pixel); assert.deepEqual(placed(t0 + 1000), [], 'a second later, none');
  list = step(61, pixel); assert.deepEqual(placed(t0 + 61000), ['pluto', 'charon', 'eris', 'haumea', 'makemake'], 'a minute later the far ones again');
  // the most any moon or dwarf is seen across as played: its nearest in two centuries (as the first slice's planets)
  const most = Math.max(...REST.filter((id) => BODIES[id].kind !== 'planet').map((id) => G3.list.find((g) => g.id === id).pixels));
  assert.ok(most > 0.005 && most < 0.05, 'the largest a moon is seen as played, judged by its planet\'s distance (Ganymede): ' + most);
  // through a view four hundred times narrower on Jupiter: its four large moons (and Titan, as large) could be more than a point
  list = step(62, pixel / 400);
  const now = placed(t0 + 62000), sizes = Object.fromEntries(list.filter((g) => g.own).map((g) => [g.id, g.pixels]));
  for (const id of ['io', 'europa', 'ganymede', 'callisto', 'titan']) assert.ok(now.includes(id) && sizes[id] > 1.5, id + ' placed at 400 times: ' + sizes[id]);
  for (const id of ['phobos', 'deimos', 'mimas', 'miranda', 'ariel']) assert.ok(!now.includes(id), id + ' is not placed: still far under a pixel');
  const gan = list.find((g) => g.id === 'ganymede');
  assert.ok(gan.share > 0.9, 'Ganymede is a sphere at 400 times');
  measured2.push(`as played from the beach (a pixel ${(pixel * R2D * 60).toFixed(2)} arcminutes) on 2 December 2026 the moons and dwarfs are at most ${most.toFixed(3)} pixels across and none is placed but Pluto, Charon, Eris, Haumea and Makemake, once a minute; through a view four hundred times narrower Io is ${sizes.io.toFixed(1)} pixels, Europa ${sizes.europa.toFixed(1)}, Ganymede ${sizes.ganymede.toFixed(1)} (${(100 * gan.share).toFixed(0)}% sphere), Callisto ${sizes.callisto.toFixed(1)} and Titan ${sizes.titan.toFixed(1)}, and only these are placed`);
});

ok('the second slice: Jupiter\'s four moons and Titan are points, as a small telescope shows them, placed with the planets twice a second and shown by their albedo; each point goes out as its sphere comes in; none is ever the key light', () => {
  assert.deepEqual([...MOON_POINTS], ['io', 'europa', 'ganymede', 'callisto', 'titan']);
  const D = createDaylight({ lat: LAT, lon: LON, stars: null }), t = Date.UTC(2026, 11, 2, 15, 0), L = D.at(t, 2), S = sky(LAT, LON, t, {}, { ids: ['jupiter', ...MOON_POINTS], height: 2 });
  assert.equal(L.planets.length, 7, 'the planets are the seven still');
  const V = {};
  for (const m of L.moons) {
    const s = S[m.id], h = position(m.id, t - 1000 * s.lightTime), r = Math.hypot(...h);
    near(m.lux, magLux(Gl.globeMagnitude(m.id, r / AU, s.distance / AU, s.phaseAngle)), 1e-9 * m.lux, m.id + ': its light by its albedo');
    near(Math.hypot(...m.j2000), 1, 1e-12); near(m.alt, s.alt, 1e-9, m.id + ': where sky() sees it');
    V[m.id] = -2.5 * Math.log10(m.lux / magLux(0));
    assert.notEqual(L.key.id, m.id);
  }
  within(V.ganymede, 4.4, 5.6, 'Ganymede, the brightest'); within(V.titan, 7.8, 8.8, 'Titan');
  const sep = (id) => Math.acos(clampU(S[id].east * S.jupiter.east + S[id].north * S.jupiter.north + S[id].up * S.jupiter.up)) * R2D * 60;
  const s = read('src/game/sky.js');
  assert.match(s, /pos = new Float32Array\(3 \* \(NS \+ NP \+ NM\)\)/, 'the points: the stars, the planets, the moons');
  assert.match(s, /L\.moons\.forEach\(\(m, i\) => \{ pos\.set\(m\.j2000, 3 \* \(NS \+ NP \+ i\)\); lux\[NS \+ NP \+ i\] = m\.lux \* moonFade\[i\];/, 'placed as the planets are, and gone as their spheres come in');
  assert.match(s, /else if \(G\.mi >= 0\) lux\[NS \+ NP \+ G\.mi\] = L\.moons\[G\.mi\]\.lux \* G\.fade;/);
  measured2.push(`the moons seen as points: on 2 December 2026 at 15:00 UTC, Jupiter 22 degrees up over the island, Io V ${V.io.toFixed(2)}, Europa ${V.europa.toFixed(2)}, Ganymede ${V.ganymede.toFixed(2)} and Callisto ${V.callisto.toFixed(2)}, ${['io', 'europa', 'ganymede', 'callisto'].map((id) => sep(id).toFixed(1)).join(', ')} arcminutes from Jupiter; Titan ${V.titan.toFixed(2)}`);
});

ok('the second slice, at real instants from the island: each disc\'s light against the magnitude its globe is held to, with the face, the phase and the distances as they are; Saturn\'s globe, and its point with the rings', () => {
  const rows = [];
  for (const t of ['2026-12-02T03:00:00Z', '2027-06-15T18:00:00Z']) {
    const A = at2(t);
    for (const g of A.list) {
      if (IDS.includes(g.id)) continue;
      const P = Gl.overPlace(Number.isFinite(g.subLat) ? g.subLat : 0, g.subLon), r = Math.sqrt(A.L.lux / g.sunLux) * A.L.sunDistance;
      const lux = discLux(g.id, P.eye, g.sun, r, g.distance, g.alpha), d = -2.5 * Math.log10(lux / Gl.lawLux(g.id, r, g.distance, g.alpha));
      const want = ['venus', 'uranus', 'neptune'].includes(g.id) ? magLux(A.sky[g.id].magnitude) : Gl.lawLux(g.id, r, g.distance, g.alpha);
      near(g.lux, want, 1e-6 * g.lux, g.id + ': the light it is shown by (a planet\'s point\'s, Saturn\'s globe alone, the rest by their albedo)');
      rows.push({ id: g.id, t, d, lat: g.subLat });
    }
  }
  for (const r of rows) { const m = GLOBE_MAPS[r.id], span = Math.max(Math.abs(m.turn[0]), Math.abs(m.turn[1])); assert.ok(Math.abs(r.d) < span + 0.15, `${r.id} at ${r.t}: ${r.d.toFixed(3)} mag (its faces turn by ${span})`); }
  const one = (id) => rows.find((x) => x.id === id && x.t === '2026-12-02T03:00:00Z');
  const S = at2('2026-12-02T03:00:00Z'), sat = S.list.find((g) => g.id === 'saturn'), ss = S.sky.saturn;
  const rings = -2.5 * Math.log10(magLux(ss.magnitude) / sat.lux);
  assert.ok(rings < 0 && rings > -0.5, 'the rings, open a few degrees, make its point the brighter: ' + rings);
  const w = rows.map((r) => Math.abs(r.d)), worstId = rows[w.indexOf(Math.max(...w))];
  measured2.push(`the same at two real instants from the island (2 December 2026 and 15 June 2027): every face as it is turned, within its own map's turning of the law (the farthest, ${name(worstId.id)} ${signed(worstId.d)} mag at ${worstId.t.slice(0, 10)}); on 2 December 2026 at 03:00 UTC Saturn is ${(ss.diameter * 3600).toFixed(2)} arcsec across from ${ss.subLat.toFixed(1)} degrees of its latitude at phase ${ss.phaseAngle.toFixed(1)}, its globe ${signed(one('saturn').d)} mag from Eq. 11, and its point, with the rings (Eq. 10), ${signed(rings, 2)} mag brighter than the globe alone: what the sphere gives up as it comes in, until the rings come`);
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

// ================================================================================================= THE THIRD SLICE
// Saturn's rings (SOLAR.md "The solar system's base layer, its third slice"): ringmaps.js (made by scripts/solar/rings.py),
// globes.js's ring numbers and RING_GLSL, sky.js's square of sky that holds them. Their numbers are measured3's.
import { RING_MAPS } from '../src/game/solar/ringmaps.js';
const measured3 = [];
const A_KM = BODIES.saturn.radii[0];
// the strip's medians over a span of radii (km): w P relative per colour, and tau
function span(lo, hi) {
  const S = Gl.ringStrip(), w = [], t = [];
  for (let i = 0; i < S.n; i += 1) { const r = RING_MAPS.inner + (i + 0.5) * (RING_MAPS.outer - RING_MAPS.inner) / S.n; if (r >= lo && r <= hi) { w.push([S.wp[3 * i], S.wp[3 * i + 1], S.wp[3 * i + 2]]); t.push(S.T[i] > 0 ? -Math.log(S.T[i]) : 6); } }
  const med = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
  return { tau: med(t), wp: [0, 1, 2].map((c) => med(w.map((v) => v[c]))), lum: med(w.map((v) => luminance(v))) };
}
ok('the third slice: the rings\' strip is Voyager\'s optical depth and Cassini\'s lit face, by radius: the C ring thin and neutral, the B ring opaque and reddest, the Cassini division, the A ring, the Encke gap, every edge where it is', () => {
  const S = Gl.ringStrip();
  assert.equal(S.n, 2048); assert.equal(S.bytes.length, 4 * 2048); assert.equal(RING_MAPS.inner, 72000); assert.equal(RING_MAPS.outer, 142500); assert.equal(RING_MAPS.a, A_KM);
  assert.deepEqual([...Gl.RINGED], ['saturn']);
  const C = span(75000, 91500), B = span(92500, 117000), CD = span(118000, 122000), A = span(122500, 133000), out = Gl.ringSample(138500), inside = Gl.ringSample(73000);
  within(C.tau, 0.05, 0.12, 'the C ring\'s tau'); within(B.tau, 1.2, 2.5, 'the B ring\'s tau'); within(CD.tau, 0.05, 0.2, 'the Cassini division\'s'); within(A.tau, 0.4, 0.7, 'the A ring\'s');
  within(B.lum, 0.9, 1.1, 'the B ring\'s w P is the scale'); within(C.lum, 0.25, 0.4, 'the C ring\'s particles a third as bright'); within(A.lum, 0.5, 0.7, 'the A ring\'s');
  assert.ok(B.wp[0] / B.wp[2] > 1.25, 'the B ring the reddest: ' + B.wp); assert.ok(C.wp[0] / C.wp[2] < 1.05 && CD.wp[0] / CD.wp[2] < 1.05, 'the C ring and the Cassini division neutral to bluish');
  assert.ok(out.T > 0.98 && inside.T > 0.97, 'beyond the A ring and inside the C ring, nearly clear');
  assert.ok(Gl.ringSample(133590).T > 0.9 && Gl.ringSample(133000).T < 0.7, 'the Encke gap, 325 km wide at 133,590 km');
  // the edges: where the depth steps (the B ring's outer edge at 117,500 km, the A ring's at 136,780: Voyager's and Cassini's)
  assert.ok(Gl.ringSample(117500).T < 0.6 && Gl.ringSample(117600).T > 0.95, 'the B ring ends between 117,500 and 117,600 km');
  assert.ok(Gl.ringSample(136700).T < 0.7 && Gl.ringSample(136900).T > 0.95, 'the A ring at 136,780');
  assert.ok(Gl.ringSample(71000).T === 1 && Gl.ringSample(143000).T === 1, 'outside the strip, no ring');
  assert.ok(/VG_2801/.test(RING_MAPS.credit) && /PIA06193/.test(RING_MAPS.credit), 'Voyager\'s volume and Cassini\'s picture credited');
  measured3.push(`the strip: 2048 texels of ${((RING_MAPS.outer - RING_MAPS.inner) / 2048).toFixed(1)} km from 72,000 to 142,500 km; by ring (the normal optical depth, then w P relative to the B ring's median, red over blue): the C ring ${C.tau.toFixed(2)}, ${C.lum.toFixed(2)}, ${(C.wp[0] / C.wp[2]).toFixed(2)}; the B ring ${B.tau.toFixed(2)}, ${B.lum.toFixed(2)}, ${(B.wp[0] / B.wp[2]).toFixed(2)}; the Cassini division ${CD.tau.toFixed(2)}, ${CD.lum.toFixed(2)}, ${(CD.wp[0] / CD.wp[2]).toFixed(2)}; the A ring ${A.tau.toFixed(2)}, ${A.lum.toFixed(2)}, ${(A.wp[0] / A.wp[2]).toFixed(2)}; the Encke gap lets through ${(100 * Gl.ringSample(133590).T).toFixed(0)}%`);
});

ok('the third slice: the rings\' phase law, K(alpha) over the globe\'s PHI: a surge to opposition, read from Eq. 10 to 6.5 degrees, then a power law through Cassini\'s own scale at 72.6; the tilt read from the fit', () => {
  const K = RING_MAPS.K, k = (a) => Gl.ringKappa(a) * Gl.phi('saturn', a);
  near(Gl.ringKappa(8), RING_MAPS.kappa.far[4], 1e-12, 'the two tables meet at 8 degrees'); near(Gl.ringKappa(7.99), Gl.ringKappa(8.01), 2e-3);
  assert.ok(k(0) > k(1) && k(1) > k(6.5) && k(6.5) > k(45) && k(45) > k(90) && k(90) > k(150), 'falling with phase');
  near(Gl.ringKappa(180), 0, 1e-9, 'nothing straight back to the Sun');
  near(k(K.alphaPicture) * Math.pow(Math.min(Math.max(Math.sqrt(0.259 * 0.403), K.tiltRange[0]), K.tiltRange[1]) / K.tiltRange[2], K.tilt), K.picture, 0.02, 'through the picture\'s own w P at 72.6 degrees');
  within(K.n, 1.5, 4, 'the power past 6.5 degrees'); within(K.tilt, 0, 0.6, 'the tilt\'s power');
  near(Gl.ringTilt(0.3, 0.3), 1, 1e-12); assert.ok(Gl.ringTilt(0.45, 0.45) >= Gl.ringTilt(0.1, 0.1));
  // the slab: lit, a thick layer at mu = mu0 gives w P / 8, a thin one w P tau / (4 mu) (each particle seen once); unlit, an opaque one nothing
  near(Gl.ringSlab(0, 0.4, 0.4, true), 1 / 8, 1e-12); near(Gl.ringSlab(Math.exp(-1e-4), 0.5, 0.5, true), 1e-4 / (4 * 0.5), 1e-8);
  near(Gl.ringSlab(0, 0.4, 0.3, false), 0, 1e-12); assert.ok(Gl.ringSlab(Math.exp(-0.1), 0.4, 0.3, false) > 0.5 * Gl.ringSlab(Math.exp(-0.1), 0.4, 0.3, true), 'a thin ring nearly as bright from either side');
  near(Gl.ringSlab(Math.exp(-0.2), 0.4, 0.4 + 1e-7, false), Gl.ringSlab(Math.exp(-0.2), 0.4, 0.4, false), 1e-6, 'the unlit face where mu = mu0');
  measured3.push(`the rings' phase law: K(alpha) = ${K.K0} (1 + ${K.surge} exp(-alpha / ${K.width})) (1 - ${K.slope} alpha) to 6.5 degrees (K the B ring's w P: ${k(0).toFixed(2)} at opposition, ${k(6.5).toFixed(2)} at 6.5), times (sqrt(mu mu0) / ${K.tiltRange[2]})^${K.tilt}; past 6.5 as (180 - alpha)^${K.n} through Cassini's own w P of ${K.picture} at ${K.alphaPicture} degrees (${k(45).toFixed(2)} at 45, ${k(90).toFixed(2)} at 90); against Eq. 10 at ${RING_MAPS.fit.n} Earth geometries from 1996 to 2033, rms ${RING_MAPS.fit.rms} mag where the rings are open past 3 degrees`);
});

// the look's place on the ellipsoid itself (equatorial radii), from globeHit's direction
const onSurface = (place) => { const R = BODIES.saturn.radii, k = 1 / Math.hypot(place[0], place[1], place[2] * R[0] / R[2]); return place.map((v) => v * k); };
ok('the third slice: a look crosses the ring plane where it does: on the look, in the plane, from far off and from beside Saturn; the rings\' outer edge is seen where it is; the square reaches it', () => {
  const rc = {}, h = {};
  for (const [D, lat] of [[22000, -6.1], [20, -20], [3.0, 12], [2.6, -40]]) {
    const P = Gl.overPlace(lat, 30), V = Gl.globeView('saturn', P.toward, P.right, P.up, D * A_KM), sun = [0, 0, -1];
    for (const [x, y] of [[0.3, 0.1], [-1.9, -0.2], [2.2, 0.05], [0.05, -0.9]]) {
      Gl.ringCross(V, x, y, sun, rc);
      // the crossing, worked straight: the eye D radii out, the look's direction, where z = 0
      const eye = P.eye.map((v) => v * D), look = [0, 1, 2].map((q) => P.toward[q] + (x * P.right[q] + y * P.up[q]) * V.tan), s = -eye[2] / look[2];
      const X = eye[0] + s * look[0], Y = eye[1] + s * look[1];
      if (s > 0) { near(rc.x, X, 1e-9 * Math.max(1, D), `the crossing from ${D} radii`); near(rc.y, Y, 1e-9 * Math.max(1, D)); assert.ok(rc.ahead); }
      else assert.ok(!rc.ahead, 'a crossing behind the eye is not taken');
      near(rc.mu, Math.abs(look[2]) / Math.hypot(...look), 1e-9, 'the look\'s cosine from the plane\'s normal');
    }
  }
  // from far off over latitude B, the outer edge's ellipse: R1 / a along the equator, R1 / a |sin B| across it (limb units)
  const B = -12.9, P = Gl.overPlace(B, 0), V = Gl.globeView('saturn', P.toward, P.right, P.up, 1.3e9);
  const edge = (ang) => { let lo = 0, hi = 3; for (let i = 0; i < 50; i += 1) { const m = (lo + hi) / 2; Gl.ringCross(V, m * Math.cos(ang), m * Math.sin(ang), [0, 0, -1], rc); if (rc.r < Gl.RING.out) lo = m; else hi = m; } return (lo + hi) / 2; };
  near(edge(0), Gl.RING.out, 1e-6, 'along the equator'); near(edge(Math.PI / 2), Gl.RING.out * Math.abs(Math.sin(B * D2R)), 2e-4 * Gl.RING.out, 'across it');
  near(Gl.ringPad(1e9), Gl.RING.out, 1e-9, 'the square reaches the rings from far off'); assert.ok(Gl.ringPad(3) > Gl.RING.out * 1.2, 'and farther in its own units from near');
  measured3.push(`the rings in the picture: from far off over ${B} degrees their outer edge stands ${edge(0).toFixed(4)} limbs out along the equator and ${edge(Math.PI / 2).toFixed(4)} across it (${Gl.RING.out.toFixed(4)} and ${(Gl.RING.out * Math.abs(Math.sin(B * D2R))).toFixed(4)}: 142,500 km over Saturn's 60,268, and that times sin B); a crossing from 2.6 to 22,000 radii out is on the look within 1e-9 of its radius`);
});

// Saturn's whole light, as the GPU's ringedLook draws it (one look a cell; the globe's albedo the fixture's six degree bands),
// over the globe's alone from over its equator at the same phase: its magnitude against Eq. 11's
const zonal = (lat) => { const B = fx.bodies.saturn, j = Math.min(B.rho.length - 1, Math.max(0, Math.floor((lat + 90) / B.cell))); return B.rho[j].reduce((x, y) => x + y, 0) / B.rho[j].length * fx.scale; };
function wholeLight(Be, Bs, alpha, rings = true, n = 760) {
  const b = Be * D2R, bs = Bs * D2R, cd = clampU((Math.cos(alpha * D2R) - Math.sin(b) * Math.sin(bs)) / (Math.cos(b) * Math.cos(bs))), dl = Math.acos(cd);
  const sun = [Math.cos(bs) * Math.cos(dl), Math.cos(bs) * Math.sin(dl), Math.sin(bs)], P = Gl.overPlace(Be, 0), V = Gl.globeView('saturn', P.toward, P.right, P.up, 1.3e9);
  const kap = Gl.ringKappa(alpha), m0 = Math.max(Math.abs(sun[2]), 1e-4), S = V.squash, D = [sun[0] * S[0], sun[1] * S[1], sun[2] * S[2]], aD = dot(D, D), sunR = Math.asin(695700 / (9.5 * AU));
  const h = {}, rc = {}, smp = { wp: [0, 0, 0], T: 1 }, X = 2.42, Y = 1.12, dx = 2 * X / n, ny = Math.round(n * Y / X);
  let sum = 0;
  for (let j = 0; j < ny; j += 1) for (let i = 0; i < n; i += 1) {
    const x = -X + (i + 0.5) * dx, y = -Y + (j + 0.5) * dx, b2 = Gl.globeHit(V, x, y, h);
    let G = 0, front = false;
    if (b2 < 1) {
      const mu = dot(h.normal, h.eye), mu0 = dot(h.normal, sun), at = onSurface(h.place);
      if (mu0 > 0 && mu > 0) {
        G = zonal(h.lat) * Gl.shade('saturn', mu0, mu);
        if (rings && at[2] * sun[2] < 0) { const u = -at[2] / sun[2]; G *= Math.pow(Gl.ringSample(Math.hypot(at[0] + u * sun[0], at[1] + u * sun[1]) * A_KM, smp).T, 1 / m0); }
      }
      front = at[2] * V.mid[2] > 0;
    }
    let ringL = 0, Tv = 1;
    if (rings) {
      Gl.ringCross(V, x, y, sun, rc);
      if (rc.ahead) {
        Gl.ringSample(rc.r * A_KM, smp);
        if (smp.T < 0.9999) {
          const bD = rc.x * D[0] + rc.y * D[1], hh = Math.sqrt(Math.max(0, rc.r * rc.r - bD * bD / aD)), along = -bD / Math.sqrt(aD);
          const t = along > 0 ? clamp01(((hh - 1) / (sunR * along + dx * 0.5) + 1) / 2) : 1, lit = t * t * (3 - 2 * t);
          ringL = kap * luminance(smp.wp) * Gl.ringTilt(rc.mu, m0) * Gl.ringSlab(smp.T, rc.mu, m0, rc.lit) * lit;
          Tv = Math.pow(smp.T, 1 / rc.mu);
        }
      }
    }
    sum += b2 < 1 ? (front ? ringL + Tv * G : G) : ringL;
  }
  return sum * dx * dx;
}
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const eq11 = (a) => (a <= 6 ? -8.95 + a * (-3.7e-4 + a * 6.16e-4) : -8.94 + a * (2.446e-4 + a * (2.672e-4 + a * (-1.505e-6 + a * 4.767e-9))));
const DATES = ['1999-11-06', '2002-12-17', '2005-01-13', '2009-09-04', '2013-04-28', '2017-06-15', '2022-08-14', '2025-09-21', '2026-12-02T10:30:00Z', '2027-06-15', '2027-10-18', '2032-01-15'];
ok('the third slice: Saturn\'s whole light, its globe and its rings with their shadows, is Mallama and Hilton\'s Eq. 10 at the Earth\'s own geometries: within 0.035 mag where the rings are open past 3 degrees, and never brighter by more than 0.09 near the crossings, where Eq. 10 itself falls below the paper\'s globe alone', () => {
  const rows = [];
  for (const d of DATES) {
    const t = Date.parse(d.length > 10 ? d : d + 'T12:00:00Z'), s = sky(0, 0, t, {}, { ids: ['saturn'], refraction: false }).saturn;
    const B = s.subLat, Bs = s.sunLat, a = s.phaseAngle, beta = B * Bs > 0 ? Math.sqrt(B * Bs) : 0;
    const whole = wholeLight(B, Bs, a), alone = wholeLight(0, 0, a, false);
    const v = eq11(a) - 2.5 * Math.log10(whole / alone), v10 = magnitudeOf('saturn', 1, 1, a, B, Bs), dm = v - v10;
    rows.push({ d: d.slice(0, 10), B, Bs, a, beta, dm, globe: eq11(a) - 2.5 * Math.log10(wholeLight(B, Bs, a, false) / alone) - v10 });
    if (beta > 3) assert.ok(Math.abs(dm) < 0.035, `${d}: the whole light ${dm.toFixed(4)} mag from Eq. 10 (open ${beta.toFixed(1)} degrees)`);
    else assert.ok(dm < 0.01 && dm > -0.09, `${d}: ${dm.toFixed(4)} near the crossing`);
  }
  // the step the second slice left: the globe alone against the point (Eq. 10) on 2 December 2026, and now the whole
  const now = rows.find((r) => r.d === '2026-12-02'), wide = rows.find((r) => r.d === '2002-12-17');
  assert.ok(now.globe > 0.05 && Math.abs(now.dm) < 0.035, 'on 2 December 2026 the globe alone was the fainter by ' + now.globe.toFixed(3));
  assert.ok(wide.globe > 0.7 && Math.abs(wide.dm) < 0.035, 'with the rings open 26.6 degrees, by ' + wide.globe.toFixed(3));
  measured3.push(`Saturn's whole light under the law, the globe and the rings with their shadows, against Eq. 10 (mag; one look a cell, the globe's six degree bands) at ${rows.length} Earth geometries: ${rows.map((r) => `${r.d} (open ${r.beta.toFixed(1)}, phase ${r.a.toFixed(1)}) ${signed(r.dm)}`).join('; ')}; the globe alone, as the second slice drew it, stood ${signed(now.globe)} from it (the fainter) on 2 December 2026 and ${signed(wide.globe)} on 17 December 2002`);
});

ok('the third slice: the strip\'s smaller levels keep the rings\' light at the slant they are seen at, which plain means do not', () => {
  const S = Gl.ringStrip();
  for (const m of [4.4, 16]) {
    const L = Gl.ringLevels(m), light = (lv) => { let s = 0; for (let i = 0; i < lv.width; i += 1) { const T = lv.data[4 * i + 3] / 255, w = luminance([0, 1, 2].map((c) => lv.data[4 * i + c] / 255 * RING_MAPS.wpScale)); s += w * (1 - T ** m) * (S.n / lv.width); } return s; };
    const top = light(L[0]);
    for (const lv of L.slice(1)) near(light(lv) / top, 1, 0.02, `the level of ${lv.width} at the slant ${m}`);
    // plain means, as the GPU would make them, against it at the smallest level
    let w = 0, T = 0; for (let i = 0; i < S.n; i += 1) { w += luminance([S.wp[3 * i], S.wp[3 * i + 1], S.wp[3 * i + 2]]) / S.n; T += S.T[i] / S.n; }
    if (m === 16) { const plain = w * (1 - T ** m) * S.n / top; assert.ok(Math.abs(plain - 1) > 0.05, 'plain means do not keep it: ' + plain); measured3.push(`the strip's smaller levels keep the rings' light at the slant seen (within 2% at every level at slants 4.4 and 16, where plain means of w P and exp(-tau) give ${(100 * plain).toFixed(0)}% of it at the smallest)`); }
  }
});

ok('the third slice: the GPU draws the rings from the same numbers: the chunk written from the constants, Saturn\'s square premultiplied and wide enough, the strip a texture with globes.js\'s levels; nothing fetched for it', () => {
  const g = Gl.RING_GLSL;
  assert.ok(!/NaN|undefined|Infinity/.test(g), 'no number failed to print');
  for (const fn of ['ringAt', 'ringSlab', 'ringedLook', 'ringRadii', 'ringedPixel']) assert.ok(new RegExp(`\\b(vec2|vec3|vec4|float) ${fn}\\(`).test(g), fn);
  assert.ok(Gl.GLOBE_GLSL.includes('vec3 globeLightAt(') && Gl.GLOBE_GLSL.includes('vec3 globeLight(vec2 p, out float b2) { vec3 Pq; return globeLightAt(p, b2, Pq); }'), 'the globe\'s light as before, its place handed on');
  const s = read('src/game/sky.js');
  assert.match(s, /\$\{GLOBE_GLSL\}\n\$\{RING_GLSL\}/, 'the globe\'s fragment reads the rings\' chunk');
  assert.match(s, /if \(ringed\) Object\.assign\(material, \{ blending: THREE\.CustomBlending, blendSrc: THREE\.OneFactor, blendDst: THREE\.OneMinusSrcAlphaFactor/, 'Saturn\'s square premultiplied');
  assert.match(s, /u\.uGPad\.value = \(u\.uRingOn\.value > 0 \? g\.pad : 1\) \+ 4 \/ g\.pixels;/, 'and wide enough to hold the rings');
  assert.match(s, /ringTex\.mipmaps = levels;/, 'the strip\'s levels globes.js\'s');
  assert.ok(!/import\b/.test(read('src/game/solar/ringmaps.js').replace(/^\s*\/\/.*$/gm, '')), 'ringmaps.js imports nothing');
  assert.ok(!/Date\.now\(|Math\.random\(|document\.|window\./.test(read('src/game/solar/ringmaps.js')), 'and asks no clock, no page');
  assert.ok(read('scripts/solar/rings.py').length > 2000 && !/\/Users\/|\.scratch/.test(read('scripts/solar/rings.py')), 'the rings can be made again, by scripts/solar/rings.py');
  // the rings' numbers are with the sky's modules (globes.js imports them): no file is fetched for the rings
  assert.match(read('src/game/solar/globes.js'), /import \{ RING_MAPS \} from '\.\/ringmaps\.js';/);
  measured3.push(`the rings' numbers: ringmaps.js, ${(read('src/game/solar/ringmaps.js').length / 1024).toFixed(1)} KB, one more of the sky's modules (fetched with them behind the switch, not before); no map is fetched for the rings`);
});

// `node test/globes.test.mjs --measured` prints only the lines measured so far, for writing them into SOLAR.md
if (process.argv.includes('--measured')) { for (const line of measured) console.log(line); console.log('--- the second slice'); for (const line of measured2) console.log(line); console.log('--- the third slice'); for (const line of measured3) console.log(line); process.exit(0); }

ok('SOLAR.md and the README say what was built, with each map\'s credit, in the numbers these checks just measured', () => {
  const md = read('SOLAR.md'), readme = (read('README.md') + read('CHANGELOG.md'));
  assert.match(md, /## The solar system's base layer, its first slice: the planets as globes \(29 November 2026\)/);
  for (const part of ['Lommel-Seeliger', 'Minnaert', 'Mallama', 'PIA07782', 'MESSENGER', 'NASA 3D Resources', 'globe-maps.py', 'base.py', '### What is approximated in the globes', '### What the next slices need from here']) assert.ok(md.includes(part), 'SOLAR.md says: ' + part);
  for (const id of IDS) assert.ok(md.includes(GLOBE_MAPS[id].credit), 'SOLAR.md credits the map of ' + id);
  for (const line of measured) assert.ok(md.includes(line[0].toUpperCase() + line.slice(1)), 'SOLAR.md is behind the measurement: ' + line);
  assert.match(readme, /- \*\*2026-11-29\*\*( \(latest\))? — \*\*The solar system's base layer, its first slice: the planets as globes/, 'its line (the latest until the next)');
  assert.ok(readme.indexOf('the planets as globes') < readme.indexOf('Lord Howe Island\'s rocks, and what the sea leaves'), 'newest first');
});

ok('SOLAR.md and the README say what the second slice built, with every map\'s credit, in the numbers these checks just measured', () => {
  const md = read('SOLAR.md'), readme = (read('README.md') + read('CHANGELOG.md'));
  assert.match(md, /## The solar system's base layer, its second slice: every other body as a globe \(1 December 2026\)/);
  for (const part of ['Eq. 11', 'Eq. 12', 'Ortiz', 'PIA18668', 'PIA06193', 'PIA17474', 'nh_derived', 'STOPGAP', 'saturn-bands.py', 'pluto-nh.py', '### What is approximated in the second slice', 'Saturn\'s step', '**Rough until the third slice**']) assert.ok(md.includes(part), 'SOLAR.md says: ' + part);
  for (const id of ALL) assert.ok(md.includes(GLOBE_MAPS[id].credit), 'SOLAR.md credits the map (or says there is none) of ' + id);
  for (const line of measured2) assert.ok(md.includes(line[0].toUpperCase() + line.slice(1)), 'SOLAR.md is behind the measurement: ' + line);
  assert.match(readme, /- \*\*2026-12-0[12]\*\* \([^)]*\) — \*\*The solar system's base layer, its second slice: every other body as a globe/, 'its line');
  assert.ok(readme.indexOf('its second slice: every other body') < readme.indexOf('its first slice: the planets as globes'), 'newest first');
});

ok('SOLAR.md and the README say what the third slice built, with the rings\' credits, in the numbers these checks just measured', () => {
  const md = read('SOLAR.md'), readme = (read('README.md') + read('CHANGELOG.md'));
  assert.match(md, /## The solar system's base layer, its third slice: Saturn's rings \(2 December 2026\)/);
  for (const part of ['VG_2801', 'PIA06193', 'rings.py', 'ringmaps.js', 'Eq. 10', 'single-scattering slab', 'tilt effect', '### What is approximated in the third slice', '### What the next slices need from here', 'the paper\'s two equations disagree']) assert.ok(md.includes(part), 'SOLAR.md says: ' + part);
  for (const line of measured3) assert.ok(md.includes(line[0].toUpperCase() + line.slice(1)), 'SOLAR.md is behind the measurement: ' + line);
  for (const t of ['FRAMES_AND_SMOKES', 'SMOKES_LINE']) assert.ok(!md.includes(t), 'every number in: ' + t);
  assert.match(readme, /- \*\*2026-12-02\*\* \([^)]*\) — \*\*The solar system's base layer, its third slice: Saturn's rings/, 'its line');
  assert.ok(readme.indexOf('its third slice: Saturn\'s rings') < readme.indexOf('its second slice: every other body'), 'newest first');
});

ok('SOLAR.md and the README say where the twelve measured moons\' and dwarfs\' colours come from, and which are still owed', () => {
  const md = read('SOLAR.md'), readme = (read('README.md') + read('CHANGELOG.md'));
  assert.match(md, /## The colours of twelve moons and dwarfs \(2 December 2026\)/);
  for (const part of ['Icarus 375, 114803', 'Alvarez-Candal', 'ApJ 639, 1238', 'ApJ 752, 5', 'scripts/solar/colours.py', 'Mayorga', 'byte for byte', '**Still grey, owed**']) assert.ok(md.includes(part), 'SOLAR.md says: ' + part);
  for (const id of ['mimas', 'enceladus', 'tethys', 'dione', 'rhea', 'eris', 'haumea', 'makemake']) assert.ok(md.includes('0x' + BODIES[id].color.toString(16).padStart(6, '0')), id + ': its colour in SOLAR.md');
  assert.match(readme, /- \*\*2026-12-02\*\* \([^)]*\) — \*\*Eight more bodies in their measured colours/, 'its line');
  assert.ok(readme.indexOf('Eight more bodies in their measured colours') < readme.indexOf('its third slice: Saturn\'s rings'), 'newest first');
});

console.log('\n  what was measured (SOLAR.md keeps these):');
for (const line of measured) console.log('    ' + line);
console.log(`\n${passed} checks passed.`);
