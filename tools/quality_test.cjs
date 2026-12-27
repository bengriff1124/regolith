// How automatic quality reacts on made-up phones: cost = milliseconds a picture takes at light, medium, full. node tools/quality_test.cjs
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../src/21_sky.js','utf8'),body=s.match(/const Q=\{[\s\S]*?this\.good=0\}\};/)[0];
let bad=0;const run=(n,hz,start,phases,want)=>{const Q=new Function('SAVE','TOUCH','clamp','lerp','save',body.replace(/set\(t\)\{[\s\S]*?resize\(\)\}/,'set(t){this.tier=t;this.n=-3;this.good=0}')+'return Q')({q:'auto',qa:start},true,(x,a,b)=>Math.min(b,Math.max(a,x)),(a,b,t)=>a+(b-a)*t,()=>{});
 Q.set(Q.start());const o=['0s:'+Q.tier];let t=0,l=Q.tier;for(const[sec,cost,k]of phases){Q.scene(k||'qa');if(Q.tier!==l){l=Q.tier;o.push((t/1000).toFixed(1)+'s:'+l)}const end=t+sec*1000;while(t<end){const m=Math.ceil(cost[Q.tier]/(1000/hz)-.01)*1000/hz;t+=m;Q.frame(m);if(Q.tier!==l){l=Q.tier;o.push((t/1000).toFixed(1)+'s:'+l)}}}
 const ok=Q.tier===want;if(!ok)bad=1;console.log(ok?'ok ':'BAD',n,'|',o.join(' '),'| ends at',Q.tier)};
run('new flagship',60,undefined,[[60,[4,8,14]]],2);run('flagship saving power (30 a second)',30,undefined,[[60,[4,8,14]]],1);
run('middle phone',60,undefined,[[60,[9,15,32]]],1);run('old phone',60,undefined,[[60,[20,45,90]]],0);run('very slow phone',60,undefined,[[60,[60,130,260]]],0);
run('power saver, then a heavy launch',30,undefined,[[30,[4,8,14]],[60,[20,70,140]]],0);run('good phone in a heavy launch',60,2,[[60,[14,20,45],'qf']],0);run('good phone after that launch',60,2,[[60,[14,20,45],'qf'],[30,[4,8,14]]],2);
console.log(bad?'FAILED':'quality all good');process.exit(bad);
