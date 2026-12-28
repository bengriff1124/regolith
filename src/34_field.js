// ===== On the ground: what there is to find, sampling, photos, video, the drone, a lost robot and solar storms =====
const at=(x,z,y=0)=>[x,Land.h(x,z)+y,z];
const Marks=(()=>{let grp=new THREE.Group();scene.add(grp);
 const beam=guideLight('#ff6a2a',.3);beam.frustumCulled=false;scene.add(beam);beam.visible=false;
 function build(w,site,sd,seed){grp.traverse(o=>o.geometry&&o.geometry.dispose());grp.clear();const r=rng(seed),s=w.sites[site],L=[],town=Career.on&&Colony.get(w.id);G.pois=[];const spot=(d0,d1)=>{for(let i=0;i<60;i++){const a=r()*TAU,d=lerp(d0,d1,r()),x=Math.sin(a)*d,z=-Math.cos(a)*d;if(Land.h(x,z)<Land.lake+1.5||L.some(m=>m.solid&&Math.hypot(m.x-x,m.z-z)<m.solid+12)||town&&Math.hypot(x+84,z+76)<66)continue;if(s.lake){const q=Route.steps(x,z,w.id+site+seed);if(q<0||q>d*2.2+80)continue}const n=Land.nor(x,z,new THREE.Vector3(),3);if(n.y>.93&&!G.pois.some(p=>Math.hypot(p.x-x,p.z-z)<70))return[x,z]}return[60+r()*40,-80]};
  const add=(k,x,z,y,rad,o={})=>L.push(Object.assign({k,x,z,y,r:rad},o));
  for(const f of sd.feat)add(f.k,f.x,f.z,Land.h(f.x,f.z)+(f.k==='pit'?20:f.y*.3),f.r);
  add('lander',0,0,Land.h(0,0)+3,4);
  if(w.sky.planet)add(w.sky.planet===1?'earth':'jupiter',0,0,0,0,{dir:new THREE.Vector3(...w.sky.pdir).normalize(),ang:w.sky.planet===1?.0166:.104});
  if(w.sky.rad)add('star',0,0,0,0,{dir:U.uSun.value.clone(),ang:Math.max(w.sky.rad,.02)});
  if(w.marks.includes('boulder')){const[x,z]=spot(180,420),S0=6+r()*4,m=makeBoulder(S0,r()*9|0,GC[w.id][0]);m.position.set(x,Land.h(x,z)+S0*.35,z);grp.add(m);add('boulder',x,z,Land.h(x,z)+S0*.5,S0,{solid:S0*.9})}
  if(w.marks.includes('iceblock'))for(let i=0;i<(s.blocks?9:3);i++){const[x,z]=spot(150,620),S0=6+r()*9,m=makeBoulder(S0,i%3,w.id==='europa'?'#cfe0ea':'#b08a55');m.position.set(x,Land.h(x,z)+S0*.2,z);m.rotation.set(r()*.6,r()*6,r()*.6);m.scale.set(S0*1.3,S0*.8,S0);grp.add(m);m.updateMatrix();/* these are longer than wide */const e=m.matrix.elements,l=Math.hypot(e[0],e[2])||1;add('iceblock',x,z,Land.h(x,z)+S0*.4,S0*1.1,{solid:S0*.95,wide:l*.27,ax:e[0]/l,az:e[2]/l})}
  if(s.plume){const a=.35,x=Math.sin(a)*760,z=-Math.cos(a)*760,m=makeColumn(9,90,420,'#dfeaf4',.12,.55);m.position.set(x,Land.h(x,z)-2,z);grp.add(m);add('plume',x,z,Land.h(x,z)+110,95,{tall:1})}
  if(w.id==='mars'){const m=makeColumn(3,16,120,'#f0e6da',1,1);grp.add(m);add('devil',0,0,0,24,{mesh:m,a:r()*TAU,cx:spot(200,300)})}
  {const[x,z]=spot(260,560),m=makeRobot();m.position.set(...at(x,z));m.rotation.y=r()*6;const nn=Land.nor(x,z,new THREE.Vector3());m.rotation.z=-nn.x;m.rotation.x=nn.z;grp.add(m);add('robot',x,z,Land.h(x,z)+1.1,1.6,{solid:.9});G.robot={x,z,done:0,name:'Old robot'}}
  // samples: three kinds at this site, plus one rare find from somewhere else on this world
  const kinds=s.s.map(id=>w.samples.find(q=>q.id===id));for(let i=0;i<9;i++){const k=kinds[i%3],[x,z]=spot(110+i*22,230+i*70);G.pois.push({k,x,z,done:0,known:Career.on&&hired('geo')||i<3,q:.75+r()*.25})}
  const rare=pick(w.samples.filter(q=>!s.s.includes(q.id)),r);{const[x,z]=spot(380,800);G.pois.push({k:rare,x,z,done:0,rare:1,hidden:1,q:1})}
  for(const p of G.pois){p.m=makeSample(p.k,p.x,p.z);grp.add(p.m)}
  G.marks=L;Colony.build(grp,w)}
 function tick(d){for(const m of G.marks||[])if(m.k==='devil'){m.a+=d*.05;m.x=m.cx[0]+Math.sin(m.a)*(m.r0||70);m.z=m.cx[1]+Math.cos(m.a*1.3)*(m.r0||70);m.y=Land.h(m.x,m.z)+30;m.mesh.position.set(m.x,m.y-31,m.z)}
  const t=G.target,on=t&&(G.mode==='drive'||G.mode==='drone')&&!t.dir;beam.visible=!!on;if(on)beam.position.set(t.x,Land.h(t.x,t.z),t.z)}
 return{build,tick,grp,show(v){grp.visible=v;if(!v)beam.visible=false}}})();

