"""Modelling kit for Regolith: rounded boxes, tubes, lathes, sheets, soft blankets. Everything is in game space
(metres, y up, front is -z). A Model collects parts, welds and weights the normals, bakes ambient occlusion
per vertex in Blender (Cycles) and packs itself into a compact block. See models.py for the designs."""
import numpy as np, zlib, struct
LAYER = dict(paint=0, foil=1, fabric=2, metal=3, wire=4, plastic=5, solar=6, quilt=7, torso=8, arms=9, legs=10, decal=11)
TILE = [.8, .8, .11, .3, .15, .22, 1, .42, 1, 1, 1, 1]
SLOT = dict(none=0, paint=1, trim=2, lamp=3, tail=4, screen=5, glass=6)

def lin(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

class Mat:
    def __init__(s, layer, col='#ffffff', rough=.5, metal=0., slot='none'):
        s.layer, s.col, s.rough, s.metal, s.slot = LAYER[layer], lin(col), rough, metal, SLOT[slot]

M = dict(
    paint=Mat('paint', '#ffffff', .42, .0, 'paint'), trim=Mat('paint', '#ffffff', .5, .0, 'trim'),
    white=Mat('paint', '#d9d7d0', .48), grey=Mat('paint', '#80847f', .55), dark=Mat('paint', '#26292b', .6),
    foil=Mat('foil', '#d8a352', .44, 1), silver=Mat('foil', '#c9c8c4', .42, 1), black=Mat('foil', '#1d1c1e', .5, .1),
    alu=Mat('metal', '#a9acac', .42, 1), steel=Mat('metal', '#7c8083', .36, 1), ti=Mat('metal', '#8d877e', .45, 1),
    gun=Mat('metal', '#3d4043', .45, .9), brass=Mat('metal', '#b08d4a', .35, 1),
    cloth=Mat('fabric', '#cfcbbf', .92), web=Mat('fabric', '#5d6057', .9), strap=Mat('fabric', '#33363a', .85),
    red=Mat('fabric', '#a8321c', .85), quilt=Mat('quilt', '#d6d3c9', .75), quiltg=Mat('quilt', '#8e9090', .7),
    rubber=Mat('plastic', '#17181a', .8), plas=Mat('plastic', '#2b2e31', .6), cable=Mat('plastic', '#d4d1c6', .6),
    cableb=Mat('plastic', '#1b1c1e', .55), cabler=Mat('plastic', '#9c3418', .6), orange=Mat('plastic', '#d2561c', .55),
    glass=Mat('plastic', '#0a0d12', .06, .2, 'glass'), solar=Mat('solar', '#1a2744', .22, .35),
    wire=Mat('wire', '#a5a29b', .45, 1), lamp=Mat('plastic', '#fff6e0', .2, 0, 'lamp'), tail=Mat('plastic', '#c01a0c', .3, 0, 'tail'),
    decal=Mat('decal', '#e8e6de', .55), decald=Mat('decal', '#d8b53a', .55), screen=Mat('decal', '#9fd8e8', .2, 0, 'screen'),
    bell=Mat('metal', '#5b544d', .5, .85), char=Mat('metal', '#1f1d1c', .75, .4), visor=Mat('plastic', '#d79a3c', .05, 1, 'glass'),
)

def rot(rx=0, ry=0, rz=0):
    c, s = np.cos, np.sin
    X = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]])
    Y = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]])
    Z = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]])
    return X @ Y @ Z          # the same order as three.js 'XYZ'

def to_dir(d):                # turns +y toward d
    d = np.asarray(d, float); d = d / np.linalg.norm(d); a = np.array([0, 1., 0]); v = np.cross(a, d); c = d[1]
    if c < -.99999: return np.diag([1., -1, -1])
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)

