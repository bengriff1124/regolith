"""The astronaut: soft suit from distance fields with folds, meshed fine and coarse, normals baked from fine to coarse in Blender.
Hard parts (helmet, pack, controls) come from the kit. Origin: middle of the seat surface, the pilot looks to -z."""
import numpy as np
from kit import *
from models import tube, cable, label, bolts, ring
A = np.array
SK = dict(hip=A([.105, .12, .0]), knee=A([.175, .2, -.45]), ank=A([.165, -.15, -.56]), toe=A([.175, -.215, -.72]), sh=A([.215, .6, .03]), elb=A([.325, .36, -.12]), wri=A([.2, .405, -.345]), hand=A([.165, .41, -.425]))
def cap(P, a, b, ra, rb):
    d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t), t
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def wob(P, f, s):
    r = np.random.RandomState(s); return sum(np.sin(P @ (r.normal(size=3) * f * (1 + .5 * i)) + r.rand() * 6) / (1 + .4 * i) for i in range(5)) / 2.4
def folds(P, t, L, f, amp, s, joints=()):
    """soft creases across a limb, stronger near its joints; and the regular rings of a pressure joint"""
    w = wob(P, 9, s); q = t * L / f + .9 * w; c = (1 - np.abs(np.sin(np.pi * q))) ** 3; c2 = (1 - np.abs(np.sin(np.pi * (t * L / f * .62 - 1.2 * wob(P, 7, s + 9))))) ** 4
    g = .35 + sum(np.exp(-((t * L - j) / .09) ** 2) for j in joints) * .8; out = -amp * g * (c + .8 * c2) + amp * .5 * wob(P, 30, s + 3)
    for j in joints: out += .006 * np.cos((t * L - j) / .032 * 2 * np.pi) * np.exp(-((t * L - j) / .055) ** 4)
    return out
def f_leg(P):
    s = SK; d1, t1 = cap(P, s['hip'], s['knee'], .118, .098); d2, t2 = cap(P, s['knee'], s['ank'], .098, .078); L1 = .47; L2 = .37
    d1 -= folds(P, t1, L1, .07, .010, 1, (.02, L1 - .03)); d2 -= folds(P, t2, L2, .06, .009, 2, (.03, L2 - .03)); d = smin(d1, d2, .03)
    r1 = np.abs(((P - s['ank']) @ ((s['knee'] - s['ank']) / .37)) - .13) - .011; d = smin(d, np.maximum(cap(P, s['knee'], s['ank'], .106, .094)[0], r1), .006)       # boot cuff
    foot = smin(cap(P, s['ank'] + [0, -.02, .0], s['ank'] + [0, -.06, .015], .078, .068)[0], cap(P * [1, 1.0, 1], s['ank'] + [0, -.075, -.03], s['toe'] + [0, 0, 0], .062, .058)[0], .04); foot -= .004 * wob(P, 28, 5)
    q = P - (s['ank'] + s['toe']) / 2 - [0, -.075, 0]; sole = np.linalg.norm(np.maximum(np.abs(q) - [.052, .012, .125], 0), axis=-1) - .014 + .0045 * (np.sin(q[..., 2] * 260) > 0) * (np.abs(q[..., 1]) < .02); foot = np.maximum(foot, -(P[..., 1] + .262))
    return smin(smin(d, foot, .02), sole, .004)
