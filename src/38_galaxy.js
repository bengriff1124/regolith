// ===== Flying through a galaxy: tens of thousands of stars, three real places to visit, and light to collect =====
// Shapes follow what telescopes show: Andromeda's ring, the Whirlpool's two arms and its neighbor, the bar of the Large Magellanic Cloud, the round M87 with its jet.
// The ship and the three places are drawn far too big, or nobody could see them. Distances between things are to scale.
// Every galaxy starts as a map of what telescopes see, looking straight down on it: old stars, young stars, glowing hydrogen, dust.
// 1 unit is `u` light-years. The map covers 110 units to each side. Stars, soft light, dust and the small chart all come from it.
const GALN=256,GALW=110;
const galMap=(()=>{const C={};const ns=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,A=a*a*(3-2*a),B0=b*b*(3-2*b);return(hash2(i,j,s)*(1-A)+hash2(i+1,j,s)*A)*(1-B0)+(hash2(i,j+1,s)*(1-A)+hash2(i+1,j+1,s)*A)*B0};
 const fb2=(x,y,s,n=4)=>{let a=.5,v=0,t=0;for(let k=0;k<n;k++){v+=a*ns(x,y,s+k);t+=a;a*=.55;x=x*2.03+7.1;y=y*2.03+3.7}return v/t},g=(d,w)=>Math.exp(-d*d/(w*w)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const at={
  // Andromeda: smooth yellow disk, and nearly all young stars and dust in rings. The brightest is 33,000 light-years from the center
  m31(x,z){const d=Math.hypot(x-2,z+1.5),th=Math.atan2(z,x),n=fb2(x*.16+40,z*.16+40,1),c=fb2(x*.42,z*.42+90,5,3),wob=(fb2(x*.045+9,z*.045+5,8,2)-.5)*9,R0=d+wob;
   const arm=Math.pow(.5+.5*Math.cos(2*(th-Math.log(Math.max(d,3)/4)/.16)),2),ring=g(R0-33,3.1)+.42*g(R0-16.5,1.9)+.36*g(R0-49,4)+.12*arm*Math.exp(-d/40),lane=g(R0-30.2,2.0)+.62*g(R0-14.6,1.5)+.42*g(R0-24,1.1)+.38*g(R0-44.5,2.2)+.30*arm*g(d-38,20);
   return[Math.exp(-d/21)*1.05*smooth(100,72,d),ring*smooth(.34,.70,n)*1.15+.05*Math.exp(-d/34),(g(R0-33.6,2.1)+.25*g(R0-49,3))*smooth(.60,.80,c)*.9,lane*smooth(.24,.62,fb2(x*.24+7,z*.24+70,21))*1.0]},
  // The Whirlpool: two clean arms, dust on their inner edge, pink clouds along the crest. One arm reaches toward its small neighbor
  m51(x,z){const d=Math.hypot(x,z),th=Math.atan2(z,x),n=fb2(x*.17+11,z*.17+3,2),c=fb2(x*.5+31,z*.5,6,3),wob=(fb2(x*.05,z*.05+20,9,2)-.5)*.5;let a=0,du=0,h2=0;const pit=.30,sp=Math.sin(Math.atan(pit)),end=smooth(66,46,d);
   for(const k of[0,1]){const e=wrap(th-(Math.log(Math.max(d,2)/4)/pit+1.325+k*Math.PI)-wob)*d*sp,w=1.5+d*.052,lim=k?end:smooth(84,58,d);a+=g(e-.0,w)*lim;du+=(1.5*g(e+w*.85,w*.42)+.45*g(e+w*.3,w*.25)*smooth(.5,.7,c))*lim;h2+=g(e-w*.15,w*.42)*lim}
   // thin side lanes that branch off the arms
   const fe=Math.pow(1-Math.abs(fb2(th*2.2+Math.log(Math.max(d,2))*5,d*.09,14,3)*2-1),7)*smooth(4,12,d)*smooth(52,30,d);const cx=x-20,cz=z+76,cd=Math.hypot(cx,cz);
   return[Math.exp(-d/15)*.95+.10*a*Math.exp(-d/40)+Math.exp(-cd/4.6)*1.25+.10*Math.exp(-cd/14),a*Math.exp(-d/38)*(.35+1.0*smooth(.32,.68,n))*smooth(2,8,d)*1.05+.16*Math.exp(-d/24)*(.4+n),h2*smooth(.55,.76,c)*smooth(7,14,d)*Math.exp(-d/70)*1.15,(du*smooth(3,8,d)*Math.exp(-d/52)*(.6+.8*n)+fe*.55)*1.05+.55*g(cx*.8+cz*.5+3,2.2)*g(cd,9)]},
  // The Large Magellanic Cloud: a bar beside the middle, one weak arm, ragged groups of young stars, and the Tarantula at the end of the bar
  lmc(x,z){const n=fb2(x*.075+3,z*.075+61,3),n2=fb2(x*.2+13,z*.2+21,12),c=fb2(x*.34+5,z*.34+9,7,3),d=Math.hypot(x-4,(z+2)*1.15),u=x*.995+z*.10,v=-x*.10+z*.995,bar=Math.exp(-Math.pow(Math.abs(u)/29,3))*g(v-1.6*Math.sin(u*.07),6.6),th=Math.atan2(z+2,x-4);
   const arm=g(wrap(th+2.3-Math.log(Math.max(d,8)/20)/.55)*d*.5,11)*smooth(20,38,d)*smooth(92,66,d);let hii=0,yo=0,du=0;for(const[a,b,s,k]of[[20,-24,3.2,1.5],[17,-20,4.6,.7],[21,-15,3.6,.5],[-26,30,3.4,.7],[-31,27,4,.5],[32,-6,2.6,.45],[-44,-10,4.4,.6],[6,38,3.8,.6],[-14,-32,3.4,.5],[44,22,3,.45],[-8,-46,3,.4]]){const q=Math.hypot(x-a,z-b),r1=q+(n2-.5)*s*2.6;hii+=k*.8*g(r1,s*.8)*(.15+1.5*smooth(.35,.7,c))+k*.35*g(r1-s*1.6,s*.4);yo+=k*.55*g(q,s*1.9);du+=.5*k*g(q-s*2,s*.7)}
   return[bar*.95+Math.exp(-d/27)*.42*smooth(94,60,d),yo*(.5+n2)+(arm*.55+.36*Math.exp(-d/34))*smooth(.40,.72,n)*(.4+1.1*n2)*smooth(96,70,d),hii+smooth(.70,.86,c)*.28*Math.exp(-d/40),(smooth(.52,.74,fb2(x*.13+77,z*.13,31))*.42*Math.exp(-d/40)+du*.55)]},
  m87(){return[0,0,0,0]}};
 return type=>{if(C[type])return C[type];const D=new Uint8Array(GALN*GALN*4),f=at[type],F=new Float32Array(GALN*GALN*4);let s=0;const cum=new Float32Array(GALN*GALN);for(let j=0;j<GALN;j++)for(let i=0;i<GALN;i++){const x=((i+.5)/GALN*2-1)*GALW,z=((j+.5)/GALN*2-1)*GALW,q=f(x,z),o=j*GALN+i;for(let k=0;k<4;k++){const e=Math.max(0,q[k]);F[o*4+k]=e;D[o*4+k]=Math.sqrt(clamp(e/1.6))*255}s+=q[0]*.45+q[1]*1.3+q[2]*1.6;cum[o]=s}
  return C[type]={F,D,cum,sum:s}}})();
