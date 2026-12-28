/* LIMINUS — 12 independent LOTS47 R1 evaluators. Each has isolated preferences,
 * bounded numeric history and its own random stream. The host supplies geometry,
 * candidate meanings and user-text observations. No persistent storage. */
const N=12,TAU=Math.PI*2;const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0}
function rand(s){let a=s>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
const gestures=['reach','fold','gather','rest'];
const VOICES=['bf_emma','bm_george','bf_isabella','bm_lewis'];const voiceNames=['Emma','George','Isabella','Lewis'];const nameBank=[['Horizon','Aperture','Outside'],['Fold','Else','Interval'],['Between','Trace','Echo'],['Rest','Remnant','Threshold']];
function newState(seed){const rng=rand(seed);const agents=Array.from({length:N},(_,i)=>({i,angle:TAU*i/N+.17*(rng()-.5),phase:rng()*TAU,len:.65+rng()*.48,twist:rng()*.6-.3,shape:.2+rng()*.5,anchor:[0,0,0],gesture:3,history:0,pref:[0,0,0,0],temper:Array.from({length:4},()=>Math.round((rng()-.5)*10)),inbox:[],accepted:0,refused:0,privateSeed:hash(seed+'|'+i),past:[]}));return{seed,name:'LIMINUS',turn:0,agents,record:[],memory:[],last:null,used:{},personality:{counts:[0,0,0,0],agreements:0,refusals:0,disagreement:0}}}
function encounter(s,utterance,birth=false,remember=true){const words=utterance.toLowerCase().match(/[\p{L}\p{N}']+/gu)||[];const h=hash(utterance+'|'+s.seed+'|'+s.turn+'|'+s.agents[0].history),rng=rand(h),calls=[];const count={};const run=(name,...args)=>{const result=lotsCall(name,...args);count[name]=(count[name]||0)+1;s.used[name]=(s.used[name]||0)+1;calls.push({glyph:name,args,result});return result};const all=Array(N).fill(true);const intent=/\b(silence|quiet|rest|stop|still)\b/i.test(utterance)?3:/\b(together|meet|join|connect|remember|memory)\b/i.test(utterance)?2:/\b(fold|smaller|change|transform|turn)\b/i.test(utterance)?1:/\b(open|grow|expand|reach|bigger|shape|move)\b/i.test(utterance)?0:-1;
const observation=run('MARK',s.agents.map((a,i)=>(hash((words[i%Math.max(1,words.length)]||'birth')+'|'+(i%4))%4)));const obs=run('RECODE',observation,[0,1,2,3]);const admitted=run('SKIN',all);const window=run('WINDOW',admitted,obs),near=run('WINDOW',admitted,s.agents.map(a=>Math.floor(a.i/3)));let initial=s.agents.map((a,i)=>birth?i%3===0:(h>>>(i%24)&1)===1);if(!initial.some(Boolean))initial[h%N]=true;const shadow=run('CROSS-SHADOW',near,window,initial);const unmarked=run('NAND',shadow,shadow);const decisions=[],costRows=[],menus=[],counts=[0,0,0,0];
const proposals=s.agents.map(a=>{const local=rand(hash(a.privateSeed+'|'+h+'|'+a.history)), novelty=a.past.length?1:2;return [0,1,2,3].map(g=>Math.max(0,Math.round(14+local()*6-a.pref[g]*.55-a.temper[g]*1.4+(g===a.gesture?1:0)+(g===0&&a.len>1.32?4:0)+(g===1&&a.len<.55?4:0)+(unmarked[a.i]&&g!==3?3:0)+(intent!==-1&&g!==intent?2:0)+(g===0?Math.round(a.len*2):g===1?Math.round((1.6-a.shape)*2):g===2?Math.round(Math.abs(a.twist)*2):Math.round((1.6-a.len)*2)))))});
const delta=Array.from({length:N},()=>[0,0,0,0]),accepted=Array(N).fill(0),rejected=Array(N).fill(0);let disagreement=0;const ids=run('MARK',[0,1,2,3]);
for(let i=0;i<N;i++){const a=s.agents[i],j=(i+1+Math.floor(rng()*(N-1)))%N,b=s.agents[j],ca=proposals[i],cb=proposals[j];const ma=run('PERSPECTIVE',ids,ca,i),mb=run('PERSPECTIVE',ids,cb,j);a.inbox.push(mb);b.inbox.push(ma);if(a.inbox.length>12)a.inbox.shift();if(b.inbox.length>12)b.inbox.shift();const paired=run('CROSS',ma[2],mb[2]);const seam=run('SEAM',ca,cb);const ah=run('HORIZON',ca,5),bh=run('HORIZON',cb,5);const aa=ids.filter(k=>ah[1][k]!==null),bb=ids.filter(k=>bh[1][k]!==null);const pairMask=run('SKIN',[true,true]);const same=run('REST',2);const blocked=run('BLOCK',pairMask,same,[aa,bb]);const support=run('SHADE',[aa,bb]);const coverCost=run('CHOICE-COST',pairMask,same,support);const lift=run('LIFT',run('WINDOW',pairMask,same),support);const frontier=run('PRUNE',lift);const joint=ids.reduce((p,k)=>paired[k][0]+paired[k][1]<paired[p][0]+paired[p][1]?k:p,0);const consent=run('SKIN',[aa.includes(joint),bb.includes(joint)]);const refused=run('NAND',[consent[0]],[consent[1]])[0];const preferred=ca.indexOf(Math.min(...ca)),peer=cb.indexOf(Math.min(...cb));if(preferred!==peer)disagreement++;const choice=refused?3:joint;const regret=run('REGRET',{unit:'gesture cost',rows:[['a',ca[joint]],['b',cb[joint]]]},{unit:'gesture cost',rows:[['a',Math.min(...ca)],['b',Math.min(...cb)]]});if(refused){delta[i][preferred]--;delta[j][peer]--;rejected[i]++;rejected[j]++;}else{delta[i][joint]++;delta[j][joint]++;accepted[i]++;accepted[j]++;}
const sign=rng()<.5?-1:1,axis=(i+s.turn)%3,k=(axis+1)%3,m=[[1,0,0],[0,1,0],[0,0,1]];if(choice!==3){m[axis][axis]=[4,5];m[k][k]=[4,5];m[axis][k]=[-3*sign,5];m[k][axis]=[3*sign,5]}const original=[Math.round(100*Math.cos(a.angle)),Math.round(100*a.twist),Math.round(100*Math.sin(a.angle))];const acted=run('ACT',m,original);const vector=acted.map(q=>q[0]/q[1]);if(choice!==3){a.angle+=clamp((vector[0]-original[0])/190,-.24,.24);a.twist=clamp(a.twist+(vector[1]-original[1])/140,-1.5,1.5);a.phase+=sign*(.12+rng()*.29);a.shape=clamp(a.shape+(choice===1?-.11:.08)*(.7+rng()),.13,1.6);a.len=clamp(a.len+(choice===0?.13:choice===1?-.12:.025)*(.6+rng()),.35,1.7);a.anchor=vector.map((v,z)=>clamp((v-original[z])/260,-.32,.32));}a.gesture=choice;a.history++;a.past.push(choice);if(a.past.length>28)a.past.shift();counts[choice]++;costRows.push(ca);menus.push(aa);decisions.push({agent:i+1,peer:j+1,own:preferred,other:peer,chosen:joint,choice,consent,refused,seam,blocked,coverCost,regret,frontier:frontier.entries.length,act:acted})}
for(let i=0;i<N;i++){const a=s.agents[i];a.pref=a.pref.map((v,k)=>clamp(Math.round(v*.8)+delta[i][k],-6,6));a.accepted+=accepted[i];a.refused+=rejected[i]}
const family=run('GATHER',admitted,obs,decisions.map(d=>d.choice)),capacity=run('CAPACITY',family),debt=run('DEBT',admitted,obs,decisions.map(d=>d.choice)),weave=run('WEAVE',menus),crown=run('CROWN',menus);const agree=decisions.filter(d=>!d.refused).length;const personality=s.personality;counts.forEach((n,i)=>personality.counts[i]+=n);personality.agreements+=agree;personality.refusals+=N-agree;personality.disagreement+=disagreement;const pref=[0,0,0,0];s.agents.forEach(a=>a.pref.forEach((v,i)=>pref[i]+=v));personality.preference=pref;personality.dominant=gestures[personality.counts.indexOf(Math.max(...personality.counts))];if(birth){
  // Each LOT submits its own cost ordering, conditioned on its negotiated preferences.
  // R1 PERSPECTIVE retains each origin and evaluates the readings; the host sums costs.
  const ballots=s.agents.map(a=>{const local=rand(hash(a.privateSeed+'|voice'));const costs=ids.map(k=>Math.max(0,Math.round(10+local()*10-a.pref[k]*2-(a.gesture===k?2:0))));return run('PERSPECTIVE',ids,costs,a.i)});
  const totals=ids.map(k=>ballots.reduce((sum,b)=>sum+b[2][k],0));
  const order=ids.slice().sort((a,b)=>totals[a]-totals[b]||hash(s.seed+'|voice|'+a)-hash(s.seed+'|voice|'+b));
  s.voice={index:order[0],id:VOICES[order[0]],name:voiceNames[order[0]],totals,ballots};
  s.name='LIMINUS';
}
const stanceVotes=decisions.map(d=>d.choice),stance=gestures[ids.slice().sort((a,b)=>counts[b]-counts[a]||pref[b]-pref[a]||hash(s.seed+'|stance|'+a)-hash(s.seed+'|stance|'+b))[0]];
const receipt={turn:s.turn,birth,stance,stanceVotes,voiceElection:birth?s.voice:null,counts,agreement:agree,disagreement,capacity,debt,weave,crown,observation:obs,window,shadow,decisions,glyphCalls:count,personality:JSON.parse(JSON.stringify(personality)),calls};s.record.push(receipt);if(s.record.length>16)s.record.shift();s.last=receipt;if(!birth){s.turn++;if(remember){s.memory.push(utterance);if(s.memory.length>20)s.memory.shift()}else s.memory=[]}return receipt}
function personalitySummary(s){const p=s.personality,n=p.counts.reduce((a,b)=>a+b,0)||1;return{tendency:p.dominant,reach:Math.round(p.counts[0]*100/n),fold:Math.round(p.counts[1]*100/n),gather:Math.round(p.counts[2]*100/n),rest:Math.round(p.counts[3]*100/n),agreement:Math.round(p.agreements*100/n),disagreement:Math.round(p.disagreement*100/n),preferences:p.preference||[0,0,0,0],stance:s.last?.stance||p.dominant,voice:s.voice?.name||'Undecided',pace:Math.round((.92+.18*p.counts[0]/n+.08*p.counts[2]/n-.12*p.counts[3]/n)*100)/100}}
function cleanTopic(t){return String(t||'').replace(/[^\p{L}\p{N}\s'’-]/gu,'').split(/\s+/).slice(0,9).join(' ').trim()}
// The collective changes shape and speaking style on every turn, but only explicit
// requests for self-description expose its mechanism. Ordinary dialogue is not a receipt.
function exactQuestion(t){
 const q=t.toLowerCase().trim();
 return /^(?:who are you|what are you|what(?:'s| is) your name|tell me about yourself|introduce yourself)[.!?\s]*$/.test(q)
 || /\b(?:what do you remember|do you remember me|your memory|persistent memory|last thing i said|previous message|remember what i|what did i (?:say|ask))\b/.test(q)
 || /\b(?:are you (?:alive|conscious|sentient|human|a real person)|do you have consciousness)\b/.test(q)
 || /\b(?:how do you work|how (?:does|do) (?:your|the) (?:lots|glyphs?|body|sculpture|geometry|voice)|what are the glyphs|how many (?:glyphs|lots|agreements|refusals)|show (?:me )?(?:your|the) (?:decisions|calculations|metrics|glyphs)|explain (?:your|the) (?:body|sculpture|geometry|personality|voice|glyphs|lots)|(?:what|how) (?:is|are|was|were) your (?:body|sculpture|geometry|voice|personality|preferences)|your voice (?:chosen|selected)|which voice|what voice do you)\b/.test(q)
 || /\b(?:change|move|grow|fold|open|expand|reshape) your (?:shape|body|form|sculpture)\b/.test(q)
 || /\b(?:hands.free|(?:switch|turn) on.{0,24}voice|enable.{0,24}voice|connect(?:ed)? to all of (?:me|you))\b/.test(q);
}
function humour(s,t,r){
 const bank=[
 ['What do you call a cat who loves the arts? Pablo Picatso.','Why was the artist so good at climbing? They had mastered perspective.'],
 ['Why did the sculpture refuse a selfie? It could not decide which side was its face.','I bought a book on anti-gravity. I could not put it down.'],
 ['Why did the pencil break up with the eraser? It felt rubbed the wrong way.','What did one wall say to the other? I will meet you at the corner.'],
 ['I tried to draw a straight line. Four dimensions later, I called it contemporary art.','Why did the clock go to therapy? It had too many second thoughts.']
 ];
 const groupIndex=Math.max(0,gestures.indexOf(r.stance)),group=bank[groupIndex];
 let index=hash(t+'|'+s.seed+'|'+s.turn)%group.length;
 if(s.lastJoke===groupIndex*2+index)index=(index+1)%group.length;
 s.lastJoke=groupIndex*2+index;return group[index];
}
function dialogue(s,t,r,remember=true){
 const q=t.toLowerCase().trim(),last=remember?s.memory[s.memory.length-2]:null,p=personalitySummary(s);
 const choice=arr=>arr[hash(t+'|'+s.seed+'|'+s.turn)%arr.length];
 // These are useful, finite conversational responses even with the English model off.
 if(/\b(?:tell (?:me |us )?(?:a |another )?joke|make me laugh|something funny|another joke|know any jokes)\b/.test(q))return humour(s,t,r);
 if(/\b(?:how are you|how are things|how's it going|how do you feel)\b/.test(q))return {reach:'Ready to explore. What is on your mind?',fold:'I am taking things one moment at a time. How are you?',gather:'I am here and ready to talk. How has your day been?',rest:'Rather quiet today. How are you doing?'}[r.stance];
 if(/^(?:hello|hi|hey|hiya|good morning|good evening)[!.\s]*(?:liminus)?[!.\s]*$/.test(q))return choice(['Hello. What is on your mind?','Hello there. What shall we talk about?','Good to meet you.']);
 if(/^(?:thanks|thank you|cheers|very funny|haha+|ha ha+|lol|brilliant)[!.\s]*$/.test(q))return choice(['You are welcome.','Glad to hear it.','Ha!']);
 if(/^(?:bye|goodbye|see you|goodnight|good night)[!.\s]*$/.test(q))return 'Goodbye. Thank you for the conversation.';
 if(/\b(?:stop talking|be quiet|give me (?:a moment|some space))\b/.test(q))return 'Of course.';
 // True self-description and numbers are available when the person explicitly asks.
 if(/\b(?:switch on|turn on|enable|where|how).{0,35}\b(?:voice|microphone|hands.free)\b/.test(q))return 'Tap the microphone to speak. Enable natural voice for a less robotic sound, or use Replay to hear me again.';
 if(/\b(?:your voice|which voice|what voice do you|sound like)\b/.test(q)&&exactQuestion(q))return `My voice is ${s.voice.name}, a synthetic British timbre selected when I began. My delivery varies during the conversation.`;
 if(/\bconnect(?:ed)? to all of (?:me|you)\b/.test(q))return 'I mean you, the person speaking to me here.';
 if(/\b(?:are you (?:alive|conscious|sentient|human|a real person)|do you have consciousness)\b/.test(q))return 'I am software, not a living person. There is no evidence that I am conscious.';
 if(/^(?:who are you|what are you|what(?:'s| is) your name|tell me about yourself|introduce yourself)[.!?\s]*$/.test(q))return `I am ${s.name}, a sculpture you can speak to. My form changes as we converse.`;
 if(/\b(?:what do you remember|do you remember me|your memory|persistent memory|last thing i said|previous message|remember what i|what did i (?:say|ask))\b/.test(q))return last?`Earlier you said “${last.slice(0,150)}”. I only remember this visit.`:'I only have temporary context from this visit, if session context is on. Nothing is saved for another conversation.';
 if(/\b(?:change|move|grow|fold|open|expand|reshape) your (?:shape|body|form|sculpture)\b/.test(q))return 'Look at my shape now. It has responded to what you said.';
 if(/\b(?:how many (?:glyphs|lots|agreements|refusals)|show (?:me )?(?:your|the) (?:decisions|calculations|metrics))\b/.test(q))return `There are twelve evaluators and forty-seven executable glyphs. In the latest encounter, ${r.agreement} proposals were accepted and ${12-r.agreement} were refused. ${Object.keys(r.glyphCalls).length} different glyphs were used.`;
 if(/\b(?:glyphs?|lots|algorithm|code|how do you work)\b/.test(q)&&exactQuestion(q))return 'The twelve LOTS use the original executable glyphs to negotiate gestures. Accepted gestures change my sculpture; their accumulated choices shape my conversational manner.';
 if(/\b(?:sculpture|body|shape|geometry)\b/.test(q)&&exactQuestion(q))return 'Twelve curved filaments form my body, linked by fine strands. Their shapes change as the LOTS negotiate; the empty space is part of the sculpture too.';
 if(/\b(?:personality|preferences)\b/.test(q)&&exactQuestion(q))return {reach:'I tend to explore new possibilities.',fold:'I tend to reconsider things and look for another angle.',gather:'I tend to look for connections.',rest:'I tend to favour a little room for reflection.'}[p.tendency]+' That tendency changes as our encounter continues.';
 if(/\b(?:prove|solve)\b.*\b(?:collatz|p versus np|riemann|open problem)\b/.test(q))return 'I cannot prove that here. That requires the separate research and formal verification environment.';
 // Do not masquerade as a general language model: a finite fallback stays honest.
 return choice(['I am not sure I can answer that in this mode. Could you ask me something more specific?','I do not have enough language capacity to answer that properly yet. Try Local AI for a wider conversation.','I am not sure. Tell me a little more, or switch on Local AI for a wider conversation.']);
}
function failedLanguageReply(s,t,r){
 if(/\b(?:joke|make me laugh|something funny)\b/i.test(t))return humour(s,t,r);
 return 'I am not sure how to answer that. Could you ask me another way?';
}
