// A display instrument. Nothing drawn here is sent to the LOTS engine.
const tau=Math.PI*2,{sin,cos}=Math
export const reduce=matchMedia('(prefers-reduced-motion: reduce)')
export function size(c,limit=2){
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio||1,limit),g=c.getContext('2d')
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
 return {w,h,g}
}
const wave=Array.from({length:97},(_,i)=>[cos(i*tau/96),sin(i*tau/96),cos(i*tau/48),sin(i*tau/48)])
export function etching(canvas){
 let active=false, motion=!reduce.matches,dirty=true,frame=0,t=0,ago=0,spin=0,tilt=0,drag
 let a=Array(10).fill(0),surface=Array(96).fill(0),development=0
 function shape(sample){
   a=sample.values;surface=sample.field;development=sample.progress
   dirty=true;request()
 }
 function relief(u){
   const p=(u/tau%1)*surface.length,j=Math.floor(p),f=p-j
   return surface[j]*(1-f)+surface[(j+1)%surface.length]*f
 }
 const vertices=new Float32Array(420*97*2),particles=new Float32Array(1250*2)
 function render(delta){
  const {g,w,h}=size(canvas,2)
  if(!w||!h)return
  let k,sizeFactor=.84+.16*development
  g.save()
  const phase=t*.47+spin*.4
  const theta=-.45+.21*sin(t*.42)+.20*a[0]+spin, poise=.78+.18*a[1]+.16*cos(t*.39)+tilt
  const ct=cos(theta),st=sin(theta);let low=10,high=-10,left=10,right=-10,idx=0
  function point(x,y,arr){const u=x*ct-y*st,v=x*st+y*ct;arr[idx++]=u;arr[idx++]=v;low=Math.min(low,v);high=Math.max(high,v);left=Math.min(left,u);right=Math.max(right,u)}
  const sp=sin(poise),cp=cos(poise)
  const count=Math.round((w<480?290:420)*(.68+.32*development))
  
  g.lineJoin='round'
  // Cross-sections of one folded tube. Each rib is a closed contour in 3D.
  for(let i=0;i<count;i++){
    const u=i*tau/count,C=cos(u),S=sin(u),v=3*u+phase+.4*a[3]
    const h=relief(u)
    const R=.642+.067*h+.064*sin(v)+(.088+.05*a[4])*cos(2*u-.6+phase*.46)+.044*sin(5*u+phase*.67)
    const z=.051*h+(.29+.09*a[0])*sin(2*u+phase+.78)+.116*cos(v-.7)+.049*sin(5*u-phase*.6)
    const x=R*C+.036*cos(3*u-phase),y=R*S+.08*sin(2*u+phase)
    const twist=.30*h+1.5*u+.79*sin(3*u-phase*.64)+.44*phase+.5*a[6]
    const minor=.32+.04*h+.087*sin(3*u+phase*.8)+.035*cos(7*u+phase*2)+.03*a[2]
    const r=minor+.078*cos(2*u+.8)+.13*development
    const B=.57+.23*sin(2*u-phase+.8)+.12*a[5], T=.36*sin(3*u+.8*phase)+.2*a[9]
    const e=cos(twist)*r,f=sin(twist)*r,hx=-f*B,hy=e*B
    const shift=.05*a[8]+.04*sin(u*7+t*.31)
    for(let j=0;j<97;j++){
      const [c,s,d,q]=wave[j], rad=(e*c+hx*s+shift*d), high=(f*c+hy*s+shift*q), tangent=T*high+.034*q
      const xx=x+rad*C-tangent*S,yy=y+rad*S+tangent*C,zz=z+high
      const m=1/(1+.145*(yy*sp-zz*cp))
      point(xx*m,(yy*cp+zz*sp)*m,vertices)
    }

  }
  // Fine particulate edges echo the same folds. Persistent coordinates avoid flicker.
  idx=0
  for(let i=0;i<1250;i++){
   const u=i*2.39996,b=sin(35.73*i),c=sin(i*1.6523)
   const d=.92+.064*relief(u)+.16*sin(3*u+phase)+.09*cos(2*u-phase*.85)+.22*b*c
   const z=.28*sin(2*u+phase+.78)+.11*cos(3*u+phase-.7)
   const x=cos(u)*d,y=sin(u)*d*cp+z*sp+.17*c*b
   point(x,y,particles)
  }
  k=Math.min(w*.947/(right-left),h*.92/(high-low))
  g.translate(w/2,h/2);g.scale(k*sizeFactor,k*sizeFactor);g.translate(-(right+left)/2,-(high+low)/2)
  g.lineWidth=(w<480?.58:.84)/(k*sizeFactor)
  idx=0
  for(let i=0;i<count;i++){
    g.beginPath()
    for(let j=0;j<97;j++)g.lineTo(vertices[idx++],vertices[idx++])
    g.closePath()
    g.strokeStyle='rgba(8,8,8,'+(.76+.21*sin(2*i*tau/count-phase))+')';g.stroke()
  }
  g.fillStyle='#101010'
  for(let i=0;i<1250;i++){
   const b=sin(35.73*i),x=particles[i*2],y=particles[i*2+1]
   const p=(.8+.67*b+(i%107===0?3.3:0))/k
   g.beginPath();g.arc(x,y,p*.51,0,tau);g.fill()
  }
  g.restore()
 }
 function request(){if(active&&!frame) frame=requestAnimationFrame(draw)}
 function draw(now){
   frame=0;if(!active)return
   if(motion&&now-ago<32&&!dirty){request();return}
   const delta=Math.max(0,Math.min(.12,(now-ago)*.001));ago=now
   if(motion&&!drag)t+=delta
   render(delta);dirty=false
   if(motion)request()
 }
 const refresh=()=>{dirty=true;request()}
 const resize=new ResizeObserver(refresh);resize.observe(canvas)
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,spin,tilt};canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag){spin=drag.spin+(e.clientX-drag.x)*.009;tilt=drag.tilt+(e.clientY-drag.y)*.009;refresh()}}
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
 canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){spin+=(e.key==='ArrowLeft'?-.16:.16);refresh();e.preventDefault()}}
 function destroy(){
   active=false;cancelAnimationFrame(frame);resize.disconnect()
   canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=canvas.onkeydown=null
 }
 return {shape,destroy,set active(v){active=v;refresh()},get motion(){return motion},set motion(v){motion=v;refresh()}}
}