class Part:
    """V points, F faces with 4 corners (last one repeated for a triangle), E wear on the edge per point, U own texture coordinates or None"""
    def __init__(s, V, F, E=None, U=None, crease=40):
        s.V = np.asarray(V, float); s.F = np.asarray(F, int); s.E = np.zeros(len(s.V)) if E is None else np.asarray(E, float)
        s.U = U; s.crease = crease; s.m = None; s.N = None      # N: own normals per point
    def at(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, scale=None, R=None):
        if s.U is None: s.U = s.boxuv()
        V = s.V * (1 if scale is None else np.asarray(scale))
        s.V = V @ (rot(rx, ry, rz) if R is None else R).T + np.array([x, y, z]); return s
    def flip(s):               # keeps the repeated corner of a triangle at the end
        t = s.F[:, 2] == s.F[:, 3]; i = np.where(t[:, None], [2, 1, 0, 0], [3, 2, 1, 0]); s.F = np.take_along_axis(s.F, i, 1)
        if s.U is not None: s.U = np.take_along_axis(s.U, i[:, :, None], 1)
        return s
    def fn(s):
        a, b, c, d = (s.V[s.F[:, i]] for i in range(4)); n = np.cross(c - a, d - b)
        t = s.F[:, 2] == s.F[:, 3]
        n[t] = np.cross(b[t] - a[t], c[t] - a[t]); return n / 2
    def boxuv(s):             # metres, projected from the side each face looks to; scaled by the material later
        n = np.abs(s.fn()); k = n.argmax(1); P = s.V[s.F]; o = np.random.rand(2) * 3
        U = np.empty(P.shape[:2] + (2,)); ax = [(2, 1), (0, 2), (0, 1)]
        for i, (a, b) in enumerate(ax): q = k == i; U[q, :, 0] = P[q][:, :, a]; U[q, :, 1] = P[q][:, :, b]
        return U + o

def join(*ps):
    ps = [p for p in ps if p is not None]
    for p in ps:
        if p.U is None: p.U = p.boxuv()
    n = np.cumsum([0] + [len(p.V) for p in ps])
    return Part(np.vstack([p.V for p in ps]), np.vstack([p.F + n[i] for i, p in enumerate(ps)]), np.concatenate([p.E for p in ps]), np.concatenate([p.U for p in ps]))

def grid(nu, nv, wrap=False):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); a = i * nv + j
    return np.stack([a, a + nv, a + nv + 1, a + 1], -1).reshape(-1, 4)

def box(w, h, d, b=.015, seg=1, sub=.22, puff=0, freq=9, seed=0):
    """rounded box; puff blows the faces up like a padded blanket"""
    H = np.array([w, h, d]) / 2; b = min(b, H.min() * .95); ax = []
    if seg == 1 and not puff and (H.max() < .2 or np.sort(H)[1] < .035): return chamfer(H, b)
    for q in H:
        e = [b * (1 - np.tan(np.pi / 4 * k / seg)) for k in range(seg + 1)][::-1]; n = max(1, int(np.ceil(2 * (q - b) / sub)))
        lo = [-q + x for x in e]; ax.append(np.array(lo[:-1] + list(np.linspace(-q + b, q - b, n + 1)) + [-x for x in lo[:-1]][::-1]))
    V, F, E, o = [], [], [], 0
    for k in range(3):
        u, v = [(1, 2), (2, 0), (0, 1)][k]
        for s in (-1, 1):
            A, B = np.meshgrid(ax[u], ax[v], indexing='ij'); P = np.empty(A.shape + (3,)); P[..., u] = A; P[..., v] = B; P[..., k] = s * H[k]
            nu, nv = A.shape; f = grid(nu, nv); f = f if s > 0 else f[:, ::-1]; V.append(P.reshape(-1, 3)); F.append(f + o); o += nu * nv
    V = np.vstack(V); F = np.vstack(F); c = np.clip(V, -(H - b), H - b); D = V - c; L = np.linalg.norm(D, axis=1, keepdims=True) + 1e-9
    E = (np.sort(np.abs(D), 1)[:, 1] > b * .25).astype(float); V = c + b * D / L
    if puff:
        N = D / L; r = np.random.RandomState(seed); s = np.zeros(len(V))
        for i in range(7):
            q = r.normal(size=3) * freq * (.6 + .3 * i); s += np.abs(np.sin(V @ q + r.rand() * 6)) / (1 + .5 * i)
        edge = np.prod(np.clip((H + 1e-6 - np.abs(V)) / (np.minimum(H, .12) * 1.0) + (np.abs(N) > .7), 0, 1), 1)
        V = V + N * (puff * (s / 3.2 - .35) * (.35 + .65 * edge))[:, None]
    return Part(V, F, E, crease=50 if not puff else 70)

def chamfer(H, b):        # small box: 6 faces, 12 edges, 8 corners
    V, F, E = [], [], []; add = lambda ps, e: (F.append([len(V) + min(i, len(ps) - 1) for i in range(4)]), V.extend(ps), E.extend([e] * len(ps)))
    S = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; p = lambda s, k: np.array([s[i] * (H[i] - (0 if i == k else b)) for i in range(3)])
    def sg(k, a, q): v = [0, 0, 0]; v[k] = a; v[(k + 1) % 3], v[(k + 2) % 3] = q; return v
    def out(ps): c = np.mean(ps, 0); return ps if np.cross(ps[1] - ps[0], ps[2] - ps[0]) @ c > 0 else ps[::-1]
    for k in range(3):
        for a in (-1, 1): add(out([p(sg(k, a, q), k) for q in S]), 0)
        i, j = (k + 1) % 3, (k + 2) % 3
        for q in S: add(out([p(sg(k, t, q), m) for t, m in ((-1, i), (1, i), (1, j), (-1, j))]), 1)
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1): add(out([p((x, y, z), k) for k in range(3)]), 1)
    return Part(V, F, E, crease=50)

