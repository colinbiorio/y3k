// ashat.js — ASHAT'S BODY, WHICH IS A THOUSAND SWALLOWS: each flies for itself, keeping near its neighbours and out of
// their way (Reynolds, 1987), and together they go where she goes, open round a blow and close again, and draw in the air
// what she means (../../shapes.mjs: every bird has a place on a line and flies along it, since a swallow cannot hang still).
// The swallows are Egypt's own, which stay the year round: blue-black above, chestnut below. No three.js objects a bird:
// one drawing, with where each is and which way it goes; the wings beat in the vertex shader. What she does: gods.js.
import * as THREE from 'three';
import { flown } from '../../shapes.mjs';

export const FILE = null, VIEW = [0, 9, 0, 13];
function swallow() {
  const P = [], N = [], C = [], W = [], I = [], BACK = [0.016, 0.034, 0.10], RUST = [0.36, 0.085, 0.03], BELLY = [0.52, 0.205, 0.085], WING = [0.020, 0.024, 0.038], v = (p, n, c, w = 0) => { P.push(...p); N.push(...n); C.push(...c); W.push(w); return P.length / 3 - 1; };
  const st = [[0.5, 0.004, 0.004, 0.0], [0.43, 0.05, 0.048, 0.012], [0.34, 0.075, 0.072, 0.012], [0.2, 0.108, 0.1, 0], [0.02, 0.1, 0.092, -0.004], [-0.16, 0.055, 0.05, 0], [-0.3, 0.02, 0.014, 0.004]], k = 7;
  st.forEach(([z, a, b, y], i) => { for (let j = 0; j < k; j++) { const t = (j / k) * Math.PI * 2 + Math.PI / 2, x = Math.cos(t), u = Math.sin(t), under = u < -0.15, c = z > 0.3 ? (under || z > 0.42 ? RUST : BACK) : z > 0.19 && under ? BACK : under ? BELLY : BACK; v([x * a, y + u * b, z], [x, u, i < 2 ? 0.5 : i > 4 ? -0.2 : 0], c); } }); for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + ((j + 1) % k), c = a + k, d = b + k; I.push(a, c, b, b, c, d); }
  // wings: long, bent at the wrist, pointed; `W` says how far out along the wing a corner is (its sign, which wing)
  const span = [[0.05, 0.16, -0.1], [0.3, 0.235, -0.045], [0.52, 0.2, -0.045], [0.8, 0.03, -0.12], [1.04, -0.19, -0.2]]; for (const s of [1, -1]) { const r = span.map(([x, f, b]) => [v([s * x, 0.035, f], [0, 1, 0], x < 0.2 ? BACK : WING, s * x), v([s * x, 0.03, b], [0, 1, 0], WING, s * x)]); for (let i = 0; i < span.length - 1; i++) { const [a, b] = r[i], [c, d] = r[i + 1]; if (s > 0) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); } }
  for (const s of [1, -1]) { const a = v([0, 0.008, -0.24], [0, 1, 0], BACK), b = v([s * 0.075, 0.008, -0.46], [0, 1, 0], WING), c = v([s * 0.03, 0.006, -0.4], [0, 1, 0], WING), d = v([s * 0.17, 0.004, -0.84], [0, 1, 0], WING); if (s > 0) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I); return g;
}
function plumage() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aOut; attribute vec4 iAt; attribute vec4 iWay; attribute vec2 iBeat;
      mat3 birdTurn() { vec3 f = normalize( iWay.xyz + vec3( 1.0e-5, 0.0, 0.0 ) ), x = normalize( cross( vec3( 0.0, 1.0, 0.0 ), f ) + vec3( 1.0e-6 ) ), y = cross( f, x ); float c = cos( iWay.w ), n = sin( iWay.w ); return mat3( x * c + y * n, y * c - x * n, f ); }`)
      .replace('#include <beginnormal_vertex>', `
      mat3 birdM = birdTurn(); float bw = sign( aOut ), bd = abs( aOut ), b1 = iBeat.y * sin( iBeat.x ) + 0.10, b2 = iBeat.y * 0.9 * sin( iBeat.x - 0.95 ) - 0.06; vec3 objectNormal = normal;
      if ( bd > 0.0 ) { float ba = bd < 0.4 ? b1 : b1 + b2; objectNormal = vec3( - bw * sin( ba ), cos( ba ), 0.0 ); } objectNormal = birdM * objectNormal;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;
      if ( bd > 0.0 ) { float d1 = min( bd, 0.4 ), d2 = max( 0.0, bd - 0.4 ), tuck = 1.0 - 0.22 * ( 1.0 - min( 1.0, iBeat.y * 1.6 ) ); transformed.x = bw * ( d1 * cos( b1 ) + d2 * cos( b1 + b2 ) * tuck ); transformed.y += d1 * sin( b1 ) + d2 * sin( b1 + b2 ); transformed.z -= d2 * 0.30 * ( 1.0 - tuck ) * 3.0; }
      transformed = birdM * ( transformed * iAt.w ) + iAt.xyz;`);
  };
  m.customProgramCacheKey = () => 'city-swallow'; return m;
}

const CELL = 1.6, HASH = 4096;
export function createAshat({ count = 0, lite = false } = {}) {
  const n = count || (lite ? 380 : 1000), group = new THREE.Group(), g = swallow(), mat = plumage(), at = new Float32Array(4 * n), way = new Float32Array(4 * n), beat = new Float32Array(2 * n), dyn = (a, k) => new THREE.InstancedBufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage), aAt = dyn(at, 4), aWay = dyn(way, 4), aBeat = dyn(beat, 2); g.setAttribute('iAt', aAt); g.setAttribute('iWay', aWay); g.setAttribute('iBeat', aBeat); g.instanceCount = n; const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.userData.city = true; group.add(mesh);
  const p = new Float32Array(3 * n), v = new Float32Array(3 * n), acc = new Float32Array(3 * n), was = new Float32Array(3 * n), head = new Int32Array(HASH), next = new Int32Array(n), own = Array.from({ length: n }, (_, i) => { const r = (k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; return { r: 1.5 + 11 * Math.sqrt(r(1)), a: r(2) * Math.PI * 2, h: (r(3) - 0.5) * 2, w: 0.55 + 0.5 * r(4), j: [(r(5) - 0.5) * 2, (r(6) - 0.5) * 2, (r(7) - 0.5) * 2], k: r(8), beat: 26 + 12 * r(9) }; });
  // told from outside: where she is and how widely spread; what she is drawing; how afraid of what
  const S = { p: new THREE.Vector3(0, 9, 0), v: new THREE.Vector3(), wide: 1, tall: 4, spin: 0.75, speed: 9.5, size: lite ? 0.5 : 0.4, floor: 1.6, wall: null };
  let drawn = null, tick = 0, first = true, share = 0.72; const parts = [], tmp = [0, 0], centre = new THREE.Vector3(), hash = (x, y, z) => ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0) % HASH, cell = (i, k) => Math.floor(p[3 * i + k] / CELL);
  // where a bird would be if nothing hindered it
  const want = (i, t, out) => {
    const o = own[i]; if (drawn && o.k < share * drawn.k) { drawn.path.at(drawn.who[i], drawn.s, tmp); const d = drawn, j = 0.17; out[0] = d.at.x + d.right.x * tmp[0] * d.size + o.j[0] * j; out[1] = d.at.y + tmp[1] * d.size + o.j[1] * j; out[2] = d.at.z + d.right.z * tmp[0] * d.size + o.j[2] * j; return 1; }
    const a = o.a + t * S.spin * o.w * (o.k < 0.14 ? -0.6 : 1), r = o.r * S.wide * (1 + 0.22 * Math.sin(t * 0.37 + o.a)), c = drawn ? drawn.at : S.p; out[0] = c.x + Math.cos(a) * r; out[1] = c.y + o.h * S.tall * (0.6 + 0.4 * Math.sin(t * 0.5 + o.a * 2)) + (drawn ? 1.5 : 0); out[2] = c.z + Math.sin(a) * r; return 0;
  }, w3 = [0, 0, 0];
  const T = {
    group, mesh, S, n, p, v, centre, get drawing() { return drawn; },
    set(at3) { if (at3) S.p.copy(at3).setY(at3.y || 9); first = true; },
    // fly these lines, standing up before whoever looks: at (the middle), right (the way that is right to them), size (m, half across)
    draw(lines, { at: where, right, size = 8, seconds = 9 }) { const path = flown(lines, n), order = own.map((_, i) => i); drawn = { path, at: where.clone(), right: right.clone().setY(0).normalize(), size, s: 0, left: seconds, k: 0, who: order, pace: S.speed * 0.62 }; return seconds; },
    stop() { if (drawn) drawn.left = Math.min(drawn.left, 0.01); },
    // something comes through her: a line from o along d (unit), `far` long; whoever is nearer than r gets out of its way
    part(o, d, far = 60, r = 3.2, power = 1) { parts.push({ o: o.clone(), d: d.clone().normalize(), far, r, left: 0.5, power }); },
    // does a line meet her? how far along (m), or null
    met(o, d, far, r = 0.7) { let best = null; for (let i = 0; i < n; i += 2) { const x = p[3 * i] - o.x, y = p[3 * i + 1] - o.y, z = p[3 * i + 2] - o.z, t = x * d.x + y * d.y + z * d.z; if (t < 0 || t > far || (best !== null && t > best)) continue; if (x * x + y * y + z * z - t * t < r * r) best = t; } return best; },
    update(dt, t) {
      dt = Math.min(dt, 0.05); if (first) { for (let i = 0; i < n; i++) { want(i, t, w3); for (let k = 0; k < 3; k++) { p[3 * i + k] = was[3 * i + k] = w3[k]; v[3 * i + k] = own[i].j[k] * 3; } beat[2 * i] = own[i].a * 3; beat[2 * i + 1] = 0.5; } first = false; }
      if (drawn) { drawn.left -= dt; drawn.k = Math.max(0, Math.min(1, drawn.k + (drawn.left > 0 ? dt / 0.9 : -dt / 1.2))); drawn.s += (dt * drawn.pace) / drawn.size; if (drawn.left <= 0 && drawn.k <= 0) drawn = null; }
      head.fill(-1); for (let i = 0; i < n; i++) { const h = hash(cell(i, 0), cell(i, 1), cell(i, 2)); next[i] = head[h]; head[h] = i; }
      // half of them look about them each frame; all of them fly
      for (let i = tick & 1; i < n; i += 2) {
        const a = 3 * i, on = want(i, t, w3), x = p[a], y = p[a + 1], z = p[a + 2]; let sx = 0, sy = 0, sz = 0, mx = 0, my = 0, mz = 0, m = 0; const near = on ? 0.30 : 0.62, cx = cell(i, 0), cy = cell(i, 1), cz = cell(i, 2);
        for (let q = 0; q < 7 && m < 9; q++) { const dx = q === 1 ? 1 : q === 2 ? -1 : 0, dy = q === 3 ? 1 : q === 4 ? -1 : 0, dz = q === 5 ? 1 : q === 6 ? -1 : 0; for (let j = head[hash(cx + dx, cy + dy, cz + dz)], c = 0; j >= 0 && c < 8; j = next[j], c++) { if (j === i) continue; const b = 3 * j, ux = x - p[b], uy = y - p[b + 1], uz = z - p[b + 2], d2 = ux * ux + uy * uy + uz * uz; if (d2 > CELL * CELL * 2) continue; m++; mx += v[b]; my += v[b + 1]; mz += v[b + 2]; if (d2 < near * near) { const k = 1 / Math.max(0.05, Math.sqrt(d2)); sx += ux * k * k; sy += uy * k * k; sz += uz * k * k; } } }
        const tx = on ? (w3[0] - was[a]) / Math.max(1e-3, 2 * dt) : S.v.x - (w3[2] - S.p.z) * S.spin * 0.8, ty = on ? (w3[1] - was[a + 1]) / Math.max(1e-3, 2 * dt) : 0, tz = on ? (w3[2] - was[a + 2]) / Math.max(1e-3, 2 * dt) : S.v.z + (w3[0] - S.p.x) * S.spin * 0.8, near1 = on && Math.hypot(w3[0] - was[a], w3[1] - was[a + 1], w3[2] - was[a + 2]) < 2; was[a] = w3[0]; was[a + 1] = w3[1]; was[a + 2] = w3[2];
        const ex = w3[0] - x, ey = w3[1] - y, ez = w3[2] - z, pull = on ? 2.6 : 0.55; let dx = ex * pull + (on && !near1 ? 0 : tx), dy = ey * pull + (on && !near1 ? 0 : ty), dz = ez * pull + (on && !near1 ? 0 : tz); const dl = Math.hypot(dx, dy, dz) || 1, top = S.speed * (on ? 1.7 : 1.25), f = dl > top ? top / dl : 1; dx *= f; dy *= f; dz *= f;
        const st = on ? 6.5 : 1.5; let ax = (dx - v[a]) * st, ay = (dy - v[a + 1]) * st, az = (dz - v[a + 2]) * st; if (m && !on) { const k = 1.5; ax += (mx / m - v[a]) * k; ay += (my / m - v[a + 1]) * k; az += (mz / m - v[a + 2]) * k; } const sp = on ? 1.1 : 3.2; ax += sx * sp; ay += sy * sp; az += sz * sp; if (y < S.floor + 1.5) ay += (S.floor + 1.5 - y) * 30; if (S.wall) { const w = S.wall(x, y, z); if (w) { ax += w[0]; ay += w[1]; az += w[2]; } }
        for (const q of parts) { const ox = x - q.o.x, oy = y - q.o.y, oz = z - q.o.z, u = Math.max(0, Math.min(q.far, ox * q.d.x + oy * q.d.y + oz * q.d.z)), hx = ox - q.d.x * u, hy = oy - q.d.y * u, hz = oz - q.d.z * u, h = Math.hypot(hx, hy, hz) || 0.01; if (h < q.r) { const k = (240 * q.power * (1 - h / q.r)) / h; ax += hx * k; ay += hy * k; az += hz * k; } }
        const al = Math.hypot(ax, ay, az), most = parts.length ? 220 : on ? 85 : 34; if (al > most) { const k = most / al; ax *= k; ay *= k; az *= k; } acc[a] = ax; acc[a + 1] = ay; acc[a + 2] = az;
      }
      let X = 0, Yy = 0, Zz = 0; for (let i = 0; i < n; i++) {
        const a = 3 * i, b = 4 * i, c = 2 * i, o = own[i]; v[a] += acc[a] * dt; v[a + 1] += acc[a + 1] * dt; v[a + 2] += acc[a + 2] * dt; let s = Math.hypot(v[a], v[a + 1], v[a + 2]) || 1; const lo = 3.4, hi = 19; if (s < lo || s > hi) { const k = (s < lo ? lo : hi) / s; v[a] *= k; v[a + 1] *= k; v[a + 2] *= k; s *= k; } p[a] += v[a] * dt; p[a + 1] = Math.max(S.floor, p[a + 1] + v[a + 1] * dt); p[a + 2] += v[a + 2] * dt; X += p[a]; Yy += p[a + 1]; Zz += p[a + 2];
        at[b] = p[a]; at[b + 1] = p[a + 1]; at[b + 2] = p[a + 2]; at[b + 3] = S.size * (0.92 + 0.16 * o.k); const k = 1 - Math.exp(-dt * 14); way[b] += (v[a] - way[b]) * k; way[b + 1] += (v[a + 1] * 0.8 - way[b + 1]) * k; way[b + 2] += (v[a + 2] - way[b + 2]) * k; const side = (acc[a] * v[a + 2] - acc[a + 2] * v[a]) / s, roll = Math.max(-1.25, Math.min(1.25, -Math.atan(side / 11))); way[b + 3] += (roll - way[b + 3]) * (1 - Math.exp(-dt * 7));
        // they beat when they climb or turn hard, and slide on still wings between
        const work = Math.min(1, Math.max(0, (acc[a + 1] + 5) / 22 + Math.abs(side) / 60 + (6.5 - s) / 6)), glide = Math.sin(t * 1.7 * o.w + o.a * 5) > 0.25 && work < 0.4 ? 0.06 : 0.42 + 0.5 * work; beat[c] = (beat[c] + dt * o.beat * (0.55 + 0.6 * work)) % (Math.PI * 200); beat[c + 1] += (glide - beat[c + 1]) * (1 - Math.exp(-dt * 6));
      }
      centre.set(X / n, Yy / n, Zz / n); for (let i = parts.length - 1; i >= 0; i--) if ((parts[i].left -= dt) <= 0) parts.splice(i, 1); tick++; aAt.needsUpdate = aWay.needsUpdate = aBeat.needsUpdate = true;
    },
    dispose() { g.dispose(); mat.dispose(); },
  };
  return T;
}
