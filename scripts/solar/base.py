"""base.py: the solar system's base layer: every body's map put on true scale (Orion, 24 Nov 2026).

python -I scripts/solar/base.py <the NASA 3D Resources maps> <outdir> [scripts/solar/base-overrides.json <the other downloads>]

A map from a mission is a picture: its exposure was set by eye. This turns each one into albedo, the number the game
lights with, the same way the Moon's was (moon.py, beside this file):

  - brightness: the law the game draws airless bodies with is Lommel-Seeliger, L = E rho PHI(alpha) 2 mu0 / (mu0 + mu) / pi,
    and under it a body's geometric albedo is the full disc's mean of rho weighted by mu (the disc seen face on). So the
    map is scaled until that mean, taken over every longitude the body can turn to us, is the albedo of bodies.js
    (NASA's fact sheets). Iapetus has two faces (0.05 leading, 0.5 trailing): its map is stretched to give both.
  - colour: where bodies.js has the planet's measured colour (Mallama, Krobusek and Pavlov 2017: geometric albedos at
    623, 551 and ~460 nm) the map's disc-weighted mean colour is set to it, channel by channel, keeping the map's own
    variations; a grey map takes it whole. Where no colour is measured (null in bodies.js) the map keeps its own if it
    has one, or is left grey, and the table says so.
  - gaps: where a mission never looked (black on the Voyager maps of Triton and Uranus' moons), the seen part's mean at
    that latitude, feathered in, and said. Gaps a map's maker already filled (blurred white) cannot be told apart: said.

Out: out/<body>.jpg (sRGB-encoded rho / RHO_MAX, the source's own size: no detail is invented), out/base.json (per body:
RHO_MAX, albedo, colour, source, gaps, longitude check), out/sheet.jpg (each map beside its sphere lit at 40 degrees of
phase). Then scripts/solar/globe-maps.py takes the game's maps from <outdir>, fits each body's phase law and writes the
numbers the page reads.

The downloads are not in the repository (SOLAR.md names each and its credit): the NASA 3D Resources maps by the names
in FILES below; and, through the overrides (a json naming a file for a body, each path taken from the folder given
after it), the maps that replace them: Cassini's map of Jupiter (PIA07782) and of Enceladus (PIA12564), the USGS
mosaics of Rhea and of Mercury (MESSENGER MDIS colour, 665 m, reduced first to 2048 x 1024 by base-reduce.py: it is
798 MB); Cassini's maps of Mimas (PIA14926), Tethys (PIA14931, box-averaged to 2880 x 1440 first) and Dione (PIA12814,
its JPEG decoded at an eighth); Saturn's bands read from Cassini's two natural-colour portraits (PIA06193, PIA17474:
saturn-bands.py); Pluto's and Charon's from New Horizons' derived maps (pluto-nh.py); Triton's from the USGS/LPI
Voyager 2 global colour mosaic (600 m, 300 MB, box-averaged band by band to 2048 x 1024 first, as base-reduce.py does).
Needs numpy and Pillow, and tifffile for the mosaics.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
OVR = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}   # {body: {"path": tif or jpg, "linear": DN proportional to I/F}}
if len(sys.argv) > 4:
    for o in OVR.values(): o['path'] = os.path.join(sys.argv[4], o['path'])   # each from the folder of downloads
os.makedirs(OUT, exist_ok=True)

def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def enc(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def hexrgb(h): return lin(np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255.0)

# bodies.js (src/game/solar/bodies.js, 24 Nov 2026): geometric albedo, colour (sRGB hex, largest channel one) or None
BODIES = {
    'Mercury': (0.142, 0xffecd9),
    'Mars': (0.17, 0xffd9ab), 'Phobos': (0.07, None), 'Deimos': (0.08, None),
    'Jupiter': (0.538, 0xfff8eb), 'Io': (0.62, 0xfff2cd), 'Europa': (0.68, 0xfffcf0), 'Ganymede': (0.44, 0xfffcf2), 'Callisto': (0.19, 0xfffcef),
    'Saturn': (0.499, 0xffe8cf), 'Mimas': (0.6, 0xfeffff), 'Enceladus': (1.0, 0xfdffff), 'Tethys': (0.8, 0xfffffd), 'Dione': (0.7, 0xfefffc),
    'Rhea': (0.7, 0xfffefb), 'Titan': (0.22, 0xffefc3), 'Iapetus': (0.05, None),
    'Miranda': (0.32, None), 'Ariel': (0.39, None), 'Umbriel': (0.21, None), 'Titania': (0.27, None), 'Oberon': (0.23, None),
    'Neptune': (0.442, 0xc5e8ff), 'Triton': (0.72, None), 'Pluto': (0.52, None), 'Charon': (0.42, None),
}
# The Galilean moons' colours (1 Dec 2026): Cassini ISS full-disk photometry, L. C. Mayorga et al. 2020 (AJ 160, 238;
# arXiv 2009.05467), table 5's geometric albedos f(0) in VIO 420, GRN 568 and RED 647 nm (table 2), carried to
# 623/551/460 in the logarithm of the albedo: Io 0.655/0.580/0.401, Europa 0.668/0.648/0.581, Ganymede
# 0.432/0.421/0.385, Callisto 0.183/0.178/0.157. Paler than the familiar (enhanced) pictures: as measured.
GALILEAN = {'Io', 'Europa', 'Ganymede', 'Callisto'}
# Saturn's five mid-sized moons' colours (2 Dec 2026): Cassini VIMS, G. Filacchione et al., Icarus 375, 114803 (2022;
# arXiv 2111.15541), tables 2-6: each one's equigonal albedo spectrum at zero phase, through Gaussians at Mallama's three
# bands (scripts/solar/colours.py): Mimas 0xfeffff, Enceladus 0xfdffff, Tethys 0xfffffd, Dione 0xfefffc, Rhea 0xfffefb.
# White to within VIMS' own 3% from band to band: their grey maps take these whole.
VIMS = {'Mimas', 'Enceladus', 'Tethys', 'Dione', 'Rhea'}
IAPETUS_TRAILING = 0.5
# Titan's colour (1 Dec 2026): E. Karkoschka's full-disk albedo spectrum (Icarus 111, 174, 1994; PDS Atmospheres node,
# infraredtitan.txt) through Gaussians at Mallama's band centres (623/137, 551/88, 460/94 nm): 0.2544, 0.2189, 0.1392;
# V 0.219 against bodies.js's 0.22. In visible light Titan's haze hides its surface: a plain disc is honest.
# the NASA 3D Resources file for each body, and what kind of map it is
FILES = {
    'Mercury': None,   # not in NASA 3D: the USGS colour mosaic, through the overrides
    'Mars': 'Mars.jpg', 'Phobos': 'Mars - Phobos.jpg', 'Deimos': 'Mars - Deimos.jpg',
    'Jupiter': 'Jupiter.jpg', 'Io': 'Jupiter - Io (A).jpg', 'Europa': 'Jupiter - Europa.jpg',
    'Ganymede': 'Jupiter - Ganymede.jpg', 'Callisto': 'Jupiter - Callisto.jpg',
    'Saturn': 'Saturn.jpg', 'Mimas': 'Saturn - Mimas.jpg', 'Enceladus': 'Saturn - Enceladus.jpg', 'Tethys': 'Saturn - Tethys.jpg',
    'Dione': 'Saturn - Dione.jpg', 'Rhea': 'Saturn - Rhea.jpg', 'Titan': 'Saturn - Titan.jpg', 'Iapetus': 'Saturn - Iapetus.jpg',
    'Miranda': 'Uranus - Miranda.jpg', 'Ariel': 'Uranus - Ariel.jpg', 'Umbriel': 'Uranus - Umbriel.jpg',
    'Titania': 'Uranus - Titania.jpg', 'Oberon': 'Uranus - Oberon.jpg',
    'Neptune': 'Neptune.jpg', 'Triton': 'Neptune - Triton.jpg', 'Pluto': 'Pluto.jpg', 'Charon': 'Pluto - Charon.jpg',
}
BLACK_GAPS = {'Triton', 'Miranda', 'Ariel', 'Umbriel', 'Titania', 'Oberon'}   # Voyager 2 saw the southern halves only
EASE = {'Mars': 0.33}   # T-II: the NASA 3D Mars map's contrast is three times Mars' own in V (its faces turned by 0.34 mag, Mars by ~0.1)
SAT_GAMMA = {'Saturn': 1.6}   # T-II by eye against Cassini's true-colour views: zones white, belts tan
GREY = {'Phobos', 'Deimos', 'Europa', 'Ganymede', 'Callisto', 'Mimas', 'Enceladus', 'Tethys', 'Dione', 'Rhea', 'Iapetus',
        'Miranda', 'Ariel', 'Umbriel', 'Titania', 'Oberon', 'Triton'}   # Triton: Voyager's colour mosaic is filter-false (green): grey until measured

def load_override(o, W=2048):
    """A mission mosaic (USGS GeoTIFF, 8 or 16 bit, one band or three): block-averaged to W x W/2 in its own (linear)
    units when 'linear', else decoded from sRGB first; nodata (0) cells kept at 0 so the gap fill finds them."""
    import tifffile
    a = tifffile.imread(o['path']) if o['path'].lower().endswith(('.tif', '.tiff')) else np.asarray(Image.open(o['path']))
    a = a.astype(np.float32)
    if a.ndim == 2: a = a[..., None]
    a = a[..., :3]
    a /= max(float(np.percentile(a[a > 0], 99.9)), 1e-6)
    if not o.get('linear'): a = lin(np.clip(a, 0, 1))
    # area-averaged to exactly W x W/2, every source cell counted (a whole-number block mean would crop the remainder)
    a = np.stack([np.asarray(Image.fromarray(np.ascontiguousarray(a[..., c]), mode='F').resize((W, W // 2), Image.BOX))
                  for c in range(a.shape[2])], axis=2)
    if a.shape[2] == 1: a = np.repeat(a, 3, axis=2)
    return a.astype(np.float64)

def grid(h, w):
    lat = (0.5 - (np.arange(h) + 0.5) / h) * np.pi
    lon = ((np.arange(w) + 0.5) / w - 0.5) * 2 * np.pi          # column 0 at -180, as USGS maps are laid out (checked per body below)
    return np.meshgrid(lat, lon, indexing='ij')

def disc_mean(Y, LAT, LON, lon0):
    """The full disc's mu-weighted mean of Y, seen face on from over (0, lon0): the geometric albedo under Lommel-Seeliger."""
    mu = np.cos(LAT) * np.cos(LON - lon0)
    w = np.clip(mu, 0, None) * np.cos(LAT)                       # mu, times the map cell's area
    return float((Y * w).sum() / w.sum())

