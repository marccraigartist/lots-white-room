/* COUTURE: presentation only. LOTS47 actions, body exclusion mesh and every metal ring are unchanged.
   The hair is an asymmetric, continuous relief shell on the original scalp, with no detached bun. */
const Editorial=(()=>{
 const T=Territory, sat=x=>Math.max(0,Math.min(1,x)), smooth=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)}, mix=(a,b,t)=>a+(b-a)*t, sq=x=>x*x;
 const head=d=>['neck','ear','head'].includes(d.zone), MAXLIFT=.69;
 function hairLine(x,y,z){
  // Rounded temple recession, peaked asymmetric front, tucked nape, unobstructed ears.
  const front=smooth(-.28,1.09,z), side=smooth(.45,1.02,Math.abs(x));
  return .39+1.35*front+.18*side*smooth(-.48,.80,z)-.125*Math.exp(-sq((x+.24)/.25))*smooth(.64,1.28,z)+.045*Math.sin(x*3.9+.9)*smooth(.35,1.1,z);
 }
 function hairMask(x,y,z){let line=hairLine(x,y,z)+.008*Math.sin(x*110+z*55)+.004*Math.sin(x*233-z*97);
   let ear=1-smooth(1.015,1.17,Math.abs(x))*(1-smooth(1.34,1.53,y))*smooth(-.45,-.025,z);
   return smooth(line-.040,line+.065,y)*ear;
 }
 // Transport of fibres around a deep oblique part: curves curl toward the opposite rear temple.
 function flow(x,y,z){
   const a=Math.atan2(x+.28,y-.42);
   return a+.16*z+.035*Math.sin(z*2.4)+.055*Math.sin(x*2.9+z*1.2);
 }
 function hairLift(x,y,z){
   const m=hairMask(x,y,z);if(m<.001)return 0;
   const f=flow(x,y,z),sweep=.5+.5*Math.sin(f*17+1.2*Math.sin(z*2.6)+.38);
   const top=smooth(1.32,2.43,y),fore=smooth(-.78,1.1,z),asym=Math.exp(-sq((x-.32)/.57)),edge=smooth(.25,.96,m);
   const wave=.44*top*asym*smooth(-1.0,.70,z),back=.13*smooth(.4,-1.1,z)*smooth(.50,1.55,y);
   return Math.min(MAXLIFT,m*(.010+edge*(.025+.11*top+wave+back+.070*Math.pow(sweep,3)*smooth(1.12,2.1,y))));
 }
 function hairTone(x,y,z){
   const f=flow(x,y,z);
   const micro=.5+.5*Math.sin(f*1200+1.8*Math.sin(f*257+z*2.2)),
    fine=.5+.5*Math.sin(f*509+Math.sin(f*99)*4.4+z*5.1),
    grouping=.5+.5*Math.sin(f*102+3*Math.sin(f*21.3)+z*1.4),
    lock=.5+.5*Math.sin(f*17+1.2*Math.sin(z*2.6)+.38);
   let brightness=9+micro*8+fine*13+grouping*9+lock*7;
   const partX=-.30+.115*Math.sin((1.4-z)*2.7),part=Math.exp(-sq((x-partX)/.012))*smooth(.26,.87,z)*smooth(1.62,1.94,y)*.48;
   return [18+brightness,15+brightness*.75,14+brightness*.55].map((v,i)=>mix(v,[167,122,98][i],part));
 }
 function fabric(x,y,z,zone){
   if(zone==='neck'){const line=-1.87-.18*Math.cos(x*.9)+.12*Math.sin(x*.87)+.14*smooth(.3,-1,z);return 1-smooth(line-.025,line+.025,y);}
   // Neutral textile-covered display base for the cropped head and ear studies.
   if(zone==='ear'||zone==='head')return 1-smooth(-1.08,-.97,y);
   return 0;
 }
 function stylize(x,y,z,raw,zone,cap=false){
   const garment=cap&&['neck','head','ear'].includes(zone)?1:fabric(x,y,z,zone);
   if(garment>.995)return {color:[23,24,28],hair:0,fabric:1};
   const m=hairMask(x,y,z);
   if(m>.995)return {color:hairTone(x,y,z),hair:1,fabric:0};
   const face=smooth(.53,1.15,z),ax=Math.abs(x);
   const cheek=Math.exp(-sq((ax-.64)/.38)-sq((y-.47)/.27))*face;
   const contour=Math.exp(-sq((ax-.77)/.23)-sq((y-.29)/.25))*face;
   const brx=(ax-.43)/.31,browY=1.166+.057*Math.exp(-sq((brx-.25)/.67))-.025*brx;
   let brow=Math.exp(-sq((y-browY)/.040))*(1-smooth(.68,1.04,Math.abs(brx)))*face*(.48+.34*sq(Math.sin(x*197+y*72)));
   const eyeX=(ax-.43)/.31,eyeY=.967+.075*(1-sq(eyeX))+.021*eyeX;
   let liner=Math.exp(-sq((y-eyeY)/.034))*(1-smooth(.72,1.20,Math.abs(eyeX)))*face;
   let smoke=Math.exp(-sq((ax-.57)/.27)-sq((y-1.018)/.062))*face;
   const chroma=raw[0]-raw[1],lip=smooth(15,29,chroma)*Math.exp(-sq((y+.13)/.19)-sq(sq(x/.43)))*face;
   let base=[raw[0]*.97+5+cheek*7-contour*4,raw[1]*.985+3-cheek*4-contour*7,raw[2]*1.037+2+cheek*2-contour*7];
   base=[mix(base[0],raw[0]*.91+8,lip*.34),base[1]-lip*11,base[2]+lip*4];
   base=base.map((v,i)=>mix(v,[61,42,38][i],brow*.58));
   base=base.map((v,i)=>mix(v,[52,38,42][i],Math.min(.45,liner*.25+smoke*.13)));
   // Lighten the photographed shaved scalp immediately outside our new hairline.
   const near=smooth(hairLine(x,y,z)-.24,hairLine(x,y,z)-.045,y)*(1-m)*smooth(.36,1.15,y);
   base=base.map((v,i)=>mix(v,[215,177,151][i],near*.27));
   if(m>.003){const hc=hairTone(x,y,z);base=base.map((v,i)=>mix(v,hc[i],m));}
   const fold=4*Math.sin(x*7+z*3)+3*Math.sin(x*21+z*8);base=base.map((v,i)=>mix(v,[23+fold,24+fold,28+fold][i],garment));
   return {color:base,hair:m,fabric:garment};
 }
 function renderMesh(d,style){
   if(!head(d))return d.mesh;
   const m=d.mesh,p=m.positions.slice(),source=m.positions,ns=m.normals.slice(),N=p.length/3;
   const amounts=new Float32Array(N);
   for(let i=0;i<N;i++){let j=i*3,mask=hairMask(source[j],source[j+1],source[j+2]);if(mask>.001){let l=style?.lift?.[i]??.012*mask;amounts[i]=l;let len=Math.hypot(ns[j],ns[j+1],ns[j+2])||1;for(let k=0;k<3;k++)p[j+k]+=ns[j+k]/len*l;}}
   // Recompute area-weighted curvature after the sculpting, only for the hair shell.
   const sum=new Float32Array(p.length);
   for(let i=0;i<m.indices.length;i+=3){let a=m.indices[i],b=m.indices[i+1],c=m.indices[i+2];if(!amounts[a]&&!amounts[b]&&!amounts[c])continue;let x=[p[b*3]-p[a*3],p[b*3+1]-p[a*3+1],p[b*3+2]-p[a*3+2]],y=[p[c*3]-p[a*3],p[c*3+1]-p[a*3+1],p[c*3+2]-p[a*3+2]],v=T.cross(x,y);if(T.dot(v,[ns[a*3],ns[a*3+1],ns[a*3+2]])<0)v=T.mul(v,-1);for(let k of [a,b,c])for(let j=0;j<3;j++)sum[k*3+j]+=v[j];}
   for(let i=0;i<N;i++){if(amounts[i]<.002)continue;let k=i*3,v=T.unit([sum[k],sum[k+1],sum[k+2]]),f=smooth(.004,.04,amounts[i])*.83;if(T.norm(v)>.001)for(let j=0;j<3;j++)ns[k+j]=mix(ns[k+j],v[j],f);}
   return {...m,positions:p,restPositions:source,normals:ns,editorial:true,zone:d.zone};
 }
 function prepare(result,parts){
   if(!head(parts.data))return null;
   const checked=new Set(),segments=[];
   function lineDistance(p,a,b){let ab=T.sub(b,a),f=sat(T.dot(T.sub(p,a),ab)/Math.max(1e-9,T.dot(ab,ab)));return T.norm(T.sub(p,T.lerp(a,b,f)))}
   for(let ev of result.events)for(let e of ev.state.edges){let k=JSON.stringify(e);if(checked.has(k))continue;checked.add(k);let m=T.materialRings(e,parts);if(!m.valid)continue;for(let i=1;i<m.path.length;i++)segments.push({a:m.path[i-1],b:m.path[i],r:m.radius+T.CLEAR});}
   const m=parts.data.mesh,p=m.positions,N=p.length/3,diam=new Float32Array(N),target=new Float32Array(N),lift=new Float32Array(N),at=i=>[p[i*3],p[i*3+1],p[i*3+2]];
   for(let i=0;i<N;i++)target[i]=hairLift(...at(i));
   let maxDiam=0;for(let i=0;i<m.indices.length;i+=3){let ids=[m.indices[i],m.indices[i+1],m.indices[i+2]];if(!ids.some(j=>target[j]>.001))continue;let pts=ids.map(at),d=Math.max(T.norm(T.sub(pts[0],pts[1])),T.norm(T.sub(pts[1],pts[2])),T.norm(T.sub(pts[0],pts[2])));for(let j of ids)diam[j]=Math.max(diam[j],d);maxDiam=Math.max(maxDiam,d)}
   // Conservative spatial index includes the maximum relief and every adjacent triangle diameter.
   const cell=.28,grid=new Map(),key=(x,y,z)=>x+','+y+','+z;
   for(let e of segments){let pad=e.r+MAXLIFT+maxDiam+.01,lo=e.a.map((v,i)=>Math.floor((Math.min(v,e.b[i])-pad)/cell)),hi=e.a.map((v,i)=>Math.floor((Math.max(v,e.b[i])+pad)/cell));for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){let k=key(x,y,z),list=grid.get(k);if(!list)grid.set(k,list=[]);list.push(e)}}
   for(let i=0;i<N;i++){if(target[i]<=.001)continue;let pt=at(i),floor=Math.min(target[i],.010*hairMask(...pt)),min=target[i],nearby=grid.get(key(...pt.map(v=>Math.floor(v/cell))))||[];for(let e of nearby){if(min<=floor)break;min=Math.min(min,lineDistance(pt,e.a,e.b)-e.r-diam[i]-.006)}lift[i]=Math.max(floor,min);}
   return {lift,checked:checked.size,segments:segments.length};
 }
 return {head,hairMask,hairTone,flow,stylize,renderMesh,prepare};
})();
