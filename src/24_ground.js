// ===== Single things on the land: boulders and ice blocks, samples, dust devils and vapor plumes =====
// One big stone. seed changes the shape, c the color, st the kind (see Rocks.rockGeo)
const BoulderGeo={};
function makeBoulder(s,seed,c,st){st=st||(G.w&&STONES[G.w.id]?STONES[G.w.id][0]:'sharp');const k=st+seed,g=BoulderGeo[k]||(BoulderGeo[k]=Rocks.rockGeo(seed+20,s>2?17:7,st));
 const m=new THREE.Mesh(g,RockFX.make({color:c,roughness:G.w&&G.w.kind===3?.42:.94}));m.scale.set(s,s*1.15,s);m.castShadow=m.receiveShadow=true;return m}

// Sample colors on the cards show them as eyes see them there. Under orange air the light already does most of that, so the stone itself is grayer
function trueColor(c){const q=new THREE.Color(c),h={};q.getHSL(h);return q.setHSL(h.h,h.s*[1,.6,.25,.9,.3][G.w.kind],h.l*(G.w.kind===2?1.25:1))}
// What is left of a sample when it lies on the ground: a stone with broken pieces, a bright patch of frost, or loose soil
function makeSample(k,x,z){const r=rng((x*13+z*7)|0),soft=k.hard<=.4,parts=[],icy=/ice|frost|clean|cold|perox|melt|icec/.test(k.id),st=k.id==='peb'?'round':icy?'ice':k.id==='slab'||k.id==='mud'||k.id==='old'?'slab':soft?'worn':'sharp';
 const one=(s,dx,dz,sq,sd)=>{const g=Rocks.rockGeo(sd+30,s>.4?6:3,st),o=new THREE.Object3D();o.position.set(dx,Land.h(x+dx,z+dz)-Land.h(x,z)+s*(soft?.0:.04),dz);o.rotation.set((r()-.5)*.25,r()*6,(r()-.5)*.25);o.scale.set(s,s*sq,s);o.updateMatrix();g.applyMatrix4(o.matrix);g.deleteAttribute('uv');parts.push(g)};
 one(soft?.62:.78,0,0,soft?.42:.95,1);const n=k.id==='berry'?0:7;for(let i=0;i<n;i++){const a=r()*TAU,d=.8+r()*r()*1.7;one((.10+.22*r()*r())*(soft?.8:1.1),Math.sin(a)*d,Math.cos(a)*d,soft?.6:.9,2+i%3)}
 if(k.id==='berry')for(let i=0;i<46;i++){const a=r()*TAU,d=.5+r()*1.5,s=.028+r()*.028,g=new THREE.IcosahedronGeometry(s,1);g.deleteAttribute('uv');g.translate(Math.sin(a)*d,Land.h(x+Math.sin(a)*d,z+Math.cos(a)*d)-Land.h(x,z)+s*.6,Math.cos(a)*d);parts.push(g)}
 let N=0;for(const g of parts)N+=g.attributes.position.count;const P=new Float32Array(N*3),Q3=new Float32Array(N*3);let o=0;for(const g of parts){P.set(g.attributes.position.array,o);Q3.set(g.attributes.normal.array,o);o+=g.attributes.position.array.length;g.dispose()}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q3,3));
 const m=new THREE.Mesh(g,RockFX.make({color:trueColor(k.c),roughness:icy?.45:.94}));m.castShadow=m.receiveShadow=true;m.position.set(x,Land.h(x,z),z);return m}

// A tall, soft column made of many see-through puffs. spin above .5: a dust devil that turns and leans. Otherwise vapor
// that shoots up from a crack into empty space and falls back in wide arcs, because there is no air to hold it up.
function makeColumn(r0,r1,h,c,spin,op){const devil=spin>.5,n=devil?110:260,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
 const a=new Float32Array(n*4),r=rng(17);for(let i=0;i<n;i++)a.set([(i+r())/n,r(),r(),r()],i*4);g.setAttribute('aR',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:Object.assign({},U,{uC:{value:new THREE.Color(c)},uO:{value:op},uR:{value:new THREE.Vector3(r0,r1,h)}}),
  vertexShader:`attribute vec4 aR;varying vec2 vQ;varying float vA,vL;varying vec3 vWP;uniform vec3 uR,uSun;uniform float uT;
void main(){vQ=uv;vec3 p;float s;${devil?`
 float t=fract(aR.x+uT*(.05+.05*aR.y)),y=pow(t,1.25),w=mix(uR.x,uR.y,y*y)*(.55+.6*aR.z);if(y<.12)w*=1.+(1.-y/.12)*1.6*aR.w; // a skirt of dust at the foot
 float an=aR.y*6.283+uT*(2.6-1.5*y)*(1.+.3*aR.w);p=vec3(cos(an)*w,y*uR.z,sin(an)*w);p.x+=sin(y*3.+uT*.35)*uR.z*.10*y;p.z+=cos(y*2.3+uT*.27)*uR.z*.07*y;
 s=mix(uR.x*1.5,uR.y*1.5,y)*(.7+.7*aR.w);vA=smoothstep(0.,.05,t)*pow(1.-t,1.1);vL=.75+.35*dot(normalize(vec3(p.x,.01,p.z)),uSun);`:`
 float t=fract(aR.x+uT*(.022+.01*aR.y)),v=2.*sqrt(uR.z)*(.72+.28*aR.z);float y=v*t*2.*sqrt(uR.z)*.5*2.*(1.-t);float sp=(.12+.88*aR.w)*uR.y*2.2;float an=aR.y*6.283;
 p=vec3(cos(an)*sp*t+(aR.z-.5)*uR.x*2.,y,sin(an)*sp*t*.6+(aR.y-.5)*uR.x*7.);s=mix(uR.x*2.,uR.y*1.4,pow(t,.6));vA=smoothstep(0.,.03,t)*pow(1.-t,1.6)*mix(1.,.22,smoothstep(0.,.5,t));vL=1.;`}
 vec4 w4=modelMatrix*vec4(p,1.);vWP=w4.xyz;vec4 e=viewMatrix*w4;float ro=aR.z*6.283+uT*.2*(aR.w-.5);vec2 k=position.xy*s;${devil?'e.xy+=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*k;':'e.xy+=k*vec2(1.,3.2);'}vA*=smoothstep(2.,12.,-e.z);gl_Position=projectionMatrix*e;}`,
  fragmentShader:`uniform highp sampler2D uNZ;varying vec2 vQ;varying float vA,vL;varying vec3 vWP;uniform vec3 uC;uniform vec3 uLit;uniform float uO;
`+LANDFX.haze()+`void main(){vec2 q=vQ*2.-1.;float d=1.-dot(q,q);if(d<=0.)discard;float n=texture2D(uNZ,vQ*.31+vA*.02).x;float a=uO*vA*d*d*${devil?'smoothstep(.28,.72,n+d*.18)*.5':'(.6+.4*n)*.11'};
 vec3 c=uC*vL*uLit;${typeof HAZE!=='undefined'?'c=haze(c,vWP);':''}gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});m.fragmentShader=LANDFX.uniq(m.fragmentShader);
 const M=new THREE.Mesh(g,m);M.renderOrder=3;M.frustumCulled=false;return M}
