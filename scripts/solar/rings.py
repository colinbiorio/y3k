"""rings.py: Saturn's rings for the base layer: their structure, their particles' light, and the law that makes the whole
of Saturn (its globe and its rings) as bright as the magnitude law says, at every opening the Earth sees.

python -I scripts/solar/rings.py <PS1P01-KM010.TAB> <PIA06193 as SVS 30348 gives it (4104 x 2304 PNG)> <saturn-bands.py's out folder> src/game/solar

THE STRUCTURE: Voyager 2's photopolarimeter (PPS) watching the star delta Scorpii pass behind the rings on 26 August 1981
(0.264 micron), PDS Ring-Moon Systems Node, volume VG_2801, EASYDATA/KM010/PS1P01.TAB: the NORMAL optical depth every
10 km from 72,000 to 142,500 km. Samples below the noise (flagged 99: 156 of them, all in the B ring's core) are set to 5:
opaque. THE LIT FACE: Cassini's natural-colour portrait PIA06193 (6 October 2004; NASA/JPL/Space Science Institute),
through the true camera saturn-bands.py fitted on the globe (its z2004-camera.npz: JPL Horizons' geometry, the eye 15.02
degrees south of the ring plane, the Sun 23.74 south, phase 72.6): each pixel's ray meets the ring plane at a radius;
pixels where the planet stands in front, shows through from behind, or shades the rings are left out; medians in 20 km
bins (Orion's ring_colour.py, 1 December 2026). The two sources, 23 years apart, put the same edges at the same radii.

THE PARTICLES' w P (Orion's slab.py, 2 December 2026): for a classical slab lit and seen from one side
    I/F = w P(alpha) mu0 / (4 (mu + mu0)) (1 - exp(-tau (1/mu + 1/mu0)))
so the picture's light over that, with Voyager's tau blurred to the picture's ~50 km, is w P(72.6) by radius in the
picture's units. Below tau 0.03 it is not read (null); where the rings are thin (tau < 0.3) in the C ring and the Cassini
division the picture's own scattered light (the B ring's glow) is divided by a small depth and stands up in spikes: there
the region's median is used. RELATIVE to the B ring's median.

THE ABSOLUTE SCALE AT 72.6 DEGREES, from the globe in the same picture: saturn-bands.py read the globe's light there as
the band's brightness times Minnaert's mu0^k mu^(k-1) (k 1.10, the picture's gamma 0.90); the game's globe at that
geometry is its map times PHI(72.6) (globemaps.js: Saturn's globe held to Mallama and Hilton's Eq. 12) times its law.
Their ratio, over the visible lit disc, turns the picture's units into I/F, and so the B ring's w P(72.6) into a number.

THE LAW OF THE WHOLE (what this script fits): the rings' particles scatter as w P(alpha) = K(alpha) wP_rel(r), ONE
phase function for every radius (T-II), and K(alpha) is set so that Saturn's whole light, its globe (as slice 2 set it:
its map, its law, its PHI) dimmed where the rings stand in front of it and where their shadow falls, plus the rings'
own (their lit face, or the face the Sun is not on, by the same slab's diffuse transmission), dimmed where the globe
hides them and where its shadow falls, follows Mallama and Hilton's Eq. 10 (A. Mallama and J. L. Hilton, Astronomy and
Computing 25, 10, 2018, as the clockwork has it):
    V = 5 log10(r d) - 8.914 - 1.825 sin(beta) + 0.026 alpha - 0.378 sin(beta) exp(-2.25 alpha)
at the Earth's own geometries (asked of the clockwork, every ten days from 1996 to 2033: two closings and two
openings). Eq. 10 is given to alpha 6.5; past it K falls as a power law (pi - alpha)^n through K at 6.5 and the picture's
K at 72.6 (n is read, not chosen); the slab's single scattering is the whole of the model, so the B ring's multiple
scattering and the rings' "tilt effect" are carried by K, and where Eq. 10's dependence on the opening is not the
slab's, the residual is said (printed, and in ringmaps.js).

Out: src/game/solar/ringmaps.js (GENERATED): the strip (2048 texels from 72,000 to 142,500 km: w P relative, three
colours, and exp(-tau), each a byte), K(alpha) over PHI(alpha) (the GPU's multiplier on the globe's own factor), the fit's
residuals, the credits. Needs numpy and Pillow, and node on the path."""
import base64, json, math, os, subprocess, sys
import numpy as np
from PIL import Image

