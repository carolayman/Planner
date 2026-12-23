"""Original clay-style artwork for We Still Have Time.

Regenerate (Python 3.11):  pip install bpy==4.2.0 pillow && python scripts/render-art.py [name ...]
Output goes to public/art/*.webp. Nothing here is needed at runtime.
"""
import bpy, math, sys, os, random
from mathutils import Vector
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
os.makedirs(OUT, exist_ok=True)

C = dict(
    blush='#FFB9CC', baby='#FFD7E2', rose='#E0718F', deeprose='#C2567A', cream='#FFF3E6', white='#FFFBF7',
    lav='#B9A2EE', lilac='#D9CBFA', deeplav='#9478D6', peach='#FFBE9D', butter='#FFD66B', lemon='#FFE9A6',
    brown='#8A5340', cocoa='#4F2F2A', tan='#D9A47E', skin='#FFCBAA', sky='#B7D3F7', sage='#A9CBA4', leaf='#8DBB8A',
    beige='#EBCFB2', terra='#E79A80')

mats = {}
def lin(h):
    def f(v):
        v /= 255
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16)) for i in (1, 3, 5)) + (1,)

def mat(name, rough=.48, glow=0.0):
    key = (name, rough, glow)
    if key not in mats:
        m = bpy.data.materials.new(name); m.use_nodes = True
        b = m.node_tree.nodes['Principled BSDF']
        col = lin(C.get(name, name))
        b.inputs['Base Color'].default_value = col
        b.inputs['Roughness'].default_value = rough
        b.inputs['Specular IOR Level'].default_value = .35
        if glow:
            b.inputs['Emission Color'].default_value = col
            b.inputs['Emission Strength'].default_value = glow
        mats[key] = m
    return mats[key]

def finish(o, color, rough=.48, glow=0.0, smooth=True):
    o.data.materials.clear(); o.data.materials.append(mat(color, rough, glow))
    if smooth and hasattr(o.data, 'polygons'):
        for p in o.data.polygons: p.use_smooth = True
    return o

def sphere(loc, r, color, scale=(1, 1, 1), rot=(0, 0, 0), **kw):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = scale
    return finish(o, color, **kw)

def box(loc, size, color, bevel=.12, rot=(0, 0, 0), **kw):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    m = o.modifiers.new('b', 'BEVEL'); m.width = min(bevel, min(size) * .48); m.segments = 6
    return finish(o, color, **kw)

def cyl(loc, r, h, color, rot=(0, 0, 0), r2=None, bevel=.06, **kw):
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=rot)
    o = bpy.context.object
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 5; m.limit_method = 'ANGLE'
    return finish(o, color, **kw)

def torus(loc, R, r, color, rot=(math.pi / 2, 0, 0), **kw):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=72, minor_segments=24, location=loc, rotation=rot)
    return finish(bpy.context.object, color, **kw)

def tube(pts, r, color, cyclic=False, **kw):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 8; cu.use_fill_caps = True
    s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for p, co in zip(s.bezier_points, pts):
        p.co = co; p.handle_left_type = p.handle_right_type = 'AUTO'
    s.use_cyclic_u = cyclic
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)
    o.data.materials.append(mat(color, **kw))
    if not cyclic:
        for co in (pts[0], pts[-1]): sphere(co, r, color, **kw)
    return o

def slab(outline, loc, depth, color, bevel=.1, rot=(0, 0, 0), **kw):
    """Puffy extruded polygon drawn in the XZ plane."""
    n = len(outline)
    verts = [(x, -depth / 2, z) for x, z in outline] + [(x, depth / 2, z) for x, z in outline]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    faces += [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new('s'); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 7; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(50)
    o.data.materials.append(mat(color, **kw))
    for p in me.polygons: p.use_smooth = True
    w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True
    return o

def heart_pts(s, n=60):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        pts.append((s * 16 * math.sin(t) ** 3 / 16, s * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t) + 2.5) / 16))
    return pts

def star_pts(R, r, k=5):
    return [((R if i % 2 == 0 else r) * math.sin(math.pi * i / k), (R if i % 2 == 0 else r) * math.cos(math.pi * i / k)) for i in range(2 * k)]

def heart(loc, s, color, depth=None, **kw):
    return slab(heart_pts(s), loc, depth or s * .55, color, bevel=s * .22, **kw)

