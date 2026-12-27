// ===== Renderer, sun, shared uniforms, shader noise, and the hook that lights things standing on the land =====
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.autoClear=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(58,1,.15,14000),sun=new THREE.DirectionalLight('#fff',3),hemi=new THREE.HemisphereLight('#fff','#777',.5);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const c=sun.shadow.camera;c.left=c.bottom=-46;c.right=c.top=46;c.near=1;c.far=420}sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;
scene.add(sun,sun.target,hemi);
const U={uH:{value:null},uN:{value:null},uK:{value:0},uC1:{value:new THREE.Color()},uC2:{value:new THREE.Color()},uC3:{value:new THREE.Color()},uT:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uLake:{value:-1e4},uDet:{value:1}};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);i=mod(i,1024.);vec2 j=mod(i+1.,1024.);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(vec2(j.x,i.y)),f.x),mix(h21(vec2(i.x,j.y)),h21(j),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;

// Baked terrain shadow for anything standing on the land
const BAKED='uniform sampler2D uN;varying vec3 vWP;\n';
const sunShadow=s=>s.replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace(/(#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_DIR_LIGHTS[\s\S]*?)RE_Direct\(/,'$1directLight.color*=gSun;RE_Direct('));
function onLand(m){m.onBeforeCompile=s=>{s.uniforms.uN=U.uN;s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <project_vertex>',`vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vWP=(modelMatrix*wq).xyz;
#include <project_vertex>`);s.fragmentShader=BAKED+s.fragmentShader;s.fragmentShader=sunShadow(s.fragmentShader).replace('#include <normal_fragment_begin>','float gSun=texture2D(uN,vWP.xz/4096.+.5/1024.).b;\n#include <normal_fragment_begin>')};return m}

// Everything that is drawn goes between Post.begin() and Post.end(). Now it draws straight to the screen.
const Post={begin(){R.setRenderTarget(null);R.clear()},end(){},size(){}};
