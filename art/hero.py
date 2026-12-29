"""The hero burger, path traced. Bun: Poly Haven "Hamburger Buns" photoscan (CC0). Everything else is modelled here.
Every frame is rendered twice, once under studio light and once under firelight only, so the site can flicker the fire on the food.
  PH=<folder of Poly Haven downloads> OUT=<dir> python3 hero.py still 0 60 | seq <first> <last> <step> [key|fire]"""
import bpy, math, os, sys, json, random
import numpy as np
from mathutils import Vector, noise, Euler
PH = os.environ.get('PH', 'ph'); OUT = os.environ.get('OUT', 'out'); Q = float(os.environ.get('Q', 1)); SPP = int(os.environ.get('SPP', 48))
RES = (800, 1000)
R = random.Random(11)
lin = lambda h: tuple((c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2], 16)/255 for i in (1, 3, 5)))+(1,)
def fbm(p, s=1., o=4):
    v = 0; a = .5
    for _ in range(o): v += a*noise.noise(Vector(p)*s); a *= .5; s *= 2.03
    return v

# ---------- a small node language ----------
class Mat:
    def __init__(m, name):
        m.m = bpy.data.materials.new(name); m.m.use_nodes = True; m.N = m.m.node_tree.nodes; m.L = m.m.node_tree.links; m.P = m.N['Principled BSDF']; m.out = m.N['Material Output']
        m.co = m.N.new('ShaderNodeTexCoord').outputs['Object']; m.m.displacement_method = 'BOTH'
    def put(m, sock, v):
        if isinstance(v, bpy.types.NodeSocket): m.L.new(v, sock)
        elif isinstance(v, str): sock.default_value = lin(v)
        else: sock.default_value = v
    def noise(m, s, d=6, r=.55, dist=0., co=None):
        n = m.N.new('ShaderNodeTexNoise'); m.L.new(co or m.co, n.inputs['Vector']); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = d; n.inputs['Roughness'].default_value = r; n.inputs['Distortion'].default_value = dist; return n.outputs['Fac']
    def vor(m, s, feature='F1', out='Distance', co=None, rnd=1.):
        n = m.N.new('ShaderNodeTexVoronoi'); n.feature = feature; m.L.new(co or m.co, n.inputs['Vector']); n.inputs['Scale'].default_value = s; n.inputs['Randomness'].default_value = rnd
        if feature == 'SMOOTH_F1': n.inputs['Smoothness'].default_value = .35
        return n.outputs[out]
    def warp(m, s, amt):
        n = m.N.new('ShaderNodeTexNoise'); m.L.new(m.co, n.inputs['Vector']); n.inputs['Scale'].default_value = s
        a = m.N.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; m.L.new(n.outputs['Color'], a.inputs[0]); a.inputs[1].default_value = (amt,)*3; m.L.new(m.co, a.inputs[2]); return a.outputs[0]
    def ramp(m, f, lo, hi, a=0., b=1.):
        r = m.N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; m.put(r.inputs['Value'], f)
        for k, v in (('From Min', lo), ('From Max', hi), ('To Min', a), ('To Max', b)): r.inputs[k].default_value = v
        return r.outputs[0]
    def mix(m, f, a, b, mode='MIX'):
        x = m.N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode; m.put(x.inputs['Factor'], f); m.put(x.inputs[6], a); m.put(x.inputs[7], b); return x.outputs[2]
    def math(m, op, a, b=0., c=0.):
        x = m.N.new('ShaderNodeMath'); x.operation = op
        for i, v in enumerate((a, b, c)): m.put(x.inputs[i], v)
        return x.outputs[0]
    def xyz(m): s = m.N.new('ShaderNodeSeparateXYZ'); m.L.new(m.co, s.inputs[0]); return s.outputs
    def attr(m, n): a = m.N.new('ShaderNodeAttribute'); a.attribute_name = n; return a.outputs['Fac']
    def img(m, f, data=False):
        t = m.N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(f), check_existing=True); t.interpolation = 'Cubic'
        if data: t.image.colorspace_settings.name = 'Non-Color'
        return t.outputs[0]
    def set(m, **k):
        names = dict(color='Base Color', rough='Roughness', sss='Subsurface Weight', srad='Subsurface Radius', sscale='Subsurface Scale', coat='Coat Weight', crough='Coat Roughness', trans='Transmission Weight', ior='IOR', spec='Specular IOR Level', normal='Normal', alpha='Alpha')
        for a, v in k.items(): m.put(m.P.inputs[names[a]], v)
        return m
    def bump(m, h, strength=.5, dist=.01): b = m.N.new('ShaderNodeBump'); m.put(b.inputs['Height'], h); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist; m.put(m.P.inputs['Normal'], b.outputs[0]); return m
    def disp(m, h, scale, mid=.5): d = m.N.new('ShaderNodeDisplacement'); m.put(d.inputs['Height'], h); d.inputs['Scale'].default_value = scale; d.inputs['Midlevel'].default_value = mid; m.L.new(d.outputs[0], m.out.inputs['Displacement']); return m

