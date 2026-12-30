/* 3-D botanical geometry, rendered as shaded living tissue on a white plate.
   The geometry is evaluated directly from the recorded axial and lamina parameters. */
'use strict';
class BotanicalPlate{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.w=1;this.h=1;this.dpr=1;this.yaw=.41;this.pitch=.09;this.zoom=1;this.panX=0;this.panY=0;this.center=[0,0];this.scale=1;this.reset=true;this.ink=false;this.skeleton=false;this.sun=[-.42,.72,.55];this.layers=[];}
 resize(){const r=this.canvas.getBoundingClientRect();this.w=Math.max(1,r.width);this.h=Math.max(1,r.height);this.dpr=Math.min(2,devicePixelRatio||1);this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr);this.reset=true;}
 fit(){this.zoom=1;this.panX=this.panY=0;this.reset=true;}
 mix(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t);}
 add(a,b,k=1){return a.map((x,i)=>x+k*b[i]);}
 hsl(h,s,l){return 'hsl('+((h%360+360)%360).toFixed(1)+' '+Math.max(0,Math.min(100,s)).toFixed(1)+'% '+Math.max(0,Math.min(100,l)).toFixed(1)+'%)'}
 color(h,s,l){return this.ink?this.hsl(44,3,l*.84+9):this.hsl(h,s,l);}
 project(p){const c=Math.cos(this.yaw),s=Math.sin(this.yaw),C=Math.cos(this.pitch),S=Math.sin(this.pitch);const x=p[0]*c+p[2]*s,z=p[2]*c-p[0]*s;return [x,-p[1]*C+z*S,p[1]*S+z*C];}
 point(s,t,u,g){
  const T=Math.PI*2,b=Math.sin(Math.PI*t),fringe=Math.pow(Math.max(0,b),s.point)*(1+s.ruffle*Math.sin(t*T*s.lobes+s.phase+u*.8)),len=s.length*g,w=s.width*g;
  let x=w*u*fringe*(1+s.asym*u),y=w*fringe*(s.cup*u*u+.12*s.ruffle*Math.sin(t*12+u*4));
  const th=s.twist*(t-.15)+s.ruffle*.16*Math.sin(t*T*2+u);
  const offsetX=x*Math.cos(th)-y*Math.sin(th)+len*.15*s.asym*b;
  const offsetY=x*Math.sin(th)+y*Math.cos(th)+len*s.curvature*t*t*.58;
  return this.add(this.add(this.add(s.base,s.d,t*len),s.u,offsetX),s.v,offsetY);
 }
 leaf(s,g){
  const N=24;let left=[],right=[],mid=[];for(let i=0;i<=N;i++){let t=i/N;left.push(this.project(this.point(s,t,-1,g)));right.push(this.project(this.point(s,t,1,g)));mid.push(this.project(this.point(s,t,0,g)));}
  const depth=mid.reduce((z,v)=>z+v[2],0)/mid.length,normal=this.project(s.v),light=Math.max(.18,Math.min(1,.59+.34*normal[2]+.17*normal[0]));
  return {kind:'leaf',s,g,left,right,mid,depth,light,points:left.concat(right)};
 }
 stem(n,parent,g,w0,w1){const p=this.project(parent.p),q=this.project(this.mix(parent.p,n.p,g)),m=this.project(this.add(this.mix(parent.p,n.p,.5*g),n.bend,g));const a=this.project(this.add(parent.p,parent.d,1)),b=this.project(this.add(this.mix(parent.p,n.p,g),this.mix(parent.d,n.d,g),1));return {kind:'stem',p,q,m,pa:[a[0]-p[0],a[1]-p[1]],qa:[b[0]-q[0],b[1]-q[1]],depth:(p[2]+q[2])*.5,points:[p,q,m],n,w0,w1};}
 path(ctx,arr,closed=false){ctx.beginPath();ctx.moveTo(arr[0][0],arr[0][1]);for(let j=1;j<arr.length-1;j++){const p=arr[j],q=arr[j+1];ctx.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);}const q=arr.at(-1);ctx.lineTo(q[0],q[1]);if(closed)ctx.closePath();}
 map(p){return [this.w/2+(p[0]-this.center[0])*this.scale*this.zoom+this.panX,this.h/2+(p[1]-this.center[1])*this.scale*this.zoom+this.panY,p[2]];}
 drawStem(o){
  const x=this.ctx,p=this.map(o.p),q=this.map(o.q),m=this.map(o.m),s=this.scale*this.zoom,dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy)||1,ux=-dy/n,uy=dx/n,r0=Math.max(.45,o.w0*s),r1=Math.max(.35,o.w1*s);
  if(this.skeleton){x.beginPath();x.moveTo(p[0],p[1]);x.quadraticCurveTo(m[0],m[1],q[0],q[1]);x.strokeStyle='#202923';x.lineWidth=Math.max(.7,Math.min(2.3,r0*.3));x.stroke();return;}
  const hue=o.n.root?42:94,sat=o.n.root?25:34,L=o.n.root?42:32;
  const nor=d=>{const k=Math.hypot(d[0],d[1])||1;return [-d[1]/k,d[0]/k]};const a=nor(o.pa),b=nor(o.qa),c=[(a[0]+b[0])*.5,(a[1]+b[1])*.5],rm=(r0+r1)*.5;
  const pL=[p[0]+a[0]*r0,p[1]+a[1]*r0],pR=[p[0]-a[0]*r0,p[1]-a[1]*r0],qL=[q[0]+b[0]*r1,q[1]+b[1]*r1],qR=[q[0]-b[0]*r1,q[1]-b[1]*r1],mL=[m[0]+c[0]*rm,m[1]+c[1]*rm],mR=[m[0]-c[0]*rm,m[1]-c[1]*rm];
  let gradient=x.createLinearGradient(m[0]-ux*r0,m[1]-uy*r0,m[0]+ux*r0,m[1]+uy*r0);
  gradient.addColorStop(0,this.color(hue,sat,L-9));gradient.addColorStop(.27,this.color(hue,sat,L+6));gradient.addColorStop(.46,this.color(hue,sat-4,L+19));gradient.addColorStop(.72,this.color(hue,sat,L+8));gradient.addColorStop(1,this.color(hue,sat,L-5));
  x.beginPath();x.moveTo(...pL);x.quadraticCurveTo(...mL,...qL);x.lineTo(...qR);x.quadraticCurveTo(...mR,...pR);x.closePath();x.fillStyle=gradient;x.fill();
  // Join adjacent sections at an identical endpoint radius. Stroke only longitudinal boundaries.
  x.beginPath();x.moveTo(...pL);x.quadraticCurveTo(...mL,...qL);x.moveTo(...pR);x.quadraticCurveTo(...mR,...qR);x.strokeStyle=this.color(hue,sat,L-10);x.lineWidth=.45;x.globalAlpha=.40;x.stroke();x.globalAlpha=1;
  if(r0>3){x.beginPath();x.moveTo(p[0]+a[0]*r0*.14,p[1]+a[1]*r0*.14);x.quadraticCurveTo(m[0]+c[0]*rm*.14,m[1]+c[1]*rm*.14,q[0]+b[0]*r1*.14,q[1]+b[1]*r1*.14);x.strokeStyle=this.color(hue,18,L+23);x.lineWidth=Math.max(.35,r0*.05);x.globalAlpha=.4;x.stroke();x.globalAlpha=1;}

 }
 drawLeaf(o){
  if(this.skeleton)return;
  const x=this.ctx,s=o.s,l=o.left.map(p=>this.map(p)),r=o.right.map(p=>this.map(p)),m=o.mid.map(p=>this.map(p)),i=Math.floor(l.length/2),scl=this.scale*this.zoom,hw=s.width*o.g*scl;
  if(hw<.15)return;
  let hue=s.hue,sat=s.radial?41+(s.shade%37):30+(s.shade%22),light=s.radial?53+o.light*22:19+o.light*26;
  if(s.radial&&hue>65&&hue<155)sat*=.72;
  if(this.ink){sat=0;light=s.radial?82:67+o.light*13;}
  const edges=l.concat(r.slice().reverse()),gx=l[i][0],gy=l[i][1];let hx=r[i][0],hy=r[i][1];
  if(Math.hypot(hx-gx,hy-gy)<.05){hx+=.1;}
  let grad=x.createLinearGradient(gx,gy,hx,hy);
  grad.addColorStop(0,this.color(hue,sat*.88,light-16));grad.addColorStop(.19,this.color(hue,sat,light+4));grad.addColorStop(.47,this.color(hue,sat*.82,light+15));grad.addColorStop(.56,this.color(hue,sat,light+1));grad.addColorStop(.82,this.color(hue,sat*.95,light+7));grad.addColorStop(1,this.color(hue,sat*.74,light-8));
  this.path(x,edges,true);x.fillStyle=grad;x.shadowColor='rgba(32,38,25,.12)';x.shadowBlur=Math.min(2,hw*.035);x.fill();x.shadowBlur=0;
  x.save();this.path(x,edges,true);x.clip();
  // Translucency at the expanding tissue edge and colour variation along the axis.
  const b=m[0],t=m.at(-1);let long=x.createLinearGradient(b[0],b[1],t[0]+.001,t[1]+.001);
  long.addColorStop(0,s.radial?'rgba(40,24,40,.30)':'rgba(27,40,18,.28)');long.addColorStop(.33,'rgba(255,255,235,.02)');long.addColorStop(.79,'rgba(255,255,246,.11)');long.addColorStop(1,'rgba(255,255,245,.25)');
  x.fillStyle=long;x.fillRect(0,0,this.w,this.h);
  // Curved primary and secondary veins follow the same lamina coordinates, not screen-space decorations.
  this.path(x,m);x.strokeStyle=this.color(hue,sat*.52,s.radial?light+22:light+17);x.globalAlpha=.66;x.lineWidth=Math.max(.45,Math.min(1.8,hw*.065));x.lineCap='round';x.stroke();x.globalAlpha=1;
  if(hw>2.3){let ribs=hw>13?s.veins:Math.min(5,s.veins);for(let k=1;k<=ribs;k++){let t=.06+k*.79/(ribs+1);for(let side of [-1,1]){
     let a=this.map(this.project(this.point(s,t,0,o.g))),b=this.map(this.project(this.point(s,Math.min(.98,t+.13),side*.55,o.g))),c=this.map(this.project(this.point(s,Math.min(.99,t+.24),side*.97,o.g)));
     x.beginPath();x.moveTo(a[0],a[1]);x.quadraticCurveTo(b[0],b[1],c[0],c[1]);x.strokeStyle=this.color(hue,sat*.48,s.radial?light+20:light+17);x.globalAlpha=.38;x.lineWidth=Math.max(.36,Math.min(.95,hw*.022));x.stroke();
     if(hw>16&&k%2===0){const v=this.map(this.project(this.point(s,Math.min(.97,t+.19),side*.55,o.g))),z=this.map(this.project(this.point(s,Math.min(.99,t+.32),side*.9,o.g)));x.beginPath();x.moveTo(v[0],v[1]);x.quadraticCurveTo((v[0]+z[0])*.5,(v[1]+z[1])*.5,z[0],z[1]);x.globalAlpha=.23;x.lineWidth=.4;x.stroke();}
   }}}
  x.restore();this.path(x,edges,true);x.strokeStyle=this.color(hue,sat*.59,light-17);x.lineWidth=Math.max(.48,Math.min(1.05,hw*.037));x.globalAlpha=.66;x.stroke();x.globalAlpha=1;
 }
 drawSeed(age){const ctx=this.ctx,p=this.map(this.project([0,0,0])),scale=this.scale*this.zoom,r=Math.max(1.5,(.26+.10*Math.sin(Math.min(1,age/10)*Math.PI))*scale);ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(.3);let gr=ctx.createRadialGradient(-r*.25,-r*.3,r*.02,0,0,r);gr.addColorStop(0,this.color(42,35,83));gr.addColorStop(.4,this.color(36,44,59));gr.addColorStop(1,this.color(39,42,30));ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(0,0,r*.73,r*1.07,0,0,Math.PI*2);ctx.fill();ctx.lineWidth=Math.max(.6,r*.05);ctx.strokeStyle=this.color(38,31,33);ctx.stroke();ctx.beginPath();ctx.moveTo(-r*.18,-r*.87);ctx.quadraticCurveTo(r*.43,0,r*.13,r*.83);ctx.lineWidth=Math.max(.5,r*.06);ctx.strokeStyle=this.color(39,32,63);ctx.stroke();ctx.restore();}
 render(run,age,instant=false){
  const x=this.ctx;x.setTransform(this.dpr,0,0,this.dpr,0,0);x.fillStyle='#fff';x.fillRect(0,0,this.w,this.h);if(!run)return;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};const counts=new Float32Array(run.nodes.length),layers=[],visible=[];
  for(let i=run.nodes.length-1;i>=0;i--){const n=run.nodes[i];if(n.born>age)continue;counts[i]+=smooth(age-n.born);if(n.parent>=0)counts[n.parent]+=counts[i];}
  for(const s of run.sheets){if(s.born>=age)continue;counts[s.parent]+=smooth((age-s.born)/s.duration)*.45;}
  for(let i=1;i<run.nodes.length;i++){const n=run.nodes[i],g=smooth(age-n.born);if(!g)continue;const parent=run.nodes[n.parent],root=n.root;
   const radius=j=>(root?.022:.041)+(root?.019:.029)*Math.sqrt(Math.max(0,counts[j]));const w1=radius(i),w0=parent.axis===n.axis&&parent.id!==0?radius(parent.id):w1*1.07;
   const stem=this.stem(n,parent,g,w0,w1);layers.push(stem);visible.push(...stem.points);}
  for(const s of run.sheets){let g=smooth((age-s.born)/s.duration);if(!g)continue;let leaf=this.leaf(s,g);layers.push(leaf);visible.push(...leaf.points);}
  visible.push(this.project([0,0,0]));let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const p of visible){minX=Math.min(minX,p[0]);minY=Math.min(minY,p[1]);maxX=Math.max(maxX,p[0]);maxY=Math.max(maxY,p[1]);}
  const target=[(minX+maxX)/2,(minY+maxY)/2],s=Math.min(this.w*.76/Math.max(1.8,maxX-minX+.7),this.h*.87/Math.max(1.9,maxY-minY+.9));
  const k=this.reset||instant?1:.040;this.center=this.mix(this.center,target,k);this.scale+=(s-this.scale)*k;this.reset=false;
  layers.sort((a,b)=>a.depth-b.depth);for(const layer of layers){if(layer.kind==='stem')this.drawStem(layer);else this.drawLeaf(layer);}this.drawSeed(age);
 }
}