def lathe(prof, n=24, a0=0, a1=2 * np.pi, crease=35):
    """prof: (radius, y) from bottom to top, outside to the right"""
    prof = np.asarray(prof, float); full = abs(a1 - a0 - 2 * np.pi) < 1e-6; t = np.linspace(a0, a1, n + 1); m = len(prof)
    V = np.stack([np.outer(np.cos(t), prof[:, 0]), np.tile(prof[:, 1], (n + 1, 1)), np.outer(np.sin(t), prof[:, 0])], -1).reshape(-1, 3)
    F = grid(n + 1, m)[:, ::-1]; l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]); rm = prof[:, 0].max()
    uv = np.stack([np.repeat(t * rm, m), np.tile(l, n + 1)], -1) + np.random.rand(2) * 3; E = np.zeros(len(V))
    for k in range(1, m - 1):
        a = prof[k] - prof[k - 1]; c = prof[k + 1] - prof[k]
        if abs(np.degrees(np.arctan2(a[0] * c[1] - a[1] * c[0], a @ c))) > 30: E[k::m] = .8
    return Part(V, F, E, uv[F], crease)

def cyl(r0, r1, h, n=20, b=.01, cap=True):
    b = min(b, h * .4, r0 * .5, r1 * .5)
    if cap and max(r0, r1) < .034: return lathe([(0, -h / 2), (r0, -h / 2), (r1, h / 2), (0, h / 2)], min(n, 10))
    return lathe(([(0, -h / 2)] if cap else []) + [(r0 - b, -h / 2), (r0, -h / 2 + b), (r1, h / 2 - b), (r1 - b, h / 2)] + ([(0, h / 2)] if cap else []), n)

def tube(P, r=.02, n=8, bend=.06, cap=True, seg=3, rfun=None):
    """a pipe through the points P, with rounded corners of radius `bend`"""
    P = [np.asarray(p, float) for p in P]; Q = [P[0]]
    for i in range(1, len(P) - 1):
        a, b, c = P[i - 1], P[i], P[i + 1]
        if bend <= 0: Q.append(b); continue
        u = a - b; v = c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); d = min(bend, lu * .48, lv * .48)
        s, e = b + u / lu * d, b + v / lv * d
        Q += [(1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e for t in np.linspace(0, 1, seg + 1)]
    Q.append(P[-1]); Q = np.array([q for i, q in enumerate(Q) if i == 0 or np.linalg.norm(q - Q[i - 1]) > 1e-6]); T = np.gradient(Q, axis=0); T[0] = Q[1] - Q[0]; T[-1] = Q[-1] - Q[-2]; T /= np.linalg.norm(T, axis=1, keepdims=True)
    x = np.cross(T[0], [0, 1, 0] if abs(T[0][1]) < .9 else [1, 0, 0]); x /= np.linalg.norm(x); R = []; t = np.linspace(0, 2 * np.pi, n + 1)
    for i, q in enumerate(Q):
        x = x - T[i] * (x @ T[i]); x /= np.linalg.norm(x); y = np.cross(T[i], x); k = r if rfun is None else r * rfun(i / (len(Q) - 1)); R.append(q + k * (np.outer(np.cos(t), x) + np.outer(np.sin(t), y)))
    V = np.vstack(R); F = grid(len(Q), n + 1)[:, ::-1]; l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))])
    U = np.stack([np.tile(t * r, len(Q)), np.repeat(l, n + 1)], -1)[F] + np.random.rand(2)
    if cap:
        k = len(V); V = np.vstack([V, Q[0], Q[-1]]); f0 = [[i + 1, i, k, k] for i in range(n)]; b = (len(Q) - 1) * (n + 1); f1 = [[b + i, b + i + 1, k + 1, k + 1] for i in range(n)]
        F = np.vstack([F, f0, f1]); U = np.vstack([U, np.zeros((2 * n, 4, 2))])
    return Part(V, F, None, U, 50)

