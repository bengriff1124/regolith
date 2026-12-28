"""Hair, beards, glasses and flight overalls for the eight people in faces.py."""
import bpy, math, numpy as np
import groom
from groom import *
rg=groom.rg
def fuzz(h,light):
    """the fine down on every face: seen only against the light"""
    w=(h.hh<.55)*~((np.abs(h.co[:,0])<.5)&(h.co[:,2]<h.ez-.4)&(h.co[:,2]>h.ez-1.05))*(h.co[:,2]>h.ez-1.5)*(1-smooth(.02,.1,h.at['lips']))*(np.hypot((np.abs(h.co[:,0])-h.ex)/.30,(h.co[:,2]-h.ez)/.17)>1)
    r,n=h.roots(9000 if light else 5000,w);strands('fuzz',grow(h,r,n,.016 if light else .012,np.stack([r[:,0]*.3,0*r[:,1],-.8+0*r[:,2]],1),K=4,lift=.6,gap=.002,frizz=.003),hair_mat('fuzz','#e8d3b8' if light else '#2a1a12',.5,.5,.2),.0006,.0002)
def fine_brows(h,mat,thick=1,arch=1,n=420,low=0,L0=.085):
    for s in(1,-1):
        t=rg.beta(1.25,1.0,n);x=h.ex*(.40+1.28*t);z=h.ez+.185-low+.045*arch*np.sin(np.clip(t*1.12,0,1)*math.pi*.82)-.055*np.clip(t-.6,0,1)/.4+rg.normal(0,1,n)*.024*thick*(1.1-t*.8)
        p,N=h.front(x*s,z);d=nrm(np.stack([s*(.45+t),0*t-.08,.32*(1-t)**1.5-.20*t],1)+rg.normal(0,.13,(n,3))+N*.14);L=(L0*(1-t*.35))[:,None]*rg.uniform(.6,1.1,(n,1));T=np.linspace(0,1,5)[None,:,None]
        P=(p-N*.003)[:,None]+d[:,None]*L[:,None]*T+N[:,None]*.008*T;P[:,:,2]-=T[:,:,0]**2*.01;strands('brow',P,mat,.0021,.0004)
def fine_lashes(H,h,mat,L=1):
    for g,s in(('helper-l-eyelashes-2',1),('helper-r-eyelashes-2',-1),('helper-l-eyelashes-1',1),('helper-r-eyelashes-1',-1)):
        up=g[-1]=='2';c=h.eye*np.array([s,1,1]);P=[]
        for q,_ in H['F'][g]:
            p=H['bv'][q];d=np.linalg.norm(p-c,axis=1);i=np.argsort(d);A,B=p[i[:2]],p[i[2:]].mean(0);a=A.mean(0)
            for _ in range(5 if up else 3):
                o=(A[1]-A[0])*rg.uniform(-.5,.5)+rg.normal(0,.002,3);e=(B-a)*(.42 if up else .2)*L*rg.uniform(.7,1.1)+rg.normal(0,.006,3);T=np.linspace(0,1,6)[:,None];P.append(a+o+e*T+np.array([0,0,.03*L if up else -.004])*T**2)
        strands('lash',np.array(P),mat,.0019 if up else .0012,.0004)
def zone(h): return np.clip((h.co[:,2]-h.ez)/(h.top-h.ez),0,1)
def tops(h,r): return np.clip((r[:,2]-h.ez)/(h.top-h.ez),0,1),np.clip(-(r[:,1]-h.cy)/.9,-1,1)
O=lambda r:0*r[:,0]
def mid(h,r): return smooth(.42,.85,(r[:,2]-h.ez)/(h.top-h.ez))*(1-.4*np.clip(np.abs(r[:,0])/h.w,0,1))
def short_sides(h,col,L=.09,n=26000,front=.62,**k):
    wt=scalp(h,front,.54,-.16,-.62)*(h.hh<.68);r,m=h.roots(n,wt);strands('sides',grow(h,r,m,L,np.stack([O(r),.55+O(r),-.75+O(r)],1),K=6,lift=.35,gap=.006,frizz=.008,clump=.2,nclump=1600),hair_mat('hs',col,.32,.5,.35),.0030,.0008)
