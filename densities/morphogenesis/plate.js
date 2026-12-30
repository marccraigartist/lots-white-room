'use strict';
/* The data are a deforming lattice graph and triangulated laminae. This painter is
   a procedural optical model: no texture images or stock botanical silhouettes. */
class LivingPlate {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.yaw=.6;this.pitch=.11;this.zoom=1;this.panX=this.panY=0;this.center=[0,0];this.scale=1;this.reset=true;this.ink=false;this.skeleton=false;this.rot=false;}
 resize(){let r=this.canvas.getBoundingClientRect();this.w=Math.max(1,r.width);this.h=Math.max(1,r.height);this.dpr=Math.min(2,typeof devicePixelRatio!=='undefined'?devicePixelRatio:1);this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr);this.reset=true;}
 fit(){this.zoom=1;this.panX=this.panY=0;this.reset=true;}
 add(a,b,k=1){return a.map((x,i)=>x+b[i]*k);}
 mix(a,b,k){return a.map((x,i)=>x+(b[i]-x)*k);}
 mul(a,k){return a.map(x=>x*k);}
 unit(a){return this.mul(a,1/(Math.hypot(...a)||1))}
 cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
 dot(a,b){return a.reduce((s,x,i)=>s+x*b[i],0)}
 clamp(x,a,b){return Math.max(a,Math.min(b,x))}
 smooth(x){x=this.clamp(x,0,1);return x*x*(3-2*x)}
 rot3(p){const c=Math.cos(this.yaw),s=Math.sin(this.yaw),C=Math.cos(this.pitch),S=Math.sin(this.pitch),x=p[0]*c+p[2]*s,z=p[2]*c-p[0]*s;return [x,-p[1]*C+z*S,p[1]*S+z*C]}
 map(p){let s=this.scale*this.zoom;return [this.w*.5+(p[0]-this.center[0])*s+this.panX,this.h*.5+(p[1]-this.center[1])*s+this.panY,p[2]]}
 P(p){return this.map(this.rot3(p));}
 color(h,s,l,a=1){if(this.ink){s=3;h=40;l=l*.82+7;}return 'hsla('+((h%360+360)%360).toFixed(1)+','+this.clamp(s,0,100).toFixed(1)+'%,'+this.clamp(l,0,100).toFixed(1)+'%,'+this.clamp(a,0,1).toFixed(3)+')'}
 path(arr,close=false){let x=this.ctx;x.beginPath();x.moveTo(arr[0][0],arr[0][1]);for(let j=1;j<arr.length-1;j++){let p=arr[j],q=arr[j+1];x.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);}x.lineTo(arr.at(-1)[0],arr.at(-1)[1]);if(close)x.closePath();}
 leafpoint(s,t,u){let pet=s.radial?.025:.12+.07*(s.pigment%7)/6,ts=this.clamp((t-pet)/(1-pet),0,1),B=Math.sin(Math.PI*ts),w=s.width*s.g*(.18+.82*s.open)*Math.pow(Math.max(0,B),s.point),fr=1+s.ruffle*Math.sin(t*Math.PI*2*s.lobes+s.phase+u*.51);
  let len=s.len*s.g*(.32+.68*s.open),tw=s.twist*(t-.1)+.16*Math.sin(t*Math.PI*3+s.phase),off=w*u*fr*(1+s.asym*u),f=s.fold*(1-s.open*.67),curl=s.curl+(.65*(1-s.open)),long=len*t;
  // Unfurl from a curved bud, with differential lateral growth and asymmetry.
  const dx=off*Math.cos(tw),dy=off*Math.sin(tw)+w*(u*u*f+.13*s.ruffle*Math.sin(t*19+u*4))+len*curl*t*t*.6;
  return this.add(this.add(this.add(s.base,s.d,long),s.u,dx+len*.11*s.asym*B),s.normal,dy)
 }
 leaf(s){const N=Math.max(12,Math.min(32,Math.round(s.rows)*2));let left=[],right=[],mid=[];for(let i=0;i<=N;i++){let t=i/N;left.push(this.rot3(this.leafpoint(s,t,-1)));right.push(this.rot3(this.leafpoint(s,t,1)));mid.push(this.rot3(this.leafpoint(s,t,0)));}let depth=mid.reduce((z,v)=>z+v[2],0)/mid.length,normal=this.rot3(s.normal),lit=.5+.4*Math.abs(this.dot(normal,this.unit([-.48,-.65,.58])));return {kind:'sheet',s,left,right,mid,depth,lit,points:left.concat(right)}}
 stem(a,b,n,r0,r1){let p=this.rot3(a),q=this.rot3(b),t=this.rot3(n.d),d=this.add(b,a,-1),len=Math.hypot(...d),prev=n.parentDir||n.d,m0=this.add(a,prev,len*.44),m1=this.add(b,n.d,-len*.38);return {kind:'stem',p,q,c1:this.rot3(m0),c2:this.rot3(m1),r0,r1,n,depth:(p[2]+q[2])*.5,points:[p,q]}}
 bezier(p,c1,c2,q,t){let u=1-t;return p.map((v,i)=>u*u*u*v+3*u*u*t*c1[i]+3*u*t*t*c2[i]+t*t*t*q[i])}
 drawStem(o){const x=this.ctx,p=this.map(o.p),q=this.map(o.q),c1=this.map(o.c1),c2=this.map(o.c2),s=this.scale*this.zoom,n=o.n,r0=Math.max(.23,o.r0*s),r1=Math.max(.22,o.r1*s),dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy)||1,ux=-dy/len,uy=dx/len;
  if(this.skeleton){x.beginPath();x.moveTo(...p.slice(0,2));x.lineTo(...q.slice(0,2));x.strokeStyle='rgba(25,38,29,.73)';x.lineWidth=.85;x.stroke();return;}
  const N=10,A=[],B=[],C=[];for(let k=0;k<=N;k++){const t=k/N,pt=this.bezier(p,c1,c2,q,t),f=this.bezier(p,c1,c2,q,Math.min(1,t+.01)),b=this.bezier(p,c1,c2,q,Math.max(0,t-.01)),v=this.unit([f[0]-b[0],f[1]-b[1]]),w=(r0+(r1-r0)*t)*(1+.027*Math.sin(n.phase*2+t*12)),nn=[-v[1],v[0]];if(k===0){pt[0]-=v[0]*r0*.40;pt[1]-=v[1]*r0*.40;}if(k===N){pt[0]+=v[0]*r1*.38;pt[1]+=v[1]*r1*.38;}A.push([pt[0]+nn[0]*w,pt[1]+nn[1]*w]);B.push([pt[0]-nn[0]*w,pt[1]-nn[1]*w]);C.push(pt);}
  const age=n.age||0,wood=this.clamp((o.r0-.065)*4,0,1),hue=n.root?35:88-wood*42,sat=n.root?31:36-wood*10,L=n.root?30:33+wood*2,mid=C[3],r=Math.max(r0,r1),g=x.createLinearGradient(mid[0]-ux*r,mid[1]-uy*r,mid[0]+ux*r+.001,mid[1]+uy*r+.001);
  g.addColorStop(0,this.color(hue,sat,L-13));g.addColorStop(.20,this.color(hue,sat,L-3));g.addColorStop(.46,this.color(hue+5,sat*.82,L+14));g.addColorStop(.62,this.color(hue,sat,L+7));g.addColorStop(.90,this.color(hue-4,sat,L-9));g.addColorStop(1,this.color(hue,sat,L-14));const outline=A.concat(B.reverse());x.beginPath();x.moveTo(outline[0][0],outline[0][1]);for(let j=1;j<outline.length;j++)x.lineTo(outline[j][0],outline[j][1]);x.closePath();x.fillStyle=g;x.fill();
  if(r>1.2){x.save();x.clip();for(let i=0;i<Math.min(7,Math.floor(r*1.5));i++){let f=(i+.5)/(Math.min(7,Math.floor(r*1.5))+1),pts=C.map((pt,k)=>[pt[0]+ux*(2*f-1)*(r0+(r1-r0)*k/N)+Math.sin(n.phase+k*.8+i*2.1)*.16,pt[1]+uy*(2*f-1)*(r0+(r1-r0)*k/N)]);this.path(pts);x.strokeStyle=i%2?this.color(hue,24,L-19,.35):this.color(hue,22,L+21,.29);x.lineWidth=.35+Math.min(.45,r*.023);x.stroke();}x.restore();}
  // Taper and texture, not tubular uniform lines.
 }
 drawLeaf(o){const ctx=this.ctx,l=o.left.map(p=>this.map(p)),r=o.right.map(p=>this.map(p)),m=o.mid.map(p=>this.map(p)),s=o.s,edges=l.concat(r.slice().reverse()),mid=Math.floor(l.length/2),hw=s.width*s.g*(.18+.82*s.open)*this.scale*this.zoom;if(hw<.17)return;
  if(this.skeleton){const rows=Math.max(2,Math.floor(s.rows)),cols=6;ctx.strokeStyle='rgba(32,51,35,.28)';ctx.lineWidth=.62;for(let k=0;k<rows;k++)for(let j=0;j<cols;j++){let a=this.P(this.leafpoint(s,k/rows,-1+2*j/cols)),b=this.P(this.leafpoint(s,(k+1)/rows,-1+2*j/cols)),c=this.P(this.leafpoint(s,(k+1)/rows,-1+2*(j+1)/cols)),d=this.P(this.leafpoint(s,k/rows,-1+2*(j+1)/cols));ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.lineTo(a[0],a[1]);ctx.lineTo(d[0],d[1]);ctx.lineTo(c[0],c[1]);ctx.stroke();}return;}
  let health=s.health,h=s.hue*health+39*(1-health),sat=(s.radial?37+((s.pigment*37)%30):40+((s.pigment*19)%19))*Math.max(.35,health),light=(s.radial?38+o.lit*22:17+o.lit*23)+(o.depthTone||0);
  if(s.radial&&s.hue>65&&s.hue<155){sat*=.42;light+=14}if(s.radial&&s.pigment%7===0){sat*=.27;light+=17}light+= (1-health)*15;
  let gx=l[mid][0],gy=l[mid][1],hx=r[mid][0],hy=r[mid][1],grad=ctx.createLinearGradient(gx,gy,hx+.001,hy+.001);
  grad.addColorStop(0,this.color(h,sat*.72,light-9));grad.addColorStop(.17,this.color(h+4,sat,light+6));grad.addColorStop(.39,this.color(h+6,sat,light+13));grad.addColorStop(.49,this.color(h-6,sat*.65,light+17));grad.addColorStop(.55,this.color(h,sat,light-4));grad.addColorStop(.76,this.color(h+3,sat*.96,light+5));grad.addColorStop(1,this.color(h-5,sat*.76,light-7));
  if(!s.radial&&hw>2){const pet=this.P(this.leafpoint(s,.19,0));ctx.beginPath();ctx.moveTo(m[0][0],m[0][1]);ctx.quadraticCurveTo((m[0][0]+pet[0])*.5,(m[0][1]+pet[1])*.5,pet[0],pet[1]);ctx.strokeStyle=this.color(h-9,sat*.60,light+4,.90);ctx.lineWidth=Math.max(.48,Math.min(2.8,hw*.06));ctx.lineCap='round';ctx.stroke();}this.path(edges,true);ctx.fillStyle=grad;ctx.fill();ctx.save();ctx.clip();
  const b=m[0],t=m.at(-1),long=ctx.createLinearGradient(b[0],b[1],t[0]+.001,t[1]+.001);long.addColorStop(0,this.color(h+7,sat,light-16,.48));long.addColorStop(.23,this.color(h-8,sat,light+10,.09));long.addColorStop(.75,this.color(h+12,sat*.7,light+16,.13));long.addColorStop(1,this.color(h+18,sat*.6,light+24,.28));ctx.fillStyle=long;ctx.fillRect(0,0,this.w,this.h);if(hw>9){for(let j=0;j<3;j++){const t=.22+j*.24,p=this.P(this.leafpoint(s,t,Math.sin(s.phase+j*2.1)*.55)),radius=Math.max(2,hw*(.32+j*.10));let shade=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],radius);shade.addColorStop(0,this.color(h+(j%2?8:-12),sat*.9,light+(j%2?13:-13),.16));shade.addColorStop(1,this.color(h,sat,light,0));ctx.fillStyle=shade;ctx.fillRect(p[0]-radius,p[1]-radius,radius*2,radius*2);}}
  // Delicate translucent veins following the same curved membrane.
  this.path(m);ctx.strokeStyle=this.color(h-7,sat*.57,light+19,.58);ctx.lineWidth=Math.max(.36,Math.min(2,hw*.052));ctx.lineCap='round';ctx.stroke();
  if(hw>1.8){
   const ribs=hw>9?s.veins:Math.min(6,s.veins);for(let k=1;k<=ribs;k++){const t0=.05+k*.80/(ribs+1);for(let side of [-1,1]){let t1=Math.min(.98,t0+.12+.05*Math.sin(k*1.7+s.phase)),t2=Math.min(.99,t0+.20+.04*Math.sin(k*1.2));let a=this.P(this.leafpoint(s,t0,0)),b=this.P(this.leafpoint(s,t1,side*.59)),c=this.P(this.leafpoint(s,t2,side*.98));ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo(b[0],b[1],c[0],c[1]);ctx.lineWidth=Math.max(.25,Math.min(.95,hw*.024));ctx.strokeStyle=this.color(h+6,sat*.5,light+17,.43);ctx.stroke();
    if(hw>6){for(let j=1;j<=2;j++){let d=this.P(this.leafpoint(s,t1+j*.017,side*(.39+j*.14))),e=this.P(this.leafpoint(s,Math.min(.99,t1+.07+j*.02),side*(.77+j*.07)));ctx.beginPath();ctx.moveTo(d[0],d[1]);ctx.quadraticCurveTo((d[0]+e[0])/2,(d[1]+e[1])/2,e[0],e[1]);ctx.strokeStyle=this.color(h+9,sat*.4,light+22,.28);ctx.lineWidth=.32;ctx.stroke();}}
   }}
   // Pore and pigment flecks: deterministic, local to the tissue coordinates.
   if(hw>7){let count=Math.min(70,Math.round(hw*1.8));for(let k=0;k<count;k++){let u=(Math.sin(s.id*7.31+k*43.79)*43758.5453)%1;u=u-Math.floor(u);let v=(Math.sin(s.id*13.31+k*17.57)*41758.5453)%1;v=v-Math.floor(v);let p=this.P(this.leafpoint(s,.08+.84*u,(v-.5)*1.82));ctx.fillStyle=this.color(h+7,sat*.5,light+(k%2?16:-15),.19);ctx.beginPath();ctx.arc(p[0],p[1],.31+(k%3)*.10,0,Math.PI*2);ctx.fill();}}
  }
  ctx.restore();this.path(edges,true);ctx.strokeStyle=this.color(h-9,sat*.68,light-15,.58);ctx.lineWidth=Math.max(.35,Math.min(.85,hw*.028));ctx.stroke();
 }
 seed(){const x=this.ctx,p=this.P([0,0,0]),r=Math.max(1.8,Math.min(9,this.scale*this.zoom*.17)),g=x.createRadialGradient(p[0]-r*.33,p[1]-r*.29,0,p[0],p[1],r);g.addColorStop(0,'#c7b18a');g.addColorStop(.55,'#857151');g.addColorStop(1,'#493b2c');x.fillStyle=g;x.beginPath();x.ellipse(p[0],p[1],r*.72,r,.4,0,Math.PI*2);x.fill();}
 render(run,age,instant=false){
  const x=this.ctx;x.setTransform(this.dpr,0,0,this.dpr,0,0);x.fillStyle='#fff';x.fillRect(0,0,this.w,this.h);if(!run)return;let r0=Math.max(0,Math.min(run.frames.length-1,Math.floor(age))),r1=Math.min(run.frames.length-1,r0+1),t=this.smooth(age-r0),f0=run.frames[r0],f1=run.frames[r1],layers=[],visible=[],state=[],children=new Set(run.nodes.slice(0,f1.nodes.length).filter(n=>n.parent>=0).map(n=>n.parent));
  for(let i=0;i<f1.nodes.length;i++){let n=run.nodes[i],a=f0.nodes[i],b=f1.nodes[i];if(!a&&t<.012)continue;let len=a?a[0]+(b[0]-a[0])*t:b[0]*t,rad=a?a[1]+(b[1]-a[1])*t:b[1]*Math.max(.1,t),d=a?this.unit(this.mix(a.slice(2),b.slice(2),t)):b.slice(2),parent=state[n.parent],p=parent?this.add(parent.p,d,len):[0,0,0];state[i]={p,d,rad};if(!parent)continue;let layer=this.stem(parent.p,p,{...n,d,age:age-n.born,parentDir:parent.d},n.parent===0?Math.min(parent.rad,rad*(n.root?1.8:2.15)):n.axis===run.nodes[n.parent].axis?parent.rad:Math.min(parent.rad,rad*1.45),children.has(i)?rad:rad*.30);layers.push(layer);visible.push(...layer.points)}
  for(let g of run.grafts){if(g.born>age||!state[g.a]||!state[g.b])continue;let a=state[g.a].p,b=state[g.b].p,d=this.unit(this.add(b,a,-1)),n={root:run.nodes[g.a].root,phase:g.a*.84,d,parentDir:d,age:age-g.born};layers.push(this.stem(a,b,n,g.radius,g.radius*.94));}
  for(let i=0;i<f1.sheets.length;i++){let m=run.sheets[i],a=f0.sheets[i],b=f1.sheets[i],parent=state[m.parent];if(!parent||(!a&&t<.016))continue;let z=a?this.mix(a,b,t):b.slice(),g=this.smooth((a?z[1]:z[1]*t)/m.maxRows);if(z[4]<.035||g<.005)continue;let s={...m,base:parent.p,open:z[0],rows:z[1],curl:z[2],fold:z[3],health:z[4],g};let layer=this.leaf(s);layers.push(layer);visible.push(...layer.points)}
  visible.push(this.rot3([0,0,0]));let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(let p of visible){minX=Math.min(minX,p[0]);minY=Math.min(minY,p[1]);maxX=Math.max(maxX,p[0]);maxY=Math.max(maxY,p[1]);}let target=[(minX+maxX)/2,(minY+maxY)/2],sc=Math.min(this.w*.91/Math.max(1.9,maxX-minX+.55),this.h*.91/Math.max(2,maxY-minY+.6));let rate=this.reset||instant?1:.085;this.center=this.mix(this.center,target,rate);this.scale+=(sc-this.scale)*rate;this.reset=false;
  layers.sort((a,b)=>a.depth-b.depth);let lo=layers[0]?.depth||0,hi=layers.at(-1)?.depth||1;for(let o of layers){o.depthTone=-5+8*(o.depth-lo)/Math.max(.01,hi-lo);}for(let o of layers){if(o.kind==='stem')this.drawStem(o);else this.drawLeaf(o);}if(age<5||layers.length===0)this.seed();
 }
}
