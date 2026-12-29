"""Builds the site's fire loops from real footage (Mixkit Stock Video Free License: clips 52284, 52285, 3463).
Each flame dissolves into its own start at a different moment, so the loop has no visible seam.
  SRC=<folder with v<clip>-1080.mp4> python3 fire_plate.py wide|tall out.mp4"""
import subprocess, sys, os, numpy as np
SRC = os.environ.get('SRC', '.'); FPS = 24; N = 9*FPS; F = 40
#            clip  start flip  x     y    width roll gain
PLATES = {'wide': (1920, 1080, [('52285', .5, 0, -190, -60, 820, 0, 1), ('52284', 1, 1, 330, 210, 720, 70, .95), ('52285', 4.4, 1, 800, 330, 700, 128, .95), ('52284', 5, 0, 1230, -140, 860, 176, 1), ('3463', .5, 0, 640, -220, 740, 40, .9)]),
          'tall': (720, 1280, [('52285', .5, 0, -190, 190, 620, 0, 1), ('52284', 4, 1, 270, 150, 640, 100, 1), ('3463', .5, 0, 60, 0, 620, 40, .85)])}
LUT = np.stack([(np.arange(256)/255)**g for g in (1., 1.75, 2.5)], 1).astype(np.float32)
COOL = lambda w: LUT[(w*255+.5).astype(np.uint8)]
def tile(c, start, flip, w):
    h = w*16//9//2*2; n = N+F; p = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', f'{SRC}/v{c}-1080.mp4', '-frames:v', str(n), '-vf', f'fps={FPS},scale={w}:{h}:flags=lanczos'+(',hflip' if flip else ''), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(p, np.uint8).reshape(-1, h, w, 3)
def main(kind, out):
    W, H, tiles = PLATES[kind]; acc = np.full((N, H, W, 3), 255, np.uint8)  # inverse light, so tiles multiply (= screen)
    for c, st, fl, x, y, w, roll, gain in tiles:
        T = tile(c, st, fl, w); h = T.shape[1]; assert len(T) == N+F, (c, len(T))
        gx = np.clip(np.minimum(np.arange(w), w-1-np.arange(w))/(w/7), 0, 1); gx = gx*gx*(3-2*gx); gy = np.clip(np.arange(h)/(h*(.34 if y > 60 and c != '3463' else .05)), 0, 1); m = (gx[None]*gy[:, None]).astype(np.float32)*gain
        tint = np.array([.92, .62, .42] if c == '3463' else [1, 1, 1], np.float32)
        x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x+w), min(H, y+h); sl = np.s_[y0-y:y1-y, x0-x:x1-x]; mm = m[sl]
        for n in range(N):
            k = (n+roll) % N; d = acc[n, y0:y1, x0:x1]; t = (k-(N-F)+.5)/F if k >= N-F else 0
            for i, v in ((k+F, min(1, (1-t)*1.35)), (k-(N-F), min(1, t*1.35))):
                if v <= 0 or i < 0: continue
                # Dying flame cools: green and blue go before red, so a fade reads as embers rather than grey.
                a = np.clip((T[i][sl].astype(np.float32)-7)*(255/248), 0, 255)*COOL(mm*v)*tint; d[:] = (d*(1-a/255)+.5).astype(np.uint8)
        del T
    # The hottest gas, right at the source, burns faintly blue.
    b = np.clip((np.arange(H)-H*.86)/(H*.14), 0, 1)[:, None]**1.6
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', out], stdin=subprocess.PIPE)
    lum = []
    for n in range(N):
        f = 255-acc[n].astype(np.float32); l = f[..., 0]; mid = np.clip(l/70, 0, 1)*np.clip((190-l)/120, 0, 1)*b; f[..., 2] += 62*mid; f[..., 1] += 8*mid; f[..., 0] -= 26*mid
        g = f[..., 0].reshape(H, W)[H//4:]; lum.append([round(float(g[:, :W//2].mean())/255, 3), round(float(g[:, W//2:].mean())/255, 3)]); p.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
    p.stdin.close(); p.wait(); print(lum)
main(*sys.argv[1:])
