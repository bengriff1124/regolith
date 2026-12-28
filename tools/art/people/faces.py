#!/usr/bin/env python3
"""The agency's people: eight invented faces with photographed skin, rendered like studio portraits. Nobody real was used as a reference.
usage: MH=<makehuman data> SKIN=<folder with skins/ and eyes/> faces.py OUTDIR who[,who] [--px 640 --spp 96]     then finish.py
Shapes, skin and eye textures: MakeHuman (CC0). Hair, clothes, light and people are made here. One unit is 10 cm."""
import bpy, sys, os, math, argparse, numpy as np
from mathutils import Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import mh
ap=argparse.ArgumentParser();ap.add_argument('out');ap.add_argument('who');ap.add_argument('--px',type=int,default=640);ap.add_argument('--spp',type=int,default=96);ap.add_argument('--visor',action='store_true',help='for inside the helmet: straight from the front in even light, with a depth picture')
A=ap.parse_args();os.makedirs(A.out,exist_ok=True);SK=os.environ['SKIN']
B=lambda v:np.stack([v[...,0],-v[...,2],v[...,1]],-1)
lin=lambda h:tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in (1,3,5)))+(1,)
c='expression/units/caucasian/';f='expression/units/african/';a='expression/units/asian/'
smile=lambda e,k:{'eyes/*-eye-scale-incr':.22,'eyes/*-eye-height2-incr':.25,e+'mouth-corner-puller':k,e+'eye-left-slit':.12*k,e+'eye-right-slit':.12*k}
P={
 'odessa':dict(g='female',race=dict(african=1),old=.68,skin='old_darkskinned_female_diffuse',tint=(.80,1.16,1.30),gain=2.1,iris='brown',turn=14,morph={**smile(f,.55),'head/head-oval':.3,'cheek/*-cheek-bones-incr':.4},suit='#26406b'),
 'wren':dict(g='female',race=dict(african=.9,caucasian=.1),old=.0,skin='young_darkskinned_female_diffuse',tint=(1.,1.0,.98),gain=1.45,iris='brown',turn=-15,morph={**smile(f,.6),'head/head-oval':.35,'chin/chin-triangle':.2},suit='#2b5aa0'),
 'soren':dict(g='male',race=dict(caucasian=1),old=.22,skin='middleage_lightskinned_male_diffuse',tint=(.98,.95,.93),gain=.95,iris='blue',turn=16,morph={**smile(c,.45),'head/head-rectangular':.35,'nose/nose-volume-incr':.2,'head/head-fat-incr':.12},suit='#b98a1e'),
 'rafi':dict(g='male',race=dict(caucasian=.75,asian=.15,african=.1),old=.04,skin='young_lightskinned_male_diffuse2',tint=(.86,.76,.66),gain=.95,iris='brownlight',shade=.26,turn=-14,morph={**smile(c,.65),c+'eyebrows-left-up':.25,'head/head-oval':.3,'chin/chin-width-incr':.2},suit='#c0491c'),
 'mei':dict(g='female',race=dict(asian=1),old=.1,skin='young_lightskinned_female_diffuse3',tint=(.97,.92,.86),gain=.95,iris='brown',turn=13,morph={**smile(a,.55),'head/head-oval':.4},suit='#aeb4b2'),
 'ines':dict(g='female',race=dict(caucasian=.9,asian=.1),old=.3,skin='middleage_lightskinned_female_diffuse',tint=(.92,.85,.78),gain=.95,iris='green',turn=-15,morph={**smile(c,.55),'nose/nose-hump-incr':.25,'head/head-oval':.3},suit='#5b6a52'),
 'tobias':dict(g='male',race=dict(african=1),old=.16,skin='young_darkskinned_male_diffuse',tint=(1.,.98,.95),gain=1.15,iris='brown',turn=15,morph={**smile(f,.5),'head/head-oval':.25,'chin/chin-width-incr':.25},suit='#3c6a66'),
 'nikhil':dict(g='male',race=dict(caucasian=.55,asian=.25,african=.2),old=.34,skin='middleage_lightskinned_male_diffuse',tint=(.72,.60,.48),gain=.95,iris='brown',shade=.2,turn=14,morph={**smile(c,.5),'head/head-oval':.35,'nose/nose-hump-incr':.2},suit='#2f3d4c'),
 'greta':dict(g='female',race=dict(caucasian=1),old=.72,skin='old_lightskinned_female_diffuse',tint=(1.,.94,.9),gain=.93,iris='lightblue',turn=-13,morph={**smile(c,.55),'nose/nose-volume-incr':.15,'head/head-oval':.4},suit='#7a5a3a'),
}
def nodes(m): m.use_nodes=True;return m.node_tree.nodes,m.node_tree.links
def principled(name,col,rough=.5,**k):
    m=bpy.data.materials.new(name);n,l=nodes(m);b=n['Principled BSDF'];b.inputs['Base Color'].default_value=lin(col) if isinstance(col,str) else col;b.inputs['Roughness'].default_value=rough
    for q,v in k.items(): b.inputs[q.replace('_',' ')].default_value=v
    return m
