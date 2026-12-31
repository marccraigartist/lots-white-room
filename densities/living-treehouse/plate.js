'use strict';
/* Living braided triangular tissue; geometry generated from shared ring vertices.
   Every ring connects to its parent through a two-triangle strip. The material is identical
   in all twelve bodies and in the grafts. No images, stock silhouettes or leaf cutouts. */
class WeavePlate {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.yaw=.62;this.pitch=.18;this.zoom=1;this.panX=this.panY=0;this.center=[0,0];this.scale=1;this.reset=true;this.ink=false;this.skeleton=false;this.treehouse=false;this.houseInterior=false;this.houseFocus=-1;this.isolate=-1;this.joinMarks=false;}
 resize(){let r=this.canvas.getBoundingClientRect(),d=Math.min(2,typeof devicePixelRatio==='undefined'?1:devicePixelRatio||1);this.w=Math.max(1,r.width);this.h=Math.max(1,r.height);this.dpr=d;this.canvas.width=Math.round(this.w*d);this.canvas.height=Math.round(this.h*d);this.reset=true;}
 fit(){this.zoom=1;this.panX=this.panY=0;this.reset=true}
 clamp(x,a,b){return Math.max(a,Math.min(b,x))}
 add(a,b,k=1){return a.map((v,i)=>v+k*b[i])}
 mul(a,k){return a.map(v=>v*k)}
 mix(a,b,k){return a.map((v,i)=>v+(b[i]-v)*k)}
 dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0)}
 cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
 unit(a){return this.mul(a,1/(Math.hypot(...a)||1))}
 ease(x){x=this.clamp(x,0,1);return x*x*(3-2*x)}
 rotate(p){let c=Math.cos(this.yaw),s=Math.sin(this.yaw),C=Math.cos(this.pitch),S=Math.sin(this.pitch),x=p[0]*c+p[2]*s,z=p[2]*c-p[0]*s;return [x,-p[1]*C+z*S,p[1]*S+z*C]}
 hsl(h,s,l,a=1){if(this.ink){h=42;s=3;l=l*.84+5;}return 'hsla('+((h%360+360)%360).toFixed(1)+','+this.clamp(s,0,100).toFixed(1)+'%,'+this.clamp(l,0,100).toFixed(1)+'%,'+a.toFixed(3)+')'}
 pose(a,run,age){return this.mix(a.start,a.end,this.ease((age-run.soloRounds)/Math.max(1,run.joinEnd-run.soloRounds)))}
 createRing(n,center,progress,age,N,taper=1){const radius=this.ease(Math.max(0,age-n.born)/4.5),growth=(.30+.70*radius)*progress,pts=[],world=[];let ph=n.phase*.14,wr=n.w*growth*taper,hr=n.h*growth*taper;
  for(let j=0;j<N;j++){let z=j*2*Math.PI/N+ph,wave=1+.11*Math.sin(z*3+n.phase)+.07*Math.cos(z*5+n.id*.77),p=this.add(this.add(center,n.u,Math.cos(z)*wr*wave),n.v,Math.sin(z)*hr*wave);p=this.add(p,n.d,.05*Math.min(wr,hr)*Math.sin(z*3+n.phase));world.push(p);pts.push(this.rotate(p));}
  return {n,center,pts,world,wr,hr,cp:this.rotate(center)};
 }
 curve(a,b,c,d,t){let u=1-t;return a.map((v,i)=>v*u*u*u+b[i]*3*u*u*t+c[i]*3*u*t*t+d[i]*t*t*t)}
 geometry(run,age){
 let visible=[],geo=[],tubes=[],N=run.N,inc=this.clamp(age,0,run.rounds+2),owners=run.agents;
 let children=new Map();const child=(id,born)=>children.set(id,Math.min(children.get(id)??Infinity,born));for(const e of run.links)child(e.a,e.born);for(const g of run.grafts){child(g.a,g.born);child(g.b,g.born);}
 for(const n of run.rings){if(n.born>inc||(this.isolate>=0&&n.owner!==this.isolate))continue;let parent=geo[n.parent],center=n.space>=0?this.add(n.p,this.pose(owners[n.space],run,inc)):n.p.slice(),k=n.parent<0?1:this.ease(inc-n.born+.05);if(parent)center=this.mix(parent.center,center,k);let g=this.createRing(n,center,Math.max(.01,k),inc,N,n.parent<0?1:.13+.87*this.ease((inc-(children.get(n.id)??Infinity)+.65)/1.2));geo[n.id]=g;visible.push(...g.pts);}
 for(const e of run.links){if(e.born>inc)continue;let a=geo[e.a],b=geo[e.b];if(a&&b)tubes.push({a,b,e,mat:b.n});}
 // A contact uses the same triangular rings and actual endpoints. Intermediate graft rings
 // grow along a curved path. Their end vertices are the existing tissue's vertices.
 for(const g of run.grafts){if(g.born>inc)continue;let a=geo[g.a],b=geo[g.b];if(!a||!b)continue;let P=a.center,Q=b.center,dd=this.add(Q,P,-1),len=Math.hypot(...dd),d=this.unit(dd),up=this.unit(this.cross(d,Math.abs(d[1])>.92?[1,0,0]:[0,1,0])),bend=this.mul(up,Math.min(.65,len*.23)*g.fold),C1=this.add(this.add(P,dd,.28),bend),C2=this.add(this.add(P,dd,.72),bend,-.62),prev=a,steps=g.segments,f=this.ease((inc-g.born+.05)/1.15);
  for(let i=1;i<=steps;i++){let t=i/steps;if(t>f+.00001)break;let n;if(i===steps)n=b;else{let p=this.curve(P,C1,C2,Q,t),q=this.curve(P,C1,C2,Q,Math.min(1,t+.008)),q0=this.curve(P,C1,C2,Q,Math.max(0,t-.008)),v=this.unit(this.add(q,q0,-1)),u=this.unit(this.add(prev.n.u,v,-this.dot(prev.n.u,v)));if(Math.hypot(...u)<.01)u=up;let w=g.thick*(.75+.4*Math.sin(t*Math.PI)),gn={id:900000+g.id*100+i,owner:g.owner,space:-1,d:v,u,v:this.unit(this.cross(v,u)),w,h:w*.82,phase:g.phase+t*2,form:'graft',density:.92,hue:(a.n.hue+b.n.hue)/2,born:g.born};n=this.createRing(gn,p,1,inc+5,N);visible.push(...n.pts);}
   tubes.push({a:prev,b:n,e:{kind:'binding',id:100000+g.id*100+i},mat:{...n.n,hue:(a.n.hue+b.n.hue)/2}});prev=n;}
 }
 return {visible,geo,tubes,N,inc};
 }
 render(run,age,instant=false){
 const x=this.ctx,W=this.w,H=this.h;if(!W||!H)return;x.setTransform(this.dpr,0,0,this.dpr,0,0);x.fillStyle='#fff';x.fillRect(0,0,W,H);if(!run)return;
 const geom=this.geometry(run,age),{visible,geo,tubes,N,inc}=geom;const house=this.treehouse?Treehouse.make(this,run,age,geom):null;
 if(house)for(const f of house.faces)for(const p of f.p)visible.push(this.rotate(p));
 if(!visible.length)return;let lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];for(const p of visible){lo[0]=Math.min(lo[0],p[0]);lo[1]=Math.min(lo[1],p[1]);hi[0]=Math.max(hi[0],p[0]);hi[1]=Math.max(hi[1],p[1]);}
 let tar=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2],sc=Math.min(W*.92/Math.max(2,hi[0]-lo[0]+1.15),H*.92/Math.max(2,hi[1]-lo[1]+1.15));let focus=house&&this.houseFocus>=0?house.rooms.find(r=>r.owner===this.houseFocus):null;if(focus){let p=this.rotate(this.add(focus.c,[0,1,0],.32));tar=p.slice(0,2);sc=Math.min(W,H)*.72/(focus.radius*3.1+.6);}let k=this.reset||instant?1:.11;this.center=this.mix(this.center,tar,k);this.scale+=(sc-this.scale)*k;this.reset=false;const s=this.scale*this.zoom,screen=p=>[W/2+(p[0]-this.center[0])*s+this.panX,H/2+(p[1]-this.center[1])*s+this.panY,p[2]];
 let geomap=new Map();const make=(g)=>{if(geomap.has(g))return geomap.get(g);let out={p:g.pts.map(screen),c:screen(g.cp),g};geomap.set(g,out);return out};
 const jobs=[],ray=this.unit([-.63,-.55,.59]);let detail=tubes.length>800&&s<20?2:1;
 for(const t of tubes){let a=make(t.a),b=make(t.b),h=this.treehouse?(t.mat.form==='rhizome'||Math.abs(t.a.n.w)<.40?32+6*Math.sin(t.a.n.id*.17):67+14*Math.sin(t.a.n.id*.046)):(t.a.n.hue+t.b.n.hue)/2,rad=(t.a.wr+t.b.wr+t.a.hr+t.b.hr)*.25,thick=this.clamp(s*(.016+rad*.085),.35,4.0),weaveAlpha=t.mat.density??.8;
  for(let j=0;j<N;j++){
   let k=(j+1)%N,p=a.p[j],q=b.p[j],r=b.p[k],z=a.p[k],normal=this.unit(this.add(this.add(a.g.pts[j],a.g.cp,-1),this.add(b.g.pts[k],b.g.cp,-1))),front=normal[2]>0,light=this.clamp(.43+.55*this.dot(normal,ray),.04,.98),area=Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))+Math.abs((z[0]-p[0])*(r[1]-p[1])-(z[1]-p[1])*(r[0]-p[0]));if(!Number.isFinite(area))continue;
   if(Math.max(p[0],q[0],r[0],z[0])<-10||Math.min(p[0],q[0],r[0],z[0])>W+10||Math.max(p[1],q[1],r[1],z[1])<-10||Math.min(p[1],q[1],r[1],z[1])>H+10)continue;
   let dep=(p[2]+q[2]+r[2]+z[2])*.25,alpha=this.skeleton?0:this.treehouse?(this.houseInterior?.20:.87):this.clamp(.39+(weaveAlpha-.55)*.72+(rad<.17?.23:0),.22,.91);jobs.push({p,q,r,z,dep,front,light,h,thick,alpha,area,j,stride:detail,kind:t.e.kind});
  }
 }
 if(house){for(const f of house.faces){let a=f.p.map(p=>this.rotate(p)),p=a.map(screen);const normal=this.unit(this.cross(this.add(a[1],a[0],-1),this.add(a[2],a[0],-1))),lit=this.clamp(.56+.42*Math.abs(this.dot(normal,ray))+.09*Math.max(0,-normal[1]),.44,1.12);jobs.push({arch:true,p,dep:(a[0][2]+a[1][2]+a[2][2])/3,light:lit,color:f.color,kind:f.kind});}}
 jobs.sort((a,b)=>a.dep-b.dep);x.lineCap='round';x.lineJoin='round';
 const cord=(p,q,m,wide,h,light,alpha=1)=>{if(Math.hypot(q[0]-p[0],q[1]-p[1])<.12)return;x.beginPath();x.moveTo(p[0],p[1]);x.quadraticCurveTo(m[0],m[1],q[0],q[1]);if(this.skeleton){x.lineWidth=.57;x.strokeStyle=this.hsl(h,12,28,.48);x.stroke();return;}let l=10+light*43,sat=48-light*12;x.lineWidth=wide*1.58;x.strokeStyle=this.hsl(h-10,sat,l-10,alpha*.9);x.stroke();x.lineWidth=Math.max(.28,wide*.84);x.strokeStyle=this.hsl(h+6,sat*.76,l+15,alpha);x.stroke();if(wide>1.05){x.lineWidth=wide*.23;x.strokeStyle=this.hsl(h+10,sat*.44,l+37,alpha*.91);x.stroke();}};
 for(const o of jobs){if(o.arch){const [a,b,c]=o.p;let color=o.color.map(v=>Math.round(this.clamp(v*o.light,0,255)));if(this.ink){let n=Math.round(.3*color[0]+.5*color[1]+.2*color[2]);color=[n,n,n];}x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineTo(c[0],c[1]);x.closePath();x.fillStyle='rgb('+color.join(',')+')';x.fill();x.lineWidth=.35;x.strokeStyle=x.fillStyle;x.stroke();continue;}let {p,q,r,z,light,h,thick,alpha}=o;
  if(!this.skeleton&&o.area>.55){x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.lineTo(r[0],r[1]);x.lineTo(z[0],z[1]);x.closePath();x.fillStyle=this.hsl(h,35,14+light*44,alpha*(o.front?1:.26));x.fill();}
  // Each diamond is two connected triangles. Swollen strands meet at shared vertices.
  // Slight bowing makes a first-order 3-D surface read as continuous living fibres.
  if(o.stride===2&&!o.front&&o.j%2===1&&!this.skeleton)continue;
  if(this.treehouse&&o.j%2===1&&!o.front)continue;
  let m=this.mix(p,q,.5),diag=this.mix(p,r,.5),ringmid=this.mix(q,r,.5),u=this.mix(q,z,.5);
  const tilt=(q[0]-p[0])*.13,tilty=(q[1]-p[1])*.13,op=(o.front?1:.66)*(this.treehouse&&this.houseInterior?.22:1);
  cord(p,q,[m[0]-tilty,m[1]+tilt],thick,h,light,op);
  cord(q,r,[ringmid[0]+tilty*.54,ringmid[1]-tilt*.54],thick*.81,h+7,light,op);
  cord(p,r,[diag[0]+tilty,diag[1]-tilt],thick*.72,h-3,light,op);
 }
 // The seed ring itself is continuous woven material until new tissue emerges.
 for(let a of run.agents){let g=geo[a.root];if(!g)continue;if(inc<2.5){let pts=g.pts.map(screen),p=screen(g.cp),w=Math.max(1.1,s*.036);for(let j=0;j<N;j++)cord(pts[j],pts[(j+1)%N],this.mix(pts[j],pts[(j+1)%N],.5),w,86,.62);}}
 if(focus&&this.houseInterior){let p=screen(this.rotate(this.add(focus.c,[0,1,0],focus.h*.65)));x.font="600 13px system-ui";x.textAlign="center";let w=x.measureText(focus.name).width+18;x.fillStyle="rgba(255,255,255,.92)";x.fillRect(p[0]-w/2,p[1]-14,w,21);x.fillStyle="#263025";x.fillText(focus.name,p[0],p[1]);}
 if(this.joinMarks){x.fillStyle='#16251b';x.strokeStyle='white';for(let g of run.grafts){if(g.born+1>inc||!geo[g.a]||!geo[g.b])continue;let p=screen(geo[g.a].cp);x.beginPath();x.arc(p[0],p[1],3.4,0,Math.PI*2);x.fill();x.lineWidth=1.2;x.stroke();}}
 if(inc<=run.soloRounds&&this.isolate<0){x.font='10px system-ui,sans-serif';x.textAlign='center';x.fillStyle='#7b8176';for(let a of run.agents){let g=geo[a.root];if(g){let p=screen(g.cp);x.fillText('LOT '+String(a.lot).padStart(2,'0'),p[0],p[1]+13)}}}
 }
}
