// ===== Flying: real orbits, real gravity, real air =====
// Climb and entry are worked out in a flat slice through the planet: height h, speed up vy, speed sideways vx. Time runs faster than real (o.warp).
const G0=9.81;
const Climb=(()=>{
 // Earth uses a two-stage rocket. Everywhere else the lander itself climbs back to orbit.
 function make(w){const E=!w,Rk=E?6371:w.R,mu=(E?398600:w.mu)*1e9,o={E,w,R:Rk*1e3,mu,h:E?0:w.from*1e3,vx:0,vy:0,t:0,th:0,ht:(E?200:w.orb)*1e3,rho0:E?1.225:w.rho,H:E?7800:w.H||1,stage:0,done:0,maxQ:0,maxG:0,off:0,used:0,path:[],burn:1};
  o.vo=Math.sqrt(mu/(o.R+o.ht));o.g0=mu/(o.R+o.h)**2;
  if(E){o.st=[{m0:1,prop:.72,drop:.06,ve:3000,F:13.3},{m0:.22,prop:.183,drop:0,ve:4400,F:1.95}];o.BC=60000;o.warp=8}
  else{const ve=w.star?9000:3300,dv=o.vo*(w.dvx||{titan:1.9,venus:1.72,mars:1.62}[w.id]||w.dvf||1.42)+350,mr=Math.exp(dv/ve);o.st=[{m0:1,prop:1-1/mr,drop:0,ve,F:o.g0*2.3}];o.BC=w.id==='venus'||w.id==='trap'?9000:3000;o.warp=clamp(o.vo/(o.g0*1.3)/48,2,9)}
  o.m=o.st[0].m0;o.prop=o.st[0].prop;return o}
 // the angle from straight up that the flight computer would choose
 function guide(o){const a=o.a||o.g0*1.4,r=o.R+o.h,g=o.mu/(r*r)-o.vx*o.vx/r;const early=o.E?15e3:Math.max(o.w.from*1e3+(o.w.from?6e3:o.ht*.03),0);
  if(o.h<early)return o.E?clamp((o.h-600)/14400)*.62:clamp((o.h-o.w.from*1e3)/(early-o.w.from*1e3+1))*.5;
  const ve=o.st[o.stage].ve,left=Math.max(12,ve/Math.max(a,.5)*(1-Math.exp(-Math.max(1,o.vo-o.vx)*1.03/ve))),dh=o.ht-o.h,want=clamp(2*(3*dh/left-2*o.vy)/left+0,-a,a),up=clamp((want+g)/a,-.75,.97);return clamp(Math.PI/2-Math.asin(up),o.E?.45:.3,2.4)}
 function step(o,d,thr,steer,easy){d*=o.warp;const n=Math.ceil(d/.25);d/=n;for(let i=0;i<n&&!o.done;i++){const S=o.st[o.stage],r=o.R+o.h,v=Math.hypot(o.vx,o.vy),rho=o.h<o.ht*2?o.rho0*Math.exp(-o.h/o.H):0;o.g=guide(o);
   o.th=clamp(o.th+steer*.030*d*(easy?1:1.25),-.2,2.6);if(easy&&Math.abs(steer)<.1||o.auto)o.th+=(o.g-o.th)*Math.min(1,.22*d);
   let F=o.prop>0?S.F*thr:0;if(F/o.m>4*G0)F=4*G0*o.m;const a=F/o.m;if(a){o.a=a;const q=F/S.ve*d;o.m-=q;o.prop-=q;o.used+=q}
   const D=.5*rho*v*v/(o.BC*(o.E?o.m:1)),gr=o.mu/(r*r);o.vy+=(a*Math.cos(o.th)-D*(v?o.vy/v:0)-gr+o.vx*o.vx/r)*d;o.vx+=(a*Math.sin(o.th)-D*(v?o.vx/v:0)-o.vx*o.vy/r)*d;o.h+=o.vy*d;o.x=(o.x||0)+o.vx/r*d;o.t+=d;o.q=.5*rho*v*v;o.maxQ=Math.max(o.maxQ,o.q);o.G=a/G0;o.maxG=Math.max(o.maxG,o.G);
   if(a)o.off+=Math.abs(o.th-o.g)*d;
   if(o.h<(o.E?0:o.w.from*1e3)){o.h=o.E?0:o.w.from*1e3;o.vy=Math.max(0,o.vy);o.vx*=o.E?0:1}
   if(o.prop<=0&&o.stage<o.st.length-1){o.stage++;o.m=o.st[o.stage].m0;o.prop=o.st[o.stage].prop;o.staged=1}
   if(o.vx>=o.vo*.999&&o.h>o.ht*.45&&o.h>(o.E?120e3:0))o.done=1;else if(o.prop<=0&&o.stage===o.st.length-1)o.done=o.vx>o.vo*.8?1:2;else if(o.t>2600)o.done=2}
  const S=o.st[o.stage];o.left=clamp(o.prop/S.prop);return o}
 return{make,step,guide}})();

