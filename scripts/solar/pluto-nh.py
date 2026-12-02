"""pluto-nh.py: Pluto's and Charon's faces for the base layer, from New Horizons' derived maps in the PDS.

python -I scripts/solar/pluto-nh.py fetch <the colour mosaic's .img url> <lines> <samples> <one line in N> <out.npz> <band>...
python -I scripts/solar/pluto-nh.py build <name> <bond.img> <lines> <samples> <rb.npz> <central meridian> <k> <out folder>

As used (1 December 2026; PDS4 Small Bodies Node, pds4-nh_derived-v4.0; NASA/JHUAPL/SwRI):
  fetch .../plutosystem_composition/mosaic/nh_pluto_color_mosaic.img  5744 11487 16 pluto-rb16.npz 2 3
  fetch .../plutosystem_composition/mosaic/nh_charon_color_mosaic.img 1904 3808  8  charon-rb8.npz 2 3
  build pluto  nh_pluto_bond.img  700 1490 pluto-rb16.npz  180 16 <out>
  build charon nh_charon_bond.img 700 1518 charon-rb8.npz  0   8  <out>
BRIGHTNESS from the LORRI Bond albedo maps (plutosystem_geophysics/albedo: 8-bit, x 1/255 = the bolometric Bond albedo,
0 = never seen; equirectangular, planetocentric, east positive; Pluto's central meridian 180, so 0 E at column 0, rolled
by half; Charon's 0). COLOUR from the MVIC colour mosaics (4 bands of float32, I/F-like: CH4 895, NIR 870, Red 625, Blue
475 nm), of which only Red and Blue are read, one line in N, by HTTP multi-range requests (fetch: through curl, 15 lines
a request; the server answers about 40 kB/s), block-averaged k samples to a cell, green interpolated at 545 nm in log
reflectance (T-II: MVIC has no green band), each cell's colour as ratios over its luminance; the unseen cells given the
seen median colour (brightness keeps its own gaps, for base.py to fill). The last 4 pixels before every gap are dropped:
an image's coverage darkens at its edge. Out: <name>-nh.tif (2048 x 1024 linear 16-bit, unseen 0) for base.py, and a
preview. Needs numpy, Pillow and tifffile; curl for fetch."""
import os, re, subprocess, sys, tempfile
import numpy as np, tifffile
from PIL import Image

