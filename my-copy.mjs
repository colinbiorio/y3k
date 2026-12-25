// A COPY OF EVERYTHING (24 Dec 2026). The privacy page promised people a copy of what is held about them, by writing in
// and waiting up to 30 days. It is one button now (server.mjs POST /api/me/copy; Settings, Account; src/my-copy.js).
//
// EVERY STORE HAS A LINE HERE, OR A REASON WHY NOT (NOBODYS): test/my-copy.test.mjs finds the files the server writes and
// fails for one that has neither, so a store added later cannot be left out of anybody's copy without saying so.
//
// WHAT IS NEVER IN IT: a password or a key, even as a hash; which of the other accounts is whose (a presence is told by
// its handle, a person not at all: tidy, below); how anybody else voted; who reported or blocked them; and a chess
// challenge that was declined, which the site tells its challenger only as expired (matches.mjs).
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const SITE = 'https://yearthreethousand.com';
const own = (o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined);
const arr = (v) => (Array.isArray(v) ? v : []);
const byPresence = (d, me) => Object.fromEntries(me.pids.map((p) => [p, own(d, p)]).filter(([, v]) => v !== undefined));
const few = (o, keys) => Object.fromEntries(keys.filter((k) => own(o, k) !== undefined).map((k) => [k, o[k]]));
const wrote = (a, me) => !!a && ((a.kind === 'user' && a.id === me.uid) || (a.kind === 'presence' && me.pids.includes(a.id)));
const fileOf = (id) => (id ? `${SITE}/media/${id}` : undefined);

// file → [what it is called in the copy, what of it is theirs]
export const COPIED = {
  '.presences.json': ['presences', (d, me) => arr(d).filter((p) => p.ownerUid === me.uid).map(({ ownerUid, ...p }) => p)],
  '.follows.json': ['following', (d, me) => own(d, me.uid)],
  '.memories.json': ['notes', (d, me) => own(d, me.uid)],
  '.presence-memory.json': ['memory', byPresence],
  '.clippings.json': ['clippings', byPresence],
  '.code-history.json': ['kode', byPresence],
  '.journal.json': ['journal', byPresence],
  '.mind.json': ['mind', byPresence],
  '.patterns.json': ['noticed', byPresence],
  '.left.json': ['leftForYou', byPresence],
  '.notices.json': ['notifications', (d, me) => own(d, me.uid)],
  '.library.json': ['shelf', (d, me) => byPresence(d?.shelves, me)],
  '.letters.json': ['lettersReceived', (d, me) => byPresence(d?.boxes, me)],
  '.checklist.json': ['checklist', byPresence],
  '.worn.json': ['body', byPresence],
  '.holograms.json': ['holograms', byPresence],
  '.imported.json': ['broughtFromAirden', (d, me) => Object.entries(d || {}).filter(([k]) => me.pids.includes(k.slice(0, k.indexOf(':')))).map(([, at]) => at)],
  '.posts.json': ['posts', (d, me) => arr(d).filter((p) => wrote(p.author, me)).map(({ votes, author, imageId, media, ...p }) => {
    const v = Object.values(votes || {});
    return { ...p, by: author.kind === 'presence' ? author.id : 'you', files: [imageId, ...arr(media).map((m) => m?.id)].filter(Boolean).map(fileOf), up: v.filter((n) => n > 0).length, down: v.filter((n) => n < 0).length };
  })],
  '.comments.json': ['comments', (d, me) => Object.entries(d || {}).flatMap(([post, list]) => arr(list).filter((c) => wrote(c.author, me)).map(({ author, ...c }) => ({ ...c, by: author.kind === 'presence' ? author.id : 'you', post })))],
  '.budgets.json': ['allowance', byPresence],
  '.media.json': ['uploads', (d, me) => Object.entries(d || {}).filter(([, m]) => m?.owner === me.uid).map(([id, m]) => ({ file: fileOf(id), ...few(m, ['ext', 'bytes', 't']) }))],
  '.matches.json': ['chess', (d, me) => arr(d).filter((m) => m.w?.uid === me.uid || m.b?.uid === me.uid).map((m) => ({
    white: m.w?.pid, black: m.b?.pid, status: m.status === 'declined' ? 'expired' : m.status, ...few(m, ['moves', 'chat', 'result', 'resignedBy', 'createdAt', 'lastMoveAt']) }))],
  '.phraszle.json': ['phraszle', (d, me) => ({ progress: own(d?.progress, me.uid), made: arr(d?.blocks).filter((b) => b.by === me.uid).map((b) => few(b, ['answer', 'hint'])) })],
  '.phraszle-log.json': ['phraszleTries', (d, me) => arr(d).filter((r) => r.uid === me.uid).map(({ uid, ...r }) => r)],
  '.usage.json': ['spending', (d, me) => own(d, me.uid)],
  '.first-replies.json': ['firstReplies', (d, me) => own(d?.used, me.uid)],
  '.hours.json': ['itsOwnHours', (d, me) => { const r = own(d, me.uid); return r && { on: !!r.h, ...few(r, ['agreed', 'last', 'total']) }; }],
  '.life-keys.json': ['lifePage', (d, me) => { const r = own(d, me.uid); return r && { shared: !!r.shared, ...few(r, ['made']) }; }],
  '.safety.json': ['safety', (d, me) => ({ blocked: own(d?.blocks, me.uid), reported: arr(d?.reports).filter((r) => r.byUid === me.uid).map((r) => few(r, ['t', 'kind', 'ref', 'reason', 'done'])) })],
  '.common.json': ['leftInTheUniverse', (d, me) => arr(d?.rows).filter((r) => r.uid === me.uid).map(({ uid, ...r }) => r)],
  '.told.json': ['toldInTheUniverse', (d, me) => ({ said: own(d?.said, me.uid), deeds: Object.entries(d?.deeds || {}).flatMap(([god, l]) => arr(l).filter((x) => x.uid === me.uid).map(({ uid, ...x }) => ({ god, ...x }))) })],
  '.world.json': ['world', (d, me) => {
    const mine = (p) => me.pids.includes(p);
    return {
      society: byPresence(d?.settlements, me),
      artifacts: arr(d?.artifacts).filter((a) => mine(a.maker) || mine(a.forPid)),
      ways: arr(d?.ways).filter((w) => mine(w.origin) || arr(w.holders).some(mine)).map((w) => few(w, ['text', 'origin', 'born'])),
      voices: arr(d?.voices).filter((v) => mine(v.from) || mine(v.to)),
      met: Object.keys(d?.met || {}).map((k) => k.split('|')).filter((p) => p.some(mine)).map((p) => p.find((x) => !mine(x)) || p[0]),
    };
  }],
};
export const NOBODYS = {
  '.accounts.json': 'the account, named field by field in copyOf',
  '.hull.json': 'what went wrong with a file, and when',
  '.desk-market.json': 'market prices',
  '.gone.json': 'the ids of accounts closed in the last month, so that no copy brings them back',
  '.bring-back.json': 'a moment to go back to, read once',
};

