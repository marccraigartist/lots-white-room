const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const env={self:{postMessage(){}},console,performance};vm.createContext(env);
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
vm.runInContext(['crochet-confluence-native.js','crochet-living-room.js','crochet-confluence-core.js','crochet-living-core.js'].map(read).join('\n')+'\nself.C=CrochetConfluence;self.E=CrochetEncounter;self.L=LivingConfluence;',env);
const {C,E,L}=env.self;
const cases=process.argv[2]?[[process.argv[2],Number(process.argv[3]||12),Number(process.argv[4]||30)]]:[['e1c0665f2b2a0431e86c9cde',12,30],['e1c0665f2b2a0431e86c9cde',12,100],['58b964430d3c530555fcb68f',12,30],['c0023fc7dd194908b018acfa',1,1]];
for(const [seed,n,rounds] of cases){
 const r=L.run(seed,n,rounds);assert.equal(r.rooms.length,n);
 for(const room of r.rooms){
  let t=room.trace, prior=new Map();
  assert.equal(t.events.filter(e=>e.mandatory).length,12);
  assert.equal(new Set(t.events.filter(e=>e.mandatory).map(e=>e.who)).size,12);
  for(const e of t.events){if(!e.mandatory)assert.equal(prior.get(e.who),true,'revived withdrawn LOTS');prior.set(e.who,e.return);if(e.external)assert.equal(e.nativeInput[1],e.external.message)}
  const s=E.replay(t.events,t.events.length,t.limits);assert.equal(s.count,t.final.count);assert(t.final.rounds<=rounds);
 }
 let seen=new Set(),prev=0,postCreated=0,postEncounters=0,prevCounts=Array(n).fill(0);
 for(let j=0;j<r.frames.length;j++){
  const v=L.stateAt(r,j);assert(v.contactCount>=prev);
  // Verify exact geometry at birth and throughout growth (not merely on the final frame).
  const meshes=r.rooms.map((_,i)=>L.viewMesh(r,i,v));
  for(const c of v.contacts){
   const a=meshes[c.a.room].nodes[c.a.loop],b=meshes[c.b.room].nodes[c.b.loop];assert(a&&b,'bound stitch disappeared');
   const distance=Math.sqrt(C.dist2(C.add(a.v,v.positions[c.a.room]),C.add(b.v,v.positions[c.b.room])));
   assert(distance<=C.TOUCH+C.EPS,'binding separated');
   assert(Math.abs(distance-c.distance)<1e-7,'binding stretched');
   if(c.frame===j){const k=[c.a.room,c.a.loop,c.b.room,c.b.loop].join(':');assert(!seen.has(k));seen.add(k);}
  }
  if(j>0){
   const prior=L.stateAt(r,j-1),bound=new Set(prior.contacts.flatMap(c=>[c.a.room,c.b.room]));
   for(let i=0;i<n;i++)for(const e of r.rooms[i].trace.events.slice(prevCounts[i],v.counts[i]))if(bound.has(i)){
    postEncounters++;postCreated+=e.edits.reduce((t,e)=>t+(e.op==='start'?e.n:e.op==='inc'?2:['dc','dec'].includes(e.op)?1:0),0);
    assert(e.external,'missing cross-room input');
    assert(prior.contacts.some(c=>c.a.room===i&&c.b.room===e.external.room||c.b.room===i&&c.a.room===e.external.room),'message crossed unbound boundary');
   }
  }
  prev=v.contactCount;prevCounts=v.counts;
 }
 assert.equal(seen.size,r.plan.contacts.length);assert.equal(postCreated,r.postCreated);assert.equal(postEncounters,r.postEncounters);
 assert.equal(r.plan.groups.length,r.plan.nonempty?1:0);
 if(n===12&&rounds===100&&seed==='e1c0665f2b2a0431e86c9cde')assert(r.postCreated>1000&&r.postEncounters>0);
 console.log(JSON.stringify({seed,n,rounds,initialLoops:r.initialLoops,first:r.firstContact,finalLoops:r.totalLoops,roundsCompleted:r.totalRounds,afterContactStitches:r.postCreated,afterContactEncounters:r.postEncounters,afterContactWorking:r.postWorkingEncounters,bindings:r.plan.contacts.length,components:r.plan.groups.length,roomsWithSculptures:r.plan.nonempty,frames:r.frames.length,checks:'passed'}));
 if(process.argv[2])fs.writeFileSync('living-sample.json',JSON.stringify(r));
}
