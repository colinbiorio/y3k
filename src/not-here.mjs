// A PART OF THE SITE THAT DID NOT COME (25 Dec 2026). Chess, life, kode, the world and the rest are fetched when they are
// first opened. With no connection each was an empty page and a line that went away, and the world opened the old
// societies in place of the game. Now the page itself says so, with a way to ask again; it asks by itself the moment the
// device is back on a network; and a part that will not come though there is a network is asked for afresh, with the page.
export const STOPPED = {
  net: { line: 'There is no connection just now. This opens as soon as there is.', press: 'try again' },
  site: { line: 'This did not arrive.', press: 'try again' },
  afresh: { line: 'This still did not arrive. The page may be older than the site.', press: 'reload the page' },
};

const back = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);

/** Say it in `grid`, and ask again (`again`) on a press or when the network is back. times: how often it has now failed. */
export function notHere(grid, again, { times = 1, win = globalThis.window, online = back, reload = () => location.reload() } = {}) {
  const afresh = times > 1 && online(), w = afresh ? STOPPED.afresh : online() ? STOPPED.site : STOPPED.net;
  grid.innerHTML = `<div class="home-empty not-here" role="status"><p>${w.line}</p><button type="button" class="create-go">${w.press}</button></div>`;
  const el = grid.querySelector?.('.not-here');
  const off = () => win?.removeEventListener?.('online', on);
  function on() { const mine = el?.isConnected; off(); if (mine) again(); }
  if (!el) return;
  win?.addEventListener?.('online', on);
  el.querySelector('button').addEventListener('click', () => { off(); if (afresh) reload(); else again(); });
}
