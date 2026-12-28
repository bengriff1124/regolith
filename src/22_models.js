// ===== Models: rover, astronaut, lander, drone, old robot, dust and wheel tracks. Shapes are baked by tools/art/ into data/data_models.js =====
// The simple shapes and materials here (K, MT, m...) are still used for the rocket, the launch pad, settlements and the fold ship.
const MT={},mtl=(k,o)=>MT[k]||(MT[k]=onLand(new THREE.MeshStandardMaterial(o)));
const mWhite=mtl('w',{color:'#e9e7e0',roughness:.45,metalness:.05}),mGold=mtl('g',{color:'#d99a35',roughness:.27,metalness:1}),mSteel=mtl('s',{color:'#9aa0a3',roughness:.35,metalness:.9}),mDark=mtl('d',{color:'#1d2022',roughness:.7,metalness:.2}),mBlue=mtl('b',{color:'#0e1c3c',roughness:.18,metalness:.6}),mVis=mtl('v',{color:'#c98f3a',roughness:.05,metalness:1}),mOr=mtl('o',{color:'#e04c14',roughness:.55}),mSuit=mtl('su',{color:'#dedbd2',roughness:.85}),mRed=mtl('r',{color:'#fff',emissive:'#ff3311',emissiveIntensity:2}),mLamp=mtl('l',{color:'#fff',emissive:'#fff4d8',emissiveIntensity:2.5});
// crinkled foil
{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),d=x.createImageData(128,128),r=rng(4),P=Array.from({length:70},()=>[r()*128,r()*128,r()*TAU]);for(let j=0;j<128;j++)for(let i=0;i<128;i++){let b=1e9,k=0;P.forEach((p,n)=>{let u=Math.abs(i-p[0]),v=Math.abs(j-p[1]);u=Math.min(u,128-u);v=Math.min(v,128-v);const q=u*u+v*v;if(q<b){b=q;k=n}});const a=P[k][2],o=(j*128+i)*4;d.data[o]=128+Math.cos(a)*46;d.data[o+1]=128+Math.sin(a)*46;d.data[o+2]=245;d.data[o+3]=255}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);mGold.normalMap=t;mGold.normalScale.set(.55,.55)}
const K=(()=>{const add=(g,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o};
 const box=(w,h,d,b=.03)=>{const s=new THREE.Shape(),x=w/2-b,y=h/2-b;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,steps:1});g.translate(0,0,-(d-2*b)/2);return g};
 const cyl=(a,b,h,n=20,o=false)=>new THREE.CylinderGeometry(a,b,h,n,1,o),sph=(r,n=20)=>new THREE.SphereGeometry(r,n,Math.ceil(n*.7));
 const bar=(g,m,a,b,r=.03)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),o=add(g,cyl(r,r,d.length(),8),m);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o};
 // join every mesh that shares a material into one
 const bake=g=>{g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),by=new Map();g.traverse(o=>{if(o.isMesh){if(!by.has(o.material))by.set(o.material,[]);const q=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld));by.get(o.material).push(q)}});
  const out=new THREE.Group();for(const[m,L]of by){const n=L.reduce((a,q)=>a+q.attributes.position.count,0),q=new THREE.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['uv',2]]){const A=new Float32Array(n*s);let i=0;for(const e of L){if(e.attributes[k])A.set(e.attributes[k].array,i);i+=e.attributes.position.count*s}q.setAttribute(k,new THREE.BufferAttribute(A,s))}const M=new THREE.Mesh(q,m);M.castShadow=M.receiveShadow=true;out.add(M)}return out};
 return{add,box,cyl,sph,bar,bake}})();

