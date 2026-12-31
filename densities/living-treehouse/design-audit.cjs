'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{TextEncoder}=require('util'),c=vm.createContext({console,TextEncoder});
vm.runInContext(['lots47-vm.js','weave.js','plate.js','glb.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+'\nthis.G=growWeave;this.P=WeavePlate;this.E=makeWeaveGLB;this.S=makeDesignStudy;this.W=weaveGraph;',c);
const results=[];
for(let seed of ['89f1405e9fa6ca807de02d57b7d7e57c','583283b1137a87731a40a5b61155bd24'])for(let on of [false,true]){
 let run=c.G(seed,{rounds:72,langlands:on}),v=new c.P({getContext:()=>({})});
 for(let [age,isolate] of [[15,-1],[run.joinEnd+.6,-1],[run.rounds+2,-1],[run.rounds+2,3]]){
  v.isolate=isolate;v.skeleton=false;let a=c.S(v,run,age,150,'trellis');v.skeleton=true;let b=c.S(v,run,age,150,'trellis');assert.equal(JSON.stringify(a),JSON.stringify(b));
  const m=a.metrics;assert.equal(a.vertices.length,m.nodes);assert.equal(a.members.length,m.members);assert(m.total_centreline_m>0);assert(m.height_cm===150);
  let sum=0,keys=new Set();for(const e of a.members){assert(e.from>=0&&e.to>=0&&e.from<m.nodes&&e.to<m.nodes);assert(e.from!==e.to);let key=[e.from,e.to].sort((x,y)=>x-y).join(',');assert(!keys.has(key));keys.add(key);let d=Math.hypot(...a.vertices[e.from].map((x,i)=>x-a.vertices[e.to][i]));assert(Math.abs(d-e.length_cm)<1e-10);sum+=d;}assert(Math.abs(sum/100-m.total_centreline_m)<1e-8);
  assert(Math.abs(Math.max(...a.vertices.map(v=>v[1]))-150)<1e-8);assert(Math.abs(Math.min(...a.vertices.map(v=>v[1])))<1e-8);
  if(age===run.rounds+2&&isolate===-1){assert.equal(m.connected_components,1);assert.equal(m.triangles,run.summary.triangles);}
  let s=c.S(v,run,age,300,'lighting');assert(Math.abs(s.metrics.total_centreline_m/m.total_centreline_m-2)<1e-10);assert.equal(s.metrics.members,m.members);assert.equal(s.use,'Sculptural lighting shade');
  if(age===run.rounds+2&&isolate===-1){let {buffer,json}=c.E(v,run,age,{layer:'lattice',heightCm:150});assert.equal(json.meshes.length,1);assert.equal(json.meshes[0].name,'Woven fibres');assert.equal(json.extras.layer,'lattice');assert.equal(new DataView(buffer).getUint32(8,true),buffer.byteLength);let node=json.nodes[0];assert(node.scale.every(x=>x>0));let graph=c.W(v,run,age),ys=graph.vertices.map(p=>p[1]*node.scale[1]+node.translation[1]);assert(Math.abs(Math.max(...ys)-1.5)<1e-8);assert(Math.abs(Math.min(...ys))<1e-8);}
  results.push({seed,on,age,isolate,components:m.connected_components,nodes:m.nodes,members:m.members,length_m:m.total_centreline_m,viewInvariant:true,heightScaling:true});
 }
}
console.log(JSON.stringify({status:'passed',studies:results.length,scaledGlbExports:4,results},null,2));fs.writeFileSync(__dirname+'/design-audit.json',JSON.stringify({status:'passed',studies:results.length,scaledGlbExports:4,results},null,2)+'\n');
