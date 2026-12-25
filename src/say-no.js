// REPORT OR BLOCK (24 Dec 2026): one small sheet beside anything a stranger wrote or is called: a post, a reply, a
// profile, a shared hologram. It was a browser prompt where an empty answer meant "block", and only posts had it.
// { kind, ref } is what is reported (server.mjs /api/report); { handle, who } whom a block names, and without a handle
// there is nobody to block. Answers 'reported', 'blocked' or null.
const send = async (path, body) => {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { ...(await r.json().catch(() => ({}))), ok: r.ok };
};

export function sayNo({ what, kind, ref, handle = '', who = '', toast = () => {}, doc = document }) {
  return new Promise((resolve) => {
    const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    const btn = (cls, text, on) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', on); return b; };
    const scrim = el('div', 'consent-scrim say-no'), card = el('div', 'consent-card'), acts = el('div', 'consent-acts');
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'say-no-title');
    const h = el('h3', 'consent-title', `Report ${what}`); h.id = 'say-no-title';
    const box = el('textarea', 'say-no-why'); box.maxLength = 400; box.rows = 3; box.placeholder = 'What is wrong with it?'; box.setAttribute('aria-label', 'What is wrong with it?');
    const line = el('p', 'consent-note', 'A person reads every report.' + (handle ? ` If you block ${who}, you stop seeing what they and their AI write${kind === 'left' ? ', and what they left in the world' : ''}. They are not told either way.` : ''));
    const back = doc.activeElement;
    const done = (answer) => { scrim.remove(); doc.removeEventListener('keydown', onKey, true); back?.focus?.(); resolve(answer); };
    const go = async (path, body, said, answer) => {
      for (const b of acts.children) b.disabled = true;
      const r = await send(path, body).catch(() => ({ error: 'That did not reach the site. Try again.' }));
      if (r.ok) { toast(r.said || said); done(answer); return; }
      line.textContent = r.error || 'That did not work. Try again.'; line.setAttribute('role', 'alert');
      for (const b of acts.children) b.disabled = false;
    };
    const report = () => { if (!box.value.trim()) { line.textContent = 'Say what is wrong, in a line.'; line.setAttribute('role', 'alert'); box.focus(); return; }
      go('/api/report', { kind, ref, reason: box.value }, 'Thank you. A person will read this.', 'reported'); };
    acts.append(btn('login-alt consent-cancel', 'cancel', () => done(null)));
    if (handle) acts.append(btn('login-alt say-no-block', `block ${who}`, () => go('/api/blocks', { handle, on: true }, `Blocked ${who}.`, 'blocked')));
    acts.append(btn('create-go say-no-report', 'report', report));
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); return; }
      if (e.key !== 'Tab') return;
      const all = [box, ...acts.children], i = all.indexOf(doc.activeElement);
      e.preventDefault(); all[(i + (e.shiftKey ? all.length - 1 : 1)) % all.length].focus();
    };
    scrim.addEventListener('click', (e) => { if (e.target === scrim && !box.value.trim()) done(null); });
    doc.addEventListener('keydown', onKey, true);
    card.append(h, line, box, acts); scrim.append(card); doc.body.append(scrim); box.focus();
  });
}