FN = []   # finger bones, wrapped around a bar along x at the hand point
def f_arm(P):
    s = SK; d1, t1 = cap(P, s['sh'], s['elb'], .098, .083); d2, t2 = cap(P, s['elb'], s['wri'], .083, .06); L1 = np.linalg.norm(s['sh'] - s['elb']); L2 = np.linalg.norm(s['wri'] - s['elb'])
    d1 -= folds(P, t1, L1, .055, .009, 11, (.03, L1 - .02)); d2 -= folds(P, t2, L2, .05, .008, 12, (.02, L2 - .05)); d = smin(d1, d2, .025); u = (s['wri'] - s['elb']) / L2; a = (P - s['wri']) @ u
    rad = np.linalg.norm(P - s['wri'] - a[..., None] * u, axis=-1); d = smin(d, np.maximum(rad - .068, np.abs(a + .012) - .012), .003); d = smin(d, np.maximum(rad - .063 + .003 * np.cos(a * 400), np.abs(a - .02) - .02), .004)   # wrist ring and cuff
    h = s['hand']; pal = cap(P, s['wri'] + u * .03, h + [.0, .03, .03], .042, .036)[0]; pal = smin(pal, cap(P, h + [-.032, .034, .012], h + [.034, .034, .012], .022, .022)[0], .02); d = smin(d, pal, .02)
    if not FN:
        for i in range(4):
            x = -.036 + i * .0245; c = [h + A([x, .034 * np.cos(q) + .003, -.034 * np.sin(q)]) for q in np.radians([-15, 45, 110, 175 - 8 * abs(i - 1)])]; FN.extend([(c[k], c[k + 1], .0145 - k * .0008) for k in range(3)])
        FN.extend([(h + A([-.036, .01, .035]), h + A([-.05, -.016, .02]), .017), (h + A([-.05, -.016, .02]), h + A([-.034, -.036, -.004]), .015)])
    fg = 9.
    for a0, b0, r in FN: fg = np.minimum(fg, cap(P, a0, b0, r, r * .96)[0])
    return smin(d, fg, .006)
def f_torso(P):
    Q = P / [1.12, 1, .84]; d, t = cap(Q, A([0, .12, .03]), A([0, .54, .03]), .172, .19); d *= .9; d -= folds(P, t, .42, .085, .010, 21, (.03, .2)); d = smin(d, cap(P, A([-.17, .585, .03]), A([.17, .585, .03]), .112, .112)[0] - .004 * wob(P, 22, 8), .05)
    for q in (-1, 1): d = smin(d, cap(P, A([q * .06, .1, .0]), A([q * .16, .13, -.12]), .12, .112)[0], .03)
    d = np.minimum(d, 9); y = P[..., 1]; belt = np.maximum(d - .008, np.abs(y - .235 - .02 * np.sin(P[..., 0] * 5)) - .02); return smin(d, belt, .004)
def mesh(f, lo, hi, h):
    from skimage.measure import marching_cubes
    n = [int((b - a) / h) + 1 for a, b in zip(lo, hi)]; D = np.empty(n, 'f'); g = [np.arange(k) * h + a for k, a in zip(n, lo)]
    for i, x in enumerate(g[0]): Y, Z = np.meshgrid(g[1], g[2], indexing='ij'); D[i] = f(np.stack([np.full_like(Y, x), Y, Z], -1))
    V, F, _, _ = marching_cubes(D, 0); return V * h + lo, F[:, ::-1]
