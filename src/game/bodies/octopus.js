// octopus.js — THE OCTOPUS: eight arms and a collar of glass.
//
// The fourth of the five kinds (../kinds.js); its five choices are mantle,
// skin, marks, arms and collar. It is on no legs. It stands on six of its
// arms and crawls on them, three tips always on the floor (../crawl.js); the
// other two hang at its sides. Faster than a crawl can carry it, it lets go
// of the floor and jets, mantle first, its arms streaming behind.
//
// An arm is one length of itself, from the body to its end. It goes down to
// where it meets the floor, and what is left over is rolled up there: so a
// long reach unrolls the curl, and standing close rolls it up again.
//
// The picture it was drawn from is ../art/v2/octopus.webp. Ancient: the
// animal. Now: the brass. To come: glass worn in the air by one of the sea.
// Made again on 25 Dec 2026, by the hand that made the people (../figures/):
// skin whose colours open and shut in slow waves, two rows of cups down every
// arm, an eye of gold leaf with a long level slit, a breath one can see.
import * as THREE from 'three';
import { HIDE, THREAD } from '../kinds.js';
import { createCrawl, stepCrawl, shiftCrawl } from '../crawl.js';
import { loft, ball, hoop, placed, kit, tube, pipe, through, on, cloth, TILE } from '../shape.js';
import { seaStuff, slitStuff, glassStuff, plateStuff, clothStuff, threadStuff } from '../figures/stuffs.js';
import { skin, sheet } from '../figures/forms.js';
import { degrees } from '../figures/bot.js';
import { bodyOf, node, capsules, carried } from './common.js';

const PI = Math.PI, TAU = 2 * PI, sat = (x) => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// the arms it stands on: how high it stands, how thick they are, how much of each is left to roll up at the
// floor, and what the crawl is told (../crawl.js)
const ARMS = {
  standing: { H: 0.74, thick: 1, spare: 0.33, crawl: { ring: 0.26 } },
  curled: { H: 0.7, thick: 1, spare: 0.46, crawl: { ring: 0.27 } },
  long: { H: 0.92, thick: 0.88, spare: 0.34, crawl: { ring: 0.28, reach: 0.4 } },
  stout: { H: 0.58, thick: 1.3, spare: 0.28, crawl: { ring: 0.27, reach: 0.3 } },
  webbed: { H: 0.66, thick: 1, spare: 0.3, crawl: { ring: 0.36 }, web: true },
};
// the body between the arms and the mantle: shoulders, and a neck for the collar
const COLUMN = [[-0.05, 0.085, 0.085], [-0.01, 0.132, 0.12], [0.04, 0.138, 0.122], [0.085, 0.108, 0.1], [0.12, 0.09, 0.09], [0.17, 0.078, 0.078]];
// the mantle, from the neck up (it leans back): its sections, its face flatter than its back, and how high
// the dome over the last of them is (in that section's half-widths)
const MANTLES = {
  dome: [[[0, 0.084, [0.088, 0.084]], [0.06, 0.1, [0.104, 0.092], 0.004], [0.14, 0.122, [0.104, 0.118]], [0.23, 0.138, [0.11, 0.134], -0.008], [0.3, 0.134, [0.108, 0.132], -0.012]], 0.95],
  round: [[[0, 0.088, [0.09, 0.088]], [0.05, 0.114, [0.112, 0.104], 0.004], [0.12, 0.142, [0.124, 0.138]], [0.19, 0.152, [0.13, 0.152], -0.006], [0.23, 0.15, [0.128, 0.15], -0.008]], 0.86],
  point: [[[0, 0.084, [0.088, 0.084]], [0.06, 0.096, [0.102, 0.09], 0.004], [0.14, 0.112, [0.1, 0.112]], [0.24, 0.118, [0.1, 0.122], -0.012], [0.34, 0.094, [0.08, 0.1], -0.03], [0.44, 0.06, [0.05, 0.064], -0.06], [0.52, 0.03, [0.027, 0.032], -0.095]], 1.6],
};
MANTLES.fins = MANTLES.dome; MANTLES.crown = MANTLES.dome;
const LEAN = -0.3;
// an arm it stands on: how many rings it is drawn with (closer together toward its end), and round it
const SEG = 10, CROWD = 1.7, along = (t) => 1 - (1 - t) ** CROWD;
// how tightly its end is rolled (the radius there), and how much wider the roll is for each metre further from the end
const ROLL = [0.02, 0.168];
const FLOOR = 0.004;
// and which way: the way the arm reached, turned by up to this much toward its own side of the body. From in
// front and from behind a roll is then seen from its side, a curl; rolled straight at the eye it is a stump.
const SPLAY = 0.5;
// an arm's end: over this much of its length (the last of it) it thins to this much of what it would be
const TIP = [0.3, 0.12], fine = (x) => 1 - (1 - TIP[1]) * sat((x - 1 + TIP[0]) / TIP[0]) ** 2;

// a tube's surface, laid by how far along the arm each ring is (ms, metres) and how thick it is there (rs):
// the skin's tile down it, and the suckers at a spacing that keeps them round
function skinned(t, seg, ms, rs) {
  const m = seg + 1, n = ms.length, uv = t.geo.attributes.uv.array, A = new Float32Array(n * m * 4);
  let v = 0;
  for (let i = 0; i < n; i++) {
    if (i) v += (ms[i] - ms[i - 1]) / (1.57 * 0.5 * (rs[i] + rs[i - 1]));
    for (let j = 0; j < m; j++) { const o = i * m + j; uv[o * 2 + 1] = ms[i] / TILE.skin; A.set([j / seg, v, ms[i], rs[i]], o * 4); }
  }
  t.geo.setAttribute('aArm', new THREE.BufferAttribute(A, 4));
  return t;
}

