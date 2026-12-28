// ===== Renderer, sun, haze, shadows, contact shading, and the picture pipeline (Post) =====
// How the light works
//  - Everything is worked out in linear light. On the land, lit ground comes out near .1 to .4 on every world.
//  - One sun. Close to the camera focus a sharp shadow map follows it; a second, coarse map covers about 340 m.
//    Hills shade the land through the baked map in uN.
//  - The air of each world is described once (uHz...). The sky dome and the haze over far land both use it, so they meet.
//  - Post draws the scene into a half-float picture with MSAA, adds bloom and corner shading, then develops it like film.
const HDR=(()=>{const g=document.createElement('canvas').getContext('webgl2');if(!g)return false;
 const ok=!!(g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float'));
 const l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext();return ok})();
// The canvas itself needs smooth edges only when the scene is drawn straight to it (light quality, or no half-float pictures)
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:!HDR||SAVE.q===0,powerPreference:'high-performance'});
R.toneMapping=THREE.CustomToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.autoClear=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(58,1,.15,14000);
const sun=new THREE.DirectionalLight('#fff',3),sunFar=new THREE.DirectionalLight('#fff',0),hemi=new THREE.HemisphereLight('#fff','#777',1);
scene.fog=new THREE.FogExp2(0,0); // only a switch: it turns on hazeLand() and the contact shading in every built-in material
const SHB=[18,170]; // half width in metres of the near and the far shadow map
for(const[l,n,s]of[[sun,2048,SHB[0]],[sunFar,1024,SHB[1]]]){
 l.castShadow=true;l.shadow.mapSize.set(n,n);const c=l.shadow.camera;c.left=c.bottom=-s;c.right=c.top=s;c.near=1;c.far=640;
 l.shadow.bias=0;l.shadow.normalBias=l===sun?.025:.18;scene.add(l,l.target)}
sunFar.shadow.autoUpdate=false;scene.add(hemi);

const U={uH:{value:null},uN:{value:null},uK:{value:0},uC1:{value:new THREE.Color()},uC2:{value:new THREE.Color()},uC3:{value:new THREE.Color()},
 uT:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uLake:{value:-1e4},uDet:{value:1},
 // the air: loss of light per metre for red, green and blue; 1 / scale height; light sent from straight up and from the horizon;
 // light that dust (W) and gas (N) scatter once near the ground, and how much forward the dust sends each color (18_scatter.js)
 uFog:{value:new THREE.Vector4(0,1,0,0)}, // fog in low places: loss per metre at the bottom, 1 / its height, where the bottom is, how white it is
 uHzB:{value:new THREE.Vector3()},uHzH:{value:0},uHzT:{value:new THREE.Color(0)},uHzO:{value:new THREE.Color(0)},
 uHzW:{value:new THREE.Color(0)},uHzN:{value:new THREE.Color(0)},uHzG:{value:new THREE.Vector3(.6,.65,.7)},uHzS:{value:null},
 // hills throw their shadow through the dusty air too: uHill holds, for every place on the map, the height below which the sun is hidden.
 // uAirS: steps along the view (0 is off), the highest of those heights, softness in metres
 uHill:{value:null},uAirS:{value:new THREE.Vector3()},uHk:{value:new THREE.Color(1,1,1)},
 // light on a small pale thing in the open air, for dust and vapor without shading of their own: color = own color * uLit
 uLit:{value:new THREE.Color(1,1,1)},
 // shadows: tan of the sun's full width on the sky, and how many samples to take
 uShS:{value:.0093},uShN:{value:16},uShH:{value:new THREE.Vector2(SHB[0],.00003)}, // and half the width of the near map, with the depth it forgives
 // contact shading under up to two vehicles: place and heading; half width, half length, floor height, strength
 uCtP:{value:[new THREE.Vector4(0,-1e4,0,0),new THREE.Vector4(0,-1e4,0,0)]},uCtB:{value:[new THREE.Vector4(1,1,1,0),new THREE.Vector4(1,1,1,0)]},uCtD:{value:0}};
U.uHzS.value=U.uSun.value;

