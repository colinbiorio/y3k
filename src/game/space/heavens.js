// heavens.js: WHAT IS TRUE IN A PAINTED SKY. The island and the wild Earth stand under a sky whose light the person chose (pale,
// dusk, night). This hangs in it what truly stands there: by night every star the eye can see, the planets and the Moon with its
// own face and phase, and meteors; by day, when the Moon goes over the Sun, the Sun with a piece out of it and the day going dim.
//
// What is true: where each star, planet and the Moon stands over that place on that date, 3,000 years back, how bright, which
// side of the Moon is lit, the Earth's shadow on it, how much of the Sun is hidden and from which side, where a shower's meteors
// come from and how many an hour. What is chosen: the hour, where it is not the hour there: somebody who picks night while the
// Sun is up is shown the coming night, and dusk the coming dusk; the Moon and the eclipsed Sun are drawn twice as wide as they
// are, as the painted Sun always was, and what stands beside the Moon is moved out from it by as much; how bright the night is.
import * as THREE from 'three';
import { sky, horizonMatrix, position } from '../solar/ephemeris.js';
import { STARS, STAR_FIELDS } from '../solar/stars.js';
import { starField, yearsOf } from '../solar/night.js';
import { MOON_MAPS } from '../solar/moon.js';
import { when } from '../solar/clock.js';
import { createSol, toAxes } from './sol.mjs';
import { groundWay } from './way.mjs';
import { sunOver, moonIn, shadeOf, showersAt, wayOver, SHOWERS, WANDERERS, HOUR } from './events.mjs';

const D = Math.PI / 180, TAU = 2 * Math.PI, DEEP = 'gl_Position.z = gl_Position.w * 0.99999;', END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
/** how much of the day's light is left to an eye that gets used to the dark, with a share of the Sun hidden */
export const lightLeft = (hid) => Math.max(0.03, Math.pow(Math.max(0, 1 - hid), 0.6));
/** the instant a chosen light shows: now where it is that hour there, else the coming evening's */
export function hourOf(light, lat, lon, ms) {
  const want = light === 'night' ? -13 : -3, alt = (x) => sky(lat, lon, x, T0, { ids: ['sun'], refraction: false }).sun.alt, a0 = alt(ms); if (light === 'night' ? a0 < -11 : a0 < 2 && a0 > -7) return ms;
  let a = a0, low = 90, at = ms; for (let x = ms + HOUR / 6; x < ms + 24.2 * HOUR; x += HOUR / 6) { const b = alt(x); if (a > want && b <= want) return x; if (b < low) { low = b; at = x; } a = b; } return at;          // (no such dark there now: the darkest of the day)
}
const T0 = {};

/** lat, lon: where on the Earth; toned: does that sky go through the picture's own curve. abroad: on another world of ours, who asks
 *  for the stars and the planets only: a function that says how the J2000 sky is turned there, how dark it is, and where the planets are */
/** within: hung in a sky that is worked out whole (../sky.js, over the city), which has its own Sun and Moon: the stars, the planets and the meteors
 *  are given, and the Moon only while the Earth's shadow is on it, all at their true size. */
