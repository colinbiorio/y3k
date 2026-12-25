// draw.js: SPACE, DRAWN (three.js). Each world is one flat square on the picture; a pixel asks where its own line of sight meets
// the body's true shape, and draws what is there: its map (../solar/globemaps.js), lit by the Sun where the Sun is, in its own
// air. The far ones are drawn first, so nothing needs a depth, and a moon the size of a grain and a planet that fills the picture
// go through the same lines. Under a few pixels a world is a point, as bright as it would be.
//
// What is true: places, sizes, shapes, how each is turned, its face, its shadow side, eclipses, Saturn's rings and both their
// shadows, the stars and the Milky Way. What is chosen: how bright the picture is (an eye that has got used to the light where it
// is), and the fine grain of a ground nobody has been to, which is noise under the map's own (README.md, "first light").
import * as THREE from 'three';
import { hash3 } from '../worlds/recipe.mjs';
import { GLOBE_MAPS, ringStrip, ringKappa, RING, phi } from '../solar/globes.js';
import { MOON_MAPS } from '../solar/moonmaps.js';
import { COUNT, PC, SUN_M, indexOf, starAt } from '../stars/star.mjs';
import { lookOf, ringOf } from '../stars/look.mjs';
import { CUBE } from '../solar/milkyway.js';
import { BODIES, AU, OBLIQUITY } from '../solar/ephemeris.js';
import { sub, len, dot, unit } from './flight.mjs';
import { lies } from './relief.mjs';
import { tailOf } from './comets.mjs';
import { BOW, createBow } from '../sights/bow.js';
import { createSights } from '../sights/draw.js';
import { createDeep } from '../giants/draw.js';

