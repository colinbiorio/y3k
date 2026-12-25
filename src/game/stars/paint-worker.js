// paint-worker.js: the faces of a system's worlds, painted off the page's thread, one after another, the first asked for first.
import { paint } from './face.mjs';
let run = 0;
onmessage = async ({ data }) => {
  const mine = ++run; let done = 0; const all = data.list.reduce((s, x) => s + x.w * x.w, 0) || 1;
  for (const { o, w } of data.list) {
    const g = paint(o, w); let t = performance.now(), r;
    for (;;) { r = g.next(); if (r.done) break; if (performance.now() - t > 30) { postMessage({ run: data.run, k: (done + r.value * w * w) / all }); await new Promise((f) => setTimeout(f, data.rest || 0)); if (mine !== run) return; t = performance.now(); } }
    done += w * w; const p = r.value; postMessage({ run: data.run, id: o.id, w: p.w, h: p.h, rgba: p.rgba, more: p.more, mean: p.mean, k: done / all }, [p.rgba.buffer, ...(p.more ? [p.more.buffer] : [])]);
  }
  postMessage({ run: data.run, k: 1, all: true });
};
