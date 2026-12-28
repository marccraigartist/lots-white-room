// LOTS47 R1: four byte-preserved browser operator modules from the verified 26 Dec archive.
function early(id, args) {
  "use strict";
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const nat = x => check(Number.isSafeInteger(x) && x >= 0, "Use nonnegative safe integers.");
  const bool = x => check(typeof x === "boolean", "Expected true or false.");
  const exact = (xs, n, why) => check(Array.isArray(xs) && xs.length === n, why);
  function array(xs, validate, min = 1, max = 64) {
    check(Array.isArray(xs) && xs.length >= min && xs.length <= max,
          "Expected a list of " + min + " to " + max + " entries.");
    for (const x of xs) validate(x);
  }
  const row = xs => array(xs, nat);
  const mask = xs => array(xs, bool);
  const family = xs => array(xs, vs => array(vs, nat, 0));
  const align = (xs, ...others) =>
    check(others.every(ys => ys.length === xs.length), "Histories must align.");
  const overlap = (a, b) => a.some(v => b.includes(v));
  const common = rows => rows.length === 0 || rows[0].some(v => rows.every(r => r.includes(v)));
  const split = values => values.some(v => v !== values[0]);
  function groups(admitted, obs, payload) {
    const byReading = new Map();
    for (let i = 0; i < obs.length; ++i) {
      if (!admitted[i]) continue;
      if (!byReading.has(obs[i])) byReading.set(obs[i], []);
      byReading.get(obs[i]).push(payload[i]);
    }
    return Array.from(byReading.values());
  }

  nat(id);
  check(id >= 1 && id <= 16, "Unsupported Early glyph.");
  exact(args, [0, 1, 1, 2, 2, 1, 3, 2, 2, 2, 3, 1, 1, 1, 1, 2, 1][id],
        "Wrong number of arguments.");
  const [a, b, c] = args;
  switch (id) {
    case 1:
      row(a);
      return a.slice();
    case 2:
      nat(a);
      check(a >= 1 && a <= 64, "Use 1 to 64 histories.");
      return Array(a).fill(0);
    case 3:
      row(a); row(b); align(a, b);
      return a.map((v, i) => [v, b[i]]);
    case 4:
      row(a); row(b);
      check(a.every(v => v < b.length), "Missing lookup entry.");
      return a.map(v => b[v]);
    case 5:
      mask(a);
      return a.slice();
    case 6:
      mask(a); row(b); family(c); align(a, b, c);
      return groups(a, b, c).some(g => !common(g));
    case 7:
    case 8:
    case 9: {
      exact(a, 4, "Expected four transition fields.");
      const [old, kept, after, tasks] = a;
      row(old); mask(kept); row(after); family(tasks); mask(b);
      align(old, kept, after, tasks, b);
      const selected = (_, i) => b[i];
      check(!split(old.filter(selected)) && !common(tasks.filter(selected)),
            "The witness must originally share a reading but have no common response.");
      const lost = b.some((w, i) => w && !kept[i]);
      if (id === 9) return lost;
      const changed = split(after.filter(selected));
      return !lost && (id === 7 ? !changed : changed);
    }
    case 10:
      mask(a); row(b); row(c); align(a, b, c);
      return groups(a, b, c).some(split);
    case 11:
      family(a);
      return a.map(r => r.slice());
    case 12:
      family(a);
      return a.every(x => a.every(y => overlap(x, y))) && !common(a);
    case 13:
    case 14: {
      exact(a, 2, "Expected [source,target].");
      const [src, dst] = a;
      family(src); family(dst); align(src, dst);
      if (id === 13) return dst.some(r => r.length === 0);
      return src.some((x, i) => dst[i].length > 0 &&
        src.some((y, j) => dst[j].length > 0 && overlap(x, y) && !overlap(dst[i], dst[j])));
    }
    case 15: {
      family(a);
      exact(b, 3, "Expected [k,answers,menus].");
      const [k, answers, menus] = b;
      nat(k); family(answers); family(menus); align(a, answers);
      check(k <= 64 && menus.every(r => r.length <= k), "Menu exceeds budget.");
      check(a.every(r => r.every(v => v < menus.length)), "Missing reading index.");
      return a.every((r, i) => r.every(v => overlap(answers[i], menus[v])));
    }
    case 16:
      array(a, r => array(r, pair => array(pair, nat, 2, 2), 0));
      return a.map(r => r.map(pair => pair.slice()));
  }
}

