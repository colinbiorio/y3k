// left-sheet.js — BEFORE A THING IS LEFT FOR EVERYONE: what it will be called, and what that means, said every time. PROMISE is the one
// place those words are; the terms and the privacy page say the same (COMMON.md).
export const PROMISE = [
  ['Who sees it', 'Anyone who comes to this spot, signed in or not. It stands there under your username, with the name you give it. They can walk on it and bump into it, but not move or change it.'],
  ['How long it stays', 'Until you take it back or close your account. If three people report it, it is hidden from everyone else until a person has looked at it, and we may take it down. If we do, you keep your own copy in this browser, and the game tells you when you are next there in this browser.'],
  ['How to take it back', 'Come back to it and press build, then "take back". It goes from everyone else\'s world within a minute or so, and is yours alone again in this browser. A copy may stay in our backups for up to 30 days.'],
];
/** → the name it is to have, or null */
export function askLeave({ name = '', doc = document } = {}) {
  return new Promise((resolve) => {
    const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }, btn = (cls, text, on) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', on); return b; };
    const scrim = el('div', 'consent-scrim'), card = el('div', 'consent-card'), acts = el('div', 'consent-acts'), h = el('h3', 'consent-title', 'Leave it here for everyone?'), back = doc.activeElement; h.id = 'left-title';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', h.id);
    const label = el('label', 'consent-note', 'Its name, as others will read it'), box = el('input', 'say-no-why left-name'); box.type = 'text'; box.maxLength = 48; box.value = name; box.autocomplete = 'off'; label.append(box);
    const done = (v) => { scrim.remove(); doc.removeEventListener('keydown', onKey, true); back?.focus?.(); resolve(v); }, go = () => { const v = box.value.trim(); if (v) done(v); else box.focus(); };
    acts.append(btn('login-alt consent-cancel', 'cancel', () => done(null)), btn('create-go', 'leave it here', go));
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); return; } if (e.key === 'Enter' && doc.activeElement === box) { e.preventDefault(); e.stopPropagation(); acts.lastChild.focus(); return; }
      if (e.key !== 'Tab') return; const all = [box, ...acts.children], i = all.indexOf(doc.activeElement); e.preventDefault(); all[(i + (e.shiftKey ? all.length - 1 : 1)) % all.length].focus();
    };
    doc.addEventListener('keydown', onKey, true); scrim.addEventListener('click', (e) => { if (e.target === scrim) done(null); });
    card.append(h, label, ...PROMISE.map(([q, a]) => { const p = el('p', 'consent-note'); p.append(el('b', '', q + '. '), a); return p; }), acts); scrim.append(card); doc.body.append(scrim); box.focus(); box.select();
  });
}