def mesh(name, V, F, mat, attrs=None, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], F); me.update(); me.materials.append(mat.m); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    for k, v in (attrs or {}).items(): a = me.attributes.new(k, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(v, np.float32).ravel())
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def grid(nu, nv, closed=True):
    return [(i*nv+j, (i+1)*nv+j, (i+1)*nv+(j+1) % nv, i*nv+(j+1) % nv) for i in range(nu-1) for j in range(nv if closed else nv-1)]
def subd(o, n, simple=False): s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = n; s.subdivision_type = 'SIMPLE' if simple else 'CATMULL_CLARK'; return o

# ---------- ingredients ----------
def buns():
    """One real, scanned bun, sliced and toasted."""
    bpy.ops.import_scene.gltf(filepath=f'{PH}/hamburger_buns/hamburger_buns.gltf')
    src = bpy.data.objects['hamburger_buns_02']
    for o in list(bpy.data.objects):
        if o.name.startswith('hamburger_buns') and o is not src: bpy.data.objects.remove(o)
    src.parent = None; sx = 2.3/src.dimensions.x; sy = 2.24/src.dimensions.y; sz = 1.5/src.dimensions.z
    co = np.empty(len(src.data.vertices)*3); src.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    if abs(np.ptp(co[:, 2])-src.dimensions.z) > 1e-3: co = np.stack([co[:, 0], -co[:, 2], co[:, 1]], 1)
    lo, hi = co.min(0), co.max(0); co = (co-(lo+hi)/2*np.array([1, 1, 0])-np.array([0, 0, lo[2]]))*np.array([sx, sy, sz])
    # The scan slumped under its neighbours: ease the silhouette towards a round, risen dome.
    q = np.sqrt((co[:, 0]/1.15)**2+(co[:, 1]/1.13)**2+((co[:, 2]-.52)/np.where(co[:, 2] > .52, .96, .56))**2); f = np.maximum(q, .3)**-.62; co = np.stack([co[:, 0]*f, co[:, 1]*f, .52+(co[:, 2]-.52)*f], 1)
    src.matrix_world.identity(); src.location = (0, 0, 0); src.rotation_mode = 'XYZ'; src.rotation_euler = (0, 0, 0); src.scale = (1, 1, 1)
    src.data.vertices.foreach_set('co', co.ravel()); src.data.update()
    # Toast the crust: the scan's own colour, taken towards a deep oven brown, darkest on top.
    c = Mat('crust'); t = f'{PH}/hamburger_buns/textures/hamburger_buns_'
    base = c.img(t+'diff_4k.jpg'); g = c.N.new('ShaderNodeGamma'); c.L.new(base, g.inputs[0]); g.inputs[1].default_value = 1.35
    z = c.xyz()[2]; heat = c.math('ADD', c.ramp(z, .45, 1.5), c.math('MULTIPLY', c.noise(1.6, 5), .55)); toast = c.mix(c.ramp(heat, .35, 1.3), '#f7c28a', '#96441a')
    col = c.mix(1., g.outputs[0], toast, 'MULTIPLY'); col = c.mix(c.ramp(c.noise(2.7, 9, .68), .52, .74, 0, .7), col, '#34130a')
    nm = c.N.new('ShaderNodeNormalMap'); c.L.new(c.img(t+'nor_gl_4k.jpg', True), nm.inputs['Color']); nm.inputs['Strength'].default_value = 1.25
    b = c.N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .35; b.inputs['Distance'].default_value = .012; c.L.new(c.noise(34, 5, .7), b.inputs['Height']); c.L.new(nm.outputs[0], b.inputs['Normal'])
    c.set(color=col, rough=c.ramp(c.noise(5, 6), .3, .7, .38, .66), normal=b.outputs[0], sss=.12, srad=(.5, .25, .1), sscale=.12, coat=.12, crough=.35)
    m = Mat('crumb'); w = m.warp(5, .12); holes = m.math('MINIMUM', m.ramp(m.vor(9, 'SMOOTH_F1', co=w), .08, .5), m.math('ADD', m.ramp(m.vor(24, 'SMOOTH_F1', co=w), .05, .5), .25))
    x = m.xyz(); r = m.math('SQRT', m.math('ADD', m.math('MULTIPLY', x[0], x[0]), m.math('MULTIPLY', x[1], x[1])))
    char = m.math('ADD', m.ramp(r, .45, 1.12, 0, .55), m.math('MULTIPLY', m.noise(2.3, 8, .65), .75)); col = m.mix(m.ramp(char, .38, .72), '#e9c78f', '#b06a2c'); col = m.mix(m.ramp(char, .74, .98), col, '#3a190a')
    m.set(color=m.mix(m.ramp(holes, 0, .5), '#9a6130', col), rough=.82, sss=.25, srad=(.6, .35, .15), sscale=.1).disp(holes, .05, 1.)
    import bmesh
    md = src.modifiers.new('s', 'SUBSURF'); md.levels = 2; dg = bpy.context.evaluated_depsgraph_get(); src.data = bpy.data.meshes.new_from_object(src.evaluated_get(dg)); src.modifiers.clear()
    cut = .54; out = []
    for top in (True, False):
        o = src.copy(); o.data = src.data.copy(); bpy.context.collection.objects.link(o); o.name = 'bun_top' if top else 'bun_bottom'
        o.data.materials.clear(); o.data.materials.append(c.m)
        bm = bmesh.new(); bm.from_mesh(o.data)
        rs = bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, 0, cut), plane_no=(0, 0, 1), clear_inner=top, clear_outer=not top)
        rim = sorted([v.co.copy() for v in rs['geom_cut'] if isinstance(v, bmesh.types.BMVert)], key=lambda p: math.atan2(p.y, p.x)); bm.to_mesh(o.data); bm.free(); o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons))
        # cut face: rings shrunk from the real outline
        ang = np.unwrap([math.atan2(p.y, p.x) for p in rim]); rad = np.array([math.hypot(p.x, p.y) for p in rim]); n = 420; A = np.linspace(-math.pi, math.pi, n, endpoint=False); RR = np.interp(A, ang, rad, period=2*math.pi)
        s = -1 if top else 1; k = 110; V = []
        for i in range(k):
            u = i/(k-1); e = u if u < .97 else .97+(u-.97)
            for a, q in zip(A, RR): V.append((q*e*math.cos(a)*1.002, q*e*math.sin(a)*1.002, cut+s*(.022*(1-max(0, (u-.93)/.07)**2)+.02*fbm((q*e*math.cos(a), q*e*math.sin(a), 3), 1.6))))
        F = grid(k, n); F = [f[::-1] for f in F] if top else F
        f = mesh('face', V, F, m); f.parent = o
        if top: 
            for q in (o, f): 
                d = q.data; v = np.empty(len(d.vertices)*3); d.vertices.foreach_get('co', v); v = v.reshape(-1, 3); v[:, 2] -= cut; d.vertices.foreach_set('co', v.ravel()); d.update()
        out.append(o)
    bpy.data.objects.remove(src); return out

