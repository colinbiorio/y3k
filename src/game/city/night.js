// night.js: THE NIGHT OVER THE CITY, AS SOMEBODY SEES IT WHO HAS STOOD IN IT A WHILE. The city's sky (../sky.js) is worked out in true
// light, and beside a fire that leaves a few grey points: so a camera would have it. An eye that lifts from the fire sees the stars come out.
// This hangs the stars, the planets and the meteors of ../space/heavens.js in it, shows the Milky Way, and leaves a part of both by a fire.
//
// What is true: every place, brightness and hour (974 BC), the Milky Way's shape and colour, where the meteors come from and how many an hour.
// By a full Moon there are fewer stars and hardly a Milky Way; when the Earth's shadow is on it they come back.
// What is chosen: how bright the whole is, how far the Milky Way is drawn out from the rest, and the blue of the dark.
import * as THREE from 'three';
import { createHeavens } from '../space/heavens.js';
import { NIGHT_GLSL } from '../solar/night.js';
import { CITY } from './plan.js';
import { OVERHEAD, overhead, lookedAt, sideOf } from './overhead.js';
import { when } from '../solar/clock.js';

const told = new Set(), LONG = 2.2;          // (each is named once while the page is open; how long a look, in seconds)

const NEAR = 0.1, FAR = 10, LEAST = 0.5, W = 1024;          // how far the picture is open between the great fires, and where there is none
/** how much of the night an eye has: x, how far the picture is open */
export const leftBy = (x) => LEAST + (1 - LEAST) * Math.min(1, Math.max(0, Math.log(Math.max(1e-6, x) / NEAR) / Math.log(FAR / NEAR)));

/** clear(way): is there open sky that way from the eye; say: the page's quiet line */
export function createNight({ scene, renderer, air, light, say = () => {}, clear = () => true }) {
  const H = createHeavens({ scene, lat: CITY.lat, lon: CITY.lon, light, within: true }), own = air.parts.stars.material; let share = LEAST; own.visible = false; H.keen(1.35, 0.35);
  // the Milky Way, spread once over a plain map of the sky (right ascension across, declination up) as an eye has it, with the single stars that
  // are too faint to see run together
  const map = new THREE.WebGLRenderTarget(W, W / 2, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: false }); let spread = false, milk = 0;
  function spreadOut() {
    const g = new THREE.PlaneGeometry(2, 2), m = new THREE.ShaderMaterial({ uniforms: { ...air.seaSky }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vU; ${NIGHT_GLSL.slice(0, NIGHT_GLSL.indexOf('// the zodiacal light, S10 (V)'))}
        void main() { float a = (vU.x - 0.5) * 6.2831853, b = (vU.y - 0.5) * 3.14159265; vec3 j = vec3(cos(b) * cos(a), cos(b) * sin(a), sin(b)), u = normalize(cross(abs(j.z) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0), j)), v = cross(j, u); vec3 s = vec3(0.0); float n = 0.0;
          for (int i = 0; i < 64; i++) { float r = sqrt((float(i) + 0.5) / 64.0), t = float(i) * 2.3999632, w = exp(-2.2 * r * r); s += min(nightMW(normalize(j + (u * cos(t) + v * sin(t)) * r * 0.03)), vec3(420.0)) * w; n += w; }
          gl_FragColor = vec4(s / n / 100.0, 1.0); }` }), o = new THREE.Mesh(g, m), s = new THREE.Scene(), was = renderer.getRenderTarget(); o.frustumCulled = false; s.add(o);
    renderer.setRenderTarget(map); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(was); g.dispose(); m.dispose(); spread = true;
  }
  // …and hung over the dome, under the stars; with the dark's own blue, least where the air is thick
  const U = { uMap: { value: map.texture }, uW2J: air.seaSky.uW2J, uAmt: { value: 0 }, uMilk: { value: 0 } }, geo = new THREE.SphereGeometry(880, 48, 24), mat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `varying vec3 vD; uniform float uAmt, uMilk; uniform mat3 uW2J; uniform sampler2D uMap;
      void main() { vec3 d = normalize(vD); if (d.y < -0.02) discard; vec3 j = uW2J * d, s = texture2D(uMap, vec2(atan(j.y, j.x) / 6.2831853 + 0.5, asin(clamp(j.z, -1.0, 1.0)) / 3.14159265 + 0.5)).rgb;
        float l = dot(s, vec3(0.2126, 0.7152, 0.0722)), x = l - 0.55, k = 0.5 * (x + sqrt(x * x + 0.03)) / 1.3, clear = smoothstep(0.0, 0.35, d.y);
        vec3 milk = pow(s / max(l, 0.01), vec3(1.7)) * mix(vec3(0.72, 0.86, 1.25), vec3(1.12, 1.0, 0.88), clamp(k * 0.6, 0.0, 1.0)) * (k * k * 1.3 + k * 0.5) / (0.6 + k) * 0.105;
        vec3 dark = mix(vec3(0.0085, 0.0105, 0.021), vec3(0.0035, 0.0055, 0.0155), clear);
        gl_FragColor = vec4((milk * uMilk * (0.25 + 0.75 * clear) + dark) * uAmt + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.0006, 1.0);\n#include <colorspace_fragment>\n}` }), veil = new THREE.Mesh(geo, mat);
  veil.frustumCulled = false; veil.renderOrder = -9.8; veil.visible = false; veil.userData = { world: true, city: true }; scene.add(veil);
  // ---- what is up there, and which of it somebody is looking at
  let up = [], upAt = -9, clock = 0, eyed = null, eyedFor = 0, last = null, lastAt = -99; const way = new THREE.Vector3();
  function look(dt, camera) {
    clock += dt; if (clock - upAt > 4) { upAt = clock; up = overhead(when()); }
    camera.getWorldDirection(way); const o = way.y > 0.16 ? lookedAt(up, way.toArray()) : null; if (o?.id !== eyed) { eyed = o?.id || null; eyedFor = 0; return; } if (!o) return;
    const was = eyedFor; eyedFor += dt; if (was > LONG || eyedFor <= LONG || !clear(o.way)) return; last = o.id; lastAt = clock; const line = OVERHEAD[o.id].line; if (line && !told.has(o.id)) { told.add(o.id); say(line, 6); }
  }
  return {
    /** For whoever of them is asked (speak.js): what is over the city, and what was just looked at. */
    sky: () => up.map((o) => ({ id: o.id, side: sideOf(o.way), alt: Math.round(o.alt), ...(o.id === last && clock - lastAt < 60 ? { looked: true } : {}) })),
    heavens: H, setLight(n) { H.setLight(n); }, get share() { return share; },
    step(dt, camera, night, height, px) {
      const want = leftBy(air.state.exposure); share += (want - share) * Math.min(1, dt * 1.2); const M = air.day.light.moon, moonlit = Math.max(0, Math.min(1, M.phase * M.phase * Math.sin(Math.max(0, M.alt) * Math.PI / 180) * 1.3)) * (1 - 0.97 * H.told.dark); H.share = share * night * 1.7 * (1 - 0.4 * moonlit); H.step({ camera, dt, height, px });
      if (night > 0.6) look(dt, camera); veil.visible = night > 0.02; veil.position.copy(camera.position); U.uAmt.value = night * share; if (veil.visible && !spread && (air.seaSky.uMW.value.image?.width || 0) > 1) spreadOut(); if (spread) milk = Math.min(1, milk + dt * 0.5); U.uMilk.value = milk * (1 - 0.8 * moonlit);
    },
    dispose() { own.visible = true; H.dispose(); scene.remove(veil); geo.dispose(); mat.dispose(); map.dispose(); },
  };
}
