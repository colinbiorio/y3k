// globes.js — THE PLANETS AS GLOBES, AS NUMBERS: how a body is turned (the IAU's rotation, from the clockwork), what
// lights it (the Sun, by the inverse square of its true distance), the light law its face gives back, how a look from
// anywhere meets its true shape, and when it is a point, a disc, or a sphere with its map. No page and no three in it:
// the tests run it, and sky.js draws with it. GLOBE_GLSL (at the foot) is the same written out for the GPU from the same
// constants, so the two cannot drift apart. SOLAR.md "The solar system's base layer" says what is physical, what is
// chosen and what is owed. It is THE MOON'S LAW MADE GENERAL (moon.js): the Moon keeps its own file, with its relief,
// its shadows and its earthshine.
//
// THE FACE is one picture a body (globemaps.js says their layout; scripts/solar/base.py made them): the albedo from a
// mission's map, on the body's measured albedo and colour, in its own IAU frame. A look that meets the body is a place on
// its surface; the body's own axes (orientation(id) at the instant its light left: the clockwork) say which place, so its
// spin, the tilt of its axis and the face it turns to us all come out of the rotation itself and are not drawn on.
//
// THE SHAPE is the body's own three radii (bodies.js: the IAU's): Jupiter is a sixteenth flatter through its poles than
// across its equator, and is drawn so. A look is met with the ellipsoid in a space squashed until it is a unit sphere, and
// worked out from the look's small offset from the body's middle, never from two nearly equal directions: the same lines
// serve a planet a few arcseconds across in a telescope and one that fills the picture from a ship beside it.
//
// THE LIGHT LAW: a place of albedo rho, lit at the cosine mu0 and seen at the cosine mu of its normal, under a light of
// E lux at a phase angle alpha, gives
//     L = E rho PHI(alpha) f(mu0, mu) / pi   cd/m2
//   f = 2 mu0 / (mu0 + mu)             a body without air (Lommel-Seeliger, as the Moon: a full disc as bright at its limb
//                                      as at its middle, which is how Mercury and Mars at opposition look)
//   f = (k + 1/2) mu0^k mu^(k - 1)     a giant's cloud deck (M. Minnaert's law, Astrophys. J. 93, 403, 1941: darkened to
//                                      the limb; k = 1 is Lambert's law; the factor keeps a full disc's mean at rho)
// PHI is fitted per body (scripts/solar/globe-maps.py) so that the whole disc's light, with the body's own shape and map,
// is the clockwork's magnitude at every phase (A. Mallama and J. L. Hilton, Astronomy and Computing 25, 10, 2018): it
// carries the surface's own scattering, an airless body's opposition surge and roughness, a cloud deck's forward throw.
// Jupiter's k is CHOSEN (T-II): 1, Lambert's. Its measured exponents, by latitude and colour (I. Mendikoa et al., A&A
// 607, A72, 2017, tables B1 to B8, which use the law in this form), have not been read, and are owed. Every other cloud
// deck (Venus, Saturn, Uranus, Neptune, Titan's haze) is given the same k, CHOSEN the same way (globemaps.js says so).
//
// SINCE THE SECOND SLICE every body of bodies.js but the Sun, the Earth and the Moon is here: the moons, Pluto and the
// far dwarfs too. Those the magnitude law of the planets does not cover are held to their albedo (globeMagnitude, below),
// and those daylight.js does not place (it places the seven planets) are placed here by the clockwork's own sky(), only
// while they could be more than a point. A body without a map (Venus' cloud tops, Uranus, Titan's haze, the three far
// dwarfs no one has seen as more than a point) wears its measured albedo and colour, and asks for no file.
//
// SINCE THE THIRD SLICE Saturn wears its rings (ringmaps.js, made by scripts/solar/rings.py): a lit, translucent annulus
// in its equatorial plane, its structure Voyager 2's occultation of delta Scorpii (the normal optical depth tau every 10 km,
// here in 2048 texels of 34 km) and its particles' light read from Cassini's lit face, a single-scattering slab:
//     I/F = w P(alpha) mu0 / (4 (mu + mu0)) (1 - exp(-tau (1/mu + 1/mu0)))          the face the Sun is on
//     I/F = w P(alpha) mu0 / (4 (mu - mu0)) (exp(-tau / mu) - exp(-tau / mu0))       the other face (light come through)
// mu and mu0 the cosines of the look and of the Sun's way from the ring plane's normal. w P(alpha) = K(alpha) wP_rel(r):
// one phase function for every radius (T-II), K set so that the whole of Saturn, its globe as the second slice set it
// (dimmed where the rings stand in front of it, exp(-tau / mu), and where their shadow falls, exp(-tau / mu0)) and its
// rings (dimmed where the globe hides them or shades them), is as bright as Mallama and Hilton's Eq. 10 at the Earth's
// own geometries: the equation's sin(beta) terms ARE the rings. Its point and its sphere then show one light.
import { GLOBE_MAPS, GLOBE_PHI_STEP } from './globemaps.js';
import { RING_MAPS } from './ringmaps.js';
import { orientation, knowsRotation, magnitudeOf, refraction, sky as skyOf, horizonMatrix, OBLIQUITY, AU, BODIES } from './ephemeris.js';
import { magLux } from './night.js';
import { luminance, shown, sunIlluminance, sunThrough, EYE } from './air.js';

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const smooth01 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// the bodies drawn as globes (the Sun, the Earth and the Moon are drawn otherwise), and those of them that have a map
export const GLOBES = Object.freeze(Object.keys(GLOBE_MAPS));
export const MAPPED = Object.freeze(GLOBES.filter((id) => !!GLOBE_MAPS[id].file));
export const MINNAERT = 'minnaert';