const PAINTS=[['White','#e9e7e0'],['Orange','#dd4f17'],['Yellow','#e2ab1c'],['Red','#a3211c'],['Blue','#1f4f93'],['Teal','#157a75'],['Green','#3f7a3a'],['Black','#24282b']];
function plateTex(t){const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='#eef0ea';x.fillRect(0,0,512,96);x.fillStyle='#14171a';x.font='800 58px "Saira Semi Condensed",Arial Narrow,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(t,256,52,480);const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=4;return T}

// Panels with seams and rows of rivets around the y axis of a round body. p: place on the body, w: size of a pixel there, h: height of a panel, n: panels
// around. Gives: shade, change of roughness, how much of this is a seam. Thin lines fade instead of flickering when they get smaller than a pixel
const SEAMS=`vec4 seams(vec3 p,float w,float h,float n){float k=n/3.14159265,q=p.y/h,a=atan(p.z,p.x)*k,r=max(length(p.xz),.2),o=floor(q)*.5,W=max(w,.004);vec2 e=vec2(.5-abs(fract(q)-.5),.5-abs(fract(a+o)-.5))*vec2(h,r/k);
 float d=min(e.x,e.y),l=(1.-smoothstep(W,W*2.,d))*min(1.,.012/W);vec2 v=e.x<e.y?vec2(fract(a*r/k/.075)-.5,(e.x-.03)/.075):vec2(fract(p.y/.075)-.5,(e.y-.03)/.075);
 float t=(1.-smoothstep(.12,.2,length(v)))*(1.-smoothstep(.008,.02,w)),f=floor(q)*7.3+mod(floor(a+o),2.*n)*3.1;return vec4((1.-.5*l)*(1.-.32*t)*(.93+.11*fract(sin(f)*437.)),.14*fract(sin(f*1.7)*217.)-.07,l,t);}
`;

// ----- baked models: unpacking, and the one material that dresses them all -----
const Kit=(()=>{const D=typeof DATA_MODELS==='undefined'?null:DATA_MODELS,made={},CELL=512,LAYERS=12;
 // small inflate (RFC 1951), because the browser's own one is not available without waiting
 function inflate(src,size){const out=new Uint8Array(size);let ip=0,op=0,bit=0,cnt=0;
  const bits=n=>{while(cnt<n){bit|=src[ip++]<<cnt;cnt+=8}const v=bit&((1<<n)-1);bit>>>=n;cnt-=n;return v};
  const tree=len=>{const count=new Uint16Array(16),next=new Uint16Array(16);let mx=1;for(const l of len){count[l]++;if(l>mx)mx=l}count[0]=0;let c=0;for(let i=1;i<16;i++)next[i]=c=c+count[i-1]<<1;
   const t=new Uint16Array(1<<mx);for(let s=0;s<len.length;s++){const l=len[s];if(!l)continue;let k=next[l]++,r=0;for(let i=0;i<l;i++){r=r<<1|k&1;k>>=1}for(;r<t.length;r+=1<<l)t[r]=s<<4|l}return{t,mx}};
  const sym=h=>{while(cnt<h.mx&&ip<src.length){bit|=src[ip++]<<cnt;cnt+=8}const e=h.t[bit&((1<<h.mx)-1)],l=e&15;bit>>>=l;cnt-=l;return e>>4};
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],ORD=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  for(let last=0;!last;){last=bits(1);const type=bits(2);let hl,hd;
   if(type===0){ip-=cnt>>3;bit=cnt=0;const n=src[ip]|src[ip+1]<<8;ip+=4;out.set(src.subarray(ip,ip+n),op);op+=n;ip+=n;continue}
   if(type===1){const l=new Uint8Array(288);l.fill(8,0,144);l.fill(9,144,256);l.fill(7,256,280);l.fill(8,280);hl=tree(l);hd=tree(new Uint8Array(30).fill(5))}
   else{const nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,cl=new Uint8Array(19);for(let i=0;i<nc;i++)cl[ORD[i]]=bits(3);const hc=tree(cl),l=new Uint8Array(nl+nd);
    for(let i=0;i<nl+nd;){const s=sym(hc);if(s<16)l[i++]=s;else{const v=s===16?l[i-1]:0;let n=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);while(n--)l[i++]=v}}hl=tree(l.subarray(0,nl));hd=tree(l.subarray(nl))}
   for(;;){const s=sym(hl);if(s<256){out[op++]=s;continue}if(s===256)break;const n=LB[s-257]+bits(LX[s-257]),ds=sym(hd),d=DB[ds]+bits(ds<4?0:(ds>>1)-1);for(let i=0;i<n;i++,op++)out[op]=out[op-d]}}
  return out}
 // letters back to bytes: two letters hold 13 or 14 bits (base 91)
 const untext=s=>{const o=new Uint8Array(s.length*.875+2|0),T=new Uint8Array(128);let k=0,b=0,n=0;for(let c=33,i=0;c<127;c++)if(c!==34&&c!==92&&c!==60)T[c]=i++;
  for(let i=0;i+1<s.length;i+=2){const v=T[s.charCodeAt(i)]+T[s.charCodeAt(i+1)]*91;b|=v<<n;n+=(v&8191)>88?13:14;while(n>7){o[k++]=b&255;b>>>=8;n-=8}}return o};
 // one model as two meshes' worth of geometry: the main shape, and the fine details that far or slow views leave out
 function geo(name){if(made[name])return made[name];const e=D&&D.m[name];if(!e)return null;const[h,s]=e,src=untext(s);
  const n=h.n,ni=h.i[0]+h.i[1],raw=inflate(src,n*22+ni*2),mir=h.mir||[0,0],N=n+mir[0],P=new Float32Array(N*3),Nr=new Int8Array(N*4),T=new Float32Array(N*2),C=new Uint8Array(N*4),M=new Uint8Array(N*4);let o=0;
  const wide=(k,f)=>{for(let c=0;c<k;c++){let v=0;const hi=o+n*(k-c)+n*c;for(let i=0;i<n;i++){v=v+(raw[o+i]|raw[o+i+n*k]<<8)&65535;f(i,c,v)}o+=n}o+=n*k};
  wide(3,(i,c,v)=>{P[i*3+c]=h.o[c]+v*h.s});for(let c=0;c<3;c++,o+=n)for(let i=0;i<n;i++)Nr[i*4+c]=(raw[o+i]<<24>>24)*3;
  wide(2,(i,c,v)=>{T[i*2+c]=(v<<16>>16)/1024});const thin=(A,k,at)=>{for(let c=0;c<k;c++,o+=n){let v=0;for(let i=0;i<n;i++)A[i*4+c]=v=v+raw[o+i]&255}};thin(C,4);
  const q=new Uint8Array(n*5);for(let c=0;c<5;c++,o+=n){let v=0;for(let i=0;i<n;i++)q[i*5+c]=v=v+raw[o+i]&255}
  for(let i=0;i<n;i++){M[i*4]=q[i*5]*8+q[i*5+3];M[i*4+1]=q[i*5+1];M[i*4+2]=q[i*5+2];M[i*4+3]=q[i*5+4]}
  for(let i=0;i<mir[0];i++){const j=n+i;P[j*3]=-P[i*3];P[j*3+1]=P[i*3+1];P[j*3+2]=P[i*3+2];Nr[j*4]=-Nr[i*4];Nr[j*4+1]=Nr[i*4+1];Nr[j*4+2]=Nr[i*4+2];T[j*2]=T[i*2];T[j*2+1]=T[i*2+1];for(let c=0;c<4;c++){C[j*4+c]=C[i*4+c];M[j*4+c]=M[i*4+c]}}
  const I=new(N>65535?Uint32Array:Uint16Array)(ni+mir[1]);let mx=0,at=mir[1];for(let i=0;i<ni;i++){const v=mx-(raw[o+i]|raw[o+i+ni]<<8);if(v===mx)mx++;I[at+i]=v}for(let i=0;i<mir[1];i+=3){I[i]=n+I[at+i];I[i+1]=n+I[at+i+2];I[i+2]=n+I[at+i+1]}
  const A={position:new THREE.BufferAttribute(P,3),normal:new THREE.BufferAttribute(Nr,4,true),uv:new THREE.BufferAttribute(T,2),aC:new THREE.BufferAttribute(C,4,true),aM:new THREE.BufferAttribute(M,4,true)},cut=mir[1]+h.i[0];
  const mk=(a,b)=>{const g=new THREE.BufferGeometry();for(const k in A)g.setAttribute(k,A[k]);g.setIndex(new THREE.BufferAttribute(I.subarray(a,b),1));g.computeBoundingSphere();return g};
  return made[name]={main:mk(0,cut),fine:h.i[1]?mk(cut,cut+h.i[1]):null,h}}
 // textures: flat until the two pictures have loaded, then 12 layers that tile
 const flat=()=>{const d=new Uint8Array(LAYERS*4);for(let i=0;i<LAYERS;i++)d.set([128,128,128,[0,220,215,215,255,225,150,225,230,230,230,60][i]],i*4);return d};
 const tex=new THREE.DataArrayTexture(flat(),1,1,LAYERS);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.needsUpdate=true;let asked=0;
 function load(){if(asked||!D)return;asked=1;const im=[D.a,D.b].map(u=>{const i=new Image();i.src=u;return i});Promise.all(im.map(i=>i.decode())).then(()=>{
  const S=Q.tier?CELL:CELL/2,c=document.createElement('canvas');c.width=S*4;c.height=S*3;const x=c.getContext('2d',{willReadFrequently:true}),out=new Uint8Array(S*S*4*LAYERS),W=S*4;
  im.forEach((m,k)=>{x.drawImage(m,0,0,W,S*3);const d=x.getImageData(0,0,W,S*3).data;for(let l=0;l<LAYERS;l++){const x0=l%4*S,y0=(l>>2)*S;for(let j=0;j<S;j++){let a=((y0+j)*W+x0)*4,b=(l*S+j)*S*4;for(let i=0;i<S;i++,a+=4,b+=4)if(k)out[b+3]=d[a];else{out[b]=d[a];out[b+1]=d[a+1];out[b+2]=d[a+2]}}}});
  tex.dispose();tex.image={data:out,width:S,height:S,depth:LAYERS};tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=Q.tier>1?4:1;tex.needsUpdate=true}).catch(()=>{})}
 // paint, foil, cloth, metal and dust in one material. o.paint and o.trim are colors, o.dust from 0 to 1, o.low lets dust collect low on the body
 function mat(o={}){const m=onLand(new THREE.MeshStandardMaterial({side:o.side||THREE.FrontSide,envMapIntensity:o.env||1})),first=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);
  const u=m.userData.u={uKit:{value:tex},uPaint:{value:o.paint||new THREE.Color('#d9d7d0')},uTrim:{value:o.trim||new THREE.Color('#24282b')},uDirt:{value:new THREE.Vector4(o.dust??.4,o.low??.3,o.wear??.5,1)},uDustC:U.uC1};if(o.alive){u.uLean={value:new THREE.Vector4()};u.uHead={value:new THREE.Vector2()}}
  m.userData.hz=1;m.customProgramCacheKey=()=>key()+'kit'+(Q.tier?1:0)+(o.alive?'a':'')+(o.seams||'');
  m.onBeforeCompile=(s,r)=>{first.call(m,s,r);Object.assign(s.uniforms,u);const bump=Q.tier>0;
   s.vertexShader='attribute vec4 aC,aM;varying vec4 kC,kM;varying vec3 kP'+(o.seams?',kO':'')+';varying vec2 kU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkC=aC;kM=aM;kU=uv;kP=position;'+(o.seams?'kO=normal;':''));
   s.fragmentShader=`varying vec4 kC,kM;varying vec3 kP${o.seams?',kO':''};varying vec2 kU;uniform mediump sampler2DArray uKit;uniform vec3 uPaint,uTrim,uDustC;uniform vec4 uDirt;${bump&&o.seams?SEAMS:''}float kRo=0.;vec4 kT;vec3 kE;float kDust,kBare;\n`+s.fragmentShader
   .replace('#include <color_fragment>',`float kv=floor(kM.x*255.+.5),lay=floor(kv/8.),slot=kv-lay*8.;kT=texture(uKit,vec3(kU,lay));
if(lay==4.){float al=(kT.a-.5)/max(fwidth(kT.a),.02)+.5;if(al<.4)discard;}
vec3 kb=slot==1.?uPaint*kC.rgb*.88:slot==2.?uTrim*kC.rgb*.88:kC.rgb*kC.rgb*(kC.rgb*.3+.7);kE=vec3(0.);kBare=0.;
if(slot>2.5&&slot<5.5){kE=slot==3.?vec3(7.,6.3,5.):slot==4.?vec3(2.6,.12,.03):kb*kT.a*2.2;kb=slot==5.?vec3(.01):kb*.4;}
if(lay<.5&&slot<3.){float w=kT.a+kM.w*.3*smoothstep(.2,.4,kT.a)+uDirt.z*.2;kBare=smoothstep(.83,.93,w)*step(.5,slot);kb=mix(kb*(.93+.12*kT.b),vec3(.20,.195,.185),kBare);}else if(lay!=4.&&slot!=5.)kb*=kT.a*1.12;
${bump&&o.seams?`{vec3 on=normalize(kO);if(lay<.5&&slot<.5&&kC.r>.6&&length(kP.xz)>.75&&dot(on,normalize(vec3(kP.x,.35,kP.z)))>.78){vec4 e=seams(kP,length(fwidth(kP)),${o.seams},7.);kb*=e.x;kRo=e.y*1.4;}}`:''}
vec3 kN=inverseTransformDirection(normalize(vNormal),viewMatrix);float kn=texture(uKit,vec3(kP.xz*.9+kP.y*.7,0.)).b*2.-1.,kn2=texture(uKit,vec3(kP.zy*.37+.3,5.)).a;
kDust=uDirt.x*(.30+.75*smoothstep(.1,.95,kN.y))+uDirt.y*smoothstep(.15,-.75,kP.y);kDust=clamp(kDust*(1.+kn*1.6)+(kn2-.88)*1.5*uDirt.x+(1.-kC.a)*uDirt.x*.35,0.,.93)*uDirt.w;if(slot>2.5&&slot<5.5)kDust=0.;else if(slot>5.5)kDust*=.3;
diffuseColor.rgb=mix(kb,uDustC,kDust);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(clamp(kM.y+(kT.b-.5)*.55-kBare*.1+kRo,.05,1.),.95,kDust);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(kM.z,.7,kBare)*(1.-kDust);')
   .replace('#include <normal_fragment_maps>',bump?`{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(kU),s1=dFdy(kU);vec3 r1=cross(q1,normal),r0=cross(normal,q0);vec3 T=r1*s0.x+r0*s1.x,B=r1*s0.y+r0*s1.y;
float dt=max(dot(T,T),dot(B,B));if(dt>0.){vec2 k=(kT.xy*2.-1.)*(1.-kDust*.55);normal=normalize((T*k.x+B*k.y)*inversesqrt(dt)*faceDirection+normal*sqrt(max(.02,1.-dot(k,k))));}}`:'')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=kE*(1.-kDust);')
   .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=kC.a;reflectedLight.indirectSpecular*=kC.a*kC.a;reflectedLight.directDiffuse*=.62+.38*kC.a;reflectedLight.directSpecular*=smoothstep(0.,.5,kC.a);');if(o.alive)alive(s)};
  return m}
 // a suit with somebody in it: the upper body gives way, the hands stay on the bar, the helmet turns. Also draws the colored bands with clean edges
 function alive(s){s.vertexShader='uniform vec4 uLean;uniform vec2 uHead;bool hd;mat3 hR;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
hd=position.y>.752&&length(position.xz)<.215&&position.z<.176;if(hd){float a=cos(uHead.x),b=sin(uHead.x),c=cos(uHead.y),d=sin(uHead.y);hR=mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,c,d,0.,-d,c);objectNormal=hR*objectNormal;}`)
  .replace('#include <begin_vertex>',`#include <begin_vertex>
if(hd)transformed=hR*(position-vec3(0.,.74,0.))+vec3(0.,.74,0.)+uLean.xyz;else{float w=smoothstep(.1,.62,position.y);w*=1.-smoothstep(.16,.36,-position.z);transformed+=uLean.xyz*w;transformed.z-=uLean.w*.0025*smoothstep(.3,.5,position.y)*step(position.z,-.05)*w;}`);
  s.fragmentShader=s.fragmentShader.replace('kE=vec3(0.);kBare=0.;',`kE=vec3(0.);kBare=0.;
if(lay>8.5&&lay<10.5){vec3 p=vec3(abs(kP.x),kP.yz),a=lay<9.5?vec3(.215,.6,.03):vec3(.175,.2,-.45),e=(lay<9.5?vec3(.325,.36,-.12):vec3(.165,-.15,-.56))-a;float t=dot(p-a,e)/dot(e,e);vec2 r=lay<9.5?vec2(.44,.60):vec2(.50,.59);if(distance(p,a+e*t)<.15&&kC.r>.7){if(t>r.x&&t<r.y)kb=uPaint*.88;else kb=vec3(.67,.635,.555);}}`)}
 // a model as a group; the fine part goes away far off and on slow phones
 function make(name,m,far=45){const e=geo(name),g=new THREE.Group();if(!e)return g;load();const a=new THREE.Mesh(e.main,m);a.castShadow=a.receiveShadow=true;g.add(a);if(e.fine){const f=new THREE.Mesh(e.fine,m);f.receiveShadow=true;g.add(f);
   a.onBeforeRender=()=>{f.visible=Q.tier>0&&cam.position.distanceTo(vK.setFromMatrixPosition(a.matrixWorld))<far*(Q.tier>1?1:.4)}}return g}
 const vK=new THREE.Vector3();
 // many copies of one moving part in one draw
 function many(name,m,n){const e=geo(name),g=new THREE.Group(),L=[];for(const q of[e.main,e.fine])if(q){const I=new THREE.InstancedMesh(q,m,n);I.frustumCulled=false;I.receiveShadow=true;I.castShadow=q===e.main;g.add(I);L.push(I)}g.set=(i,M)=>{for(const I of L)I.setMatrixAt(i,M)};g.done=()=>{for(const I of L)I.instanceMatrix.needsUpdate=true;if(L[1])L[1].visible=Q.tier>0};return g}
 return{geo,mat,make,many,load}})();

