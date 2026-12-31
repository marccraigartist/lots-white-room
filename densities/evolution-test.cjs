const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
let result,ctx=vm.createContext({console,Math,postMessage:r=>result=r});ctx.self=ctx;ctx.importScripts=(...p)=>p.forEach(x=>vm.runInContext(fs.readFileSync(path.join(__dirname,x),'utf8'),ctx,{filename:x}));ctx.importScripts('evolution-knead.js');
function generation(seed,checkpoint=null){
 const start=Date.now();ctx.self.onmessage({data:{seed,checkpoint}});const r=result;
 assert.equal(r.audit.length,96);assert.equal(new Set(r.deck).size,12);
 assert.equal(r.audit.filter(x=>x.offered).length,r.tested);
 assert.equal(r.audit.filter(x=>x.controlScore!==null).length,r.tested);
 assert(r.score>=r.initial);assert(r.quality.valid);
 assert(r.tests.every(x=>x.held>=0&&x.held<=900&&x.paths.length===900));
 assert(r.hold.values.length===24&&r.fine.values.length===24);
 if(checkpoint){
  assert.equal(r.initial,checkpoint.score);assert.equal(r.generation,checkpoint.gen+1);assert.equal(r.history.length,checkpoint.history.length+1);
  assert.equal(r.total,checkpoint.total+r.tested);assert(r.controlScore>=checkpoint.controlScore);
  r.audit.slice(0,12).forEach((a,i)=>{assert.deepEqual(a.priorTape,checkpoint.people[i].tape);assert.equal(a.priorFeedback,checkpoint.people[i].feedback);assert.equal(a.inputs[5],a.priorFeedback)});
 }else assert(r.audit.slice(0,12).every((a,i)=>a.peer===((i+1)%12)+1));
 for(let i=12;i<96;i++){assert.deepEqual(r.audit[i].priorTape,r.audit[i-12].nextTape);assert.equal(r.audit[i].priorFeedback,r.audit[i-12].feedback);assert.equal(r.audit[i].inputs[5],r.audit[i].priorFeedback)}
 console.log(JSON.stringify({seed,generation:r.generation,ms:Date.now()-start,initial:r.initial,score:r.score,hold:r.hold.score,fine:r.fine.score,control:r.controlScore,controlHold:r.controlHold.score,controlFine:r.controlFine.score,offers:r.tested,glyphs:r.glyphs}));
 return JSON.parse(JSON.stringify(r.checkpoint));
}
let seed='00112233445566778899aabb',c=generation(seed),d=generation(seed,c),e=generation(seed,d);
assert.deepEqual(d,generation(seed,c));
let f=generation('a1b2c3d4e5f60718293a4b5c');generation(f.seed,f);
console.log('PASS: inheritance, replay, 12 distinct inputs, feedback, monotone incumbents, equal budgets, validation.');
