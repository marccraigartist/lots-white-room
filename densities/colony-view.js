/* GPU surface renderer for the local deposit grammar; no external assets. */
const FOSSIL_COLOURS=['#d62f37','#ef7d22','#d5b000','#79ac2b','#13884b','#00a99c','#168fcd','#354fcb','#7444bb','#b03d9f','#ed5787','#985b32'];
const FOSSIL_RGB=FOSSIL_COLOURS.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255));
const shadedPigment=(pigment,factor,light=0)=>'rgb('+pigment.map(v=>Math.round(255*Math.max(0,Math.min(1,v*factor+(1-v)*light)))).join(',')+')';
const V=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),M=(a,k)=>a.map(v=>v*k),U=a=>M(a,1/(Math.hypot(...a)||1)),X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),clip=(x,a,b)=>Math.max(a,Math.min(b,x));
function curvePoint(m,t){let a=mix(m.p,m.c1,t),b=mix(m.c1,m.c2,t),c=mix(m.c2,m.end,t);return mix(mix(a,b,t),mix(b,c,t),t)}
class ColonyView{
 constructor(cv){
  this.cv=cv;this.gl=cv.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true})||cv.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});
  this.chunks=[];this.bounds=[];this.total=0;this.run=null;
  if(!this.gl){this.fallback=cv.getContext('2d',{alpha:false});return}
  let gl=this.gl,modern=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext;
  let vs=`precision highp float;
  ATTR vec3 aPos; ATTR vec3 aNorm; ATTR float aTone; ATTR vec3 aPigment;
  uniform vec3 offset,origin; uniform vec2 angles,scale,pan; uniform float deep; uniform mediump float colorMode; uniform vec3 roomColor;
  VARY mediump vec3 n; VARY mediump float tone; VARY mediump vec3 pos; VARY mediump vec3 pigment;
  vec3 turn(vec3 p){float c=cos(angles.x),s=sin(angles.x),q=cos(angles.y),r=sin(angles.y);float a=c*p.x-s*p.z,b=s*p.x+c*p.z;return vec3(a,q*p.y-r*b,r*p.y+q*b);}
  void main(){vec3 p=turn(aPos+offset-origin);n=turn(aNorm);tone=aTone;pos=aPos;pigment=colorMode>1.5?aPigment:roomColor;gl_Position=vec4(p.xy*scale+pan,-p.z/deep,1.0);}`;
  let fs=`precision mediump float; VARY mediump vec3 n; VARY mediump float tone; VARY mediump vec3 pos; VARY mediump vec3 pigment; uniform mediump float colorMode; OUT
  void main(){vec3 norm=normalize(n);if(!gl_FrontFacing)norm=-norm;
  vec3 light=normalize(vec3(-.48,.70,.67));float d=max(dot(norm,light),0.0);
  float rim=pow(1.0-abs(norm.z),2.0);
  float spec=pow(max(dot(norm,normalize(light+vec3(0.0,0.0,1.0))),0.0),23.0);
  float grain=0.016*sin(pos.x*116.0+sin(pos.z*83.0))*sin(pos.y*91.0);
  float v=clamp(tone*(.38+.66*d)-rim*.12+spec*.20+grain,.055,.97);
  vec3 colour=clamp(pigment*(.47+.60*d)*(.82+.18*tone)-rim*.055+vec3(spec*.28+grain),0.025,1.0);
  COLOR=vec4(colorMode<.5?vec3(v):colour,1.0);}`;
  const shader=(type,s)=>{let a=gl.createShader(type);gl.shaderSource(a,s);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a};
  if(modern){vs='#version 300 es\n'+vs.replaceAll('ATTR','in').replaceAll('VARY','out');fs='#version 300 es\n'+fs.replaceAll('VARY','in').replace('OUT','out vec4 result;').replace('COLOR','result')}
  else{vs=vs.replaceAll('ATTR','attribute').replaceAll('VARY','varying');fs=fs.replaceAll('VARY','varying').replace('OUT','').replace('COLOR','gl_FragColor')}
  let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));this.p=p;
  this.a={};for(let k of ['aPos','aNorm','aTone','aPigment'])this.a[k]=gl.getAttribLocation(p,k);
  this.u={};for(let k of ['offset','origin','angles','scale','pan','deep','colorMode','roomColor'])this.u[k]=gl.getUniformLocation(p,k);
  gl.useProgram(p);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(1,1,1,1);
 }
 clear(){let gl=this.gl;if(gl)for(let c of this.chunks){gl.deleteBuffer(c.vb);gl.deleteBuffer(c.ib)}this.chunks=[];this.bounds=[];this.fallbackData=[];this.run=null}
 load(run){
  this.clear();this.run=run;
  let by=Array.from({length:12},()=>[]);
  for(let m of run.marks)by[m.room].push(m);
  let gl=this.gl;
  for(let room=0;room<12;room++){
   let list=by[room],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],B=[];
   let chunk={room,v:[],i:[],ids:[],ends:[]};
   const flush=()=>{
    if(!chunk.ids.length)return;
    if(gl){let vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(chunk.v),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(chunk.i),gl.STATIC_DRAW);this.chunks.push({room,vb,ib,ids:chunk.ids,ends:chunk.ends})}
    chunk={room,v:[],i:[],ids:[],ends:[]}
   };
   for(let m of list){
    const [reach,turn,branch,thick,flat,rib,mem,porous,bias]=m.style;
    for(let t of [0,.25,.5,.75,1]){
     let p=curvePoint(m,t),rr=m.width*(1+flat*1.9+mem*3.8);
     for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]-rr);hi[j]=Math.max(hi[j],p[j]+rr)}
    }
    B.push({id:m.id,lo:lo.slice(),hi:hi.slice()});
    if(!gl){
     let N=7,points=[],sidePoints=[],radii=[];
     for(let j=0;j<=N;j++){
      let t=j/N,p=curvePoint(m,t),d=U(V(curvePoint(m,Math.min(1,t+.004)),curvePoint(m,Math.max(0,t-.004)),-1)),a=U(X(d,Math.abs(d[2])>.83?[0,1,0]:[0,0,1])),b=U(X(d,a)),theta=m.phase+m.twist*t,side=V(M(a,Math.cos(theta)),b,Math.sin(theta));
      let r=m.width*(.38+.62*Math.sin(Math.PI*t)**.65)*(1+.32*rib*(.5+.5*Math.cos(t*Math.PI*2*(3+rib*5)+m.phase)));
      points.push(p);radii.push(r*(1+flat*.7));if(mem>.33)sidePoints.push(V(p,side,r*(1+mem*4.8)*Math.sin(Math.PI*t)**.6));
     }
     this.fallbackData[m.id]={points,sidePoints,radii};continue
    }
    if(chunk.v.length/10>63000)flush();
    const vert=(p,n,c)=>{let id=chunk.v.length/10;chunk.v.push(...p,...n,c,...FOSSIL_RGB[m.actor%12]);return id};
    const tri=(a,b,c)=>chunk.i.push(a,b,c);
    let N=8+Math.round(4*turn),S=10,base=chunk.v.length/10,frames=[],tone=.30+.43*thick+.16*flat;
    if(membraneTone(mem))tone+=.02;
    for(let j=0;j<=N;j++){
     let t=j/N,p=curvePoint(m,t),d=U(V(curvePoint(m,Math.min(1,t+.003)),curvePoint(m,Math.max(0,t-.003)),-1));
     let u=U(X(d,Math.abs(d[2])>.85?[0,1,0]:[0,0,1])),v=U(X(d,u)),angle=m.twist*t+m.phase;
     let a=V(M(u,Math.cos(angle)),v,Math.sin(angle)),b=U(X(d,a));
     let radius=m.width*(.38+.62*Math.sin(Math.PI*t)**.65),corr=1+.32*rib*(.5+.5*Math.cos(t*Math.PI*2*(3+Math.round(rib*5))+m.phase));
     let ax=radius*(1+flat*1.8)*corr,ay=radius*(.98+.24*thick)*corr;
     frames.push({p,a,b,d,t,radius,ax,ay});
     for(let k=0;k<S;k++){
      let theta=k*2*Math.PI/S,c=Math.cos(theta),s=Math.sin(theta),lobes=1+.10*rib*Math.cos(theta*(3+Math.round(m.texture%4))+m.phase);
      let q=V(V(p,a,ax*c*lobes),b,ay*s*lobes);
      let nor=U(V(M(a,c/ax),b,s/ay));let shade=tone*(.89+.11*Math.cos(2*Math.PI*t*(3+rib*3)+m.phase));
      vert(q,nor,shade);
     }
    }
    for(let j=0;j<N;j++)for(let k=0;k<S;k++){let a=base+j*S+k,b=base+j*S+(k+1)%S,c=a+S,d=b+S;tri(a,b,c);tri(b,d,c)}
    let start=vert(frames[0].p,M(frames[0].d,-1),tone),end=vert(frames[N].p,frames[N].d,tone);
    for(let k=0;k<S;k++){tri(start,base+(k+1)%S,base+k);tri(end,base+N*S+k,base+N*S+(k+1)%S)}
    // Organic laminae grow directly from the same curved core. A porous palette
    // removes local panels, leaving a scalloped lattice rather than another tube.
    if(mem>.27){
     let ribbon=chunk.v.length/10,rows=4,side=m.texture%2?1:-1;
     for(let j=0;j<=N;j++){
      let f=frames[j],t=f.t,span=m.width*(.7+mem*5.9)*Math.sin(Math.PI*t)**.7;
      for(let k=0;k<rows;k++){
       let u=k/(rows-1),off=span*u*(1+.16*Math.sin(t*18+m.phase)),rise=span*(.13+.27*turn)*Math.sin(Math.PI*u)*Math.sin(t*8+m.phase);
       let p=V(V(f.p,f.a,side*(f.ax*.73+off)),f.b,rise);
       vert(p,U(V(M(f.b,side),f.a,-.3*Math.cos(t*8+m.phase))),.43+.26*flat-.18*u+.12*Math.cos(t*9+m.phase));
      }
     }
     for(let j=0;j<N;j++)for(let k=0;k<rows-1;k++){
      let hole=porous>.57&&k>0&&((j+m.texture+k*7)%5)<Math.floor(porous*4);
      if(hole)continue;let a=ribbon+j*rows+k,b=a+1,c=a+rows,d=c+1;tri(a,b,c);tri(b,d,c)
     }
    }
    // Thin spurs belong to the very same deposit. An independent palette may
    // choose a softer membrane or a skeletal fringe, or neither.
    if(porous>.42||rib>.64){
     let count=2+Math.floor(rib*4+porous*2);
     for(let k=1;k<=count;k++){
      let f=frames[Math.min(N-1,Math.max(1,Math.round(k*N/(count+1))))],side=(k+m.texture)%2?1:-1,length=m.width*(1.0+3.0*porous+1.2*rib),origin=V(f.p,f.a,side*f.ax*.72);
      let tip=V(V(origin,f.a,side*length),f.d,length*(.28+.4*turn)),mid=mix(origin,tip,.55),th=m.width*(.15+.19*thick),sides=5,idx=chunk.v.length/10,d=U(V(tip,origin,-1)),u=U(X(d,f.b)),v=U(X(d,u));
      for(let j=0;j<3;j++){let p=[origin,mid,tip][j],rr=th*[1,.75,.14][j];for(let q=0;q<sides;q++){let a=q*2*Math.PI/sides,n=V(M(u,Math.cos(a)),v,Math.sin(a));vert(V(p,n,rr),n,.35+.30*thick)}}
      for(let j=0;j<2;j++)for(let q=0;q<sides;q++){let a=idx+j*sides+q,b=idx+j*sides+(q+1)%sides,c=a+sides,d=b+sides;tri(a,b,c);tri(b,d,c)}
     }
    }
    chunk.ids.push(m.id);chunk.ends.push(chunk.i.length);
   }
   flush();this.bounds.push(B)
  }
 }
 draw(age,focus,yaw,pitch,zoom,panX,panY,colorMode=1){
  let cv=this.cv,w=Math.max(1,Math.round(cv.clientWidth*Math.min(2,devicePixelRatio||1))),h=Math.max(1,Math.round(cv.clientHeight*Math.min(2,devicePixelRatio||1)));
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  let gl=this.gl;
  if(gl){gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
  else if(this.fallback){this.fallback.fillStyle='#fff';this.fallback.fillRect(0,0,w,h)}
  if(!this.run||!age)return {visible:0,components:12,exchanges:0,hybrids:0};
  let run=this.run,n=Math.min(run.rounds,Math.floor(age)),r=Math.min(run.rounds-1,n),prev=n?run.history[n-1]:null,next=run.history[r],f=n===run.rounds?1:age-n,motion=next.motion||[],offset=prev?prev.offsets:run.startOffsets,comp=prev?.components??12,visible=prev?.count??0,phase=f;
  if(n===run.rounds){offset=prev.offsets;comp=prev.components;visible=prev.count;phase=1}
  else if(motion.length&&f<.29){let z=f/.29*motion.length,i=Math.min(motion.length-1,Math.floor(z)),g=z-i,a=i?motion[i-1].offsets:offset,b=motion[i].offsets;offset=a.map((p,k)=>mix(p,b[k],g));comp=i?motion[i-1].components:comp;phase=0;}
  else{offset=next.offsets;phase=motion.length?(f-.29)/.71:f;visible=Math.floor(visible+(next.count-visible)*phase);if(motion.length)comp=motion.at(-1).components;for(let b of run.bonds)if(b.round===r+1&&b.stage==='growth'&&b.at<=visible)comp=b.components}
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  let search=(a,target)=>{let l=0,h=a.length;while(l<h){let m=(l+h)>>1;if(a[m]<target)l=m+1;else h=m}return l}
  // Bounds follow occupied material, not empty room shells. A focused-room view
  // permits close inspection of the twelve distinct material palettes.
  for(let room=0;room<12;room++){
   if(focus>=0&&room!==focus)continue;let b=this.bounds[room];let l=0,h=b.length;
   while(l<h){let m=(l+h)>>1;if(b[m].id<visible)l=m+1;else h=m}
   if(l){let q=b[l-1];for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q.lo[j]+offset[room][j]);hi[j]=Math.max(hi[j],q.hi[j]+offset[room][j])}}
  }
  if(!Number.isFinite(lo[0]))return {visible,components:comp,exchanges:prev?.exchanges??0,hybrids:prev?.hybrids??0};
  let origin=mix(lo,hi,.5),rad=Math.max(.26,Math.hypot(...V(hi,lo,-1))*.5);
  let extentX=0,extentY=0,C=Math.cos(yaw),S=Math.sin(yaw),Q=Math.cos(pitch),R=Math.sin(pitch);
  for(let xx of [lo[0],hi[0]])for(let yy of [lo[1],hi[1]])for(let zz of [lo[2],hi[2]]){
   let [x,y,z]=V([xx,yy,zz],origin,-1),a=C*x-S*z,b=S*x+C*z;extentX=Math.max(extentX,Math.abs(a));extentY=Math.max(extentY,Math.abs(Q*y-R*b));
  }
  let px=Math.min(w/Math.max(.25,extentX),h/Math.max(.25,extentY))*.87*zoom;
  if(gl){
   gl.useProgram(this.p);let a=this.a,u=this.u;
   gl.uniform3fv(u.origin,origin);gl.uniform2f(u.angles,yaw,pitch);gl.uniform2f(u.scale,px/w,px/h);gl.uniform2f(u.pan,2*panX/cv.clientWidth,-2*panY/cv.clientHeight);gl.uniform1f(u.deep,rad*3+2);gl.uniform1f(u.colorMode,colorMode);
   for(let c of this.chunks){if(focus>=0&&c.room!==focus)continue;let count=search(c.ids,visible);if(!count)continue;
    gl.uniform3fv(u.offset,offset[c.room]);gl.uniform3fv(u.roomColor,FOSSIL_RGB[c.room]);gl.bindBuffer(gl.ARRAY_BUFFER,c.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,c.ib);
    gl.enableVertexAttribArray(a.aPos);gl.vertexAttribPointer(a.aPos,3,gl.FLOAT,false,40,0);gl.enableVertexAttribArray(a.aNorm);gl.vertexAttribPointer(a.aNorm,3,gl.FLOAT,false,40,12);gl.enableVertexAttribArray(a.aTone);gl.vertexAttribPointer(a.aTone,1,gl.FLOAT,false,40,24);gl.enableVertexAttribArray(a.aPigment);gl.vertexAttribPointer(a.aPigment,3,gl.FLOAT,false,40,28);
    gl.drawElements(gl.TRIANGLES,c.ends[count-1],gl.UNSIGNED_SHORT,0);
   }
  }else if(this.fallback){
   let ctx=this.fallback,scale=px/2,c=Math.cos(yaw),s=Math.sin(yaw),q=Math.cos(pitch),t=Math.sin(pitch),dpr=w/cv.clientWidth,
    project=(m,p)=>{let [x,y,z]=V(V(p,offset[m.room]),origin,-1),a=c*x-s*z,b=s*x+c*z;return [w/2+scale*a+panX*dpr,-scale*(q*y-t*b)+h/2+panY*dpr,t*y+q*b]};
   let list=[],N=7,detail=zoom>=.7;
   for(let m of run.marks){if(m.id>=visible)break;if(focus>=0&&m.room!==focus)continue;
    let pigment=colorMode?FOSSIL_RGB[colorMode===1?m.room:m.actor%12]:null;
    let [reach,turn,branch,thick,flat,rib,mem,porous,bias]=m.style,cache=this.fallbackData[m.id],pts=cache.points.map(p=>project(m,p)),sidePts=cache.sidePoints.map(p=>project(m,p)),radii=cache.radii.map(r=>Math.max(.24,r*scale));
    for(let j=0;j<N;j++){
     let a=pts[j],b=pts[j+1],radius=(radii[j]+radii[j+1])*.5,z=(a[2]+b[2])*.5,shade=Math.round(120+80*thick+36*flat+21*Math.sin(j*.78+m.phase));
     list.push({a,b,radius,z,shade,thick,rib,pigment});
     if(detail&&sidePts.length&&((porous<.62)||((j+m.texture)%5>1)))list.push({face:[a,b,sidePts[j+1],sidePts[j]],pigment,z:z-.002,shade:Math.round(211+25*flat+9*Math.cos(j+m.phase))});
     if(detail&&(porous>.55||rib>.69)&&j>0&&j<N-1&&(j+m.texture)%2===0){
      let dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,side=(m.texture+j)%2?1:-1,rr=radius*(1.1+porous*2.9);
      list.push({a,b:[a[0]+side*dy/l*rr,a[1]-side*dx/l*rr,z],radius:Math.max(.24,radius*.18),z:z+.001,pigment,shade:115,thick:0,rib:0});
     }
    }
   }
   list.sort((a,b)=>a.z-b.z);ctx.lineJoin='round';ctx.lineCap='round';
   const stroke=(a,b,w,col)=>{ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()};
   for(let o of list){
    if(o.face){ctx.beginPath();o.face.forEach((a,i)=>i?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1]));ctx.closePath();let g=o.shade;ctx.fillStyle=o.pigment?shadedPigment(o.pigment,.83,.40):'rgb('+g+','+g+','+g+')';ctx.fill();ctx.lineWidth=.35*dpr;ctx.strokeStyle=o.pigment?shadedPigment(o.pigment,.60):'#8b8b8b';ctx.stroke();continue}
    let r=o.radius,g=clip(o.shade,60,232);
    stroke(o.a,o.b,2*r+.50*dpr,o.pigment?shadedPigment(o.pigment,r>.7*dpr?.63:.86):r>.7*dpr?'#343434':'#555');
    if(r>.58*dpr){stroke(o.a,o.b,1.58*r,o.pigment?shadedPigment(o.pigment,.75+g/750,.10):'rgb('+g+','+g+','+g+')');if(r>1.2*dpr){let off=Math.min(r*.35,2.8*dpr),hi=Math.min(247,g+55);
      stroke([o.a[0]-off,o.a[1]-off],[o.b[0]-off,o.b[1]-off],r*.45,o.pigment?shadedPigment(o.pigment,1.0,.40):'rgb('+hi+','+hi+','+hi+')')}}
   }
  }
  return {visible,components:comp,exchanges:n===run.rounds?prev.exchanges:Math.floor((prev?.exchanges||0)+(next.exchanges-(prev?.exchanges||0))*phase),hybrids:n===run.rounds?prev.hybrids:Math.floor((prev?.hybrids||0)+(next.hybrids-(prev?.hybrids||0))*phase)};
 }
}
function membraneTone(n){return n>.6}
