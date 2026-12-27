// ===== The ground, the sky and the rocks =====
// The land is a 1024 x 1024 height map, 4 m per step, that repeats every 4096 m. Land.h(x,z) is the ground everyone stands on.
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.autoClear=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(58,1,.15,14000),sun=new THREE.DirectionalLight('#fff',3),hemi=new THREE.HemisphereLight('#fff','#777',.5);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const c=sun.shadow.camera;c.left=c.bottom=-46;c.right=c.top=46;c.near=1;c.far=420}sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;
scene.add(sun,sun.target,hemi);
const U={uH:{value:null},uN:{value:null},uK:{value:0},uC1:{value:new THREE.Color()},uC2:{value:new THREE.Color()},uC3:{value:new THREE.Color()},uT:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uLake:{value:-1e4},uDet:{value:1}};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);i=mod(i,1024.);vec2 j=mod(i+1.,1024.);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(vec2(j.x,i.y)),f.x),mix(h21(vec2(i.x,j.y)),h21(j),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;

const Land=(()=>{
 const N=1024,M=N-1,C=4,P=N*C,H=new Float32Array(N*N),SH=new Float32Array(512*512);let lake=-1e4,cur='';
 // smooth noise that repeats after `per` cells
 const gn=(x,y,per,s)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10),m=(a)=>((a%per)+per)%per,
  g=(i,j,dx,dy)=>{const a=hash2(m(i),m(j),s)*TAU;return Math.cos(a)*dx+Math.sin(a)*dy};
  return lerp(lerp(g(x0,y0,fx,fy),g(x0+1,y0,fx-1,fy),u),lerp(g(x0,y0+1,fx,fy-1),g(x0+1,y0+1,fx-1,fy-1),u),v)*1.5};
 const layer=(per,amp,seed,f)=>{ // big, slow shapes are worked out on a coarser grid and then smoothed
  const step=per<=16?8:per<=64?2:1,n=N/step,T=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const v=gn(i/n*per,j/n*per,per,seed);T[j*n+i]=(f?f(v):v)*amp}
  if(step===1){for(let i=0;i<N*N;i++)H[i]+=T[i];return}
  for(let j=0;j<N;j++){const y=j/step,y0=y|0,fy=y-y0,y1=(y0+1)%n;for(let i=0;i<N;i++){const x=i/step,x0=x|0,fx=x-x0,x1=(x0+1)%n;H[j*N+i]+=(T[y0*n+x0]*(1-fx)+T[y0*n+x1]*fx)*(1-fy)+(T[y1*n+x0]*(1-fx)+T[y1*n+x1]*fx)*fy}}};
 const stamp=(cx,cz,rad,f)=>{const R0=Math.ceil(rad/C),ci=Math.round(cx/C),cj=Math.round(cz/C);for(let j=-R0;j<=R0;j++)for(let i=-R0;i<=R0;i++){const d=Math.hypot(i,j)*C/rad;if(d<1){const k=((cj+j)&M)*N+((ci+i)&M);H[k]=f(H[k],d,i*C,j*C)}}};
 const crater=(x,z,r,dp)=>stamp(x,z,r*1.9,(h,d)=>{d*=1.9;return h+(d<1?(d*d-1)*dp+dp*.22:dp*.22*Math.pow(clamp((1.9-d)/.9),3))});
 const h=(x,z)=>{x/=C;z/=C;const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,a=i&M,b=j&M,c=i+1&M,d=j+1&M;return(H[b*N+a]*(1-f)+H[b*N+c]*f)*(1-g)+(H[d*N+a]*(1-f)+H[d*N+c]*f)*g};
 const nor=(x,z,o,e=1.6)=>o.set(h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)).normalize();
 const shade=(x,z)=>SH[(Math.floor(z/8)&511)*512+(Math.floor(x/8)&511)];
 function make(w,site,sd){const s=w.sites[site],r=rng(s.seed);H.fill(0);
  layer(4,s.amp*2.2,s.seed);layer(8,s.amp*1.3,s.seed+1);layer(24,s.amp*.55,s.seed+2,w.kind===3?v=>-Math.abs(v)*1.6:null);layer(64,s.amp*.16,s.seed+3);layer(200,Math.min(1.7,s.amp*.045),s.seed+4);
  if(s.dunes)for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/N,v=j/N,q=u*40+Math.sin(v*TAU*3)*.7+Math.sin(v*TAU*7+u*TAU*2)*.25,f=q-Math.floor(q);H[j*N+i]+=s.dunes*3.4*(f<.72?smooth(0,.72,f):1-smooth(.72,1,f))}
  if(w.kind===3)for(let n=0;n<9;n++){const a=Math.round(r()*3-1.5),b=r(),wd=.004+r()*.004;for(let j=0;j<N;j++)for(let i=0;i<N;i++){let d=i/N-(a*j/N+b)+Math.sin(j/N*TAU*2+n)*.012;d-=Math.round(d);d=Math.abs(d);if(d<wd*2){const t=d/wd;H[j*N+i]+=7*(Math.exp(-((t-.7)**2)*9)-.5*Math.exp(-t*t*12))}}} // double ridges
  const big=w.kind?1:1.25;for(let n=0;n<s.craters;n++){const R0=Math.min(260,9/Math.pow(r()*.995+.005,.62))*big,x=r()*P,z=r()*P;if(Math.min(x,P-x)<R0*2+60&&Math.min(z,P-z)<R0*2+60)continue;crater(x,z,R0,R0*(w.kind===4?.08:.17))}
  // a level place to land and set off from
  let m=0;for(let a=0;a<12;a++)m+=h(Math.cos(a)*40,Math.sin(a)*40)/12;stamp(0,0,120,(q,d)=>lerp(m,q,smooth(.35,1,d)));
  stamp(-84,-76,100,(q,d)=>lerp(m,q,smooth(.55,1,d))); // and one for a settlement
  const place=(d,a)=>[Math.sin(a)*d,-Math.cos(a)*d];sd.feat=[];
  if(s.pit){const[x,z]=place(420,.5);stamp(x,z,64,(q,d)=>q-55*(1-smooth(.55,.7,d))+2*smooth(.5,.72,d)*(1-smooth(.72,1,d)));sd.feat.push({k:'pit',x,z,r:44,y:4})}
  if(s.butte)for(const[a,d,R0,t]of[[-.45,560,120,46],[.9,840,170,64]]){const[x,z]=place(d,a),b=h(x,z);stamp(x,z,R0,(q,e,i,j)=>{const w0=e+gn(i/28,j/28,1e4,5)*.12+gn(i/9,j/9,1e4,6)*.03;const st=(1-smooth(.42,.9,w0));return q+t*(Math.floor(st*6)/6+smooth(.55,1,st*6%1)/6)});sd.feat.push({k:'butte',x,z,r:R0*.7,y:t*.5})}
  if(w.kind===2){const[x,z]=place(620,-.6);stamp(x,z,150,(q,d)=>q+26*(1-smooth(.62,.97,d)));sd.feat.push({k:'dome',x,z,r:120,y:14})}
  {const[x,z]=place(700,2.4);const b=70;stamp(x,z,190,(q,d,i,j)=>q+b*Math.pow(1-smooth(0,1,d),1.4)*(.75+.4*gn(i/50,j/50,1e4,9)));sd.feat.push({k:'ridge',x,z,r:110,y:b*.6})}
  lake=-1e4;if(s.lake){const[x,z]=place(620,.25);lake=m-3.2;stamp(x,z,520,(q,d)=>lerp(m-15,q,smooth(.45,.98,d)));sd.feat.push({k:w.star?'sea':'shore',x,z:z+330,r:120,y:0})}
  sd.lake=lake;bake(w);up(w)}
 function bake(w){const el=w.sunEl*DEG,ax=-.86,az=.42,L=Math.hypot(ax,az),t=Math.tan(el);U.uSun.value.set(ax/L*Math.cos(el),Math.sin(el),az/L*Math.cos(el));const sx=U.uSun.value.x/Math.cos(el),sz=U.uSun.value.z/Math.cos(el);
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){const x=i*2,y=j*2,h0=H[y*N+x]+.5;let q=1;for(let d=8,n=0;n<20;n++,d*=1.24){const a=(Math.round(x+sx*d/C)&M),b=(Math.round(y+sz*d/C)&M);q=Math.min(q,(h0+d*t-H[b*N+a])/(d*.045)+.5);if(q<=0){q=0;break}}SH[j*512+i]=w.kind===2||w.kind===4?.6+.4*q:q}}
 let tH,tN;function up(w){if(!tH){tH=new THREE.DataTexture(H,N,N,THREE.RedFormat,THREE.FloatType);tH.wrapS=tH.wrapT=THREE.RepeatWrapping;const D=new Uint8Array(N*N*4);tN=new THREE.DataTexture(D,N,N,THREE.RGBAFormat);tN.wrapS=tN.wrapT=THREE.RepeatWrapping;tN.magFilter=THREE.LinearFilter;tN.minFilter=THREE.LinearMipmapLinearFilter;tN.generateMipmaps=true;tN.anisotropy=8;U.uH.value=tH;U.uN.value=tN}
  const D=tN.image.data;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=(i-1)&M,b=(i+1)&M,c=(j-1)&M,d=(j+1)&M,k=j*N+i,nx=H[j*N+a]-H[j*N+b],nz=H[c*N+i]-H[d*N+i],l=Math.hypot(nx,nz,8);
   D[k*4]=127.5+127.5*nx/l;D[k*4+1]=127.5+127.5*nz/l;
   const p=i>>1,q=j>>1;D[k*4+2]=255*((i&1)||(j&1)?(SH[q*512+p]+SH[q*512+((p+(i&1))&511)]+SH[((q+(j&1))&511)*512+p]+SH[((q+(j&1))&511)*512+((p+(i&1))&511)])/4:SH[q*512+p]);
   D[k*4+3]=clamp(150+(H[k]*4-H[j*N+((i-6)&M)]-H[j*N+((i+6)&M)]-H[((j-6)&M)*N+i]-H[((j+6)&M)*N+i])*11,40,255)}
  tH.needsUpdate=tN.needsUpdate=true}
 return{h,nor,shade,make,P,C,get lake(){return lake},H,N}})();