tab_path, png_path, bands_dir, out_dir = sys.argv[1:5]
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R0, R1, DR = 72000.0, 142500.0, 10.0
N_TEX, WPS = 2048, 2.0               # the strip: texels, and the scale its bytes of w P are read on (byte / 255 * WPS)
LUM = np.array([0.2126, 0.7152, 0.0722])
D2R = math.pi / 180


def node(js):
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)


SAT = node("const m = await import('./src/game/solar/globemaps.js'); const e = await import('./src/game/solar/ephemeris.js');"
           "console.log(JSON.stringify({ map: m.GLOBE_MAPS.saturn, step: m.GLOBE_PHI_STEP, radii: e.BODIES.saturn.radii }))")
A_KM, C_KM = SAT['radii'][0], SAT['radii'][2]
PHI_T, PHI_STEP = np.array(SAT['map']['phi']), SAT['step']
phi_of = lambda a: float(np.interp(a, np.arange(len(PHI_T)) * PHI_STEP, PHI_T))
assert SAT['map']['law'] == 'minnaert' and SAT['map']['k'] == 1, 'the globe\'s law is Minnaert\'s with k 1 (Lambert\'s, times 3/2)'

# ------------------------------------------------------------------------------------------------- 1. the optical depth
tab = np.loadtxt(tab_path, delimiter=',')
r10 = tab[:, 0]
tau = np.clip(np.where(tab[:, 3] > 90, 5.0, tab[:, 3]), 0, 5)
assert len(r10) == 7051 and r10[0] == R0 and r10[-1] == R1
print(f'Voyager: {len(r10)} samples, {int((tab[:, 3] > 90).sum())} opaque (set to 5)')

# ------------------------------------------------------------------------------------------------- 2. the lit face in PIA06193
cam = np.load(os.path.join(bands_dir, 'z2004-camera.npz'))
XC, YC, F, Q, BO, BS, PHI, DKM, TH, g = [float(cam[k]) for k in ('XC', 'YC', 'F', 'Q', 'BO', 'BS', 'PHI', 'DKM', 'TH', 'gamma')]
im8 = np.asarray(Image.open(png_path).convert('RGB'))
H, W, _ = im8.shape
ex_img = np.array([math.cos(TH), math.sin(TH)]); up_img = np.array([math.sin(TH), -math.cos(TH)])
vo = np.array([0.0, -math.cos(BO), math.sin(BO)]); e_up = np.array([0.0, math.sin(BO), math.cos(BO)]); e_x = np.array([1.0, 0, 0])
CAM = DKM * vo
vs = np.array([math.sin(PHI) * math.cos(BS), -math.cos(PHI) * math.cos(BS), math.sin(BS)])
SQ = np.array([1 / A_KM, 1 / A_KM, 1 / (Q * A_KM)])


def hits_planet(origin, dirs):
    o = origin * SQ; ds = dirs * SQ
    a = (ds * ds).sum(1); b = 2 * (o * ds).sum(1); c = (o * o).sum(1) - 1
    disc = b * b - 4 * a * c; ok = disc > 0
    return ok, np.where(ok, (-b - np.sqrt(np.where(ok, disc, 0))) / (2 * a), np.inf)


