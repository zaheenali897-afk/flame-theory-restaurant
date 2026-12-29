import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit, hero as H
OUT = os.environ.get('OUT', '/tmp/ft'); Q = float(os.environ.get('Q', 1)); os.makedirs(OUT, exist_ok=True)
rnd = random.Random(8)

def sesame(bun, count=230):
    """Seeds pressed into the crown, following the scanned surface."""
    R = random.Random(5); bpy.context.view_layer.update(); mat = M('seed'); base = None; got = []
    for _ in range(9000):
        if len(got) >= count: break
        a, q = R.uniform(0, 6.283), 1.02*math.sqrt(R.random())
        hit, p, n, _i = bun.ray_cast(Vector((q*math.cos(a), q*math.sin(a), 5)), Vector((0, 0, -1)))
        if not hit or n.z < .30 or any((p-g).length < .066 for g in got) or R.random() < .3*(1-n.z): continue
        got.append(p.copy())
        if base is None: base = blob('seed', (.050, .030, .017), mat, .05, 3, seg=16); o = base
        else: o = base.copy(); bpy.context.collection.objects.link(o)
        o.parent = bun; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z', 'Y') @ Euler((R.uniform(-.2, .2), R.uniform(-.2, .2), R.uniform(0, 6.283))).to_quaternion(); o.location = p+n*.006; k = R.uniform(.85, 1.12); o.scale = (k, k*R.uniform(.9, 1.1), 1)

def burger(kind='theory'):
    """The scanned-bun burger from hero.py, in the menu's four builds."""
    H.R.seed(11); top, bot = H.buns(); up = lambda o, z, rot=0, x=0, y=0: at(o, (x, y, z), (0, 0, rot)); up(bot, 0); up(H.lettuce(1, 1.34, 1.1, .10), .62); z = .64
    pale = dict(blue=dict(tone=('#e6dcc4', '#d8caa8'), veins='#5d6a78'), mushroom=dict(tone=('#eadfc6', '#dcc9a0'))).get(kind, {})
    for i in range(2 if kind in ('double', 'mushroom') else 1):
        if kind == 'mushroom':
            m = H.Mat('cap'); n = m.noise(5, 9, .68); m.set(color=m.mix(m.ramp(n, .4, .66), '#6a4224', '#24130a'), rough=m.ramp(m.noise(7, 6), .35, .65, .22, .55), sss=.12, srad=(.5, .25, .1), sscale=.06, coat=.45, crough=.18).bump(m.noise(26, 8, .7), .5, .02)
            up(lathe('cap', [(0, 0), (.7, -.02), (1.1, .0), (1.22, .08), (1.08, .24), (.66, .36), (0, .40)], m.m, 220, 90, lambda p, a, t, i=i: [p[0]*(1+fbm((p[0]+i*3, p[1], p[2]), 1.6)*.13), p[1]*(1+fbm((p[0]+i*3, p[1], p[2]), 1.6)*.13), p[2]+fbm((p[0]+i*3, p[1], p[2]), 2)*.09]), z)
        else: up(H.patty(), z, 70*i)
        c = H.cheese(**pale); up(c, z+.405, 38+34*i); z += .43
    z += .045
    if kind == 'blue':
        m = H.Mat('jam'); m.set(color=m.mix(m.ramp(m.noise(5, 8, .65), .36, .62), '#a4602c', '#2c1209'), rough=m.ramp(m.noise(9, 5), .3, .7, .16, .4), sss=.3, srad=(.7, .3, .12), sscale=.06, coat=.6, crough=.1)
        for i in range(26): a = rnd.uniform(0, 6.28); q = rnd.uniform(.2, .92); onion_ring((q*math.cos(a), q*math.sin(a), z+.02+.05*rnd.random()), rnd.uniform(.16, .34), (rnd.uniform(-16, 16), rnd.uniform(-16, 16), 0), 'onion_burnt', .036)[0].data.materials[0] = m.m
        z += .13
    else:
        for i, (x, y) in enumerate(((-.50, -.42), (.55, -.36), (.03, .52))): t = H.tomato(i+1, .60); t.location = (x, y, z+.012*i); t.rotation_euler = (math.radians((-3, 3, 2)[i]), math.radians((4, -4, 1)[i]), i*1.3)
        z += .135; om = H.onion_mat()
        for i, (x, y, r) in enumerate(((-.42, -.30, .60), (.44, -.38, .55), (.12, .42, .62), (-.62, .28, .40), (.60, .22, .36))):
            for o in H.onion(om, i, r): o.location = (x, y, z+.03+.022*i); o.rotation_euler = (math.radians(rnd.uniform(-5, 5)), math.radians(rnd.uniform(-5, 5)), rnd.uniform(0, 6))
        z += .135
    up(H.lettuce(2, 1.25, .85, .20), z); up(top, z+.015, 60)
    if kind in ('theory', 'double'): sesame(top)

