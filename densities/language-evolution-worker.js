"use strict";
if(typeof importScripts==='function') importScripts('emergent-worker.js');
// Six-stage extension. No glyph-to-role dictionary or winning word order is installed.
// The finite perceptual task, semantic slots, candidate grammar space and feedback are authored.
const EV=(()=>{
 const PHASES=['Names','Relationships','Grammar','Past','Possible futures','Communication about communication'];
 const SLOT=['A','B','R','T','M'],TYPES=[0,0,1,2,3],TYPE_NAMES=['entity','relation','time','modality'];
 const N=12,G=47, hash=E.hash, mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
 const rng=s=>{let x=s>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}};
 const int=(R,n)=>Math.floor(R()*n);
 function shuffle(a,R){a=[...a];for(let i=a.length-1;i>0;i--){let j=int(R,i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 const phaseSlots=p=>p===2?[0,1]:p===3?[0,1,2]:p===4?[0,1,2,3]:[0,1,2,3,4];
 const key=v=>v.join('.'), skey=o=>key(o.v);
 const permutations=(slots,n)=>n===0?[[]]:slots.flatMap(s=>permutations(slots.filter(v=>v!==s),n-1).map(p=>[s,...p]));
 const PERM=Object.fromEntries([2,3,4,5,6].map(p=>[p,Object.fromEntries(Array.from({length:phaseSlots(p).length},(_,i)=>[i+1,permutations(phaseSlots(p),i+1)]))]));
 function initAgent(a){
  if(a.adv)return;
  a.adv={lex:Array.from({length:4},(_,t)=>Array.from({length:G},(_,g)=>t===0?a.lex[g].slice(0,4):[0,0,0,0])),precedence:Array(25).fill(0),hol:{},strategy:[0,0,0,0],uses:[0,0,0,0],silent:0,refused:0,accepted:0,observed:0,policyTrace:[]};
 }
 function create(seed='first encounter',roundsPerPhase=4){
  let S=E.create(seed);S.version=2;S.phase=1;S.phaseRound=0;S.roundsPerPhase=roundsPerPhase;S.phaseBaselines={1:E.stats(E.probe(S))};S.baseline=S.phaseBaselines[1];S.panels={};S.anchors={};return S
 }
 function migrate(S,roundsPerPhase=4){
  if(S.version===2)return S;
  if(S.version!==1)throw Error('Unknown history version');
  S.version=2;S.phase=1;S.phaseRound=S.round;S.roundsPerPhase=roundsPerPhase;S.phaseBaselines={1:S.baseline||null};S.panels={};S.anchors={};
  S.history.forEach((r,i)=>{r.phase=1;r.phaseRound=i+1});return S
 }
 function brain(a,inputs,mutate){let run=execute(a.tape,[a.mem,...inputs].slice(0,8).map(x=>x&255));
  if(mutate){a.tape=run.next.slice();a.mem=crossWord(run.r[0],run.stream.at(-1))}
  return {bytes:[...run.r,...run.stream,...run.next],glyphs:run.steps.flatMap(s=>s.path.map(p=>p.g)).slice(0,12).map(j=>language.names[j])}
 }
 function prior(a,p){let s=0;for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){
  let x=a.adv.precedence[p[i]*5+p[j]],y=a.adv.precedence[p[j]*5+p[i]];
  s+=Math.log((x+2)/(y+2))*0.65
 }return s}
 function lexical(a,g,slot,v){let row=a.adv.lex[TYPES[slot]][g],n=row.reduce((x,y)=>x+y,0);return Math.log((row[v]+.8)/(n/4+.8))}
 function evidence(a,g,slot){return a.adv.lex[TYPES[slot]][g].reduce((x,y)=>x+y,0)}
 function grammarScores(a,phase,len){return (PERM[phase][len]||[]).map(p=>({p,prior:prior(a,p)}))}
 function bestParse(a,msg,v,rules){
  let best={s:-1e9,p:[]};const matrix=msg.map(g=>Array.from({length:5},(_,s)=>v[s]>=0?lexical(a,g,s,v[s]):-20));
  for(let {p,prior} of rules){let s=prior;for(let i=0;i<p.length;i++)s+=matrix[i][p[i]];if(s>best.s){best={s,p}}else if(s===best.s&&hash(a.mem+'/'+a.tape.join('.')+'/'+p.join('.'))>hash(a.mem+'/'+a.tape.join('.')+'/'+best.p.join('.'))){best={s,p}}}return best
 }
 const holisticKey=(phase,o)=>phase+':'+skey(o);
 function holScore(a,phase,msg,o){let h=a.adv.hol[holisticKey(phase,o)];if(!h)return -4;let n=h[msg.join(',')]||0;return n?Math.log(1+n)*.85:-4}
 function decode(a,msg,options,b,phase){
  if(!msg.length)return {guess:-1,score:-1};
  const rules=grammarScores(a,phase,msg.length), maxprior=Math.max(0,...rules.map(r=>r.prior));
  let ranked=options.map((o,i)=>{let parsed=bestParse(a,msg,o.v,rules),s=Math.max(parsed.s-maxprior,holScore(a,phase,msg,o));return {i,s,t:b.bytes[i%b.bytes.length]}})
  ranked.sort((x,y)=>y.s-x.s||y.t-x.t||x.i-y.i);return {guess:ranked[0].i,score:ranked[0].s,margin:ranked[0].s-(ranked[1]?.s??0)}
 }
 function glyphFor(a,slot,v,take,innovate){
  let scores=Array.from({length:G},(_,g)=>{
    let strength=Math.min(1,evidence(a,g,slot)/6),s=lexical(a,g,slot,v)*(.5+.5*strength);
    // A small economy penalty prevents a newly invented role from automatically
    // reusing a very common unrelated sign; no sign is reserved for any role.
    let other=0;for(let t=0;t<4;t++)if(t!==TYPES[slot])other=Math.max(other,a.adv.lex[t][g].reduce((x,y)=>x+y,0));
    return {g,s:s-.10*Math.min(2,Math.log1p(other)/4),tie:take(256)}
  }).sort((a,b)=>b.s-a.s||b.tie-a.tie);
  return scores[0].s<.12||innovate?take(G):scores[0].g
 }
 function encode(a,target,options,b,phase,training){
  let cur=0,take=n=>b.bytes[cur++%b.bytes.length]%n,slots=phaseSlots(phase);
  let varying=slots.filter(s=>new Set(options.map(o=>o.v[s])).size>1);
  let distinct=varying.length?varying:slots;
  let meanWin=i=>a.adv.strategy[i]/(2+a.adv.uses[i]);
  let candidatePlans=[];
  // Full, compact and holistic are competing authored affordances; the LOTS
  // discover and revise the particular order, signals and preference for each.
  let full=slots.slice(),compact=distinct.slice();
  if(compact.length===full.length&&compact.length>2&&take(100)<20)compact=compact.filter(s=>s!==compact[take(compact.length)]);
  let innovate=training&&take(100)<(3+take(7));
  let glyphs=Object.fromEntries(slots.map(s=>[s,glyphFor(a,s,target.v[s],take,innovate&&take(3)===0)]));
  for(let [kind,ss] of [[0,full],[1,compact]]){
    if(!ss.length)continue;
    let orders=PERM[phase][ss.length].filter(p=>p.every(s=>ss.includes(s)));
    let scored=orders.map(p=>({p,s:prior(a,p)+(take(256)/255)*.6})).sort((x,y)=>y.s-x.s);
    let p=scored[0].p;
    if(training&&take(100)<5)p=orders[take(orders.length)];
    let msg=p.map(s=>glyphs[s]);candidatePlans.push({kind,msg,p,score:meanWin(kind)+.1*(slots.length-msg.length)});
  }
  let h=a.adv.hol[holisticKey(phase,target)],hs=h?Object.entries(h).sort((x,y)=>y[1]-x[1]):[];
  if(hs.length&&hs[0][1]>=3){let msg=hs[0][0].split(',').map(Number);candidatePlans.push({kind:2,msg,p:[],score:meanWin(2)+.14*Math.min(3,hs[0][1])});}
  else if(training&&take(100)<5){candidatePlans.push({kind:2,msg:[take(G),...(take(2)?[take(G)]:[])],p:[],score:-.1+meanWin(2)})}
  // Silence can be elected independently of the target. It is logged, not
  // counted as successful communication, and never imputed as a signal.
  if(training&&take(100)<4+Math.max(0,Math.min(12,Math.round(8*meanWin(3))))){return {kind:3,msg:[],p:[],score:meanWin(3)}}
  let best=candidatePlans.sort((x,y)=>y.score-x.score||x.msg.length-y.msg.length)[0];
  if(training&&take(100)<8)best=candidatePlans[take(candidatePlans.length)];
  return best
 }
 function addOrder(a,p,rate){for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)a.adv.precedence[p[i]*5+p[j]]+=rate}
 function reinforce(a,msg,o,phase,rate,known){
  if(!msg.length)return;
  // The transmission's intended parse is never supplied to the receiving agent.
  // Observers infer their own parse from the target revealed AFTER the guess.
  let parse=known?.length===msg.length?known:bestParse(a,msg,o.v,grammarScores(a,phase,msg.length)).p;
  if(parse.length===msg.length){
   for(let i=0;i<msg.length;i++)a.adv.lex[TYPES[parse[i]]][msg[i]][o.v[parse[i]]]+=rate;
   addOrder(a,parse,rate*.65)
  }
  let h=a.adv.hol[holisticKey(phase,o)]??={};let k=msg.join(',');h[k]=(h[k]||0)+rate;
  let entries=Object.entries(h).sort((a,b)=>b[1]-a[1]);if(entries.length>6)a.adv.hol[holisticKey(phase,o)]=Object.fromEntries(entries.slice(0,6));
 }
 function actualRecords(S,startPhase,endPhase){
  return S.history.filter(r=>(r.phase||1)>=startPhase&&(r.phase||1)<=endPhase).flatMap(r=>r.events.filter(e=>e.target&&typeof e.target==='object'&&Array.isArray(e.target.v)&&e.msg.length).map(e=>({v:e.target.v.slice(),seq:e.seq,msg:e.msg.slice(),s:e.s,l:e.l,ok:e.ok,round:r.round})))
 }
 const isHeld=(o,phase)=>{
  let [a,b,r,t,m]=o.v;
  if(phase===2)return (a+b)%3===0;
  if(phase===3)return (a+2*b+r)%4===0;
  if(phase===4)return (a+2*b+r+t)%4===0;
  if(phase===5)return (a+2*b+r+t+m)%4===0;
  return (a+2*b+r+t+(m-2))%4===0
 };
 function uniq(c){let m=new Map();for(let o of c)m.set(skey(o),o);return [...m.values()]}
 function memoryCatalog(records,phase){
   let out=[];for(let i=0;i<records.length;i++){
    let r=records[i],age=Math.min(3,Math.floor((records.length-1-i)*4/Math.max(1,records.length))),v=r.v.slice();v[3]=age;v[4]=phase===6?(r.ok?2:3):0;
    out.push({v,ref:r.seq,refMsg:r.msg,refS:r.s,refL:r.l,refOK:r.ok,sourceRound:r.round})
   }return uniq(out)
 }
 function catalog(S,phase){
  if(phase===2||phase===3){let out=[];for(let a=0;a<4;a++)for(let b=0;b<4;b++)if(a!==b)for(let r=0;r<(phase===3?4:1);r++)out.push({v:[a,b,phase===3?r:-1,-1,-1]});return out}
  if(phase===4)return memoryCatalog(actualRecords(S,3,3),4);
  if(phase===5){
   let past=memoryCatalog(actualRecords(S,3,3),4);
   let future=[];for(let o of past)future.push({v:[...o.v.slice(0,4),1],possible:true,sourceRound:o.sourceRound});
   return [...past,...future]
  }
  return memoryCatalog(actualRecords(S,3,5),6)
 }
 function makeWorld(R,pool,phase,K,probe){
  let allowed=pool.filter(o=>isHeld(o,phase)===probe);
  if(!allowed.length)throw Error('No '+(probe?'held-out':'training')+' targets in phase '+phase);
  if(!probe&&K&&R()<.65){let h=hash(K),sl=phaseSlots(phase),d=sl[h%sl.length],vals=[...new Set(allowed.map(o=>o.v[d]))].sort((a,b)=>a-b),v=vals[(h>>>3)%vals.length];let biased=allowed.filter(o=>o.v[d]===v);if(biased.length)allowed=biased}
  let target=allowed[int(R,allowed.length)],v=target.v,c=[target];
  // A set containing the same entities with reversed roles is guaranteed when
  // available. Memory/metacommunication options prefer real contrasting records.
  let reversed=pool.find(o=>o.v[0]===v[1]&&o.v[1]===v[0]&&o.v.slice(2).join()===v.slice(2).join());
  if(reversed&&skey(reversed)!==skey(target))c.push(reversed);
  let near=pool.filter(o=>skey(o)!==skey(target)).map(o=>({o,d:o.v.reduce((a,x,i)=>a+(x!==v[i]),0),r:R()})).sort((a,b)=>a.d-b.d||a.r-b.r);
  let desired=phase===2?Math.min(12,pool.length):Math.min(probe?12:8,pool.length);
  for(let o of near.slice(0,phase>=4?5:3).map(x=>x.o))if(c.length<desired&&!c.some(x=>skey(x)===skey(o)))c.push(o);
  for(let o of shuffle(pool,R))if(c.length<desired&&!c.some(x=>skey(x)===skey(o)))c.push(o);
  let options=shuffle(c,R);return {target,options,targetIndex:options.findIndex(o=>skey(o)===skey(target))}
 }
 function makePanel(S,phase,pool){let R=rng(hash(S.seed+'/phase'+phase+'/frozen-panel'));return Array.from({length:96},(_,i)=>{let s=i%12,l=(s+1+int(R,11))%12;return {s,l,W:makeWorld(R,pool,phase,'',true)}})}
 function caseTrial(S,W,sid,lid,seq,K,phase,training,R){
  let s=S.agents[sid],l=S.agents[lid],obs=hash(K)&255,stamp=S.round&255;
  let cue=hash(W.options.map(skey).join('/'))&255,targ=hash(skey(W.target))&255;
  let b=brain(s,[targ,cue,lid,stamp,seq&255,obs,s.goal],training);
  let plan=encode(s,W.target,W.options,b,phase,training),msg=plan.msg;
  let sig=msg.reduce((n,g)=>crossWord(((n<<1)|(n>>>7))&255,g),0);
  // Target is absent from the listener and all controls.
  let q=brain(l,[sig,cue,sid,stamp,seq&255,obs,l.goal],training),decoded=decode(l,msg,W.options,q,phase),gi=decoded.guess;
  let refused=training&&msg.length>0&&q.bytes[0]%67===0;
  if(refused)gi=-1;
  let guess=gi<0?null:W.options[gi],reply=guess?encode(l,guess,W.options,q,phase,false).msg:[];
  let ack=brain(s,[cue,lid,stamp,seq&255,obs,s.goal,reply.reduce((a,g)=>a^g,0)],false),ei=decode(s,reply,W.options,ack,phase).guess;
  let echo=ei<0?null:W.options[ei],ok=gi===W.targetIndex;
  let control=(m)=>decode(l,m,W.options,q,phase).guess===W.targetIndex;
  let blind=msg.length>0&&control(msg.map(()=>int(R,G))),order=msg.length>0&&control(shuffle(msg,R)),reverse=msg.length>0&&control(msg.slice().reverse());
  let witness=[];
  if(training){
   // Mutation and selection are local. No shared verdict on language is used.
   s.adv.uses[plan.kind]++;s.adv.strategy[plan.kind]+=ok?1.5:plan.kind===3?-.05:-.8;
   if(!msg.length){s.adv.silent++}else{
    reinforce(s,msg,W.target,phase,ok?1.6:.5,plan.p);reinforce(l,msg,W.target,phase,1.8,null);
    // Each potential witness decides using its own tape-derived LOTS operation;
    // those who decline do not see the revealed target or update lexicon.
    for(let w of S.agents)if(w.id!==sid&&w.id!==lid){
     let g=w.tape[(seq+w.id)%w.tape.length]%47,leaf=readGlyph(g,(sig^w.mem^obs^seq)&15),v=crossWord(leaf.value,w.tape[(seq+7+w.id)%w.tape.length]);
     if(v%5!==0){let rate=.35+(v%5)*.20;reinforce(w,msg,W.target,phase,rate,null);w.adv.observed++;w.witness++;witness.push({id:w.id,glyph:leaf.glyph,rate})}
    }
    if(refused)l.adv.refused++;else l.adv.accepted++;
   }
   s.sent++;l.received++;
  }
  return {seq,s:sid,l:lid,target:W.target,options:W.options,guess,msg,reply,echo,ok,blind,order,reverse,traceS:b.glyphs,traceL:q.glyphs,probe:!training,phase,kind:plan.kind,witness,refused}
 }
 function stats(events){
  let s=E.stats(events.map(e=>({...e,guess:e.guess?skey(e.guess):null,echo:e.echo?skey(e.echo):null})));
  s.echo=mean(events.map(e=>+(e.echo!==null&&e.guess!==null&&skey(e.echo)===skey(e.guess))));
  s.reverse=mean(events.map(e=>+e.reverse));s.silence=mean(events.map(e=>+(e.msg.length===0)));s.refusal=mean(events.map(e=>+e.refused));
  s.coverage=mean(events.map(e=>+(e.msg.length>0&&e.guess!==null)));
  s.kinds=[0,1,2,3].map(i=>events.filter(e=>e.kind===i).length);
  return s
 }
 function probe(S,phase){
  let panel=S.panels[phase],R=rng(hash(S.seed+'/phase'+phase+'/control'));
  return panel.map(({s,l,W},i)=>caseTrial(S,W,s,l,i+1,'',phase,false,R));
 }
 function establish(S,phase){
  for(let a of S.agents)initAgent(a);
  if(S.anchors[phase])return;
  let pool=catalog(S,phase);if(pool.length<4)throw Error('Not enough recorded scenes for phase '+phase);
  S.anchors[phase]=pool;S.panels[phase]=makePanel(S,phase,pool);
  S.phaseBaselines[phase]=stats(probe(S,phase));
 }
 function rules(S){
  if(S.phase===1||!S.agents[0].adv)return {orders:[],strategies:[],signs:[]};
  let p=S.phase,orders=S.agents.map(a=>{let perms=PERM[p][phaseSlots(p).length],scored=perms.map(o=>({o,s:prior(a,o),tie:hash(a.mem+'/'+a.tape.join('.')+'/'+o.join('.'))})).sort((x,y)=>y.s-x.s||y.tie-x.tie);return {id:a.id,order:scored[0].s<.01?'unsettled':scored[0].o.map(i=>SLOT[i]).join(' → '),strength:scored[0].s,strategies:a.adv.uses.slice(),silent:a.adv.silent,observed:a.adv.observed}});
  let signs=Array.from({length:G},(_,g)=>{let votes=[];for(let t=0;t<4;t++){
   let counts=Array(4).fill(0);
   for(let a of S.agents){let r=a.adv.lex[t][g],n=r.reduce((x,y)=>x+y,0),i=r.indexOf(Math.max(...r));if(n>=3&&r[i]/n>.40)counts[i]++}
   let v=counts.indexOf(Math.max(...counts));if(counts[v]>=4)votes.push({type:TYPE_NAMES[t],value:v,count:counts[v]})}
   return {g,name:E.names[g],votes}
  }).filter(x=>x.votes.length);
  return {orders,signs,strategies:[0,1,2,3].map(k=>S.agents.reduce((s,a)=>s+a.adv.uses[k],0))}
 }
 function round(S,K='',count=144){
  migrate(S);if(S.phaseRound>=S.roundsPerPhase&&S.phase<6){S.phase++;S.phaseRound=0;}
  if(S.phase===1){let r=E.round(S,K,count);r.phase=1;r.phaseRound=++S.phaseRound;return r}
  let phase=S.phase;establish(S,phase);S.round++;S.phaseRound++;S.K=String(K).slice(0,300);
  let R=rng(hash(S.seed+'/evolution/'+S.round+'/'+S.K)),speakers=shuffle(Array.from({length:count},(_,i)=>i%12),R),events=[];
  let pool=S.anchors[phase];
  for(let i=0;i<count;i++){let s=speakers[i],l=(s+1+int(R,11))%12,W=makeWorld(R,pool,phase,S.K,false);events.push(caseTrial(S,W,s,l,++S.total,S.K,phase,true,R))}
  let probes=probe(S,phase),result={round:S.round,phase,phaseRound:S.phaseRound,K:S.K,events,probes,training:stats(events),test:stats(probes)};
  S.history.push(result);return result
 }
 return {create,migrate,round,probe,stats,rules,PHASES,isHeld,phaseSlots,actualRecords}
})();
self.onmessage=e=>{
 try {let {type,state,seed,K,count,roundsPerPhase}=e.data;
 if(type==='new'){let S=EV.create(seed,roundsPerPhase||4);self.postMessage({type,state:S,names:E.names,lexicon:[],rules:EV.rules(S)});return}
 if(type==='migrate'){let S=EV.migrate(state,roundsPerPhase||4);self.postMessage({type,state:S,names:E.names,lexicon:E.lexicon(S),rules:EV.rules(S)});return}
 if(type==='round'){let S=EV.migrate(state),result=EV.round(S,K,count||144);self.postMessage({type,state:S,result,lexicon:E.lexicon(S),rules:EV.rules(S),names:E.names});return}
 throw Error('Unknown action')
 }catch(err){self.postMessage({type:'error',error:String(err.stack||err)})}
};
