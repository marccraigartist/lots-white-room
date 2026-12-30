/* The Space Between — shared anatomical proxy and material geometry.
   All geometry is in an abstract length unit, not a clinical or fabrication model. */
const Territory=(()=>{
'use strict';
const TAU=2*Math.PI,EPS=1e-8,
 add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),
 dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1)),
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function basis(d){let u=unit(d),s=unit(cross(u,Math.abs(u[2])>.91?[1,0,0]:[0,0,1]));return {u,s,n:unit(cross(u,s))}}
function hand(k,round){
 let phase=round===0?0:Math.sin(round*.27),flex=clamp(k,0,1)*(.18+.17*phase),spread=.028*Math.sin(round*.12)*k;
 let parts=[
  {id:'forearm',kind:'capsule',a:[0,-3.1,0],b:[0,-1.23,0],r0:.63,r1:.46},
  {id:'palm',kind:'ellipsoid',center:[0,-.38,0],r:[.86,1.03,.32]},
 ];
 let roots=[-.67,-.23,.23,.66],lengths=[1.84,2.35,2.12,1.58],radii=[.205,.224,.218,.18];
 for(let i=0;i<4;i++){
  let root=[roots[i],.45,.025*(i%2)],l=lengths[i],rad=radii[i],angle=(i-1.5)*(.092+spread), f=flex*(1+.1*i);
  let mid=add(root,[Math.sin(angle)*l*.55,Math.cos(angle)*l*.55,Math.sin(f)*l*.50]);
  let end=add(mid,[Math.sin(angle)*l*.45,Math.cos(angle)*l*.45*Math.cos(f*1.2),Math.sin(f*1.7)*l*.44]);
  parts.push({id:'finger '+(i+1)+' proximal',kind:'capsule',a:root,b:mid,r0:rad,r1:rad*.84});
  parts.push({id:'finger '+(i+1)+' distal',kind:'capsule',a:mid,b:end,r0:rad*.85,r1:rad*.72});
 }
 let thumbA=[-.67,-.77,0],thumbB=[-1.18,-.14,.08+flex*.4],thumbC=[-1.49,.47,.17+flex*.35];
 parts.push({id:'thumb proximal',kind:'capsule',a:thumbA,b:thumbB,r0:.26,r1:.20},{id:'thumb distal',kind:'capsule',a:thumbB,b:thumbC,r0:.20,r1:.15});
 // Thenar and hypothenar eminences blend with the palm, rather than a toy-like oval.
 parts.push({id:'thenar',kind:'ellipsoid',center:[-.52,-.45,.12],r:[.36,.58,.29],work:false},
 {id:'hypothenar',kind:'ellipsoid',center:[.56,-.34,.09],r:[.29,.70,.26],work:false});
 for(const p of parts){if(p.kind==='capsule'){p.dx=p.b[0]-p.a[0];p.dy=p.b[1]-p.a[1];p.dz=p.b[2]-p.a[2];p.inv=1/(p.dx*p.dx+p.dy*p.dy+p.dz*p.dz);p.dr=p.r1-p.r0;}else{p.ix=1/p.r[0];p.iy=1/p.r[1];p.iz=1/p.r[2]}}return parts;
}
const ZONES={
 hand:{label:'Hand',scale:1,center:[-.1,-.15,0],span:7.1,yaw:.35,pitch:.08,step:.135},
 arm:{label:'Arm',scale:1.35,center:[.25,0,0],span:7.7,yaw:.42,pitch:.10,step:.135},
 neck:{label:'Neck',scale:1.36,center:[0,-.35,0],span:6.05,yaw:.26,pitch:.04,step:.112},
 ear:{label:'Ear',scale:.62,center:[.27,.48,0],span:3.85,yaw:1.17,pitch:.03,step:.095},
 head:{label:'Head',scale:1.25,center:[0,.83,0],span:4.8,yaw:.32,pitch:.02,step:.092}
};
const territory=z=>ZONES[z]||ZONES.hand;
function capsule(id,a,b,r0,r1,work=true,minT=.06,maxT=.94){return{id,kind:'capsule',a,b,r0,r1,work,minT,maxT}}
function ellipsoid(id,center,r,work=true,minT=.06,maxT=.94){return{id,kind:'ellipsoid',center,r,work,minT,maxT}}
function prepare(parts,z){
 for(const p of parts){if(p.kind==='capsule'){p.dx=p.b[0]-p.a[0];p.dy=p.b[1]-p.a[1];p.dz=p.b[2]-p.a[2];p.inv=1/(p.dx*p.dx+p.dy*p.dy+p.dz*p.dz);p.dr=p.r1-p.r0;}else{p.ix=1/p.r[0];p.iy=1/p.r[1];p.iz=1/p.r[2]}}
 parts.zone=z;return parts;
}
function arm(k,r){
 const p=.25*k*Math.sin(r*.22),q=.28*k*Math.sin(r*.19+.5),elbow=[.08,.26,.03],middle=[.35+p,-.87,.20+q],wrist=[.60+p*2,-2.55,.31+q*2];
 return [ellipsoid('shoulder',[0,2.73,0],[.74,.75,.65],false),
 capsule('upper arm, proximal',[0,2.46,0],[-.03,1.41,.02],.65,.58),
 capsule('upper arm, distal',[-.03,1.41,.02],elbow,.58,.40),
 ellipsoid('elbow',elbow,[.43,.49,.40],true,.13,.86),
 capsule('forearm, proximal',elbow,middle,.46,.45),
 capsule('forearm, distal',middle,wrist,.45,.30),
 capsule('wrist',wrist,add(wrist,[.03,-.47,.01]),.30,.28),
 ellipsoid('hand context',add(wrist,[.06,-.69,.03]),[.35,.55,.23],false),
 ellipsoid('biceps',[.04,1.40,.24],[.48,.87,.40],false),
 ellipsoid('triceps',[-.16,1.43,-.22],[.44,.86,.38],false),
 ellipsoid('brachioradialis',add(elbow,[.17,-.59,.12]),[.37,.70,.32],false),
 ellipsoid('thumb context',add(wrist,[-.22,-.43,.10]),[.17,.37,.16],false)];
}
function bust(k,r,z){
 let shift=[.12*k*Math.sin(r*.23),.035*k*Math.sin(r*.21),.12*k*Math.sin(r*.19+.4)],H=p=>add(p,shift);
 let isNeck=z==='neck',isHead=z==='head',isEar=z==='ear',parts=[];
 if(isNeck){
  parts.push(ellipsoid('upper chest',[0,-1.85,0],[1.80,.87,.66],true,.55,.96),
  capsule('left clavicle',[-.40,-1.25,0],[-1.98,-1.62,-.01],.43,.40,true,.12,.9),
  capsule('right clavicle',[.40,-1.25,0],[1.98,-1.62,-.01],.43,.40,true,.12,.9));
 }
 parts.push(capsule('lower neck',[0,isNeck?-1.63:-1.52,0],[0,-.90,0],.65,.57,isNeck,.10,.93),
  capsule('upper neck',[0,-.90,0],H([0,-.26,0]),.57,.53,isNeck,.10,.88),
  ellipsoid('cranium',H([0,1.07,-.12]),[.98,1.23,.91],isHead,.58,.965),
  ellipsoid('jaw',H([0,.33,.055]),[.73,.61,.73],false),
  ellipsoid('chin',H([0,.025,.40]),[.43,.30,.39],false),
  ellipsoid('forehead',H([0,1.23,.22]),[.84,.79,.70],isHead,.50,.92),
  ellipsoid('left cheek',H([-.43,.57,.25]),[.36,.39,.53],false),
  ellipsoid('right cheek',H([.43,.57,.25]),[.36,.39,.53],false),
  capsule('nose bridge',H([0,1.09,.73]),H([0,.67,1.00]),.092,.122,false),
  ellipsoid('nose tip',H([0,.59,1.02]),[.148,.135,.18],false),
  ellipsoid('mouth and lower face',H([0,.33,.55]),[.38,.26,.25],false));
 // Sculpted ear ridges and lobes; only the selected territory is available to agents.
 function ear(sign,active){
  let mirror=p=>H([p[0]*sign,p[1],p[2]]);
  parts.push(ellipsoid((sign>0?'right':'left')+' pinna',mirror([1.035,.90,-.015]),[.132,.47,.253],active,.12,.88));
  if(!active){parts.push(ellipsoid('lobe '+sign,mirror([1.035,.43,.04]),[.13,.15,.135],false));return;}
  let points=[[1.12,.40,.13],[1.21,.57,.27],[1.24,.88,.31],[1.23,1.18,.21],[1.15,1.37,.015],[1.12,1.19,-.19],[1.16,.91,-.27],[1.17,.57,-.13]];
  for(let i=0;i<points.length-1;i++)parts.push(capsule('helix '+sign+':'+i,mirror(points[i]),mirror(points[i+1]),.09,.085,active,.08,.92));
  parts.push(capsule('antihelix '+sign,mirror([1.18,.62,.02]),mirror([1.18,1.12,.045]),.07,.075,active,.08,.92),
  ellipsoid('lobe '+sign,mirror([1.035,.43,.04]),[.13,.15,.135],active,.10,.9));
 }
 ear(1,isEar);ear(-1,false);
 if(isNeck){
   parts.push(ellipsoid('left trapezius',[-.88,-1.40,-.16],[.81,.52,.53],false),
     ellipsoid('right trapezius',[.88,-1.40,-.16],[.81,.52,.53],false),
     capsule('left neck tendon',[-.43,-.38,.19],[-.18,-1.48,.49],.11,.15,false),
     capsule('right neck tendon',[.43,-.38,.19],[.18,-1.48,.49],.11,.15,false));
 }
 parts.shift=shift;
 return parts;
}
function body(k,r,z='hand'){
 if(z==='hand'||!ZONES[z]){let p=hand(k,r);p.zone='hand';return p;}
 return prepare(z==='arm'?arm(k,r):bust(k,r,z),z);
}
function working(parts){return parts.map((p,i)=>p.work===false?-1:i).filter(i=>i>=0);}
function range(parts,part){const p=parts[part];return [p.minT??.055,p.maxT??.945]}
function limitT(parts,part,t){let [a,b]=range(parts,part);return clamp(t,a,b)}
function partDistance(p,b){
 if(b.kind==='ellipsoid'){let q=sub(p,b.center),k0=norm(q.map((v,i)=>v/b.r[i])),k1=norm(q.map((v,i)=>v/(b.r[i]**2)));return k1<EPS?-Math.min(...b.r):k0*(k0-1)/k1;}
 let d=sub(b.b,b.a),t=clamp(dot(sub(p,b.a),d)/dot(d,d),0,1),r=b.r0+(b.r1-b.r0)*t;return norm(sub(p,lerp(b.a,b.b,t)))-r;
}
function scalar(x,y,z,parts){let d=Infinity;
 for(let i=0;i<parts.length;i++){let b=parts[i],q;if(b.id==='nose bridge'||b.id==='nose tip')continue;
  if(b.kind==='ellipsoid'){let a=(x-b.center[0])*b.ix,c=(y-b.center[1])*b.iy,e=(z-b.center[2])*b.iz,k0=Math.sqrt(a*a+c*c+e*e),k1=Math.sqrt((a*b.ix)**2+(c*b.iy)**2+(e*b.iz)**2);q=k1<EPS?-Math.min(...b.r):k0*(k0-1)/k1;}
  else{let a=x-b.a[0],c=y-b.a[1],e=z-b.a[2],t=clamp((a*b.dx+c*b.dy+e*b.dz)*b.inv,0,1);a-=t*b.dx;c-=t*b.dy;e-=t*b.dz;q=Math.sqrt(a*a+c*c+e*e)-b.r0-b.dr*t;}
  if(i===0)d=q;else{let w=b.blend??.13;if(b.cut){let h=Math.max(w-Math.abs(d+q),0)/w;d=Math.max(d,-q)+h*h*w*.25;}else{let h=Math.max(w-Math.abs(d-q),0)/w;d=Math.min(d,q)-h*h*w*.25;}}
 }
 // Smooth anatomical facial relief deforms the front of the same implicit skin.
 if(parts.shift){
   const X=x-parts.shift[0],Y=y-parts.shift[1],Z=z-parts.shift[2],A=Math.abs(X);
   if(A<.91&&Y>-.25&&Y<1.51&&Z>.32){
     const g=(cx,cy,wx,wy)=>Math.exp(-(((A-cx)/wx)**2+((Y-cy)/wy)**2));
     const front=clamp((Z-.32)/.35,0,1);
     let lift=
       -.100*g(.40,.99,.26,.145) // orbit
       +.043*g(.39,1.145,.28,.095) // brow
       +.048*g(.385,.968,.205,.065) // resting eyelid
       -.019*g(.39,.949,.203,.024) // subtle closed-lid crease
       +.045*g(.48,.72,.25,.18) // zygomatic plane
       +.167*g(0,.85,.112,.32) // continuous bridge
       +.245*g(0,.60,.135,.13) // nose tip
       +.092*g(.111,.539,.083,.081) // ala
       -.025*g(.104,.490,.055,.030) // nostril
       +.055*g(.087,.319,.145,.05) // upper lip
       +.053*g(0,.23,.203,.062) // lower lip
       -.028*g(0,.279,.206,.025) // mouth seam
       -.018*g(0,.135,.205,.048); // labiomental fold
     d-=front*lift;
   }
 }
 // Deliberate flat sculpture cuts at the far boundary of the displayed anatomy.
 if(parts.zone==='hand')d=Math.max(d,-3.02-y);
 else if(parts.zone==='arm')d=Math.max(d,y-3.07);
 else if(parts.zone==='neck')d=Math.max(d,-2.49-y);
 else d=Math.max(d,-1.80-y);
 return d;
}
function distance(p,parts){return scalar(p[0],p[1],p[2],parts)}
function gradient(p,parts){let [x,y,z]=p,e=.001,g=[scalar(x+e,y,z,parts)-scalar(x-e,y,z,parts),scalar(x,y+e,z,parts)-scalar(x,y-e,z,parts),scalar(x,y,z+e,parts)-scalar(x,y,z-e,parts)];return norm(g)>EPS?unit(g):[0,0,1]}
function outside(p,parts,min=.035){
 p=p.slice();for(let i=0;i<22;i++){let d=distance(p,parts);if(d>=min-.00001)break;let g=gradient(p,parts);p=add(p,mul(g,Math.max(.003,min-d)*1.04))}
 // In rare cap overlaps, moving along the nearest outward normal can stall. A
 // deterministic radial fallback leaves the union rather than allowing penetration.
 if(distance(p,parts)<min-.00001){let g=gradient(p,parts);for(let j=0;j<80&&distance(p,parts)<min-.00001;j++)p=add(p,mul(g,.05));}
 return p;
}
function sitePoint(s,parts){
 let b=parts[s.part],t=limitT(parts,s.part,s.t),a=s.angle,g=s.gap||0,p;
 if(b.kind==='ellipsoid'){let t0=(t-.5)*Math.PI*.94;let d=[Math.cos(t0)*Math.cos(a),Math.sin(t0),Math.cos(t0)*Math.sin(a)];p=add(b.center,d.map((v,i)=>v*b.r[i]));}
 else{let f=basis(sub(b.b,b.a)),r=b.r0+(b.r1-b.r0)*t;p=add(lerp(b.a,b.b,t),add(mul(f.s,r*Math.cos(a)),mul(f.n,r*Math.sin(a))))}
 return outside(p,parts,g);
}
function curve(edge,parts){
 let p=sitePoint(edge.a,parts),q=sitePoint(edge.b,parts),n=32,points=[];
 if(edge.a.part===edge.b.part){
  let d=((edge.b.angle-edge.a.angle+Math.PI)%TAU+TAU)%TAU-Math.PI;
  if(edge.wrap!==0)d+=edge.wrap*TAU;
  for(let j=0;j<=n;j++){let t=j/n,ang=edge.a.angle+t*d+edge.wave*Math.sin(TAU*t)*.17,ax=edge.a.t+(edge.b.t-edge.a.t)*t+edge.wave*Math.sin(TAU*t)*.09;
   let gap=edge.a.gap+(edge.b.gap-edge.a.gap)*t+edge.rise*Math.pow(Math.sin(Math.PI*t),2)+(edge.lattice||0)*Math.sin(2*TAU*t)*Math.sin(Math.PI*t);
   points.push(sitePoint({part:edge.a.part,t:limitT(parts,edge.a.part,ax),angle:ang,gap:Math.max(.035,gap)},parts));}
 }else{
  let mid=lerp(p,q,.5),normal=gradient(mid,parts);
  for(let j=0;j<=n;j++){let t=j/n,s=Math.sin(Math.PI*t),gap=edge.a.gap+(edge.b.gap-edge.a.gap)*t;let v=add(lerp(p,q,t),mul(normal,edge.rise*s+(edge.lattice||0)*Math.sin(2*TAU*t)*s));points.push(outside(v,parts,Math.max(.035,gap+.25*edge.rise*s)));}
 }
 return points;
}
function materialRings(edge,parts){
 let path=curve(edge,parts),rings=[],sides=8;
 for(let i=0;i<path.length;i++){
   let p=path[i],t=i/(path.length-1),d=unit(sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));if(norm(d)<EPS)d=[0,1,0];
   let n=gradient(p,parts),s=unit(cross(d,n));if(norm(s)<EPS)s=basis(d).s;n=unit(cross(s,d));
   let twist=edge.twist*Math.sin(Math.PI*t),ss=add(mul(s,Math.cos(twist)),mul(n,Math.sin(twist))),nn=add(mul(n,Math.cos(twist)),mul(s,-Math.sin(twist)));
   let taper=edge.taper+(1-edge.taper)*Math.sin(Math.PI*t),w=edge.width*.5*taper,h=edge.thickness*.5;
   rings.push(Array.from({length:sides},(_,j)=>{let a=j*TAU/sides;return outside(add(p,add(mul(ss,w*Math.cos(a)),mul(nn,h*Math.sin(a)))),parts,.018)}));
 }
 return {rings,path};
}
function bodyMesh(parts){
 // Marching tetrahedra of the SAME smoothed anatomical field used for material exclusion.
 const step=territory(parts.zone).step,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let p of parts){for(let i=0;i<3;i++){let a,b;if(p.kind==='ellipsoid'){a=p.center[i]-p.r[i];b=p.center[i]+p.r[i]}else{let r=Math.max(p.r0,p.r1);a=Math.min(p.a[i],p.b[i])-r;b=Math.max(p.a[i],p.b[i])+r}lo[i]=Math.min(lo[i],a-.18);hi[i]=Math.max(hi[i],b+.18)}} const N=hi.map((x,i)=>Math.ceil((x-lo[i])/step)+1),[nx,ny,nz]=N,grid=new Float32Array(nx*ny*nz);
 const I=(x,y,z)=>(z*ny+y)*nx+x,P=(x,y,z)=>[lo[0]+x*step,lo[1]+y*step,lo[2]+z*step];
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)grid[I(x,y,z)]=scalar(lo[0]+x*step,lo[1]+y*step,lo[2]+z*step,parts);
 const offsets=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
 tets=[[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6],[0,5,1,6]],pairs=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],faces=[];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  let vals=offsets.map(o=>grid[I(x+o[0],y+o[1],z+o[2])]);if(vals.every(v=>v>=0)||vals.every(v=>v<0))continue;
  let pts=offsets.map(o=>P(x+o[0],y+o[1],z+o[2]));
  for(let tet of tets){
   let vv=tet.map(i=>vals[i]);if(vv.every(v=>v>=0)||vv.every(v=>v<0))continue;
   let cuts=[];for(let [i,j] of pairs){let a=vv[i],b=vv[j];if((a<0)===(b<0))continue;cuts.push(lerp(pts[tet[i]],pts[tet[j]],a/(a-b)))}
   if(cuts.length<3)continue;
   let center=mul(cuts.reduce(add),1/cuts.length),n=gradient(center,parts),f=basis(n);
   cuts.sort((a,b)=>Math.atan2(dot(sub(a,center),f.n),dot(sub(a,center),f.s))-Math.atan2(dot(sub(b,center),f.n),dot(sub(b,center),f.s)));
   faces.push({p:cuts,normal:n});
  }
 }
 return faces;
}
return {TAU,add,sub,mul,dot,norm,unit,cross,lerp,clamp,basis,body,territory,working,range,limitT,distance,gradient,outside,sitePoint,curve,materialRings,bodyMesh};
})();