// kept.js — WHAT WAS BUILT, KEPT BY THIS BROWSER between visits, under the place it stands in: star/body/latitude,longitude, or
// the void, which is nowhere. Each entry is things.js keep()'s, plain data in metres on that place's own map.
export const THINGS_KEY = 'y3k.game.things', SITES = { void: 'void', island: 'sol/earth/-31.55,159.08' };
export const LIVING_KEY = 'y3k.game.living';
const read = (storage, key = THINGS_KEY) => { try { const o = JSON.parse(storage?.getItem?.(key) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
// what is there and cannot be read is somebody's all the same: it is laid aside under another name, once, before anything is written over it
const aside = (storage, key) => { const s = storage?.getItem?.(key); if (!s) return; try { const o = JSON.parse(s); if (o && typeof o === 'object' && !Array.isArray(o)) return; } catch { /* not to be read */ } if (!storage.getItem(key + '.unread')) storage.setItem(key + '.unread', s); };
export const loadThings = (storage, site) => { const l = read(storage)[site]; return Array.isArray(l) ? l : []; };
/** Writes it down; false when this browser has no room for it, and then what was kept before stands as it was (view.js says so).
 *  `from`: how far the void's numbers have been moved since the page opened */
export function saveThings(storage, site, list, from = null) {
  const all = read(storage), out = from ? list.map((t) => ({ ...t, bodies: t.bodies.map((b) => ({ ...b, at: [b.at[0] + from[0], b.at[1], b.at[2] + from[1]] })) })) : list;
  if (out.length) all[site] = out; else delete all[site];
  try { aside(storage, THINGS_KEY); if (Object.keys(all).length) storage?.setItem?.(THINGS_KEY, JSON.stringify(all)); else storage?.removeItem?.(THINGS_KEY); return true; } catch { return false; }
}
/** …and what lives there, the same way (../living/living.js keep) */
export const loadLiving = (storage, site) => { const l = read(storage, LIVING_KEY)[site]; return Array.isArray(l) ? l : []; };
export function saveLiving(storage, site, list, from = null) {
  const all = read(storage, LIVING_KEY), out = from ? list.map((t) => ({ ...t, at: t.at.map((a) => (t.d.kind === 'animal' ? [a[0] + from[0], a[1], a[2] + from[1], a[3]] : [a[0] + from[0], a[1] + from[1], a[2], a[3]])) })) : list;
  if (out.length) all[site] = out; else delete all[site];
  try { aside(storage, LIVING_KEY); if (Object.keys(all).length) storage?.setItem?.(LIVING_KEY, JSON.stringify(all)); else storage?.removeItem?.(LIVING_KEY); return true; } catch { return false; }
}
