// ===== Driving: four sprung wheels, grip that comes from weight, soft soil, and jumps that last longer on small worlds =====
// The four pilots and their rovers. v top speed m/s, ac pull, grip, pow battery seconds, sci extra science, wr wheel radius
const PILOTS=[
 {id:'pebble',n:'Wren Adeyemi',rv:'Pebble',perk:'Finds more in every sample: 15% more science',v:13.5,ac:1,grip:1.05,pow:330,sci:1.15,rack:6,wr:.46,paint:'#1f4f93',face:'wren'},
 {id:'mule',n:'Soren Lindqvist',rv:'Mule',perk:'Carries 8 samples and shrugs off bumps',v:11.5,ac:1.1,grip:1.15,pow:350,sci:1,rack:8,wr:.52,paint:'#e2ab1c',face:'soren',tough:.5,two:1},
 {id:'skipper',n:'Rafi Castellanos',rv:'Skipper',perk:'The fastest rover, and it flies the best jumps',v:17,ac:1.35,grip:1,pow:310,sci:1,rack:6,wr:.46,paint:'#dd4f17',face:'rafi'},
 {id:'lantern',n:'Mei Tanaka',rv:'Lantern',perk:'Nuclear battery: 90 more seconds on the ground',v:12.5,ac:1,grip:1.1,pow:430,sci:1,rack:6,wr:.48,paint:'#e9e7e0',face:'mei'}];
// The way around water and cliffs: the cheapest path over 16 m squares to the target. Steep ground costs a lot, water is closed.
const Route=(()=>{const N=128,C=16,D=new Int32Array(N*N),K0=new Uint8Array(N*N),NB=[[1,10],[-1,10],[N,10],[-N,10],[N+1,14],[N-1,14],[-N+1,14],[-N-1,14]],FAR=1e9;let key='',land='',ox=0,oz=0;const ix=(v,o)=>clamp(Math.round((v-o)/C)+N/2,1,N-2),wx=(i,o)=>(i-N/2)*C+o,cell=(x,z)=>ix(z,oz)*N+ix(x,ox),out=(x,z,m)=>Math.max(Math.abs(x),Math.abs(z))>m,dry=(x,z)=>Land.h(x,z)>Land.lake+.35,nv=new THREE.Vector3();
 // the steepest climb (height per distance) this rover manages here, with some to spare
 const grade=()=>clamp(Rover.climb()*.78,.3,.68);
 function field(x,z,lk){const k=lk+x+','+z;if(k===key)return;key=k;if(land!==lk){land=lk;const m=grade();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=wx(i,ox),Z=wx(j,oz);let c=dry(X,Z)&&dry(X+7,Z)&&dry(X-7,Z)&&dry(X,Z+7)&&dry(X,Z-7)?1:0;if(c){let t=0;for(const[a,b]of[[0,0],[5,5],[-5,5],[5,-5],[-5,-5],[0,6],[6,0],[0,-6],[-6,0]]){Land.nor(X+a,Z+b,nv,2.5);t=Math.max(t,Math.hypot(nv.x,nv.z)/nv.y)}const e=t/m;c=1+Math.min(240,Math.round(e<1?Math.max(0,e-.55)*70:32+(e-1)*420))}K0[j*N+i]=c}}
  D.fill(FAR);const Bk=[],put=(c,d)=>{(Bk[d]=Bk[d]||[]).push(c)},s=cell(x,z);D[s]=0;put(s,0);for(let d=0;d<Bk.length;d++)for(const c of Bk[d]||[]){if(D[c]!==d)continue;for(const[o,l]of NB){const e=c+o,i=e%N;if(i<1||i>N-2||e<N||e>=N*N-N||!K0[e])continue;const q=d+l+K0[e]-1;if(q<D[e]){D[e]=q;put(e,q)}}}}
 const at=(x,z)=>{const c=cell(x,z);let b=c;for(const[o]of NB)if(D[b]>=FAR&&D[c+o]<FAR)b=c+o;return b};
 const clear=(ax,az,bx,bz)=>{const l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l/4),m=grade()*l/n,m2=grade()*1.05;let h0=Land.h(ax,az);for(let i=1;i<=n;i++){const x=lerp(ax,bx,i/n),z=lerp(az,bz,i/n),h=Land.h(x,z);if(h<Land.lake+.35||Math.abs(h-h0)>m)return false;Land.nor(x,z,nv,2.5);if(i>1&&Math.hypot(nv.x,nv.z)>m2*nv.y)return false;h0=h}return true};
 // The squares lie around the lander. Far out they move along, so that there is always a way home
 const from=(p,t)=>{let x=ox,z=oz;if(!out(p.x,p.z,900)&&!out(t.x,t.z,1000))x=z=0;else if(out(p.x-ox,p.z-oz,960)||out(t.x-ox,t.z-oz,1000)&&Math.hypot(wx(ix(t.x,ox),ox)-p.x,wx(ix(t.z,oz),oz)-p.z)<200){x=Math.round((p.x+clamp((t.x-p.x)/2,-880,880))/C)*C;z=Math.round((p.z+clamp((t.z-p.z)/2,-880,880))/C)*C}if(x!==ox||z!==oz){ox=x;oz=z;key=land=''}};
 return{steps(x,z,lk){if(ox||oz){ox=oz=0;key=land=''}field(0,0,lk);const c=at(x,z);return D[c]>=FAR?-1:D[c]*C/10},next(p,t){const l=Math.hypot(t.x-p.x,t.z-p.z);if(l<14||clear(p.x,p.z,t.x,t.z))return t;from(p,t);field(t.x,t.z,loaded);let c=at(p.x,p.z);if(D[c]>=FAR)return t;let best=null;for(let s=0;s<6&&D[c]>0;s++){let b=c;for(const[o]of NB)if(D[c+o]<D[b])b=c+o;if(b===c)break;c=b;const X=wx(c%N,ox),Z=wx(c/N|0,oz);if(s<2||clear(p.x,p.z,X,Z))best={x:X,z:Z};else break}return best||t}}})();
