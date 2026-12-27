// ===== The kit for collecting samples: the robot arm and its tools, fine grains and chips, and ground and rock that can be dug and drilled =====
// Everything is real size, in metres. 35_tools.js decides what the tools do; here is how they look and move.

// ----- Arm and tools: built from simple shapes, dressed with the same material as the rovers -----
const Rig=(()=>{
 const V=(x,y,z)=>new THREE.Vector3(x,y,z),TILE=[.8,.8,.11,.3,.15,.22,1,.42];
 // look of a part: layer of the texture set, color, roughness, metal, slot (0 own color, 1 paint, 2 trim, 3 lamp, 6 glass), wear
 const L={white:[0,'#d9d7d0',.45,0,0,.5],paint:[0,'#ffffff',.42,0,1,.6],trim:[0,'#ffffff',.5,0,2,.6],dark:[0,'#26292b',.6,0,0,.5],alu:[3,'#a9acac',.42,1,0,0],steel:[3,'#8d9296',.3,1,0,0],
  gun:[3,'#3d4043',.45,.9,0,0],gold:[1,'#d8a352',.44,1,0,0],black:[5,'#1b1c1e',.6,0,0,0],cable:[5,'#d4d1c6',.6,0,0,0],red:[5,'#9c3418',.6,0,0,0],orange:[5,'#d2561c',.55,0,0,0],lens:[5,'#0a0d12',.06,.2,6,0],lamp:[5,'#fff6e0',.2,0,3,0]};
 // flat faces stay flat and round ones round: normals are shared only between faces that meet at less than 35 degrees
 function crease(g){g=g.index?g.toNonIndexed():g.clone();const p=g.attributes.position,n=p.count,F=new Float32Array(n),by=new Map(),fn=[],a=V(),b=V(),c=V(),N=new Float32Array(n*3);
  for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);const q=b.clone().cross(c);fn.push(q)}
  const key=i=>Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4),K1=[];for(let i=0;i<n;i++){const k=K1[i]=key(i);let l=by.get(k);if(!l)by.set(k,l=[]);l.push(i/3|0)}
  const U1=fn.map(q=>q.clone().normalize());for(let i=0;i<n;i++){const f=i/3|0;a.set(0,0,0);for(const e of by.get(K1[i]))if(U1[e].dot(U1[f])>.82)a.add(fn[e]);a.normalize();N.set([a.x,a.y,a.z],i*3)}
  g.setAttribute('normal',new THREE.BufferAttribute(N,3));return g}
 const lathe=(P,n=22)=>new THREE.LatheGeometry(P.map(q=>new THREE.Vector2(q[0],q[1])),n);
 const cyl=(r,h,n=22,b=.004,r2=r)=>lathe([[0,-h/2],[r-b,-h/2],[r,-h/2+b],[r2,h/2-b],[r2-b,h/2],[0,h/2]],n);
 const box=(w,h,d,b=.006)=>K.box(w,h,d,b),tube=(P,r=.006,n=20)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(q=>V(...q))),n,r,7);
 function Parts(){const P=[],o=new THREE.Object3D(),u=V(),e=V();return{
  add(g,look,x=0,y=0,z=0,rx=0,ry=0,rz=0){g=crease(g);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();
   // texture from the side each face looks to, before the part is turned
   const p=g.attributes.position,q=g.attributes.normal,l=L[look],T=TILE[l[0]],uv=new Float32Array(p.count*2),k=P.length*.37;
   for(let i=0;i<p.count;i+=3){e.set(0,0,0);for(let j=0;j<3;j++)e.add(u.fromBufferAttribute(q,i+j));const X=Math.abs(e.x),Y=Math.abs(e.y),Z=Math.abs(e.z);
    for(let j=i;j<i+3;j++){u.fromBufferAttribute(p,j);uv.set(X>Y&&X>Z?[u.z/T+k,u.y/T]:Y>Z?[u.x/T+k,u.z/T]:[u.x/T+k,u.y/T],j*2)}}
   g.applyMatrix4(o.matrix);P.push([g,uv,l]);return this},
  bolts(r,n,y,look='steel',R0=.006){for(let i=0;i<n;i++){const a=i/n*TAU+.3;this.add(new THREE.CylinderGeometry(R0,R0,.006,6),look,Math.cos(a)*r,y,Math.sin(a)*r)}return this},
  geo(){let n=0;for(const q of P)n+=q[0].attributes.position.count;const A=new Float32Array(n*3),N=new Float32Array(n*3),T=new Float32Array(n*2),C=new Uint8Array(n*4),M=new Uint8Array(n*4);let i=0;
   for(const[g,uv,l]of P){const m=g.attributes.position.count;A.set(g.attributes.position.array,i*3);N.set(g.attributes.normal.array,i*3);T.set(uv,i*2);const h=parseInt(l[1].slice(1),16);
    for(let j=i;j<i+m;j++){C.set([h>>16,h>>8&255,h&255,235],j*4);M.set([l[0]*8+l[4],l[2]*255,l[3]*255,l[5]*60],j*4)}i+=m;g.dispose()}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(T,2));
   g.setAttribute('aC',new THREE.BufferAttribute(C,4,true));g.setAttribute('aM',new THREE.BufferAttribute(M,4,true));return g}}}
 let mat=null;const mesh=g=>{const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;return m};

 // ----- the arm: shoulder, two links of 90 cm that lie side by side, and a wrist. Angles come from where the wrist has to be -----
 const A=.9,OFF=.052,S0=V(.40,-.10,-1.88),STOW=V(.40,-.10,-1.98),PS=V(-1,0,0),PU=V(0,1,0);
 const link=(up)=>{const g=Parts();g.add(box(.074,.086,A-.16,.012),'white',0,0,A/2);g.add(box(.078,.09,.05,.008),'paint',0,0,.17).add(box(.078,.09,.03,.008),'trim',0,0,A-.2);
  for(const z of[0,A])g.add(cyl(.058,.10,24,.006),'dark',0,0,z,0,0,PI2).add(cyl(.048,.112,24,.004),'alu',0,0,z,0,0,PI2);
  for(const s of[-1,1])for(const z of[.1,A-.1])g.add(box(.012,.06,.09,.003),'alu',s*.04,0,z);
  // the cable loom with its clamps
  for(let i=0;i<3;i++)g.add(tube([[-.02+i*.014,.02,.03],[-.022+i*.014,.055,.12],[-.02+i*.014,.053,A*.5],[-.018+i*.014,.055,A-.12],[-.02+i*.014,.02,A-.03]],.0055),['black','cable','red'][i]);
  for(const z of[.24,.45,.66])g.add(box(.056,.012,.014,.003),'alu',0,.058,z);
  if(up)g.add(box(.05,.004,.14,.001),'orange',.0,-.044,.42);return g.geo()};
 const PI2=Math.PI/2;let G0=null;
 function parts(){if(G0)return G0;mat=Kit.mat({dust:.3,low:0,wear:.7,paint:new THREE.Color('#dd4f17')});Kit.load();
  const base=Parts();base.add(box(.17,.05,.2,.01),'alu',.40,-.19,-1.80).add(cyl(.066,.07,26,.006),'dark',.40,-.155,-1.88).add(cyl(.056,.06,26,.004),'white',.40,-.12,-1.88).bolts(.0,0,0);
  for(let i=0;i<8;i++){const a=i/8*TAU;base.add(new THREE.CylinderGeometry(.006,.006,.008,6),'steel',.40+Math.cos(a)*.06,-.118,-1.88+Math.sin(a)*.06)}
  // the wrist: two short motors and a force sensor. The tool hangs below, along -y
  const wr=Parts();wr.add(cyl(.045,.13,24,.005),'dark',0,0,0,0,0,PI2).add(cyl(.038,.142,24,.004),'alu',0,0,0,0,0,PI2).add(box(.07,.07,.07,.01),'white',0,-.05,0).add(cyl(.05,.05,26,.005),'white',0,-.105,0).add(cyl(.054,.014,26,.003),'gun',0,-.134,0);
  for(let i=0;i<6;i++){const a=i/6*TAU;wr.add(new THREE.CylinderGeometry(.004,.004,.02,6),'steel',Math.cos(a)*.046,-.142,Math.sin(a)*.046)}
  return G0={base:base.geo(),up:link(1),fore:link(0),wrist:wr.geo()}}

 // ----- tools. Each hangs from the wrist; `len` is how far below the wrist its tip works -----
 const HEAD={
  drill(){const g=Parts();g.add(box(.12,.17,.12,.014),'white',0,-.235,0).add(box(.125,.03,.125,.01),'paint',0,-.19,0).add(cyl(.036,.17,24,.006),'dark',.085,-.22,.0).add(cyl(.030,.18,24,.004),'alu',.085,-.22,0).add(cyl(.04,.05,26,.006),'gun',0,-.335,0);
   g.add(box(.006,.10,.07,.002),'orange',-.063,-.245,0).add(tube([[.085,-.13,0],[.10,-.1,.03],[.05,-.09,.05],[.0,-.1,.05]],.007),'black').add(tube([[-.05,-.16,.05],[-.09,-.2,.06],[-.08,-.29,.05],[-.045,-.31,.03]],.005),'red');
   // two legs with rubber feet stand on the rock and keep the drill still
   for(const s of[-1,1])g.add(cyl(.0085,.30,12,.002),'steel',s*.07,-.385,.045).add(cyl(.013,.10,14,.003),'alu',s*.07,-.29,.045).add(cyl(.015,.018,14,.005),'black',s*.07,-.531,.045);
   // the bit: a steel rod with two grooves that lift the powder, and a hard tip
   const b=new THREE.CylinderGeometry(.0165,.0165,.25,28,70),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);if(r<.01)continue;const k=1-.34*Math.pow(.5+.5*Math.cos(2*Math.atan2(z,x)+y*150),1.6)*smooth(.125,.10,y);p.setX(i,x*k);p.setZ(i,z*k)}
   const q=Parts();q.add(b,'steel',0,-.125,0).add(cyl(.024,.05,20,.005),'gun',0,.0,0).add(lathe([[0,-.032],[.012,-.022],[.0185,-.008],[.0175,.004],[0,.004]],12),'gun',0,-.246,0);for(let i=0;i<3;i++)q.add(box(.008,.02,.010,.002),'alu',Math.cos(i*2.09)*.0145,-.258,Math.sin(i*2.09)*.0145,0,-i*2.09,0);
   return{body:g.geo(),part:q.geo(),len:.54,at:V(0,-.33,0)}},
  scoop(){const g=Parts();g.add(box(.10,.09,.09,.012),'white',0,-.19,0).add(box(.104,.02,.094,.006),'paint',0,-.165,0).add(cyl(.026,.15,22,.004),'dark',0,-.25,0,0,0,PI2).add(cyl(.02,.16,22,.003),'alu',0,-.25,0,0,0,PI2);
   for(const s of[-1,1])g.add(box(.012,.09,.05,.003),'alu',s*.058,-.225,0);g.add(cyl(.016,.012,18,.003),'dark',0,-.2,.05,PI2,0,0).add(cyl(.012,.004,18,.001),'lens',0,-.2,.058,PI2,0,0);for(const s of[-1,1])g.add(cyl(.007,.004,14,.001),'lamp',s*.03,-.2,.048,PI2,0,0);
   // the bucket: a bent sheet with side walls and teeth. It opens toward +z and turns around the hinge
   const q=Parts(),n=12,R0=.075,w=.066,S=new THREE.Shape(),pt=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r];for(let i=0;i<=n;i++){const[x,y]=pt(R0,-.25-i/n*2.6);i?S.lineTo(x,y):S.moveTo(x,y)}for(let i=n;i>=0;i--){const[x,y]=pt(R0-.005,-.25-i/n*2.6);S.lineTo(x,y)}
   const sh=new THREE.ExtrudeGeometry(S,{depth:w*2,bevelEnabled:false,steps:1}).translate(0,0,-w);q.add(sh,'steel',0,-.075,.0,0,-PI2,0);
   const W1=new THREE.Shape();for(let i=0;i<=n;i++){const[x,y]=pt(R0,-.25-i/n*2.6);i?W1.lineTo(x,y):W1.moveTo(x,y)}const sd=()=>new THREE.ExtrudeGeometry(W1,{depth:.004,bevelEnabled:false});for(const s of[-1,1])q.add(sd(),'steel',s*w-(s>0?0:-.004),-.075,0,0,-PI2,0);
   for(let i=0;i<5;i++)q.add(box(.014,.022,.005,.0015),'gun',-.05+i*.025,-.092,.078,.35,0,0);q.add(box(.05,.05,.03,.006),'alu',0,-.045,-.05).add(cyl(.017,.12,18,.003),'gun',0,-.0,0,0,0,PI2);
   return{body:g.geo(),part:q.geo(),len:.40,at:V(0,-.25,0)}},
  bottle(){const g=Parts();g.add(box(.27,.05,.09,.01),'white',0,-.17,0).add(box(.275,.014,.094,.004),'paint',0,-.152,0).add(box(.27,.012,.08,.004),'alu',0,-.352,0);for(const s of[-1,1])g.add(box(.010,.19,.05,.003),'alu',s*.131,-.26,0);
   for(let i=-1;i<2;i++){g.add(cyl(.026,.03,22,.004),'gun',i*.082,-.206,0).add(cyl(.0335,.012,24,.003),'alu',i*.082,-.226,0).add(cyl(.0335,.012,24,.003),'alu',i*.082,-.34,0).add(cyl(.008,.03,12,.002),'steel',i*.082,-.19,.052,PI2,0,0).add(box(.034,.008,.008,.002),'red',i*.082,-.19,.068)}
   // the inlet, with a filter that keeps grains out
   g.add(tube([[.13,-.17,0],[.19,-.17,0],[.215,-.2,0],[.215,-.28,0],[.215,-.40,0]],.0085,26),'steel').add(lathe([[.009,.0],[.012,-.01],[.026,-.045],[.028,-.05],[.024,-.05],[.0,-.03]],22),'gun',.215,-.40,0);
   const q=Parts();for(let i=0;i<4;i++)q.add(box(.05,.010,.010,.003),'orange',0,0,0,0,i*PI2/2,0);q.add(cyl(.012,.02,14,.003),'gun');return{body:g.geo(),part:q.geo(),len:.45,at:V(.13,-.135,0)}},
  pick(){const g=Parts();g.add(cyl(.052,.09,26,.008),'white',0,-.19,0).add(cyl(.054,.018,26,.004),'paint',0,-.165,0).add(cyl(.045,.03,26,.006),'dark',0,-.25,0).add(cyl(.018,.012,20,.003),'lens',0,-.268,0);
   for(let i=0;i<3;i++){const a=i*TAU/3;g.add(box(.02,.05,.018,.004),'alu',Math.sin(a)*.045,-.235,Math.cos(a)*.045,0,a,0)}
   const q=Parts();q.add(box(.016,.075,.012,.003),'alu',0,-.035,.012,-.32,0,0).add(box(.015,.06,.010,.003),'steel',0,-.095,.016,.35,0,0).add(box(.017,.022,.012,.004),'black',0,-.122,.004,.5,0,0).add(cyl(.009,.024,14,.002),'gun',0,0,0,0,0,PI2);
   return{body:g.geo(),part:q.geo(),len:.37,at:V(0,-.245,0)}}};
 // tweezers for things of a few millimetres: two thin steel legs, 10 cm long
 HEAD.tweeze=()=>{const g=Parts();g.add(cyl(.036,.07,26,.006),'white',0,-.18,0).add(cyl(.038,.014,26,.004),'paint',0,-.16,0).add(cyl(.018,.05,22,.005),'dark',0,-.235,0);
  const q=Parts();q.add(box(.0050,.062,.0022,.0006),'alu',0,-.031,.0040,.03,0,0).add(box(.0026,.046,.0013,.0003),'steel',0,-.080,.0024,.075,0,0).add(box(.0022,.006,.0010,.0002),'steel',0,-.1025,.0007,.02,0,0);return{body:g.geo(),part:q.geo(),len:.36,at:V(0,-.2545,0)}};
 const heads={};
 function head(k){if(heads[k])return heads[k];parts();const h=HEAD[k](),g=new THREE.Group();g.add(mesh(h.body));g.userData={len:h.len,at:h.at,parts:[]};
  const n=k==='pick'?3:k==='tweeze'?2:1;for(let i=0;i<n;i++){const p=new THREE.Object3D();p.position.copy(h.at);if(n>1){p.rotation.y=i*TAU/n;const a=new THREE.Object3D();a.position.z=n>2?.045:.0012;a.add(mesh(h.part));p.add(a);g.userData.parts.push(a)}else{p.add(mesh(h.part));g.userData.parts.push(p)}g.add(p)}
  if(k==='bottle'){const gl=onLand(new THREE.MeshStandardMaterial({color:'#dfeef2',roughness:.04,metalness:0,transparent:true,opacity:.2,depthWrite:false,envMapIntensity:2.2})),T=new THREE.CylinderGeometry(.029,.029,.104,24,1,true);
   g.userData.fill=[];g.userData.led=[];for(let i=-1;i<2;i++){const f=new THREE.Mesh(new THREE.CylinderGeometry(.0268,.0268,.1,20).translate(0,.05,0),onLand(new THREE.MeshStandardMaterial({transparent:true,roughness:.15,depthWrite:false,envMapIntensity:1})));f.position.set(i*.082,-.333,0);f.renderOrder=5;g.add(f);g.userData.fill.push(f);
    const t=new THREE.Mesh(T,gl);t.position.set(i*.082,-.283,0);t.renderOrder=6;g.add(t);const l=new THREE.Mesh(new THREE.CylinderGeometry(.007,.007,.004,14).rotateX(PI2),new THREE.MeshBasicMaterial({color:'#222'}));l.position.set(i*.082,-.166,.046);g.add(l);g.userData.led.push(l)}}
  return heads[k]=g}

 let arm=null;const wp=V(),d=V(),pole=V(),e=V(),s=V(),y=V(),z=V(),M=new THREE.Matrix4(),iq=new THREE.Quaternion(),now=STOW.clone();
 function build(){const p=parts(),g=new THREE.Group();g.up=mesh(p.up);g.fore=mesh(p.fore);g.wrist=new THREE.Group();g.wrist.add(mesh(p.wrist));for(const o of[g.up,g.fore])o.matrixAutoUpdate=false;g.add(mesh(p.base),g.up,g.fore,g.wrist);g.rotation.order='YXZ';return g}
 const seat=(o,a,b,k)=>{z.subVectors(b,a).normalize();y.crossVectors(z,s).normalize();M.makeBasis(s,y,z);M.setPosition(a.x+s.x*k,a.y+s.y*k,a.z+s.z*k);o.matrix.copy(M);o.matrixWorldNeedsUpdate=true};
 // the wrist at w (in the rover's own frame), u: how far it is unfolded, 0 to 1. axis: world direction from the tip up the tool
 function pose(w,u,axis,turn=0,again=0){if(!again){d.subVectors(w,S0).normalize();pole.copy(PS).lerp(PU,smooth(0,.8,u)).normalize();pole.addScaledVector(d,-pole.dot(d)).normalize();s.crossVectors(d,pole).normalize();d.copy(w).addScaledVector(s,-OFF)}else d.copy(w);d.sub(S0); // the wrist sits beside the link
  let l=d.length();if(l>2*A-.02){d.multiplyScalar((2*A-.02)/l);l=2*A-.02}wp.copy(S0).add(d);d.multiplyScalar(1/l);pole.copy(PS).lerp(PU,smooth(0,.8,u)).normalize();pole.addScaledVector(d,-pole.dot(d)).normalize();
  const h=Math.sqrt(Math.max(0,A*A-l*l/4));e.copy(S0).addScaledVector(d,l/2).addScaledVector(pole,h);s.crossVectors(d,pole).normalize();seat(arm.up,S0,e,-OFF);seat(arm.fore,e,wp,OFF);arm.wrist.position.copy(wp).addScaledVector(s,OFF*1.0);
  // the tool keeps its own direction, whatever the rover does
  iq.copy(arm.parent.quaternion).invert();y.copy(axis).applyQuaternion(iq);z.set(Math.sin(turn),0,Math.cos(turn));z.addScaledVector(y,-z.dot(y)).normalize();s.crossVectors(y,z);M.makeBasis(s,y,z);arm.wrist.quaternion.setFromRotationMatrix(M);now.copy(w)}
 // the wide shadow map needs the rover only when the sharp one does not hold it
 const A0=V(),near=o=>{o.onBeforeShadow=(r,q,c,sc,g)=>{if(sc!==sunFar.shadow.camera)return;const s=U.uSun.value,l=A0.copy(Rover.m.position).sub(sun.target.position),a=l.dot(s);if(Math.sqrt(Math.max(0,l.lengthSq()-a*a))+3>SHB[0]*.88)return;o.dr=[g.drawRange.start,g.drawRange.count];g.setDrawRange(0,0)};o.onAfterShadow=(r,q,c,sc,g)=>{if(o.dr){g.setDrawRange(...o.dr);o.dr=null}}};
 return{fit(m){if(!arm)arm=build();if(arm.parent)arm.parent.remove(arm);m.add(arm);const u=m.userData;mat.userData.u.uPaint.value.copy(u.pm.color);mat.userData.u.uTrim.value.copy(u.tm.color);m.traverse(o=>{if(o.isMesh)near(o)});this.stow()},
  stow(){this.tool(null);pose(STOW,0,PU)},pose,head,STOW,S0,OFF,A,get now(){return now},get arm(){return arm},side:()=>s,
  tool(k){if(arm.head){arm.wrist.remove(arm.head);arm.head=null}if(k){arm.head=head(k);arm.wrist.add(arm.head)}return arm.head}}})();

