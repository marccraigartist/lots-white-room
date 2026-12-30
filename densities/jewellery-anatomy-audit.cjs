const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');
const base=__dirname+'/';
global.self=global;global.importScripts=(...ff)=>ff.forEach(f=>vm.runInThisContext(fs.readFileSync(base+f,'utf8'),{filename:f}));vm.runInThisContext(fs.readFileSync(base+'jewellery-anatomy-worker.js','utf8'));const T=vm.runInThisContext('Territory');
let summary={},vertices=0,violations=0,minClearance=Infinity,totalEvents=0;
for(let zone of ['hand','arm','neck','ear','head']){
 let best=[],evs=0,verts=0,bad=0;
 for(let i=0;i<16;i++){
  const seed=crypto.createHash('sha256').update('five-territories-v1:'+zone+':'+i).digest('hex').slice(0,24),K=[.15,.5,.85][i%3],L=!!(i%2),x=fiveTerritoriesRun(seed,K,L,zone);
  let first=x.events.filter(e=>e.action==='compulsory body encounter'),parts=T.body(K,x.final.round,zone),work=T.working(parts),sites=new Set();assert.equal(first.length,12);assert.equal(new Set(first.map(e=>e.lot)).size,12);assert(first.every(e=>work.includes(e.site.part)));assert.equal(x.zone,zone);
  evs+=x.events.length;for(let e of x.events){const s=e.state;assert.equal(s.metal+s.edges.reduce((a,e)=>a+e.units,0),180);for(let a of s.edges){assert(work.includes(a.a.part)&&work.includes(a.b.part));assert(Number.isFinite(a.rise)&&Number.isFinite(a.width));}}
  let loops=0;for(let a of x.final.edges){if(a.wrap)loops++;sites.add(a.a.part);sites.add(a.b.part);let m=T.materialRings(a,parts);for(let ring of m.rings)for(let p of ring){assert(p.every(Number.isFinite));let d=T.distance(p,parts);verts++;minClearance=Math.min(minClearance,d);if(d<.0175)bad++;}}
  if(i===0)assert.equal(JSON.stringify(fiveTerritoriesRun(seed,K,L,zone)),JSON.stringify(x));
  let score=Math.min(25,x.final.edges.length)*1.25+loops*2+sites.size*.8+Math.min(x.final.scars.length,4)-Math.max(0,x.final.edges.length-25)*.5;
  best.push({seed,K,L,edges:x.final.edges.length,loops,scars:x.final.scars.length,sites:[...sites],rounds:x.roundCount,score});
 }
 best.sort((a,b)=>b.score-a.score);summary[zone]={events:evs,vertices:verts,violations:bad,examples:best.slice(0,4)};totalEvents+=evs;vertices+=verts;violations+=bad;
 console.log(zone,JSON.stringify(summary[zone])); 
}
console.log(JSON.stringify({testRooms:80,totalEvents,vertices,violations,minClearance,summary},null,2));assert.equal(violations,0);

// Explicit refusal witnesses: all twelve agents may decline after their encounter.
const blank={hand:'e0eee0ee49cbd7f143cd40ce',arm:'9c5a935d2482905e43cd8a60',neck:'e0ee52c8ff39218343cd1b85',ear:'4fc9935db5a7935d43cdf93b',head:'965cddefdaf0d7f1ddef40ce'};
for(const [zone,seed] of Object.entries(blank)){const x=fiveTerritoriesRun(seed,.55,false,zone);assert.equal(x.events.length,24);assert.equal(x.final.active,0);assert.equal(x.final.metal,180);assert.equal(x.final.edges.length,0);}
console.log('Five refusal witnesses passed.');
