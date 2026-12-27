"""Hair strands, brows, lashes, beards and clothes for faces.py. Blender space: z up, the face looks along -y, one unit is 10 cm."""
import bpy, math, numpy as np
from scipy.spatial import cKDTree
from mathutils import Vector
from mathutils.bvhtree import BVHTree
rg=np.random.default_rng(11)
nrm=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)

class Head:
    """the subdivided body as plain arrays, with quick nearest-surface lookups"""
    def __init__(s,H):
        dg=bpy.context.evaluated_depsgraph_get();me=H['body'].evaluated_get(dg).to_mesh();n=len(me.vertices)
        co=np.empty(n*3);me.vertices.foreach_get('co',co);no=np.empty(n*3);me.vertices.foreach_get('normal',no);s.co=co.reshape(-1,3);s.no=no.reshape(-1,3)
        me.calc_loop_triangles();t=np.empty(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('vertices',t);s.tri=t.reshape(-1,3)
        s.at={k:np.array([a.value for a in me.attributes[k].data]) for k in ('lips','red','orbit','beard')}
        s.kd=cKDTree(s.co);s.bvh=BVHTree.FromPolygons([tuple(q) for q in s.co],[tuple(int(a) for a in q) for q in s.tri])
        s.eye=H['eye'];s.ez=s.eye[2];s.ex=abs(s.eye[0]);s.top=s.co[:,2].max();h=s.co[(s.co[:,2]>s.ez-.2)&(s.co[:,2]<s.ez+.4)];s.cy=(h[:,1].min()+h[:,1].max())/2;s.cx=0
        s.w=h[abs(h[:,1]-s.cy)<.25][:,0].max()
        s.hh=(s.co[:,2]-s.ez)/(s.top-s.ez);s.az=np.degrees(np.arctan2(np.abs(s.co[:,0]),-(s.co[:,1]-s.cy)))   # height above the eyes 0..1, angle from the front 0..180
    def front(s,x,z):
        """points on the face seen straight from the front"""
        P=[];N=[]
        for a,b in zip(x,z):
            l,n,_,_=s.bvh.ray_cast(Vector((a,-6,b)),Vector((0,1,0)));l=l or Vector((a,-1,b));n=n or Vector((0,-1,0));P.append(l);N.append(n if n.y<0 else -n)
        return np.array(P),np.array(N)
    def roots(s,N,weight):
        """scatter points over the skin; weight is a per-vertex density"""
        a,b,c=(s.co[s.tri[:,i]] for i in range(3));ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)*weight[s.tri].mean(1);t=rg.choice(len(ar),N,p=ar/ar.sum())
        u,v=rg.random(N),rg.random(N);f=u+v>1;u[f],v[f]=1-u[f],1-v[f];w=np.stack([1-u-v,u,v],1)[:,:,None]
        return (s.co[s.tri[t]]*w).sum(1),nrm((s.no[s.tri[t]]*w).sum(1))
    def out(s,p,gap):
        """keep strands outside the skin by gap"""
        _,i=s.kd.query(p);d=((p-s.co[i])*s.no[i]).sum(1);k=np.maximum(gap-d,0);return p+s.no[i]*k[:,None]

