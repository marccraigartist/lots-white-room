// All points and edges come from the selected recording. Only the camera moves.
export function sculptureViewer(canvas) {
  const ctx = canvas.getContext('2d'), motion = matchMedia('(prefers-reduced-motion: reduce)');
  const {touchAction, cursor} = canvas.style;
  const events = new AbortController(), hands = new Map();
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const on = (elem, name, fn) => elem.addEventListener(name, fn, {signal: events.signal});
  let subject, flat, edges, drawing, box, pitch, yaw, scale, dx, dy, orbit;
  let raf = 0, last = 0, pinch = null, closed = false;
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';

  function bounds(points) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y, r = 0] of points) {
      x0 = Math.min(x0,x-r); x1 = Math.max(x1,x+r);
      y0 = Math.min(y0,y-r); y1 = Math.max(y1,y+r);
    }
    return points.length ? [(x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0] : [120,120,240,240];
  }

  function show(obj, mode) {
    subject = obj;
    flat = mode === '2d';
    if (flat) {
      drawing = new Path2D();
      const p = [...(obj.dots || [])];
      let lineMesh = true;
      for (const d of obj.paths || []) {
        drawing.addPath(new Path2D(d));
        // The current FOAM projection consists of absolute M / L segments.
        if (/[^ML0-9.,+eE\s-]/.test(d)) lineMesh = false;
        const a = d.match(/[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g) || [];
        for (let i = 0; i+1 < a.length; i += 2) p.push([+a[i],+a[i+1]]);
      }
      box = bounds(lineMesh ? p : []);
    } else {
      const pairs = new Map();
      if (obj.primitive !== 'PARTICLES') for (const f of obj.faces || []) {
        for (let k=0; k<f.length; k++) {
          const a=f[k], b=f[(k+1)%f.length];
          if (obj.vertices[a] && obj.vertices[b] && a!==b)
            pairs.set(Math.min(a,b)+':'+Math.max(a,b), [a,b]);
        }
      }
      edges = [...pairs.values()];
    }
    reset();
  }
  function reset() {
    scale=1; dx=dy=0; yaw=-.68; pitch=.52; orbit=true; last=0;
    request();
  }
  function zoom(factor, x=0, y=0) {
    if (!(factor>0)) return;
    const s = clamp(scale*factor, .3, 14);
    dx=x+(dx-x)*s/scale; dy=y+(dy-y)*s/scale;
    scale=s;
    request();
  }
  function request() {
    if (!closed && !raf && subject) raf=requestAnimationFrame(draw);
  }
  function draw(t) {
    raf=0;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h || !subject || closed) return;
    const d=Math.min(3, window.devicePixelRatio || 1, 3900/Math.max(w,h));
    if (canvas.width!==Math.round(w*d)) canvas.width=Math.round(w*d);
    if (canvas.height!==Math.round(h*d)) canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);
    ctx.fillStyle='#fff'; ctx.fillRect(0,0,w,h);
    const fit = ([cx,cy,sx,sy]) => {
      const unit=.84*scale*Math.min(w/Math.max(1e-6,sx),h/Math.max(1e-6,sy));
      ctx.translate(w/2+dx,h/2+dy);
      ctx.scale(unit,unit); ctx.translate(-cx,-cy);
      return unit;
    };
    ctx.lineJoin=ctx.lineCap='round';
    ctx.fillStyle=ctx.strokeStyle='#090909';
    const weight=clamp(Math.min(w,h)/475,.9,1.5)*scale**.3;
    if (flat) {
      ctx.lineWidth=weight/fit(box);
      ctx.stroke(drawing);
      for (const [x,y,r] of subject.dots || []) {
        ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill();
      }
      return;
    }
    if (orbit && !motion.matches && !document.hidden) {
      if (last) yaw+=Math.min(t-last,64)*.00012;
      last=t; request();
    }
    const c=Math.cos(yaw), s=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
    const pts=subject.vertices.map(([x,y,z])=>{
      const v=s*x+c*y;
      return [c*x-s*y,sp*v-cp*z,cp*v+sp*z];
    });
    if (!pts.length) return;
    const span=bounds(pts.map(([x,y])=>[x,y]));
    if (!span[2] && !span[3]) span[2]=span[3]=1;
    const unit=fit(span);
    let front=-Infinity, back=Infinity;
    for (const [,,z] of pts) {front=Math.max(front,z); back=Math.min(back,z)}
    const depth=z=>front===back ? 1 : (z-back)/(front-back);
    const zEdge=([a,b])=>(pts[a][2]+pts[b][2])/2;
    edges.sort((a,b)=>zEdge(a)-zEdge(b));
    for (const e of edges) {
      const [a,b]=e, q=depth(zEdge(e));
      ctx.globalAlpha=.32+.68*q; ctx.lineWidth=(.56+.95*q)*weight/unit;
      ctx.beginPath(); ctx.moveTo(pts[a][0],pts[a][1]); ctx.lineTo(pts[b][0],pts[b][1]); ctx.stroke();
    }
    for (const [x,y,z] of pts) {
      const q=depth(z);
      const r=subject.primitive==='PARTICLES' ? 2.5+3.4*q : .65+.7*q;
      ctx.globalAlpha=.48+.52*q;
      ctx.beginPath(); ctx.arc(x,y,r*weight/unit,0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  const point=e=>[e.clientX,e.clientY];
  function fingers() {
    const [[x,y],[u,v]]=[...hands.values()], r=canvas.getBoundingClientRect();
    return {x:(x+u-r.width)/2-r.left,y:(y+v-r.height)/2-r.top,d:Math.hypot(x-u,y-v)};
  }
  on(canvas,'pointerdown',e=>{
    if (e.button!==0 || hands.size>=2) return;
    hands.set(e.pointerId, point(e)); canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor='grabbing';
    if (hands.size===2) pinch=fingers();
  });
  on(canvas,'pointermove',e=>{
    const prev=hands.get(e.pointerId);
    if (!prev) return;
    orbit=false; hands.set(e.pointerId,point(e));
    const x=e.clientX-prev[0], y=e.clientY-prev[1];
    if (pinch) {
      const now=fingers();
      dx+=now.x-pinch.x; dy+=now.y-pinch.y;
      if (pinch.d>1) zoom(now.d/pinch.d,now.x,now.y);
      pinch=now;
    } else if (flat || e.shiftKey) { dx+=x; dy+=y }
    else { yaw+=x*.011; pitch+=y*.011 }
    request();
  });
  for (const ev of ['pointerup','pointercancel','lostpointercapture']) on(canvas,ev,e=>{
    if (hands.delete(e.pointerId)) pinch=null;
    if (!hands.size) canvas.style.cursor='grab';
  });
  const ro=new ResizeObserver(request);
  ro.observe(canvas);
  on(motion,'change',request); on(document,'visibilitychange',request);
  function destroy() {
    closed=true; cancelAnimationFrame(raf); ro.disconnect(); events.abort(); hands.clear();
    Object.assign(canvas.style,{touchAction,cursor});
  }
  return {show,reset,zoom,destroy};
}
