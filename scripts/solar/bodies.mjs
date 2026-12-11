// bodies.mjs — writes src/game/solar/bodies.js from NAIF's kernels (read as text) and the tables copied below from the
// pages named beside them (all fetched 20-21 November 2026). usage:
//
//   node scripts/solar/bodies.mjs <folder holding pck00011.tpc and gm_de440.tpc> <out folder> <id,id,...>
//
// The last argument is the bodies that have an ephemeris: only those are written (SOLAR.md lists what is owed).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { kernel } from './kernels.mjs';
const [dirN, outDir, shipArg] = process.argv.slice(2);
const pck = kernel(join(dirN, 'pck00011.tpc')), gm = kernel(join(dirN, 'gm_de440.tpc'));
const ship = new Set(shipArg.split(','));

// id, NAIF code, kind, parent
const LIST = [['sun', 10, 'star', null], ['mercury', 199, 'planet', 'sun'], ['venus', 299, 'planet', 'sun'], ['earth', 399, 'planet', 'sun'], ['moon', 301, 'moon', 'earth'],
  ['mars', 499, 'planet', 'sun'], ['phobos', 401, 'moon', 'mars'], ['deimos', 402, 'moon', 'mars'],
  ['jupiter', 599, 'planet', 'sun'], ['io', 501, 'moon', 'jupiter'], ['europa', 502, 'moon', 'jupiter'], ['ganymede', 503, 'moon', 'jupiter'], ['callisto', 504, 'moon', 'jupiter'],
  ['saturn', 699, 'planet', 'sun'], ['mimas', 601, 'moon', 'saturn'], ['enceladus', 602, 'moon', 'saturn'], ['tethys', 603, 'moon', 'saturn'], ['dione', 604, 'moon', 'saturn'], ['rhea', 605, 'moon', 'saturn'], ['titan', 606, 'moon', 'saturn'], ['iapetus', 608, 'moon', 'saturn'],
  ['uranus', 799, 'planet', 'sun'], ['miranda', 705, 'moon', 'uranus'], ['ariel', 701, 'moon', 'uranus'], ['umbriel', 702, 'moon', 'uranus'], ['titania', 703, 'moon', 'uranus'], ['oberon', 704, 'moon', 'uranus'],
  ['neptune', 899, 'planet', 'sun'], ['triton', 801, 'moon', 'neptune'],
  ['pluto', 999, 'dwarf', 'sun'], ['charon', 901, 'moon', 'pluto'], ['eris', 0, 'dwarf', 'sun'], ['haumea', 0, 'dwarf', 'sun'], ['makemake', 0, 'dwarf', 'sun']];

// Geometric (visual) and Bond albedos. Planets, the Moon, Pluto: NASA planetary fact sheets (D. R. Williams, NSSDCA);
// the planets' visual values there are those of Mallama et al. 2017. Moons: the NASA satellite fact sheets
// (Jovian, Saturnian, Uranian, Neptunian, Mars, Pluto). Eris, Haumea, Makemake: JPL SSD "Planetary Physical Parameters".
const ALBEDO = { mercury: [0.142, 0.068], venus: [0.689, 0.77], earth: [0.434, 0.294], moon: [0.12, 0.11], mars: [0.170, 0.250], jupiter: [0.538, 0.343], saturn: [0.499, 0.342], uranus: [0.488, 0.300], neptune: [0.442, 0.290], pluto: [0.52, 0.72],
  phobos: [0.07], deimos: [0.08], io: [0.62], europa: [0.68], ganymede: [0.44], callisto: [0.19], mimas: [0.6], enceladus: [1.0], tethys: [0.8], dione: [0.7], rhea: [0.7], titan: [0.22], iapetus: [0.05, null, 0.5],
  miranda: [0.32], ariel: [0.39], umbriel: [0.21], titania: [0.27], oberon: [0.23], triton: [0.72], charon: [0.42], eris: [0.84], haumea: [0.51], makemake: [0.81] };