def skewer(y, items, z, L=4.2, rot=0):
    g = [at(tube('stick', [(-L/2, 0, 0), (L/2, 0, 0)], .035, M('wood'), 12))]
    x = -L/2+.75
    for fn, w in items: g.append(fn(x+w/2)); x += w
    for o in g: o.location = Matrix.Rotation(math.radians(rot), 3, 'Z') @ Vector(o.location) + Vector((0, y, z)); o.rotation_euler.z += math.radians(rot)

def KOFTA():
    if 'kf' not in kit._M: kit._M['kf'] = H.beef(1.5, .055).m
    return kit._M['kf']

def kofta():
    plate(2.1, 'plate_blue')
    for i, (y, r) in enumerate(((-.62, 4), (.12, -3), (.86, 5))):
        s = i*9
        f = tube('k', [(t, 0, 0) for t in np.linspace(-1.35, 1.35, 150)], lambda t: .27*min(1, (math.sin(math.pi*min(max(t, .002), .998))*6)**.5)+.012*math.sin(t*46), KOFTA(), 60, lambda q: fbm(q+Vector((s, 0, 0)), 3)*.10-.06*(noise.voronoi(q*5+Vector((s, 0, 0)))[0][0]-.3))
        skewer(y, [(lambda x, f=f: at(f, (0, 0, 0)), 0)], .36, 4.4, r)
    for i in range(12): onion_ring((rnd.uniform(-1, .9), rnd.uniform(-1.1, 1.1), .66+rnd.uniform(-.03, .06)), rnd.uniform(.16, .28), (rnd.uniform(-25, 25), rnd.uniform(-25, 25), 0), w=.028)
    herbs(26, (-1.2, 1), (-.8, 1), rnd=rnd)
    lemon_half((1.5, -.95, .3))

def lemon_half(loc, rot=(-35, 10, 0)):
    n = 512; y, x = np.mgrid[0:n, 0:n]/(n-1)*2-1; r = np.hypot(x, y); a = np.arctan2(y, x); seg = np.abs(np.sin(a*5)); c = np.array(lin('#f3d233')[:3]); w = np.array(lin('#fbf3d2')[:3])
    k = np.clip((seg-.1)/.12, 0, 1)*np.clip((.84-r)/.03, 0, 1)*np.clip((r-.07)/.04, 0, 1); im = w*(1-k[..., None])+c*k[..., None]; im = np.where((r > .93)[..., None], np.array(lin('#efbf12')[:3]), im)
    m = imgmat('lem', im, .25, .3, .5, .5); h = lathe('lh', [(0, -.4), (.2, -.38), (.38, -.2), (.42, 0)], M('lemon'), 64, 24)
    V = [(0, 0, 0)]+[(.42*math.cos(t), .42*math.sin(t), 0) for t in np.linspace(0, 2*math.pi, 64, endpoint=False)]; F = [(0, i+1, (i+1) % 64+1) for i in range(64)]
    f = mesh('lf', V, F, m, [[(V[i][0]/.84+.5, V[i][1]/.84+.5) for i in q] for q in F]); at(h, loc, rot); at(f, loc, rot)

def chunk_skewers(kind):
    plate(2.1, 'plate' if kind == 'chicken' else 'plate_dark')
    for i, (y, r) in enumerate(((-.62, 3), (.12, -4), (.86, 2))):
        it = []
        for j in range(5):
            sd = i*10+j
            if kind == 'chicken':
                it.append((lambda x, sd=sd: at(blob('c', (.31, .3, .28), M('chicken'), .22, 1.5, .45, 80, sd), (x, 0, 0), (rnd.uniform(-20, 20), 0, 0)), .5))
                if j < 4: mk = ('pepper', 'onion_burnt', 'tomato_burnt')[(i+j) % 3]; it.append((lambda x, sd=sd, mk=mk: at(blob('p', (.07, .29, .27), M(mk), .15, 1.2, .5, 48, sd), (x, 0, 0), (rnd.uniform(-30, 30), 0, 8)), .16))
            else:
                if j % 2 == 0: it.append((lambda x, sd=sd: at(blob('h', (.3, .3, .3), M('halloumi'), .05, 1.4, .85, 80, sd), (x, 0, 0), (rnd.uniform(-14, 14), 0, 0)), .62))
                else: it.append((lambda x, sd=sd: at(blob('t', (.29, .29, .28), M('tomato_burnt'), .05, 1.4, .0, 64, sd), (x, 0, 0), (rnd.uniform(0, 360), 0, 0)), .58))
        skewer(y, it, .4, 4.4, r)
    herbs(20, (-1.3, 1.2), (-.8, 1.1), rnd=rnd)
    smudge_salt(120, 1.4, .72); lemon_half((1.55, -1.0, .3))