def mesh(name,v,F,mat=None,smooth=True,sub=0):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(q) for q in v],[],F);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if mat: me.materials.append(mat)
    if sub: s=o.modifiers.new('s','SUBSURF');s.levels=s.render_levels=sub
    return o
def attr(o,name,val): q=o.data.attributes.new(name,'FLOAT','POINT');q.data.foreach_set('value',np.asarray(val,np.float32))
def picture(path):
    """a skin photograph, and the fine relief hidden in it (lines, pores): dark thin places are taken as grooves"""
    import cv2
    im=cv2.imread(path)[...,:3];g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32)/255;lo=cv2.GaussianBlur(g,(0,0),7);h=np.clip((cv2.GaussianBlur(g,(0,0),.7)-lo)/np.maximum(lo,.08),-.35,.2)+.5
    q=bpy.data.images.new('relief',g.shape[1],g.shape[0],float_buffer=True,is_data=True);px=np.ones((*g.shape,4),np.float32);px[...,:3]=h[::-1,:,None];q.pixels.foreach_set(px.ravel());q.update();return bpy.data.images.load(path),q
def skin(p):
    m=bpy.data.materials.new('skin');n,l=nodes(m);b=n['Principled BSDF'];col,rel=picture(f"{SK}/skins/textures/{p['skin']}.png")
    def new(t,**k):
        q=n.new(t)
        for i,v in k.items(): setattr(q,i,v)
        return q
    def at(k): return new('ShaderNodeAttribute',attribute_name=k).outputs['Fac']
    def mix(f,x,y,mode='MIX',k=1):
        q=new('ShaderNodeMix',data_type='RGBA',blend_type=mode)
        if hasattr(f,'node'):
            u=new('ShaderNodeMath',operation='MULTIPLY');u.inputs[1].default_value=k;l.new(f,u.inputs[0]);l.new(u.outputs[0],q.inputs[0])
        else: q.inputs[0].default_value=f*k
        l.new(x,q.inputs[6]);q.inputs[7].default_value=y;return q.outputs[2]
    t=new('ShaderNodeTexImage',image=col);tc=new('ShaderNodeTexCoord');c=mix(1,t.outputs[0],(*[q*p['gain'] for q in p['tint']],1),'MULTIPLY')
    def noise(sc,lo,hi,det=4):
        q=new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=sc;q.inputs['Detail'].default_value=det;l.new(tc.outputs['Object'],q.inputs['Vector']);r=new('ShaderNodeMapRange');r.inputs[1].default_value=lo;r.inputs[2].default_value=hi;l.new(q.outputs['Fac'],r.inputs[0]);return r.outputs[0]
    dark='dark' in p['skin']
    if p.get('shade'): c=mix(at('beard'),c,(.10,.075,.065,1),k=p['shade'])
    c=mix(at('red'),c,(.42,.12,.07,1) if not dark else (.2,.045,.025,1),k=.03 if not dark else .06);c=mix(noise(2.6,.4,.7),c,(.93,.86,.82,1),'MULTIPLY',.6);c=mix(noise(34,.62,.72,2),c,(.80,.64,.54,1),'MULTIPLY',.22)
    l.new(c,b.inputs['Base Color']);b.inputs['Subsurface Weight'].default_value=.85;b.inputs['Subsurface Radius'].default_value=(1,.42,.26) if not dark else (1,.3,.15);b.inputs['Subsurface Scale'].default_value=.026 if not dark else .026
    # shine: more on nose and forehead, broken up by pores
    r=new('ShaderNodeMapRange');r.inputs[3].default_value=.40;r.inputs[4].default_value=.60;l.new(noise(9,.3,.7),r.inputs[0]);u=new('ShaderNodeMath',operation='SUBTRACT');l.new(r.outputs[0],u.inputs[0]);w=new('ShaderNodeMath',operation='MULTIPLY');w.inputs[1].default_value=.16;l.new(at('lips'),w.inputs[0]);l.new(w.outputs[0],u.inputs[1]);l.new(u.outputs[0],b.inputs['Roughness'])
    b.inputs['Specular IOR Level'].default_value=.42
    b1=new('ShaderNodeBump');b1.inputs['Strength'].default_value=.32;b1.inputs['Distance'].default_value=.05;i=new('ShaderNodeTexImage',image=rel);l.new(i.outputs[0],b1.inputs['Height'])
    v=new('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=62;l.new(tc.outputs['Object'],v.inputs['Vector']);b2=new('ShaderNodeBump');b2.inputs['Strength'].default_value=.16;b2.inputs['Distance'].default_value=.012;l.new(v.outputs['Distance'],b2.inputs['Height']);l.new(b1.outputs[0],b2.inputs['Normal'])
    b3=new('ShaderNodeBump');b3.inputs['Strength'].default_value=.12;b3.inputs['Distance'].default_value=.05;l.new(noise(11,.2,.8,5),b3.inputs['Height']);l.new(b2.outputs[0],b3.inputs['Normal']);l.new(b3.outputs[0],b.inputs['Normal']);return m
def eye(c,r,p):
    """an eyeball with a photographed iris and white, under a clear wet cornea"""
    m=bpy.data.materials.new('eye');n,l=nodes(m);b=n['Principled BSDF'];im=bpy.data.images.load(f"{SK}/eyes/materials/{p['iris']}_eye.png");im.alpha_mode='NONE'
    tc=n.new('ShaderNodeTexCoord');s=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Object'],s.inputs[0]);q=n.new('ShaderNodeCombineXYZ');k=.262/r   # the first eye in the picture sits at .704,.703 from below and is .29 wide
    for i,o in ((0,.704),(1,.704)):
        w=n.new('ShaderNodeMath');w.operation='MULTIPLY_ADD';w.inputs[1].default_value=k;w.inputs[2].default_value=o;l.new(s.outputs[(0,2)[i]],w.inputs[0]);l.new(w.outputs[0],q.inputs[i])
    t=n.new('ShaderNodeTexImage');t.image=im;l.new(q.outputs[0],t.inputs[0]);x=n.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;l.new(t.outputs[0],x.inputs[6]);x.inputs[7].default_value=p.get('eyetint',(1.0,.96,.93,1));l.new(x.outputs[2],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.35;b.inputs['Subsurface Weight'].default_value=.25;b.inputs['Subsurface Radius'].default_value=(1,.4,.3);b.inputs['Subsurface Scale'].default_value=.03
    g=bpy.data.materials.new('cornea');n,l=nodes(g);n.clear();o=n.new('ShaderNodeOutputMaterial');x=n.new('ShaderNodeMixShader');f=n.new('ShaderNodeFresnel');f.inputs[0].default_value=1.38;t=n.new('ShaderNodeBsdfTransparent');h=n.new('ShaderNodeBsdfGlossy');h.inputs['Roughness'].default_value=.015;l.new(f.outputs[0],x.inputs[0]);l.new(t.outputs[0],x.inputs[1]);l.new(h.outputs[0],x.inputs[2]);l.new(x.outputs[0],o.inputs[0])
    for rr,mt,bul in ((r,m,0),(r*1.012,g,.05)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=rr,location=tuple(c),rotation=(math.radians(-1.5),0,0 if A.visor else math.radians(p['turn'])));o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(mt)
        if bul:
            for v in o.data.vertices:
                d=math.hypot(v.co.x,v.co.z)/rr
                if v.co.y<0 and d<.5: v.co.y-=bul*r*(1-(d/.5)**2)
def area(loc,aim,size,power,col):
    L=bpy.data.lights.new('l','AREA');L.size=size;L.energy=power;L.color=lin(col)[:3];o=bpy.data.objects.new('l',L);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def front(who,s,H):
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);bpy.context.collection.objects.link(co);s.camera=co;cam.type='ORTHO';cam.ortho_scale=2.6;e=H['eye'];co.location=(0,-8,e[2]-.12);co.rotation_euler=(math.pi/2,0,0);t=(0,0,e[2]-.1)
    area((-3,-6,t[2]+2.5),t,5,230,'#ffffff');area((4,-6,t[2]+1),t,5,190,'#ffffff');w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=.75;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1)
    s.view_settings.view_transform='Standard';s.view_settings.look='None';s.render.filepath=f'{A.out}/{who}.png';bpy.ops.render.render(write_still=True)
    for o in list(bpy.data.objects):                                  # the microphones stay in the picture only
        if o.name.startswith(('mic','Sphere')) and max(o.dimensions)<.9 and o.location.y<0 and o.location.z<e[2]-.5 or o.name.startswith('mic'): bpy.data.objects.remove(o)
    dg=bpy.context.evaluated_depsgraph_get();n=49;D=np.full((n,n),9.,np.float32)          # depth on a coarse grid, from above to below
    for j in range(n):
        for i in range(n):
            for k in range(1): h,p,*_=s.ray_cast(dg,Vector(((i/(n-1)-.5)*2.6,-7,e[2]-.12+(.5-j/(n-1))*2.6)),Vector((0,1,0)));D[j,i]=p.y-e[1] if h else 9
    np.save(f'{A.out}/{who}.npy',D)
