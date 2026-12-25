// star-places.mjs: how far every star is, what it is called and which worlds are known about it: writes src/game/stars/places.js.
//   node scripts/star-places.mjs <folder>
// The folder holds, as fetched in December 2026: from VizieR (CDS; the Harvard mirror), tab-separated: bsc.tsv (V/50: HR, HD, Name,
// SpType, Vmag, B-V), hipmain.tsv (I/239: HIP, HD), hip2.tsv (I/311: HIP, Plx, e_Plx), tenpc.tsv (J/A+A/650/A201, every column); and
// planets.csv from the NASA Exoplanet Archive (pscomppars, nearer than 61.4 pc).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { STARS, STAR_FIELDS } from '../src/game/solar/stars.js';

const dir = process.argv[2], read = (f) => readFileSync(join(dir, f), 'utf8');
function tsv(f) { const L = read(f).split('\n').filter((l) => l && !l.startsWith('#')), H = L[0].split('\t'); return L.slice(3).map((l) => { const c = l.split('\t'); return Object.fromEntries(H.map((h, i) => [h, (c[i] || '').trim()])); }); }
function csv(f) { const L = read(f).trim().split('\n'), H = L[0].split(','); return L.slice(1).map((l) => { const c = [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1]); return Object.fromEntries(H.map((h, i) => [h, (c[i] || '').trim()])); }); }
const num = (x) => (x === '' || x === undefined ? NaN : +x), r = (x, n = 3) => +(+x).toPrecision(n), hd = (s) => +(/(\d+)/.exec(s || '')?.[1] || 0);
// what a star of a type is worth, where its distance was never measured well (main sequence, giants, supergiants)
function guessM(sp, V, bv) { const lum = /Ia|Ib/.test(sp) ? -5.5 : /II(?!I)/.test(sp) ? -2.5 : /III|^g/.test(sp) ? 0.6 : null; if (lum !== null) return lum; const t = 'OBAFGKM'.indexOf(sp.replace(/^[dgsc]/, '')[0]); return t < 0 ? (bv > 0.8 ? 0.6 : 1) : [-4.5, -1, 1.6, 3.2, 4.8, bv > 0.9 ? 0.6 : 6.2, -0.3][t]; }

