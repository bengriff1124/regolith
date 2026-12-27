// ===== Single things on the land: boulders and ice blocks, samples, dust devils and vapor plumes =====
// One big stone. seed changes the shape, c the color, st the kind (see Rocks.rockGeo)
const BoulderGeo={};
function makeBoulder(s,seed,c,st){st=st||(G.w&&STONES[G.w.id]?STONES[G.w.id][0]:'sharp');const k=st+seed,g=BoulderGeo[k]||(BoulderGeo[k]=Rocks.rockGeo(seed+20,s>2?17:7,st));
 const m=new THREE.Mesh(g,RockFX.make({color:c,roughness:G.w&&G.w.kind===3?.42:.94}));m.scale.set(s,s*1.15,s);m.castShadow=m.receiveShadow=true;return m}

// Sample colors on the cards show them as eyes see them there. Under orange air the light already does most of that, so the stone itself is grayer
function trueColor(c){const q=new THREE.Color(c),h={};q.getHSL(h);return q.setHSL(h.h,h.s*[1,.6,.12,.9,.3][G.w.kind],h.l*(G.w.kind===2?1.25:1))}
// What is left of a sample when it lies on the ground: a stone with broken pieces, a bright patch of frost, or loose soil
function makeSample(k,x,z){const r=rng((x*13+z*7)|0),soft=k.hard<=.4,parts=[],icy=/ice|frost|clean|cold|perox|melt|icec/.test(k.id),st=k.id==='peb'?'round':icy?'ice':k.id==='slab'||k.id==='mud'||k.id==='old'?'slab':soft?'worn':'sharp';
 const one=(s,dx,dz,sq,sd)=>{const g=Rocks.rockGeo(sd+30,s>.4?6:3,st),o=new THREE.Object3D();o.position.set(dx,Land.h(x+dx,z+dz)-Land.h(x,z)+s*(soft?.0:.04),dz);o.rotation.set((r()-.5)*.25,r()*6,(r()-.5)*.25);o.scale.set(s,s*sq,s);o.updateMatrix();g.applyMatrix4(o.matrix);g.deleteAttribute('uv');parts.push(g)};
 one(soft?.62:.78,0,0,soft?.42:.95,1);const n=k.id==='berry'?0:7;for(let i=0;i<n;i++){const a=r()*TAU,d=.8+r()*r()*1.7;one((.10+.22*r()*r())*(soft?.8:1.1),Math.sin(a)*d,Math.cos(a)*d,soft?.6:.9,2+i%3)}
 if(k.id==='berry')for(let i=0;i<46;i++){const a=r()*TAU,d=.5+r()*1.5,s=.028+r()*.028,g=new THREE.IcosahedronGeometry(s,1);g.deleteAttribute('uv');g.translate(Math.sin(a)*d,Land.h(x+Math.sin(a)*d,z+Math.cos(a)*d)-Land.h(x,z)+s*.6,Math.cos(a)*d);parts.push(g)}
 let N=0;for(const g of parts)N+=g.attributes.position.count;const P=new Float32Array(N*3),Q3=new Float32Array(N*3);let o=0;for(const g of parts){P.set(g.attributes.position.array,o);Q3.set(g.attributes.normal.array,o);o+=g.attributes.position.array.length;g.dispose()}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q3,3));
 const m=new THREE.Mesh(g,RockFX.make({color:trueColor(k.c),roughness:icy?.45:.94}));m.castShadow=m.receiveShadow=true;m.position.set(x,Land.h(x,z),z);return m}