const HERE = new URL('./', import.meta.url).href, SOLAR = new URL('../solar/', import.meta.url).href;
const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// THE AIR OF EACH, over its radius: H its scale height; ray and dust, how much of the light a straight way down meets, by colour
// and in all; tint, the dust's own colour; g, how forward it throws light. The Earth's: 0.046, 0.108, 0.265 is clean air's own
// (Bucholtz 1995). The others' are chosen to look as their pictures from space do.
const AIRS = {
  earth: { H: 8 / 6371, ray: [0.046, 0.108, 0.265], dust: 0.02, tint: [1, 1, 1], g: 0.75, top: 9, glow: 0.5 },
  venus: { H: 5 / 6052, ray: [0.015, 0.02, 0.02], dust: 0.2, tint: [1, 0.93, 0.76], g: 0.7, top: 7 },
  mars: { H: 11 / 3390, ray: [0.002, 0.004, 0.01], dust: 0.14, tint: [1, 0.72, 0.5], g: 0.65, top: 6 },
  titan: { H: 42 / 2575, ray: [0.02, 0.035, 0.07], dust: 1.5, tint: [1, 0.60, 0.17], g: 0.5, top: 9 },
  pluto: { H: 50 / 1188, ray: [0.0008, 0.0016, 0.0034], dust: 0.0008, tint: [0.7, 0.85, 1], g: 0.8, top: 5 },
  triton: { H: 14.5 / 1353, ray: [0.002, 0.004, 0.008], dust: 0.002, tint: [0.8, 0.9, 1], g: 0.8, top: 5 },
  uranus: { H: 28 / 25559, ray: [0.02, 0.09, 0.14], dust: 0.02, tint: [0.8, 1, 1], g: 0.5, top: 8 },
  neptune: { H: 20 / 24764, ray: [0.02, 0.07, 0.16], dust: 0.02, tint: [0.7, 0.9, 1], g: 0.5, top: 8 },
};
const NOISE = `
uint h3(ivec3 p) { uvec3 q = uvec3(p) * uvec3(1597334673u, 3812015801u, 2798796415u); uint n = (q.x ^ q.y ^ q.z) * 1597334673u; n ^= n >> 15; n *= 2246822519u; return n ^ (n >> 13); }
float r1(ivec3 p) { return float(h3(p)) * (1.0 / 4294967295.0); }
vec3 r3(ivec3 p) { uint n = h3(p); return vec3(float(n & 1023u), float((n >> 10) & 1023u), float((n >> 20) & 1023u)) / 1023.0; }
// a value between the corners of a cell (-1..1), and which way it rises
vec4 noised(vec3 x) {
  vec3 i = floor(x), w = x - i; ivec3 p = ivec3(i);
  vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0), du = 30.0 * w * w * (w * (w - 2.0) + 1.0);
  float a = r1(p), b = r1(p + ivec3(1,0,0)), c = r1(p + ivec3(0,1,0)), d = r1(p + ivec3(1,1,0)), e = r1(p + ivec3(0,0,1)), f = r1(p + ivec3(1,0,1)), g = r1(p + ivec3(0,1,1)), h = r1(p + ivec3(1,1,1));
  float k0 = a, k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = -a + b + c - d + e - f - g + h;
  return vec4(-1.0 + 2.0 * (k0 + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z),
    2.0 * du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y));
}
// one size of crater: a bowl with a raised rim in some of the cells; its height and slope
vec4 craters(vec3 x) {
  vec3 i = floor(x - 0.5); vec4 o = vec4(0.0);
  for (int k = 0; k < 8; k++) {
    ivec3 c = ivec3(i) + ivec3(k & 1, (k >> 1) & 1, k >> 2); vec3 r = r3(c); float big = 0.16 + 0.3 * r.x * r.x;
    vec3 d = x - (vec3(c) + 0.5 + (r - 0.5) * 0.5); float l = length(d), t = l / big; if (t > 1.6 || r.y > 0.62) continue;
    float h, s; if (t < 1.0) { h = t * t * 1.25 - 1.0; s = 2.5 * t; } else { float e = exp(-(t - 1.0) * 5.0); h = 0.25 * e; s = -1.25 * e; }
    o += vec4(h * big, d / max(l, 1.0e-4) * s) * (0.4 + 0.6 * r.z);
  }
  return o;
}`;
const TONE = `
vec3 show(vec3 c) {
  float m = max(c.r, max(c.g, c.b)); if (m > 0.0) { float t = m < 0.6 ? m : 0.6 + 0.4 * (1.0 - exp(-(m - 0.6) / 0.4)); c = mix(c * t / m, vec3(t), clamp((m - 1.2) * 0.12, 0.0, 0.85)); }
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}`;
const QUAD = 'uniform vec4 uBox; void main() { gl_Position = vec4(uBox.xy + position.xy * uBox.zw, 0.0, 1.0); }';
// a world's own quad says too how far each point is from its middle: far off and in the telescope that is all that is fine enough
const WORLD = 'uniform vec4 uBox; out vec2 vQ; void main() { vQ = position.xy; gl_Position = vec4(uBox.xy + position.xy * uBox.zw, 0.0, 1.0); }';
const BODY = `
precision highp float; precision highp int; precision highp sampler2D;
out vec4 outC; in vec2 vQ;
uniform vec2 uPx, uLens; uniform mat3 uTurn; uniform vec4 uBox; uniform vec3 uAim;
uniform vec3 uO, uS, uSun; uniform float uC, uPix, uR;
uniform int uKind; uniform bool uFar;
uniform sampler2D uMap, uMap2; uniform vec3 uMean; uniform float uMapIn, uRho, uTexels;
uniform bool uGone; uniform float uE, uLaw, uGrain; uniform vec3 uShine, uShineTo;
uniform vec3 uRay, uTint; uniform float uDust, uH, uTop, uG, uGlow;
uniform sampler2D uRing; uniform float uRingK, uRingIn, uRingOut, uRingW, uSunR; uniform bool uRinged;
uniform float uTime, uLie; uniform vec3 uHue; uniform int uWho; uniform vec4 uSpots[8];
const float PI = 3.14159265;
${NOISE}${TONE}
vec2 uvOf(vec3 P) { return vec2(atan(P.y, P.x) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(P.z, -1.0, 1.0)) / PI); }
float law(float mu0, float mu) { if (mu0 <= 0.0) return 0.0; return uLaw > 0.0 ? (uLaw + 0.5) * pow(mu0, uLaw) * pow(mu, uLaw - 1.0) : 2.0 * mu0 / (mu0 + mu); }
// how much air a light coming in at the cosine m meets, over a straight way up from there (after C. Schueler's Chapman function)
float slant(float X, float m) { float c = sqrt(1.5708 * X); if (m >= 0.0) return c / ((c - 1.0) * m + 1.0); float s = sqrt(max(0.0, 1.0 - m * m)); return 2.0 * c * exp(min(30.0, X * (1.0 - s))) - c / (1.0 - (c - 1.0) * m); }
vec3 sunAt(vec3 p) {
  float r = length(p), m = dot(p, uSun) / r, low = r * sqrt(max(0.0, 1.0 - m * m)), h = max(0.0, r - 1.0) / uH;
  float seen = m < 0.0 ? smoothstep(1.0 - 0.4 * uH, 1.0 + 0.4 * uH, low) : 1.0;
  return seen * exp(-(uRay + uDust) * exp(-h) * slant(r / uH, m));
}
vec4 ringAt(float r, float lod) { float u = (r - uRingIn) / (uRingOut - uRingIn); if (u <= 0.0 || u >= 1.0) return vec4(0.0, 0.0, 0.0, 1.0); vec4 s = textureLod(uRing, vec2(u, 0.5), lod); return vec4(s.rgb * uRingW, s.a); }
// finer than any picture of them: ringlets within ringlets, the same at any time
float ringlets(float r, float foot) { float s = 0.0, a = 1.0, f = 700.0; for (int k = 0; k < 6; k++) { float w = 1.0 - smoothstep(0.15, 0.5, foot * f); if (w <= 0.0) break; s += a * w * noised(vec3(r * f, 3.7 * float(k), 1.3)).x; f *= 3.1; a *= 0.8; } return s; }
void main() {
  vec2 q = (gl_FragCoord.xy * uPx * 2.0 - 1.0) * uLens;
  vec3 w = uTurn * normalize(vec3(q, -1.0)), d = w * uS;
  float A = dot(d, d), B = dot(uO, d), tc = -B / A; vec3 Q = uO + tc * d;
  bool aimed = uAim.z > 0.0;
  if (aimed) {          // reckoned from the line to its middle: from as far as 100,000 of its radii the numbers above are too coarse to say where on it one looks
    vec3 a = vec3(uAim.xy, -1.0), e = vec3(vQ * uBox.zw * uLens, 0.0), n = normalize(a), o2 = uAim.z * (uTurn * ((e - n * dot(n, e)) / length(a))) * uS; float s = -dot(o2, d) / A; tc = uAim.z + s; Q = o2 + s * d;
  }
  float b2 = dot(Q, Q), b = sqrt(b2);
  float disc = uFar ? A * (1.0 - b2) : B * B - A * uC, root = sqrt(max(0.0, disc));
  bool hit = disc > 0.0 && (tc > 0.0);
  float tHit = hit ? (uFar ? tc - root / A : uC / (root - B)) : 1.0e9, far = length(uO);
  float edge = tc > 0.0 ? clamp((1.0 - b) / (uPix * max(far, 1.0e-4)) + 0.5, 0.0, 1.0) : 0.0;
  if (hit && far < 1.5) edge = 1.0;
  if (!hit) edge = min(edge, 0.5);
  if (uGone) { hit = false; edge = 0.0; }          // its clouds are drawn for themselves (../giants/): here only its rings are
  vec3 col = vec3(0.0); float on = 0.0;
  // ---- the ground, or the tops of the clouds, or the Sun
  if (edge > 0.0) {
    vec3 P = normalize(hit ? (uFar ? Q - root / A * d : uO + tHit * d) : Q), n = normalize(P * uS), G = normalize(P / uS); float t = hit ? tHit : tc;
    float mu = max(dot(n, -w), 0.02), mu0 = dot(n, uSun), foot = uPix * max(t, 1.0e-5) / sqrt(mu);
    vec2 uv = uvOf(G); on = edge;
    if (uKind == 1) {                                      // the Sun: darker and redder to its edge, its face in grains
      float m = sqrt(mu), g = 0.0, a = 1.0, near = foot * 700.0; for (int k = 0; k < 4; k++) { float fr = 40.0 * pow(2.7, float(k)); float s = 1.0 - smoothstep(0.2, 0.6, foot * fr); if (s <= 0.0) break; g += a * s * noised(G * fr + uTime * 0.02 * vec3(1.0, 0.7, 0.4)).x; a *= 0.7; }
      if (uWho == 7) { col = uHue * uE * (0.22 + 0.93 * m) * vec3(0.90 + 0.10 * m, 0.95 + 0.05 * m, 1.0) * (1.0 + 0.05 * noised(G * vec3(4.0, 4.0, 7.0)).x + 0.03 * noised(G * vec3(15.0, 15.0, 24.0)).x); if (uShine.x > 0.0) { float w = smoothstep(-0.12, 0.75, mu0); col = mix(col * uShine.x, col * uShine.z, w); } }          // a star too small and heavy to boil; the one beside it heats its near side
      else { col = vec3(1.0, 0.86, 0.62) * (0.35 + 0.65 * m) * vec3(1.0, 0.6 + 0.4 * m, 0.3 + 0.7 * m) * (1.02 + 0.16 * g) * uE * uHue;
      // its grains, a thousand km wide, each bright in its middle with a dark line round it; seen from close by
      float cell = 1.0 - smoothstep(0.25, 0.8, near); if (cell > 0.0) { vec3 x = G * 620.0 + vec3(0.0, 0.0, uTime * 0.012), i0 = floor(x); float a1 = 9.0, a2 = 9.0; for (int k = 0; k < 27; k++) { ivec3 c = ivec3(i0) + ivec3(k % 3 - 1, (k / 3) % 3 - 1, k / 9 - 1); vec3 h = vec3(c) + 0.15 + 0.7 * r3(c) - x; float q2 = dot(h, h); if (q2 < a1) { a2 = a1; a1 = q2; } else if (q2 < a2) a2 = q2; } float e = sqrt(a2) - sqrt(a1); col *= mix(1.0, (0.84 + 0.20 * smoothstep(0.0, 0.42, e)) * (1.0 + 0.10 * noised(G * 480.0 + 3.0).x + 0.06 * noised(G * 1900.0).x), cell); }
      // its spots: a dark middle, and round it a paler skirt combed outward; and the bright net about them, best seen toward the edge
      for (int k = 0; k < 8; k++) { vec4 s = uSpots[k]; if (s.w <= 0.0) continue; vec3 off = G - s.xyz; float l = length(off) / s.w; if (l > 5.0) continue; vec3 e = normalize(cross(vec3(0.0, 0.0, 1.0), s.xyz)), nn = cross(s.xyz, e); float an = atan(dot(off, nn), dot(off, e)), rag = 0.16 * noised(vec3(cos(an) * 2.0, sin(an) * 2.0, float(k) * 7.0)).x + 0.07 * noised(G / s.w * 3.0).x, r = l * (1.0 + rag);
        float comb = 0.5 + 0.5 * noised(vec3(cos(an) * 22.0, sin(an) * 22.0, r * 1.5 + float(k))).x, um = 1.0 - smoothstep(0.36, 0.46, r), pen = 1.0 - smoothstep(0.92, 1.06, r); vec3 dark = mix(vec3(0.62, 0.50, 0.40) * (0.72 + 0.4 * comb), vec3(0.10, 0.055, 0.03), um); col = mix(col, col * dark, pen);
        col *= 1.0 + 0.5 * (1.0 - pen) * smoothstep(5.0, 1.5, l) * (1.0 - m) * smoothstep(0.0, 0.6, noised(G * 90.0).x + 0.2); } }
    } else {
      float lod = max(0.0, log2(max(1.0e-6, foot * uTexels / (2.0 * PI))));
      // (Pluto's far side was taken from millions of km off, in strips whose edges cross each other: a blur, drawn as one)
      if (uWho == 6) { float e = max(1.0 - smoothstep(0.17, 0.31, dot(G, vec3(-0.667, 0.062, 0.742))), 1.0 - smoothstep(-0.59, -0.48, G.z)); lod = max(lod, 5.0 * e); uv += e * 0.012 * vec2(noised(G * 14.0).x + 0.5 * noised(G * 37.0).x, noised(G * 14.0 + 9.0).x); }
      vec3 rho = mix(uMean, textureLod(uMap, uv, lod).rgb * uRho, uMapIn);
      vec3 N = n; float wet = 0.0, cloud = 0.0, shade = 1.0, lava = 0.0;
      if (uLie > 0.0) {                                    // the lie of its ground (relief.mjs), and what no picture knows
        vec4 m = textureLod(uMap2, uv, max(0.0, log2(max(1.0e-6, foot * float(textureSize(uMap2, 0).x) / (2.0 * PI))))); float k = uMapIn > 0.0 ? clamp(m.b * 2.0 - 1.0, 0.0, 1.0) : 0.0, seam = 4.0 * k * (1.0 - k);
        if (uMapIn > 0.0 && seam > 0.02) rho = mix(rho, mix(uMean, textureLod(uMap, uv, max(lod, 5.5 * seam)).rgb * uRho, uMapIn), uLie);          // two pictures meet there: their edge is made soft
        if (uWho == 5) lava = m.a * uLie; else rho = mix(rho, rho * mix(m.a * 2.0, 1.0, k), uLie);
        vec3 e = normalize(vec3(-G.y, G.x, 1.0e-6)), nn = cross(G, e); vec2 s = (m.rg * 2.0 - 1.0) * uLie * (0.55 + 0.45 * (1.0 - k)); N = normalize(e * s.x + nn * s.y + n * sqrt(max(0.05, 1.0 - dot(s, s))));
      }
      if ((uKind == 3 || uKind == 6) && uMapIn > 0.0) {    // the Moon's own relief, and that of a world made for its star
        vec3 e = normalize(vec3(-G.y, G.x, 1.0e-6)), nn = cross(G, e); vec2 s = textureLod(uMap2, uv, max(0.0, lod - 1.0)).rg * 2.0 - 1.0; N = normalize(e * s.x + nn * s.y + G * sqrt(max(0.0, 1.0 - dot(s, s))));
      }
      if (uKind == 2) {                                    // the Earth: sea, ground, and the clouds of a day
        vec2 c = textureLod(uMap2, uv, lod).rg; wet = c.y * uMapIn; float cs = textureLod(uMap2, uvOf(normalize(G + uSun * 0.0016)), lod).r;
        float f1 = 1.0 - smoothstep(0.15, 0.5, foot * 1500.0), grain = f1 > 0.0 ? f1 * (noised(G * 1500.0).x + 0.5 * noised(G * 3900.0).x) : 0.0;
        cloud = clamp(c.x * (1.0 + 0.35 * grain) + 0.12 * grain * smoothstep(0.03, 0.3, c.x), 0.0, 1.0) * uMapIn; shade = 1.0 - 0.55 * cs * uMapIn * (1.0 - cloud);
        rho = mix(rho * 1.5, vec3(0.004, 0.013, 0.034), wet);
      }
      // the grain of a ground nobody has been to: under what its map can hold, more of the same
      if (uGrain > 0.0) {
        float fr = uGrain, amp = 1.0, sum = 0.0; vec3 sl = vec3(0.0), at = G; float rough = uKind == 2 ? 0.35 * (1.0 - wet) : 1.0;
        for (int k = 0; k < 7; k++) {
          float s = 1.0 - smoothstep(0.18, 0.55, foot * fr); if (s <= 0.01) break;
          vec4 o = noised(at * fr + float(k) * 17.3); sum += s * amp * o.x; sl += s * amp * o.yzw * (uKind == 2 ? 1.0 : 0.45);
          if (uKind == 0 || uKind == 3) { vec4 c = craters(at * fr * 0.8 + float(k) * 5.1); sum += s * amp * c.x * 0.8; sl += s * amp * c.yzw * 2.2; }
          fr *= 2.17; amp *= 0.86;
        }
        rho *= max(0.5, 1.0 + 0.05 * rough * sum); sl -= G * dot(sl, G); N = normalize(N - (uMapIn > 0.0 ? 0.15 : 0.09) * rough * sl);
      }
      if (uKind == 4) {                                    // a giant: its bands, torn a little by their own winds
        float s = 1.0 - smoothstep(0.1, 0.5, foot * 160.0), a = noised(G * vec3(26.0, 26.0, 150.0)).x, c = noised(G * vec3(60.0, 60.0, 340.0) + a * 1.7).x;
        rho *= 1.0 + 0.05 * s * c + 0.03 * noised(G * vec3(3.0, 3.0, 34.0)).x;
      }
      if (uWho == 1) {                                     // Venus: the tops of its clouds, drawn out westward from its middle toward both poles
        float la = abs(G.z), lo = atan(G.y, G.x) + 1.7 * la * la + uTime * 0.00002; vec3 c = vec3(cos(lo), sin(lo), G.z);
        float a = noised(c * vec3(1.4, 1.4, 4.5) + 3.0).x, f = noised(c * vec3(4.0, 4.0, 16.0) + a * 1.3).x, h = noised(c * vec3(13.0, 13.0, 60.0) + f * 1.2).x * (1.0 - smoothstep(0.1, 0.5, foot * 40.0));
        float t = 0.55 * a + 0.35 * f + 0.16 * h; rho *= vec3(1.0) + t * vec3(0.05, 0.09, 0.17); rho = mix(rho, uMean * vec3(1.05, 1.06, 1.1), smoothstep(0.86, 0.95, la) * 0.7);
      } else if (uWho == 2) {                              // Titan: haze; its winter half a little darker, a hood over its pole
        rho *= 1.0 + 0.05 * tanh(G.z * 4.0) + 0.015 * noised(G * vec3(2.0, 2.0, 9.0)).x; rho *= vec3(1.15, 0.95, 0.60) * mix(vec3(1.0), vec3(0.80, 0.74, 0.72), smoothstep(0.82, 0.93, G.z));
      } else if (uWho == 3) {                              // Uranus: nearly smooth, one pole paler
        rho *= mix(vec3(0.97, 0.98, 1.0), vec3(1.16, 1.08, 1.03), smoothstep(0.35, 0.85, G.z)); rho *= 1.0 + 0.018 * noised(vec3(0.0, 0.0, G.z * 9.0) + 2.0).x;
      } else if (uWho == 4) {                              // Neptune: soft bands, a dark storm, and the white clouds that ride over it
        float z = G.z, w1 = noised(G * vec3(5.0, 5.0, 40.0) + 1.0).x; rho *= vec3(1.0) + (0.09 * noised(vec3(0.5, 0.5, z * 7.0)).x + 0.03 * w1) * vec3(1.3, 1.0, 0.7);
        float lo = atan(G.y, G.x) - 0.6, la = asin(clamp(z, -1.0, 1.0)) + 0.36; vec2 q = vec2(lo / 0.30, la / 0.13); float spot = exp(-pow(dot(q, q), 2.0)); rho *= mix(vec3(1.0), vec3(0.60, 0.70, 0.84), spot);
        float str = noised(G * vec3(9.0, 9.0, 90.0) + 5.0).x, wisp = smoothstep(0.35, 0.8, str + 0.25 * noised(G * vec3(30.0, 30.0, 260.0)).x) * (exp(-pow((la + 0.17) / 0.035, 2.0)) * exp(-pow(lo / 0.5, 2.0)) * 1.6 + 0.5 * exp(-pow((z + 0.55) / 0.07, 2.0)) + 0.4 * exp(-pow((z - 0.42) / 0.06, 2.0))); rho = mix(rho, vec3(0.85, 0.9, 0.95), clamp(wisp, 0.0, 0.75));
      }
      float mN = dot(N, uSun), lit = smoothstep(-0.02, 0.06, mu0);
      vec3 sun = vec3(1.0), up = vec3(0.0);
      if (uH > 0.0) { sun = sunAt(G * 1.00001); up = (vec3(1.0) - exp(-uRay * 2.0)) * smoothstep(-0.12, 0.25, mu0) * 0.3; }
      if (uRinged && P.z * uSun.z < 0.0) { float u = -P.z / uSun.z; sun *= pow(ringAt(length((P + u * uSun * uS).xy), log2(max(1.0, foot / max(abs(uSun.z), 0.1) / (uRingOut - uRingIn) * 2048.0))).a, 1.0 / max(abs(uSun.z), 0.02)); }
      vec3 L = rho * (law(mN, mu) * lit * sun * shade + up);
      if (uKind == 2) {
        vec3 hv = normalize(uSun - w); float s = pow(max(dot(n, hv), 0.0), 260.0) * 0.55 + pow(max(dot(n, hv), 0.0), 30.0) * 0.07;      // the Sun on the sea, and off its waves
        L += wet * (1.0 - cloud) * s * sun * lit; L = mix(L, vec3(0.95) * (max(mu0, 0.0) * 1.05 * sun + up * 0.9), pow(cloud, 0.8));
      }
      L += rho * uShine * max(0.0, dot(n, uShineTo));      // its planet's light on its dark side
      col = L * uE * uHue;
      if (lava > 0.0) col += vec3(1.3, 0.34, 0.05) * lava * 0.8 * (1.0 - 0.7 * smoothstep(-0.05, 0.2, mu0));      // Io's: it is seen from space by night
      if (uKind == 6) { float hot = (1.0 - textureLod(uMap, uv, lod).a) * uMapIn; col += vec3(1.5, 0.36, 0.05) * hot * hot * 0.9; }      // what is molten gives its own light
    }
  }
  // ---- the air: what it adds along the way, and what it takes
  float cover = on; vec3 air = vec3(0.0), through = vec3(1.0);
  if (uH > 0.0 && !uGone) {
    float T = 1.0 + uH * uTop, dA = b2 - T * T;
    if (dA < 0.0) {
      float half_ = sqrt(-dA / A), t0 = aimed ? -half_ : max(0.0, tc - half_), t1 = aimed ? (hit ? -root / A : half_) : hit ? tHit : tc + half_;
      if (t1 > t0) {
        float mid = clamp(aimed ? 0.0 : tc, t0, t1), back = mid - t0, on_ = t1 - mid, od = 0.0; int NS = 14;
        float c = dot(w, uSun), pr = 0.75 * (1.0 + c * c), pm = 1.5 * (1.0 - uG * uG) / (2.0 + uG * uG) * (1.0 + c * c) / pow(max(1.0 + uG * uG - 2.0 * uG * c, 1.0e-3), 1.5);
        float share = back / max(back + on_, 1.0e-9); int nb = int(round(share * 14.0)); if (back > 1.0e-7) nb = max(nb, 3); if (on_ < 1.0e-7) nb = 14; else nb = min(nb, 11);
        for (int k = 0; k < 14; k++) {
          bool first = k < nb; float m = first ? float(nb) : float(14 - nb), i = first ? float(nb - 1 - k) : float(k - nb), u = (i + 0.5) / m, L = first ? back : on_;
          float t = first ? mid - L * u * u : mid + L * u * u, dt = L * 2.0 * u / m; vec3 p = (aimed ? Q : uO) + t * d; float r = length(p), den = exp(-max(0.0, r - 1.0) / uH) * dt / uH;
          vec3 beta = uRay + uDust; vec3 tr = exp(-beta * (od + 0.5 * den)); od += den;
          vec3 S = sunAt(p); air += den * tr * (S * (uRay * pr + uDust * uTint * pm) + 0.12 * S * (uRay + uDust * uTint)) ;
        }
        air *= uE * uGlow * uHue; through = exp(-(uRay + uDust) * od);
      }
    }
  }
  // what stands off the Sun: the thin light about it in rays, and flames held up by its pull on itself (it takes a hand held over its face to see them: here they are drawn faint)
  if (uKind == 1 && uWho != 7 && on < 1.0 && tc > 0.0 && b > 0.97) {
    vec3 e = normalize(Q); float h = max(0.0, b - 1.0), r = noised(e * 3.0 + 4.0).x + 0.5 * noised(e * vec3(8.0, 8.0, 3.0) + h * 0.6).x + 0.3 * noised(e * 26.0 + h * 1.5).x;
    air += uHue * vec3(1.0, 0.93, 0.84) * (0.30 * exp(-h * 9.0) + 0.085 * exp(-h * 2.6) * clamp(0.6 + 0.9 * r, 0.0, 2.0)) * smoothstep(1.25, 0.6, h) * (1.0 - on);
    if (h < 0.16) { float place = smoothstep(0.42, 0.62, noised(e * 5.0 + 11.0).x), tall = 0.035 + 0.10 * place * (0.5 + 0.5 * noised(e * 17.0).x), v = noised(vec3(e * 34.0 + vec3(0.0, 0.0, h * 60.0)) + uTime * 0.004).x + 0.6 * noised(e * 90.0 + h * 140.0).x; air += uHue * vec3(1.0, 0.23, 0.10) * place * smoothstep(tall, tall * 0.4, h) * smoothstep(-0.15, 0.55, v) * 0.9 * (1.0 - on); air += uHue * vec3(1.0, 0.26, 0.12) * exp(-h * 260.0) * 0.5 * (1.0 - on); }
  }
  float keep = dot(through, vec3(0.333)); col = col * on * through + air; cover = 1.0 - (1.0 - on) * keep;
  // ---- the rings, before or behind
  if (uRinged) {
    float sr = -Q.z / d.z, tr = tc + sr; vec3 R = Q + sr * d; float r = length(R.xy); bool first = uFar && hit ? sr < -root / A : tr < tHit;          // (from far off, by the line's own middle: tr and tHit are too alike)
    if (tr > 0.0 && (first || on < 1.0)) {
      vec4 s = ringAt(r, max(0.0, log2(max(1.0, uPix * tr / max(abs(w.z), 0.02) / (uRingOut - uRingIn) * 2048.0)) * 0.6));
      if (s.a < 0.999) {
        s.a = pow(s.a, max(0.15, 1.0 + 0.55 * ringlets(r, uPix * tr / max(abs(w.z), 0.02)))); s.a = mix(1.0, s.a, smoothstep(0.0, 1.0, tr * uR / 0.5));          // (nearer than half a km they are their own blocks of ice: ice.js)
        float m = max(abs(w.z), 1.0e-3), m0 = max(abs(uSun.z), 1.0e-3); bool lit = -w.z * uSun.z > 0.0;
        float I = lit ? m0 / (4.0 * (m + m0)) * (1.0 - pow(s.a, 1.0 / m + 1.0 / m0)) : abs(m - m0) > 1.0e-3 ? m0 / (4.0 * (m - m0)) * (pow(s.a, 1.0 / m) - pow(s.a, 1.0 / m0)) : -log(max(s.a, 1.0e-6)) / (4.0 * m0) * pow(s.a, 1.0 / m0);
        vec3 D = uSun * uS; float a = dot(D, D), bd = dot(R, D), hh = sqrt(max(0.0, dot(R, R) - bd * bd / a)), al = -bd / sqrt(a);
        float dark = al < 0.0 ? 1.0 : smoothstep(-1.0, 1.0, (hh - 1.0) / (uSunR * al + uPix * tr)); 
        vec3 ring = s.rgb * uRingK * max(I, 0.0) * dark * uE; float Tv = pow(s.a, 1.0 / m);
        if (first) { col = ring + Tv * col; cover = 1.0 - Tv * (1.0 - cover); } else { col += (1.0 - cover) * ring; cover = 1.0 - (1.0 - cover) * Tv; }
      }
    }
  }
  if (cover <= 0.0 && max(col.r, max(col.g, col.b)) <= 0.0) discard;
  outC = vec4(show(col), clamp(cover, 0.0, 1.0));
}`;
const SKY = `
precision highp float; out vec4 outC; uniform vec2 uPx, uLens; uniform mat3 uTurn; uniform sampler2D uMilk; uniform float uK, uLight; uniform vec3 uWay; uniform vec4 uMid; uniform vec3 uSunTo, uSunHue; uniform float uSunR; ${BOW}
void main() {
  vec2 q = (gl_FragCoord.xy * uPx * 2.0 - 1.0) * uLens; vec3 v = normalize(vec3(q, -1.0)), o = uBent ? bowed(v) : v, d = uTurn * o, a = abs(d); vec3 c = vec3(0.0);
  float face, s, t, m;
  if (a.x >= a.y && a.x >= a.z) { m = a.x; face = d.x > 0.0 ? 0.0 : 1.0; s = d.x > 0.0 ? d.y : -d.y; t = d.z; }
  else if (a.y >= a.z) { m = a.y; face = d.y > 0.0 ? 2.0 : 3.0; s = d.y > 0.0 ? -d.x : d.x; t = d.z; }
  else { m = a.z; face = d.z > 0.0 ? 4.0 : 5.0; s = d.y; t = d.z > 0.0 ? -d.x : d.x; }
  const float N = ${CUBE.N}.0, G = ${CUBE.G}.0; vec2 at = vec2(mod(face, 3.0) * (N + 2.0 * G) + G + (s / m + 1.0) * 0.5 * N, floor(face / 3.0) * (N + 2.0 * G) + G + (1.0 - t / m) * 0.5 * N);
  vec3 e = textureLod(uMilk, at / vec2(3.0 * (N + 2.0 * G), 2.0 * (N + 2.0 * G)), 0.0).rgb;
  c = ${CUBE.C0.toFixed(4)} * (exp(e * ${CUBE.LN.toFixed(6)}) - 1.0); float y = dot(c, vec3(0.3, 0.5, 0.2)); c *= smoothstep(62.0, 210.0, y) * 1.0 / 520.0; c = c * (0.35 + 0.9 * min(1.5, y / 420.0)) * uK;
  // at the middle of the Galaxy its light is all about, thickest along its plane
  if (uMid.w > 0.0) { float z = abs(dot(o, uMid.xyz)); c = uMid.w * uK * vec3(1.0, 0.72, 0.46) * (0.11 * exp(-z * 6.0) + 0.045 * exp(-z * 1.4)); }
  if (uBent) {          // the star behind the hole, wherever its light comes round; and the dark, out of which none does
    if (uSunR > 0.0) { float s = length(o - uSunTo), w = max(fwidth(s), 1.0e-6), on = clamp((uSunR - s) / min(w, uSunR * 4.0) + 0.5, 0.0, 1.0) * min(1.0, 3.0 * uSunR / w); c += on * uSunHue * vec3(1.6, 1.42, 1.15) * (0.55 + 0.45 * sqrt(max(0.0, 1.0 - s * s / (uSunR * uSunR)))); }
    float e = offHole(v), px = 2.0 * uLens.y * uPx.y; c *= smoothstep(uHole.w, uHole.w + 1.5 * px, e);
  }
  // in the light: a glow where the way goes, and at its rim the colours of a prism
  if (uLight > 0.0) {
    float k = dot(v, uWay), an = degrees(acos(clamp(k, -1.0, 1.0)));
    c += uLight * (vec3(0.50, 0.58, 0.95) * 0.5 * exp(-an * an / 60.0) + vec3(0.16, 0.18, 0.36) * exp(-an / 26.0) + vec3(0.02, 0.022, 0.05));
    vec3 ring = exp(-pow((vec3(an) - vec3(24.6, 23.4, 22.2)) / 0.75, vec3(2.0))); c += uLight * 0.075 * ring;
  }
  outC = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}`;
