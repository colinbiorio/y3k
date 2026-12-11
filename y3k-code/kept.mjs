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
import { join, relative, dirname, isAbsolute, sep } from 'node:path';
import { execFileSync } from 'node:child_process';

export const MAX_FILES = 500;
export const MAX_BYTES = 20 * 1024 * 1024;
export const MAX_ENTRIES = 300;

const inside = (p, root) => p === root || p.startsWith(root.endsWith(sep) ? root : root + sep);
const real = (p) => { try { return realpathSync(p); } catch { return null; } };

export function createKeeper({ dir, folder, now = () => Date.now(), git = 'git' } = {}) {
  if (!dir || !folder) throw new Error('the keeper needs its own folder and the trusted folder');
  const root = real(folder) || folder;
  if (inside(real(dir) || dir, root)) throw new Error('the keeper\'s folder must not be inside the project');
  let seq = 0;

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

  // the files under a path, as [{ abs, rel, kind, size, mode, link }], within the bounds (null: past them)
  const gather = (abs, out, budget) => {
    let st;
    try { st = lstatSync(abs); } catch { return true; }   // gone already: nothing to lose
    const rel = relative(root, abs);
    if (st.isSymbolicLink()) { out.push({ abs, rel, kind: 'link', size: 0, mode: st.mode, link: readlinkSync(abs) }); return ++budget.files <= MAX_FILES; }
    if (st.isDirectory()) {
      for (const name of readdirSync(abs)) if (!gather(join(abs, name), out, budget)) return false;
      if (!readdirSync(abs).length) out.push({ abs, rel, kind: 'dir', size: 0, mode: st.mode });
      return true;
    }
    if (!st.isFile()) return true;   // a socket or a device: not the person's work
    budget.files += 1; budget.bytes += st.size;
    if (budget.files > MAX_FILES || budget.bytes > MAX_BYTES) return false;
    out.push({ abs, rel, kind: 'file', size: st.size, mode: st.mode & 0o777 });
    return true;
  };

  const write = (paths, meta) => {
    const want = [];
    const budget = { files: 0, bytes: 0 };
    for (const p of paths || []) {
      if (typeof p !== 'string' || !p) continue;
      const abs = isAbsolute(p) ? p : join(root, p);
      // (the path as the shell would reach it: a link in the path resolved, so nothing outside the folder is copied)
      const parent = real(dirname(abs));
      const at = parent ? join(parent, abs.slice(dirname(abs).length + 1)) : abs;
      if (!inside(at, root) || at === root) return { ok: false, why: 'outside the folder, or the folder itself' };
      if (!gather(at, want, budget)) return { ok: false, why: `more than ${MAX_FILES} files or ${MAX_BYTES / 1048576} MB` };
    }
    const id = `${new Date(now()).toISOString().replace(/[-:]/g, '').replace(/\..*$/, '')}-${process.pid}-${++seq}`;
    const base = join(dir, id);
    try {
      mkdirSync(join(base, 'files'), { recursive: true, mode: 0o700 });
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

  const list = () => {
    if (!existsSync(dir)) return [];
    return readdirSync(dir).filter((n) => existsSync(join(dir, n, 'manifest.json'))).sort()
      .map((n) => { try { return JSON.parse(readFileSync(join(dir, n, 'manifest.json'), 'utf8')); } catch { return null; } }).filter(Boolean);
  };
  const prune = () => {
    const all = list();
    for (const m of all.slice(0, Math.max(0, all.length - MAX_ENTRIES))) rmSync(join(dir, m.id), { recursive: true, force: true });
  };

  return {
    // → true when everything named is kept whole (the adapter's opts.stop.keep)
    keep(paths, { sid = null, tool = null, git: withGit = false } = {}) {
      return write(paths, { sid, tool, git: !!withGit }).ok === true;
    },
    write,
    list,
    // put an entry's files back where they were, keeping what is there now first
    restore(id) {
      const m = list().find((x) => x.id === id);
      if (!m) return { ok: false, why: 'no such copy' };
      if (m.folder !== root) return { ok: false, why: 'kept from another folder' };
      const before = write(m.files.map((f) => join(root, f.rel)), { tool: 'restore', of: id, git: false });
      if (!before.ok) return { ok: false, why: `what is there now could not be kept first (${before.why})` };
      for (const f of m.files) {
        const to = join(root, f.rel);
        if (!inside(to, root)) continue;
        mkdirSync(dirname(to), { recursive: true });
        if (f.kind === 'dir') { mkdirSync(to, { recursive: true }); continue; }
        try { rmSync(to, { force: true }); } catch {}
        if (f.kind === 'link') symlinkSync(f.link, to);
        else { copyFileSync(join(dir, id, 'files', f.rel), to); try { chmodSync(to, f.mode); } catch {} }
      }
      return { ok: true, before: before.id };
    },
  };
}
