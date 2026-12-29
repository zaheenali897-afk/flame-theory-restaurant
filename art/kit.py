"""FLAME THEORY image kit: procedural food models, materials and studio for Blender Cycles (bpy)."""
import bpy, math, random
import numpy as np
from mathutils import noise, Vector, Matrix, Euler

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c) + (1,)

OBSIDIAN, CHARCOAL, IVORY = '#171715', '#29231f', '#d8ccb8'
PH = __import__('os').environ.get('PH', 'ph')  # Poly Haven downloads (CC0)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    s.cycles.samples = 64; s.cycles.use_denoising = True; s.cycles.adaptive_threshold = .05
    s.cycles.max_bounces = 10; s.cycles.diffuse_bounces = 3; s.cycles.glossy_bounces = 3; s.cycles.transparent_max_bounces = 8; s.cycles.transmission_bounces = 10
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = 1.0; s.cycles.sample_clamp_indirect = 4
    s.render.threads_mode = 'FIXED'; s.render.threads = int(__import__('os').environ.get('T', 16))
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    return s

def fbm(p, s=1., o=4):
    v = 0; a = .5; f = s
    for _ in range(o):
        v += a*noise.noise(Vector((p[0]*f, p[1]*f, p[2]*f))); a *= .5; f *= 2.03
    return v