function middle(id,args) {
  "use strict";
  function check(ok,msg) { if (!ok) throw new Error(msg); }
  const array = Array.isArray, integer = Number.isSafeInteger;
  const nat = x => integer(x) && x >= 0;
  const size = (x,lo,hi=lo) => array(x) && x.length >= lo && x.length <= hi;
  const row = x => array(x) && x.every(nat);
  const rows = x => array(x) && x.every(row);
  const pair = x => size(x,2);
  const rect = x => size(x,1,64) && rows(x) && size(x[0],1,64) &&
    x.every(r => r.length === x[0].length);
  const indices = n => Array.from({length:n},(_,i)=>i);
  const min = x => x.reduce((a,b) => a < b ? a : b);
  function safe(value) {
    const n = Number(value);
    check(integer(n), "Result exceeds the browser’s exact integer range.");
    return n;
  }
  // Depth-first enumeration stops on the first witness. No product is stored.
  function someAssignment(domains,accept) {
    const choice = [];
    function next(i) {
      if (i === domains.length) return accept(choice);
      for (const value of domains[i]) {
        choice[i] = value;
        if (next(i+1)) return true;
      }
      return false;
    }
    return next(0);
  }
  const bounded = d => size(d,1,12) && rows(d) &&
    d.every(r => r.length <= 16 && new Set(r).size === r.length) &&
    d.reduce((n,r) => n*Math.max(1,r.length),1) <= 16384;
  const validBans = (b,n) => size(b,0,512) && b.every(r =>
    size(r,4) && row(r) && r[0] < n && r[2] < n);
  const permits = (b,x) => b.every(([i,a,j,c]) => x[i] !== a || x[j] !== c);
  check(nat(id) && id >= 17 && id <= 28 && size(args,[1,1,2,2,2,2,3,1,3,2,1,2][id-17]),
        "Unknown glyph or wrong number of arguments.");
  const [x,y,z] = args;

  if (id === 17) {
    check(pair(x) && x.every(rect) && size(x[0][0],2,6) &&
          x[0][0].length === x[1][0].length &&
          x.every(t => t.every(r => r.every(v => v <= 1))),
          "Provide two binary tables with matching width 2 to 6 and 1 to 64 rows each.");
    const k = x[0][0].length;
    // All reduced rows are binary, so full cardinality proves full coverage.
    for (const table of x) for (let i=0;i<k;i++) {
      const signatures = new Set(table.map(r => r.filter((_,j)=>j!==i).join("")));
      if (signatures.size !== 2**(k-1)) return false;
    }
    const second = new Set(x[1].map(r => r.join("")));
    return x[0].every(r => !second.has(r.join("")));
  }
  if (id === 18) {
    check(size(x,2,8) && x.every(rect) && size(x[0][0],2,8) &&
      x.every(t => t[0].length === x[0][0].length &&
        t.every(r => r.some(v => v !== 2) &&
          r.every((v,i) => v <= 2 && (v === 2) === (t[0][i] === 2)))),
      "Use 2 to 8 nonempty tables of width 2 to 8. Mark omitted coordinates with 2 in every row of their table.");
    const agrees = (a,b) => a.every((v,i) => v === 2 || b[i] === 2 || b[i] === v);
    const extendsRow = r => x.every(t => t.some(q => agrees(r,q)));
    return x.every(t => t.every(extendsRow)) &&
      !someAssignment(x[0][0].map(()=>[0,1]),extendsRow);
  }
  if (id === 19) {
    check(args.every(t => size(t,1,128) && t.every(r => pair(r) && row(r[0]) &&
      r[0].length > 0 && nat(r[1]) && r[1]<t.length)) && x.length === y.length,
      "Both instruments require the same states, each with a reading trace and valid next-state index.");
    return x.map(([trace,s]) => [trace.concat(y[s][0]),y[s][1]]);
  }
  if (id === 20 || id === 21 || id === 23) {
    let a,b,edges;
    if (id === 20) {
      check(rect(x) && rect(y) && x[0].length === y[0].length,
        "Use two natural cost matrices with matching width and 1 to 64 rows and columns.");
      const totals = t => t[0].map((_,i) => t.reduce((s,r) => s+BigInt(r[i]),0n));
      a = totals(x);
      b = totals(y);
    } else {
      const left = id === 23 ? y : x, right = id === 23 ? z : y;
      check(size(left,1,256) && row(left) && row(right) && left.length === right.length,
        "Use two aligned rows of 1 to 256 natural costs.");
      a = left.map(BigInt);
      b = right.map(BigInt);
    }
    if (id === 23) {
      check(size(x,1,1024) && x.every(r => pair(r) && row(r) &&
        r[0]<a.length && r[1]<b.length), "Supply 1 to 1024 valid pairs of answer indices.");
      edges = x;
    } else edges = indices(a.length).map(i => [i,i]);
    const pa = min(a), pb = min(b);
    return safe(min(edges.map(([i,j]) => (a[i]-pa)+(b[j]-pb))));
  }
  if (id === 22 || id === 26) {
    const vec = t => pair(t) && t.every(integer);
    check(pair(x) && x.every(vec) && vec(y), "Supply two integer direction vectors and one integer input vector in the plane.");
    const [u,w] = x.map(t=>t.map(BigInt)), v = y.map(BigInt);
    const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
    const norm = a => dot(a,a);
    const proj = (a,b) => a.map(c => c*dot(a,b));
    const perp = a => [-a[1],a[0]];
    const tilt = (a,b) => proj(b,proj(a,v));
    const d = norm(u)*norm(w);
    check(d>0n, "A zero direction does not specify a projection line.");
    if (id === 22) {
      const t = tilt(u,w);
      return {vector:t.map(safe),divisor:safe(d),weight:[safe(norm(t)),safe(d*d)]};
    }
    const weights = [u,perp(u)].flatMap(a => [w,perp(w)].map(b => safe(norm(tilt(a,b)))));
    return {weights,divisor:safe(d*d)};
  }
  if (id === 24) {
    check(size(x,2,32) && rows(x) && x.every(r => r.length <= 32),
      "Use 2 to 32 answer sets with at most 32 natural labels each.");
    const free = tables => tables[0].some(v => tables.every(t => t.includes(v)));
    return !free(x) && x.every((_,i) => free(x.filter((_,j) => i!==j)));
  }
  if (id === 25) {
    check(pair(x) && bounded(x[0]) && validBans(x[1],x[0].length) &&
      size(z,1,64) && rows(z) && rows(y) && y.length === z.length &&
      y.every(r => r.every(i => i < x[0].length)),
      "Check the answer domains, bans, reading indices and aligned history menus.");
    const [domains,bans] = x;
    // Eliminate every answer refused by at least one history that can emit i.
    const allowed = z.map(r => new Set(r));
    const readings = y.map(r => new Set(r));
    const filtered = domains.map((r,i) => r.filter(v =>
      readings.every((set,j) => !set.has(i) || allowed[j].has(v))));
    return someAssignment(filtered,t => permits(bans,t));
  }
  if (id === 27) {
    check(pair(x) && bounded(x[0]) && pair(x[1]) && row(x[1][0]) &&
      x[1][0].length+1 === x[0].length && x[1][0].every((p,i)=>p<=i) &&
      validBans(x[1][1],x[0].length) &&
      x[1][1].every(([i,,j]) => j>0 && x[1][0][j-1]===i),
      "Tree parents must precede children. Each ban must name a parent and its child.");
    const [menus,[,bans]] = x;
    return menus[0].filter(v => someAssignment([[v],...menus.slice(1)], t=>permits(bans,t)));
  }
  check(rect(x) && nat(y) && y>=1 && y<=8 && x[0].length**y <= 16384,
    "Use a rectangular cost matrix with 1 to 8 slots and at most 16,384 ordered menus.");
  const answers = indices(x[0].length);
  let best = null;
  someAssignment(Array(y).fill(answers),m => {
    let cost = 0n;
    for (const r of x) {
      let p = r[m[0]];
      for (const i of m) if (r[i] < p) p = r[i];
      cost += BigInt(p);
    }
    if (best === null || cost < best) best = cost;
    return best === 0n;
  });
  return safe(best);
}

function late(id,args){
  "use strict";
  function requireOK(ok,message){ if(!ok) throw new Error(message); }
  const isList=Array.isArray, int=Number.isSafeInteger;
  const nat=x=>int(x)&&x>=0;
  const extent=a=>isList(a)&&a.length>=1&&a.length<=64;
  const nums=a=>extent(a)&&a.every(nat);
  const mask=a=>extent(a)&&a.every(x=>typeof x==="boolean");
  const pair=a=>isList(a)&&a.length===2;
  const unique=a=>new Set(a).size===a.length;
  const arity=[2,2,2,2,2,3,2,2,3,2,3,1];
  requireOK(int(id)&&id>=29&&id<=40&&isList(args)&&args.length===arity[id-29],"Wrong glyph or number of arguments.");
  const [j,k,l]=args;
  function horizon(cost,b){
    requireOK(nums(cost)&&nat(b),"Use 1–64 natural costs and a nonnegative integer budget.");
    const m=Math.min(...cost);
    // Subtract before comparing, so no intermediate exceeds the safe range.
    return [m,cost.map(x=>x-m<b?x:null)];
  }
  function shadow(groups,p){
    requireOK(mask(p)&&isList(groups)&&groups.length<=64&&groups.every(nums)&&
      unique(groups.flat())&&groups.every(f=>f.every(i=>i<p.length)),
      "Use disjoint nonempty fibres with indices in the 1–64 row mask.");
    const out=p.map(()=>false);
    for(const f of groups) if(f.some(i=>p[i])) for(const i of f) out[i]=true;
    return out;
  }
  function fraction(v){
    if(int(v)) return [BigInt(v),1n];
    requireOK(pair(v)&&int(v[0])&&nat(v[1])&&v[1]>0,
      "Use safe integer values or [numerator, positive denominator] pairs.");
    return [BigInt(v[0]),BigInt(v[1])];
  }
  function simplify(n,d){
    let a=n<0n?-n:n,b=d;
    while(b) [a,b]=[b,a%b];
    return [n/a,d/a];
  }
  function safe(x){
    const n=Number(x);
    requireOK(int(n),"Exact output exceeds the browser’s safe integer range. Use the Lean runtime.");
    return n;
  }
  switch(id){
    case 29:{
      requireOK(extent(j)&&j.every(r=>isList(r)&&r.length<=64&&
        r.every(t=>isList(t)&&t.length<=2&&t.every(nat))&&unique(r.map(t=>JSON.stringify(t)))),
        "Expected 1–64 histories of up to 64 distinct tuples, arity 0–2.");
      const all=j.flat();
      requireOK(all.every(t=>t.length===all[0].length),"Port tuples must have one common arity.");
      switch(k){
        case "keep": return j.map(r=>r.map(t=>t.slice()));
        case "dup-shared":
        case "dup-resample":
          requireOK(all.every(t=>t.length===1),"Duplication needs unary tuples.");
          return j.map(r=>k==="dup-shared"?r.map(a=>a.concat(a)):r.flatMap(a=>r.map(b=>a.concat(b))));
        case "ident":
          requireOK(all.every(t=>t.length===2),"Identification needs binary tuples.");
          return j.map(r=>r.filter(([a,b])=>a===b).map(([a])=>[a]));
        case "drop": return j.map(r=>r.length?[[]]:[]);
        default: throw new Error("Unknown port mode.");
      }
    }
    case 30: return horizon(j,k);
    case 31:
      requireOK(nums(j)&&extent(k)&&k.every(nums),"Supply root answers and 1–64 nonempty prongs.");
      return j.some(a=>k.every(r=>r.some(b=>a!==b)));
    case 32:{
      requireOK(isList(j)&&j.length===3&&nat(k),"Expected two messages, a probe and a natural budget.");
      const [x,y,p]=j;
      requireOK(nums(x)&&nums(y)&&x.length===y.length,"Expected aligned nonempty vectors up to 64.");
      if(p==="total") return JSON.stringify(horizon(x,k))===JSON.stringify(horizon(y,k));
      requireOK(nat(p)&&p<x.length,"Selective probe index is out of range.");
      return x[p]===y[p];
    }
    case 33:{
      requireOK(pair(k)&&nums(k[0])&&nat(k[1]),"Supply [child costs, budget] with natural values.");
      const [cost,b]=k;
      requireOK(extent(j)&&j.every(nums)&&j.every(r=>r.every(i=>i<cost.length))&&new Set(j.flat()).size===cost.length,
        "A covering edge must reach every child and each parent needs 1–64 valid sources.");
      const result=j.map(row=>Math.min(...row.map(i=>cost[i])));
      requireOK(Math.min(...result)===Math.min(...cost),"Minimum was lost.");
      return horizon(result,b);
    }
    case 34:
      requireOK(nums(j)&&nums(k)&&nat(l)&&j.every(i=>i<k.length),"Use valid aperture indices and a natural origin.");
      return [l,j.slice(),j.map(i=>k[i])];
    case 35:{
      requireOK(pair(j)&&j.every(mask)&&mask(k)&&j.every(m=>m.length===k.length),
        "Expected 1–64 aligned domain, test and proposal bits.");
      return k.every((bit,i)=>bit===(j[0][i]&&!j[1][i]));
    }
    case 36: return shadow(j,k);
    case 37: return shadow(j,shadow(k,l));
    case 38:{
      requireOK(extent(j)&&extent(k)&&j.every(r=>isList(r)&&r.length===k.length),
        "Expected matching matrix and vector, dimensions 1–64.");
      const v=k.map(fraction);
      return j.map(row=>{
        let n=0n,d=1n;
        for(let i=0;i<row.length;i++){
          const [a,b]=fraction(row[i]),[c,e]=v[i];
          [n,d]=simplify(n*b*e+a*c*d,d*b*e);
        }
        return [safe(n),safe(d)];
      });
    }
    case 39:{
      requireOK(mask(j)&&nums(k)&&nums(l)&&j.length===k.length&&j.length===l.length,
        "Expected 1–64 aligned history rows.");
      const groups=new Map();
      j.forEach((keep,i)=>{
        if(!keep) return;
        if(!groups.has(k[i])) groups.set(k[i],new Set());
        groups.get(k[i]).add(l[i]);
      });
      return Array.from(groups.keys()).sort((a,b)=>a-b).map(x=>Array.from(groups.get(x)));
    }
    case 40:{
      requireOK(isList(j)&&j.length<=64&&j.every(r=>nums(r)&&unique(r)),
        "At most 64 fibres, each with 1–64 distinct targets.");
      const largest=Math.max(0,...j.map(row=>row.length));
      let bits=0;
      while(2**bits<largest) bits++;
      return bits;
    }
    default: throw new Error("Unrecognised glyph.");
  }
}

