// star.mjs: WHICH STARS THERE ARE, and what each is like. Pure: the server, the page and the suite read it.
//
// Every star the eye can see (../solar/stars.js), every one nearer than 33 light years, and every one within 200 with a world known
// about it, each where it is and as far as it is (places.js). What a star is like comes from its colour and from how bright it
// truly is: its warmth, light, size and mass, by the usual sums (Ballesteros 2012; the main sequence's mass and light).
import { STARS, STAR_FIELDS } from '../solar/stars.js';
import { FAR, FAINT, KNOWN, LETTER } from './places.js';
import { skyWay } from '../space/sol.mjs';
import { ERA } from '../solar/clock.js';

export const LY = 3.261564, PC = 3.0856775814914e13, SUN_M = 4.83;      // light years in a parsec; kilometres in one; how bright the Sun is from ten
const YEARS_BACK = (946728000000 - (Date.UTC(2027, 0, 1) - ERA)) / 31557600000;      // from the epoch the places are given for to the year of the game
const GREEK = { Alp: 'Alpha', Bet: 'Beta', Gam: 'Gamma', Del: 'Delta', Eps: 'Epsilon', Zet: 'Zeta', Eta: 'Eta', The: 'Theta', Iot: 'Iota', Kap: 'Kappa', Lam: 'Lambda', Mu: 'Mu', Nu: 'Nu', Xi: 'Xi', Omi: 'Omicron', Pi: 'Pi', Rho: 'Rho', Sig: 'Sigma', Tau: 'Tau', Ups: 'Upsilon', Phi: 'Phi', Chi: 'Chi', Psi: 'Psi', Ome: 'Omega' };
const OF = { And: 'Andromedae', Ant: 'Antliae', Aps: 'Apodis', Aqr: 'Aquarii', Aql: 'Aquilae', Ara: 'Arae', Ari: 'Arietis', Aur: 'Aurigae', Boo: 'Boötis', Cae: 'Caeli', Cam: 'Camelopardalis', Cnc: 'Cancri', CVn: 'Canum Venaticorum', CMa: 'Canis Majoris', CMi: 'Canis Minoris', Cap: 'Capricorni', Car: 'Carinae', Cas: 'Cassiopeiae', Cen: 'Centauri', Cep: 'Cephei', Cet: 'Ceti', Cha: 'Chamaeleontis', Cir: 'Circini', Col: 'Columbae', Com: 'Comae Berenices', CrA: 'Coronae Australis', CrB: 'Coronae Borealis', Crv: 'Corvi', Crt: 'Crateris', Cru: 'Crucis', Cyg: 'Cygni', Del: 'Delphini', Dor: 'Doradus', Dra: 'Draconis', Equ: 'Equulei', Eri: 'Eridani', For: 'Fornacis', Gem: 'Geminorum', Gru: 'Gruis', Her: 'Herculis', Hor: 'Horologii', Hya: 'Hydrae', Hyi: 'Hydri', Ind: 'Indi', Lac: 'Lacertae', Leo: 'Leonis', LMi: 'Leonis Minoris', Lep: 'Leporis', Lib: 'Librae', Lup: 'Lupi', Lyn: 'Lyncis', Lyr: 'Lyrae', Men: 'Mensae', Mic: 'Microscopii', Mon: 'Monocerotis', Mus: 'Muscae', Nor: 'Normae', Oct: 'Octantis', Oph: 'Ophiuchi', Ori: 'Orionis', Pav: 'Pavonis', Peg: 'Pegasi', Per: 'Persei', Phe: 'Phoenicis', Pic: 'Pictoris', Psc: 'Piscium', PsA: 'Piscis Austrini', Pup: 'Puppis', Pyx: 'Pyxidis', Ret: 'Reticuli', Sge: 'Sagittae', Sgr: 'Sagittarii', Sco: 'Scorpii', Scl: 'Sculptoris', Sct: 'Scuti', Ser: 'Serpentis', Sex: 'Sextantis', Tau: 'Tauri', Tel: 'Telescopii', Tri: 'Trianguli', TrA: 'Trianguli Australis', Tuc: 'Tucanae', UMa: 'Ursae Majoris', UMi: 'Ursae Minoris', Vel: 'Velorum', Vir: 'Virginis', Vol: 'Volantis', Vul: 'Vulpeculae' };
// the names people know, by the letter each has (the International Astronomical Union's list)
const CALLED = { 'Alp CMa': 'Sirius', 'Alp Car': 'Canopus', 'Alp Boo': 'Arcturus', 'Alp1 Cen': 'Alpha Centauri A', 'Alp2 Cen': 'Alpha Centauri B', 'Alp Lyr': 'Vega', 'Alp Aur': 'Capella', 'Bet Ori': 'Rigel', 'Alp CMi': 'Procyon', 'Alp Eri': 'Achernar', 'Alp Ori': 'Betelgeuse', 'Bet Cen': 'Hadar', 'Alp Aql': 'Altair', 'Alp Tau': 'Aldebaran', 'Alp Sco': 'Antares', 'Alp Vir': 'Spica', 'Bet Gem': 'Pollux', 'Alp PsA': 'Fomalhaut', 'Bet Cru': 'Mimosa', 'Alp Cyg': 'Deneb', 'Alp Leo': 'Regulus', 'Eps CMa': 'Adhara', 'Alp Gem': 'Castor', 'Gam Cru': 'Gacrux', 'Lam Sco': 'Shaula', 'Gam Ori': 'Bellatrix', 'Bet Tau': 'Elnath', 'Eps Ori': 'Alnilam', 'Zet Ori': 'Alnitak', 'Del Ori': 'Mintaka', 'Kap Ori': 'Saiph', 'Eps UMa': 'Alioth', 'Alp UMa': 'Dubhe', 'Eta UMa': 'Alkaid', 'Zet UMa': 'Mizar', 'Bet UMa': 'Merak', 'Gam UMa': 'Phecda', 'Del UMa': 'Megrez', 'Alp Per': 'Mirfak', 'Bet Per': 'Algol', 'Alp UMi': 'Polaris', 'Bet UMi': 'Kochab', 'Alp Hya': 'Alphard', 'Alp Ari': 'Hamal', 'Bet Cet': 'Diphda', 'Omi Cet': 'Mira', 'Alp And': 'Alpheratz', 'Bet And': 'Mirach', 'Gam1 And': 'Almach', 'Alp Oph': 'Rasalhague', 'Bet Leo': 'Denebola', 'Gam1 Leo': 'Algieba', 'Alp Cas': 'Schedar', 'Bet Cas': 'Caph', 'Gam Dra': 'Eltanin', 'Alp Dra': 'Thuban', 'Alp CrB': 'Alphecca', 'Gam Cyg': 'Sadr', 'Bet1 Cyg': 'Albireo', 'Eps Peg': 'Enif', 'Bet Peg': 'Scheat', 'Alp Peg': 'Markab', 'Gam Peg': 'Algenib', 'Alp Cep': 'Alderamin', 'Eta Tau': 'Alcyone', 'Alp Col': 'Phact', 'Alp Phe': 'Ankaa', 'Alp Gru': 'Alnair', 'Alp Pav': 'Peacock', 'Eps Sgr': 'Kaus Australis', 'Sig Sgr': 'Nunki', 'The Sco': 'Sargas', 'Eps Vir': 'Vindemiatrix', 'Alp Ser': 'Unukalhai', 'Alp Lep': 'Arneb', 'Bet Lib': 'Zubeneschamali', 'Alp2 Lib': 'Zubenelgenubi', 'Alp Her': 'Rasalgethi', 'Eps Eri': 'Ran', '51 Peg': 'Helvetios', 'Alp2 CVn': 'Cor Caroli' };
/** a star's letter, in words */
const words = (l) => { const m = /^([A-Za-z]+?)(\d?) ([A-Za-z]+)$/.exec(l); if (m) return `${GREEK[m[1]] || m[1]}${m[2] ? ` ${m[2]}` : ''} ${OF[m[3]] || m[3]}`; const n = /^(\d+) ([A-Za-z]+)$/.exec(l); return n ? `${n[1]} ${OF[n[2]] || n[2]}` : l; };

