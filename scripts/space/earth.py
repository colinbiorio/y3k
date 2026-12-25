# earth.py: THE EARTH'S TWO PICTURES, for space (src/game/space/draw.js). python -I earth.py <downloads> <out>
#   earth.jpg         the ground without clouds: NASA's Blue Marble Next Generation, as NASA GIBS serves it
#                     (layer BlueMarble_NextGeneration, EPSG:4326, 4096 x 2048), as it is
#   earth-clouds.jpg  red: the clouds of one real day, 21 September 2026 (the equinox: both poles lit), from two satellites'
#                     passes 50 minutes apart (GIBS layers VIIRS_NOAA20 and VIIRS_SNPP _CorrectedReflectance_TrueColor):
#                     the darker of the two, so the Sun's glint on the sea, which moves between them, is left out; what is
#                     brighter than the ground under it is cloud. green: water (GIBS OSM_Land_Water_Map)
# Credit: NASA EOSDIS Global Imagery Browse Services (GIBS); NASA Earth Observatory (Blue Marble).
import sys, numpy as np
from PIL import Image, ImageFilter
d, o = sys.argv[1], sys.argv[2]
W, H = 4096, 2048
lin = lambda im: (np.asarray(im.convert('RGB'), np.float32) / 255.0) ** 2.2
base = Image.open(d + '/bmng.jpg').convert('RGB'); base.save(o + '/earth.jpg', quality=84, optimize=True)
a, b = lin(Image.open(d + '/c0921.jpg')), lin(Image.open(d + '/c0921b.jpg'))
la, lb = a.min(2), b.min(2)
gone = lambda x: x.max(2) < 1e-4                       # no pass there: black
obs = np.where(gone(a), lb, np.where(gone(b), la, np.minimum(la, lb)))
g = np.asarray(Image.fromarray((np.clip(lin(base).min(2), 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255.0
mask = np.asarray(Image.open(d + '/mask.png').convert('RGBA').resize((W, H), Image.BILINEAR), np.float32)
print('mask sample: ocean', mask[1024, 200], 'land', mask[780, 2300])
c = np.clip((obs - g - 0.035) / np.maximum(0.72 - g, 0.12), 0, 1) ** 0.8
snow = np.clip((g - 0.35) / 0.3, 0, 1); lat = np.abs(90 - (np.arange(H) + 0.5) / H * 180)[:, None]
c = c * (1 - snow) * (1 - np.clip((lat - 68) / 8, 0, 1))
np.save(d + '/mask.npy', mask)
sea = np.clip(1 - np.abs(mask[..., 3] / 255.0 - 0) , 0, 1) if '--alpha' in sys.argv else (np.linalg.norm(mask[..., :3] - mask[1024, 200, :3], axis=2) < 60).astype(np.float32)
sea = sea * (1 - snow)                                 # the water map stops short of the south pole: ice there is ice
out = np.stack([c, sea, np.zeros_like(c)], 2)
Image.fromarray((out * 255).astype(np.uint8)).save(o + '/earth-clouds.jpg', quality=74, subsampling=0, optimize=True)