// Coming home: hit the air too steeply and the g-force is brutal, too shallowly and you skip back out
const Entry=(()=>{const RE=6371e3,MU=398600e9;
 const make=w=>{const v=w&&w.id!=='moon'?11600:11000,ga=-6.4*DEG;return{h:122e3,v,vx:v*Math.cos(ga),vy:v*Math.sin(ga),t:0,G:0,maxG:0,heat:0,maxT:0,lift:0,skip:0,warp:7,done:0,x:0}};
 const step=(o,d,st,easy)=>{d*=o.warp;const n=Math.ceil(d/.2);d/=n;for(let i=0;i<n&&!o.done;i++){const r=RE+o.h,v=Math.hypot(o.vx,o.vy),rho=1.225*Math.exp(-o.h/7200),D=.5*rho*v*v/360;let want=st;
   if((easy&&Math.abs(st)<.1)||o.auto){const Gn=D/G0;want=v>7600?clamp((o.vy<-1?(Gn-3.6)*.7:-1)-(o.vy+30)*.012,-1,1):clamp((Gn-3.4)*.7,-.6,1)}
   if(D/G0>(easy?6:8.5))want=1;else if(want<0&&easy)want*=.6;
   o.lift+=(want-o.lift)*Math.min(1,.35*d);const L=D*.32*o.lift,g=MU/(r*r);o.vx+=(-D*o.vx/v-L*o.vy/v-o.vx*o.vy/r)*d;o.vy+=(-D*o.vy/v+L*o.vx/v-g+o.vx*o.vx/r)*d;o.h+=o.vy*d;o.x+=o.vx/r*d;o.t+=d;o.v=v;o.G=Math.hypot(D,L)/G0;o.maxG=Math.max(o.maxG,o.G);
   o.heat=Math.pow(rho,.5)*v*v*v/2.1e10;o.maxT=Math.max(o.maxT,o.heat);if(o.h>140e3&&o.vy>0){o.skip++;const a=-6.6*DEG,q=Math.min(v,9500);o.h=122e3;o.vx=q*Math.cos(a);o.vy=q*Math.sin(a)}
   if(o.h<7500)o.done=1}return o};
 return{make,step}})();

