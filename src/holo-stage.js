// THE STAGE: what holo.mjs writes, worked out for every mote on the graphics card.
//
// The body's own shader is five thousand lines and must never be rebuilt while a
// person watches. So a composition does not go into it. It becomes a small
// program of its own, built while the message loads, that draws no picture: each
// frame it writes where every mote should be, and what colour, into a texture one
// texel a mote, and the body reads that (body.js, GUIDED). It is still the same
// body, with its glow and its trail: it goes over to the message, and comes back.
//
//   a hologram   places in the room, a whole film on one clock that can be
//                stopped and scrubbed, since nothing in it depends on the frame before
//   a movement   a push on whatever the body is wearing: no form to go back to,
//                because it never left it
import * as THREE from 'three';
import { HOLO_MAX_SCENES, SEAT, eyeAt, LIB, ROAD_LIB, ROAD_N, SONG_LIB, WHERE, holoGlsl, isSo, goes, livingGlsl, moteAt, movesGlsl, lasts, whereAt } from './holo.mjs';
import { ACROSS, codeOf, codeOfMove, pictureOf, readerGlsl } from './holo-code.mjs';
import { PLAIN, STAGE, WIDE, inked, standFor, standIn, workOut } from './holo-work.mjs';
export { STAGE, standFor };
import { beatIn, levelsIn, tuneIn } from './holo-sound.mjs';
import { BANDS as SONG_BANDS, ROWS as SONG_ROWS, createSong } from './song.mjs';
import { createDrawing, createHum } from './drawn.mjs';
import { createHoloGuard } from './holo-guard.js';
import { FACE_POINTS, motesOnFace, onStage } from './meet.mjs';

const SLOTS = 3;                   // movements at once: a laugh can start inside a gasp
// FOR SOMEBODY WHO ASKED THEIR DEVICE FOR LESS MOTION (25 December 2026) a performance is a book of pictures. Only its eye was held
// before, and 24,000 motes went on flying. Now each scene is seen as it is at one moment of itself, or at two or three if it is
// long, all but still, and one picture becomes the next as in a dissolve: every mote goes out where it is and comes on where it
// is to be, and nothing crosses the picture. The music, the words and the light on it are as they were.
const PICTURE_S = 6.5, DISSOLVE_S = 2.4, CREEP = 0.05;      // about how long each is looked at · and how fast time goes in one
/** Which picture of a scene is seen t seconds into it, and which moment of the scene that is. → { i, t, into } */
export function pictureAt(seconds, t) {
  const n = Math.max(1, Math.round(seconds / PICTURE_S)), each = seconds / n, i = Math.max(0, Math.min(n - 1, Math.floor(t / each))), into = t - i * each;
  return { i, into, mid: (i + 0.62) * each, t: (i + 0.62) * each + CREEP * Math.min(each, into) };
}
export const LEAVE_S = 1.8;        // how long the body takes to go over, and to come back

export const guideUniforms = () => ({ uGuide: { value: 0 }, uGuideStill: { value: 0 }, uGuideMode: { value: 0 }, uGuideP: { value: null }, uGuideC: { value: null }, uGuideE: { value: null } });

