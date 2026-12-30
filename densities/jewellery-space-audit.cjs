/* Reproduce the release audit: node densities/jewellery-space-audit.cjs */
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert'),crypto=require('crypto');
global.self=global;global.importScripts=(...files)=>files.forEach(f=>vm.runInThisContext(fs.readFileSync(path.join(__dirname,f),'utf8'),{filename:f}));vm.runInThisContext(fs.readFileSync(path.join(__dirname,'jewellery-space-worker.js'),'utf8'));
const T=vm.runInThisContext('Territory');
let events=0,vertices=0,violations=0,minClearance=Infinity,counts={};
function verify(seed,K,langlands){
 let x=global.spaceBetweenRun(seed,K,langlands),first=x.events.filter(e=>e.action==='compulsory body encounter');
 assert.equal(first.length,12);assert.equal(new Set(first.map(e=>e.lot)).size,12);
 for(let ev of x.events){let s=ev.state;assert.equal(s.metal+s.edges.reduce((a,e)=>a+e.units,0),180);for(let e of s.edges){assert(e.a.part>=0&&e.a.part<12&&e.b.part>=0&&e.b.part<12);assert(Number.isFinite(e.rise)&&Number.isFinite(e.width));}}
 return x;
}
for(let i=0;i<64;i++){
 let seed=crypto.createHash('sha256').update('space-between:'+i).digest('hex').slice(0,24),K=(i%3)*.35+.15,langlands=i%2===1,x=verify(seed,K,langlands);events+=x.events.length;
 for(let ev of x.events)if(ev.change)counts[ev.change.result]=(counts[ev.change.result]||0)+1;
 let parts=T.body(K,x.final.round);
 for(let e of x.final.edges)for(let ring of T.materialRings(e,parts).rings)for(let p of ring){assert(p.every(Number.isFinite));let d=T.distance(p,parts);vertices++;minClearance=Math.min(d,minClearance);if(d<.0175)violations++;}
 if(i===0)assert.equal(JSON.stringify(global.spaceBetweenRun(seed,K,langlands)),JSON.stringify(x));
}
assert.equal(violations,0);
const blank=verify('e0eee0ee49cbd7f143cd40ce',.55,false);assert.equal(blank.final.active,0);assert.equal(blank.final.metal,180);assert.equal(blank.events.length,24);assert.equal(blank.roundCount,0);
const examples=[['1fb81ce7ee96f4662d4f87df',.15,false],['50720d07b043dd6745a54b2e',.5,false],['e42e7eaedf2adbdc627b88d1',.5,true]].map(([seed,K,L])=>{let x=verify(seed,K,L);return{seed,K,langlands:L,edges:x.final.edges.length,scars:x.final.scars.length,rounds:x.roundCount}});
console.log(JSON.stringify({testRooms:64,events,vertices,violations,minClearance,counts,blank:blank.final,examples,note:'sampled final vertex clearance; not a continuous or fabrication certification'},null,2));
