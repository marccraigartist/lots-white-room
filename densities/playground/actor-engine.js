/* THE FOURTH PLAYGROUND · LOTS47 R1, finite Langlands-derived K adapters.
 * Geometry and ledger are exact integers. The rendering is not the theorem.
 */
importScripts('../create.js');
(function(){
const ROLES=['Climb','Crawl','Balance','Traverse','Weave','Discover shelter','Explore','Meet','Rest','Sensory discovery','Ground-level access','Alternate journeys'];
const UBOUND=256, MAXC=100, GLN='https://github.com/constantterm/gln/blob/2e2c0bfdd88ec0fd0bc137d3b503558aeb2d7474/Challenge.lean#L';
const KINFO=[
[782,'Half-sum ρ','Twice the real half-sum: n−1−2a'],
[794,'Real character','sgn(x)^e |x|^u · nonnegative integer exponent'],
[796,'Complex character','Unit Gaussian character i^k · exact real/imaginary pair'],
[798,'Rotation','Quarter-turn restriction in a coordinate plane'],
[830,'Holomorphic exponent','Twice the real exponent: 2u+k'],
[832,'Antiholomorphic exponent','Twice the real exponent: 2u−k'],
[4050,'Isobaric rank','Sum of three positive integer ranks'],
[4055,'Satake shift','z·2^m, exact numerator/denominator'],
[4058,'Infinitesimal shift','z+x on integer samples'],
[4081,'Euler factor','Coefficients of ∏(1−zX), integer roots'],
[4083,'Tensor product','All pairwise integer products, with multiplicities'],
[4085,'Local power','2^m, exact numerator/denominator']
];
const mod=(a,b)=>((a%b)+b)%b, B=x=>mod(x,256), sm=x=>mod(x,9)-4;
const tensor=(a,b)=>a.flatMap(x=>b.map(y=>x*y));
function euler(a){let p=[1];for(let z of a){let q=Array(p.length+1).fill(0);p.forEach((v,i)=>{q[i]+=v;q[i+1]-=z*v});p=q}return p}
function kval(id,a,b,c){
 const x=sm(a),y=sm(b),z=sm(c),n=2+b%11,k=mod(c,11)-5,m=mod(c,7)-3;
 switch(id){
 case 0:return [n-1-2*(a%n)];case 1:return [(x<0&&c%2?-1:1)*Math.abs(x)**(b%3)];
 case 2:return [[1,0],[0,1],[-1,0],[0,-1]][mod(k,4)].slice();
 case 3:return [[x,y],[y,-x],[-x,-y],[-y,x]][mod(k,4)].slice();
 case 4:return [2*y+k];case 5:return [2*y-k];case 6:return [1+a%7+1+b%7+1+c%7];
 case 7:return m>=0?[z*2**m,1]:[z,2**(-m)];case 8:return [z+x];
 case 9:return euler([x,y,z]);case 10:return tensor([x,y],[z,sm(a+b)]);
 case 11:return m>=0?[2**m,1]:[1,2**(-m)];
 }
}
const pkey=p=>p.join(','), ekey=(a,b)=>[pkey(a),pkey(b)].sort().join('|');
const validP=p=>p.length===4&&p.every(x=>Number.isInteger(x)&&Math.abs(x)<=UBOUND);
const unit=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)===1;
const foldBytes=v=>v.reduce((x,y)=>B((x*33)^B(y)),17);
function shuffle(seed){let z=2166136261;for(let c of seed)z=Math.imul(z^c.charCodeAt(0),16777619);let d=Array.from({length:12},(_,i)=>i);for(let i=11;i>0;i--){z^=z<<13;z^=z>>>17;z^=z<<5;let j=(z>>>0)%(i+1);[d[i],d[j]]=[d[j],d[i]]}return d}
function simulate(seed,cycles,progress=()=>{}){
 if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Invalid seed');
 cycles=Math.min(MAXC,Math.max(1,Math.floor(cycles)||1));
 const deck=shuffle(seed),seen=new Set(),edges=new Map(),vertices=new Map(),events=[],actors=[];
 const run=(t,input)=>{let r=execute(t,input.map(B));for(let s of r.steps)for(let p of s.path)seen.add(p.g);return r};
 const initial=[];
 for(let i=0;i<12;i++){
  let a=artist(parseInt(seed.slice(2*i,2*i+2),16),i);a.tape=bootstrap(a);
  // Seed locations are the room's supplied origins, not created marks.
  let p=[(i%4-1.5)*24,((i>>2)-1)*28,((i*7)%5-2)*13,((i*5)%7-3)*15];
  let k=kval(deck[i],a.memory,a.goal,i*19),home=pkey(p);
  actors.push({...a,id:i,kid:deck[i],k,roots:[sm(k[0]||0),sm(k.at(-1)||0)],p,home,owned:new Set([home]),links:new Set(),stopped:false,mail:a.memory,contacts:0});
  initial.push({actor:i,point:p,kid:deck[i],k:k.slice(),roots:actors[i].roots.slice()});
  vertices.set(home,{p,owners:new Set([i])});
 }
 function absorb(a,r){a.tape=r.next.slice();a.memory=B(r.r[2]^a.memory);a.mail=B(r.stream.at(-1));}
 function readK(a,r,kpeer){let raw=kval(a.kid,r.r[0],r.r[3],r.r[5]),derived=kpeer?tensor(a.roots,kpeer):[],poly=euler(derived.slice(0,4));
  return {raw,derived,poly,roots:[sm(raw[0]+(derived[0]||0)),sm(raw.at(-1)+(derived.at(-1)||0))]}}
 function contact(a,b,mandatory,cycle){
  const inputA=[a.memory,b.mail,a.kid,b.kid,foldBytes(a.k),foldBytes(b.k),cycle,a.contacts];
  const inputB=[b.memory,a.mail,b.kid,a.kid,foldBytes(b.k),foldBytes(a.k),cycle,b.contacts];
  const ra=run(a.tape,inputA),rb=run(b.tape,inputB);
  const ka=readK(a,ra,b.roots),kb=readK(b,rb,a.roots);
  const acceptA=ra.r[7]%4!==0,acceptB=!b.stopped&&rb.r[7]%4!==0;
  const ev={type:'encounter',cycle,a:a.id,b:b.id,mandatory,acceptA,acceptB,inputs:[inputA,inputB],outputs:[ra.r,rb.r],before:[a.k.slice(),b.k.slice()],derived:[ka,kb]};
  // Compulsory sensing does not imply consent to join or adopt a new K.
  if(acceptA){a.k=ka.raw;a.roots=ka.roots}if(acceptB){b.k=kb.raw;b.roots=kb.roots}
  absorb(a,ra);if(!b.stopped)absorb(b,rb);a.contacts++;b.contacts++;
  events.push(ev);return acceptA&&acceptB;
 }
 // Every actor experiences exactly one compulsory encounter. Nothing is added.
 for(let i=0;i<12;i+=2)contact(actors[i],actors[i+1],true,0);
 // A role offers a numerical observation; it is neither a compulsory action
 // nor a safety score. The native interpreter still scores every proposal.
 function playSignal(a,path,action,peer){
  const start=path[0],end=path.at(-1),delta=end.map((v,i)=>Math.abs(v-start[i]));
  let turns=0,touch=0,novel=0,low=0,revisited=0,lastAxis=-1;
  for(let i=0;i<path.length;i++){
   const p=path[i],v=vertices.get(pkey(p));if(v&&[...v.owners].some(x=>x!==a.id))touch++;
   if(!v)novel++;else if(a.owned.has(pkey(p)))revisited++;
   if(Math.abs(p[1]-start[1])<=2)low++;
   if(i){let axis=p.findIndex((x,j)=>x!==path[i-1][j]);if(lastAxis>=0&&axis!==lastAxis)turns++;lastAxis=axis}
  }
  let n=path.length;
  const values=[delta[1]*9,low*6,Math.max(0,n-turns)*5,(delta[0]+delta[2])*7,turns*13,
    revisited*7+turns*3,novel*5,touch*21+(peer!==null&&action==='join'?100:0),
    action==='rest'||action==='stop'?255:Math.max(0,55-n),foldBytes(a.k.concat(a.roots))+turns*3,
    low*8+(delta[0]+delta[2])*3,turns*5+revisited*10];
  return B(values[a.id]);
 }
 function candidates(a,cycle){
  let input=[a.memory,a.mail,foldBytes(a.k),foldBytes(a.roots),cycle,a.links.size%256,a.contacts,a.id];
  let gen=run(a.tape,input);let out=[];
  for(let j=0;j<3;j++){
   let obs=input.slice();obs[7]^=gen.stream[j];obs[0]^=j;
   let r=run(gen.next,obs),v=r.r.concat(r.stream,r.next),action;
   // Meanings are fixed; the program supplies all arguments and selects among its own candidates.
   // Withdrawal is a two-byte decision, reducing accidental permanent termination.
   if(v[0]===0||v[0]<8&&v[1]<16)action='stop';
   else action=['grow','grow','branch','rest','join','grow','prune','observe'][v[0]%8];
   const others=actors.filter(o=>o.id!==a.id&&!o.stopped);
   let peer=others.length?others[v[2]%others.length].id:null;
   let own=[...a.owned],anchor=action==='branch'?vertices.get(own[v[3]%own.length]).p:a.p;
   let p=anchor.slice(),path=[p],length=8+v[4]%20;
   let sig=foldBytes(a.k.concat(a.roots)),lead=(v[5]+a.kid)%4;
   let signs=Array.from({length:4},(_,k)=>((v[6]>>k)&1)?1:-1);
   if(action==='grow'||action==='branch'||action==='join'){
    if(action==='join'&&peer!==null){
     // A prospective axis-lattice route to a peer's actual vertex. Consent is tested before commit.
     let target=actors[peer].p,axes=[0,1,2,3].map(k=>(k+lead)%4);
     for(let k of axes)while(p[k]!==target[k]&&path.length<=230){let q=p.slice();q[k]+=Math.sign(target[k]-p[k]);path.push(q);p=q}
    }else{
     // Integer piecewise trajectory. Exact K output changes axis frequencies and reversals.
     const burst=2+mod(sig+v[7],7);
     for(let s=0;s<length;s++){
      let ix=(lead+Math.floor(s/burst)*((a.kid%3)+1)+((v[8+s%16]>>(s%5))&1))%4;
      if((s+sig)% (5+a.kid%7)===0)signs[ix]*=-1;
      let q=p.slice();q[ix]+=signs[ix];path.push(q);p=q;
     }
    }
   }
   let remove=action==='prune'&&a.links.size?[...a.links][v[3]%a.links.size]:null;
   const preview=foldBytes(p.concat([path.length,peer??255]));
   // Independent second execution sees a compact projected-shadow observation, not a known future.
   let shadow=[p[0]+p[3],p[1],p[2],Math.abs(p[3]-anchor[3])].map(B);
   let roleSignal=playSignal(a,path,action,peer);
   let judgeInput=[...shadow,a.memory,preview^roleSignal,foldBytes(a.k),v[0]],judge=run(r.next,judgeInput);
   let score=judge.r[gen.r[3]%8]^judge.stream.at(-1);
   out.push({action,peer,path,remove,r,judge,score,input:obs,judgeInput,preview,roleSignal});
  }
  return out;
 }
 function commit(a,c,cycle){
  let ev={type:'decision',cycle,actor:a.id,choice:c.action,peer:c.peer,preview:c.path,score:c.score,
   accepted:false,reason:'',add:[],remove:[],encounter:false};
  absorb(a,c.judge);
  if(c.action==='stop'){a.stopped=true;ev.accepted=true;ev.reason='voluntary withdrawal'}
  if(c.action==='rest'){ev.accepted=true;ev.reason='no mark'}
  if(c.action==='observe'){
   if(c.peer!==null){ev.encounter=true;contact(a,actors[c.peer],false,cycle)}ev.accepted=true;ev.reason='observation only';
  }
  if(c.action==='prune'){
   let edge=edges.get(c.remove);
   if(edge&&edge.owners.has(a.id)){edge.owners.delete(a.id);a.links.delete(c.remove);ev.remove.push(c.remove);if(!edge.owners.size)edges.delete(c.remove);ev.accepted=true}
   ev.reason=ev.accepted?'own contribution removed':'no owned edge';
  }
  if(['grow','branch','join'].includes(c.action)){
   let p=c.path;
   let legal=p.length>1&&p.every(validP)&&p.slice(1).every((v,i)=>unit(p[i],v))&&a.owned.has(pkey(p[0]));
   if(c.action==='join'){
    if(c.peer===null||!legal||pkey(p.at(-1))!==pkey(actors[c.peer].p))legal=false;
    else{ev.encounter=true;legal=contact(a,actors[c.peer],false,cycle)}
   }
   if(legal){
    for(let j=1;j<p.length;j++){
     let x=p[j-1],y=p[j],key=ekey(x,y),edge=edges.get(key);
     if(!edge){edge={a:x,b:y,owners:new Set()};edges.set(key,edge)}
     if(!edge.owners.has(a.id)){edge.owners.add(a.id);a.links.add(key);ev.add.push({key,a:x,b:y})}
     for(let v of [x,y]){let k=pkey(v);if(!vertices.has(k))vertices.set(k,{p:v,owners:new Set()});vertices.get(k).owners.add(a.id);a.owned.add(k)}
    }
    a.p=p.at(-1);ev.accepted=true;ev.reason='valid lattice path';
   }else ev.reason='invalid route or consent refused';
  }
  // No renderer or coordinator may supply a replacement act.
  return ev;
 }
 for(let cycle=1;cycle<=cycles;cycle++){
  for(let i=0;i<12;i++){
   let a=actors[(i+cycle)%12];if(a.stopped)continue;
   const before=a.tape.slice(),cs=candidates(a,cycle),best=cs.reduce((b,c)=>c.score<b.score?c:b);
   const ev=commit(a,best,cycle);
   ev.selected=cs.indexOf(best);ev.candidates=cs.map(c=>({action:c.action,peer:c.peer,score:c.score,input:c.input,judgeInput:c.judgeInput,roleSignal:c.roleSignal,preview:c.path,remove:c.remove}));
   ev.tapeBefore=before;ev.tapeAfter=a.tape.slice();ev.k=a.k.slice();events.push(ev);
  }
  if(cycle%5===0)progress(cycle);
  if(actors.every(a=>a.stopped))break;
 }
 return {version:'fourth-playground-v1',roles:ROLES,seed,cycles,initial,events,glyphs:[...seen].sort((a,b)=>a-b),final:actors.map(a=>({actor:a.id,stopped:a.stopped,contacts:a.contacts,edges:a.links.size,k:a.k,point:a.p})),terminal:actors.map(a=>({actor:a.id,tape:a.tape.slice(),memory:a.memory,mail:a.mail,kid:a.kid,k:a.k.slice(),roots:a.roots.slice(),stopped:a.stopped})),source:GLN,kinfos:KINFO};
}
globalThis.PlayEngine={simulate,kval,euler,tensor};


})();

