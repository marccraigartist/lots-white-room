/* Local, prefix-stable stitch geometry. No room-level shape templates.
   Each material encounter carries six LOTS-selected signed controls. */
'use strict';
const OrganicGeometry=(()=>{
 const axes=['Direction & curvature','Expansion & contraction','Folding & twisting','Asymmetry','Material tension','Neighbour influence'];
 const zero=()=>[0,0,0,0,0,0],valid=v=>Array.isArray(v)&&v.length===6&&v.every(x=>Number.isInteger(x)&&x>=-2&&x<=2);
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),norm=a=>Math.hypot(...a),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=(a,f=[0,0,1])=>{let n=norm(a);return n>1e-8?mul(a,1/n):f.slice()};
 const avg=xs=>mul(xs.reduce((a,b)=>add(a,b),[0,0,0]),1/xs.length);
 const limit=(v,max)=>norm(v)>max?mul(unit(v),max):v;
 const project=(v,t)=>sub(v,mul(t,dot(v,t)));
 function orient(p,[a,b,c]){
  const [x,y,z]=p,q=x*Math.cos(a)-y*Math.sin(a),r=x*Math.sin(a)+y*Math.cos(a);
  const v=q*Math.cos(b)+z*Math.sin(b),w=-q*Math.sin(b)+z*Math.cos(b);
  return [v,r*Math.cos(c)-w*Math.sin(c),r*Math.sin(c)+w*Math.cos(c)];
 }
 function effective(c){
  const v=c.shape??zero(),p=c.peerShape??zero(),influence=v[5]/2;
  return v.map((x,i)=>i===5?x:clamp(x+influence*p[i]*.65,-3,3));
 }
 function mesh(s,pose){
  const all=s.rings.concat(s.partial.length?[s.partial]:[]),rows=[],nodes=[],local=[];
  let id=0,rowAxis=[0,0,1],rowSide=[1,0,0];
  for(let j=0;j<all.length;j++){
   const row=all[j],prev=local[j-1],N=row.length,centre=prev?avg(prev.map(p=>p.v)):[0,0,0];
   if(prev){
    rowAxis=unit(avg(prev.map(p=>p.g)),rowAxis);
    rowSide=unit(project(rowSide,rowAxis),unit(cross([0,1,0],rowAxis),[1,0,0]));
    // Parallel transport the side frame, then rotate it only by the
    // previous row's actual fold/twist and asymmetry decisions.
    const twist=prev.reduce((sum,p)=>sum+.10*p.effective[2]+.04*p.effective[3],0)/prev.length;
    rowSide=unit(add(mul(rowSide,Math.cos(twist)),mul(cross(rowAxis,rowSide),Math.sin(twist))),rowSide);
   }
   const built=row.map((c,i)=>{
    const [d,e,f,a,t,peer]=effective(c);
    let v,g,parents=[],bend=0,step=0;
    if(j===0){
     // A foundation chain is a loop, not a predetermined sculpture.
     const theta=i*2*Math.PI/N,rad=Math.max(.9,N/(2*Math.PI)),st=.12*a;
     const z=.22*f*Math.sin(2*theta)+.13*d*Math.cos(theta);
     v=[rad*(1+st+.05*e)*Math.cos(theta),rad*(1-st+.05*e)*Math.sin(theta),z];
     g=unit([.12*d,.10*f,1]);
    }else{
     const M=prev.length,first=c.p[0],last=c.p.at(-1),way=c.way??1;
     const at=k=>prev[(k+M)%M],ps=c.p.map(k=>prev[k]),left=at((way===1?first:last)-1),right=at((way===1?last:first)+1);
     parents=ps.map(p=>p.id);
     const mid=avg(ps.map(p=>p.v)),neigh=avg([left.v,right.v]);
     // Tangent follows the actual inherited contour. Growth is locally
     // smoothed through the former stitch frame, never reset to a global axis.
     const tan=unit(sub(right.v,left.v),[1,0,0]),former=unit(avg(ps.map(p=>p.g)));
     // A coherent direction is inherited from the entire preceding contour.
     // Local folds still survive, but one sharp stitch cannot rotate every
     // neighbouring stitch into a tangled bundle.
     const localForward=unit(add(add(mul(rowAxis,.57),mul(former,.28)),mul(avg([left.g,right.g]),.15)),rowAxis);
     const forward=unit(add(mul(localForward,.72),mul(project(localForward,tan),.28)),rowAxis);
     const radial=unit(project(sub(mid,centre),rowAxis),unit(cross(tan,forward),[0,1,0]));
     const theta=first*2*Math.PI/M,sector=Math.sin(theta+c.who*2*Math.PI/12),crease=Math.cos(theta*2+c.who*.41);
     const increase=c.op==='inc'?1:c.op==='dec'?-1:0;
     // The deciding LOTS supplies a direction in the inherited local frame.
     const az=c.who*2*Math.PI/12;
     const steer=unit(add(mul(rowSide,Math.cos(az)),mul(cross(rowAxis,rowSide),Math.sin(az))),radial);
     const leftGap=norm(sub(mid,left.v)),rightGap=norm(sub(mid,right.v)),stretch=Math.max(leftGap,rightGap);
     const freedom=1/(1+Math.max(0,stretch-1.6)*.55);
     const bendVector=mul(add(add(mul(steer,.27*d+.075*f),mul(radial,.17*e+.13*f*crease+.15*a*sector+.14*increase)),mul(tan,.105*f+.075*a*crease)),freedom);
     g=unit(add(forward,bendVector),forward);
     const material=(c.t-127.5)/127.5;
     const length=clamp(.67*(1+.13*e-.14*t+.15*a*sector+.08*material),.32,1.25);
     // Adjacent parents exert bounded slack. Positive expansion and an
     // increase separate the new child pair, preserving legible rows.
     const pull=(p,distance)=>mul(sub(p,mid),Math.max(0,distance-1.25)*.48/Math.max(.001,distance));
     const slack=limit(add(mul(sub(neigh,mid),.045),add(pull(left.v,leftGap),pull(right.v,rightGap))),1.45),slot=c.slot??0;
     const sideways=mul(tan,slot*clamp(.26+.045*e-.035*t,.14,.42));
     const opening=mul(radial,(.09*e+.13*increase)*freedom);
     v=add(mid,add(add(add(mul(g,length),slack),sideways),opening));
     step=norm(sub(v,mid));bend=1-clamp(dot(g,former),-1,1);
    }
    const q={v,g,id:id++,parents,op:c.op,shape:c.shape??zero(),effective:[d,e,f,a,t,peer],bend,step,tension:c.t,peerApplied:[d,e,f,a,t].reduce((sum,x,k)=>sum+Math.abs(x-(c.shape??zero())[k]),0)/5};return q;
   });
   local.push(built);
   rows.push(built.map(p=>{const q={...p,v:orient(sub(p.v,pose.center),pose.angles),g:orient(p.g,pose.angles)};nodes[q.id]=q;return q}));
  }
  return {rows,nodes,completed:s.rings.length,fastened:s.fastened};
 }
 function measure(mesh){
  const nodes=mesh.nodes;if(!nodes.length)return {bendEnergy:0,stepLength:0,directionDispersion:0,asymmetry:0,materialStrain:0,peerResponse:0,geometryDensity:0};
  const stride=Math.max(1,Math.floor(nodes.length/512)),sample=[];
  for(let i=0;i<nodes.length;i+=stride)sample.push(nodes[i]);
  const mean=key=>sample.reduce((sum,n)=>sum+n[key],0)/sample.length,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of sample)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p.v[k]);hi[k]=Math.max(hi[k],p.v[k]);}
  const ext=hi.map((x,i)=>x-lo[i]).sort((a,b)=>b-a);
  return {bendEnergy:mean('bend'),stepLength:mean('step'),directionDispersion:1-norm(avg(sample.map(n=>n.g))),asymmetry:ext[0]?1-ext[2]/ext[0]:0,materialStrain:sample.reduce((s,n)=>s+Math.abs(n.step-.67),0)/sample.length,peerResponse:mean('peerApplied'),geometryDensity:Math.log1p(nodes.length/Math.max(1,ext.reduce((a,b)=>a*Math.max(1,b),1)))};
 }
 return {axes,zero,valid,mesh,measure,effective};
})();
