// Usage: node tools/nature_matrix.cjs <Solo URL> <JSONL path> [frames]
const {chromium}=require('playwright'),fs=require('node:fs'),crypto=require('node:crypto');
const [url,path,frames='8']=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:800,height:500},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url+'?envTest=1');await page.waitForFunction(()=>window.lab);
  const header=await page.evaluate(()=>{
   const gl=lab.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const pixel=new Uint8Array(4);
   window.step=()=>{
    lab.tick(1/30);lab.render();
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   };
   return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),agent:navigator.userAgent,build:lab.build,
    dimensions:[gl.drawingBufferWidth,gl.drawingBufferHeight],initMs:lab.nature.initMs,propBytes:lab.nature.stats().geometryBytes};
  });
  fs.writeFileSync(path,JSON.stringify(header)+'\n');
  console.log(header);
  const record=r=>fs.appendFileSync(path,JSON.stringify(r)+'\n');
  const variants=[['none'],['rock'],['tree'],['bush'],['all']];
  const sensitivity=[['all','low'],['all','high'],['all','reference'],['all','medium',50],['all','medium',100,false]];
  for(const [n,mode] of [[0,'idle'],[100,'idle'],[100,'march'],[200,'combat']]){
   let expected=null;
   const scenarios=[...variants,...(n===100?[]:sensitivity)];
   if(n&&mode!=='march')scenarios.reverse();
   for(const [mask,level='medium',density=100,cast=true] of scenarios){
    const row=await page.evaluate(({n,mode,mask,level,density,cast,frames})=>{
     const on=k=>mask==='all'||mask===k;
     lab.deploy(n,mode);
     const env=lab.nature;
     env.configure({...env.defaults,rock:on('rock'),tree:on('tree'),bush:on('bush'),level,density,cast});
     for(let i=0;i<(mode==='combat'?180:24);i++)lab.tick(1/30);
     for(let i=0;i<3;i++)step();
     const totals={},samples=[];
     for(let i=0;i<frames;i++){
      const start=performance.now();step();samples.push(performance.now()-start);
      for(const k of ['calls','triangles','shadow','geo','textures'])totals[k]=(totals[k]||0)+lab.stats[k]/frames;
     }
     const ms=samples.reduce((a,b)=>a+b)/frames;
     const {instances,triangles:propTriangles,draws:propDraws}=env.stats();
     if(lab.state.units.some(u=>!u.invulnerable||u.hp!==u.maxHp||u.alive===false||
       (u.archetype&&u.soldiers!==u.soldiersMax)))throw Error('Invulnerability regression');
     const positions=JSON.stringify(lab.state.units.map(u=>[u.x,u.z,u.route,u.attack,u.hp,u.soldiers,u.heading,u.intent?.id]));
     return {n,mode,mask,level,density,cast,instances,propTriangles,propDraws,ms,fps:1000/ms,...totals,materials:lab.materials(),
       heap:performance.memory?.usedJSHeapSize,near:env.overlaps(),samples,hits:lab.state.hits,positions};
    },{n,mode,mask,level,density,cast,frames:+frames});
    row.digest=crypto.createHash('sha256').update(row.positions+JSON.stringify(row.hits)).digest('hex');
    delete row.positions;
    if(expected&&row.digest!==expected)throw Error('Simulation drift');
    expected=row.digest;record(row);
    console.log(n,mode,mask,level,density,cast,row.ms.toFixed(1),row.calls,row.triangles);
   }
  }
  const stability=await page.evaluate(()=>{
   const env=lab.nature;
   lab.deploy(0,'idle');
   const snapshot=()=>{
    const info=lab.renderer.info;
    let nodes=0;lab.scene.traverse(()=>nodes++);
    return {...info.memory,programs:info.programs.length,materials:lab.materials(),nodes,
     heap:performance.memory?.usedJSHeapSize,bytes:env.stats().geometryBytes};
   };
   const change=i=>env.configure({...env.defaults,level:['low','medium','high','reference'][i%4],
    rocks:i%3?'meshy':'local',trees:i%3===1?'local':'meshy',
    shape:i%8<4?'treeBefore':'tree',cast:i%4<2,density:[100,50,75,100][i%4],
    width:75+(i%12)*5,seed:10+i,palette:['spring','summer','autumn','dusk'][i%4]});
   for(let i=0;i<24;i++){change(i);step();}
   env.configure(env.defaults);step();
   const before=snapshot(),cpu=[],first=[],ref=[...env.meshes.values()];
   const version=()=>ref.map(b=>b.instanceMatrix.version).join();
   const original=version();
   for(let i=0;i<20;i++){
    const then=performance.now();
    for(let j=0;j<60;j++)env.configure({level:['low','medium','high'][j%3]});
    cpu.push((performance.now()-then)/60);
   }
   for(let i=0;i<24;i++){
    const level=['low','medium','high'][i%3];
    const then=performance.now();env.configure({level});step();
    first.push({level,ms:performance.now()-then,triangles:lab.stats.triangles});
    if(lab.stats.triangles!==5320+2*env.stats().triangles)throw Error('Wrong geometry after swap');
   }
   if(version()!==original)throw Error('Unexpected transform upload');
   for(let i=0;i<36;i++){change(i);step();}
   env.configure(env.defaults);step();
   const after=snapshot();
   for(const k of Object.keys(before))if(k!=='heap'&&before[k]!==after[k])throw Error('Resource drift '+k);
   return {before,after,cpu,first,additionalRenderedChanges:36};
  });
  record({stability,errors});console.log(stability.before,stability.after);
  if(errors.length)throw Error(errors.join());
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
