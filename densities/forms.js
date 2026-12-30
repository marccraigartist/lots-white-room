function render(mode,data,angle,past='',classic=false){
 const {marks:M,lex,tapes}=data,{sin:S,cos:C,PI,abs:A,min,max,hypot:H}=Math,T=PI*2
 const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i)),seq=(n,f)=>loop(n+1,i=>f(i/n,i)),by=loop(12,i=>M.filter(o=>o.i===i))
 let out=[],X=0,Y=0
 function point([x,y,z=0]){
 let phi=angle+(mode===6?.62:0),a=x*C(phi)+z*S(phi),b=y+(mode===6?.48:.21)*(z*C(phi)-x*S(phi))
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
 const D=loop(20,j=>by.reduce((n,a)=>n+a[0].v[j],0)%256),V=j=>D[j]/255
 let label='',script=[]
 function oval(p,w,h,a=0,f='none',stroke=1){
 curve(38,u=>add(p,[w*C(T*u)*C(a)-h*S(T*u)*S(a),h*S(T*u)*C(a)+w*C(T*u)*S(a),0]),stroke,f,true)
 }
 function thread(p,w=1.3){line(p,w+2,'none',false,'white');line(p,w)}
 if(mode===1){
 let type=D[3]%3,N=17+D[2]%14,R=10+D[4]%9,lobes=2+D[0]%7
 label=['Crochet','Knit','Lace'][type]
 for(let j=0;j<R;j++){
 let v=M[j].v
 let fn=(t,k=0)=>{
 let u=t*N*T,a=T*t,r=50+j*16+12*C(lobes*a)+13*C(u),d=S(u)*6
 if(type===0){d+=11*S(2*u);r+=S(a*lobes+2*j/R)*j*2.2}
 if(type===1)return [(t-.5)*570+12*S(u)+22*S(j*.36),j*27-R*13+24*C(u)+18*S(t*9),45*S(t*6+j*.3)+8*S(2*u)+k]
 if(type===2){r=42+j*17+(18+j*1.65)*S(lobes*a)+17*C(u);d=12*S(u)}
 return polar(a+d/r,r+2*k,40*S(lobes*a+.24*j)+10*S(2*u)+k+v[0]/17)
 }
 let yarn=seq(N*18,t=>fn(t))
 thread(yarn,3.2);line(yarn,1.45,'none',false,'white')
 if(type!==1&&j%3===0)loop(N,i=>{let p=fn(i/N);curve(16,t=>add(p,polar(t*T,3.5)),1.3)})
 }
 }
 if(mode===2){
 let type=D[2]%6,n=6+D[4]%13
 label=['Statement collar','Drop earrings','Signet ring','Cuff','Brooch','Pendant'][type]
 function stone(p,r,v){
 let sides=4+v[1]%6
 let ring=(k,h)=>loop(sides,i=>add(p,polar((i+.5)*T/sides,r*k,h)))
 let a=ring(1,0),b=ring(.54,r*.52)
 line(a,1.9,'white',true);line(b,1.2,v[2]%4?'white':'black',true)
 a.forEach((q,i)=>line([q,b[i],a[(i+1)%sides]],.82))
 }
 function chain(fn,n,size){
 let p=fn(0)
 loop(n,i=>{let q=fn((i+1)/n),a=Math.atan2(q[1]-p[1],q[0]-p[0])
 oval(mix(p,q,.5),H(q[0]-p[0],q[1]-p[1])*.68,size*(i%2?.49:1),a,'none',1.8);p=q})
 }
 if(type===0||type===5){
 let fn=t=>[520*(t-.5),-230+360*S(PI*t)**(type?1: .54),90*C(T*t)]
 chain(fn,64,5)
 if(!type)loop(n,i=>{let p=fn((i+1)/(n+1)),v=M[i].v,q=add(p,[(p[0])*.23,24+v[3]*.42,0]);line([p,q],2);stone(q,13+v[2]/11,v)})
 else {let p=fn(.5);oval(add(p,[0,15,0]),9,19,0,'none',3);let q=add(p,[0,98,0]);oval(q,89,89,0,"none",2);oval(q,81,81,0,"none",1);stone(q,75,B);loop(n,i=>stone(add(q,polar(T*i/n,89)),9,M[i].v))}
 }
 if(type===1)for(let s of [-1,1]){
 let x=s*123;curve(60,t=>[x+26*C(4*t),-240+44*S(4*t),22*S(t*4)],2)
 let p=[x-17,-270,0];stone(p,18,B)
 loop(3+D[1]%4,i=>{let q=[x+37*S(i*3),-198+i*62,0];chain(t=>mix(p,q,t),6,4);stone(q,17+M[i].v[3]/14,M[i].v);p=q})
 loop(5,j=>{let q=add(p,[(j-2)*29,80+M[j].v[6]/3,0]);chain(t=>mix(p,q,t),10,3);stone(q,13,M[j].v)})
 }
 if(type===2||type===3){
 let h=type===2?35:120
 loop(35,i=>curve(96,t=>{let a=t*(type===2?T:5.2)+.54
 return [(165+9*C(i*.47))*C(a),h*(i/17-1)+65*S(a)+18*S(a*4+i/5),169*S(a)]},i%6?.75:2.2))
 if(type===2)stone([0,-65,169],76+V(7)*42,B)
 else loop(n,i=>stone([165*C(i*5.2/n+.54),65*S(i*5.2/n+.54),169*S(i*5.2/n+.54)],18,M[i].v))
 }
 if(type===4){line([[-171,7],[175,7],[168,14],[-171,7]],2);loop(n,i=>{
 let a=i*T/n,v=M[i].v,r=93+v[1]*.6
 loop(7,j=>curve(48,t=>polar(a+S(t*T)*(.1+j*.021),r*S(PI*t),32*S(t*T)),1))
 stone(polar(a,r),17,v)
 });stone([0,0,0],59,B)}
 }
 if(mode===3){
 let type=D[5]%5,cols=[5,3,4,5,4][type],count=cols*cols
 label=['Reed','Seal','Circuit','Brush','Knotted'][type]
 let order=[[0,1,2],[1,0,2],[2,1,0],[0,2,1]][D[4]%4]
 data.order=order.map(i=>['sender','glyph','contact'][i])
 function sign(id,p,s){
 let v=lex[id]||tapes[id%12],q=loop(7,j=>add(p,[(v[j]/255-.5)*s*.76,(v[j+3]/255-.5)*s,0]))
 if(type===2||type===1)line(q.flatMap((a,i)=>[a,[q[(i+1)%7][0],a[1],0]]),type===1?2.5:1)
 else if(type===4)curve(70,t=>add(p,polar(t*T*(2+v[0]%3),s*(.31+.16*C(t*T*(3+v[2]%5))))),1.3)
 else for(let j=0;j<5;j++){
 let a=q[j],b=q[j+1],c=q[j+2]
 curve(12,t=>mix(mix(a,b,t),mix(b,c,t),t),type===3?1+v[j]/53:1.2)
 }
 loop(6,j=>{if((id+1)>>j&1)dot(add(p,[(j-2.5)*s*.12,s*.59,0]),s*.029)})
 }
 loop(count,k=>{
 let o=M[Math.floor(k*M.length/count)],words=[o.i,data.names.indexOf(o.glyph),o.peer<0?12:o.peer],tokens=order.map(j=>words[j])
 script.push({tokens,sender:o.i+1,glyph:o.glyph,contact:o.peer<0?'room':o.peer+1})
 let row=Math.floor(k/cols),col=k%cols,d=680/cols
 out.push('<g data-phrase="'+k+'">')
 tokens.forEach((id,j)=>{
 let x=(col-(cols-1)/2)*d,y=(row-(cols-1)/2)*d*.81
 if(type===4){let a=k*T/count;sign(id,polar(a,165+j*64),51)}
 else if(type===1){let p=[x+(j-1)*d*.26,y,0];sign(id,p,d*.31);if(!j)line([[x-d*.44,y-d*.29],[x+d*.44,y-d*.29],[x+d*.44,y+d*.29],[x-d*.44,y+d*.29]],1.8,'none',true)}
 else sign(id,type===2?[y,x+(j-1)*d*.3,0]:[x+(j-1)*d*.29,y+S(k*.7)*d*.09,0],d*.32)
 })
 out.push('</g>')
 })
 data.sentences=script
 }
 if(mode===4){
 label=M.filter(o=>o.cut.removed).length+' cuts · '+M.filter(o=>o.cut.declined).length+' declined · '+Math.round(data.remaining*100)+'% left'
 let theta=angle+.54
 for(let j=48;j>=0;j--){
 let path=data.clay[j].map(ring=>'M'+ring.map(([x,z])=>{
 let a=12*(x*C(theta)+z*S(theta)),b=11*(j-24)+5*(z*C(theta)-x*S(theta))
 X=max(X,A(a));Y=max(Y,A(b));return a.toFixed(1)+','+b.toFixed(1)
 }).join('L')+'Z').join('')
 if(path)out.push('<path fill-rule="evenodd" stroke="black" stroke-width="1.6" fill="white" d="'+path+'"/>')
 }
 }
 if(mode===5){
 let type=D[0]%5,tips=[],stem=D[4]%5+2
 label=['Spore colony','Glass kelp','Root crown','Fan coral','Pitcher vine'][type]
 M.forEach((o,i)=>{
 let {v}=o,a=i%stem*T/stem
 let root=type===0||type===2?polar(a,18):[(i%stem-stem/2)*24,280,0]
 if(type===1)root=[(i%stem-(stem-1)/2)*58,285,0]
 let prev=type===1?i-stem:type===4&&i%3?i-1:o.source
 let p=tips[prev]||root
 let dir=type===1?-PI/2+.66*S(i/stem*.43+i%stem)+.8*(i%stem-(stem-1)/2)/stem:type===0?v[0]*T/255:type===2?Math.atan2(p[1],p[0])+(v[1]-128)*.012:-PI/2+(v[1]-128)*[1,.004,1,.012,.016][type]
 let len=(type===1?stem*2.3:32)+v[3]*(type===1?.023:.31),q=add(p,polar(dir,len,v[5]*.4-50))
 tips.push(q)
 let width=[2,18,3,2,5][type]+v[8]/36
 let branch=(t,k)=>add(mix(p,q,t),polar(dir+PI/2,S(PI*t)*(k*width+len*.2*C(5*t+v[0])),k*9))
 out.push('<g data-grow="'+i+'">')
 line([...seq(15,t=>branch(t,1)),...seq(15,t=>branch(1-t,-1))],.95,'white',true)
 loop(3,j=>curve(12,t=>branch(t,j*.5-.5),.51))
 if((type===1?i>=M.length-stem:v[7]%3===0||i>M.length*.88)){
 let r=5+v[6]/12
 if(type===0||type===3){dot(q,r,'white',1.5);loop(23,k=>dot(add(q,polar(k*2.4,r*Math.sqrt(k/26))),.5+v[1]/172))}
 else loop(type===4?15:7,k=>curve(22,t=>add(q,polar(dir+S(t*T)*(k+2)*.047,2*r*S(t*PI),10*k*t)),.82))
 }
 out.push('</g>')
 })
 }
 if(mode===6){
 let towers=[],type=D[2]%4
 label=['Cantilever','Bridge houses','Atrium','Helical tower'][type]
 by.forEach((arr,i)=>{
 let v=arr[0].v,h=45+v[1]*1.15,w=37+v[3]/3,d=50+v[5]/4
 let x=[(i%4-1.5)*114,(i%2?1:-1)*131,172*C(i*T/12),87*C(i*1.13)][type]
 let z=[(Math.floor(i/4)-1)*115,(Math.floor(i/2)-2.5)*77,172*S(i*T/12),87*S(i*1.13)][type]
 let y=type===3?255-43*i:158
 if(type===3)h=43
 towers.push({x,y,z,w,d,h,v})
 })
 function wall(x,y,z,w,d,h,v){
 let a=[[x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d]],b=a.map(p=>add(p,[0,-h,0]))
 let depth=p=>p[2]*C(angle+.62)-p[0]*S(angle+.62)
 let order=[0,1,2,3].sort((i,j)=>depth(a[i])+depth(a[(i+1)%4])-depth(a[j])-depth(a[(j+1)%4]))
 order.forEach(i=>{
 let k=(i+1)%4
 line([a[i],a[k],b[k],b[i]],1.5,'white',true)
 let levels=1+Math.floor(h/16)
 loop(levels,j=>{let t=j/levels
 line([mix(a[i],b[i],t),mix(a[k],b[k],t)],j%4?.7:1.6)
 if(v[0]%2&&j%3===1)line([mix(a[i],b[i],t+.02),mix(a[k],b[k],t+.02)],2)
 })
 loop(6,j=>line([mix(a[i],a[k],j/6),mix(b[i],b[k],j/6)],.7))
 })
 line(b,1.6,'white',true)
 line(b.map(p=>mix(p,[x,y-h,z],.19)),1,'none',true)
 }
 if(type===3)wall(0,260,0,37,37,560,B)
 else wall(0,178,0,247,212,20,B)
 towers.sort((a,b)=>(a.z-b.z)*C(angle+.62)-(a.x-b.x)*S(angle+.62)).forEach(({x,y,z,w,d,h,v})=>{
 if(type===3)wall(x/2,y,z/2,Math.abs(x)/2+18,Math.abs(z)/2+18,8,v)
 wall(x,y,z,w*.58,d*.55,h,v)
 if(type<3)wall(x+v[2]/6-20,y-h,z,w*.79,d*.71,18+v[9]/9,v)
 if(type===1&&x>0)wall(0,y-h*.7,z,148,18,24,v)
 })
 }
 if(mode===7){
 let f=2+D[0]%9,prev=loop(180,()=>35),phase=0
 loop(data.rounds,r=>{
 let layer=M.filter(o=>o.r===r)
 phase+=layer[0].v[5]*.00045
 loop(5,k=>{
 prev=prev.map((v,i)=>{let o=layer[Math.floor(i*layer.length/180)]
 return .988*v+2+o.v[2]/71+1.7*S(f*T*i/180+phase)+.65*C(i*2.4+o.v[4])})
 line(prev.map((v,i)=>{let a=T*i/180+phase*.24
 return add(polar(a,v,r*5),[v*.18*S(phase),v*.28*C(phase),0])}),k===0?2.6:k===1?1.3:.56,'none',true)
 })
 })
 loop(47,i=>{let a=M[i].v[0]*T/256;line([polar(a,prev[Math.floor(a/T*179)]*.72),polar(a+.03,prev[Math.floor(a/T*179)]*1.12)],.6)})
 }
 if(mode===8||mode===9){
 let sites=M.slice(0,mode===8?70:21+D[1]%24).map((o,i)=>[o.x*2.45-312+i*.001,o.y*2.45-312])
 let cells=[],links=new Map()
 sites.forEach((p,i)=>{
 let poly=mode===8?[[-340,-340],[340,-340],[340,340],[-340,340]]:loop(36,j=>polar(j*T/36,305+13*S(j*1.22)).slice(0,2))
 sites.forEach(q=>{if(p===q)return
 let d=t=>(t[0]-(q[0]+p[0])/2)*(q[0]-p[0])+(t[1]-(q[1]+p[1])/2)*(q[1]-p[1])
 poly=poly.flatMap((a,j)=>{let b=poly[(j+1)%poly.length],u=d(a),v=d(b)
 return [...(u<=0?[a]:[]),...((u<=0)!=(v<=0)?[mix(a,b,u/(u-v))]:[])]})
 })
 if(poly.length<3)return
 let v=M[i].v,h=v[3]*.9+10
 let warp=([x,y])=>{let t=H(x,y)/390,a=Math.atan2(y,x)+V(1)*2*(1-t)
 return [t*355*C(a),t*248*S(a),t*175*S(t*4)]}
 if(mode===8){
 let floor=poly.map(warp),roof=floor.map(q=>add(q,[0,-h,0]))
 cells.push({floor,roof,h,depth:warp(p)[1],v})
 }else{
 let dis=[p[0]*.32+v[1]*.25-30,p[1]*.28+v[6]*.24-30,v[2]-128],piece=poly.map(a=>add([...a,0],dis))
 line(piece,1.55,v[3]%7?'white':'black',true)
 loop(v[0]%12,j=>line(piece.map(a=>mix(a,add([...p,0],dis),j*.026)),.53,'none',true))
 poly.forEach((a,j)=>{
 let k=(j+1)%poly.length,key=[a,poly[k]].map(pt=>pt.map(x=>x.toFixed(2)).join(',')).sort().join('/')
 let pair=[piece[j],piece[k]]
 if(links.has(key)){
 let prev=links.get(key),count=3+Math.floor(H(a[0]-poly[k][0],a[1]-poly[k][1])/6)
 loop(count,l=>{let t=l/count
 line([mix(...pair,t),mix(...prev,1-t-.5/count),mix(...pair,t+1/count)],l%5?.8:1.8)})
 }else links.set(key,pair)
 })
 }
 })
 cells.sort((a,b)=>a.depth-b.depth).forEach(({floor,roof,h,v})=>{
 floor.forEach((p,i)=>{let k=(i+1)%floor.length
 if(p[0]<floor[k][0])return
 line([p,floor[k],roof[k],roof[i]],.92,'white',true)
 let n=Math.ceil(h/6)
 loop(n,j=>line([mix(p,roof[i],j/n),mix(floor[k],roof[k],j/n)],j%5?.64:1.8))
 })
 line(roof,1.2,'white',true)
 let c=roof.reduce((p,q)=>add(p,q.map(x=>x/roof.length)),[0,0,0])
 loop(3+v[4]%7,j=>line(roof.map(p=>mix(p,c,.08*j)),.7,'none',true))
 })
 }
 if(mode===10){
 let a=2+D[0]%5,b=3+D[1]%7,c=D[4]%5+1
 by.forEach((arr,i)=>arr.forEach(({v},j)=>{
 let f=v[3]/1750+i*T/12
 curve(160,t=>{
 let u=T*t,s=.74+.48*C(c*u+f),x=C(s)*C(a*u+f),y=C(s)*S(a*u+f),z=S(s)*C(b*u-f),w=S(s)*S(b*u-f)
 let phi=angle*.72+V(8)*PI,k=310/(1.42-w*C(phi)+x*S(phi))
 return [k*(x*C(phi)+w*S(phi)),k*y,k*z]},j?.61:1.65)
 }))
 }
 if(mode===11){
 let f=1+D[2]%4,L=210+100*V(0),tw=V(1)*2-1
 let spine=t=>[tw*138*S(5*t+F(1)*4),L*(2*t-1),57*C(5*t)]
 let body=(t,u)=>add(spine(t),[u*(60+80*S(PI*t)+28*C(f*T*t))*Math.pow(max(0,S(PI*t)),.7),u*u*28*S(t*12),50*C(u*PI)])
 for(let s of [-1,1]){
 loop(29,i=>curve(100,t=>body(t,s*i/28),i%7?.53:1.6))
 by.forEach((arr,i)=>{
 let v=arr[0].v,t=(i+1)/14,p=body(t,s*.83),r=37+v[2]*.55
 loop(10,j=>curve(45,u=>add(p,[s*r*(u+.19*S(T*u)),(v[1]-105)*u+S(u*PI)*(j*3-34),s*75*u]),j?.67:1.9))
 })
 }
 M.forEach(({v},i)=>{
 let t=(i+.5)/M.length
 curve(40,u=>body(t+.011*S(T*u),u*2-1),.66)
 if(i%4===0){let p=spine(t);oval(p,8+S(t*PI)*13,5,.12,'white',1.3);dot(p,1.7)}
 })
 for(let s of [-1,1]){
 let p=body(.16,s*.46)
 loop(16,j=>oval(p,35-j*1.9,22-j*1.32,s*.7,j?'none':'white',j?.75:1.9))
 loop(9,j=>curve(80,u=>add(spine(.98),[s*(j*8*u+28*S(9*u)*u),u*(66+M[j].v[4]),40*C(6*u)]),1.2))
 }
 }
 if(mode===12&&classic){
 let layers=[...(past.match(/.{24}/g)||[]),data.next].map(s=>s.match(/../g).map(b=>parseInt(b,16)))
 let n=max(144,layers.length)
 loop(n,j=>{let v=layers[Math.floor(j*layers.length/n)]
 loop(72,i=>{let a=i%12,b=v[a]+M[j%M.length].v[a]*.19,x=i*9-320,y=680*(j/n-.5),over=S(i*.13+j*.09+b/43+1.7*C(i*.21+j*.07))>0
 line(over?[[x-4,y],[x+4,y]]:[[x,y-2.4],[x,y+2.4]],over?1+b/94:.82)
 })})
 }
 if(mode===12&&!classic){
 let bands=[...(past.match(/.{24}/g)||[]),data.next].map(s=>s.match(/../g).map(b=>parseInt(b,16)))
 let n=max(195,bands.length),f=2+D[4]%5
 let warp=(x,y)=>[x*307+31*S(5*y+V(3)*T)*C(2*x),y*318+23*S(5*x+y*4),0]
 loop(146,i=>{let x=i/72.5-1
 curve(86,t=>warp(x,2*t-1),i%5?.58:1.14)
 let q=warp(x,1);curve(12,t=>add(q,[3*S(t*6+i),t*(10+M[i%M.length].v[2]/9),0]),.84)
 })
 loop(n,j=>{
 let y=j*2/n-1,v=bands[Math.floor(j*bands.length/n)],o=M[j%M.length]
 let segment=[]
 loop(181,i=>{
 let x=i/90-1,r=H(x+.28*S(y*f),y),a=Math.atan2(y,x)
 let wave=C(26*r+f*S(f*a+V(6)*T)+v[0]/17)+.72*S(f*x*9+v[3]/24+6*S(y*4))+S(17*y+o.v[7]/183)
 let q=warp(x,y)
 if(wave>-.12)segment.push(q)
 if(wave<=-.12||i===180){if(segment.length>1)line(segment,2.1+v[5]/180);segment=[]}
 })
 })
 }
 if(mode===13){
 M.forEach(o=>{let p=loc(o),q=o.source<0?add(p,[o.v[3]/5,o.v[5]/5,0]):loc(M[o.source]),v=o.v
 let route=loop(9,i=>add(mix(p,q,i/8),polar(T*v[i]/256,S(i*PI/8)*(15+v[12]*.36))))
 loop(2+v[8]%6,j=>line(route.map((r,k)=>add(r,polar(k*2+j*.15,j*3))),j?.52:1.55))
 if(o.peer<0)dot(p,6,'black')
 })
 }
 if(mode===14){
 let systems=by.map((a,i)=>[...loc(a[0]),(a[0].v[6]-128)*2])
 M.forEach((o,i)=>{
 let p=loc(o),v=o.v
 out.push('<g data-storm="'+i+'">')
 loop(3,k=>{
 let q=add(p,polar(T*k/3,4+k*3))
 line(loop(172,j=>{let u=.13*(V(3)-.5),w=.14*(V(2)-.5)
 systems.forEach(([x,y,z,s],h)=>{let a=q[0]-x,b=q[1]-y,d=s/(540+a*a+b*b),sink=.06+.08*S(h+j*.018)
 u-=b*d+a*A(d)*sink;w+=a*d-b*A(d)*sink})
 let scale=3.65/(.2+H(u,w));q=add(q,[u*scale,w*scale,1]);return q}),k?.43:.76+v[1]/220)
 })
 out.push('</g>')
 })
 }
 if(mode===15){
 tapes.forEach((t,i)=>{
 let origin=anchors[i]
 by[i].forEach(({trace,peer,v},j)=>{
 let p=origin
 let path=trace.map((g,k)=>p=add(p,polar(T*g/47,4+t[k%t.length]/18,v[0]/64-2)))
 line(path,.88)
 if(!classic)loop(3,k=>line(path.map((q,l)=>add(q,polar(l*.23+i,2+k*3))),.41))
 if(!classic&&peer>=0)curve(36,u=>add(mix(origin,anchors[peer],u),polar(T*i/12,S(PI*u)*(v[3]-128))),.54)
 })
 if(!classic) t.forEach((b,j)=>line([add(origin,polar(T*j/t.length,9)),add(origin,polar(T*j/t.length,10+b/12))],1.13))
 dot(origin,5,'white')
 })
 }
 return {drawing:out.join(''),X,Y,label}
}
