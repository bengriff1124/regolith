# Bakes the two worlds that hang in the sky: Earth (seen from the Moon) and Jupiter (seen from Europa).
# Coastlines: Natural Earth 1:50m land, public domain, from the npm package world-atlas. Everything else is computed here.
# python tools/art/bake_planets.py land-50m.json data/data_sky.js [preview_dir]
import sys, json, base64, io
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import map_coordinates, gaussian_filter
W, H = 1024, 512
lon = (np.arange(W) + .5) / W * 2 * np.pi - np.pi
lat = np.pi / 2 - (np.arange(H) + .5) / H * np.pi
LO, LA = np.meshgrid(lon, lat)
P = np.stack([np.cos(LA) * np.cos(LO), np.sin(LA), np.cos(LA) * np.sin(LO)])
rng = np.random.default_rng(7)
LAT = [rng.random((32, 32, 32)) for _ in range(9)]
def noise(p, f, k): return map_coordinates(LAT[k % 9], [p[0] * f + 50.3, p[1] * f + 50.7, p[2] * f + 50.1], order=3, mode='grid-wrap')
def fbm(p, f, o=5, k=0):
    s = np.zeros(p[0].shape); a = .5
    for i in range(o): s += a * noise(p, f * 2.03 ** i, k + i); a *= .5
    return s / (1 - .5 ** o)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t[..., None]
C = lambda *c: np.array(c, float)
def lin2srgb(c): c = np.clip(c, 0, 1); return np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def save(c, q): 
    im = Image.fromarray((lin2srgb(c) * 255 + .5).astype(np.uint8)); b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
    return im, 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()

# ---- Earth ----
def earth():
    T = json.load(open(sys.argv[1])); s, t = T['transform']['scale'], T['transform']['translate']; arcs = []
    for a in T['arcs']:
        q = np.cumsum(np.array(a, float), 0); arcs.append(q * s + t)
    im = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(im)
    def ring(ids):
        L = [arcs[i] if i >= 0 else arcs[~i][::-1] for i in ids]; q = np.concatenate(L)
        if np.ptp(q[:, 0]) > 300 and q[:, 1].mean() > -60: q = q[q[:, 0] > 0]  # islands that cross the date line
        return [((x + 180) / 360 * W * 2, (90 - y) / 180 * H * 2) for x, y in q]
    def geo(g):
        if g['type'] == 'GeometryCollection': [geo(x) for x in g['geometries']]
        else:
            for poly in ([g['arcs']] if g['type'] == 'Polygon' else g['arcs']):
                for k, r in enumerate(poly): d.polygon(ring(r), fill=0 if k else 255)
    geo(T['objects']['land'])
    land = np.maximum(np.asarray(im.resize((W, H), Image.BOX), float) / 255, LA < -1.45)
    al = np.abs(LA) * 57.3; la = LA * 57.3; lo = LO * 57.3
    n = fbm(P, 5, 5); n2 = fbm(P, 14, 4, 3)
    # dry belts near 25 degrees, rain forest at the equator, boreal forest and ice farther out
    dry = np.exp(-((al - 24) / 10) ** 2) + .55 * (n - .5) * 2
    for x, y, rx, ry, k in [(10, 24, 34, 9, .9), (47, 24, 12, 9, .8), (134, -25, 17, 9, .7), (75, 42, 32, 7, .7), (100, 42, 13, 5, .6), (-112, 34, 9, 10, .6),
                            (20, -24, 7, 7, .5), (-69, -22, 4, 13, .6), (-58, -8, 17, 14, -1.1), (22, 0, 13, 7, -1), (110, 5, 28, 14, -1), (-85, 34, 11, 9, -.8), (108, 28, 12, 7, -.7), (92, 24, 6, 6, -.6)]:
        dry += k * np.exp(-((lo - x) / rx) ** 2 - ((la - y) / ry) ** 2)
    c = mix(C(.030, .058, .018), C(.30, .215, .12), step(.45, 1.0, dry))
    c = mix(c, C(.045, .06, .03), step(42, 55, al) * (1 - step(.7, 1.2, dry)))
    c = mix(c, C(.13, .12, .09), step(64, 72, al)); c = c * (.75 + .5 * n2)[..., None]
    ice = np.maximum(step(-62, -68, la), np.exp(-(((lo + 41) / 16) ** 2 + ((la - 73) / 10) ** 2) ** 2) > .4)
    c = mix(c, C(.72, .75, .78), ice.astype(float))
    sea = mix(C(.006, .019, .052), C(.010, .040, .075), step(35, 10, al)); g = mix(sea, c, land)
    g = mix(g, C(.70, .74, .78), step(74, 79, la + 6 * (n - .5)))
    # clouds: warped noise, thick over the tropics and the storm belts, thin over the deserts
    warp = np.stack([fbm(P, 2.2, 3, 1), fbm(P, 2.2, 3, 2), fbm(P, 2.2, 3, 4)]) - .5
    w2 = np.stack([fbm(P + warp, 7, 3, 5), fbm(P + warp, 7, 3, 6), fbm(P + warp, 7, 3, 7)]) - .5
    q = P * np.array([1, 1.7, 1])[:, None, None] + warp * 1.1 + w2 * .22
    cl = fbm(q, 2.7, 6, 2) * .62 + fbm(q, 8, 5, 5) * .38
    belt = .10 * np.exp(-((la - 6) / 7) ** 2) + .13 * np.exp(-((al - 55) / 15) ** 2) - .12 * np.exp(-((al - 23) / 9) ** 2) - .05 * land * np.exp(-((al - 23) / 12) ** 2)
    a = step(.49, .74, cl + belt); g = mix(g, C(.78, .80, .82), a * .93)
    return g

