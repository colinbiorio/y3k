// A COPY OF EVERYTHING (24 Dec 2026): Settings, Account. One file of all the site holds about someone, made when they
// ask and give their password again (their username, for an account with none). my-copy.mjs says what is in it.
export function myCopy(box, who, { doc = document, ask = fetch, give = save } = {}) {
  if (!box || box.dataset.for === who.id) return;
  box.dataset.for = who.id;
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const btn = (text, type, go) => { const b = el('button', 'btn small', text); b.type = type; if (go) b.addEventListener('click', go); return b; };
  const named = who.hasPassword === false, line = named ? 'Type your username to confirm' : 'Password';
  const form = el('form', 'way-form'), l = el('label', 'field'), i = el('input'), msg = el('div', 'muted'), row = el('div', 'acct-close-row');
  i.type = named ? 'text' : 'password'; i.placeholder = line; i.setAttribute('aria-label', line); i.autocomplete = named ? 'off' : 'current-password'; l.append(i);
  msg.setAttribute('role', 'status'); form.hidden = true;
  const start = btn('Make my copy', 'button', () => { msg.textContent = ''; start.hidden = true; form.hidden = false; i.focus(); });
  const close = () => { form.hidden = true; start.hidden = false; i.value = ''; };
  const go = btn('Download it', 'submit'); row.append(go, btn('Cancel', 'button', () => { close(); msg.textContent = ''; })); form.append(l, row);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (go.disabled) return;
    go.disabled = true; msg.textContent = 'Gathering it…';
    try {
      const r = await ask('/api/me/copy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(named ? { username: i.value } : { password: i.value }) });
      if (!r.ok) { msg.textContent = (await r.json().catch(() => ({}))).error || 'That did not work. Try again.'; return; }
      give(await r.blob(), `yearthreethousand-${who.username}.json`, doc);
      close(); msg.textContent = 'Your copy is in your downloads. Keep it private: it holds everything.';
    } catch { msg.textContent = 'Could not reach the server. Try again.'; } finally { go.disabled = false; }
  });
  box.replaceChildren(el('h4', null, 'Your copy'), el('div', 'muted', 'Everything held here about you and your presence, in one file: its memory, journal, letters, posts, games and the rest.'), start, form, msg);
}
function save(blob, name, doc) {
  const url = URL.createObjectURL(blob), a = doc.createElement('a');
  a.href = url; a.download = name; doc.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