// ------------------------------------------------------------------------------------------- the law
// PHI at a phase angle (degrees), between the table's entries
export function phi(id, alpha) {
  const t = GLOBE_MAPS[id].phi, x = clamp(alpha, 0, 180) / GLOBE_PHI_STEP, i = Math.min(t.length - 2, Math.floor(x)), f = x - i;
  return t[i] * (1 - f) + t[i + 1] * f;
}
// f(mu0, mu): nothing where the light does not reach, or the eye
export function shade(id, mu0, mu) {
  if (!(mu0 > 0 && mu > 0)) return 0;
  const m = GLOBE_MAPS[id];
  return m.law === MINNAERT ? (m.k + 0.5) * Math.pow(mu0, m.k) * Math.pow(mu, m.k - 1) : 2 * mu0 / (mu0 + mu);
}
// L for a place of albedo rho (one colour) under E lux at the phase angle alpha (degrees)
export const globeLuminance = (id, E, rho, alpha, mu0, mu) => E * rho * phi(id, alpha) * shade(id, mu0, mu) / Math.PI;
// the Sun's light at a body r km from it (lux, on a plane facing it), and the body's whole light at an eye d km from
// it by the magnitude below (lux above any air): what the drawn disc's light is held to
export const sunAt = (r) => sunIlluminance(r);
export const lawLux = (id, r, d, alpha) => magLux(globeMagnitude(id, r / AU, d / AU, alpha));

// THE MAGNITUDE A GLOBE'S WHOLE DISC IS HELD TO (r its distance from the Sun and d from the eye, au; a the phase angle,
// degrees):
//   the planets   the clockwork's own: A. Mallama and J. L. Hilton, Astronomy and Computing 25, 10 (2018), as sky() has it
//   Saturn        ITS GLOBE ALONE, its rings being the next slice: the same paper's Eq. 11 to 6 degrees of phase,
//                   V = 5 log10(r d) - 8.95 - 3.7e-4 a + 6.16e-4 a^2,
//                 and its Eq. 12 past it (to 150 degrees, from Pioneer's phase curve),
//                   V = 5 log10(r d) - 8.94 + 2.446e-4 a + 2.672e-4 a^2 - 1.505e-6 a^3 + 4.767e-9 a^4.
//                 sky()'s Saturn, which its point shows, is the paper's Eq. 10 within 6.5 degrees: the globe and its rings
//   the rest      the moons, Pluto and the dwarfs, for which the paper has no equation (sky()'s NaN): THE BODY'S GEOMETRIC
//                 ALBEDO p AT FULL PHASE (bodies.js; Iapetus, two-faced, the mean of its two), over the cross-section of
//                 the sphere of its volume, falling with phase as the Moon's light falls (the clockwork's own lunar law):
//                   V = -26.74 - 2.5 log10(p (R / au)^2) + 5 log10(r d) + m(a) - m(0),  R = (a b c)^(1/3), m the Moon's
//                 SAID, NOT MEASURED: each moon's own phase curve and opposition surge are its own (the icy moons' surge is
//                 far steeper than the Moon's), and a light curve that turns with the face (Pluto's, Iapetus') comes from
//                 the map alone
export const fullAlbedo = (id) => { const b = BODIES[id]; return b.albedoTrailing ? (b.albedo + b.albedoTrailing) / 2 : b.albedo; };
export const volumeRadius = (id) => { const r = BODIES[id].radii; return Math.cbrt(r[0] * r[1] * r[2]); };
export function globeMagnitude(id, r, d, a) {
  if (id === 'saturn') {
    const base = 5 * Math.log10(r * d);
    return a <= 6 ? base - 8.95 + a * (-3.7e-4 + a * 6.16e-4) : base - 8.94 + a * (2.446e-4 + a * (2.672e-4 + a * (-1.505e-6 + a * 4.767e-9)));
  }
  const v = magnitudeOf(id, r, d, a);
  if (Number.isFinite(v)) return v;
  const R = volumeRadius(id) / AU;
  return -26.74 - 2.5 * Math.log10(fullAlbedo(id) * R * R) + 5 * Math.log10(r * d) + magnitudeOf('moon', 1, 1, a) - magnitudeOf('moon', 1, 1, 0);
}

