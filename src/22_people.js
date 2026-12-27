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
 return{make}})();