lut = np.arange(256) / 255.0
lut = np.where(lut <= 0.04045, lut / 12.92, ((lut + 0.055) / 1.055) ** 2.4) ** g     # the picture's linear light, to its gamma
edges = np.arange(R0, R1 + 0.5, 20.0); mids = (edges[:-1] + edges[1:]) / 2
keep_bin, keep_rgb = [], []
for y0 in range(0, H, 256):                                    # in bands of rows, so that the Mac's memory is spared
    ys, xs = np.mgrid[y0:min(H, y0 + 256), 0:W]; xs = xs.ravel().astype(float); ys = ys.ravel().astype(float)
    du = (xs - XC) * ex_img[0] + (ys - YC) * ex_img[1]; dw = (xs - XC) * up_img[0] + (ys - YC) * up_img[1]
    d = -vo[None, :] + (du / F)[:, None] * e_x + (dw / F)[:, None] * e_up
    d /= np.linalg.norm(d, axis=1)[:, None]
    t = -CAM[2] / d[:, 2]
    P = CAM[None, :] + t[:, None] * d
    r = np.hypot(P[:, 0], P[:, 1])
    idx = np.flatnonzero((t > 0) & (r > R0) & (r < R1))
    if not len(idx): continue
    okp, tp = hits_planet(np.repeat(CAM[None, :], len(idx), 0), d[idx])
    oks, ts = hits_planet(P[idx], np.repeat(vs[None, :], len(idx), 0))
    k = idx[~(okp & (tp < t[idx])) & ~(okp & (tp > t[idx])) & ~(oks & (ts > 1e-6))]      # the planet in front, behind, or its shadow
    rows, cols = (ys[k] - y0).astype(int) + y0, xs[k].astype(int)
    keep_bin.append(np.digitize(r[k], edges) - 1); keep_rgb.append(lut[im8[rows, cols]].astype(np.float32))
bi = np.concatenate(keep_bin); rgb = np.concatenate(keep_rgb)
prof = np.full((len(mids), 3), np.nan)
order = np.argsort(bi, kind='stable'); cut = np.flatnonzero(np.diff(bi[order])) + 1
for grp in np.split(order, cut):
    if len(grp) >= 8: prof[bi[grp[0]]] = np.median(rgb[grp], 0)
print(f'PIA06193: {len(bi)} ring pixels kept; the eye {math.degrees(BO):.2f}, the Sun {math.degrees(BS):.2f} from the ring plane, phase {math.degrees(math.acos(vo @ vs)):.2f}')
MU, MU0, ALPHA_PIC = abs(math.sin(BO)), abs(math.sin(BS)), math.degrees(math.acos(vo @ vs))
lit = np.stack([np.interp(r10, mids, prof[:, c], left=np.nan, right=np.nan) for c in range(3)], 1)
lit[~np.isfinite(lit).all(1)] = np.nan
Y = lit @ LUM

# ------------------------------------------------------------------------------------------------- 3. the slab: w P by radius
depth = np.convolve(1 - np.exp(-tau * (1 / MU + 1 / MU0)), np.ones(5) / 5, mode='same')       # Voyager's 10 km blurred to the picture's ~50
geo = 4 * (MU + MU0) / MU0
ok = (tau >= 0.03) & np.isfinite(Y)
wP_pic = np.where(ok, Y * geo / np.maximum(depth, 1e-6), np.nan)
inB = (r10 >= 92500) & (r10 <= 117000) & ok
B_MED = float(np.nanmedian(wP_pic[inB]))
wP = wP_pic / B_MED
REGIONS = {'C ring': (74658, 91975), 'Cassini division': (117507, 122340)}
for name, (a, b) in REGIONS.items():
    m = (r10 >= a) & (r10 < b)
    med = float(np.nanmedian(wP[m & ok & (tau < 0.3)]))
    wP[m & (tau < 0.3) & np.isfinite(wP)] = med
    print(f'{name}: where thin (tau < 0.3), the region\'s median w P {med:.3f}')
# the colour: each channel over the luminance, smoothed over 200 km
def nansmooth(x, n):
    v = np.where(np.isfinite(x), x, 0.0); w = np.isfinite(x).astype(float); k = np.ones(n)
    return np.convolve(v, k, 'same') / np.maximum(np.convolve(w, k, 'same'), 1e-9)
