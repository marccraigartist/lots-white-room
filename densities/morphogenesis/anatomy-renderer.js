/* Neutral rendering of emitted swept surfaces. No procedural plant models or ornament
   are added. Every rendered surface belongs to a cell or explicit junction in the trace. */
(function(root){
'use strict';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),scale=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],unit=a=>{const n=Math.hypot(...a);return n>1e-10?scale(a,1/n):[0,1,0]};
const mix=(a,b,t)=>add(scale(a,1-t),scale(b,t)),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const curve=(c,t)=>mix(mix(c.p,c.m,t),mix(c.m,c.q,t),t);
const tangent=(c,t)=>unit(add(scale(sub(c.m,c.p),1-t),scale(sub(c.q,c.m),t)));
function basis(c,t){
 const d=tangent(c,t);let u=sub(c.u,scale(d,dot(c.u,d)));
 if(Math.hypot(...u)<1e-8)u=cross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0]);
 u=unit(u);const v=unit(cross(d,u)),a=c.twist*t;
 return [add(scale(u,Math.cos(a)),scale(v,Math.sin(a))),add(scale(v,Math.cos(a)),scale(u,-Math.sin(a)))];
}
function surface(c,t,phi,b){
 const [u,v]=b||basis(c,t),r=(c.r0*(1-t)+c.r1*t)*(1+(c.belly-1)*Math.sin(Math.PI*t));
 const fold=1+c.fold*Math.sin(Math.PI*t)*Math.cos(c.ribs*phi+c.twist*t);
 return add(curve(c,t),add(scale(u,r*fold*Math.cos(phi)),scale(v,r*fold*c.aspect*Math.sin(phi))));
}
function hsv(h,s,v){
 h=((h%1)+1)%1;const i=Math.floor(h*6),f=h*6-i,p=v*(1-s),q=v*(1-f*s),t=v*(1-(1-f)*s);
 return [[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6];
}
function material(c,o,mono,selected){
 const shade=(c.shade??128)/255,base=.46+.29*shade;
 let rgb=mono?[base*1.02,base*1.01,base*.98]:hsv((o?.color??64)/255,.24+.15*shade,.66+.16*shade);
 if(selected!==null&&selected!==c.org)rgb=rgb.map((x,i)=>x*.32+.65);
 return rgb;
}
function meshFor(frame,mono,selected,lines=false){
 const verts=[],inds=[],all=[...frame.cells,...(frame.bridges||[])],orgs=new Map(frame.organisms.map(o=>[o.id,o]));
 const rings=all.length>220?6:all.length>100?8:11,sides=all.length>220?12:all.length>100?16:22;
 const put=(p,n,col,anchor)=>{verts.push(...p,...n,...col,...anchor);return verts.length/12-1};
 for(const c of all){
  const col=material(c,orgs.get(c.org),mono,selected),born=c.born===frame.round,anchor=p=>born?c.p:p;
  if(lines){
   const clr=mono?[.18,.20,.19]:material(c,orgs.get(c.org),false,selected).map(x=>x*.65);
   let p=c.p;for(let j=1;j<=10;j++){const q=curve(c,j/10);put(p,[0,0,1],clr,anchor(p));put(q,[0,0,1],clr,anchor(q));p=q;}continue;
  }
  const start=verts.length/12,grid=[],centers=[];
  for(let i=0;i<=rings;i++){
   const t=i/rings,b=basis(c,t),row=[];centers.push(curve(c,t));
   for(let j=0;j<sides;j++)row.push(surface(c,t,j/sides*Math.PI*2,b));
   grid.push(row);
  }
  for(let i=0;i<=rings;i++)for(let j=0;j<sides;j++){
   const p=grid[i][j],dr=sub(grid[i][(j+1)%sides],grid[i][(j+sides-1)%sides]),dl=sub(grid[Math.min(rings,i+1)][j],grid[Math.max(0,i-1)][j]);
   let n=unit(cross(dr,dl));if(dot(n,sub(p,centers[i]))<0)n=scale(n,-1);
   // Slight variation is tied to the actual emitted profile, not added geometry.
   const crest=.94+.06*Math.cos(c.ribs*j/sides*Math.PI*2+c.twist*i/rings);
   put(p,n,col.map(x=>x*crest),anchor(p));
  }
  for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
   const a=start+i*sides+j,b=start+i*sides+(j+1)%sides,d=start+(i+1)*sides+j,e=start+(i+1)*sides+(j+1)%sides;
   inds.push(a,b,d,b,e,d);
  }
  // Close the material at its actual recorded endpoints.
  for(const i of [0,rings]){
   const p=centers[i],n=scale(tangent(c,i/rings),i===0?-1:1),center=put(p,n,col,anchor(p)),edge=verts.length/12;
   for(let j=0;j<sides;j++){const q=grid[i][j];put(q,n,col,anchor(q));}
   for(let j=0;j<sides;j++)inds.push(center,edge+j,edge+(j+1)%sides);
  }
 }
 if(verts.length/12>65535&&!lines)throw Error('Mesh exceeds unsigned-short index capacity');
 return {vertices:new Float32Array(verts),indices:new Uint16Array(inds),count:verts.length/12};
}
const vertexSource=`
attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;attribute vec3 aAnchor;
uniform vec3 uCenter;uniform vec2 uYaw;uniform vec2 uPitch;uniform vec2 uSize;uniform float uScale;uniform float uDepth;uniform float uProgress;
varying vec3 vNormal;varying vec3 vColor;varying float vZ;
vec3 turn(vec3 p){float x=p.x*uYaw.x-p.z*uYaw.y;float z=p.x*uYaw.y+p.z*uYaw.x;return vec3(x,p.y*uPitch.x-z*uPitch.y,p.y*uPitch.y+z*uPitch.x);}
void main(){vec3 p=turn(mix(aAnchor,aPosition,uProgress)-uCenter);vNormal=turn(aNormal);vColor=aColor;vZ=p.z;
gl_Position=vec4(p.x*uScale*2.0/uSize.x,-p.y*uScale*2.0/uSize.y,-p.z/uDepth,1.0);}
`;
const fragmentSource=`
precision mediump float;varying vec3 vNormal;varying vec3 vColor;varying float vZ;uniform float uLines;
void main(){if(uLines>0.5){gl_FragColor=vec4(vColor,1.0);return;}
vec3 N=normalize(vNormal);vec3 L=normalize(vec3(-0.55,-0.8,0.9));vec3 F=normalize(vec3(0.85,0.15,0.6));
float diffuse=max(0.0,dot(N,L));float fill=max(0.0,dot(N,F));float back=max(0.0,dot(N,vec3(0.0,0.0,-1.0)));
float spec=pow(max(0.0,dot(N,normalize(L+vec3(0.0,0.0,1.0)))),35.0);
float edge=pow(1.0-abs(N.z),2.0);
vec3 col=vColor*(0.32+0.66*diffuse+0.15*fill+0.06*back)+vec3(0.16*spec+0.04*edge);
gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);}
`;
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
class AnatomyRenderer{
 constructor(canvas){
  this.canvas=canvas;this.frame=null;this.gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
  if(this.gl){
   const gl=this.gl;const p=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,vertexSource));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,fragmentSource));gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   this.program=p;this.buffer=gl.createBuffer();this.ib=gl.createBuffer();this.attrs=['aPosition','aNormal','aColor','aAnchor'].map(n=>gl.getAttribLocation(p,n));
   this.uniform={};for(const n of ['uCenter','uYaw','uPitch','uSize','uScale','uDepth','uProgress','uLines'])this.uniform[n]=gl.getUniformLocation(p,n);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);gl.disable(gl.CULL_FACE);
  }else this.ctx=canvas.getContext('2d');
 }
 setFrame(f,mono,selected,lines){
  this.frame=f;this.mono=mono;this.selected=selected;this.lines=lines;
  if(this.gl){const gl=this.gl,m=meshFor(f,mono,selected,lines);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);this.count=lines?m.count:m.indices.length;}
 }
 render(params){
  if(!this.frame)return;const {width,height,center,yaw,pitch,scale:s,depth,progress}=params;
  if(this.gl){
   const gl=this.gl,u=this.uniform;gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.ib);
   this.attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,48,i*12);});
   gl.uniform3fv(u.uCenter,center);gl.uniform2f(u.uYaw,Math.cos(yaw),Math.sin(yaw));gl.uniform2f(u.uPitch,Math.cos(pitch),Math.sin(pitch));gl.uniform2f(u.uSize,width,height);gl.uniform1f(u.uScale,s);gl.uniform1f(u.uDepth,depth);gl.uniform1f(u.uProgress,progress);gl.uniform1f(u.uLines,this.lines?1:0);
   if(this.lines)gl.drawArrays(gl.LINES,0,this.count);else gl.drawElements(gl.TRIANGLES,this.count,gl.UNSIGNED_SHORT,0);
  }else if(this.ctx){
   const ctx=this.ctx,d=this.canvas.width/width;ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,width,height);
   const by=new Map(this.frame.organisms.map(o=>[o.id,o])),rot=p=>{let [x,y,z]=sub(p,center),a=x*Math.cos(yaw)-z*Math.sin(yaw),b=x*Math.sin(yaw)+z*Math.cos(yaw);return [width/2+a*s,height/2+(y*Math.cos(pitch)-b*Math.sin(pitch))*s,y*Math.sin(pitch)+b*Math.cos(pitch)]};
   const qs=[...this.frame.cells,...this.frame.bridges].map(c=>({c,z:rot(curve(c,.5))[2]})).sort((a,b)=>a.z-b.z);
   for(const {c} of qs){
    const col=material(c,by.get(c.org),this.mono,this.selected),rgb=(m)=>'rgb('+col.map(x=>Math.round(clamp(x*m,0,1)*255)).join(',')+')';const tMax=c.born===this.frame.round?progress:1;
    if(this.lines){ctx.strokeStyle=rgb(.48);ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<=10;i++){const p=rot(curve(c,i/10*tMax));if(!i)ctx.moveTo(...p.slice(0,2));else ctx.lineTo(...p.slice(0,2));}ctx.stroke();continue;}
    // Canvas fallback draws the same membrane rings as shaded projected polygons.
    const sample=8,radial=12,grid=[];
    for(let i=0;i<=sample;i++){const t=i/sample*tMax,b=basis(c,t);grid.push(Array.from({length:radial},(_,j)=>rot(surface(c,t,j/radial*Math.PI*2,b))));}
    const faces=[];for(let i=0;i<sample;i++)for(let j=0;j<radial;j++){const pts=[grid[i][j],grid[i][(j+1)%radial],grid[i+1][(j+1)%radial],grid[i+1][j]];faces.push({pts,z:pts.reduce((n,p)=>n+p[2],0)/4});}
    faces.sort((a,b)=>a.z-b.z);for(const f of faces){ctx.beginPath();f.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=rgb(.60+.50*clamp((f.z-zOf(c,rot))/(Math.max(c.r0,c.r1)+.2)+.5,0,1));ctx.fill();}
   }
  }
 }
}
function zOf(c,rot){return rot(curve(c,.5))[2]}
if(typeof module!=='undefined')module.exports={meshFor,surface,curve,AnatomyRenderer};
else root.AnatomyRenderer=AnatomyRenderer;
})(typeof window!=='undefined'?window:this);