// ----- Grains, powder and chips. Their paths are the true ones: gravity of the world, and drag from its air for each grain size -----
const Grit=(()=>{const n=1400,g=new THREE.BufferGeometry(),mk=(k,s)=>{const a=new Float32Array(n*s),b=new THREE.BufferAttribute(a,s);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,b);return a};
 const P=mk('position',3),A=mk('gA',4),B=mk('gB',4),C=mk('gC',4),D=mk('gD',4),at=['position','gA','gB','gC','gD'].map(k=>g.attributes[k]);let i=0,t=0,put=0;for(let k=0;k<n;k++)A[k*4+3]=-1e3;
 const u={gT:{value:0},gG:{value:1},gP:{value:600},gW:{value:new THREE.Vector3()},gL:{value:new THREE.Color()}};
 // gA start and time, gB speed and size, gC color and life, gD: 1/s of drag, falling speed, kind (0 grain, 1 cloud, 2 drawn to gB), strength
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`attribute vec4 gA,gB,gC,gD;uniform float gT,gG,gP;uniform vec3 gW,gL;varying vec4 vC;varying vec2 vK;
void main(){float a=gT-gA.w,k=a/gC.w;gl_PointSize=0.;gl_Position=vec4(2.,2.,2.,1.);vC=vec4(0.);vK=vec2(0.);if(a<0.||k>1.)return;vec3 p=gA.xyz;float r=gB.w,o=gD.w;
if(gD.z>1.5){p=mix(gA.xyz,gB.xyz,k*k*(.4+.6*k));o*=smoothstep(0.,.25,k);}
else{if(gD.x>0.){vec3 vf=gW-vec3(0.,gD.y,0.);p+=(gB.xyz-vf)*(1.-exp(-gD.x*a))/gD.x+vf*a;}else{p+=gB.xyz*a;p.y-=.5*gG*a*a;}
 if(gD.z>.5){r*=1.+3.*(1.-exp(-2.*a))+a*.5;o*=min(1.,a*12.)*pow(1.-k,1.5);}else o*=1.-smoothstep(.9,1.,k);}
vec4 q=viewMatrix*vec4(p,1.);if(-q.z<.16)return;gl_PointSize=clamp(r*gP/-q.z,1.,300.);gl_Position=projectionMatrix*q;vC=vec4(gC.rgb*gL,o);vK=vec2(gD.z,fract(gA.w*7.13+gA.x*91.7));}`,
 fragmentShader:`varying vec4 vC;varying vec2 vK;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 c=gl_PointCoord-.5;float d=length(c)*2.;if(vC.a<=0.||d>1.)discard;float o=1.,l=1.;if(vK.x>.5&&vK.x<1.5){vec2 q=c*3.+vK.y*37.;float s=n(q)*.6+n(q*2.4)*.4;float e=max(0.,1.-d*d);o=e*e*mix(.55,1.35,smoothstep(.25,.75,s));}else{float a=atan(c.y,c.x);d*=1.+.22*sin(a*3.+vK.y*40.);if(d>1.)discard;l=.75-.7*c.y;}
gl_FragColor=vec4(vC.rgb*l,vC.a*o);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const M=new THREE.Points(g,m);M.frustumCulled=false;M.renderOrder=7;scene.add(M);
 // falling speed of a grain of diameter s metres: thick gas slows it by stickiness when small and by weight of gas when big
 const MU={mars:1.1e-5,titan:6.5e-6,venus:3.3e-5,trap:1.8e-5},vt=s=>{const w=G.w,rho=w.rho;if(!rho)return 0;const q=w.kind===3?920:2700,a=.375*rho*1.0/(q*s),b=18*(MU[w.id]||1.8e-5)/(q*s*s);return(-b+Math.sqrt(b*b+4*a*w.g))/(2*a)};
 function one(x,y,z,vx,vy,vz,size,c,life,o={}){const d=o.d||.0006,v=vt(d);A.set([x,y,z,t],i*4);P.set([x,y,z],i*3);B.set([vx,vy,vz,size],i*4);C.set([c.r,c.g,c.b,life],i*4);D.set([v?G.w.g/v:0,v,o.k||0,o.o??1],i*4);i=(i+1)%n;put++}
 // chips: small stones that bounce, roll and stay
 const N=70,cm=[];let ch=null,ci=0;const o3=new THREE.Object3D(),nn=new THREE.Vector3();for(let k=0;k<N;k++)cm.push({s:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,rest:1,f:null});
 function chip(x,y,z,vx,vy,vz,s,c,floor){if(!ch){const q=Rocks.rockGeo(5,1,'sharp');ch=new THREE.InstancedMesh(q,onLand(new THREE.MeshStandardMaterial({roughness:.95,envMapIntensity:.3})),N);ch.castShadow=ch.receiveShadow=true;ch.frustumCulled=false;scene.add(ch);o3.scale.setScalar(0);o3.updateMatrix();for(let k=0;k<N;k++){ch.setMatrixAt(k,o3.matrix);ch.setColorAt(k,c)}}
  const q=cm[ci];Object.assign(q,{x,y,z,vx,vy,vz,s,r:Math.random()*9,rest:0,f:floor});ch.setColorAt(ci,c);ch.instanceColor.needsUpdate=true;ci=(ci+1)%N}
 function step(d){t+=d;u.gT.value=t;const w=G.w;if(!w)return;u.gG.value=w.g;u.gP.value=innerHeight*R.getPixelRatio()/Math.tan(cam.fov*DEG/2);const wi=Math.min(1.6,w.wind||(w.rho?.3:0));u.gW.value.set(wi,0,wi*.4);
  if(put){const c=Math.min(put,n),s=(i-c+n)%n;for(const b of at){const k=b.itemSize;if(s+c<=n)b.addUpdateRange(s*k,c*k);else{b.addUpdateRange(s*k,(n-s)*k);b.addUpdateRange(0,(s+c-n)*k)}b.needsUpdate=true}put=0}
  let mv=0;if(ch)for(let k=0;k<N;k++){const q=cm[k];if(q.rest)continue;mv=1;const v=Math.hypot(q.vx,q.vy,q.vz),dr=w.rho?Math.min(8,.33*w.rho*v/((w.kind===3?920:2700)*q.s)):0;q.vx-=q.vx*dr*d;q.vz-=q.vz*dr*d;q.vy-=(w.g+q.vy*dr)*d;q.x+=q.vx*d;q.y+=q.vy*d;q.z+=q.vz*d;q.r+=v*d/q.s*.6;
   const f=q.f(q.x,q.z);if(q.y<f+q.s*.35){q.y=f+q.s*.35;const e=.02;nn.set(q.f(q.x-e,q.z)-q.f(q.x+e,q.z),2*e,q.f(q.x,q.z-e)-q.f(q.x,q.z+e)).normalize();const vn=q.vx*nn.x+q.vy*nn.y+q.vz*nn.z;if(vn<0){for(const[a,b]of[['vx','x'],['vy','y'],['vz','z']])q[a]=(q[a]-1.32*vn*nn[b])*.62}if(Math.hypot(q.vx,q.vy,q.vz)<.09)q.rest=1}
   o3.position.set(q.x,q.y,q.z);o3.rotation.set(q.r,k,q.r*.7);o3.scale.set(q.s,q.s*.6,q.s*.8);o3.updateMatrix();ch.setMatrixAt(k,o3.matrix)}if(mv)ch.instanceMatrix.needsUpdate=true}
 return{M,one,chip,step,vt,light(c){u.gL.value.copy(c)},clear(){for(let k=0;k<n;k++)A[k*4+3]=-1e3;at[1].needsUpdate=true;for(const q of cm){q.rest=1;q.s=0}if(ch){o3.scale.setScalar(0);o3.updateMatrix();for(let k=0;k<N;k++)ch.setMatrixAt(k,o3.matrix);ch.instanceMatrix.needsUpdate=true}}}})();

// ----- Ground that can be dug: a fine piece of land, 1.7 m wide, drawn by the ground's own shader. The big ground leaves a round gap for it -----
U.uDig={value:new THREE.Vector4(0,0,0,0)};
Ground.L.forEach(l=>{const m=l.M.material,f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f(s,r);s.uniforms.uDig=U.uDig;s.fragmentShader='uniform highp vec4 uDig;\n'+s.fragmentShader.replace('if(vWP.x>uB.x','if(distance(vWP.xz,uDig.xy)<uDig.z)discard;if(vWP.x>uB.x')}});
const Dent=(()=>{const N=137,HW=.85,ST=2*HW/(N-1),ix=[],pos=new Float32Array(N*N*3);for(let j=0;j<N;j++)for(let i=0;i<N;i++){pos.set([i*ST-HW,0,j*ST-HW],(j*N+i)*3);if(i<N-1&&j<N-1){const a=j*N+i;ix.push(a,a+N,a+1,a+1,a+N,a+N+1)}}
 const PA=new THREE.BufferAttribute(pos,3),NA=new THREE.BufferAttribute(new Float32Array(N*N*3).fill(1),3),IA=new THREE.BufferAttribute(new Uint16Array(ix),1),src=Ground.L[0].M.material.onBeforeCompile,lv={value:.25};
 const no=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash2(i,j,s),hash2(i+1,j,s),u),lerp(hash2(i,j+1,s),hash2(i+1,j+1,s),u),v)-.5};
 // where: center on the land. o.fresh: color of the soil below, o.spot: color of the bright patches, o.wet: how smooth the dug soil is
 function make(x,z,o){const g=new THREE.BufferGeometry(),E=new Float32Array(N*N*4),S=new Float32Array(N*N*2),aE=new THREE.BufferAttribute(E,4),aS=new THREE.BufferAttribute(S,2),at={value:new THREE.Vector2(x,z)},aim={value:new THREE.Vector4(0,0,0,0)};
  g.setAttribute('position',PA);g.setAttribute('normal',NA);g.setAttribute('aE',aE);g.setAttribute('aS',aS);g.setIndex(IA);const H=new Float32Array(N*N),X=[],spots=o.spots||[];
  const m=new THREE.MeshStandardMaterial({roughness:.97,metalness:0,envMapIntensity:.25}),un={uO:at,uAim:aim,uSt:lv,uFr:{value:o.fresh},uSp:{value:o.spot||o.fresh},uB:{value:new THREE.Vector4(9,9,-9,-9)}};m.userData.hz=1;
  m.customProgramCacheKey=()=>'dent';m.onBeforeCompile=(s,r)=>{src(s,r);hzUni(s);Object.assign(s.uniforms,un);
   s.vertexShader='attribute vec4 aE;attribute vec2 aS;varying vec4 vE;varying vec2 vS2;uniform float uSt;\n'+s.vertexShader.replace(/vec2 q=position\.xz;[\s\S]*?vWP=transformed;/,`vec2 w0=uO+position.xz,g0=w0/uSt,i0=floor(g0),f0=g0-i0;
float ha=hd(i0*uSt),hb=hd((i0+vec2(1,0))*uSt),hc=hd((i0+vec2(0,1))*uSt),he=hd((i0+1.)*uSt),y0=f0.x+f0.y<1.?ha+(hb-ha)*f0.x+(hc-ha)*f0.y:he+(hc-he)*(1.-f0.x)+(hb-he)*(1.-f0.y); // the same corners as the big ground, so there is no seam
y0=mix(hh(w0),y0,smoothstep(.5,.72,length(position.xz)));vec3 transformed=vec3(w0.x,y0+aE.x,w0.y);vWP=transformed;vE=aE;vS2=aS;`);
   s.fragmentShader='varying vec4 vE;varying vec2 vS2;uniform highp vec4 uAim;uniform vec3 uFr,uSp;\n'+s.fragmentShader.replace('if(distance(vWP.xz,uDig.xy)<uDig.z)discard;','')
    .replace('vec3 gb=gn;',`vec4 cl=texture2D(uTM,wp/1.1+.3),c2=texture2D(uTM,wp/.42+.6);float fr=clamp(vE.y*1.25+(cl.w-.5)*.5*step(.02,vE.y),0.,1.),sp=smoothstep(.38,.62,vE.z+(c2.w-.5)*.7+(cl.w-.5)*.5);
sl=mix(sl,(cl.xy-.5)*2.+(c2.xy-.5)*1.4,fr*.8)+vS2;sh=mix(sh,mix(1.,cl.z*c2.z,.6),fr);c=mix(c,uFr*(.55+.55*cl.w+.35*c2.w),fr);c=mix(c,uSp*(.72+.56*c2.w),sp);vec3 gb=gn;`)
    .replace('float gSun=nt.b*mix(1.,sh,.92)','float ao2=1./(1.+max(0.,-vE.x)*9.);c*=ao2;float gSun=vE.w*nt.b*mix(1.,sh,.92)')
    .replace('#include <emissivemap_fragment>','if(uAim.w>0.){float q=distance(vWP.xz,uAim.xy);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.86)*uAim.w*smoothstep(uAim.z,uAim.z*.45,q);}')};
  const M=new THREE.Mesh(g,m);M.receiveShadow=true;M.frustumCulled=false;
  // every cut is a function of the place: how deep, and how fresh the soil is there
  const F={trench(q,x,z){const a=(x-q.x)*q.dx+(z-q.z)*q.dz,b=-(x-q.x)*q.dz+(z-q.z)*q.dx,w=q.w*(1+.10*no(x*40,z*40,3)),L=q.l,e=Math.min(q.p,1)*L,ab=Math.abs(b)/w;if(a<-.05||a>L+.13||ab>2.2)return[0,0];
    const u=a/Math.max(.02,e),floor=a<0?0:a<e?smooth(0,.16,u)*(1-.55*smooth(.72,1,u)):0,cut=-q.d*floor*(1-smooth(.80,1.04,ab));
    const pile=.55*q.d*q.p*Math.exp(-(((a-e-.035)/.032)**2)-ab*ab*1.1),berm=.24*q.d*Math.min(1,floor*1.4)*Math.exp(-(((ab-1.22)/.17)**2));const v=cut+(pile+berm)*(1+1.5*no(x*70,z*70,5));
    return[v+(cut<-.002?no(x*85,z*85,7)*.007:0),clamp(Math.max(-cut*130,(pile+berm)*150))]},
   dimple(q,x,z){const d=Math.hypot(x-q.x,z-q.z)/q.r;if(d>1.8)return[0,0];return[q.p*(d<1?-q.d*(1-d*d):q.d*.25*Math.exp(-((d-1.2)**2)*20)),q.p*clamp(1.5-d)]},
   basin(q,x,z){const d=Math.hypot(x-q.x,(z-q.z)*1.15)/q.r+.28*no(x*7,z*7,9)+.1*no(x*19,z*19,4);return[-q.d*(1-smooth(.35,1,d)),.8*(1-smooth(.95,1.25,d))]}};
  const o2={M,X,spots,aim:aim.value,at:at.value,
   h(wx,wz){const a=clamp((wx-at.value.x+HW)/ST,0,N-1.01),b=clamp((wz-at.value.y+HW)/ST,0,N-1.01),i=a|0,j=b|0,f=a-i,k=b-j,q=j*N+i;return Land.h(wx,wz)+lerp(lerp(H[q],H[q+1],f),lerp(H[q+N],H[q+N+1],f),k)},
   update(){const s=U.uSun.value,l=Math.hypot(s.x,s.z)||1,el=s.y/l,sx=s.x/l,sz=s.z/l,soft=G.w.kind===2||G.w.kind===4;for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k++){const x=i*ST-HW,z=j*ST-HW;let h=0,f=0,p=0;for(const q of X){const r=F[q.t](q,x,z);h+=r[0];if(r[1]>f)f=r[1]}for(const q of spots){const d=Math.hypot((x-q.x)*1.0,z-q.z)/q.r;if(d<1.5)p=Math.max(p,(1-smooth(.45,1.4,d))*q.o)}
     H[k]=h;E[k*4]=h;E[k*4+1]=f;E[k*4+2]=p*(1-f)}
    for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k++){const a=i?H[k-1]:H[k],b=i<N-1?H[k+1]:H[k],c=j?H[k-N]:H[k],d=j<N-1?H[k+N]:H[k];S[k*2]=(a-b)/(2*ST);S[k*2+1]=(c-d)/(2*ST);let q=1;if(!soft)for(let n=1;n<15;n++){const e=n*1.3,u=i+sx*e,v=j+sz*e;if(u<0||v<0||u>=N-1||v>=N-1)break;const I=u|0,J=v|0,f=u-I,g=v-J,m=J*N+I,hh=lerp(lerp(H[m],H[m+1],f),lerp(H[m+N],H[m+N+1],f),g);q=Math.min(q,(H[k]+e*ST*el-hh)/(.0025+e*ST*.05)+.6);if(q<=0)break}E[k*4+3]=clamp(q)}
    aE.needsUpdate=aS.needsUpdate=true},
   free(){g.deleteAttribute('position');g.deleteAttribute('normal');g.setIndex(null);g.dispose();m.dispose()}};o2.update();return o2}
 return{make,level(){lv.value=Ground.L[[3,1,0][Q.tier]].st},HOLE:.77}})();

// ----- Rock that can be drilled and shot at: the sample's own stone, with a hole you can look into, a ring of powder, and small laser pits -----
const Cut=(()=>{const V4=(...a)=>new THREE.Vector4(...a),V3=(...a)=>new THREE.Vector3(...a);
 function make(old,powder){const m=RockFX.make({color:old.color.clone(),roughness:old.roughness}),f=m.onBeforeCompile,u={cH:{value:V4(0,0,0,0)},cN:{value:V4(0,1,0,0)},cP:{value:powder.clone()},cR:{value:0},cL:{value:Array.from({length:5},()=>V4(0,0,0,0))},cF:{value:V4(0,0,0,0)},cB:{value:0}};m.userData.hz=1;m.userData.u=u;m.customProgramCacheKey=()=>'cutrock';
  m.onBeforeCompile=(s,r)=>{f(s,r);Object.assign(s.uniforms,u);s.fragmentShader=s.fragmentShader.replace('gSun*=mix(1.,r3.z*r1.z,.7)','gSun*=mix(1.,r3.z*r1.z,.3)');s.fragmentShader='uniform highp vec4 cH,cN,cF,cL[5];uniform vec3 cP;uniform float cR,cB;\n'+s.fragmentShader
   .replace('vec3 rv=normalize(cameraPosition-vWP);',`vec3 rv=normalize(cameraPosition-vWP);float hAo=1.;
for(int i=0;i<5;i++){vec4 L=cL[i];if(L.w<=0.)continue;float d=distance(vOP,L.xyz)+(r2.w-.5)*.012+(r1.w-.5)*.02;float k=smoothstep(.058,.022,d)*L.w;diffuseColor.rgb=mix(diffuseColor.rgb,cP*(.32+.5*r2.w),k*.75);
 diffuseColor.rgb*=1.-.82*L.w*smoothstep(.0105,.0045,distance(vOP,L.xyz)+(r2.w-.5)*.003);}
if(cH.w>0.){vec3 hq=vOP-cH.xyz;float ha=dot(hq,cN.xyz);vec3 hr=hq-cN.xyz*ha;float hd=length(hr);
 if(cR>0.&&abs(ha)<.09){float e=(r1.w-.5)*.035+(r2.w-.5)*.028,k=smoothstep(cR,cR*.72,hd+e);if(k>0.){diffuseColor.rgb=mix(diffuseColor.rgb,cP*(.80+.34*r2.w),k*.96);
  wn=normalize(mix(wn,normalize(cN.xyz+hr/max(hd,.001)*.42*smoothstep(cH.w*.9,cH.w*1.6,hd)+(ta*(r2.x-.5)+tb*(r2.y-.5))*.5),k));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}}
 if(hd<cH.w&&ha>-.05){vec3 vd=-rv;float vn=dot(vd,cN.xyz);vec3 vl=vd-cN.xyz*vn;float a=max(dot(vl,vl),1e-5),b=dot(hr,vl),c=hd*hd-cH.w*cH.w,t=(-b+sqrt(max(0.,b*b-a*c)))/a,dp=-vn*t;vec3 hp,hn;
  if(dp>cN.w){t=cN.w/max(-vn,1e-3);dp=cN.w;hp=hr+vl*t;hn=cN.xyz;}else{hp=hr+vl*t;hn=-hp/cH.w;}
  float sn=dot(uSun,cN.xyz);vec3 su=uSun-cN.xyz*sn;vec3 ex=hp+su*(dp/max(sn,.02));float lt=smoothstep(cH.w,cH.w*.86,length(ex));hAo=1./(1.+dp/cH.w*1.1);
  diffuseColor.rgb=cP*(.62+.2*sin(dp*900.))*hAo;gSun*=lt;wn=hn;normal=normalize((viewMatrix*vec4(hn,0.)).xyz);}}`)
   .replace('#include <emissivemap_fragment>',`if(cF.w>0.){vec3 q=cF.xyz-vOP;float d=dot(q,q);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.80,.88,1.)*cF.w*max(dot(wn,q)/sqrt(d+1e-6),0.)/(d*60.+.12);}`)};return m}
 return{make}})();
