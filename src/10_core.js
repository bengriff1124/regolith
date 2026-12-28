// ===== Helpers, saved data, sound =====
const $=id=>document.getElementById(id),clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},TAU=Math.PI*2,DEG=Math.PI/180;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rng=seed=>{let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const hash2=(x,y,s=0)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const pick=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
const shuffle=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const num=n=>Math.round(n).toLocaleString('en-US'),money=n=>(n<0?'-$':'$')+num(Math.abs(n))+'k';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// Everything saved lives under one key. Read with defaults, so that old saves keep working.
const KEY='regolith.v1';
const CAREER0=()=>({cash:40,sci:0,earned:0,n:0,gear:{},rig:{},hires:{},tier:0,first:0}),SETTLE0=()=>({n:'',yr:0,pop:6,mood:60,b:{hab:1,air:1,water:1,food:1,power:1,shield:1},cul:[],know:0,trade:0,ev:null,seen:[],org:null,green:0,log:['Six people moved in.']});
// A part that is missing or has the wrong shape (an early version, a damaged or a pasted save) becomes the starting one, and the rest stays
const like=(o,z)=>{o=o&&typeof o==='object'&&!Array.isArray(o)?o:{};for(const k in z){const a=z[k],b=o[k];if(a===null)continue;if(Array.isArray(a)?!Array.isArray(b):a&&typeof a==='object'?!b||typeof b!=='object'||Array.isArray(b):typeof a==='number'?!Number.isFinite(b):typeof a!==typeof b)o[k]=a;else if(a&&typeof a==='object'&&!Array.isArray(a))like(b,a)}return o};
const mend=s=>{s=like(s,{looks:{},guide:{},found:{},ideas:{},best:{},photos:[],units:'km',seenV:''});for(const[k,v]of[['pilot',0],['easy',1],['snd',1],['q','auto']])if(s[k]===undefined||s[k]===null)s[k]=v;for(const k in s.best)if(!Number.isFinite(s.best[k]))delete s.best[k];s.photos=s.photos.filter(p=>p&&p.url);if(s.trained===undefined&&(s.career&&s.career.n||Object.keys(s.best).length))s.trained=1;
 if(s.cards&&!Array.isArray(s.cards))s.cards=[];if(s.career){const c=s.career=like(s.career,CAREER0());c.tier=clamp(c.tier|0,0,4);if(c.col){like(c,{col:{}});for(const id in c.col){const o=c.col[id]=like(like(c.col[id],{}),SETTLE0()),g=o.org;if(g&&!(Array.isArray(g.genes)&&Number.isFinite(g.p*g.o*g.f)))o.org=null}}}return s};
const SAVE=(()=>{let s={};try{s=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}return mend(s)})();
let kept=1; // 0 when this browser keeps nothing: private window, blocked or full
let disk=null;try{disk=localStorage.getItem(KEY)}catch(e){}
const save=()=>{const put=()=>{try{const s=JSON.stringify(SAVE);localStorage.setItem(KEY,s);disk=s;return 1}catch(e){return 0}};kept=put();if(!kept&&SAVE.photos.length){SAVE.photos.splice(6);kept=put()}};
// The game may be open twice, as an app and in the browser. Take over what the other one saved, so that neither writes over it
const adopt=()=>{try{const s=localStorage.getItem(KEY);if(!s||s===disk)return;const o=mend(JSON.parse(s)),c=SAVE.career;disk=s;Object.assign(SAVE,o);if(c&&o.career)SAVE.career=Object.assign(c,o.career);Learn.badge()}catch(e){}};
addEventListener('storage',e=>{if(e.key===KEY)adopt()});
const spd=v=>SAVE.units==='km'?v*3.6:v*2.237,spdU=()=>SAVE.units==='km'?'km/h':'mph';
const dist=m=>SAVE.units==='km'?(m<1000?`${Math.round(m/10)*10} m`:`${(m/1000).toFixed(m<1e4?1:0)} km`):(m<300?`${Math.round(m*3.281/10)*10} ft`:`${(m/1609.3).toFixed(m<16000?1:0)} mi`);
// speeds and heights in flight: km/s and m, or mi/s, mph and ft
const metric=()=>SAVE.units==='km',kms=v=>metric()?`${(v/1e3).toFixed(1)} km/s`:`${(v/1609.3).toFixed(1)} mi/s`,mps=v=>metric()?`${v.toFixed(1)} m/s`:`${(v*2.237).toFixed(1)} mph`,len=m=>metric()?`${num(Math.round(m))} m`:`${num(Math.round(m*3.281))} ft`,high=m=>metric()?(m<1e4?len(m):`${num(m/1e3)} km`):m<3e3?len(m):`${num(m/1609.3)} mi`;
const temp=c=>SAVE.units==='km'?`${num(c)}°C`:`${num(c*1.8+32)}°F`;

// The state of the current mission
const G={mode:'title',w:null,site:0,t:0,power:0,sci:0,pilot:SAVE.pilot,career:false,samples:[],shots:[],pois:[],stars:0};
const inp={x:0,y:0,go:0,brk:0,kx:0,ky:0};

// All sound is made in code. In a vacuum you only hear what comes through the frame, so everything outside is muffled.
const Snd=(()=>{let A,out,eng,engG,engF,osc,oscG,wind,windG,windF;
 const start=()=>{if(A){if(A.state!=='running')A.resume();return}try{A=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  out=A.createGain();out.gain.value=SAVE.snd?.7:0;out.connect(A.destination);
  const b=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=.97*l+.03*(Math.random()*2-1);d[i]=l*8}
  const noise=()=>{const s=A.createBufferSource();s.buffer=b;s.loop=true;s.start();return s},F=(t,f)=>{const x=A.createBiquadFilter();x.type=t;x.frequency.value=f;return x},g0=()=>{const g=A.createGain();g.gain.value=0;return g};
  eng=noise();engF=F('lowpass',300);engG=g0();eng.connect(engF).connect(engG).connect(out);
  osc=A.createOscillator();osc.type='sawtooth';osc.start();oscG=g0();const of=F('lowpass',420);osc.connect(of).connect(oscG).connect(out);
  wind=noise();windF=F('bandpass',500);windG=g0();wind.connect(windF).connect(windG).connect(out)};
 const to=(p,v)=>p.setTargetAtTime(v,A.currentTime,.08);
 const tone=(f,t=.12,v=.12,type='sine',at=0)=>{if(!A)return;const o=A.createOscillator(),g=A.createGain(),n=A.currentTime+at;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+t);o.connect(g).connect(out);o.start(n);o.stop(n+t+.02)};
 return{start,tone,sleep(on){if(A&&A.state!=='closed')(on?A.suspend():A.resume()).catch(()=>{})},vol(){if(A)to(out.gain,SAVE.snd?.7:0)},
  thrust(v,air){if(A){to(engG.gain,v*.8);to(engF.frequency,air?900:170)}},motor(v,sp){if(A){to(oscG.gain,v*.05);to(osc.frequency,40+sp*9)}},air(v,f=500){if(A){to(windG.gain,v);to(windF.frequency,f)}},
  quiet(){if(A)for(const g of[engG,oscG,windG])to(g.gain,0)},ok(){tone(660);tone(990,.18,.12,'sine',.09)},no(){tone(180,.2,.12,'triangle')},shut(){tone(1800,.03,.14,'square');tone(900,.04,.1,'square',.06)},beep(){tone(1200,.06,.07)},win(){[523,659,784,1047].forEach((f,i)=>tone(f,.3,.12,'triangle',i*.12))},thud(){tone(60,.3,.4)},boom(wet){tone(38,wet?1.4:2.6,wet?.5:.7);if(!wet)tone(55,1.6,.5,'triangle');if(!A)return;if(wet){const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain(),n=A.currentTime;s.buffer=eng.buffer;s.loop=true;f.type='bandpass';f.Q.value=.5;f.frequency.setValueAtTime(700,n);f.frequency.linearRampToValueAtTime(2600,n+3.5);g.gain.setValueAtTime(.001,n);g.gain.linearRampToValueAtTime(.9,n+.25);g.gain.setValueAtTime(.7,n+3);g.gain.exponentialRampToValueAtTime(.001,n+8);s.connect(f).connect(g).connect(out);s.start(n);s.stop(n+8.1)}const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain(),n=A.currentTime;s.buffer=eng.buffer;f.type='lowpass';f.frequency.setValueAtTime(1400,n);f.frequency.exponentialRampToValueAtTime(90,n+3.5);g.gain.setValueAtTime(1.6,n);g.gain.exponentialRampToValueAtTime(.001,n+4.5);s.connect(f).connect(g).connect(out);s.start(n);s.stop(n+4.6)}}})();
