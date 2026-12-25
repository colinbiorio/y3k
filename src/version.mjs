// y3kode's versions, compared by number: is `have` at least `want`? No version is not. (Its own file, so that asking does
// not bring life with it: open-sites.js and room-hands.js ask on every visit.)
export const versionAtLeast = (have, want) => {
  const a = String(have || '').split('.').map((n) => parseInt(n, 10) || 0), b = String(want).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); }
  return true;
};