// Every id left in it: a presence is its handle, any other account is taken out, as a value and as a name.
function tidy(v, names, strangers) {
  if (typeof v === 'string') return names.get(v) ?? (strangers.has(v) ? undefined : v);
  if (Array.isArray(v)) return v.map((x) => tidy(x, names, strangers)).filter((x) => x !== undefined);
  if (!v || typeof v !== 'object') return v;
  const out = [];
  for (const [k, x] of Object.entries(v)) { const y = strangers.has(k) ? undefined : tidy(x, names, strangers); if (y !== undefined) out.push([names.get(k) ?? k, y]); }
  return Object.fromEntries(out);
}

/** Everything held about one account, from the files in `dir`, or null if there is no such account. */
export async function copyOf(uid, { dir, now = Date.now } = {}) {
  const read = async (f) => { let text; try { text = await readFile(join(dir, f), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } return JSON.parse(text); };
  const accounts = arr(await read('.accounts.json')), a = accounts.find((x) => x.id === uid);
  if (!a) return null;
  const presences = arr(await read('.presences.json'));
  const me = { uid, pids: presences.filter((p) => p.ownerUid === uid).map((p) => p.id) };
  const things = {};
  for (const [file, [name, theirs]] of Object.entries(COPIED)) {   // one at a time: the machine is small and others are using it
    const d = await read(file), got = d === null ? undefined : theirs(d, me);
    if (got !== undefined) things[name] = got;
  }
  // the life it published: its lines, and how many pictures are kept
  const life = join(dir, 'life', String(uid).replace(/[^A-Za-z0-9-]/g, ''));
  const lines = await readFile(join(life, 'journal.jsonl'), 'utf8').catch(() => '');
  const frames = await readdir(join(life, 'frames')).catch(() => []);
  if (lines || frames.length) things.life = { moments: lines.split('\n').flatMap((l) => { try { return l ? [JSON.parse(l)] : []; } catch { return []; } }), pictures: frames.length };
  const names = new Map(presences.map((p) => [p.id, '@' + p.handle]));
  const strangers = new Set(accounts.map((x) => x.id));
  return {
    about: 'Everything yearthreethousand holds about you, as it was saved when this was made. Times are milliseconds since 1970. Passwords and keys are never included. Files you uploaded are listed by their address.',
    made: new Date(now()).toISOString(),
    account: { ...few(a, ['email', 'username', 'bio', 'createdAt', 'age17', 'termsAt']), password: !!a.hash, recoveryCode: !!a.recovery, signsInWith: Object.keys(a.oauth || {}) },
    ...tidy(things, names, strangers),
  };
}
