'use strict';
class LatticePlate{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.yaw=.65;this.pitch=.14;this.zoom=1;this.panX=this.panY=0;this.ink=false;this.skeleton=false;}
 fit(){this.zoom=1;this.panX=this.panY=0}
 resize(){const r=this.canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);this.w=r.width;this.h=r.height;this.canvas.width=Math.max(1,Math.round(r.width*d));this.canvas.height=Math.max(1,Math.round(r.height*d));this.dpr=d}
 render(run,age){
 const ctx=this.ctx,w=this.w,h=this.h;if(!w||!h)return;ctx.setTransform(this.dpr,0,0,this.dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
 const cap=(v,a,b)=>Math.max(a,Math.min(b,v)),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),mid=(a,b)=>mul(add(a,b),.5),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],unit=a=>mul(a,1/(Math.hypot(...a)||1)),lerp=(a,b,k)=>add(mul(a,1-k),mul(b,k)),smooth=x=>{x=cap(x,0,1);return x*x*(3-2*x)};
 // A [111] crystallographic vertical: horizontal layers themselves are equilateral triangular grids.
 const X=unit([1,-1,0]),Y=unit([1,1,1]),Z=unit(cross(X,Y)),co=Math.cos(this.yaw),si=Math.sin(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
 function rotate(p){let x=dot(p,X),y=dot(p,Y),z=dot(p,Z),a=x*co-z*si,b=x*si+z*co;return [a,y*cp-b*sp,y*sp+b*cp]}
 const all=run.nodes.map(n=>rotate(n.p)),now=run.nodes.filter(n=>n.born<=age),grown=now.map(n=>all[n.id]);
 const bound=arr=>{let xs=arr.map(p=>p[0]),ys=arr.map(p=>p[1]);return {x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2,ww:Math.max(...xs)-Math.min(...xs),hh:Math.max(...ys)-Math.min(...ys)}};
 const b=bound(grown.length?grown:[[0,0,0]]),full=bound(all),s=Math.min(w*.80/Math.max(4,b.ww+2.5),h*.80/Math.max(4,b.hh+2.5))*this.zoom,ox=w/2+this.panX-b.x*s,oy=h/2+this.panY+b.y*s;
 function screen(p){return [ox+p[0]*s,oy-p[1]*s,p[2]]}
 const project=p=>screen(rotate(p)),coords=all.map(screen),hue=run.traits?.hue??140;const shade=(hh,sat,l,alpha=1)=>this.ink?'rgba('+Math.round(l*2.55)+','+Math.round(l*2.55)+','+Math.round(l*2.55)+','+alpha+')':'hsla('+((hh+360)%360)+','+sat+'%,'+l+'%,'+alpha+')';
 const jobs=[],edgeParents=new Map;for(const e of run.edges)if(e.kind==='axis'||e.kind==='root')edgeParents.set(e.b,e.a);for(const f of run.faces)if(f.born<=age)jobs.push({k:'face',f,z:(all[f.a][2]+all[f.b][2]+all[f.c][2])/3});for(const e of run.edges)if(e.born<=age)jobs.push({k:'edge',e,z:(all[e.a][2]+all[e.b][2])/2});jobs.sort((a,b)=>a.z-b.z||(a.k==='face'?-1:1));
 const line=(a,b,c,width)=>{ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()};
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const j of jobs){
 if(j.k==='face'){
  const f=j.f,fade=smooth((age-f.born+0.08)/.72),A=run.nodes[f.a].p,B=run.nodes[f.b].p,C0=run.nodes[f.c].p,C=lerp(mid(A,B),C0,fade),p=[A,B,C],cent=mul(add(add(A,B),C),1/3),n=unit(cross(sub(B,A),sub(C,A))),bulge=(.15+.56*f.ruffle)*(f.fold<0?-1:1),centre=add(cent,mul(n,bulge)),P=p.map(project),cc=project(centre),light=Math.abs(dot(rotate(n),unit([-.3,.65,.8]))),hh=hue+f.owner*137.508+((f.pigment-128)/128)*24;
  if(this.skeleton){ctx.beginPath();ctx.moveTo(P[0][0],P[0][1]);ctx.lineTo(P[1][0],P[1][1]);ctx.lineTo(P[2][0],P[2][1]);ctx.closePath();ctx.strokeStyle='rgba(29,37,34,.34)';ctx.lineWidth=.85;ctx.stroke();continue}
  // Boundaries share their lattice endpoints. Fine curved lamina derives from the one triangular cell.
  const mids=p.map((a,i)=>{let b=p[(i+1)%3],m=mid(a,b);return add(add(m,mul(sub(m,cent),.6+f.ruffle*1.3)),mul(n,bulge*.95));}),M=mids.map(project);
  ctx.beginPath();ctx.moveTo(P[0][0],P[0][1]);for(let i=0;i<3;i++){let q=P[(i+1)%3];let from=P[i],c1=[from[0]+(M[i][0]-from[0])*.83,from[1]+(M[i][1]-from[1])*.83],c2=[q[0]+(M[i][0]-q[0])*.83,q[1]+(M[i][1]-q[1])*.83];ctx.bezierCurveTo(c1[0],c1[1],c2[0],c2[1],q[0],q[1]);}ctx.closePath();
  if(f.hole&&fade>.85){let R=P.map(q=>[cc[0]+(q[0]-cc[0])*.31,cc[1]+(q[1]-cc[1])*.31]);ctx.moveTo(R[0][0],R[0][1]);ctx.quadraticCurveTo(cc[0],cc[1],R[2][0],R[2][1]);ctx.quadraticCurveTo(cc[0],cc[1],R[1][0],R[1][1]);ctx.quadraticCurveTo(cc[0],cc[1],R[0][0],R[0][1]);ctx.closePath()}
  const gradient=ctx.createLinearGradient(P[0][0],P[0][1],P[2][0]+.01,P[2][1]+.01);gradient.addColorStop(0,shade(hh,56,24+light*20,.84*fade));gradient.addColorStop(.37,shade(hh+13,57,59+light*23,.79*fade));gradient.addColorStop(.72,shade(hh-9,64,36+light*24,.85*fade));gradient.addColorStop(1,shade(hh+30,41,79+light*9,.56*fade));ctx.fillStyle=gradient;ctx.fill('evenodd');ctx.lineWidth=cap(s*.018,.40,1.15);ctx.strokeStyle=shade(hh-17,40,24,.56*fade);ctx.stroke();
  if(s>4&&fade>.25){ctx.strokeStyle=shade(hh-17,35,25,.27*fade);ctx.lineWidth=cap(s*.012,.30,.8);for(let k=1;k<=f.veins;k++){let u=k/(f.veins+1),target=project(lerp(A,B,u));ctx.beginPath();ctx.moveTo(P[2][0],P[2][1]);ctx.quadraticCurveTo(cc[0]+(target[0]-cc[0])*.18,cc[1]+(target[1]-cc[1])*.18,target[0],target[1]);ctx.stroke();}
    line(P[2],cc,shade(hh+8,28,93,.46*fade),cap(s*.025,.6,1.5));
  }
 }else{
  const e=j.e,A=coords[e.a],B0=coords[e.b],f=smooth((age-e.born+.08)/.65),B=lerp(A,B0,f),axis=e.kind!=='rib';if(!axis&&!this.skeleton){line(A,B,shade(hue+e.owner*137.508,30,24,.23),cap(s*.016,.35,.85));continue;}
  if(this.skeleton){line(A,B,axis?'#263631':'rgba(41,59,52,.26)',axis?1.6:.65);continue}
  const r=Math.max(.5,s*e.w*(e.kind==='root'?.66:1)),p0=edgeParents.has(e.a)?coords[edgeParents.get(e.a)]:A,dx=(A[0]-p0[0])*.41,dy=(A[1]-p0[1])*.41,k=(Math.sin((e.id+e.owner)*2.31))*.27;let C1=[A[0]+dx-(B[1]-A[1])*k,A[1]+dy+(B[0]-A[0])*k],C2=[B[0]-(B[0]-A[0])*.26+(B[1]-A[1])*k,B[1]-(B[1]-A[1])*.26-(B[0]-A[0])*k];
  const stroke=(color,width,offset=0)=>{ctx.beginPath();ctx.moveTo(A[0]+offset,A[1]);ctx.bezierCurveTo(C1[0]+offset,C1[1],C2[0]+offset,C2[1],B[0]+offset,B[1]);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()};
  stroke(shade(hue+e.owner*137.508,38,19,.91),r*1.38);stroke(shade(hue+e.owner*137.508+15,40,43,.85),r*.82);stroke(shade(hue+e.owner*137.508+5,36,78,.49),Math.max(.3,r*.17),-r*.18);
 }
 }
 if(!this.skeleton&&now.length>1){const degrees=new Map();for(const e of run.edges)if(e.born<=age){degrees.set(e.a,(degrees.get(e.a)||0)+1);degrees.set(e.b,(degrees.get(e.b)||0)+1);}for(const n of now){if((degrees.get(n.id)||0)!==1||n.id===0)continue;let p=coords[n.id],r=cap(s*.075,.65,3),hh=hue+n.owner*137.508;ctx.fillStyle=shade(hh,45,25,.86);ctx.beginPath();ctx.ellipse(p[0],p[1],r,r*.65,(n.id*2.39)%6.28,0,Math.PI*2);ctx.fill();}}
 if(now.length===1){let p=coords[0],rad=Math.max(4,Math.min(13,s*.18)),g=ctx.createRadialGradient(p[0]-rad*.3,p[1]-rad*.4,0,p[0],p[1],rad);g.addColorStop(0,'#f5f5eb');g.addColorStop(.5,'#a6b2a2');g.addColorStop(1,'#29382c');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p[0],p[1],rad,0,Math.PI*2);ctx.fill();}
 if(this.skeleton){ctx.fillStyle='#22362e';for(const n of now){let p=coords[n.id];ctx.beginPath();ctx.arc(p[0],p[1],Math.max(.65,Math.min(2,s*.045)),0,Math.PI*2);ctx.fill();}}
 }
}
