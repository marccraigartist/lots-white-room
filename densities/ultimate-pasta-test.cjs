const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
let out,ctx=vm.createContext({console,Math,postMessage:r=>out=r});ctx.self=ctx;ctx.importScripts=(...p)=>p.forEach(x=>vm.runInContext(fs.readFileSync(path.join(__dirname,x),'utf8'),ctx,{filename:x}));ctx.importScripts('ultimate-knead.js');
function test(seed){
 const t=Date.now();ctx.self.onmessage({data:seed});const r=out;
 assert.equal(r.audit.length,96);assert.equal(new Set(r.deck).size,12);
 assert.equal(r.audit.filter(x=>x.offered).length,r.tested);
 assert.equal(r.audit.filter(x=>x.controlScore!==null).length,r.tested);
 assert(r.score>=r.initial);assert(r.controlScore>=r.initial);
 assert.equal(r.stages.length,9);assert(r.quality.valid);assert(r.hold.score>=0);
 assert(r.tests.every(x=>x.held>=0&&x.held<=900&&x.paths.length===900));
 assert(r.audit.slice(0,12).every((x,i)=>x.peer===((i+1)%12)+1));
 assert(r.trials.every((x,i)=>x.prior===(i?Math.max(r.trials[i-1].prior,r.trials[i-1].score):r.initial)));
 console.log(seed,Date.now()-t+'ms',JSON.stringify({initial:r.initial,score:r.score,control:r.controlScore,hold:r.hold.score,controlHold:r.controlHold.score,baseHold:r.baseHold.score,tested:r.tested,glyphs:r.glyphs,quality:r.quality,log:r.log}));
 return JSON.stringify(r);
}
let a=test('00112233445566778899aabb');assert.equal(a,test('00112233445566778899aabb'));test('a1b2c3d4e5f60718293a4b5c');test('ffffffffffffffffffffffff');console.log('PASS');
