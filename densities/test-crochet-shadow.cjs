const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const env={self:{postMessage(){}},console,performance};vm.createContext(env);
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
vm.runInContext(['crochet-confluence-native.js','crochet-shadow-inputs.js','crochet-shadow-room.js','crochet-confluence-core.js','crochet-shadow-core.js'].map(read).join('\n')+'\nself.C=CrochetConfluence;self.E=CrochetEncounter;self.L=LivingConfluence;self.K=ShadowInputs;',env);
const {C,E,L,K}=env.self;
const cases=process.argv[2]?[[process.argv[2],Number(process.argv[3]||12),Number(process.argv[4]||100),Number(process.argv[5]||12),Number(process.argv[6]??127)]]:[['e1c0665f2b2a0431e86c9cde',12,100,12,127],['e1c0665f2b2a0431e86c9cde',12,100,1,127],['e1c0665f2b2a0431e86c9cde',12,100,12,0],['58b964430d3c530555fcb68f',12,30,6,127],['c0023fc7dd194908b018acfa',1,1,3,127]];
let results=[];
for(const [seed,n,rounds,cycles,mask] of cases){
 const r=L.run(seed,n,rounds,cycles,mask),ids=new Set(),vectors=new Set();
 const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
 const checkK=(k,base,native)=>{assert.equal(k.vector.length,7);assert(!ids.has(k.sequence));ids.add(k.sequence);vectors.add(k.vector.join(','));same(k.vector,K.vector(k.room,k.measured));same(native,K.encode(base,k.vector,mask));assert.equal(k.mask,mask)};
 for(const room of r.rooms){
  const t=room.trace;assert.equal(t.events.filter(e=>e.mandatory).length,12);assert.equal(new Set(t.events.filter(e=>e.mandatory).map(e=>e.who)).size,12);
  const ordered=t.events.concat(t.invitations).sort((a,b)=>a.K.sequence-b.K.sequence),prior=new Map();
  for(const e of ordered){
   assert(prior.get(e.who)!=='withdrawn','revived a withdrawn agent');
   if(!('mandatory' in e))assert.equal(prior.get(e.who),'waiting');
   else if(!e.mandatory)assert.equal(prior.get(e.who),'ready');
   checkK(e.K,e.baseInput,e.nativeInput);if(e.afterK)checkK(e.afterK,e.afterBaseInput,e.afterNativeInput);
   prior.set(e.who,e.status);
   if(e.after)assert(e.after.rounds<=rounds*e.cycle);
  }
  const ss=E.replay(t.events,t.events.length,t.limits);assert.equal(ss.count,t.final.count);assert(ss.rings.length-1<=rounds*cycles);
 }
 assert.equal(ids.size,r.K.count);assert.equal(vectors.size,r.K.distinct);
 let prev=0;for(let j=0;j<r.frames.length;j++){
  const v=L.stateAt(r,j);assert(v.contactCount>=prev);prev=v.contactCount;
  // Every endpoint remains present and at the measured contact distance after
  // later native growth. Rebuild only rooms referred to by contact endpoints.
  const meshes=new Map();for(const c of v.contacts)for(const e of [c.a,c.b])if(!meshes.has(e.room))meshes.set(e.room,L.viewMesh(r,e.room,v));
  for(const c of v.contacts){let a=meshes.get(c.a.room).nodes[c.a.loop],b=meshes.get(c.b.room).nodes[c.b.loop];assert(a&&b);assert(Math.abs(Math.sqrt(C.dist2(C.add(a.v,v.positions[c.a.room]),C.add(b.v,v.positions[c.b.room])))-c.distance)<1e-7)}
 }
 const end=r.frames.at(-1);assert.equal(end.cycleRank,r.plan.contacts.length-r.plan.nonempty+r.plan.groups.length);
 assert.equal(r.plan.groups.length,r.plan.nonempty?1:0);
 console.log(JSON.stringify({seed,n,rounds,cycles,mask,actualCycles:r.cyclesCompleted,initialLoops:r.initialLoops,finalLoops:r.totalLoops,roundsCompleted:r.totalRounds,afterContact:r.postCreated,encounters:r.totalEncounters,K:r.K.count,distinctK:r.K.distinct,bindings:r.plan.contacts.length,cyclesGraph:end.cycleRank,frames:r.frames.length,people:end.people,checks:'passed'}));
 results.push(r);
 if(process.argv[2])fs.writeFileSync('shadow-sample.json',JSON.stringify(r));
}
if(results.length>1){assert.notEqual(results[0].totalLoops,results[1].totalLoops,'cycle ceiling did not change result');assert.notEqual(results[0].totalLoops,results[2].totalLoops,'K switch did not change result')}
