/* Shadow Fossil / Twelve Rooms. Uses original LOTS47 interpreter and pinned K models. */
importScripts('shadow-fossil.js');
const CNUM=12,AGENTS=144;
const PROF_NAMES=['reach','turn','branch','thickness','flattening','corrugation','membrane','porosity','bias'];
// Material limits, not predesigned fossil shapes. Every column is traversed independently.
// Each room starts with a distinct palette; cross-room exchanges change the palette.
const RAW=[
 [.95,.14,.20,.13,.15,.10,.07,.25,.90], // long fine filaments
 [.24,.38,.85,.95,.15,.30,.04,.08,.19], // thick compact mineral
 [.55,.94,.30,.40,.08,.94,.06,.18,.58], // curled rib
 [.42,.44,.56,.45,.91,.20,.97,.07,.45], // broad lamina
 [.75,.32,.93,.24,.46,.25,.38,.98,.72], // branching perforations
 [.37,.76,.73,.66,.47,.78,.19,.32,.20], // corrugated forks
 [.88,.72,.11,.22,.68,.22,.78,.35,.83], // ribbon tendrils
 [.34,.20,.96,.62,.25,.04,.12,.68,.50], // dense split network
 [.70,.16,.48,.77,.90,.61,.20,.15,.95], // broad keeled rod
 [.27,.99,.51,.35,.57,.48,.65,.80,.11], // folded porous deposits
 [.68,.52,.70,.16,.23,.84,.48,.53,.33], // delicate spines
 [.49,.59,.25,.86,.78,.43,.83,.46,.66]  // folded plates on thick stems
];
const pName=['Filament','Nodule','Rib','Lamina','Lattice','Fork','Ribbon','Network','Keel','Fold','Spine','Plate'];
const copy3=x=>x.map(y=>y.slice());
const dist=(a,b)=>Math.hypot(...Vadd(a,b,-1));
const mix1=(a,b,t)=>a+(b-a)*t;
const shuffle=(n,rng)=>{let a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i;i--){let j=rng()%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function cubic(m,t){let a=lerp(m.p,m.c1,t),b=lerp(m.c1,m.c2,t),c=lerp(m.c2,m.end,t);return lerp(lerp(a,b,t),lerp(b,c,t),t)}
function coreRadius(m,t){return m.width*(.38+.62*Math.sin(Math.PI*t)**.65)}
function samples(m){return Array.from({length:9},(_,i)=>({p:cubic(m,i/8),r:coreRadius(m,i/8)*.85,mark:m.id,room:m.room,t:i/8}))}
function simulateColony(seed,rounds){
 let state=hash(seed)||1;const rng=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0};
 let permutation=shuffle(12,rng),offsets=[],parent=Array.from({length:12},(_,i)=>i),roomInfo=[],team=[],marks=[],dots=[],roomDots=Array.from({length:12},()=>[]),history=[],bonds=[],exchanges=0,hybrids=0,motion=[];
 const root=i=>{while(parent[i]!==i)i=parent[i];return i};
 const groups=()=>new Set(parent.map((_,i)=>root(i))).size;
 const world=(p,r)=>Vadd(p,offsets[r]);
 const local=(p,r)=>Vadd(p,offsets[r],-1);
 // A rotated, spaced shell of twelve independently situated White Rooms.
 const phi=2.399963229728653,rotSeed=(rng()%1000)/1000*Math.PI*2;
 for(let r=0;r<12;r++){
  let z=1-2*(r+.5)/12,rad=Math.sqrt(1-z*z),th=phi*r+rotSeed;
  offsets.push([5.8*rad*Math.cos(th),5.8*z,5.8*rad*Math.sin(th)]);
  let style=permutation[r],deck=shuffle(12,rng),basis=RAW[style].map((v,j)=>bound(v+(rng()%101-50)/850,.02,.98));
  let axis=norm([signed(rng()&255),signed(rng()&255),signed(rng()&255)]);
  roomInfo.push({room:r+1,palette:pName[style],profile:basis,axis,inputs:deck.map((k,i)=>({lot:i+1,k,name:K[k][1],line:K[k][0],url:SOURCE+K[k][0],model:K[k][2]}))});
  for(let i=0;i<12;i++){
   let id=r*12+i,key=hash(seed+':'+r+':'+i+':'+K[deck[i]][0]),a=artist(key&255,id);
   a.tape=bootstrap(a).map((x,j)=>x^((key>>>(8*(j%4)))&255));a.room=r;a.k=deck[i];a.mail=a.memory;
   a.profile=basis.map((x,j)=>bound(x+(a.tape[j]/255-.5)*.11,.01,.99));a.orig=a.profile.slice();
   a.d=norm([signed(a.tape[0]),signed(a.tape[1]),signed(a.tape[2])]);
   a.latent=Vmul(a.d,.12+.29*a.tape[3]/255);a.points=[];team.push(a)
  }
 }
 const startOffsets=copy3(offsets);
 function exchangeOne(a,b,round,signal,mode){
  let field=kInput(a.k,[a.memory,b.mail,signal,round*7,a.tape[0],b.tape[0]]);
  let geom=a.profile.reduce((v,x,i)=>v^((Math.round(x*255)<<i)&255),0);
  let input=[a.memory,b.mail,...field.bytes,round&255,geom,(signal+mode*53)&255];
  let q=execute(a.tape,input),v=q.r.concat(q.stream,q.next).slice(0,24);
  a.tape=q.next.slice();a.mail=v[1]^v[8];a.memory=v[0]^a.mail;
  let glyph=q.steps.flatMap(s=>s.path.map(x=>language.names[x.g]));
  return {input,v,field:field.bytes,glyph}
 }
 function hybrid(a,b,o,p){
  // The two kinds influence one another only after contact. Direction and amount
  // of mixing (and a bounded mutation) are chosen by the two LOTS outputs.
  let f=.10+.52*o.v[6]/255,g=.10+.52*p.v[6]/255,old=a.profile.slice(),other=b.profile.slice();
  a.profile=old.map((x,i)=>bound(mix1(x,other[i],f)+(signed(o.v[12+i])*.085),.01,.99));
  b.profile=other.map((x,i)=>bound(mix1(x,old[i],g)+(signed(p.v[12+i])*.085),.01,.99));
  hybrids++;
 }
 function weld(x,y,round,stage,distance){
  let u=root(x.room),v=root(y.room);if(u===v)return;
  let first=team[marks[x.mark].actor],second=team[marks[y.mark].actor];
  let before=[first.profile.slice(),second.profile.slice()];parent[Math.max(u,v)]=Math.min(u,v);
  let a=exchangeOne(first,second,round,second.mail,3),b=exchangeOne(second,first,round,first.mail,3);
  hybrid(first,second,a,b);exchanges++;
  let px=world(x.p,x.room),py=world(y.p,y.room);
  // Record the actual two overlapping core samples, no fabricated connector.
  bonds.push({round,stage,rooms:[x.room+1,y.room+1],marks:[x.mark,y.mark],t:[x.t,y.t],local:[x.p,y.p],radii:[x.r,y.r],distance,point:lerp(px,py,.5),before,after:[first.profile.slice(),second.profile.slice()],signals:[a,b],components:groups(),at:marks.length});
 }
 // Grid of sampled core spheres. The radii represent a conservative core, not
 // the ornamental fringe. Contact is evaluated at discrete motion substeps.
 let grid=new Map(),cell=.65;
 function cells(p,r,fn){let lo=p.map(v=>Math.floor((v-r)/cell)),hi=p.map(v=>Math.floor((v+r)/cell));for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)fn(x+','+y+','+z)}
 function insert(d,round,stage,check){let p=world(d.p,d.room),item={...d,w:p};
  if(check&&groups()>1){let seen=new Set();cells(p,d.r,key=>{
   for(let e of grid.get(key)||[]){if(root(d.room)===root(e.room)||seen.has(e))continue;seen.add(e);let d0=dist(p,e.w);if(d0<=d.r+e.r)weld(d,e,round,stage,d0);}
  })}
  cells(p,d.r,key=>{let a=grid.get(key);if(!a)grid.set(key,a=[]);a.push(item)})
 }
 function rebuild(round,stage){grid.clear();for(let d of dots){insert(d,round,stage,true);if(groups()===1){grid.clear();break}}}
 function choosePoint(a,k){
  if(!a.points.length)return null;
  return a.points[(k*19+a.points.length-1)%a.points.length];
 }
 function recordPoint(a,p,room,mark){a.points.push({p,room,mark});if(a.points.length>48)a.points.shift()}
 function deposit(a,b,o,round){
  let v=o.v,style=a.profile.map((x,i)=>bound(x+(signed(v[11+i])*.09),.01,.99));
  let [reach,turn,branch,thick,flat,rib,membrane,porous,bias]=style;
  const own=choosePoint(a,v[4]),other=choosePoint(b,v[5]);
  let from=(other&&(!own||v[2]<45+branch*125))?other:own||other;
  // More linear palettes favour the most recent endpoint; branching palettes
  // revisit older points. Anchor ownership is retained across physical welds.
  if(a.points.length&&v[3]>branch*230&&(!other||v[7]>95))from=a.points.at(-1);
  let p=from?local(world(from.p,from.room),a.room):Vmul(Vadd(a.latent,b.latent),.5);
  let axis=roomInfo[a.room].axis,flow=norm([signed(v[3]),signed(v[6]),signed(v[7])]),sgn=(a.d[0]*axis[0]+a.d[1]*axis[1]+a.d[2]*axis[2])<0?-1:1;
  let dir=norm(Vadd(Vadd(Vmul(a.d,.42+1.0*(1-turn)),flow,.55+turn*.9),axis,bias*sgn*.85));
  // Soft confinement only while detached; no target silhouette.
  if(groups()>1){let radial=dist(p,[0,0,0]);if(radial>1.7)dir=norm(Vadd(dir,p,-.15*(radial-1.7)))}
  let length=(.17+.92*reach)*(.42+.88*v[9]/255),end=Vadd(p,dir,length),join=null;
  if(other&&v[8]<25+branch*42&&dist(world(other.p,other.room),world(p,a.room))>.12&&dist(world(other.p,other.room),world(p,a.room))<1.65){
   end=local(world(other.p,other.room),a.room);join=other.mark;length=dist(p,end)
  }
  let side=norm(Vcross(dir,Math.abs(dir[2])>.82?[0,1,0]:[0,0,1])),up=norm(Vcross(dir,side));
  let bend=signed(v[12])*length*(.10+turn*1.05),twist=signed(v[13])*length*(.10+turn*.81);
  let c1=Vadd(Vadd(lerp(p,end,.28),side,bend),up,twist),c2=Vadd(Vadd(lerp(p,end,.72),side,bend*signed(v[14])),up,-twist*.58);
  let width=(.019+.12*thick**1.38)*(.65+.65*v[10]/255);
  let m={id:marks.length,room:a.room,actor:a.index,peer:b.index,round,p,c1,c2,end,width,style,phase:v[16]/255*6.283,texture:v[17],twist:signed(v[18])*(.5+turn*4),join,start:from?.mark??null,k:a.k};
  marks.push(m);a.d=norm(Vadd(end,c2,-1));recordPoint(a,end,a.room,m.id);
  if(from===other||join!==null)recordPoint(b,end,a.room,m.id);
  for(let d of samples(m)){dots.push(d);roomDots[a.room].push(d);if(groups()>1)insert(d,round,'growth',true)}
  return m.id;
 }
 // Drift is a shared-room transport condition. Independent material clusters
 // move towards nearby occupied samples after the five-round isolated incubation.
 // Components already welded are moved as rigid groups, so welds persist.
 function drift(round){
  if(round<=5||groups()===1)return;
  for(let step=0;step<3&&groups()>1;step++){
   let sets=new Map();for(let r=0;r<12;r++){let k=root(r);if(!sets.has(k))sets.set(k,[]);sets.get(k).push(r)}
   let centers=[];
   for(let [k,rs] of sets){
    let pts=[];for(let r of rs){
     let d=roomDots[r],n=d.length;if(!n)continue;
     // Deterministically sample the occupied material including its early exterior.
     let skip=Math.max(1,Math.floor(n/35));for(let i=0;i<n;i+=skip)pts.push(world(d[i].p,r));
     pts.push(world(d[n-1].p,r));
    }
    if(!pts.length)pts=rs.map(r=>offsets[r].slice());
    centers.push({k,rs,pts})
   }
   let movement=new Map();
   for(let g of centers){
    let nearest=Infinity,vec=null;
    for(let h of centers){if(g===h)continue;for(let a of g.pts)for(let b of h.pts){let d=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;if(d<nearest){nearest=d;vec=Vadd(b,a,-1)}}}
    let speed=Math.min(.15,.045+round*.0035);
    movement.set(g.k,vec?Vmul(norm(vec),Math.min(speed,Math.sqrt(nearest)*.35)): [0,0,0]);
   }
   for(let r=0;r<12;r++)offsets[r]=Vadd(offsets[r],movement.get(root(r)));
   rebuild(round,'drift '+(step+1));motion.push({offsets:copy3(offsets),components:groups()});
  }
 }
 for(let round=1;round<=rounds;round++){
  motion=[];drift(round);
  let events=[],counts=Array(12).fill(0);
  for(let n=0;n<144;n++){
   let a=team[(n+(round-1)*13)%144],profileSignal=a.profile.reduce((s,x,i)=>s^((Math.round(x*255)<<i)&255),0);
   let probe=execute(a.tape,[a.memory,a.mail,a.tape[0],round&255,a.index,profileSignal,a.k,a.goal]);
   let compulsory=round===1;
   if(!compulsory&&probe.r[2]<42){a.tape=probe.next.slice();events.push({actor:a.index,peer:null,compulsory,mark:null,action:'rest'});continue}
   let localPeers=team.slice(a.room*12,a.room*12+12).filter(x=>x!==a),foreign=compulsory?[]:team.filter(x=>x.room!==a.room&&root(x.room)===root(a.room));
   let candidates=(foreign.length&&probe.r[3]>77)?foreign:localPeers,b=candidates[(probe.r[0]+256*probe.r[1])%candidates.length];
   let call=exchangeOne(a,b,round,probe.r[1],0),reply=exchangeOne(b,a,round,call.v[1],1),o=exchangeOne(a,b,round,reply.v[1],2);
   let crossRoom=a.room!==b.room;
   if(crossRoom)hybrid(a,b,o,reply);
   else a.profile=a.profile.map((x,i)=>bound(x+signed(o.v[12+i])*.006,.01,.99));
   let mark=(o.v[0]^reply.v[2])>=75?deposit(a,b,o,round):null;
   exchanges++;if(mark!==null)counts[a.room]++;
   events.push({actor:a.index,peer:b.index,compulsory,crossRoom,mark,action:mark===null?'exchange only':'deposit',input:o.input,field:o.field,output:o.v,glyph:o.glyph,profile:a.profile.slice()});
  }
  history.push({round,count:marks.length,exchanges,hybrids,components:groups(),motion,offsets:copy3(offsets),roots:parent.map((_,i)=>root(i)),counts,events});
  if(round%4===0)self.postMessage({progress:round,total:rounds,components:groups()});
 }
 return {seed,rounds,roomInfo,startOffsets,marks,history,bonds,exchanges,hybrids};
}
self.onmessage=e=>{try{const {seed,rounds}=e.data;if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Invalid seed');self.postMessage({result:simulateColony(seed,bound(rounds|0,1,100))})}catch(e){self.postMessage({error:String(e.stack||e)})}}
