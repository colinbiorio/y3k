// ready.js : a place got ready while the last one is still flown: its shaders compiled beside the page, its pictures sent
// to the card one a frame. What was done all at once in the first frame of a new ground stopped the picture there for
// seconds on a slow machine.
const next = () => new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); r(); }); });

/** every picture a scene's materials hold */
export function picturesOf(scene) {
  const out = new Set(), take = (v) => { if (v?.isTexture && !v.isRenderTargetTexture) out.add(v); };
  scene.traverse((o) => { for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { for (const k in m) take(m[k]); for (const u of Object.values(m.uniforms || {})) { take(u?.value); if (Array.isArray(u?.value)) u.value.forEach(take); } } });
  return [...out];
}

/** scene: the new one; lights: what will light it besides its own (their number is part of every program: without it all of
 *  them would be made twice); others: what will come into it and is still drawn elsewhere; most: ms after which it is
 *  opened as it is */
export async function ready(renderer, scene, camera, { lights = [], others = [], alive = () => true, most = 6000 } = {}) {
  const t0 = performance.now(), late = () => !alive() || performance.now() - t0 > most, stand = [];
  try {
    for (const t of picturesOf(scene)) { if (late()) return; if (t.image) renderer.initTexture(t); await next(); }
    if (!renderer.extensions.get('KHR_parallel_shader_compile')) return;
    for (const l of lights) { const s = l.clone(false); s.intensity = 0; stand.push(s); } scene.add(...stand);
    const casts = []; scene.traverse((o) => { if (o.isLight && o.castShadow) casts.push(o); });
    // high over a ground nothing casts a shadow on it, and lower down it does: both, so that neither waits later
    for (const on of casts.length ? [false, true] : [true]) {
      for (const l of casts) l.castShadow = on;
      // one thing after another, a few milliseconds of it in a frame
      const seen = new Set(); let t1 = performance.now();
      for (const o of [scene, ...others].flatMap((s) => { const l = []; s.traverse((x) => { if (x.material) l.push(x); }); return l; })) {
        const key = [].concat(o.material).map((m) => m.uuid).join() + o.receiveShadow + !!o.isInstancedMesh + !!o.isSkinnedMesh; if (seen.has(key)) continue; seen.add(key);
        renderer.compile(o, camera, scene); if (performance.now() - t1 > 6) { await next(); t1 = performance.now(); if (late()) return; }
      }
      while (!late() && !renderer.info.programs.every((p) => p.isReady())) await next();
    }
  } catch (e) { console.warn('[ready]', e); }          // (then the first frame does it, as it used to)
  finally { scene.remove(...stand); }
}
