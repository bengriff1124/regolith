// ===== Water that moves: the sea of Earth, a lake under another star, and the still methane of Titan =====
// 72 waves in three square tiles (24 each) are added up on the graphics chip in every frame. A tile repeats without a seam, because
// a whole number of each wave fits into it. Every wave moves at its real speed for its length: w*w = g*k (deep water).
// The heights follow the Pierson-Moskowitz spectrum for the wind given here. What is too small to draw makes the water rougher,
// so that the spread of all slopes stays what Cox and Munk measured (.003 + .00512 * wind).
const Sea=(()=>{const N=24,G0=2*Math.PI,V2=(a=0,b=0)=>new THREE.Vector2(a,b),V4=()=>new THREE.Vector4();
 // L: size of the tiles in m. U: wind in m/s. g: gravity. to: where the wind blows to. peak: length of the biggest waves in m. amp: 1 is a full-grown sea
 const SET={ocean:{L:[557,71,8.3],n:[[3.4,27],[3.5,24],[2.8,27]],U:8,g:9.81,to:2.75,peak:56,amp:1,base:.021},
  // 600 m of water is too short for big waves: about 6 cm high and 1 to 2 m long with a light wind
  trap:{L:[29,9.7,2.3],n:[[3,16],[3,16],[3,20]],U:4,g:8.0,to:.6,peak:1.7,amp:.55,base:.006},
  // radar found waves of at most about 1 cm, 20 cm long, on the seas of Titan (Grima 2017)
  titan:{L:[4.7,1.9,1.1],n:[[4,16],[3,14],[3,16]],U:.5,g:1.352,to:.9,peak:.5,amp:.5,base:.00004}};
let cost=0,lid=null;
 let cur='',W=null,RT=null,pr=null,mir=null,tick=0,tierWas=-1,g=9.81;
 const u={swA:{value:null},swB:{value:null},swC:{value:null},swSky:{value:null},swMir:{value:null},swO:{value:[V4(),V4(),V4()]}, // offset of the camera in the tile, tiles per km, spread of slopes
  swN:{value:V4()},   // 1: tiles are on; meters up for the march; 1: mirror on; base spread
  swP:{value:V4()},   // splash: place from the camera in km, seconds, size
  swR:{value:new THREE.Vector4(1,1,1,1)}};
 const type=()=>HDR?THREE.HalfFloatType:THREE.UnsignedByteType,sc=new THREE.Scene(),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),tri=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const wu={w:{value:Array.from({length:N},V4)},e:{value:V2(1,1)},chop:{value:1}};
 // x, z: whole waves in the tile. z: height, w: phase
 const wm=new THREE.ShaderMaterial({uniforms:wu,depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 u;uniform vec4 w[${N}];uniform vec2 e;uniform float chop;
void main(){vec2 x=u,d=vec2(0.);
 // water moves in circles, so crests are narrow and troughs are wide: look up where the water here came from
 if(chop>0.)for(int i=0;i<${N};i++){vec4 q=w[i];d+=normalize(q.xy)*q.z*sin(6.2831853*dot(q.xy,x)+q.w);}x+=d*e.x*chop;
 float h=0.,c=0.;vec2 s=vec2(0.);for(int i=0;i<${N};i++){vec4 q=w[i];float p=6.2831853*dot(q.xy,x)+q.w,a=q.z*6.2831853*e.x;h+=q.z*cos(p);s-=q.xy*a*sin(p);c+=length(q.xy)*a*cos(p);}
 s/=max(.45,1.-c*chop);gl_FragColor=vec4(h*e.y*.5+.5,clamp(s*.5+.5,0.,1.),c*.5+.5);}`});
 const quad=new THREE.Mesh(tri,wm);quad.frustumCulled=false;sc.add(quad);
 const rng1=s=>()=>{s=s*16807%2147483647;return s/2147483647};
 function make(name){cur=name;const S=SET[name],r=rng1(name.length*7919+5),kp=G0/S.peak,cox=.0081;g=S.g;W=S.L.map((L,c)=>{const[a,b]=S.n[c],o=[],used={},dl=Math.log(b/a)/N;let v=0,H=0;
   for(let i=0;i<N;i++){let nx=0,nz=0;for(let t=0;t<40;t++){const n=a*Math.exp((i+r())*dl),th=S.to+(r()+r()+r()-1.5)*(c?1.5:1.0);nx=Math.round(n*Math.cos(th));nz=Math.round(n*Math.sin(th));if((nx||nz)&&!used[nx+','+nz])break}used[nx+','+nz]=1;
    const k=G0*Math.hypot(nx,nz)/L,A=Math.sqrt(cox*dl)/k*Math.exp(-.625*(kp/k)**2)*S.amp;v+=A*A*k*k/2;H+=A*A/2;o.push({nx,nz,k,A,w:Math.sqrt(S.g*k),p:r()*G0})}
   return{L,o,v,H:Math.sqrt(H)*4.2}});tick=0}
 const target=(n,m)=>new THREE.WebGLRenderTarget(n,m,{type:type(),depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping});
 function tiles(){const t=Q.tier,n=t?128:96;if(tierWas!==t){tierWas=t;if(RT)RT.forEach(q=>q.dispose());RT=[0,1,2].map(()=>{const q=target(n,n);q.texture.anisotropy=[2,4,8][t];return q});u.swA.value=RT[0].texture;u.swB.value=RT[1].texture;u.swC.value=RT[2].texture;tick=0}
  const now=U.uT.value;quad.material=wm;
  for(let c=0;c<3;c++){if(!t&&tick&&(c>1||(tick+c)%2))continue;const q=W[c];q.o.forEach((o,i)=>wu.w.value[i].set(o.nx,o.nz,o.A,(o.p-o.w*now)%G0));wu.e.value.set(1/q.L,1/q.H);wu.chop.value=t||!tick?1:0;R.setRenderTarget(RT[c]);R.render(sc,oc)}
  R.setRenderTarget(null)}
 // x, z in m: place of the camera on the sea, with full precision
 function place(x,z){for(let c=0;c<3;c++){const q=W[c],f=v=>v/q.L-Math.floor(v/q.L);u.swO.value[c].set(f(x),f(z),1000/q.L,q.v)}u.swR.value.set(W[0].H,W[1].H,W[2].H,SET[cur].base)}
 // height of the water at a place in m, for things that float
 function at(x,z){let h=0;const t=U.uT.value;for(let c=0;c<2;c++){const q=W[c];for(const o of q.o)h+=o.A*Math.cos(G0*((o.nx*x+o.nz*z)/q.L%1)+o.p-o.w*t)}return h}

 // ----- a small picture of the sky as seen from the water, for reflections: direction across, height up (more room near the horizon) -----
 let dome=null;const zero=new THREE.Matrix3().set(0,0,0,0,0,0,0,0,0);
 function sky(bg,flat,quad0,su){if(!pr){pr=target(128,48);pr.texture.wrapT=THREE.ClampToEdgeWrapping;const X=64,Y=16,P=[],D=[],I=[];for(let j=0;j<=Y;j++)for(let i=0;i<=X;i++){const a=(i/X-.5)*G0,e=Math.max(.004,(j/Y)**2*1.5708);P.push(i/X*2-1,j/Y*2-1,0);D.push(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e))}
   for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const a=j*(X+1)+i,b=a+X+1;I.push(a,a+1,b,b,a+1,b+1)}dome=new THREE.BufferGeometry();dome.setAttribute('position',new THREE.Float32BufferAttribute(P,3));dome.setAttribute('aD',new THREE.Float32BufferAttribute(D,3));dome.setIndex(I)}
  const keep=[su.uV.value,su.uH.value,su.uPx.value,su.uSr.value,su.uSt.value],g0=quad0.geometry;su.uV.value=zero;su.uH.value=.01;su.uPx.value=.03;su.uSr.value=1e-6;su.uSt.value=0;u.swSky.value=u.swMir.value=blank;quad0.geometry=dome;
  R.setRenderTarget(pr);R.render(bg,flat);R.setRenderTarget(null);quad0.geometry=g0;[su.uV.value,su.uH.value,su.uPx.value,su.uSr.value,su.uSt.value]=keep}
 const blank=new THREE.DataTexture(new Uint8Array([0,0,0,0]),1,1);blank.needsUpdate=true;

 // ----- the mirrored picture: the same scene seen from under the water, drawn small. Upside down on the screen, so faces keep their front side -----
 const mc=new THREE.PerspectiveCamera(),mR=new THREE.Matrix4(),mS=new THREE.Matrix4().makeScale(1,-1,1),pl=new THREE.Plane(),q4=V4(),nM=new THREE.Vector3(0,1,0),cc=new THREE.Color();mc.matrixAutoUpdate=mc.matrixWorldAutoUpdate=false;
 function mirror(scn,y,hide,lift=.02){R.getDrawingBufferSize(vs);const w=Math.ceil(vs.x/3),h=Math.ceil(vs.y/3);if(!mir)mir=new THREE.WebGLRenderTarget(w,h,{type:type(),depthBuffer:true});else if(mir.width!==w||mir.height!==h)mir.setSize(w,h);
  cam.updateMatrixWorld();mR.set(1,0,0,0, 0,-1,0,2*y, 0,0,1,0, 0,0,0,1);mc.matrixWorld.multiplyMatrices(mR,cam.matrixWorld).multiply(mS);mc.matrixWorldInverse.copy(mc.matrixWorld).invert();mc.near=cam.near;mc.far=cam.far;mc.projectionMatrix.copy(cam.projectionMatrix);
  // cut off everything under the water (Lengyel's slanted near plane)
  pl.set(nM,-y-lift).applyMatrix4(mc.matrixWorldInverse);const e=mc.projectionMatrix.elements;q4.set((Math.sign(pl.normal.x)+e[8])/e[0],(Math.sign(pl.normal.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  const k=2/(pl.normal.x*q4.x+pl.normal.y*q4.y+pl.normal.z*q4.z+pl.constant*q4.w);e[2]=pl.normal.x*k;e[6]=pl.normal.y*k;e[10]=pl.normal.z*k+1;e[14]=pl.constant*k;mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
  hide=hide.concat(scn.children.filter(o=>o.isPoints)); // drops would be too big in the small picture
  const was=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);u.swMir.value=blank;R.getClearColor(cc);const al=R.getClearAlpha();R.setRenderTarget(mir);R.setClearColor(0,0);R.clear();R.shadowMap.autoUpdate=false;R.render(scn,mc);cost=R.info.render.triangles;R.shadowMap.autoUpdate=true;R.setRenderTarget(null);R.setClearColor(cc,al);hide.forEach((o,i)=>o.visible=was[i]);
  u.swMir.value=mir.texture}
 const vs=new THREE.Vector2();

 // once per frame while Earth is in view. su: numbers of the big shader, X: km flown, h: km up, y: height of the water in the scene, near: 1 if water is close by
 function frame(su,bg,flat,quad0,fg,back,ship,X,h,y,near){if(cur!=='ocean')make('ocean');const on=h<14;if(on){tiles();place(X*1000+cam.position.x,cam.position.z)}
  // the capsule floats: it goes up and down with the waves, and a lid without color hides what is under water
  const fl=on&&y>-.5;if(fl){const w=at(X*1000,0);ship.position.y+=(w-.15-ship.position.y)*.2;if(!lid){lid=new THREE.Mesh(new THREE.PlaneGeometry(9,9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({colorWrite:false}));lid.renderOrder=-50}lid.position.y=w;fg.add(lid)}else if(lid&&lid.parent){fg.remove(lid);ship.position.y=0}
  if(tick%4===0)sky(bg,flat,quad0,su);u.swSky.value=pr.texture;
  const m=near&&Q.tier>1&&h<.14;if(m)mirror(fg,y,lid?[back,lid]:[back]);else u.swMir.value=blank;u.swN.value.set(on?1:0,near&&Q.tier>1&&h<.2?h*1000:0,m?1:0,0);
  const s=Splash.at;if(s)u.swP.value.set((s.x-cam.position.x)/1000,(s.z-cam.position.z)/1000,s.t,s.b);else u.swP.value.w=0;tick++}

 // ----- lakes: once per frame while the land is drawn -----
 const LK={lkM:{value:null},lkV:{value:V2(1,1)},lkO:{value:V4()},lkW:{value:V4()}},dv=new THREE.Vector3();
 function lake(){if(!Lake.visible)return;const k=G.w.star?'trap':'titan';if(cur!==k)make(k);tiles();place(0,0);tick++;
  // a mirror only if there is liquid ahead and close by
  const c=cam.position,y=Land.lake;let see=0;if(Q.tier>1&&c.y-y<90){cam.getWorldDirection(dv);const a0=Math.atan2(dv.z,dv.x),f=Math.atan(Math.tan(cam.fov*DEG/2)*cam.aspect);for(const q of[-.8,0,.8])for(const l of[6,18,45,90,170,300]){const a=a0+q*f;if(Land.h(c.x+Math.cos(a)*l,c.z+Math.sin(a)*l)<y)see=1}}
  if(see){mirror(scene,y,[Lake]);LK.lkM.value=mir.texture;R.getDrawingBufferSize(vs);LK.lkV.value.copy(vs)}else LK.lkM.value=blank;LK.lkO.value.set(see,0,0,0);
  const p=Rover.p,d=y-Land.h(p.x,p.z);LK.lkW.value.set(p.x,p.z,G.mode==='drive'&&d>0&&d<2?Math.min(.12,Math.abs(Rover.sp)*.05):0,U.uT.value)}

 // ----- for the big shader in 31_space.js. Lengths in km from the camera, like there -----
 const GLSL=`uniform sampler2D swA,swB,swC,swSky,swMir;uniform vec4 swO[3];uniform vec4 swN,swP,swR;uniform highp mat3 uV;uniform highp vec2 uF;
float swH(vec2 q){return (textureLod(swA,swO[0].xy+q*swO[0].z,0.).r*2.-1.)*swR.x+(textureLod(swB,swO[1].xy+q*swO[1].z,1.).r*2.-1.)*swR.y;}
// height in m, slope along x and z, how sharp the crest is. q: place, sv: spread of the slopes that are too small to see
vec4 seaWaves(inout vec2 q,vec3 rd,vec2 gx,vec2 gy,inout float sv){sv=.044;if(swN.x<.5)return vec4(0.);
#if STEPS>10
 // follow the ray over crests and troughs, so that near waves stand up and hide what is behind them
 if(swN.y>0.){float dn=max(-rd.y,1e-4),A=1.5,f=min(1.,130.*dn/A);A*=f;if(f>.04){vec2 d=rd.xz/dn*.001;float a=A,ha=0.,b=A;q-=d*A;for(int i=0;i<9;i++){b=A-2.*A*(float(i)+1.)/9.;float h=swH(q+d*(A-b))*f;if(h>b){ha=h-b;break;}a=b;}
  float ga=a-swH(q+d*(A-a))*f;q+=d*(A-mix(a,b,clamp(ga/max(ga+ha,1e-4),0.,1.)));}}
#endif
 float w1=max(length(gx),length(gy)),w0=min(length(gx),length(gy)),fp=max(w0,w1/float(STEPS>10?8:STEPS>7?4:2));
 vec4 a=textureGrad(swA,swO[0].xy+q*swO[0].z,gx*swO[0].z,gy*swO[0].z)*2.-1.,b=textureGrad(swB,swO[1].xy+q*swO[1].z,gx*swO[1].z,gy*swO[1].z)*2.-1.;
#if STEPS>7
 // the same waves from another part of the tile take turns, so that the eye finds no pattern from high up
 b=mix(b,textureGrad(swB,swO[1].xy+q*swO[1].z+vec2(.37,.61),gx*swO[1].z,gy*swO[1].z)*2.-1.,smoothstep(.42,.58,textureLod(uT2,q*2.1+.3,0.).r));
#endif
 vec3 lost=smoothstep(vec3(-5.),vec3(-1.5),log2(fp*vec3(swO[0].z,swO[1].z,swO[2].z)));sv=swR.w+dot(lost,vec3(swO[0].w,swO[1].w,swO[2].w));
#if STEPS>7
 vec4 c=textureGrad(swC,swO[2].xy+q*swO[2].z,gx*swO[2].z,gy*swO[2].z)*2.-1.;
#else
 vec4 c=vec4(0.);sv+=swO[2].w*(1.-lost.z);
#endif
 vec4 o=vec4(a.x*swR.x+b.x*swR.y,a.yz+b.yz+c.yz,a.w+b.w+c.w*.7);
 // rings from a splash: long waves run ahead, short ones follow (phase g t t / 4 r)
 if(swP.w>0.){vec2 e=(q-swP.xy)*1000.;float r=max(length(e),swP.w*.3),t=max(swP.z,.01),k=9.81*t*t/(4.*r*r),m=k*swP.w*.45;o.yz-=e/r*.42*exp(-pow(log(max(m,1e-4)),2.)*.9)*exp(-r/(swP.w*9.))*sin(k*r)*smoothstep(1.,.2,fp*1000.*k);}
 return o;}
vec3 seaSky(vec3 r,float lod){float e=asin(clamp(r.y,0.,1.));return textureLod(swSky,vec2(atan(r.z,r.x)/6.2831853+.5,sqrt(e/1.5708)),lod).rgb;}
// col: light from inside the water. n: slope of the water here. sunE: sunlight that arrives. P: place in km from the camera
vec3 seaLight(vec3 col,vec3 rd,vec3 n,vec3 N,vec3 P,float sv,vec3 sunE,vec3 uS,float day){float sg=sqrt(sv),nv=max(.015,-dot(rd,n));
 float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*sg*sqrt(sg)*sg); // mean over slopes too small to see (Bruneton 2010)
 vec3 r=reflect(rd,n);r.y=abs(r.y)+sg*.55*(1.-nv);r=normalize(r);vec3 c=seaSky(r,1.+5.*sg)*day;
#if STEPS>10
 if(swN.z>.5){float D=clamp(length(P.xz-swP.xy*step(.001,swP.w))*1000.,4.,400.);vec3 M=P+r*D*.001;M.y=2.*P.y-M.y;M=M*uV;vec2 s=M.xy/(-M.z*uF)*.5+.5;if(M.z<0.&&s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){vec4 m=texture2D(swMir,vec2(s.x,1.-s.y));c=c*(1.-min(m.a,1.))+m.rgb;}}
#endif
 vec3 h=normalize(uS-rd);float nh=max(.001,dot(n,h)),v2=max(sv,.004)*2.,D2=exp((nh*nh-1.)/(nh*nh*v2))/(3.14159*v2*nh*nh*nh*nh);
 return col*(1.-F)+c*F+sunE*D2*(.02+.98*pow(1.-max(0.,dot(uS,h)),5.))*.25/max(nv,.12);}
`;
 return{u,GLSL,frame,make,tiles,place,at,mirror,lake,LK,redo(){tick=0},SET,get mir(){return mir},get cost(){return cost},get cur(){return cur}}})();