// ------------------------------------------------------------------------------------------- the rings (Saturn's)
// RINGED: the bodies drawn with rings. The strip (ringmaps.js), decoded once: per texel w P relative to the B ring's median
// in three colours, and exp(-tau) at normal incidence; ringSample() reads it as the GPU does at its finest level (between
// texel centres; outside the strip, no ring).
export const RINGED = Object.freeze(['saturn']);
const RM = RING_MAPS, RING_IN = RM.inner / RM.a, RING_OUT = RM.outer / RM.a;
export const RING = Object.freeze({ inner: RM.inner, outer: RM.outer, texels: RM.texels, wpScale: RM.wpScale, a: RM.a, in: RING_IN, out: RING_OUT, tilt: RM.K.tilt, tiltRange: Object.freeze([...RM.K.tiltRange]) });
let STRIP = null;
// THE STRIP'S SMALLER LEVELS (what a pixel that spans many texels reads) are made here, not by the GPU: the light of a
// plain mean of w P and of exp(-tau) is not the mean of the light where a bright opaque ring lies beside a clear one (for
// the whole strip seen at a slant of 16, 9% too much), nor is what it lets through. Each level keeps instead, over the texels it stands for, the mean of exp(-tau)^m and of w P (1 - exp(-tau)^m) at
// the slant m = 1/mu + 1/mu0 the rings are seen and lit at (ringSlant; remade when it moves by a tenth): so a small
// Saturn's rings give the light the large one's do (measured, SOLAR.md).
export const ringSlant = (mu, mu0) => clamp(1 / Math.max(mu, 1e-3) + 1 / Math.max(mu0, 1e-3), 2, 400);
export function ringLevels(m) {
  const S = ringStrip();
  if (S.m && Math.abs(S.m / m - 1) < 0.1) return S.levels;
  const n = S.n, levels = [{ data: S.bytes, width: n, height: 1 }];
  let A = Float64Array.from(S.T, (t) => t ** m), Bl = Float64Array.from(S.wp, (w, k) => w * (1 - A[Math.floor(k / 3)])), W = Float64Array.from(S.wp);
  for (let k = n >> 1; k >= 1; k >>= 1) {
    const a = new Float64Array(k), b = new Float64Array(3 * k), w = new Float64Array(3 * k), data = new Uint8Array(4 * k);
    for (let i = 0; i < k; i += 1) {
      a[i] = (A[2 * i] + A[2 * i + 1]) / 2;
      for (let c = 0; c < 3; c += 1) {
        b[3 * i + c] = (Bl[6 * i + c] + Bl[6 * i + 3 + c]) / 2; w[3 * i + c] = (W[6 * i + c] + W[6 * i + 3 + c]) / 2;
        const e = 1 - a[i], v = e > 1e-4 ? b[3 * i + c] / e : w[3 * i + c];
        data[4 * i + c] = Math.round(clamp(v / RM.wpScale, 0, 1) * 255);
      }
      data[4 * i + 3] = Math.round(clamp(a[i] ** (1 / m), 0, 1) * 255);
    }
    levels.push({ data, width: k, height: 1 }); A = a; Bl = b; W = w;
  }
  S.m = m; S.levels = levels;
  return levels;
}
export function ringStrip() {
  if (STRIP) return STRIP;
  const s = atob(RM.strip), n = RM.texels, bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) bytes[i] = s.charCodeAt(i);
  const wp = new Float64Array(3 * n), T = new Float64Array(n);
  for (let i = 0; i < n; i += 1) { for (let c = 0; c < 3; c += 1) wp[3 * i + c] = bytes[4 * i + c] / 255 * RM.wpScale; T[i] = bytes[4 * i + 3] / 255; }
  STRIP = { bytes, wp, T, n, m: 0, levels: null };
  return STRIP;
}
export function ringSample(rKm, out = { wp: [0, 0, 0], T: 1 }) {
  const S = ringStrip(), u = (rKm - RM.inner) / (RM.outer - RM.inner);
  if (!(u > 0 && u < 1)) { out.wp[0] = out.wp[1] = out.wp[2] = 0; out.T = 1; return out; }
  const x = u * S.n - 0.5, i0 = clamp(Math.floor(x), 0, S.n - 1), i1 = clamp(i0 + 1, 0, S.n - 1), f = clamp(x - Math.floor(x), 0, 1);
  for (let c = 0; c < 3; c += 1) out.wp[c] = S.wp[3 * i0 + c] * (1 - f) + S.wp[3 * i1 + c] * f;
  out.T = S.T[i0] * (1 - f) + S.T[i1] * f;
  return out;
}
// K(alpha) over the globe's PHI(alpha): the rings' factor on the globe's own (sunK), every quarter degree to 8, then every two
export function ringKappa(alpha) {
  const k = RM.kappa, a = clamp(alpha, 0, 180);
  const t = a < (k.near.length - 1) * k.nearStep ? k.near : k.far, step = t === k.near ? k.nearStep : k.farStep;
  const x = a / step, i = Math.min(t.length - 2, Math.floor(x)), f = x - i;
  return t[i] * (1 - f) + t[i + 1] * f;
}
// how far from a ringed body's middle its rings can be seen, in units of the limb's tangent, for an eye D equatorial radii
// away (the sphere that holds the rings' outer edge, seen from there)
export const ringPad = (D) => (D > RING_OUT * 1.0001 ? RING_OUT * Math.sqrt(D * D - 1) / Math.sqrt(D * D - RING_OUT * RING_OUT) : 64);
// the tilt: the rings brighten as they open more than one scattering says (their "tilt effect"), sqrt(mu mu0) to a power the fit read
export const ringTilt = (mu, mu0) => Math.pow(clamp(Math.sqrt(mu * mu0), RING.tiltRange[0], RING.tiltRange[1]) / RING.tiltRange[2], RING.tilt);
// the slab: I/F over w P, for a layer of normal transmission T seen at mu and lit at mu0, on the face the Sun is on (lit) or the other
export function ringSlab(T, mu, mu0, lit) {
  if (!(mu > 0 && mu0 > 0)) return 0;
  const e = (m) => (T > 0 ? Math.pow(T, 1 / m) : 0);
  if (lit) return mu0 / (4 * (mu + mu0)) * (1 - (T > 0 ? Math.pow(T, 1 / mu + 1 / mu0) : 0));
  if (Math.abs(mu - mu0) > 1e-6) return mu0 / (4 * (mu - mu0)) * (e(mu) - e(mu0));
  const tau = T > 0 ? -Math.log(T) : 50; return tau / (4 * mu0) * Math.exp(-tau / mu0);
}
// where the look p (globeView's numbers) crosses the ring plane: its radius (equatorial radii), whether it is ahead of the eye,
// the look's cosine from the plane's normal, and whether the face seen is the one the Sun is on. In doubles, as the GPU does:
// R = dist (mid_z q - q_z mid) / (mid_z + q_z), never the difference of two nearly equal points
export function ringCross(V, x, y, sun, out = {}) {
  const den = V.num[0] + x * V.num[1] + y * V.num[2], q = [0, 1, 2].map((k) => (x * V.a1[k] + y * V.a2[k]) / den), m = V.mid, S = V.squash;
  const dz = m[2] + q[2], k = V.dist / dz;
  out.ahead = V.dist * m[2] / dz > 0;
  out.x = k * (m[2] * q[0] - q[2] * m[0]); out.y = k * (m[2] * q[1] - q[2] * m[1]); out.r = Math.hypot(out.x, out.y);
  const u = [(m[0] + q[0]) / S[0], (m[1] + q[1]) / S[1], (m[2] + q[2]) / S[2]];
  out.mu = Math.abs(u[2]) / Math.hypot(u[0], u[1], u[2]); out.mu0 = Math.abs(sun[2]);
  out.lit = -m[2] * sun[2] > 0;                                   // the eye (at -dist mid) on the Sun's side of the plane
  out.q = q;
  return out;
}

