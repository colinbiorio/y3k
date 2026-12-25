// came.js — WHAT IS KEPT OF THE SEA ROAD, on this device alone: how far along it somebody is, and which of the two cities they last
// sailed from. The gods of the other are told that one thing of it (../../gods.mjs SEEN), and make of it what they will.
const KEY = 'y3k.road', ENDS = ['tyre', 'karnak'];
export function readRoad(storage) { let k = null; try { k = JSON.parse(storage?.getItem?.(KEY) || 'null'); } catch { k = null; } return { to: ENDS.includes(k?.to) ? k.to : 'karnak', s: Number.isFinite(k?.s) && k.s > 0 ? Math.round(k.s) : 0, from: ENDS.includes(k?.from) ? k.from : null }; }
export function keepRoad(storage, o) { const k = { ...readRoad(storage), ...o }; try { storage?.setItem?.(KEY, JSON.stringify(k)); } catch { /* a private window: it is forgotten with the page */ } return k; }
/** the words for the gods of `home`: they came by sea from the other city */
export const cameTo = (storage, home) => { const f = readRoad(storage).from; return f && f !== home ? [`from ${f}`] : []; };
