/* Real-time anatomical studio renderer. Smooth mesh/UV skin, depth-tested polished metal.
   All shading is local; no third-party runtime or API. */
const HumanStudio=(()=>{
'use strict';
const VS=`#version 300 es
precision highp float;
in vec3 aPos;in vec3 aNorm;in vec2 aUV;in float aCap;
uniform mat3 uRot;uniform vec3 uCenter;uniform vec2 uScale;uniform vec2 uPan;
out vec3 vNorm;out vec3 vWorldNorm;out vec3 vPos;out vec2 vUV;out float vCap;
void main(){vec3 p=uRot*(aPos-uCenter);gl_Position=vec4(p.xy*uScale+uPan,-p.z*.045,1.);vNorm=normalize(uRot*aNorm);vWorldNorm=normalize(aNorm);vPos=aPos;vUV=aUV;vCap=aCap;}`;
const FS=`#version 300 es
precision highp float;
in vec3 vNorm;in vec3 vWorldNorm;in vec3 vPos;in vec2 vUV;in float vCap;
uniform sampler2D uTex;uniform int uMode;uniform vec3 uColor;uniform vec3 uEye;uniform float uRadius;
out vec4 frag;
float sat(float x){return clamp(x,0.,1.);}
float noise(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec3 N=normalize(vNorm),V=vec3(0,0,1);
 vec3 L=normalize(vec3(-.73,.92,1.12)),F=normalize(vec3(.75,.12,.84)),R=normalize(vec3(.45,.70,-1.));
 float key=sat(dot(N,L)),fill=sat(dot(N,F)),rim=sat(dot(N,R)),nv=sat(dot(N,V));
 vec3 result;
 if(uMode==0){
   // SRGB texture is converted to linear light. Broad key and fill simulate a white studio.
   vec3 skin=pow(texture(uTex,vUV).rgb,vec3(2.2));
   if(vCap>.5)skin=pow(vec3(.74,.58,.49),vec3(2.2));
   float detail=noise(floor(vUV*2100.))-.5;
   skin*=1.+detail*.035;
   vec3 light=vec3(.34)+key*vec3(.85,.80,.75)+fill*vec3(.23,.29,.34)+rim*vec3(.16,.13,.10);
   float broad=pow(sat(dot(N,normalize(L+V))),18.)*.060;
   float glint=pow(sat(dot(N,normalize(F+V))),42.)*.024;
   float scatter=pow(1.-nv,2.5)*.025*key;
   result=skin*light+vec3(broad+glint)+vec3(scatter,.45*scatter,.25*scatter);
 }else if(uMode==2){
   vec3 direction=normalize(vPos-uEye);
   float rr=length(direction.xy);float front=direction.z;
   // An anatomically seated eye with a radial iris, dark limbal ring and damp specular highlights.
   float iris=(1.-smoothstep(.445,.47,rr))*step(.60,front);
   float pupil=(1.-smoothstep(.176,.19,rr))*iris;
   float theta=atan(direction.y,direction.x);
   float fleck=.5+.25*sin(theta*49.+rr*44.)+.13*sin(theta*87.-rr*23.);
   vec3 amber=mix(vec3(.10,.052,.023),vec3(.34,.21,.075),fleck);
   amber*=1.-.65*smoothstep(.35,.46,rr);
   vec3 sclera=vec3(.78,.73,.68)*(1.-.18*smoothstep(.58,1.,rr));
   vec3 c=mix(sclera,amber,iris);c=mix(c,vec3(.008,.006,.005),pupil);
   result=c*(.52+.48*key+.18*fill)+vec3(.18*pow(sat(dot(N,normalize(L+V))),85.)+.07*pow(sat(dot(N,normalize(F+V))),50.));
 }else{
   // Reflective studio panels, polished metallic reflectance and Fresnel.
   vec3 D=reflect(-V,N);
   float a=atan(D.y,D.x);
   float panel1=exp(-pow((D.x+.49)/.26,2.))*smoothstep(-.78,-.42,D.y)*(1.-smoothstep(.66,.95,D.y));
   float panel2=exp(-pow((D.x-.68)/.22,2.))*smoothstep(-.7,-.3,D.y);
   float panel3=exp(-pow((D.y-.82)/.20,2.));
   float strips=pow(.5+.5*sin(a*2.6+D.z*2.7),3.);
   float sky=.20+.22*sat(D.y)+.12*strips+1.16*panel1+.66*panel2+.58*panel3;
   vec3 metal=pow(uColor,vec3(2.2));
   float fres=pow(1.-nv,4.);
   result=metal*sky*(.52+.48*key)+vec3(.10*fres+.09*pow(sat(dot(N,normalize(L+V))),70.));
 }
 // Filmic but non-crushing: preserve bright metal and subtle skin tones.
 result=clamp(result,0.,1.);
 frag=vec4(pow(result,vec3(1./2.2)),1.);
}`;
const T=Territory;
function make(canvas,onDirty){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,depth:true,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL 2 is needed for the anatomical studio. Please use a current Safari or Chrome.');
 function shader(t,s){let q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q;}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VS));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const a={},u={};for(let x of ['aPos','aNorm','aUV','aCap'])a[x]=gl.getAttribLocation(program,x);for(let x of ['uRot','uCenter','uScale','uPan','uTex','uMode','uColor','uEye','uRadius'])u[x]=gl.getUniformLocation(program,x);
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(1,1,1,1);
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([197,153,129,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const photo=new Image();photo.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);onDirty();};photo.onerror=()=>onDirty('Skin photograph could not load');photo.src='human-skin.jpg';
 let body=null,eyeBuffers=[],metal=[];
 function dispose(b){if(!b)return;for(let x of b.buffers)gl.deleteBuffer(x);gl.deleteVertexArray(b.vao);}
 function bufferMesh(m){
   let vao=gl.createVertexArray();gl.bindVertexArray(vao);let buffers=[];
   function attrib(name,arr,count){let b=gl.createBuffer();buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);gl.enableVertexAttribArray(a[name]);gl.vertexAttribPointer(a[name],count,arr instanceof Uint8Array?gl.UNSIGNED_BYTE:gl.FLOAT,false,0,0);}
   const n=m.positions.length/3;attrib('aPos',m.positions,3);attrib('aNorm',m.normals,3);attrib('aUV',m.texcoords??new Float32Array(n*2),2);attrib('aCap',m.caps??new Uint8Array(n),1);
   const ib=gl.createBuffer();buffers.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);gl.bindVertexArray(null);
   return {vao,buffers,count:m.indices.length,type:m.indices instanceof Uint32Array?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
 }
 function sphere(c,r){let p=[],n=[],ix=[],l=30,w=48;for(let i=0;i<=l;i++){let y=Math.cos(i*Math.PI/l),rr=Math.sin(i*Math.PI/l);for(let j=0;j<=w;j++){let t=j*Math.PI*2/w,nn=[rr*Math.cos(t),y,rr*Math.sin(t)];n.push(...nn);p.push(...T.add(c,T.mul(nn,r)));}}
 for(let i=0;i<l;i++)for(let j=0;j<w;j++){let k=i*(w+1)+j;ix.push(k,k+1,k+w+1,k+1,k+w+2,k+w+1);}
 return bufferMesh({positions:new Float32Array(p),normals:new Float32Array(n),indices:new Uint16Array(ix)});}
 function setBody(d){dispose(body);eyeBuffers.forEach(e=>dispose(e.buf));body=bufferMesh(d.mesh);eyeBuffers=d.eyes.map(e=>({...e,buf:sphere(e.c,e.r*.995)}));}
 function setMetal(edges){
   metal.forEach(e=>dispose(e.buf));metal=[];
   for(let edge of edges){const {rings,color}=edge,p=[],n=[],ix=[],sides=rings[0].length;
     for(let i=0;i<rings.length;i++){const ring=rings[i],cent=T.mul(ring.reduce(T.add),1/sides);for(let j=0;j<sides;j++){const pt=ring[j];p.push(...pt);n.push(...T.unit(T.sub(pt,cent)));}}
     for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){let a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;ix.push(a,c,b,b,c,d);}
     // End caps
     for(let j=1;j<sides-1;j++){ix.push(0,j+1,j);let a=(rings.length-1)*sides;ix.push(a,a+j,a+j+1);}
     metal.push({color,buf:bufferMesh({positions:new Float32Array(p),normals:new Float32Array(n),indices:new Uint16Array(ix)})});
   }
 }
 function drawMesh(buf,mode,color,eye,radius){gl.uniform1i(u.uMode,mode);gl.uniform3fv(u.uColor,color??[1,1,1]);gl.uniform3fv(u.uEye,eye??[0,0,0]);gl.uniform1f(u.uRadius,radius??0);gl.bindVertexArray(buf.vao);gl.drawElements(gl.TRIANGLES,buf.count,buf.type,0);}
 function render(opt){const {W,H,dpr,yaw,pitch,viewCenter,viewSpan,scaleFactor,pan,bodyVisible}=opt;
 let dw=Math.max(1,Math.round(W*dpr)),dh=Math.max(1,Math.round(H*dpr));if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh;}
 gl.viewport(0,0,dw,dh);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
 let c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);gl.uniformMatrix3fv(u.uRot,false,new Float32Array([c,-sp*s,cp*s,0,cp,sp,-s,-sp*c,cp*c]));gl.uniform3fv(u.uCenter,viewCenter);
 let S=Math.min(H,W*1.5)*.88/viewSpan*scaleFactor;gl.uniform2fv(u.uScale,[2*S/W,2*S/H]);gl.uniform2fv(u.uPan,[2*pan[0]/W,-2*pan[1]/H]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(u.uTex,0);
 if(bodyVisible&&body){drawMesh(body,0);for(let e of eyeBuffers)drawMesh(e.buf,2,null,e.c,e.r);}
 for(let e of metal)drawMesh(e.buf,1,e.color.map(x=>x/255));
 gl.bindVertexArray(null);
 }
 function clear(){dispose(body);body=null;eyeBuffers.forEach(e=>dispose(e.buf));eyeBuffers=[];setMetal([]);}
 return {setBody,setMetal,render,clear};
}
return {make};
})();