// ------------------------------------------------------------------------------------------- a point, a disc, a sphere
// HOW A BODY IS DRAWN BY HOW LARGE IT IS SEEN (its equatorial diameter, in pixels):
//   under GROW.disc[0]   a point, as the night draws it: shown by how far it stands over the eye's threshold (night.js)
//   between the two      the point goes out as the sphere comes in, each by the same smooth share, so nothing pops
//   over GROW.disc[1]    the sphere alone: its true shape, its phase, its law. Until GROW.map it wears its mean albedo
//                        (a disc of a few pixels cannot show more), and at GROW.map its map is asked for, once, and
//                        comes in over MAP_IN seconds. The map is read at the level a pixel covers, so a disc of six
//                        pixels is the map's own mean there and the detail arrives as the body grows.
// From the island's beach a pixel is 1.9 arcminutes and Jupiter 0.8 at its largest: every planet is a point there, as it
// is to the eye, nothing here is drawn and no map is fetched. A telescope, or a ship on its way, grows them.
export const GROW = Object.freeze({ disc: Object.freeze([1.5, 4]), map: 5 });
export const MAP_IN = 0.6;
export const sphereShare = (pixels) => smooth01(GROW.disc[0], GROW.disc[1], pixels);

// ------------------------------------------------------------------------------------------- a look at a body
// globeView(id, toward, right, up, km, out): the numbers a look needs, for an eye `km` from the body's middle. `toward`
// is the unit direction from the eye to the middle, `right` and `up` the picture's own axes there (unit, square to it and
// to each other), all three in THE BODY'S OWN AXES (x through its prime meridian, z its north pole). A look is then two
// numbers p = (x, y) in the picture's plane, in units of `tan`: the tangent of the angle its equatorial radius is seen at,
// so that |p| = 1 is the limb of the sphere that holds the body. What is filled (squashed space: the body's axes each
// over its own radius, times the equatorial, so the body is a unit sphere):
//   mid      toward the middle, unit            num   [m, k1, k2]: the look is mid (m + x k1 + y k2) + x a1 + y a2
//   a1, a2   the picture's axes, square to mid   dist  the eye's distance from the middle (radii)
//   squash   the equatorial radius over each     tan, limb   as above, and the same angle (radians)
// globeHit() below is what the GPU does with them, in doubles, for the tests.
export function globeView(id, toward, right, up, km, out = {}) {
  const R = BODIES[id].radii, a = R[0], S = out.squash || (out.squash = [1, 1, 1]), D = Math.max(km / a, 1.0001);
  S[0] = 1; S[1] = a / R[1]; S[2] = a / R[2];
  const mid = out.mid || (out.mid = [0, 0, 0]), a1 = out.a1 || (out.a1 = [0, 0, 0]), a2 = out.a2 || (out.a2 = [0, 0, 0]), num = out.num || (out.num = [0, 0, 0]);
  const t = 1 / Math.sqrt(D * D - 1);
  let m = 0; for (let k = 0; k < 3; k += 1) { mid[k] = S[k] * toward[k]; m += mid[k] * mid[k]; } m = Math.sqrt(m);
  for (let k = 0; k < 3; k += 1) mid[k] /= m;
  let k1 = 0, k2 = 0;
  for (let k = 0; k < 3; k += 1) { a1[k] = S[k] * right[k] * t; a2[k] = S[k] * up[k] * t; k1 += a1[k] * mid[k]; k2 += a2[k] * mid[k]; }
  for (let k = 0; k < 3; k += 1) { a1[k] -= k1 * mid[k]; a2[k] -= k2 * mid[k]; }
  num[0] = m; num[1] = k1; num[2] = k2;
  out.dist = D * m; out.tan = t; out.limb = Math.asin(1 / D); out.km = D * a; out.id = id;
  return out;
}
// where the look p meets the body: `hit` gets the place (a unit vector from the middle, in the body's axes: its
// planetocentric latitude and longitude), the surface's normal there and the way back to the eye; what comes back is the
// look's nearest pass to the middle over the body's radius, squared, in the squashed space: under 1 it meets the body
export function globeHit(V, x, y, hit = null) {
  const den = V.num[0] + x * V.num[1] + y * V.num[2], q0 = (x * V.a1[0] + y * V.a2[0]) / den, q1 = (x * V.a1[1] + y * V.a2[1]) / den, q2 = (x * V.a1[2] + y * V.a2[2]) / den;
  const r2 = q0 * q0 + q1 * q1 + q2 * q2, c2 = 1 / (1 + r2), b2 = V.dist * V.dist * r2 * c2;
  if (!hit || b2 >= 1) return b2;
  const s = Math.sqrt(1 - b2), c = Math.sqrt(c2), f = c * (V.dist * c - s), g = V.dist * (1 - c2) + c * s, S = V.squash;
  const P = [q0 * f - V.mid[0] * g, q1 * f - V.mid[1] * g, q2 * f - V.mid[2] * g];
  const unit = (v) => { const n = Math.hypot(v[0], v[1], v[2]); v[0] /= n; v[1] /= n; v[2] /= n; return v; };
  hit.normal = unit([P[0] * S[0], P[1] * S[1], P[2] * S[2]]);
  hit.place = unit([P[0] / S[0], P[1] / S[1], P[2] / S[2]]);
  hit.eye = unit([-(V.mid[0] + q0) / S[0], -(V.mid[1] + q1) / S[1], -(V.mid[2] + q2) / S[2]]);
  hit.lat = Math.asin(clamp(hit.place[2], -1, 1)) * R2D; hit.lon = Math.atan2(hit.place[1], hit.place[0]) * R2D;
  return b2;
}
// the picture's axes for an eye over a place on the body (degrees: planetocentric latitude, east longitude), north up:
// toward the middle, right (east on the body's face) and up, in the body's axes
export function overPlace(lat, lon, out = {}) {
  const la = lat * D2R, lo = lon * D2R, v = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)];
  const up = [-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la)], right = [-Math.sin(lo), Math.cos(lo), 0];
  out.toward = [-v[0], -v[1], -v[2]]; out.right = right; out.up = up; out.eye = v;
  return out;
}
// the Sun's direction from a body, `alpha` degrees from the eye's (the phase angle), round toward the picture's right
// (side +1: the lit limb on the right) or its left (-1)
export function sunAtPhase(view, alpha, side = 1, out = [0, 0, 0]) {
  const a = alpha * D2R, c = Math.cos(a), s = side * Math.sin(a);
  for (let k = 0; k < 3; k += 1) out[k] = c * view.eye[k] + s * view.right[k];
  return out;
}