def flatbread(kind):
    R = 1.9
    def d(p, a, t):
        q = math.hypot(p[0], p[1]); n = 1+fbm((math.cos(a)*1.3, math.sin(a)*1.3, 2), 1)*.16; rim = max(0, 1-abs(q-R*.93)/.2); b = max(0, fbm((p[0]*1.7, p[1]*1.7, 5), 1.7))*.45
        return [p[0]*n, p[1]*n, p[2]*(1+b*(1.6 if rim > .1 else .25))+fbm(p, 4)*.03]
    at(lathe('dough', [(0, 0), (1.5, 0), (1.85, .02), (R, .12), (1.86, .25), (1.7, .22), (1.58, .13), (.8, .11), (0, .11)], M('dough'), 280, 110, d))
    if kind == 'tomato':
        lathe('sauce', [(1.56, .14), (1.48, .17), (.8, .155), (0, .155)], M('sauce'), 200, 60, lambda p, a, t: [p[0]*(1+fbm((math.cos(a)*2, math.sin(a)*2, 0), 1.5)*.12), p[1]*(1+fbm((math.cos(a)*2, math.sin(a)*2, 0), 1.5)*.12), p[2]+fbm(p, 4)*.05])
    P = []
    def spot(m, rmax=1.4):
        for _ in range(400):
            a = rnd.uniform(0, 6.28); q = rmax*math.sqrt(rnd.random()); x, y = q*math.cos(a), q*math.sin(a)
            if all((x-u)**2+(y-v)**2 > (m+w)**2*.8 for u, v, w in P): P.append((x, y, m)); return x, y
        return x, y
    for i in range(9): x, y = spot(.34); at(blob('moz', (.33, .3, .085), M('mozz' if kind == 'tomato' else 'cream'), .3, 1.3, 0, 72, i), (x, y, .19))
    if kind == 'tomato':
        for i in range(17): s = rnd.uniform(.15, .21); x, y = spot(s); at(blob('t', (s, s, s*.86), M('tomato_burnt'), .07, 1.6, 0, 64, i), (x, y, .17+s*.7), (rnd.uniform(0, 60), 0, rnd.uniform(0, 360)))
    else:
        for i in range(30): x, y = spot(.13); onion_ring((x, y, .24+.02*(i % 3)), rnd.uniform(.18, .4), (rnd.uniform(-14, 14), rnd.uniform(-14, 14), 0), 'onion_burnt', .032)
        for i in range(12): x, y = spot(.1); at(blob('m', (.2, .15, .07), M('mushroom'), .2, 1.4, .1, 40, i), (x, y, .26), (0, 0, rnd.uniform(0, 360)))
    for i in range(15): a = rnd.uniform(0, 6.28); q = rnd.uniform(.1, 1.35); leaf((q*math.cos(a), q*math.sin(a), .36), rnd.uniform(.26, .4), (rnd.uniform(-20, 20), rnd.uniform(-25, 5), rnd.uniform(0, 360)))
    smudge_salt(90, 1.4, .3)

