"""Hero burger -> GLB: each layer baked (base colour + normal) so the browser gets Cycles-authored surfaces."""
import kit
from dishes import *
def join(obs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True); bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name) if False else None
    bpy.ops.object.convert(target='MESH')
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o
def bake(o, size, rough, coat=0., normal=True):
    s = bpy.context.scene; s.cycles.samples = 12; m = o.data.materials[0]; N = m.node_tree.nodes; L = m.node_tree.links; P = N['Principled BSDF']; ims = {}
    P.inputs['Subsurface Weight'].default_value = 0; P.inputs['Coat Weight'].default_value = 0
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for k in ('DIFFUSE', 'NORMAL') if normal else ('DIFFUSE',):
        im = bpy.data.images.new(f'{o.name}_{k}', size, size); im.colorspace_settings.name = 'Non-Color' if k == 'NORMAL' else 'sRGB'
        t = N.new('ShaderNodeTexImage'); t.image = im; N.active = t; s.render.bake.margin = 6
        bpy.ops.object.bake(type=k, **({'pass_filter': {'COLOR'}} if k == 'DIFFUSE' else {})); im.pack(); ims[k] = im
    n = bpy.data.materials.new(o.name); n.use_nodes = True; N = n.node_tree.nodes; L = n.node_tree.links; P = N['Principled BSDF']
    t = N.new('ShaderNodeTexImage'); t.image = ims['DIFFUSE']; L.new(t.outputs[0], P.inputs['Base Color']); P.inputs['Roughness'].default_value = rough; P.inputs['Coat Weight'].default_value = coat; P.inputs['Coat Roughness'].default_value = .15
    if normal:
        t = N.new('ShaderNodeTexImage'); t.image = ims['NORMAL']; q = N.new('ShaderNodeNormalMap'); L.new(t.outputs[0], q.inputs['Color']); L.new(q.outputs[0], P.inputs['Normal'])
    o.data.materials.clear(); o.data.materials.append(n)
def slim(fn, **kw):
    """Run a builder with reduced lathe/sheet density for real-time use."""
    import dishes, builtins
    ol, os_ = kit.lathe, kit.sheet
    kit.lathe = lambda n, p, m, seg=128, rings=64, disp=None, sp=True: ol(n, p, m, min(seg, 150), min(rings, 56), disp, sp)
    kit.sheet = lambda n, f, m, nu=80, nv=80, thick=.03: os_(n, f, m, min(nu, 26), min(nv, 210), thick)
    try: return fn(**kw)
    finally: kit.lathe, kit.sheet = ol, os_
rnd.seed(8); s = fresh(); L = []
top = slim(kit.bun_top); b = join([top[0]], 'bun_top'); sd = join(top[1:], 'seeds'); L += [(b, 1024, .36, .35)]
L += [(join(slim(kit.lettuce, r=1.12, seed=5, amp=.8), 'lettuce_top'), 512, .42, .2)]
L += [(join([onion_ring((x, y, 0), r)[0] for x, y, r in ((-.5, -.3, .5), (.45, -.35, .55), (.1, .4, .6))], 'onion'), 0, 0, 0)]
L += [(join([tomato_slice((x, y, 0), .55, (0, 0, rnd.uniform(0, 90)))[0] for x, y in ((-.48, -.35), (.5, -.3), (.02, .52))], 'tomato'), 0, 0, 0)]
L += [(join(slim(kit.cheese, rot=25, drop=.85), 'cheese'), 256, .3, .3)]
L += [(join(slim(kit.patty, r=1.12, h=.3, seed=1), 'patty'), 1024, .5, .25)]
L += [(join(slim(kit.lettuce, r=1.24, seed=1), 'lettuce_bottom'), 512, .42, .2)]
L += [(join(slim(kit.bun_bot), 'bun_bottom'), 1024, .45, .15)]
for o, size, ro, co in L:
    if size: bake(o, size, ro, co)
for m, c, ro in (('seed', '#f3e0bb', .4), ('redonion', '#b5487f', .3)):
    n = bpy.data.materials.new('x'+m); n.use_nodes = True; P = n.node_tree.nodes['Principled BSDF']; P.inputs['Base Color'].default_value = lin(c); P.inputs['Roughness'].default_value = ro
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.data.materials and o.data.materials[0].name == m: o.data.materials[0] = n
t = bpy.data.objects['tomato'].data.materials[0]; N = t.node_tree.nodes; P = N['Principled BSDF']; P.inputs['Subsurface Weight'].default_value = 0
for l in list(P.inputs['Normal'].links): t.node_tree.links.remove(l)
im = [n for n in N if n.type == 'TEX_IMAGE'][0].image; im.scale(512, 512); im.pack()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT+'/burger.glb', export_format='GLB', use_selection=True, export_apply=True, export_image_format='WEBP', export_image_quality=86, export_yup=True)
