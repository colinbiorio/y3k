// bow.js: LIGHT BENT BY A BLACK HOLE, for the shaders of ../space/draw.js: the two tables of lens.mjs as pictures, and the lines that
// read them. `bowed` answers, for a line of sight, where on the sky it comes from; `imaged`, for a place on the sky, where it is seen.
import * as THREE from 'three';
import { bend, edgeOf, image, ROWS } from './lens.mjs';

export const BOW = `
uniform bool uBent; uniform vec4 uHole; uniform highp sampler2D uBow, uImg; uniform float uSpread;
const float BPI = 3.14159265, BN = ${ROWS - 1}.0;
float offHole(vec3 v) { return atan(length(cross(v, uHole.xyz)), dot(v, uHole.xyz)); }
vec3 bowed(vec3 v) {
  float a = offHole(v), y = clamp(log(1.0 + max(a / uHole.w - 1.0, 0.0) / 0.002) / log(1.0 + (BPI / uHole.w - 1.0) / 0.002), 0.0, 1.0) * BN, i = min(floor(y), BN - 1.0);
  float b = mix(texelFetch(uBow, ivec2(int(i), 0), 0).r, texelFetch(uBow, ivec2(int(i) + 1, 0), 0).r, y - i); vec3 e = v - uHole.xyz * dot(v, uHole.xyz); e /= max(length(e), 1.0e-7); return uHole.xyz * cos(b) + e * sin(b);
}
vec3 imaged(vec3 v, bool other, inout float f) {
  float b = offHole(v), x = other ? -b : b, k = x / uSpread, y = clamp((sign(k) * log(abs(k) + sqrt(k * k + 1.0)) / log(BPI / uSpread + sqrt(BPI * BPI / (uSpread * uSpread) + 1.0)) + 1.0) * 0.5, 0.0, 1.0) * BN, i = min(floor(y), BN - 1.0);
  vec2 s = mix(texelFetch(uImg, ivec2(int(i), 0), 0).rg, texelFetch(uImg, ivec2(int(i) + 1, 0), 0).rg, y - i); f *= min(60.0, abs(sin(s.x) * s.y / max(1.0e-5, sin(b))));
  vec3 e = v - uHole.xyz * dot(v, uHole.xyz); e /= max(length(e), 1.0e-7); return uHole.xyz * cos(s.x) + e * (other ? -sin(s.x) : sin(s.x));
}`;
export function createBow(gone = []) {
  const T = (f, n) => { const t = new THREE.DataTexture(new Float32Array(ROWS * n), ROWS, 1, f, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; gone.push(t); return t; }, bow = T(THREE.RedFormat, 1), img = T(THREE.RGFormat, 2), L = { bend: bow.image.data, image: img.image.data };
  const u = { uBent: { value: false }, uHole: { value: new THREE.Vector4(0, 0, -1, 0.1) }, uBow: { value: bow }, uImg: { value: img }, uSpread: { value: 1 } }; let odd = 0;
  /** r: how far the eye is, in its radii; way: toward it, for the eye; pix: how wide a point of the picture is. Answers whether it is bent */
  function aim(r, way, pix) {
    u.uBent.value = r > 1.05 && Math.sqrt(2 / r) > pix; if (!u.uBent.value) return false;
    if (!L.r || Math.abs(r / L.r - 1) > 0.05 || (Math.abs(r / L.r - 1) > 2e-4 && ++odd % 2)) { bend(r, L); bow.needsUpdate = img.needsUpdate = true; u.uSpread.value = L.spread; }
    u.uHole.value.set(...way, edgeOf(L.r)); return true;
  }
  return { u, aim, seen: (b, other) => image(L, b, other), off() { u.uBent.value = false; } };
}
