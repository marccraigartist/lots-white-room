'use strict';
/* An architectural interpretation of the actual growing LOTS47 tissue.
   Plans reference existing native ring IDs and recorded native output bytes.
   Host code translates these into conceptual architectural mesh elements. */
const Treehouse=(()=>{
 const T=2*Math.PI,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),ease=x=>{x=cl(x,0,1);return x*x*(3-2*x)},add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1)),mix=(a,b,k)=>add(a,add(b,a,-1),k),Y=[0,1,0],flat=a=>unit([a[0],0,a[2]]),polar=a=>[Math.cos(a),0,Math.sin(a)],turn=(d,a)=>[d[0]*Math.cos(a)-d[2]*Math.sin(a),0,d[0]*Math.sin(a)+d[2]*Math.cos(a)],cache=new WeakMap();
 const palette={wood:[138,93,52],deck:[203,161,103],rim:[84,56,34],rail:[121,83,52],leaf:[93,130,79],copper:[156,111,65],pale:[213,189,141],moss:[111,138,91],shade:[70,93,62],gold:[174,133,59]};
 function plan(run){
  if(cache.has(run))return cache.get(run);
  const r=run.soloRounds,record=run.history[r-1].batch,plans=[],positions=[];
  // Native ranking decides which LOT chooses first. Each sees only its independent-stage rings.
  const order=record.map((b,i)=>({i,n:b.output[0]*256+b.output[1]})).sort((a,b)=>b.n-a.n||a.i-b.i);
  for(const {i} of order){let b=record[i],v=b.output,tr=run.agents[i].traits,end=run.agents[i].end;
   let candidates=run.rings.filter(n=>n.owner===i&&n.parent>=0&&n.born<=r&&n.born>=4&&n.form!=='rhizome');
   if(!candidates.length)candidates=run.rings.filter(n=>n.owner===i&&n.parent>=0&&n.born<=r);
   if(!candidates.length)continue;
   const wpos=n=>add(n.p,run.agents[n.space].end);
   let hh=candidates.map(n=>wpos(n)[1]),lo=Math.min(...hh),hi=Math.max(...hh),wanted=.47+v[2]/255*.48;
   let score=n=>{let p=wpos(n),ht=(p[1]-lo)/Math.max(.45,hi-lo),rad=Math.hypot(p[0],p[2]),space=positions.length?Math.min(...positions.map(q=>norm(add(p,q,-1)))):5;return 1.25*(1-Math.abs(ht-wanted))+.20*Math.min(5,rad)+.54*Math.min(3.7,space)+.38*Math.min(1.3,n.w)+.20*(Math.sin(n.id*1.414+v[3]*.051)+1);};
   let n=candidates.sort((a,b)=>score(b)-score(a)||a.id-b.id)[0],p=wpos(n);positions.push(p);
   let style=v[4]%4,angle=tr.phase+v[5]/255*T,dir=flat(add(p,end,-1));if(norm(dir)<.01)dir=polar(angle);
   let radial=flat(p);if(norm(radial)>.01)dir=unit(mix(dir,radial,.58));
   let radius=cl(.66+tr.flare*.43+tr.body*.38+n.w*.31+v[6]/255*.22,.73,1.54);
   plans.push({owner:i,anchor:n.id,anchorBorn:n.born,decisionRound:r,output:v.slice(),style,dir,angle,radius,ecc:.70+tr.roundness*.42,roofHeight:.94+tr.height*.46+v[7]/255*.30,fold:.12+tr.curl*.65,roofTone:v[3]%3,born:r+1+(v[0]%4),opening:v[1]/255*T,root:run.agents[i].root});
  }
  // The building program follows the existing canopy: choose the highest three anchors for
  // the courtyard/terrace/lookout, and the lowest connected cluster for common rooms.
  const world=p=>{let n=run.rings[p.anchor];return add(n.p,run.agents[n.space].end);};
  let sorted=plans.slice().sort((a,b)=>world(b)[1]-world(a)[1]||a.owner-b.owner);
  const assign=(p,name,use,group)=>{Object.assign(p,{name,use,group,anchorPos:world(p)});};
  assign(sorted[0],'Highest viewing point','lookout','roof');
  assign(sorted[1],'Canopy courtyard','court','roof');
  assign(sorted[2],'Outdoor seating','terrace','roof');
  let remaining=sorted.slice(3),low=remaining.slice().sort((a,b)=>world(a)[1]-world(b)[1])[0];
  let near=remaining.filter(p=>p!==low).sort((a,b)=>norm(add(world(a),world(low),-1))-norm(add(world(b),world(low),-1)));
  assign(low,'Open-plan lounge','lounge','living');assign(near[0],'Kitchen','kitchen','living');assign(near[1],'Dining room','dining','living');
  remaining=remaining.filter(p=>!p.use).sort((a,b)=>b.radius-a.radius||a.owner-b.owner);
  for(let i=0;i<4;i++)assign(remaining[i],i===3?'Guest bedroom + ensuite':'Bedroom '+(i+1)+' + ensuite','suite','private');
  assign(remaining[4],'Study / reading room','study','private');assign(remaining[5],'Family bathroom','bath','private');
  plans.sort((a,b)=>a.owner-b.owner);cache.set(run,plans);return plans;
 }
 // The original tissue is never clipped or moved. The architecture follows the actual
 // native rings and their poses, with asymmetric living shells and separate rooms.
 function make(view,run,age,geom){
  geom=geom||view.geometry(run,age);const {geo,inc}=geom,plans=plan(run),faces=[],rooms=[],links=[],stairs=[],byOwner=new Map(),only=view.isolate, cut=!!view.houseInterior,focus=view.houseFocus??-1;
  const C={...palette,glass:[146,181,169],wall:[164,139,90],linen:[226,221,187],light:[236,230,210],stone:[155,151,131],dark:[65,74,62],rug:[174,110,64],water:[133,170,173]};
  function face(a,b,c,color,kind,owner){if(norm(cross(add(b,a,-1),add(c,a,-1)))<1e-9)return;faces.push({p:[a,b,c],color,kind,owner});}
  function quad(a,b,c,d,col,kind,owner){face(a,b,c,col,kind,owner);face(a,c,d,col,kind,owner);}
  const tint=(c,k)=>c.map(v=>Math.round(cl(v*k,0,255)));
  function beam(a,b,r,col,kind,owner,sides=5){let d=unit(add(b,a,-1));if(norm(d)<1e-8||r<=.001)return;let u=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:Y)),v=unit(cross(d,u));for(let j=0;j<sides;j++){let x=add(mul(u,Math.cos(j*T/sides)),v,Math.sin(j*T/sides)),z=add(mul(u,Math.cos((j+1)*T/sides)),v,Math.sin((j+1)*T/sides));quad(add(a,x,r),add(a,z,r),add(b,z,r),add(b,x,r),col,kind,owner);}}
  const at=(r,x,y,z)=>add(add(add(r.c,r.dir,x),Y,y),r.side,z);
  function box(r,x,y,z,w,h,d,col,kind='furniture'){const p=(i,j,k)=>at(r,x+i*w/2,y+j*h,z+k*d/2),a=p(-1,0,-1),b=p(1,0,-1),c=p(1,0,1),e=p(-1,0,1),A=p(-1,1,-1),B=p(1,1,-1),D=p(1,1,1),E=p(-1,1,1);quad(a,b,B,A,tint(col,.87),kind,r.owner);quad(b,c,D,B,tint(col,.91),kind,r.owner);quad(c,e,E,D,col,kind,r.owner);quad(e,a,A,E,col,kind,r.owner);quad(A,B,D,E,tint(col,1.08),kind,r.owner);quad(a,e,c,b,col,kind,r.owner);}
  function cyl(r,x,y,z,rad,h,col,kind='furniture'){const p=at(r,x,y,z),q=add(p,Y,h);for(let j=0;j<12;j++){let a=polar(j*T/12),b=polar((j+1)*T/12);let A=add(p,a,rad),B=add(p,b,rad),U=add(q,a,rad),V=add(q,b,rad);quad(A,B,V,U,tint(col,.90+.12*Math.sin(j)),kind,r.owner);face(q,U,V,col,kind,r.owner);}}
  // Existing branch geometry determines each room center, floor footprint, angular rhythm
  // and shell. No story grid, no repeated building tower, no new trunk axis.
  for(let p of plans){let g=geo[p.anchor];if(!g||inc<p.born)continue;let f=ease((inc-p.born+.02)/4);if(f<.012)continue;
   const privacy=p.use==='suite'||p.use==='bath',open=p.group==='roof',radius=(p.radius+(privacy?.27:open?.06:.12))*f,ecc=cl(p.ecc, .83,1.14),dir=p.dir,side=turn(dir,T/4),shift=radius*(privacy?.83:.64),c=add(add(g.center,dir,shift),Y,Math.max(.13,radius*.17)),n=18+(p.output[6]%3)*2,shape=[],angles=[],h=Math.max(1.12,(p.roofHeight*.73)*Math.min(1.20,radius)),roofF=ease((inc-p.born-1)/4);
   // Directly inherit original ring's thickness, undulation phase and curvature.
   for(let j=0;j<n;j++){let a=j*T/n+p.angle,radial=add(mul(dir,Math.cos(a)),side,Math.sin(a)),nativeReach=Math.max(...g.world.map(q=>dot(add(q,g.center,-1),radial))),nativeMean=Math.max(.04,(g.wr+g.hr)/2),direct=cl(nativeReach/nativeMean,.25,1.8),w=1+.15*Math.sin(a*3+g.n.phase)+.085*Math.cos(a*5+p.angle)+.055*Math.sin(a*2+p.fold)+.13*(direct-1),rr=radius*w;shape.push(add(add(c,dir,Math.cos(a)*rr),side,Math.sin(a)*rr*ecc));angles.push(a);}
   let rt={...p,c,side,radius,ecc,shape,angles,h,f,roofF,g,anchorPos:g.center.slice(),doors:new Set(),open};rooms.push(rt);byOwner.set(p.owner,rt);
  }
  function port(r,target){let d=flat(add(target,r.c,-1));if(norm(d)<.01)d=r.dir;let j=0,score=-Infinity;for(let i=0;i<r.shape.length;i++){let b=mix(r.shape[i],r.shape[(i+1)%r.shape.length],.5),v=dot(unit(add(b,r.c,-1)),d);if(v>score){score=v;j=i;}}r.doors.add(j);let N=r.shape.length;if(norm(add(r.shape[j],r.shape[(j+1)%N],-1))<.48){r.doors.add((j+1)%N);}return {p:mix(r.shape[j],r.shape[(j+1)%N],.5),j};}
  // Native graft network is retained as the passage network. Determine every actual opening
  // before making the room walls. The entrance uses the lowest existing rhizome.
  const routes=[];
  for(let g of run.grafts){let a=byOwner.get(g.owner),b=byOwner.get(g.other);if(!a||!b)continue;let P=port(a,b.c).p,Q=port(b,a.c).p;routes.push({g,a,b,P,Q,born:Math.max(g.born+1,a.born+3,b.born+3)});}
  let lowest=rooms.slice().sort((a,b)=>a.c[1]-b.c[1])[0],entry=null;
  if(only<0&&lowest){let roots=geo.filter(g=>g&&g.n.form==='rhizome'),all=roots.length?roots:geo.filter(Boolean),g=all.slice().sort((a,b)=>a.center[1]-b.center[1])[0];if(g){let grade=g.center[1]-.15,near=all.filter(t=>t.center[1]<grade+1.15);g=near.sort((a,b)=>Math.hypot(b.center[0],b.center[2])-Math.hypot(a.center[0],a.center[2]))[0]||g;let outward=flat(g.center);if(norm(outward)<.01)outward=lowest.dir;let P=add(g.center,outward,.95);P[1]=grade;let Q=port(lowest,P).p;entry={g,room:lowest,P,Q,born:run.joinEnd+1};}}
  function rail(a,b,h,owner){let A=add(a,Y,h),B=add(b,Y,h);beam(a,A,.021,C.rail,'rail',owner);beam(A,B,.025,C.rail,'rail',owner);beam(add(a,Y,h*.50),add(b,Y,h*.50),.013,C.rail,'rail',owner);}
  function furniture(r){let R=r.radius,e=r.ecc,k=cl(R/1.35,.65,1.15),z=e*.65, B=(x,y,z,w,h,d,c,kind)=>box(r,x*k,y*k,z*k,w*k,h*k,d*k,c,kind),CY=(x,y,z,rad,h,c,kind)=>cyl(r,x*k,y*k,z*k,rad*k,h*k,c,kind);
   const seat=(x,z)=>{B(x,.04,z,.28,.19,.29,C.rim);B(x,.23,z,.30,.09,.30,C.linen);B(x+.12,.28,z,.06,.22,.29,C.linen)};
   const table=(x,z,w=.58,d=.40)=>{B(x,.33,z,w,.05,d,C.deck);for(let s of [-1,1])for(let t of [-1,1])B(x+s*w*.39,0,z+t*d*.35,.045,.33,.045,C.rim);};
   const sofa=(x,z,d=.98)=>{B(x,.05,z,.43,.17,d,C.rim);B(x,.22,z,.43,.10,d,C.linen);B(x+.18,.31,z,.10,.25,d,C.linen);for(let s of [-1,1])B(x,.23,z+s*(d*.43),.43,.19,.11,C.linen);};
   const plant=(x,z)=>{CY(x,0,z,.12,.16,C.rug);for(let j=0;j<5;j++)beam(at(r,x*k,.15*k,z*k),add(at(r,x*k,.39*k,z*k),polar(j*T/5+r.angle),.11*k),.025*k,C.leaf,'planting',r.owner);};
   const toilet=(x,z)=>{CY(x,0,z,.125,.17,C.light);CY(x,.17,z,.14,.045,C.light);B(x+.10,.14,z,.10,.24,.21,C.light);};
   const shower=(x,z)=>{B(x,.015,z,.40,.04,.45,C.water);B(x-.20,.07,z,.045,.19,.44,C.light);B(x+.20,.07,z,.045,.19,.44,C.light);B(x,.07,z+.20,.40,.19,.045,C.light);};
   const vanity=(x,z)=>{B(x,0,z,.26,.38,.37,C.deck);B(x,.38,z,.30,.07,.40,C.light);B(x+.10,.45,z,.025,.09,.025,C.dark);};
   switch(r.use){
    case 'kitchen':B(.58,0,0,.34,.43,.95,C.leaf);B(.58,.43,0,.39,.05,1.0,C.stone);B(.58,.49,-.26,.23,.025,.25,C.dark);B(.58,.49,.27,.22,.023,.23,C.water);B(.21,0,-.61,.35,.91,.30,C.light);B(-.12,0,.25,.63,.43,.32,C.deck);B(-.12,.43,.25,.68,.055,.37,C.stone);seat(-.1,-.15);break;
    case 'dining':table(0,0,.84,.54);for(let x of [-.29,.29])for(let z of [-.48,.48])seat(x,z);plant(.66,.25);break;
    case 'lounge':sofa(.52,0,1.1);B(-.10,.012,0,.72,.016,.82,C.rug);table(-.08,.02,.45,.38);seat(-.55,.43);plant(.57,-.55);break;
    case 'suite':{let bedZ=.20;B(-.28,.02,bedZ,.91,.18,.65,C.deck);B(-.28,.20,bedZ,.89,.12,.63,C.linen);B(-.59,.32,bedZ,.18,.075,.57,C.light);B(-.74,.03,bedZ,.07,.41,.68,C.rim);
      // Separate private bathroom: partition with an actual open doorway at the lower side.
      let X=.23*k,A=at(r,X,0,-.71*k),B0=at(r,X,0,-.27*k),D=at(r,X,0,.12*k),E=at(r,X,0,.71*k),hh=.97*k;
      quad(A,B0,add(B0,Y,hh),add(A,Y,hh),C.light,'ensuite partition',r.owner);quad(D,E,add(E,Y,hh),add(D,Y,hh),C.light,'ensuite partition',r.owner);
      toilet(.63,-.45);vanity(.45,.05);shower(.60,.44);break;}
    case 'bath':toilet(.57,-.38);vanity(-.11,-.48);shower(.51,.40);B(-.47,0,.37,.36,.42,.30,C.light);break;
    case 'study':table(.48,0,.55,.68);seat(-.05,0);B(-.26,0,-.58,.76,.91,.24,C.deck);for(let j=0;j<3;j++)B(-.26,.11+j*.22,-.45,.69,.10,.04,C.rug);plant(.57,.52);break;
    case 'court':CY(.10,0,0,.32,.10,C.stone);CY(.10,.10,0,.23,.06,C.leaf);plant(.61,.28);plant(-.48,-.37);seat(.12,-.57);break;
    case 'terrace':sofa(.55,0,.93);table(-.13,0,.40,.36);plant(.38,-.60);break;
    case 'lookout':B(.60,.01,0,.23,.24,.73,C.deck);CY(.0,0,.11,.055,.48,C.rim);beam(at(r,-.13*k,.56*k,.11*k),at(r,.24*k,.68*k,.11*k),.048*k,C.dark,'telescope',r.owner,8);plant(.52,.48);break;
   }
  }
  function room(r){
   let {shape:edge,c,radius:R,n,roofF:F,g}=r;n=edge.length;let bottom=edge.map(p=>add(p,Y,-.12*R)),base=geo[g.n.parent]||g,owner=r.owner;
   // Preserve the original irregular radial framework and its actual support points.
   for(let j=0;j<n;j++){let k=(j+1)%n,col=tint(C.deck,.89+.13*Math.sin(j*2.1+r.output[0]));face(c,edge[j],edge[k],col,'deck',owner);quad(edge[j],bottom[j],bottom[k],edge[k],C.wood,'deck',owner);beam(edge[j],edge[k],.029*R,C.rim,'frame',owner);}
   for(let j=0;j<4;j++){let k=(j*Math.floor(n/4)+r.output[1])%n,anchor=(j%2?g:base).world[(j*3+owner)%g.world.length];beam(anchor,bottom[k],.059*R,C.wood,'support',owner,6);}
   if(F<.02)return;
   const interior=cut&&(focus<0||focus===owner),roofCol=r.roofTone===0?C.leaf:r.roofTone===1?C.copper:C.pale;
   if(r.open||interior){for(let j=0;j<n;j++){if(r.doors.has(j))continue;rail(edge[j],edge[(j+1)%n],(interior?.065:.46)*F,owner);}}
   else {
    // The wall and canopy are one folded leaf envelope, not a box with a roof. Eaves vary
    // organically with the original curvature; tall glazing is inset between native ribs.
    let h=r.h*F,skew=(.14+r.fold*.40)*R,profile=[1.48,1.27,1.38,1.19][r.style],peak=add(add(add(c,r.dir,skew),r.side,R*(r.output[3]/255-.5)*.45),Y,h*profile),eaves=[],mid=[],upper=[];
    for(let j=0;j<n;j++){let a=r.angles[j],off=add(edge[j],c,-1),wave=.87+.17*Math.sin(a*2+g.n.phase)+.10*Math.cos(a*3+r.angle),overhang=[.96,1.14,1.06,1.02][r.style];eaves.push(add(add(c,off,overhang+.13*Math.sin(a+r.angle)),Y,h*wave));mid.push(add(add(add(c,off,.67+.13*Math.sin(a+r.fold)),r.dir,skew*.25),Y,h*(1.09+.14*Math.sin(a*2+r.angle))));upper.push(add(add(peak,off,.15+.07*Math.cos(a*2+r.fold)),Y,.075*h*Math.sin(a)));}
    for(let j=0;j<n;j++){let k=(j+1)%n,A=edge[j],B=edge[k],u=eaves[j],v=eaves[k],open=r.doors.has(j),low=add(mix(A,u,.28),r.dir,.007),low2=add(mix(B,v,.28),r.dir,.007),high=mix(A,u,.82),high2=mix(B,v,.82),col=tint(roofCol,.87+.14*Math.sin(j*1.42+r.angle));
     if(!open){if(r.group==='living'){rail(A,B,.44*F,owner);beam(add(A,Y,.44*F),u,.025*R,C.wood,'shell rib',owner);}else{
        // Opaque lower band with curved window and timber ribs. Door-side segments stay open.
        quad(A,B,low2,low,tint(C.wall,.93+.13*Math.sin(j)), 'wall',owner);
        if(j%3!==0&&r.use!=='bath'){quad(low,low2,high2,high,C.glass,'window',owner);}else quad(low,low2,high2,high,tint(C.wall,.91),'wall',owner);
        quad(high,high2,v,u,roofCol,'wall',owner);beam(A,u,.027*R,C.rim,'shell rib',owner);
      }}
     quad(u,v,mid[k],mid[j],col,'canopy',owner);quad(mid[j],mid[k],upper[k],upper[j],tint(col,1.09),'canopy',owner);face(upper[j],upper[k],peak,tint(col,1.02),'canopy',owner);beam(u,mid[j],.019*R,C.rim,'shell rib',owner);beam(mid[j],upper[j],.017*R,C.rim,'shell rib',owner);beam(upper[j],peak,.013*R,C.rim,'shell rib',owner);
    }
   }
   if(r.f>.98)furniture(r);
  }
  for(let r of rooms)room(r);
  function steppedPath(P,Q,bias,seed,width){
   let d=add(Q,P,-1),dy=d[1],flatLen=Math.hypot(d[0],d[2]),dir=flat(d);if(norm(dir)<.01)dir=polar(seed);let perp=turn(dir,T/4),need=Math.max(flatLen,Math.abs(dy)*1.65),amp=cl((need-flatLen)*.53+Math.abs(bias)*.42,0,3),sign=bias<0?-1:1;
   // Winding, branch-relative path (rather than a global stairwell). Extend the flight where
   // native endpoints are steep; horizontal treads and explicit risers, concept dimensions.
   let n=cl(Math.max(Math.ceil(Math.abs(dy)/.083),Math.ceil((flatLen+amp*2.2)/.21),4),4,190),track=[];
   for(let j=0;j<=n;j++){let t=j/n,w=Math.sin(Math.PI*t),p=add(mix(P,Q,t),perp,sign*amp*w);if(Math.abs(dy)>flatLen*1.85&&amp>.3){p=add(p,dir,amp*.47*Math.sin(T*t)*w);}track.push(p);}
   return track;
  }
  function walk(points,width,owner,kind,f){let result=[],n=points.length-1;for(let j=0;j<n;j++){if((j+1)/n>f+.00001)break;let a=points[j],b=points[j+1],p=flat(add(b,a,-1));if(norm(p)<1e-9)p=[1,0,0];const normal=i=>{let d=flat(add(points[Math.min(n,i+1)],points[Math.max(0,i-1)],-1));return turn(norm(d)<1e-9?p:d,T/4);};let ua=normal(j),ub=normal(j+1),A=add(a,ua,width/2),B=add(a,ua,-width/2),C0=add(b,ub,-width/2),D=add(b,ub,width/2),yy=b[1],up=yy-a[1],step=Math.abs(up)>.008;
   let A0=A.slice(),B0=B.slice();A0[1]=B0[1]=yy;quad(A0,B0,C0,D,C.deck,step?'stair tread':kind,owner);if(step)quad(A,B,B0,A0,C.wood,'stair riser',owner);
   quad(A0,D,add(D,Y,-.065),add(A0,Y,-.065),C.wood,'walkway edge',owner);quad(B0,C0,add(C0,Y,-.065),add(B0,Y,-.065),C.wood,'walkway edge',owner);
   let h=.47;beam(add(A,Y,h),add(D,Y,h),.020,C.rail,'rail',owner);beam(add(B,Y,h),add(C0,Y,h),.020,C.rail,'rail',owner);
   if(j%4===0||j===n-1){beam(A0,add(A0,Y,h),.020,C.rail,'rail',owner);beam(B0,add(B0,Y,h),.020,C.rail,'rail',owner);}
   result.push(b);}
   if(result.length)result.unshift(points[0]);return result;
  }
  for(let {g,a,b,P,Q,born} of routes){let f=ease((inc-born+.01)/4);if(f<.02)continue;let width=cl(Math.min(a.radius,b.radius)*.38,.40,.58),bias=g.fold||.2;if(geo[g.a]&&geo[g.b]){let d=flat(add(Q,P,-1)),q=mix(geo[g.a].center,geo[g.b].center,.5),side=turn(d,T/4),bend=dot(add(q,mix(P,Q,.5),-1),side);bias+=cl(bend*.35,-.8,.8);}let track=steppedPath(P,Q,bias,a.angle,width),points=walk(track,width,g.owner,'bridge',f);
   if(points.length>3&&geo[g.a]&&geo[g.b]){let m=points[Math.floor(points.length/2)],support=[geo[g.a],geo[g.b]].sort((a,b)=>norm(add(a.center,m,-1))-norm(add(b.center,m,-1)))[0];if(norm(add(support.center,m,-1))<3.1)beam(support.world[(g.owner+3)%support.world.length],add(m,Y,-.07),.043,C.wood,'support',g.owner);}
   links.push({from:g.owner,to:g.other,graft:g.id,born,completion:f,points,steps:track.length-1});
  }
  if(entry&&inc>entry.born){let {g,room:r,P,Q}=entry,f=ease((inc-entry.born)/5),track=steppedPath(P,Q,r.fold,r.angle,.56);
   // An actual entrance landing at the existing lowest root, connected directly to stair treads.
   let d=flat(add(track[1],P,-1)),u=turn(d,T/4),a=add(P,d,-.55),b=add(P,u,.35),c=add(P,u,-.35);quad(add(a,u,.35),b,c,add(a,u,-.35),C.deck,'entry landing',r.owner);
   let points=walk(track,.56,r.owner,'entry',f);if(points.length>2)beam(g.center,add(points[Math.min(points.length-1,2)],Y,-.06),.06,C.wood,'support',r.owner,6);stairs.push({owner:r.owner,startRing:g.n.id,anchor:r.anchor,points,completion:f,steps:track.length-1});
  }
  return {faces,rooms,links,stairs,plans};
 }
 return {make,plan};
})();
