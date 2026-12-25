// sheets.js — THE WALLS, LAID OUT. Each sheet is one layer of the city's two pictures (colour, and how deep it is cut). The
// widths and heights here are the ones src/game/city/plan.js builds to: change one with the other.
import { C, sheet, finish, rect, disc, poly, outline as O, wrapped } from './ink.js';
import { loadSigns, lineOf, columnOf, put } from './signs.js';
import { at, king, amun, mut, khonsu, priest, barque, vulture, wingedDisc, cartouche, leaves, rekhyt, kheker, papyrus, table } from './figures.js';

// ---- names and formulas that stand on these walls (Gardiner numbers)
export const T = {
  usermaatre: 'N5-(F12*C10)-N5-(U21:N35)', ramesses: '(C12*C2)-(U6*F31)-(S29*S29)', menmaatre: 'N5-C10-Y5', sety: 'C7-(M17*M17)-((Q3:X1)*V28)-(U6:N35)', heqamaatre: 'N5-(S38*C10)-(U21:N35)', nebmaatre: 'N5-(V30*C10)-(U6*C12)',
  king: '(M23*X1):(L2*X1)', lands: 'V30:N16:N16', sonOfRa: 'G39*N5', diadems: 'V30:N28:Z2', goodGod: 'R8*F35', given: 'X8*S34', gifts: 'X8-S34-R11-S40', likeRa: '(W19*M17)-N5-(I10:(X1*N17))',
  amun: '(M17*(Y5:N35))-(N5*Z1)-C12', thrones: 'V30-(Q1*Q1*Q1)-(N16:N16)', ipetsut: '(M17*(Q3:X1))-(Q1*(X1:O49))', mut: '(G14*X1)', heaven: '(V30:X1)-((Q3*X1):N1)', khonsu: '(AA1:N35)-(M23*G43)', nefer: '(F35*(R4:(X1*Q3)))',
  says: '(I10*S43)-(M17:N35)', life: '(X8:N35)-(N35:V31)-(S34*S40)-V30', health: '(X8:N35)-(N35:V31)-(S29:N35:D58)-V30', joy: '(X8:N35)-(N35:V31)-(F40*F34)-(V30:X1)', wine: '(X8:X1)-(M17*(D21:Q3))-(W24*W24)', maat: '(X8:X1)-C10-N35-(M17*(X1:I9))',
};
const GODS = { amun: [(S) => amun(S), `${T.says}-${T.amun}-${T.thrones}`, `${T.life}`], mut: [(S) => mut(S), `${T.says}-${T.mut}-${T.heaven}`, `${T.joy}`], khonsu: [(S) => khonsu(S), `${T.says}-${T.khonsu}-${T.nefer}`, `${T.health}`], thoth: [(S) => amun(S, { head: 'thoth' }), `${T.says}-G26-V30-(N35:Z2)`, `${T.life}`], mutg: [(S) => mut(S, { colour: C.green }), `${T.says}-${T.mut}-${T.heaven}`, `${T.joy}`] };
export const SETI = [T.menmaatre, T.sety], RAMESSES = [T.usermaatre, T.ramesses], FOUR = [T.heqamaatre, T.ramesses], SIX = [T.nebmaatre, T.ramesses];

const skyLine = (S, x, y, w, h) => { S.wash(rect(x, y, w, h), C.blue); S.line(rect(x, y, w, h), C.black, S.lw); for (let i = 0; i < w / (h * 1.5); i++) star(S, x + (i + 0.5) * h * 1.5, y + h / 2, h * 0.36); };
function star(S, x, y, r, c = C.yellow) { const p = new Path2D(); for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * Math.PI * 0.4, b = 0.16 * r; p.moveTo(x + Math.cos(a + 1.57) * b, y + Math.sin(a + 1.57) * b); p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); p.lineTo(x + Math.cos(a - 1.57) * b, y + Math.sin(a - 1.57) * b); } S.wash(p, c); S.wash(disc(x, y, r * 0.2), C.red); }

