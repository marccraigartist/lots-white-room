globalThis.Deal12=(()=>{
const rules=[
 [782,'Half sum · ρ','(n−1)/2 − a'],
 [794,'Real character','sgn(x)ᵉ |x|ᵘ'],
 [796,'Complex character','r²ᵘ cos(kθ)'],
 [798,'Rotation','x cos θ + y sin θ'],
 [830,'Holomorphic exponent','u + k/2'],
 [832,'Conjugate exponent','u − k/2'],
 [4050,'Isobaric rank','Σ ranks'],
 [4055,'Satake shift','z · 2⁻ˣ'],
 [4058,'Infinitesimal shift','z + x'],
 [4081,'Euler polynomial','∏(1 − zᵢ X)'],
 [4083,'Tensor products','{aᵢ bⱼ}'],
 [4085,'Local power','2⁻ˢ']
]
function order(seed){
 let h=2166136261
 for(let c of seed)h=Math.imul(h^c.charCodeAt(0),16777619)
 let a=rules.map((_,i)=>i)
 for(let i=11;i;i--){h^=h<<13;h^=h>>>17;h^=h<<5;let j=(h>>>0)%(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a
}
// Three bytes from an encounter. Centre and bound the visual response.
function pulse(id,A,B,D){
 A&=255;B&=255;D&=255
 let x=(A-127.5)/128,y=(B-127.5)/128,z=(D-127.5)/128,u=y,k=D%7-3,t=x*Math.PI,n=3+B%9
 let v
 switch(id){
 case 0:v=((n-1)/2-A%n)*.52;break
 case 1:v=Math.sign(x)**(D%2)*Math.abs(x)**u;break
 case 2:v=(.5+B/255)**(2*z)*Math.cos(k*t);break
 case 3:v=z*Math.cos(t)+y*Math.sin(t);break
 case 4:v=u+k/2;break
 case 5:v=u-k/2;break
 case 6:v=(1+A%5+1+B%5+1+D%5-9)/2;break
 case 7:v=z*2**(-x);break
 case 8:v=z+x;break
 case 9:v=2*((1-z*x)*(1-y*x)-1);break
 case 10:v=[x,y].flatMap(a=>[z,x].map(b=>a*b)).reduce((s,w,i)=>s+(i%2?-w:w),0);break
 case 11:v=2**(-2*y)-1
 }
 return Math.tanh(v)
}
function tower(city){
 let deck=order(city.key),waves=deck.map(()=>0)
 let history=city.history.map((row,n)=>row.map(o=>{
 let v=o.v.map((x,j)=>{
 let p=pulse(deck[o.i],x,o.v[(j+5)%o.v.length],row[(o.i+1)%12].v[j])
 if(j===n)waves[o.i]+=p
 return (x+Math.round(101*p))&255
 })
 return {...o,v}
 }))
 return {...city,history,waves:waves.map(x=>Math.tanh(x*.67))}
}
const enabled=typeof document!=='undefined'&&new URLSearchParams(location.search).get('deal')==='1'
function mount(towers,getSeed){
 let btn=document.createElement('button')
 btn.textContent=enabled?'12 rules ↗':'12 rules ＋'
 document.querySelector('header').insertBefore(btn,document.getElementById('about'))
 btn.onclick=()=>{
 let seed=getSeed(),url=new URL(location.href)
 url.searchParams.set('deal',enabled?'0':'1')
 if(towers&&seed)url.hash=(wild?'w':'')+seed
 if(!enabled){location.href=url.href;return}
 let box=document.createElement('dialog')
 box.style.cssText='max-height:86dvh;overflow:auto;font:14px/1.65 Arial;background:white;color:black;padding:20px;width:min(410px,90vw)'
 box.innerHTML='<button style="float:right">Close ×</button><b>TWELVE / '+seed.slice(-6).toUpperCase()+'</b><p>'+ (towers?'In Tree with Langlands on, each LOT steers one main shoot. Its rule changes direction, climb and width as it grows. Classic combines the twelve signals across the building.':'Each active LOT bends the line and changes the message passed on.')+'</p>'+order(seed).map((id,i)=>{
 let [l,name,eq]=rules[id]
 return '<a style="display:block;color:black;border-bottom:1px solid #ddd;text-decoration:none" target="_blank" rel="noopener" href="https://github.com/constantterm/gln/blob/2e2c0bfdd88ec0fd0bc137d3b503558aeb2d7474/Challenge.lean#L'+l+'"><span style="float:right">'+eq+' ↗</span>'+String(i+1).padStart(2,'0')+'　'+name+'</a>'
 }).join('')+'<p>Tap a rule for its Lean source. These are numerical interpretations for drawing. A new seed reshuffles all twelve.</p><a style="color:black" href="'+(towers?'./?deal=1#free-1000-':'skyscrapers.html?deal=1#w')+seed+'">Same draw · '+(towers?'Line sculpture':'Skyscraper')+' ↗</a>　<a style="color:black" href="'+url.href+'">Remove rules</a>'
 document.body.append(box);box.querySelector('button').onclick=()=>box.close();box.onclose=()=>box.remove();box.showModal()
 }
}
return {enabled,order,pulse,tower,mount}
})()