def sheet(f, nu, nv, th=.006):
    """a curved plate: f(u,v) gives the middle surface, u and v from 0 to 1"""
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); P = np.array([f(a, b) for a, b in zip(u.ravel(), v.ravel())]).reshape(nu, nv, 3)
    du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
    A = (P + N * th / 2).reshape(-1, 3); B = (P - N * th / 2).reshape(-1, 3); g = grid(nu, nv); k = nu * nv; F = [g, g[:, ::-1] + k]
    rim = list(range(nv)) + [i * nv + nv - 1 for i in range(1, nu)] + [(nu - 1) * nv + j for j in range(nv - 2, -1, -1)] + [i * nv for i in range(nu - 2, 0, -1)]
    rim.append(rim[0]); F.append(np.array([[rim[i + 1], rim[i], rim[i] + k, rim[i + 1] + k] for i in range(len(rim) - 1)]))
    E = np.zeros(2 * k); E[rim] = 1; E[np.array(rim) + k] = 1; F = np.vstack(F)
    p = Part(np.vstack([A, B]), F, E); lu = np.linalg.norm(np.diff(P[:, nv // 2], axis=0), axis=1).sum(); lv = np.linalg.norm(np.diff(P[nu // 2], axis=0), axis=1).sum()
    uv = np.stack([u.ravel() * lu, v.ravel() * lv], -1); p.U = np.vstack([uv, uv])[F]; return p

def quad(w, h, uv=(0, 0, 1, 1)):  # a flat picture facing +z
    x, y = w / 2, h / 2; a, b, c, d = uv
    return Part([[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]], [[0, 1, 2, 3]], None, np.array([[[a, b], [c, b], [c, d], [a, d]]], float))

def bolt(r=.012, h=.008):
    return lathe([(r * 1.5, 0), (r * 1.5, h * .3), (r, h * .3), (r, h), (0, h)], 6)

class Model:
    def __init__(s): s.P = []; s.detail = 0
    def add(s, part, mat, *a, detail=None, uv=None, **k):
        """uv='own' keeps texture coordinates as 0 to 1"""
        v = (part.V[part.F[:, 0]] * part.fn()).sum()          # turn parts that came out inside out
        if v < -1e-9: part.flip()
        part.at(*a, **k); part.m = M[mat] if isinstance(mat, str) else mat; e = np.ptp(part.V, axis=0)
        if part.m.layer == 5 or part.m.layer == 0 and part.m.slot == 0 or part.m.layer in (0, 3) and (e.max() < .11 or np.sort(e)[1] < .035): part.U = np.zeros_like(part.U) + np.random.rand(2) * 3      # too small to show a texture: one point of it saves many seams
        part.own = uv == 'own' or part.m.layer in (6, 8, 9, 10, 11); part.d = s.detail if detail is None else detail; s.P.append(part); return part
    def build(s):
        out = []
        for p in s.P:
            keep = np.linalg.norm(p.fn(), axis=1) > 1e-10; F = p.F[keep]; U = p.U[keep]; p.F = F; n = p.fn()
            _, w = np.unique(np.round(p.V * 5e3).astype(int), axis=0, return_inverse=True); w = w.ravel(); W = w[F]
            un = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-15); N = np.zeros((len(F), 4, 3)); inc = [[] for _ in range(w.max() + 1)]
            for f in range(len(F)):
                for c in set(W[f]): inc[c].append(f)
            cs = np.cos(np.radians(p.crease))
            for f in range(len(F)):
                for c in range(4):
                    I = np.array(inc[W[f, c]]); 
                    if p.N is not None: N[f, c] = p.N[F[f, c]]; continue
                    I = I[un[I] @ un[f] > cs]; v = n[I].sum(0); N[f, c] = v / (np.linalg.norm(v) + 1e-15)
            m = p.m; T = 1 if p.own else TILE[m.layer]; n4 = len(F) * 4
            U = U / T; U = U if p.own else U - np.floor(U.reshape(-1, 2).mean(0))
            C = np.concatenate([p.V[F].reshape(n4, 3), N.reshape(n4, 3), U.reshape(n4, 2), p.E[F].reshape(n4, 1)], 1)
            mt = np.tile([*m.col, m.layer, m.rough * 255, m.metal * 255, m.slot], (n4, 1)); C = np.concatenate([C, mt], 1)
            key = np.round(C * np.array([1e4] * 3 + [90] * 3 + [900] * 2 + [100] + [1] * 7)).astype(np.int64); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
            q = inv.ravel().reshape(-1, 4); t1 = q[:, [0, 1, 2]]; t2 = q[F[:, 2] != F[:, 3]][:, [0, 2, 3]]; out.append((C[ix], np.vstack([t1, t2]), p.d))
        o = 0; V = []; T = [[], []]
        for c, t, d in out: V.append(c); T[d].append(t + o); o += len(c)
        s.V = np.vstack(V); s.src = [(len(c), len(t), d) for c, t, d in out]; s.T = [np.vstack(t) if t else np.zeros((0, 3), int) for t in T]; s.order(); return s
    def order(s):   # neighbours close together, so that the numbers pack well
        t = np.vstack(s.T); seen = np.full(len(s.V), -1); k = 0
        for v in t.ravel():
            if seen[v] < 0: seen[v] = k; k += 1
        inv = np.empty(k, int); u = seen >= 0; inv[seen[u]] = np.nonzero(u)[0]; s.V = s.V[inv]; s.T = [seen[x] for x in s.T]
    def ao(s, extra=[], samples=96, dist=1.2):
        import bpy
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
        sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = dist; me = bpy.data.meshes.new('m'); t = np.vstack(s.T); me.from_pydata(s.V[:, :3].tolist(), [], t.tolist())
        me.validate(); me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color_index = 0; me.normals_split_custom_set_from_vertices(np.ascontiguousarray(s.V[:, 3:6], 'f')); ob = bpy.data.objects.new('m', me); sc.collection.objects.link(ob)
        mt = bpy.data.materials.new('x'); me.materials.append(mt)
        for V, T in extra:
            m2 = bpy.data.meshes.new('e'); m2.from_pydata(np.asarray(V).tolist(), [], np.asarray(T).tolist()); o2 = bpy.data.objects.new('e', m2); sc.collection.objects.link(o2)
        bpy.context.view_layer.objects.active = ob; ob.select_set(True); sc.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
        a = np.empty(len(s.V) * 4, 'f'); me.color_attributes['ao'].data.foreach_get('color', a); a = np.clip(a.reshape(-1, 4)[:, 0], 0, 1)
        # points buried in another part would smear black over a big face: give them the light of their neighbours
        for _ in range(3):
            w = np.zeros(len(a)); q = np.zeros(len(a))
            for i, j in ((0, 1), (1, 2), (2, 0)): np.add.at(w, t[:, i], a[t[:, j]] > .06); np.add.at(q, t[:, i], np.where(a[t[:, j]] > .06, a[t[:, j]], 0))
            b = a < .06; a = np.where(b & (w > 0), q / np.maximum(w, 1) * .55, a)
        s.A = a; return s
    def pack(s, meta=None):
        V, n = s.V, len(s.V); lo = V[:, :3].min(0); hi = V[:, :3].max(0); sc = max((hi - lo).max() / 65535, .0008)
        dif = lambda a: np.diff(np.concatenate([np.zeros((1, a.shape[1]), np.int64), a.astype(np.int64)]), axis=0).T      # differences, one column after the other
        d8 = lambda a: (dif(a) & 255).astype(np.uint8).tobytes()
        split = lambda x: (x & 255).astype(np.uint8).tobytes() + (x >> 8 & 255).astype(np.uint8).tobytes()
        P = np.round((V[:, :3] - lo) / sc); N = np.round(V[:, 3:6] * 42); U = np.round(V[:, 6:8] * 1024); q = np.isin(V[:, 12], (0, 1, 2, 3, 5, 7)); U[q] = np.round(U[q] / 10) * 10
        if np.abs(U).max() > 32767: print('  texture coordinates too large', np.abs(U).max() / 1024); U = np.clip(U, -32767, 32767)
        C = np.concatenate([V[:, 9:12], np.round(s.A[:, None] * 42) * 6], 1); Q = np.concatenate([V[:, 12:16], np.round(V[:, 8:9] * 255)], 1)
        T = np.vstack(s.T).ravel(); mx = np.maximum.accumulate(np.concatenate([[-1], T]))[:-1] + 1          # each corner: distance back from the newest point
        body = split(dif(P)) + (N.T.astype(np.int64) & 255).astype(np.uint8).tobytes() + split(dif(U)) + d8(C) + d8(Q) + split((mx - T)[None])
        head = dict(n=n, i=[len(s.T[0]) * 3, len(s.T[1]) * 3], o=[round(float(v), 5) for v in lo], s=float('%.6g' % sc), **(meta or {}))
        c = zlib.compressobj(9, zlib.DEFLATED, -15); z = c.compress(body) + c.flush(); print('  %d points, %d + %d triangles, %d KB packed' % (n, len(s.T[0]), len(s.T[1]), len(z) // 1024)); return head, z
