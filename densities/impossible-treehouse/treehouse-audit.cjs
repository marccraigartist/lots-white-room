'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto'),{TextEncoder}=require('util'),c=vm.createContext({console,TextEncoder});
vm.runInContext(['lots47-vm.js','weave.js','treehouse.js','plate.js','glb.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+'\nthis.G=growWeave;this.P=WeavePlate;this.T=Treehouse;this.E=makeWeaveGLB;',c);
let results=[];
for(let i=0;i<4;i++){
 const seed=crypto.createHash('sha256').update('impossible-treehouse-'+i).digest('hex').slice(0,32),rounds=i===0?36:i===3?100:72;
 let planHashes=[];
 for(let langlands of [true,false]){
  let r=c.G(seed,{rounds,langlands}),v=new c.P({getContext:()=>({})}),p=c.T.plan(r);
  assert.equal(p.length,12);assert.equal(new Set(p.map(x=>x.owner)).size,12);assert.equal(new Set(r.channels.map(x=>x.name)).size,12);
  for(let e of p){let n=r.rings[e.anchor];assert.equal(n.owner,e.owner);assert(n.born<=r.soloRounds);assert.equal(e.decisionRound,r.soloRounds);assert.equal(JSON.stringify(e.output),JSON.stringify(r.history[r.soloRounds-1].batch[e.owner].output));assert.equal(e.style,e.output[4]%4);}
  let stages=[0,r.soloRounds,r.soloRounds+5.2,r.joinEnd+1,r.rounds+2],final=null;
  for(let a of stages){let h=c.T.make(v,r,a);for(const f of h.faces){assert.equal(f.p.length,3);assert(f.p.flat().every(Number.isFinite));assert.equal(f.color.length,3);}if(a<=r.soloRounds)assert.equal(h.rooms.length,0);if(a===r.rounds+2)final=h;}
  assert.equal(final.rooms.length,12);assert.equal(final.links.length,12);assert(final.links.every(e=>e.completion===1));
  for(let b of final.links){const g=r.grafts[b.graft];assert.equal(b.from,g.owner);assert.equal(b.to,g.other);assert(b.points.length>=2);}
  let baseGraph=JSON.stringify(v.geometry(r,r.rounds+2).tubes.map(t=>[t.a.world,t.b.world]));v.treehouse=true;assert.equal(JSON.stringify(v.geometry(r,r.rounds+2).tubes.map(t=>[t.a.world,t.b.world])),baseGraph);
  v.isolate=2;const one=c.T.make(v,r,r.rounds+2);assert(one.rooms.length===1&&one.rooms[0].owner===2);assert.equal(one.links.length,0);v.isolate=-1;
  if(i===0||i===3){
    const {buffer,json}=c.E(v,r,r.rounds+2,{layer:'treehouse'}),d=new DataView(buffer);assert.equal(d.getUint32(0,true),0x46546c67);assert.equal(d.getUint32(8,true),buffer.byteLength);assert.equal(json.extras.architecture.rooms.length,12);assert.equal(json.extras.architecture.bridges.length,12);
    let names=json.meshes.map(m=>m.name);assert(names.includes('Treehouse — deck')&&names.includes('Treehouse — bridge')&&names.includes('Treehouse — support'));assert.equal(json.extras.architecture.triangles,final.faces.length);
    let len=d.getUint32(12,true),bo=20+len;for(let m of json.meshes)for(let prim of m.primitives){let a=json.accessors[prim.attributes.POSITION],idx=json.accessors[prim.indices],bv=json.bufferViews[idx.bufferView];let ar=new Uint32Array(buffer,bo+8+bv.byteOffset,idx.count);assert(ar.every(x=>x<a.count));}
  }
  let hash=crypto.createHash('sha256').update(JSON.stringify(p)).digest('hex');planHashes.push(hash);results.push({seed,rounds,langlands,rooms:final.rooms.length,bridges:final.links.length,architectureTriangles:final.faces.length,entryRoutes:final.stairs.length,connectedBody:r.summary.components,planHash:hash});
 }
 assert.notEqual(planHashes[0],planHashes[1]);
}
let result={status:'passed',runs:results.length,treehouseGlbExports:4,results};console.log(JSON.stringify(result,null,2));fs.writeFileSync(__dirname+'/treehouse-audit.json',JSON.stringify(result,null,2)+'\n');