# ---- Jupiter: belts and zones at their real latitudes, edges rolled up by the jets between them ----
def jupiter():
    la = LA * 57.3; q = np.stack([np.cos(LO), np.sin(LO)])
    def zn(fx, fy, o, k):  # noise stretched along the bands
        s = np.zeros(la.shape); a = .5; tot = 0
        for i in range(o):
            m = 1.9 ** i; p = [q[0] * fx * m + 60, la * fy * m + 90, q[1] * fx * m + 60]
            s += a * map_coordinates(LAT[(k + i) % 9], p, order=3, mode='grid-wrap'); tot += a; a *= .58
        return s / tot - .5
    e = zn(3.2, .10, 4, 0) * 3.2 + zn(12, .42, 4, 3) * 1.8
    sx, sy = 40, -22.5; dx = (LO * 57.3 - sx); dy = la - sy; rr = np.sqrt((dx / 8.2) ** 2 + (dy / 5.4) ** 2)
    y = la + e * (1 - np.exp(-(rr / 1.1) ** 4)); y += 3.6 * np.exp(-((rr - 1.25) / .42) ** 2) * np.sign(dy) * -.6
    # turbulent wake west of the spot
    wk = np.exp(-((dx + 28) / 20) ** 2) * np.exp(-((la + 16) / 5) ** 2); y += wk * zn(16, .5, 4, 5) * 13
    zone, belt, dark, pole = C(.66, .60, .50), C(.34, .205, .115), C(.25, .135, .075), C(.29, .275, .25)
    T = [(-90, pole * .75), (-62, pole), (-52, pole * 1.15), (-46, belt * 1.1), (-41, zone * .75), (-36, belt * 1.15), (-32, zone * .82), (-27, zone * .95), (-21, zone * .9), (-18.5, dark), (-13, belt), (-7.8, dark * 1.05),
         (-6, zone * .98), (0, zone * 1.03), (6, zone), (7.4, dark * .85), (12, belt * .9), (17.5, dark * 1.05), (19.5, zone * .9), (24, zone * .93), (28, belt * 1.25), (31, zone * .8), (38, belt * 1.35), (43, zone * .68), (50, pole * 1.1), (62, pole), (90, pole * .7)]
    xs = [a for a, _ in T]; c = np.stack([np.interp(y, xs, [v[i] for _, v in T]) for i in range(3)], -1)
    f = zn(9, .9, 5, 2); c *= (1 + .55 * f + .5 * zn(26, 1.6, 3, 6))[..., None]
    # blue-gray hot spots on the north edge of the equatorial zone, white ovals in the south
    hs = step(.10, .26, zn(5, .25, 3, 7)) * np.exp(-((y - 6.6) / 1.3) ** 2); c = mix(c, C(.16, .19, .23), hs * .8)
    for x in (-140, -112, -70, -20, 95, 128, 160):
        o = np.exp(-(((LO * 57.3 - x) / 2.6) ** 2 + ((la + 33.5) / 1.7) ** 2) ** 2); c = mix(c, zone * 1.12, o * .85)
    th = np.arctan2(dy, dx); sw = .5 + .5 * np.sin(rr * 9 + th * 2 + f * 5)
    c = mix(c, zone * 1.0, np.exp(-((rr - 1.22) / .2) ** 2) * .7)
    c = mix(c, mix(np.broadcast_to(C(.44, .15, .065), c.shape), C(.54, .22, .10), sw * .6), step(1.06, .90, rr))
    return np.clip(c, 0, 1)
out = []
for n, f, s in (('earth', earth, (W, H)), ('jupiter', jupiter, (W, H))):
    im, u = save(f(), 76); print(n, len(u) // 1024, 'KB'); out.append(f'{n}:"{u}"')
    if len(sys.argv) > 3: im.save(f'{sys.argv[3]}/{n}.png')
open(sys.argv[2], 'w').write('// Earth and Jupiter for the sky, baked by tools/art/bake_planets.py\nconst SKYPIC={' + ','.join(out) + '};\n')
