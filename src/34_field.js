// ===== On the ground: what there is to find, sampling, photos, video, the drone, a lost robot and solar storms =====
const at=(x,z,y=0)=>[x,Land.h(x,z)+y,z];
const Marks=(()=>{let grp=new THREE.Group();scene.add(grp);
 const beamM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uC:{value:new THREE.Color('#ff6a2a')}},vertexShader:'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float y;uniform vec3 uC;void main(){gl_FragColor=vec4(uC,(1.-y)*.42);}'}),beam=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,26,14,1,true).translate(0,13,0),beamM);beam.frustumCulled=false;scene.add(beam);beam.visible=false;
 function build(w,site,sd,seed){grp.clear();const r=rng(seed),s=w.sites[site],L=[];const spot=(d0,d1)=>{for(let i=0;i<60;i++){const a=r()*TAU,d=lerp(d0,d1,r()),x=Math.sin(a)*d,z=-Math.cos(a)*d;if(Land.h(x,z)<Land.lake+1.5)continue;if(s.lake){const q=Route.steps(x,z,w.id+site+seed);if(q<0||q>d*2.2+80)continue}const n=Land.nor(x,z,new THREE.Vector3(),3);if(n.y>.93&&!G.pois.some(p=>Math.hypot(p.x-x,p.z-z)<70))return[x,z]}return[60+r()*40,-80]};
  const add=(k,x,z,y,rad,o={})=>L.push(Object.assign({k,x,z,y,r:rad},o));
  for(const f of sd.feat)add(f.k,f.x,f.z,Land.h(f.x,f.z)+(f.k==='pit'?20:f.y*.3),f.r);
  add('lander',0,0,Land.h(0,0)+3,4);
  if(w.sky.planet)add(w.sky.planet===1?'earth':'jupiter',0,0,0,0,{dir:new THREE.Vector3(...w.sky.pdir).normalize(),ang:w.sky.planet===1?.0227:.104});
  if(w.sky.rad)add('star',0,0,0,0,{dir:U.uSun.value.clone(),ang:Math.max(w.sky.rad,.02)});
  if(w.marks.includes('boulder')){const[x,z]=spot(180,420),S0=6+r()*4,m=makeBoulder(S0,r()*9|0,GC[w.id][0]);m.position.set(x,Land.h(x,z)+S0*.35,z);grp.add(m);add('boulder',x,z,Land.h(x,z)+S0*.5,S0,{solid:S0*.9})}
  if(w.marks.includes('iceblock'))for(let i=0;i<(s.blocks?9:3);i++){const[x,z]=spot(150,620),S0=6+r()*9,m=makeBoulder(S0,i%3,w.id==='europa'?'#cfe0ea':'#b08a55');m.position.set(x,Land.h(x,z)+S0*.2,z);m.rotation.set(r()*.6,r()*6,r()*.6);m.scale.set(S0*1.3,S0*.8,S0);grp.add(m);add('iceblock',x,z,Land.h(x,z)+S0*.4,S0*1.1,{solid:S0*.95})}
  if(s.plume){const a=.35,x=Math.sin(a)*760,z=-Math.cos(a)*760,m=makeColumn(9,90,420,'#dfeaf4',.12,.55);m.position.set(x,Land.h(x,z)-2,z);grp.add(m);add('plume',x,z,Land.h(x,z)+110,95,{tall:1})}
  if(w.id==='mars'){const m=makeColumn(3,16,120,'#9a5630',1,1);grp.add(m);add('devil',0,0,0,24,{mesh:m,a:r()*TAU,cx:spot(200,300)})}
  {const[x,z]=spot(260,560),m=makeRobot();m.position.set(...at(x,z));m.rotation.y=r()*6;const nn=Land.nor(x,z,new THREE.Vector3());m.rotation.z=-nn.x;m.rotation.x=nn.z;grp.add(m);add('robot',x,z,Land.h(x,z)+1.1,1.6,{solid:.9});G.robot={x,z,done:0,name:'Old robot'}}
  // samples: three kinds at this site, plus one rare find from somewhere else on this world
  G.pois=[];const kinds=s.s.map(id=>w.samples.find(q=>q.id===id));for(let i=0;i<9;i++){const k=kinds[i%3],[x,z]=spot(110+i*22,230+i*70);G.pois.push({k,x,z,done:0,known:Career.on&&hired('geo')||i<3,q:.75+r()*.25})}
  const rare=pick(w.samples.filter(q=>!s.s.includes(q.id)),r);{const[x,z]=spot(380,800);G.pois.push({k:rare,x,z,done:0,rare:1,hidden:1,q:1})}
  for(const p of G.pois){const m=makeBoulder(p.k.hard>.4?.75:.55,(p.x|0)&1,p.k.c);m.position.set(p.x,Land.h(p.x,p.z)+.12,p.z);m.scale.y*=p.k.hard>.4?.9:.42;const nm=m;for(let i=0;i<4;i++){const c=m.clone(),a=i*1.7;c.scale.multiplyScalar(.3+.1*i);c.position.set(p.x+Math.sin(a)*1.4,0,p.z+Math.cos(a)*1.3);c.position.y=Land.h(c.position.x,c.position.z)+.05;grp.add(c)}grp.add(nm);p.m=nm}
  G.marks=L;Colony.build(grp,w)}
 function tick(d){for(const m of G.marks||[])if(m.k==='devil'){m.a+=d*.05;m.x=m.cx[0]+Math.sin(m.a)*70;m.z=m.cx[1]+Math.cos(m.a*1.3)*70;m.y=Land.h(m.x,m.z)+30;m.mesh.position.set(m.x,m.y-31,m.z)}
  const t=G.target,on=t&&(G.mode==='drive'||G.mode==='drone')&&!t.dir;beam.visible=!!on;if(on)beam.position.set(t.x,Land.h(t.x,t.z),t.z)}
 return{build,tick,grp,show(v){grp.visible=v;if(!v)beam.visible=false}}})();