// (Haumea's 0.51 +- 0.02 is Ortiz et al. 2017's, which goes with their larger shape below; JPL's 0.72 went with 715 km)
// Geometric albedos in three bands: A. Mallama, B. Krobusek and H. Pavlov, "Comprehensive wide-band magnitudes and
// albedos for the planets", Icarus 282, 19 (2017), table 7: Sloan r' (623 nm), Johnson V (551 nm), and the mean of
// Johnson B (445 nm) and Sloan g' (477 nm). The colour is these three as red, green and blue, the largest set
// to one, in sRGB's encoding: the planet's own colour under sunlight taken as white. Brightness is the albedo's job.
const BANDS = { mercury: [0.169, 0.142, (0.105 + 0.130) / 2], venus: [0.712, 0.689, (0.658 + 0.664) / 2], earth: [0.388, 0.434, (0.512 + 0.497) / 2], mars: [0.245, 0.170, (0.088 + 0.111) / 2],
  jupiter: [0.575, 0.538, (0.443 + 0.509) / 2], saturn: [0.618, 0.499, (0.339 + 0.436) / 2], uranus: [0.355, 0.488, (0.561 + 0.559) / 2], neptune: [0.307, 0.442, (0.562 + 0.533) / 2],
  // Titan (added 1 December 2026): E. Karkoschka's full-disc albedo spectrum (Icarus 111, 174, 1994; the PDS
  // Atmospheres node's copy) through Gaussian bands at the three centres above (623, 551 and 460 nm; 137, 88 and 94 nm
  // wide): 0.2544, 0.2189 and 0.1392. Its V, 0.219, is the fact sheet's 0.22 above
  titan: [0.2544, 0.2189, 0.1392],
  // Jupiter's four great moons (1 December 2026; written into bodies.js by hand then, carried here 2 December so this
  // file makes it again): Cassini ISS full-disc photometry, L. C. Mayorga et al., AJ 160, 238 (2020; arXiv 2009.05467),
  // table 5's geometric albedos in the VIO 420, GRN 568 and RED 647 nm filters, carried to 623, 551 and 460 nm in the
  // logarithm of the albedo by scripts/solar/colours.py
  io: [0.65506, 0.58013, 0.40137], europa: [0.66815, 0.64755, 0.58102], ganymede: [0.43189, 0.42112, 0.38456], callisto: [0.18275, 0.17833, 0.15741],
  // Saturn's five mid-sized moons and three dwarfs (2 December 2026), worked out by scripts/solar/colours.py (its
  // header says how): the moons from Cassini VIMS' equigonal albedo spectra at zero phase (G. Filacchione et al.,
  // Icarus 375, 114803, 2022, tables 2-6) through the same Gaussian bands; the dwarfs from their B-V and V-R less the
  // Sun's (I. Ramirez et al., ApJ 752, 5, 2012), carried to the three centres in the logarithm of the albedo: Makemake
  // and Eris A. Alvarez-Candal et al. (MNRAS 2020, X-Shooter: 0.868, 0.449 and 0.782, 0.393), Haumea D. L. Rabinowitz
  // et al. (ApJ 639, 1238, 2006: 0.626, 0.343). Saturn's moons are white to within VIMS' own 3% wiggle from band to
  // band (Enceladus the bluest, Rhea the warmest, as published); Eris is Europa's pale cream; Makemake is the reddest
  // of them, its blue 16% under its green; Haumea a little blue. The dwarfs' are relative (their albedo is above)
  mimas: [0.64551, 0.64866, 0.65020], enceladus: [0.87686, 0.89249, 0.89481], tethys: [0.74620, 0.74447, 0.73080],
  dione: [0.63990, 0.64706, 0.63250], rhea: [0.60562, 0.59979, 0.58342],
  makemake: [1.05933, 1, 0.84366], eris: [1.02320, 1, 0.90303], haumea: [0.99198, 1, 1.02158],
  // Phobos (10 December 2026): Mars Express HRSC, S. Fornasier et al., arXiv 2403.12156 (2024), table 3: the geometric
  // albedos of their Hapke fit in the BL 444, GR 538 and RE 748 nm filters (0.0611, 0.0683, 0.0702), carried to the
  // three centres in the logarithm of the albedo by scripts/solar/colours.py: a dark grey a shade warm, its blue 9%
  // under its green. Its green, 0.068, is the 0.07 above
  phobos: [0.06906, 0.06842, 0.06227] };