const ROVERS=['pebble','mule','skipper','lantern'];
function makeRover(kind,look={}){const P=RIGS[kind],g=new THREE.Group(),pm=new THREE.MeshStandardMaterial({color:look.paint||P.paint}),tm=new THREE.MeshStandardMaterial({color:look.trim||'#24282b'}),o={paint:pm.color,trim:tm.color};
 const mb=Kit.mat({...o,dust:.3,low:.3}),mw=Kit.mat({...o,dust:.62,low:.1,wear:.8}),ms=Kit.mat({...o,dust:.32,low:.12,wear:.7}),body=Kit.make(ROVERS[kind],mb),h=Kit.geo(ROVERS[kind]).h;
 const[px,py,pz,pw,ph]=h.plate,pl=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),onLand(new THREE.MeshStandardMaterial({map:plateTex(SAVE.team||'Homeward'),roughness:.6})));pl.position.set(px,py,pz+.002);pl.receiveShadow=true;body.add(pl);g.add(body);
 const crew=(look.empty?[]:h.seats).map((s,i)=>{const a=Crew.make({...o,dust:.26,low:.15},Team.duo[i],i);a.position.set(...s);body.add(a);return a}),ma=crew.map(c=>c.userData.mat).filter(Boolean);
 // wheels, uprights with fenders, wishbones and spring legs. The driving code moves `st` and `w`; the rest follows here
 const L=1.45,Wd=1.08,wheels=[[-Wd,-L],[Wd,-L],[-Wd,L],[Wd,L]].map(([x,z])=>{const st=new THREE.Object3D(),w=new THREE.Object3D();st.position.set(x,-.58,z);st.add(w);return{st,w,x,z,arm:new THREE.Object3D()}});
 const iw=Kit.many('wheel',mw,4),ic=Kit.many('carrier',ms,4),ia=Kit.many('arm',ms,8),id=Kit.many('damper',ms,4),k=P.wr/.46;g.add(iw,ic,ia,id);
 const M=new THREE.Matrix4(),F=new THREE.Matrix4().makeRotationY(Math.PI),S=new THREE.Matrix4().makeScale(1,k,k),a=new THREE.Vector3(),b=new THREE.Vector3(),x=new THREE.Vector3(),y=new THREE.Vector3(),z=new THREE.Vector3(),last=new THREE.Vector3(NaN);let way=0,lean=0,old=0;
 function link(I,i,flip){ // from a to b along local x, stretched to fit
  x.subVectors(b,a);const n=x.length();x.multiplyScalar(1/n);z.set(0,0,flip?-1:1);y.crossVectors(z,x).normalize();z.crossVectors(x,y);M.makeBasis(x,y,z);M.scale(s3.set(n/.5,1,1));M.setPosition(a);I.set(i,M)}
 const s3=new THREE.Vector3();
 function tick(){wheels.forEach((o,i)=>{const s=Math.sign(o.x),c=Math.cos(o.st.rotation.y),n=Math.sin(o.st.rotation.y);o.st.updateMatrix();o.w.updateMatrix();M.multiplyMatrices(o.st.matrix,o.w.matrix);if(s<0)M.multiply(F);M.multiply(S);iw.set(i,M);M.copy(o.st.matrix);if(s<0)M.multiply(F);M.multiply(S);ic.set(i,M);
   const hx=o.x-s*.2*c,hz=o.z+s*.2*n,hy=o.st.position.y;for(let j=0;j<2;j++){a.set(s*.32,j?-.24:-.42,o.z);b.set(hx,hy+(j?.095:-.095)*k,hz);link(ia,i*2+j,s<0)}
   b.set(s*.44,0,o.z);a.set(s*.32,-.42,o.z).lerp(x.set(hx,hy-.095,hz),.62);y.subVectors(b,a);const l=y.length();y.multiplyScalar(1/l);z.set(0,0,1);x.crossVectors(y,z).normalize();z.crossVectors(x,y);M.makeBasis(x,y,z);M.scale(s3.set(1,l,1));M.setPosition(a);id.set(i,M)});
  for(const q of[iw,ic,ia,id])q.done();
  // the longer the drive, the more dust; and the crew leans a little in turns
  const p=g.position,d=last.x===last.x?last.distanceTo(p):0;last.copy(p);if(d<4)way+=d;const wn=(G.w&&G.w.kind===3?.35:1)*(.55+.75*(1-Math.exp(-way/700)));for(const m of[mb,mw,ms,...ma])m.userData.u.uDirt.value.w=wn;
  const t=THREE.MathUtils.clamp((wheels[0].st.position.y-wheels[1].st.position.y)*.5,-.05,.05);lean+=(t-lean)*.08;for(const c of crew){c.rotation.z=lean;if(c.userData.live)c.userData.live(g,wheels[0].st.rotation.y)}}
 g.updateMatrixWorld=function(f){tick();THREE.Object3D.prototype.updateMatrixWorld.call(this,f)};
 g.userData={body,wheels,pm,tm};return g}