def coils(h,col,L=.2,n=52000,front=.62,side=-.14,rad=.022,turns=3.2,shape=None):
    """tight natural coils, each strand its own small spring"""
    wt=scalp(h,front,.60,side,-.64,.10);r,m=h.roots(n,wt);ed=smooth(.3,1.,wt)[h.kd.query(r)[1]];ed=.35+.65*ed*smooth(0,.35,np.clip((r[:,2]-h.ez)/(h.top-h.ez)+.25,0,1));K=20;top,fr=tops(h,r);l=(L*(.55+.6*top) if shape is None else shape(top,fr))*ed*rg.uniform(.75,1.12,len(r));d=nrm(m+rg.normal(0,.30,m.shape));a=nrm(np.cross(d,rg.normal(0,1,d.shape)));b=np.cross(d,a);t=np.linspace(0,1,K);w=t[None]*turns*6.283+rg.random((len(r),1))*6.283;R=rad*np.minimum(1,t*4)
    c=rg.choice(len(r),6000,replace=False);_,i=cKDTree(r[c]).query(r);d=nrm(d*.8+d[c[i]]*.45);P=r[:,None]+d[:,None]*(l[:,None]*t)[...,None]+a[:,None]*(np.cos(w)*R)[...,None]+b[:,None]*(np.sin(w)*R)[...,None];strands('coils',P,hair_mat('h',col,.36,.5,.3),.0032,.0016)
def beard(h,col,L,n=30000,low=1.22,mus=.12,cheek=.55,thin=0):
    x=np.abs(h.co[:,0]);edge=h.ez-cheek-np.where(x<.38,.10,0)+np.clip(x-.42,0,1)*1.25;b=smooth(-.05,.12,edge-h.co[:,2])*(h.co[:,2]>h.ez-low)*(h.az<100)*(1-smooth(.02,.12,h.at['lips']))*(h.co[:,1]<h.cy+.14)*(x<h.w*.99)
    r,m=h.roots(n,b);up=(r[:,2]>h.ez-.80)&(np.abs(r[:,0])<.36);dn=np.clip((h.ez-.5-r[:,2])/.7,0,1);strands('beard',grow(h,r,m,np.where(up,mus,L*(.45+.75*dn))*rg.uniform(.6,1.1,len(r)),np.stack([r[:,0]*.4+np.where(up,np.sign(r[:,0])*.8,0),-.2+O(r),-.9+O(r)],1),K=8,grav=.15,lift=.5,gap=.006+.02*dn*(L>.1),clump=.3*(L>.1),nclump=1300,frizz=.010,wave=.8*(L>.1),curl=.015),hair_mat('b',col,.34,.5,.4),.0030 if not thin else .0015,.0009)
def overalls(H,G,h):
    """a flight suit: heavy woven cloth, a turned collar, a zip, and the round agency patch"""
    p=H['p'];cl=cloth_mat(G,'suit',p['suit'],70,.82,k=.30);shirt(G,H,h,cloth_mat(G,'tee',p.get('tee','#2b2f33'),110,k=.15),.045,(.40,.06),'crew');o=shirt(G,H,h,cl,.10,(.80,.08),'fold',cl,vneck=.34)
    R,Q=H['ring'],H['ringo'];y=lambda x,z:h.front(np.array([x]),np.array([z]))[0][0][1]
    for dx in(-.018,.018): tube('zip',[(dx,y(0,z)-.215,z) for z in np.linspace(h.ez-2.35,h.ez-3.2,6)],.012,G['principled']('zip','#b9bcbf',.3,Metallic=1))
