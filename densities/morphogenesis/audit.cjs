'use strict';
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const context=vm.createContext({self:{},console});
for(const f of ['lots47-vm.js','morphogenesis.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),context);
const run=(seed,langlands=false,rounds=64)=>JSON.parse(JSON.stringify(vm.runInContext('runMorphogenesis('+JSON.stringify(seed)+','+JSON.stringify({langlands,rounds})+')',context)));
const hash=r=>crypto.createHash('sha256').update(JSON.stringify(r)).digest('hex');
const seedFor=i=>crypto.createHash('sha256').update('alien-morphogenesis:'+i).digest('hex').slice(0,24);
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])),lerp=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t),curve=(c,t)=>lerp(lerp(c.p,c.m,t),lerp(c.m,c.q,t),t);
function validate(r){
 assert.equal(r.glyphs.length,47);assert.equal(new Set(r.glyphs).size,47);assert.equal(r.rounds[0].cells.length,2);assert.equal(r.rounds[0].organisms.length,2);
 assert.equal(r.rounds[1].encounters.length,12);assert(r.rounds[1].encounters.every(e=>e.kind==='encounter'));assert(r.summary.encounters.every(n=>n>=1));
 let attached=0,connections=0,largest=0,deepest=0,anatomyActions=0,shapes=new Set(),maxExtent=0,chosenRound=0,score=0;
 for(const f of r.rounds){
  assert(f.cells.length<=r.abi.cells);assert(f.bridges.length<=r.abi.bridges);assert(f.organisms.length<=r.abi.organisms);
  const ids=new Set(f.cells.map(c=>c.id)),by=new Map(f.cells.map(c=>[c.id,c]));assert.equal(ids.size,f.cells.length);
  const roots=new Map(),counts=new Map(),depth=new Map();
  for(const c of f.cells){
   assert([c.p,c.m,c.q,c.u].every(p=>p.length===3&&p.every(Number.isFinite)));assert([c.p,c.m,c.q].every(p=>p.every(x=>Math.abs(x)<=r.abi.radius+1e-7)));
   assert(c.r0>0&&c.r1>0&&c.aspect>0&&c.belly>0);assert(c.parent===null||c.parent<c.id);
   shapes.add([c.aspect.toFixed(2),c.ribs,c.fold.toFixed(2)].join(':'));
   if(c.attached){assert(by.has(c.parent));assert(dist(c.p,curve(by.get(c.parent),c.anchorT))<1e-7);attached++;}
   const root=c.attached&&roots.has(c.parent)?roots.get(c.parent):c.id;roots.set(c.id,root);counts.set(root,(counts.get(root)||0)+1);
   depth.set(c.id,c.attached?(depth.get(c.parent)||0)+1:0);
  }
  const biggest=Math.max(0,...counts.values()),d=Math.max(0,...depth.values());largest=Math.max(largest,biggest);deepest=Math.max(deepest,d);
  for(const b of f.bridges){assert(ids.has(b.a)&&ids.has(b.b));assert(dist(b.p,curve(by.get(b.a),b.aT))<1e-7);assert(dist(b.q,curve(by.get(b.b),b.bT))<1e-7);connections++;}
  const xyz=f.cells.flatMap(c=>[c.p,c.q]);if(xyz.length){const extent=Math.hypot(...[0,1,2].map(k=>Math.max(...xyz.map(p=>p[k]))-Math.min(...xyz.map(p=>p[k]))));maxExtent=Math.max(maxExtent,extent);
   const candidate=biggest*1.1+d*2+extent*1.8+Math.min(25,f.bridges.length)-Math.max(0,f.cells.length-180)*.35;
   if(candidate>score){score=candidate;chosenRound=f.round;}
  }
  for(const o of f.organisms)assert.equal(o.count,f.cells.filter(c=>c.org===o.id).length);
 }
 const gens=new Map([[0,0],[1,0]]);
 for(const b of r.births){assert(b.acceptA&&b.acceptB);assert.equal(b.generation,1+Math.max(...b.parents.map(p=>gens.get(p))));gens.set(b.child,b.generation);b.inheritance.forEach((p,j)=>{if(p<0)return;assert(b.parents.includes(p));const law=b.parentLaws[b.parents.indexOf(p)],k=(j%(law.length/2))*2;assert.equal(b.law.slice(2*j,2*j+2),law.slice(k,k+2));});}
 const dev=r.events.filter(e=>e.type==='development');anatomyActions=dev.reduce((n,e)=>n+e.reshape+e.thicken+e.join+e.rewrite+e.sever,0);
 return {largestAttached:largest,deepestAttached:deepest,attachedObservations:attached,junctionObservations:connections,anatomyActions,distinctProfiles:shapes.size,maxExtent:+maxExtent.toFixed(2),showcaseRound:chosenRound,showcaseScore:+score.toFixed(1)};
}
const results=[];let showcase=null,zeroOff=null,zeroOn=null;
const count=+process.argv[2]||12;
for(let i=0;i<count;i++){
 const seed=seedFor(i),mode=i%2===1,r=run(seed,mode),metrics=validate(r),x={...r.summary,mode:r.mode,...metrics,traceHash:hash(r)};
 results.push(x);if(!x.cellAdditions&&!x.totalBirths){if(mode)zeroOn=x;else zeroOff=x;}
 if(!showcase||x.showcaseScore>showcase.showcaseScore)showcase=x;
 console.log(i,seed,r.mode,'gen',x.maxGeneration,'births',x.totalBirths,'cells',x.maxCells,'attached',x.largestAttached,'depth',x.deepestAttached,'bridges',x.maxBridges,'score',x.showcaseScore,'round',x.showcaseRound);
}
for(const mode of [false,true])if(!(mode?zeroOn:zeroOff)){
 for(let i=count;i<count+300;i++){
  const seed=seedFor(i+1000+(mode?300:0)),early=run(seed,mode,5);if(early.summary.cellAdditions||early.summary.totalBirths)continue;
  const r=run(seed,mode);if(r.summary.cellAdditions||r.summary.totalBirths)continue;
  const x={...r.summary,mode:r.mode,...validate(r),traceHash:hash(r)};if(mode)zeroOn=x;else zeroOff=x;break;
 }
}
assert(zeroOff&&zeroOn,'no production witnesses in both modes');
assert.equal(hash(run(results[0].seed,false)),results[0].traceHash);
assert.equal(hash(run(results[1].seed,true)),results[1].traceHash);
const report={passed:true,results,showcase,zeroOff,zeroOn};fs.writeFileSync(__dirname+'/audit.json',JSON.stringify(report,null,2));console.log('PASS',JSON.stringify({showcase,zeroOff,zeroOn}));
