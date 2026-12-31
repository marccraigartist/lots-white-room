/* Frozen shadow / native LOTS47 play decisions. Host supplies finite admissibility, no winning type. */
(function(G){
'use strict';
const M=G.PlayModel,F=G.FaithfulPlay,E=G.PlayEngine;
const names=['frame','walk','ladder','slide','pole','climb','open','net','deck'];
const byte=x=>((x%256)+256)%256,fold=x=>x.reduce((n,v)=>byte(Math.imul(n,33)^byte(v)),17);
const sub=(a,b)=>a.map((x,i)=>x-b[i]),squared=x=>x.reduce((n,y)=>n+y*y,0);
function catalogue(graph,fr){
 const edges=new Map(graph.edges.map(e=>[e.id,e])),adj=new Map();
 for(let e of graph.edges)for(let [a,b] of [[e.a,e.b],[e.b,e.a]]){let k=M.key(a);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(b)}
 const owners=ids=>[...new Set(ids.flatMap(id=>edges.get(id)?.owners||[]))].sort((a,b)=>a-b);
 const project=p=>M.project(p,fr.projection);
 let runs=F.runs(graph).map((r,i)=>{
  let d=sub(project(r.b),project(r.a)),h=d[0]**2+d[2]**2,y=d[1]**2,l=h+y,menu=['frame'];
  if(y===0&&l>=24**2)menu.push('walk');
  if(h===0&&l>=12**2){menu.push('ladder');let high=d[1]>0?r.b:r.a;let upper=(adj.get(M.key(high))||[]).some(p=>project(p)[1]===project(high)[1]);if(upper&&l>=28**2)menu.push('pole')}
  if(h>0&&y>0&&l>=24**2){menu.push('climb');if(4*y>=h&&y<=2*h&&l>=32**2)menu.push('slide')}
  return {id:'r'+i,kind:'run',index:i,menu,owners:owners(r.edgeIds),features:[r.axis,r.length,byte(h),byte(y),adj.get(M.key(r.a)).length,adj.get(M.key(r.b)).length],boundary:r.edgeIds};
 });
 const rectangles=F.rectangles(graph),limit=Math.max(16,Math.min(100,Math.ceil(graph.edges.length/65)));
 const frames=rectangles.slice(0,limit).map((r,i)=>{
  let q=r.corners.map(project),u=squared(sub(q[1],q[0])),v=squared(sub(q[3],q[0])),menu=['frame','open'];
  if(Math.min(u,v)>=8**2)menu.push('net');
  if(q.every(p=>p[1]===q[0][1])&&Math.min(u,v)>=8**2)menu.push('deck');
  return {id:'s'+i,kind:'rectangle',index:i,menu,owners:owners(r.boundary),features:[r.axes[0],r.axes[1],r.sideUnits[0],r.sideUnits[1],byte(u),byte(v)],boundary:r.boundary};
 });
 return {runs,frames,found:rectangles.length};
}
function choose(graph,fr,receipt){
 let cat=catalogue(graph,fr),actors=receipt.terminal.map(a=>({...a,tape:a.tape.slice(),k:a.k.slice(),roots:a.roots.slice()}));
 // Every option receives a real execution of the actor's incumbent native tape.
 // Ownership arises from committed edges; stopped actors retain the right to abstain.
 const stats=actors.map(a=>({actor:a.actor,kid:a.kid,stopped:a.stopped,ballots:0,executions:0,wins:0,roles:{}})),glyphs=new Set(),records=[];
 for(let c of [...cat.runs,...cat.frames]){
  let votes=[],totals=c.menu.map(()=>0);
  if(c.menu.length>1)for(let id of c.owners){
   let a=actors[id];if(a.stopped)continue;
   // Exact finite tensor and Euler-coefficient combination, rooted in the actors' K states.
   let peers=c.owners.filter(i=>i!==id&&!actors[i].stopped),peer=peers.length?actors[peers[0]]:null;
   let roots=peer?E.tensor(a.roots,peer.roots):a.roots.slice(),poly=E.euler(roots),signal=fold(a.k.concat(roots,poly));
   let before=a.tape.slice(),memory=a.memory,features=fold(c.features),choices=c.menu.map((role,j)=>{
    let input=[a.memory,a.mail,signal,features,names.indexOf(role),c.index%256,a.kid,fold(c.features.concat([c.kind==='run'?0:1,j,c.owners.length]))].map(byte);
    let run=execute(before,input);for(let step of run.steps)for(let p of step.path)glyphs.add(p.g);
    let score=run.r[0]*256+(run.r[7]^run.stream.at(-1));
    return {role,input,output:run.r,score,next:run.next,streamEnd:run.stream.at(-1)};
   });
   // The best (lowest) native score is this actor's vote. All actor rankings count in aggregate.
   let order=choices.map((_,i)=>i).sort((i,j)=>choices[i].score-choices[j].score||i-j);
   for(let i=0;i<order.length;i++)totals[order[i]]+=i;
   let picked=choices[order[0]];a.tape=picked.next.slice();a.memory=byte(memory^picked.output[2]);a.mail=picked.streamEnd;
   stats[id].ballots++;stats[id].executions+=choices.length;stats[id].roles[picked.role]=(stats[id].roles[picked.role]||0)+1;
   votes.push({actor:id,peer:peer?.actor??null,k:a.k,roots,poly,before,memory,choices,preferred:picked.role,rank:order.map(i=>choices[i].role)});
  }
  let winner=votes.length?c.menu.reduce((i,role,j)=>totals[j]<totals[i]?j:i,0):0,role=c.menu[winner];
  for(let v of votes)if(v.preferred===role)stats[v.actor].wins++;
  records.push({id:c.id,kind:c.kind,index:c.index,menu:c.menu,owners:c.owners,features:c.features,votes,totals,role});
 }
 return {version:'native-play-v6',records,stats,glyphs:[...glyphs].sort((a,b)=>a-b),runs:cat.runs.length,frames:cat.frames.length,found:cat.found,terminal:actors.map(a=>({actor:a.actor,tape:a.tape,memory:a.memory,mail:a.mail}))};
}
function audit(graph,fr,receipt,ledger){
 let expected=choose(graph,fr,receipt),same=JSON.stringify(expected)===JSON.stringify(ledger);
 return {valid:same,records:expected.records.length,ballots:expected.stats.reduce((n,a)=>n+a.ballots,0),executions:expected.stats.reduce((n,a)=>n+a.executions,0),activeVoters:expected.stats.filter(a=>a.ballots).length,glyphs:expected.glyphs.length};
}
G.PlayDecisions={catalogue,choose,audit,names};
})(globalThis);
