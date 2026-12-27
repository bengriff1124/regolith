"""Twelve 512 px layers that tile: normal in red and green, roughness change in blue, brightness (or holes) in the second picture."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter
N = 512; X, Y = np.meshgrid(np.arange(N) / N, np.arange(N) / N); T = 2 * np.pi
def noise(sig, s, ax=None): a = gaussian_filter(np.random.RandomState(s).normal(size=(N, N)), sig if ax is None else ax, mode='wrap'); return (a - a.mean()) / a.std()
def nrm(h, k):          # h in texels
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * k; l = np.sqrt(gx * gx + gy * gy + 1); return np.stack([-gx / l, -gy / l], -1) * .5 + .5
def out(n, b, a): return np.dstack([n, np.clip(b, 0, 1)]), np.clip(a, 0, 1) * np.ones((N, N))
def scratches(n, s, L=70, w=1):
    r = np.random.RandomState(s); im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = r.rand(2) * N; a = r.normal(0, .5) + (r.rand() < .3) * 1.5; l = L * r.rand() ** 2 + 6; c = int(80 + 175 * r.rand())
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): d.line([x + ox, y + oy, x + ox + np.cos(a) * l, y + oy + np.sin(a) * l], fill=c, width=w)
    return np.asarray(im) / 255.
def paint():
    s = scratches(110, 1); chips = np.clip(noise(3, 2) * .8 + noise(14, 3) - 2.1, 0, 1); wear = np.clip(noise(20, 5) * .25 + .5 + noise(5, 6) * .1, 0, 1)
    h = noise(2.2, 4) * .25 - s * 1.2 - gaussian_filter(chips, 1) * 4; return out(nrm(h, .25), .5 + .16 * noise(9, 7) * .5 + s * .2, np.clip(wear * .5 + np.maximum(s * .42, chips * .55), 0, 1))    # brightness holds "how easily the paint is gone here"
def foil():
    r = np.random.RandomState(8); h = np.zeros((N, N)); wx, wy = noise(26, 9) * .012, noise(26, 10) * .012
    for i in range(26):
        k = r.randint(-7, 8, 2) * (1 if i < 14 else 2)
        if not k.any(): continue
        p = (k[0] * (X + wx) + k[1] * (Y + wy) + r.rand()) % 1; h += np.abs(p - .5) * 2 / np.hypot(*k) * r.choice([1, 1, -1])
    return out(nrm(gaussian_filter(h, 1.4, mode='wrap') * 40, .55), .5 + .1 * noise(12, 11), .86 + .1 * noise(8, 12))
def fabric():
    n = 32; u, v = X * n, Y * n; ch = (np.floor(u) + np.floor(v)) % 2; a = np.abs(np.sin(np.pi * u)) ** .6; b = np.abs(np.sin(np.pi * v)) ** .6; h = np.where(ch > 0, a * (.6 + .4 * np.abs(np.sin(np.pi * v))), b * (.6 + .4 * np.abs(np.sin(np.pi * u)))) * 3
    rip = (np.minimum(np.abs((X * 4) % 1 - .5), np.abs((Y * 4) % 1 - .5)) > .485) * 1.; h += gaussian_filter(rip, 1.5, mode='wrap') * 3; return out(nrm(h, .28), .55 + .05 * noise(3, 13), .8 + .12 * (h / h.max()) + .05 * noise(18, 14))
def metal():
    g = noise(0, 15, (.5, 40)) * .6 + noise(0, 16, (.8, 90)) * .5; s = scratches(60, 17, 120); return out(nrm(g * .5 - s, .16), .5 + .12 * g * .5 + .12 * noise(24, 18), .84 + .06 * g + .06 * noise(30, 19) - s * .1)
def wire():             # over and under weave, wires bent like a zigzag, open between them
    n = 9; h = np.zeros((N, N)); al = np.zeros((N, N))
    for sgn in (1, -1):
        for i in range(n):
            q = ((X + sgn * Y) * n + i) % n; q = np.minimum(q, n - q); p = (X - sgn * Y) * n * np.pi; r = .19; z = np.sqrt(np.clip(1 - (q / r) ** 2, 0, 1)) + .75 * sgn * np.cos(p) * (q < r); m = q < r; h = np.where(m & (z > h), z, h); al = np.maximum(al, np.clip((r - q) / .05 + .5, 0, 1))
    return out(nrm(h * 9, .35), .5 + .1 * noise(6, 20), gaussian_filter(al, .7, mode='wrap'))
def plastic(): h = noise(1.1, 21) + noise(3, 22) * .5; return out(nrm(h, .12), .5 + .08 * noise(9, 23), .88 + .05 * noise(14, 24))
def solar():
    a = np.full((N, N), .55); g = lambda q, n, w: np.abs((q * n + .5) % 1 - .5) < w * n; e = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y)); a += .05 * noise(2, 25) * 0; a[g(Y, 32, .0011)] = .85; a[(np.abs(X - .25) < .008) | (np.abs(X - .75) < .008)] = 1.; cor = (np.abs(X - .5) + np.abs(Y - .5)) > .9; a[(e < .018) | cor] = .95
    a = gaussian_filter(a, .7, mode='wrap'); return out(nrm(gaussian_filter((e > .018) * 2., 1.5), .3), np.where((e < .018) | cor, .7, .45), a)
def quilt():            # soft blanket with a stitched diamond pattern and small tie buttons
    u, v = (X + Y) * 2, (X - Y) * 2; a, b = np.abs((u % 1) - .5), np.abs((v % 1) - .5); p = np.clip(1 - np.maximum(a, b) * 2, 0, 1) ** .45; cr = (1 - np.abs(np.sin(np.pi * (u * 1.5 + noise(16, 26) * .7)))) ** 4 + (1 - np.abs(np.sin(np.pi * (v * 1.3 + noise(16, 27) * .7)))) ** 4
    st = ((np.maximum(a, b) > .485) & (np.sin((u + v) * 90) > 0)) * 1.; h = p * 20 - cr * 2.2 + noise(5, 28) * .5 - st * 1.5; n = 48; w = np.sin(np.pi * X * 2 * n) * np.sin(np.pi * Y * 2 * n); return out(nrm(gaussian_filter(h, .8, mode='wrap') + w * .3, .42), .5 + .06 * noise(6, 29), .72 + .26 * np.clip(p, 0, 1) - st * .25 + .03 * noise(20, 30))
def decal():
    k = 4; W = N * k; im = Image.new('L', (W, W), 0); d = ImageDraw.Draw(im); c = W // 4; rr = np.random.RandomState(3)
    try: ft = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s); ft(20)
    except Exception: ft = lambda s: ImageFont.load_default(s)
    o = lambda i: ((i % 4) * c, (i // 4) * c)
    x, y = o(0); d.rectangle([x, y, x + c, y + c], fill=14)                           # map
    for q in range(1, 8): d.polygon([(x + c * .5 + np.cos(t) * q * 34 * (1 + .25 * np.sin(3 * t + q * .3)), y + c * .55 + np.sin(t) * q * 26 * (1 + .2 * np.cos(2 * t))) for t in np.linspace(0, T, 60)], outline=70)
    d.line([x + 90, y + 430, x + 170, y + 320, x + 270, y + 300, x + 360, y + 140], fill=255, width=9); d.ellipse([x + 340, y + 120, x + 380, y + 160], fill=255)
    x, y = o(1); d.rectangle([x, y, x + c, y + c], fill=12)
    for i in range(5): d.rectangle([x + 60, y + 60 + i * 84, x + 60 + int(330 * (.35 + .6 * rr.rand())), y + 100 + i * 84], fill=[200, 150, 230, 120, 180][i]); d.rectangle([x + 60, y + 60 + i * 84, x + 450, y + 100 + i * 84], outline=90, width=3)
    x, y = o(2); d.rectangle([x, y, x + c, y + c], fill=12); d.rectangle([x + 50, y + 50, x + 462, y + 462], outline=90, width=4)
    for q, f in ((230, 0), (140, 2)): d.line([(x + 60 + i * 8, y + 250 + 90 * np.sin(i * .15 + f) * np.exp(-i * .02) + f * 20) for i in range(50)], fill=q, width=9)
    x, y = o(3); d.rectangle([x, y, x + c, y + c], fill=12); d.arc([x + 70, y + 90, x + 442, y + 462], 150, 390, fill=200, width=26); d.line([x + 256, y + 276, x + 370, y + 170], fill=255, width=14); d.text((x + 256, y + 380), '12', fill=255, font=ft(110), anchor='mm')
    x, y = o(8); d.rectangle([x, y, x + c, y + c], fill=250); d.polygon([(x + 256, y + 60), (x + 460, y + 430), (x + 52, y + 430)], outline=20, width=34); d.rectangle([x + 240, y + 190, x + 272, y + 320], fill=20); d.ellipse([x + 236, y + 345, x + 276, y + 385], fill=20)
    x, y = o(9); d.rectangle([x, y, x + c, y + c], fill=245)
    for i in range(7): d.rectangle([x + 40, y + 60 + i * 60, x + 40 + int(120 + 300 * rr.rand()), y + 84 + i * 60], fill=50)
    x, y = o(10); d.rectangle([x, y, x + c, y + c], fill=250)
    for a in (30, 150, 270): d.pieslice([x + 56, y + 56, x + 456, y + 456], a, a + 60, fill=25)
    d.ellipse([x + 196, y + 196, x + 316, y + 316], fill=250); d.ellipse([x + 222, y + 222, x + 290, y + 290], fill=25)
    x, y = o(11); d.rectangle([x, y, x + c, y + c], fill=245); d.polygon([(x + 60, y + 200), (x + 270, y + 200), (x + 270, y + 90), (x + 460, y + 256), (x + 270, y + 422), (x + 270, y + 312), (x + 60, y + 312)], fill=30)
    x, y = o(12); d.rectangle([x, y, x + c, y + c], fill=250)
    for i in range(-4, 6): d.polygon([(x + i * 128, y + c), (x + i * 128 + 64, y + c), (x + i * 128 + 64 + 300, y), (x + i * 128 + 300, y)], fill=22) if 0 <= i * 128 and i * 128 + 364 <= c else d.polygon([(min(max(px, x), x + c), py) for px, py in ((x + i * 128, y + c), (x + i * 128 + 64, y + c), (x + i * 128 + 364, y), (x + i * 128 + 300, y))], fill=22)
    x, y = o(13); d.rectangle([x, y, x + c, y + c], fill=240); d.text((x + 256, y + 262), '07', fill=25, font=ft(330), anchor='mm')
    x, y = o(14); d.rectangle([x, y, x + c, y + c], fill=240); d.ellipse([x + 40, y + 40, x + 472, y + 472], fill=40); d.polygon([(x + 80, y + 350), (x + 200, y + 190), (x + 280, y + 290), (x + 340, y + 230), (x + 432, y + 350)], fill=240); d.ellipse([x + 300, y + 100, x + 350, y + 150], fill=240)
    a = np.asarray(im.resize((N, N), Image.LANCZOS)) / 255.; return out(np.full((N, N, 2), .5), np.full((N, N), .5), a[::-1])
def suit(nm, ao):       # baked in Blender, first row is v=0. A fine weave goes on top
    w = fabric()[0][..., :2] - .5; w = np.tile(w[::2, ::2], (2, 2, 1)); n = nm[..., :2] + w * .35; q = np.clip(ao, 0, 1) ** 1.4; return out(np.clip(n, 0, 1), .5 + .04 * noise(5, 31), (.35 + .65 * q) * (.92 + .035 * noise(22, 32)))
def sheet_all(S): return [paint(), foil(), fabric(), metal(), wire(), plastic(), solar(), quilt()] + [suit(S[k][3], S[k][4]) for k in ('torso', 'arms', 'legs')] + [decal()]
