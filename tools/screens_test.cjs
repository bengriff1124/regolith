// Uses the screens badly: real double taps, typing and then tapping, ending missions early, damaged saves. node tools/screens_test.cjs
const {chromium}=require('playwright'),path=require('path'),root=path.join(__dirname,'..');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),bad=[],ok=(t,n,x='')=>{console.log(t?'ok ':'BAD',n,t?'':x);if(!t)bad.push(n)};
const open=async raw=>{const c=await b.newContext({viewport:{width:320,height:568},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>bad.push(e.message));
 await p.route('**/*',r=>{const u=r.request().url();return/three\.min/.test(u)?r.fulfill({path:root+'/tools/three.min.js',contentType:'application/javascript'}):/^http:\/\/game/.test(u)?r.fulfill({path:root+'/dist/index.html',contentType:'text/html'}):r.abort()});
 await p.addInitScript(s=>{window.regoStop=true;localStorage.setItem('regolith.v1',s)},typeof raw==='string'?raw:JSON.stringify(raw));await p.goto('http://game/');await p.waitForFunction('window.rego&&!document.getElementById("load").classList.contains("on")',null,{timeout:20000});
 await p.evaluate(()=>{const d=window.d=rego;window.G=d.G;window.q=s=>document.querySelector(s);window.run=s=>{for(let i=0;i<s*30;i++)d.step(1/30)};window.up0=()=>{d.goHangar();d.goMap();q('#map [data-a=go]').click();run(.5)};window.home0=()=>{q('#bPause').click();q('#pause [data-a=q]').click();q('#cardB .go').click()}});return p};
// saves: from an early version, damaged, or nonsense
for(const s of['{{{','5','{"photos":null,"guide":null,"found":[],"best":{"moon":"x"},"looks":0,"career":{}}','{"pilot":9,"cards":["gone"],"career":{"cash":10,"n":3,"col":{"moon":{"n":"A","b":{}}}}}']){const p=await open(s).catch(e=>null);if(!p){ok(0,'save starts '+s);continue}
 const r=await p.evaluate(()=>{const o=[];for(const f of[()=>d.goGuide(d.goTitle),d.goHangar,d.goHub,d.goShop,()=>d.goColony(d.Colony.get('moon')?'moon':(d.Colony.begin('moon'),'moon')),d.goMap,()=>{up0();home0()}]){try{f();const m=q('.scr.on').innerText.match(/.{0,30}(NaN|undefined|Infinity|\[object)/);if(m)o.push(m[0])}catch(e){o.push(e.message)}}return o.join(', ')});ok(!r,'save '+s.slice(0,40),r);await p.context().close()}
const p=await open({q:0,story:1,found:{'mars.mud':1,'mars.berry':1,'mars.air':1},career:{cash:9999,sci:3000,earned:0,n:4,gear:{},rig:{},hires:{},tier:0,first:0}}),ev=s=>p.evaluate(s),tap=s=>p.locator(s).first().tap({timeout:5000});
const twice=async s=>{const r=await p.locator(s).first().boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;await p.touchscreen.tap(x,y);await p.touchscreen.tap(x,y)};
// the paint shop after a mission somewhere else
await ev(`d.goHub();new Promise(r=>d.world(d.W('mars'),0,1,r)).then(()=>d.goHangar())`);await tap('#hangar [data-tab=paint]');ok(await ev('d.Career.on'),'paint shop keeps the career');
await p.fill('#team','Zoe');await tap('#hangar [data-a=go]');ok(await ev('q("#map").classList.contains("on")&&d.SAVE.team==="Zoe"'),'Choose a world works while the name is being typed');
// a double tap on Next must not start the next sample for the player
await ev(`{G.w=d.W('prox');G.sci=0;const k=G.w.samples;G.samples=[{k:k[0],q:.8,clean:1},{k:k[1],q:.8,clean:1}];d.goLab();q('#lab [data-t="'+k[0].test+'"]').click();for(let i=0;i<4000&&!q('#lab [data-r]');i++){const o=q('#lab [data-o="0"]');o?o.click():d.Lab.auto();d.step(1/20)}}`);await twice('#lab [data-n]');ok(await ev('G.labI===1&&!!q("#lab [data-t]")'),'double tap on Next stays on the next sample');
// what an ended mission leaves behind
await ev(`d.goTitle();d.SAVE.best={moon:5000};G.robot={done:1};up0();home0()`);const t=await ev('q("#report").innerText');ok(!/NaN|No medal yet/.test(t),'report of an empty mission',t.slice(0,120));ok(!await ev('G.robot'),'robot forgotten');
await ev(`up0();new Promise(r=>d.world(G.w,1,5,r)).then(()=>{d.startLand();run(1);d.startDrive();run(1);d.video();run(1);home0();up0()})`);ok(!await ev('q("#rec").classList.contains("on")'),'filming stops with the mission');
await ev(`{const e=q('#pop');e.textContent='x';e.className='on'}`);await p.waitForTimeout(2600);ok(await ev('q("#pop").className===""'),'a shown message does not play again');
// wishes of partners in a galaxy can come true, and the way on is in the picture on a small phone
await ev(`d.goHub();d.goMap();d.MapS.w=d.ALL.findIndex(w=>w.gal);d.MapS.draw()`);ok(!/robot|water|landing|rare/.test(await ev('[...document.querySelectorAll("#map [data-o]")].map(e=>e.innerText).join()')),'partners in a galaxy');
await ev(`d.goTitle();d.goHangar();d.MapS.w=5;d.goMap();q('#map [data-a=go]').click();run(.5);q('#bPause').click();q('#pause [data-a=k]').click()`);await p.waitForFunction('!q("#crGo").disabled');ok(await ev('q("#crGo").getBoundingClientRect().bottom<=innerHeight'),'Start the landing is visible');
// moving a save
await ev(`d.goSet(d.goTitle);q('#svT').value='rubbish';q('#settings [data-p=l]').click()`);ok(/not a saved game/.test(await ev('q("#svM").innerText')),'rubbish is refused');
await ev(`q('#svT').value=btoa(JSON.stringify({guide:{orbit:1},found:{},units:'mi',easy:0}));q('#settings [data-p=l]').click()`);ok(await ev('q("#svM").innerText==="Loaded."&&!d.SAVE.career&&q("[data-u=mi]").getAttribute("aria-pressed")==="true"'),'a pasted save replaces the old one');
// a browser that keeps nothing says so
{const p2=await open({q:0,story:1});await p2.evaluate(`Storage.prototype.setItem=()=>{throw Error('full')};d.goTitle()`);ok(/cannot save/.test(await p2.evaluate('q("#title").innerText')),'blocked storage is told')}
console.log(bad.length?bad:'screens hold up');await b.close();process.exit(bad.length?1:0)})().catch(e=>{console.log('FAILED',e.message.slice(0,500));process.exit(1)});
