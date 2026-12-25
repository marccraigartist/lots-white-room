// Use the roster at emission. The displayed room map also includes new rooms
// that came into being as this round settled, before they could send anything.
const check=(ok,why)=>{if(!ok)throw Error('Witness · '+why)}
const signs=list=>list.reduce((n,m)=>n+m.glyphs.length,0)
const artwork=m=>/^Artwork \d+$/.test(m.actor)
export function witnessScore(show,no,focus=null){
 const stage=show.stages[no]
 check(Number.isInteger(no)&&no>=1&&no<=5&&stage?.no===no,'Unknown round')
 const barrier=stage.frame.barrier
 const rooms=new Set(stage.frame.rooms.map(r=>r.id))
 check(focus===null||rooms.has(focus),'Unknown room')
 const rosters=new Map(),members=new Set()
 for(const r of show.data.rosters){
   if(r.barrier!==barrier)continue
   check(rooms.has(r.room)&&!rosters.has(r.room)&&Array.isArray(r.artists),'Invalid roster')
   rosters.set(r.room,r.artists)
   for(const a of r.artists){
     check(/^LOTS-\d+-\d+$/.test(a)&&!members.has(a),'Invalid member')
     members.add(a)
   }
 }
 for(const r of stage.prev.rooms)check((rosters.get(r.id)?.length??0)===r.residents,'Missing member')
 for(const m of stage.stream){
   check(m.barrier===barrier&&rooms.has(m.from)&&m.glyphs.length,'Invalid message')
   if(m.type==='arrival'){
     check(rooms.has(m.to)&&Number.isInteger(m.delivery),'Invalid delivery')
     continue
   }
   const roster=rosters.get(m.from)||[]
   check(roster.includes(m.actor)||artwork(m),'Invalid sender')
   if(m.type==='local'){
     check(m.signal==='ALL'||(!artwork(m)&&roster.includes(m.signal)),'Invalid address')
   }else{
     check(m.type==='out'&&m.signal==='OUTSIDE_K','Invalid outward signal')
     for(const d of m.doors)check(rooms.has(d.to)&&['delivered','pending','blocked','retired'].includes(d.status),'Invalid door')
   }
 }
 const sends=stage.sends.filter(m=>!focus||m.from===focus)
 const arrivals=stage.arrivals.filter(m=>!focus||m.to===focus)
 const out=sends.filter(m=>m.type==='out')
 const doors=out.flatMap(m=>m.doors)
 return {stage,rosters,sends,arrivals,tracks:[...arrivals,...sends],
   glyphs:signs(sends),copyGlyphs:signs(arrivals),
   inside:sends.length-out.length,outward:out.length,
   blocked:doors.filter(d=>d.status==='blocked').length,
   pending:doors.filter(d=>d.status==='pending').length,
   controllers:sends.filter(artwork).length}
}
