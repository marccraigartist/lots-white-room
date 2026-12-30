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
 let m=v[2]%N
 loop(N,i=>{
 let j2=weyl(i,N,m)
 if(i>=j2)return
 let p=fn(i/N),q=fn(j2/N)
 curve(36,t=>add(mix(p,q,t),[0,17*S(PI*t),58*S(PI*t)*C(i)]),.53)
 })
 let yarn=seq(N*18,t=>fn(t))
 thread(yarn,3.2);line(yarn,1.45,'none',false,'white')
 if(type!==1&&j%3===0)loop(N,i=>{let p=fn(i/N);curve(16,t=>add(p,polar(t*T,3.5)),1.3)})
 }
 }
 if(mode===2){
 const type=D[2]%6
 label=['Pectoral','Chandelier pair','Signet','Split cuff','Orbit brooch','Reliquary'][type]
 const roots=by.map((a,i)=>{
 let o=a[0],f=T*(i+.65*o.v[1]/256)/12+V(1)*T,r=.41+.52*o.v[5]/255
 return [r*C(f),r*S(f)]
 })
 const params=roots.map(([x,y])=>[x/(x*x+y*y),-y/(x*x+y*y)])
 data.euler={parameters:params,roots}
 // Marching squares on log |P|. Interpolation is for display only.
 if(!data.wire){
 let n=106,step=3.4/n,xy=i=>i*step-1.7
 let field=loop(n+1,i=>loop(n+1,j=>Math.log(H(...euler(params,xy(i),xy(j)))+1e-16)))
 let levels=loop(26,i=>-3.8+i*.32)
 let wires=levels.map(l=>{
 let segments=[]
 for(let x=0;x<n;x++)for(let y=0;y<n;y++){
 let f=[field[x][y],field[x+1][y],field[x+1][y+1],field[x][y+1]]
 let p=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],q=[]
 for(let j=0;j<4;j++){
 let k=(j+1)%4
 if((f[j]<l)!==(f[k]<l))q.push(mix(p[j],p[k],(l-f[j])/(f[k]-f[j])).map(xy))
 }
 if(q.length===4&&((f.reduce((a,b)=>a+b)/4<l)!==(f[0]<l)))q.push(q.shift())
 for(let i=0;i<q.length;i+=2)segments.push([q[i],q[i+1]])
 }
 return segments
 })
 Object.defineProperty(data,'wire',{value:wires})
 }
 function gem(p,r,i){
 let n=5+M[i%M.length].v[3]%5
 let ring=(k,h)=>loop(n,j=>add(p,polar(T*(j+.5)/n,r*k,r*h)))
 let a=ring(1,0),b=ring(.51,.72)
 line(a,1.25,'white',true);line(b,.86,i%3?'white':'black',true)
 a.forEach((q,j)=>line([q,b[j],a[(j+1)%n]],.74))
 }
 function chain(p,q,n,w){
 let a=p
 loop(n,i=>{let b=mix(p,q,(i+1)/n);oval(mix(a,b,.5),H(b[0]-a[0],b[1]-a[1])*.69,w*(i%2?.44:1),Math.atan2(b[1]-a[1],b[0]-a[0]),'none',1.36);a=b})
 }
 function jewel(fn,scale){
 data.wire.forEach((s,j)=>{
 let d=s.map(pair=>'M'+pair.map(([x,y])=>point(fn(x,y,j*.84))).join('L')).join('')
 if(d)out.push('<path fill="none" stroke="black" stroke-width="'+(j%5?.77:1.9)+'" d="'+d+'"/>')
 })
 roots.forEach(([x,y],i)=>{
 let p=fn(x,y,0),q=fn(...roots[(i+1)%12],0)
 curve(28,t=>add(mix(p,q,t),[0,scale*.06*S(PI*t),-12*S(PI*t)]),1.22)
 gem(p,scale*(.038+.06*M[i].v[4]/255),i)
 })
 }
 if(type===0||type===5){
 let r=type?119:202,h=type?125:80
 for(let s of [-1,1]){
 let index=s<0?8:10
 let [px,py]=roots[index]
 let p=[px*r,h+py*r*(type?1:.72)+px*px*32,53*px*px]
 let anchor=[s*r*.65,h-r*.62,0]
 chain(p,anchor,6,3.25);p=anchor
 for(let i=0;i<9;i++){
 let q=[s*(r*.65+115*S((i+1)*.2)),h-r*.62-(i+1)*28,80*i/9]
 chain(p,q,3,4);p=q
 }
 }
 jewel((x,y,z)=>[x*r,h+y*r*(type?1:.72)+x*x*32,z+53*x*x],r)
 for(let i=0;i<12;i++){
 let [x,y]=roots[i];if(y<.11)continue
 let p=[x*r,h+y*r*(type?1:.72)+x*x*32,53*x*x],q=[x*r*1.14,h+r*(type?1.27:.96)+M[i].v[2]*.27,0]
 chain(p,q,12,2.9);gem(q,7+M[i].v[1]/26,i)
 }
 }
 if(type===1)for(let s of [-1,1]){
 let x=s*128
 curve(45,t=>[x+22*C(4.7*t),-235+42*S(4.7*t),15*S(t*T)],2.2)
 gem([x,-277,0],14,3);chain([x,-259,0],[x+83*s*roots[9][0],-47+135*roots[9][1],32*roots[9][0]*roots[9][1]],12,4)
 jewel((u,v,z)=>[x+83*s*u,-47+135*v,z+32*u*v],116)
 roots.forEach(([u,v],i)=>{if(v>0){let p=[x+83*s*u,-47+135*v,32*u*v],q=[x+96*s*u,142+M[i].v[2]*.49,0];chain(p,q,18,3);gem(q,10,i)}})
 }
 if(type===2||type===3){
 let r=170
 loop(30,j=>curve(120,t=>{let a=(type===2?T:5.4)*(t-.5)
 return [r*S(a),75*C(a)+(j-15)*(type===2?2:5)+16*S(a*3+j*.15),r*C(a)]},j%6?.75:2))
 jewel((x,y,z)=>[r*S(x*1.25),y*(type===2?96:149)+75*C(x*1.25),r*C(x*1.25)+z],173)
 }
 if(type===4){
 line([[-239,0,0],[237,0,0],[213,8,0],[-239,0,0]],2)
 loop(12,i=>{let [x,y]=roots[i];curve(32,t=>[x*270*t,y*271*t,34*S(PI*t)],1.25);gem([270*x,271*y,0],9,i)})
 jewel((x,y,z)=>[x*210,y*210,z+98*(1-x*x-y*y)],211)
 }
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
 let m=1+v[2]%7,n=1+v[4]%7
 for(let h of [m+n,A(m-n)])curve(42,t=>add(p,[s*.34*(2*t-1),s*(-.62+.064*S(h*t*PI)),0]),.9)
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
 let phases=productPhases(v.slice(0,4).map(a=>T*a/256),v.slice(4,8).map(a=>T*a/256))
 phases.forEach((a,j)=>{let tip=add(q,polar(a,r*(1.18+v[j]/180),j));curve(18,t=>add(mix(q,tip,t),polar(a+1.57,6*S(t*PI))),.65);dot(tip,1.37)})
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
 GLN.imports.forEach((name,j)=>{
 let a=towers[j%12],b=towers[(j+name.split('.').length)%12],h=13*name.split('.').length
 curve(28,t=>add(mix([a.x,a.y-a.h,a.z],[b.x,b.y-b.h,b.z],t),[j%9,-h*S(t*PI),j%14]),.72)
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
 let weights=M.map(o=>o.depth).sort((a,b)=>a-b)
 let f=2+D[0]%9,prev=loop(180,()=>35),phase=0
 loop(data.rounds,r=>{
 let layer=M.filter(o=>o.r===r)
 phase+=layer[0].v[5]*.00045
 loop(5,k=>{
 prev=prev.map((v,i)=>{let o=layer[Math.floor(i*layer.length/180)]
 return .988*v+1.05*S(weights[Math.floor(i*M.length/180)]*T*i/180+phase)+2+o.v[2]/71+1.7*S(f*T*i/180+phase)+.65*C(i*2.4+o.v[4])})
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
 h*=diagonal(i%12,v[5]%13,1+v[6]/226);let floor=poly.map(warp),roof=floor.map(q=>add(q,[0,-h,0]))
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
 for(let shift of [0,1]){let z=t+shift*.28/count;line([mix(...pair,z),mix(...prev,1-z-.5/count)],shift?.54:1.27)}})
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
 if(j>6)return;let phases=B.slice(0,4).map(x=>x*T/256),f=productPhases(phases,phases)[i]+j*.009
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
 let u=(v[1]-128)/160
 curve(24,k=>body(t+S(k*PI)*.024,u*(2*k-1)),.82)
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
 let grid=productPhases(bands.at(-1).map(v=>v*T/256),B.slice(0,12).map(v=>v*T/256));let n=max(195,bands.length),f=2+D[4]%5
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
 let wave=.94*C(grid[(j%12)*12+i%12]+f*a)+C(26*r+f*S(f*a+V(6)*T)+v[0]/17)+.72*S(f*x*9+v[3]/24+6*S(y*4))+S(17*y+o.v[7]/183)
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
 let inverse=loop(9,i=>add(mix(p,q,i/8),polar(-T*v[i]/256,S(i*PI/8)*44/(.35+v[i+2]/128))))
 line(inverse,1.2);route.forEach((p,k)=>line([p,inverse[k]],.47))
 if(o.peer<0)dot(p,6,'black')
 })
 }
 if(mode===14){
 let drift=loop(172,j=>mainTerm(by.map(a=>a[0].v[4]/13-9),1+j/24));let systems=by.map((a,i)=>[...loc(a[0]),(a[0].v[6]-128)*2])
 M.forEach((o,i)=>{
 let p=loc(o),v=o.v
 out.push('<g data-storm="'+i+'">')
 loop(3,k=>{
 let q=add(p,polar(T*k/3,4+k*3))
 line(loop(172,j=>{let u=.035*drift[j][0],w=.035*drift[j][1]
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
 by[i].forEach(({name},j)=>{
 let p=origin
 name.split('.').forEach((part,k)=>{let q=add(p,polar(T*j/by[i].length+.19*k,7+part.length*2));line([p,q],1.2);dot(q,1.5);p=q})
 })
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
