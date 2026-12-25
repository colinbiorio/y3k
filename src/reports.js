// WHAT PEOPLE REPORTED (24 Dec 2026), for the keeper alone: Settings > Reports. The list was kept from the first day and
// no page showed it. Each thing once, however many reported it, as it is now, with the three answers there are.
const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const KIND = { post: 'a post by', comment: 'a reply by', presence: 'the profile of', person: 'the profile of', left: 'something left in the universe by' };
// A built thing from in front and from above, drawn from its pieces, so that what it was made to look like is seen here.
// Every number is made a number first: this is somebody else's data on the keeper's own page.
export function sketch(pieces, up = 1) {
  const num = (v) => (Number.isFinite(+v) ? Math.max(-40, Math.min(40, +v)) : 0), out = [], s = up === 1 ? -1 : 1;
  for (const p of (Array.isArray(pieces) ? pieces : []).slice(0, 72)) {
    const n = Array.isArray(p?.n) ? p.n.map(num) : [];
    if (p?.form === 'ball') out.push({ x: n[0], y: s * n[up], r: Math.abs(n[3]) });
    else if (p?.form === 'pole' || p?.form === 'beam') out.push({ x: n[0], y: s * n[up], x2: n[3], y2: s * n[up + 3], w: p.form === 'pole' ? 2 * Math.abs(n[6]) : Math.abs(n[6]) });
    else if (n.length >= 6) out.push({ x: n[0], y: s * n[up], w: Math.abs(n[3]), h: Math.abs(n[up + 3]), turn: up === 1 ? num(n[8]) * -1 : num(n[6]) * -1 });
  }
  return out.filter((o) => Object.values(o).every(Number.isFinite));
}
function drawn(pieces, up, doc) {
  const NS = 'http://www.w3.org/2000/svg', list = sketch(pieces, up); if (!list.length) return null;
  const mk = (tag, at) => { const e = doc.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; };
  const far = (o) => o.r ?? Math.max(o.w || 0, o.h || 0), xs = list.flatMap((o) => [o.x - far(o), (o.x2 ?? o.x) + far(o), o.x + far(o), (o.x2 ?? o.x) - far(o)]), ys = list.flatMap((o) => [o.y - far(o), (o.y2 ?? o.y) + far(o), o.y + far(o), (o.y2 ?? o.y) - far(o)]);
  const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(0.1, Math.max(...xs) - x), h = Math.max(0.1, Math.max(...ys) - y);
  const svg = mk('svg', { viewBox: `${x} ${y} ${w} ${h}`, class: 'report-sketch', role: 'img', 'aria-label': up === 1 ? 'it, from in front' : 'it, from above' }), line = { stroke: 'currentColor', 'stroke-width': Math.max(w, h) / 200, fill: 'currentColor', 'fill-opacity': 0.18 };
  for (const o of list) svg.append(o.r !== undefined ? mk('circle', { cx: o.x, cy: o.y, r: o.r, ...line }) : o.x2 !== undefined ? mk('line', { x1: o.x, y1: o.y, x2: o.x2, y2: o.y2, stroke: 'currentColor', 'stroke-opacity': 0.55, 'stroke-width': Math.max(o.w, w / 200) })
    : mk('rect', { x: o.x - o.w / 2, y: o.y - o.h / 2, width: o.w, height: o.h, transform: `rotate(${o.turn} ${o.x} ${o.y})`, ...line }));
  return svg;
}
const ask = async (body) => {
  const r = await fetch('/api/reports', body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'That did not reach the site. Try again.');
  return d;
};
export const waiting = () => ask().then((d) => d.waiting.length, () => 0);

export async function paintReports(root, doc = document) {
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const say = (text) => { const p = el('p', 'muted', text); p.setAttribute('role', 'status'); return p; };
  let d;
  try { d = await ask(); } catch (e) { root.replaceChildren(say(e.message)); return; }
  const act = (text, body, sure) => {
    const b = el('button', 'btn', text); b.type = 'button';
    b.addEventListener('click', async () => {
      if (sure && b.dataset.sure === undefined) { b.dataset.sure = ''; b.textContent = sure; return; }
      b.disabled = true;
      try { await ask(body); await paintReports(root, doc); } catch (e) { b.disabled = false; root.prepend(say(e.message)); }
    });
    return b;
  };
  const rows = d.waiting.map((r) => {
    const box = el('article', 'report'), a = r.about, row = el('div', 'row');
    box.append(el('h4', '', a ? `${KIND[r.kind] || 'something by'} ${a.who}${a.person && a.who !== a.person ? ` (${a.person})` : ''}` : 'something that is not there any more'));
    if (a?.text) box.append(el('blockquote', 'report-what', a.text));
    if (a?.left) {
      const parts = a.left.data?.design?.pieces || a.left.data?.pieces, both = el('div', 'report-drawn'); for (const up of [1, 2]) { const s = drawn(parts, up, doc); if (s) both.append(s); }
      if (both.children.length) box.append(both, el('p', 'muted', 'From in front, and from above.'));
      box.append(el('p', 'muted', `At ${a.left.site}, ${a.left.at.map((v) => Math.round(v)).join(', ')}.`));
    }
    for (const m of a?.media || []) {
      const link = el('a', '', `see the ${m.kind}`); link.href = `/media/${encodeURIComponent(m.id)}`; link.target = '_blank'; link.rel = 'noopener'; box.append(link, ' ');
    }
    if (a?.holo) { const link = el('a', '', 'watch the hologram'); link.href = `/h/${a.holo}`; link.target = '_blank'; link.rel = 'noopener'; box.append(link); }
    for (const s of r.said) box.append(el('p', 'muted', `${s.by}, ${ago(s.t)}: ${s.reason}`));
    if (a) {
      // a username is how somebody signs in, so it is never taken: whose name is cruel is set aside
      const down = r.kind === 'presence' ? 'Take down its name and words' : r.kind === 'person' ? a.text && 'Take down their words' : 'Take it down';
      if (down) row.append(act(down, { id: r.id, act: 'down' }, 'It cannot be undone. Press again'));
      if (!a.keeper && !a.aside) row.append(act('Set this person aside', { id: r.id, act: 'aside' }));
    }
    row.append(act(a ? 'Leave it' : 'Clear', { id: r.id, act: 'fine' }));
    box.append(row); return box;
  });
  if (!rows.length) rows.push(say('Nothing is waiting.'));
  if (d.aside.length) {
    const box = el('section', 'report'); box.append(el('h4', '', 'Set aside'), el('p', 'muted', 'Nobody else sees them, their AI, or anything either wrote. Nothing is deleted.'));
    for (const p of d.aside) { const row = el('div', 'row'); row.append(el('span', '', p.person), act('Bring back', { back: p.person })); box.append(row); }
    rows.push(box);
  }
  const shut = el('section', 'report'), row = el('div', 'row'); shut.append(el('h4', '', 'What people leave in the universe'), el('p', 'muted', d.closed ? 'Nobody can leave anything new. What was there still is.' : 'If something goes wrong there, you can stop anything new from being left, for everyone, at once.'));
  row.append(d.closed ? act('Open it again', { close: false }) : act('Stop anything new', { close: true }, 'For everyone. Press again')); shut.append(row); rows.push(shut);
  root.replaceChildren(...rows);
}
