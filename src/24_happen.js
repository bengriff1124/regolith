// ===== What changes the land while you watch: fresh craters, rolling rocks and their trails, rain, shaking, survey flags =====
// A crater is a real dent: the same formula runs here (wheels, stones) and on the graphics chip (shape, slope, shadow, color).
Object.assign(U,{uCr:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,1,0))},uCq:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,1,1))},uCn:{value:0},uCf:{value:new THREE.Color()},
 uFl:{value:new THREE.Vector4(0,0,0,0)},uWt:{value:0},uDv:{value:new THREE.Vector4(0,0,1,0)}});
// uCr: place, radius, how far it has opened. uCq: number for its shape, age in seconds, gravity, seconds it takes to open
LANDFX.scar=`
#ifndef SCAR
#define SCAR
uniform highp vec4 uCr[4],uCq[4];
uniform highp int uCn;
float scar(vec2 w){float s=0.;for(int i=0;i<4;i++){if(i>=uCn)break;vec2 v=w-uCr[i].xy;float R=uCr[i].z,d=length(v)/R;if(d>3.3)continue;float p=uCq[i].x,a=d>1e-4?atan(v.y,v.x):0.;
 float e=d/(1.+.05*sin(a*2.+p)+.035*sin(a*3.+p*2.3)+.02*sin(a*7.+p*3.1));
 float b=R*(.26*pow(e,2.1)-.19),o=R*.074*pow(max(e,.6),-3.2)*(1.+.3*sin(a*11.+p*5.+e*3.)*smoothstep(1.,1.4,e))*(1.-smoothstep(2.3,3.1,e)),k=.04*R,m=max(k-abs(b-o),0.)/k;
 s+=(min(b,o)-m*m*k*.25)*uCr[i].w;}return s;}
#endif
`;
LANDFX.h=LANDFX.scar+LANDFX.h.replace('float hh(vec2 w){','float hh0(vec2 w){')+'\nfloat hh(vec2 w){return uCn>0?hh0(w)+scar(w):hh0(w);}\n';
LANDFX.hap=LANDFX.scar+`uniform highp vec4 uFl,uDv;
uniform highp vec3 uCf;
uniform highp float uWt,uT;
uniform highp sampler2D uTH;
// rings where drops fall into a puddle
vec2 drops(vec2 w,float t){vec2 i=floor(w),f=fract(w)-.5,s=vec2(0);float h=fract(sin(dot(i,vec2(12.99,78.23)))*43758.5),q=t*.55+h,n=floor(q),a=q-n;
 f-=vec2(fract(h*17.+n*.37),fract(h*31.+n*.71))*.5-.25;float r=length(f),x=(r-a*.42)*42.;return r>1e-3?f/r*cos(x)*exp(-x*x*.10)*(1.-a)*(1.-a):s;}
`;
// Runs in the ground's own shader, where the color c, the slope sl, the shade sh, the wetness and the roughness are known
LANDFX.ev=`
for(int i=0;i<4;i++){if(i>=uCn)break;vec4 C=uCr[i],Q=uCq[i];vec2 v=wp-C.xy;float d=length(v)/C.z;if(d>16.)continue;float a=d>1e-4?atan(v.y,v.x)/6.2831853+.5:0.,o=max(d-1.,0.);
 // thrown-out soil lies where it has already come down: farther places later, t = sqrt(2 x / g) at 45 degrees
 float n1=textureLod(uNZ,vec2(a*2.,Q.x*.13+d*.012),0.).y,n2=textureLod(uNZ,vec2(a*7.,Q.x*.31+d*.02),0.).x,t1=.7*Q.w+sqrt(2.*o*C.z/Q.z);
 float ray=smoothstep(.50,.66,n1*.62+n2*.38),k=max(exp(-o*1.5)*(.62+.6*n2),ray*exp(-o*.24)*.95);k*=smoothstep(t1,t1+.5,Q.y)*(1.-smoothstep(10.,16.,d));
 c=mix(c,uCf*(.62+.75*tn)*(.85+.3*n2),clamp(k,0.,.9)*(d<1.?.7:1.));
 if(d<3.4){float e=max(.03*C.z,dst*.0025),h0=scar(wp),hx=scar(wp+vec2(e,0.)),hz=scar(wp+vec2(0.,e)),el=uSun.y/length(uSun.xz),lt=1.;vec2 L=normalize(uSun.xz);
  sl=sl*mix(1.,.55,smoothstep(2.6,1.,d)*C.w)+vec2(h0-hx,h0-hz)/e+(textureLod(uNZ,wp/3.1,0.).xz-.5)*.5*smoothstep(2.4,.9,d)*C.w;
  for(int j=0;j<9;j++){float t=C.z*(.07+.035*float(j)*float(j)+.08*float(j));lt=min(lt,.5-(scar(wp+L*t)-h0-t*el)/(t*.03+.012*C.z));}sh*=clamp(lt,0.,1.);
  c*=1.-.38*C.w*max(0.,1.-d*d);}}
if(uDv.w>0.){vec2 L=normalize(uSun.xz),v=wp-uDv.xy;float al=-dot(v,L),y=al*uSun.y/length(uSun.xz),r=uDv.z*(1.+y*.02),p=dot(v,vec2(-L.y,L.x))/r;sh*=1.-.38*uDv.w*exp(-p*p)*smoothstep(-r,r,al)*(1.-smoothstep(50.,115.,y));}
if(uWt>0.){float ht=textureLod(uTH,(wp+uOf)/40.,1.5).a,lv=.464+.025*uWt+(z2.x-.5)*.07,pd=smoothstep(.010,-.006,ht-lv)*(1.-.7*smoothstep(12.,70.,dst))*smoothstep(.35,.7,uWt)*smoothstep(.995,.999,gn.y+.003),dm=clamp(uWt*1.3-(ht-.45)*1.2+(z2.z-.5)*.5,0.,1.)*min(1.,uWt*3.);
 c*=1.-.42*dm;gRf=mix(gRf,.52,dm*.8);c*=mix(1.,.34,pd);gRf=mix(gRf,.09,pd);wet=max(wet,max(pd,dm*.45));sl*=1.-pd;
 if(pd>0.){if(dst<16.)sl+=(drops(wp*2.3,uT)+drops(wp*3.1+7.3,uT*1.13+.4)*.7)*.16*pd*smoothstep(16.,5.,dst)*uWt;sh=mix(sh,1.,pd);
  vec3 pn=normalize(vec3(sl.x,1.,sl.y));float fr=.03+.97*pow(1.-max(dot(pn,vv),0.),5.);vec3 rd=reflect(-vv,pn);rd.y=abs(rd.y);totalEmissiveRadiance+=airLight(rd)*fr*pd;}}
if(uFl.w>0.){vec3 q=uFl.xyz-vWP;float r2=dot(q,q);totalEmissiveRadiance+=c*uFl.w*max(0.,dot(normalize(vec3(gn.x/gn.y+sl.x,1.,gn.z/gn.y+sl.y)),q/sqrt(r2)))/(r2+2.);}
`;

