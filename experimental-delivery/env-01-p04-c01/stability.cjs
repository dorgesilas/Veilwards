// node stability.cjs <P04 Solo> > stability.json
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:640,height:400}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const doc=fs.readFileSync(process.argv[2]);
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:doc,contentType:'text/html'}):r.abort());
  await page.goto('http://localhost/?envTest=1');
  await page.waitForFunction(()=>window.lab);
  const cdp=await page.context().newCDPSession(page),snapshots=[];
  const report=await page.evaluate(()=>{
   const a=lab.architecture,layouts=Object.keys(a.edits),levels=['low','medium','high'];
   const counts={},edit={},change=[],palettes=['vale','slate','heath'];
   lab.deploy(0,'idle');lab.quality('auto',true);
   const positions=()=>JSON.stringify([...a.plans].map(([i,parts])=>[i,parts.map(p=>[p.id,p.matrix.elements])]));
   const staticState=()=>{
    for(const [id,{mesh,records}] of a.batches){
     if(mesh.count!==records.length||mesh.count>mesh.instanceMatrix.count)throw Error('capacity '+id);
     records.forEach((p,i)=>{
      if(p.slot!==i||p.id!==id||p.matrix.elements.some((x,j)=>Math.abs(x-mesh.instanceMatrix.array[16*i+j])>1e-5))throw Error('slot '+id);
      const s=new lab.THREE.Vector3().setFromMatrixScale(p.matrix);
      if(Math.max(s.x,s.z,s.y)-Math.min(s.x,s.z,s.y)>1e-6)throw Error('stretch');
     });
    }
   };
   for(const layout of layouts){
    counts[layout]={};a.configure({layout});const pose=positions();
    for(const level of levels){
     a.configure({level});lab.render();staticState();
     if(pose!==positions())throw Error('pose');
     const m=a.stats();counts[layout][level]=[m.modules,m.draws,m.triangles,lab.nature.stats().instances];
    }
   }
   const bounds={wall:{length:[1,5],rise:[0,2]},tower:{floors:[0,3]},gate:{wide:[0,1]},home:{bays:[2,4],wide:[0,1]},bridge:{length:[1,5]},ruin:{}};
   let updates=0;
   for(const layout of layouts){
    a.configure({layout});
    for(const [i,site] of a.edits[layout].entries()){
     for(const [key,[lo,hi]] of Object.entries(bounds[site.type])){
      const prev=new Map(a.plans);
      for(let j=0;j<20;j++){
       const t=performance.now();a.change(i,key,j%2?hi:lo);
       (edit[site.type]??=[]).push(performance.now()-t);updates++;
       if([...prev].some(([index,r])=>index!==i&&r!==a.plans.get(index)))throw Error('rebuilt neighbour');
       staticState();
      }
     }
    }
    lab.render();
   }
   for(let i=0;i<150;i++){
    const t=performance.now();a.configure({level:levels[i%3]});change.push(performance.now()-t);
   }
   window.cycle=()=>{
    let edits=0;
    for(const layout of layouts){
     a.configure({layout});
     for(let j=0;j<3;j++){
      a.configure({level:levels[j],palette:palettes[j],cast:!!(j%2)});
      for(const [i,s] of a.edits[layout].entries())for(const [key,pair] of Object.entries(bounds[s.type])){
       a.change(i,key,pair[j%2]);edits++;
      }
      staticState();lab.render();
     }
    }
    a.configure(a.defaults,true);lab.render();
    const gl=lab.renderer.getContext();
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    if(gl.getError())throw Error('WebGL error');
    const {geometryBytes,instancesBytes,modules,draws,triangles}=a.stats();
    return {...lab.renderer.info.memory,programs:lab.renderer.info.programs.length,materials:lab.materials(),geometryBytes,instancesBytes,modules,draws,triangles,edits};
   };
   function summary(list){
    list.sort((a,b)=>a-b);
    return {n:list.length,mean:list.reduce((s,x)=>s+x)/list.length,p95:list[Math.ceil(.95*list.length)-1],max:list.at(-1)};
   }
   return {counts,updates,editMs:Object.fromEntries(Object.entries(edit).map(([k,v])=>[k,summary(v)])),allEditMs:summary(Object.values(edit).flat()),qualityMs:summary(change)};
  });
  for(let i=0;i<4;i++){
   const resources=await page.evaluate(()=>window.cycle());
   await cdp.send('HeapProfiler.collectGarbage');
   const heap=await cdp.send('Runtime.getHeapUsage');
   if(i)assert.deepEqual(resources,snapshots[0].resources);
   snapshots.push({resources,heap});
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({...report,snapshots,errors},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
