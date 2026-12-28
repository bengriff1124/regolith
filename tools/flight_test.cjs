// Flying badly after the launch: lift-off, landing, galaxy, ride home. node tools/flight_test.cjs   Exits with 1 when something is stuck or says the wrong thing
const {chromium}=require('playwright'),path=require('path'),root=path.join(__dirname,'..');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;
const p=await b.newPage();p.on('pageerror',e=>{bad=1;console.log(e.message)});await p.route('**/three.min.js',r=>r.fulfill({path:root+'/tools/three.min.js',contentType:'application/javascript'}));await p.route('**/fonts.g*/**',r=>r.abort());await p.addInitScript('window.regoStop=true;window.regoSkip=99');await p.goto('file://'+root+'/dist/index.html',{timeout:90000});await p.waitForFunction('window.rego&&!document.getElementById("load").classList.contains("on")',null,{timeout:90000});
const R=await p.evaluate(async()=>{const d=rego,G=d.G,$=i=>document.getElementById(i),out=[],ok=(n,v,x)=>out.push([v?'ok':'BAD',n,x]),dt=1/30,off=()=>Object.assign(d.inp,{go:0,brk:0,sx:0,sy:0}),r=v=>+(+v).toFixed(2);
 const run=(s,f,end)=>{let t=0;while(t<s&&!(end&&end())){f&&f(t);d.step(dt);t+=dt}return r(t)},start=w=>{off();d.MapS.w=d.ALL.findIndex(x=>x.id===w);d.MapS.site=0;d.goMap();d.launch()};
 const go=async w=>{start(w);d.pause();$('pause').querySelector('[data-a=k]').click();for(let i=0;i<400&&$('crGo').disabled;i++)await new Promise(q=>setTimeout(q,50));$('crGo').click()};
 // the launch in Beginner warns when the stick is held over all the way, and then it crashes. The next try starts clean
 d.SAVE.easy=1;for(const s of[1,-1]){start('moon');const o=d.fly;run(100,()=>{d.inp.go=1;d.inp.sx=s},()=>$('card').classList.contains('on'));ok('beginner, stick held '+(s>0?'right':'left')+' crashes after a warning',o.told0&&d.Crash.hit,G.mode);off();$('cardB').lastChild.click();run(100,()=>{d.inp.go=1},()=>G.mode!=='climb');ok('  and the next try flies',G.mode==='cruise');await new Promise(q=>setTimeout(q,400));for(let i=0;i<400&&$('crGo').disabled;i++)await new Promise(q=>setTimeout(q,50))}
 // one short tap, and nothing more: still on the pad, still asked to hold the engine, and it flies when held
 for(const e of[1,0]){d.SAVE.easy=e;start('moon');run(330,t=>{d.inp.go=t<.9?1:0});ok('one tap on the pad, '+(e?'beginner':'advanced'),G.mode==='climb'&&!d.fly.done&&d.fly.left>.9&&$('nT').textContent==='Hold Engine',$('nT').textContent)}
 // lift-off from a world without an escape tower, steered wrong all the time: never on its side on the ground
 await go('moon');for(const w of['moon','titan']){G.w=d.W(w);d.SAVE.easy=0;off();d.startClimb(G.w);const o=d.fly;let lie=0;run(300,()=>{d.inp.go=1;d.inp.sx=1;if(o.h<=o.w.from*1e3+2&&Math.abs(o.th)>.3)lie+=dt},()=>G.mode!=='climb');ok('lift-off from '+w+', stick held right',(G.mode==='entry'||G.mode==='wreck'&&!o.w.from)&&lie<.5,G.mode+' '+r(lie));d.Wreck.reset();$('card').classList.remove('on')}
 // the ride home in Beginner, hands off: no orders to push
 d.SAVE.easy=1;off();d.startEntry();const say={};run(120,()=>{say[$('nT').textContent]=1},()=>G.E.done);ok('ride home, hands off',!Object.keys(say).some(k=>/Push/.test(k)),Object.keys(say));
 // bigger tanks last longer, but not for ever
 d.Career.on=true;d.SAVE.career={cash:0,sci:60000,earned:0,n:0,gear:{tank:3},rig:{},hires:{},tier:0,first:1};d.SAVE.easy=0;await go('moon');const t=run(600,()=>d.inp.go=1,()=>G.L.done||G.mode==='wreck');ok('engine held all the way in Advanced: the tank runs dry and it crashes',G.mode==='wreck'&&t>60,t);d.Career.on=false;d.SAVE.career=null;
 // down in the lake: the lander floats
 await go('titan');{let q=null;for(let a=0;a<6.3&&!q;a+=.1)for(let k=60;k<900;k+=10){const x=Math.cos(a)*k,z=Math.sin(a)*k;if(d.Land.h(x,z)<d.Land.lake-6){q=[x,z];break}}if(!q)return[...out,['BAD','no lake',G.w.id]];Object.assign(G.L,{x:q[0],z:q[1],y:d.Land.lake+20,vx:0,vz:0,vy:-2});d.SAVE.easy=0;run(60,0,()=>G.L.done);ok('landing in a lake',G.L.done&&G.L.y>d.Land.lake-1,r(G.L.y-d.Land.lake))}
 // the engine key still down after the landing: it must not drive the rover
 d.SAVE.easy=1;await go('moon');dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));run(120,0,()=>G.mode==='drive');run(3);ok('Space held into the drive',Math.abs(d.Rover.sp)<.5,r(d.Rover.sp));dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}));
 // galaxy: arrive, then steer away without collecting, and fly to the edge
 await go('and');run(60,()=>d.inp.go=1);const T=G.target,D0=d.Galaxy.D(T);run(8,t=>{d.inp.go=1;d.inp.sx=t<2.5?1:.15});ok('leave a marked place by hand',D0<4&&d.Galaxy.D(T)>20,r(d.Galaxy.D(T)));
 {let seen=0;run(40,()=>{d.inp.go=1;d.inp.sx=0;d.inp.sy=.13;if(/as far as/.test($('sayT').textContent))seen=1},()=>seen);ok('the edge says so',seen)}
 return out});
for(const r of R){if(r[0]!=='ok')bad=1;console.log(...r)}await b.close();console.log(bad?'BAD':'flights good');process.exit(bad)})();