// Baked terrain shadow for anything standing on the land
const BAKED='uniform sampler2D uN;varying vec3 vWP;\n';
const sunShadow=s=>s.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/(#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_DIR_LIGHTS[\s\S]*?)RE_Direct\(/,'$1directLight.color*=gSun;RE_Direct('));
function onLand(m){m.onBeforeCompile=s=>{s.uniforms.uN=U.uN;s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <project_vertex>',`vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vWP=(modelMatrix*wq).xyz;
#include <project_vertex>`);s.fragmentShader=BAKED+s.fragmentShader;s.fragmentShader=sunShadow(s.fragmentShader).replace('#include <normal_fragment_begin>','float gSun=texture2D(uN,vWP.xz/4096.+.5/1024.).b;\n#include <normal_fragment_begin>')};return m}

// Ground mesh: the same square grid at 7 sizes, each twice as coarse as the one inside it
const Ground=(()=>{const n=128,g=new THREE.BufferGeometry(),p=[],ix=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)p.push(i-n/2,0,j-n/2);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;ix.push(a,c,b,b,c,d)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(1),3));
 const hole=[];const q=n/4+2;for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!(i>=q&&i<n-q&&j>=q&&j<n-q)){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;hole.push(a,c,b,b,c,d)}
 const g2=g.clone();g.setIndex(ix);g2.setIndex(hole);const L=[];
 for(let l=0;l<7;l++){const st=2<<l,o={value:new THREE.Vector2()},box={value:new THREE.Vector4(1,1,-1,-1)},m=new THREE.MeshStandardMaterial({roughness:.97,metalness:0,envMapIntensity:.25});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,{uO:o,uS:{value:st},uB:box});
   s.vertexShader=`uniform sampler2D uH;uniform vec2 uO;uniform float uS;varying vec3 vWP;
float tx(vec2 p){return texelFetch(uH,ivec2(mod(p,1024.)),0).r;}
float hh(vec2 w){vec2 p=w/4.,i=floor(p),f=p-i;return mix(mix(tx(i),tx(i+vec2(1,0)),f.x),mix(tx(i+vec2(0,1)),tx(i+vec2(1,1)),f.x),f.y);}
`+s.vertexShader.replace('#include <begin_vertex>',`vec2 q=position.xz;float e=max(abs(q.x),abs(q.y))/64.;float mo=smoothstep(.72,.94,e);
vec2 od=mod(q,2.);vec2 w0=uO+q*uS;float y0=hh(w0);float y1=.5*(hh(w0-od*uS)+hh(w0+od*uS));
vec3 transformed=vec3(w0.x,mix(y0,y1,mo),w0.y);vWP=transformed;`);
   s.fragmentShader='uniform float uK,uT,uLake,uDet;uniform vec3 uC1,uC2,uC3;uniform vec4 uB;\n'+BAKED+NOISE+`
// fine bumps under the wheels, as a height. Each world has its own kind of ground.
float fine(vec2 p,float far){float v=fb(p*1.7)*.10+vn(p*9.)*.018*far;
 if(uK<.5){vec2 c=floor(p*.42),f=fract(p*.42)-.5;float r=.12+.3*h21(mod(c,512.)+3.);vec2 o=(vec2(h21(mod(c,512.)),h21(mod(c,512.)+9.))-.5)*.4;float d=length(f-o)/r;v+=(d<1.?(d*d-1.)*.16:0.)*step(.45,h21(mod(c,512.)+5.))*r*3.;}
 else if(uK<1.5){float s=p.x*1.5+p.y*.9+fb(p*.16)*9.;v+=.05*(1.-abs(sin(s)))*smoothstep(.45,.6,fb(p*.03+4.));}
 else if(uK<2.5){vec2 q=p*.32+fb(p*.5)*.7;vec2 i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h21(mod(i+g,512.)),h21(mod(i+g,512.)+7.));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}v+=.22*smoothstep(.02,.13,b-a);}
 else if(uK<3.5){v+=.09*abs(sin(p.x*.5+p.y*.21+fb(p*.1)*5.))+.05*abs(sin(p.y*.9-p.x*.4+fb(p*.13)*6.));}
 else{float s=p.x*2.2+fb(p*.2)*8.;v+=.035*(1.-abs(sin(s)));}
 return v;}
`+sunShadow(s.fragmentShader).replace('#include <color_fragment>',`if(vWP.x>uB.x&&vWP.x<uB.z&&vWP.z>uB.y&&vWP.z<uB.w)discard;
vec4 nt=texture2D(uN,vWP.xz/4096.+.5/1024.);vec3 gn;gn.xz=nt.rg*2.-1.;gn.y=sqrt(max(.05,1.-dot(gn.xz,gn.xz)));float gSun=nt.b,dst=length(vWP-cameraPosition);
vec2 wp=vWP.xz;float near=1.-smoothstep(30.,120.,dst),nr2=1.-smoothstep(8.,34.,dst);float hf=0.;
if(near>.01&&uDet>.5){float e=.06+dst*.003;hf=fine(wp,nr2);float hx=fine(wp+vec2(e,0),nr2),hz=fine(wp+vec2(0,e),nr2);gn=normalize(gn+vec3(hf-hx,0,hf-hz)/e*near*.85);}
else{hf=.05;}
float slope=1.-gn.y,b1=fb(wp*.012),b2=fb(wp*.11+30.),st=.5+.5*sin(vWP.y*1.1+b2*4.);
vec3 c=mix(uC1,uC2,smoothstep(.3,.7,b1*.65+b2*.35));
if(uK<.5){c=mix(c,uC3,smoothstep(.12,.4,slope)*.6);c*=.86+.3*vn(wp*2.3);}
else if(uK<1.5){c=mix(c,uC3*(.72+.5*st),smoothstep(.10,.32,slope));c*=.88+.24*vn(wp*1.9);}
else if(uK<2.5){c*=.55+2.2*clamp(hf-.04,0.,.24);c=mix(c,uC3,smoothstep(.1,.4,slope)*.5);}
else if(uK<3.5){float li=abs(fract(wp.x*.0021+wp.y*.0007+fb(wp*.004)*.6)-.5),l2=abs(fract(wp.y*.0027-wp.x*.0011+fb(wp*.005+9.)*.6)-.5);float re=max(smoothstep(.075,.0,li),smoothstep(.05,.0,l2));re=max(re*(.55+.6*b2),smoothstep(.56,.75,b1)*.6);c=mix(c,uC3,clamp(re,0.,.85));c*=.9+.16*vn(wp*1.1);}
else{c=mix(c,uC3,smoothstep(.06,.3,slope)*.7);c*=.86+.26*vn(wp*1.7);float wet=1.-smoothstep(0.,3.,vWP.y-uLake);c*=1.-.5*wet;}
c*=.45+.75*nt.a;diffuseColor.rgb=c;`)
    .replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(gn,0.)).xyz);vec3 nonPerturbedNormal=normal;')
    .replace('#include <normal_fragment_maps>','')};
  const M=new THREE.Mesh(l?g2:g,m);M.frustumCulled=false;M.receiveShadow=true;scene.add(M);L.push({M,o,box,st})}
 return{L,move(x,z){let pv=null;for(const l of L){const s=l.st*2;l.o.value.set(Math.round(x/s)*s,Math.round(z/s)*s);if(pv){const h=pv.st*63.8;l.box.value.set(pv.o.value.x-h+.01,pv.o.value.y-h+.01,pv.o.value.x+h-.01,pv.o.value.y+h-.01)}pv=l}},show(v){for(const l of L)l.M.visible=v}}})();

