const fs=require('fs'),vm=require('vm'),assert=require('assert');
function run(seed,g=2,budget=100){
 const ctx=vm.createContext({console});ctx.self=ctx;ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),ctx));ctx.postMessage=x=>ctx.result=x;vm.runInContext(fs.readFileSync(__dirname+'/roll-evolution.js','utf8'),ctx);
 const send=data=>{ctx.onmessage({data});assert(ctx.result.type!=='error',ctx.result.stack);return ctx.result};
 let a=send({type:'init',seed,generations:g,budget});assert.equal(a.frame.fibres.length,0);
 let rows=[],steps=0;while(!a.done){a=send({type:'step',steps:20});steps++;if(a.last){let v=a.last.metrics;assert(v.score>=0&&v.score<=100);assert(v.wet[0].largest>=v.wet[1].largest&&v.wet[1].largest>=v.wet[2].largest);assert(a.frame.agents.every(x=>x.compulsory===1));rows.push([a.last.label,a.last.rep,v.score,v.gram,v.cutX,v.cutY]);}}
 const x=send({type:'export'});assert.equal(rows.length,2*(1+2*g+3));assert.equal(x.experiment.history.length,g+1);for(let i=1;i<x.experiment.history.length;i++){assert(x.experiment.history[i].best>=x.experiment.history[i-1].best);assert(x.experiment.history[i].random>=x.experiment.history[i-1].random)}
 assert.equal(Object.keys(x.experiment.hold).length,3);assert.equal(new Set([...x.assumptions.trainingSeeds,...x.assumptions.holdoutSeeds]).size,4);
 console.log(JSON.stringify({seed,steps,rows,history:a.history,hold:Object.fromEntries(Object.entries(a.hold).map(([k,v])=>[k,v.score]))}));
 return JSON.stringify(x);
}
let a=run('0123456789abcdef01234567',Number(process.argv[2]||2),Number(process.argv[3]||100));let b=run('0123456789abcdef01234567',Number(process.argv[2]||2),Number(process.argv[3]||100));assert.equal(a,b);console.log('Deterministic replay passed');
