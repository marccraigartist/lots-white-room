#!/usr/bin/env node
/* SFVFS lineage runner; no network or dependencies. Node >=18.
   Usage: node roll-lineage.cjs seed 1 - pending.json
          node roll-lineage.cjs done 1 pending.json day-01.json
          node roll-lineage.cjs seed 2 day-01.json pending.json
   --budget=40 is a development-only test. Canonical protocol uses 150.
*/
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('assert'),path=require('path');
const [phase,dayText,input,output,...flags]=process.argv.slice(2);
const day=Number(dayText),budget=Number(flags.find(x=>x.startsWith('--budget='))?.split('=')[1]||150);
assert(['seed','done'].includes(phase)&&Number.isInteger(day)&&day>=1&&day<=27&&output);
const ROOT='202701010027202612310047',VERSION='SFVFS-paper-lineage-v1';
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const read=p=>{const raw=fs.readFileSync(p,'utf8');return {raw,value:JSON.parse(raw),sha:sha(raw)}};
const write=(p,v)=>{assert(!fs.existsSync(p),'Refuse overwrite: '+p);let raw=JSON.stringify(v);fs.writeFileSync(p,raw);console.log(JSON.stringify({file:p,sha:sha(raw),day:v.day,phase:v.phase,summary:v.summary||null}))};
let src=fs.readFileSync(path.join(__dirname,'roll-learning.js'),'utf8');
const engineSha=sha(src);
const dependencies=Object.fromEntries(['create.js','tree12.js'].map(p=>[p,sha(fs.readFileSync(path.join(__dirname,p),'utf8'))]));
// Inject a daily external K into the existing 12 adapters. The VM still receives
// native pairwise pulse, blended with the day vector; no geometry is replaced.
// Persistent agent VM state is inherited by K identity, separately in each arm.
const old='const prior=a.a.memory,K=Deal12.pulse(a.k,prior,peer.memory,peer.mail);';
assert(src.includes(old));src=src.replace(old,'const prior=a.a.memory,K=clamp(.5*Deal12.pulse(a.k,prior,peer.memory,peer.mail)+.5*(dailyK[a.k]||0),-1,1);');
src=src.replace('let S;','let S,dailyK=Array(12).fill(0);');
const marker='self.onmessage=({data:m})=>{try{';assert(src.includes(marker));src=src.slice(0,src.indexOf(marker))+`
self.computeCoupon=({seed,budget,genome,K,inherit})=>{
 dailyK=K.slice();S=newRoom(seed,budget,genome);
 if(inherit) for(const a of S.agents){let z=inherit.find(v=>v.k===a.k);check(z,'inherited identity');a.a.tape=z.tape.slice();a.a.memory=z.memory;a.mail=z.memory}
 while(!S.done)advance();
 let result={...measure(),seed};
 return {result,frame:snapshot(null,true)};
};
self.getK=({day,deficits,prior,focusObjective})=>Array.from({length:12},(_,k)=>{
 let A=(day*17+k*19)&255,B=byte((.5*deficits[k%7]+.5*deficits[focusObjective])*255),D=byte(127.5*(1+(prior[k]||0)));
 return {rule:k,name:RULES[k],inputs:[A,B,D],value:Deal12.pulse(k,A,B,D)};
});
self.makeArm=arm;
self.makeProposal=({A,g,random,root})=>{X={root};return proposal(A,g,random)};
self.applyLearn=learn;
self.getAggregate=aggregate;self.sign=signTest;self.seedFor=seedFor;self.zero=zero;
})();
`;
const ctx=vm.createContext({console});ctx.self=ctx;ctx.importScripts=(...names)=>names.forEach(n=>vm.runInContext(fs.readFileSync(path.join(__dirname,n),'utf8'),ctx));vm.runInContext(src,ctx);
const clone=x=>JSON.parse(JSON.stringify(x));
const seeds=(base,n)=>Array.from({length:n},(_,i)=>ctx.seedFor(ROOT,base+i));
function cleanArm(A){return clone(A)}
function testSet(genome,K,inherit,ss){
 let rows=[],frame;
 for(let seed of ss){const c=ctx.computeCoupon({seed,budget,genome,K,inherit});rows.push(c.result);frame=c.frame}
 return {genome:clone(genome),eval:ctx.getAggregate(rows),frame};
}
const strip=x=>({genome:x.genome,eval:x.eval});
function compactFrame(f){return {field:f.field,fibres:f.fibres,stats:{fibres:f.stats.fibres,bonds:f.stats.bonds,fraction:f.stats.fraction,coverage:f.stats.coverage},glyphs:f.glyphs}}
const middayK=(p)=>ctx.getK({day,deficits:p.deficits,prior:p.priorK,focusObjective:p.focusObjective});
const date='2027-01-'+String(day).padStart(2,'0');
const focus=['fibre length','fibre curvature','fibre arrangement','contact opportunity','bond consent','network cohesion','dry cut','mass efficiency','structural coverage','free-span flexibility','free-span balance','softness proxy','void capacity','projected occupancy','grammage trade-off','wet bond loss','fragmentation','wet/dry conflict','multiobjective trade-offs','orientation balance','material economy','robustness','unseen variability','manufacturing constraints','freeze preparation','robustness across K','final verification'][day-1];
function checkProtocol(v){assert(v.protocol===VERSION&&v.root===ROOT&&v.budget===budget&&v.engineSha===engineSha&&JSON.stringify(v.dependencies)===JSON.stringify(dependencies),'Protocol or source mismatch')}
const focusObjective=[5,1,4,6,6,6,0,5,4,1,1,1,2,4,5,3,3,3,0,0,5,6,4,5,6,6,6][day-1];
if(phase==='seed'){
 let prev=null,previousSha=null,arms,priorK,deficits;
 if(day===1){
  assert(input==='-');const initial=testSet(ctx.zero(),Array(12).fill(0),null,seeds(1,3));
  arms={lots:cleanArm(ctx.makeArm(strip(initial))),random:cleanArm(ctx.makeArm(strip(initial)))};
  priorK=Array(12).fill(0);deficits=initial.eval.objectives.map(x=>1-x);
 }else{
  const p=read(input);prev=p.value;previousSha=p.sha;checkProtocol(prev);assert(prev.day===day-1&&prev.phase==='SEED2','Previous day must be complete');
  arms=prev.arms;priorK=prev.K.map(z=>z.value);
  // Training measurements only; symmetric pooled shortfall prevents favouring one arm.
  deficits=arms.lots.latest.eval.objectives.map((x,i)=>1-(x+arms.random.latest.eval.objectives[i])/2);
 }
 const proposals={lots:ctx.makeProposal({A:arms.lots,g:day,random:false,root:ROOT}),random:ctx.makeProposal({A:arms.random,g:day,random:true,root:ROOT})};
 let p={protocol:VERSION,root:ROOT,budget,engineSha,dependencies,day,date,phase:'FORM1',previousSha,priorK,deficits,focus,focusObjective,validationHistory:prev?.validationHistory||[],arms,proposals,phases:[{name:'SEED1',scheduled:date+'T00:00:00Z',meaning:'inherit previous complete checkpoint'},{name:'FORM1',meaning:'native and random proposals from previous attempts, including failures'}]};
 write(output,p);process.exit(0);
}
const p=read(input),v=p.value;checkProtocol(v);assert(v.day===day&&v.phase==='FORM1','Prepare midnight stage first');
const K=middayK(v);assert(K.length===12&&K.every(z=>Number.isFinite(z.value))&&new Set(K.map(z=>z.rule)).size===12);
const vector=K.map(z=>z.value),train=seeds(100+day*10,3);
let arms=clone(v.arms),outcomes={},selectedFrame;
for(let name of ['lots','random']){
 let A=arms[name],P=v.proposals[name];
 // Day's two competitors receive identical initial persistent states and seed panel.
 let inherit=A.latest.eval.rows[0].feedback;
 let parent=testSet(A.best.genome,vector,inherit,train),child=testSet(P.genome,vector,inherit,train);
 A.best=strip(parent); // parent remeasured under today's K, not yesterday's score
 let result=ctx.applyLearn(A,strip(child),P);
 outcomes[name]={parent:strip(parent),candidate:strip(child),result,proposal:P};
 if(name==='lots')selectedFrame=compactFrame(result.accepted?child.frame:parent.frame);
}
let validation=null,final=null,validationHistory=clone(v.validationHistory||[]);
function independentTest(base,n){
 const ss=seeds(base,n),members={};for(let name of ['lots','random']){
  let A=arms[name],inherit=A.latest.eval.rows[0].feedback;
  members[name]=strip(testSet(A.best.genome,vector,inherit,ss));
 }
 const diffs=members.lots.eval.rows.map((r,i)=>r.score-members.random.eval.rows[i].score);
 return {seeds:ss,members,paired:ctx.sign(diffs)};
}
if(day%3===0&&day<27){validation=independentTest(10000+day*10,4);validation.pass=validation.paired.wins>=3&&validation.paired.mean>=1;validationHistory.push({day,pass:validation.pass,wins:validation.paired.wins,mean:validation.paired.mean})}
if(day===27){
 final=independentTest(20000,12);
 final.finalPanelPass=final.paired.p<=.05&&final.paired.wins>=9&&final.paired.mean>=1;final.priorPanelsPass=validationHistory.slice(-2).length===2&&validationHistory.slice(-2).every(x=>x.pass);final.pass=final.finalPanelPass&&final.priorPanelsPass;
 // Exact final result is recorded once and never feeds proposals.
}
const summary={lots:arms.lots.best.eval.score,random:arms.random.best.eval.score,lotsTrial:outcomes.lots.candidate.eval.score,randomTrial:outcomes.random.candidate.eval.score,lotsAccepted:outcomes.lots.result.accepted,randomAccepted:outcomes.random.result.accepted,accepted:arms.lots.accepted,rejected:arms.lots.rejected,creditUpdates:arms.lots.credit.flat().reduce((s,x)=>s+x.n,0),validation:validation?{wins:validation.paired.wins,mean:validation.paired.mean,pass:validation.pass}:null,final:final?{...final.paired,pass:final.pass}:null};
const done={protocol:VERSION,root:ROOT,budget,engineSha,dependencies,day,date,phase:'SEED2',previousSha:v.previousSha,midnightSha:p.sha,focus,focusObjective,validationHistory,K,priorK:v.priorK,deficits:v.deficits,arms,outcomes,train,validation,final,summary,frame:selectedFrame,phases:[...v.phases,{name:'VOID',scheduled:date+'T12:00:00Z',meaning:'introduce common daily K, no test feedback'},{name:'FORM2',meaning:'paired parent and child coupons under identical seeds and persistent agent memory'},{name:'SEED2',meaning:'select on training only, keep rejected state, publish immutable checkpoint'}]};
write(output,done);