const bsc = new Map(tsv('bsc.tsv').map((x) => [+x.HR, x])), hipOf = new Map(tsv('hipmain.tsv').filter((x) => x.HD).map((x) => [+x.HD, +x.HIP])), hip2 = new Map(tsv('hip2.tsv').map((x) => [+x.HIP, x]));
const ten = tsv('tenpc.tsv').filter((x) => ['*', 'LM', 'WD'].includes(x.ObjType)), tenHD = new Map(ten.filter((x) => x.HD).sort((a, b) => (num(b.Vmag) || 20) - (num(a.Vmag) || 20)).map((x) => [hd(x.HD), x]))       /* two under one number: the brighter */;
const n = STARS.length / STAR_FIELDS, dist = [], names = {}, byHD = new Map(), byHIP = new Map(), byName = new Map(), more = [], M = { good: 0, guess: 0, near: 0 };
const flat = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const used = new Set();
for (let i = 0; i < n; i++) {
  const hr = STARS[i * STAR_FIELDS], b = bsc.get(hr), id = 'hr' + hr, h = +b.HD, V = STARS[i * STAR_FIELDS + 5], hip = hipOf.get(h), p = hip2.get(hip); let d;
  const t = tenHD.get(h);
  if (t) { d = 1000 / +t.plx; used.add(t); M.near++; } else if (p && +p.Plx > 0 && +p.e_Plx / +p.Plx < 0.35) { d = 1000 / +p.Plx; M.good++; } else { d = -Math.min(3000, Math.max(30, 10 ** ((V - guessM(b.SpType, V, STARS[i * STAR_FIELDS + 6]) + 5) / 5))); M.guess++; }
  dist.push(r(d, 4)); if (h) byHD.set(h, id); if (hip) byHIP.set(hip, id);
  const m = /^\s*(\d*)\s*([A-Z][a-z]{0,2})?\s*(\d?)\s*([A-Z][A-Za-z]{2})\s*$/.exec(b.Name || ''); if (m) names[hr] = m[2] ? `${m[2]}${m[3]} ${m[4]}` : `${m[1]} ${m[4]}`;
  if (t) { byName.set(flat(t.ObjName), id); if (t.GJ) byName.set(flat(t.GJ), id); if (t.Common) byName.set(flat(t.Common), id); }
}
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36);
const ids = new Set();
for (const t of ten) {
  if (used.has(t)) continue; const V = num(t.Vmag), G = num(t.Gmag), g = Number.isFinite(G) ? G : num(t.Gest), c = num(t.GBPmag) - num(t.GRPmag);
  let bv = num(t.Bmag) - V; if (!Number.isFinite(bv)) bv = Number.isFinite(c) ? (t.ObjType === 'WD' ? c * 0.8 : Math.min(2.1, 0.6 + 0.42 * c)) : 1.7; const v = Number.isFinite(V) ? V : g + (Number.isFinite(c) ? 0.02 + 0.0 * c + 0.18 * c * c * 0.9 : 2);
  const name = (t.Common || t.ObjName).replace(/\s+/g, ' '), id = slug(name); if (ids.has(id) || !Number.isFinite(v)) continue; ids.add(id);
  more.push([id, name, r(+t['_RA.icrs'] || +t.RAICRS, 8), r(+t['_DE.icrs'] || +t.DEICRS, 8), r(num(t.pmRA) || 0, 5), r(num(t.pmDE) || 0, 5), r(v, 4), r(Math.max(-0.3, bv), 3), r(1000 / +t.plx, 5)]);
  for (const k of [t.ObjName, t.GJ, t.Common, t.SIMBAD]) if (k) byName.set(flat(k), id); if (t.HD) byHD.set(hd(t.HD), id); if (t.HIP) byHIP.set(hd(t.HIP), id);
}
// the known worlds; a star that has them and is in neither list is added
const known = {}; let lost = 0;
for (const p of csv('planets.csv')) {
  const h = hd(p.hd_name), hp = hd(p.hip_name), one = !/ [BC]$/.test(p.hd_name) || true;
  let id = byName.get(flat(p.hostname)) || (one && h && byHD.get(h)) || (hp && byHIP.get(hp));
  if (!id) {
    const V = num(p.sy_vmag), T = num(p.st_teff), d = num(p.sy_dist); if (!Number.isFinite(V) || !Number.isFinite(d)) { lost++; continue; }
    // its colour from its warmth (Ballesteros 2012, turned round)
    let bv = num(p.sy_bmag) - V; if (Number.isFinite(T)) { let lo = -0.4, hi = 2.4; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (4600 * (1 / (0.92 * m + 1.7) + 1 / (0.92 * m + 0.62)) > T) lo = m; else hi = m; } bv = lo; } if (!Number.isFinite(bv)) bv = 1;
    id = slug(p.hostname); if (ids.has(id)) { lost++; continue; } ids.add(id); more.push([id, p.hostname, r(p.ra, 8), r(p.dec, 8), r(num(p.sy_pmra) || 0, 5), r(num(p.sy_pmdec) || 0, 5), r(V, 4), r(bv, 3), r(d, 5)]);
    byName.set(flat(p.hostname), id); if (h) byHD.set(h, id); if (hp) byHIP.set(hp, id);
  }
  const ms = num(p.st_mass) || 1; let a = num(p.pl_orbsmax), P = num(p.pl_orbper); if (!Number.isFinite(a) && Number.isFinite(P)) a = Math.cbrt(ms * (P / 365.25) ** 2); if (!Number.isFinite(a)) { lost++; continue; }
  (known[id] ||= []).push([p.pl_letter, r(a, 4), Number.isFinite(num(p.pl_bmasse)) ? r(num(p.pl_bmasse)) : 0, Number.isFinite(num(p.pl_rade)) ? r(num(p.pl_rade)) : 0, Number.isFinite(num(p.pl_orbeccen)) ? r(Math.min(0.9, num(p.pl_orbeccen)), 2) : 0]);
}
for (const k of Object.values(known)) k.sort((a, b) => a[1] - b[1]);
const out = `// places.js: HOW FAR EVERY STAR IS, what it is called, and which worlds are known about it. GENERATED by scripts/star-places.mjs: do not
// edit by hand. Sources and thanks: NOTICE.md, "The stars". Parsecs; positions J2000 (degrees), motions in mas a year.
/** one for each star of ../solar/stars.js, in its order; under 0: never measured well, and guessed from what kind of star it is */
export const FAR = [${dist.join(',')}];
/** by HR number: its letter or its number, and its constellation */
export const LETTER = ${JSON.stringify(names).replace(/"(\d+)":/g, '$1:')};
/** nearer than 10 pc, or with a known world nearer than 61 pc, and too faint for the eye: id, name, ra, dec, pm ra (times cos dec), pm dec, V, B-V, far */
export const FAINT = [
${more.sort((a, b) => a[8] - b[8]).map((x) => JSON.stringify(x)).join(',\n')},
];
/** the worlds found so far (NASA Exoplanet Archive, December 2026): letter, how far out (AU), mass and radius (Earth's; 0: not known), how far from a circle */
export const KNOWN = {
${Object.entries(known).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')},
};
`;
writeFileSync(new URL('../src/game/stars/places.js', import.meta.url), out);
console.log(M, 'faint', more.length, 'hosts', Object.keys(known).length, 'worlds', Object.values(known).flat().length, 'lost', lost, 'bytes', out.length);