const srgb = (x) => Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055));
const colour = (b) => { const m = Math.max(...b); return '0x' + b.map((x) => srgb(x / m).toString(16).padStart(2, '0')).join(''); };
// Atmospheres: NASA planetary fact sheets. pressure in Pa at the surface (for the giants the 1 bar level, where
// their radii are measured), scale height in km, temperature in K there, the main gases by volume.
const AIR = { venus: [9.2e6, 15.9, 737, 'CO2 96.5%, N2 3.5%'], earth: [101400, 8.5, 288, 'N2 78.08%, O2 20.95%'], mars: [636, 11.0, 214, 'CO2 95.1%, N2 2.59%'],
  jupiter: [1e5, 27, 165, 'H2 89.8%, He 10.2%'], saturn: [1e5, 59.5, 134, 'H2 96.3%, He 3.25%'], uranus: [1e5, 27.7, 76, 'H2 82.5%, He 15.2%'], neptune: [1e5, 19.7, 72, 'H2 80.0%, He 19.0%'], pluto: [1.3, 18, null, 'N2 99%, CH4 0.5%'],
  // Titan's and Triton's (2 December 2026; written into bodies.js by hand then, carried here so this file makes it
  // again): not on the fact sheets. Titan's as the Huygens probe met its surface (M. Fulchignoni et al., Nature 438,
  // 785, 2005), Triton's as Voyager 2 measured it in 1989; their gases from X. Zhang's review (arXiv 2410.04595,
  // table 1); their scale heights R T / (mu g) from those temperatures and the body's own gravity
  titan: [146700, 21, 93.65, 'N2 95%, CH4 <5%'], triton: [1.4, 14.5, 38, 'N2 99%, CH4 0.02%, CO 0.01%'] };