def blur_wrap(a, sigma):
    """A Gaussian blur of an equirectangular map in numpy (sigma in cells): periodic in longitude, mirrored at the poles."""
    h, w = a.shape[:2]
    gx = np.exp(-2 * (np.pi * np.fft.rfftfreq(w) * sigma) ** 2)
    a = np.fft.irfft(np.fft.rfft(a, axis=1) * gx[None, :, None], n=w, axis=1)
    pad = min(h - 1, int(3 * sigma) + 1)
    ap = np.concatenate([a[pad - 1::-1], a, a[:-pad - 1:-1]], axis=0)
    gy = np.exp(-2 * (np.pi * np.fft.rfftfreq(ap.shape[0]) * sigma) ** 2)
    return np.fft.irfft(np.fft.rfft(ap, axis=0) * gy[:, None, None], n=ap.shape[0], axis=0)[pad:pad + h]

def fill_black(rgb, Y):
    """Voyager's unseen half: cells darker than 3% of the brightest seen, in the large dark region, filled by normalised
    convolution (the seen part blurred, divided by how much seen part the blur took in), at two scales, the global seen
    mean where neither reaches; the seam feathered over ~2% of the width."""
    h, w = Y.shape
    dark = Y < 0.03 * np.percentile(Y, 99)
    m = Image.fromarray((dark * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    unseen = np.asarray(m) > 127                                  # a crater shadow's few cells are not a gap
    seen = (~unseen).astype(np.float64)[..., None]
    glob = (rgb * seen).sum(axis=(0, 1)) / seen.sum()
    fill = np.zeros_like(rgb); got = np.zeros((h, w, 1))
    for sigma in (w * 0.04, w * 0.15):
        num, den = blur_wrap(rgb * seen, sigma), blur_wrap(seen, sigma)
        ok = (den > 0.02) & (got < 0.5)
        fill = np.where(ok, num / np.maximum(den, 1e-6), fill); got = np.where(ok, 1.0, got)
    fill = np.where(got > 0.5, fill, glob)
    if unseen.mean() > 0.7: fill = np.broadcast_to(glob, rgb.shape).copy()   # most never seen (Triton): no part may speak for the rest
    fill = blur_wrap(fill, w * 0.02)                              # no edge where the two scales meet
    feather = blur_wrap(unseen[..., None].astype(np.float64), w * 0.01)
    feather = np.maximum(feather, unseen[..., None])
    return rgb * (1 - feather) + fill * feather, float(unseen.mean())

def sphere(rho, alpha_deg, n=220):
    """A quick look: the sphere seen from over (0, 0), the Sun alpha degrees round to the east, Lommel-Seeliger, no PHI."""
    h, w = rho.shape[:2]
    y, x = np.mgrid[0:n, 0:n]; u = (x + 0.5) / n * 2 - 1; v = 1 - (y + 0.5) / n * 2
    inside = u * u + v * v < 1
    z = np.sqrt(np.clip(1 - u * u - v * v, 0, 1))              # toward the eye
    lat = np.arcsin(np.clip(v, -1, 1)); lon = np.arctan2(u, z)
    a = np.radians(alpha_deg); s = np.array([np.sin(a), 0, np.cos(a)])
    mu, mu0 = z, u * s[0] + z * s[2]
    r = np.where(inside & (mu0 > 0), 2 * mu0 / np.maximum(mu0 + mu, 1e-9), 0)
    iy = np.clip(((0.5 - lat / np.pi) * h).astype(int), 0, h - 1); ix = np.clip(((lon / (2 * np.pi) + 0.5) * w).astype(int), 0, w - 1)
    return rho[iy, ix] * r[..., None]

meta, tiles = {}, []
for name, fn in FILES.items():
    p_target, colour = BODIES[name]
    if name in OVR:
        rgb, fn = load_override(OVR[name]), OVR[name]['path']
    else:
        im = np.asarray(Image.open(os.path.join(SRC, fn)).convert('RGB')).astype(np.float64) / 255.0
        rgb = lin(im)
    if name in GREY: rgb = rgb.mean(axis=2, keepdims=True).repeat(3, axis=2)
    Y = rgb @ np.array([0.2126, 0.7152, 0.0722])
    h, w = Y.shape
    LAT, LON = grid(h, w)
    note = {}
    if name in BLACK_GAPS or OVR.get(name, {}).get('gaps'):
        rgb, frac = fill_black(rgb, Y); Y = rgb @ np.array([0.2126, 0.7152, 0.0722])
        note['gaps'] = f'{frac:.0%} of the map never seen ({"Voyager 2" if name in BLACK_GAPS else "no data in the mosaic"}): filled smoothly from the seen part (normalised convolution; the global mean where over 70% is unseen), feathered'
    # colour: the disc-weighted mean set to the measured colour where there is one
    if colour is not None and OVR.get(name, {}).get('false_colour'):
        Yw = np.array([0.2126, 0.7152, 0.0722]); t = hexrgb(colour); t = t / (t @ Yw)
        rgb = Y[..., None] * t
        note['colour'] = 'measured (Mallama et al. 2017, via bodies.js), given to every cell: the map is false colour, its hues dropped'
    elif colour is not None:
        # the measured colour t (luminance one) and the map's disc-weighted mean colour cbar
        Yw = np.array([0.2126, 0.7152, 0.0722])
        target = hexrgb(colour); target = target / (target @ Yw)
        lons_c = np.radians(np.arange(0, 360, 30))
        mean_rgb = np.array([np.mean([disc_mean(rgb[..., c], LAT, LON, l) for l in lons_c]) for c in range(3)])
        cbar = mean_rgb / (mean_rgb @ Yw)
        # a mission map's colour is stretched away from white: scale every cell's distance from white by one factor a
        # (least squares so the disc's mean lands on the measured colour), keeping each cell's hue; then a small gain per
        # channel takes up what the hues differ by, so the disc's mean is the measured colour exactly
        # (for the giants the stretch is not even: their zones are near white and their belts tan, so a cell's distance
        # from white goes as its distance to the power SAT_GAMMA, the faint tints fading faster than the strong)
        c = rgb / np.maximum(Y[..., None], 1e-6); wht = np.ones(3)
        gam = OVR.get(name, {}).get('sat_gamma', SAT_GAMMA.get(name, 1.0))   # an honest true-colour map: 1
        dn = np.linalg.norm(c - wht, axis=2, keepdims=True)
        d = (c - wht) * np.maximum(dn, 1e-9) ** (gam - 1)
        dbar = np.array([np.mean([disc_mean(Y * d[..., ch], LAT, LON, l) for l in lons_c]) for ch in range(3)]) / np.mean([disc_mean(Y, LAT, LON, l) for l in lons_c])
        a = float((target - wht) @ dbar / max(dbar @ dbar, 1e-9))
        c2 = np.clip(wht + a * d, 0, None)
        rgb = Y[..., None] * c2
        mean2 = np.array([np.mean([disc_mean(rgb[..., ch], LAT, LON, l) for l in lons_c]) for ch in range(3)])
        g = target / (mean2 / (mean2 @ Yw))
        rgb = rgb * g
        k = round(a, 3)
        note['colour'] = f'measured (Mallama et al. 2017, via bodies.js): the map\'s mean colour set to it, saturation from white x{k} (power {gam}), channel gains {np.round(g, 3).tolist()}'
        if name in GALILEAN: note['colour'] = note['colour'].replace('Mallama et al. 2017, via bodies.js', 'Cassini ISS full-disk photometry, Mayorga et al. 2020, carried to 623/551/460 nm')
        if name in VIMS: note['colour'] = note['colour'].replace('Mallama et al. 2017, via bodies.js', 'Cassini VIMS albedo spectrum at zero phase, Filacchione et al. 2022, through Mallama\'s three bands')
        if name == 'Titan': note['colour'] = note['colour'].replace('Mallama et al. 2017, via bodies.js', 'Karkoschka 1994 full-disk albedo spectrum through Mallama\'s three bands, 0xffefc3; a plain disc: the haze hides the surface in visible light')
    else:
        note['colour'] = 'unmeasured in bodies.js: grey (the map is grey)' if name in GREY else 'unmeasured in bodies.js: the map\'s own (T-III)'
    Y = rgb @ np.array([0.2126, 0.7152, 0.0722])
    lons = np.radians(np.arange(0, 360, 15))
    if name == 'Iapetus':
        # leading apex at 90 W (lon -90), trailing at 90 E: rho = a + b Y gives both faces their albedo
        yl, yt = disc_mean(Y, LAT, LON, np.radians(-90)), disc_mean(Y, LAT, LON, np.radians(90))
        b = (IAPETUS_TRAILING - p_target) / (yt - yl); a_ = p_target - b * yl
        scale = None
        rho = np.clip(a_ + b * Y, 0.02, None)[..., None] * np.where(Y[..., None] > 0, rgb / np.maximum(Y[..., None], 1e-9), 1)
        note['albedo'] = f'two faces: leading {p_target}, trailing {IAPETUS_TRAILING} (map faces: {yl:.3f}, {yt:.3f} before)'
    else:
        pm = np.mean([disc_mean(Y, LAT, LON, l) for l in lons])
        scale = p_target / pm
        rho = rgb * scale
        note['albedo'] = f'{p_target} (disc-weighted mean over every longitude)'
    g = EASE.get(name)
    if g:
        # a map whose light and dark stand further apart than the body's own (in V): each cell's luminance moved toward
        # the disc's mean by a power, ice (white and bright) left as it is, then the disc's mean set again
        Yw_ = np.array([0.2126, 0.7152, 0.0722]); Y0 = rho @ Yw_
        ice = np.clip((rho.min(axis=2) / np.maximum(rho.max(axis=2), 1e-9) - 0.75) / 0.15, 0, 1) * np.clip((Y0 / p_target - 1.3) / 0.4, 0, 1)
        Y1 = p_target * (np.maximum(Y0, 1e-6) / p_target) ** g
        Y1 = Y1 * (1 - ice) + Y0 * ice
        rho = rho * (Y1 / np.maximum(Y0, 1e-6))[..., None]
        rho = rho * (p_target / np.mean([disc_mean(rho @ Yw_, LAT, LON, l) for l in lons]))
        note['contrast'] = f"luminance eased toward the disc's mean by the power {g}, ice kept (T-II: so a face's light turns by no more than Mars' own +-0.06 mag, and dark to bright stand about 1 to 1.8 as they do in V)"
    cmax = OVR.get(name, {}).get('contrast_max')
    if cmax:
        Yr0 = rho @ np.array([0.2126, 0.7152, 0.0722]); top = float(np.percentile(Yr0, 99.9))
        if top > cmax * p_target:
            k = (cmax - 1) * p_target / (top - p_target)
            rho = np.clip(p_target + k * (rho - p_target), 0, None)
            note['contrast'] = f'eased x{k:.2f} toward the mean (a mosaic with its photographs\' shading baked in): the 99.9th percentile at {cmax} x the albedo'
    Yr = rho @ np.array([0.2126, 0.7152, 0.0722])
    faces = [disc_mean(Yr, LAT, LON, l) for l in lons]
    RHO_MAX = float(np.percentile(rho.max(axis=2), 99.9) * 1.02)
    out = (enc(rho / RHO_MAX) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(out).save(os.path.join(OUT, name.lower() + '.jpg'), quality=92)
    meta[name] = {'file': name.lower() + '.jpg', 'size': [w, h], 'source': (OVR[name].get('credit', 'USGS') + ': ' + os.path.basename(fn)) if name in OVR else 'NASA 3D Resources: ' + fn, 'RHO_MAX': round(RHO_MAX, 4),
                  'albedo_target': p_target, 'albedo_faces_min_max': [round(min(faces), 4), round(max(faces), 4)],
                  'rho_range_1_99': [round(float(np.percentile(Yr, 1)), 4), round(float(np.percentile(Yr, 99)), 4)], **note}
    # the quick look: the map's albedo beside the sphere, both at one exposure (albedo 1 = white)
    sph = sphere(rho, 40)
    ex = 0.9 / max(np.percentile(Yr, 99), 0.05)
    map_small = np.asarray(Image.fromarray(out).resize((440, 220), Image.LANCZOS)).astype(np.float64) / 255.0
    tile = np.zeros((220, 660, 3))
    tile[:, :440] = enc(lin(map_small) * RHO_MAX * ex)
    tile[:, 440:] = enc(sph * ex)
    tiles.append((name, f'p {p_target}  x{ex:.2f}', (tile * 255).astype(np.uint8)))
    print(f'{name:10s} {w}x{h}  RHO_MAX {RHO_MAX:.3f}  faces {min(faces):.3f}-{max(faces):.3f}  (target {p_target})  {note.get("gaps", "")}')

meta['_'] = {'law': 'L = E_sun * rho * PHI(alpha) * 2 mu0 / (mu0 + mu) / pi; rho = RHO_MAX * srgb_to_linear(texel); for a Lambert '
                    'shader the same map gives a disc 2/3 as bright (p = 2/3 rho), so scale by 3/2 there',
             'longitudes': 'column 0 taken as -180 (east longitude growing right); unchecked per body against a known feature',
             'credit': 'NASA 3D Resources (github.com/nasa/NASA-3D-Resources): NASA/JPL/USGS mission maps; albedo and colour from '
                       'NASA\'s fact sheets and Mallama, Krobusek and Pavlov (2017)'}
json.dump(meta, open(os.path.join(OUT, 'base.json'), 'w'), indent=1)

from PIL import ImageDraw
cols = 3; rows = (len(tiles) + cols - 1) // cols
sheet = Image.new('RGB', (cols * 670, rows * 240), (12, 12, 12)); d = ImageDraw.Draw(sheet)
for i, (name, lab, t) in enumerate(tiles):
    x, y = (i % cols) * 670, (i // cols) * 240
    sheet.paste(Image.fromarray(t), (x, y + 18)); d.text((x + 4, y + 3), f'{name}  {lab}', fill=(225, 225, 225))
sheet.save(os.path.join(OUT, 'sheet.jpg'), quality=86)
print('sheet', sheet.size)