// ------------------------------------------------------------------------------------------- the eye looking at one
// As the Moon (moon.js LOOK, where the reasons are): a lit face far brighter than the level the eye is adapted to is seen
// as a light of its own, its brightness growing over that level as the cube root of its light (S. S. Stevens), and is
// shown in a frame of its own, in proportion, its brightest tenth where the eye's curve puts that brightness; below a
// third of white it is simply part of the scene (Jupiter in a telescope by day is a pale disc in the blue). X: the lit
// face's mean scene value; k: the adapted level's own.
export const LOOK = Object.freeze({ power: 1 / 3, linear: Object.freeze([0.3, 0.6]) });
export const adaptedLight = (x, k) => (x <= k || !(k > 0) ? x : k * Math.pow(x / k, LOOK.power));
export const linearShare = (X) => smooth01(LOOK.linear[0], LOOK.linear[1], X);
export const faceScale = (id, X, curve = EYE.curve) => { const b = GLOBE_MAPS[id].bright * X; return b > 1e-9 ? shown(b, curve) / b : 1; };

// ------------------------------------------------------------------------------------------- over the island, at an instant
// createGlobes(ids, { lat, lon }): at(when, L, hz, pixel) with daylight.js's light record L (its planets' places, twice a
// second; the Sun's), the horizon's matrix of this instant (ephemeris.js horizonMatrix) and a pixel's width (radians)
// fills, for each body of GLOBES:
//   pixels, share   how large it is seen (its equatorial diameter in pixels) and how much of it is the sphere (0: a point)
// and, for those whose share is over 0 (nothing more is worked out for a point):
//   seen, dir       toward where it is seen (the air's lift in it) and where it is (world frame: x east, y up, z south),
//                   from its apparent place on the J2000 equator turned by this frame's own horizon (as its point is)
//   e1, e2          the picture's right and up at its seen place (world frame), in units of view.tan
//   view            globeView's numbers, in the body's axes as it was turned when the light now arriving left it
//   sun             toward the Sun from the body, in its own axes; sunLux its light there; alpha the phase angle seen
//   phi, sunK       PHI there, and sunLux PHI / pi: the law's whole factor in front of rho f
//   lux             its globe's whole light at the eye above the air (lux): the clockwork's for a planet, Saturn's globe
//                   alone, a moon's by its albedo (globeMagnitude)
//   litMean         the lit part's mean luminance above the air (cd/m2): that light over its solid angle
//   through         what the air lets through of it along its line
//   subLon, subLat  the place under the eye (degrees), from this frame: a check on the clockwork's own
// A body daylight.js does not place (a moon, Pluto, a far dwarf) is placed by the clockwork's own sky() for (lat, lon),
// twice a second as the planets are, and only while it could be more than a point: its size is judged first from its
// planet's distance (a moon is never more than a few thousandths of it nearer or farther), or from its own last place
// (Pluto, Charon and the far dwarfs, placed again each minute while they are points: they move a few kilometres in
// a hundred million). A body with no rotation adopted (Eris, Haumea, Makemake: no map, one albedo) is turned by the
// J2000 ecliptic's own axes; nothing of it shows which way it is turned.
const PLACE = Object.freeze({ every: 0.5, far: 60, margin: 0.8 });
export function createGlobes(ids = GLOBES, where = null) {
  const CE = Math.cos(OBLIQUITY), SE = Math.sin(OBLIQUITY), Q = [0, 0, 0, 1], S = [0, 0, 0], tb = [0, 0, 0], rb = [0, 0, 0], ub = [0, 0, 0], T3 = [0, 0, 0];
  const list = ids.map((id) => ({ id, at: -1, parent: -1, pixels: 0, share: 0, up: false, seen: [0, 1, 0], dir: [0, 1, 0], e1: [1, 0, 0], e2: [0, 1, 0], frame: new Float64Array(9), view: globeView(id, [1, 0, 0], [0, 1, 0], [0, 0, 1], 1e9), sun: [0, 0, 1],
    sunLux: 0, alpha: 0, phi: 1, sunK: 0, litMean: 0, through: 0, lux: 0, distance: 0, subLon: 0, subLat: 0, own: null, ringK: 0, sunR: 0, pad: 1, slant: 8 }));
  const toBody = (m, w, out) => { for (let k = 0; k < 3; k += 1) out[k] = m[3 * k] * w[0] + m[3 * k + 1] * w[1] + m[3 * k + 2] * w[2]; return out; };
  // the bodies placed here: sky()'s records (the same objects each call), and what is kept of each (shaped as daylight's)
  const recs = {}, opts = { ids: [], height: 0 }, HZ = new Array(9), want = [];
  const placed = (g) => g.own || (g.own = { id: g.id, when: NaN, distance: 0, lightTime: 0, j2000: [1, 0, 0], up: 0, radius: 0 });
  function place(ms, L) {
    if (!where || !want.length) return;
    opts.ids = want; opts.height = 1000 * L.height;
    skyOf(where.lat, where.lon, ms, recs, opts); horizonMatrix(where.lat, where.lon, ms, HZ);
    for (const g of list) {
      const r = g.own && recs[g.id]; if (!r || !want.includes(g.id)) continue;
      const o = g.own; o.when = ms; o.distance = r.distance; o.lightTime = r.lightTime; o.up = r.up; o.radius = r.diameter / 2;
      // its seen direction before the air lifted it, back onto the J2000 equator (as daylight.js does for the planets)
      const t = (r.alt - r.lifted) * D2R, z = r.az * D2R, ct = Math.cos(t), e = ct * Math.sin(z), n = ct * Math.cos(z), u = Math.sin(t);
      for (let c = 0; c < 3; c += 1) o.j2000[c] = HZ[c] * e + HZ[3 + c] * n + HZ[6 + c] * u;
    }
  }
  function at(when, L, hz, pixel) {
    const ms = +when;
    // who must be placed now: a body not among daylight's planets that could be more than a point and was last placed
    // more than half a second ago (or, while it is a point, a minute ago, if nothing else says how far it is)
    want.length = 0;
    for (const g of list) {
      if (g.at === -1) {
        g.at = L.planets.findIndex((p) => p.id === g.id);
        if (g.at < 0) { g.at = -2; g.parent = L.planets.findIndex((p) => p.id === BODIES[g.id].parent); placed(g); }
      }
      if (g.at >= 0) continue;
      const o = g.own, far = g.parent >= 0 ? L.planets[g.parent].distance : o.distance, age = Math.abs(ms - o.when) / 1000;
      const guess = far > 0 ? 2 * BODIES[g.id].radii[0] / far / pixel : Infinity;
      g.pixels = Number.isFinite(guess) ? guess : 0;
      if (!(age < PLACE.every) && guess > PLACE.margin * GROW.disc[0]) want.push(g.id);
      else if (!(age < PLACE.far) && g.parent < 0) want.push(g.id);
    }
    place(ms, L);
    for (const g of list) {
      const p = g.at >= 0 ? L.planets[g.at] : g.own;
      if (!p || !(p.distance > 0)) { g.share = 0; if (g.at >= 0) g.pixels = 0; continue; }      // (a body not placed keeps the size it was judged at)
      g.distance = p.distance;
      g.pixels = 2 * Math.asin(Math.min(1, BODIES[g.id].radii[0] / p.distance)) / pixel; g.share = sphereShare(g.pixels);
      if (g.at < 0 && Math.abs(ms - p.when) > 1000 * PLACE.every * 1.5) g.share = 0;      // not placed lately: it is a point (and is not drawn)
      if (!(g.share > 0)) continue;
      // where it is, and where it is seen: its apparent place on the J2000 equator through this frame's horizon, lifted
      const j = p.j2000, E = hz[0] * j[0] + hz[1] * j[1] + hz[2] * j[2], N = hz[3] * j[0] + hz[4] * j[1] + hz[5] * j[2], U = hz[6] * j[0] + hz[7] * j[1] + hz[8] * j[2];
      const h = Math.hypot(E, N) || 1, alt = Math.asin(clamp(U, -1, 1)) * R2D, seen = (alt + refraction(alt) * L.refraction) * D2R, cs = Math.cos(seen);
      g.dir[0] = E; g.dir[1] = U; g.dir[2] = -N; g.seen[0] = cs * E / h; g.seen[1] = Math.sin(seen); g.seen[2] = -cs * N / h;
      // the body's axes: the IAU's rotation when the light left (ecliptic of J2000), onto the J2000 equator, onto the horizon
      if (knowsRotation(g.id)) orientation(g.id, ms - 1000 * (p.lightTime || 0), Q); else { Q[0] = Q[1] = Q[2] = 0; Q[3] = 1; }
      const [x, y, z, w] = Q, R = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
      for (let k = 0; k < 3; k += 1) {
        const ex = R[k], ey = R[3 + k], ez = R[6 + k], qx = ex, qy = CE * ey - SE * ez, qz = SE * ey + CE * ez;
        g.frame[3 * k] = hz[0] * qx + hz[1] * qy + hz[2] * qz; g.frame[3 * k + 1] = hz[6] * qx + hz[7] * qy + hz[8] * qz; g.frame[3 * k + 2] = -(hz[3] * qx + hz[4] * qy + hz[5] * qz);
      }
      // the picture's axes on the sky: right is level (the air lifts a body straight up, so it is the same axis where the
      // body is and where it is seen), up is square to it and to the look
      const rx = N / h, rz = E / h;                                    // (-dir.z, 0, dir.x) over its length
      const right = [rx, 0, rz], upT = [-g.dir[1] * rz, g.dir[2] * rx * -1 + g.dir[0] * rz, g.dir[1] * rx], upS = [-g.seen[1] * rz, g.seen[0] * rz - g.seen[2] * rx, g.seen[1] * rx];
      toBody(g.frame, g.dir, tb); toBody(g.frame, right, rb); toBody(g.frame, upT, ub);
      globeView(g.id, tb, rb, ub, p.distance, g.view);
      for (let k = 0; k < 3; k += 1) { g.e1[k] = right[k] * g.view.tan; g.e2[k] = upS[k] * g.view.tan; }
      // the Sun from the body (world frame, km), its light there, and the phase angle
      for (let k = 0; k < 3; k += 1) S[k] = L.trueSun[k] * L.sunDistance - g.dir[k] * p.distance;
      const r = Math.hypot(S[0], S[1], S[2]);
      toBody(g.frame, S, g.sun); for (let k = 0; k < 3; k += 1) g.sun[k] /= r;
      g.sunLux = L.lux * (L.sunDistance / r) ** 2;
      g.alpha = Math.acos(clamp(-(g.sun[0] * tb[0] + g.sun[1] * tb[1] + g.sun[2] * tb[2]), -1, 1)) * R2D;
      g.phi = phi(g.id, g.alpha); g.sunK = g.sunLux * g.phi / Math.PI;
      // a ringed body: the rings' factor on the globe's own at this phase, the Sun's angular radius there (the globe's
      // shadow's penumbra on the rings), and how far past the limb its square must reach to hold the rings (limb units)
      if (RINGED.includes(g.id)) { g.ringK = ringKappa(g.alpha); g.sunR = Math.asin(Math.min(1, BODIES.sun.radii[0] / r)); g.pad = ringPad(g.view.km / BODIES[g.id].radii[0]); g.slant = ringSlant(Math.abs(tb[2]), Math.abs(g.sun[2])); }
      g.subLat = Math.asin(clamp(-tb[2], -1, 1)) * R2D; g.subLon = ((Math.atan2(-tb[1], -tb[0]) * R2D) + 360) % 360;
      // its globe's light: a planet's as its point has it (the clockwork's), but Saturn's globe alone, and a body placed
      // here by its albedo; what the air lets through along its line
      g.lux = g.at >= 0 && g.id !== 'saturn' ? p.lux : lawLux(g.id, r, p.distance, g.alpha);
      if (g.at >= 0) g.through = p.lux > 0 ? luminance(p.direct) / p.lux : 0;
      else g.through = luminance(sunThrough(L.height, Math.sin(seen), Math.max(p.radius, 1e-4), T3));
      const rad = g.view.limb, lit = Math.max((1 + Math.cos(g.alpha * D2R)) / 2, 1e-3);
      g.litMean = g.lux / (Math.PI * rad * rad * lit);
    }
    return list;
  }
  return { list, at };
}