def bobbed(h,col,n=46000,part=-.18,low=.95,wave=.25,curl=.02,front=.62,vol=.09,temple=.5):
    wt=scalp(h,front,temple,-.05,-.72);r,m=h.roots(n,wt);top,fr=tops(h,r);s=np.where(r[:,0]>part,1.,-1.);rs=rg.random(len(r));cb=np.stack([s*(.55+.35*top),.55*np.clip(fr+.3,0,1),-.35+.1*top],1);L=((r[:,2]-(h.ez-low))*1.03+.36*top)*rg.uniform(.93,1.03,len(r))
    def end(p,t): face=(p[:,1]<h.cy-.12)&(p[:,2]<h.ez+.70)&(np.abs(p[:,0])<h.w*.93);return np.stack([np.where(face,np.sign(p[:,0]-part)*.9,0)-np.sign(p[:,0])*3.2*np.clip(np.abs(p[:,0])-h.w*1.0-.05*rs,0,.4)*(p[:,2]<h.ez+.55),np.where(p[:,1]<h.cy-.22,.6,0),0*p[:,0]],1)
    strands('hair',grow(h,r,m,np.clip(L,.25,4),cb,K=22,grav=.62,lift=.10,gap=.012+vol*top*rs+rs*.05,clump=.55,nclump=900,wave=wave,curl=curl,frizz=.005,end=end),hair_mat('h',col,.24,.4,.35,.05),.0032,.0012)
def tied_back(h,col,n=42000,tie=None,front=.62,gray=None):
    wt=scalp(h,front,.52,-.1,-.72);r,m=h.roots(n,wt);top,_=tops(h,r);tie=np.array([0,h.cy+1.0,h.ez+.35]) if tie is None else tie;d=np.linalg.norm(r-tie,axis=1);P=grow(h,r,m,d*1.13,nrm(tie-r)+m*.3,K=16,grav=0,lift=.15,gap=.02+.045*top+rg.random(len(r))*.03,clump=.35,nclump=900,frizz=.005,end=lambda p,t:nrm(tie-p)*(.25+1.6*t));t=np.linspace(0,1,16)[None,:,None];P=P+(tie+rg.normal(0,.05,(len(r),1,3))-P[:,-1:])*smooth(.45,1,t)
    k=rg.random(len(r))<(.4 if gray else 0);M=hair_mat('h',col,.27,.45,.3);strands('hair',P[~k],M,.0032,.002)
    if gray: strands('gray',P[k],hair_mat('g',gray,.27,.45,.3),.0032,.002)
    q,u=16000,20;c=tie+np.array([0,.10,0]);a=rg.random(q)*6.283;b=rg.random(q)*3.;v=np.linspace(0,1,u);R=.27;an=a[:,None]+v[None]*2.8;z=np.cos(b)[:,None]*R*.7;rr=np.sin(b)[:,None]*R;strands('bun',np.stack([c[0]+np.cos(an)*rr,c[1]+z+0*an,c[2]+np.sin(an)*rr],2)+np.cumsum(rg.normal(0,.003,(q,u,3)),1),M,.0032,.002)
    f=(h.az<80)*(h.hh<.8);r,m=h.roots(110,wt*f);strands('loose',grow(h,r,m,rg.uniform(.2,.6,110),np.stack([np.sign(r[:,0])*.7,.25+O(r),-.4+O(r)],1),K=12,grav=.4,lift=.2,gap=.03,wave=.6,curl=.04),M,.0026,.0006)
def dress(H,G):
    h=Head(H);bpy.context.scene.cycles_curves.shape='RIBBONS';w=H['who'];fuzz(h,'light' in H['p']['skin']);globals()['look_'+w](H,G,h);overalls(H,G,h)
