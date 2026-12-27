// ===== Driving: four sprung wheels, grip that depends on gravity, and jumps that last longer on small worlds =====
// The four pilots and their rovers. v top speed m/s, ac pull, grip, pow battery seconds, sci extra science, wr wheel radius
const PILOTS=[
 {id:'pebble',n:'Wren Adeyemi',rv:'Pebble',perk:'Finds more in every sample: 15% more science',v:13.5,ac:1,grip:1.05,pow:330,sci:1.15,rack:6,wr:.46,paint:'#1f4f93',skin:'#7a4a2e',hair:'#1b1412',hs:0},
 {id:'mule',n:'Soren Lindqvist',rv:'Mule',perk:'Carries 8 samples and shrugs off bumps',v:11.5,ac:1.1,grip:1.15,pow:350,sci:1,rack:8,wr:.52,paint:'#e2ab1c',skin:'#e8b998',hair:'#c9a35e',hs:1,tough:.5,two:1},
 {id:'skipper',n:'Rafi Castellanos',rv:'Skipper',perk:'The fastest rover, and it flies the best jumps',v:17,ac:1.35,grip:1,pow:310,sci:1,rack:6,wr:.46,paint:'#dd4f17',skin:'#c08a5e',hair:'#2a1a12',hs:2},
 {id:'lantern',n:'Mei Tanaka',rv:'Lantern',perk:'Nuclear battery: 90 more seconds on the ground',v:12.5,ac:1,grip:1.1,pow:430,sci:1,rack:6,wr:.48,paint:'#e9e7e0',skin:'#ecc6a0',hair:'#14110f',hs:3}];
// The way around water and cliffs: the cheapest path over 16 m squares to the target. Steep ground costs a lot, water is closed.
const Route=(()=>{const N=128,C=16,D=new Int32Array(N*N),K0=new Uint8Array(N*N),NB=[[1,10],[-1,10],[N,10],[-N,10],[N+1,14],[N-1,14],[-N+1,14],[-N-1,14]],FAR=1e9;let key='',land='';const ix=v=>clamp(Math.round(v/C)+N/2,1,N-2),wx=i=>(i-N/2)*C,dry=(x,z)=>Land.h(x,z)>Land.lake+.35,nv=new THREE.Vector3();
 // the steepest climb (height per distance) this rover manages here, with some to spare
 const grade=()=>{const g=G.w.g;return clamp(.42+.4*Rover.stat.ac*(1.05+g*.11)/g,.45,.72)};
 function field(x,z,lk){const k=lk+x+','+z;if(k===key)return;key=k;if(land!==lk){land=lk;const m=grade();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=wx(i),Z=wx(j);let c=dry(X,Z)&&dry(X+7,Z)&&dry(X-7,Z)&&dry(X,Z+7)&&dry(X,Z-7)?1:0;if(c){let t=0;for(const[a,b]of[[0,0],[5,5],[-5,5],[5,-5],[-5,-5]]){Land.nor(X+a,Z+b,nv,4);t=Math.max(t,Math.hypot(nv.x,nv.z)/nv.y)}c=1+Math.min(200,Math.round(Math.max(0,t/m-.55)*70))}K0[j*N+i]=c}}
  D.fill(FAR);const Bk=[],put=(c,d)=>{(Bk[d]=Bk[d]||[]).push(c)},s=ix(z)*N+ix(x);D[s]=0;put(s,0);for(let d=0;d<Bk.length;d++)for(const c of Bk[d]||[]){if(D[c]!==d)continue;for(const[o,l]of NB){const e=c+o,i=e%N;if(i<1||i>N-2||e<N||e>=N*N-N||!K0[e])continue;const q=d+l+K0[e]-1;if(q<D[e]){D[e]=q;put(e,q)}}}}
 const at=(x,z)=>{const c=ix(z)*N+ix(x);let b=c;for(const[o]of NB)if(D[b]>=FAR&&D[c+o]<FAR)b=c+o;return b};
 const clear=(ax,az,bx,bz)=>{const l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l/6),m=grade()*l/n;let h0=Land.h(ax,az);for(let i=1;i<=n;i++){const x=lerp(ax,bx,i/n),z=lerp(az,bz,i/n),h=Land.h(x,z);if(h<Land.lake+.35||Math.abs(h-h0)>m)return false;h0=h}return true};
 return{steps(x,z,lk){field(0,0,lk);const c=at(x,z);return D[c]>=FAR?-1:D[c]*C/10},next(p,t){const l=Math.hypot(t.x-p.x,t.z-p.z);if(l<14||clear(p.x,p.z,t.x,t.z))return t;field(t.x,t.z,loaded);let c=at(p.x,p.z);if(D[c]>=FAR)return t;let best=null;for(let s=0;s<6&&D[c]>0;s++){let b=c;for(const[o]of NB)if(D[c+o]<D[b])b=c+o;if(b===c)break;c=b;const X=wx(c%N),Z=wx(c/N|0);if(s<2||clear(p.x,p.z,X,Z))best={x:X,z:Z};else break}return best||t}}})();