// Landing: a lander over the real terrain, with thrust, tilt and drag
const Lander=(()=>{const M=1500,A=12;let m=null,flame,ch,P;
 function start(w){if(!m){m=makeLander();flame=makeFlame(.46,7);flame.position.y=.55;m.add(flame);ch=makeChute(6.5,3);m.add(ch)}scene.add(m);const gy=Land.h(0,0),air=w.rho>0,mars=w.id==='mars',h=mars?1500:w.id==='venus'?210:w.id==='titan'?290:w.star?(air?700:820):620;
  P={x:w.kind>1&&w.kind!==3?45:150,z:w.kind>1&&w.kind!==3?60:210,y:gy+h,vx:-6,vz:-8,vy:mars?-62:-Math.min(22,Math.sqrt(w.g*h*.5)),tx:0,tz:0,thr:0,fuel:1,chute:air?1:0,done:0,gy,auto:0,burn:0,w,t:0};P.F=w.g*2.6;return P}
 const term=(w,c)=>w.rho?Math.sqrt(2*M*w.g/(w.rho*(A+(c?(w.id==='mars'?300:20):0)))):Infinity;
 function step(d,inp,easy){const w=P.w,h=P.y-Land.h(P.x,P.z),air=w.rho>0;P.t+=d;P.h=h;let thr=inp.go&&P.fuel>0?1:0,ix=inp.x,iy=inp.y;
  if(P.chute===1&&(inp.go||inp.brk||(w.id==='mars'&&h<420)))P.chute=w.id==='mars'?2:1;
  const a=P.F,stop=P.vy<0?P.vy*P.vy/(2*(a-w.g)):0;P.stop=stop;
  if((easy||P.auto)&&P.fuel>0){const cap=w.star?(air?4:5)+h*.075:1e9;if(P.vy<-2.2&&stop>(h-3)*.82||P.vy<-cap)P.burn=1;if(P.vy>-1.6||stop<(h-3)*.55&&P.vy>-cap*.85)P.burn=0;if(P.burn){thr=1;if(P.chute===1&&w.id==='mars')P.chute=2}
   if(h<14&&P.vy<-2)thr=1}
  P.thr+=(thr-P.thr)*Math.min(1,d*9);P.fuel=Math.max(0,P.fuel-P.thr*d*(easy?.017:.021));
  const gain=.5; // tilt limit in radians
  if((easy||P.auto)&&Math.hypot(ix,iy)<.12){const D=Math.hypot(P.x,P.z)||1,vd=Math.min(16,D*.14),wx=-P.x/D*vd,wz=-P.z/D*vd,k=.09/Math.max(.5,w.g/3);ix=clamp((wx-P.vx)*k*(P.thr>.3?1.6:1.2),-.8,.8);iy=clamp((wz-P.vz)*k*(P.thr>.3?1.6:1.2),-.8,.8);P.hands=1}else P.hands=0;
  P.tx+=(ix*gain-P.tx)*Math.min(1,d*3);P.tz+=(iy*gain-P.tz)*Math.min(1,d*3);
  const T=a*P.thr,cs=Math.cos(Math.hypot(P.tx,P.tz)),v=Math.hypot(P.vx,P.vy,P.vz),CA=A+(P.chute===1?(w.id==='mars'?300:20):0),dr=.5*w.rho*v*CA/M;
  // small side thrusters help, so there is always some way to steer
  const side=w.g*.35+.4+(w.rho>1?5:0);P.vx+=(T*Math.sin(P.tx)+P.tx*side*1.6)*d;P.vz+=(T*Math.sin(P.tz)+P.tz*side*1.6)*d;P.vy+=(T*cs-w.g)*d;const f=1/(1+dr*d);P.vx*=f;P.vz*=f;P.vy*=f;P.x+=P.vx*d;P.y+=P.vy*d;P.z+=P.vz*d;
  if(P.y-Land.h(P.x,P.z)<=.05){P.hit=Math.hypot(P.vy,(P.vx**2+P.vz**2)**.5*.8);P.off=Math.hypot(P.x,P.z);P.y=Land.h(P.x,P.z);P.done=1;P.vx=P.vy=P.vz=0;P.thr=0}
  pose();return P}
 function pose(){m.position.set(P.x,P.y,P.z);m.rotation.set(P.tz,0,-P.tx);flame.material.uniforms.uP.value=P.thr;flame.material.uniforms.uW.value=P.w.rho>.5?0:.8;flame.visible=P.thr>.02;ch.visible=P.chute===1;if(P.done){m.rotation.set(0,0,0)}}
 return{start,step,term,get P(){return P},get m(){return m},park(x=0,z=0){if(!m)start(W('moon'));scene.add(m);m.position.set(x,Land.h(x,z),z);m.rotation.set(0,0,0);flame.visible=ch.visible=false},hide(){if(m)scene.remove(m)}}})();
