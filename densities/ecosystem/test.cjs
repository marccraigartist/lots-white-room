const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('node:assert/strict');
const context=vm.createContext({self:{},console});
vm.runInContext(fs.readFileSync(__dirname+'/lots47-vm.js','utf8'),context);
vm.runInContext(fs.readFileSync(__dirname+'/ecosystem.js','utf8'),context);
const run=(seed,options={})=>JSON.parse(JSON.stringify(vm.runInContext('runEcosystem('+JSON.stringify(seed)+','+JSON.stringify(options)+')',context)));
const seedFor=i=>crypto.createHash('sha256').update('unwritten-biosphere:'+i).digest('hex').slice(0,24);
const count=+process.argv[2]||24, summaries=[];
let zero=null,cross=null,deep=null,refusals=0,lawRevisions=0,rests=0,edits=0;
for(let i=0;i<count;i++){
 let seed=seedFor(i),r=run(seed),s=r.summary;
 assert.equal(r.glyphs.length,47);assert.equal(new Set(r.glyphs).size,47);
 assert.equal(r.rounds[0].cells.length,2);assert.equal(r.rounds[0].organisms.length,2);
 assert.equal(r.rounds[1].encounters.length,12);assert(r.rounds[1].encounters.every(x=>x.kind==='encounter'));
 assert(s.encounters.every(x=>x>=1&&x<=s.rounds));
 for(let frame of r.rounds){
  assert(frame.cells.length<=r.abi.cells);assert(frame.organisms.length<=r.abi.organisms);
  assert.equal(new Set(frame.cells.map(c=>c.slice(2,5).join(','))).size,frame.cells.length);
  for(let o of frame.organisms)assert.equal(frame.cells.filter(c=>c[1]===o.id).length,o.count);
  assert(frame.cells.every(c=>c.slice(2,5).every(x=>Math.abs(x)<=r.abi.radius)));
  rests+=frame.encounters.filter(e=>e.kind==='resting'||e.kind==='retired').length;
 }
 let gens=new Map([[0,0],[1,0]]);
 for(let b of r.births){
  assert(b.acceptA&&b.acceptB);assert.equal(b.generation,1+Math.max(...b.parents.map(p=>gens.get(p))));
  assert(b.parents.every(p=>p<b.child));assert.equal(b.inheritance.length,b.law.length/2);
  b.inheritance.forEach((p,j)=>{
   if(p>=0){assert(b.parents.includes(p));let idx=b.parents.indexOf(p),parentLaw=b.parentLaws[idx],k=(j%(parentLaw.length/2))*2;assert.equal(b.law.slice(2*j,2*j+2),parentLaw.slice(k,k+2));}
   else edits++;
  });
  gens.set(b.child,b.generation);
 }
 refusals+=r.events.filter(x=>x.type==='refusal').length;lawRevisions+=r.events.filter(x=>x.type==='law').length;
 if(s.cellAdditions===0&&s.totalBirths===0&&s.maxCells===2&&!zero)zero=seed;
 if(s.crossBirths>0&&!cross)cross=seed;
 if(!deep||s.maxGeneration>deep.maxGeneration)deep=s;
 summaries.push(s);console.log(i,seed,'gen',s.maxGeneration,'births',s.totalBirths,'cross',s.crossBirths,'maxcells',s.maxCells,'end',s.end);
}
const r1=run(seedFor(0)),r2=run(seedFor(0));assert.deepEqual(r1,r2);
const evidence={count,zero,cross,deep,lawRevisions,refusals,rests,edits,summaries};
fs.writeFileSync(__dirname+'/audit.json',JSON.stringify(evidence,null,2));
console.log('PASS',JSON.stringify({count,zero,cross,deep,lawRevisions,refusals,rests,edits},null,2));
