// helmet.js: WHAT A PERSON WEARS WHERE THERE IS NOTHING TO BREATHE. The suit is one of their own five ways to dress (./wear.js), closed
// at the hands and the neck; over it a clear bowl on a ring, so that the face is seen, and a small pack at the back. The ring and
// the pack carry the thread of light of their own colour. (Chosen, not true: a real suit is a hundred kilos and hides the body.)
import * as THREE from 'three';
export function helmet({ rig, K, shape, thread, lite }) {
  const H = shape.at('head'), N = rig.head.position, eye = shape.eyes[0], C = [0, eye[1] + 0.012 - H[1] + N.y, 0.012 + N.z], R = 0.182, low = -0.128;          // on the breast's own axes: a head turns inside it
  const cut = Math.acos(low / R), ball = new THREE.SphereGeometry(R, lite ? 32 : 56, lite ? 20 : 36, 0, Math.PI * 2, 0, cut); ball.scale(1, 1.02, 1.06);
  const glass = K.mat(new THREE.MeshPhysicalMaterial({ color: '#dfe9f2', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.13, envMapIntensity: 1.6, clearcoat: lite ? 0 : 1, clearcoatRoughness: 0.03, depthWrite: false })); glass.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0); diffuseColor.a = clamp(0.05 + 0.42 * rim + dot(reflectedLight.directSpecular, vec3(0.3)), 0.0, 0.95);\n#include <opaque_fragment>'); };
  const put = (geo, mat, x, y, z, rx = 0) => { const o = K.own(rig.torso, geo, mat); o.position.set(x, y, z); o.rotation.x = rx; return o; };
  const bowl = put(ball, glass, ...C); bowl.renderOrder = 6; bowl.castShadow = false;
  const pale = K.mat(new THREE.MeshStandardMaterial({ color: '#d8d2c5', roughness: 0.42, metalness: 0.15 })), dark = K.mat(new THREE.MeshStandardMaterial({ color: '#23262d', roughness: 0.6, metalness: 0.2 })), r = Math.sqrt(R * R - low * low);
  const ring = (rad, tube, mat, dy) => { const o = put(new THREE.TorusGeometry(rad, tube, 14, lite ? 36 : 64), mat, C[0], C[1] + low * 1.02 + dy, C[2], Math.PI / 2); o.scale.set(1, 1.06, 1); return o; };
  ring(r + 0.002, 0.0125, pale, -0.004); ring(r + 0.011, 0.0026, thread, 0.004); ring(r - 0.012, 0.016, dark, -0.022);
  // the pack: two flasks and what joins them, close to the back
  const y = C[1] + low - 0.17, z = -0.150; for (const s of [-1, 1]) { put(new THREE.CapsuleGeometry(0.043, 0.19, lite ? 5 : 10, lite ? 12 : 24), pale, s * 0.052, y, z); put(new THREE.TorusGeometry(0.0445, 0.0022, 8, 28), thread, s * 0.052, y + 0.085, z, Math.PI / 2); }
  const box = new THREE.BoxGeometry(0.13, 0.17, 0.05); put(box, dark, 0, y, z + 0.02);
}
