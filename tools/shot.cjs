// Pictures of the game on a software GPU. node tools/shot.cjs OUT_DIR [WxH] name='js to run' ...   d = window.rego, run(seconds) steps the game
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const [out,size,...sc]=process.argv.slice(2),[w,h]=size.split('x').map(Number),root=path.join(__dirname,'..');fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const one=async s=>{const i=s.indexOf('='),n=s.slice(0,i),js=s.slice(i+1);const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:w<900});
p.on('console',m=>{if(/error|warn/.test(m.type())&&!/fonts|ERR_|GPU stall|deprecated|useProgram|swiftshader/i.test(m.text()))console.log(n,'console',m.text().slice(0,1500))});p.on('pageerror',e=>console.log(n,'PAGE ERROR',e.stack.slice(0,600)));
await p.route('**/three.min.js',r=>r.fulfill({path:root+'/tools/three.min.js',contentType:'application/javascript'}));await p.route('**/fonts.g*/**',r=>r.abort());await p.addInitScript('window.regoStop=true');
await p.goto('file://'+root+'/dist/index.html');await p.waitForFunction('window.rego&&!document.getElementById("load").classList.contains("on")',null,{timeout:60000});
const t=Date.now();const r=await p.evaluate(async js=>{const d=rego,run=(s,dt=1/30)=>{for(let i=0;i<s/dt;i++)d.step(dt)};const r=await new Function('d','run',`return (async()=>{${js}})()`)(d,run);d.step(.001);d.render();return r},js);if(r!==undefined)console.log(n,JSON.stringify(r));
await p.screenshot({path:`${out}/${n}.png`});await p.close()};await Promise.all([0,1,2].map(async()=>{while(sc.length)await one(sc.shift())}));await b.close()})();
