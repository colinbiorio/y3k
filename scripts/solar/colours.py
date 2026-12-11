"""colours.py: the moons' and the dwarfs' colours that bodies.mjs carries, worked out from what was measured (Orion,
2 Dec 2026). No downloads, no packages: the numbers are copied below from the papers named beside them.

python3 -I scripts/solar/colours.py

The colour convention is bodies.mjs's: geometric albedos in A. Mallama, B. Krobusek and H. Pavlov's three bands (Icarus
282, 19, 2017, table 7): Sloan r' (623 nm) as red, Johnson V (551 nm) as green, the mean of Johnson B (445 nm) and
Sloan g' (477 nm), about 460 nm, as blue. Two kinds of measurement are carried to those bands the ways the earlier
moons' were:

  - a SPECTRUM (albedo every 50 nm or so) goes through Gaussian bands at the three centres, 137, 88 and 94 nm wide, as
    Titan's (E. Karkoschka's spectrum) did; between its points the spectrum is taken straight in the logarithm.
  - PHOTOMETRY in B, V and R goes to 623, 551 and 460 nm in the logarithm of the albedo, as Jupiter's four moons' (from
    Cassini's VIO, GRN and RED filters) did. Its reflectance in a band is the colour index less the Sun's:
    albedo(B) / albedo(V) = 10^(-0.4 ((B-V) - (B-V)sun)), albedo(R) / albedo(V) = 10^(0.4 ((V-R) - (V-R)sun)),
    with the Sun's colours from I. Ramirez et al., ApJ 752, 5 (2012; their model-free line-depth result):
    (B-V)sun = 0.653 +- 0.003, (V-R)sun = 0.356 +- 0.003; the bands' centres, Johnson B 445, V 551, Cousins R 658 nm.

It prints each body's three band albedos relative to green and its colour as bodies.mjs writes it (the largest channel
one, sRGB-encoded).
"""
import math

BANDS = [(623.0, 137.0), (551.0, 88.0), (460.0, 94.0)]   # red, green, blue: centre and full width at half maximum, nm

# ---- SPECTRA. Saturn's five mid-sized moons: Cassini VIMS, G. Filacchione et al., "Saturn's icy satellites investigated
# by Cassini-VIMS. V. Spectrophotometry", Icarus 375, 114803 (2022; arXiv 2111.15541), tables 2-6: each satellite's
# equigonal albedo a0 at zero phase (the opposition surge left out), fitted to every pixel VIMS saw of it, by wavelength.
# The visible rows (nm: a0); each a0 is uncertain by 3-8% (their +-), the colours less (an error common to all bands
# cancels), but the rows wiggle by about 3% from one to the next, which no colour should be read into.
VIMS = {
    'mimas':     [(350, 0.534362), (402, 0.632356), (453, 0.659615), (506, 0.658717), (549, 0.649537), (599, 0.634896), (651, 0.658532), (702, 0.636657), (753, 0.630439), (797, 0.625471)],
    'enceladus': [(350, 0.878931), (402, 0.868410), (453, 0.899159), (506, 0.909894), (549, 0.887595), (599, 0.886070), (651, 0.875807), (702, 0.847247), (753, 0.842410), (797, 0.827022)],
    'tethys':    [(350, 0.696788), (402, 0.690351), (453, 0.747063), (506, 0.735376), (549, 0.736281), (599, 0.766672), (651, 0.751931), (702, 0.715489), (753, 0.712496), (797, 0.704906)],
    'dione':     [(350, 0.569054), (402, 0.600564), (453, 0.637653), (506, 0.650044), (549, 0.649476), (599, 0.641847), (651, 0.645660), (702, 0.618009), (753, 0.616170), (797, 0.610286)],
    'rhea':      [(350, 0.512044), (402, 0.540246), (453, 0.598151), (506, 0.594842), (549, 0.596226), (599, 0.610461), (651, 0.606040), (702, 0.611581), (753, 0.594847), (797, 0.594794)],
}

# ---- PHOTOMETRY: B-V and V-R, with their uncertainties.
SUN = {'B-V': 0.653, 'V-R': 0.356}
CENTRE = {'B': 445.0, 'V': 551.0, 'R': 658.0}
PHOT = {
    # A. Alvarez-Candal et al., "The dwarf planet Makemake as seen by X-Shooter", MNRAS (2020), doi 10.1093/mnras/staa2329
    # (arXiv 2008.01472), section 3.1: the spectra of Makemake and Eris through the B, V and R curves, made standard with
    # Ramirez's solar colours (the same as here). They agree with the MBOSS averages (O. Hainaut et al., A&A 546, A115,
    # 2012) they quote: Makemake 0.84 +- 0.02 and 0.48 +- 0.02, Eris 0.78 +- 0.03 and 0.39 +- 0.05.
    'makemake': {'B-V': (0.868, 0.004), 'V-R': (0.449, 0.003)},
    'eris':     {'B-V': (0.782, 0.003), 'V-R': (0.393, 0.003)},
    # D. L. Rabinowitz et al., ApJ 639, 1238 (2006; arXiv astro-ph/0509401), table 3: three nights at SMARTS, each
    # measurement with the rotation's light curve taken out, the weighted average
    'haumea':   {'B-V': (0.626, 0.025), 'V-R': (0.343, 0.020)},
}

