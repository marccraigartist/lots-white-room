/* Run: node densities/jewellery-forge-audit.cjs */
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const c=vm.createContext({console,Math});c.self=c;c.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(__dirname,f),'utf8'),c));
vm.runInContext(fs.readFileSync(path.join(__dirname,'jewellery-forge-worker.js'),'utf8'),c);
function audit(seed){
 const x=c.jewelleryForgeRun(seed),first=x.events.filter(e=>e.action==='compulsory encounter');
 assert.equal(first.length,12);assert.equal(new Set(first.map(e=>e.lot)).size,12);
 for(let e of x.events){const m=e.material;assert.equal(m.metal+m.edges.reduce((s,e)=>s+e.units,0)+m.gems.reduce((s,g)=>s+g.units,0),144);assert.equal(m.stones+m.gems.length,36);for(const g of m.gems)assert(m.edges.some(e=>e.id===g.edge));for(const e of m.edges){assert.equal(e.points.length,4);assert(e.points.flat().every(Number.isFinite));assert(e.width>0&&e.thickness>0);if(e.loop)assert(e.points[0].every((v,i)=>v===e.points[3][i]));}}
 return x;
}
let events=0;for(let i=0;i<100;i++){let seed=crypto.createHash('sha256').update('jewellery-forge-v1:'+i).digest('hex').slice(0,24);let x=audit(seed);events+=x.events.length;if(i===0)assert.equal(JSON.stringify(c.jewelleryForgeRun(seed)),JSON.stringify(x));}
const blank=audit('7113bba5b5a7d7f1f93b40ce');assert.equal(blank.final.active,0);assert.equal(blank.final.metal,144);assert.equal(blank.final.stones,36);
const examples=['ff28c886810488180518e479','b866df72006a83c5815c406a','685327a772da88e236db4f28'].map(seed=>{let x=audit(seed);return{seed,edges:x.final.edges.length,stones:x.final.gems.length,alloy:x.alloy,rounds:x.roundCount,stop:x.stop}});
console.log(JSON.stringify({testRooms:100,events,blank:blank.final,examples},null,2));
