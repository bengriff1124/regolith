// ===== A rocket that falls: the escape tower saves the crew, the rocket hits the ground and burns =====
// Heights and distances in meters from the launch pad. The rocket itself always stands at 0,0,0 in the picture, and the ground moves (31_space.js).
const Crash=(()=>{
 let on=0,t=0,hit=0,wet=0,big=60,heard=0,emit=0,esc=null,junk=[],speed=0,a0=0,D0=88,gy=0,X=0;
 const v=new THREE.Vector3(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),look=new THREE.Vector3(),R1=(a,b)=>a+Math.random()*(b-a);
 // falling, and only seconds left before the ground: the same moment for every speed. A small hop does not count
 const doomed=o=>o.E&&!o.done&&o.top>60&&(o.vy<-5&&o.h<-o.vy*6+20||o.h<=2&&o.vy<=0);
 // height of the pivot at the foot of the rocket when its lowest part touches: nose first, that is the length of the rocket
 const touch=o=>Math.max(0,-(rocket.userData.a.visible?52:18)*Math.cos(o.th)-4-(rocket.userData.a.visible?0:35.6*Math.cos(o.th)));
 function start(o){reset();on=1;t=hit=heard=emit=0;o.doom=1;o.warp=1;a0=.55+.5*Math.sin((U.uT.value-o.u0)*.024);D0=rocket.userData.a.visible?88:52;
  const r=rocket.userData,g=new THREE.Group(),c=r.c.clone(),w=r.t.clone();c.position.y=w.position.y=-12.4;g.add(c,w);const f=makeFlame(.34,9);f.position.y=4.6;g.add(f);
  v.set(0,48,0).applyQuaternion(Space.ship.quaternion);X=(o.x||0)*o.R;esc={g,f,w,x:X+v.x,y:o.h+v.y,z:0,vx:o.vx,vy:o.vy,vz:0,dir:v.clone().normalize(),t:0,burn:1,ch:null};g.position.copy(v);g.quaternion.copy(Space.ship.quaternion);Space.fg.add(g);r.c.visible=r.t.visible=false}
 // the motor of the tower pushes with about 12 g until the crew climbs away. Then the tower drops off and the parachutes open
 function crew(d){const e=esc;if(!e)return;e.t+=d;
  if(e.burn){v.set(-.35,1,-.25).normalize();e.dir.lerp(v,1-Math.exp(-d*2.2)).normalize();const a=118*d;e.vx+=e.dir.x*a;e.vy+=e.dir.y*a;e.vz+=e.dir.z*a;if(e.t>1.8&&e.vy>70||e.t>9)e.burn=0}
  else{const k=Math.exp(-d*(e.ch?1.2:.35));e.vx*=k;e.vz*=k;e.vy-=9.8*d;if(!e.ch&&e.vy<12){e.w.visible=false;e.ch=makeChute(7,3,1);e.ch.scale.setScalar(.05);e.ch.position.y=2;e.g.add(e.ch)}
   if(e.ch){e.vy+=(-8-e.vy)*(1-Math.exp(-d*2));e.ch.scale.setScalar(Math.min(1,e.ch.scale.x+d*.6));e.dir.lerp(v.set(Math.sin(t*.8)*.05,1,0),1-Math.exp(-d*2)).normalize()}}
  e.x+=e.vx*d;e.y+=e.vy*d;e.z+=e.vz*d;
  // when all is quiet, the crew comes down where you can see them
  if(hit&&t-hit>3&&!e.seen){e.seen=1;if(!e.ch){e.w.visible=false;e.burn=0;e.ch=makeChute(7,3,1);e.ch.position.y=2;e.g.add(e.ch)}e.ch.scale.setScalar(1);const s=innerHeight>innerWidth?.5:1;e.x=X-95*s;e.y=gy+175;e.z=30;e.vx=3;e.vz=0;e.vy=-8}
  if(e.y<-2){e.y=-2;e.vx=e.vy=0}
  e.f.material.uniforms.uP.value+=((e.burn?1:0)-e.f.material.uniforms.uP.value)*.3;e.f.visible=e.f.material.uniforms.uP.value>.02;e.f.material.uniforms.uW.value=.2}
 function boom(o){hit=t;gy=o.h;wet=X>SEA;
  // more fuel left, bigger fire (real fireballs grow with the cube root of the fuel)
  const fuel=o.prop+(o.stage?0:.183);big=clamp(74*Math.cbrt(fuel/.9),26,74);
  rocket.visible=false;$('hud').classList.remove('on');const S=Space.smoke.userData,g=-gy-4;S.clear();
  const n=[34,58,90][Q.tier];for(let i=0;i<n;i++){const a=R1(0,TAU),e=Math.pow(Math.random(),.6),p=big*e;S.put(Math.cos(a)*p*.25,g+R1(2,big*.3),Math.sin(a)*p*.25,Math.cos(a)*p*1.5,R1(.3,1.9)*big*(1.15-e*.7),Math.sin(a)*p*1.5,big*.10,big*R1(.13,.24),R1(5,9.5),.95,wet&&i%4===0?.9:R1(.05,.2),1.7,R1(3,9))}
  // the blast wave throws up dust, or water
  for(let i=0;i<n/2.4;i++){const a=i/(n/2.4)*TAU,s=R1(1.5,2.4)*big;S.put(Math.cos(a)*6,g+2,Math.sin(a)*6,Math.cos(a)*s,R1(2,8),Math.sin(a)*s,4,R1(7,12),R1(2.5,4.5),.6,wet?1.1:.75,1.5,1)}
  if(wet)for(let i=0;i<n/4;i++){const a=R1(0,TAU);S.put(0,g+2,0,Math.cos(a)*R1(4,22),R1(50,95),Math.sin(a)*R1(4,22),3,9,R1(3,5),.8,1.15,.5,-22)}
  const M=[SM.white,SM.steel,SM.dark,SM.gray,SM.orange];for(let i=0;i<[14,20,28][Q.tier];i++){const k=i%3,G1=k?new THREE.CylinderGeometry(2.1,2.1,R1(1.5,6),10,1,true,0,R1(.5,1.7)):new THREE.BoxGeometry(R1(.4,1.6),R1(.3,3),R1(.2,.6)),m=new THREE.Mesh(G1,M[i%5]);if(k){m.material=M[i%5].clone();m.material.side=THREE.DoubleSide}
   const a=R1(0,TAU),s=R1(12,62);m.castShadow=true;m.position.set(R1(-4,4),g+R1(3,14),R1(-4,4));m.rotation.set(R1(0,6),R1(0,6),R1(0,6));Space.fg.add(m);junk.push({m,k,vx:Math.cos(a)*s,vy:R1(18,68),vz:Math.sin(a)*s,rx:R1(-5,5),rz:R1(-5,5),e:0,hot:i%2})}}
 function scraps(d){const g=-gy-4,S=Space.smoke.userData;for(const p of junk){if(p.rest)continue;p.vy-=9.8*d;p.m.position.x+=p.vx*d;p.m.position.y+=p.vy*d;p.m.position.z+=p.vz*d;p.m.rotation.x+=p.rx*d;p.m.rotation.z+=p.rz*d;p.e+=d;
   if(p.hot&&p.e>.13&&t-hit<4){p.e=0;S.put(p.m.position.x,p.m.position.y,p.m.position.z,0,1,0,1.2,2.4,1.6,.7,.3,1,2)}
   if(p.m.position.y<g+.4&&p.vy<0){if(wet){p.rest=1;p.m.visible=false;S.put(p.m.position.x,g+1,p.m.position.z,0,9,0,1.5,4,1.4,.8,1.15,1,-8)}else if(p.vy<-7){p.m.position.y=g+.4;p.vy*=-.25;p.vx*=.45;p.vz*=.45;p.rx*=.5;p.rz*=.5}else{p.m.position.y=g+.35;p.rest=1}}}}
 // returns 1 when it is time for the card
 function step(o,d){t+=d;X=(o.x||0)*o.R;
  if(!hit){const to=o.vx<0?-1:1;o.th+=(to*Math.atan2(Math.abs(o.vx),o.vy)-o.th)*(1-Math.exp(-d*.2)); // the wind turns the nose toward the way it falls
   speed=Math.max(1,Math.hypot(o.vx,o.vy));Climb.step(o,d,0,0,false);o.staged=0;X=(o.x||0)*o.R;crew(d);Snd.air(clamp(-o.vy/900,0,.3),500-Math.min(300,-o.vy*.4));if(o.h<=touch(o)){o.h=Math.max(0,touch(o));boom(o);Snd.air(0)}}
  else{const T=t-hit;crew(d);scraps(d);
   // sound needs time: 340 meters each second, so you see it first
   if(!heard&&T>dist0()/340){heard=1;Snd.boom();shk=1}
   emit+=d;const S=Space.smoke.userData,g=-gy-4,e=[.22,.13,.085][Q.tier];if(T>1.2&&emit>e){emit=0;const a=R1(0,TAU),p=R1(0,big*.16);S.put(Math.cos(a)*p,g+2,Math.sin(a)*p,R1(2,5),R1(9,17),R1(-1,1),R1(3,6),R1(3.5,6),R1(6,9),.85,wet?.6:.09,.35,1.5)}
   if(T>5.5&&!o.told){o.told=1;return 1}}
  if(hit)Space.smoke.userData.step(d,-4-gy);
  const s=esc;if(s){s.g.position.set(s.x-X,s.y-o.h,s.z);q.setFromUnitVectors(up,s.dir);s.g.quaternion.copy(q)}return 0}
 const far=()=>330*(innerHeight>innerWidth?1.25:1)*lerp(.62,1,big/74),dist0=()=>far()*1.12;
 // the camera draws back while the rocket falls, and then stands still
 function view(o,por){const k=hit?1:smooth(0,1,1-(o.h-touch(o))/Math.max(60,(o.h-touch(o))-o.vy*Math.max(0,1.4))*1)*smooth(0,2.5,t),D=lerp(D0*(por?1.35:1),far(),hit?1:smooth(0,5,t)*.75),g=-(hit?gy:o.h)-4;view.D=view.D&&t>.1?lerp(view.D,D,.06):D0*(por?1.35:1);const C=view.D,c=hit?0:24;
  look.lerp(hit?v.set(0,g+big*.75,0):v.set(Math.sin(o.th)*c,Math.cos(o.th)*c,0),t<.1?1:.09);cam.position.set(Math.sin(a0)*C*.55,Math.max(look.y+C*.02,g+9),Math.cos(a0)*C);if(hit)cam.position.y=g+16;cam.lookAt(look);return por?62:50}
 // light of the fire on the smoke, for 31_space.js: x, y, z, strength
 const glow=u=>{const T=t-hit;u.set(0,-gy-4+big*.18+Math.min(big*.8,T*13),0,T<4?4.2*Math.exp(-T*.5)+.5:.5);if(T>2.6){u.y=-gy+3;u.w=1.5+Math.sin(T*19)*.25+Math.sin(T*31)*.2}return u};
 function reset(){if(esc){Space.fg.remove(esc.g);esc=null}for(const p of junk){Space.fg.remove(p.m);p.m.geometry.dispose();if(p.k)p.m.material.dispose()}junk=[];on=hit=0;if(rocket){rocket.visible=true;const r=rocket.userData;r.c.visible=r.t.visible=true}}
 const SEA=520;
 return{start,step,view,glow,reset,doomed,get on(){return on},get hit(){return hit},get T(){return t-hit},get wet(){return wet},get speed(){return speed},get big(){return big}}})();

