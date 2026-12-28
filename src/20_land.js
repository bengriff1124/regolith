// ===== The ground, the rocks and the lakes =====
// The land is a 1024 x 1024 height map, 4 m per step, that repeats every 4096 m. Land.h(x,z) is the ground everyone stands on.
// Shapes follow each place: craters by age and size on the Moon, buttes and ripples on Mars, long dunes on Titan, double ridges on
// Europa, flat lava and pancake domes on Venus. Heights are gentler than some real ones so that a rover can get around.
const Land=(()=>{
 const N=1024,M=N-1,C=4,P=N*C,H=new Float32Array(N*N),A=new Uint8Array(N*N*4);let lake=-1e4,W0=null,fresh=[],siteN=0;
 // A: brightness (128 leaves the color alone), second soil 0-255, stain or bright ice 0-255, loose blocks 0-255
 const gn=(x,y,per,s)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10),m=a=>((a%per)+per)%per,
  g=(i,j,dx,dy)=>{const a=hash2(m(i),m(j),s)*TAU;return Math.cos(a)*dx+Math.sin(a)*dy};
  return lerp(lerp(g(x0,y0,fx,fy),g(x0+1,y0,fx-1,fy),u),lerp(g(x0,y0+1,fx,fy-1),g(x0+1,y0+1,fx-1,fy-1),u),v)*1.5};
 // several sizes of smooth noise on the whole map. Row by row with a table of directions, so it is quick
 function field(per,seed,oct=5,gain=.5,ridged=0){const F=new Float32Array(N*N),U1=new Float32Array(N),D=new Float32Array(N),I0=new Int32Array(N),I1=new Int32Array(N);let amp=1;
  for(let o=0;o<oct;o++,per*=2,amp*=gain){const gx=new Float32Array(per*per),gy=new Float32Array(per*per);
   for(let j=0;j<per;j++)for(let i=0;i<per;i++){const a=hash2(i,j,seed+o*7)*TAU;gx[j*per+i]=Math.cos(a)*1.5*amp;gy[j*per+i]=Math.sin(a)*1.5*amp}
   for(let i=0;i<N;i++){const x=i*per/N,x0=x|0,f=x-x0;I0[i]=x0;I1[i]=(x0+1)%per;D[i]=f;U1[i]=f*f*f*(f*(f*6-15)+10)}
   for(let j=0;j<N;j++){const y=j*per/N,y0=y|0,g=y-y0,v=g*g*g*(g*(g*6-15)+10),r0=y0*per,r1=(y0+1)%per*per,q=j*N;
    for(let i=0;i<N;i++){const a=I0[i],b=I1[i],f=D[i],u=U1[i],n0=gx[r0+a]*f+gy[r0+a]*g,n1=gx[r0+b]*(f-1)+gy[r0+b]*g,n2=gx[r1+a]*f+gy[r1+a]*(g-1),n3=gx[r1+b]*(f-1)+gy[r1+b]*(g-1),
     t=n0+(n1-n0)*u,w=t+(n2+(n3-n2)*u-t)*v;F[q+i]+=ridged?amp*.5-Math.abs(w)*2:w}}}return F}
 const each=f=>{for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k++)f(k,i/N,j/N)};
 const put=(k,c,v)=>{A[k*4+c]=v<0?0:v>255?255:v};
 const wrapD=a=>a-Math.round(a),far=(u,v)=>Math.hypot(wrapD(u),wrapD(v))*P; // distance from the landing place on the repeating map
 const place=(d,a)=>[Math.sin(a)*d,-Math.cos(a)*d];
 const stamp=(cx,cz,rad,f)=>{const R0=Math.ceil(rad/C),ci=Math.round(cx/C),cj=Math.round(cz/C);for(let j=-R0;j<=R0;j++)for(let i=-R0;i<=R0;i++){const d=Math.hypot(i,j)*C/rad;
  if(d<1){const k=((cj+j)&M)*N+((ci+i)&M);H[k]=f(H[k],d,i*C,j*C,k)}}};
 const h=(x,z)=>{x/=C;z/=C;const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,a=i&M,b=j&M,c=i+1&M,d=j+1&M;return(H[b*N+a]*(1-f)+H[b*N+c]*f)*(1-g)+(H[d*N+a]*(1-f)+H[d*N+c]*f)*g};
 const nor=(x,z,o,e=1.6)=>o.set(h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)).normalize();
 // is this spot in the sun? Looks toward the Sun for higher ground (1 lit, 0 dark)
 const shade=(x,z)=>{const s=U.uSun.value,l=Math.hypot(s.x,s.z)||1,t=s.y/l,h0=h(x,z)+.5;let q=1;for(let d=6,n=0;n<20&&q>0;n++,d*=1.27)q=Math.min(q,(h0+d*t-h(x+s.x/l*d,z+s.z/l*d))/(d*.045)+.5);
  q=clamp(q);return W0&&(W0.kind===2||W0.kind===4)?.6+.4*q:q};

 // A crater. age 0 is fresh: a deep bowl, a sharp raised rim, blocks and bright rays. age 1 is almost worn flat.
 function crater(x,z,r,age,steep,ice){const w=1-age,dp=r*lerp(.07,steep*.5,w*w),rim=dp*lerp(.10,.24,w),out=lerp(1.7,2.6,w),sd=(x*7+z*13)|0,p1=hash2(sd,1)*TAU,p2=hash2(sd,2)*TAU,ex=lerp(1.6,2.1,w);
  if(w>.7)fresh.push([x,z,r]);const reach=r*(w>.7?5:out),fl=r>110?.3:0;
  stamp(x,z,reach,(q,d,i,j,k)=>{d*=reach/r;const an=Math.atan2(j,i),e=d/(1+.05*Math.sin(an*2+p1)+.035*Math.sin(an*3+p2)+.02*Math.sin(an*7+p1)*w);let v=0;
   if(e<1){const t=fl?Math.max(0,(e-fl)/(1-fl)):e;v=-dp+(dp+rim)*Math.pow(t,ex);if(age>.4)v=lerp(v,(rim+dp)*smooth(0,1,t)-dp,(age-.4)*1.6)}
   else if(e<out)v=rim*Math.pow((out-e)/(out-1),3)*(1+.5*w*Math.sin(an*11+p2+e*4));
   if(w>.7){const ray=Math.max(0,1-(d-1)/4),g=.5+.5*Math.sin(an*13+p1+Math.sin(an*5+p2)*2.5),s=(d<1?.75:ray*ray*(.35+.65*g))*(w-.7)*3.3;A[k*4]=Math.min(255,A[k*4]+s*52);
    A[k*4+3]=Math.max(A[k*4+3],d>.75&&d<3?s*255*(d<1.4?1:.55):0);if(ice&&d<2.3)A[k*4+2]=Math.max(A[k*4+2],s*(d<1?330:190))}
   return q+v})}
 // small ones are far more common than big ones, and most are old
 function craters(r,n,o){const big=o.max||240;for(let i=0;i<n;i++){const R0=Math.min(big,(o.min||6.5)/Math.pow(r()*.998+.002,o.pow||.56)),x=r()*P,z=r()*P,a=R0>90?.35+.65*r():r()<(o.fresh||.1)?r()*.25:.3+.7*Math.sqrt(r());
   if(Math.min(x,P-x)<R0*2+60&&Math.min(z,P-z)<R0*2+60)continue;crater(x,z,R0,a,o.steep||.5)}}
 // layered rock: ledges and slopes in turn, with a skirt of fallen stones
 const ledges=(t,n)=>{t=clamp(t);const s=t*n,f=s-Math.floor(s);return t<.3?t*.9:lerp(t,(Math.floor(s)+smooth(.5,1,f))/n,.8)};
 function butte(a,d,R0,t,sd,feat){const[x,z]=place(d,a);stamp(x,z,R0*1.25,(q,e,i,j,k)=>{const w=e*1.25+gn(i/38,j/38,1e4,5+sd)*.15+gn(i/14,j/14,1e4,6)*.05,s=clamp((.98-w)/.42);if(s>.02)put(k,2,Math.max(A[k*4+2],smooth(.1,.4,s)*255));
   if(s>.02&&s<.5)put(k,3,190);return q+t*ledges(s,5)});feat.push({k:'butte',x,z,r:R0*.7,y:t*.5})}
 // long ridges in pairs, as on Europa: two crests with a groove between them. Low places let a rover through
 function pair(a,b,ht,gap,sd,stain,F){for(let j=0,m=Number.isInteger(a)?N:2*N;j<m;j++){const v=j/N,cx=a*v+b+Math.sin(v*TAU*2+sd)*.014+Math.sin(v*TAU*3+sd*2)*.007,g=ht*(.45+.75*smooth(-.35,.35,gn(v*9,sd,9,sd))),wd=gap*Math.sqrt(1+a*a);
   for(let q=-52;q<=52;q++){const i=Math.floor(cx*N)+q,d=Math.abs((i/N-cx)*P)/wd;if(d>3.4)continue;const k=(j&M)*N+(i&M),n=1+.10*gn(i/11,j/11,1e4,sd)+.12*gn(i/31,j/31,1e4,sd+1);
    if(F){const c=Math.exp(-((d*.42)**4));H[k]=lerp(H[k],F[k]*16,c*.9)}H[k]+=g*n*(Math.exp(-((d-1)**2)*2.6)*1.05-.22*Math.exp(-d*d*7));const s=Math.max(Math.exp(-d*d*5)*.9,Math.exp(-((d-2.1)**2)*2)*.75)*stain*255;if(s>A[k*4+2])put(k,2,s);if(d>1.2&&d<2.6)put(k,3,Math.max(A[k*4+3],120))}}}
 // fine parallel ridges in patches, older ones cut by younger ones
 function grooves(F,sets){each((k,u,v)=>{let s=0;for(const[a,b,t,o]of sets){const m=smooth(.02,.3,F[(k+o)&(N*N-1)]);if(m>0){const f=Math.abs(Math.sin((a*u+b*v)*Math.PI+F[k]*3));s=lerp(s,t*(1-f*f*.0-f)*1,m)}}H[k]+=s})}
 function flat(x,z,r,m,e=.35){stamp(x,z,r,(q,d,i,j,k)=>{A[k*4+3]*=smooth(.3,1,d);return lerp(m,q,smooth(e,1,d))})}

 const SITE={
  moon:[
   (r,F,f)=>{each((k,u,v)=>{H[k]+=F[k]*58;put(k,0,128+F[k]*22)});const[x,z]=place(1120,-.95);crater(x,z,520,.45,.44);craters(r,3600,{max:210,steep:.62,pow:.5})},
   (r,F,f)=>{each((k,u,v)=>{const q=wrapD(u-.17-.03*Math.sin(v*TAU*2)-.012*Math.sin(v*TAU*5+1))*P;H[k]+=F[k]*13+(q>-150&&q<60?11*smooth(-150,0,q)*(1-smooth(0,60,q))*(.6+F[k]):0);put(k,0,122+F[k]*20)});
     craters(r,3000,{max:150,steep:.6,fresh:.09,pow:.5})},
   (r,F,f)=>{each((k,u,v)=>{const q=Math.abs(wrapD(u-.31-.035*Math.sin(v*TAU*2+.6)-.016*Math.sin(v*TAU*5+2))*P);H[k]+=F[k]*20-(q<105?24*(1-smooth(12,105,q))*(.75+F[k]*.5):0);if(q>60&&q<105)put(k,3,130);put(k,0,120+F[k]*24)});
     craters(r,2200,{max:120,steep:.6,pow:.5})}],
  mars:[
   (r,F,f)=>{const E=field(10,91,4,.55);each((k,u,v)=>{H[k]+=F[k]*11+E[k]*2;put(k,1,(E[k]*.9+.08)*400);put(k,0,128+F[k]*26);
      // the old river delta: a tongue of layered mud with a worn, stepped edge
      const x=wrapD(u)*P+430,z=wrapD(v)*P+1020,d=Math.hypot(x,z*1.15)/620+E[k]*.28+F[k]*.2;if(d<1.1){const s=clamp((1.05-d)/.3);H[k]+=34*ledges(s,4);put(k,2,smooth(.08,.35,s)*(1-smooth(.85,1,s))*255);if(s<.6)put(k,3,170)}});
     craters(r,130,{max:90,steep:.42,fresh:.05});butte(-.62,430,95,38,1,f);butte(.9,840,170,56,2,f)},
   (r,F,f)=>{const E=field(12,93,4,.55);each((k)=>{H[k]+=F[k]*8+E[k]*1.3;put(k,1,(E[k]+.02)*330);put(k,0,138+F[k]*22)});craters(r,120,{max:80,steep:.4,fresh:.06});
     const[x,z]=place(300,.62);crater(x,z,17,0,.44,1);const[a,b]=place(560,-1);crater(a,b,8,0,.44,1)},
   (r,F,f)=>{const E=field(10,97,4,.55);each((k,u,v)=>{H[k]+=F[k]*15+E[k]*2.5;put(k,0,126+F[k]*26);const x=wrapD(u)*P,z=wrapD(v)*P;
      // dark dunes, each with a steep side away from the wind
      const dx=(x-640)/340,dz=(z-120)/420,m=1-smooth(.55,1,Math.hypot(dx,dz)+E[k]*.5);if(m>0){const q=x*.0105+z*.003+Math.sin(z*.013)*.5+F[k]*1.6,g=q-Math.floor(q);H[k]+=m*10*(.5+E[k])*(g<.68?smooth(0,.68,g):1-smooth(.68,1,g));put(k,1,m*340);put(k,0,128-m*46)}else put(k,1,(E[k]*.8)*300);
      // the foot of the mountain, all layers
      const d=Math.hypot(x+250,z+1750)/1050+F[k]*.25+E[k]*.1;if(d<1){const s=(1-d)*1.25;put(k,2,smooth(.06,.2,s)*230);if(s<.35)put(k,3,150)}});
     craters(r,120,{max:90,steep:.42,fresh:.05});butte(-.45,560,120,42,1,f);butte(.9,840,170,60,2,f);butte(-.12,420,70,30,3,[])}],
  titan:[
   (r,F,f)=>{const E=field(7,95,4,.5,1);each(k=>{H[k]+=F[k]*26+Math.min(0,-E[k]*7+1.5);put(k,1,(F[k]*-1.2+.1)*300);put(k,0,128+F[k]*26);put(k,3,E[k]>.35?160:0)});craters(r,5,{min:40,max:120,steep:.2,fresh:0})},
   (r,F,f)=>{const E=field(9,95,4,.5);each((k,u,v)=>{const x=wrapD(u)*P-60,z=wrapD(v)*P+300,d=Math.hypot(x,z)/880+F[k]*.12+E[k]*.05;H[k]+=F[k]*12+E[k]*3+(d<1?58*Math.pow(d,5):58*Math.exp(-(d-1)*3.2))*(.65+E[k]*.7);
      const g=smooth(1.05,1.4,d);put(k,1,g*300+E[k]*120);if(g>0){const q=v*34+F[k]*2.2,s=.5-.5*Math.cos(q*TAU);H[k]+=g*7*s*s}put(k,3,d>.8&&d<1.1?200:0);put(k,2,d<.8?(E[k]*.8)*300:0)});craters(r,12,{min:14,max:70,steep:.25,fresh:0})},
   (r,F,f)=>{const E=field(12,95,4,.5);each((k,u,v)=>{const q=(v+.0)*6+F[k]*.42+.12*Math.sin(u*TAU*3),g=wrapD(q),s=Math.pow(Math.max(0,Math.cos((Math.abs(g)-.5)*TAU)*.5+.5),1.5);
      H[k]+=s*50*(.8+.5*F[k])+E[k]*1.6;const m=smooth(.05,.3,s);put(k,1,m*255);put(k,0,132-m*8+E[k]*20);if(m>.3)H[k]+=.6*Math.pow(.5+.5*Math.sin((u*31+v*70+E[k]*1.5)*TAU),2)*m;put(k,3,m<.2?90:0)});craters(r,3,{min:20,max:50,steep:.2,fresh:0})}],
  europa:[
   (r,F,f)=>{grooves(F,[[88,34,5.5,0],[-60,96,4.5,99999],[30,140,4,400400]]);const E=field(16,99,4,.55,1);
     // rafts: pieces of the old ridged ice, tilted and lifted, in a jumble of refrozen ice
     const n=13;const cell=(i,j)=>{const a=((i%n)+n)%n,b=((j%n)+n)%n;return[i+.2+.6*hash2(a,b,5),j+.2+.6*hash2(a,b,6),hash2(a,b,7),hash2(a,b,8)-.5,hash2(a,b,9)-.5]};
     each((k,u,v)=>{const x=u*n+F[k]*.55,z=v*n+E[k]*.10,I=Math.floor(x),J=Math.floor(z);let a=9,b=9,c=null;for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){const o=cell(I+p,J+q),d=Math.hypot(o[0]-x,o[1]-z);if(d<a){b=a;a=d;c=o}else if(d<b)b=d}
      const e=(b-a)*.5*P/n,raft=c[2]<.55?smooth(7,38,e):0,ht=9+c[2]*26;H[k]=H[k]*raft+raft*(ht+(c[3]*(x-c[0])+c[4]*(z-c[1]))*24)+(1-raft)*(E[k]*9+F[k]*9);put(k,1,(1-raft)*255);put(k,2,(1-raft)*(80+E[k]*260+F[k]*120));put(k,3,raft<.7&&raft>.02?255:(1-raft)*140);put(k,0,132+raft*8)});
     pair(0,.12,13,34,3,.8,F);craters(r,14,{min:7,max:26,steep:.4,fresh:.3})},
   (r,F,f)=>{grooves(F,[[120,30,3.6,0],[-44,150,4,99999]]);const E=field(16,99,4,.55,1);each((k,u,v)=>{const x=wrapD(u)*P-160,z=wrapD(v)*P+520,d=Math.hypot(x,z*1.2)/640+F[k]*.3,m=1-smooth(.72,1.06,d);
      H[k]+=F[k]*12-m*26+m*E[k]*5+(d>.7&&d<1.6?5*Math.sin(d*34)*smooth(.7,.95,d)*(1-smooth(1.2,1.6,d)):0);put(k,1,m*260);put(k,2,m*(170+E[k]*260));put(k,3,m*120)});
     pair(-.5,.86,17,40,5,.95,F);pair(1,.62,15,34,8,.9,F);pair(0,.2,12,30,11,.8,F);craters(r,10,{min:7,max:24,steep:.4,fresh:.3})},
   (r,F,f)=>{grooves(F,[[96,40,4.2,0],[110,8,4,99999],[-70,120,3.4,400400]]);each(k=>{H[k]+=F[k]*16});pair(-.5,.10,15,44,2,.95,F);pair(-.5,.42,14,38,4,.9,F);pair(-1,.86,17,46,6,.95,F);pair(1,.66,14,32,9,.8,F);
     // the crack the vapor comes from
     each((k,u,v)=>{const q=Math.abs(wrapD(u-.063+(v-.826)*.4+.004*Math.sin(v*TAU*9)))*P;if(q<34){H[k]-=9*(1-smooth(5,34,q));put(k,2,Math.max(A[k*4+2],(1-smooth(6,34,q))*230))}});craters(r,10,{min:7,max:24,steep:.4,fresh:.3})}],
  venus:[
   (r,F,f)=>{const E=field(9,95,4,.5);each((k,u,v)=>{H[k]+=F[k]*8+E[k]*1.2;put(k,1,(E[k]-.2)*420);put(k,0,128+F[k]*30)});wrinkle(F);for(const[d,a,q,t]of[[420,1.2,150,13],[760,-1.3,190,20],[950,.5,170,16],[1300,2.2,260,30]])shield(d,a,q,t);craters(r,3,{min:60,max:120,steep:.3,fresh:0})},
   (r,F,f)=>{const E=field(8,95,5,.5);each((k,u,v)=>{const q=(F[k]*.8+E[k]*.5+1)*6,n=Math.floor(q),g=q-n,y=hash2(n,3,7);H[k]+=F[k]*52+4.5*smooth(0,.10,g)-4.5*g;put(k,0,100+y*62);put(k,1,(g<.2?255:0)+(E[k]-.2)*300);put(k,3,g<.12?230:0)});shield(620,1.3,170,26);shield(900,-1.1,220,34)},
   (r,F,f)=>{const E=field(12,95,4,.5);each((k,u,v)=>{const a=Math.sin((u*11+v*5+F[k]*1.1)*Math.PI),b=Math.sin((u*-6+v*13+F[k]*.9+.3)*Math.PI);
      H[k]+=F[k]*26+30*(1-Math.abs(a))*(.6+F[k]*.7)+15*(1-Math.abs(b))+E[k]*4;const low=smooth(.6,.95,Math.abs(a))*smooth(.5,.9,Math.abs(b));put(k,1,low*200);put(k,0,150-low*50+E[k]*24);put(k,2,(1-Math.abs(a))*110);put(k,3,140*(1-low))});butte(-.45,560,120,40,1,f);butte(.9,840,170,54,2,f)}],
  prox:[
   (r,F,f)=>{const E=field(9,95,4,.5);each(k=>{H[k]+=F[k]*26+E[k]*3;put(k,1,E[k]*330);put(k,0,126+F[k]*30)});craters(r,1500,{pow:.5,max:140,steep:.42})},
   (r,F,f)=>{const E=field(9,95,4,.5);each(k=>{H[k]+=F[k]*54+E[k]*4;put(k,1,E[k]*360);put(k,0,126+F[k]*30)});craters(r,1100,{pow:.5,max:120,steep:.42});butte(-.45,560,120,42,1,f);butte(.9,840,170,56,2,f)},
   (r,F,f)=>{const E=field(9,95,4,.5);each(k=>{H[k]+=F[k]*42+E[k]*4;put(k,1,E[k]*330);put(k,0,126+F[k]*30)});craters(r,1300,{pow:.5,max:150,steep:.42})}],
  trap:[
   (r,F,f)=>{const E=field(9,95,4,.5);each(k=>{H[k]+=F[k]*26+E[k]*5;put(k,1,(E[k]+.05)*340);put(k,0,128+F[k]*30)});craters(r,24,{min:9,max:80,steep:.35,fresh:.02})},
   (r,F,f)=>{const E=field(7,95,5,.5,1);each(k=>{H[k]+=F[k]*52-E[k]*9;put(k,1,-E[k]*300);put(k,0,128+F[k]*30);put(k,3,E[k]>.3?150:0)});craters(r,36,{min:9,max:90,steep:.35,fresh:.02});butte(-.45,560,120,42,1,f);butte(.9,840,170,56,2,f)},
   (r,F,f)=>{const E=field(9,95,4,.5);each(k=>{H[k]+=F[k]*40+E[k]*5;put(k,1,E[k]*340);put(k,0,128+F[k]*30);put(k,2,(F[k]*-1.3-.25)*300)});craters(r,30,{min:9,max:90,steep:.35,fresh:.02})}],
  lhs:[
   (r,F,f)=>{const E=field(9,95,4,.5);each(k=>{H[k]+=F[k]*32+E[k]*3;put(k,1,E[k]*340);put(k,0,126+F[k]*34)});craters(r,1800,{pow:.5,max:150,steep:.36})},
   (r,F,f)=>{const E=field(9,95,4,.5);each(k=>{H[k]+=F[k]*12+E[k]*2;put(k,1,E[k]*340);put(k,0,122+F[k]*30)});wrinkle(F);craters(r,2000,{pow:.5,max:120,steep:.36})},
   (r,F,f)=>{const E=field(8,95,5,.5);each(k=>{const q=(F[k]*.8+E[k]*.4+1)*5,n=Math.floor(q),g=q-n,y=hash2(n,3,7);H[k]+=F[k]*50+4*smooth(0,.12,g)-4*g;put(k,0,96+y*60);put(k,1,g<.25||y<.4?230:0);put(k,3,g<.14?230:0)});
     for(const[d,a,q,t]of[[640,-1.2,260,48]])shield(d,a,q,t);craters(r,900,{pow:.5,max:90,steep:.36});butte(-.45,560,120,40,1,f);butte(.9,840,170,54,2,f)}]};
 // low, long wrinkles where a lava plain was squeezed
 function wrinkle(F){each((k,u,v)=>{for(const[o,s,t]of[[.23,2,7],[.71,3,9]]){const q=wrapD(v-o-.05*Math.sin(u*TAU*s)-.02*Math.sin(u*TAU*(s+3)+o*9))*P;if(q>-140&&q<50)H[k]+=t*smooth(-140,0,q)*(1-smooth(0,50,q))*(.7+F[k])}})}
 // a small, low volcano with a pit on top
 function shield(d,a,r,t){const[x,z]=place(d,a);stamp(x,z,r,(q,e,i,j)=>q+t*Math.pow(1-e,1.25)*(1+.18*gn(i/60,j/60,1e4,8))*(1-Math.exp(-((1-e)**2)*30))-t*.34*(1-smooth(.05,.13,e)))}

 // The far hills, the river valleys, the gullies and the slides were worked out once, with running water where a world has or had some
 // (tools/art/erode.py), and saved as the difference to the land above. Here that is unpacked: numbers from a range coder, then wavelets.
 function unpack(q,b64){const B=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),L=6,V=new Float32Array(N*N),PR=new Uint16Array(1200).fill(2048);S=new Uint32Array([0xffffffff,B[0]<<24|B[1]<<16|B[2]<<8|B[3]]),V1=new Int32Array(N*N);let pos=4; // S: range and value; V1: sizes without sign
  const bit=i=>{const p=PR[i];let r=S[0],v=S[1],b;const t=(r>>>12)*p;if(v<t){r=t;PR[i]=p+(4096-p>>5);b=0}else{v-=t;r-=t;PR[i]=p-(p>>5);b=1}
   while(r<16777216){r*=256;v=(v*256+B[pos++])}S[0]=r;S[1]=v;return b};
  const num=c=>{let k=1;for(;k<15;k++)if(!bit(256+c*16+k))return k;let n=1,x=1;while(bit(1023+n))n++;for(let i=n-1;i>0;i--)x=x*2+bit(1100);return x+14};
  const CT=Uint8Array.from({length:64},(_,s)=>(s<3?s:s<5?3:s<8?4:s<14?5:s<30?6:7)*3);
  const band=(y0,x0,n,l)=>{const T=Math.min(16,n),z0=l===0?88:l===1?112:136;for(let ty=0;ty<n;ty+=T)for(let tx=0;tx<n;tx+=T){if(!bit(l*2+16))continue;
   for(let j=ty;j<ty+T;j++)for(let i=tx,k=(y0+j)*N+x0+tx;i<tx+T;i++,k++){const a=i?V1[k-1]:0;let u=0,c=0,d=0;if(j){u=V1[k-N];c=i<n-1&&(j===ty||i<tx+T-1)?V1[k-N+1]:0;d=i?V1[k-N-1]:0}
    const pr=l<L-1?V1[((y0>>1)+(j>>1))*N+(x0>>1)+(i>>1)]:0,s=2*a+2*u+c+d,c0=CT[s<63?s:63]+(pr<2?pr:2);if(bit(z0+c0)){const m=num(c0);PR[1101]=2048;V1[k]=m;V[k]=bit(1101)?-m:m}}}};
  const n0=N>>L;band(0,0,n0,L);for(let l=L-1;l>=0;l--){const n=N>>l+1;band(0,n,n,l);band(n,0,n,l);band(n,n,n,l)}
  const st=[1,1,1.3,1.8,2.4,3].map(x=>x*q),mul=(y0,x0,n,t)=>{for(let j=0;j<n;j++)for(let k=(y0+j)*N+x0,e=k+n;k<e;k++)V[k]*=t};mul(0,0,n0,st[5]);for(let l=0;l<L;l++){const n=N>>l+1;mul(0,n,n,st[l]);mul(n,0,n,st[l]);mul(n,n,n,st[l])}
  const K=1.149604398,AL=1.586134342,BE=.05298011854,GA=-.8829110762,DE=-.4435068522,e=new Float32Array(N/2),o=new Float32Array(N/2),W=new Float32Array(N*N);
  for(let l=L-1;l>=0;l--){const n=N>>l,h=n/2,m=h-1;
   // columns: whole rows at a time, first half smooth, second half detail
   const step=(a,b,c,f)=>{for(let j=0;j<h;j++){const A=(a+j)*N,p=(b+j)*N,s=(b+(j+c&m))*N;for(let i=0;i<n;i++)V[A+i]+=f*(V[p+i]+V[s+i])}};
   for(let j=0;j<n;j++){const f=j<h?K:1/K;for(let k=j*N,e=k+n;k<e;k++)V[k]*=f}step(0,h,-1,DE);step(h,0,1,GA);step(0,h,-1,BE);step(h,0,1,AL);
   for(let j=0;j<h;j++){W.set(V.subarray(j*N,j*N+n),2*j*N);W.set(V.subarray((h+j)*N,(h+j)*N+n),(2*j+1)*N)}
   for(let j=0;j<n;j++){const R=j*N;for(let i=0;i<h;i++){e[i]=W[R+i]*K;o[i]=W[R+h+i]/K}for(let i=0;i<h;i++)e[i]+=DE*(o[i]+o[i-1&m]);for(let i=0;i<h;i++)o[i]+=GA*(e[i]+e[i+1&m]);
    for(let i=0;i<h;i++)e[i]+=BE*(o[i]+o[i-1&m]);for(let i=0;i<h;i++)o[i]+=AL*(e[i]+e[i+1&m]);for(let i=0;i<h;i++){V[R+2*i]=e[i];V[R+2*i+1]=o[i]}}}
  return V}
 // Puts the baked shapes on the land. Fine soil gathers in the hollows of the new hills, stones where a slope is steep or ends
 function shapes(w,site){const X=typeof LANDX==='undefined'?0:LANDX[w.id+'_'+site];if(!X)return;const D=unpack(X[0],X[1]);for(let k=0;k<H.length;k++)H[k]+=D[k];
  const dry=w.kind===0||w.id==='prox',ice=w.kind===3,q=6;
  for(let j=0,k=0;j<N;j++){const up=(j-q&M)*N,dn=(j+q&M)*N;for(let i=0;i<N;i++,k++){const m=Math.abs(D[k])-3;if(m<=0)continue;const f=m<8?m/8:1,h0=H[k],a=H[j*N+(i-q&M)],b=H[j*N+(i+q&M)],c=H[up+i],d=H[dn+i],
    sl=Math.hypot(b-a,d-c)/(2*q*C),hol=(a+b+c+d)*.25-h0,n=k*4; // how steep, and how deep below its surroundings
    const st=sl>.5?1:sl>.28?(sl-.28)/.22:0,ho=hol>3?1:hol>.4?(hol-.4)/2.6:0,cr=hol<-3?1:hol<-.6?(-hol-.6)/2.4:0;
    A[n+3]=Math.max(A[n+3],f*(st*150+cr*60)*(1-ho*.6));
    if(dry){A[n]=Math.min(210,A[n]+f*(st*26+cr*10-ho*8))} // young soil on steep slopes is brighter
    else if(!ice){A[n+1]=lerp(A[n+1],ho*235*(1-st*.7),f*(ho>0?.85:.55*st));A[n]=clamp(A[n]+f*(cr*24-ho*34),40,215)}}}}
 function make(w,site,sd){siteN=site;const s=w.sites[site],r=rng(s.seed);W0=w;H.fill(0);fresh=[];for(let i=0;i<A.length;i+=4){A[i]=128;A[i+1]=A[i+2]=A[i+3]=0}sd.feat=[];
  const F=field(4,s.seed,6,w.kind===0||w.id==='prox'?.38:.42);(SITE[w.id]||SITE.moon)[site](r,F,sd.feat);
  // a level place to land and set off from, and one for a settlement
  let m=0;for(let a=0;a<12;a++)m+=h(Math.cos(a)*40,Math.sin(a)*40)/12;flat(0,0,150,m);flat(-84,-76,110,m,.55);
  if(s.pit){const[x,z]=place(420,.5);stamp(x,z,70,(q,d,i,j,k)=>{const an=Math.atan2(j,i),e=d*(1+.07*Math.sin(an*2)+.04*Math.sin(an*5+1));if(e<.62)put(k,2,255);if(e>.5)put(k,3,230);return q-55*(1-smooth(.5,.66,e))-4*(1-smooth(.62,.95,e))});sd.feat.push({k:'pit',x,z,r:44,y:4})}
  if(w.kind===2){const[x,z]=place(620,-.6);stamp(x,z,160,(q,d,i,j,k)=>{const n=d+.03*gn(i/40,j/40,1e4,3);if(n>.8&&n<.98)put(k,3,220);put(k,1,0);
    return q+27*(1-smooth(.66,.97,n))+2*gn(i/22,j/22,1e4,5)*(1-n)-5*(1-smooth(.03,.1,d))-1.6*Math.pow(.5+.5*Math.cos(Math.atan2(j,i)*9+gn(i/30,j/30,1e4,7)*4),14)*smooth(.1,.3,d)*(1-smooth(.6,.8,d))});sd.feat.push({k:'dome',x,z,r:120,y:14})}
  // the ridge you can photograph: its shape is in the baked file, its loose stones are put here
  {const[x,z]=place(700,2.4),b=w.kind===4||w.kind===2?48:66;stamp(x,z,130,(q,d,i,j,k)=>{put(k,3,Math.max(A[k*4+3],150*(1-d)));return q});sd.feat.push({k:'ridge',x,z,r:110,y:b*.6})}
  lake=-1e4;if(s.lake){const[x,z]=place(640,.25);lake=m-3.2;const u=gn;stamp(x,z,600,(q,d,i,j,k)=>{const e=d+.16*u(i/150,j/150,1e4,3)+.07*u(i/55,j/55,1e4,4)+.03*u(i/20,j/20,1e4,5);put(k,2,A[k*4+2]*smooth(.6,1,e));return lerp(m-14,q,smooth(.42,.86,e))});
   sd.feat.push({k:w.star?'sea':'shore',x,z:z+330,r:120,y:0})}
  shapes(w,site);sd.lake=lake;sun0(w);upload(w)}
 function sun0(w){const el=w.sunEl*DEG,A=w.sites[siteN].sunAz,ax=A===undefined?-.86:Math.sin(A*DEG),az=A===undefined?.42:-Math.cos(A*DEG),L=Math.hypot(ax,az);U.uSun.value.set(ax/L*Math.cos(el),Math.sin(el),az/L*Math.cos(el))}

 // Slope, long shadows and open sky for every step of the map, worked out on the graphics chip
 let tH,tA,rN,mN;const uN={uA:U.uH,uS:U.uSun,uSoft:{value:.02},uMin:{value:0}};
 const FN=`precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D uA;uniform vec3 uS;uniform float uSoft,uMin;
float H(vec2 p){return texelFetch(uA,ivec2(mod(p,1024.)),0).r;}
float B(vec2 p){vec2 i=floor(p),f=p-i;return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
void main(){vec2 p=floor(gl_FragCoord.xy);float h=H(p);vec3 n=normalize(vec3(H(p-vec2(1,0))-H(p+vec2(1,0)),8.,H(p-vec2(0,1))-H(p+vec2(0,1))));
 vec2 a=normalize(uS.xz);float el=uS.y/length(uS.xz),lt=1.,d=1.2;for(int i=0;i<44;i++){vec2 q=p+a*d;float g=d<14.?B(q):H(floor(q+.5)),m=d*4.;lt=min(lt,(h+m*el-g)/(m*uSoft+.35)+.5);if(lt<=0.)break;d=d*1.115+.35;}
 float o=0.;for(int k=0;k<8;k++){float b=float(k)*.7854+.3;vec2 c=vec2(cos(b),sin(b));float t=0.;for(int i=1;i<5;i++){float r=float(i*i)*1.3+.7;t=max(t,(H(floor(p+c*r+.5))-h)/(r*4.));}o+=1.-t/sqrt(1.+t*t);}
 lt=clamp(lt,0.,1.);gl_FragColor=vec4(n.xz*.5+.5,mix(uMin,1.,lt),clamp(o/8.,0.,1.));}`;
 function upload(w){if(!tH){tH=new THREE.DataTexture(H,N,N,THREE.RedFormat,THREE.FloatType);tH.wrapS=tH.wrapT=THREE.RepeatWrapping;U.uH.value=tH;
   tA=new THREE.DataTexture(A,N,N,THREE.RGBAFormat);tA.wrapS=tA.wrapT=THREE.RepeatWrapping;tA.magFilter=THREE.LinearFilter;tA.minFilter=THREE.LinearMipmapLinearFilter;tA.generateMipmaps=true;tA.anisotropy=4;U.uMat.value=tA;
   rN=Soil.RT(N,true,8);mN=Soil.mk(FN,uN);U.uN.value=rN.texture}
  tH.needsUpdate=tA.needsUpdate=true;uN.uSoft.value=Math.max(.012,(w.sky.rad||.0047)*1.6);uN.uMin.value=w.kind===2||w.kind===4?.6:0;bake();
  const k=KIND[w.id][siteN];Soil.make(k[0],k[1],w.sky.rad||.0047);Ground.look(w,k)}
 const bake=()=>Soil.run(mN,rN);
 R.domElement.addEventListener('webglcontextrestored',()=>setTimeout(()=>{if(rN){bake();Soil.redo();sunFar.shadow.needsUpdate=true;Sky.redo(W0)}Space.redo();Hangar.redo();gone=0;if(SAVE.q==='auto'&&Q.tier>1)Q.set(1);if(typeof render==='function')render()},60));
 // how blocky the ground is here, 0 to 1
 const blocks=(x,z)=>A[((Math.round(z/C)&M)*N+(Math.round(x/C)&M))*4+3]/255,soil=(x,z)=>A[((Math.round(z/C)&M)*N+(Math.round(x/C)&M))*4+1]/255;
 // the kinds of ground at each site: main, second (numbers in 19_soil.js), then how strongly layers show on steep faces
 const KIND={moon:[[0,1,0],[0,1,0],[0,1,.25]],mars:[[2,3,1],[10,3,.5],[2,3,1]],titan:[[8,9,.3],[8,9,.3],[8,9,.2]],europa:[[6,7,.12],[6,7,.12],[6,7,.12]],venus:[[4,5,.5],[4,5,.4],[4,5,.7]],
  prox:[[0,5,.3],[0,5,.6],[0,5,.3]],trap:[[8,3,.5],[5,3,.8],[5,3,.5]],lhs:[[0,5,.3],[0,5,.2],[0,5,.6]]};
 return{h,nor,shade,make,blocks,soil,P,C,get lake(){return lake},H,A,N}})();
