function render(mode,data,angle,past=''){
 const {marks:M,lex,tapes}=data,{sin:S,cos:C,PI,abs:A,min,max,hypot:H}=Math,T=PI*2
 const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i)),seq=(n,f)=>loop(n+1,i=>f(i/n,i)),by=loop(12,i=>M.filter(o=>o.i===i))
 let out=[],X=0,Y=0
 function point([x,y,z=0]){
 let a=x*C(angle)+z*S(angle),b=y+.21*(z*C(angle)-x*S(angle))
 X=max(X,A(a));Y=max(Y,A(b));return a.toFixed(2)+','+b.toFixed(2)
 }
 function line(p,w=.85,fill='none',closed=false,color='#090909'){
 if(p.length>1)out.push('<path d="M'+p.map(point).join('L')+(closed?'Z':'')+'" stroke="'+color+'" stroke-width="'+w+'" fill="'+fill+'"/>')
 }
 const curve=(n,fn,...a)=>line(seq(n,fn),...a)
 const polar=(t,r,z=0)=>[r*C(t),r*S(t),z],add=(a,b)=>a.map((x,i)=>x+(b[i]||0)),mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u)
 const dot=(p,r,fill='black',w=.8)=>curve(20,t=>add(p,polar(T*t,r)),w,fill,true)
 const loc=o=>[(o.x-128)*2.6,(o.y-128)*2.6,(o.v[9]-128)*1.6]
 const {v:B}=M[0],F=i=>B[i]/255
 const anchors=by.map(([o],i)=>polar(i*T/12,135+o.v[0]*.65,o.v[2]-128))
 if(mode===1){
 by.forEach((arr,i)=>{let a=anchors[i],b=anchors[arr.at(-1).peer>=0?arr.at(-1).peer:(i+1)%12]
 arr.forEach(({v},j)=>{
 let height=30+v[4]*.53
 curve(100,t=>add(mix(a,b,t),polar(i*T/12+T*t*(1+v[2]%3),height*S(PI*t),90*S(T*t+j))),j? .62:2)
 });dot(a,6,'white');dot(a,2)})
 }
 if(mode===2){
 by.forEach((arr,i)=>{let v=arr[0].v,h=70+v[5],a=i*T/12
 let ring=(t,k)=>[210*C(t)+k*C(t*3+a),100*S(t)+k*S(3*t+a)+h*C(a)*.6,175*S(t)+k*C(a)]
 loop(12,j=>curve(80,t=>ring(a+t*(.38+v[1]/140),j*2.6),j===0?1.6:.6))
 let p=ring(a,18)
 loop(7,j=>curve(30,t=>add(p,polar(t*T,8+j*2,t*33)),.8))
 })
 }
 if(mode===3){
 M.forEach(({symbol},i)=>{let v=lex[symbol],cols=Math.ceil(Math.sqrt(M.length)),rows=Math.ceil(M.length/cols),s=700/cols
 let p=[(i%cols-(cols-1)/2)*s,(Math.floor(i/cols)-(rows-1)/2)*s,0]
 let path=loop(9,j=>add(p,polar(v[j]*T/256,s*(.1+.28*v[(j+1)%10]/255),v[j]/12)))
 line(path,1.25);dot(path[0],s*.036);if(v[0]%2)line(path.slice(3,6),1,'black',true)
 })
 }
 if(mode===4){
 line([[-340,-340],[340,-340],[340,340],[-340,340]],0,'black',true)
 M.forEach(o=>{let {v}=o,p=loc(o).map(x=>x*.72),a=v[1]*T/256
 loop(3+v[4]%7,j=>curve(50,t=>add(p,polar(a+t*(.3+v[3]/180),(.1+S(t*PI))*(v[0]*.73+j*3),t*70)),.55+v[6]/125,'none',false,'white'))})
 }
 if(mode===5){
 let tips=[[0,330,0]]
 M.forEach((o,i)=>{let {v}=o,p=tips[o.source+1]||tips[0],a=(v[1]-128)/93-PI/2,r=56+v[0]*.49,q=add(p,polar(a,r,v[4]-128))
 tips.push(q)
 let leaf=(t,k)=>add(mix(p,q,t),polar(a+PI/2,S(t*PI)*(k+13*S(t*6)),k*S(PI*t)))
 let w=6+v[6]/11
 line([...seq(24,t=>leaf(t,w)),...seq(24,t=>leaf(1-t,-w))],1,'white',true)
 loop(9,j=>curve(20,t=>leaf(t,w*(j-4)/5),.55))
 })
 }
 if(mode===6){
 by.forEach((arr,i)=>{let a=anchors[i],b=anchors[(i+1+arr[0].v[3]%4)%12]
 arr.forEach(({v},j)=>{let z=j*12-75
 curve(56,t=>add(mix(a,b,t),[z*.45,-(50+v[3]*.9)*S(PI*t)+z,z*2]),.84)
 if(j%3===0)line([add(a,[z*.45,z,z*2]),add(a,[z*.45,z+140,z*2])])})})
 }
 if(mode===7){
 let prev=loop(144,()=>90)
 loop(data.rounds,r=>{
 let layer=M.filter(o=>o.r===r)
 loop(6,k=>{prev=prev.map((v,i)=>{let o=layer[Math.floor(i*layer.length/144)]
 return v*.97+5+(o.v[1]/64)+S(i*T/144*(2+o.v[2]%6)+o.v[4])*.95})
 line(prev.map((v,i)=>polar(T*i/144,v,r*7-70)),k? .65:2,'none',true)})
 })
 }
 if(mode===8){
 let sites=M.slice(0,75).map(loc)
 sites.forEach((p,i)=>{
 let poly=[[-360,-360],[360,-360],[360,360],[-360,360]]
 sites.forEach(q=>{if(p===q)return
 let d=t=>(t[0]-(q[0]+p[0])/2)*(q[0]-p[0])+(t[1]-(q[1]+p[1])/2)*(q[1]-p[1])
 poly=poly.flatMap((a,j)=>{let b=poly[(j+1)%poly.length],u=d(a),v=d(b)
 return [...(u<=0?[a]:[]),...((u<=0)!=(v<=0)?[mix(a,b,u/(u-v))]:[])]})
 })
 let h=M[i].v[3]*.6
 loop(2+M[i].v[1]%10,j=>line(poly.map(a=>[...mix(a,p,.085*j),h*j*.09]),j?.63:1.4,'none',true))
 })
 }
 if(mode===9){
 let shards=anchors.map((a,i)=>{let b=anchors[(i+1)%12],o=by[i][0],delta=polar(T*i/12,14+o.v[3]*.25,o.v[5]-128)
 return [[0,0,0],a,b].map(p=>add(p,delta))})
 shards.forEach((p,i)=>{let next=shards[(i+1)%12]
 line(p,1.4,'white',true)
 by[i].forEach(({v},j)=>line([mix(p[0],p[1],v[1]/255),mix(p[1],p[2],v[4]/255)],.55))
 loop(27,j=>line([mix(p[0],p[2],j/27),mix(next[0],next[1],(j+1)/27)],j%5?.8:2))
 })
 }
 if(mode===10){
 let a=2+B[1]%5,b=3+B[2]%6
 by.forEach((arr,i)=>arr.forEach(({v},j)=>{
 let f=v[3]/2048+i*T/12
 curve(168,t=>{
 let u=T*t,w=1.6+.62*C(b*u+f),k=265/(2.3-.72*S(b*u+f))
 return [w*C(a*u+f)*k,w*S(a*u+f)*k,160*S(b*u+f)+65*C(u)]},.6)
 }))
 }
 if(mode===11){
 let spine=t=>[65*S(5*t+F(1)*4),650*t-325,65*C(5*t)]
 curve(80,spine,3)
 M.forEach(({v},i)=>{let t=i/M.length,s=i%2?1:-1,p=spine(t)
 let rib=(u,k)=>add(p,[s*S(PI*u*.79)*(90+v[3]*.42)*S(PI*t)**.45,u*(v[2]*.46-25)+k*S(PI*u),110*S(T*u)])
 curve(44,u=>rib(u,0));curve(44,u=>rib(u,10),.52);dot(rib(1,0),1.8)
 })
 }
 if(mode===12){
 let layers=[...(past.match(/.{24}/g)||[]),data.next].map(s=>s.match(/../g).map(b=>parseInt(b,16)))
 let n=max(144,layers.length)
 loop(n,j=>{let v=layers[Math.floor(j*layers.length/n)]
 loop(72,i=>{let a=i%12,b=v[a]+M[j%M.length].v[a]*.19,x=i*9-320,y=680*(j/n-.5),over=S(i*.13+j*.09+b/43+1.7*C(i*.21+j*.07))>0
 line(over?[[x-4,y],[x+4,y]]:[[x,y-2.4],[x,y+2.4]],over?1+b/94:.82)
 })})
 }
 if(mode===13){
 M.forEach(o=>{let p=loc(o),q=o.source<0?add(p,[o.v[3]/5,o.v[5]/5,0]):loc(M[o.source]),v=o.v
 curve(50,t=>add(mix(p,q,t),polar(t*T*(1+v[3]%4),S(PI*t)*(12+v[2]*.23),v[1]*.32*S(t*T))),1)
 })
 }
 if(mode===14){
 let vortices=by.map(o=>loc(o[0]))
 M.forEach(o=>{let p=loc(o)
 line(loop(130,j=>{let u=0,v=0
 vortices.forEach(([x,y],i)=>{let a=p[0]-x,b=p[1]-y,d=(by[i][0].v[6]-128)/(900+a*a+b*b)
 u-=b*d;v+=a*d})
 let k=4/(.16+H(u,v));p=add(p,[u*k,v*k,1]);return p}),.45+o.v[1]/270)})
 }
 if(mode===15){
 tapes.forEach((t,i)=>{
 let origin=anchors[i]
 by[i].forEach(({trace,peer,v},j)=>{
 let p=origin
 line(trace.map((g,k)=>p=add(p,polar(T*g/47,4+t[k%t.length]/18,v[0]/64-2))),.8)
 if(peer>=0)curve(36,u=>add(mix(origin,anchors[peer],u),polar(T*i/12,S(PI*u)*(v[3]-128))),.54)
 })
 dot(origin,5,'white')
 })
 }
 return {drawing:out.join(''),X,Y}
}
