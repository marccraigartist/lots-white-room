const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let cx=vm.createContext({self:{},console});
for(let f of ['create.js','emergent-worker.js','language-evolution-worker.js'])vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,f),'utf8'),cx);
vm.runInContext('this.EV=EV;this.E=E',cx);let EV=cx.EV,E=cx.E;
let seed=process.argv[2]||'first encounter';let S=EV.create(seed,4),ids=S.agents.map(a=>a.id),report=[];
for(let i=1;i<=24;i++){
 let before=S.agents.map(a=>a.tape.join(',')),r=EV.round(S,i%4===3?'threshold':'',144);
 assert.equal(r.round,i);assert.equal(r.phase,Math.ceil(i/4));assert.equal(r.events.length,144);assert.equal(r.probes.length,96);
 assert.equal(S.agents.map(a=>a.id).join(),ids.join());assert.ok(S.agents.some((a,j)=>a.tape.join(',')!==before[j]));
 for(let a of S.agents)assert.equal(a.sent,i*12);
 if(r.phase>1){
  assert.ok(r.events.every(e=>!EV.isHeld(e.target,r.phase)));assert.ok(r.probes.every(e=>EV.isHeld(e.target,r.phase)));
  for(let e of [...r.events,...r.probes]){
   assert.ok(e.options.some(o=>o.v.join()===e.target.v.join()));
   if(e.guess)assert.ok(e.options.some(o=>o.v.join()===e.guess.v.join()));
   assert.ok(e.msg.every(g=>Number.isInteger(g)&&g>=0&&g<47));
   if(r.phase===4||r.phase===6){assert.ok(e.target.ref>0);let src=S.history.flatMap(x=>x.events).find(x=>x.seq===e.target.ref);assert.ok(src);assert.equal(e.target.refMsg.join(),src.msg.join());assert.equal(e.target.refOK,src.ok);if(r.phase===6)assert.equal(e.target.v[4],src.ok?2:3)}
   if(r.phase===5)assert.ok(e.target.ref>0||e.target.possible===true);
  }
  let old=JSON.stringify(S.agents);EV.probe(S,r.phase);assert.equal(JSON.stringify(S.agents),old);
 }
 console.log(i,r.phase,'train',r.training.success.toFixed(3),'test',r.test.success.toFixed(3),'random',r.test.random.toFixed(3),'shuffle',r.test.shuffled.toFixed(3),'reverse',r.test.reverse?.toFixed(3),'silent',r.training.silence?.toFixed(3));
 report.push({phase:r.phase,phaseRound:r.phaseRound,round:r.round,K:r.K,training:r.training,test:r.test});
}
fs.writeFileSync(require('node:path').join(__dirname,'evolution-'+seed.replaceAll(' ','-')+'.json'),JSON.stringify({seed:S.seed,roundsPerPhase:S.roundsPerPhase,baselines:S.phaseBaselines,report,finalRules:EV.rules(S)},null,2));
console.log('PASS',S.round,'rounds',S.total,'training contacts',JSON.stringify(S.phaseBaselines));
