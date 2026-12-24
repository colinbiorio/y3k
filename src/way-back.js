// A WAY BACK IN (24 Dec 2026): Settings, Account. Someone who forgot their password had lost the account: no mail is sent
// from here, and a password could not be changed. They can change it, and make a recovery code (auth.mjs): shown once,
// here, and never kept by this page.
export const WHY = 'We send no email, so if you forget your password, only a recovery code can bring you back.';
export const KEEP = 'Keep it somewhere safe, away from this device. It is shown once, works once, and replaces any code you made before.';

export function wayBack(box, who, { doc = document, ask = fetch, clip = (t) => navigator.clipboard.writeText(t) } = {}) {
  if (!box) return;
  box.hidden = who?.hasPassword !== true;      // Google or Apple: they are the way back
  if (box.hidden || box.dataset.for === who.id) return;
  box.dataset.for = who.id;
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const btn = (text, go, cls = 'btn small') => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', go); return b; };
  const field = (name, auto) => { const l = el('label', 'field'), i = el('input'); i.type = 'password'; i.placeholder = name; i.setAttribute('aria-label', name); i.autocomplete = auto; l.append(i); return [l, i]; };
  const has = el('div', 'muted', ''), msg = el('div', 'muted'), acts = el('div', 'acct-close-row'), form = el('form', 'way-form'), out = el('div', 'way-code');
  msg.setAttribute('role', 'status'); form.hidden = out.hidden = true;
  const says = (made) => { has.textContent = made ? 'You have a recovery code. It brings you back if you forget your password.' : WHY; };
  let had = !!who.recovery; says(had);
  const [nowL, now] = field('Current password', 'current-password'), [nextL, next] = field('New password', 'new-password');
  let doing = '';
  const close = () => { form.hidden = true; acts.hidden = false; now.value = next.value = ''; };
  const open = (what) => { doing = what; msg.textContent = ''; out.hidden = true; out.replaceChildren(); nextL.hidden = what === 'code'; go.textContent = what === 'code' ? 'Make the code' : 'Change it'; form.hidden = false; acts.hidden = true; now.focus(); };
  const go = el('button', 'btn small', 'Change it'); go.type = 'submit';
  const row = el('div', 'acct-close-row'); row.append(go, btn('Cancel', () => { close(); msg.textContent = ''; }));
  form.append(nowL, nextL, row);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (go.disabled) return;
    const what = doing; go.disabled = true; msg.textContent = 'One moment…';
    try {
      const r = await ask(what === 'code' ? '/api/auth/recovery' : '/api/auth/password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(what === 'code' ? { password: now.value } : { password: now.value, next: next.value }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { msg.textContent = d.error || 'That did not work. Nothing was changed.'; return; }
      close();
      if (what !== 'code') { msg.textContent = `Your password is changed. Everywhere else you were signed in is signed out.${had ? ' Your recovery code went with the old one: make a new one.' : ''}`; says(had = false); return; }
      says(had = true); msg.textContent = KEEP;
      const code = el('code', null, d.code), copy = btn('Copy', async () => { try { await clip(d.code); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select it to copy'; } });
      out.replaceChildren(code, copy, btn('I have kept it', () => { out.hidden = true; out.replaceChildren(); msg.textContent = ''; })); out.hidden = false;
    } catch { msg.textContent = 'Could not reach the server. Try again.'; } finally { go.disabled = false; }
  });
  acts.append(btn('Make a recovery code', () => open('code')), btn('Change password', () => open('change')));
  box.replaceChildren(el('h4', null, 'Password'), has, acts, form, out, msg);
}

// once in this browser, to someone who has been here a day and has nothing to come back with
const TOLD = 'y3k.wayback.told';
export function tellOnce(who, tell, store = localStorage) {
  if (!who?.noWayBack) return false;
  try { if (store.getItem(TOLD) === who.id) return false; store.setItem(TOLD, who.id); } catch { return false; }
  tell('If you forget your password, nothing can bring you back yet. Tap to make a recovery code.');
  return true;
}
