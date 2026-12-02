"""globe-maps.py: the planets', the moons' and the dwarfs' maps for the game, the phase law that makes each disc as
bright as the clockwork says, the numbers the page needs to read them, and the tests' fixture.

python -I scripts/solar/globe-maps.py <base.py's outdir> src/game/solar test/fixtures/solar [body,body,...]

base.py (beside this file) turns a mission's map into albedo on the body's measured scale and colour (out/<body>.jpg,
out/base.json). This is the step after it, as moon-maps.py is after moon.py. For each body it writes:

  src/game/solar/maps/<body>.jpg   base.py's own picture, byte for byte: plate carree in the body's IAU frame, column 0 at
                                   longitude -180 with east longitude growing to the right, row 0 at latitude +90
                                   (planetocentric); each channel rho = RHO_MAX * sRGB-to-linear(byte / 255), the albedo
                                   relative to sunlight (the game's Sun is white). A body with no map (BODIES' file False:
                                   Venus' cloud tops, Uranus, Titan's haze, the far dwarfs) has none: it wears its measured
                                   albedo and colour (bodies.js), and the page fetches nothing for it.
  src/game/solar/globemaps.js      the numbers: each file's size and sha256, RHO_MAX, the mean albedo and colour, the law
                                   and its phase function PHI every 2 degrees, the credit. GENERATED.
  test/fixtures/solar/globes.json  each map's albedo (luminance) in cells of 3 degrees (Mercury, Mars, Jupiter) or 6 (the
                                   rest), as a decoder gives the file, with its sha256; so a test can hold the light law to
                                   the magnitude law without decoding a picture.

THE LAW (the Moon's, made general: SOLAR.md "The solar system's base layer"). A place of albedo rho, lit at the cosine mu0
and seen at the cosine mu of its normal, under a light of E lux at a phase angle alpha, gives
    L = E rho PHI(alpha) f(mu0, mu) / pi   cd/m2
  f = 2 mu0 / (mu0 + mu)                    for a body without air (Lommel-Seeliger: no darkening to the limb at full phase)
  f = (k + 1/2) mu0^k mu^(k - 1)            for a cloud deck (Minnaert's law; k = 1 is Lambert's; the factor keeps a full
                                            disc's mean at rho, so one map serves either law)
PHI is FITTED here, as moon.py fitted the Moon's: the whole disc's light under the law with PHI = 1 (the body's own shape,
its own map, turned through every longitude, the Sun to the east and to the west) is set against the magnitude the globe is
held to (src/game/solar/globes.js globeMagnitude: the clockwork's, A. Mallama and J. L. Hilton, Astronomy and Computing 25,
10, 2018; Saturn's globe alone, the same paper's Eq. 11 and 12; the moons and dwarfs by their albedo at full phase, falling
as the Moon's light falls), which this script ASKS THE REPOSITORY'S OWN MODULE FOR (it runs node), so the two cannot drift
apart. Past the phase angle each equation is given for, PHI is held (nothing is invented where nothing was measured).

Needs numpy and Pillow, and node on the path."""
import hashlib, json, math, os, shutil, subprocess, sys
import numpy as np
from PIL import Image

