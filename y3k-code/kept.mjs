// THE KEEPER: what the stop copies before the coder destroys it (11 Dec 2026; CODE.md line 10, One Orion step 2b;
// ASLEEP: the engine does not hand it to the adapter yet).
//
// The judge (stop.mjs) says KEEP when a call would delete or overwrite something git does not hold. Before such a call
// runs, the adapter asks this keeper for a copy (opts.stop.keep); the call goes on only when the copy is whole, else
// the person is asked. So the coder's delete or overwrite becomes one that can be put back.
//
// Where: a folder of y3kode's own (`dir`, never inside the person's project), one entry per call:
//   <dir>/<id>/manifest.json   { id, at, folder, sid, tool, files: [{ path, kind, size, mode, link? }], git: {...} | null }
//   <dir>/<id>/files/<path inside the folder>
// What: each named file as it is now; a folder, everything under it (symlinks as links, never followed); nothing
// outside the folder (the judge asks about those, F4); git's own state when asked (git: true, for reset --hard,
// checkout --, stash drop, branch -D): the work tree's changes as a stash commit (`git stash create`, which touches
// nothing) and every branch's tip, written here only, never as a ref in the person's repo. (Those commits stay in the
// repo's object store until git prunes what nothing points at, about two weeks by default: the manifest says so.)
// Bounds: at most MAX_FILES files and MAX_BYTES bytes a call (more: not kept, so the person is asked), at most
// MAX_ENTRIES entries kept (the oldest go first).
// Put back (`restore`): the files as they were kept, after keeping what is there now as an entry of its own, so a
// restore can itself be undone.

import { lstatSync, readdirSync, mkdirSync, copyFileSync, readlinkSync, symlinkSync, writeFileSync, readFileSync, rmSync, existsSync, chmodSync, realpathSync } from 'node:fs';
import { join, relative, dirname, basename, isAbsolute, sep } from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

export const MAX_FILES = 500;          // files, links and folders together
export const MAX_BYTES = 20 * 1024 * 1024;
export const MAX_ENTRIES = 300;
const ENTRY = /^\d{8}T\d{9}-[0-9a-f]{12}$/;   // time to the ms, a counter, a random part: sorts in the order made   // an entry's folder name: the only names the keeper reads, prunes or restores

const inside = (p, root) => p === root || p.startsWith(root.endsWith(sep) ? root : root + sep);
const real = (p) => { try { return realpathSync(p); } catch { return null; } };
// the real path of the nearest part of `p` that exists (so a folder swapped for a link to elsewhere is seen)
const nearestReal = (p) => { let q = p; for (;;) { const r = real(q); if (r) return r; const up = dirname(q); if (up === q) return null; q = up; } };

let made = 0;   // this process's entries, in order (two keepers in one millisecond still sort as made)

