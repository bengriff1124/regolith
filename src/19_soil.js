// ===== Soil: the close-up look of the ground, worked out on the graphics chip when a world loads =====
// Three square tiles repeat over the land: TA (the main ground, 40 m), TB (the second ground, 40 m) and TM (grain, 2.6 m).
// TF is a face of broken rock, for whatever is too steep to hold soil.
// Each tile stores slope x, slope z, light (the shadow that grains and stones cast at this Sun height) and tone.
// TA also has a height copy (TH), which moves the ground near the camera. NZ is plain noise. Nothing is downloaded.
const Soil=(()=>{
 const LIB=`precision highp float;precision highp int;precision highp sampler2D;
varying vec2 vUv;uniform float uSz,uRg;uniform int uK;
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;
 v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(vec2 c,float per,int s){ivec2 i=ivec2(mod(c+.5,per));return vec3(pcg(uvec3(uint(i.x),uint(i.y),uint(s)))>>8u)/16777216.;}
float gr(vec2 i,vec2 o,vec2 f,float per,int s){return dot(h3(i+o,per,s).xy*2.-1.,f-o);}
float gn(vec2 uv,float per,int s){vec2 p=uv*per,i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 return 1.7*mix(mix(gr(i,vec2(0),f,per,s),gr(i,vec2(1,0),f,per,s),u.x),mix(gr(i,vec2(0,1),f,per,s),gr(i,vec2(1),f,per,s),u.x),u.y);}
float fbm(vec2 uv,float per,int o,float g,int s){float a=1.,v=0.;for(int k=0;k<o;k++){v+=a*gn(uv,per,s+k);per*=2.;a*=g;}return v;}
float ridge(vec2 uv,float per,int o,float g,int s){float a=1.,v=0.;for(int k=0;k<o;k++){v+=a*(1.-2.*abs(gn(uv,per,s+k)));per*=2.;a*=g;}return v;}
`;
 const FORM=`
// loose stones. rn: 0 sharp corners, 1 smooth cobbles
float stones(vec2 uv,float per,float dens,float r0,float r1,float rn,int s,inout float tone){float c=uSz/per,best=0.;vec2 p=uv*per,i=floor(p),f=p-i;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec3 h=h3(i+g,per,s);if(h.z>dens)continue;vec3 k=h3(i+g,per,s+1);
  float r=mix(r0,r1,k.x*k.x*k.x);vec2 d=(g+.5+(h.xy-.5)*.7-f)*c;float a=k.y*6.283;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;d.y/=.6+.4*k.z;
  float l=length(d);if(l>r*1.5)continue;float w=0.;if(rn<.9)for(int n=0;n<6;n++){float b=float(n)*1.047+h3(i+g,per,s+3+n).x*.9;w=max(w,dot(d,vec2(cos(b),sin(b)))*(1.02+.3*h3(i+g,per,s+3+n).y));}
  l=mix(w*1.08,l,rn)/r;if(l<1.){float t=mix(min(1.,(1.-l)*3.)*(.75+.25*dot(d,vec2(k.y-.5,k.z-.5))/r*2.),sqrt(1.-l*l),max(rn,.25))*r*(.55+.35*k.y);
   if(t>best){best=t;tone=mix(tone,.42+.42*k.z,.85);}}}
 return best;}
// small impact pits, from sharp to almost worn away
float pits(vec2 uv,float per,float dens,float dep,int s,inout float tone){float c=uSz/per,v=0.;vec2 p=uv*per,i=floor(p),f=p-i;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec3 h=h3(i+g,per,s);if(h.z>dens)continue;vec3 k=h3(i+g,per,s+1);
  float r=mix(.09,.44,k.x*k.x),d=length(g+.5+(h.xy-.5)*.7-f)/r,e=dep*r*c*(.12+.88*k.y*k.y);r=0.;
  if(d<1.)r=(d*d-1.)*e+e*.24;else if(d<2.6)r=e*.24*pow((2.6-d)/1.6,3.);v+=r;tone+=k.y>.8?.10*smoothstep(1.9,.6,d):0.;}
 return v;}
// flat pieces of a broken surface: distance to the nearest edge, and a number for each piece
float plates(vec2 uv,float per,float jt,int s,out vec3 id){vec2 p=uv*per,i=floor(p),f=p-i,mg,mr;float md=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+.5+(h3(i+g,per,s).xy-.5)*jt-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 md=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y),r=g+.5+(h3(i+g,per,s).xy-.5)*jt-f;if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}
 id=h3(i+mg,per,s+9);return md;}
// wind ripples: a long gentle side and a short steep one, with crests that wander, fork and fade
float ripple(vec2 uv,vec2 k,float wp,int s){float q=dot(uv,k)+wp*(gn(uv,5.,s)+.5*gn(uv,13.,s+1))+wp*.12*gn(uv,40.,s+2),f=fract(q);
 return f<.7?smoothstep(0.,.7,f):1.-smoothstep(.7,1.,f);}
vec2 warp(vec2 uv,float per,float a,int s){return uv+a*vec2(fbm(uv,per,3,.5,s),fbm(uv,per,3,.5,s+7));}

// height in metres and tone 0..1 for every kind of ground
vec2 surf(vec2 u){float h=0.,t=.5,m;vec3 id;
 if(uK==0){ // Moon: worn pits of every size, clods, few stones
  h=.075*fbm(u,5.,7,.5,1);t+=.13*fbm(u,9.,5,.6,11);h+=pits(u,5.,.8,.30,20,t)+pits(u,11.,.75,.34,24,t)+pits(u,26.,.7,.36,28,t)+pits(u,61.,.7,.38,32,t)+pits(u,140.,.6,.4,36,t);
  h+=stones(u,48.,.10,.05,.26,.35,40,t)+stones(u,130.,.10,.025,.10,.3,50,t);}
 else if(uK==1){ // Moon, blocky: the ground around a fresh crater or on a ridge
  h=.09*fbm(u,6.,7,.55,2);t+=.14*fbm(u,9.,5,.6,12);h+=pits(u,17.,.5,.34,21,t)+pits(u,61.,.5,.36,33,t);
  h+=max(max(stones(u,26.,.4,.12,.62,.12,41,t),stones(u,60.,.42,.05,.27,.15,51,t)),stones(u,150.,.4,.02,.10,.2,61,t));}
 else if(uK==2){ // Mars: low slabs of bedrock, sand drifts between them, dark stones on top
  m=smoothstep(-.12,.22,fbm(u,4.,4,.5,3));vec2 w=warp(u,9.,.012,5);float e=plates(w,21.,.8,13,id);
  float sl=smoothstep(.015,.10,e)*(.035+.05*id.x)+.012*gn(u,60.,8);float e2=plates(w+.31,55.,.85,14,id);sl*=.8+.2*smoothstep(.0,.06,e2);sl+=.01*floor(3.*fbm(w,8.,4,.5,15));
  float sd=.05+.035*fbm(u,8.,5,.5,4)+.022*ripple(u,vec2(34.,17.),1.6,6);h=.05*fbm(u,4.,3,.5,7);
  float rk=sl*m*1.5;t=rk>sd?.62+.10*fbm(u,40.,4,.6,16)+.12*(id.y-.5):.36+.08*fbm(u,12.,5,.6,17);h+=max(rk,sd);
  float s1=.5;m=max(max(stones(u,34.,.3,.04,.30,.22,42,s1),stones(u,90.,.36,.025,.12,.25,52,s1)),stones(u,230.,.45,.010,.045,.3,62,s1));if(m>.004){h+=m;t=.10+.35*s1;}}
 else if(uK==3){ // sand with big ripples, and small ones on their backs
  float a=ripple(u,vec2(9.,19.),1.5,18),b=ripple(u,vec2(61.,128.),4.,19);m=.55+.45*gn(u,4.,22);h=a*.15*m+b*.012+.05*fbm(u,3.,3,.5,23);
  t=.34+.26*a*m+.07*b+.05*fbm(u,30.,4,.6,25);float s1=.5;m=stones(u,150.,.12*(1.-a),.012,.05,.3,43,s1);if(m>.004){h+=m;t=.1+.3*s1;}}
 else if(uK==4){ // Venus: broken flat plates of lava, thin layers, dark soil in the gaps
  // the plates split along layers, so their edges are low, ragged steps. Real cracks are few, narrow and broken off
  vec2 w=warp(u,9.,.016,5);w+=.0022*vec2(fbm(u,80.,4,.65,71),fbm(u,80.,4,.65,75));vec3 b;float e=plates(w,15.,1.,13,id),e2=plates(w*1.+.4,41.,1.,14,b);
  float q=(fbm(w,6.,6,.55,15)*.55+.42*(id.y-.5)+.16*(b.y-.5)+.75)*5.,f=fract(q),ly=floor(q)+smoothstep(.0,.05,f)*.9+.1*f;
  float c1=(1.-smoothstep(.0,.004+.022*max(0.,gn(u,11.,81)+.25),e))*smoothstep(-.25,.15,gn(u,13.,82)),c2=(1.-smoothstep(.0,.02,e2))*smoothstep(.05,.35,gn(u,17.,83));
  float sl=.030*ly-.045*c1-.018*c2+.006*fbm(u,120.,4,.6,17)+.010*fbm(u,30.,4,.5,85),so=.030*(2.1+1.5*fbm(u,5.,6,.55,18))+.008*fbm(u,90.,3,.6,86);
  t=sl>so?.52+.10*(id.z-.5)+.05*(b.z-.5)+.12*fbm(u,26.,6,.65,19)+.07*(f-.5)-.03*c1:.24+.09*fbm(u,60.,4,.65,20);h=max(sl,so)-.09;
  float s1=.5;e=max(max(stones(u,30.,.13,.06,.34,.0,46,s1),stones(u,64.,.22,.03,.16,.0,44,s1)),stones(u,190.,.42,.012,.055,.05,54,s1));if(e>.004){h+=e*.7;t=.30+.45*s1;}}
 else if(uK==5){ // rubble and flows: angular pieces of lava on dark soil
  vec2 w=warp(u,9.,.02,6);float r=ridge(w,14.,5,.5,31);h=.05*fbm(u,6.,5,.5,8)+.035*r;t=.27+.12*r+.08*fbm(u,50.,4,.6,26);
  float s1=.5,q=max(max(stones(u,24.,.45,.10,.55,.0,45,s1),stones(u,62.,.5,.05,.24,.05,55,s1)),stones(u,170.,.55,.015,.08,.1,65,s1));if(q>.004){h+=q*1.15;t=.44+.7*(s1-.42);}}
 else if(uK==6){ // Europa: hard ice with fine ridges, narrow cracks and broken pieces
  vec2 w=warp(u,5.,.02,5);float a=ripple(w,vec2(5.,2.),1.1,27)*smoothstep(-.5,.3,gn(u,3.,31)),b=ripple(w,vec2(-7.,11.),1.6,28),c=ripple(w,vec2(31.,12.),2.6,33);
  h=.17*pow(a,1.6)+.10*pow(b,1.8)*smoothstep(-.1,.4,gn(u,4.,29))+.05*fbm(u,7.,5,.5,34)+.035*pow(c,1.5)*smoothstep(-.3,.3,gn(u,5.,30))+.035*ridge(u,14.,6,.55,8);
  float e=plates(warp(u,20.,.007,9),5.,1.,13,id),cr=(1.-smoothstep(.001,.003+.007*max(0.,gn(u,11.,84)+.3),e))*smoothstep(-.1,.2,gn(u,7.,83));h-=.10*cr;t=.60+.13*fbm(u,12.,7,.65,17)-.10*cr-.12*(1.-a)+.08*c;
  float s1=.5,q=max(max(stones(u,22.,.22,.08,.6,.0,46,s1),stones(u,56.,.4,.04,.26,.05,56,s1)),stones(u,150.,.45,.015,.08,.1,66,s1));if(q>.004){h+=q;t=.6+.4*s1;}}
 else if(uK==7){ // salt-stained rough ice: knobs, frost and grit
  h=.12*ridge(u,10.,6,.5,9)*.6+.05*fbm(u,30.,4,.55,8);t=.45+.2*fbm(u,9.,6,.6,18);
  float s1=.5,q=max(stones(u,30.,.4,.06,.42,.05,47,s1),stones(u,90.,.45,.03,.14,.1,57,s1));if(q>.004){h+=q;t=.35+.5*s1;}}
 else if(uK==8){ // Titan: rounded ice cobbles on damp, dark grit, as at the Huygens landing place
  m=smoothstep(-.35,.45,fbm(u,5.,4,.5,3));h=.05*fbm(u,6.,6,.5,8);t=.26+.09*fbm(u,14.,5,.6,17);
  float s1=.5,q=max(max(stones(u,34.,.12+.30*m,.05,.30,1.,48,s1),stones(u,95.,.12+.5*m,.03,.13,1.,58,s1)),stones(u,230.,.1+.5*m,.012,.05,1.,68,s1));
  if(q>.003){h+=q*.9;t=.55+.5*s1;}}
 else if(uK==10){ // Mars, northern plain: dusty polygons with shallow troughs over buried ice, scattered pebbles, few stones
  vec2 w=warp(u,6.,.02,5);float e=plates(w,6.,.8,13,id),e2=plates(w+.3,19.,.8,14,id),tr=1.-smoothstep(.0,.13,e),t2=1.-smoothstep(.0,.10,e2);
  h=.06*fbm(u,6.,6,.5,8)-.13*tr-.025*t2+.012*ripple(u,vec2(40.,19.),2.4,6);t=.50+.10*fbm(u,14.,6,.6,17)-.10*tr-.04*t2;
  float s1=.5;m=max(max(stones(u,36.,.12+.3*tr,.04,.24,.3,42,s1),stones(u,90.,.25+.3*tr,.025,.10,.3,52,s1)),stones(u,230.,.45,.010,.04,.35,62,s1));if(m>.004){h+=m;t=.10+.35*s1;}}
 else if(uK==12){ // a steep rock face, seen from the side: blocks between joints, some fallen out, chipped and grainy. v is up
  vec2 w=warp(u,6.,.022,5);vec3 b;float e=plates(w*vec2(1.,2.),6.,.95,13,id),e2=plates(w*vec2(1.,2.)+.37,19.,1.,14,b);
  h=.24*(id.x-.5)*smoothstep(.0,.12,e)-.03*(1.-smoothstep(.0,.02,e))*smoothstep(.0,.4,gn(u,7.,82))+.085*(b.x-.5)*smoothstep(.0,.07,e2)+.10*fbm(u,7.,5,.5,8)+.035*ridge(w,26.,5,.58,31);
  t=.5+.16*(id.y-.5)+.12*(b.y-.5)+.13*fbm(u,14.,6,.62,17)-.05*(1.-smoothstep(.0,.03,e));}
 else{ // Titan: dune sand with soft ripples
  float a=ripple(u,vec2(6.,17.),1.1,18),b=ripple(u,vec2(38.,97.),2.6,19);h=a*.09+b*.010+.05*fbm(u,3.,3,.5,23);t=.40+.16*a+.08*b+.04*fbm(u,40.,4,.6,25);}
 return vec2(h,t);}
// the same for the small tile: what you see when you look down beside a wheel
vec2 grain(vec2 u){float h=.012*fbm(u,5.,8,.52,1),t=.5+.10*fbm(u,8.,7,.7,11),s1=.5,q;
 if(uK<=1){h+=pits(u,7.,.6,.26,20,t)+pits(u,19.,.6,.3,24,t)+.004*ridge(u,24.,4,.6,3);q=max(stones(u,30.,.16,.006,.03,.3,40,s1),stones(u,90.,.22,.003,.011,.3,50,s1));}
 else if(uK<=3)q=max(stones(u,26.,.28,.007,.036,.3,40,s1),max(stones(u,70.,.36,.004,.014,.35,50,s1),stones(u,170.,.4,.002,.006,.4,60,s1)));
 else if(uK<=5){h+=.004*ridge(u,12.,6,.6,4);t+=.05*fbm(u,60.,3,.7,5);q=max(stones(u,28.,.22,.006,.034,.0,40,s1),stones(u,90.,.3,.003,.011,.1,50,s1));}
 else if(uK<=7){h+=.006*ridge(u,16.,6,.6,4);q=max(stones(u,24.,.25,.008,.04,.1,40,s1),stones(u,80.,.35,.003,.012,.2,50,s1));}
 else q=max(stones(u,28.,.18,.007,.034,1.,40,s1),stones(u,110.,.35,.002,.009,1.,50,s1));
 if(q>.0012){h+=q;t=uK<=1?.45+.3*s1:uK<=3?.22+.45*s1:.35+.5*s1;}return vec2(h,t);}
`;
 const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 // pass 1: height in two bytes, tone, and height again in one byte that may be blended
 const F1=LIB+FORM+`uniform int uFine;void main(){vec2 r=uFine>0?grain(vUv):surf(vUv);float h=clamp(r.x/uRg+.5,0.,.99998),a=floor(h*255.);
 gl_FragColor=vec4(a/255.,fract(h*255.),clamp(r.y,0.,1.),h);}`;
 // pass 2: slopes, the shadows inside the tile, and hollows
 const F2=LIB+`uniform sampler2D uA;uniform vec3 uS;uniform float uSoft,uAx;uniform int uN0;
float H(vec2 p){vec4 v=texelFetch(uA,ivec2(mod(p,float(uN0))),0);return(v.x+v.y/255.-.5)*uRg;}
void main(){vec2 p=floor(gl_FragCoord.xy);float n=float(uN0),px=uSz/n,h=H(p);
 vec2 s=vec2(H(p-vec2(1,0))-H(p+vec2(1,0)),H(p-vec2(0,1))-H(p+vec2(0,1)))/(2.*px);
 float el=uS.y/length(uS.xz),lt=1.,d=1.4,j=h3(p,4096.,5).x;vec2 a=normalize(uS.xz);
 for(int i=0;i<36;i++){float q=d*(.9+.2*j);lt=min(lt,(h+q*px*el-H(p+a*q+.5))/(q*px*uSoft+px*.35)+.6);d=d*1.12+.55;}lt=clamp(lt,0.,1.);
 float o=0.;for(int i=0;i<16;i++){float b=float(i)*2.4+j*6.283,r=1.5+float(i)*float(i)*.16;o+=clamp((H(p+vec2(cos(b),sin(b))*r+.5)-h)/(r*px)-.05,0.,1.2);}
 o=pow(1.06/(1.+o*.34),uAx);float t=texelFetch(uA,ivec2(p),0).z;gl_FragColor=vec4(clamp(s*.4+.5,0.,1.),lt,clamp(t*o,0.,1.));}`;
 const FN=LIB+`void main(){gl_FragColor=clamp(vec4(fbm(vUv,4.,5,.55,1),fbm(vUv,8.,5,.55,11),fbm(vUv,20.,4,.6,21),1.5*gn(vUv,8.,31))*.55+.5,0.,1.);}`;
 const sc=new THREE.Scene(),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),me=new THREE.Mesh(new THREE.PlaneGeometry(2,2));me.frustumCulled=false;sc.add(me);
 const mk=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false});
 const u1={uSz:{value:1},uRg:{value:1},uK:{value:0},uFine:{value:0}},u2={uSz:u1.uSz,uRg:u1.uRg,uK:u1.uK,uA:{value:null},uS:{value:new THREE.Vector3()},uSoft:{value:.02},uN0:{value:1},uAx:{value:1}};
 const m1=mk(F1,u1),m2=mk(F2,u2),mn=mk(FN,u1);
 const RT=(n,mip,ty)=>new THREE.WebGLRenderTarget(n,n,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,depthBuffer:false,generateMipmaps:mip,
  minFilter:mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,anisotropy:ty||1});
 const run=(m,t)=>{const o=R.getRenderTarget(),x=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;me.material=m;R.setRenderTarget(t);R.render(sc,oc);R.setRenderTarget(o);R.shadowMap.autoUpdate=x};
 const SA=40,SM=2.6,SF=12,T={};let key='',st=null;
 const tile=(k,n,kind,size,range,fine,keep)=>{const a=RT(n,!!keep);u1.uSz.value=size;u1.uRg.value=range;u1.uK.value=kind;u1.uFine.value=fine;run(m1,a);
  if(!T[k]||T[k].width!==n){T[k]&&T[k].dispose();T[k]=RT(n,true,8)}u2.uA.value=a.texture;u2.uN0.value=n;run(m2,T[k]);
  if(keep){T[keep]&&T[keep].dispose();T[keep]=a}else a.dispose();return T[k].texture};
 // which grounds a world has: [main, second, soft edge of shadows]
 function make(ka,kb,sunRad,lost){const s=U.uSun.value,n=typeof Q!=='undefined'&&Q.tier<2?1024:2048,id=[ka,kb,s.x.toFixed(3),s.y.toFixed(3),n].join();if(id===key&&!lost)return;key=id;st=[ka,kb,sunRad];
  if(!T.nz||lost){T.nz=RT(256,true,4);run(mn,T.nz);U.uNZ.value=T.nz.texture}
  u2.uS.value.copy(s);u2.uSoft.value=Math.max(.05,sunRad*2.5);u2.uAx.value=ka===4?1.4:1; // under a hazy sky only hollows show the shape
  U.uTA.value=tile('a',n,ka,SA,1.6,0,'h');U.uTH.value=T.h.texture;U.uTB.value=tile('b',1024,kb,SA,1.6,0);U.uTM.value=tile('m',1024,ka,SM,.12,1);
  // steep faces: one tile for every world, 12 m wide. Its light comes from above, because it stands upright
  if(!T.f||lost){u2.uS.value.set(.35,.75,.8);u2.uSoft.value=.35;u2.uAx.value=1.3;U.uTF.value=tile('f',Q.tier>1?1024:512,12,SF,1.6,0)}}
 for(const k of['uTA','uTB','uTM','uTF','uTH','uNZ'])U[k]={value:null};
 return{make,SA,SM,run,mk,RT,redo(){if(st)make(...st,true)}}})();
