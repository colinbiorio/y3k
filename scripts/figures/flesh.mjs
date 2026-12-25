// flesh.mjs — THE FIGURES' FLESH, MADE BEFOREHAND: MakeHuman's CC0 body (the hm08 base mesh, released as CC0 1.0:
// github.com/makehumancommunity/makehuman), stood up straight on the game's own bones (src/game/bodies/biped.js), with the
// ways people differ kept beside it. Nothing to install.
//
//   node scripts/figures/flesh.mjs <data-dir> [out.js]
//
// data-dir: base.obj, *-{female,male}-young.target, default.mhskel, default_weights.mhw, all from that repository's makehuman/data (3dobjs, targets/macrodetails, rigs).
// What comes out (src/game/figures/flesh.js): three meshes on one set of bones, `body`, `tights` (a second skin, for clothes)
// and `lashes`; each corner's place, how it moves from woman to man and from one people's shape to another's, its bones, how
// shut in it is, and how much of a lip, a brow, an ear and so on it is.
import { tell } from '../../src/game/figures/told.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [dir, out = new URL('../../src/game/figures/flesh.js', import.meta.url).pathname] = process.argv.slice(2);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => a.map((x) => x * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), norm = (a) => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const m3 = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]], mm = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return o; };
const about = (a, t) => { const [x, y, z] = norm(a), c = Math.cos(t), s = Math.sin(t), C = 1 - c; return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C]; };
const onto = (a, b) => { a = norm(a); b = norm(b); const c = cross(a, b), s = len(c); return s < 1e-8 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : about(c, Math.atan2(s, dot(a, b))); }, I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

// ---- what MakeHuman gives
const V0 = [], quads = []; let g = '';
for (const l of readFileSync(join(dir, 'base.obj'), 'utf8').split('\n')) { if (l.startsWith('v ')) V0.push(l.split(/\s+/).slice(1, 4).map(Number)); else if (l.startsWith('g ')) g = l.slice(2).trim(); else if (l.startsWith('f ')) quads.push([g, l.trim().split(/\s+/).slice(1).map((t) => +t.split('/')[0] - 1)]); }
const target = (n) => { const D = V0.map(() => [0, 0, 0]); for (const l of readFileSync(join(dir, n + '.target'), 'utf8').split('\n')) { if (!l.trim() || l[0] === '#') continue; const [i, x, y, z] = l.trim().split(/\s+/).map(Number); D[i] = [x, y, z]; } return D; };
const skel = JSON.parse(readFileSync(join(dir, 'default.mhskel'))), MW = JSON.parse(readFileSync(join(dir, 'default_weights.mhw'))).weights;

// ---- the game's bones: [name, parent, where MakeHuman's joint is (the head of one of its bones), MakeHuman's bones that are this one]
const both = (n, p, h, own) => ['L', 'R'].map((s) => [n + s, p.replace('*', s), h.replace('*', s), own.map((x) => x.replace('*', s))]);
const BONES = [['pelvis', '', 'root', ['root', 'pelvis.L', 'pelvis.R', 'spine05']], ['spine', 'pelvis', 'spine04', ['spine04', 'spine03']], ['chest', 'spine', 'spine02', ['spine02', 'spine01', 'breast.L', 'breast.R']],
  ['neck', 'chest', 'neck01', ['neck01', 'neck02']], ['head', 'neck', 'neck03', ['neck03', 'head']], ['jaw', 'head', 'jaw', ['jaw', 'special04']],
  ...both('lid', 'head', 'eye.*', ['orbicularis03.*']), ...both('under', 'head', 'eye.*', ['orbicularis04.*']), ...both('brow', 'head', 'oculi02.*', ['oculi02.*', 'oculi01.*']),
  ...both('clav', 'chest', 'clavicle.*', ['clavicle.*', 'shoulder01.*']), ...both('arm', 'clav*', 'upperarm01.*', ['upperarm01.*', 'upperarm02.*']), ...both('fore', 'arm*', 'lowerarm01.*', ['lowerarm01.*']), ...both('turn', 'fore*', 'lowerarm02.*', ['lowerarm02.*']), ...both('hand', 'turn*', 'wrist.*', ['wrist.*', 'metacarpal1.*', 'metacarpal2.*', 'metacarpal3.*', 'metacarpal4.*']),
  ...[1, 2, 3, 4, 5].flatMap((f) => [...both(`f${f}a`, 'hand*', `finger${f}-1.*`, [`finger${f}-1.*`]), ...both(`f${f}b`, `f${f}a*`, `finger${f}-2.*`, [`finger${f}-2.*`, `finger${f}-3.*`])]),
  ...both('thigh', 'pelvis', 'upperleg01.*', ['upperleg01.*', 'upperleg02.*']), ...both('shin', 'thigh*', 'lowerleg01.*', ['lowerleg01.*', 'lowerleg02.*']), ...both('foot', 'shin*', 'foot.*', ['foot.*']), ...both('toe', 'foot*', 'toe2-1.*', [1, 2, 3, 4, 5].flatMap((t) => [1, 2, 3].map((k) => `toe${t}-${k}.*`)))];
