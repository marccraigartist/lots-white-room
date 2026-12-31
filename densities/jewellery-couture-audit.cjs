/* Offline regression: checks actual rendered scalp triangles against all the historical swept-metal capsules. */
const fs=require('fs'),vm=require('vm'),zlib=require('zlib'),crypto=require('crypto'),assert=require('assert');
global.self=global;global.importScripts=(...files)=>files.forEach(f=>vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f}));
vm.runInThisContext(fs.readFileSync('jewellery-living-worker.js','utf8'));vm.runInThisContext(fs.readFileSync('jewellery-couture-style.js','utf8'));
const T=vm.runInThisContext('Territory'),E=vm.runInThisContext('Editorial');
const sub=T.sub,add=T.add,mul=T.mul,dot=T.dot,cross=T.cross,norm=T.norm,sat=x=>Math.max(0,Math.min(1,x)),norm2=x=>dot(x,x);
function pointSeg(p,a,b){const ab=sub(b,a),t=sat(dot(sub(p,a),ab)/Math.max(1e-14,norm2(ab)));return norm2(sub(p,add(a,mul(ab,t))))}
function pointTri(p,a,b,c){
 const ab=sub(b,a),ac=sub(c,a),n=cross(ab,ac),nn=norm2(n);if(nn<1e-14)return Math.min(pointSeg(p,a,b),pointSeg(p,b,c),pointSeg(p,c,a));
 const d=dot(sub(p,a),n),q=sub(p,mul(n,d/nn)),s1=dot(cross(ab,sub(q,a)),n),s2=dot(cross(sub(c,b),sub(q,b)),n),s3=dot(cross(sub(a,c),sub(q,c)),n);
 if(s1>=-1e-12&&s2>=-1e-12&&s3>=-1e-12)return d*d/nn;
 return Math.min(pointSeg(p,a,b),pointSeg(p,b,c),pointSeg(p,c,a));
}
function segSeg(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),w=sub(a,c),A=norm2(u),B=dot(u,v),C=norm2(v),D=dot(u,w),F=dot(v,w),det=A*C-B*B;
 let min=Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b));if(det>1e-14){let s=(B*F-C*D)/det,t=(A*F-B*D)/det;if(s>=0&&s<=1&&t>=0&&t<=1)min=Math.min(min,norm2(sub(add(a,mul(u,s)),add(c,mul(v,t)))))}return min;
}
function segTri(p,q,a,b,c){
 const d=sub(q,p),n=cross(sub(b,a),sub(c,a)),den=dot(n,d);if(Math.abs(den)>1e-12){const t=dot(n,sub(a,p))/den;if(t>=0&&t<=1&&pointTri(add(p,mul(d,t)),a,b,c)<1e-14)return 0}
 return Math.min(pointTri(p,a,b,c),pointTri(q,a,b,c),segSeg(p,q,a,b),segSeg(p,q,b,c),segSeg(p,q,c,a));
}
let rooms=0,triangles=0,comparisons=0,chords=0,minGap=Infinity;
for(let zone of ['neck','ear','head']){let d=T.setData(JSON.parse(zlib.gunzipSync(fs.readFileSync('human-'+zone+'.json.gz'))));for(let i=0;i<3;i++){
 let seed=i===0?'76813480d0897e502c614991':crypto.createHash('sha256').update('couture-audit-'+zone+i).digest('hex').slice(0,24),K=i===0?.55:i===1?.24:.87,x=livingJewelleryRun(seed,K,true,zone),parts=T.body(K,11,zone),style=E.prepare(x,parts),m=E.renderMesh(d,style),checked=new Set(),seg=[],grid=new Map(),cell=.23;
 assert(x.events.length===144&&x.sources.length===12&&x.stop==='all 66 pairs completed'); 
 const key=(x,y,z)=>x+','+y+','+z;
 const bucket=(lo,hi,fn)=>{for(let a=Math.floor(lo[0]/cell);a<=Math.floor(hi[0]/cell);a++)for(let b=Math.floor(lo[1]/cell);b<=Math.floor(hi[1]/cell);b++)for(let c=Math.floor(lo[2]/cell);c<=Math.floor(hi[2]/cell);c++)fn(key(a,b,c))};
 for(let ev of x.events)for(let e of ev.state.edges){let k=JSON.stringify(e);if(checked.has(k))continue;checked.add(k);let ring=T.materialRings(e,parts);assert(ring.valid);for(let j=1;j<ring.path.length;j++){let a=ring.path[j-1],b=ring.path[j],r=ring.radius+.002,id=seg.length;seg.push({a,b,r});let lo=a.map((v,k)=>Math.min(v,b[k])-r),hi=a.map((v,k)=>Math.max(v,b[k])+r);bucket(lo,hi,k=>{let list=grid.get(k);if(!list)grid.set(k,list=[]);list.push(id)})}}
 const at=i=>Array.from(m.positions.slice(i*3,i*3+3));
 for(let j=0;j<m.indices.length;j+=3){let ids=[m.indices[j],m.indices[j+1],m.indices[j+2]];if(!ids.some(id=>style.lift[id]>.0001))continue;let p=ids.map(at),lo=[0,1,2].map(k=>Math.min(...p.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...p.map(v=>v[k]))),candidates=new Set();bucket(lo,hi,k=>{for(let id of grid.get(k)||[])candidates.add(id)});triangles++;
 for(let id of candidates){let v=seg[id],distance=Math.sqrt(segTri(v.a,v.b,...p));comparisons++;minGap=Math.min(minGap,distance-v.r+.002);assert(distance>v.r-1e-6,'scalp intersects swept capsule in '+zone+' '+seed+' gap '+(distance-v.r));}}
 rooms++;chords+=seg.length;console.log(zone,i,'scalp max lift',Math.max(...style.lift).toFixed(3),'segments',seg.length,'comparisons',comparisons);
 }}
console.log(JSON.stringify({rooms,triangles,comparisons,chords,minimumSampledCapsuleGap:minGap}));
