const fs=require('fs'),vm=require('vm'),assert=require('assert');
global.self=globalThis;global.importScripts=(...p)=>p.forEach(x=>vm.runInThisContext(fs.readFileSync(__dirname+'/'+x,'utf8'),{filename:x}));
importScripts('wind-evolution.js');
let start=Date.now(),runs=[];
for(const seed of ['00112233445566778899aabb','f1e2d3c4b5a6978877665544','aabbccddeeff012345678901']){
 let r=fitRun(seed,36);
 assert(r.logs.length===36);assert(r.logs.every(x=>x.proposals.length===12&&x.controlProposals.length===12));
 assert(new Set(r.deck).size===12);assert(r.path.every((x,i)=>!i||(x.lots.loss<=r.path[i-1].lots.loss+1e-9&&x.ctrl.loss<=r.path[i-1].ctrl.loss+1e-9)));
 for(const x of [r.lots,r.ctrl,r.base]){assert(Math.abs(Math.sqrt(avg(x.d.map(y=>y[0]**2)))-.65)<1e-9);assert(x.mass<=.32+1e-9);assert(Number.isFinite(x.loss))}
 const s={speed:10,az:0,tilt:.2,coef:1.2,suction:.1,relief:.4,fall:8};let d=budget(r.lots.g),m=geometry(d),l=loads(d,m,s),l2=loads(d,m,{...s,speed:20}),l0=loads(d,m,{...s,speed:0});
 assert(Math.abs(l2.pull/l.pull-4)<1e-9);assert(l0.pull===0);assert(r.final.lots.records.length===24);
 console.log(JSON.stringify({seed,glyphs:r.glyphs.length,training:[r.base.loss,r.lots.loss,r.ctrl.loss],holdout:[r.final.base,r.final.lots,r.final.random].map(x=>({loss:x.loss,pass:x.pass,worst:x.worst,cover:x.coverage,area:x.area,mass:x.mass})),ms:Date.now()-start}));runs.push(r);
}
let again=fitRun(runs[0].seed,36);assert.deepStrictEqual(again,runs[0]);console.log('Deterministic replay and structural invariants PASS',Date.now()-start);
fs.writeFileSync(__dirname+'/wind-evolution-audit.json',JSON.stringify(runs.map(r=>({seed:r.seed,glyphs:r.glyphs.length,training:[r.base.loss,r.lots.loss,r.ctrl.loss],holdout:[r.final.base,r.final.lots,r.final.random].map(x=>({loss:x.loss,pass:x.pass,worst:x.worst,cover:x.coverage,area:x.area,mass:x.mass}))})),null,2));
