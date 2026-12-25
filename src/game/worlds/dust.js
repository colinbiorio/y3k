// dust.js: WHAT A FOOT DOES TO THE GROUND OF ANOTHER WORLD. A print, which stays as long as you are about (on the Moon it would stay for
// millions of years: here, the last few hundred), and the dust it throws. True: with no air each grain flies its own arc and all of
// them come down together, never a cloud, and the weaker the world pulls the further they go. Where there is air it hangs a little.
import * as THREE from 'three';
export function createDust(scene, { g = 1.62, air = 0, sun, day, hue = [0.4, 0.38, 0.36], height, lite = false }) {
  const N = lite ? 120 : 360, P = lite ? 300 : 1100, group = new THREE.Group(); group.userData.world = true; scene.add(group); let n = 0, q = 0, side = 1, last = null, dir = [0, 1], T = 0;
  // the print: the hollow of a sole with ridges across it, lit by the low sun as a hollow is
  const pg = new THREE.PlaneGeometry(0.17, 0.36); pg.rotateX(-Math.PI / 2); pg.setAttribute('aBorn', new THREE.InstancedBufferAttribute(new Float32Array(N).fill(-1e9), 1));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { uSun: sun, uDay: day, uT: { value: 0 } },
    vertexShader: 'varying vec2 vQ; varying vec3 vS; uniform vec3 uSun; varying float vOut; void main() { vQ = uv * 2.0 - 1.0; mat3 m = mat3(instanceMatrix); vS = normalize(uSun) * m; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vOut = 1.0 - smoothstep(14.0, 42.0, -p.z); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vQ; varying vec3 vS; varying float vOut; uniform float uDay;
      float sole(vec2 q) { float w = mix(0.50, 0.66, smoothstep(-0.2, 0.55, -q.y)) - 0.12 * smoothstep(0.1, -0.35, -q.y) * smoothstep(-0.9, -0.3, -q.y) , e = max(abs(q.x) - w, 0.0), k = max(abs(q.y) - 0.5, 0.0); float r = length(vec2(q.x / w, k / 0.40)); float in_ = 1.0 - smoothstep(0.82, 1.0, max(r, abs(q.x) / w)); return -in_ * (0.75 + 0.25 * smoothstep(-0.2, 0.2, sin(q.y * 26.0))) + 0.35 * smoothstep(1.35, 1.05, max(r, abs(q.x) / w)) * (1.0 - in_); }
      void main() { vec2 e = vec2(0.075, 0.0); float h = sole(vQ), dx = (sole(vQ + e) - sole(vQ - e)) / 0.15, dy = (sole(vQ + e.yx) - sole(vQ - e.yx)) / 0.15; float low = clamp(vS.y, 0.05, 1.0), s = -(dx * vS.x * 0.28 - dy * vS.z * 0.14) / low * 0.55 * smoothstep(-0.02, 0.06, vS.y); s = clamp(s, -0.75, 0.5) + 0.22 * min(h, 0.0); s *= vOut * uDay; if (abs(s) < 0.01) discard; gl_FragColor = vec4(vec3(s > 0.0 ? 1.0 : 0.0), abs(s) * (s > 0.0 ? 0.35 : 0.9)); }` });
  const prints = new THREE.InstancedMesh(pg, pm, N); prints.frustumCulled = false; prints.renderOrder = 1; prints.count = 0; group.add(prints);
  // the grains: each one's start, its throw and when; the arc is reckoned where it is drawn
  const G = new THREE.BufferGeometry(), at = new Float32Array(3 * P), to = new Float32Array(3 * P), born = new Float32Array(P).fill(-1e9); G.setAttribute('position', new THREE.BufferAttribute(at, 3)); G.setAttribute('aTo', new THREE.BufferAttribute(to, 3)); G.setAttribute('aBorn', new THREE.BufferAttribute(born, 1));
  const gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uG: { value: g }, uAir: { value: air }, uDay: day, uHue: { value: new THREE.Color(...hue) }, uPx: { value: 700 } },
    vertexShader: `attribute vec3 aTo; attribute float aBorn; uniform float uT, uG, uAir, uPx; varying float vA; void main() { float t = uT - aBorn, fall = 2.0 * aTo.y / uG, life = uAir > 0.05 ? 1.6 + fall : fall; vec3 p = position; float d = uAir > 0.05 ? (1.0 - exp(-t * 3.0)) / 3.0 : t; p.xz += aTo.xz * d; p.y += uAir > 0.05 ? max(0.0, aTo.y * d - 0.06 * uG * t * t) : aTo.y * t - 0.5 * uG * t * t;
      vA = t < 0.0 || t > life ? 0.0 : uAir > 0.05 ? 0.35 * (1.0 - t / life) : 0.85; vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = vA > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = clamp((uAir > 0.05 ? 0.05 + 0.10 * t : 0.011) * uPx / -v.z, 1.0, 40.0); }`,
    fragmentShader: 'uniform vec3 uHue; uniform float uDay; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(uHue * (0.15 + 1.1 * uDay), vA * (1.0 - r * r)); }' });
  const grains = new THREE.Points(G, gm); grains.frustumCulled = false; grains.renderOrder = 2; group.add(grains);
  const M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  function puff(x, y, z, k) {
    const many = Math.min(P / 4, Math.round((lite ? 10 : 26) * k));
    for (let i = 0; i < many; i++) { const a = Math.random() * 6.2832, r = Math.random(), v = (0.25 + 0.9 * r) * Math.min(2.2, 0.5 + 0.5 * k); at.set([x + Math.sin(a) * 0.07, y + 0.01, z + Math.cos(a) * 0.12], 3 * q); to.set([Math.sin(a) * v * 0.6 + dir[0] * v * 0.7, (0.25 + 0.55 * Math.random()) * v, Math.cos(a) * v * 0.6 + dir[1] * v * 0.7], 3 * q); born[q] = T; q = (q + 1) % P; }
    for (const k2 of ['position', 'aTo', 'aBorn']) G.attributes[k2].needsUpdate = true;
  }
  return {
    /** a foot has come down (or, `hard` metres a second, a whole body) */
    step(x, z, speed = 1, yaw = null, hard = 0) {
      if (last) { const dx = x - last[0], dz = z - last[1], l = Math.hypot(dx, dz); if (l > 0.12 && l < 4) dir = [dx / l, dz / l]; } last = [x, z]; if (yaw !== null) dir = [Math.sin(yaw), Math.cos(yaw)];
      const y = height(x, z), e = 0.12, sx = (height(x + e, z) - height(x - e, z)) / (2 * e), sz = (height(x, z + e) - height(x, z - e)) / (2 * e); if (Math.hypot(sx, sz) > 0.9) return;
      for (const s of hard ? [1, -1] : [(side = -side)]) { const w = hard ? 0.11 * s : 0; Y.set(-sx, 1, -sz).normalize(); Z.set(-dir[0], sx * -dir[0] + sz * -dir[1], -dir[1]).normalize(); X.crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z).setPosition(x + dir[1] * w, y + 0.012, z - dir[0] * w); prints.setMatrixAt(n % N, M); n += 1; }
      prints.count = Math.min(n, N); prints.instanceMatrix.needsUpdate = true; puff(x, y, z, hard ? 1 + hard * 0.7 : 0.25 + 0.22 * speed);
    },
    update(t, px) { T = t; gm.uniforms.uT.value = t; gm.uniforms.uPx.value = px; }, read: () => ({ prints: Math.min(n, N), thrown: n }),
    dispose() { scene.remove(group); prints.dispose(); pg.dispose(); pm.dispose(); G.dispose(); gm.dispose(); },
  };
}