def visor(H,G):
    """the same people as they look inside a helmet: brows, lashes, beard, and the cloth cap with two microphones"""
    h=Head(H);bpy.context.scene.cycles_curves.shape='RIBBONS';w=H['who'];pr=G['principled']
    b,l,t={'wren':('#0f0b09','#070505',1.05),'soren':('#94703f','#5c4228',1.2),'rafi':('#17100d','#0c0807',1.25),'mei':('#17110f','#090606',.85),'greta':('#a2978a','#6b5a4c',.85)}[w];fine_brows(h,B_(b),t,.9,430);fine_lashes(H,h,B_(l),.85)
    if w=='soren': beard(h,'#97703f',.08,34000,mus=.07)
    if w=='rafi': beard(h,'#15100e',.011,14000,mus=.012,thin=1)
    # the cap: the skin of the head outside the face, pushed out
    line=np.interp(h.az,[0,25,42,56,68,180],[.44,.40,.22,-.25,-3,-3]);line=np.where(h.co[:,2]<h.ez-1.02,9,line);inn=(h.hh>line);t=h.tri[inn[h.tri].all(1)];u=np.unique(t);ix=np.full(len(h.co),-1);ix[u]=np.arange(len(u))
    o=G['mesh']('cap',h.co[u]+h.no[u]*.05,ix[t].tolist(),cloth_mat(G,'cap','#e6e2d8',80,k=.3));o.data.materials.append(cloth_mat(G,'side','#40352c',80,k=.3));o.data.polygons.foreach_set('material_index',(np.abs(h.co[t].mean(1)[:,0])>.50).astype(np.int32))
    for n,kw in(('SMOOTH',dict(factor=.5,iterations=60)),('DISPLACE',dict(strength=.07,mid_level=0)),('SOLIDIFY',dict(thickness=.05))):
        m=o.modifiers.new(n,n)
        for k,v in kw.items(): setattr(m,k,v)
    for s in(1,-1):
        c=h.front(np.array([.26*s]),np.array([h.ez-.70]))[0][0]+np.array([0,-.10,0]);tube('mic',[(s*h.w*1.02,h.cy-.35,h.ez-.42),(s*h.w*.92,h.cy-.75,h.ez-.62),c+[s*.14,.05,.02],c],.022,pr('mic','#17191b',.5));bpy.ops.mesh.primitive_uv_sphere_add(radius=.055,location=tuple(c));o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(pr('foam','#101112',.95))
    shirt(G,H,h,cloth_mat(G,'tee','#c9ccca',100,k=.2),.06,(.36,.05),'crew')
B_=lambda c:hair_mat('br',c,.4,.5,.35)
def look_odessa(H,G,h): coils(h,'#a5a09a',.21,56000,rad=.02,front=.66);fine_brows(h,B_('#4a4340'),.9,1,300);fine_lashes(H,h,B_('#0d0907'),.75);frames(G,H,h,'#7a2f16',.25,.017,(1.12,1,.84))
def look_wren(H,G,h): coils(h,'#14100e',.5,76000,rad=.026,turns=5,front=.60,shape=lambda t,f:.20+.36*t);fine_brows(h,B_('#0f0b09'),1.05,1.1,430);fine_lashes(H,h,B_('#070505'),1.05)
def look_soren(H,G,h):
    short_sides(h,'#b58d58',.13);wt=scalp(h,.64,.58,-.1,-.6)*smooth(.42,.6,h.hh);r,m=h.roots(30000,wt);strands('top',grow(h,r,m,.10+.34*mid(h,r),np.stack([.25+O(r),1.0+O(r),.05+O(r)],1),K=14,grav=.22,lift=.30,gap=.02+rg.random(len(r))*.09*mid(h,r),clump=.4,nclump=900,wave=.5,curl=.025,frizz=.008),hair_mat('h','#c49b62',.28,.45,.35),.0032,.0010);beard(h,'#97703f',.10,34000,mus=.08);fine_brows(h,B_('#94703f'),1.2,.7,420);fine_lashes(H,h,B_('#5c4228'),.6)
