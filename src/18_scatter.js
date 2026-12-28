// ===== The sky of each world, worked out from what its air does to light =====
// Air.solve(spec, height of the sun) follows sunlight down through 48 layers of air, with gas (Rayleigh scattering, the same forward
// and back) and dust or haze (Mie scattering, mostly forward). Light scattered once keeps its exact pattern around the sun. Light
// scattered many times comes from the delta-Eddington equations (Joseph 1976), with the ground giving some light back. The planet is
// round, so the air toward the horizon is thick but not endless. It runs once per landing, in about a millisecond, and gives:
//  sun (light that is left at the ground), up (light from the whole sky on flat ground), and a table with one row of heights over
//  the horizon for each of: light scattered many times, once by gas, once by dust. The sky dome only looks these three up.
const Air=(()=>{const NL=48,NE=64,PI=Math.PI;
 // height over the horizon of table column i, finer near the horizon
 const elOf=i=>(i/(NE-1))**2*PI/2;
 // s: R planet radius, Hg and Hd scale heights (km); per color red, green, blue: tg and td optical depth of gas and dust, w how much of
 // the light the dust gives back, g how much forward; A ground; cap: light comes evenly from a cloud deck above instead of from the sun
 function solve(s,el){const mu=Math.max(.02,Math.sin(el)),out={sun:[0,0,0],up:[0,0,0],lut:new Float32Array(NE*3*4)},top=8*Math.max(s.Hg,s.Hd),z=[],dz=[];
  for(let k=0;k<NL;k++){const a=1-k/NL,b=1-(k+1)/NL;z.push(top*(a*a+b*b)/2);dz.push(top*(a*a-b*b))}
  // length of a slanted path through a layer, compared with straight up
  const slant=(m,h)=>{const q=s.R/(s.R+h);return 1/Math.sqrt(Math.max(1e-9,1-(1-m*m)*q*q))},Ms=z.map(h=>slant(mu,h)),E=s.cap?0:1;
  for(let c=0;c<3;c++){const tg=s.tg[c],td=s.td[c],g=s.g[c],f=g*g,w0=s.w[c],A=s.A[c],T=[],W=[],Gp=[],Fg=[],Fd=[],B=[];let path=0;
   for(let k=0;k<NL;k++){const a=tg*Math.exp(-z[k]/s.Hg)*dz[k]/s.Hg,b=td*Math.exp(-z[k]/s.Hd)*dz[k]/s.Hd,wb=w0*(1-f),b2=b*(1-w0*f),t=a+b2+1e-9,wg=s.wg?s.wg[c]:1;
    T[k]=t;W[k]=Math.min(.99999,(a*wg+b*wb)/t);Gp[k]=b*wb*(g/(1+g))/(a*wg+b*wb+1e-12);Fg[k]=a*wg/t;Fd[k]=b*w0/t;B[k]=E*Math.exp(-path-t*Ms[k]/2);path+=t*Ms[k]}
   const Eg=E*Math.exp(-path);out.sun[c]=Eg;
   // light in all directions: I0 + I1 * (up is positive), one unknown I0 per layer, solved as a band matrix
   const lo=[],di=[],hi=[],rh=[],q=1/(4*PI);
   const J=(k)=>{const d=(T[k]+T[k+1])/2,wg=(W[k]*Gp[k]+W[k+1]*Gp[k+1])/2;return[1/(d*(1-wg)),3*wg*mu*q*(B[k]+B[k+1])/2/(1-wg)]}; // I1 between k and k+1 = a*(I0[k+1]-I0[k])-b
   for(let k=0;k<NL;k++){let l=0,d=3*(1-W[k])*T[k],h=0,r=3*W[k]*q*B[k]*T[k];
    if(k>0){const[a,b]=J(k-1);l-=a;d+=a;r-=b}else{const x=2/3+(1-W[0]*Gp[0])*T[0]/2;d+=1/x;r+=(s.cap?s.cap[c]/PI:0)/x} // no light comes from above but the sun, or the deck
    if(k<NL-1){const[a,b]=J(k);h-=a;d+=a;r+=b}else{const x=2/3*(1+A);d+=(1-A)/x;r+=A*mu*Eg/PI/x}
    lo[k]=l;di[k]=d;hi[k]=h;rh[k]=r}
   for(let k=1;k<NL;k++){const m=lo[k]/di[k-1];di[k]-=m*hi[k-1];rh[k]-=m*rh[k-1]}
   const I0=[];for(let k=NL-1;k>=0;k--)I0[k]=(rh[k]-(k<NL-1?hi[k]*I0[k+1]:0))/di[k];
   const I1=I0.map((v,k)=>{const n=[];if(k>0){const[a,b]=J(k-1);n.push(a*(v-I0[k-1])-b)}if(k<NL-1){const[a,b]=J(k);n.push(a*(I0[k+1]-v)-b)}return n.reduce((x,y)=>x+y)/n.length});
   // what an eye at the ground sees
   for(let i=0;i<NE;i++){const m=Math.sin(elOf(i));let t=1,M=0,G=0,D=0;for(let k=NL-1;k>=0;k--){const e=Math.exp(-T[k]*slant(m,z[k])),x=t*(1-e);M+=x*W[k]*Math.max(0,I0[k]-Gp[k]*I1[k]*m);G+=x*Fg[k]*B[k]*q;D+=x*Fd[k]*B[k]*q;t*=e}
    if(s.cap)M+=t*s.cap[c]/PI;out.lut[i*4+c]=M;out.lut[(NE+i)*4+c]=G;out.lut[(2*NE+i)*4+c]=D}
   // light on flat ground: the slow part, plus the scattered-once part averaged over the sky
   const last=NL-1;out.up[c]=PI*Math.max(0,I0[last]-2/3*I1[last]*1)}
  return out}
 // Fog where it is real: it needs liquid to rise from, so only at lakes. [loss of light per metre, height in metres]
 const FOG={titan:[1.6e-3,9],trap:[7e-4,12]};
 function fog(w,site){const f=w.sites[site]&&w.sites[site].lake&&FOG[w.id];if(f)U.uFog.value.set(f[0],1/f[1],Land.lake,0);else U.uFog.value.set(0,1,0,0)}
 // The shadow that hills throw through the air. One small map per landing: from each place, look toward the sun for the highest ridge line
 let rt=null,mat=null,qs=null,qc=null,want=0;
 const lit=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);lit.needsUpdate=true;U.uHill.value=lit;
 const level=t=>{U.uAirS.value.x=t>1?want:0};
 function shafts(w){const s=U.uSun.value,L=LOOK[w.id];want=0;if(HDR&&L.air&&L.rad){
   if(!rt){rt=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
    mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uA:U.uH,uS:{value:s}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
     fragmentShader:`precision highp sampler2D;uniform sampler2D uA;uniform vec3 uS;float H(vec2 p){return texelFetch(uA,ivec2(mod(floor(p+.5),1024.)),0).r;}
void main(){vec2 p=floor(gl_FragCoord.xy)*2.+.5,a=normalize(uS.xz);float e=uS.y/length(uS.xz),t=H(p),d=1.5;for(int i=0;i<48;i++){t=max(t,H(p+a*d)-d*4.*e);d=d*1.08+.6;}gl_FragColor=vec4(t,0.,0.,1.);}`});
    qs=new THREE.Scene();qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const m=new THREE.Mesh(g,mat);m.frustumCulled=false;qs.add(m)}
   const o=R.getRenderTarget();R.setRenderTarget(rt);R.render(qs,qc);R.setRenderTarget(o);U.uHill.value=rt.texture;
   let hi=-1e9;for(let z=-2048;z<2048;z+=32)for(let x=-2048;x<2048;x+=32)hi=Math.max(hi,Land.h(x,z));U.uAirS.value.y=hi;U.uAirS.value.z=Math.max(2,300*L.soft);want=8}
  level(Q.tier)}
 // Sunlight left at height h (km) for a sun at sine m, for the air numbers in 31_space.js. Ozone (Earth) takes a little green and red
 const through=(a,h,m,oz)=>{const e=Math.asin(clamp(m,-1,1))/DEG,s=e>-3?1/(Math.max(m,0)+.50572*Math.pow(Math.max(e,-3)+6.07995,-1.6364)):40;
  return[0,1,2].map(c=>Math.exp(-s*(a.b[c]*a.H*Math.exp(-h/a.H)+a.m[c]*a.Hm*Math.exp(-h/a.Hm)*(1-(a.al?a.al[c]*.6:.6))+(oz?[.008,.014,.0015][c]*clamp((40-h)/25):0))))};
 return{solve,through,elOf,NE,fog,shafts,level}})();