U.uMat=U.uMat||{value:null};

// Colors of the ground as eyes would see them in white light. Main soil dark and bright, second soil dark and bright, steep faces dark and bright, stain.
const GROUND={
 moon:['#45433f','#aaa69e','#3f3d3a','#b0aca4','#5a5753','#a5a199','#6b6864'],
 mars:['#49423b','#a68d75','#3b3631','#8d7764','#5b4d42','#ab9179','#b19a83'],
 titan:['#2b2825','#a59e93','#1f1c19','#5d544a','#484039','#928879','#a39b8e'],
 europa:['#93a3ad','#f1f3f2','#84746a','#dad4cb','#8fa3b0','#dfe8ec','#9a7860'],
 venus:['#2b2a28','#8d8a85','#242321','#6f6b66','#3d3b38','#8d8983','#9e9a93'],
 prox:['#34312f','#807a75','#282624','#6b6662','#3f3b39','#7d7772','#87817b'],
 trap:['#332f2b','#90867b','#38322c','#867a6c','#423c36','#8b8075','#c3ced3'],
 lhs:['#1b1a19','#504e4b','#171615','#474542','#232221','#56534f','#5a5753']};
// One color that stands for each world: thrown dust, the map
const GC={moon:['#8d8a84','#6d6a66','#a39f98'],mars:['#95806c','#665a4f','#ad9780'],titan:['#6b6257','#474039','#a0978a'],europa:['#dbe1e3','#b3bfc7','#8d6248'],venus:['#77736d','#4b4845','#918c85'],prox:['#6b6561','#4a4643','#837c77'],trap:['#8b8078','#665c56','#a59b92'],lhs:['#4a4643','#302d2b','#645c56']};