// Rings: NASA ring fact sheets (Saturnian 2022, Jupiter 2015, Uranus, Neptunian). Radii in km from the planet's
// centre; depth is the optical depth (one number or a range), albedo where the sheet gives one, width in km for
// the narrow ones, which are given by their one radius.
const RINGS = {
  jupiter: [['Halo', 89400, 123000, 3e-6], ['Main', 123000, 128940, 5e-6, 0.015], ['Amalthea gossamer', 128940, 181350, 1e-7], ['Thebe gossamer', 181350, 221900, 1e-7], ['Thebe extension', 221900, 280000, 1e-7]],
  saturn: [['D', 66900, 74510, 1e-5], ['C', 74658, 91975, [0.05, 0.35], [0.12, 0.30]], ['B', 91975, 117507, [0.4, 2.5], [0.4, 0.6]], ['Cassini division', 117507, 122340, [0, 0.1], [0.2, 0.4]],
    ['A', 122340, 136780, [0.4, 1.0], [0.4, 0.6]], ['F', 139826, 139826, 0.1, 0.6], ['G', 166000, 173000, 1e-6], ['E', 180000, 480000, 1e-6]],
  uranus: [['6', 41837, 41837, 0.3, 0.015, 1.5], ['5', 42234, 42234, 0.5, 0.015, 2], ['4', 42571, 42571, 0.3, 0.015, 2], ['Alpha', 44718, 44718, 0.4, 0.015, [4, 10]], ['Beta', 45661, 45661, 0.3, 0.015, [5, 11]],
    ['Eta', 47176, 47176, 0.4, 0.015, 1.6], ['Gamma', 47627, 47627, 0.3, 0.015, [1, 4]], ['Delta', 48300, 48300, 0.5, 0.015, [3, 7]], ['Lambda', 50024, 50024, 0.1, 0.015, 2], ['Epsilon', 51149, 51149, [0.5, 2.3], 0.018, [20, 96]],
    ['Nu', 67300, 67300, null, null, 3800], ['Mu', 97700, 97700, null, null, 17000]],
  neptune: [['Galle', 41900, 41900, 1e-4, 0.015, 2000], ['Le Verrier', 53200, 53200, 0.01, 0.015, 100], ['Lassell', 53200, 57200, 1e-4, 0.015], ['Arago', 57200, 57200, null, null, 100], ['Adams', 62933, 62933, [0.01, 0.1], 0.015, 15]],
};
const GAPS = { saturn: [['Encke', 133410], ['Keeler', 136487]] };
// Eris, Haumea, Makemake are not in the kernels: JPL SSD "Planetary Physical Parameters" (equatorial and mean
// radius km, mass 1e18 kg, rotation days), with G = 6.67430e-20 km^3 kg^-1 s^-2.
const G = 6.67430e-20;
// Haumea's shape, spin and turn are not JPL's (a sphere of 715 km): J. L. Ortiz et al., "The size, shape, density and
// ring of the dwarf planet Haumea from a stellar occultation", Nature 550, 219 (2017), from the occultation of
// 21 January 2017 and the light curve: a triaxial ellipsoid of semi-axes 1161 +- 30, 852 +- 4 and 513 +- 16 km, spinning
// in 3.915341 +- 0.000005 h (their ref. 16) about the pole of its ring and of Hi'iaka's orbit, J2000 RA 285.1 +- 0.5 and
// Dec -10.6 +- 1.2 degrees (their Solution 1). HAUMEA_W0 sets the turn: at the occultation, about 03:09 UT, Haumea was at
// its faintest, its longest axis (a, longitude 0 here) toward the Earth (their Methods), so the light that left it
// then has the Earth over longitude 0 (the occultation's own geometry: sky() from the Wendelstein observatory). The period's
// uncertainty turns that phase by about ten degrees a decade: T-II for the face, not for the pole.
const HAUMEA_W0 = 267.15;
const OUTER = { eris: { radii: [1200, 1200, 1200], mass: 16600e18, rotation: 1.079 }, haumea: { radii: [1161, 852, 513], mass: 4006e18, rotation: 3.915341 / 24, pole: { ra: [285.1, 0, 0], dec: [-10.6, 0, 0], w: [HAUMEA_W0, 360 / (3.915341 / 24), 0], terms: [] } }, makemake: { radii: [714, 714, 714], mass: 3100e18, rotation: 0.937 } };

