// ===== Cameras, and what is drawn in each mode =====
let cy=0,cd=0,shk=0;const vA=new THREE.Vector3(),vB=new THREE.Vector3();
// The chase camera has weight: it is a person with a camera on a second vehicle, tied to the rover by soft springs.
// It swings wide in turns, falls back when the rover pulls away, floats over bumps, and leans a little. Returns extra field of view.
const Chase={y:0,vy:0,back:0,sp:0,roll:0,look:0,jolt:0,vj:0,ry:0};
function chase(d,por){const c=Chase,p=Rover.p,y=Rover.yaw(),snap0=cd,v=Rover.v,sp=Rover.sp;
 let e=y-cy;e=Math.atan2(Math.sin(e),Math.cos(e));if(snap0){e=0;cy=y;Object.assign(c,{y:p.y,vy:0,back:0,sp,roll:0,look:Land.h(p.x+Math.sin(y)*9,p.z-Math.cos(y)*9)-p.y,jolt:0,vj:0,ry:v.y})}
 cy+=e*(1-Math.exp(-d*(2.2+Math.min(2,Math.abs(sp)*.18))));
 // height: a critically damped spring, so single bumps move the rover in the picture and not the whole picture
 const w=5.5,n=Math.max(1,Math.ceil(d/.02)),h=d/n;for(let i=0;i<n;i++){c.vy+=((p.y-c.y)*w*w-c.vy*2*w)*h;c.y+=c.vy*h;
  c.vj+=(-c.jolt*260-c.vj*11)*h;c.jolt+=c.vj*h}
 c.y=clamp(c.y,p.y-1.1,p.y+1.6);
 const acc=d>0?(sp-c.sp)/Math.max(d,.004):0;c.sp=sp;c.back+=(clamp(acc*.22,-.7,1.1)+Math.min(1.5,Math.abs(sp)*.09)-c.back)*(1-Math.exp(-d*1.8));
 const dv=v.y-c.ry;c.ry=v.y;if(!calm&&dv>1.6)c.vj-=Math.min(1.6,dv*.35); // a hard landing knocks the camera once
 const D=(por?9.4:7.7)+c.back,s=Math.sin(cy),k=-Math.cos(cy);vB.set(p.x-s*D,c.y+(por?3.0:2.65),p.z-k*D);
 const gh=Math.max(Land.h(vB.x,vB.z),Land.h((vB.x+p.x)/2,(vB.z+p.z)/2));vB.y=Math.max(vB.y,gh+1.35);
 cam.position.set(vB.x,snap0?vB.y:lerp(cam.position.y,vB.y,1-Math.exp(-d*10)),vB.z);
 // looks a little into the turn, and up or down the slope ahead
 const rise=clamp(Land.h(p.x+Math.sin(y)*9,p.z-Math.cos(y)*9)-p.y,-2.5,3.5);c.look+=(rise-c.look)*(1-Math.exp(-d*1.6));
 const a=cy+clamp(e*.35,-.2,.2);cam.lookAt(p.x+Math.sin(a)*4,c.y+(por?1.35:1.0)+c.look*.22+c.jolt,p.z-Math.cos(a)*4);
 if(!calm){c.roll+=(clamp(-e*Math.abs(sp)*.012,-.045,.045)-c.roll)*(1-Math.exp(-d*3));cam.rotateZ(c.roll)}
 cd=0;return Math.min(7,Math.abs(sp)*.42)}

// The camera's iris: opens slowly when what you look at lies in the shadow of a hill, closes when the sun shines into the lens
const Iris={v:1,t:0,at:''};
function iris(f){const now=U.uT.value,d=clamp(now-Iris.t,0,.1);Iris.t=now;const air=U.uHzB.value.z>0;
 let l=0;for(const[x,z]of[[0,0],[9,4],[-9,4],[0,-14]])l+=Land.shade(f.x+x,f.z+z)/4;
 cam.getWorldDirection(vA);const into=smooth(Math.cos(cam.fov*DEG*.62),Math.cos(cam.fov*DEG*.3),vA.dot(U.uSun.value))*Land.shade(cam.position.x,cam.position.z)*(Sky.u.uDisc.value);
 const g=lerp(air?1.3:2.3,1,smooth(0,.6,l))*(1-.22*into),key=G.w&&G.w.id+G.site+G.mode;
 if(key!==Iris.at||d===0&&Iris.v===1){Iris.at=key;Iris.v=g}else Iris.v+=(g-Iris.v)*(1-Math.exp(-d*1.5));return Iris.v}

