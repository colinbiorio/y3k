// wear.js — WHAT THEY WEAR. Five ways for whoever plays (a coat, a cloak, a wrap, a suit, a jacket), and everyday clothes
// for the people of the town (../folk.js bodyOfWords), all cut with ./garb.js. One hand made them all: finely pleated linen
// the colour of bone next to the skin, dyed wool over it, a collar like a horizon, and one thread of gold light that runs
// from the corner of the eye to the hem. 974 BC, and the year three thousand after it.
import * as THREE from 'three';
import { ss } from './flesh-read.js';
import { clothStuff, shellStuff, horizonStuff, plateStuff } from './stuffs.js';

const PI = Math.PI, GOLD = '#d2a24c';
const shade = (c, k) => { const a = new THREE.Color(c), h = {}; a.getHSL(h); return new THREE.Color().setHSL(h.h, h.s, Math.min(0.97, Math.max(0.01, h.l * (1 + k)))); };
const hash = (a) => { const s = Math.sin(a * 91.7) * 43758.5; return s - Math.floor(s); };

// t: a tailor (./garb.js); c: { rig, lite, dye, thread (its material), at(name) }
export function dress(t, kind, c) {
  const BONE = c.linen || '#e4d9c2';                     // the linen next to the skin: the colour of bone, or their own
  const { rig, lite, thread, shape } = c, { legs, arms, hips, torso } = rig, at = shape.at, HIP = [0, 0.96, 0], CHEST = at('spine'), dye = c.dye, arm = at('armL'), fore = arm[1] - at('foreL')[1], wrist = arm[1] - at('handL')[1];
  const both = THREE.DoubleSide, wool = (color, o = {}) => clothStuff({ color, second: shade(color, -0.35), weave: 'wool', lite, ...o }), linen = (color = BONE, o = {}) => clothStuff({ color, second: shade(color, -0.12), weave: 'linen', lite, ...o }), hide = (color, o = {}) => clothStuff({ color, second: shade(color, -0.3), weave: 'hide', roughness: 0.62, lite, ...o });
  // where cloth is: over the chest and as far down the arm as `sleeve`; `neck` how far from the neck it begins, `v` how low it opens in front
  const top = ({ neck = 0.078, sleeve = 0, low = 1.0, v = null, wide = 0.42, open = null }) => (q) => {
    if (q.hand > 0.5) return -0.05; let e = q.neck - neck; if (sleeve) { if (q.arm > 0.5) e = Math.min(e, sleeve - q.d); } else e = Math.min(e, bare(q)); if (q.arm <= 0.5) e = Math.min(e, q.y - low);
    if (q.z > 0 && q.arm < 0.5) { if (v) e = Math.min(e, (q.ax - (q.y - v) * wide) * 0.92); if (open) e = Math.min(e, q.ax - open(q.y)); } return e;
  };
  // a sleeve's hole where there is no sleeve: a plane at the top of the shoulder, and the arm's own beginning below it
  const bare = (q) => { const k = ss(0.03, 0.09, q.d), a = arm[0] - 0.022 - q.ax; return a + ((0.42 - q.arm) * 0.1 - a) * k; };
  const folds = (q) => 0.0035 * Math.sin(q.d * 95 + q.a * 1.7 + q.s) * Math.exp(-(((q.d - fore) / 0.07) ** 2)) + 0.003 * Math.sin(q.d * 120 + q.a * 1.1) * ss(wrist - 0.12, wrist - 0.02, q.d), kneeY = at('shinL')[1], knees = (q) => 0.005 * Math.sin(q.y * 88 + q.a * 1.4 + q.s) * Math.exp(-(((q.y - kneeY) / 0.10) ** 2));
  const trousers = (color, { low = 0.12, loose = 0.012, mat = null } = {}) => t.wear({ mat: mat || linen(color, { uneven: 1.2 }), edge: (q) => (q.arm > 0.4 ? -0.05 : Math.min(1.075 - q.y, q.y - low)), off: (q) => 0.006 + loose * ss(1.0, 0.8, q.y) * ss(0.2, 0.42, q.y) + knees(q), soft: 6, hide: 0.03 });
  // strips of linen wound from the ankle to under the knee
  const wound = (color, hi = 0.46) => { const l = t.wear({ mat: linen(color, { pleat: 1 }), edge: (q) => (q.leg < 0.5 ? -0.05 : Math.min(hi - q.y, q.y - 0.07)), off: (q) => 0.002 + 0.009 * ss(0.14, 0.2, q.y), soft: 2, pleat: (q) => q.y * 34 + 0.16 * q.a, trim: { r: 0.004 } }); return l; };
  // a boot of soft hide, a sole under it; or a sole and straps
  const boot = (color, hi = 0.2) => { t.wear({ mat: hide(color), edge: (q) => (q.leg < 0.5 ? -0.05 : hi + 0.012 * Math.cos(q.a) - q.y), off: (q) => 0.0055 + 0.006 * ss(0.08, hi, q.y) + 0.002 * Math.sin(q.y * 130 + q.a) * ss(0.07, 0.12, q.y), soft: 5, shape: (q, P, o) => { P[o + 1] = Math.max(0.006, P[o + 1]); }, trim: { r: 0.0045 } }); sole(shade(color, -0.55)); };
  const sole = (color) => t.wear({ mat: hide(color, { roughness: 0.8 }), edge: (q) => (q.leg < 0.5 ? -0.05 : 0.026 - q.y), off: 0.0095, soft: 5, solid: false, shape: (q, P, o) => { P[o + 1] = Math.max(0.0, Math.min(0.026, P[o + 1])); }, trim: { r: 0.0036 } });
  const sandal = (color) => { sole(color); const m = hide(color); t.wear({ mat: m, solid: false, off: 0.004, soft: 1, edge: (q) => (q.leg < 0.5 ? -0.05 : Math.max(0.008 - Math.abs(q.z - 0.118 + 0.25 * (q.y - 0.03)), 0.0065 - Math.abs(q.y - 0.105 - 0.12 * q.z), q.y < 0.1 ? 0.006 - Math.abs(q.z - 0.02 + 0.5 * (q.y - 0.06)) : -1)), trim: { r: 0.0016 } }); };
  const sash = (color, y0 = 1.045, y1 = 1.112, off = 0.022) => t.wear({ mat: linen(color, { pleat: 1 }), edge: (q) => (q.arm > 0.4 ? -0.05 : Math.min(q.y - y0 + 0.008 * Math.cos(q.a), y1 - q.y - 0.006 * Math.cos(q.a))), off, soft: 8, pleat: (q) => (q.y - y0) * 75 + 0.35 * Math.cos(q.a), trim: { r: 0.0035 }, hide: 0.022 });
  // the horizon: from the neck out over the shoulders, broad in front
  const horizon = ({ out = 0.172, off = 0.021, inlay = '#2b5a68', color } = {}) => { const reach = (q) => out * (0.80 + 0.20 * Math.cos(q.t) ** 2), inner = 0.080, l = t.wear({ mat: horizonStuff({ inlay, color, wide: out - inner, lite }), edge: (q) => (q.head > 0.4 || q.hand > 0 ? -0.05 : Math.min(reach(q) - q.neck, q.neck - inner + 0.0001)), off: (q) => off + 0.004 * ss(0.12, 0.08, q.neck), soft: 9, pleat: (q) => Math.min(0.999, Math.max(0, (reach(q) - q.neck) / (reach(q) - inner))), hide: 0.02, trim: { mat: plateStuff({ color: GOLD, metalness: 1, roughness: 0.3, crackle: 0, lite }), r: 0.0026 } }); return l; };
  // a skirt round the hips: `gap` how far it stands open in front (nothing: all the way round)
  const skirt = ({ mat, rows = 8, len = 0.095, gap = 0, y = 1.07, out = 0.02, flare = 0.2, count = 15, gather = 0.012, pleat = 0, cord = null, away = 0.7, stiff = 0.14, tuck = 0, turn = 0, on = hips }) => {
    const closed = !gap, n = closed ? (lite ? 18 : 24) : lite ? 15 : 21, g = t.girth(y, out), ring = (i) => (closed ? (2 * PI * i) / n : turn + gap + ((2 * PI - 2 * gap) * i) / (n - 1)), sway = (i) => (closed ? 0 : i < 4 ? -(1 - i / 4) : i > n - 5 ? 1 - (n - 1 - i) / 4 : 0);
    return t.hang({ on, at: HIP, top: Array.from({ length: n }, (_, i) => { const [x, z] = g(ring(i)); return [x, y, z]; }), rows, len, closed, mat, gather, count, pleat, stiff, cord, tuck, out: (i) => [Math.sin(ring(i)), 0, Math.cos(ring(i))], dir: (i, r) => { const th = ring(i) - away * sway(i) * 0.9, f = (r === 1 ? 0.4 : flare) + 0.08 * Math.abs(sway(i)); return [Math.sin(th) * f, -1, Math.cos(th) * f]; } });
  };
  const limbs = (k = 1) => { for (const l of legs) { rig.capsule(l.hip, [0, 0, 0], l.knee, [0, 0, 0], 0.094 * k); rig.capsule(l.knee, [0, 0, 0], l.ankle, [0, 0, 0], 0.074 * k); } rig.capsule(hips, [-0.07, -0.02, -0.02], hips, [0.07, -0.02, -0.02], 0.128 * k); };
  const ends = (mat, x, y, z, rows = 5, len = 0.06, on = hips, base = HIP, w = 0.034, out = null) => t.hang({ on, at: base, top: [0, 1, 2, 3].map((i) => [x + (i - 1.5) * w * 0.33, y, z - 0.006 * Math.abs(i - 1.5)]), rows, len, mat, gather: 0.005 + 0.06 * w, count: 2.3, stiff: 0.2, pleat: 260, seed: 1 + x * 40, dir: (i, r) => [(i - 1.5) * 0.05, -1, out ? out(r) : 0.05], sx: 4 });
  // which stretch of a layer's edge runs down the front on the left: the gold goes there
  const stretch = (l, on) => { let best = []; for (const { pts } of t.lines(l)) { let run = []; for (const p of [...pts, ...pts]) { if (on(p.p)) { if (!run.includes(p)) run.push(p); } else { if (run.length > best.length) best = run; run = []; } } if (run.length > best.length) best = run; } return best; };
  const belt = (color, off = 0.017) => { t.wear({ mat: hide(color), edge: (q) => (q.arm > 0.4 ? -0.05 : Math.min(q.y - 1.05, 1.088 - q.y)), off, soft: 8, trim: { r: 0.0024 }, solid: false }); after.push(() => clasp(hips, HIP, 0, 1.069 - HIP[1], t.girth(1.069, off + 0.004)(0)[1], 0.017)); };
  const gold = () => c.gold || (c.gold = t.gold = c.K.mat(plateStuff({ color: GOLD, metalness: 1, roughness: 0.3, crackle: 0, lite })));
  // a ring of gold with a bead of light in it, holding something shut
  const clasp = (on, base, x, y, z, r = 0.02) => { const o = c.K.own(on, new THREE.TorusGeometry(r, r * 0.2, 10, 32), gold()); o.position.set(x - base[0], y, z - base[2]); const b = c.K.own(on, new THREE.SphereGeometry(r * 0.42, 14, 10), gold()); b.scale.z = 0.5; b.position.copy(o.position); };
  // a ring worn on an arm (0 the left, 1 the right), so far down it
  const ring = (side, d, tall) => t.wear({ mat: gold(), solid: false, clip: true, edge: (q) => (q.arm < 0.6 || q.hand > 0.5 || (q.x > 0 ? 0 : 1) !== side ? -0.05 : tall - Math.abs(q.d - d)), off: 0.005, soft: 2, trim: { mat: gold(), r: 0.0026 } });
  // a cloak held on the shoulders: it goes out over them, and falls
  const mantle = (mat, rows, len) => { const n = lite ? 15 : 23, gap = 0.62, y0 = 1.505, ringAt = (i) => gap + ((2 * PI - 2 * gap) * i) / (n - 1); const kx = arm[0] / 0.186, big = Math.max(1, t.shape.who.wide * 0.5 + t.shape.who.limb * 0.5), wide = [];
    rig.capsule(torso, [-arm[0], arm[1] - CHEST[1] - 0.012, 0], torso, [arm[0], arm[1] - CHEST[1] - 0.012, 0], 0.086); rig.capsule(torso, [0, 0.10, 0], torso, [0, 0.32, 0], 0.128); for (const a of arms) { rig.capsule(a.shoulder, [0, 0, 0], a.elbow, [0, 0, 0], 0.082 * big); wide.push(rig.capsule(a.elbow, [0, 0, 0], a.hand, [0, 0, 0], 0.074 * big), rig.capsule(a.hand, [0, 0, 0], a.hand, [0, -0.15, 0.02], 0.084 * big)); }                 // (the hand too: a broad one came through)
    // the cloak lies over the tunic's skirt: it feels a body as wide as that skirt, which the skirt itself does not
    wide.push(rig.capsule(hips, [-0.07 * big, -0.10, 0], hips, [0.07 * big, -0.10, 0], 0.185 * big)); for (const l of legs) wide.push(rig.capsule(l.hip, [0, -0.12, 0], l.knee, [0, -0.04, 0], 0.165 * big));
    for (const u of t.cloths) { const step = u.cloth.step; u.cloth.step = (dt, shapes, ...r) => step.call(u.cloth, dt, shapes.filter((x) => !wide.includes(x)), ...r); }
    return t.hang({ on: torso, at: CHEST, top: Array.from({ length: n }, (_, i) => [0.100 * kx * Math.sin(ringAt(i)), y0, 0.004 + 0.092 * Math.cos(ringAt(i))]), rows, len: Array.from({ length: rows }, (_, r) => (r === 0 ? 0.085 : len)), mat, count: 9, gather: 0.020, stiff: 0.17, sx: 5, cord: { at: 'start', mat: thread, r: 0.0019, from: 0.2 }, out: (i) => [Math.sin(ringAt(i)), 0.5, Math.cos(ringAt(i))], dir: (i, r) => { const th = ringAt(i), side = Math.abs(Math.sin(th)), f = r === 1 ? 1 + 2 * side : r === 2 ? 0.5 : 0.1; return [Math.sin(th) * f, r === 1 ? -(1 - 0.85 * side) : -1, Math.cos(th) * f]; } }); };
  // a scarf: wound soft about the neck, its two ends in front
  const scarf = (color, tails = true) => { const m = linen(color, { pleat: 1, side: both }), m2 = tails && linen(color, { pleat: 0.45, side: both, band: 0.004, bandColor: shade(color, -0.4) }); t.wear({ mat: m, solid: false, edge: (q) => (q.arm > 0.5 || q.head > 0.5 ? -0.05 : Math.min(0.108 - q.neck, q.neck + 0.012)), off: (q) => 0.012 + 0.024 * Math.sin(PI * Math.min(1, Math.max(0, (q.neck + 0.012) / 0.12))) + 0.004 * Math.sin(q.neck * 150 + 1.5 * q.a), soft: 10, pleat: (q) => q.neck * 95 + 0.5 * Math.sin(q.a * 2), trim: { r: 0.004 } }); if (tails) { const r = Math.max(t.ahead(0.05, 1.30), t.ahead(0.05, 1.22)) + 0.016; rig.capsule(torso, [-0.05, 0.08, 0], torso, [-0.05, 0.28, 0], r); rig.capsule(torso, [0.06, 0.08, 0], torso, [0.06, 0.28, 0], r); for (const [x, y, n] of [[0.058, 1.462, 7], [0.008, 1.452, 5]]) { const at = (i) => t.ahead(x, y - 0.056 * i) + 0.022, zs = Array.from({ length: n + 1 }, (_, i) => at(i)); ends(m2, x, y, zs[0] + 0.006, n, 0.056, torso, CHEST, 0.066, (r2) => (Math.max(zs[r2], zs[r2 - 1] - 0.02) - zs[r2 - 1]) / 0.056); } } };
  const after = [];                                                                          // what is sewn on once the cloth is made

  if (kind === 'made') c.cut({ after, shade, wool, linen, hide, top, bare, folds, knees, trousers, sash, skirt, mantle, belt, clasp, limbs, ends, stretch, HIP, CHEST, arm, fore, wrist, kneeY });   // another kind's own, by the same tools (./automaton.js)
  else if (kind === 'coat') {
    // a long sleeveless coat of dyed wool, open over pleated linen; wound shins, soft boots
    t.wear({ mat: linen(BONE, { pleat: 1 }), edge: top({ neck: 0.074, sleeve: wrist - 0.035, low: 1.02 }), off: (q) => 0.005 + 0.004 * ss(0.05, 0.2, q.d) * (q.arm > 0.5 ? 1 : 0) + (q.arm > 0.5 ? folds(q) : 0), soft: 3, pleat: (q) => (q.arm > 0.5 ? q.a * 15 : q.t * 34), trim: { r: 0.003 } });
    trousers('#3b332e'); wound('#cdbfa4', 0.44); boot('#8a5c3b', 0.17); const open = (y) => 0.016 + 0.24 * Math.max(0, y - 1.1) ** 1.25;
    const coat = t.wear({ mat: wool(dye), edge: top({ neck: 0.07, low: 1.05, open }), off: 0.0135, soft: 7, trim: { r: 0.0038 } });
    const s = sash('#c9b288', 1.043, 1.108, 0.0235); horizon(); limbs();
    skirt({ mat: wool(dye, { side: both, band: 0.006, bandColor: shade(dye, -0.45) }), rows: 9, len: 0.09, gap: 0.12, y: 1.072, out: 0.017, count: 13, gather: 0.013, cord: { at: 'start', mat: thread, r: 0.0017, from: 0.9 } });
    ends(linen('#c9b288', { side: both, pleat: 1 }), 0.055, 1.07, 0.158, 7, 0.06); ends(linen('#c9b288', { side: both, pleat: 1 }), 0.028, 1.07, 0.162, 5, 0.06);
    after.push(() => { const p = stretch(coat, (q) => q[0] > 0.004 && q[0] < 0.1 && q[2] > 0.03 && q[1] < 1.47 && q[1] > 1.08); if (p.length > 3) t.cord([{ pts: p, closed: false }], thread, { r: 0.0017, lift: 0.0042, run: true }); });
  } else if (kind === 'cloak') {
    // a tunic of pleated linen to the knee, belted in leather; a great cloak of dyed wool from the shoulders to the calves
    t.wear({ mat: linen(BONE, { pleat: 1 }), edge: top({ neck: 0.082, sleeve: 0.17, low: 1.05, v: 1.36, wide: 0.30 }), off: (q) => 0.007 + 0.010 * ss(0.05, 0.17, q.d) * (q.arm > 0.5 ? 1 : 0), soft: 4, pleat: (q) => (q.arm > 0.5 ? q.a * 15 : q.t * 32), trim: { r: 0.003 } });
    trousers(BONE, { loose: 0, low: 0.56 }); wound('#b7a686', 0.42); boot('#6d4a33', 0.15); belt('#5a3a26'); limbs(1.12);
    skirt({ mat: linen(BONE, { side: both, pleat: 1, band: 0.007, bandColor: dye }), rows: 6, len: 0.095, y: 1.066, out: 0.012, count: 18, gather: 0.010, pleat: 160, flare: 0.07 });
    const cape = mantle(wool(dye, { side: both, band: 0.007, bandColor: GOLD }), 11, 0.112); horizon({ off: 0.034, out: 0.165, inlay: '#3a2f52' }); void cape;
  } else if (kind === 'wrap') {
    // a length of dyed wool wound about the hips and thrown over the left shoulder, on linen; the arms bare but for gold
    t.wear({ mat: linen(BONE, { pleat: 1 }), edge: top({ neck: 0.088, low: 1.02 }), off: 0.006, soft: 4, pleat: (q) => q.t * 34, trim: { r: 0.003 } });
    trousers(dye, { loose: 0, low: 0.46, mat: wool(dye) }); sandal('#6d4a33'); const slant = (q) => { const m = q.x * 0.80 + (q.y - 1.30) * 0.60; return m; };
    const w = t.wear({ mat: wool(dye, { pleat: 1, band: 0.008, bandColor: GOLD }), edge: (q) => (q.hand > 0 || (q.arm > 0.5 && q.d > 0.13) ? -0.05 : Math.min(q.neck - 0.072, q.y - 1.03, slant(q) + 0.055 + 0.06 * ss(0.0, 0.12, q.y - 1.30), q.x < 0 ? bare(q) : q.arm > 0.5 ? 0.13 - q.d : 1)), off: (q) => 0.016 + 0.005 * Math.sin((q.x * 0.6 - (q.y - 1.3) * 0.8) * 75), soft: 8, pleat: (q) => slant(q) * 34, trim: { r: 0.004 } });
    sash('#c9b288', 1.04, 1.115, 0.026); limbs(1.08); skirt({ mat: wool(dye, { side: both, band: 0.010, bandColor: GOLD }), rows: 9, len: 0.088, gap: 0.05, away: 0.35, turn: 0.42, y: 1.07, out: 0.018, count: 14, gather: 0.014, flare: 0.15 });
    ends(wool(dye, { side: both, band: 0.006, bandColor: GOLD, pleat: 0.6 }), 0.13, 1.43, -0.098, 9, 0.075, torso, CHEST, 0.12); ring(0, 0.115, 0.012); ring(1, wrist - 0.05, 0.016);
    after.push(() => { const p = stretch(w, (q) => q[2] > 0.02 && q[1] < 1.47 && q[1] > 1.12 && q[0] < 0.12); if (p.length > 3) t.cord([{ pts: p, closed: false }], thread, { r: 0.0017, lift: 0.0045, run: true }); });
  } else if (kind === 'suit') {
    // a close dark suit with the dye let into its sides, under shells of pale glaze; the thread runs in every seam
    const dark = '#23262d', all = (q) => (q.hand > 0.6 ? -0.05 : Math.min(q.neck - 0.058, wrist - 0.012 - q.d * (q.arm > 0.5 ? 1 : 0), 9)); t.wear({ mat: hide(dark, { uneven: 0.4 }), edge: (q) => (q.arm > 0.5 ? all(q) : q.neck - 0.058), off: (q) => 0.004 + 0.5 * folds(q) * (q.arm > 0.5 ? 1 : 0) + 0.4 * knees(q), soft: 3, trim: { r: 0.0035 } });
    const flank = (q) => 0.034 + 0.03 * ss(1.1, 1.35, q.y) - Math.abs(q.a - 1.62) * 0.13; t.wear({ mat: wool(dye), solid: false, edge: (q) => (q.arm > 0.4 ? -0.05 : Math.min(flank(q), 1.40 - q.y, q.y - 0.62)), off: 0.0058, soft: 3 });
    const shell = (edge, off = 0.013, soft = 6) => t.wear({ mat: shellStuff({ lite }), edge, off, soft, solid: false }), glow = [];
    glow.push(shell((q) => (q.arm > 0.42 || q.z < 0 ? -0.05 : Math.min(q.neck - 0.098, 0.145 - q.ax - 0.5 * Math.max(0, 1.33 - q.y), q.y - 1.225 - 0.30 * q.ax)), 0.014, 12));                 // the breast
    shell((q) => (q.arm > 0.42 || q.z > 0 ? -0.05 : Math.min(q.neck - 0.098, 0.135 - q.ax, q.y - 1.20 + 0.35 * q.ax)), 0.013, 12);                                                                 // the back
    for (const [a, b] of [[1.105, 1.150], [1.158, 1.203]]) shell((q) => (q.arm > 0.4 || q.z < 0 ? -0.05 : Math.min(q.y - a, b - q.y, 0.078 - q.ax)), 0.011, 6);
    shell((q) => (q.arm < 0.12 || q.y < 1.25 ? -0.05 : Math.min(0.135 - q.d - 0.03 * Math.cos(q.a - PI / 2), q.ax - arm[0] + 0.048 + 0.5 * Math.max(0, q.d - 0.02))), 0.015, 6);            // the shoulders
    glow.push(shell((q) => (q.arm < 0.5 ? -0.05 : Math.min(q.d - fore - 0.05, wrist - 0.035 - q.d, (2.35 - q.a) * 0.045)), 0.011, 5));                                                                 // the forearms
    glow.push(shell((q) => (q.leg < 0.5 ? -0.05 : Math.min(kneeY - 0.045 - q.y, q.y - 0.15, (1.75 - q.a) * 0.05)), 0.012, 5)); shell((q) => (q.leg < 0.5 ? -0.05 : Math.min(0.05 - Math.hypot(q.y - kneeY - 0.005, (q.a) * 0.045), 1)), 0.014, 5); shell((q) => (q.leg < 0.5 ? -0.05 : Math.min(0.87 - q.y - 0.05 * q.a, q.y - kneeY - 0.085, (1.35 - q.a) * 0.075)), 0.012, 6);
    boot('#1c1e24', 0.16); t.wear({ mat: hide('#1a1c21'), edge: (q) => (q.arm > 0.4 ? -0.05 : Math.min(q.y - 1.035, 1.082 - q.y)), off: 0.012, soft: 8, trim: { r: 0.003 }, solid: false }); horizon({ out: 0.142, off: 0.020, inlay: '#23262d' }); limbs();
    // where there is no air (./helmet.js): gloves, and the neck closed up to the helmet's ring
    if (c.sealed) { t.wear({ mat: hide('#d9d3c6', { uneven: 0.3 }), edge: (q) => (q.arm < 0.5 ? -0.05 : q.d - wrist + 0.045), off: 0.0042, soft: 2 }); t.wear({ mat: hide(dark), edge: (q) => (q.arm > 0.4 ? -0.05 : Math.min(0.10 - q.neck, 0.6 - q.head)), off: 0.006, soft: 6 }); }
    after.push(() => { for (const l of glow) t.cord(t.lines(l, -0.0055), thread, { r: 0.0013, lift: -0.004, run: true }); });
  } else if (kind === 'jacket') {
    // a short jacket of dyed wool, open over linen; trousers of slate, boots, a scarf with its ends hanging
    t.wear({ mat: linen('#ddd3bf', { pleat: 1 }), edge: top({ neck: 0.074, low: 1.0 }), off: 0.006, soft: 4, pleat: (q) => q.t * 34, trim: { r: 0.0028 } });
    trousers('#3d4653', { loose: 0.014, low: 0.10 }); boot('#6b4a33', 0.16); belt('#4a372b', 0.012);
    const open = (y) => 0.02 + 0.05 * ss(1.02, 1.2, y) + 0.12 * Math.max(0, y - 1.25), j = t.wear({ mat: wool(dye), edge: top({ neck: 0.068, sleeve: wrist - 0.02, low: 1.005, open }), off: (q) => 0.014 + 0.006 * ss(0.03, 0.16, q.d) * (q.arm > 0.5 ? 1 : 0) + 1.5 * (q.arm > 0.5 ? folds(q) : 0) + 0.004 * ss(1.1, 1.02, q.y), soft: 7, trim: { r: 0.0042 } });
    const rib = shade(dye, -0.35); t.wear({ mat: wool(rib, { pleat: 1 }), solid: false, edge: (q) => (q.arm > 0.5 ? Math.min(q.d - wrist + 0.062, wrist - 0.018 - q.d) : Math.min(q.y - 1.0, 1.045 - q.y, q.z > 0 ? q.ax - 0.02 : 1)), off: (q) => (q.arm > 0.5 ? 0.0205 : 0.0195), soft: 7, pleat: (q) => (q.arm > 0.5 ? q.a * 12 : q.a * 34), trim: { r: 0.0035 } });
    scarf('#c9b288'); limbs(); after.push(() => { const p = stretch(j, (q) => q[0] > 0.004 && q[0] < 0.1 && q[2] > 0.03 && q[1] < 1.46 && q[1] > 1.0); if (p.length > 3) t.cord([{ pts: p, closed: false }], thread, { r: 0.0017, lift: 0.0045, run: true }); });
  } else if (kind === 'town') {
    // everyday clothes, in colours of their own: a shirt or the top of a dress; a waistcoat, a cardigan, a coat; braces, an
    // apron; a skirt to the calf, or trousers; shoes. Cut by the same hand: pleated linen, soft wool, a rolled hem
    const as = c.as, over = as.coat || as.over, long = as.rolled && !over ? fore - 0.02 : wrist - 0.028;
    const shirt = t.wear({ mat: linen(as.top, { uneven: 1.3 }), edge: top({ neck: 0.076, sleeve: long, low: 1.0 }), off: (q) => 0.001 + 0.006 * (q.arm > 0.5 ? 1 : ss(1.04, 1.12, q.y)) + 0.007 * ss(0.04, 0.18, q.d) * (q.arm > 0.5 ? 1 : 0) + (q.arm > 0.5 ? folds(q) : 0), soft: 9, trim: { r: 0.0032 } });
    if (!as.skirt) trousers(as.legs, { loose: 0.014, low: 0.085 }); else t.wear({ mat: linen(shade(as.legs, 0.1)), edge: (q) => (q.leg < 0.5 ? -0.05 : Math.min(0.62 - q.y, q.y - 0.06)), off: 0.003, soft: 2 });
    boot(as.feet, as.skirt ? 0.125 : 0.15);
    if (as.vest) t.wear({ mat: wool(as.vest), edge: top({ neck: 0.082, low: 1.02, open: (y) => 0.004 + 0.42 * Math.max(0, y - 1.27) }), off: 0.012, soft: 7, trim: { r: 0.003 } });
    // (a strap is narrower than the cloth's own corners are apart, so it is laid on the shirt, not cut from it)
    if (as.braces) after.push(() => { for (const s of [1, -1]) t.cord([t.onto([[0.098 * s, 1.05, 0.14], [0.098 * s, 1.2, 0.15], [0.096 * s, 1.34, 0.13], [0.1 * s, 1.44, 0.07], [0.104 * s, 1.5, 0], [0.096 * s, 1.43, -0.08], [0.07 * s, 1.25, -0.13], [0.06 * s, 1.075, -0.1]], { surfaces: [{ m: t.T, pos: shirt.pos, nor: shirt.nor, e: shirt.e }], lift: t.lite ? 0.0135 : 0.0085, step: 0.018 })], hide(as.braces), { r: 0.0145, flat: 0.2, seg: 8 }); });
    const wide = as.coat ? 0.018 : 0.015; if (over) t.wear({ mat: wool(over), edge: top({ neck: 0.07, sleeve: wrist - 0.012, low: as.coat ? 1.05 : 0.93, open: (y) => 0.028 + 0.03 * ss(1.0, 1.25, y) + 0.10 * Math.max(0, y - 1.28) }), off: (q) => wide + 0.006 * ss(0.03, 0.16, q.d) * (q.arm > 0.5 ? 1 : 0) + 1.4 * (q.arm > 0.5 ? folds(q) : 0) + 0.004 * ss(1.05, 0.95, q.y), soft: 8, trim: { r: 0.0045 } });
    limbs(); if (!over || as.skirt) belt(as.skirt ? shade(as.skirt, -0.35) : '#4a372b', 0.014);
    if (as.skirt) skirt({ mat: linen(as.skirt, { side: both, band: 0.006, bandColor: shade(as.skirt, -0.35), pleat: 0.5 }), rows: 9, len: 0.088, y: 1.068, out: 0.013, count: 17, gather: 0.013, pleat: 110, flare: 0.13 });
    if (as.coat) skirt({ mat: wool(as.coat, { side: both }), rows: 7, len: 0.092, gap: 0.16, y: 1.07, out: 0.026, count: 11, gather: 0.012 });
    if (as.apron) { const m = linen(as.apron, { side: both, band: 0.005, bandColor: shade(as.apron, -0.25) }); t.wear({ mat: linen(as.apron), solid: false, edge: (q) => (q.arm > 0.4 || q.z < 0 ? -0.05 : Math.min(1.37 - q.y, q.y - 1.05, 0.105 - q.ax)), off: over ? 0.024 : 0.016, soft: 8, trim: { r: 0.0026 } }); const g = t.girth(1.072, 0.032), n = 9; t.hang({ on: hips, at: HIP, top: Array.from({ length: n }, (_, i) => { const [x, z] = g(0.95 * (i / ((n - 1) / 2) - 1)); return [x, 1.072, z]; }), rows: 8, len: 0.08, mat: m, gather: 0.006, count: 4, stiff: 0.5, free: true, dir: () => [0, -1, as.skirt ? 0.34 : 0.14] }); }
    if (as.scarf) scarf(as.scarf, !over); 
  }
  return after;
}
