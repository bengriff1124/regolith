"""Pictures of grains for the lab microscope, rendered with real shapes, a real pile and real light. python grains.py OUT_DIR name ...
soil: Apollo-like soil (shards, glass beads, agglutinates). soilc: one agglutinate close up. dust: the same, darker and more glass.
berry, berryc: hematite balls on basalt sand, like the pictures of the rover Opportunity. Then lab_pack.py packs them."""
import bpy, sys, math, random
import numpy as np
from mathutils import Vector, noise
out, names = sys.argv[1], sys.argv[2:]
C = lambda h: [((int(h[i:i+2], 16) / 255) ** 2.2) for i in (1, 3, 5)] + [1]

def mat(name, col, col2, rough=.5, trans=0, coat=0, bump=.25, scale=6, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; p = n['Principled BSDF']
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 9
    o = n.new('ShaderNodeObjectInfo'); r = n.new('ShaderNodeMix'); r.data_type = 'RGBA'
    a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .7; l.new(t.outputs['Fac'], a.inputs[0])
    b = n.new('ShaderNodeMath'); b.operation = 'MULTIPLY'; b.inputs[1].default_value = .55; l.new(o.outputs['Random'], b.inputs[0]); l.new(b.outputs[0], a.inputs[2])
    l.new(a.outputs[0], r.inputs['Factor']); r.inputs['A'].default_value = C(col); r.inputs['B'].default_value = C(col2); l.new(r.outputs['Result'], p.inputs['Base Color'])
    g = n.new('ShaderNodeTexCoord'); l.new(g.outputs['Object'], t.inputs['Vector'])
    p.inputs['Roughness'].default_value = rough; p.inputs['Transmission Weight'].default_value = trans; p.inputs['Coat Weight'].default_value = coat; p.inputs['Metallic'].default_value = metal
    u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .06
    t2 = n.new('ShaderNodeTexNoise'); t2.inputs['Scale'].default_value = scale * 2.2; t2.inputs['Detail'].default_value = 12; l.new(g.outputs['Object'], t2.inputs['Vector'])
    l.new(t2.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], p.inputs['Normal'])
    return m

def shard(rnd):
    import bmesh
    b = bmesh.new(); f = Vector((1, rnd.uniform(.55, .95), rnd.uniform(.4, .8)))
    for _ in range(rnd.randint(9, 17)):
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() * rnd.uniform(.8, 1.05); b.verts.new([v[i] * f[i] for i in range(3)])
    bmesh.ops.convex_hull(b, input=b.verts); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    bmesh.ops.triangulate(b, faces=b.faces); bmesh.ops.subdivide_edges(b, edges=b.edges, cuts=5, use_grid_fill=True)
    s = rnd.random() * 99
    for v in b.verts: v.co += v.co.normalized() * (noise.fractal(v.co * 2.2 + Vector((s, 0, 0)), 1, 2, 4) * .07)
    m = bpy.data.meshes.new('shard'); b.to_mesh(m); b.free(); return m

def round_(rnd, bumpy=0, res=4):
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=res, radius=1); s = rnd.random() * 99
    if bumpy:
        for v in b.verts: v.co *= 1 + noise.fractal(v.co * 3 + Vector((s, 0, 0)), 1, 2, 5) * bumpy
    for f in b.faces: f.smooth = True
    m = bpy.data.meshes.new('round'); b.to_mesh(m); b.free(); return m

def agglut(rnd, res=6):
    """a splash of glass that welded grains together: lumpy, full of burst bubbles"""
    import bmesh
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=res, radius=1); s = Vector((rnd.random() * 99, 3, 7))
    pits = [(Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(), rnd.uniform(.07, .2)) for _ in range(11)]
    lump = [(Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(), rnd.uniform(.35, .75), rnd.uniform(.12, .55)) for _ in range(9)]; f = Vector((1, rnd.uniform(.6, .95), rnd.uniform(.55, .85)))
    for v in b.verts:
        d = v.co.normalized(); r = .62 + noise.noise(d * 1.4 + s) * .35 + noise.noise(d * 3.4 + s) * .1 + noise.fractal(d * 7 + s, 1, 2, 3) * .03
        for q, w, h in lump: r += h * math.exp(-(d.angle(q) / w) ** 2)
        for q, w in pits:
            a = d.angle(q) / w
            if a < 1.6: r += w * (-.95 * (1 - a * a) ** .8 if a < 1 else 0) + w * .16 * math.exp(-((a - 1.05) / .22) ** 2)
        v.co = Vector((d.x * f.x, d.y * f.y, d.z * f.z)) * r
    for f in b.faces: f.smooth = True
    m = bpy.data.meshes.new('agg'); b.to_mesh(m); b.free(); return m

