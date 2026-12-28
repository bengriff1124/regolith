// The land of every site as src/20_land.js makes it before erosion, for erode.py. node tools/art/land_base.cjs OUT_DIR [mars:0 ...]
// With LANDX=1 the baked file is used too, to check it.
// Writes OUT/ID_SITE.h (heights, float32), .a (the four soil marks, bytes) and base.json
const fs=require('fs'),path=require('path'),vm=require('vm'),src=path.join(__dirname,'../../src'),rd=f=>fs.readFileSync(path.join(src,f),'utf8');
const [out,...want]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const core=rd('10_core.js').split('\n').filter(l=>/^const (\$=id|rng=|hash2=|pick=|lerp)/.test(l)).join('\n');
const land=rd('20_land.js'),code=land.slice(land.indexOf('const Land='),land.indexOf('U.uMat=U.uMat'));
const box=(s)=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:box(),apply:()=>box(),construct:()=>box(),set:()=>true});
const ctx={console,document:{getElementById:()=>null},THREE:box(),R:box(),Soil:box(),Ground:box(),Sky:box(),Space:box(),sunFar:box(),Q:{tier:2},SAVE:{},G:{},setTimeout,Math,atob,Float32Array,Uint8Array,Int32Array};
ctx.U=new Proxy({},{get:(t,k)=>t[k]||(t[k]={value:{set(...a){this.v=a}}})});
vm.createContext(ctx);vm.runInContext([process.env.LANDX?fs.readFileSync(path.join(__dirname,'../../data/data_land.js'),'utf8'):'',core,rd('12_worlds.js'),rd('14_stars.js'),code,'globalThis.o={WORLDS,Land}'].join('\n'),ctx);
const {WORLDS,Land}=ctx.o,info={};
for(const w of WORLDS)if(w.sites&&!w.gal)w.sites.forEach((s,i)=>{const id=w.id+':'+i;if(want.length&&!want.includes(id))return;w.sunEl=s.sunEl||w.sunEl;const sd={},t=Date.now();Land.make(w,i,sd);
  const f=path.join(out,w.id+'_'+i);fs.writeFileSync(f+'.h',Buffer.from(Land.H.buffer));fs.writeFileSync(f+'.a',Buffer.from(Land.A.buffer));
  info[id]={lake:sd.lake,sunEl:w.sunEl,g:w.g,kind:w.kind,feat:sd.feat,n:s.n,ms:Date.now()-t}});
fs.writeFileSync(path.join(out,'base.json'),JSON.stringify(info,null,1));