// ------------------------------------------------------------------------------------------- the same, for the GPU
const f = (x) => { const s = Number(x).toPrecision(9); return /[.e]/.test(s) ? s : s + '.0'; };
// GLOBE_GLSL: a body's light along a look that meets it. Its uniforms are set by sky.js, from globeView()'s numbers.
export const GLOBE_GLSL = `
uniform sampler2D uGMap;          // the body's map, as sRGB: the GPU hands back rho / RHO_MAX in linear light, filtered in light
uniform vec3 uGMean;              // its mean albedo, three colours: what it wears until the map has come
uniform float uGMapIn;            // how much of the map is in (0 until it is fetched, to 1 over a moment)
uniform float uGRhoMax;           // the map's scale: rho = uGRhoMax times the texel
uniform float uGTexel;            // the map's finest texel on the equator, over a pixel's width at the body's middle (both km)
uniform vec3 uGMid;               // globeView(): toward the body's middle, in its squashed axes
uniform vec3 uGA1;                //   the picture's right there, square to uGMid
uniform vec3 uGA2;                //   and its up
uniform vec3 uGNum;               //   m, k1, k2
uniform float uGDist;             //   the eye's distance from the middle (equatorial radii, squashed)
uniform vec3 uGSquash;            //   the equatorial radius over each of the body's three
uniform vec3 uGSun;               // toward the Sun from the body's middle, in its own axes
uniform float uGMinnaert;         // 0: Lommel-Seeliger; else Minnaert's exponent k
const float G_PI = 3.14159265358979;
// the look p (the picture's plane, in units of the limb's tangent): its nearest pass to the middle over the body's
// radius, squared (under 1 it meets the body); q its offset from the way to the middle, c2 its cosine from it, squared
float globePass(vec2 p, out vec3 q, out float c2) {
  q = (p.x * uGA1 + p.y * uGA2) / (uGNum.x + p.x * uGNum.y + p.y * uGNum.z);
  float r2 = dot(q, q); c2 = 1.0 / (1.0 + r2);
  return uGDist * uGDist * r2 * c2;
}
// where a place (a unit vector from the middle, in the body's own axes) falls in the map: longitude across from -180,
// latitude (planetocentric) down from +90
vec2 globeUV(vec3 P) { return vec2(atan(P.y, P.x) * ${f(0.5 / Math.PI)} + 0.5, 0.5 - asin(clamp(P.z, -1.0, 1.0)) * ${f(1 / Math.PI)}); }
// the law's f(mu0, mu)
float globeShade(float mu0, float mu) {
  if (mu0 <= 0.0) return 0.0;
  return uGMinnaert > 0.0 ? (uGMinnaert + 0.5) * pow(mu0, uGMinnaert) * pow(mu, uGMinnaert - 1.0) : 2.0 * mu0 / (mu0 + mu);
}
// the body's light along the look p, per unit of (the Sun's light there times PHI over pi): rho f. b2 as globePass gives
// it; a look that passes just outside (the limb's own pixel) is given the limb's light, for the caller's soft edge. Pq:
// the place met, on the unit sphere in the squashed axes (the rings' shadow is asked there)
vec3 globeLightAt(vec2 p, out float b2, out vec3 Pq) {
  vec3 q; float c2; b2 = globePass(p, q, c2);
  float s = sqrt(max(0.0, 1.0 - b2)), c = sqrt(c2);
  Pq = q * (c * (uGDist * c - s)) - uGMid * (uGDist * (1.0 - c2) + c * s);       // on the unit sphere, squashed
  vec3 n = normalize(Pq * uGSquash), P = normalize(Pq / uGSquash), v = -normalize((uGMid + q) / uGSquash);
  float mu = max(dot(n, v), 1.0e-3), mu0 = dot(n, uGSun);
  // how much of the surface the pixel covers (as it is foreshortened toward the limb): which level of the map to read
  vec3 rho = uGMean;
  if (uGMapIn > 0.0) rho = mix(rho, textureLod(uGMap, globeUV(P), max(0.0, -log2(uGTexel * sqrt(max(mu, 0.02))))).rgb * uGRhoMax, uGMapIn);
  return rho * globeShade(mu0, mu);
}
vec3 globeLight(vec2 p, out float b2) { vec3 Pq; return globeLightAt(p, b2, Pq); }
`;

