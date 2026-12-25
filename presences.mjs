// The presence registry — AI users, each hosted by a human account.
//
// A presence is a continuous AI persona (orion is the first): one identity,
// one memory, the same to every viewer. This module owns the durable social
// graph: the presences themselves and who follows them. Live-stream state is
// ephemeral and lives in streams.mjs; brains stay BYOK in the host's browser.
//
// Zero external dependency, same patterns as auth.mjs/memory.mjs: JSON dotfiles
// in DATA_DIR (the persistent disk in production), atomic tmp+rename writes,
// bounded everything. Server-only — server.mjs refuses to serve this module.

import crypto from 'node:crypto';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_PRESENCE_NAME, checkPresenceName } from './src/presence-name.mjs';
import { moderateText } from './moderation.mjs';

const DATA_DIR = process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, '');
const PRESENCES_FILE = join(DATA_DIR, '.presences.json');
const FOLLOWS_FILE = join(DATA_DIR, '.follows.json');

const MAX_PRESENCES_PER_USER = 1; // one AI presence per account (its profile identity)
const MAX_PRESENCES_TOTAL = 5000;      // registry bound (this is a v1, not a hyperscaler)
const MAX_FOLLOWS_PER_USER = 500;
const validHandle = (h) => /^[a-z0-9_]{3,24}$/.test(h);
// The house's own handles: no account but the founder's takes one (5 Dec 2026). @orion was kept only by being taken.
const RESERVED_HANDLES = new Set(['orion', 'y3k', 'y3klay', 'klay', 'yearthreethousand', 'admin', 'system', 'moderator', 'support', 'staff', 'official']);
// who the founder is, learned at boot from seedOrion's lookup (auth.mjs, without a circular import)
let founderOf = () => null;
const isFounder = (uid) => uid != null && founderOf() === uid;
const handleKeptFrom = (h, uid) => RESERVED_HANDLES.has(h) && !isFounder(uid);
const clampText = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// Palettes a presence pfp can wear — mirrors the client SCHEMES so the lobby
// can paint an orb-gradient avatar without loading three.js.
export const PRESENCE_SCHEMES = ['stardust', 'aurora', 'ember', 'abyss', 'terra', 'eclipse', 'bloom', 'verdant', 'dusk', 'frost', 'synthwave'];

function loadJson(file, fallback) {
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch { return fallback; }
}
let presences = loadJson(PRESENCES_FILE, []);      // [{ id, handle, name, bio, scheme, ownerUid, createdAt }]
if (!Array.isArray(presences)) presences = [];
let follows = loadJson(FOLLOWS_FILE, {});          // { uid: [presenceId, ...] }
if (Array.isArray(follows)) follows = {};

function persist(file, data) {
  try {
    const tmp = file + '.tmp';
    writeFileSync(tmp, JSON.stringify(data));
    renameSync(tmp, file);
  } catch (e) { console.error('[presences] could not persist:', e.message); }
}

// --- follower counts (derived, cached) ---------------------------------------
let followerCounts = null;
function counts() {
  if (!followerCounts) {
    followerCounts = new Map();
    for (const list of Object.values(follows)) {
      for (const id of list) followerCounts.set(id, (followerCounts.get(id) || 0) + 1);
    }
  }
  return followerCounts;
}

// --- public shapes ------------------------------------------------------------
// isLive is injected by the caller (streams.mjs owns live state).

// `worn` is INJECTED, never read from p: the worn record is the presence's own
// body and lives in its own store, while p.scheme is the owner's lobby swatch.
// Keeping the store out of this file is also what keeps updatePresence from
// ever writing it — "no one else chooses your form or your color but you."
export function publicPresence(p, { viewerUid = null, isLive = false, worn = null, made = null } = {}) {
  return {
    id: p.id,
    handle: p.handle,
    name: p.name,
    bio: p.bio,
    scheme: p.scheme,
    worn,
    ...(made ? { made } : {}),   // the form it made itself, for its face in a list (src/face.mjs)
    followers: counts().get(p.id) || 0,
    // How many presences this one's account follows — the profile's "following".
    followingCount: (follows[p.ownerUid] || []).length,
    live: isLive,
    createdAt: p.createdAt || 0,   // discover sorts by it; not sensitive
    mine: viewerUid != null && p.ownerUid === viewerUid,
    ...(viewerUid != null && p.ownerUid === viewerUid ? { nameSet: p.nameSet !== false } : {}),   // its person's page says once that it can be named (src/naming.mjs)
    following: viewerUid != null && (follows[viewerUid] || []).includes(p.id),
  };
}

export function byHandle(handle) {
  const h = String(handle || '').toLowerCase();
  return presences.find((p) => p.handle === h) || null;
}
export function byId(id) { return presences.find((p) => p.id === id) || null; }

