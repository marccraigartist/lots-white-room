'use strict';
/* Habitable architectural interpretation. Original LOTS47 tissue and observation channels
   remain intact; the host adds an explicit spatial program and circulation grammar. */
const Treehouse=(()=>{
 const T=2*Math.PI,Y=[0,1,0],cl=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=x=>{x=cl(x,0,1);return x*x*(3-2*x)},add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1)),mix=(a,b,k)=>add(a,add(b,a,-1),k),polar=a=>[Math.cos(a),0,Math.sin(a)],cache=new WeakMap();
 const C={bark:[91,60,37],bark2:[129,88,52],deck:[196,150,98],edge:[83,54,33],rail:[98,67,42],wall:[202,170,123],glass:[140,185,181],frame:[61,66,49],roof:[103,131,78],roof2:[129,111,61],white:[235,231,212],linen:[184,191,169],green:[100,126,81],blue:[130,159,164],rug:[170,119,77],stone:[173,169,151],dark:[80,83,76],plant:[74,110,61]};
 const specs=[
  ['Kitchen','kitchen',0],['Dining room','dining',0],['Open-plan lounge','lounge',0],
  ['Bedroom 1 + ensuite','suite',1],['Bedroom 2 + ensuite','suite',1],['Bedroom 3 + ensuite','suite',1],
  ['Guest suite + ensuite','suite',2],['Study / reading room','study',2],['Family bathroom','bath',2],
  ['Roof courtyard','court',3],['Outdoor seating','terrace',3],['Viewing point','lookout',3]];
 function plan(run){
  if(cache.has(run))return cache.get(run);
  const r=run.soloRounds,rec=run.history[r-1].batch,plans=[],used=new Set();
  // Native anchor selection, one real ring for each LOT; rank using native preferences.
  for(const b of rec){let i=b.lot-1;if(i<0||i>11)i=rec.indexOf(b);const v=b.output,a=run.agents[i],p=n=>add(n.p,run.agents[n.space].end);let ns=run.rings.filter(n=>n.owner===i&&n.parent>=0&&n.born<=r&&n.form!=='rhizome');if(!ns.length)ns=run.rings.filter(n=>n.owner===i&&n.born<=r);let maxH=Math.max(...ns.map(n=>p(n)[1])),minH=Math.min(...ns.map(n=>p(n)[1])),target=minH+(maxH-minH)*(.53+.40*v[2]/255);let score=n=>{let q=p(n);return -Math.abs(q[1]-target)*.6+.25*Math.hypot(q[0],q[2])+.31*n.w+.16*Math.cos(n.id*.87+v[5]);};let n=ns.sort((x,y)=>score(y)-score(x))[0];plans.push({owner:i,anchor:n.id,anchorBorn:n.born,decisionRound:r,output:v.slice(),pos:p(n),style:v[4]%4,dir:Math.atan2(p(n)[2],p(n)[0]),radius:1.0+v[6]/255*.48});}
  const seedAngle=plans.reduce((s,p)=>s+p.output[0],0)*.017;
  const root=run.agents.map(a=>a.end),core=[root.reduce((s,p)=>s+p[0],0)/12,0,root.reduce((s,p)=>s+p[2],0)/12],rootGrade=Math.min(...root.map(p=>p[1]))-.52,base=Math.min(rootGrade-2, ...run.rings.filter(n=>n.form==='rhizome').map(n=>n.p[1]+(n.space>=0?run.agents[n.space].end[1]:0)))-.15,trunkR=cl(Math.max(...root.map(p=>Math.hypot(p[0]-core[0],p[2]-core[2])))+.24,1.45,2.04),stairIn=trunkR+.17,stairOut=stairIn+1.12,inner=stairOut-.09,outer=inner+1.13;
  const minY=rootGrade+2.50,ranked=plans.slice().sort((a,b)=>a.pos[1]-b.pos[1]||a.output[1]-b.output[1]),levels=[];
  // Allocate lower native anchors to lower levels, then match angular positions on each
  // level. Three pods cannot overlap because their angular slots are 120 degrees apart.
  for(let l=0;l<4;l++){let list=ranked.slice(l*3,l*3+3),floor=minY+l*3.15;
   let theta=seedAngle+l*.43+list.reduce((s,p)=>s+(p.output[3]-127)/255,0)*.31;
   // Search a small rotation window and all 3! mappings for alignment to the grown branches.
   let best=null;for(let j=0;j<36;j++){let t=theta+j*T/36;for(let a=0;a<3;a++)for(let b=0;b<3;b++){if(b===a)continue;let arr=[list[a],list[b],list[3-a-b]],cost=arr.reduce((s,p,k)=>s+1-Math.cos(p.dir-(t+k*T/3)),0);cost+=.03*(1-Math.cos(t-theta));if(!best||cost<best.cost)best={t,arr,cost};}}
   let rooms=best.arr.map((p,k)=>{let a=best.t+k*T/3,sp=specs[l*3+k],width=sp[1]==='suite'?3.85+p.output[6]/255*.48:3.22+p.output[6]/255*.86,length=sp[1]==='suite'?4.85+p.output[7]/255*.55:3.65+p.output[7]/255*.78,innerR=outer-.09,dir=polar(a),side=polar(a+T/4),c=add([core[0],floor,core[2]],dir,innerR+length/2);return {...p,id:l*3+k,name:sp[0],use:sp[1],level:l,angle:a,width,length,innerR,c,dir,side,born:r+2+l*2+(p.output[0]%2)}});
   levels.push({level:l,y:floor,rooms,landingAngle:seedAngle+l*.34});
  }
  const out={rooms:levels.flatMap(l=>l.rooms).sort((a,b)=>a.owner-b.owner),levels,core,base,trunkR,stairIn,stairOut,inner,outer,r,seedAngle};cache.set(run,out);return out;
 }
 function make(view,run,age,geom){
  geom=geom||view.geometry(run,age);const {geo,inc}=geom,P=plan(run),faces=[],rooms=[],links=[],stairs=[],routes=[],levels=[],maxLevel=view.houseLevel??-1;
  const visibleLevel=l=>maxLevel<0||l<=maxLevel, cut=!!view.houseInterior,only=view.isolate;
  const showRoom=r=>visibleLevel(r.level)&&(only<0||r.owner===only);
  const amount=ease((inc-run.soloRounds-.7)/4);
  const tint=(c,k)=>c.map(v=>Math.round(cl(v*k,0,255)));
  const face=(a,b,c,color,kind,owner,level=-1)=>{if(norm(cross(add(b,a,-1),add(c,a,-1)))>1e-9)faces.push({p:[a,b,c],color,kind,owner,level});};
  const quad=(a,b,c,d,col,kind,owner,l=-1)=>{face(a,b,c,col,kind,owner,l);face(a,c,d,col,kind,owner,l)};
  function beam(a,b,rad,col,kind,owner,l=-1,sides=5){let d=unit(add(b,a,-1));if(norm(d)<1e-7||rad<.001)return;let u=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:Y)),v=cross(d,u);for(let j=0;j<sides;j++){let x=add(mul(u,Math.cos(j*T/sides)),v,Math.sin(j*T/sides)),z=add(mul(u,Math.cos((j+1)*T/sides)),v,Math.sin((j+1)*T/sides));quad(add(a,x,rad),add(a,z,rad),add(b,z,rad),add(b,x,rad),col,kind,owner,l);}}
  const at=(r,x,y,z)=>add(add(add(r.c,r.dir,x),Y,y),r.side,z);
  function box(r,x,y,z,w,h,d,col,kind='furniture'){const pt=(i,j,k)=>at(r,x+i*w/2,y+j*h,z+k*d/2),a=pt(-1,0,-1),b=pt(1,0,-1),c=pt(1,0,1),e=pt(-1,0,1),A=pt(-1,1,-1),B=pt(1,1,-1),D=pt(1,1,1),E=pt(-1,1,1);quad(a,b,B,A,tint(col,.84),kind,r.owner,r.level);quad(b,c,D,B,tint(col,.92),kind,r.owner,r.level);quad(c,e,E,D,col,kind,r.owner,r.level);quad(e,a,A,E,tint(col,.87),kind,r.owner,r.level);quad(A,B,D,E,tint(col,1.08),kind,r.owner,r.level);quad(a,e,c,b,col,kind,r.owner,r.level);}
  function slab(r,poly,y,h,col,kind){let center=poly.reduce((s,p)=>add(s,p,1/poly.length),[0,0]);for(let j=0;j<poly.length;j++){let k=(j+1)%poly.length,a=at(r,poly[j][0],y,poly[j][1]),b=at(r,poly[k][0],y,poly[k][1]),c=add(b,Y,-h),d=add(a,Y,-h);face(at(r,center[0],y,center[1]),a,b,tint(col,.95+.08*Math.sin(j*1.7+r.angle)),kind,r.owner,r.level);quad(a,d,c,b,C.edge,kind,r.owner,r.level);}}
  function rail(a,b,h,owner,l){let A=add(a,Y,h),B=add(b,Y,h);beam(a,A,.033,C.rail,'rail',owner,l);beam(A,B,.034,C.rail,'rail',owner,l);beam(add(a,Y,h*.48),add(b,Y,h*.48),.018,C.rail,'rail',owner,l);}
  function cylinder(p,r,h,col,owner,l,kind='furniture',n=12){let q=add(p,Y,h);for(let j=0;j<n;j++){let a=polar(j*T/n),b=polar((j+1)*T/n),A=add(p,a,r),B=add(p,b,r),U=add(q,a,r),V=add(q,b,r);quad(A,B,V,U,tint(col,.9+.1*Math.sin(j)),kind,owner,l);face(q,U,V,col,kind,owner,l);}}
  function wall(r,a,b,h,window=false,door=false,internal=false){const L=norm(add(b,a,-1));let dc=typeof door==='number'?door:.5,dw=Math.min(.54,1.10/Math.max(.1,L))/2;let ds=dc-dw,de=dc+dw;let pieces=door?[[0,ds],[de,1]]:[[0,1]];for(const [s,t] of pieces){let A=mix(a,b,s),B=mix(a,b,t);if(window){const lo=.72,hi=h-.32;quad(A,B,add(B,Y,lo),add(A,Y,lo),C.wall,'wall',r.owner,r.level);quad(add(A,Y,hi),add(B,Y,hi),add(B,Y,h),add(A,Y,h),C.wall,'wall',r.owner,r.level);let u=mix(A,B,.09),v=mix(A,B,.91);quad(add(A,Y,lo),add(u,Y,lo),add(u,Y,hi),add(A,Y,hi),C.wall,'wall',r.owner,r.level);quad(add(v,Y,lo),add(B,Y,lo),add(B,Y,hi),add(v,Y,hi),C.wall,'wall',r.owner,r.level);quad(add(u,Y,lo),add(v,Y,lo),add(v,Y,hi),add(u,Y,hi),C.glass,'window',r.owner,r.level);beam(add(u,Y,lo),add(u,Y,hi),.03,C.frame,'window frame',r.owner,r.level);beam(add(v,Y,lo),add(v,Y,hi),.03,C.frame,'window frame',r.owner,r.level);beam(add(mix(u,v,.5),Y,lo),add(mix(u,v,.5),Y,hi),.021,C.frame,'window frame',r.owner,r.level);}
   else quad(A,B,add(B,Y,h),add(A,Y,h),internal?C.white:C.wall,internal?'partition':'wall',r.owner,r.level);
   beam(A,add(A,Y,h),.04,C.rail,'frame',r.owner,r.level);
  }if(door&&h>2.05){const A=mix(a,b,ds),B=mix(a,b,de);quad(add(A,Y,2.05),add(B,Y,2.05),add(B,Y,h),add(A,Y,h),C.wall,'wall',r.owner,r.level);}}
  function furniture(r){
   let w=r.width,L=r.length,far=L/2;
   const B=(x,y,z,a,h,b,c,k)=>box(r,x,y,z,a,h,b,c,k),CY=(x,y,z,rad,h,c)=>cylinder(at(r,x,y,z),rad,h,c,r.owner,r.level);
   const chair=(x,z,col=C.linen)=>{B(x,.04,z,.48,.43,.48,C.edge);B(x,.47,z,.50,.13,.50,col);B(x+.20,.55,z,.11,.50,.50,col);};
   const table=(x,z,ww=1.2,dd=1)=>{B(x,.67,z,ww,.10,dd,C.deck);for(let a of [-1,1])for(let b of [-1,1])B(x+a*(ww/2-.10),0,z+b*(dd/2-.10),.10,.67,.10,C.edge)};
   const sofa=(x,z,d=2)=>{B(x,.07,z,.82,.34,d,C.edge);B(x,.41,z,.82,.18,d,C.linen);B(x+.34,.58,z,.19,.49,d,C.linen);for(let k of [-1,1])B(x,.40,z+k*(d/2-.11),.80,.39,.20,C.linen);};
   const toilet=(x,z)=>{CY(x,0,z,.23,.32,C.white);CY(x,.31,z,.25,.10,C.white);B(x+.22,.25,z,.23,.49,.44,C.white)};
   const bath=(x,z,ww)=>{B(x,.04,z,.84,.10,ww,C.blue);B(x-.42,0,z,.07,.46,ww,C.white);B(x+.42,0,z,.07,.46,ww,C.white);B(x,0,z-ww/2,.84,.46,.07,C.white);B(x,0,z+ww/2,.84,.46,.07,C.white);};
   const vanity=(x,z)=>{B(x,0,z,.54,.79,.70,C.wood||C.deck);B(x,.79,z,.60,.11,.78,C.white);B(x,.90,z,.04,.18,.04,C.dark)};
   const plant=(x,z)=>{CY(x,0,z,.22,.32,C.rug);for(let j=0;j<5;j++){let a=j*T/5+r.angle;beam(at(r,x,.3,z),add(at(r,x,.77,z),polar(a),.26),.055,C.plant,'landscape',r.owner,r.level,5);}};
   switch(r.use){
    case 'kitchen': B(far-.64,0,0,.63,.87,w-1.0,C.green);B(far-.64,.87,0,.72,.08,w-1,C.stone);B(far-.64,.95,-.62,.43,.04,.55,C.dark);B(far-.64,.95,.66,.48,.035,.50,C.blue);B(far-.62,0,w/2-.49,.68,1.93,.66,C.white);B(-.12,0,.54,1.28,.87,.66,C.deck);B(-.12,.87,.54,1.4,.08,.76,C.stone);chair(-.12,-.27);break;
    case 'dining': table(.48,0,1.75,1.05);for(let z of [-.86,.86])for(let x of [.03,.93])chair(x,z);chair(-.87,0);plant(far-.47,w/2-.45);break;
    case 'lounge': sofa(far-.92,0,w-1.10);B(.05,.01,0,1.58,.025,w-1.03,C.rug);table(.18,0,.85,.8);chair(-.53,w/2-.43);plant(far-.38,-w/2+.42);break;
    case 'suite':{const split=.54,bz=w/2-.89;B(-.56,.06,bz,2.0,.31,1.54,C.deck);B(-.56,.37,bz,1.96,.22,1.49,C.linen);B(-1.36,.60,bz,.37,.16,1.35,C.white);B(-1.50,.05,bz,.13,.86,1.62,C.edge);B(-1.35,0,-w/2+.31,.44,.48,.42,C.deck);B(-.37,0,-w/2+.22,1.10,1.72,.35,C.deck);let z0=-w/2+.14,z1=w/2-.14;
       // Ensuite has an actual internal doorway; bedroom entry remains open to landing.
       wall(r,at(r,split,0,z0),at(r,split,0,z1),2.08,false,.29,true);
       toilet(far-.52,-w/2+.49);vanity(split+.35,w/2-.53);bath(far-.55,w/2-.65,1.02);break;}
    case 'bath': toilet(far-.65,-w/2+.58);vanity(.15,-w/2+.50);bath(far-.65,w/2-.78,1.25);B(-.67,0,w/2-.4,.71,.84,.54,C.white);break;
    case 'study': table(far-.65,0,1.1,1.65);chair(far-1.55,0);B(.22,0,-w/2+.31,1.75,1.90,.45,C.deck);for(let j=0;j<3;j++)B(.22,.30+j*.49,-w/2+.04,1.40,.15,.13,C.rug);chair(-.76,w/2-.42);plant(far-.45,w/2-.45);break;
    case 'court': CY(.72,0,0,.64,.22,C.stone);CY(.72,.22,0,.47,.12,C.green);for(let a of [-1,1]){plant(far-.44,a*(w/2-.40));chair(-.33,a*.79,C.rug);}break;
    case 'terrace':sofa(far-.72,0,w-1.0);table(.11,0,.82,.80);plant(.74,w/2-.43);break;
    case 'lookout':B(far-.48,0,0,.32,.48,w-1.10,C.deck);CY(.60,0,0,.11,.99,C.edge);beam(at(r,.38,1.18,0),at(r,.91,1.34,0),.09,C.dark,'telescope',r.owner,r.level,8);plant(far-.52,w/2-.43);break;
   }
  }
  const circle=(rad,ang,y)=>add([P.core[0],y,P.core[2]],polar(ang),rad);
  if(only<0&&amount>.01){
   // A continuous filled organic envelope, fitted to the group of twelve root origins.
   const H=P.levels[Math.min(maxLevel<0?3:maxLevel,3)].y+.08-P.base,top=P.base+H*amount,n=48,seg=Math.ceil(H/.39);let last=null;
   for(let j=0;j<=seg;j++){let t=j/seg,yy=P.base+(top-P.base)*t,rad=P.trunkR*(1-.08*t)*(1+.04*Math.exp(-8*t)),ring=[];for(let k=0;k<n;k++){let a=k*T/n,wig=1+.025*Math.cos(a*12+P.seedAngle)+.018*Math.sin(a*5+t*5);ring.push(circle(rad*wig,a,yy));}
    if(last)for(let k=0;k<n;k++){let a=(k+1)%n;quad(last[k],last[a],ring[a],ring[k],tint(C.bark,.86+.20*Math.sin(k*1.77)+.07*Math.cos(j*.4+k)), 'fused trunk',-1);}
    if(j===0||j===seg)for(let k=0;k<n;k++)face(circle(0,0,yy),ring[k],ring[(k+1)%n],C.bark,'fused trunk',-1);last=ring;}
   // The ground entrance and all flights use real horizontal treads. Each full flight
   // is aligned to its designated gallery, with a continuous open radial doorway.
   let prevY=P.base,prevA=P.seedAngle-.28,stairGrow=ease((inc-run.soloRounds-2)/5);
   for(let L of P.levels){let l=L.level;if(!visibleLevel(l))break;let f=ease((inc-run.soloRounds-3-l*2)/3),A=L.landingAngle,delta=((A-prevA)%T+T)%T; if(delta<3.6)delta+=T;const rise=L.y-prevY,nstep=Math.ceil(rise/.18),step=rise/nstep;while(delta*(P.stairIn+P.stairOut)/2/nstep<.29)delta+=T;const da=delta/nstep,track=[];
    if(f>.01){for(let j=0;j<nstep;j++){if((j+1)/nstep>Math.min(f,stairGrow)+.00001)break;let a=prevA+j*da,b=a+da,yy=prevY+(j+1)*step,p=circle(P.stairIn,a,yy),q=circle(P.stairOut,a,yy),r=circle(P.stairOut,b,yy),s=circle(P.stairIn,b,yy);quad(p,q,r,s,C.deck,'stair tread',-1,l);quad(circle(P.stairIn,a,yy-step),circle(P.stairOut,a,yy-step),q,p,C.bark2,'stair riser',-1,l);quad(q,circle(P.stairOut,a,yy-.16),circle(P.stairOut,b,yy-.16),r,C.edge,'stair stringer',-1,l);let ha=circle(P.stairOut,a,yy+.93),hb=circle(P.stairOut,b,yy+.93+step);beam(ha,hb,.038,C.rail,'stair rail',-1,l);if(j%2===0)beam(q,ha,.029,C.rail,'stair rail',-1,l);track.push(circle((P.stairIn+P.stairOut)/2,(a+b)/2,yy));}
    // Entry/lift-off at grade, and annular landing at each level reached by stairs.
    if(l===0){const baseRad=P.outer+2.35;for(let j=0;j<64;j++){let a=j*T/64,b=(j+1)*T/64,ra=baseRad*(1+.045*Math.sin(5*a+P.seedAngle)),rb=baseRad*(1+.045*Math.sin(5*b+P.seedAngle)),p=circle(ra,a,P.base-.045),q=circle(rb,b,P.base-.045);face(circle(0,0,P.base-.045),p,q,tint([141,148,112],.93+.11*Math.sin(j*2.2)),'ground',-1,l);quad(p,q,add(q,Y,-.14),add(p,Y,-.14),[116,96,67],'ground',-1,l);} let a=prevA-.22,b=prevA+.14;quad(circle(P.stairIn,a,P.base),circle(P.outer,a,P.base),circle(P.outer,b,P.base),circle(P.stairIn,b,P.base),C.deck,'entry threshold',-1,l);let reach=P.outer+2.2;let da=.17;for(let j=0;j<9;j++){let d0=P.outer+(reach-P.outer)*j/9,d1=P.outer+(reach-P.outer)*(j+1)/9;let q0=circle(d0,prevA,P.base),q1=circle(d1,prevA,P.base),u=polar(prevA+T/4);quad(add(q0,u,.62),add(q1,u,.62),add(q1,u,-.62),add(q0,u,-.62),tint(C.deck,.91+.09*Math.sin(j)), 'entry walk',-1,l);}}
    if(f>.96){const N=72;for(let j=0;j<N;j++){let a=j*T/N,b=(j+1)*T/N,mid=(a+b)/2,dist=Math.abs(Math.atan2(Math.sin(mid-A),Math.cos(mid-A))),p=circle(P.inner,a,L.y),q=circle(P.outer,a,L.y),r=circle(P.outer,b,L.y),s=circle(P.inner,b,L.y);quad(p,q,r,s,tint(C.deck,.94+.09*Math.sin(j*1.7)), 'landing',-1,l);quad(q,add(q,Y,-.15),add(r,Y,-.15),r,C.edge,'landing',-1,l);
       let door=L.rooms.some(v=>Math.abs(Math.atan2(Math.sin(mid-v.angle),Math.cos(mid-v.angle)))<Math.atan((v.width*.47)/v.innerR)+.06);
       if(!door)rail(q,r,.98,-1,l);if(dist>.25)rail(s,p,.98,-1,l);}
      // Actual tread-to-gallery overlap, no rail in the arrival opening.
      quad(circle(P.stairIn,A-.13,L.y),circle(P.outer,A-.13,L.y),circle(P.outer,A+.13,L.y),circle(P.stairIn,A+.13,L.y),C.deck,'stair landing',-1,l);
      levels.push({level:l,y:L.y,arrival:A});
    }stairs.push({from:l-1,to:l,points:track,steps:nstep,riser:step,completion:f});}
    prevY=L.y;prevA=A;
   }
  }
  for(let r of P.rooms){if(!showRoom(r)||inc<r.born||!geo[r.anchor])continue;let f=ease((inc-r.born)/3);if(f<.01)continue;let roof=ease((inc-r.born-2)/3),w=r.width/2,L=r.length/2,b=.40+.25*r.output[4]/255;
   // Rounded eight-sided plan, with width/length/roof curvature individualized by native bytes.
   const poly=[[-L,-w+b],[-L+b,-w],[L-b,-w],[L,-w+b],[L,w-b],[L-b,w],[-L+b,w],[-L,w-b]];
   let shape=poly.map(([x,z])=>at(r,x*f,0,z*f));let rt={...r,f,shape,anchorPos:geo[r.anchor].center.slice()};rooms.push(rt);
   const scaled=poly.map(([x,z])=>[x*f,z*f]);slab(r,scaled,0,.18*f,C.deck,'deck');
   if(f>.98){const z=r.level===0?Math.min(1.14,w-.18):.61;quad(at(r,-L-.36,0,-z),at(r,-L+.20,0,-z),at(r,-L+.20,0,z),at(r,-L-.36,0,z),C.deck,'door threshold',r.owner,r.level);}
   // Native ring supports blend into the new floor: actual anchor, continuous adjoining beams.
   let candidates=geo.filter(g=>g&&g.n.owner===r.owner&&g.center[1]<r.c[1]-.34&&g.center[1]>r.c[1]-3.6&&Math.hypot(g.center[0]-P.core[0],g.center[2]-P.core[2])>P.outer+.16),g=candidates.sort((a,b)=>norm(add(a.center,r.c,-1))-norm(add(b.center,r.c,-1)))[0];
   // Do not send diagonal supports through occupied rooms or across the stairs.
   // Native branch support if it approaches below this room; otherwise bracket to the gallery rim.
   let a=g?g.center:at(r,-L-.28,-.48,0);rt.supportRing=g?g.n.id:null;
   for(let k of [-1,1]){let q=at(r,-.10,-.20,k*w*.65*f);let q0=at(r,-L+.35,-.36,k*w*.47*f);if(g&&g.center[1]>r.c[1]-.92)beam(add(a,Y,-.05),q0,.10*f,C.bark2,'branch support',r.owner,r.level,7);beam(q0,q,.095*f,C.bark2,'branch support',r.owner,r.level,7);}
   if(f<.98)continue;
   routes.push({from:'landing-'+r.level,to:'room-'+r.id,lot:r.owner+1,door:at(r,-L,0,0),path:[circle(P.outer-.4,r.angle,r.c[1]),at(r,-L+.45,0,0)]});
   if(r.level===3){for(let j=0;j<poly.length-1;j++){let k=j+1;rail(shape[j],shape[k],1.02,r.owner,r.level);}furniture(r);continue;}
   let h=2.45;const inside=cut&&(maxLevel<0||maxLevel===r.level);
   if(roof>.01){for(let j=0;j<poly.length;j++){let k=(j+1)%poly.length;if(j===7){if(r.level!==0&&!inside)wall(r,shape[j],shape[k],h*roof,false,true);continue;}if(inside)rail(shape[j],shape[k],.12,r.owner,r.level);else wall(r,shape[j],shape[k],h*roof,j===1||j===3||j===5,false);}
   if(!inside){let peak=at(r,.12*r.output[5]/255,h+.37+.23*r.output[7]/255,0),outer=poly.map(([x,z],j)=>at(r,x*1.11,h+.025*Math.sin(j+r.angle),z*1.08)),mid=poly.map(([x,z],j)=>at(r,x*.58,h+.25+.045*Math.sin(j*2+r.angle),z*.60)),col=r.style%2?C.roof:C.roof2;for(let j=0;j<poly.length;j++){let k=(j+1)%poly.length;quad(outer[j],outer[k],mid[k],mid[j],tint(col,.90+.10*Math.sin(j+r.angle)), 'roof',r.owner,r.level);face(mid[j],mid[k],peak,tint(col,1.08),'roof',r.owner,r.level);beam(outer[j],mid[j],.04,C.edge,'roof rib',r.owner,r.level);beam(mid[j],peak,.035,C.edge,'roof rib',r.owner,r.level);}}}
   furniture(r);
  }
  // Original encounters remain recorded as grafts; the actual walkable room network now
  // uses a continuous stair and galleries instead of unsafe sloping native graft bridges.
  for(let g of run.grafts){if(inc>=g.born&&rooms.some(r=>r.owner===g.owner)&&rooms.some(r=>r.owner===g.other))links.push({from:g.owner,to:g.other,graft:g.id,completion:1});}
  return {faces,rooms,links,stairs,routes,levels,plans:P.rooms,plan:P};
 }
 // Architectural view only: remove original tissue strips inside occupied volumes and
 // the dedicated stair/gallery envelope. Native Natural/Lattice geometry is unchanged.
 function clearTissue(view,run,age,geom){if(!view.treehouse||age<run.soloRounds+2||view.isolate>=0)return geom;
  const P=plan(run),maxLevel=view.houseLevel??-1,top=P.levels[3].y+1;
  function occupied(p){let y=p[1],dx=p[0]-P.core[0],dz=p[2]-P.core[2],rad=Math.hypot(dx,dz);if(y>P.base-.18&&y<top&&rad<P.outer+.075)return true;
   for(let r of P.rooms){if(y<r.c[1]-.02||y>r.c[1]+(r.level===3?1.25:2.98))continue;let q=add(p,r.c,-1);if(Math.abs(dot(q,r.dir))<r.length/2+.10&&Math.abs(dot(q,r.side))<r.width/2+.1)return true;}return false;}
  const tubes=geom.tubes.filter(t=>{let a=t.a.center,b=t.b.center;if(maxLevel>=0&&Math.min(a[1],b[1])>P.levels[maxLevel].y+3.08)return false;if(t.a.world.some(occupied)||t.b.world.some(occupied))return false;let samples=Math.max(2,Math.ceil(norm(add(a,b,-1))/.30));for(let j=0;j<=samples;j++){if(occupied(mix(a,b,j/samples)))return false;}return true;});
  // Remove detached short scraps created by clearance clipping. The native graph is
  // still intact in Natural/Lattice; this only conditions the architectural display.
  const parents=new Map(),find=g=>{if(!parents.has(g))parents.set(g,g);let p=parents.get(g);if(p!==g){p=find(p);parents.set(g,p);}return p;};
  for(let t of tubes)parents.set(find(t.a),find(t.b));let counts=new Map();for(let t of tubes){let k=find(t.a);counts.set(k,(counts.get(k)||0)+1);}
  const clean=tubes.filter(t=>counts.get(find(t.a))>=4);
  return {...geom,tubes:clean,visible:clean.flatMap(t=>[...t.a.pts,...t.b.pts])};
 }
 return {plan,make,clearTissue};
})();