sm = np.stack([nansmooth(lit[:, c], 20) for c in range(3)], 1)
ratio = sm / np.maximum(sm @ LUM, 1e-12)[:, None]
# where w P was not read (tau < 0.03: no light to read it by) it is carried from the nearest that was, so that the strip's
# smaller levels average something real; it lights almost nothing there
good = np.flatnonzero(np.isfinite(wP))
near = good[np.clip(np.searchsorted(good, np.arange(len(wP))), 0, len(good) - 1)]
wP_f = np.where(np.isfinite(wP), wP, wP[near])
for name, (a, b) in {'C ring': (75000, 91500), 'B ring': (92500, 117000), 'Cassini division': (118000, 122000), 'A ring': (122500, 136400)}.items():
    m = (r10 >= a) & (r10 <= b)
    print(f'  {name:17s} tau {np.median(tau[m]):.2f}  w P relative {np.nanmedian(wP[m]):.3f}  colour R:G:B {np.round(np.nanmedian(ratio[m], 0) / np.nanmedian(ratio[m], 0).max(), 3)}')

# ------------------------------------------------------------------------------------------------- 4. the absolute scale at 72.6
z = np.load(os.path.join(bands_dir, 'z2004.npz'))
zl, zp, zk = z['lat'], z['rgb'] @ LUM, float(z['k'])
mapim = np.asarray(Image.open(os.path.join(out_dir, 'maps', 'saturn.jpg')).convert('RGB')).astype(float) / 255
mapl = (np.where(mapim <= 0.04045, mapim / 12.92, ((mapim + 0.055) / 1.055) ** 2.4) * SAT['map']['RHO_MAX']).mean(1) @ LUM
map_lat = 90 - (np.arange(mapl.size) + 0.5) * 180 / mapl.size
rho_of = lambda lat: np.interp(lat, map_lat[::-1], mapl[::-1])


def surface(step=0.25):
    """the ellipsoid in cells: each place (equatorial radii), its outward normal, its area (equatorial radii squared), its planetocentric latitude"""
    la = (-90 + (np.arange(int(180 / step)) + 0.5) * step) * D2R; lo = (-180 + (np.arange(int(360 / step)) + 0.5) * step) * D2R
    LA, LO = np.meshgrid(la, lo, indexing='ij'); LA, LO = LA.ravel(), LO.ravel()
    d = np.stack([np.cos(LA) * np.cos(LO), np.cos(LA) * np.sin(LO), np.sin(LA)], 1)
    q = C_KM / A_KM
    rr = 1 / np.sqrt(d[:, 0] ** 2 + d[:, 1] ** 2 + (d[:, 2] / q) ** 2)
    P = d * rr[:, None]
    gv = np.stack([P[:, 0], P[:, 1], P[:, 2] / (q * q)], 1); n = gv / np.linalg.norm(gv, axis=1)[:, None]
    dA = rr * rr * np.cos(LA) * (step * D2R) ** 2 / (n * d).sum(1)
    return P, n, dA, np.degrees(LA)


sP, sN, sA, sLat = surface(0.25)
mu_p, mu0_p = sN @ vo, sN @ vs
seen = (mu_p > 0) & (mu0_p > 0) & np.isfinite(np.interp(sLat, zl, zp, left=np.nan, right=np.nan)) & (z['count'][np.clip(np.digitize(sLat, np.arange(-90, 90.001, 0.25)) - 1, 0, 719)] >= 12)
game = (rho_of(sLat) * phi_of(ALPHA_PIC) * 1.5 * mu0_p * mu_p * sA)[seen].sum()
pict = (np.interp(sLat, zl, zp) * mu0_p ** zk * mu_p ** (zk - 1) * mu_p * sA)[seen].sum()
TO_IF = game / pict                        # the picture's units (light to its gamma) to I/F
K_PIC = TO_IF * B_MED                      # the B ring's median w P(72.6), absolute
# how much the two laws' difference (k 1 against 1.10) moves it: the same ratio over the disc's middle and over its edge
mid_ = seen & (mu_p > 0.6) & (mu0_p > 0.6); edge_ = seen & ((mu_p < 0.4) | (mu0_p < 0.4))
ratio_at = lambda m: (rho_of(sLat) * phi_of(ALPHA_PIC) * 1.5 * mu0_p * mu_p * sA)[m].sum() / (np.interp(sLat, zl, zp) * mu0_p ** zk * mu_p ** (zk - 1) * mu_p * sA)[m].sum()
print(f'the absolute scale from the globe in the same picture: I/F = {TO_IF:.4f} x the picture\'s light (the disc\'s middle {ratio_at(mid_):.4f}, its edge {ratio_at(edge_):.4f}); '
      f'the B ring\'s w P({ALPHA_PIC:.1f}) {K_PIC:.4f}, its I/F there {K_PIC * MU0 / (4 * (MU + MU0)):.4f}')