def look_rafi(H,G,h):
    short_sides(h,'#1c1411',.09,32000);wt=scalp(h,.63,.56,-.1,-.6)*smooth(.42,.6,h.hh);r,m=h.roots(34000,wt);strands('top',grow(h,r,m,.10+.38*mid(h,r),np.stack([-.55+O(r),.7+O(r),.10+O(r)],1),K=16,grav=.24,lift=.42,gap=.02+rg.random(len(r))*.12*mid(h,r),clump=.5,nclump=700,wave=1.1,curl=.035,frizz=.009),hair_mat('h','#1e1511',.26,.42,.35),.0032,.0010);beard(h,'#15100e',.011,14000,mus=.012,thin=1);fine_brows(h,B_('#17100d'),1.25,.8,480);fine_lashes(H,h,B_('#0c0807'),.75)
def look_mei(H,G,h): bobbed(h,'#0f0c0c',54000,part=-.16,front=.54,temple=.36,low=.92,wave=.1,curl=.008);fine_brows(h,B_('#17110f'),.85,.75,360);fine_lashes(H,h,B_('#090606'),.8)
def look_ines(H,G,h): bobbed(h,'#6a3219',56000,part=.14,low=1.9,wave=1.5,curl=.07,vol=.12);fine_brows(h,B_('#4a2614'),.9,1.1,380);fine_lashes(H,h,B_('#1a0f0a'),.95)
def look_tobias(H,G,h): coils(h,'#110d0b',.06,60000,rad=.008,turns=2,front=.64,shape=lambda t,f:.035+.05*t);beard(h,'#120d0b',.022,15000,mus=.02,thin=1);fine_brows(h,B_('#0e0a08'),1.15,.75,440);fine_lashes(H,h,B_('#070505'),.7);frames(G,H,h,'#16181a',.245,.018,(1.16,1,.80))
def look_nikhil(H,G,h):
    short_sides(h,'#1d1817',.10,30000);wt=scalp(h,.64,.57,-.1,-.6)*smooth(.42,.6,h.hh);r,m=h.roots(32000,wt);strands('top',grow(h,r,m,.10+.30*mid(h,r),np.stack([.6+O(r),.8+O(r),.05+O(r)],1),K=14,grav=.26,lift=.26,gap=.02+rg.random(len(r))*.07*mid(h,r),clump=.45,nclump=900,wave=.4,curl=.02,frizz=.008),hair_mat('h','#231c1a',.27,.42,.35),.0032,.0010);fine_brows(h,B_('#15100e'),1.2,.8,460);fine_lashes(H,h,B_('#0a0706'),.75)
    # the headset of the one who talks to the crew: a band over the hair, one ear cushion, a thin boom to the mouth
    k=G['principled']('headset','#15181a',.45);s=1 if H['p']['turn']<0 else -1;a=np.linspace(-1.45,1.45,24);R=h.w*1.06;c=h.cy-.05;tube('band',[(np.sin(t)*R,c,h.ez+.02+(h.top-h.ez+.05)*np.cos(t)) for t in a],.035,k)
    for q in(-1,1):
        bpy.ops.mesh.primitive_cylinder_add(radius=.23,depth=.13,location=(q*R,c-.02,h.ez-.10),rotation=(0,math.pi/2,0));o=bpy.context.object;b=o.modifiers.new('b','BEVEL');b.width=.05;b.segments=4;o.data.materials.append(k)
    m0=h.front(np.array([.30*s]),np.array([h.ez-.72]))[0][0]+np.array([0,-.12,0]);tube('boom',[(s*R*1.03,c-.1,h.ez-.18),(s*h.w*1.02,c-.6,h.ez-.52),m0+[s*.22,.08,.03],m0],.016,k);bpy.ops.mesh.primitive_uv_sphere_add(radius=.05,location=tuple(m0));o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(k)
def look_greta(H,G,h): tied_back(h,'#c9c3b9',46000,gray='#8d857b');fine_brows(h,B_('#a2978a'),.85,.9,300);fine_lashes(H,h,B_('#6b5a4c'),.6)
