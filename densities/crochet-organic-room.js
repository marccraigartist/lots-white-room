/* Stateful LOTS47 room: resumable sessions, binding-aware input, protected stitch history. Native interpreter unchanged. */
'use strict';
const CrochetEncounter=(()=>{
 const CAP=3200, VISITS=360, PASSES=30, MAX_GESTURES=96, VERSION='4.0';
 function settings(rounds=30,cycles=1){
  rounds=Number(rounds);
  if(!Number.isInteger(rounds)||rounds<1||rounds>100)throw Error('Round ceiling must be from 1 to 100');
  if(!Number.isInteger(cycles)||cycles<1||cycles>12)throw Error('Growth cycles must be 1–12');
  let extra=Math.max(0,rounds-30)/70;
  return {rounds:rounds*cycles,roundsPerCycle:rounds,cycles,stitches:Math.min(24000,Math.round((CAP+20800*extra)*cycles)),maxGestures:Math.round(MAX_GESTURES+864*extra)};
 }
 const empty=(limits=settings())=>({limits:{...limits},rings:[],partial:[],cursor:0,dir:1,fastened:false,count:0,history:[],turns:0});
 const rim=s=>s.rings.at(-1)||[], mod=(a,n)=>((a%n)+n)%n, byte=x=>x&255;
 const idx=(s,i)=>mod(s.dir*i,rim(s).length);
 function can(s,op){
  if(op==='start')return !s.rings.length;
  if(op==='frog')return s.history.length>0;
  if(!s.rings.length||s.fastened)return false;
  if(op==='turn'||op==='fasten')return s.cursor===0&&s.partial.length===0;
  if(s.rings.length-1>=s.limits.rounds)return false;
  if(op==='dc')return s.count+1<=s.limits.stitches&&s.cursor<rim(s).length;
  if(op==='inc')return s.count+2<=s.limits.stitches&&s.cursor<rim(s).length;
  if(op==='dec')return s.count+1<=s.limits.stitches&&s.cursor+1<rim(s).length&&s.partial.length+rim(s).length-s.cursor-1>=3;
  return false;
 }
 function apply(s,e,record=true){
  if(!can(s,e.op))throw Error('Illegal '+e.op);
  if(['start','dc','inc','dec'].includes(e.op)&&(!OrganicGeometry.valid(e.shape)||!OrganicGeometry.valid(e.peerShape)))throw Error('Invalid geometric decision');
  if(e.op==='start'){
   if(!Number.isInteger(e.n)||e.n<3||e.n>36)throw Error('Foundation');
   s.rings.push(Array.from({length:e.n},(_,i)=>({p:[],op:'ch',who:e.who,t:128,loop:0,serial:i,shape:e.shape.slice(),peerShape:e.peerShape.slice()})));
   s.count=e.n;
  }else if(e.op==='turn'){s.dir*=-1;s.turns++}
  else if(e.op==='fasten')s.fastened=true;
  else if(e.op==='frog'){
   const kept=s.history.slice(0,Math.max(0,s.history.length-e.n));
   const q=empty(s.limits);for(const h of kept)apply(q,h);
   Object.assign(s,q);return;
  }else{
   const base=rim(s), p=[idx(s,s.cursor)];
   if(e.op==='dec')p.push(idx(s,s.cursor+1));
   const n=e.op==='inc'?2:1;
   for(let i=0;i<n;i++)s.partial.push({p:p.slice(),op:e.op,who:e.who,t:e.t,loop:e.loop,serial:s.count+i,shape:e.shape.slice(),peerShape:e.peerShape.slice(),slot:n===2?(i?1:-1):0,way:s.dir});
   s.count+=n;s.cursor+=p.length;
   if(s.cursor===base.length){
    if(s.partial.length<3)throw Error('Rim collapsed');
    s.rings.push(s.partial);s.partial=[];s.cursor=0;s.dir=1;
   }
  }
  if(record)s.history.push({...e});
 }
 function check(s){
  let n=s.rings.reduce((v,r)=>v+r.length,0)+s.partial.length;
  if(n!==s.count||n>s.limits.stitches||s.rings.length-1>s.limits.rounds||(s.rings.length-1===s.limits.rounds&&s.partial.length>0)||s.rings.some(r=>r.length<3)||s.cursor<0||(rim(s).length&&s.cursor>=rim(s).length))throw Error('State invariant');
  if(!rim(s).length&&(s.count||s.cursor||s.partial.length||s.fastened))throw Error('Empty invariant');
  for(let j=1;j<s.rings.length;j++){
   let row=s.rings[j],prev=s.rings[j-1],used=new Set(row.flatMap(c=>c.p));
   if(used.size!==prev.length||row.some(c=>c.p.some(i=>i<0||i>=prev.length)))throw Error('Ancestry invariant');
  }
  if(s.partial.some(c=>c.p.some(i=>i<0||i>=rim(s).length)))throw Error('Partial ancestry');
  if(s.rings.concat([s.partial]).some(row=>row.some(c=>!OrganicGeometry.valid(c.shape)||!OrganicGeometry.valid(c.peerShape))))throw Error('Geometry invariant');
  return true;
 }
 const summary=s=>({count:s.count,rounds:Math.max(0,s.rings.length-1),rim:rim(s).length,cursor:s.cursor,partial:s.partial.length,dir:s.dir,fastened:s.fastened,turns:s.turns});
 function sense(s){
  let r=rim(s), p=s.partial, upcoming=r.length?r[idx(s,s.cursor)]:null;
  let grow=p.reduce((v,c)=>v+(c.op==='inc'?1:c.op==='dec'?-1:0),0);
  let tension=p.length?Math.floor(p.reduce((v,c)=>v+c.t,0)/p.length):128;
  let end=s.history.at(-1);
  return [byte(s.count),byte(r.length),byte(s.rings.length*17+s.cursor),byte(p.length+grow*11),byte(tension^((upcoming?.t??128))),byte(s.dir===1?0:127),byte((s.fastened?128:0)|(end?['start','dc','inc','dec','turn','fasten'].indexOf(end.op)+1:0)),byte((s.count>>8)^s.turns)];
 }
 function pattern(s){
  if(!s.count)return 'Untouched thread. No foundation or stitch was made.';
  let out=['UK crochet terms. ch = chain; dc = double crochet; inc = 2 dc in one; dec = dc2tog. BLO/FLO = back/front loop only.','Continuous working yarn; slip-stitch joins and turning chains are not counted as body stitches.','Digital stitch-topology study; six signed geometric choices per working encounter are in the JSON trace. Yarn tension and physical manufacture have not been tested.'];
  let n=0,cursor=0,round=1,partial=[],direction=1,fastened=false;
  const flush=(closed)=>{if(partial.length){out.push('Round '+round+(closed?' · join':' · unfinished')+': '+partial.map(x=>x.op+(x.loop===1?' BLO':x.loop===2?' FLO':'')+(x.n>1?' × '+x.n:'')).join(', '));partial=[];if(closed)round++}};
  let next=0;
  for(let e of s.history){
   if(e.op==='start'){n=e.n;out.push('Foundation: ch '+n+', join with sl st.');continue}
   if(e.op==='turn'){direction*=-1;out.push('Turn working direction before round '+round+'.');continue}
   if(e.op==='fasten'){out.push('Fasten off.');fastened=true;continue}
   if(cursor===0&&partial.length===0)out.push('Round '+round+': ch 1.');
   let last=partial.at(-1);if(last&&last.op===e.op&&last.loop===e.loop)last.n++;else partial.push({op:e.op,loop:e.loop,n:1});
   cursor+=e.op==='dec'?2:1;next+=e.op==='inc'?2:1;
   if(cursor===n){flush(true);out.push('  '+next+' body stitches. Sl st to first dc.');n=next;cursor=next=0;direction=1}
  }
  flush(false);if(!fastened)out.push('Working loop left live; no automatic fastening or finishing.');
  out.push('Total current body/foundation loops: '+s.count);
  return out.join('\n');
 }
 function session(seed,limits={}){
  if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Seed must contain twelve bytes');
  let config=settings(limits.rounds??30,limits.cycles??1),s=empty(config),events=[],invitations=[],messages=[],glyphCount={},peers=seed.match(/../g).map((x,i)=>{let a=artist(parseInt(x,16),i);a.tape=bootstrap(a);return Object.assign(a,{status:'ready',visits:0,last:0,previousK:0})});
  let cycle=1,pass=0,floor=0,external=null,stopped='Growth-cycle ceiling or voluntary withdrawal.';
  s.limits.rounds=config.roundsPerCycle;
  const canFrog=()=>s.history.length>floor;
  // A visit receives live state, a peer message and the participant's own memory.
  // Each legal action is proposed and assessed through its incumbent native LOTS tape.
  function choose(a,actions,obs,peer,pass){
   let gen=execute(a.tape,obs),best,options=[];
   for(let k=0;k<actions.length;k++){
    let input=obs.slice();input[6]^=k;input[7]^=gen.stream[k%gen.stream.length];
    let trial=execute(gen.next,input),v=trial.r.concat(trial.stream,trial.next).slice(0,20);
    let judge=execute(a.tape,[...v.slice(0,4),a.goal,peer,byte(pass),byte(k)]);
    let score=(judge.r[gen.r[3]%8]^judge.stream.at(-1))&255;
    options.push({action:actions[k],score,registers:v.slice(0,8)});
    if(!best||score<best.score)best={action:actions[k],score,v,trial};
   }
   a.tape=best.trial.next;
   return {...best,options,glyphs:best.trial.steps.flatMap(t=>t.path.map(p=>language.names[p.g])).filter(Boolean)};
  }
  function observe(a,peer,pass){
   let e=sense(s);
   return [a.memory^e[0],peer,e[1]^e[6],a.goal^e[3],byte(pass)^e[2],a.index^e[5],e[4]^e[7]^(external?.sense??0),a.last^e[6]].map(byte);
  }
  function actions(){
   if(!s.rings.length)return ['start','rest','signal','retire'];
   if(s.fastened)return [...(canFrog()?['frog']:[]),'rest','signal','retire'];
   let list=['rest','signal','retire',...(canFrog()?['frog']:[])];
   if(can(s,'dc'))list.push('work');
   if(can(s,'inc'))list.push('expand');
   if(can(s,'dec'))list.push('contract');
   if(can(s,'turn'))list.push('turn','fasten');
   return list;
  }
  function gesture(a,mode,base,k,who,shape,peerShape){
   // At every stitch the current thread is sensed again. The signed product and
   // tail reversal are numerical analogues of the original crochet's two maps.
   let o=sense(s),v=base.v;
   let weights=Array.from({length:12},(_,i)=>1+((v[i%v.length]^o[(i+k)%8])%7));
   let factors=Array.from({length:4},(_,i)=>[1,2,3,-3,-2,4,-1][((v[(i+7)%v.length]^o[(i+2)%8])%7)]);
   let products=weights.flatMap(x=>factors.map(y=>x*y)),cut=(v[11%v.length]^o[2])%49;
   let ordered=products.slice(0,cut).concat(products.slice(cut).reverse());
   let g=(a.tape[(k+o[2])%a.tape.length]+v[(k+2)%v.length])%47;
   let gg=readGlyph(g,(o[0]^o[1]^o[3]^a.memory^k)&15),q=ordered[(gg.value+o[2]+k)%48];
   let op=mode==='expand'?'inc':mode==='contract'?'dec':q>=8?'inc':q<=-12?'dec':'dc';
   if(!can(s,op))op='dc';
   if(!can(s,op))return null;
   let t=byte(gg.value^o[4]^v[(k+9)%v.length]),loop=(t^v[3])%3;
   // Only ordinary dc/inc can use a single loop; reductions stay through both.
   if(op==='dec')loop=0;
   a.memory=crossWord(a.memory,gg.value^o[6]);
   let e={op,who,t,loop,shape:shape.slice(),peerShape:peerShape.slice(),glyph:gg.glyph||language.names[g],q,observation:o};
   glyphCount[language.names[g]]=(glyphCount[language.names[g]]||0)+1;
   return e;
  }
  function input(a,peer,readK,stage){
   const base=observe(a,peer,pass),K=readK({who:a.index,memory:a.memory,lastMessage:a.last,previousK:a.previousK,stage,cycle});
   const native=ShadowInputs.encode(base,K.vector,K.mask);
   a.previousK=K.vector.reduce((v,x)=>v^x,0);
   return {base,K,native};
  }
  function beginCycle(c){cycle=c;s.limits.rounds=config.roundsPerCycle*c}
  function invite(who,neighbor,readK){
   const a=peers[who];if(a.status!=='waiting')return null;
   external=neighbor;pass=cycle*16;
   const peer=external?.message??a.last,obs=input(a,peer,readK,'invitation'),dec=choose(a,['return','wait','withdraw'],obs.native,peer,pass);
   a.status=dec.action==='return'?'ready':dec.action==='wait'?'waiting':'withdrawn';
   const e={cycle,who,eventCount:events.length,action:dec.action,K:obs.K,baseInput:obs.base,nativeInput:obs.native,alternatives:dec.options,external:external?{...external}:null,memory:a.memory,tape:a.tape.slice(),status:a.status};
   invitations.push(e);return e;
  }
  function step(who,{neighbor=null,readK,gestureCeiling=config.maxGestures,mandatory=false,sweep=0}){
   const a=peers[who];if(!mandatory&&a.status!=='ready')return null;
   if(mandatory&&a.visits!==0)throw Error('Repeated compulsory encounter');
   external=neighbor;pass=(cycle-1)*16+sweep;
    let before=summary(s),obsBefore=sense(s);
    let prior=messages.filter(m=>m.who!==a.index),b=prior.length?prior[(a.memory+a.last)%prior.length]:null,peer=b?.message??0;
    if(external)peer=external.message;
    let obs=input(a,peer,readK,'encounter'),decision=choose(a,actions(),obs.native,peer,pass),v=decision.v,edits=[];
    const edit=e=>{apply(s,e);edits.push(e)};
    let action=decision.action,geometry=null;
    let shape=OrganicGeometry.zero(),peerShape=OrganicGeometry.valid(external?.shape)?external.shape.slice():OrganicGeometry.zero(),geometryGlyphs=[];
    if(['start','work','expand','contract'].includes(action)){
     let selections=[];
     for(let axis=0;axis<6;axis++){
      const inp=obs.native.slice();inp[axis]^=byte((axis+1)*37);inp[7]^=byte(shape.reduce((s,x,i)=>s+(x+2)*(i+1),0)*13);
      const beforeTape=a.tape.slice(),choice=choose(a,['-2','-1','0','1','2'],inp,peer,pass);
      shape[axis]=Number(choice.action);geometryGlyphs.push(...choice.glyphs);
      selections.push({axis:OrganicGeometry.axes[axis],choice:shape[axis],input:inp,alternatives:choice.options,beforeTape,afterTape:a.tape.slice()});
     }
     geometry={shape:shape.slice(),peerShape:peerShape.slice(),selections};
    }
    if(action==='start')edit({op:'start',n:6+v[0]%25,who,shape:shape.slice(),peerShape:peerShape.slice()});
    else if(action==='frog')edit({op:'frog',n:1+v[1]%Math.min(48,s.history.length-floor),who});
    else if(action==='turn'||action==='fasten')edit({op:action,who});
    else if(['work','expand','contract'].includes(action)){
     let budget=1+(config.maxGestures===MAX_GESTURES?v[2]:(v[2]*256+v[8]))%config.maxGestures;
     for(let k=0;k<Math.min(budget,gestureCeiling);k++){
      const e=gesture(a,action,decision,k,who,shape,peerShape);if(!e)break;
      edit(e);
     }
    }
    let glyph=readGlyph(v[0],v[1]),message=crossWord(glyph.value,v[6]);
    a.last=message;a.memory=crossWord(a.memory,message);a.visits++;
    messages.push({who,message});
    // Independently assess two possible future commitments after the physical edits.
    // Returning is not compulsory. Retirement is irrevocable within this run.
    const afterK=input(a,message,readK,'after');
    const consent=action==='retire'?null:choose(a,['return','wait','withdraw'],afterK.native,message,pass);
    a.status=action==='retire'||consent?.action==='withdraw'?'withdrawn':consent?.action==='wait'?'waiting':'ready';
    let gnames=decision.glyphs.concat(geometryGlyphs,consent?.glyphs??[]);for(const name of gnames)glyphCount[name]=(glyphCount[name]||0)+1;
    check(s);
    const event={cycle,sweep,pass:pass+1,who,mandatory,action,geometry,before,after:summary(s),observation:obsBefore,K:obs.K,baseInput:obs.base,nativeInput:obs.native,afterK:afterK.K,afterBaseInput:afterK.base,afterNativeInput:afterK.native,peer:external?external.who:b?.who??null,peerRoom:external?.room??null,external:external?{...external}:null,peerMessage:peer,message,glyph:glyph.glyph,executionGlyphs:[...new Set(gnames)],edits,alternatives:decision.options,return:a.status==='ready',status:a.status,consent:consent?.options??[],memory:a.memory,tape:a.tape.slice(),protectedHistory:floor};
    events.push(event);return event;
  }
  function record(){check(s);return {version:VERSION,seed,events,invitations,final:summary(s),glyphCount,stopped,visits:peers.map(a=>a.visits),statuses:peers.map(a=>a.status),pattern:pattern(s),limits:{...config}}}
  // Protect the existing prefix whenever an actual environmental binding forms.
  // Frogging is still available on subsequent, unbound work.
  function protect(){floor=s.history.length}
  function lastMessage(){return messages.at(-1)??null}
  return {state:s,step,invite,beginCycle,protect,record,lastMessage,events,status:who=>peers[who].status,counts:()=>peers.reduce((o,a)=>(o[a.status]++,o),{ready:0,waiting:0,withdrawn:0})};
 }
 function replay(events,n,limits=settings()){let s=empty(limits);for(let i=0;i<n;i++)for(const e of events[i].edits)apply(s,e);check(s);return s}
 return {CAP,VISITS,PASSES,VERSION,settings,empty,can,apply,check,sense,summary,pattern,session,replay};
})();