function plans(id,args) {
 const guard=(b,m='Check the argument types and number of inputs.')=>{if(!b)throw Error(m)};
 const arr=Array.isArray, nat=n=>Number.isSafeInteger(n)&&n>=0, rows=x=>arr(x)&&x.every(r=>arr(r)&&r.every(nat)), bool=x=>arr(x)&&x.every(y=>typeof y==='boolean'), distinct=x=>new Set(x).size===x.length;
 const normal=x=>arr(x)?x.map(normal):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,normal(x[k])])):x;
 const eq=(a,b)=>JSON.stringify(normal(a))===JSON.stringify(normal(b));
 const idx=n=>Array.from({length:n},(_,i)=>i), asc=(x,y)=>x-y;
 const dim=a=>a.length>0&&a.length<=64;
 const admitted=s=>idx(s.length).filter(i=>s[i]);
 const window=(s,x)=>{guard(bool(s)&&dim(s)&&arr(x)&&x.length===s.length&&x.every(nat),'Need 1–64 aligned histories');let m=new Map();for(let i of admitted(s)){if(!m.has(x[i]))m.set(x[i],[]);m.get(x[i]).push(i)}return [...m.values()]};
 const menus=m=>rows(m)&&m.every(r=>r.every(i=>i<8));
 const domain=v=>v.fibres.flat().sort(asc);
 const valid=v=>v&&rows(v.fibres)&&menus(v.menus)&&v.menus.length<=8&&v.fibres.length>0&&v.fibres.every(f=>f.length)&&distinct(domain(v))&&domain(v).every(i=>i<v.menus.length);
 const align=(a,b)=>a.menus.length===b.menus.length&&eq(domain(a),domain(b));
 function reduce(es){let map=new Map;for(let e of es){let k=e[0].join(',');if(!map.has(k))map.set(k,e)}return [...map.values()]}
 function lift(v){return v.fibres.reduce((es,f)=>reduce(es.flatMap(([s,[w]])=>idx(8).map(a=>[[...s,...f.filter(i=>v.menus[i].includes(a))].sort(asc),[[...w,a]]]))),[[[],[[]]]])}
 function build(views,pruned){
  guard(arr(views)&&views.length&&views.length<=10&&views.every(v=>valid(v)&&align(v,views[0])),'Use aligned nonempty views with disjoint fibres on 1–8 histories.');
  let entries=views.map(lift).reduce((l,r)=>reduce(l.flatMap(([a,w])=>r.map(([b,z])=>[a.filter(i=>b.includes(i)),w.concat(z)]))));
  if(pruned)entries=entries.filter(([s])=>s.length&&!entries.some(([t])=>t.length>s.length&&s.every(i=>t.includes(i))));
  return {entries,pruned,views}
 }
 function validate(b){
  guard(b&&typeof b.pruned==='boolean'&&eq(b,build(b.views,b.pruned)),'Plan witnesses must match the supplied views.')
 }
 function price(f,opts){
  let memo=new Map();
  function needed(g){if(!g.length)return 0;let k=g.join(',');if(memo.has(k))return memo.get(k);
   let best=Infinity;for(let s of opts)if(s.includes(g[0])){best=Math.min(best,1+needed(g.filter(i=>!s.includes(i))));if(best===1)break}
   memo.set(k,best);return best}
  return needed(f)
 }
 guard(arr(args)&&args.length===[2,2,3,2,2,1,2][id-41]);
 let [a,b,c]=args;
 switch(id){
  case 41:return window(a,b);
  case 42:guard(bool(a)&&bool(b)&&dim(a)&&a.length===b.length,'Need 1–64 aligned Boolean pairs');return a.map((v,i)=>!(v&&b[i]));
  case 43:{let w=window(a,b),opts;
   if(arr(c)){guard(menus(c)&&c.length===a.length,'Use one menu of labels 0–7 per history');opts=idx(8).map(v=>idx(c.length).filter(i=>c[i].includes(v)))}
   else{validate(c);guard(eq(domain(c.views[0]),admitted(a))&&a.length===c.views[0].menus.length,'Different history domains');opts=c.entries.map(e=>e[0])}
   let n=Math.max(1,...w.map(f=>price(f,opts)));return isFinite(n)?Math.ceil(Math.log2(n)):null}
  case 44:return build([{fibres:a,menus:b}],false);
  case 45:validate(a);validate(b);return build(a.views.concat(b.views),a.pruned||b.pruned);
  case 46:validate(a);return build(a.views,true);
  case 47:{
   const validTrace=t=>t&&typeof t.unit==='string'&&t.unit.trim()&&[...t.unit].length<=80&&arr(t.rows)&&t.rows.length>0&&t.rows.length<=4096&&t.rows.every(p=>arr(p)&&p.length===2&&typeof p[0]==='string'&&p[0].trim()&&nat(p[1]))&&distinct(t.rows.map(p=>p[0]));
   guard(validTrace(a)&&validTrace(b)&&a.unit===b.unit&&eq(a.rows.map(p=>p[0]),b.rows.map(p=>p[0])),'Require 1–4096 distinct aligned IDs and matching units');
   const sum=t=>t.rows.reduce((a,x)=>a+BigInt(x[1]),0n);
   let r=sum(a)-sum(b);if(r<=0n)return 0;guard(r<=BigInt(Number.MAX_SAFE_INTEGER),'Use Lean for large integers.');return Number(r)}
 }
}
function evaluate(id,args){
 if(!Number.isInteger(id)||id<1||id>47||!Array.isArray(args))throw Error('Select an operation and supply a list of arguments.');
 return (id<=16?early:id<=28?middle:id<=40?late:plans)(id,args);
}