const HEAD = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uBody;             // where the body itself is, rig-local
uniform mat3 uIn, uOut;              // from the rig's turning into the stage, and back
uniform float uCount; uniform vec2 uTo;
out vec4 vP, vC, vE;
ivec2 texel(){ return ivec2(gl_VertexID % ${WIDE}, gl_VertexID / ${WIDE}); }
`;
const PLACE = /* glsl */`gl_PointSize = 1.0; gl_Position = vec4((vec2(texel()) + 0.5) / uTo * 2.0 - 1.0, 0.0, 1.0);`;
const FRAG = /* glsl */`
precision highp float;
layout(location = 0) out highp vec4 oP; layout(location = 1) out highp vec4 oC; layout(location = 2) out highp vec4 oE;
in vec4 vP, vC, vE;
void main(){ oP = vP; oC = vC; oE = vE; }`;
const RANDOMS = 'vec3 uR = vec3(hHash(uint(gl_VertexID + 11)), hHash(uint(gl_VertexID + 70001)), hHash(uint(gl_VertexID + 140009))); float uI = float(gl_VertexID) / (uCount - 1.0);';

const NOTHING = [0, 0, 0, 0], pick = (names) => names.map((n) => [n, WHERE[n]]);
// what each kind of program can read; the words are holo.mjs's own
const FILM_READS = pick(['beat', 'voice', 'them', 'near', 'nx', 'ny', 'nz', 'loud', 'low', 'high', 'hit', 'ox', 'oy', 'oz', 'tune', 'drawn']), LIFE_READS = pick(['voice', 'them', 'thinking', 'near', 'nx', 'ny', 'quiet', 'face', 'smile', 'close', 'facex', 'facey', 'mood', 'hour', 'back']);
/** own: its scenes as words of its own (what needs more than the reader has, holo-code.mjs); otherwise it is the same program for every film. */
const filmVert = (own, holo, moves, from) => HEAD + /* glsl */`
uniform sampler2D uStandP, uStandC; uniform float uPlain;      // uPlain: what was given no colour keeps the body's own (quiet-life.mjs)
uniform float uRows, uDur[${HOLO_MAX_SCENES}], uFit[${HOLO_MAX_SCENES}], uStill[${HOLO_MAX_SCENES}], uGrain[${HOLO_MAX_SCENES}], uSparse[${HOLO_MAX_SCENES}], uMeter[${HOLO_MAX_SCENES}];
uniform int uStand[${HOLO_MAX_SCENES}];
uniform int uK, uWas; uniform float uT, uWasT, uGo, uLife, uDaylight; uniform vec2 uBeat, uTune; uniform vec4 uSense; uniform vec3 uWhere, uOther; uniform mat3 uEyeQ[2]; uniform vec4 uEye[2]; uniform float uSeat, uCalm, uScore; uniform vec3 uHeard; uniform mat3 uHand; uniform vec2 uSwarm;     // what it hears itself play, in this scene and in the one it is leaving
${own ? holoGlsl(holo, moves, from) : readerGlsl(LIB + SONG_LIB + ROAD_LIB, FILM_READS, true) + `
uniform int uCodeAt[${HOLO_MAX_SCENES}];
#define hScene(k, t, s, dur, uI, uR, B, P, C, H, E, K) hDo(uCodeAt[k], t, s, dur, uI, uR, B, P, C, H, E, K)`}
void mote(int j, int k, float t, vec3 uR, float uI, out vec4 p, out vec4 c, out vec4 e){
  ivec2 at = texel(); vec4 B, tint; int n = uStand[k];
  if (n < 0) { B = vec4(uIn * texelFetch(uBody, at, 0).xyz / ${STAGE.toFixed(6)}, 0.0); tint = vec4(0.86, 0.9, 1.0, 0.0); }
  else { at.y += n * int(uRows); B = texelFetch(uStandP, at, 0); tint = texelFetch(uStandC, at, 0); }
  vec3 P = B.xyz, C = tint.rgb, E = vec3(1.0); vec2 H = vec2(-9.0, 0.85); float K = n < 0 || (uPlain > 0.5 && distance(tint.rgb, vec3(0.86, 0.9, 1.0)) < 0.01) ? 0.0 : 1.0, fine = n < 0 ? 1.0 : tint.a, dur = uDur[k], s = clamp(t / dur, 0.0, 1.0);
  hScene(k, t, s, dur, uI, uR, B, P, C, H, E, K);
  if (H.x > -5.0) C = hWheel(H);
  if (!(dot(P, P) < 1e6)) P = B.xyz;
  if (!(E.x + E.y + E.z < 1e6)) E = vec3(1.0);
  if (uStill[k] > 0.5) { E = vec3(1.0); C = tint.rgb; }
  // nothing alive is ever quite still
  P += 0.05 * fine * fine * sin(vec3(1.3, 1.1, 0.9) * uLife + uR * 6.2831853);
  float far;
  if (uEye[j].w > 0.5) {
    // looked at from somewhere of its own (holo.mjs eyeAt): the stage is turned and carried until that place is where they
    // sit, so near is near and far is far. What is behind them is not there, and what comes past their face does not fill it.
    vec3 v = uEyeQ[j] * (P - uEye[j].xyz); float away = -v.z, near = clamp(away / uSeat, 0.0, 1.0);
    P = v + vec3(0.0, 0.0, uSeat); E.z *= smoothstep(0.5, 2.0, away); E.y *= mix(sqrt(near), 1.0, 0.55); E.x *= 1.0 + 0.9 * (1.0 - near) * clamp((uGrain[k] - 0.42) / 0.6, 0.0, 1.0) + 0.45 * uSparse[k]; E.x *= mix(uMeter[k], max(uMeter[k], 0.7), uDaylight);     // fewer to a picture, so each shines more
    far = length(P); if (away < 0.5 || far > 400.0) { E.z = 0.0; P = vec3(0.0, 0.0, uSeat - 0.5); }
  } else { P *= uFit[k]; far = length(P); if (far > 22.0) P *= 22.0 / far; }
  p = vec4(P, clamp(E.y, 0.0, 4.0) * uGrain[k] * fine);
  c = vec4(clamp(C, 0.0, 1.0), K); e = vec4(clamp(E.x, 0.0, 2.5), clamp(E.z, 0.0, 1.0), 0.0, 0.0);
}
void main(){
  ${RANDOMS}
  // the scene that is on, and the one it comes from: once through the same words for each, since a card takes as long
  // to make a program ready as the program is long, and said twice it was twice as long
  vec4 p, c, e, q, d, f; int turns = uWas >= 0 ? 2 : 1;
  for (int j = 0; j < turns; j++) {
    vec4 a, b, g; gEye = j; gBeat = j == 0 ? uBeat.x : uBeat.y; gTune = j == 0 ? uTune.x : uTune.y; mote(j, j == 0 ? uK : uWas, j == 0 ? uT : uWasT, uR, uI, a, b, g);
    if (j == 0) { p = a; c = b; e = g; } else { q = a; d = b; f = g; }
  }
  if (uWas >= 0 && uCalm > 0.5) {      // a dissolve (pictureAt): nothing travels
    float g = clamp(uGo * 1.6 - uR.x * 0.6, 0.0, 1.0), l = abs(2.0 * g - 1.0); if (g < 0.5) { p = q; c = d; e = f; } e.y *= l * l * (3.0 - 2.0 * l);
  } else if (uWas >= 0) {
    // one scene becomes the next: both go on moving, and each mote crosses in its own time, a wave over the body
    float a = float(uK) * 2.399963, y = sin(float(uK) * 1.7) * 0.7; vec3 from = vec3(cos(a) * sqrt(1.0 - y * y), y, sin(a) * sqrt(1.0 - y * y));
    float late = 0.5 - 0.5 * dot(q.xyz, from) / max(length(q.xyz), 1e-3), g = clamp((uGo * 1.55 - (late * 0.8 + uR.x * 0.2) * 0.55), 0.0, 1.0);
    g = g * g * g * (g * (g * 6.0 - 15.0) + 10.0);
    vec3 go = p.xyz - q.xyz, side = cross(go, from);
    p = mix(q, p, g); p.xyz += side * (0.8 * g * (1.0 - g)); c = mix(d, c, g); e = mix(f, e, g);
  }
  // they have just spoken: a ring of light goes out over whatever this is, before there is an answer (hear, below)
  if (uHeard.x < 2.4) {
    float deep = max(1.0, uSeat - p.z) / uSeat; vec2 m = p.xy / deep; float d = length(m) - uHeard.x * 10.0, b = exp(-d * d * 0.22) * uHeard.y * (1.0 - uHeard.x / 2.4);
    p.xy += m / max(length(m), 0.3) * b * uHeard.z * deep; p.w *= 1.0 + 0.5 * b; e.x = min(2.5, e.x + 0.9 * b);
  }
  // and music: it goes out from the middle of the picture as it is heard, the low notes in what is low and the high in what is high.
  // Whatever the scene is, it moves to it; what the scene itself does with it is on top of this
  if (uSongOn > 0.0) {
    float deep = max(1.0, uSeat - p.z) / uSeat; vec2 m = p.xy / deep; float v = hSong(0.5 + m.y / 18.0 + 0.16 * (uR.y - 0.5), length(m) / 14.0) * uSongOn;
    p.xy += (1.0 - uCalm) * (m / max(length(m), 2.0) * 0.55 * v + vec2(0.0, 0.5 * uMusic.y * uSongOn)) * deep; p.w *= 1.0 + 0.45 * v; e.x = min(2.5, e.x * (1.0 + 0.55 * v));
  }
  // Its own music, written over the picture in light by one mote in six (holo-told.mjs): now is in the middle, and every note goes
  // out from there to both sides, as long as it is held, as high as it sounds, and red to violet from low to high. For somebody
  // who asked for less motion nothing goes anywhere: each pitch has its own place, and lights up there.
  if (uScore > 0.0 && uR.z < 0.16) {
    // every one of them is on a note that sounded then, the louder the more
    float ago = uCalm > 0.5 ? 0.0 : 3.0 * uR.y, sum = 0.0, want = 0.0, v = 0.0, f = 0.0, got = 0.0;
    for (int b = 0; b < 16; b++) { float n = hSong(float(b) / 15.0, ago); sum += n * n; }
    want = uR.x * sum; for (int b = 0; b < 16; b++) { float n = hSong(float(b) / 15.0, ago); got += n * n; if (got >= want) { v = n; f = float(b) / 15.0; break; } }
    float wide = fract(uR.x * 611.0 + uR.y * 37.0) - 0.5, far = uSeat / 27.0, side = fract(uR.z * 97.0) < 0.5 ? -1.0 : 1.0, l = abs(2.0 * uScore - 1.0);
    if (uScore > 0.5) {
      p = vec4(uCalm > 0.5 ? vec3((f - 0.5) * 13.0, 7.8, 0.0) + 1.25 * sqrt(uR.y) * vec3(cos(wide * 6.2831853), sin(wide * 6.2831853), 0.0) : vec3(side * ago * 4.6, 5.4 + 5.0 * f + 0.55 * v * wide, 0.0), 1.5); p.xyz *= far;
      c = vec4(hWheel(vec2(0.02 + 0.72 * f, 0.62)), 1.0); e = vec4(0.6 + 1.2 * v, smoothstep(0.06, 0.3, v) * (1.0 - 0.75 * ago / 3.0), 0.0, 0.0);
    }
    e.y *= l; if (uCalm > 0.5 && uScore > 0.5) { e.x *= 0.75; e.y *= fract(uR.z * 311.0) < 0.4 ? 1.0 - 0.7 * uR.y : 0.0; }
  }
  // A line drawn in the air (drawn.mjs): up to three motes in ten leave whatever they are and fly to it while it is being drawn, and
  // stream along it. For less motion they go out, and come on in the line.
  float mine = fract(uR.y * 173.0 + uR.z * 31.0);
  if (uSwarm.x > 0.0 && mine < uSwarm.y && !(uScore > 0.0 && uR.z < 0.16)) {
    float g = clamp(uSwarm.x * 1.6 - 0.6 * uR.x, 0.0, 1.0) * clamp((uSwarm.y - mine) / 0.03, 0.0, 1.0), u = fract(uR.x * 617.0 + uR.z * 41.0 + (1.0 - uCalm) * uLife * 0.03), a = fract(uR.y * 911.0) * 6.2831853; g = g * g * (3.0 - 2.0 * g);
    vec3 to = uHand * vec3(hDrawn(u) + 0.3 * uR.z * vec2(cos(a), sin(a)), 0.25 * sin(uLife * 1.7 + a)); vec4 light = vec4(hWheel(vec2(0.52 + 0.4 * u, 0.55)), 1.0), shine = vec4(0.8 + 0.5 * sin(uLife * 1.3 + 40.0 * uR.y), smoothstep(0.0, 0.015, u) * smoothstep(1.0, 0.985, u), 0.0, 0.0);
    if (uCalm > 0.5) { if (g > 0.5) { p = vec4(to, 1.2); c = light; e = shine; } e.y *= abs(2.0 * g - 1.0); }
    else { vec3 way = to - p.xyz; p.xyz += way * g + vec3(-way.y, way.x, 0.35 * length(way)) * 0.5 * g * (1.0 - g); p.w = mix(p.w, 1.2, g); c = mix(c, light, g); e = mix(e, shine, g); }
  }
  vP = vec4(uOut * p.xyz * ${STAGE.toFixed(6)}, p.w); vC = c; vE = e;
  ${PLACE}
}`;

const moveVert = (own, moves, names) => HEAD + /* glsl */`
uniform int uMk[${SLOTS}]; uniform float uMt[${SLOTS}];
uniform float uUnder; uniform sampler2D uUnderP, uUnderC, uUnderE;     // how it was living as this began (livingVert)
${own ? movesGlsl(moves, names) : readerGlsl(LIB, []) + '\nuniform int uCodeAt[40];\n#define hMove(k, t, uI, uR, part, P, C, H, E, K) hDo(uCodeAt[k], t, 0.0, 1.0, uI, uR, vec4(P, part), P, C, H, E, K)'}
void main(){
  ${RANDOMS}
  vec3 at = uIn * texelFetch(uBody, texel(), 0).xyz / ${STAGE.toFixed(6)};
  vec3 P = at, C = vec3(0.86, 0.9, 1.0), E = vec3(1.0); vec2 H = vec2(-9.0, 0.85); float K = 0.0;
  if (uUnder > 0.5) {
    vec4 p = texelFetch(uUnderP, texel(), 0), c = texelFetch(uUnderC, texel(), 0), e = texelFetch(uUnderE, texel(), 0);
    P += uIn * p.xyz / ${STAGE.toFixed(6)}; C = c.rgb; K = c.a; E = vec3(e.x, p.w, e.y);
  }
  for (int j = 0; j < ${SLOTS}; j++) if (uMk[j] >= 0) hMove(uMk[j], uMt[j], uI, uR, 0.0, P, C, H, E, K);
  if (H.x > -5.0) C = hWheel(H);
  if (!(dot(P, P) < 1e6)) P = at;
  float far = length(P); if (far > 16.0) P *= 16.0 / far;
  vP = vec4(uOut * (P - at) * ${STAGE.toFixed(6)}, clamp(E.y, 0.0, 4.0));
  vC = vec4(clamp(C, 0.0, 1.0), clamp(K, 0.0, 1.0)); vE = vec4(clamp(E.x, 0.0, 2.5), clamp(E.z, 0.0, 1.0), 0.0, 0.0);
  ${PLACE}
}`;

// The mirror (meet.mjs): a mote between three points of a face, wherever they are now. Lit as a relief from above and
// a little to one side, in the body's own colours: a likeness in light, with nothing of the camera's picture in it.
const mirrorVert = HEAD + /* glsl */`
uniform sampler2D uSeat, uFacePts; uniform float uT, uWarm, uSmall;     // uSmall: 1 on a phone's narrow glass, where a mote is fainter
vec3 fp(float i){ return texelFetch(uFacePts, ivec2(int(i + 0.5), 0), 0).xyz; }
float hHash(uint n){ n = (n ^ 61u) ^ (n >> 16u); n *= 9u; n = n ^ (n >> 4u); n *= 0x27d4eb2du; n = n ^ (n >> 15u); return float(n & 0xffffffu) / 16777216.0; }
void main(){
  ${RANDOMS}
  vec4 seat = texelFetch(uSeat, texel(), 0); vec3 P; float glow, size = 0.8;
  if (seat.w > 1.5) {
    float a = uR.x * 6.2831853 + uT * (0.05 + 0.06 * uR.z), h = uR.y * 2.0 - 1.0;
    P = vec3(cos(a) * sqrt(1.0 - h * h) * 6.6, h * 7.6, sin(a) * sqrt(1.0 - h * h) * 5.0 - 2.5) * (1.0 + 0.12 * uR.z); glow = 0.45; size = 0.7;
  } else {
    vec3 A = fp(seat.x), B = fp(seat.y), D = fp(seat.z); float u = uR.x, v = uR.y; if (u + v > 1.0) { u = 1.0 - u; v = 1.0 - v; }
    P = A + (B - A) * u + (D - A) * v;
    vec3 n = cross(B - A, D - A); n = normalize(n + vec3(0.0, 0.0, 1e-6)); if (n.z < 0.0) n = -n;
    float lit = max(0.0, dot(n, normalize(vec3(-0.45, 0.62, 0.64))));
    glow = 0.3 + 1.6 * lit * lit; glow = min(glow, 1.25); P += 0.03 * sin(uT * vec3(1.3, 1.1, 0.9) + uR * 6.2831853);
    if (seat.w > 0.5) { glow = 1.5; size = 0.6; P.z += 0.05; }
  }
  vP = vec4(uOut * P * ${STAGE.toFixed(6)}, size * (1.0 + 0.45 * uSmall)); vC = vec4(1.0, 0.68, 0.36, 0.55 * uWarm); vE = vec4(min(glow * (1.0 + 0.9 * uSmall), 2.2), 1.0, 0.0, 0.0);
  ${PLACE}
}`;

// How it lives: the last way and the new one, both going on while the one becomes the other.
const livingVert = (own, was, now) => HEAD + /* glsl */`
uniform float uAge, uAgeWas, uGo, uMuch;
${own ? livingGlsl(was, now) : 'uniform vec4 uSense; uniform vec3 uWhere, uFace, uSelf; uniform vec2 uFaceAt;\n' + readerGlsl(LIB, LIFE_READS) + `
uniform int uCodeAt[2];
#define lvNow(t, s, dur, uI, uR, B, P, C, H, E, K) hDo(uCodeAt[1], t, s, dur, uI, uR, B, P, C, H, E, K)
#define lvWas(t, s, dur, uI, uR, B, P, C, H, E, K) hDo(uCodeAt[0], t, s, dur, uI, uR, B, P, C, H, E, K)`}
void main(){
  ${RANDOMS}
  vec4 B = vec4(uIn * texelFetch(uBody, texel(), 0).xyz / ${STAGE.toFixed(6)}, 0.0);
  float s = 0.0, dur = 1e4;
  vec3 P = B.xyz, C = vec3(0.86, 0.9, 1.0), E = vec3(1.0); vec2 H = vec2(-9.0, 0.85); float K = 0.0;
  lvNow(uAge, s, dur, uI, uR, B, P, C, H, E, K);
  if (H.x > -5.0) C = hWheel(H);
  if (!(dot(P, P) < 1e6)) P = B.xyz; if (!(E.x + E.y + E.z < 1e6)) E = vec3(1.0);
  if (uGo < 1.0) {
    vec3 p = B.xyz, c = vec3(0.86, 0.9, 1.0), e = vec3(1.0); vec2 h = vec2(-9.0, 0.85); float k = 0.0;
    lvWas(uAgeWas, s, dur, uI, uR, B, p, c, h, e, k);
    if (h.x > -5.0) c = hWheel(h);
    if (!(dot(p, p) < 1e6)) p = B.xyz; if (!(e.x + e.y + e.z < 1e6)) e = vec3(1.0);
    float g = uGo * uGo * uGo * (uGo * (uGo * 6.0 - 15.0) + 10.0);
    P = mix(p, P, g); C = mix(k > 0.0 ? c : C, K > 0.0 ? C : c, g); E = mix(e, E, g); K = mix(k, K, g);
  }
  // it is always there to be seen, and stays about where its body is
  vec3 go = P - B.xyz; float far = length(go); if (far > 6.0) go *= 6.0 / far;
  E = clamp(E, vec3(0.35, 0.4, 0.35), vec3(2.0, 2.2, 1.0));
  vP = vec4(uOut * go * ${STAGE.toFixed(6)} * uMuch, mix(1.0, E.y, uMuch));
  vC = vec4(clamp(C, 0.0, 1.0), clamp(K, 0.0, 1.0) * uMuch); vE = vec4(mix(1.0, E.x, uMuch), mix(1.0, E.z, uMuch), 0.0, 0.0);
  ${PLACE}
}`;

const breathe = () => new Promise((r) => { setTimeout(r, 0); });
const nextFrame = () => new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); });

/** uniforms: the body's, whose guide this fills. where(): the body's own places as a texture (carry.js).
 *  build(scene, target): the programs, compiled without holding a frame. */
export function createHoloStage({ renderer, count, uniforms, where, build, rig, letters, able, senses = () => null, hears = () => null, seat = () => SEAT * STAGE, held = () => false, floor = () => null, beside = null }) {
  const rows = Math.ceil(count / WIDE), cam = new THREE.Camera(), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));   // the count alone: gl_VertexID names the mote
  let target = null;
  const into = () => (target ||= new THREE.WebGLMultipleRenderTargets(WIDE, rows, 3, { type: THREE.HalfFloatType, format: THREE.RGBAFormat,
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }));
  const shared = { uBody: { value: null }, uPlain: { value: 0 }, uIn: { value: new THREE.Matrix3() }, uOut: { value: new THREE.Matrix3() }, uCount: { value: count }, uTo: { value: new THREE.Vector2(WIDE, rows) }, uHeard: { value: new THREE.Vector3(9, 0, 0) },
    uSong: { value: null }, uSongAt: { value: 0 }, uSongOn: { value: 0 }, uMusic: { value: new THREE.Vector4() }, uOther: { value: new THREE.Vector3() }, uCalm: { value: 0 }, uScore: { value: 0 },
    uRoad: { value: null }, uDrawn: { value: 0 }, uGlass: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, uHand: { value: new THREE.Matrix3() }, uSwarm: { value: new THREE.Vector2() } };
  // what they draw in the air, by hand or by humming (drawn.mjs): on a flow, while it is performed or seen again
  const line = createDrawing(), hum = createHum(), road = shared.uRoad.value = new THREE.DataTexture(line.data, ROAD_N, 1, THREE.RGBAFormat, THREE.FloatType); road.minFilter = road.magFilter = THREE.NearestFilter; road.needsUpdate = true;
  let penAt = null, calmly = {}; const g4 = new THREE.Matrix4();
  function trace(dt) {
    const flows = !!film?.holo.flows && !leaving; line.pen(flows ? penAt : null);
    if (flows && !film.holo.again) { const tune = hum.feed(hears()?.wave || null, dt); if (tune) line.sing(tune); } else hum.feed(null, dt);
    if (!line.is && !line.road && !line.swarm) { shared.uDrawn.value = 0; shared.uSwarm.value.set(0, 0); return; }
    line.step(dt); road.needsUpdate = true; const e = (v) => v * v * (3 - 2 * v); shared.uDrawn.value = e(line.road); shared.uSwarm.value.set(line.swarm, 0.3 * Math.min(1, Math.max(0.12, line.long / 14)));
  }
  // what it moves to, while a flow is on (song.mjs)
  let song = null, tune = null, seenMusic = false; const levels = new Float32Array(SONG_BANDS);      // seenMusic: its own music is in the picture, for somebody who does not hear it (holo-told.mjs)
  function listen(dt) {
    shared.uScore.value = Math.max(0, Math.min(1, shared.uScore.value + (seenMusic && song?.on > 0.05 && !hears()?.spec ? dt : -dt)));
    const own = seenMusic && !!film, now = own && whereAt(film.holo, T);
    if (film?.holo.again && !own) { shared.uSongOn.value = 0; shared.uMusic.value.set(0, 0, 0, 0); if (song) return; }      // seen again (holo-again.js): nothing that is heard now is in it, nor what was heard then
    if (!song) { song = createSong(); tune = new THREE.DataTexture(song.past, SONG_BANDS, SONG_ROWS, THREE.RedFormat, THREE.UnsignedByteType); tune.minFilter = tune.magFilter = THREE.LinearFilter; tune.wrapT = THREE.RepeatWrapping; tune.unpackAlignment = 1; shared.uSong.value = tune; }
    const s = film?.holo.again || !film?.holo.flows ? null : hears(), mine = own && !s?.spec && playing && !leaving; song.feed(s?.spec || null, s?.hz || 1, dt, mine ? levelsIn(film.holo, now.k, now.t + (lag.k === now.k ? lag.s : 0), T + slack, levels) : null);
    if (song.on || shared.uSongOn.value) tune.needsUpdate = true;
    shared.uSongAt.value = song.at; shared.uSongOn.value = own ? song.on : held() || !film?.holo.flows ? 0 : song.on; shared.uMusic.value.set(song.loud, song.low, song.high, song.hit);
  }
  function program(vertexShader, own) {
    const mat = new THREE.ShaderMaterial({ uniforms: { ...shared, ...own }, vertexShader, fragmentShader: FRAG, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const pts = new THREE.Points(geo, mat), scene = new THREE.Scene(); pts.frustumCulled = false; scene.add(pts);
    return { scene, mat, u: own, free() { mat.dispose(); own.uCode?.value.dispose(); } };
  }
  // The one that reads any scene, made ready and used once before there is a scene: its first use is held for as long as any
  // program's is, and it is the only one there will be. It is never let go.
  let ready = null;
  function warm() {
    if (!able()) return Promise.resolve();
    return (ready ||= (async () => {
      const blank = (type) => { const t = new THREE.DataTexture(type === THREE.FloatType ? new Float32Array(4) : new Uint8Array(4), 1, 1, THREE.RGBAFormat, type); t.needsUpdate = true; return { value: t }; }, few = (v) => ({ value: new Array(HOLO_MAX_SCENES).fill(v) });
      const p = program(filmVert(false), { ...read([NOTHING], HOLO_MAX_SCENES), uStandP: blank(THREE.FloatType), uStandC: blank(THREE.UnsignedByteType), uRows: { value: rows }, uDur: few(1), uFit: few(1), uStill: few(0), uGrain: few(1), uSparse: few(0), uMeter: few(1), uStand: few(-1), uK: { value: 0 }, uWas: { value: -1 }, uT: { value: 0 }, uWasT: { value: 0 }, uGo: { value: 1 }, uLife: { value: 0 }, uBeat: { value: new THREE.Vector2() }, uTune: { value: new THREE.Vector2() }, uEyeQ: { value: [new THREE.Matrix3(), new THREE.Matrix3()] }, uEye: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uSeat: { value: SEAT }, uSense: { value: new THREE.Vector4() }, uWhere: { value: new THREE.Vector3() }, uDaylight: { value: 0 } });
      await build(p.scene, into()); if (film || way || run.length) return;      // something is on already: that has made it ready
      const was = [uniforms.uGuideP.value, uniforms.uGuideC.value, uniforms.uGuideE.value]; draw(p); [uniforms.uGuideP.value, uniforms.uGuideC.value, uniforms.uGuideE.value] = was;
    })().catch(() => {}));
  }
  // what a program reads its scenes from (holo-code.mjs); null: one of them needs a program of its own
  const read = (codes, many) => {
    if (globalThis.y3kOwn || codes.includes(null)) return null;
    const { data, rows: high, at } = pictureOf(codes), t = new THREE.DataTexture(data, ACROSS, high, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    return { uCode: { value: t }, uCodeAt: { value: Array.from({ length: many }, (_, k) => at[k] ?? 0) } };
  };
  // did the card take it? three only says so in the console
  const stands = (p) => { try { const g = renderer.getContext(), q = renderer.properties.get(p.mat).currentProgram?.program; return !q || g.getProgramParameter(q, g.LINK_STATUS); } catch { return true; } };
  // a second place to write: how it lives, for a movement to begin from
  let under = null;
  const beneath = () => (under ||= new THREE.WebGLMultipleRenderTargets(WIDE, rows, 3, { type: THREE.HalfFloatType, format: THREE.RGBAFormat,
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }));
  function draw(p, to = into()) {
    const was = renderer.getRenderTarget(), clear = renderer.autoClear;
    renderer.autoClear = false; renderer.setRenderTarget(to);
    try { renderer.render(p.scene, cam); } finally { renderer.setRenderTarget(was); renderer.autoClear = clear; }
    if (to !== target) return;
    uniforms.uGuideP.value = target.texture[0]; uniforms.uGuideC.value = target.texture[1]; uniforms.uGuideE.value = target.texture[2];
  }
  // whatever is written, it does not flash (holo-guard.js, flash-watch.mjs): the picture itself is watched, and slowed if it must be
  let guard_ = null; const guard = () => (guard_ ||= createHoloGuard({ renderer, count, wide: WIDE, rows, stage: STAGE, build }));
  function guarded(dt) {
    const e = renderer.domElement, made = guard().step(dt, target.texture, { turn: shared.uIn.value, seat: seat() / STAGE, aspect: Math.max(0.3, (e.width || 16) / (e.height || 9)) });
    uniforms.uGuideP.value = made[0]; uniforms.uGuideC.value = made[1]; uniforms.uGuideE.value = made[2];
  }
  const at3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), front = new THREE.Quaternion();

  // ---- a film ------------------------------------------------------------
  let plainOrb = null;
  let film = null, T = 0, playing = false, leaving = false, over = 0, life = 0;
  let onTick = null;
  let hold = false, lag = { k: -1, s: 0 }, slack = 0;       // slack: all the waiting there has been, for a sound that runs through the film. A scene kept waiting for its words goes on moving, past its own end
  // While something is on the stage the work is done a few milliseconds a frame.
  async function share(work, gentle = !!film) {
    let t = performance.now();
    for (;;) { const v = work.next(); if (v.done) return v.value; if (performance.now() - t > (gentle ? 3 : 14)) { await (gentle ? nextFrame() : breathe()); t = performance.now(); } }
  }
  let day = 0, lens = null;      // lens: () → { scene, t }, one eye for two stages that are seen together (duet.js)
  const before_ = (holo, k) => holo.scenes.slice(0, k).reduce((n, s) => n + lasts(s), 0);
  /** before: the same film as it was loaded when less of it was written; only what is new is worked out.
   *  It gets a program of its own, with the new scenes and the one they follow: a card makes a program
   *  ready at its first use, in the middle of a frame, and the whole film again cost up to 250 ms. */
  async function load(holo, moves, onStep, before = null) {
    if (!able()) return null;
    if (held()) for (const s of holo.scenes) s.arrive = Math.max(s.arrive, Math.min(DISSOLVE_S, s.seconds * 0.45));      // one picture becomes the next slowly
    const list = holo.scenes, begin = before ? before.holo.scenes.length : 0; let had = before?.had || { seen: [], P: [], C: [], stand: [], grain: [], fit: [], still: [], meter: [] };
    const seen = [...had.seen], P = [...had.P], C = [...had.C], stand = [...had.stand], grain = [...had.grain], fit = [...had.fit], still = [...had.still], meter = [...had.meter];
    list.slice(0, stand.length).forEach((s, k) => { if (!meter[k]) s.eye = null; });      // read again as more of it is written: what was found out about its first scenes still stands
    for (let k = stand.length; k < list.length; k++) {
      const s = list[k], body = s.stand === 'body', key = body ? '' : s.stand === 'make' ? JSON.stringify([s.make, s.parts, goes(s, moves)]) : s.stand, i = body ? -1 : seen.findIndex((x) => x.key === key);
      onStep?.((k + 0.5) / (list.length + 1));
      const { r, grain: rough, sparse, p, c } = await workOut('scene', { holo: { scenes: list.slice(0, k + 1), sounds: holo.sounds }, moves, k, count, ink: inked(s, letters), known: i >= 0 }, share);
      if (body || i >= 0) stand.push(i); else { stand.push(seen.length); seen.push({ key, sparse, at: standIn(p, c) }); P.push(p); C.push(c); }
      grain.push(rough);
      // one that looks at nothing for most of it is seen from the seat; but in a flow, where it is only that all of it has left, it ends there
      const left = r.gone && holo.flows, lost = r.blind && !left; if (left) s.gone = r.gone; if (r.steady) s.steady = true;
      meter.push(lost ? 0 : r.meter || 1); if (lost) s.eye = null;
      fit.push(left && s.eye ? 1 : r.fit); still.push(r.still ? 1 : 0);
      onStep?.((k + 1) / (list.length + 1)); await breathe();
    }
    const tex = (parts, Kind, type) => {
      const all = new Kind(Math.max(1, parts.length) * WIDE * rows * 4); parts.forEach((p, i) => all.set(p, i * WIDE * rows * 4));
      const t = new THREE.DataTexture(all, WIDE, rows * Math.max(1, parts.length), THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
    };
    had = { seen, P, C, stand, grain, fit, still, meter };
    const pad = (a, v) => { a = [...a]; while (a.length < HOLO_MAX_SCENES) a.push(v); return a; };
    const sp = tex(P, Float32Array, THREE.FloatType), sc = tex(C, Uint8Array, THREE.UnsignedByteType);
    const code = read(list.map((s) => codeOf(s.lines, moves)), HOLO_MAX_SCENES);
    const p = program(filmVert(!code, holo, moves, Math.max(0, begin - 1)), { ...code, uStandP: { value: sp }, uStandC: { value: sc }, uRows: { value: rows }, uDur: { value: pad(list.map((s) => s.seconds), 1) }, uFit: { value: pad(fit, 1) },
      uStill: { value: pad(still, 0) }, uGrain: { value: pad(grain, 1) }, uSparse: { value: pad(stand.map((n) => seen[n]?.sparse || 0), 0) }, uMeter: { value: pad(meter.map((v) => v || 1), 1) }, uStand: { value: pad(stand, 0) }, uK: { value: 0 }, uWas: { value: -1 }, uT: { value: 0 }, uWasT: { value: 0 }, uGo: { value: 1 }, uLife: { value: 0 }, uBeat: { value: new THREE.Vector2() }, uTune: { value: new THREE.Vector2() }, uEyeQ: { value: [new THREE.Matrix3(), new THREE.Matrix3()] }, uEye: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uSeat: { value: SEAT }, uDaylight: { value: 0 }, uSense: { value: new THREE.Vector4() }, uWhere: { value: new THREE.Vector3() } });
    const part = { begin, p, scenes: list, had, gone: false, free() { if (this.gone) return; this.gone = true; p.free(); sp.dispose(); sc.dispose(); } };
    // the parts that were there go over to the longer film with it
    const kept = { holo, parts: [...(before?.parts || []), part], fit, still, had, open: false, free() { for (const o of this.parts) o.free(); } };
    await Promise.all([build(p.scene, into()), guard().warm()]);
    if (!stands(p)) { part.free(); return null; }
    draw(p);                                     // its first use is now, and not at the press or the change of scene
    onStep?.(1);
    return kept;
  }
  // where a film is seen from, in the room's own numbers: what the stage above does to its motes, for the rest of the world
  const pose = { at: new THREE.Vector3(), q: new THREE.Quaternion() }, from_ = { at: new THREE.Vector3(), q: new THREE.Quaternion() }, m44 = new THREE.Matrix4(); let moved = false;
  const poseOf = (o, e, far) => { if (!e) { o.at.set(0, 0, far * STAGE); o.q.identity(); return; } const [a, b, c] = e.q; o.at.set(...e.at).multiplyScalar(STAGE); o.q.setFromRotationMatrix(m44.set(a[0], a[1], a[2], 0, b[0], b[1], b[2], 0, c[0], c[1], c[2], 0, 0, 0, 0, 1)); };
  function place(k) {
    const w = whereAt(k.holo, T), on = k.holo.scenes[w.k], calm = held(); let was = w.was >= 0 ? k.holo.scenes[w.was] : null;
    const part = k.rolling ? k.parts.findLast((o) => o.scenes.includes(on) && (!was || o.scenes.includes(was))) : k.parts.findLast((o) => o.begin <= w.k), p = part.p, u = p.u;
    const here = k.rolling ? part.scenes.indexOf(on) : w.k, past_ = !was ? -1 : k.rolling ? part.scenes.indexOf(was) : w.was; let past = past_;      // a scene's number in the program that draws it
    u.uK.value = here; u.uT.value = w.t; u.uWas.value = past; u.uWasT.value = w.wasT; u.uGo.value = w.go;
    if (w.k === lag.k) u.uT.value += lag.s; else if (w.was === lag.k) u.uWasT.value += lag.s;
    const real = [u.uT.value, u.uWasT.value], at = [real[0], real[1]]; let go = w.go; shared.uCalm.value = uniforms.uGuideStill.value = calm ? 1 : 0;
    if (calm) {
      const now = pictureAt(on.seconds, real[0]); u.uT.value = now.t; at[0] = now.mid;
      if (calmly.on !== on || calmly.i !== now.i) calmly = { on, i: now.i, road: line.road > 0.5 ? 1 : 0 }; shared.uDrawn.value = calmly.road;      // what goes along a line is there in the next picture, and does not sweep across to it
      if (was) { const l = pictureAt(was.seconds, real[1]); u.uWasT.value = l.t; at[1] = l.mid; }
      else if (now.i && now.into < DISSOLVE_S) { const l = pictureAt(on.seconds, real[0] - now.into - 1e-3); was = on; past = here; u.uWas.value = here; u.uWasT.value = l.t; at[1] = l.mid; u.uGo.value = go = now.into / DISSOLVE_S; }
    }
    if (calm) { u.uBeat.value.set(0, 0); u.uTune.value.set(tuneIn(k.holo, w.k, at[0], T + slack), was ? tuneIn(k.holo, k.holo.scenes.indexOf(was), at[1], T + slack) : 0); } else {
    u.uBeat.value.set(beatIn(k.holo, w.k, u.uT.value, T + slack), w.was < 0 ? 0 : beatIn(k.holo, w.was, u.uWasT.value, T + slack));
    u.uTune.value.set(tuneIn(k.holo, w.k, u.uT.value, T + slack), w.was < 0 ? 0 : tuneIn(k.holo, w.was, u.uWasT.value, T + slack)); }
    // where it is seen from. Somebody who asked for less motion is given one good look at each picture, and it stays there.
    const far = seat() / STAGE, under_ = floor(), look = (j, s, t, beat) => { const L = s && lens?.(), e = s && eyeAt(L ? L.scene : s, L ? L.t : s.steady ? s.seconds * 0.6 : calm ? at[j] : t, { seat: far, beat, floor: under_ && ((x, y, z) => under_(x * STAGE, y * STAGE, z * STAGE) / STAGE) }); u.uEye.value[j].set(...(e ? e.at : [0, 0, 0]), e ? 1 : 0); if (e) u.uEyeQ.value[j].set(...e.q.flat()); return e; };
    u.uSeat.value = far; const eye = look(0, on, u.uT.value, u.uBeat.value.x); const left = look(1, was, u.uWasT.value, u.uBeat.value.y);
    // the same for whatever is round it: a place its AI wrote is flown through with the film (place-stage.js seenFrom)
    poseOf(pose, eye, far); if (was) { poseOf(from_, left, far); const g = calm ? +(go >= 0.5) : w.go * w.go * (3 - 2 * w.go); pose.at.lerpVectors(from_.at, pose.at, g); pose.q.slerpQuaternions(from_.q, pose.q, g); }
    if (over < 1) { poseOf(from_, null, far); const g = calm ? +(over >= 0.5) : over * over * (3 - 2 * over); pose.at.lerpVectors(from_.at, pose.at, g); pose.q.slerpQuaternions(from_.q, pose.q, g); }
    moved = !!eye || !!left;
    // a finger on it, where it is on the film, which a hand may have turned
    at3.set(feel.nx, feel.ny, 0).applyQuaternion(q.copy(rig.quaternion).multiply(front).invert());
    if (eye) { const k = eye.dist / far, [a, b, c] = eye.q, { x, y, z } = at3; at3.set(...eye.to.map((v, n) => v + k * (a[n] * x + b[n] * y + c[n] * z))); }
    u.uSense.value.set(feel.voice, feel.them, 0, feel.near); u.uWhere.value.copy(at3);
    // and what they drew, where they drew it: on the glass, and so wherever that is in the scene
    q.copy(rig.quaternion).multiply(front).invert(); shared.uHand.value.setFromMatrix4(m4.makeRotationFromQuaternion(q));
    [eye, left].forEach((e, j) => {
      const g = shared.uGlass.value[j]; if (!e) { const f = 1 / (u.uFit.value[Math.max(0, j ? past : here)] || 1); g.copy(m4).scale(at3.set(f, f, f)); return; }
      const s = e.dist / far, [a, b, c] = e.q; g.multiplyMatrices(g4.set(s * a[0], s * b[0], s * c[0], e.to[0], s * a[1], s * b[1], s * c[1], e.to[1], s * a[2], s * b[2], s * c[2], e.to[2], 0, 0, 0, 1), m4);
    });
    u.uDaylight.value = day; u.uLife.value = life;
    return { ...w, k: w.k, here, past, p };
  }

  // ---- movements ---------------------------------------------------------
  let lib = null, run = [], wanted = 0; const calmed = new Map();
  async function learn(moves) {
    const calm = async (m) => { const k = JSON.stringify([m.seconds, m.lines]); if (!calmed.has(k)) calmed.set(k, await workOut('move', { m, count }, share)); return calmed.get(k); };
    const mine = ++wanted; moves = Object.fromEntries(await Promise.all(Object.entries(moves).map(async ([n, m]) => [n, await calm(m)])));
    if (mine !== wanted) return;
    const names = Object.keys(moves).filter((n) => moves[n].lines.length);
    if (!able() || !names.length) return;
    const code = names.length <= 40 ? read(names.map((n) => codeOfMove(moves[n])), 40) : null, p = program(moveVert(!code, moves, names), { ...code, uMk: { value: new Array(SLOTS).fill(-1) }, uMt: { value: new Array(SLOTS).fill(0) },
      uUnder: { value: 0 }, uUnderP: { value: null }, uUnderC: { value: null }, uUnderE: { value: null } });
    await build(p.scene, into());
    if (mine !== wanted || !stands(p)) { p.free(); return; }
    lib?.p.free(); lib = { p, names, long: names.map((n) => moves[n].seconds) }; run = [];
  }

  // ---- living --------------------------------------------------------------
  // What it goes on doing while it is only there, with someone (holo.mjs readLiving).
  const TURN_S = 1.6;                       // one way of living becomes the next in this long
  let way = null, asked = 0, much = 0, stale = true, rest = 0;
  let ghost = null;                         // while a performance is seen again: where they touched it the first time (holo-tape.mjs)
  const feel = { voice: 0, them: 0, thinking: 0, near: 0, nx: 0, ny: 0, quiet: 0, face: 0, facex: 0, facey: 0, smile: 0, close: 0, mood: 0.15, hour: 12, back: 0 };
  const live = { uSelf: { value: new THREE.Vector3() }, uAge: { value: 0 }, uAgeWas: { value: 0 }, uGo: { value: 1 }, uMuch: { value: 0 }, uSense: { value: new THREE.Vector4() }, uWhere: { value: new THREE.Vector3() }, uFace: { value: new THREE.Vector3() }, uFaceAt: { value: new THREE.Vector2() } };
  /** From now on, this (null: nothing). */
  async function living(l) {
    const mine = ++asked;
    if (!l) { if (way) way.ending = true; return true; }
    if (way && !way.ending && way.l.src === l.src) return true;
    if (!able()) return false;
    const now = await workOut('living', { l, count }, share);          // rehearsed: if its light would flash it keeps its motion and loses its light
    if (mine !== asked) return false;
    const was = way && !way.ending ? way.now : null, code = read([was ? codeOf(was.lines) : NOTHING, codeOf(now.lines)], 2), p = program(livingVert(!code, was, now), { ...live, ...code });
    await build(p.scene, beneath());
    if (mine !== asked || !stands(p)) { p.free(); return false; }
    way?.p.free();
    live.uAgeWas.value = live.uAge.value; live.uAge.value = 0; live.uGo.value = was ? 0 : 1; if (!was) much = 0;
    way = { l, now, p, ending: false, rules: l.rules.map((v) => ({ ...v, on: true, next: v.every ? v.every * (0.5 + Math.random() * 0.5) : 0 })) };
    return true;
  }
  // ---- the mirror ----------------------------------------------------------
  // look(): the newest reading of their face (perceive.js mesh), or null while there is none.
  let look = null, glass = null, shown = 0, last = 0, seen = false;
  const want4 = new Float32Array(FACE_POINTS * 4), now4 = new Float32Array(FACE_POINTS * 4);
  async function mirror(fn) {
    look = fn || null;
    if (!look) return true;
    return able();
  }
  const making = { busy: false, failed: false };
  async function silver(edges) {
    making.busy = true;
    const tex = (a, w, h) => { const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
    const all = new Float32Array(WIDE * rows * 4); all.set(motesOnFace(edges, count, want4));
    const pts = tex(now4, FACE_POINTS, 1), p = program(mirrorVert, { uSeat: { value: tex(all, WIDE, rows) }, uFacePts: { value: pts }, uT: { value: 0 }, uWarm: { value: 0 }, uSmall: { value: 0 } });
    await build(p.scene, into());
    if (stands(p)) glass = { p, pts }; else { making.failed = true; p.free(); }
    making.busy = false;
  }
  /** Once a frame: their newest places, eased between readings, for the tracker looks less often than this draws. → is it to be seen? */
  function glance(dt) {
    const m = look?.(), s = m && senses();
    if (m && m.n !== last && onStage(m.points, m.aspect, want4, { x: feel.facex, y: feel.facey, close: feel.close })) { last = m.n; if (!shown) now4.set(want4); }
    if (m && !glass && !making.busy && !making.failed && m.edges && last) silver(m.edges).catch((e) => { making.busy = false; making.failed = true; console.warn('[mirror]', e); });
    if (glass && shown > 0) { const k = 1 - Math.exp(-dt / 0.055); for (let i = 0; i < now4.length; i++) now4[i] += (want4[i] - now4[i]) * k; glass.pts.needsUpdate = true; }
    return !!(look && glass && feel.face > 0.5 && !film && !(s || senses())?.away);
  }

  // The senses, smoothed: a voice is heard in its swells, not its syllables, so light that follows it cannot flicker.
  function sense(dt) {
    penAt = null; if (ghost) { for (const n of ['voice', 'them', 'thinking', 'near', 'face', 'smile', 'close']) feel[n] = 0; const g = ghost(); if (g) { feel.near = g.near; feel.nx = g.nx; feel.ny = g.ny; if (g.pen) penAt = [g.nx, g.ny]; } return {}; }
    const s = senses() || {}, k = 1 - Math.exp(-dt / 0.25), to = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);
    for (const n of ['voice', 'them', 'thinking', 'near', 'face', 'smile', 'close']) feel[n] += (to(s[n]) - feel[n]) * k;
    if (s.near && s.pen) penAt = [s.nx, s.ny];
    if (s.near) { const n = feel.near < 0.12 ? 1 : 1 - Math.exp(-dt / 0.09); feel.nx += (S9(s.nx) - feel.nx) * n; feel.ny += (S9(s.ny) - feel.ny) * n; }      // a new touch begins where it is
    if (s.face) { feel.facex += (S9(s.facex) - feel.facex) * k; feel.facey += (S9(s.facey) - feel.facey) * k; }
    live.uFace.value.set(feel.face, feel.smile, feel.close); live.uFaceAt.value.set(feel.facex, feel.facey);
    feel.mood += (to(s.mood) - feel.mood) * (1 - Math.exp(-dt / 2)); feel.hour = Number.isFinite(s.hour) ? s.hour : 12; feel.back += (to(s.back) - feel.back) * k; live.uSelf.value.set(feel.mood, feel.hour, feel.back);
    feel.quiet = feel.voice > 0.06 || feel.them > 0.06 || feel.thinking > 0.3 ? 0 : feel.quiet + dt;
    live.uSense.value.set(feel.voice, feel.them, feel.thinking, feel.near); live.uWhere.value.set(feel.nx, feel.ny, Math.min(feel.quiet, 1e4));
    return s;
  }
  const S9 = (v) => (Number.isFinite(v) ? Math.max(-9, Math.min(9, v)) : 0);
  // Its own rules: a movement each time a thing becomes so, or every so often. Never two on top of each other.
  function heed(dt) {
    rest = Math.max(0, rest - dt);
    const m = { ...feel, t: live.uAge.value };
    for (const r of way.rules) {
      let go = false;
      if (r.every) { r.next -= dt; go = r.next <= 0; if (go) r.next = r.every * (0.8 + Math.random() * 0.4); } else { const so = isSo(r.cond, m); go = so && !r.on; r.on = so; }
      if (go && !rest && !run.length && start(r.name)) rest = 4;
    }
  }
  let later = null;
  function start(name) {
    const k = lib ? lib.names.indexOf(name) : -1;
    if (k >= 0 && film?.holo.quiet) { leaving = true; later = name; return true; }      // what it does by itself makes way, and then it is done
    if (k < 0 || film) return false;
    if (run.length >= SLOTS) run.shift();
    run.push({ k, t: 0, long: lib.long[k] }); return true;
  }

  return {
    /** How bright the sky is behind it, 0 to 1 (place-stage.js dayOf). */
    get day() { return day; }, set day(v) { day = v; },
    able, load, learn, living, mirror, warm,
    /** How far the body has become their face: 0 to 1. */
    get mirrored() { return shown; }, get mirroring() { return seen; },
    /** How it lives now, as it was written; and what it feels of who is there. */
    get way() { return way && !way.ending ? way.l.src : null; }, get feels() { return { ...feel, much, pen: penAt }; },
    /** Take the stage with a loaded film, from its beginning or from a moment in it. */
    show(kept, from = 0, tick = null) {
      if (film && film !== kept) film.free();
      film = kept; later = null; T = from; hold = false; lag = { k: -1, s: 0 }; slack = 0; playing = true; leaving = false; onTick = tick;
      line.clear(); seenMusic = false; if (beside?.on) front.copy(beside.front); else front.copy(rig.quaternion).invert();          // the stage faces them now, however the body had turned; a hand can still turn it
    },
    /** The film that is on has more written: the longer one goes on from where it is. kept.open: more is still
     *  to come, so its last scene goes on moving at its end instead of the film being over. */
    longer(old, kept) { if (film !== old) return false; film = kept; return true; },
    // ---- a film with no end (holo-flow.js): each time more of it is written it is joined on, and what has been seen is
    // let go. Scenes are known by being the same object. A piece is small, the scene it follows and the new one, for a
    // card makes a program ready at its first use: four scenes at once held a frame for 130 ms.
    /** What is already worked out of the last scene of a film, for the piece that begins with it. */
    carry(kept) {
      const h = kept.had, i = kept.holo.scenes.length - 1, k = h.stand.length - 1, n = h.stand[k], own = n >= 0;
      return i < 0 ? null : { holo: { scenes: [] }, parts: [], had: { seen: own ? [h.seen[n]] : [], P: own ? [h.P[n]] : [], C: own ? [h.C[n]] : [], stand: [own ? 0 : n], grain: [h.grain[k]], fit: [h.fit[k]], still: [h.still[k]], meter: [h.meter[k]] } };
    },
    /** What was worked out of one scene that is on, wherever it is in the film. */
    carryOne(kept, s) { const part = kept.parts.findLast((o) => o.scenes.includes(s)), k = part ? part.scenes.indexOf(s) : -1; return k < 0 ? null : this.carry({ holo: { scenes: [s] }, had: { ...part.had, stand: [part.had.stand[k]], grain: [part.had.grain[k]], fit: [part.had.fit[k]], still: [part.had.still[k]], meter: [part.had.meter[k]] } }); },
    /** Join a piece on: it begins with a scene of the film that is on, and takes the place of whatever followed that.
     *  cut: the scene that is on is left for the next as soon as it has arrived.
     *  → the film as it is now, or null: that scene has been left meanwhile. */
    follow(old, piece, cut = false) {
      if (film !== old) return null;
      const list = film.holo.scenes, w = whereAt(film.holo, T), at = w.was >= 0 ? w.was : w.k, j = list.indexOf(piece.holo.scenes[0]);
      if (j < w.k || (cut && j !== w.k)) return null;
      if (cut) list[j].until = Math.min(lasts(list[j]), Math.max(w.t, w.k ? list[j].arrive : 0) + 0.02);
      const scenes = [...list.slice(at, j), ...piece.holo.scenes], from = before_(film.holo, at);
      const parts = [...film.parts, ...piece.parts].filter((o) => { const on = o.scenes.some((s) => scenes.includes(s)); if (!on) o.free(); return on; });
      if (lag.k >= at) lag = { k: lag.k - at, s: lag.s }; else lag = { k: -1, s: 0 };
      slack += from; T -= from;
      film = { ...piece, rolling: true, open: true, parts, holo: { ...piece.holo, scenes, get seconds() { return scenes.reduce((n, s) => n + lasts(s), 0); } }, free() { for (const o of parts) o.free(); } };
      return film;
    },
    /** The scene that is on; the first that is still seen (the one before, while it is becoming this one); and when this one began. */
    get k() { return film ? whereAt(film.holo, T).k : 0; }, get at() { const w = film && whereAt(film.holo, T); return !w ? 0 : w.was >= 0 ? w.was : w.k; }, get from() { return film ? whereAt(film.holo, T).from : 0; },
    play(on) { playing = !!on; }, seek(s) { if (film) { guard_?.again(); T = Math.max(0, Math.min(film.holo.seconds, s)); lag = { k: -1, s: 0 }; slack = 0; if (leaving) leaving = false; } },
    /** Keep the scene that is on from ending. held: how long it has been kept. */
    /** Is one on it now, and does it answer? (All a page is told of what the body feels: the rest can be a face.) */
    get touched() { return (this.touchable && feel.near > 0.6) || (this.draws && !!penAt); },
    /** Is it drawn on? A flow that is being performed is (drawn.mjs). */
    get draws() { return !!film?.holo.flows && !film.holo.again && !leaving; }, get line() { return line; },
    /** Does the scene that is on answer a finger? */
    get touchable() { if (!film || leaving) return false; const s = film.holo.scenes[whereAt(film.holo, T).k]; return s.touch ??= /"v":"near"/.test(JSON.stringify(s.lines)); },
    /** The light of it, from a few of its motes, [r, g, b], each 0 to about 1, `mid`, where the middle of that light is, and `wide`, how far it is spread from there. For a world it stands in (game/drones-art.js). */
    glimpse(n = 36) {
      if (!film) return null;
      let all = 0; const w = whereAt(film.holo, T), s = film.holo.scenes[w.k], part = film.parts.findLast((o) => o.scenes.includes(s)), i = part ? part.had.stand[part.scenes.indexOf(s)] : -1;
      const at = i >= 0 ? part.had.seen[i].at : (plainOrb ||= { ...standFor({ stand: 'orb' }, count), colour: () => PLAIN }), o = [0, 0, 0, 0], sum = [0, 0, 0], mid = [0, 0, 0], off = [0, 0, 0], heard = { voice: feel.voice, them: feel.them, near: 0, nx: 0, ny: 0, ox: shared.uOther.value.x, oy: shared.uOther.value.y, oz: shared.uOther.value.z, beat: 0, tune: tuneIn(film.holo, w.k, w.t, T + slack), ...(film.holo.again || !song ? { loud: 0, low: 0, high: 0, hit: 0 } : { loud: song.loud, low: song.low, high: song.high, hit: song.hit }) };
      for (let k = 0; k < n; k++) { const id = Math.floor((k + 0.5) * count / n); at.put(id, o); const m = moteAt(s.lines, {}, { id, count, t: held() ? pictureAt(s.seconds, w.t).t : w.t + (lag.k === w.k ? lag.s : 0), seconds: s.seconds, at: { x: o[0], y: o[1], z: o[2], part: o[3], c: at.colour(id) }, sense: heard }), l = Math.min(1.5, m.glow) * m.show * Math.min(1.5, m.size); m.c.forEach((v, j) => { sum[j] += v * l / n; }); all += l; [m.x, m.y, m.z].forEach((v, j) => { mid[j] += v * l; off[j] += v * v * l; }); }
      if (all > 0) { sum.mid = mid.map((v) => v / all); sum.wide = Math.sqrt(Math.max(0, off.reduce((n, v, i) => n + v / all - sum.mid[i] ** 2, 0))); }
      return sum;
    },
    /** Only these motes are written and drawn (body.js lights): n of them, the first in `index`; null: every one. */
    few(index, n = count) { geo.setIndex(index); geo.setDrawRange(0, index ? n : Infinity); },
    /** Is its own music to be seen? */
    get musicSeen() { return seenMusic; }, set musicSeen(v) { seenMusic = !!v; },
    /** What is heard, as it moves to it (song.mjs). */
    get song() { return song; },
    /** They have just spoken: whatever is on answers with a ring of light, at once. much: how strongly. */
    hear(much = 1) { shared.uHeard.value.set(0, much, held() ? 0 : 0.9 * much); },
    /** fn → { near, nx, ny } or null, in the place of every sense there is; null: they are felt as they come. */
    set ghost(fn) { ghost = fn; }, set lens(fn) { lens = fn; }, get lens() { return lens; }, get front() { return front; },
    /** Where the other one is, in a duet: [x, y, z]. */
    set other(at) { shared.uOther.value.set(...at); },
    hold(on) { hold = !!on; }, get slack() { return slack; }, get held() { return lag.k >= 0 && film && whereAt(film.holo, T).k === lag.k ? lag.s : 0; },
    leave() { if (film) leaving = true; },
    /** Where the film that is on is seen from, or null while that is only the seat. */
    get pose() { return film && moved ? pose : null; },
    /** How far the picture is being slowed because it would have flashed: 0 to 1. */
    get slowed() { return guard_?.slowing || 0; }, get guard() { return guard_; },
    get on() { return !!film; }, /** …and it is only something it turns into by itself. */ get quiet() { return !!film?.holo.quiet; }, get leaving() { return leaving; }, get playing() { return playing && !!film && !leaving; }, get time() { return T; }, get film() { return film; },
    /** Do one of the movements it keeps, over whatever the body is. */
    move: start,
    moving: () => run.length > 0,
    knows: () => (lib ? lib.names.slice() : []),
    /** Where the card put every mote (rig-local), for checking it against holo.mjs. */
    read() { const g = renderer.getContext(), b = new Float32Array(WIDE * rows * 4), was = renderer.getRenderTarget(); renderer.setRenderTarget(into()); g.readBuffer(g.COLOR_ATTACHMENT0); g.readPixels(0, 0, WIDE, rows, g.RGBA, g.FLOAT, b); renderer.setRenderTarget(was); return b.slice(0, count * 4); },
    /** Once a frame, after the body is where it is this frame. */
    step(dt) {
      life += dt; shared.uHeard.value.x = Math.min(9, shared.uHeard.value.x + dt);
      seen = look || shown ? glance(dt) : false; const glassy = seen || shown > 0;
      if (way) {
        const s = sense(dt), want = !film && !way.ending && !s.away && !glassy ? 1 : 0;
        much = Math.max(0, Math.min(1, much + (want ? dt : -dt) / (film || glassy ? 0.5 : TURN_S)));
        live.uMuch.value = much * much * (3 - 2 * much); live.uGo.value = Math.min(1, live.uGo.value + dt / TURN_S);
        live.uAge.value += dt; live.uAgeWas.value += dt;
        if (way.ending && !much) { way.p.free(); way = null; }
        else if (want) heed(dt);
      }
      else if (film) sense(dt);
      if (film && !film.holo.quiet) listen(dt); else if (film) { shared.uSongOn.value = 0; shared.uMusic.value.set(0, 0, 0, 0); }
      const lives = !!way && much > 0;
      if (glassy && !run.length && !lives) {        // what was going on is laid down first, as for a film
        front.copy(rig.quaternion).invert();       // a mirror faces whoever looks in it, however the body was turned
        shown = Math.max(0, Math.min(1, shown + (seen ? dt / LEAVE_S : -dt / (film ? 0.7 : LEAVE_S))));
        shared.uOut.value.setFromMatrix4(m4.makeRotationFromQuaternion(front));
        glass.p.u.uT.value = life; glass.p.u.uWarm.value = feel.smile; glass.p.u.uSmall.value = Math.max(0, Math.min(1, (900 - (renderer.domElement.clientWidth || 900)) / 450));
        draw(glass.p); uniforms.uGuideMode.value = 1; uniforms.uGuide.value = shown; uniforms.uGuideStill.value = held() ? 1 : 0;
        if (!shown && !look) { want4.fill(0); now4.fill(0); glass.pts.needsUpdate = true; last = 0; }     // put away: no face is kept
        return;
      }
      if (film && !run.length && !lives) {          // a movement already begun is finished first, and how it lives is laid down
        if (playing && !leaving) {
          const w = whereAt(film.holo, T), end = w.from + lasts(film.holo.scenes[w.k]);
          if ((hold || film.open && w.k === film.holo.scenes.length - 1) && T + dt >= end) { if (lag.k !== w.k) lag = { k: w.k, s: 0 }; T = Math.max(T, end - 1e-3); lag.s += dt; slack += dt; }
          else T = Math.min(film.holo.seconds, T + dt);
        }
        over = Math.max(0, Math.min(1, over + (leaving ? -dt * (film.holo.quiet ? 1.8 : 1) : dt) / LEAVE_S));
        trace(dt); const w = place(film); shared.uPlain.value = film.holo.quiet ? 1 : 0;
        // the hand that turns the body turns the film; the turning it had when the film began is taken out
        shared.uOut.value.setFromMatrix4(m4.makeRotationFromQuaternion(front));
        shared.uIn.value.setFromMatrix4(m4.makeRotationFromQuaternion(q.copy(front).invert()));
        const n = w.p.u.uStand.value;
        if (n[w.here] < 0 || (w.past >= 0 && n[w.past] < 0)) shared.uBody.value = where();
        draw(w.p); guarded(dt);
        uniforms.uGuideMode.value = 1; uniforms.uGuide.value = over;
        onTick?.({ T, k: w.k, over, leaving, done: !film.open && T >= film.holo.seconds });
        if (leaving && over <= 0) { const f = film; film = null; uniforms.uGuide.value = 0; f.free(); guard().off(); onTick?.({ gone: true }); onTick = null; if (later) { const n = later; later = null; start(n); } }
        return;
      }
      for (const r of run) r.t += dt;
      run = run.filter((r) => r.t < r.long);
      if (!run.length && !lives) { if (uniforms.uGuide.value) uniforms.uGuide.value = 0; return; }
      // where the body is costs a pass of its own: for a way of living alone, every other frame is near enough
      const b = run.length || stale || !shared.uBody.value ? where() : shared.uBody.value;
      if (!b) return;
      stale = !stale;
      shared.uBody.value = b;
      shared.uIn.value.setFromMatrix4(m4.makeRotationFromQuaternion(q.copy(rig.quaternion)));
      shared.uOut.value.setFromMatrix4(m4.makeRotationFromQuaternion(q.invert()));
      uniforms.uGuideMode.value = 2; uniforms.uGuide.value = 1;
      if (lives) draw(way.p, run.length ? beneath() : into());
      if (!run.length) return;
      const u = lib.p.u; u.uUnder.value = lives ? 1 : 0;
      if (lives) { u.uUnderP.value = under.texture[0]; u.uUnderC.value = under.texture[1]; u.uUnderE.value = under.texture[2]; }
      for (let j = 0; j < SLOTS; j++) { lib.p.u.uMk.value[j] = run[j] ? run[j].k : -1; lib.p.u.uMt.value[j] = run[j] ? run[j].t : 0; }
      draw(lib.p);
    },
  };
}