# ------------------------------------------------------------------------------------------------- 5. the strip
lo_e = R0 + np.arange(N_TEX) * (R1 - R0) / N_TEX; hi_e = lo_e + (R1 - R0) / N_TEX
Tn = np.exp(-tau)
strip = np.zeros((N_TEX, 4))
for i in range(N_TEX):
    # each 10 km sample stands for [r - 5, r + 5]; its share of the texel by overlap
    w = np.clip(np.minimum(hi_e[i], r10 + 5) - np.maximum(lo_e[i], r10 - 5), 0, None); s = w.sum()
    strip[i, :3] = (w[:, None] * (wP_f[:, None] * ratio)).sum(0) / s
    strip[i, 3] = (w * Tn).sum() / s
by = np.zeros((N_TEX, 4), np.uint8)
by[:, :3] = np.round(np.clip(strip[:, :3] / WPS, 0, 1) * 255); by[:, 3] = np.round(np.clip(strip[:, 3], 0, 1) * 255)
clipped = int((strip[:, :3] > WPS).any(1).sum())
print(f'the strip: {N_TEX} texels of {(R1 - R0) / N_TEX:.2f} km; {clipped} texels with w P over {WPS} held there')
st_wp = by[:, :3].astype(float) / 255 * WPS; st_T = by[:, 3].astype(float) / 255
st_r = (lo_e + hi_e) / 2


def at_r(r_km):
    """the strip as the GPU reads it at its finest level (between texel centres; outside it, no ring)"""
    x = (np.asarray(r_km) - R0) / (R1 - R0) * N_TEX - 0.5
    i0 = np.clip(np.floor(x).astype(int), 0, N_TEX - 1); i1 = np.clip(i0 + 1, 0, N_TEX - 1); f = np.clip(x - np.floor(x), 0, 1)[..., None]
    v = np.concatenate([st_wp, st_T[:, None]], 1)
    out = v[i0] * (1 - f) + v[i1] * f
    outside = (np.asarray(r_km) < R0) | (np.asarray(r_km) > R1)
    out[outside] = [0, 0, 0, 1]
    return out


# ------------------------------------------------------------------------------------------------- 6. the whole light, and the fit
sP, sN, sA, sLat = surface(0.5)                   # the globe in half-degree cells, for the fit
RING = st_r / A_KM, (R1 - R0) / N_TEX / A_KM     # the plane's radii (equatorial radii) at the texel centres, and their width
PH = np.arange(1.0, 360, 2.0) * D2R
RR, PP = np.meshgrid(RING[0], PH, indexing='ij'); RR, PP = RR.ravel(), PP.ravel()
ringP = np.stack([RR * np.cos(PP), RR * np.sin(PP), np.zeros_like(RR)], 1); ringA = RR * RING[1] * 2 * D2R
ringV = at_r(RR * A_KM); ringWP = ringV[:, :3] @ LUM; ringT = ringV[:, 3]
QS = np.array([1.0, 1.0, A_KM / C_KM])


def blocked(P, u):
    """does the line from each place P (equatorial radii) toward u meet the globe beyond it?"""
    o = P * QS; d = u * QS
    a = d @ d; b = o @ d; c = (o * o).sum(1) - 1
    return (b < 0) & (b * b - a * c > 0)


def through(P, u):
    """what the rings let through along the line from each place P toward u (a unit vector): exp(-tau / |u_z|), or 1"""
    out = np.ones(len(P))
    m = P[:, 2] * u[2] < 0
    if abs(u[2]) < 1e-9 or not m.any(): return out
    s = -P[m, 2] / u[2]
    rr = np.hypot(P[m, 0] + s * u[0], P[m, 1] + s * u[1]) * A_KM
    T = at_r(rr)[:, 3]
    out[m] = np.where(T > 0, T ** (1 / abs(u[2])), 0.0)
    return out


