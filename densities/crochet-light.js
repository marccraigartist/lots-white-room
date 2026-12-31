/* Lighting only. Does not change LOTS, stitches, mesh nodes or bindings. */
window.CrochetLight=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function centre(nodes){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],n=0;
  for(const p of nodes){if(!p||p.length<3||!p.every(Number.isFinite))continue;n++;for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}
  return n?{position:lo.map((v,j)=>(v+hi[j])/2),radius:Math.max(.5,Math.hypot(...hi.map((v,j)=>v-lo[j]))*.33)}:null;
 }
 function strength(p,lamp,r){return 1/(1+1.25*((p[0]-lamp[0])**2+(p[1]-lamp[1])**2+(p[2]-lamp[2])**2)/(r*r))}
 function yarn(t){const c=(a,b)=>Math.round(a+(b-a)*clamp(t,0,1));return 'rgb('+c(117,255)+','+c(82,234)+','+c(51,181)+')'}
 function background(ctx,W,H,x,y,r,dim=1,reveal=1){const v=(a,b)=>Math.round(a+(b-a)*reveal);ctx.fillStyle='rgb('+v(255,22)+','+v(255,19)+','+v(255,18)+')';ctx.fillRect(0,0,W,H);ctx.save();ctx.globalAlpha=dim*reveal;r=clamp(r,15,Math.max(W,H)*2.5);
  let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,214,148,.53)');g.addColorStop(.24,'rgba(237,170,96,.30)');g.addColorStop(.65,'rgba(166,100,51,.09)');g.addColorStop(1,'rgba(75,34,8,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();
 }
 function bulb(ctx,x,y,r,dim=1,reveal=1){r=Math.max(2,r);ctx.save();ctx.globalAlpha=reveal;ctx.translate(x,y);ctx.scale(r,r);
  // A warm glass A-shape, socket and visible luminous core, anchored at the 3D centre.
  let halo=ctx.createRadialGradient(0,.03,.10,0,.03,3.15);halo.addColorStop(0,'rgba(255,235,166,.86)');halo.addColorStop(.26,'rgba(255,198,104,.34)');halo.addColorStop(.55,'rgba(255,164,66,.09)');halo.addColorStop(1,'rgba(255,133,20,0)');ctx.globalAlpha=dim*reveal;ctx.fillStyle=halo;ctx.fillRect(-3.2,-3.2,6.4,6.4);ctx.globalAlpha=reveal;
  ctx.beginPath();ctx.moveTo(-.38,-.74);ctx.bezierCurveTo(-.42,-.42,-.94,-.19,-.98,.30);ctx.bezierCurveTo(-1.1,1.55,1.1,1.55,.98,.30);ctx.bezierCurveTo(.94,-.19,.42,-.42,.38,-.74);ctx.closePath();
  let glass=ctx.createRadialGradient(-.18,.33,.04,0,.52,1.03);const warm=(a,b)=>Math.round(a+(b-a)*dim);glass.addColorStop(0,'rgb('+warm(151,255)+','+warm(145,254)+','+warm(134,248)+')');glass.addColorStop(.58,'rgb('+warm(121,255)+','+warm(116,245)+','+warm(108,203)+')');glass.addColorStop(.87,'rgb('+warm(91,255)+','+warm(87,226)+','+warm(79,162)+')');glass.addColorStop(1,'rgb('+warm(72,238)+','+warm(69,181)+','+warm(63,110)+')');ctx.fillStyle=glass;ctx.fill();ctx.lineWidth=.025;ctx.strokeStyle='rgba(255,249,222,.9)';ctx.stroke();
  let metal=ctx.createLinearGradient(-.43,0,.43,0);metal.addColorStop(0,'#56473b');metal.addColorStop(.34,'#b9a58b');metal.addColorStop(.55,'#d3c2a8');metal.addColorStop(1,'#4e4035');ctx.fillStyle=metal;ctx.fillRect(-.43,-1.18,.86,.48);ctx.strokeStyle='#4c4036';ctx.lineWidth=.043;for(let j=0;j<4;j++){ctx.beginPath();ctx.moveTo(-.43,-1.14+j*.115);ctx.lineTo(.43,-1.1+j*.115);ctx.stroke()}
  ctx.fillStyle='#42352f';ctx.fillRect(-.28,-1.27,.56,.10);ctx.restore();
 }
 // Locate the broader body of an elongated form, not the centre of its overall bounding box.
 function focus(nodes,hint=null){
  if(!nodes.length)return null;let avg=[0,0,0],n=nodes.length;
  for(let p of nodes)for(let j=0;j<3;j++)avg[j]+=p[j]/n;
  let cv=Array.from({length:3},()=>[0,0,0]);for(let p of nodes){let d=p.map((v,j)=>v-avg[j]);for(let j=0;j<3;j++)for(let k=0;k<3;k++)cv[j][k]+=d[j]*d[k]/n}
  let ax=[1,.371,.127];for(let k=0;k<12;k++){let v=cv.map(a=>a.reduce((s,x,j)=>s+x*ax[j],0)),l=Math.hypot(...v);if(l<1e-12)break;ax=v.map(x=>x/l)}
  let al=Math.hypot(...ax)||1;ax=ax.map(x=>x/al);let dot=p=>p.reduce((s,x,j)=>s+(x-avg[j])*ax[j],0),lo=Infinity,hi=-Infinity;
  let ts=nodes.map(p=>{let t=dot(p);lo=Math.min(lo,t);hi=Math.max(hi,t);return t});
  let count=24,span=Math.max(.0001,hi-lo),bins=Array.from({length:count},()=>[]);ts.forEach((t,i)=>bins[Math.min(count-1,Math.floor(count*(t-lo)/span))].push(i));
  function candidate(k){let ids=[];for(let j=Math.max(0,k-1);j<=Math.min(count-1,k+1);j++)for(let id of bins[j])ids.push(id);if(!ids.length)return null;
   let centre=[0,0,0],l=[Infinity,Infinity,Infinity],h=[-Infinity,-Infinity,-Infinity];for(let i of ids){let p=nodes[i];for(let j=0;j<3;j++){centre[j]+=p[j]/ids.length;l[j]=Math.min(l[j],p[j]);h[j]=Math.max(h[j],p[j])}}
   let spread=0,wide=0;for(let i of ids){let d=nodes[i].map((x,j)=>x-centre[j]),t=d.reduce((v,x,j)=>v+x*ax[j],0),r2=Math.max(0,d.reduce((v,x)=>v+x*x,0)-t*t);spread+=r2;wide=Math.max(wide,r2)}
   let rms=Math.sqrt(spread/ids.length),r=Math.max(.15,rms,Math.sqrt(wide)*.65),position=centre.map((x,j)=>(x+(l[j]+h[j])/2)*.5);
   return {position,radius:Math.max(.25,r*1.5),bulbRadius:Math.max(.08,r*.24),score:Math.pow(Math.max(.015,rms),1.7)*Math.sqrt(ids.length),ids};
  }
  let best=null;if(hint){let k=Math.max(0,Math.min(count-1,Math.floor(count*(dot(hint)-lo)/span)));best=candidate(k)}
  if(!best)for(let k=0;k<count;k++){let c=candidate(k);if(c&&(!best||c.score>best.score))best=c}
  if(!best){let c=centre(nodes);return {...c,bulbRadius:c.radius*.18}}return {position:best.position,radius:best.radius,bulbRadius:best.bulbRadius};
 }
 // The receiver is a camera-facing plane behind the light and stitch geometry.
 // Each sampled centreline is projected by a ray from the bulb. Width grows
 // with ray magnification; soft edges approximate a finite luminous source.
 function wall(ctx,W,H,x,y,dim=1,reveal=1){
  const v=(a,b)=>Math.round(a+(b-a)*reveal);
  ctx.fillStyle='rgb('+v(255,49)+','+v(255,33)+','+v(255,23)+')';ctx.fillRect(0,0,W,H);
  const r=Math.hypot(W,H)*.80,g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba(255,229,177,.98)');g.addColorStop(.26,'rgba(247,207,149,.93)');g.addColorStop(.60,'rgba(202,139,74,.62)');g.addColorStop(1,'rgba(110,64,31,0)');
  ctx.save();ctx.globalAlpha=dim*reveal;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();
 }
 const blend=(a,b,t=.5)=>a.map((x,i)=>x+(b[i]-x)*t);
 const offset=(p,x,y)=>[p[0]+x,p[1]+y,p[2]];
 // Reconstruct the displayed yarn centreline, including the rounded crown and
 // parent connections. z is interpolated along each control polygon; this is
 // the same orthographic stitch-layout surrogate, not measured yarn geometry.
 function paths(o,scale,emit,detail=true){
  const {a,l,rr,parent,parent2}=o;if(o.kind==='contact'){emit(a,offset(blend(a,parent),0,Math.max(1,o.width*.6)),parent);return}
  if(!detail||o.kind==='fine'){emit(l,a);emit(a,rr);emit(rr,parent2);emit(parent2,parent);emit(parent,l);return}
  let single=o.kind==='single',f=single?.20:.14,ex=(a[0]-parent[0])*f,ey=(a[1]-parent[1])*f;
  if(single){
   emit(l,offset(l,ex,ey),offset(rr,ex,ey),rr);
   emit(rr,blend(rr,parent2,.45),parent2);
   emit(parent2,offset(blend(parent,parent2),-ex*.25,-ey*.25),parent);
   emit(parent,blend(l,parent,.45),l);
  }else{
   let lx=rr[0]-l[0],ly=rr[1]-l[1],ln=Math.hypot(lx,ly)||1,shoulder=Math.min(o.span*.13,ln*.28),bx=lx/ln*shoulder,by=ly/ln*shoulder;
   emit(l,offset(blend(l,a),ex,ey),a);emit(a,offset(blend(a,rr),ex,ey),rr);
   emit(rr,offset(blend(rr,parent2,.45),bx,by),parent2);
   emit(parent2,offset(blend(parent,parent2),-ex*.25,-ey*.25),parent);
   emit(parent,offset(blend(l,parent,.45),-bx,-by),l);
  }
  if(single||(scale>4&&o.span>4)){
   emit(l,offset(a,-ex,-ey),rr);
   emit(a,offset(blend(a,parent2),Math.max(.85,Math.min(3.7,scale*.16))*.3,0),parent2);
  }
 }
 let shadowCanvas=null;
 function shadows(ctx,shapes,lamp,scale,W,H,radius,dim=1,reveal=1,reach=1){
  if(!shapes.length||dim<=0||reveal<=0)return;
  let far=0;for(const o of shapes)for(const p of [o.a,o.l,o.rr,o.parent,o.parent2])if(p&&Number.isFinite(p[2]))far=Math.max(far,lamp[2]-p[2]);
  if(far<=1e-8)return;
  const plane=Math.max(far*1.025,radius*.74)*(1+.55*clamp(reach,.15,2.8)),near=Math.max(radius*.025,plane*.009,1e-6);
  const step=Math.max(1,Math.ceil(shapes.length/16000)),detail=shapes.length<=18000,groups=Array.from({length:7},()=>[]);
  function cast(p){let d=lamp[2]-p[2],t=plane/d;return [lamp[0]+(p[0]-lamp[0])*t,lamp[1]+(p[1]-lamp[1])*t,t]}
  function segment(a,b,width){
   let da=lamp[2]-a[2],db=lamp[2]-b[2];if(da<near&&db<near)return;
   if(da<near)a=blend(a,b,(near-da)/(db-da));else if(db<near)b=blend(b,a,(near-db)/(da-db));
   a=cast(a);b=cast(b);if(!a.every(Number.isFinite)||!b.every(Number.isFinite))return;
   const m=16;
   if(Math.max(a[0],b[0])<-m||Math.min(a[0],b[0])>W+m||Math.max(a[1],b[1])<-m||Math.min(a[1],b[1])>H+m)return;
   const w=clamp(width*Math.sqrt(a[2]*b[2])*.76,.65,10),bin=Math.min(6,Math.max(0,Math.floor(Math.log2(w/.65)*1.48)));
   groups[bin].push(a[0],a[1],b[0],b[1]);
  }
  for(let i=0;i<shapes.length;i++){let o=shapes[i];if(i%step!==0&&o.kind!=='contact')continue;let width=o.width??clamp(scale*.12,.6,3.4);
   paths(o,scale,(...p)=>{if(p.length===2){segment(p[0],p[1],width);return}
    let prev=p[0],n=p.length===4?7:4;
    for(let j=1;j<=n;j++){let t=j/n,u=1-t,q=p[0].map((_,k)=>p.length===3?u*u*p[0][k]+2*u*t*p[1][k]+t*t*p[2][k]:u*u*u*p[0][k]+3*u*u*t*p[1][k]+3*u*t*t*p[2][k]+t*t*t*p[3][k]);segment(prev,q,width);prev=q}
   },detail);
  }
  // A single union mask represents blocked rays; overlapping stitches do not
  // multiply darkness. The soft edge approximates the bulb's finite size.
  if(!shadowCanvas&&typeof document!=='undefined'&&document.createElement)shadowCanvas=document.createElement('canvas');
  if(shadowCanvas){
   const mw=Math.max(1,Math.round(W)),mh=Math.max(1,Math.round(H));if(shadowCanvas.width!==mw||shadowCanvas.height!==mh){shadowCanvas.width=mw;shadowCanvas.height=mh}
   const m=shadowCanvas.getContext('2d');m.clearRect(0,0,mw,mh);m.lineCap='round';m.lineJoin='round';m.strokeStyle='#29190f';
   for(let i=0;i<groups.length;i++){const g=groups[i];if(!g.length)continue;m.beginPath();for(let j=0;j<g.length;j+=4){m.moveTo(g[j],g[j+1]);m.lineTo(g[j+2],g[j+3])}m.lineWidth=.74*Math.pow(2,(i+.5)/1.48);m.stroke()}
   ctx.save();ctx.globalAlpha=.78*dim*reveal;ctx.shadowColor='rgba(41,25,15,.48)';ctx.shadowBlur=clamp(3.5*reach,2,9);ctx.drawImage(shadowCanvas,0,0,W,H);ctx.restore();
  }else{
   // Headless/minimal canvas fallback.
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(41,25,15,'+(.78*dim*reveal)+')';
   for(let i=0;i<groups.length;i++){const g=groups[i];if(!g.length)continue;ctx.beginPath();for(let j=0;j<g.length;j+=4){ctx.moveTo(g[j],g[j+1]);ctx.lineTo(g[j+2],g[j+3])}ctx.lineWidth=.74*Math.pow(2,(i+.5)/1.48);ctx.stroke()}ctx.restore();
  }
 }
 return {centre,strength,yarn,background,wall,bulb,focus,shadows,paths,clamp};
})();