// Contact shading under the rover and the lander
function contact(){const C=(i,o,bx,bz,h,y,k)=>{const P=U.uCtP.value[i],B=U.uCtB.value[i];if(!o||!o.parent||!o.visible){B.w=0;return}P.set(o.position.x,y,o.position.z,-(o.rotation.y||0));B.set(bx,bz,h,k)};
 const r=Rover.m;C(0,r,1.08,1.45,.95,0,1);if(r&&r.parent){const p=Rover.p,g=Land.h(p.x,p.z);U.uCtP.value[0].set(p.x,g,p.z,Rover.yaw());U.uCtB.value[0].w=clamp(1.25-(p.y-g-1)*.9)}
 const l=Lander.m;if(l){const g=Land.h(l.position.x,l.position.z),k=clamp(1-(l.position.y-g)/3);C(1,l,2.55,2.55,2.2,g,k*.9)}}

function view(d){const m=G.mode,por=innerHeight>innerWidth;let fov=por?66:56;
 if(G.inGal){Galaxy.view(d,m);if(m==='cam')fov=lerp(58,5,Math.pow(Cam.z,.62));else fov+=Galaxy.S.v*.7}
 else if(m==='climb'&&Crash.on){Space.ship.rotation.z=-fly.th;fov=Crash.view(fly,por)}
 else if(m==='climb'||m==='cruise'){const s=Space.ship;s.rotation.z=-(fly?fly.th:0);const k=G.sc===1?1:.24,a=.55+.5*Math.sin((U.uT.value-(fly?fly.u0:0))*.024),c0=G.sc===1?(rocket.userData.a.visible?24:44):3,D=(por?1.35:1)*(G.sc===1?(rocket.userData.a.visible?88:52):20);vA.set(Math.sin(fly?fly.th:0)*c0,Math.cos(fly?fly.th:0)*c0,0);cam.position.set(vA.x+Math.sin(a)*D*.55,vA.y+D*.1,vA.z+Math.cos(a)*D);if(G.sc===1&&fly&&fly.h<400)cam.position.y=Math.max(cam.position.y-(1-fly.h/400)*22,4-fly.h);cam.lookAt(vA);fov=por?62:50}
 else if(m==='entry'){const o=G.E,s=Space.ship,dn=o.done;const a=dn?0:Math.atan2(o.vx,-o.vy);s.rotation.set(0,0,dn?Math.sin(U.uT.value)*.06:a-.12*(o.lift||0)-(dn?0:.16*clamp(-inp.y,-1,1)));const D=(por?1.4:1)*(dn?46:13);cam.position.set(-D*.42,dn?4:D*.28,D);cam.lookAt(0,dn?10:0,0);if(!dn&&!calm)cam.position.y+=Math.sin(U.uT.value*50)*.02*o.G}
 else if(m==='land'){const P=G.L,h=P.h||600,k=smooth(40,260,h),D=lerp(24,34,k)*(por?1.25:1);vB.set(P.x+D*.34,P.y+lerp(8,17,k),P.z+D);vB.y=Math.max(vB.y,Land.h(vB.x,vB.z)+2);cam.position.lerp(vB,cd?1:1-Math.exp(-d*6));cam.lookAt(P.x,P.y+lerp(2,-7,k),P.z-lerp(0,10,k));cd=0;
  if(!calm&&P.thr>.2){const q=P.thr*.0016,t=U.uT.value;cam.rotateX(Math.sin(t*71)*q);cam.rotateY(Math.sin(t*59+1)*q)}}
 else if(m==='cam'||snap){const base=Cam.from==='drone'?[Drone.x,Drone.y,Drone.z]:[Rover.p.x+Math.sin(Cam.yaw)*1.2,Rover.p.y+1.9,Rover.p.z-Math.cos(Cam.yaw)*1.2];cam.position.set(...base);vA.set(Math.sin(Cam.yaw)*Math.cos(Cam.pit),Math.sin(Cam.pit),-Math.cos(Cam.yaw)*Math.cos(Cam.pit)).add(cam.position);cam.lookAt(vA);fov=lerp(58,5,Math.pow(Cam.z,.62))}
 else if(m==='drone'||(m==='card'&&Cam.from==='drone'&&Drone.out)){const s=Math.sin(Drone.yaw),c=-Math.cos(Drone.yaw);vB.set(Drone.x-s*5.5,Drone.y+1.9,Drone.z-c*5.5);vB.y=Math.max(vB.y,Land.h(vB.x,vB.z)+.8);cam.position.lerp(vB,1-Math.exp(-d*7));cam.lookAt(Drone.x+s*3,Drone.y+.3,Drone.z+c*3)}
 else if(m==='title'||m==='menu'||m==='garage'){const t=U.uT.value,p=Rover.p,a=m==='garage'?2.5+t*.25:3.02+Math.sin(t*.05)*.1,D=m==='garage'?8.2:7.6;cam.position.set(p.x-Math.sin(a+Math.PI)*D*(por?1.35:1),0,p.z+Math.cos(a+Math.PI)*D*(por?1.35:1));if(m!=='garage')cam.position.set(p.x+(por?1.2:-2.4),0,p.z+(por?10.5:8.6));cam.position.y=Math.max(Land.h(cam.position.x,cam.position.z)+1.5,p.y+(m==='garage'?1.4:.5));if(m==='garage'){cam.lookAt(p.x,p.y-(por?2.3:.1),p.z);if(!por)cam.rotateY(-Math.atan(.5*Math.tan(cam.fov*Math.PI/360)*cam.aspect))}else cam.lookAt(p.x-(por?0:3.2)+Math.sin(t*.05)*.4,p.y+(por?2.6:2.0),p.z-6)}
 else if(m==='wreck'||m==='card'&&Wreck.hit)fov=Wreck.view(d,por);
 else if(m==='drill'&&Work.on)fov=Work.look();
 else fov+=chase(d,por);
 if(shk>.01&&!G.inGal&&!calm)Shake.cam(d)
 if(Math.abs(cam.fov-fov)>.01){cam.fov=m==='cam'?fov:lerp(cam.fov,fov,Math.min(1,d*6));cam.updateProjectionMatrix()}
 if(!G.inGal)Work.after(d)}