const LOTS_CATALOG=[{"id":1,"name":"MARK","signature":"map → observation","does":"Reads a supplied column without changing its order or values.","case":{"args":[[1,0,1]],"out":[1,0,1]},"refusal":{"args":[[]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOSAyMCBMMjggOSBMNDcgMjAgTDQ3IDM5IEwzMiA0OCIvPgo8cGF0aCBkPSJNMTkgMzcgTDMyIDI5IEwzMiAxNSIvPgo8Y2lyY2xlIGN4PSIxOSIgY3k9IjM3IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8L2c+PC9zdmc+Cgo="},{"id":2,"name":"REST","signature":"Unit → observation","does":"Gives every history the same reading.","case":{"args":[3],"out":[0,0,0]},"refusal":{"args":[0],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOSAyMCBMMjggOSBMNDcgMjAiLz4KPHBhdGggZD0iTTQ3IDM4IEwyOCA0OSBMOSAzOCIvPgo8cGF0aCBkPSJNMjAgMjkgTDM2IDI5Ii8+CjwvZz48L3N2Zz4KCg=="},{"id":3,"name":"CROSS","signature":"observation × observation → observation","does":"Pairs the two readings of each history. Both input columns can be recovered.","case":{"args":[[0,1],[2,3]],"out":[[0,2],[1,3]]},"refusal":{"args":[[1],[2,3]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOSAxNCBMMjggMjYgTDQ3IDE0Ii8+CjxwYXRoIGQ9Ik05IDQ0IEwyOCAzMiBMNDcgNDQiLz4KPHBhdGggZD0iTTI4IDI2IEwyOCAzMiBMMzcgMjkiLz4KPGNpcmNsZSBjeD0iOSIgY3k9IjE0IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8Y2lyY2xlIGN4PSI0NyIgY3k9IjQ0IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8L2c+PC9zdmc+Cgo="},{"id":4,"name":"RECODE","signature":"observation × map → observation","does":"Looks up each reading in a supplied table.","case":{"args":[[0,2,1],[7,2,8]],"out":[7,8,2]},"refusal":{"args":[[2],[0,1]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOSA0MCBMOSAxOSBMMjggOCBMNDcgMTkiLz4KPHBhdGggZD0iTTI4IDggTDI4IDMwIEw0NyA0MSIvPgo8cGF0aCBkPSJNMzYgNDcgTDQ3IDQxIEw0NyAyOSIvPgo8L2c+PC9zdmc+Cgo="},{"id":5,"name":"SKIN","signature":"predicate → skin","does":"Keeps the admission decision for each history.","case":{"args":[[true,true]],"out":[true,true]},"refusal":{"args":[[1,0]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNMTQgMTMgTDI4IDUgTDQyIDEzIEw0MiA0NSBMMjggNTMgTDE0IDQ1Ii8+CjxwYXRoIGQ9Ik03IDIzIEwxNCAxOSIvPgo8cGF0aCBkPSJNNyAzOSBMMTQgMzUiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSIyOSIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":6,"name":"BLOCK","signature":"skin × observation × task → judgement","does":"Finds whether any set of admitted histories sharing a reading has no common valid answer.","case":{"args":[[true,true],[0,0],[[0],[1]]],"out":true},"refusal":{"args":[[true,false],[0],[[0],[1]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xNyAyNCBMMjggMzAgTDM5IDI0Ii8+CjxwYXRoIGQ9Ik0yOCAzMCBMMjggNDIiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSIzMCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":7,"name":"SURVIVE","signature":"transition × predicate → judgement","does":"Checks whether every witness remains present and they still share one reading.","case":{"args":[[[0,0],[true,true],[1,1],[[0],[1]]],[true,true]],"out":true},"refusal":{"args":[[[0,0],[true,true],[0,1],[[0],[0]]],[true,true]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xOSAxNyBMMTkgMzkgTDM2IDM5IEwzNiAxNyIvPgo8Y2lyY2xlIGN4PSIyOCIgY3k9IjI4IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8L2c+PC9zdmc+Cgo="},{"id":8,"name":"SEPARATE","signature":"transition × predicate → judgement","does":"Checks whether every witness remains present but their readings now split.","case":{"args":[[[0,0],[true,true],[0,1],[[0],[1]]],[true,true]],"out":true},"refusal":{"args":[[[0,0],[true,true],[0,1],[[0],[0]]],[true,true]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjQgOSBMMjQgNDQgTDggMzUiLz4KPHBhdGggZD0iTTQ4IDE4IEwzMiA5IEwzMiA0NCBMNDggMzUiLz4KPHBhdGggZD0iTTI0IDQ0IEwxOCA0OSIvPgo8cGF0aCBkPSJNMzIgNDQgTDM4IDQ5Ii8+CjxjaXJjbGUgY3g9IjE0IiBjeT0iMjYiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjQyIiBjeT0iMjYiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":9,"name":"EXPEL","signature":"transition × predicate → judgement","does":"Detects the loss of at least one selected witness.","case":{"args":[[[0,0],[true,false],[0,1],[[0],[1]]],[true,true]],"out":true},"refusal":{"args":[[[0,0],[true,true],[0,1],[[0],[0]]],[true,true]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDcgMTggTDQ3IDM3Ii8+CjxwYXRoIGQ9Ik04IDE4IEw4IDQwIEwyOCA1MSBMMzkgNDUiLz4KPHBhdGggZD0iTTI4IDI5IEw1MCA0OSBMNTQgNDMiLz4KPHBhdGggZD0iTTUwIDQ5IEw0MSA1MCIvPgo8Y2lyY2xlIGN4PSIyOCIgY3k9IjI5IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8L2c+PC9zdmc+Cgo="},{"id":10,"name":"DEBT","signature":"skin × observation × exactTarget → judgement","does":"Detects an identical reading hiding different exact targets among the admitted histories.","case":{"args":[[true,true],[0,0],[3,5]],"out":true},"refusal":{"args":[[true,true],[0,0],[3]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTgiLz4KPHBhdGggZD0iTTggNDAgTDI4IDUxIEw0OCA0MCIvPgo8cGF0aCBkPSJNMTcgMjIgTDM5IDIyIi8+CjxwYXRoIGQ9Ik0xNyAzNiBMMjggMzAgTDM5IDM2Ii8+CjxjaXJjbGUgY3g9IjE3IiBjeT0iMjIiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjM5IiBjeT0iMzYiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":11,"name":"SHADE","signature":"relation → relRead","does":"Retains every possible reading for each history without forcing a single choice.","case":{"args":[[[0,1],[1,2],[0,2]]],"out":[[0,1],[1,2],[0,2]]},"refusal":{"args":[[0,1]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOSAyMCBMMjggOSBMNDcgMjAgTDQ3IDM5IEwzMiA0OCIvPgo8cGF0aCBkPSJNMTkgMzcgTDMyIDI5IEwzMiAxNSIvPgo8cGF0aCBkPSJNMzIgMjkgTDQ0IDI0Ii8+CjxwYXRoIGQ9Ik0zMiAyOSBMNDIgMzYiLz4KPGNpcmNsZSBjeD0iMTkiIGN5PSIzNyIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPGNpcmNsZSBjeD0iNDQiIGN5PSIyNCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPGNpcmNsZSBjeD0iNDIiIGN5PSIzNiIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":12,"name":"WEAVE","signature":"family → judgement","does":"Finds a family in which every pair shares a reading but the whole family shares none.","case":{"args":[[[0,1],[1,2],[0,2]]],"out":true},"refusal":{"args":[[]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xNyAyMiBMMzkgMjIgTDI4IDQwIFoiLz4KPHBhdGggZD0iTTI4IDIyIEwyOCAzMCIvPgo8Y2lyY2xlIGN4PSIxNyIgY3k9IjIyIiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8Y2lyY2xlIGN4PSIzOSIgY3k9IjIyIiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8Y2lyY2xlIGN4PSIyOCIgY3k9IjQwIiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8L2c+PC9zdmc+Cgo="},{"id":13,"name":"DROP","signature":"translation → judgement","does":"Tests whether at least one history has no target image.","case":{"args":[[[[0],[0]],[[],[1]]]],"out":true},"refusal":{"args":[[[[0],[1]],[[0]]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTgiLz4KPHBhdGggZD0iTTggMTggTDggNDAgTDI4IDUxIEw0OCA0MCIvPgo8cGF0aCBkPSJNNDggMTggTDQ4IDMwIi8+CjxwYXRoIGQ9Ik0yOCAyOSBMMjggNTgiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSIyOSIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":14,"name":"SUBSIDY","signature":"translation → judgement","does":"Detects a retained pair whose readings could coincide before translation and cannot coincide afterwards.","case":{"args":[[[[0],[0]],[[0],[1]]]],"out":true},"refusal":{"args":[[[[0],[1]],[]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0yOCA3IEwyOCA1MSIvPgo8cGF0aCBkPSJNMTQgMzAgTDIyIDMwIi8+CjxwYXRoIGQ9Ik0zNCAzMCBMNDIgMzAiLz4KPGNpcmNsZSBjeD0iMTgiIGN5PSIzMCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPGNpcmNsZSBjeD0iMzgiIGN5PSIzMCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":15,"name":"COVER","signature":"relRead × menu → judgement","does":"Checks that for every possible reading, its proposed menu hits the acceptable answers of every history that can emit it.","case":{"args":[[[0],[0]],[2,[[0],[1]],[[0,1]]]],"out":true},"refusal":{"args":[[[0],[0]],[1,[[0],[1]],[[0,1]]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik04IDI5IEw0OCAyOSIvPgo8cGF0aCBkPSJNMTggMTMgTDE4IDQ2Ii8+CjxwYXRoIGQ9Ik0zOCAxMyBMMzggNDYiLz4KPGNpcmNsZSBjeD0iMTMiIGN5PSIyNCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSIzNSIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPGNpcmNsZSBjeD0iNDMiIGN5PSIyNCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":16,"name":"BRAID","signature":"relation → relRead","does":"Preserves joint pairs rather than rebuilding them from separate sets of readings.","case":{"args":[[[[0,0],[1,1]]]],"out":[[[0,0],[1,1]]]},"refusal":{"args":[[[0,1]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPjxwYXRoIGQ9Ik04IDE4IEwyOCA3IEw0OCAxOCBMNDggNDAgTDI4IDUxIEw4IDQwIFoiLz48cGF0aCBkPSJNMTYgMTcgTDE2IDM2IEwyOCA0MyBMNDAgMzYgTDQwIDE3Ii8+PHBhdGggZD0iTTE2IDIwIEw0MCAzMyBNMTYgMzMgTDQwIDIwIi8+PGNpcmNsZSBjeD0iMjgiIGN5PSIyNi41IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPjwvZz48L3N2Zz4K"},{"id":17,"name":"TRIAD","signature":"family → judgement","does":"Checks that the full binary reading distinguishes two labels while deleting any one coordinate leaves every reading possible for either label.","case":{"args":[[[[0,0,0],[0,1,1],[1,0,1],[1,1,0]],[[1,0,0],[1,1,1],[0,0,1],[0,1,0]]]],"out":true},"refusal":{"args":[[[[0,0,0],[0,1,1],[1,0,1],[1,1,0]],[[1]]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0yOCAxNiBMMTcgMzggTDM5IDM4IFoiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSIyOSIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":18,"name":"HOLLOW","signature":"family → judgement","does":"Tests whether all local tables agree on shared coordinates while no complete assignment satisfies them all.","case":{"args":[[[[0,1,2],[1,0,2]],[[2,0,1],[2,1,0]],[[0,2,1],[1,2,0]]]],"out":true},"refusal":{"args":[[[[0,1,2],[1,0,2]],[[2,2,2]]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0yOCAxNiBMMTcgMzgiLz4KPHBhdGggZD0iTTE3IDM4IEwzOSAzOCIvPgo8cGF0aCBkPSJNMzkgMzggTDMwIDIwIi8+CjxjaXJjbGUgY3g9IjI4IiBjeT0iMTYiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjE3IiBjeT0iMzgiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjM5IiBjeT0iMzgiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":19,"name":"ORDER","signature":"instrument × instrument → instrument","does":"Runs the second instrument on the state left by the first and concatenates their readings.","case":{"args":[[[[0],1],[[1],0]],[[[2],0],[[3],1]]],"out":[[[0,3],1],[[1,2],0]]},"refusal":{"args":[[[[0],1],[[1],0]],[[[0],8]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xNSAyNCBMMjcgMjQgTDI3IDM0Ii8+CjxwYXRoIGQ9Ik0yOSAyNCBMNDEgMzQiLz4KPGNpcmNsZSBjeD0iMTUiIGN5PSIyNCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPGNpcmNsZSBjeD0iNDEiIGN5PSIzNCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":20,"name":"SCAR","signature":"costFamily × costFamily → cost","does":"Measures the extra cost of using one answer across two collections of tasks, after summing the costs in each collection.","case":{"args":[[[0,1],[0,2]],[[4,0]]],"out":3},"refusal":{"args":[[[0,2]],[[1]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0yOCA3IEwyOCA1MSIvPgo8cGF0aCBkPSJNMjIgMjIgTDM0IDI4IEwyMiAzNCBMMzQgNDAiLz4KPC9nPjwvc3ZnPgoK"},{"id":21,"name":"SEAM","signature":"costFamily × costFamily → cost","does":"Measures the extra cost when two price lists must use the same answer. Zero means the two minima can be attained together.","case":{"args":[[0,3,1],[2,0,4]],"out":2},"refusal":{"args":[[],[]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xNSAxOSBMMjMgMjkgTDE1IDM5Ii8+CjxwYXRoIGQ9Ik00MSAxOSBMMzMgMjkgTDQxIDM5Ii8+CjxwYXRoIGQ9Ik0yOCAxOSBMMjggMjUgTDI1IDI5IEwzMSAzMyBMMjggMzkiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSI0MyIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":22,"name":"TILT","signature":"instrument × vector → receipt","does":"Projects a vector first onto one line and then another, returning the exact result and its squared length.","case":{"args":[[[1,0],[3,4]],[1,0]],"out":{"vector":[9,12],"divisor":25,"weight":[225,625]}},"refusal":{"args":[[[0,0],[3,4]],[1,0]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xNCAzNiBMMzkgMzYgTDM1IDMyIi8+CjxwYXRoIGQ9Ik0xNiAzOSBMMzYgMTYgTDM2IDIzIi8+CjxwYXRoIGQ9Ik0yMSAzNiBMMjggMjYiLz4KPGNpcmNsZSBjeD0iMTYiIGN5PSIzNiIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPGNpcmNsZSBjeD0iMzYiIGN5PSIxNiIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":23,"name":"GAP","signature":"edge × costFamily × costFamily → cost","does":"Finds how much compatible answers cost above the sum of the two separate minima.","case":{"args":[[[0,0],[1,1]],[0,3],[2,0]],"out":2},"refusal":{"args":[[],[1],[2]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xNiAyMCBMMTYgMzgiLz4KPHBhdGggZD0iTTQwIDIwIEw0MCAzOCIvPgo8cGF0aCBkPSJNMTkgMjkgTDM3IDI5Ii8+CjxwYXRoIGQ9Ik0xOSAyOSBMMjMgMjYiLz4KPHBhdGggZD0iTTM3IDI5IEwzMyAzMiIvPgo8Y2lyY2xlIGN4PSIxNiIgY3k9IjIwIiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8Y2lyY2xlIGN4PSI0MCIgY3k9IjM4IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8L2c+PC9zdmc+Cgo="},{"id":24,"name":"CROWN","signature":"family → judgement","does":"Checks whether removing any single menu restores a common free answer that the full family lacks.","case":{"args":[[[0,1],[1,2],[0,2]]],"out":true},"refusal":{"args":[[[0]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xNCAzOCBMMjAgMjIgTDI4IDMyIEwzNiAyMiBMNDIgMzgiLz4KPHBhdGggZD0iTTE0IDM4IEw0MiAzOCIvPgo8Y2lyY2xlIGN4PSIyMCIgY3k9IjIyIiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8Y2lyY2xlIGN4PSIyOCIgY3k9IjMyIiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8Y2lyY2xlIGN4PSIzNiIgY3k9IjIyIiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8L2c+PC9zdmc+Cgo="},{"id":25,"name":"LATCH","signature":"context × relRead × task → judgement","does":"Searches for a single compatible answer per reading that satisfies every supplied history.","case":{"args":[[[[0,1],[0,1]],[]],[[0],[1]],[[0],[1]]],"out":true},"refusal":{"args":[[[[0]],[]],[[1]],[[0]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xOCAzNiBMMjggMTggTDM4IDM2Ii8+CjxwYXRoIGQ9Ik0zOCAzNiBMMzAgMzYiLz4KPHBhdGggZD0iTTI2IDM2IEwxOCAzNiIvPgo8cGF0aCBkPSJNMjggMzggTDI4IDQ0Ii8+CjxjaXJjbGUgY3g9IjE4IiBjeT0iMzYiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjI4IiBjeT0iMTgiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjM4IiBjeT0iMzYiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":26,"name":"TALLY","signature":"instrument × vector → receipt","does":"Computes all four squared branch weights of two consecutive complete line projections. Their sum recovers the input squared length.","case":{"args":[[[1,0],[3,4]],[1,0]],"out":{"weights":[225,400,0,0],"divisor":625}},"refusal":{"args":[[[0,0],[1,0]],[1,0]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xNSA0MCBMMTUgMzAiLz4KPHBhdGggZD0iTTIzIDQwIEwyMyAyMiIvPgo8cGF0aCBkPSJNMzEgNDAgTDMxIDE4Ii8+CjxwYXRoIGQ9Ik0zOSA0MCBMMzkgMzAiLz4KPHBhdGggZD0iTTEyIDQwIEw0NCA0MCIvPgo8L2c+PC9zdmc+Cgo="},{"id":27,"name":"SUTURE","signature":"tree → boundary","does":"Reports exactly which root answers can extend through the entire tree while respecting all forbidden pairs.","case":{"args":[[[[0,1],[0],[1]],[[0,1],[[0,1,1,0]]]]],"out":[0]},"refusal":{"args":[[[[0,1],[0]],[[1],[]]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0yOCAxNCBMMjggMjcgTDE3IDM5Ii8+CjxwYXRoIGQ9Ik0yOCAyNyBMMzkgMzkiLz4KPHBhdGggZD0iTTIzIDMxIEwzMyAzMSIvPgo8cGF0aCBkPSJNMjUgMzUgTDMxIDM1Ii8+CjxjaXJjbGUgY3g9IjI4IiBjeT0iMTQiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjE3IiBjeT0iMzkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjM5IiBjeT0iMzkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":28,"name":"FOLD","signature":"costFamily × menu → cost","does":"Finds the least total cost when each task may choose from the same bounded menu of answers.","case":{"args":[[[0,2],[3,0]],1],"out":2},"refusal":{"args":[[[0,2],[3,0]],0],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xNSAyMCBMMjggMjYgTDQxIDIwIi8+CjxwYXRoIGQ9Ik0xNSAyOSBMMjggMzUgTDQxIDI5Ii8+CjxwYXRoIGQ9Ik0xNSAzOCBMMjggNDQgTDQxIDM4Ii8+CjxwYXRoIGQ9Ik0yOCAyNiBMMjggNDQiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSIyNiIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSIzNSIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSI0NCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":29,"name":"PORT","signature":"boundary × mode → boundary","does":"Keeps, duplicates, identifies or discards port readings for each history.","case":{"args":[[[[0],[1]],[]],"dup-shared"],"out":[[[0,0],[1,1]],[]]},"refusal":{"args":[[[[0],[1]],[]],"ident"],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0yOCAxNCBMMjggMjgiLz4KPHBhdGggZD0iTTI4IDI4IEwxOCA0MCIvPgo8cGF0aCBkPSJNMjggMjggTDM4IDQwIi8+CjxwYXRoIGQ9Ik0xNSA0NCBMMjEgNDQiLz4KPGNpcmNsZSBjeD0iMjgiIGN5PSIyOCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":30,"name":"HORIZON","signature":"costFamily × budget → receipt","does":"Retains the minimum and costs strictly below the minimum plus the budget.","case":{"args":[[2,3,5],3],"out":[2,[2,3,null]]},"refusal":{"args":[[],1],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xMiAzNCBMNDQgMzQiLz4KPHBhdGggZD0iTTE2IDQwIEwxNiAyOCIvPgo8cGF0aCBkPSJNMjQgNDAgTDI0IDIyIi8+CjxwYXRoIGQ9Ik0zMiA0MCBMMzIgMTgiLz4KPHBhdGggZD0iTTQwIDQwIEw0MCAyNiIvPgo8Y2lyY2xlIGN4PSIzMiIgY3k9IjE4IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8L2c+PC9zdmc+Cgo="},{"id":31,"name":"FORK","signature":"boundary × probe → judgement","does":"Finds whether one root answer can differ from a choice on each branch.","case":{"args":[[0,1],[[0]]],"out":true},"refusal":{"args":[[0],[]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0yOCA0NCBMMjggMjgiLz4KPHBhdGggZD0iTTI4IDI4IEwxNiAxNiIvPgo8cGF0aCBkPSJNMjggMjggTDQwIDE2Ii8+CjxjaXJjbGUgY3g9IjI4IiBjeT0iNDQiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjE2IiBjeT0iMTYiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjQwIiBjeT0iMTYiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":32,"name":"THRESHOLD","signature":"context × budget → judgement","does":"Compares two cost messages through a bounded horizon or at a selected index.","case":{"args":[[[0,3],[0,4],"total"],3],"out":true},"refusal":{"args":[[[1],[2],1],3],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxOCBMMjggNyBMNDggMTggTDQ4IDQwIEwyOCA1MSBMOCA0MCBaIi8+CjxwYXRoIGQ9Ik0xMCAyOSBIMjMiLz4KPHBhdGggZD0iTTMzIDI5IEg0NiIvPgo8cGF0aCBkPSJNMjggMTQgVjI0Ii8+CjxwYXRoIGQ9Ik0yOCAzNCBWNDQiLz4KPHBhdGggZD0iTTE4IDIwIEwyMyAyNCIvPgo8cGF0aCBkPSJNMzMgMzQgTDM4IDM4Ii8+CjxjaXJjbGUgY3g9IjI4IiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":33,"name":"DOORWAY","signature":"edge × receipt → receipt","does":"Takes the cheapest reachable child at each parent and applies the same horizon to the parent costs.","case":{"args":[[[0,1],[2]],[[4,1,6],3]],"out":[1,[1,null]]},"refusal":{"args":[[[0]],[[0,4],3]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPjxwYXRoIGQ9Ik02IDQ1IEw2IDI2IEExMCAxMCAwIDAgMSAyNiAyNiBMMjYgNDUgWiIvPjxwYXRoIGQ9Ik0zNS41IDE4IFEzMSAyMSAzMSAyNiBMMzEgNDUgTDUxIDQ1IEw1MSAyNiBRNTEgMTkgNDYgMTYiLz48Y2lyY2xlIGN4PSIzOSIgY3k9IjE0LjciIHI9IjEuMjUiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPjxjaXJjbGUgY3g9IjQyLjI1IiBjeT0iMTciIHI9IjEuMjUiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPjwvZz48L3N2Zz4K"},{"id":34,"name":"PERSPECTIVE","signature":"observation × map × origin → perspective","does":"Keeps the encounter and its origin with the readings assigned by an aperture.","case":{"args":[[1,0],[3,4],7],"out":[7,[1,0],[4,3]]},"refusal":{"args":[[2],[0],5],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPjxwYXRoIGQ9Ik0xNCAxOSBMMjggMTAgTDQyIDE5IEw0MiAzNyBMMjggNDYgTDE0IDM3IFoiLz48cGF0aCBkPSJNMTQgMTkgTDI4IDI4IEw0MiAxOSBNMjggMjggTDI4IDQ2Ii8+PHBhdGggZD0iTTkgMjAgTDMgMjQgTDMgMzIgTDkgMzYgTTQ3IDIwIEw1MyAyNCBMNTMgMzIgTDQ3IDM2Ii8+PHBhdGggZD0iTTggMjggTDIxIDI4IE0zNSAyOCBMNDggMjgiLz48Y2lyY2xlIGN4PSIyOCIgY3k9IjI4IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPjwvZz48L3N2Zz4K"},{"id":35,"name":"PORT / REFUSE","signature":"context × predicate → judgement","does":"Checks whether the proposed admission mask selects exactly the rows that the test rejects inside the given domain.","case":{"args":[[[true,true,false],[true,false,false]],[false,true,false]],"out":true},"refusal":{"args":[[[true],[false]],[]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPjxwYXRoIGQ9Ik04IDE4IEwyOCA3IEw0OCAxOCBMNDggNDAgTDI4IDUxIEw4IDQwIFoiLz48cGF0aCBkPSJNMjggMTMgTDI4IDI4IEwxNyA0MSBNMjggMjggTDM5IDQxIi8+PHBhdGggZD0iTTIyIDIwIEwzNCAyMCBNMTQgNDQgTDIyIDQ0Ii8+PGNpcmNsZSBjeD0iMjgiIGN5PSIyOCIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz48L2c+PC9zdmc+Cg=="},{"id":36,"name":"PENUMBRA","signature":"context × predicate → predicate","does":"Marks every admitted row sharing an observation with a marked row.","case":{"args":[[[0,1],[2]],[true,false,false]],"out":[true,true,false]},"refusal":{"args":[[[0],[0]],[true]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPjxlbGxpcHNlIGN4PSIzNyIgY3k9IjI5IiByeD0iMTMiIHJ5PSIxOSIgZmlsbD0iI2UwZTBlMCIgc3Ryb2tlPSJub25lIi8+PHBhdGggZD0iTTcgMjkgUTI0IDEgMzkgMTgiLz48cGF0aCBkPSJNNyAyOSBRMjQgNTcgMzkgNDEiLz48cGF0aCBkPSJNNyAyOSBRMjUgMTMgMzkgMjkiLz48Y2lyY2xlIGN4PSI3IiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+PC9nPjwvc3ZnPgo="},{"id":37,"name":"CROSS-SHADOW","signature":"context × context × predicate → predicate","does":"Applies the inner window first and the outer window second.","case":{"args":[[[0,1],[2]],[[0],[1,2]],[true,false,false]],"out":[true,true,false]},"refusal":{"args":[[[0,1],[2]],[[0],[1,2]],[false]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPjxwYXRoIGQ9Ik0xOCAxMiBBMTcgMTcgMCAwIDAgMTggNDYiLz48cGF0aCBkPSJNMzggMTIgQTE3IDE3IDAgMCAxIDM4IDQ2Ii8+PHBhdGggZD0iTTIyIDIwIEwzNCAzNyBNMjkgMzcgTDM0IDM3IEwzNCAzMiIvPjxjaXJjbGUgY3g9IjI4IiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+PC9nPjwvc3ZnPgo="},{"id":38,"name":"ACT","signature":"instrument × vector → vector","does":"Multiplies a rational matrix by a vector exactly and returns reduced fractions.","case":{"args":[[[1,2],[0,-1]],[3,4]],"out":[[11,1],[-4,1]]},"refusal":{"args":[[[1]],[[1,0]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNMTcgMTMgTDIxIDEzIEwyMSA0NSBMMTcgNDUiLz4KPHBhdGggZD0iTTE3IDI5IEw0MyAyOSIvPgo8cGF0aCBkPSJNMzYgMjIgTDQzIDI5IEwzNiAzNiIvPgo8cGF0aCBkPSJNNTEgMTMgTDUxIDQ1Ii8+CjxjaXJjbGUgY3g9IjE3IiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjUxIiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":39,"name":"GATHER","signature":"skin × observation × exactTarget → family","does":"Groups admitted rows by observation and retains distinct targets in each group.","case":{"args":[[true,true,true,true,false],[2,0,2,2,0],[8,6,8,7,4]],"out":[[6],[8,7]]},"refusal":{"args":[[true],[0],[]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNMTcgOSBMMzMgMjMgTDQzIDIzIi8+CjxwYXRoIGQ9Ik0xNyAyOSBMMzMgMjkgTDQzIDI5Ii8+CjxwYXRoIGQ9Ik0xNyA0OSBMMzMgMzUgTDQzIDM1Ii8+CjxwYXRoIGQ9Ik00MyAxOSBMNDYgMTkgTDQ2IDM5IEw0MyAzOSIvPgo8Y2lyY2xlIGN4PSIxNyIgY3k9IjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjE3IiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjE3IiBjeT0iNDkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":40,"name":"CAPACITY","signature":"family → cost","does":"Computes the least fixed bit count that distinguishes all targets when the observation is known.","case":{"args":[[[1],[2,3,4]]],"out":2},"refusal":{"args":[[[0,0]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOSAxMCBMMzMgMTAgTDMzIDQ4IEw5IDQ4Ii8+CjxwYXRoIGQ9Ik05IDIwIEwzMyAyMCIvPgo8cGF0aCBkPSJNOSAyOSBMMzMgMjkiLz4KPHBhdGggZD0iTTkgMzggTDMzIDM4Ii8+CjxwYXRoIGQ9Ik0zMyAyOSBMNTEgMjkgTDUxIDE0Ii8+CjxwYXRoIGQ9Ik00NSAyMCBMNTEgMTQgTDU0IDIwIi8+CjxjaXJjbGUgY3g9IjUxIiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":41,"name":"WINDOW","signature":"skin × observation → context","does":"Groups admitted histories that have the same reading. Each number in a group is a row index.","case":{"args":[[true,true,true,false],[2,0,2,0]],"out":[[0,2],[1]]},"refusal":{"args":[[true],[0,1]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNMTMgMTEgTDQ3IDExIEw0NyA0NyBMMTMgNDcgWiIvPgo8cGF0aCBkPSJNMjQgMTEgTDI0IDIyIE0yNCAzNiBMMjQgNDciLz4KPHBhdGggZD0iTTEzIDI5IEwyMCAyOSBNMjggMjkgTDQ3IDI5Ii8+CjxjaXJjbGUgY3g9IjI0IiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":42,"name":"NAND","signature":"predicate × predicate → predicate","does":"Returns false exactly where both inputs are true. Applying the same input twice gives its opposite.","case":{"args":[[false,false,true,true],[false,true,false,true]],"out":[true,true,true,false]},"refusal":{"args":[[true,false],[false]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNMTcgMTggTDI0IDE4IEw0MCAyOSBMMjQgNDAgTDE3IDQwIi8+CjxwYXRoIGQ9Ik0yNCAxOCBMMjQgNDAiLz4KPHBhdGggZD0iTTQwIDI5IEw0NSAyOSIvPgo8cGF0aCBkPSJNNTIgMjkgTDU1IDI5Ii8+CjxjaXJjbGUgY3g9IjQ4IiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":43,"name":"CHOICE-COST","signature":"skin × observation × task → cost","does":"Finds the least number of extra bits needed for an acceptable response when the reading is known.","case":{"args":[[true,true,true],[0,0,0],[[0,1],[1,2],[0,2]]],"out":1},"refusal":{"args":[[true],[0],[[9]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNOCAxNCBMMjkgMTQiLz4KPHBhdGggZD0iTTE3IDQyIEwzOCA0MiIvPgo8cGF0aCBkPSJNMjUgMTQgTDI1IDQyIi8+CjxwYXRoIGQ9Ik0yNSAyOSBMNDcgMjkgTDQ3IDkiLz4KPHBhdGggZD0iTTQxIDE1IEw0NyA5IEw1MyAxNSIvPgo8Y2lyY2xlIGN4PSI4IiBjeT0iMTQiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjI1IiBjeT0iMTQiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjI1IiBjeT0iNDIiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjM4IiBjeT0iNDIiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjI1IiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":44,"name":"LIFT","signature":"context × task → task","does":"Builds a decoder for each distinct set of histories that one rule can satisfy. An entry pairs that set with one witness.","case":{"args":[[[0,1]],[[0],[1]]],"out":{"views":[{"fibres":[[0,1]],"menus":[[0],[1]]}],"entries":[[[0],[[0]]],[[1],[[1]]],[[],[[2]]]],"pruned":false}},"refusal":{"args":[[[0],[0]],[[1]]],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNNSAyOCBMMjUgMjggTDI1IDUwIEw1IDUwIFoiLz4KPHBhdGggZD0iTTE1IDI4IEwxNSAzNSBNMTUgNDMgTDE1IDUwIi8+CjxwYXRoIGQ9Ik01IDM5IEwxMSAzOSBNMTkgMzkgTDI1IDM5Ii8+CjxwYXRoIGQ9Ik0yNSAzOSBMMzQgMzkgTDM0IDEzIEw0NCAxMyIvPgo8cGF0aCBkPSJNMzkgOCBMNDQgMTMgTDM5IDE4Ii8+CjxwYXRoIGQ9Ik00NSA1IEw1MSA1IEw1MSAyMSBMNDUgMjEiLz4KPGNpcmNsZSBjeD0iMTUiIGN5PSIzOSIgcj0iMi42IiBmaWxsPSIjMTcxNzE3IiBzdHJva2U9Im5vbmUiLz4KPC9nPjwvc3ZnPgoK"},{"id":45,"name":"PLAN","signature":"task × task → task","does":"Combines alternative views. A combined decoder serves precisely the histories served by both of its parts.","case":{"args":[{"views":[{"fibres":[[0,1]],"menus":[[0],[1]]}],"entries":[[[0],[[0]]],[[1],[[1]]],[[],[[2]]]],"pruned":false},{"views":[{"fibres":[[0],[1]],"menus":[[0],[1]]}],"entries":[[[0],[[0,0]]],[[0,1],[[0,1]]],[[],[[1,0]]],[[1],[[1,1]]]],"pruned":false}],"out":{"views":[{"fibres":[[0,1]],"menus":[[0],[1]]},{"fibres":[[0],[1]],"menus":[[0],[1]]}],"entries":[[[0],[[0],[0,0]]],[[],[[0],[1,0]]],[[1],[[1],[0,1]]]],"pruned":false}},"refusal":{"args":[{"views":[{"fibres":[[0,1]],"menus":[[0],[1]]}],"entries":[[[0],[[0]]],[[1],[[1]]],[[],[[2]]]],"pruned":false},{"views":[{"fibres":[[0],[1]],"menus":[[0],[1]]}],"entries":[],"pruned":false}],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNNiA2IEwyNCA2IEwyNCAyNCBMNiAyNCBaIi8+CjxwYXRoIGQ9Ik02IDE1IEwyNCAxNSIvPgo8cGF0aCBkPSJNNiAzNCBMMjQgMzQgTDI0IDUyIEw2IDUyIFoiLz4KPHBhdGggZD0iTTYgNDMgTDI0IDQzIi8+CjxwYXRoIGQ9Ik0yNCAxNSBMMzIgMTUgTDM5IDI5IEw0OSAyOSIvPgo8cGF0aCBkPSJNMjQgNDMgTDMyIDQzIEwzOSAyOSIvPgo8Y2lyY2xlIGN4PSIxNSIgY3k9IjE1IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8Y2lyY2xlIGN4PSIxNSIgY3k9IjQzIiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8Y2lyY2xlIGN4PSI0OSIgY3k9IjI5IiByPSIyLjYiIGZpbGw9IiMxNzE3MTciIHN0cm9rZT0ibm9uZSIvPgo8L2c+PC9zdmc+Cgo="},{"id":46,"name":"PRUNE","signature":"task → task","does":"Keeps every maximal nonempty set of served histories together with its original witness.","case":{"args":[{"views":[{"fibres":[[0,1]],"menus":[[0],[1]]}],"entries":[[[0],[[0]]],[[1],[[1]]],[[],[[2]]]],"pruned":false}],"out":{"views":[{"fibres":[[0,1]],"menus":[[0],[1]]}],"entries":[[[0],[[0]]],[[1],[[1]]]],"pruned":true}},"refusal":{"args":[{"views":[{"fibres":[[0],[1]],"menus":[[0],[1]]}],"entries":[],"pruned":false}],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNNiAyOSBMMTggMjkgTDI5IDEzIEw0OCAxMyIvPgo8cGF0aCBkPSJNMTggMjkgTDI5IDQ1IEw0OCA0NSIvPgo8cGF0aCBkPSJNMTggMjkgTDMyIDI5Ii8+CjxwYXRoIGQ9Ik0zOSAyMyBMMzQgMzUiLz4KPHBhdGggZD0iTTQ4IDcgTDUzIDcgTDUzIDUxIEw0OCA1MSIvPgo8Y2lyY2xlIGN4PSI2IiBjeT0iMjkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjQ4IiBjeT0iMTMiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjQ4IiBjeT0iNDUiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="},{"id":47,"name":"REGRET","signature":"costFamily × costFamily → cost","does":"Measures how much extra cost the candidate incurred overall, with zero as the lower bound.","case":{"args":[{"unit":"steps","rows":[["first",6],["second",2]]},{"unit":"steps","rows":[["first",2],["second",3]]}],"out":3},"refusal":{"args":[{"unit":"steps","rows":[["first",1],["second",2]]},{"unit":"hours","rows":[["first",2],["second",2]]}],"error":true},"icon":"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0nMS4wJyBlbmNvZGluZz0nVVRGLTgnPz4KPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1NiIgaGVpZ2h0PSI1OCIgdmlld0JveD0iMCAwIDU2IDU4IiBvdmVyZmxvdz0idmlzaWJsZSIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgbWVldCI+PGcgc3Ryb2tlPSIjMTcxNzE3IiBzdHJva2Utd2lkdGg9IjIuNSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGZpbGw9Im5vbmUiPgo8cGF0aCBkPSJNNyAxMiBMNyA0NCIvPgo8cGF0aCBkPSJNNyAxNyBMNDkgMTciLz4KPHBhdGggZD0iTTcgMzkgTDI5IDM5Ii8+CjxwYXRoIGQ9Ik0yOSAyOCBMNDkgMjgiLz4KPHBhdGggZD0iTTI5IDI0IEwyOSAzMiIvPgo8cGF0aCBkPSJNNDkgMjQgTDQ5IDMyIi8+CjxjaXJjbGUgY3g9IjQ5IiBjeT0iMTciIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjxjaXJjbGUgY3g9IjI5IiBjeT0iMzkiIHI9IjIuNiIgZmlsbD0iIzE3MTcxNyIgc3Ryb2tlPSJub25lIi8+CjwvZz48L3N2Zz4KCg=="}];
const LOTS_IDS=Object.fromEntries(LOTS_CATALOG.map(g=>[g.name,g.id]));
function lotsCall(name,...args){return evaluate(LOTS_IDS[name],args)}
function lotsStable(x){return Array.isArray(x)?x.map(lotsStable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,lotsStable(x[k])])):x}
function lotsSelfTest(){const results=LOTS_CATALOG.map(g=>{let good=false,refused=false;try{good=JSON.stringify(lotsStable(evaluate(g.id,g.case.args)))===JSON.stringify(lotsStable(g.case.out))}catch{}try{evaluate(g.id,g.refusal.args)}catch{refused=true}return {name:g.name,good,refused}});return{total:results.length,passed:results.filter(x=>x.good&&x.refused).length,results}}
