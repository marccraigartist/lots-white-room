/* Microscope-style rendering. All positions, sizes, split phases and cell deaths come from life.js.
   Optical textures, nucleus appearance and lighting are illustrative. */
'use strict';
class Microscope {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.w=1;this.h=1;this.dpr=1;this.zoom=1;this.camX=0;this.camY=0;this.camScale=1;this.userX=0;this.userY=0;this.color=false;this.particles=new Map();this.grain=this.makeGrain();this.reset=true;}
 makeGrain(){const c=document.createElement('canvas');c.width=c.height=192;const x=c.getContext('2d'),data=x.createImageData(c.width,c.height);let s=0x98e4259;for(let i=0;i<data.data.length;i+=4){s=(Math.imul(s,1664525)+1013904223)>>>0;const v=s>>>24;data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=Math.round(9+Math.abs(v-127)*.075);}x.putImageData(data,0,0);return c;}
 resize(){const box=this.canvas.getBoundingClientRect();this.w=Math.max(1,box.width);this.h=Math.max(1,box.height);this.dpr=Math.min(2,devicePixelRatio||1);this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr);this.reset=true;}
 rnd(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};}
 granules(c){if(this.particles.has(c.id))return this.particles.get(c.id);let rng=this.rnd((c.id+100)*98357+c.texture*517),p=[];for(let i=0;i<75;i++){const a=rng()*Math.PI*2,rad=Math.sqrt(rng())*.99;p.push([Math.cos(a)*rad,Math.sin(a)*rad,.012+.043*rng()**2,rng(),rng()*6.28]);}this.particles.set(c.id,p);return p;}
 silhouette(ctx,c,phase,time,r,death){
  const pts=[],N=90,pol=c.polarity||.1,lobes=c.lobes||3,rough=c.shape||.1,shrink=death?Math.max(.56,1-death*.024):1;
  const d=phase*phase*(3-2*phase),offset=c.texture*.042+c.id*.89;
  for(let i=0;i<N;i++){const t=i/N*Math.PI*2,cs=Math.cos(t),sn=Math.sin(t),p=1+rough*.41*Math.sin(t*lobes+time*.11+offset)+rough*.24*Math.cos(t*(lobes+2)-time*.075+offset*2)+.018*Math.sin(t*13+offset+time*.20)+(death?.045*Math.sin(t*9+offset):0);
   const polar=1+pol*.16*cs;let x=r*cs*p*polar*(1+.56*d)*shrink,y=r*sn*p*(1-.90*d*Math.exp(-cs*cs/.115))*(1-.12*d)*shrink;
   // A local pressure-dependent flattening and native polarity; no preset animal form.
   y*=1-c.stress*.13;pts.push([x,y]);}
  const path=new Path2D();for(let i=0;i<N;i++){const q=pts[i],n=pts[(i+1)%N],mid=[(q[0]+n[0])/2,(q[1]+n[1])/2];if(!i){const prev=pts[N-1];path.moveTo((prev[0]+q[0])/2,(prev[1]+q[1])/2);}path.quadraticCurveTo(q[0],q[1],mid[0],mid[1]);}path.closePath();return path;
 }
 drawCell(c,time){
  const ctx=this.ctx,scale=this.camScale*this.zoom,r=Math.sqrt(c.mass)*.82*scale,death=c.death??0,isDead=c.death!==null;
  if(r<.5||death>22)return;
  const x=this.w/2+(c.x-this.camX)*scale+this.userX,y=this.h/2+(c.y-this.camY)*scale+this.userY;
  if(x+r*2<0||x-r*2>this.w||y+r*2<0||y-r*2>this.h)return;
  const opacity=isDead?Math.max(0,1-death/23):1;
  const angle=c.angle,phase=isDead?0:c.phase;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=opacity;
  const path=this.silhouette(ctx,c,phase,time,r,death);
  // Phase-contrast halo and paired refracting edges.
  ctx.lineJoin='round';ctx.lineWidth=Math.max(2,r*.17);ctx.strokeStyle='rgba(250,249,239,.54)';ctx.shadowColor='rgba(27,27,25,.24)';ctx.shadowBlur=Math.max(1,r*.105);ctx.stroke(path);ctx.shadowBlur=0;
  let fill=ctx.createRadialGradient(-r*.24,-r*.34,r*.06,r*.09,r*.12,r*(1.2+phase*.44));
  const shade=Math.round(169+32*c.energy),deep=Math.round(91+39*c.energy),hue=c.lineage===0?166:39;
  fill.addColorStop(0,this.color?'hsla('+hue+',26%,79%,.88)':'rgba(228,227,219,.93)');
  fill.addColorStop(.29,this.color?'hsla('+hue+',23%,66%,.85)':'rgba('+shade+','+(shade-1)+','+(shade-5)+',.91)');
  fill.addColorStop(.72,isDead?'rgba(99,98,92,.9)':'rgba(145,146,139,.76)');
  fill.addColorStop(1,'rgba('+deep+','+deep+','+(deep-4)+',.8)');
  ctx.fillStyle=fill;ctx.fill(path);
  ctx.save();ctx.clip(path);
  const pr=this.granules(c);let t=time*.20+c.id;const deformation=1+phase*.45;
  // Cytoplasmic granules and moving vesicle-like structures, purely optical.
  for(let i=0;i<pr.length;i++){let p=pr[i],gx=(p[0]+.025*Math.sin(t+p[4]))*r*deformation,gy=(p[1]+.025*Math.cos(t*.8+p[4]))*r,g=p[2]*r*(isDead?1.3:1);
   if(g<.42)continue;
   ctx.beginPath();ctx.ellipse(gx,gy,g*(1.2+p[3]*1.5),g*(.65+p[3]*.35),p[4]+t*.06,0,Math.PI*2);ctx.fillStyle=p[3]>.49?'rgba(245,243,232,.28)':'rgba(49,50,46,.28)';ctx.fill();
   if(i%8===0&&r>14){ctx.lineWidth=Math.max(.45,r*.009);ctx.strokeStyle='rgba(68,70,66,.30)';ctx.stroke();}
  }
  // A dividing cell develops two separated nuclei as its membrane constricts.
  const nuclei=phase>.1?2:1;
  for(let n=0;n<nuclei;n++){
   const nX=nuclei===2?(n===0?-1:1)*r*(.10+.65*phase):r*.14*Math.cos(t*.25),nY=nuclei===2?r*.08*Math.sin(t+n):r*.12*Math.sin(t*.18);
   const nr=r*(.31+.035*Math.sin(c.texture))*(nuclei===2?.86+.09*phase:1)*(isDead?.65:1),gr=ctx.createRadialGradient(nX-nr*.31,nY-nr*.3,nr*.07,nX,nY,nr*1.14);
   gr.addColorStop(0,isDead?'#77766e':'rgba(155,156,148,.94)');gr.addColorStop(.32,'rgba(102,104,99,.92)');gr.addColorStop(.78,'rgba(75,78,73,.84)');gr.addColorStop(1,'rgba(52,54,51,.14)');
   ctx.beginPath();ctx.ellipse(nX,nY,nr*(1+.12*Math.sin(c.texture)),nr*.86,.21,0,Math.PI*2);ctx.fillStyle=gr;ctx.fill();ctx.strokeStyle='rgba(217,216,207,.32)';ctx.lineWidth=Math.max(.55,r*.013);ctx.stroke();
   for(let j=0;j<12;j++){const p=pr[(j*3+n*7)%pr.length],a=nr*.74;ctx.beginPath();ctx.arc(nX+p[0]*a,nY+p[1]*a,Math.max(.35,nr*(.045+p[3]*.095)),0,Math.PI*2);ctx.fillStyle=j%3===0?'rgba(203,201,189,.38)':'rgba(33,36,34,.39)';ctx.fill();}
  }
  ctx.restore();
  ctx.strokeStyle='rgba(71,73,66,.70)';ctx.lineWidth=Math.max(.8,r*.045);ctx.stroke(path);ctx.strokeStyle='rgba(247,246,237,.78)';ctx.lineWidth=Math.max(.5,r*.017);ctx.stroke(path);
  // Offset interior rim; the pressure and folding come from the silhouette.
  ctx.save();ctx.scale(.947,.943);ctx.strokeStyle='rgba(250,248,238,.48)';ctx.lineWidth=Math.max(.65,r*.019);ctx.stroke(path);ctx.restore();
  ctx.restore();
 }
 draw(a,b,f,time,immediate=false){
  const ctx=this.ctx;ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
  const bg=ctx.createRadialGradient(this.w*.48,this.h*.45,0,this.w*.5,this.h*.51,Math.max(this.w,this.h)*.66);
  bg.addColorStop(0,'#deded7');bg.addColorStop(.6,'#c8c9c1');bg.addColorStop(1,'#858c86');ctx.fillStyle=bg;ctx.fillRect(0,0,this.w,this.h);
  const next=new Map(b.cells.map(c=>[c.id,c])),interpolated=a.cells.map(c=>{
   const n=next.get(c.id);if(!n)return c;const o={...c};for(const k of ['x','y','mass','energy','angle','shape','polarity','stress','phase'])o[k]=c[k]+(n[k]-c[k])*f;if(c.death!==null&&n.death!==null)o.death=c.death+(n.death-c.death)*f;return o;});
  const visible=interpolated.filter(c=>c.death===null||c.death<18);
  if(visible.length){let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const c of visible){const r=Math.sqrt(c.mass)*.82*(1.2+.6*c.phase);x0=Math.min(x0,c.x-r);x1=Math.max(x1,c.x+r);y0=Math.min(y0,c.y-r);y1=Math.max(y1,c.y+r);}
   const targetX=(x0+x1)/2,targetY=(y0+y1)/2,targetScale=Math.min(this.w*.80/Math.max(4.7,x1-x0),this.h*.77/Math.max(4.4,y1-y0));
   const k=this.reset||immediate?1:.035;this.camX+=(targetX-this.camX)*k;this.camY+=(targetY-this.camY)*k;this.camScale+=(targetScale-this.camScale)*k;this.reset=false;
  }
  // Draw less energetic cells first, then brighter cells. The boundaries remain continuous.
  interpolated.sort((p,q)=>Number(p.death===null)-Number(q.death===null)||p.energy-q.energy);
  for(const cell of interpolated)this.drawCell(cell,time);
  ctx.fillStyle=ctx.createPattern(this.grain,'repeat');ctx.globalAlpha=.25;ctx.fillRect(0,0,this.w,this.h);ctx.globalAlpha=1;
  // Scale marking is in simulated units, not a biological micron claim.
  const length=this.camScale*this.zoom;ctx.strokeStyle='rgba(25,31,29,.65)';ctx.lineWidth=1.3;const sx=this.w-22-length,sy=this.h-23;ctx.beginPath();ctx.moveTo(sx,sy-4);ctx.lineTo(sx,sy);ctx.lineTo(sx+length,sy);ctx.lineTo(sx+length,sy-4);ctx.stroke();ctx.fillStyle='rgba(24,30,28,.73)';ctx.font='10px system-ui';ctx.textAlign='center';ctx.fillText('1 unit',sx+length/2,sy-7);ctx.textAlign='left';
 }
}
