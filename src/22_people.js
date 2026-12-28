// ===== The crew in their suits: a face behind a clear visor, and a body that breathes, looks around and gives way when the rover moves =====
const Crew=(()=>{let cut=null;const faces={},PV=new THREE.Vector3(0,.74,0);
 // the visor is taken out of the suit's shape once, so that you can look through it
 function split(){if(cut)return cut;const e=Kit.geo('astro');if(!e)return null;const g=e.main,I=g.index.array,P=g.attributes.position.array,M=g.attributes.aM.array,a=[],b=[];
  for(let i=0;i<I.length;i+=3){const v=I[i];(M[v*4]===46&&P[v*3+1]>.7?b:a).push(I[i],I[i+1],I[i+2])}
  const mk=L=>{const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(new THREE.BufferAttribute(new(P.length/3>65535?Uint32Array:Uint16Array)(L),1));q.boundingSphere=g.boundingSphere;return q};return cut={suit:mk(a),visor:mk(b),fine:e.fine}}
 // a face: a grid of 49 x 49 points at the measured depth, with the picture on it. The eyes are at the origin
 function face(id){if(faces[id])return faces[id];const h=window.HEADS&&HEADS[id];if(!h)return null;const N=49,d=Uint8Array.from(atob(h[1]),c=>c.charCodeAt(0)),P=[],T=[],I=[],S=.26;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=d[j*N+i];P.push(-(i/(N-1)-.5)*S,(.5-j/(N-1))*S-.012,v===255?.08:(v/120-.6)*.1);T.push(i/(N-1),1-j/(N-1))}
  const ok=(a,b,c)=>{const x=d[a],y=d[b],z=d[c];return Math.max(x,y,z)<200&&Math.max(x,y,z)-Math.min(x,y,z)<120};for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const a=j*N+i,b=a+1,c=a+N,e=c+1;if(ok(a,c,b))I.push(a,c,b);if(ok(b,c,e))I.push(b,c,e)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);g.computeVertexNormals();
  const t=new THREE.Texture(),im=new Image();t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;im.onload=()=>{t.image=im;t.needsUpdate=true};im.src=h[0];
  return faces[id]=new THREE.Mesh(g,onLand(new THREE.MeshStandardMaterial({map:t,roughness:.55,envMapIntensity:.8,emissive:'#fff',emissiveMap:t,emissiveIntensity:.14,side:THREE.DoubleSide})))}
 const dark=onLand(new THREE.MeshStandardMaterial({color:'#1b1d1f',roughness:.9,side:THREE.BackSide})),shell=new THREE.SphereGeometry(1,20,14);
 // thin gold on clear plastic: you see through it from the front, and it mirrors at the edges
 const glass=onLand(new THREE.MeshStandardMaterial({color:'#e2b56a',roughness:.06,metalness:1,transparent:true,depthWrite:false})),g0=glass.onBeforeCompile,k0=glass.customProgramCacheKey.bind(glass);
 glass.customProgramCacheKey=()=>k0()+'visor';glass.onBeforeCompile=(s,r)=>{g0.call(glass,s,r);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float vf=1.-saturate(abs(dot(normal,normalize(vViewPosition))));diffuseColor.a=clamp(mix(.09,.95,vf*vf*vf)+max(0.,dot(outgoingLight,vec3(.33))-1.2)*.4,0.,1.);\n#include <opaque_fragment>')};
 const vA=new THREE.Vector3(),vB=new THREE.Vector3(),qA=new THREE.Quaternion();
 // o: paint, trim, dust, low as in Kit.mat; who: whose face
 function make(o,who,seed=0){const c=split(),g=new THREE.Group();if(!c)return g;Kit.load();const m=Kit.mat({...o,alive:1}),u=m.userData.u,s=new THREE.Mesh(c.suit,m),v=new THREE.Mesh(c.visor,glass),head=new THREE.Group(),in_=new THREE.Mesh(shell,dark);s.castShadow=s.receiveShadow=true;g.add(s);
  if(c.fine){const f=new THREE.Mesh(c.fine,m);f.receiveShadow=true;g.add(f);s.onBeforeRender=()=>{f.visible=Q.tier>0&&cam.position.distanceTo(vA.setFromMatrixPosition(g.matrixWorld))<45*(Q.tier>1?1:.4)}}
  in_.scale.set(.150,.166,.160);in_.position.set(0,.895-PV.y,-.005);head.add(in_);const f=face(who);if(f){const q=f.clone();q.position.set(0,.915-PV.y,-.078);head.add(q)}v.position.copy(PV).negate();v.renderOrder=3;head.add(v);head.rotation.order='YXZ';g.add(head);
  const L=u.uLean.value,H=u.uHead.value,p0=new THREE.Vector3(NaN),v0=new THREE.Vector3(),pull=new THREE.Vector3(),sp=new THREE.Vector3(),at=new THREE.Vector3();let last=0,yaw=0,pit=0,look=0,next=2+seed*3,t=seed*7;
  // the seat pushes, the body follows late: leaning back when pulling away, forward when braking, outward in turns, down on bumps
  g.userData.mat=m;g.userData.live=(rig,steer)=>{const now=performance.now(),dt=(now-last)/1000;if(dt<.004)return;last=now;const p=rig.position;if(dt>.3||p.distanceTo(p0)>3||p0.x!==p0.x){p0.copy(p);v0.set(0,0,0);return}
   t+=dt;vA.subVectors(p,p0).divideScalar(dt);p0.copy(p);vB.subVectors(vA,v0).divideScalar(dt).clampLength(0,14);const sp0=vA.length();v0.copy(vA);vB.applyQuaternion(qA.copy(rig.quaternion).invert());pull.lerp(vB,1-Math.exp(-dt*9));
   vA.copy(pull).multiplyScalar(-.012);vA.x=clamp(vA.x,-.045,.045);vA.y=clamp(vA.y*.45,-.016,.012);vA.z=clamp(vA.z,-.05,.04);for(let k=0;k<2;k++){sp.addScaledVector(vB.subVectors(vA,at),70*dt*.5).multiplyScalar(Math.exp(-9*dt*.5));at.addScaledVector(sp,dt*.5)}at.clampLength(0,.07);
   if((next-=dt)<0){look=look?0:(Math.random()-.5)*(sp0<1?1.5:.6);next=look?1.2+Math.random()*1.6:3+Math.random()*5}
   const k=1-Math.exp(-dt*5);yaw+=(clamp(steer*1.2+look,-.85,.85)-yaw)*k;pit+=(clamp(-.05-at.z*1.6+at.y*3+(look?.06:0),-.2,.2)-pit)*k;pose()};
  function pose(){const b=Math.sin(t*1.7);L.set(at.x,at.y+b*.0016,at.z,b);H.set(yaw,pit);head.position.set(PV.x+L.x,PV.y+L.y,PV.z+L.z);head.rotation.set(pit,yaw,0)}pose();return g}
 // ----- the same suit, standing up. The seated shape is bent straight once: thighs and shins turn at hip and knee, one arm hangs, the other can wave -----
 let up=null;
 function rise(){if(up)return up;const e=Kit.geo('astro');if(!e)return null;const g=e.main,P0=g.attributes.position.array,N0=g.attributes.normal.array,M=g.attributes.aM.array,n=P0.length/3,V=(a,b,c)=>new THREE.Vector3(a,b,c),S=t=>{t=clamp(t);return t*t*(3-2*t)};
  // a limb: two bones that turn from their seated direction to a new one. The bend is spread over a hand's width
  const limb=(a,b,c,d1,d2,flip)=>{a=V(...a);b=V(...b);c=V(...c);if(flip)for(const q of[a,b,c])q.x*=-1;const u1=b.clone().sub(a),l1=u1.length(),u2=c.clone().sub(b);u1.normalize();u2.normalize();d1=V(...d1).normalize();d2=V(...d2).normalize();if(flip){d1.x*=-1;d2.x*=-1}
   const q1=new THREE.Quaternion().setFromUnitVectors(u1,d1),q2=new THREE.Quaternion().setFromUnitVectors(u2,d2),m=u1.clone().add(u2).normalize(),k=a.clone().addScaledVector(d1,l1),A=V(),B=V(),q=new THREE.Quaternion();
   return{q1,a,at(p,v){const w=S((p.clone().sub(b).dot(m)+.08)/.16);A.copy(p).sub(a).applyQuaternion(q1).add(a);B.copy(p).sub(b).applyQuaternion(q2).add(k);p.lerpVectors(A,B,w);v.applyQuaternion(q.copy(q1).slerp(q2,w))}}};
  const LEG=[[.105,.12,0],[.175,.2,-.45],[.165,-.15,-.56]],ARM=[[.215,.6,.03],[.325,.36,-.12],[.2,.405,-.345]],leg=[0,1].map(f=>limb(...LEG,[.055,-1,-.02],[.02,-1,.03],f)),arm=[limb(...ARM,[.30,-1,.02],[.06,-1,-.30],0),limb(...ARM,[.80,-.12,-.18],[.12,1,-.12],1)];
  const P=new Float32Array(P0.length),N=new Int8Array(N0.length),kind=new Uint8Array(n),p=V(),v=V(),T=V(),TN=V(); // kind: 0 body, 1 waving arm, 2 head, 3 visor, 4 left out
  for(let i=0;i<n;i++){p.fromArray(P0,i*3);v.set(N0[i*4],N0[i*4+1],N0[i*4+2]);const L=M[i*4]>>3,f=p.x<0?1:0;
   if(L===9&&p.y<.75){arm[f].at(p,v);kind[i]=f}else if(L===10)leg[f].at(p,v);
   else if(p.y>.752&&Math.hypot(p.x,p.z)<.215&&p.z<.176){kind[i]=M[i*4]===46?3:2}
   else if(p.z<-.27&&p.y<.5)kind[i]=4; // the steering bar stays in the rover
   else if(L===11){const w=S((-p.z-.0)/.16)*(1-S((p.y-.14)/.16));if(w>0){T.copy(p).sub(leg[f].a).applyQuaternion(leg[f].q1).add(leg[f].a);p.lerp(T,w);TN.copy(v).applyQuaternion(leg[f].q1);v.lerp(TN,w)}const sl=1-S((p.y-.10)/.22);p.x*=1-.13*sl;p.z=p.z*(1-.24*sl)+.01*sl}
   v.normalize().multiplyScalar(127);p.toArray(P,i*3);N[i*4]=v.x;N[i*4+1]=v.y;N[i*4+2]=v.z}
  const B=[[],[],[],[]];for(const q of[e.main,e.fine])if(q){const I=q.index.array;for(let i=0;i<I.length;i+=3){const k=Math.max(kind[I[i]],kind[I[i+1]],kind[I[i+2]]);if(k<4)B[k].push(I[i],I[i+1],I[i+2])}}
  const at={...g.attributes,position:new THREE.BufferAttribute(P,3),normal:new THREE.BufferAttribute(N,4,true)};
  return up={geo:B.map(L=>{const q=new THREE.BufferGeometry();for(const k in at)q.setAttribute(k,at[k]);q.setIndex(L);q.computeBoundingSphere();return q}),sh:V(-.215,.6,.03),foot:-.80}}
 // who stands there. userData.tick(dt, camera): breathes and looks around; userData.wave=1 makes them turn to you and wave
 function stand(o,who,seed=0){const u=rise(),g=new THREE.Group();if(!u)return g;Kit.load();const m=Kit.mat(o),b=new THREE.Group(),mesh=(k,mt)=>{const q=new THREE.Mesh(u.geo[k],mt);q.castShadow=q.receiveShadow=k<3;return q};b.position.y=-u.foot;g.add(b);b.add(mesh(0,m));
  const arm=new THREE.Group(),am=mesh(1,m);arm.position.copy(u.sh);am.position.copy(u.sh).negate();arm.add(am);b.add(arm);const head=new THREE.Group(),v=mesh(3,glass),hm=mesh(2,m),in_=new THREE.Mesh(shell,dark),f=face(who);head.position.copy(PV);v.position.copy(PV).negate();hm.position.copy(v.position);head.rotation.order='YXZ';v.renderOrder=3;in_.scale.set(.150,.166,.160);in_.position.set(0,.895-PV.y,-.005);head.add(hm,v,in_);if(f){const q=f.clone();q.position.set(0,.915-PV.y,-.078);head.add(q)}b.add(head);
  let t=seed*5,w=0,yaw=0,lk=0,nx=1+seed;const D=g.userData;D.mat=m;D.wave=0;D.tick=(dt,at)=>{t+=dt;D.wave=Math.max(0,D.wave-dt);w+=((D.wave>0?1:0)-w)*(1-Math.exp(-dt*7));if((nx-=dt)<0){lk=lk?0:(Math.random()-.5)*.9;nx=lk?1.5:3+Math.random()*4}
   let to=lk;if(at){vA.copy(at);g.worldToLocal(vA);const a=clamp(Math.atan2(-vA.x,-vA.z),-.8,.8);to=lerp(lk*.5+a*.5,a,w)}yaw+=(to-yaw)*(1-Math.exp(-dt*4));head.rotation.set(-.02+Math.sin(t*.7)*.015,yaw,0);
   const br=Math.sin(t*1.6);b.scale.y=1+br*.0015;b.rotation.z=Math.sin(t*.45)*.008;b.rotation.y=yaw*.18;arm.rotation.set(lerp(.05,0,w),0,lerp(1.42,.12+Math.sin(t*8)*.2,w))};D.tick(0);return g}
 return{make,stand}})();