def mesh(name, verts, faces, m=None, uvs=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if uvs is not None:
        l = me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for li in poly.loop_indices: l.data[li].uv = uvs[poly.index][li-poly.loop_start]
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    if m: me.materials.append(m)
    return ob

def spline(pts, n):
    """Catmull-Rom resample of a 2D profile."""
    P = [np.array(p, float) for p in pts]; P = [2*P[0]-P[1]] + P + [2*P[-1]-P[-2]]; out = []
    segs = len(P)-3
    for i in range(n):
        t = i/(n-1)*segs; k = min(int(t), segs-1); t -= k; a, b, c, d = P[k:k+4]
        out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return out

def lathe(name, profile, m, seg=128, rings=64, disp=None, smooth_profile=True):
    pr = spline(profile, rings) if smooth_profile else [np.array(p, float) for p in profile]
    n = len(pr); V = []; F = []; U = []
    for i, (r, z) in enumerate(pr):
        for j in range(seg):
            a = 2*math.pi*j/seg; r_ = max(r, .0005); p = [r_*math.cos(a), r_*math.sin(a), z]
            if disp: p = disp(p, a, i/(n-1))
            V.append(p)
    for i in range(n-1):
        for j in range(seg):
            k = (j+1) % seg; F.append((i*seg+j, i*seg+k, (i+1)*seg+k, (i+1)*seg+j))
            U.append(((j/seg, i/(n-1)), ((j+1)/seg, i/(n-1)), ((j+1)/seg, (i+1)/(n-1)), (j/seg, (i+1)/(n-1))))
    return mesh(name, V, F, m, U)

def blob(name, size, m, amp=.08, ns=2., boxy=0., seg=64, seed=0):
    """Rounded lump: superellipsoid + noise. boxy 0=sphere .. 1=cube."""
    V = []; F = []; e = 1-boxy*.78; n = seg//2
    sg = lambda x, q: math.copysign(abs(x)**q, x)
    for i in range(n+1):
        t = -math.pi/2+math.pi*i/n
        for j in range(seg):
            a = 2*math.pi*j/seg; ct, st = math.cos(t), math.sin(t)
            p = Vector((sg(ct, e)*sg(math.cos(a), e), sg(ct, e)*sg(math.sin(a), e), sg(st, e)))
            q = p*(1+amp*fbm(p+Vector((seed*7.3, seed*3.1, seed)), ns)*2)
            V.append((q.x*size[0], q.y*size[1], q.z*size[2]))
    for i in range(n):
        for j in range(seg):
            k = (j+1) % seg; F.append((i*seg+j, i*seg+k, (i+1)*seg+k, (i+1)*seg+j))
    return mesh(name, V, F, m)

def sheet(name, fn, m, nu=80, nv=80, thick=.03):
    V = [fn(i/(nu-1), j/(nv-1)) for i in range(nu) for j in range(nv)]; F = []; U = []
    for i in range(nu-1):
        for j in range(nv-1):
            F.append((i*nv+j, (i+1)*nv+j, (i+1)*nv+j+1, i*nv+j+1))
            U.append(((i/nu, j/nv), ((i+1)/nu, j/nv), ((i+1)/nu, (j+1)/nv), (i/nu, (j+1)/nv)))
    ob = mesh(name, V, F, m, U)
    s = ob.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; s.offset = 0
    if thick > .02:
        b = ob.modifiers.new('b', 'BEVEL'); b.width = thick*.35; b.segments = 3; b.limit_method = 'ANGLE'
    return ob

def tube(name, pts, r, m, seg=20, disp=None):
    V = []; F = []; pts = [Vector(p) for p in pts]; n = len(pts)
    for i, p in enumerate(pts):
        d = (pts[min(i+1, n-1)]-pts[max(i-1, 0)]).normalized()
        u = d.orthogonal().normalized() if i == 0 else (u-d*u.dot(d)).normalized(); w = d.cross(u)
        rr = r(i/(n-1)) if callable(r) else r
        for j in range(seg):
            a = 2*math.pi*j/seg; q = p+(u*math.cos(a)+w*math.sin(a))*rr
            if disp: q = q+(q-p).normalized()*disp(q)
            V.append(q[:])
    for i in range(n-1):
        for j in range(seg):
            k = (j+1) % seg; F.append((i*seg+j, i*seg+k, (i+1)*seg+k, (i+1)*seg+j))
    F += [tuple(range(seg))[::-1], tuple((n-1)*seg+j for j in range(seg))]
    return mesh(name, V, F, m)

# ---------- materials ----------
def food(name, a, b=None, scale=4, rough=.5, bump=.25, bscale=18, sss=0., sssr=(.3, .12, .06), char=0., chscale=3., chcol='#1a0d0a',
         marks=0., mdir=0, mfreq=3.2, coat=0., trans=0., ior=1.45, topbot=None, spec=.5, detail=8, bdist=.03):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    P = N.get('Principled BSDF'); tc = N.new('ShaderNodeTexCoord'); co = tc.outputs['Object']
    def noise_(s, d=8, r=.6):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = d; n.inputs['Roughness'].default_value = r; L.new(co, n.inputs['Vector']); return n.outputs['Fac']
    def ramp(f, lo, hi):
        r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = hi; r.interpolation_type = 'SMOOTHSTEP'; L.new(f, r.inputs['Value']); return r.outputs[0]
    def mix(f, c1, c2):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; i = x.inputs
        (L.new(f, i['Factor']) if not isinstance(f, float) else setattr(i['Factor'], 'default_value', f))
        for k, c in ((6, c1), (7, c2)):
            if isinstance(c, tuple): i[k].default_value = c
            else: L.new(c, i[k])
        return x.outputs[2]
    col = lin(a)
    if b: col = mix(ramp(noise_(scale, detail), .35, .68), lin(a), lin(b))
    if topbot:  # (color, zlo, zhi) blends to color below zlo
        sp = N.new('ShaderNodeSeparateXYZ'); L.new(co, sp.inputs[0]); ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'
        L.new(noise_(3), ad.inputs[0]); ad.inputs[1].default_value = .12; L.new(sp.outputs[2], ad.inputs[2])
        col = mix(ramp(ad.outputs[0], topbot[1]+.06, topbot[2]+.06), lin(topbot[0]), col)
    chf = None
    if char: chf = ramp(noise_(chscale, 10, .7), .67-char*.27, .75-char*.27); col = mix(chf, col, lin(chcol))
    if marks:
        w = N.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = mfreq; w.inputs['Distortion'].default_value = 1.2; w.inputs['Detail Scale'].default_value = 2
        w.bands_direction = ('X', 'Y')[mdir]; L.new(co, w.inputs['Vector']); mf = ramp(w.outputs['Fac'], 1-marks*.45, 1.0-marks*.12); col = mix(mf, col, lin('#170b08'))
    (setattr(P.inputs['Base Color'], 'default_value', col) if isinstance(col, tuple) else L.new(col, P.inputs['Base Color']))
    P.inputs['Roughness'].default_value = rough
    if rough > .15:
        rr = N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = rough*.65; rr.inputs['To Max'].default_value = min(1, rough*1.35); L.new(noise_(scale*2.3), rr.inputs['Value']); L.new(rr.outputs[0], P.inputs['Roughness'])
    if bump:
        bn = N.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = bump; bn.inputs['Distance'].default_value = bdist; L.new(noise_(bscale, 6), bn.inputs['Height']); L.new(bn.outputs[0], P.inputs['Normal'])
    P.inputs['Subsurface Weight'].default_value = sss; P.inputs['Subsurface Radius'].default_value = sssr; P.inputs['Subsurface Scale'].default_value = .25
    P.inputs['Coat Weight'].default_value = coat; P.inputs['Coat Roughness'].default_value = .08
    P.inputs['Transmission Weight'].default_value = trans; P.inputs['IOR'].default_value = ior; P.inputs['Specular IOR Level'].default_value = spec
    return m

def imgmat(name, arr, rough=.3, sss=.15, coat=.4, bump=.15):
    h, w, _ = arr.shape; im = bpy.data.images.new(name, w, h); px = np.ones((h, w, 4), np.float32); px[..., :3] = arr; im.pixels.foreach_set(px.ravel()); im.pack()
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; P = N['Principled BSDF']
    t = N.new('ShaderNodeTexImage'); t.image = im; L.new(t.outputs[0], P.inputs['Base Color'])
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .02; L.new(t.outputs[0], b.inputs['Height']); L.new(b.outputs[0], P.inputs['Normal'])
    P.inputs['Roughness'].default_value = rough; P.inputs['Subsurface Weight'].default_value = sss; P.inputs['Subsurface Scale'].default_value = .15; P.inputs['Coat Weight'].default_value = coat
    return m

_M = {}
def M(k):
    """Lazily built shared materials (cleared per scene)."""
    if k in _M: return _M[k]
    D = dict(
        bun=dict(a='#a8541c', b='#7d3410', scale=2.2, rough=.34, bump=.08, bscale=30, sss=.12, coat=.35, topbot=('#ecc48e', .02, .3)),
        crumb=dict(a='#eccb98', b='#c98d4c', scale=5, rough=.8, bump=.6, bscale=26, sss=.2, char=.32, chcol='#6b2f12'),
        seed=dict(a='#ecd2a0', b='#cf9f5c', scale=6, rough=.42, bump=.08, bscale=30, sss=.2),
        patty=dict(a='#4a2214', b='#2a110b', scale=7, rough=.42, bump=.9, bscale=16, coat=.35, char=.5, chscale=5, bdist=.05),
        cheddar=dict(a='#f2951b', b='#ee8a12', scale=1, rough=.26, bump=.03, sss=.35, sssr=(.6, .25, .05), coat=.35),
        bluecheese=dict(a='#f2efe6', b='#5b74ad', scale=5, rough=.4, bump=.4, sss=.3, coat=.15),
        lettuce=dict(a='#6d9a2a', b='#a9c950', scale=2.4, rough=.38, bump=.35, bscale=12, sss=.25, sssr=(.2, .5, .08), coat=.2),
        herb=dict(a='#2a5a1c', b='#3f7426', scale=4, rough=.46, bump=.5, bscale=22, sss=.15, sssr=(.1, .4, .05)),
        tomato=dict(a='#c41a0c', b='#a50f08', scale=1.4, rough=.14, bump=.02, sss=.3, sssr=(.6, .1, .04), coat=.8),
        tomato_burnt=dict(a='#bb1c0d', b='#8a0e08', scale=2, rough=.22, bump=.2, bscale=7, sss=.25, sssr=(.6, .1, .04), coat=.7, char=.55, chscale=2.6),
        pickle=dict(a='#7f8f2b', b='#59701c', scale=5, rough=.25, bump=.1, sss=.3, coat=.5),
        redonion=dict(a='#7d2250', b='#cf9ab4', scale=5, rough=.25, bump=.08, sss=.4, coat=.4),
        onion_burnt=dict(a='#a8652e', b='#6a2c30', scale=4, rough=.3, bump=.1, sss=.3, coat=.5, char=.55, chscale=3),
        kofta=dict(a='#6e3018', b='#48190d', scale=5, rough=.38, bump=.8, bscale=13, coat=.4, char=.55, chscale=3.4, bdist=.05),
        chicken=dict(a='#b0561f', b='#6f260b', scale=4.5, rough=.44, bump=.9, bscale=13, sss=.12, coat=.3, char=.72, chscale=3.6, bdist=.05),
        pepper=dict(a='#2f7a2a', b='#4d9433', scale=2, rough=.2, bump=.05, sss=.2, coat=.6, char=.45),
        halloumi=dict(a='#e4cfa0', b='#c48a44', scale=3, rough=.42, bump=.35, bscale=14, sss=.25, coat=.2, marks=.7, mfreq=1.7, char=.2, chcol='#9c5a22'),
        wood=dict(a='#c79b63', b='#a87842', scale=6, rough=.6, bump=.2),
        dough=dict(a='#dcae6c', b='#a9652a', scale=3.4, rough=.66, bump=.55, bscale=14, sss=.12, char=.62, chscale=3.4, chcol='#2a130a', bdist=.04),
        sauce=dict(a='#b52a10', b='#8c1a0a', scale=5, rough=.22, bump=.35, bscale=10, sss=.2, coat=.55),
        mozz=dict(a='#fbf4e4', b='#f0dcb4', scale=3, rough=.25, bump=.08, sss=.5, coat=.45, char=.18, chcol='#a4622a'),
        cream=dict(a='#fdf8ec', rough=.32, bump=.05, bscale=5, sss=.5, coat=.2),
        kernel=dict(a='#e0a326', b='#c67c12', scale=1.6, rough=.2, bump=0, sss=.4, sssr=(.6, .3, .05), coat=.6),
        kernel_b=dict(a='#4a2009', b='#160a06', scale=2, rough=.35, bump=.1, coat=.5),
        husk=dict(a='#b9bd6a', b='#8c9a45', scale=3, rough=.55, bump=.4, bscale=30, sss=.2),
        fry=dict(a='#e3a13c', b='#c9771f', scale=2.4, rough=.42, bump=.3, bscale=20, sss=.25, coat=.15, char=.2, chcol='#7a3a12'),
        cake=dict(a='#efd096', b='#dfae66', scale=3, rough=.6, bump=.5, bscale=30, sss=.3),
        burnt=dict(a='#7a3714', b='#2e1008', scale=2.4, rough=.42, bump=.25, bscale=8, coat=.2),
        meringue=dict(a='#fffaf0', b='#fdf3e2', scale=2, rough=.42, bump=.04, sss=.4),
        mushroom=dict(a='#6b4327', b='#3c2113', scale=3, rough=.32, bump=.3, bscale=14, coat=.5, char=.35, sss=.1),
        lemon=dict(a='#d9a81e', b='#c08a14', scale=2, rough=.4, bump=.5, bscale=30, sss=.2, coat=.2),
        salt=dict(a='#ffffff', rough=.15, bump=0, sss=.3, trans=.3),
        ash=dict(a='#1a1514', b='#3a3230', scale=3, rough=.85, bump=.8, bscale=8),
        plate=dict(a=IVORY, b='#c3b59e', scale=9, rough=.38, bump=.12, bscale=22, coat=.25),
        plate_dark=dict(a='#25211e', b='#171513', scale=7, rough=.42, bump=.2, bscale=20, coat=.2),
        plate_blue=dict(a='#3a312b', b='#262019', scale=7, rough=.45, bump=.2, bscale=20, coat=.15),
        paper=dict(a=IVORY, rough=.8, bump=.1, bscale=4),
        steel=None, glass=None, ice=None, ember=None)
    if k == 'glass' or k == 'ice':
        m = food(k, '#ffffff', rough=.0 if k == 'glass' else .06, bump=0 if k == 'glass' else .25, bscale=2.2, trans=1, ior=1.45 if k == 'glass' else 1.31)
    elif k == 'steel':
        m = food(k, '#c9c9cc', rough=.22, bump=.02); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1
    elif k == 'ember':
        m = bpy.data.materials.new(k); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; P = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord')
        P.inputs['Base Color'].default_value = lin('#141010'); P.inputs['Roughness'].default_value = .9
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.6; n.inputs['Detail'].default_value = 12; n.inputs['Roughness'].default_value = .68; L.new(tc.outputs['Object'], n.inputs[0])
        r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .46; e[0].color = (0, 0, 0, 1); e[1].position = .78; e[1].color = lin('#ffb45e'); x = e.new(.6); x.color = lin('#4a1003'); x = e.new(.69); x.color = lin('#d8500f')
        L.new(n.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], P.inputs['Emission Color']); P.inputs['Emission Strength'].default_value = 1.7
        b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = .1; L.new(n.outputs['Fac'], b.inputs['Height']); L.new(b.outputs[0], P.inputs['Normal'])
    else: m = food(k, **D[k])
    _M[k] = m; return m

