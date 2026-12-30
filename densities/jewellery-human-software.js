/* Depth-buffered, textured software renderer for browsers without WebGL 2.
   Same mesh, same material paths, same camera. No server, no dependencies. */
const HumanSoftware=(()=>{
'use strict';
const T=Territory;
function make(canvas,onDirty){
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('This browser could not initialise the anatomy renderer.');
 let body=null,eyes=[],metal=[],photo=null,tw=0,th=0,frame=null,depth=null;
 const image=new Image();image.onload=()=>{const c=document.createElement('canvas');c.width=image.width;c.height=image.height;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);photo=g.getImageData(0,0,c.width,c.height).data;tw=c.width;th=c.height;onDirty()};image.onerror=()=>onDirty('Skin photograph could not load');image.src='human-skin.jpg';
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sat=x=>clamp(x,0,1),key=T.unit([-.73,.92,1.12]),fill=T.unit([.75,.12,.84]),rim=T.unit([.45,.70,-1]),halfKey=T.unit(T.add(key,[0,0,1])),halfFill=T.unit(T.add(fill,[0,0,1]));
 function sphere(c,r){let p=[],n=[],ix=[],colors=[],l=36,w=64;for(let i=0;i<=l;i++){let y=Math.cos(i*Math.PI/l),rr=Math.sin(i*Math.PI/l);for(let j=0;j<=w;j++){let a=j*Math.PI*2/w,nn=[rr*Math.cos(a),y,rr*Math.sin(a)];n.push(...nn);p.push(...T.add(c,T.mul(nn,r)));let rho=Math.hypot(nn[0],nn[1]),theta=Math.atan2(nn[1],nn[0]);let color=[231,222,212];if(nn[2]>.60&&rho<.47){let f=.5+.25*Math.sin(theta*49+rho*44)+.13*Math.sin(theta*87-rho*23);color=[72+66*f,39+40*f,18+17*f];if(rho>.37)color=color.map(x=>x*.5);if(rho<.18)color=[14,10,9]}colors.push(...color);}}
 for(let i=0;i<l;i++)for(let j=0;j<w;j++){let k=i*(w+1)+j;ix.push(k,k+1,k+w+1,k+1,k+w+2,k+w+1)}
 return {positions:new Float32Array(p),normals:new Float32Array(n),indices:new Uint16Array(ix),colors:new Float32Array(colors),mode:2};}
 function setBody(d){body={...d.mesh,mode:0};eyes=d.eyes.map(e=>sphere(e.c,e.r*.995));}
 function setMetal(edges){metal=edges.map(({rings,color})=>{let p=[],n=[],ix=[],s=rings[0].length;for(let ring of rings){let c=T.mul(ring.reduce(T.add),1/s);for(let v of ring){p.push(...v);n.push(...T.unit(T.sub(v,c)));}}for(let i=0;i<rings.length-1;i++)for(let j=0;j<s;j++){let a=i*s+j,b=i*s+(j+1)%s,c=a+s,d=b+s;ix.push(a,c,b,b,c,d)}for(let j=1;j<s-1;j++){ix.push(0,j+1,j);let a=(rings.length-1)*s;ix.push(a,a+j,a+j+1)}return {positions:new Float32Array(p),normals:new Float32Array(n),indices:new Uint16Array(ix),color,mode:1};})}
 function clear(){body=null;eyes=[];metal=[];}
 function render({W,H,dpr,yaw,pitch,viewCenter,viewSpan,scaleFactor,pan,bodyVisible}){
  const pixelScale=Math.min(dpr,1.35,1100/Math.max(W,H)),w=Math.max(1,Math.round(W*pixelScale)),h=Math.max(1,Math.round(H*pixelScale));if(canvas.width!==w||canvas.height!==h||!frame){canvas.width=w;canvas.height=h;frame=ctx.createImageData(w,h);depth=new Float32Array(w*h)}const pix=frame.data;pix.fill(255);depth.fill(-Infinity);
  let sc=Math.min(H,W*1.5)*.88/viewSpan*scaleFactor*pixelScale,c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cx=w/2+pan[0]*pixelScale,cy=h/2+pan[1]*pixelScale;
  const rotate=(x,y,z)=>[c*x-s*z,y*cp-(s*x+c*z)*sp,y*sp+(s*x+c*z)*cp];
  function raster(m){
   let p=m.positions,nrm=m.normals,N=p.length/3,xx=new Float32Array(N),yy=new Float32Array(N),zz=new Float32Array(N),L=new Float32Array(N*3),S=new Float32Array(N*3),uv=m.texcoords,cap=m.caps,cols=m.colors;
   for(let k=0;k<N;k++){let j=3*k,v=rotate(p[j]-viewCenter[0],p[j+1]-viewCenter[1],p[j+2]-viewCenter[2]),n=T.unit(rotate(nrm[j],nrm[j+1],nrm[j+2]));
    xx[k]=cx+sc*v[0];yy[k]=cy-sc*v[1];zz[k]=v[2];
    let d=sat(T.dot(n,key)),f=sat(T.dot(n,fill)),r=sat(T.dot(n,rim)),nv=sat(n[2]),spec=Math.pow(sat(T.dot(n,halfKey)),18)*.06+Math.pow(sat(T.dot(n,halfFill)),42)*.024;
    if(m.mode===0){
     // Smooth per-vertex lighting with per-pixel UV texture sampling.
     L[j]=Math.pow(.34+.85*d+.23*f+.16*r,1/2.2);L[j+1]=Math.pow(.34+.80*d+.29*f+.13*r,1/2.2);L[j+2]=Math.pow(.34+.75*d+.34*f+.10*r,1/2.2);let ss=255*Math.pow(spec,1/2.2)*.22;S[j]=S[j+1]=S[j+2]=ss;
    }else if(m.mode===1){
     let D=[2*n[2]*n[0],2*n[2]*n[1],2*n[2]*n[2]-1],a=Math.atan2(D[1],D[0]),panel1=Math.exp(-(((D[0]+.49)/.26)**2))*sat((D[1]+.78)/.36)*(1-sat((D[1]-.66)/.29)),panel2=Math.exp(-(((D[0]-.68)/.22)**2))*sat((D[1]+.7)/.4),panel3=Math.exp(-(((D[1]-.82)/.20)**2)),strips=(.5+.5*Math.sin(a*2.6+D[2]*2.7))**3,sky=.20+.22*sat(D[1])+.12*strips+1.16*panel1+.66*panel2+.58*panel3;
     let lum=Math.pow(sky*(.52+.48*d),1/2.2),hi=255*Math.pow(.10*(1-nv)**4+.09*Math.pow(sat(T.dot(n,halfKey)),70),1/2.2)*.36;
     for(let q=0;q<3;q++)L[j+q]=clamp(m.color[q]*lum+hi,0,255);
    }else{let lum=Math.pow(.52+.48*d+.18*f,1/2.2),spc=255*Math.pow(.18*Math.pow(sat(T.dot(n,halfKey)),85)+.07*Math.pow(sat(T.dot(n,halfFill)),50),1/2.2)*.7;for(let q=0;q<3;q++)L[j+q]=clamp(cols[j+q]*lum+spc,0,255);}
   }
   let idx=m.indices;
   for(let k=0;k<idx.length;k+=3){
     let a=idx[k],b=idx[k+1],c0=idx[k+2],ax=xx[a],ay=yy[a],bx=xx[b],by=yy[b],dx=xx[c0],dy=yy[c0],den=(by-dy)*(ax-dx)+(dx-bx)*(ay-dy);
     if(Math.abs(den)<.001)continue;
     let minx=Math.max(0,Math.ceil(Math.min(ax,bx,dx)-.5)),maxx=Math.min(w-1,Math.floor(Math.max(ax,bx,dx)-.5)),miny=Math.max(0,Math.ceil(Math.min(ay,by,dy)-.5)),maxy=Math.min(h-1,Math.floor(Math.max(ay,by,dy)-.5));if(maxx<minx||maxy<miny)continue;
     let inv=1/den,ia=3*a,ib=3*b,ic=3*c0,tex=m.mode===0&&photo&&(!cap||cap[a]===0&&cap[b]===0&&cap[c0]===0);
     for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++){
       let px=x+.5,py=y+.5,wa=((by-dy)*(px-dx)+(dx-bx)*(py-dy))*inv,wb=((dy-ay)*(px-dx)+(ax-dx)*(py-dy))*inv,wc=1-wa-wb;if(wa<-.00005||wb<-.00005||wc<-.00005)continue;
       let z=wa*zz[a]+wb*zz[b]+wc*zz[c0],id=y*w+x;if(z<=depth[id])continue;depth[id]=z;let j=id*4;
       if(m.mode===0){
         let rr=197,gg=153,bb=129;if(tex){let uu=wa*uv[a*2]+wb*uv[b*2]+wc*uv[c0*2],vv=wa*uv[a*2+1]+wb*uv[b*2+1]+wc*uv[c0*2+1],tx=clamp(Math.round(uu*(tw-1)),0,tw-1),ty=clamp(Math.round((1-vv)*(th-1)),0,th-1),q=(ty*tw+tx)*4;rr=photo[q];gg=photo[q+1];bb=photo[q+2]}
         let base=[rr,gg,bb];for(let q=0;q<3;q++){let li=wa*L[ia+q]+wb*L[ib+q]+wc*L[ic+q],sp=wa*S[ia+q]+wb*S[ib+q]+wc*S[ic+q];pix[j+q]=clamp(base[q]*li+sp,0,255);}
       }else for(let q=0;q<3;q++)pix[j+q]=clamp(wa*L[ia+q]+wb*L[ib+q]+wc*L[ic+q],0,255);
     }
   }
  }
  if(bodyVisible&&body){raster(body);for(let e of eyes)raster(e)}for(let e of metal)raster(e);
  ctx.putImageData(frame,0,0);
 }
 return {setBody,setMetal,render,clear};
}
return {make};
})();
