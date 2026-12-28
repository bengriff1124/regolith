// What a launch does when the player lets go, pushes the wrong way or taps. node tools/launch_test.cjs   Exits with 1 when a rocket is left lying at the pad
const {chromium}=require('playwright'),path=require('path'),root=path.join(__dirname,'..');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let bad=0;
const p=await b.newPage();p.on('pageerror',e=>{bad=1;console.log(e.message)});await p.route('**/three.min.js',r=>r.fulfill({path:root+'/tools/three.min.js',contentType:'application/javascript'}));await p.route('**/fonts.g*/**',r=>r.abort());await p.addInitScript('window.regoStop=true;window.regoSkip=99');await p.goto('file://'+root+'/dist/index.html',{timeout:90000});await p.waitForFunction('window.rego&&!document.getElementById("load").classList.contains("on")',null,{timeout:90000});
const R=await p.evaluate(()=>{const d=rego,G=d.G,out=[];const go=(n,easy,f)=>{d.SAVE.easy=easy;d.inp.go=d.inp.sx=0;d.MapS.w=d.ALL.findIndex(x=>x.id==='and');d.MapS.site=0;d.goMap();d.launch();let t=0,low=0,top=0,tries=0,o=d.fly,worst=0;
  while(G.mode==='climb'&&t<330){const again=document.querySelector('#card.on #cardB .go');if(again)again.click();f(t,d.fly);d.step(1/30);t+=1/30;if(d.fly!==o){o=d.fly;tries++;top=0}top=Math.max(top,o.h);if(top>400&&o.h<5&&!o.doom)low+=1/30;if(o.h<400&&!o.doom&&o.vy>=0)worst=Math.max(worst,Math.abs(o.th))}
  d.inp.go=d.inp.sx=0;out.push([n,easy?'beginner':'advanced',G.mode==='cruise'&&low<2&&tries<4&&(!easy||worst<1.1)?'ok':'BAD',{t:+t.toFixed(0),onPad:+low.toFixed(1),lean:+worst.toFixed(2),tries,end:o.done,h:Math.round(o.h/1e3),pts:G.sci}])};
 const hold=()=>d.inp.go=1;
 for(const e of[1,0]){
  go('hold and let the stick be / follow',e,(t,o)=>{hold();if(!e&&o.g!==undefined)d.inp.sx=Math.max(-1,Math.min(1,(o.g-o.th)*6))});
  let first=1;go('let go after stage two, then hold again',e,(t,o)=>{d.inp.go=t>150||o.h<45e3&&o.stage===0?1:0;if(!e&&o.g!==undefined)d.inp.sx=Math.max(-1,Math.min(1,(o.g-o.th)*6))});
  go('stick hard over for 40 s',e,(t,o)=>{hold();d.inp.sx=t>4&&t<44?1:e?0:o.g!==undefined?Math.max(-1,Math.min(1,(o.g-o.th)*6)):0});
  go('short taps at first',e,(t,o)=>{d.inp.go=t>50||t%4<.8?1:0;if(!e&&o.g!==undefined)d.inp.sx=Math.max(-1,Math.min(1,(o.g-o.th)*6))})}
 return out});
for(const r of R){if(r[2]!=='ok')bad=1;console.log(r[2],r[1],'|',r[0],JSON.stringify(r[3]))}await b.close();console.log(bad?'BAD':'launches good');process.exit(bad)})();
