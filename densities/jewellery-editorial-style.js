/* Editorial styling, a render-only layer. The source anatomical mesh and LOTS engine remain untouched. */
const Editorial = (() => {
 const T=Territory, sat=x=>Math.max(0,Math.min(1,x)), smooth=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)}, mix=(a,b,t)=>a+(b-a)*t;
 const head=d=>['neck','ear','head'].includes(d.zone);
 const BUN={c:[0,.75,-1.22],r:[.42,.31,.36],bound:.44};
 function hairMask(x,y,z){const front=smooth(-.7,.75,z), temple=smooth(.45,.95,Math.abs(x))*smooth(.0,.85,z);
   let line=.42+1.15*front+.15*temple+.13*Math.pow(Math.abs(x),1.6)*smooth(.65,1.1,z)-.075*Math.exp(-Math.pow((x+.17)/.21,2))*smooth(.65,1.1,z)+.010*Math.sin(x*43+z*18)+.004*Math.sin(x*111-z*31);
   return smooth(line-.042,line+.064,y)*smooth(-.04,.25,y)*(1-smooth(.96,1.12,Math.abs(x))*(1-smooth(1.39,1.65,y))*smooth(-.43,-.14,z));
 }
 function hairTone(x,y,z,nx,ny,nz,bun=false){
   let path=bun?Math.atan2(x,y-.75)+1.1*z:Math.atan2(x+.17,Math.sqrt((y-.66)**2+(z+1.25)**2)+.10)+.18*Math.sin(z*1.5+y*.74);
   let fine=.5+.5*Math.sin(path*440+5*Math.sin(path*33)+z*5), strands=.5+.5*Math.sin(path*157+Math.sin(path*13)*3.6);
   let sweep=.5+.5*Math.cos(path*19+z*1.6), lustre=Math.pow(sat(.40*ny+.40*nz+.24*nx+.36),3);
   let highlight=7+fine*9+strands*8+sweep*6+lustre*37+4*Math.sin(path*329+z*4.3+Math.sin(path*86)*2.2);
   const partX=-.29+.10*Math.sin((1.4-z)*2.2),part=bun?0:Math.exp(-Math.pow((x-partX)/.013,2))*smooth(.28,.86,z)*smooth(1.55,1.84,y)*.55;
   return [35+highlight,23+highlight*.76,17+highlight*.55].map((v,i)=>mix(v,[174,133,104][i],part));
 }
 function stylize(x,y,z,nx,ny,nz,raw,bun=false){
   if(bun)return hairTone(x,y,z,nx,ny,nz,true);
   const mask=hairMask(x,y,z);if(mask>.995)return hairTone(x,y,z,nx,ny,nz);
   const face=smooth(.48,1.12,z), ax=Math.abs(x);
   const cheek=Math.exp(-Math.pow((ax-.66)/.38,2)-Math.pow((y-.46)/.28,2))*face;
   const brx=(ax-.43)/.31, browY=1.155+.055*Math.exp(-Math.pow((brx-.25)/.67,2))-.018*brx;
   let brow=Math.exp(-Math.pow((y-browY)/.044,2))*smooth(1.04,.68,Math.abs(brx))*face;
   brow*=.52+.28*Math.sin(x*187+y*61)**2;
   const chroma=raw[0]-raw[1],lip=smooth(16,29,chroma)*Math.exp(-Math.pow((y+.15)/.20,2)-Math.pow(x/.43,4))*face;
   // Sheer cheek tint, warm brows and a hint of lip color: preserve pores and original photo detail.
   const base=[raw[0]*.989+4+cheek*6,raw[1]*.997+2-cheek*4,raw[2]*1.025+2+cheek*2];
   base[0]=mix(base[0],raw[0]*.94+13,lip*.20);base[1]-=lip*7;base[2]+=lip*5;
   const browTone=[82,58,45];let result=base.map((v,i)=>mix(v,browTone[i],brow*.62));
   if(mask>.005){let hair=hairTone(x,y,z,nx,ny,nz);result=result.map((v,i)=>mix(v,hair[i],mask));}
   return result;
 }
 function renderMesh(d,style){if(!head(d))return d.mesh;let m=d.mesh,p=m.positions.slice(),n=m.normals;
   for(let i=0;i<p.length;i+=3){let mask=hairMask(p[i],p[i+1],p[i+2]);if(mask>.001){const len=Math.hypot(n[i],n[i+1],n[i+2])||1;for(let j=0;j<3;j++)p[i+j]+=n[i+j]/len*(style?.lift?.[i/3]??.016*mask);}}
   return {...m,positions:p,editorial:true};
 }
 function bunMesh(){const p=[],n=[],ix=[],L=30,W=64,[rx,ry,rz]=BUN.r,[cx,cy,cz]=BUN.c;
  for(let i=0;i<=L;i++){let theta=i*Math.PI/L,co=Math.cos(theta),si=Math.sin(theta);for(let j=0;j<=W;j++){let phi=j*2*Math.PI/W,x=si*Math.cos(phi),y=co,z=si*Math.sin(phi),r=1+.026*Math.sin(phi*5+theta*5)*si;let nn=T.unit([x/rx,y/ry,z/rz]);p.push(cx+rx*x*r,cy+ry*y*r,cz+rz*z*r);n.push(...nn);}}
  for(let i=0;i<L;i++)for(let j=0;j<W;j++){let k=i*(W+1)+j;ix.push(k,k+1,k+W+1,k+1,k+W+2,k+W+1)}
  return {positions:new Float32Array(p),normals:new Float32Array(n),indices:new Uint16Array(ix),editorial:true,mode:4};
 }
 function prepare(result,parts){
   if(!['head','neck','ear'].includes(parts.zone))return null;
   const checked=new Set(),c=BUN.c,segments=[];let bun=true;
   function lineDistance(p,a,b){let ab=T.sub(b,a),f=sat(T.dot(T.sub(p,a),ab)/Math.max(1e-9,T.dot(ab,ab)));return T.norm(T.sub(p,T.lerp(a,b,f)))}
   for(let ev of result.events)for(let e of ev.state.edges){
    let k=JSON.stringify(e);if(checked.has(k))continue;checked.add(k);let m=T.materialRings(e,parts);if(!m.valid)continue;
    let min=BUN.bound+m.radius+T.CLEAR;for(let i=1;i<m.path.length;i++){let a=m.path[i-1],b=m.path[i];segments.push({a,b,r:m.radius+T.CLEAR});if(bun&&lineDistance(c,a,b)<min)bun=false;}
   }
   // Every scalp triangle remains within a capsule-free neighbourhood of its
   // original vertices. Limit volume against every historical metal capsule.
   const m=parts.data.mesh,p=m.positions,N=p.length/3,diam=new Float32Array(N),mask=new Float32Array(N),lift=new Float32Array(N),at=i=>[p[i*3],p[i*3+1],p[i*3+2]];
   for(let i=0;i<N;i++)mask[i]=hairMask(p[i*3],p[i*3+1],p[i*3+2]);
   let maxDiam=0;for(let i=0;i<m.indices.length;i+=3){let ids=[m.indices[i],m.indices[i+1],m.indices[i+2]];if(!ids.some(j=>mask[j]>.001))continue;let pts=ids.map(at),d=Math.max(T.norm(T.sub(pts[0],pts[1])),T.norm(T.sub(pts[1],pts[2])),T.norm(T.sub(pts[0],pts[2])));for(let j of ids)diam[j]=Math.max(diam[j],d);maxDiam=Math.max(maxDiam,d)}
   const cell=.28,grid=new Map(),key=(x,y,z)=>x+','+y+','+z;
   for(let e of segments){let pad=e.r+.17+maxDiam+.005,lo=e.a.map((v,i)=>Math.floor((Math.min(v,e.b[i])-pad)/cell)),hi=e.a.map((v,i)=>Math.floor((Math.max(v,e.b[i])+pad)/cell));for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){let k=key(x,y,z),list=grid.get(k);if(!list)grid.set(k,list=[]);list.push(e)}}
   for(let i=0;i<N;i++){let h=mask[i];if(h<=.001)continue;let pt=at(i),x=pt[0],y=pt[1],z=pt[2],target=h*(.035+.11*smooth(1.25,2.35,y)+.025*smooth(.4,-.8,z));let floor=.016*h,min=target;let nearby=grid.get(key(...pt.map(v=>Math.floor(v/cell))))||[];for(let e of nearby){if(min<=floor)break;min=Math.min(min,lineDistance(pt,e.a,e.b)-e.r-diam[i]-.003)}lift[i]=Math.max(floor,min);}
   return {bun,lift};
 }
 return {head,hairMask,stylize,renderMesh,bunMesh,prepare};
})();
