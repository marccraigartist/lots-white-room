"use strict";
if(typeof importScripts==='function') importScripts('create.js');
// LOTS47 private learning experiment. The existing finite-glyph interpreter
// supplies private proposals and decisions; learning/scene protocol is authored.
const E=(()=>{
 const N=12,G=47,D=4,V=4,MAX=7;
 const hash=s=>{let h=2166136261;for(let c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
 function rng(seed){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
 const int=(R,n)=>Math.floor(R()*n), unpack=n=>Array.from({length:4},(_,d)=>(n>>(2*d))&3), pack=a=>a.reduce((s,x,i)=>s+(x<<(2*i)),0);
 const held=n=>unpack(n).reduce((a,b)=>a+b,0)%4===0;
 const all=Array.from({length:256},(_,i)=>i), train=all.filter(x=>!held(x)), test=all.filter(held);
 const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function shuffled(a,R){a=[...a];for(let i=a.length-1;i>0;i--){let j=int(R,i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
 function newAgent(seed,i){let a=artist(hash(seed+':'+i)&255,i);return {id:i,mem:a.memory,goal:a.goal,tape:bootstrap(a),lex:Array.from({length:G},()=>Array(16).fill(0)),usage:Array(G).fill(0),chunks:{},sent:0,received:0,witness:0}}
 function create(seed='first encounter'){return {version:1,seed,round:0,agents:Array.from({length:N},(_,i)=>newAgent(seed,i)),history:[],K:'',total:0}}
 function brain(a,inputs,learn){let run=execute(a.tape,[a.mem,...inputs].slice(0,8).map(x=>x&255));if(learn){a.tape=run.next.slice();a.mem=crossWord(run.r[0],run.stream.at(-1))}
  return {bytes:[...run.r,...run.stream,...run.next],glyphs:run.steps.flatMap(s=>s.path.map(p=>p.g)).slice(0,12).map(j=>language.names[j])}}
 const contrast=options=>Array.from({length:D},(_,d)=>new Set(options.map(n=>unpack(n)[d])).size>1);
 // The environment is perceptual, not a dictionary. Early scenes vary one
 // feature, later scenes vary several. K shifts sampling, not glyph meanings.
 function world(R,round,K,probe=false){
  let pool=probe?test:train;
  if(!probe&&K&&R()<.65){let h=hash(K);pool=pool.filter(n=>unpack(n)[h%4]===((h>>>2)%4))}
  let n=pool[int(R,pool.length)],t=unpack(n);
  let width=probe?2+int(R,3):round<=2?1:round<=5?1+int(R,2):1+int(R,Math.min(4,2+Math.floor(round/4)));
  let dims=shuffled([0,1,2,3],R).slice(0,width), options=[n], desired=probe?Math.min(12,4**width):Math.min(round>=8?8:4,4**width);
  while(options.length<desired){let x=t.slice();for(let d of dims)x[d]=int(R,V);let q=pack(x);if(!options.includes(q))options.push(q)}
  options=shuffled(options,R);
  return {target:n,options,dims:contrast(options)}
 }
 function weight(a,g,d,v){let row=a.lex[g].slice(d*4,d*4+4),total=row.reduce((s,x)=>s+x,0);return Math.log((row[v]+.65)/(total/4+.65))}
 function tokenEvidence(a,g){return a.usage[g]}
 function chunkWeights(a,k,d,v){let row=a.chunks[k]?.lex?.slice(d*4,d*4+4);if(!row)return 0;let total=row.reduce((s,x)=>s+x,0);return Math.log((row[v]+1)/(total/4+1))}
 function signalScore(a,msg,n,dims){let t=unpack(n),s=0;for(let d=0;d<D;d++)if(dims[d]){
  for(let g of new Set(msg))s+=weight(a,g,d,t[d]);
  for(let i=1;i<msg.length;i++)s+=.44*chunkWeights(a,msg[i-1]+','+msg[i],d,t[d])
 }return s/Math.sqrt(Math.max(1,msg.length))}
 function decode(a,msg,options,bytes){let dims=contrast(options),r=options.map((n,i)=>({n,s:signalScore(a,msg,n,dims),tie:bytes[i%bytes.length]}));r.sort((x,y)=>y.s-x.s||y.tie-x.tie);return r[0].n}
 function encode(a,target,options,b,explore){
  let t=unpack(target),dims=contrast(options), active=dims.flatMap((yes,d)=>yes?[d]:[]),bytes=b.bytes, i=0,take=n=>bytes[i++%bytes.length]%n;
  // Build utterances from private associations. There are no assigned word
  // slots, no global codebook, and no fixed glyph->feature correspondence.
  let order=active.map(d=>({d,k:take(256)})).sort((a,b)=>a.k-b.k).map(x=>x.d);
  let proposed=order.map(d=>{
   let ranking=Array.from({length:G},(_,g)=>({g,s:weight(a,g,d,t[d])*(.5+Math.min(1,tokenEvidence(a,g)/5)),tie:take(256)})).sort((x,y)=>y.s-x.s||y.tie-x.tie);
   // Explore if no strong association or tape elects to innovate.
   let g=ranking[0].s<.16||(explore&&take(100)<8)?take(G):ranking[0].g;
   return g
  });
  let msg=[...new Set(proposed)];if(explore&&take(100)<9&&msg.length<MAX){let g=take(G);if(!msg.includes(g))msg.splice(take(msg.length+1),0,g)}
  // An order candidate may be retained if prior ordered chunks predict the scene.
  let candidates=[msg,msg.slice().reverse()];
  if(msg.length>2)candidates.push([...msg.slice(1),msg[0]]);
  const margin=m=>signalScore(a,m,target,dims)-Math.max(...options.filter(n=>n!==target).map(n=>signalScore(a,m,n,dims)));
  if(msg.length>1){let ranked=candidates.map((m,j)=>({m,j,s:margin(m)})).sort((x,y)=>y.s-x.s||x.j-y.j);msg=ranked[0].m}
  return msg.length?msg:[take(G)]
 }
 function learn(a,msg,target,options,rate){
  let t=unpack(target),dims=contrast(options),unique=[...new Set(msg)];
  for(let g of unique){a.usage[g]+=rate;for(let d=0;d<D;d++)if(dims[d])a.lex[g][4*d+t[d]]+=rate}
  for(let i=1;i<msg.length;i++){let k=msg[i-1]+','+msg[i],p=a.chunks[k]??={lex:Array(16).fill(0),n:0};p.n+=rate;for(let d=0;d<D;d++)if(dims[d])p.lex[4*d+t[d]]+=rate}
 }
 function trial(S,W,sid,lid,seq,k,learnMode,R){
  const A=S.agents,s=A[sid],l=A[lid],obs=hash(k)&255,stamp=S.round&255, cue=W.options.reduce((a,b)=>a^b,0);
  const b=brain(s,[W.target,cue,lid,stamp,seq&255,obs,s.goal],learnMode);
  let msg=encode(s,W.target,W.options,b,learnMode);
  // Listener execution cannot read target. It sees only candidates and signal.
  const sig=msg.reduce((n,g)=>crossWord(((n<<1)|(n>>>7))&255,g),0);
  let q=brain(l,[sig,cue,sid,stamp,seq&255,obs,l.goal],learnMode),guess=decode(l,msg,W.options,q.bytes);
  let reply=encode(l,guess,W.options,q,false),ack=brain(s,[cue,lid,stamp,seq&255,obs,s.goal,reply.reduce((a,g)=>a^g,0)],false),echo=decode(s,reply,W.options,ack.bytes);
  let blind=decode(l,msg.map(()=>int(R,G)),W.options,q.bytes);
  let perm=shuffled(msg,R),scrambled=decode(l,perm,W.options,q.bytes);
  let ok=guess===W.target;
  if(learnMode){
   // Only AFTER the reply and guess does the room reveal the target.
   learn(s,msg,W.target,W.options,ok?1.5:.65);
   learn(l,msg,W.target,W.options,1.7);
   // Witnesses see the actual pair and reveal, with bounded individual updates.
   const witnesses=shuffled(A.filter(a=>a.id!==sid&&a.id!==lid),R).slice(0,6);
   for(let w of witnesses){learn(w,msg,W.target,W.options,.75);w.witness++}
   s.sent++;l.received++;
  }
  return {seq,s:sid,l:lid,target:W.target,options:W.options,guess,msg,reply,echo,ok,blind:blind===W.target,order:scrambled===W.target,traceS:b.glyphs,traceL:q.glyphs,probe:!learnMode}
 }
 function stats(events){return {n:events.length,success:mean(events.map(e=>+e.ok)),chance:mean(events.map(e=>1/e.options.length)),random:mean(events.map(e=>+e.blind)),shuffled:mean(events.map(e=>+e.order)),echo:mean(events.map(e=>+(e.echo===e.guess))),len:mean(events.map(e=>e.msg.length)),vocabulary:new Set(events.flatMap(e=>e.msg)).size,utterances:new Set(events.map(e=>e.msg.join(','))).size}}
 function probe(S){
  let P=rng(hash(S.seed+'/frozen-probe-panel')),probes=[], C=rng(hash(S.seed+'/probe-controls'));
  for(let i=0;i<96;i++){let sid=i%12,lid=(sid+1+int(P,11))%12;probes.push(trial(S,world(P,S.round,'',true),sid,lid,i+1,'',false,C))}
  return probes
 }
 function round(S,k='',count=144){
  if(!Number.isInteger(count)||count<12||count>600)throw Error('Invalid encounter count');
  S.round++;S.K=String(k).slice(0,300);let R=rng(hash(S.seed+'/'+S.round+'/'+S.K)),events=[];
  // Every agent speaks equally, shuffled schedule, no shared lexicon.
  let speakers=Array.from({length:count},(_,i)=>i%12);speakers=shuffled(speakers,R);
  for(let i=0;i<count;i++){let sid=speakers[i],lid=(sid+1+int(R,11))%12,W=world(R,S.round,S.K);events.push(trial(S,W,sid,lid,++S.total,S.K,true,R))}
  // Frozen-state generalization probes. Unseen target combinations held out
  // from every training target, no updates here. Probe RNG independent.
  let probes=probe(S);
  let result={round:S.round,K:S.K,training:stats(events),test:stats(probes),events,probes};
  S.history.push(result);return result
 }
 function lexicon(S){
  return Array.from({length:G},(_,g)=>{
   let dimensions=Array.from({length:D},(_,d)=>{
    let ballots=S.agents.map(a=>{let scores=Array.from({length:4},(_,v)=>weight(a,g,d,v));let v=scores.indexOf(Math.max(...scores));return {v,s:scores[v],n:a.usage[g]}});
    let counts=Array.from({length:4},(_,v)=>ballots.filter(b=>b.v===v&&b.s>.25&&b.n>=2).length),v=counts.indexOf(Math.max(...counts));
    return {d,v,agreement:counts[v]}
   }).sort((a,b)=>b.agreement-a.agreement);
   return {g,name:language.names[g],usage:S.agents.reduce((a,b)=>a+b.usage[g],0),evidence:dimensions.filter(x=>x.agreement>=3)}
  }).filter(x=>x.usage>0).sort((a,b)=>b.usage-a.usage);
 }
 return {create,round,probe,lexicon,unpack,held,stats,hash,names:language.names.slice()}
})();
self.onmessage=e=>{
 try{
 let {type,state,seed,K,count}=e.data;
 if(type==='new'){let S=E.create(seed);S.baseline=E.stats(E.probe(S));self.postMessage({type,state:S,names:E.names});return}
 if(type==='round'){let S=state,result=E.round(S,K,count);self.postMessage({type,state:S,result,lexicon:E.lexicon(S),names:E.names});return}
 throw Error('Unknown action')
 }catch(err){self.postMessage({type:'error',error:String(err.stack||err)})}
};
