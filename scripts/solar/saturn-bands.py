"""saturn-bands.py: Saturn's face for the base layer, its bands read from Cassini's own natural-colour portraits.

python -I scripts/solar/saturn-bands.py <PIA06193 as SVS 30348 gives it (4104 x 2304 PNG)> <PIA17474.tif> <out folder>

NASA publishes no true-colour cylindrical map of Saturn. Its face is almost wholly zonal, so its bands are read, latitude
by latitude, from two of Cassini's natural-colour portraits (NASA/JPL/Space Science Institute): PIA06193, "The Greatest
Saturn Portrait... Yet" (6 October 2004, 6.4 million km; the south of +2.4 degrees: the north was behind the rings and
in polar night), and PIA17474, "Jewel of the Solar System" (10 October 2013, 1.45 million km; PDS OPUS names the
observation ISS_198SA_SATURN001_PRIME). For each (Orion, 1 December 2026):
  1. the rings' outer ellipse, fitted with its tilt, gives the picture's frame (RINGS below; its axes' ratio gives the
     eye's latitude, 14.93 and 52.17 degrees, against Horizons' 15.02 and 51.74);
  2. A TRUE CAMERA: each pixel is a ray from the spacecraft at JPL Horizons' distance (observer Cassini, -82; target
     Saturn, 699), the eye's and the Sun's planetocentric latitudes and their longitudes apart from Horizons too; the limb
     (the steepest fall along rays over the sunlit arc) is fitted as the outline of the spheroid seen from there, the
     centre, the focal length and c/a free (rms 0.37 and 0.24 px; c/a 0.9020 and 0.9037, the 1 bar level's 0.9020);
  3. each pixel put back on the globe (planetocentric latitude), its light over Minnaert's law, k and the picture's
     gamma fitted so that each latitude's light is the same at every longitude seen (2004: k 1.10, gamma 0.90; 2013: k
     0.85, gamma 0.45: the TIFF holds linear light); masked where the rings stand in front or cast their shadow;
  4. the two joined over -4.5 to +2.25 degrees, where both see, after one scale per channel, by a smooth cross-fade.
Out: saturn-zonal.tif (2048 x 1024, 16-bit, relative linear reflectance, planetocentric), which base.py puts on
Saturn's albedo and measured colour. The geometry is Horizons', never the fit's: the picture alone does not recover the
Sun's direction (in 2004 the spread favours 86 degrees where Horizons says 77.3). Needs numpy, Pillow and tifffile."""
import os, sys
import numpy as np, tifffile
from PIL import Image

# the two portraits: the rings' ellipse (centre, angle, semi-major axis, px), the eye's and the Sun's planetocentric
# latitudes and their longitudes apart (degrees) and the distance (km) by JPL Horizons, where to look for the limb
RINGS = {
 "z2004": {
  "name": "z2004",
  "ring_centre": [
   2030.0,
   1131.1
  ],
  "ring_angle": -0.113,
  "ring_semi": 1847.3,
  "eye_lat_c": -15.020900448771966,
  "sun_lat_c": -23.737436208687114,
  "sun_az": 77.289,
  "limb_r": [
   650,
   880
  ],
  "limb_arc": [
   -98,
   2
  ],
  "step": 2,
  "dist_km": 6427767.222430779,
  "f_guess": 85098.48454864137,
  "limb_from": [
   2024.8,
   1134.7
  ]
 },
 "z2013": {
  "name": "z2013",
  "ring_centre": [
   1843.3,
   1349.3
  ],
  "ring_angle": -4.64,
  "ring_semi": 1571.1,
  "eye_lat_c": 51.743607513705484,
  "sun_lat_c": 20.03118233238375,
  "sun_az": 75.95,
  "limb_r": [
   560,
   760
  ],
  "limb_arc": [
   -20,
   100
  ],
  "step": 2,
  "dist_km": 1452311.08854267,
  "f_guess": 16771.894166484675,
  "limb_from": [
   1834.0,
   1281.0
  ]
 }
}