const id = Object.fromEntries(BONES.map((b, i) => [b[0], i])), ownerOf = {}; BONES.forEach(([, , , own], i) => own.forEach((o) => { ownerOf[o] = i; }));
const owner = (b) => { while (b && ownerOf[b] === undefined) b = skel.bones[b].parent; return b ? ownerOf[b] : id.pelvis; };
const W = V0.map(() => new Map()); for (const [b, pairs] of Object.entries(MW)) { const o = owner(b); for (const [v, w] of pairs) W[v].set(o, (W[v].get(o) || 0) + w); }
// the thigh's own skin does not begin at its joint: MakeHuman hands it over to the hips through a bone we have not got, and its weights already say so
const W4 = W.map((m) => { const a = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = a.reduce((t, x) => t + x[1], 0) || 1; return a.length ? a.map(([b, w]) => [b, w / s]) : [[id.head, 1]]; });
const raw = V0.map((_, v) => { const m = {}; return m; }); for (const [b, pairs] of Object.entries(MW)) for (const [v, w] of pairs) raw[v][b] = w;

// ---- one shape stood up straight: the arms down with the thumbs ahead, the legs down, the feet ahead
const TALL = 0.96, ANKLE = 0.08;                             // where the hips' joints and the ankles are (../../src/game/gait.js)
const ringOf = new Map(); for (const [gr, f] of quads) { if (gr.startsWith('joint')) continue; for (let k = 0; k < f.length; k++) { const a = f[k], b = f[(k + 1) % f.length]; for (const [x, y] of [[a, b], [b, a]]) { if (!ringOf.has(x)) ringOf.set(x, new Set()); ringOf.get(x).add(y); } } }
function relax(P, times, k = 0.5) { let A = P; for (let t = 0; t < times; t++) { const B = A.map((p) => p); for (const [v, ns] of ringOf) { let s = [0, 0, 0]; for (const n of ns) s = add(s, A[n]); B[v] = add(mul(A[v], 1 - k), mul(s, k / ns.size)); } A = B; } return A; }
const facesOf = new Map(); quads.forEach(([gr, f], i) => { if (gr.startsWith('joint')) return; for (const v of f) { if (!facesOf.has(v)) facesOf.set(v, []); facesOf.get(v).push(i); } });
function normalsOf(P) { const fn = quads.map(([, f]) => cross(sub(P[f[2]], P[f[0]]), sub(P[f[3] ?? f[2]], P[f[1]]))), N = P.map(() => [0, 1, 0]); for (const [v, fs] of facesOf) N[v] = norm(fs.reduce((s, i) => add(s, fn[i]), [0, 0, 0])); return N; }
function straight(V) {
  const J = {}; for (const [k, vs] of Object.entries(skel.joints)) J[k] = mul(vs.reduce((s, v) => add(s, V[v]), [0, 0, 0]), 1 / vs.length);
  const at = (b, end = 'head') => J[skel.bones[b][end]], old = BONES.map((b) => at(b[2])), R = BONES.map(() => I3), now = BONES.map(() => null);
  // the hips' middle is between the legs' joints
  old[0] = mul(add(old[id.thighL], old[id.thighR]), 0.5);
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? 1 : -1, A = id['arm' + s], F = id['fore' + s], T = id['turn' + s], H = id['hand' + s];
    R[A] = onto(sub(old[F], old[A]), [0, -1, 0]); R[F] = onto(sub(old[H], old[F]), [0, -1, 0]);
    // the hand: along the forearm, and its thumb ahead. What that turns, the forearm takes over its length
    const fwd = onto(sub(at('finger3-1.' + s), old[H]), [0, -1, 0.04]), th = m3(fwd, sub(at('finger1-1.' + s), old[H])), want = Math.atan2(th[0] * x, th[2]) - 0.45, tw = (k) => about([0, -1, 0], x * k * want);
    const p = m3(tw(1), th), q = m3(tw(-1), th), sg = p[2] >= q[2] ? 1 : -1; const tl = (k) => about([0, -1, 0], sg * x * k * want);
    R[H] = mm(tl(1), fwd); R[T] = mm(tl(0.62), R[F]); R[F] = mm(tl(0.18), R[F]);
    for (let f = 1; f < 6; f++) R[id[`f${f}a${s}`]] = R[id[`f${f}b${s}`]] = R[H];
    const Th = id['thigh' + s], Sh = id['shin' + s], Ft = id['foot' + s], To = id['toe' + s];
    R[Th] = onto(sub(old[Sh], old[Th]), [0, -1, 0]); R[Sh] = onto(sub(old[Ft], old[Sh]), [0, -1, 0]);
    const ahead = sub(at('toe2-1.' + s), old[Ft]), yaw = Math.atan2(ahead[0], ahead[2]); R[Ft] = about([0, 1, 0], -yaw + x * 0.09); R[To] = R[Ft];
  }
  now[0] = [0, 0, 0]; BONES.forEach(([, p], i) => { if (!i) return; const q = id[p]; now[i] = add(now[q], m3(R[q], sub(old[i], old[q]))); });
  const skin = (P) => P.map((p, v) => { let o = [0, 0, 0]; for (const [b, w] of W4[v]) o = add(o, mul(add(now[b], m3(R[b], sub(p, old[b]))), w)); return o; });
  // the bends smoothed, and the detail that smoothing takes put back in the frame of the smoothed skin (delta mush)
  const S0 = relax(V, 14), N0 = normalsOf(S0), P1 = skin(V), S1 = relax(P1, 14), N1 = normalsOf(S1), O = P1.map((p, v) => {
    const ns = ringOf.get(v); if (!ns) return p; const n = [...ns][0], fr = (S, N) => { const t = norm(sub(sub(S[n], S[v]), mul(N[v], dot(sub(S[n], S[v]), N[v])))); return [t, N[v], cross(t, N[v])]; }, A = fr(S0, N0), B = fr(S1, N1), d = sub(V[v], S0[v]), q = add(S1[v], add(add(mul(B[0], dot(d, A[0])), mul(B[1], dot(d, A[1]))), mul(B[2], dot(d, A[2]))));
    // only where something bends: the head, the hands and the feet are carried whole
    let still = 0; for (const [b, w] of W4[v]) if (/^(head|jaw|lid|under|brow|hand|f\d|foot|toe)/.test(BONES[b][0])) still += w; return add(mul(p, still), mul(q, 1 - still)); });
  // to the game's measure: the ankles and the hips where the stride has them
  const k = (TALL - ANKLE) / (now[id.thighL][1] - now[id.footL][1]), put = (p) => [p[0] * k, p[1] * k + TALL, p[2] * k];
  let low = 1e9; for (const [gr, f] of quads) if (gr === 'body') for (const v of f) low = Math.min(low, put(O[v])[1]);
  return { P: O.map(put), J: now.map(put), eyes: ['l', 'r'].map((s) => { const vs = new Set(quads.filter((q) => q[0] === `helper-${s}-eye`).flatMap((q) => q[1])), pts = [...vs].map((v) => put(O[v])), c = mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length); return [...c, Math.max(...pts.map((p) => len(sub(p, c))))]; }), low };
}
const PEOPLE = ['african', 'asian', 'caucasian'], SEX = ['female', 'male'], made = {};
for (const p of PEOPLE) for (const s of SEX) { const D = target(`${p}-${s}-young`); made[p + s] = straight(V0.map((v, i) => mul(add(v, D[i]), 0.1))); console.log(p, s, 'sole', made[p + s].low.toFixed(3)); }
const mean = (f, sel) => { const l = Object.entries(made).filter(([k]) => sel(k)).map(([, m]) => f(m)); return l[0].map((_, i) => l[0][i].map((__, c) => l.reduce((t, a) => t + a[i][c], 0) / l.length)); };
const isF = (k) => k.endsWith('female'), ways = (f) => { const all = mean(f, () => true), F = mean(f, isF), M = mean(f, (k) => !isF(k)), A = mean(f, (k) => k.startsWith('african')), E = mean(f, (k) => k.startsWith('asian')), d = (a, b, h = 1) => a.map((r, i) => r.map((x, c) => (x - b[i][c]) * h)); return [all, d(M, F, 0.5), d(A, all), d(E, all)]; };
const [P, dM, dA, dE] = ways((m) => m.P), JJ = ways((m) => m.J), EE = ways((m) => m.eyes);

