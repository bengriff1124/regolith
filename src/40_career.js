// ===== Career: funding, upgrades, crew, partners and other agencies =====
// Standing = science / 100 + funding earned / 25. It opens new worlds, better contracts and higher upgrades.
const GEAR=[
 {id:'eng',t:'rover',n:'Wheel motors',d:'More speed and pull',f:l=>`+${[0,8,16,25][l]}% speed`,c:30,w:'Each wheel of a Moon car has its own small electric motor.'},
 {id:'whl',t:'rover',n:'Woven wheels',d:'More grip in loose soil',f:l=>`+${[0,12,25,40][l]}% grip`,c:28,w:'The first Moon cars had wheels woven from wire. Rubber would crack in the cold.'},
 {id:'sus',t:'rover',n:'Suspension',d:'Softer landings after a jump',f:l=>`${[0,30,55,75][l]}% less damage`,c:24,w:'In low gravity a rover bounces a lot. Soft springs and dampers keep the wheels on the ground.'},
 {id:'bat',t:'rover',n:'Battery and cooling',d:'More time on the ground',f:l=>`+${[0,45,90,150][l]} seconds`,c:34,w:'Rovers spend a lot of their energy just on staying warm or cool.'},
 {id:'rack',t:'rover',n:'Sample rack',d:'Room for more samples',f:l=>`+${l} sample${l>1?'s':''}`,c:26,w:'Every gram has to be lifted off again, so the scientists choose with care.'},
 {id:'tank',t:'ship',n:'Lander tanks',d:'More fuel for landing',f:l=>`+${[0,20,40,65][l]}% fuel`,c:32,w:'Carrying more fuel makes a ship heavier, so it needs even more fuel. Engineers call this the rocket equation.'},
 {id:'legs',t:'ship',n:'Lander legs',d:'Forgive a hard landing',f:l=>`Fine up to ${[3,4,5,6][l]} m/s`,c:22,w:'Legs filled with crushable metal honeycomb soak up the bump.'},
 {id:'cam',t:'science',n:'Science camera',d:'Photos and clips earn more points',f:l=>`+${[0,15,30,50][l]}% points`,c:24,w:'Special filters show which minerals are in a rock, just from the color of the light.'},
 {id:'drill',t:'science',n:'Drill',d:'A wider safe zone when you drill',f:l=>`+${[0,25,50,80][l]}% wider`,c:26,w:'Drills on Mars work slowly and rest often, so that the sample does not get hot.'},
 {id:'drone',t:'science',n:'Scout drone',d:'Longer flights',f:l=>`${[40,55,70,90][l]} seconds`,c:30,w:'Ingenuity made 72 flights on Mars. Its blades turned about 2,500 times a minute, because the air is so thin.'},
 {id:'lab',t:'science',n:'Laboratory',d:'More points from every sample',f:l=>`+${[0,10,22,36][l]}% points`,c:36,w:'Samples stay useful for decades. Moon rocks from 1972 were opened for the first time in 2019 and 2022.'}];
const costOf=(g,l)=>Math.round(g.c*[1,2.6,6][l]);
const HIRES=[{id:'geo',n:'Ines Kaplan',job:'Geologist',d:'Marks the type of every sample on the scanner',c:60,face:'ines'},{id:'bio',n:'Tobias Nkemelu',job:'Biologist',d:'Keeps every sample clean, and adds a fourth gene change in the bio lab',c:110,face:'tobias'},{id:'fix',n:'Greta Holm',job:'Engineer',d:'Repairs the rover whenever it stands still',c:90,face:'greta'}];
const RIVALS=[['Little Comet Club','Students with one small rocket',10,2,60],['Polar Star Institute','They love ice',35,3,130],['Longshore Space','Quick, loud and often lucky',70,4,220],['Halden Orbital','Big rockets, big plans',120,5,330],['Meridian Agency','The best in the world, so far',190,6,460]];
const TIERS=[[0,'Trainee program',30],[40,'Field team',45],[110,'Mission leader',65],[200,'Chief explorer',90],[300,'Head of exploration',120]];
const PARTNERS=[['Clearwell Trust','a water sample',35,()=>G.samples.some(s=>s.k.facet==='water')],['Harvest Lab','a chemistry sample',30,()=>G.samples.some(s=>s.k.facet==='chem')],['Northlight Schools','three different photos',30,()=>Object.keys(G.count).length>=3],['Tessel Robotics','a repaired robot',40,()=>G.robot&&G.robot.done],['Bright Harbor Energy','an energy or shelter sample',35,()=>G.samples.some(s=>/energy|shelter/.test(s.k.facet))],['Soft Touch Legs','a landing under 2 m/s',30,()=>G.landV<2],['Wide Sky Drones','a rare sample',50,()=>G.samples.some(s=>s.rare)]];
const Career={on:false,get s(){return SAVE.career||(SAVE.career=CAREER0())}};
const lv=id=>{if(!Career.on)return 0;const g=GEAR.find(q=>q.id===id),s=Career.s;return(g.t==='rover'?(s.rig[PILOTS[G.pilot].id]||{})[id]:s.gear[id])|0};
const lvx=(id,a)=>a[lv(id)],hired=id=>Career.on&&!!Career.s.hires[id];
const standing=(s=Career.s)=>Math.floor(s.sci/100+s.earned/25),tierOf=p=>TIERS.filter(t=>p>=t[0]).length-1,open=w=>!Career.on||standing()>=w.need;
const rivalNow=(r,n)=>Math.min(r[4],r[2]+r[3]*n),rank=()=>1+RIVALS.filter(r=>rivalNow(r,Career.s.n)>standing()).length;
// in a galaxy nobody lands, so only wishes that can come true there are offered
const offers=w=>{const n=Career.s.n,P=w&&w.gal?PARTNERS.filter(p=>/chem|photo|energy/.test(p[1])):PARTNERS,a=(n*2)%P.length;return[P[a],P[(a+1)%P.length]]};
function fit(){const P=PILOTS[G.pilot];Rover.stat={v:P.v*lvx('eng',[1,1.08,1.16,1.25]),ac:P.ac*lvx('eng',[1,1.1,1.2,1.35]),grip:P.grip*lvx('whl',[1,1.12,1.25,1.4]),k:11.5,c:3.1,wr:P.wr,tough:(P.tough||1)*lvx('sus',[1,.7,.45,.25])};G.rack=P.rack+lv('rack');G.max=P.pow+lvx('bat',[0,45,90,150]);Rover.hp=1}
function payday(){const s=Career.s,L=[],add=(t,v)=>{v=Math.round(v);if(v)L.push([t,v])},p0=standing(),r0=rank();
 add(TIERS[s.tier][1]+' grant',TIERS[s.tier][2]);add(`Mission, ${num(G.sci)} points`,G.sci/28);if(G.partner&&G.partner[3]())add(G.partner[0],G.partner[2]);if(G.fitQ)add(['','A fair site for the question','A good site for the question','The best site for the question'][G.fitQ],[0,5,15,30][G.fitQ]);
 const c=Colony.season();if(c)add('Trade with your settlements',c);
 const sum=L.reduce((a,l)=>a+l[1],0);s.cash+=sum;s.earned+=sum;s.sci+=G.sci;s.n++;const p=standing(),t=Math.max(s.tier,tierOf(p)),won=!s.first&&rank()===1;if(won)s.first=1;
 const news=ALL.filter(w=>w.need>p0&&w.need<=p);const up=t>s.tier;s.tier=t;G.partner=null;save();return{L,sum,dp:p-p0,up,won,news,rose:rank()<r0}}