def zonal(cfg, img, out):
    name = cfg['name']
    im = np.asarray(Image.open(img).convert('RGB')).astype(np.float64) / 255.0
    lin = np.where(im <= 0.04045, im / 12.92, ((im + 0.055) / 1.055) ** 2.4)
    lum = lin @ np.array([0.2126, 0.7152, 0.0722]); H, W = lum.shape
    X0, Y0 = cfg['ring_centre']; TH = np.radians(cfg['ring_angle'])
    ex_img = np.array([np.cos(TH), np.sin(TH)]); up_img = np.array([np.sin(TH), -np.cos(TH)])
    BO, BS, PHI, DKM = np.radians(cfg['eye_lat_c']), np.radians(cfg['sun_lat_c']), np.radians(cfg['sun_az']), cfg['dist_km']
    A_KM = 60268.0
    vo = np.array([0.0, -np.cos(BO), np.sin(BO)]); e_up = np.array([0.0, np.sin(BO), np.cos(BO)]); e_x = np.array([1.0, 0, 0])
    CAM = DKM * vo
    def rays(px_x, px_y, XC, YC, F):
        du = (px_x - XC) * ex_img[0] + (px_y - YC) * ex_img[1]; dw = (px_x - XC) * up_img[0] + (px_y - YC) * up_img[1]
        d = -vo[None, :] + (du / F)[:, None] * e_x + (dw / F)[:, None] * e_up
        return d / np.linalg.norm(d, axis=1)[:, None]
    def sample(xs, ys):
        xi, yi = np.floor(xs).astype(int), np.floor(ys).astype(int); fx, fy = xs - xi, ys - yi
        return lum[yi, xi]*(1-fx)*(1-fy) + lum[yi, xi+1]*fx*(1-fy) + lum[yi+1, xi]*(1-fx)*fy + lum[yi+1, xi+1]*fx*fy
    # limb points: the steepest fall along rays from a first centre
    LX, LY = [], []
    r0, r1 = cfg['limb_r']; c0 = cfg.get('limb_from', [X0, Y0])
    for a in np.arange(cfg['limb_arc'][0], cfg['limb_arc'][1], 0.5):
        t = np.radians(a); d = np.cos(t) * ex_img + np.sin(t) * up_img
        r = np.arange(r0, r1, 0.25); v = sample(c0[0] + r * d[0], c0[1] + r * d[1])
        g = np.convolve(np.diff(v), np.ones(5) / 5, 'same'); k = np.argmin(g)
        LX.append(c0[0] + r[k] * d[0]); LY.append(c0[1] + r[k] * d[1])
    LX, LY = np.array(LX), np.array(LY)
    def limb_res(p, sel):
        XC, YC, F, q = p
        d = rays(LX[sel], LY[sel], XC, YC, F)
        S = np.array([1/A_KM, 1/A_KM, 1/(q*A_KM)])
        o = CAM * S; ds = d * S; ds_n = ds / np.linalg.norm(ds, axis=1)[:, None]
        return (np.linalg.norm(np.cross(o[None, :], ds_n), axis=1) - 1) * A_KM * F / DKM    # ~ px
    p = np.array([c0[0], c0[1], cfg['f_guess'], 0.902])
    sel = np.ones(len(LX), bool)
    print(f'[{name}] limb at the first guess: rms {np.sqrt(np.mean(limb_res(p, sel)**2)):.2f} px')
    lam = 1e-3
    for it in range(200):
        free = [0, 1, 2] if it < 60 else [0, 1, 2, 3]
        r = limb_res(p, sel); J = np.zeros((sel.sum(), 4))
        for j, h in enumerate([0.05, 0.05, 2.0, 1e-4]):
            dp = np.zeros(4); dp[j] = h; J[:, j] = (limb_res(p + dp, sel) - r) / h
        Jf = J[:, free]; A_ = Jf.T @ Jf; A_ += lam * np.diag(np.diag(A_))
        stp = np.zeros(4); stp[free] = np.linalg.solve(A_, -Jf.T @ r)
        if np.sum(limb_res(p + stp, sel)**2) < np.sum(r**2): p = p + stp; lam = max(lam / 3, 1e-7)
        else: lam *= 5
        if it in (30, 90, 150):
            ra = limb_res(p, np.ones(len(LX), bool)); sc = 1.4826 * np.median(np.abs(ra[sel])) + 0.2; sel = np.abs(ra) < 3 * sc
    XC, YC, F, Q = p; ra = limb_res(p, sel)
    print(f'[{name}] limb: {sel.sum()}/{len(LX)} points, rms {np.sqrt(np.mean(ra**2)):.2f} px; centre {XC:.1f} {YC:.1f} (rings\' ellipse {X0:.1f} {Y0:.1f}); '
          f'focal {F:.0f} px ({np.degrees(1/F)*3600:.2f}"/px); c/a {Q:.4f} (1 bar 0.9020); Saturn {A_KM*F/DKM:.1f} px across the equator\'s radius')
    step_px = cfg.get('step', 2)
    yy, xx = np.mgrid[0:H:step_px, 0:W:step_px]; xx = xx.ravel().astype(float); yy = yy.ravel().astype(float)
    d = rays(xx, yy, XC, YC, F); S = np.array([1/A_KM, 1/A_KM, 1/(Q*A_KM)])
    o = CAM * S; ds = d * S
    qa = (ds*ds).sum(1); qb = 2*(ds @ o); qc = (o @ o) - 1; disc = qb*qb - 4*qa*qc; on = disc > 0
    t = (-qb[on] - np.sqrt(disc[on])) / (2*qa[on])                  # the first meeting (nearest the camera)
    P = CAM[None, :] + t[:, None] * d[on]
    n = P / np.array([A_KM, A_KM, Q*A_KM])**2; n /= np.linalg.norm(n, axis=1)[:, None]
    toeye = CAM[None, :] - P; toeye /= np.linalg.norm(toeye, axis=1)[:, None]
    mu = (n * toeye).sum(1)
    vs = np.array([np.sin(PHI)*np.cos(BS), -np.cos(PHI)*np.cos(BS), np.sin(BS)]); mu0 = n @ vs
    lat = np.degrees(np.arctan2(P[:, 2], np.hypot(P[:, 0], P[:, 1])))
    def rings_cross(dirs):
        tz = -P[:, 2] / dirs[:, 2] if dirs.ndim == 2 else -P[:, 2] / dirs[2]
        dx = dirs[:, 0] if dirs.ndim == 2 else dirs[0]; dy = dirs[:, 1] if dirs.ndim == 2 else dirs[1]
        R = np.where(tz > 0, np.hypot(P[:, 0] + tz*dx, P[:, 1] + tz*dy), np.inf)
        return (R > 66000) & (R < 141000)
    hid = rings_cross(toeye); shadow = rings_cross(vs)
    px = lin[yy[on].astype(int), xx[on].astype(int)]; L = px @ np.array([0.2126, 0.7152, 0.0722])
    alpha = np.degrees(np.arccos(vo @ vs))
    print(f'[{name}] eye {np.degrees(BO):+.2f}, Sun {np.degrees(BS):+.2f} (planetocentric), phase at the centre {alpha:.2f} deg, {DKM:.4g} km')
    ok = (mu > 0.3) & (mu0 > 0.25) & ~hid & ~shadow & (L > 0.005)
    b = np.floor(lat[ok]).astype(int); order = np.argsort(b, kind='stable'); cut = np.flatnonzero(np.diff(b[order])) + 1
    def spread(k, g):
        qv = g*np.log(L[ok]) - np.log(mu0[ok]**k * mu[ok]**(k-1)); groups = np.split(qv[order], cut)
        return np.mean([np.mean(np.abs(x - np.median(x))) for x in groups if len(x) > 30])
    best = min((spread(k, g), k, g) for k in np.arange(0.5, 1.61, 0.05) for g in np.arange(0.3, 1.41, 0.05))
    k, g = best[1], best[2]
    print(f'[{name}] k {k:.2f} gamma {g:.2f} spread {best[0]:.4f}   (gamma 1: {min((spread(kk, 1.0), kk) for kk in np.arange(0.5, 1.61, 0.05))[0]:.4f})')
    f = np.where(mu0 > 0, np.clip(mu0, 1e-6, None)**k * np.clip(mu, 1e-6, None)**(k-1), 0)
    qcol = np.clip(px, 1e-5, None)**g / np.where(f > 0, f, np.inf)[:, None]
    edges = np.arange(-90, 90.001, 0.25); mids = (edges[:-1] + edges[1:]) / 2; idx = np.digitize(lat, edges) - 1
    prof = np.full((len(mids), 3), np.nan); cnt = np.zeros(len(mids), int); mad = np.full(len(mids), np.nan)
    for i in range(len(mids)):
        m = ok & (idx == i); cnt[i] = m.sum()
        if cnt[i] >= 12:
            prof[i] = np.median(qcol[m], 0); lq = np.log(qcol[m] @ np.array([0.2126, 0.7152, 0.0722])); mad[i] = np.median(np.abs(lq - np.median(lq)))
    seen = cnt >= 12
    print(f'[{name}] latitudes seen {mids[seen].min():+.2f} .. {mids[seen].max():+.2f}; median spread in a bin {np.nanmedian(mad):.4f}')
    np.savez(os.path.join(out, f'{name}.npz'), lat=mids, rgb=prof, count=cnt, spread=mad, k=k, gamma=g)
    np.savez(os.path.join(out, f'{name}-camera.npz'), XC=XC, YC=YC, F=F, Q=Q, BO=BO, BS=BS, PHI=PHI, DKM=DKM, TH=TH, k=k, gamma=g)
    Mimg = np.zeros((H, W, 3)); Rimg = np.zeros((H, W, 3)); pi = np.clip(idx, 0, len(mids)-1)
    yi, xi = yy[on].astype(int), xx[on].astype(int)
    Mimg[yi, xi] = (np.nan_to_num(prof[pi]) * f[:, None]) ** (1/g); Rimg[yi, xi] = px
    def enc(c): c = np.clip(np.nan_to_num(c), 0, 1); return np.where(c <= 0.0031308, c*12.92, 1.055*c**(1/2.4) - 0.055)
    R = int(A_KM * F / DKM * 1.06); al = lambda v: (max(0, int(v)) // step_px) * step_px
    y0_, y1_ = al(YC - R), min(H, int(YC + R)); x0_, x1_ = al(XC - R), min(W, int(XC + R))
    pair = np.concatenate([enc(Rimg[y0_:y1_:step_px, x0_:x1_:step_px]), enc(Mimg[y0_:y1_:step_px, x0_:x1_:step_px])], 1)
    Image.fromarray((pair*255).astype(np.uint8)).save(os.path.join(out, f'{name}-check.jpg'), quality=88)

def merge(out):
    a, b = np.load(os.path.join(out, 'z2004.npz')), np.load(os.path.join(out, 'z2013.npz'))
    lat = a['lat']; pa, pb = a['rgb'].copy(), b['rgb'].copy()
    def fill(p):
        ok = ~np.isnan(p[:, 1]); out = p.copy()
        for c in range(3): out[:, c] = np.interp(lat, lat[ok], p[ok, c])   # inside: linear across small gaps; outside: the end value
        return out, ok
    both = (lat > -4.5) & (lat < 2.25) & ~np.isnan(pa[:, 1]) & ~np.isnan(pb[:, 1])
    ratio = np.median(pa[both] / pb[both], axis=0)
    print('overlap bins', both.sum(), 'scale 2013 -> 2004 per channel', np.round(ratio, 4),
          '; the overlap agrees to', np.round(np.median(np.abs(np.log(pa[both] / (pb[both] * ratio))), axis=0), 4), '(median |log| per channel)')
    pa, oka = fill(pa); pb, okb = fill(pb * ratio)
    w = np.clip((lat + 3.0) / 4.5, 0, 1); w = w * w * (3 - 2 * w)        # 0 at -3, 1 at +1.5
    prof = (1 - w)[:, None] * pa + w[:, None] * pb
    south_gap = lat < lat[oka].min(); north_gap = lat > lat[okb].max()
    print(f'south seen to {lat[oka].min():+.2f}, filled below with its last value; north seen to {lat[okb].max():+.2f}')
    H, W = 1024, 2048
    rows = 90 - (np.arange(H) + 0.5) * 180 / H
    img = np.stack([np.interp(rows, lat, prof[:, c]) for c in range(3)], 1)
    img = np.repeat(img[:, None, :], W, axis=1)
    img /= img.max()
    tifffile.imwrite(os.path.join(out, 'saturn-zonal.tif'), (img * 65535).astype(np.uint16), photometric='rgb')
    np.savez(os.path.join(out, 'saturn-zonal.npz'), lat=lat, rgb=prof, south_gap=south_gap, north_gap=north_gap)
    def enc(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    from PIL import Image
    Image.fromarray((enc(img[:, ::4]) * 255).astype(np.uint8)).resize((512, 512)).save(os.path.join(out, 'saturn-zonal-preview.png'))

if __name__ == '__main__':
    p2004, p2013, out = sys.argv[1:4]
    os.makedirs(out, exist_ok=True)
    zonal(RINGS['z2004'], p2004, out)
    zonal(RINGS['z2013'], p2013, out)
    merge(out)