function makeLander(){const g=new THREE.Group(),m=Kit.mat({dust:.1,low:0,wear:.1,env:1.1,seams:'.55'});g.add(Kit.make('lander',m,70));return g}
function makeDrone(air){const g=Kit.make(air?'drone':'jetdrone',Kit.mat({dust:.12,low:0,wear:.2}),30);g.userData.rot=[];
 if(air)for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const r=Kit.make('rotor',MT.rt||(MT.rt=Kit.mat({dust:.05,low:0,side:THREE.DoubleSide})));r.position.set(x*.75,.225,z*.75);r.rotation.y=x+z*2;
  const b=new THREE.Mesh(new THREE.RingGeometry(.12,.62,40).rotateX(-Math.PI/2),MT.rb||(MT.rb=onLand(new THREE.MeshStandardMaterial({color:'#2a2c2e',transparent:true,opacity:.16,depthWrite:false,roughness:.5,side:THREE.DoubleSide}))));r.add(b);g.add(r);g.userData.rot.push(r)}return g}
function makeRobot(){return Kit.make('robot',Kit.mat({dust:.85,low:-.25,wear:1.2}),40)}

// Dust thrown by wheels and engines. The graphics chip works out every path from the start point, the speed and the time.
// Without air each grain flies a clean arc and drops back: nothing can hang in the sky. With air the grains stop fast, swell into a cloud and drift.
const Dust=(()=>{const n=2600,g=new THREE.BufferGeometry(),A=new Float32Array(n*4),B=new Float32Array(n*4),C=new Float32Array(n*3),at=(k,a,s)=>{const b=new THREE.BufferAttribute(a,s);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,b);return b};
 for(let k=0;k<n;k++)A[k*4+3]=-1e3;const aA=at('position',new Float32Array(n*3),3),bA=at('dA',A,4),bB=at('dB',B,4),bC=at('dC',C,3);let i=0,t=0,from=0,put0=0,air=false,grav=1.6;
 const u={dT:{value:0},dG:{value:1.6},dAir:{value:0},dP:{value:600},dW:{value:new THREE.Vector3()},dSun:U.uSun,dN:{value:null},dC1:{value:new THREE.Color()},dL:U.uLit};
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`attribute vec4 dA,dB;attribute vec3 dC;uniform float dT,dG,dAir,dP;uniform vec3 dW,dSun,dL;uniform highp sampler2D dN;varying vec3 vL;varying float vO;varying vec2 vS;
void main(){float a=dT-dA.w,life=dC.z;vec3 v=dB.xyz,p=dA.xyz;gl_PointSize=0.;gl_Position=vec4(2.,2.,2.,1.);vO=0.;vS=vec2(0.);vL=vec3(0.);
if(a<0.||a>life)return;float k=a/life,r=dB.w;
if(dAir>0.){float K=3.2;p+=v*(1.-exp(-K*a))/K+dW*(a-(1.-exp(-K*a))/K);p.y+=.12*a*(1.-k);r*=1.+4.2*(1.-exp(-1.6*a))+a*.35;vO=dC.x*min(1.,a*9.)*pow(1.-k,1.6);}
else{p+=v*a;p.y-=.5*dG*a*a;r*=1.+a*1.1;vO=dC.x*min(1.,a*14.)/(1.+a*1.6)*smoothstep(1.,.86,k);}
vec4 q=viewMatrix*vec4(p,1.);float d=-q.z;if(d<.3)return;vO*=smoothstep(.4,2.2,d);
float mu=dot(normalize(p-cameraPosition),dSun),sh=texture2D(dN,p.xz/4096.+.5/1024.).b,ph=dAir>0.?.55+1.5*pow(max(mu,0.),6.)+.25*mu*mu:.8+.45*mu*mu;vL=dL*ph*(.12+.88*sh)*(dAir>0.?1.75:1.2); // fine dust in the air is paler than the ground it came from
vS=vec2(dC.y,dC.y*7.3+a*.12);gl_PointSize=min(400.,max(1.2,r*dP/d));gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform vec3 dC1;uniform mediump float dF;varying vec3 vL;varying float vO;varying vec2 vS;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;if(d>1.||vO<=0.)discard;float o;
if(dF>0.){vec2 q=c*3.+vS*9.;float s=n2(q)*.55+n2(q*2.3)*.45;o=smoothstep(1.,.1,d+(s-.5)*1.3)*smoothstep(.2,.75,s);}else o=(1.-d)*(1.-d)*(.55+.7*n2(c*3.5+vS*19.));
gl_FragColor=vec4(dC1*vL,min(1.,vO*o));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});m.uniforms.dF={value:0};
 const M=new THREE.Points(g,m);M.frustumCulled=false;M.renderOrder=4;scene.add(M);
 const one=(x,y,z,vx,vy,vz,s,o,life)=>{A.set([x,y,z,t],i*4);B.set([vx,vy,vz,s],i*4);C.set([o,Math.random(),life],i*3);i=(i+1)%n;put0++};
 return{M,col(c){u.dC1.value.set(c)},put(x,y,z,vx,vy,vz,s=.3,o=.5){const T=Q.tier,r=()=>Math.random()-.5,V=Math.hypot(vx,vz),k=[1,2,4][T];
   if(air){for(let j=0;j<(T>1?2:1);j++)one(x+r()*.25,y+r()*.1,z+r()*.25,vx+r()*.8,vy*.7+r()*.5,vz+r()*.8,s*1.5,o*.62,1.6+Math.random()*2.2)}
   else for(let j=0;j<k;j++){const q=.55+Math.random()*.75,y1=vy<0?vy*q:Math.max(.15,vy*q+r()*.4);one(x+r()*.2,y+r()*.06,z+r()*.2,vx*q+r()*(.5+V*.07),y1,vz*q+r()*(.5+V*.07),s*(V>6?1.1:.55),o*(V>6?1.3:.9),vy<0?.7:Math.min(9,(y1+Math.sqrt(y1*y1+2*grav*.12))/grav))}},
  clear(){for(let k=0;k<n;k++)A[k*4+3]=-1e3;bA.needsUpdate=true;put0=0},
  step(d,gr,isAir){t+=d;if(t>3e3){for(let k=0;k<n;k++)A[k*4+3]-=t;t=0;bA.needsUpdate=true}air=!!isAir;grav=gr;u.dT.value=t;u.dG.value=gr;u.dAir.value=m.uniforms.dF.value=air?1:0;u.dN.value=U.uN.value;u.dP.value=innerHeight*R.getPixelRatio()/Math.tan(cam.fov*DEG/2);
   const w=G.w?Math.min(2.2,G.w.id==='mars'?1.6:.5):0;u.dW.value.set(w,0,w*.4);
   if(put0){const c=Math.min(put0,n),s=(i-c+n)%n;for(const[b,z]of[[bA,4],[bB,4],[bC,3]]){if(s+c<=n)b.addUpdateRange(s*z,c*z);else{b.addUpdateRange(s*z,(n-s)*z);b.addUpdateRange(0,(s+c-n)*z)}b.needsUpdate=true}put0=0}}}})();

// Wheel tracks: a groove with soft banks and the print of every cleat, lit by the sun of this world. It is drawn as "lighter or darker than the ground", so it fits any soil.
// On the Moon they would still be there in a million years.
const Tracks=(()=>{const n=1100,g=new THREE.BufferGeometry(),p=new Float32Array(n*2*12),uv=new Float32Array(n*2*12),ix=[];for(let i=0;i<n*2;i++){const b=i*4;ix.push(b,b+1,b+2,b+1,b+3,b+2)}
 const pa=new THREE.BufferAttribute(p,3),ua=new THREE.BufferAttribute(uv,3);g.setAttribute('position',pa);g.setAttribute('tU',ua);g.setIndex(ix);
 const u={tN:{value:null},tS:U.uSun,tA:{value:.1},tK:{value:1}},m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:u,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.DstColorFactor,blendDst:THREE.SrcColorFactor,
  vertexShader:'attribute vec3 tU;varying vec3 vT,vW;varying vec2 vD;void main(){vT=tU;vW=position;vec4 q=viewMatrix*vec4(position,1.);vD=vec2(-q.z,0.);gl_Position=projectionMatrix*q;}',
  fragmentShader:`uniform highp sampler2D tN;uniform vec3 tS;uniform float tA,tK;varying vec3 vT,vW;varying vec2 vD;
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float H(vec2 q,float fine){float w=abs(q.x)+(ns(q*vec2(9.,5.)+vec2(7.,0.))-.5)*.035,in1=smoothstep(.185,.145,w);float h=-.034*in1+.013*exp(-pow((w-.205)/.035,2.));
 float v=q.y/.111+abs(q.x)*2.4,f=fract(v);h-=fine*in1*.016*smoothstep(.0,.12,f)*smoothstep(.42,.26,f);h+=(ns(q*38.)-.5)*.006*smoothstep(.27,.17,w)*fine;return h;}
void main(){vec2 q=vT.xy;float fine=smoothstep(26.,7.,vD.x),e=.006+vD.x*.0009,h=H(q,fine),hx=H(q+vec2(e,0.),fine)-h,hy=H(q+vec2(0.,e),fine)-h;vec2 fw=normalize(vec2(dFdx(vT.y),dFdy(vT.y))+1e-9);
 vec3 px=dFdx(vW),py=dFdy(vW);float a=dFdx(vT.x),b=dFdy(vT.x),c=dFdx(vT.y),d=dFdy(vT.y),D=a*d-b*c;if(abs(D)<1e-12)discard;vec3 X=normalize((px*d-py*c)/D),Y=normalize((py*a-px*b)/D);
 vec4 t=texture2D(tN,vW.xz/4096.+.5/1024.);vec3 N;N.xz=t.rg*2.-1.;N.y=sqrt(max(.05,1.-dot(N.xz,N.xz)));vec3 M=normalize(N-(X*hx+Y*hy)/e);
 float l0=max(dot(N,tS),0.)*t.b,l1=max(dot(M,tS),0.)*t.b,in1=smoothstep(.2,.14,abs(q.x));l1*=1.-in1*.25*(1.-smoothstep(.2,.7,tS.y));
 float r=(l1+tA)/(l0+tA)*mix(1.,.80,in1),o=tK*vT.z*smoothstep(.268,.19,abs(q.x)+(ns(q*7.)-.5)*.05)*smoothstep(160.,90.,vD.x);gl_FragColor=vec4(vec3(mix(1.,clamp(r,.25,1.45),o)*.5),1.);}`});
 const M=new THREE.Mesh(g,m);M.frustumCulled=false;M.renderOrder=1;scene.add(M);let i=0,run=[0,0],last=[null,null];const hw=.27;
 return{M,clear(){p.fill(0);last=[null,null];pa.needsUpdate=true},put(s,x,z,yaw,on){const L=last[s];if(!on){last[s]=null;return}const wx=Math.cos(yaw)*hw,wz=Math.sin(yaw)*hw;if(!L){last[s]=[x,z,x-wx,z-wz,x+wx,z+wz,0];return}const d=Math.hypot(x-L[0],z-L[1]);if(d<.4)return;if(d>3){last[s]=null;return}
   const k=i++%(n*2),b=k*12,q=[[L[2],L[3]],[L[4],L[5]],[x-wx,z-wz],[x+wx,z+wz]],v0=run[s]%111,v1=v0+d;q.forEach(([a,c],j)=>{p.set([a,Land.h(a,c)+.03,c],b+j*3);uv.set([j&1?hw:-hw,j<2?v0:v1,j<2?L[6]:1],b+j*3)});run[s]=v1;
   last[s]=[x,z,x-wx,z-wz,x+wx,z+wz,1];pa.addUpdateRange(b,12);ua.addUpdateRange(b,12);pa.needsUpdate=ua.needsUpdate=true;u.tN.value=U.uN.value;
   u.tK.value=G.w?[1,1,.45,.4,.9][G.w.kind]:1;u.tA.value=clamp(hemi.intensity/Math.max(.3,sun.intensity)*.6,.02,1.5)}}})();