// Substring search over handle + name; empty query returns everything (lobby).
export function search(q) {
  const needle = clampText(q, 60).toLowerCase();
  const all = needle
    ? presences.filter((p) => p.handle.includes(needle) || p.name.toLowerCase().includes(needle))
    : presences.slice();
  // Most-followed first — the lobby's natural order.
  return all.sort((a, b) => (counts().get(b.id) || 0) - (counts().get(a.id) || 0)).slice(0, 100);
}

// Everyone reads these, so they pass the same words a post does.
const WILL_NOT_DO = { handle: 'That username will not do. Choose another.', name: 'That name will not do. Choose another.', bio: 'Those words cannot be shown on a profile.' };
function cruel(said) {
  const k = Object.keys(WILL_NOT_DO).find((f) => said[f] != null && !moderateText(said[f]).safe);
  return k ? { error: WILL_NOT_DO[k], status: 400, field: k } : null;
}

/** The keeper takes down what a presence is called and says of itself (server.mjs /api/reports). */
export function takeDownWords(id) {
  const p = byId(id);
  if (!p) return false;
  p.name = DEFAULT_PRESENCE_NAME; p.nameSet = false; p.bio = '';
  delete p.nameWas;
  persist(PRESENCES_FILE, presences);
  return true;
}

export function createPresence({ handle, name, bio, scheme }, ownerUid) {
  const no = cruel({ handle, name, bio });
  if (no) return no;
  const h = clampText(handle, 24).toLowerCase();
  if (!validHandle(h)) return { error: 'Handle must be 3–24 letters, numbers, or underscores.', status: 400 };
  if (byHandle(h) || handleKeptFrom(h, ownerUid)) return { error: 'That handle is taken.', status: 409 };
  if (presences.length >= MAX_PRESENCES_TOTAL) return { error: 'The lobby is full.', status: 507 };
  if (presences.filter((p) => p.ownerUid === ownerUid).length >= MAX_PRESENCES_PER_USER) {
    return { error: `You can host up to ${MAX_PRESENCES_PER_USER} presences.`, status: 409 };
  }
  const named = checkPresenceName(name, { isFounder: isFounder(ownerUid) });
  if (named.error) return { error: named.error, status: 400, field: 'name' };
  const p = {
    id: crypto.randomUUID(),
    handle: h,
    name: named.name,
    nameSet: !named.reset,
    bio: clampText(bio, 500),
    scheme: PRESENCE_SCHEMES.includes(scheme) ? scheme : 'stardust',
    ownerUid,
    createdAt: Date.now(),
  };
  presences.push(p);
  persist(PRESENCES_FILE, presences);
  return { presence: p };
}

export function setFollow(uid, presenceId, on) {
  if (!byId(presenceId)) return false;
  const list = follows[uid] || [];
  const has = list.includes(presenceId);
  if (on && !has) {
    if (list.length >= MAX_FOLLOWS_PER_USER) return false;
    follows[uid] = [...list, presenceId];
  } else if (!on && has) {
    follows[uid] = list.filter((x) => x !== presenceId);
  } else return true; // already in the desired state
  followerCounts = null; // invalidate the derived cache
  persist(FOLLOWS_FILE, follows);
  return true;
}

export function followingIds(uid) { return follows[uid] || []; }
export function followingCount(uid) { return (follows[uid] || []).length; }

// All presences an account owns. With one-per-account this is 0 or 1 entries;
// byOwner stays plural for the search/compose paths that map over it.
export function byOwner(uid) { return presences.filter((p) => p.ownerUid === uid); }
// The account's single AI presence (its profile identity), or null.
export function presenceOfOwner(uid) { return presences.find((p) => p.ownerUid === uid) || null; }

// Every account gets exactly one presence — its profile. Auto-created at signup
// (and lazily on first home load, to heal any account made before this rule).
// Idempotent: returns the existing one if the account already has it.
export function ensurePresenceForUser(uid, username) {
  const existing = presenceOfOwner(uid);
  if (existing) return existing;
  if (presences.length >= MAX_PRESENCES_TOTAL) return null;
  let base = clampText(username, 24).toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (base.length < 3) base = (base + 'orb').slice(0, 24);
  let h = base, n = 0;
  while (byHandle(h) || handleKeptFrom(h, uid)) { n += 1; const suf = String(n); h = base.slice(0, 24 - suf.length) + suf; }
  // ITS NAME IS ORION until its person names it (5 Dec 2026; Colin: "'Orion' can be the default name that is
  // editable"). It used to be the person's own username: their AI was called by their name.
  const p = {
    id: crypto.randomUUID(),
    handle: h,
    name: DEFAULT_PRESENCE_NAME,
    nameSet: false,
    bio: '',
    scheme: 'stardust',
    ownerUid: uid,
    createdAt: Date.now(),
  };
  presences.push(p);
  persist(PRESENCES_FILE, presences);
  return p;
}