// The shaking of the ground, for the wheels and for the camera: many tones at once, never one clean wave
const Shake={a:0,t:0,n(t,k){return Math.sin(t*14.3+k)*.5+Math.sin(t*23.7+k*2.3+Math.sin(t*3.1)*1.5)*.34+Math.sin(t*38.9+k*4.1)*.2},
 cam(d){const t=U.uT.value,s=Math.min(1.2,shk),n=this.n;cam.position.x+=n(t,1)*s*.05;cam.position.y+=n(t,4)*s*.10;cam.position.z+=n(t,7)*s*.05;cam.rotateX(n(t,2)*s*.006);cam.rotateY(n(t,5)*s*.005);cam.rotateZ(n(t,9)*s*.009);shk*=Math.exp(-d*4)}};

// ----- fresh craters: the dent, the thrown-out soil and the blocks -----
const Scar=(()=>{const L=[],MAX=4,NB=46,h0=Land.h,o=new THREE.Object3D(),col=new THREE.Color(),v=new THREE.Vector3();
 const shape=(c,x,z)=>{const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz)/c.R;if(d>3.3)return 0;const p=c.p,a=Math.atan2(dz,dx),e=d/(1+.05*Math.sin(a*2+p)+.035*Math.sin(a*3+p*2.3)+.02*Math.sin(a*7+p*3.1)),R=c.R,
   b=R*(.26*Math.pow(e,2.1)-.19),q=R*.074*Math.pow(Math.max(e,.6),-3.2)*(1+.3*Math.sin(a*11+p*5+e*3)*smooth(1,1.4,e))*(1-smooth(2.3,3.1,e)),k=.04*R,m=Math.max(k-Math.abs(b-q),0)/k;return(Math.min(b,q)-m*m*k*.25)*c.k};
 Land.h=(x,z)=>{let y=h0(x,z);for(const c of L)y+=shape(c,x,z);return Shake.a>0?y+Shake.a*Shake.n(U.uT.value-(x+z)*.006,0):y};
 Land.nor=(x,z,o,e=1.6)=>{const h=Land.h;return o.set(h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)).normalize()};
 // old stones that lay where the crater is now are gone
 const taken=Land.taken=[]; // field rocks that a quake shook loose: they have their own body now
 Land.hit=(x,z)=>taken.some(q=>Math.abs(q[0]-x)<.02&&Math.abs(q[1]-z)<.02)||L.some(c=>Math.hypot(x-c.x,z-c.z)<c.R*1.15);
 // Every grain flies its own arc. The first ones, from the middle, are the fastest; the last ones just roll over the rim.
 // Speed at the start: .6 sqrt(g R) (x/R)^-2, about 45 degrees up (scaling law for craters in sand)
 const n=12000,g=new THREE.BufferGeometry(),A=new Float32Array(n*4),K=new Float32Array(n*3),r=rng(5);for(let i=0;i<n;i++){A.set([r(),r(),r(),r()],i*4);K[i*3]=i%2}
 g.setAttribute('position',new THREE.BufferAttribute(K,3));g.setAttribute('aR',new THREE.BufferAttribute(A,4));
 const u=Object.assign({},U,{eO:{value:new THREE.Vector4()},eQ:{value:new THREE.Vector4()},eS:{value:new THREE.Vector4()},eP:{value:600},eC:{value:new THREE.Color()}});
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:LANDFX.h+`attribute vec4 aR;uniform vec4 eO,eQ,eS;uniform float eP;uniform vec3 eC,uLit;uniform highp vec3 uSun;varying vec3 vL;varying float vO,vK;varying vec2 vS;
void main(){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;vO=0.;vL=vec3(0.);vK=position.x;vS=aR.xy;float R=eO.w,G=eQ.z,s=vK>.5?.42+.58*pow(aR.x,.55):.17+.83*pow(aR.x,.5),a=eQ.y-eQ.w*pow(s,3.2);if(a<0.)return;
 float az=aR.y*6.2831853;az+=.17*sin(az*7.+eQ.x)+.06*sin(az*19.+eQ.x*3.);float V=min(48.,.6*sqrt(G*R)/(s*s)*(1.+.2*sin(az*9.+eQ.x*5.))*(.95+.1*aR.z)),el=.82+.14*(aR.w-.5);
 vec3 dir=vec3(cos(az),0.,sin(az)),p=eO.xyz+dir*(s*R*.8+cos(el)*V*a);p.y+=sin(el)*V*a-.5*G*a*a+.1;if(a>.25&&p.y<hh(p.xz))return;
 vec4 q=viewMatrix*vec4(p,1.);float d=-q.z;if(d<.5)return;float r,px;
 if(vK>.5){r=(.09+.08*aR.z)*R*(.5+min(a,4.)*.55);vO=.085/(1.+a*.42)*smoothstep(0.,.12,a)*smoothstep(4.,30.,d);px=r*eP/d;}
 else{r=.02+.10*pow(aR.w,14.);px=r*eP/d;vO=min(1.,px*px/2.2+.16);px=max(px,1.5);}
 vO*=smoothstep(1.,6.,d);float mu=dot(normalize(p-cameraPosition),uSun),lit=smoothstep(-.6,1.2,p.y-(eS.x+dot(eS.yz,p.xz-eO.xz)));
 vL=eC*uLit*(1.05+.6*mu*mu)*(.07+.93*lit);if(vK<.5&&s<.42)vL+=vec3(5.,1.5,.28)*exp(-a*2.6)*step(.45,aR.z); // melted drops glow, and cool in a second
 gl_PointSize=min(px,220.);gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform highp sampler2D uNZ;varying vec3 vL;varying float vO,vK;varying vec2 vS;void main(){vec2 c=gl_PointCoord*2.-1.;float d=dot(c,c);if(d>1.||vO<=0.)discard;
 float o=vK>.5?(1.-d)*(1.-d)*(.7+.6*texture2D(uNZ,gl_PointCoord*.16+vS*7.).z):smoothstep(1.,.55,d*(1.+.5*sin(atan(c.y,c.x)*3.+vS.x*60.)));gl_FragColor=vec4(vL,min(1.,vO*o));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});m.vertexShader=LANDFX.uniq(m.vertexShader);
 const P=new THREE.Points(g,m);P.frustumCulled=false;P.renderOrder=4;P.visible=false;scene.add(P);
 // the flash: a hot point for a tenth of a second, with the glare it makes inside a lens
 const fu={fI:{value:0},fP:{value:new THREE.Vector3()}},F=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:fu,
  vertexShader:'varying vec2 q;uniform vec3 fP;void main(){vec4 e=viewMatrix*vec4(fP,1.);float s=min(34.,-e.z*.6);q=position.xy*s;e.xy+=q;gl_Position=projectionMatrix*e;}',
  fragmentShader:`varying vec2 q;uniform float fI;void main(){float r=length(q),b=smoothstep(34.,4.,r),s=.6+.4*cos(atan(q.y,q.x)*6.+.4);gl_FragColor=vec4((vec3(1.,.93,.82)*(50.*exp(-r*r*1.6)+2.2*exp(-r*.55)*s)+vec3(1.,.8,.6)*.16*exp(-r*.13))*fI*b,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));F.frustumCulled=false;F.renderOrder=20;F.visible=false;scene.add(F);
 let B=null,fl=0,act=null;
 const blocks=()=>{if(B)return B;B=new THREE.InstancedMesh(Rocks.rockGeo(31,3,'sharp'),RockFX.make(),MAX*NB);B.castShadow=B.receiveShadow=true;B.frustumCulled=false;B.count=0;for(let i=0;i<MAX*NB;i++)B.setColorAt(i,col.set('#fff'));scene.add(B);return B};
 function put(c,i){const a=U.uT.value-c.t0,b=c.B[i],f=clamp(a/b.T),t=f*b.T;o.position.set(c.x+b.sx*lerp(b.r0,b.r1,f),0,c.z+b.sz*lerp(b.r0,b.r1,f));
  const y1=f<1?b.y1:Land.h(o.position.x,o.position.z);o.position.y=f<1?b.y0+((b.y1-b.y0)/b.T+.5*c.g*b.T)*t-.5*c.g*t*t:y1+b.s*.22;const w=t*b.w;o.rotation.set(b.a+w,b.a*3,b.a*2+w*.6);o.scale.setScalar(a<b.t?0.001:b.s);o.updateMatrix();B.setMatrixAt(c.slot*NB+i,o.matrix)}
 const sync=()=>{U.uCn.value=L.length;L.forEach((c,i)=>{U.uCr.value[i].set(c.x,c.z,c.R,c.k);U.uCq.value[i].set(c.p,c.age,c.g,c.T)})};
 const free=(x,z,R)=>!(G.pois||[]).some(p=>Math.hypot(p.x-x,p.z-z)<R*2.2+3)&&!(G.marks||[]).some(q=>!q.dir&&Math.hypot(q.x-x,q.z-z)<(q.solid||4)+R*2.2)&&!L.some(c=>Math.hypot(c.x-x,c.z-z)<(c.R+R)*2)&&Math.hypot(x,z)>50;
 function hit(x,z,R){if(L.length>=MAX)L.shift();blocks();const gr=G.w.g,used=L.map(c=>c.slot),c={x,z,R,g:gr,k:0,p:Math.random()*6,age:0,T:.8*Math.sqrt(R/gr)+.15,t0:U.uT.value,slot:[0,1,2,3].find(i=>!used.includes(i)),B:[],rest:0,flat:0};
  const y=h0(x,z),pal=STONE[G.w.id]||STONE.moon;
  for(let i=0;i<NB;i++){const u=Math.random(),far=1.05+2.6*u*u*u+.5*Math.random(),a=Math.random()*TAU,s=.10*Math.pow(Math.random()*.985+.015,-.42)*(far>2?.8:1)*(G.w.kind===3?1.15:1),r0=R*(.5+.35*Math.random()),r1=R*far;
   const b={sx:Math.cos(a),sz:Math.sin(a),r0,r1,s,a:Math.random()*6,w:(Math.random()-.5)*7,t:.05,T:Math.sqrt(2*(r1-r0)/gr)*(1+.15*Math.random())};b.y0=y;b.y1=0;c.B.push(b);B.setColorAt(c.slot*NB+i,col.set(pal[i%3]).multiplyScalar(1.05+.35*Math.random()))}
  L.push(c);c.k=1;for(const b of c.B)b.y1=Land.h(x+b.sx*b.r1,z+b.sz*b.r1)+b.s*.22;c.k=0;B.instanceColor.needsUpdate=true;B.count=MAX*NB;
  for(let i=0;i<MAX*NB;i++)if(!L.some(q=>q.slot===(i/NB|0))){o.scale.setScalar(0);o.updateMatrix();B.setMatrixAt(i,o.matrix)}
  act=c;fl=0;u.eO.value.set(x,y,z,R);u.eC.value.set((GROUND[G.w.id]||GROUND.moon)[1]);U.uCf.value.set((GROUND[G.w.id]||GROUND.moon)[1]).multiplyScalar(G.w.kind===3?1.12:1.22);
  // how high the shade of the hills reaches here, so that the soil lights up where it climbs into the sun
  const S=U.uSun.value,l=Math.hypot(S.x,S.z),te=S.y/l,top=(X,Z)=>{let q=-1e9;for(let d=6;d<1400;d*=1.18)q=Math.max(q,h0(X+S.x/l*d,Z+S.z/l*d)-d*te);return q},t0=top(x,z);
  u.eS.value.set(t0,clamp((top(x+30,z)-t0)/30,-1,1),clamp((top(x,z+30)-t0)/30,-1,1),0);
  fu.fP.value.set(x,y+R*.12,z);U.uFl.value.set(x,y+R*.3,z,0);P.visible=true;sync();return c}
 function step(d){const t=U.uT.value;let ch=0;for(const c of L){c.age=t-c.t0;if(c.age<20)ch=1;const k=clamp(c.age/c.T);c.k=1-Math.pow(1-k,2.4);
   if(!c.flat&&k>.5){c.flat=1;Rocks.move(cam.position.x,cam.position.z,true)}if(c.rest<1){let all=1;for(let i=0;i<NB;i++){put(c,i);if(c.age<c.B[i].T)all=0}c.rest=all;B.instanceMatrix.needsUpdate=true}}
  if(ch)sync();
  if(act){const a=act.age;u.eQ.value.set(act.p,a,act.g,act.T);u.eP.value=innerHeight*R.getPixelRatio()/Math.tan(cam.fov*DEG/2);g.setDrawRange(0,[2400,6000,n][Q.tier]);
   const s=(calm?.25:1)*(Q.tier?1:.3)*Math.min(1,a/.02)*(Math.exp(-a/.085)+.05*Math.exp(-a/.5));fu.fI.value=s;F.visible=s>.003;U.uFl.value.w=s>.003?s*2600:0;if(a>26||a*act.g>70){P.visible=false;F.visible=false;U.uFl.value.w=0;act=null}}}
 function clear(){L.length=0;taken.length=0;act=null;P.visible=F.visible=false;U.uFl.value.w=0;if(B)B.count=0;sync()}
 // draws everything once with nothing in it, so that the graphics chip has it ready before the first flash
 const warm=v=>{if(act)return;if(v){blocks();u.eQ.value.set(0,-9,1,1);fu.fI.value=0;g.setDrawRange(0,3)}P.visible=F.visible=!!v};
 return{hit,step,clear,free,warm,L}})();

