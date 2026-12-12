const assert=require('node:assert/strict');
require('./browser.cjs')(640,400,async(p,fields)=>{
 const cdp=await p.context().newCDPSession(p);
 const base={},switches=[];
 // Warm each shared geometry once before comparing identical renderer states.
 for(let i=-1;i<5;i++)for(const id of fields){
  const row=await p.evaluate(({id,i})=>{
   lab.deploy(0,'idle');
   const a=lab.architecture,n=lab.nature;
   const t=performance.now();lab.chooseField(id);const cpu=performance.now()-t;
   const gl=lab.renderer.getContext(),pixel=new Uint8Array(4);
   const draw=()=>{lab.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)};
   draw();const elapsed=performance.now()-t;
   if(i<=0||i===4){
    lab.setTreatment('p02');draw();lab.setTreatment('p03');
    for(const level of ['high','low','medium']){
     a.configure({level,cast:level==='high'});n.configure({level});draw();
    }
   }
   if(gl.getError())throw Error('WebGL');
   const {modules,triangles}=a.stats();
   const uploaded=[...a.batches.values()].filter(b=>b.mesh.count).map(b=>b.mesh.name);
   return {id,cycle:i,cpu,elapsed,uploaded,resources:{...lab.renderer.info.memory,programs:lab.renderer.info.programs.length,
    materials:lab.materials(),props:n.stats().instances,modules,triangles,calls:lab.stats.calls,submitted:lab.stats.triangles}};
  },{id,i});
  await cdp.send('HeapProfiler.collectGarbage');row.heap=await cdp.send('Runtime.getHeapUsage');
  console.error(id,i,JSON.stringify(row.resources));switches.push(row);
  if(i===1)base[id]=row.resources;
  if(i>=2&&i<=3)assert.deepEqual(row.resources,base[id]);
 }
 for(const id of fields)assert.deepEqual(switches.find(r=>r.id===id&&r.cycle===4).resources,switches.find(r=>r.id===id&&r.cycle===0).resources);
 const cold=switches.filter(r=>r.cycle===-1);
 const unique=new Set(cold.flatMap(r=>r.uploaded));
 const growth=3*(unique.size-cold[0].uploaded.length);
 assert.equal(switches[3].resources.geometries-cold[0].resources.geometries,growth);
 assert.deepEqual(switches[5].resources,cold[2].resources);
 return {switches,growth};
}).catch(e=>{console.error(e);process.exitCode=1});
