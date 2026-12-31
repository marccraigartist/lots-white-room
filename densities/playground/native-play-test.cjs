const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const dir=__dirname;
const context=(files)=>{let c=vm.createContext({self:{},TextEncoder,postMessage(){},importScripts(){vm.runInContext(fs.readFileSync(path.join(dir,'../create.js'),'utf8'),c)}});for(let f of files)vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c);return c};
const original=context(['play-engine.js','model.js']),c=context(['actor-engine.js','model.js','actor-geometry.js','actor-decisions.js','faithful-export.js']);
const F=c.FaithfulPlay,M=c.PlayModel,D=c.PlayDecisions;
const seeds=['00112233445566778899aabb','0123456789abcdef01234567','fedcba9876543210abcdef12','123456789012345678901234','aaaaaaaaaaaaaaaaaaaaaaaa','bbbbbbbbbbbbbbbbbbbbbbbb'];
const results=[],sections=[],graphs=[],parts=[];let globalFrame,edgeChecks=0,ballots=0,executions=0,roleTotals={},nativeDifferences=0,allGlyphs=new Set(),first;
for(let seed of seeds){
 let old=original.PlayEngine.simulate(seed,24),r=c.PlayEngine.simulate(seed,24),{terminal,...rest}=r;
 assert.equal(JSON.stringify(rest),JSON.stringify(old),'Growth receipt changed');
 let g=M.graph(r);assert.equal(JSON.stringify(g),JSON.stringify(original.PlayModel.graph(old)));
 let before=JSON.stringify(g);
 for(let p of [0,1,2,3,4,5]){
  let frame=F.frame(g,p),s=F.section(g,p,seed),local=F.union([s],[g]);
  let ledger=D.choose(local,frame,r),audit=D.audit(local,frame,r,ledger),body=F.body(local,frame,ledger),geom=F.audit(local,body,frame);
  assert(audit.valid&&geom.valid);assert.equal(body.covered,g.edges.length);assert.equal(geom.rectangleErrors,0);
  assert(body.runRecords.every(q=>q.role===ledger.records[q.id].role));
  for(let rec of ledger.records){assert(rec.menu.includes(rec.role));for(let v of rec.votes){assert(rec.owners.includes(v.actor));assert(!terminal[v.actor].stopped)}}
  for(let rec of body.rectanglesClad){assert(ledger.records.find(x=>x.id===rec.decision)?.role!=='frame')}
  // Different terminal tapes on same graph can change the native ballots; not a mandatory change in geometry.
  if(p===0){let altered=JSON.parse(JSON.stringify(r));for(let a of altered.terminal){a.tape[0]^=173;a.tape[4]^=37}let other=D.choose(local,frame,altered);nativeDifferences+=ledger.records.filter((q,i)=>q.role!==other.records[i].role).length;assert.equal(JSON.stringify(g),before)}
  if(!first)first={seed,frame,local,r,ledger,body};
  edgeChecks+=geom.covered;ballots+=audit.ballots;executions+=audit.executions;for(let j of ledger.glyphs)allGlyphs.add(j);for(let [k,n] of Object.entries(body.roles))roleTotals[k]=(roleTotals[k]||0)+n;
  results.push({seed,p,edges:geom.covered,native:audit,roles:body.roles});
 }
 assert.equal(JSON.stringify(g),before);
 if(!globalFrame)globalFrame=F.frame(g,0);let earlier=parts.map(p=>JSON.stringify(p)),s=F.section(g,globalFrame.projection,seed,sections),local=F.union([s],[g]),ledger=D.choose(local,globalFrame,r),b=F.body(local,globalFrame,ledger);assert(F.audit(local,b,globalFrame).valid);
 if(sections.length)assert.deepEqual(Array.from(sections.at(-1).exit4),Array.from(s.entry4));sections.push(s);graphs.push(g);parts.push(b);assert.deepEqual(parts.slice(0,-1).map(p=>JSON.stringify(p)),earlier);
 console.log(seed,'roles',JSON.stringify(b.roles));
}
// Tampered decision ledger must fail. Native score can change assignment, not source.
let tampered=JSON.parse(JSON.stringify(first.ledger)),ix=tampered.records.findIndex(x=>x.menu.length>1);tampered.records[ix].role=tampered.records[ix].menu.find(x=>x!==tampered.records[ix].role);assert(!D.audit(first.local,first.frame,first.r,tampered).valid);assert(nativeDifferences>0);
let union=F.union(sections,graphs),combined=F.combine(parts);assert.equal(combined.covered,union.sourceEdges);
let glb=Buffer.from(c.FaithfulGLB.glb(first.body,first.frame,false));assert.equal(glb.readUInt32LE(0),0x46546c67);assert.equal(glb.readUInt32LE(8),glb.length);
let report={passed:true,configurations:results.length,unchangedGrowthReceipts:seeds.length,edgeChecks,ballots,executions,roleTotals,nativeDifferences,distinctGlyphs:allGlyphs.size,tamperingRejected:true,exactSeams:sections.length-1,joinedSourceEdges:union.sourceEdges,glbBytes:glb.length,results,scope:'Computational audit only. Not playground safety, formal Lean proof, or proof of a Langlands correspondence.'};fs.writeFileSync(path.join(dir,'native-play-test-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,results:undefined}));
