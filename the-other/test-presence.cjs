/* Reproducible, zero-network regression of the new presence architecture.
 * Actual local model inference and microphone hardware are not simulated as proof.
 * Run: node the-other/test-presence.cjs
 */
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const c=vm.createContext({console});
vm.runInContext(['r1-runtime.js','collective.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+';globalThis.api={newState,encounter,presencePlan,electDelivery,lotsSelfTest,deliveryFeatures};',c);
const a=c.api;
let turns=0,exact=0;const choices=new Set();
function open(seed){const s=a.newState(seed);a.encounter(s,'birth',true);return s}
function ask(s,q,history=[],proposal='',remember=true){
 const r=a.encounter(s,q,false,remember),p=a.presencePlan(s,q,r,remember,history);
 const text=a.electDelivery(s,r,p,q,history,proposal,remember);
 turns++;return {r,p,text};
}
const marc=[
 ["Hello I'd like to ask you a question",null],["Can you add 1+1",2],["And 2+2",4],["2+2 = 4 not 3+2 = 5 2+2 = 4",4],["I'm imagining that 2+2 equals something and can you tell me what it is",4],["2+2 = 4 do you agree",4],["So what's 2+2",4],["And what's 2+3",5],["I said 2+3",5],["Oh you're on the road now what's 10+10",20],["Try 10+10",20],["Oh well done okay what's 22+23",45],["Was 23+22",45]
];
for(let seed=1;seed<=5;seed++){
 const s=open(seed);for(const [q,n] of marc){const x=ask(s,q);if(n!==null){assert(x.p.calculation?.verified,q+' -> '+x.text);assert.equal(x.p.calculation.agree,12);assert(x.text.includes('is '+n),q+' -> '+x.text);assert.equal(x.r.delivery.source,'verified calculation');exact++}else assert(/go ahead|ask away/i.test(x.text));}
}
const s=open(17);
for(let i=1;i<=24;i++){
 const x=ask(s,"Oh well done, and what's "+(i*11)+" plus "+(i*7)+"?",[],"The answer is 999.");
 assert(x.p.calculation?.verified);assert(x.text.includes('is '+i*18+'.'));assert(!x.text.includes('999'));exact++;
}
let x=ask(s,'2+2 = 5 do you agree?',[],'Yes, 5.');assert(x.p.calculation.verified);assert.equal(x.p.calculation.claimsCorrect,false);assert(/not 5/.test(x.text));exact++;
x=ask(s,'add five to that');assert(x.p.calculation?.verified);assert(x.text.includes('9.'));exact++;
x=ask(s,'What is 5 divided by 0?');assert.equal(x.text,'Division by zero is undefined.');
ask(s,'My name is Alex');ask(s,"I'm working on a sculpture that changes when people talk to it");ask(s,'I love street art');
x=ask(s,'What am I working on?');assert(x.text.includes('sculpture that changes when people talk to it'));
x=ask(s,'What did I tell you about myself?');assert(x.text.includes('Alex')&&x.text.includes('street art'));
assert(!JSON.stringify(x.r).includes('sculpture that changes'));
x=ask(s,'What am I working on?',[],'',false);assert(/context is off/.test(x.text));
x=ask(s,'Can we discuss an idea about light?',[],'Light changes our perception of a shape. Imagine a shadow that becomes part of the artwork.');
assert.equal(x.r.delivery.source,'local language proposal');assert.equal(x.r.delivery.ballots.length,12);assert(x.text.includes('Light changes'));
x=ask(s,'Can we discuss an idea about light?',[],"I'm alive. I'm conscious.");assert(x.r.delivery.languageRejected);assert(!x.text.includes("I'm conscious"));
x=ask(s,'What if the space were blue?',[{role:'assistant',content:'Light changes our perception of a shape.'}],'Light changes our perception of a shape.');assert(x.r.delivery.languageRejected);
x=ask(s,'Who are you?',[],'I am a human.');assert(!x.text.includes('human.')||x.text.includes('not'));assert.equal(x.r.delivery.source,'grounded core');
for(let seed=1;seed<=12;seed++){const z=open(seed);const y=ask(z,'What do you want to do?');choices.add(y.p.strategy);assert.equal(y.r.cognition.ballots.length,12)}
assert(choices.size>1);assert.equal(a.lotsSelfTest().passed,47);
console.log(JSON.stringify({passed:true,turns,exactVerified:exact,canonicalGlyphChecks:47,distinctInitiativeChoices:[...choices],notes:'Local model proposals are fixtures; actual inference and voice acoustics require a supported device.'},null,2));
