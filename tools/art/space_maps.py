"""Makes data/data_space.js: maps of worlds as seen from orbit, and a cloud map for Earth.
Usage: python space_maps.py FOLDER_WITH_SOURCES OUT_JS
Sources (all NASA, see data/CREDITS.md): earth.jpg moon.webp mars.jpg europa.jpg. The clouds are made here."""
import sys, io, base64, json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
src, out = sys.argv[1:3]
rnd = np.random.default_rng(7)
def load(n, w, h): return np.asarray(Image.open(f'{src}/{n}').convert('RGB').resize((w, h), Image.LANCZOS)).astype(float) / 255
def lum(a): return a @ np.array([.3, .59, .11])
def mix(a, b, t): return a + (b - a) * t
def sm(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def pack(a, q):
    b = io.BytesIO(); im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')); im.save(b, 'WEBP', quality=q, method=6)
    print(im.size, len(b.getvalue()) // 1024, 'KB'); im.save(f'{src}/out_{len(maps)}.png')
    return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
maps = {}

# Earth: Blue Marble shows the sea floor, which nobody can see from orbit. Paint the sea as sea, and keep the bright shallow banks.
W, H = 2048, 1024
a = load('earth.jpg', W, H); r, g, b = a[..., 0], a[..., 1], a[..., 2]
sea = np.clip(gaussian_filter(((b - r > .035) & (b - g > .015) & (r < .3)).astype(float), .5), 0, 1)
shal = sm(.24, .62, gaussian_filter(b, 1)) * sea
deep = np.array([.016, .075, .17]); bank = np.array([.05, .22, .33])
s = deep + (bank - deep) * shal[..., None]
land = np.clip(a * 1.05 + .01, 0, 1)
maps['earth'] = pack(mix(land, s, sea[..., None]), 72)

# The Moon: already the right brightness everywhere. A little more contrast, and less yellow.
a = load('moon.webp', W, H); l = lum(a)
maps['moon'] = pack(np.clip((l[..., None] - .52) * 1.25 + .47, 0, 1) * np.array([1.0, .985, .955]) * (1 + (a / l[..., None] - 1) * .5), 66)

# Mars: the Viking map, toned to the butterscotch and brown that rovers and orbiters show
w, h = 1440, 720
a = load('mars.jpg', w, h); l = lum(a); ice = sm(.72, .92, np.minimum(np.minimum(a[..., 0], a[..., 1]), a[..., 2] + .06))
t = sm(.28, .74, l)
m = mix(np.array([.235, .165, .125]), np.array([.76, .54, .36]), t[..., None])
m = mix(m, np.array([.93, .91, .88]), ice[..., None])
maps['mars'] = pack(m, 74)

# Europa: a gray map. The dark parts are the rust-colored ones.
a = lum(load('europa.jpg', w, h)); t = sm(.92, .30, a)
m = mix(np.array([.93, .93, .90]), np.array([.47, .33, .235]), t[..., None]) * (.62 + .38 * a[..., None])
maps['europa'] = pack(m, 66)

# Clouds: noise carried along by winds that blow the right way at each latitude, with storms that turn the right way in each hemisphere
def noise(w, h, f):
    s = 0; am = 1; tot = 0; fx = f
    while fx * 2 <= w and am > .02:
        n = rnd.random((fx + 1, fx * 2)); n[:, :] = n; n = np.concatenate([n, n[:, :4]], 1)
        yy = np.linspace(0, fx, h); xx = np.arange(w) / w * fx * 2
        s = s + am * map_coordinates(n, np.meshgrid(yy, xx, indexing='ij'), order=3 if fx < 200 else 1, mode='grid-wrap'); tot += am; am *= .55; fx *= 2
    return s / tot
lat = (0.5 - (np.arange(H) + .5) / H) * np.pi; lon = np.arange(W) / W * 2 * np.pi
LA, LO = np.meshgrid(lat, lon, indexing='ij')
storms = []
for k in range(46):
    hem = 1 if k % 2 else -1; la = hem * np.radians(rnd.uniform(36, 66)); storms.append((la, rnd.uniform(0, 2 * np.pi), hem, rnd.uniform(.06, .15), rnd.uniform(.5, 1.3)))
storms += [(np.radians(17), np.radians(290), 1, .055, 1.6), (np.radians(-15), np.radians(75), -1, .05, 1.5), (np.radians(19), np.radians(140), 1, .06, 1.6)]
def wind(la, lo):
    u = .22 * np.cos(la * 6) * -1 + .3 * np.sin(np.abs(la) * 2) ** 2; v = .05 * np.sin(lo * 5 + la * 3) * np.cos(la)
    for a0, o0, hem, rad, st in storms:
        dy = la - a0; dx = (np.mod(lo - o0 + np.pi, 2 * np.pi) - np.pi) * np.cos(a0); d = np.sqrt(dx * dx + dy * dy) + 1e-6; f = st * hem * np.exp(-(d / rad) ** 2) * 6
        u = u - dy * f + -dx * f * .25; v = v + dx * f - dy * f * .25
    return u / np.maximum(.25, np.cos(la)), v
la, lo = zoom(LA, .25, order=1, grid_mode=True, mode='nearest'), None
la = np.repeat((lat.reshape(-1, 4).mean(1))[:, None], W // 4, 1); lo = np.repeat((lon[::4])[None], H // 4, 0); la0, lo0 = la, lo
for k in range(30):
    u, v = wind(la, lo); lo = lo - u * .034; la = np.clip(la - v * .034, -1.55, 1.55)
big = lambda q: zoom(np.concatenate([q[:, -4:], q, q[:, :4]], 1), 4, order=1, grid_mode=True, mode='nearest')[:, 16:-16]
dla, dlo = big(la - la0), big(lo - lo0)
def carry(n, k): return map_coordinates(n, [np.clip((.5 - (LA + dla * k) / np.pi) * H - .5, 0, H - 1), np.mod((LO + dlo * k) / 2 / np.pi * W, W)], order=1, mode='grid-wrap')
n1, n2, n3 = carry(noise(W, H, 6), 1), carry(noise(W, H, 40), .8), carry(noise(W, H, 170), .25)
D = np.degrees(LA)
cover = .30 + .26 * np.exp(-((D - 6) / 6.5) ** 2) - .15 * np.exp(-((np.abs(D) - 23) / 9) ** 2) + .24 * np.exp(-((np.abs(D) - 53) / 15) ** 2) + .05 * np.exp(-((np.abs(D) - 85) / 15) ** 2)
for a0, o0, hem, rad, st in storms:
    dx = (np.mod(LO - o0 + np.pi, 2 * np.pi) - np.pi) * np.cos(a0); d = np.sqrt(dx * dx + (LA - a0) ** 2) / rad; cover = cover + .16 * np.exp(-d * d) * (d > .10 if rad < .07 else 1)
# dry air over the big deserts, low cloud decks off the west coasts
for a0, o0, sx, sy, k in [(23, 10, 26, 9, -.24), (24, 48, 14, 9, -.2), (-25, 133, 17, 9, -.16), (-20, -84, 13, 10, .2), (-16, 5, 11, 10, .2), (27, -128, 12, 8, .17)]:
    dx = np.mod(np.degrees(LO) - 180 - o0 + 180, 360) - 180; cover = cover + k * np.exp(-(dx / sx) ** 2 - ((D - a0) / sy) ** 2)
f = n1 * .50 + n2 * .32 + n3 * .18; f = (f - f.mean()) / f.std() * .16 + cover
f = gaussian_filter(f, .8, mode='wrap') * .6 + f * .4
c = .75 * sm(.34, .98, f + (n3 - n3.mean()) * .3) + .25 * sm(.18, .7, gaussian_filter(f, 5, mode='wrap'))
maps['cloud'] = pack(c, 52)
open(out, 'w').write('// Maps from tools/art/space_maps.py. Sources and terms: data/CREDITS.md\nconst SPACE_MAPS=' + json.dumps(maps) + ';\n')