def liquid(name, c, dens=1.6):
    return food(name, c, rough=.06, bump=0, sss=.25, trans=.62, ior=1.2, coat=.3)

# ---------- textures ----------
def tomato_tex(n=768):
    y, x = np.mgrid[0:n, 0:n]/(n-1)*2-1; r = np.hypot(x, y); a = np.arctan2(y, x); rng = np.random.default_rng(4); out = np.zeros((n, n, 3))
    f = np.array(lin('#cf2a17')[:3]); g = np.array(lin('#e8573a')[:3]); k = np.array(lin('#a51509')[:3]); s = np.array(lin('#f0c777')[:3])
    out[:] = f; w = np.abs(np.sin(a*2.5+.35*np.sin(3*a)+.2*r)); ch = (w > .34) & (r > .24+.05*np.sin(5*a)) & (r < .80+.02*np.sin(9*a))
    soft = np.clip((w-.3)/.22, 0, 1)*np.clip((r-.2)/.1, 0, 1)*np.clip((.84-r)/.07, 0, 1)
    out = out*(1-soft[..., None])+k*soft[..., None]
    core = np.clip((.2-r)/.12, 0, 1)[..., None]; out = out*(1-core*.6)+g*core*.6
    for _ in range(70):
        t = rng.uniform(0, 2*np.pi); q = rng.uniform(.42, .72)
        if abs(np.sin(t*2.5+.35*np.sin(3*t)+.2*q)) < .55: continue
        dx, dy = x-q*np.cos(t), y-q*np.sin(t); u = dx*np.cos(t)+dy*np.sin(t); v = -dx*np.sin(t)+dy*np.cos(t)
        e = np.clip(1.4-np.hypot(u/.055, v/.03), 0, 1)[..., None]; out = out*(1-e*.85)+s*e*.85
    rim = np.clip((r-.93)/.05, 0, 1)[..., None]; out = out*(1-rim)+np.array(lin('#a80f07')[:3])*rim
    return out*(1+.12*(rng.random((n, n, 1))-.5))