def light(v, s, rings=True):
    """Saturn's light toward the eye along v with the Sun along s (unit vectors, body axes), in units of E / pi times the
    equatorial radius squared: the globe's (PHI = 1), and the rings' for K = 1; and the globe alone, no rings"""
    mu, mu0 = sN @ v, sN @ s
    lit = (mu > 0) & (mu0 > 0)
    base = np.where(lit, rho_of(sLat) * 1.5 * mu0 * mu * sA, 0.0)
    if not rings: return base.sum(), 0.0
    g = base * through(sP, s) * through(sP, v)
    mr, m0 = abs(v[2]), abs(s[2])
    if mr < 1e-7: return g.sum(), 0.0
    if v[2] * s[2] > 0: f = mr * m0 / (4 * (mr + m0)) * (1 - np.where(ringT > 0, ringT ** (1 / mr + 1 / m0), 0.0))
    elif abs(mr - m0) > 1e-6: f = mr * m0 / (4 * (mr - m0)) * (np.where(ringT > 0, ringT ** (1 / mr), 0) - np.where(ringT > 0, ringT ** (1 / m0), 0))
    else: tt = -np.log(np.maximum(ringT, 1e-30)); f = mr * tt / (4 * m0) * np.exp(-tt / m0)
    vis = ~blocked(ringP, v) & ~blocked(ringP, s)
    return g.sum(), (ringWP * f * ringA * vis).sum()


def geometry(B, Bs, a):
    """the eye over longitude 0 at planetocentric latitude B, the Sun at Bs, a degrees apart"""
    b, bs = B * D2R, Bs * D2R
    cd = np.clip((math.cos(a * D2R) - math.sin(b) * math.sin(bs)) / max(math.cos(b) * math.cos(bs), 1e-12), -1, 1)
    dl = math.acos(cd)
    return np.array([math.cos(b), 0, math.sin(b)]), np.array([math.cos(bs) * math.cos(dl), math.cos(bs) * math.sin(dl), math.sin(bs)])


def eq10(B, Bs, a):
    beta = math.sqrt(B * Bs) if B * Bs > 0 else 0.0
    sb = math.sin(min(beta, 27) * D2R)
    return -8.914 - 1.825 * sb + 0.026 * a - 0.378 * sb * math.exp(-2.25 * a)


def vglobe(a):
    return -8.95 + a * (-3.7e-4 + a * 6.16e-4) if a <= 6 else -8.94 + a * (2.446e-4 + a * (2.672e-4 + a * (-1.505e-6 + a * 4.767e-9)))


G0 = {}
def g0(a):
    """the globe alone from over its equator at phase a: what PHI holds to the globe's equations"""
    k = round(a, 3)
    if k not in G0: G0[k] = light(*geometry(0, 0, a), rings=False)[0]
    return G0[k]


# the Earth's own geometries, from the clockwork: every ten days through two closings and two openings
geo_js = ("const E = await import('./src/game/solar/ephemeris.js'); const out = [];"
          "for (let t = Date.UTC(1996, 0, 1); t < Date.UTC(2033, 0, 1); t += 10 * 86400e3) {"
          " const s = E.sky(0, 0, t, {}, { ids: ['saturn'], refraction: false }).saturn, r = Math.hypot(...E.position('saturn', t - 1000 * s.lightTime)) / E.AU, d = s.distance / E.AU;"
          " out.push([t, s.subLat, s.sunLat, s.phaseAngle, s.magnitude - 5 * Math.log10(r * d)]); }"
          "console.log(JSON.stringify(out));")
EARTH = node(geo_js)
rows = []
for t, B, Bs, a, vm in EARTH:
    assert abs(vm - eq10(B, Bs, a)) < 1e-9, 'the clockwork\'s Saturn is Eq. 10 as typed here'
    v, s = geometry(B, Bs, a)
    gl, rg = light(v, s)
    target = 10 ** (-0.4 * (eq10(B, Bs, a) - vglobe(a))) * g0(a)        # Eq. 10's light, in the model's units
    rows.append((t, B, Bs, a, gl, rg, target, g0(a)))