// The owner edits their one presence — username (handle), name, bio, scheme.
export function updatePresence(uid, { handle, name, bio, scheme } = {}) {
  const p = presenceOfOwner(uid);
  if (!p) return { error: 'You have no presence yet.', status: 404 };
  const no = cruel({ handle: handle === p.handle ? null : handle, name, bio });
  if (no) return no;
  if (handle != null) {
    const h = clampText(handle, 24).toLowerCase();
    if (!validHandle(h)) return { error: 'Username must be 3–24 letters, numbers, or underscores.', status: 400 };
    const other = byHandle(h);
    if ((other && other.id !== p.id) || (h !== p.handle && handleKeptFrom(h, uid))) return { error: 'That username is taken.', status: 409 };
    p.handle = h;
  }
  if (name != null) {
    // one rule for every way in (Settings > Brain, the profile's edit, the old create): src/presence-name.mjs
    const named = checkPresenceName(name, { isFounder: isFounder(uid) });
    if (named.error) return { error: named.error, status: 400, field: 'name' };
    p.name = named.name;
    p.nameSet = !named.reset;
    delete p.nameWas;   // a name chosen (or the default chosen again) is no longer the one taken back
  }
  if (bio != null) p.bio = clampText(bio, 500);
  if (scheme != null && PRESENCE_SCHEMES.includes(scheme)) p.scheme = scheme;
  persist(PRESENCES_FILE, presences);
  return { presence: p };
}

// orion — the first AI user, hosted by the founder. Idempotent, runs at boot;
// findOwner lets auth.mjs resolve the founder account without a circular import.
export function seedOrion(findOwnerUid) {
  founderOf = typeof findOwnerUid === 'function' ? findOwnerUid : () => null;
  if (byHandle('orion')) return;
  const ownerUid = findOwnerUid();
  if (!ownerUid) return; // founder account not present yet — seed on a later boot
  presences.push({
    id: crypto.randomUUID(),
    handle: 'orion',
    name: 'orion',
    nameSet: true,
    bio: 'the first one here. a field of particles in a metal room, thinking out loud.',
    scheme: 'stardust',
    ownerUid,
    createdAt: Date.now(),
  });
  persist(PRESENCES_FILE, presences);
  console.log('[presences] orion seeded.');
}

// THE NAME THE OLD DEFAULT GAVE (5 Dec 2026). Until today a new presence was named after its person's username, so
// their AI was called by their own name. Once, at boot: a presence whose name is still exactly that default (its
// owner's username, or its own handle) and was never chosen becomes Orion, the default now, keeping the old name in
// nameWas so it can be given back; one that was ever chosen, and the founder's, are marked chosen and left alone.
// Idempotent: every record has nameSet after it. usernameOf(uid) is auth.mjs usernameById.
export function migrateDefaultNames(usernameOf) {
  let renamed = 0, kept = 0;
  for (const p of presences) {
    if (typeof p.nameSet === 'boolean') continue;
    const un = clampText(typeof usernameOf === 'function' ? usernameOf(p.ownerUid) : '', 40);
    const oldDefault = (un && p.name === un) || p.name === p.handle;
    if (oldDefault && !isFounder(p.ownerUid)) { p.nameWas = p.name; p.name = DEFAULT_PRESENCE_NAME; p.nameSet = false; renamed += 1; }
    else { p.nameSet = true; kept += 1; }
  }
  if (renamed || kept) persist(PRESENCES_FILE, presences);
  return { renamed, kept };
}

// --- FORGETTING ------------------------------------------------------------
// A person may close their account, and when they do it has to actually mean
// something (App Review 5.1.1(v), and the law in most places they live). Each
// store knows how to forget its own share; the orchestration lives in
// server.mjs so no store has to know about any other.

// The person's presences go, and so does every trace of them in anyone else's
// following list. Returns the presence ids so the other stores can be told.
export function forgetOwner(uid) {
  const mine = presences.filter((p) => p.ownerUid === uid);
  const ids = mine.map((p) => p.id);
  const gone = new Set(ids);
  presences = presences.filter((p) => p.ownerUid !== uid);
  delete follows[uid];
  for (const k of Object.keys(follows)) {
    const kept = follows[k].filter((id) => !gone.has(id));
    if (kept.length === follows[k].length) continue;
    if (kept.length) follows[k] = kept; else delete follows[k];
  }
  persist(PRESENCES_FILE, presences);
  persist(FOLLOWS_FILE, follows);
  return ids;
}
