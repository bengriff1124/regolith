// Does the physics of the game agree with pencil and paper? No browser needed.   node tools/physics_test.cjs [-v]
// It loads the real flight and driving code with a simple, flat piece of ground, and compares each result with a formula from a school book.
const fs=require('fs'),path=require('path'),vm=require('vm'),root=path.join(__dirname,'..'),src=n=>fs.readFileSync(path.join(root,'src',n),'utf8');
const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:any(),set:()=>true,apply:()=>any(),construct:()=>any()});
const THREE=require('./three.min.js');
const stubs=`
const $=()=>any(),scene={add(){},remove(){}},U={},Q={tier:0},Rocks={solid:[]},Tracks={put(){}},Dust={put(){}},Career={on:false},Learn={note(){}},K={},mWhite=0;
const node=()=>new THREE.Group();let loaded='';
const makeLander=node,makeChute=node,makeFlame=()=>Object.assign(new THREE.Mesh(),{material:{uniforms:{uP:{value:0},uW:{value:0}}}});
const makeRover=()=>{const g=node();g.userData.wheels=[0,1,2,3].map(i=>({x:i%2?1:-1,z:i<2?-1:1,st:node(),w:node(),arm:node()}));return g};
const Rig={fit(){}}; // the collecting arm is not part of driving
let slopeX=0,slopeZ=0,shape=null;           // the test ground: a plane that can be tilted, or any shape
const Land={h:(x,z)=>shape?shape(x,z):slopeX*x+slopeZ*z,shade:()=>1,lake:-1e4,
 nor(x,z,o,e=1.6){return o.set(this.h(x-e,z)-this.h(x+e,z),2*e,this.h(x,z-e)-this.h(x,z+e)).normalize()}};
`;
const core=src('10_core.js').replace(/const Snd=\(\(\)=>\{[\s\S]*$/,'const Snd={thud(){},beep(){}};');
const code=stubs+core.replace(/^const \$=id=>[^,]*,/m,'const ')+src('12_worlds.js')+src('14_stars.js')+src('30_flight.js')+src('32_rover.js')+
 `\n;({WORLDS,W,G,Climb,Entry,Lander,Rover,PILOTS,soilOf,Land,tilt(x,z){slopeX=x;slopeZ=z;shape=null},ground(f){shape=f}})`;
const g=vm.runInNewContext(code,{THREE,any,console,Math,matchMedia:()=>({matches:false}),addEventListener(){},localStorage:{getItem:()=>null,setItem(){}},navigator:{},window:{},document:{}},{filename:'game.js'});
const{G,W,Climb,Entry,Lander,Rover}=g,verbose=process.argv.includes('-v'),IDS=['moon','mars','titan','europa','venus','prox','trap','lhs'];
let bad=0;const check=(what,got,want,tol)=>{const ok=Math.abs(got-want)<=tol*Math.abs(want)+1e-9;if(!ok)bad++;
 if(!ok||verbose)console.log(`${ok?'ok  ':'FAIL'} ${what}: game ${(+got).toFixed(3)}, formula ${(+want).toFixed(3)} (within ${Math.round(tol*100)}%)`)};
const range=(what,got,a,b)=>{const ok=got>=a&&got<=b;if(!ok)bad++;if(!ok||verbose)console.log(`${ok?'ok  ':'FAIL'} ${what}: ${(+got).toFixed(3)}, expected ${a} to ${b}`)};
const dt=1/60,put=(w,site=0)=>{G.w=W(w);G.site=site;G.pois=[];G.marks=[];G.landerOn=0;G.power=300;G.pilot=0;const P=g.PILOTS[0];Rover.stat={v:P.v,ac:P.ac,grip:P.grip,wr:P.wr,tough:1};Rover.hp=1;Rover.build();Rover.place(0,0,0);Rover.sinks.fill(0)};
const drive=(s,inp,o={},each)=>{for(let t=0;t<s;t+=dt){Rover.step(dt,Object.assign({x:0,go:0,brk:0},inp),Object.assign({easy:0},o));if(each&&each(t+dt))return t+dt}return s};
const table=[];

for(const id of IDS){const w=W(id),row={world:w.n,gravity:w.g};table.push(row);
 // --- the numbers in the table of worlds must agree with each other: g = GM / R²
 check(`${w.n}: gravity from mass and radius`,w.mu*1e9/(w.R*1e3)**2,w.g,.02);

 // --- climb: the speed of a circular orbit, v = sqrt(GM / r)
 const o=Climb.make(w),vo=Math.sqrt(w.mu/(w.R+w.orb))*1e3;let fail=0;const nose=[];while(!o.done&&fail++<1e5){Climb.step(o,dt,1,0,1);nose.push(o.g*57.3)}
 // the flight computer stays calm: no dive below level, and hardly a move in the last seconds
 {const n=Math.round(1/dt);range(`${w.n}: lowest the nose points, degrees from straight up`,Math.max(...nose),80,102);let q=0;for(let i=Math.max(n,nose.length-8*n);i<nose.length;i++)q=Math.max(q,Math.abs(nose[i]-nose[i-n]));range(`${w.n}: fastest turn of the nose in the last 8 s, degrees per second`,q,0,8.1)}
 check(`${w.n}: orbit speed`,o.vx,vo,.03);range(`${w.n}: orbit reached`,o.done,1,1);range(`${w.n}: lowest point of the orbit, share of the height`,Climb.lowest(o)/o.ht,.4,1.2);
 range(`${w.n}: most g in the climb`,o.maxG,.1,4.05);row.orbit=Math.round(o.vx)+' m/s';row.climb=Math.round(o.t/60)+' min';
 // speed gained = rocket equation minus losses to gravity and air
 const S=o.st[0],ideal=S.ve*Math.log(1/(1-o.used));range(`${w.n}: rocket equation, speed out / speed in`,(Math.hypot(o.vx,o.vy)+o.gl+(o.loss||0))/ideal,.7,1.02);

 // --- landing. Terminal speed: v = sqrt(2 m g / (rho C A)), less a little for buoyancy
 g.tilt(0,0);G.w=w;G.site=0;const L=Lander.start(w);
 if(w.rho){L.y=1e5;L.vy=0;L.chute=2;L.fuel=1;for(let t=0;t<900;t+=dt){L.y=1e5;Lander.step(dt,{x:0,y:0,go:0,brk:0},0)}
  check(`${w.n}: terminal speed of the lander, no parachute`,-L.vy,Math.sqrt(2*1500*w.g*(1-w.rho*2/1500)/(w.rho*12)),.02);row.falls=(-L.vy).toFixed(1)+' m/s'}
 else{L.y=2000;L.vy=0;L.h=2000;let t=0;while(L.y>1000){Lander.step(dt,{x:0,y:0,go:0,brk:0},0);t+=dt}
  check(`${w.n}: free fall of 1000 m, seconds`,t,Math.sqrt(2*1000/w.g),.02);row.falls='speeds up'}
 // the helper lands it softly, and burning fuel makes it lighter
 const B=Lander.start(w);let t=0;while(!B.done&&t<300){Lander.step(1/30,{x:0,y:0,go:1,brk:0},1);t+=1/30}
 range(`${w.n}: helper landing speed`,B.hit,.8,2.2);range(`${w.n}: helper landing distance`,B.off,0,11.9);range(`${w.n}: landing time`,t,20,75);
 check(`${w.n}: mass after landing`,B.m,1500*(1-Lander.load(w,1)*(1-B.fuel)),.001);row.landing=t.toFixed(0)+' s, '+B.hit.toFixed(1)+' m/s, '+B.off.toFixed(0)+' m, fuel '+Math.round(B.fuel*100)+'%';

 // --- driving. Stopping: s = v² / (2 a), a = (grip + rolling) g + air
 put(id);drive(3,{brk:1});const s=g.soilOf(),mu=s.mu*Rover.stat.grip,v0=8,k=Rover.drag();Rover.v.set(0,0,-v0);const z0=Rover.p.z;drive(60,{brk:1},{},()=>Math.abs(Rover.sp)<.1);
 const a=mu*w.g*(1-w.rho/2500),dist=k?Math.log(1+k*v0*v0/a)/(2*k):v0*v0/(2*a);
 check(`${w.n}: stopping distance from ${v0} m/s`,z0-Rover.p.z,dist,.18);row.stop=(z0-Rover.p.z).toFixed(1)+' m';
 // a jump: thrown up at 2 m/s it comes back after t = 2 v / g
 put(id);drive(2,{brk:1});const y0=Rover.p.y;Rover.p.y+=1.2;Rover.v.set(0,2,0);let up=0;drive(60,{},{},q=>{up=q;return Rover.p.y<y0+1.2});
 check(`${w.n}: time in the air for a 2 m/s hop`,up,4/w.g/(1-w.rho/2500),.06);row.hop=up.toFixed(1)+' s';
 // full speed and the time to get there
 put(id);let t8=0;drive(60,{go:1},{},q=>{if(!t8&&Rover.sp>8)t8=q;return false});row.top=Rover.sp.toFixed(1)+' m/s';row.to8=t8?t8.toFixed(1)+' s':'never';
 range(`${w.n}: top speed`,Rover.sp,5,14.2);range(`${w.n}: stays upright`,new THREE.Vector3(0,1,0).applyQuaternion(Rover.q).y,.98,1);
 // corner: the tightest circle has a speed of v = sqrt(grip g r)
 put(id);drive(40,{go:1,x:1},{});let sum=0,c=0;const w0=[];drive(8,{go:1,x:1},{},()=>{sum+=Math.abs(Rover.w.y)*Math.abs(Rover.sp);c++;return false});range(`${w.n}: sideways pull in a corner, share of the grip`,sum/c/(mu*w.g),.15,1.1);row.corner=(sum/c).toFixed(2)+' m/s²';
 // springs: the weight presses them in by g / k, and they bounce about once a second
 put(id);drive(4,{brk:1});const ride=Rover.p.y;Rover.p.y+=.05;let cross=[],last=.05;drive(4,{brk:1},{},q=>{const e=Rover.p.y-ride;if(last>0&&e<=0||last<0&&e>=0)cross.push(q);last=e;return cross.length>2});
 if(cross.length>2){const f=1/(cross[2]-cross[0]);range(`${w.n}: bounces in a second`,f,.7,1.6);row.bounce=f.toFixed(2)+' Hz'}
 // hills: it parks and climbs where the slope is gentler than the grip, and slides where it is steeper
 for(const[name,sl,want]of[['gentle',.6*(mu-s.rr),1],['too steep',mu*1.25,0]]){g.tilt(0,-sl);put(id);Rover.q.setFromAxisAngle(new THREE.Vector3(1,0,0),Math.atan(sl));drive(1.5,{brk:1});const z=Rover.p.z;drive(14,{go:1},{easy:want});const up=z-Rover.p.z;
  if(want)range(`${w.n}: climbs a ${name} hill of ${(Math.atan(sl)*57.3).toFixed(0)}°, m`,up,6,300);else range(`${w.n}: cannot climb ${(Math.atan(sl)*57.3).toFixed(0)}°, m`,up,-1e4,3)}
 row.hill=(Math.atan(mu-s.rr)*57.3).toFixed(0)+'°';
 g.tilt(.25,0);put(id);Rover.q.setFromAxisAngle(new THREE.Vector3(0,0,1),Math.atan(.25));drive(2,{brk:1});const x=Rover.p.x;drive(10,{brk:1});range(`${w.n}: parked on a side slope of 14°, creep in 10 s, m`,Math.abs(Rover.p.x-x),0,1);g.tilt(0,0)}

// --- the same formulas say that everything takes 6 times longer on the Moon than on Earth
check('Moon rover stops in 6 times the room it would need on Earth (same soil)',9.81/W('moon').g,6.05,.01);
// --- the rocket that leaves Earth
{const o=Climb.make(null);let n=0;while(!o.done&&n++<1e5)Climb.step(o,dt,1,0,1);const vo=Math.sqrt(398600/(6371+200))*1e3;check('Earth: orbit speed at 200 km',o.vx,vo,.02);
 range('Earth: minutes to orbit',o.t/60,7,11);range('Earth: hardest push of the air, kPa',o.maxQ/1e3,20,45);range('Earth: speed lost to gravity, m/s',o.gl,900,2000);range('Earth: speed lost to air, m/s',o.loss,30,250);range('Earth: lowest point of the orbit, km',Climb.lowest(o)/1e3,130,230);range('Earth: most g',o.maxG,2,4.05);
 console.log(`Earth launch: ${(o.t/60).toFixed(1)} min, hardest air push ${(o.maxQ/1e3).toFixed(0)} kPa, lost to gravity ${o.gl.toFixed(0)} m/s, to air ${o.loss.toFixed(0)} m/s, most ${o.maxG.toFixed(1)} g, fuel left ${Math.round(o.left*100)}%`)}
// --- the ride home
for(const id of['moon','mars']){const o=Entry.make(W(id));let n=0;while(!o.done&&n++<1e5)Entry.step(o,dt,0,1);const vt=Math.sqrt(2*360*9.8/(1.225*Math.exp(-7500/7200)));
 check(`Home from ${id}: speed when the parachutes open`,o.v,vt,.1);range(`Home from ${id}: most g`,o.maxG,4,8);range(`Home from ${id}: hottest, °C`,o.maxTemp,2000,3200);range(`Home from ${id}: skips`,o.skip,0,0);
 console.log(`Home from ${id}: ${(o.t/60).toFixed(1)} min, most ${o.maxG.toFixed(1)} g, hottest ${Math.round(o.maxTemp)}°C, parachutes at ${o.v.toFixed(0)} m/s`)}
console.table(table);console.log(bad?`${bad} checks failed`:'All checks passed');process.exit(bad?1:0);
