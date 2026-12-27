"""The designs: four rovers and their moving parts, lander, drones, old robot. Run through make.py."""
import numpy as np
from kit import *
A = np.array; PI = np.pi
def ring(n, a0=0): return [a0 + i / n * 2 * PI for i in range(n)]

# ---------- small things used in many places ----------
def frame(m, P, r=.022, mat='alu', bend=.07, n=8, **k): return m.add(tube(P, r, n, bend), mat, **k)
def cable(m, P, mat='cable', r=.009, **k): return m.add(tube(P, r, 5, .08, False, 3), mat, detail=1, **k)
def bolts(m, pts, d=(0, 1, 0), r=.008, mat='steel'):
    for p in pts: m.add(bolt(r, r * .8), mat, *p, R=to_dir(d), detail=1)
def panel(m, w, h, d, mat, x, y, z, rx=0, ry=0, rz=0, b=.012, screws=True, **k):
    """a plate or box with screws near the corners of its front (+z) face"""
    m.add(box(w, h, d, b), mat, x, y, z, rx, ry, rz, **k); R = rot(rx, ry, rz)
    if screws:
        for i in (-1, 1):
            for j in (-1, 1): m.add(bolt(.006, .004), 'steel', *(R @ A([i * (w / 2 - .025), j * (h / 2 - .025), d / 2]) + [x, y, z]), R=R @ to_dir((0, 0, 1)), detail=1)
def blanket(m, w, h, d, mat, x, y, z, rx=0, ry=0, rz=0, puff=.02, seed=1, sub=.075):
    m.add(box(w, h, d, .035, 2, sub, puff, 8, seed), mat, x, y, z, rx, ry, rz)
def headlamp(m, x, y, z, r=.075, s=1):
    m.add(lathe([(0, .07), (r * .45, .065), (r * .8, .03), (r, -.02), (r, -.05), (r * .93, -.055), (r * .9, -.03), (0, -.028)][::-1], 18), 'dark', x, y, z, rx=PI / 2)
    m.add(lathe([(r * .88, 0), (r * .5, .012), (0, .016)], 16), 'lamp', x, y, z - .032, rx=-PI / 2)
    for a in ring(6): m.add(cyl(.012, .016, .012, 6, .002), 'steel', x + np.cos(a) * r * .55, y + np.sin(a) * r * .55, z - .048, rx=PI / 2, detail=1)
    m.add(box(.03, .1, .02, .004), 'alu', x, y - r - .03, z + .02)
def taillamp(m, x, y, z, w=.13):
    m.add(box(w, .05, .03, .008), 'dark', x, y, z); m.add(box(w - .025, .03, .02, .006), 'tail', x, y, z + .009)
def bottle(m, x, y, z, i=0, L=.3, r=.042, rx=0, rz=0, tilt=None):
    """sample tube: metal body, colored cap with a grip, a label"""
    R = rot(rx, 0, rz); f = lambda q: tuple(R @ A([0, q, 0]) + [x, y, z]); cap = ['orange', 'plas', 'cable', 'orange'][i % 4]
    m.add(lathe([(0, 0), (r * .8, 0), (r, .012), (r, L - .05), (r * .86, L - .04), (r * .86, L - .02)], 14), 'ti', *f(0), R=R)
    m.add(lathe([(r * .98, L - .035), (r * 1.08, L - .03), (r * 1.08, L + .01), (r * .9, L + .02), (r * .3, L + .02), (r * .3, L + .045), (0, L + .045)], 12), cap, *f(0), R=R)
    m.add(lathe([(r * 1.012, L * .3), (r * 1.012, L * .62)], 14), 'white', *f(0), R=R, detail=1)
def dish(m, x, y, z, D=.62, aim=(.35, .8, .5), depth=.34):
    """thin mesh-like bowl with ribs behind, a rolled rim and a feed on three legs"""
    R = to_dir(aim); c = A([x, y, z]); f = D * depth; h = lambda r: r * r / (4 * f); rs = np.linspace(.02, D / 2, 9)
    m.add(lathe([(r, h(r)) for r in rs], 36), 'white', *c, R=R); m.P[-1].flip()
    m.add(lathe([(r, h(r) - .004) for r in rs], 36), 'grey', *c, R=R)
    m.add(tube([(np.cos(a) * D / 2, h(D / 2), np.sin(a) * D / 2) for a in np.linspace(0, 2 * PI, 37)], .007, 6, 0, False), 'alu', *c, R=R)
    for a in ring(10): m.add(tube([(np.cos(a) * r, h(r) - .012, np.sin(a) * r) for r in np.linspace(.04, D / 2, 6)], .005, 4, 0), 'alu', *c, R=R, detail=1)
    for a in ring(3, .4): m.add(tube([(np.cos(a) * D * .4, h(D * .4), np.sin(a) * D * .4), (np.cos(a) * .02, f, np.sin(a) * .02)], .005, 5), 'plas', *c, R=R)
    m.add(lathe([(0, f - .035), (.03, f - .03), (.022, f), (.028, f + .03), (0, f + .035)], 12), 'dark', *c, R=R)
    m.add(cyl(.05, .035, .09, 14), 'dark', *(c - R @ A([0, .05, 0])), R=R); e = c - R @ A([0, .1, 0]); m.add(cyl(.032, .032, .13, 12), 'alu', *e, rz=PI / 2); m.add(tube([e, (e + [x, y - .19, z]) / 2 + [0, .01, 0], (x, y - .19, z)], .018, 8, .03), 'dark')
def camera(m, x, y, z, ry=0, s=1):
    """two eyes on a turning head, wrapped in foil, with sun hoods"""
    R = rot(-.06, ry); f = lambda *p: tuple(R @ (A(p) * s) + [x, y, z])
    m.add(cyl(.05 * s, .06 * s, .07 * s, 16), 'dark', *f(0, -.15, 0)); m.add(box(.05 * s, .15 * s, .1 * s, .008), 'alu', *f(-.17, -.05, 0), R=R); m.add(box(.05 * s, .15 * s, .1 * s, .008), 'alu', *f(.17, -.05, 0), R=R)
    m.add(box(.36 * s, .03 * s, .1 * s, .008), 'alu', *f(0, -.12, 0), R=R); m.add(box(.28 * s, .15 * s, .2 * s, .02, 2, .05, .008, 14, 3), 'silver', *f(0, 0, .02), R=R)
    m.add(box(.3 * s, .012 * s, .28 * s, .004), 'white', *f(0, .085, -.01), R=R)
    for i, q in ((-.075, .043), (.075, .05)):
        m.add(lathe([(q * s, 0), (q * s, .09 * s), (q * .86 * s, .09 * s), (q * .8 * s, .035 * s), (0, .03 * s)], 18), 'dark', *f(i, 0, -.075), R=R @ rot(-PI / 2)); m.add(lathe([(q * .8 * s, 0), (q * .5 * s, .012 * s), (0, .016 * s)], 14), 'glass', *f(i, 0, -.11), R=R @ rot(-PI / 2))
