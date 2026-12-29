"""Turns the path-traced sequence from hero.py into the web film.

In-between frames are made with optical flow measured on the studio pass and applied to both passes, so the food and the firelight on it stay locked.
The closed burger sways slowly and gets four files per rendered position; the opening and closing get two.
    python3 art/film.py <folder with key-NNN.png and fire-NNN.png> public/burger
"""
import os, sys, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
src, out = sys.argv[1:3]; REST, LASTP = 14, 79; IDLE, MOVE = 4, 2
SIZES = {'l': ((800, 1000), (480, 600), 1), 's': ((480, 600), (320, 400), 2)}
cv2.setNumThreads(1)
have = sorted(int(f[4:7]) for f in os.listdir(src) if f.startswith('key-') and f.endswith('.png') and 'part' not in f and os.path.exists(f'{src}/fire-{f[4:7]}.png'))

def load(k, n):  # premultiplied float
    a = np.asarray(Image.open(f'{src}/{k}-{n:03d}.png').convert('RGBA')).astype(np.float32)/255; a = a.copy(); a[..., :3] *= a[..., 3:]; return a
def flow(a, b):
    g = lambda x: (np.clip((x[..., :3] @ [.3, .59, .11])**.6*.75+x[..., 3]*.25, 0, 1)*255).astype(np.uint8); d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0); d.setVariationalRefinementIterations(8)
    return d.calc(g(a), g(b), None), d.calc(g(b), g(a), None)
def warp(x, f, t):  # approximate backward warp: the pixel at time t came from t along the flow
    h, w = x.shape[:2]; f = cv2.resize(f, (w, h))*(w/f.shape[1]); X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); return cv2.remap(x, X-f[..., 0]*t, Y-f[..., 1]*t, cv2.INTER_CUBIC, borderValue=0)
def between(a, b, f, t): return np.clip(warp(a, f[0], t)*(1-t)+warp(b, f[1], 1-t)*t, 0, 1)
def save(x, k, n):
    for d, (ks, fs, step) in SIZES.items():
        if n % step: continue
        s = ks if k == 'key' else fs; y = x if x.shape[1] == s[0] else cv2.resize(x, s, interpolation=cv2.INTER_AREA); al = y[..., 3:]; y = np.concatenate([np.where(al > .002, y[..., :3]/np.maximum(al, .002), 0), al], 2)
        Image.fromarray((np.clip(y, 0, 1)*255+.5).astype(np.uint8), 'RGBA').save(f'{out}/{d}/{k}-{n:03d}.webp', quality=70 if k == 'key' else 60, alpha_quality=90, method=5)

number = lambda p: round(p*IDLE if p <= REST else REST*IDLE+(p-REST)*MOVE)
def pair(i):
    p = have[i]; A = {k: load(k, p) for k in ('key', 'fire')}
    for k in A: save(A[k], k, number(p))
    if i+1 == len(have): return
    q = have[i+1]; B = {k: load(k, q) for k in A}; f = flow(A['key'], B['key']); n0, n1 = number(p), number(q)
    for n in range(n0+1, n1):
        for k in A: save(between(A[k], B[k], f, (n-n0)/(n1-n0)), k, n)
if __name__ == '__main__':
    for d in SIZES: os.makedirs(f'{out}/{d}', exist_ok=True)
    with ThreadPoolExecutor(int(os.environ.get('T', 3))) as ex: list(ex.map(pair, range(len(have))))
    print(len(have), 'positions,', number(LASTP)+1, 'frames')