const POINT_V = `
in float aMag; in vec3 aCol; uniform mat3 uEye; uniform vec2 uLens; uniform float uGain, uDpr, uLight; uniform vec3 uWay; uniform bool uOther; out vec3 vC; out float vR; ${BOW}
void main() {
  float more = 1.0; vec3 v = uEye * position; if (uBent) v = imaged(v, uOther, more); if (v.z > -0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; return; }
  float f = uGain * pow(10.0, -0.4 * (aMag - 3.2)) * more; if (f < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; return; } float s = clamp(1.7 + 1.0 * pow(f, 0.42), 1.7, 9.0);
  vC = aCol * min(1.6, f * 1.25) ; vR = s; gl_PointSize = s * uDpr * 1.6; gl_Position = vec4(v.xy / -v.z / uLens, 0.0, 1.0);
}`;
// a star: where it truly is (parsecs), how bright it truly is, seen from where the eye is. The one it is at is drawn apart.
const STAR_V = `
in float aMag; in vec3 aCol; uniform mat3 uEye; uniform vec2 uLens; uniform float uGain, uDpr; uniform vec3 uFrom; uniform int uHere; uniform bool uOther; out vec3 vC; out float vR; ${BOW}
void main() {
  vec3 o = position - uFrom; float d = max(length(o), 1.0e-6); vec3 v = uEye * (o / d); float f = uGain * pow(10.0, -0.4 * (aMag + 5.0 * log(d) / 2.302585 - 8.2)); if (uBent) v = imaged(v, uOther, f);
  if (v.z > -0.02 || gl_VertexID == uHere || f < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; return; }
  float s = clamp(1.7 + 1.0 * pow(f, 0.42), 1.7, 9.0);
  vC = aCol * min(1.6, f * 1.25); vR = s; gl_PointSize = s * uDpr * 1.6; gl_Position = vec4(v.xy / -v.z / uLens, 0.0, 1.0);
}`;
const POINT_F = `precision highp float; in vec3 vC; in float vR; out vec4 outC; void main() { float r = length(gl_PointCoord * 2.0 - 1.0); float a = exp(-r * r * 4.5) + 0.12 * exp(-r * 3.0) * step(4.0, vR); a *= 1.0 - smoothstep(0.8, 1.0, r); outC = vec4(pow(vC, vec3(0.8)) * a, 0.0); }`;
const GLARE_F = `precision highp float; out vec4 outC; uniform vec2 uPx, uLens; uniform vec3 uTo, uHue; uniform float uAmt, uDisc;
void main() { vec2 q = (gl_FragCoord.xy * uPx * 2.0 - 1.0) * uLens; vec3 v = normalize(vec3(q, -1.0)); float an = max(length(v - uTo) , uDisc * 0.9), x = an / 0.0047;
  float g = uAmt * (0.95 / (1.0 + 0.03 * x * x) + 0.22 / (1.0 + 0.0016 * x * x) + 0.05 * exp(-an * 3.0)); outC = vec4(vec3(1.0, 0.95, 0.86) * uHue * g, 0.0); }`;
