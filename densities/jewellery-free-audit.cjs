/* Run with: node densities/jewellery-free-audit.cjs */
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const c=vm.createContext({console,Math});c.self=c;
c.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),c,{filename:f}));
vm.runInContext(fs.readFileSync(path.join(__dirname,'jewellery-free-worker.js'),'utf8'),c);
const witness='7113bba5b5a7d7f1f93b40ce',showcase='cd69e793145e0ef8fdc282a2';
function verify(seed){
 const x=c.jewelleryRun(seed),first=x.events.filter(e=>e.action==='compulsory encounter');
 assert.equal(first.length,12);assert.equal(new Set(first.map(e=>e.lot)).size,12);
 for(const e of x.events){
   const m=e.material;
   assert.equal(m.metal+m.edges.reduce((s,e)=>s+e.units,0),144);
   assert.equal(m.stones+m.gems.length,36);
   for(const g of m.gems)assert(m.edges.some(e=>e.id===g.edge));
   for(const edge of m.edges)for(const p of edge.points)assert(p.every(Number.isFinite));
 }
 return x;
}
let total=0;
for(let i=0;i<80;i++){const seed=crypto.createHash('sha256').update('jewellery-free-v1:'+i).digest('hex').slice(0,24);const x=verify(seed);total+=x.events.length;if(i===0)assert.equal(JSON.stringify(c.jewelleryRun(seed)),JSON.stringify(x));}
const blank=verify(witness);assert.equal(blank.roundCount,0);assert.equal(blank.events.length,24);assert.equal(blank.final.metal,144);assert.equal(blank.final.stones,36);assert.equal(blank.final.active,0);
const piece=verify(showcase);assert.equal(piece.final.edges.length,18);assert.equal(piece.final.gems.length,3);
console.log(JSON.stringify({runs:80,totalEvents:total,blank:{seed:witness,rounds:blank.roundCount,final:blank.final},showcase:{seed:showcase,edges:piece.final.edges.length,gems:piece.final.gems.length,rounds:piece.roundCount}},null,2));