// GLSL shared by the ground and the rocks. If the light specialist's haze exists it is used, otherwise three.js fog stays.
const LANDFX={
 h:`uniform highp sampler2D uH;
float tx(vec2 p){return texelFetch(uH,ivec2(mod(p,1024.)),0).r;}
float hh(vec2 w){vec2 p=w/4.,i=floor(p),f=p-i;return mix(mix(tx(i),tx(i+vec2(1,0)),f.x),mix(tx(i+vec2(0,1)),tx(i+vec2(1,1)),f.x),f.y);}
`,
 // Dust and broken rock send light back toward the Sun: flat, even brightness and a bright patch around your own shadow
 ph:`float soilLight(vec3 n,vec3 v,vec3 l,float k){float a=max(dot(n,l),0.),b=max(dot(n,v),0.),g=acos(clamp(dot(v,l),-1.,1.));
 return mix(1.,1.08/(a+b+.16),k*.75)*(1.+k*.75/(1.+tan(min(g,3.)*.5)/.09)+k*.12*cos(g));}
`,
 // Light inside ice: it enters on the lit side, scatters, and leaves around the corner, a little bluer because ice takes red first.
 // k: how clear the ice is. Thin edges seen against the Sun pass more. It ignores shadows on purpose: light does get under them this way
 ice:k=>`if(${k}>.004){vec3 iL=directionalLights[0].direction;float iN=dot(normal,iL),iW=max(0.,(iN+.55)/1.55)-max(iN,0.),iE=1.-abs(dot(normal,geometryViewDir)),iB=pow(max(0.,-dot(iL,geometryViewDir)),3.);
reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(.40,.70,1.)*.3183*${k}*(iW*.9+iB*iE*iE*.8);}`,
 // the same uniform may be asked for by two pieces of shader text: keep the first, with full precision
 uniq:f=>{const seen={};return f.replace(/^[ \t]*uniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/gm,(a,ty,names)=>{const L=names.split(',').map(x=>x.trim()).filter(x=>!seen[x]&&(seen[x]=1));
  return L.length?`uniform highp ${ty} ${L.join(',')};`:''})},
 haze:s=>typeof HAZE!=='undefined'?HAZE+'\n':'',
 end:f=>typeof HAZE!=='undefined'?f.replace('#include <fog_fragment>','').replace('#include <tonemapping_fragment>','gl_FragColor.rgb=haze(gl_FragColor.rgb,vWP);\n#include <tonemapping_fragment>'):f};