def star(loc, R, color, depth=None, **kw):
    return slab(star_pts(R, R * .56), loc, depth or R * .5, color, bevel=R * .2, **kw)

def sparkle(loc, R, color='butter', **kw):
    return slab(star_pts(R, R * .26, 4), loc, R * .28, color, bevel=R * .08, **kw)

def bow(loc, s, color='rose', tilt=0.0):
    x, y, z = loc
    def p(dx, dz):
        c, sn = math.cos(tilt), math.sin(tilt)
        return (x + s * (dx * c - dz * sn), y, z + s * (dx * sn + dz * c))
    for side in (-1, 1):
        loop = [p(0, 0), p(side * .55, .38), p(side * 1.0, .28), p(side * .98, -.24), p(side * .52, -.3)]
        slab([(v[0] - x, v[2] - z) for v in [p(0, .08), p(side * .45, .42), p(side * .92, .46), p(side * 1.08, .12), p(side * .98, -.32), p(side * .55, -.34), p(0, -.08)]][::side], (x, y, z), s * .3, color, bevel=s * .13)
        tube([p(side * .2, 0), p(side * .5, .1), p(side * .8, .08)], s * .035, 'deeprose')
        tube([p(side * .1, -.1), p(side * .3, -.5), p(side * .55, -.86)], s * .12, color)
    sphere((x, y - s * .08, z), s * .23, color, scale=(1, .9, 1.05))

def flower(loc, s, petal='blush', center='butter'):
    x, y, z = loc
    for i in range(5):
        a = i * 2 * math.pi / 5
        sphere((x + s * .6 * math.sin(a), y, z + s * .6 * math.cos(a)), s * .47, petal, scale=(1, .55, 1))
    sphere((x, y - s * .25, z), s * .34, center, scale=(1, .7, 1))

def face(loc, s, sleepy=False):
    x, y, z = loc
    for side in (-1, 1):
        if sleepy:
            tube([(x + side * s * .42 - s * .13, y, z), (x + side * s * .42, y - .01, z - s * .09), (x + side * s * .42 + s * .13, y, z)], s * .035, 'cocoa')
        else:
            sphere((x + side * s * .38, y, z), s * .11, 'cocoa', scale=(1, .6, 1.2), rough=.25)
            sphere((x + side * s * .38 + s * .035, y - s * .08, z + s * .05), s * .034, 'white', glow=.8)
        sphere((x + side * s * .66, y + s * .04, z - s * .22), s * .13, 'rose', scale=(1.2, .3, .7))
    tube([(x - s * .14, y - .01, z - s * .16), (x, y - .03, z - s * .27), (x + s * .14, y - .01, z - s * .16)], s * .034, 'cocoa')

def plant(x, y, z, s, pot='cream'):
    cyl((x, y, z + .42 * s), .38 * s, .82 * s, pot, r2=.52 * s, bevel=.1 * s)
    torus((x, y, z + .84 * s), .5 * s, .07 * s, pot, rot=(0, 0, 0))
    random.seed(7)
    for i, (dx, dz, ang, ln) in enumerate([(-.62, 1.55, -.75, .5), (.62, 1.62, .7, .52), (-.28, 2.05, -.3, .58), (.3, 2.2, .25, .6), (0, 1.6, 0, .48), (-.75, 1.1, -1.25, .42), (.78, 1.14, 1.2, .42)]):
        tube([(x, y, z + .8 * s), (x + dx * s * .45, y - .03 * i * s, z + (dz * .72) * s), (x + dx * s, y - .03 * i * s, z + dz * s)], .032 * s, 'sage')
        sphere((x + dx * s, y - .05 * i * s, z + dz * s), ln * s * .72, 'sage' if i % 2 else 'leaf', scale=(.55, .18, 1), rot=(0, ang, 0))

# ---------------------------------------------------------------- scenes
def i_spiritual():
    for side in (-1, 1):
        box((side * .74, 0, -.35), (1.56, .42, 1.5), 'deeplav', bevel=.14, rot=(0, -side * .13, 0))
        box((side * .7, -.2, -.29), (1.34, .22, 1.34), 'white', bevel=.09, rot=(0, -side * .13, 0))
        for k in range(4):
            tube([(side * .28, -.34, -.02 - k * .24 - .0), (side * 1.1, -.34, .08 - k * .24)], .028, 'beige')
    tube([(0, -.3, -.95), (0, -.34, .25)], .04, 'rose')
    heart((0, -.3, .92), .56, 'blush')
    sparkle((1.15, -.2, .95), .3); sparkle((-1.2, -.2, .75), .2)

