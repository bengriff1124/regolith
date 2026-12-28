// ===== Sky, the light and air of each world, quality levels and screen size =====
// Per world, relative to a sun of strength 1 (colors in linear light):
//  T brightness that lit ground should have in the picture, I strength of direct sun, sc sun color, soft tan of the sun's width,
//  rad half width of the sun on the sky, air what the air is made of (see 18_scatter.js, which works the sky out of it), sky dims the sky in
//  the picture where it would be far brighter than the ground, b light lost per metre of air (red, green, blue), H scale height,
//  ao crease shading, fill light in the shade of an airless world. See "Light, sky and air" in docs/SCIENCE.md
const LOOK={
 moon:{T:.15,I:1,sc:[1,.97,.92],soft:.0093,rad:.00465,ao:.5,fill:.022},
 // dust gives back red light and swallows blue, so the sky is butterscotch. It sends blue forward in a narrower cone: a bluish glow by the sun
 mars:{T:.15,sc:[1,.90,.78],soft:.0065,rad:.0031,b:[1.5e-4,1.65e-4,1.85e-4],H:11100,ao:.65,
  air:{R:3390,Hg:11.1,Hd:11.1,tg:[.001,.002,.005],td:[.55,.55,.55],w:[.98,.865,.70],g:[.63,.69,.76],A:[.28,.16,.08]}},
 // thick haze: the light comes from everywhere, most of it from above. No sun disc, hardly a shadow. Blue is lost first
 titan:{T:.085,sky:.5,sc:[1,1,1],soft:.5,b:[1.3e-4,2.3e-4,4.2e-4],H:21000,ao:1,
  air:{R:2575,Hg:20,Hd:50,tg:[.2,.4,.8],td:[3,4.1,5],w:[.968,.915,.81],g:[.62,.65,.68],A:[.15,.1,.05]}},
 europa:{T:.36,I:1,sc:[1,.975,.93],soft:.0018,rad:.0009,ao:.5,fill:.022},
 // 65 kg of gas in every cubic metre: the gas alone hides blue light within a few hundred metres and red within a kilometre or two
 venus:{T:.11,sky:.5,sc:[1,1,1],soft:.5,b:[5.5e-4,1.0e-3,2.2e-3],H:15900,ao:1,
  air:{R:6052,Hg:15.9,Hd:15.9,tg:[7.8,15,24],wg:[.9997,.9988,.9968],td:[.01,.01,.01],w:[1,1,1],g:[.1,.1,.1],A:[.12,.1,.06],cap:[.30,.27,.20]}},
 prox:{T:.13,I:1,sc:[1,.66,.40],soft:.0296,rad:.0148,ao:.5,fill:.03},
 // the star is redder than drawn: the camera evens out part of its color, as eyes would
 trap:{T:.16,sc:[1,.78,.60],soft:.0378,rad:.0189,b:[1.0e-4,1.25e-4,1.8e-4],H:9270,ao:.7,
  air:{R:5860,Hg:9.27,Hd:2.5,tg:[.045,.105,.255],td:[.34,.34,.34],w:[.99,.97,.95],g:[.7,.7,.7],A:[.15,.12,.1]}},
 lhs:{T:.075,I:1,sc:[1,.70,.46],soft:.2,rad:.141,ao:.5,fill:.03}};