const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);i=mod(i,1024.);vec2 j=mod(i+1.,1024.);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(vec2(j.x,i.y)),f.x),mix(h21(vec2(i.x,j.y)),h21(j),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
`;

// HAZE: put it in a fragment shader (once or more, it guards itself) and add the uHz uniforms of U.
//   vec3 airLight(vec3 dir)              light the sky sends from a direction, roughly: for reflections in puddles
//   vec3 nearAir(vec3 dir)               light that a thick piece of air near the ground sends: far land and the sky at the horizon end in it
//   vec3 haze(vec3 color, vec3 worldPos) color as seen from the camera through the air. Linear light, before tone mapping.
// Built-in materials get it by themselves just before tone mapping. A shader that calls haze() is not hazed a second time.
const HAZE=`
#ifndef HAZE_GLSL
#define HAZE_GLSL
uniform vec3 uHzB,uHzT,uHzO,uHzW,uHzN,uHzS,uHzG;uniform vec4 uFog;uniform float uHzH;uniform vec3 uAirS;uniform highp sampler2D uHill;bool hazeDone=false;
vec3 dustPhase(float m){vec3 a=1.+uHzG*uHzG-2.*uHzG*m;return .15+.85*(1.-uHzG*uHzG)/(a*sqrt(a));} // a little goes everywhere, as measured on Mars
// film cannot hold the sky beside the sun: from a middle gray up it brightens ever more slowly, and keeps its color
vec3 ease(vec3 c){float l=max(0.,dot(c,vec3(.3,.5,.2))-.16);return c/(1.+1.5*l);}
vec3 airGlow(float m){return uHzW*dustPhase(m)+uHzN*(.75+.75*m*m);}
vec3 nearAir(vec3 d){return ease(uHzO+airGlow(dot(d,uHzS)));}
vec3 airLight(vec3 d){float y=clamp(d.y,0.,1.),q=sqrt(y)*(1.5-.5*y);return ease(mix(uHzO,uHzT,q)+airGlow(dot(d,uHzS))*(1.-.7*q));}
// how much of the air along a view is in the sun: from p, in direction v, up to d metres
float airSun(vec3 p,vec3 v,float d){if(uAirS.x<1.||d<30.)return 1.;if(v.y>0.)d=min(d,(uAirS.y-p.y)/max(v.y,1e-4));if(d<=0.)return 1.;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.,n=uAirS.x;
 for(int i=0;i<12;i++){if(float(i)>=n)break;vec3 q=p+v*d*(float(i)+j)/n;s+=clamp((q.y-textureLod(uHill,q.xz/4096.+.5/512.,0.).r)/uAirS.z+.5,0.,1.);}
 s/=n;vec2 k=mod(floor(gl_FragCoord.xy),2.)-.5;s-=dFdx(s)*k.x;s-=dFdy(s)*k.y;return clamp(s,0.,1.);}
vec3 haze(vec3 color,vec3 worldPos){hazeDone=true;if(uHzB.z<=0.)return color;vec3 v=worldPos-cameraPosition;float d=length(v);
 vec3 o=uHzB*d*exp(-max(0.,.5*(worldPos.y+cameraPosition.y))*uHzH),w=v/max(d,.001),j=ease(uHzO+airGlow(dot(w,uHzS))*airSun(cameraPosition,w,d));
 if(uFog.x>0.){float a=exp(-max(cameraPosition.y-uFog.z,-20.)*uFog.y),k=v.y*uFog.y,f=uFog.x*d*a*(abs(k)<1e-3?1.:(1.-exp(-k))/k);
  o+=f;} // fog lies in the low ground: its exact amount along the view
 vec3 t=exp(-o);return color*t+j*(1.-t);}
#endif
`;

// Dark places under and beside wheels, feet and hulls. In light quality, where there are no shadow maps, a soft box shadow as well.
const CONTACT=`
uniform vec4 uCtP[2];uniform vec4 uCtB[2];uniform float uCtD;
vec2 contactShade(vec3 w){vec2 o=vec2(1.);
 for(int i=0;i<2;i++){vec4 P=uCtP[i],B=uCtB[i];vec3 q=w-P.xyz;float r=B.x+B.y+4.;if(B.w<=0.||dot(q,q)>r*r)continue;
  float c=cos(P.w),s=sin(P.w);vec2 l=vec2(q.x*c+q.z*s,q.z*c-q.x*s);float up=clamp(1.-q.y/B.z,0.,1.);
  vec2 e=max(abs(l)-B.xy*.8,0.);float hull=.62*exp(-dot(e,e)/(B.z*B.z*.55));
  vec2 k=abs(l)-B.xy;float foot=.8*exp(-dot(k,k)/.075);
  o.x*=1.-B.w*max(hull,foot)*up*up;
  if(uCtD>0.){float t=max(0.,B.z*1.5-q.y)/max(uHzS.y,.12);vec2 h=q.xz+uHzS.xz*t;l=abs(vec2(h.x*c+h.y*s,h.y*c-h.x*s))-B.xy*.86;
   float w0=.25+.05*t;o.y*=1.-uCtD*B.w*(1.-smoothstep(-w0,w0,max(l.x,l.y)))*step(q.y,B.z*.6);}}
 return o;}
`;

// One soft shadow from two maps. Samples lie on a spiral that is turned at every pixel. The edge gets softer with
// the distance to the thing that casts it, as it does under a sun with a real width (16 degrees at Kua'kua).
const SUNVIS=`
uniform float uShS;uniform int uShN;uniform vec2 uShH;
float shNoise(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}
vec2 shSpiral(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.3999632+a;return r*vec2(cos(t),sin(t));}
float sunMap(sampler2D m,vec3 c,float half_,float bias){float px=1./float(textureSize(m,0).x),a=shNoise()*6.2831853,wide=uShS*320./(2.*half_),rad=px*1.7;
 c.z-=bias;float tilt=2.*half_/639.; // a surface that leans 45 degrees must not shade itself
 if(uShN>8){float z=0.,n=0.,s=max(px*3.,min(.05,uShS*2.5/half_));for(int i=0;i<6;i++){vec2 o=shSpiral(i,6.,a)*s;float d=unpackRGBAToDepth(texture2D(m,c.xy+o));if(d<c.z-length(o)*tilt){z+=d;n+=1.;}}
  // neighbors in a block of 2 x 2 pixels pool what they found
  vec2 k=mod(floor(gl_FragCoord.xy),2.)-.5,f=vec2(z,n);f-=dFdx(f)*k.x;f-=dFdy(f)*k.y;z=f.x;n=f.y;
  if(n<.1)return 1.;rad=clamp((c.z-z/n)*wide,px*1.6,.09);}
 float s=0.,N=float(uShN);for(int i=0;i<16;i++){if(i>=uShN)break;vec2 o=shSpiral(i,N,a)*rad;s+=step(c.z-length(o)*tilt,unpackRGBAToDepth(texture2D(m,c.xy+o)));}
 return s/N;}
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS==2
float sunVisible(){vec3 a=vDirectionalShadowCoord[0].xyz,b=vDirectionalShadowCoord[1].xyz;vec2 e=abs(a.xy-.5);float k=smoothstep(.44,.49,max(e.x,e.y));
 float s=1.;if(k<1.&&a.z<1.)s=sunMap(directionalShadowMap[0],a,uShH.x,uShH.y);
 if(k>0.){vec2 g=abs(b.xy-.5);float f=max(g.x,g.y);if(f<.49&&b.z<1.)s=mix(s,mix(sunMap(directionalShadowMap[1],b,${SHB[1]}.,.0002),1.,smoothstep(.4,.49,f)),k);}
 // share samples inside each block of 2 x 2 pixels, which hides most of the grain
 vec2 q=mod(floor(gl_FragCoord.xy),2.)-.5;s-=dFdx(s)*q.x;s-=dFdy(s)*q.y;return clamp(s,0.,1.);}
#endif
`;

// ----- Changes to three.js's own shader pieces. "On the land" means: the scene has fog switched on. -----
{const C=THREE.ShaderChunk,rep=(k,a,b)=>{const n=C[k].replace(a,b);if(n===C[k])console.warn('light: shader piece not found: '+k);C[k]=n};
 C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vHzP;\n#endif\n';
 C.fog_vertex='#ifdef USE_FOG\nvHzP=mvPosition.xyz*mat3(viewMatrix);\n#endif\n'; // place in the world, measured from the camera
 C.fog_pars_fragment='#ifdef USE_FOG\nvarying vec3 vHzP;\n'+HAZE+CONTACT+'vec2 hzCt=vec2(1.);\n#endif\n';
 C.fog_fragment='';
 C.tonemapping_fragment='#ifdef USE_FOG\nif(!hazeDone)gl_FragColor.rgb=haze(gl_FragColor.rgb,vHzP+cameraPosition);\n#endif\n'+C.tonemapping_fragment;
 // Film: the ACES curve, held back halfway from its color shift, so that orange land does not turn red
 rep('tonemapping_pars_fragment','vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 filmCurve(vec3 v){return clamp((v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081),0.,1.);}
vec3 CustomToneMapping(vec3 color){vec3 a=ACESFilmicToneMapping(color),c=color*(toneMappingExposure/.6);float g=dot(c,vec3(.2126,.7152,.0722));
 c=mix(c,vec3(g),smoothstep(1.,14.,g)*.7);return mix(a,filmCurve(c),.55);}`);
 C.shadowmap_pars_fragment+='\n#if defined(USE_FOG)&&NUM_DIR_LIGHTS>0\n'+SUNVIS+'\n#endif\n';
 // light 0 is the sun, light 1 only carries the far shadow map
 rep('lights_fragment_begin',/#if defined\( USE_SHADOWMAP \) && \( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS \)([\s\S]*?)#endif\s*RE_Direct\(([^;]*);/,
`#if defined( USE_SHADOWMAP ) && defined( USE_FOG ) && NUM_DIR_LIGHT_SHADOWS == 2
		#if UNROLLED_LOOP_INDEX == 0
		if(receiveShadow)directLight.color*=sunVisible();
		#endif
		#elif defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )$1#endif
		#ifdef USE_FOG
		directLight.color*=hzCt.y;
		#endif
		RE_Direct($2;`);
 rep('lights_fragment_begin','IncidentLight directLight;','#ifdef USE_FOG\nhzCt=contactShade(vHzP+cameraPosition);\n#endif\nIncidentLight directLight;');
 // the soft light on the land comes from the hemisphere light, which knows the sunlit ground; the sky picture is for reflections only
 rep('lights_fragment_maps','#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )','#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV ) && ! defined( USE_FOG )');
 C.lights_fragment_maps+='\n#if defined(USE_FOG)&&defined(RE_IndirectDiffuse)\nirradiance*=hzCt.x;\n#ifdef RE_IndirectSpecular\nradiance*=hzCt.x;\n#endif\n#endif\n'}