rows = np.array(rows)
beta = np.where(rows[:, 1] * rows[:, 2] > 0, np.sqrt(np.abs(rows[:, 1] * rows[:, 2])), 0)
# K over PHI at each geometry, exactly; and a smooth law through them, weighted by how much the rings show
kap_i = (rows[:, 6] - rows[:, 4]) / np.maximum(rows[:, 5], 1e-12)
open_ = beta > 3
# THE TILT: the rings brighten as they open more than a single-scattering slab says (their multiple scattering and their
# crowded particles' shadows: the "tilt effect"); K may grow as sqrt(mu mu0) to a power t, read from the fit (0: none)
TILT = (0.02, 0.6, 0.3)
TILTS = [float(x) for x in os.environ.get('RING_TILTS', '0,0.1,0.2,0.3,0.4,0.5,0.6').split(',')]
print(f'Earth geometries: {len(rows)} (phase {rows[:, 3].min():.2f} to {rows[:, 3].max():.2f}); with the rings open past 3 degrees, {open_.sum()}')
# K(alpha) = K0 (1 + A exp(-alpha / w)) (1 - b alpha): the opposition surge and a slope, fitted in magnitudes over the open ones
from itertools import product
best = None
MU_E = np.sqrt(np.abs(np.sin(rows[:, 1] * D2R) * np.sin(rows[:, 2] * D2R)))
tilt_of = lambda mu_e, t: (np.clip(mu_e, TILT[0], TILT[1]) / TILT[2]) ** t
inv_phi = np.array([1 / phi_of(a) for a in rows[:, 3]])
for A_, w_, b_, t_ in product(np.arange(0.0, 1.21, 0.05), [0.2, 0.3, 0.4, 0.45, 0.5, 0.6, 0.8, 1.0], np.arange(0.0, 0.081, 0.004), TILTS):
    shape = (1 + A_ * np.exp(-rows[:, 3] / w_)) * (1 - b_ * rows[:, 3]) * inv_phi * tilt_of(MU_E, t_)
    m = open_
    # for this shape, the best K0 by least squares in flux, then the residual in magnitudes
    K0 = ((rows[m, 6] - rows[m, 4]) * rows[m, 5] * shape[m]).sum() / ((rows[m, 5] * shape[m]) ** 2).sum()
    res = -2.5 * np.log10((rows[:, 4] + K0 * shape * rows[:, 5]) / rows[:, 6])
    score = np.sqrt(np.mean(res[m] ** 2))
    if best is None or score < best[0]: best = (score, K0, A_, w_, b_, t_, res)
score, K0, A_S, W_S, B_S, T_S, res = best
Kfit = lambda a: K0 * (1 + A_S * np.exp(-a / W_S)) * (1 - B_S * a)
print(f'K(alpha) = {K0:.4f} (1 + {A_S:.2f} exp(-alpha / {W_S})) (1 - {B_S:.3f} alpha), times (sqrt(mu mu0) / {TILT[2]})^{T_S:.2f}: rms {score:.4f} mag over the open; '
      f'K(0) {Kfit(0):.3f}, K(6.5) {Kfit(6.5):.3f}')
for lo_b, hi_b in [(0, 1), (1, 3), (3, 6), (6, 10), (10, 15), (15, 20), (20, 24), (24, 28)]:
    m = (beta >= lo_b) & (beta < hi_b)
    if m.any(): print(f'  beta {lo_b:2d}-{hi_b:2d}: n {m.sum():3d}  the model from Eq. 10 {res[m].mean():+.4f} mag (from {res[m].min():+.4f} to {res[m].max():+.4f})')
unlit = rows[:, 1] * rows[:, 2] < 0
if unlit.any(): print(f'  the Earth on the face the Sun is not on: n {unlit.sum()}, from Eq. 10 (its beta 0) {res[unlit].min():+.4f} to {res[unlit].max():+.4f}')

# ------------------------------------------------------------------------------------------------- 7. past 6.5 degrees
A_END = 6.5
TILT_PIC = float(tilt_of(math.sqrt(MU * MU0), T_S))      # the picture's own opening, under the same tilt
N_POW = math.log(K_PIC / TILT_PIC / Kfit(A_END)) / math.log((180 - ALPHA_PIC) / (180 - A_END))
print(f'past {A_END} degrees: K falls as (pi - alpha)^n through K({A_END}) {Kfit(A_END):.3f} and the picture\'s K({ALPHA_PIC:.1f}) {K_PIC:.3f}: n = {N_POW:.2f}')
def K_of(a):
    return Kfit(a) if a <= A_END else Kfit(A_END) * ((180 - a) / (180 - A_END)) ** N_POW