def i_service():
    box((0, 0, -.45), (1.9, 1.2, 1.4), 'blush', bevel=.18)
    box((0, 0, .38), (2.12, 1.36, .45), 'baby', bevel=.14)
    box((0, -.04, -.45), (.36, 1.24, 1.44), 'deeplav', bevel=.08)
    box((0, -.04, .38), (.38, 1.42, .5), 'deeplav', bevel=.08)
    bow((0, -.3, .9), .82, 'lav')
    sparkle((1.22, -.4, 1.05), .28)

def i_scouts():
    slab([(-1.45, -.95), (1.45, -.95), (.05, 1.05), (-.05, 1.05)], (0, 0, 0), 1.0, 'peach', bevel=.14)
    slab([(-.62, -.93), (.62, -.93), (0, .28)], (0, -.52, 0), .1, 'cocoa', bevel=.04)
    slab([(-.6, -.93), (-.02, .24), (-.14, -.93)], (0, -.58, 0), .1, 'butter', bevel=.035)
    slab([(.6, -.93), (.02, .24), (.14, -.93)], (0, -.58, 0), .1, 'butter', bevel=.035)
    tube([(0, 0, .95), (0, 0, 1.6)], .05, 'brown')
    slab([(0, 0), (.72, -.2), (0, -.42)], (0, 0, 1.62), .14, 'rose', bevel=.05)
    for x, s in ((-1.3, .2), (1.35, .16), (1.1, .12)): sphere((x, -.6, -.92), s, 'sage')
    star((-1.1, -.2, .95), .24, 'butter')

def i_youth():
    box((-.35, .25, .35), (1.85, .55, 1.35), 'lav', bevel=.5)
    slab([(-.6, 0), (0, 0), (-.72, -.55)], (-.35, .25, -.2), .4, 'lav', bevel=.12)
    box((.42, -.35, -.38), (1.75, .55, 1.2), 'butter', bevel=.46)
    slab([(0, 0), (.55, 0), (.68, -.52)], (.4, -.35, -.88), .4, 'butter', bevel=.12)
    face((.42, -.66, -.28), .55)
    heart((-.72, -.18, .45), .34, 'white')

def i_choir():
    for x, z in ((-.8, -.75), (.62, -.5)):
        sphere((x, 0, z), .46, 'deeplav', scale=(1.15, .8, .82), rot=(0, -.35, 0))
    tube([(-.34, 0, -.72), (-.34, 0, .78)], .11, 'deeplav'); tube([(1.08, 0, -.45), (1.08, 0, 1.05)], .11, 'deeplav')
    tube([(-.34, 0, .78), (1.08, 0, 1.05)], .2, 'deeplav')
    heart((-1.15, -.2, .62), .32, 'blush'); sparkle((.4, -.3, .18), .24); sparkle((1.45, -.2, -.85), .18, 'blush')

def i_lc():
    slab([(-1.0, -1.05), (1.0, -1.05), (.82, .5), (-.82, .5)], (0, 0, 0), .8, 'baby', bevel=.18)
    torus((0, -.2, .5), .45, .075, 'rose')
    heart((0, -.46, -.34), .42, 'rose', depth=.2)
    bow((.55, -.52, .42), .36, 'lav', tilt=-.25)
    sparkle((-1.18, -.3, .72), .34); sparkle((1.22, -.3, .95), .24, 'lilac'); sparkle((-1.25, -.3, -.5), .18, 'blush')

def i_study():
    for i, (col, w, dx, rz) in enumerate((('lav', 2.3, 0, -.04), ('peach', 2.05, -.08, .06), ('blush', 1.85, .08, -.03))):
        z = -.85 + i * .44
        box((dx, 0, z), (w, 1.25, .42), col, bevel=.09, rot=(0, 0, rz))
        box((dx + .08, -.03, z), (w - .02, 1.26, .24), 'white', bevel=.04, rot=(0, 0, rz))
        box((dx - w / 2 + .12, -.04, z), (.26, 1.3, .44), col, bevel=.08, rot=(0, 0, rz))
    cyl((.02, 0, .55), .5, .36, 'cocoa', bevel=.09)
    box((.02, 0, .77), (1.6, 1.3, .13), 'cocoa', bevel=.05, rot=(.06, -.05, .5))
    tube([(.02, -.05, .86), (.6, -.55, .76), (.72, -.65, .3)], .035, 'butter'); sphere((.73, -.66, .24), .13, 'butter', scale=(1, 1, 1.4))