def grow(h,root,n,length,comb,K=14,grav=.25,lift=.35,gap=.03,wave=0,curl=0,end=None,clump=0,nclump=400,frizz=.012):
    """march strands from the roots: combed, pulled down, pushed out of the head, then gathered into locks"""
    N=len(root);length=np.broadcast_to(length,(N,)).copy()*(1+rg.normal(0,.05,N));seg=(length/(K-1))[:,None];gap=np.broadcast_to(gap,(N,))
    d=nrm(n*lift+comb);p=root.copy();P=[p];ph=rg.random(N)*6.28
    for k in range(1,K):
        t=k/(K-1);d=nrm(d+np.array([0,0,-1])*grav*(0.4+t))
        if end is not None: d=nrm(d+end(p,t))
        q=h.out(p+d*seg,gap*min(1,k/3));d=nrm(q-p);p=q;P.append(p)
    P=np.stack(P,1);t=np.linspace(0,1,K)[None,:,None]
    if clump:
        c=rg.choice(N,min(nclump,N),replace=False);_,i=cKDTree(root[c]).query(root);P=P+(P[c[i]]-P-(root[c[i]]-root)[:,None]*.25)*(clump*np.clip(t*1.6,0,1)**1.2)
    f=np.cumsum(rg.normal(0,frizz,(N,K,3)),1)*t;P=P+f
    if wave: a=t[:,:,0]*wave*6.28+ph[:,None]*.35;P[:,:,0]+=np.sin(a)*curl*t[:,:,0];P[:,:,1]+=np.cos(a*1.1)*curl*t[:,:,0]
    return P
def hair_mat(name,col,rough=.28,rad=.42,rand=.35,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;n,l=m.node_tree.nodes,m.node_tree.links;n.clear();h=n.new('ShaderNodeBsdfHairPrincipled');h.parametrization='COLOR'
    c=int(col[1:],16);L=[(q/255)**2.2 for q in (c>>16,c>>8&255,c&255)];h.inputs['Color'].default_value=(*L,1);h.inputs['Roughness'].default_value=rough;h.inputs['Radial Roughness'].default_value=rad
    for k,v in (('Random Color',rand),('Random Roughness',.2),('Coat',coat)):
        if k in h.inputs: h.inputs[k].default_value=v
    if rand: # lighter and darker strands
        i=n.new('ShaderNodeHairInfo');r=n.new('ShaderNodeMapRange');r.inputs[3].default_value=1-rand;r.inputs[4].default_value=1+rand;l.new(i.outputs['Random'],r.inputs[0]);x=n.new('ShaderNodeVectorMath');x.operation='SCALE';x.inputs[0].default_value=L;l.new(r.outputs[0],x.inputs['Scale']);l.new(x.outputs[0],h.inputs['Color'])
    o=n.new('ShaderNodeOutputMaterial');l.new(h.outputs[0],o.inputs[0]);return m
def strands(name,P,mat,r0=.0055,r1=.0012):
    N,K,_=P.shape;c=bpy.data.hair_curves.new(name);c.add_curves([K]*N);c.points.foreach_set('position',P.astype(np.float32).ravel())
    r=np.tile(np.linspace(r0,r1,K),N).astype(np.float32);a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT');a.data.foreach_set('value',r);c.materials.append(mat)
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);return o

def scalp(h,front=.6,temple=.5,side=-.12,nape=-.75,fade=.05):
    """density over the scalp with a natural hairline; ears are left out"""
    a=np.array([0,38,62,80,98,112,180]);lo=np.array([front,front+.02,temple,side,.18,nape*.6,nape]);line=np.interp(h.az,a,lo)
    ear=(np.abs(h.co[:,0])>h.w*.99)&(h.hh<.3)&(h.hh>-.5)&(np.abs(h.az-95)<22)
    return smooth(line-fade,line+fade,h.hh)*(~ear)*(h.co[:,2]>h.ez-.95)
def brows(h,mat,thick=1,angle=0,arch=1,dens=230,inner=.3,outer=1.95):
    for s in (1,-1):
        t=rg.random(dens)**.85;x=h.ex*(inner+(outer-inner)*t);z=h.ez+.215+.075*arch*np.sin(np.clip(t*1.15,0,1)*math.pi*.82)-.085*np.clip(t-.62,0,1)/.38+angle*(1-t)*.08+rg.normal(0,.017*thick*(1.15-t*.75),dens)
        p,n=h.front(x*s,z);d=nrm(np.stack([s*(.35+t),0*t-.1,.75*(1-t)-.28*t],1)+rg.normal(0,.12,(dens,3))+n*.18);L=(.10*(1-t*.3))[:,None]*rg.uniform(.7,1.1,(dens,1))
        T=np.linspace(0,1,5)[None,:,None];P=(p-n*.004)[:,None]+d[:,None]*L[:,None]*T+n[:,None]*.012*T;P[:,:,2]-=(T[:,:,0]**2)*.012;strands('brow',P,mat,.0048*(.8+.3*thick),.001)
