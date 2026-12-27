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

// Space seen from the ship: the planet is drawn at its true size for the height you are at
const Space=(()=>{const sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(50,1,.0002,6000),fg=new THREE.Scene(),u={uK:{value:0},uC1:{value:new THREE.Color()},uC2:{value:new THREE.Color()},uC3:{value:new THREE.Color()},uA:{value:new THREE.Color()},uT:U.uT,uO:{value:0},uD:{value:0},uL:{value:new THREE.Vector3(.5,.62,.6).normalize()}};
 const pl=new THREE.Mesh(new THREE.SphereGeometry(1000,256,160),new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 n,w,o;void main(){n=normalize(position);o=mat3(modelMatrix)*n;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:NOISE+`varying vec3 n,w,o;uniform float uK,uO,uT,uD;uniform vec3 uC1,uC2,uC3,uA,uL;void main(){vec3 N=normalize(n);vec2 p=vec2(atan(N.y,N.z)*6.+20.,N.x*6.+20.);float far=length(w-cameraPosition),a=fb(p*2.),b=fb(p*9.+a*2.),f=fb(p*60.),g=fb(p*420.),z=smoothstep(60.,6.,far),z2=smoothstep(6.,.4,far);vec3 c;float cl=0.;
 if(uK<-.5){float l=a*.75+b*.25;c=mix(vec3(.012,.06,.15),vec3(.03,.16,.24),smoothstep(.40,.5,l));vec3 ld=mix(vec3(.10,.15,.05),vec3(.33,.26,.15),smoothstep(.35,.65,b));c=mix(c,ld*(.6+.8*mix(.5,f,z)),smoothstep(.495,.505,l+(f-.5)*.03));cl=smoothstep(.5,.74,fb(p*4.+vec2(3.,uT*.002))*.62+fb(p*26.+7.)*.42);c=mix(c,vec3(.93),cl*.9*smoothstep(.02,2.,far+uD));}
 else{c=mix(uC1,uC2,smoothstep(.3,.7,a*.5+b*.5));c=mix(c,uC3,smoothstep(.52,.72,b)*.6);c*=.62+.5*mix(.5,f,z)+.28*mix(.5,g,z2);
  if(uK<.5||(uK>2.5&&uK<3.5)){for(int k=0;k<4;k++){float s=k==0?3.:k==1?9.:k==2?34.:130.;vec2 q=p*s,i=floor(q),e=fract(q)-.5;float r=.1+.3*h21(i+2.);float d=length(e-(vec2(h21(i),h21(i+5.))-.5)*.3)/r;float on=step(uK<.5?.55:.93,h21(i+9.));c*=1.+on*(smoothstep(1.25,1.,d)*smoothstep(.8,1.,d)*.35-smoothstep(1.,.6,d)*.24)*smoothstep(900./s,200./s,far);}}
  if(uK>2.5&&uK<3.5){float li=abs(fract(p.x*.8+a*1.2)-.5);c=mix(c,vec3(.36,.18,.1),smoothstep(.05,.0,li)*.7);}
  if(uK>1.5&&uK<2.5||uK>3.5){c=mix(uC1,uC3,fb(vec2(p.x*1.2,p.y*4.)));}}
 vec3 No=normalize(o);float l=max(0.,dot(No,uL));c*=.05+1.5*l;float fr=pow(1.-max(0.,dot(No,normalize(cameraPosition-w))),4.);c=mix(c,uA*(.25+l),clamp(fr*.9,0.,.92)*step(.001,dot(uA,uA)));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));sc.add(pl);
 const halo=new THREE.Mesh(new THREE.SphereGeometry(1,64,40),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'varying vec3 n,w;void main(){n=normalize(position);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying vec3 n,w;uniform vec3 uA,uL;void main(){vec3 v=normalize(w-cameraPosition),c=vec3(0.,-1.,0.);float f=pow(clamp(dot(normalize(n),v),0.,1.)*2.2,3.);gl_FragColor=vec4(uA*f*(.3+max(0.,dot(normalize(n),uL))),1.);}'}));sc.add(halo);
 const dome=Sky.M.clone();sc.add(dome);dome.renderOrder=-10;
 const L=new THREE.DirectionalLight('#fff4e2',3.6);L.position.set(40,60,60);const Hm=new THREE.HemisphereLight('#bcd0e6','#556',.55);fg.add(L,Hm);let ship=null,fl=[],pad=null;
 const AT={earth:'#4f93e8',mars:'#c98a5a',venus:'#f0c97c',titan:'#d79a45',trap:'#a9c0d4'};
 function setup(w,obj,flames){const e=!w;u.uK.value=e?-1:w.kind;const g=e?['#fff','#fff','#fff']:GC[w.id];u.uC1.value.set(g[0]);u.uC2.value.set(g[1]);u.uC3.value.set(g[2]);u.uA.value.set(AT[e?'earth':w.id]||'#000');halo.visible=!!AT[e?'earth':w.id];if(ship)fg.remove(ship);ship=obj;fl=flames||[];fg.add(ship);fg.environment=scene.environment;
  Sky.star(w&&w.sky.rad);Sky.u.uPl.value=0;Sky.u.uSt.value=1;Sky.u.uDisc.value=1;Sky.u.uSc.value.set(w?w.sky.sun:'#fff6e8');U.uSun.value.copy(u.uL.value);if(pad){fg.remove(pad);pad=null}if(e&&obj.userData.a){pad=new THREE.Group();const{add,box,bar}=K,q=new THREE.Group();add(q,box(26,1.2,26,.2),mSteel,0,-3.2,0);add(q,box(200,.4,200,.1),mDark,0,-4,0);for(const[x,z]of[[-7,-2],[-7,2],[-10,-2],[-10,2]])bar(q,mOr,[x,-3,z],[x,44,z],.22);for(let i=0;i<11;i++){bar(q,mOr,[-7,-3+i*4.3,-2],[-10,1.3+i*4.3,-2],.12);bar(q,mOr,[-7,-3+i*4.3,2],[-10,1.3+i*4.3,2],.12);bar(q,mOr,[-7,-3+i*4.3,-2],[-7,-3+i*4.3,2],.12)}add(q,box(5,.6,1.4,.1),mSteel,-4.5,38,0);const b=K.bake(q);pad.add(b);fg.add(pad)}}
 const air=new THREE.Color(),blk=new THREE.Color(0);
 // h: metres up. Rk: planet radius in km. e: how much air is overhead, 0 to 1
 function draw(h,Rk,H,skyTop,skyHor,move){const k=1/Rk,a=H?Math.exp(-h/(H*1.25)):0;u.uD.value=h*k;pl.position.set(0,-1000-Math.max(h,30)*k,0);halo.position.copy(pl.position);halo.scale.setScalar(1000+(H||1)*7*k);pl.rotation.z=move;Sky.u.uTop.value.copy(blk).lerp(air.set(skyTop),a);Sky.u.uHor.value.copy(blk).lerp(air.set(skyHor),Math.min(1,a*1.4));Sky.u.uSt.value=a>.6?0:1-a;if(pad){pad.position.y=-h;pad.visible=h<2500}
  c.aspect=cam.aspect;c.fov=cam.fov;c.updateProjectionMatrix();c.quaternion.copy(cam.quaternion);c.position.set(0,0,0);R.clear();R.render(sc,c);R.clearDepth();const f=scene.environment;fg.environment=f;R.render(fg,cam)}
 return{setup,draw,fg,L,get ship(){return ship},get fl(){return fl}}})();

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
