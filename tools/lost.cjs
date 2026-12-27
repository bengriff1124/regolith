// Phones can take the graphics away while another app is open. Does the mission go on, with the same picture? node tools/lost.cjs [picture folder]
const {chromium}=require('playwright'),path=require('path'),root=path.join(__dirname,'..'),out=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),bad=[];
const DR="d.MapS.w=1;d.MapS.site=0;d.goMap();d.launch();d.world(d.W('mars'),0,7);d.startLand();d.startDrive();run(1.5);d.snapCam()";
const one=async(n,js)=>{const p=await b.newPage({viewport:{width:600,height:400}});p.on('pageerror',e=>bad.push(n+' '+e.message));let loads=0;p.on('load',()=>loads++);
await p.route('**/three.min.js',r=>r.fulfill({path:root+'/tools/three.min.js',contentType:'application/javascript'}));await p.route('**/fonts.g*/**',r=>r.abort());await p.addInitScript('window.regoStop=true;localStorage.getItem("regolith.v1")||localStorage.setItem("regolith.v1",JSON.stringify({q:1}))');
await p.goto('file://'+root+'/dist/index.html');await p.waitForFunction('window.rego&&!document.getElementById("load").classList.contains("on")',null,{timeout:60000});
// the average color of 12 by 8 fields of the picture
const see=()=>p.evaluate(()=>{const d=rego;d.step(.001);d.render();const c=document.createElement('canvas');c.width=12;c.height=8;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(document.getElementById('gl'),0,0,12,8);return[...x.getImageData(0,0,12,8).data]});
await p.evaluate(js=>{const d=rego,run=(s,dt=1/30)=>{for(let i=0;i<s/dt;i++)d.step(dt)};new Function('d','run',js)(d,run);d.G.sci=500;document.getElementById('hud').style.opacity=0},js);
await p.evaluate('rego.render()');const A=await see();if(out)await p.screenshot({path:`${out}/${n}0.png`});
await p.evaluate(()=>{window.x_=document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context');x_.loseContext()});await p.waitForTimeout(500);const m=await p.evaluate('rego.G.mode');await p.evaluate(()=>x_.restoreContext());await p.waitForTimeout(2500);
if(m!=='pause')bad.push(n+' did not pause');await p.evaluate(`document.querySelector('#pause [data-a=r]').click()`);
const B=await see();if(out)await p.screenshot({path:`${out}/${n}1.png`});let D=0;for(let i=0;i<A.length;i++)D=Math.max(D,Math.abs(A[i]-B[i]));const s=await p.evaluate('rego.G.sci');console.log(n,'largest color change',D,'science',s,'reloads',loads-1);if(D>14||s!==500||loads>1)bad.push(n);await p.close()};
await Promise.all([one('drive',DR),one('launch',"d.MapS.w=1;d.goMap();d.launch();d.inp.go=1;run(3);d.inp.go=0"),one('galaxy',"d.MapS.w=d.ALL.findIndex(x=>x.id==='m51');d.goMap();d.launch();d.G.w=d.W('m51');d.Galaxy.make(d.G.w);d.startSurvey();run(2)")]);
console.log(bad.length?bad:'the mission goes on');await b.close();process.exit(bad.length?1:0)})().catch(e=>{console.log('FAILED',e.message.slice(0,500));process.exit(1)});