// ----- the trail a rolling rock presses into soft ground, like the ones photographed on the Moon and on Mars -----
const Trails=(()=>{const n=420,g=new THREE.BufferGeometry(),p=new Float32Array(n*12),q=new Float32Array(n*16),ix=[];for(let i=0;i<n;i++){const b=i*4;ix.push(b,b+1,b+2,b+1,b+3,b+2)}
 const pa=new THREE.BufferAttribute(p,3),qa=new THREE.BufferAttribute(q,4);g.setAttribute('position',pa);g.setAttribute('tU',qa);g.setIndex(ix);
 const u={uN:U.uN,uSun:U.uSun,uNZ:U.uNZ,tA:{value:.1},tK:{value:1}},m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:u,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.DstColorFactor,blendDst:THREE.SrcColorFactor,
  vertexShader:'attribute vec4 tU;varying vec4 vT;varying vec3 vW;void main(){vT=tU;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform highp sampler2D uN,uNZ;uniform highp vec3 uSun;uniform float tA,tK;varying vec4 vT;varying vec3 vW;
float H(vec2 q,float w){vec4 z=texture2D(uNZ,q*.45);float x=abs(q.x)/w+(z.y-.5)*.35,k=.75+.5*smoothstep(.3,.7,texture2D(uNZ,vec2(.3,q.y*.19/w)).x);
 return w*(-.20*k*smoothstep(.86,.42,x)+.07*exp(-pow((x-.98)/.14,2.))+(z.z-.5)*.10*smoothstep(1.25,.8,x));}
void main(){vec2 q=vT.xy;float w=vT.w,e=.02*w+length(vW-cameraPosition)*.0008,h=H(q,w),hx=H(q+vec2(e,0.),w)-h,hy=H(q+vec2(0.,e),w)-h;
 vec3 px=dFdx(vW),py=dFdy(vW);float a=dFdx(vT.x),b=dFdy(vT.x),c=dFdx(vT.y),d=dFdy(vT.y),D=a*d-b*c;if(abs(D)<1e-12)discard;vec3 X=normalize((px*d-py*c)/D),Y=normalize((py*a-px*b)/D);
 vec4 t=texture2D(uN,vW.xz/4096.+.5/1024.);vec3 N;N.xz=t.rg*2.-1.;N.y=sqrt(max(.05,1.-dot(N.xz,N.xz)));vec3 M=normalize(N-(X*hx+Y*hy)/e);
 float l0=max(dot(N,uSun),0.)*t.b,l1=max(dot(M,uSun),0.)*t.b,r=(l1+tA)/(l0+tA)*mix(1.,.84,smoothstep(.9,.4,abs(q.x)/w)),o=tK*vT.z*smoothstep(1.38,1.05,abs(q.x)/w);
 gl_FragColor=vec4(vec3(mix(1.,clamp(r,.3,1.45),o)*.5),1.);}`});
 const M=new THREE.Mesh(g,m);M.frustumCulled=false;M.renderOrder=1;scene.add(M);let i=0;
 // s: this rock's own memory. w: half width of the groove
 return{clear(){p.fill(0);pa.needsUpdate=true},put(s,x,z,w,on){const L=s.L;if(!on){s.off=(s.off||0)+1;if(s.off>3)s.L=null;return}s.off=0;if(!L){s.L={x,z,v:s.v||0,e:null,a:0};return}const dx=x-L.x,dz=z-L.z,d=Math.hypot(dx,dz);if(d<.35)return;if(d>4){s.L=null;return}
   const k=w*1.4,nx=-dz/d*k,nz=dx/d*k,E=[x-nx,z-nz,x+nx,z+nz],e=L.e||[L.x-nx,L.z-nz,L.x+nx,L.z+nz],v1=L.v+d,b=i++%n;
   [[e[0],e[1],-k,L.v,L.a],[e[2],e[3],k,L.v,L.a],[E[0],E[1],-k,v1,1],[E[2],E[3],k,v1,1]].forEach((c,j)=>{p.set([c[0],Land.h(c[0],c[1])+.035,c[1]],b*12+j*3);q.set([c[2],c[3],c[4],w],b*16+j*4)});
   s.v=v1;s.L={x,z,v:v1,e:E,a:1};pa.needsUpdate=qa.needsUpdate=true;u.tK.value=[1,1,.35,.35,.9][G.w.kind];u.tA.value=clamp(hemi.intensity/Math.max(.3,sun.intensity)*.6,.02,1.5)}}})();

// ----- a stone that rolls, hops, slides and comes to rest by itself: a solid body that touches the ground at its lowest corner -----
const Tumble=(()=>{const V3=THREE.Vector3,r=new V3(),n=new V3(),t=new V3(),a=new V3(),b=new V3(),low=new V3(),dq=new THREE.Quaternion(),hull=new Map();
 // the 60 corners that stick out most
 const corners=g=>{let H=hull.get(g);if(H)return H;H=[];const P=g.attributes.position;for(let i=0;i<60;i++){const y=1-2*(i+.5)/60,s=Math.sqrt(1-y*y),f=i*2.39996,x=Math.cos(f)*s,z=Math.sin(f)*s;let k=0,m=-9;for(let j=0;j<P.count;j++){const q=P.getX(j)*x+P.getY(j)*y+P.getZ(j)*z;if(q>m){m=q;k=j}}H.push(new V3().fromBufferAttribute(P,k))}hull.set(g,H);return H};
 // B.hold: still stuck in the soil. B.push: seconds left in which the strong waves drive it on, at up to V along kx, kz
 return{make(m){const s=m.scale.x,B={m,s,p:m.position,v:new V3(),w:new V3(),hold:1,push:0,V:0,kx:0,kz:0,sp:0,x0:m.position.clone(),q0:m.quaternion.clone(),H:corners(m.geometry).map(q=>q.clone().multiply(m.scale)),I:.4*s*s*.85,tr:{},on:0,rest:0,puff:0};return B},
  // soil runs off the top while it rocks in its hollow
  rattle(B,d,k){const t=U.uT.value,a=k*.05;B.p.copy(B.x0);B.p.y+=Math.abs(Shake.n(t,B.s*9))*k*.02;dq.set(Shake.n(t,B.s*5)*a,0,Shake.n(t,B.s*7)*a,1).normalize();B.m.quaternion.copy(B.q0).premultiply(dq);
   if(Math.random()<d*22*k){const f=Math.random()*TAU,c=Math.cos(f),e=Math.sin(f);Dust.put(B.p.x+c*B.s*.75,B.p.y+B.s*(.1+.5*Math.random()),B.p.z+e*B.s*.75,c*(.3+Math.random()*.5),.15+.3*Math.random(),e*(.3+Math.random()*.5),.14+B.s*.22,.6)}},
  free(B,vx,vz,T){B.hold=0;B.push=T;B.age=0;B.V=Math.hypot(vx,vz);B.kx=vx/B.V;B.kz=vz/B.V;B.tr={};for(let i=0;i<9;i++){const f=i*.7;Dust.put(B.p.x+Math.cos(f)*B.s,B.p.y-B.s*.1,B.p.z+Math.sin(f)*B.s,Math.cos(f)*.7+vx*.12,.5+Math.random()*.9,Math.sin(f)*.7+vz*.12,.2+B.s*.3,.6)}},
  step(B,d){if(B.hold||B.rest>.6)return;const g=G.w.g,so=soilOf(),N=Math.max(1,Math.ceil(d/.005)),h=d/N,p=B.p,v=B.v,w=B.w,Q0=B.m.quaternion,drag=.09*(G.w.rho||0)/1000/B.s;let on=0,kick=0;
   for(let k=0;k<N;k++){v.y-=g*h;if(B.push>0){B.push-=h;B.age+=h;if(v.x*B.kx+v.z*B.kz<B.V){const a=(B.V/.9+.8*g)*h;v.x+=B.kx*a;v.z+=B.kz*a;w.x+=B.kz*a/B.s;w.z-=B.kx*a/B.s}}v.multiplyScalar(1-Math.min(.3,drag*v.length()*h));p.addScaledVector(v,h);dq.set(w.x*h/2,w.y*h/2,w.z*h/2,1);Q0.premultiply(dq).normalize();if(k%4===0){Land.nor(p.x,p.z,n,.7);B.gy=Land.h(p.x,p.z);B.gx=p.x;B.gz=p.z}
    const gd=(p.x-B.gx)*n.x+(p.y-B.gy)*n.y+(p.z-B.gz)*n.z;if(gd>B.s*1.5)continue;let m=1e9;for(const c of B.H){r.copy(c).applyQuaternion(Q0);const q=r.dot(n);if(q<m){m=q;low.copy(r)}}
    const pen=-(gd+m)-so.sink*1.2;if(pen<0)continue;on=1;p.addScaledVector(n,B.push>0&&B.age<.9?Math.min(pen,h*B.s*1.3):pen);t.crossVectors(w,low).add(v);const vn=t.dot(n);if(vn>=0)continue;kick=Math.max(kick,-vn);
    a.crossVectors(low,n);const jn=-(1+(vn<-.8?.28:0))*vn/(1+a.lengthSq()/B.I);t.addScaledVector(n,-vn);const vt=t.length();b.copy(n).multiplyScalar(jn);
    if(vt>1e-4){t.multiplyScalar(1/vt);a.crossVectors(low,t);b.addScaledVector(t,-Math.min(.75*jn,vt/(1+a.lengthSq()/B.I)))}v.add(b);w.addScaledVector(a.crossVectors(low,b),1/B.I);
    // soft ground takes a little speed at every moment of contact
    const V=v.length(),c=Math.max(0,1-(so.rr*.9*g*h)/Math.max(V,.05));v.multiplyScalar(c);w.multiplyScalar(c*(1-h*.25))}
   B.on=on;B.kick=kick;B.sp=Math.hypot(v.x,v.z);if(B.sp<.25&&w.length()<.4&&on)B.rest+=d;else B.rest=0;
   Trails.put(B.tr,p.x,p.z,B.s*.62,p.y-Land.h(p.x,p.z)<B.s*1.05&&B.sp>.25);
   if(on&&B.sp>1){B.puff+=B.sp*d;if(B.puff>.45||kick>1.2){B.puff=0;for(let i=0;i<3;i++)Dust.put(p.x+(Math.random()-.5)*B.s,B.gy+.08,p.z+(Math.random()-.5)*B.s,v.x*.35+(Math.random()-.5)*1.5,.5+Math.min(2,kick)*.6+Math.random(),v.z*.35+(Math.random()-.5)*1.5,.16+B.s*.28,.5)}}}}})();

// ----- methane rain. Each drop hangs in the world and falls at 1.6 m/s; a camera that moves sees it as a short streak -----
const Rain=(()=>{const n=3600,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);const A=new Float32Array(n*4),r=rng(8);for(let i=0;i<n*4;i++)A[i]=r();g.setAttribute('aR',new THREE.InstancedBufferAttribute(A,4));
 const u=Object.assign({},U,{rV:{value:new THREE.Vector3()},rA:{value:0},rP:{value:900}}),m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:LANDFX.h+`attribute vec4 aR;uniform vec3 rV;uniform float rA,rP;uniform highp float uT;varying vec2 vQ;varying float vA,vS;
void main(){vec3 B=vec3(17.,10.,17.),v=vec3(.3,-1.6*(.86+.2*aR.w),.12);vec3 p=mod(aR.xyz*B+v*uT-cameraPosition+B*.5,B)-B*.5+cameraPosition;gl_Position=vec4(2.,2.,2.,1.);vA=0.;vS=0.;vQ=position.xy;if(p.y<hh(p.xz))return;
 vec4 a=viewMatrix*vec4(p,1.),b=a+viewMatrix*vec4((v-rV)*.018,0.);if(max(a.z,b.z)>-.35)return;float d=-a.z,rr=.0032+.0018*aR.w,w=max(rr,.95*d/rP);vec2 s=b.xy/-b.z*d-a.xy;float l=length(s);vec2 x=l>1e-5?s/l:vec2(0.,1.),y=vec2(-x.y,x.x);
 a.xy+=x*(l*(.5+.5*position.x)+w*position.x)+y*w*position.y;vS=l/(w+l);vA=rA*min(1.,rr*rr/(w*w)*2.2)*(rr/(rr+l*.22))*smoothstep(.35,1.2,d)*smoothstep(8.4,6.,length(p-cameraPosition));gl_Position=projectionMatrix*a;}`,
  fragmentShader:HAZE+`varying vec2 vQ;varying float vA,vS;void main(){float r=dot(vQ,vQ);if(r>1.||vA<=0.)discard;
 // a drop is a small lens: it shows the bright sky upside down, with a dark edge
 vec3 c=(uHzO*.55+uHzT*.9)*mix(mix(.45,1.7,smoothstep(.5,-.6,vQ.y)),1.35,vS);gl_FragColor=vec4(c,min(1.,vA*1.25)*smoothstep(1.,.55,r));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});m.vertexShader=LANDFX.uniq(m.vertexShader);const M=new THREE.Mesh(g,m);M.frustumCulled=false;M.renderOrder=5;M.visible=false;scene.add(M);
 let k=0,wet=0,base=null;const last=new THREE.Vector3(),v=new THREE.Vector3();
 const light=f=>{if(!base)return;for(const[c,o]of base)c.copy(o).multiplyScalar(f)};
 return{get wet(){return wet},step(d,on,warm=0){k=clamp(k+(on?d/3:-d/4));wet=clamp(wet+(on?d/11:-d/90));U.uWt.value=wet;M.visible=k>0||warm>0;if(warm)g.instanceCount=1;if(d>0){v.copy(cam.position).sub(last).divideScalar(d);if(v.length()>40)v.set(0,0,0);u.rV.value.lerp(v,.5);last.copy(cam.position)}
   if(k>0){if(!base)base=[U.uHzT,U.uHzO,U.uHzW,U.uHzN,U.uHk,hemi,sun].map(o=>{const c=o.value||o.color;return[c,c.clone()]});light(1-.24*k);g.instanceCount=[900,2000,n][Q.tier];u.rA.value=k;u.rP.value=innerHeight*R.getPixelRatio()/(2*Math.tan(cam.fov*DEG/2))}else if(base){light(1);base=null}},
  clear(){if(base){light(1);base=null}k=wet=0;U.uWt.value=0;M.visible=false}}})();