def patty():
    """Coarse-ground beef: a hand-pressed disc, broken up by true displacement, seared dark with rendered fat."""
    nr, na = 260, 900; pr = [(0, 0), (.55, -.01), (.92, .0), (1.08, .06), (1.15, .17), (1.12, .29), (1.0, .37), (.7, .385), (0, .37)]
    t = np.linspace(0, len(pr)-1, nr); P = np.array(pr); rr = np.interp(t, range(len(pr)), P[:, 0]); zz = np.interp(t, range(len(pr)), P[:, 1])
    for _ in range(14): rr[1:-1] = (rr[:-2]+2*rr[1:-1]+rr[2:])/4; zz[1:-1] = (zz[:-2]+2*zz[1:-1]+zz[2:])/4
    A = np.linspace(0, 2*math.pi, na, endpoint=False); wob = np.array([1+.10*fbm((math.cos(a)*1.4, math.sin(a)*1.4, 2), 1.3) + .05*fbm((math.cos(a)*4, math.sin(a)*4, 5), 1.2) for a in A])
    V = [(r*w*math.cos(a), r*w*math.sin(a), z+.05*r*math.sin(a*2+.6)*(.5 if z > .2 else 0)) for r, z in zip(rr, zz) for a, w in zip(A, wob)]
    return mesh('patty', V, grid(nr, na), beef())

def beef(k=1., depth=.10):
    m = Mat('beef'); w = m.warp(3.2, .22); w2 = m.warp(9, .06)
    big = m.vor(5.2*k, 'SMOOTH_F1', co=w); mid = m.vor(11.5*k, 'SMOOTH_F1', co=w); fine = m.vor(27*k, 'F1', co=w2); n = m.noise(46*k, 5, .65)
    h = m.math('ADD', m.math('MULTIPLY', m.ramp(big, 0, .62, 1, 0), .5), m.math('MULTIPLY', m.ramp(mid, 0, .6, 1, 0), .34)); h = m.math('ADD', h, m.math('MULTIPLY', m.ramp(fine, 0, .6, 1, 0), .13)); h = m.math('ADD', h, m.math('MULTIPLY', n, .07))
    m.disp(h, depth, .62)
    col = m.mix(m.ramp(m.noise(6, 6, .6), .35, .68), '#8a4e30', '#5e2f1a'); col = m.mix(m.ramp(h, .18, .55, .85, 0), col, '#2a120a')      # crevices
    col = m.mix(m.ramp(m.vor(8.5, out='Color', co=w), .80, .9, 0, .5), col, '#8d5a3a')                                                  # paler crumbs
    sear = m.math('MULTIPLY', m.ramp(m.noise(2.1, 9, .7), .44, .64), m.ramp(h, .5, .9, 0, .8)); col = m.mix(sear, col, '#1c0d07')
    fat = m.noise(7.5, 5, .6)
    m.set(color=col, rough=m.ramp(fat, .38, .62, .62, .22), spec=.55, sss=.08, srad=(.6, .2, .1), sscale=.06, coat=m.ramp(fat, .48, .62, 0, .75), crough=.12)
    return m