// Sky dome: stars, the Sun, haze, and the world that hangs overhead
const Sky=(()=>{const u={uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSun:U.uSun,uSc:{value:new THREE.Color()},uSt:{value:0},uDisc:{value:1},uRd:{value:4.5e-5},uBr:{value:34},uPl:{value:0},uPd:{value:new THREE.Vector3(0,0,-1)},uGnd:{value:new THREE.Color()},uEnv:{value:0},uT:U.uT};
 const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
  fragmentShader:NOISE+`varying vec3 d;uniform vec3 uTop,uHor,uSun,uSc,uPd,uGnd;uniform float uRd,uBr,uSt,uDisc,uPl,uEnv,uT;
float star(vec3 v,float s,float t){vec3 a=abs(v);vec2 p=a.x>a.y&&a.x>a.z?v.yz/a.x+sign(v.x)*3.:a.y>a.z?v.xz/a.y+sign(v.y)*7.:v.xy/a.z+sign(v.z)*11.;p=(p+20.)*s;vec2 i=floor(p),f=fract(p)-.5;float h=h21(i);vec2 o=(vec2(h21(i+3.),h21(i+8.))-.5)*.7;return step(t,h)*smoothstep(.13,.02,length(f-o))*(.25+2.*pow(h21(i+5.),4.));}
void main(){vec3 v=normalize(d);float y=v.y,mu=dot(v,uSun);vec3 c=mix(uHor,uTop,pow(clamp(y,0.,1.),.55));
 if(uSt>0.){c+=vec3(1.,.97,.92)*(star(v,60.,.93)+star(v,130.,.95)*.5)*uSt;float mw=exp(-pow(dot(v,normalize(vec3(.4,.5,.75)))*3.2,2.));c+=vec3(.028,.027,.034)*mw*(.3+1.4*fb(v.xy*5.+v.z*3.+20.))*uSt;}
 if(uSt<.5){c+=uSc*(.22*pow(max(mu,0.),9.)+.35*pow(max(mu,0.),90.))*uDisc;c*=.93+.14*fb(vec2(atan(v.x,v.z)*3.+30.,y*9.+uT*.004+20.));}
 c+=uSc*(smoothstep(1.03,.97,(1.-mu)/uRd)*uBr*(uBr>20.?1.:.45+.55*sqrt(max(0.,1.-(1.-mu)/uRd)))+(uSt>.5?pow(max(mu,0.),6000.)*1.1+pow(max(mu,0.),500.)*.10+pow(max(mu,0.),40.)*.02:0.))*uDisc;
 if(uPl>.5){float R=uPl<1.5?.0168*1.35:.104;vec3 x=normalize(cross(vec3(0,1,0),uPd)),w=cross(uPd,x);vec2 q=vec2(dot(v,x),dot(v,w))/R;float r=length(q);if(dot(v,uPd)>0.&&r<1.04){vec3 n=vec3(q,sqrt(max(0.,1.-min(r*r,1.))));vec3 wn=normalize(x*n.x+w*n.y-uPd*n.z);float li=smoothstep(-.08,.5,dot(wn,normalize(uSun*vec3(1,1,1)-uPd*.55)));vec3 a;
  if(uPl<1.5){float la=fb(n.xy*2.3+vec2(4.,7.)),cl=fb(n.xy*4.1+vec2(9.+n.x,3.));a=mix(vec3(.02,.09,.28),la>.52?vec3(.17,.2,.08):vec3(.03,.13,.33),smoothstep(.48,.55,la));a=mix(a,vec3(.95),smoothstep(.45,.68,cl)*.9);a+=vec3(.12,.3,.7)*pow(1.-n.z,2.5)*.7;}
  else{float b=n.y*7.+fb(vec2(n.x*3.+9.,n.y*10.+9.))*1.1;a=mix(vec3(.78,.62,.45),vec3(.48,.27,.15),smoothstep(-.3,.7,sin(b*1.7)));a=mix(a,vec3(.86,.8,.7),smoothstep(.4,1.,sin(b*.9+2.)));vec2 s=(n.xy-vec2(.25,-.36))/vec2(.2,.11);a=mix(a,vec3(.62,.2,.1),smoothstep(1.1,.6,length(s)));a*=.4+.6*n.z;}
  float ed=smoothstep(1.02,.985,r);c=mix(c,a*li*1.5+.0006,ed);}}
 if(uEnv>.5&&y<0.)c=mix(uHor,uGnd,smoothstep(0.,-.12,y));
 gl_FragColor=vec4(c,1.);
 if(uEnv<.5){
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }}`});
 const M=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);M.frustumCulled=false;M.renderOrder=-10;scene.add(M);
 const es=new THREE.Scene(),em=new THREE.Mesh(M.geometry,m),ec=new THREE.PMREMGenerator(R);es.add(em);let env;
 const star=r=>{u.uRd.value=r?r*r/2:4.5e-5;u.uBr.value=r?2.1:34};
 return{M,u,star,set(w){const s=w.sky;star(s.rad);u.uTop.value.set(s.top);u.uHor.value.set(s.hor);u.uSc.value.set(s.sun);u.uSt.value=s.stars;u.uDisc.value=w.kind===2||w.kind===4?.12:1;u.uPl.value=s.planet||0;if(s.pdir)u.uPd.value.set(...s.pdir).normalize();
  scene.fog=s.fog?new THREE.FogExp2(s.hor,s.fog):null;sun.color.set(s.sun);sun.intensity=s.sunI;hemi.color.set(s.stars?'#ffffff':s.hor).lerp(new THREE.Color('#fff'),s.stars?0:.55);hemi.groundColor.set(w.col).multiplyScalar(s.stars?.8:.5);hemi.intensity=s.amb;
  u.uGnd.value.set(w.col).multiplyScalar(s.stars?.35:.5);u.uEnv.value=1;m.side=THREE.BackSide;if(env)env.dispose();env=ec.fromScene(es,.03,.1,10);scene.environment=env.texture;u.uEnv.value=0}}})();

