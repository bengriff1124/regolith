// ===== Collecting: a different tool for each kind of sample. Everything happens on the real ground, with the arm of the rover =====
// A tool: hint, btn (words on the big button, or '' when you tap things in the picture), step(d, held), tap(), hits (places to tap, in percent of the screen),
// q (quality so far, 0 to 1), prog (0 to 1), gauge() and pips() for the small gauge, auto(d) for the automatic player. d is seconds.
// Tools holds the rules of each tool. Work, below, shows them: the rover drives up, the arm unfolds, the camera goes down to the sample.
const Tools=(()=>{const H=Pic.H;
 const KIND={scoop:'moon.ice moon.soil moon.seed mars.perc titan.dune europa.salt europa.perox europa.burn europa.frost prox.burnt prox.cold prox.red prox.mag trap.test lhs.dust',bottle:'mars.air titan.lake titan.nair venus.vair venus.acid trap.air lhs.empty lhs.gas',laser:'moon.tube venus.slab venus.old prox.rock trap.tide lhs.black lhs.heat',pick:'mars.berry titan.peb'};
 const kind=key=>{for(const k in KIND)if(KIND[k].split(' ').includes(key))return k;return'drill'};
 const NAME={drill:'Drill',scoop:'Scoop',bottle:'Bottle',laser:'Laser',pick:'Gripper',light:'Light sensor'};
 const meter=(x,p,z0,z1,lab)=>{H.B(292,16,16,150,'#0b0d10',5);H.B(292,166-150*z1,16,150*(z1-z0),'#2f9e5b',2);H.B(288,163-150*clamp(p),24,6,'#fff',2);if(lab)H.tx(lab,300,180,11)};

 // Three layers, one after the other. Each wants its own pressure
 const drill=(k,lv,wide)=>{const n=3,Z=[0,1,2].map(i=>clamp(.3+k.hard*.38+(hash2(i,lv,5)-.5)*.42,.22,.82)),w=.23*wide,o={btn:'Hold to drill',hint:'Each layer needs its own push. Stay in the green.',p:.1,i:0,l:0,prog:0,heat:0,bad:0,t:0,
   get q(){return clamp(1-o.heat*.3-o.bad*.05,.5,1)},get zone(){return Z[Math.min(o.i,2)]+Math.sin(o.t*1.2)*.05},
   step(d,h){o.t+=d;o.p=clamp(o.p+(h?.62:-.55)*d);const c=o.zone;o.ok=Math.abs(o.p-c)<w/2;if(o.ok){o.l+=d/1.5;o.heat=Math.max(0,o.heat-d*.04)}else if(o.p>c)o.heat=Math.min(1,o.heat+d*.3);else o.bad+=d*.5;
    if(o.l>=1){o.l=0;o.i++;Snd.tone(520+o.i*140,.12,.1);o.hint=o.i<3?'Next layer. It feels different.':'All the way through.'}else if(o.t>2)o.hint=o.ok?'Just right. Keep it there.':o.p>c?'Too hard. Let go a little.':'Push harder.';
    o.prog=(o.i+Math.min(1,o.l))/n;if(o.i>=n)o.done=1;Snd.motor(h?2:.5,o.p*22)},
   gauge:()=>({v:o.p,z0:o.zone-w/2,z1:o.zone+w/2,t:o.heat>.35?'Hot':'Push',hot:o.heat>.35}),pips:()=>[o.i,3,o.l],auto(d){return o.p<o.zone?1:0}};return o};
 // The light sensor in a galaxy works like the drill: too little shows nothing, too much blinds it
 const light=(k,wide)=>{const o={btn:'Hold to let light in',hint:k.hard>.5?'This is faint. Let in a lot, but do not blind the sensor.':'This is bright. Let in just enough.',p:.1,prog:0,heat:0,t:0,get q(){return clamp(1-o.heat*.4,.5,1)},get zone(){return .3+k.hard*.45+Math.sin(o.t*1.3)*.07},step(d,h){o.t+=d;o.p=clamp(o.p+(h?.62:-.55)*d);const c=o.zone,w=.24*wide;if(Math.abs(o.p-c)<w/2)o.prog+=d/3.6;else if(o.p>c)o.heat=Math.min(1,o.heat+d*.35);if(o.p<=c)o.heat=Math.max(0,o.heat-d*.05);if(o.prog>=1)o.done=1},
   draw(x){const{bg,gl,O,each,stars}=H,b=o.p/o.zone;bg('#04060c');stars(60);each(40,(i,a,c,e)=>{if(a<o.prog)gl(140+Math.cos(c*TAU)*e*80,96+Math.sin(c*TAU)*e*56,6+e*8,k.c,.8)});gl(140,96,30+70*o.p,k.c,clamp(o.p*1.1));gl(140,96,16+20*o.p,'#ffffff',.9);if(b>1.3)H.al((b-1.3)*1.4,()=>H.B(0,0,320,200,'#ffffff',0));meter(x,o.p,clamp(o.zone-.12*wide),clamp(o.zone+.12*wide),'Light')},auto(){return o.p<o.zone?1:0}};return o};
 // The scoop swings over the ground by itself. Dig when it is over something bright
 const scoop=(k,lv,wide,easy)=>{const T0=[.18,.45,.76].map((q,i)=>q+(hash2(i,lv,3)-.5)*.13),o={btn:'Dig',hint:'Dig when the light is on a bright patch.',T0,t:lv*1.7,X:0,got:[0,0,0],holes:[],miss:0,prog:0,dig:0,get q(){return clamp(1-o.miss*.12,.5,1)},
   near(){let b=-1,m=.055*wide*(easy?1.35:1);T0.forEach((q,i)=>{const e=Math.abs(q-o.X);if(!o.got[i]&&e<m){b=i;m=e}});return b},
   tap(){if(o.dig>0||o.done||o.wait)return;o.dig=.7;const i=o.near();o.hitI=i;o.holes.push(o.X);if(i<0){o.miss++;Snd.no();o.hint='Nothing special there. Wait for a bright patch.'}else{Snd.ok();o.hint=o.got.reduce((a,b)=>a+b,1)<3?'Good. Next one.':'Got it.'}},
   step(d){if(o.dig>0){o.dig-=d;if(o.dig<=0&&o.hitI>=0){o.got[o.hitI]=1;o.prog=o.got.reduce((a,b)=>a+b)/3;if(o.prog>=1)o.done=1}return}o.t+=d*(easy?.85:1.15)*(1+lv*.12);o.X=.5-.44*Math.cos(o.t)},
   pips:()=>[o.got.reduce((a,b)=>a+b),3,0],auto(){if(o.near()>=0&&o.dig<=0)o.tap();return 0}};o.X=.5-.44*Math.cos(o.t);return o};
 // A bottle fills through a valve. Outside air rushes in on Venus. On Mars a pump has to work hard for every breath
 const bottle=(k,lv,wide,w)=>{const none=!w.rho&&k.id!=='lake',liq=k.id==='lake',rate=liq?.5:w.rho>20?.95:w.rho>1?.62:.42,o={btn:'Hold to open the valve',hint:none?'Hold the valve open and see what comes in.':liq?'Fill three bottles. Let go in the green.':w.rho>20?'Careful, this air pushes in hard. Stop in the green.':w.rho>1?'Fill three bottles. Let go in the green.':'Thin air fills slowly. Let go in the green.',none,liq,i:0,f:0,t:0,miss:0,prog:0,open:0,get q(){return clamp(1-o.miss*.12,.5,1)},Z:[0,1,2].map(i=>.6+hash2(i,lv,9)*.2),w:.15*wide,
   step(d,h){o.t+=d;Snd.air(h&&!none?.12:0,900);if(none){if(h){o.f=Math.min(1,o.f+d/2.6);if(o.f>.45)o.hint='Still empty. That is a result, too.'}o.prog=o.f;if(o.f>=1)o.done=1;return}const z=o.Z[o.i];if(h){o.f+=d*rate*(1+(o.i*.12));o.open=1;if(o.f>1){o.f=0;o.miss++;o.open=0;o.lock=1;o.burst=1;Snd.no();o.hint='Too full. The valve let it all out. Try again.'}}else{if(o.open&&!o.lock&&Math.abs(o.f-z)<o.w/2){Snd.ok();o.i++;o.f=0;o.prog=o.i/3;if(o.i>=3)o.done=1;else o.hint='Closed. Next bottle.'}else if(o.open&&o.f>z)o.hint='A little too much. Hold again to let it out.';o.open=0;o.lock=0}if(o.lock)o.f=0},
   gauge(){const z=o.Z[Math.min(o.i,2)];return none?{v:0,z0:0,z1:0,fill:1,t:'Empty'}:{v:o.f,z0:z-o.w/2,z1:z+o.w/2,fill:1,t:liq?'Level':'Pressure'}},pips:()=>none?[0,1,o.f]:[o.i,3,0],
   auto(){if(none)return 1;return !o.lock&&o.f<o.Z[Math.min(o.i,2)]-.01?1:0}};return o};
 // Real rovers fire a laser from the mast and read the color of the spark. The beam itself cannot be seen. It also blows the dust off
 const laser=(k,lv,wide,easy)=>{const o={btn:'',hint:'Tap the marks before they fade.',n:0,t:0,life:easy?3.4:2.2,miss:0,prog:0,k:0,sp:0,get q(){return clamp(1-o.miss*.08,.5,1)},S:[],put(){o.k++;o.at=Work.spot(o.k,lv,o.S);o.a=0;o.new=1},hits:()=>o.done||o.fin||!o.at?[]:[Work.screen(o.at.p)],
   tap(){if(o.done||o.fin||!o.at)return;o.S.push(o.at);o.sp=.5;o.n++;Snd.tone(1500,.05,.12,'square');Snd.thud();o.prog=o.n/5;if(o.n>=5){o.fin=.8;o.new=1}else o.put()},step(d){o.t+=d;o.sp=Math.max(0,o.sp-d);if(o.fin){o.fin-=d;if(o.fin<=0)o.done=1;return}o.a+=d;if(o.a>o.life){o.miss++;o.put()}},
   pips:()=>[o.n,5,0],auto(){if(o.a>.3)o.tap();return 0}};return o};
 // Round stones among sharp ones. x and y are metres from the middle, to the right and away from the camera
 const picker=(k,lv)=>{const P=[];for(let i=0;i<11;i++)P.push({x:((i%4)-1.5+(i>7?.5:0))*.148+(hash2(i,lv,1)-.5)*.05,y:((i/4|0)-1)*-.17+(hash2(i,lv,2)-.5)*.04,r:.026+hash2(i,lv,3)*.012,ok:0,a:hash2(i,lv,4)*6});shuffle(P,rng(lv*7+3)).slice(0,5).forEach(p=>p.ok=1);const o={btn:'',hint:'Tap the 5 round ones and leave the sharp ones.',P,Q:[],n:0,miss:0,prog:0,t:0,new:1,get q(){return clamp(1-o.miss*.1,.5,1)},hits:()=>P.map(p=>p.got||!p.w?null:Work.screen(p.w)),
   tap(i){const p=P[i];if(!p||p.got||p.no||o.fin)return;if(p.ok){p.got=.01;o.Q.push(p);o.n++;o.prog=o.n/5;Snd.ok();o.new=1;if(o.n>=5){o.fin=1;o.hint='All five.'}}else{p.no=1;o.miss++;Snd.no();o.hint='That one has sharp corners. No river or water shaped it.'}},step(d){o.t+=d;if(o.fin&&!o.Q.length&&(o.fin-=d*4)<=0)o.done=1},
   pips:()=>[o.n,5,0],auto(){if(o.t>.25){o.t=0;const i=P.findIndex(p=>p.ok&&!p.got);if(i>=0)o.tap(i)}return 0}};return o};
 const make=(poi,gx)=>{const k=poi.k,lv=G.samples.length,wide=lvx('drill',[1,1.25,1.5,1.8]),t=gx?'light':kind(G.w.id+'.'+k.id);const o=t==='light'?light(k,wide):t==='scoop'?scoop(k,lv,wide,SAVE.easy):t==='bottle'?bottle(k,lv,wide,G.w):t==='laser'?laser(k,lv,wide,SAVE.easy):t==='pick'?picker(k,lv):drill(k,lv,wide);o.kind=t;return o};
 return{make,kind,NAME}})();