// a king before a god, in a box `wide` by `tall` from (x, y). face 1: the king comes in from the left
function offering(S, x, y, wide, tall, { names = RAMESSES, god = 'amun', gift = 'jars', crown = 'blue', face = 1, sky = true, table: stand = true } = {}) {
  const H = tall * 0.565, flip = (u) => (face > 0 ? x + u * wide : x + (1 - u) * wide), [draw, title, speech] = GODS[god], y0 = y + tall * 0.012, top = y + tall * (sky ? 0.945 : 0.985), rtl = face > 0;
  S.wash(rect(x, y, wide, tall * 0.012), C.black);
  if (sky) skyLine(S, x, y + tall * 0.955, wide, tall * 0.04);
  const cw = Math.min(wide * 0.08, tall * 0.078), ct = tall * 0.185, apart = crown === 'double' ? 1.75 : 0.72;
  // the king's titles and names over him
  const kx = flip(0.25), put2 = (n, dx) => cartouche(S, kx + face * dx - cw / 2, top - cw * 1.35 - ct, cw, ct, names[n], columnOf, { crown: false, base: false, rtl });
  put2(0, cw * apart); put2(1, -cw * apart);
  lineOf(S, T.lands, kx + face * cw * apart - cw * 0.55, top - cw * 1.15, cw * 1.05, { rtl, len: cw * 1.1 }); lineOf(S, T.diadems, kx - face * cw * apart - cw * 0.55, top - cw * 1.15, cw * 1.05, { rtl, len: cw * 1.1 });
  // what the god says, in columns between them and behind the god
  const gx = flip(0.74), tw = cw * 0.82, col = (text, u, len) => { const X = flip(u) - tw / 2; columnOf(S, text, X, top - tw * 0.1, tw, { rtl: !rtl, len }); for (const s of [-0.18, 1.18]) S.line(poly([X + tw * s, top], [X + tw * s, top - len - tw * 0.2]), C.black, S.lw * 0.8, 0.3); };
  col(title, 0.555, tall * 0.36); col(speech, 0.475, tall * 0.34); if (wide > tall * 0.86) { col(`${T.says}-${T.ipetsut}`, 0.945, tall * 0.42); columnOf(S, gift === 'maat' ? T.maat : T.wine, flip(0.05) - tw / 2, y0 + tall * 0.56, tw, { rtl, len: tall * 0.3 }); }
  if (stand) S.with(flip(0.5), y0, H / 18, H / 18, () => table(S));
  at(S, kx, y0, H, face, () => king(S, { crown, gift })); at(S, gx, y0, H, -face, () => draw(S));
}
const frieze = (S, x, y, len, tall) => { const n = Math.round(len / (tall * 1.55)), w = len / n; for (let i = 0; i < n; i++) { const m = x + (i + 0.5) * w; put(S, 'V30', m - w * 0.42, y, w * 0.84, tall * 0.25, {}); put(S, 'S34', m - tall * 0.17, y + tall * 0.25, tall * 0.34, tall * 0.72, {}); for (const d of [-1, 1]) put(S, 'S40', m + d * w * 0.3 - tall * 0.12, y + tall * 0.25, tall * 0.24, tall * 0.72, { flip: d < 0 }); } };
const rings = (S, x, y, len, tall, names, n) => { const w = len / n; for (let i = 0; i < n; i++) { const c = Math.min(w * 0.44, tall * 0.33), m = x + (i + 0.5) * w; cartouche(S, m - c / 2, y + c * 0.64, c, tall - c * 1.78, names[i % 2], columnOf, {}); for (const d of [-1, 1]) { put(S, 'I13', m + d * w * 0.385 - w * 0.095, y + tall * 0.06, w * 0.19, tall * 0.44, { flip: d < 0, colour: C.gold }); S.part(disc(m + d * w * 0.385, y + tall * 0.55, w * 0.055), C.red); } } };
const bind = (S, y, len, tall) => { const cols = [C.blue, C.yellow, C.red, C.yellow, C.green], h = tall / 5; cols.forEach((c, i) => { S.part(rect(-0.1, y + i * h + h * 0.06, len + 0.2, h * 0.88), c, { deep: 0.35 }); S.wash(rect(-0.1, y + i * h + h * 0.42, len + 0.2, h * 0.14), i % 2 ? C.red : C.white); }); };

