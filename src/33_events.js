// ===== Things that happen while you drive =====
// Loose stones to grab on the way, and every half minute something bigger. What can happen depends on the world (sources: docs/SCIENCE.md)
const Events=(()=>{let grp=null,ev=null,rolls=[],hot=0,hotF=null,next=14,str=null,strT=4,sum=0,said={};const v=new THREE.Vector3(),n=new THREE.Vector3();
 const CAN={moon:['meteor','quake','echo'],mars:['devil','quake','echo'],titan:['rain','echo'],europa:['quake','echo','meteor'],venus:['echo','quake'],prox:['meteor','echo','quake'],trap:['quake','echo'],lhs:['meteor','echo']};
 const ECHO={moon:'An old lava flow under the dust.',mars:'Layers that water or wind once laid down.',titan:'Ice as hard as rock under the sand.',europa:'Clearer ice in an old crack.',venus:'An older lava flow under this one.'};
 const WHY={meteor:'meteor',quake:'quake',echo:'radar',rain:'rain',devil:'devil'};
 const G0=()=>{if(!grp){grp=new THREE.Group();scene.add(grp)}return grp};
 const drop=o=>{if(o&&o.parent)o.parent.remove(o)};
 const dry=(x,z)=>Land.h(x,z)>Land.lake+1.2,D=(x,z)=>Math.hypot(x-Rover.p.x,z-Rover.p.z);
 // inside a giant rock, a dome or the old robot nothing can be reached
 const built=(x,z,r)=>(G.marks||[]).some(m=>m.solid&&Math.hypot(m.x-x,m.z-z)<m.solid+(m.wide||0)+r);
 const aim=T=>Math.atan2(T.x-Rover.p.x,-(T.z-Rover.p.z));
 const ahead=(a,d,side=0)=>[Rover.p.x+Math.sin(a)*d+Math.cos(a)*side,Rover.p.z-Math.cos(a)*d+Math.sin(a)*side];

 // ----- loose stones: a curved row on the way to the target -----
 const stoneC=i=>new THREE.Color((STONE[G.w.id]||STONE.moon)[i%3]);
 function lay(V){const a=aim(V),L=D(V.x,V.z);if(L<62)return;const S=[],k=Math.random()<.5?-1:1,m=Math.min(6,Math.floor((L-34)/7));
  for(let i=0;i<m;i++){const[x,z]=ahead(a,28+i*7.5,Math.sin((i+.6)*1.05)*k*4.6);if(!dry(x,z)||Rocks.solid.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+1.6)||Land.hit(x,z)||built(x,z,2))continue;
   const s=.24+hash2(x|0,z|0)*.12,b=makeBoulder(s,i%5,stoneC(i).multiplyScalar(1.25)),f=Flags.make(x+s+.12,z+.1,.5+hash2(i,x|0)*.5);b.rotation.set(hash2(i,1)*6,hash2(i,2)*6,hash2(i,3)*6);b.position.set(x,Land.h(x,z)+s*.52,z);G0().add(b,f);S.push({x,z,g:b,f})}
  if(S.length>2)str={S,got:0,n:S.length,t:0};else for(const s of S){drop(s.g);drop(s.f)}
  if(str&&!said.str){said.str=1;say('Flags mark loose stones ahead. Steer over them. Grab many in a row and your points multiply.')}}
 // the arm lifts a stone in a short arc onto the rack
 const lift=[];
 function lifts(d){for(let i=lift.length-1;i>=0;i--){const l=lift[i],k=l.t=Math.min(1,l.t+d/.55),e=k*k*(3-2*k),y=Rover.yaw(),p=Rover.p;l.g.position.set(lerp(l.x,p.x-Math.sin(y)*1.1,e),lerp(l.y,p.y+.75,e)+Math.sin(Math.PI*e)*.55,lerp(l.z,p.z+Math.cos(y)*1.1,e));l.g.rotation.x+=d*2;if(k===1){drop(l.g);lift.splice(i,1)}}}
 function stones(d,V){lifts(d);if(!str){if((strT-=d)<0&&!ev&&!(G.storm&&G.storm.s===1)){strT=7+Math.random()*6;lay(V)}return}str.t+=d;let left=0;
  for(const s of str.S){if(!s.g)continue;const q=D(s.x,s.z);if(q<2.7){lift.push({g:s.g,x:s.x,y:s.g.position.y,z:s.z,t:0});drop(s.f);s.g=null;str.got++;Snd.tone(620+str.got*90,.12,.1,'triangle');Streak.hit();Streak.pay(4);if(str.got===str.n){Streak.pay(15,'All the stones');Snd.ok()}}
   else{const f=Rover.yaw(),beh=(s.x-Rover.p.x)*Math.sin(f)-(s.z-Rover.p.z)*Math.cos(f)<-11;if(beh||q>110){if(beh&&q<45)str.miss=1;drop(s.g);drop(s.f);s.g=null}else left++}}if(!left){if(str.miss)Streak.miss();str=null}}

 // ----- the bigger things -----
 const quakeWord=()=>G.w.id==='venus'||G.w.star?'The ground shakes':G.w.id==='europa'?'The ice cracks and shakes':G.w.id==='mars'?'A marsquake':'A moonquake';
 // a small pointer of one fixed size on the screen, above each rock that comes loose
 const PT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d');q.beginPath();q.moveTo(8,14);q.lineTo(56,14);q.lineTo(32,54);q.closePath();q.lineJoin='round';q.lineWidth=9;q.strokeStyle='#190700';q.stroke();q.lineWidth=3;q.strokeStyle=q.fillStyle='#ff6a2a';q.stroke();q.fill();const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;return new THREE.SpriteMaterial({map,color:'#ff7a50',depthTest:false,depthWrite:false,transparent:true,sizeAttenuation:false,toneMapped:false})})();
 const unpoint=e=>{for(const r of e.R)if(r.pt){drop(r.pt);r.pt=null}};
 const START={
  // In 2013 a stone of about 40 kg made a crater 18 m wide on the Moon. This one is about half as wide
  meteor(e){let x,z,R,ok=0;for(let i=0;i<8&&!ok;i++){[x,z]=ahead(aim(e.V),62+Math.random()*24,(Math.random()-.5)*28);R=4.2+Math.random()*1.1;ok=dry(x,z)&&D(x,z)>=52&&Scar.free(x,z,R)&&Land.blocks(x,z)<.6}if(!ok)return 0;
   Object.assign(e,{x,z,R,left:48,name:'Fresh crater',bang:D(x,z)/230});Scar.hit(x,z,R);e.pole=guideLight('#ffe08a');e.pole.position.set(x,Land.h(x,z),z);G0().add(e.pole);
   say(`A space rock just hit${G.w.rho?'':'. You felt it, but without air there is no bang'}. Get to the fresh crater.`,'now');return 1},
  // The rocks that roll are the ones that already lie there. The first light rattle works them loose; the strong waves set them going, downhill if they can
  quake(e){const a=aim(e.V),s0=Math.sin(a),c0=Math.cos(a),C=[],m4=new THREE.Matrix4(),p=Rover.p;
   for(const lo of[.42,.32,.24]){C.length=0;Rocks.D.forEach((L,t)=>{for(const o of L){const x=o.x,z=o.z,s=o.s;if(s<lo||s>1.15)continue;const dx=x-p.x,dz=z-p.z,al=dx*s0-dz*c0,sd=dx*c0+dz*s0,q=Math.abs(sd);
     if(al<20||al>130||q<7||q>45||!dry(x,z))continue;const down=(Land.h(x,z)-Land.h(x-c0*Math.sign(sd)*8,z-s0*Math.sign(sd)*8))/8;C.push({o,t,x,z,s,al,sd,f:Math.abs(al-62)/40+Math.abs(q-16)/18-down*4-s*2.5})}});if(C.length>3)break}
   if(!C.length)return 0;C.sort((a,b)=>a.f-b.f);while(rolls.length>9)drop(rolls.shift().m);G.marks=G.marks.filter(m=>!m.rolled||rolls.some(r=>r.mk===m));
   Object.assign(e,{left:13,R:[],hit:0,name:quakeWord()});for(const c of C.slice(0,8)){m4.fromArray(c.o.m);const k=new THREE.Color(...c.o.c);const m=new THREE.Mesh(Rocks.I[c.t%3].geometry,RockFX.make({color:k,roughness:Rocks.mat.roughness}));
     lightUp(m.material);m4.decompose(m.position,m.quaternion,m.scale);m.castShadow=m.receiveShadow=true;G0().add(m);Land.taken.push([m.position.x,m.position.z]);const r=Tumble.make(m);r.sd=c.sd;r.pt=new THREE.Sprite(PT);r.pt.scale.setScalar(.045);r.pt.renderOrder=9;G0().add(r.pt);e.R.push(r);rolls.push(r)}
   Rocks.move(cam.position.x,cam.position.z,true);Snd.thud();say(`${quakeWord()}. ${G.w.id==='europa'?'Ice blocks':'Rocks'} are coming loose. Dodge them.`,'warn');return 1},
  echo(e){const[x,z]=ahead(aim(e.V),58+Math.random()*30,(Math.random()<.5?-1:1)*(22+Math.random()*26));if(!dry(x,z)||built(x,z,5))return 0;Object.assign(e,{x,z,left:52,hid:1,name:'Radar echo',bp:0});say('The radar hears something under the ground. Follow the signal.','now');return 1},
  rain(e){e.left=34;e.f=0;e.name='Methane rain';e.m=1;G.slick=.8;say('It rains liquid methane. The big drops fall as slowly as snow. Drive on to fill the rain gauge.','now');return 1},
  devil(e){const m=(G.marks||[]).find(m=>m.k==='devil');if(!m)return 0;const[x,z]=ahead(aim(e.V),Math.min(D(e.V.x,e.V.z)-20,70+Math.abs(Rover.sp)*4),(Math.random()<.5?-1:1)*20);if(!dry(x,z)||D(x,z)<40)return 0;Object.assign(e,{m,left:46,name:'Dust devil',gx:0});m.cx=[x,z];m.r0=7;m.mesh.userData.go.value=.02;say('A dust devil is coming. Drive through it: the wind can blow the dust off your panels.','now');return 1}};
 const win=(p,t)=>{Streak.hit(2);Streak.pay(p,t);Snd.win();ev&&(ev.over=1)};
 const STEP={
  meteor(e,d){if(e.bang>0&&(e.bang-=d)<=0){Snd.thud();shk=Math.max(shk,.7)}if(D(e.x,e.z)<e.R+2.2)win(70,'Fresh rock from below');else if(e.left<=0)say('The crater is too far now. There will be others.')},
  // first a light rattle, then the strong waves. Dry, broken ground on the Moon goes on ringing for a long time
  quake(e,d){e.way=(e.way||0)+Math.abs(Rover.sp)*d;const p=Rover.p,t=e.t,long=G.w.id==='moon'||G.w.id==='europa',s=(.35*smooth(0,.3,t)+.65*smooth(1.2,2,t))*(long?1-.45*clamp(t/13):Math.exp(-Math.max(0,t-3)*.28));Shake.a=.011*s;if(!calm)shk=Math.max(shk,.62*s);
    if(s>.3&&Math.random()<d*26){const a=Math.random()*TAU,q=3+Math.random()*12,x=p.x+Math.cos(a)*q,z=p.z+Math.sin(a)*q;Dust.put(x,Land.h(x,z)+.04,z,(Math.random()-.5)*.6,.35+Math.random()*.6,(Math.random()-.5)*.6,.16,.22)}
    // each one lets go so that it crosses the way a little ahead of the rover, never right in front of it. Heavy worlds stop a rock sooner, so it needs more speed
    const a=aim(e.V),s0=Math.sin(a),c0=Math.cos(a),sp=Math.max(3,Math.abs(Rover.sp)),rr=soilOf().rr*G.w.g;
    for(const r of e.R)if(r.hold){Tumble.rattle(r,d,s);const dx=r.p.x-p.x,dz=r.p.z-p.z,al=dx*s0-dz*c0,sd=dx*c0+dz*s0,q=Math.abs(sd),V=Math.min(8.5,Math.sqrt(6+2.4*rr*(q+6)));if(t>1.4&&al>15&&al-13<sp*(q/(V*.8)+.9))Tumble.free(r,-c0*Math.sign(sd)*V,-s0*Math.sign(sd)*V,(q+5)/V)}
    for(const r of e.R)if(r.pt){const al=(r.p.x-p.x)*s0-(r.p.z-p.z)*c0;r.pt.position.set(r.p.x,r.p.y+r.s+.35+Math.hypot(r.p.x-cam.position.x,r.p.z-cam.position.z)*.02,r.p.z);if(al<-2&&!r.hit&&!r.hold&&D(r.p.x,r.p.z)<20){Streak.hit();Streak.pay(6,'Dodged')}if(al<-2||r.hit||!r.hold&&r.rest>.3){drop(r.pt);r.pt=null}}
    for(const r of e.R){const s=r.s;if(!r.hold&&!r.hit&&r.sp>.6&&Math.hypot(r.p.x-p.x,r.p.z-p.z)<s+1.5&&Math.abs(r.p.y-p.y)<s+1.2){r.hit=1;e.hit++;Rover.hp=Math.max(.25,Rover.hp-.07);Rover.v.x+=r.v.x*.35;Rover.v.z+=r.v.z*.35;Rover.v.y+=.6;r.v.x*=-.4;r.v.z*=-.4;Snd.thud();shk=.6;Streak.end();pop('Bumped by a rolling rock')}}
    if(e.left<=0)e.hit||e.way<30?say('The ground is quiet again.'):win(60,'You dodged them all')},
  echo(e,d){const q=D(e.x,e.z);e.sig=clamp(1.08-q/105);e.bp-=d;if(e.bp<0){e.bp=lerp(1.3,.16,e.sig);Snd.tone(500+e.sig*900,.05,.06)}if(q<6){G0().add(Flags.make(e.x,e.z));win(80,'Found it');say(`The radar found it. ${ECHO[G.w.id]||'Layers of rock under the ground.'}`)}else if(e.left<=0)say('The signal is gone. You will hear another one.')},
  rain(e,d){if(Math.abs(Rover.sp)>1.5)e.f+=d/16;if(e.f>=1)win(60,'The rain gauge is full');else if(e.left<=0)say('The rain is over.')},
  devil(e,d){const m=e.m,s=m.mesh.userData.go;if(s.value<1)s.value=Math.min(1,s.value+d*.4);if(D(m.x,m.z)<16){Rover.v.x+=(Math.random()-.5)*d*3;Rover.v.z+=(Math.random()-.5)*d*3}const q=D(m.x,m.z),a=aim(e.V);e.x=m.x;e.z=m.z;const[gx,gz]=ahead(a,Math.min(60,q*.8));m.cx[0]+=clamp(gx-m.cx[0],-5*d,5*d);m.cx[1]+=clamp(gz-m.cx[1],-5*d,5*d);if(q<9){G.power+=40;win(50,'Clean panels');say('The dust is off the panels. You get 40 more seconds. Wind probably cleaned the rover Spirit like this in 2005.')}else if(e.left<=0)say('The dust devil has faded away.')}};
 function stop(){if(ev){if(ev.k==='quake')unpoint(ev);if(ev.k==='rain')G.slick=1;if(ev.k==='devil'){ev.m.r0=70;ev.m.cx=[ev.m.x-Math.sin(ev.m.a)*70,ev.m.z-Math.cos(ev.m.a*1.3)*70];ev.m.mesh.userData.go.value=1}drop(ev.pole);Shake.a=0;ev=null}next=24+Math.random()*16}
 function clear(){if(ev)stop();Scar.clear();Trails.clear();Rain.clear();rolls=[];lift.length=0;U.uDv.value.w=0;Shake.a=0;hot=3;str=null;strT=4;next=14;sum=0;G.slick=1;if(grp)while(grp.children.length)grp.remove(grp.children[0])}
 // things that go on after the event is over, or without one: soil that still falls, stones that still roll, ground that dries
 function world(d){if(hot>0){hot--;const air=G.w.rho>0;if(!air)Scar.warm(hot);if(hot===2){hotF=Flags.make(0,0);hotF.position.y-=60;G0().add(hotF)}if(!hot)drop(hotF)}
  Scar.step(d);Rain.step(d,ev&&ev.k==='rain',G.w.id==='titan'?hot:0);Flags.step();for(const r of rolls){Tumble.step(r,d);if(!r.still&&(r.rest>.6||r.hold&&(!ev||ev.k!=='quake'))){r.still=1;if(r.s>.5&&G.marks)G.marks.push(r.mk={k:'boulder',x:r.p.x,z:r.p.z,y:r.p.y,r:r.s,solid:r.s*.85,rolled:1})}}
  let b=null;for(const m of G.marks||[])if(m.k==='devil')b=m;if(b)U.uDv.value.set(b.x,b.z,5.5,b.mesh.userData.go.value);else U.uDv.value.w=0}
 function begin(k,V){ev={k,V,t:0};if(!START[k](ev)){ev=null;next=4;return 0}Learn.note(WHY[k]);return 1}
 // called for every moment of driving. V is where the way to the target goes next
 function step(d,V,T){stones(d,V);const busy=G.storm&&G.storm.s===1;if(ev){ev.left-=d;ev.t+=d;ev.V=V;STEP[ev.k](ev,d);if(ev.over||ev.left<=0)stop()}
  else if(!busy&&G.power>50&&Math.abs(Rover.sp)>1.5&&(next-=d)<0){if(T.home&&D(T.x,T.z)<90||D(T.x,T.z)<34){next=3;return}const L=CAN[G.w.id]||['echo'];begin(L[(G.evN=(G.evN|0)+1,(G.evN+G.site)%L.length)],V)}}
 // words and a bar for the strip at the bottom of the screen
 function tape(){if(!ev)return null;const T=ev.x!==undefined&&!ev.hid?(()=>{let e=aim(ev)-Rover.yaw();e=Math.atan2(Math.sin(e),Math.cos(e));return` ${dist(D(ev.x,ev.z))}${Math.abs(e)<.3?' ahead':Math.abs(e)>2.4?' behind':e>0?' right':' left'}`})():'';if(ev.k==='echo')return[ev.sig>.85?'Very close':ev.sig>.55?'Signal: strong':ev.sig>.3?'Signal: getting warmer':'Signal: weak',ev.sig||0];if(ev.k==='rain')return['Rain gauge',ev.f];if(ev.k==='quake')return[`${ev.name}. Dodge!`,ev.left/13];return[ev.name+T,ev.left/48]}
 return{step,clear,tape,begin,world,CAN,get ev(){return ev},get str(){return str}}})();
