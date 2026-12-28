// ===== Flying: real orbits, real gravity, real air =====
// Climb and entry are worked out in a flat slice through the planet: height h, speed up vy, speed sideways vx. Time runs faster than real (o.warp).
// tools/physics_test.cjs checks all of this against pencil-and-paper answers.
const G0=9.81;

const Climb=(()=>{
 // How much harder the lander has to work than the bare orbit speed: air, gravity losses and a reserve
 const LOSS={titan:1.9,venus:1.72,mars:1.62};
 // Earth uses a two-stage rocket. Everywhere else the lander itself climbs back to orbit.
 // Stages: m0 mass at the start, prop fuel, drop empty weight that is thrown away, ve exhaust speed in space m/s, sl the same at sea level (share), F thrust.
 // Masses count in units of the full rocket, so F is newtons per kilogram of full rocket.
 function make(w){
  const E=!w,Rk=E?6371:w.R,mu=(E?398600:w.mu)*1e9;
  const o={E,w,R:Rk*1e3,mu,h:E?0:w.from*1e3,vx:0,vy:0,t:0,th:0,ht:(E?200:w.orb)*1e3,rho0:E?1.225:w.rho,H:E?7800:w.H||1,
   stage:0,done:0,maxQ:0,maxG:0,off:0,used:0,path:[],burn:1,thr:0};
  o.vo=Math.sqrt(mu/(o.R+o.ht));o.g0=mu/(o.R+o.h)**2;
  if(E){
   o.st=[{m0:1,prop:.72,drop:.06,ve:3050,sl:.91,F:14.4},{m0:.22,prop:.183,drop:0,ve:4400,sl:.8,F:2.35}];
   o.BC=60000;o.warp=8;
  }else{
   const ve=w.star?9000:3300,dv=o.vo*(w.dvx||LOSS[w.id]||w.dvf||1.42)+350,mr=Math.exp(dv/ve); // the rocket equation
   o.st=[{m0:1,prop:1-1/mr,drop:0,ve,sl:.9,F:o.g0*2.3}];
   o.BC=w.id==='venus'||w.id==='trap'?9000:3000;o.warp=clamp(o.vo/(o.g0*1.3)/48,2,9);
  }
  o.m=o.st[0].m0;o.prop=o.st[0].prop;return o}
 // The nose of the flight computer, as an angle from straight up. First a climb out of the thick air. Then the computer flies
 // the rest of the way ahead of time, again and again, like a real one: the nose sinks evenly to level, and it is level just
 // when the speed for an orbit is there and the climbing stops. So nothing has to be put right in the last seconds.
 // Each place: how high the first part goes (share of the orbit), how far it leans over there (radians),
 // the shape of the way down to level, and how far the nose may dip below level (radians). Found by trying many, see tools/physics_test.cjs
 const LEAN={earth:[.06,.8,1,.03],moon:[.16,.4,1,.03],mars:[.06,.25,1,.12],titan:[.18,.5,1,.14],europa:[.16,.4,1,.03],venus:[.09,.6,1,.06],prox:[.06,.4,1,.03],trap:[.09,.8,1,.06],lhs:[.03,.8,1,.03]};
 const FLAT=Math.PI/2,lean=o=>LEAN[o.E?'earth':o.w.id]||[.05,.6,1],share=(o,vx,v0)=>Math.pow(clamp((o.vo-vx)/Math.max(1,o.vo-v0)),lean(o)[2]||1);
 // climbing speed left at the end when the nose starts p above level now
 function ahead(o,p){let h=o.h,vx=o.vx,vy=o.vy,m=o.m,k=o.stage,f=o.prop,t=0;const v0=vx,d=5,from=o.E?0:o.w.from*1e3,min=from+(o.ht-from)*lean(o)[0]*.5;
  while(vx<o.vo&&t<1500){const S=o.st[k],a=Math.min(4*G0,S.F/m),r=o.R+h,e=p*share(o,vx,v0),v=Math.hypot(vx,vy),D=.5*rhoAt(o,h)*v*v/(o.BC*(o.E?m:1));
   vy+=(a*Math.sin(e)-(v?D*vy/v:0)-o.mu/(r*r)+vx*vx/r)*d;vx+=(a*Math.cos(e)-(v?D*vx/v:0)-vx*vy/r)*d;h+=vy*d;t+=d;if(h<min&&vy<0)return-1e3; // no way through the ground
   const q=a*m/S.ve*d;m-=q;f-=q;if(f<=0){if(k<o.st.length-1){k++;m=o.st[k].m0;f=o.st[k].prop}else break}}
  return vy}
 function guide(o){
  const[hs,tip]=lean(o),from=o.E?0:o.w.from*1e3,early=from+(o.ht-from)*hs;let th;
  if(o.lead&&o.h<early&&o.vy<0){o.lead=0;o.pt=undefined} // fallen back: climb first, then lean over again
  if(o.h<early&&!o.lead)th=clamp((o.h-from-(o.E?400:0))/(early-from))*tip;
  else{o.lead=1;
   if(o.pt===undefined||o.t-o.pt>3){let a=-(lean(o)[3]||.05),b=1.3;for(let i=0;i<9;i++){const c=(a+b)/2;ahead(o,c)>0?b=c:a=c}o.pt=o.t;o.pp=(a+b)/2;o.pv=o.vx}
   th=FLAT-o.pp*share(o,o.vx,o.pv)}
  // a gravity turn: while the air still pushes hard, the nose stays close to the way the rocket flies
  if(o.q>4000&&o.vy>30){const v=Math.min(th+.08,Math.atan2(o.vx,o.vy));th=Math.max(0,clamp(th,v-.07,v+.1))} // but never the wrong way: orbit is always to the right
  // the nose of a big rocket turns slowly: at most 8 degrees for each second you watch
  const w=o.gs===undefined?th:o.gs,m=.14*(o.t-(o.gt||0))/o.warp;o.gt=o.t;return o.gs=clamp(th,w-m,w+m)}
 const rhoAt=(o,h)=>h<o.ht*2?o.rho0*Math.exp(-h/o.H):0;
 // the lowest point of the path if the engine stopped now, in metres above the ground
 function lowest(o){const r=o.R+o.h,v2=o.vx*o.vx+o.vy*o.vy,E=v2/2-o.mu/r,L=r*o.vx;if(E>=0)return o.h;
  const a=-o.mu/(2*E),e=Math.sqrt(Math.max(0,1-L*L/(o.mu*a)));return a*(1-e)-o.R}
 function step(o,d,thr,steer,easy){
  d*=o.warp;const n=Math.ceil(d/.25);d/=n;
  for(let i=0;i<n&&!o.done;i++){
   const S=o.st[o.stage],r=o.R+o.h,v=Math.hypot(o.vx,o.vy),rho=rhoAt(o,o.h),thin=o.rho0?1-Math.min(1,rho/1.225):1;
   o.g=guide(o);o.th=clamp(o.th+steer*.030*d*(easy?1:1.25),o.E&&!easy?-2.8:-.2,o.E?2.8:2.6);if(easy){let k=1; // in Beginner the computer keeps the nose near the way, and pulls it up when a stick held to the right would cost the climb
    if(o.E){const u=Math.min(o.h*.03,700*(1-clamp(o.vx/o.vo))**2);k=clamp((o.vy-u)/(20+u*.3),-1,1)}const lo=o.g-.15,hi=o.g+.15*k,q=.06*d;o.th=o.th<lo?Math.min(lo,o.th+q):o.th>hi?Math.max(hi,o.th-q):o.th}
   if(!o.doom&&!(o.E&&o.vy<-5&&o.top>60)){const up=.1+Math.max(0,o.h-(o.E?0:o.w.from*1e3))/400;o.th=clamp(o.th,-up,up)} // near the ground it stays upright, so it cannot tip over on the pad
   if(easy&&Math.abs(steer)<.1||o.auto)o.th+=(o.g-o.th)*Math.min(1,.22*d);
   // Engines push harder and use fuel better in space. They throttle down where the air pushes hardest, and before the crew feels more than 4 g.
   const slow=clamp(1.35-(o.q||0)/9e4,.68,1);let F=o.prop>0?S.F*thr*slow*lerp(S.sl,1,thin):0;if(F/o.m>4*G0)F=4*G0*o.m;
   const a=F/o.m;o.thr=F/S.F;if(a){o.a=a;const q=Math.min(o.prop,F/(S.ve*lerp(S.sl,1,thin))*d);o.m-=q;o.prop-=q;o.used+=q}
   // drag: BC is mass divided by drag area. Flying at an angle to the wind costs much more.
   o.q=.5*rho*v*v;const slip=v>30?Math.sin(o.th-Math.atan2(o.vx,o.vy))**2:0,D=o.q*(1+8*slip)/(o.BC*(o.E?o.m:1)),gr=o.mu/(r*r);
   o.loss=(o.loss||0)+D*d;o.gl=(o.gl||0)+(v?gr*o.vy/v:gr)*d;
   const vx=o.vx,vy=o.vy;o.vy+=(a*Math.cos(o.th)-D*(v?vy/v:0)-gr+vx*vx/r)*d;o.vx+=(a*Math.sin(o.th)-D*(v?vx/v:0)-vx*vy/r)*d;
   o.h+=o.vy*d;o.x=(o.x||0)+o.vx/r*d;o.t+=d;o.maxQ=Math.max(o.maxQ,o.q);o.G=a/G0;o.maxG=Math.max(o.maxG,o.G);
   if(a)o.off+=Math.abs(o.th-o.g)*d;
   const base=o.E?0:o.w.from*1e3;if(o.h<base){o.h=base;o.vy=Math.max(0,o.vy);o.vx=0}
   if(o.prop<=1e-9&&o.stage<o.st.length-1){o.stage++;o.m=o.st[o.stage].m0;o.prop=o.st[o.stage].prop;o.staged=1}
   // Done when the path misses the ground and the thick air all the way around: that is an orbit
   if(o.vx>=o.vo*.97&&o.h>(o.E?120e3:o.ht*.3))o.low=lowest(o);
   if(o.low>(o.E?140e3:o.ht*.45)&&o.vx>=o.vo*.985||o.vx>o.vo*1.05&&o.h>(o.E?120e3:o.ht*.45))o.done=1;
   else if(o.prop<=1e-9&&o.stage===o.st.length-1)o.done=o.vx>o.vo*.8?1:2;else if(o.t>2600)o.done=2}
  o.left=clamp(o.prop/o.st[o.stage].prop);return o}
 return{make,step,guide,lowest}})();

