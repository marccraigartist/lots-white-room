/* node test-crochet-confluence.cjs, or supply a seed, rooms, rounds. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const env={self:{postMessage(){}},console,performance};vm.createContext(env);
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
vm.runInContext(read('crochet-confluence-native.js')+'\n'+read('crochet-confluence-room.js')+'\n'+read('crochet-confluence-core.js')+'\nself.C=CrochetConfluence;self.E=CrochetEncounter;',env);
const {C,E}=env.self;
const cases=process.argv[2]?[[process.argv[2],Number(process.argv[3]||12),Number(process.argv[4]||30)]]:[['e1c0665f2b2a0431e86c9cde',12,30],['e1c0665f2b2a0431e86c9cde',12,100],['58b964430d3c530555fcb68f',12,30],['e1c0665f2b2a0431e86c9cde',4,100],['c0023fc7dd194908b018acfa',1,1]];
const arr=v=>Array.from(v);
for(const [seed,n,rounds] of cases){
 const r=C.run(seed,n,rounds),meshes=[];
 assert.equal(r.rooms.length,n);assert.equal(new Set(r.rooms.map(r=>r.seed)).size,n);
 for(const room of r.rooms){
  const t=room.trace;assert.equal(t.events.filter(e=>e.mandatory).length,12);
  assert.equal(new Set(t.events.filter(e=>e.mandatory).map(e=>e.who)).size,12);
  const s=E.replay(t.events,t.events.length,t.limits);assert.equal(s.count,t.final.count);assert(t.final.rounds<=rounds);
  meshes.push(C.mesh(s,room.pose));
 }
 const plan=r.plan;assert.equal(plan.nonempty,meshes.filter(m=>m.nodes.length).length);assert.equal(plan.steps.length,Math.max(0,plan.nonempty-1));
 let known=new Set();let previous=plan.initial;
 for(const step of plan.steps){
  assert.equal(JSON.stringify(step.before),JSON.stringify(previous));previous=step.after;
  assert.equal(step.groupsBefore.length-step.groupsAfter.length,1);
  assert(step.contacts.length>0);
  const nearest=C.closest(step.groupsBefore,meshes,step.before);assert(Math.abs(Math.sqrt(nearest.d2)-step.closestDistanceBefore)<1e-7);
  for(const c of step.contacts){
   assert(c.a.room!==c.b.room);assert(c.distance<=C.TOUCH+C.EPS);
   const a=C.add(meshes[c.a.room].nodes[c.a.loop].v,step.after[c.a.room]);
   const b=C.add(meshes[c.b.room].nodes[c.b.loop].v,step.after[c.b.room]);
   assert(Math.abs(Math.sqrt(C.dist2(a,b))-c.distance)<1e-8);
   const key=[c.a.room,c.a.loop,c.b.room,c.b.loop].join(':');assert(!known.has(key));known.add(key);
  }
  // Earlier stitches of a common merged cluster remain rigidly connected.
  for(const old of plan.contacts.filter(c=>known.has([c.a.room,c.a.loop,c.b.room,c.b.loop].join(':')))){
   const a=C.add(meshes[old.a.room].nodes[old.a.loop].v,step.after[old.a.room]);
   const b=C.add(meshes[old.b.room].nodes[old.b.loop].v,step.after[old.b.room]);
   assert(Math.sqrt(C.dist2(a,b))<=C.TOUCH+1e-6,'a previous binding separated');
  }
 }
 if(plan.nonempty)assert.equal(plan.groups.length,1);else assert.equal(plan.groups.length,0);
 assert.equal(plan.contacts.length,known.size);
 const final=C.stateAt(r,r.growthFrames+12*plan.steps.length);
 assert.equal(JSON.stringify(final.positions),JSON.stringify(plan.positions));
 console.log(JSON.stringify({seed,n,rounds,totalLOTS:r.totalLOTS,loops:r.totalLoops,actualRounds:r.totalRounds,encounters:r.totalEncounters,roomsWithSculptures:plan.nonempty,merges:plan.steps.length,contacts:plan.contacts.length,finalClusters:plan.groups.length,checks:'passed'}));
 if(process.argv[2])fs.writeFileSync('confluence-sample.json',JSON.stringify(r));
}