def scene(name):
    bpy.ops.wm.read_factory_settings(use_empty=True); rnd = random.Random({'soil': 5, 'soilc': 9, 'dust': 21, 'berry': 4, 'berryc': 8, 'beach': 14}[name])
    sc = bpy.context.scene; berry = name.startswith('berry'); dark = name == 'dust'
    M = {'plag': mat('plag', '#d8d3c6', '#a8a294', .35, .25, .3, .3), 'pyx': mat('pyx', '#6d5a43', '#3b3026', .4, .1, .3), 'bas': mat('bas', '#77736b', '#3c3a37', .8, 0, 0, .8, 9),
         'dark': mat('dark', '#3a3835', '#191817', .3, 0, .6, .5), 'org': mat('org', '#c8641c', '#7a2c0c', .12, .55, 1, .03), 'grn': mat('grn', '#6f9a63', '#3d5f3c', .1, .55, 1, .03), 'blk': mat('blk', '#17161a', '#0d0c0e', .12, 0, 1, .05),
         'agg': mat('agg', '#7a7268', '#2b2826', .38, 0, .35, .22, 4), 'sand': mat('sand', '#6a5242', '#2c2622', .7, 0, .1, .5, 5), 'red': mat('red', '#83604a', '#5f4231', .9, 0, 0, .6, 5), 'hem': mat('hem', '#66625f', '#474447', .72, 0, .06, .16, 9)}
    if dark:
        for k in ('plag', 'pyx', 'bas'): M[k] = mat('d' + k, '#4d4540', '#1f1b19', .45, 0, .3, .6)
        M['dark'] = mat('dd', '#2b2523', '#100e0d', .2, 0, .8, .4); M['agg'] = mat('da', '#3d3531', '#141110', .25, 0, .7, .25, 4)
    objs = []
    def add(me, m, r, x, y, z, shape='CONVEX_HULL', act=True, mass=None):
        o = bpy.data.objects.new('g', me); 
        if not me.materials: me.materials.append(None)
        o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = M[m]
        o.scale = (r, r, r); o.location = (x, y, z); o.rotation_euler = [rnd.uniform(0, 6.28) for _ in range(3)]; sc.collection.objects.link(o); objs.append((o, shape, act)); return o
    S = [shard(rnd) for _ in range(26)]; R = [round_(rnd, 0, 4), round_(rnd, .05, 5), round_(rnd, .03, 5)] + ([round_(rnd, .16, 4) for _ in range(8)] if name == 'beach' else [])
    A = [agglut(rnd, 6 if i < 4 else 5) for i in range(12)] if not berry else []
    close = name in ('soilc', 'berryc'); W = 8 if not close else 6.4   # width of the picture in scene units
    z = .4
    def at(k=.62): return rnd.uniform(-W * k, W * k), rnd.uniform(-W * k * .72, W * k * .72)
    # the big things first, so that they end up deep in the pile, then more on top
    n = 0
    if name == 'beach':   # quartz sand from a beach on Earth: clear, honey-colored and rounded by waves
        Q = [mat('q%d' % i, a, b, .38, .55 if i < 2 else .1, .15, .1, 3) for i, (a, b) in enumerate([('#f0e4cc', '#cfae7c'), ('#e2c08c', '#b9834a'), ('#d8c9b4', '#8f6a4c'), ('#5c4a40', '#3a302c')])]
        for i, m in enumerate(Q): M['q%d' % i] = m
        for i in range(620):
            x, y = at(); me = rnd.choice(R[1:]); o = add(me, rnd.choice(('q0', 'q0', 'q1', 'q1', 'q2', 'q3')) if i % 9 else 'q3', 1, x, y, .4 + i * .012); k = rnd.uniform(.2, .36); o.scale = (k * rnd.uniform(1, 1.3), k, k * rnd.uniform(.7, .95))
    elif berry:
        for i in range(3400 if not close else 2000):
            x, y = at(); r = rnd.uniform(.035, .1) if not close else rnd.uniform(.05, .15); add(rnd.choice(S), 'sand' if rnd.random() < .6 else 'red', r, x, y, .2 + i * .002)
        k = 17 if not close else 4
        for i in range(k):
            x, y = ((-1.15, .1), (1.55, .75), (.9, -1.35), (-2.9, -1.6))[i] if close else at(.5)
            add(rnd.choice(R[1:]), 'hem', rnd.uniform(.36, .56) if not close else (1.25, .95, .8, .7)[i], x, y, 5.4 + i * .75)
    else:
        kinds = [('plag', .22), ('pyx', .2), ('bas', .32), ('dark', .16), ('agg', .07), ('org', .007), ('blk', .015), ('grn', .008)]
        if dark: kinds = [('plag', .1), ('pyx', .2), ('bas', .25), ('dark', .28), ('agg', .17)]
        N = 1700 if not close else 900
        for i in range(N):
            x, y = at(); u = i / N; r = min(.6, .085 * (1 - rnd.random() * .985) ** -.42) * (1 if not close else 1.05)
            q, k = rnd.random(), 'bas'
            for kk, w in kinds:
                if q < w: k = kk; break
                q -= w
            h = .3 + u * 9
            if k == 'agg': add(rnd.choice(A), 'agg', max(r, .17) * 1.05, x, y, h)
            elif k in ('org', 'blk', 'grn'): add(R[0], k, max(.12, r * .8), x, y, h)
            else: add(rnd.choice(S), k, r, x, y, h)
        if close:
            add(agglut(random.Random(77), 7), 'agg', 1.55, -.1, .05, 11); add(R[0], 'org', .42, 2.35, .95, 11.5); add(S[3], 'plag', .8, -2.6, -1.1, 11.2); add(S[7], 'pyx', .7, 2.2, -1.25, 11.2)
    # let them fall into a tray
    bpy.ops.rigidbody.world_add(); rw = sc.rigidbody_world; rw.point_cache.frame_end = 150; rw.substeps_per_frame = 6; sc.frame_end = 150
    col = bpy.data.collections.new('rb'); rw.collection = col
    def body(o, t, shape):
        col.objects.link(o); b = o.rigid_body
        if b: b.type = t; b.collision_shape = shape; b.friction = .9; b.restitution = .02; b.collision_margin = .004; b.use_margin = True; b.linear_damping = .25; b.angular_damping = .5
    for o, s, a in objs: body(o, 'ACTIVE', s)
    def wall(x, y, z, sx, sy, sz):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False)
        o.hide_render = z > 0; body(o, 'PASSIVE', 'BOX'); o.data.materials.append(M['dark' if not berry else 'sand'])
    wall(0, 0, -.5, 40, 40, 1); X, Y = W * .66, W * .5
    for s in (-1, 1): wall(s * (X + .5), 0, 10, 1, 40, 22); wall(0, s * (Y + .5), 10, 40, 1, 22)
    for f in range(1, 151): sc.frame_set(f)
    top = max(o.matrix_world.translation.z for o, *_ in objs); print('pile height', top)
    # light like a microscope's ring lamp plus one strong lamp from the side
    def lamp(loc, e, size, col=(1, 1, 1)):
        d = bpy.data.lights.new('l', 'AREA'); d.energy = e; d.size = size; d.color = col; o = bpy.data.objects.new('l', d); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    lamp((-9, 6, 8), 3600 if not dark else 5200, 1.6, (1, .97, .9)); lamp((8, 3, 9), 800, 4, (.85, .92, 1)); lamp((0, -9, 8), 650, 4)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .3
    cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = (0, -2.6, 22); cam.rotation_euler = (Vector((0, 0, 1)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cd.lens = 100; cd.sensor_width = 100 * W * .9 / 21.4
    cd.dof.use_dof = True; cd.dof.focus_distance = 21.2 - (.4 if close else 0); cd.dof.aperture_fstop = .9 if close else 1.3
    r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 90; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'; sc.cycles.max_bounces = 7
    r.resolution_x, r.resolution_y = 900, 563; r.image_settings.file_format = 'PNG'; r.filepath = f'{out}/{name}.png'; r.threads_mode = 'FIXED'; r.threads = 3
    sc.view_settings.view_transform = 'Filmic' if 'Filmic' in [i.name for i in type(sc.view_settings).bl_rna.properties['view_transform'].enum_items] else 'AgX'
    sc.view_settings.look = 'None'; sc.view_settings.exposure = .3
    bpy.ops.render.render(write_still=True)
for n in names: scene(n)