// Coming home: hit the air too steeply and the g-force is brutal, too shallowly and you skip back out.
// The capsule weighs 360 kg for every square meter of drag area, and it can lift a third as much as it drags, like real Moon capsules.
const Entry=(()=>{const RE=6371e3,MU=398600e9,BC=360,LD=.32,NOSE=5;
 const make=w=>{const v=w&&w.id!=='moon'?11600:11000,ga=-6.4*DEG;
  return{h:122e3,v,vx:v*Math.cos(ga),vy:v*Math.sin(ga),t:0,G:0,maxG:0,heat:0,maxT:0,temp:-100,maxTemp:0,lift:0,skip:0,warp:7,done:0,x:0}};
 // Sutton-Graves: watts for each square meter at the front of a blunt nose, with the glow of the hot gas added at the highest speeds
 const flux=(rho,v)=>1.74e-4*Math.sqrt(rho/NOSE)*v*v*v*(1+Math.pow(v/11000,8));
 const glowT=q=>Math.pow(q/(.85*5.67e-8)+250**4,.25)-273; // °C of a surface that shines away all that heat
 const step=(o,d,st,easy)=>{d*=o.warp;const n=Math.ceil(d/.2);d/=n;
  for(let i=0;i<n&&!o.done;i++){
   const r=RE+o.h,v=Math.hypot(o.vx,o.vy),rho=1.225*Math.exp(-o.h/7200),D=.5*rho*v*v/BC;let want=st;
   // Beginner: the computer flies, and your stick moves the path it aims for: up for thinner air, down for thicker air. So it always answers, and it stays safe.
   if(easy&&!o.force||o.auto){const Gn=D/G0,k=o.auto?0:st;
    want=v>7600?clamp((o.vy<-1+k*12?(Gn-3.6+k*1.5)*.7:-1)-(o.vy+30-k*45)*.012,-1,1):clamp((Gn-3.4+k*1.5)*.7,-.6,1);if(want<0)want*=.6}
   if(D/G0>(o.force?9:easy?6:8.5))want=1;
   o.lift+=(want-o.lift)*Math.min(1,.35*d); // rolling the capsule takes a few seconds
   const L=D*LD*o.lift,g=MU/(r*r),vx=o.vx,vy=o.vy;
   o.vx+=(-D*vx/v-L*vy/v-vx*vy/r)*d;o.vy+=(-D*vy/v+L*vx/v-g+vx*vx/r)*d;
   o.h+=o.vy*d;o.x+=o.vx/r*d;o.t+=d;o.v=v;o.G=Math.hypot(D,L)/G0;o.maxG=Math.max(o.maxG,o.G);
   o.heat=Math.pow(rho,.5)*v*v*v/2.1e10;o.maxT=Math.max(o.maxT,o.heat);o.temp=glowT(flux(rho,v));o.maxTemp=Math.max(o.maxTemp,o.temp);
   if(o.h>140e3&&o.vy>0){o.skip++;const a=-6.6*DEG,q=Math.min(v,9500);o.h=122e3;o.vx=q*Math.cos(a);o.vy=q*Math.sin(a)}
   if(o.h<7500)o.done=1}
  return o};
 // The safe lane is the path that the computer would fly: height for each speed
 const lane=w=>{const o=make(w),L=[[o.v,o.h]];o.auto=1;for(let i=0;i<4000&&!o.done;i++){step(o,1/30,0,1);if(i%6===0&&o.v<L[L.length-1][0])L.push([o.v,o.h])}return L};
 // While it still falls faster and faster, only being below the start of the lane counts: the air is too thin to change much
 const laneAt=(L,v,h)=>{if(h!==undefined&&L[1]&&v>L[1][0])return clamp(h,L[1][1],L[0][1]);for(let i=1;i<L.length;i++)if(L[i][0]<=v){const[a,b]=L[i-1],[c,e]=L[i];return lerp(b,e,clamp((a-v)/(a-c||1)))}return L[L.length-1][1]};
 return{make,step,flux,glowT,lane,laneAt}})();

