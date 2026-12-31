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
 // Approximate geometric shadows onto a plane behind the object, using actual stitch edges.
 function shadows(ctx,shapes,lamp,scale,W,H,radius,dim=1,reveal=1){
  if(!shapes.length||dim<=0||reveal<=0)return;let plane=radius*1.25,minDepth=radius*.025,step=Math.max(1,Math.ceil(shapes.length/4500));ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(22,14,9,'+(.43*dim*reveal)+')';ctx.lineWidth=Math.max(.65,Math.min(3,scale*.09));ctx.beginPath();
  function cast(p,depth){let d=lamp[2]-depth;if(d<minDepth)return null;let t=plane/d;if(t<1||t>12)return null;let x=lamp[0]+(p[0]-lamp[0])*t,y=lamp[1]+(p[1]-lamp[1])*t;return Math.abs(x-W/2)<W*3&&Math.abs(y-H/2)<H*3?[x,y]:null}
  for(let i=0;i<shapes.length;i+=step){let o=shapes[i],p=[cast(o.l,o.a[2]),cast(o.a,o.a[2]),cast(o.rr,o.a[2]),cast(o.parent2,o.parent2[2]),cast(o.parent,o.parent[2]),cast(o.l,o.a[2])];for(let k=1;k<p.length;k++)if(p[k-1]&&p[k]){ctx.moveTo(...p[k-1]);ctx.lineTo(...p[k])}}
  ctx.stroke();ctx.restore();
 }
 return {centre,strength,yarn,background,bulb,focus,shadows,clamp};
})();