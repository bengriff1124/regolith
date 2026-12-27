# Packs the grain renderings of grains.py into data/data_lab.js. python lab_pack.py DIR_WITH_PNGS
import base64, io, os, sys
from PIL import Image
src, out = sys.argv[1], []
for n in ('soil', 'soilc', 'berry', 'berryc', 'dust', 'beach'):
    p = f'{src}/{n}.png'
    if not os.path.exists(p): print('missing', n); continue
    b = io.BytesIO(); Image.open(p).convert('RGB').save(b, 'WEBP', quality=74, method=6)
    out.append(f"{n}:'data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}'"); print(n, len(b.getvalue()) // 1024, 'KB')
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../data/data_lab.js')
open(root, 'w').write('// grains under the microscope of the lab: renderings of our own shapes, made by tools/art/grains.py and packed by tools/art/lab_pack.py\nconst LABPIC={' + ',\n'.join(out) + '};\n')
print('data_lab.js', os.path.getsize(root) // 1024, 'KB')
