/* White Room · The Living Goldsmith: open-ended solid material, bounded agency. */
importScripts('create.js');
(() => {
  'use strict';
  const MAX=48, METAL=144, STONES=36, lim=4.25, TAU=Math.PI*2;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mod=(v,n)=>((v%n)+n)%n;
  const signed=x=>(x-127.5)/127.5, mix=(a,b)=>a.map((x,i)=>(x+b[i])/2), add=(a,b)=>a.map((x,i)=>x+b[i]);
  const bound=v=>v.map(x=>clamp(x,-lim,lim)), clone=x=>JSON.parse(JSON.stringify(x));
  const glyphAction={
    MARK:'join', CROSS:'join', WEAVE:'join', BRAID:'join', SUTURE:'join', SEAM:'join', FORK:'join', ACT:'join', LIFT:'join',
    FOLD:'bend', TILT:'bend', RECODE:'bend', SKIN:'bend', SCAR:'bend', CROWN:'bend',
    GATHER:'set', PORT:'set', COVER:'set', LATCH:'set',
    DROP:'release', EXPEL:'release', PRUNE:'release', SEPARATE:'release', 'PORT / REFUSE':'release',
    REST:'rest', HORIZON:'end', THRESHOLD:'end', REGRET:'end'
  };
  function run(seed){
    let population=seed.match(/../g).map((hex,i)=>{let a=artist(parseInt(hex,16),i);a.tape=bootstrap(a);a.active=true;a.inbox=0;return a});
    let edges=[],gems=[],events=[],rounds=[],nextId=1,after=0,batchAlloy=0;
    const used=()=>edges.reduce((v,e)=>v+e.units,0)+gems.reduce((v,g)=>v+g.units,0);
    const scene=()=>({edges:clone(edges),gems:clone(gems),metal:METAL-used(),stones:STONES-gems.length,active:population.filter(a=>a.active).length});
    const focus=()=>edges.flatMap(e=>[e.points[0],e.points.at(-1)]);
    const byIndex=(list,n)=>list.length?list[mod(n,list.length)]:null;
    const pickPos=(v,k=0)=>bound([signed(v[(k+1)%v.length])*3,signed(v[(k+2)%v.length])*3,signed(v[(k+3)%v.length])*3]);
    const sample=(v,i)=>v[mod(i,v.length)];
    function maths(v,anchor){
      let u=[signed(sample(v,4))*1.6,signed(sample(v,5))*1.6],b=[signed(sample(v,6))*1.4,signed(sample(v,7))*1.4];
      if(Math.hypot(...u)<.22)u[0]+=.5;
      if(Math.hypot(...b)<.22)b[0]+=.5;
      let c=[u[0]*b[0]-u[1]*b[1],u[0]*b[1]+u[1]*b[0]],q=c[0]**2+c[1]**2;
      let p=1+sample(v,8)%8,h=1+sample(v,9)%8;
      switch(sample(v,10)%4){
        case 0:return {name:'direct',point:pickPos(v,4)};
        case 1:return {name:'tensor product (complex weights)',A:u,B:b,C:c,point:bound(add(anchor,[c[0],c[1],signed(sample(v,11))]))};
        case 2:{let root=[c[0]/q,-c[1]/q],scale=Math.min(1,2/Math.hypot(...root));return {name:'Euler-factor zero',C:c,root,point:bound(add(anchor,[root[0]*scale,root[1]*scale,signed(sample(v,12))]))}}
        default:{let sum=p+h,difference=Math.abs(p-h),a=sample(v,13)*TAU/256;return {name:'real Weil weight sum/difference (artistic mapping)',p,h,sum,difference,point:bound(add(anchor,[sum/8*Math.cos(a),difference/6*Math.sin(a),signed(sample(v,14))*1.5]))}}
      }
    }
    const sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    function pointAt(e,t){if(e.loop){let {center,U,V,N,warp}=e.loop,q=TAU*t;return add(center,add(mul(U,Math.cos(q)),add(mul(V,Math.sin(q)),mul(N,warp*Math.sin(2*q)))))}let p=e.points,u=1-t;return p[0].map((x,i)=>u*u*u*x+3*u*u*t*p[1][i]+3*u*t*t*p[2][i]+t*t*t*p[3][i])}
    function local(anchor,target,length){let d=sub(target,anchor);if(norm(d)<.001)d=[1,0,0];return bound(add(anchor,mul(unit(d),length)))}
    function change(a,op,v){
      const id=a.index,nodes=focus(),anchor=byIndex(nodes,v[3])||[0,0,0];
      let m=maths(v,anchor),note={op,math:m.name,mathData:m};
      if(op==='join'){
        if(used()>=METAL)return {...note,result:'no free metal'};
        let n=Math.min(METAL-used(),1+v[2]%9),reach=.40+v[11]/255*1.14;
        let start=anchor.slice(),end=local(start,m.point,reach);
        // Agents can return to an existing point, or grow from a new free endpoint.
        let close=v[17]%4===0,connect=byIndex(nodes,v[18]);
        if(close&&connect&&norm(sub(connect,start))>.12&&norm(sub(connect,start))<2.2)end=connect.slice();
        let dir=unit(sub(end,start)),normal=unit(cross(dir,[.36,.81,.46]));if(norm(normal)<.01)normal=[0,0,1];
        let up=unit(cross(dir,normal)),bend=(v[12]/255-.5)*1.5,twirl=(v[13]/255-.5)*1.3;
        let c1=add(add(start,mul(dir,reach*.33)),mul(normal,bend));
        let c2=add(add(end,mul(dir,-reach*.33)),mul(up,twirl));
        // Closed curls are material operations, not ring/necklace templates.
        let loop=null;if(v[15]%5===0){let r=.35+v[14]/255*.72,U=mul(normal,r),V=mul(up,r*(.65+v[16]/255*.65));end=start.slice();loop={center:sub(start,U),U,V,N:dir,warp:(v[12]/255-.5)*.18};c1=add(loop.center,V);c2=sub(loop.center,U)}
        let width=.065+n*.032+v[16]/255*.075;
        let e={id:nextId++,owner:id,units:n,points:[start,bound(c1),bound(c2),end],width,thickness:.035+n*.006,taper:.30+v[19]/255*.67,twist:(v[8]/255-.5)*2.3,roll:v[9]/255*TAU,alloy:batchAlloy,loop};
        edges.push(e);return {...note,result:'metal formed',element:e.id,units:n,width,closed:norm(sub(start,end))<.001};
      }
      if(op==='bend'){
        let e=byIndex(edges,v[2]);if(!e)return {...note,result:'no metal'};
        // Cold-form a control point, preserving occupied endpoints and joins.
        let j=1+v[3]%2,old=e.points[j].slice();
        let pivot=pointAt(e,.5),target=local(pivot,m.point,.18+v[12]/255*.86);
        if(e.loop){e.loop.V=mul(e.loop.V,.78+v[12]/255*.48);e.loop.warp=clamp(e.loop.warp+(v[13]/255-.5)*.3,-.4,.4);e.points[1]=pointAt(e,.25);e.points[2]=pointAt(e,.5)}else e.points[j]=target;e.twist+=(v[13]/255-.5)*1.1;
        for(let g of gems)if(g.edge===e.id)g.point=pointAt(e,g.t);
        return {...note,result:'metal shaped',element:e.id,vertex:j,old,point:target};
      }
      if(op==='set'){
        if(gems.length>=STONES)return {...note,result:'no free stones'};
        if(used()>=METAL)return {...note,result:'no metal for setting'};
        let e=byIndex(edges,v[2]);if(!e)return {...note,result:'no metal to carry stone'};
        let t=(1+v[3]%5)/6;if(gems.some(g=>g.edge===e.id&&Math.abs(g.t-t)<.16))return {...note,result:'mount occupied'};
        let size=Math.min(.35,Math.max(.14,e.width*.88))*(.85+v[5]/255*.35);
        let g={id:nextId++,owner:id,edge:e.id,t,point:pointAt(e,t),size,cut:5+v[6]%6,hue:v[7]%5,units:1,orientation:v[9]/255*TAU};
        gems.push(g);return {...note,result:'stone mounted in metal bezel',element:g.id,carrier:e.id,units:1};
      }
      if(op==='release'){
        if(v[2]&1&&gems.length){let i=v[3]%gems.length,g=gems.splice(i,1)[0];return {...note,result:'stone and bezel returned',element:g.id}}
        if(edges.length){let i=v[3]%edges.length,e=edges.splice(i,1)[0];gems=gems.filter(g=>g.edge!==e.id);return {...note,result:'metal returned',element:e.id,units:e.units}}
        return {...note,result:'nothing to release'};
      }
      if(op==='end'){a.active=false;return {...note,result:'withdrew'};}
      if(op==='rest')return {...note,result:'rested'};
      return {...note,result:'message / observation'};
    }
    function input(a,peer,r,tag){
      return [a.memory,peer?.inbox??0,(used()+gems.length*3)&255,a.goal,r&255,a.index,tag&255,a.inbox];
    }
    const pathOf=x=>x.steps.flatMap(s=>s.path.map(p=>language.names[p.g]));
    // A real, symmetric first encounter: both read the other's original state before either commits.
    for(let j=0;j<12;j+=2){
      let a=population[j],b=population[j+1];
      const aa=execute(a.tape,[a.memory,b.memory,0,a.goal,0,a.index,b.goal,b.tape[0]]),bb=execute(b.tape,[b.memory,a.memory,0,b.goal,0,b.index,a.goal,a.tape[0]]);
      const messages=[aa.r[0]^aa.stream.at(-1),bb.r[0]^bb.stream.at(-1)];
      for(let [i,p,o,other] of [[0,a,aa,b],[1,b,bb,a]]){
        let before=p.tape.slice(),memory=p.memory;
        p.tape=o.next.slice();p.inbox=messages[1-i];p.memory=o.r[1]^p.inbox;p.goal=o.r[2];
        events.push({round:0,lot:p.index+1,peer:other.index+1,action:'compulsory encounter',sent:messages[i],received:p.inbox,memoryBefore:memory,memoryAfter:p.memory,tapeBefore:before,tapeAfter:p.tape,trace:pathOf(o),material:scene()});
      }
    }
    // Participation is a computational choice after encounter, not an obligation to make.
    for(let a of population){
      let before=a.tape.slice(),o=execute(a.tape,input(a,null,0,71));a.tape=o.next.slice();
      a.active=!!(o.r[0]&1);a.memory=o.r[1]^a.inbox;a.goal=o.r[2];
      events.push({round:0,lot:a.index+1,action:a.active?'remained':'declined further participation',trace:pathOf(o),tapeBefore:before,tapeAfter:a.tape.slice(),material:scene()});
    }
    batchAlloy=population.reduce((n,a)=>n+a.goal+a.memory,0)%4;
    rounds.push({round:0,state:scene()});
    for(let r=1;r<=MAX&&population.some(a=>a.active);r++){
      after=r;
      const starters=population.filter(a=>a.active);
      for(let a of starters){
        if(!a.active)continue;
        const choices=population.filter(b=>b!==a),start=input(a,null,r,0),scan=execute(a.tape,start);
        let peer=choices[scan.r[0]%choices.length],obs=input(a,peer,r,scan.r[1]);
        // Candidate successors are generated by the current tape; the current tape also scores them.
        let maker=execute(a.tape,obs),candidates=[];
        for(let j=0;j<2+maker.r[1]%4;j++){
          let t=maker.next.slice(),k=(maker.r[3]+j*13)%t.length;
          if(j&&maker.r[4]&1)t[k]^=peer.tape[(k+j)%peer.tape.length];
          let trialInput=obs.slice();trialInput[6]^=maker.stream[j%maker.stream.length];trialInput[7]^=j;
          let result=execute(t,trialInput),v=result.r.concat(result.stream,result.next);
          let g=mod(result.r[0]+result.stream.at(-1),47),label=language.names[g],decoded=readGlyph(g,result.r[1]&15);
          let op=glyphAction[label]||'observe';
          let assess=execute(a.tape,[decoded.value,result.r[2],result.r[3],a.goal,peer.inbox,r,j,a.memory]);
          let score=assess.r[maker.r[3]%8]^assess.stream.at(-1);
          candidates.push({j,result,v,g,label,decoded,op,score,t});
        }
        let c=candidates.reduce((best,x)=>x.score<best.score?x:best);
        let tapeBefore=a.tape.slice(),memoryBefore=a.memory;
        a.tape=c.result.next.slice();a.memory=c.result.r[1]^a.inbox;a.goal=c.result.r[2];
        let message=c.decoded.value^c.result.r[6];peer.inbox=message;
        let material=change(a,c.op,c.v);
        // A non-participant cannot be forced back by another agent. Rest is an observable no-op.
        if(c.op!=='end'&&c.result.r[7]%13===0){a.active=false;material.withdrawal=true}
        events.push({round:r,lot:a.index+1,peer:peer.index+1,action:c.op,glyph:c.label,operand:c.decoded.args,glyphResult:c.decoded.result,sent:message,memoryBefore,memoryAfter:a.memory,tapeBefore,tapeAfter:a.tape.slice(),candidates:candidates.map(x=>({glyph:x.label,action:x.op,score:x.score,index:x.j})),chosen:c.j,trace:pathOf(c.result),change:material,material:scene()});
      }
      rounds.push({round:r,state:scene()});
    }
    return {seed,alloy:batchAlloy,limits:{rounds:MAX,metal:METAL,stones:STONES},stop:population.some(a=>a.active)?'external round ceiling':'all withdrew or declined',events,rounds,final:scene(),tapes:population.map(a=>a.tape),glyphs:language.names,next:population.map(a=>a.memory.toString(16).padStart(2,'0')).join(''),roundCount:after};
  }
  self.jewelleryForgeRun=run;
  self.onmessage=e=>{
    try{let seed=e.data.seed;if(!/^[0-9a-f]{24}$/.test(seed))throw Error('seed must be 24 hex characters');self.postMessage({ok:true,...run(seed)});}
    catch(error){self.postMessage({ok:false,error:String(error)})}
  };
})();
