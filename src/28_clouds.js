// ===== Clouds with real depth over the launch site and the sea at home =====
// Two kinds, as on a day with good launch weather. Lengths are in km.
//  - Fair weather cumulus: flat bottoms near 1 km where rising air gets cool enough, heads up to 2.7 km. Four small heads stand on the way of the rocket.
//  - Altocumulus: a thin broken layer of small rolls near 5.2 km.
// Launch rules forbid thick cloud that reaches freezing air (lightning), so neither is thicker than that.
// How it is drawn: a ray walks through both layers and reads a tiling 3D noise (Perlin-Worley). This goes into a small picture of its own:
// (sunlight, sky light, distance, how solid), so the backdrop shader can put the right amount of air in front.
// The part between the camera and the ship is left out there and drawn as a veil over the ship. Tier 0 has none of this.
const Clouds=(()=>{
 const N=64,CU=[1,2.75],AC=[5.05,5.45],PER=96; // every pattern repeats after 96 km
 // --- the noise: r Perlin-Worley (billows), g fine Worley (wisps). Worked out a few slices at a time after the first picture is up
 let vol=null,job=null;
 function*bake(){const n3=N*N*N,rnd=rng(77),D=new Uint8Array(n3*2),M=N-1;
  // round cells: every point only reaches the voxels less than one cell away
  const worley=function*(f){const o=new Float32Array(n3).fill(1),c=N/f,c2=1/(c*c);
   for(let k=0;k<f;k++){for(let j=0;j<f;j++)for(let i=0;i<f;i++){const x=(i+rnd())*c,y=(j+rnd())*c,z=(k+rnd())*c;
     for(let w=Math.ceil(z-c);w<=z+c;w++){const dz=(w-z)*(w-z);for(let v=Math.ceil(y-c);v<=y+c;v++){const dy=dz+(v-y)*(v-y);if(dy*c2>=1)continue;const b=((w&M)*N+(v&M))*N;
       for(let u=Math.ceil(x-c);u<=x+c;u++){const q=(dy+(u-x)*(u-x))*c2,p=b+(u&M);if(q<o[p])o[p]=q}}}}if(k%4===3)yield}
   for(let i=0;i<n3;i++)o[i]=1-Math.sqrt(o[i]);return o};
  // Perlin noise with a random slope at each corner
  const perlin=function*(f,o,a){const g=new Float32Array(f*f*f*3),c=N/f;for(let i=0;i<g.length;i+=3){const z=rnd()*2-1,t=rnd()*TAU,r=Math.sqrt(1-z*z);g[i]=r*Math.cos(t);g[i+1]=r*Math.sin(t);g[i+2]=z}
   const F=new Float32Array(N),S=new Float32Array(N),I=new Int32Array(N);for(let i=0;i<N;i++){const t=i/c;I[i]=t|0;const e=F[i]=t-I[i];S[i]=e*e*e*(e*(e*6-15)+10)}
   for(let z=0;z<N;z++){const k0=I[z]*f,k1=(I[z]+1)%f*f,fz=F[z],sz=S[z];for(let y=0;y<N;y++){const j0=I[y],j1=(j0+1)%f,fy=F[y],sy=S[y],A=(k0+j0)*f,B=(k0+j1)*f,C=(k1+j0)*f,E=(k1+j1)*f;
     for(let x=0;x<N;x++){const i0=I[x],i1=(i0+1)%f,fx=F[x],sx=S[x],h=(b,Y,Z)=>{const p=(b+i0)*3,q=(b+i1)*3,m=g[p]*fx+g[p+1]*Y+g[p+2]*Z,n=g[q]*(fx-1)+g[q+1]*Y+g[q+2]*Z;return m+(n-m)*sx};
      const a0=h(A,fy,fz),a1=h(B,fy-1,fz),b0=h(C,fy,fz-1),b1=h(E,fy-1,fz-1),p=a0+(a1-a0)*sy,q=b0+(b1-b0)*sy;o[(z*N+y)*N+x]+=(p+(q-p)*sz)*a}}if(z%16===15)yield}};
  const P=new Float32Array(n3);yield*perlin(4,P,1);yield*perlin(8,P,.5);yield*perlin(16,P,.25);
  const a=yield*worley(4),b=yield*worley(8),c=yield*worley(16);
  for(let i=0;i<n3;i++){const w=a[i]*.625+b[i]*.25+c[i]*.125,p=clamp(P[i]*.85+.5);D[i*2]=clamp((w+p*(1-w)-.32)/.62)*255;D[i*2+1]=clamp((b[i]*.6+c[i]*.4)*1.25)*255}
  yield;const t=new THREE.Data3DTexture(D,N,N,N);t.format=THREE.RGFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.unpackAlignment=1;t.needsUpdate=true;vol=t}
 const work=()=>{if(vol)return;if(!job)job=bake();const t=performance.now();while(!vol&&performance.now()-t<6)job.next();if(!vol)setTimeout(work,30)};
 const ready=()=>{if(!job)job=bake();while(!vol)job.next();return vol};
 setTimeout(work,2500);

 const u={uCn:{value:null},uCq:{value:new THREE.Vector4()},uCw:{value:new THREE.Vector2()},uCv:{value:0},uCp0:{value:new THREE.Vector4(0,0,0,0)},
  uH1:{value:new THREE.Vector4()},uH2:{value:new THREE.Vector4()},uCt:{value:null},uCs:{value:new THREE.Vector4(1,1,1,1)},uCd:{value:.1},uCc:{value:new THREE.Vector3(1,1,1)},uCf:{value:new THREE.Vector4()}};
 // ---- what stands where. q: km east and south of the start, h: km up, l: which level of the noise to read
 const FIELD=`uniform highp sampler3D uCn;uniform vec4 uCq,uCp0,uH1,uH2;uniform vec2 uCw;uniform float uCv;uniform vec4 uCf;
// the flame under the ship lights the cloud around it
vec3 cvFire(vec3 p){p-=uCf.xyz;p.y=p.y>0.?p.y:min(0.,p.y+.14);return vec3(1.,.40,.11)*uCf.w*exp(-length(p)*30.);}
// how much cumulus wants to be here: groups with open sky between them. uCp0: middle, reach and strength of the open place around the start, where the four heads stand
float cvCu(vec2 q){vec4 w=textureLod(uT2,(q+uCw)/24.,1.);float c=smoothstep(.52+uCq.z,.86+uCq.z,w.r*.62+w.g*.38+.02);
 vec2 d=(q-uCp0.xy)/uCp0.z;float r=dot(d,d);c*=mix(1.,smoothstep(1.,2.6,r),uCp0.w);return r<1.?max(c,uCp0.w*.021):c;}
// the hole the rocket leaves: a tube around its way that opens behind it. w: from (x,h) to (x,h)
float cvHole(vec2 q,float h,vec4 w){float b=w.w+.055-h;if(w.w<=w.y||b<0.)return 1.;float k=(h-w.y)/(w.w-w.y),d=length(vec2(q.x-mix(w.x,w.z,k),q.y));if(d>.45)return 1.;
 float r=min(.02+.38*sqrt(b),.19)*(.72+.56*textureLod(uT2,q*2.3+h*vec2(1.7,2.9),1.).g);return smoothstep(r*.8,r*1.12,d)*(1.+.8*smoothstep(r*1.5,r*1.1,d));}
// the four heads on the way: middle and size
float cvHeads(vec2 q,float h,float l,bool fine){if(uCp0.w<.5)return 0.;vec3 p=vec3(q.x,h,q.y);float e=0.;
 for(int i=0;i<4;i++){vec4 k=i==0?vec4(-.06,1.25,-.44,.46):i==1?vec4(.02,1.72,-.03,.46):i==2?vec4(-.32,2.12,-.56,.40):vec4(.06,2.5,-.06,.44);
  vec3 v=(p-k.xyz)/k.w;v.y*=i==1||i==3?1.7:1.2;e=max(e,1.-dot(v,v));}
 if(e<=0.)return 0.;e=sqrt(e);float d=textureLod(uCn,p/.9,l+1.).r-1.+e*.74;if(d<=0.)return 0.;
 if(fine)d-=(1.-textureLod(uCn,p/.45+.2,l+1.).g)*.17+(1.-textureLod(uCn,p/.13,l+2.).g)*.09;return clamp(d*5.,0.,1.);}
float cvD(vec2 q,float h,float c,float l,bool fine){
 if(h<3.5){if(c<=.022)return c<.02?0.:cvHeads(q,h,l,fine);float top=.45+1.05*c,y=(h-${CU[0]}.)/top;if(y<0.||y>1.)return 0.;
  float e=c*smoothstep(0.,.07,y)*(1.-y*y*y*.75);vec4 n=textureLod(uCn,vec3(q+uCw,h*1.15).xzy/3.,l);float d=n.r-1.+e*.86;if(d<=0.)return 0.;
  if(fine){float g=textureLod(uCn,vec3(q+uCw,h).xzy/.75+.31,l+1.).g;d-=(1.-g)*.17*(1.-.6*smoothstep(.0,.45,d));}
  return clamp(d*4.2,0.,1.);}
 float y=(h-${AC[0]})/${(AC[1]-AC[0]).toFixed(2)};if(y<0.||y>1.)return 0.;
 vec4 n=textureLod(uCn,vec3((q+uCw)*vec2(1.,.75),h).xzy/3.+.5,l);float d=n.r-1.+c*(1.-abs(y-.4)*1.1);if(d<=0.)return 0.;
 if(fine)d-=(1.-textureLod(uCn,vec3(q+uCw,h).xzy/.8+.2,l+1.).g)*.20;return clamp(d*3.,0.,1.);}
float cvAc(vec2 q){vec4 w=textureLod(uT2,(q+uCw)/48.+.4,1.);return max(.80*smoothstep(.40,.84,w.a*.7+w.g*.3),uCp0.w*.62*(1.-smoothstep(.7,2.2,length(q-vec2(.4,-.5)))));}
`;
 // ---- light. od: cloud between here and the Sun. Light that bounces many times gets deeper and spreads evenly
 const LIGHT=`float cvHG(float g,float m){float a=1.-g*g,b=1.+g*g-2.*g*m;return a/(b*sqrt(b));}
float cvSun(vec2 q,float h,float c,float l,vec3 S){float o=0.,a=0.;for(int i=0;i<LS;i++){float b=i==0?.07:i==1?.20:i==2?.46:1.;
#if LS==2
  b=i==0?.12:.45;
#endif
  float m=(a+b)*.5;o+=cvD(q+S.xz*m,h+S.y*m,c,l+1.,i==0)*(b-a);a=b;}return o;}
// x: sunlight, y: light of the sky
vec2 cvLit(vec2 q,float h,float c,float l,float d,vec3 S,float mu){float o=cvSun(q,h,c,l,S)*24.;
 float p=min(3.4,.72*cvHG(.72,mu)+.62*cvHG(-.18,mu)); // most light goes on forward: that is the bright rim
 float A=.52*p*exp(-o)+.44*exp(-o*.30)+.24*exp(-o*.075);bool low=h<3.5;float y=low?(h-${CU[0]}.)/1.3:(h-${AC[0]})/.4;
 return vec2(A*mix(.80,1.,smoothstep(0.,.5,d)),mix(.55,1.15,clamp(y,0.,1.)));}
`;
 const PASS=`varying vec3 vD;uniform vec3 uS;uniform float uR,uH,uPx,uCd;uniform sampler2D uT2;
${FIELD}${LIGHT}
float Tr=1.,mu,j;vec3 Su=vec3(0.),rd;
// steps get longer with the distance, and longer still through open sky
void walk(float a,float b,float n,bool low){if(b<=a)return;float t=a,big=(b-a)/n,s,ds;bool sky=false;
 for(int i=0;i<MS;i++){if(t>=b)return;ds=min(big,max(.05,t*GR))*(sky?1.7:1.);ds=min(ds,b-t);s=t+ds*j;t+=ds;vec2 p=rd.xz*s;float h=uH+rd.y*s+dot(p,p)/(2.*uR),l=log2(max(max(s*uPx*40.,ds*4.),1e-3));vec2 q=uCq.xy+p;
  float c=low?cvCu(q):cvAc(q);sky=c<.02;if(sky)continue;l=max(0.,l);float d=cvD(q,h,c,l,true);if(d<=0.)continue;float o=cvHole(q,h,low?uH1:uH2);d*=o*(1.-smoothstep(45.,85.,s));if(d<=.003)continue;
  float w=1.-exp(-d*ds*(low?mix(13.,30.,smoothstep(.1,.6,s)):7.));Su+=Tr*w*vec3(cvLit(q,h,c,l,d,uS,mu)*vec2(1.-.7*clamp(o-1.,0.,1.),1.),s);Tr*=1.-w;if(Tr<.02)return;}}
// where the ray is between two heights
vec2 slab(float lo,float hi,float end){float b=rd.y,z=1./(2.*uR)*max(1.-b*b,1e-6);vec2 r;
 // height along the ray: uH + b s + z s s
 float dl=b*b-4.*z*(uH-lo),dh=b*b-4.*z*(uH-hi),h0=uH;float up=(-b+sqrt(max(dh,0.)))/(2.*z);
 if(h0>hi){if(b>=0.||dh<=0.)return vec2(1.,0.);float a=2.*(h0-hi)/(-b+sqrt(dh));return vec2(a,min(end,dl>0.?2.*(h0-lo)/(-b+sqrt(dl)):up));}
 float o=2.*(hi-h0)/(b+sqrt(max(b*b+4.*z*(hi-h0),0.)));
 if(h0<lo)return vec2(2.*(lo-h0)/(b+sqrt(b*b+4.*z*(lo-h0))),min(end,o));
 if(b<0.&&dl>0.)o=2.*(h0-lo)/(-b+sqrt(dl));return vec2(0.,min(end,o));}
// each pixel in a block of 2 x 2 starts at another quarter of a step. The backdrop averages exactly such blocks, so there are no bands and no grain
void main(){rd=normalize(vD);mu=dot(rd,uS);vec2 m=mod(floor(gl_FragCoord.xy),2.);j=.125+.25*(m.x+m.y==1.?2.+m.x:m.x);
 float z=max(1.-rd.y*rd.y,1e-6)/(2.*uR),g=rd.y*rd.y-4.*z*uH,end=85.;if(rd.y<0.&&g>0.)end=min(end,2.*uH/(-rd.y+sqrt(g)));
 vec2 a=slab(${CU[0]}.,${CU[1]},end),b=slab(${AC[0]},${AC[1]},end);a.x=max(a.x,uCd);b.x=max(b.x,uCd);
 if(uH<4.){walk(a.x,a.y,CS,true);if(Tr>.02)walk(b.x,b.y,AS,false);}else{walk(b.x,b.y,AS,false);if(Tr>.02)walk(a.x,a.y,CS,true);}
 gl_FragColor=vec4(Su,1.-Tr)*uCv;}`;
 // the veil between the camera and the ship. Thinner than real cloud, so that you never lose the rocket
 const VEIL=`varying vec3 vD;uniform vec3 uS,uE,uCc;uniform float uR,uH,uPx,uCd;uniform sampler2D uT2;
${FIELD}${LIGHT}
void main(){vec3 rd=normalize(vD),S=vec3(0.);vec2 m=mod(floor(gl_FragCoord.xy),2.);float j=.31+.125*(m.x+m.y==1.?2.+m.x:m.x);float T=1.,mu=dot(rd,uS),ds=uCd/float(VS);
 for(int i=0;i<VS;i++){float s=(float(i)+j)*ds,h=uH+rd.y*s;vec2 q=uCq.xy+rd.xz*s;bool low=h<3.5;float c=low?cvCu(q):cvAc(q),d=cvD(q,h,c,.6,false);if(d<=0.)continue;d*=min(1.1,cvHole(q,h,low?uH1:uH2));
  d*=.25+1.5*textureLod(uCn,vec3(q,h).xzy/.31,0.).g;float w=1.-exp(-d*ds*(low?7.5:5.));vec2 L=cvLit(q,h,c,0.,d,uS,mu);
  S+=T*w*(uE*(uCc*L.x+vec3(.13,.19,.28)*L.y)*.3183+cvFire(vec3(q.x,h,q.y)));T*=1.-w;}
 T=1.-T;gl_FragColor=vec4(S,T)*uCv*min(1.,.78/max(T,.01));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
 // ---- for the backdrop shader in 31_space.js: reads the small picture, and the shadows on the ground
 const GLSL=`uniform sampler2D uCt;uniform vec4 uCs;
#define LS 2
${FIELD}
vec4 cvRead(){vec2 q=gl_FragCoord.xy*uCs.xy,o=uCs.zw*.5;return .25*(texture2D(uCt,q+o)+texture2D(uCt,q-o)+texture2D(uCt,q+vec2(o.x,-o.y))+texture2D(uCt,q+vec2(-o.x,o.y)));}
float cvShade(vec2 q,vec3 S,float fp){vec2 k=S.xz/max(S.y,.2);vec2 a=q+k*1.25;float l=max(0.,log2(fp*21.));return 1.-.62*smoothstep(0.,.5,cvD(a,1.25,cvCu(a),l+1.,false));}
`;
 const VERT='varying vec3 vD;uniform highp mat3 uV;uniform highp vec2 uF;void main(){vD=uV*vec3(position.xy*uF,-1.);gl_Position=vec4(position.xy,0.,1.);}';
 let S=null,C=null,Qd=null,rt=null,veil=null,mats={},X=0,launch=false,way=0;const vs=new THREE.Vector2(),empty=new THREE.DataTexture(new Uint8Array(4),1,1);empty.needsUpdate=true;u.uCt.value=empty;
 const mat=(kind,all)=>{const k=kind+Q.tier;if(!mats[k]){const f=Q.tier>1;mats[k]=new THREE.ShaderMaterial(Object.assign({uniforms:all,vertexShader:VERT,depthTest:false,depthWrite:false,
   defines:{CS:f?'40.':'20.',AS:f?'14.':'8.',MS:f?76:42,GR:f?'.04':'.08',LS:f?4:2,VS:f?6:4},fragmentShader:kind?VEIL:PASS},kind?{transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}:{}))}return mats[k]};
 const track=(w,lo,hi,x,h)=>{if(h<lo-.35){w.set(x,h,x,h);return}if(h>w.w&&w.w<hi+.05){if(w.y===w.w)w.y=h-.001;w.z=x;w.w=h}}; // a hole stays when the ship falls back
 return{GLSL,u,on:()=>Q.tier>0&&HDR,
  // a new flight. fg: scene of the ship. all: uniforms of the backdrop (the clouds use its camera and Sun)
  setup(fg,all,quad,isLaunch,earth){launch=isLaunch;u.uH1.value.set(0,0,0,0);u.uH2.value.set(0,0,0,0);u.uCv.value=0;u.uCt.value=empty;
   if(!veil){Qd=new THREE.Mesh(quad.geometry);Qd.frustumCulled=false;S=new THREE.Scene();S.add(Qd);C=new THREE.OrthographicCamera(-1,1,1,-1,0,1);veil=new THREE.Mesh(quad.geometry);veil.frustumCulled=false;veil.renderOrder=60;fg.add(veil)}
   veil.visible=false;this.all=all;if(earth&&this.on())u.uCn.value=ready()},
  // once per picture, before the backdrop. h: km of the ship, X0: km flown, fire: power of the engine, sk: size of the backdrop picture
  frame(earth,h,X0,fire,sk){if(!veil)return;const c=cam.position,a=this.all,hc=a.uH.value,v=earth&&this.on()?1-smooth(26,42,hc):0;u.uCv.value=v;veil.visible=false;if(!v){u.uCt.value=empty;return}
   u.uCn.value=ready();const far=launch?0:PER*Math.floor(X0/PER);u.uCq.value.set(X0-far+c.x/1000,c.z/1000,launch?0:.07,0);u.uCw.value.set(U.uT.value*.003%PER,0);
   u.uCp0.value.set(-.1,-.3,1.05,launch?1:0);if(launch){track(u.uH1.value,CU[0],CU[1],X0,h);track(u.uH2.value,AC[0],AC[1],X0,h)}
   const D=Math.max(.02,c.length()/1000);u.uCd.value=D;R.getDrawingBufferSize(vs);const W=HDR?Math.ceil(vs.x*sk):vs.x,H=HDR?Math.ceil(vs.y*sk):vs.y,k=Q.tier>1?.48:.36,w=Math.ceil(vs.x*k),q=Math.ceil(vs.y*k);
   if(!rt)rt=new THREE.WebGLRenderTarget(w,q,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false});else if(rt.width!==w||rt.height!==q)rt.setSize(w,q);
   u.uCs.value.set(1/W,1/H,1/w,1/q);u.uCt.value=empty;Qd.material=mat(0,Object.assign(this.mix||(this.mix={}),a,u));R.setRenderTarget(rt);R.render(S,C);R.setRenderTarget(null);u.uCt.value=rt.texture;
   // is the camera, or the way to the ship, inside a layer?
   const lo=Math.min(hc,h)-.02,hi=Math.max(hc,h)+.02;if(hi>CU[0]&&lo<CU[1]||hi>AC[0]&&lo<AC[1]){const y=Math.max(.05,a.uS.value.y),e=(b,m)=>Math.exp(-(b*8*Math.exp(-hc/8)+m*1.5*Math.exp(-hc/1.5))/y),B=a.uB.value,M=a.uMi.value;
    u.uCc.value.set(e(B.x,M.x),e(B.y,M.y),e(B.z,M.z));u.uCf.value.set(u.uCq.value.x-c.x/1000,h-.03,0,launch?fire*1.5:0);veil.material=mat(1,this.mix);veil.visible=true}}}})();
