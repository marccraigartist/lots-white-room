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
  plans.sort((a,b)=>a.owner-b.owner);cache.set(run,plans);return plans;
 }
 function make(view,run,age,geom){
  geom=geom||view.geometry(run,age);const {geo,inc}=geom,plans=plan(run),faces=[],rooms=[],links=[],stairs=[],byOwner=new Map(),roomById=new Map();
  function face(a,b,c,color,kind,owner){if(norm(cross(add(b,a,-1),add(c,a,-1)))<1e-9)return;faces.push({p:[a,b,c],color,kind,owner});}
  function quad(a,b,c,d,col,kind,owner){face(a,b,c,col,kind,owner);face(a,c,d,col,kind,owner);}
  function tint(c,k){return c.map(v=>Math.round(cl(v*k,0,255)));}
  function beam(a,b,r,col,kind,owner,sides=5){
   let d=unit(add(b,a,-1));if(norm(d)<1e-8||r<=.001)return;let u=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:Y)),v=unit(cross(d,u));
   for(let j=0;j<sides;j++){let p0=add(mul(u,Math.cos(j*T/sides)),v,Math.sin(j*T/sides)),p1=add(mul(u,Math.cos((j+1)*T/sides)),v,Math.sin((j+1)*T/sides)),p=add(a,p0,r),q=add(a,p1,r),s=add(b,p1,r),t=add(b,p0,r);quad(p,q,s,t,col,kind,owner);}
  }
  const pathBeam=(p,r,c,kind,owner)=>{for(let j=1;j<p.length;j++)beam(p[j-1],p[j],r,c,kind,owner)};
  const at=(c,d,x,y,z)=>add(add(add(c,d,x),Y,y),turn(d,T/4),z);
  function room(p,g){
   const f=ease((inc-p.born+.02)/4.0);if(f<.012)return;let radius=p.radius*f,dir=p.dir,side=turn(dir,T/4),c=add(add(g.center,dir,radius*.49),Y,radius*.14),n=10+(p.output[6]%5),h=p.roofHeight*radius,edge=[],bottom=[],top=[],base=geo[g.n.parent]||g;
   let rt={...p,c,radius,h,shape:[],anchorPos:g.center.slice(),f};
   for(let j=0;j<n;j++){let a=j*T/n+p.angle,wig=1+.13*Math.sin(a*3+p.output[2])+.08*Math.cos(a*5+p.angle),pnt=add(add(c,dir,Math.cos(a)*radius*wig),side,Math.sin(a)*radius*wig*p.ecc);edge.push(pnt);bottom.push(add(pnt,Y,-.13*radius));rt.shape.push(pnt);}
   // Radial timber deck and natural irregular fascia.
   for(let j=0;j<n;j++){let k=(j+1)%n,col=tint(palette.deck,.88+.17*Math.sin(j*2.1+p.output[0]));
    face(c,edge[j],edge[k],col,'deck',p.owner);quad(edge[j],bottom[j],bottom[k],edge[k],palette.wood,'deck',p.owner);beam(edge[j],edge[k],.043*radius,palette.rim,'frame',p.owner);}
   // Every deck is tied to an actual grown ring and to its parent if present.
   for(let j=0;j<4;j++){let k=(j*Math.floor(n/4)+p.output[1])%n,anchor=(j%2?g:base).world[(j*3+p.owner)%g.world.length];beam(anchor,bottom[k],.075*radius,palette.wood,'support',p.owner,6);}
   // Lightweight conceptual balconies; opening facing outward is left unroofed.
   const roofCol=p.roofTone===0?palette.leaf:p.roofTone===1?palette.copper:palette.pale;
   const roofF=ease((inc-p.born-1)/4.0),railH=.46*radius*roofF;
   for(let j=0;j<n;j++){let a=j*T/n+p.angle,k=(j+1)%n;if(Math.cos(a-p.opening)>.76)continue;
    let u=add(edge[j],Y,railH),v=add(edge[k],Y,railH);if(railH>.015){beam(edge[j],u,.025*radius,palette.rail,'rail',p.owner);beam(u,v,.027*radius,palette.rail,'rail',p.owner);}}
   if(p.style!==3&&roofF>.015){
    // Inherited four-way construction grammar varies shape, azimuth and loft from output bytes:
    // seedpod, petal shelter, leaf pavilion, or open terrace.
    const levelH=h*roofF,peak=add(add(c,dir,radius*p.fold*.36),Y,levelH*(p.style===0?1.38:1.22)),r0=[],r1=[],r2=[];
    for(let j=0;j<n;j++){let a=j*T/n+p.angle,offset=add(edge[j],c,-1),s=1+.13*Math.sin(a*2+p.angle),rise=levelH*(.84+.20*Math.sin(a+p.angle));
     r0.push(add(add(c,offset,p.style===0?.95:1.08),Y,rise));
     r1.push(add(add(c,offset,p.style===1?.64:.68),Y,levelH*(1.11+.14*Math.sin(a*2+p.fold))));
     r2.push(add(add(peak,offset,.11),Y,.04*levelH*Math.sin(a)));
    }
    for(let j=0;j<n;j++){const k=(j+1)%n,a=j*T/n+p.angle,b=(j+.5)*T/n+p.angle,open=Math.cos(b-p.opening)> (p.style===0?.48:.77);if(open)continue;
     // The canopy is a continuously folded set of leaf-like triangular surfaces and ribs.
     if(p.style===0){let lower=add(edge[j],Y,railH);if(Math.cos(a-p.opening)<-.15)quad(edge[j],edge[k],r0[k],r0[j],tint(roofCol,.72),'shelter',p.owner);else beam(lower,r0[j],.039*radius,palette.wood,'frame',p.owner);}
     else beam(edge[j],r0[j],.042*radius,palette.wood,'frame',p.owner);
     let col=tint(roofCol,.83+.21*Math.sin(j*1.4+p.angle));quad(r0[j],r0[k],r1[k],r1[j],col,'canopy',p.owner);quad(r1[j],r1[k],r2[k],r2[j],tint(col,1.10),'canopy',p.owner);face(r2[j],r2[k],peak,tint(col,.98),'canopy',p.owner);
     pathBeam([r0[j],r1[j],r2[j],peak],.025*radius,palette.rim,'frame',p.owner);
     beam(r0[j],r0[k],.034*radius,palette.rim,'frame',p.owner);
    }
   }
   rooms.push(rt);byOwner.set(p.owner,rt);roomById.set(p.anchor,rt);return rt;
  }
  for(let p of plans)if(geo[p.anchor]&&inc>=p.born)room(p,geo[p.anchor]);
  function rimToward(r,q){const d=flat(add(q,r.c,-1));if(norm(d)<.01)return r.shape[0];let best=r.shape[0],s=-Infinity;for(let p of r.shape){let z=dot(unit(add(p,r.c,-1)),d);if(z>s){s=z;best=p}}return best;}
  // Actual graft ordering determines the room-to-room passages. Geometry is conceptual,
  // not a safe circulation system; deck slopes and interpenetration are not engineered.
  function walkway(points,width,owner,kind,completion=1){
   let prev=null,steps=points.length-1,walk=[];
   for(let j=0;j<=steps;j++){let t=j/steps;if(t>completion+1e-5)break;let p=points[j],d=flat(add(points[Math.min(steps,j+1)],points[Math.max(0,j-1)],-1));if(norm(d)<.01)d=[1,0,0];let u=turn(d,T/4),a=add(p,u,width*.5),b=add(p,u,-width*.5),drop=.07*width,aa=add(a,Y,-drop),bb=add(b,Y,-drop),ha=add(a,Y,width*.68),hb=add(b,Y,width*.68);
    if(prev){let cc=tint(palette.deck,.87+.13*Math.sin(j*2.1+owner));quad(prev.a,a,b,prev.b,cc,kind,owner);quad(prev.aa,aa,a,prev.a,palette.wood,kind,owner);quad(prev.bb,prev.b,b,bb,palette.wood,kind,owner);beam(prev.aa,aa,width*.055,palette.rim,'frame',owner);beam(prev.bb,bb,width*.055,palette.rim,'frame',owner);beam(prev.ha,ha,width*.032,palette.rail,'rail',owner);beam(prev.hb,hb,width*.032,palette.rail,'rail',owner);
     if(j%2===0||j===steps){beam(a,ha,width*.037,palette.rail,'rail',owner);beam(b,hb,width*.037,palette.rail,'rail',owner);}}
    prev={a,b,aa,bb,ha,hb};walk.push(p);
   }
   return walk;
  }
  for(const g of run.grafts){
   let a=byOwner.get(g.owner),b=byOwner.get(g.other);if(!a||!b)continue;const born=Math.max(g.born+1,a.born+3,b.born+3),f=ease((inc-born+.01)/4);if(f<.03)continue;
   const P=rimToward(a,b.c),Q=rimToward(b,a.c),d=add(Q,P,-1),len=norm(d),flatD=flat(d),perp=turn(flatD,T/4),sag=Math.min(.40,len*.08),fold=(g.fold||0)*Math.min(.6,len*.14),samples=cl(Math.ceil(len/.26),5,36),points=[];
   for(let j=0;j<=samples;j++){let t=j/samples,p=add(add(mix(P,Q,t),Y,-sag*Math.sin(t*Math.PI)),perp,fold*Math.sin(t*Math.PI));points.push(p);}
   let width=cl(Math.min(a.radius,b.radius)*.43,.26,.65),walk=walkway(points,width,g.owner,'bridge',f);
   // Use real grown tissue near the span as a visual anchorage if it is available.
   if(walk.length>4&&geo[g.a]&&geo[g.b]){let mid=walk[Math.floor(walk.length/2)],support=[geo[g.a],geo[g.b]].sort((x,y)=>norm(add(x.center,mid,-1))-norm(add(y.center,mid,-1)))[0];if(norm(add(support.center,mid,-1))<3.6)beam(support.world[(g.owner+3)%support.world.length],mid,.045,palette.wood,'support',g.owner);}
   links.push({from:g.owner,to:g.other,graft:g.id,born,completion:f,points:walk});
  }
  // A sinuous entry route starts from actual lower tissue of the lowest visible dwelling.
  if(rooms.length&&inc>run.joinEnd+1){
   let r=rooms.slice().sort((a,b)=>a.c[1]-b.c[1])[0],all=geo.filter(n=>n&&n.n.owner===r.owner),lower=all.slice().sort((a,b)=>a.center[1]-b.center[1])[0];
   if(lower&&r.c[1]-lower.center[1]>.7){let P=lower.center,Q=rimToward(r,lower.center),d=add(Q,P,-1),len=norm(d),a=r.angle,rad=Math.min(r.radius*.8,.8),steps=cl(Math.ceil(len/.18),12,45),points=[];
    for(let j=0;j<=steps;j++){let t=j/steps,p=mix(P,Q,t),w=Math.sin(Math.PI*t)*rad;p=add(p,polar(a+t*T*.92),w);points.push(p);}
    const f=ease((inc-run.joinEnd-1)/5),track=walkway(points,cl(r.radius*.40,.30,.54),r.owner,'entry',f);stairs.push({owner:r.owner,startRing:lower.n.id,anchor:r.anchor,points:track,completion:f});}
  }
  return {faces,rooms,links,stairs,plans};
 }
 return {make,plan};
})();