export function createHeavens({ scene, lat, lon, light = 'pale', toned = true, abroad = null, within = false }) {
  const WIDE = within ? 1 : 2;
  const group = new THREE.Group(), geos = [], mats = [], texs = []; group.scale.setScalar(900); scene.add(group); let place = [lat, lon], name = light, dead = false;
  const own = (g, m, order, Kind = THREE.Mesh) => { geos.push(g); mats.push(m); m.toneMapped = toned; const o = new Kind(g, m); o.frustumCulled = false; o.renderOrder = order; o.visible = false; o.userData = { world: true, heavens: true }; group.add(o); return o; };
  const base = { transparent: true, depthWrite: false, fog: false };

  // ---- the stars and the planets, as points
  const N = STARS.length / STAR_FIELDS, P = 6, F = starField(STARS, yearsOf(when()), STAR_FIELDS), pos = new Float32Array(3 * (N + P)), mag = new Float32Array(N + P).fill(40), col = new Float32Array(3 * (N + P)).fill(1);
  pos.set(F.dir); for (let i = 0; i < N; i += 1) { mag[i] = STARS[i * STAR_FIELDS + 5]; const t = Math.max(F.col[3 * i], F.col[3 * i + 1], F.col[3 * i + 2]) || 1; for (let k = 0; k < 3; k += 1) col[3 * i + k] = F.col[3 * i + k] / t; }
  [[1, 0.93, 0.84], [1, 0.98, 0.9], [1, 0.62, 0.38], [1, 0.95, 0.85], [1, 0.9, 0.72], [0.72, 0.85, 1]].forEach((c, i) => col.set(c, 3 * (N + i)));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('aMag', new THREE.BufferAttribute(mag, 1)); pg.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); pg.setAttribute('aOwn', new THREE.BufferAttribute(new Float32Array(N + P).fill(1, N), 1));
  const SU = { uTurn: { value: new THREE.Matrix3() }, uAmt: { value: 0 }, uLeast: { value: 7 }, uAir: { value: abroad ? 0 : 1 }, uPx: { value: 1 }, uKeen: { value: new THREE.Vector3(1, 0, 0) }, uMoon: { value: new THREE.Vector4(0, -1, 0, 0) } };
  const points = own(pg, new THREE.ShaderMaterial({ ...base, blending: THREE.AdditiveBlending, uniforms: SU, vertexShader: `attribute float aMag, aOwn; attribute vec3 aCol; uniform mat3 uTurn; uniform float uAmt, uLeast, uPx, uAir; uniform vec3 uKeen; uniform vec4 uMoon; varying vec3 vC;
    void main() { vec3 d = aOwn > 0.5 ? position : uTurn * position; float air = uAir * 0.25 / max(d.y + 0.03, 0.05), m = aMag + air - 0.25 * uAir; float b = pow(10.0, -0.4 * (m - 1.2) * 0.62), big = clamp(pow(10.0, -0.13 * (m - 1.5)), 0.75, 3.4);
      vC = mix(vec3(dot(aCol, vec3(0.33))), aCol, 0.8) * min(b * 2.2, 5.0) * uAmt * smoothstep(0.0, 0.05, d.y + 1.0 - uAir) * smoothstep(uLeast + 0.3, uLeast - 0.6, m) * (dot(d, uMoon.xyz) > uMoon.w ? 0.0 : 1.0);
      if (uKeen.y > 0.0) vC *= 1.0 + uKeen.y * min(1.0, air) * sin(uKeen.z * (5.0 + 4.0 * fract(d.x * 91.7)) + d.z * 400.0) * (1.0 - aOwn);
      gl_PointSize = uKeen.x * uPx * (1.5 + 1.5 * big); gl_Position = projectionMatrix * modelViewMatrix * vec4(d, 1.0); ${DEEP} if (vC.r + vC.g + vC.b < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * exp(-r * r * 4.5) * smoothstep(1.0, 0.7, r), 1.0);\n${END}\n}` }), -9.6, THREE.Points);

  // ---- the Moon: its own face, turned as it is, lit from where the Sun is, and the Earth's shadow over it
  const white = new THREE.DataTexture(new Uint8Array([190, 188, 184, 255]), 1, 1); white.needsUpdate = true; texs.push(white);
  const MU = { uMap: { value: white }, uRho: { value: MOON_MAPS.RHO_MAX }, uTurn: { value: new THREE.Matrix3() }, uTo: { value: new THREE.Vector3(0, 0, 1) }, uAt: { value: new THREE.Vector3(0, 1, 0) }, uShade: { value: new THREE.Vector4(0, 0, 0, 0) }, uAmt: { value: 1 } };          // (added to the sky, so its dark side is the sky's own colour, as it looks)
  const moon = own(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ ...base, blending: THREE.AdditiveBlending, uniforms: MU, vertexShader: `varying vec3 vN; void main() { vN = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); ${DEEP} }`,
    // uShade: the middle of the Earth's shadow from the Moon's (in its own radii) and how wide the dark part is
    fragmentShader: `varying vec3 vN; uniform sampler2D uMap; uniform float uRho, uAmt; uniform mat3 uTurn; uniform vec3 uTo, uAt; uniform vec4 uShade;
      void main() { vec3 n = normalize(vN), q = uTurn * n; vec2 uv = vec2(atan(q.y, q.x) / 6.2831853 + 0.5, asin(clamp(q.z, -1.0, 1.0)) / 3.14159265 + 0.5); float mu0 = max(dot(n, uTo), 0.0), mu = max(-dot(n, uAt), 0.0);
        float lit = mu0 / (mu0 + mu + 1e-3) * 2.0 * smoothstep(0.0, 0.05, mu0); vec3 face = textureLod(uMap, uv, 1.0).rgb * uRho, c = face * (lit * 2.3 + 0.008 * vec3(0.8, 0.9, 1.1));
        if (uShade.w > 0.0) { float d = length(n - uAt * dot(n, uAt) - uShade.xyz), in1 = smoothstep(uShade.w + 0.05, uShade.w - 0.05, d), pen = 1.0 - 0.75 * smoothstep(uShade.w + 2.0, uShade.w, d); float edge = smoothstep(0.2, 1.0, d / uShade.w); c = mix(c * pen, face * lit * mix(vec3(0.75, 0.13, 0.035), vec3(1.15, 0.42, 0.20), edge * edge) * 0.8, in1); }
        gl_FragColor = vec4(c * uAmt, 1.0);\n${END}\n}` }), -9.2);
  let asked = false; const face = () => { if (asked) return; asked = true; new THREE.TextureLoader().load(new URL('../solar/' + MOON_MAPS.albedo.file, import.meta.url).href, (t) => { if (dead) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; texs.push(t); MU.uMap.value = t; }); };

  // ---- the Sun with the Moon before it: a square of sky over the painted Sun
  const quad = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const EU = { uTo: { value: new THREE.Vector3(0, 1, 0) }, uOff: { value: new THREE.Vector3(0, 0, 1) }, uR: { value: 0.0093 }, uSky: { value: new THREE.Color() }, uCol: { value: new THREE.Color(1, 0.95, 0.86) }, uFull: { value: 0 } };
  const bitten = own(quad(), new THREE.ShaderMaterial({ ...base, uniforms: EU, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `varying vec2 vP; uniform vec3 uTo; uniform float uR; void main() { vP = position.xy * 7.0; vec3 r = normalize(cross(uTo, vec3(0.0, 1.0, 0.0))), u = cross(r, uTo); gl_Position = projectionMatrix * modelViewMatrix * vec4(uTo + (r * vP.x + u * vP.y) * uR, 1.0); ${DEEP} }`,
    fragmentShader: `varying vec2 vP; uniform vec3 uOff, uSky, uCol; uniform float uFull; void main() { float r = length(vP), px = fwidth(r) + 0.01, m = length(vP - uOff.xy), sun = 1.0 - smoothstep(1.0 - px, 1.0 + px, r), in1 = 1.0 - smoothstep(uOff.z - px, uOff.z + px, m);
        // the corona: streamers, longest near the Sun's own equator, only when the last of the Sun is gone
        float a = atan(vP.y, vP.x), ray = 0.55 + 0.25 * sin(a * 2.0 + 0.6) + 0.12 * sin(a * 7.0 + 2.0) + 0.08 * sin(a * 17.0), o = max(r - 1.0, 0.0); vec3 cor = vec3(0.92, 0.95, 1.0) * (0.95 * exp(-o * 3.6) + 0.42 * ray * exp(-o * 1.05)) * uFull * (1.0 - in1) * smoothstep(7.0, 5.0, r);
        cor += vec3(1.0, 0.25, 0.3) * uFull * (1.0 - in1) * exp(-o * 26.0) * 0.8 * step(0.4, sin(a * 5.0 + 1.0));
        float A = max(sun, in1 * uFull); gl_FragColor = vec4(A > 0.0 ? mix(uCol * 12.0, uSky, in1) * (1.0 - in1 * uFull * 0.9) + cor : cor, A);\n${END}\ngl_FragColor.rgb *= max(A, uFull); }` }), -9.1);

  // ---- meteors: each a thin line that runs and is gone, the brightest leaving a glow behind for a moment
  const runs = Array.from({ length: 6 }, () => { const U = { uA: { value: new THREE.Vector3(0, 1, 0) }, uB: { value: new THREE.Vector3(0, 1, 0) }, uT: { value: 9 }, uAmt: { value: 1 }, uGlow: { value: 0 }, uHue: { value: new THREE.Color(1, 1, 1) }, uH: { value: 900 } };
    return { U, t: 9, long: 1, o: own(quad(), new THREE.ShaderMaterial({ ...base, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: `varying vec2 vP; uniform vec3 uA, uB; uniform float uH; void main() { vP = vec2(position.x * 0.5 + 0.5, position.y); vec4 a = projectionMatrix * modelViewMatrix * vec4(uA, 1.0), b = projectionMatrix * modelViewMatrix * vec4(uB, 1.0), c = mix(a, b, vP.x);
        vec2 as = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0), d = normalize((b.xy / b.w - a.xy / a.w) * as + vec2(1e-6, 0.0)), n = vec2(-d.y, d.x) / as; gl_Position = c; gl_Position.xy += n * vP.y * c.w * 5.0 / uH; if (a.w < 0.0 || b.w < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); ${DEEP} }`,
      fragmentShader: `varying vec2 vP; uniform float uT, uAmt, uGlow; uniform vec3 uHue; void main() { float x = vP.x, h = min(uT, 1.0), back = (h - x), run = uT < 1.0 && back > 0.0 ? exp(-back * 5.0) * smoothstep(0.0, 0.25, x) : 0.0, w = exp(-vP.y * vP.y * (6.0 + 10.0 * min(back * 3.0, 1.0)));
        float train = back > 0.0 ? uGlow * exp(-max(uT - x, 0.0) * 0.5) * smoothstep(0.15, 0.5, x) * smoothstep(1.0, 0.8, x) * exp(-vP.y * vP.y * 8.0) : 0.0; gl_FragColor = vec4((mix(uHue, vec3(1.0), run) * run * w * 2.2 + vec3(0.45, 1.0, 0.7) * train * 0.35) * uAmt, 1.0);\n${END}\n}` }), -9) }; });
  let rate = [], wait = 1; const V = new THREE.Vector3(), Wv = new THREE.Vector3();
  /** one falls now: from a shower's own place in the sky (its way and speed), or from anywhere */
  function fall(id = null, rnd = Math.random) {
    const r = runs.find((x) => x.t > x.done || !x.done); if (!r) return false; const s = SHOWERS[id], v = s ? s.v : 25 + 40 * rnd(), from = s ? rate.find((x) => x.id === id)?.way || [0, 1, 0] : (() => { const a = TAU * rnd(), y = rnd(), c = Math.sqrt(1 - y * y); return [c * Math.cos(a), y, c * Math.sin(a)]; })();
    let q = 0; for (let k = 0; k < 12; k += 1) { const y = 0.12 + 0.75 * rnd(), a = TAU * rnd(), c = Math.sqrt(1 - y * y); V.set(c * Math.cos(a), y, c * Math.sin(a)); q = Math.acos(Math.min(1, Math.max(-1, V.x * from[0] + V.y * from[1] + V.z * from[2]))); if (q > 0.15 && q < 2.2) break; }
    // how fast it crosses the sky: its speed, how much of it is across, and how far off the high air is that way
    const dur = 0.25 + 0.45 * rnd(), len = Math.min(0.7, v * Math.sin(q) / (95 / Math.max(0.2, V.y)) * dur), m = Math.max(-4, 4.6 + Math.log(Math.max(1e-6, rnd())) / Math.log(2.4)); Wv.set(...from).multiplyScalar(-1).addScaledVector(V, V.x * from[0] + V.y * from[1] + V.z * from[2]).normalize();
    r.U.uA.value.copy(V); r.U.uB.value.copy(V).multiplyScalar(Math.cos(len)).addScaledVector(Wv, Math.sin(len)); r.t = 0; r.long = dur; r.U.uAmt.value = Math.min(2.4, 0.35 * 10 ** (-0.4 * (m - 3.6) * 0.6)); r.U.uGlow.value = v > 55 && m < 1 ? 1 : 0; r.done = r.U.uGlow.value ? 9 : 1.05; r.U.uHue.value.setRGB(...(v > 50 ? [0.62, 0.95, 0.88] : [1, 0.88, 0.66])); r.o.visible = true; return true;
  }

  // ---- what stands where, twice a second
  const sys = createSol(), S = {}, H = new Array(9), IDS = ['sun', ...WANDERERS], told = { ready: true, hid: 0, left: 1, full: 0, moon: null, phase: 0, dark: 0, stars: 0, at: 0, showers: [] }; let lookT = -1e9, hourFor = '', hour = 0, hourAt = 0;
  const xyz = (b) => [b.east, b.up, -b.north];
  function look(now, thin) {
    if (abroad) { const a = abroad(); points.visible = a.amt > 0.01; SU.uAmt.value = told.stars = a.amt; SU.uTurn.value.set(...a.turn); a.list.forEach(([w, m], i) => { pos.set(w, 3 * (N + i)); mag[N + i] = m; }); pg.attributes.position.needsUpdate = pg.attributes.aMag.needsUpdate = true; return; }
    const ms = when(), [la, lo] = place, e = sunOver(la, lo, ms), day = name !== 'night'; told.hid = day && !within && e.alt > -0.5 ? e.hid : 0; told.left = lightLeft(told.hid);
    const key = `${name},${Math.round(la)},${Math.round(lo)}`; if (key !== hourFor || Math.abs(ms - hourAt) > 60000) { hourFor = key; hourAt = ms; hour = told.hid ? ms : name === 'pale' ? ms : hourOf(name, la, lo, ms); } const at = told.hid || hour - ms < 60000 ? ms : hour; told.at = at;
    const over = Math.max(0, 1 - thin), full = told.full = Math.max(0, (told.hid - 0.985) / 0.015), amt = name === 'night' ? 1 : name === 'dusk' ? 0.5 : 0; told.stars = Math.max(amt, full * 0.6, 0.8 * over); told.showers = []; if (within) told.stars *= api.share;
    points.visible = told.stars > 0.01; SU.uAmt.value = told.stars; SU.uLeast.value = name === 'night' || over > 0.6 ? 6.6 : name === 'dusk' ? 1.5 + 5 * over : full ? 1.6 : 6.6 * over; moon.visible = false; told.moon = null;
    if (points.visible) {
      horizonMatrix(la, lo, at, H); SU.uTurn.value.set(H[0], H[1], H[2], H[6], H[7], H[8], -H[3], -H[4], -H[5]); sky(la, lo, at, S, { ids: IDS }); const M = S.moon, mv = xyz(M), R = M.diameter / 2 * D, wide = R * WIDE, show = amt > 0 && M.up > -0.01 && M.elongation > 4;
      WANDERERS.slice(1).forEach((id, k) => { let d = xyz(S[id]); if (show) { const c = d[0] * mv[0] + d[1] * mv[1] + d[2] * mv[2], sep = Math.acos(Math.min(1, c)); if (sep > R && sep < 0.06) { const to = sep + (wide - R) * (1 - sep / 0.06), t = d.map((x, i) => x - mv[i] * c), l = Math.hypot(...t); d = mv.map((x, i) => x * Math.cos(to) + t[i] / l * Math.sin(to)); } } pos.set(d, 3 * (N + k)); mag[N + k] = Number.isFinite(S[id].magnitude) ? S[id].magnitude : 40; });
      pg.attributes.position.needsUpdate = pg.attributes.aMag.needsUpdate = true; SU.uMoon.value.set(...mv, show ? Math.cos(wide) : 2);
      if (show && (!within || moonIn(at).pale > 0)) {
        face(); moon.visible = true; moon.position.set(...mv); moon.scale.setScalar(Math.tan(wide)); MU.uAt.value.set(...mv); const sv = xyz(S.sun), to = sv.map((x, i) => x * S.sun.distance - mv[i] * M.distance), l = Math.hypot(...to); MU.uTo.value.set(...to.map((x) => x / l));
        for (const id of ['earth', 'moon']) { const b = sys.by[id]; toAxes(position(id, at), b.at); b.then = at; } const T = sys.turn(sys.by.moon), G = groundWay(sys.turn(sys.by.earth), la, lo), c = [G.east, G.up, G.north.map((x) => -x)], m = []; for (let r = 0; r < 3; r += 1) for (let k = 0; k < 3; k += 1) m.push(T[3 * r] * c[k][0] + T[3 * r + 1] * c[k][1] + T[3 * r + 2] * c[k][2]); MU.uTurn.value.set(...m);
        const I = moonIn(at); if (I.pale > 0) { const g = shadowOff(at, la, lo, mv); MU.uShade.value.set(g[0] / I.r, g[1] / I.r, g[2] / I.r, I.umbra / I.r); } else MU.uShade.value.w = 0;
        told.dark = Math.min(1, I.dark); told.moon = mv; told.phase = M.phase; MU.uAmt.value = (name === 'dusk' ? 0.55 : 1) * (within ? (1 - shadeOf(at).face) * (1 + 1.3 * told.dark) : 1);          // (its red is a dim thing, and here it hangs among fires)
      }
      if (name === 'night') { told.showers = showersAt(ms).map((s) => ({ ...s, way: wayOver(H, SHOWERS[s.id].ra, SHOWERS[s.id].dec) })); }
    }
    rate = told.showers; bitten.visible = told.hid > 0.001; if (bitten.visible) { const R = e.R; EU.uOff.value.set(((((e.moon.az - e.sun.az) % 360) + 540) % 360 - 180) * Math.cos(e.sun.alt * D) / R, (e.moon.alt - e.sun.alt) / R, e.r / R); EU.uFull.value = full; }
  }
  // the middle of the Earth's shadow from the Moon's (degrees, across the sky, seen from the Earth's middle), in the place's own ways
  function shadowOff(ms, la, lo) { const E = sys.by.earth, M = sys.by.moon, m = M.at.map((x, k) => x - E.at[k]), ml = Math.hypot(...m), el = Math.hypot(...E.at), a = E.at.map((x) => x / el), u = m.map((x) => x / ml), d = a.map((x, k) => (x - u[k]) / D), G = groundWay(sys.turn(E), la, lo), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; return [dot(d, G.east), dot(d, G.up), -dot(d, G.north)]; }
  const api = {
    told, fall, WIDE, share: 1,          // share: how much of the stars is let be seen, by whoever hangs it (within)
    /** how large its points are drawn, and how much the stars twinkle low in the sky */
    keen(size, twinkle) { SU.uKeen.value.set(size, twinkle, 0); },
    setLight(n) { name = n; lookT = -1e9; },
    /** a frame: the eye, the place it stands over, how thick the air still is, the painted Sun's way and the sky's colour behind it */
    step({ camera, dt = 0.016, thin = 1, at = null, sun = null, behind = null, height = 900, px = 1 }) {
      if (at) place = at; group.position.copy(camera.position); const now = performance.now(); let fresh = false; if (now - lookT > 500) { lookT = now; look(now, thin); fresh = true; } SU.uPx.value = px; if (SU.uKeen.value.y) SU.uKeen.value.z = (now / 1000) % 1000;
      if (sun) EU.uTo.value.copy(sun); if (behind) EU.uSky.value.copy(behind);
      if (name === 'night' && !abroad) { let a = 8; for (const s of rate) a += s.rate * Math.max(0, s.way[1]); wait -= dt * a / 3600; if (wait <= 0) { let k = Math.random() * a - 8, id = null; if (k > 0) for (const s of rate) { k -= s.rate * Math.max(0, s.way[1]); if (k <= 0) { id = s.id; break; } } fall(id); wait = -Math.log(Math.max(1e-6, Math.random())); } }
      for (const r of runs) if (r.o.visible) { r.t += dt / r.long; r.U.uT.value = r.t; r.U.uH.value = height; if (r.t > r.done) r.o.visible = false; }
      return fresh;
    },
    read: () => ({ hid: Math.round(told.hid * 1000) / 1000, moon: told.moon?.map((x) => Math.round(x * 1000) / 1000) || null, phase: Math.round(told.phase * 100) / 100, dark: told.dark, at: told.at, stars: told.stars, showers: rate.map((s) => ({ id: s.id, rate: Math.round(s.rate), up: Math.round(s.way[1] * 100) / 100 })), falling: runs.filter((r) => r.o.visible).length }),
    dispose() { dead = true; scene.remove(group); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); for (const t of texs) t.dispose(); },
  };
  return api;
}