def i_mobile():
    box((0, 0, 0), (1.35, .34, 2.35), 'lav', bevel=.3, rot=(0, .13, 0))
    box((0, -.15, 0), (1.14, .1, 2.08), 'white', bevel=.18, rot=(0, .13, 0))
    for i, col in enumerate(('blush', 'butter', 'peach', 'sky', 'lilac', 'baby')):
        x, z = -.25 + (i % 2) * .5, .55 - (i // 2) * .52
        c, s = math.cos(.13), math.sin(.13)
        box((x * c + z * s, -.23, -x * s + z * c), (.36, .12, .36), col, bevel=.1, rot=(0, .13, 0))
    heart((.95, -.35, .9), .38, 'rose'); sparkle((-1.0, -.2, .75), .26); sparkle((.98, -.2, -.65), .18)

def i_selfcare():
    cyl((-.3, 0, -.55), .82, .9, 'baby', bevel=.2)
    cyl((-.3, 0, .0), .86, .3, 'lav', bevel=.1)
    heart((-.3, -.82, -.55), .3, 'rose', depth=.14)
    cyl((.86, -.25, -.52), .34, .98, 'peach', bevel=.14); cyl((.86, -.25, .1), .14, .28, 'white'); box((.76, -.25, .3), (.45, .2, .16), 'white', bevel=.07)
    flower((-.62, -.2, .55), .48, 'blush'); flower((.12, -.1, .42), .28, 'white')
    sparkle((.95, -.3, .95), .27)

def i_family():
    box((0, 0, -.45), (1.9, 1.1, 1.3), 'cream', bevel=.14)
    slab([(-1.38, -.12), (0, 1.12), (1.38, -.12), (1.2, -.3), (0, .76), (-1.2, -.3)], (0, -.02, .26), 1.3, 'rose', bevel=.11)
    slab([(-.95, 0), (0, .82), (.95, 0)], (0, 0, .2), 1.0, 'cream', bevel=.05)
    box((0, -.56, -.68), (.5, .1, .82), 'brown', bevel=.2); sphere((.14, -.65, -.68), .055, 'butter')
    for x in (-.62, .62):
        box((x, -.56, -.42), (.4, .1, .4), 'sky', bevel=.1)
    heart((0, -.62, .3), .3, 'blush', depth=.14)
    for x, s in ((-1.2, .3), (-.88, .2), (1.2, .28)): sphere((x, -.5, -1.0), s, 'sage')

def i_fun():
    box((0, 0, -.25), (2.3, .85, 1.5), 'blush', bevel=.3)
    box((0, -.02, .12), (2.34, .9, .42), 'cream', bevel=.14)
    box((-.45, 0, .62), (.75, .6, .34), 'cream', bevel=.14)
    cyl((.12, -.5, -.3), .66, .3, 'lav', rot=(math.pi / 2, 0, 0), bevel=.1)
    sphere((.12, -.62, -.3), .42, 'cocoa', scale=(1, .45, 1), rough=.12)
    sphere((-.04, -.82, -.14), .09, 'white', glow=.9)
    cyl((.72, 0, .58), .18, .2, 'rose')
    sphere((-.86, -.45, .12), .11, 'butter', glow=.3)
    star((1.12, -.45, .82), .34, 'butter'); heart((-1.15, -.4, .9), .24, 'rose')

def i_bow():
    bow((0, 0, .2), 1.35, 'blush')

def i_heart():
    heart((0, 0, 0), 1.3, 'blush'); sparkle((1.15, -.5, .95), .32)

def i_flower():
    flower((0, 0, 0), 1.25, 'lilac')

def i_star():
    star((0, 0, -.05), 1.38, 'butter', depth=.62)
    face((0, -.38, -.05), .66)
    bow((.58, -.45, .7), .42, 'rose', tilt=-.4)

def i_plant():
    plant(0, 0, -1.35, 1.05, 'peach')

def girl():
    """The planner's own girl: brown bun, lilac hoodie, pink headphones."""
    # hoodie
    sphere((0, .1, -1.55), 1.15, 'lav', scale=(1.08, .72, .9))
    torus((0, 0, -.72), .46, .2, 'lilac', rot=(math.radians(18), 0, 0))
    for side in (-1, 1):
        tube([(side * .17, -.72, -.85), (side * .2, -.82, -1.2), (side * .19, -.83, -1.45)], .034, 'white')
    cyl((0, 0, -.62), .2, .4, 'skin')
    # hair behind
    sphere((0, .22, .2), 1.0, 'brown', scale=(1.04, .86, 1.04))
    for side in (-1, 1):
        sphere((side * .72, .12, -.32), .4, 'brown', scale=(.8, .75, 1.35))
    sphere((.06, .12, 1.23), .46, 'brown', scale=(1.1, .95, .92))
    torus((.04, .08, .95), .3, .08, 'blush', rot=(0, 0, 0))
    # head
    sphere((0, -.06, .02), .86, 'skin', scale=(1, .92, .96))
    # fringe
    for x, z, rz, sx in ((-.5, .6, .75, 1.0), (-.12, .73, .4, 1.15), (.34, .7, -.45, 1.05), (.66, .5, -.85, .8)):
        sphere((x, -.62 + abs(x) * .16, z), .36, 'brown', scale=(sx * 1.05, .48, .52), rot=(0, rz, 0))
    for side in (-1, 1):
        tube([(side * .72, -.45, .42), (side * .84, -.55, -.05), (side * .76, -.52, -.5)], .075, 'brown')
    face((0, -.86, -.06), .66, sleepy=True)
    sphere((0, -.89, -.14), .055, 'skin')
    # headphones
    tube([(-.96, -.05, .06), (-.82, -.18, .82), (0, -.24, 1.08), (.82, -.18, .82), (.96, -.05, .06)], .085, 'blush')
    for side in (-1, 1):
        sphere((side * .93, -.12, -.08), .3, 'rose', scale=(.62, .9, 1.12))
        sphere((side * 1.08, -.14, -.08), .17, 'baby', scale=(.5, .9, 1.1))
    bow((.62, -.55, .86), .34, 'rose', tilt=-.35)

def i_girl():
    girl()

def hero():
    # arched sunset window
    def arch(w, h, z0):
        pts = [(-w, z0), (w, z0)]
        for i in range(25):
            a = math.pi * i / 24
            pts.append((w * math.cos(a), z0 + h + w * math.sin(a)))
        return pts
    slab(arch(2.05, 2.0, -1.5), (.55, 1.5, 0), .3, 'cream', bevel=.1)
    slab(arch(1.8, 2.0, -1.3), (.55, 1.3, 0), .12, 'sky', bevel=.04, glow=.25)
    slab(arch(1.8, .75, -1.3), (.55, 1.2, 0), .08, 'peach', bevel=.02, glow=.25)
    sphere((1.15, 1.12, .7), .42, 'butter', scale=(1, .2, 1), glow=.6)
    for x, z, r in ((-.5, 1.6, .26), (-.18, 1.7, .34), (.16, 1.58, .24)):
        sphere((x, 1.1, z), r, 'white', scale=(1, .35, .85), glow=.15)
    for x, w, h in ((-.9, .42, .8), (-.4, .36, 1.2), (.1, .48, .65), (1.0, .4, .9), (1.55, .5, 1.3), (2.05, .3, .75)):
        box((x, 1.1, -1.3 + h / 2), (w, .08, h), 'lav', bevel=.08, glow=.12)
    box((.55, 1.15, .5), (.1, .1, 3.7), 'cream', bevel=.03); box((.55, 1.15, .55), (3.6, .1, .1), 'cream', bevel=.03)
    # shelf / desk
    box((0, .1, -1.62), (7.4, 2.5, .34), 'tan', bevel=.12)
    plant(-2.55, .5, -1.45, 1.1, 'blush')
    # open planner, standing
    for side in (-1, 1):
        box((.2 + side * .66, -.12, -.62), (1.36, .16, 1.62), 'rose', bevel=.07, rot=(-.16, 0, -side * .14))
        box((.2 + side * .63, -.23, -.6), (1.2, .1, 1.46), 'white', bevel=.04, rot=(-.16, 0, -side * .14))
    for k in range(4):
        z = -.16 - k * .31
        y = -.36 - k * .05
        box((-.92, y, z), (.17, .08, .17), ('blush', 'lav', 'butter', 'peach')[k], bevel=.04)
        tube([(-.7, y + .02, z), (.0, y - .02, z)], .032, 'beige')
        if k < 3:
            tube([(-.97, y - .07, z), (-.92, y - .08, z - .05), (-.82, y - .07, z + .09)], .026, 'cocoa')
    heart((.86, -.45, -.5), .34, 'blush', depth=.12)
    for k in range(7): torus((.2, -.34 + k * .02, .05 - k * .22), .07, .022, 'butter', rot=(0, math.pi / 2, 0))
    # mug
    cyl((1.95, -.3, -1.05), .42, .8, 'lilac', bevel=.14); torus((2.4, -.3, -1.03), .22, .075, 'lilac')
    cyl((1.95, -.3, -.66), .34, .04, 'brown', bevel=0); heart((1.95, -.73, -1.05), .2, 'rose', depth=.1)
    tube([(1.88, -.3, -.5), (2.02, -.3, -.26), (1.9, -.3, -.02)], .035, 'white')
    # books
    for i, (col, w) in enumerate((('lav', 1.15), ('butter', 1.0), ('blush', .9))):
        box((2.85, .45, -1.32 + i * .27), (w, .8, .26), col, bevel=.06, rot=(0, 0, (-.06, .08, -.02)[i]))
        box((2.91, .43, -1.32 + i * .27), (w, .8, .13), 'white', bevel=.02, rot=(0, 0, (-.06, .08, -.02)[i]))
    flower((2.85, .3, -.42), .26, 'white')
    # pencil
    cyl((-.75, -.85, -1.37), .09, 1.2, 'butter', rot=(0, math.pi / 2, .2), bevel=.02)
    cyl((-.1, -.72, -1.37), .09, .18, 'tan', rot=(0, math.pi / 2, .2), r2=.012, bevel=0)
    sphere((-1.37, -.975, -1.37), .1, 'blush')
    bow((-1.4, .9, 2.05), .52, 'blush', tilt=.2)
    heart((3.05, .6, 1.55), .3, 'rose'); sparkle((2.75, .4, .55), .24); sparkle((-1.9, .4, .75), .2, 'butter'); sparkle((-2.95, .4, 1.75), .16, 'lilac')

# ---------------------------------------------------------------- render
def setup(width, height, scale, target, elev, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True); mats.clear()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = width, height
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (1, .9, .9, 1); bg.inputs['Strength'].default_value = .56
    def sun(rot, strength, color, angle):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = strength; l.color = color; l.angle = math.radians(angle)
        o = bpy.data.objects.new('s', l); sc.collection.objects.link(o); o.rotation_euler = [math.radians(a) for a in rot]
    sun((48, -32, 0), 2.1, (1, .95, .9), 40)
    sun((65, 55, 0), .5, (.82, .76, 1), 60)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = scale
    co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    e = math.radians(elev)
    co.location = Vector(target) + Vector((0, -12 * math.cos(e), 12 * math.sin(e)))
    co.rotation_euler = (math.pi / 2 - e, 0, 0)

def render(name, fn, width=300, height=300, scale=3.5, target=(0, 0, 0), elev=9, samples=48):
    setup(width, height, scale, target, elev, samples)
    fn()
    png = f'/tmp/{name}.png'
    bpy.context.scene.render.filepath = png
    bpy.ops.render.render(write_still=True)
    Image.open(png).save(os.path.join(OUT, f'{name}.webp'), 'WEBP', quality=88, method=6)
    print('rendered', name, flush=True)

JOBS = {n[2:]: (f, {}) for n, f in list(globals().items()) if n.startswith('i_')}
JOBS['girl'] = (i_girl, dict(width=600, height=640, scale=3.95, target=(0, 0, -.02), elev=4, samples=64))
JOBS['star'] = (i_star, dict(width=360, height=360, scale=3.2))
JOBS['bow'] = (i_bow, dict(width=300, height=240, scale=3.2, target=(0, 0, -.15)))
JOBS['hero'] = (hero, dict(width=1200, height=880, scale=7.5, target=(0, 0, .72), elev=8, samples=64))

if __name__ == '__main__':
    for n in (sys.argv[1:] or JOBS):
        fn, kw = JOBS[n]
        render(n, fn, **kw)
