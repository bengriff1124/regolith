"""Erosion for the land of every site. Writes data/data_land.js.

  python tools/art/erode.py WORK_DIR [mars:0 ...]        (numpy, scipy, gcc, node)

1. land_base.cjs writes the land as src/20_land.js makes it (plains, craters, buttes, dunes, lakes).
2. Here far hills are added: ridged noise with bent coordinates (domain warping), or domes and rounded massifs on dry worlds.
3. Time passes. Mars, Titan and TRAPPIST-1 e (where the game shows a sea): rivers cut gullies along the slope, then 1.4 million droplets carry
   sediment (capacity, digging, dropping). Worlds without rain: slow creep, sliding rubble and dry grains, no water at all.
4. Slopes steeper than loose ground can hold slide down. The landing place, the settlement and the lakes stay as they were.
5. The difference to the land of step 1 is packed: wavelets (CDF 9/7), rounded, then an adaptive range coder. src/20_land.js unpacks it.
"""
import sys,os,json,subprocess,ctypes,base64,time
import numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates
HERE=os.path.dirname(os.path.abspath(__file__));N=1024;C=4.0;P=N*C
f32=np.float32
def sm(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
z,x=np.meshgrid(*(((np.arange(N)+N//2)%N-N//2)*C,)*2,indexing='ij')
dist=np.hypot(x,z);ang=np.arctan2(x,-z)            # compass direction from the landing place, 0 is north
def blur(a,s):return gaussian_filter(a,s,mode='wrap')
def place(d,a):return np.sin(a)*d,-np.cos(a)*d
def rel(cx,cz):return (x-cx+P/2)%P-P/2,(z-cz+P/2)%P-P/2

# ---- noise that repeats every 4096 m
KX=np.fft.fftfreq(N,1/N);KK=np.hypot(*np.meshgrid(KX,KX))
def band(seed,spec):
    """smooth noise from random waves: no grid shows, and it meets itself at the edges. spec: strength by waves per map"""
    a=np.fft.ifft2(np.fft.fft2(np.random.RandomState(seed).randn(N,N))*spec).real;return a/a.std()
def at(a,wx,wz):
    """the same noise read at bent coordinates"""
    if np.isscalar(wx):return a
    j,i=np.mgrid[0:N,0:N];return map_coordinates(a,[j+wz/C,i+wx/C],order=1,mode='grid-wrap')
def fbm(per,seed,octs=5,gain=.5,wx=0,wz=0):
    """about -1 to 1. per: waves per map of the largest shapes"""
    k=np.maximum(KK,.5);h=-np.log2(gain);sp=np.where(k<per,(k/per)**4,(k/per)**-(1+h))*np.exp(-(k/(per*2**octs))**2);return at(band(seed,sp)*.42,wx,wz)
def warp(per,seed,m):return fbm(per,seed,3)*m,fbm(per,seed+50,3)*m
def ridged(per,seed,octs=5,gain=.5,wx=0,wz=0,off=1.0):
    t=0;a=1;w=1;tot=0
    for o in range(octs):
        n=at(band(seed+o,np.exp(-((np.maximum(KK,.5)/per-1)/.45)**2)),wx,wz);n=np.clip(off-np.abs(n)*.62,0,1)**2*w
        t=t+a*n;tot+=a;w=np.clip(n*1.8,0,1);per*=2;a*=gain
    return t/tot

# ---- C code
def lib(work):
    so=os.path.join(work,'erode.so');subprocess.check_call(['gcc','-O3','-march=native','-shared','-fPIC',os.path.join(HERE,'erode.c'),'-o',so,'-lm'])
    return ctypes.CDLL(so)
FP=ctypes.POINTER(ctypes.c_float);fl=ctypes.c_float
def pf(a):return a.ctypes.data_as(FP)
def full(v):return np.ascontiguousarray(np.broadcast_to(np.asarray(v,f32),(N,N)),f32).copy()
def rivers(h,out,K,dt,m=.45,c=C,fill=.3,Ac=300.):
    ar=np.zeros(h.shape,f32);L.rivers(pf(h),h.shape[0],out.astype(np.uint8).ctypes.data_as(ctypes.c_char_p),pf(K),fl(dt),fl(m),fl(c),fl(fill),fl(Ac),pf(ar));return ar
def slide(h,deg,mob=1,it=60):L.slide(pf(h),N,pf(full(np.tan(np.radians(deg)))),pf(full(mob)),fl(C),it)
def drops(h,n,where,K,inertia=.35,cap=2.2,ero=.25,dep=.12,evap=.012,life=140,R=3,minT=.0,dry=0,seed=1):
    L.drops(pf(h),N,int(n),pf(full(where)),pf(full(K)),fl(C),fl(inertia),fl(cap),fl(ero),fl(dep),fl(evap),life,R,fl(minT),dry,seed)

# ---- shapes
def ring(r0,r1,seed,wob=260,gaps=0):
    """0 near the landing place, 1 far away, with a winding edge and, if wanted, passes"""
    n=fbm(2.2,seed,3)*wob;m=sm(r0,r1,dist+n)
    if gaps:m=m*(1-gaps*sm(-.05,.4,fbm(2,seed+9,2)))
    return m
def photo_ridge(H,b,seed,sharp=1.0):
    """the ridge you can photograph, 700 m to the south-east"""
    dx,dz=rel(*place(700,2.4));ca,sa=np.cos(.6),np.sin(.6);wx,wz=warp(16,seed+70,46)
    u=((dx+wx)*ca+(dz+wz)*sa)/235;v=(-(dx+wx)*sa+(dz+wz)*ca)/125;v=v+.35*np.sin(u*2.3)
    e=np.hypot(u,v);crest=np.clip(1-np.abs(v)*1.05,0,1)**sharp*np.clip(1-u*u,0,1)
    n=ridged(20,seed+80,4,.5,wx,wz);return H+b*crest*(.62+.62*n)
def dome(H,d,a,r,t,seed,rough=.25,p=1.0,lobes=.12):
    """a low volcano built from thick lava: lobes along the edge, uneven top"""
    dx,dz=rel(*place(d,a));q=np.arctan2(dx,dz);wx,wz=warp(9,seed,r*.16)
    e=np.hypot(dx+wx,dz+wz)/r*(1+lobes*np.sin(q*3+seed)+lobes*.6*np.sin(q*7+seed*2))
    return H+t*np.clip(1-e*e,0,1)**(1.75*p)*(1+rough*(.6*fbm(7,seed+5,4,.4)+.2))
def craters(H,where,n,rmin,rmax,seed,deep=.17,fresh=.25):
    """old impacts on the hills"""
    r=np.random.RandomState(seed);k=0;c=0
    while k<n and c<n*60:
        c+=1;i,j=r.randint(0,N,2);w=where[j,i]
        if r.rand()>w:continue
        R=min(rmax,rmin/(r.rand()*.98+.02)**.55);age=r.rand()**.6 if r.rand()>fresh else .1
        k+=1;cx,cz=x[0,i],z[j,0];q=int(R*2.2/C)+1;ii=np.arange(i-q,i+q+1)%N;jj=np.arange(j-q,j+q+1)%N;ix=np.ix_(jj,ii)
        dx,dz=np.meshgrid(np.arange(-q,q+1)*C,np.arange(-q,q+1)*C);an=np.arctan2(dz,dx);p1,p2=r.rand(2)*6.28
        e=np.hypot(dx,dz)/R/(1+.06*np.sin(2*an+p1)+.04*np.sin(3*an+p2));dp=deep*R*2*(1-.75*age);rim=dp*(.25-.12*age)
        patch=H[ix];mean=(patch*(e<1)).sum()/max(1,(e<1).sum());flat=np.where(e<1,.45*(1-e**4),0)
        b=np.where(e<1,-dp+(dp+rim)*np.clip(e,0,1)**(1.9-.3*age),rim*np.clip((2-e),0,1)**3)
        H[ix]=patch+(mean-patch)*flat+b
    return H
def sun_gap(H,H0,el,part=.72,r0=380,floor=2,az=(-.86,.42),wide=430,tiles=((0,0),)):
    """low suns: nothing toward the sun may stand so high that the land around the lander lies in its shade. Tall hills there are made lower as a whole.
    az: direction of the sun (or of Earth). tiles: how many repeats of the map the light crosses"""
    from scipy.ndimage import maximum_filter
    L_=np.hypot(*az);ux,uz=az[0]/L_,az[1]/L_;t=np.tan(np.radians(el))*part;h0=np.median(H[dist<60]);top=blur(maximum_filter(H,41,mode='wrap'),10)-h0;R_=1
    for ox,oz in tiles:
        X_,Z_=x+ox*P,z+oz*P;al=X_*ux+Z_*uz;ac=np.abs(-X_*uz+Z_*ux);lim=floor+t*np.clip(al-r0,0,None);w=sm(60,320,al)*(1-sm(wide,wide*2.3,ac))
        r=np.clip(lim/np.maximum(top,.1),.02,1);R_=np.minimum(R_,1+(np.where(top<lim,1,r)-1)*w)
    R_=blur(R_,14);lo=blur(H,9);base=h0-6;return H+np.where(lo>base,(lo-base)*(R_-1),0)*(1 if part>.6 else .95)
def grow(up,amp,seed,out,steps=240,K=25.,rest=32,creep=.08,layers=0,m=.45,start=.1,rise=.012,oct=6,gain=.6,per=8,Ac=1e3):
    """mountains as nature makes them: the land rises, rivers cut into it, slopes slide. Worked out at 8 m, then made finer.
    up: where it rises (0 to 1). out: where the water leaves. Returns 0 to amp"""
    n=N//2;u=up[::2,::2].astype(f32);o=out[::2,::2];u=u*(1-o);u=u*(.85+.4*fbm(2.5,seed,2)[::2,::2])
    h=np.ascontiguousarray(up[::2,::2]*amp*start*(1+.7*fbm(per,seed+1,oct,gain)[::2,::2]),f32);hard=np.exp(fbm(6,seed+2,3)[::2,::2]*.5)
    rt=np.full((n,n),np.tan(np.radians(rest)),f32);mb=np.ones((n,n),f32)
    for i in range(steps):
        h=np.ascontiguousarray(h+u*amp*rise*(1 if i<steps*.85 else .3),f32);k=K*hard
        if layers:k=k*(.45+1.1*sm(.35,.65,.5+.5*np.sin((h+fbm(4,seed+3,2)[::2,::2]*14)/layers*2*np.pi)))
        rivers(h,o,np.ascontiguousarray(k,f32),.011,m,8.,.3,Ac);L.slide(pf(h),n,pf(rt),pf(mb),fl(8.),4);h=np.ascontiguousarray(h+(blur(h,.8)-h)*creep,f32)
    j,i=np.mgrid[0:N,0:N]/2;h=map_coordinates(blur(h,.6),[j,i],order=3,mode='grid-wrap');return h*min(1.25,amp/np.percentile(h,99.6))
# ---- time passes
def wet(H,m,seed,lake,K=1.,steps=14,dt=.02,rest=34,out_r=620,drop=1.5e6,m_exp=.45,creep=.35,soft=None,plain=.12,cap=2.2,ero=.25,out=None):
    """m: 1 on hills, 0 on the plain. Rivers, then droplets, then slides"""
    h=np.ascontiguousarray(H,f32).copy();k=K*(plain*.15+(1-plain*.15)*m)
    if soft is not None:k=k*soft
    k=full(k);o=(h<lake+.3)|((dist<out_r)&(m<.05)) if out is None else out
    if not o.any():o=h<np.percentile(h,2)
    for s in range(steps):
        ar=rivers(h,o,k,dt,m_exp,Ac=900.);slide(h,rest,m*.9+.1,6)
        h=np.ascontiguousarray(h+(blur(h,1)-h)*creep*m,f32)
    where=np.clip(m*.95+.05*plain,0,1);kd=np.clip(m+.1*plain,0,1)*np.clip(.55+1.1*fbm(12,seed+8,4),.06,1.4);drops(h,drop*.45,where,kd,cap=cap*1.3,ero=ero,R=5,life=200,seed=seed);drops(h,drop*.55,where,kd,cap=cap,ero=ero,R=2,seed=seed+1)
    slide(h,rest,m,40);return h,ar
def sun_low(H,az=(-.86,.42)):
    """Shackleton: the last rises between the landing place and the skimming sun, worn down to let its light in"""
    L_=np.hypot(*az);ux,uz=az[0]/L_,az[1]/L_;al=x*ux+z*uz;ac=np.abs(-x*uz+z*ux);h0=np.median(H[dist<45]);w=sm(10,60,al)*(1-sm(80,260,ac))*(1-sm(900,1500,al))
    lim=h0-1.5-.012*np.clip(al-40,0,500);o=H-lim;soft=np.where(o>0,o*.12,o);return H+(soft-o)*w
def dry(H,m,seed,rest=31,creep=2.0,grains=1.1e6,chutes=1.,rounds=3):
    """no water: rubble slides to its angle of rest, grains run down in chutes, impacts smooth the crests"""
    h=np.ascontiguousarray(H,f32).copy();m=np.ascontiguousarray(m,f32)
    for r in range(rounds):
        slide(h,rest+3,m,80);gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*C);gz=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*C);s=np.hypot(gx,gz)
        where=m*sm(.22,.5,s)+.0005
        drops(h,grains/rounds,where,m,inertia=.82,cap=1.6*chutes,ero=.10,dep=.10,life=110,R=2,minT=.36,dry=1,seed=seed+r)
        # creep is fastest on sharp crests and small steps
        h=np.ascontiguousarray(h+(blur(h,creep*(.8+.3*r))-h)*.55*m,f32)
    slide(h,rest,m,200);return h

def round_field(per,seed,wm=0):
    """rounded massifs: broad and heavy, worn by impacts, with some softened crests"""
    b=sm(-.75,1.15,fbm(per,seed+17,4,.36,*warp(3,seed+31,120)))*1.15;a=np.clip(1-np.abs(fbm(per*1.7,seed,3,.4))*1.5,0,1)**1.5;return b*(.86+.22*a)

def build(id,H0,A,inf):
    w,s=id.split(':');s=int(s);lake=inf['lake'] if inf['lake']>-9e3 else -1e5;H=H0.astype(f32).copy();S=1000+int.from_bytes(id.encode(),'little')%9973
    near=sm(200,430,dist);on=lambda H,a=10:np.clip((H-H0)/a,0,1)*near
    if w=='moon':
        if s==0: # the rim itself is high ground: that is why the Sun reaches it
            m=ring(700,1700,S,300);H=H*(1-.55*(1-sm(300,1000,dist)));H=H+m*(20+205*round_field(3,S));H=photo_ridge(H,66,S,1.2)
            H=H+64*(1-sm(120,1200,dist));H=craters(H,np.clip(m*1.2,.02,1),46,28,190,S);H=sun_gap(H,H0,1.5,.5,200,-3,wide=300,tiles=((0,0),(-1,0),(-1,1),(-2,1)));H=sun_gap(H,H0,4,.66,250,0,(.1,-1),90,((0,0),(0,-1)))
            M=np.clip(m+.35,0,1)
        elif s==1:
            m=ring(1150,1900,S,250,.7);H=H+m*(8+75*round_field(3,S));H=photo_ridge(H,46,S,1.3);M=np.clip(m+.3,0,1)
        else:
            m=ring(1300,2000,S,250,.8);H=H+m*30*round_field(3,S)
            for i,(d,a,r,t) in enumerate([(760,-.5,360,58),(1000,1.35,470,80),(1150,-1.9,430,66),(1420,.22,560,125),(1560,2.8,560,95),(1750,-.75,480,90)]):H=dome(H,d,a,r,t,S+i*13,.35)
            H=photo_ridge(H,54,S,1.2);H=craters(H,.02+.4*(H-H0>8),30,16,70,S);M=np.clip((H-H0)/12+.25,0,1)
        h=dry(H,M,S,31,1.5);return sun_low(h) if s==0 else h
    if w=='mars':
        if s==1:
            m=ring(1250,1950,S,260,.8);H=H+grow(m,85,S,m<.03,200,creep=.3);H=photo_ridge(H,40,S,1.4);h,_=wet(H,on(H),S,lake,steps=2,rest=30,creep=.5,drop=.5e6);return h
        m=ring(950 if s==0 else 1050,1650,S,300);up=m;o=m<.03
        if s==1:pass
        if s==0: # the valley that fed the delta comes through the crater wall from the north-west
            t=np.linspace(0,1,130);px=-430-t*760+130*np.sin(t*5.2);pz=-1080-t*900+90*np.sin(t*7+1);dv=np.full((N,N),1e9)
            for a,b in zip(px,pz):dv=np.minimum(dv,np.hypot(*rel(a,b)))
            dv=dv+fbm(12,S+3,3)*30;up=m*sm(20,260,dv);o=o|(dv<34)
        else:    # the foot of Mount Sharp
            d=np.hypot(x+250,(z+1750+P/2)%P-P/2)/1000+fbm(3,S+4,4)*.2;up=m*.62+1.1*sm(1.0,.1,d)*sm(500,900,dist);o=(m<.03)&(d>1)
        H=H+grow(up,250 if s==0 else 400,S,o);H=photo_ridge(H,60,S,1.0);h,_=wet(H,on(H,14),S,lake,steps=9,dt=.03,rest=39,creep=.1);return h
    if w=='titan':
        lk=blur((H0<lake+.2).astype(f32),2)>.2
        if s==0:m=ring(600,1300,S,260,.3);H=H+grow(m,135,S,(m<.03)|lk)
        if s==1:m=sm(760,1250,dist+fbm(3,S,3)*150)*(1-.4*sm(1500,2200,dist));H=H+grow(m,125,S,m<.03)
        if s==2:m=ring(1150,1700,S,200)*sm(.12,.5,fbm(2.2,S+4,2));H=H+grow(m,140,S,m<.03) # bright islands of old highland between the dunes
        H=photo_ridge(H,46,S,1.0);h,_=wet(H,on(H),S,lake,steps=6,dt=.025,rest=34,creep=.14,out=lk|(dist<330) if s==0 else None);return h
    if w=='trap':
        lk=blur((H0<lake+.2).astype(f32),2)>.2;r0,r1,a=[(640,1500,140),(740,1550,235),(800,1650,175)][s];m=ring(r0,r1,S,280,.3 if s==0 else .1)
        H=H+grow(m,a,S,(m<.03)|lk,creep=.14);H=photo_ridge(H,58,S,1.0)
        if s==2:H=sun_gap(H,H0,inf['sunEl'])
        h,_=wet(H,on(H),S,lake,steps=6,dt=.02,rest=34,creep=.25,out=lk|(dist<330) if s==0 else None);return h
    if w in('prox','lhs'):
        r0,r1,a,gap={'prox0':(900,1800,150,.3),'prox1':(700,1550,215,0),'prox2':(850,1750,180,.2),'lhs0':(900,1800,150,.2),'lhs1':(1250,2000,60,.6),'lhs2':(950,1800,80,.4)}[w+str(s)]
        m=ring(r0,r1,S,300,gap);H=H+m*(10+a*round_field(3,S));H=photo_ridge(H,58,S,1.2)
        if w=='lhs' and s==2:
            for i,(d,b,r,t) in enumerate([(1550,.2,700,190),(1750,-1.0,520,110),(1500,2.0,480,90)]):
                H=dome(H,d,b,r,t,S+i*7,.25,1.6,.06);dx,dz=rel(*place(d,b));e=np.hypot(dx,dz)/r;H=H-t*.4*(1-sm(.05,.16,e+fbm(20,S,2)*.02))
        H=craters(H,np.clip(m*1.1,.01,1),40 if w=='prox' else 55,26,170,S);H=sun_gap(H,H0,inf['sunEl'])
        return dry(H,np.clip((H-H0)/14+m*.5,0,1)*near+.12*near,S,32,1.3)
    if w=='venus':
        if s==0:
            H=dome(H,1650,-.35,700,95,S,.2,1.6,.05);H=dome(H,1800,1.6,620,70,S+9,.2,1.6,.05);H=photo_ridge(H,46,S,1.3)
        elif s==1: # the long flank of Maat Mons, with thick flows and landslide scars
            dx,dz=rel(*place(2050,.12));dz=np.where(dz>P/2-60,dz-P,dz);e=np.hypot(dx,dz)/1500+fbm(3,S,4)*.10;H=H+360*np.clip(1-e,0,1)**1.25
            q=np.arctan2(dx,dz)*5+fbm(4,S+3,4)*2.6;H=H+15*np.clip(1-e,0,1)**.5*sm(-.1,.5,np.sin(q*2.))*sm(0,.12,1-e)
            for i,(d,b,r) in enumerate([(1250,.35,230),(1350,-.25,260),(1500,-.02,200)]):
                ux,uz=rel(*place(d,b));q=np.hypot(ux,uz*1.1)/r+fbm(14,S+i,4)*.16;H=H-44*(1-sm(.55,1.,q))*sm(-1,.4,-uz/r+.2)
            H=photo_ridge(H,46,S,1.2)
        else:      # tessera: crossing ridges and troughs
            m=ring(600,1500,S,260);wx,wz=warp(3,S,150);U=2*np.pi*(8*(x+wx)+4*(z+wz))/P/2;V=2*np.pi*(-4*(x+wx)+8*(z+wz))/P/2
            H=H+m*(20+100*(1-np.abs(np.sin(U)))**1.2*np.clip(.6+fbm(4,S+2,3),0,1.4)+45*(1-np.abs(np.sin(V)))+60*np.clip(fbm(3,S+5,4)+.2,0,1));H=photo_ridge(H,46,S,1.1)
        return dry(H,on(H,12),S,33,1.2,.5e6,.8)
    # Europa: ridges are piles of broken ice at their angle of rest; between them low domes and pits
    H=H+near*sm(500,1000,dist)*(24*fbm(5,S,3)+30*ring(1200,2000,S,300,.7)*round_field(4,S));H=photo_ridge(H,62,S,1.0)
    M=np.clip(np.hypot(*np.gradient(blur(H0,1.2),C))*2.2,0,1)*near+np.clip((H-H0-14)/14,0,1)*near;return dry(H,np.clip(M,0,1),S,32,1.0,.5e6,.7,2)

def keep(id,H0,h,lake,A):
    """the places people use stay as they were; the change fades in around them"""
    D=h-H0;flat=np.median(D[dist<40])
    a=sm(25,80,dist) if id=='moon:0' else sm(150,420,dist);dx,dz=rel(-84,-76);b=sm(*((62,120) if id=='moon:0' else (112,330)),np.hypot(dx,dz));k=a*b
    D=D-flat*0 if abs(flat)<.5 else D # a raised landing place keeps its raise
    D=flat+(D-flat)*k
    if lake>-9e3:
        lx,lz=place(640,.25);q=np.hypot(*rel(lx,lz));inl=(1-sm(430,640,q));D=D*(1-inl);hh=H0+D
        low=(hh<lake+2)&(H0>lake+2)&((q<900)|(dist<700));hh=np.where(low,lake+2-(lake+2-hh)*.0,hh);D=hh-H0
    return D

# ---- packing: CDF 9/7 wavelets, a round step for each size of detail, then an adaptive range coder that looks at the neighbours
AL,BE,GA,DE,ZK=-1.586134342,-.05298011854,.8829110762,.4435068522,1.149604398
def lift(a,inv=False):
    """one level along the last axis, meets itself at the edges"""
    if not inv:
        e,o=a[...,::2].copy(),a[...,1::2].copy();o+=AL*(e+np.roll(e,-1,-1));e+=BE*(o+np.roll(o,1,-1));o+=GA*(e+np.roll(e,-1,-1));e+=DE*(o+np.roll(o,1,-1));return np.concatenate([e/ZK,o*ZK],-1)
    n=a.shape[-1]//2;e,o=a[...,:n]*ZK,a[...,n:]/ZK;e=e-DE*(o+np.roll(o,1,-1));o=o-GA*(e+np.roll(e,-1,-1));e=e-BE*(o+np.roll(o,1,-1));o=o-AL*(e+np.roll(e,-1,-1));r=np.empty_like(a);r[...,::2]=e;r[...,1::2]=o;return r
LV=6
def steps(q):return [q*x for x in(1.0,1.0,1.3,1.8,2.4,3.)] # finest first
def fwd(a):
    a=a.astype(np.float64).copy();n=N
    for l in range(LV):b=lift(a[:n,:n]);b=lift(b.T).T;a[:n,:n]=b;n//=2
    return a
def inv(a):
    a=a.copy()
    for l in range(LV-1,-1,-1):n=N>>l;b=lift(a[:n,:n].T,True).T;a[:n,:n]=lift(b,True)
    return a
class Enc:
    def __init__(s):s.lo=0;s.r=0xffffffff;s.o=bytearray();s.c=0;s.k=1
    def shift(s):
        if s.lo<0xff000000 or s.lo>0xffffffff:
            c=s.c
            while s.k:s.o.append((c+(s.lo>>32))&255);c=255;s.k-=1
            s.c=(s.lo>>24)&255
        s.k+=1;s.lo=(s.lo<<8)&0xffffffff
    def bit(s,P,i,b):
        p=P[i];q=(s.r>>12)*p
        if b:s.lo+=q;s.r-=q;P[i]=p-(p>>5)
        else:s.r=q;P[i]=p+((4096-p)>>5)
        while s.r<1<<24:s.r=(s.r<<8)&0xffffffff;s.shift()
    def end(s):
        for _ in range(5):s.shift()
        return bytes(s.o[1:])
def quant(D,q):
    a=fwd(D);st=steps(q);Q=np.zeros((N,N),np.int32);n=N>>LV;Q[:n,:n]=np.round(a[:n,:n]/st[-1])
    for l in range(LV):
        n=N>>(l+1);t=st[l]
        for y0,x0 in((0,n),(n,0),(n,n)):b=a[y0:y0+n,x0:x0+n]/t;Q[y0:y0+n,x0:x0+n]=np.sign(b)*np.floor(np.abs(b)+.38)
    return Q
def dequant(Q,q):
    a=Q.astype(np.float64);st=steps(q);n=N>>LV;a[:n,:n]*=st[-1]
    for l in range(LV):
        n=N>>(l+1)
        for y0,x0 in((0,n),(n,0),(n,n)):a[y0:y0+n,x0:x0+n]*=st[l]
    return a
def pack(Q):
    """tiles of 16 x 16 say first whether anything is in them; then each number: is it 0, its size, its sign"""
    e=Enc();V=np.abs(Q).tolist();R=Q.tolist();P=[2048]*4096;bit=e.bit
    def num(v,c):# v>0 already known; unary to 14, then Elias gamma
        k=1
        while k<15:
            b=v>k;bit(P,256+c*16+k,1 if b else 0)
            if not b:return
            k+=1
        v-=14;n=v.bit_length()
        for i in range(n-1):bit(P,1024+i,1)
        bit(P,1024+n-1,0)
        for i in range(n-2,-1,-1):bit(P,1100,(v>>i)&1)
    bands=[(0,0,N>>LV,LV)]
    for l in range(LV-1,-1,-1):n=N>>(l+1);bands+=[(0,n,n,l),(n,0,n,l),(n,n,n,l)]
    for y0,x0,n,l in bands:
        T=min(16,n)
        for ty in range(0,n,T):
            for tx in range(0,n,T):
                full_=any(V[y0+j][x0+tx+i] for j in range(ty,ty+T) for i in range(T))
                bit(P,l*2+16,1 if full_ else 0)
                if not full_:continue
                for j in range(ty,ty+T):
                    A_=V[y0+j];U_=V[y0+j-1] if j else None
                    for i in range(tx,tx+T):
                        a=A_[x0+i-1] if i else 0;b=U_[x0+i] if U_ else 0;c=(U_[x0+i+1] if i<n-1 and (j==ty or i<tx+T-1) else 0) if U_ else 0;d=(U_[x0+i-1] if i else 0) if U_ else 0
                        if l<LV:pr=V[(y0>>1)+(j>>1)][(x0>>1)+(i>>1)] if l<LV-1 else 0
                        else:pr=0
                        s=2*a+2*b+c+d;k=(0 if s==0 else 1 if s==1 else 2 if s==2 else 3 if s<5 else 4 if s<8 else 5 if s<14 else 6 if s<30 else 7)*3+min(2,pr)
                        v=A_[x0+i];z_=64+k+(24 if l==0 else 48 if l==1 else 72);bit(P,z_,1 if v else 0)
                        if v:num(v,k);bit(P,1101,1 if R[y0+j][x0+i]<0 else 0);P[1101]=2048
    return e.end()

if __name__=='__main__':
    work=sys.argv[1];want=[a for a in sys.argv[2:] if ':' in a];os.makedirs(work+'/out',exist_ok=True);L=lib(work)
    if 'pack' not in sys.argv:
        subprocess.check_call(['node',os.path.join(HERE,'land_base.cjs'),work]+want)
        for id,inf in json.load(open(work+'/base.json')).items():
            t=time.time();f=f"{work}/{id.replace(':','_')}";H0=np.fromfile(f+'.h',f32).reshape(N,N);A=np.fromfile(f+'.a',np.uint8).reshape(N,N,4)
            h=build(id,H0,A,inf);D=keep(id,H0,h,inf['lake'],A);D.astype(f32).tofile(f+'.d');h=H0+D;h.astype(f32).tofile(f"{work}/out/{id.replace(':','_')}.h")
            g=np.hypot((np.roll(h,-1,1)-np.roll(h,1,1))/8,(np.roll(h,-1,0)-np.roll(h,1,0))/8);print(id,inf['n'],f'{time.time()-t:.0f} s  D {D.min():.0f}..{D.max():.0f}  slope99 {np.degrees(np.arctan(np.percentile(g,99))):.0f}',flush=True)
    else: # erode.py WORK pack [mars:0 ...]: every .d file in WORK goes into data/data_land.js
        out={};import glob
        for f in sorted(glob.glob(work+'/*_?.d')):
            id=os.path.basename(f)[:-2];D=np.fromfile(f,f32).reshape(N,N);w=id.split('_')[0];q={'europa':1.1,'moon':.9}.get(w,.9);Q=quant(D,q);b=pack(Q);E=inv(dequant(Q,q))-D
            out[id]=[q,base64.b64encode(b).decode()];print(id,len(b),'bytes  error',f'{E.std():.2f} m, worst {np.abs(E).max():.1f}, at the landing place {np.abs(E[dist<60]).max():.2f}',flush=True)
        js='// Far hills and erosion of every site, made by tools/art/erode.py: how the real height differs from the land in src/20_land.js\nconst LANDX='+json.dumps(out,separators=(',',':'))+';\n'
        open(os.path.join(HERE,'../../data/data_land.js'),'w').write(js);print(len(js)//1024,'KB')
