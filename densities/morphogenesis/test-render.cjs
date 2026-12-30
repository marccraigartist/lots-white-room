'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {meshFor}=require('./anatomy-renderer');
const context=vm.createContext({self:{},console});
for(const f of ['lots47-vm.js','morphogenesis.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),context);
for(const [seed,on] of [['56974f55ca84c51d9d492675',false],['5609e40557f0715e91b69d5a',true]]){
 const run=vm.runInContext('runMorphogenesis('+JSON.stringify(seed)+',{langlands:'+on+'})',context);
 for(const i of [0,5,11,16,run.rounds.length-1]){
  const f=run.rounds[Math.min(i,run.rounds.length-1)];
  for(const lines of [false,true]){
   const mesh=meshFor(f,true,null,lines);
   assert(mesh.vertices.every(Number.isFinite));assert.equal(mesh.vertices.length,mesh.count*12);
   if(!lines){assert(mesh.count<65536);assert(mesh.indices.every(x=>x<mesh.count));assert.equal(mesh.indices.length%3,0);}
   else assert.equal(mesh.count,(f.cells.length+f.bridges.length)*20);
   console.log(seed,i,lines?'skeleton':'surface',mesh.count,mesh.indices.length);
  }
 }
}
console.log('PASS: actual recorded surfaces, finite geometry, valid indices and skeleton segments in both modes.');