# ---- FILTERS. Jupiter's four great moons (1 Dec 2026, carried here 2 Dec): Cassini ISS full-disc photometry, L. C.
# Mayorga et al., AJ 160, 238 (2020; arXiv 2009.05467), table 5's geometric albedos f(0) in the VIO, GRN and RED filters
# at their effective 420, 568 and 647 nm (table 2), to 623, 551 and 460 nm in the logarithm of the albedo
MAYORGA_NM = (420.0, 568.0, 647.0)
MAYORGA = {
    'io':       (0.341370, 0.621452, 0.670283),
    'europa':   (0.553986, 0.660793, 0.671382),
    'ganymede': (0.369516, 0.428328, 0.433450),
    'callisto': (0.149008, 0.182535, 0.182846),
}

# Phobos (10 Dec 2026): Mars Express HRSC, S. Fornasier, A. Wargnier, P. H. Hasselmann et al., "Phobos photometric
# properties from Mars Express HRSC observations" (arXiv 2403.12156, 2024), table 3: the geometric albedos of the Hapke
# (2012) fit to the disc-resolved photometry, in the BL, GR and RE filters at their central 444, 538 and 748 nm (table 2;
# the IR, 956 nm, 0.0770, is not needed). The table gives no uncertainty on them; the single-scattering albedos under them
# are good to 1.5-2%. Deimos is owed: Wargnier et al.'s HRSC paper on it (arXiv 2509.12804, 2025) gives no albedo by
# filter, only that it is "slightly brighter than Phobos" in the blue and green.
HRSC_NM = (444.0, 538.0, 748.0)
HRSC = {
    'phobos': (0.0611, 0.0683, 0.0702),
}


def loglin(points, x):
    """the spectrum between its points, straight in the logarithm of the albedo; held flat beyond its ends"""
    if x <= points[0][0]: return points[0][1]
    if x >= points[-1][0]: return points[-1][1]
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        if x0 <= x <= x1:
            t = (x - x0) / (x1 - x0)
            return math.exp(math.log(y0) * (1 - t) + math.log(y1) * t)


def through_bands(points):
    out = []
    for c, fwhm in BANDS:
        s = fwhm / (2 * math.sqrt(2 * math.log(2)))
        num = den = 0.0
        for i in range(3001):                       # every 0.2 nm from 250 to 850
            x = 250 + 0.2 * i
            w = math.exp(-0.5 * ((x - c) / s) ** 2)
            num += w * loglin(points, x); den += w
        out.append(num / den)
    return out


def from_photometry(p):
    b = 10 ** (-0.4 * (p['B-V'][0] - SUN['B-V']))
    r = 10 ** (0.4 * (p['V-R'][0] - SUN['V-R']))
    pts = [(CENTRE['B'], b), (CENTRE['V'], 1.0), (CENTRE['R'], r)]
    # to 623, 551 and 460 nm in the logarithm of the albedo (the points' own line, carried a little past B to 460)
    def at(x):
        (x0, y0), (x1, y1) = (pts[0], pts[1]) if x <= CENTRE['V'] else (pts[1], pts[2])
        t = (x - x0) / (x1 - x0)
        return math.exp(math.log(y0) * (1 - t) + math.log(y1) * t)
    return [at(623.0), at(551.0), at(460.0)]


def from_filters(nm, a):
    """three filters' albedos to 623, 551 and 460 nm in the logarithm of the albedo, between the two filters round each
    (straight on past the ends)"""
    def at(x):
        i, j = (0, 1) if x <= nm[1] else (1, 2)
        t = (x - nm[i]) / (nm[j] - nm[i])
        return math.exp(math.log(a[i]) * (1 - t) + math.log(a[j]) * t)
    return [at(623.0), at(551.0), at(460.0)]


def srgb(x):
    return round(255 * (12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055))


def colour(b):
    m = max(b)
    return '0x' + ''.join(f'{srgb(x / m):02x}' for x in b)


if __name__ == '__main__':
    print(f"{'body':10} {'red':>7} {'green':>7} {'blue':>7}   r/g    b/g   colour")
    rows = ([(k, from_filters(MAYORGA_NM, v)) for k, v in MAYORGA.items()] + [(k, from_filters(HRSC_NM, v)) for k, v in HRSC.items()] + [(k, through_bands(v)) for k, v in VIMS.items()]
            + [(k, from_photometry(v)) for k, v in PHOT.items()])
    for k, b in rows:
        print(f'{k:10} {b[0]:7.5f} {b[1]:7.5f} {b[2]:7.5f}  {b[0] / b[1]:.3f}  {b[2] / b[1]:.3f}  {colour(b)}')
