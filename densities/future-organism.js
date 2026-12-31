/* THE FORWARD BODY — 12 LOTS47 / 12 organ tissue grammars.
   Existing interpreter and pinned finite Langlands specializations reused verbatim.
   This is a creative developmental model, not an anatomical or physiological simulator. */
importScripts('shadow-fossil.js');
const ONAMES=['Brain','Heart','Lungs','Liver','Kidneys','Stomach','Small intestine','Large intestine','Pancreas','Spleen','Bladder','Skin'];
const FORMULAS=['D(a,t)⊗D(b,u) ↦ {D(a+b,t+u), D(|a−b|,t+u)}','(a,t) ↦ (a,−t)','(x₁,…,xₘ,xₘ₊₁,…,xₙ) ↦ (x₁,…,xₘ,xₙ,…,xₘ₊₁)','K(j) = ker N ∩ im Nʲ','Vᴵ ∩ ker N','det(1−2⁻ˢF | Vᴵ ∩ ker N)','∏ᵢ(1−aᵢX)','{aᵢbⱼ}ᵢⱼ','diag(s,…,s,1,…,1)','degree d repeated h(d) times','c ↦ 2ᶻ/c','c ↦ (c,1+c)'];
const BASE=[1.05,.80,1.12,1.18,.76,.85,1.18,1.15,.66,.67,.70];
function buildBody(seed,rounds=28){
 let state=hash(seed)||1;const rng=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0};
 const deck=Array.from({length:12},(_,i)=>i);for(let i=11;i>0;i--){let j=rng()%(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 let agents=deck.map((k,i)=>{
  let key=hash(seed+':'+i+':'+K[k][0]),a=artist(key&255,i);
  a.tape=bootstrap(a).map((x,j)=>crossWord(x,(key>>>(8*(j%4)))&255));a.mail=a.memory;a.k=k;
  a.sum=Array(24).fill(0);a.count=0;a.growth=0;a.outputs=[];return a;
 });
 let encounters=[],roundStats=[],edges=[];
 function receive(a,b,round,signal,mode){
   let field=kInput(a.k,[a.memory,b.mail,signal,(round*7)&255,a.tape[0],b.tape[0]]);
   let input=[a.memory,b.mail,...field.bytes,round&255,(a.growth+mode*53)&255,signal&255];
   let q=execute(a.tape,input),v=q.r.concat(q.stream,q.next).slice(0,24);
   a.tape=q.next.slice();a.mail=crossWord(v[1],v[8]);a.memory=crossWord(v[0],a.mail);
   return {input,output:v,field:field.raw,bytes:field.bytes,glyphs:q.steps.flatMap(s=>s.path.map(z=>language.names[z.g]))};
 }
 for(let r=1;r<=rounds;r++){
  for(let j=0;j<12;j++){
   let a=agents[(j+r-1)%12],compulsory=r===1;
   let probe=execute(a.tape,[a.memory,a.mail,a.tape[0],r,a.index,a.growth&255,a.k,a.goal]);
   if(!compulsory&&probe.r[2]<43){a.tape=probe.next.slice();continue}
   let b=agents[(a.index+1+(probe.r[0]+256*probe.r[1])%11)%12];
   let call=receive(a,b,r,probe.r[1],0),reply=receive(b,a,r,call.output[1],1),o=receive(a,b,r,reply.output[1],2);
   let growth=(o.output[0]^reply.output[2])>=54;
   if(growth){a.growth++;a.count++;o.output.forEach((v,i)=>a.sum[i]+=v);a.outputs.push(o.output);}
   encounters.push({round:r,organ:a.index,peer:b.index,compulsory,growth, ...o});
   if(a.index<11&&b.index<11)edges.push({from:a.index,to:b.index,affinity:(o.output[3]+o.output[9])/510});
  }
  roundStats.push(agents.map(a=>a.growth));
 }
 // Smooth tissue parameters derived from the actual executed decisions.
 let organs=agents.map((a,i)=>{
   let a0=a.outputs[0]||a.tape, a1=a.outputs.at(-1)||a.tape;
   let f=Array.from({length:24},(_,j)=>((a.sum[j]/Math.max(a.count,1))*.31+(a0[j%a0.length]??128)*.34+(a1[j%a1.length]??128)*.35)/255);
   return {id:i,name:ONAMES[i],input:{line:K[a.k][0],name:K[a.k][1],model:K[a.k][2],equation:FORMULAS[a.k],url:SOURCE+K[a.k][0]},f,decisions:a.growth,phase:f[0]*6.283,scale:i<11?BASE[i]*(.76+.44*f[1]):1,active:a.growth>0,outputHash:hash(JSON.stringify(a.outputs)).toString(16)};
 });
 // Staging in space, then a numerical soft contact model. 11 organs share a
 // small core radius; contact makes a permanent union, after which growth is
 // supported by the encounter graph. Skin is constructed only if connected.
 let active=organs.slice(0,11).filter(o=>o.active).map(o=>o.id),parent=Array.from({length:11},(_,i)=>i);
 let root=i=>{while(parent[i]!==i)i=parent[i];return i},groups=()=>new Set(active.map(root)).size;
 const phi=2.3999632297,rot=rng()/4294967296*6.283;
 let pos=organs.slice(0,11).map((o,i)=>{let z=1-2*(i+.5)/11,rr=Math.sqrt(1-z*z),th=phi*i+rot+(o.f[8]-.5)*.7;return [4.6*rr*Math.cos(th),3.9*z,3.7*rr*Math.sin(th)]});
 const initial=pos.map(p=>p.slice()),radii=organs.slice(0,11).map(o=>Math.max(.34,o.scale*.63));
 const affinity=Array.from({length:11},()=>Array(11).fill(0));edges.forEach(e=>{affinity[e.from][e.to]+=e.affinity+.15;affinity[e.to][e.from]+=e.affinity+.15});
 let joins=[],frames=[{p:pos.map(v=>v.slice()),bonds:0,components:active.length}];
 const dist=(a,b)=>Math.hypot(...Vadd(a,b,-1));
 // At each step move the two closest (weighted by mutual encounter) components
 // until their attachment cores touch. Preserve all inherited contact lengths.
 while(groups()>1){
  let best=null;
  for(let i of active)for(let j of active)if(i<j&&root(i)!==root(j)){
   let d=dist(pos[i],pos[j]),gap=Math.max(0,d-radii[i]-radii[j]),rank=gap/(1+.045*affinity[i][j]);
   if(!best||rank<best.rank)best={i,j,d,gap,rank};
  }
  let {i,j,d,gap}=best,ri=root(i),rj=root(j);
  let gi=active.filter(n=>root(n)===ri),gj=active.filter(n=>root(n)===rj),dir=norm(Vadd(pos[j],pos[i],-1));
  // Translate in bounded substeps; test every cross-component pair, not just target.
  let steps=Math.max(1,Math.ceil(gap/.12)),boundNow=false;
  for(let step=0;step<steps&&!boundNow;step++){
   let length=gap/steps;
   for(let n of gi)pos[n]=Vadd(pos[n],dir,length*gj.length/(gi.length+gj.length));
   for(let n of gj)pos[n]=Vadd(pos[n],dir,-length*gi.length/(gi.length+gj.length));
   for(let a of active)for(let b of active)if(a<b&&root(a)!==root(b)){
    let dist0=dist(pos[a],pos[b]);
    if(dist0<=radii[a]+radii[b]+1e-7){
     let ra=root(a),rb=root(b);parent[Math.max(ra,rb)]=Math.min(ra,rb);
     joins.push({a,b,distance:dist0,radii:[radii[a],radii[b]],frame:frames.length,affinity:affinity[a][b]});
     boundNow=true;
    }
   }
   frames.push({p:pos.map(v=>v.slice()),bonds:joins.length,components:groups()});
  }
  if(!boundNow)throw Error('Contact model failed to reach a target');
 }
 // Recenter the completed soft body; translation does not alter contacts.
 let center=[0,0,0];for(let p of pos)center=Vadd(center,p,1/11);
 for(let frame of frames)frame.p=frame.p.map(p=>Vadd(p,center,-1));
 let final=frames.at(-1).p;
 const all=active.length===11&&groups()===1;
 return {seed,rounds,organs,encounters,roundStats,joins,frames,initial,final,skin:all&&organs[11].active,components:groups()};
}
self.onmessage=e=>{try{let {seed,rounds}=e.data;if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Bad seed');self.postMessage({result:buildBody(seed,Math.max(12,Math.min(44,rounds||28)))})}catch(e){self.postMessage({error:String(e.stack||e)})}};
