"""A big planar GeoTIFF (bands, rows, cols; uncompressed) area-averaged band by band to 2048 x 1024 without loading it
whole: each band is mapped from disk, resized with a box filter (every source cell counted), written as one 8-bit TIFF.
python -I scripts/solar/base-reduce.py <in.tif> <out.tif>   (base.py's overrides then name <out.tif>)"""
import sys, numpy as np, tifffile
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
m = tifffile.memmap(src)
bands = m.shape[0] if m.ndim == 3 and m.shape[0] <= 4 else 1
out = []
for b in range(bands):
    a = np.asarray(m[b] if bands > 1 else m)
    out.append(np.asarray(Image.fromarray(a).resize((2048, 1024), Image.BOX)))
    print('band', b, a.shape, '->', out[-1].shape, 'mean', round(float(out[-1].mean()), 2), flush=True)
tifffile.imwrite(dst, np.stack(out, axis=2))