def lashes(H,h,mat,L=1):
    for g,s in (('helper-l-eyelashes-2',1),('helper-r-eyelashes-2',-1),('helper-l-eyelashes-1',1),('helper-r-eyelashes-1',-1)):
        up=g[-1]=='2';c=h.eye*np.array([s,1,1]);P=[]
        for q,_ in H['F'][g]:
            p=H['bv'][q];d=np.linalg.norm(p-c,axis=1);i=np.argsort(d);a,b=p[i[:2]].mean(0),p[i[2:]].mean(0)
            for _ in range(4 if up else 1):
                o=rg.normal(0,.007,3)*(1,.3,.2);e=(b-a)*(.72 if up else .22)*L+rg.normal(0,.008,3);T=np.linspace(0,1,5)[:,None];P.append(a+o+e*T+np.array([0,0,.03 if up else -.004])*T**2)
        strands('lash',np.array(P),mat,.0036 if up else .0022,.0007)

# ---- shapes -------------------------------------------------------------------------------------------------
def tube(name,pts,r,mat,closed=False,flat=1,res=4):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;s=c.splines.new('NURBS' if len(pts)>4 else 'POLY');s.points.add(len(pts)-1)
    for q,p in zip(s.points,pts): q.co=(*p,1)
    s.use_cyclic_u=closed;s.use_endpoint_u=not closed;s.order_u=4;s.resolution_u=6;c.materials.append(mat);o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);return o
def grid(G,name,P,mat,wrap=False,sub=2,thick=0):
    """a surface from a rows x columns array of points"""
    a,b,_=P.shape;f=[[i*b+j,i*b+(j+1)%b,(i+1)*b+(j+1)%b,(i+1)*b+j] for i in range(a-1) for j in range(b if wrap else b-1)];o=G['mesh'](name,P.reshape(-1,3),f,mat,sub=0)
    if thick: m=o.modifiers.new('t','SOLIDIFY');m.thickness=thick;m.offset=0
    if sub: m=o.modifiers.new('s','SUBSURF');m.levels=m.render_levels=sub
    return o
def cloth_mat(G,name,col,weave=60,rough=.85,k=.25,col2=None):
    m=G['principled'](name,col,rough,Sheen_Weight=.35);n,l=m.node_tree.nodes,m.node_tree.links;b=n['Principled BSDF'];tc=n.new('ShaderNodeTexCoord');h=None
    for ax in ('X','Z'):
        w=n.new('ShaderNodeTexWave');w.bands_direction=ax;w.inputs['Scale'].default_value=weave;w.inputs['Distortion'].default_value=.6;l.new(tc.outputs['Object'],w.inputs[0])
        if h: x=n.new('ShaderNodeMath');x.operation='ADD';l.new(h,x.inputs[0]);l.new(w.outputs['Fac'],x.inputs[1]);h=x.outputs[0]
        else: h=w.outputs['Fac']
    q=n.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=1.6;q.inputs['Detail'].default_value=5;l.new(tc.outputs['Object'],q.inputs[0]);b1=n.new('ShaderNodeBump');b1.inputs['Strength'].default_value=k;b1.inputs['Distance'].default_value=.02;l.new(h,b1.inputs['Height']);b2=n.new('ShaderNodeBump');b2.inputs['Strength'].default_value=.5;b2.inputs['Distance'].default_value=.12;l.new(q.outputs['Fac'],b2.inputs['Height']);l.new(b1.outputs[0],b2.inputs['Normal']);l.new(b2.outputs[0],b.inputs['Normal'])
    r=n.new('ShaderNodeMix');r.data_type='RGBA';l.new(q.outputs['Fac'],r.inputs[0]);L=G['lin'](col);r.inputs[6].default_value=tuple(a*.55 for a in L[:3])+(1,);r.inputs[7].default_value=tuple(min(1,a*1.35) for a in L[:3])+(1,);l.new(r.outputs[2],b.inputs['Base Color']);return m