// What the camera follows, for the motion blur: place, turn, middle and half size of a box around it (without the soil under it), number of samples.
// Nothing for photos, menus and work with the arm: those pictures stay still.
const Fol={k:'',p:null,q:new THREE.Quaternion(),c:[0,0,0],s:[1,1,1],n:8},still=new THREE.Quaternion();
function followed(m){if(snap||!G.w)return null;const F=Fol;let o=null;F.n=rec?16:8;F.k=m+G.w.id+G.site;
 if(m==='drive'&&(o=Rover.m)){const p=o.position,y0=Math.max(-1.03,Land.h(p.x,p.z)-p.y+.03);F.c=[0,(y0+2)/2,-.05];F.s=[1.4,(2-y0)/2,2.2];F.q.copy(o.quaternion);F.p=p;return F}
 if(m==='land'&&(o=Lander.m)){F.c=[-1,13.5,-1];F.s=[16,13.8,16];F.q.copy(o.quaternion);F.p=o.position;return F}
 if(m==='drone'){F.c=[0,0,0];F.s=[1.3,.65,1.3];F.q.copy(still);F.p=Drone;return F}return null}
function draw(){const m=G.mode,sp=m==='climb'||m==='cruise'||m==='entry'||(m==='pause'&&(G.was==='climb'||G.was==='entry'));if(sp){const o=m==='entry'||G.was==='entry'&&m==='pause'?G.E:fly;if(!o)return;if(m!=='cruise')Q.scene('qf');Sky.land(false);R.toneMappingExposure=1;Post.ao=0;const E=o===G.E||o.E,w=o.w;const h=o===G.E&&o.done?o.fall!==undefined?o.fall:2600-o.dt*300:o.h;Space.draw(h,E?6371:w.R,E?7800:w.H,E?'#1c4a8c':w.sky.top,E?'#a9c8e6':w.sky.hor,o.x||0);return}
 Q.scene('qa');if(G.inGal){R.toneMappingExposure=1;Post.ao=0;return Galaxy.draw()}if(m==='lab'||(m==='menu'&&!$('title').classList.contains('on')))return;
 const c=cam.position;Ground.move(c.x,c.z);if(m!=='land'||G.L.h<150)Rocks.move(c.x,c.z);const f=m==='land'?Lander.m.position:m==='drone'?Drone:m==='drill'&&Work.on?Work.at:m==='wreck'?Wreck.at:Rover.p;Sky.land(true);Sight.update();Work.cull();Ground.cull();
 cam.getWorldDirection(vA);const l=Math.hypot(vA.x,vA.z)||1,far=m==='land'&&G.L.h>60;shadowAt(f.x,far?Land.h(f.x,f.z):f.y,f.z,vA.x/l,vA.z/l);Rocks.cull(sun.target.position);
  Sea.lake();
 contact();R.toneMappingExposure=iris(f);Post.ao=Post.land;Post.follow=followed(m);Post.begin();R.render(scene,cam);Post.end()}
