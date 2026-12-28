// ===== What to do next: one goal on the screen, two extras for each mission, and hands-on training on the very first one =====
// The goal never blocks anything. It says the next step, waits while you explore, and ticks off when the step is done
// small line drawings for buttons and pictures
const IC={rocket:'<path d="M12 2c4 3 5 7 5 11l-2 3H9l-2-3c0-4 1-8 5-11zM7 12l-3 4v3l4-2M17 12l3 4v3l-4-2M10 19l2 3 2-3"/><circle cx="12" cy="9" r="1.800"/>',book:'<path d="M12 6c-2-1.600-5-2-9-2v14c4 0 7 .4 9 2 2-1.600 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14"/>',film:'<path d="M3 5h18v14H3zM10 9l5 3-5 3z"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1 .8-1 1.700M12 16.800v.1"/>',gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',up:'<path d="M12 20V5M6 11l6-6 6 6"/>',};
const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
IC.lander='<path d="M8 4h8l2 5v4H6V9zM6 13l-3 7M18 13l3 7M1.500 20h3M19.500 20h3M10 13l-1 4h6l-1-4"/>';IC.drill='<path d="M9 3h6v5H9zM10 8v3l4 2-4 2 4 2-2 4M4 21h5M15 21h5"/>';IC.flask='<path d="M9 3h6M10 3v6l-5 9c-1 2 0 3 2 3h10c2 0 3-1 2-3l-5-9V3M8 14h8"/>';IC.star='<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.300L12 17.100 6.400 20.200l1.200-6.300L3 9.600l6.300-.8z"/>';IC.eye='<circle cx="12" cy="12" r="3"/><path d="M12 3a9 9 0 0 1 9 9M12 21a9 9 0 0 1-9-9"/>';IC.tick='<path d="M5 13l5 5 9-11"/>';
const Goal=(()=>{const NEED=3;let flash=0,shown='';
 const steps=()=>G.w.gal?[['rocket','Orbit'],['eye','Fold'],['star','Light'],['home','Home'],['flask','Lab']]:[['rocket','Orbit'],['lander','Land'],['drill','Samples'],['home','Home'],['flask','Lab']];
 // which step comes next. It follows from where you are, so it can never be out of step with the game
 const at=()=>{const m=G.mode==='pause'||G.mode==='card'?G.was||'drive':G.mode;return m==='climb'?fly&&fly.E?0:3:m==='land'?1:m==='entry'?3:/^(lab|menu)$/.test(m)?4:G.samples.length>=NEED?3:2};
 function text(){const n=G.samples.length;switch(at()){case 0:return'Reach orbit';case 1:return'Land on the target';
  case 2:return G.w.gal?`Collect light: ${n} of 3`:`Collect samples: ${n} of 3`;
  case 3:if(G.mode==='climb')return'Climb back to orbit';if(G.mode==='entry')return'Stay in the blue lane';if(G.w.gal)return'Fold home';return n>=G.rack||G.train?'Drive back and lift off':'Lift off, or find more'}return'Test your samples'}
 // two things to do on the side, different from mission to mission
 const PH={earth:'Photograph Earth in the sky',jupiter:'Photograph Jupiter',devil:'Photograph a dust devil',shore:'Photograph the methane sea',boulder:'Photograph a giant boulder',iceblock:'Photograph a big ice block',plume:'Photograph the vapor plume'};
 function pickX(){const w=G.w,n=Career.on?Career.s.n:Math.random()*9|0;if(w.gal)return[['Take a photo out here',()=>G.shots.length>0],['Get one picture above 95% quality',()=>G.samples.some(s=>s.q>.95)]];
  const s=w.sites[G.site],L=Object.keys(PH).filter(k=>w.marks.includes(k)&&(k!=='shore'||s.lake)&&(k!=='plume'||s.plume)),k=L[n%Math.max(1,L.length)];
  const R=[['Grab 5 loose stones in a row',()=>Streak.top>=5],['Fix the old robot',()=>!!(G.robot&&G.robot.done)],['Find the hidden rare sample',()=>G.samples.some(q=>q.rare)],...w.g<2?[['Fly 2 seconds over a hilltop',()=>G.air>=2]]:[]];
  return[k?[PH[k],()=>G.count[k]>0]:['Take a photo',()=>G.shots.length>0],R[n%R.length]]}
 function start(){G.gd=[];G.ex=pickX().map(([t,ok])=>({t,ok,d:0}));flash=0;shown=''}
 // a step is done: a green tick and a few points
 function done(i){if(G.test||!G.gd||G.gd[i])return;G.gd[i]=1;addSci(25);flash=2.2;shown='';$('goal').className='plate yes';$('goT').textContent=steps()[i][1]+' done  +25';$('goI').innerHTML=icon('tick')}
 function step(d){if(G.test||!G.ex){$('goal').hidden=true;return}$('goal').hidden=false;for(const e of G.ex)if(!e.d&&e.ok()){e.d=1;Snd.ok();addSci(60,'Extra done')}
  if((G.mode==='drive'||G.mode==='survey')&&G.samples.length>=NEED)done(2);if(flash>0){flash-=d;return}
  const t=text(),i=at(),k=i+t;if(k===shown)return;shown=k;$('goal').className='plate';$('goT').textContent=t;$('goI').innerHTML=icon(steps()[i][0]);$('goal').setAttribute('aria-label',`Goal: ${t}. Show the whole mission`)}
 const strip=()=>{const i=at();return`<div class="way">${steps().map(([k,t],j)=>{const y=j<i||G.gd&&G.gd[j];return`<div class="${y?'y':j===i?'now':''}"><i>${icon(y?'tick':k)}</i>${t}</div>`}).join('')}</div>`};
 const extras=()=>`<div class="exs">${(G.ex||[]).map(e=>`<p class="${e.d?'y':''}"><i>${e.d?icon('tick'):''}</i>${e.t}<b>+60</b></p>`).join('')}</div>`;
 // the whole mission in five small pictures. The game stops meanwhile
 function open(){const m=G.mode,w=G.was;if(G.test||!/^(drive|drone|climb|land|entry|survey)$/.test(m))return;G.was=m;G.mode='pause';Snd.quiet();const back=()=>{G.mode=m;G.was=w;buttons()};
  card(`<h2>${G.w.gal?'Bring home old light':aim(G.quest.f)}</h2>${strip()}<p><b>Now:</b> ${low(text())}.</p><h3>Extras, if you like</h3>${extras()}`,[...G.train?[['Skip training',()=>{Train.off();back()}]]:[],['Keep going',back]])}
 const low=s=>s[0].toLowerCase()+s.slice(1),AIM={water:'Find water',chem:'Find the building blocks of life',shelter:'Find a safe place to live',energy:'Find a source of power',air:'Learn from the air'},aim=f=>AIM[f]||'Explore';
 $('goal').onclick=()=>{Snd.beep();open()};
 // after the lab: did the samples answer the question?
 function answer(){const w=G.w;if(w.gal||!G.quest.f)return'';const f=G.quest.f,L=(G.labL||[]).filter(s=>s.k.facet===f),k=L[0]&&L[0].k;
  return`<div class="card lt"><p class="mut">Your goal</p><h3>${G.quest.t}</h3>${k?`<p style="margin-top:6px"><b>You found an answer: ${k.n.toLowerCase()}.</b> ${k.find}</p>`:`<p style="margin-top:6px">Nothing you brought home answers this yet. ${G.samples.length?'What you found still helps, and the question stays open.':'Next time, bring some samples.'}</p>`}${(G.ex||[]).length?`<h3 style="margin-top:12px">Extras</h3>${extras()}`:''}</div>`}
 // one clear thing to go for next
 function next(){if(!Career.on)return'';const p=standing(),w=ALL.filter(q=>!open0(q)).sort((a,b)=>a.need-b.need)[0];if(w){const from=Math.max(0,...ALL.filter(open0).map(q=>q.need)),m=w.need-p;return`<div class="card nxt"><p class="mut">Next goal</p><h3>${w.n}</h3><p>${m} more standing opens it. Every mission brings some.</p><div class="mb"><i style="width:${clamp((p-from)/(w.need-from),.03)*100}%"></i></div></div>`}
  const g=ALL.find(q=>medal(q)<3);return g?`<div class="card nxt"><p class="mut">Next goal</p><h3>${['A','A silver','A gold'][medal(g)]} medal: ${g.n}</h3><p>${num(limits(g)[medal(g)]-(SAVE.best[g.id]||0))} more points than your best there.</p></div>`:''}
 const open0=w=>standing()>=w.need;
 return{start,step,done,open,answer,next,aim,at,text}})();

// The first mission teaches by doing. A hand shows the one move that is needed now, only when the player has not made it yet.
// Buttons that are not needed at first come one by one
const Train=(()=>{let cur=null,t=0,said={},lit=0,litB=null;const hand=$('hand'),ring=e=>{if(litB===e)return;litB&&litB.classList.remove('hint');litB=e;e&&e.classList.add('hint')};
 const on=()=>!!G.train,level=()=>!on()?3:Math.min(3,G.samples.length+(G.shots.length?1:0));
 // [name, button, move, seconds to wait first, what the crew says when nothing happens]
 function need(){const m=G.mode,I=inp;
  if(m==='climb'){const o=fly;if(!o||o.done||Crash.on)return;if(!I.go)return['engine','bGo','hold',.7,'Put a finger on Engine and keep it there.'];if(!SAVE.easy&&o.E&&o.h>400&&Math.abs(o.th-o.g)>.12&&(o.g-o.th)*I.x<=0)return['tip','stick',o.g>o.th?'r':'l',1.5,'Tip the rocket until the white line lies on the thick one.'];return}
  if(m==='land'){const P=G.L;if(P.done)return;if(!I.go&&P.vy<-3&&(P.need||P.stop>P.h*.35))return['brake','bGo','hold',.1,'Hold Engine to slow the fall.'];return}
  if(m==='drive'){const a=$('bAct');if(!a.hidden)return a.disabled?/full/.test(a.textContent)?null:['stop','bBrk','hold',.5,'Hold Brake until you stand still.']:['act','bAct','tap',.5,/Lift/.test(a.textContent)?'Tap Lift off when you want to go home.':'Tap the orange button to take a sample.'];
   if(!I.go&&!I.brk&&I.y<.5&&Math.abs(Rover.sp)<1)return['go','bGo','hold',1,G.samples.length>=3?'Hold Go. The rover finds the way to the lander.':'Hold Go. The rover finds the way to the orange beam. Steer with the stick if you want to look around.'];
   if(!SAVE.easy&&G.target){const p=Rover.p;let e=Math.atan2(G.target.x-p.x,-(G.target.z-p.z))-Rover.yaw();e=Math.atan2(Math.sin(e),Math.cos(e));if(Math.abs(e)>.6&&e*I.x<=0)return['steer','stick',e>0?'r':'l',2,'Turn toward the orange beam with the stick.']}return}
  if(m==='drill'&&dr){const o=dr.o;if(dr.hold||o.prog>0||o.p>.16)return;if(o.btn)return['tool','dB',o.tap?'tap':'hold',1.2,null];const h=$('tw')&&$('tw').querySelector('.hit');return h?['mark',h,'tap',1.2,null]:null}
  if(m==='survey'){const a=$('bAct');if(!a.hidden&&!a.disabled)return['act','bAct','tap',.5,null];return I.go?null:['fold','bGo','hold',1,'Hold Fold and the ship flies to the marked place.']}
  if(m==='entry'){const o=G.E;if(o.done||o.h>1e5)return;const e=o.h-Entry.laneAt(o.lane,o.v||11e3,o.h);if(e>7e3&&I.y<.3)return['down','stick','d',.5,'Push the stick down.'];if(e<-6e3&&I.y>-.3)return['up','stick','u',.5,'Push the stick up.']}}
 function hide(){hand.className='';if(!lit)ring(null)}
 function step(d){const h=$('hud');if(!on()){if(cur||litB){cur=null;lit=0;hide()}h.classList.remove('few','new');return}const f=G.samples.length<1;h.classList.toggle('new',f);h.classList.toggle('few',f&&(G.mode==='climb'||G.mode==='drive'));
  if(lit>0&&(lit-=d)<=0){lit=0;ring(null)}
  const n=/^(climb|land|drive|drill|entry|survey)$/.test(G.mode)?need():null;if(!n){if(cur){cur=null;hide()}return}if(cur!==n[0]){cur=n[0];t=0;hide()}
  t+=d;if(t<n[3])return;const e=typeof n[1]==='string'?$(n[1]):n[1];if(!e)return hide();lit=0;ring(e);const r=e.getBoundingClientRect();if(!r.width)return hide();hand.style.left=r.left+r.width/2+'px';hand.style.top=r.top+r.height/2+'px';if(hand.className!=='on '+n[2])hand.className='on '+n[2];
  if(t>n[3]+4&&n[4]&&!said[n[0]]){said[n[0]]=1;say(n[4],'now')}}
 // a new button arrives, with one sentence about what it is for
 let had=0;const NEW=[0,['bCam','A new button: Camera. A photo of Earth is one of your extras.'],['bDrn','A new button: Drone. It flies ahead and finds what you cannot see from here.'],['bVid','A new button: Video. It films while you drive.']];
 function grow(){const l=level();if(!on()||l<=had)return;for(let i=had+1;i<=l;i++)say(NEW[i][1]);had=l;buttons();ring($(NEW[l][0]));lit=7;if(G.samples.length===3)say('That is enough for the goal. The rover now heads for the lander, but you can look around first.')}
 return{step,grow,level,on,start(){G.train=1;had=0;said={};cur=null;lit=0},off(){G.train=0;SAVE.trained=1;save();step(0);buttons()},
  // shown on the first mission in place of the story, the hangar and the map
  first(){Career.on=true;Career.s;MapS.w=MapS.site=0;G.partner=offers(ALL[0])[0];G.quest=QUESTS[0];G.pilot=SAVE.pilot;Team.duo;save();Train.start();launch();G.was='climb';G.mode='pause';
   card(`<div class="brief"><span>${DIRECTOR.pic}</span><div><h2>Find water on the Moon</h2><p>Fly there, collect three samples and bring them home. We show you how on the way.</p></div></div>`,[['I know how to play',()=>{G.train=0;SAVE.trained=1;Msg.clear();$('hud').classList.remove('on','few','new');goHangar()}],['Let us fly',()=>{G.mode='climb';buttons()}]])}}})();
