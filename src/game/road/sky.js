// sky.js — THE SKY OVER THE SEA ROAD, whose days pass while one sails, and the water that lies under it. Both are reckoned where they are
// seen: the sun and the moon by the hour (plan.js), the stars turning about the pole, the land upside down in still water.
import * as THREE from 'three';

const NOISE = `float rh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float rn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), u.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), u.x), u.y); }
float rf(vec2 p) { return rn(p) * 0.5 + rn(p * 2.03 + 7.1) * 0.27 + rn(p * 4.1 + 3.7) * 0.15 + rn(p * 8.3) * 0.08; }`;
const SKY = `uniform vec3 uZenith, uHorizon, uSun, uMoon, uSunCol, uSunset; uniform float uNight, uDrift; uniform mat3 uTurn;
vec3 skyOf(vec3 d, float clouds) {
  float u = max(d.y, 0.0), s = max(dot(d, uSun), 0.0), m = max(dot(d, uMoon), 0.0), low = exp(-u * 5.5);
  vec3 c = mix(uHorizon, uZenith, pow(u, 0.5)); c += uSunset * low * (0.35 + 0.65 * pow(0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz + 1e-5)), 3.0));
  c += uSunCol * (pow(s, 9.0) * 0.16 + pow(s, 90.0) * 0.22) * smoothstep(-0.16, 0.05, uSun.y); c += vec3(0.30, 0.36, 0.5) * uNight * (pow(m, 60.0) * 0.12 + pow(m, 900.0) * 0.3) * step(0.0, uMoon.y);
  if (clouds > 0.5 && d.y > 0.02) { vec2 p = d.xz / (d.y + 0.16) * 1.15 + vec2(uDrift, uDrift * 0.4); float f = smoothstep(0.52, 0.80, rf(p * vec2(1.0, 1.7))) * smoothstep(0.02, 0.2, d.y) * 0.62; vec3 lit = mix(uHorizon * 1.05, vec3(1.0), 0.25 * (1.0 - uNight)) + uSunCol * (0.10 + 0.5 * pow(s, 5.0)) * smoothstep(-0.16, 0.05, uSun.y); c = mix(c, lit, f * (1.0 - 0.5 * uNight)); }
  return c;
}`;
const STARS = `float sh(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 starsOf(vec3 d) { vec3 e = uTurn * d, a = abs(e), c = vec3(0.0); // on the six sides of a box, each star in its own cell
  vec2 q; float f; if (a.x > a.y && a.x > a.z) { q = e.yz / a.x; f = sign(e.x); } else if (a.y > a.z) { q = e.xz / a.y; f = 2.0 * sign(e.y); } else { q = e.xy / a.z; f = 3.0 * sign(e.z); }
  float band = dot(e, normalize(vec3(0.48, 0.42, 0.77))), milk = exp(-band * band * 22.0) * (0.45 + 0.9 * rf(q * 4.0 + f)); c += vec3(0.055, 0.062, 0.085) * milk;
  for (int k = 0; k < 2; k++) { float n = k == 0 ? 46.0 : 105.0; vec2 p = q * n, i = floor(p); float h = sh(vec3(i, f + float(k) * 9.0)); if (h > (k == 0 ? 0.90 : 0.86 - 0.22 * milk)) { vec2 o = vec2(sh(vec3(i, 1.3 + f)), sh(vec3(i, 4.1 + f))) * 0.8 + 0.1; float r = length(fract(p) - o) / n, w = max(fwidth(q.x) + fwidth(q.y), 0.0012), b = k == 0 ? 0.16 + 1.9 * pow(fract(h * 61.0), 7.0) : 0.06 + 0.16 * fract(h * 61.0); c += mix(vec3(1.0, 0.82, 0.64), vec3(0.72, 0.84, 1.0), fract(h * 137.0)) * b * smoothstep(w, 0.0, r); } }
  return c; }`;

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C3 = (r, g, b) => new THREE.Color(r, g, b);
// what the air looks like by how high the sun stands: [its sine, straight up, at the edge, the glow by the sun, its light, how strong, the sky's own light, off the ground, how strong]
const HOURS = [
  [-0.30, [0.006, 0.010, 0.028], [0.026, 0.040, 0.078], [0, 0, 0], [0.55, 0.66, 0.95], 0.50, [0.10, 0.14, 0.26], [0.03, 0.03, 0.04], 0.75],
  [-0.12, [0.022, 0.036, 0.095], [0.13, 0.13, 0.22], [0.22, 0.07, 0.03], [0.62, 0.55, 0.75], 0.30, [0.20, 0.20, 0.34], [0.07, 0.06, 0.06], 0.75],
  [0.0, [0.10, 0.16, 0.36], [0.55, 0.40, 0.40], [0.62, 0.24, 0.06], [1.0, 0.50, 0.24], 0.9, [0.46, 0.42, 0.56], [0.20, 0.16, 0.13], 0.75],
  [0.16, [0.14, 0.28, 0.58], [0.72, 0.64, 0.58], [0.34, 0.16, 0.04], [1.0, 0.74, 0.46], 2.1, [0.56, 0.60, 0.76], [0.30, 0.26, 0.19], 0.8],
  [0.42, [0.14, 0.35, 0.70], [0.64, 0.76, 0.87], [0.02, 0.01, 0], [1.0, 0.93, 0.80], 2.5, [0.58, 0.70, 0.90], [0.34, 0.31, 0.24], 0.9],
  [1.0, [0.12, 0.33, 0.70], [0.62, 0.76, 0.90], [0, 0, 0], [1.0, 0.96, 0.88], 2.6, [0.58, 0.70, 0.90], [0.34, 0.31, 0.24], 0.9],
];
// the same without its clouds, for whatever goes away into the haze: at the edge of sight a thing is the colour of the sky behind it
const HAZE = SKY.replace(/^.*if \(clouds.*$/m, '').replace('skyOf(vec3 d, float clouds)', 'roadHaze(vec3 d)');
/** a stuff (any of three.js's lit ones) that goes away into this sky; its own onBeforeCompile runs first */
export function hazed(m, U) {
  const before = m.onBeforeCompile, keyOf = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = function (s, r) { before.call(this, s, r); if (!s.fragmentShader.includes('#include <fog_fragment>')) return; Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HAZE).replace('#include <fog_fragment>', '#ifdef USE_FOG\n{ vec3 q = transpose(mat3(viewMatrix)) * normalize(-vViewPosition); gl_FragColor.rgb = mix(gl_FragColor.rgb, roadHaze(normalize(vec3(q.x, max(q.y, 0.0), q.z))), 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth)); }\n#endif'); };
  m.customProgramCacheKey = () => keyOf() + '|road'; return m;
}
export function createSky({ scene, lite }) {
  const U = { uZenith: { value: C3(0, 0, 0) }, uHorizon: { value: C3(0, 0, 0) }, uSunset: { value: C3(0, 0, 0) }, uSunCol: { value: C3(1, 1, 1) }, uSun: { value: V3(0, 1, 0) }, uMoon: { value: V3(0, 1, 0) }, uNight: { value: 0 }, uDrift: { value: 0 }, uTurn: { value: new THREE.Matrix3() } };
  const geo = new THREE.SphereGeometry(10, 32, 20), mat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }', fragmentShader: `varying vec3 vDir; ${NOISE} ${SKY} ${STARS}
    void main() { vec3 d = normalize(vDir), c = skyOf(d, 1.0); float s = dot(d, uSun), m = dot(d, uMoon);
      if (uNight > 0.01 && d.y > -0.02) c += starsOf(d) * uNight * smoothstep(-0.01, 0.12, d.y);
      c = mix(c, uSunCol * 5.0 + 1.0, smoothstep(0.99989, 0.99993, s) * smoothstep(-0.012, 0.004, d.y));
      float disc = smoothstep(0.99982, 0.99986, m) * smoothstep(-0.01, 0.01, d.y); if (disc > 0.0) { vec3 a = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), b = cross(a, uMoon); vec2 q = vec2(dot(d, a), dot(d, b)) / 0.0185; vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q)))); vec3 l = normalize(vec3(dot(uSun, a), dot(uSun, b), -dot(uSun, uMoon))); float lit = smoothstep(-0.05, 0.25, dot(n, l)); c = mix(c, c + vec3(0.95, 0.93, 0.86) * lit * (0.75 + 0.35 * rf(q * 2.3 + 4.0)), disc * (0.35 + 0.65 * uNight)); }
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const dome = new THREE.Mesh(geo, mat); dome.frustumCulled = false; dome.renderOrder = 1000; dome.scale.setScalar(100); scene.add(dome); void lite;
  const now = { alt: 1, night: 0, key: C3(1, 1, 1), amt: 1, sky: C3(1, 1, 1), ground: C3(1, 1, 1), hemi: 1, light: 'pale', dir: V3(0, 1, 0), haze: C3(1, 1, 1) }, q1 = new THREE.Matrix4(), axis = V3(0, 1, 0);
  /** the sky at a sun and a moon ([x, y, z] each), turned by `turn` radians about the pole */
  function set(sun, moon, pole, turn) {
    U.uSun.value.set(...sun).normalize(); U.uMoon.value.set(...moon).normalize(); const y = U.uSun.value.y; let i = 0; while (i < HOURS.length - 2 && HOURS[i + 1][0] < y) i++; const a = HOURS[i], b = HOURS[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), m = (c, k) => c.setRGB(...a[k].map((v, j) => v + (b[k][j] - v) * t)), n = (k) => a[k] + (b[k] - a[k]) * t;
    m(U.uZenith.value, 1); m(U.uHorizon.value, 2); m(U.uSunset.value, 3); m(now.key, 4); now.amt = n(5); m(now.sky, 6); m(now.ground, 7); now.hemi = n(8); now.alt = y; now.night = U.uNight.value = Math.max(0, Math.min(1, (-0.02 - y) / 0.2)); U.uSunCol.value.copy(now.key).multiplyScalar(y > -0.16 ? 1 : 0);
    // by night what light there is comes from the moon; between the two there is a while of almost none
    const moonlit = y < -0.09; if (moonlit) { now.dir.copy(U.uMoon.value); now.amt *= Math.min(1, (-0.09 - y) / 0.12) * Math.max(0, Math.min(1, U.uMoon.value.y * 4)); } else { now.dir.copy(U.uSun.value); now.amt *= Math.max(0, Math.min(1, (y + 0.05) / 0.09)); } now.dir.y = Math.max(0.045, now.dir.y); now.dir.normalize();
    now.light = y < -0.1 ? 'night' : y < 0.17 ? 'dusk' : 'pale'; now.haze.copy(U.uHorizon.value).lerp(U.uZenith.value, 0.10); now.haze.r += U.uSunset.value.r * 0.4; now.haze.g += U.uSunset.value.g * 0.4; now.haze.b += U.uSunset.value.b * 0.4; U.uTurn.value.setFromMatrix4(q1.makeRotationAxis(axis.set(...pole).normalize(), turn)); return now;
  }
  return { U, now, set, dome, geo, mat, update(t, camera) { U.uDrift.value = t * 0.006; dome.position.copy(camera.position); }, dispose() { scene.remove(dome); geo.dispose(); mat.dispose(); } };
}