def cob(loc, rot, seed):
    g = []; r0 = .36; n = 15; rows = 40; R = random.Random(seed)
    proto = [blob('kern', (.062, .078, .075), M(k), .06, 1.5, .55, 18, 1) for k in ('kernel', 'kernel_b')]
    root = bpy.data.objects.new('cob', None); bpy.context.collection.objects.link(root)
    core = tube('core', [(-1.75, 0, 0), (1.8, 0, 0)], .28, M('kernel'), 24); core.parent = root
    for i in range(rows):
        x = -1.72+i*.088; t = i/(rows-1); rr = r0*(1-.55*max(0, t-.7)**1.5*3)*(1-.25*max(0, .08-t)*10)
        for j in range(n):
            a = 2*math.pi*(j/n)+.02*math.sin(i*.5); c = fbm((x*1.3+seed, math.cos(a)*1.1, math.sin(a)*1.1), 1.6)
            k = bpy.data.objects.new('k', proto[1 if c > .10+R.uniform(-.06, .08) else 0].data); bpy.context.collection.objects.link(k); k.parent = root
            k.location = (x+R.uniform(-.006, .006), rr*math.cos(a), rr*math.sin(a)); k.rotation_euler = (a-math.pi/2, 0, 0); s = rr/r0*R.uniform(.94, 1.05); k.scale = (1, s, s)
    for i in range(9):
        a = i/9*6.28; h = sheet('husk', lambda u, v, a=a: (-1.6-u*1.5, (.3+.12*u-.3*u*u)*math.cos(a+(v-.5)*(1-u)*1.1), (.3+.12*u-.3*u*u)*math.sin(a+(v-.5)*(1-u)*1.1)+.06*math.sin(u*7+i)), M('husk'), 40, 12, .012); h.parent = root
    for p in proto: p.location = (0, 0, -50)
    at(root, loc, rot)

def corn():
    plate(2.0, 'plate_dark'); cob((.1, -.5, .52), (10, 0, 14), 1); cob((-.05, .45, .52), (80, 0, 9), 7); cob((.1, -.02, 1.1), (40, 0, -16), 13)
    herbs(46, (-1.2, 1.3), (-.8, .8), (.06, .12), rnd=rnd)
    lemon_half((1.45, -1.15, .3))

def fries():
    pr = [(0, 0), (.72, 0), (.76, .04), (.98, 1.5), (1.0, 1.52), (.96, 1.5), (.74, .08), (0, .06)]; lathe('cup', pr, M('plate_blue'), 128, 60, None, False)
    for i in range(130):
        a = rnd.uniform(0, 6.28); q = .72*math.sqrt(rnd.random()); L = rnd.uniform(.8, 1.35); b = rnd.uniform(-.25, .25); w = rnd.uniform(.055, .08)
        o = blob('fry', (w, w, L), M('fry'), .05, 2, .8, 24, i); [setattr(v.co, 'x', v.co.x+b*.12*(v.co.z/L)**2) for v in o.data.vertices]
        t = 26*q/.72; at(o, (q*.85*math.cos(a), q*.85*math.sin(a), 1.05+rnd.uniform(0, .32)-q*.12), (-t*math.sin(a)+rnd.uniform(-9, 9), t*math.cos(a)+rnd.uniform(-9, 9), rnd.uniform(0, 90)))
    for i in range(6): o = blob('fry', (.07, .07, rnd.uniform(.7, 1)), M('fry'), .05, 2, .8, 24, 200+i); at(o, (rnd.uniform(-1.7, 1.8), rnd.uniform(-1.5, -.9), .08), (90, 0, rnd.uniform(0, 180)))
    herbs(26, (-.6, .6), (-.6, .4), (.07, .13), rnd=rnd)

def tomatoes():
    lathe('bowl', [(0, 0), (.6, 0), (.9, .1), (1.5, .55), (1.62, .78), (1.58, .8), (1.42, .58), (.85, .2), (0, .15)], M('plate_dark'), 160, 80)
    lathe('feta', [(1.36, .5), (1.2, .52), (.9, .50), (.5, .45), (0, .45)], M('cream'), 220, 80, lambda p, a, t: [p[0], p[1], p[2]+.07*math.sin(a*1+math.hypot(p[0], p[1])*9)+fbm(p, 2.4)*.09])
    P = []
    for i in range(300):
        s = rnd.uniform(.2, .27); a = rnd.uniform(0, 6.28); q = 1.0*math.sqrt(rnd.random()); x, y = q*math.cos(a), q*math.sin(a)
        if all((x-u)**2+(y-v)**2 > (s+w)**2*.85 for u, v, w in P): P.append((x, y, s)); at(blob('t', (s, s, s*.9), M('tomato_burnt'), .06, 1.6, 0, 80, i), (x, y, .55+s*.8), (rnd.uniform(-70, 70), 0, rnd.uniform(0, 360)))
    for i in range(12): leaf((rnd.uniform(-.8, .8), rnd.uniform(-.8, .7), 1.03), rnd.uniform(.25, .38), (rnd.uniform(-20, 20), rnd.uniform(-25, 5), rnd.uniform(0, 360)))
    smudge_salt(110, 1.1, .98)