def screen(m, w, h, x, y, z, rx, tile, ry=0):
    """display with a hood; tile picks one of 4 x 4 pictures on the decal sheet"""
    R = rot(rx, ry); c = A([x, y, z]); a, b = tile % 4 / 4, 1 - (tile // 4 + 1) / 4; e = .004
    m.add(box(w + .03, h + .03, .035, .008), 'plas', *c, R=R); m.add(quad(w, h, (a + e, b + e, a + .25 - e, b + .25 - e)), 'screen', *(c + R @ A([0, 0, .019])), R=R)
    m.add(box(w + .04, .008, .06, .002), 'dark', *(c + R @ A([0, h / 2 + .02, .035])), R=R, detail=1)
def label(m, w, h, x, y, z, rx=0, ry=0, rz=0, tile=8, mat='decal'):
    a, b = tile % 4 / 4, 1 - (tile // 4 + 1) / 4; e = .004; m.add(quad(w, h, (a + e, b + e, a + .25 - e, b + .25 - e)), mat, x, y, z, rx, ry, rz, detail=1)
def console(m, x, y, z, w=.42, tiles=(0, 1), rx=-.62):
    """a post with a tilted desk, facing the driver (+z)"""
    R = rot(rx); f = lambda *p: tuple(R @ A(p) + [x, y, z]); m.add(box(.09, .42, .07, .012), 'grey', x, y - .24, z - .05); m.add(box(.16, .02, .14, .005), 'alu', x, y - .45, z - .05)
    m.add(box(w, .3, .07, .018, 2), 'plas', *f(0, 0, 0), R=R); m.add(box(w + .03, .03, .1, .01), 'trim', *f(0, .16, .015), R=R); m.add(box(w * .96, .24, .06, .02), 'silver', *f(0, -.01, -.06), R=R)
    n = len(tiles); 
    for i, t in enumerate(tiles): screen(m, w / n - .05, .15, *f((i - (n - 1) / 2) * w / n, .05, .038), rx, t)
    for i in range(6): m.add(cyl(.011, .013, .018, 8, .003), ['orange', 'steel', 'steel', 'red', 'steel', 'steel'][i], *f((i - 2.5) * w / 6.6, -.075, .042), R=R @ rot(PI / 2), detail=1)
    for i in range(5): m.add(cyl(.004, .006, .025, 5, .001), 'steel', *f((i - 2) * w / 6, -.115, .045), R=R @ rot(PI / 2 - .4), detail=1)
    cable(m, [f(-w * .3, -.12, -.06), f(-w * .3, -.24, -.12), (x - .02, y - .38, z - .12), (x, y - .46, z + .02)], 'cableb', .012)
def seat(m, x, y, z, back=.74):
    """webbing seat with a shelf that carries the backpack, belts and a grab hoop"""
    for s in (-1, 1):
        frame(m, [(x + s * .23, y - .3, z - .2), (x + s * .23, y - .03, z - .28), (x + s * .23, y - .03, z + .2), (x + s * .21, y + .02, z + .44), (x + s * .2, y + back, z + .5)], .016, 'alu', .06)
        frame(m, [(x + s * .23, y - .3, z + .32), (x + s * .23, y - .02, z + .1)], .013, 'alu')
        m.add(sheet(lambda u, v: (x + s * (.2 + .06 * v), y - .02 + .085 * v ** 1.5, z - .26 + .42 * u), 6, 4, .03), 'strap')
        m.add(sheet(lambda u, v: (x + s * (.13 + .035 * v), y + .1 + back * .8 * u, z + .455 + .05 * u + .012 * np.sin(u * 9)), 9, 2, .006), 'strap', detail=1)
    m.add(box(.44, .06, .5, .025, 2, .06, .012, 9, 5), 'web', x, y - .025, z - .05)
    for q in (.25, .5, .72): m.add(box(.42, .06, .012, .005), 'web', x, y + q * back / .74, z + .475 + q * .06)
    frame(m, [(x - .2, y + back, z + .5), (x - .18, y + back + .09, z + .5), (x + .18, y + back + .09, z + .5), (x + .2, y + back, z + .5)], .016, 'alu', .05)
def mast(m, x, y0, y1, z, r=.024):
    frame(m, [(x, y0, z), (x, y1, z)], r, 'white', n=12); m.add(cyl(r * 2.6, r * 2, .05, 14), 'alu', x, y0 + .02, z); m.add(cyl(r * 1.5, r * 1.5, .06, 12), 'dark', x, lerp(y0, y1, .5), z)
    cable(m, [(x + r * 1.6, y0, z), (x + r * 1.5, y0 + .3, z + .01), (x + r * 1.6, lerp(y0, y1, .6), z), (x + r * 1.5, y1, z)], 'cableb', .007)
    for q in (.25, .7, .9): m.add(cyl(r * 1.25, r * 1.25, .018, 10), 'plas', x + r * .35, lerp(y0, y1, q), z, detail=1)
def lerp(a, b, t): return a + (b - a) * t
def whip(m, x, y, z, h=.9): m.add(cyl(.022, .016, .08, 10), 'dark', x, y, z); m.add(tube([(x, y, z), (x, y + h * .5, z + .01), (x + .01, y + h, z + .05)], .005, 5, .3), 'cableb', detail=0)
def rail_deck(m, w=.42, z0=-1.6, z1=1.6, mat='alu'):
    """ladder frame: two main beams, cross members, and at each axle a lower cradle that holds the arms"""
    for s in (-1, 1):
        m.add(box(.07, .1, z1 - z0, .012, 1, .16), mat, s * w, -.22, (z0 + z1) / 2)
        for z in np.arange(z0 + .15, z1, .3): m.add(cyl(.02, .02, .074, 10, .003), 'dark', s * w, -.22, z, rz=PI / 2, detail=1)
    for z in (z0 + .06, -.75, 0, .75, z1 - .06): m.add(box(w * 2, .07, .06, .01), mat, 0, -.225, z)
    for z in (-1.45, 1.45):
        for s in (-1, 1):
            for q in (-.17, .17): m.add(box(.05, .26, .035, .008), 'steel', s * .31, -.36, z + q)
            m.add(cyl(.022, .022, .42, 10), 'gun', s * .32, -.42, z, rx=PI / 2); m.add(cyl(.02, .02, .42, 10), 'gun', s * .32, -.24, z, rx=PI / 2)
            m.add(box(.06, .16, .08, .01), 'steel', s * .43, -.06, z); m.add(cyl(.018, .018, .12, 10), 'gun', s * .44, .0, z, rx=PI / 2)     # top mount of the spring leg
        m.add(box(.7, .05, .3, .012), 'steel', 0, -.475, z); m.add(box(.4, .15, .26, .03, 2), 'dark', 0, -.38, z); m.add(cyl(.09, .09, .28, 18, .015), 'gun', 0, -.36, z, rz=PI / 2)
        for a in range(5): m.add(cyl(.1, .1, .008, 18, .002), 'gun', -.1 + a * .05, -.36, z, rz=PI / 2, detail=1)
def floor(m, w, z0, z1, y=-.15):
    m.add(box(w, .02, z1 - z0, .005, 1, .15), 'alu', 0, y, (z0 + z1) / 2)
    for x in np.arange(-w / 2 + .06, w / 2 - .03, .085): m.add(box(.02, .008, z1 - z0 - .08, .003), 'steel', x, y + .013, (z0 + z1) / 2, detail=1)
def rack(m, n, x, y, z, gap=.115, L=.3, tilt=.12):
    """a row of sample tubes in a padded frame"""
    w = n * gap + .04; m.add(box(w, .05, .13, .012), 'trim', x, y, z)
    for q in (.13, .21):
        m.add(box(w, .014, .016, .004), 'alu', x, y + q, z + .062 + q * tilt); m.add(box(w, .014, .016, .004), 'alu', x, y + q, z - .062 + q * tilt)
    for s in (-1, 1): m.add(box(.018, .24, .13, .006), 'alu', x + s * w / 2, y + .1, z + .01)
    for i in range(n): bottle(m, x + (i - (n - 1) / 2) * gap, y + .015, z, i, L, rx=tilt)
def solar(m, w, d, x, y, z, rx=0, rz=0, nx=6, nz=4):
    R = rot(rx, 0, rz); f = lambda *p: tuple(R @ A(p) + [x, y, z]); m.add(box(w + .03, .022, d + .03, .006), 'alu', x, y, z, R=R)
    q = quad(w, d); q.U = q.U * [nx, nz]; m.add(q, 'solar', *f(0, .0125, 0), R=R @ rot(-PI / 2), uv='own')
    for i in (-1, 0, 1): m.add(box(.02, .02, d, .004), 'steel', *f(i * w * .4, -.02, 0), R=R, detail=1)
    for i in (-1, 1): m.add(box(w, .02, .02, .004), 'steel', *f(0, -.022, i * d * .3), R=R, detail=1)
def tools(m, x, y, z, s=1):
    """hammer, scoop and tongs clipped to the side"""
    m.add(tube([(x, y, z - .4), (x, y, z + .38)], .011, 8), 'orange'); m.add(box(.04, .13, .035, .008), 'steel', x, y, z - .4)
    m.add(tube([(x, y - .07, z - .3), (x, y - .07, z + .42)], .01, 8), 'alu'); m.add(sheet(lambda u, v: (x + s * .02 * np.sin(v * PI) , y - .07 + (v - .5) * .13, z - .3 - u * .18), 5, 6, .004), 'steel')
    for q in (-.012, .012): m.add(tube([(x, y - .14 + q, z - .42), (x, y - .14 + q * 2.4, z - .1), (x, y - .14 + q, z + .3)], .006, 6, .1), 'alu', detail=1)
    for q in (-.18, .22): m.add(box(.03, .22, .025, .005), 'plas', x - s * .012, y - .06, z + q)
def strapd(m, w, h, d, x, y, z, dz=0, mat='strap'):
    e = .004; m.add(tube([(x - w / 2 - e, y - h / 2, z + dz), (x - w / 2 - e, y + h / 2 + e, z + dz), (x + w / 2 + e, y + h / 2 + e, z + dz), (x + w / 2 + e, y - h / 2, z + dz)], .007, 4, .02), mat, detail=1); m.add(box(.035, .012, .03, .003), 'steel', x + w * .2, y + h / 2 + .01, z + dz, detail=1)
def case(m, w, h, d, mat, x, y, z, ry=0):
    """hard box with ribs, latches and a handle, front to +z"""
    R = rot(0, ry); f = lambda *p: tuple(R @ A(p) + [x, y, z]); m.add(box(w, h * .66, d, .02, 2), mat, *f(0, -h * .17, 0), R=R); m.add(box(w + .008, h * .33, d + .008, .02, 2), mat, *f(0, h * .335, 0), R=R)
    for i in (-1, 1): m.add(box(.03, .07, .015, .004), 'steel', *f(i * w * .3, h * .14, d / 2 + .006), R=R, detail=1); m.add(box(.014, h * .95, d + .02, .004), 'dark', *f(i * w * .44, 0, 0), R=R, detail=1)
    m.add(tube([f(-.05, h * .02, d / 2), f(-.05, h * .02, d / 2 + .03), f(.05, h * .02, d / 2 + .03), f(.05, h * .02, d / 2)], .006, 6, .015), 'plas', detail=1)
def louvers(m, w, d, x, y, z, n=9):   # heat radiator on top of a box
    for i in range(n): m.add(box(w, .004, d / n * .9, .001), 'white', x, y + .012, z + (i - (n - 1) / 2) * d / n, rx=.35, detail=1)
    m.add(box(w + .03, .014, d + .03, .004), 'alu', x, y, z)

# ---------- moving parts, shared ----------
def wheel(R0=.46, W=.33):
    """a springy tire of woven wire, steel cleats across it, bent spokes and a hub; the axle is x"""
    m = Model(); r = R0 - .018; sec = [(.5, .70), (.56, .78), (.55, .87), (.47, .955), (.3, .99), (0, 1.0)]; sec = [(-a * W, b * r) for a, b in sec] + [(a * W, b * r) for a, b in sec[-2::-1]]
    t = lathe([(b, a) for a, b in sec], 36, crease=80); t.U = t.U; m.add(t, 'wire', rz=-PI / 2)
    m.add(lathe([(b * .965, a * .9) for a, b in sec[2:-2]], 24, crease=80), 'gun', rz=-PI / 2)                       # an inner band that carries hard hits
    for s in (-1, 1): m.add(tube([(s * W * .5, np.cos(a) * r * .7, np.sin(a) * r * .7) for a in np.linspace(0, 2 * PI, 33)], .012, 6, 0, False), 'alu'); m.add(tube([(s * W * .555, np.cos(a) * r * .83, np.sin(a) * r * .83) for a in np.linspace(0, 2 * PI, 33)], .005, 4, 0, False), 'steel', detail=1)
    n = 26
    for i in range(n):                                                                                           # cleats, bent like a shallow V so that they grip sideways too
        a = i / n * 2 * PI; R = rot(a)
        m.add(sheet(lambda u, v: tuple(R @ A([(u - .5) * W * 1.04, (r + .004 + v * .024) - .05 * abs(2 * u - 1) ** 4, .05 * (abs(u - .5) * 2 - .5)])), 7, 2, .007), 'ti')
        m.add(sheet(lambda u, v: tuple(R @ A([(u - .5) * W * .96, (r + .004) - .045 * abs(2 * u - 1) ** 4, .05 * (abs(u - .5) * 2 - .5) - .004 + v * .026])), 5, 2, .004), 'ti', detail=1)
    for i in range(10):
        a = i / 10 * 2 * PI; s = 1 if i % 2 else -1; R = rot(a)
        m.add(sheet(lambda u, v: tuple(R @ A([s * (.05 + .10 * u) + (v - .5) * .05, .1 + (r * .7 - .1) * u, .07 * np.sin(u * PI)])), 7, 2, .006), 'steel')
    m.add(lathe([(0, -.11), (.08, -.11), (.105, -.095), (.11, -.04), (.13, -.03), (.13, .03), (.11, .04), (.105, .085), (.07, .11), (.03, .115), (0, .115)], 22), 'alu', rz=-PI / 2)
    for a in ring(8):
        for s in (-1, 1): m.add(bolt(.009, .008), 'steel', s * .032, np.cos(a) * .12, np.sin(a) * .12, R=to_dir((s, 0, 0)), detail=1)
    return m
def carrier(wr=.46):
    """what turns with the steering but does not spin: upright, motor, fender; right side, x points out"""
    m = Model(); m.add(cyl(.085, .1, .16, 20, .02), 'dark', -.17, 0, 0, rz=PI / 2)
    for i in range(6): m.add(cyl(.106, .106, .008, 20, .002), 'gun', -.12 - i * .02, 0, 0, rz=PI / 2, detail=1)
    m.add(box(.05, .24, .12, .02, 2), 'alu', -.235, 0, 0)
    for s in (-1, 1): m.add(cyl(.026, .026, .05, 12), 'steel', -.2, s * .1, 0); m.add(box(.07, .03, .05, .008), 'steel', -.21, s * .095, 0)
    R1 = wr + .085; m.add(tube([(-.25, .08, 0), (-.265, wr * .7, 0), (-.23, R1 - .02, 0), (0, R1 - .012, 0), (.12, R1 - .012, 0)], .014, 8, .09), 'alu')
    f = lambda u, v: ((v - .5) * .40, (R1 + .012 - .05 * abs(2 * v - 1) ** 3) * np.cos((u - .5) * 2.05), (R1 + .012 - .05 * abs(2 * v - 1) ** 3) * np.sin((u - .5) * 2.05))
    m.add(sheet(f, 17, 9, .007), 'paint')
    for s in (-1, 1):
        q = lambda a, r, x: (x, r * np.cos(a), r * np.sin(a)); m.add(tube([q((k / 10 - .5) * 1.5, R1 + .006, s * .06) for k in range(11)], .007, 5, 0), 'alu', detail=1)
        m.add(sheet(lambda u, v: ((v - .5) * .37, (R1 - .012) * np.cos(s * (1.02 + u * .22)) , (R1 - .012 + .02 * u) * np.sin(s * (1.02 + u * .22))), 4, 5, .01), 'rubber')
    cable(m, [(-.25, .02, .03), (-.33, .02, .06), (-.36, .1, .03), (-.3, .18, 0)], 'cableb', .01); return m
def arm(L=.5):
    """one wishbone: from the pivot at x=0 to the ball joint at x=L"""
    m = Model()
    for s in (-1, 1): m.add(tube([(0, 0, s * .15), (L * .55, 0, s * .075), (L - .03, 0, s * .012)], .021, 8, .1), 'alu'); m.add(cyl(.034, .034, .05, 12), 'dark', 0, 0, s * .15, rx=PI / 2)
    m.add(box(.12, .02, .1, .006), 'alu', L * .62, 0, 0); m.add(cyl(.03, .034, .05, 12), 'steel', L, 0, 0); m.add(lathe([(.03, -.03), (.038, 0), (.03, .03)], 12), 'rubber', L, 0, 0); return m
def damper():
    """spring leg along +y with length 1 (stretched in the game)"""
    m = Model(); m.add(cyl(.032, .032, .5, 14, .004), 'dark', 0, .29, 0); m.add(cyl(.016, .016, .5, 10, .003), 'steel', 0, .74, 0)
    m.add(tube([(np.cos(a) * .052, .16 + a / (2 * PI) * .098, np.sin(a) * .052) for a in np.linspace(0, 7 * 2 * PI, 7 * 12 + 1)], .008, 5, 0), 'paint')
    for y in (.15, .86): m.add(cyl(.062, .062, .016, 16, .003), 'steel', 0, y, 0)
    for y in (.0, 1.): m.add(cyl(.028, .028, .05, 12), 'steel', 0, y, 0, rx=PI / 2)
    return m

# ---------- the four rovers. The seat surface is at y=.14, the floor at -.15 ----------
def side_tub(m, w, z0, z1, h=.2, mat='paint', y=-.17):     # low painted side panels with a rolled edge
    for s in (-1, 1):
        m.add(sheet(lambda u, v: (s * (w + .045 * np.sin(v * PI * .5)), y + v * h * (1 - .45 * max(0, (.18 - u) / .18) ** 2 - .3 * max(0, (u - .85) / .15) ** 2), z0 + (z1 - z0) * u), 15, 5, .012), mat)
        frame(m, [(s * (w + .045), y + h * .6, z0), (s * (w + .045), y + h + .005, z0 + (z1 - z0) * .18), (s * (w + .045), y + h + .005, z0 + (z1 - z0) * .85), (s * (w + .045), y + h * .72, z1)], .012, 'alu', .15)
        for q in np.linspace(.08, .92, 7): m.add(bolt(.008, .005), 'steel', s * (w + .026), y + h * .42, z0 + (z1 - z0) * q, R=to_dir((s, 0, 0)), detail=1)
def front(m, w=.5, lamps=((-.36, .0), (.36, .0)), bump='alu'):
    frame(m, [(-w, -.2, -1.55), (-w, -.2, -1.74), (w, -.2, -1.74), (w, -.2, -1.55)], .024, bump, .1); frame(m, [(-w * .8, -.2, -1.74), (-w * .8, .1, -1.68), (w * .8, .1, -1.68), (w * .8, -.2, -1.74)], .016, bump, .08)
    for x, y in lamps: headlamp(m, x, y, -1.72)
    for s in (-1, 1): m.add(tube([(s * .1, -.2, -1.74), (s * .1, -.2, -1.80), (s * .1, -.24, -1.83), (s * .1, -.29, -1.80)], .012, 6, .02), 'orange', detail=1)
def rear(m, y=-.12, w=.52):
    frame(m, [(-w, -.22, 1.56), (-w, -.22, 1.7), (w, -.22, 1.7), (w, -.22, 1.56)], .024, 'alu', .1)
    for s in (-1, 1): taillamp(m, s * (w - .08), y, 1.69)
    m.add(box(.1, .05, .12, .01), 'steel', 0, -.24, 1.74); m.add(lathe([(.012, 0), (.012, .05), (.026, .06), (.03, .08), (.02, .1), (0, .105)], 12), 'steel', 0, -.22, 1.77)
def looms(m, w=.36, z0=-1.3, z1=1.3, y=-.13):
    for i, c in enumerate(('cable', 'cable', 'cabler', 'cableb')): cable(m, [(w + i * .018, y, z0), (w + i * .018 + .01, y + .004, z0 * .4), (w + i * .018, y, z1 * .5), (w + i * .018 - .02, y, z1)], c, .008)
    for z in np.linspace(z0 + .15, z1 - .15, 7): m.add(box(.09, .02, .02, .004), 'alu', w + .027, y + .006, z, detail=1)

def pebble():
    m = Model(); rail_deck(m); floor(m, .84, -1.35, .45); side_tub(m, .52, -1.0, .98, .2); looms(m); front(m); rear(m)
    seat(m, -.27, .14, .1); console(m, -.24, .42, -.78, .4, (0, 1)); frame(m, [(-.5, -.12, -.5), (-.5, -.02, -.62), (-.02, -.02, -.62), (-.02, -.12, -.5)], .014, 'alu', .04)
    m.add(sheet(lambda u, v: ((u - .5) * (1.02 - .12 * v), -.13 + .27 * np.sin(v * 1.5) , -1.62 + .5 * v + .05 * (2 * u - 1) ** 2), 13, 8, .012), 'paint')     # sloping nose
    blanket(m, .8, .2, .36, 'foil', 0, -.05, -1.28, puff=.018, seed=4)
    # laboratory next to the driver: ovens, an inlet with a lid, a small arm that lies along the side
    blanket(m, .4, .42, .62, 'quilt', .27, .1, .12, puff=.014, seed=7); panel(m, .4, .02, .62, 'white', .27, .325, .12, screws=False); louvers(m, .16, .4, .35, .34, .18)
    m.add(lathe([(.075, 0), (.06, .05), (.045, .05), (.02, .01), (0, .01)], 18), 'ti', .16, .335, -.06); m.add(cyl(.066, .066, .012, 18, .004), 'orange', .16, .41, .03, rx=-1.1); label(m, .16, .12, .27, .12, -.206, 0, PI, 0, 9)
    frame(m, [(.42, -.1, -.45), (.42, .22, -.45)], .035, 'white', n=14); m.add(cyl(.05, .05, .13, 16), 'dark', .42, .24, -.45, rz=PI / 2); frame(m, [(.48, .25, -.45), (.49, .29, -1.05)], .026, 'white', n=12); m.add(cyl(.042, .042, .12, 14), 'dark', .47, .29, -1.05, rz=PI / 2)
    frame(m, [(.42, .29, -1.05), (.41, .3, -.62)], .021, 'white', n=12); m.add(cyl(.036, .036, .1, 14), 'dark', .41, .3, -.6, rz=PI / 2); m.add(cyl(.045, .05, .1, 16), 'silver', .37, .35, -.62); m.add(cyl(.014, .02, .1, 10), 'steel', .37, .43, -.62)
    cable(m, [(.46, .05, -.42), (.5, .24, -.42), (.52, .3, -.75), (.5, .33, -1.05), (.42, .34, -.9), (.4, .33, -.65)], 'cableb', .008)
    # back: electronics in blankets, sample rack, antenna and mast
    blanket(m, 1.0, .34, .6, 'quilt', 0, .04, 1.16, puff=.02, seed=11); panel(m, .98, .02, .56, 'white', 0, .225, 1.14, screws=False); louvers(m, .5, .2, -.2, .24, .98)
    panel(m, .84, .2, .02, 'paint', 0, .06, 1.475); rack(m, 6, .05, .26, 1.3, .118, .3)
    for s in (-1, 1): frame(m, [(s * .5, -.2, .72), (s * .5, .26, .8), (s * .5, .26, 1.44), (s * .5, -.18, 1.5)], .016, 'alu', .08)
    strapd(m, 1.02, .34, .6, 0, .04, 1.16, .2)
    mast(m, .47, -.15, 1.5, -.62); camera(m, .47, 1.68, -.62, .25); mast(m, -.43, .2, 1.12, 1.24, .018); dish(m, -.43, 1.26, 1.24, .56, (-.25, .85, .5)); whip(m, .5, .28, .95, .95)
    tools(m, -.6, .02, .5, -1); label(m, .09, .09, .5, .02, 1.487, tile=8, mat='decald')
    m.plate = [0, .06, 1.489, .72, .135, 0]; m.seats = [[-.27, .14, .1]]; return m

def mule():
    m = Model(); rail_deck(m, .44, -1.6, 1.65, 'steel'); floor(m, .96, -1.35, .5); side_tub(m, .58, -.95, .5, .24); looms(m, .37)
    front(m, .56, ((-.42, .02), (.42, .02), (-.24, .02), (.24, .02)), 'steel'); rear(m, -.13, .58)
    for x in (-.28, .28): seat(m, x, .14, .06, .7)
    console(m, 0, .42, -.8, .52, (0, 2, 1))
    m.add(sheet(lambda u, v: ((u - .5) * 1.1, -.13 + .3 * min(1, v * 2.2) - .02 * (2 * u - 1) ** 4, -1.62 + .62 * max(0, v * 1.35 - .35)), 13, 12, .014), 'paint'); label(m, .3, .1, 0, -.04, -1.637, 0, PI, 0, 12, 'decald')
    m.add(cyl(.055, .055, .34, 18), 'gun', 0, -.12, -1.72, rz=PI / 2)                                                 # winch
    for i in range(9): m.add(lathe([(.056, 0), (.066, .009), (.056, .018)], 14), 'steel', -.09 + i * .02, -.12, -1.72, rz=PI / 2, detail=1)
    for s in (-1, 1): m.add(box(.05, .16, .16, .01), 'dark', s * .19, -.12, -1.72)
    # roll cage and light bar
    for s in (-1, 1):
        frame(m, [(s * .6, -.2, .6), (s * .6, .7, .66), (s * .5, 1.38, .62), (s * .5, 1.36, -.1), (s * .56, .5, -.86), (s * .56, -.2, -.96)], .027, 'trim', .14, 10); frame(m, [(s * .59, .62, .65), (s * .6, .28, 1.5), (s * .6, -.18, 1.6)], .022, 'trim', .1)
        frame(m, [(s * .57, .3, -.8), (s * .6, .26, .62)], .016, 'trim'); m.add(cyl(.045, .045, .42, 12, .015), 'rubber', s * .57, .92, -.47, rx=.63, detail=1)
    for z, y in ((.62, 1.38), (-.1, 1.36)): frame(m, [(-.5, y, z), (.5, y, z)], .024, 'trim', n=10)
    frame(m, [(-.58, .55, .655), (.58, .55, .655)], .02, 'trim'); frame(m, [(-.5, 1.36, .6), (.5, 1.36, -.08)], .016, 'trim')
    for i in range(4): headlamp(m, -.3 + i * .2, 1.44, -.12, .055)
    # load bed with side rails, eight samples, cases, gas bottles
    m.add(box(1.16, .03, 1.02, .008, 1, .15), 'alu', 0, -.02, 1.13)
    for s in (-1, 1): panel(m, 1.0, .2, .02, 'paint', s * .585, .09, 1.13, 0, s * PI / 2); frame(m, [(s * .57, 0, .66), (s * .57, .27, .66), (s * .57, .27, 1.6), (s * .57, 0, 1.6)], .015, 'steel', .04)
    panel(m, 1.12, .2, .02, 'paint', 0, .09, 1.635); rack(m, 8, 0, .06, 1.5, .122, .32, .06)
    case(m, .44, .3, .34, 'orange', -.32, .15, 1.13); case(m, .4, .2, .3, 'grey', -.32, .41, 1.12, .06); blanket(m, .48, .34, .44, 'quiltg', .27, .17, 1.13, puff=.022, seed=9); strapd(m, .5, .36, .4, .27, .17, 1.13); strapd(m, .46, .54, .4, -.32, .24, 1.13, .06, 'red')
    for i in range(2): m.add(lathe([(0, 0), (.07, .01), (.085, .05), (.085, .36), (.06, .43), (.025, .45), (.025, .48), (0, .48)], 18), 'white', -.13 + i * .19, .02, .8); m.add(cyl(.03, .03, .04, 10), 'brass', -.13 + i * .19, .52, .8)
    cable(m, [(-.13, .54, .8), (0, .6, .82), (.06, .54, .8)], 'cableb', .009); cable(m, [(.06, .54, .8), (.2, .58, .84), (.4, .3, .86), (.44, .02, .82)], 'cableb', .009)
    mast(m, .52, 1.36, 1.72, .5, .02); camera(m, .52, 1.88, .5, .1, .85); mast(m, -.48, 1.36, 1.52, .5, .018); dish(m, -.48, 1.68, .52, .5, (-.2, .85, .55)); whip(m, .56, .3, 1.55, 1.1)
    tools(m, .655, .16, 1.13, 1); case(m, .36, .2, .3, 'quiltg', .0, .0, -1.15)
    m.plate = [0, .09, 1.6475, .78, .146, 0]; m.seats = [[-.28, .14, .06], [.28, .14, .06]]; return m

def skipper():
    m = Model(); rail_deck(m, .36, -1.6, 1.55, 'ti'); floor(m, .62, -1.2, .4); front(m, .4, ((-.3, .02), (.3, .02)), 'trim'); rear(m, -.1, .42)
    seat(m, 0, .14, .08, .72); console(m, 0, .42, -.82, .34, (3,), -.5)
    # open space frame of thin tubes
    for s in (-1, 1):
        frame(m, [(s * .3, -.18, -1.62), (s * .36, .12, -1.2), (s * .5, .26, -.7), (s * .54, .24, .3), (s * .46, .34, .74), (s * .34, .1, 1.5)], .021, 'trim', .2, 10); frame(m, [(s * .36, -.2, -1.1), (s * .56, -.12, -.6), (s * .56, -.12, .3), (s * .36, -.2, .75)], .021, 'trim', .16, 10)
        for a, b in (((.36, .12, -1.2), (.38, -.2, -.95)), ((.5, .26, -.7), (.56, -.12, -.5)), ((.56, -.12, -.5), (.54, .25, -.1)), ((.54, .25, -.1), (.56, -.12, .25)), ((.56, -.12, .25), (.47, .32, .7)), ((.46, .32, .74), (.36, -.2, .9)), ((.36, -.2, .9), (.35, .12, 1.4))): frame(m, [(s * a[0], a[1], a[2]), (s * b[0], b[1], b[2])], .014, 'trim')
        frame(m, [(s * .46, .34, .74), (s * .3, 1.25, .7), (0, 1.36, .69)], .025, 'trim', .22, 10); frame(m, [(s * .26, 1.24, .7), (s * .3, .7, 1.05), (s * .33, .14, 1.42)], .018, 'trim', .3)
        # painted side pods with an intake shape are closed here: there is no air, they carry batteries
        m.add(sheet(lambda u, v: (s * (.57 + .1 * np.sin(v * PI) ** .7 * (.55 + .45 * np.sin(u * PI))), -.13 + .3 * v, -.55 + .98 * u), 15, 8, .012), 'paint'); blanket(m, .12, .2, .8, 'silver', s * .56, .02, -.05, puff=.012, seed=5 + s)
        label(m, .3, .1, s * .679, .02, -.05, 0, s * PI / 2, 0, 13)
    m.add(sheet(lambda u, v: ((u - .5) * (.42 + .42 * v), -.17 + .34 * np.sin(v * 1.45) * (1 - .35 * (2 * u - 1) ** 2), -1.78 + .72 * v), 15, 12, .012), 'paint'); label(m, .22, .16, 0, .075, -1.42, -PI / 2 + .62, PI, 0, 14)
    # power pack in crinkled silver, tubes in two rows
    blanket(m, .6, .34, .62, 'silver', 0, .03, 1.06, puff=.022, seed=21); panel(m, .56, .02, .5, 'white', 0, .215, 1.0, screws=False); louvers(m, .44, .3, 0, .235, .92); panel(m, .74, .19, .02, 'paint', 0, .05, 1.5)
    for r in (0, 1): rack(m, 3, 0, .24 , 1.22 + r * .15, .13, .27, .1)
    solar(m, .86, .5, 0, .98, 1.18, .5, 0, 6, 4)
    for s in (-1, 1): frame(m, [(s * .3, .78, 1.02), (s * .3, .95, 1.14)], .01); frame(m, [(s * .3, .5, 1.17), (s * .3, .92, 1.32)], .01)
    m.add(box(.12, .05, .2, .01), 'dark', 0, 1.39, .66); camera(m, 0, 1.56, .66, 0, .72); whip(m, .3, 1.2, .72, .8); m.add(lathe([(0, 0), (.09, .01), (.1, .035), (.07, .06), (0, .07)], 20), 'white', -.22, 1.29, .7)
    for s in (-1, 1): cable(m, [(s * .2, .2, .8), (s * .34, .3, .82), (s * .42, .6, .76), (s * .33, 1.05, .74), (s * .1, 1.33, .7)], 'cableb', .008)
    looms(m, .27, -1.2, 1.2); tools(m, .5, .12, 1.0, 1)
    m.plate = [0, .05, 1.5125, .66, .124, 0]; m.seats = [[0, .14, .08]]; return m

def lantern():
    m = Model(); rail_deck(m, .42, -1.6, 1.55); floor(m, .84, -1.35, .45); looms(m); front(m, .5, ((-.38, .03), (.38, .03))); rear(m)
    seat(m, -.27, .14, .1); console(m, -.24, .42, -.8, .4, (2, 1))
    m.add(box(.98, .24, .5, .07, 3, .1), 'paint', 0, -.01, -1.32); panel(m, .7, .14, .02, 'trim', 0, .0, -1.575, 0, PI); 
    for s in (-1, 1):       # tall radiator panels fold out along the sides
        m.add(box(.03, .3, 1.24, .01, 1, .12), 'white', s * .56, .02, -.12, 0, 0, -s * .1)
        for i in range(9): m.add(box(.012, .28, .02, .003), 'alu', s * .578, .02, -.66 + i * .135, 0, 0, -s * .1, detail=1)
        frame(m, [(s * .545, -.17, .52), (s * .53, .19, .5), (s * .53, .19, -.74), (s * .545, -.17, -.76)], .013, 'trim', .05)
    # instrument stack by the driver
    case(m, .36, .3, .5, 'paint', .28, .02, -.1); blanket(m, .36, .2, .46, 'foil', .28, .28, -.1, puff=.016, seed=3); m.add(cyl(.09, .1, .16, 20), 'white', .28, .46, -.02); m.add(lathe([(.085, 0), (.08, .04), (.05, .075), (0, .09)], 20), 'glass', .28, .54, -.02)
    # nuclear battery: a warm cylinder with eight fins, held away from the crew in a cage
    c = A([0, .43, 1.08]); R = rot(-.12)
    m.add(lathe([(0, -.36), (.1, -.36), (.13, -.33), (.13, .33), (.1, .36), (.05, .37), (.05, .41), (0, .41)], 24), 'quiltg', *c, R=R)
    for a in ring(8, .39):
        d = A([np.cos(a), 0, np.sin(a)]); q = Part(*(lambda b: (b.V, b.F, b.E))(box(.17, .6, .008, .003, 1, .12))); q.at(.215, 0, 0); q.at(0, 0, 0, 0, -a); m.add(q, 'white', *c, R=R); e = R @ (d * .305); m.add(tube([c + e + R @ A([0, -.3, 0]), c + e + R @ A([0, .3, 0])], .009, 6), 'alu')
    for y in (-.31, .31): m.add(tube([tuple(c + R @ A([np.cos(a) * .315, y, np.sin(a) * .315])) for a in np.linspace(0, 2 * PI, 25)], .013, 6, 0, False), 'trim')
    for s in (-1, 1): frame(m, [(s * .4, -.18, .78), (s * .3, .2, .84)], .018); frame(m, [(s * .4, -.18, 1.5), (s * .3, .32, 1.42)], .018); frame(m, [(s * .48, -.2, .72), (s * .48, .28, .8), (s * .48, .2, 1.46), (s * .48, -.2, 1.54)], .016, 'trim', .08)
    m.add(box(.92, .04, .84, .01, 1, .15), 'alu', 0, -.13, 1.12); blanket(m, .9, .16, .34, 'quilt', 0, -.02, 1.36, puff=.016, seed=13); panel(m, .86, .19, .02, 'paint', 0, .0, 1.545); label(m, .1, .1, .37, .0, 1.557, tile=10, mat='decald')
    for s in (-1, 1): rack(m, 3, s * .3, .08, 1.44, .112, .27, .2)
    # the light mast that gives it its name
    mast(m, .44, -.15, 1.72, .56, .026); m.add(cyl(.09, .09, .02, 18), 'dark', .44, 1.98, .56); m.add(cyl(.075, .075, .18, 18, .01), 'lamp', .44, 1.87, .56); m.add(cyl(.09, .09, .03, 18), 'dark', .44, 1.765, .56)
    for a in ring(6): m.add(tube([(.44 + np.cos(a) * .088, 1.77, .56 + np.sin(a) * .088), (.44 + np.cos(a) * .088, 1.98, .56 + np.sin(a) * .088)], .005, 5), 'dark')
    mast(m, .47, -.15, 1.2, -.66, .02); camera(m, .47, 1.37, -.66, .2, .9); mast(m, -.46, .24, .98, .84, .018); dish(m, -.46, 1.12, .84, .54, (-.3, .85, .45)); whip(m, -.5, .2, 1.4, .9); tools(m, -.6, -.06, 1.1, -1)
    m.plate = [-.06, .0, 1.5575, .7, .131, 0]; m.seats = [[-.27, .14, .1]]; return m

# ---------- lander: 6 m tall, engine exit near y=.3, foot pads at 3.6 m. Hatch, ladder and big windows look to +z ----------
def nozzle(m, r0, r1, h, y, mat='bell', x=0, z=0, R=None, n=28):
    """bell with a real curve, stiffening rings and a dark inside; exit at the bottom (local y=0)"""
    f = lambda t: r1 + (r0 - r1) * t ** 1.9; ts = np.linspace(0, 1, 9 if h > .3 else 5); n = n if h > .3 else 12; k = dict(R=R) if R is not None else {}
    m.add(lathe([(f(t), h * t) for t in ts], n), mat, x, y, z, **k); q = lathe([(f(t) - .012, h * t) for t in ts], n); m.add(q, 'char', x, y, z, **k); m.P[-1].flip()
    if h > .3:
        for t in (.02, .2, .42, .66): m.add(tube([(np.cos(a) * f(t), h * t, np.sin(a) * f(t)) for a in np.linspace(0, 2 * PI, n + 1)], .013, 5, 0, False), 'steel', x, y, z, detail=int(t > .1))
def thrusters(m, x, y, z, ry):
    """four small steering engines on a bracket; out is local +z"""
    R = rot(0, ry); f = lambda *p: tuple(R @ A(p) + [x, y, z]); m.add(box(.26, .26, .2, .03, 2), 'white', *f(0, 0, 0), R=R); m.add(box(.2, .2, .04, .01), 'black', *f(0, 0, .11), R=R)
    for d in ((0, 1, 0), (0, -1, 0), (1, 0, 0), (-1, 0, 0)): d = A(d, float); nozzle(m, .025, .07, .16, 0, 'bell'); m.P[-1].at(*0 * d); [p.at(*f(*(d * .3 + [0, 0, .04])), R=R @ to_dir(-d)) for p in m.P[-2:]]
def lander():
    m = Model(); O = [k * PI / 4 for k in range(8)]
    # descent stage: eight-sided truss box with blankets, each bay its own bulging panel
    m.add(lathe([(0, 1.52), (1.98, 1.52), (2.04, 1.56), (2.04, 1.62), (1.96, 1.66), (0, 1.66)], 8, crease=20), 'alu', ry=PI / 8); m.add(lathe([(0, 2.72), (2.1, 2.72), (2.14, 2.76), (2.14, 2.84), (2.08, 2.88), (0, 2.88)], 8, crease=20), 'grey', ry=PI / 8)
    for i, a in enumerate(O):
        ap = 1.9; w = 1.42; c, s = np.sin(a), np.cos(a); ry = a
        blanket(m, w, 1.0, .16, 'foil' if i % 2 else ['silver', 'foil', 'black', 'foil'][i // 2], c * 1.82, 2.19, s * 1.82, 0, ry, 0, .045, 40 + i, .16)
        e = a + PI / 8; m.add(tube([(np.sin(e) * 2.0, 1.6, np.cos(e) * 2.0), (np.sin(e) * 2.05, 2.78, np.cos(e) * 2.05)], .045, 8), 'alu')
        if i % 2 == 0 and i: # tanks hang outside in four bays... two big, one pair small
            R = rot(0, a); f = lambda *p: tuple(R @ A(p) + [0, 0, 0])
            m.add(lathe([(.40 * np.sin(t), 2.18 + .52 * -np.cos(t)) for t in np.linspace(0, PI, 15)], 22), ['', 'white', 'silver', 'white'][i // 2], *f(0, 0, 2.2)); 
            for y in (1.95, 2.42): m.add(tube([f(np.cos(t) * .405, y, 2.2 + np.sin(t) * .405) for t in np.linspace(0, 2 * PI, 25)], .018, 6, 0, False), 'alu')
            for q in (-.33, .33): m.add(tube([f(q, 1.62, 1.95), f(q, 1.62, 2.4), f(q, 1.95, 2.42)], .025, 6), 'alu'); m.add(tube([f(q, 2.8, 1.95), f(q, 2.75, 2.42), f(q, 2.42, 2.42)], .025, 6), 'alu')
            cable(m, [f(0, 1.68, 2.2), f(0, 1.5, 2.1), f(.3, 1.48, 1.7)], 'cableb', .02)
    # legs: shock strut, two braces, crush pad with a dish foot
    for i in range(4):
        a = i * PI / 2 + PI / 4; R = rot(0, a); f = lambda *p: tuple(R @ A(p, float))
        m.add(tube([f(0, 2.6, 2.02), f(0, 1.12, 3.0)], .085, 12), 'foil'); m.add(tube([f(0, 1.3, 2.88), f(0, .2, 3.6)], .06, 12), 'alu'); m.add(cyl(.105, .105, .1, 14), 'steel', *f(0, 1.2, 2.94), R=R @ rot(-.587))
        for s in (-1, 1): m.add(tube([f(s * .62, 1.6, 1.78), f(0, .72, 3.24)], .042, 9), 'foil' if s > 0 else 'silver'); m.add(cyl(.06, .06, .12, 10), 'steel', *f(s * .62, 1.6, 1.8), R=R)
        m.add(lathe([(0, .02), (.3, .0), (.46, .05), (.55, .13), (.545, .155), (.44, .1), (.2, .08), (.12, .16), (0, .17)], 26), 'alu', *f(0, 0, 3.6)); m.add(lathe([(.09, .14), (.1, .2), (.07, .27), (0, .29)], 12), 'steel', *f(0, 0, 3.6))
        m.add(tube([f(.08, 2.5, 2.1), f(.12, 1.9, 2.55), f(.09, 1.2, 3.02)], .012, 5), 'cableb', detail=1)
    # engine
    nozzle(m, .2, .74, 1.0, .38, 'bell', n=36); m.add(lathe([(.2, 1.36), (.27, 1.38), (.27, 1.45), (.18, 1.47), (.18, 1.56)], 20), 'steel'); m.add(lathe([(.8, 1.46), (1.1, 1.5), (1.15, 1.52)], 28), 'black')
    for s in (-1, 1): m.add(tube([(s * .2, 1.44, 0), (s * .45, 1.4, .1), (s * .6, 1.52, .12)], .04, 8), 'steel')
    # cabin: a white upright pressure hull with a dome, seams, windows looking down and out
    hull = [(1.2, 2.88), (1.5, 2.95), (1.56, 3.05), (1.56, 4.55)] + [(1.56 * np.cos(t), 4.55 + .92 * np.sin(t)) for t in np.linspace(.12, 1.28, 9)] + [(.44, 5.44)]
    pr = []; [pr.extend([(p[0], p[1])] if j == 0 or np.linalg.norm(A(p) - hull[j - 1]) < .3 else [tuple(lerp(A(hull[j - 1]), A(p), k / 3)) for k in range(1, 4)]) for j, p in enumerate(hull)]
    m.add(lathe(pr, 36, crease=30), 'white')
    for y in (3.05, 3.8, 4.55): m.add(lathe([(1.555, y - .03), (1.585, y - .025), (1.585, y + .025), (1.555, y + .03)], 44), 'alu')
    m.add(lathe([(1.575, 3.42), (1.58, 3.425), (1.58, 3.56), (1.575, 3.565)], 44), 'orange')
    for k in range(10):
        a = .31 + k * PI / 5
        if min(a % (2 * PI), 2 * PI - a % (2 * PI)) < .75: continue
        m.add(sheet(lambda u, v: ((1.6 + .012 * np.sin(v * PI)) * np.sin(a + (u - .5) * .5), 3.1 + v * .3, (1.6 + .012 * np.sin(v * PI)) * np.cos(a + (u - .5) * .5)), 5, 4, .015), 'silver' if k % 2 else 'white'); m.add(sheet(lambda u, v: (1.592 * np.sin(a + (u - .5) * .5), 3.86 + v * .62, 1.592 * np.cos(a + (u - .5) * .5)), 6, 7, .02), 'white')
        for y in (3.9, 4.17, 4.44):
            for s in (-.22, .22): m.add(bolt(.012, .008), 'steel', 1.603 * np.sin(a + s), y, 1.603 * np.cos(a + s), R=to_dir((np.sin(a + s), 0, np.cos(a + s))), detail=1)
    W = lambda a, y, r: A([r * np.sin(a), y, r * np.cos(a)])
    for s in (-1, 1):                                                                                        # two big windows with thick frames
        a = s * .5; g = lambda u, v, r: W(a + (u - .5) * .52, 4.02 + v * .62, r); m.add(sheet(lambda u, v: g(u, v, 1.585), 8, 7, .01), 'glass')
        P = [g(u, v, 1.6) for u, v in ((.12, 0), (.88, 0), (1, .15), (1, .85), (.88, 1), (.12, 1), (0, .85), (0, .15), (.12, 0))]; m.add(tube(P, .035, 7, .05, False), 'grey'); m.add(sheet(lambda u, v: W(a + (u - .5) * .6, 4.72 + v * .03, 1.6 + .2 * v), 7, 3, .012), 'white')
    # hatch, porch, handrails, ladder down to the ground
    m.add(lathe([(0, 0), (.46, 0), (.46, .04), (.4, .075), (0, .1)], 28), 'grey', 0, 3.42, 1.5, rx=PI / 2, scale=(1, 1, 1.05)); m.add(tube([(np.cos(t) * .47, 3.42 + .49 * np.sin(t), 1.57) for t in np.linspace(0, 2 * PI, 33)], .035, 7, 0, False), 'alu'); m.add(cyl(.09, .09, .05, 14), 'dark', 0, 3.42, 1.61, rx=PI / 2)
    for a in ring(3): m.add(tube([(0, 3.42, 1.63), (np.cos(a) * .17, 3.42 + np.sin(a) * .17, 1.63)], .012, 6), 'orange')
    m.add(box(1.1, .05, .75, .015), 'alu', 0, 2.86, 2.32); 
    for i in range(9): m.add(box(1.04, .012, .03, .004), 'steel', 0, 2.89, 2.0 + i * .08, detail=1)
    for s in (-1, 1): frame(m, [(s * .52, 2.88, 1.98), (s * .52, 3.7, 1.98), (s * .52, 3.7, 2.66), (s * .52, 2.88, 2.66)], .02, 'orange', .1); frame(m, [(s * .3, 3.35, 2.72), (s * .3, 2.86, 2.74), (s * .3, .28, 3.3)], .026, 'alu', .1); frame(m, [(s * .5, 2.84, 2.6), (s * .5, 2.2, 1.98)], .025, 'alu')
    for i in range(9): y = 2.62 - i * .27; m.add(tube([(-.3, y, 2.74 + (2.86 - y) * .217), (.3, y, 2.74 + (2.86 - y) * .217)], .018, 7), 'steel')
    # roof: docking port, dish, whip, thruster blocks, radiator wings
    m.add(lathe([(.5, 5.4), (.5, 5.62), (.54, 5.64), (.54, 5.74), (.42, 5.76), (.4, 5.7), (0, 5.69)], 28), 'alu'); [m.add(box(.1, .14, .05, .01), 'steel', np.sin(a) * .46, 5.8, np.cos(a) * .46, 0, a) for a in ring(3)]
    for i in range(4): a = i * PI / 2 + PI / 4; thrusters(m, np.sin(a) * 1.68, 4.4, np.cos(a) * 1.68, a)
    m.add(tube([(-.9, 5.05, -.5), (-1.05, 5.55, -.6)], .03, 8), 'alu'); dish(m, -1.07, 5.68, -.62, .8, (-.5, .7, -.45)); whip(m, .85, 5.1, .3, 1.1); whip(m, .75, 5.12, .5, .7)
    for s in (-1, 1): m.add(box(.05, 1.15, 1.25, .012, 1, .2), 'white', s * 1.88, 3.85, -.25, 0, s * -.1); [m.add(box(.012, 1.1, .02, .003), 'alu', s * (1.915 - .0125 * (k - 4) * .8), 3.85, -.25 + (k - 4) * .14, 0, s * -.1, detail=1) for k in range(9)]; [frame(m, [(s * 1.5, y, z), (s * 1.87, y, z)], .025) for y in (3.5, 4.2) for z in (-.55, .0)]
    label(m, .5, .5, 0, 4.42, 1.592, tile=14); m.add(sheet(lambda u, v: W(PI + (u - .5) * 1.1, 3.75 + v * .75, 1.6), 9, 7, .03), 'foil'); headlamp(m, -.5, 2.78, 2.72, .07); m.P[-1].at(); return m

# ---------- scout drones, and a robot that stopped long ago ----------
def dronebody(m, air):
    blanket(m, .4, .2, .5, 'foil', 0, 0, .02, puff=.01, seed=2, sub=.05); m.add(box(.42, .02, .52, .008), 'paint' if 0 else 'orange', 0, -.105, .02); solar(m, .38, .46, 0, .125, .03, 0, 0, 4, 5)
    m.add(cyl(.045, .045, .05, 16), 'dark', 0, -.13, -.2); m.add(box(.16, .11, .11, .02, 2), 'dark', 0, -.18, -.24); m.add(lathe([(.04, 0), (.04, .04), (.034, .04), (.03, .015), (0, .01)], 16), 'grey', 0, -.18, -.295, rx=-PI / 2); m.add(lathe([(.03, 0), (.018, .01), (0, .013)], 12), 'glass', 0, -.18, -.31, rx=-PI / 2)
    for x in (-1, 1): m.add(cyl(.018, .018, .02, 10), 'glass', x * .13, .02, -.245, rx=PI / 2); m.add(cyl(.012, .012, .012, 8), ('tail' if x < 0 else 'lamp'), x * .16, .06, -.24, rx=PI / 2)
    for x, z in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        m.add(tube([(x * .17, .02, z * .18), (x * .75, .1, z * .75)], .02, 10), 'dark'); m.add(cyl(.03, .03, .05, 10), 'alu', x * .22, .03, z * .23, rz=PI / 2)
        m.add(tube([(x * .16, -.08, z * .2), (x * .27, -.24, z * .32), (x * .36, -.42, z * .42)], .011, 7, .08), 'alu'); m.add(lathe([(0, 0), (.045, .004), (.05, .015), (.02, .025), (0, .03)], 14), 'plas', x * .36, -.435, z * .42)
        cable(m, [(x * .17, .045, z * .18), (x * .45, .085, z * .45), (x * .72, .12, z * .72)], 'cableb', .005)
def drone():
    m = Model(); dronebody(m, 1); whip(m, .12, .14, .2, .3)
    for x, z in ((-1, -1), (1, -1), (-1, 1), (1, 1)): m.add(lathe([(0, 0), (.05, 0), (.058, .012), (.058, .07), (.045, .085), (.012, .09), (.012, .14), (0, .14)], 18), 'gun', x * .75, .09, z * .75); m.add(cyl(.06, .06, .012, 18, .003), 'orange', x * .75, .13, z * .75)
    return m
def jetdrone():
    m = Model(); dronebody(m, 0); whip(m, .12, .14, .2, .3)
    for x, z in ((-1, -1), (1, -1), (-1, 1), (1, 1)): nozzle(m, .025, .07, .15, -.05, x=x * .75, z=z * .75, n=16); m.add(cyl(.045, .04, .09, 14), 'steel', x * .75, .14, z * .75)
    for x in (-1, 1): m.add(lathe([(.1 * np.sin(t), -.1 * np.cos(t)) for t in np.linspace(0, PI, 11)], 18), 'white', x * .3, .0, .02); m.add(tube([(x * .3 + np.cos(t) * .102, 0, .02 + np.sin(t) * .102) for t in np.linspace(0, 2 * PI, 21)], .007, 5, 0, False), 'alu')
    return m
def rotor():
    m = Model(); m.add(cyl(.026, .022, .035, 14), 'steel')
    for s in (-1, 1):
        def f(u, v):
            c = .1 * (.55 + .9 * u * (1 - u) + .35 * (1 - u)); tw = .42 - .32 * u; x = (v - .5) * c; return (s * (.02 + .6 * u), .01 + np.sin(tw) * x * s + .006 * np.sin(v * PI), np.cos(tw) * x)
        m.add(sheet(f, 11, 6, .006), 'dark')
        m.add(box(.03, .012, .05, .003), 'orange', s * .6, .012, 0)
    return m
def robot():
    """a small lab on four splayed legs with wheels; its fan of solar panels is half fallen, its neck has dropped"""
    m = Model(); m.add(lathe([(0, .62), (.4, .62), (.47, .67), (.47, .92), (.42, .98), (0, 1.0)], 10, crease=25), 'white'); 
    for i in range(10): a = (i + .5) * PI / 5 ; blanket(m, .27, .24, .06, 'quilt' if i % 3 else 'foil', np.sin(a) * .455, .79, np.cos(a) * .455, 0, a, 0, .012, 60 + i, .1)
    for i, (x, z) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        m.add(cyl(.05, .05, .09, 12), 'dark', x * .36, .72, z * .33); m.add(tube([(x * .36, .74, z * .33), (x * .68, .62, z * .55), (x * .78, .24, z * .66)], .028, 9, .08), 'alu'); cable(m, [(x * .36, .78, z * .33), (x * .69, .66, z * .56), (x * .8, .28, z * .68)], 'cableb', .008)
        c = (x * .86, .2, z * .66); m.add(lathe([(.19, -.06), (.17, -.08), (.21, -.075), (.215, 0), (.21, .075), (.17, .08), (.19, .06), (.19, -.06)], 22), 'gun', *c, rz=PI / 2); [m.add(box(.16, .014, .02, .003), 'ti', c[0], c[1] + np.cos(a) * .216, c[2] + np.sin(a) * .216, a) for a in ring(14)]
        m.add(cyl(.05, .05, .13, 14), 'alu', *c, rz=PI / 2); [m.add(tube([(c[0], c[1], c[2]), (c[0], c[1] + np.cos(a) * .19, c[2] + np.sin(a) * .19)], .01, 5), 'steel') for a in ring(6)]
    for i in range(6):                                                                                       # solar fan
        a = i * PI / 3 + .2; fall = -.1 if i not in (1, 2) else [-1.05, -.55][i - 1]; R = rot(0, a) @ rot(-fall); f = lambda *p: tuple(R @ A(p, float) + rot(0, a) @ A([0, 1.0, .4])); 
        P = Part([[-.2, .012, .02], [.2, .012, .02], [.42, .012, .74], [-.42, .012, .74]], [[0, 3, 2, 1]], None, A([[[1, 0], [0, 4], [5, 4], [4, 0]]], float)); m.add(P, 'solar', *f(0, 0, 0), R=R, uv='own'); m.add(sheet(lambda u, v: (lerp(-.21, .21, v) * (1 + 1.08 * u), 0, .01 + .74 * u), 4, 4, .018), 'alu', *f(0, 0, 0), R=R); m.add(cyl(.018, .018, .3, 8), 'steel', *f(0, 0, 0), R=R @ rot(0, 0, PI / 2))
    frame(m, [(.0, .98, -.15), (.0, 1.5, -.2), (.06, 1.62, -.5)], .03, 'white', .2, 10); m.add(cyl(.05, .05, .1, 12), 'dark', .07, 1.62, -.52, rz=PI / 2); camera(m, .09, 1.5, -.56, .3, .85); [p.at() for p in m.P[-1:]]
    m.add(tube([(.3, .7, -.42), (.38, .62, -.75), (.42, .3, -.95), (.4, .08, -1.05)], .024, 9, .05), 'alu'); m.add(cyl(.05, .035, .12, 14), 'steel', .4, .08, -1.06); m.add(lathe([(0, 0), (.12, .01), (.13, .05), (.03, .07), (0, .08)], 18), 'white', -.2, 1.0, .1); label(m, .16, .1, 0, .8, -.5, 0, PI, 0, 13); return m
