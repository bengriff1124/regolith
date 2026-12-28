// ===== Models for the trip: engine plume, re-entry plasma, rocket, launch site, capsule, parachutes, smoke =====
// Units are metres. Materials here do not use onLand(), because nothing here stands on the 4 km land.

// Two small tiling pictures that many effects read instead of computing noise per pixel.
// `relief`: slopes of a cratered plain (rg), fresh ejecta (b), soft noise (a). `noise`: soft, billowy, fine and streaky noise.
const SpaceTex=(()=>{let relief,noise,puff;
 const tile=(N,data,mip=true)=>{const t=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;
  t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.generateMipmaps=mip;t.anisotropy=4;t.needsUpdate=true;return t};
 // tiling value noise with `f` cells across
 const layer=(N,f,r)=>{const g=new Float32Array(f*f).map(()=>r()),o=new Float32Array(N*N);
  for(let y=0;y<N;y++){const v=y*f/N,j=v|0,b=v-j,B=b*b*(3-2*b),j1=(j+1)%f;for(let x=0;x<N;x++){const u=x*f/N,i=u|0,a=u-i,A=a*a*(3-2*a),i1=(i+1)%f;
   o[y*N+x]=(g[j*f+i]*(1-A)+g[j*f+i1]*A)*(1-B)+(g[j1*f+i]*(1-A)+g[j1*f+i1]*A)*B}}return o};
 const fbm=(N,f,n,r,fold)=>{const o=new Float32Array(N*N);let a=.5,s=0;for(let k=0;k<n&&f<=N/2;k++){const l=layer(N,f,r);for(let i=0;i<o.length;i++)o[i]+=a*(fold?1-Math.abs(l[i]*2-1):l[i]);s+=a;a*=.52;f*=2}for(let i=0;i<o.length;i++)o[i]/=s;return o};
 return{
 get relief(){if(relief)return relief;const N=512,r=rng(21),h=fbm(N,6,6,r).map(v=>v*9),e=new Float32Array(N*N),soft=fbm(N,4,6,r);
  for(let k=0;k<620;k++){const R0=Math.min(58,3.2*Math.pow(1-r()*.998,-.52)),cx=r()*N,cy=r()*N,old=Math.pow(r(),.6),fresh=old<.22?1:0,q=Math.ceil(R0*2.1),dp=R0*.36*(1-old*.72);
   for(let y=-q;y<=q;y++)for(let x=-q;x<=q;x++){const d=Math.hypot(x,y)/R0;if(d>2.1)continue;const i=((cy+y+N*2|0)%N)*N+((cx+x+N*2|0)%N);
    const bowl=d<1?(d*d*.95+.05*d-1):0,rim=.24*Math.exp(-Math.pow((d-1)/(d<1?.13:.36),2));h[i]+=dp*(bowl+rim+(d<1?.12:0)*(1-d));
    if(fresh)e[i]=Math.max(e[i],smooth(2.1,.7,d)*(.55+.45*Math.sin(Math.atan2(y,x)*9+k)))}}
  const D=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,a=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],b=h[(y+1)%N*N+x]-h[(y+N-1)%N*N+x];
   D[i*4]=clamp(a*.32+.5)*255;D[i*4+1]=clamp(b*.32+.5)*255;D[i*4+2]=clamp(e[i])*255;D[i*4+3]=clamp(soft[i]*1.7-.35)*255}return relief=tile(N,D)},
 get noise(){if(noise)return noise;const N=256,r=rng(33),a=fbm(N,4,6,r),b=fbm(N,5,5,r,1),c=fbm(N,16,4,r),d=fbm(N,3,6,r),D=new Uint8Array(N*N*4);
  for(let i=0;i<N*N;i++){D[i*4]=clamp(a[i]*1.8-.4)*255;D[i*4+1]=clamp(b[i]*1.7-.55)*255;D[i*4+2]=clamp(c[i]*1.8-.4)*255;D[i*4+3]=clamp(d[i]*1.8-.4)*255}return noise=tile(N,D)},
 // four smoke puffs built from many round lobes: normal (rg), depth of the folds (b), how solid (a)
 get puff(){if(puff)return puff;const M=128,N=M*2,D=new Uint8Array(N*N*4),r=rng(8);
  for(let v=0;v<4;v++){const S=[];for(let i=0;i<54;i++){const a=r()*TAU,d=Math.sqrt(r())*.56,q=.13+.2*r()*(1-d);S.push([Math.cos(a)*d,Math.sin(a)*d,r()*.3*(1-d),q])}S.push([0,0,0,.5]);
   for(let y=0;y<M;y++)for(let x=0;x<M;x++){const X0=(x+.5)/M*2-1,Y=(y+.5)/M*2-1;let z=-1,nx=0,ny=0,z2=-1,cov=0;for(const s of S){const u=X0-s[0],w=Y-s[1],q=s[3]*s[3]-u*u-w*w;if(q>0){const h=s[2]+Math.sqrt(q);cov+=q/(s[3]*s[3]);if(h>z){z2=z;z=h;nx=u/s[3];ny=w/s[3]}else if(h>z2)z2=h}}
    const i=(((v>>1)*M+y)*N+(v&1)*M+x)*4,rr=Math.hypot(X0,Y),al=z>-1?clamp(cov*.42)*smooth(1,.66,rr):0;D[i]=(clamp(nx*.55+X0*.45,-1,1)*.5+.5)*255;D[i+1]=(clamp(ny*.55+Y*.45,-1,1)*.5+.5)*255;D[i+2]=clamp(.35+(z-z2)*2.4)*255;D[i+3]=al*255}}
  puff=tile(N,D);puff.wrapS=puff.wrapT=THREE.ClampToEdgeWrapping;return puff}}})();

// ----- glowing gas: a ray is followed through the gas inside a simple hull, so it looks right from every side -----
const GAS_VERT=`varying vec3 vP;varying vec3 vO;uniform vec4 uHull;void main(){vec3 p=position;float l=-p.y;p.xz*=mix(uHull.x,uHull.y,pow(l,uHull.w));p.y*=uHull.z;
 vP=p;vO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const gasMat=(body,u,steps)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,defines:{STEPS:steps},
 uniforms:Object.assign({uT:U.uT,uP:{value:0},uW:{value:0},uK:{value:1},uNo:{value:SpaceTex.noise},uHull:{value:new THREE.Vector4(1,1,1,1)}},u),vertexShader:GAS_VERT,
 fragmentShader:`varying vec3 vP;varying vec3 vO;uniform float uT,uP,uW,uRad,uK;uniform sampler2D uNo;uniform vec4 uHull;
