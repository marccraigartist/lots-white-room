const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
global.self=global;global.importScripts=(...ff)=>ff.forEach(f=>vm.runInThisContext(fs.readFileSync(__dirname+'/'+f,'utf8')));
vm.runInThisContext(fs.readFileSync(__dirname+'/jewellery-human-worker.js','utf8'));const T=vm.runInThisContext('Territory');
let totals={rooms:0,events:0,vertices:0,violations:0,min:Infinity},all=[];
for(let zone of ['hand','arm','neck','ear','head']){
 T.setData(JSON.parse(require('zlib').gunzipSync(fs.readFileSync(__dirname+'/human-'+zone+'.json.gz')).toString('utf8')));
 let best=[],pts=[];
 for(let i=0;i<12;i++){
   const seed=crypto.createHash('sha256').update('human-study:'+zone+':'+i).digest('hex').slice(0,24),K=[.15,.5,.85][i%3],L=!!(i%2),x=fiveTerritoriesRun(seed,K,L,zone);
   let first=x.events.filter(e=>e.action==='compulsory body encounter'),parts=T.body(K,x.final.round,zone),work=T.working(parts);
   assert.equal(first.length,12);assert.equal(new Set(first.map(e=>e.lot)).size,12);
   for(let e of x.events)assert.equal(e.state.metal+e.state.edges.reduce((a,e)=>a+e.units,0),180);
   let loops=0,min=Infinity,bad=0;
   for(let a of x.final.edges){if(a.wrap)loops++;for(let ring of T.materialRings(a,parts).rings)for(let p of ring){assert(p.every(Number.isFinite));const d=T.distance(p,parts);totals.vertices++;min=Math.min(min,d);totals.min=Math.min(totals.min,d);if(d<.0175){bad++;totals.violations++;}pts.push(p);}}
   if(i===0)assert.deepStrictEqual(fiveTerritoriesRun(seed,K,L,zone),x);
   totals.rooms++;totals.events+=x.events.length;
   let score=Math.min(24,x.final.edges.length)+loops*1.3-Math.max(0,x.final.edges.length-24)*.5;
   best.push({seed,K,L,edges:x.final.edges.length,loops,min,bad,score});
 }
 fs.writeFileSync(__dirname+'/audit-points-'+zone+'.json',JSON.stringify(pts));
 best.sort((a,b)=>b.score-a.score);console.log(zone,JSON.stringify(best.slice(0,4)));all.push({zone,best:best.slice(0,4)});
}
console.log(JSON.stringify(totals));fs.writeFileSync('audit-human-results.json',JSON.stringify({totals,all},null,2));assert.equal(totals.violations,0);

const blank={hand:"965c2781daf0d7f1b2a840ce",arm:"e3ed935db8a6d7f11e84d4f2",neck:"bba5ddefb8a6d7f18d5f6816",ear:"7113935ddaf0fc3ab2a86517",head:"7412935dff3946cc8d5f40ce"};
for(const [zone,seed] of Object.entries(blank)){const x=fiveTerritoriesRun(seed,.55,false,zone);assert.equal(x.events.length,24);assert.equal(x.final.active,0);assert.equal(x.final.metal,180);assert.equal(x.final.edges.length,0)}
console.log("All five refusal witnesses passed");