// How good a picture is: how well it fills the frame, how centered it is, and how new it is
const Shots=(()=>{const v=new THREE.Vector3(),c=document.createElement('canvas');c.width=480;c.height=300;const seen={};
 function read(){const half=cam.fov*DEG/2;let best=null;for(const m of G.marks||[]){let ang,d=0;if(m.dir){v.copy(m.dir).multiplyScalar(1000).add(cam.position);ang=m.ang}else{v.set(m.x,m.y,m.z);d=v.distanceTo(cam.position);if(!G.inGal&&(d>1500||d<m.r*.4))continue;ang=Math.atan(m.r/d);if(!G.inGal&&hidden(v,d,m.r))continue}
   v.project(cam);if(v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;const fill=ang/half,fq=fill<.42?fill/.42:clamp(1.55-fill*.55,.35),cq=1-clamp(Math.hypot(v.x*.75,v.y)*.8),q=clamp(fq*.62+cq*.38)*(fill<.02?.3:1);const val=q*MARK[m.k][1];if(!best||val>best.val)best={k:m.k,q,val,fill,cq,d,m}}
  return best}
 function hidden(t,d,rad){const n=16,p=cam.position;for(let i=1;i<n;i++){const k=i/n;if(d*(1-k)<rad*1.6)break;const x=lerp(p.x,t.x,k),z=lerp(p.z,t.z,k),y=lerp(p.y,t.y+rad*.6,k);if(Land.h(x,z)>y+1)return true}return false}
 function grab(w=480){const g=R.domElement,ar=1.6,sw=Math.min(g.width,g.height*ar),sh=sw/ar;c.width=w;c.height=w/ar;c.getContext('2d').drawImage(g,(g.width-sw)/2,(g.height-sh)/2,sw,sh,0,0,w,w/ar);return c.toDataURL('image/jpeg',.72)}
 const TIP=e=>!e?'Point the camera at something interesting.':e.cq<.6?'Center it a little more.':e.fill<.2?'Zoom in or get closer.':e.fill>1.3?'A little farther back would show all of it.':'Nicely framed.';
 function score(e,clip){const n=G.count[e.k]|0,first=!SAVE.photosOf?.[e.k+G.w.id],nov=[1,.4,.2,.1][Math.min(3,n)];G.count[e.k]=n+1;SAVE.photosOf=SAVE.photosOf||{};SAVE.photosOf[e.k+G.w.id]=1;return{pts:Math.round(e.q*MARK[e.k][1]*90*nov*(first?1.4:1)*lvx('cam',[1,1.15,1.3,1.5])*(clip?1.2:1)),first,stars:e.q>.82?3:e.q>.55?2:1,n}}
 return{read,grab,score,TIP}})();

// The scout drone. With air it flies on rotors; without air it hops on small jets.
const Drone=(()=>{let m=null,kind=-1;const D={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,t:0,out:0};
 function launch(){const w=G.w,air=w.rho>0?1:0;if(kind!==air){if(m)scene.remove(m);m=makeDrone(air);kind=air}scene.add(m);D.x=Rover.p.x;D.z=Rover.p.z;D.y=Rover.p.y+2.4;D.vx=D.vz=0;D.vy=2;D.yaw=Rover.yaw();D.t=lvx('drone',[40,55,70,90])*(air?1:.75);D.max=D.t;D.out=1;G.mode='drone';Learn.note(air?(w.id==='mars'?'thinair':'thickair'):'vacuumfly')}
 function step(d,i){const w=G.w,air=w.rho>0;D.t-=d;D.yaw+=i.x*d*1.5;const s=Math.sin(D.yaw),c=-Math.cos(D.yaw);
  // rotor lift grows with air density; thin air also means slow brakes, because there is little to push against
  const dragK=air?clamp(Math.sqrt(w.rho)*.9,.22,2.4):0,acc=air?clamp(3+w.rho,3,6):4.2,f=-i.y*acc;D.vx+=s*f*d;D.vz+=c*f*d;const up=i.go?1:i.brk?-1:0,vyT=up*(air?5:4);D.vy+=clamp((vyT-D.vy)*2.4,-w.g*1.2,acc)*d;
  const hold=Math.abs(i.y)<.1?(air?dragK+.35:.32):dragK*.45;D.vx*=1-Math.min(.9,hold*d);D.vz*=1-Math.min(.9,hold*d);const V=Math.hypot(D.vx,D.vz),mx=air?16:14;if(V>mx){D.vx*=mx/V;D.vz*=mx/V}
  D.x+=D.vx*d;D.y+=D.vy*d;D.z+=D.vz*d;const g=Math.max(Land.h(D.x,D.z),Land.lake);if(D.y<g+.7){D.y=g+.7;D.vy=Math.max(0,D.vy)}if(D.y>g+90)D.vy=Math.min(D.vy,0);
  m.position.set(D.x,D.y,D.z);m.rotation.set((s*D.vx+c*D.vz)*-.03,-D.yaw,-i.x*.2,'YXZ');for(const r of m.userData.rot)r.rotation.y+=d*47;if(!air&&(up>0||Math.abs(i.y)>.2)&&Math.random()<.5)Dust.put(D.x,D.y-.2,D.z,(Math.random()-.5)*2,-5,(Math.random()-.5)*2,.1,.35);
  for(const p of G.pois)if(!p.known||p.hidden){if(Math.hypot(p.x-D.x,p.z-D.z)<110){p.known=1;if(p.hidden){p.hidden=0;say(`The drone found something rare: ${p.k.n.toLowerCase()}.`);Snd.ok();addSci(40,'Rare find')}}}
  if(D.t<=0||Math.hypot(D.x-Rover.p.x,D.z-Rover.p.z)>900)home()}
 function home(){if(!D.out)return;D.out=0;scene.remove(m);if(G.mode==='drone')G.mode='drive';say('The drone is back on the rover.')}
 return Object.assign(D,{launch,step,home,hide(){D.out=0;if(m)scene.remove(m)}})})();

function addSci(n,why){n=Math.round(n);G.sci+=n;if(why)pop(`${why}  +${n}`)}
