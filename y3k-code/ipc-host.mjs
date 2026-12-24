// The engine inside the y3k desktop app. Electron runs this file in a utility
// process (desktop/code-host.cjs), so the coding tools it starts are neither in
// the window (a reload keeps them running) nor in the app's main process (a
// fault here cannot take the window down).
//
// It speaks to the main process over `process.parentPort` and nothing else —
// no page door, no network. Its one port is the coders' orb tool (orb.mjs):
// loopback, its own token per session, never a page. The main process passes
// on the page's commands (only from the site's own main frame) and shows the
// native dialogs this asks for.
//
//   main → here   { type: 'cmd', id, cmd }            → { type: 'reply', id, result }
//                 { type: 'since', id, after }        → { type: 'reply', id, result: events }
//                 { type: 'consent', id, allowed }    (the person's answer)
//                 { type: 'shutdown' }                → { type: 'bye' } once every tool has stopped
//                 { type: 'shutdown', person: true }  (0.3.42: the person's "Stop every coding session", not a
//                                                      quit or an update: what would go on by itself waits for them)
//   here → main   { type: 'event', event }
//                 { type: 'consent', id, kind, text } (please ask the person)
//                 { type: 'consent.withdraw', id }    (0.3.38: that question is taken back, komputer's
//                                                      stop: close its dialog; its answer is no)
//                 { type: 'restart', version }        (engine.update unpacked a newer
//                                                      version into Y3K_ENGINE_DIR: run it)
//
// An installed app may start a newer engine than the one it shipped with
// (update.mjs), so these messages only ever gain kinds: an app that does not
// know one ignores it.

import { randomInt } from 'node:crypto';
import { configDir, createStore } from './store.mjs';
import { createEngine } from './engine.mjs';
import { describe } from './consent.mjs';
import { reapAll } from './proc.mjs';
import { createOrbServer } from './http.mjs';
import { siteOrigin } from './update.mjs';

export function startHost(port, { env = process.env, store = createStore(configDir(env)), bins, exit = (c) => process.exit(c) } = {}) {
  const asking = new Map();
  // Question numbers start at random (0.3.38): an app from before 0.3.38 sends a dialog's answer to whichever engine
  // runs when it is answered, so after a restart an old dialog's Allow must not match a new engine's question.
  let n = randomInt(1, 2 ** 40) * 1024;
  const post = (m) => { try { port.postMessage(m); } catch { /* main is gone */ } };

  // Every yes that matters is asked in a native dialog, by the main process.
  const byEngine = new Map();   // the engine's id for a question → its id here (to take it back, 0.3.38)
  const consent = (kind, detail, meta = {}) => new Promise((resolve) => {
    const id = ++n;
    const eid = meta?.id == null ? null : String(meta.id);
    if (eid) byEngine.set(eid, id);
    asking.set(id, (allowed) => { if (eid && byEngine.get(eid) === id) byEngine.delete(eid); resolve(allowed); });
    post({ type: 'consent', id, kind, text: describe(kind, detail) });
  });
  // (0.3.38) the engine took a question back (komputer's stop): the app is asked to close its dialog, and the question
  // ends when the app answers for it. An app from before 0.3.38 does not know the message: its dialog stays until the
  // person answers it (the engine counts that answer as no).
  const withdraw = (eid) => {
    const id = byEngine.get(String(eid));
    if (id == null) return false;
    post({ type: 'consent.withdraw', id });
    return true;
  };

  // The coders' orb tool (orb.mjs) needs a door they can reach: the one
  // loopback listener here, for that and nothing else.
  let orbPort = 0;
  // engine.update, when the app says where the site is and where versions go
  const site = siteOrigin(env.Y3K_SITE || '');
  const update = site && env.Y3K_ENGINE_DIR ? { site, root: env.Y3K_ENGINE_DIR, restart: ({ version }) => post({ type: 'restart', version }) } : null;
  const engine = createEngine({ store, consent, withdraw, env, bins, door: () => (orbPort ? `http://127.0.0.1:${orbPort}` : null), update, awake: {} });
  const orbServer = createOrbServer({ engine });
  orbServer.listen().then((p) => { orbPort = p; }).catch(() => { /* no orb tool, everything else as before */ });
  // WHOSE WINDOW (0.3.26, as http.mjs's events): the account its page last spoke for (each command carries its tag),
  // sent the events of that account's conversations and of those begun before conversations had an account
  let mine = null;
  const theirs = (e) => { const h = e?.sid ? engine.ownerOf(e.sid) : (e?.ownerH || null); return !!h && h !== mine; };
  engine.subscribe((event) => { if (!theirs(event)) post({ type: 'event', event }); });

  async function shutdown({ person = false } = {}) {
    engine.shutdown({ person: person === true });
    orbServer.close().catch(() => {});
    for (let i = 0; i < 40 && engine.liveChildren() > 0; i++) await new Promise((r) => setTimeout(r, 100));
    reapAll();
    post({ type: 'bye' });
    setTimeout(() => exit(0), 50);
  }

  port.on('message', async (msg) => {
    const m = msg?.data ?? msg;
    if (!m || typeof m !== 'object') return;
    if (m.type === 'cmd') {
      if (m.cmd && typeof m.cmd === 'object' && 'owner' in m.cmd) mine = engine.ownerHash(m.cmd.owner);
      const result = await engine.handle(m.cmd, { via: 'desktop' });
      post({ type: 'reply', id: m.id, result });
    } else if (m.type === 'since') {
      post({ type: 'reply', id: m.id, result: (engine.since(Math.max(0, m.after | 0)) ?? engine.since(0) ?? []).filter((e) => !theirs(e)) });
    } else if (m.type === 'consent') {
      const fn = asking.get(m.id);
      asking.delete(m.id);
      fn?.(m.allowed === true);
    } else if (m.type === 'shutdown') {
      for (const fn of asking.values()) fn(false);
      asking.clear();
      shutdown({ person: m.person === true });
    }
  });

  return { engine, shutdown };
}

if (process.parentPort) startHost(process.parentPort);
