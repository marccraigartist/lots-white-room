importScripts('create.js')
function orbit(n,t,k){
 const c=Math.cos,s=Math.sin,p=k*Math.PI/6,a=c(t),b=s(t),d=c(p),e=s(p),r=1+.36*c(3*t+p)
 switch(n){
 case 1:return [a*(1+.4*d),b*(.45+.38*d),e*.55]
 case 2:return [a,b*c(p+t),b*s(p+t)]
 case 3:return [d*b*(1+.21*s(9*t)),a+.25*c(4*t+p),e*b]
 case 4:return [(1+a)*d*.76,b+.25*s(5*t+p),(1+a)*e*.76]
 case 5:return [a*r,b*r,.6*s(3*t+p)]
 case 6:return [(1+a)*c(p*2)-.4*b*s(p*2),(1+a)*s(p*2)+.4*b*c(p*2),b*.65]
 case 7:return [Math.sign(a)*Math.sqrt(Math.abs(a))*d,Math.sign(b)*Math.sqrt(Math.abs(b)),Math.sign(a)*Math.sqrt(Math.abs(a))*e]
 case 8:return [a*(.8+.32*c(8*t+p)),b*(.8+.32*c(8*t+p)),.65*s(8*t+p)]
 case 9:{let i=Math.floor(t*3/6.283185307),f=t*3/6.283185307-i,q=i*Math.PI*2/3+p%1.05;return [(1-f)*c(q)+f*c(q+2.094),(1-f)*s(q)+f*s(q+2.094),d*.64]}
 case 10:return [b*d*(1+.2*s(7*t)),1.5*a,b*e]
 case 11:return [1.4*a,.63*s(3*t+p),b+.24*c(5*t)]
 case 12:return [.7*d+.24*a,1.5*b,.7*e+.24*a]
 case 13:return [a*(1-Math.abs(e)),1.4*e,b*(1-Math.abs(e))]
 case 14:return [a*(1+.5*d),b*(1+.5*d),.6*s(t+p)]
 case 15:return [s(2*t+p),c(3*t),s(5*t+p)*.75]
 }
}

const play=self.onmessage,emitBatch=self.postMessage.bind(self),originalRun=execute
self.onmessage=({data})=>{
 if(data.cloud)return decide(data.cloud)
 const {first,second}=data
 execute=function(tape,input,...rest){
 let u=input.slice(),t=(u[4]+u[0]/256)*Math.PI/6,k=u[5]%12
 const left=orbit(first,t,k),right=second?orbit(second,t,k):[0,0,0]
 for(let i=0;i<3;i++){
 u[i]^=Math.round(53*left[i])&255
 u[i+3]^=Math.round(53*right[i])&255
 }
 return originalRun(tape,u,...rest)
 }
 play({data})
}
self.postMessage=batch=>emitBatch(batch.map(m=>{
 const path=curve(m.code,m.action,m.tool,m.pass-1)
 return {...m,samples:arr(48,i=>path(i/48))}
}))
function decide(cloud){
 let peer=0,plan=[]
 for(let step=0;step<9;step++){
 const offers=A.map((a,i)=>{
 let p=cloud[(i*37+step*11+peer)%cloud.length]
 let r=execute(a.tape,[a.memory,...p,step,i,peer,a.goal])
 return r.stream.concat(r.r,r.next).slice(0,16)
 })
 let scores=offers.map(()=>0)
 for(let a of A){
 let ranks=offers.map((o,j)=>{
 let z=execute(a.tape,[o[0],o[1],o[2],o[3],step,a.index,peer,o[4]])
 return {j,s:z.stream.at(-1)^z.r[0]}
 }).sort((a,b)=>a.s-b.s)
 ranks.forEach(({j},i)=>scores[j]+=i)
 }
 let winner=scores.indexOf(Math.min(...scores)),bytes=offers[winner]
 peer=crossWord(peer,bytes[0]^bytes[1])
 plan.push({winner,bytes})
 }
 emitBatch({plan})
}
