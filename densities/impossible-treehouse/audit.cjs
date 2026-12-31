'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto'),c=vm.createContext({console});
vm.runInContext(fs.readFileSync(__dirname+'/lots47-vm.js','utf8')+'\n'+fs.readFileSync(__dirname+'/weave.js','utf8')+'\nthis.G=growWeave;',c);
const digest=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
const results=[];
for(let i=0;i<8;i++){
 const seed=crypto.createHash('sha256').update('vascular-weave-audit-'+i).digest('hex').slice(0,32),rounds=i%2?100:72;
 let ds=[];
 for(let langlands of [true,false]){
  let r=c.G(seed,{rounds,langlands}),p=c.G(seed,{rounds,langlands}),sites=new Set(),cross=[],pre=r.history[r.soloRounds-1],joined=r.history[r.joinEnd-1];
  assert.equal(digest(p),digest(r));assert.equal(r.agents.length,12);assert.equal(new Set(r.channels.map(c=>c.name)).size,12);
  assert.equal(pre.components,12);assert.equal(pre.grafts,0);assert.equal(joined.components,1);assert.equal(joined.grafts,12);
  assert.equal(new Set(r.grafts.map(g=>g.owner)).size,12);assert.equal(new Set(r.grafts.map(g=>g.other)).size,12);
  for(let h of r.history){assert.equal(h.batch.length,12);assert.equal(new Set(h.batch.map(b=>b.lot)).size,12);for(let b of h.batch){assert(b.rings.length>=1);assert(b.glyphs.length>0);assert.equal(b.math.name,r.channels[b.lot-1].name);if(!langlands)assert.equal(b.math.byte,0);for(let id of b.rings){assert.equal(r.rings[id].owner,b.lot-1);assert.equal(r.rings[id].born,h.round);}}}
  for(let n of r.rings){let k=n.space+':'+n.q.join(',');assert(!sites.has(k));sites.add(k);assert(n.q.reduce((a,b)=>a+b,0)%2===0);assert(n.p.every(Number.isFinite));assert(n.w>0&&n.h>0);}
  assert.equal(r.links.length,r.rings.length-12);
  for(let e of r.links){let a=r.rings[e.a],b=r.rings[e.b];assert.equal(a.space,b.space);assert.equal(b.parent,a.id);assert.equal(a.q.reduce((s,v,k)=>s+(v-b.q[k])**2,0),2);assert(b.born>=a.born);if(a.owner!==b.owner){assert(e.born>r.joinEnd);cross.push(e.id);}}
  for(let g of r.grafts){assert.equal(r.rings[g.a].owner,g.owner);assert.equal(r.rings[g.b].owner,g.other);assert(g.born>r.soloRounds&&g.born<=r.joinEnd);}
  assert(r.rings.length>joined.rings);assert(cross.length>0);
  let shape=digest({rings:r.rings.map(n=>[n.q,n.p,n.w,n.h]),grafts:r.grafts});ds.push(shape);results.push({seed,langlands,rounds,rings:r.rings.length,triangles:r.summary.triangles,grafts:r.grafts.length,bodiesBefore:pre.components,bodiesAfter:joined.components,postJoinNewRings:r.rings.length-joined.rings,crossLineageLinks:cross.length,encounters:rounds*12,deterministic:true,shape});
 }
 assert.notEqual(ds[0],ds[1]);
}
const report={status:'passed',runs:results.length,deterministicReplays:results.length,encounters:results.reduce((s,r)=>s+r.encounters,0),grafts:results.reduce((s,r)=>s+r.grafts,0),postJoinNewRings:results.reduce((s,r)=>s+r.postJoinNewRings,0),crossLineageLinks:results.reduce((s,r)=>s+r.crossLineageLinks,0),results};
fs.writeFileSync(__dirname+'/audit.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,results:undefined},null,2));