${body}
void main(){vec3 rd=normalize(vP-vO);
 // enter and leave the straight cylinder around the hull
 float R=max(uHull.x,uHull.y),a=dot(rd.xz,rd.xz),b=dot(vO.xz,rd.xz),c=dot(vO.xz,vO.xz)-R*R,q=b*b-a*c;if(q<0.||a<1e-6)discard;q=sqrt(q);float t0=(-b-q)/a,t1=(-b+q)/a;
 float ya=(HI-vO.y)/rd.y,yb=(-uHull.z-vO.y)/rd.y;t0=max(t0,min(ya,yb));t1=min(t1,max(ya,yb));t0=max(t0,0.);if(t1<=t0)discard;
 // every pixel is drawn once: by the front of the hull, or by its back when the camera is inside
 bool inside=length(vO.xz)<R&&vO.y<HI&&vO.y>-uHull.z;if(gl_FrontFacing==inside)discard;
 float dt=(t1-t0)/float(STEPS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=vec3(0.);
 for(int i=0;i<STEPS;i++)s+=gas(vO+rd*(t0+dt*(float(i)+j)));
 s*=dt*uK;
#ifdef OCC
 gl_FragColor=vec4(s,1.-exp(-OCC*dot(s,vec3(.4))/uK));
#else
 gl_FragColor=vec4(s,1.);
#endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
const gasHull=()=>new THREE.CylinderGeometry(1,1,1,28,10).translate(0,-.5,0);
const GAS=[];
// Plume of an engine. r: radius at the nozzle, h: length at sea level. uP: power. uW: 0 thick air, 1 vacuum.
// In thick air the jet stays narrow and shows shock diamonds. In thin air nothing holds it together, so it spreads out and fades.
function makeFlame(r,h){const m=gasMat(`#define HI 0.
vec3 gas(vec3 p){float l=-p.y/uRad,w=uW*uW,L=uHull.z/uRad,q=length(p.xz)/uRad;
 float wide=.86+l*.018*(1.-w)+w*2.6*(1.-exp(-l*.22))+w*l*.33;
 float n=texture2D(uNo,vec2(atan(p.x,p.z)*.4774648+l*.02,l*.05-uT*2.1)).g,n2=texture2D(uNo,vec2(p.x,p.z)*.11/uRad+vec2(uT*1.3,l*.09-uT*3.)).r;
 float e=q/(wide*(1.+(n-.5)*.34*(1.-w)*smoothstep(0.,5.,l))),fade=pow(1.-clamp(l/L,0.,1.),1.5);
 // shock diamonds: bright discs, evenly spaced, washing out down the jet
 float sp=mix(2.3,5.5,uW),ph=fract(l/sp+.12)-.5,dia=exp(-ph*ph*46.)*exp(-pow(q/.34,2.))*exp(-l*.10)*(1.-smoothstep(.0,.55,uW));
 float cone=exp(-pow(e*1.9,2.))*exp(-l*mix(.10,.55,w)),jac=exp(-pow(e*1.25,4.))*(.35+.95*n2)*fade;
 float skin=exp(-pow((e-.86)*4.2,2.))*fade*w; // the edge of a vacuum plume is a little brighter
 vec3 c=vec3(1.,.80,.62)*cone*mix(6.5,1.7,w)+vec3(1.,.93,1.)*dia*16.;
 c+=mix(vec3(1.,.40,.12),vec3(.95,.52,.36),exp(-l*.12))*jac*3.6*(1.-w);
 c+=vec3(.34,.44,.85)*(jac*.20+skin*.42)*w/(1.+l*l*.02);
 return c*uP/uRad/(1.+w*(.6+wide*wide*.16));}`,{uRad:{value:r}},[8,12,18][Q.tier]);
 const M=new THREE.Mesh(gasHull(),m),u=m.uniforms;M.frustumCulled=false;M.renderOrder=8;
 M.onBeforeRender=()=>{u.uK.value=HDR&&Q.tier?1:.42;const w=u.uW.value,L=h*(1.25+w*.5);u.uHull.value.set(r*(1.25+w*.3),r*(1.3+L/r*.03+w*w*(3.2+L/r*.36)),L,.55);u.uHull.value.x=Math.min(u.uHull.value.x,u.uHull.value.y)};GAS.push(m);return M}
// Glowing air in front of and behind a capsule. The shield points down (-y). uP: heating.
// A strong shock stands in front of the shield. The hot gas flows around the edge, closes behind, and leaves a trail.
function makePlasma(r=1.95){const m=gasMat(`#define HI 26.
vec3 gas(vec3 p){float y=p.y,q=length(p.xz),R=uRad,hot=clamp(uP,0.,1.6);
 float n=texture2D(uNo,vec2(atan(p.x,p.z)*.4774648,y*.035-uT*1.7)).g,n2=texture2D(uNo,vec2(p.x+p.z,y*.35-uT*9.)*.07).r;
 float front=-.95+q*q/(R*R)*.52; // where the shock stands
 float cap=exp(-pow((y-front-.16)*3.4,2.))*smoothstep(R*1.32,R*.55,q);
 float body=y<2.6?R*(1.16+.05*y):R*(.95*exp(-(y-2.6)*.42)+.34+.018*(y-2.6)); // the wake: wide, then a neck, then a slow spread
 float e=q/(body*(.86+.3*n)),sheath=smoothstep(R*2.2,R*1.6,q)*exp(-pow((e-.9)*4.,2.))*smoothstep(-.5,.7,y)*exp(-max(y,0.)*.17);
 float wake=exp(-e*e*2.6)*smoothstep(R*2.2,R*1.5,q)*smoothstep(1.8,5.,y)*pow(1.-clamp(y/26.,0.,1.),1.4)*(.45+.9*n2);
 vec3 cool=vec3(1.,.20,.04),warm=vec3(1.,.38,.15),white=vec3(1.,.52,.38),c=mix(cool,warm,smoothstep(.1,.6,hot));
 vec3 s=mix(c,white,smoothstep(.5,1.4,hot))*cap*7.;s+=mix(c,vec3(1.,.30,.16),.4)*sheath*.75;s+=mix(c,vec3(.95,.26,.30),.4)*wake*1.5;
 return s*hot*.24;}`,{uRad:{value:r}},[10,16,24][Q.tier]);
 const M=new THREE.Mesh(gasHull(),m);M.frustumCulled=false;M.renderOrder=8;
 // hull from 26 m behind the shield to 1.4 m in front of it
 m.vertexShader=m.vertexShader.replace('p.y*=uHull.z;','p.y=mix(26.,-uHull.z,l);');m.uniforms.uHull.value.set(r*2.3,r*2.3,1.4,1);m.defines.OCC='.55';m.blending=THREE.CustomBlending;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;M.onBeforeRender=()=>{m.uniforms.uK.value=HDR&&Q.tier?1:.42};GAS.push(m);return M}

// ----- parts shared by the rocket and the launch site -----
// Wear: what use does to a plain material. Paint rubs off to bare metal on edges (found from how fast the surface turns), rain and handling
// leave streaks, polish comes and goes, engine bells show the colors of heated metal, the heat shield is made of tiles. Two reads of one small
// picture, no extra textures. Light quality leaves it out. k: 0 paint, 1 bare metal, 2 engine bell, 3 heat shield, 4 concrete and walls, 5 paint with seams around the y axis
const wear=(m,k)=>{m.userData.hz=1;m.customProgramCacheKey=()=>'wear'+(Q.tier?k:'');m.onBeforeCompile=s=>{hzUni(s);if(!Q.tier)return;s.uniforms.uNo={value:SpaceTex.noise};
 s.vertexShader='varying vec3 wQ,wN;varying vec2 wU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwQ=position;wN=normal;wU=uv;');
 s.fragmentShader='#define WEAR '+k+'\nvarying vec3 wQ,wN;varying vec2 wU;uniform sampler2D uNo;float wR=0.,wM=0.,wG=1.;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec4 w1=texture2D(uNo,wQ.xz*.31+wQ.y*vec2(.23,.19)),w2=texture2D(uNo,vec2((wQ.x+wQ.z)*.85+wQ.y*.05,wQ.y*.07+wQ.x*.03));float wp=length(fwidth(wQ)),wn=w1.r*.6+w2.b*.4;vec3 cd=diffuseColor.rgb;
#if WEAR==0||WEAR==5
float cu=length(fwidth(wN))/max(wp,1e-4),up=1.-abs(normalize(wN).y),we=smoothstep(10.,17.,cu)*(1.-smoothstep(23.,28.,cu))*(1.-smoothstep(.015,.05,wp))*smoothstep(.36,.52,wn);
cd*=(.88+.18*w1.r)*(1.-.18*up*smoothstep(.52,.8,w2.b));wR=(w1.g-.5)*.34;
#if WEAR==5
{float q=wQ.y/.62,a=atan(wQ.z,wQ.x)*1.9098593,r=max(length(wQ.xz),.2);vec2 e=vec2(abs(fract(q)-.5)*.62,abs(fract(a+floor(q)*.5)-.5)*r/1.9098593);e=vec2(.31,.5*r/1.9098593)-e;
 float d=min(e.x,e.y),h=max(wp,.004),l=(1.-smoothstep(h,h*2.,d))*min(1.,.012/h);vec2 rv=e.x<e.y?vec2(fract(a*r/1.9098593/.075)-.5,(e.x-.03)/.075):vec2(fract(wQ.y/.075)-.5,(e.y-.03)/.075);
 float t=(1.-smoothstep(.12,.2,length(rv)))*(1.-smoothstep(.008,.02,wp));cd*=(1.-.5*l)*(1.-.32*t);cd*=.95+.09*fract(sin(floor(q)*7.3+floor(a+floor(q)*.5)*3.1)*437.);wR+=.12*fract(sin(floor(q)*5.1+floor(a+floor(q)*.5)*9.7)*217.)-.06;we=max(we,l*smoothstep(.5,.66,wn));}
#endif
cd=mix(cd,vec3(.46,.46,.45),we);wM=we*.85;wR-=we*.14;
#elif WEAR==1
cd*=.80+.34*w1.r;wR=(w1.g-.45)*.5+.10*smoothstep(.5,.8,w2.b);
#elif WEAR==2
{float v=wU.y;vec3 h=mix(vec3(.30,.27,.25),vec3(.52,.38,.20),smoothstep(.18,.34,v));h=mix(h,vec3(.34,.20,.30),smoothstep(.34,.48,v+w1.r*.08));h=mix(h,vec3(.20,.25,.38),smoothstep(.50,.62,v+w1.r*.08));h=mix(h,vec3(.40,.38,.36),smoothstep(.66,.84,v));
 float c=.5+.5*cos(wU.x*753.98);h*=mix(1.,.72+.4*c,1.-smoothstep(.01,.03,wp));float so=smoothstep(.45,.75,w2.b*.6+v*.42);cd=mix(h,vec3(.035,.032,.03),so*.75);if(!gl_FrontFacing){cd=vec3(.05,.045,.042)*(.7+.6*w1.r);so=1.;}wR=-.06+(w1.g-.5)*.3+so*.4;wM=-so*.6;}
#elif WEAR==3
{vec2 g=wQ.xz/.30;g.x+=floor(g.y)*.5;vec2 f=abs(fract(g)-.5);float e=.5-max(f.x,f.y),h=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.5),gp=(1.-smoothstep(.014,.014+max(wp*4.,.03),e))*min(1.,.02/max(wp,.004));
 cd*=(.80+.35*h)*(.6+.8*w1.r)*(1.-.6*gp);cd=mix(cd,vec3(.03,.028,.026),smoothstep(.45,.7,w1.g)*.6);wR=.05-.15*h;wG=(.80+.3*h)*(.55+.9*w1.r)*(1.-.35*gp);}
#else
cd*=(.80+.32*w1.r)*(1.-.16*smoothstep(.5,.85,w2.b)*(1.-abs(normalize(wN).y)))*(.90+.18*w1.b);
#endif
diffuseColor.rgb=cd;`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+wR,.06,1.);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=clamp(metalnessFactor+wM,0.,1.);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=wG;')};return m};
const SM=(()=>{const M={},f=(k,o,w)=>M[k]||(M[k]=w===undefined?new THREE.MeshStandardMaterial(o):wear(new THREE.MeshStandardMaterial(o),w));return{
 get white(){return f('w',{color:'#dedcd6',roughness:.46},0)},get cap(){return f('wp',{color:'#dedcd6',roughness:.44},5)},get steel(){return f('s',{color:'#a2a6a7',roughness:.38,metalness:.92},1)},get dark(){return f('d',{color:'#1b1d1f',roughness:.7,metalness:.2},0)},
 get bell(){return f('b',{color:'#4b423c',roughness:.36,metalness:.92,side:THREE.DoubleSide},2)},get orange(){return f('o',{color:'#c8420f',roughness:.52},0)},get foil(){return f('f',{color:'#c98f3a',roughness:.32,metalness:1,normalMap:mGold.normalMap,normalScale:mGold.normalScale})},
 get gray(){return f('g',{color:'#767c7e',roughness:.62,metalness:.3},0)},get glass(){return f('gl',{color:'#07090c',roughness:.06,metalness:.4})},get conc(){return f('c',{color:'#8f8c84',roughness:.92},4)},
 get bldg(){return f('bl',{color:'#c9c8c2',roughness:.8},4)},get shield(){return f('sh',{color:'#3a2417',roughness:.9,emissive:'#ff5a1c',emissiveIntensity:0},3)}}})();
const cnv=(w,h,draw,data)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(!data)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
// The skin of one stage: painted panels, rivets, welds, bare metal on the ribbed rings and where paint wore off, frost over the cold tank, soot, letters.
// Also gives a height picture for bumps, and a small one with roughness (green) and metal (blue).
function skin(len,o){const w=1024,h=Math.min(2048,Math.round(len*60)),r=rng(o.seed),Y=m=>h-m/len*h,X0=a=>a/360*w;const B0=document.createElement('canvas');B0.width=w;B0.height=h;const b=B0.getContext('2d');b.fillStyle='#808080';b.fillRect(0,0,w,h);
 const E0=document.createElement('canvas'),ez=.5;E0.width=w*ez;E0.height=h*ez;const e=E0.getContext('2d');e.scale(ez,ez);const mr=(ro,me,al=1)=>`rgba(0,${Math.round(ro*255)},${Math.round(me*255)},${al})`;e.fillStyle=mr(o.rough||.42,.03);e.fillRect(0,0,w,h);
 const map=cnv(w,h,x=>{x.fillStyle='#dcdad3';x.fillRect(0,0,w,h);
  // panels, each a slightly different white
  for(let m=0;m<len;m+=2.05)for(let k=0;k<8;k++){const q=r()*.13;x.fillStyle=r()<.6?`rgba(82,84,86,${q})`:`rgba(255,255,255,${q*2})`;x.fillRect(k*w/8,Y(m+2.05),w/8,h/len*2.05);e.fillStyle=mr(.30+r()*.30,.03);e.fillRect(k*w/8,Y(m+2.05),w/8,h/len*2.05)}
  for(let m=2.05;m<len;m+=2.05){x.fillStyle='rgba(60,62,64,.42)';x.fillRect(0,Y(m)-1,w,2);b.fillStyle='#5a5a5a';b.fillRect(0,Y(m)-1,w,2.4);x.fillStyle='rgba(50,52,54,.35)';b.fillStyle='#9a9a9a';for(let i=0;i<w;i+=8){x.fillRect(i,Y(m)-6,1.6,1.6);b.fillRect(i,Y(m)-6,2,2)}}
  for(let k=0;k<8;k++){x.fillStyle='rgba(60,62,64,.28)';x.fillRect(k*w/8,0,1.6,h);b.fillStyle='#626262';b.fillRect(k*w/8,0,2,h)}
  // paint worn through to metal: along the seams, more often near the bottom, in small groups of chips
  for(let i=0;i<len*13;i++){const m=2.05*(1+Math.floor(r()*r()*(len/2.05-1))),n=2+r()*7,c=r()*w,v=r()<.72;for(let j=0;j<n;j++){const X=v?c+(r()-.5)*60:Math.round(c/w*8)*w/8+(r()-.5)*7,V=v?Y(m)+(r()-.5)*7:Y(m)+(r()-.5)*90,p=1+r()*r()*5,q=1+r()*2;x.fillStyle='#8f9192';x.fillRect(X,V,p,q);e.fillStyle=mr(.3,.9);e.fillRect(X-.5,V-.5,p+1,q+1);b.fillStyle='#6c6c6c';b.fillRect(X,V,p,q)}}
  for(const[a0,a1]of o.metal||[]){const t=Y(a1),d=Y(a0)-t;for(let i=0;i<w;i+=16){const g=Math.round(186+r()*30);x.fillStyle=`rgb(${g},${g+1},${g})`;x.fillRect(i,t,16,d);e.fillStyle=mr(.24+r()*.2,.93);e.fillRect(i,t,16,d)}for(let i=0;i<260;i++){x.fillStyle=`rgba(${r()<.5?'70,66,62':'214,216,216'},${r()*.12})`;x.fillRect(r()*w,t+r()*d,8+r()*60,1.5)}x.fillStyle='rgba(40,40,42,.7)';x.fillRect(0,t-1,w,2.5);x.fillRect(0,t+d-1,w,2.5)}
  for(const[a0,a1]of o.ribs||[]){for(let i=0;i<w;i+=9){x.fillStyle='rgba(40,42,44,.20)';x.fillRect(i,Y(a1),3.4,Y(a0)-Y(a1));b.fillStyle='#d0d0d0';b.fillRect(i+4,Y(a1),4,Y(a0)-Y(a1))}}
  for(const[a0,a1,c]of o.bands||[]){x.fillStyle=c;x.fillRect(0,Y(a1),w,Y(a0)-Y(a1));e.fillStyle=mr(.4,.02);e.fillRect(0,Y(a1),w,Y(a0)-Y(a1));for(let i=0;i<90;i++){const p=1+r()*7,X=r()*w,V=Y(r()<.5?a0:a1)-1.5+(r()-.5)*3;x.fillStyle='#9a9c9c';x.fillRect(X,V,p,2.4);e.fillStyle=mr(.3,.9);e.fillRect(X,V,p,2.4)}}
  // black squares show from far away whether the rocket is rolling
  for(const[a0,a1]of o.checks||[])for(const k of[0,2])for(let j=0;j<2;j++){x.fillStyle='#1c1e20';x.fillRect(((k+j)%4)*w/4,Y(a0+(a1-a0)*(j+1)/2),w/4,(Y(a0)-Y(a1))/2);e.fillStyle=mr(.5,.02);e.fillRect(((k+j)%4)*w/4,Y(a0+(a1-a0)*(j+1)/2),w/4,(Y(a0)-Y(a1))/2)}
  // frost: thin, bluish white, patchy, with runs where it slid down
  for(const[a0,a1]of o.frost||[]){const t=Y(a1),d=Y(a0)-t;x.save();x.beginPath();x.rect(0,t,w,d);x.clip();x.fillStyle='rgba(236,243,250,.5)';x.fillRect(0,t+5,w,d-10);e.fillStyle=mr(.86,0,.88);e.fillRect(0,t+5,w,d-10);for(let i=0;i<900;i++){const q=8+r()*46;x.fillStyle=`rgba(${r()<.7?'248,252,255':'176,188,198'},${.05+r()*.09})`;x.beginPath();x.ellipse(r()*w,t+r()*d,q*.55,q*(1+r()*1.6),0,0,TAU);x.fill()}
   for(let i=0;i<120;i++){x.fillStyle=`rgba(120,132,142,${.08+r()*.12})`;x.fillRect(r()*w,t+r()*d*.8,1+r()*2,20+r()*110)}x.restore()}
  for(let i=0;i<220;i++){x.fillStyle=`rgba(80,74,66,${r()*.06})`;x.fillRect(r()*w,r()*h,1+r()*3,30+r()*180)}
  if(o.soot){const top=Y(o.soot),lay=(c,A,B)=>{const g=c.createLinearGradient(0,h,0,top);g.addColorStop(0,A(.86));g.addColorStop(.3,A(.42));g.addColorStop(1,A(0));c.fillStyle=g;c.fillRect(0,0,w,h);
    // tongues of soot where the exhaust curled back up the hull
    for(const[u,l,p,q]of B){const g=c.createLinearGradient(0,h,0,h-l);g.addColorStop(0,A(q));g.addColorStop(.55,A(q*.6));g.addColorStop(1,A(0));c.fillStyle=g;for(const U0 of[u-w,u,u+w]){c.beginPath();c.moveTo(U0-p,h);c.quadraticCurveTo(U0-p*.7,h-l*.6,U0,h-l);c.quadraticCurveTo(U0+p*.7,h-l*.6,U0+p,h);c.fill()}}};
   const B=Array.from({length:46},()=>[r()*w,(h-top)*(.35+r()*.95),10+r()*46,.08+r()*.20]);lay(x,a=>`rgba(26,23,21,${a})`,B);lay(e,a=>mr(.88,0,a),B)}
  if(o.text){const f=o.text[2]/(TAU*2.1)*w,F=`800 ${f}px "Saira Semi Condensed","Arial Narrow",Arial`;for(const a of[62,242]){x.save();x.translate(X0(a),Y(o.text[1]));x.rotate(-Math.PI/2);x.font=F;x.fillStyle='#20262c';x.textAlign='left';x.textBaseline='middle';x.fillText(o.text[0],0,0,len*60*.5);x.restore()}}
  for(let i=0;i<(o.hatch||0);i++){const u=r()*w,v=Y(1.5+r()*(len-3));x.strokeStyle='rgba(50,52,54,.55)';x.lineWidth=1.6;x.strokeRect(u,v,46,34)}
 });map.wrapS=THREE.RepeatWrapping;const bump=new THREE.CanvasTexture(B0);bump.wrapS=THREE.RepeatWrapping;bump.anisotropy=4;const orm=new THREE.CanvasTexture(E0);orm.wrapS=THREE.RepeatWrapping;orm.anisotropy=4;
 return new THREE.MeshStandardMaterial({map,bumpMap:bump,bumpScale:1.4,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1})}
// the same shape, with v running evenly along the profile, for pictures that must not be stretched
const evenV=(g,P)=>{const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,L[Math.round(u.getY(i)*(P.length-1))]/L[P.length-1]);return g};
const lathe=(P,n=48)=>new THREE.LatheGeometry(P.map(p=>new THREE.Vector2(...p)),n);
// an engine bell with the true curve: a narrow throat, then a wide bell that straightens at the end
const bell=(r,h,n=26)=>{const P=[[r*.5,h*1.32],[r*.5,h*1.16],[r*.27,h]];for(let i=1;i<=9;i++){const t=i/9;P.push([r*(.27+.73*Math.pow(t,.62)),h*(1-t)])}return lathe(P,n)};
const pipe=(pts,r,n=20)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,7);

// ----- the rocket: our own design. First stage 34 m, second stage, cargo ring with the lander, crew capsule with an escape tower -----
function makeRocket(){const S1=new THREE.Group(),S2=new THREE.Group(),S3=new THREE.Group(),S4=new THREE.Group(),{add,cyl,sph,box,bar,bake}=K,W0=SM.white,D=SM.dark,S=SM.steel,O=SM.orange,cs=(a,q,y)=>[Math.cos(a)*q,y,Math.sin(a)*q];
 const team=(SAVE.team||'Homeward').toUpperCase();
 const A=skin(32,{seed:5,frost:[[14.4,28.6]],ribs:[[11.2,14.2],[29,32]],metal:[[0,2.05],[11.2,14.2],[29,32]],bands:[[10.6,11.1,'#c8420f'],[28.7,29,'#c8420f']],soot:9,text:[team,15.2,1.5],hatch:7});
 add(S1,cyl(2.1,2.1,32,56,true),A,0,17,0);add(S1,lathe([[2.1,33],[2.13,33.05],[2.13,33.4],[2.1,33.5],[2.1,35.3],[1.2,35.32]],56),D,0,0,0);
 for(let i=0;i<48;i++){const a=i/48*TAU;add(S1,box(.05,1.7,.05,.01),D,...cs(a,2.13,34.4))}
 // boat tail, heat shield plate, engines on a ring and one in the middle, with feed pipes
 add(S1,lathe([[2.1,1],[2.16,.9],[2.34,-.1],[2.3,-.35],[2.2,-.38]],56),D);add(S1,cyl(2.2,2.2,.1,48),SM.gray,0,-.3,0);
 for(let i=0;i<7;i++){const a=i/6*TAU+.26,q=i<6?1.46:0,p=cs(a,q,0);add(S1,bell(.58,1.25,28),SM.bell,p[0],-1.75,p[2]);add(S1,new THREE.TorusGeometry(.575,.025,6,26),S,p[0],-1.74,p[2],Math.PI/2);add(S1,new THREE.TorusGeometry(.33,.03,6,20),S,p[0],-.95,p[2],Math.PI/2)}
 // swept fins with a thick root and thin edge
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.785,sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(1.75,-.55);sh.lineTo(1.75,.7);sh.lineTo(.9,2.6);sh.lineTo(0,5.2);sh.closePath();
  const g=new THREE.ExtrudeGeometry(sh,{depth:.10,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:1}).translate(2.06,.1,-.05);add(S1,g,i%2?W0:O,0,0,0,0,-a,0);add(S1,box(.36,5.4,.36,.1),D,...cs(a,2.12,2.75),0,-a)}
 // cable tunnels, the outside pipe for liquid oxygen, small control jets, cameras
 for(const a of[.1,3.24])add(S1,box(.22,30,.3,.08),SM.gray,...cs(a,2.16,17),0,-a);
 {const a=1.75,p=q=>cs(a,q,0);add(S1,pipe([[p(2.1)[0],14.6,p(2.1)[2]],[p(2.42)[0],13.9,p(2.42)[2]],[p(2.42)[0],8,p(2.42)[2]],[p(2.42)[0],2.6,p(2.42)[2]],[p(2.15)[0],1.6,p(2.15)[2]]],.17,30),S);for(const y of[4,6.5,9,11.5])add(S1,box(.5,.1,.5,.02),D,...cs(a,2.3,y),0,-a)}
 for(const a of[.785,2.356,3.927,5.498]){add(S1,box(.34,.8,.5,.08),W0,...cs(a,2.2,32.2),0,-a);for(const s of[-.24,.24])add(S1,cyl(.05,.09,.16,10),S,...cs(a,2.4,32.2+s),0,0,Math.PI/2)}
 // ---- second stage ----
 const B1=skin(9.4,{seed:9,frost:[[1.2,7.4]],ribs:[[7.7,9.2]],metal:[[0,1.1]],checks:[[7.7,9.2]],bands:[[7.5,7.68,'#c8420f']],hatch:3});
 add(S2,cyl(2.1,2.1,9.4,56,true),B1,0,4.7,0);add(S2,lathe([[2.1,0],[1.95,-.12],[1.5,-.3],[.6,-.42],[.05,-.45]],40),SM.foil);
 add(S2,bell(1.0,1.75,36),SM.bell,0,-2.35,0);add(S2,new THREE.TorusGeometry(1,.03,6,36),S,0,-2.34,0,Math.PI/2);for(let i=0;i<3;i++){const a=i/3*TAU;bar(S2,S,cs(a,1.4,-.25),cs(a,.34,-.75),.05);add(S2,sph(.33,16),SM.foil,...cs(a+1,1.35,-.42))}
 for(const a of[.1,3.24])add(S2,box(.2,8.6,.26,.07),SM.gray,...cs(a,2.15,4.7),0,-a);
 // cargo ring with the lander inside, radiators, then the crew capsule
 const C=skin(2.6,{seed:14,hatch:2,rough:.4});add(S2,cyl(2.1,2.1,2.6,56,true),C,0,10.7,0);for(let i=0;i<8;i++){const a=i/8*TAU+.2;add(S2,box(.05,1.7,1.0,.02),i%2?W0:SM.foil,...cs(a,2.14,10.7),0,-a)}
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.785;add(S2,box(.3,.5,.5,.06),SM.gray,...cs(a,2.2,11.6),0,-a);for(const s of[-1,1])add(S2,cyl(.05,.1,.18,10),S,...cs(a,2.38,11.6+s*.2))}
 add(S2,lathe([[2.1,12],[2.12,12.06],[2.12,12.3],[2.0,12.38]],56),D);
 add(S3,lathe([[2.0,12.38],[1.96,12.7],[.98,14.75],[.8,14.98],[.62,15.05]],56),SM.cap);for(const a of[1.0,2.0,-1.1]){const q=1.44,o=add(S3,sph(.2,14),SM.glass,...cs(a,q,13.75));o.scale.set(.5,1.2,1);o.rotation.set(0,-a,.44)}
 add(S3,box(.06,1.15,.8,.05),SM.gray,...cs(.45,1.56,13.55),0,-.45,.44);add(S3,lathe([[1.27,14.15],[1.31,14.13],[1.27,14.26]],48),O);
 add(S3,cyl(1.98,1.9,.12,40),SM.shield,0,12.4,0);
 // escape tower: a lattice, a solid motor with tilted nozzles, a pointed cap
 for(let i=0;i<4;i++){const a=i*Math.PI/2,b=a+Math.PI/2;bar(S4,S,cs(a,.6,15),cs(a,.26,17.1),.035);for(let k=0;k<4;k++){const f=k/4,q0=.6-.34*f,q1=.6-.34*(f+.25);bar(S4,S,cs(a,q0,15+2.1*f),cs(b,q1,15+2.1*(f+.25)),.02)}add(S4,cyl(.05,.11,.32,12,true),SM.bell,...cs(a+.4,.36,17.25),0,0,0)}
 add(S4,cyl(.27,.27,3.1,24),W0,0,18.7,0);add(S4,cyl(.275,.275,.3,24),O,0,19.8,0);add(S4,lathe([[.27,20.25],[.2,20.7],[.05,21.2],[0,21.25]],24),W0);
 const a=bake(S1),b=bake(S2),c=bake(S3),t=bake(S4);b.position.y=c.position.y=t.position.y=35.6;const g=new THREE.Group();g.add(a,b,c,t);g.userData={a,b,c,t};return g}

// ----- the launch site. The ground is at y=-4, the rocket stands at 0 -----
function makeSite(){const g=new THREE.Group(),q=new THREE.Group(),{add,box,cyl,sph,bar,bake}=K,S=SM.steel,Gy=SM.gray,D=SM.dark,O=SM.orange,W0=SM.white,C=SM.conc,B0=SM.bldg,V=new THREE.Vector3();
 // concrete with slabs, stains, burn marks and painted lines
 const slab=cnv(1024,1024,(x,w)=>{const r=rng(17);x.fillStyle='#96928a';x.fillRect(0,0,w,w);for(let j=0;j<16;j++)for(let i=0;i<16;i++){const k=r()*.10;x.fillStyle=r()<.5?`rgba(40,38,34,${k})`:`rgba(235,230,218,${k})`;x.fillRect(i*64,j*64,64,64)}
  for(let i=0;i<900;i++){x.fillStyle=`rgba(${r()<.6?'52,47,42':'190,184,172'},${r()*.07})`;x.beginPath();x.ellipse(r()*w,r()*w,6+r()*70,4+r()*34,r()*3,0,TAU);x.fill()}
  x.strokeStyle='rgba(45,42,38,.6)';x.lineWidth=1.6;for(let i=0;i<=16;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,w);x.moveTo(0,i*64);x.lineTo(w,i*64);x.stroke()}
  const b=x.createRadialGradient(w/2,w/2,30,w/2,w/2,300);b.addColorStop(0,'rgba(22,20,19,.85)');b.addColorStop(.4,'rgba(40,36,33,.45)');b.addColorStop(1,'rgba(40,36,33,0)');x.fillStyle=b;x.fillRect(0,0,w,w);
  x.strokeStyle='rgba(214,160,40,.75)';x.lineWidth=4;x.strokeRect(120,120,w-240,w-240);x.setLineDash([26,18]);x.strokeRect(300,300,w-600,w-600)});
 const top=new THREE.Mesh(new THREE.PlaneGeometry(112,112).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:slab,roughness:.93}));top.position.y=-3.72;top.receiveShadow=true;g.add(top);
 // the pad is a low, flat hill of concrete with sloping sides
 const side=new THREE.CylinderGeometry(79.4,88,1.3,4,1,true).rotateY(Math.PI/4);add(q,side,C,0,-4.34,0);
 // flame trench: a deep slot under the table, open to both sides, with a wedge that turns the fire sideways
 add(q,box(7.4,.12,44,.02),D,0,-3.68,0);for(const s of[-1,1]){add(q,box(.8,.9,46,.08),C,s*4.1,-3.4,0);add(q,box(9,.9,.8,.08),C,0,-3.4,s*23)}
 // launch table with a hole in the middle, legs, and the arms that hold the rocket until the engines run well
 for(const[x,z,a,b]of[[0,-4.2,12,2.4],[0,4.2,12,2.4],[-4.6,0,2.8,6.2],[4.6,0,2.8,6.2]])add(q,box(a,.8,b,.08),Gy,x,-2.35,z);for(const x of[-5,5])for(const z of[-4.4,4.4]){add(q,cyl(.5,.6,1.4,12),C,x,-3.3,z)}
 for(let i=0;i<4;i++){const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a);add(q,box(.7,1.5,.7,.08),O,c*3.05,-1.25,s*3.05,0,-a);bar(q,S,[c*3.05,-.6,s*3.05],[c*2.3,-.1,s*2.3],.14);bar(q,S,[c*4.3,-1.9,s*4.3],[c*3,-.7,s*3],.1)}
 for(let i=0;i<13;i++)bar(q,S,[-6,-1.95+(i%2?.55:1.1),-5.3],[6,-1.95+(i%2?.55:1.1),-5.3],.025);
 // service tower: square lattice, floors every 5 m, lift shaft, stairs, crane, lightning rod
 const T=new THREE.Group(),x0=-15.4,x1=-8.4,z0=-3.5,z1=3.5,H=60,st=5;for(const x of[x0,x1])for(const z of[z0,z1])add(T,box(.42,H+4,.42,.04),Gy,x,H/2-2,z);
 for(let y=1;y<=H;y+=st){for(const[a,b]of[[[x0,z0],[x1,z0]],[[x0,z1],[x1,z1]],[[x0,z0],[x0,z1]],[[x1,z0],[x1,z1]]]){bar(T,Gy,[a[0],y,a[1]],[b[0],y,b[1]],.13);if(y+st<=H+1){const f=(y/st|0)%2;bar(T,Gy,[f?a[0]:b[0],y,f?a[1]:b[1]],[f?b[0]:a[0],y+st,f?b[1]:a[1]],.09)}bar(T,O,[a[0],y+1.1,a[1]],[b[0],y+1.1,b[1]],.035)}
  add(T,box(6.8,.12,6.8,.02),D,(x0+x1)/2,y,0);bar(T,S,[x0+.8,y,z1-.7],[x1-1.2,y+st*.96,z1-.7],.1)}
 add(T,box(2.3,H+2,2.3,.1),B0,x0+1.9,H/2-1,z0+1.7);add(T,box(6,2.6,5,.1),B0,(x0+x1)/2,H+2.2,0);add(T,cyl(.05,.22,17,8),W0,(x0+x1)/2,H+12,0);
 for(const x of[-13.4,-12.9,-12.4])bar(T,S,[x,-3,z1+.25],[x,46,z1+.25],.12);
 q.add(T);
 // swing arms: fuel and power low down, the crew walkway at the capsule
 const arms=[],arm=(y,len,crew)=>{const a=new THREE.Group(),h=crew?2.3:1;for(const z of[-.8,.8])for(const k of[0,h])bar(a,crew?W0:O,[0,k,z],[len,k,z],.08);for(let x=0;x<len-.5;x+=1.2)for(const z of[-.8,.8])bar(a,crew?W0:O,[x,x/1.2%2?h:0,z],[Math.min(len,x+1.2),x/1.2%2?0:h,z],.045);
   add(a,box(len,.08,1.6,.02),D,len/2,0,0);if(crew){add(a,box(2.6,2.7,2.6,.1),W0,len-.9,1.3,0);add(a,box(len-2,.1,1.7,.02),W0,len/2-1,h,0)}else{add(a,pipe([[0,.5,.4],[len*.5,-.2,.4],[len,.4,.3]],.13),D);add(a,pipe([[0,.6,-.4],[len*.5,.1,-.4],[len,.5,-.3]],.09),S);add(a,box(.5,.9,1,.05),Gy,len-.1,.4,0)}
   const G1=bake(a);G1.position.set(x1,y,0);arms.push(G1);g.add(G1)};arm(13.6,6.2);arm(30.5,6.2);arm(42.2,6.2);arm(47.6,6.5,1);
 // three tall masts with wires catch lightning
 for(const[x,z]of[[-62,-46],[-58,54],[60,-52]]){for(let i=0;i<3;i++){const a=i/3*TAU;for(let k=0;k<9;k++){const f=k/9,f2=(k+1)/9,b=a+TAU/3,R0=v=>4.2*(1-v)+.5;bar(q,Gy,[x+Math.cos(a)*R0(f),-4+82*f,z+Math.sin(a)*R0(f)],[x+Math.cos(a)*R0(f2),-4+82*f2,z+Math.sin(a)*R0(f2)],.13);bar(q,Gy,[x+Math.cos(a)*R0(f),-4+82*f,z+Math.sin(a)*R0(f)],[x+Math.cos(b)*R0(f2),-4+82*f2,z+Math.sin(b)*R0(f2)],.07)}}add(q,cyl(.12,.3,15,8),W0,x,85,z)}
 // water tower for the flood that dampens the noise, gas balls, tanks, sheds, floodlights
 {const x=44,z=-66;for(let i=0;i<6;i++){const a=i/6*TAU;bar(q,W0,[x+Math.cos(a)*6,-4,z+Math.sin(a)*6],[x+Math.cos(a)*4.4,30,z+Math.sin(a)*4.4],.3)}add(q,cyl(.9,.9,34,14),W0,x,13,z);add(q,lathe([[0,28],[3.4,28.6],[5.6,30.6],[6.1,33],[5.6,35.4],[3.4,37.6],[0,38.4]],36),W0,x,0,z);add(q,pipe([[x,-2.6,z],[24,-2.9,-44],[9,-2.9,-26],[5,-2.6,-14]],.6,24),Gy)}
 for(const[x,z,r]of[[-96,-74,9.5],[-122,-60,7.5]]){add(q,sph(r,34),W0,x,r*.95+1,z);for(let i=0;i<9;i++){const a=i/9*TAU;bar(q,Gy,[x+Math.cos(a)*r,-4,z+Math.sin(a)*r],[x+Math.cos(a)*r*.97,r*.9,z+Math.sin(a)*r*.97],.26)}}
 for(let i=0;i<5;i++)add(q,cyl(1.7,1.7,15,20),W0,-88+i*4.6,-1.8,-46,Math.PI/2);for(const[x,z,a,b,h]of[[-48,-84,20,11,6],[-140,-20,26,14,8],[70,-90,14,9,5]])add(q,box(a,h,b,.15),B0,x,-4+h/2,z);
 for(const[x,z]of[[-46,-26],[-42,36],[44,-30]]){bar(q,Gy,[x,-4,z],[x,20,z],.22);add(q,box(3,2,.4,.05),D,x,20.6,z,-.2,Math.atan2(x,z)+Math.PI)}
 // the hall where rockets are put together, 1.6 km away
 add(q,box(120,96,90,.5),B0,-1240,44,-760);add(q,box(26,78,1,.1),Gy,-1262,35,-714.6);add(q,box(26,78,1,.1),Gy,-1218,35,-714.6);add(q,box(124,4,94,.5),Gy,-1240,93,-760);add(q,box(90,26,60,.3),B0,-1130,9,-740);
 for(const[x,z,a,h]of[[-980,-900,60,16],[-1420,-560,80,14],[-900,-520,36,10]])add(q,box(a,h,a*.6,.3),B0,x,-4+h/2,z);
 const m=bake(q);m.children.forEach(o=>{if(o.material===C)o.castShadow=false});g.add(m);
 // low bushes and small trees: one lumpy shape, drawn many times
 const r=rng(44),n=[260,620,1100][Q.tier],bg=new THREE.IcosahedronGeometry(1,1),P0=bg.attributes.position,ca=new Float32Array(P0.count*3);for(let i=0;i<P0.count;i++){V.fromBufferAttribute(P0,i);const k=.72+.5*hash2(V.x*31+99,V.y*37+V.z*53+99);V.multiplyScalar(k);P0.setXYZ(i,V.x,V.y*.8+.35,V.z);const s=clamp(.45+V.y*.5)*(.8+.4*r());ca.set([s,s,s],i*3)}bg.setAttribute('color',new THREE.BufferAttribute(ca,3));bg.computeVertexNormals();
 const bush=new THREE.InstancedMesh(bg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.25}),n),M4=new THREE.Matrix4(),Qt=new THREE.Quaternion(),Sc=new THREE.Vector3(),Co=new THREE.Color(),E0=new THREE.Euler();
 for(let i=0,t=0;i<n&&t<n*8;t++){const a=r()*TAU,d=98+720*Math.pow(r(),1.5),x=Math.cos(a)*d,z=Math.sin(a)*d;if(x>330||Math.abs(z+x*.0)<11&&x<0||hash2(x/60,z/60,3)<.35||Math.abs(x+300)<9)continue;const s=.7+1.6*r()*r()+(r()<.12?1.6:0);V.set(x,-4,z);Qt.setFromEuler(E0.set(0,r()*TAU,0));Sc.set(s*(1+.6*r()),s*(.7+.6*r()),s*(1+.6*r()));bush.setMatrixAt(i,M4.compose(V,Qt,Sc));bush.setColorAt(i,Co.setHSL(.19+.07*r(),.24+.16*r(),.13+.08*r()));i++}
 g.add(bush);g.userData={arms};return g}

// ----- capsule, the size of real ones: 3.9 m wide. The shield points down -----
function makeCapsule(){const g=new THREE.Group(),{add,cyl,sph,box,bake}=K,cs=(a,q,y)=>[Math.cos(a)*q,y,Math.sin(a)*q],tilt=.505;
 // heat tiles, each a little different, with gaps between them. Scorched near the shield, where hot gas licks up the side: soft tongues that thin out
 const T=d=>{const r=rng(6);return(x,w,h)=>{x.fillStyle=d?'#a0a0a0':'#c6c1b6';x.fillRect(0,0,w,h);const nx=48,ny=15,W1=w/nx,H1=h/ny;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const X=(i+(j%2)/2)*W1,k=r(),l=r();if(d){const v=Math.round(132+k*50);x.fillStyle=`rgb(${v},${v},${v})`}else x.fillStyle=l<.07?'rgba(74,68,60,.55)':k<.6?`rgba(60,50,40,${k*.24})`:`rgba(255,252,244,${(k-.6)*.7})`;for(const o of[0,-w])x.fillRect(X+o+1,j*H1+1,W1-2,H1-2)}
  x.fillStyle=d?'#303030':'rgba(48,41,35,.5)';for(let j=0;j<=ny;j++){x.fillRect(0,j*H1-1,w,2);for(let i=0;i<nx;i++)x.fillRect((i+(j%2)/2)*W1-1,j*H1,2,H1)}if(d)return;
  const b=x.createLinearGradient(0,h,0,0);b.addColorStop(0,'rgba(28,21,17,.95)');b.addColorStop(.16,'rgba(44,33,25,.72)');b.addColorStop(.5,'rgba(84,66,50,.28)');b.addColorStop(1,'rgba(90,74,58,.05)');x.fillStyle=b;x.fillRect(0,0,w,h);
  for(let i=0;i<34;i++){const u=r()*w,l=h*(.35+r()*.6),p=14+r()*38,a=.08+r()*.16;for(let k=3;k>0;k--){const g=x.createLinearGradient(0,h,0,h-l);g.addColorStop(0,`rgba(34,25,19,${a})`);g.addColorStop(.5,`rgba(46,34,26,${a*.6})`);g.addColorStop(1,'rgba(60,46,36,0)');x.fillStyle=g;for(const U0 of[u-w,u,u+w]){x.beginPath();x.moveTo(U0-p*k/3,h);x.quadraticCurveTo(U0-p*k/4,h-l*.6,U0,h-l*(1.1-k*.1));x.quadraticCurveTo(U0+p*k/4,h-l*.6,U0+p*k/3,h);x.fill()}}}}};
 const map=cnv(1024,512,T(0)),bump=cnv(1024,512,T(1),1);map.wrapS=bump.wrapS=THREE.RepeatWrapping;
 {const P=[[1.93,.16],[1.95,.3],[1.88,.5],[.86,2.36],[.74,2.52]];add(g,evenV(lathe(P,64),P),new THREE.MeshStandardMaterial({map,bumpMap:bump,bumpScale:1.6,roughness:.78}))}
 add(g,cyl(.74,.74,.3,36),SM.gray,0,2.64,0);add(g,cyl(.5,.56,.22,30),SM.steel,0,2.86,0);add(g,new THREE.TorusGeometry(.5,.05,8,32),SM.dark,0,2.96,0,Math.PI/2);
 add(g,lathe([[0,-.62],[.5,-.585],[1,-.47],[1.45,-.28],[1.78,-.04],[1.93,.12],[1.95,.22]],64),SM.shield);add(g,new THREE.TorusGeometry(1.945,.035,8,64),SM.dark,0,.25,0,Math.PI/2);
 for(const a of[.35,1.15,2.5,-1.2]){const o=add(g,cyl(.2,.22,.07,24),SM.steel,...cs(a,1.40,1.42));o.rotation.set(0,-a,-Math.PI/2+tilt,'YXZ');const w=add(g,cyl(.155,.155,.09,24),SM.glass,...cs(a,1.42,1.43));w.rotation.copy(o.rotation)}
 {const a=1.85,o=add(g,box(.05,1.0,.95,.04),SM.gray,...cs(a,1.45,1.3));o.rotation.set(0,-a,tilt,'YXZ')}
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;for(const s of[-.13,.13]){const o=add(g,cyl(.075,.075,.05,14),SM.dark,...cs(a+s,1.71,.86));o.rotation.set(0,-a-s,-Math.PI/2+tilt,'YXZ')}}
 add(g,lathe([[1.62,1.0],[1.645,1.01],[1.58,1.12],[1.555,1.11]],64),SM.orange);return bake(g)}

// ----- parachutes: cloth panels that bulge between the cords, rings with gaps, a hole at the top -----
function makeChute(r=7,n=3,space=0){const g=new THREE.Group(),st=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.95}),m=space?st:onLand(st),gores=20,U0=gores*4,V0=14,P=[],C=[],I=[];
 for(let j=0;j<=V0;j++)for(let i=0;i<=U0;i++){const v=j/V0,a=i/U0*TAU,th=.10+v*1.42,bulge=Math.abs(Math.sin(a*gores/2)),hang=v>.99?-.035*(1-bulge):0,q=Math.sin(th)*(1+.045*bulge*v-(v>.86?(v-.86)*.55:0)),y=Math.cos(th)*.80+hang;P.push(Math.cos(a)*q*r,y*r,Math.sin(a)*q*r);
  const o=Math.floor(i/4)%4<2,gap=j===5||j===9,seam=i%4===0,k=(gap?.42:seam?.74:1)*(.78+.22*bulge);C.push(...(o?[.80*k,.17*k,.035*k]:[.84*k,.82*k,.77*k]))}
 for(let j=0;j<V0;j++)for(let i=0;i<U0;i++){const a=j*(U0+1)+i,b=a+U0+1;I.push(a,a+1,b,b,a+1,b+1)}const G1=new THREE.BufferGeometry();G1.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G1.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G1.setIndex(I);G1.computeVertexNormals();
 const lines=[],top=26;for(let i=0;i<n;i++){const a=i/n*TAU+.5,q=n>1?r*1.02:0,s=new THREE.Mesh(G1,m),dir=new THREE.Vector3(Math.cos(a)*q,top-r,Math.sin(a)*q);s.position.copy(dir);s.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());s.rotateY(i*.7);s.castShadow=true;g.add(s);s.updateMatrix();
  const knot=new THREE.Vector3(dir.x*.24,3+top*.17,dir.z*.24);lines.push(0,2.4,0,knot.x,knot.y,knot.z);for(let k=0;k<gores;k++){const b=k/gores*TAU,e=new THREE.Vector3(Math.cos(b)*r*.925,r*.01,Math.sin(b)*r*.925).applyMatrix4(s.matrix);lines.push(knot.x,knot.y,knot.z,e.x,e.y,e.z)}}
 g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(lines,3)),new THREE.LineBasicMaterial({color:'#b9b4a8',transparent:true,opacity:.75})));return g}

// ----- smoke and steam: soft balls of cloud, lit by the Sun, the sky and the fire. One draw call -----
function makeSmoke(N){const q=new THREE.InstancedBufferGeometry(),pl=new THREE.PlaneGeometry(2,2);q.index=pl.index;q.setAttribute('position',pl.attributes.position);const A=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4),B0=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);A.setUsage(THREE.DynamicDrawUsage);B0.setUsage(THREE.DynamicDrawUsage);q.setAttribute('aP',A);q.setAttribute('aS',B0);q.instanceCount=0;
 const u={uTx:{value:SpaceTex.puff},uSunV:{value:new THREE.Vector3()},uUpV:{value:new THREE.Vector3()},uSunC:{value:new THREE.Color('#fff')},uSkyC:{value:new THREE.Color('#9db8d8')},uGr:{value:-4},uFire:{value:new THREE.Vector4(0,-6,0,0)}};
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`attribute vec4 aP,aS;varying vec2 vU,vQ;varying vec4 vS;varying float vG,vF;uniform highp float uGr;uniform highp vec4 uFire;void main(){float c=cos(aS.y),s=sin(aS.y);vec2 p=position.xy;vQ=mat2(c,s,-s,c)*p;vec4 v=viewMatrix*modelMatrix*vec4(aP.xyz,1.);v.xy+=p*aP.w;v.z+=aP.w*.35;gl_Position=projectionMatrix*v;
  float k=floor(aS.z+.5);vU=(p*.5+.5)*.5*.98+.005+vec2(mod(k,2.),floor(k/2.))*.5;vS=vec4(aS.x,aS.w,c,s);vec3 w=(modelMatrix*vec4(aP.xyz,1.)).xyz;vG=(w.y-uGr)/aP.w+p.y*.9;vec3 f=w-uFire.xyz;vF=uFire.w/(1.+dot(f,f)*.0035);}`,
  fragmentShader:`varying vec2 vU,vQ;varying vec4 vS;varying float vG,vF;uniform sampler2D uTx;uniform vec3 uSunV,uUpV,uSunC,uSkyC;void main(){vec4 t=texture2D(uTx,vU);vec2 n=t.rg*2.-1.;n=mat2(vS.z,vS.w,-vS.w,vS.z)*n;vec3 N=normalize(vec3(n,sqrt(max(.05,1.-dot(n,n)))));
  float d=dot(N,uSunV)*.5+.5,a=t.a*vS.x*smoothstep(0.,.35,vG);if(a<.004)discard;vec3 c=uSunC*(.10+.95*d*d)*(.45+.55*t.b)+uSkyC*(.55+.45*dot(N,uUpV))*(.6+.4*t.b);c*=vS.y;c+=vec3(1.,.42,.13)*vF*(.6+.4*t.b);
  gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 const M=new THREE.Mesh(q,m),P=[];M.frustumCulled=false;M.renderOrder=6;let nx=0;const v=new THREE.Vector3();
 M.userData={P,u,put(x,y,z,vx,vy,vz,s,grow,life,a=.8,shade=1,drag=1.2,rise=0){const p=P.length<N?(P.push({}),P[P.length-1]):P[nx=(nx+1)%N];Object.assign(p,{x,y,z,vx,vy,vz,s,grow,life,t:0,a,shade,drag,rise,rot:Math.random()*TAU,vr:(Math.random()-.5)*.4,k:Math.random()*4|0,d:0})},
  clear(){P.length=0;q.instanceCount=0},
  step(d,ground){for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=d;if(p.t>p.life){P[i]=P[P.length-1];P.pop();continue}const f=Math.exp(-p.drag*d);p.vx*=f;p.vy=p.vy*f+p.rise*d;p.vz*=f;p.x+=p.vx*d;p.y+=p.vy*d;p.z+=p.vz*d;if(p.y<ground+p.s*.25)p.y=ground+p.s*.25;p.s+=p.grow*d*(1-p.t/p.life*.6);p.rot+=p.vr*d}
   v.set(0,0,-1).applyQuaternion(cam.quaternion);for(const p of P)p.d=p.x*v.x+p.y*v.y+p.z*v.z;P.sort((a,b)=>b.d-a.d);let i=0;for(const p of P){const k=p.t/p.life;A.setXYZW(i,p.x,p.y,p.z,p.s);B0.setXYZW(i,p.a*Math.min(1,p.t*6)*Math.pow(1-k,1.3),p.rot,p.k,p.shade);i++}q.instanceCount=i;A.needsUpdate=B0.needsUpdate=true;M.visible=i>0}};return M}