const Rover=(()=>{const V3=THREE.Vector3,p=new V3(),v=new V3(),w=new V3(),q=new THREE.Quaternion(),up=new V3(),f=new V3(),r=new V3(),n=new V3(),F=new V3(),T=new V3(),a=new V3(),t=new V3(),iq=new THREE.Quaternion(),dq=new THREE.Quaternion();
 const X={p,v,q,w,steer:0,hp:1,air:0,airT:0,best:0,sp:0,fuel:1,flip:0,wet:0,m:null,stat:null};const W4=[[-1.08,-1.45],[1.08,-1.45],[-1.08,1.45],[1.08,1.45]],su=[.3,.3,.3,.3],sp=[0,0,0,0];
 const REST=.62;let safe=[8,8],tr=0;
 function build(){if(X.m)scene.remove(X.m);X.m=makeRover(G.pilot,SAVE.looks[PILOTS[G.pilot].id]||{});scene.add(X.m);X.lamp=X.lamp||new THREE.SpotLight('#fff2d6',0,70,.62,.6,1.2);scene.add(X.lamp,X.lamp.target)}
 function place(x,z,yaw){p.set(x,Land.h(x,z)+1.15,z);v.set(0,0,0);w.set(0,0,0);q.setFromAxisAngle(t.set(0,1,0),-yaw);X.steer=0;X.airT=0;safe=[x,z];pose(0)}
 const yaw=()=>{f.set(0,0,-1).applyQuaternion(q);return Math.atan2(f.x,-f.z)};
 function step(d,inp,o){const g=G.w.g,S=X.stat,wr=S.wr,N=Math.max(1,Math.ceil(d/.009)),h=d/N,mu=S.grip*1.25,lim=X.hp<.15||G.power<=0?.5:1;let go=inp.go,br=inp.brk,sx=inp.x;const V=v.length();
  // the helper: steers gently toward the chosen target and slows down for turns, as far as grip allows
  X.help=0;let hv=99;if(o.easy&&Math.abs(sx)<.06&&go&&o.tx!==undefined&&X.air<.2){const D=Math.hypot(o.tx-p.x,o.tz-p.z);let e=Math.atan2(o.tx-p.x,-(o.tz-p.z))-yaw();e=Math.atan2(Math.sin(e),Math.cos(e));if(D>3){hv=Math.min(Math.max(2,Math.sqrt(mu*g*.6*D/(2*Math.max(.04,Math.abs(Math.sin(e)))))),Math.max(1.6,Math.sqrt(mu*g*.75*Math.max(0,D-(o.stop||4)))));if(Math.abs(e)>1.4)hv=Math.min(hv,3);if(D>14)for(const s of [...Rocks.solid,...(G.marks||[]).filter(m=>m.solid).map(m=>({x:m.x,z:m.z,r:m.solid,big:1}))]){const dx=s.x-p.x,dz=s.z-p.z,al=dx*Math.sin(yaw())-dz*Math.cos(yaw()),sd=dx*Math.cos(yaw())+dz*Math.sin(yaw());if(al>-s.r&&al<8+V*1.6+s.r&&al<D&&Math.abs(sd)<s.r+1.9){e-=(sd>=0?1:-1)*.7;hv=Math.min(hv,6)}}sx=clamp(e*1.5,-.75,.75);X.help=1}}
  // pressed against a rock: back up a little, then try again
  if(X.back>0){X.back-=d;go=0;br=1;o.rev=1;sx=X.side}else if(X.help&&V<.5&&hv>1.7){X.jam=(X.jam||0)+d;if(X.jam>1.4){X.jam=0;X.back=2.2;X.side=X.side>0?-.8:.8}}else X.jam=0;
  const maxS=.62/(1+V*.055);X.steer+=(sx*maxS-X.steer)*Math.min(1,d*7);
  let vmax=S.v*lim;if(o.easy){const Rr=2.9/Math.max(.02,Math.tan(Math.abs(X.steer)));vmax=Math.min(vmax,hv,Math.max(3.4,Math.sqrt(mu*g*Rr)*1.05))}
  X.air+=(0-X.air)*0;let touch=0,dust=0;
  for(let k=0;k<N;k++){F.set(0,-g,0);T.set(0,0,0);up.set(0,1,0).applyQuaternion(q);f.set(0,0,-1).applyQuaternion(q);let on=0;const fs=v.dot(f);
   for(let i=0;i<4;i++){r.set(W4[i][0],0,W4[i][1]).applyQuaternion(q);a.copy(p).add(r);const gy=Land.h(a.x,a.z),cl=(a.y-gy)/Math.max(.35,up.y),c=REST+wr-cl;su[i]=clamp(cl-wr,-.02,REST);if(c<=0||up.y<.1){sp[i]+=(go?14-sp[i]:-sp[i]*.3)*h;continue}
     on++;Land.nor(a.x,a.z,n);t.copy(w).cross(r).add(v);const vn=t.dot(n),bump=c>.52?(c-.52)*260:0;const Nf=clamp(c*S.k-vn*S.c+bump,0,g*3+26); // force per kg of rover
     const st=i<2?X.steer:0,cs=Math.cos(st),sn=Math.sin(st);const fw=new V3(sn,0,-cs).applyQuaternion(q);fw.addScaledVector(n,-fw.dot(n)).normalize();const sd=new V3().crossVectors(fw,n);
     const vf=t.dot(fw),vs=t.dot(sd);let L=0;if(br){L=fs>.6||(!o.rev&&Math.abs(fs)>.12)?-clamp(vf*3,-9,9):o.rev?(fs>-4?-1.1:0):-vf*4}else if(go)L=fs<vmax?S.ac*(1.05+g*.11)*(1-Math.pow(clamp(fs/vmax),3))+clamp(g*fw.y,0,g*.6):-clamp((fs-vmax)*.8,0,2.5);else L=-clamp(vf*(o.easy?.6:.22),-1.2,1.2)-(Math.abs(vf)<1.3?vf*5:0); // rolls out, then the parking brake holds it
     let lat=-vs*4.2;const mx=mu*Math.max(Nf,.01),l=Math.hypot(L,lat);if(l>mx){L*=mx/l;lat*=mx/l;X.slip=1}
     sp[i]+=(vf-sp[i])*Math.min(1,h*30);
     t.copy(n).multiplyScalar(Nf).addScaledVector(fw,L).addScaledVector(sd,lat);F.add(t);T.add(r.addScaledVector(up,-.12).cross(t));}
   // body scraping the ground
   const by=Land.h(p.x,p.z)+.3;if(p.y<by){p.y=by;if(v.y<0){const hit=-v.y;if(hit>5)hurt((hit-5)*.05);v.y*=-.15}v.x*=1-h*2;v.z*=1-h*2}
   v.addScaledVector(F,h);if(G.w.rho>1){v.multiplyScalar(1-Math.min(.5,G.w.rho*.0009*v.length()*h))}
   // turning inertia, and gyros that keep the rover level (stronger in Beginner)
   iq.copy(q).invert();T.applyQuaternion(iq);T.x/=1.15;T.y/=1.5;T.z/=.62;T.applyQuaternion(q);w.addScaledVector(T,h);Land.nor(p.x,p.z,n,3);const ay=on<2?1:.55;t.copy(up).cross(n);w.addScaledVector(t,h*(o.easy?9:4.5)*ay);t.copy(up).multiplyScalar(w.dot(up));w.sub(t).multiplyScalar(1-h*(on?3.2:o.easy?2.2:1.2)).addScaledVector(t,1-h*(on?1.2:.8));
   p.addScaledVector(v,h);dq.set(w.x*h/2,w.y*h/2,w.z*h/2,1);q.premultiply(dq).normalize();touch=on}
  // rocks are solid
  for(const s of Rocks.solid)rock(s.x,s.z,s.r,s.y);for(const m of G.marks||[])if(m.solid)rock(m.x,m.z,m.solid,m.y);if(G.landerOn)rock(0,0,3.1,p.y);
  // liquid methane: the rover does not go swimming
  X.wet=0;const wl=Land.lake,dep=wl-Land.h(p.x,p.z);if(dep>.15){X.wet=1;v.x*=1-d*2;v.z*=1-d*2;if(dep>.9){const dx=safe[0]-p.x,dz=safe[1]-p.z,l=Math.hypot(dx,dz)||1;v.x=dx/l*3;v.z=dz/l*3;X.warn=1}}else if((tr+=d)>1&&touch>2){tr=0;safe=[p.x-Math.sin(yaw())*6,p.z+Math.cos(yaw())*6]}
  if(touch<1){X.airT+=d}else{if(X.airT>.55)X.landed=X.airT;X.airT=0}X.on=touch;X.sp=Math.hypot(v.x,v.z)*(v.x*Math.sin(yaw())-v.z*Math.cos(yaw())<0?-1:1);
  up.set(0,1,0).applyQuaternion(q);X.flip=up.y<.3&&V<2?X.flip+d:0;if(X.flip>1.4){place(p.x,p.z,yaw());X.flip=0;X.righted=1}
  // dust and tracks
  const yw=yaw();for(let i=0;i<4;i++){r.set(W4[i][0],0,W4[i][1]).applyQuaternion(q);const x=p.x+r.x,z=p.z+r.z;if(i>1)Tracks.put(i-2,x,z,yw,su[i]<REST-.03);if(touch&&Math.random()<Math.abs(X.sp)*d*(Q.tier?1.6:.7)&&su[i]<REST-.03){const k=clamp(Math.abs(X.sp)/12);Dust.put(x-Math.sin(yw)*.4,Land.h(x,z)+.12,z+Math.cos(yw)*.4,v.x*.25+(Math.random()-.5)*1.2,.5+k*(1.2+Math.random()*1.6),v.z*.25+(Math.random()-.5)*1.2,.16+k*.2,.2+k*.25)}}
  pose(d)}
 function rock(x,z,R,y){const dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz),m=R+1.25;if(l<m&&p.y-1.2<y+R*.75){const nx=dx/(l||1),nz=dz/(l||1),vn=v.x*nx+v.z*nz;p.x=x+nx*m;p.z=z+nz*m;if(vn<0){v.x-=vn*1.25*nx;v.z-=vn*1.25*nz;if(vn<-3)hurt((-vn-3)*.022)}}}
 function hurt(x){x*=X.stat.tough;if(x<=0)return;X.hp=Math.max(0,X.hp-x);X.bang=Math.max(X.bang||0,x);Snd.thud();if(!calm&&navigator.vibrate)try{navigator.vibrate(40)}catch(e){}}
 function pose(d){const m=X.m;if(!m)return;m.position.copy(p);m.quaternion.copy(q);const{wheels}=m.userData;wheels.forEach((o,i)=>{X.spin=X.spin||[0,0,0,0];X.spin[i]-=sp[i]*d/X.stat.wr;o.st.position.set(o.x,-su[i],o.z);o.st.rotation.y=i<2?-X.steer:0;o.w.rotation.x=X.spin[i];o.arm.position.set(o.x*.62,-su[i]*.5+.02,o.z);o.arm.rotation.set(0,Math.PI/2,Math.atan2(su[i],.75)*Math.sign(-o.x)*-1,'YXZ')});
  f.set(0,0,-1).applyQuaternion(q);X.lamp.position.copy(p).addScaledVector(f,1.7);X.lamp.position.y+=.35;X.lamp.target.position.copy(p).addScaledVector(f,16);const dark=Land.shade(p.x,p.z)<.3||G.w&&(G.w.kind===4);X.lamp.intensity+=((dark?90:0)-X.lamp.intensity)*.08}
 return Object.assign(X,{build,place,step,yaw,hurt,pose,hide(){if(X.m)scene.remove(X.m)}})})();
