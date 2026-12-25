// state.js — WHAT THE VOID KEEPS between visits, and which world the world tab
// opens on. Small, plain, and not believed when it is not what it should be.
import { cleanLit } from './journey.js';
import { LIGHT_NAMES } from './lights.js';
import { FIRST_KIND, cleanKind, cleanLooks } from './kinds.js';
import { cleanBuilding } from './world.js';
import { cleanWeapon } from './combat.js';
import { cleanSpot } from './earth/door.js';

export const STATE_KEY = 'y3k.game.state';
export const MODES = ['survival', 'creative'];
export const ZOOM = { min: 2, max: 12, start: 5.5 };

// mode, light and zoom; which of the five kinds of body the person is, and how each kind was last made to look;
// the building last chosen; the level of bot last called (1..5); the weapon in hand; whether the body sheet has been
// found (until it has, its button beckons: view.js)
export const cleanLevel = (n) => (Number.isInteger(n) && n >= 1 && n <= 5 ? n : 1);
// where the body is: the void, or the first place of the map, Lord Howe Island (the map tab, menu.js)
// (and the town a life has lived in, town.js, where there is one)
// (and anywhere else on the Earth, earth/: `spot` says where)
// (and the sea road between the two cities, road/)
export const PLACES = ['void', 'island', 'town', 'earth', 'city', 'road'];
export const cleanPlace = (p) => (PLACES.includes(p) ? p : 'void');
export const freshState = () => ({ mode: 'survival', light: 'pale', zoom: ZOOM.start, kind: FIRST_KIND, looks: cleanLooks(null), building: 'shelter', level: 1, place: 'void', spot: null, weapon: 'ring', bodyMet: false, beside: true, lit: [] });

export function loadState(storage) {
  const s = freshState();
  let kept = null;
  try { kept = JSON.parse(storage?.getItem?.(STATE_KEY) || 'null'); } catch { kept = null; }
  if (!kept || typeof kept !== 'object') return s;
  if (MODES.includes(kept.mode)) s.mode = kept.mode;
  if (LIGHT_NAMES.includes(kept.light)) s.light = kept.light;
  if (Number.isFinite(kept.zoom)) s.zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, kept.zoom));
  s.kind = cleanKind(kept.kind);
  s.looks = cleanLooks(kept.looks);
  s.building = cleanBuilding(kept.building);
  s.level = cleanLevel(kept.level);
  s.place = cleanPlace(kept.place);
  s.weapon = cleanWeapon(kept.weapon);
  s.spot = cleanSpot(kept.spot); if (s.place === 'earth' && !s.spot) s.place = 'void';
  s.beside = kept.beside !== false;             // does the person's own AI walk with them (beside.js)
  s.lit = cleanLit(kept.lit);                   // the journey's lights already woken (journey.js)
  // found: said so, or (kept from before this was kept) a body of another kind than the first was chosen
  s.bodyMet = kept.bodyMet === true || (typeof kept.kind === 'string' && cleanKind(kept.kind) !== FIRST_KIND);
  return s;
}
export function saveState(storage, s) {
  try { storage?.setItem?.(STATE_KEY, JSON.stringify({ mode: s.mode, light: s.light, zoom: Math.round(s.zoom * 100) / 100, kind: cleanKind(s.kind), looks: cleanLooks(s.looks), building: cleanBuilding(s.building), level: cleanLevel(s.level), place: cleanPlace(s.place), spot: cleanSpot(s.spot), weapon: cleanWeapon(s.weapon), bodyMet: !!s.bodyMet, beside: s.beside !== false, lit: cleanLit(s.lit) })); return true; } catch { return false; }
}

// (which of the tab's two worlds it opens on is which.js's: the page asks that before any of the game is fetched)
export { WHICH_KEY, loadWhich, saveWhich } from './which.js';