SOFT = [('torso', f_torso, (-.36, -.03, -.27), (.36, .73, .22), 1800), ('arms', f_arm, (.08, .22, -.50), (.45, .74, .16), 2300), ('legs', f_leg, (.0, -.29, -.81), (.31, .34, .15), 2100)]
def soft(px=512, h=.0045):
    """returns {name: (V, F, UV per corner, normal map, albedo)}"""
    import bpy
    out = {}
    for name, f, lo, hi, nt in SOFT:
        V, F = mesh(f, A(lo), A(hi), h); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .06
        obs = []
        for k in ('hi', 'lo'):
            me = bpy.data.meshes.new(k); me.from_pydata(V.tolist(), [], F.tolist()); me.shade_smooth(); o = bpy.data.objects.new(k, me); sc.collection.objects.link(o); obs.append(o)
        a, b = obs; bpy.context.view_layer.objects.active = b; b.select_set(True); m = b.modifiers.new('s', 'SMOOTH'); m.iterations = 6; m.factor = .5; bpy.ops.object.modifier_apply(modifier='s'); m = b.modifiers.new('d', 'DECIMATE'); m.ratio = nt / len(F); bpy.ops.object.modifier_apply(modifier='d')
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.4, island_margin=.012); bpy.ops.object.mode_set(mode='OBJECT')
        mt = bpy.data.materials.new('x'); mt.use_nodes = True; b.data.materials.append(mt); nd = mt.node_tree.nodes.new('ShaderNodeTexImage'); mt.node_tree.nodes.active = nd; mh = bpy.data.materials.new('h'); a.data.materials.append(mh); res = []
        a.select_set(True)
        for typ in ('NORMAL', 'AO'):
            im = bpy.data.images.new(typ, px, px, float_buffer=True, is_data=True); nd.image = im; bpy.ops.object.bake(type=typ, use_selected_to_active=True, cage_extrusion=.014, max_ray_distance=.04, margin=6); q = np.empty(px * px * 4, 'f'); im.pixels.foreach_get(q); res.append(q.reshape(px, px, 4)[..., :3])   # first row is v=0
        me = b.data; co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); lv = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', lv); uv = np.empty(len(me.loops) * 2, 'f'); me.uv_layers.active.data.foreach_get('uv', uv)
        out[name] = (co.reshape(-1, 3), lv.reshape(-1, 3), uv.reshape(-1, 3, 2), res[0], res[1][..., 0]); print('suit', name, len(F), '->', len(lv) // 3)
    return out

def astro(S):
    m = Model(); 
    def put(name, mir, split):
        V, F, U, _, _ = S[name]; V = V.copy(); U = U.copy(); F = F.copy()
        if mir: V[:, 0] *= -1; F = F[:, ::-1]; U = U[:, ::-1]
        fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); vn = np.zeros_like(V); [np.add.at(vn, F[:, i], fn) for i in range(3)]; vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12
        c = V[F].mean(1); c[:, 0] = np.abs(c[:, 0]); k = split(c)
        for i, mt in enumerate((Mat(name, '#d6d2c6', .92), Mat(name, '#ffffff', .85, 0, 'paint'), Mat(name, '#55585a', .8), Mat(name, '#8b8d8a', .85))):
            q = k == i
            if q.any(): p = Part(V, np.c_[F[q], F[q][:, 2]], None, np.concatenate([U[q], U[q][:, 2:]], 1), 180); p.N = vn; p.m = mt; p.own = True; p.d = 0; m.P.append(p)
    s = SK
    def legs(c): t = (c - s['knee']) @ (s['ank'] - s['knee']) / .37 ** 2; r = np.where((t > .1) & (t < .18) & 0, 1, 0); return np.where(c[:, 1] < -.225, 2, np.where((t > .68) | (c[:, 1] < -.12), 3, np.where((t > .5) & (t < .6), 1, r)))
    def arms(c): u = s['wri'] - s['elb']; t = (c - s['wri']) @ u / (u @ u); e = s['elb'] - s['sh']; q = (c - s['sh']) @ e / (e @ e); return np.where(t > .1, np.where((c[:, 2] < s['hand'][2] - .012), 2, 3), np.where((q > .42) & (q < .6) & (t < -.3), 1, 0))
    put('legs', 0, legs); put('arms', 0, arms); m.mir = len(m.P)       # the first parts are mirrored to the other side when the game unpacks them
    put('torso', 0, lambda c: np.where(np.abs(c[:, 1] - .235) < .021, 3, 0))
    # helmet: shell, visor with frame, sun shade, lights
    hy, hz = .895, -.005; ell = lambda th, ph, r: (r[0] * np.sin(ph) * np.sin(th), hy + r[1] * np.cos(ph), hz - r[2] * np.sin(ph) * np.cos(th))
    rs = (.166, .178, .178); m.add(sheet(lambda u, v: ell(1.12 + u * (2 * np.pi - 2.24), .05 + v * 2.42, rs), 19, 11, .012), 'white'); m.add(sheet(lambda u, v: ell(-1.2 + 2.4 * u, .02 + v * .92, rs), 13, 7, .012), 'white')
    m.add(sheet(lambda u, v: ell(-1.2 + 2.4 * u, 2.08 + v * .42, rs), 13, 4, .012), 'white'); vs = (.161, .172, .176); m.add(sheet(lambda u, v: ell(-1.25 + 2.5 * u, .72 + v * 1.5, vs), 19, 12, .004), 'visor')
    rim = [(-1.15, .96), (-.75, .9), (0, .87), (.75, .9), (1.15, .96), (1.24, 1.5), (1.12, 2.0), (.7, 2.1), (0, 2.13), (-.7, 2.1), (-1.12, 2.0), (-1.24, 1.5), (-1.15, .96)]; m.add(tube([ell(a, b, (.17, .182, .184)) for a, b in rim], .009, 6, .06, False), 'grey')
    m.add(sheet(lambda u, v: ell(-1.0 + 2.0 * u, .93 - .3 * v, tuple(A((.176, .186, .188)) + .022 * (1 - v) ** 2)), 13, 5, .006), 'trim')
    for q in (-1, 1):
        m.add(cyl(.036, .036, .025, 18), 'grey', q * .176, hy + .005, hz - .03, rz=np.pi / 2); m.add(box(.036, .045, .075, .012, 2), 'dark', q * .172, hy + .088, hz - .07, 0, -q * .2); m.add(cyl(.013, .013, .008, 10), 'lamp', q * .18, hy + .088, hz - .112, rx=np.pi / 2)
    m.add(lathe([(.15, .69), (.17, .695), (.176, .715), (.17, .735), (.155, .742), (.15, .76)], 26), 'alu', 0, 0, .0); m.add(lathe([(.171, .7), (.181, .705), (.181, .722), (.171, .727)], 26), 'paint')
    # life support pack
    m.add(box(.44, .52, .2, .045, 3, .06, .012, 9, 31), 'quilt', 0, .37, .285); m.add(box(.45, .16, .22, .05, 3, .08), 'white', 0, .665, .285); m.add(box(.4, .1, .19, .03, 2), 'grey', 0, .1, .285); m.add(box(.3, .012, .012, .004), 'paint', 0, .69, .397); m.add(box(.26, .2, .02, .01), 'white', 0, .42, .392)
    label(m, .09, .09, .07, .43, .4035, tile=14); label(m, .1, .06, -.06, .44, .4035, tile=9); 
    for q in (-1, 1): m.add(lathe([(0, 0), (.035, .01), (.042, .03), (.042, .3), (.035, .33), (.012, .34), (.012, .36), (0, .36)], 14), 'alu', q * .235, .16, .3); m.add(tube([(q * .15, .72, .22), (q * .15, .73, .1), (q * .145, .66, -.12), (q * .15, .45, -.155), (q * .2, .3, -.08), (q * .22, .24, .2)], .013, 5, .06), 'strap', scale=(1, 1, 1))
    m.add(cyl(.004, .004, .22, 6, .001), 'cableb', .17, .83, .33); 
    # chest unit with switches, two hoses
    m.add(box(.23, .15, .075, .018, 2), 'grey', 0, .47, -.175, .1); m.add(box(.2, .03, .06, .008), 'plas', 0, .55, -.165, .1); label(m, .08, .05, -.05, .49, -.2165, .1, np.pi, 0, 9)
    for i in range(3): m.add(cyl(.014, .016, .02, 10, .003), ['orange', 'dark', 'steel'][i], -.02 + i * .042, .435, -.212, rx=-np.pi / 2 + .1, detail=1)
    for q, c in ((-1, 'cable'), (1, 'cabler')):
        P = [(q * .07, .41, -.2), (q * .1, .36, -.23), (q * .2, .33, -.17), (q * .255, .38, .0), (q * .24, .42, .2)]; m.add(tube(P, .017, 8, .06), c); m.add(cyl(.024, .024, .03, 12), 'steel', q * .07, .41, -.2, rx=.8)
    # controller: a column between the knees with a bar that both hands hold
    h = s['hand']; m.add(tube([(-h[0] - .06, h[1], h[2]), (h[0] + .06, h[1], h[2])], .0165, 10), 'rubber'); m.add(cyl(.028, .028, .14, 14), 'dark', 0, h[1], h[2], rz=np.pi / 2); m.add(tube([(0, h[1], h[2]), (0, h[1] - .06, h[2] - .03), (0, .3, -.62), (0, .27, -.86)], .018, 8, .06), 'alu')
    m.add(box(.1, .07, .03, .01), 'plas', 0, h[1] + .035, h[2], -.5); m.add(box(.07, .04, .004, .001), 'glass', 0, h[1] + .044, h[2] + .014, -.5)
    return m