const Sky=(()=>{
 const tex=k=>{const t=new THREE.DataTexture(new Uint8Array(k?[150,120,92,255]:[70,95,130,255]),1,1);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
 const u={uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSun:U.uSun,uSc:{value:new THREE.Color()},uSt:{value:0},uDisc:{value:1},
  uRd:{value:4.5e-5},uBr:{value:34},uPl:{value:0},uPd:{value:new THREE.Vector3(0,0,-1)},uGnd:{value:new THREE.Color()},uEnv:{value:0},uT:U.uT,
  uLut:{value:null},uLand:{value:1},uPi:{value:1},uPt:{value:tex(0)}};
 for(const k of['uHzB','uHzT','uHzO','uHzW','uHzN','uHzS','uHzG','uHzH','uFog','uHill','uAirS','uHk'])u[k]=U[k];
 const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:u,
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
  fragmentShader:NOISE+HAZE+`varying vec3 d;uniform vec3 uTop,uHor,uSun,uSc,uPd,uGnd;uniform float uRd,uBr,uSt,uDisc,uPl,uEnv,uT,uLand,uPi;uniform sampler2D uPt;uniform highp sampler2D uLut;uniform vec3 uHk;
float star(vec3 v,float s,float t){vec3 a=abs(v);vec2 p=a.x>a.y&&a.x>a.z?v.yz/a.x+sign(v.x)*3.:a.y>a.z?v.xz/a.y+sign(v.y)*7.:v.xy/a.z+sign(v.z)*11.;
 p=(p+20.)*s;vec2 i=floor(p),f=fract(p)-.5;float h=h21(i);vec2 o=(vec2(h21(i+3.),h21(i+8.))-.5)*.7;return step(t,h)*smoothstep(.13,.02,length(f-o))*(.25+2.*pow(h21(i+5.),4.));}
// the world that hangs overhead, lit by the same sun as the ground
vec3 planet(vec3 v,vec3 c,float fw){float R=uPl<1.5?.0166:.1065,m=dot(v,uPd);if(m<cos(R*1.1))return c;
 vec3 x=normalize(cross(uPd,vec3(0.,1.,0.))),w=cross(x,uPd);float t=uPl<1.5?-.38:.12;vec2 q=vec2(dot(v,x),dot(v,w))/(sin(R)*m);if(uPl>1.5)q.y*=1.07;
 q=mat2(cos(t),-sin(t),sin(t),cos(t))*q;float r=length(q),px=fw/sin(R);vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));vec2 b=vec2(q.x*cos(t)+q.y*sin(t),q.y*cos(t)-q.x*sin(t));
 vec3 wn=normalize(x*b.x+w*b.y-uPd*n.z);float l=dot(wn,uSun);vec2 g=vec2(.5+((uPl<1.5?-.35:.55)+atan(n.x,max(n.z,1e-3)))/6.2831853,.5+asin(clamp(n.y,-1.,1.))/3.1415927);
 vec3 a=texture2D(uPt,g).rgb;float edge=1.-n.z;
 if(uPl<1.5){a=mix(a,vec3(.30,.47,.80),.10+.75*edge*edge*edge);a*=smoothstep(-.06,.12,l)*max(l,.02);
  float o=max(0.,r-1.);c+=vec3(.10,.22,.5)*uPi*exp(-o*26.)*step(1.,r)*smoothstep(-.2,.3,l)*.35;}
 else a*=pow(max(l,0.),.92)*(.62+.38*n.z);
 return mix(c,a*uPi,1.-smoothstep(1.-px,1.+px*.4,r));}
void main(){vec3 v=normalize(d);float mu=dot(v,uSun),off=max(0.,1.-mu);vec3 c;
 if(uLand>.5){c=vec3(0.);
  // the sky as worked out in 18_scatter.js: three rows over the height above the horizon
  if(uHzB.x>0.){float x=sqrt(asin(clamp(v.y,0.,1.))*.63662)*(63./64.)+.5/64.;c=(texture2D(uLut,vec2(x,.1667)).rgb+texture2D(uLut,vec2(x,.5)).rgb*(.75+.75*mu*mu)+texture2D(uLut,vec2(x,.8333)).rgb*dustPhase(mu))*uHk;
   if(uAirS.x>0.&&uEnv<.5){float l=v.y>0.?(uAirS.y-cameraPosition.y)/max(v.y,1e-4):1e4;if(l>30.){l=min(l,4000.);c-=airGlow(mu)*(1.-airSun(cameraPosition,v,l))*(1.-exp(-(uHzB+uFog.x)*l));c=max(c,0.);}}
   c=ease(c);}
  // slow, faint streaks in the dust and haze
  if(uHzB.x>0.){vec2 p=v.xz/(max(v.y,0.)+.22);c*=.965+.08*fb(p*vec2(.7,1.6)+vec2(uT*.004+40.,60.));}
  if(uPl>.5)c=planet(v,c,length(fwidth(d))*.7);
  if(uEnv>.5&&v.y<0.)c=mix(c,uGnd,smoothstep(0.,-.10,v.y));}
 else{c=mix(uHor,uTop,pow(clamp(v.y,0.,1.),.55));
  if(uSt>0.){c+=vec3(1.,.97,.92)*(star(v,60.,.93)+star(v,130.,.95)*.5)*uSt*.6;
   float mw=exp(-pow(dot(v,normalize(vec3(.4,.5,.75)))*3.2,2.));c+=vec3(.028,.027,.034)*mw*(.3+1.4*fb(v.xy*5.+v.z*3.+20.))*uSt*.6;}
  if(uSt<.5)c+=uSc*(.22*pow(max(mu,0.),9.)+.35*pow(max(mu,0.),90.));}
 // the sun: darker toward its edge, and never smaller than a dot that the screen can hold
 if(uEnv<.5&&uDisc>0.){float w=max(fwidth(mu),1e-7),e=1.-smoothstep(uRd-w*.6,uRd+w*.6,off),lm=.4+.6*sqrt(max(0.,1.-off/uRd));
  c+=uSc*uDisc*(e*uBr*(uRd>5e-5?lm:1.)
   +(uLand>.5&&uHzB.x<=0.?.55*exp(-sqrt(2.*off)*60.)+.07*exp(-sqrt(2.*off)*11.):0.) // glare inside the camera lens
   +(uLand<.5?pow(max(mu,0.),6000.)*1.1+pow(max(mu,0.),500.)*.1:0.));}
 gl_FragColor=vec4(c,1.);
 if(uEnv<.5){
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }}`});
 const M=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);M.frustumCulled=false;M.renderOrder=10;scene.add(M); // after the land, so only the sky you see is worked out
 const es=new THREE.Scene(),em=new THREE.Mesh(M.geometry,m),ec=new THREE.PMREMGenerator(R);es.add(em);let env,kept=null;
 const star=r=>{u.uRd.value=r?r*r/2:4.5e-5;u.uBr.value=r?Math.max(5,34*Math.min(1,.0011/(r*r))):34};
 // Pictures of Earth and Jupiter come in later; until then the disc has one plain color
 const pics={},pic=k=>{if(pics[k])return pics[k];const t=pics[k]=tex(k==='jupiter'?1:0);if(typeof SKYPIC==='undefined')return t;
  const i=new Image();i.onload=()=>{const n=new THREE.Texture(i);n.colorSpace=THREE.SRGBColorSpace;n.wrapS=THREE.RepeatWrapping;n.anisotropy=4;n.needsUpdate=true;pics[k]=n;if(u.uPt.value===t)u.uPt.value=n;if(kept)kept.uPt=n};i.src=SKYPIC[k];return t};
 const LUM=c=>c.r*.2126+c.g*.7152+c.b*.0722,C=a=>new THREE.Color(...a),KEEP=['uPl','uSt','uDisc','uRd','uBr','uPi','uPt'];
 function set(w){const L=LOOK[w.id]||LOOK.moon,s=w.sky,el=U.uSun.value.y,air=!!L.air;
  // what the ground gives back, from the same colors the ground is painted with
  const g=GC[w.id]?C([0,0,0]).add(new THREE.Color(GC[w.id][0])).add(new THREE.Color(GC[w.id][1])).multiplyScalar(.45):new THREE.Color(w.col).multiplyScalar(.7);
  let sc=C(L.sc),I=L.I||1,up=sc.clone().multiplyScalar(I*L.fill),o=null;
  if(air){o=Air.solve(L.air,Math.asin(clamp(el,.02,1)));up=C(o.up).multiply(sc);const e=C(o.sun).multiply(sc);
   // where hardly any straight light is left, a little is kept from above, so that shapes can be seen
   I=Math.max(LUM(e),.12*LUM(up));if(LUM(e)<I)e.copy(up);sc=e.multiplyScalar(1/Math.max(e.r,e.g,e.b));I/=LUM(sc)}
  // k turns the relative numbers into picture brightness, so that every world is exposed as a photographer would
  const k=L.T*Math.PI/(LUM(g)*(I*LUM(sc)*(el+.15*(air?0:1))+(air?1:0)*LUM(up)+(air?0:LUM(up))));
  sun.color.copy(sc);sun.intensity=I*k;
  hemi.intensity=1;hemi.color.copy(up).multiplyScalar(k);
  const lit=sc.clone().multiplyScalar(I*el).add(up).multiply(g).multiplyScalar(k);hemi.groundColor.copy(lit).multiplyScalar(air?.8:.7);
  if(air){const ks=k*(L.sky||1),S=C(L.sc),row=(r,i)=>C([0,1,2].map(c=>o.lut[(r*Air.NE+i)*4+c])).multiply(S).multiplyScalar(ks),h=new Uint16Array(o.lut.length);
   for(let i=0;i<h.length;i++)h[i]=THREE.DataUtils.toHalfFloat(i%4<3?o.lut[i]*L.sc[i%4]*256:1); // times 256: half-floats are finer there
   if(u.uLut.value)u.uLut.value.dispose();const t=u.uLut.value=new THREE.DataTexture(h,Air.NE,3,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.uHk.value.setScalar(ks/256);
   U.uHzO.value.copy(row(0,3));U.uHzN.value.copy(row(1,3));U.uHzW.value.copy(row(2,3));U.uHzT.value.copy(row(0,60)).add(row(1,60));U.uHzG.value.set(...L.air.g)}
  else for(const n of['uHzO','uHzN','uHzW','uHzT'])U[n].value.setRGB(0,0,0);
  U.uLit.value.copy(sc).multiplyScalar(I*.5).add(up).multiplyScalar(k/Math.PI);
  U.uHzB.value.set(...(L.b||[0,0,0]));U.uHzH.value=L.H?1/L.H:0;U.uShS.value=L.soft;Post.land=L.ao;
  Air.fog(w,G.site);Air.shafts(w);
  u.uSc.value.copy(sc);u.uSt.value=0;u.uPl.value=s.planet||0;if(s.pdir)u.uPd.value.set(...s.pdir).normalize();if(s.planet)u.uPt.value=pic(s.planet===1?'earth':'jupiter');
  u.uPi.value=I*k/Math.PI;u.uDisc.value=L.rad?1:0;
  // the disc is as bright as its light and width say, up to what the picture can use. Drawn no smaller than .06 degrees half width
  if(L.rad){const r=Math.max(L.rad,.0011);u.uRd.value=r*r/2;u.uBr.value=Math.min(L.rad>.05?10:L.rad>.01?60:260*Math.min(1,(L.rad/r)**2*2),I*k/(Math.PI*r*r))*(air?.5:1)}
  kept={sun:U.uSun.value.clone(),sc:sc.clone()};for(const n of KEEP)kept[n]=u[n].value;
  u.uGnd.value.copy(lit).multiplyScalar(1/Math.PI);u.uLand.value=1;u.uEnv.value=1;if(env)env.dispose();env=ec.fromScene(es,.03,.1,10);scene.environment=env.texture;u.uEnv.value=0}
 // Flights use the same dome with their own numbers. This puts the land's numbers back.
 function land(on){if(on===(u.uLand.value>.5))return;if(on&&kept){for(const n of KEEP)u[n].value=kept[n];u.uSc.value.copy(kept.sc);U.uSun.value.copy(kept.sun)}u.uLand.value=on?1:0}
 // After the graphics were lost: make the land's reflections again, and leave a flight's numbers alone
 function redo(w){if(!w||!w.sky)return;const fly=u.uLand.value<.5,o={},s=U.uSun.value.clone(),c=u.uSc.value.clone();for(const n of KEEP)o[n]=u[n].value&&u[n].value.clone?u[n].value.clone():u[n].value;set(w);
  if(fly){for(const n of KEEP)u[n].value=o[n];U.uSun.value.copy(s);u.uSc.value.copy(c);u.uLand.value=0}}
 return{M,u,star,set,land,redo}})();

