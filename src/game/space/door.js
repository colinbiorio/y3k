// door.js: the way to space for view.js: nothing of space is fetched until a ship first climbs out of the air.
export const CLIMB = 2400, SPACE_KEY = 'y3k.space';       // m over the water where a ship leaves the air; where the flight is kept
let made = null;
export const toSpace = () => (made ||= import('./space.js').then((m) => m.createSpace).catch((e) => { made = null; throw e; }));