def cheesecake():
    plate(1.75, 'plate_blue'); A = math.radians(52); n = 40; H = 1.15; Rr = 1.9
    def solid(z0, z1, mk, g=0):
        pts = [(0, 0)]+[(Rr*math.cos(t), Rr*math.sin(t)) for t in np.linspace(-A/2, A/2, n)]; V = [(x, y, z0) for x, y in pts]+[(x, y, z1) for x, y in pts]; m = len(pts)
        F = [tuple(range(m))[::-1], tuple(range(m, 2*m))]+[(i, (i+1) % m, (i+1) % m+m, i+m) for i in range(m)]
        o = mesh('w', V, F, M(mk), smooth=False); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .022; r.use_smooth_shade = True
        sm = o.modifiers.new('sm', 'SMOOTH'); sm.iterations = 5; tx = bpy.data.textures.new('n', 'CLOUDS'); tx.noise_scale = .3; d = o.modifiers.new('d', 'DISPLACE'); d.texture = tx; d.strength = .07; return o
    for o in (solid(0, H, 'cake'), solid(H-.03, H+.075, 'burnt')): at(o, (-1.0, .28, .07), (0, 0, -26))
    o = bpy.data.objects.new
    pr = [(Rr*math.cos(t), Rr*math.sin(t)) for t in np.linspace(-A/2+.01, A/2-.01, 60)]
    def f(u, v): t = -A/2+.01+u*(A-.02); q = Rr+.02+fbm((t*4, v*2, 0), 2)*.05; return (q*math.cos(t), q*math.sin(t), .02+v*(H+.02))
    at(sheet('skin', f, M('burnt'), 80, 40, .05), (-1.0, .28, .07), (0, 0, -26))
    for i, (x, y) in enumerate(((-.55, -1.0), (-.95, -.75), (-.85, -1.15))): at(blob('b', (.16, .16, .15), M('tomato'), .03, 1, 0, 48, i), (x, y, .24))

def meringue():
    plate(1.65, 'plate_dark'); lathe('base', [(0, 0), (.85, 0), (.9, .04), (.88, .26), (.84, .3), (0, .3)], M('crumb'), 128, 40, lambda p, a, t: [p[0]*(1+fbm(p, 5)*.03), p[1]*(1+fbm(p, 5)*.03), p[2]]).location.z = .08
    k = H.Mat('mer'); n = k.math('ADD', k.math('MULTIPLY', k.noise(2.1, 8, .62), .8), k.math('MULTIPLY', k.noise(9, 8, .7), .25)); z = k.math('ADD', n, k.ramp(k.xyz()[2], .2, 1.9, -.05, .16)); c = k.mix(k.ramp(z, .50, .62), '#efe3cd', '#cf8f45'); c = k.mix(k.ramp(z, .60, .70), c, '#7a3c14'); c = k.mix(k.ramp(z, .70, .78), c, '#22100a'); k.set(color=c, rough=.55, sss=.3, srad=(.6, .5, .4), sscale=.08).bump(k.noise(22, 6, .6), .25, .015); m = k.m
    def d(p, a, t):
        q = 1+.16*(1-abs(math.sin((a*8+t*5.2)/2))**1.1*2)*(1-t*.6); w = .10*t*t; return [p[0]*q+w*math.cos(t*6), p[1]*q+w*math.sin(t*6), p[2]+.05*fbm(p, 1.5)]
    lathe('mer', [(0, 0), (.6, .0), (.9, .12), (.95, .4), (.78, .75), (.55, 1.05), (.3, 1.4), (.1, 1.68), (0, 1.8)], m, 320, 160, d).location.z = .36
    for i in range(9): a = i/9*6.28; at(blob('b', (.12, .12, .11), M('tomato'), .03, 1, 0, 40, i), (1.18*math.cos(a), 1.18*math.sin(a), .21))

