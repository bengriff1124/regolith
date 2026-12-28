// ===== The crew: four people fly every mission, and everybody can do everybody's work, as on real flights (docs/SCIENCE.md) =====
// Two go down in the lander, and one of them drives. The other two stay in orbit with the ship. What a person is best at counts while they are on the ground.
const CREW=[
 {id:'soren',n:'Soren Lindqvist',job:'Commander and engineer',does:'Leads the crew and answers for everyone’s safety.',best:'Looks after the rover: knocks do 30% less damage.'},
 {id:'rafi',n:'Rafi Castellanos',job:'Pilot',does:'Flew test planes, and now flies the ship and the lander.',best:'Flies the lander: 25% more points for landing and for holding the course back up.'},
 {id:'wren',n:'Wren Adeyemi',job:'Mission specialist, geologist',does:'Reads rocks like a history book.',best:'Picks the best pieces: 10% more science from every sample.'},
 {id:'mei',n:'Mei Tanaka',job:'Mission specialist, doctor and biologist',does:'Keeps the crew healthy and looks for signs of life.',best:'Keeps samples clean: 15% more science from water and chemistry.'}];
const who=id=>CREW.find(c=>c.id===id),first=c=>c.n.split(' ')[0];
// CapCom, short for capsule communicator: the one voice from Earth that talks to the crew
const CAPCOM={id:'nikhil',n:'Nikhil Barua'};
const Team={
 get duo(){const d=SAVE.duo;return Array.isArray(d)&&d.length===2&&d[0]!==d[1]&&d.every(who)?d:SAVE.duo=[['wren','soren'],['soren','wren'],['rafi','wren'],['mei','soren']][G.pilot|0]}, // [who drives, who finds the way]
 get up(){return CREW.filter(c=>!this.duo.includes(c.id))},
 // puts a person on a seat; whoever sat there takes the old seat, or stays on the ship
 seat(id,i){const d=[...this.duo],o=d.indexOf(id);if(o===i)return;if(o>=0)d[o]=d[i];d[i]=id;SAVE.duo=d;save()},
 has(id){return this.duo.includes(id)},
 sci(k){return(this.has('wren')?1.1:1)*(this.has('mei')&&/water|chem/.test(k.facet)?1.15:1)},
 tough(){return this.has('soren')?.7:1},
 fly(){return this.has('rafi')?1.25:1},
 // Who talks to you: CapCom near Earth and on the Moon. From farther away radio takes minutes or years, so the crew up on the ship does it
 voice(){const w=G.w,near=!w||w.id==='moon'||G.mode==='entry'||G.mode==='climb'&&fly&&fly.E||!/^(climb|land|drive|drone|drill|survey|card|cam|radar|pause)$/.test(G.mode);return near?CAPCOM:this.up[0]}};
// Which rover suits a world best, and why
const SUITS={moon:['skipper','The pull is weak there, so it flies long jumps.'],mars:['mule','Its big wheels grip the loose sand.'],titan:['lantern','Little sunlight gets through the haze, and its nuclear battery needs none.'],europa:['lantern','Sunlight is 27 times weaker there, and its nuclear battery needs none.'],venus:['skipper','Time is short in that heat, and it is the fastest.'],
 prox:['pebble','Nobody has ever been there, so every sample counts.'],trap:['pebble','Nobody has ever been there, so every sample counts.'],lhs:['mule','The pull is strong there, and it takes hard knocks well.']};
const suits=w=>{if(w.gal)return'Nobody lands here, so all four stay on the ship.';const s=SUITS[w.id],r=RIGS.find(q=>q.id===s[0]);return`${r===RIGS[G.pilot]?`${r.n} is a good choice.`:`${r.n} would suit it even better.`} ${s[1]}`};