// How much detail to draw: 2 full, 1 medium, 0 light. Auto starts phones at 1, steps down within a few seconds when frames are slow,
// and tries more when they are quick. A step down that does not help (a phone that saves power at 30 frames) is taken back.
const TOUCH=matchMedia('(pointer:coarse)').matches;
// Launches and rides home are heavier than the rest, so they (`qf`) and everything else (`qa`) each remember their own level.
const Q={tier:2,ms:16,n:0,good:0,top:2,was:0,lock:0,key:'qa',start(){this.top=2;this.lock=this.was=0;return SAVE.q==='auto'?clamp(SAVE[this.key]??SAVE.qa??(TOUCH?1:2),0,2):+SAVE.q},
 scene(k){if(k===this.key)return;this.key=k;const t=this.start();if(t!==this.tier)this.set(t)},set(t){this.tier=t;this.n=-3;this.good=0;R.setPixelRatio(Math.min(devicePixelRatio||1,[1,1.4,2][t]));R.shadowMap.enabled=t>0;U.uDet.value=1;Air.level(t);
  U.uShN.value=[0,7,14][t];U.uCtD.value=t?0:.8;const n=t>1?2048:1024;if(sun.shadow.mapSize.x!==n){sun.shadow.mapSize.set(n,n);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}sunFar.shadow.needsUpdate=true;
  scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>{lightUp(m);m.needsUpdate=true})});resize()},
 auto(t){SAVE[this.key]=t;save();this.set(t)},
 frame(ms){if(SAVE.q!=='auto'||ms>1500)return;if(++this.n<1)return;this.ms=lerp(this.ms,Math.min(ms,150),.1);if(this.n<(this.ms>60?12:45))return;this.n=0;
  if(this.was){const w=this.was;this.was=0;if(this.ms>w*.9){this.lock=w*1.5;this.top=2;return this.auto(this.tier+1)}}
  if(this.ms>Math.max(24,this.lock)&&this.tier>0){this.was=this.ms;this.top=this.tier-1;return this.auto(this.top)}
  if(this.ms<18&&this.tier<this.top){if(++this.good>6)this.auto(this.tier+1)}else this.good=0}};
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);Post.size();cam.aspect=w/h;cam.updateProjectionMatrix()}