// What the camera can see, as a slice of the compass: things outside it need not be drawn. az: direction, half: half its width.
// Between the four corners of the picture the direction never goes farther, unless straight down or straight up is in the picture
const Sight=(()=>{const v=new THREE.Vector3(),q=new THREE.Quaternion(),S={az:0,half:9,far:1e9,update(){S.far=1e9;const ty=Math.tan(cam.fov*DEG/2),tx=ty*cam.aspect;q.copy(cam.quaternion).invert();v.set(0,1,0).applyQuaternion(q);
  if(Math.abs(v.x)<=Math.abs(v.z)*tx*1.02&&Math.abs(v.y)<=Math.abs(v.z)*ty*1.02){S.half=9;return}v.set(0,0,-1).applyQuaternion(cam.quaternion);if(Math.hypot(v.x,v.z)<.05){S.half=9;return}S.az=Math.atan2(v.z,v.x);let h=0;
  for(const x of[-tx,tx])for(const y of[-ty,ty]){v.set(x,y,-1).applyQuaternion(cam.quaternion);const a=Math.atan2(v.z,v.x)-S.az;h=Math.max(h,Math.abs(Math.atan2(Math.sin(a),Math.cos(a))))}S.half=h>2.4?9:h}};return S})();

// Ground mesh: the same square grid at 10 sizes, each twice as coarse as the one inside it. The finest step is 25 cm.
// Far rings with half the step, so that crests and valleys kilometres away keep their shape (tier 2)
const fineRing=()=>{const n=256,NS=32,g=new THREE.BufferGeometry(),p=[],sec=Array.from({length:NS},()=>[]),a0=n/4+4,a1=n-n/4-4;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)p.push((i-n/2)/2,0,(j-n/2)/2);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!(i>=a0&&i<a1&&j>=a0&&j<a1)){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;for(const t of[[a,c,b],[b,c,d]]){let x=0,z=0;for(const k of t){x+=p[k*3];z+=p[k*3+2]}sec[Math.floor((Math.atan2(z,x)/TAU+1)*NS)%NS].push(...t)}}
 const run=[0],ix=new Uint32Array(2*sec.reduce((q,s)=>q+s.length,0));let o=0;for(let i=0;i<NS*2;i++){ix.set(sec[i%NS],o);o+=sec[i%NS].length;run.push(o)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(1),3));g.setIndex(new THREE.BufferAttribute(ix,1));g.setDrawRange(0,o/2);g.run=run;return g};
