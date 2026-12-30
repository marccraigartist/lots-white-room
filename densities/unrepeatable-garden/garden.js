/* THE UNREPEATABLE GARDEN · 12 LOTS47 · developmental plant substrate */
'use strict';
if(typeof importScripts==='function')importScripts('lots47-vm.js');
const growGarden=(()=>{
 const T=Math.PI*2,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),b8=x=>Math.round(cl(x,0,255)),by=x=>x&255,add=(a,b,k=1)=>a.map((x,i)=>x+b[i]*k),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((z,x,i)=>z+x*b[i],0),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],norm=a=>Math.hypot(...a),uni=a=>{let n=norm(a);return n>1e-8?mul(a,1/n):[0,1,0]},perp=(d,u)=>{let w=add(u,d,-dot(d,u));if(norm(w)<1e-6)w=cross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0]);return uni(w)},dist=(p,q)=>norm(add(p,q,-1));
 const hex=t=>t.map(x=>x.toString(16).padStart(2,'0')).join(''),glyphs=q=>[...new Set(q.steps.flatMap(s=>s.path.map(p=>p.g)))].map(g=>language.names[g]);
 const cap={rounds:56,axes:180,sheets:200,tips:28,extent:32};
 function gln(r,peer){
  const w=1+r[0]%9,weights=(r[6]&1)?[w,-w]:[0],p=a=>[Math.cos(a),Math.sin(a)],m=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
  const A=weights.map(n=>p(n*.24)),B=[p(r[1]/256*T),p(peer/256*T)],ten=A.flatMap(a=>B.map(b=>m(a,b))),euler=ten.reduce((z,[x,y])=>m(z,[1-.53*x,-.53*y]),[1,0]),mag=Math.min(3.8,norm(euler));
  return {weights,rank:ten.length,magnitude:mag,bytes:[weights.length===1?0:128+w,b8(127.5*(1+ten.reduce((a,b)=>a+b[0],0)/ten.length)),b8(255*mag/3.8)]};
 }
 return function(seed,opt={}){
  if(!/^[0-9a-f]{32}$/i.test(seed))throw Error('Expected a 128-bit seed');
  const limit={...cap,...opt.limits},langlands=!!opt.langlands,bytes=seed.match(/../g).map(s=>parseInt(s,16)),agents=bytes.slice(0,12).map((n,i)=>{let a=artist(n,i);return {...a,tape:bootstrap(a),mail:a.memory,visits:0,sleep:0,retired:false}});
  const env={light:uni([(bytes[12]-128)/255*.50,1,(bytes[13]-128)/255*.50]),fertility:.78+.38*bytes[14]/255,draft:(bytes[15]-128)/128};
  const nodes=[{id:0,parent:-1,p:[0,0,0],d:[0,1,0],u:[1,0,0],born:0,axis:0,depth:0,root:false,bend:[0,0,0],radius:.15}],sheets=[],tips=[],trace=[],events=[],history=[],field=[],statistics={mathUses:0,rewrites:0,divisions:0,branches:0,laminae:0,radial:0,roots:0,refused:0,crowded:0,retired:0},mathUse=t=>{statistics.mathUses++;return t};
  let nextTip=0,stock=84,traits=null,first=null;
  const emit=(r,type,data)=>events.push({round:r,type,...data});
  function exe(tape,obs,peer){
   const q=execute(tape,obs);if(!langlands||!(q.r[7]&1))return q;
   const ch=mathUse(gln(q.r,peer)),inp=obs.slice();[2,3,6].forEach((k,i)=>inp[k]^=ch.bytes[i]);return {...execute(tape,inp),gln:ch};
  }
  function fit(p){return p.every(x=>Number.isFinite(x)&&Math.abs(x)<limit.extent);}
  function tissue(tape,obs,signal){const q=exe(tape,obs,signal);return {q,v:q.r.concat(q.stream,q.next),trace:glyphs(q)};}
  function bud(node,tape,owner,dir,order,root,at,kind='axis',phase=0){
   if(tips.filter(t=>!t.stop).length>=limit.tips)return null;
   const t={id:nextTip++,node:node.id,tape:tape.slice(),owner,dir:uni(dir),u:perp(uni(dir),node.u),order,root,at,kind,phase,step:0,wait:0,stop:false,age:0,energy:.9,signal:owner*17,az:phase,buds:0,ring:0};
   tips.push(t);return t;
  }
  function local(n,t){let pressure=0,shadow=0,signal=0,near=0;
   for(const a of nodes){if(a.id===n.id||a.id===n.parent)continue;let d=dist(a.p,n.p);if(d<1.2){pressure+=Math.max(0,1-d/1.2);signal^=by(a.id*17+a.axis);near++;}}
   for(const s of sheets){let q=add(s.base,s.d,s.length*.56),delta=add(q,n.p,-1),d=norm(delta);if(d<2.8&&delta[1]>.15)shadow+=s.width*.20/(d+.32);}
   let light=cl(1-shadow,.22,1),carbon=cl(stock/24,.15,1),available=cl((t.root?.88:light)*carbon*env.fertility,0,1);
   return {pressure:cl(pressure,0,1),signal,near,light,available};
  }
  function location(n,d,u,phase,v,root){
   // Local inhibitory field: select low-crowding azimuth from twelve candidate primordium positions.
   const w=uni(cross(d,u)),proposed=phase+(v[6]/255-.5)*1.2,choices=[];
   for(let i=0;i<12;i++){
    const az=proposed+i*T/12,rad=add(mul(u,Math.cos(az)),w,Math.sin(az)),p=add(n.p,rad,.9);let inhib=0;
    for(const f of field){let distance=dist(p,f.p);if(distance<2.25)inhib+=Math.exp(-distance*distance/.77)*f.weight;}
    choices.push({az,rad,score:inhib+.09*i/12});
   }
   return choices.reduce((a,b)=>b.score<a.score?b:a);
  }
  function makeSheet(n,t,v,r,loc,radial=false,index=0,math=null){
   if(sheets.length>=limit.sheets)return null;
   const prof=traits,root=t.root,d=t.dir,rad=loc.rad;
   // The lamina is a generically expanding, asymmetric strip; emitted growth ratios are not presets.
   const angle=radial?(.48+1.08*v[3]/255):(.61+.88*v[4]/255);
   let dir=uni(add(mul(d,Math.cos(angle)),rad,Math.sin(angle)));
   if(!radial&&!root)dir=uni(add(dir,[0,-.18+prof.lift*.32,0]));
   const side=perp(dir,uni(cross(d,rad))),normal=uni(cross(dir,side));
   const scale=(radial?1.2:1)*(t.order===0?1:Math.max(.54,1-t.order*.16));
   const length=scale*(radial?(2.05+2.0*prof.blossomSize+.85*v[9]/255):(.86+2.15*prof.leafLength+.75*v[9]/255));
   const ratio=radial?(.12+.44*prof.broadness+.24*v[10]/255):(.035+.40*prof.broadness+.20*v[10]/255);
   const width=length*ratio,owner=t.owner;
   const shape={id:sheets.length,parent:n.id,tip:t.id,base:n.p.slice(),d:dir,u:side,v:normal,length,width,born:r,duration:4+v[11]%5,root,radial,phase:loc.az,
    curvature:(v[12]/255-.48)*.95+(radial?.22:prof.curl*.40),cup:radial?.28+.65*v[13]/255:(v[13]/255-.5)*.48,twist:(v[14]/255-.5)*1.4+prof.twist*.45,
    lobes:1+v[15]%7,ruffle:.035+.22*prof.ruffle*v[16]/255,asym:(v[17]/255-.5)*.40,point:.50+v[18]/255*.75,
    veins:4+v[19]%8,hue:radial?((prof.pigment/255*247+((prof.pigment/255*247)>58?113:0))+(v[20]-128)*.18+360)%360:prof.green+(v[20]-128)*.11,shade:v[21],owner,law:hex(t.tape),channel:math};
   if(!fit(add(shape.base,shape.d,shape.length)))return null;
   sheets.push(shape);field.push({p:add(n.p,rad,.9),weight:radial?.5:1});statistics.laminae++;if(radial)statistics.radial++;
   emit(r,radial?'radial primordium':'lamina primordium',{sheet:shape.id,node:n.id,tip:t.id,owner:owner+1,ratio,score:loc.score,bytes:v.slice(0,22),math});return shape;
  }
  function newNode(n,t,v,r,l,loc){
   if(nodes.length>=limit.axes)return null;
   const root=t.root,d=t.dir,rad=loc.rad,lightDir=root?[0,-1,0]:env.light,habit=traits.habit;
   let steer=(v[3]/255-.5)*(.30+habit*.62)+traits.curl*.18;
   const bend=add(mul(rad,steer),lightDir,root?.18:.13+.19*(1-habit));
   let nd=uni(add(d,bend));
   if(!root&&t.order===0)nd=uni(add(nd,[0, .22*(1-habit),0]));
   const len=(.48+.66*traits.stature+.35*v[4]/255)*(.94+.14*l.available)*(root?.39:1)*(t.order===0?1:.78);
   const p=add(n.p,uni(add(d,nd)),len),u=perp(nd,t.u);
   if(!fit(p)||nodes.some(x=>x.id!==n.id&&x.id!==n.parent&&dist(x.p,p)<.26)){statistics.crowded++;return null;}
   const item={id:nodes.length,parent:n.id,p,d:nd,u,born:r,axis:t.id,depth:n.depth+1,order:t.order,root,bend:mul(add(d,nd,-1),len*.16),radius:(root?.038:.055)+.055*traits.stature};
   nodes.push(item);statistics.divisions++;t.node=item.id;t.dir=nd;t.u=u;t.step++;t.az=loc.az+.56+traits.spiral*2.15;t.energy=cl(t.energy-.10,0,1);
   emit(r,'extension',{node:item.id,parent:n.id,tip:t.id,owner:t.owner+1,bytes:v.slice(0,12),light:l.light});return item;
  }
  function encounter(r){
   const old=agents.map(a=>({...a,tape:a.tape.slice()})),active=tips.filter(t=>!t.stop),batch=[];
   for(const a of agents){
    if(a.retired){batch.push({lot:a.index+1,action:'retired'});continue;}if(r>1&&a.sleep){a.sleep--;batch.push({lot:a.index+1,action:'rest'});continue;}
    const peer=(a.index+1+a.memory%11)%12,b=old[peer],t=active.length?active[(a.memory+a.index)%active.length]:null,n=t?nodes[t.node]:nodes[0],ob=[a.memory,b.mail,by(active.length),by(nodes.length),by(r),a.index,by(n.depth),b8(stock*2)];
    const s=synth(a,b,b.mail,by(nodes.length^sheets.length),by(r)),q=exe(s.program,ob,b.mail),v=q.r.concat(q.stream,q.next);
    a.visits++;a.tape=q.next.slice();a.mail=q.stream.at(-1);a.memory=crossWord(a.memory,q.r[2]);
    let action='exchange';
    if(r>1&&t&&((v[0]&15)===6||(v[0]&15)===7)){const old=hex(t.tape);t.tape=q.next.slice();statistics.rewrites++;action='rewrite meristem';emit(r,'revision',{tip:t.id,prior:old,next:hex(t.tape),lot:a.index+1});}
    if(r>1&&t&&(v[0]&31)===1){t.wait=1+v[5]%3;action='delay meristem';}
    if((v[7]&31)===0)a.retired=true;else if((v[7]&7)===1)a.sleep=1;
    batch.push({lot:a.index+1,peer:peer+1,action,glyphs:glyphs(q),chosen:s.chosen,retired:a.retired,math:q.gln??null,bytes:v.slice(0,16)});
   }
   return batch;
  }
  for(let r=1;r<=limit.rounds;r++){
   const batch=r===1||r%5===0?encounter(r):[];let newSheets=sheets.length,newNodes=nodes.length;
   if(r===1){
    const base=Array.from({length:32},(_,j)=>agents[j%12].tape[j%agents[j%12].tape.length]),o=tissue(base,bytes.slice(4,12),bytes[15]),v=o.v;
    // Shared inherited coefficients emerge from the native founder tape, not a species selector.
    traits={stature:v[0]/255,habit:v[1]/255,broadness:v[2]/255,leafLength:v[3]/255,spiral:v[4]/255,curl:(v[5]-128)/128,lift:v[6]/255,branchiness:v[7]/255,blossom:v[8]/255,blossomSize:v[9]/255,ruffle:v[10]/255,twist:(v[11]-128)/128,pigment:v[12],green:79+v[13]/255*62,rootiness:v[14]/255};
    first=hex(base);emit(1,'seed law',{law:first,traits,glyphs:o.trace,math:o.q.gln??null});
    // A single active seed region; possible daughter root tissue is selected by its own founder law.
    const t=bud(nodes[0],base,v[5]%12,[0,1,0],0,false,1,'axis',v[6]/255*T);
    if((v[0]&63)===0){t.stop=true;statistics.refused++;emit(1,'seed dormancy',{});}
    if(!t.stop&&v[14]>60){const root=bud(nodes[0],base,v[7]%12,uni([.1,-1,.08]),0,true,2,'axis',v[8]/255*T);if(root)statistics.roots++;}
   }
   stock=Math.min(100,stock+.58+sheets.reduce((sum,s)=>sum+(!s.radial&&!s.root?Math.min(.042,s.width*s.length*.025):0),0));
   for(const t of tips.slice()){
    if(t.stop||t.at>r)continue;let n=nodes[t.node],l=local(n,t);t.age++;t.energy=cl(t.energy+.13*l.available,0,1);
    if(t.wait){t.wait--;continue;}
    const o=tissue(t.tape,[t.signal,b8(l.light*255),b8(l.available*255),b8(l.pressure*255),by(t.step),by(t.order*23+t.buds),l.signal,by(r)],l.signal),v=o.v;
    t.signal=v[2];t.owner=(t.owner+v[5]%3)%12;
    if((v[7]&15)===3){const prior=hex(t.tape);t.tape=o.q.next.slice();statistics.rewrites++;emit(r,'local law',{tip:t.id,prior,next:hex(t.tape)});}
    const mode=v[0]&31;
    if(t.kind==='radial'){
     // New primordia occupy available radial sites; local programmes decide number, shape and cessation.
     if(mode===0||t.ring>=3){t.stop=true;emit(r,'meristem at rest',{tip:t.id,reason:'radial termination'});continue;}
     const count=2+v[1]%5;
     for(let k=0;k<count;k++){
      const q=tissue(t.tape,[v[2],v[4],by(k*41),by(t.ring*39),by(t.buds),by(n.depth),l.signal,by(r)],v[6]),w=q.v;
      if((w[0]&15)===0)continue;
      const angle=t.az+k*T/count+(w[6]/255-.5)*.25+t.ring*.26,rad=add(mul(t.u,Math.cos(angle)),uni(cross(t.dir,t.u)),Math.sin(angle));
      const loc={az:angle,rad,score:0};const vv=w.slice();
      // An inner wave of the same developmental tissue has less room for expansion.
      vv[9]=Math.max(0,vv[9]-t.ring*42);const s=makeSheet(n,t,vv,r,loc,true,k,q.q.gln??null);if(s){s.length*=1-t.ring*.18;s.width*=1-t.ring*.15;stock-=.17;t.buds++;}
     }
     t.ring++;t.az+=v[7]/255*.70;if(t.ring===3||(v[5]&7)===0){t.stop=true;emit(r,'meristem at rest',{tip:t.id,reason:'radial termination'});}continue;
    }
    // A mature meristem may cease elongating, or organize a radial growth field.
    if(!t.root&&t.step>=5+t.order*2&&r>9&&mode>=15&&v[4]<93+traits.blossom*108&&t.step>=(t.order===0?7:4)){
     t.kind='radial';t.az+=v[2]/255*T;emit(r,'radial transition',{tip:t.id,node:n.id,bytes:v.slice(0,12),glyphs:o.trace});continue;
    }
    if((mode===0&&t.step>5)||(t.root&&t.step>=4+Math.round(traits.rootiness*4))||l.pressure>.95||stock<1){t.stop=true;statistics.refused++;emit(r,'meristem at rest',{tip:t.id,reason:'native or resource cessation'});continue;}
    if(mode===1||mode===2||t.energy<.18){statistics.refused++;continue;}
    const loc=location(n,t.dir,t.u,t.az,v,t.root),p=newNode(n,t,v,r,l,loc);if(!p){if(nodes.length>=limit.axes||t.age>7)t.stop=true;continue;}stock=Math.max(0,stock-(t.root?.27:.46));
    if(t.root){
     if(t.step>2&&t.order<1&&v[2]<42+traits.rootiness*35&&statistics.roots<3){const direction=uni(add(mul(t.dir,.45),loc.rad,.86));const child=bud(p,t.tape,(t.owner+1)%12,direction,t.order+1,true,r+1,'axis',loc.az+1);if(child){statistics.roots++;statistics.branches++;emit(r,'root meristem',{tip:child.id,parent:t.id,node:p.id,law:hex(child.tape)});}}
     continue;
    }
    // Bud placement competes with nearby organs, and other shoot tips compete for replenished resources.
    const prim=location(p,t.dir,t.u,t.az,v,false),eligible=prim.score<2.65&&l.available>.22;
    if(eligible&&(v[1]<185+traits.broadness*60||t.step===1))makeSheet(p,t,v,r,prim,false,0,o.q.gln??null);
    if(eligible&&t.order<3&&t.step>=3&&v[2]<40+traits.branchiness*74&&t.step%2===1&&stock>8){
     const angle=.48+.68*v[3]/255,dir=uni(add(mul(t.dir,Math.cos(angle)),prim.rad,Math.sin(angle)));
     const inherited=(v[6]&7)===0?o.q.next:t.tape,child=bud(p,inherited,(t.owner+v[5])%12,dir,t.order+1,false,r+1+v[8]%4,'axis',prim.az+1.4);
     if(child){statistics.branches++;field.push({p:add(p.p,prim.rad,1.0),weight:.75});emit(r,'lateral meristem',{tip:child.id,parent:t.id,node:p.id,parentLaw:hex(t.tape),law:hex(child.tape),inherited:inherited===t.tape,delay:child.at-r,glyphs:o.trace});}
    }
   }
   const live=tips.filter(t=>!t.stop).length, stats={round:r,active:live,nodes:nodes.length,sheets:sheets.length,newNodes:nodes.length-newNodes,newSheets:sheets.length-newSheets,stock:Math.max(0,stock),math:statistics.mathUses,retired:agents.filter(a=>a.retired).length,batch};
   history.push(stats);
   if(!live||nodes.length>=limit.axes){break;}
  }
  statistics.retired=agents.filter(a=>a.retired).length;
  return {seed,langlands,abi:limit,env,traits,founderLaw:first,nodes,sheets,history,events,glyphs:language.names,summary:{...statistics,rounds:history.length,nodes:nodes.length,sheets:sheets.length,active:tips.filter(t=>!t.stop).length,encounters:agents.map(a=>a.visits),height:Math.max(...nodes.map(n=>n.p[1])),rootCount:tips.filter(t=>t.root).length}};
 };
})();
if(typeof self!=='undefined'&&typeof importScripts==='function')self.onmessage=e=>{try{self.postMessage({ok:true,run:growGarden(e.data.seed,e.data)});}catch(err){self.postMessage({ok:false,error:String(err)});}};