def shirt(G,H,h,mat,off=.12,neck=(.55,.1),collar=None,cmat=None,vneck=0):
    """cloth over the shoulders: the body pushed out, smoothed and folded. neck=(front drop, back drop) below the jaw line"""
    bv,F=H['bv'],H['F'];nz=h.ez-1.02;y0,y1=h.co[:,1].min(),h.co[:,1].max()
    cut=lambda p:nz-neck[1]-(neck[0]-neck[1])*np.clip((h.cy+.35-p[:,1])/1.1,0,1)-vneck*np.clip(1-np.abs(p[:,0])/.42,0,1)*(p[:,1]<h.cy)
    f=[q[0] for q in F['body'] if bv[q[0],2].min()>2.9 and (bv[q[0],2]<cut(bv[q[0]])).all()];u=np.unique(np.concatenate(f));ix=np.full(len(bv),-1);ix[u]=np.arange(len(u));o=G['mesh']('shirt',bv[u],[[int(ix[a]) for a in q] for q in f],mat)
    for t,kw in (('SMOOTH',dict(factor=.6,iterations=9)),('SUBSURF',dict(levels=2,render_levels=2)),('DISPLACE',dict(strength=off,mid_level=0))):
        m=o.modifiers.new(t,t)
        for a,b in kw.items(): setattr(m,a,b)
    tx=bpy.data.textures.new('folds','CLOUDS');tx.noise_scale=.55;tx.noise_depth=2;m=o.modifiers.new('fold','DISPLACE');m.texture=tx;m.strength=.13;m.mid_level=.5;m=o.modifiers.new('th','SOLIDIFY');m.thickness=.05
    # the neck opening, as a ring of points ordered by angle
    e={};[e.__setitem__(k,e.get(k,0)+1) for q in f for k in [tuple(sorted((q[i],q[(i+1)%len(q)]))) for i in range(len(q))]]
    r=np.unique([a for k,c in e.items() if c==1 for a in k]);r=bv[r];r=r[r[:,2]>cut(r)-.45];r=r[np.abs(r[:,0])<.95];a=np.arctan2(r[:,0],-(r[:,1]-h.cy-.1));T=np.linspace(-math.pi,math.pi,40,endpoint=False);i=np.argsort(a);a,r=a[i],r[i]
    ring=np.stack([np.interp(T,np.r_[a-6.2832,a,a+6.2832],np.tile(r[:,k],3)) for k in range(3)],1);c=ring.mean(0)
    for _ in range(3): ring=(np.roll(ring,1,0)+ring*2+np.roll(ring,-1,0))/4
    o_=nrm((ring-c)*(1,1,0));H['ring'],H['ringo'],H['ringT']=ring,o_,T
    cm=cmat or mat
    if collar=='crew': tube('rib',ring+o_*(off*.55),.06,cm,True)
    if collar=='stand': grid(G,'collar',np.stack([ring+o_*(off*.3)-[0,0,.08],ring+o_*(off*.6)+[0,0,.12],ring+o_*(off*.9)+[0,0,.34],ring+o_*(off*1.2)+[0,0,.40],ring+o_*(off*1.5)+[0,0,.3]]),cm,True,2,.03)
    if collar=='fold': # a shirt collar, open at the throat
        g=np.abs(T)>.24;Tt=T[g];i=np.argsort(np.where(Tt<0,Tt+6.2832,Tt));R,O=ring[g][i],o_[g][i];pt=np.exp(-np.minimum(np.arange(len(R)),np.arange(len(R))[::-1])/3.)[:,None]
        grid(G,'collar',np.stack([R+O*off*.3-[0,0,.05],R+O*off*.4+[0,0,.15],R+O*off*.8+[0,0,.21],R+O*(off*1.6+.03)+[0,0,.10],R+O*(off*2.0+.07)-[0,0,.10]-np.array([0,.04,.14])*pt]),cm,False,2,.035)
    return o