// RING_GLSL: a ringed body's look (after GLOBE_GLSL): its globe as globeLight draws it, dimmed by the rings in front of it and
// by their shadow, and its rings, lit by the slab, dimmed where the globe hides or shades them. sky.js sets the uniforms
// (createGlobes' ringK, sunR) and draws the strip (ringmaps.js) as uRing. Saturn's x and y axes are its equatorial
// radius, so the ring plane z = 0 is the same in the squashed axes and in the true ones.
export const RING_GLSL = `
uniform sampler2D uRing;          // the strip: w P relative over wpScale (red, green, blue) and exp(-tau) (alpha), by radius
uniform float uRingK;             // K(alpha) over PHI(alpha): the rings' factor on the globe's own
uniform float uRingSunR;          // the Sun's angular radius from the body (radians): the penumbra of the globe's shadow
const float RING_IN = ${f(RING_IN)}, RING_SPAN = ${f(RING_OUT - RING_IN)}, RING_WPS = ${f(RM.wpScale)}, RING_TEX = ${f(RM.texels)};
const vec3 RING_TILT = vec3(${f(RM.K.tiltRange[0])}, ${f(RM.K.tiltRange[1])}, ${f(RM.K.tiltRange[2])}); const float RING_TILT_P = ${f(RM.K.tilt)};
// the strip at radius r (equatorial radii) at a level of detail; outside it, no ring
vec4 ringAt(float r, float lod) {
  float u = (r - RING_IN) / RING_SPAN;
  if (u <= 0.0 || u >= 1.0) return vec4(0.0, 0.0, 0.0, 1.0);
  vec4 s = textureLod(uRing, vec2(u, 0.5), lod);
  return vec4(s.rgb * RING_WPS, s.a);
}
float ringPow(float T, float m) { return exp2(log2(max(T, 1.0e-30)) * m); }
// the slab's I/F over w P (globes.js ringSlab)
float ringSlab(float T, float mu, float mu0, bool lit) {
  if (lit) return mu0 / (4.0 * (mu + mu0)) * (1.0 - ringPow(T, 1.0 / mu + 1.0 / mu0));
  if (abs(mu - mu0) > 1.0e-4) return mu0 / (4.0 * (mu - mu0)) * (ringPow(T, 1.0 / mu) - ringPow(T, 1.0 / mu0));
  float tau = -log(max(T, 1.0e-30)); return tau / (4.0 * mu0) * exp(-tau / mu0);
}
// a look p: its light per unit of the Sun's light there times PHI over pi (rgb), and how much of what is behind shows
// through (a). fw: the soft edge of the globe's limb (in b); lodR, lodS: the strip's levels for the rings seen and for
// their shadow on the globe; soft: the globe's shadow's edge on the rings, in radii, past its penumbra
vec4 ringedLook(vec2 p, float fw, float lodR, float lodS, float soft) {
  float b2; vec3 Pq; vec3 G = globeLightAt(p, b2, Pq);
  float on = clamp((1.0 - sqrt(b2)) / max(fw, 1.0e-6) + 0.5, 0.0, 1.0);
  vec3 q = (p.x * uGA1 + p.y * uGA2) / (uGNum.x + p.x * uGNum.y + p.y * uGNum.z);
  float mu0 = max(abs(uGSun.z), 1.0e-4);
  // the rings' shadow on the globe: the line from the place met toward the Sun, where it crosses the ring plane
  vec3 P = Pq / uGSquash;
  if (P.z * uGSun.z < 0.0) { float u = -P.z / uGSun.z; G *= ringPow(ringAt(length(P.xy + u * uGSun.xy), lodS).a, 1.0 / mu0); }
  // the ring plane along the look: where it is crossed, and whether ahead of the eye
  float dz = uGMid.z + q.z;
  vec3 ringL = vec3(0.0); float Tv = 1.0; bool front = false;
  if (abs(dz) > 1.0e-12 && uGDist * uGMid.z / dz > 0.0) {
    vec2 R = uGDist * (uGMid.z * q.xy - q.z * uGMid.xy) / dz;
    vec4 s = ringAt(length(R), lodR);
    if (s.a < 0.9999) {
      vec3 u3 = (uGMid + q) / uGSquash; float mu = max(abs(u3.z) / length(u3), 1.0e-4);
      bool lit = -uGMid.z * uGSun.z > 0.0;
      // the globe's shadow on the rings: does the line from here toward the Sun meet the globe? (its penumbra, the Sun's own
      // size at that distance, and a pixel's)
      vec3 D = uGSun * uGSquash; float a = dot(D, D), bD = dot(R, D.xy), h = sqrt(max(0.0, dot(R, R) - bD * bD / a)), along = -bD / sqrt(a);
      float sunlit = along > 0.0 ? smoothstep(-1.0, 1.0, (h - 1.0) / (uRingSunR * along + soft)) : 1.0;
      float tilt = pow(clamp(sqrt(mu * mu0), RING_TILT.x, RING_TILT.y) / RING_TILT.z, RING_TILT_P);
      ringL = s.rgb * (uRingK * tilt * ringSlab(s.a, mu, mu0, lit) * sunlit);
      Tv = ringPow(s.a, 1.0 / mu);
      // on the globe's face, is the crossing before the place met (the rings in front) or past it (hidden)?
      front = Pq.z * uGMid.z > 0.0;
    }
  }
  vec3 onGlobe = front ? ringL + Tv * G : G;
  return vec4(on * onGlobe + (1.0 - on) * ringL, (1.0 - on) * Tv);
}
// the radii this pixel's levels are read by, at the look p: where the look crosses the ring plane (or -1), where the line
// from the place it meets on the globe toward the Sun crosses it (or -1), and the look's pass b (globePass)
vec3 ringRadii(vec2 p) {
  vec3 q; float c2; float b2 = globePass(p, q, c2);
  float dz = uGMid.z + q.z, rc = -1.0, rs = -1.0;
  if (abs(dz) > 1.0e-12 && uGDist * uGMid.z / dz > 0.0) rc = length(uGDist * (uGMid.z * q.xy - q.z * uGMid.xy) / dz);
  if (b2 < 1.0) {
    float s = sqrt(1.0 - b2), c = sqrt(c2);
    vec3 P = (q * (c * (uGDist * c - s)) - uGMid * (uGDist * (1.0 - c2) + c * s)) / uGSquash;
    if (P.z * uGSun.z < 0.0) rs = length(P.xy - P.z / uGSun.z * uGSun.xy);
  }
  return vec3(rc, rs, sqrt(b2));
}
// a pixel of a ringed body: nSub by nSub looks across it (1, 2 or 4: a small body's rings are a few pixels, and their
// light must still be summed whole), each read at the level of the strip a look's share of the pixel spans
vec4 ringedPixel(vec2 p, float nSub) {
  vec3 c = ringRadii(p);
  float tx = RING_SPAN / RING_TEX, fr = fwidth(c.x), fs = fwidth(c.y), fb = fwidth(c.z);
  float lodR = log2(max(1.0, fr / (nSub * tx))), lodS = log2(max(1.0, fs / (nSub * tx)));
  vec2 dx = dFdx(p), dy = dFdy(p);
  vec4 acc = vec4(0.0);
  for (int j = 0; j < 4; j++) {
    if (float(j) >= nSub) break;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= nSub) break;
      // a rook's pattern: every look at a height and a width of its own, so a ring seen nearly edge on, a line under a
      // pixel thick, is crossed by nSub^2 rows of looks and not nSub
      vec2 o = vec2(float(i) + (float(j) + 0.5) / nSub, float(j) + (float(i) + 0.5) / nSub) / nSub - 0.5;
      acc += ringedLook(p + o.x * dx + o.y * dy, fb / nSub, lodR, lodS, fr / nSub);
    }
  }
  return acc / (nSub * nSub);
}
`;
export { GLOBE_MAPS, GLOBE_PHI_STEP, RING_MAPS };
