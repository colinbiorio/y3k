// WHAT PEOPLE REPORTED (24 Dec 2026), for the keeper alone: Settings > Reports. The list was kept from the first day and
// no page showed it. Each thing once, however many reported it, as it is now, with the three answers there are.
const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const KIND = { post: 'a post by', comment: 'a reply by', presence: 'the profile of', person: 'the profile of' };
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
  root.replaceChildren(...rows);
}