/** its warmth (K) from its colour */
export const warmthOf = (bv) => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
// how much of its light the eye does not see (Flower 1996, as Torres 2010 prints it), by its warmth
function unseen(T) {
  const x = Math.log10(Math.min(50000, Math.max(2600, T))), P = x < 3.7 ? [-19053.7291496456, 15514.4866764412, -4212.78819301717, 381.476328422343] : x < 3.9 ? [-37051.0203809015, 38567.2629965804, -15065.1486316025, 2617.24637119416, -170.623810323864] : [-118115.450538963, 137145.973583929, -63623.3812100225, 14741.2923562646, -1705.87278406872, 78.8731721804990];
  return Math.max(-4.5, P.reduceRight((s, c) => s * x + c, 0));
}
/** what a star is like from what is seen of it: { T, L, r (km), m (the Sun's), kind } */
export function likeOf(M, bv) {
  if (M > 11 && bv > 1.3) M -= 0.2 * Math.min(5, M - 11);                        // the faintest red dwarfs give more of their light as heat than the sum says
  const T = Math.min(42000, Math.max(2500, warmthOf(bv))), L = Math.min(9e5, Math.max(2e-5, 10 ** (-0.4 * (M + unseen(T) - 4.74)))), R = Math.sqrt(L) / (T / 5772) ** 2;
  if (M > 9.5 && T > 5200 && R < 0.08) return { T, L, r: 6900, m: 0.6, kind: 'white dwarf' };
  const on = L < 0.033 ? (L / 0.23) ** (1 / 2.3) : L < 16 ? L ** 0.25 : L < 5.4e4 ? (L / 1.4) ** (1 / 3.5) : L / 32000 * 1.7, big = R > 1.6 * Math.max(1, on) ** 0.9 * (T < 6500 ? 1.15 : 1.9);
  const m = big ? Math.min(25, Math.max(1, T < 5600 && L < 400 ? 1.1 + 0.4 * Math.log10(Math.max(1, L)) : on * 0.8)) : on;
  return { T, L, r: Math.max(0.09, R) * 695700, m: Math.max(0.08, m), kind: big ? (L > 8000 ? 'supergiant' : L > 12 ? 'giant' : 'subgiant') : T < 3900 ? 'red dwarf' : T < 5250 ? 'orange dwarf' : T < 6050 ? 'yellow dwarf' : T < 7400 ? 'yellow-white star' : T < 10000 ? 'white star' : 'blue star' };
}
const n = STARS.length / STAR_FIELDS, at = new Map(); for (let i = 0; i < n; i++) at.set('hr' + STARS[i * STAR_FIELDS], i); FAINT.forEach((x, i) => at.set(x[0], n + i));
export const COUNT = n + FAINT.length;
/** a star's place in the list, or -1 */
export const indexOf = (id) => at.get(id) ?? -1;
const made = new Map(), SOL = { id: 'sol', name: 'the Sun', p: [0, 0, 0], far: 0, M: SUN_M, bv: 0.65, T: 5772, L: 1, r: 695700, m: 1, kind: 'yellow dwarf', known: [], sure: true };
export const known = (id) => id === 'sol' || (typeof id === 'string' && at.has(id));
/** a star by its place in the list: where it stands (pc from the Sun, sol.mjs's axes, in the year of the game), how bright it truly is */
export function starAt(i) {
  let id, name, ra, dec, pr, pd, V, bv, far, sure = true;
  if (i < n) { const o = i * STAR_FIELDS, hr = STARS[o], l = LETTER[hr]; id = 'hr' + hr; [ra, dec, pr, pd, V, bv] = STARS.slice(o + 1, o + 7); far = FAR[i]; if (far < 0) { far = -far; sure = false; } name = l ? CALLED[l] || words(l) : `HR ${hr}`; } else [id, name, ra, dec, pr, pd, V, bv, far] = FAINT[i - n]; const full = (s) => s.replace(/ ([A-Z][A-Za-z]{2})( [A-C])?$/, (all, c, b = '') => (OF[c] ? ` ${OF[c]}${b}` : all)); if (i >= n) name = full(name);
  const mas = 1 / 3600000, d = Math.max(-90, Math.min(90, dec - pd * mas * YEARS_BACK)), p = skyWay(ra - pr * mas * YEARS_BACK / Math.max(0.01, Math.cos(dec * Math.PI / 180)), d).map((x) => x * far);
  return { id, name, p, far, M: V - 5 * Math.log10(far / 10), bv, sure };
}
export function star(id) {
  if (id === 'sol') return SOL; if (!known(id)) return null; let s = made.get(id); if (s) return s;
  s = starAt(at.get(id)); Object.assign(s, likeOf(s.M, s.bv), { known: Object.prototype.hasOwnProperty.call(KNOWN, id) ? KNOWN[id] : [] });
  if (made.size > 4000) made.clear(); made.set(id, s); return s;
}
export const between = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]);
let all = null;
/** every star as [id, x, y, z] once made: for who asks which is nearest */
export const places = () => (all ||= Array.from({ length: COUNT }, (_, i) => { const s = starAt(i); return [s.id, ...s.p]; }));
/** the stars nearest a place (pc), nearest first: up to `most` ids that `ok` lets through */
export function nearestTo(p, most = 30, ok = () => true) {
  const rows = []; for (const s of places()) { const d = Math.hypot(s[1] - p[0], s[2] - p[1], s[3] - p[2]); if (rows.length < most || d < rows[rows.length - 1][1]) { if (!ok(s[0])) continue; let i = rows.length; while (i && rows[i - 1][1] > d) i--; rows.splice(i, 0, [s[0], d]); if (rows.length > most) rows.pop(); } } return rows;
}
/** how far, in words */
export const lyWords = (pc) => { const l = pc * LY; return `${l < 10 ? l.toFixed(1) : Math.round(l).toLocaleString('en-US')} light year${l.toFixed(1) === '1.0' ? '' : 's'}`; };
