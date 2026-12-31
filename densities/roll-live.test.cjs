const fs=require('fs'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');
const ctx=vm.createContext({console});ctx.self=ctx;ctx.importScripts=(...files)=>files.forEach(f=>vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),ctx));ctx.postMessage=x=>ctx.result=x;vm.runInContext(fs.readFileSync(__dirname+'/roll-live.js','utf8'),ctx);
const send=data=>{ctx.onmessage({data});assert(ctx.result.type!=='error',ctx.result.error);return ctx.result};
function independent(a){
 const adj=Array.from({length:a.fibres.length},()=>[]),seen=new Set();
 for(const e of a.edges){const f=a.fibres[e.a],g=a.fibres[e.b],p=f.p,q=g.p,i=e.segA,j=e.segB;
 const ax=p[i],ay=p[i+1],bx=p[i+2],by=p[i+3],cx=q[j],cy=q[j+1],dx=q[j+2],dy=q[j+3];
 const cross=(x,y,u,v)=>x*v-y*u,den=cross(bx-ax,by-ay,dx-cx,dy-cy);
 if(den!==0){let t=cross(cx-ax,cy-ay,dx-cx,dy-cy)/den,u=cross(cx-ax,cy-ay,bx-ax,by-ay)/den;assert(t>=0&&t<=1&&u>=0&&u<=1);assert(Math.abs(e.x-(ax+t*(bx-ax)))<1e-8&&Math.abs(e.y-(ay+t*(by-ay)))<1e-8)}
 else {assert.equal(cross(cx-ax,cy-ay,bx-ax,by-ay),0);assert(e.x>=Math.max(Math.min(ax,bx),Math.min(cx,dx))&&e.x<=Math.min(Math.max(ax,bx),Math.max(cx,dx)));assert(e.y>=Math.max(Math.min(ay,by),Math.min(cy,dy))&&e.y<=Math.min(Math.max(ay,by),Math.max(cy,dy)))}
 assert(e.scoreA<=e.policyA&&e.scoreB<=e.policyB);adj[e.a].push(e.b);adj[e.b].push(e.a);
 }
 let count=0,max=0;for(let i=0;i<adj.length;i++)if(!seen.has(i)){count++;let q=[i];seen.add(i);for(let k=0;k<q.length;k++)for(const j of adj[q[k]])if(!seen.has(j)){seen.add(j);q.push(j)}max=Math.max(max,q.length)}
 assert.equal(count,a.stats.components);assert.equal(max,a.stats.largest);
 for(const f of a.fibres){assert.equal(f.degree,adj[f.id].length);assert(f.mass>0&&f.L>0)}
}
function trial(seed,budget){let a=send({type:'init',seed,budget});assert.equal(a.fibres.length,0);let previous=0,edges=0;while(!a.done){a=send({type:'step'});assert(a.tick===previous+1);assert(a.stats.bonds>=edges);edges=a.stats.bonds;previous=a.tick}let x=send({type:'audit'});assert(x.verified);assert(x.agents.every(a=>a.compulsory===1));assert.equal(x.fibres.length,x.stats.fibres);independent(x);return x}
let totals={seeds:0,replays:0,fibres:0,bonds:0,cross:0,webs:0,min:Infinity,max:0,glyphs:new Set()};
let n=Number(process.argv[2]||8),budget=Number(process.argv[3]||180);
for(let i=0;i<n;i++){let seed=crypto.createHash('sha256').update('live-paper-'+i).digest('hex').slice(0,24);let x=trial(seed,budget);let y=trial(seed,budget);assert.equal(JSON.stringify(x),JSON.stringify(y));totals.seeds++;totals.replays++;totals.fibres+=x.stats.fibres;totals.bonds+=x.stats.bonds;totals.cross+=x.stats.cross;totals.webs+=x.stats.web?1:0;totals.min=Math.min(totals.min,x.stats.fraction);totals.max=Math.max(totals.max,x.stats.fraction);x.agents.forEach(a=>a.glyphs.forEach(g=>totals.glyphs.add(g)));console.log(i,x.stats.fibres,x.stats.bonds,x.stats.cross,x.stats.fraction.toFixed(2),x.stats.owners,x.stats.coverage.toFixed(2),x.stats.web,x.stats.nominalGrammage.toFixed(1))}
console.log({...totals,glyphs:totals.glyphs.size});

let incomplete=trial("0123456789abcdef01234567",6);assert(!incomplete.stats.web);console.log("Short-budget non-qualifying outcome preserved",incomplete.stats.fibres,incomplete.stats.largest);