const Ground=(()=>{const n=128,g=new THREE.BufferGeometry(),p=[],ix=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)p.push(i-n/2,0,j-n/2);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;ix.push(a,c,b,b,c,d)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(1),3));
 const hole=[];const q=n/4+2;for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!(i>=q&&i<n-q&&j>=q&&j<n-q)){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;hole.push(a,c,b,b,c,d)}
 const g2=g.clone(),gF=fineRing();// The rings with a hole are sorted by direction, twice around, so that one run of triangles covers any slice of the view
 const NS=32,sec=Array.from({length:NS},()=>[]);for(let i=0;i<hole.length;i+=3){let x=0,z=0;for(let k=0;k<3;k++){x+=p[hole[i+k]*3];z+=p[hole[i+k]*3+2]}sec[Math.floor((Math.atan2(z,x)/TAU+1)*NS)%NS].push(hole[i],hole[i+1],hole[i+2])}
 const run=[0];for(let i=0;i<NS*2;i++)run.push(run[i]+sec[i%NS].length);
 g.setIndex(ix);g2.setIndex([].concat(...sec,...sec));g2.setDrawRange(0,hole.length);const L=[];
 const X={uPal:{value:Array.from({length:7},()=>new THREE.Color())},uLy:{value:0},uPh:{value:0},uQl:{value:2},uDsp:{value:new THREE.Vector2(.5,0)},uAir:{value:0},uIce:{value:0},uFz:{value:0},uDome:{value:0},uOf:{value:new THREE.Vector2()}};
 const TAP=`
// the tile without a visible repeat: two shifted copies, and slow noise picks between them
vec4 tap(highp sampler2D t,vec2 u,vec2 dx,vec2 dy,float k){float l=k*9.,i=floor(l),f=smoothstep(.36,.64,l-i);vec2 a=fract(sin(vec2(3.1,7.3)*i)*7.),b=fract(sin(vec2(3.1,7.3)*(i+1.))*7.);
 if(f<=0.||uQl<.5)return textureGrad(t,u+a,dx,dy);if(f>=1.)return textureGrad(t,u+b,dx,dy);return mix(textureGrad(t,u+a,dx,dy),textureGrad(t,u+b,dx,dy),f);}
`;
 // Steep faces. face: broken rock in three sizes (56 m, 12 m, 2.9 m), seen from one side: slope along, slope up, light, tone.
 // beds: layers of rock with their own thickness and hardness: tone, how the edge leans, shade under the ledge. Thin ones fade out far away
 const FACE=`
vec4 face(vec2 p,float d){vec2 x=dFdx(p),y=dFdy(p);vec4 a=textureGrad(uTF,p/12.,x/12.,y/12.),b=vec4(.5,.5,1.,.5),e=b;
 if(uQl>.5)b=textureGrad(uTF,p.yx/56.+.3,x.yx/56.,y.yx/56.).yxzw;float n=1.-smoothstep(16.,50.,d);if(uQl>.5&&n>0.)e=mix(e,textureGrad(uTF,p/2.9+.6,x/2.9,y/2.9),n);
 return vec4((a.xy-.5)*2.+(b.xy-.5)*1.5+(e.xy-.5)*1.3,sqrt(a.z)*mix(1.,b.z,.12)*mix(1.,e.z,.5),a.w+b.w*.4+e.w-.7);}
float hb(float i){return fract(sin(i*12.9898+4.1)*4375.85);}
vec3 bed(float q,float s){float w=fwidth(q),k=1.-smoothstep(.25,.9,w),i=floor(q),f=q-i,h=hb(i+s),o=max(0.,h-hb(i-1.+s)); // o: this bed stands out over the one below
 return vec3(mix(.5,h,k),k*(smoothstep(.72,1.,f)*(.3+h)-(1.-smoothstep(0.,.22,f))*o*1.3),k*smoothstep(.84-w,1.,f)*max(0.,hb(i+1.+s)-h));}
vec3 beds(float y){float q=y/5.2;q+=.32*sin(q*1.9)+.18*sin(q*2.3+1.);vec3 a=bed(q,0.);if(uQl<.5)return a;vec3 b=bed(q*5.5+.25*sin(q*13.),37.);return vec3((a.x*.6+b.x*.4-.5)*2.+.5,a.y*1.3+b.y*.8,a.z+b.z*.8);}
`;
 const FL=5;for(let l=0;l<10;l++){const st=.25*(1<<l),fine={value:new THREE.Vector2(1,1)},o={value:new THREE.Vector2()},box={value:new THREE.Vector4(1,1,-1,-1)},m=new THREE.MeshStandardMaterial({roughness:.97,metalness:0,envMapIntensity:.25});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,X,{uO:o,uS:{value:st},uB:box,uFi:fine});
   s.vertexShader=`uniform vec2 uO,uFi;uniform float uS;uniform highp sampler2D uTH;uniform vec2 uDsp;uniform highp vec2 uOf;varying vec3 vWP;
`+LANDFX.h+`// small pits, ripples and slabs really move the ground near the camera
float dsp(vec2 w){if(uDsp.y<=0.)return 0.;float d=distance(w,cameraPosition.xz);if(d>28.)return 0.;return uDsp.y*(textureLod(uTH,(w+uOf)/40.,3.).a-uDsp.x)*1.6*smoothstep(28.,16.,d);}
float hd(vec2 w){return hh(w)+min(dsp(w),.03);}
`+s.vertexShader.replace('#include <begin_vertex>',`vec2 q=position.xz;float e=max(abs(q.x),abs(q.y))/64.;float mo=smoothstep(.72,.94,e)*uFi.y;
vec2 od=mod(q*uFi.x,2.)/uFi.x;vec2 w0=uO+q*uS;float y0=hd(w0);float y1=mo>0.?.5*(hd(w0-od*uS)+hd(w0+od*uS)):y0;
vec3 transformed=vec3(w0.x,mix(y0,y1,mo),w0.y);vWP=transformed;`);
   s.fragmentShader=`uniform float uLy,uPh,uQl,uLake,uAir;uniform highp vec2 uOf;uniform vec3 uPal[7];uniform vec4 uB;uniform highp vec3 uSun;
uniform highp sampler2D uTA,uTB,uTM,uTF,uNZ,uMat;float gRf=.97,gSpc=1.,gWet=0.;uniform float uIce,uFz,uDome;
`+BAKED+'\n'+LANDFX.haze()+LANDFX.ph+LANDFX.hap+TAP+FACE+sunShadow(s.fragmentShader).replace('#include <color_fragment>',`if(vWP.x>uB.x&&vWP.x<uB.z&&vWP.z>uB.y&&vWP.z<uB.w)discard;
vec2 wp=vWP.xz;vec3 vv=cameraPosition-vWP;float dst=length(vv);vv/=dst;
vec4 nt=texture2D(uN,wp/4096.+.5/1024.),mt=texture2D(uMat,wp/4096.+.5/1024.);vec3 gn;gn.xz=nt.rg*2.-1.;gn.y=sqrt(max(.05,1.-dot(gn.xz,gn.xz)));
vec4 z1=texture2D(uNZ,wp/697.),z2=texture2D(uNZ,wp/83.+.37),z3=texture2D(uNZ,wp/3911.+.6);
// which soil lies here, and how steep it is
float kb=smoothstep(.30,.70,mt.g+(z2.x-.5)*.75+(z2.z-.5)*.3),cw=smoothstep(.13,.30,1.-gn.y+(z2.y-.5)*.12);
vec2 dx=dFdx(wp),dy=dFdy(wp);float k=z1.a;vec2 wt=wp+uOf;
vec4 a=kb<.99?tap(uTA,wt/40.,dx/40.,dy/40.,k):vec4(.5),b=kb>.01?tap(uTB,wt/40.+.4,dx/40.,dy/40.,k):vec4(.5);
vec4 t=mix(a,b,kb);vec2 sl=(t.xy-.5)*2.5;float sh=t.z,tn=t.w;
vec3 c=mix(mix(uPal[0],uPal[1],a.w),mix(uPal[2],uPal[3],b.w),kb);
// grain, only where it can be seen
float nr=1.-smoothstep(14.,46.,dst);if(nr>0.){vec4 e=uQl>.5?tap(uTM,wp/2.6,dx/2.6,dy/2.6,fract(z2.a*2.)):textureGrad(uTM,wp/2.6,dx/2.6,dy/2.6);sl+=(e.xy-.5)*2.5*nr*.8;sh*=mix(1.,e.z,nr*.85);c*=mix(1.,.42+1.16*e.w,nr);}
// steep faces are looked at from the side, so nothing is stretched. Layers show there
vec3 cn=vec3(0);if(cw>.01){vec4 s,fz=vec4(0),fw=vec4(0);vec2 fa=abs(gn.xz);float fx=smoothstep(.38,.62,fa.x/(fa.x+fa.y+1e-4)+(z2.w-.5)*.12),vy=vWP.y*1.5;if(uQl<.5)fx=step(.5,fx);
 if(fx>.01)fz=face(vec2(wp.y,vy),dst);if(fx<.99)fw=face(vec2(wp.x,vy),dst);
 s=mix(fw,fz,fx);cn=vec3(fw.x*(1.-fx),s.y,fz.x*fx)*cw*.85;
 float ly=.5,lc=1.;if(uLy>.01){vec3 bd=beds(vWP.y+(z1.x-.5)*7.+(z2.x-.5)*1.1+dot(wp,vec2(.021,-.013)));float ot=uLy*smoothstep(.30,.55,z2.z*.6+z1.y*.5-.02);ly=mix(.5,bd.x,min(1.,ot*1.5));cn.y+=bd.y*ot*cw*.9;lc=1.-min(.85,bd.z*1.4*ot*cw);}
 c=mix(c,mix(uPal[4],uPal[5],clamp((s.w-.5)*(uIce>0.?.5:1.25)+ly,0.,1.)),cw*.9);sl*=1.-cw*.85;sh=mix(sh,s.z*lc,cw);}
// under a bright, closed sky there are no sharp shadows: the sides of pebbles are dark because they see less of it
c*=1./(1.+uDome*min(1.,dot(sl,sl))*.8);
// stain, bright rays, slow changes from place to place
c=mix(c,uPal[6]*(.55+.9*tn),clamp(mt.b*(.25+1.4*z2.y)-.3*(1.-tn),0.,.9)*(1.-uFz*cw)); // frost slides off steep rock
c*=mt.r*2.*(.74+.52*z1.x)*(.86+.28*z3.y)*(.9+.2*z2.x);
if(uAir>.5)c=mix(c,uPal[1]*.82,.22*smoothstep(.42,.75,z1.y)*gn.y*(1.-kb)); // settled dust
// the shore: soaked and shiny at the line, damp and dark a little higher, dry above
float wh=vWP.y-uLake+(z2.x-.5)*1.2,wet=uLake>-999.?1.-smoothstep(.1,1.9,wh):0.;gWet=uLake>-999.?1.-smoothstep(.0,.55,wh+(tn-.4)*1.1):0.;c*=1.-.58*wet;gRf=mix(mix(.97,.6,wet),.2,gWet);${LANDFX.ev}
vec3 gb=gn;gn=normalize(vec3(gn.x/gn.y+sl.x*(1.-.6*wet),1.,gn.z/gn.y+sl.y*(1.-.6*wet))+cn);if(dot(gn,vv)<.0)gn=normalize(gn-vv*dot(gn,vv)*1.02);
float gSun=nt.b*mix(1.,sh,.92)*soilLight(gn,vv,uSun,uPh);
c*=mix(1.,nt.a,.55)*(.55+.55*nt.a);diffuseColor.rgb=max(c,vec3(.004));gSpc=mix(.35,1.,wet);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=gRf;')
    .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=gSpc;').replace('#include <lights_fragment_end>',`radiance*=1.+3.5*gWet;\n${LANDFX.ice('uIce*nt.b')}\n#include <lights_fragment_end>`)
    .replace('#include <normal_fragment_begin>','vec3 normal=normalize((viewMatrix*vec4(gn,0.)).xyz);vec3 nonPerturbedNormal=normal;')
    .replace('#include <normal_fragment_maps>','');s.fragmentShader=LANDFX.uniq(LANDFX.end(s.fragmentShader))};
  const M=new THREE.Mesh(l?g2:g,m);M.frustumCulled=false;M.receiveShadow=true;scene.add(M);L.push({M,o,box,st,fine})}
 let first=0,vis=true,finer=false;const none=[9,9,-9,-9];
 // fewer fine rings on slower devices: 25 cm, 50 cm or 2 m steps
 function level(){const f=[3,1,0][Q.tier];X.uQl.value=Q.tier;const F2=Q.tier>1;if(F2!==finer){finer=F2;L.forEach((l,i)=>{l.fine.value.set(F2&&i>=FL?2:1,F2&&i===FL-1?0:1);if(i>=FL)l.M.geometry=F2?gF:g2})}if(f===first)return;first=f;L.forEach((l,i)=>{l.M.geometry=i===f?g:finer&&i>=FL?gF:g2;l.M.visible=vis&&i>=f;if(i<=f)l.box.value.set(...none)})}
 return{L,phase:X.uPh,look(w,k){(GROUND[w.id]||GROUND.moon).forEach((c,i)=>X.uPal.value[i].set(c));if(w.id==='mars'&&G.site===1)X.uPal.value[6].set('#dfe7ea');X.uLy.value=k[2];X.uOf.value.set(G.site*11.3+w.id.length*5.1,G.site*17.9+w.g*3);X.uPh.value=[1,.35,0,.55,0][w.id==='prox'?0:w.kind];X.uAir.value=w.id==='mars'?1:0;X.uIce.value=w.kind===3?.16:0;X.uDome.value=w.id==='titan'?1:0;X.uFz.value=w.id==='trap'||w.id==='mars'&&G.site===1?1:0;
   const dp={0:[.53,1],2:[.56,1],10:[.54,1],4:[.5,1],6:[.55,1],8:[.53,1],5:[.53,1]}[k[0]]||[.5,1];X.uDsp.value.set(...dp)},
  move(x,z){level();let pv=null;for(let i=first;i<L.length;i++){const l=L[i],s=l.st*2;l.o.value.set(Math.round(x/s)*s,Math.round(z/s)*s);if(pv){const h=pv.st*62.2;l.box.value.set(pv.o.value.x-h+.01,pv.o.value.y-h+.01,pv.o.value.x+h-.01,pv.o.value.y+h-.01)}pv=l}},
  cull(){if(Sight.half>3){g2.setDrawRange(0,hole.length);gF.setDrawRange(0,gF.run[NS]);return}const w=Sight.half+.12,a=Math.floor((Sight.az-w)/TAU*NS),b=Math.floor((Sight.az+w)/TAU*NS),s=((a%NS)+NS)%NS,n=Math.min(NS,b-a+1);g2.setDrawRange(run[s],run[s+n]-run[s]);gF.setDrawRange(gF.run[s],gF.run[s+n]-gF.run[s])},
  show(v){vis=v;L.forEach((l,i)=>l.M.visible=v&&i>=first)}}})();

