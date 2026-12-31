const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const env={self:{postMessage(){}},console,performance};vm.createContext(env);
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
vm.runInContext(['crochet-confluence-native.js','crochet-organic-geometry.js','crochet-organic-inputs.js','crochet-organic-room.js','crochet-confluence-core.js','crochet-organic-core.js'].map(read).join('\n')+'\nself.C=CrochetConfluence;self.E=CrochetEncounter;self.L=LivingConfluence;self.K=ShadowInputs;self.G=OrganicGeometry;self.execute=execute;self.artist=artist;',env);
const {C,E,L,K,G,execute,artist}=env.self;
const cases=process.argv[2]?[[process.argv[2],Number(process.argv[3]||12),Number(process.argv[4]||100),Number(process.argv[5]||12),Number(process.argv[6]??127)]]:[['e1c0665f2b2a0431e86c9cde',12,100,12,127],['e1c0665f2b2a0431e86c9cde',12,100,1,127],['e1c0665f2b2a0431e86c9cde',12,100,12,0],['58b964430d3c530555fcb68f',12,30,6,127],['c0023fc7dd194908b018acfa',1,1,3,127]];
let results=[];
for(const [seed,n,rounds,cycles,mask] of cases){
 const r=L.run(seed,n,rounds,cycles,mask),ids=new Set(),vectors=new Set();
 const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
 const checkK=(k,base,native)=>{assert.equal(k.vector.length,7);assert(!ids.has(k.sequence));ids.add(k.sequence);vectors.add(k.vector.join(','));same(k.vector,K.vector(k.room,k.measured));same(native,K.encode(base,k.vector,mask));assert.equal(k.mask,mask)};
 for(const room of r.rooms){
  const t=room.trace;let material=0;
  for(const e of t.events){
   if(!e.geometry){assert(!e.edits.some(x=>['start','dc','inc','dec'].includes(x.op)));continue;}
   material++;assert(G.valid(e.geometry.shape));assert(G.valid(e.geometry.peerShape));assert.equal(e.geometry.selections.length,6);
   for(let i=0;i<6;i++){
    const sel=e.geometry.selections[i];assert.equal(sel.choice,e.geometry.shape[i]);assert.equal(sel.alternatives.length,5);
    const goal=artist(parseInt(room.seed.slice(e.who*2,e.who*2+2),16),e.who).goal;
    const maker=execute(sel.beforeTape,sel.input),trials=Array.from({length:5},(_,k)=>{
      const inp=sel.input.slice();inp[6]^=k;inp[7]^=maker.stream[k%maker.stream.length];
      const trial=execute(maker.next,inp),v=trial.r.concat(trial.stream,trial.next).slice(0,20);
      const judge=execute(sel.beforeTape,[...v.slice(0,4),goal,e.peerMessage,(e.pass-1)&255,k]);
      const score=(judge.r[maker.r[3]%8]^judge.stream.at(-1))&255;
      same(sel.alternatives[k],{action:String(k-2),score,registers:v.slice(0,8)});return {score,next:trial.next,k};
    });
    const best=trials.reduce((a,b)=>a.score<=b.score?a:b);assert.equal(best.k-2,sel.choice);same(best.next,sel.afterTape);
    if(i) same(e.geometry.selections[i-1].afterTape,sel.beforeTape);
   }
   for(const edit of e.edits)if(['start','dc','inc','dec'].includes(edit.op)){same(edit.shape,e.geometry.shape);same(edit.peerShape,e.geometry.peerShape)}
  }
  assert.equal(t.events.filter(e=>e.mandatory).length,12);assert.equal(new Set(t.events.filter(e=>e.mandatory).map(e=>e.who)).size,12);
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
 let prev=0,priorMeshes=new Map();let previousContactCount=0;for(let j=0;j<r.frames.length;j++){
  const v=L.stateAt(r,j);assert(v.contactCount>=prev);prev=v.contactCount;
  // Every endpoint remains present and at the measured contact distance after
  // later native growth. Rebuild only rooms referred to by contact endpoints.
  const meshes=new Map();for(const c of v.contacts)for(const e of [c.a,c.b])if(!meshes.has(e.room))meshes.set(e.room,L.viewMesh(r,e.room,v));
  // Persist every surviving protected geometric prefix; a new round does
  // not move old material. Frogging can replace only unbound suffixes.
  for(const [room,m] of meshes){const old=priorMeshes.get(room);if(old){
   const protectedCount=r.plan.contacts.slice(0,previousContactCount).filter(c=>c.a.room===room||c.b.room===room).reduce((max,c)=>Math.max(max,c.a.room===room?c.a.loop+1:c.b.loop+1),0);
   for(let i=0;i<Math.min(protectedCount,old.nodes.length,m.nodes.length);i++)same(old.nodes[i].v,m.nodes[i].v);
  }priorMeshes.set(room,m);for(const p of m.nodes){assert(p.v.every(Number.isFinite));assert(p.parents.every(id=>id<p.id&&m.nodes[id]));}}
  for(const c of v.contacts){let a=meshes.get(c.a.room).nodes[c.a.loop],b=meshes.get(c.b.room).nodes[c.b.loop];assert(a&&b);assert(Math.abs(Math.sqrt(C.dist2(C.add(a.v,v.positions[c.a.room]),C.add(b.v,v.positions[c.b.room])))-c.distance)<1e-7)}
  previousContactCount=v.contactCount;
 }
 // Controlled geometry-only ablation: same stitches, only one signed
 // control neutralised. Every geometric freedom must demonstrably move
 // material in the main 12-room test, including peer response.
 const influences=Array(6).fill(0);
 for(const room of r.rooms){
  const state=E.replay(room.trace.events,room.trace.events.length,room.trace.limits),base=G.mesh(state,room.pose);
  for(let axis=0;axis<6;axis++){
   const clone=structuredClone(state);
   for(const row of clone.rings.concat([clone.partial]))for(const p of row)p.shape[axis]=0;
   const modified=G.mesh(clone,room.pose);
   assert.equal(modified.nodes.length,base.nodes.length);
   for(let i=0;i<base.nodes.length;i++){
    same(modified.nodes[i].parents,base.nodes[i].parents);
    influences[axis]=Math.max(influences[axis],Math.sqrt(C.dist2(modified.nodes[i].v,base.nodes[i].v)));
   }
  }
 }
 if(n===12&&rounds===100&&cycles===12&&mask===127)assert(influences.every(x=>x>1e-6),'a geometry freedom did not affect this run');
 const end=r.frames.at(-1);assert.equal(end.cycleRank,r.plan.contacts.length-r.plan.nonempty+r.plan.groups.length);
 assert.equal(r.plan.groups.length,r.plan.nonempty?1:0);
 console.log(JSON.stringify({seed,n,rounds,cycles,mask,actualCycles:r.cyclesCompleted,initialLoops:r.initialLoops,finalLoops:r.totalLoops,roundsCompleted:r.totalRounds,afterContact:r.postCreated,encounters:r.totalEncounters,K:r.K.count,distinctK:r.K.distinct,bindings:r.plan.contacts.length,cyclesGraph:end.cycleRank,frames:r.frames.length,people:end.people,geometryAblation:influences.map(x=>Number(x.toFixed(4))),checks:'passed'}));
 results.push(r);
 if(process.argv[2])fs.writeFileSync('organic-sample.json',JSON.stringify(r));
}
if(results.length>1){assert.notEqual(results[0].totalLoops,results[1].totalLoops,'cycle ceiling did not change result');assert.notEqual(results[0].totalLoops,results[2].totalLoops,'K switch did not change result')}
