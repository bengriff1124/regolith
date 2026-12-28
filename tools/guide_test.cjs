// Somebody who has never seen the game follows only the hand and the glowing buttons, from Start career to the lab. node tools/guide_test.cjs   Exits with 1 when the help is not enough
const {chromium}=require('playwright'),path=require('path'),root=path.join(__dirname,'..');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:390,height:844}});let bad=0;const ok=(n,v,x='')=>{if(!v)bad=1;console.log(v?'ok ':'BAD',n,v?'':x)};p.on('pageerror',e=>ok('page error',0,e.stack.slice(0,400)));
await p.route('**/three.min.js',r=>r.fulfill({path:root+'/tools/three.min.js',contentType:'application/javascript'}));await p.route('**/fonts.g*/**',r=>r.abort());await p.addInitScript('window.regoStop=true;window.regoSkip=99');await p.goto('file://'+root+'/dist/index.html');await p.waitForFunction('window.rego&&!document.getElementById("load").classList.contains("on")',null,{timeout:60000});
const r=await p.evaluate(async()=>{const d=rego,G=d.G,$=i=>document.getElementById(i),q=s=>document.querySelector(s),o={seen:[],btn:{},t:0,says:[]},wait=ms=>new Promise(r=>setTimeout(r,ms));
 q('#title [data-a=career]').click();o.brief=$('card').innerText;o.words=o.brief.split(/\s+/).length;[...document.querySelectorAll('#cardB button')].pop().click();o.start=G.mode;
 let hold=0,mode='',msg='',lastHint=0;const goX=()=>Math.round($('bGo').getBoundingClientRect().left);
 while(o.t<900&&G.mode!=='lab'){if(G.mode==='cruise'){for(let i=0;i<200&&$('crGo').disabled;i++)await wait(50);$('crGo').click();continue}
  if(G.mode!==mode){mode=G.mode;hold=0;o.seen.push(mode)}
  const c=$('hand').className,h=q('.hint');
  if(G.mode==='drill'){if(d.dr)d.dr.auto();else{o.ask=$('card').innerText;$('cardB').lastChild.click()}}else if(G.mode==='pause'||G.mode==='card'){const bs=$('cardB').querySelectorAll('button');bs[bs.length-1].click();continue}
  else if(/hold/.test(c)&&h)hold=h.id;else if(/tap/.test(c)&&h){hold=0;d.inp.go=d.inp.brk=0;h.click()}
  d.inp.go=hold==='bGo'?1:0;d.inp.brk=hold==='bBrk'?1:0;const k=c.split(' ')[1];d.inp.sx=0;d.inp.sy=k==='u'?-1:k==='d'?1:0;
  if(G.mode==='drive'&&!$('bAct').hidden)hold=/bGo/.test(hold)?0:hold;
  d.step(1/30);o.t+=1/30;if(!$('say').classList.contains('off')&&$('sayT').textContent!==msg)o.says.push(msg=$('sayT').textContent);
  if(G.mode==='drive'&&!Object.hasOwn(o.btn,G.samples.length))o.btn[G.samples.length]=[...['bCam','bDrn','bVid'].map(i=>+(!$(i).hidden&&getComputedStyle($(i)).visibility==='visible')),goX()]}
 o.end=G.mode;o.n=G.samples.length;o.water=G.samples.some(s=>s.k.facet==='water');o.done=G.gd;if(G.mode!=='lab')return o;
 for(let i=0;i<20&&G.mode==='lab';i++){q('#lab [data-s]').click();await wait(5)}const R=$('report').innerText;o.answer=/You found an answer/.test(R);o.next=/Next goal/.test(R);o.trained=d.SAVE.trained;q('#report [data-a=n]').click();o.story=$('story').innerText.slice(0,40);q('#story [data-a=n]').click();q('#story [data-a=n]').click();o.hub=$('hub').classList.contains('on');o.tale=d.SAVE.tale;
 // the second mission has everything, and a goal
 d.goMap();q('#map [data-a=go]').click();o.train2=G.train;d.inp.go=1;for(let i=0;i<30;i++)d.step(1/30);o.goal2=$('goT').textContent;o.hand2=$('hand').className;d.Goal.open();o.open=$('card').innerText;[...document.querySelectorAll('#cardB button')].pop().click();o.back=G.mode;return o});
console.log('seconds',Math.round(r.t),'modes',r.seen.join(' '),'\nbuttons',JSON.stringify(r.btn),'\nheard:\n '+r.says.join('\n '));
ok('the start has few words: '+r.words,r.words<45);ok('it starts on the launch pad',r.start==='climb');ok('the hand leads to the lab',r.end==='lab',r.end);ok('three samples, one with water',r.n>=3&&r.water,r.n);ok('four steps are ticked',r.done&&[0,1,2,3].every(i=>r.done[i]),JSON.stringify(r.done));
const B=r.btn;ok('buttons come one by one',B[0]&&''+B[0].slice(0,3)==='0,0,0'&&''+B[1].slice(0,3)==='1,0,0'&&''+B[2].slice(0,3)==='1,1,0'&&''+B[3].slice(0,3)==='1,1,1');ok('Go never moves',new Set(Object.values(B).map(b=>b[3])).size===1);
ok('the report answers the question',r.answer);ok('and names the next goal',r.next);ok('two pages of story, then the agency',/1 of 2/.test(r.story)&&r.hub&&r.tale===2,r.story);ok('no training the second time',!r.train2&&!r.hand2);ok('but still a goal',r.goal2==='Reach orbit',r.goal2);ok('the whole mission opens and closes',/Extras/.test(r.open)&&!/Skip training/.test(r.open)&&r.back==='climb',r.open);
await b.close();console.log(bad?'BAD':'the guide is enough');process.exit(bad)})().catch(e=>{console.log('FAILED',e.message.slice(0,600));process.exit(1)});
