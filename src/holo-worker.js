// holo-worker.js: works out a scene (holo-work.mjs) away from the page's own thread, so that nothing drawn waits for it.
import { JOBS } from './holo-work.mjs';
self.onmessage = ({ data: { id, name, job } }) => {
  try { const g = JOBS[name](job); let v; do v = g.next(); while (!v.done); const out = v.value; self.postMessage({ id, out }, [out.p?.buffer, out.c?.buffer].filter(Boolean)); }
  catch (e) { self.postMessage({ id, failed: String(e?.message || e) }); }
};