const jobs = {
  // the twelve great columns: ten metres and a half round, seventeen up to the flower
  great() {
    const w = 10.7, h = 17.2, S = sheet({ w, h, px: 2048, py: 2048 }); S.lw = 0.02;
    S.wash(rect(0, 0, w, 0.3), C.red); leaves(S, 0, 0.32, w, 2.25, 7); S.blocks(0, 2.66, w, 0.22, 42); for (let i = 0; i < 9; i++) rekhyt(S, i * (w / 9) + 0.14, 3.0, 0.92); S.blocks(0, 4.16, w, 0.22, 42);
    offering(S, 0.05, 4.46, w / 2 - 0.1, 5.0, { god: 'amun', gift: 'jars' }); offering(S, w / 2 + 0.05, 4.46, w / 2 - 0.1, 5.0, { god: 'mut', gift: 'flowers', crown: 'nemes', names: FOUR });
    S.blocks(0, 9.55, w, 0.22, 42); rings(S, 0, 9.85, w, 3.0, RAMESSES, 8); S.blocks(0, 12.92, w, 0.22, 42); frieze(S, 0, 13.26, w, 1.15); S.blocks(0, 14.52, w, 0.2, 42); bind(S, 14.85, w, 2.35);
    return finish(S, { deep: 0.024, bevel: 0.06, joints: [1.07, 5.35, 0.02], wear: 0.55, seed: 3 });
  },
  north() { return small(SETI, true, 5, 'thoth', 'maat'); },
  south() { return small(RAMESSES, false, 9, 'khonsu', 'maat'); },
  // what crowns them: the open flower and the bud unrolled, and the square block on top
  heads() {
    const w = 17, h = 8.5, S = sheet({ w, h, px: 2048, py: 2048 }); S.lw = 0.016;
    // the flower: v 0.5 to 1 (4.25 m)
    S.wash(rect(0, 4.25, w, 4.25), C.ground); leaves(S, 0, 4.27, w, 1.5, 16);
    for (let i = 0; i < 32; i++) papyrus(S, (i + 0.5) * w / 32, 4.9 + (i % 2) * 0.12, 2.9 - (i % 2) * 0.5, { open: i % 2 === 0, c: i % 2 ? C.blue : C.green });
    for (let i = 0; i < 8; i++) { const c = 0.5; cartouche(S, (i + 0.5) * w / 8 - c / 2, 6.1, c, 1.15, RAMESSES[i % 2], columnOf, {}); }
    S.blocks(0, 7.98, w, 0.2, 96); S.wash(rect(0, 8.2, w, 0.3), C.blue);
    // the bud: v 0.18 to 0.5
    const y = 1.55; leaves(S, 0, y, w, 1.0, 24); S.blocks(0, y + 1.06, w, 0.12, 110); for (let i = 0; i < 18; i++) { const c = 0.42; cartouche(S, (i + 0.5) * w / 18 - c / 2, y + 1.5, c, 0.75, (i % 4 < 2 ? RAMESSES : SIX)[i % 2], columnOf, {}); } S.blocks(0, y + 2.52, w, 0.12, 110);
    // the block: v 0 to 0.17, one side after another (1.45 tall)
    S.wash(rect(0, 0, w, 1.45), C.ground); for (let i = 0; i < 8; i++) { const m = (i + 0.5) * w / 8; S.with(m - 0.55, 0.72, 1, 1, () => S.turn(0, () => {})); cartouche(S, m - 0.62, 0.3, 0.42, 0.86, RAMESSES[0], columnOf, { crown: false }); cartouche(S, m + 0.2, 0.3, 0.42, 0.86, RAMESSES[1], columnOf, { crown: false }); put(S, 'S34', m - 0.1, 0.35, 0.2, 0.75, {}); S.line(rect(i * w / 8 + 0.06, 0.06, w / 8 - 0.12, 1.3), C.red, 0.04, 0); }
    return finish(S, { deep: 0.014, bevel: 0.04, wear: 0.5, seed: 11 });
  },
  // the painted face of a tower: the half by the gate, and the half beyond it. The other tower has them mirrored
  gateSide() { return face([['amun', 'jars', 'blue', RAMESSES], ['mut', 'flowers', 'nemes', RAMESSES], ['amun', 'maat', 'double', SETI]], [['khonsu', 'jars', 'double', RAMESSES], ['amun', 'incense', 'blue', SETI], ['thoth', 'jars', 'nemes', RAMESSES]], 21); },
  farSide() { return face([['mutg', 'maat', 'blue', RAMESSES], ['khonsu', 'jars', 'blue', SETI], ['mut', 'flowers', 'double', RAMESSES]], [['amun', 'flowers', 'nemes', SETI], ['thoth', 'maat', 'double', RAMESSES], ['amun', 'jars', 'blue', RAMESSES]], 27); },
  // the hall's walls: four rows of pictures over a dado; the god's boat carried in the second
  wall() {
    const w = 21, h = 14, S = sheet({ w, h, px: 2048, py: 2048 }); S.lw = 0.016;
    S.wash(rect(0, 0, w, 0.7), '#7a4a34'); S.wash(rect(0, 0.7, w, 0.07), C.black); S.blocks(0, 0.8, w, 0.18, 90);
    const row = (i) => 1.06 + i * 2.95, t = 2.87, g = ['amun', 'mut', 'khonsu', 'thoth', 'mutg', 'amun'], gifts = ['jars', 'flowers', 'maat', 'incense'], crowns = ['blue', 'nemes', 'double'];
    for (const r of [0, 2, 3]) for (let i = 0; i < 7; i++) offering(S, i * 3 + 0.03, row(r), 2.94, t, { god: g[(i + r * 2) % 6], gift: gifts[(i + r) % 4], crown: crowns[(i * 2 + r) % 3], names: r === 3 ? SETI : (i + r) % 3 ? RAMESSES : SETI, face: i % 2 ? -1 : 1 });
    const y = row(1); S.wash(rect(0, y, w, 0.03), C.black); skyLine(S, 0, y + t * 0.955, w, t * 0.04);
    for (let k = 0; k < 2; k++) { const x = k * 10.5; for (let i = 0; i < 9; i++) at(S, x + 1.3 + i * 0.72, y + 0.03, 1.36, 1, () => priest(S, { skin: i % 2 ? C.skin : '#8f4226' })); S.with(x + 4.15, y + 1.32, 0.108, 0.108, () => barque(S)); at(S, x + 8.35, y + 0.03, 1.72, -1, () => king(S, { crown: k ? 'blue' : 'nemes', gift: 'incense' })); for (let i = 0; i < 2; i++) cartouche(S, x + 9.35 + i * 0.42, y + 1.5, 0.32, 0.86, RAMESSES[i], columnOf, { base: false, crown: false }); lineOf(S, `${T.amun}-${T.thrones}`, x + 0.2, y + 2.35, 0.3, { rtl: true, len: 2.2 }); columnOf(S, T.gifts, x + 9.5, y + 1.3, 0.3, {}); }
    kheker(S, 0, 12.92, w, 1.05, 38);
    return finish(S, { deep: 0.012, bevel: 0.035, joints: [0.7, 1.9, 0.014], wear: 0.5, seed: 17 });
  },
  // strips that run on: texts for the beams, the hollow cornice, the winged sun, vultures for the nave's ceiling. 12.8 m long
  strips() {
    const w = 12.8, h = 12.8, S = sheet({ w, h, px: 2048, py: 2048 }); S.lw = 0.016;
    const line = (y, tall, text, ground) => { S.wash(rect(0, y, w, tall), ground); S.wash(rect(0, y, w, 0.05), C.black); S.wash(rect(0, y + tall - 0.05, w, 0.05), C.black); lineOf(S, text, 0.12, y + tall * 0.16, tall * 0.68, { len: w - 0.24 }); };
    line(11.4, 1.4, `R8-F35-${T.lands}-${T.king}-${T.usermaatre.replace(/-/g, ' ')}-${T.sonOfRa}-(F31*S29)-U6-${T.amun}-${T.thrones}-${T.given}-${T.likeRa}`, C.ground);
    line(10.0, 1.4, `S34-G5-${T.king}-${T.lands}-N5-C10-Y5-${T.sonOfRa}-${T.sety}-U6-${T.amun}-${T.ipetsut}-${T.given}-${T.likeRa}`, C.white);
    // the cornice: palm leaves standing side by side, bent over at the top (v runs up the hollow), a king's names between
    S.wash(rect(0, 7.9, w, 2.1), C.white); { const cols = [C.blue, C.white, C.green, C.white, C.red, C.white], n = 96, s = w / n; for (let i = 0; i < n; i++) S.part(rect(i * s + s * 0.08, 7.96, s * 0.84, 1.98), cols[i % 6], { deep: 0.4 }); for (let i = 0; i < 4; i++) { const x = (i + 0.5) * w / 4; S.wash(rect(x - 0.72, 7.9, 1.44, 2.1), C.yellow); cartouche(S, x - 0.62, 8.2, 0.52, 1.1, RAMESSES[0], columnOf, {}); cartouche(S, x + 0.1, 8.2, 0.52, 1.1, RAMESSES[1], columnOf, {}); } }
    // the round moulding: bound with a ribbon
    S.wash(rect(0, 7.4, w, 0.5), C.yellow); for (let i = 0; i < 16; i++) { const x = i * 0.8; S.wash(poly([x, 7.4], [x + 0.16, 7.4], [x + 0.46, 7.9], [x + 0.3, 7.9]), C.blue); S.wash(poly([x + 0.4, 7.4], [x + 0.5, 7.4], [x + 0.8, 7.9], [x + 0.7, 7.9]), C.red); }
    // the sun with wings, over a gate
    S.wash(rect(0, 5.3, w, 2.1), C.white); S.with(w / 2, 6.45, 1, 1, () => wingedDisc(S, 12.2));
    // the nave's sky: vultures one after another, wings out, on blue between bands of writing
    S.wash(rect(0, 1.6, w, 3.7), C.blue); for (let i = 0; i < 2; i++) S.with(3.2 + i * 6.4, 3.75, 1, 1, () => vulture(S, 6.1, {})); S.blocks(0, 1.6, w, 0.16, 60); S.blocks(0, 5.14, w, 0.16, 60);
    // under a window, over a door: life, stability, power
    S.wash(rect(0, 0.5, w, 1.1), C.white); frieze(S, 0, 0.56, w, 0.95); S.blocks(0, 0.02, w, 0.46, 34);
    return finish(S, { deep: 0.016, bevel: 0.045, joints: null, wear: 0.42, seed: 23 });
  },
  // sandstone in courses, bare; it stands beside itself every way
  stone() { const w = 6.4, S = sheet({ w, h: w, px: 2048, py: 2048, ground: '#d8b98a' }); mottled(S, 1.6, 0.8, 0.16); return finish(S, { deep: 0, joints: [0.8, 1.6, 0.016], wear: 0.3, brush: 1.6, seed: 31 }); },
  // mud brick under its lime wash, worn through at the foot of nothing: brick shows where it has flaked
  lime() {
    const w = 6.4, S = sheet({ w, h: w, px: 2048, py: 2048, ground: '#efe4cf' }), n = 2048, im = S.col.getImageData(0, 0, n, n), c = im.data, cut = S.cut.getImageData(0, 0, n, n), k = cut.data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n, Y = y / n, a = wrapped(X * 7, Y * 7, 7, 7) * 0.55 + wrapped(X * 19, Y * 19, 19, 19) * 0.3 + wrapped(X * 61, Y * 61, 61, 61) * 0.15; if (a > 0.655) { const i = 4 * (y * n + x), row = Math.floor(Y * 64), u = X * 21 + (row % 2) * 0.5, v = wrapped(Math.floor(u) * 1.7, row * 1.3, 64, 64), seam = Math.min(u % 1, 1 - (u % 1)) < 0.04 || (Y * 64) % 1 < 0.12; const s = seam ? 0.72 : 0.9 + 0.2 * v; c[i] = 150 * s; c[i + 1] = 116 * s; c[i + 2] = 82 * s; k[i] = 200; } }
    S.col.putImageData(im, 0, 0); S.cut.putImageData(cut, 0, 0); return finish(S, { deep: 0.012, bevel: 0.2, wear: 0.35, brush: 1.2, seed: 37 });
  },
};
function mottled(S, cl, ch, k) { const n = S.w / cl, m = S.h / ch; for (let j = 0; j < m; j++) for (let i = 0; i < n + 1; i++) { const v = wrapped(i * 1.37 + j * 2.11, j * 3.7, 97, 89) - 0.5; S.col.fillStyle = v > 0 ? `rgba(245,222,180,${v * k * 5})` : `rgba(120,78,46,${-v * k * 4})`; S.col.fillRect(i * cl - (j % 2) * cl * 0.5, j * ch, cl, ch); } }
function small(names, raised, seed, second, gift) {      // the lesser columns: 8.6 round, 10.6 up to the bud
  const w = 8.6, h = 10.6, S = sheet({ w, h, px: 2048, py: 2048 }); S.lw = 0.014;
  S.wash(rect(0, 0, w, 0.2), C.red); leaves(S, 0, 0.22, w, 1.4, 8); S.blocks(0, 1.68, w, 0.15, 46); for (let i = 0; i < 10; i++) rekhyt(S, i * (w / 10) + 0.12, 1.92, 0.62); S.blocks(0, 2.72, w, 0.15, 46);
  offering(S, 0.04, 2.94, w / 2 - 0.08, 3.85, { god: 'amun', gift: raised ? 'flowers' : 'jars', names, crown: raised ? 'nemes' : 'blue' }); offering(S, w / 2 + 0.04, 2.94, w / 2 - 0.08, 3.85, { god: second, gift, names, crown: 'double' });
  S.blocks(0, 6.85, w, 0.15, 46); rings(S, 0, 7.05, w, 1.85, names, 8); S.blocks(0, 8.95, w, 0.14, 46); bind(S, 9.15, w, 1.45);
  return finish(S, { deep: raised ? 0.013 : 0.018, bevel: 0.045, joints: [1.06, 4.3, 0.014], wear: 0.52, seed });
}
function face(left, right, seed) {       // 23.2 by 30: three rows, two scenes in each
  const w = 23.2, h = 30, S = sheet({ w, h, px: 2048, py: 2048, ground: C.white }); S.lw = 0.034;
  S.wash(rect(0, 0, w, 1.5), '#6f4432'); S.wash(rect(0, 1.5, w, 0.12), C.black); S.blocks(0, 1.66, w, 0.42, 44);
  for (let r = 0; r < 3; r++) { const y = 2.25 + r * 9.2; [left[r], right[r]].forEach(([god, gift, crown, names], i) => offering(S, i * (w / 2) + 0.15, y, w / 2 - 0.3, 8.6, { god, gift, crown, names })); S.blocks(0, y + 8.7, w, 0.36, 50); }
  return finish(S, { deep: 0.034, bevel: 0.12, joints: [1.0, 2.6, 0.024], wear: 0.6, seed });
}
export const NAMES = Object.keys(jobs);
export async function make(name) { await loadSigns(); return jobs[name](); }