def cheese(tone=('#d97f16', '#c96a0c'), veins=None):
    """A square slice softened over the patty: rounded corners, slumped where nothing holds it up."""
    n = 220; V = []; h = 1.17
    for i in range(n):
        for j in range(n):
            u, v = i/(n-1)*2-1, j/(n-1)*2-1; k = .08  # squircle corners
            x = h*u*math.sqrt(max(0, 1-k*v*v*v*v)); y = h*v*math.sqrt(max(0, 1-k*u*u*u*u)); q = math.hypot(x, y); a = math.atan2(y, x)
            edge = 1.13+.05*fbm((math.cos(a)*2, math.sin(a)*2, 7), 1.4); o = max(0, q-edge); lip = min(o, .09); fall = max(0, o-.05)
            back = q-o+lip*.92+fall*.10; s = back/q if q > 0 else 1
            V.append((x*s, y*s, -(lip**2)*3.2-fall*1.02+.016*fbm((x, y, 1), 2.2)+.012*fbm((x, y, 4), 7)*min(1, o*8)))
    m = Mat('cheddar'); m.set(color=(lambda c: m.mix(m.ramp(m.noise(3.2, 9, .7, .8), .57, .66, 0, .85), c, veins) if veins else c)(m.mix(m.ramp(m.noise(1.8, 4), .3, .7), *tone)), rough=m.ramp(m.noise(4, 5), .35, .7, .44, .64), spec=.3, sss=.16, srad=(.9, .30, .04), sscale=.07, coat=.05, crough=.35).bump(m.noise(16, 4, .5), .18, .012)
    o = mesh('cheese', V, grid(n, n, False), m); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .05; s.offset = 1; b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 4; b.limit_method = 'ANGLE'; b.angle_limit = 1.0; return o

def tomato_maps(n=1400, seed=1):
    """Cut face of a ripe tomato: colour and height (wall, gel pockets, seeds, pale core)."""
    rng = np.random.default_rng(seed); y, x = np.mgrid[0:n, 0:n]/(n-1)*2-1; r = np.hypot(x, y); a = np.arctan2(y, x)
    def nz(k, s): 
        g = rng.random((k, k)); from PIL import Image; return np.asarray(Image.fromarray((g*255).astype(np.uint8)).resize((n, n), Image.BICUBIC), float)/255
    L = nz(7, 0)*.6+nz(24, 0)*.3+nz(90, 0)*.1; hexl = lambda c: np.array(lin(c)[:3]); lob = 5+seed % 2; ph = rng.uniform(0, 6)
    w = np.abs(np.sin((a+.16*(L-.5))*lob/2+ph)); wall = .80+.03*np.sin(a*lob+ph*2)+.05*(L-.5)
    pocket = np.clip((w-.30)/.10, 0, 1)*np.clip((r-.27-.10*(1-w))/.05, 0, 1)*np.clip((wall-r)/.04, 0, 1)
    flesh = hexl('#c8321c')*(1-L[..., None]*.5)+hexl('#e0664a')*L[..., None]*.5; gel = hexl('#b5260c')*(1-L[..., None]*.6)+hexl('#c9581a')*L[..., None]*.6
    fib = .5+.5*np.sin(a*90+L*30); flesh = flesh*(1+.10*(fib[..., None]-.5)*np.clip((r[..., None]-.8)*8, 0, 1)); col = flesh*(1-pocket[..., None])+gel*pocket[..., None]; hgt = .55-.32*pocket+.06*(L-.5)
    core = np.clip((.17-r+.05*(L-.5))/.08, 0, 1)[..., None]; col = col*(1-core*.75)+hexl('#efb49a')*core*.75
    for _ in range(1500):
        t = rng.uniform(0, 2*math.pi); q = rng.uniform(.34, .76); px, py = q*math.cos(t), q*math.sin(t); i, j = int((py+1)/2*(n-1)), int((px+1)/2*(n-1))
        if pocket[i, j] < .95 or rng.random() > .13: continue
        s = 60; sl = np.s_[max(0, i-s):i+s, max(0, j-s):j+s]; dx, dy = x[sl]-px, y[sl]-py; th = t+rng.normal(0, .5); u = dx*math.cos(th)+dy*math.sin(th); v = -dx*math.sin(th)+dy*math.cos(th); d = np.hypot(u/.040, v/(.022*(1.15-u*8)))
        g = np.clip((1.9-d)/.5, 0, 1)[..., None]; e = np.clip((1-d)/.25, 0, 1)[..., None]; col[sl] = col[sl]*(1-g*.35)+hexl('#c9752a')*g*.35; col[sl] = col[sl]*(1-e*.8)+hexl('#e6c07c')*e*.8; hgt[sl] += .16*np.clip(1.3-d, 0, 1)
    rim = np.clip((r-.955)/.02, 0, 1)[..., None]; col = col*(1-rim)+hexl('#a3150a')*rim; return col, hgt