// Stone colors per world: three rocks and the dust that settles on top
const STONE={moon:['#8f8b84','#77736d','#a5a098','#7d7a74'],mars:['#655c54','#504a44','#776759','#9f8770'],titan:['#a59e92','#8c8478','#bab2a5','#494139'],europa:['#e3eaed','#c9d6de','#cdbfb0','#eef0ee'],
 venus:['#7b7873','#5a5855','#8d8983','#5b5854'],prox:['#66615d','#4e4a47','#7a746f','#635e5a'],trap:['#7d746b','#5d554d','#948a7f','#80776a'],lhs:['#3c3733','#2b2725','#4c4640','#37322e']};
// How the stones of a world look: sharp, slab, round or ice; how many; and the steepness of the size law (few big, many small)
const STONES={moon:['sharp',1,.60],mars:['worn',1.5,.60],titan:['round',1.1,.44],europa:['ice',1,.62],venus:['slab',.9,.52],prox:['sharp',1.2,.6],trap:['worn',1.1,.55],lhs:['sharp',1.2,.6]};

// Rock surface: grain from the ground's own small tile, dust on top, soil and shade where it meets the ground
const RockFX={u:{uDu:{value:new THREE.Color()},uSo:{value:new THREE.Color()},uDa:{value:.5},uFr:{value:0},uIce:{value:0}},
 make(o={}){const m=onLand(new THREE.MeshStandardMaterial(Object.assign({roughness:.94,envMapIntensity:.3},o))),f=m.onBeforeCompile;
  m.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,U,RockFX.u,{uPh:Ground.phase});
   s.vertexShader=LANDFX.h+'varying vec3 vOP;varying float vUp;\n'+s.vertexShader.replace('#include <project_vertex>',`mat4 om=modelMatrix;
#ifdef USE_INSTANCING
om=modelMatrix*instanceMatrix;
#endif
vOP=transformed*vec3(length(om[0].xyz),length(om[1].xyz),length(om[2].xyz));vUp=(om*vec4(transformed,1.)).y;vUp-=hh((om*vec4(transformed,1.)).xz);
#include <project_vertex>`);
   s.fragmentShader=s.fragmentShader.replace('uniform sampler2D uN;','uniform sampler2D uN;\nuniform highp sampler2D uTM,uTA;uniform highp vec3 uDu,uSo,uSun;uniform float uDa,uPh,uFr,uIce;varying vec3 vOP;varying float vUp;\n'+LANDFX.haze()+LANDFX.ph);
   s.fragmentShader=s.fragmentShader.replace('float gSun=1.;',`$&
vec3 q0=normalize(cross(dFdx(vOP),dFdy(vOP))),q1=abs(q0);vec2 ru=q1.y>q1.x&&q1.y>q1.z?vOP.xz:q1.x>q1.z?vOP.zy:vOP.xy;
vec4 r1=texture2D(uTM,ru/2.1),r2=texture2D(uTM,ru/.55+.3),r3=texture2D(uTM,ru/8.3+.6);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
vec2 rs=(r1.xy-.5)*2.1+(r2.xy-.5)*1.1+(r3.xy-.5)*2.6;vec3 wn=inverseTransformDirection(normal,viewMatrix);
vec3 ta=normalize(cross(wn,vec3(.13,.31,.94))),tb=cross(wn,ta);wn=normalize(wn+(ta*rs.x+tb*rs.y)*(1.-uFr*.5));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);
float du=uDa*smoothstep(.45,.95,wn.y+(r1.w-.5)*.9+(r3.w-.5)*.9),so=1.-smoothstep(.0,.16,vUp+(r2.w-.5)*.10);
diffuseColor.rgb*=.10+1.8*(r1.w*.35+r2.w*.3+r3.w*.35);gSun*=mix(1.,r3.z*r1.z,.7);diffuseColor.rgb=mix(diffuseColor.rgb,uDu*(.7+.6*r2.w),du);diffuseColor.rgb=mix(diffuseColor.rgb,uSo*.8,so*.75);
diffuseColor.rgb*=.5+.5*smoothstep(-.05,.4,vUp);
vec3 rv=normalize(cameraPosition-vWP);gSun*=mix(.55,1.,smoothstep(-.02,.2,vUp))*soilLight(wn,rv,uSun,uPh*.7);`)
    .replace('#include <lights_physical_fragment>',`diffuseColor.rgb=max(diffuseColor.rgb,vec3(.003));
#include <lights_physical_fragment>
material.specularColor*=mix(.4,1.,uFr);`).replace('#include <lights_fragment_end>',LANDFX.ice('uIce')+'\n#include <lights_fragment_end>');
   s.fragmentShader=LANDFX.uniq(LANDFX.end(s.fragmentShader))};return m}};

