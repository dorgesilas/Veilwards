// node profile.cjs <P03-C02 Solo> <P04 Solo> > matrix.jsonl
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const docs=process.argv.slice(2,4).map(file=>fs.readFileSync(file));
assert.equal(hash(docs[0]),'7c710c8629f866411a68f6f58f80c7b7da3a887d8ce5e5fe3a160cb10e50f4ee');
const write=x=>console.log(JSON.stringify(x));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[],digests={};
 try{
 for(const variant of ['P03','P04']){
  const page=await browser.newPage({viewport:{width:720,height:450},deviceScaleFactor:1});
  const doc=docs[Number(variant==='P04')];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:doc,contentType:'text/html'}):r.abort());
  await page.goto('http://localhost/?envTest=1');
  await page.waitForFunction(()=>window.lab);
  const info=await page.evaluate(()=>{
   const gl=lab.renderer.getContext(),pixel=new Uint8Array(4),ext=gl.getExtension('WEBGL_debug_renderer_info');
   const flush=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   window.step=()=>{lab.tick(1/30);lab.render();flush()};
   flush();
   const memory=root=>{
    const geo=new Set();root.traverse(o=>{if(o.geometry)geo.add(o.geometry)});
    let bytes=0,triangles=0;
    for(const g of geo){
     for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;
     bytes+=g.index?.array.byteLength||0;
     triangles+=(g.index?.count||g.attributes.position.count)/3;
    }
    return {bytes,triangles,geometry:geo.size};
   };
   const tex=lab.land.ground.material.map;
   return {build:lab.build,renderer:gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),agent:navigator.userAgent,
    terrain:memory(lab.land.group),texture:[tex.image.width,tex.image.height,tex.generateMipmaps,tex.minFilter,tex.anisotropy],
    kitPrep:lab.architecture?.preparedMs,assemblyInit:lab.architecture?.stats().lastMs,terrainInit:lab.stats.build,envInit:lab.nature.initMs,envBytes:lab.nature.stats().geometryBytes,
    startupToFirstReadback:performance.now(),view:lab.treatment||'C02'};
  });
  assert.equal(info.view,'p03');write({variant,sha:hash(doc),...info});
  for(const [n,mode] of [[0,'idle'],[100,'idle'],[200,'march'],[200,'combat']])for(const config of variant==='P03'?['bare','full']:['bare','only','hidden','low','medium','high','cast','default']){
   const row=await page.evaluate(({n,mode,config})=>{
    const kit=lab.architecture,shadows=true;
    lab.nature.configure({density:['bare','only'].includes(config)?0:100});
    kit?.configure({show:!['bare','hidden'].includes(config),level:['low','high'].includes(config)?config:'medium',clear:config==='default',cast:config==='cast'});
    lab.quality('auto',shadows);lab.deploy(n,mode);
    for(let i=0;i<(mode==='combat'?300:30);i++)lab.tick(1/30);
    for(let i=0;i<3;i++)step();
    const times=[],calls=[],tris=[],depth=[];
    for(let i=0;i<8;i++){
     const start=performance.now();step();times.push(performance.now()-start);
     calls.push(lab.stats.calls);tris.push(lab.stats.triangles);depth.push(lab.stats.shadow);
    }
    const mean=a=>a.reduce((s,v)=>s+v)/a.length;
    const ms=mean(times),env=lab.nature.stats(),gl=lab.renderer.getContext();
    return {n,mode,shadows,config,kit:kit?.stats(),camera:{...lab.cameraRig},ms,fps:1000/ms,calls:mean(calls),tris:mean(tris),depth:mean(depth),
     geo:lab.stats.geo,textures:lab.stats.textures,materials:lab.materials(),props:env.instances,propDraws:env.draws,propTriangles:env.triangles,
     times,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],hits:lab.state.hits,glError:gl.getError(),
     state:JSON.stringify([lab.state.units.map(u=>[u.x,u.z,u.hp,u.attack,u.heading,u.route,u.soldiers]),lab.state.hits])};
   },{n,mode,config});
   row.digest=hash(row.state);delete row.state;
   assert.equal(row.glError,0);assert.equal(row.props,['bare','only'].includes(config)?0:config==='default'?144:155);
   if(row.props===155)assert.equal(row.propTriangles,41840);
   assert.equal(row.digest,digests[n+mode]??=row.digest);

   write({variant,...row});
  }
  await page.close();
 }
 assert.deepEqual(errors,[]);write({errors,complete:true});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