export function createKeeper({ dir, folder, now = () => Date.now(), git = 'git' } = {}) {
  if (!dir || !folder) throw new Error('the keeper needs its own folder and the trusted folder');
  const root = real(folder) || folder;
  if (inside(nearestReal(dir) || dir, root)) throw new Error('the keeper\'s folder must not be inside the project');

  const gitState = () => {
    const run = (args) => { try { return execFileSync(git, ['-C', root, ...args], { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };
    if (run(['rev-parse', '--is-inside-work-tree']) !== 'true') return null;
    const branches = {};
    for (const line of (run(['for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/heads']) || '').split('\n')) {
      const m = /^(\S+) ([0-9a-f]{7,64})$/.exec(line.trim());
      if (m) branches[m[1]] = m[2];
    }
    const stashes = (run(['stash', 'list', '--format=%H']) || '').split('\n').filter((x) => /^[0-9a-f]{7,64}$/.test(x));
    return { head: run(['rev-parse', 'HEAD']), branch: run(['symbolic-ref', '--short', '-q', 'HEAD']), changes: run(['stash', 'create']) || null, branches, stashes,
      note: 'commits git holds only until it prunes what nothing points at (about two weeks by default)' };
  };

  // what is under a path (already known to be inside the folder), into `out`; false when past the bounds or unreadable
  const gather = (abs, out, budget, seen) => {
    if (seen.has(abs)) return true;
    let st;
    try { st = lstatSync(abs); } catch (e) { return e.code === 'ENOENT'; }   // gone already: nothing to lose
    seen.add(abs);
    const rel = relative(root, abs);
    const count = (bytes = 0) => { budget.files += 1; budget.bytes += bytes; return budget.files <= MAX_FILES && budget.bytes <= MAX_BYTES; };
    if (st.isSymbolicLink()) { let link; try { link = readlinkSync(abs); } catch { return false; } out.push({ abs, rel, kind: 'link', size: 0, mode: st.mode, link }); return count(); }
    if (st.isDirectory()) {
      if (!count()) return false;
      let names; try { names = readdirSync(abs); } catch { return false; }
      if (names.length > MAX_FILES) return false;
      if (!names.length) out.push({ abs, rel, kind: 'dir', size: 0, mode: st.mode });
      for (const name of names) if (!gather(join(abs, name), out, budget, seen)) return false;
      return true;
    }
    if (!st.isFile()) return true;   // a socket or a device: not the person's work
    if (!count(st.size)) return false;
    out.push({ abs, rel, kind: 'file', size: st.size, mode: st.mode & 0o777 });
    return true;
  };

  const write = (paths, meta) => {
    if (!Array.isArray(paths) || paths.some((p) => typeof p !== 'string' || !p)) return { ok: false, why: 'not a list of paths' };
    const want = [];
    const budget = { files: 0, bytes: 0 };
    const seen = new Set();
    for (const p of paths) {
      let abs = isAbsolute(p) ? p : join(root, p);
      abs = abs.replace(/[\\/]+$/, '') || sep;   // `dl/` is the link dl, not what it leads to
      // the path as the shell would reach it: its folder's real path, so nothing outside the folder is copied
      const parent = real(dirname(abs));
      if (!parent) continue;   // its folder is not there: nothing to lose
      const at = join(parent, basename(abs));
      if (!inside(at, root) || at === root) return { ok: false, why: 'outside the folder, or the folder itself' };
      // a named link: a write through it lands on what it leads to, so that is kept too (and one leading out is asked)
      let isLink = false;
      try { isLink = lstatSync(at).isSymbolicLink(); } catch {}
      if (isLink) {
        const to = real(at);
        if (to && !inside(to, root)) return { ok: false, why: 'a link that leads outside the folder' };
        if (to && to !== root && !gather(to, want, budget, seen)) return { ok: false, why: `more than ${MAX_FILES} files or ${MAX_BYTES / 1048576} MB` };
      }
      if (!gather(at, want, budget, seen)) return { ok: false, why: `more than ${MAX_FILES} files or ${MAX_BYTES / 1048576} MB, or unreadable` };
    }
    const id = `${new Date(now()).toISOString().replace(/[-:.]/g, '').replace(/Z$/, '')}-${((made = (made + 1) % 65536)).toString(16).padStart(4, '0')}${randomUUID().replace(/-/g, '').slice(0, 8)}`;
    const base = join(dir, id);
    try {
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      mkdirSync(base, { mode: 0o700 });   // fails if it exists: never two calls in one entry
      mkdirSync(join(base, 'files'), { mode: 0o700 });
      for (const f of want) {
        const to = join(base, 'files', f.rel);
        mkdirSync(f.kind === 'dir' ? to : dirname(to), { recursive: true, mode: 0o700 });
        if (f.kind === 'file') copyFileSync(f.abs, to);
        else if (f.kind === 'link') symlinkSync(f.link, to);
      }
      const manifest = { id, at: new Date(now()).toISOString(), folder: root, ...meta, files: want.map(({ abs, ...x }) => x), git: meta.git ? gitState() : null };
      writeFileSync(join(base, 'manifest.json'), JSON.stringify(manifest, null, 1), { mode: 0o600 });
    } catch (e) {
      try { rmSync(base, { recursive: true, force: true }); } catch {}
      return { ok: false, why: String(e.message || e).slice(0, 200) };
    }
    prune();
    return { ok: true, id };
  };

  // the entries by their folder names alone (sorted oldest first): no manifest is trusted for where it is
  const names = () => { try { return readdirSync(dir).filter((n) => ENTRY.test(n) && existsSync(join(dir, n, 'manifest.json'))).sort(); } catch { return []; } };
  const read = (n) => { if (!ENTRY.test(String(n))) return null; try { return { ...JSON.parse(readFileSync(join(dir, n, 'manifest.json'), 'utf8')), id: n }; } catch { return null; } };
  const list = () => names().map(read).filter(Boolean);
  const prune = () => { const all = names(); for (const n of all.slice(0, Math.max(0, all.length - MAX_ENTRIES))) rmSync(join(dir, n), { recursive: true, force: true }); };

  return {
    // → true when everything named is kept whole (the adapter's opts.stop.keep)
    keep(paths, { sid = null, tool = null, git: withGit = false } = {}) {
      return write(paths, { sid, tool, git: !!withGit }).ok === true;
    },
    write,
    list,
    // put an entry's files back where they were, keeping what is there now first; checked whole before anything moves
    restore(id) {
      const m = read(id);
      if (!m) return { ok: false, why: 'no such copy' };
      if (m.folder !== root) return { ok: false, why: 'kept from another folder' };
      const files = Array.isArray(m.files) ? m.files : [];
      const bad = [];
      for (const f of files) {
        const rel = String(f?.rel || '');
        const to = join(root, rel);
        if (!rel || isAbsolute(rel) || rel.split(/[\\/]/).includes('..') || !inside(to, root) || to === root) { bad.push(rel || '(empty)'); continue; }
        const r = nearestReal(dirname(to));
        if (!r || !inside(r, root)) { bad.push(rel); continue; }   // a folder on the way now leads elsewhere
        let st = null; try { st = lstatSync(to); } catch {}
        if (st && st.isDirectory() && f.kind !== 'dir') bad.push(rel);   // a folder now stands where a file was
      }
      if (bad.length) return { ok: false, why: `cannot put back safely: ${bad.slice(0, 5).join(', ')}` };
      const before = write(files.map((f) => join(root, f.rel)), { tool: 'restore', of: id, git: false });
      if (!before.ok) return { ok: false, why: `what is there now could not be kept first (${before.why})` };
      const failed = [];
      for (const f of files) {
        const to = join(root, f.rel);
        try {
          mkdirSync(dirname(to), { recursive: true });
          const r = real(dirname(to));
          if (!r || !inside(r, root)) throw new Error('its folder leads outside');
          if (f.kind === 'dir') { mkdirSync(to, { recursive: true }); continue; }
          rmSync(to, { force: true });
          if (f.kind === 'link') symlinkSync(f.link, to);
          else { copyFileSync(join(dir, id, 'files', f.rel), to); try { chmodSync(to, f.mode); } catch {} }
        } catch (e) { failed.push(`${f.rel}: ${String(e.message || e).slice(0, 80)}`); }
      }
      return failed.length ? { ok: false, partial: true, failed, before: before.id } : { ok: true, before: before.id };
    },
  };
}
