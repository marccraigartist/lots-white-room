const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');
const ctx=vm.createContext({self:{},postMessage(){},importScripts(){vm.runInContext(fs.readFileSync(__dirname+'/../create.js','utf8'),ctx)}});
vm.runInContext(fs.readFileSync(__dirname+'/engine.js','utf8'),ctx);
const run=(seed,cycles)=>JSON.parse(JSON.stringify(vm.runInContext(`Unseen.simulate("${seed}",${cycles})`,ctx)));
let report=[];
function independentlyCheck(r){
 const known=new Map(),edges=new Map(),history=Array.from({length:12},()=>new Set()),mandatory=Array(12).fill(0);
 for(let i of r.initial)history[i.actor].add(i.point.join(','));
 const key=(a,b)=>[a.join(','),b.join(',')].sort().join('|');
 let points=0,adds=0,removes=0,acts={},rejections=0,optional=0,prior=null;
 for(let e of r.events){
  if(e.type==='encounter'){prior=e;for(let d of e.derived){assert(d.raw.every(Number.isSafeInteger));assert(d.derived.every(Number.isSafeInteger));assert(d.poly.every(Number.isSafeInteger));}if(e.mandatory){mandatory[e.a]++;mandatory[e.b]++}else optional++;continue}
  acts[e.choice]=(acts[e.choice]||0)+1;if(!e.accepted){rejections++;assert.equal(e.add.length,0);assert.equal(e.remove.length,0)}
  assert.equal(e.selected,e.candidates.reduce((best,x,j)=>x.score<e.candidates[best].score?j:best,0));
  if(e.choice==='join'&&e.accepted){assert(prior&&prior.a===e.actor&&prior.b===e.peer&&prior.acceptA&&prior.acceptB&&prior.cycle===e.cycle)}
  if(e.add.length){
   assert(history[e.actor].has(e.preview[0].join(',')));
   for(let p of e.preview){assert(p.length===4&&p.every(v=>Number.isInteger(v)&&Math.abs(v)<=256));points++}
   for(let i=1;i<e.preview.length;i++){assert.equal(e.preview[i].reduce((s,x,k)=>s+Math.abs(x-e.preview[i-1][k]),0),1)}
  }
  for(let a of e.add){assert.equal(a.key,key(a.a,a.b));assert.equal(a.a.reduce((s,x,k)=>s+Math.abs(x-a.b[k]),0),1);
   assert(e.preview.some((v,i)=>i>0&&key(v,e.preview[i-1])===a.key));
   let own=edges.get(a.key)||new Set();assert(!own.has(e.actor));own.add(e.actor);edges.set(a.key,own);history[e.actor].add(a.a.join(','));history[e.actor].add(a.b.join(','));adds++;
  }
  for(let k of e.remove){assert(edges.get(k)?.has(e.actor));edges.get(k).delete(e.actor);if(!edges.get(k).size)edges.delete(k);removes++}
 }
 assert(mandatory.every(x=>x===1));assert.equal(new Set(r.initial.map(i=>i.kid)).size,12);
 for(let a of r.final)assert.equal(a.edges,[...edges.values()].filter(s=>s.has(a.actor)).length);
 let shared=[...edges.values()].filter(s=>s.size>1).length;
 return {seed:r.seed,cycles:r.cycles,glyphs:r.glyphs.length,decisions:Object.values(acts).reduce((a,b)=>a+b,0),mandatory:6,optional,points,adds,removes,liveEdges:edges.size,shared,stops:acts.stop||0,rejections,acts};
}
for(let seed of ['00112233445566778899aabb','ffffffffffffffffffffffff','000000000000000000000000','1234567890abcdefabcdef01','fedcba987654321001234567','80f0ff010203f4e57932c098']){
 let r=run(seed,40);let s=independentlyCheck(r);let r2=run(seed,40);assert.equal(JSON.stringify(r),JSON.stringify(r2));report.push(s);
}
let large=independentlyCheck(run('11223344556677889900abcd',100));report.push(large);
// Independent geometric argument over a small complete lattice: two axis-aligned
// unit edges can intersect only at common integer endpoints or coincide.
const lattice=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)for(let d=-1;d<=1;d++)lattice.push([a,b,c,d]);
const segments=[];for(let p of lattice)for(let k=0;k<4;k++)if(p[k]<1){let q=p.slice();q[k]++;segments.push([p,q])}
let pairChecks=0;for(let i=0;i<segments.length;i++)for(let j=i;j<segments.length;j++){
 let [a,b]=segments[i],[c,d]=segments[j];
 let overlap=a.every((x,k)=>Math.max(x,c[k])<=Math.min(b[k],d[k]));
 let endpoint=[a,b].some(x=>[c,d].some(y=>x.every((v,k)=>v===y[k])));
 assert.equal(overlap,endpoint);pairChecks++;
}
console.log(JSON.stringify({runs:report,smallLattice:{vertices:lattice.length,segments:segments.length,pairChecks},total:report.reduce((s,r)=>({decisions:s.decisions+r.decisions,additions:s.additions+r.adds,removals:s.removals+r.removes,optional:s.optional+r.optional,compulsory:s.compulsory+r.mandatory}),{decisions:0,additions:0,removals:0,optional:0,compulsory:0}),reproducibility:'Six 40-cycle seeds replayed byte-for-byte; additional 100-cycle stress test',lean:'Not compiled; Lean toolchain unavailable in execution environment'},null,2));