def tomato(seed, rad=.6):
    col, hgt = tomato_maps(seed=seed); n = len(col)
    def im(name, arr, data):
        i = bpy.data.images.new(name, n, n, float_buffer=True); px = np.ones((n, n, 4), np.float32); px[..., :3] = arr if arr.ndim == 3 else arr[..., None]; i.pixels.foreach_set(px.ravel()); i.pack()
        if data: i.colorspace_settings.name = 'Non-Color'
        return i
    m = Mat(f'tomato{seed}'); mp = m.N.new('ShaderNodeMapping'); m.L.new(m.co, mp.inputs[0]); mp.inputs['Scale'].default_value = (.5/rad, .5/rad, 1); mp.inputs['Location'].default_value = (.5, .5, 0)
    tx = []
    for i in (im(f'tc{seed}', np.clip(col, 0, 1), False), im(f'th{seed}', hgt, True)): t = m.N.new('ShaderNodeTexImage'); t.image = i; t.extension = 'EXTEND'; m.L.new(mp.outputs[0], t.inputs[0]); tx.append(t.outputs[0])
    m.set(color=tx[0], rough=m.ramp(m.noise(8, 5), .35, .7, .10, .3), sss=.45, srad=(1., .18, .06), sscale=.09, coat=.65, crough=.05, ior=1.4)
    b = m.N.new('ShaderNodeBump'); m.L.new(m.noise(30, 5, .6), b.inputs['Height']); b.inputs['Strength'].default_value = .16; b.inputs['Distance'].default_value = .01; m.L.new(b.outputs[0], m.P.inputs['Normal']); m.disp(tx[1], .05, .55)
    na, H = 300, .105; prof = [(q, H) for q in np.linspace(0, .965, 90)]+[(.965+.035*math.sin(t), H/2+H/2*math.cos(t)) for t in np.linspace(.15, math.pi-.15, 22)]+[(q, 0) for q in np.linspace(.965, 0, 60)]
    A = np.linspace(0, 2*math.pi, na, endpoint=False); W = [1+.022*math.cos(a*5+seed)+.02*fbm((math.cos(a)*2, math.sin(a)*2, seed), 1) for a in A]
    return mesh('tomato', [(rad*q*w*math.cos(a), rad*q*w*math.sin(a), z+.02*q*math.sin(a*2+seed)) for q, z in prof for a, w in zip(A, W)], grid(len(prof), na), m)

def onion_mat():
    m = Mat('onion'); e = m.attr('skin'); z = m.attr('ringz'); streak = m.noise(3, 4)
    m.set(color=m.mix(m.ramp(e, .55, 1.), m.mix(m.ramp(streak, .3, .7), '#e9dde0', '#d9b9c6'), '#7a1f4e'), rough=m.ramp(m.noise(9, 4), .3, .7, .12, .3), sss=.6, srad=(.8, .45, .5), sscale=.12, coat=.4, crough=.08, ior=1.38).bump(m.noise(26, 4), .12, .008); return m
def onion(m, seed, rad):
    """A sliced ring: flat cut faces, a purple skin on the outside, nested thinner rings."""
    out = []
    for k, q in enumerate((rad, rad*.80)[:1+(seed % 2)]):
        n = 260; wd = .052-.008*k; ht = .10; V = []; sk = []; sec = []
        for i in range(28): t = i/28*2*math.pi; c, s = math.cos(t), math.sin(t); sec.append((math.copysign(abs(c)**.55, c), math.copysign(abs(s)**.42, s)))
        for i in range(n):
            a = i/n*2*math.pi; r = q*(1+.05*math.cos(2*a+seed)+.03*fbm((math.cos(a), math.sin(a), seed), 1.6)); dz = .035*math.sin(2*a+seed*2+k)+.02*fbm((math.cos(a), math.sin(a), seed+4), 2)
            for c, s in sec: V.append(((r+c*wd)*math.cos(a), (r+c*wd)*math.sin(a), dz+s*ht/2)); sk.append(max(0, c)**2)
        F = [(i*28+j, ((i+1) % n)*28+j, ((i+1) % n)*28+(j+1) % 28, i*28+(j+1) % 28) for i in range(n) for j in range(28)]; o = mesh('onion', V, [f[::-1] for f in F], m, {'skin': sk}); out.append(o)
    return out

