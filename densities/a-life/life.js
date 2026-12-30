/* WHITE ROOM: A LIFE — a finite, soft-cell artificial life substrate for LOTS47. */
'use strict';
if(typeof importScripts==='function')importScripts('lots47-vm.js');
const runLife=(()=>{
const LIFE={ticks:198,cap:96,rad:18,drainStart:105,drainEnd:130};
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)), byte=v=>Math.round(cl(v,0,255)), mod=v=>v&255, tau=2*Math.PI, unit01=v=>v/255;
const glyphsOf=q=>[...new Set(q.steps.flatMap(s=>s.path.map(p=>p.g)))].map(g=>language.names[g]);
const lawHex=t=>t.map(x=>x.toString(16).padStart(2,'0')).join('');
function channels(r,peer){
 const w=1+r[0]%9, weights=(r[6]&1)?[w,-w]:[0];
 const polar=t=>[Math.cos(t),Math.sin(t)], product=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
 const A=weights.map(n=>polar(n*.24)),B=[polar(r[1]/256*tau),polar(peer/256*tau)];
 const tensor=A.flatMap(a=>B.map(b=>product(a,b))), factor=tensor.reduce((z,[x,y])=>product(z,[1-.53*x,-.53*y]),[1,0]);
 return [weights.length===1?0:128+w,byte(127.5*(1+tensor.reduce((n,z)=>n+z[0],0)/tensor.length)),byte(255*Math.min(3.8,Math.hypot(...factor))/3.8)];
}
function runLife(seed,opts={}){
 if(!/^[0-9a-f]{24}$/i.test(seed))throw Error('Expected 12 hexadecimal bytes');
 const langlands=!!opts.langlands, L={...LIFE,...opts.limits}, cells=new Map(), frames=[], events=[], agents=seed.match(/../g).map((str,i)=>{const a=artist(parseInt(str,16),i);return {...a,tape:bootstrap(a),visits:0,retired:false,sleep:0,mail:a.memory}});
 let id=0,divisions=0,deathCount=0,peak=2,generation=0,remaining=110,mathUses=0,blocked=0,contacts=0,exchanges=0,rewrites=0,extinction=null,firstDivision=null;
 const emit=(tick,type,info)=>events.push({tick,type,...info});
 function run(tape,input,peer){const q=execute(tape,input);if(!langlands||!(q.r[7]&1))return q;const ch=channels(q.r,peer),obs=input.slice();[2,3,6].forEach((k,i)=>obs[k]^=ch[i]);mathUses++;return {...execute(tape,obs),channel:ch};}
 function make(tape,lineage,x,y,mass,energy,state,parent,tick,gen,inherit){
  const c={id:id++,tape:tape.slice(),lineage,x,y,mass,energy,state,parent,born:tick,gen,angle:state/256*tau,vx:0,vy:0,shape:.12,lobes:3,polarity:0.15,adhesion:.2,speed:.4,grow:0,permit:false,threshold:1.65,rest:false,phase:0,split:null,death:null,signal:state,stress:0,texture:state,inherit};
  cells.set(c.id,c);return c;
 }
 function radius(c){return Math.sqrt(c.mass)*.82}
 for(let i=0;i<2;i++){let group=agents.slice(i*6,i*6+6),tape=Array.from({length:32},(_,j)=>group[j%6].tape[j]);let c=make(tape,i,i?1.04:-1.04,i?.12:-.08,1,.78,group[0].memory,null,0,0,null);c.angle=i?Math.PI:0;emit(0,'founder',{id:c.id,lineage:i,law:lawHex(tape),lots:group.map(a=>a.index+1)});}
 function living(){return [...cells.values()].filter(c=>c.death===null);}
 function snapshot(tick,encounters=[],n=0){
  const live=living();peak=Math.max(peak,live.length);
  frames.push({tick,live:live.length,divisions,deaths:deathCount,generation,contacts,exchanges,rewrites,mathUses,nutrient:n,remaining,encounters,retired:agents.filter(a=>a.retired).length,
   cells:[...cells.values()].map(c=>({id:c.id,lineage:c.lineage,x:c.x,y:c.y,mass:c.mass,energy:c.energy,angle:c.angle,shape:c.shape,lobes:c.lobes,polarity:c.polarity,adhesion:c.adhesion,phase:c.phase,death:c.death===null?null:tick-c.death,parent:c.parent,born:c.born,gen:c.gen,signal:c.signal,stress:c.stress,texture:c.texture,rest:c.rest,law:lawHex(c.tape)}))});
 }
 snapshot(0,[],1);
 for(let tick=1;tick<=L.ticks;tick++){
  const now=living(),trace=[],supply=cl((L.drainEnd-tick)/(L.drainEnd-L.drainStart),0,1);
  const nutrient=supply*cl(remaining/24,0,1);
  if(now.length && (tick===1||tick%12===0)){
   const old=agents.map(a=>({...a,tape:a.tape.slice()}));
   for(const a of agents){
    if(a.retired){trace.push({lot:a.index+1,action:'retired'});continue;}
    if(tick!==1&&a.sleep){a.sleep--;trace.push({lot:a.index+1,action:'resting'});continue;}
    let peer=(a.index+1+a.memory%11)%12,b=old[peer],live=living();
    if(!live.length)break;
    const c=live[(a.memory+a.index)%live.length],obs=[a.memory,b.mail,mod(live.length),byte(c.energy*255),mod(tick),a.index,c.state,mod(c.gen)];
    const s=synth(a,b,b.mail,mod(live.length^c.state),mod(tick)),q=run(s.program,obs,b.mail);
    a.visits++;a.tape=q.next.slice();a.memory=crossWord(a.memory,q.r[2]);a.mail=q.stream.at(-1);
    let action='observe',mode=q.r[0]&7;
    if(mode===3||mode===4||mode===5){const prior=lawHex(c.tape);c.tape=q.next.slice();c.rest=false;rewrites++;action='rewrite cell law';emit(tick,'revision',{lot:a.index+1,cell:c.id,prior,next:lawHex(c.tape)});}
    if(mode===6){c.rest=true;action='rest cell';}
    if(mode===7){c.rest=false;action='wake cell';}
    if((q.r[7]&15)===0)a.retired=true;else if((q.r[7]&7)===1)a.sleep=1;
    trace.push({lot:a.index+1,peer:peer+1,cell:c.id,action,glyphs:glyphsOf(q),retired:a.retired,math:!!q.channel});emit(tick,'encounter',trace.at(-1));
   }
  }
  // Local cells sense neighbours, pressure, the medium and each other's signal. Decisions are native executable outputs.
  let live=living(), seen=new Map();
  for(const c of live)seen.set(c.id,{neighbors:[],pressure:0,foreign:0,signal:0});
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
   const a=live[i],b=live[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.0001,R=radius(a)+radius(b);
   if(d<R*1.23){const sa=seen.get(a.id),sb=seen.get(b.id);sa.neighbors.push(b);sb.neighbors.push(a);sa.signal^=b.signal;sb.signal^=a.signal;if(a.lineage!==b.lineage){sa.foreign++;sb.foreign++;}sa.pressure+=Math.max(0,1-d/R);sb.pressure+=Math.max(0,1-d/R);}
  }
  for(const c of live){
   const s=seen.get(c.id);c.stress=cl(s.pressure,0,1);const control=tick===1||(tick+c.id)%5===0||tick===c.born+1;
   if(control&&!c.split){
    const obs=[c.state,byte(nutrient*255),byte(c.energy*255),mod(s.neighbors.length*19),s.signal,mod(tick-c.born),byte(c.stress*255),mod(c.gen*17+s.foreign*31)];
    const q=run(c.tape,obs,s.signal),v=q.r.concat(q.stream,q.next);
    c.state=v[2];c.signal=v[5];c.grow=(v[0]&3)===0?0:.028+.072*unit01(v[1]);
    c.permit=(v[0]&7)>=2;c.threshold=1.48+.34*unit01(v[4]);
    c.speed=.04+.88*unit01(v[3]);c.angle+= (unit01(v[6])-.5)*1.8;
    c.shape=.035+.24*unit01(v[9]);c.lobes=2+v[10]%5;c.polarity=.05+.45*unit01(v[11]);c.adhesion=unit01(v[12]);c.texture=v[13];
    c.rest=(v[0]&31)===0||(c.rest&&(v[0]&7)<4);
    if((v[7]&15)===2){const prior=lawHex(c.tape);c.tape=q.next.slice();rewrites++;emit(tick,'cell rewrite',{cell:c.id,prior,next:lawHex(c.tape)});}
    c.output={v,next:q.next.slice(),glyphs:glyphsOf(q),math:!!q.channel};
    // Deliberate terminal decision is rare; physical starvation also independent of the programme.
    if((v[0]&127)===1&&c.gen>0&&tick-c.born>10){c.death=tick;deathCount++;emit(tick,'death',{cell:c.id,cause:'native cessation',bytes:v.slice(0,8)});}
   }
  }
  live=living();
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
   const a=live[i],b=live[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.0001,R=radius(a)+radius(b);
   if(d<R*1.30){
    const overlap=R*.94-d,stick=Math.min(a.adhesion,b.adhesion);
    const f=overlap>0 ? .17*overlap : -.020*stick*(d-R*.94);
    a.vx-=dx/d*f;a.vy-=dy/d*f;b.vx+=dx/d*f;b.vy+=dy/d*f;
    if(d<R*1.03){
     contacts++;
     // Reversible exchange of metabolic energy when both local laws consent.
     const av=a.output?.v,bv=b.output?.v;
     if(av&&bv&&(av[6]&3)===0&&(bv[6]&3)===0){
      const delta=(a.energy-b.energy)*.075;a.energy-=delta;b.energy+=delta;
      if(Math.abs(delta)>.001){exchanges++;if(tick%5===0)emit(tick,'exchange',{a:a.id,b:b.id,amount:delta,foreign:a.lineage!==b.lineage});}
     }
     // Mutual cross-lineage gene exchange; both programmes consent, exact source retained.
     if(a.lineage!==b.lineage&&av&&bv&&tick%7===0&&(av[5]&7)===0&&(bv[5]&7)===0&&!a.split&&!b.split){
      const k=av[3]%a.tape.length,l=bv[3]%b.tape.length,aa=a.tape[k],bb=b.tape[l];a.tape[k]=bb;b.tape[l]=aa;exchanges++;rewrites+=2;
      emit(tick,'gene exchange',{a:a.id,b:b.id,k,l,aa,bb});
     }
    }
   }
  }
  live=living();
  for(const c of live){
   const r=radius(c),metabolism=c.rest?.024:.037+.012*c.speed;
   let uptake=Math.min(remaining,nutrient*(c.rest?.025:.070)*(1-.45*c.stress));
   remaining=Math.max(0,remaining-uptake);
   c.energy=cl(c.energy+uptake-metabolism-(c.split?.009:0),0,1);
   if(c.energy<=.012){c.death=tick;c.split=null;deathCount++;emit(tick,'death',{cell:c.id,cause:'exhausted reserve'});continue;}
   if(c.death!==null)continue;
   if(!c.rest&&!c.split&&c.grow>0&&c.energy>.24){
    const grow=Math.min(c.grow*nutrient*(1-.6*c.stress),Math.max(0,1.99-c.mass));
    c.mass+=grow;c.energy=cl(c.energy-grow*.12,0,1);
   }
   const mot= c.rest||c.split?0:c.speed*(.04+.046*c.energy);
   c.vx=(c.vx+Math.cos(c.angle)*mot)*.68;c.vy=(c.vy+Math.sin(c.angle)*mot)*.68;
   c.x+=c.vx;c.y+=c.vy;
   const d=Math.hypot(c.x,c.y);if(d>L.rad-r){c.x*= (L.rad-r)/d;c.y*= (L.rad-r)/d;c.angle+=Math.PI*.8;}
   if(c.split){
    c.phase=cl((tick-c.split.start)/c.split.duration,0,1);
    if(c.phase>=1){
     const split=c.split;
     if(living().length>=L.cap){c.split=null;c.phase=0;blocked++;continue;}
     const base=c.tape.slice(),childLaws=[base.slice(),base.slice()],edits=[[],[]];
     // Native successor bytes supply mutations only when explicitly enabled at the division encounter.
     if(split.v[7]&1){const k=split.v[8]%base.length,b=split.next[k%split.next.length];edits[1].push({index:k,from:base[k],to:b});childLaws[1][k]=b;}
     const childMass=c.mass/2,a=radius(c)*.77,dx=Math.cos(c.angle)*a,dy=Math.sin(c.angle)*a;
     const children=childLaws.map((t,i)=>{const sign=i?1:-1;let x=c.x+sign*dx,y=c.y+sign*dy,dist=Math.hypot(x,y),limit=L.rad-Math.sqrt(childMass)*.82;if(dist>limit){x*=limit/dist;y*=limit/dist;}const n=make(t,c.lineage,x,y,childMass,c.energy,crossWord(c.state,split.v[10+i]),c.id,tick,c.gen+1,edits[i]);n.angle=c.angle+sign*(.18+split.v[3]/255*1.2);n.shape=c.shape;n.lobes=c.lobes;n.polarity=c.polarity;n.texture=c.texture;n.adhesion=c.adhesion;n.vx=sign*dx*.15;n.vy=sign*dy*.15;return n;});
     cells.delete(c.id);divisions++;generation=Math.max(generation,c.gen+1);if(firstDivision===null)firstDivision=tick;
     emit(tick,'division',{parent:c.id,children:children.map(n=>n.id),mass:c.mass,childMasses:children.map(n=>n.mass),parentLaw:lawHex(base),daughterLaws:childLaws.map(lawHex),edits,generation:c.gen+1,output:split.v.slice(0,16),glyphs:split.glyphs,math:split.math});
    }
   }else if(c.permit&&!c.rest&&c.mass>=c.threshold&&c.energy>.43&&nutrient>.12&&tick-c.born>5&&c.output){
    if(living().length+living().filter(x=>x.split).length<L.cap){
     c.split={start:tick,duration:5+(c.output.v[11]%4),...c.output};c.phase=.02;emit(tick,'mitosis begins',{cell:c.id,output:c.output.v.slice(0,16),glyphs:c.output.glyphs,threshold:c.threshold,mass:c.mass});
    }else blocked++;
   }
  }
  // No living objects are removed without a recorded division or death. Remains dissolve over time.
  for(const c of cells.values())if(c.death!==null&&tick-c.death>22)cells.delete(c.id);
  const count=living().length;if(count===0&&extinction===null){extinction=tick;emit(tick,'extinction',{});}
  snapshot(tick,trace,nutrient);
  if(!cells.size&&extinction!==null&&tick-extinction>23)break;
 }
 return {seed,langlands,abi:L,glyphs:language.names.slice(),frames,events,summary:{peak,divisions,deaths:deathCount,generation,contacts,exchanges,rewrites,mathUses,blocked,firstDivision,extinction,finalLive:living().length,encounters:agents.map(a=>a.visits),ticks:frames.length-1}};
}
return runLife;})();
if(typeof self!=='undefined'&&typeof importScripts==='function')self.onmessage=e=>{try{self.postMessage({ok:true,run:runLife(e.data.seed,e.data)});}catch(err){self.postMessage({ok:false,error:String(err)});}};
