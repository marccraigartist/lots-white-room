/* Free 3D camera, gesture handling and staged lighting controls.
 No geometry, thread or LOTS decisions are changed. */
window.CrochetCamera=(()=>{
 const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),norm=v=>{let n=Math.hypot(...v)||1;return v.map(x=>x/n)},dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function mul(a,b){let[w,x,y,z]=a,[v,p,q,r]=b;return [w*v-x*p-y*q-z*r,w*p+x*v+y*r-z*q,w*q-x*r+y*v+z*p,w*r+x*q-y*p+z*v]}
 function axis(a,t){let s=Math.sin(t/2);return [Math.cos(t/2),a[0]*s,a[1]*s,a[2]*s]}
 function create(yaw,pitch){let q,zoom,dx,dy,base=0,world=[0,0,0],pivot=world,key=null,dim='',flight=null;
  function initial(){return mul(axis([1,0,0],pitch),axis([0,0,1],yaw))}
  function fit(){q=initial();zoom=1;dx=dy=0;pivot=world;base=0;dim='';flight=null}
  fit();
  function project(p){let [w,x,y,z]=q,[a,b,c]=p,tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);return [a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx]}
  function geometry(points,id){if(key===id)return;key=id;let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],n=0;for(let p of points){if(!p.every(Number.isFinite))continue;n++;for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}world=n?lo.map((x,j)=>(x+hi[j])/2):[0,0,0];pivot=world;base=0;dim='';flight=null}
  function frame(W,H,lo,hi,margin=44){let d=W+':'+H;if(!base||d!==dim){let p=project(world),w=2*Math.max(Math.abs(lo[0]-p[0]),Math.abs(hi[0]-p[0])),h=2*Math.max(Math.abs(lo[1]-p[1]),Math.abs(hi[1]-p[1]));base=Math.max(.001,Math.min((W-margin)/Math.max(2,w+2),(H-margin)/Math.max(2,h+2)));dim=d}return base*zoom}
  function screen(p,W,H,s){let v=project(pivot);return [W/2+dx+(p[0]-v[0])*s,H/2+dy+(p[1]-v[1])*s,p[2]]}
  function ball(x,y,W,H){let r=Math.max(40,Math.min(W,H)*.47),a=(x-W/2)/r,b=(y-H/2)/r,d=a*a+b*b;return norm([a,b,d<=.5?Math.sqrt(1-d):.5/Math.sqrt(d)])}
  function drag(a,b,W,H){let u=ball(a[0],a[1],W,H),v=ball(b[0],b[1],W,H),c=cross(u,v),d=dot(u,v);q=norm(mul(norm([1+d,...c]),q))}
  function spin(t=.012){q=norm(mul(axis([0,1,0],t),q))}
  function twist(t){q=norm(mul(axis([0,0,1],t),q))}
  function transform(f,x,y,u,v,W,H){let z=cl(zoom*f,.055,100),k=z/zoom;dx=u-W/2-k*(x-W/2-dx);dy=v-H/2-k*(y-H/2-dy);zoom=z}
  function focus(p,r,W,H,smooth=false){let z=cl(Math.min(W,H)/(Math.max(.2,r)*3.4*Math.max(.001,base)),.055,100);if(smooth){flight={start:performance.now(),p0:pivot.slice(),p1:p.slice(),z0:zoom,z1:z,x:dx,y:dy};return}flight=null;pivot=p.slice();dx=dy=0;zoom=z}
  function advance(t){if(!flight)return false;let f=flight,x=cl((t-f.start)/1500,0,1),e=x*x*(3-2*x);pivot=f.p0.map((v,j)=>v+(f.p1[j]-v)*e);zoom=f.z0*Math.pow(f.z1/f.z0,e);dx=f.x*(1-e);dy=f.y*(1-e);if(x>=1)flight=null;return true}
  function attach(cv,change,stop,pick){
   let fingers=new Map(),start=null,travel=0;
   const loc=e=>{let b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
   const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
   cv.onpointerdown=e=>{flight=null;stop();cv.setPointerCapture(e.pointerId);let p=loc(e);if(!fingers.size){start=p;travel=0}fingers.set(e.pointerId,p);if(fingers.size>1)travel=999};
   cv.onpointermove=e=>{if(!fingers.has(e.pointerId))return;let p=fingers.get(e.pointerId),v=loc(e),u=[...fingers].find(([k])=>k!==e.pointerId)?.[1];fingers.set(e.pointerId,v);travel+=Math.hypot(p[0]-v[0],p[1]-v[1]);let W=cv.clientWidth,H=cv.clientHeight;
    if(u){let a=mid(p,u),b=mid(v,u),d=Math.hypot(p[0]-u[0],p[1]-u[1]),n=Math.hypot(v[0]-u[0],v[1]-u[1]);transform(n/Math.max(1,d),...a,...b,W,H);twist(Math.atan2(v[1]-u[1],v[0]-u[0])-Math.atan2(p[1]-u[1],p[0]-u[0]))}
    else if(e.shiftKey||e.buttons===2)transform(1,...p,...v,W,H);else drag(p,v,W,H);change();
   };
   cv.onpointerup=e=>{if(fingers.size===1&&travel<7&&start)pick?.(loc(e));fingers.delete(e.pointerId);start=null};
   cv.onpointercancel=cv.onlostpointercapture=e=>{fingers.delete(e.pointerId);start=null};
   cv.onwheel=e=>{e.preventDefault();flight=null;stop();let p=loc(e);if(e.shiftKey)transform(1,...p,p[0]-e.deltaX,p[1]-e.deltaY,cv.clientWidth,cv.clientHeight);else transform(Math.exp(-e.deltaY*.0015),...p,...p,cv.clientWidth,cv.clientHeight);change()};
   cv.oncontextmenu=e=>e.preventDefault();
  }
  return {fit,project,geometry,frame,screen,spin,focus,attach,drag,transform,twist,advance,get scale(){return base*zoom},get zoom(){return zoom}};
 }
 return {create};
})();