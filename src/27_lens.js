// ===== What the instruments of the lab show: thin slices of rock, grains, star fields and the radio ring =====
// Rock slices are drawn as a real microscope shows them. A slice 0.03 mm thin lies between two crossed polarizers, and every crystal takes the
// color that its own bending of light gives it (interference colors, worked out below from the wavelengths). Glass and holes stay black.
// The grain photos in data/data_lab.js are renderings of real shapes (tools/art/grains.py). Star fields are drawn, not photographs.
const Lens=(()=>{
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};

 // ----- color of a crystal from its path difference in nm -----
 const LINE=(()=>{const L=[];let X=0,Y=0,Z=0;const g=(l,m,s)=>Math.exp(-.5*((l-m)/s)**2),q=(l,m,s)=>Math.exp(-.5*(Math.log(l/m)/s)**2);
  for(let l=400;l<=700;l+=15){const e=[l,1.065*g(l,595.8,33.3)+.366*g(l,446.8,19.4),1.014*q(l,556.3,.075),1.839*q(l,449.8,.051)];X+=e[1];Y+=e[2];Z+=e[3];L.push(e)}
  return L.map(([l,x,y,z])=>[l,x/X*.9505,y/Y,z/Z*1.089])})();
 const memo={};
 const color=nm=>{const k=Math.round(nm/5);if(memo[k])return memo[k];let X=0,Y=0,Z=0;for(const[l,x,y,z]of LINE){const s=Math.sin(Math.PI*k*5/l)**2;X+=s*x;Y+=s*y;Z+=s*z}
  return memo[k]=[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z].map(v=>clamp(v))};
 const css=(nm,b)=>{const c=color(nm),l=.3*c[0]+.59*c[1]+.11*c[2];return`rgb(${c.map((v,i)=>Math.round(255*Math.pow(clamp((v*.8+l*.2)*b*[1,.97,.88][i]),.4545))).join()})`};

 const noiseT=(()=>{let c;return()=>{if(c)return c;c=canvas(160,160);const x=c.getContext('2d'),d=x.createImageData(160,160),r=rng(5);for(let i=0;i<d.data.length;i+=4){const v=70+r()*116;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);return c}})();
 const grain=(x,w,h,a,s=1)=>{x.save();x.globalCompositeOperation='overlay';x.globalAlpha=a;x.imageSmoothingEnabled=true;const n=noiseT(),k=160*s;for(let i=0;i<w;i+=k)for(let j=0;j<h;j+=k)x.drawImage(n,i,j,k,k);x.restore()};

 // cells that fill the plane, each around one seed: how crystals look that grew until they touched
 function cells(n,r,S=200){const P=[];for(let i=0;i<n;i++)P.push([r()*(S+40)-20,r()*(S+40)-20]);const out=[];
  for(let i=0;i<n;i++){let g=[[-30,-30],[S+30,-30],[S+30,S+30],[-30,S+30]];const[a,b]=P[i];
   for(let j=0;j<n&&g.length;j++){if(j===i)continue;const dx=P[j][0]-a,dy=P[j][1]-b,m=(P[j][0]**2+P[j][1]**2-a*a-b*b)/2,q=[];
    for(let k=0;k<g.length;k++){const u=g[k],v=g[(k+1)%g.length],su=u[0]*dx+u[1]*dy-m,sv=v[0]*dx+v[1]*dy-m;if(su<=0)q.push(u);if(su*sv<0){const t=su/(su-sv);q.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t])}}g=q}
   if(g.length>2)out.push({c:P[i],g})}return out}
 const path=(x,g,r)=>{x.beginPath();for(let k=0;k<g.length;k++){const u=g[k],v=g[(k+1)%g.length];x.lineTo(u[0],u[1]);if(r)x.quadraticCurveTo((u[0]+v[0])/2+(r()-.5)*2.4,(u[1]+v[1])/2+(r()-.5)*2.4,v[0],v[1])}x.closePath()};

 // how strongly each mineral splits light, as the difference between its two light speeds
 const BI={pyx:.024,ol:.038,opx:.012,plag:.0095};
 const S2=a=>Math.sin(2*a)**2;
 // o: seed, big crystals [count, {mineral:share}], laths [count, length, width], ore [count, length, width], holes [count, size]. turn: how far the stage is turned
 function rock(o,turn=0){const c=canvas(600,600),x=c.getContext('2d'),r=rng(o.seed);x.scale(3,3);x.fillStyle='#050505';x.fillRect(0,0,200,200);x.lineJoin='round';
  for(const e of cells(o.big[0],r)){let q=r(),m='pyx';for(const k in o.big[1]){if(q<o.big[1][k]){m=k;break}q-=o.big[1][k]}
   const f=Math.pow(r(),.55),nm=30000*BI[m]*f,a=r()*Math.PI,b=.05+.95*S2(a+turn),[X,Y]=e.c,R=60/Math.sqrt(o.big[0]/14),s=r();
   path(x,e.g,r);if(m==='glass'){x.fillStyle='#0a0807';x.fill();continue}
   const g=x.createRadialGradient(X,Y,1,X,Y,R);g.addColorStop(0,css(nm,b));g.addColorStop(.55,css(nm*(.97+s*.05),b*.96));g.addColorStop(1,css(nm*(m==='pyx'?.78+s*.4:.95),b*.86));x.fillStyle=g;x.fill();
   x.save();x.clip();x.lineWidth=.35;
   if(m==='pyx'||m==='opx'){for(const[n,w]of[[a,.32],[a+1.52,.16]]){x.strokeStyle=`rgba(0,0,0,${w})`;const st=R/(5+s*5);x.beginPath();for(let k=-9;k<10;k++){const u=k*st+(r()-.5)*st*.8,l=R*(.4+r()*.8),z=(r()-.5)*R;x.moveTo(X-Math.sin(n)*u+Math.cos(n)*(z-l),Y+Math.cos(n)*u+Math.sin(n)*(z-l));x.lineTo(X-Math.sin(n)*u+Math.cos(n)*(z+l),Y+Math.cos(n)*u+Math.sin(n)*(z+l))}x.stroke()}}
   else if(m==='ol'){x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=.5;for(let k=0;k<5;k++){let u=X+(r()-.5)*R*1.6,v=Y+(r()-.5)*R*1.6,n=r()*6.3;x.beginPath();x.moveTo(u,v);for(let j=0;j<7;j++){n+=(r()-.5)*1.3;u+=Math.cos(n)*R*.2;v+=Math.sin(n)*R*.2;x.lineTo(u,v)}x.stroke()}}
   x.restore();x.strokeStyle='rgba(0,0,0,.7)';x.lineWidth=.55;path(x,e.g);x.stroke()}
  const bar=(X,Y,n,L,w,f)=>{x.save();x.translate(X,Y);x.rotate(n);f(L,w);x.restore()};
  const N=o.lath[0],M=o.ore[0];for(let i=0;i<N+M;i++){const X=r()*220-10,Y=r()*220-10,n=r()*Math.PI,ore=(i*M%(N+M))<M,[,l0,w0]=ore?o.ore:o.lath,l=l0*(.45+r()*.9),w=w0*(.5+r()*.9);
   if(ore){bar(X,Y,n,l,w,(L,w)=>{x.fillStyle='#040404';x.beginPath();x.moveTo(-L/2,-w/2);for(let k=1;k<6;k++)x.lineTo(-L/2+L*k/6,-w/2+(r()-.5)*w*.6);x.lineTo(L/2,-w*.3);x.lineTo(L/2-w*.3,w/2);for(let k=5;k>0;k--)x.lineTo(-L/2+L*k/6,w/2+(r()-.5)*w*.6);x.closePath();x.fill()});continue}
   const a=r()*Math.PI,nm=30000*BI.plag*(.55+.45*r()),k=2+Math.floor(r()*5),d=.2+r()*.35;
   bar(X,Y,n,l,w,(L,w)=>{const j=()=>(r()-.5)*w*.5;x.beginPath();x.moveTo(-L/2+j(),-w/2);x.lineTo(L/2+j(),-w/2);x.lineTo(L/2+w*.25+j(),0);x.lineTo(L/2+j(),w/2);x.lineTo(-L/2+j(),w/2);x.lineTo(-L/2-w*.2,0);x.closePath();x.save();x.clip();
    let y=-w/2;for(let q=0;q<k;q++){const h=w/k*(.6+r()*.8);x.fillStyle=css(nm,.03+.97*S2(a+turn+(q%2?d:-d)));x.fillRect(-L,y,L*2,q===k-1?w:h+.1);y+=h}x.restore();x.strokeStyle='rgba(0,0,0,.75)';x.lineWidth=.4;x.stroke()})}
  if(o.holes)for(let i=0;i<o.holes[0];i++){const X=20+r()*160,Y=20+r()*160,R=o.holes[1]*(.45+r()*.8);x.fillStyle='#030303';x.beginPath();x.ellipse(X,Y,R,R*(.86+r()*.14),r()*3,0,TAU);x.fill();x.strokeStyle='rgba(120,96,70,.55)';x.lineWidth=.7;x.stroke()}
  x.setTransform(1,0,0,1,0,0);grain(x,600,600,.3,1.2);return c}

 // the skin of a lava flow, from the glassy outside to slowly cooled crystals inside. Two skins lie on top of each other
 function skin(o,turn=0){const c=rock({seed:o.seed,big:[260/o.z**2,{pyx:.55,glass:.3,plag:.15}],lath:[420/o.z**2,9*o.z,1.5*o.z],ore:[160/o.z**2,3*o.z,1*o.z]},turn),x=c.getContext('2d'),r=rng(o.seed+1);x.scale(3,3);
  const skinAt=(y0,h)=>{const wob=u=>Math.sin(u*.03+y0)*5+Math.sin(u*.11)*1.5;const g=x.createLinearGradient(0,y0-4,0,y0+h);g.addColorStop(0,'#050302');g.addColorStop(.3,'#140b06');g.addColorStop(.75,'#1a100acc');g.addColorStop(1,'#1a100a00');x.fillStyle=g;x.beginPath();x.moveTo(-5,y0+wob(-5));for(let u=0;u<=205;u+=5)x.lineTo(u,y0+wob(u));x.lineTo(205,y0+h);x.lineTo(-5,y0+h);x.fill();
   // fans of thin crystals that grew inward from the cold side
   for(let i=0;i<56/o.z;i++){const X=r()*200,Y=y0+h*(.2+r()*.55),R=h*(.16+r()*.26),a0=1.57+(r()-.5)*.7,nm=120+r()*330;for(let k=0;k<26;k++){const n=a0+(k/25-.5)*2.1;x.strokeStyle=css(nm+(r()-.5)*60,.1+.9*S2(n+turn));x.globalAlpha=.75;x.lineWidth=.42*o.z;x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.cos(n)*R*(.7+r()*.4),Y+Math.sin(n)*R*(.7+r()*.4));x.stroke()}}x.globalAlpha=1;
   for(let i=0;i<16/o.z;i++){const X=r()*200,Y=y0+h*(.1+r()*.7),R=(1+r()*3)*o.z;x.fillStyle='#020202';x.beginPath();x.arc(X,Y,R,0,TAU);x.fill();x.strokeStyle='#6b4a3088';x.lineWidth=.5;x.stroke()}
   x.strokeStyle='#00000099';x.lineWidth=1.2;x.beginPath();for(let u=-5;u<=205;u+=5)x.lineTo(u,y0+wob(u));x.stroke()};
  for(const[y,h]of o.at)skinAt(y,h);x.setTransform(1,0,0,1,0,0);grain(x,600,600,.2,1.2);return c}

 // young glassy lava in plain light: brown glass, a few clear crystals, gas bubbles
 function glass(o){const c=canvas(600,600),x=c.getContext('2d'),r=rng(o.seed),z=o.z;x.scale(3,3);const g=x.createLinearGradient(0,0,200,200);g.addColorStop(0,'#9a5f2a');g.addColorStop(.5,'#7c451b');g.addColorStop(1,'#8d5524');x.fillStyle=g;x.fillRect(0,0,200,200);
  for(let i=0;i<46;i++){x.strokeStyle=r()>.5?'#5a2c0e30':'#d99a5028';x.lineWidth=1+r()*5;const y=r()*260-30;x.beginPath();for(let u=-5;u<206;u+=8)x.lineTo(u,y+u*.18+Math.sin(u*.025+i*.4)*7+Math.sin(u*.06+i)*2);x.stroke()}
  for(let i=0;i<300/z;i++){const X=r()*200,Y=r()*200,n=.18+(r()-.5)*.8,l=(2+r()*4)*z;x.strokeStyle=r()>.35?'#f0d9b0aa':'#1a0a04cc';x.lineWidth=(.3+r()*.4)*z;x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.cos(n)*l,Y+Math.sin(n)*l);x.stroke()}
  for(let i=0;i<9/z+2;i++){const X=15+r()*170,Y=15+r()*170,R=(4+r()*6)*z,n=r()*3;x.save();x.translate(X,Y);x.rotate(n);x.beginPath();x.moveTo(-R,0);x.lineTo(-R*.35,-R*.6);x.lineTo(R*.5,-R*.55);x.lineTo(R,0);x.lineTo(R*.4,R*.6);x.lineTo(-R*.4,R*.55);x.closePath();const q=x.createLinearGradient(-R,-R,R,R);q.addColorStop(0,'#dfe3c0');q.addColorStop(1,'#b9bf92');x.fillStyle=q;x.fill();x.strokeStyle='#2a1406';x.lineWidth=.8;x.stroke();x.lineWidth=.35;for(let k=0;k<4;k++){x.beginPath();x.moveTo((r()-.5)*R,-R*.5);x.quadraticCurveTo((r()-.5)*R,0,(r()-.5)*R*1.4,R*.5);x.stroke()}x.fillStyle='#7c451b';if(r()>.4){x.beginPath();x.arc((r()-.5)*R*.6,0,R*.17,0,TAU);x.fill()}x.restore()}
  for(let i=0;i<13/z+3;i++){const X=r()*200,Y=r()*200,R=(3+r()*r()*13)*z,q=x.createRadialGradient(X-R*.15,Y-R*.15,R*.2,X,Y,R);q.addColorStop(0,'#fff6e2');q.addColorStop(.72,'#f3dfba');q.addColorStop(.86,'#7a4a20');q.addColorStop(.95,'#160a04');q.addColorStop(1,'#2a1408');x.fillStyle=q;x.beginPath();x.ellipse(X,Y,R*1.12,R*.92,.2,0,TAU);x.fill()}
  x.setTransform(1,0,0,1,0,0);grain(x,600,600,.22,1.2);return c}

 // a slice of ice between crossed polarizers. The top is full of damage and brown salts
 function ice(o,turn=0){const c=canvas(600,600),x=c.getContext('2d'),r=rng(o.seed),z=o.z;x.scale(3,3);
  for(const e of cells(Math.round(74/z**1.6),r)){const nm=180+r()*620,a=r()*Math.PI,b=.12+.88*S2(a+turn);path(x,e.g,r);const g=x.createLinearGradient(e.c[0]-16*z,e.c[1]-16*z,e.c[0]+16*z,e.c[1]+16*z);g.addColorStop(0,css(nm,b));g.addColorStop(1,css(nm*1.05,b*.93));x.fillStyle=g;x.fill();x.strokeStyle='#0009';x.lineWidth=.5;x.stroke()}
  const top=o.top;if(top){const g=x.createLinearGradient(0,0,0,top);g.addColorStop(0,'#3a2214f2');g.addColorStop(.5,'#5a3a26b0');g.addColorStop(1,'#5a3a2600');x.fillStyle=g;x.fillRect(0,0,200,top)}
  for(let i=0;i<o.dots;i++){const X=r()*200,Y=top?-Math.log(1-r()*.97)*top*.34:r()*200,R=(.25+r()*r()*1.1)*z;x.fillStyle='#0c0a0add';x.beginPath();x.arc(X,Y,R,0,TAU);x.fill();x.fillStyle='#fffc';x.beginPath();x.arc(X-R*.25,Y-R*.25,R*.32,0,TAU);x.fill()}
  x.setTransform(1,0,0,1,0,0);grain(x,600,600,.16,1.2);return c}

 // one grain in an electron microscope: every short line is the path of one fast particle, most of them near the edge
 function tracks(){const c=canvas(600,600),x=c.getContext('2d'),r=rng(12);x.scale(3,3);x.fillStyle='#d9d9d9';x.fillRect(0,0,200,200);const G=[[-6,92],[22,58],[60,44],[108,22],[150,36],[206,30],[230,120],[206,230],[-20,230]];path(x,G,rng(3));const g=x.createRadialGradient(100,110,10,100,110,120);g.addColorStop(0,'#8f8f8f');g.addColorStop(.75,'#7d7d7d');g.addColorStop(1,'#6a6a6a');x.fillStyle=g;x.fill();x.save();x.clip();
  for(let i=0;i<30;i++){x.strokeStyle=r()>.5?'#0000000e':'#ffffff10';x.lineWidth=4+r()*14;x.beginPath();x.moveTo(-10,r()*260-20);x.bezierCurveTo(60,r()*240,130,r()*240,210,r()*260-20);x.stroke()}
  const edge=(X,Y)=>{let m=99;for(let i=0;i<G.length;i++){const[a,b]=G[i],[p,q]=G[(i+1)%G.length],t=clamp(((X-a)*(p-a)+(Y-b)*(q-b))/((p-a)**2+(q-b)**2));m=Math.min(m,Math.hypot(X-a-(p-a)*t,Y-b-(q-b)*t))}return m};
  for(let i=0;i<1500;i++){const X=r()*200,Y=r()*200;if(r()>Math.exp(-edge(X,Y)/26)+.05)continue;const n=[.6,2.2,1.25][Math.floor(r()*3)]+(r()-.5)*.12,l=2.5+r()*5;x.strokeStyle=`rgba(${r()>.3?'20,20,20':'235,235,235'},${.45+r()*.4})`;x.lineWidth=.5+r()*.35;x.beginPath();x.moveTo(X-Math.cos(n)*l,Y-Math.sin(n)*l);x.lineTo(X+Math.cos(n)*l,Y+Math.sin(n)*l);x.stroke()}
  x.restore();path(x,G,rng(3));x.strokeStyle='#4a4a4a';x.lineWidth=4;x.stroke();x.strokeStyle='#f2f2f2';x.lineWidth=.8;x.stroke();x.setTransform(1,0,0,1,0,0);grain(x,600,600,.4,1);return c}

 // ----- grain photos -----
 const pics={};
 const photo=(k,tint)=>{const id=k+(tint||'');if(pics[id])return pics[id];const c=pics[id]=canvas(600,600),i=new Image();i.onload=()=>{const x=c.getContext('2d'),h=600*200/196;x.drawImage(i,(600-h*1.6)/2,(600-h)/2,h*1.6,h);if(tint){x.globalCompositeOperation='multiply';x.fillStyle=tint;x.fillRect(0,0,600,600)}};if(typeof LABPIC!=='undefined'&&LABPIC[k])i.src=LABPIC[k];return c};

 // what each sample shows, first wide and then closer: [width of the round view in mm, what draws it, can the stage turn]
 const BAS={seed:3,big:[34,{pyx:.72,ol:.2,plag:.08}],lath:[170,30,5],ore:[70,18,2.6],holes:[7,11]};
 const V={
  'moon.soil':[[2,()=>photo('soil')],[.46,()=>photo('soilc')]],
  'moon.basalt':[[6,t=>rock(BAS,t),1],[2,t=>rock({seed:8,big:[9,{pyx:.7,ol:.3}],lath:[24,78,13],ore:[13,44,6],holes:[2,24]},t),1]],
  'moon.tube':[[8,t=>skin({seed:4,z:1,at:[[24,62],[124,62]]},t),1],[2.5,t=>skin({seed:6,z:2.2,at:[[40,118]]},t),1]],
  'mars.berry':[[20,()=>photo('berry')],[6,()=>photo('berryc')]],
  'europa.burn':[[60,t=>ice({seed:7,z:1,top:88,dots:1500},t),1],[20,t=>ice({seed:9,z:2,top:120,dots:900},t),1]],
  'venus.slab':[[4,t=>rock({seed:31,big:[230,{pyx:.62,glass:.24,ol:.08,plag:.06}],lath:[620,13,1.9],ore:[330,3.4,1.8]},t),1],[1.2,t=>rock({seed:32,big:[36,{pyx:.66,glass:.2,ol:.14}],lath:[90,44,6],ore:[60,9,5]},t),1]],
  'venus.lava':[[4,()=>glass({seed:41,z:1})],[1.2,()=>glass({seed:43,z:2.2})]],
  'prox.rock':[[6,t=>rock({seed:51,big:[60,{pyx:.8,ol:.1,plag:.1}],lath:[200,22,3.6],ore:[210,10,4.6]},t),1],[2,t=>rock({seed:52,big:[13,{pyx:.85,ol:.15}],lath:[30,58,9],ore:[34,26,12]},t),1]],
  'prox.burnt':[[2,()=>photo('soil','#e8b795')],[.002,()=>tracks()]],
  'trap.dense':[[8,t=>rock({seed:61,big:[70,{ol:.52,opx:.3,pyx:.18}],lath:[0,1,1],ore:[34,8,5]},t),1],[2.5,t=>rock({seed:62,big:[12,{ol:.55,opx:.27,pyx:.18}],lath:[0,1,1],ore:[7,20,13]},t),1]],
  'lhs.black':[[6,t=>rock({seed:71,big:[46,{ol:.42,pyx:.5,glass:.08}],lath:[80,20,2.8],ore:[90,9,3.4]},t),1],[2,t=>rock({seed:72,big:[11,{ol:.5,pyx:.5}],lath:[16,54,8],ore:[18,24,9]},t),1]],
  'lhs.dust':[[2,()=>photo('dust')],[.46,()=>photo('soilc','#8a7d78')]]};

 // One look through the microscope. draw(x, blur, turn) paints the round view on the 320 x 200 picture
 function micro(key,i){const e=(V[key]||V['moon.basalt'])[i],F=[],T=e[2]?6:1,small=canvas(9,9);const at=k=>F[k]||(F[k]=e[1](k*Math.PI/12));at(0);
  return{mm:e[0],turns:T>1,more(){for(let k=1;k<T;k++)if(!F[k]){at(k);return 0}return 1},
   draw(x,blur,turn=0){x.save();x.beginPath();x.arc(160,100,98,0,TAU);x.clip();x.fillStyle='#000';x.fillRect(0,0,320,200);x.translate(160,100);const full=F.filter(Boolean).length===T&&turn>0;if(full)x.rotate(turn);x.imageSmoothingQuality='high';
    const put=(c,a)=>{x.globalAlpha=a;if(blur<.012){x.drawImage(c,-98,-98,196,196);return}const w=Math.max(8,Math.round(150/(1+blur*60)));small.width=small.height=w;const q=small.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,0,0,w,w);x.drawImage(small,-98,-98,196,196)};
    if(full){const u=(turn/(Math.PI/12))%6,k=Math.floor(u);put(F[k],1);put(F[(k+1)%6],u-k)}else put(F[0],1);x.restore();
    // the eyepiece: a soft dark edge and a faint color fringe, as in a real microscope
    x.globalAlpha=1;const g=x.createRadialGradient(160,100,62,160,100,99);g.addColorStop(0,'#0000');g.addColorStop(.75,'#00000030');g.addColorStop(.97,'#000000b0');g.addColorStop(1,'#000');x.fillStyle=g;x.beginPath();x.arc(160,100,98.6,0,TAU);x.fill();x.strokeStyle='#24303a';x.lineWidth=1.4;x.beginPath();x.arc(160,100,98.8,0,TAU);x.stroke()}}}
 // a white bar of a round length, like the ones on real microscope pictures
 function ruler(x,mm){const per=mm/196,L=[20,10,5,2,1,.5,.2,.1,.05,.02,.01,.005,.002,.001,.0005,.0002].find(l=>l/per<=66),w=L/per;x.fillStyle='#fff';x.fillRect(308-w,183,w,2.6);x.fillRect(308-w,180,1.4,8.6);x.fillRect(306.6,180,1.4,8.6);Pic.H.tx(`${L} mm`,308-w/2,171,12)}

 // ----- star fields: light is added up like on a sensor, then developed -----
 const lat=(i,j,s)=>hash2(i,j,s),val=(u,v,s)=>{const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,f=a*a*(3-2*a),g=b*b*(3-2*b);return lerp(lerp(lat(i,j,s),lat(i+1,j,s),f),lerp(lat(i,j+1,s),lat(i+1,j+1,s),f),g)},fbm=(u,v,s,n=4)=>{let a=0,w=.5;for(let k=0;k<n;k++){a+=w*val(u,v,s+k);u=u*2.03+7;v=v*2.03+3;w*=.5}return a/.94};
 function plate(diffuse,stars,o={}){const w=640,h=400,A=new Float32Array(w*h*3),D=new Float32Array(162*102*3),q=[0,0,0];
  for(let j=0;j<102;j++)for(let i=0;i<162;i++){q[0]=q[1]=q[2]=0;diffuse(i*2,j*2,q);D.set(q,(j*162+i)*3)}
  for(let j=0;j<h;j++){const v=j/4,b=Math.floor(v),t=v-b;for(let i=0;i<w;i++){const u=i/4,a=Math.floor(u),s=u-a,p=(b*162+a)*3,k=(j*w+i)*3;for(let c=0;c<3;c++)A[k+c]=(D[p+c]*(1-s)+D[p+3+c]*s)*(1-t)+(D[p+486+c]*(1-s)+D[p+489+c]*s)*t}}
  const r=rng(o.seed||1),star=(X,Y,f,[a,b,c],sp=0)=>{X*=2;Y*=2;const R=Math.min(70,Math.ceil(3+Math.sqrt(f)*5));for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const m=Math.round(X)+i,n=Math.round(Y)+j;if(m<0||n<0||m>=w||n>=h)continue;const e=m-X,g=n-Y,d=e*e+g*g;let I=Math.exp(-d/1.7)+.012/(1+d*.12)**1.4;if(sp){const u=(e+g*.12),v=(g-e*.12);I+=sp*.05*(Math.exp(-(v*v)*1.4)/(1+u*u*.012)+Math.exp(-(u*u)*1.4)/(1+v*v*.012))*(1-Math.sqrt(d)/(R*1.42))}I*=f;const k=(n*w+m)*3;A[k]+=I*a;A[k+1]+=I*b;A[k+2]+=I*c}};
  stars(star,r);const c=canvas(w,h),x=c.getContext('2d'),d=x.createImageData(w,h),K=o.k||7,M=Math.asinh(K*(o.max||1));
  for(let i=0;i<w*h;i++){const a=Math.max(0,A[i*3]),b=Math.max(0,A[i*3+1]),e=Math.max(0,A[i*3+2]),L=Math.max(1e-6,(a+b+e)/3),s=Math.asinh(K*L)/M/L,n=(r()-.5)*.03,wh=clamp((L-1.4)*.5);d.data[i*4]=255*clamp(lerp(a*s,1,wh)+n+.012);d.data[i*4+1]=255*clamp(lerp(b*s,1,wh)+n+.013);d.data[i*4+2]=255*clamp(lerp(e*s,1,wh)+n+.02);d.data[i*4+3]=255}x.putImageData(d,0,0);return c}
 const BLUE=[.72,.86,1.25],WARM=[1.2,.98,.7],RED=[1.3,.8,.5],WHITE=[1,1,1];
 const back=(star,r,n)=>{for(let i=0;i<n;i++)star(r()*320,r()*200,.08+r()**9*1.6,r()>.5?WARM:r()>.5?WHITE:BLUE)};
 const SKY={
  // the middle of Andromeda: a smooth crowd of old stars. Close up Hubble sees two bright spots, and a tiny blue disk of stars in one of them, where the black hole is
  core:z=>plate((u,v,q)=>{const a=(u-160)*.88+(v-100)*.47,b=-(u-160)*.47+(v-100)*.88,s=z?3.4:1,R=Math.hypot(a,b*1.25)/s,I=1.5/(1+R*.1)**1.4*(1+(fbm(u*.5,v*.5,3,2)-.5)*(z?.12:.2))*(1-.5*smooth(.55,.74,fbm(u*.03+4,v*.045,9))*clamp(R/26-.2)*(z?0:1));q[0]=I*1.12;q[1]=I*.93;q[2]=I*.68;if(z){const f=(X,Y,w,k)=>k*Math.exp(-((u-X)**2+(v-Y)**2)/w),p=f(146,92,190,.95),h=f(172,107,120,.75);q[0]+=p*1.1+h*.95;q[1]+=p*.95+h*.95;q[2]+=p*.7+h*1.05}},(star,r)=>{for(let i=0;i<(z?90:1500);i++){const n=r()*TAU,R=(z?14:4)+r()**1.4*180;star(160+Math.cos(n)*R,100+Math.sin(n)*R*.75,.03+r()**6*.35,r()>.3?WARM:RED)}back(star,r,z?8:40);if(z)for(let i=0;i<26;i++)star(172+(r()-.5)*5,107+(r()-.5)*3,.35,BLUE)},{seed:3,k:5,max:1.5}),
  // the star group R136 in the Large Magellanic Cloud, inside its glowing gas
  r136:z=>plate((u,v,q)=>{const s=z?.35:1,X=u*s,Y=v*s,n=fbm(X*.022,Y*.026,21,5),m=fbm(X*.05+9,Y*.05,31,4),d=Math.hypot(u-160,v-100)/(z?200:120),rd=1-Math.abs(2*m-1),g=smooth(.3,.95,n*.75+rd*.35)*smooth(.1,1.1,d+.1);q[0]=g*g*.55*(.4+rd);q[1]=g*g*.27+.045*rd*smooth(.1,.9,d);q[2]=g*g*.26+.075*rd*smooth(.05,.8,d);const h=.12/(1+(d*(z?4:7))**2);q[0]+=h*.8;q[1]+=h;q[2]+=h*1.35},(star,r)=>{const N=z?170:950;for(let i=0;i<N;i++){const n=r()*TAU,R=(z?22:4.2)*Math.sqrt(1/Math.pow(1-r()*.985,.9)-1);star(160+Math.cos(n)*R*1.08,100+Math.sin(n)*R,.07+r()**7*(z?2.4:2),r()>.05?BLUE:RED,r()>.98?1:0)}
    if(z){star(155,97,17,BLUE,1);star(162,101,12,BLUE,1);star(169,92,8,BLUE,1);star(131,120,6,BLUE,1);star(196,82,4.5,BLUE,1);star(186,126,3.4,BLUE,1)}else for(let i=0;i<26;i++)star(160+(r()-.5)*13,100+(r()-.5)*11,1.2+r()*1.6,BLUE);back(star,r,60)},{seed:7,k:9,max:2}),
  // the Whirlpool: two arms, dust on their inner side, pink clouds where stars are born, and the yellow neighbor at the end of one arm
  arm:z=>{const cx=126,cy=128,ex=203,ey=44,T=(u,v)=>z?[ex+(u-168)*.4-6,ey+(v-92)*.4+8]:[u,v],B=(X,Y)=>[(X-ex)*2.5+183,(Y-ey)*2.5+72],arms=(a,b)=>{const dx=a-cx,dy=(b-cy)*1.12,R=Math.hypot(dx,dy)+.01,n=Math.atan2(dy,dx),f=Math.log(R/9)*2.7;let best=9;for(const o of[1.45,1.45+Math.PI]){let d=n-f*-1-o;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<Math.abs(best))best=d}return[R,best]};
   const spot=(R,k,j)=>{const n=1.45+(k?Math.PI:0)-Math.log(R/9)*2.7+j;return[cx+Math.cos(n)*R,cy+Math.sin(n)*R/1.12]};
   return plate((u,v,q)=>{const[a,b]=T(u,v),[R,d]=arms(a,b),n=fbm(a*.16,b*.16,5,z?5:4),k=clamp(1.25-R/125)*smooth(8,20,R),arm=Math.exp(-(((d+.05)/(.42+.25*n))**2))+.16,lane=Math.exp(-(((d-.3)/.13)**2))*k*(.5+n),base=.42*Math.exp(-R/36)+.02*Math.exp(-R/150),bul=1.6*Math.exp(-R/6.5);const f=arm*k*(.1+.95*n*n);let r=base*1.05+f*.62+bul*1.15,g=base*.95+f*.78+bul*.98,e=base*.8+f*1.12+bul*.72;const D=Math.hypot(a-ex,(b-ey)*1.1),N=1.25*Math.exp(-D/6)+.16*Math.exp(-D/17);r+=N*1.15;g+=N*.95;e+=N*.66;const w=lane*.95+Math.exp(-((((a-ex)+6+(b-ey)*.25)/4.2)**2))*smooth(30,12,Math.abs(b-ey))*(.4+n)*.8;q[0]=r*(1-.55*clamp(w));q[1]=g*(1-.72*clamp(w));q[2]=e*(1-.84*clamp(w))},(star,r)=>{const s=z?2.5:1;for(let i=0;i<(z?1500:900);i++){const R=14+r()*92,[X,Y]=spot(R,i%2,(r()+r()+r()-1.5)*.62-.04),[a,b]=z?B(X,Y):[X,Y];if(z&&(a<-9||a>329||b<-9||b>209))continue;const h=r();h>.9?star(a,b,(.5+r())*(z?1.5:.8),[1.35,.5,.68]):star(a,b,(.05+r()**5*.8)*(z?1.4:1),BLUE)}back(star,r,z?26:46);star(286,160,3,WARM,1);if(!z)star(38,40,2.4,WHITE,1)},{seed:11,k:9,max:1.5})},
  // the middle of Messier 87 with its jet. The bright knots stand at their measured places along it. The small dots are star clusters
  jet:z=>{const X0=z?44:112,Y0=z?150:122,L=z?262:104,n=-.36,c=Math.cos(n),s=Math.sin(n),KN=[[.045,.5,1],[.14,.55,1.1],[.3,.42,1.2],[.41,.5,1.4],[.53,.35,1.4],[.61,1.5,1.6],[.7,.95,2.1],[.86,.75,2.2],[.95,.25,2.4]],w=z?2.5:1;
   return plate((u,v,q)=>{const a=u-X0,b=v-Y0,R=Math.hypot(a,b*1.06)/w,I=1.5/(1+(R/2.6)**1.35)+.1*Math.exp(-R/80);q[0]=I*1.15;q[1]=I*.96;q[2]=I*.7;const p=(a*c+b*s)/L,e=(-a*s+b*c)-Math.sin(p*17)*w*.7*p;if(p>0&&p<1.04){const wd=(.8+p*2.1)*w;let J=.12*Math.exp(-((e/wd)**2))*smooth(1.04,.9,p);for(const[k,f,h]of KN)J+=.62*f*Math.exp(-((((p-k)*L)/(1.5*h*w))**2))*Math.exp(-((e/(h*w*.95))**2));q[0]+=J*.75;q[1]+=J*.92;q[2]+=J*1.35}},(star,r)=>{for(let i=0;i<(z?60:210);i++){const m=r()*TAU,R=(8+r()**1.5*190)*(z?1.5:1);star(X0+Math.cos(m)*R,Y0+Math.sin(m)*R,.09+r()**5*.4,WARM)}star(X0,Y0,z?3:2.2,[1,1,1.1]);back(star,r,18)},{seed:13,k:8,max:1.6})}};
 const smallS=canvas(9,9);
 function field(m,i){let c;return{get c(){return c||(c=SKY[m](i))},more(){return this.c},draw(x,b){const c=this.c;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';if(b<.012){x.drawImage(c,0,0,320,200);return}
   // out of focus, every star turns into a small disk with a dark middle, because a mirror telescope has a second mirror in front
   const w=Math.max(12,Math.round(320/(1+b*46)));smallS.width=w;smallS.height=Math.round(w*.625);const q=smallS.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,0,0,w,smallS.height);x.drawImage(smallS,0,0,320,200);x.globalCompositeOperation='lighter';x.globalAlpha=.12;for(let k=0;k<9;k++){const n=k*TAU/9;x.drawImage(c,Math.cos(n)*b*46,Math.sin(n)*b*46,320,200)}x.globalAlpha=1;x.globalCompositeOperation='source-over'}}}

 // ----- the ring of M87 as a radio telescope the size of Earth sees it -----
 // Each pair of dishes adds one pattern of stripes. When all are in step, the stripes add up to the ring. k is how well they are in step, 0 to 1
 const ringC=canvas(112,70),HOT=[[0,'#000000'],[.2,'#2a0500'],[.42,'#8a2400'],[.62,'#e0660a'],[.82,'#ffb84a'],[1,'#fff6d8']].map(([a,c])=>[a,parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]);
 const hot=v=>{let i=0;while(i<HOT.length-2&&v>HOT[i+1][0])i++;const a=HOT[i],b=HOT[i+1],t=clamp((v-a[0])/(b[0]-a[0]));return[lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)]};
 const ringI=(a,b)=>{const R=Math.hypot(a,b),n=Math.atan2(b,a),g=(m,w)=>Math.exp(-((Math.atan2(Math.sin(n-m),Math.cos(n-m))/w)**2));return Math.exp(-(((R-1)/.36)**2))*(.36+.62*g(1.95,.8)+.5*g(.75,.55)+.1*g(-2.4,.9))+.06*Math.exp(-R*R*2)};
 const UV=(()=>{const r=rng(17),L=[];for(let i=0;i<34;i++){const n=r()*Math.PI,f=.7+r()*3.1;L.push([Math.cos(n)*f,Math.sin(n)*f,r()*TAU,.5+r()*.5])}return L})();
 function ring(x,k,t,X=160,Y=94,R=43){const q=ringC.getContext('2d'),d=q.createImageData(112,70),e=(1-k)**1.3,s=R/320*112;for(let j=0;j<70;j++)for(let i=0;i<112;i++){const a=(i+.5-X/320*112)/s,b=(j+.5-Y/200*70)/s;let v=ringI(a,b)*(1-.55*e);if(e>.02){let w=0;for(const[u,p,o,m]of UV)w+=m*Math.cos((a*u+b*p)*1.9+o+t*.5*e*Math.sin(o*3));v=v*(1-e*.8)+e*(.3+w*.055)}const c=hot(clamp(v)),n=(j*112+i)*4;d.data[n]=c[0];d.data[n+1]=c[1];d.data[n+2]=c[2];d.data[n+3]=255}q.putImageData(d,0,0);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(ringC,0,0,320,200)}

 // ----- the sample itself, as it lies on the table -----
 function chip(cv,k,seed){const x=cv.getContext('2d'),W=cv.width,d=x.createImageData(W,W),c=new THREE.Color(k.c),s=seed*13,soft=k.hard<.3?1:0,Hh=new Float32Array(W*W),col=[c.r,c.g,c.b];
  const ht=(i,j)=>{const u=(i/W-.5)*2.3,v=(j/W-.5)*2.3,n=Math.atan2(v,u),e=.86+(val(Math.cos(n)*1.6+5,Math.sin(n)*1.6+5,s)-.5)*(soft?.2:.55),R=Math.hypot(u,v*1.12)/e;if(R>1)return 0;const f=soft?.5+fbm(i*.05,j*.05,s,3)*.4:.62+Math.abs(val(i*.024,j*.024,s)-.5)*.9;return Math.pow(1-R*R,soft?.7:.36)*f+(fbm(i*.11,j*.11,s+9,soft?5:4)-.5)*(soft?.22:.12)*Math.min(1,(1-R)*9)};
  for(let j=0;j<W;j++)for(let i=0;i<W;i++)Hh[j*W+i]=ht(i,j);
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const p=j*W+i,h=Hh[p],o=p*4;let r=.03,g=.035,b=.04;if(h>0){const gx=((Hh[p+1]||0)-(Hh[p-1]||0))*W*.2,gy=((Hh[p+W]||0)-(Hh[p-W]||0))*W*.2,l=1/Math.hypot(gx,gy,1),L=clamp((.62*gx+.62*gy+.55)*l)*1.5+.14,m=.62+.8*fbm(i*.3,j*.3,s+20,2)*fbm(i*.06,j*.06,s+30,2)*2;const sp=!soft&&hash2(i>>1,j>>1,s)>.985?.35:0;r=col[0]*L*m+sp*L;g=col[1]*L*m+sp*L;b=col[2]*L*m+sp*L}else{const q=Hh[Math.max(0,j-7)*W+Math.max(0,i-7)]>0?.35:1;r*=q;g*=q;b*=q}
   d.data[o]=255*Math.pow(clamp(r),.4545);d.data[o+1]=255*Math.pow(clamp(g),.4545);d.data[o+2]=255*Math.pow(clamp(b),.4545);d.data[o+3]=255}x.putImageData(d,0,0)}
 // liquids and gases come in a closed steel and glass bottle
 function bottle(cv,k,fill){const x=cv.getContext('2d'),W=cv.width,u=W/100;x.save();x.scale(u,u);const b=x.createLinearGradient(0,0,0,100);b.addColorStop(0,'#2a323a');b.addColorStop(1,'#10151a');x.fillStyle=b;x.fillRect(0,0,100,100);x.fillStyle='#0006';x.beginPath();x.ellipse(52,88,26,5,0,0,TAU);x.fill();
  const r=(X,Y,w,h,q)=>{x.beginPath();x.moveTo(X+q,Y);x.arcTo(X+w,Y,X+w,Y+h,q);x.arcTo(X+w,Y+h,X,Y+h,q);x.arcTo(X,Y+h,X,Y,q);x.arcTo(X,Y,X+w,Y,q);x.closePath()};r(31,24,38,63,6);x.fillStyle='#8fa3ad30';x.fill();x.save();x.clip();x.fillStyle=k.c+(fill?'e0':'50');x.fillRect(31,fill?44:24,38,70);if(fill){x.fillStyle='#ffffff50';x.beginPath();x.ellipse(50,44,19,2.6,0,0,TAU);x.fill()}x.restore();
  let g=x.createLinearGradient(31,0,69,0);g.addColorStop(0,'#ffffff60');g.addColorStop(.12,'#ffffff10');g.addColorStop(.2,'#ffffff90');g.addColorStop(.26,'#ffffff08');g.addColorStop(.85,'#0000');g.addColorStop(1,'#ffffff50');r(31,24,38,63,6);x.fillStyle=g;x.fill();x.strokeStyle='#dfe9ee90';x.lineWidth=.8;x.stroke();
  g=x.createLinearGradient(35,0,65,0);g.addColorStop(0,'#5a646b');g.addColorStop(.3,'#e6ebee');g.addColorStop(.55,'#9aa5ac');g.addColorStop(1,'#444d54');x.fillStyle=g;r(35,12,30,14,2);x.fill();r(44,5,12,8,1.5);x.fill();x.restore()}
 return{micro,rock,field,ruler,ring,ringI,hot,chip,bottle,photo,grain,canvas,fbm,val,css,V,SKY}})();