// a comet: a head of thin gas, a straight blue tail of it that the Sun blows directly away, and a broad pale one of dust that lags
// behind. Each tail is a widening cone, and each line of sight finds where it passes nearest its middle: smooth from any distance
const COMET_F = `precision highp float; out vec4 outC; uniform vec2 uPx, uLens; uniform mat3 uTurn; uniform vec3 uO, uAway, uLag; uniform float uAmt, uHead, uGas, uDust;
float tail(vec3 v, vec3 A, vec3 B, float w0, float w1) {
  float s = 0.3, sinA = 1.0; for (int k = 0; k < 6; k++) { vec3 p = uO + A * s + B * s * s, g = A + 2.0 * B * s; p -= v * dot(p, v); vec3 q = g - v * dot(g, v); float n = dot(q, q); sinA = sqrt(n / dot(g, g)); s = clamp(s - dot(p, q) / max(n, 1.0e-9), 0.0, 1.0); }
  vec3 p = uO + A * s + B * s * s; float u = dot(p, v), w = w0 + w1 * s; vec3 e = p - v * max(u, 0.0); return exp(-dot(e, e) / (w * w)) * (1.0 - s) * (1.0 - s) * w0 / w / max(sinA, 0.12) * smoothstep(-w, w, u); }
void main() { vec2 q = (gl_FragCoord.xy * uPx * 2.0 - 1.0) * uLens; vec3 v = uTurn * normalize(vec3(q, -1.0)), c;
  float t = max(0.0, dot(uO, v)), l = length(uO - v * t) / uHead; c = vec3(0.42, 0.95, 0.72) * (0.55 / (1.0 + 60.0 * l * l) + 0.16 / (1.0 + 5.0 * l * l)) * exp(-l * 0.9);
  c += vec3(0.30, 0.52, 1.0) * 0.34 * tail(v, uAway * uGas, vec3(0.0), uHead * 0.22, uGas * 0.022) + vec3(1.0, 0.86, 0.64) * 0.42 * tail(v, uAway * uDust, uLag * uDust * 0.42, uHead * 0.30, uDust * 0.11);
  c *= uAmt * 1.5; if (max(c.r, max(c.g, c.b)) < 0.002) discard; outC = vec4(pow(c, vec3(0.75)), 0.0); }`;
