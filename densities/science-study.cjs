// Paired multi-seed computational study. Run without paid services:
// node science-study.cjs 12 12 > study.json
// First arg: generations; second: number of deterministic seed pairs.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const G=Number(process.argv[2]||2),N=Number(process.argv[3]||3);
if(!Number.isInteger(G)||G<1||!Number.isInteger(N)||N<1)throw Error('positive integer generations and seeds required');
let result;const ctx=vm.createContext({Math,postMessage:r=>result=r});ctx.self=ctx;ctx.importScripts=(...p)=>p.forEach(x=>vm.runInContext(fs.readFileSync(path.join(__dirname,x),'utf8'),ctx,{filename:x}));ctx.importScripts('science-knead.js');
const seeds=Array.from({length:N},(_,i)=>crypto.createHash('sha256').update('WR-pasta-study-v1/seed/'+i).digest('hex').slice(0,24)),rows=[];
for(const seed of seeds){
 let checkpoint=null;
 for(let g=0;g<G;g++){ctx.self.onmessage({data:{seed,checkpoint}});checkpoint=JSON.parse(JSON.stringify(result.checkpoint))}
 const x=result.reports.map(a=>({search:a.training.score,validation:a.validation.score,fine:a.fine.score,dtDelta:a.dtDelta,gridDelta:a.gridDelta,massError:a.fine.residual,rootError:a.fine.rootError,total:a.total,changed:a.changed}));
 rows.push({seed,arms:x,history:result.history});console.error('Completed '+seed+' · '+G+' generations · '+JSON.stringify(x))
}
const median=a=>{const s=[...a].sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2};
const comparisons=[1,2,3].map(j=>{const d=rows.map(r=>r.arms[0].fine-r.arms[j].fine);return {against:String.fromCharCode(65+j),mean:d.reduce((s,x)=>s+x,0)/N,median:median(d),wins:d.filter(x=>x>0).length,ties:d.filter(x=>x===0).length,losses:d.filter(x=>x<0).length,differences:d}});
console.log(JSON.stringify({protocol:'WR-pasta-science-v1',generations:G,seeds:N,rows,comparisons,qualification:'Paired synthetic simulation; exploratory only. No measured food properties or external blind test. Report all outcomes.'},null,2));