// Shared uniforms reach every built-in material by themselves; one that has its own onBeforeCompile gets them from lightUp()
const HZU=['uHzB','uHzT','uHzO','uHzW','uHzN','uHzS','uHzG','uHzH','uFog','uHill','uAirS','uCtP','uCtB','uCtD','uShS','uShN','uShH'];
const hzUni=s=>{for(const k of HZU)s.uniforms[k]=U[k]};
THREE.Material.prototype.onBeforeCompile=function(s){hzUni(s)};
function lightUp(m){if(m.isShaderMaterial||m.userData.hz||!Object.hasOwn(m,'onBeforeCompile'))return;m.userData.hz=1;
 const f=m.onBeforeCompile,k=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{hzUni(s);f(s,r)};m.customProgramCacheKey=()=>k}

// Baked terrain shadow for anything standing on the land
const BAKED='uniform sampler2D uN;varying vec3 vWP;\n';
const sunShadow=s=>s.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/(#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_DIR_LIGHTS[\s\S]*?)RE_Direct\(/,'$1directLight.color*=gSun;RE_Direct('));
function onLand(m){m.onBeforeCompile=s=>{hzUni(s);s.uniforms.uN=U.uN;s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <project_vertex>',`vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vWP=(modelMatrix*wq).xyz;
#include <project_vertex>`);s.fragmentShader=BAKED+s.fragmentShader;
 s.fragmentShader=sunShadow(s.fragmentShader).replace('#include <normal_fragment_begin>',`float gSun=1.;
#ifdef USE_FOG
gSun=texture2D(uN,vWP.xz/4096.+.5/1024.).b;
#endif
#include <normal_fragment_begin>`)};return m}

// Puts the shadow maps around a point (x,y,z). They move in whole steps of one map pixel, so that shadow edges do not crawl.
const shadowAt=(()=>{const q=new THREE.Quaternion(),iq=new THREE.Quaternion(),m=new THREE.Matrix4(),v=new THREE.Vector3(),o=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),z=new THREE.Vector3();
 const last=new THREE.Vector3(1e9,0,0),ld=new THREE.Vector3();let age=0;
 const put=(l,x,y,k,step)=>{v.set(x,y,k).applyQuaternion(iq);v.x=Math.round(v.x/step)*step;v.y=Math.round(v.y/step)*step;v.applyQuaternion(q);
  l.target.position.copy(v);l.position.copy(U.uSun.value).multiplyScalar(300).add(v)};
 return(x,y,k,dx=0,dz=0)=>{m.lookAt(U.uSun.value,z,up);q.setFromRotationMatrix(m);iq.copy(q).invert();
  put(sun,x+dx*SHB[0]*.4,y,k+dz*SHB[0]*.4,2*SHB[0]/sun.shadow.mapSize.x);o.set(x+dx*SHB[1]*.55,y,k+dz*SHB[1]*.55);
  if(++age>90||last.distanceTo(o)>12||ld.distanceTo(U.uSun.value)>.001){age=0;last.copy(o);ld.copy(U.uSun.value);put(sunFar,o.x,o.y,o.z,2*SHB[1]/1024);sunFar.shadow.needsUpdate=true}}})();