const DUST_V = `in vec2 aEnd; uniform mat3 uEye; uniform vec2 uLens; uniform float uRun, uLen, uAmt; uniform vec3 uWay, uSide, uTop; out float vA; out vec3 vC;
void main() { float L = 300.0, z = mod(position.z * L - uRun, L) - 40.0 + aEnd.x * uLen, r = 3.0 + 60.0 * position.y * position.y, a = position.x * 6.2831853; vec3 p = uWay * z + (uSide * cos(a) + uTop * sin(a)) * r, v = uEye * p;
  vA = uAmt * smoothstep(-40.0, 0.0, z) * (1.0 - smoothstep(150.0, 260.0, z)) * (1.0 - 0.9 * aEnd.x); vC = 0.75 + 0.25 * cos(6.2831853 * (position.x * 3.0 + vec3(0.0, 0.33, 0.67)));
  gl_Position = vec4(v.xy / uLens, 0.0, -v.z); }`;
const DUST_F = 'precision highp float; in float vA; in vec3 vC; out vec4 outC; void main() { outC = vec4(vC * vA, 0.0); }';

// a star's colour by its B-V (F. Ballesteros 2012's temperature, then a black body's own)
export function starColour(bv) {
  const T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)), t = T / 100, c = (x) => Math.min(1, Math.max(0, x / 255));
  const r = t <= 66 ? 1 : c(329.7 * Math.pow(t - 60, -0.1332)), g = t <= 66 ? c(99.47 * Math.log(t) - 161.12) : c(288.12 * Math.pow(t - 60, -0.0755)), b = t >= 66 ? 1 : t <= 19 ? 0 : c(138.52 * Math.log(t - 10) - 305.04);
  return [r ** 1.6, g ** 1.6, b ** 1.6];
}