def torus(loc,rot,R,r,mat,sc=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(location=loc,rotation=rot,major_radius=R,minor_radius=r,major_segments=64,minor_segments=16);o=bpy.context.object;o.scale=sc;bpy.ops.object.shade_smooth();o.data.materials.append(mat);return o
def puck(loc,axis,R,d,mat,bev=.35):
    bpy.ops.mesh.primitive_cylinder_add(radius=R,depth=d,vertices=64,location=loc);o=bpy.context.object;o.rotation_euler=Vector(axis).to_track_quat('Z','Y').to_euler();m=o.modifiers.new('b','BEVEL');m.width=d*bev;m.segments=4;o.data.materials.append(mat);bpy.ops.object.shade_smooth();return o
def lens_mat(col,alpha=.12,rough=.03,metal=0):
    m=bpy.data.materials.new('lens');m.use_nodes=True;n,l=m.node_tree.nodes,m.node_tree.links;n.clear();t=n.new('ShaderNodeBsdfTransparent');g=n.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=rough;c=int(col[1:],16);g.inputs['Color'].default_value=[(q/255)**2.2 for q in (c>>16,c>>8&255,c&255)]+[1]
    f=n.new('ShaderNodeFresnel');f.inputs[0].default_value=1.35;a=n.new('ShaderNodeMath');a.operation='ADD';a.inputs[1].default_value=alpha;l.new(f.outputs[0],a.inputs[0]);x=n.new('ShaderNodeMixShader');l.new(a.outputs[0],x.inputs[0]);l.new(t.outputs[0],x.inputs[1]);l.new(g.outputs[0],x.inputs[2]);o=n.new('ShaderNodeOutputMaterial');l.new(x.outputs[0],o.inputs[0]);return m
def frames(G,H,h,col,R=.255,r=.024,sc=(1.05,1,.9),low=0,tilt=0,bridge=.06):
    fr=G['principled']('fr',col,.22,Coat_Weight=.6);le=lens_mat('#ffffff',-.02);z=h.ez-.03-low
    for s in(1,-1):
        y=h.eye[1]-.29-low*.25;c=(s*h.ex*1.06,y,z);o=torus(c,(math.pi/2+.06,tilt*s,s*.13),R,r,fr);o.scale=(sc[0],sc[2],1);p=puck(c,(s*.13,-1,0),R*.97,.012,le);p.scale=(sc[0],sc[2],1);p.visible_shadow=False
        tube('arm',[(s*(h.ex*1.06+R*sc[0]),y+.03,z+.05),(s*(h.w*.98),y+.35,z+.08+low),(s*(h.w*1.02),h.cy-.1,z+.07+low),(s*h.w,h.cy+.1,z+low)],r*.8,fr)
        if tilt: tube('wing',[(s*(h.ex*1.06+R*.55),y-.02,z+R*.72),(s*(h.ex*1.06+R*1.05),y-.0,z+R*.98),(s*(h.ex*1.06+R*1.32),y+.03,z+R*1.12)],r*1.3,fr)
    tube('bridge',[(-(h.ex*1.06-R*.97),h.eye[1]-.30-low*.25,z+bridge),(-.03,h.eye[1]-.36-low*.3,z+bridge+.05),(.03,h.eye[1]-.36-low*.3,z+bridge+.05),(h.ex*1.06-R*.97,h.eye[1]-.30-low*.25,z+bridge)],r*.9,fr)