// How good a picture is: how well it fills the frame, how centered it is, and how new it is
const Shots=(()=>{const v=new THREE.Vector3(),c=document.createElement('canvas');c.width=480;c.height=300;const seen={};
 function read(){const half=cam.fov*DEG/2;let best=null;for(const m of G.marks||[]){let ang,d=0;if(m.dir){v.copy(m.dir).multiplyScalar(1000).add(cam.position);ang=m.ang}else{v.set(m.x,m.y,m.z);d=v.distanceTo(cam.position);if(!G.inGal&&(d>1500||d<m.r*.4))continue;ang=Math.atan(m.r/d);if(!G.inGal&&(ang/half<.018||hidden(v,d,m.r)))continue}
   v.project(cam);if(v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;const fill=ang/half,fq=fill<.42?fill/.42:clamp(1.55-fill*.55,.35),cq=1-clamp(Math.hypot(v.x*.75,v.y)*.8),q=clamp(fq*.62+cq*.38)*(fill<.02?.3:1);const val=q*MARK[m.k][1];if(!best||val>best.val)best={k:m.k,q,val,fill,cq,d,m}}
  return best}
 function hidden(t,d,rad){const n=16,p=cam.position;for(let i=1;i<n;i++){const k=i/n;if(d*(1-k)<rad*1.6)break;const x=lerp(p.x,t.x,k),z=lerp(p.z,t.z,k),y=lerp(p.y,t.y+rad*.6,k);if(Land.h(x,z)>y+1)return true}return false}
 function grab(w=480){const g=R.domElement,ar=1.6,sw=Math.min(g.width,g.height*ar),sh=sw/ar;c.width=w;c.height=w/ar;c.getContext('2d').drawImage(g,(g.width-sw)/2,(g.height-sh)/2,sw,sh,0,0,w,w/ar);return c.toDataURL('image/jpeg',.72)}
 const TIP=e=>!e?'Point the camera at something interesting.':e.cq<.6?'Center it a little more.':e.fill<.2?'Zoom in or get closer.':e.fill>1.3?'A little farther back would show all of it.':'Nicely framed.';
 function score(e,clip){const n=G.count[e.k]|0,first=!SAVE.photosOf?.[e.k+G.w.id],nov=[1,.4,.2,.1][Math.min(3,n)];G.count[e.k]=n+1;SAVE.photosOf=SAVE.photosOf||{};SAVE.photosOf[e.k+G.w.id]=1;return{pts:Math.round(e.q*MARK[e.k][1]*90*nov*(first?1.4:1)*lvx('cam',[1,1.15,1.3,1.5])*(clip?1.2:1)),first,stars:e.q>.82?3:e.q>.55?2:1,n}}
 return{read,grab,score,TIP}})();

// The scout drone. With air it flies on rotors; without air it hops on small jets.
const Drone=(()=>{let m=null,kind=-1;const D={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,t:0,out:0};
 function launch(){const w=G.w,air=w.rho>0?1:0;if(kind!==air){if(m)scene.remove(m);m=makeDrone(air);kind=air}scene.add(m);D.x=Rover.p.x;D.z=Rover.p.z;D.y=Rover.p.y+2.4;D.vx=D.vz=0;D.vy=2;D.yaw=Rover.yaw();D.dead=D.low=0;D.t=lvx('drone',[40,55,70,90])*(air?1:.75);D.max=D.t;D.out=1;G.mode='drone';Learn.note(air?(w.id==='mars'?'thinair':'thickair'):'vacuumfly')}
 // an empty battery, or a hill in the way: it falls and breaks
 function smash(why){D.out=0;scene.remove(m);const V=Math.max(3,Math.hypot(D.vx,D.vy,D.vz)*.6);Wreck.scrap(D.x,D.y-.4,D.z,V,14,.28,['#33373a','#d9d7d0','#c8420f']);Wreck.dust(D.x,D.z,V,40);Snd.thud();shk=.4;G.noDrone=1;D.gone=1.8;say(why,'warn')}
 function step(d,i){if(D.gone>0){if((D.gone-=d)<=0){D.gone=0;G.mode='drive';buttons()}return}const w=G.w,air=w.rho>0;D.t-=d;if(D.t<10&&!D.low){D.low=1;say('The drone battery is almost empty. Tap Come home, or it will fall.','warn')}
  if(D.t<=0){D.t=0;D.vy-=w.g*d;const k=air?Math.exp(-d*Math.min(1,w.rho*.12)):1;D.vx*=k;D.vz*=k;D.vy*=k;D.x+=D.vx*d;D.y+=D.vy*d;D.z+=D.vz*d;m.position.set(D.x,D.y,D.z);m.rotation.x+=d*1.7;m.rotation.z+=d*1.1;if(D.y<Math.max(Land.h(D.x,D.z),Land.lake)+.4)smash('The drone fell and broke: its battery was empty. The rover has no other one.');return}D.yaw+=i.x*d*1.5;const s=Math.sin(D.yaw),c=-Math.cos(D.yaw);
  // rotor lift grows with air density; thin air also means slow brakes, because there is little to push against
  const dragK=air?clamp(Math.sqrt(w.rho)*.9,.22,2.4):0,acc=air?clamp(3+w.rho,3,6):4.2,f=-i.y*acc;D.vx+=s*f*d;D.vz+=c*f*d;const up=i.go?1:i.brk?-1:0,vyT=up*(air?5:4);D.vy+=clamp((vyT-D.vy)*2.4,-w.g*1.2,acc)*d;
  const hold=Math.abs(i.y)<.1?(air?dragK+.35:.32):dragK*.45;D.vx*=1-Math.min(.9,hold*d);D.vz*=1-Math.min(.9,hold*d);const V=Math.hypot(D.vx,D.vz),mx=air?16:14;if(V>mx){D.vx*=mx/V;D.vz*=mx/V}
  D.x+=D.vx*d;D.y+=D.vy*d;D.z+=D.vz*d;const g=Math.max(Land.h(D.x,D.z),Land.lake);if(D.y<g+.7){if(Math.hypot(D.vx,D.vz)>8&&D.y<g+.35)return smash('The drone flew into the ground and broke. The rover has no other one.');D.y=g+.7;D.vy=Math.max(0,D.vy)}if(D.y>g+90)D.vy=Math.min(D.vy,0);
  m.position.set(D.x,D.y,D.z);m.rotation.set((s*D.vx+c*D.vz)*-.03,-D.yaw,-i.x*.2,'YXZ');for(const r of m.userData.rot)r.rotation.y+=d*47;if(!air&&(up>0||Math.abs(i.y)>.2)&&Math.random()<.5)Dust.put(D.x,D.y-.2,D.z,(Math.random()-.5)*2,-5,(Math.random()-.5)*2,.1,.35);
  for(const p of G.pois)if(!p.known||p.hidden){if(Math.hypot(p.x-D.x,p.z-D.z)<110){p.known=1;if(p.hidden){p.hidden=0;say(`The drone found something rare: ${p.k.n.toLowerCase()}.`);Snd.ok();addSci(40,'Rare find')}}}
  if(Math.hypot(D.x-Rover.p.x,D.z-Rover.p.z)>900)home()}
 function home(){if(!D.out)return;D.out=0;scene.remove(m);if(G.mode==='drone'){G.mode='drive';buttons()}say('The drone is back on the rover.')}
 return Object.assign(D,{launch,step,home,hide(){D.out=D.gone=0;if(m)scene.remove(m)}})})();

// Points. Everything you earn goes through here, and G.tal keeps what each part of the mission brought
const PART={climb:'Flying',entry:'Flying',land:'Landing',drill:'Samples',survey:'Samples',lab:'Lab'};
function addSci(n,why){n=Math.round(n);const k=PART[G.mode]||'Exploring';G.tal=G.tal||{};G.tal[k]=(G.tal[k]||0)+n;G.sci+=n;if(why)pop(`${why}  +${n}`)}
// Points for holding the course. The longer you hold it, the more each second is worth, up to five times. Advanced earns double
const Course={t:0,off:0,lvl:0,acc:0,top:0,sum:0,reset(){this.t=this.off=this.lvl=this.acc=this.sum=0},
 step(d,on){if(on){this.off=0;this.t+=d;const l=1+Math.min(4,Math.floor(this.t/4));if(l>this.lvl&&l>1){Snd.tone(440*1.122**(l*2),.12,.07);pop(`On course ×${l}`)}this.lvl=l;this.top=Math.max(this.top,l);this.acc+=d*l*(SAVE.easy?.8:1.6)*(G.mode==='climb'&&fly&&!fly.E?Team.fly():1);const n=Math.floor(this.acc);if(n){this.acc-=n;this.sum+=n;addSci(n)}}
  else if((this.off+=d)>.6){if(this.lvl>1)pop('Off course');this.t=this.lvl=0}}};
// The landing rings: name, metres from the middle, points. A soft touch doubles them
// Good things in a row while you drive: a stone grabbed, a rolling rock dodged, an event done. Every five of them multiply what these bring, up to five times.
// A row with a missed stone costs one level. Hitting a rock ends the streak
const Streak={n:0,top:0,reset(){this.n=this.top=0},get x(){return 1+Math.min(4,Math.floor(this.n/5))},get part(){return this.x>4?1:this.n%5/5},
 hit(n=1){const a=this.x;this.n+=n;this.top=Math.max(this.top,this.n);if(this.x>a){pop(`Streak ×${this.x}`);Snd.tone(440*1.122**(this.x*2),.14,.08)}},
 pay(p,why){addSci(p*this.x,why)},
 miss(){const a=this.x;if(a>1){this.n=(a-2)*5;pop(`Missed one. Streak ×${this.x}`)}else this.n=0},
 end(){const a=this.x;this.n=0;if(a>1)pop('The streak is over')}};
// Medals: one for each world, from your best mission there. Points needed for bronze, silver and gold
const MEDALS=['No medal yet','Bronze medal','Silver medal','Gold medal'],MCOL=['#5d6461','#c9834a','#c3cbd1','#f0b92e'];
// Gold needs more than the flight computer can do alone (tools/bot.cjs prints what that brings)
const GOLD={moon:2400,mars:2700,titan:2900,europa:2800,venus:2400,prox:2600,trap:2300,lhs:2300},limits=w=>{const g=w.gal?1400:GOLD[w.id];return[.35,.68,1].map(k=>Math.round(g*k/50)*50)};
const medalOf=(w,p)=>limits(w).filter(l=>p>=l).length,medal=w=>medalOf(w,SAVE.best[w.id]||0);
const medalPic=(k,s=44)=>`<svg class="med" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">${k?`<path d="M13 3h9l5 15h-9zM35 3h-9l-5 15h9z" fill="#3f7fc4"/>`:''}<circle cx="24" cy="30" r="14" fill="${k?MCOL[k]:'none'}" stroke="${k?'#0006':'#8b9390'}" stroke-width="2"${k?'':' stroke-dasharray="4 4"'}/>${k?`<circle cx="24" cy="30" r="10" fill="none" stroke="#fff8" stroke-width="1.5"/><text x="24" y="35.500" text-anchor="middle" font-size="15" font-weight="800" fill="#1b1300">${4-k}</text>`:''}</svg>`;
const RINGS=[['Bullseye',5,300],['Middle ring',13,150],['Outer ring',20,75],['Off the rings',1e9,20]],ringAt=q=>RINGS.find(a=>q<=a[1]);