def lettuce(seed, rad=1.3, amp=1., droop=.22):
    """Frilled leaf: folds multiply towards the edge, the way real leaf margins outgrow their centre."""
    nu, na = 120, 2600; A = np.linspace(0, 2*math.pi, na, endpoint=False); C = np.stack([np.cos(A), np.sin(A)], 1)
    f = lambda s, k, o=3: np.array([fbm((c[0]*s, c[1]*s, seed*3.7+k), 1., o) for c in C])
    p1, p2, p3, m1, m2, out = f(1.3, 0)*7, f(1.9, 5)*9, f(2.6, 9)*12, .55+1.3*np.abs(f(1.6, 13)), .5+1.5*np.abs(f(2.4, 17)), 1+.24*f(1.5, 21)+.05*f(7, 25)
    V = np.empty((nu, na, 3)); E = np.empty((nu, na))
    for i in range(nu):
        u = i/(nu-1); r = rad*(.004+.996*u)*(1+(out-1)*u); e1, e2, e3 = u**2.2, u**4.2, u**9
        z = amp*(.135*e1*m1*np.sin(11*A+p1)+.115*e2*m2*np.sin(29*A+p2)+.058*e3*np.sin(83*A+p3)); s = amp*(.075*e2*m1*np.cos(11*A+p1+.6)+.085*e2*m2*np.cos(29*A+p2+.9)+.045*e3*np.cos(83*A+p3+1.1)); tw = amp*(.030*e2*np.sin(29*A+p2+1.9)+.012*e3*np.sin(83*A+p3+2))
        r = r+s; V[i, :, 0] = r*np.cos(A+tw); V[i, :, 1] = r*np.sin(A+tw); V[i, :, 2] = z-droop*u**3+.07*u*u*np.sin(3*A+seed)+.03*u*u*np.sin(5*A+p1*.5); E[i] = u
    m = Mat(f'leaf{seed}'); u = m.attr('u'); w = m.warp(4, .15)
    vein = m.ramp(m.vor(4.2, 'DISTANCE_TO_EDGE', co=w), .0, .06, 1, 0); fine = m.ramp(m.vor(13, 'DISTANCE_TO_EDGE', co=w), .0, .10, 1, 0)
    green = m.mix(m.ramp(m.math('ADD', u, m.math('MULTIPLY', m.math('SUBTRACT', m.noise(4, 5), .5), .5)), .50, .98), '#aebb68', '#527d24'); green = m.mix(m.ramp(u, .86, 1.02, 0, .55), green, '#35601a'); green = m.mix(m.math('MULTIPLY', vein, m.ramp(u, .4, .95, .5, .10)), green, '#c3cd84')
    m.set(color=green, rough=m.ramp(m.noise(11, 5), .3, .7, .36, .6), spec=.45, coat=.06, crough=.15)
    h = m.math('SUBTRACT', m.math('MULTIPLY', m.noise(20, 5, .6), .55), m.math('ADD', m.math('MULTIPLY', vein, .30), m.math('MULTIPLY', fine, .14))); m.bump(h, .6, .02)
    # Leaves glow when lit from behind.
    tr = m.N.new('ShaderNodeBsdfTranslucent'); m.L.new(m.mix(.5, green, '#a8c832', 'MIX'), tr.inputs[0]); mx = m.N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .34; m.L.new(m.P.outputs[0], mx.inputs[1]); m.L.new(tr.outputs[0], mx.inputs[2]); m.L.new(mx.outputs[0], m.out.inputs['Surface'])
    o = mesh('lettuce', V.reshape(-1, 3), grid(nu, na), m, {'u': E}); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .005; s.offset = 0; return o

def drops(host, count, size, zmin, seed):
    """Water beads resting on a surface."""
    rr = random.Random(seed); m = bpy.data.materials.get('water')
    if not m:
        k = Mat('water'); m = k.m; fr = k.N.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.5; gl = k.N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .03; tp = k.N.new('ShaderNodeBsdfTransparent'); mx = k.N.new('ShaderNodeMixShader')
        k.L.new(k.math('MINIMUM', k.math('MULTIPLY', fr.outputs[0], 1.6), 1.), mx.inputs[0]); k.L.new(tp.outputs[0], mx.inputs[1]); k.L.new(gl.outputs[0], mx.inputs[2]); k.L.new(mx.outputs[0], k.out.inputs['Surface'])
    me = host.data; P = me.polygons; V = []; F = []; n = 0; guard = 0
    while n < count and guard < count*60:
        guard += 1; p = P[rr.randrange(len(P))]; nz = p.normal
        if nz.z < zmin or math.hypot(p.center.x, p.center.y) < .45: continue
        s = size*(.35+rr.random()**3*1.3); q = nz.to_track_quat('Z', 'Y'); b = len(V)
        for i in range(7):
            t = i/6*math.pi*.5
            for j in range(12): a = j/12*2*math.pi; V.append(p.center+q @ Vector((s*math.cos(t)*math.cos(a), s*math.cos(t)*math.sin(a)*1.1, s*.62*math.sin(t)))+nz*.004)
        F += [(b+i*12+j, b+i*12+(j+1) % 12, b+(i+1)*12+(j+1) % 12, b+(i+1)*12+j) for i in range(6) for j in range(12)]; F.append(tuple(b+j for j in range(12))[::-1]); n += 1
    me2 = bpy.data.meshes.new('drops'); me2.from_pydata([tuple(v) for v in V], [], F); me2.materials.append(m); me2.polygons.foreach_set('use_smooth', [True]*len(F)); o = bpy.data.objects.new('drops', me2); bpy.context.collection.objects.link(o); o.parent = host; return o