// Loose rocks, scattered the same way every time from a number for each 40 m square. Big ones are solid.
const Rocks=(()=>{const mat=RockFX.make(),o=new THREE.Object3D(),col=new THREE.Color(),nv=new THREE.Vector3(),B=40,V=3;
 // three levels of detail: close and large, close and small, far away
 const LOD=[{d:7,n:60},{d:2,n:520},{d:1,n:900}];let I=[],N1=[],F1=[],D=[],cn=[],key='',solid=[],style='sharp',cfg=STONES.moon,pal=[];
 // A stone is a ball cut by flat breaks, then worn. st: sharp, worn, slab, round, ice. d: detail
 function rockGeo(s,d,st='sharp'){const r=rng(s*977+13),g=new THREE.IcosahedronGeometry(1,d),p=g.attributes.position,v=new THREE.Vector3(),cut=[],round=st==='round';
  const nc={sharp:16,worn:15,slab:9,ice:11,round:4}[st],soft={sharp:34,worn:20,slab:40,ice:46,round:5}[st];
  for(let i=0;i<nc;i++){const z=r()*2-1,a=(i+r()*.7)*2.4,c=Math.sqrt(1-z*z);cut.push([Math.cos(a)*c,z,Math.sin(a)*c,round?.9+.2*r():.56+.40*r()])}
  if(st==='slab'){cut.push([.05*r(),1,.07,.30],[0,-1,0,.34])}if(st==='ice')cut.push([.2*r(),1,.1,.62]);
  const sq=st==='slab'?[1.15,1,.9]:st==='round'?[1,.72+.2*r(),.86]:[1+.25*r(),.72+.2*r(),.8+.2*r()],bump=round?.035:.022,ph=r()*9;
  const nz=(x,y,z,k)=>Math.sin(x*k+ph+Math.sin(y*k*1.3+ph)*1.4)*Math.sin(y*k*.9+z*k*1.1+ph*2)+.5*Math.sin(z*k*2.1+x*k*1.7+ph*3+Math.sin(x*k*2)*.9);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();let e=0;for(const c of cut){const t=(v.x*c[0]+v.y*c[1]+v.z*c[2])/c[3];if(t>0)e+=Math.pow(t,soft)}
   let k=Math.pow(e+(round?.6:1e-4),-1/soft);k=Math.min(k,1.25)*(1+bump*nz(v.x,v.y,v.z,3.1)+bump*.6*nz(v.z,v.x,v.y,7.3)-(round?0:.05*Math.pow(1-Math.abs(nz(v.y,v.z,v.x,2.3))*.66,6)));p.setXYZ(i,v.x*k*sq[0],v.y*k*sq[1],v.z*k*sq[2])}g.computeVertexNormals();
  // soften the edges: mix each face's direction with the average at its corners
  const N3=g.attributes.normal,by=new Map(),ky=i=>Math.round(p.getX(i)*2e3)*67108864+Math.round(p.getY(i)*2e3)*8192+Math.round(p.getZ(i)*2e3),K1=new Array(p.count),hard=round?0:st==='worn'?.8:1.4;
  for(let i=0;i<p.count;i++){const q=K1[i]=ky(i);let a=by.get(q);if(!a)by.set(q,a=[0,0,0]);a[0]+=N3.getX(i);a[1]+=N3.getY(i);a[2]+=N3.getZ(i)}
  for(let i=0;i<p.count;i++){const a=by.get(K1[i]),l=Math.hypot(...a)||1;v.set(N3.getX(i)*hard+a[0]/l,N3.getY(i)*hard+a[1]/l,N3.getZ(i)*hard+a[2]/l).normalize();N3.setXYZ(i,v.x,v.y,v.z)}return g}
 // I: what the picture shows. N1 and F1 only throw shadows: N1 into the sharp map near you, F1 into the wide one,
 // where one point is 33 cm wide, so that simple stones will do
 const caster=(g,n,far)=>{const m=new THREE.InstancedMesh(g,mat,n);m.castShadow=true;m.frustumCulled=false;m.n=m.count=0;m.visible=vis;m.onBeforeRender=()=>{m.count=0};m.onBeforeShadow=(r,o,c,sc)=>{m.count=(sc===sunFar.shadow.camera)===far?m.n:0};scene.add(m);return m};
 function geos(st){for(const m of[...I,...N1,...F1]){scene.remove(m);m.geometry.dispose();m.dispose()}I=[];LOD.forEach((L,l)=>{for(let s=0;s<V;s++){const m=new THREE.InstancedMesh(rockGeo(s+l*0+1,L.d,st),mat,L.n);m.receiveShadow=l<2;m.frustumCulled=false;m.visible=vis;scene.add(m);I.push(m)}});N1=[];F1=[];for(let t=0;t<2*V;t++)N1.push(caster(I[t].geometry,LOD[t/V|0].n,false));for(let s=0;s<V;s++)F1.push(caster(I[2*V+s].geometry,LOD[0].n+LOD[1].n,true));for(const m of I)m.setColorAt(0,col)}
 let vis=true;
 function set(w){const u=RockFX.u,c=STONE[w.id]||STONE.moon;pal=c.slice(0,3).map(q=>new THREE.Color(q));u.uDu.value.set(c[3]);u.uSo.value.copy(new THREE.Color((GROUND[w.id]||GROUND.moon)[0])).lerp(new THREE.Color((GROUND[w.id]||GROUND.moon)[1]),.42);
  u.uDa.value={moon:.35,mars:.75,titan:.35,europa:.25,venus:.25,trap:.4}[w.id]||.35;u.uFr.value=w.kind===3?1:0;u.uIce.value=w.kind===3?.7:w.id==='titan'?.25:0;mat.roughness=w.kind===3?.5:.94;
  cfg=STONES[w.id]||STONES.moon;if(style!==cfg[0]||!I.length){style=cfg[0];geos(style)}key=''}
 function move(x,z,force){if(!I.length)return;const S=20,k=Math.floor(x/S)+','+Math.floor(z/S)+Q.tier;if(k===key&&!force)return;key=k;const ci=Math.floor(x/B),cj=Math.floor(z/B),RR=[4,6,8][Q.tier];cn=I.map(()=>0);D=I.map(()=>[]);solid=[];
  const wrapN=a=>((a%102)+102)%102,full=Q.tier>1?1:.7,lk=Land.lake;
  for(let j=-RR;j<=RR;j++)for(let i=-RR;i<=RR;i++){const a=ci+i,b=cj+j,A=wrapN(a),Bz=wrapN(b),ring=Math.max(Math.abs(i),Math.abs(j)),bl=Land.blocks((a+.5)*B,(b+.5)*B);
   const n=Math.floor((ring<2?34:ring<4?15:ring<6?9:6)*cfg[1]*full*(.30+1.0*hash2(A>>2,Bz>>2,77)+2.6*bl)*(1-.75*Land.soil((a+.5)*B,(b+.5)*B)*(bl>.3?0:1)));
   for(let q=0;q<n;q++){const h1=hash2(A*31+q,Bz*17,3),s=Math.min(3.4,.11*(1+bl*.5)/Math.pow(h1*.997+.003,cfg[2]));if(ring>1&&s<.17||ring>3&&s<.4||ring>5&&s<.7)continue;
    const px=(a+hash2(A,Bz,q*3+1))*B,pz=(b+hash2(A,Bz,q*3+2))*B,r0=Math.hypot(px,pz);if(r0<(s>.4?34:13))continue;let hit=0;for(const p of G.pois)if(Math.hypot(px-p.x,pz-p.z)<6){hit=1;break}if(hit)continue;
    const y=Land.h(px,pz);if(y<lk+.15||Land.hit(px,pz))continue;const dc=Math.hypot(px-x,pz-z),l=dc>52?2:s>.42&&dc<46?0:1;let t=l*V+q%V;if(l===0&&cn[t]>=LOD[0].n)t+=V;if(cn[t]>=LOD[t/V|0].n)continue;
    const h2=hash2(A,Bz,q*3+3);Land.nor(px,pz,nv,2);o.position.set(px,y+s*(style==='slab'?.06:style==='round'?.14:.04)-s*.22*h2,pz);
    o.rotation.set(nv.z*.9+(h2-.5)*(style==='slab'?.25:.7),h1*40,-nv.x*.9+(h1*7%1-.5)*(style==='slab'?.25:.7));o.scale.setScalar(s);o.updateMatrix();
    cn[t]++;const c1=new THREE.Color().copy(pal[(q*7+(h2*9|0))%3]).multiplyScalar(.72+.5*h2);D[t].push({x:px,y,z:pz,s,m:o.matrix.toArray(),c:[c1.r,c1.g,c1.b]});if(s>.62&&dc<150)solid.push({x:px,z:pz,r:s*.85,y})}}
  pv.w=0;pn.h=0;
  F1.forEach((m,i)=>{let n=0;for(const t of[i,i+V])for(const r of D[t])if(r.s>.3)m.instanceMatrix.array.set(r.m,n++*16);m.n=n;send(m.instanceMatrix,n)})}
 const send=(a,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true};
 // Fills the lists with what is in view, a little wider than needed, so that this is seldom done again. f: middle of the sharp shadow map
 const pv={w:0,az:0,x:0,z:0,far:0},pn={h:0,x:0,z:0};
 function cull(f){if(!I.length||!vis)return;const c=cam.position,w=Sight.half,da=Math.abs(Math.atan2(Math.sin(Sight.az-pv.az),Math.cos(Sight.az-pv.az)));
  if(!pv.w||(pv.w<3&&(w>3||w+da>pv.w))||pv.w>3&&w<2||Math.hypot(c.x-pv.x,c.z-pv.z)>3||Sight.far>pv.far||pv.far>1e8&&Sight.far<1e8){pv.w=w>3?9:w+.2;pv.az=Sight.az;pv.x=c.x;pv.z=c.z;pv.far=Sight.far;const ux=Math.cos(pv.az),uz=Math.sin(pv.az);
   I.forEach((m,t)=>{let n=0;const M=m.instanceMatrix.array,C=m.instanceColor.array;for(const r of D[t]){const x=r.x-c.x,z=r.z-c.z,l=Math.hypot(x,z),q=r.s*1.5+3;if(l>pv.far+q)continue;if(pv.w<3&&l>q*1.2&&Math.acos(clamp((x*ux+z*uz)/l,-1,1))-Math.asin(q/l)>pv.w)continue;M.set(r.m,n*16);C.set(r.c,n*3);n++}m.count=n;send(m.instanceMatrix,n);send(m.instanceColor,n)})}
  if(!Q.tier){for(const m of N1)m.n=0;return}const h=SHB[0],s=U.uSun.value;if(pn.h!==h||Math.hypot(f.x-pn.x,f.z-pn.z)>2){pn.h=h;pn.x=f.x;pn.z=f.z;const l=Math.hypot(s.x,s.z)||1,ax=s.z/l,az=-s.x/l,bx=s.y*az,by=s.z*ax-s.x*az,bz=-s.y*ax; // right and up as the sun sees them
   N1.forEach((m,t)=>{let n=0;for(const r of D[t]){const x=r.x-f.x,y=r.y-f.y,z=r.z-f.z,q=h+r.s*1.6+2.2;if(Math.abs(x*ax+z*az)<q&&Math.abs(x*bx+y*by+z*bz)<q)m.instanceMatrix.array.set(r.m,n++*16)}m.n=n;send(m.instanceMatrix,n)})}}
 return{set,move,cull,rockGeo,mat,get style(){return style},get I(){return I},get D(){return D},get solid(){return solid},show(v){vis=v;for(const m of[...I,...N1,...F1])m.visible=v}}})();

