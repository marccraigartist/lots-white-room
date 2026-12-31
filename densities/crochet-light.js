/* Lighting only. Does not change LOTS, stitches, mesh nodes or bindings. */
window.CrochetLight=(()=>{
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function centre(nodes){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],n=0;
  for(const p of nodes){if(!p||p.length<3||!p.every(Number.isFinite))continue;n++;for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}
  return n?{position:lo.map((v,j)=>(v+hi[j])/2),radius:Math.max(.5,Math.hypot(...hi.map((v,j)=>v-lo[j]))*.33)}:null;
 }
 function strength(p,lamp,r){return 1/(1+1.25*((p[0]-lamp[0])**2+(p[1]-lamp[1])**2+(p[2]-lamp[2])**2)/(r*r))}
 function yarn(t){const c=(a,b)=>Math.round(a+(b-a)*clamp(t,0,1));return 'rgb('+c(117,255)+','+c(82,234)+','+c(51,181)+')'}
 function background(ctx,W,H,x,y,r){ctx.fillStyle='#161312';ctx.fillRect(0,0,W,H);r=clamp(r,15,Math.max(W,H)*2.5);
  let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(249,189,111,.28)');g.addColorStop(.24,'rgba(224,145,65,.17)');g.addColorStop(.65,'rgba(136,72,28,.056)');g.addColorStop(1,'rgba(75,34,8,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 }
 function bulb(ctx,x,y,r){r=Math.max(2,r);ctx.save();ctx.translate(x,y);ctx.scale(r,r);
  // A warm glass A-shape, socket and visible luminous core, anchored at the 3D centre.
  let halo=ctx.createRadialGradient(0,.03,.10,0,.03,3.15);halo.addColorStop(0,'rgba(255,235,166,.86)');halo.addColorStop(.26,'rgba(255,198,104,.34)');halo.addColorStop(.55,'rgba(255,164,66,.09)');halo.addColorStop(1,'rgba(255,133,20,0)');ctx.fillStyle=halo;ctx.fillRect(-3.2,-3.2,6.4,6.4);
  ctx.beginPath();ctx.moveTo(-.38,-.74);ctx.bezierCurveTo(-.42,-.42,-.94,-.19,-.98,.30);ctx.bezierCurveTo(-1.1,1.55,1.1,1.55,.98,.30);ctx.bezierCurveTo(.94,-.19,.42,-.42,.38,-.74);ctx.closePath();
  let glass=ctx.createRadialGradient(-.18,.33,.04,0,.52,1.03);glass.addColorStop(0,'#fffef8');glass.addColorStop(.58,'#fff5cb');glass.addColorStop(.87,'#ffe2a2');glass.addColorStop(1,'#eeb56e');ctx.fillStyle=glass;ctx.fill();ctx.lineWidth=.025;ctx.strokeStyle='rgba(255,249,222,.9)';ctx.stroke();
  let metal=ctx.createLinearGradient(-.43,0,.43,0);metal.addColorStop(0,'#56473b');metal.addColorStop(.34,'#b9a58b');metal.addColorStop(.55,'#d3c2a8');metal.addColorStop(1,'#4e4035');ctx.fillStyle=metal;ctx.fillRect(-.43,-1.18,.86,.48);ctx.strokeStyle='#4c4036';ctx.lineWidth=.043;for(let j=0;j<4;j++){ctx.beginPath();ctx.moveTo(-.43,-1.14+j*.115);ctx.lineTo(.43,-1.1+j*.115);ctx.stroke()}
  ctx.fillStyle='#42352f';ctx.fillRect(-.28,-1.27,.56,.10);ctx.restore();
 }
 return {centre,strength,yarn,background,bulb,clamp};
})();