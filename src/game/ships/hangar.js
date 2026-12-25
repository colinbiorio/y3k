// ships/hangar.js — WHERE A SHIP STANDS TO BE LOOKED AT while it is being painted (../shipyard.js): a wide dark floor under a
// low grey sky, one soft sun, the ship over it with its gear down, and an eye that goes round it. It draws with whatever
// renderer it is given (the game's own: a second one would be a second WebGL canvas, which a phone may not have to spare)
// and leaves it as it found it.
import * as THREE from 'three';
import { KIND, placeShip, stepShip } from '../ships.js';

const SKY = `
  varying vec3 vD; uniform float uEnv;
  void main() {
    vec3 d = normalize(vD), s = normalize(vec3(0.55, 0.42, 0.5)); float h = d.y;
    vec3 c = mix(vec3(0.50, 0.46, 0.47), vec3(0.17, 0.18, 0.235), smoothstep(0.0, 0.6, h));
    c += vec3(0.42, 0.33, 0.25) * pow(max(dot(d, s), 0.0), 5.0) + vec3(0.16, 0.12, 0.1) * exp(-abs(h) * 9.0);
    c *= 0.93 + 0.07 * sin(h * 34.0 + d.x * 5.0 + sin(d.z * 4.0));
    if (h < 0.0) c = mix(c, vec3(0.045, 0.05, 0.058), smoothstep(0.0, -0.16, h));
    if (uEnv > 0.5) { c *= 1.35; c += vec3(2.6, 2.5, 2.35) * smoothstep(0.9, 0.98, dot(d, normalize(vec3(-0.5, 0.75, 0.2)))); }
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const DIR = 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

export function createHangar(renderer, { lite = false, calm = false } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 9000), off = [];
  const skyG = new THREE.SphereGeometry(1, 32, 24), skyM = new THREE.ShaderMaterial({ uniforms: { uEnv: { value: 0 } }, vertexShader: DIR, fragmentShader: SKY, side: THREE.BackSide, depthWrite: false });
  const dome = new THREE.Mesh(skyG, skyM); dome.frustumCulled = false; dome.renderOrder = -10; off.push(skyG, skyM);
  // the light round it, from that same sky
  { const s = new THREE.Scene(), m = skyM.clone(); m.uniforms.uEnv.value = 1; m.toneMapped = false; s.add(new THREE.Mesh(skyG, m)); const p = new THREE.PMREMGenerator(renderer), was = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const rt = p.fromScene(s, 0.01, 0.1, 10); renderer.toneMapping = was; p.dispose(); m.dispose(); scene.environment = rt.texture; off.push(rt); }
  scene.add(dome);
  const sun = new THREE.DirectionalLight(0xffe9d2, 3.1); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const floorM = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.42, metalness: 0.2 });
  floorM.onBeforeCompile = (sh) => {
    sh.uniforms.uR = floorM.userData.r;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float uR;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat fr = length(vAt.xz), fq = fr / uR, fd = fwidth(fq) + 1e-5; float ln = 0.0; for (int i = 0; i < 3; i++) { float at = i == 0 ? 1.0 : i == 1 ? 1.04 : 1.5; ln = max(ln, 1.0 - smoothstep(0.0015, 0.0015 + fd, abs(fq - at))); } float an = atan(vAt.z, vAt.x) * 72.0 / 6.2832, ad = fwidth(an); ln = max(ln, (1.0 - smoothstep(0.03, 0.03 + ad, abs(fract(an) - 0.5))) * step(1.04, fq) * step(fq, 1.08)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.33, 0.22), ln * 0.4);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = 1.0 - smoothstep(2.2, 7.0, fq);');
  };
  floorM.userData.r = { value: 1 }; floorM.transparent = true;
  const floorG = new THREE.CircleGeometry(1, 96); floorG.rotateX(-Math.PI / 2); const floor = new THREE.Mesh(floorG, floorM); floor.receiveShadow = true; scene.add(floor); off.push(floorG, floorM);
  let art = null, ship = null, S = null, t = 0, spun = 0;
  const eye = { yaw: 0.72, pitch: 0.2, far: 1 }, want = { ...eye };
  return {
    scene, camera, eye: want, get ship() { return ship; },
    // the ship to look at: its kind, and the drawing of it (this puts the drawing away when another comes)
    show(kind, made) {
      if (art) { scene.remove(art.group); art.dispose(); }
      const same = S === KIND[kind]; S = KIND[kind]; art = made; scene.add(art.group);
      art.group.traverse((o) => { if (o.isMesh && !o.material.transparent && !o.material.isShaderMaterial) { o.castShadow = true; o.receiveShadow = true; } });
      if (!same) { ship = placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, kind); ship.p = [0, S.hover, 0]; for (let i = 0; i < 240; i++) stepShip(ship, { move: [0, 0], yaw: Math.PI, pitch: 0, down: true }, 1 / 30); ship.p[0] = ship.p[2] = 0; want.far = 1; }
      const R = S.length * 0.62; floor.scale.setScalar(R * 8); // (its rings are in its own units: see uR)
      floorM.userData.r.value = 1 / 8 * 1.05; const c = sun.shadow.camera, w = S.length * 0.62; c.left = c.bottom = -w; c.right = c.top = w; c.near = 0.1; c.far = S.length * 4; c.updateProjectionMatrix();
      sun.position.set(0.55, 0.62, 0.5).multiplyScalar(S.length * 1.6); sun.shadow.normalBias = S.length * 0.0012;
    },
    turn(dx, dy) { want.yaw += dx; want.pitch = Math.min(1.35, Math.max(-0.04, want.pitch + dy)); spun = 6; },
    nearer(k) { want.far = Math.min(1.8, Math.max(0.28, want.far * k)); },
    // one picture: `room` is what of the canvas is left to see it in, as parts of its width and height from the top left
    frame(dt, { w, h, room = [0, 0, 1, 1], drive = 0 } = {}) {
      if (!art) return;
      t += dt; spun -= dt; if (spun < 0 && !calm) want.yaw += dt * 0.09;
      const k = 1 - Math.exp(-7 * dt); for (const q of ['yaw', 'pitch', 'far']) eye[q] += (want[q] - eye[q]) * k;
      ship.thrust += (drive - ship.thrust) * (1 - Math.exp(-3 * dt)); ship.jet = [0, 0, -1];
      art.update(ship, { t, dt, aboard: true, night: 0.35 });
      const rw = room[2] - room[0], rh = room[3] - room[1], as = (w * rw) / (h * rh);
      camera.aspect = w / h; const tan = Math.tan((camera.fov * Math.PI) / 360);
      const tall = S.tall || Math.max(S.keel * 2, S.beam * 0.5), span = Math.max(S.length * 0.56, tall), d = Math.max(span / (tan * as * rh), tall * 0.75 / (tan * rh)) * eye.far;
      const mid = ship.p[1] + (S.view > 300 ? 38 : S.view > 30 && S.view < 40 ? 4.5 : 0), cp = Math.cos(eye.pitch);
      camera.near = S.length * 0.01; camera.far = S.length * 60; camera.position.set(d * Math.sin(eye.yaw) * cp, Math.max(S.length * 0.012, mid + d * Math.sin(eye.pitch)), d * Math.cos(eye.yaw) * cp); camera.lookAt(0, mid, 0);
      camera.setViewOffset(w, h, w * (0.5 - (room[0] + room[2]) / 2), h * (0.5 - (room[1] + room[3]) / 2), w, h); camera.updateMatrixWorld();
      dome.position.copy(camera.position); dome.scale.setScalar(S.length * 30);
      const was = [renderer.toneMapping, renderer.toneMappingExposure, renderer.shadowMap.enabled, renderer.shadowMap.type, renderer.shadowMap.autoUpdate, renderer.autoClear];
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = true; renderer.autoClear = true;
      renderer.render(scene, camera);
      [renderer.toneMapping, renderer.toneMappingExposure, renderer.shadowMap.enabled, renderer.shadowMap.type, renderer.shadowMap.autoUpdate, renderer.autoClear] = was;
    },
    wear(look) { art?.wear?.(look); },
    dispose() { if (art) { scene.remove(art.group); art.dispose(); art = null; } for (const o of off) o.dispose(); sun.shadow.map?.dispose(); sun.dispose(); },
  };
}
