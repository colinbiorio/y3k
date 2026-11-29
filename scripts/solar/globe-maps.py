"""globe-maps.py: the planets' maps for the game, the phase law that makes each disc as bright as the clockwork says,
the numbers the page needs to read them, and the tests' fixture.

python -I scripts/solar/globe-maps.py <base.py's outdir> src/game/solar test/fixtures/solar [body,body,...]

base.py (beside this file) turns a mission's map into albedo on the body's measured scale and colour (out/<body>.jpg,
out/base.json). This is the step after it, as moon-maps.py is after moon.py. For each body it writes:

  src/game/solar/maps/<body>.jpg   base.py's own picture, byte for byte: plate carree in the body's IAU frame, column 0 at
                                   longitude -180 with east longitude growing to the right, row 0 at latitude +90
                                   (planetocentric); each channel rho = RHO_MAX * sRGB-to-linear(byte / 255), the albedo
                                   relative to sunlight (the game's Sun is white).
  src/game/solar/globemaps.js      the numbers: each file's size and sha256, RHO_MAX, the mean albedo and colour, the law
                                   and its phase function PHI every 2 degrees, the credit. GENERATED.
  test/fixtures/solar/globes.json  each map's albedo (luminance) in 3 degree cells, as a decoder gives the file, with its
                                   sha256; so a test can hold the light law to the magnitude law without decoding a picture.

THE LAW (the Moon's, made general: SOLAR.md "The solar system's base layer"). A place of albedo rho, lit at the cosine mu0
and seen at the cosine mu of its normal, under a light of E lux at a phase angle alpha, gives
    L = E rho PHI(alpha) f(mu0, mu) / pi   cd/m2
  f = 2 mu0 / (mu0 + mu)                    for a body without air (Lommel-Seeliger: no darkening to the limb at full phase)
  f = (k + 1/2) mu0^k mu^(k - 1)            for a giant's cloud deck (Minnaert's law; k = 1 is Lambert's; the factor keeps
                                            a full disc's mean at rho, so one map serves either law)
PHI is FITTED here, as moon.py fitted the Moon's: the whole disc's light under the law with PHI = 1 (the body's own shape,
its own map, turned through every longitude, the Sun to the east and to the west) is set against the clockwork's magnitude
(src/game/solar/ephemeris.js magnitudeOf: A. Mallama and J. L. Hilton, Astronomy and Computing 25, 10, 2018), which this
script ASKS THE CLOCKWORK FOR (it runs node on the repository's own module), so the two cannot drift apart. Past the phase
angle the paper gives each equation for, PHI is held (nothing is invented where nothing was measured).

Needs numpy and Pillow, and node on the path."""
import hashlib, json, math, os, shutil, subprocess, sys
import numpy as np
from PIL import Image

src, out_dir, fix_dir = sys.argv[1:4]
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
# id: the name in base.json; the law; the phase angle the magnitude equation is given to (Mallama and Hilton 2018, as
# remembered and not read again: Mercury 2 to 170 degrees, Mars to 120 from spacecraft, Jupiter to 130); a note on the map
BODIES = {
    'mercury': {'name': 'Mercury', 'law': 'lommel-seeliger', 'k': 0.0, 'held': 170,
                'credit': 'USGS Astrogeology Science Center: Mercury MESSENGER MDIS Global Color Mosaic 665m, v3 (the MESSENGER team; Arizona State University; NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington)',
                'note': 'the mosaic is false colour (1000, 750 and 430 nm): its brightness pattern is kept and Mercury\'s measured colour given to every cell; 4% without data near the poles filled from what is round it'},
    'mars': {'name': 'Mars', 'law': 'lommel-seeliger', 'k': 0.0, 'held': 120,
             'credit': 'NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Mars): NASA/JPL/USGS',
             'note': 'a picture exposed by eye (the mosaic it was made from is not named with the file), put on Mars\' measured albedo and colour; its contrast, three times Mars\' own in V, eased toward the disc\'s mean by a power (base.py EASE: T-II), the ice kept white; the caps are the picture\'s season'},
    'jupiter': {'name': 'Jupiter', 'law': 'minnaert', 'k': 1.0, 'held': 130,
                'credit': 'NASA/JPL/Space Science Institute: Cassini\'s Best Maps of Jupiter (Cylindrical Map), PIA07782, from images of 11 and 12 December 2000',
                'note': 'the clouds of December 2000, in planetocentric latitude, their colour made from two filters (750 and 451 nm) and set to Jupiter\'s measured mean; longitude zero taken at the map\'s middle, east to the right (the caption does not say); toward the poles the map is less clear (seen at a slant)'},
}
ids = sys.argv[4].split(',') if len(sys.argv) > 4 else list(BODIES)
STEP, CELL, SUB = 2, 3, 2
phases = list(range(0, 181, STEP))
M_SUN, AU = -26.74, 149597870.7
YW = np.array([0.2126, 0.7152, 0.0722])

