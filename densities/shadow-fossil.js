/* WHITE ROOM — SHADOW FOSSIL
   Existing LOTS47 byte/tape interpreter: create.js.
   Twelve finite operational interpretations of constantterm/gln Challenge.lean,
   pinned 2e2c0bfdd88ec0fd0bc137d3b503558aeb2d7474 (Apache-2.0; gln-LICENSE.txt).
   This is an artwork, not a computation/proof of the Langlands conjectures. */
importScripts('create.js');
const SOURCE='https://github.com/constantterm/gln/blob/2e2c0bfdd88ec0fd0bc137d3b503558aeb2d7474/Challenge.lean#L';
const K=[
 [388,'Weil tensor decomposition','Positive integer weights a+b and |a−b|; add the real parameters.'],
 [394,'Weil duality','Retain the weight and negate the real parameter.'],
 [943,'Partial Weyl reversal','Fix the first m coordinates; reverse the remaining ones.'],
 [1225,'Monodromy filtration K(j)','One nilpotent Jordan chain: ker N ∩ range Nʲ is one-dimensional exactly when j is below its length.'],
 [1237,'Inertia and monodromy invariants','On three nilpotent chains retain a base exactly when its inertia sign is +1.'],
 [1241,'Inverse local L-factor','On retained invariant bases with real diagonal Frobenius signs evaluate ∏(1−2⁻ˢλ).'],
 [4081,'Euler factor polynomial','Evaluate the real specialization ∏(1−aᵢX).'],
 [4083,'Tensor multiset','Form all pairwise scalar products of two multisets.'],
 [7844,'Hecke diagonal','Multiply the first j coordinates by a nonzero scalar, leaving the others fixed.'],
 [23423,'Hodge multiplicities','Repeat each toy degree according to its multiplicity. These are constructed counts, not computed cohomology.'],
 [32908,'Contravariant transform','Specialize q=2 and return 2ᶻ/c for nonzero real parameters.'],
 [32914,'Translated pairs','For each parameter c, emit c and 1+c.']
];
const bound=(x,l,h)=>Math.min(h,Math.max(l,x));
const toByte=x=>bound(Math.round(127.5+127.5*Math.tanh(x)),0,255);
const signed=x=>(x-127.5)/127.5;
const hash=s=>{let h=2166136261;for(let ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0};
const norm=a=>{let d=Math.hypot(...a);return d>1e-8?a.map(x=>x/d):[1,0,0]};
const Vadd=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]);
const Vmul=(a,k)=>a.map(x=>x*k);
const Vcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function kInput(id,w){
 const [a,b,c,d,e,f]=w.map(x=>x&255),x=signed(a),y=signed(b),z=signed(c),u=signed(d),v=signed(e),t=signed(f);
 let values=[];
 switch(id){
 case 0:{let p=1+a%8,q=1+b%8;values=[(p+q)/8,Math.abs(p-q)/4,(z+u)];break}
 case 1:values=[x,-y,-z];break;
 case 2:{let seq=[x,y,z,u,v,t],m=a%6;seq=seq.slice(0,m).concat(seq.slice(m).reverse());values=[seq[0],seq[2],seq[5]];break}
 case 3:{let depth=1+a%8,j=b%9;values=[j<depth?1:0,(depth-j)/4,j<depth?z:0];break}
 case 4:{let signs=[a,b,c].map(x=>x%2?1:-1);values=signs.map((s,i)=>s===1?[u,v,t][i]:0);break}
 case 5:{let s=.7+2*(a/255),q=2**(-s),l=[b,c,d].map(x=>x%2?1:-1),retained=l.filter((_,i)=>[d,e,f][i]&1);let fac=retained.reduce((p,c)=>p*(1-q*c),1);values=[Math.log(fac),retained.length/2-1,(fac-1)];break}
 case 6:{let X=u,p=[x,y,z].reduce((v,a)=>v*(1-a*X),1);values=[p-1,(1-x*X)*(1-y*X)-1,1-z*X];break}
 case 7:{let products=[x,y,z].flatMap(p=>[u,v,t].map(q=>p*q));values=[products[0]+products[4]+products[8],products.reduce((a,b)=>a+b,0)/3,products[2]-products[6]];break}
 case 8:{let seq=[x,y,z],j=a%4,s=.5+1.5*(d/255);values=seq.map((c,i)=>i<j?c*s:c);break}
 case 9:{let counts=[a%5,b%5,c%5,d%5],seq=counts.flatMap((n,i)=>Array.from({length:n},()=>i));values=[(seq.length-8)/5,(seq.reduce((a,b)=>a+b,0)/(seq.length||1)-1.5), (counts[0]+counts[3]-counts[1]-counts[2])/4];break}
 case 10:{let c1=Math.sign(x||1)*(.35+Math.abs(x)),c2=Math.sign(y||1)*(.35+Math.abs(y)),c3=Math.sign(z||1)*(.35+Math.abs(z));values=[2**u/c1,2**v/c2,2**t/c3];break}
 case 11:{let pairs=[x,y,z].flatMap(c=>[c,1+c]);values=[pairs[0],pairs[3]-.5,pairs[5]-.5];break}
 }
 return {raw:values,bytes:values.map(toByte)};
}
function generate(seed,rounds){
 let state=hash(seed),deck=K.map((_,i)=>i);
 const rand=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0};
 for(let i=11;i>0;i--){let j=rand()%(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 const team=seed.match(/../g).map((s,i)=>{
  let k=deck[i],key=hash(K[k][1]+':'+K[k][0]),a=artist(parseInt(s,16)^(key&255),i);
  a.tape=bootstrap(a).map((x,j)=>crossWord(x,(key>>>(8*(j%4)))&255));a.mail=a.memory;a.k=k;
  a.points=[];a.direction=norm([signed(a.tape[0]),signed(a.tape[1]),signed(a.tape[2])]);
  a.latent=Vmul(a.direction,.18+.52*a.tape[3]/255);return a
 });
 let marks=[],history=[],encounters=0;
 const receive=(a,peer,round,signal,mode)=>{
  let field=kInput(a.k,[a.memory,peer.mail,signal,round*7,a.tape[0],peer.tape[0]]);
  let input=[a.memory,peer.mail,...field.bytes,round&255,(marks.length+mode*97)&255,signal&255];
  let q=execute(a.tape,input),v=q.r.concat(q.stream,q.next);
  let glyphs=q.steps.flatMap(s=>s.path.map(z=>language.names[z.g]));
  a.tape=q.next.slice();a.mail=crossWord(v[1],v[8]);a.memory=crossWord(v[0],a.mail);
  return {input,v:v.slice(0,24),glyphs,field,mail:a.mail}
 };
 const pickPoint=(a,n)=>a.points.length?a.points[(n*13+a.points.length-1)%a.points.length]:null;
 function deposit(a,b,v,round,field){
  const av=v[2],bv=v[4],cv=v[6],dv=v[8],ev=v[11],fv=v[13],gv=v[14],hv=v[15];
  const old=pickPoint(a,bv),other=pickPoint(b,cv);
  let start=other&&((av&3)===0||!old)?other:old||other;
  let p=start?start.p.slice():Vmul(Vadd(a.latent,b.latent),.5);
  let dir=norm(Vadd(a.direction,norm([signed(v[3]),signed(v[5]),signed(v[7])]),.55+dv/190));
  if(start&&start.mark>=0){
   let inherited=marks[start.mark];dir=norm(Vadd(dir,inherited.tangent,.35+ev/430));
  }
  // The shared domain is bounded gently, not prescribed a global silhouette.
  dir=norm(Vadd(dir,Vmul(p,-.12*Math.max(0,Math.hypot(...p)-2.4))));
  let length=.19+.63*(gv/255)**1.3, end=Vadd(p,dir,length);
  let join=null;
  if(other&&(av&12)===12&&Math.hypot(...Vadd(other.p,p,-1))>.10&&Math.hypot(...Vadd(other.p,p,-1))<3.2){
   end=other.p.slice();join=other.mark;length=Math.hypot(...Vadd(end,p,-1));
  }
  let side=norm(Vcross(dir,Math.abs(dir[2])>.84?[0,1,0]:[0,0,1])),up=norm(Vcross(dir,side));
  let bend=signed(ev)*length*.82,twist=signed(hv)*length*.65;
  let c1=Vadd(Vadd(lerp(p,end,.32),side,bend),up,twist*.35);
  let c2=Vadd(Vadd(lerp(p,end,.70),side,bend*(signed(v[16])||.25)),up,-twist);
  let width=(.013+.077*(fv/255)**1.6)*(join!==null?.78:1);
  // A deposit is only allowed after an executed exchange. Its kind, width and
  // spatial anchor are decoded from that exchange, not from a fossil template.
  let kind=(v[17]^v[19])%5;
  let mark={id:marks.length,actor:a.index,peer:b.index,round,p,c1,c2,end,
    tangent:norm(Vadd(end,c2,-1)),width,kind,texture:v[18],ribs:3+v[20]%8,
    twist:signed(v[21])*3.2,asym:.22+.73*v[22]/255,
    start:start?.mark??null,join,k:a.k};
  marks.push(mark);
  a.direction=mark.tangent;
  let tip={p:end,mark:mark.id};a.points.push(tip);
  if(start===other||join!==null)b.points.push(tip);
  if(a.points.length>80)a.points.shift();if(b.points.length>80)b.points.shift();
  return mark.id;
 }
 for(let round=1;round<=rounds;round++){
  const row=[];
  // Rotate turn order, but never exempt any of the twelve from its first encounter.
  for(let j=0;j<12;j++){
   let a=team[(j+round-1)%12];
   let probe=execute(a.tape,[a.memory,a.mail,a.tape[0],round,a.index,(marks.length&255),a.k,a.goal]);
   let selected=probe.r[0]%11,b=team[(a.index+1+selected)%12],compulsory=round===1;
   if(!compulsory && probe.r[2]<48){
    a.tape=probe.next.slice();
    row.push({actor:a.index,peer:null,compulsory:false,action:'no encounter',mark:null,choice:probe.r[2]});continue;
   }
   let call=receive(a,b,round,probe.r[1],0),reply=receive(b,a,round,call.mail,1);
   let decision=receive(a,b,round,reply.mail,2),v=decision.v;
   let mark=null;
   // Permission to make nothing remains absolute, including compulsory encounters.
   if((v[0]^reply.v[2])>=77)mark=deposit(a,b,v,round,decision.field);
   encounters++;
   row.push({actor:a.index,peer:b.index,compulsory,action:mark===null?'exchange only':marks[mark].join!==null?'bind':'deposit',mark,
    proposal:probe.r.slice(),call,reply,decision});
  }
  history.push({round,count:marks.length,encounters,batch:row});
  if(round%8===0)self.postMessage({progress:round,total:rounds});
 }
 return {seed,rounds,inputs:deck.map((k,i)=>({lot:i+1,id:k,line:K[k][0],name:K[k][1],model:K[k][2],url:SOURCE+K[k][0]})),marks,history,encounters};
}
self.onmessage=e=>{
 try{let {seed,rounds}=e.data;if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Invalid seed');rounds=bound(rounds|0,1,100);self.postMessage({result:generate(seed,rounds)})}
 catch(e){self.postMessage({error:String(e.message||e)})}
};