NEAR_STEP, NEAR_N, FAR_STEP = 0.25, 33, 2           # the table: every quarter degree to 8, then every two to 180
near_t = [round(K_of(i * NEAR_STEP) / phi_of(i * NEAR_STEP), 5) for i in range(NEAR_N)]
far_t = [round(K_of(i * FAR_STEP) / phi_of(i * FAR_STEP), 5) for i in range(91)]

# ------------------------------------------------------------------------------------------------- 8. out
check = {
    'rms': round(float(score), 4),
    'byBeta': [[lo_b, hi_b, round(float(res[(beta >= lo_b) & (beta < hi_b)].mean()), 4), round(float(res[(beta >= lo_b) & (beta < hi_b)].min()), 4), round(float(res[(beta >= lo_b) & (beta < hi_b)].max()), 4)]
               for lo_b, hi_b in [(0, 1), (1, 3), (3, 6), (6, 10), (10, 15), (15, 20), (20, 24), (24, 28)] if ((beta >= lo_b) & (beta < hi_b)).any()],
    'n': int(len(rows)),
}
RM = {
    'inner': R0, 'outer': R1, 'texels': N_TEX, 'wpScale': WPS, 'a': A_KM,
    'strip': base64.b64encode(by.tobytes()).decode('ascii'),
    'kappa': {'near': near_t, 'nearStep': NEAR_STEP, 'far': far_t, 'farStep': FAR_STEP},
    'K': {'K0': round(float(K0), 5), 'surge': round(float(A_S), 3), 'width': W_S, 'slope': round(float(B_S), 4), 'tilt': round(float(T_S), 2), 'tiltRange': list(TILT), 'end': A_END, 'n': round(N_POW, 3), 'picture': round(K_PIC, 4), 'alphaPicture': round(ALPHA_PIC, 2)},
    'fit': check,
    'credit': 'NASA/JPL: Voyager 2 PPS, the occultation of delta Scorpii, 26 August 1981 (PDS Ring-Moon Systems Node, volume VG_2801, EASYDATA/KM010/PS1P01.TAB); NASA/JPL/Space Science Institute: Cassini\'s natural-colour portrait PIA06193 (6 October 2004)',
    'note': ('one cut through the rings at one longitude: no spokes, no wakes, no A ring asymmetry; the D, E and G rings are not drawn; '
             'w P read from the lit face at one geometry (phase 72.6) by a single-scattering slab, one phase function for every radius (T-II); '
             'its absolute scale and its fall with phase set by Saturn\'s whole light (Mallama and Hilton\'s Eq. 10) to 6.5 degrees, '
             'and past it by a power law through the picture\'s own scale at 72.6 (T-II); no light scattered between the rings and the globe'),
}
js = ('// ringmaps.js: SATURN\'S RINGS, AS NUMBERS. GENERATED by scripts/solar/rings.py: do not edit; make it again.\n'
      '// strip: base64 of 2048 x 4 bytes, texel i the radii from inner + i (outer - inner) / 2048 km: w P relative to the B ring\'s median in\n'
      '// red, green and blue (byte / 255 * wpScale), and exp(-tau) (byte / 255), tau the NORMAL optical depth. kappa: K(alpha) over the\n'
      '// globe\'s PHI(alpha), every nearStep degrees to 8 and every farStep to 180: the rings\' factor on the globe\'s own (globes.js).\n'
      '// SOLAR.md "The solar system\'s base layer, its third slice" says what is measured and what is chosen.\n'
      'export const RING_MAPS = ' + json.dumps(RM, indent=1) + ';\n')
with open(os.path.join(out_dir, 'ringmaps.js'), 'w') as f: f.write(js)
print(f'wrote {os.path.join(out_dir, "ringmaps.js")} ({len(js)} bytes)')
