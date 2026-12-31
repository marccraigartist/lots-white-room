const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
let result,ctx=vm.createContext({Math,console,postMessage:r=>result=r});ctx.self=ctx;ctx.importScripts=(...p)=>p.forEach(x=>vm.runInContext(fs.readFileSync(path.join(__dirname,x),'utf8'),ctx,{filename:x}));ctx.importScripts('science-knead.js');
function run(seed,checkpoint=null){
 const start=Date.now();ctx.self.onmessage({data:{seed,checkpoint}});const r=result;
 assert.equal(r.reports.length,4);assert.equal(new Set(r.deck).size,12);
 for(let k=0;k<4;k++){
  let a=r.reports[k];assert.equal(a.audit.length,48);assert.equal(a.total,48*r.gen);
  assert(a.training.score>=0 && a.training.residual<1e-9);
  for(const x of [a.validation,a.fine,a.timeFine]){assert.equal(x.values.length,8);assert(x.values.every(v=>v>=0&&v<=1));assert(x.residual<1e-9)}
  if(checkpoint)assert(a.training.score>=checkpoint.arms[k].best.score);
  if(k===1)assert(a.audit.every(x=>x.K===null&&x.Kbyte===127));
  if(k===2)assert(a.audit.every(x=>x.priorFeedback===128&&x.feedback===128&&x.decision===0&&x.inputs[4]===128));
  if(k===3)assert(a.audit.every(x=>x.lot===null&&x.priorTape===undefined));
  if(k<3&&checkpoint)a.audit.slice(0,12).forEach((x,i)=>{assert.deepEqual(x.priorTape,checkpoint.arms[k].people[i].tape);assert.equal(x.priorFeedback,checkpoint.arms[k].people[i].feedback)});
 }
 assert(r.benchmark.newtonian&&r.benchmark.unyielded);
 console.log(JSON.stringify({seed,gen:r.gen,ms:Date.now()-start,arms:r.reports.map(x=>({train:x.training.score,val:x.validation.score,fine:x.fine.score,dt:x.dtDelta,grid:x.gridDelta,res:x.fine.residual,limiter:x.fine.limiter,changed:x.changed,glyphs:x.glyphs})),bench:r.benchmark}));
 return JSON.parse(JSON.stringify(r.checkpoint))
}
const seed='00112233445566778899aabb';let a=run(seed),b=run(seed,a);assert.deepEqual(b,run(seed,a));
let c=run('a1b2c3d4e5f60718293a4b5c');run(c.seed,c);
ctx.self.onmessage({data:{kind:'view',id:1,g:b.arms[0].g,sauce:1,direction:[0,0]}});assert.equal(result.kind,'view');assert.equal(result.sim.shots.length,25);assert(result.sim.maxResidual<1e-9);
console.log('PASS: four matched arms, ablations, inheritance, replay, conservation, analytical limits, independent validation, film frames');