def drink(kind):
    col = {'lemonade': ('#ffd95a', 1.0), 'blue': ('#2a4a8c', 2.1), 'berry': ('#e0284a', 1.8)}[kind]; Rr = .72; H = 2.35
    lathe('glass', [(0, 0), (Rr*.9, 0), (Rr*.96, .03), (Rr, .12), (Rr*1.06, H-.02), (Rr*1.045, H+.01), (Rr*1.02, H-.02), (Rr*.955, .2), (Rr*.9, .16), (0, .16)], M('glass'), 128, 60, None, False)
    lathe('liq', [(0, .165), (Rr*.9, .165), (Rr*.962, .21), (Rr*1.005, H*.8), (0, H*.8)], liquid('l', *col), 128, 40, None, False)
    for i, (x, y, z, r) in enumerate(((-.22, -.2, 1.62, 15), (.27, .1, 1.72, 50), (-.05, .28, 1.2, 30), (.2, -.26, 1.05, 70), (-.25, .05, .62, 10), (.05, -.05, 2.08, 25))): at(blob('ice', (.25, .25, .25), M('ice'), .03, 1, .86, 48, i), (x, y, z), (r, r*1.7, r*.6))
    if kind == 'berry':
        for i in range(5): at(blob('b', (.12,)*3, M('tomato'), .03, 1, 0, 40, i), (rnd.uniform(-.3, .3), rnd.uniform(-.4, 0), 2.1+.05*i))
    else: lemon_half((.62, -.15, H+.05), (72, 0, 25))
    for k in range(3): leaf((.12, .05, 2.05), .62, (0, -62-8*k, 20+k*95), 'herb')
    if kind != 'blue':
        for i in range(3): at(blob('b', (.3,)*3, M('lemon'), .03, 1.2, 0, 64, i), (-1.3+i*.25, .9+i*.7, .29)) if kind == 'lemonade' and i < 2 else None

# name: (build, bg, camera, look, lens)
LOW = dict(cam=(0, -11.6, 2.5), look=(0, 0, 1.0), lens=95); TOP = dict(cam=(0, -5.6, 7.2), look=(0, -.05, .2), lens=62); MID = dict(cam=(.6, -7.2, 4.9), look=(0, 0, .3), lens=50)
DISH = {
 'theory-burger': (lambda: burger(), OBSIDIAN, LOW), 'double-burn': (lambda: burger('double'), OBSIDIAN, dict(cam=(0, -11.8, 2.6), look=(0, 0, 1.2), lens=92)),
 'blue-flame-burger': (lambda: burger('blue'), OBSIDIAN, LOW), 'ember-mushroom': (lambda: burger('mushroom'), OBSIDIAN, dict(cam=(0, -11.8, 2.6), look=(0, 0, 1.2), lens=92)),
 'beef-kofta': (kofta, OBSIDIAN, MID), 'fire-chicken': (lambda: chunk_skewers('chicken'), OBSIDIAN, MID), 'halloumi-tomato': (lambda: chunk_skewers('halloumi'), OBSIDIAN, MID),
 'blistered-tomato-flatbread': (lambda: flatbread('tomato'), OBSIDIAN, TOP), 'burnt-onion-flatbread': (lambda: flatbread('onion'), OBSIDIAN, TOP),
 'fire-corn': (corn, OBSIDIAN, dict(cam=(.2, -7.4, 4.6), look=(-.1, 0, .5), lens=46)), 'skin-on-fries': (fries, OBSIDIAN, dict(cam=(0, -8.6, 3.0), look=(0, 0, 1.15), lens=72)), 'charred-tomatoes': (tomatoes, OBSIDIAN, dict(cam=(.4, -6.6, 5.0), look=(0, 0, .5), lens=60)),
 'burnt-cheesecake': (cheesecake, OBSIDIAN, dict(cam=(-1.2, -7.4, 3.0), look=(0, 0, .6), lens=72)), 'torched-meringue': (meringue, OBSIDIAN, dict(cam=(0, -8.2, 2.7), look=(0, 0, 1.0), lens=76)),
 'smoked-lemonade': (lambda: drink('lemonade'), OBSIDIAN, dict(cam=(0, -9.6, 2.2), look=(0, 0, 1.5), lens=78)), 'blue-flame-soda': (lambda: drink('blue'), OBSIDIAN, dict(cam=(0, -9.6, 2.2), look=(0, 0, 1.5), lens=78)),
 'burnt-berry-shrub': (lambda: drink('berry'), OBSIDIAN, dict(cam=(0, -9.6, 2.2), look=(0, 0, 1.5), lens=78)),
}
if __name__ == '__main__':
    for n in sys.argv[1:] or DISH:
        n, _, view = n.partition(':'); fn, bg, c = DISH[n]; rnd.seed(8); fresh(); fn(); c = dict(c)
        if view == 'b':  # tighter three-quarter detail
            v = Vector(c['cam'])-Vector(c['look']); v = Matrix.Rotation(math.radians(32), 3, 'Z') @ v; v.z *= .75; c['cam'] = tuple(Vector(c['look'])+v*.8); c['lens'] *= 1.45; c['dof'] = .24
        studio(bg, res=(int(1120*Q), int(1400*Q)), **c); shoot(f"{OUT}/{n}{'-b' if view else ''}.png", 40 if Q > .6 else 28)