export function createOctopus(look, { lite = false } = {}) {
  const A = ARMS[look.arms] || ARMS.standing, H = A.H, kt = A.thick, kw = 0.6 + 0.4 * kt;
  const K = kit(), felt = capsules(1), held = carried(), cloths = [];
  const [main, second] = HIDE[look.skin] || HIDE.teal, q = lite ? 0.55 : 1, sg = (n) => Math.max(5, Math.round(n * q));
  const C = createCrawl(A.crawl);
  const group = new THREE.Group(), rig = node(group), tilt = node(rig, [0, H, 0]), body = node(tilt), mantle = node(body, [0, 0.1, 0]);
  const M = {
    skin: K.mat(seaStuff({ color: main, second, lite })), arm: K.mat(seaStuff({ color: main, second, arm: true, lite })), eye: K.mat(slitStuff({ color: look.skin === 'sand' ? '#8fb7b0' : '#d9b45a', second: look.skin === 'coral' ? '#8a2f1c' : '#7a4a1c', lid: main, lite })),
    mark: K.mat(new THREE.MeshStandardMaterial({ color: '#000000', emissive: second, emissiveIntensity: 0.8, roughness: 0.4 })), brass: K.mat(plateStuff({ color: '#cf9f4e', metalness: 1, roughness: 0.28, crackle: 0, lite })), thread: K.mat(threadStuff({ color: THREAD[look.thread] || THREAD.gold, lite })),
  };
  // a line of the light that runs through everything made here
  const thread = (bone, pts, r = 0.0012) => { const g = pipe(pts, { radius: () => r, seg: lite ? 4 : 6 }), P = g.attributes.position, m = P.count / pts.length, L = new Float32Array(2 * P.count); let d = 0; for (let i = 0; i < pts.length; i++) { if (i) d += Math.hypot(...pts[i].map((c, k) => c - pts[i - 1][k])); for (let j = 0; j < m; j++) L.set([d, r], 2 * (i * m + j)); } g.setAttribute('aRun', new THREE.BufferAttribute(L, 2)); return K.own(bone, g, M.thread); };

  // ── the body: shoulders and a neck; the mantle over them, leaning back; two eyes at its foot
  const [MANT, CAP] = MANTLES[look.mantle] || MANTLES.dome, last = MANT[MANT.length - 1], top = last[0], side = on(MANT);
  const crown = CAP * Math.min(last[1], (last[2][0] + last[2][1]) / 2), full = top + 0.9 * crown;
  // a point on the mantle, the dome over its last section too: (how high, the angle round it, how far off it)
  const dome = (y, th, lift = 0) => {
    if (y <= top) return side(y, th, lift);
    const a = Math.asin(Math.min(1, (y - top) / crown)), c = Math.cos(a), p = side(top, th, lift * c);
    return [p[0] * c, y + lift * Math.sin(a), last[3] + (p[2] - last[3]) * c];
  };
  // where the arms leave it, it swells toward each of them, and the skin between them dips
  const col = on(COLUMN), swell = (th, y) => { const near = Math.cos(3 * (PI / 2 - th - TAU / 12)) ** 2; return 1 + 0.10 * smooth(0.10, 0.0, y) * (near - 0.45); };
  K.put(body, M.skin, skin(sg(64), sg(26), (u, v) => { const th = PI / 2 - u * TAU, y = -0.05 + 0.22 * v, p = col(y, th), k = kw * swell(th, y); return [p[0] * k, y, p[2] * k]; })); K.put(body, M.skin, placed(ball([0.088 * kw, 0.038, 0.088 * kw], sg(28)), [0, -0.05, 0]));
  // the mantle: one skin from its neck to its crown, with slow furrows in it, uneven as a hide is
  const rough = (x, y) => Math.sin(x * 3 + 1.3 * Math.sin(y * 21)) * Math.sin(y * 34 + 1.7 * Math.sin(x * 2)) , hide = (y, th, l = 0) => dome(y, th, l + 0.0032 * rough(th, y) * smooth(0, 0.08, y) * smooth(full + 0.01, full - 0.05, y));
  K.put(mantle, M.skin, skin(sg(72), sg(60), (u, v) => { const th = PI / 2 - u * TAU, y = -0.012 + (full + 0.1 * crown + 0.012) * Math.sin(v * PI / 2) ** 0.9; if (y < 0) { const p = side(0, th, -0.004); return [p[0], y, p[2]]; } return y >= top + crown * 0.999 ? dome(top + crown, th) : hide(y, th); }));
  // the eyes: each on a rise of its own, lids round it, two small horns over it; the breath's own mouth under the left one
  const eyes = [];
  for (const sd of [1, -1]) {
    const th = PI / 2 - sd * 0.74, at = side(0.072, th, -0.014), E = node(mantle, at); E.rotation.set(-LEAN * 0.8, PI / 2 - th, 0, 'YXZ');
    K.put(E, M.skin, skin(sg(40), sg(18), (u, v) => { const a = u * TAU, t = v * PI * 0.5, r = 0.060 * Math.cos(t * 0.62) * (1 + 0.05 * Math.sin(3 * a)), z = 0.046 * Math.sin(t * 1.0) ** 0.9 - 0.012, k = v > 0.86 ? 1 - 0.10 * ((v - 0.86) / 0.14) : 1; return [Math.cos(a) * r * k, Math.sin(a) * r * k * 0.94, z]; }));
    const eye = K.own(E, new THREE.SphereGeometry(1, lite ? 22 : 36, lite ? 16 : 26), M.eye); eye.scale.set(0.0355, 0.0330, 0.0290); eye.position.z = 0.0185; eyes.push(eye);
    for (const [r, dy, tilt2, y0] of [[1, 0.0, -0.16, 1], [1, 0.0, 0.10, -1]]) K.put(E, M.skin, placed(skin(sg(26), sg(10), (u, v) => { const a = PI * (0.02 + 0.96 * u), b = v * TAU, w = 0.0088 * Math.sin(PI * (0.06 + 0.88 * u)) ** 0.6 + 0.002; return [Math.cos(a) * (0.0365 + w * Math.cos(b)), y0 * (Math.sin(a) * (0.0300 + w * Math.cos(b)) + 0.001), 0.0225 + 0.0135 * Math.sin(a) * 0.4 + w * Math.sin(b) * (y0 > 0 ? -1 : -1) * -y0]; }), [0, dy, 0], [tilt2 * r * 0.4, 0, 0]));
    for (const [x, l] of [[-0.012, 0.034], [0.014, 0.024]]) K.put(E, M.skin, pipe(through([[x * sd, 0.036, 0.012], [x * sd * 1.2, 0.036 + l * 0.6, 0.012], [x * sd * 1.9, 0.036 + l, 0.004]], 5), { radius: (t) => 0.0078 * (1 - 0.86 * t) * (1 - 0.0 * t) + 0.0004, seg: sg(10) }));
  }
  const F = through([[0.066, 0.020, 0.040], [0.088, 0.010, 0.060], [0.098, -0.004, 0.080], [0.099, -0.012, 0.092]], 6); K.put(mantle, M.skin, pipe([...F, [0.0988, -0.0116, 0.0905], [0.0975, -0.0040, 0.080]], { radius: (t) => (t > 0.94 ? 0.007 : t > 0.88 ? 0.0105 : 0.0205 - 0.0075 * t), seg: sg(18) }, [0, 1, 0]));
  // small horns that stand on its hide
  let grain = 5; const seedy = () => (grain = (grain * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (lite ? 9 : 26); i++) { const y = full * (0.34 + 0.52 * seedy()), th = PI / 2 + (0.5 + 2.6 * seedy()) * (i % 2 ? 1 : -1), r = 0.0035 + 0.0045 * seedy(), p = hide(y, th, -0.002), o = hide(y, th, r * 1.3), m = hide(y + r * 1.2, th, r * 2.4); K.put(mantle, M.skin, pipe(through([p, o, m], 3), { radius: (t) => r * (1 - 0.88 * t * t), seg: sg(10) })); }
  const fins = []; if (look.mantle === 'fins') {
    // two fins, high on its sides: thin, and always moving
    for (const sd of [1, -1]) { const f = node(mantle, dome(0.225, sd > 0 ? 0.12 : PI - 0.12, -0.008)); f.rotation.set(0.1, 0, 0); const g = skin(sg(30), sg(14), (u, v) => { const a = u * PI, w = Math.sin(a) ** 0.7; return [sd * 0.105 * v * w * (1 + 0.05 * Math.cos(a * 9) * v), 0.092 * Math.cos(a) * (1 - 0.15 * v) + 0.02 * v * w, -0.022 * v * v + 0.006 * v * Math.sin(a * 6)]; }, { round: false }); K.own(f, g, K.mat(seaStuff({ color: main, second, thin: true, lite }))); fins.push({ f, sd }); }
  } else if (look.mantle === 'crown') {
    // a ring of horns round its top, each with a light at its tip
    for (let i = 0; i < 7; i++) { const th = PI / 2 + i * TAU / 7, a = dome(top + 0.30 * crown, th, -0.004), b = dome(top + 0.42 * crown, th, 0.030), c = dome(top + 0.80 * crown, th, 0.062), e = dome(top + 0.95 * crown, th, 0.060); K.put(mantle, M.skin, pipe(through([a, b, c, e], 6), { radius: (t) => 0.0165 * (1 - 0.72 * t), seg: sg(14) })); K.put(mantle, M.mark, placed(ball([0.0062, 0.0062, 0.0062], sg(12)), e)); }
  }
  // ── its marks: light of its second colour, on the mantle
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spot = (y, th, r) => K.put(mantle, M.mark, placed(ball([r, r, r], sg(12)), hide(y, th, -0.25 * r)));
  const line = (pts) => K.put(mantle, M.mark, pipe(pts, { radius: () => 0.0021, seg: sg(8) }));
  if (look.marks === 'spots') {
    for (let i = 0; i < 38; i++) { const high = i < 24; spot(full * (high ? 0.45 + 0.55 * rnd() : 0.06 + 0.3 * rnd()), PI / 2 + (rnd() - 0.5) * (high ? 3.6 : 2.4), 0.0032 + 0.0045 * rnd() * rnd()); }
  } else if (look.marks === 'rings') {
    for (let i = 0; i < 10; i++) { const y = full * (0.3 + 0.6 * rnd()), th = PI / 2 + (rnd() - 0.5) * 4.6, r = 0.011 + 0.009 * rnd(); line(Array.from({ length: 25 }, (_, k) => hide(y + r * Math.sin(k * TAU / 24), th + r * Math.cos(k * TAU / 24) / 0.11, 0.0008))); }
  } else if (look.marks === 'bands') {
    for (const f of [0.5, 0.72, 0.94]) for (const o of [-0.006, 0.006]) line(Array.from({ length: 49 }, (_, k) => { const a = PI / 2 + 1 + (TAU - 2) * k / 48; return hide(top * f + o + 0.006 * Math.sin(a * 6), a, 0.0008); }));
  } else if (look.marks === 'stars') {
    for (let i = 0; i < 13; i++) {
      const y = full * (0.25 + 0.65 * rnd()), th = PI / 2 + (rnd() - 0.5) * 4.6, r = 0.009 + 0.006 * rnd(), turn = rnd() * PI;
      for (let k = 0; k < 3; k++) { const a = turn + k * PI / 3, dy = r * Math.sin(a), dth = r * Math.cos(a) / 0.11; line([hide(y - dy, th - dth, 0.0008), hide(y, th, 0.0014), hide(y + dy, th + dth, 0.0008)]); }
    }
  }

  // ── what it wears round its neck: it rests behind and hangs in front
  const glassy = look.collar === 'glass', collar = node(body, glassy ? [0, 0.108, 0.016] : [0, 0.09, 0.012]), round = (r, y, n = 73) => Array.from({ length: n }, (_, i) => { const a = i * TAU / (n - 1); return [r * Math.cos(a), y, r * Math.sin(a)]; });
  collar.rotation.x = glassy ? 0.3 : 0.16;
  if (glassy) {
    // a ring marked off in degrees, three clasps on it, and a bowl of glass standing in it, its lip a thread of light
    K.put(collar, M.brass, hoop(0.139, 0.0075, [1, 1], sg(72))); const d = K.own(collar, degrees(0.1475, 0.0075, 0.0035, 120), M.brass); d.rotation.x = PI / 2;
    for (const a of [PI / 2, PI / 2 + TAU / 3, PI / 2 - TAU / 3]) { const at = [0.150 * Math.cos(a), 0, 0.150 * Math.sin(a)], turn = [0, PI / 2 - a, 0]; K.put(collar, M.brass, placed(new THREE.TorusGeometry(0.0125, 0.0032, 10, sg(28)), at, turn)); K.put(collar, M.mark, placed(ball([0.0062, 0.0062, 0.0045], sg(14)), at, turn)); }
    const g = K.own(collar, new THREE.LatheGeometry([[0.137, 0.004], [0.150, 0.016], [0.159, 0.034], [0.161, 0.052], [0.157, 0.068]].map(([x, y]) => new THREE.Vector2(x, y)), sg(72)), K.mat(glassStuff({ lite }))); g.renderOrder = 2; thread(collar, round(0.157, 0.068), 0.0014);
  } else if (look.collar === 'woven') {
    // pleated linen, wound round and round, and a gold clasp
    K.own(collar, sheet(sg(90), sg(22), (u, v) => { const a = u * TAU, b = -v * TAU, r = 0.024 + 0.003 * Math.sin(a * 3 + b); return [Math.cos(a) * (0.120 * kw + r * Math.cos(b)), 0.85 * r * Math.sin(b), Math.sin(a) * (0.120 * kw + r * Math.cos(b))]; }, { round: true, pleat: 9 }), K.mat(clothStuff({ color: '#e4d9c2', second: '#c9b48c', weave: 'linen', pleat: 1, side: THREE.DoubleSide, lite }))); K.put(collar, M.brass, placed(new THREE.TorusGeometry(0.019, 0.0042, 10, sg(32)), [0, 0, 0.142 * kw + 0.004]));
  } else if (look.collar === 'shells') {
    // fans of glaze and small beads of gold, turn about
    K.put(collar, M.brass, hoop(0.122 * kw, 0.0028, [1, 1], sg(64))); const pearl = K.mat(plateStuff({ color: '#efe4cf', lite }));
    for (let i = 0; i < 14; i++) { const a = PI / 2 + i * TAU / 14, l = 0.036 + 0.010 * Math.max(0, Math.cos(a - PI / 2)), g = skin(sg(22), sg(10), (u, v) => { const e = (u - 0.5) * 1.5, r = l * v * (1 + 0.05 * Math.cos(e * 22) * v); return [Math.sin(e) * r, -Math.cos(e) * r, 0.007 * Math.sin(PI * Math.min(1, v * 0.9 + 0.05)) * Math.cos(e) + 0.0014 * Math.cos(e * 22) * v]; }, { round: false }), h = skin(sg(22), 2, (u, v) => { const e = (0.5 - u) * 1.5, r = l * (1 + 0.05 * Math.cos(e * 22)) * v; return [Math.sin(e) * r, -Math.cos(e) * r, -0.001]; }, { round: false }), at = [0.126 * kw * Math.cos(a), 0, 0.126 * kw * Math.sin(a)]; for (const x of [g, h]) K.put(collar, pearl, placed(x, at, [-0.34, PI / 2 - a, 0])); const b = a + TAU / 28; K.put(collar, M.brass, placed(ball([0.0075, 0.0075, 0.0075], sg(14)), [0.128 * kw * Math.cos(b), -0.002, 0.128 * kw * Math.sin(b)])); }
  } else if (look.collar === 'torque') {
    // twisted gold, open in front, a knob of light at each end
    const n = lite ? 65 : 129, C = (i) => { const a = PI / 2 + 0.5 + i * (TAU - 1) / (n - 1); return [Math.cos(a), Math.sin(a)]; };
    for (let k = 0; k < 3; k++) K.put(collar, M.brass, pipe(Array.from({ length: n }, (_, i) => { const [c, e] = C(i), w = i * 0.34 * (128 / (n - 1)) + k * TAU / 3, r = 0.125 * kw + 0.0062 * Math.cos(w); return [c * r, 0.0062 * Math.sin(w), e * r]; }), { radius: () => 0.0066, seg: sg(10) }, [0, 1, 0]));
    for (const i of [0, n - 1]) { const [c, e] = C(i), p = [c * 0.125 * kw, 0, e * 0.125 * kw]; K.put(collar, M.brass, placed(ball([0.0175, 0.0175, 0.0175], sg(22)), p)); K.put(collar, M.mark, placed(ball([0.007, 0.007, 0.005], sg(14)), [p[0] + 0.004 * c, 0, p[2] + 0.0155])); }
  }

  felt.capsule(body, [0, -0.05, 0], body, [0, 0.1, 0], 0.11 * kw); felt.capsule(body, [0, -0.1, 0], body, [0, -0.6, 0], 0.12 * kw);

  // ── the six it stands on. Each is laid in the world's numbers, every frame.
  // how thick an arm is, from the body (0) to its end (1): it thins slowly down to the floor, and over the
  // last of it (TIP) to a point. An arm that ends as thick as a finger looks cut off (15 Nov 2026).
  const R0 = 0.085 * kw, RY = 0.02, thick = (x) => kt * (0.007 + 0.038 * (1 - x) ** 0.55) * fine(x), RG = thick(0.72), END = ROLL[0] * kt;
  const N = lite ? 40 : 60, SG = lite ? SEG : 18;
  const L = 1.03 * Math.hypot(H + RY - RG, C.c.ring - R0) + A.spare;
  const ms = Float32Array.from({ length: N }, (_, i) => L * along(i / (N - 1))), rs = ms.map((m) => thick(m / L));
  const legs = Array.from({ length: C.c.arms }, (_, i) => {
    const a = (i + 0.5) * TAU / C.c.arms, t = skinned(tube(N, { seg: SG, radius: (u) => thick(along(u)) }), SG, ms, rs);
    K.own(group, t.geo, M.arm, { cull: false });
    return { t, lx: Math.sin(a), lz: Math.cos(a), sc: Math.cos(SPLAY * Math.sin(2 * a)), ss: Math.sin(SPLAY * Math.sin(2 * a)), d: [0, 0], T: [0, -1, 0], set: false, at: i * 1.9, F: new Float32Array(N * 3), Q: new Float32Array(N * 3), P: null };
  });
  // the web (one of its choices): skin from each arm to the next, down the first half of them; its hem is
  // higher between two arms than at them. Laid from where the arms are, every frame.
  const WR = lite ? 17 : 26, WC = 3, web = A.web ? new THREE.BufferGeometry() : null;
  if (web) {
    const n = legs.length * WR * WC, uv = new Float32Array(n * 2), idx = [];
    for (let g = 0; g < legs.length; g++) for (let r = 0; r < WR; r++) for (let c = 0; c < WC; c++) {
      const o = (g * WR + r) * WC + c;
      uv[o * 2] = c * 0.09 / TILE.skin; uv[o * 2 + 1] = ms[r] / TILE.skin;
      if (r < WR - 1 && c < WC - 1) idx.push(o, o + WC, o + 1, o + 1, o + WC, o + WC + 1);
    }
    web.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); web.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    web.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); web.setIndex(idx);
    K.own(group, web, K.mat(seaStuff({ color: main, second, thin: true, lite })), { cull: false });
  }
  function webbed() {
    const p = web.attributes.position.array;
    for (let g = 0; g < legs.length; g++) {
      const a = legs[g].P, b = legs[(g + 1) % legs.length].P;
      for (let r = 0; r < WR; r++) {
        // between them, it is as far along as 0.8 of the way: a hem that rises
        const o = ((g * WR + r) * WC) * 3, m = 0.8 * r, m0 = Math.floor(m), f = m - m0, i0 = m0 * 3, i1 = Math.min(WR - 1, m0 + 1) * 3;
        for (let k = 0; k < 3; k++) {
          p[o + k] = a[r * 3 + k]; p[o + 6 + k] = b[r * 3 + k];
          p[o + 3 + k] = 0.5 * (a[i0 + k] + (a[i1 + k] - a[i0 + k]) * f + b[i0 + k] + (b[i1 + k] - b[i0 + k]) * f);
        }
      }
    }
    web.attributes.position.needsUpdate = true; web.computeVertexNormals();
  }
  // the way down from the body to where it meets the floor, measured (a curve, in so many pieces)
  const BZ = 16, bx = new Float32Array(BZ + 1), by = new Float32Array(BZ + 1), bz = new Float32Array(BZ + 1), bl = new Float32Array(BZ + 1);
  // On the floor: from the body (R, leaving it along rd) down to G, and the rest of its length rolled up
  // from there in the way `d` points: tighter toward its end. A reach unrolls it; past its length it stretches.
  function planted(leg, tip, R, rd, out) {
    const gx = tip.x, gy = tip.y + RG + FLOOR, gz = tip.z, dx = leg.d[0], dz = leg.d[1];
    const D = Math.hypot(gx - R[0], gy - R[1], gz - R[2]), k1 = 0.6 * D, k2 = Math.min(0.14, 0.3 * D);
    const ax = R[0] + rd[0] * k1, ay = R[1] + rd[1] * k1, az = R[2] + rd[2] * k1, cx = gx - dx * k2, cz = gz - dz * k2;
    let len = 0;
    for (let k = 0; k <= BZ; k++) {
      const u = k / BZ, v = 1 - u, b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u;
      bx[k] = b0 * R[0] + b1 * ax + b2 * cx + b3 * gx; by[k] = b0 * R[1] + b1 * ay + (b2 + b3) * gy; bz[k] = b0 * R[2] + b1 * az + b2 * cz + b3 * gz;
      if (k) len += Math.hypot(bx[k] - bx[k - 1], by[k] - by[k - 1], bz[k] - bz[k - 1]);
      bl[k] = len;
    }
    const stretch = Math.max(1, (len + 0.07) / L);
    let k = 1, th = 0, px = gx, py = gy, pz = gz, was = len;
    for (let i = 0; i < N; i++) {
      const a = ms[i] * stretch, o = i * 3;
      if (a <= len) {
        while (k < BZ && bl[k] < a) k++;
        const f = (a - bl[k - 1]) / Math.max(1e-9, bl[k] - bl[k - 1]);
        out[o] = bx[k - 1] + (bx[k] - bx[k - 1]) * f; out[o + 1] = by[k - 1] + (by[k] - by[k - 1]) * f; out[o + 2] = bz[k - 1] + (bz[k] - bz[k - 1]) * f;
      } else {
        const ds = a - was, bend = ds / (END + ROLL[1] * Math.max(0, L - 0.5 * (a + was) / stretch)), tm = th + bend / 2, c = ds * Math.cos(tm);
        px += c * dx; py += ds * Math.sin(tm); pz += c * dz; th += bend; was = a;
        out[o] = px; out[o + 1] = py; out[o + 2] = pz;
      }
    }
  }
  // Loose: from the body, turning from the way it leaves it to the way it trails (leg.T); a wave runs down
  // it, and its end is rolled outward (toward n).
  function loose(leg, R, rd, nx, ny, nz, wave, t, out) {
    const T = leg.T;
    let px = R[0], py = R[1], pz = R[2];
    out[0] = px; out[1] = py; out[2] = pz;
    for (let i = 1; i < N; i++) {
      const x = ms[i] / L, ds = ms[i] - ms[i - 1], e = smooth(0, 0.3, x), o = i * 3;
      let ux = rd[0] + (T[0] - rd[0]) * e, uy = rd[1] + (T[1] - rd[1]) * e, uz = rd[2] + (T[2] - rd[2]) * e, l = Math.hypot(ux, uy, uz) || 1;
      ux /= l; uy /= l; uz /= l;
      const q = nx * ux + ny * uy + nz * uz;
      let mx = nx - q * ux, my = ny - q * uy, mz = nz - q * uz; l = Math.hypot(mx, my, mz) || 1; mx /= l; my /= l; mz /= l;
      const end = sat((x - 0.62) / 0.38), turn = wave * x * Math.sin(t - 7 * x + leg.at) + 3.6 * end * end, c = Math.cos(turn), s = Math.sin(turn);
      px += ds * (c * ux + s * mx); py += ds * (c * uy + s * my); pz += ds * (c * uz + s * mz);
      if (py < rs[i] + FLOOR) py = rs[i] + FLOOR;
      out[o] = px; out[o + 1] = py; out[o + 2] = pz;
    }
  }

  // ── the two that hang at its sides: chains, drawn as arms
  const hang = [1, -1].map((sd) => {
    const c = cloth({ anchor: body, cols: 1, rows: 10, top: [[sd * 0.098 * kw, 0.028, 0.012]], dir: (_, r) => [sd * (0.34 - 0.07 * r), -1, 0.06], len: 0.062, stiff: 0.3, gravity: 5 });
    const slim = (u) => kt * (0.005 + 0.024 * (1 - u) ** 0.8) * fine(u), HN = lite ? 11 : 31, far = Float32Array.from({ length: HN }, (_, i) => (0.62 * i) / (HN - 1)), fat = far.map((m) => slim(Math.min(1, m / 0.62)));
    const t = skinned(tube(HN, { seg: lite ? 7 : 14, radius: slim }), lite ? 7 : 14, far, fat), link = { cloth: c, stiff: 0.3 };
    K.own(group, t.geo, M.arm, { cull: false }); cloths.push(link);
    return { c, t, sd, link, fine: new Float32Array(3 * HN), n: HN };
  });

  // ── how it carries itself
  const R = [0, 0, 0], rd = [0, 0, 0], pose = { falls: [], speed: 0, state: 'crawl' };
  const skins = []; K.each((m) => { if (m.userData.figure?.uMood) skins.push(m.userData.figure); }); let glance = 0, wink = 3, ex = 0, ey = 0;
  let t = 0, stream = 0, ride = H, crouch = 0, pitch = 0, bank = 0, was = null, beat = 0, yaw = 0, heard = 0;
  const self = {
    group, scale: 1, world: held.world, capsule: felt.capsule, shapes: felt.shapes,
    land(speed) { crouch = Math.min(0.25, Math.max(crouch, 0.04 * speed)); },
    // One frame: where its tips are (the crawl), how it holds itself, and every arm laid. Answers the pose,
    // with `falls`: where a tip came down this frame, in the world ([x, z]).
    step(b, dt, at) {
      held.moved(at, dt);
      stepCrawl(C, b, at, dt);
      t += dt;
      const st = C.state, off = st !== 'crawl', hv = Math.hypot(b.v[0], b.v[2]), k = (r) => 1 - Math.exp(-r * dt), cs = Math.cos(b.yaw), sn = Math.sin(b.yaw);
      stream += ((off ? 1 : 0) - stream) * k(10); if (Math.abs(stream - (off ? 1 : 0)) < 0.002) stream = off ? 1 : 0;
      crouch *= Math.exp(-8 * dt);
      const jet = st === 'jet' || st === 'dash' ? 1 : st === 'fly' ? smooth(2, 13, hv) : 0;
      ride += ((st === 'jet' ? 0.46 : st === 'dash' ? 0.52 : st === 'crawl' ? H - 0.07 * Math.min(1, C.speed / 2.5) : H) - ride) * k(9);
      pitch += ((st === 'air' ? 0.1 : jet ? 1.3 * jet : Math.min(0.15, 0.05 * C.speed)) - pitch) * k(8);
      if (was !== null && dt > 0) { let d = b.yaw - was; d -= TAU * Math.round(d / TAU); bank += (Math.min(0.32, Math.max(-0.32, (d / dt) * C.speed * 0.045)) - bank) * k(7); }
      was = b.yaw;
      // a jet is a beat: the arms part as it draws in, and close as it drives
      beat += dt * TAU * 1.6 * jet; const part = jet * (0.5 - 0.5 * Math.cos(beat)), breath = Math.sin(1.3 * t);
      rig.position.set(at[0], at[1], at[2]); rig.rotation.y = b.yaw; yaw = b.yaw;
      tilt.position.y = ride - crouch + 0.006 * breath * (1 - stream); tilt.rotation.set(pitch, 0, -bank);
      mantle.rotation.x = LEAN * (1 - 0.85 * jet); mantle.scale.set(1 + 0.012 * breath + 0.05 * part, 1 - 0.008 * breath - 0.03 * part, 1 + 0.012 * breath + 0.05 * part);
      // its colours, its eyes: they go to one thing and then another, and to whoever has come; now and then they shut
      if (t > glance) { glance = t + 0.9 + 2.4 * Math.abs(Math.sin(t * 7.3)); ex = b.look ? 0 : 0.22 * Math.sin(t * 5.1); ey = 0.08 * Math.sin(t * 3.3); } if (t > wink + 0.28) wink = t + 2.5 + 4 * Math.abs(Math.sin(t * 3.7));
      const EU = M.eye.userData.figure, say = b.speaks || 0; EU.uGaze.value.x += (ex + 0.3 * (b.look || 0) - EU.uGaze.value.x) * k(16); EU.uGaze.value.y += (ey - EU.uGaze.value.y) * k(16); EU.uShut.value = t > wink ? Math.sin(PI * (t - wink) / 0.28) ** 2 : 0.0; mantle.rotation.y += ((b.look || 0) * 0.6 - mantle.rotation.y) * k(5); mantle.rotation.z = 0.03 * Math.sin(0.6 * t) * (1 - stream) + 0.05 * say * Math.sin(2.3 * t);
      for (const m of skins) { m.uT.value = t * (1 + 0.8 * jet); m.uMood.value = Math.max(jet, say * (0.5 + 0.5 * Math.sin(5 * t))); } M.mark.emissiveIntensity = 0.72 + 0.3 * Math.sin(1.1 * t) + 0.8 * say * Math.max(0, Math.sin(6 * t)); for (const f of fins) f.f.rotation.y = -f.sd * (0.25 + 0.35 * Math.sin(2.2 * t - 0.6) + 0.5 * jet);
      rig.updateMatrixWorld(true);

      const e = body.matrixWorld.elements, fall = st === 'air' ? sat(-b.v[1] / 7) : 0, flow = sat(hv / 7), ux = hv > 1e-6 ? b.v[0] / hv : 0, uz = hv > 1e-6 ? b.v[2] / hv : 0;
      for (let i = 0; i < legs.length; i++) {
        const leg = legs[i], tip = C.tips[i], lx = leg.lx, lz = leg.lz, ox = lx * cs + lz * sn, oz = -lx * sn + lz * cs;          // (ox, oz): outward from the body, on the floor
        const x = R0 * lx, z = R0 * lz, qx = 0.1 * lx, qz = 0.1 * lz, ql = Math.hypot(qx, 1, qz);
        R[0] = e[0] * x + e[4] * RY + e[8] * z + e[12]; R[1] = e[1] * x + e[5] * RY + e[9] * z + e[13]; R[2] = e[2] * x + e[6] * RY + e[10] * z + e[14];
        rd[0] = (e[0] * qx - e[4] + e[8] * qz) / ql; rd[1] = (e[1] * qx - e[5] + e[9] * qz) / ql; rd[2] = (e[2] * qx - e[6] + e[10] * qz) / ql;
        // the roll at the floor points the way the arm reached; it is turned only while the tip is up
        if (!tip.down || !leg.set) {
          const hx = tip.x - R[0], hz = tip.z - R[2], hl = Math.hypot(hx, hz), w = hl > 1e-6 ? 1.2 * Math.min(1, hl / 0.25) / hl : 0;
          let dx = ox + hx * w, dz = oz + hz * w; const dl = Math.hypot(dx, dz) || 1;
          [dx, dz] = [(dx * leg.sc + dz * leg.ss) / dl, (dz * leg.sc - dx * leg.ss) / dl];          // turned toward its side of the body
          const g = leg.set ? k(12) : 1; dx = leg.d[0] + (dx - leg.d[0]) * g; dz = leg.d[1] + (dz - leg.d[1]) * g;
          const l = Math.hypot(dx, dz) || 1; leg.d[0] = dx / l; leg.d[1] = dz / l;
        }
        // the way a loose arm trails: back along the way it goes, and down; spread when it falls or draws in
        const spread = 0.1 + 0.8 * fall + 0.3 * part, g = leg.set ? k(9) : 1, T = leg.T;
        let tx = -1.25 * flow * ux + spread * ox, ty = -(1 - 0.9 * flow) * (1 - 0.6 * fall), tz = -1.25 * flow * uz + spread * oz; const tl = Math.hypot(tx, ty, tz) || 1;
        T[0] += (tx / tl - T[0]) * g; T[1] += (ty / tl - T[1]) * g; T[2] += (tz / tl - T[2]) * g;
        leg.set = true;
        if (stream < 1) planted(leg, tip, R, rd, leg.F);
        if (stream > 0) {
          const nl = Math.hypot(ox, 0.35, oz);
          loose(leg, R, rd, ox / nl, 0.35 / nl, oz / nl, 0.25 + 0.2 * jet, 1.6 * TAU * t, leg.Q);
          if (stream < 1) for (let j = 0; j < N * 3; j++) leg.F[j] += (leg.Q[j] - leg.F[j]) * stream;
        }
        leg.P = stream < 1 ? leg.F : leg.Q;
        leg.t.set(leg.P, [-ox, 0, -oz]);
      }
      if (web) webbed();
      for (const a of hang) a.link.stiff = 0.3 - 0.2 * stream;
      pose.falls.length = 0; pose.speed = C.speed; pose.state = st;
      for (const f of C.falls) if (heard++ % 2 === 0) pose.falls.push([f[0], f[1]]);          // every other one rings the water: six tips are many
      return pose;
    },
  };
  held.world.push({ shift(dx, dy, dz) { shiftCrawl(C, dx, dz); } });

  K.build();
  // what it holds, it holds in the tip of the arm that hangs at its right: that arm reaches up and its tip is held where
  // a hand would be (out to the side and ahead of where it hangs from; put out along the aim when the fight asks), its
  // frame a hand's (fingers ahead, thumb up). Holding nothing (struck down), the arm hangs free again.
  const tip = new THREE.Group(); group.add(tip);
  // the chain's eleven points, and the curve through them
  const eased = ({ c, fine: F, n }) => { const P = c.points, m = P.length / 3; if (n === m) return P; for (let i = 0; i < n; i++) { const x = (i * (m - 1)) / (n - 1), j = Math.min(m - 2, Math.floor(x)), f = x - j, A = 3 * Math.max(0, j - 1), B = 3 * j, C2 = B + 3, D = 3 * Math.min(m - 1, j + 2); for (let k = 0; k < 3; k++) F[3 * i + k] = 0.5 * (2 * P[B + k] + (P[C2 + k] - P[A + k]) * f + (2 * P[A + k] - 5 * P[B + k] + 4 * P[C2 + k] - P[D + k]) * f * f + (3 * P[B + k] - P[A + k] - 3 * P[C2 + k] + P[D + k]) * f * f * f); } return F; };
  const tf = new THREE.Vector3(), tu = new THREE.Vector3(), tx = new THREE.Vector3(), tm = new THREE.Matrix4(), ta = new THREE.Vector3();
  const fig = bodyOf(self, K, {
    eye: H + 0.21, cloths, at: tip,
    frame() {
      const c = hang[1].c, P = c.points, last = P.length / 3 - 1, h = self.hold, held = h && (h.carry > 0.05 || h.reach > 0.05);
      tf.set(Math.sin(yaw), 0, Math.cos(yaw));
      if (h && h.reach > 0 && h.aim) tf.lerp(tu.set(h.aim[0], h.aim[1], h.aim[2]).normalize(), h.reach).normalize();
      if (held) {
        // from where the arm hangs: 0.22 m out to the right, 0.3 ahead (or along the aim) and 0.28 down
        ta.set(P[0] - Math.cos(yaw) * 0.22 + tf.x * 0.3, P[1] - 0.28 + tf.y * 0.3, P[2] + Math.sin(yaw) * 0.22 + tf.z * 0.3);
        c.pin(last, ta.x, ta.y, ta.z);
      } else ta.set(P[last * 3], P[last * 3 + 1], P[last * 3 + 2]);
      for (const a of hang) a.t.set(eased(a), [-a.sd * Math.cos(yaw), 0, a.sd * Math.sin(yaw)]);          // their suckers face the body
      tip.position.copy(ta);
      tu.set(0, 1, 0).addScaledVector(tf, -tf.y).normalize(); tx.crossVectors(tf.negate(), tu); tf.negate();
      tm.makeBasis(tx, tf.clone().negate(), tu); tip.quaternion.setFromRotationMatrix(tm);
    },
  });
  return fig;
}
