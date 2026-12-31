/* THE SPACE BETWEEN · compulsory collective studio.
   Actual LOTS47 VM, twelve pinned source inputs, eleven rounds of all-pair encounters. */
importScripts('create.js','jewellery-langlands-inputs.js','jewellery-alchemy-forms.js','jewellery-alchemy-territory.js');
(()=>{
'use strict';
const T=Territory,MAX=11,METAL=180,TAU=T.TAU,copy=x=>JSON.parse(JSON.stringify(x)),S=(v,k)=>v[((k%v.length)+v.length)%v.length],sym=x=>(x-127.5)/127.5;
const OPS={MARK:'grow',ACT:'grow',LIFT:'grow',WEAVE:'weave',CROWN:'wrap',FOLD:'wrap',BRAID:'weave',CROSS:'bridge',FORK:'branch',SUTURE:'bridge',SCAR:'reshape',SEAM:'bridge',GATHER:'branch',TILT:'reshape',RECODE:'reshape',SKIN:'reshape',PENUMBRA:'reshape',DROP:'reshape',EXPEL:'reshape',PRUNE:'reshape',SEPARATE:'reshape','PORT / REFUSE':'reshape',REST:'reshape',HORIZON:'reshape',THRESHOLD:'reshape',REGRET:'reshape'};
function run(seed,K=.55,langlands=true,zone='hand'){
 let bytes=seed.match(/../g).map(x=>parseInt(x,16)),offset=bytes.reduce((s,x)=>s+x,0)%12,step=[1,5,7,11][bytes[0]%4],parts=T.body(K,0,zone);zone=parts.zone;
 let scale=T.territory(zone).scale,work=T.working(parts),limit=17+bytes[10]%14,people=bytes.map((m,i)=>{let a=artist(m,i),src=LanglandsK[(offset+i*step)%12],key=src.codeKey;a.src=src;a.key=key;a.features=src.features;a.localK=(key[0]+key[9]+(src.features.reduce((s,x)=>s+x,0)%256))/(3*255);a.mix=key.slice();a.tape=bootstrap(a).map((x,j)=>(x^key[j%20]^src.features[j%src.features.length])&255);a.active=true;a.inbox=0;a.made=0;return a});
 let edges=[],scars=[],events=[],rounds=[],nextId=1,at=0,alloy=0,attempts=0,rejected=0,siteIds=new Map(),siteIndex=0;
 const used=()=>edges.reduce((s,e)=>s+e.units,0),scene=()=>({edges:copy(edges),scars:[],metal:METAL-used(),active:12,round:at,alloy}),trace=x=>x.steps.flatMap(s=>s.path.map(p=>language.names[p.g]));
 const node=s=>{let p={part:s.part,t:s.t,angle:s.angle,gap:s.gap};let k=JSON.stringify(p);if(!siteIds.has(k))siteIds.set(k,++siteIndex);return {...p,node:siteIds.get(k)}};
 const endpoint=s=>s.node?copy(s):node(s),choose=(arr,p)=>arr.length?arr[S(p,0)%arr.length]:null;
 function site(v,k=0){let part=work[S(v,k)%work.length],[lo,hi]=T.range(parts,part);return node({part,t:lo+(hi-lo)*(.08+.84*S(v,k+1)/255),angle:S(v,k+2)/255*TAU,gap:Math.max(.17,scale*(.14+.10*S(v,k+3)/255)+.055)})}
 function sense(a,b,r,tag){let p=a.site||site(a.key),w=T.sitePoint(p,parts),mean=Math.round(Math.min(255,T.distance(w,parts)*180)),peer=b?b.inbox:0;
  return [a.memory,(peer^a.mix[(r+tag)%20])&255,Math.round(255*used()/METAL),a.goal,r&255,a.index,(Math.round((K*.55+a.localK*.45)*255)^mean^tag)&255,(a.inbox^a.key[(r+a.index)%20])&255]}
 function input(a,b,r,v){let x=a.mix[(r+S(v,5))%20],y=b.mix[(r+S(v,7))%20],p=a.features[S(v,8)%a.features.length],q=b.features[S(v,9)%b.features.length],couple=(.16+.44*K),f=(x*(1-couple)+y*couple)/255;return {own:a.src.id,peer:b.src.id,localK:a.localK,blend:f,turn:(f-.5)*TAU*1.18+sym(S(v,6))*.70,rise:scale*(.05+.30*((p+q+x+y)%101)/100),flow:(x^y^S(v,11))/255,complex:[sym(x),sym(y)],profile:(p+q+S(v,2)+a.key[7]+b.key[13])%8,morph:Alchemy.encounter(a,b,v,K)}}
 function proposals(a,b,r){let scan=execute(a.tape,sense(a,b,r,0)),obs=sense(a,b,r,scan.r[0]),maker=execute(scan.next,obs),ops=[];
  for(let j=0;j<5;j++){let t=maker.next.slice(),k=(maker.r[2]+j*13)%t.length;t[k]^=a.key[(r+j)%20]^b.mix[(r+j*3)%20];let u=obs.slice();u[6]^=maker.stream[j%maker.stream.length]^a.key[(r+j)%20];u[7]^=b.mix[(r+j)%20];let z=execute(t,u),v=z.r.concat(z.stream,z.next),g=(z.r[0]+z.stream.at(-1))%47,glyph=language.names[g],decoded=readGlyph(g,z.r[1]&15),op=OPS[glyph]||'reshape',j0=execute(a.tape,[decoded.value,z.r[2],z.r[3],a.goal,b.inbox,r,j,a.memory]),score=j0.r[maker.r[3]%8]^j0.stream.at(-1);ops.push({j,z,v,g,glyph,decoded,op,score})}
  return ops.sort((x,y)=>x.score-y.score);
 }
 function safe(e){attempts++;let m=T.materialRings(e,parts);if(!m.valid||(zone==='neck'&&m.rings.some(r=>r.some(p=>p[1]<-2.59)))){rejected++;return false}return true}
 function anchors(a,b){let peer=edges.filter(e=>e.owner===b.index),own=edges.filter(e=>e.owner===a.index);return (peer.length?peer:own.length?own:edges).flatMap(e=>[e.a,e.b])}
 function material(a,b,op,v,math,first=false){
  let avail=METAL-used(),stock=edges.length,all=edges.flatMap(e=>[e.a,e.b]),pool=anchors(a,b),base=stock?copy(pool[S(v,3)%pool.length]):endpoint(a.site);
  if(!stock&&zone==='neck'){let z=site(v,7);base=node({...z,part:0,t:T.limitT(parts,0,z.t)})}
  // A compulsory first contribution is an attached new strand. Later rounds may reshape existing shared material.
  if(first||(!['reshape'].includes(op)&&avail>1&&stock<limit)){
   for(let trial=0;trial<20;trial++){
    if(avail<1)break;
    let vv=v.map((x,i)=>(x+a.key[(i+trial)%20]*trial+b.mix[(i+trial*3)%20])&255),start=stock?copy(pool[(S(vv,3)+trial)%pool.length]):(trial?site(vv,7):base);
    let [lo,hi]=T.range(parts,start.part),turn=math.turn*(.85+1.35*math.morph.accent)+sym(S(vv,8))*1.2,dt=sym(S(vv,7))*(hi-lo)*.72;
    let wrap=!stock||(op==='wrap'&&trial<5&&!(zone==='neck'&&start.part>=2))?(S(vv,6)%2?1:-1):0;
    if(trial>=12){wrap=0;turn=(trial%2?1:-1)*(.10+.035*(trial-12));dt=(trial%2?1:-1)*.025}
    if(wrap)dt*=.4;
    let end=node({part:start.part,t:T.limitT(parts,start.part,start.t+dt),angle:start.angle+turn,gap:Math.max(.17,start.gap+sym(S(vv,9))*.075*scale)});
    if(!wrap&&stock&&trial<5&&op==='bridge'){let other=all[(S(vv,4)+trial)%all.length];if(other.node!==start.node&&T.norm(T.sub(T.sitePoint(start,parts),T.sitePoint(other,parts)))<2.0*scale)end=copy(other)}
    if(!wrap&&stock&&trial<7&&work.length>1&&(first||op==='branch'||op==='bridge'||S(vv,5)%3!==0)){
      // Each source seeks a different anatomical territory, but must connect to an existing node.
      let choices=work.filter(x=>x!==start.part),p0=T.sitePoint(start,parts),opts=[];
      for(let z=0;z<Math.min(choices.length*2,12);z++){
        let part=choices[(S(vv,4)+a.src.id+b.src.id+z)%choices.length],[low,high]=T.range(parts,part);
        let t=low+(high-low)*(.16+.68*S(vv,7+z*2)/255),angle=S(vv,8+z*3)/255*TAU;
        let other=node({part,t,angle,gap:.17}),point=T.sitePoint(other,parts),distance=T.norm(T.sub(point,p0));
        if(distance>.22*scale&&distance<(zone==='neck'?2.65:zone==='head'?2.35:1.85)*scale)opts.push({other,score:Math.abs(distance-(.65+math.morph.energy*.65)*scale)+.10*z});
      }
      if(opts.length){opts.sort((a,b)=>a.score-b.score);end=opts[0].other;}
    }
    let units=Math.min(avail,Math.max(1,2+S(vv,12)%4)),width=scale*(.055+units*.019+math.flow*.040),thick=scale*(.027+.004*units);
    if(trial>=12){width*=.65;thick*=.85;units=1}
    let e={id:nextId,owner:a.index,a:endpoint(start),b:endpoint(end),wrap,units,width,thickness:thick,taper:.42+.53*S(vv,14)/255,twist:sym(S(vv,15))*2.2,wave:sym(S(vv,16))*.85,rise:trial>=12?.045*scale:T.clamp(math.rise*(wrap?.52:1),.035*scale,.38*scale),lattice:op==='weave'?scale*(.025+.045*math.flow):scale*.018*sym(S(vv,17)),flute:math.flow*2,alloy:math.profile,morph:{...math.morph,phase:math.morph.phase+trial*.19},shapeScale:trial<5?1:trial<10?.73:trial<12?.48:.18};
    if(safe(e)){edges.push(e);nextId++;a.site=copy(e.b);a.made++;return {op:wrap?'wrap':op,math,result:(wrap?'encircled the body · ':'joined shared jewellery · ')+Alchemy.names[e.morph.own]+' × '+Alchemy.names[e.morph.peer],element:e.id,siteA:e.a,siteB:e.b,wrap,units,source:a.src.id,peerSource:b.src.id,clearance:T.CLEAR}}
   }
  }
  // Endpoints and joins stay intact. Every feasible reshape is collision checked before commit.
  if(edges.length){let candidates=edges.filter(e=>e.owner===b.index);if(!candidates.length)candidates=edges;for(let j=0;j<Math.min(8,candidates.length+3);j++){let old=candidates[(S(v,3)+j)%candidates.length],e={...old,rise:T.clamp(old.rise+sym(S(v,5+j))*.12*scale,.025*scale,.44*scale),twist:T.clamp(old.twist+sym(S(v,6+j))*.65,-2.8,2.8),wave:T.clamp(old.wave+sym(S(v,8+j))*.23,-1.1,1.1),lattice:T.clamp((old.lattice||0)+sym(S(v,11+j))*.028*scale,-.09*scale,.09*scale),flute:(old.flute+math.flow*.35)%2,alloy:(j===0&&S(v,12)%4===0?math.profile:old.alloy),morph:{...old.morph,peer:math.morph.own,blend:Math.max(.18,Math.min(.48,(old.morph.blend+math.morph.blend)*.5)),phase:old.morph.phase+sym(S(v,7+j))*.52,gain:T.clamp(old.morph.gain+sym(S(v,5+j))*.17,.69,1.55),energy:T.clamp(old.morph.energy+sym(S(v,9+j))*.13,.55,1.66),revision:(old.morph.revision||0)+1},shapeScale:j<4?Math.min(1,old.shapeScale+.13):old.shapeScale};
    if(safe(e)){edges[edges.indexOf(old)]=e;a.site=copy(e.b);return {op:'reshape',math,result:'hybridised '+Alchemy.names[e.morph.own]+' × '+Alchemy.names[e.morph.peer]+'; joins retained',element:e.id,siteA:e.a,siteB:e.b,source:a.src.id,peerSource:b.src.id,clearance:T.CLEAR}}
   }
   // The compulsory encounter is still executed; preserve geometry if all proposed edits failed safety.
   let e=candidates[S(v,3)%candidates.length];a.site=copy(e.b);return{op:'encounter',math,result:'unsafe proposals rejected; peer influence retained in tape',element:e.id,siteA:e.a,siteB:e.b,source:a.src.id,peerSource:b.src.id}
  }
  throw Error('No certified initial strand found for '+zone);
 }
 // Six pairs first encounter the skin. Source inputs are present in all initial tapes.
 for(let j=0;j<12;j+=2){let a=people[j],b=people[j+1],out=[];for(let [p,q] of [[a,b],[b,a]]){let z=execute(p.tape,sense(p,q,0,17)),v=z.r.concat(z.stream,z.next),s=site(v,2);out.push({p,q,z,s,msg:z.r[0]^z.stream.at(-1)})}
  for(let i=0;i<2;i++){let {p,q,z,s,msg}=out[i],before=p.tape.slice();p.site=s;p.tape=z.next.slice();p.inbox=out[1-i].msg;p.memory=z.r[1]^p.inbox;p.goal=z.r[2];events.push({round:0,lot:p.index+1,peer:q.index+1,action:'compulsory body encounter',site:s,sent:msg,received:p.inbox,tapeBefore:before,tapeAfter:p.tape.slice(),trace:trace(z),source:p.src.id,state:scene()})}}
 rounds.push({round:0,state:scene()});
 // Circle schedule: all 66 unordered pairs meet exactly once; both sides act in every pair.
 let circle=Array.from({length:12},(_,i)=>(i+offset)%12);
 for(let r=1;r<=MAX;r++){
  at=r;for(let i=0;i<6;i++){
   let aa=people[circle[i]],bb=people[circle[11-i]];
   for(let [a,b] of [[aa,bb],[bb,aa]]){let opts=proposals(a,b,r),c=opts[0],old=a.tape.slice(),oldMemory=a.memory,math=input(a,b,r,c.v);a.tape=c.z.next.slice();a.memory=c.z.r[1]^a.inbox;a.goal=c.z.r[2];let msg=c.decoded.value^c.z.r[6];b.inbox=msg;
    a.mix=a.mix.map((v,j)=>Math.round(v*(1-.16-.22*K)+b.mix[(j+r)%20]*(.16+.22*K))^((a.key[j]^msg)&15));
    let change=material(a,b,c.op,c.v,math,r===1);
    if(r===1&&a.made===0)throw Error('Compulsory contribution could not be safely formed');
    events.push({round:r,lot:a.index+1,peer:b.index+1,action:change.op,glyph:c.glyph,operand:c.decoded.args,glyphResult:c.decoded.result,sent:msg,tapeBefore:old,tapeAfter:a.tape.slice(),memoryBefore:oldMemory,memoryAfter:a.memory,chosen:c.j,candidates:opts.map(o=>({glyph:o.glyph,action:o.op,score:o.score})),trace:trace(c.z),source:a.src.id,peerSource:b.src.id,change,state:scene()});
   }
  }rounds.push({round:r,state:scene()});circle=[circle[0],circle.at(-1),...circle.slice(1,-1)];
 }
 return{seed,K,langlands:true,zone,limits:{rounds:MAX,metal:METAL,strands:limit},events,rounds,roundCount:MAX,stop:'all 66 pairs completed',final:scene(),sources:people.map(a=>({lot:a.index+1,...a.src,localK:a.localK,contributions:a.made,morphology:Alchemy.names[a.src.id-1]})),geometry:{attempts,rejected,clearance:T.CLEAR},tapes:people.map(a=>a.tape),glyphs:language.names};
}
self.livingJewelleryRun=run;self.onmessage=async e=>{try{let {seed,K,zone}=e.data;await T.load(zone);if(!/^[0-9a-f]{24}$/.test(seed))throw Error('Invalid seed');self.postMessage({ok:true,...run(seed,T.clamp(Number(K)||0,0,1),true,zone)})}catch(error){self.postMessage({ok:false,error:String(error)})}};
})();