// Everything that is drawn goes between Post.begin() and Post.end().
// Full: half-float, 4 samples per pixel, creases darkened (half size, near things only), bloom from half size.
// Medium: half-float, 2 samples, bloom from quarter size. Light, or no half-float pictures: straight to the screen, same film curve.
const Post=(()=>{const fs=new THREE.Scene(),fc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const quad=new THREE.Mesh(g);quad.frustumCulled=false;fs.add(quad);
 const mat=(uniforms,fragmentShader,o={})=>new THREE.ShaderMaterial(Object.assign({uniforms,fragmentShader,vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',depthTest:false,depthWrite:false},o));
 const px=()=>({value:new THREE.Vector2()});
 const down=mat({t:{value:null},p:px()},`varying vec2 u;uniform sampler2D t;uniform vec2 p;vec3 s(vec2 o){return min(texture2D(t,u+o*p).rgb,vec3(60.));}
void main(){gl_FragColor=vec4((s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25,1.);}`);
 const up=mat({t:{value:null},p:px(),k:{value:1}},`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;vec3 s(float x,float y){return texture2D(t,u+vec2(x,y)*p).rgb;}
void main(){gl_FragColor=vec4((s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*k/16.,1.);}`,{blending:THREE.AdditiveBlending,transparent:true});
 const ao=mat({t:{value:null},p:px(),f:{value:new THREE.Vector4()}},`varying vec2 u;uniform highp sampler2D t;uniform vec2 p;uniform vec4 f;
float Z(vec2 q){float d=texture2D(t,q).r*2.-1.;return 2.*f.x*f.y/(f.y+f.x-d*(f.y-f.x));}
vec3 V(vec2 q){q=(floor(q/p+.02)+.5)*p;float z=Z(q);return vec3((q*2.-1.)*f.zw*z,-z);}
void main(){vec3 c=V(u);float z=-c.z;if(z>60.){gl_FragColor=vec4(1.);return;}
 vec3 l=c-V(u-vec2(p.x,0.)),r=V(u+vec2(p.x,0.))-c,b=c-V(u-vec2(0.,p.y)),a=V(u+vec2(0.,p.y))-c;
 vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(a.z)?b:a));
 float R=.35+.025*z,k=min(R/(z*f.w)*.5,.16),w=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
 for(int i=0;i<8;i++){float e=(float(i)+.6)/8.,h=float(i)*2.3999632+w;vec3 d=V(u+vec2(cos(h)*f.w/f.z,sin(h))*k*e)-c;float q=dot(d,d);s+=max(0.,dot(d,n)-.012*z*.4-.01)/(q+.02)*max(0.,1.-q/(R*R))*R;}
 gl_FragColor=vec4(mix(clamp(1.-s*.22,0.,1.),1.,smoothstep(25.,60.,z)));}`);
 const dev=mat({t:{value:null},b:{value:null},o:{value:null},p:px(),k:{value:.05},a:{value:0},s:{value:0},uT:U.uT},`varying vec2 u;uniform sampler2D t,b,o;uniform vec2 p;uniform float k,a,s,uT;
void main(){vec3 c=texture2D(t,u).rgb;
 if(a>0.){float q=(texture2D(o,u+p*vec2(-1.,-1.)).r+texture2D(o,u+p*vec2(1.,-1.)).r+texture2D(o,u+p*vec2(-1.,1.)).r+texture2D(o,u+p).r)*.25;c*=mix(1.,q,a);}
 c=mix(c,texture2D(b,u).rgb,k);vec2 v=(u-.5)*vec2(.92,.8);c*=1.-.85*dot(v,v)*dot(v,v)*4.;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+mod(floor(uT*24.),64.)*5.588238,vec2(.06711056,.00583715))))-.5;
 gl_FragColor.rgb+=n*(.006+s*(1.-gl_FragColor.g));}`);
 dev.toneMapped=true;
 const cc=new THREE.Color();let rt=null,art=null,L=[],W=0,H=0,on=false,bad=!HDR,key='';
 const rtOf=(w,h,o)=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),Object.assign({type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter},o));
 const drop=()=>{for(const r of[rt,art,...L])if(r){if(r.depthTexture)r.depthTexture.dispose();r.dispose()}rt=art=null;L=[]};
 function make(){drop();const t=Q.tier;rt=rtOf(W,H,{depthBuffer:true,samples:t>1?4:2});if(t>1){rt.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);art=rtOf(W/2,H/2,{type:THREE.UnsignedByteType})}
  let w=W/(t>1?2:4),h=H/(t>1?2:4);for(let i=0;i<(t>1?6:4)&&Math.min(w,h)>6;i++){L.push(rtOf(w,h));w/=2;h/=2}
  R.setRenderTarget(rt);const G0=R.getContext();if(G0.checkFramebufferStatus(G0.FRAMEBUFFER)!==G0.FRAMEBUFFER_COMPLETE){bad=true;drop()}R.setRenderTarget(null)}
 const pass=(m,to)=>{quad.material=m;R.setRenderTarget(to);R.render(fs,fc)};
 const A={bloom:.05,ao:0,grain:.012, // ao: how strongly creases are darkened; the drawing code turns it on for the land only
  size(){const v=R.getDrawingBufferSize(new THREE.Vector2()),k=v.x+'x'+v.y+'q'+Q.tier;if(k===key)return;key=k;W=v.x;H=v.y;drop()},
  begin(){on=!bad&&Q.tier>0;if(on&&!rt)make();on=on&&!bad;R.setRenderTarget(on?rt:null);R.setClearColor(R.getClearColor(cc),R.getClearAlpha());R.clear()}, // the clear color is stored for the target in use,
  end(){if(!on)return;let s=rt;for(const l of L){down.uniforms.t.value=s.texture;down.uniforms.p.value.set(.5/l.width,.5/l.height);pass(down,l);s=l}
   up.uniforms.k.value=1;for(let i=L.length-2;i>=0;i--){const f=L[i+1];up.uniforms.t.value=f.texture;up.uniforms.p.value.set(1/f.width,1/f.height);pass(up,L[i])}
   const D=dev.uniforms;D.a.value=art?A.ao:0;if(D.a.value>0){const a=ao.uniforms,h=Math.tan(cam.fov*DEG/2);a.t.value=rt.depthTexture;a.p.value.set(1/W,1/H);a.f.value.set(cam.near,cam.far,h*cam.aspect,h);pass(ao,art);D.o.value=art.texture}
   D.p.value.set(1/W,1/H);D.t.value=rt.texture;D.b.value=L[0].texture;D.k.value=A.bloom/L.length;D.s.value=A.grain;R.setRenderTarget(null);pass(dev,null)}};
 return A})();
