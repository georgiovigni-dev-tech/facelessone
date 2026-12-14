# Logo Docs & Faits : bloc de terrain en coupe (ville sur pilotis) + « D&F »
# blender -b --factory-startup -P projets/branding/logo.py -- <sortie.png>
import bpy, sys, math
from mathutils import Vector

out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x = sc.render.resolution_y = 800
sc.render.filepath = out
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Punchy'
try:
    sc.eevee.use_shadows = True
    sc.eevee.use_raytracing = True
except Exception:
    pass

def mat(name, col, rough=.6, metal=0, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 1.0
    return m

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def box(name, size, loc, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(m)
    bev = o.modifiers.new('b', 'BEVEL'); bev.width = .015; bev.segments = 2
    return o

def cyl(r, h, loc, m, v=12):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=v)
    o = bpy.context.object; o.data.materials.append(m); return o

# monde : fond bleu nuit uni
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (*srgb('#0e2a47'), 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = .9

M = {k: mat(k, srgb(c), r) for k, c, r in [
    ('eau', '#2a8ea0', .15), ('vase', '#7a5a35', .9), ('argile', '#5f5e48', .95),
    ('pierre', '#ece6d6', .6), ('bois', '#9a6a3c', .8), ('toit', '#c2553b', .8),
    ('m1', '#e0a25f', .85), ('m2', '#d9775a', .85), ('m3', '#efd9b0', .85), ('brique', '#b0563c', .9),
    ('vert', '#4f8a6c', .5), ('blanc', '#ffffff', .4), ('rouge', '#e1262d', .4)]}
M['eau'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .78
M['or'] = mat('or', srgb('#e5b94a'), .3, 1)
M['lettre'] = mat('lettre', srgb('#ffffff'), .35, 0, srgb('#ffffff'))
M['lettre'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .55
M['rouge'].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (*srgb('#e1262d'), 1)
M['rouge'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .35

# bloc en coupe : eau / vase / argile (largeur X, profondeur Y, Z vers le haut)
W, D = 2.4, 1.6
box('argile', (W, D, .55), (0, 0, -1.175), M['argile'])
box('vase', (W, D, .6), (0, 0, -.6), M['vase'])
box('eau', (W, D, .3), (0, 0, -.15), M['eau'])
# pieux visibles sur la face avant (Y négatif = vers la caméra)
for i in range(13):
    x = -1.05 + i * .175
    cyl(.045, 1.05, (x, -D / 2 + .03, -.62), M['bois'], 10)
# socle de pierre + maisons + campanile
box('socle', (2.0, 1.2, .16), (0, .05, .08), M['pierre'])
for (x, wv, h, m) in [(-.72, .42, .55, 'm1'), (-.28, .4, .42, 'm2'), (.2, .44, .62, 'm3'), (.64, .38, .48, 'm2')]:
    box('maison', (wv, .7, h), (x, .1, .16 + h / 2), M[m])
    box('toit', (wv + .04, .74, .06), (x, .1, .16 + h + .03), M['toit'])
    for k in (-1, 1):
        for f in range(int(h / .17)):
            box('fen', (.07, .02, .09), (x + k * wv / 4.2, -.26, .3 + f * .16), M['argile'])
box('tour', (.2, .2, 1.15), (.98, .28, .74), M['brique'])
box('cloche', (.24, .24, .14), (.98, .28, 1.38), M['blanc'])
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.17, depth=.32, location=(.98, .28, 1.61), rotation=(0, 0, math.pi / 4))
bpy.context.object.data.materials.append(M['vert'])
cyl(.035, .06, (.98, .28, 1.8), M['or'])

bloc = [o for o in bpy.data.objects]
pivot = bpy.data.objects.new('pivot', None); sc.collection.objects.link(pivot)
for o in bloc: o.parent = pivot
pivot.location = (0, 0, .78); pivot.rotation_euler = (0, 0, math.radians(-32)); pivot.scale = (1.02, 1.02, 1.02)

# texte « D&F » : D et F blancs, & rouge
def txt(s, m, x):
    bpy.ops.object.text_add(location=(x, -1.2, -1.62))
    t = bpy.context.object; t.data.body = s
    t.data.font = bpy.data.fonts.load('C:/Windows/Fonts/ariblk.ttf')
    t.data.align_x = 'CENTER'; t.data.extrude = .06; t.data.bevel_depth = .012
    t.data.size = 1.05; t.rotation_euler = (math.radians(90), 0, 0)
    t.data.materials.append(m); return t
txt('D', M['lettre'], -.74); txt('&', M['rouge'], 0); txt('F', M['lettre'], .72)

bpy.ops.mesh.primitive_plane_add(size=14, location=(0, 4, 0), rotation=(math.radians(90), 0, 0))
bg = bpy.context.object; bm = bpy.data.materials.new('fond'); bm.use_nodes = True; nt = bm.node_tree
for n in list(nt.nodes): nt.nodes.remove(n)
o = nt.nodes.new('ShaderNodeOutputMaterial'); e = nt.nodes.new('ShaderNodeEmission'); g = nt.nodes.new('ShaderNodeTexGradient'); g.gradient_type = 'SPHERICAL'
r = nt.nodes.new('ShaderNodeValToRGB'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.17, .17, .17)
r.color_ramp.elements[0].color = (*srgb('#071a30'), 1); r.color_ramp.elements[1].color = (*srgb('#1f5f95'), 1)
nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], g.inputs['Vector'])
nt.links.new(g.outputs['Color'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], e.inputs['Color']); nt.links.new(e.outputs['Emission'], o.inputs['Surface'])
bg.data.materials.append(bm)

# caméra et lumières
cam = bpy.data.cameras.new('cam'); cam.lens = 55
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -9.2, 3.0)
co.rotation_euler = (Vector((0, 0, -.05)) - co.location).to_track_quat('-Z', 'Y').to_euler()
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4.5; sun.angle = .12
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(52), math.radians(-18), math.radians(-35))
fill = bpy.data.lights.new('fill', 'AREA'); fill.energy = 220; fill.size = 6; fill.color = (.7, .85, 1)
fo = bpy.data.objects.new('fill', fill); sc.collection.objects.link(fo); fo.location = (4, -5, 4)
fo.rotation_euler = (Vector((0, 0, 0)) - fo.location).to_track_quat('-Z', 'Y').to_euler()
rim = bpy.data.lights.new('rim', 'AREA'); rim.energy = 300; rim.size = 4; rim.color = (1, .85, .6)
ro = bpy.data.objects.new('rim', rim); sc.collection.objects.link(ro); ro.location = (-3, 4, 4)
ro.rotation_euler = (Vector((0, 0, .5)) - ro.location).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.render.render(write_still=True)
print('LOGO OK', out)
