/* ACTUAL-SKIN presentation: original anatomy; no hair mesh or scalp displacement.
   Recolour the photographed stubble on the scalp to a continuous skin tone, blending into the photographic face. */
const Editorial=(()=>{
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,sq=x=>x*x;
 const head=d=>['neck','ear','head'].includes(d.zone);
 function fabric(x,y,z,zone){
   if(zone==='neck'){const line=-1.87-.18*Math.cos(x*.9)+.12*Math.sin(x*.87)+.14*smooth(.3,-1,z);return 1-smooth(line-.025,line+.025,y)}
   if(zone==='ear'||zone==='head')return 1-smooth(-1.08,-.97,y);return 0;
 }
 function scalpWeight(x,y,z){
  const front=smooth(-.55,1.08,z),line=.25+1.23*front,above=smooth(line-.28,line+.26,y);
  // The pinna remains photographic skin, including its natural texture.
  return above*(1-.92*smooth(.94,1.11,Math.abs(x))*(1-smooth(1.36,1.64,y))*smooth(-.35,.14,z));
 }
 function stylize(x,y,z,raw,zone,cap=false){
   const garment=cap&&['neck','head','ear'].includes(zone)?1:fabric(x,y,z,zone);
   if(garment>.995)return {color:[23,24,28],hair:0,fabric:1};
   const face=smooth(.53,1.15,z),ax=Math.abs(x),bald=scalpWeight(x,y,z),cheek=Math.exp(-sq((ax-.64)/.38)-sq((y-.47)/.27))*face;
   const contour=Math.exp(-sq((ax-.77)/.23)-sq((y-.29)/.25))*face;
   // Colour is gently harmonised to the forehead, not simulated hair. The base remains actual textured skin elsewhere.
   const texNoise=.5*Math.sin(x*277+y*191+z*83)+.5*Math.sin(x*511-y*419+z*317);
   const shade=3.2*Math.sin(x*4+y*2.5+z*1.8)+2.5*Math.cos(x*5-z*3);
   const target=[229+shade+texNoise,191+shade+texNoise*.8,163+shade+texNoise*.7];
   let color=raw.map((v,i)=>mix(v,target[i],bald*.98));
   let base=[color[0]*.965+6+cheek*5-contour*3,color[1]*.985+2-cheek*3-contour*5,color[2]*1.035+1+cheek*1-contour*5];
   const brx=(ax-.43)/.31,browY=1.166+.057*Math.exp(-sq((brx-.25)/.67))-.025*brx;
   let brow=Math.exp(-sq((y-browY)/.040))*(1-smooth(.68,1.04,Math.abs(brx)))*face*(.48+.34*sq(Math.sin(x*197+y*72)));
   let eyeX=(ax-.43)/.31,eyeY=.967+.075*(1-sq(eyeX))+.021*eyeX;
   let liner=Math.exp(-sq((y-eyeY)/.034))*(1-smooth(.72,1.20,Math.abs(eyeX)))*face;
   let smoke=Math.exp(-sq((ax-.57)/.27)-sq((y-1.018)/.062))*face;
   const chroma=raw[0]-raw[1],lip=smooth(15,29,chroma)*Math.exp(-sq((y+.13)/.19)-sq(sq(x/.43)))*face;
   base=[mix(base[0],color[0]*.91+8,lip*.34),base[1]-lip*11,base[2]+lip*4];
   base=base.map((v,i)=>mix(v,[61,42,38][i],brow*.58));
   base=base.map((v,i)=>mix(v,[52,38,42][i],Math.min(.45,liner*.25+smoke*.13)));
   const fold=4*Math.sin(x*7+z*3)+3*Math.sin(x*21+z*8);base=base.map((v,i)=>mix(v,[23+fold,24+fold,28+fold][i],garment));
   return {color:base,hair:0,fabric:garment};
 }
 function renderMesh(d){return head(d)?{...d.mesh,restPositions:d.mesh.positions,editorial:true,zone:d.zone}:d.mesh}
 function prepare(){return null}
 return {head,stylize,renderMesh,prepare};
})();