src, out_dir, fix_dir = sys.argv[1:4]
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
N3D = 'NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: {}): NASA/JPL/USGS'
LS, MIN = 'lommel-seeliger', 'minnaert'
# id: the name in base.json (file False: no map); the law; the phase angle the magnitude equation is given to (Mallama and
# Hilton 2018, read again 1 December 2026: Mercury's polynomial as slice 1 held it, Venus' Eq. 3 and 4 to 179, Mars' Eq. 7
# to 120, Jupiter's Eq. 9 to 130, Saturn's globe's Eq. 12 to 150, Uranus' Eq. 15 to 154, Neptune's Eq. 17 to 133; for the
# bodies held to their albedo, the Moon's own table's 160); the fixture's cell (degrees); its credit, and what is not true of it
VOYAGER = 'a STOPGAP from Voyager 2, which saw the southern half only: {}% never seen, filled smoothly from the seen part (base.py) and said; grey (its colour is owed); its longitudes not checked against a known feature'
DWARF = 'none: no map (never seen as more than a point); its albedo from JPL\'s Planetary Physical Parameters and its colour from its B-V and V-R (A. Alvarez-Candal et al., MNRAS 2020, X-Shooter), through bodies.js'
BODIES = {
    'mercury': {'name': 'Mercury', 'law': LS, 'k': 0.0, 'held': 170, 'cell': 3,
                'credit': 'USGS Astrogeology Science Center: Mercury MESSENGER MDIS Global Color Mosaic 665m, v3 (the MESSENGER team; Arizona State University; NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington)',
                'note': 'the mosaic is false colour (1000, 750 and 430 nm): its brightness pattern is kept and Mercury\'s measured colour given to every cell; 4% without data near the poles filled from what is round it'},
    'venus': {'name': 'Venus', 'file': False, 'law': MIN, 'k': 1.0, 'held': 179, 'cell': 6,
              'credit': 'none: no map (Venus\' cloud tops are featureless to the eye); its albedo from NASA\'s planetary fact sheet and its colour from Mallama, Krobusek and Pavlov (2017), through bodies.js',
              'note': 'a plain disc of its measured albedo and colour; Minnaert\'s k chosen 1, Lambert\'s, as Jupiter\'s (T-II); what the ultraviolet shows of its clouds, and its glory, are not in it'},
    'mars': {'name': 'Mars', 'law': LS, 'k': 0.0, 'held': 120, 'cell': 3,
             'credit': 'NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Mars): NASA/JPL/USGS',
             'note': 'a picture exposed by eye (the mosaic it was made from is not named with the file), put on Mars\' measured albedo and colour; its contrast, three times Mars\' own in V, eased toward the disc\'s mean by a power (base.py EASE: T-II), the ice kept white; the caps are the picture\'s season'},
    'phobos': {'name': 'Phobos', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Mars - Phobos'),
               'note': 'a STOPGAP: a picture exposed by eye, made grey and put on Phobos\' albedo (its colour, a dark grey, is owed); drawn on the ellipsoid of its three radii; its longitudes not checked against a known crater'},
    'deimos': {'name': 'Deimos', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Mars - Deimos'),
               'note': 'a STOPGAP: a picture exposed by eye, made grey and put on Deimos\' albedo (its colour is owed); drawn on the ellipsoid of its three radii; its longitudes not checked'},
    'jupiter': {'name': 'Jupiter', 'law': MIN, 'k': 1.0, 'held': 130, 'cell': 3,
                'credit': 'NASA/JPL/Space Science Institute: Cassini\'s Best Maps of Jupiter (Cylindrical Map), PIA07782, from images of 11 and 12 December 2000',
                'note': 'the clouds of December 2000, in planetocentric latitude, their colour made from two filters (750 and 451 nm) and set to Jupiter\'s measured mean; longitude zero taken at the map\'s middle, east to the right (the caption does not say); toward the poles the map is less clear (seen at a slant)'},
    'io': {'name': 'Io', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Jupiter - Io (A)'),
           'note': 'a STOPGAP for its pattern: its own yellows and reds kept, their saturation set so the disc\'s mean is Io\'s MEASURED colour (0xfff2cd: the picture was 2.3 times too saturated), on Io\'s albedo; its longitudes not checked'},
    'europa': {'name': 'Europa', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Jupiter - Europa'),
               'note': 'a STOPGAP: made grey and contrasty, then given Europa\'s MEASURED colour whole (0xfffcf0); its red-brown lineae are not in a grey picture (owed: a map that keeps colour); its longitudes not checked'},
    'ganymede': {'name': 'Ganymede', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Jupiter - Ganymede'),
                 'note': 'a STOPGAP: made grey, then given Ganymede\'s MEASURED colour whole (0xfffcf2); its longitudes not checked'},
    'callisto': {'name': 'Callisto', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Jupiter - Callisto'),
                 'note': 'a STOPGAP: made grey, then given Callisto\'s MEASURED colour whole (0xfffcef); a blurred white band where the picture\'s maker filled a gap; its longitudes not checked'},
    'saturn': {'name': 'Saturn', 'law': MIN, 'k': 1.0, 'held': 150, 'cell': 6,
               'credit': 'NASA/JPL/Space Science Institute: Cassini\'s natural-colour portraits PIA06193 (6 October 2004) and PIA17474 (10 October 2013), their bands read with JPL Horizons\' geometry (scripts/solar/saturn-bands.py)',
               'note': 'zonal, from two epochs: the south as in October 2004, the north as in October 2013 (its hemispheres change colour with its seasons; December 2026, just past the 2025 equinox, is a third state: T-III); the hexagon is rings of colour at its latitudes, the 2011 storm\'s wave a bright line at 42 N; south of 86 S the last latitude seen; Minnaert\'s k chosen 1 (the portraits\' own fits gave 1.10 and 0.85); its own light is its globe\'s alone (Eq. 11 and 12): its rings are drawn with it (ringmaps.js), and the two together held to Eq. 10'},
    'mimas': {'name': 'Mimas', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6,
              'credit': 'NASA/JPL/Space Science Institute: Cassini\'s map of Mimas, PIA14926 (June 2012; Voyager fills Cassini\'s gaps)',
              'note': 'a mosaic of photographs with their shading baked in: its contrast eased toward the mean (x0.30), so it keeps the shapes, not the albedo\'s own pattern (T-II); white, as Cassini VIMS measured its disc (0xfeffff: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js); longitudes checked on Herschel (1.4 S, 111.8 W)'},
    'enceladus': {'name': 'Enceladus', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6,
                  'credit': 'NASA/JPL/Space Science Institute: Cassini\'s map of Enceladus, PIA12564 (February 2010)',
                  'note': 'a mosaic of photographs with their shading baked in: its contrast eased toward the mean (x0.28), so it keeps the shapes, not the albedo\'s own pattern (T-II); white with the least tinge of blue, as Cassini VIMS measured its disc (0xfdffff: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js)'},
    'tethys': {'name': 'Tethys', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6,
               'credit': 'NASA/JPL/Space Science Institute: Cassini\'s map of Tethys, PIA14931 (June 2012)',
               'note': 'box-averaged to 2880 x 1440 first; its photographs\' shading eased toward the mean (x0.33): the shapes, not the albedo\'s own pattern (T-II); white, as Cassini VIMS measured its disc (0xfffffd: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js); the tint is the whole disc\'s, given to every cell: the trailing hemisphere\'s redder stain is not in it; longitudes checked on Odysseus (32.8 N, 128.9 W)'},
    'dione': {'name': 'Dione', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6,
              'credit': 'NASA/JPL/Space Science Institute: Cassini\'s map of Dione, PIA12814 (October 2010; Voyager fills Cassini\'s gaps)',
              'note': 'decoded at an eighth (2880 x 1440); its photographs\' shading eased toward the mean (x0.26): the shapes, not the albedo\'s own pattern (T-II); white, as Cassini VIMS measured its disc (0xfefffc: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js); the tint is the whole disc\'s, given to every cell: the trailing hemisphere\'s redder stain is not in it; the trailing hemisphere\'s bright cliffs stand near 270 W, as they should'},
    'rhea': {'name': 'Rhea', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6,
             'credit': 'USGS Astrogeology Science Center: Rhea Cassini-Voyager Global Mosaic 417m (NASA/JPL/Space Science Institute; Voyager)',
             'note': 'complete, no fill; its brightness evened out image by image in the mosaicking (USGS\'s mosaics keep shapes more than albedo: T-II); white with the least warmth, as Cassini VIMS measured its disc (0xfffefb: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js); the tint is the whole disc\'s, given to every cell: the trailing hemisphere\'s redder stain is not in it'},
    'titan': {'name': 'Titan', 'file': False, 'law': MIN, 'k': 1.0, 'held': 160, 'cell': 6,
              'credit': 'none: no map (in visible light Titan\'s haze hides its surface); its albedo from NASA\'s satellite fact sheet and its colour from E. Karkoschka\'s full-disc spectrum (Icarus 111, 174, 1994), through bodies.js',
              'note': 'a plain disc of its measured albedo and colour; Minnaert\'s k chosen 1 for its haze (T-II); the haze\'s north-south difference and its detached layer are not in it'},
    'iapetus': {'name': 'Iapetus', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Saturn - Iapetus'),
                'note': 'a STOPGAP that keeps its two faces: stretched so its leading face gives 0.05 and its trailing 0.5 (bodies.js), held to the mean of the two; grey (Cassini Regio\'s red-brown is owed); where Cassini Regio stands (centred on 90 W) not yet checked'},
    'uranus': {'name': 'Uranus', 'file': False, 'law': MIN, 'k': 1.0, 'held': 154, 'cell': 6,
               'credit': 'none: no map (Uranus is near featureless to the eye); its albedo from NASA\'s planetary fact sheet and its colour from Mallama, Krobusek and Pavlov (2017), through bodies.js',
               'note': 'a plain disc of its measured albedo and colour; Minnaert\'s k chosen 1 (T-II); its faint bands and its brighter pole are not in it (the clockwork\'s magnitude carries the pole\'s light)'},
    'miranda': {'name': 'Miranda', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Uranus - Miranda'), 'note': VOYAGER.format(57)},
    'ariel': {'name': 'Ariel', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Uranus - Ariel'), 'note': VOYAGER.format(61)},
    'umbriel': {'name': 'Umbriel', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Uranus - Umbriel'), 'note': VOYAGER.format(59)},
    'titania': {'name': 'Titania', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Uranus - Titania'), 'note': VOYAGER.format(62)},
    'oberon': {'name': 'Oberon', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': N3D.format('Uranus - Oberon'), 'note': VOYAGER.format(61)},
    # Neptune has no map: NASA 3D Resources' picture of it is a swirl texture over the whole planet, where Voyager 2 saw a
    # near-uniform blue disc with a few bright streaks and one dark spot (Orion, looking at it, 1 December 2026)
    'neptune': {'name': 'Neptune', 'file': False, 'law': MIN, 'k': 1.0, 'held': 133, 'cell': 6,
                'credit': 'none: no map (NASA 3D Resources\' picture of Neptune is a swirl texture over the whole planet); its albedo from NASA\'s planetary fact sheet and its colour from Mallama, Krobusek and Pavlov (2017), through bodies.js',
                'note': 'a plain disc of its measured albedo and colour, as Voyager 2 saw it to the eye: near-uniform blue; its few bright streaks and its dark spot are not in it; Minnaert\'s k chosen 1 (T-II)'},
    'triton': {'name': 'Triton', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6,
               'credit': 'USGS Astrogeology Science Center and the Lunar and Planetary Institute (P. Schenk): Triton Voyager 2 Global Color Mosaic 600m, PIA18668 (2014)',
               'note': 'Voyager 2 saw the southern hemisphere in its summer, the pole in daylight: the north never seen (39%) filled smoothly from the seen part and said; brightness only, grey (Voyager\'s filter colours are not Triton\'s: its colour is owed); its photographs\' shading eased toward the mean (x0.50, as the Cassini maps\'); box-averaged from 14138 x 7069 first (base-reduce.py). NASA 3D Resources\' map of Triton, the first stopgap, put that view between 80 N and 15 S and was dropped'},
    'pluto': {'name': 'Pluto', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6,
              'credit': 'NASA/JHUAPL/SwRI: New Horizons\' derived maps (PDS4 nh_derived v4.0): the LORRI Bond albedo map for brightness, the MVIC colour mosaic\'s Red and Blue bands for colour (scripts/solar/pluto-nh.py)',
              'note': 'the south New Horizons never saw (34%, in its winter night in 2015) filled smoothly and said; the Bond albedo\'s pattern stands for the visible one\'s (T-II); colour from two bands, green between them; the seams between the encounter\'s and the approach\'s images are in the data'},
    'charon': {'name': 'Charon', 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6,
               'credit': 'NASA/JHUAPL/SwRI: New Horizons\' derived maps of Charon (PDS4 nh_derived v4.0): the LORRI Bond albedo map for brightness, the MVIC colour mosaic\'s Red and Blue bands for colour (scripts/solar/pluto-nh.py)',
               'note': 'the south never seen (36%) filled smoothly and said; the Bond albedo\'s pattern stands for the visible one\'s (T-II); neutral grey but for Mordor Macula\'s red cap, from two bands'},
    'eris': {'name': 'Eris', 'file': False, 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': DWARF,
             'note': 'a sphere of its albedo in its measured colour, a pale cream (0xfffcf1: B-V 0.782, V-R 0.393 less the Sun\'s); no rotation is adopted for it, so it is turned by the J2000 ecliptic\'s own axes, which nothing on it shows'},
    'haumea': {'name': 'Haumea', 'file': False, 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6,
               'credit': 'none: no map (never seen as more than a point); its shape, spin, turn and albedo from J. L. Ortiz et al., Nature 550, 219 (2017), and its colour from D. L. Rabinowitz et al., ApJ 639, 1238 (2006), through bodies.js',
               'note': 'an ellipsoid of its albedo in its measured colour, white with a breath of blue (0xfcfdff: B-V 0.626, V-R 0.343 less the Sun\'s), its three semi-axes as the occultation of 21 January 2017 and its light curve give them, turned about the pole of its ring (their Solution 1) with the phase that occultation showed, its longest axis toward the Earth, which the period\'s uncertainty turns by about ten degrees a decade; its ring is the next slice'},
    'makemake': {'name': 'Makemake', 'file': False, 'law': LS, 'k': 0.0, 'held': 160, 'cell': 6, 'credit': DWARF,
                 'note': 'a sphere of its albedo in its measured colour, the reddest of the dwarfs here (0xfff9e7: B-V 0.868, V-R 0.449 less the Sun\'s: its blue 16% under its green); no rotation is adopted for it'},
}
ids = sys.argv[4].split(',') if len(sys.argv) > 4 else list(BODIES)
STEP, SUB = 2, 2
phases = list(range(0, 181, STEP))
M_SUN, AU = -26.74, 149597870.7
YW = np.array([0.2126, 0.7152, 0.0722])

# ---- the repository's own numbers: each body's radii, albedo and colour (bodies.js), and the magnitude its globe is held
# to (globes.js globeMagnitude) at 1 au from the Sun and from the eye at every phase angle of the table
ask = ("import { globeMagnitude } from './src/game/solar/globes.js'; import { BODIES } from './src/game/solar/ephemeris.js'; const out = {}; "
       f"for (const id of {json.dumps(ids)}) out[id] = {{ radii: BODIES[id].radii, albedo: BODIES[id].albedo, color: BODIES[id].color, "
       f"V: Array.from({{ length: {len(phases)} }}, (_, i) => globeMagnitude(id, 1, 1, {STEP} * i)) }}; console.log(JSON.stringify(out));")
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
    f = 2 * m0 / (m0 + m) if law == LS else (k + 0.5) * m0 ** k * m ** (k - 1)
    return np.where(ok, f, 0.0)

def disc(n, dA, rho, law, k, alpha_deg, lon0_deg, side):
    """E_body / E_sun for the body 1 au from the Sun and from the eye, PHI = 1: the eye over (0, lon0), the Sun alpha
    degrees round the equator to the east (+1) or the west (-1). The sum over the surface of L times each patch's
    projected area, over the distance squared."""
    l0, al = math.radians(lon0_deg), math.radians(alpha_deg)
    v = np.array([math.cos(l0), math.sin(l0), 0.0]); s = np.array([math.cos(l0 + side * al), math.sin(l0 + side * al), 0.0])
    mu, mu0 = n @ v, n @ s
    return float((rho * shade(law, k, mu0, mu) * np.clip(mu, 0, None) * dA).sum() / math.pi / AU ** 2)

entries, fixture = {}, {'made_by': 'scripts/solar/globe-maps.py', 'sub': SUB, 'lat0': -90, 'lon0': -180, 'scale': 1e-4,
                        'about': 'each map\'s albedo (the luminance of rho) in cells of planetocentric latitude and longitude (`cell` degrees, its own for each body), each the mean over its area: rows from latitude -90 up, columns from longitude -180 east; a body with no map has one albedo, `uniform`', 'bodies': {}}
LONS = list(range(0, 360, 30))
for bid in ids:
    cfg, cl = BODIES[bid], clock[bid]
    CELL = cfg['cell']
    mapped = cfg.get('file', True) is not False
    if mapped:
        meta = base[cfg['name']]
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
        rho_pts = np.repeat(np.repeat(q * fixture['scale'], SUB, axis=0), SUB, axis=1).ravel()      # what the test will sum, to its own rounding
        # ---- the whole globe's mean albedo and colour (what the body wears until its map has come)
        wgt = np.cos(lat)[:, None] * np.ones((1, W)); wgt /= wgt.sum()
        rho_mean = [float((rho[..., c] * wgt).sum()) for c in range(3)]
        y_mean = float((Y * wgt).sum())
    else:
        # no map: the body's measured albedo, in its measured colour (bodies.js: sRGB with the largest channel one) or grey
        hexc = cl['color']
        c = lin(np.array([(hexc >> 16) & 255, (hexc >> 8) & 255, hexc & 255]) / 255.0) if hexc is not None else np.ones(3)
        rho_mean = [float(x) for x in cl['albedo'] * c / (c @ YW)]
        y_mean = float(np.array(rho_mean) @ YW)
        q = None
        rho_pts = np.full((180 // CELL) * SUB * (360 // CELL) * SUB, round(y_mean / fixture['scale']) * fixture['scale'])
        W = H = None
    n, dA = surface(cl['radii'], CELL, SUB)
    # ---- PHI: the magnitude law over the law's own disc, the mean over every face and both sides
    law = [10 ** (-0.4 * (v - M_SUN)) for v in cl['V']]
    flux = [float(np.mean([disc(n, dA, rho_pts, cfg['law'], cfg['k'], al, l0, sd) for l0 in LONS for sd in (1, -1)])) for al in phases]
    PHI = [law[i] / flux[i] if flux[i] > 0 and phases[i] <= cfg['held'] else None for i in range(len(phases))]
    last = max(i for i, p in enumerate(PHI) if p is not None)
    PHI = [p if p is not None else PHI[last] for p in PHI]
    # how far each face's light is from the mean's, at full phase (mag): the map's own turning
    faces = [disc(n, dA, rho_pts, cfg['law'], cfg['k'], 0, l0, 1) for l0 in range(0, 360, 15)]
    turn = [-2.5 * math.log10(max(faces) / flux[0]), -2.5 * math.log10(min(faces) / flux[0])]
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
    if mapped:
        entries[bid] = {'file': f'maps/{bid}.jpg', 'w': W, 'h': H, 'bytes': os.path.getsize(dst), 'sha256': sha(dst), 'RHO_MAX': meta['RHO_MAX']}
        fixture['bodies'][bid] = {'file': entries[bid]['file'], 'sha256': entries[bid]['sha256'], 'RHO_MAX': meta['RHO_MAX'], 'cell': CELL, 'rho': q.tolist()}
    else:
        entries[bid] = {'file': None, 'w': None, 'h': None, 'bytes': 0, 'sha256': None, 'RHO_MAX': 1.0}
        fixture['bodies'][bid] = {'file': None, 'cell': CELL, 'uniform': round(y_mean / fixture['scale']) * fixture['scale']}
    entries[bid].update({'rhoMean': [round(x, 5) for x in rho_mean], 'bright': round(bright, 4), 'law': cfg['law'], 'k': cfg['k'], 'held': cfg['held'],
                         'turn': [round(t, 3) for t in turn], 'phi': [float(f'{p:.5g}') for p in PHI], 'credit': cfg['credit'], 'note': cfg['note']})
    size = f"{W}x{H} {entries[bid]['bytes'] / 1024:.0f} KB" if mapped else 'no map'
    print(f"{bid:9s} {size:16s} rho mean {y_mean:.4f}  bright {bright:.3f}  PHI(0, 44, 90, {cfg['held']}) "
          f"{PHI[0]:.4f} {PHI[22]:.4f} {PHI[45]:.4f} {PHI[min(90, cfg['held'] // STEP)]:.4f}  faces at full {turn[0]:+.3f} to {turn[1]:+.3f} mag")

json.dump(fixture, open(os.path.join(fix_dir, 'globes.json'), 'w'), separators=(',', ':'))
js = f"""// globemaps.js — THE GLOBES' MAPS, AS NUMBERS. GENERATED by scripts/solar/globe-maps.py: do not edit by hand.
//
// Each body's face is the picture named here (src/game/solar/maps/), plate carree in the body's own IAU frame (as the
// clockwork's orientation() turns it): column 0 at longitude -180 with east longitude growing to the right, row 0 at
// latitude +90 (planetocentric). Each channel rho = RHO_MAX * sRGB-to-linear(byte / 255): the albedo relative to sunlight,
// from the mission's map put on the body's measured albedo and colour by scripts/solar/base.py. A body whose file is null
// has no map (none shows its face to the eye, or none was ever made): it wears rhoMean, its measured albedo and colour.
//   rhoMean   the whole globe's mean albedo in three colours (what stands in for the map until it is fetched)
//   bright    the full disc's brightest tenth over its mean, as the law draws it (the eye's anchor for the face: moon.js LOOK)
//   law, k    'lommel-seeliger': L = E rho PHI(alpha) 2 mu0 / (mu0 + mu) / pi, a body without air;
//             'minnaert': L = E rho PHI(alpha) (k + 1/2) mu0^k mu^(k - 1) / pi, a cloud deck (k = 1 is Lambert's)
//   phi       PHI every {STEP} degrees of phase angle from 0 to 180: fitted so that the whole disc's light under the law (the
//             body's own shape and map, the mean over every face) is the magnitude its globe is held to (globes.js
//             globeMagnitude) at that phase; held past `held` degrees, where that magnitude's equation ends
//   turn      how far the brightest and the darkest face's light stand from that mean at full phase (magnitudes): the
//             map's own
//   credit    the map's source (or, with no map, the albedo's and the colour's); note: what is not true of it
export const GLOBE_PHI_STEP = {STEP};
export const GLOBE_MAPS = Object.freeze({{
""" + ''.join(f"  {bid}: Object.freeze({{ {', '.join(f'{k}: ' + (('Object.freeze(' + json.dumps(v) + ')') if isinstance(v, list) else json.dumps(v)) for k, v in e.items())} }}),\n" for bid, e in entries.items()) + "});\n"
open(os.path.join(out_dir, 'globemaps.js'), 'w').write(js)
print('globemaps.js', len(js), 'bytes; fixture', os.path.getsize(os.path.join(fix_dir, 'globes.json')), 'bytes; maps', sum(e['bytes'] for e in entries.values()), 'bytes')