const num = (x) => String(Number(x.toPrecision(15)));
const arr = (a) => '[' + a.map((x) => (Array.isArray(x) ? arr(x) : x === null || x === undefined ? 'null' : typeof x === 'string' ? JSON.stringify(x) : num(x))).join(', ') + ']';
const cap = (s) => s[0].toUpperCase() + s.slice(1);
let js = '';
const order = [];
for (const [id, code, kind, parent] of LIST) {
  if (!ship.has(id)) continue;
  order.push(id);
  const f = [`name: '${cap(id)}'`, `kind: '${kind}'`, `parent: ${parent ? `'${parent}'` : 'null'}`];
  if (code) {
    const sys = Math.floor(code / 100), g = gm[`BODY${code}_GM`];
    f.push(`naif: ${code}`, `gm: ${num(g[0])}`);
    if (kind === 'planet' && gm[`BODY${sys}_GM`] && sys >= 3) f.push(`gmSystem: ${num(gm[`BODY${sys}_GM`][0])}`);
    if (id === 'pluto') f.push(`gmSystem: ${num(gm.BODY9_GM[0])}`);
    f.push(`radii: ${arr(pck[`BODY${code}_RADII`])}`);
    const ra = pck[`BODY${code}_POLE_RA`], dec = pck[`BODY${code}_POLE_DEC`], w = pck[`BODY${code}_PM`];
    const pad = (a) => [a[0], a[1] || 0, a[2] || 0];
    f.push(`rotation: ${num(360 / w[1])}`);
    const terms = [], stride = (pck[`BODY${sys}_MAX_PHASE_DEGREE`] ? pck[`BODY${sys}_MAX_PHASE_DEGREE`][0] : 1) + 1, ang = pck[`BODY${sys}_NUT_PREC_ANGLES`] || [];
    const cr = pck[`BODY${code}_NUT_PREC_RA`] || [], cd = pck[`BODY${code}_NUT_PREC_DEC`] || [], cw = pck[`BODY${code}_NUT_PREC_PM`] || [];
    for (let k = 0; k < Math.max(cr.length, cd.length, cw.length); k += 1) {
      if (!(cr[k] || cd[k] || cw[k])) continue;
      const a = ang.slice(k * stride, k * stride + stride); if (a.length !== stride) throw new Error(`angle ${k} of ${id}`);
      terms.push(a[0], a[1], a[2] || 0, cr[k] || 0, cd[k] || 0, cw[k] || 0);
    }
    f.push(`pole: { ra: ${arr(pad(ra))}, dec: ${arr(pad(dec))}, w: ${arr(pad(w))}, terms: ${arr(terms)} }`);
  } else {
    const o = OUTER[id];
    f.push(`gm: ${num(o.mass * G)}`, `radii: ${arr(o.radii)}`, `rotation: ${num(o.rotation)}`, o.pole ? `pole: { ra: ${arr(o.pole.ra)}, dec: ${arr(o.pole.dec)}, w: ${arr(o.pole.w)}, terms: [] }` : 'pole: null');
  }
  const al = ALBEDO[id];
  if (al) { f.push(`albedo: ${al[0]}`); if (al[1] != null) f.push(`bond: ${al[1]}`); if (al[2] != null) f.push(`albedoTrailing: ${al[2]}`); }
  if (id === 'sun') f.push('temperature: 5772');
  f.push(`color: ${BANDS[id] ? colour(BANDS[id]) : 'null'}`);
  if (AIR[id]) { const a = AIR[id]; f.push(`atmosphere: { pressure: ${num(a[0])}, scaleHeight: ${a[1]}, temperature: ${a[2]}, gas: '${a[3]}' }`); }
  if (RINGS[id]) {
    const rows = RINGS[id].map((r) => `      { name: '${r[0]}', inner: ${r[1]}, outer: ${r[2]}, depth: ${Array.isArray(r[3]) ? arr(r[3]) : r[3] == null ? 'null' : r[3]}${r[4] != null ? `, albedo: ${Array.isArray(r[4]) ? arr(r[4]) : r[4]}` : ''}${r[5] != null ? `, width: ${Array.isArray(r[5]) ? arr(r[5]) : r[5]}` : ''} }`);
    f.push(`rings: [\n${rows.join(',\n')},\n    ]`);
    if (GAPS[id]) f.push(`gaps: [${GAPS[id].map((g) => `{ name: '${g[0]}', radius: ${g[1]} }`).join(', ')}]`);
  }
  js += `  ${id}: {\n    ${f.join(',\n    ')},\n  },\n`;
}
const head = `// bodies.js — WHAT EACH BODY IS: its pull, its size, how it turns, how it shines. GENERATED: do not edit by hand
// (SOLAR.md says how it is made, and what is owed).
//
// gm        km^3/s^2: NAIF's gm_de440.tpc (the masses of JPL's DE440; R. S. Park et al. 2021). gmSystem is a
//           planet with its moons. Eris, Haumea and Makemake: JPL SSD "Planetary Physical Parameters", mass times G.
// radii     km, the three semi-axes (toward the planet or along the equator, across, and the pole): NAIF's
//           pck00011.tpc, which carries the IAU Working Group on Cartographic Coordinates and Rotational Elements'
//           2015 report (B. A. Archinal et al., Celestial Mechanics and Dynamical Astronomy 130, 22, 2018). The
//           giants' are at the 1 bar level. Eris, Makemake: JPL's mean radius, as a sphere. Haumea: the triaxial
//           ellipsoid of J. L. Ortiz et al. (Nature 550, 219, 2017), from a stellar occultation and its light curve.
// pole      the IAU model of the same report, from the same kernel, in degrees: the north pole's right ascension
//           ra = ra[0] + ra[1] T + ra[2] T^2 and declination (ICRF), the prime meridian's angle
//           w = w[0] + w[1] d + w[2] d^2, with T Julian centuries and d days of TDB from J2000; then for each
//           six numbers of terms (angle at J2000, its rate per century, its square term; coefficients for ra,
//           dec, w): ra += c sin(angle), dec += c cos(angle), w += c sin(angle). The Earth's is the IAU's
//           approximation, kept for the record: ephemeris.js turns the Earth by precession, nutation and sidereal
//           time. Haumea's is Ortiz et al.'s ring pole, its spin period and the turn its occultation showed (its
//           longest axis toward the Earth): not the IAU's, which has adopted none. null where none is known.
// rotation  sidereal days for one turn, 360 / w[1]; negative when the body turns backwards about its IAU north
//           pole. For the giants this is the rotation of the magnetic field (System III).
// albedo    geometric, visual; bond where it is known. NASA's planetary and satellite fact sheets (D. R. Williams,
//           NSSDCA, Goddard); Eris and Makemake from JPL's table, Haumea Ortiz et al.'s. Iapetus has two faces: albedo is the
//           leading one, albedoTrailing the other.
// color     0xRRGGBB, the planet's own colour under sunlight taken as white: the geometric albedos of A. Mallama,
//           B. Krobusek and H. Pavlov (Icarus 282, 19, 2017, table 7) at 623, 551 and about 460 nm as red, green
//           and blue, the largest set to one, in sRGB's encoding. Only the eight planets have been measured this
//           way, and Titan (E. Karkoschka's full-disc spectrum, Icarus 111, 174, 1994, through the same three bands),
//           and Jupiter's four great moons (Cassini's full-disc photometry, L. C. Mayorga et al., AJ 160, 238, 2020,
//           table 5: the geometric albedos in its VIO 420, GRN 568 and RED 647 nm filters, carried to the same three
//           bands in the logarithm of the albedo), and Saturn's five mid-sized moons (Cassini VIMS' albedo spectra at
//           zero phase, G. Filacchione et al., Icarus 375, 114803, 2022, through the same three bands), and Eris,
//           Haumea and Makemake (their B-V and V-R less the Sun's, carried to the same three bands:
//           scripts/solar/colours.py), and Phobos (Mars Express HRSC's albedos in three filters, S. Fornasier et
//           al., arXiv 2403.12156, 2024, table 3, carried the same way): null for the rest, owed (Deimos, Iapetus'
//           two faces, the five Uranian moons, Triton). Brightness is the albedo's job, not the colour's.
// atmosphere  NASA's fact sheets: pressure in Pa at the surface (for the giants the 1 bar level), scale height in
//           km, temperature in K, the main gases by volume. Titan's and Triton's are not on them: Titan's as the
//           Huygens probe met its surface (M. Fulchignoni et al., Nature 438, 785, 2005: 1,467 hPa, 93.65 K),
//           Triton's as Voyager 2 measured it in 1989 (14 microbar, 38 K; found the same again in 2022), their gases
//           from X. Zhang's review of the moons' atmospheres (arXiv 2410.04595, table 1), and their scale heights
//           reckoned, R T / (mu g), from those temperatures and the body's own gravity.
// rings     NASA's ring fact sheets: inner and outer radius in km from the planet's centre (the same number twice
//           for a narrow ring, with its width in km), optical depth (a number or a range), albedo where given.
//
// The speed of light and the astronomical unit are exact by definition (SI 1983; IAU 2012 Resolution B2).
export const C = 299792.458;          // km/s
export const AU = 149597870.7;        // km
export const BODIES = {\n`;
writeFileSync(join(outDir, 'bodies.js'), head + js + `};\n// every body that has an ephemeris, the Sun first, each moon after its planet\nexport const ORDER = ${JSON.stringify(order).replace(/"/g, "'").replace(/,/g, ', ')};\n`);
console.log('bodies.js', order.length, 'bodies', (head + js).length, 'bytes');
