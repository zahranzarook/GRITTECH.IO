"""Rebuild the hand assets from your own photos.

Input: six photos of the SAME hand in six poses, nails painted flat pure magenta (#FF00FF) on a plain backdrop.
Output: assets/img/hand-01..06.webp (cut-out, nude nails) and assets/js/hand-data.js (nail shading maps).

  pip install rembg onnxruntime pillow numpy scipy
  python tools/make_hand_assets.py path/to/folder_with_6_images
Images are used in alphabetical order = pose 01 to 06 (relaxed, fanned, brush, bottle, fist, pointing).
"""
import sys, os, io, json, base64
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from rembg import remove, new_session

src = sys.argv[1]; root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = sorted(f for f in os.listdir(src) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')))[:6]
sess = new_session('u2net'); data = {}
for n, f in enumerate(files, 1):
    k = '%02d' % n
    im = Image.open(os.path.join(src, f)).convert('RGB'); a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    core = ndi.binary_opening(((r - g) > 80) & ((b - g) > 50), iterations=1)
    lab, cnt = ndi.label(ndi.binary_dilation(core, iterations=3)); sizes = ndi.sum(core, lab, range(1, cnt + 1))
    keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 60])
    mask = ndi.binary_dilation(ndi.binary_fill_holes(ndi.binary_closing(core & keep, iterations=3)), iterations=1)
    m = ndi.gaussian_filter(mask.astype(np.float32), .8)
    al = np.asarray(remove(im, session=sess))[..., 3].astype(np.float32) / 255
    al = ndi.gaussian_filter(ndi.grey_erosion(al, size=(3, 3)), .6)
    al = np.maximum(al, ndi.binary_dilation(mask, iterations=2).astype(np.float32))
    spec = np.clip(g / 255, 0, 1); s = np.clip((r - g) / np.maximum(255 - g, 40), 0, 1.2); s = np.clip(s / np.percentile(s[mask], 95), 0, 1)
    nude = np.array([222, 170, 158], np.float32)
    nail = nude[None, None, :] * s[..., None] * (1 - spec[..., None]) + 255 * spec[..., None] * .9
    base = a * (1 - m[..., None]) + nail * m[..., None]
    ys, xs = np.where(al > .04); box = (max(0, xs.min() - 12), max(0, ys.min() - 12), min(a.shape[1], xs.max() + 12), min(a.shape[0], ys.max() + 12))
    Image.fromarray(np.dstack([base, al * 255]).clip(0, 255).astype(np.uint8)).crop(box).save(os.path.join(root, 'assets/img/hand-%s.webp' % k), 'WEBP', quality=88, method=6)
    nm = Image.fromarray(np.dstack([s * 255, spec * 255, m * 255]).clip(0, 255).astype(np.uint8)).crop(box)
    buf = io.BytesIO(); nm.save(buf, 'WEBP', quality=82, method=6)
    data[k] = {'w': nm.width, 'h': nm.height, 'nail': 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()}
    print('pose', k, nm.size)
open(os.path.join(root, 'assets/js/hand-data.js'), 'w').write('window.LacqHands=' + json.dumps(data, separators=(',', ':')) + ';\n')
print('done')
