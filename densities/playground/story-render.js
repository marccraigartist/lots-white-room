(function(G){
'use strict';
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),shade=(c,k)=>'rgb('+rgb(c).map(v=>Math.round(Math.min(255,Math.max(0,v*k)))).join(',')+')';
const vec=(a,b)=>b.map((v,i)=>v-a[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function draw(ctx,mesh,W,H,cam){
 if(!mesh?.lines.length&&!mesh?.faces.length)return;
 const yaw=cam.yaw,pitch=Math.max(.08,Math.min(1.3,cam.pitch)),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const p0=p=>{let x=p[0]*cy-p[2]*sy,z=p[0]*sy+p[2]*cy;return[x,z*sp-p[1]*cp,z*cp+p[1]*sp]};
 const bounds=cam.boundsMesh||mesh;const all=[...bounds.faces.flatMap(f=>f.p),...bounds.lines.flatMap(e=>[e.a,e.b])].map(p0);let lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];for(let p of all)for(let i=0;i<2;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}
 const base=Math.min(W*.83/Math.max(.2,hi[0]-lo[0]),H*.76/Math.max(.2,hi[1]-lo[1]))*cam.zoom,center=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2];
 const tr=p=>{let q=p0(p);return[W/2+cam.pan[0]+(q[0]-center[0])*base,H/2+cam.pan[1]+(q[1]-center[1])*base,q[2]]};
 let faces=mesh.faces.map(f=>{let q=f.p.map(tr),d=q.reduce((s,p)=>s+p[2],0)/q.length,n=cross(vec(f.p[0],f.p[1]),vec(f.p[0],f.p[2])),nlen=Math.hypot(...n)||1;
 // Two-sided illustrative material shading.
 let l=Math.abs((-.35*n[0]+.88*n[1]-.30*n[2])/nlen);return {type:'face',p:q,depth:d,c:shade(f.c,.78+.26*l),tag:f.tag}});
 let lines=mesh.lines.map(l=>{let a=tr(l.a),b=tr(l.b);return {type:'line',a,b,c:l.c,depth:(a[2]+b[2])/2,w:Math.max(.55,l.r*2*base),tag:l.tag}});
 const page=cam.night?'#14231d':'#f5f5ec';
 ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=1;
 function paintFace(f){ctx.beginPath();ctx.moveTo(f.p[0][0],f.p[0][1]);for(let i=1;i<f.p.length;i++)ctx.lineTo(f.p[i][0],f.p[i][1]);ctx.closePath();ctx.fillStyle=f.c;ctx.fill();if(f.tag!=='ground'){ctx.strokeStyle='#263c3936';ctx.lineWidth=.55;ctx.stroke()}}
 function line(a,b,c,w,alpha=1){ctx.globalAlpha=alpha;ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.globalAlpha=1}
 for(let f of faces.filter(f=>f.tag==='ground').sort((a,b)=>a.depth-b.depth))paintFace(f);
 // Coherent soft ground shadows, separate from the generated structural model.
 for(let l of mesh.lines){let a=tr([l.a[0]+.32*l.a[1],0,l.a[2]-.28*l.a[1]]),b=tr([l.b[0]+.32*l.b[1],0,l.b[2]-.28*l.b[1]]);line(a,b,cam.night?'#000':'#3b5142',Math.max(1.1,l.r*base*2),.09)}
 let elements=faces.filter(f=>f.tag!=='ground').concat(lines).sort((a,b)=>a.depth-b.depth);
 for(let e of elements)if(e.type==='face')paintFace(e);else{line(e.a,e.b,shade(e.c,.73),e.w+.7);line(e.a,e.b,e.c,e.w);if(e.w>2.4)line([e.a[0]-.15*e.w,e.a[1]-.15*e.w],[e.b[0]-.15*e.w,e.b[1]-.15*e.w],shade(e.c,1.38),Math.max(.5,e.w*.22),.40)}
 ctx.globalAlpha=1;
}
G.ShadowStoryRender={draw};
})(globalThis);
