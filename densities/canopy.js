// World coordinates in metres. A shared rib curve joins neighbouring panels.
function cloth(state,wind,dir,open=1,N=8,M=6){
 const {sin,cos,PI}=Math,T=2*PI,step=T/12,panels=[]
 let q=.5*1.225*wind**2
 function point(i,t,u,top){
 let a=state[i],b=state[(i+1)%12],mix=k=>a[k]*(1-t)+b[k]*t
 let v=top?u*.49:.402+.598*u
 let arc=sin(PI*t),angle=(i+t)*step+v*v*mix(3)
 let gust=cos(angle-dir),scallop=arc*(.04+.10*a[5])
 let r=v*(mix(0)+scallop*v)*open
 let flex=q/(q+65)*(.035+.21*mix(2))
 let y=.73-mix(1)*v**1.7-.045*arc*sin(PI*v)+scallop*.74*v**4
 if(top)y+=.02*(1-u)+mix(4)*u
 y-=v*(1-open)*.98
 y+=flex*v*v*gust*open
 let shift=flex*v*open*.42
 return [r*cos(angle)+shift*cos(dir),y,r*sin(angle)+shift*sin(dir)]
 }
 for(let i=0;i<12;i++)for(let top of [false,true]){
 let rows=[]
 for(let j=0;j<=N;j++)rows.push(Array.from({length:M+1},(_,k)=>point(i,k/M,j/N,top)))
 panels.push({rows,top,i})
 }
 return panels
}
// Parallel rain trajectories intercepted before reaching the target disk.
function trial(panels,wind,dir){
 let heights=new Float32Array(600).fill(-10),hits=new Uint8Array(600),dx=wind/8*Math.cos(dir),dz=wind/8*Math.sin(dir)
 let project=([x,y,z])=>[x+dx*y,z+dz*y,y]
 let samples=Array.from(hits,(_,i)=>{let a=i*2.39996323,r=.405*Math.sqrt((i+.5)/600);return [r*Math.cos(a),r*Math.sin(a)]})
 function tri(a,b,c){
 let x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0]),y0=Math.min(a[1],b[1],c[1]),y1=Math.max(a[1],b[1],c[1])
 if(x0>.405||x1<-.405||y0>.405||y1<-.405)return
 let x=b[0]-a[0],y=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1],d=x*t-y*s
 if(Math.abs(d)<1e-10)return
 for(let i=0;i<600;i++){
 let [X,Y]=samples[i]
 if(X<x0||X>x1||Y<y0||Y>y1)continue
 let u=((X-a[0])*t-(Y-a[1])*s)/d,v=(x*(Y-a[1])-y*(X-a[0]))/d
 if(u>=0&&v>=0&&u+v<=1){hits[i]=1;heights[i]=Math.max(heights[i],a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]))}
 }
 }
 for(let panel of panels){
 let grid=panel.rows.map(r=>r.map(project))
 for(let i=1;i<grid.length;i++)for(let j=1;j<grid[i].length;j++){
 let a=grid[i-1][j-1],b=grid[i-1][j],c=grid[i][j],d=grid[i][j-1]
 tri(a,b,c);tri(a,c,d)
 }
 }
 return {heights,hits,samples,count:hits.reduce((a,b)=>a+b,0)}
}