# ---- the clockwork's own numbers: each body's radii and albedo (bodies.js), and its magnitude at 1 au from the Sun and
# from the eye at every phase angle of the table
ask = ("import { magnitudeOf, BODIES } from './src/game/solar/ephemeris.js'; const out = {}; "
       f"for (const id of {json.dumps(ids)}) out[id] = {{ radii: BODIES[id].radii, albedo: BODIES[id].albedo, "
       f"V: Array.from({{ length: {len(phases)} }}, (_, i) => magnitudeOf(id, 1, 1, {STEP} * i)) }}; console.log(JSON.stringify(out));")
clock = json.loads(subprocess.run(['node', '--input-type=module', '-e', ask], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
base = json.load(open(os.path.join(src, 'base.json')))
os.makedirs(os.path.join(out_dir, 'maps'), exist_ok=True)

def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()

def surface(radii, cell, sub):
    """The body's surface in cells of planetocentric latitude and longitude, each cut `sub` by `sub`: for every point its
    outward normal and its area (km2). A triaxial ellipsoid: the point at (lat, lon) is r(lat, lon) times the direction,
    the normal is the gradient of (x/a)^2 + (y/b)^2 + (z/c)^2, and a patch of solid angle from the centre covers
    r^2 / (normal . direction) of surface."""
    a, b, c = radii
    n_lat, n_lon = 180 // cell, 360 // cell
    la = np.radians(-90 + (np.arange(n_lat * sub) + 0.5) * cell / sub); lo = np.radians(-180 + (np.arange(n_lon * sub) + 0.5) * cell / sub)
    LA, LO = np.meshgrid(la, lo, indexing='ij')
    d = np.stack([np.cos(LA) * np.cos(LO), np.cos(LA) * np.sin(LO), np.sin(LA)], -1)
    r = 1 / np.sqrt((d[..., 0] / a) ** 2 + (d[..., 1] / b) ** 2 + (d[..., 2] / c) ** 2)
    n = d * r[..., None] / np.array([a * a, b * b, c * c]); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    dA = r * r * np.cos(LA) * (math.radians(cell / sub)) ** 2 / (n * d).sum(-1)
    return n.reshape(-1, 3), dA.ravel()

def shade(law, k, mu0, mu):
    ok = (mu0 > 0) & (mu > 0); m0 = np.where(ok, mu0, 1.0); m = np.where(ok, mu, 1.0)
    f = 2 * m0 / (m0 + m) if law == 'lommel-seeliger' else (k + 0.5) * m0 ** k * m ** (k - 1)
    return np.where(ok, f, 0.0)

def disc(n, dA, rho, law, k, alpha_deg, lon0_deg, side):
    """E_body / E_sun for the body 1 au from the Sun and from the eye, PHI = 1: the eye over (0, lon0), the Sun alpha
    degrees round the equator to the east (+1) or the west (-1). The sum over the surface of L times each patch's
    projected area, over the distance squared."""
    l0, al = math.radians(lon0_deg), math.radians(alpha_deg)
    v = np.array([math.cos(l0), math.sin(l0), 0.0]); s = np.array([math.cos(l0 + side * al), math.sin(l0 + side * al), 0.0])
    mu, mu0 = n @ v, n @ s
    return float((rho * shade(law, k, mu0, mu) * np.clip(mu, 0, None) * dA).sum() / math.pi / AU ** 2)

entries, fixture = {}, {'made_by': 'scripts/solar/globe-maps.py', 'cell': CELL, 'sub': SUB, 'lat0': -90, 'lon0': -180, 'scale': 1e-4,
                        'about': 'each map\'s albedo (the luminance of rho) in cells of planetocentric latitude and longitude, each the mean over its area: rows from latitude -90 up, columns from longitude -180 east', 'bodies': {}}
LONS = list(range(0, 360, 30))
for bid in ids:
    cfg, meta, cl = BODIES[bid], base[BODIES[bid]['name']], clock[bid]
    dst = os.path.join(out_dir, 'maps', bid + '.jpg')
    shutil.copyfile(os.path.join(src, meta['file']), dst)
    rho = meta['RHO_MAX'] * lin(np.asarray(Image.open(dst).convert('RGB')).astype(np.float64) / 255)
    H, W = rho.shape[:2]
    assert W == 2 * H, 'a whole sphere, plate carree'
    Y = rho @ YW
    # ---- the cells: each the mean of the map over its own area (the rows' cos latitude)
    lat = np.radians(90 - (np.arange(H) + 0.5) * 180 / H); wrow = np.cos(lat)[:, None]
    box = lambda img: np.asarray(Image.fromarray(np.ascontiguousarray(img.astype(np.float32)), mode='F').resize((360 // CELL, 180 // CELL), Image.BOX)).astype(np.float64)
    def cells(img): return (box(img * wrow) / box(wrow * np.ones((1, W))))[::-1]
    grid = cells(Y)                                                   # rows from -90 up
    q = np.round(grid / fixture['scale']).astype(int)
    n, dA = surface(cl['radii'], CELL, SUB)
    rho_pts = np.repeat(np.repeat(q * fixture['scale'], SUB, axis=0), SUB, axis=1).ravel()      # what the test will sum, to its own rounding
    # ---- PHI: the magnitude law over the law's own disc, the mean over every face and both sides
    law = [10 ** (-0.4 * (v - M_SUN)) for v in cl['V']]
    flux = [float(np.mean([disc(n, dA, rho_pts, cfg['law'], cfg['k'], al, l0, sd) for l0 in LONS for sd in (1, -1)])) for al in phases]
    PHI = [law[i] / flux[i] if flux[i] > 0 and phases[i] <= cfg['held'] else None for i in range(len(phases))]
    last = max(i for i, p in enumerate(PHI) if p is not None)
    PHI = [p if p is not None else PHI[last] for p in PHI]
    # how far each face's light is from the mean's, at full phase (mag): the map's own turning
    faces = [disc(n, dA, rho_pts, cfg['law'], cfg['k'], 0, l0, 1) for l0 in range(0, 360, 15)]
    turn = [-2.5 * math.log10(max(faces) / flux[0]), -2.5 * math.log10(min(faces) / flux[0])]
    # ---- the whole globe's mean albedo and colour (what the body wears until its map has come)
    wgt = np.cos(lat)[:, None] * np.ones((1, W)); wgt /= wgt.sum()
    rho_mean = [float((rho[..., c] * wgt).sum()) for c in range(3)]
    # ---- its brightest tenth: the luminance a tenth of the full disc lies over, as a share of the disc's mean (the eye's
    # anchor for the face, as the Moon's: moon.js LOOK). The full disc as the law draws it, every face pooled: the albedo
    # times f at full phase, each place by the share of the disc it covers. Under Lommel-Seeliger f is 1 there and this is
    # the albedo's own spread; a darkened disc's middle stands (k + 1/2) over its mean, and that is in it
    vals, wts = [], []
    for l0 in LONS:
        v = np.array([math.cos(math.radians(l0)), math.sin(math.radians(l0)), 0.0]); mu = n @ v; seen = mu > 0
        vals.append((rho_pts * shade(cfg['law'], cfg['k'], mu, mu))[seen]); wts.append((mu * dA)[seen])
    vals, wts = np.concatenate(vals), np.concatenate(wts); order = np.argsort(vals); cw = np.cumsum(wts[order]); cw /= cw[-1]
    bright = float(vals[order][np.searchsorted(cw, 0.9)] / ((vals * wts).sum() / wts.sum()))
    entries[bid] = {'file': f'maps/{bid}.jpg', 'w': W, 'h': H, 'bytes': os.path.getsize(dst), 'sha256': sha(dst), 'RHO_MAX': meta['RHO_MAX'], 'rhoMean': [round(x, 5) for x in rho_mean],
                    'bright': round(bright, 4), 'law': cfg['law'], 'k': cfg['k'], 'held': cfg['held'], 'turn': [round(t, 3) for t in turn], 'phi': [float(f'{p:.5g}') for p in PHI],
                    'credit': cfg['credit'], 'note': cfg['note']}
    fixture['bodies'][bid] = {'file': entries[bid]['file'], 'sha256': entries[bid]['sha256'], 'RHO_MAX': meta['RHO_MAX'], 'rho': q.tolist()}
    print(f"{bid:8s} {W}x{H} {entries[bid]['bytes'] / 1024:.0f} KB  rho mean {(Y * wgt).sum():.4f}  the disc's brightest tenth {bright:.3f}  PHI(0, 44, 90, {cfg['held']}) "
          f"{PHI[0]:.4f} {PHI[22]:.4f} {PHI[45]:.4f} {PHI[cfg['held'] // STEP]:.4f}  its faces at full {turn[0]:+.3f} to {turn[1]:+.3f} mag")

json.dump(fixture, open(os.path.join(fix_dir, 'globes.json'), 'w'), separators=(',', ':'))
js = f"""// globemaps.js — THE PLANETS' MAPS, AS NUMBERS. GENERATED by scripts/solar/globe-maps.py: do not edit by hand.
//
// Each body's face is the picture named here (src/game/solar/maps/), plate carree in the body's own IAU frame (as the
// clockwork's orientation() turns it): column 0 at longitude -180 with east longitude growing to the right, row 0 at
// latitude +90 (planetocentric). Each channel rho = RHO_MAX * sRGB-to-linear(byte / 255): the albedo relative to sunlight,
// from the mission's map put on the body's measured albedo and colour by scripts/solar/base.py.
//   rhoMean   the whole globe's mean albedo in three colours (what stands in for the map until it is fetched)
//   bright    the full disc's brightest tenth over its mean, as the law draws it (the eye's anchor for the face: moon.js LOOK)
//   law, k    'lommel-seeliger': L = E rho PHI(alpha) 2 mu0 / (mu0 + mu) / pi, a body without air;
//             'minnaert': L = E rho PHI(alpha) (k + 1/2) mu0^k mu^(k - 1) / pi, a giant's cloud deck (k = 1 is Lambert's)
//   phi       PHI every {STEP} degrees of phase angle from 0 to 180: fitted so that the whole disc's light under the law (the
//             body's own shape and map, the mean over every face) is the clockwork's magnitude (Mallama and Hilton 2018) at
//             that phase; held past `held` degrees, where the paper's equation ends
//   turn      how far the brightest and the darkest face's light stand from that mean at full phase (magnitudes): the
//             map's own
export const GLOBE_PHI_STEP = {STEP};
export const GLOBE_MAPS = Object.freeze({{
""" + ''.join(f"  {bid}: Object.freeze({{ {', '.join(f'{k}: ' + (('Object.freeze(' + json.dumps(v) + ')') if isinstance(v, list) else json.dumps(v)) for k, v in e.items())} }}),\n" for bid, e in entries.items()) + "});\n"
open(os.path.join(out_dir, 'globemaps.js'), 'w').write(js)
print('globemaps.js', len(js), 'bytes; fixture', os.path.getsize(os.path.join(fix_dir, 'globes.json')), 'bytes')
