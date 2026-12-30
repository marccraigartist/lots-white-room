/* THE SPACE BETWEEN · LOTS47. Shared body, shared material, no requested object. */
importScripts('create.js','jewellery-human-territory.js');
(()=>{
'use strict';
const T=Territory,MAX=48,METAL=180,TAU=T.TAU,copy=x=>JSON.parse(JSON.stringify(x));
const OPS={
 MARK:'grow',ACT:'grow',LIFT:'grow',WEAVE:'weave',CROWN:'wrap',FOLD:'wrap',BRAID:'weave',CROSS:'bridge',FORK:'branch',
 SUTURE:'repair',SCAR:'repair',SEAM:'repair',GATHER:'branch',TILT:'reshape',RECODE:'reshape',SKIN:'reshape',PENUMBRA:'reshape',
 DROP:'release',EXPEL:'release',PRUNE:'release',SEPARATE:'release','PORT / REFUSE':'release',REST:'rest',HORIZON:'end',THRESHOLD:'end',REGRET:'end'
};
function run(seed,K=.55,langlands=false,zone='hand'){
 let people=seed.match(/../g).map((m,i)=>{let a=artist(parseInt(m,16),i);a.tape=bootstrap(a);a.active=true;a.inbox=0;return a});
 let edges=[],scars=[],events=[],rounds=[],nextId=1,alloy=0,at=0,parts=T.body(K,0,zone);zone=parts.zone;const scale=T.territory(zone).scale,work=T.working(parts);
 const used=()=>edges.reduce((s,e)=>s+e.units,0);
 const scene=()=>({edges:copy(edges),scars:copy(scars),metal:METAL-used(),active:people.filter(a=>a.active).length,round:at,alloy});
 const pathOf=x=>x.steps.flatMap(s=>s.path.map(p=>language.names[p.g]));
 const sites=()=>edges.flatMap(e=>[e.a,e.b]);
 const pick=(list,v)=>list.length?list[v%list.length]:null;
 const S=(v,k)=>v[k%v.length],sym=x=>(x-127.5)/127.5;
 function site(v,k=0){let part=work[S(v,k)%work.length],[lo,hi]=T.range(parts,part);return {part,t:lo+(hi-lo)*(.02+.96*S(v,k+1)/255),angle:S(v,k+2)/255*TAU,gap:scale*(.055+.30*(S(v,k+3)/255)**2)}}
 function sense(a,peer,r,tag){
  let p=a.site||{part:work[a.index%work.length],t:.5,angle:0,gap:.05},w=T.sitePoint(p,parts);
  let nearest=sites().reduce((n,s)=>Math.min(n,T.norm(T.sub(T.sitePoint(s,parts),w))),2.55);
  let skin=parts[p.part],pressure=Math.round(Math.min(255,80*T.distance(w,parts)+K*65)),density=Math.round(T.clamp(nearest/.01,0,255));
  return [a.memory,peer?.inbox??0,Math.round((used()/METAL)*255),a.goal,r&255,a.index,(p.part*19+pressure+tag)&255,(a.inbox^density)&255];
 }
 function arithmetic(v){
   let a=[sym(S(v,4)),sym(S(v,5))],b=[sym(S(v,6)),sym(S(v,7))],c=[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],q=c[0]**2+c[1]**2;
   if(!langlands)return {name:'local field',turn:sym(S(v,10))*Math.PI*.9,rise:.04+.39*(S(v,11)/255)**2};
   let type=S(v,11)%3,p=1+S(v,12)%8,h=1+S(v,13)%8;
   if(type===0)return {name:'complex tensor weights',a,b,c,turn:Math.atan2(c[1],c[0]),rise:.06+.30*T.norm(c)};
   if(type===1){let root=q>1e-8?[c[0]/q,-c[1]/q]:[0,0];return{name:'Euler-factor zero',c,root,turn:Math.atan2(root[1],root[0]),rise:.04+Math.min(.52,T.norm(root)*.1)}}
   return{name:'real Weil weights · artistic sum/difference',p,h,sum:p+h,difference:Math.abs(p-h),turn:(p-h)*Math.PI/7,rise:.07+Math.abs(p-h)*.065};
 }
 function form(a,op,v){
  let math=arithmetic(v),note={op,math},all=sites(),base=copy(pick(all,S(v,3))||a.site||site(v,2));
  if(op==='end'){a.active=false;return {...note,result:'withdrew'}}
  if(op==='rest')return {...note,result:'rested'};
  if(op==='observe'){a.site=site(v,3);return {...note,result:'observed skin and void',site:a.site}}
  if(op==='release'){
    if(!edges.length)return {...note,result:'nothing to dismantle'};
    let e=edges.splice(S(v,4)%edges.length,1)[0];scars.push({a:e.a,b:e.b,wrap:e.wrap,wave:e.wave,rise:e.rise,id:e.id,round:at});
    return {...note,result:'metal returned; encounter retained',element:e.id,units:e.units};
  }
  if(op==='reshape'){
    let e=pick(edges,S(v,3));if(!e)return {...note,result:'no material to reshape'};
    e.rise=T.clamp(e.rise+sym(S(v,5))*.25*scale,0.02,.88*scale);e.twist=T.clamp(e.twist+sym(S(v,6))*.85,-2.4,2.4);
    e.wave=T.clamp(e.wave+sym(S(v,7))*.55,-1.2,1.2);
    // Both connection sites are retained; the intervening void is what changes.
    return {...note,result:'void reshaped',element:e.id,rise:e.rise};
  }
  if(used()>=METAL)return {...note,result:'no unused metal'};
  let start=base,end,wrap=0,rise=math.rise*scale,repair=null;
  // Independent body contact is always possible; no anchor or bracelet is supplied.
  if(!all.length||S(v,4)%5===0)start=copy(a.site||site(v,6));
  if(op==='repair'&&scars.length){
    repair=pick(scars,S(v,5));start=copy(repair.a);end=copy(repair.b);wrap=repair.wrap;rise=T.clamp(repair.rise+sym(S(v,9))*.16*scale,.04,.70*scale);
  }else if(op==='bridge'&&all.length>1){
    let options=all.filter(x=>T.norm(T.sub(T.sitePoint(x,parts),T.sitePoint(start,parts)))>.13);
    let target=pick(options,S(v,6));if(target)end=copy(target);
  }
  if(!end){
    // Local growth, with an optional topological return around exactly this body part.
    let dt=sym(S(v,7))*.40,angle=math.turn+sym(S(v,8))*.65;
    end={part:start.part,t:T.limitT(parts,start.part,start.t+dt),angle:start.angle+angle,gap:T.clamp(start.gap+sym(S(v,9))*.10*scale,.045,.47*scale)};
    if(op==='wrap'||(op==='weave'&&S(v,6)%3===0)){wrap=S(v,6)%2===0?-1:1;end=copy(start);if(S(v,17)%3!==0)end.t=T.limitT(parts,start.part,start.t+dt*.50);rise=(.02+math.rise*.5)*scale;}
    if(op==='branch'&&S(v,12)%3===0){end=site(v,11);let d=T.norm(T.sub(T.sitePoint(start,parts),T.sitePoint(end,parts)));if(d>2.0){end.part=start.part;end.t=T.limitT(parts,start.part,start.t+dt)}}
  }
  // Local force: an output selects attraction or repulsion relative to a neighbouring
  // existing surface site; it changes the geometry rather than just its colour.
  if(!repair&&op!=='wrap'&&op!=='bridge'){
    const near=all.filter(x=>x.part===end.part&&T.norm(T.sub(T.sitePoint(x,parts),T.sitePoint(end,parts)))>.075);
    if(near.length){let target=near.reduce((b,x)=>T.norm(T.sub(T.sitePoint(x,parts),T.sitePoint(end,parts)))<T.norm(T.sub(T.sitePoint(b,parts),T.sitePoint(end,parts)))?x:b),force=sym(S(v,18))*.42,turn=((target.angle-end.angle+Math.PI)%TAU+TAU)%TAU-Math.PI;
       end.t=T.limitT(parts,end.part,end.t+force*(target.t-end.t));end.angle+=force*turn;note.field={force,target:copy(target)};}
  }
  // Metal amount, foil width, taper and twist are outputs, not type templates.
  let n=Math.min(METAL-used(),1+S(v,13)%8),e={id:nextId++,owner:a.index,a:start,b:end,wrap,units:n,width:scale*(.035+n*.025+S(v,14)/255*.065),thickness:scale*(.022+n*.004),taper:.24+S(v,15)/255*.72,twist:sym(S(v,16))*1.7,wave:sym(S(v,17))*.88,rise:T.clamp(rise,.025,.75*scale),alloy};
  if(op==='weave'){e.lattice=scale*(.045+S(v,18)/255*.12);e.width*=.68;}edges.push(e);a.site=copy(end);
  // The branching glyph can give rise to additional local material limbs. Each consumes stock.
  const buds=[];
  if(op==='branch'){
    let count=1+S(v,19)%2;
    for(let j=0;j<count&&used()<METAL;j++){
      let u=Math.min(METAL-used(),1+S(v,20+j)%3),end2={part:end.part,t:T.limitT(parts,end.part,end.t+sym(S(v,22+j))*.22),angle:end.angle+(j?1:-1)*(.45+S(v,24+j)/255*1.55),gap:T.clamp(end.gap+sym(S(v,26+j))*.08*scale,.045,.47*scale)};
      let child={...e,id:nextId++,a:copy(end),b:end2,wrap:0,units:u,width:scale*(.026+u*.023),thickness:scale*(.022+u*.004),rise:scale*(.08+S(v,28+j)/255*.23),twist:sym(S(v,30+j)),wave:sym(S(v,32+j))*.5};
      edges.push(child);buds.push(child.id);
    }
  }
  if(op==='weave'&&used()<METAL){let mate={...e,id:nextId++,units:Math.min(METAL-used(),1+S(v,20)%4),width:e.width*.82,lattice:-e.lattice,wave:-e.wave,twist:-e.twist};edges.push(mate);buds.push(mate.id)}
  let pts=T.curve(e,parts),clearance=pts.map(p=>T.distance(p,parts)),ends=T.norm(T.sub(pts[0],pts.at(-1)));
  return {...note,result:repair?'scar rejoined':op==='wrap'?'material followed the body around':op==='bridge'?'sites connected':op==='branch'?'material branched':op==='weave'?'interleaved material paths':'material grew',element:e.id,buds,units:n,siteA:start,siteB:end,wrap,minClearance:Math.min(...clearance),meanClearance:clearance.reduce((s,x)=>s+x,0)/clearance.length,closed:ends<.035};
 }
 // One compulsory body encounter each, in six mutually visible encounters.
 for(let j=0;j<12;j+=2){
   let a=people[j],b=people[j+1],outs=[];
   for(let [p,other] of [[a,b],[b,a]]){
     let scan=execute(p.tape,[p.memory,other.memory,Math.round(K*255),p.goal,0,p.index,0,other.goal]);let v=scan.r.concat(scan.stream,scan.next),q=site(v,2),pos=T.sitePoint(q,parts);
     let reading=Math.round(T.clamp(T.distance(pos,parts)*200,0,255)),o=execute(scan.next,[p.memory,other.memory,(q.part*17)&255,reading,0,p.index,Math.round(K*255),scan.r[2]]);
     outs.push({p,other,scan,o,q,reading,tapeBefore:p.tape.slice(),mem:p.memory,message:o.r[0]^o.stream.at(-1)});
   }
   for(let i=0;i<2;i++){let {p,other,o,q,reading,tapeBefore,mem,message}=outs[i];p.site=q;p.tape=o.next.slice();p.inbox=outs[1-i].message;p.memory=o.r[1]^p.inbox;p.goal=o.r[2];
     events.push({round:0,lot:p.index+1,peer:other.index+1,action:'compulsory body encounter',site:q,reading,sent:message,received:p.inbox,tapeBefore,tapeAfter:p.tape.slice(),memoryBefore:mem,memoryAfter:p.memory,trace:pathOf(o),state:scene()});}
 }
 for(let a of people){
   let before=a.tape.slice(),o=execute(a.tape,sense(a,null,0,71));a.tape=o.next.slice();a.active=!!(o.r[0]&1);a.memory=o.r[1]^a.inbox;a.goal=o.r[2];
   events.push({round:0,lot:a.index+1,action:a.active?'remained':'declined further participation',trace:pathOf(o),tapeBefore:before,tapeAfter:a.tape.slice(),state:scene()});
 }
 alloy=people.reduce((s,a)=>s+a.goal+a.memory,0)%4;rounds.push({round:0,state:scene()});
 for(let r=1;r<=MAX&&people.some(a=>a.active);r++){
   at=r;parts=T.body(K,r,zone);
   for(let a of people.filter(a=>a.active)){
     if(!a.active)continue;
     let scan=execute(a.tape,sense(a,null,r,0)),peer=people.filter(b=>b!==a)[scan.r[0]%11],obs=sense(a,peer,r,scan.r[1]),maker=execute(a.tape,obs),options=[];
     for(let j=0;j<2+maker.r[1]%4;j++){
       let t=maker.next.slice(),k=(maker.r[3]+j*13)%t.length;if(j&&(maker.r[4]&1))t[k]^=peer.tape[(k+j)%peer.tape.length];
       let in2=obs.slice();in2[6]^=maker.stream[j%maker.stream.length];in2[7]^=j;
       let z=execute(t,in2),v=z.r.concat(z.stream,z.next),g=(z.r[0]+z.stream.at(-1))%47,glyph=language.names[g],decoded=readGlyph(g,z.r[1]&15),op=OPS[glyph]||'observe';
       let judge=execute(a.tape,[decoded.value,z.r[2],z.r[3],a.goal,peer.inbox,r,j,a.memory]),score=judge.r[maker.r[3]%8]^judge.stream.at(-1);
       options.push({j,z,v,g,glyph,decoded,op,score});
     }
     let c=options.reduce((p,q)=>q.score<p.score?q:p),old=a.tape.slice(),oldMemory=a.memory;a.tape=c.z.next.slice();a.memory=c.z.r[1]^a.inbox;a.goal=c.z.r[2];let msg=c.decoded.value^c.z.r[6];peer.inbox=msg;
     let change=form(a,c.op,c.v);if(c.op!=='end'&&c.z.r[7]%13===0){a.active=false;change.withdrawal=true}
     events.push({round:r,lot:a.index+1,peer:peer.index+1,action:c.op,glyph:c.glyph,operand:c.decoded.args,glyphResult:c.decoded.result,sent:msg,tapeBefore:old,tapeAfter:a.tape.slice(),memoryBefore:oldMemory,memoryAfter:a.memory,chosen:c.j,candidates:options.map(o=>({glyph:o.glyph,action:o.op,score:o.score})),trace:pathOf(c.z),change,state:scene()});
   }rounds.push({round:r,state:scene()});
 }
 return {seed,K,langlands,zone,limits:{rounds:MAX,metal:METAL},events,rounds,roundCount:at,stop:people.some(a=>a.active)?'external round ceiling':'all withdrew or declined',final:scene(),tapes:people.map(a=>a.tape),glyphs:language.names};
}
self.fiveTerritoriesRun=run;
self.onmessage=async e=>{try{let {seed,K,langlands,zone}=e.data;await T.load(zone);if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Invalid seed');self.postMessage({ok:true,...run(seed,T.clamp(Number(K)||0,0,1),!!langlands,zone)})}catch(error){self.postMessage({ok:false,error:String(error)})}};
})();
