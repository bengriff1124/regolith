"""Bakes single models again and puts them into data/data_models.js; everything else in that file stays as it is.
tools/turn.sh /home/user/t/py/bin/python tools/art/patch.py pebble skipper lantern     (crew shadows come from plain stand-in bodies)"""
import sys, os, json, re; here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); import numpy as np, kit, models as D, subprocess, pickle
src = open(here + '/make.py').read(); exec(src[src.index("ABC ="):src.index("o = {k:")])
WR = dict(pebble=.46, mule=.52, skipper=.46, lantern=.48); F = here + '/../../data/data_models.js'; one = '--one' in sys.argv; names = [a for a in sys.argv[1:] if a != '--one']
def bake(n):
    np.random.seed(7); m = getattr(D, n)().build(); w = kit.Model()
    for p in m.seats:
        w.add(D.box(.42, .6, .3, .1, 3), 'dark', p[0], p[1] + .33, p[2] + .02); w.add(D.box(.3, .34, .32, .13, 3), 'dark', p[0], p[1] + .86, p[2] - .02); w.add(D.box(.36, .2, .5, .08, 2), 'dark', p[0], p[1] + .1, p[2] - .28)
    for x in (-1.08, 1.08):
        for z in (-1.45, 1.45): w.add(D.lathe([(WR[n], -.16), (WR[n], .16)], 20), 'steel', x, -.55, z, rz=np.pi / 2)
    w.build(); m = m.ao([(w.V[:, :3], w.T[0])]); return m.pack(dict(plate=m.plate, seats=m.seats))
if one: pickle.dump(bake(names[0]), open('/tmp/patch-' + names[0] + '.pkl', 'wb')); sys.stdout.flush(); os._exit(0)
js = open(F).read(); i = js.index('{'); d = json.loads(js[i:js.rindex('}') + 1])
for n in names:
    subprocess.run([sys.executable, os.path.abspath(__file__), '--one', n], check=True); h, z = pickle.load(open('/tmp/patch-' + n + '.pkl', 'rb')); d['m'][n] = [h, text(z)]; print(n, 'ok', flush=True)
open(F, 'w').write(js[:i] + json.dumps(d, separators=(',', ':')) + ';\n')
