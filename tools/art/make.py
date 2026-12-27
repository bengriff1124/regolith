"""tools/turn.sh /home/user/t/py/bin/python tools/art/make.py [names]  ->  data/data_models.js  (needs scikit-image on PYTHONPATH for the suit)"""
import sys, os, json, base64, pickle, io, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import numpy as np, kit, models as D
from PIL import Image
W = os.environ.get('ART', '/tmp/regolith-art'); os.makedirs(W, exist_ok=True); one = '--one' in sys.argv; names = [a for a in sys.argv[1:] if a != '--one']; import subprocess, functools
want = lambda n: n in names or not (one or names) or not (one or os.path.exists(f'{W}/{n}.pkl'))
def go(n, f):
    if not want(n): return pickle.load(open(f'{W}/{n}.pkl', 'rb')) if os.path.exists(f'{W}/{n}.pkl') else None
    if not one:              # each model gets its own process, because Blender may crash after many bakes in one
        for _ in range(3):
            if subprocess.run([sys.executable, os.path.abspath(__file__), '--one', n]).returncode == 0: break
        return pickle.load(open(f'{W}/{n}.pkl', 'rb'))
    np.random.seed(7); print(n, flush=True); r = f(); pickle.dump(r, open(f'{W}/{n}.pkl', 'wb')); sys.stdout.flush(); os._exit(0)
def soft(): import suit; return suit.soft()
S = go('soft', soft)
def astro():
    import suit; m = suit.astro(S).build(); k, t = (sum(q[i] for q in m.src[:m.mir]) for i in (0, 1)); assert set(m.T[0][:t].ravel()) == set(range(k))
    m.mirror = [k, t * 3]; return m.ao([(m.V[:k, :3] * [-1, 1, 1], m.T[0][:t])])
As = go('astro', astro)
def rover(f, wr):
    def g():
        m = f().build(); k, t = As.mirror; ex = [q for p in m.seats for q in ((As.V[:, :3] + p, As.T[0]), (As.V[:k, :3] * [-1, 1, 1] + p, As.T[0][:t // 3]))]; w = kit.Model(); 
        for x, z, a in ((1.08, -1.45, 0), (1.08, 1.45, 0), (-1.08, -1.45, np.pi), (-1.08, 1.45, np.pi)): w.add(D.lathe([(wr, -.16), (wr, .16)], 20), 'steel', x, -.55, z, rz=np.pi / 2); 
        w.build(); return m.ao(ex + [(w.V[:, :3], w.T[0])])
    return g
L = {}
def add(n, m, **meta):
    if one: return
    print(n); L[n] = m.pack(meta)
add('astro', As, mir=As.mirror)
for n, wr in (('pebble', .46), ('mule', .52), ('skipper', .46), ('lantern', .48)):
    m = go(n, rover(getattr(D, n), wr)); add(n, m, plate=m.plate, seats=m.seats)
for n in ('wheel', 'carrier', 'arm', 'damper', 'lander', 'drone', 'jetdrone', 'rotor', 'robot'):
    if hasattr(D, n): m = go(n, lambda: getattr(D, n)().build().ao(dist=.5 if n != 'lander' else 2.)); add(n, m)
import tiles
def pics(): return tiles.sheet_all(S)
P = go('tiles', pics); n = 512
A = np.zeros((n * 3, n * 4, 3)); B = np.zeros((n * 3, n * 4))
for i, (a, b) in enumerate(P): y, x = i // 4 * n, i % 4 * n; A[y:y + n, x:x + n] = a; B[y:y + n, x:x + n] = b
def uri(a, q):
    f = io.BytesIO(); Image.fromarray(np.uint8(np.clip(a * 255 + .5, 0, 255))).save(f, 'WEBP', quality=q, method=6, use_sharp_yuv=True); print('picture', len(f.getvalue()) // 1024, 'KB'); Image.fromarray(np.uint8(np.clip(a * 255, 0, 255))).save(f'{W}/sheet{a.ndim}.png'); return 'data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()
ABC = ''.join(chr(c) for c in range(33, 127) if chr(c) not in '"\\<')
def text(z):                 # base 91: 13 or 14 bits in two letters, 8 percent shorter than base 64
    b = n = 0; o = []
    for c in z:
        b |= c << n; n += 8
        if n > 13:
            v = b & 8191; k = 13
            if v <= 88: v = b & 16383; k = 14
            b >>= k; n -= k; o.append(ABC[v % 91] + ABC[v // 91])
    if n: o.append(ABC[b % 91] + ABC[b // 91])
    return ''.join(o)
o = {k: [h, text(z)] for k, (h, z) in L.items()}
js = '// Baked by tools/art/make.py. All shapes and textures are original.\nvar DATA_MODELS=' + json.dumps(dict(m=o, a=uri(A, int(os.environ.get('QA', 62))), b=uri(B, int(os.environ.get('QB', 40)))), separators=(',', ':')) + ';\n'
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../data/data_models.js'), 'w').write(js); print('total', len(js) // 1024, 'KB')
