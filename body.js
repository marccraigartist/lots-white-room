// The five turns of the cover drawing. One keyframe per original send,
// plus an arrival wave at the start and new rooms at the end of each turn.
// Interpolation is a drawing convention. It never changes the recording.
const bins=96,tau=2*Math.PI
const {sin,cos,tanh,sqrt}=Math
function turns({data,multi,frames}){
 if(!multi){
   const batches=frames||data.batches
   return Array.from({length:data.chapters_completed||5},(_,i)=>({
     sends:batches.filter(b=>b.chapter===i+1).flatMap(b=>b.messages),arrivals:[],added:[]
   }))
 }
 const all=frames||data.frames
 // Chapter one includes a registration frame. Continuations and FOAM 11
 // supply an opening frame followed by five recorded steps.
 const steps=all.slice(all.length===7?2:1)
 const sends=[...data.internal,...data.outward].sort((a,b)=>a.barrier-b.barrier||a.order-b.order)
 const seq=steps.map((f,i)=>{
   const previous=i?steps[i-1]:all[0]
   const local=sends.filter(m=>m.barrier===f.barrier)
   if(local.some((m,j)=>m.order!==j+1))throw Error('Missing or duplicate send in drawing')
   return {
     sends:local,
     arrivals:data.deliveries.filter(m=>m.barrier===f.barrier),
     added:f.rooms.filter(r=>!previous.rooms.some(p=>p.id===r.id))
   }
 })
 if(seq.reduce((n,s)=>n+s.sends.length,0)!==sends.length||
    sends.length!==data.nativeMessages+(data.artworkMessages||0))throw Error('Unaccounted transmission in drawing')
 return seq
}

// Keep the twelve founding sectors fixed, then occupy the gaps between
// them in successively finer divisions. No earlier location is reassigned.
function sector(id,roots){
 const i=Number(id)-1
 let row=Math.floor(i/roots),offset=0,unit=.5
 while(row>0){offset+=unit*(row%2);unit*=.5;row=Math.floor(row/2)}
 return (i%roots+offset)*bins/roots
}
const blend=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f)

export function bodyScore(record,canon){
 const seq=turns(record),rounds=seq.length
 const roots=record.multi?(record.data.nativeBodies===60?6:12):1
 const place=id=>sector(id,roots)
 const waves=Array(10).fill(0),density=Array(bins).fill(0)
 let glyphs=0,sends=0,births=0
 // A compact raised cosine wraps round the seam of the tube.
 function press(at,strength){
   const mid=Math.floor(at)
   for(let k=mid-3;k<=mid+4;k++)density[(k+bins)%bins]+=strength*(1+cos((k-at)*Math.PI/4))*.5
 }
 function frame(){
   const mean=density.reduce((s,n)=>s+n,0)/bins
   return {
     sends,glyphs,births,
     values:waves.map(n=>tanh(n/sqrt(30+glyphs))),
     field:density.map(n=>tanh((n-mean)/(12+sqrt(glyphs)*.55)))
   }
 }
 let previous=frame()
 const strips=seq.map(({sends:messages,arrivals,added})=>{
   const strip=[previous]
   // An arrival bends the receiving surface at its own step, including
   // arrivals carried across midnight. Its glyphs have already been counted.
   if(arrivals.length){
     for(const a of arrivals){
       const here=place(a.to),there=place(a.from)
       press(here,6)
       press(there,-3)
       waves[6]+=1.25*cos(tau*(here-there)/bins)
     }
     strip.push(frame())
   }
   for(const m of messages){
     const centre=record.multi?place(m.from):place('01')
     const artwork=/^Artwork /.test(m.actor)
     const azimuth=tau*centre/bins
     for(const token of m.glyphs){
       const n=canon[token]?.index
       if(!Number.isInteger(n))throw Error('Unknown glyph in drawing')
       // Identity, position in the entire day's stream and originating
       // room modulate ten harmonics of the same moving surface.
       const phase=.97*glyphs+(artwork ? .83 : 0)
       for(let k=0;k<10;k++){
         waves[k]+=sin((n+1)*(k+2)*.716+phase+azimuth*(1+k%3))
       }
       const at=record.multi?centre+2.5*sin(n*2.4):bins*n/47
       press(at,(artwork?1.6:1)*(.55+.4*cos(n*1.7)))
       glyphs++
     }
     for(const d of m.doors||[])if(d.status==='blocked'){
       // A blocked attempt indents the sending side only.
       press(centre,-8)
       waves[3]-=1.5
     }
     sends++
     strip.push(frame())
   }
   if(added.length){
     for(const room of added){
       press(place(room.id),8)
       births++
     }
     strip.push(frame())
   }
   previous=strip.at(-1)
   return strip
 })
 const extent=glyphs+births*18
 function sample(fraction){
   const time=Math.min(1,Math.max(0,fraction))*rounds
   const round=Math.max(1,Math.ceil(time))
   const strip=strips[round-1]
   const index=(time-(round-1))*(strip.length-1)
   const j=Math.floor(index),u=index-j,f=u*u*(3-2*u)
   const a=strip[j],b=strip[j+1]||a
   const length=a.glyphs+(b.glyphs-a.glyphs)*f
   const growth=a.births+(b.births-a.births)*f
   return {round,sends:a.sends,glyphs:a.glyphs,progress:glyphs?(length+18*growth)/extent:0,
     values:blend(a.values,b.values,f),field:blend(a.field,b.field,f)}
 }
 return {rounds,total:sends,glyphs,sample}
}
