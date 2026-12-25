// ships/pane.js — THE PANE OF GLASS BEFORE THE PILOT (three.js): how fast, by what, going where, the throttle, and the one
// who flies with them as a light that brightens when it speaks. One plane, one picture of 640 x 240, drawn again only when
// what it says has changed, five times a second at most. It is there only while somebody sits behind it.
import * as THREE from 'three';
import { eyeOf, paneAt } from './seat.js';

const W = 640, H = 240;
export function createPane() {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const geo = new THREE.PlaneGeometry(1, H / W), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 6; mesh.frustumCulled = false; mesh.userData.isleShadow = false;
  let said = '', wait = 0, font = null;
  const fit = (t, size, most, weight = 400) => { let s = size; do { g.font = `${weight} ${s}px ${font}`; s -= 2; } while (g.measureText(t).width > most && s > 14); };
  function draw({ big, top, low, thr }, tint, level) {
    font ||= getComputedStyle(document.body).fontFamily || 'sans-serif';
    g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, 'rgba(10,15,30,0.42)'); bg.addColorStop(1, 'rgba(6,9,20,0.72)');
    g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, 30); g.fillStyle = bg; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(190,210,255,0.4)'; g.stroke();
    // the throttle: nine marks up the left, lit as far as it is open; the tenth is the light
    for (let i = 0; i < 10; i++) { const y = H - 34 - i * 19, on = thr >= i + 0.75; g.fillStyle = on ? (i === 9 ? '#ffffff' : '#a9c4ff') : 'rgba(170,190,240,0.2)'; g.fillRect(32, y, 16 + i * 2.6, 9); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(214,226,255,0.86)'; fit(top, 28, 420); g.fillText(top, W / 2, 54);
    g.fillStyle = '#f4f7ff'; fit(big, 64, 420, 500); g.fillText(big, W / 2, 124);
    g.fillStyle = 'rgba(214,226,255,0.7)'; if (low) { fit(low, 26, 420); g.fillText(low, W / 2, 192); }
    // the one who flies with them
    if (tint) { const x = W - 58, y = H / 2, r = 18 + 16 * level, l = g.createRadialGradient(x, y, 0, x, y, r + 18); l.addColorStop(0, '#ffffff'); l.addColorStop(0.12, '#ffffff'); l.addColorStop(0.42, tint); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.beginPath(); g.arc(x, y, r + 18, 0, 2 * Math.PI); g.fill(); }
    tex.needsUpdate = true;
  }
  return {
    mesh,
    // `body`: the ship's own group, turned as it is; `say`: seat.js paneOf; `tint`, `level`: the companion's colour, its voice
    show(body, kind, say, { dt = 0, aspect = 1.6, fov = 60, tint = null, level = 0 } = {}) {
      if (mesh.parent !== body) body.add(mesh);
      const e = eyeOf(kind), p = paneAt(kind, aspect, fov), w = p[3];
      mesh.position.set(e[0] + p[0], e[1] + p[1], e[2] + p[2]); mesh.rotation.set(Math.atan2(-p[1], p[2]), Math.PI, 0, 'YXZ'); mesh.scale.setScalar(w); mesh.visible = true;
      if ((wait -= dt) > 0) return; wait = 0.2;
      const lv = Math.round(level * 5) / 5, k = JSON.stringify([say, tint, lv]); if (k !== said) { said = k; draw(say, tint, lv); }
    },
    hide() { mesh.visible = false; mesh.removeFromParent(); },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); tex.dispose(); },
  };
}