// n points: x, y, z, color, size. Colors: 0 old yellow, 1 blue, 2 pink, 3 white, 4 brown
const genGal=(type,n,r)=>{const P=[],N=()=>{let a=0;for(let i=0;i<4;i++)a+=r();return(a-2)*.87},put=(x,y,z,c,s=1)=>P.push([x,y,z,c,s]),ball0=(q,sq)=>{const a=r()*TAU,b=2*r()-1,c=Math.sqrt(1-b*b);return[q*c*Math.cos(a),q*b*sq,q*c*Math.sin(a)]};
 if(type==='m87'){for(let i=0;i<n;i++){const gc=i%7===0,q=gc?3+100*Math.pow(r(),1.7):1.5+104*Math.pow(r(),2.1);put(...ball0(q,.87),gc?0:r()<.3?3:0,gc?1.5+r()*1.1:.55+.4*r())}return P}
 const M=galMap(type),cell=GALW*2/GALN,b=type==='m31'?.13:type==='m51'?.07:0;
 for(let i=0;i<n;i++){if(r()<b){put(...ball0((type==='m31'?21:9)*Math.pow(r(),1.6),.62),0,.7);continue}
  let lo=0,hi=M.cum.length-1;const t=r()*M.sum;while(lo<hi){const m=lo+hi>>1;M.cum[m]<t?lo=m+1:hi=m}const x=((lo%GALN)+r())*cell-GALW,z=(Math.floor(lo/GALN)+r())*cell-GALW,o=lo*4,A=M.F[o]*.45,B0=M.F[o+1]*1.3,H=M.F[o+2]*1.6,k=r()*(A+B0+H),big=r()<.015?2.4:1;
  if(k<A)put(x,N()*1.7,z,r()<.25?3:0,.6+.3*r());else if(k<A+B0)put(x,N()*.8,z,r()<.72?1:3,(.75+.6*r())*big);else put(x,N()*.6,z,r()<.55?2:1,(.8+.7*r())*big)}
 return P};
