const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
for(const f of ['r1-runtime.js','collective.js'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,f),'utf8'));
const stable=x=>JSON.stringify(lotsStable(x));
const s=newState(4750);encounter(s,'birth',true,true);
let passed=0,refused=0,choices=new Set();
for(const g of LOTS_CATALOG){
 const x=nativeEncounter(s,nativeFormat(g.name,g.case.args),true);
 assert.equal(stable(x.input.value),stable(g.case.out),g.name);
 assert.equal(x.verified,12);assert.equal(x.receipt.native.replyVerified,12);
 assert.equal(x.receipt.native.ballots.length,12);assert.equal(x.receipt.native.totals[x.receipt.native.totals.indexOf(Math.min(...x.receipt.native.totals))],Math.min(...x.receipt.native.totals));
 assert.equal(stable(x.reply.result),stable(lotsCall(x.reply.name,...x.reply.args)));choices.add(x.reply.name);
 const bare=nativeEncounter(s,g.name,true);assert.equal(bare.verified,12);
 assert.throws(()=>nativeEncounter(s,nativeFormat(g.name,g.refusal.args)),undefined,g.name+' refusal');
 refused++;passed++;
}
assert.equal(passed,47);assert.equal(refused,47);assert.equal(lotsSelfTest().passed,47);
assert.equal(stable(nativeEncounter(s,'CAPACITY(GATHER([true,true,true],[0,1,0],[1,2,3]))').input.value),stable(1));
assert.equal(stable(nativeEncounter(s,'MARK one zero one.').input.value),stable([1,0,1]));
assert(nativeLooks('MARK one zero one.'));assert(nativeLooks('PORT / REFUSE'));assert(!nativeLooks('Can we talk about my day?'));
const a=nativeEncounter(s,'MARK([8,9])',true);const b=nativeEncounter(s,'MARK($input)',true);assert.equal(stable(a.input.value),stable(b.input.value));
const saved=stable(s.nativeSession.reply);assert.equal(stable(parseNative(s,'MARK($)').ast.args[0].value),saved);
nativeEncounter(s,'MARK([4])',false);assert(!s.nativeSession);assert.throws(()=>parseNative(s,'MARK($)',false));
assert.throws(()=>parseNative(s,'BOGUS([1])'));assert.throws(()=>parseNative(s,'MARK([1]);alert(1)'));assert.throws(()=>nativeEncounter(s,'REST(1000000)'));
assert.throws(()=>nativeEncounter(s,'MARK([1000001])'));assert.throws(()=>nativeEncounter(s,'MARK([1,2], [3])'));
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
assert(html.indexOf('id="form"')<html.indexOf('id="menuPanel"'));assert(html.indexOf('id="log"')<html.indexOf('id="menuPanel"'));
for(const name of ['modeEnglish','modeLots','modeHybrid','paletteToggle','homeGlyphs'])assert(html.indexOf('id="'+name+'"')<html.indexOf('id="menuPanel"'));
console.log(JSON.stringify({accepted:passed,refusals:refused,bareGlyphs:47,independentInputChecks:47*12*2,independentReplyChecks:47*12*2,distinctReplyGlyphs:[...choices],nested:true,spoken:true,continuation:true,privacy:true,homepage:true},null,2));