// Lakes: methane on Titan, and water that could be on TRAPPIST-1 e. The waves come from 28_sea.js, summed in every frame.
// The liquid mirrors the sky, and in full quality also the land. Reflection grows toward the horizon (Fresnel)
const Lake=(()=>{const m=new THREE.MeshStandardMaterial({color:'#160d05',roughness:.2,metalness:0,envMapIntensity:0,transparent:true}),M=new THREE.Mesh(new THREE.PlaneGeometry(16000,16000).rotateX(-Math.PI/2),m),K={lkF:{value:.02},lkD:{value:1}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,Sea.u,Sea.LK,K);s.vertexShader='varying vec3 vWP;\n'+s.vertexShader.replace('#include <project_vertex>','vWP=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
  s.fragmentShader='varying vec3 vWP;uniform sampler2D swA,swB,swC,lkM;uniform vec4 swO[3],swR,lkO,lkW;uniform vec2 lkV;uniform float lkF,lkD;\n'+LANDFX.haze()+LANDFX.h+s.fragmentShader.replace('#include <color_fragment>',`vec2 lw=vWP.xz;float ld=length(vWP-cameraPosition),dp=max(0.,vWP.y-hh(lw));
 // near the shore you look through the liquid at the ground; the longer the way through it, the more it hides
 vec3 lv=normalize(vWP-cameraPosition);diffuseColor.a=1.-exp(-dp*(1.+1./max(.25,-lv.y))*lkD);
 vec4 t1=texture2D(swA,lw*swO[0].z*.001)*2.-1.,t2=texture2D(swB,lw*swO[1].z*.001)*2.-1.,t3=texture2D(swC,lw*swO[2].z*.001)*2.-1.;
 // gusts: some patches are rougher, others lie still. Waves die out where it is only centimeters deep
 float gu=smoothstep(.3,.7,texture2D(uNZ,lw/310.).x)*1.1+.15,sh=smoothstep(0.,.25,dp);vec2 ls=(t1.yz+t2.yz+t3.yz)*gu*sh;
 if(lkW.z>0.){vec2 e=lw-lkW.xy;float r=max(length(e),.5);ls+=e/r*lkW.z*exp(-r*.22)*sin(r*6.-lkW.w*5.);}
 vec3 lost=smoothstep(vec3(-5.),vec3(-1.5),log2(length(fwidth(lw))*.5*vec3(swO[0].z,swO[1].z,swO[2].z)*.001));float sv=(swR.w+dot(lost,vec3(swO[0].w,swO[1].w,swO[2].w)))*gu*gu;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(sqrt(sqrt(2.*sv+2e-5)),.09,1.);')
   .replace('#include <normal_fragment_maps>','vec3 ln=normalize(vec3(-ls.x,1.,-ls.y));normal=normalize((viewMatrix*vec4(ln,0.)).xyz);')
   .replace('#include <opaque_fragment>',`float sg=sqrt(sv),nv=max(.01,-dot(lv,ln)),lf=lkF+(1.-lkF)*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*sg*sqrt(sg)*sg);
 vec3 lr=reflect(lv,ln);lr.y=abs(lr.y)+sg*.55*(1.-nv);vec3 lc=airLight(normalize(lr));
 if(lkO.x>.5){vec2 q=gl_FragCoord.xy/lkV;q.y=1.-q.y;vec3 vn=(viewMatrix*vec4(ls.x,0.,ls.y,0.)).xyz;q-=vec2(vn.x,-abs(vn.z)-sg*.3)*vec2(.55,.5);q=clamp(q,.002,.998);vec4 mr=texture2D(lkM,q);lc=mix(lc,mr.rgb,min(1.,mr.a));}
 vec3 lb=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;float la=diffuseColor.a;diffuseColor.a=la+(1.-la)*lf;
 outgoingLight=(lb*la*(1.-lf)+lc*lf+reflectedLight.directSpecular)/max(diffuseColor.a,.01);
#include <opaque_fragment>`);s.fragmentShader=s.fragmentShader.replace('uniform sampler2D swA','uniform highp sampler2D uNZ;uniform sampler2D swA');s.fragmentShader=LANDFX.uniq(LANDFX.end(s.fragmentShader))};
 M.look=w=>{m.color.set(w.lake||'#160d05');K.lkF.value=w.star?.02:.0145;K.lkD.value=w.star?.30:.45};
 M.visible=false;scene.add(M);return M})();
