// figure-soon.js — THE BODIES, WHICH MAY COME AFTER THE WORLD. A person's shape is the largest thing the game is made of
// (figures/flesh.js, a quarter of a megabyte), and over a slow connection the world waited behind it. So the bodies are not in
// the view's own code: over a quick connection they are waited for and nothing looks different; over a slow one the world opens
// first, a gathering of light stands where the body will, and the body takes its place as soon as it is here.
import * as THREE from 'three';

let made = null, coming = null;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** what draws the bodies (figure.js), or null while it is on its way */
export const bodies = () => made;
/** asks for them (once; again, after a while, if the way breaks) → when they are here */
export function bodiesCome() {
  // all together, the largest first: one after another, each would be a journey more
  return (coming ||= (async () => {
    for (let wait = 1000; ; wait = Math.min(15000, wait * 2)) {
      try { return (made = (await Promise.all([import('./figure.js'), import('./figures/flesh.js'), import('./figures/person.js'), import('./bodies/light.js')]))[0]); }
      catch (e) { console.warn('[void] the bodies have not come yet', e); await pause(wait); }
    }
  })());
}
// how long this very file was on its way says what the connection is
const quick = () => { try { const t = performance.getEntriesByName(import.meta.url).at(-1); return !t || t.duration < 250; } catch { return true; } };
/** before the view opens: a little while for them where that is likely enough, and none where it is not */
export const ready = () => (made || !quick() ? null : Promise.race([bodiesCome(), pause(900)]));

/** a figure (figure.js), or the light that stands for one until it is here (`soon`) */
export function createFigure(o = {}) { if (made) return made.createFigure(o); requestAnimationFrame(() => setTimeout(bodiesCome, 0)); return gathering(o); }

const LOOK = 1.6, N = 420;
function gathering({ lite = false } = {}) {
  const n = lite ? N / 2 : N, seed = new Float32Array(3 * n); for (let i = 0; i < 3 * n; i++) seed[i] = Math.random();
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(seed, 3)); G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uK: { value: 0 } },
    // each mote climbs slowly in the outline of somebody standing: feet, waist, shoulders, head
    vertexShader: `uniform float uT; varying float vA; void main() { float h = fract(position.x + uT * (0.05 + 0.05 * position.z)), a = 6.2832 * position.y + uT * (0.4 + position.z);
      float r = 0.1 + 0.14 * smoothstep(0.0, 0.5, h) * (1.0 - 0.75 * smoothstep(0.78, 0.86, h)) + 0.05 * smoothstep(0.86, 0.92, h); r *= sqrt(smoothstep(1.01, 0.95, h)) * (0.75 + 0.35 * position.z);
      vec4 p = modelViewMatrix * vec4(cos(a) * r, h * 1.74, sin(a) * r * 0.7, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp((5.0 + 9.0 * position.z) * 3.0 / -p.z, 1.5, 22.0); vA = smoothstep(0.0, 0.08, h) * smoothstep(1.0, 0.94, h) * (0.35 + 0.65 * position.z); }`,
    fragmentShader: 'uniform float uK; varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(vec3(0.72, 0.52, 0.24), vec3(1.0, 0.86, 0.58), 1.0 - d), vA * uK * smoothstep(1.0, 0.1, d) * 0.8); }' });
  const group = new THREE.Group(), motes = new THREE.Points(G, m); group.add(motes);
  return { group, soon: true, look: LOOK, shade: 0.3, setEnv() {}, land() {}, dispose() { G.dispose(); m.dispose(); },
    update(body, dt, at = body.p) { motes.position.set(at[0], at[1], at[2]); m.uniforms.uT.value += dt; m.uniforms.uK.value = Math.min(1, m.uniforms.uK.value + dt * 1.5); return []; } };
}
