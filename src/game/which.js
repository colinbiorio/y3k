// which.js: which world the tab opens on. A file of its own because the door (gate.js) is in every page's start, and
// asking state.js brought the island, the ships and the fighting along with it.
export const WHICH_KEY = 'y3k.world.which';

// The world tab holds two worlds for now: the void (the game, new) and the
// societies (the world that was there first, kept whole). It opens on the one
// the person was last in; the first time, the void.
export function loadWhich(storage) {
  let w = '';
  try { w = storage?.getItem?.(WHICH_KEY) || ''; } catch { w = ''; }
  return w === 'societies' ? 'societies' : 'void';
}
export function saveWhich(storage, which) {
  try { storage?.setItem?.(WHICH_KEY, which === 'societies' ? 'societies' : 'void'); return true; } catch { return false; }
}