def slab():
    """The dark stone it is served on."""
    na = 700; prof = [(q, 0) for q in np.linspace(0, 1.52, 150)]+[(1.55, -.012), (1.575, -.04), (1.585, -.08), (1.575, -.13), (1.54, -.16), (1.3, -.17), (0, -.17)]; A = np.linspace(0, 2*math.pi, na, endpoint=False); ed = [1+.012*fbm((math.cos(a)*6, math.sin(a)*6, 1), 1)+.03*fbm((math.cos(a)*1.5, math.sin(a)*1.5, 3), 1) for a in A]
    m = Mat('slate'); n = m.noise(3, 10, .62, .4); grain = m.noise(30, 6, .7); m.set(color=m.mix(m.ramp(n, .3, .7), '#1d1b1a', '#34302d'), rough=m.ramp(m.noise(5, 6), .3, .7, .34, .62), spec=.5).disp(m.math('ADD', m.math('MULTIPLY', n, .8), m.math('MULTIPLY', grain, .2)), .035, .5)
    return mesh('slab', [(q*w*math.cos(a), q*w*math.sin(a), z) for q, z in prof for a, w in zip(A, ed)], grid(len(prof), na), m)

# ---------- assembly ----------
# name: resting height, extra lift when opened, extra turn (degrees) when opened, tilt
LAYERS = [('bun_bottom', 0, 0, 0, 0), ('lettuce_a', .62, .32, 14, 3), ('patty', .64, .78, -10, -3), ('cheese', 1.045, 1.0, -10, -3), ('tomato', 1.115, 1.34, 16, 4), ('onion', 1.25, 1.66, -12, -4), ('lettuce_b', 1.385, 1.96, 12, 3), ('bun_top', 1.40, 2.36, 8, -2)]
def build():
    G = {}
    def grp(n, *obs):
        e = bpy.data.objects.new('g_'+n, None); bpy.context.collection.objects.link(e); G[n] = e
        for o in obs: o.parent = e
    top, bot = buns(); grp('bun_top', top); grp('bun_bottom', bot)
    la = lettuce(1, 1.36, 1.15, .10); grp('lettuce_a', la)
    grp('patty', patty()); ch = cheese(); ch.rotation_euler.z = math.radians(38); grp('cheese', ch)
    T = []
    for i, (x, y) in enumerate(((-.50, -.42), (.55, -.36), (.03, .52))): t = tomato(i+1, .60); t.location = (x, y, .012*i); t.rotation_euler = (math.radians((-3, 3, 2)[i]), math.radians((4, -4, 1)[i]), i*1.3); drops(t, 26, .02, .6, 5+i); T.append(t)
    grp('tomato', *T); om = onion_mat(); O = []
    for i, (x, y, r) in enumerate(((-.42, -.30, .60), (.44, -.38, .55), (.12, .42, .62), (-.62, .28, .40), (.60, .22, .36))):
        for o in onion(om, i, r): o.location = (x, y, .03+.022*i); o.rotation_euler = (math.radians(R.uniform(-5, 5)), math.radians(R.uniform(-5, 5)), R.uniform(0, 6)); O.append(o)
    grp('onion', *O); lb = lettuce(2, 1.27, .85, .20); grp('lettuce_b', lb)
    root = bpy.data.objects.new('root', None); bpy.context.collection.objects.link(root)
    for e in G.values(): e.parent = root
    s = slab(); s.parent = root; return root, G