const GCOL=['#ffcf96','#a9c4ff','#ff8296','#fff1e0','#a9724a'];
const Galaxy=(()=>{const sc=new THREE.Scene(),grp=new THREE.Group();sc.add(grp);const L=new THREE.DirectionalLight('#fff2e0',2.2);L.position.set(4,7,5);sc.add(L,new THREE.HemisphereLight('#a9bfe8','#4a3a34',1.1));let bub=null,ship=null,ring=null,w=null,cur='';
 const S={x:0,y:0,z:0,yaw:0,pit:0,v:0,bank:0};
 const tex=k=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=(r0,r1,a)=>{const q=x.createRadialGradient(64,64,r0,64,64,r1);for(const[t,s]of a)q.addColorStop(t,s);x.fillStyle=q;x.fillRect(0,0,128,128)};
  if(k==='shadow'){g(14,62,[[0,'#0000'],[.12,'#ff9a3caa'],[.3,'#ffc27a'],[.5,'#ff7a1c'],[1,'#ff5a0000']]);const q=x.createLinearGradient(0,0,0,128);q.addColorStop(0,'#000a');q.addColorStop(.55,'#0000');x.globalCompositeOperation='source-atop';x.fillStyle=q;x.fillRect(0,0,128,128)}
  else if(k==='ring'){g(0,20,[[0,'#ffd0b0'],[1,'#ff804000']]);x.lineWidth=5;for(const[y,r,col]of[[64,30,'#ffcf9a'],[42,40,'#ff8a5a80'],[86,40,'#ff8a5a80']]){x.strokeStyle=col;x.beginPath();x.ellipse(64,y,r,r*.55,0,0,TAU);x.stroke()}}
  else if(k==='cloud'){const r=rng(8);for(let i=0;i<46;i++){const a=r()*TAU,d=r()*34,X0=64+Math.cos(a)*d,Y=64+Math.sin(a)*d,R0=8+r()*18,q=x.createRadialGradient(X0,Y,0,X0,Y,R0);q.addColorStop(0,'#ffffff30');q.addColorStop(1,'#ffffff00');x.fillStyle=q;x.fillRect(0,0,128,128)}}
  else g(0,64,[[0,'#fff'],[.07,'#fff'],[.18,'#ffffff77'],[.45,'#ffffff1c'],[1,'#fff0']]);return new THREE.CanvasTexture(c)};
 const T={},spr=(k,c,s)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:T[k]=T[k]||tex(k),color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));m.scale.setScalar(s);return m};
 const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,uniforms:{uH:{value:800}},vertexShader:'attribute float s;varying vec3 c;varying float a;uniform highp float uH;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float z=s*uH*.075/max(.5,-p.z);gl_PointSize=clamp(z*2.,2.,11.);a=clamp(z*z*.5,.05,1.1)*smoothstep(.4,3.,-p.z);c=color;}',
  fragmentShader:'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.,k=exp(-d*d*7.)*1.3+.12*exp(-d*3.);gl_FragColor=vec4(mix(c,vec3(1.),k*.4*min(a,1.))*k*a*smoothstep(1.,.8,d),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 // ----- soft light and dust: a ray through the disk, drawn small and then stretched over the picture -----
 const V4=(...a)=>new THREE.Vector4(...a),gu={uV:{value:new THREE.Matrix3()},uF:{value:new THREE.Vector2()},uP:{value:new THREE.Vector3()},uM:{value:null},uN2:{value:null},uB1:{value:V4()},uB2:{value:V4()},uB3:{value:V4()},uC3:{value:new THREE.Vector3()},uDisk:{value:1},uDu:{value:1}};
 const gv='varying vec3 d;uniform highp mat3 uV;uniform highp vec2 uF;void main(){d=uV*vec3(position.xy*uF,-1.);gl_Position=vec4(position.xy,0.,1.);}';
 const gm=st=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:gu,defines:{STEPS:st},vertexShader:gv,fragmentShader:`varying vec3 d;uniform vec3 uP,uC3;uniform sampler2D uM,uN2;uniform vec4 uB1,uB2,uB3;uniform float uDisk,uDu;
// light of a round swarm of old stars along the ray, worked out exactly. b: size of the core, brightness, flatness, how fast it fades
float swarm(vec3 o,vec3 r,vec4 b,float to){o.y/=b.z;r.y/=b.z;float l=length(r);r/=l;to*=l;float s=dot(o,r),k=dot(o,o)-s*s+b.x*b.x,e=s+to;return b.y*(e/sqrt(e*e+k)-s/sqrt(s*s+k))/k/l*b.w;}
void main(){vec3 r=normalize(d),T=vec3(1.),S=vec3(0.);float t0=0.,t1=0.;const float H=3.4,W=108.;
 vec3 gold=vec3(1.,.72,.44),white=vec3(1.,.86,.70);float tp=r.y*uP.y<0.?-uP.y/r.y:1e4;
 vec3 near=gold*swarm(uP,r,uB1,tp)+white*swarm(uP,r,uB2,tp),far=gold*(swarm(uP,r,uB1,1e4))+white*swarm(uP,r,uB2,1e4)-near;
 if(uDisk>.5){float a=(-H-uP.y)/r.y,b=(H-uP.y)/r.y;t0=max(0.,min(a,b));t1=max(a,b);float A=dot(r.xz,r.xz),B=dot(uP.xz,r.xz),C=dot(uP.xz,uP.xz)-W*W,q=B*B-A*C;if(q>0.){q=sqrt(q);t0=max(t0,(-B-q)/A);t1=min(t1,(-B+q)/A);}else t1=-1.;
  if(t1>t0){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),L=t1-t0;for(int i=0;i<STEPS;i++){float u=(float(i)+j)/float(STEPS),t=t0+L*u,dt=L/float(STEPS);vec3 p=uP+r*t;float y=abs(p.y);
    vec4 m=texture2D(uM,p.xz/220.+.5);m*=m*1.6;vec2 q2=p.xz+p.y*.6;float n=texture2D(uN2,q2*.037).g,n2=texture2D(uN2,q2*.013+.3).r;n=.35+1.3*n*(.5+n2);
    vec3 e=gold*m.r*exp(-y/1.5)*.085+vec3(.42,.60,1.)*m.g*n*exp(-y/.75)*.14+vec3(1.,.26,.36)*m.b*n*n*exp(-y/.7)*.17;vec3 k=vec3(.75,1.10,1.55)*m.a*(.25+1.0*n)*exp(-y/.55)*uDu;
    S+=T*e*dt;T*=exp(-k*dt);}}}
 vec3 c=near*mix(vec3(1.),T,.45)+far*T+S;float comp=swarm(uP-uC3,r,uB3,1e4);c+=gold*comp;gl_FragColor=vec4(c,1.);}`});
 const cp=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{uS:{value:null},uPx:{value:new THREE.Vector2()}},vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 u;uniform sampler2D uS;uniform vec2 uPx;void main(){vec3 c=texture2D(uS,u).rgb*.4+(texture2D(uS,u+uPx).rgb+texture2D(uS,u-uPx).rgb+texture2D(uS,u+vec2(uPx.x,-uPx.y)).rgb+texture2D(uS,u-vec2(uPx.x,-uPx.y)).rgb)*.15;c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.003;gl_FragColor=vec4(max(c,0.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const tri=()=>new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),gsc=new THREE.Scene(),flat=new THREE.OrthographicCamera(-1,1,1,-1,0,1),gq=new THREE.Mesh(tri()),haze=new THREE.Mesh(tri(),cp);gq.frustumCulled=haze.frustumCulled=false;haze.renderOrder=-99;gsc.add(gq);sc.add(haze);let rt=null,mt={},maps={};
 // core size, brightness, flatness, 1
 const LUM={m31:[[2.6,.62,.72,1],[11,5.2,.62,1],[1.5,.10,.8,1],[-19,-7,14]],m51:[[1.7,.30,.75,1],[6,1.0,.6,1],[2.2,.62,.85,1],[20,0,-76]],lmc:[[12,.0,.4,1],[20,.6,.3,1],[1,0,1,1],[0,0,0]],m87:[[3.2,2.9,.88,1],[21,52,.84,1],[1.2,.0,1,1],[60,20,-60]]};
 function light(q){const B=LUM[q.gal],M=galMap(q.gal);if(!maps[q.gal]){const t=maps[q.gal]=new THREE.DataTexture(M.D,GALN,GALN);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true}gu.uM.value=maps[q.gal];gu.uN2.value=SpaceTex.noise;gu.uB1.value.set(...B[0]);gu.uB2.value.set(...B[1]);gu.uB3.value.set(...B[2]);gu.uC3.value.set(...B[3]);gu.uDisk.value=q.gal==='m87'?0:1;gu.uDu.value=q.gal==='lmc'?.55:1}
 function soft(){const k=[5,4,3][Q.tier],w1=Math.ceil(R.domElement.width/k),h1=Math.ceil(R.domElement.height/k);if(!rt)rt=new THREE.WebGLRenderTarget(w1,h1,{type:THREE.HalfFloatType,depthBuffer:false});if(rt.width!==w1||rt.height!==h1)rt.setSize(w1,h1);
  gq.material=mt[Q.tier]=mt[Q.tier]||gm([18,26,36][Q.tier]);cam.updateMatrixWorld();gu.uV.value.setFromMatrix4(cam.matrixWorld);const f=Math.tan(cam.fov*DEG/2);gu.uF.value.set(f*cam.aspect,f);gu.uP.value.copy(cam.position);const old=R.getRenderTarget();R.setRenderTarget(rt);R.render(gsc,flat);R.setRenderTarget(old);cp.uniforms.uS.value=rt.texture;cp.uniforms.uPx.value.set(.7/w1,.7/h1)}
 // M87's jet: only the side that points roughly toward us is bright enough to see. Knots are real, first seen in 1918
 let jet=null;function makeJet(){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uNo:{value:SpaceTex.noise}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 u;uniform sampler2D uNo;void main(){float l=u.y,y=(u.x-.5)*2.,w=.05+.30*l+.22*smoothstep(.62,1.,l),wob=.10*sin(l*17.)*l*l;float n=texture2D(uNo,vec2(y*.3,l*1.4)).g;float e=(y-wob)/w,b=exp(-e*e*2.)*(.30+.7*n)*smoothstep(0.,.03,l)*smoothstep(1.,.80,l);float k=0.;for(int i=0;i<6;i++){float p=i==0?.05:i==1?.16:i==2?.27:i==3?.40:i==4?.60:.71,a=i==4?1.5:i==1?.7:.55;float q=(l-p)/(.012+.022*p);k+=a*exp(-q*q)*exp(-e*e*1.4);}gl_FragColor=vec4(vec3(.62,.76,1.)*(b*.75+k*1.7),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  const j=new THREE.Mesh(new THREE.PlaneGeometry(2.6,7.9).translate(0,3.95,0),m);j.frustumCulled=false;return j}
 const jd=new THREE.Vector3(7.2,3.3,0).normalize(),jx=new THREE.Vector3(),jz=new THREE.Vector3(),jm=new THREE.Matrix4();
 function pts(P){const g=new THREE.BufferGeometry(),p=[],c=[],s=[],C=GCOL.map(k=>new THREE.Color(k));for(const q of P){p.push(q[0],q[1],q[2]);const k=C[q[3]];c.push(k.r,k.g,k.b);s.push(q[4])}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('s',new THREE.Float32BufferAttribute(s,1));const m=new THREE.Points(g,pm);m.frustumCulled=false;return m}
 // the fold ship: crew hull and engine in the middle, a truss, cooling panels, and the ring of coils that shapes the space around it. An invention
 function makeShip(){const g=new THREE.Group(),q=new THREE.Group(),{add,box,cyl,sph,bar}=K,W0=SM.white,D=SM.dark,S1=SM.steel,O=SM.orange,cs=(a,r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z],P=Math.PI/2,ln=(p,m,n=36)=>add(q,lathe(p,n),m,0,0,0,P);
  ln([[0,-1.75],[.10,-1.73],[.22,-1.62],[.31,-1.42],[.35,-1.15],[.36,-.5]],W0);ln([[.36,-.5],[.375,-.49],[.375,-.42],[.36,-.41]],D);ln([[.36,-.41],[.36,.30]],new THREE.MeshStandardMaterial({color:'#d2cfc6',roughness:.55}));ln([[.36,.30],[.40,.32],[.40,.40],[.36,.42]],O);ln([[.36,.42],[.24,.62],[.24,.95]],SM.gray);
  // engine: tanks around a frame, one wide bell
  for(let i=0;i<6;i++){const a=i/6*TAU;add(q,sph(.155,18),i%2?SM.foil:W0,...cs(a,.29,.80)).scale.set(1,1,1.35)}ln([[.10,1.0],[.13,1.06],[.24,1.22],[.32,1.42],[.36,1.62]],SM.bell);ln([[.355,1.60],[.375,1.61],[.36,1.63]],S1);
  for(let i=0;i<3;i++)add(q,box(.17,.03,.10,.012),SM.glass,(i-1)*.15,.305-Math.abs(i-1)*.035,-1.30,.32,0,-(i-1)*.45);for(let k=0;k<5;k++)for(const s of[-1,1])add(q,cyl(.026,.026,.02,12),SM.glass,s*.36,.05,-1+k*.22,0,0,P);
  for(let i=0;i<8;i++){const a=i/8*TAU+.2;add(q,box(.012,.10,1.1,.004),SM.gray,...cs(a,.365,-.02),0,0,a+P)}add(q,box(.10,.05,.6,.02),D,0,.385,-.05);
  // the ring: 16 coils on a hoop, held by eight thin spokes
  const R0=1.36;add(q,new THREE.TorusGeometry(R0,.085,16,96),W0,0,0,.1);for(let i=0;i<16;i++){const a=i/16*TAU;add(q,box(.21,i%4?.10:.17,.21,.03),i%4?SM.gray:O,...cs(a,R0,.1),0,0,a)}for(let i=0;i<4;i++){const a=i*P+.785;for(const z of[-.32,.30])bar(q,S1,cs(a,.35,z),cs(a,R0-.06,.1),.017);bar(q,S1,cs(a+.10,.36,.1),cs(a+.03,R0-.05,.1),.009)}
  // cooling panels and a dish
  for(const s of[-1,1]){for(let k=0;k<3;k++){add(q,box(.02,.44,.30,.006),k%2?SM.gray:W0,s*.04,-.66-.0*k,.45+k*.32);add(q,box(.024,.02,.30,.004),D,s*.04,-.45,.45+k*.32)}}bar(q,S1,[0,-.3,.75],[0,-.5,.75],.03);
  bar(q,S1,[0,.36,.15],[0,.56,.2],.014);add(q,new THREE.SphereGeometry(.17,24,8,0,TAU,0,.9),W0,0,.70,.2,-2.6);
  g.add(K.bake(q));
  ring=new THREE.Mesh(new THREE.TorusGeometry(R0+.11,.016,8,96),new THREE.MeshBasicMaterial({color:new THREE.Color(1.1,2.1,3.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));ring.position.z=.1;g.add(ring);
  // the edge of the bubble: hardly visible, and only while the drive runs
  bub=new THREE.Mesh(new THREE.SphereGeometry(2.1,40,28),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},uT:U.uT,uNo:{value:SpaceTex.noise}},vertexShader:'varying vec3 n,e,p;void main(){n=normalMatrix*normal;p=position;vec4 q=modelViewMatrix*vec4(position,1.);e=q.xyz;gl_Position=projectionMatrix*q;}',
   fragmentShader:'varying vec3 n,e,p;uniform float k,uT;uniform sampler2D uNo;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(e))),3.);float w=texture2D(uNo,vec2(atan(p.y,p.x)*.32,p.z*.3-uT*.5)).g;gl_FragColor=vec4(vec3(.30,.52,1.)*f*k*(.3+.9*w)*.5,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));bub.scale.z=1.25;g.add(bub);
  g.scale.setScalar(.82);return g}
 function make(q){w=q;if(!ship){ship=makeShip();sc.add(ship)}if(cur!==q.id){grp.traverse(o=>{if(o.geometry&&o.isPoints)o.geometry.dispose()});grp.clear();cur=q.id;grp.add(pts(genGal(q.gal,(q.gal==='m87'?.22:1)*[22000,38000,60000][Q.tier]|0,rng(9))));
   light(q);jet=null;if(q.gal==='m87'){jet=makeJet();grp.add(jet)}
   // the sky between galaxies has no stars of its own, only other galaxies, very far away
   const r=rng(4),far=[];for(let i=0;i<700;i++){const a=r()*TAU,b=2*r()-1,c=Math.sqrt(1-b*b);far.push([4e3*c*Math.cos(a),4e3*b,4e3*c*Math.sin(a),r()<.6?0:3,8+r()*30])}grp.add(pts(far))}
  grp.children.filter(o=>o.userData.t).forEach(o=>grp.remove(o));
  G.pois=q.samples.map(k=>{const m=spr(k.look==='star'||k.look==='core'||k.look==='hole'?'glow':k.look,k.look==='shadow'||k.look==='ring'?'#fff':k.c,k.look==='cloud'?9:k.look==='shadow'?4.2:5);m.position.set(...k.at);m.userData.t=1;grp.add(m);const h=spr('glow','#ff6a2a',1.2);h.userData.t=1;return{k,x:k.at[0],y:k.at[1],z:k.at[2],done:0,known:1,q:1,m}});
  G.marks=[...G.pois.map(p=>({k:'g_'+p.k.id,x:p.x,y:p.y,z:p.z,r:1.8})),{k:'galaxy',x:0,y:0,z:0,r:62}];
  // you arrive on the line of sight from Earth, so the first view has the tilt that telescopes see: 77 degrees for Andromeda, 35 for the Large Magellanic Cloud, 22 for the Whirlpool
  const el={m31:13,lmc:55,m51:62,m87:20}[q.gal]*DEG,az=q.gal==='m51'?2.9:.14,D0=q.gal==='m31'?138:q.gal==='m87'?70:128;Object.assign(S,{x:D0*Math.cos(el)*Math.sin(az),y:D0*Math.sin(el),z:D0*Math.cos(el)*Math.cos(az),v:0,bank:0});S.yaw=Math.atan2(-S.x,S.z);S.pit=-el;G.target=near()}
 const D=t=>Math.hypot(t.x-S.x,t.y-S.y,t.z-S.z),near=()=>{let b=null;for(const p of G.pois)if(!p.done&&(!b||D(p)<D(b)))b=p;return b};
 // seconds in, stick and engine in. The drive moves the space around the ship, so when it stops, the ship stops.
 function step(d,i,easy){const t=G.target;let ix=i.x,iy=-i.y,lim=1;if(t&&!t.done){const dx=t.x-S.x,dy=t.y-S.y,dz=t.z-S.z,l=D(t);if(easy&&Math.hypot(ix,iy)<.12){let e=Math.atan2(dx,-dz)-S.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));ix=clamp(e*2.2,-1,1);iy=clamp((Math.asin(clamp(dy/Math.max(l,.01),-1,1))-S.pit)*2.6,-1,1);lim=clamp(1.15-Math.abs(e),.12,1)}if(easy)lim=Math.min(lim,clamp((l-3.2)/16,0,1))}
  S.yaw+=ix*d*1.0;S.pit=clamp(S.pit+iy*d*.8,-1.35,1.35);S.bank+=(-ix*.5-S.bank)*Math.min(1,d*4);const want=i.go?17*lim:0;S.v+=(want-S.v)*Math.min(1,d*(i.go?1.1:2));const c=Math.cos(S.pit);S.x+=Math.sin(S.yaw)*c*S.v*d;S.y+=Math.sin(S.pit)*S.v*d;S.z-=Math.cos(S.yaw)*c*S.v*d;const l=Math.hypot(S.x,S.y,S.z);if(l>190){S.x*=190/l;S.y*=190/l;S.z*=190/l}}
 function view(d,m){pm.uniforms.uH.value=R.domElement.height/Math.tan(cam.fov*DEG/2)*.5;const por=innerHeight>innerWidth;ship.position.set(S.x,S.y,S.z);ship.rotation.set(S.pit,-S.yaw,S.bank,'YXZ');ship.visible=m!=='cam';ring.material.opacity=.12+.88*S.v/17;bub.material.uniforms.k.value=S.v/17;const c=Math.cos(S.pit),fx=Math.sin(S.yaw)*c,fy=Math.sin(S.pit),fz=-Math.cos(S.yaw)*c;
  if(m==='cam'){cam.position.set(S.x,S.y,S.z);cam.lookAt(S.x+Math.sin(Cam.yaw)*Math.cos(Cam.pit),S.y+Math.sin(Cam.pit),S.z-Math.cos(Cam.yaw)*Math.cos(Cam.pit))}else{const B0=por?10.5:8.6;cam.position.set(S.x-fx*B0,S.y-fy*B0+2.6,S.z-fz*B0);cam.lookAt(S.x+fx*9,S.y+fy*9+(por?1.6:2.1),S.z+fz*9)}}
 function draw(){sc.environment=scene.environment;if(jet){jz.copy(cam.position).addScaledVector(jd,-cam.position.dot(jd)).normalize();jx.crossVectors(jd,jz);jet.quaternion.setFromRotationMatrix(jm.makeBasis(jx,jd,jz))}soft();R.setClearColor('#010103',1);Post.begin();R.render(sc,cam);Post.end();R.setClearColor('#000',1)}
 function chart(x,N){x.fillStyle='#070a12';x.fillRect(0,0,N,N);const c=N/2,k=c/115;x.save();x.translate(c,c);const r=rng(9);for(const p of genGal(w.gal,900,r)){x.fillStyle=GCOL[p[3]]+'90';x.fillRect(p[0]*k,p[2]*k,1.7,1.7)}for(const p of G.pois){x.beginPath();x.arc(p.x*k,p.z*k,p===G.target?10:7,0,TAU);x.fillStyle=p.done?'#5fd08a':p.k.c;x.fill();x.lineWidth=p===G.target?5:2;x.strokeStyle=p===G.target?'#ff5a1f':'#fff';x.stroke()}
  x.translate(clamp(S.x*k,-c*.9,c*.9),clamp(S.z*k,-c*.9,c*.9));x.rotate(S.yaw);x.fillStyle='#ff5a1f';x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.moveTo(0,-14);x.lineTo(9,9);x.lineTo(-9,9);x.closePath();x.fill();x.stroke();x.restore()}
 function next(){const L0=G.pois.filter(p=>!p.done);if(!L0.length)return;G.target=L0[(L0.indexOf(G.target)+1)%L0.length];say(`Next stop: ${G.target.k.n}.`)}
 return{make,step,view,draw,chart,near,next,D,S,get w(){return w}}})();
const lyT=n=>n>=1e6?`${+(n/1e6).toFixed(1)} million light-years`:n>=1000?`${num(Math.round(n/100)*100)} light-years`:`${+n.toFixed(1)} light-years`;