# ---------- components ----------
def at(ob, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    ob.location = loc; ob.rotation_euler = Euler([math.radians(r) for r in rot]); ob.scale = (s,)*3 if isinstance(s, (int, float)) else s; return ob

def bun_top(z=0, seeds=170, r=1.12):
    pr = [(.0, .02), (.7, .0), (1.0, .0), (1.1, .1), (1.09, .26), (.98, .48), (.76, .66), (.42, .77), (0, .8)]
    pr = [(a*r/1.1, b) for a, b in pr]
    def d(p, a, t): n = fbm(p, 1.1, 3)*.09; return [p[0]*(1+n), p[1]*(1+n), p[2]*(1+n*1.2)]
    ob = [at(lathe('bun_top', pr, M('bun'), 144, 72, d), (0, 0, z))]
    rnd = random.Random(3); n = 0; bpy.context.view_layer.update(); placed = []
    while n < seeds:
        a = rnd.uniform(0, 2*math.pi); q = math.sqrt(rnd.uniform(0, .72))*r
        if any((q*math.cos(a)-b[0])**2+(q*math.sin(a)-b[1])**2 < .0062 for b in placed): n += .2; continue
        hit, loc, nor, _ = ob[0].ray_cast(Vector((q*math.cos(a), q*math.sin(a), 3)), Vector((0, 0, -1)))
        n += 1
        if not hit: continue
        placed.append((q*math.cos(a), q*math.sin(a)))
        s = blob('seed', (.052, .032, .017), M('seed'), 0, seg=12); s.rotation_mode = 'QUATERNION'
        s.rotation_quaternion = nor.to_track_quat('Z', 'Y') @ Euler((0, 0, rnd.uniform(0, 6.28))).to_quaternion(); s.location = loc+nor*.006+Vector((0, 0, z)); ob.append(s)
    return ob

def bun_bot(z=0, r=1.1):
    pr = [(0, 0), (.75, 0), (1.0, .03), (1.08, .15), (1.06, .27), (1.0, .315), (.9, .31), (.4, .32), (0, .32)]
    def d(p, a, t): n = fbm(p, 1.3, 3)*.07; return [p[0]*(1+n), p[1]*(1+n), p[2]+(fbm(p, 9, 3)*.03 if t > .8 else 0)]
    m = food('bunb', '#a8541c', '#8a3d14', 2.2, .4, .08, 30, .12, coat=.25); 
    return [at(lathe('bun_bottom', pr, m, 128, 56, d), (0, 0, z))]

def patty(z=0, r=1.13, h=.3, mk='patty', seed=0):
    pr = [(0, 0), (.8*r, 0), (.96*r, .05), (r, h*.5), (.96*r, h-.05), (.82*r, h), (0, h)]
    def d(p, a, t):
        q = Vector((p[0]+seed*5, p[1], p[2])); c = noise.cell_vector(q*0)*0 if 0 else None
        v = noise.voronoi(q*5.5)[0][0]; n = fbm(q, 2.2, 4)*.13-(v-.35)*.10; e = fbm(q, 6, 3)*.05
        return [p[0]*(1+n), p[1]*(1+n), p[2]+(n*.45+e)*(1 if .1 < t else .2)]
    return [at(lathe('patty', pr, M(mk), 260, 130, d), (0, 0, z))]

def cheese(z=0, mk='cheddar', half=1.0, rot=20, R=.86, drop=1.0):
    def f(u, v):
        x, y = (u*2-1)*half, (v*2-1)*half; q = math.hypot(x, y); o = max(0, q-R); k = min(1, o*2.2)
        sc = 1-.35*o*drop; return (x*sc, y*sc, -drop*(o**1.35)*1.15+.012*fbm((x, y, 0), 2))
    return [at(sheet('cheese', f, M(mk), 90, 90, .05), (0, 0, z), (0, 0, rot))]

def lettuce(z=0, r=1.24, seed=0, amp=1.):
    def f(u, v):
        q = .1+u*.9; a = v*2*math.pi*1.0; w = u**3
        rr = r*q*(1+.1*fbm((math.cos(a)*2+seed, math.sin(a)*2, 0), 1)+.05*w*math.sin(a*17+seed))
        am = .55+1.1*abs(fbm((math.cos(a)*2, math.sin(a)*2, seed+9), 1.2))*2; zz = amp*w*am*(.08*math.sin(a*13+seed+4*fbm((math.cos(a)*2, math.sin(a)*2, seed), 1))+.06*math.sin(a*31+2*seed+u*3)+.16*fbm((math.cos(a)*3, math.sin(a)*3, u*2+seed), 1.6))-.10*w+.03*fbm((rr*math.cos(a)*4, rr*math.sin(a)*4, seed), 1.5)
        return (rr*math.cos(a), rr*math.sin(a), zz)
    return [at(sheet('lettuce', f, M('lettuce'), 60, 420, .014), (0, 0, z))]

def tomato_slice(loc, r=.58, rot=(0, 0, 0)):
    if 'tslice' not in _M: _M['tslice'] = imgmat('tslice', tomato_tex())
    n = 72; h = .085; V = []; F = []; U = []; R = [(0, h), (.5, h), (.93, h), (.985, h*.8), (1, h*.5), (.985, h*.2), (.93, 0), (.5, 0), (0, 0)]
    for q, z in R:
        for j in range(n): a = 2*math.pi*j/n; V.append((max(q, .001)*r*math.cos(a), max(q, .001)*r*math.sin(a), z))
    uv = lambda v: (v[0]/r*.5+.5, v[1]/r*.5+.5)
    for i in range(len(R)-1):
        for j in range(n):
            k = (j+1) % n; f = (i*n+j, (i+1)*n+j, (i+1)*n+k, i*n+k); F.append(f); U.append([uv(V[x]) for x in f])
    return [at(mesh('tomato', V, F, _M['tslice'], U), loc, rot)]

def onion_ring(loc, r=.5, rot=(0, 0, 0), mk='redonion', w=.05):
    pts = [(r*math.cos(t), r*math.sin(t)*(.94), .012*math.sin(3*t)) for t in np.linspace(0, 2*math.pi*.999, 90)]
    return [at(tube('onion', pts, w, M(mk), 14), loc, rot, (1, 1, 1.25))]

def leaf(loc, size=.3, rot=(0, 0, 0), mk='herb'):
    def f(u, v):
        x = u; w = math.sin(math.pi*min(1, u**.75))*.42*(v*2-1); return (x*size, w*size, size*(.14*math.sin(u*3)+.5*w*w-.02*abs(math.sin(u*16))*(abs(v-.5))))
    return [at(sheet('leaf', f, M(mk), 30, 16, .008), loc, rot)]

def plate(r=1.7, mk='plate', z=0, deep=.0):
    pr = [(0, .04), (.6*r, .04), (.72*r, .06+deep*.3), (.86*r, .12+deep), (r, .17+deep), (r*1.005, .15+deep), (.85*r, .07+deep*.8), (.6*r, 0), (0, 0)]
    return [at(lathe('plate', pr, M(mk), 160, 90), (0, 0, z))]

def ground(x, y, top=4):
    """Height of whatever is under (x, y), so garnish rests on food instead of floating."""
    dg = bpy.context.evaluated_depsgraph_get(); hit, loc, nor, *_ = bpy.context.scene.ray_cast(dg, Vector((x, y, top)), Vector((0, 0, -1))); return loc.z if hit else 0

def herbs(n, x, y, size=(.16, .28), mk='herb', rnd=random):
    spots = [(rnd.uniform(*x), rnd.uniform(*y)) for _ in range(n)]; zs = [ground(*p) for p in spots]
    for (a, b), z in zip(spots, zs): leaf((a, b, z+.02), rnd.uniform(*size), (rnd.uniform(-20, 20), rnd.uniform(-28, 6), rnd.uniform(0, 360)), mk)

def smudge_salt(n, r, z, seed=1):
    rnd = random.Random(seed)
    for _ in range(n):
        a = rnd.uniform(0, 6.28); q = r*math.sqrt(rnd.random()); s = rnd.uniform(.008, .02); at(blob('salt', (s, s, s*.6), M('salt'), 0, boxy=.8, seg=8), (q*math.cos(a), q*math.sin(a), ground(q*math.cos(a), q*math.sin(a))+.005), (rnd.uniform(0, 90),)*3)

# ---------- studio ----------
def studio(bg=OBSIDIAN, cam=(0, -7.2, 2.6), look=(0, 0, .75), lens=70, res=(1200, 1500), key=(-4.2, 2.6, 4.6), keyp=520, size=2.4, fill=.10, dof=.42, fire=1.):
    """Low-key food photography: dark stone, one big soft window from behind, firelight on the other side."""
    s = bpy.context.scene; _s = 40; m = bpy.data.materials.new('stone'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; P = N['Principled BSDF']; tc = N.new('ShaderNodeTexCoord')
    def tex(sc, d, r): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = d; n.inputs['Roughness'].default_value = r; n.inputs['Distortion'].default_value = .4; L.new(tc.outputs['Object'], n.inputs['Vector']); return n.outputs['Fac']
    a = tex(.7, 10, .62); x = N.new('ShaderNodeValToRGB'); e = x.color_ramp.elements; c = lin(bg); e[0].position = .32; e[0].color = tuple(v*.55 for v in c[:3])+(1,); e[1].position = .72; e[1].color = tuple(v*1.9 for v in c[:3])+(1,); L.new(a, x.inputs[0]); L.new(x.outputs[0], P.inputs['Base Color'])
    rr = N.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = .30; rr.inputs['To Max'].default_value = .72; L.new(tex(1.6, 8, .6), rr.inputs['Value']); L.new(rr.outputs[0], P.inputs['Roughness'])
    b1 = N.new('ShaderNodeBump'); b1.inputs['Strength'].default_value = .5; b1.inputs['Distance'].default_value = .06; L.new(a, b1.inputs['Height']); b2 = N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value = .35; b2.inputs['Distance'].default_value = .012; L.new(tex(16, 8, .7), b2.inputs['Height']); L.new(b1.outputs[0], b2.inputs['Normal']); L.new(b2.outputs[0], P.inputs['Normal'])
    mesh('ground', [(-_s, -_s, 0), (_s, -_s, 0), (_s, _s, 0), (-_s, _s, 0)], [(0, 1, 2, 3)], m)
    def area(loc, p, sz, c, t=look):
        d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.energy = p; d.size, d.size_y = sz if isinstance(sz, tuple) else (sz, sz); d.color = lin(c)[:3]; o = bpy.data.objects.new('a', d); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(t)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
    area(key, keyp, (size, size*1.3), '#fff0df'); area((-3.8, -5.6, 3.4), keyp*.30, 2.6, '#ffe9d2'); area((4.8, 1.6, 1.5), 330*fire, (1.2, 3), '#ff7a30'); area((3.6, -5.5, 1.2), 45*fire, 3, '#ff9650')
    N = s.world.node_tree.nodes; e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(__import__('os').path.abspath(f'{PH}/studio_small_01.hdr')); s.world.node_tree.links.new(e.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = fill
    lp = N.new('ShaderNodeLightPath'); mx = N.new('ShaderNodeMixShader'); dk = N.new('ShaderNodeBackground'); dk.inputs[0].default_value = lin('#151210'); wl = s.world.node_tree.links; wl.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); wl.new(N['Background'].outputs[0], mx.inputs[1]); wl.new(dk.outputs[0], mx.inputs[2]); wl.new(mx.outputs[0], N['World Output'].inputs[0])
    cd = bpy.data.cameras.new('c'); cd.lens = lens; co = bpy.data.objects.new('c', cd); bpy.context.collection.objects.link(co); co.location = cam; co.rotation_euler = (Vector(look)-Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); s.camera = co
    if dof: cd.dof.use_dof = True; cd.dof.focus_distance = (Vector(cam)-Vector(look)).length-.8; cd.dof.aperture_fstop = dof
    s.render.resolution_x, s.render.resolution_y = res; return co

def shoot(path, samples=None):
    s = bpy.context.scene
    if samples: s.cycles.samples = samples
    s.render.image_settings.file_format = 'PNG'; s.render.filepath = path; bpy.ops.render.render(write_still=True)

def fresh(): _M.clear(); return reset()