def person(who):
    p=P[who];bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';q=s.cycles;q.device='CPU';q.samples=A.spp;q.use_denoising=True;q.max_bounces=7;q.transparent_max_bounces=16;q.caustics_reflective=q.caustics_refractive=False
    s.render.resolution_x=s.render.resolution_y=A.px;s.render.film_transparent=True;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='16'
    v=mh.build(p['g'],p['race'],p['old'],p['morph'],p.get('weight','averageweight'),p.get('muscle','averagemuscle'));_,UV,F=mh.base()
    K=[q for q in F['body'] if v[q[0],1].min()>3.2 and abs(v[q[0],0]).max()<3.2];used=np.unique(np.concatenate([q[0] for q in K]));ix=np.full(len(v),-1);ix[used]=np.arange(len(used));bv=B(v)
    body=mesh('body',bv[used],[[int(ix[a]) for a in q[0]] for q in K],skin(p),sub=2);u=body.data.uv_layers.new(name='uv');u.data.foreach_set('uv',UV[np.concatenate([q[1] for q in K])].astype(np.float32).ravel())
    y=v[:,1];ey=v[np.unique([a for q in F['helper-l-eye'] for a in q[0]])];lips=np.clip((mh.mask('mouth/mouth-lowerlip-volume-incr','mouth/mouth-upperlip-volume-incr')-.22)/.3,0,1);red=np.maximum(mh.mask('cheek/*-cheek-volume-incr')*.7,np.maximum(mh.mask('nose/nose-point-width-incr'),mh.mask('ears/*-ear-lobe-incr')*.7))
    beard=np.clip((ey[:,1].mean()-.32-y)*4,0,1)*np.clip((y-6.05)*4,0,1)*(1-lips)*np.clip((v[:,2]-.2)*2,0,1)
    for k,val in (('lips',lips),('red',red),('orbit',red*0),('beard',beard)): attr(body,k,np.asarray(val)[used])
    for g in ('helper-l-eye','helper-r-eye'):
        e=bv[np.unique([a for q in F[g] for a in q[0]])];eye((e.min(0)+e.max(0))/2+np.array([0,.006,0]),(e[:,0].max()-e[:,0].min())/2,p)
    H=dict(v=v,bv=bv,F=F,p=p,eye=bv[np.unique([a for q in F['helper-l-eye'] for a in q[0]])].mean(0),body=body,A=A,who=who)
    import looks;(looks.visor if A.visor else looks.dress)(H,globals())
    if A.visor: return front(who,s,H)
    tu=math.radians(p['turn']);D=11.5;aim=Vector((0,-.1,H['eye'][2]-.20+p.get('up',0)));cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);bpy.context.collection.objects.link(co);s.camera=co;cam.lens=124;cam.sensor_width=36;co.location=aim+Vector((math.sin(tu)*D,-math.cos(tu)*D,.3));co.rotation_euler=(aim-co.location).to_track_quat('-Z','Y').to_euler();cam.dof.use_dof=True;cam.dof.focus_distance=D-.95;cam.dof.aperture_fstop=.55
    # a big window from the side, a weak fill, and a cool edge light from behind; no colored show lights
    d=1 if p['turn']>0 else -1;t=tuple(aim);area((math.sin(tu)*8,-math.cos(tu)*8,t[2]+.9),t,1.2,70,'#fff6ec');area((-4.8*d,-5.2,t[2]+2.6),t,3.2,p.get('key',620),'#fff1e2');area((5.5*d,-5.,t[2]-.2),t,5,p.get('fill',170),'#cfdcec');area((3.6*d,5.4,t[2]+2.2),t,2.2,p.get('rim',420),'#dfe9ff');area((-4.6*d,4.4,t[2]+1.2),t,2,150,'#ffe9d0')
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=lin('#9fb0c0');w.node_tree.nodes['Background'].inputs[1].default_value=.22
    s.render.filepath=f'{A.out}/{who}.png';bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for w in A.who.split(','): person(w)
