// ===== Sky, quality levels and screen size =====
// Sky dome: stars, the Sun, haze, and the world that hangs overhead
const Sky=(()=>{const u={uTop:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSun:U.uSun,uSc:{value:new THREE.Color()},uSt:{value:0},uDisc:{value:1},uRd:{value:4.5e-5},uBr:{value:34},uPl:{value:0},uPd:{value:new THREE.Vector3(0,0,-1)},uGnd:{value:new THREE.Color()},uEnv:{value:0},uT:U.uT};
 const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
  fragmentShader:NOISE+`varying vec3 d;uniform vec3 uTop,uHor,uSun,uSc,uPd,uGnd;uniform float uRd,uBr,uSt,uDisc,uPl,uEnv,uT;
float star(vec3 v,float s,float t){vec3 a=abs(v);vec2 p=a.x>a.y&&a.x>a.z?v.yz/a.x+sign(v.x)*3.:a.y>a.z?v.xz/a.y+sign(v.y)*7.:v.xy/a.z+sign(v.z)*11.;p=(p+20.)*s;vec2 i=floor(p),f=fract(p)-.5;float h=h21(i);vec2 o=(vec2(h21(i+3.),h21(i+8.))-.5)*.7;return step(t,h)*smoothstep(.13,.02,length(f-o))*(.25+2.*pow(h21(i+5.),4.));}
void main(){vec3 v=normalize(d);float y=v.y,mu=dot(v,uSun);vec3 c=mix(uHor,uTop,pow(clamp(y,0.,1.),.55));
 if(uSt>0.){c+=vec3(1.,.97,.92)*(star(v,60.,.93)+star(v,130.,.95)*.5)*uSt;float mw=exp(-pow(dot(v,normalize(vec3(.4,.5,.75)))*3.2,2.));c+=vec3(.028,.027,.034)*mw*(.3+1.4*fb(v.xy*5.+v.z*3.+20.))*uSt;}
 if(uSt<.5){c+=uSc*(.22*pow(max(mu,0.),9.)+.35*pow(max(mu,0.),90.))*uDisc;c*=.93+.14*fb(vec2(atan(v.x,v.z)*3.+30.,y*9.+uT*.004+20.));}
 c+=uSc*(smoothstep(1.03,.97,(1.-mu)/uRd)*uBr*(uBr>20.?1.:.45+.55*sqrt(max(0.,1.-(1.-mu)/uRd)))+(uSt>.5?pow(max(mu,0.),6000.)*1.1+pow(max(mu,0.),500.)*.10+pow(max(mu,0.),40.)*.02:0.))*uDisc;
 if(uPl>.5){float R=uPl<1.5?.0168*1.35:.104;vec3 x=normalize(cross(vec3(0,1,0),uPd)),w=cross(uPd,x);vec2 q=vec2(dot(v,x),dot(v,w))/R;float r=length(q);if(dot(v,uPd)>0.&&r<1.04){vec3 n=vec3(q,sqrt(max(0.,1.-min(r*r,1.))));vec3 wn=normalize(x*n.x+w*n.y-uPd*n.z);float li=smoothstep(-.08,.5,dot(wn,normalize(uSun*vec3(1,1,1)-uPd*.55)));vec3 a;
  if(uPl<1.5){float la=fb(n.xy*2.3+vec2(4.,7.)),cl=fb(n.xy*4.1+vec2(9.+n.x,3.));a=mix(vec3(.02,.09,.28),la>.52?vec3(.17,.2,.08):vec3(.03,.13,.33),smoothstep(.48,.55,la));a=mix(a,vec3(.95),smoothstep(.45,.68,cl)*.9);a+=vec3(.12,.3,.7)*pow(1.-n.z,2.5)*.7;}
  else{float b=n.y*7.+fb(vec2(n.x*3.+9.,n.y*10.+9.))*1.1;a=mix(vec3(.78,.62,.45),vec3(.48,.27,.15),smoothstep(-.3,.7,sin(b*1.7)));a=mix(a,vec3(.86,.8,.7),smoothstep(.4,1.,sin(b*.9+2.)));vec2 s=(n.xy-vec2(.25,-.36))/vec2(.2,.11);a=mix(a,vec3(.62,.2,.1),smoothstep(1.1,.6,length(s)));a*=.4+.6*n.z;}
  float ed=smoothstep(1.02,.985,r);c=mix(c,a*li*1.5+.0006,ed);}}
 if(uEnv>.5&&y<0.)c=mix(uHor,uGnd,smoothstep(0.,-.12,y));
 gl_FragColor=vec4(c,1.);
 if(uEnv<.5){
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }}`});
 const M=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);M.frustumCulled=false;M.renderOrder=-10;scene.add(M);
 const es=new THREE.Scene(),em=new THREE.Mesh(M.geometry,m),ec=new THREE.PMREMGenerator(R);es.add(em);let env;
 const star=r=>{u.uRd.value=r?r*r/2:4.5e-5;u.uBr.value=r?2.1:34};
 return{M,u,star,set(w){const s=w.sky;star(s.rad);u.uTop.value.set(s.top);u.uHor.value.set(s.hor);u.uSc.value.set(s.sun);u.uSt.value=s.stars;u.uDisc.value=w.kind===2||w.kind===4?.12:1;u.uPl.value=s.planet||0;if(s.pdir)u.uPd.value.set(...s.pdir).normalize();
  scene.fog=s.fog?new THREE.FogExp2(s.hor,s.fog):null;sun.color.set(s.sun);sun.intensity=s.sunI;hemi.color.set(s.stars?'#ffffff':s.hor).lerp(new THREE.Color('#fff'),s.stars?0:.55);hemi.groundColor.set(w.col).multiplyScalar(s.stars?.8:.5);hemi.intensity=s.amb;
  u.uGnd.value.set(w.col).multiplyScalar(s.stars?.35:.5);u.uEnv.value=1;m.side=THREE.BackSide;if(env)env.dispose();env=ec.fromScene(es,.03,.1,10);scene.environment=env.texture;u.uEnv.value=0}}})();

const Q={tier:2,ms:16,n:0,set(t){this.tier=t;R.setPixelRatio(Math.min(devicePixelRatio||1,[1,1.4,2][t]));R.shadowMap.enabled=t>0;U.uDet.value=1;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});resize()},frame(ms){if(SAVE.q!=='auto')return;this.ms=lerp(this.ms,ms,.04);if(++this.n>150){this.n=0;if(this.ms>30&&this.tier>0)this.set(this.tier-1)}}};
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);Post.size(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
