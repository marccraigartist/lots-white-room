'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto'),{TextEncoder}=require('util'),c=vm.createContext({console,TextEncoder});
vm.runInContext(['lots47-vm.js','weave.js','treehouse.js','plate.js','glb.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+'\nthis.G=growWeave;this.P=WeavePlate;this.T=Treehouse;this.E=makeWeaveGLB;',c);
const result=[];
for(let i=0;i<5;i++){const seed=crypto.createHash('sha256').update('habitable-treehouse-'+i).digest('hex').slice(0,32),rounds=[36,48,72,100,72][i];let hashes=[];
 for(const langlands of [true,false]){let r=c.G(seed,{rounds,langlands}),v=new c.P({getContext:()=>({})}),p=c.T.plan(r);assert.equal(p.rooms.length,12);assert.equal(new Set(p.rooms.map(e=>e.owner)).size,12);assert.equal(new Set(r.channels.map(x=>x.name)).size,12);
 for(let a of p.rooms){let n=r.rings[a.anchor];assert.equal(n.owner,a.owner);assert(n.born<=r.soloRounds);assert.equal(JSON.stringify(a.output),JSON.stringify(r.history[r.soloRounds-1].batch[a.owner].output));}
 let native=JSON.stringify(v.geometry(r,r.rounds+2).tubes.map(t=>[t.a.world,t.b.world]));v.treehouse=true;
 let initial=c.T.make(v,r,0),middle=c.T.make(v,r,r.soloRounds+5),h=c.T.make(v,r,r.rounds+2);assert.equal(initial.rooms.length,0);assert.equal(h.rooms.length,12);assert.equal(h.links.length,12);assert.equal(h.levels.length,4);assert.equal(h.stairs.length,4);assert.equal(h.routes.length,12);assert.equal(h.rooms.filter(a=>a.use==='suite').length,4);
 for(let j=0;j<4;j++){let s=h.stairs[j],l=p.levels[j];assert.equal(s.from,j-1);assert.equal(s.to,j);assert.equal(s.completion,1);assert.equal(s.points.length,s.steps);assert(s.riser<=.18+1e-10);assert(Math.abs(s.points.at(-1)[1]-l.y)<1e-7);assert.equal(h.routes.filter(a=>a.from==='landing-'+j).length,3);}
 for(let a of [middle,h])for(let f of a.faces)assert(f.p.flat().every(Number.isFinite));
 assert.equal(JSON.stringify(v.geometry(r,r.rounds+2).tubes.map(t=>[t.a.world,t.b.world])),native);
 v.houseLevel=1;v.houseInterior=true;let cut=c.T.make(v,r,r.rounds+2);assert.equal(cut.rooms.length,6);assert.equal(cut.faces.filter(x=>x.level===1&&x.kind==='roof').length,0);assert(cut.faces.some(x=>x.level===1&&x.kind==='partition'));
 v.houseLevel=-1;v.houseInterior=false;v.isolate=2;assert.equal(c.T.make(v,r,r.rounds+2).rooms.length,1);v.isolate=-1;
 if(i===0||i===3){let {buffer,json}=c.E(v,r,r.rounds+2,{layer:'treehouse'}),d=new DataView(buffer);assert.equal(d.getUint32(0,true),0x46546c67);assert.equal(d.getUint32(8,true),buffer.byteLength);assert.equal(json.extras.architecture.rooms.length,12);assert.equal(json.extras.architecture.entryRoutes.length,4);assert.equal(json.extras.architecture.circulation.length,12);let names=json.meshes.map(n=>n.name);for(let k of ['fused trunk','stair tread','landing','furniture','partition','roof','ground'])assert(names.includes('Treehouse — '+k));let bo=20+d.getUint32(12,true);for(let m of json.meshes)for(let prim of m.primitives){let a=json.accessors[prim.attributes.POSITION],idx=json.accessors[prim.indices],bv=json.bufferViews[idx.bufferView];assert(new Uint32Array(buffer,bo+8+bv.byteOffset,idx.count).every(i=>i<a.count));}}
 let hash=crypto.createHash('sha256').update(JSON.stringify(p)).digest('hex');hashes.push(hash);result.push({seed,rounds,langlands,rooms:h.rooms.length,ensuites:4,levels:h.levels.length,stairs:h.stairs.map(s=>s.steps),routes:h.routes.length,grafts:h.links.length,triangles:h.faces.length,planHash:hash});
 }
 assert.notEqual(hashes[0],hashes[1]);
}
let res={status:'passed',runs:result.length,glbChecks:4,scope:'Geometry and room-route graph checks only; no certification or full collision/clearance or engineering analysis.',results:result};fs.writeFileSync(__dirname+'/habitable-audit.json',JSON.stringify(res,null,2)+'\n');console.log(JSON.stringify(res,null,2));