def fetch(url, NL, NS, N, out, bands):
    LB = NS * 4
    rows = list(range(N // 2, NL, N))
    res = {}
    for b in bands:
        arr = np.empty((len(rows), NS), np.float32)
        for i0 in range(0, len(rows), 15):
            chunk = rows[i0:i0 + 15]
            offs = [(b * NL + r) * LB for r in chunk]
            rng = ','.join(f'{o}-{o + LB - 1}' for o in offs)
            for attempt in range(5):
                # curl, not urllib: this Python has no CA bundle (CERTIFICATE_VERIFY_FAILED); curl uses the system's
                tmp = os.path.join(tempfile.gettempdir(), 'fb-' + str(os.getpid())); hdr, bod = tmp + '.hdr', tmp + '.bin'
                r = subprocess.run(['curl', '-sS', '-m', '150', '-D', hdr, '-o', bod, '-H', 'Range: bytes=' + rng, url])
                if r.returncode == 0:
                    heads = open(hdr, 'rb').read().decode('latin-1'); body = open(bod, 'rb').read()
                    ctype = re.findall(r'(?im)^content-type:\s*(.+?)\s*$', heads)[-1]
                    break
                print('retry', b, i0, 'curl exit', r.returncode, flush=True)
            if 'multipart/byteranges' in ctype:
                bnd = re.search(r'boundary=([^;\s]+)', ctype).group(1).encode()
                parts = body.split(b'--' + bnd)
                got = {}
                for p in parts:
                    m = re.search(rb'(?i)Content-Range: bytes (\d+)-(\d+)/\d+\r\n\r\n', p)
                    if not m: continue
                    start = int(m.group(1)); data = p[m.end():m.end() + LB]
                    got[start] = np.frombuffer(data, '<f4')
                for j, o in enumerate(offs): arr[i0 + j] = got[o]
            else:
                assert len(chunk) == 1; arr[i0] = np.frombuffer(body[:LB], '<f4')
            print(f'band {b}: lines {i0 + len(chunk)}/{len(rows)}', flush=True)
        res[f'b{b}'] = arr
    np.savez(out, rows=np.array(rows), **res)
    print('done', out)

def build(name, bond, NL, NS, rbz, CM, k, out):
    ROLL = CM == 180.0
    W, H = 2048, 1024
    A = np.fromfile(bond, np.uint8).reshape(NL, NS).astype(np.float32) / 255.0
    # the Bond map covers +90 down to 90 - NL/(NS/360) deg, column 0 at 0 E: pad to the whole globe, roll to -180 at column 0
    ppd = NS / 360.0; full = int(round(180 * ppd))
    Ag = np.zeros((full, NS), np.float32); Ag[:NL] = A
    Ag = np.roll(Ag, NS // 2, axis=1) if ROLL else Ag
    seenA = Ag > 0
    # the last few pixels before a gap are darker than the ground they belong to (the edge of an image's coverage): drop
    # ERODE of them, so base.py's fill starts from honest ground and leaves no dark seam
    ERODE = 4
    for _ in range(ERODE):
        e = seenA.copy(); e[1:] &= seenA[:-1]; e[:-1] &= seenA[1:]; e[:, 1:] &= seenA[:, :-1]; e[:, :-1] &= seenA[:, 1:]; seenA = e
    Ag = np.where(seenA, Ag, 0)
    def up(a, w=W, h=H): return np.asarray(Image.fromarray(a.astype(np.float32), mode='F').resize((w, h), Image.BILINEAR))
    Ab = up(Ag); sA = up(seenA.astype(np.float32)) > 0.999
    z = np.load(rbz); red, blue = z['b2'].astype(np.float64), z['b3'].astype(np.float64)
    bad = (red < -1e30) | (blue < -1e30) | (red <= 0) | (blue <= 0)
    # block-average the samples by 16 (the lines are already one in N), roll to -180 at column 0
    ncol = red.shape[1] // k
    def blocks(x, m):
        x = np.where(m, 0, x)[:, :ncol * k].reshape(x.shape[0], ncol, k); n = (~m)[:, :ncol * k].reshape(x.shape[0], ncol, k).sum(2)
        return x.sum(2) / np.maximum(n, 1), n >= k // 2
    R, okR = blocks(red, bad); B, okB = blocks(blue, bad)
    ok = okR & okB
    t = (545 - 475) / (625 - 475)
    G = np.where(ok, np.exp((1 - t) * np.log(np.maximum(B, 1e-6)) + t * np.log(np.maximum(R, 1e-6))), 0)
    Y = 0.2126 * R + 0.7152 * G + 0.0722 * B
    c = np.stack([R, G, B], 2) / np.maximum(Y, 1e-9)[..., None]
    c, okc = (np.roll(c, c.shape[1] // 2, axis=1), np.roll(ok, ok.shape[1] // 2, axis=1)) if ROLL else (c, ok)
    print(f'{name}: colour seen {100 * okc.mean():.1f}%, ratios R/G/B over Y (seen, median): {np.round(np.median(c[okc], 0), 3)}; '
          f'red/blue 5-95%: {np.round(np.percentile((c[..., 0] / c[..., 2])[okc], [5, 50, 95]), 3)}')
    # fill the colour where unseen with the seen mean (only the chroma: brightness keeps its own gaps for base.py's fill)
    cm = np.median(c[okc], 0)
    c[~okc] = cm
    cu = np.stack([up(c[..., i]) for i in range(3)], 2)
    rgb = Ab[..., None] * cu
    rgb[~sA] = 0
    print(f'{name}: brightness seen {100 * sA.mean():.1f}% of the map')
    tifffile.imwrite(os.path.join(out, f'{name}-nh.tif'), np.clip(rgb / max(np.percentile(rgb[sA], 99.9), 1e-6), 0, 1).__mul__(65535).astype(np.uint16), photometric='rgb')
    def enc(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
    Image.fromarray((enc(rgb / np.percentile(rgb[sA], 99.5)) * 255).astype(np.uint8)).resize((1024, 512)).save(os.path.join(out, f'{name}-nh-preview.png'))

if __name__ == '__main__':
    if sys.argv[1] == 'fetch': fetch(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6], [int(x) for x in sys.argv[7:]])
    else:
        a = sys.argv[2:]; os.makedirs(a[7], exist_ok=True)
        build(a[0], a[1], int(a[2]), int(a[3]), a[4], float(a[5]), int(a[6]), a[7])