const GC={moon:['#8d8a84','#6d6a66','#a39f98'],mars:['#a8603a','#8a4829','#b98057'],titan:['#8f7048','#66502f','#b3935f'],europa:['#d5dade','#b3bfc7','#8d6248'],venus:['#9a8064','#77604a','#b09274'],prox:['#7b6153','#574339','#947b69'],trap:['#8b8078','#665c56','#a59b92'],lhs:['#4a4643','#302d2b','#645c56']};

// Loose rocks, scattered the same way every time from a number for each 40 m square. Big ones are solid.
const Rocks=(()=>{const geos=[0,1,2].map(s=>rockGeo(s,2)),mat=onLand(new THREE.MeshStandardMaterial({roughness:.95,envMapIntensity:.3})),Mx=900,I=geos.map(g=>{const m=new THREE.InstancedMesh(g,mat,Mx);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m});
 const o=new THREE.Object3D(),col=new THREE.Color(),B=40;let key='',solid=[],dens=1,pal=[];
 function rockGeo(s,d){const g=new THREE.IcosahedronGeometry(1,d+1),p=g.attributes.position,v=new THREE.Vector3();const n=(x,y,z,k)=>{let t=0;for(let i=0;i<5;i++){const a=hash2(i,k,s)*TAU,b=hash2(k,i,s+5)*2-1,c=Math.sqrt(1-b*b),q=x*Math.cos(a)*c+y*b+z*Math.sin(a)*c,l=.52+.3*hash2(i,k+3,s);if(q>l)t+=q-l}return t};
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const k=1-n(v.x,v.y,v.z,1)*.8-n(v.x,v.y,v.z,2)*.5+.05*Math.sin(v.x*9+s)*Math.sin(v.y*8)*Math.sin(v.z*10);v.multiplyScalar(k);p.setXYZ(i,v.x*(1+.2*s),v.y*(.78-.08*s),v.z)}g.computeVertexNormals();
  // soften the edges: mix each face's direction with the average at its corners
  const N3=g.attributes.normal,by={},ky=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(q=>Math.round(q*2e3)).join();for(let i=0;i<p.count;i++){const a=by[ky(i)]=by[ky(i)]||[0,0,0];a[0]+=N3.getX(i);a[1]+=N3.getY(i);a[2]+=N3.getZ(i)}for(let i=0;i<p.count;i++){const a=by[ky(i)],l=Math.hypot(...a)||1;v.set(N3.getX(i)*.25+a[0]/l,N3.getY(i)*.25+a[1]/l,N3.getZ(i)*.25+a[2]/l).normalize();N3.setXYZ(i,v.x,v.y,v.z)}return g}
 function set(w){pal=GC[w.id].map(c=>new THREE.Color(c));if(w.kind===3)pal[2]=pal[0];dens=[1,1.25,.7,.75,.9][w.kind];key='';mat.roughness=w.kind===3?.45:.95}
 function move(x,z,force){const ci=Math.floor(x/B),cj=Math.floor(z/B),k=ci+','+cj;if(k===key&&!force)return;key=k;const cn=[0,0,0],RR=Q.tier?5:4;solid=[];
  for(let j=-RR;j<=RR;j++)for(let i=-RR;i<=RR;i++){const a=ci+i,b=cj+j,A=((a%102)+102)%102,Bz=((b%102)+102)%102,far=Math.max(Math.abs(i),Math.abs(j)),n=Math.floor((far<2?16:far<4?9:5)*dens*(.35+1.5*hash2(A>>2,Bz>>2,77)));
   for(let q=0;q<n;q++){const h1=hash2(A*31+q,Bz*17,3),px=(a+hash2(A,Bz,q*3+1))*B,pz=(b+hash2(A,Bz,q*3+2))*B,s=Math.min(3.2,.13/Math.pow(h1*.996+.004,.62));if(far>2&&s<.2)continue;if(Math.hypot(px,pz)<34||G.pois.some(p=>Math.hypot(px-p.x,pz-p.z)<6))continue;
    const y=Land.h(px,pz);if(y<Land.lake+.2)continue;const t=q%3;if(cn[t]>=Mx)continue;o.position.set(px,y+s*.12,pz);o.rotation.set(h1*3,h1*40,h1*5);o.scale.setScalar(s);o.updateMatrix();I[t].setMatrixAt(cn[t],o.matrix);col.copy(pal[q%3]).multiplyScalar(.62+.5*h1);I[t].setColorAt(cn[t]++,col);if(s>.62)solid.push({x:px,z:pz,r:s*.85,y})}}
  I.forEach((m,t)=>{m.count=cn[t];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true})}
 return{set,move,rockGeo,mat,get solid(){return solid},show(v){I.forEach(m=>m.visible=v)}}})();

