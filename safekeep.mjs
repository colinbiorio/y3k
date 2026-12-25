// COPIES OF WHAT IS KEPT, AND THE WAY BACK FROM THEM (24 Dec 2026; RESTORE.md says what to do, and what each way covers).
//
// Every store here is one file. The host keeps a copy of the whole disk once a day, which is the answer to a lost disk and
// a poor one to one damaged file: it takes everybody's whole day back with it. So once an hour each store that has changed
// is copied beside itself, and hull.mjs puts the newest good copy back when a store is found broken, empty or gone, before
// anything has read it.
//
// A copy is of whatever stood there. Nothing in it outlives what the privacy page says: one that has been followed by a
// newer goes a week after that, and whoever closed their account is forgotten again if an old copy ever brings them back
// (forget, gone; server.mjs forgetEverything).
//
// NOT IN IT: uploads (media/) and the pictures and journal of published lives (life/), which are large and written once.
// Those have the host's daily copy.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { mkdir, readFile, readdir, rename, stat, statfs, unlink, writeFile } from 'node:fs/promises';
import { gunzipSync, gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOUR = 3600e3, DAY = 24 * HOUR;
export const EVERY = HOUR, KEPT_FOR = 7 * DAY, ASIDE_FOR = 30 * DAY;
export const MOST_BYTES = 150 * 1024 * 1024, ROOM_LEFT = 100 * 1024 * 1024;   // of the disk's gigabyte
const pack = promisify(gzip);
const STORE = /^\.[a-z][a-z0-9-]*\.json$/;
const COPY = /^(\d{13})\.gz$/;
const GONE = '.gone.json', ASK = '.bring-back.json';

export function createSafekeep({ dir, now = Date.now, most = MOST_BYTES, room = ROOM_LEFT, log = console } = {}) {
  const home = join(dir, '.copies'), at = (name, t) => join(home, name.slice(1), `${t}.gz`);
  const read = (name, fallback) => { try { return JSON.parse(readFileSync(join(dir, name), 'utf8')); } catch { return fallback; } };
  const write = (name, v) => { const f = join(dir, name); writeFileSync(f + '.tmp', typeof v === 'string' ? v : JSON.stringify(v), { mode: 0o600 }); renameSync(f + '.tmp', f); };
  const times = (files) => files.map((f) => COPY.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);

  /** When there are copies of a store from, oldest first. */
  const copies = (name) => { try { return times(readdirSync(join(home, name.slice(1)))); } catch { return []; } };
  const named = () => { try { return readdirSync(home).map((n) => '.' + n).filter((n) => STORE.test(n)); } catch { return []; } };
  /** A store as it was at a moment: the newest copy from then or before that can be read. → { t, text } or null. */
  function asOf(name, when = Infinity) {
    for (const t of copies(name).filter((v) => v <= when).reverse()) {
      try { const text = gunzipSync(readFileSync(at(name, t))).toString('utf8'); JSON.parse(text); return { t, text }; }
      catch (e) { log.error(`[safekeep] a copy of ${name} cannot be read:`, e.message); }
    }
    return null;
  }

  // ---- taking them ---------------------------------------------------------
  const seen = new Map();                  // name → the file's time and size when it was last looked at
  let busy = null;
  async function takeAll() {
    const done = [], t = now();
    let names; try { names = (await readdir(dir)).filter((n) => STORE.test(n) && n !== GONE && n !== ASK); } catch { return done; }
    await mkdir(home, { recursive: true, mode: 0o700 });
    for (const name of names) {            // one at a time: the machine is small and others are using it
      try {
        const st = await stat(join(dir, name)), mark = `${st.mtimeMs}:${st.size}`;
        if (seen.get(name) === mark) continue;
        const newest = copies(name).at(-1);
        if (newest !== undefined && st.mtimeMs <= newest) { seen.set(name, mark); continue; }
        const disk = await statfs(dir).catch(() => null);
        if (disk && disk.bavail * disk.bsize - st.size < room) { log.error('[safekeep] the disk is nearly full: no copies are being taken'); break; }
        const text = await readFile(join(dir, name));
        JSON.parse(text.toString('utf8'));                          // a broken one is not copied
        const file = at(name, t); await mkdir(join(home, name.slice(1)), { recursive: true, mode: 0o700 });
        await writeFile(file + '.tmp', await pack(text), { mode: 0o600 }); await rename(file + '.tmp', file);
        seen.set(name, mark); done.push(name);
      } catch (e) { if (e.code !== 'ENOENT') log.error(`[safekeep] ${name} could not be copied:`, e.message); }
    }
    await tidy(); return done;
  }
  /** One round at a time. → the stores that were copied */
  const take = () => (busy ||= takeAll().finally(() => { busy = null; }));

  /** Which copies go. In the last day every one is kept, before that the last of each day; and one goes a week after the
   *  next was taken, so that what somebody deleted is not here longer than that. */
  function spent(list, t = now()) {
    return list.filter((c, i) => {
      const next = list[i + 1]; if (next === undefined) return false;
      return t - next >= KEPT_FOR || (t - c > DAY && Math.floor(next / DAY) === Math.floor(c / DAY));
    });
  }
  async function tidy() {
    const left = [];
    for (const name of named()) {
      const list = copies(name), go = new Set(spent(list));
      for (const c of list) {
        if (go.has(c)) await unlink(at(name, c)).catch(() => {});
        else left.push({ name, c, newest: c === list.at(-1), bytes: (await stat(at(name, c)).catch(() => ({ size: 0 }))).size });
      }
    }
    let all = left.reduce((n, v) => n + v.bytes, 0);
    for (const v of left.filter((x) => !x.newest).sort((a, b) => a.c - b.c)) { if (all <= most) break; await unlink(at(v.name, v.c)).catch(() => {}); all -= v.bytes; }
    // what was set aside when something broke: a month to look at it, and then the privacy page's word is kept
    for (const f of await readdir(dir).catch(() => [])) { const m = /^\..+\.(?:corrupt|before)-(\d{13})$/.exec(f); if (m && now() - m[1] > ASIDE_FOR) await unlink(join(dir, f)).catch(() => {}); }
    const g = gone(), still = Object.fromEntries(Object.entries(g).filter(([, v]) => now() - v.at < ASIDE_FOR));
    if (Object.keys(still).length !== Object.keys(g).length) write(GONE, still);
  }

  // ---- the way back --------------------------------------------------------
  const back = [];                         // what was put back as this server began
  /** Put the newest good copy where a store should be. → when it is from, or null */
  function putBack(name, when = Infinity) {
    const c = asOf(name, when); if (!c) return null;
    write(name, c.text); back.push({ name, t: c.t }); return c.t;
  }
  /** Asked for by hand (scripts/bring-back.mjs): every store, or some, as it was at a moment. Done once, before any is read;
   *  what stood there is set aside. A store with no copy from then or before is left as it is. */
  function asked() {
    const q = read(ASK, null); if (!q) return [];
    rmSync(join(dir, ASK), { force: true });
    if (!Number.isFinite(q.at)) return [];
    const done = [];
    for (const name of named().filter((n) => !q.stores || q.stores.includes(n))) {
      if (!asOf(name, q.at)) continue;
      const f = join(dir, name); if (existsSync(f)) renameSync(f, `${f}.before-${now()}`);
      done.push({ name, t: putBack(name, q.at) });
    }
    return done;
  }
  /** Every store as it was at a moment, written into another folder: to look at, or to try. */
  function writeOut(to, when = Infinity) {
    mkdirSync(to, { recursive: true, mode: 0o700 }); const out = [];
    for (const name of named()) { const c = asOf(name, when); if (c) { writeFileSync(join(to, name), c.text, { mode: 0o600 }); out.push({ name, t: c.t }); } }
    return out;
  }

  // ---- whoever closed their account ----------------------------------------
  const gone = () => { const g = read(GONE, {}); return g && typeof g === 'object' && !Array.isArray(g) ? g : {}; };
  function forget(uid, pids = []) { try { const g = gone(); write(GONE, { ...g, [uid]: { at: g[uid]?.at || now(), pids } }); } catch (e) { log.error('[safekeep] could not write down who left:', e.message); } }

  let timer = null;
  return {
    take, tidy, spent, copies, named, asOf, putBack, asked, writeOut, forget, gone, back,
    begin(first = 120e3, every = EVERY) { if (timer) return; const go = () => take().catch((e) => log.error('[safekeep]', e.message)); setTimeout(go, first).unref(); timer = setInterval(go, every); timer.unref(); },
    /** How it stands, for the keeper: nothing of what is in them. */
    state() {
      const list = named().map((name) => { const c = copies(name); return { name, copies: c.length, oldest: c[0] ?? null, newest: c.at(-1) ?? null, bytes: c.reduce((n, t) => { try { return n + statSync(at(name, t)).size; } catch { return n; } }, 0) }; });
      return { stores: list, bytes: list.reduce((n, s) => n + s.bytes, 0), putBack: back };
    },
  };
}

const DATA_DIR = process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, '');
export const safekeep = createSafekeep({ dir: DATA_DIR });
