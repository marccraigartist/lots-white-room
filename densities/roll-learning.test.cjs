const fs=require('fs'),vm=require('vm'),assert=require('assert');
function run(seed,budget=40){
 const ctx=vm.createContext({console});ctx.self=ctx;ctx.importScripts=(...names)=>names.forEach(f=>vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),ctx));ctx.postMessage=x=>ctx.result=x;vm.runInContext(fs.readFileSync(__dirname+'/roll-learning.js','utf8'),ctx);
 const send=data=>{ctx.onmessage({data});assert(ctx.result.type!=='error',ctx.result.stack);return ctx.result};
 let a=send({type:'init',seed,generations:6,budget});assert.equal(a.frame.fibres.length,0);
 let rows=[],steps=0;while(!a.done){a=send({type:'step',steps:30});steps++;if(a.last){let v=a.last.metrics;assert(v.score>=0&&v.score<=100);assert(a.frame.agents.every(z=>z.compulsory===1));rows.push({label:a.last.label,seed:v.seed,score:v.score});if(rows.length%10===0)console.error('coupons',rows.length)}}
 let out=send({type:'export'}),x=out.experiment;assert.equal(x.coupons,79);
 assert.equal(x.history.length,7);assert.equal(x.validation.length,2);assert.equal(x.hold['final LOTS'].rows.length,12);
 assert.equal(new Set([...x.plan.train,...x.plan.panels.flat(),...x.plan.final]).size,23);
 for(let j=1;j<x.history.length;j++){const r=x.history[j];assert(r.best>=x.history[j-1].best);assert(r.random>=x.history[j-1].random);assert.equal(r.proposal.log.length,12);assert.equal(r.randomProposal.log.length,12);assert.equal(r.learning.delta,r.candidate.score-x.history[j-1].best);if(j>1){assert.equal(r.proposal.previousAttempt,x.history[j-1].trial);assert.equal(r.proposal.lastDelta,x.history[j-1].learning.delta)}}
 assert.equal(x.lots.accepted+x.lots.rejected,6);assert.equal(x.random.accepted+x.random.rejected,6);assert.equal(x.lock.generation,6);assert.equal(JSON.stringify(x.lots.best.genome),JSON.stringify(x.lock.lots));
 let p=x.verdict;assert.equal(p.wins+p.losses+p.ties,12);let n=p.wins+p.losses,prob=0;for(let mask=0;mask<(1<<n);mask++){let c=0;for(let j=0;j<n;j++)c+=(mask>>j)&1;if(c>=p.wins)prob++}assert.equal(p.p,prob/(1<<n));assert.equal(p.consistent,p.finalPass&&p.validationStreak>=2);assert.equal(rows.filter(r=>r.label.startsWith('final')).length,24);
 console.log(JSON.stringify({seed,budget,coupons:rows.length,steps,training:x.history.map(z=>[z.generation,z.best,z.random,z.trial,z.accepted]),validation:x.validation.map(z=>({g:z.g,pass:z.pass,result:z.result})),verdict:p,accepted:x.lots.accepted,rejected:x.lots.rejected,creditUpdates:x.lots.credit.flat().reduce((s,c)=>s+c.n,0),finalScores:[x.hold['final LOTS'].score,x.hold['final random'].score]}));return JSON.stringify(out);
}
const budget=Number(process.argv[2]||40);let a=run('0123456789abcdef01234567',budget);if(process.argv[3]==='replay'){assert.equal(a,run('0123456789abcdef01234567',budget));console.log('Deterministic replay passed')}