// ===== The work place: where the rover stops, where the camera looks from, and what arm, tool, soil and dust do =====
const Work=(()=>{const V3=THREE.Vector3,v=(x=0,y=0,z=0)=>new V3(x,y,z),UP=v(0,1,0),ray=new THREE.Raycaster(),A=v(),B=v(),C=v(),E=v(),M4=new THREE.Matrix4();
 // the middle of the lens on the mast of each rover
 const LENS=[[.47,1.70,-.76],[.52,1.90,.38],[0,1.57,.54],[.47,1.39,-.78]];
 // how the camera stands: distance, angle above the ground, angle to the side of straight across from the rover, height of the middle; then the same lying on its side
 const CAM={drill:[1.30,38,38,.08],scoop:[1.95,38,16,-.05],bottle:[1.25,9,30,-.24],laser:[2.3,26,42,0],pick:[1.28,48,14,0]};
 let W0=null,done=[],world=null,ease=null,stow=0,flash=null,lens=null;let zoomT=0,zoomN=1,warm=0;const at=v();
 const glow=()=>{const t=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);t.needsUpdate=true;const m=new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,fog:false});
  m.onBeforeCompile=s=>{hzUni(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','float gr=length(vMapUv-.5)*2.;diffuseColor.a*=pow(max(0.,1.-gr),2.)*.006/(gr*gr+.006);')};const s=new THREE.Sprite(m);s.visible=false;s.renderOrder=8;scene.add(s);return s};
 const pale=(c,k,gray=.25)=>{const q=c.clone(),l=q.r*.21+q.g*.72+q.b*.07;return q.lerp(new THREE.Color(l,l,l),gray).multiplyScalar(Math.min(k,.82/Math.max(q.r,q.g,q.b,.01)))};
 const turn=(d,a)=>v(d.x*Math.cos(a)-d.z*Math.sin(a),0,d.x*Math.sin(a)+d.z*Math.cos(a));
 const hit=(x,y,z,dx,dy,dz,m)=>{ray.set(A.set(x,y,z),B.set(dx,dy,dz).normalize());ray.near=0;ray.far=30;return ray.intersectObject(m,false)[0]};

 // Mars blueberries are 4 to 5 mm wide, as the rover Opportunity measured them. So the rover sifts the soil first: the fine sand falls through
 // a wire mesh, and what stays is picked with tweezers. Everything here has its true size, and the camera looks from 10 cm away
 const TINY=.08;let SV=null;
 function sieve(){if(SV)return SV;const g=new THREE.Group(),W=.118,L=.150,c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#2a170c';x.fillRect(0,0,128,128);
  // woven wire: 0.35 mm thick, one wire every 1.2 mm, over and under in turn
  const wire=(v,a,b,p)=>{const w=19;for(let i=0;i<w;i++){const l=Math.sin((i+.5)/w*Math.PI),q=30+l*165;x.fillStyle=`rgb(${q*1.0|0},${q*.93|0},${q*.84|0})`;v?x.fillRect(p-w/2+i,a,1,b-a):x.fillRect(a,p-w/2+i,b-a,1)}};
  for(const p of[32,96])wire(0,0,128,p);for(const p of[32,96])wire(1,0,128,p);for(const[p,a]of[[32,14],[96,78]])wire(0,a,a+36,p);
  const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(W/.0024,L/.0024);tx.anisotropy=8;
  const net=new THREE.Mesh(new THREE.PlaneGeometry(W,L).rotateX(-Math.PI/2),onLand(new THREE.MeshStandardMaterial({map:tx,roughness:.5,metalness:.25,envMapIntensity:.6})));net.receiveShadow=true;g.add(net);
  const al=onLand(new THREE.MeshStandardMaterial({color:'#b9b6ae',roughness:.42,metalness:.75,envMapIntensity:1})),bar=(w,h,l,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),al);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m)};
  for(const q of[-1,1]){bar(.004,.012,L+.008,q*(W/2+.002),.002,0);bar(W,.012,.004,0,.002,q*(L/2+.002));for(const r of[-1,1])bar(.006,.09,.006,q*(W/2-.001),-.045,r*(L/2-.001))}
  // sand that was too coarse to fall through
  const N=230,I=new THREE.InstancedMesh(Rocks.rockGeo(9,1,'sharp'),onLand(new THREE.MeshStandardMaterial({roughness:.95})),N),o=new THREE.Object3D(),co=new THREE.Color(),r=rng(41);for(let i=0;i<N;i++){const s=.0005+r()*r()*.0007;o.position.set((r()-.5)*W*.97,s*.6,(r()-.5)*L*.97);o.rotation.set(r()*6,r()*6,r()*6);o.scale.setScalar(s);o.updateMatrix();I.setMatrixAt(i,o.matrix);I.setColorAt(i,co.set(['#a8683c','#8a5230','#5d4536','#c08a5a'][i%4]))}I.castShadow=I.receiveShadow=true;I.frustumCulled=false;g.add(I);
  // the berries: smooth balls with a faint seam and shallow dents. The others: chips of the sandstone they came from, and of lava
  const bm=onLand(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.12,envMapIntensity:.8})),sm=onLand(new THREE.MeshStandardMaterial({color:'#8d5c3c',roughness:.95})),dm=onLand(new THREE.MeshStandardMaterial({color:'#4c4039',roughness:.9}));
  const ball=k=>{const q=new THREE.SphereGeometry(1,40,28),p=q.attributes.position,C=new Float32Array(p.count*3),r=rng(k*31+5),D=Array.from({length:7},()=>[...A.set(r()-.5,r()-.5,r()-.5).normalize(),.10+r()*.16]),V=v();for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i);let h=1+.012*Math.sin(V.x*3+k)*Math.sin(V.z*4+k*2),s=1;for(const d of D){const a=Math.max(0,1-(1-(V.x*d[0]+V.y*d[1]+V.z*d[2]))/(d[3]*d[3]*.7));h-=.05*a*a*d[3]*3;s-=.35*a}
    const n=.5+.5*Math.sin(V.x*9+k)*Math.sin(V.y*11+k*3)*Math.sin(V.z*8);s*=.8+.35*n;const du=clamp(V.y*1.2-.35)*.32;C.set([(.100+du*.22)*s,(.094+du*.10)*s,(.104+du*.03)*s],i*3);p.setXYZ(i,V.x*h,V.y*h,V.z*h)}q.setAttribute('color',new THREE.BufferAttribute(C,3));q.computeVertexNormals();return q};
  g.userData={W,L,bm,sm,dm,ball,fix:g.children.length};g.visible=false;scene.add(g);return SV=g}

 // Leftovers of a world: holes and trenches stay as long as you are there
 function clean(){for(const q of done){if(q.g){scene.remove(q.g.M);q.g.free()}if(q.x)scene.remove(q.x)}done=[];Grit.clear();world=G.pois}

 function begin(poi,o){if(world!==G.pois)clean();const kd=o.kind,k=poi.k,w=G.w,T=W0={poi,o,kd,k,t:0,up:0,tiny:kd==='pick'&&k.id==='berry'};flash=flash||glow();lens=lens||glow();
  T.fake=!(poi.m&&poi.m.geometry);T.m=T.fake?makeSample(k,poi.x,poi.z):poi.m;if(T.fake)scene.add(T.m);T.m.updateMatrixWorld();
  const s=U.uSun.value,sh=v(s.x,0,s.z).normalize(),sl=1.8*Math.hypot(s.x,s.z)/Math.max(.02,s.y),S=v(poi.x,0,poi.z),rock=kd==='drill'||kd==='laser',pool=o.liq;
  // The rover drives up on the side it came from, unless its own shadow would then lie on the sample
  const c0=v(Rover.p.x-S.x,0,Rover.p.z-S.z);if(c0.length()<1)c0.set(-Math.sin(Rover.yaw()),0,Math.cos(Rover.yaw()));c0.normalize();let best=1e9,u=c0;
  for(const a of[0,.4,-.4,.8,-.8,1.2,-1.2,1.6,-1.6]){const q=turn(c0,a),e=Math.abs(a)*.35+(sl>1?Math.max(0,q.dot(sh)-.35)*3:0);if(e<best){best=e;u=q}}T.u=u;
  const pw=v(poi.x,0,poi.z);
  if(!rock){ // beside the stone, where the ground is free
   const P=T.m.geometry.attributes.position;best=1e9;for(const a of[1.25,-1.25,1.57,-1.57,1.95,-1.95,2.4,-2.4]){const q=turn(u,a),far=kd==='pick'&&!T.tiny?3.2:1.6,x=q.x*far,z=q.z*far;let e=Math.abs(Math.abs(a)-1.57)*.2;for(let i=0;i<P.count;i+=3){const X=P.getX(i),Z=P.getZ(i);if(Math.hypot(X-x,Z-z)<.52&&P.getY(i)>.0)e+=.01}if(e<best){best=e;pw.set(poi.x+x,0,poi.z+z)}}}
  pw.y=Land.h(pw.x,pw.z);
  // where the rover stands, and how it stands there when its springs have settled
  const D=kd==='laser'?3.7:rock?3.0:kd==='bottle'&&!pool?2.95:3.05,rx=(rock?S.x:pw.x)+u.x*D-u.z*.0,rz=(rock?S.z:pw.z)+u.z*D,yaw=Math.atan2(-u.x,u.z),m=Rover.m;
  T.p0=m.position.clone();T.q0=m.quaternion.clone();Rover.place(rx,rz,yaw);Rover.step(1.2,{x:0,go:0,brk:1},{easy:1});Rover.v.set(0,0,0);Rover.landed=0;T.p1=Rover.p.clone();T.q1=Rover.q.clone();T.way=T.p0.distanceTo(T.p1);T.T0=clamp(T.way/2.6,.9,1.5);m.position.copy(T.p1);m.quaternion.copy(T.q1);m.updateMatrixWorld();M4.copy(m.matrixWorld).invert();
  // the camera: across from the rover, on the side where the sun shows the shapes best
  const c=CAM[kd];best=1e9;let cd1=u;for(const a of[c[2],-c[2]])for(const b of[0,14]){const q=turn(u,Math.PI+(a+Math.sign(a)*b)*DEG),g=q.dot(sh);let e=Math.abs(g-(w.rho?.25:.6))+b*.01;if(!rock){A.set(poi.x-pw.x,0,poi.z-pw.z).normalize();e+=Math.max(0,q.dot(A)-.35)*2}if(e<best){best=e;cd1=q}}T.c=cd1;T.right=v(cd1.z,0,-cd1.x);
  const mid=pw.clone();if(rock)mid.y=Land.h(S.x,S.z)+(kd==='laser'?.3:.45);
  const place=(mid,dist,el)=>{T.look=mid.clone();T.cp=v(mid.x+cd1.x*dist*Math.cos(el),mid.y+dist*Math.sin(el),mid.z+cd1.z*dist*Math.cos(el));T.cp.y=Math.max(T.cp.y,Land.h(T.cp.x,T.cp.z)+(T.tiny?.03:.32))};place(mid,c[0],c[1]*DEG);
  if(kd==='drill'){ // a flat place on top of the stone that the camera can see
   best=1e9;let h=null;for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const x=S.x+i*.06,z=S.z+j*.06,q=hit(x,pw.y+4,z,0,-1,0,T.m);if(!q||q.point.y<pw.y+.08)continue;const n=q.face.normal,e=(1-n.y)*3+Math.hypot(i,j)*.05-(i*cd1.x+j*cd1.z)*.05-(q.point.y-pw.y)*.35;if(e<best){best=e;h=q}}
   T.H=h?h.point.clone():v(S.x,pw.y+.02,S.z);T.n=h?h.face.normal.clone():UP.clone();T.n.lerp(UP,.35).normalize();mid.copy(T.H);mid.y+=c[3];place(mid,c[0],c[1]*DEG)}
  if(kd==='laser'){ // places the laser and the camera both see
   place(mid,c[0],c[1]*DEG);T.lens=v(...LENS[G.pilot]).applyMatrix4(m.matrixWorld);T.L=[];const n=v();for(let i=0;i<260&&T.L.length<26;i++){const a=(hash2(i,3,1)-.5)*.84,b=hash2(i,3,2)*.95;C.set(S.x+T.right.x*a,pw.y+b,S.z+T.right.z*a).sub(T.cp);const q=hit(T.cp.x,T.cp.y,T.cp.z,C.x,C.y,C.z,T.m);if(!q||Math.hypot(q.point.x-S.x,q.point.z-S.z)>.95||q.point.y<pw.y+.06)continue;
     n.copy(q.face.normal);E.copy(T.lens).sub(q.point);const l=E.length();if(n.dot(E)/l<.12)continue;const b1=hit(T.lens.x,T.lens.y,T.lens.z,-E.x,-E.y,-E.z,T.m);if(!b1||b1.point.distanceTo(q.point)>.04)continue;if(T.L.some(e=>e.p.distanceTo(q.point)<.07))continue;T.L.push({p:q.point.clone(),n:n.clone()})}
   if(!T.L.length)T.L.push({p:v(S.x,pw.y+.4,S.z),n:UP.clone()});mid.set(0,0,0);for(const e of T.L)mid.addScaledVector(e.p,1/T.L.length);place(mid,c[0],c[1]*DEG)}
  if(rock){const old=T.m.material;T.pw=pale(old.color,2.3,.4);T.m.material=T.mat=Cut.make(old,T.pw);T.mu=T.mat.userData.u}
  else{const col=trueColor(k.c),fresh=pale(col,1.0),spots=[];T.X=(x,y)=>v(pw.x+T.right.x*x-cd1.x*y,0,pw.z+T.right.z*x-cd1.z*y);
   if(kd==='scoop')o.T0.forEach((q,i)=>{const p=T.X((q-.5)*.70,0);spots.push({x:p.x-pw.x,z:p.z-pw.z,r:.085,o:1})});
   if(!T.tiny&&(kd!=='bottle'||pool)){const g=GROUND[w.id]||GROUND.moon,gc=new THREE.Color(g[0]).lerp(new THREE.Color(g[1]),.5),lum=q=>q.r*.21+q.g*.72+q.b*.07,sp=pale(col,1,.62);sp.multiplyScalar(clamp(Math.max(lum(sp)*1.5,lum(gc)*2.3)/Math.max(.01,lum(sp)),1,30));const mx=Math.max(sp.r,sp.g,sp.b);if(mx>.9)sp.multiplyScalar(.9/mx);
    fresh.lerp(gc,.62).multiplyScalar(.8);if(pool)fresh.copy(gc).multiplyScalar(.35);T.g=Dent.make(pw.x,pw.z,{fresh,spot:sp,spots});T.fr=fresh;T.sp=sp;scene.add(T.g.M);done.push(T.rec={g:T.g,x:null,p:pw.clone()})}
   if(pool){const bx=T.right.x*.12,bz=T.right.z*.12;T.g.X.push({t:'basin',x:bx,z:bz,r:.52,d:.13});T.g.update();const l=new THREE.Mesh(new THREE.CircleGeometry(.62,48).rotateX(-Math.PI/2),onLand(new THREE.MeshStandardMaterial({color:'#1a0f05',roughness:.04,metalness:0,envMapIntensity:1.6,transparent:true,opacity:.86})));let low=1e9;for(let a=0;a<TAU;a+=.3)low=Math.min(low,Land.h(pw.x+Math.cos(a)*.5,pw.z+Math.sin(a)*.5));l.position.set(pw.x+bx,Math.min(low,pw.y)-.035,pw.z+bz);l.receiveShadow=true;scene.add(l);T.rec.x=l;T.lv=l.position.y}
   if(T.tiny){const s=T.g9=sieve(),u=s.userData;while(s.children.length>u.fix){const q=s.children.pop();q.parent=null;q.geometry.dispose()}let top=pw.y;for(const x of[-.09,0,.09])for(const z of[-.09,0,.09])top=Math.max(top,Land.h(pw.x+x,pw.z+z));pw.y=top+.055;s.position.copy(pw);s.rotation.y=Math.atan2(cd1.x,cd1.z);s.visible=true;
    o.P.forEach((p,i)=>{const r=p.ok?.0021+.0004*hash2(i,7,2):.0024+.0007*hash2(i,7,3),a=new THREE.Mesh(p.ok?u.ball(i):Rocks.rockGeo(i+3,4,'sharp'),p.ok?u.bm:i%2?u.sm:u.dm);a.scale.setScalar(r);a.rotation.set(p.ok?0:p.a,p.a*3,p.ok?0:p.a*2);a.position.set(p.x*TINY,r*(p.ok?.98:.62),-p.y*TINY);a.castShadow=a.receiveShadow=true;s.add(a);p.m=a;p.r=r;p.w=T.X(p.x*TINY,p.y*TINY);p.w.y=pw.y+r})}
   else if(kd==='pick'){const grp=new THREE.Group();scene.add(grp);T.rec.x=grp;const mt=RockFX.make({color:pale(col,.9),roughness:.9});mt.userData.own=1;o.P.forEach((p,i)=>{const a=new THREE.Mesh(Rocks.rockGeo(i+(p.ok?60:3),5,p.ok?'round':'sharp'),mt),q=T.X(p.x,p.y);a.scale.setScalar(p.r*(p.ok?1.1:1.25));a.rotation.set(p.ok?0:p.a,p.a*3,p.ok?0:p.a*2);q.y=Land.h(q.x,q.z)+p.r*.42;a.position.copy(q);a.castShadow=a.receiveShadow=true;grp.add(a);p.m=a;p.w=q})}
   mid.copy(pw);mid.y+=c[3];if(kd==='bottle'){T.b=pw.clone();T.b.y=pool?T.lv+.435:pw.y+1.02;mid.copy(T.b);mid.y+=c[3]}place(mid,c[0]*(T.tiny?TINY:1),c[1]*DEG)}
  at.copy(T.look);T.lit=Land.shade(at.x,at.z);Grit.light(U.uLit.value.clone().multiplyScalar(w.rho>1?1:.15+.85*T.lit));
  if(kd!=='laser')T.head=Rig.tool(T.tiny?'tweeze':kd);if(T.head&&kd==='bottle')T.head.userData.fill.forEach(f=>{f.material.color.set(pool?'#5a3712':k.c);f.scale.y=.001;f.visible=false});
  if(kd==='scoop'&&!T.head.userData.soil){const q=new THREE.Mesh(Rocks.rockGeo(4,5,'round'),RockFX.make({color:'#fff',roughness:.98}));q.position.set(0,-.062,.0);T.head.userData.soil=q;T.head.userData.parts[0].add(q)}
  if(T.head&&T.head.userData.soil){const q=T.head.userData.soil;q.material.color.copy(T.sp||T.fr);q.scale.setScalar(.0001);q.visible=false}
  m.position.copy(T.p0);m.quaternion.copy(T.q0);T.spin=m.userData.wheels.map(o=>o.w.rotation.x);
  if(o.put)o.put();zoomT=0;zoomN=calm?.01:T.T0+.35;stow=0;
  SHB[0]=T.tiny?.5:5;zoom(SHB[0]);if(T.tiny)o.hint='Small as peppercorns. Tap the 5 round ones.';return T}
 // a sharper shadow map around the sample while you work there
 const zoom=n=>{const c=sun.shadow.camera;c.left=c.bottom=-n;c.right=c.top=n;c.updateProjectionMatrix();sun.shadow.normalBias=n<1?.0003:n<10?.006:.025;U.uShH.value.set(n,n<1?1e-6:.00003)};
 const spot=(k,lv,used)=>{const L=W0?W0.L:[];let b=null,bd=-1;for(let i=0;i<7;i++){const q=L[hash2(k*7+i,lv,1)*L.length|0];if(!q)continue;let d=9;for(const e of used)d=Math.min(d,e.p.distanceTo(q.p));if(d>bd){bd=d;b=q}}return b};
 const screen=p=>{cam.updateMatrixWorld();C.copy(p).project(cam);return[clamp((C.x*.5+.5)*100,9,91),clamp((.5-C.y*.5)*100,16,80)]};
 const local=(p,o)=>o.copy(p).applyMatrix4(M4.copy(Rover.m.matrixWorld).invert());
 const R1=Math.random,rnd=()=>R1()-.5;
 // powder thrown from one place: in air a small cloud, without air only grains on clean arcs
 function puff(p,n,c,sp,up,o={}){const air=G.w.rho>0,w=G.w;for(let i=0;i<n*(Q.tier?1:.5);i++){const a=R1()*TAU,s=sp*(.3+R1()*.9),y=up*(.3+R1()*.9),col=c.clone().multiplyScalar(.8+R1()*.5);
   const g=R1()<.3?.0010:.0005,vt=Grit.vt(g),life=air?Math.min(3,.25+(y+.12)/Math.max(.05,Math.min(vt,2))):(y+Math.sqrt(y*y+2*w.g*(o.drop??.03)))/w.g;Grit.one(p.x+rnd()*.02,p.y+.004,p.z+rnd()*.02,Math.cos(a)*s,y,Math.sin(a)*s,.0022+R1()*.0032,col,life,{d:g,o:.95});
   if(air&&i%2===0)Grit.one(p.x+rnd()*.03,p.y+.01,p.z+rnd()*.03,Math.cos(a)*s*.8,y*.7,Math.sin(a)*s*.8,.035+R1()*.05,col,1.2+R1()*1.6,{d:.00003,k:1,o:.13})}}

 function step(d,o,h){const T=W0;if(!T)return 1;T.t+=d;const m=Rover.m,w=G.w,ready=T.t>=T.T0,e=smooth(0,1,T.t/T.T0);
  // the last metres of the drive
  if(T.t-d<T.T0){m.position.lerpVectors(T.p0,T.p1,e);const gy=Land.h(m.position.x,m.position.z)+lerp(T.p0.y-Land.h(T.p0.x,T.p0.z),T.p1.y-Land.h(T.p1.x,T.p1.z),e);m.position.y=e<1?gy:T.p1.y;m.quaternion.slerpQuaternions(T.q0,T.q1,e);const a=(e-(T.e||0))*T.way/Rover.stat.wr;T.e=e;m.userData.wheels.forEach(o=>o.w.rotation.x-=a);m.updateMatrixWorld();if(ready){m.position.copy(T.p1);m.quaternion.copy(T.q1);m.updateMatrixWorld()}Snd.motor(ready?0:1,ready?0:4)}
  const Lp=Rover.lamp,dark=T.lit<.3||U.uSun.value.y<.06;Lp.position.copy(m.position).add(A.set(-.1,1.5,-1.0).applyQuaternion(m.quaternion));Lp.target.position.copy(at);Lp.intensity+=((w.rho>1?0:dark?11:w.rho?0:6)-Lp.intensity)*Math.min(1,d*5);
  o.wait=!ready;if(ready)o.step(d,h);T.up=smooth(.15,1,T.t/T.T0);SHOW[T.kd](T,o,d,h&&ready,ready);Rig.arm&&Rig.arm.updateMatrixWorld(true);return ready}
 // the wrist goes from its folded place to p (in the world)
 const reach=(T,p,axis,turnA=0)=>{local(p,E);E.lerpVectors(Rig.STOW,E,T.up);E.z-=Math.sin(T.up*Math.PI)*.18;E.y+=Math.sin(T.up*Math.PI)*.12;Rig.pose(E,T.up,B.copy(UP).lerp(axis,T.up).normalize(),turnA*T.up)};
 const SHOW={
  drill(T,o,d,h,on){const h0=T.head.userData,n=T.n,p=h0.parts[0],run=on&&!o.done?1:0,hard=run*(.25+o.p),dep=.005+o.prog*.135;T.dn=(T.dn??.12)+((on?0:.12)-(T.dn??.12))*(1-Math.exp(-d*9));
   const j=calm?0:hard*.0011+(o.heat>.35?.0012:0)*run;C.copy(T.H).addScaledVector(n,h0.len+T.dn);C.x+=Math.sin(o.t*173)*j;C.z+=Math.sin(o.t*151+1)*j;C.y+=Math.sin(o.t*197)*j*.6;reach(T,C,n,.25);
   T.sp=(T.sp||0)+d*run*(9+o.p*30);p.rotation.y=-T.sp;p.position.y=-.33+.066-(on?dep:0);
   const u=T.mu,lay=[1,.72,1.22][Math.min(2,o.i)];if(on&&T.dn<.02){u.cH.value.set(T.H.x-T.m.position.x,T.H.y-T.m.position.y,T.H.z-T.m.position.z,.021);u.cN.value.set(n.x,n.y,n.z,dep);u.cR.value=.028+.085*Math.sqrt(o.prog);u.cP.value.copy(T.pw).multiplyScalar(lerp(u.cP.value.g/T.pw.g,lay,Math.min(1,d*3)));
    T.em=(T.em||0)+d*(o.ok?70:o.p>o.zone?46:16)*(o.p>.12?1:0);if(T.em>=1){const c=T.em|0;T.em-=c;puff(T.H,c,u.cP.value,.34,.42)}
    if(R1()<d*(o.ok?7:3)){const a=R1()*TAU,s=.15+R1()*.45,H0=T.H,q=T.m.position;Grit.chip(H0.x+Math.cos(a)*.025,H0.y+.01,H0.z+Math.sin(a)*.025,Math.cos(a)*s,.35+R1()*.6,Math.sin(a)*s,.003+R1()*R1()*.007,T.pw.clone().multiplyScalar(.6+R1()*.5),(x,z)=>{const e=Math.hypot(x-H0.x,z-H0.z);return e<.30?H0.y-((x-H0.x)*n.x+(z-H0.z)*n.z)/n.y:Land.h(x,z)+.01})}}},
  scoop(T,o,d,h,on){const u0=T.head.userData,p=u0.parts[0],g=T.g,dir=T.u;let y=.075,back=0,rx=.55;const x=(o.X-.5)*.70;
   if(o.dig>0||T.last>0){const e=clamp((.7-o.dig)/.7);if(!T.cut){const q=T.X(x,0);T.cut={t:'trench',x:q.x-g.at.x-dir.x*.10,z:q.z-g.at.y-dir.z*.10,dx:dir.x,dz:dir.z,l:.20,w:.066,d:.055,p:0,q};g.X.push(T.cut);T.good=o.hitI>=0;u0.soil.visible=false}
    const c=smooth(.26,.68,e);back=-.10*smooth(0,.2,e)+.2*c;y=lerp(.075,-.045,smooth(0,.26,e))+.16*smooth(.62,1,e);rx=lerp(lerp(.55,1.15,smooth(0,.24,e)),-.12,smooth(.42,.8,e));if(c>T.cut.p){T.cut.p=c;g.update();
     const f=A.copy(T.cut.q).addScaledVector(dir,back+.03);f.y=g.h(f.x,f.z)+.01;puff(f,2,T.fr,.16,.22);if(R1()<.5)Grit.chip(f.x+rnd()*.1,f.y+.01,f.z+rnd()*.1,rnd()*.4+dir.x*.15,.25+R1()*.35,rnd()*.4+dir.z*.15,.003+R1()*.008,T.fr.clone().multiplyScalar(.8+R1()*.5),(x,z)=>g.h(x,z))}
    if(e>.45){u0.soil.visible=true;u0.soil.material.color.copy(T.good?T.sp:T.fr);const s=smooth(.45,.8,e);u0.soil.scale.set(.060*s+.001,.050*s+.001,.064*s+.001)}
    if(e>.7&&R1()<d*26){f0.copy(T.cut.q).addScaledVector(dir,back);Grit.one(f0.x+rnd()*.12,g.h(f0.x,f0.z)+y+.02,f0.z+rnd()*.1,rnd()*.1,0,rnd()*.1,.004,T.good?T.sp:T.fr,Math.sqrt(2*(y+.02)/w9()),{d:.001})}
    T.last=o.dig}else if(T.cut)T.cut=null;
   const s=T.X(x,0);C.copy(s).addScaledVector(dir,back);const gy=Land.h(C.x,C.z);T.hy=(T.hy??y)+(y-(T.hy??y))*(1-Math.exp(-d*(o.dig>0?60:14)));T.rx=(T.rx??rx)+(rx-(T.rx??rx))*(1-Math.exp(-d*(o.dig>0?60:12)));C.y=gy+T.hy+u0.len;p.rotation.x=T.rx;reach(T,C,UP,0);
   g.aim.set(s.x,s.z,.085,on&&!(o.dig>0)?(o.near()>=0?1.5:.75)*(.35+T.lit*.65):0)},
  bottle(T,o,d,h,on){const u0=T.head.userData,p=u0.parts[0];T.v=(T.v||0)+((h&&!o.lock?1:0)-(T.v||0))*(1-Math.exp(-d*10));p.rotation.y=T.v*2.4;const sw=calm?0:w.sway;C.copy(T.b);if(!o.liq&&G.w.rho)C.y+=Math.sin(T.t*2.1)*.004*Math.min(1,G.w.rho+.4);local(A.copy(C).addScaledVector(T.c,1),f0);local(C,f1);reach(T,C,UP,Math.atan2(f0.x-f1.x,f0.z-f1.z));
   u0.fill.forEach((f,i)=>{const a=o.none?0:i<o.i?o.Z[i]:i===o.i?o.f:0;f.visible=a>.01;if(o.liq){f.scale.y=Math.max(.001,a);f.material.opacity=.93}else{f.scale.y=1;f.material.opacity=a*.62}});u0.led.forEach((l,i)=>l.material.color.set(i<o.i?'#37e07a':i===o.i&&T.v>.3?'#ffb060':'#26282a').multiplyScalar(i<=o.i?2.5:1));
   // what the air carries shows how it is drawn in. In a vacuum nothing moves
   if(on&&G.w.rho&&!o.liq){u0.inlet=u0.inlet||v(.215,-.45,0);A.copy(u0.inlet).applyMatrix4(T.head.matrixWorld);T.em=(T.em||0)+d*(h&&!o.lock?150:8);const c=trueColor(GC[G.w.id][2]);for(;T.em>=1;T.em--){const a=R1()*TAU,r=.10+R1()*.26,x=A.x+Math.cos(a)*r,y=A.y-R1()*.22+.04,z=A.z+Math.sin(a)*r;if(h&&!o.lock)Grit.one(x,y,z,A.x,A.y,A.z,.0022+R1()*.0030,c,.25+r*2/(o.liq?1:.6+Math.min(2.4,G.w.rho*.1)),{k:2,o:.7});else Grit.one(x,y,z,.05,0,.02,.0016,c,1.6,{d:.00003,o:.45})}
    if(o.burst){o.burst=0;for(let i=0;i<34;i++)Grit.one(A.x,A.y,A.z,rnd()*1.6,-.6-R1()*1.6,rnd()*1.6,.03+R1()*.04,c,.5+R1()*.7,{d:.00003,k:1,o:.28})}}
   if(o.liq&&T.rec.x){T.rec.x.position.y=T.lv+(h?Math.sin(T.t*23)*.0006:0)}},
  laser(T,o,d){if(T.n!==o.n){T.n=o.n;if(o.n){const e=o.S[o.n-1];T.f=1;T.fp=e;const L=T.mu.cL.value[o.n-1];L.set(e.p.x-T.m.position.x,e.p.y-T.m.position.y,e.p.z-T.m.position.z,1);T.mu.cF.value.set(L.x+e.n.x*.03,L.y+e.n.y*.03,L.z+e.n.z*.03,1);flash.position.copy(e.p).addScaledVector(e.n,.008);lens.position.copy(T.lens);
     const c=T.pw;for(let i=0;i<34;i++){const s=.25+R1()*.8;A.set(rnd(),rnd(),rnd()).normalize().addScaledVector(e.n,1.1).multiplyScalar(s);Grit.one(e.p.x,e.p.y,e.p.z,A.x,A.y,A.z,.0018+R1()*.0026,c,G.w.rho>1?.4:Math.min(2.4,(A.y+Math.sqrt(Math.max(0,A.y*A.y+2*G.w.g*.35)))/G.w.g),{d:.0003,o:.9})}
     if(G.w.rho)for(let i=0;i<9;i++)Grit.one(e.p.x,e.p.y,e.p.z,e.n.x*.3+rnd()*.3,e.n.y*.3+rnd()*.3,e.n.z*.3+rnd()*.3,.03,c,1.1,{d:.00003,k:1,o:.2})}}
   // the spark lives for a few millionths of a second. A string of shots makes it glow for a moment
   T.f=Math.max(0,(T.f||0)-d*2.6);const f=T.f*T.f*(calm?.5:.8+.2*Math.sin(T.t*60));flash.visible=lens.visible=f>.01;flash.scale.setScalar(.35+.55*f);flash.material.color.setRGB(15*f,18*f,26*f);lens.scale.setScalar(.5);lens.material.color.setRGB(9*f,3*f,2*f);T.mu.cF.value.w=f*5},
  pick(T,o,d,h,on){const u0=T.head.userData,q=o.Q[0];let y=.17,open=1;if(T.tiny)return tiny(T,o,d,on);T.hp=T.hp||T.X(0,.1);if(q&&on){if(!q.t){q.t=0;q.f=T.hp.clone()}q.t+=d/(o.Q.length>1?.36:.5);const e=q.t;T.hp.lerpVectors(q.f,q.w,smooth(0,.42,e));y=.17-(.17-.012)*smooth(.25,.55,e)+(.17-.012)*smooth(.68,1,e);open=1-smooth(.5,.62,e);const l=smooth(.62,.98,e);if(!q.y0)q.y0=q.m.position.y;q.m.position.y=q.y0+l*.235;if(e>.62&&!q.d){q.d={t:'dimple',x:q.w.x-T.g.at.x,z:q.w.z-T.g.at.y,r:q.r*1.05,d:q.r*.5,p:1};T.g.X.push(q.d);T.g.update();A.copy(q.w);puff(A,5,T.fr,.10,.14)}q.m.scale.multiplyScalar(e>.86?Math.exp(-d*16):1);
     if(e>=1){q.m.visible=false;o.Q.shift()}}
   T.op=(T.op??1)+(open-(T.op??1))*(1-Math.exp(-d*22));for(const a of u0.parts)a.rotation.x=-.20-.42*T.op;T.gy=(T.gy??y)+(y-(T.gy??y))*(1-Math.exp(-d*30));C.copy(T.hp);C.y=Land.h(C.x,C.z)+T.gy+u0.len;reach(T,C,UP,.5)}};
 // the same with tweezers, a few millimetres at a time
 const tiny=(T,o,d,on)=>{const u0=T.head.userData,q=o.Q[0],Y=T.g9.position.y;let y=.016,open=1,hold=null;T.hp=T.hp||T.X(0,.012);if(q&&on){if(!q.t){q.t=0;q.f=T.hp.clone()}q.t+=d/(o.Q.length>1?.36:.55);const e=q.t;T.hp.lerpVectors(q.f,q.w,smooth(0,.42,e));y=.016-(.016-q.r*.7)*smooth(.25,.55,e)+.064*Math.max(0,(e-.66)/.34)**2;open=1-smooth(.48,.58,e);hold=e>.64?q:null;
    if(e>=1){q.m.visible=false;o.Q.shift()}}
   T.op=(T.op??1)+(open-(T.op??1))*(1-Math.exp(-d*22));const r=q?q.r:.0022;for(const a of u0.parts)a.rotation.x=-(r*.95-.0017+.0024*T.op)/.105;T.gy=(T.gy??y)+(y-(T.gy??y))*(1-Math.exp(-d*34));if(hold)hold.m.position.y=hold.r*.98+Math.max(0,T.gy-hold.r*.7);C.copy(T.hp);C.y=Y+T.gy+u0.len;reach(T,C,UP,.5)};
 const f0=v(),f1=v(),w={sway:0},w9=()=>G.w.g;

 function end(){const T=W0;if(!T)return;W0=null;flash.visible=lens.visible=false;if(T.g)T.g.aim.w=0;if(T.fake)scene.remove(T.m);if(T.mu)T.mu.cF.value.w=0;/* back to where the player had stopped, so that nobody has to reverse away from the stone */Rover.p.copy(T.p0);Rover.q.copy(T.q0);Rover.v.set(0,0,0);Rover.m.position.copy(T.p0);Rover.m.quaternion.copy(T.q0);SHB[0]=18;zoom(18);if(SV)SV.visible=false;if(cam.near!==.15){cam.near=.15;cam.updateProjectionMatrix()}stow=T.kd==='laser'?0:1;cd=1;cy=Rover.yaw();back.copy(Rig.now)}
 const back=v();
 // the camera at the work place. Returns the angle of view
 function look(){const T=W0;if(!T)return 56;const por=innerHeight>innerWidth;const e=1-smooth(0,1,zoomT/zoomN);cam.position.copy(T.cp);if(!por)cam.position.lerp(T.look,T.kd==='drill'||T.kd==='laser'?.1:.24);
  // it starts a few steps back, so that you see the rover arrive and the arm unfold
  if(T.tiny){cam.position.lerp(T.look,-7*e*e);const n=e<.45?.012:.15;if(cam.near!==n)cam.near=n}else cam.position.lerp(T.look,-1.5*e);cam.position.y=Math.max(cam.position.y+e*(T.tiny?.08:.35),Land.h(cam.position.x,cam.position.z)+(T.tiny?.03:.3));cam.lookAt(T.look);
  // the work sits above the middle, clear of the button
  const f=por?58:46;cam.rotateX(-({drill:.05,laser:.05,bottle:.0,scoop:.03,pick:.03}[T.kd]));return f}
 // Looking down, the far ground is out of the picture and need not be drawn. Whatever the top edge of the picture hits, everything below it hits nearer
 const seen=()=>{cam.updateMatrixWorld();let m=0;for(let i=-4;i<=4;i++){B.set(i/4,1,.5).unproject(cam).sub(cam.position).normalize();let t=.3;for(;t<90;t+=.1+t*.04)if(cam.position.y+B.y*t<Land.h(cam.position.x+B.x*t,cam.position.z+B.z*t))break;if(t>=90)return 1e9;m=Math.max(m,t)}return m*1.25+2};
 const cull=()=>{if(cut){Sight.far=cut;const f=[3,1,0][Q.tier],L=Ground.L;L.forEach((l,i)=>{if(i>f&&L[i-1].st*60>cut)l.M.visible=false})}};
 let cut=0,cutT=0;
 // Drawing programs take a moment to build. That happens while you land, not when you reach for the first sample
 let wm=null;const heat=()=>{if(wm){if(++warm>4){scene.remove(wm);wm=null}return}if(warm||G.mode!=='land')return;warm=1;wm=new THREE.Group();const c=new THREE.Color('#888'),g=Dent.make(0,0,{fresh:c}),q=new THREE.Mesh(new THREE.PlaneGeometry(.01,.01),Cut.make(new THREE.MeshStandardMaterial(),c));g.M.geometry.setDrawRange(0,0);q.receiveShadow=true;q.frustumCulled=false;q.geometry.setDrawRange(0,0);wm.add(g.M,q);
  for(const k of['drill','scoop','bottle','pick'])Rig.head(k);const b=Rig.head('bottle');b.position.y=-1e3;wm.add(b);Grit.chip(0,-1e3,0,0,0,0,0,c,()=>-1e3);scene.add(wm)};
 // the arm folds up, holes near you are shown. Called for every picture on the ground
 function after(d){zoomT+=d;heat();if(W0&&zoomT>zoomN+.6){cutT-=d;if(cutT<=0){cutT=.3;cut=seen()}}else cut=cutT=0;
  if(stow>0){stow-=d*1.3;if(stow<=0){stow=0;Rig.stow()}else{const e=smooth(0,1,stow);E.lerpVectors(Rig.STOW,back,e);E.y+=Math.sin(e*Math.PI)*.15;Rig.pose(E,e,UP);if(stow<.35)Rig.tool(null)}}
  Grit.step(d);if(world!==G.pois&&done.length)clean();
  let b=null,bd=2500;for(const q of done){const e=(q.p.x-cam.position.x)**2+(q.p.z-cam.position.z)**2;q.g.M.visible=e<2500;if(q.x)q.x.visible=e<2500;if(e<bd){bd=e;b=q}}Dent.level();if(b)U.uDig.value.set(b.g.at.x,b.g.at.y,Dent.HOLE,0);else U.uDig.value.z=0}
 return{begin,step,end,look,after,cull,spot,screen,get on(){return W0},at}})();