// Liquid methane on Titan
const Lake=(()=>{const m=new THREE.MeshStandardMaterial({color:'#160d05',roughness:.06,metalness:0,envMapIntensity:1.3,transparent:true,opacity:.93}),M=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000).rotateX(-Math.PI/2),m);
 m.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <project_vertex>','vWP=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');s.fragmentShader='varying vec3 vWP;uniform float uT;\n'+NOISE+'\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','vec2 lw=vWP.xz*.5;float la=vn(lw+uT*.3),lb=vn(lw+vec2(.2,0)+uT*.3),lc=vn(lw+vec2(0,.2)+uT*.3);normal=normalize(normal+(viewMatrix*vec4((la-lb)*.11,0.,(la-lc)*.11,0.)).xyz);')};
 M.visible=false;scene.add(M);return M})();
// How much detail to draw: 2 full, 1 medium, 0 light. Auto steps down when frames are slow.
const Q={tier:2,ms:16,n:0,set(t){this.tier=t;R.setPixelRatio(Math.min(devicePixelRatio||1,[1,1.4,2][t]));R.shadowMap.enabled=t>0;U.uDet.value=1;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});resize()},frame(ms){if(SAVE.q!=='auto')return;this.ms=lerp(this.ms,ms,.04);if(++this.n>150){this.n=0;if(this.ms>30&&this.tier>0)this.set(this.tier-1)}}};
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