// ===== Crashes on the ground: the lander, the rover and the drone =====
const Wreck=(()=>{
 let t=0,hit=0,kind='',b=null,junk=[],puff=null,esc=null,parts=null,end=null,told=0,speed=0,emit=0,heat=0;const at={x:0,y:0,z:0},v=new THREE.Vector3(),look=new THREE.Vector3(),R1=(a,c)=>a+Math.random()*(c-a),MM={};
 const air=()=>G.w&&G.w.rho>0,gnd=(x,z)=>Math.max(Land.h(x,z),Land.lake),mat=c=>MM[c]||(MM[c]=onLand(new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.45,side:THREE.DoubleSide})));
 // the lander comes apart in two halves, like the ones that landed on the Moon: only the triangles above or below the cut
 function halves(){if(parts)return parts;const top=2.45,g=makeLander(),cut=(m,hi)=>{const o=m.geometry,P=o.attributes.position,I=o.index,n=I?I.count:P.count,L=[],i=k=>I?I.getX(k):k;for(let k=0;k<n;k+=3){const y=(P.getY(i(k))+P.getY(i(k+1))+P.getY(i(k+2)))/3;if((y>top)===hi)L.push(i(k),i(k+1),i(k+2))}const q=new THREE.BufferGeometry();for(const a in o.attributes)q.setAttribute(a,o.attributes[a]);q.setIndex(L);const e=new THREE.Mesh(q,m.material);e.castShadow=e.receiveShadow=true;return e};
  const lo=new THREE.Group(),hi=new THREE.Group();g.traverse(m=>{if(m.isMesh){lo.add(cut(m,false));hi.add(cut(m,true))}});const f=makeFlame(.34,5);f.position.y=top;hi.add(f);return parts={lo,hi,f}}
 // pieces fly on simple curves. Air slows them, and without air nothing does
 function scrap(x,y,z,V,n,size,cols=['#d9d7d0','#8d9094','#33373a','#c8420f','#b98a3a']){for(let i=0;i<n;i++){const k=i%3,G1=k===0?new THREE.CylinderGeometry(size*.9,size*.9,size*R1(.8,2),9,1,true,0,R1(.6,1.9)):new THREE.BoxGeometry(size*R1(.2,1.1),size*R1(.1,.7),size*R1(.1,.4)),m=new THREE.Mesh(G1,mat(cols[i%cols.length])),a=R1(0,TAU),s=R1(.15,.75)*V;
   m.castShadow=true;m.position.set(x+R1(-1,1)*size,y+R1(.2,1.4)*size,z+R1(-1,1)*size);m.rotation.set(R1(0,6),R1(0,6),R1(0,6));scene.add(m);junk.push({m,vx:Math.cos(a)*s,vy:R1(.25,.9)*V,vz:Math.sin(a)*s,rx:R1(-7,7),rz:R1(-7,7),r:size*.18,rest:0})}while(junk.length>70){const j=junk.shift();scene.remove(j.m);j.m.geometry.dispose()}}
 function dust(x,z,V,n){const y=gnd(x,z);for(let i=0;i<n;i++){const a=R1(0,TAU),s=R1(.3,1.1)*V;Dust.put(x+Math.cos(a)*.6,y+.2,z+Math.sin(a)*.6,Math.cos(a)*s,R1(.3,1)*V*.8,Math.sin(a)*s,R1(.3,.8),.4)}}
 function world(d){const g=G.w?G.w.g:1.6,k=air()?Math.exp(-d*Math.min(1.5,.12*G.w.rho+.05)):1;for(const p of junk){if(p.rest)continue;p.vx*=k;p.vz*=k;p.vy=p.vy*k-g*d;const m=p.m;m.position.x+=p.vx*d;m.position.y+=p.vy*d;m.position.z+=p.vz*d;m.rotation.x+=p.rx*d;m.rotation.z+=p.rz*d;const y=Land.h(m.position.x,m.position.z)+p.r;
   if(m.position.y<y&&p.vy<0){m.position.y=y;if(m.position.y<Land.lake){p.rest=1;m.visible=false}else if(p.vy<-1.2){p.vy*=-.3;p.vx*=.55;p.vz*=.55;p.rx*=.5;p.rz*=.5}else p.rest=1}}
  if(puff&&heat>=0){heat+=d;const u=puff.userData;u.u.uSunV.value.copy(U.uSun.value).transformDirection(cam.matrixWorldInverse);u.u.uUpV.value.set(0,1,0).transformDirection(cam.matrixWorldInverse);u.u.uSunC.value.copy(sun.color).multiplyScalar(air()?.9:1.1);u.u.uFire.value.set(at.x,at.y+1.5+heat*2,at.z,air()?3.4*Math.exp(-heat*.9)+.3:5*Math.exp(-heat*3));u.u.uGr.value=at.y-.4;u.step(d,at.y-.4);if(heat>14){scene.remove(puff);heat=-1}}}
 // the last fuel and its oxidizer burn, also without air. Without air the hot gas is gone in a moment, and no smoke stays
 function fire(x,y,z,big){if(!puff)puff=makeSmoke([46,80,120][Q.tier]);const S=puff.userData;S.clear();scene.add(puff);heat=0;Object.assign(at,{x,y,z});const A=air(),n=[26,44,64][Q.tier]*(A?1:.6);for(let i=0;i<n;i++){const a=R1(0,TAU),e=R1(.15,1),s=big*e*(A?3.2:11);S.put(x+Math.cos(a)*.6,y+R1(.3,2),z+Math.sin(a)*.6,Math.cos(a)*s,R1(.1,1)*big*(A?3:9),Math.sin(a)*s,big*.16,big*(A?.42:2.2),A?R1(2.5,6):R1(.25,.6),A?.9:.09,A?R1(.08,.24):.9,A?1.9:.2,A?2:0)}}
 function lander(o,done){start('lander',done);b={...o};const p=halves();speed=Math.hypot(o.vx,o.vy,o.vz);p.lo.position.set(b.x,b.y,b.z);p.lo.rotation.set(o.tz||0,0,-(o.tx||0));p.lo.visible=p.hi.visible=true;scene.add(p.lo,p.hi);{const h=Math.max(3,b.y-gnd(b.x,b.z)),net=clamp(b.vy*b.vy/(1.2*h),12,90);esc={x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,t:0,net}};p.f.material.uniforms.uW.value=air()?0:.8;at.x=b.x;at.z=b.z;at.y=gnd(b.x,b.z);Snd.no()}
 function start(k,done){kind=k;end=done;t=hit=told=emit=0;G.mode='wreck';show(null);$('hud').classList.remove('on');$('bAct').hidden=true;look.set(NaN,0,0);if(rec)recOff()}
 function rover(done){start('rover',done);const p=Rover.p;hit=.001;Object.assign(at,{x:p.x,y:gnd(p.x,p.z),z:p.z});speed=0;const W1=Rover.m.userData.wheels;for(const i of[0,3])W1[i].st.scale.setScalar(.001);const M=Rover.m;M.rotateZ(.30);M.rotateX(.10);M.position.y-=.30;Rover.v.set(0,0,0);scrap(p.x,p.y-.4,p.z,Math.max(3,2.2*Math.sqrt(G.w.g)+1),16,.45,['#33373a','#8d9094','#d9d7d0','#33373a']);dust(p.x,p.z,5,70);shk=.9;Snd.thud();Snd.motor(0,0)}
 function step(d){t+=d;const w=G.w;if(kind==='lander'){const p=halves();
   if(!hit){const vt=Lander.term(w,false),k=Math.min(1,w.g*d/Math.max(1,vt));b.vy-=w.g*d;if(vt<1e4)b.vy+=(-vt-b.vy)*(b.vy<-vt?k*3:0);b.x+=b.vx*d;b.y+=b.vy*d;b.z+=b.vz*d;p.lo.position.set(b.x,b.y,b.z);p.lo.rotation.x+=(b.vz>0?.25:-.25)*d;p.lo.rotation.z-=.35*d;const y=gnd(b.x,b.z);
    if(b.y<=y+.3){hit=t;speed=Math.hypot(b.vx,b.vy,b.vz);p.lo.visible=false;Object.assign(at,{x:b.x,y,z:b.z});const wet=y>Land.h(b.x,b.z)+.05,e=clamp(speed*.5,5,24);if(!wet)Scar.hit(b.x,b.z,clamp(1.2+speed*.05,1.5,4));fire(b.x,y+.3,b.z,clamp(5+speed*.12,6,13));scrap(b.x,y+.6,b.z,e*Math.sqrt(Math.min(1,.45+w.g/12)),[26,38,54][Q.tier],1.0);dust(b.x,b.z,e,160);shk=1;w.rho?Snd.boom():Snd.thud()}}
   const e=esc;if(e){e.t+=d;e.vy+=(e.vy<6?e.net:9)*d;e.vx=e.vx*(1-d*.6)-1.2*d;e.vz=e.vz*(1-d*.6)-2.5*d;e.x+=e.vx*d;e.y+=e.vy*d;e.z+=e.vz*d;const g=gnd(e.x,e.z);if(e.y<g-2){e.y=g-2;e.vy=Math.max(0,e.vy)}p.hi.position.set(e.x,e.y,e.z);p.hi.rotation.set(0,0,Math.sin(t*2)*.04);p.f.visible=true;p.f.material.uniforms.uP.value=Math.min(1,e.t*6);if(e.t>12){p.hi.visible=false;esc=null}}}
  if(hit&&t-hit>(kind==='rover'?2.6:4.4)&&!told){told=1;end&&end(speed)}}
 function view(d,por){const R0=kind==='rover',D=(R0?10:hit?33:30)*(por?1.3:1),yy=hit||R0?at.y+(R0?.6:3.5+Math.min(4,(t-hit)*1.2)):lerp(b.y+1.5,at.y+3,.35);v.set(at.x,yy,at.z);if(look.x!==look.x)look.copy(v);look.lerp(v,1-Math.exp(-d*7));cam.position.set(at.x+D*.5,Math.max(at.y+D*.16,Land.h(at.x+D*.5,at.z+D)+2.2),at.z+D);cam.lookAt(look);return por?64:54}
 function reset(){for(const p of junk){scene.remove(p.m);p.m.geometry.dispose()}junk=[];esc=null;hit=0;if(parts)scene.remove(parts.lo,parts.hi);if(puff){scene.remove(puff);heat=-1}}
 // an empty battery: nothing breaks, the rover just stands there
 const stand=()=>{start('rover',null);hit=.001;told=1;const p=Rover.p;Object.assign(at,{x:p.x,y:gnd(p.x,p.z),z:p.z})};
 return{lander,rover,stand,scrap,dust,world,step,view,reset,at,get hit(){return hit}}})();