// ----- survey flags with a small lamp: how geologists mark a stone, and how you find it from far away, even in the shade -----
const Flags=(()=>{let geo=null,mat=null;const n=24,P=new Float32Array(n*3),lg=new THREE.BufferGeometry(),la=new THREE.BufferAttribute(P,3);la.setUsage(THREE.DynamicDrawUsage);lg.setAttribute('position',la);
 const lu={uT:U.uT,lP:{value:900}},lm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:lu,
  vertexShader:'uniform float uT,lP;varying float vB,vP;void main(){vec4 q=viewMatrix*vec4(position,1.);float d=-q.z,t=fract(uT*.8+position.x*.173);vB=.35+1.9*exp(-t*7.);vP=max(5.,.16*lP/max(d,.3));gl_PointSize=min(vP,46.);gl_Position=projectionMatrix*q;}',
  fragmentShader:`varying float vB,vP;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vec3(.75,1.,.42)*(5.*smoothstep(.34,.1,r)+.30*(1.-r)*(1.-r))*vB,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}),L=new THREE.Points(lg,lm);L.frustumCulled=false;L.renderOrder=6;scene.add(L);const all=new Set(),tip=new THREE.Vector3();
 function build(){const parts=[],add=(g,c,x,y,z)=>{g=g.toNonIndexed();g.translate(x,y,z);g.deleteAttribute('uv');const q=new THREE.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=q.r;a[i+1]=q.g;a[i+2]=q.b}g.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push(g)};
  add(new THREE.CylinderGeometry(.009,.011,1.5,6),'#b9bcc0',0,.55,0);add(new THREE.CylinderGeometry(.006,.006,.44,5).rotateZ(Math.PI/2),'#b9bcc0',.22,1.27,0);add(new THREE.CylinderGeometry(.022,.026,.05,8),'#33363a',0,1.31,0);
  const f=new THREE.PlaneGeometry(.42,.28,10,4),p=f.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+.21;p.setZ(i,Math.sin(x*15+p.getY(i)*5)*.022*(x/.42))}f.computeVertexNormals();add(f,'#c6f21c',.21,1.13,0);
  let N=0;for(const g of parts)N+=g.attributes.position.count;const G1=new THREE.BufferGeometry();for(const k of['position','normal','color']){const a=new Float32Array(N*3);let o=0;for(const g of parts){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}G1.setAttribute(k,new THREE.BufferAttribute(a,3))}geo=G1;
  mat=onLand(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,side:THREE.DoubleSide,emissive:'#c6f21c',emissiveIntensity:.05}));lightUp(mat)}
 return{make(x,z,yaw=.6){if(!geo)build();const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.scale.setScalar(1.25);m.position.set(x,Land.h(x,z),z);m.rotation.set((hash2(x*9|0,z*9|0)-.5)*.12,yaw,(hash2(z*9|0,x*9|0)-.5)*.12);m.userData.y=yaw;all.add(m);return m},
  step(){let i=0;const w=G.w,q=.5*(w.rho||0)*(w.wind||0)**2,f=Math.min(.35,q*.03),t=U.uT.value;for(const m of all){if(!m.parent){all.delete(m);continue}if(f>.01)m.rotation.y=m.userData.y+Math.sin(t*2.3+m.position.x)*f+Math.sin(t*5.1+m.position.z)*f*.4;m.updateMatrixWorld();if(i<n){tip.set(0,1.36,0).applyMatrix4(m.matrixWorld).toArray(P,i*3);i++}}la.needsUpdate=true;lg.setDrawRange(0,i);L.visible=i>0;lu.lP.value=innerHeight*R.getPixelRatio()/Math.tan(cam.fov*DEG/2)*.5}}})();

// A thin guide light over a place to visit, like the one over your target. It fades away as you get near, so that you see the place itself
function guideLight(c,near=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,24,10,1,true).translate(0,12,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{gC:{value:new THREE.Color(c)},gN:{value:near}},
 vertexShader:'uniform float gN;varying float y,k;void main(){y=uv.y;vec3 o=modelMatrix[3].xyz;float d=distance(o,cameraPosition);k=mix(gN,1.,smoothstep(16.,42.,d));vec3 p=o+vec3(position.x,0.,position.z)*(.012+d*.0022)+vec3(0.,position.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
 fragmentShader:'varying float y,k;uniform vec3 gC;void main(){gl_FragColor=vec4(gC*1.3,(1.-y)*.5*k);}'}));m.frustumCulled=false;m.renderOrder=5;return m}
