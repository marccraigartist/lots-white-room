// The position of a name is its rank in code-unit order, divided into 12 tracks.
function correspondence(data){
 const {cos:C,sin:S,PI,hypot:H}=Math,T=2*PI
 const by=Array.from({length:12},(_,j)=>data.marks.filter(o=>o.i===j))
 const v=by.map(a=>a.reduce((p,m)=>p^m.msg,0))
 const ordered=GLN.names.slice().sort(),n=ordered.length,L=Math.ceil(n/12)
 const phases=by.map((a,i)=>T*(i+a[0].v[0]/256)/12)
 const params=phases.map((a,i)=>{let r=.6+v[i]/720;return [r*C(a),r*S(a)]})
 const [p,q]=[[2,3],[3,4],[2,5],[3,5],[1,4],[4,5],[1,3]][v[1]%7]
 const family=v.reduce((a,b)=>a+b,0)%5
 const sweep=.31+v[2]/460,twist=2+v[4]%7
 const spine=t=>{
 let a=p*t,b=q*t,r=1+sweep*C(b)+.14*S(3*t+phases[6])
 if(family===1)return [1.58*C(t),.85*S(2*t),sweep*S(b)]
 if(family===2)return [1.18*C(t)*C(a),1.23*S(a),1.55*S(t)*C(a)]
 if(family===3)return [1.1*S(a)+.42*C(b),1.68*C(t),.68*S(t)+.39*S(b)]
 if(family===4)return [1.4*C(t)+.23*S(b),1.4*S(t)+.24*C(b),.95*S(a)]
 return [r*C(a),r*S(a),sweep*S(b)+.4*S(t*(2+v[5]%4)+phases[3])]
 }
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const unit=a=>{let l=H(...a)||1;return a.map(x=>x/l)}
 let grid=[],lines=[],bound=0
 for(let j=0;j<L;j++){
 let block=GLN.blocks[Math.floor(j*GLN.blocks.length/L)],t=T*j/L,c=spine(t),f=unit(spine(t+.0001).map((x,k)=>x-c[k]))
 let u=unit(cross(f,[0,0,1])),w=cross(f,u)
 let [a,b]=euler(params,C(t)*.94,S(t)*.94),phase=Math.atan2(b,a)
 grid.push(phases.map((h,i)=>{
 let o=by[i][Math.floor(j*by[i].length/L)],name=ordered[(12*j+i)%n],depth=name.split('.').length
 let h1=h+twist*t+.37*phase+.075*Math.atan2(block[1],1+block[2])
 let r=(.16+.12*C(3*t+h)+.09*S(7*t+phases[2])+.06*Math.log1p(H(a,b))+.015*depth)*(1+v[7]/390)
 r*=([1,.8,.6,.65,.95][family]);r*=.63+.37*Math.tanh(block[3]/28)+.29*Math.tanh(block[1]/22);let weight=(.015+name.length/3000)*S(4*h+o.msg*.021)
 let k=c.map((x,l)=>x+r*(C(h1)*u[l]+S(h1)*w[l])+weight*f[l])
 bound=Math.max(bound,H(...k));return k
 }))
 }
 const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
 for(let id=0;id<n;id++){
 let i=id%12,j=Math.floor(id/12),a=grid[j][i],b=grid[(j+1)%L][i],c=grid[j][(i+1)%12],m=ordered[id]
 let start=id===0||ordered[id-1].split('.')[0]!==m.split('.')[0]
 let end=blend(a,c,.22+(m.length%29)/40)
 lines.push([[b,a,end],start?2.25:i%3===0?1.13:.72])
 if(start)lines.push([[a,c],1.9])
 }
 GLN.imports.forEach((s,i)=>{
 let j=Math.floor(i*L/GLN.imports.length),a=grid[j][i%12],b=grid[(j+s.length)%L][(i+s.split('.').length)%12]
 let mid=blend(a,b,.5).map(x=>x*1.35)
 lines.push([Array.from({length:21},(_,k)=>{let t=k/20;return blend(blend(a,mid,t),blend(mid,b,t),t)}),.58])
 bound=Math.max(bound,H(...blend(mid,blend(a,b,.5),.5)))
 })
 data.weave={family,p,q,params,twist,trackAssignment:'Sort comparator names by UTF-16. LOTS 1–12 alternate in order. Add one arch per Results/Main.lean import.'}
 return {lines,bound:bound*1.04}
}
function projected(obj,yaw,pitch,draw){
 const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch),scale=375/obj.bound
 const project=([x,y,z])=>[scale*(x*c+z*s),scale*(y*u+(z*c-x*s)*v)]
 for(let [path,width] of obj.lines)draw(path.map(project),width)
}
function engraving(obj,a,b){
 let paths=[]
 projected(obj,a,b,(p,w)=>paths.push('<path stroke="#080808" fill="none" stroke-width="'+w+'" d="M'+p.map(q=>q.map(x=>x.toFixed(2)).join(',')).join('L')+'"/>'))
 return paths.join('')
}
