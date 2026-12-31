/* WHITE ROOM — autonomous material. Data: Vieira et al. Materials 15 (2022) 4324.
   Original LOTS47 interpreter and 12 numerical Langlands adapters are reused unchanged. */
importScripts('create.js','tree12.js');
(()=>{
const SOURCE='https://doi.org/10.3390/ma15124324';
const RULES=['Half sum ρ','Real character','Complex character','Rotation','Holomorphic exponent','Conjugate exponent','Isobaric rank','Satake shift','Infinitesimal shift','Euler polynomial','Tensor products','Local power'];
const LINES=[782,794,796,798,830,832,4050,4055,4058,4081,4083,4085];
const STOCK=[];
function stock(kind,p,A,B){
 for(const [i,v] of [A,B].entries()) STOCK.push({id:STOCK.length,stock:i?'B':'A',kind,p,t:v[0],sd:v[1],bulk:v[2],por:v[3],mass:i?167:169,hf:kind==='Plain'?100:p===28?(kind==='Deco'?(i?87:89):(i?88:91)):null});
}
stock('Plain',0,[102,1,601,892],[112,2,671,903]);
stock('Deco',24,[100,1,589,890],[117,2,700,907]);
stock('Deco',28,[101,2,599,892],[111,1,662,902]);
stock('Deco',32,[102,1,601,892],[110,2,660,902]);
stock('Micro',24,[152,13,898,928],[209,19,1249,948]);
stock('Micro',28,[203,14,1201,946],[258,21,1544,958]);
stock('Micro',32,[252,10,1488,956],[270,18,1614,960]);
const MAX_PLY=8,MAX_ROUNDS=12,MAX_CANDIDATES=156;
const validByte=x=>Number.isInteger(x)&&x>=0&&x<=255;
const invariant=(test,why)=>{if(!test)throw Error('Invariant: '+why)};
const clampByte=x=>Math.max(0,Math.min(255,Math.round(x)));
function assess(layers){
 invariant(layers.length>=1&&layers.length<=MAX_PLY,'ply bounds');
 let mass=0,t=0,voidN=0,sd=0;
 for(const id of layers){
  invariant(Number.isInteger(id)&&id>=0&&id<STOCK.length,'stock identifier');
  const s=STOCK[id];
  mass+=s.mass;t+=s.t;voidN+=s.t*s.por;sd+=s.sd;
 }
 invariant(mass>0&&t>0&&voidN>=0&&voidN<=1000*t,'mass / apparent volume');
 return {mass,t,voidN,sd,bulk:Math.round(t*1000/mass),por:Math.round(voidN/t),faceHF:STOCK[layers[0]].hf};
}
// Signed weights are private, evolved programme outputs. The observer never supplies a winner score.
function metrics(p){return [Math.round(p.mass*255/1352),Math.round(p.t*255/2160),Math.round(p.voidN*255/2160000),Math.round(p.por*255/1000),Math.min(255,Math.round(p.bulk*255/1700)),p.faceHF===null?0:Math.round((p.faceHF-87)*255/13),p.faceHF===null?0:255]}
function utility(p,weights){return metrics(p).reduce((a,v,i)=>a+(i===5&&p.faceHF===null?0:v*weights[i]),0)}
function dominates(a,b){return a.mass<=b.mass&&a.voidN>=b.voidN&&(a.mass<b.mass||a.voidN>b.voidN)}
function frontier(archive){return archive.filter(a=>!archive.some(b=>dominates(b,a))).map(x=>x.id)}
function run(seed){
 invariant(/^[0-9a-f]{24}$/.test(seed),'seed');
 const deck=Deal12.order(seed);invariant(new Set(deck).size===12,'unique 12 K');
 const agents=seed.match(/../g).map((s,i)=>{let a=artist(parseInt(s,16),i);a.tape=bootstrap(a);return {a,i,k:deck[i],mail:a.memory,active:true,contacts:0,weights:[],own:null,steps:0,glyphs:new Set(),vote:null,history:[],gift:null}});
 const archive=[],events=[],used=new Set();
 function vm(a,inputs){
  invariant(inputs.length===8&&inputs.every(validByte),'8 byte input');
  const r=execute(a.a.tape,inputs);
  invariant(r.r.every(validByte)&&r.next.every(validByte),'register / tape bytes');
  for(const step of r.steps)for(const op of step.path){invariant(op.g>=0&&op.g<47,'47 glyph register');a.glyphs.add(op.g);used.add(op.g)}
  a.steps+=r.steps.length;return r;
 }
 function offer(a,b,round,forced){
  const prior=a.a.memory;
  const K=Deal12.pulse(a.k,prior,b.memory,b.mail);
  const r=vm(a,[prior,b.memory,b.mail,clampByte(127.5*(1+K)),round,a.a.goal,a.own?.layers.length||0,a.i]);
  a.a.tape=r.next.slice();a.a.memory=crossWord(prior,r.r[2]);a.mail=r.stream.at(-1);
  a.a.goal=r.r[1];a.weights=r.r.slice(0,7).map(v=>v-128);
  const bytes=r.r.concat(r.stream,r.next),take=i=>bytes[i%bytes.length];
  // Create, mutate, inherit, or decline. No preferred ply count or stock.
  let action=take(6)%5,layers=[],parent=null;
  // Fibre offers are genuine outputs of the same executed LOTS program and K encounter.
  // A refusal leaves the previous accepted contribution intact.
  const giftOffered=(take(15)&7)!==0;
  const gift={lot:a.i,k:a.k,round,partner:b.i,count:24+take(16)%41,
    seed:((take(17)<<24)|(take(18)<<16)|(take(19)<<8)|take(20))>>>0,
    orientation:take(21),spread:take(22),curl:take(23),length:take(24),
    width:take(25),pattern:take(26),K};
  if(giftOffered)a.gift=gift;
  if(action!==0){
   const base=action===2?a.own:action===3?b.own:null;
   if(base){parent=base.id;layers=base.layers.slice();let op=take(7)%4,j=take(8)%layers.length;
    if(op===0&&layers.length<MAX_PLY)layers.splice(take(9)%(layers.length+1),0,take(10)%STOCK.length);
    else if(op===1&&layers.length>1)layers.splice(j,1);
    else if(op===2&&layers.length>1){let k=take(9)%layers.length;[layers[j],layers[k]]=[layers[k],layers[j]]}
    else layers[j]=take(10)%STOCK.length;
   }else{let n=1+take(4)%MAX_PLY;layers=Array.from({length:n},(_,i)=>take(11+i)%STOCK.length)}
   const p={id:archive.length,lot:a.i,round,parent,layers,genes:Array.from({length:16},(_,i)=>take(19+i)),...assess(layers)};
   // A second native execution assesses its own proposed object and may keep or discard it.
   const m=metrics(p),j=vm(a,[...m,a.a.memory]);a.a.tape=j.next.slice();
   if((j.r[7]&7)!==0){archive.push(p);a.own=p}
   else action=0;
  }
  a.contacts++;a.active=(take(5)&3)!==0;
  a.history.push({round,partner:b.i,forced,K,action:action===0?'declined':a.own?.id,active:a.active,gift:giftOffered?gift:null,weights:a.weights.slice(),before:prior,after:a.a.memory});
  return {lot:a.i,partner:b.i,round,forced,K,action:action===0?'declined':a.own?.id,active:a.active,gift:giftOffered?gift:null,potential:gift};
 }
 function snapshot(a){return {i:a.i,memory:a.a.memory,mail:a.mail,own:a.own}}
 function pair(i,j,round,forced){
  const a=agents[i],b=agents[j],aa=snapshot(a),bb=snapshot(b);
  events.push([offer(a,bb,round,forced),offer(b,aa,round,forced)]);
 }
 // One simultaneous encounter per participant in six disjoint pairs; all later encounters voluntary.
 const order=agents.map(a=>({i:a.i,key:vm(a,[a.a.memory,a.a.goal,a.i,a.k,0,0,0,0]).r[0]})).sort((a,b)=>a.key-b.key||a.i-b.i).map(a=>a.i);
 for(let i=0;i<12;i+=2)pair(order[i],order[i+1],0,true);
 for(let round=1;round<=MAX_ROUNDS&&archive.length<MAX_CANDIDATES-12;round++){
  const willing=[];
  for(const a of agents.filter(a=>a.active)){
   const p=vm(a,[a.a.memory,a.mail,a.a.goal,round,a.contacts,a.k,archive.length,a.i]);
   a.a.tape=p.next.slice();
   if((p.r[0]&3)===0){a.active=false;continue}
   willing.push({i:a.i,target:p.r[1]%12,key:p.r[2]});
  }
  if(willing.length<2)break;
  willing.sort((a,b)=>a.key-b.key||a.i-b.i);
  while(willing.length>1){
   const a=willing.shift();let j=willing.findIndex(b=>b.i===a.target);
   if(j<0)j=willing.findIndex(b=>b.target===a.i);
   if(j<0)j=0;
   pair(a.i,willing.splice(j,1)[0].i,round,false);
  }
 }
 // Evolved weights, not fixed objectives. Agents can abstain; no compulsory final object.
 for(const a of agents){
  if(!archive.length)continue;
  const r=vm(a,[a.a.memory,a.mail,a.a.goal,a.contacts,a.k,archive.length,0,a.i]);
  if((r.r[0]&3)===0)continue;
  const w=r.r.slice(1,8).map((x,i)=>x-128+a.weights[i]);
  a.weights=w;
  let best=archive[0];
  for(const c of archive)if(utility(c,w)>utility(best,w))best=c;
  a.vote=best.id;
 }
 const tally=archive.map(p=>agents.filter(a=>a.vote===p.id).length);
 const top=tally.length?Math.max(...tally):0,selected=top?tally.indexOf(top):null;
 // Independent matched random control: same proposal count, same ply counts, same stock alphabet.
 let rng=(parseInt(seed.slice(0,8),16)^0x5e7a2b91)>>>0;
 function unbiased(n){let x,limit=Math.floor(4294967296/n)*n;do{rng=(rng+0x6D2B79F5)>>>0;let z=rng;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);x=(z^(z>>>14))>>>0}while(x>=limit);return x%n}
 const control=archive.map(p=>{const layers=p.layers.map(()=>unbiased(STOCK.length));return {id:p.id,layers,...assess(layers)}});
 const f=frontier(archive),cf=frontier(control);
 // Fixed, transparent geometric decoder. These are digital fibre centre-lines,
 // not physical cellulose fibres or a prediction of hydrogen bonding or softness.
 const gifts=agents.map(a=>a.gift).filter(Boolean);
 function network(g,layer){
  let state=(g.seed^Math.imul(layer+1,0x9E3779B1))>>>0;
  function rnd(){state=(state+0x6D2B79F5)>>>0;let z=state;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);return ((z^(z>>>14))>>>0)/4294967296}
  return Array.from({length:g.count},(_,i)=>{
   const x=.07+.86*rnd(),y=.07+.86*rnd(),angle=g.orientation/255*Math.PI+(rnd()-.5)*(.3+g.spread/255*3.5);
   const length=.04+g.length/255*.10+rnd()*.04,dx=Math.cos(angle)*length,dy=Math.sin(angle)*length;
   const bend=(rnd()-.5)*g.curl/255*.10,clip=x=>Math.round(Math.max(0,Math.min(1,x))*10000);
   return {lot:g.lot,layer,i,width:1+g.width%4,points:[clip(x-dx/2),clip(y-dy/2),clip(x-dx*.15-Math.sin(angle)*bend),clip(y-dy*.15+Math.cos(angle)*bend),clip(x+dx*.15+Math.sin(angle)*bend),clip(y+dy*.15-Math.cos(angle)*bend),clip(x+dx/2),clip(y+dy/2)]};
  });
 }
 for(const pair of events)for(const e of pair)e.paths=network(e.potential,0);
 const web=Array.from({length:MAX_PLY},(_,layer)=>gifts.flatMap(g=>network(g,layer)));
 invariant(web.every(row=>row.length===gifts.reduce((n,g)=>n+g.count,0)&&row.every(f=>f.points.every(x=>Number.isInteger(x)&&x>=0&&x<=10000))),'digital fibre count and coordinates');

 invariant(events.filter(e=>e[0].forced).flat().map(x=>x.lot).sort((a,b)=>a-b).join(',')==='0,1,2,3,4,5,6,7,8,9,10,11','one compulsory participation each');
 invariant(control.length===archive.length&&control.every((c,i)=>c.layers.length===archive[i].layers.length),'matched control');
 invariant(archive.every(p=>JSON.stringify(assess(p.layers))===JSON.stringify({mass:p.mass,t:p.t,voidN:p.voidN,sd:p.sd,bulk:p.bulk,por:p.por,faceHF:p.faceHF})),'exact material replay');
 return {seed,gifts,web,stock:STOCK,rules:RULES,lines:LINES,source:SOURCE,archive,events,tally,selected,frontier:f,control,controlFrontier:cf,glyphs:Array.from(used).sort((a,b)=>a-b).map(i=>language.names[i]),agents:agents.map(a=>({lot:a.i,k:a.k,contacts:a.contacts,weights:a.weights,vote:a.vote,memory:a.a.memory,steps:a.steps,glyphs:Array.from(a.glyphs).map(i=>language.names[i]),history:a.history,tape:a.a.tape}))};
}
self.onmessage=({data})=>{try{self.postMessage(run(data))}catch(e){self.postMessage({error:String(e)})}};
})();
