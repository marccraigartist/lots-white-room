(function(G){
'use strict';
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),shade=(c,k)=>'rgb('+rgb(c).map(v=>Math.round(Math.min(255,Math.max(0,v*k)))).join(',')+')',cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]);
function camera(points,W,H,cam){
 const cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 const turn=p=>{let x=p[0]*cy-p[2]*sy,z=p[0]*sy+p[2]*cy;return [x,z*sp-p[1]*cp,z*cp+p[1]*sp]};
 let lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];for(let p of points){let q=turn(p);for(let i=0;i<2;i++){lo[i]=Math.min(lo[i],q[i]);hi[i]=Math.max(hi[i],q[i])}}
 if(!points.length){lo=[-1,-1];hi=[1,1]}
 let scale=Math.min(W*.84/Math.max(.18,hi[0]-lo[0]),H*.75/Math.max(.18,hi[1]-lo[1]))*cam.zoom,center=lo.map((v,i)=>(v+hi[i])/2);
 const map=p=>{let q=turn(p);return[W/2+cam.pan[0]+(q[0]-center[0])*scale,H*.48+cam.pan[1]+(q[1]-center[1])*scale,q[2]]};return {map,scale};
}
function render(ctx,body,graph,fr,W,H,opts){
 const F=G.FaithfulPlay,src=opts.points||graph.vertices.map(p=>F.project(p,fr)),{map,scale}=camera(src,W,H,opts),ground=body?.ground??0,night=opts.night;
 ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=1;
 function line(a,b,c,w,alpha=1){ctx.globalAlpha=alpha;ctx.strokeStyle=c;ctx.lineWidth=Math.max(.5,w);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.globalAlpha=1}
 function dot(a,r,c){ctx.beginPath();ctx.fillStyle=c;ctx.arc(a[0],a[1],r,0,Math.PI*2);ctx.fill()}
 function trace(color,width,alpha=1,axisColors=false){const e=opts.traceEdges||graph.edges;for(let l of e){let a=map(F.project(l.a,fr)),b=map(F.project(l.b,fr));let col=axisColors?(['#527f72','#bc8650','#7896a0','#c05d9c'][(l.axis??l.a.findIndex((v,i)=>v!==l.b[i]))]||color):color;line(a,b,col,width,alpha)}}
 if(opts.mode==='shadow'){trace(night?'#d8eee0':'#243d36',Math.max(.8,Math.min(2.3,scale*.018)),.88);if(opts.port)dot(map(F.project(opts.port,fr)),4,'#e3a54f');return}
 if(opts.mode==='rotation'){trace(night?'#d8eee0':'#243d36',Math.max(.8,Math.min(1.9,scale*.015)),.80,true);return}
 if(!body)return;let shown=opts.reveal??1,focus=opts.mode==='park'?(opts.focus||'all'):'all',meshes=[body.core];if(shown>0)meshes.push(body.skin);if(opts.supports&&shown>=.9)meshes.push(body.supports);
 // A soft light shadow on a separately proposed ground datum, not part of the 4D construct.
 
 const elements=[];for(let m of meshes){let isSkin=m===body.skin;
  for(let l of m.lines){if(focus!=='all'&&isSkin&&l.tag!==focus)continue;let fresh=opts.revealSection===undefined||l.sectionIndex===opts.revealSection,progress=fresh?shown:1;if(isSkin&&progress<l.decisionStep)continue;let a=map(l.a),b=map(l.b);let op=isSkin?1:focus!=='all'&&l.tag==='core'&&l.role!==focus?.17:1;elements.push({type:'line',a,b,c:!isSkin&&fresh&&progress<l.decisionStep?F.C.core:l.c,tag:l.tag,w:l.r*2*scale,d:(a[2]+b[2])/2,opacity:op})}
  for(let f of m.faces){if(focus!=='all'&&isSkin&&f.tag!==focus)continue;let fresh=opts.revealSection===undefined||f.sectionIndex===opts.revealSection,progress=fresh?shown:1;if(isSkin&&progress<f.decisionStep)continue;let q=f.p.map(map),n=cross(sub(f.p[1],f.p[0]),sub(f.p[2],f.p[0])),k=Math.abs((-.35*n[0]+.88*n[1]-.3*n[2])/(Math.hypot(...n)||1));elements.push({type:'face',p:q,c:shade(f.c,.80+.28*k),d:q.reduce((s,p)=>s+p[2],0)/q.length,opacity:1})}
 }
 elements.sort((a,b)=>a.d-b.d);
 for(let e of elements){if(e.type==='face'){ctx.globalAlpha=e.opacity;ctx.beginPath();ctx.moveTo(e.p[0][0],e.p[0][1]);for(let j=1;j<e.p.length;j++)ctx.lineTo(e.p[j][0],e.p[j][1]);ctx.closePath();ctx.fillStyle=e.c;ctx.fill();ctx.strokeStyle=night?'#a7beac66':'#243d3640';ctx.lineWidth=.45;ctx.stroke();ctx.globalAlpha=1}else{let w=Math.max(.65,e.w*(e.tag==='core'?.45+.55*shown:1));line(e.a,e.b,shade(e.c,.62),w+Math.min(1.1,w*.25),e.opacity);line(e.a,e.b,e.c,w,e.opacity);if(w>2.6)line([e.a[0]-w*.15,e.a[1]-w*.14],[e.b[0]-w*.15,e.b[1]-w*.14],shade(e.c,1.4),Math.max(.6,w*.2),e.opacity*.55)}}
 if(opts.mode==='overlay'){trace('#e738a5',Math.max(.9,Math.min(2.8,scale*.020)),.98)}
 if(opts.port)dot(map(F.project(opts.port,fr)),5,'#f0b54f');
}
G.FaithfulRender={camera,render};
})(globalThis);
