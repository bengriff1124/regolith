// ===== The view of a world from high up, during launch, climb and the ride home =====
// One full-screen pass follows a ray from the camera: ground from a real map, clouds, air, Sun and stars. Lengths are in km, at true size.
// Maps: data/data_space.js (NASA). Titan and Venus hide their ground under haze and clouds, so that is what you see.
// Nobody has seen the planets of other stars, so they stay plain on purpose.
const Space=(()=>{const fg=new THREE.Scene(),bg=new THREE.Scene(),flat=new THREE.OrthographicCamera(-1,1,1,-1,0,1),V3=(...a)=>new THREE.Vector3(...a);
 // light that air scatters (per km, at the ground) , how fast it thins out, dust, extra
 const AIR={
  earth:{b:[5.8e-3,13.5e-3,33.1e-3],H:8,m:[3.4e-3,3.4e-3,3.4e-3],Hm:1.5,g:.78,ms:.17,top:95},
  mars:{b:[2e-4,2e-4,2e-4],H:11,m:[.014,.013,.0115],Hm:11,g:.66,ms:.30,al:[.97,.83,.64],top:110},
  venus:{b:[0,0,0],H:4,m:[.75,.75,.75],Hm:4,g:.72,ms:.50,al:[.985,.90,.70],top:98},
  titan:{b:[0,0,0],H:40,m:[.030,.036,.046],Hm:44,g:.55,ms:.42,al:[.97,.62,.22],top:620},
  trap:{b:[4.6e-3,10.7e-3,26e-3],H:9.3,m:[.003,.003,.003],Hm:2,g:.7,ms:.2,top:105}};
 // where the sites are: latitude, longitude, direction of flight (90 is east), height of the Sun
 const AT={earth:[[28.6,-80.55,90,11]],home:[[8,-163,64,16]],moon:[[-89.4,0,40,16],[.7,23.5,90,30],[14.1,-56.8,90,24]],mars:[[18.4,77.6,90,34],[46,-170,90,26],[-5.4,137.8,90,32]],
  titan:[[78,-110,90,24],[7,161,90,34],[10,165,90,34]],europa:[[9.7,87,90,28],[-46.7,179,90,24],[-64,170,90,18]],venus:[[-6,-77,90,40],[.5,-165,90,38],[-25,3,90,36]]};
 const GND={prox:['#6f5b50',.30],trap:['#726a64',.30],lhs:['#3d3a38',.26]};
 const tex={};
 function map(k,cb){if(!tex[k]){const t=tex[k]={t:new THREE.Texture(),ok:0};const im=new Image();im.onload=()=>{t.t.image=im;t.t.wrapS=THREE.RepeatWrapping;t.t.anisotropy=8;t.t.colorSpace=k==='cloud'?THREE.NoColorSpace:THREE.SRGBColorSpace;t.t.minFilter=THREE.LinearMipmapLinearFilter;t.t.needsUpdate=true;t.ok=1};
   if(typeof SPACE_MAPS!=='undefined'&&SPACE_MAPS[k])im.src=SPACE_MAPS[k]}return tex[k]}
 const u={uV:{value:new THREE.Matrix3()},uF:{value:new THREE.Vector2()},uPx:{value:.001},uR:{value:6371},uH:{value:1},uS:{value:V3(0,1,0)},uM:{value:new THREE.Matrix3()},uX:{value:0},uQ:{value:new THREE.Vector4()},
  uMap:{value:null},uCl:{value:null},uT1:{value:null},uT2:{value:null},uMp:{value:0},uCp:{value:0},uG:{value:new THREE.Color()},uE:{value:new THREE.Color()},uSr:{value:.0047},uT:U.uT,
  uB:{value:V3()},uMi:{value:V3()},uAl:{value:V3(1,1,1)},uA:{value:new THREE.Vector4()},uAt:{value:0},uSt:{value:1}};
<<<<<<< HEAD
 Object.assign(u,Sea.u);
 const VERT='attribute vec3 aD;varying vec3 vD;uniform highp mat3 uV;uniform highp vec2 uF;void main(){vD=uV*vec3(position.xy*uF,-1.)+aD;gl_Position=vec4(position.xy,1.,1.);}';
=======
 Object.assign(u,Clouds.u);
 const VERT='varying vec3 vD;uniform highp mat3 uV;uniform highp vec2 uF;void main(){vD=uV*vec3(position.xy*uF,-1.);gl_Position=vec4(position.xy,1.,1.);}';
>>>>>>> team/j-clouds
 const FRAG=`varying vec3 vD;uniform mat3 uM;uniform float uPx,uR,uH,uX,uMp,uCp,uSr,uT,uAt,uSt;uniform vec3 uS,uB,uMi,uAl;uniform vec3 uG,uE;uniform vec4 uQ,uA;uniform sampler2D uMap,uCl,uT1,uT2;
const float PI=3.14159265;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 geo(vec3 N){vec3 g=uM*N;return vec2(atan(g.y,g.x)/(2.*PI)+.5,asin(clamp(g.z,-1.,1.))/PI+.5);}
float mu0(vec3 n){return max(0.,dot(n,uS));}
#if KIND==5
${Sea.GLSL}#endif
#ifdef AIR
// how much air there is at height a (x: gas, y: haze), and above it
vec2 dens(float a){
#if KIND==2
 return vec2(0.,1./(1.+exp((a-66.)/uA.y))*.9+.1*exp(-max(0.,a-66.)/6.));
#elif KIND==4
 float t=(a-500.)/11.;return vec2(0.,exp(-max(a-60.,-60.)/uA.y)+.0021*exp(-t*t));
#else
 return exp(-a/uA.xy);
#endif
}
vec2 above(float a){
#if KIND==2
 return vec2(0.,uA.y*log(1.+exp((66.-a)/uA.y))+.6*exp(-max(0.,a-66.)/6.));
#else
 return dens(a)*uA.xy;
#endif
}
// air mass toward the Sun, compared with straight up
float slant(float m,float r,float H){float c=sqrt(1.5708*r/H);return m>=0.?c/((c-1.)*m+1.):c/((c-1.)*-m+1.)*1.+2.*c*(1.-exp(m*3.))*step(m,0.);}
vec3 sunAt(float a,float m){vec2 o=above(a);float r=uR+a;return exp(-(uB*o.x*slant(m,r,uA.x)+uMi*o.y*slant(m,r,uA.y)))*smoothstep(-sqrt(2.*max(a,.01)/uR)-.012,-sqrt(2.*max(a,.01)/uR)+.012,m);}
#endif
#ifdef MAP
vec4 mapAt(vec3 N,float fp){return textureLod(uMap,geo(N),max(0.,log2(fp/(6.2832*uR/MAP))-.35));}
#endif
// ground detail at whatever size the pixels can show: three layers of a tile, 4 times apart, fading into each other
vec2 gX,gY;vec4 detail(sampler2D t,vec2 p,float fp,float n){float k=log2(fp*n*.30)*.5,f=fract(k),S=exp2(-2.*floor(k));vec2 a=gX*S,b=gY*S;p*=S;
 return textureGrad(t,p,a,b)*(1.-f)+textureGrad(t,p*.25,a*.25,b*.25)+textureGrad(t,p*.0625,a*.0625,b*.0625)*f;}
#if KIND==5
// thin clouds drawn at 2.5 km. The map gives the weather, the noise gives the shapes
float cloud(vec2 p,vec3 N,float fp){p+=9.*(textureLod(uT2,p/173.,max(0.,log2(fp*1.5))).ra-.5)+2.2*(textureLod(uT2,p/31.,max(0.,log2(fp*8.3))).ra-.5);float c=uCp*textureLod(uCl,geo(N),max(0.,log2(fp/19.5))).r;c=mix(c+.11,.30,uQ.w);
 float a=textureLod(uT2,p/310.+.3,max(0.,log2(fp*256./310.))).g,b=textureLod(uT2,p/67.+.1,max(0.,log2(fp*256./67.))).g,k0=c*1.05+.06+(a*.27+b*.27-.42)*1.35;if(k0+.62<.5)return 0.; // clear sky whatever the two fine layers say
 float d=textureLod(uT2,p/12.3,max(0.,log2(fp*256./12.3))).g,e=textureLod(uT2,p/2.7,max(0.,log2(fp*256./2.7))).r,n=a*.27+b*.27+d*.26+e*.20;return smoothstep(.50,1.02,c*1.05+.06+(n-.42)*1.35);}
// the coast around the launch site, in km. x is east. Returns color, and how much is water (a)
vec4 site(vec2 q,float fp){float n=textureLod(uT2,q*.11+.2,max(0.,log2(fp*28.))).r,m=textureLod(uT2,q*.9,max(0.,log2(fp*230.))).r,f=textureLod(uT2,q*9.,max(0.,log2(fp*2300.))).b,g=textureLod(uT2,q*47.,max(0.,log2(fp*12000.))).b;
 float east=.42+.10*sin(q.y*.6+.4)+.05*(n-.5)-.02*q.y,sea=smoothstep(-.004,.004,q.x-east+(m-.5)*.012);
 float lag=smoothstep(.03,-.03,abs(q.x+3.4+1.1*sin(q.y*.35+1.))-1.15-1.1*(n-.5)),pond=smoothstep(.70,.74,n+.22*(m-.5))*smoothstep(-.45,-.8,q.x);
 vec2 q3=mat2(.8,.6,-.6,.8)*q;float f2=textureLod(uT2,q3*3.7,max(0.,log2(fp*950.))).g;f=mix(f,f2,.45);vec3 c=mix(vec3(.048,.066,.024),vec3(.118,.112,.055),smoothstep(.3,.75,m*.6+f*.4));c*=.55+.75*mix(.5,g,smoothstep(.02,.001,fp));c=mix(c,vec3(.33,.29,.21),smoothstep(.62,.80,f*.55+m*.25+f2*.25)*.6);
 float bed=q.x-east;c=mix(c,vec3(.50,.45,.36),smoothstep(-.055,-.030,bed+(f-.5)*.02));
 float rd=min(abs(q.y-.0-.02*sin(q.x*3.))*step(q.x,-.07)*step(-1.62,q.x)+step(-.07,q.x)+step(q.x,-1.62),abs(q.x+.30+.01*sin(q.y*2.))+step(4.,abs(q.y)));c=mix(c,vec3(.24,.23,.21),smoothstep(.0085+fp,.0065,rd));
 float w=max(sea,max(lag,pond));
 // breakers: rows of waves run in at 3.4 m/s (sqrt(g * depth)) where it is about a meter deep, broken up along the shore, and end as a sheet of foam on the sand
 float ln=bed*42.+uT*.14+2.2*(m-.5)+.5*sin(q.y*9.),sw=fract(ln),lv=smoothstep(.024,.006,fp),foam=sea*smoothstep(-.002,.003,bed)*max(smoothstep(.018,.004,bed+.012*(m-.5)),smoothstep(.10,.055,bed+.05*(m-.5))*mix(.30,smoothstep(.62,.95,sw)*smoothstep(1.,.97,sw)*smoothstep(.36,.58,f*.5+textureLod(uT2,vec2(q.y*2.3,floor(ln)*.37),1.).r*.5)*1.3+.10*smoothstep(.45,.7,f),lv));
 c=mix(c,mix(vec3(.030,.052,.045),vec3(.012,.052,.074)+vec3(.24,.24,.18)*exp(-max(bed,0.)*20.*vec3(1.5,.50,.62)),sea),w);return vec4(c+foam*.5,w*(1.-foam*.9));}
#endif
#ifdef VOL
${Clouds.GLSL}
#endif
float star(vec3 v,float s,float t){vec3 a=abs(v);vec2 p=a.x>a.y&&a.x>a.z?v.yz/a.x+sign(v.x)*3.:a.y>a.z?v.xz/a.y+sign(v.y)*7.:v.xy/a.z+sign(v.z)*11.;p=(p+20.)*s;vec2 i=floor(p),f=fract(p)-.5;float h=h21(i);vec2 o=(vec2(h21(i+3.),h21(i+8.))-.5)*.7;return step(t,h)*smoothstep(max(.08,uPx*s*1.1),0.,length(f-o))*(.1+2.4*pow(h21(i+5.),6.));}
void main(){vec3 rd=normalize(vD);float ro=uR+uH,b=ro*rd.y,cc=uH*(2.*uR+uH),dq=b*b-cc,t=1e9;bool hit=rd.y<0.&&dq>0.;if(hit)t=cc/(-b+sqrt(dq));
 vec3 col=vec3(0.),T=vec3(1.),S=vec3(0.);float mu=dot(rd,uS),tc=1e9,ca=0.;vec3 cc3=vec3(0.);
 // ---- ground ----
 if(hit){vec3 P=rd*t,N=vec3(P.x,ro+P.y,P.z)/uR,Xt=normalize(vec3(N.y,-N.x,0.)),Zt=normalize(cross(Xt,N));N=normalize(N);float g=max(.05,-dot(rd,N)),fp=max(t*uPx/sqrt(g),2e-6);vec2 p=vec2(uX+uR*atan(N.x,N.y),uR*asin(clamp(N.z,-1.,1.)));vec3 al=uG,Ns=N;float m0=mu0(N);gX=dFdx(P.xz);gY=dFdy(P.xz);float gm=fp*14.;gX*=min(1.,gm/max(1e-9,length(gX)));gY*=min(1.,gm/max(1e-9,length(gY)));
#if KIND==0
  vec4 d=detail(uT1,p,fp,512.);vec3 m=mapAt(N,fp).rgb;al=mix(uG,m,uMp);float old=smoothstep(.02,.22,al.g);vec2 s=(d.rg-1.)*(.9+.7*old);al*=(.84+.16*d.a)*(1.+d.b*.22);Ns=normalize(N-Xt*s.x-Zt*s.y);
  float ms=mu0(Ns);al=pow(max(al,1e-4),vec3(.72))*1.05;col=al*uE*(2.9*ms/(ms+g+.45))/PI*smoothstep(0.,.02,m0+.01);
#elif KIND==1
  vec4 d=detail(uT1,p,fp,512.),w=detail(uT2,p+7.,fp,256.);al=mix(uG,mapAt(N,fp).rgb,uMp);al*=.55+1.5*al.g;vec2 s=(d.rg-1.)*.62+vec2(w.b-1.,w.a-1.)*.16;al*=.72+.28*w.r;Ns=normalize(N-Xt*s.x-Zt*s.y);col=al*uE*(sunAt(0.,m0)*mu0(Ns)+vec3(.16,.12,.085)*smoothstep(-.1,.4,m0))/PI;
#elif KIND==3
  vec4 w=detail(uT2,p,fp,256.);al=mix(uG,mapAt(N,fp).rgb,uMp);float dark=1.-smoothstep(.25,.75,al.g);al=mix(al,vec3(.80,.77,.70),.38);
  // long cracks with a pair of ridges, the most common thing on this ice
  float k=log2(fp*90.)*.5,f=fract(k),S0=exp2(2.*floor(k));vec2 s=vec2(0.);float r=0.;for(int i=0;i<3;i++){float S1=S0*(i==0?1.:i==1?4.:16.)*4.,wt=i==0?1.-f:i==1?1.:f;vec2 q=p/S1+fract(log2(S1)*.137);q+=.10*vec2(sin(q.y*2.),cos(q.x*2.6));float e=1./256.;
   float a=textureLod(uT2,q*vec2(.9,.23),1.).r-.5,ax=textureLod(uT2,(q+vec2(e*2.,0.))*vec2(.9,.23),1.).r-.5,az=textureLod(uT2,(q+vec2(0.,e*4.))*vec2(.9,.23),1.).r-.5,l=exp(-a*a*900.),y=exp(-pow(abs(a)-.035,2.)*3000.);r+=wt*l*.8;s+=wt*y*sign(a)*normalize(vec2(ax-a,az-a)+1e-5)*.36;}
  s+=vec2(w.b-1.,w.a-1.)*.16;al=mix(al,vec3(.42,.27,.17),min(.75,r*(.18+.6*dark)));al*=.88+.12*w.r;Ns=normalize(N-Xt*s.x-Zt*s.y);col=al*.62*uE*(.55*mu0(Ns)+.45*1.6*mu0(Ns)/(mu0(Ns)+g+.1))/PI;
#elif KIND==5
  vec4 w=detail(uT2,p,fp,256.);vec3 m=mix(uG,mapAt(N,fp).rgb,uMp);float sea=smoothstep(.0,.05,m.b-m.r)*smoothstep(.35,.2,m.r);al=m*mix(.55+.45*w.r,1.,sea);al=mix(al,al*vec3(.55,.75,1.),sea*.4);
  if(uQ.z>0.){vec2 q=uQ.xy+P.xz;vec4 st=site(q,fp);float k=uQ.z*smoothstep(26.,9.,length(q));al=mix(al,st.rgb,k);sea=mix(sea,st.a,k);}
  // the picture of the whole Earth is too coarse at the coast: past the beach there is only sea
  {float k=step(.001,uQ.w)*smoothstep(1.,3.,uQ.x+P.x)*smoothstep(160.,60.,length(P.xz))*(1.-sea);sea+=k;al=mix(al,vec3(.012,.045,.07),k);}
  vec3 sun=sunAt(0.,dot(N,uS));vec2 q2=(p+uQ.xy*uQ.z);vec2 s=(vec2(w.b,w.a)-1.)*.10*(1.-sea);
  float sv=.044,wc=0.;if(sea>0.){vec2 ps=P.xz;vec4 wv=seaWaves(ps,rd,gX,gY,sv);s+=sea*wv.yz*(.7+.6*w.r);
   // foam where a crest gets too sharp (about half a percent of the sea in this wind), and light that shines through thin crests
   float br=wv.w-max(.19,min(.40,2.75*sqrt(max(0.,.044-sv))));if(br>-.12)wc=smoothstep(0.,.16,br+(textureLod(uT2,ps*83.,max(0.,log2(fp*21000.))).b-.5)*.24);sv*=.75+.5*w.r;al+=sea*vec3(.004,.030,.030)*clamp(wv.x*.9+.2,0.,1.5);al=mix(al,vec3(.62,.66,.68),wc*sea);sea*=1.-wc*.9;}
  Ns=normalize(N-Xt*s.x-Zt*s.y);float sh=1.;
#ifdef CLOUDS
#ifdef VOL
  float nr=uCv*(1.-smoothstep(45.,85.,t));if(nr<1.)
#endif
  sh=1.-.62*cloud(p+uS.xz/max(uS.y,.2)*2.5,N,fp);
#ifdef VOL
  if(nr>0.)sh=mix(sh,cvShade(uCq.xy+P.xz,uS,fp),nr);
#endif
#endif
  col=al*uE*(sun*mu0(Ns)*sh+vec3(.15,.19,.27)*smoothstep(-.1,.3,dot(N,uS)))/PI;
  if(sea>0.)col=mix(col,seaLight(col,rd,Ns,N,P,sv,uE*sun*sh*smoothstep(0.,.1,m0),uS,smoothstep(-.05,.3,dot(N,uS))),sea);
  // the horizon is a soft edge, or its curve would show as steps of one pixel
  if(swN.x>.5)col=mix(seaSky(normalize(vec3(rd.x,.006,rd.z)),1.),col,max(1.-sea,smoothstep(-.2,1.6,(-b-sqrt(cc))/(ro*uPx))));
#elif KIND==6
  // no picture exists: one plain color, with only a trace of grain near the ground
  float gr=detail(uT2,p,fp,256.).r;al*=1.+(gr-1.)*.10;
#ifdef AIR
  col=al*uE*(sunAt(0.,dot(N,uS))*m0+.12*smoothstep(-.1,.3,dot(N,uS)))/PI;
#else
  col=al*uE*m0/PI;
#endif
#else
  col=al*uE*m0/PI;
#endif
  col=max(col,0.);}
 else{float sd=length(cross(rd,uS));if(mu>0.){float x=sd/uSr;col+=uE*smoothstep(1.06,.94,x)*(uSr<.01?26.:.62*(.45+.55*sqrt(max(0.,1.-x*x))));col+=uE*(.05*exp(-sd*42.)+.35*exp(-sd*230.));}
  if(uSt>0.)col+=vec3(1.,.97,.93)*(star(rd,70.,.93)+star(rd,150.,.95)*.5)*uSt;}
#ifdef CLOUDS
 // ---- cloud layer, 2.5 km up. Seen from above or from below ----
 {float hc=uH-2.5,c1=hc*(2.*uR+uH+2.5),q=b*b-c1;if(q>0.){float s=sqrt(q);tc=hc>0.?(b<0.?c1/(-b+s):-1.):(hit?-1.:-b+s);
#ifdef VOL
  if(uCv>=1.&&tc<45.)tc=-1.;
#endif
  if(tc>0.&&tc<t){vec3 P=rd*tc,N=normalize(vec3(P.x,ro+P.y,P.z));float fp=tc*uPx/sqrt(max(.03,abs(dot(rd,N))));vec2 p=vec2(uX+uR*atan(N.x,N.y),uR*asin(clamp(N.z,-1.,1.)));p.x+=uT*.004;
   ca=cloud(p,N,fp);float far=clamp(fp*1.2,1.1,30.),c2=ca>0.?cloud(p+uS.xz*far,N,fp):0.;ca*=smoothstep(.05,.9,abs(hc));float ms=dot(N,uS),th=clamp(.94+(ca-c2)*1.1-.16*ca,.25,1.45);
   vec3 sun=sunAt(3.,ms);cc3=hc>0.?uE*(sun*(.20+.75*max(0.,ms))*th+vec3(.13,.19,.28)*smoothstep(-.1,.3,ms))*.92/PI:uE*(sun*mix(1.05,.42,ca)+vec3(.09,.12,.17))*(.72+.4*pow(max(mu,0.),6.))/PI;}else tc=1e9;}}
#ifdef VOL
 // near clouds with real depth (28_clouds.js) stand in front of the flat layer, which only stays far away
 if(uCv>0.){ca*=mix(1.,smoothstep(45.,85.,tc),uCv);vec4 v=cvRead();if(v.a>.002){float al=v.a+(1.-v.a)*ca,vt=v.z/v.a;vec3 g=rd*vt,vc=uE*(sunAt(2.,uS.y)*v.x+vec3(.13,.19,.28)*v.y)/PI+v.a*cvFire(vec3(uCq.x+g.x,uH+g.y,uCq.y+g.z));
  cc3=(vc+(1.-v.a)*ca*cc3)/al;tc=ca>0.?mix(tc,vt,v.a/al):vt;ca=al;}}
#endif
#endif
#ifdef AIR
 // ---- air ----
#if KIND==5
 // sea mist over the coast on a calm morning: 40 m thick, so it shows only along a flat view
 if(hit&&uQ.w>0.){float H=.04,f=.30*uQ.w*H*(1.-exp(-uH/H))/max(1e-4,uH)*t;vec3 s0=sunAt(.02,uS.y);col=mix(col,uE*(s0*(.05+.10*pow(max(mu,0.),4.))+vec3(.035,.045,.058)),1.-exp(-f));}
#endif
 {float ta=uAt,c1=(uH-ta)*(2.*uR+uH+ta),q=b*b-c1,t0=0.,t1=t;bool go=q>0.;if(go){float s=sqrt(q);if(uH>ta){t0=-b-s;if(t0<0.)go=false;}t1=min(t,-b+s);}
  if(go){float in0=step(uH,ta*.45),pr=.0596831*(1.+mu*mu),g=uA.z,pm=.0795775*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5),L=t1-t0;vec3 Tc=vec3(1.),Sc=vec3(0.);bool past=ca<=0.;
   for(int i=0;i<STEPS;i++){float a=float(i)/float(STEPS),z=float(i+1)/float(STEPS),m=(float(i)+.5)/float(STEPS);
    if(in0>.5){a*=a;z*=z;m*=m;}else if(hit){a=1.-(1.-a)*(1.-a);z=1.-(1.-z)*(1.-z);m=1.-(1.-m)*(1.-m);}
    float s=t0+L*m,ds=L*(z-a),r=sqrt(ro*ro+2.*b*s+s*s),h=max(0.,r-uR),ms=(uS.y*ro+mu*s)/r;vec2 d=dens(h);vec3 e=uB*d.x+uMi*d.y+1e-7,ts=sunAt(h,ms);
#if KIND==5
    e+=vec3(.50e-3,1.0e-3,.085e-3)*max(0.,1.-abs(h-25.)/15.);ts*=exp(-vec3(.008,.014,.0015)/max(.12,ms));
#endif
    vec2 up=above(h);vec3 soft=exp(-(uB*up.x+uMi*up.y)*(1.-uAl*.86)*1.6)*smoothstep(-.12,.35,ms)*uA.w*.0795775;
#if KIND==5
    soft*=mix(vec3(1.),ts,.55*smoothstep(.5,.15,ms)); // light that bounces about under a low sun is golden too
#endif
    vec3 more=(1.-ts)*smoothstep(-.12,.3,ms)*uA.w*2.2*.0795775;vec3 J=uE*(uB*d.x*(pr*ts+soft+more)+uMi*d.y*uAl*(pm*ts+soft+more*uAl)),k=exp(-e*ds);
    // the cloud stands somewhere inside this step: take the air up to it, and no jump shows
    if(!past&&t0+L*z>tc){past=true;vec3 kc=exp(-e*max(0.,tc-t0-L*a));Sc=S+T*J*(1.-kc)/e;Tc=T*kc;}
    S+=T*J*(1.-k)/e;T*=k;}
   if(!past){Tc=T;Sc=S;}
#if KIND==5
   S*=mix(vec3(1.),vec3(.82,.97,1.26),1.-T.b);Sc*=mix(vec3(1.),vec3(.88,.98,1.16),1.-Tc.b);
#elif KIND==2
   if(hit){vec3 P=rd*(t1-t0+t0);vec2 q=vec2(uX+P.x,P.z*2.6+.0002*P.x*P.x);S*=.93+.14*texture2D(uT2,q/2100.).g*smoothstep(60.,75.,uH);}
#endif
  col=mix(S+T*col,Sc+Tc*cc3,ca);ca=0.;}}
#endif
 col=mix(col,cc3,ca);
 gl_FragColor=vec4(max(col,0.),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
<<<<<<< HEAD
 const mats={},quad=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)).setAttribute('aD',new THREE.Float32BufferAttribute(new Float32Array(9),3)));quad.frustumCulled=false;bg.add(quad);
 function material(kind,air,mapW){const k=[kind,air,mapW,Q.tier].join();if(!mats[k]){const D={KIND:kind,STEPS:[7,10,14][Q.tier]};if(air)D.AIR=1;if(mapW)D.MAP=mapW+'.';if(kind===5)D.CLOUDS=1;
=======
 const mats={},quad=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)));quad.frustumCulled=false;bg.add(quad);
 function material(kind,air,mapW){const k=[kind,air,mapW,Q.tier].join();if(!mats[k]){const D={KIND:kind,STEPS:[7,10,14][Q.tier]};if(air)D.AIR=1;if(mapW)D.MAP=mapW+'.';if(kind===5){D.CLOUDS=1;if(Clouds.on())D.VOL=1}
>>>>>>> team/j-clouds
   mats[k]=new THREE.ShaderMaterial({defines:D,uniforms:u,vertexShader:VERT,fragmentShader:FRAG,depthTest:false,depthWrite:false})}return mats[k]}

 // ----- what flies: lights, launch site, smoke, the stage that falls away -----
 const L=new THREE.DirectionalLight('#fff4e2',3.6),Hm=new THREE.HemisphereLight('#bcd0e6','#556',.5),fire=new THREE.PointLight('#ff9a52',0,0,1.6);fg.add(L,L.target,Hm,fire);L.castShadow=true;L.shadow.mapSize.set(2048,2048);L.shadow.bias=-.0004;L.shadow.normalBias=.08;
 let ship=null,fl=[],site=null,smoke=null,trail=null,drop=null,w0=null,mode='',S0=V3(),M0=new THREE.Matrix4(),tL=0,was=0,lastH=0,lastX=0,env={},open=0,emit=0,air=null,hadA=0;
 const E0=new THREE.Color(),day=new THREE.Color(),blk=new THREE.Color(0),lit=new THREE.DataTexture(new Uint8Array([128,255,255,255]),1,1);lit.needsUpdate=true;
 const sunT=V3(),v=V3(),v2=V3(),rot=new THREE.Matrix4();
 // small surroundings for reflections: sky above, world below
 const envA={};
 // after the graphics were lost: make the reflections again
 function redo(){Sea.redo();for(const k in env){const o=env[k];delete env[k];const t=around(k,...envA[k]);if(fg.environment===o)fg.environment=t}}
 function around(k,top,hor,gnd){if(env[k])return env[k];envA[k]=[top,hor,gnd];const s=new THREE.Scene(),m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{a:{value:new THREE.Color(top)},b:{value:new THREE.Color(hor)},c:{value:new THREE.Color(gnd)}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 d;uniform vec3 a,b,c;void main(){float y=normalize(d).y;gl_FragColor=vec4(y>0.?mix(b,a,pow(y,.5)):mix(b,c,smoothstep(0.,-.25,y)),1.);}'});const e=new THREE.Mesh(new THREE.SphereGeometry(5,32,24),m);s.add(e);const p=new THREE.PMREMGenerator(R),t=p.fromScene(s,.02,.1,20);p.dispose();return env[k]=t.texture}
 // smoke trail behind the first stage while the air is thick
 function makeTrail(){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.uT,uA:{value:0},uNo:{value:SpaceTex.noise},uSv:{value:V3()}},
   vertexShader:'varying vec2 u;varying vec3 n,e;void main(){u=uv;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);e=q.xyz;gl_Position=projectionMatrix*q;}',
   fragmentShader:`varying vec2 u;varying vec3 n,e;uniform float uT,uA;uniform sampler2D uNo;uniform vec3 uSv;void main(){float l=1.-u.y;vec3 N=normalize(n),E=normalize(e);if(dot(N,E)>0.)N=-N;float f=abs(dot(N,E));vec2 q=vec2(u.x*3.,l*7.-uT*1.6);float a=texture2D(uNo,q).g*.6+texture2D(uNo,q*2.7+.3).g*.4;
    float d=smoothstep(.12,.62,f*.62+a*.62-.12)*smoothstep(0.,.10,l)*pow(1.-l,.7)*uA;float s=dot(N,uSv)*.5+.5;vec3 c=vec3(1.)*(.22+1.0*s*s)*(.62+.6*a)+vec3(.10,.13,.17);c+=vec3(1.,.40,.10)*exp(-l*16.)*1.4;gl_FragColor=vec4(c,d);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});const M=new THREE.Mesh(new THREE.CylinderGeometry(1.7,16,330,40,1,true).translate(0,-165-20,0),m);M.renderOrder=5;M.frustumCulled=false;return M}
 function setup(w,obj,flames){const sn=Q.tier>1?2048:1024;if(L.shadow.mapSize.x!==sn){L.shadow.mapSize.set(sn,sn);if(L.shadow.map){L.shadow.map.dispose();L.shadow.map=null}}
 const E=!w,launch=E&&!!obj.userData.a;w0=w;const id=E?'earth':w.id,star=w&&w.star,st=(AT[E?(launch?'earth':'home'):id]||[[0,0,90,34]]),[la,lo,az,el]=st[launch||E?0:G.site%st.length];mode=launch?'launch':E?'home':'climb';
  air=AIR[id]||null;const kind=E?5:star?6:w.kind,mp={earth:2048,moon:2048,mars:1440,europa:1440}[id]||0;quad.material=material(kind,!!air,mp);
  u.uMap.k=mp?id:0;if(mp)map(id);if(E)map('cloud');if(kind<2)u.uT1.value=SpaceTex.relief;u.uT2.value=SpaceTex.noise;u.uR.value=E?6371:w.R;
  if(air){u.uB.value.set(...air.b);u.uMi.value.set(...air.m);u.uAl.value.set(...(air.al||[1,1,1]));u.uA.value.set(air.H,air.Hm,air.g,air.ms*4);u.uAt.value=air.top}
  u.uG.value.set(E?'#22384a':star?GND[id][0]:({moon:'#7c7a75',mars:'#a5764f',europa:'#cfccc4',venus:'#8a6a48',titan:'#7a5a30'})[id]);
  // the frame of the site: x along the flight, y up, z to the right of it
  const p=la*DEG,l=lo*DEG,a=az*DEG,U1=V3(Math.cos(p)*Math.cos(l),Math.cos(p)*Math.sin(l),Math.sin(p)),Ea=V3(-Math.sin(l),Math.cos(l),0),No=V3().crossVectors(U1,Ea),X=Ea.clone().multiplyScalar(Math.sin(a)).addScaledVector(No,Math.cos(a));M0.makeBasis(X,U1,V3().crossVectors(X,U1));
  const ea=launch?-.35:.15; // an early summer morning at the launch site: the Sun is low, 20 degrees north of east
  S0.set(Math.cos(el*DEG)*Math.cos(ea),Math.sin(el*DEG),Math.cos(el*DEG)*Math.sin(ea));if(!E&&!launch)S0.set(Math.cos(el*DEG)*.80,Math.sin(el*DEG),Math.cos(el*DEG)*.60);
  const sc=new THREE.Color(w?w.sky.sun:'#fff3e2');u.uE.value.copy(sc).multiplyScalar(star?3.6:4.2);E0.copy(u.uE.value);u.uSr.value=w&&w.sky.rad||.0047;L.color.copy(sc);
  if(ship)fg.remove(ship);ship=obj;fl=flames||[];fg.add(ship);if(drop){fg.remove(drop.m);drop=null}
  fg.environment=E?(launch?around('day','#3f6fae','#a9c4dc','#6f6a5a'):around('orbit','#05070c','#5b86b8','#5f7f9f')):around(id,'#030304',air?'#'+new THREE.Color(w.sky.hor).multiplyScalar(.5).getHexString():'#060606','#'+u.uG.value.clone().multiplyScalar(.6).getHexString());
  if(launch&&!site){site=makeSite();smoke=makeSmoke([70,130,210][Q.tier]);trail=makeTrail()}
  if(site){fg.remove(site,smoke,trail);smoke.userData.clear()}if(launch){fg.add(site,smoke,trail);site.userData.arms.forEach(o=>o.rotation.y=0)}hadA=launch;open=0;was=0;emit=0;lastH=lastX=0;tL=U.uT.value;
  if(star)setTimeout(()=>{if(G.mode==='climb'&&w0===w)say('Nobody has a picture of this ground, so from up here we show a plain ball.')},4200);
  Clouds.setup(fg,u,quad,launch,E);
  Sky.star(w&&w.sky.rad);U.uSun.value.copy(S0)}
 // ----- once per frame: arms, smoke, falling stage, fire light -----
 function live(h,move){const now=U.uT.value,d=clamp(now-tL,0,.06);tL=now;const F=fl[0],P=F?F.material.uniforms.uP.value:0;if(F){F.visible=P>.015}
  const gl=ship.userData.gl;if(gl){const q=gl.material.uniforms.uP.value;gl.visible=q>.02&&G.E&&!G.E.done;SM.shield.emissiveIntensity=gl.visible?Math.pow(q,1.5)*2.6:0;fire.position.set(0,-2.6,0).applyQuaternion(ship.quaternion);fire.color.set('#ff8a55');fire.intensity=gl.visible?q*60:0;return}
  if(mode==='climb'){if(F&&w0.rho<.1)F.material.uniforms.uW.value=Math.max(F.material.uniforms.uW.value,.86);fire.position.set(0,-1.2,0).applyQuaternion(ship.quaternion);fire.color.set('#9fb4ff');fire.intensity=P*(air?14:6);return}
  if(mode!=='launch')return;const A=ship.userData.a,up=A.visible;SM.bell.emissive.set('#ff6a2a');SM.bell.emissiveIntensity=P*(up?.8:.35);
  fire.position.set(0,up?-9:33.5,0).applyQuaternion(ship.quaternion);fire.color.set(up?'#ffa35c':'#9fc0ff');fire.intensity=P*(up?2600*Math.exp(-h/9000):40);
  // stage one falls away, slowly turning, while the upper stage coasts clear
  if(hadA&&!up){const m=A.clone();m.visible=true;const g=new THREE.Group();g.add(m);m.position.y=-17;drop={m:g,t:0,v:0};g.quaternion.copy(ship.quaternion);g.position.set(0,17,0).applyQuaternion(ship.quaternion);fg.add(g);for(let i=0;i<26;i++){const a=Math.random()*TAU,q=v.set(Math.cos(a)*(9+Math.random()*12),(Math.random()-.5)*9,Math.sin(a)*(9+Math.random()*12)).applyQuaternion(ship.quaternion);v2.set(0,35,0).applyQuaternion(ship.quaternion);smoke.userData.put(v2.x,v2.y,v2.z,q.x,q.y,q.z,.8,5,1.1,.35,1,.2)}}hadA=up;
  if(drop){drop.t+=d;drop.v+=d*16;v.set(0,-1,0).applyQuaternion(ship.quaternion);drop.m.position.addScaledVector(v,(3+drop.v)*d);drop.m.rotateX(d*.11);drop.m.rotateZ(d*.05);if(drop.t>9){fg.remove(drop.m);drop=null}}
  const U2=smoke.userData,near=h<2600,sx=-move*6371e3;site.visible=near;site.position.set(sx,-h,0);
  if(P>.02)open=Math.min(1,open+d*.9);site.userData.arms.forEach((o,i)=>o.rotation.y=open*open*(3-2*open)*(i===3?1.9:1.45));
  // before launch: cold oxygen boils off and drifts from the vents. At ignition: the trench throws out steam on both sides
  const dy=h-lastH,dx=sx-lastX;lastH=h;lastX=sx;for(const p of U2.P){p.y-=dy;p.x+=dx}const full=[.45,.75,1][Q.tier];emit+=d;
  if(P<.02&&near&&h<5){if(emit>.11/full){emit=0;const hi=Math.random()<.5;U2.put(hi?1.9:-1.4,hi?43.6:28.5,hi?.9:1.7,1.6+Math.random(),-.7,.5,.45,1.5,2.4,.5,1,.5);if(Math.random()<.6)U2.put(-1.5,-1.4,2,1.2,-.5,1.4,.6,1.4,2.6,.4,1,.5)}}
  else if(near&&P>.05&&h<420){const e=.016/full,kq=Math.exp(-h/150);while(emit>e){emit-=e;const s=Math.random()<.86?-1:.6,z=s*(16+Math.random()*9),f=(46+Math.random()*50)*(.35+.65*kq);if(Math.random()<.72*kq+.05)U2.put((Math.random()-.5)*7,-h-1.8,z,(Math.random()-.5)*34,4+Math.random()*16,s*f,3+Math.random()*3,13+Math.random()*8,3.4+Math.random()*3,.86,1,1.0,1.7);
     else if(h<240){const a=Math.random()*TAU,q=8+Math.random()*16;U2.put(Math.cos(a)*3,-h-2,Math.sin(a)*3,Math.cos(a)*q*1.6,1+Math.random()*3,Math.sin(a)*q*1.6,2,7,2.6,.6,.95,1.1,1.2)}}
   // ice shaken off the cold tank
   if(h<120&&Math.random()<.6*full){const a=Math.random()*TAU;U2.put(Math.cos(a)*2.3,14+Math.random()*14,Math.sin(a)*2.3,Math.cos(a)*1.4,-9,Math.sin(a)*1.4,.10+Math.random()*.12,.5,1.1,.9,1.1,.1,-14)}}
  else emit=0;
  smoke.position.set(0,0,0);U2.u.uGr.value=-4-h;v.set(0,-9,0).applyQuaternion(ship.quaternion);U2.u.uFire.value.set(v.x,v.y,v.z,near?P*.55*Math.exp(-h/260):0);if(Crash.hit){Crash.glow(U2.u.uFire.value);const g=U2.u.uFire.value;fire.position.set(g.x,g.y,g.z);fire.color.set('#ff9a4a');fire.intensity=900*g.w}else U2.step(d,-4-h);
  const ta=smooth(60,420,h)*(1-smooth(9e3,26e3,h))*(up?1:0)*clamp(P);trail.visible=ta>.01;trail.material.uniforms.uA.value=ta*.8;trail.quaternion.copy(ship.quaternion)}
 // h: metres up. Rk: planet radius in km. move: angle flown around the planet
 function draw(h,Rk,H,skyTop,skyHor,move){const cp=cam.position,gy=mode==='launch'?4:0,hc=Math.max(1e-3,(h+cp.y+gy)/1000);
  // the site frame turns under the ship as it flies on; the Sun stays where it is
  rot.makeRotationZ(-move);u.uM.value.setFromMatrix4(new THREE.Matrix4().multiplyMatrices(M0,rot));u.uS.value.copy(S0).applyAxisAngle(v.set(0,0,1),move);
  u.uV.value.setFromMatrix4(cam.matrixWorld);cam.updateMatrixWorld();u.uV.value.setFromMatrix4(cam.matrixWorld);const f=Math.tan(cam.fov*DEG/2);u.uF.value.set(f*cam.aspect,f);const sk=[.5,.6,.75][Q.tier];u.uPx.value=2*f/Math.max(300,R.domElement.height*sk);
  u.uH.value=hc;const X0=move*u.uR.value;u.uX.value=(X0+cp.x/1000)%16384;const near=mode==='launch'?1-smooth(25,60,Math.abs(X0)):0;u.uQ.value.set(X0+cp.x/1000,cp.z/1000,near,mode==='launch'?1-smooth(25,190,Math.abs(X0)+hc):0);
  if(u.uMap.k){const t=tex[u.uMap.k];u.uMap.value=t.ok?t.t:lit;u.uMp.value=t.ok}if(tex.cloud){u.uCl.value=tex.cloud.ok?tex.cloud.t:lit;u.uCp.value=tex.cloud.ok}
  const a=H?Math.exp(-h/(H*1.25)):0;u.uSt.value=.30*(1-Math.min(1,a*3))*(w0&&(w0.kind===2||w0.kind===4)?smooth(.4,.8,h/1000/air.top):1);
  // sunlight through the air above, and light from the sky and the ground
  // The camera opens up a little while the Sun is low and the air is thick. Low sunlight loses blue on its long way: it turns gold
  let ex=1;const lowS=air&&!(w0&&(w0.kind===2||w0.kind===4)),ev=E5()?lerp(1.15,1.75,Math.exp(-h/14000)):1;u.uE.value.copy(E0).multiplyScalar(ev);L.color.copy(u.uE.value).multiplyScalar(1/4.2);
  if(lowS)L.color.multiply(day.setRGB(...Air.through(air,h/1000,u.uS.value.y,E5())));if(air&&(w0?w0.kind===2||w0.kind===4:0)){const o=w0.kind===2?Math.log(1+Math.exp((66-h/1000)/4))*4*.75:44*.036*Math.exp(-(h/1000-60)/44);ex=Math.exp(-o*.55);}
  L.intensity=4.2*ex*(mode==='launch'?lerp(1,.86,a):1);Hm.color.copy(blk).lerp(day.set(skyTop).lerp(v2c.set(skyHor),.5),Math.min(1,a*1.2)).lerp(v2c.set(w0?u.uG.value.clone().multiplyScalar(0).getHex():'#0a1420'),1-Math.min(1,a*1.2));
  Hm.groundColor.copy(u.uG.value).lerp(day.set(E5()?'#8fa6b8':'#'+u.uG.value.getHexString()),.6);Hm.intensity=.25+.85*Math.max(a,1-ex);
  L.position.copy(u.uS.value).multiplyScalar(200);L.target.position.set(0,mode==='launch'?24:0,0);L.position.add(L.target.position);const q=mode==='launch'?74:14,c=L.shadow.camera;if(c.right!==q){c.left=c.bottom=-q;c.right=c.top=q;c.near=40;c.far=360;c.updateProjectionMatrix()}
  if(smoke){const s=smoke.userData.u;s.uSunV.value.copy(u.uS.value).transformDirection(cam.matrixWorldInverse);s.uUpV.value.set(0,1,0).transformDirection(cam.matrixWorldInverse);s.uSunC.value.copy(L.color).multiplyScalar(1.12);s.uSkyC.value.setRGB(.24,.31,.41).multiplyScalar(.35+.65*a);trail.material.uniforms.uSv.value.copy(s.uSunV.value)}
  live(h,move);const n0=U.uN.value;U.uN.value=lit;
<<<<<<< HEAD
  if(E5())Sea.frame(u,bg,flat,quad,fg,back,ship,X0,hc,-h-gy,mode==='home'||X0>.45);
=======
  Clouds.frame(!w0,(h+gy)/1000,X0,fl[0]?fl[0].material.uniforms.uP.value:0,sk);
>>>>>>> team/j-clouds
  // on slower machines the ground and sky are drawn smaller and stretched; the ship stays sharp
  let lo=false;if(sk<1&&HDR){R.getDrawingBufferSize(vs);const x=Math.ceil(vs.x*sk),y=Math.ceil(vs.y*sk);if(!low)low=new THREE.WebGLRenderTarget(x,y,{type:THREE.HalfFloatType,depthBuffer:false});else if(low.width!==x||low.height!==y)low.setSize(x,y);R.setRenderTarget(low);R.render(bg,flat);R.setRenderTarget(null);lo=true}
  up.uniforms.t.value=lo?low.texture:null;back.material=lo?up:quad.material;Post.begin();R.render(fg,cam);Post.end();U.uN.value=n0}
 const v2c=new THREE.Color(),E5=()=>!w0,vs=new THREE.Vector2(),up=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null}},vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.003*sqrt(max(c,0.)+.0004);gl_FragColor=vec4(max(c,0.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});let low=null;
 // the backdrop goes first in the same pass as the ship, so the smooth edges are worked out once
 const back=new THREE.Mesh(quad.geometry,up);back.frustumCulled=false;back.renderOrder=-100;fg.add(back);
 return{setup,draw,redo,fg,L,map:k=>map(k),get ship(){return ship},get smoke(){return smoke},get fl(){return fl}}})();