// Landing: a lander over the real terrain. It has mass that falls as fuel burns, it turns slowly, and it feels the air and the wind.
const Lander=(()=>{const M=1500,A=12,VOL=2;let m=null,flame,ch,P; // kg when full, m² of drag area, m³ of air pushed aside
 // Drag area of the open parachutes, m². Mars needs huge ones. On Titan one small one is enough. Venus needs none: a drag ring does it.
 const CHUTE={mars:320,titan:60,venus:0,trap:320},SIZE={titan:.43},START={mars:1500,venus:210,titan:190,trap:430};
 const gnd=(x,z)=>Math.max(Land.h(x,z),Land.lake-.7); // on a lake the lander floats
 const dens=w=>w.kind>1&&w.kind!==3,ca=(w,on)=>A+(on?CHUTE[w.id]??20:0);
 // Full tank = 47 s (Advanced) or 59 s (Beginner) of full thrust. What that weighs follows from the exhaust speed.
 const burnRate=easy=>easy?.017:.021,load=(w,easy)=>Math.min(.6,2.6*w.g/((w.star?9000:3050)*burnRate(easy)));
 function start(w){
  if(!m){m=makeLander();flame=makeFlame(.46,7);flame.position.y=.55;m.add(flame);ch=makeChute(6.5,3);m.add(ch)}
  scene.add(m);ch.scale.setScalar(SIZE[w.id]||1);
  const gy=Land.h(0,0),h=START[w.id]||(w.star?820:620);
  P={x:dens(w)?45:150,z:dens(w)?60:210,y:gy+h,vx:-6,vz:-8,vy:-Math.min(22,Math.sqrt(w.g*h*.5)),tx:0,tz:0,rx:0,rz:0,thr:0,fuel:1,
   chute:CHUTE[w.id]?1:0,done:0,gy,auto:0,burn:0,w,t:0,m:M,G:0};
  if(w.rho){const vt=Math.min(term(w,P.chute)*1.15,62);P.vy=-vt; // the parachute opened upwind of the landing place
   if(vt<20){const drift=(w.wind||0)*h/vt;P.x=14-drift;P.z=18-drift*.4;P.vx=P.vz=0}}
  if(G.max)G.power=G.max*(1+.32*clamp(1-w.g/6)); // a light rover rolls more easily, so its battery lasts longer on small worlds
  P.F=w.g*2.6;return P}
 // The steady falling speed: the push of the air equals the weight (less the little bit that floats)
 const lift=(w,mass)=>w.rho*VOL/mass,term=(w,c,mass=M)=>w.rho?Math.sqrt(2*mass*w.g*(1-lift(w,mass))/(w.rho*ca(w,c))):Infinity;
 function step(d,inp,easy){
  const w=P.w,h=P.y-gnd(P.x,P.z),help=easy||P.auto;P.t+=d;P.h=h;
  P.m=M*(1-load(w,easy)*(1-P.fuel));
  const a=P.F*M/P.m,g=w.g*(1-lift(w,P.m)),net=a-g;            // the lighter it gets, the harder the same engine pushes
  let thr=inp.go&&P.fuel>0?1:0,ix=inp.x,iy=inp.y;
  P.stop=P.vy<0?P.vy*P.vy/(2*net):0;
  if(help&&P.fuel>0){
   // The helper keeps the fall below a speed that it can still stop from with two thirds of the engine
   // In Beginner the engine works only while you hold it, and the computer finds the right push. Nobody at the button means that nothing slows the fall
   const cap=w.star?(w.rho?5:6)+h*.06:1e9,safe=Math.min(cap,Math.sqrt(1.5*1.5+2*.64*net*Math.max(0,h-4))),v=-P.vy;
   if(v>=safe*.97)P.burn=1;else if(v<safe*.7&&h>14||P.vy>-.5)P.burn=0;
   const need=P.burn?clamp((g+(safe<cap&&h>5?.64*net:0)+(v-safe)*1.5)/a,.15,1):0;P.need=need;if(P.auto)thr=Math.max(thr,need);else if(thr)thr=Math.max(need,clamp((g+(v-Math.max(1.2,.6*safe))*1.2)/a,.1,1))}
  // where the air alone cannot land you, the parachute is let go before the engine takes over
  if(P.chute===1&&w.id!=='titan'&&(inp.go||inp.brk||P.auto&&P.burn||h<(w.id==='mars'?300:110)))P.chute=2;
  P.thr+=(thr-P.thr)*Math.min(1,d*5);if(P.fuel<=0)P.thr=0;   // an engine needs about a fifth of a second to answer
  P.fuel=Math.max(0,P.fuel-P.thr*d*burnRate(easy)/(P.tank||1)); // tank: bigger tanks last longer
  if(help&&Math.hypot(ix,iy)<.12){
   const D=Math.hypot(P.x,P.z)||1,vd=Math.min(16,D*.12),wx=-P.x/D*vd,wz=-P.z/D*vd,k=P.thr>.3?.145/Math.max(.5,w.g/3):w.rho>1?.35:.11;
   ix=clamp((wx-P.vx)*k,-.8,.8);iy=clamp((wz-P.vz)*k,-.8,.8);P.hands=1}else P.hands=0;
  // Small jets turn it. It takes time to start turning and to stop again. The stick asks for a lean of up to .5 radians.
  const turn=(ang,rate,want)=>clamp((want-ang)*7-rate*4.6,-1.4,1.4);
  P.rx+=turn(P.tx,P.rx,ix*.5)*d;P.rz+=turn(P.tz,P.rz,iy*.5)*d;P.tx+=P.rx*d;P.tz+=P.rz*d;
  // forces for each kilogram: engine, side jets, weight, air
  const wi=(w.wind||0)*(1+.35*Math.sin(P.t*.9)+.2*Math.sin(P.t*2.3)),ux=P.vx-wi,uy=P.vy,uz=P.vz-wi*.4;
  const T=a*P.thr,cs=Math.cos(Math.hypot(P.tx,P.tz)),v=Math.hypot(ux,uy,uz),dr=.5*w.rho*v*ca(w,P.chute===1)/P.m;
  const side=1.3,wing=.7*dr*Math.abs(uy); // leaning over in air makes it glide that way
  P.G=Math.hypot(T,dr*v)/G0;
  P.vx+=(T*Math.sin(P.tx)+P.tx*(side+wing))*d;P.vz+=(T*Math.sin(P.tz)+P.tz*(side+wing))*d;P.vy+=(T*cs-g)*d;
  const f=1/(1+dr*d);P.vx=wi+(P.vx-wi)*f;P.vz=wi*.4+(P.vz-wi*.4)*f;P.vy*=f;
  P.x+=P.vx*d;P.y+=P.vy*d;P.z+=P.vz*d;
  if(P.y-gnd(P.x,P.z)<=.05){P.hit=Math.hypot(P.vy,Math.hypot(P.vx,P.vz)*.8);P.off=Math.hypot(P.x,P.z);P.y=gnd(P.x,P.z);P.wet=P.y>Land.h(P.x,P.z);P.done=1;P.vx=P.vy=P.vz=0;P.thr=0}
  pose();return P}
 // seconds left, and too fast for the legs even with full engine from now on
 const lost=(d=0)=>{if(P.done||P.vy>-4)return 0;const net=P.F*M/P.m-P.w.g,h=Math.max(0,P.h-.3),lim=LIMIT(),v2=P.vy*P.vy-(P.fuel>0?2*Math.max(0,net)*h:0);return h< -P.vy*1.9&&v2>lim*lim};
 const LIMIT=()=>lvx('legs',[3,4,5,6])+4;
 function pose(){m.position.set(P.x,P.y,P.z);m.rotation.set(P.tz,0,-P.tx);flame.material.uniforms.uP.value=P.thr;flame.material.uniforms.uW.value=P.w.rho>.5?0:.8;
  flame.visible=P.thr>.02;ch.visible=P.chute===1&&!P.done;if(P.done)m.rotation.set(0,0,0)}
 return{start,step,term,load,lost,LIMIT,get P(){return P},get m(){return m},
  park(x=0,z=0){if(!m)start(W('moon'));scene.add(m);m.position.set(x,Land.h(x,z),z);m.rotation.set(0,0,0);flame.visible=ch.visible=false},
  hide(){if(m)scene.remove(m)}}})();
