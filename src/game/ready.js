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

/** scene: the new one (nothing that is still drawn somewhere else: its shaders would be waited for there, five seconds of it); most: ms after which it is opened as it is */
export async function ready(renderer, scene, camera, { alive = () => true, most = 6000 } = {}) {
  const t0 = performance.now(), late = () => !alive() || performance.now() - t0 > most;
  try {
    for (const t of picturesOf(scene)) { if (late()) return; if (t.image) renderer.initTexture(t); await next(); }
    if (renderer.extensions.get('KHR_parallel_shader_compile')) await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, Math.max(0, most - (performance.now() - t0))))]);
  } catch (e) { console.warn('[ready]', e); }          // (then the first frame does it, as it used to)
}