// ---- how shut in each corner is, and what nobody can see (inside the mouth, behind the eyes)
const N = normalsOf(P), bodyQ = quads.filter((q) => q[0] === 'body').map((q) => q[1]), T = bodyQ.flatMap((f) => [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]);
const eyeB = EE[0].map((e) => ({ c: e.slice(0, 3), r: e[3] * 0.99 }));
const tree = (list) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of list) for (const v of t) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[v][k]); hi[k] = Math.max(hi[k], P[v][k]); } const n = { lo, hi }; if (list.length <= 6) { n.t = list; return n; } const ax = [0, 1, 2].sort((a, b) => hi[b] - lo[b] - hi[a] + lo[a])[0], c = (t) => P[t[0]][ax] + P[t[1]][ax] + P[t[2]][ax]; list.sort((a, b) => c(a) - c(b)); const h = list.length >> 1; n.a = tree(list.slice(0, h)); n.b = tree(list.slice(h)); return n; }, armOf = (v) => W4[v].reduce((t, [b, w]) => t + (/^(arm|fore|turn|hand|f\d)/.test(BONES[b][0]) ? w : 0), 0) > 0.5, isArmT = (t) => t.every(armOf), roots = [tree(T.filter((t) => !isArmT(t))), tree(T.filter((t) => t.some(armOf)))];     // the arms hang at the sides here, and shut nothing in once they move
function hit(o, d, far, root) { const iv = d.map((x) => 1 / (x || 1e-12)), st = [root]; for (const e of eyeB) { const q = sub(e.c, o), b = dot(q, d), c = dot(q, q) - e.r * e.r; if (b > 0 && b * b > c && c > 0) return true; } while (st.length) { const n = st.pop(); let a = 0, b = far; for (let k = 0; k < 3; k++) { let u = (n.lo[k] - o[k]) * iv[k], v = (n.hi[k] - o[k]) * iv[k]; if (u > v) [u, v] = [v, u]; a = Math.max(a, u); b = Math.min(b, v); } if (a > b) continue; if (!n.t) { st.push(n.a, n.b); continue; } for (const [i, j, k] of n.t) { const e1 = sub(P[j], P[i]), e2 = sub(P[k], P[i]), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-14) continue; const s = sub(o, P[i]), u = dot(s, h) / det; if (u < 0 || u > 1) continue; const q = cross(s, e1), w = dot(d, q) / det; if (w < 0 || u + w > 1) continue; const t = dot(e2, q) / det; if (t > 1e-5 && t < far) return true; } } return false; }
const RAYS = 96, dirs = Array.from({ length: RAYS }, (_, i) => { const y = 1 - (2 * i + 1) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; }), used = new Set(bodyQ.flat()), ao = {}, open = {};
for (const v of used) { let near = 0, w = 0, seen = 0; const o = add(P[v], mul(N[v], 0.0006)), root = roots[armOf(v) ? 1 : 0]; for (const d of dirs) { const c = dot(d, N[v]); if (c <= 0.05) continue; w += c; if (!hit(o, d, 0.22, root)) near += c; if (!seen && !hit(o, d, 5, root)) seen = 1; } ao[v] = near / w; open[v] = seen || near > 0; }
const keptQ = bodyQ.filter((f) => f.some((v) => open[v]) || f.every((v) => P[v][1] < 1.4 || /^(jaw|head)/.test(BONES[W4[v][0][0]][0]) && Math.abs(P[v][0]) < 0.03 && P[v][1] < 1.68 && P[v][2] > 0.1)); console.log('faces', bodyQ.length, 'seen', keptQ.length);