// What the wheels stand on. mu: how well metal wheels grip, rr: how much the ground holds a rolling wheel back, sink: how deep a wheel presses in, m.
// Moon: about what the Moon cars of 1971 and 1972 managed. The others are estimates from what the ground there is made of. A site can have its own.
const SOIL={moon:{mu:.75,rr:.09,sink:.035},mars:{mu:.72,rr:.08,sink:.025},titan:{mu:.68,rr:.09,sink:.03},europa:{mu:.75,rr:.03,sink:.004},
 venus:{mu:.85,rr:.035,sink:0},prox:{mu:.78,rr:.05,sink:.012},trap:{mu:.78,rr:.055,sink:.012},lhs:{mu:.74,rr:.06,sink:.02}};
const soilOf=()=>{const w=G.w;return(w.sites&&w.sites[G.site]||{}).soil||w.soil||SOIL[w.id]||SOIL.moon};
const Rover=(()=>{
 const V3=THREE.Vector3,p=new V3(),v=new V3(),w=new V3(),q=new THREE.Quaternion(),up=new V3(),f=new V3(),r=new V3(),n=new V3(),F=new V3(),T=new V3();
 const a=new V3(),t=new V3(),fw=new V3(),sd=new V3(),fl=new V3(),iq=new THREE.Quaternion(),dq=new THREE.Quaternion();
 const X={p,v,q,w,steer:0,rear:0,boost:0,tryT:0,tryX:0,tryZ:0,hp:1,air:0,airT:0,best:0,sp:0,fuel:1,flip:0,wet:0,m:null,stat:null,slips:[0,0,0,0],sinks:[0,0,0,0],load:[0,0,0,0]};
 const W4=[[-1.08,-1.45],[1.08,-1.45],[-1.08,1.45],[1.08,1.45]],su=[.3,.3,.3,.3],sp=[0,0,0,0];
 const REST=.62,LOW=.2,MASS=700,AREA=1.4,BULK=2500; // m of spring travel; the weight sits this far below the frame, m; kg; m² of drag area; kg/m³
 let safe=[8,8],last=safe,tow=0;
 function build(){if(X.m){scene.remove(X.m);X.m.traverse(o=>{const t=o.material&&o.material.map;if(t&&t.isCanvasTexture)t.dispose()})}X.m=makeRover(G.pilot,SAVE.looks[PILOTS[G.pilot].id]||{});Rig.fit(X.m);scene.add(X.m);X.lamp=X.lamp||new THREE.SpotLight('#fff2d6',0,70,.62,.6,1.2);scene.add(X.lamp,X.lamp.target)}
 function place(x,z,yaw){p.set(x,Land.h(x,z)+1.15,z);v.set(0,0,0);w.set(0,0,0);q.setFromAxisAngle(t.set(0,1,0),-yaw);X.steer=0;X.airT=0;X.boost=X.tryT=X.jam=X.back=X.wetT=tow=0;safe=last=[x,z];pose(0)}
 const yaw=()=>{f.set(0,0,-1).applyQuaternion(q);return Math.atan2(f.x,-f.z)};
 const grip=()=>soilOf().mu*X.stat.grip*(G.slick||1),roll=()=>soilOf().rr;
 // the steepest climb (height per distance) the wheels can manage here
 const climb=()=>grip()-roll();
 const DRAG=()=>.5*(G.w.rho||0)*AREA/MASS; // times speed squared = m/s² lost to the air
 // The springs are chosen for each world, as engineers would: about one gentle bounce in a second, and never more than a third of the travel used by the weight.
 const spring=g=>(38+2.6*g)/4;
 // On ice this strange or in deep dust, a rover should not go faster than it can stop. The helper knows the closed formula: v² = 2 a s
 const stopFrom=(s,a)=>Math.sqrt(2*a*Math.max(0,s));

 // The helper steers gently toward the chosen target, goes around rocks, and slows down in time. Returns its speed limit and the steering.
 function helper(o,g,V,sx){
  const D=Math.hypot(o.tx-p.x,o.tz-p.z),y=yaw(),mg=grip()*g;let e=Math.atan2(o.tx-p.x,-(o.tz-p.z))-y;e=Math.atan2(Math.sin(e),Math.cos(e));if(D<=3)return[99,sx];
  const can=g*Math.max(.12,.68*grip()+.85*Math.min(0,f.y)); // braking it counts on, less when going downhill
  let hv=Math.min(Math.max(2,Math.sqrt(mg*.7*D/(2*Math.max(.04,Math.abs(Math.sin(e)))))),Math.max(1.6,stopFrom(D-(o.stop||4),can)));
  if(Math.abs(e)>1.4)hv=Math.min(hv,3);
  if(D>14){const far=8+V*1.3+V*V/(3*mg),sy=Math.sin(y),cy=Math.cos(y),e0=e;
   const see=(x,z,R,m)=>{const dx=x-p.x,dz=z-p.z,al=dx*sy-dz*cy,sd=dx*cy+dz*sy;
    // a giant one: along its side, on the side where the target is
    if(R>4){const l=Math.hypot(al,sd),q=Math.atan2(sd,al),u=q-e0;if(l<far+R&&l<D+R&&Math.cos(u)>0&&l*Math.abs(Math.sin(u))<R+1.9){const k=m.way=m.way&&Math.abs(Math.sin(u))<.6?m.way:Math.sin(u)>=0?1:-1,g=q-k*Math.asin(Math.min(1,(R+2.4)/l));e=k>0?Math.min(e,g):Math.max(e,g);if(Math.cos(q)>0)hv=Math.min(hv,Math.max(5,stopFrom(l-R-3,can)))}else m.way=0;return}
    if(al>-R&&al<far+R&&al<D&&Math.abs(sd)<R+1.9){const near=al<8+V*1.6+R;e-=(sd>=0?1:-1)*(near?.7:.35);hv=Math.min(hv,Math.max(5,stopFrom(al-R-3,can)))}};
   for(const m of G.marks||[])if(m.solid)see(m.x,m.z,m.solid+(m.wide||0),m);for(const s of Rocks.solid)see(s.x,s.z,s.r);if(G.landerOn&&Math.hypot(o.tx,o.tz)>8)see(0,0,3.1)}
  X.help=1;return[hv,clamp(e*1.5,-.75,.75)]}

 // The forces of one step of h seconds. Everything is per kilogram, so a force is also an acceleration.
 function push(h,g,c){
  const S=X.stat,wr=S.wr,s=c.soil,mu=c.mu,ks=spring(g),cs=Math.sqrt(4*ks)/2;let on=0; // cs: half of critical damping
  F.set(0,-g*(1-(G.w.rho||0)/BULK),0);T.set(0,0,0);up.set(0,1,0).applyQuaternion(q);f.set(0,0,-1).applyQuaternion(q);const fs=v.dot(f);
  // what the motors are asked for: a calm pull plus what the hill, the soil and the air take, up to their limits in force and in power
  const D=DRAG()*v.length(),hold=s.rr*g+g*f.y+D*Math.abs(fs);let ask=0,brake=0;
  if(c.br){if(fs>.6||!c.rev&&Math.abs(fs)>.12)brake=1;else if(c.rev&&fs<-4)brake=.5;else if(c.rev)ask=fs>-4?-Math.min(2,1.1+.1*g)+Math.min(0,hold):0;else brake=1}
  else if(c.go){const over=c.vmax-fs;ask=over>0?Math.min(c.max,1.3*mu*g,c.power/Math.max(1.5,fs),Math.max(.2,c.calm*Math.min(1,over*.7)+hold)):0;if(over<0)brake=Math.min(1,-over*.35)}
  for(let i=0;i<4;i++){
   r.set(W4[i][0],0,W4[i][1]).applyQuaternion(q);a.copy(p).add(r);
   const gy=Land.h(a.x,a.z)-X.sinks[i],cl=(a.y-gy)/Math.max(.35,up.y),cp=REST+wr-cl;su[i]=clamp(cl-wr,-.02,REST);X.load[i]=0;
   if(cp<=0||up.y<.1){sp[i]+=(c.go?Math.min(14,c.vmax)-sp[i]:-sp[i]*.3)*h*3;X.slips[i]*=1-3*h;continue}
   on++;Land.nor(a.x,a.z,n);r.addScaledVector(up,LOW-su[i]-wr);t.copy(w).cross(r).add(v);
   // the spring and its damper, stiffer on the way back up, and a rubber stop at the end of the travel
   const vn=t.dot(n),N=clamp(cp*ks-vn*cs*(vn>0?1:.7)+(cp>.52?(cp-.52)*260:0),0,g*3+26);X.load[i]=N;
   const st=i<2?X.steer:-X.steer*X.rear;fw.set(Math.sin(st),0,-Math.cos(st)).applyQuaternion(q);fw.addScaledVector(n,-fw.dot(n)).normalize();sd.crossVectors(fw,n);
   const vf=t.dot(fw),vs=t.dot(sd),can=mu*N,V=Math.abs(vf);let L;
   // the friction circle: braking, pulling and cornering share one budget, which is grip times the load on this wheel
   const x=vs/(Math.max(V,.6)*.2);let lat=-can*x/Math.sqrt(1+x*x);
   if(brake)L=-Math.sign(vf)*Math.min(V*(5+g),can*(c.easy?.97:1.2)*brake);
   else if(ask)L=ask/4;
   else L=-clamp(vf*(c.easy?.12:.04),-.3,.3)-(V<1.3?vf*(4+g*.6):0);        // rolls out, then the parking brake holds it
   if(c.easy&&!brake){const room=Math.sqrt(Math.max(0,can*can*.96-lat*lat));L=clamp(L,-room,room)}  // traction control for beginners
   let l=Math.hypot(L,lat),slip=0;if(l>can){slip=Math.min(1,l/Math.max(can,.01)-1);const k=can*(1-.15*slip)/l;L*=k;lat*=k;if(slip>.15)X.slip=1}
   X.slips[i]+=(slip-X.slips[i])*Math.min(1,h*8);
   // loose soil: a wheel that spins digs itself in, and a deeper wheel is harder to roll
   if(s.sink)X.sinks[i]+=(s.sink*(.4+2.4*X.slips[i])*Math.min(1.5,N*4/g)-X.sinks[i])*Math.min(1,h*2.5);
   L-=clamp(vf*4,-1,1)*s.rr*(1+1.2*X.slips[i])*N;
   sp[i]+=((brake&&slip>.3?0:vf+(ask?Math.sign(ask)*X.slips[i]*5:0))-sp[i])*Math.min(1,h*20);
   t.copy(n).multiplyScalar(N).addScaledVector(fw,L).addScaledVector(sd,lat);F.add(t);T.add(r.cross(t))}
  return on}

 function step(d,inp,o){
  const g=G.w.g,S=X.stat,N=Math.max(1,Math.ceil(d/.009)),h=d/N,V=v.length(),soil=soilOf(),weak=X.hp<.15||G.power<=0?.5:1;
  let go=inp.go,br=inp.brk,sx=inp.x,hv=99;f.set(0,0,-1).applyQuaternion(q);
  // steep ground in Beginner: the rover creeps, and its wheels hold a little better than real ones would
  const steep=smooth(.25,.45,Math.hypot(f.y,t.crossVectors(f,up.set(0,1,0).applyQuaternion(q)).y)),mu=grip()*(o.easy?1+(.18+.7*X.boost)*steep:1);
  X.help=0;if(o.easy&&Math.abs(sx)<.06&&go&&o.tx!==undefined&&X.airT<.2)[hv,sx]=helper(o,g,V,sx);
  // pressed against a rock: back up a little, then try again. At the same rock again: a little farther each time
  if(X.back>0&&!inp.go)X.back=0;
  if(X.back>0){X.back-=d;go=0;br=1;o.rev=1;sx=X.side}
  else if((X.help||o.easy&&go&&!br)&&V<.5&&hv>1.55){X.jam=(X.jam||0)+d;if(X.jam>1.4){X.jam=-1.5-2/g;X.jams=Math.hypot(p.x-(X.jx||0),p.z-(X.jz||0))<9?Math.min(4,(X.jams||0)+1):0;X.jx=p.x;X.jz=p.z;X.back=1.6+1/g+X.jams*.9;X.side=X.side>0?-.8:.8}}else X.jam=Math.min(0,X.jam||0);
  // The helper must never leave a child stuck in a ditch. No way forward for 3 seconds: more and more extra hold on the slope, until it is out.
  if(!o.easy||!go&&!(X.back>0))X.tryT=0;else if((X.tryT+=d)>3){const m=Math.hypot(p.x-X.tryX,p.z-X.tryZ);X.boost=clamp(X.boost+(m<4?.4:m>9?-.4:0));X.tryT=0}
  if(!X.tryT){X.tryT=1e-6;X.tryX=p.x;X.tryZ=p.z}
  X.steer+=(sx*.62/(1+V*.055)-X.steer)*Math.min(1,d*7);
  // like the Moon cars, the back wheels steer too. At speed they stay straight, or the rover would swing around.
  X.rear=.75*(1-smooth(3,8,V));
  let vmax=S.v*weak;if(o.easy){const R=2.9/Math.max(.02,Math.tan(Math.abs(X.steer))*(1+X.rear));vmax=Math.min(vmax,hv,Math.max(2,Math.sqrt(mu*g*R)*.95))}
  const c={go,br,rev:o.rev,easy:o.easy,soil,mu,vmax,max:S.ac*(1.3+(.62+.5*X.boost)*g)*Math.max(.7,weak),power:S.ac*S.v*(1.2+.16*g),calm:S.ac*(1.7+.12*g)};
  let on=0;
  for(let k=0;k<N;k++){
   on=push(h,g,c);
   const by=Land.h(p.x,p.z)+.3; // the body scrapes the ground
   if(p.y<by){p.y=by;if(v.y<0){const hit=-v.y;if(hit>5)hurt((hit-5)**2*.02);v.y*=-.15}v.x*=1-h*2;v.z*=1-h*2}
   v.addScaledVector(F,h);
   // air drag against the wind: nothing on the Moon, a wall on Venus
   if(G.w.rho){const wi=G.w.wind||0;t.set(wi,0,wi*.4).sub(v);v.addScaledVector(t,Math.min(.5,DRAG()*t.length()*h))}
   // turning inertia of a 2.2 by 2.9 m frame with a wheel at each corner. Beginners get gyros that help to keep it level.
   iq.copy(q).invert();T.applyQuaternion(iq);T.x/=1.15;T.y/=1.5;T.z/=.62;T.applyQuaternion(q);w.addScaledVector(T,h);
   Land.nor(p.x,p.z,n,3);w.addScaledVector(t.copy(up).cross(n),h*(o.easy?(on<2?8:4):on<2?1.5:0));
   t.copy(up).multiplyScalar(w.dot(up));w.sub(t).multiplyScalar(1-h*(o.easy?2:.3)).addScaledVector(t,1-h*(on?.6:.1));
   p.addScaledVector(v,h);dq.set(w.x*h/2,w.y*h/2,w.z*h/2,1);q.premultiply(dq);
   q.normalize()}
  // rocks are solid
  for(const s of Rocks.solid)rock(s.x,s.z,s.r,s.y);for(const m of G.marks||[])if(m.solid){const k=m.wide?clamp((p.x-m.x)*m.ax+(p.z-m.z)*m.az,-m.wide,m.wide):0;rock(m.x+k*(m.ax||0),m.z+k*(m.az||0),m.solid,m.y)}if(G.landerOn)rock(0,0,3.1,p.y);
  // liquid methane: the rover does not go swimming
  X.wet=0;const wl=Land.lake,dep=wl-Land.h(p.x,p.z),yw=yaw();
  // Too deep, or wheels that find no hold in it: the crew pulls the rover back to dry ground where it has just been
  if(dep>.15){X.wet=1;v.x*=1-d*2;v.z*=1-d*2;X.wetT=V<1&&(go||br)?X.wetT+d:0;if(!tow&&(dep>.9||X.wetT>2.5)){tow=.01;X.warn=1}}
  else if(!tow&&dep<-.35&&on>2&&Math.hypot(p.x-last[0],p.z-last[1])>5){safe=last;last=[p.x,p.z]}
  if(tow){const a=Land.h(safe[0],safe[1])>wl+.2?safe:[5,-9],dx=a[0]-p.x,dz=a[1]-p.z,l=Math.hypot(dx,dz);if((tow+=d)>15)place(a[0],a[1],yw);else if(l<1.5||dep<-.6)tow=X.wetT=0;else{v.x=dx/l*3.5;v.z=dz/l*3.5}}
  if(on<1)X.airT+=d;else{if(X.airT>.55)X.landed=X.airT;X.airT=0}
  X.on=on;X.sp=Math.hypot(v.x,v.z)*(v.x*Math.sin(yw)-v.z*Math.cos(yw)<0?-1:1);
  up.set(0,1,0).applyQuaternion(q);X.flip=(up.y<.45||on<1&&p.y<Land.h(p.x,p.z)+.8)&&V<3?X.flip+d:0;if(X.flip>1.4){place(p.x,p.z,yw);X.flip=0;X.righted=1;hurt(.15)}
  if(G.mode==='drive'){if(DRAG()*V*V>.35)Learn.note('thickdrive');if(!o.easy&&X.slips[2]>.6&&soil.sink>.02&&X.sp<3&&(X.dig=(X.dig||0)+d)>2)Learn.note('sand')}
  // dust and tracks. A spinning wheel throws more dust, and throws it backwards.
  for(let i=0;i<4;i++){r.set(W4[i][0],0,W4[i][1]).applyQuaternion(q);const x=p.x+r.x,z=p.z+r.z,down=su[i]<REST-.03,sl=X.slips[i];
   if(i>1)Tracks.put(i-2,x,z,yw,down);
   if(on&&down&&Math.random()<(Math.abs(X.sp)+sl*8)*d*(Q.tier?1.6:.7)){const k=clamp(Math.abs(X.sp)/12+sl*.4),b=c.go?sl*3:0;
    Dust.put(x-Math.sin(yw)*.4,Land.h(x,z)+.12,z+Math.cos(yw)*.4,v.x*.25-Math.sin(yw)*b+(Math.random()-.5)*1.2,.5+k*(1.2+Math.random()*1.6),v.z*.25+Math.cos(yw)*b+(Math.random()-.5)*1.2,.16+k*.2,.2+k*.25)}}
  pose(d)}
 function rock(x,z,R,y){const dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz),m=R+1.25;if(l<m&&p.y-1.2<y+R*.75){const nx=dx/(l||1),nz=dz/(l||1),vn=v.x*nx+v.z*nz;p.x=x+nx*m;p.z=z+nz*m;if(vn<0){v.x-=vn*1.25*nx;v.z-=vn*1.25*nz;if(vn<-3)hurt((-vn-3)**2*.011)}}}
 function hurt(x){x*=X.stat.tough;if(x<=0)return;X.hp=Math.max(0,X.hp-x);X.bang=Math.max(X.bang||0,x);Snd.thud();if(!calm&&navigator.vibrate)try{navigator.vibrate(40)}catch(e){}}
 function pose(d){const m=X.m;if(!m)return;m.position.copy(p);m.quaternion.copy(q);const{wheels}=m.userData;wheels.forEach((o,i)=>{X.spin=X.spin||[0,0,0,0];X.spin[i]-=sp[i]*d/X.stat.wr;o.st.position.set(o.x,-su[i],o.z);o.st.rotation.y=i<2?-X.steer:X.steer*X.rear;o.w.rotation.x=X.spin[i];o.arm.position.set(o.x*.62,-su[i]*.5+.02,o.z);o.arm.rotation.set(0,Math.PI/2,Math.atan2(su[i],.75)*Math.sign(-o.x)*-1,'YXZ')});
  f.set(0,0,-1).applyQuaternion(q);X.lamp.position.copy(p).addScaledVector(f,1.7);X.lamp.position.y+=.35;X.lamp.target.position.copy(p).addScaledVector(f,16);const dark=Land.shade(p.x,p.z)<.3||G.w&&(G.w.kind===4);X.lamp.intensity+=((dark?90:0)-X.lamp.intensity)*.08}
 return Object.assign(X,{build,place,step,yaw,hurt,pose,grip,climb,drag:DRAG,hide(){if(X.m)scene.remove(X.m)}})})();