/** the water: `map` holds the ground's height (r), how much of a river it is (g), and what grows by it (b), over the box [x0, z0, w, d] */
export function createWater({ scene, sky, map, box, lite, land }) {
  const U = { ...sky.U, uTime: { value: 0 }, uMap: { value: map }, uBox: { value: new THREE.Vector4(...box) }, uDay: { value: 1 }, uLand: { value: land }, uHaze: { value: sky.now.haze }, uThick: { value: 0.001 }, uShip: { value: V3(0, 0, 0) } }, geo = new THREE.PlaneGeometry(9000, 9000, 1, 1); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 vW; uniform float uTime, uDay, uThick; uniform sampler2D uMap; uniform vec4 uBox; uniform vec3 uLand, uHaze; ${NOISE} ${SKY}
    vec4 landAt(vec2 p) { return texture2D(uMap, (p - uBox.xy) / uBox.zw); }
    vec2 waves(vec2 p, float px, float sea) { vec2 s = vec2(0.0), d = vec2(0.8, 0.6); float w = 21.0; for (int i = 0; i < 7; i++) { float k = 6.2832 / w, f = clamp(1.6 - px * 5.0 / w, 0.0, 1.0) * mix(i < 3 ? 0.10 : 0.55, 1.0, sea), n = rn(p / (w * 2.3) + float(i) * 7.7); if (f > 0.0) s += d * cos(dot(p, d) * k + n * 6.0 - uTime * sqrt(9.81 * k)) * 0.07 * f * (0.55 + 0.45 * n); w *= 0.57; d = mat2(-0.31, 0.951, -0.951, -0.31) * d; } return s; }
    void main() { vec2 p = vW.xz; vec3 to = cameraPosition - vW; float far = length(to), px = length(fwidth(p)); vec3 view = to / far; vec4 g = landAt(p); float deep = max(0.0, -g.r), sea = 1.0 - g.g, rough = clamp(px / 14.0, 0.0, 1.0);
      vec2 s = waves(p, px, sea); vec3 n = normalize(vec3(-s.x, 1.0, -s.y)); float c = max(dot(n, view), 0.02), F = 0.02 + 0.98 * pow(1.0 - c, 5.0) * mix(1.0, 0.62, rough); vec3 r = reflect(-view, n); r.y = abs(r.y); r = normalize(vec3(r.x, r.y + rough * 0.12, r.z));
      vec3 sky = skyOf(r, 0.0);
      // the banks, upside down: the way the light went is walked until it meets the land or what grows on it
      { vec2 h = normalize(r.xz + 1e-5); float up = r.y / max(length(r.xz), 0.02), a = 4.0; for (int i = 0; i < ${lite ? 8 : 14}; i++) { a *= ${lite ? '1.75' : '1.36'}; vec4 q = landAt(p + h * a); float top = q.r + q.b * 7.0, y = a * up; if (q.r > 0.3 && top > y) { float edge = smoothstep(0.0, 3.0 + a * 0.05, top - y); vec3 tone = mix(uLand, vec3(0.085, 0.115, 0.045), clamp(q.b * 1.3, 0.0, 1.0)) * uDay * 0.62; sky = mix(sky, mix(tone, uHaze, 1.0 - exp(-a * uThick)), edge * (1.0 - rough * 0.6)); break; } } }
      vec3 bed = mix(vec3(0.30, 0.27, 0.20), vec3(0.17, 0.125, 0.07), g.g), body = mix(vec3(0.004, 0.036, 0.062), vec3(0.044, 0.050, 0.026), g.g), thick = mix(vec3(0.32, 0.07, 0.045), vec3(0.75, 0.62, 0.95), g.g), col = mix(body, bed, exp(-deep * (1.0 + 0.6 / max(view.y, 0.25)) * thick)) * uDay;
      col = mix(col, sky, F); float z = max(dot(r, uSun), 0.0), q = max(dot(r, uMoon), 0.0); col += uSunCol * F * pow(z, mix(700.0, 60.0, rough)) * mix(22.0, 1.5, rough) * smoothstep(-0.03, 0.04, uSun.y); col += vec3(0.6, 0.68, 0.85) * uNight * F * pow(q, mix(420.0, 40.0, rough)) * mix(6.0, 0.7, rough) * step(0.0, uMoon.y);
      float foam = smoothstep(0.55, 0.0, abs(deep - 0.28 - 0.16 * sin(uTime * 0.8 + rn(p / 30.0) * 9.0))) * smoothstep(0.42, 0.7, rn(p * 1.3 + uTime * 0.25) * 0.6 + rn(p * 5.0) * 0.4) * (1.0 - smoothstep(0.4, 2.6, px)) * sea; col = mix(col, vec3(0.85) * uDay, foam * 0.8);
      gl_FragColor = vec4(mix(col, skyOf(normalize(vec3(-view.x, 0.0, -view.z)), 0.0), 1.0 - exp(-far * far * uThick * uThick)), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; o.renderOrder = -5; o.userData.road = true; scene.add(o);
  return { o, U, update(t, camera, thick) { U.uTime.value = t; U.uThick.value = thick; o.position.set(camera.position.x, 0, camera.position.z); const n = sky.now; U.uDay.value = (n.amt * Math.max(0.12, n.dir.y) + n.hemi * (n.sky.r + n.sky.g + n.sky.b) / 2.2) / Math.PI * 1.05; }, dispose() { scene.remove(o); geo.dispose(); mat.dispose(); } };
}
