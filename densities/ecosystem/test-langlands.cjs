const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('node:assert/strict');
const ctx=vm.createContext({self:{},console});
for(const f of ['lots47-vm.js','ecosystem.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),ctx);
function run(seed,enabled){return JSON.parse(JSON.stringify(vm.runInContext('runEcosystem('+JSON.stringify(seed)+',{langlands:'+enabled+'})',ctx)))}
const hash=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
const seeds=['dd6fd0f5157da943e1b528ba','2e4b948b911e07817350d176','dcef94591b457bb282603077','931574eccce02538a94926c7','901a341116fe9855346186d7','3ab712f9509940e3bfc8b6d9'];
const baselinePath=__dirname+'/langlands-off-fixtures.json';
const fixtures=JSON.parse(fs.readFileSync(baselinePath,'utf8'));
const results=[];
function check(r){
 assert.equal(r.glyphs.length,47);
 assert.equal(r.rounds[0].cells.length,2);
 assert.equal(r.rounds[1].encounters.length,12);
 assert(r.rounds[1].encounters.every(e=>e.kind==='encounter'));
 const gens=new Map([[0,0],[1,0]]);
 for(const b of r.births){
  assert(b.acceptA&&b.acceptB);assert.equal(b.generation,1+Math.max(...b.parents.map(id=>gens.get(id))));
  gens.set(b.child,b.generation);
  for(let j=0;j<b.inheritance.length;j++){const p=b.inheritance[j];if(p<0)continue;assert(b.parents.includes(p));const parent=b.parentLaws[b.parents.indexOf(p)],k=(j%(parent.length/2))*2;assert.equal(b.law.slice(j*2,j*2+2),parent.slice(k,k+2));}
 }
 for(const f of r.rounds){assert(f.cells.length<=r.abi.cells);assert.equal(new Set(f.cells.map(c=>c.slice(2,5).join(','))).size,f.cells.length);}
}
for(const seed of seeds){
 const off=run(seed,false),on=run(seed,true);check(off);check(on);
 assert.equal(hash(off),fixtures[seed],'complete OFF trace must match pre-toggle engine');
 assert(!off.summary.langlands);assert(on.summary.langlands);assert.notEqual(hash(on.rounds.map(r=>r.cells)),hash(off.rounds.map(r=>r.cells)));
 let used=0,declined=0;
 for(const v of Object.values(on.summary.langlands)){assert(v.used<=v.probes);used+=v.used;declined+=v.probes-v.used;}
 assert(used>0&&declined>0);
 for(const f of on.rounds)for(const e of f.encounters){if(!e.langlands)continue;const l=e.langlands;assert([1,2].includes(l.weights.length));assert.equal(l.tensorRank,2*l.weights.length);assert(l.eulerMagnitude>=0&&l.eulerMagnitude<=3.8);for(let k=0;k<8;k++){let j=[2,3,6].indexOf(k);assert.equal(l.observed[k],j<0?l.input[k]:l.input[k]^l.bytes[j]);}}
 results.push({seed,off:{generation:off.summary.maxGeneration,births:off.summary.totalBirths,maxCells:off.summary.maxCells,sha256:hash(off)},on:{generation:on.summary.maxGeneration,births:on.summary.totalBirths,maxCells:on.summary.maxCells,uses:used,declined,stages:on.summary.langlands,sha256:hash(on)}});
 console.log(seed,'OFF',off.summary.maxGeneration,off.summary.totalBirths,'ON',on.summary.maxGeneration,on.summary.totalBirths,'used',used,'declined',declined);
}
assert.equal(hash(run(seeds[2],true)),results[2].on.sha256,'ON deterministic replay');
const quiet=run('9e68d37cb7b2b737ae27b90c',true);check(quiet);assert.equal(quiet.summary.totalBirths,0);assert.equal(quiet.summary.cellAdditions,0);assert(quiet.summary.langlands.encounter.used>0);
fs.writeFileSync(__dirname+'/langlands-audit.json',JSON.stringify({passed:true,results,noProductionWitness:quiet.summary},null,2));
console.log('PASS: six unchanged OFF traces, six ON traces, optional usage, lineage integrity, deterministic replay.');