// ---- what each corner of the face is (0..1): lip, brow, socket, ear, nose and cheek, nail
const sum = (v, re) => Object.entries(raw[v]).reduce((t, [b, w]) => t + (re.test(b) ? w : 0), 0), sat = (x) => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// ---- written
const parts = { body: keptQ, tights: quads.filter((q) => q[0] === 'helper-tights').map((q) => q[1]), lashes: quads.filter((q) => /eyelashes/.test(q[0])).map((q) => q[1]) };
const row = (a, step) => JSON.stringify(tell(a, step)), r5 = (x) => +x.toFixed(5), lines = [];
for (const [name, Q] of Object.entries(parts)) {
  const vs = [...new Set(Q.flat())].sort((a, b) => a - b), at = new Map(vs.map((v, i) => [v, i])), n = vs.length, pos = new Int16Array(3 * n), ds = [dM, dA, dE].map(() => new Int16Array(3 * n)), bi = new Uint8Array(4 * n), bw = new Uint8Array(4 * n), shut = new Uint8Array(n), lip = new Uint8Array(n), idx = new Uint16Array(4 * Q.length);
  vs.forEach((v, i) => { for (let k = 0; k < 3; k++) { pos[3 * i + k] = Math.round((P[v][k] - (k === 1 ? 0.9 : 0)) * 30000); [dM, dA, dE].forEach((D, q) => { ds[q][3 * i + k] = Math.round(D[v][k] * 100000); }); } W4[v].forEach(([b, w], k) => { bi[4 * i + k] = b; bw[4 * i + k] = Math.round(w * 255); }); shut[i] = Math.round(255 * (ao[v] ?? 1)); lip[i] = Math.round(255 * sat(sum(v, /^oris/))); });
  Q.forEach((f, i) => idx.set([at.get(f[0]), at.get(f[1]), at.get(f[2]), at.get(f[3] ?? f[2])], 4 * i));
  console.log(name, n, 'corners', Q.length, 'faces');
  lines.push(`export const ${name.toUpperCase()} = { n: ${n}, pos: ${row(pos, 3)}, man: ${row(ds[0], 3)}, south: ${row(ds[1], 3)}, east: ${row(ds[2], 3)}, bi: ${row(bi, 4)}, bw: ${row(bw, 4)},${name === 'body' ? ` shut: ${row(shut, 1)}, lip: ${row(lip, 1)},` : ''} quads: ${row(idx, 4)} };`);
}
const src = `// flesh.js — made by scripts/figures/flesh.mjs from MakeHuman's hm08 base mesh and its macro targets
// (github.com/makehumancommunity/makehuman, released as CC0 1.0). Numbers only; ./flesh-read.js reads them.
export const BONES = ${JSON.stringify(BONES.map(([n, p]) => [n, p]))};
// where each bone's joint is: [the middle shape, and what is added toward a man's, a southern and an eastern one's]
export const JOINTS = ${JSON.stringify(BONES.map((_, i) => JJ.map((J) => J[i].map(r5))))};
export const EYES = ${JSON.stringify([0, 1].map((i) => EE.map((E) => E[i].map(r5))))};
${lines.join('\n')}
`;
writeFileSync(out, src); console.log((src.length / 1024).toFixed(0) + ' KB'); console.log(BONES.map(([n], i) => n + ' ' + JJ[0][i].map((x) => x.toFixed(3)).join(',')).filter((_, i) => i < 24 || i > 43).join('\n'));