// A dust devil: a hollow, turning wall of dust with a skirt of heavier grains at its foot. It is cut into sheets that face the camera,
// so that hills, stones and the rover stand in front of it, inside it or behind it as they should.
// The wall turns at about 11 m/s: quick near the ground, where it is narrow, and slower higher up. Dust climbs at about 2 m/s.
function makeDevil(r0,r1,h,c,op){const n=18,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1,1,10);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
 const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=i;g.setAttribute('aI',new THREE.InstancedBufferAttribute(a,1));g.instanceCount=n;
 const u=Object.assign({},U,{uC:{value:new THREE.Color(c)},uO:{value:op},uGo:{value:1},uR:{value:new THREE.Vector3(r0,r1,h)},uM:{value:n}});
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:u,vertexShader:`attribute float aI;uniform highp vec3 uR;uniform float uM;uniform highp float uT;varying vec3 vWP,vP;
vec2 lean(float y){return vec2(sin(y*4.2+uT*.31),cos(y*3.1+uT*.23)-1.)*uR.z*.035*y+vec2(y*y*uR.z*.10,0.);}
void main(){vec3 o=modelMatrix[3].xyz;vec2 f=o.xz-cameraPosition.xz;f/=max(length(f),.01);float y=pow(uv.y,1.7),W=mix(uR.x*2.6,uR.y*1.5,min(1.,y*1.5)),z=1.-2.*(aI+.5)/uM;
 vec2 p=lean(y)+f*z*W+vec2(-f.y,f.x)*position.x*2.*W;vP=vec3(p,y).xzy;vWP=o+vec3(p.x,y*uR.z,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}`,
  fragmentShader:`uniform highp sampler2D uNZ;varying vec3 vWP,vP;uniform highp vec3 uR;uniform vec3 uC,uLit;uniform highp vec3 uSun;uniform float uO,uM,uGo;uniform highp float uT;
`+LANDFX.haze()+`vec2 lean(float y){return vec2(sin(y*4.2+uT*.31),cos(y*3.1+uT*.23)-1.)*uR.z*.035*y+vec2(y*y*uR.z*.10,0.);}
void main(){float y=vP.y,H=y*uR.z;vec2 d=vP.xz-lean(y);float l=length(d),R=mix(uR.x,uR.y,pow(y,.8)),q=l/R;
 // the wall, thinner dust inside, and the skirt
 float wall=exp(-pow((q-.8)/.26,2.)),core=.30*smoothstep(1.,.4,q),sk=exp(-H*.75)*exp(-pow((l-R*1.25)/(R*.7),2.))*1.3,D=wall+core+sk;if(D<.02)discard;
 // the turning: two copies of the pattern take turns, so that it never winds up into threads
 float an=atan(d.y,d.x)/6.2831853,w=11./(6.28*R)*(q<1.?1.:1./(q*q)),t1=fract(uT*.45),t2=fract(uT*.45+.5),k=abs(2.*t1-1.),n=0.;
 for(int i=0;i<2;i++){float t=i<1?t1:t2,s=an-w*t/.45,v=H-2.*t/.45;vec2 e=i<1?vec2(0.):vec2(.37,.61);
  vec4 a=textureLod(uNZ,vec2(s*1.+v*.012,v*.021+q*.13)+e,0.),b=textureLod(uNZ,vec2(s*2.+v*.03,v*.055+q*.3)+e.yx,0.);n+=(a.x*.55+b.z*.45)*(i<1?1.-k:k);}
 D*=smoothstep(.34,.70,n)*1.5;D*=(1.-.75*smoothstep(.0,.8,y))*smoothstep(1.,.75,y)*mix(1.,1.7,exp(-H*.12))*smoothstep(uGo*1.25,uGo*1.25-.25,y)*min(1.,uGo*2.);
 float near=smoothstep(.6,5.,distance(vWP,cameraPosition)),th=2.*mix(uR.x*2.6,uR.y*1.5,min(1.,y*1.5))/uM; // how thick this sheet of dust is
 float a=(1.-exp(-D*th*uO*.17))*near;if(a<.003)discard;
 vec3 V=normalize(vWP-cameraPosition);float mu=dot(V,uSun),sd=dot(d/max(l,.01),normalize(uSun.xz));
 vec3 c=uC*uLit*(.95+.32*sd*min(1.,q)+.9*pow(max(mu,0.),5.))*(.86+.3*n);gl_FragColor=vec4(haze(c,vWP),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});m.fragmentShader=LANDFX.uniq(m.fragmentShader);const M=new THREE.Mesh(g,m);M.renderOrder=3;M.frustumCulled=false;M.userData.go=u.uGo;
 M.onBeforeRender=()=>{const k=[7,12,n][Q.tier];g.instanceCount=k;u.uM.value=k};return M}

// A tall, soft column made of many see-through puffs: a dust devil when spin is above .5 (see above). Otherwise vapor
// that shoots up from a crack into empty space and falls back in wide arcs, because there is no air to hold it up.
function makeColumn(r0,r1,h,c,spin,op){if(spin>.5)return makeDevil(r0*1.15,r1*.8,h,c,op);const n=260,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
 const a=new Float32Array(n*4),r=rng(17);for(let i=0;i<n;i++)a.set([(i+r())/n,r(),r(),r()],i*4);g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:Object.assign({},U,{uC:{value:new THREE.Color(c)},uO:{value:op},uR:{value:new THREE.Vector3(r0,r1,h)}}),
  vertexShader:`attribute vec4 aR;varying vec2 vQ;varying float vA,vL;varying vec3 vWP;uniform vec3 uR,uSun;uniform float uT;
void main(){vQ=uv;vec3 p;float s;
 float t=fract(aR.x+uT*(.022+.01*aR.y)),v=2.*sqrt(uR.z)*(.72+.28*aR.z);float y=v*t*2.*sqrt(uR.z)*.5*2.*(1.-t);float sp=(.12+.88*aR.w)*uR.y*2.2;float an=aR.y*6.283;
 p=vec3(cos(an)*sp*t+(aR.z-.5)*uR.x*2.,y,sin(an)*sp*t*.6+(aR.y-.5)*uR.x*7.);s=mix(uR.x*2.,uR.y*1.4,pow(t,.6));vA=smoothstep(0.,.03,t)*pow(1.-t,1.6)*mix(1.,.22,smoothstep(0.,.5,t));vL=1.;
 vec4 w4=modelMatrix*vec4(p,1.);vWP=w4.xyz;vec4 e=viewMatrix*w4;vec2 k=position.xy*s;e.xy+=k*vec2(1.,3.2);vA*=smoothstep(2.,12.,-e.z);gl_Position=projectionMatrix*e;}`,
  fragmentShader:`uniform highp sampler2D uNZ;varying vec2 vQ;varying float vA,vL;varying vec3 vWP;uniform vec3 uC;uniform vec3 uLit;uniform float uO;
`+LANDFX.haze()+`void main(){vec2 q=vQ*2.-1.;float d=1.-dot(q,q);if(d<=0.)discard;float n=texture2D(uNZ,vQ*.31+vA*.02).x;float a=uO*vA*d*d*(.6+.4*n)*.11;
 vec3 c=uC*vL*uLit;${typeof HAZE!=='undefined'?'c=haze(c,vWP);':''}gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});m.fragmentShader=LANDFX.uniq(m.fragmentShader);
 const M=new THREE.Mesh(g,m);M.renderOrder=3;M.frustumCulled=false;return M}