SS = lambda a, b, x: (lambda t: t*t*t*(t*(t*6-15)+10))(min(1, max(0, (x-a)/(b-a))))
IDLE, OPEN, HOLD, CLOSE = 14, 30, 14, 22; TOTAL = IDLE+OPEN+HOLD+CLOSE   # frame counts of each act
def pose(f, root, G, cam):
    """Act 0: closed, a slow sway. Act 1: layers lift apart. Act 2: they hang and turn. Act 3: they settle back."""
    k = f-IDLE
    if k < 0: op = 0; yaw = -12*(-k/IDLE)
    else: op = SS(0, OPEN, k)-SS(OPEN+HOLD, OPEN+HOLD+CLOSE-1, k); yaw = 118*(k/(TOTAL-IDLE-1))**1.0
    root.rotation_euler = (0, 0, math.radians(yaw+20))
    for i, (n, rest, lift, turn, tilt) in enumerate(LAYERS):
        g = G[n]; o = op**(1+.35*(1-i/7)) if i else 0   # the top leads, the rest follow; no clamping, so nothing stops short
        g.location.z = rest+lift*o; g.rotation_euler = (math.radians(tilt)*o, math.radians(tilt*.6)*o, math.radians(turn)*o)
    H = 2.46+2.36*op; mid = H/2-.12; dist = 13.5+5.2*op; el = math.radians(8.5+1.5*op); look = Vector((0, 0, mid)); cam.location = look+Vector((0, -dist*math.cos(el), dist*math.sin(el))); cam.rotation_euler = (look-cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.dof.focus_distance = dist-1.0
    return op

def stage(which):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = SPP; c.adaptive_threshold = .035; c.use_denoising = True; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = 3; c.transparent_max_bounces = 6; c.sample_clamp_indirect = 4; c.caustics_refractive = c.caustics_reflective = False
    s.render.film_transparent = True; s.render.use_persistent_data = True; s.render.resolution_x, s.render.resolution_y = (int(v*Q*(.6 if which == 'fire' else 1)) for v in RES); s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .25
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', 4))
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; N = w.node_tree.nodes; bg = N['Background']
    def area(loc, p, size, col, tgt=(0, 0, 1.6)):
        d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.energy = p; d.size, d.size_y = size; d.color = lin(col)[:3]; o = bpy.data.objects.new('a', d); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if which == 'key':
        e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.abspath(f'{PH}/studio_small_01.hdr')); w.node_tree.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .22
        area((-5.5, -4.2, 6.5), 900, (2.6, 3.4), '#fff1e2'); area((6, 3.6, 5), 620, (1.2, 4.5), '#ffe3c8'); area((3.5, -8, 2.2), 90, (5, 4), '#ffeedd')
    else:  # what the flames alone would light: from behind, both sides, and low in front
        bg.inputs[0].default_value = (0, 0, 0, 1)
        area((-4.8, 3.6, .6), 900, (1.6, 5), '#ff7a2c'); area((4.8, 3.6, .6), 900, (2.2, 5), '#ff6a22'); area((-3.6, -4.6, -1.6), 70, (3, 1.6), '#ff7630', (0, 0, 1)); area((3.8, -4.4, -1.6), 60, (3, 1.6), '#ff6420', (0, 0, 1))
    cd = bpy.data.cameras.new('c'); cd.lens = 85; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 26.; cd.dof.use_dof = True; cd.dof.aperture_fstop = .30; cam = bpy.data.objects.new('c', cd); s.collection.objects.link(cam); s.camera = cam; return cam

def layout(path):
    """Where each layer sits in the picture, frame by frame, so the page can pin its notes to the food: [y, left edge, right edge] in 0..1."""
    from bpy_extras.object_utils import world_to_camera_view as wv
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; root = bpy.data.objects.new('root', None); s.collection.objects.link(root); G = {}
    for l in LAYERS: G[l[0]] = e = bpy.data.objects.new(l[0], None); s.collection.objects.link(e); e.parent = root
    cam = stage('fire'); s.render.resolution_x, s.render.resolution_y = RES; at = [('bun_top', .32, 1.12), ('onion', .05, .98), ('tomato', .05, 1.05), ('cheese', -.03, 1.12), ('patty', .14, 1.12), ('bun_bottom', .3, 1.08)]; out = []
    for f in range(TOTAL):
        pose(f, root, G, cam); bpy.context.view_layer.update(); row = []
        for n, dz, r in at: z = G[n].location.z+dz; p = [wv(s, cam, Vector((x, 0, z))) for x in (-r, 0, r)]; row.append([round(1-p[1].y, 3), round(p[0].x, 3), round(p[2].x, 3)])
        out.append(row)
    json.dump(out, open(path, 'w'), separators=(',', ':'))

if __name__ == '__main__':
    if sys.argv[1] == 'layout': layout(sys.argv[2]); sys.exit()
    mode, *a = sys.argv[1:]; os.makedirs(OUT, exist_ok=True); which = next((x for x in a if x in ('key', 'fire')), None); nums = [int(x) for x in a if x.isdigit()]
    bpy.ops.wm.read_factory_settings(use_empty=True); root, G = build(); s = bpy.context.scene; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    frames = nums if mode == 'still' else range(nums[0], nums[1]+1, nums[2] if len(nums) > 2 else 1)
    for w in ([which] if which else ['key', 'fire']):
        for o in list(bpy.data.objects):
            if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o)
        cam = stage(w)
        for f in frames:
            p = f'{OUT}/{w}-{f:03d}.png'
            if os.path.exists(p) and mode == 'seq': continue
            pose(f, root, G, cam); s.render.filepath = os.path.abspath(p)+'.part.png'; bpy.ops.render.render(write_still=True); os.rename(os.path.abspath(p)+'.part.png', p); print('done', w, f, flush=True)
