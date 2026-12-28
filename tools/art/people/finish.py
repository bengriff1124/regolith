#!/usr/bin/env python3
"""Sets the rendered people in front of an out-of-focus control room, hangar or lab, grades them like photographs, and writes data/data_faces.js.
usage: finish.py RENDERDIR [preview.png]"""
import numpy as np, sys, os, io, base64, cv2
from PIL import Image
D=sys.argv[1];N=640;SHIP=300;OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../data/data_faces.js');blur=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
rgb=lambda h:(np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)/255)**2.2
def room(kind,seed):
    """a room far behind the lens: walls, windows, screens and lamps in linear light, then a round lens blur"""
    g=np.random.default_rng(seed);W={'control':('#1c262e','#27333c'),'hangar':('#4b5358','#6d7678'),'lab':('#76807f','#98a19f')}[kind];y=np.linspace(0,1,N)[:,None,None];im=(rgb(W[1])*(1-y)+rgb(W[0])*y)*np.ones((N,N,3),np.float32)
    def box(x0,y0,x1,y1,c,k=1): im[int(max(0,y0)*N):int(max(0,y1)*N),int(max(0,x0)*N):int(max(0,x1)*N)]=rgb(c)*k
    if kind=='control':
        for r,(yy,h) in enumerate(((.08,.17),(.36,.09))):
            x=-.1+g.random()*.1
            while x<1: w=(.26,.15)[r]*g.uniform(.8,1.2);box(x,yy,x+w,yy+h,g.choice(['#5d87a0','#4a6f8c','#7fa0a8','#8f7a55']),g.uniform(.5,1.3));x+=w+.03
        for _ in range(12): x,q=g.random(),g.uniform(.5,.75);box(x,q,x+.012,q+.012,g.choice(['#ffd9a0','#ffb060','#a8e0ff']),7)
    elif kind=='hangar':
        for x in(.0,.3,.62,.94): box(x,0,x+.035,1,'#2c3236')
        for x in(.08,.42,.74): box(x,.04,x+.15,.085,'#fff4e0',6)
        box(.66,.34,1.1,.8,'#c9c6bc');box(.7,.42,.8,.52,'#c8551c');box(-.1,.5,.2,.9,'#38424a')
    else:
        for x in(.03,.36,.69): box(x,.0,x+.27,.42,'#dcebf2',1.5)
        for _ in range(14): x=g.random();q=g.uniform(.46,.6);box(x,q,x+g.uniform(.02,.06),q+.09,g.choice(['#4f7f5a','#7fa36a','#c8d2cf','#b98a4a']))
        box(0,.68,1,.74,'#4b5252')
    k=np.zeros((61,61),np.float32);cv2.circle(k,(30,30),27,1,-1,cv2.LINE_AA);return cv2.filter2D(im,-1,k/k.sum(),borderType=cv2.BORDER_REFLECT)
WHO=dict(odessa='control',wren='hangar',soren='hangar',rafi='hangar',mei='control',ines='lab',tobias='lab',greta='hangar',nikhil='control')
def finish(w,i):
    f=cv2.imread(f'{D}/{w}.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/65535;f=cv2.resize(f[...,[2,1,0,3]],(N,N),interpolation=cv2.INTER_AREA);a=f[...,3:];b=np.clip(room(WHO[w],i+3),0,8);b=(b/(1+b*.35))**(1/2.2)
    if i%2: b=b[:,::-1]
    im=b*(1-a)+f[...,:3]*a+blur(b,34)*blur(1-a[...,0],7)[...,None]*a*.10;y,x=np.mgrid[0:N,0:N]/N-.5;im=im*(1-.45*np.clip(np.hypot(x,y)-.36,0,1)[...,None]);im=im+.06*(im*im*(3-2*im)-im);g=np.random.default_rng(i).normal(size=(N,N,1)).astype(np.float32);return Image.fromarray((np.clip(im+g*.008,0,1)*255).astype(np.uint8))
o={};L=[]
if '--add' in sys.argv:      # one new person: finish.py RENDERDIR --add who. The others in the file stay as they are
    w=sys.argv[sys.argv.index('--add')+1];b=io.BytesIO();finish(w,list(WHO).index(w)).resize((SHIP,SHIP),Image.LANCZOS).save(b,'WEBP',quality=86,method=6);s=open(OUT).read();i=s.rindex('}');assert w+':' not in s
    open(OUT,'w').write(s[:i]+f",{w}:'data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}'"+s[i:]);print('added',w);sys.exit()
for i,w in enumerate(WHO):
    if not os.path.exists(f'{D}/{w}.png'): print('missing',w);continue
    p=finish(w,i);L.append(p);b=io.BytesIO();p.resize((SHIP,SHIP),Image.LANCZOS).save(b,'WEBP',quality=86,method=6);o[w]=base64.b64encode(b.getvalue()).decode()
if len(sys.argv)>2:
    s=Image.new('RGB',(1800,1010))
    for i,p in enumerate(L): s.paste(p.resize((450,450),Image.LANCZOS),(i%4*450,i//4*450));s.paste(p.resize((52,52),Image.LANCZOS),(20+i*70,930))
    s.save(sys.argv[2])
if len(o)==len(WHO): open(OUT,'w').write('// Portraits of eight invented people, made by tools/art/people\nwindow.FACES={'+','.join(f"{k}:'data:image/webp;base64,{v}'" for k,v in o.items())+'};\n');print('KB',sum(map(len,o.values()))//1024)
