#!/usr/bin/env python3
"""Packs the faces for inside the helmets (faces.py --visor) into data/data_heads.js: a 256 px picture and a 49 x 49 depth picture each.
usage: heads.py RENDERDIR"""
import numpy as np, sys, os, io, base64
from PIL import Image
D=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../data/data_heads.js');o=[]
for w in('wren','soren','rafi','mei','greta'):
    i=Image.open(f'{D}/{w}.png').convert('RGBA').resize((256,256),Image.LANCZOS);b=Image.new('RGBA',i.size,'#17191b');b.alpha_composite(i);f=io.BytesIO();b.convert('RGB').save(f,'WEBP',quality=84,method=6)
    d=np.load(f'{D}/{w}.npy')
    for _ in range(3):      # carry the shape on past its edge, so that the picture and not the grid draws the outline
        p=np.pad(d,1,constant_values=9);n=np.stack([np.roll(p,(i,j),(0,1))[1:-1,1:-1] for i in(-1,0,1) for j in(-1,0,1)]);k=n<8;m=(np.where(k,n,0).sum(0)/np.maximum(k.sum(0),1));d=np.where((d>8)&k.any(0),m,d)
    d=np.uint8(np.where(d>1.4,255,np.clip((d+.6)*120,0,254)))   # depth from the eyes in 10 cm, plus .6, times 120; 255 is empty
    o.append(f"{w}:['data:image/webp;base64,{base64.b64encode(f.getvalue()).decode()}','{base64.b64encode(d.tobytes()).decode()}']")
open(OUT,'w').write('// Faces for inside the helmets, made by tools/art/people\nwindow.HEADS={'+',\n'.join(o)+'};\n');print(os.path.getsize(OUT)//1024,'KB')