const tone = (m) => { const k = Math.max(...m) || 1; return m.map((x) => x / k); };
export function createSky3({ renderer, lite = false } = {}) {
  const scene = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.PlaneGeometry(2, 2), gone = [quad], tex = new Map();
  scene.matrixWorldAutoUpdate = false;
  const loader = new THREE.TextureLoader(), white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; gone.push(white);
  const shared = { uPx: { value: new THREE.Vector2(1, 1) }, uLens: { value: new THREE.Vector2(1, 1) } };
  const mat = (vertexShader, fragmentShader, uniforms, more = {}) => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: { ...shared, ...uniforms }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false, ...more }); gone.push(m); return m; };
  const put = (m, order, geo = quad, Kind = THREE.Mesh) => { const o = new Kind(geo, m); o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; };
  // a picture, fetched when its world is first more than a point: nothing is read for a world nobody comes near
  function picture(url, srgb = true) {
    if (tex.has(url)) return tex.get(url);
    const e = { t: white, in: 0, ready: false }; tex.set(url, e);
    loader.load(url, (t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; renderer.initTexture?.(t); e.t = t; e.ready = true; }, undefined, () => { e.failed = true; });
    return e;
  }
  // ---- the sky behind it all, and how a black hole bends it (../sights/)
  const bow = createBow(gone);
  const CE = Math.cos(OBLIQUITY), SE = Math.sin(OBLIQUITY);
  // from these axes to the J2000 equator's (the Milky Way's picture is laid on that)
  const TO_EQ = new THREE.Matrix3().set(1, 0, 0, 0, -SE, -CE, 0, CE, -SE);
  const milk = loader.load(SOLAR + 'milkyway-cube.jpg'); milk.colorSpace = THREE.NoColorSpace; milk.flipY = false; milk.generateMipmaps = false; milk.minFilter = THREE.LinearFilter; gone.push(milk);
  const skyU = { uTurn: { value: new THREE.Matrix3() }, uMilk: { value: milk }, uK: { value: 1 }, uLight: { value: 0 }, uWay: { value: new THREE.Vector3(0, 0, -1) }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uMid: { value: new THREE.Vector4(0, 1, 0, 0) }, uSunTo: { value: new THREE.Vector3(0, 0, -1) }, uSunHue: { value: new THREE.Vector3(1, 1, 1) }, uSunR: { value: 0 }, ...bow.u };
  put(mat(QUAD, SKY, skyU, { transparent: false, blending: THREE.NoBlending }), 0);
  const eyeU = { uEye: { value: new THREE.Matrix3() }, uGain: { value: 1 }, uDpr: { value: 1 }, uLight: skyU.uLight, uWay: skyU.uWay, uOther: { value: false } };
  // every star where it is in the year of the game, our own among them: from another one the figures shift, and the Sun is a small star
  let again9 = null; const starU = { ...eyeU, ...bow.u, uFrom: { value: new THREE.Vector3() }, uHere: { value: 0 } };
  { const n = COUNT + 1, p = new Float32Array(3 * n), m = new Float32Array(n), c = new Float32Array(3 * n); m[0] = SUN_M; c.set(starColour(0.65));
    for (let i = 1; i < n; i += 1) { const s = starAt(i - 1); p.set(s.p, 3 * i); m[i] = s.M; c.set(starColour(s.bv), 3 * i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aMag', new THREE.BufferAttribute(m, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3)); gone.push(g);
    put(mat(STAR_V, POINT_F, starU), 1, g, THREE.Points); again9 = put(mat(STAR_V, POINT_F, { ...starU, uOther: { value: true } }), 1, g, THREE.Points); }          // (once more for a black hole: every star behind it is seen twice)
  // ---- the worlds that are points
  const N = 64, pp = new Float32Array(3 * N), pm = new Float32Array(N).fill(40), pc = new Float32Array(3 * N), pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aMag', new THREE.BufferAttribute(pm, 1)); pg.setAttribute('aCol', new THREE.BufferAttribute(pc, 3)); gone.push(pg);
  put(mat(POINT_V, POINT_F, { ...eyeU, ...bow.u, uGain: { value: 3 } }), 890, pg, THREE.Points);
  // ---- the Sun's glare: in the eye, so over everything but what hides the Sun
  const glareU = { uTo: { value: new THREE.Vector3() }, uAmt: { value: 0 }, uDisc: { value: 0.0047 }, uHue: { value: new THREE.Vector3(1, 1, 1) }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) } }, glare = put(mat(QUAD, GLARE_F, glareU), 900);
  // ---- the grains that pass, in the light
  const DN = lite ? 160 : 320, dp = new Float32Array(6 * DN), de = new Float32Array(4 * DN); for (let i = 0; i < DN; i += 1) { const s = [Math.random(), Math.random(), Math.random()]; dp.set([...s, ...s], 6 * i); de.set([0, 0, 1, 0], 4 * i); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aEnd', new THREE.BufferAttribute(de, 2)); gone.push(dg);
  const dustU = { uEye: eyeU.uEye, uRun: { value: 0 }, uLen: { value: 1 }, uAmt: { value: 0 }, uWay: { value: new THREE.Vector3(0, 0, 1) }, uSide: { value: new THREE.Vector3(1, 0, 0) }, uTop: { value: new THREE.Vector3(0, 1, 0) } }, dust = put(mat(DUST_V, DUST_F, dustU), 910, dg, THREE.LineSegments);
  // what others lay on this sky (../stars/gather.js, ../sights/draw.js)
  const layer = { put, mat, quad, shared, eyeU, skyU, bow, vert: POINT_V, frag: POINT_F, gone, off: (o) => scene.remove(o) }; let sights = null; const deep = createDeep({ renderer, layer, lite }), great = () => (sights ||= createSights({ renderer, layer, lite, colour: starColour }));
  // Saturn's rings, as Voyager and Cassini measured them
  let ringT = null;
  function ringTex() { if (ringT) return ringT; const S = ringStrip(); ringT = new THREE.DataTexture(S.bytes, S.n, 1, THREE.RGBAFormat); ringT.magFilter = THREE.LinearFilter; ringT.minFilter = THREE.LinearMipmapLinearFilter; ringT.generateMipmaps = true; ringT.needsUpdate = true; gone.push(ringT); return ringT; }

  const comets = new Map();
  function comet(b, o, d) {
    const r = len(b.at), T = tailOf(b, r); let C = comets.get(b.id); if (C) C.visible = false; if (T.k <= 0.001 || T.gas / d < 0.004) return;
    if (!C) { C = put(mat(QUAD, COMET_F, { uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uTurn: { value: COL }, uO: { value: new THREE.Vector3() }, uAway: { value: new THREE.Vector3() }, uLag: { value: new THREE.Vector3() }, uAmt: { value: 0 }, uHead: { value: 1 }, uGas: { value: 1 }, uDust: { value: 1 } }), 9); comets.set(b.id, C); gone.push(C.material); }
    const u = C.material.uniforms, k = 1 / T.gas, away = unit(b.at); C.visible = true;
    // the dust lags behind on the way it came: against its going round, in the plane of its path
    const n = b.pole || [0, 1, 0], lag = unit([away[1] * n[2] - away[2] * n[1], away[2] * n[0] - away[0] * n[2], away[0] * n[1] - away[1] * n[0]]);
    u.uO.value.set(o[0] * k, o[1] * k, o[2] * k); u.uAway.value.set(...away); u.uLag.value.set(...lag); u.uHead.value = T.head * k; u.uGas.value = 1; u.uDust.value = T.dust * k; u.uAmt.value = Math.min(2.2, 1.1 * T.k ** 0.35) * Math.min(1, (T.gas / d) * 30) * starK * (0.06 + 0.94 * Math.min(1, Math.max(0, d / T.head - 0.4) / 3) ** 1.5);          // (in its head one hardly sees it: it is thinner than any air)
  }

  const worlds = new Map(), faces = new Map();
  /** a made world's face has come (../stars/paint-worker.js): its colours, and its clouds and sea or the lie of its ground */
  function face(id, m) {
    const T = (a, srgb) => { const x = new THREE.DataTexture(a, m.w, m.h, THREE.RGBAFormat); x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.wrapS = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.onUpdate = () => { x.image = { data: null, width: m.w, height: m.h }; x.onUpdate = null; }; x.needsUpdate = true; renderer.initTexture?.(x); return { t: x, ready: true }; };
    for (const x of faces.get(id)?.pics || []) x.t.dispose(); const f = { pics: [T(m.rgba, true), ...(m.more ? [T(m.more, false)] : [])], w: m.w, mean: m.mean }; faces.set(id, f); const W = worlds.get(id); if (W) dress(W, f);
  }
  function dress(W, f) { W.pics = f.pics; W.mean = f.mean; W.u.uMean.value.set(...f.mean); W.u.uTexels.value = f.w; if (W.u.uGrain.value) W.u.uGrain.value = f.w / (W.u.uKind.value === 2 ? 2.5 : 9); }
  /** another star's worlds: what was made for these is let go */
  let warm = null;      // one is kept, unseen, so that the shader they share is not let go and made again
  function forget() { for (const W of worlds.values()) { if (!warm) { warm = W.mesh; warm.visible = false; continue; } scene.remove(W.mesh); W.mesh.material.dispose(); gone.splice(gone.indexOf(W.mesh.material), 1); W.own?.dispose(); W.lie?.t.dispose(); } asked.clear(); worlds.clear(); for (const f of faces.values()) for (const x of f.pics) x.t.dispose(); faces.clear(); }
  function world(b) {
    let W = worlds.get(b.id); if (W) return W;
    const L = b.look ? lookOf(b) : null, M = GLOBE_MAPS[b.id], air = L ? L.air : AIRS[b.id], sun = b.kind === 'star', u = { uBox: { value: new THREE.Vector4() }, uTurn: { value: new THREE.Matrix3() }, uO: { value: new THREE.Vector3() }, uS: { value: new THREE.Vector3(1, b.radii[0] / b.radii[1], b.radii[0] / b.radii[2]) }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uC: { value: 1 }, uPix: { value: 1e-3 }, uR: { value: b.r },
      uKind: { value: L ? L.kind : sun ? 1 : b.id === 'earth' ? 2 : b.id === 'moon' ? 3 : b.giant ? 4 : ['venus', 'titan'].includes(b.id) ? 5 : 0 }, uFar: { value: true }, uAim: { value: new THREE.Vector3() }, uMap: { value: white }, uMap2: { value: white }, uMean: { value: new THREE.Vector3(...(L ? L.mean : b.id === 'earth' ? [0.05, 0.09, 0.16] : b.id === 'moon' ? MOON_MAPS.rhoMean : M ? M.rhoMean.map((x, i) => x * (b.id === 'venus' ? [1.06, 0.98, 0.8][i] : 1)) : [1, 1, 1])) }, uMapIn: { value: 0 }, uRho: { value: b.id === 'earth' ? 1 : b.id === 'moon' ? MOON_MAPS.RHO_MAX : M ? M.RHO_MAX : 1 }, uTexels: { value: 2048 },
      uGone: { value: false }, uE: { value: 1 }, uLaw: { value: L ? L.law : b.id === 'earth' ? 1 : M && M.law === 'minnaert' ? M.k : 0 }, uGrain: { value: 0 }, uShine: { value: new THREE.Vector3() }, uShineTo: { value: new THREE.Vector3(0, 0, 1) },
      uRay: { value: new THREE.Vector3(...(air ? air.ray : [0, 0, 0])) }, uTint: { value: new THREE.Vector3(...(air ? air.tint : [1, 1, 1])) }, uDust: { value: air ? air.dust : 0 }, uH: { value: air ? air.H : 0 }, uTop: { value: air ? air.top : 0 }, uG: { value: air ? air.g : 0 }, uGlow: { value: air?.glow ?? 0.8 },
      uRing: { value: white }, uRingK: { value: 0 }, uRingIn: { value: RING.in }, uRingOut: { value: RING.out }, uRingW: { value: RING.wpScale }, uSunR: { value: 0 }, uRinged: { value: b.id === 'saturn' || !!L?.ring }, uTime: { value: 0 }, uLie: { value: 0 }, uSpots: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uWho: { value: b.plain ? 7 : L ? 0 : ['', 'venus', 'titan', 'uranus', 'neptune', 'io', 'pluto'].indexOf(b.id) }, uHue: { value: new THREE.Vector3(1, 1, 1) } };
    let own = null; if (L?.ring) { const S = ringOf(b.look); own = new THREE.DataTexture(S.bytes, S.n, 1, THREE.RGBAFormat); own.magFilter = THREE.LinearFilter; own.minFilter = THREE.LinearMipmapLinearFilter; own.generateMipmaps = true; own.needsUpdate = true; gone.push(own); u.uRing.value = own; u.uRingIn.value = L.ring[0]; u.uRingOut.value = L.ring[1]; }
    else if (u.uRinged.value) u.uRing.value = ringTex();
    // the grain begins where the map ends (a map 2,048 across holds 326 waves a radian); with no map, from the large
    if (L) u.uGrain.value = L.grain; else if (b.solid && !['venus', 'titan'].includes(b.id)) u.uGrain.value = b.id === 'earth' ? 700 : b.id === 'moon' ? 260 : M?.file ? M.w / 9 : 2.5;
    W = { b, u, own, pics: null, mesh: put(mat(WORLD, BODY, u), 10), pad: L?.ring ? L.ring[1] * 1.01 : b.id === 'saturn' ? RING.out * 1.01 : sun ? 2.3 : 1 + (air ? air.H * air.top : 0) + 0.004, mean: L ? L.mean : M ? M.rhoMean : b.id === 'moon' ? MOON_MAPS.rhoMean : [0.3, 0.34, 0.42] };
    worlds.set(b.id, W); const f = L && faces.get(b.id); if (f) dress(W, f); return W;
  }
  function pictures(W) {
    if (W.pics || W.b.look) return; const id = W.b.id, M = GLOBE_MAPS[id];
    if (id === 'earth') { W.pics = [picture(HERE + 'maps/earth.jpg'), picture(HERE + 'maps/earth-clouds.jpg', false)]; W.u.uTexels.value = 4096; }
    else if (id === 'moon') W.pics = [picture(SOLAR + MOON_MAPS.albedo.file), picture(SOLAR + MOON_MAPS.relief.file, false)];
    else if (M?.file) { W.pics = [picture(SOLAR + M.file)]; W.u.uTexels.value = M.w; } else W.pics = [];
  }
  // the Sun's spots: in pairs, on both sides of its middle and never near its poles; each pair lives some weeks and another comes
  function spots(sys, out) {
    const days = (sys.star.then || 0) / 86400000, seed = [...sys.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 5);
    for (let k = 0; k < 4; k++) {
      const turn = days / (26 + 9 * k) + k * 0.37, n = Math.floor(turn), f = turn - n, h = (q) => hash3(seed + k, n | 0, q), size = Math.sin(Math.PI * f) ** 0.6 * (0.018 + 0.034 * h(1) ** 2), la = (k & 1 ? -1 : 1) * (0.12 + 0.4 * h(2)), lo = h(3) * 6.2832;
      for (const j of [0, 1]) { const a = la - j * 0.02 * Math.sign(la), b = lo + j * (0.05 + size * 2.4), c = Math.cos(a); out[2 * k + j].set(c * Math.cos(b), c * Math.sin(b), Math.sin(a), size * (j ? 0.7 : 1)); }
    }
  }
  // the lie of a world's ground, asked for once it is a few score pixels wide; the six last looked at are kept
  let reader = null, turns = 0; const asked = new Set();
  function lie(W) {
    const id = W.b.id; if (asked.has(id) || !lies(id)) return; asked.add(id);
    try {
      if (!reader) { reader = new Worker(new URL('./relief-worker.js', import.meta.url), { type: 'module' }); reader.onerror = () => { reader?.terminate(); reader = null; }; reader.onmessage = ({ data: m }) => {
        const V = worlds.get(m.id); if (m.failed || !V) { asked.delete(V ? '' : m.id); return; }
        const x = new THREE.DataTexture(m.data, m.w, m.h, THREE.RGBAFormat); x.wrapS = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.onUpdate = () => { x.image = { data: null, width: m.w, height: m.h }; x.onUpdate = null; }; x.needsUpdate = true; renderer.initTexture?.(x);
        V.lie?.t.dispose(); V.lie = { t: x, used: ++turns, whole: m.last }; if (m.last) read.lies.push(m.id);
        const kept = [...worlds.values()].filter((q) => q.lie?.whole).sort((a, b) => a.lie.used - b.lie.used); while (kept.length > 6) { const q = kept.shift(); q.lie.t.dispose(); q.lie = null; q.u.uLie.value = 0; q.u.uMap2.value = white; asked.delete(q.b.id); }
      }; }
      const M = GLOBE_MAPS[id]; reader.postMessage({ id, url: M?.file ? SOLAR + M.file : null, w: lite ? 512 : 1024 });
    } catch { /* it is drawn without */ }
  }
  const TURN = new THREE.Matrix3(), EYE = new THREE.Matrix3(), COL = new THREE.Matrix3(), V = new THREE.Vector3(), read = { shown: [], light: 0, lies: [] };
  let gain = 1, starK = 1, used = 0;
  // is another body between the eye and this one
  const hidden = (sys, at, b, o, d) => sys.list.some((x) => { if (x === b) return false; const p = sub(x.at, at), k = dot(p, o) / d; return k > 0 && k < d && dot(p, p) - k * k < x.r * x.r; });
  /** sys: updated; at: the eye (km); camera: three's own, for its turn and its lens; k: how much in the light, way: where it goes */
  function draw(sys, at, camera, { dt = 0, light = 0, way = null, t = 0, from = null, glass = null, v = null } = {}) {          // glass: through the telescope, the body it is turned to ('' for none)
    const size = renderer.getDrawingBufferSize(new THREE.Vector2()), H = Math.tan(camera.fov * Math.PI / 360), A = camera.aspect; shared.uPx.value.set(1 / size.x, 1 / size.y); shared.uLens.value.set(H * A, H);
    const pix = 2 * H / size.y; eyeU.uDpr.value = Math.max(1, size.y / 900);
    COL.setFromMatrix4(camera.matrixWorld); EYE.copy(COL).transpose(); eyeU.uEye.value.copy(EYE); skyU.uTurn.value.copy(TO_EQ).multiply(COL);
    const S0 = sys.star, dSun = Math.max(len(sub(at, S0.at)), S0.r * 4.312), here = sys.place || [0, 0, 0], AU1 = AU * Math.sqrt(S0.L ?? 1), hue = S0.hue || [1, 1, 1], faint = 1 / (1 + (dSun / (400 * AU1)) ** 1.5);
    starU.uFrom.value.set(...(from || here.map((x, q) => x + at[q] / PC))); starU.uHere.value = sys.id === 'sol' ? 0 : indexOf(sys.id) + 1; glareU.uHue.value.set(...hue); read.shown.length = 0; pm.fill(40);
    // which are worlds and which are points; the light the eye gets used to
    // by a black hole, how the light of everything behind it is bent (../sights/bow.js)
    let bent = false; if (sys.hole) { const B = sys.by[sys.hole.id], o = sub(B.at, at), d = len(o); V.set(...o).divideScalar(d).applyMatrix3(EYE); bent = bow.aim(d / sys.hole.rs, V.toArray(), pix); } else bow.off(); again9.visible = bent;
    const rows = []; let bright = 0.02, np = 0, weigh = 0, most = 0;
    for (const b of sys.list) {
      const o = sub(b.at, at), d = len(o), rad = b.r / d, px = 2 * rad / pix, sun = b === sys.star, star = b.kind === 'star', r = sun ? 1 : len(b.at) || 1, a = star ? 0 : Math.acos(Math.max(-1, Math.min(1, dot(o, b.at) / (d * r))));   // a: the Sun, the body, the eye
      if (b.dark) { V.set(o[0], o[1], o[2]).applyMatrix3(EYE); rows.push({ b, o, d, px, a: 0, E: 0, W: null, v: [V.x, V.y, V.z] }); continue; }
      const new9 = sys.dawn ? Math.max(1e-6, sys.dawn.of(b)) : 1, E = star ? 1 : (dSun / r) ** 2 * b.sun * new9, row = { b, o, d, px, a, E, W: null }; rows.push(row);
      V.set(o[0], o[1], o[2]).applyMatrix3(EYE); row.v = [V.x, V.y, V.z]; read.shown.push(row);
      if (px > 2.2 || (sun && !(bent && sys.hole))) { row.W = world(b); if (px > 5) pictures(row.W); }
      if (star && !sun && px < 5 && np < N) { pp.set([o[0] / d, o[1] / d, o[2] / d], 3 * np); pm[np] = Math.max(-7, b.M + 5 * Math.log10(d / PC) - 5) + Math.max(0, px - 2.2) * 2.5; pc.set(starColour(b.bv), 3 * np); np += 1; }
      if (!star && px < 5 && np < N && !hidden(sys, at, b, o, d)) {
        const lit = (Math.sin(a) + (Math.PI - a) * Math.cos(a)) / Math.PI, al = Math.max(1e-6, lit * b.albedo * b.sun) * new9 * (sys.dawn?.swell(b) || 1);          // (a world the first light has not reached yet: ../stars/dawn.mjs)
        pp.set([o[0] / d, o[1] / d, o[2] / d], 3 * np); pm[np] = -26.74 - 2.5 * Math.log10((S0.L ?? 1) * al * (b.r / d) ** 2 * (AU / r) ** 2) + Math.max(0, px - 2.2) * 2.5 - (glass === null ? 0 : 11);          // (its mirror gathers what an eye cannot)
        const c = b.look ? null : BODIES[b.id]?.color ?? 0x8f8880; pc.set(c ? rgb(c) : b.look ? tone(row.W?.mean || faces.get(b.id)?.mean || lookOf(b).mean) : [1, 1, 1], 3 * np); np += 1;
      }
      if (sun && dSun > 40 * AU1 && np < N) { pp.set([o[0] / d, o[1] / d, o[2] / d], 3 * np); pm[np] = (b.M ?? SUN_M) + 5 * Math.log10(d / PC) - 5; pc.set(starColour(b.bv ?? 0.65), 3 * np); np += 1; }
      if (!star && glass === b.id) { const L = (row.W?.mean || [0.3, 0.3, 0.3]).reduce((s, x) => s + x, 0) / 3 * E; weigh += 1; bright += Math.max(0.05, (1 + Math.cos(a)) / 2) ** 0.5 * L; most = Math.max(most, Math.min(1, px / 80)); }
      else if (!star && px > 30) { const lit = (1 + Math.cos(a)) / 2, w = Math.min(1, rad * 1.5) ** 1.2 * (row.v[2] < d * 0.2 ? 1 : 0.2) * (0.06 + lit); const L = (row.W?.mean || [0.3, 0.3, 0.3]).reduce((s, x) => s + x, 0) / 3 * E; weigh += w; bright += w * L; most = Math.max(most, w); }
    }
    pg.attributes.position.needsUpdate = pg.attributes.aMag.needsUpdate = pg.attributes.aCol.needsUpdate = true;
    // the eye: what it looks at most comes out in the middle of what it can see; stars fade beside a bright world
    const s = rows.find((x) => x.b === sys.star), fall = glass === null ? deep.over(sys, at) : (deep.over(sys, at), deep.read.k = 0, deep.read), clear = fall.id ? fall.sun * (fall.k > 0 ? 1 : 1) : sys.sunSeen(at, null), inSight = s.v[2] < 0 && !sys.star.dark ? Math.max(0, -s.v[2] / s.d) ** 6 : 0;
    const wantGain = weigh > 0.004 ? (glass ? 0.5 : 0.62) / Math.pow(Math.max(glass ? 1e-5 : 0.05, bright / weigh), glass ? 0.96 : 0.72) : 1.7, wantStar = (1 - 0.72 * Math.min(1, most * 2.2)) * (1 - (bent ? 0 : 0.45) * inSight * clear * faint), k = dt > 0 ? 1 - Math.exp(-2.5 * dt) : 1;
    if (!used) { gain = wantGain; starK = wantStar; used = 1; } const wide = sys.dawn?.dark || 0; gain += (wantGain * (1 + 5 * wide) - gain) * k; starK += (wantStar * (1 + 1.2 * wide) - starK) * k;
    eyeU.uGain.value = 3.0 * starK * (glass === null ? 1 : 100); skyU.uK.value = 0.11 * starK; skyU.uLight.value = light;
    if (way) { V.set(...way).applyMatrix3(EYE); skyU.uWay.value.copy(V).normalize(); dustU.uWay.value.set(...way); const side = unit([way[2] || 1e-6, 0, -way[0]]); dustU.uSide.value.set(...side); dustU.uTop.value.set(way[1] * side[2] - way[2] * side[1], way[2] * side[0] - way[0] * side[2], way[0] * side[1] - way[1] * side[0]); }
    dustU.uRun.value = (dustU.uRun.value + dt * (20 + 260 * light)) % 3000; dustU.uLen.value = 2 + 26 * light; dustU.uAmt.value = 0.42 * light; dust.visible = light > 0.01;
    for (const W of worlds.values()) W.mesh.visible = false; for (const C of comets.values()) C.visible = false; for (const x of rows) if (x.b.comet) comet(x.b, x.o, x.d);
    rows.sort((x, y) => y.d - x.d);
    rows.forEach((row, i) => {
      const { b, o, d, W } = row; if (!W || (bent && b === sys.star)) return; const u = W.u; if (fall.id === b.id) { u.uGone.value = fall.k > 0.995; if (fall.k > 0.995 && !u.uRinged.value) return; } else u.uGone.value = false;
      const reach = b.r * W.pad / d; let box = [0, 0, 1, 1];
      if (reach < 0.7) { if (row.v[2] > d * reach) return; const z = -row.v[2]; if (z > d * 0.15) { const sx = row.v[0] / z / (H * A), sy = row.v[1] / z / H, c = z / d, g = reach / Math.sqrt(1 - reach * reach) / (c * c) * 1.06 + 3 * pix; box = [sx, sy, g / (H * A), g / H]; if (Math.abs(sx) - box[2] > 1 || Math.abs(sy) - box[3] > 1) return; } }
      W.mesh.visible = true; W.mesh.renderOrder = 10 + i; u.uBox.value.set(...box); u.uAim.value.set(-row.v[0] / row.v[2], -row.v[1] / row.v[2], box[2] < 1 && d > 300 * b.r ? d / b.radii[0] : 0);
      const F = sys.turn(b); TURN.set(F[0], F[1], F[2], F[3], F[4], F[5], F[6], F[7], F[8]); u.uTurn.value.copy(TURN).multiply(COL);
      const e = [0, 1, 2].map((q) => -(F[3 * q] * o[0] + F[3 * q + 1] * o[1] + F[3 * q + 2] * o[2]) / b.radii[q]); u.uO.value.set(...e); u.uC.value = e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - 1; u.uFar.value = d > 12 * b.r; u.uPix.value = pix; u.uTime.value = t % 10000;
      const share = Math.min(1, Math.max(0, (row.px - 2.2) / 2.6));
      u.uHue.value.set(...(b.kind === 'star' ? b.hue || hue : hue.map((x) => 0.45 + 0.55 * x))); if (b.kind === 'star') { u.uE.value = (glass === null ? b.plain ? 0.86 : 1.2 : 0.55) * (b === sys.star ? 1 : share); if (!b.plain) spots(sys, u.uSpots.value); else if (b.heat) { const r = len(b.at); u.uShine.value.set(b.heat[0], 0, b.heat[1]); u.uSun.value.set(...[0, 1, 2].map((q) => -(F[3 * q] * b.at[0] + F[3 * q + 1] * b.at[1] + F[3 * q + 2] * b.at[2]) / r)); } } else {
        const r = len(b.at), S = [0, 1, 2].map((q) => -(F[3 * q] * b.at[0] + F[3 * q + 1] * b.at[1] + F[3 * q + 2] * b.at[2]) / r); u.uSun.value.set(...S); u.uSunR.value = sys.star.r / r;
        const deg = row.a * 180 / Math.PI, ph = !b.look && GLOBE_MAPS[b.id] ? Math.sqrt(Math.max(0.05, phi(b.id, deg))) : 1; u.uE.value = row.E * gain * ph * share;
        if (u.uRinged.value) u.uRingK.value = ringKappa(deg);
        // a moon's night is lit by its planet's day, and a planet's a little by nothing
        const p = sys.by[b.parent]; if (p && p !== sys.star) { const c = sub(p.at, b.at), pd = len(c), pl = (1 - dot(unit(c), unit(b.at).map((x) => -x))) / 2, m = world(p).mean, f = (sys.dawn ? sys.dawn.of(p) : 1) * 0.67 * (p.r / pd) ** 2 * pl * 3; u.uShine.value.set(m[0] * f, m[1] * f, m[2] * f); u.uShineTo.value.set(...[0, 1, 2].map((q) => (F[3 * q] * c[0] + F[3 * q + 1] * c[1] + F[3 * q + 2] * c[2]) / pd)); }
      }
      if (W.pics && !W.b.look && row.px > 60) lie(W); if (W.pics?.length ? W.pics.every((x) => x.ready) : W.lie) { if (W.pics[0]) u.uMap.value = W.pics[0].t; if (W.pics[1]) u.uMap2.value = W.pics[1].t; if (W.lie) { u.uMap2.value = W.lie.t; W.lie.used = ++turns; u.uLie.value = Math.min(1, u.uLie.value + (dt > 0 ? dt / 0.8 : 1)); } if (W.pics.length) u.uMapIn.value = Math.min(1, u.uMapIn.value + (dt > 0 ? dt / 0.6 : 1)); }
    });
    if (fall.k > 0) { const W = worlds.get(fall.id) || world(fall.body); pictures(W); if (W.pics?.length && W.pics.every((x) => x.ready)) { W.u.uMap.value = W.pics[0].t; W.u.uMapIn.value = Math.max(W.u.uMapIn.value, 0.01); } deep.frame(sys, { COL, pix, dt, world: W, v }); }
    glareU.uAmt.value = clear * faint * (fall.k > 0 ? 1 + (fall.through - 1) * fall.k : 1) * 1.05 * Math.min(1, 0.35 + 0.65 * Math.pow(AU1 / dSun, 0.35)); glareU.uTo.value.set(s.v[0] / s.d, s.v[1] / s.d, s.v[2] / s.d); glareU.uDisc.value = sys.star.r / dSun; glare.visible = glass === null && !bent && !sys.star.dark && clear * faint > 0.001 && s.v[2] < s.d * 0.3;
    read.deep = fall; read.light = clear * faint; read.gain = gain; read.rows = rows;
    if (sights || sys.sight) great().frame(sys, at, { bent, light, dt, COL, EYE, pix, t, stars: starK, glass, place: from || here.map((x, q) => x + at[q] / PC) });
    renderer.autoClear = false; renderer.clear(); renderer.render(scene, cam);
    return read;
  }
  function dispose() { sights?.dispose(); deep.dispose(); reader?.terminate(); reader = null; for (const W of worlds.values()) W.lie?.t.dispose(); forget(); for (const e of tex.values()) if (e.t !== white) e.t.dispose(); tex.clear(); for (const g of gone) g.dispose(); worlds.clear(); renderer.autoClear = true; }
  return { draw, dispose, read, face, forget, layer, ready: (s) => (s?.sight ? great().ready(s) : () => 1) };
}
