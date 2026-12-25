// gulls.js — THE GULLS over the harbours and the shell heap: a card for each wing, beaten in the shader; most ride the wind.
import * as THREE from 'three';
import { HEAP, HARBOUR, at, edgeAt, dice } from './plan.js';

export function createGulls({ root, time, lite = false }) {
  const n = lite ? 22 : 56, R = dice(77), P = [], W = [], O = [], C = [], idx = [], homes = [[...at(HARBOUR.north.at, edgeAt(HARBOUR.north.at) + 35), 15, 46], [...at(HARBOUR.south.at, edgeAt(HARBOUR.south.at) + 30), 13, 40], [HEAP.x, HEAP.z, 9, 24]];
  for (let i = 0; i < n; i++) {
    const h = homes[i % 5 === 4 ? 2 : i % 5 > 2 ? 1 : 0], o = [h[0] + (R() - 0.5) * h[3], h[1] + (R() - 0.5) * h[3], h[2] + R() * 14, 9 + R() * h[3] * 0.5], w = [R() * 6.28, (R() < 0.5 ? -1 : 1) * (6 + R() * 3), R()];
    const v = (x, y, z, c) => { P.push(x, y, z); W.push(...w); O.push(...o); C.push(c, c, c * 1.03); return P.length / 3 - 1; };
    // the body, two triangles that cross; a wing each side in two joints, dark at its tip
    const a = v(0, 0, 0.26, 0.8), b = v(0.05, 0.02, 0, 0.82), c = v(-0.05, 0.02, 0, 0.82), d = v(0, 0.01, -0.3, 0.7); idx.push(a, c, b, b, c, d);
    for (const s of [-1, 1]) { const e = v(s * 0.04, 0.02, 0.1, 0.72), f = v(s * 0.04, 0.02, -0.08, 0.66), g = v(s * 0.36, 0.02, 0.15, 0.62), k = v(s * 0.34, 0.02, -0.06, 0.55), t = v(s * 0.72, 0.02, -0.08, 0.05); idx.push(e, f, g, f, k, g, g, k, t); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aWay', new THREE.Float32BufferAttribute(W, 3)); g.setAttribute('aHome', new THREE.Float32BufferAttribute(O, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(idx);
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), lit = { value: 1 };
  m.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.uniforms.uLit = lit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aWay; attribute vec4 aHome; uniform float uTime;').replace('#include <begin_vertex>', `
    float r = aHome.w, th = aWay.x + uTime * aWay.y / r, own = aWay.z, k = smoothstep( 0.35, 0.6, sin( uTime * 0.31 + own * 40.0 ) ), beat = sin( uTime * ( 13.0 + 3.0 * own ) + own * 50.0 ) * ( 0.12 + 0.88 * k ), ax = abs( position.x );
    vec3 b = position; b.y += ax * ( 0.16 + 0.75 * beat * ax ); float bank = 0.5 * sign( aWay.y ) * ( 9.0 / r ); b.xy = mat2( cos( bank ), sin( bank ), - sin( bank ), cos( bank ) ) * b.xy; vec2 f = vec2( - sin( th ), cos( th ) ) * sign( aWay.y ), side = vec2( f.y, - f.x );
    vec3 transformed = vec3( aHome.x + cos( th ) * r + side.x * b.x + f.x * b.z, aHome.z + 2.2 * sin( uTime * 0.4 + own * 30.0 ) + b.y, aHome.y + sin( th ) * r * 0.8 + side.y * b.x + f.y * b.z );`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLit;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uLit;'); };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.earth = true; root.add(mesh);
  return { homes, update(t, eye, night) { lit.value = 1 - 0.6 * night; mesh.visible = night < 0.6 && Math.hypot(eye.x, eye.z) < 900; }, dispose() { root.remove(mesh); g.dispose(); m.dispose(); } };
}
