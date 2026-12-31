'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{TextEncoder}=require('util'),c=vm.createContext({console,TextEncoder});
vm.runInContext(['lots47-vm.js','weave.js','plate.js','glb.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+'\nthis.G=growWeave;this.P=WeavePlate;this.E=makeWeaveGLB;',c);
let r=c.G('89f1405e9fa6ca807de02d57b7d7e57c',{rounds:72}),v=new c.P({getContext:()=>({})}),records=[];
for(let [age,isolate] of [[0,-1],[r.soloRounds,-1],[r.soloRounds+5.5,-1],[r.joinEnd+.6,-1],[r.rounds+2,-1],[r.rounds+2,2]]){
 v.isolate=isolate;const {buffer}=c.E(v,r,age),d=new DataView(buffer);assert.equal(d.getUint32(0,true),0x46546c67);assert.equal(d.getUint32(4,true),2);assert.equal(d.getUint32(8,true),buffer.byteLength);
 const jl=d.getUint32(12,true);assert.equal(d.getUint32(16,true),0x4e4f534a);let j=JSON.parse(Buffer.from(buffer,20,jl).toString()),bo=20+jl;assert.equal(d.getUint32(bo+4,true),0x004e4942);assert.equal(d.getUint32(bo,true),j.buffers[0].byteLength);assert.equal(buffer.byteLength,bo+8+j.buffers[0].byteLength);
 for(const b of j.bufferViews){assert.equal(b.byteOffset%4,0);assert(b.byteOffset+b.byteLength<=j.buffers[0].byteLength);}
 for(const m of j.meshes)for(const p of m.primitives){const pa=j.accessors[p.attributes.POSITION],na=j.accessors[p.attributes.NORMAL],ca=j.accessors[p.attributes.COLOR_0],ia=j.accessors[p.indices];assert.equal(pa.count,na.count);assert.equal(pa.count,ca.count);assert.equal(ia.count%3,0);for(let a of [pa,na]){let x=j.bufferViews[a.bufferView],arr=new Float32Array(buffer,bo+8+x.byteOffset,x.byteLength/4);assert(arr.every(Number.isFinite));}let ix=j.bufferViews[ia.bufferView],arr=new Uint32Array(buffer,bo+8+ix.byteOffset,ia.count);assert(arr.every(n=>n<pa.count));}
 assert.equal(j.extras.visibleStrips,v.geometry(r,age).tubes.length);if(age===r.rounds+2&&isolate===-1){assert.equal(j.meshes[0].primitives[0].indices,3);assert.equal(j.accessors[3].count/3,r.summary.triangles);fs.writeFileSync('/tmp/vascular-weave-validation.glb',Buffer.from(buffer));}
 records.push({age,isolate,meshCount:j.meshes.length,bytes:buffer.byteLength,triangles:j.meshes.reduce((s,m)=>s+j.accessors[m.primitives[0].indices].count/3,0),visibleStrips:j.extras.visibleStrips});
}
console.log(JSON.stringify(records,null,2));fs.writeFileSync(__dirname+'/glb-audit.json',JSON.stringify({status:'passed',records},null,2)+'\n');
