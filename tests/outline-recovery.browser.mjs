import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {after, before, test} from 'node:test';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const readBuild=name=>readFile(new URL('../dist/'+name,import.meta.url),'utf8');
const solo=await readBuild('Veilwards_v4.49-rc6_Solo.html');
const url='http://veilwards.test/';
const selectiveVariant='figure-sphere-receivers-off';
const scenario='training-50-idle';
let browser;

before(async()=>{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
});
after(()=>browser?.close());

async function openGame(page,html=solo,query=''){
 if(process.env.THREE_BUILD_DIR){
  await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
   const path=new URL(route.request().url()).pathname.split('/').pop();
   await route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},
    body:await readFile(join(process.env.THREE_BUILD_DIR,path))});
  });
 }
 await page.route(url+query,route=>route.fulfill({contentType:'text/html',body:html}));
 await page.addInitScript(()=>{
  // Drive the real frame callback and its warmup deterministically.
  let time=0;
  const frames=[];
  performance.now=()=>time;
  requestAnimationFrame=callback=>frames.push(callback);
  window.stepFrame=(ms=20)=>{
   if(frames.length!==1)throw Error(`Expected one scheduled frame, got ${frames.length}`);
   time+=ms;
   frames.shift()(time);
  };
  // A figure sphere has 6 bands × 10 segments × 2 triangles × 3 vertices.
  window.isFigureSphere=mesh=>mesh.userData.shadowReceiver&&mesh.userData.baseMaterial?.vertexColors&&
   mesh.geometry.getAttribute('position').count===360;
  window.isFigureSphereBatch=mesh=>mesh.isInstancedMesh&&mesh.name==='Figure sphere instances';
 });
 await page.goto(url+query);
 await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__,null,{polling:50,timeout:15000});
}

async function exerciseOutline(fault,offscreen,reference){
 const page=await browser.newPage({viewport:{width:640,height:360},ignoreHTTPSErrors:true});
 try{
  // Freeze the banner pose while comparing exact pixels across recovery frames.
  const boot='scheduleFrame();\n})();';
  const fixture=solo.replace(boot,`
   const advanceBannerFrame=beginBannerFrame;
   beginBannerFrame=()=>{advanceBannerFrame();bannerTime=0;};
  `+boot);
  await openGame(page,fixture);
  return await page.evaluate(async({fault,offscreen,reference,scenario,variant})=>{
   const {Color,WebGLCubeRenderTarget}=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
   const dev=window.__VEILWARDS_DEV__,{benchmark,rendererInstance:renderer}=dev;
   const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
   const backend=gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
   const originalShadowRender=renderer.shadowMap.render;
   const originalRender=renderer.render;
   const injection=Error(`Injected ${fault} render failure`);
   const color=new Color();
   const target=offscreen?new WebGLCubeRenderTarget(256):null;

   stepFrame(); // Size the drawing buffer before binding the test target.
   renderer.setRenderTarget(target,offscreen?3:0);
   renderer.setClearColor(0x345678,.42);
   renderer.autoClear=!offscreen;
   renderer.autoClearStencil=false;
   const framebuffer=gl.getParameter(gl.FRAMEBUFFER_BINDING);
   const rendererState=()=>({
    target:renderer.getRenderTarget()===target,
    framebuffer:gl.getParameter(gl.FRAMEBUFFER_BINDING)===framebuffer,
    face:renderer.getActiveCubeFace(),level:renderer.getActiveMipmapLevel(),
    clearColor:renderer.getClearColor(color).getHex(),clearAlpha:renderer.getClearAlpha(),
    clearing:[renderer.autoClear,renderer.autoClearColor,renderer.autoClearDepth,renderer.autoClearStencil]
   });
   const initial=rendererState();

   function canvasHash(){
    const {drawingBufferWidth:width,drawingBufferHeight:height}=gl;
    const rgba=new Uint8Array(width*height*4);
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    let hash=2166136261;
    for(const byte of rgba)hash=Math.imul(hash^byte,16777619);
    return hash>>>0;
   }

   let passes=[],armed=null;
   renderer.render=function(scene,...args){
    const pass=scene===dev.scene?'battlefield':scene.children[0]?.material.uniforms?.uMask?'composite':'mask';
    const before=renderer.info.render.calls;
    const entry={pass,state:rendererState()};
    passes.push(entry);
    if(pass==='battlefield'){
     const meshes=scene.children.filter(mesh=>mesh.visible);
     const casters=meshes.filter(mesh=>mesh.castShadow);
     entry.sphereCasters=casters.reduce((count,mesh)=>count+(isFigureSphereBatch(mesh)?mesh.count:isFigureSphere(mesh)?1:0),0);
     entry.casters=casters.filter(mesh=>!isFigureSphereBatch(mesh)&&!isFigureSphere(mesh)).map(mesh=>mesh.id);
     entry.receivers=meshes.filter(mesh=>mesh.userData.shadowReceiver?.visible||
      mesh.name==='Ordinary terrain receiver batch').map(mesh=>mesh.id);
    }
    if(pass===armed){
     armed=null;
     const onAfterRender=scene.onAfterRender;
     scene.onAfterRender=()=>{
      scene.onAfterRender=onAfterRender;
      entry.calls=renderer.info.render.calls-before;
      throw injection;
     };
    }
    originalRender.call(this,scene,...args);
    entry.calls=renderer.info.render.calls-before;
    if(!offscreen&&pass!=='mask'&&gl.getParameter(gl.FRAMEBUFFER_BINDING)===null)entry.hash=canvasHash();
   };

   benchmark.start({scenario});
   benchmark.stop();
   dev.setReceiverPolicy(reference);
   dev.read().paused=true;
   stepFrame();
   const baseline=passes;

   passes=[];
   benchmark.start({scenario,renderVariant:variant});
   dev.read().paused=true;
   stepFrame(10020);
   const capturePhase=benchmark.status().phase;
   const shadowHookInstalled=renderer.shadowMap.render!==originalShadowRender;
   passes=[];
   stepFrame();
   const selective=passes;

   passes=[];
   let caught=false;
   if(fault){
    armed=fault;
    try{stepFrame();}catch(error){if(error!==injection)throw error;caught=true;}
   }else benchmark.stop();
   const faultPasses=passes;
   const afterRun=rendererState();
   const phase=benchmark.status().phase;
   const report=JSON.parse(benchmark.exportJson());
   const shadowHookRestored=renderer.shadowMap.render===originalShadowRender;
   const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
   const queryActive=ext?!!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY):false;

   passes=[];
   stepFrame();
   return {backend,initial,baseline,selective,faultPasses,afterRun,recovery:passes,caught,phase,
    capturePhase,shadowHookInstalled,shadowHookRestored,queryActive,report,glError:gl.getError()};
  },{fault,offscreen,reference,scenario,variant:reference?'reference':selectiveVariant});
 }finally{await page.close();}
}

async function renderedMeshes(page){
 return page.evaluate(()=>{
  const {scene,rendererInstance:renderer,receiverPolicy}=window.__VEILWARDS_DEV__;
  const visible=scene.children.filter(mesh=>mesh.visible);
  const receivers=visible.filter(mesh=>mesh.userData.shadowReceiver?.visible);
  const casters=visible.filter(mesh=>mesh.castShadow);
  const batches=visible.filter(isFigureSphereBatch);
  const spheres=visible.filter(isFigureSphere);
  const sphereColors=new Set(spheres.map(mesh=>mesh.material.color.getHexString()));
  for(const batch of batches){
   const color=batch.material.color.clone();
   for(let i=0;i<batch.count;i++){batch.getColorAt(i,color);sphereColors.add(color.getHexString());}
  }
  return {
   policy:receiverPolicy(),shadows:renderer.shadowMap.enabled,pixelRatio:renderer.getPixelRatio(),
   mapSize:scene.children.find(object=>object.isDirectionalLight&&object.shadow.map)?.shadow.mapSize.toArray(),
   calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,receivers:receivers.map(mesh=>mesh.id),
   spheres:spheres.map(mesh=>mesh.id),sphereColors:[...sphereColors].sort(),
   sphereBatches:batches.map(mesh=>({id:mesh.id,count:mesh.count})),
   sphereCasters:casters.reduce((count,mesh)=>count+(isFigureSphereBatch(mesh)?mesh.count:isFigureSphere(mesh)?1:0),0),
   sphereReceivers:receivers.filter(isFigureSphere).map(mesh=>mesh.id),
   terrainReceivers:[...visible.filter(mesh=>mesh.name==='Ordinary terrain receiver batch').map(mesh=>mesh.id),...receivers.filter(mesh=>mesh.geometry.getAttribute('position').count===36).map(mesh=>mesh.id)],
   casters:casters.filter(mesh=>!isFigureSphereBatch(mesh)&&!isFigureSphere(mesh)).map(mesh=>
    mesh.name==='Figure silhouette instances'?['silhouette',mesh.geometry.id,mesh.count]:mesh.id),
   glError:renderer.getContext().getError()
  };
 });
}

function assertFastAndFull(fast,full){
 assert.equal(fast.glError,0);
 assert.equal(full.glError,0);
 assert.equal(fast.shadows,true);
 assert.equal(full.shadows,true);
 assert.equal(fast.policy.effectiveVariant,selectiveVariant);
 assert.equal(full.policy.effectiveVariant,null);
 assert.ok(full.sphereReceivers.length>0);
 assert.ok(full.terrainReceivers.length>0);
 assert.ok(full.casters.length>0);
 assert.deepEqual(fast.sphereReceivers,[]);
 assert.deepEqual(fast.spheres,[]);
 assert.deepEqual(full.sphereBatches,[]);
 assert.equal(fast.sphereBatches.reduce((count,batch)=>count+batch.count,0),full.spheres.length);
 assert.deepEqual(fast.sphereColors,full.sphereColors);
 assert.equal(fast.sphereCasters,full.sphereCasters);
 assert.equal(full.sphereCasters,full.spheres.length);
 assert.deepEqual(fast.terrainReceivers,full.terrainReceivers);
 assert.deepEqual(fast.casters,full.casters);
 assert.deepEqual(fast.mapSize,full.mapSize);
 assert.equal(fast.pixelRatio,full.pixelRatio);
 const omitted=new Set(full.sphereReceivers);
 assert.deepEqual(fast.receivers,full.receivers.filter(id=>!omitted.has(id)));
 // Full submits two receiver draws per sphere. Each opaque draw and depth draw is batched in Fast.
 assert.equal(full.calls-fast.calls,2*omitted.size+2*(full.spheres.length-fast.sphereBatches.length));
 assert.equal(full.triangles-fast.triangles,2*120*omitted.size);
}

test('checkerboard tiles submit one opaque draw and retain their double-sided shadow overlays',async()=>{
 const page=await browser.newPage({viewport:{width:640,height:360},ignoreHTTPSErrors:true});
 try{
  await openGame(page);
  const frames=await page.evaluate(()=>{
   const {scene,rendererInstance:renderer,setShadows,setTerrainBatching}=window.__VEILWARDS_DEV__;
   setTerrainBatching(false);
   document.getElementById('startTraining').click();
   stepFrame();
   const colors=new Set(['3d5a70','46647a']);
   const tiles=scene.children.filter(mesh=>mesh.visible&&mesh.userData.shadowReceiver&&colors.has(mesh.material?.color?.getHexString()));
   const receivers=tiles.map(mesh=>mesh.userData.shadowReceiver);
   const draws=new Map([...tiles,...receivers].map(mesh=>[mesh,[0,0]]));
   const original=renderer.renderBufferDirect;
   renderer.renderBufferDirect=function(...args){
    const counts=draws.get(args[4]);
    const before=renderer.info.render;
    const {calls,triangles}=before;
    original.apply(this,args);
    if(counts){counts[0]+=before.calls-calls;counts[1]+=before.triangles-triangles;}
   };
   try{
    return [true,false].map(shadows=>{
     setShadows(shadows);
     for(const counts of draws.values())counts.fill(0);
     stepFrame();
     return {tiles:tiles.map(tile=>draws.get(tile).slice()),receivers:receivers.map(receiver=>draws.get(receiver).slice())};
    });
   }finally{renderer.renderBufferDirect=original;}
  });
  for(const [index,frame] of frames.entries()){
   assert.equal(frame.tiles.length,19*15);
   for(const counts of frame.tiles)assert.deepEqual(counts,[1,12]);
   for(const counts of frame.receivers)assert.deepEqual(counts,index===0?[2,24]:[0,0]);
  }
 }finally{await page.close();}
});

async function openCombatSettings(page,touch=false){
 const settings=page.locator('#hudSettings');
 if(await settings.count()&&!await settings.evaluate(el=>el.open)){
  const summary=settings.locator(':scope > summary');
  if(touch)await summary.tap();else await summary.click();
 }
}

test('ordinary Solo defaults to fast and supports keyboard rollback, camera rotation and independent shadows',async t=>{
 const page=await browser.newPage({viewport:{width:960,height:540},ignoreHTTPSErrors:true});
 try{
  await openGame(page);
  await page.locator('#startSolo').click();
  await page.locator('#draftChoices button').filter({hasText:'Regiment'}).click();
  await page.locator('#pauseBtn').click();
  const state=await page.evaluate(()=>{
   const dev=window.__VEILWARDS_DEV__;
   dev.select(dev.read().squads[0].id);
   stepFrame();
   return JSON.stringify(dev.read());
  });
  await openCombatSettings(page);
  const toggle=page.getByRole('button',{name:'Sphere fast rendering',pressed:true});
  assert.match(await toggle.innerText(),/Sphere fast/);
  const fast=await renderedMeshes(page);
  await toggle.press('Space');
  const fullToggle=page.getByRole('button',{name:'Sphere fast rendering',pressed:false});
  assert.match(await fullToggle.innerText(),/Sphere full/);
  assert.equal(await page.evaluate(()=>JSON.stringify(window.__VEILWARDS_DEV__.read())),state);
  await page.evaluate(()=>stepFrame());
  const full=await renderedMeshes(page);
  assertFastAndFull(fast,full);
  t.diagnostic(`Solo draw calls ${fast.calls} fast, ${full.calls} full. ${full.sphereCasters} sphere casters and ${full.terrainReceivers.length} terrain receivers in both modes.`);

  await page.locator('#cameraRotate').click();
  await page.evaluate(()=>stepFrame());
  const rotatedFull=await renderedMeshes(page);
  await openCombatSettings(page);
  await page.locator('#shadowBtn').click();
  await page.evaluate(()=>stepFrame());
  const off=await renderedMeshes(page);
  assert.equal(off.shadows,false);
  assert.deepEqual(off.receivers,[]);
  assert.deepEqual(off.casters,[]);
  assert.equal(off.policy.selectiveEnabled,false);
  await fullToggle.click();
  await page.evaluate(()=>stepFrame());
  const offFast=await renderedMeshes(page);
  assert.equal(offFast.policy.selectiveEnabled,true);
  assert.equal(offFast.policy.effectiveVariant,null);
  assert.equal(offFast.shadows,false);
  assert.equal(offFast.sphereCasters,0);
  assert.equal(off.calls-offFast.calls,off.spheres.length-offFast.sphereBatches.length);
  assert.equal(offFast.triangles,off.triangles);
  await page.locator('#shadowBtn').click();
  await page.evaluate(()=>stepFrame());
  assertFastAndFull(await renderedMeshes(page),rotatedFull);
 }finally{await page.close();}
});

test('touch controls stay reachable and recycled Training meshes use the current local policy',async()=>{
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
 try{
  await openGame(page);
  const seed=()=>page.evaluate(scenario=>{
   const dev=window.__VEILWARDS_DEV__;
   dev.benchmark.start({scenario});dev.benchmark.stop();
   dev.read().paused=true;stepFrame();
  },scenario);
  await seed();
  const fast=await renderedMeshes(page);
  await openCombatSettings(page,true);
  const toggle=page.locator('#receiverPolicyBtn');
  assert.ok((await toggle.boundingBox()).height>=40);
  await toggle.tap();
  await page.evaluate(()=>stepFrame());
  assertFastAndFull(fast,await renderedMeshes(page));
  await page.evaluate(()=>{document.getElementById('trainingClearAll').click();stepFrame();});
  const cleared=await renderedMeshes(page);
  assert.deepEqual(cleared.spheres,[]);
  assert.deepEqual(cleared.sphereBatches,[]);
  await seed();
  assertFastAndFull(fast,await renderedMeshes(page));

  await page.setViewportSize({width:568,height:320});
  await openCombatSettings(page,true);
  await toggle.tap();
  await page.locator('#shadowBtn').tap();
  await page.evaluate(()=>stepFrame());
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  assert.equal((await renderedMeshes(page)).shadows,false);
  await page.locator('#shadowBtn').tap();
  await page.evaluate(()=>stepFrame());
  assert.equal((await renderedMeshes(page)).policy.effectiveVariant,selectiveVariant);
  await page.locator('#resetBtn').tap();
  await page.locator('#startTraining').tap();
  await page.evaluate(()=>stepFrame());
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');
 }finally{await page.close();}
});

async function sphereLifecycle(page,html,visual){
 // Seed gameplay independently of Three.js, whose UUID allocation varies with batching.
 const seeded=html.replaceAll('Math.random','seededGameRandom').replace("(()=>{'use strict';",`(()=>{'use strict';
let gameSeed=593548;
function seededGameRandom(){return (gameSeed=(Math.imul(gameSeed,1664525)+1013904223)>>>0)/2**32;}`);
 await openGame(page,seeded);
 return page.evaluate(async visual=>{
  const {Color,Matrix4}=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  const dev=window.__VEILWARDS_DEV__,{benchmark,rendererInstance:renderer,scene}=dev;
  dev.setTerrainBatching?.(false);
  dev.setFigureSilhouetteInstancing?.(false); // Keep the baseline comparison specific to spheres.
  const gl=renderer.getContext();
  const matrix=new Matrix4(),color=new Color(),geometryKeys=new Map(),frames={};
  const click=id=>document.getElementById(id).click();
  function seed(scenario){
   benchmark.start({scenario});benchmark.stop();
   const state=dev.read();
   state.paused=true;dev.select(state.squads[0].id);
   return state;
  }
  function frame(label){
   const main=[0,0],shadow=[0,0];
   let pass=main;
   const originalDraw=renderer.renderBufferDirect,originalShadow=renderer.shadowMap.render;
   renderer.shadowMap.render=function(...args){
    pass=shadow;
    try{return originalShadow.apply(this,args);}finally{pass=main;}
   };
   renderer.renderBufferDirect=function(...args){
    const {calls,triangles}=renderer.info.render;
    originalDraw.apply(this,args);
    if(isFigureSphere(args[4])||isFigureSphereBatch(args[4])){
     pass[0]+=renderer.info.render.calls-calls;
     pass[1]+=renderer.info.render.triangles-triangles;
    }
   };
   try{stepFrame();}
   finally{renderer.renderBufferDirect=originalDraw;renderer.shadowMap.render=originalShadow;}
   const parts=[];
   function part(geometry,transform,tint){
    if(!geometryKeys.has(geometry)){
     const shades=geometry.getAttribute('color').array;
     let hash=2166136261;
     for(let i=0;i<shades.length;i+=3)hash=Math.imul(hash^Math.round(shades[i]*100),16777619);
     geometryKeys.set(geometry,hash>>>0);
    }
    parts.push(JSON.stringify([geometryKeys.get(geometry),...transform.elements.map(Math.fround),...tint.toArray().map(Math.fround)]));
   }
   let batches=0,ordinary=0;
   for(const mesh of scene.children){
    if(!mesh.visible)continue;
    if(isFigureSphereBatch(mesh)){
     batches++;
     for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);mesh.getColorAt(i,color);part(mesh.geometry,matrix,color);
     }
    }else if(isFigureSphere(mesh)){
     ordinary++;part(mesh.geometry,mesh.matrixWorld,mesh.material.color);
    }
   }
   let pixels=null,png=null;
   if(visual){
    const rgba=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    pixels=rgba.toBase64();
    png=renderer.domElement.toDataURL().split(',')[1];
   }
   frames[label]={parts:parts.sort(),batches,ordinary,main,shadow,glError:gl.getError(),pixels,png,
    totalCalls:renderer.info.render.calls,totalTriangles:renderer.info.render.triangles};
  }
  const state=seed('training-50-idle'),first=state.squads[0];
  frame('selected-fast');
  const startingBatches=scene.children.filter(isFigureSphereBatch);
  let disposed=0;
  for(const batch of startingBatches)batch.addEventListener('dispose',()=>disposed++);
  document.querySelector(`.selectionCheck[data-select-id="${first.id}"]`).click();
  frame('unselected-fast');dev.select(first.id);
  dev.setReceiverPolicy(false);frame('selected-full');
  dev.setReceiverPolicy(true);dev.setShadows(false);frame('shadows-off-fast');
  first.owner=1;frame('visitor-tint');
  first.owner=0;first.flash=1;frame('hit-flash');
  first.bodyHeading=Math.PI*.43;first.x+=.33;
  click('cameraRotate');click('cameraIn');frame('turned-and-moved');
  dev.setReceiverPolicy(false);frame('turned-full');
  dev.setReceiverPolicy(true);dev.setShadows(true);
  first.alive=false;first.soldiers=0;state.enemies[0].hp=0;frame('defeated');
  click('trainingResetCombat');state.paused=true;frame('resurrected');
  click('trainingClearAll');frame('cleared');
  seed('training-200-active');frame('stress-spawned');
  const stress=dev.read();
  stress.paused=false;
  for(let i=0;i<8;i++)stepFrame(60);
  frame('stress-moving');
  click('trainingClearAll');frame('stress-cleared');
  return {frames,disposed,retainedBatches:scene.children.filter(isFigureSphereBatch).length};
 },visual);
}

test('figure spheres preserve transforms, tint and actual shadow submissions through pool changes',async t=>{
 const context=await browser.newContext({viewport:{width:640,height:400},ignoreHTTPSErrors:true});
 try{
  const baselineDir=process.env.OPT03C_BASELINE_DIR,visualDir=process.env.OPT03C_VISUAL_DIR;
  const candidate=await sphereLifecycle(await context.newPage(),solo,!!visualDir);
  const {frames}=candidate;
  assert.ok(candidate.disposed>0,'growing a live facing batch disposes its previous GPU buffers');
  assert.ok(candidate.retainedBatches<=16,'at most one batch per baked-facing geometry');
  for(const [name,shot] of Object.entries(frames)){
   assert.equal(shot.glError,0,name);
   assert.equal(shot.main[0],shot.batches+shot.ordinary,name);
   assert.equal(shot.main[1],120*shot.parts.length,name);
   if(shot.shadow[0]){
    assert.equal(shot.shadow[0],shot.main[0],name);
    assert.deepEqual(shot.shadow,shot.main,name);
   }
  }
  for(const [fast,full] of [['selected-fast','selected-full'],['turned-and-moved','turned-full']]){
   assert.ok(frames[fast].batches>0&&frames[full].ordinary>0);
   assert.equal(frames[fast].ordinary,0);
   assert.equal(frames[full].batches,0);
   assert.deepEqual(frames[fast].parts,frames[full].parts);
  }
  assert.deepEqual(frames['shadows-off-fast'].shadow,[0,0]);
  assert.deepEqual(frames['selected-fast'].parts,frames['shadows-off-fast'].parts);
  assert.deepEqual(frames['selected-fast'].parts,frames['unselected-fast'].parts);
  assert.ok(frames['unselected-fast'].totalCalls<frames['selected-fast'].totalCalls);
  const untreated=frames['shadows-off-fast'].parts,untouched=new Set(untreated);
  for(const name of ['visitor-tint','hit-flash']){
   const {parts}=frames[name];
   assert.equal(parts.length,untreated.length,name);
   const recolored=parts.filter(part=>!untouched.has(part)).length;
   assert.ok(recolored>0&&recolored<parts.length,name);
  }
  assert.ok(frames['turned-and-moved'].batches>frames['selected-fast'].batches);
  assert.ok(frames.defeated.parts.length<frames.resurrected.parts.length);
  assert.equal(frames.resurrected.parts.length,frames['selected-fast'].parts.length);
  // The refined sword incorporates its pommel in the sword mesh.
  assert.ok(frames['stress-spawned'].parts.length>=1200);
  assert.notDeepEqual(frames['stress-moving'].parts,frames['stress-spawned'].parts);
  assert.equal(frames.cleared.parts.length+frames['stress-cleared'].parts.length,0);

  if(baselineDir){
   const baseline=await readFile(join(baselineDir,'dist','Veilwards_opt-02c_Solo.html'),'utf8');
   const reference=await sphereLifecycle(await context.newPage(),baseline,!!visualDir);
   if(visualDir)await mkdir(visualDir,{recursive:true});
   for(const [name,after] of Object.entries(frames)){
    const before=reference.frames[name];
    assert.equal(before.glError,0,name);
    assert.deepEqual(after.parts,before.parts,name);
    assert.equal(after.totalTriangles,before.totalTriangles,name);
    assert.equal(before.totalCalls-after.totalCalls,before.main[0]-after.main[0]+before.shadow[0]-after.shadow[0],name);
    if(!visualDir)continue;
    const a=Buffer.from(before.pixels,'base64'),b=Buffer.from(after.pixels,'base64');
    assert.equal(a.length,b.length,name);
    let changed=0,overTwo=0,max=0;
    for(let i=0;i<a.length;i+=4){
     const delta=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
     changed+=Number(delta>0);overTwo+=Number(delta>2);max=Math.max(max,delta);
    }
    t.diagnostic(`${name}: ${before.totalCalls} → ${after.totalCalls} calls, ${changed} pixels changed, ${overTwo} differ by >2, max ${max}`);
    await Promise.all([['baseline',before],['candidate',after]].map(([side,frame])=>
     writeFile(join(visualDir,`${name}-${side}.png`),Buffer.from(frame.png,'base64'))));
    assert.ok(overTwo<a.length/4*.001,`${name}: ${overTwo} pixels differ by >2`);
   }
  }
 }finally{await context.close();}
});

test('Reference completion and menu interruption restore the local fast policy',async()=>{
 const page=await browser.newPage({viewport:{width:640,height:360},ignoreHTTPSErrors:true});
 try{
  await openGame(page);
  const start=()=>page.evaluate(scenario=>{
   const dev=window.__VEILWARDS_DEV__;
   dev.benchmark.start({scenario});dev.read().paused=true;stepFrame(10020);stepFrame();
  },scenario);
  const getReport=()=>page.evaluate(()=>JSON.parse(window.__VEILWARDS_DEV__.benchmark.exportJson()));
  await start();
  const reference=await renderedMeshes(page);
  assert.equal(reference.policy.benchmarkOverride,true);
  assert.equal(reference.policy.selectiveEnabled,true);
  await page.evaluate(()=>stepFrame(30000));
  assertFastAndFull(await renderedMeshes(page),reference);
  const completed=await getReport();
  assert.equal(completed.status,'complete');
  assert.ok(completed.captures[0].renderer.activeFigureSphereReceiverOverlays.min>0);

  await start();
  await page.locator('#resetBtn').click();
  await page.evaluate(()=>stepFrame());
  assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.benchmark.status().phase),'scenario-ended');
  assert.equal((await getReport()).status,'scenario-ended');
  const afterMenu=await renderedMeshes(page);
  assert.equal(afterMenu.policy.benchmarkOverride,false);
  assert.equal(afterMenu.policy.effectiveVariant,selectiveVariant);
 }finally{await page.close();}
});

// Keep the real room handshake, draft commands and snapshots. Replace public
// signaling and WebRTC with an in-browser channel for repeatable two-page tests.
const localTransport=`
export const selfId=Math.random().toString(36).slice(2);
export function joinRoom({appId},code){
 const channel=new BroadcastChannel(appId+code),actions=new Map();
 const send=(type,data,target)=>channel.postMessage({sender:selfId,type,data,target});
 window.testMessages=[];
 const room={
  makeAction(type){
   const action={async send(data,{target}={}){
    window.testMessages.push({type,data:structuredClone(data)});
    send(type,data,target);
   }};
   actions.set(type,action);return action;
  },
  leave(){channel.close();}
 };
 channel.onmessage=({data:{sender,type,data,target}})=>{
  if(target&&target!==selfId)return;
  if(type==='join')send('present',null,sender);
  if(type==='join'||type==='present')room.onPeerJoin?.(sender);
  else actions.get(type)?.onMessage?.(data,{peerId:sender});
 };
 send('join');return room;
}`;

test('multiplayer host and guest apply their own rendering policy across real game snapshots',async()=>{
 const context=await browser.newContext({viewport:{width:640,height:360},ignoreHTTPSErrors:true});
 try{
  const [html,engine]=await Promise.all([readBuild('index.html'),readBuild('game3d.mjs')]);
  await context.route(url+'game3d.mjs',route=>route.fulfill({contentType:'text/javascript',body:engine}));
  await context.route(url+'p2p_transport.mjs',route=>route.fulfill({contentType:'text/javascript',body:localTransport}));
  const host=await context.newPage(),guest=await context.newPage();
  await Promise.all([openGame(host,html),openGame(guest,html)]);
  await host.locator('#startMultiplayer').click();
  await host.locator('#hostRoom').click();
  await host.waitForFunction(()=>window.__VEILWARDS_DEV__.p2p().mode==='host',null,{polling:50});
  const room=await host.locator('#roomCode').inputValue();
  await guest.locator('#startMultiplayer').click();
  await guest.locator('#roomCode').fill(room);
  await guest.locator('#joinRoom').click();
  await guest.waitForFunction(()=>window.__VEILWARDS_DEV__.p2p().mode==='guest',null,{polling:50});
  await host.locator('#beginOnline').click();
  const step=page=>page.evaluate(()=>stepFrame(300));
  await guest.waitForFunction(()=>window.__VEILWARDS_DEV__.read().phase==='draft',null,{polling:50});
  await step(guest);
  await Promise.all([host,guest].map(page=>page.locator('#draftChoices button').filter({hasText:'Regiment'}).click()));
  await host.waitForFunction(()=>window.__VEILWARDS_DEV__.read().phase==='combat',null,{polling:50});
  await host.locator('#pauseBtn').click();

  const sync=async()=>{
   const received=await guest.evaluate(()=>window.__VEILWARDS_DEV__.p2p().recvCount);
   await step(host);
   await guest.waitForFunction(count=>window.__VEILWARDS_DEV__.p2p().recvCount>count,received,{polling:50});
   await step(guest);
  };
  await sync();
  const [hostFast,guestFast]=await Promise.all([renderedMeshes(host),renderedMeshes(guest)]);
  const remoteRobe=page=>page.evaluate(()=>{
   const dev=window.__VEILWARDS_DEV__;
   const other=dev.read().players.find(owner=>owner!==dev.p2p().slot);
   return dev.viewerPalette().viewedOwner(other).robe.slice(1);
  });
  assert.ok(hostFast.sphereColors.includes(await remoteRobe(host)));
  assert.ok(guestFast.sphereColors.includes(await remoteRobe(guest)));
  const latestSnapshot=()=>host.evaluate(()=>window.testMessages.filter(message=>message.type==='state').at(-1).data);
  const {focusSerial:beforeSerial,...before}=await latestSnapshot();
  const assertSameSnapshot=async()=>{
   const {focusSerial,...packet}=await latestSnapshot();
   assert.ok(focusSerial>beforeSerial,'the authoritative snapshot counter advances');
   assert.deepEqual(packet,before);
  };
  const sentGuest=()=>guest.evaluate(()=>window.testMessages.length);
  const sentHost=()=>host.evaluate(()=>window.testMessages.length);
  const [hostCount,guestCount]=await Promise.all([sentHost(),sentGuest()]);
  await openCombatSettings(host);
  await host.locator('#receiverPolicyBtn').click();
  assert.equal(await sentHost(),hostCount);
  assert.deepEqual(await renderedMeshes(guest),guestFast);
  await sync();
  const hostFull=await renderedMeshes(host);
  assertFastAndFull(hostFast,hostFull);
  assert.deepEqual((await renderedMeshes(guest)).sphereReceivers,[]);

  const guestBefore=await sentGuest();
  await openCombatSettings(guest);
  await guest.locator('#receiverPolicyBtn').click();
  assert.equal(await sentGuest(),guestBefore);
  const countAfterHost=await sentHost();
  await openCombatSettings(host);
  await host.locator('#receiverPolicyBtn').click();
  assert.equal(await sentHost(),countAfterHost);
  await sync();
  assertFastAndFull(guestFast,await renderedMeshes(guest));
  assert.deepEqual((await renderedMeshes(host)).sphereReceivers,[]);
  await assertSameSnapshot();
  assert.ok(guestCount>0,'the guest participated in the actual game handshake');
  await host.evaluate(()=>{
   document.getElementById('graphicsSettings0').click();
   const select=document.getElementById('renderResolution');
   select.value='balanced';select.dispatchEvent(new Event('change'));
   document.getElementById('graphicsDialog').close();
  });
  await guest.evaluate(()=>{
   document.getElementById('graphicsSettings0').click();
   const select=document.getElementById('renderResolution');
   select.value='high';select.dispatchEvent(new Event('change'));
   document.getElementById('graphicsDialog').close();
  });
  await sync();
  assert.equal((await renderedMeshes(host)).pixelRatio,1.2);
  assert.equal((await renderedMeshes(guest)).pixelRatio,1.6);
  await assertSameSnapshot();

 }finally{await context.close();}
});

test('Hero Focus drives both host and guest through the browser room flow',async()=>{
 const context=await browser.newContext({viewport:{width:640,height:390},ignoreHTTPSErrors:true});
 try{
  const [html,engine]=await Promise.all([readBuild('index.html'),readBuild('game3d.mjs')]);
  const closing='scheduleFrame();\n})();';
  const probe=engine.replace(closing,`
window.setFocusTimeoutFixture=()=>{
 const s=state.squads[1];s.attack=0;
 spawn({kind:'brute',position:{x:s.x,z:s.z+1},trainingDummy:true,invulnerable:true});
 window.focusDummyId=state.enemies.at(-1).id;
};
window.guestFocusInputSuspended=()=>focusSessionFor(state.squads[1])?.inputSuspended;
window.guestOrdinary=()=>{
 const session=viewerFocusSession();
 return {revision:session.ordinaryRevision,committed:session.ordinaryCommitted,
  x:session.predicted.x,z:session.predicted.z,visibleX:session.squad.x};
};
window.whirlStrokes=0;
const originalFxStroke=fxCtx.stroke.bind(fxCtx);
fxCtx.stroke=(...args)=>{
 if(fxCtx.strokeStyle==='#ffdd9d')window.whirlStrokes++;
 return originalFxStroke(...args);
};
`+closing);
  await context.route(url+'game3d.mjs',route=>route.fulfill({contentType:'text/javascript',body:probe}));
  await context.route(url+'p2p_transport.mjs',route=>route.fulfill({contentType:'text/javascript',body:localTransport}));
  const host=await context.newPage(),guest=await context.newPage();
  await Promise.all([openGame(host,html),openGame(guest,html)]);
  await Promise.all([host,guest].map(page=>page.evaluate(()=>__VEILWARDS_DEV__.setShadows(false))));
  await host.locator('#startMultiplayer').click();
  await host.locator('#hostRoom').click();
  await host.waitForFunction(()=>__VEILWARDS_DEV__.p2p().mode==='host',null,{polling:50});
  const room=await host.locator('#roomCode').inputValue();
  await guest.locator('#startMultiplayer').click();
  await guest.locator('#roomCode').fill(room);
  await guest.locator('#joinRoom').click();
  await guest.waitForFunction(()=>__VEILWARDS_DEV__.p2p().mode==='guest',null,{polling:50});
  await host.locator('#beginOnline').click();
  await guest.waitForFunction(()=>__VEILWARDS_DEV__.read().phase==='draft',null,{polling:50});
  const step=(page,ms=50)=>page.evaluate(delay=>stepFrame(delay),ms);
  await step(guest,300);
  for(const page of [host,guest])await page.locator('#draftChoices button').filter({hasText:'Lone'}).click();
  await host.waitForFunction(()=>__VEILWARDS_DEV__.read().phase==='combat',null,{polling:50});
  await host.evaluate(()=>{
   for(const s of __VEILWARDS_DEV__.read().squads){s.x=8+2*s.owner;s.z=6;}
  });
  await step(host,300);
  await guest.waitForFunction(()=>__VEILWARDS_DEV__.read().phase==='combat',null,{polling:50});
  await step(guest,300);
  await host.keyboard.press('f');
  await guest.keyboard.press('f');
  for(const page of [host,guest])await page.locator('#focusExit').waitFor();
  await host.waitForFunction(()=>testMessages.some(m=>m.type==='focus'&&m.data.kind==='begun'),null,{polling:50});
  await guest.keyboard.down('d');
  await step(guest);
  await guest.waitForFunction(()=>__VEILWARDS_DEV__.read().squads[1].x>10,null,{polling:50});
  assert.equal(await host.evaluate(()=>__VEILWARDS_DEV__.read().squads[1].x),10);
  for(let i=0;i<4;i++){await step(guest);await step(host);}
  assert.ok(await host.evaluate(()=>__VEILWARDS_DEV__.read().squads[1].x)>10.05);
  await guest.keyboard.up('d');
  await host.evaluate(()=>setFocusTimeoutFixture());
  await step(host,2100);
  assert.equal(await host.evaluate(()=>guestFocusInputSuspended()),true);
  assert.equal(await host.evaluate(()=>__VEILWARDS_DEV__.read().squads[1].mainActionCount),0);
  assert.ok(await guest.locator('#focusExit').isVisible());
  await guest.waitForFunction(()=>__VEILWARDS_DEV__.read().enemies.length>0,null,{polling:50});
  await step(guest);
  await host.waitForFunction(()=>guestFocusInputSuspended()===false,null,{polling:50});
  const dummyId=await host.evaluate(()=>focusDummyId);
  const aim=await guest.evaluate(id=>{
   const target=__VEILWARDS_DEV__.read().enemies.find(e=>e.id===id);
   const {x,y}=__VEILWARDS_DEV__.project(target.x,0,target.z),rect=document.querySelector('#scene').getBoundingClientRect();
   return [rect.left+x,rect.top+y];
  },dummyId);
  await guest.keyboard.down('d');await guest.mouse.move(...aim);await step(guest);
  await guest.mouse.down({button:'left'});
  const snapshotCount=()=>host.evaluate(()=>testMessages.filter(m=>m.type==='state').length);
  const beforeAttack=await snapshotCount();
  await step(host);
  await guest.waitForFunction(()=>guestOrdinary().committed===true,null,{polling:50});
  assert.equal(await snapshotCount(),beforeAttack,'attack stop arrives before the next full state packet');
  const stop=await guest.evaluate(()=>guestOrdinary());
  const anchor=await host.evaluate(()=>{const {x,z}=__VEILWARDS_DEV__.read().squads[1];return [x,z];});
  assert.deepEqual([stop.x,stop.z],anchor);
  await guest.mouse.up({button:'left'});
  for(let i=0;i<7;i++){await step(guest);await step(host);}
  await guest.waitForFunction(()=>guestOrdinary().committed===false,null,{polling:50});
  await step(guest);
  assert.ok((await guest.evaluate(()=>guestOrdinary())).x>stop.x,'held movement resumes after the host release');
  await guest.keyboard.up('d');
  await guest.keyboard.press('e');
  await host.waitForFunction(()=>__VEILWARDS_DEV__.read().squads[1].skillCast?.which===1,null,{polling:50});
  await guest.waitForFunction(()=>__VEILWARDS_DEV__.read().squads[1].loneCastPose?.which===1,null,{polling:50});
  for(let i=0;i<8;i++)await step(host);
  assert.equal(await host.evaluate(()=>whirlStrokes),0);
  await step(host);
  await guest.waitForFunction(()=>__VEILWARDS_DEV__.read().squads[1].loneCastPose?.firstHit,null,{polling:50});
  await step(guest);
  assert.ok(await host.evaluate(()=>whirlStrokes>0));
  assert.ok(await guest.evaluate(()=>whirlStrokes>0));
  await guest.locator('#focusExit').click();
  assert.ok(await host.locator('#focusExit').isVisible());
  await host.waitForFunction(()=>testMessages.some(m=>m.type==='focus'&&m.data.kind==='ended'),null,{polling:50});
  await host.locator('#focusExit').click();
  assert.equal(await guest.locator('#focusExit').isVisible(),false);
 }finally{await context.close();}
});

const controlsProbeClock='scheduleFrame();\n})();';
const controlsProbe=solo.replace(controlsProbeClock,`
window.prepareFocusControls=()=>{
 startTrainingGround();shadowsEnabled=false;updateShadowToggle();
 recruit(0,'lone','vanguard',{position:{x:8,z:6},select:true});
 spawn({kind:'brute',position:{x:8,z:7},trainingDummy:true,invulnerable:true});
 spawn({kind:'wisp',position:{x:7,z:6},trainingDummy:true,invulnerable:true});
 state.enemies[0].hp=1;state.squads[0].attack=99;
 if(!$('trainingControls').hidden)$('trainingCollapse').click();
};
window.focusControlsFrame=(ms=50)=>{
 const frame={tiles:[],sectors:[]};window.focusPreviewFrame=frame;stepFrame(ms);return frame;
};
window.focusControlsState=()=>{
 const s=state.squads[0],focus=viewerFocusSession();
 return {profile:focus?.profile,held:focus?.attackHeld,armed:focus?.attackArmed,target:focus?.targetId,
  hits:s.mainActionCount,x:s.x,z:s.z,busy:s.ordinaryBusyRemaining,attack:s.attack,
  cast:s.skillCast?.which,cooldown:s.cooldown,aiming:focus?.skillAiming};
};
const observedTileTint=tintGroundTile;
tintGroundTile=(x,z,color,...rest)=>{
 if(color==='#a4e5d7')window.focusPreviewFrame?.tiles.push([x,z]);
 return observedTileTint(x,z,color,...rest);
};
const observedSector=drawFocusGroundSector;
drawFocusGroundSector=(unit,radius,heading,color)=>{
 window.focusPreviewFrame?.sectors.push({radius,heading,color});
 return observedSector(unit,radius,heading,color);
};
`+controlsProbeClock);

test('Hero Focus opt-in trace downloads authoritative attack-origin JSON',async()=>{
 const page=await browser.newPage({viewport:{width:860,height:460},acceptDownloads:true,ignoreHTTPSErrors:true});
 try{
  await openGame(page,controlsProbe,'?focusTrace=1');
  await page.evaluate(()=>{
   prepareFocusControls();focusControlsFrame(200);
   __VEILWARDS_DEV__.read().squads[0].attack=0;
   focusControlsFrame();
  });
  await page.keyboard.press('f');
  await openCombatSettings(page);
  const [download]=await Promise.all([
   page.waitForEvent('download'),page.locator('#focusTraceExport').click()
  ]);
  const report=JSON.parse(await readFile(await download.path(),'utf8'));
  assert.equal(download.suggestedFilename(),'veilwards-focus-attack-log.json');
  const attack=report.events.find(e=>e.event==='attack-initiated');
  assert.equal(attack.reason,'rts-auto');assert.equal(attack.authority,true);assert.equal(attack.focusValid,false);
  assert.ok(report.events.some(e=>e.event==='entry'&&e.profile==='pc'));
 }finally{await page.close();}
});

test('Hero Focus PC input stays quiet through movement and an actual mouse chord release',async()=>{
 const page=await browser.newPage({viewport:{width:860,height:460},ignoreHTTPSErrors:true});
 try{
  await openGame(page,controlsProbe);
  await page.evaluate(()=>{prepareFocusControls();focusControlsFrame(200);});
  await page.keyboard.press('f');
  const aim=()=>page.evaluate(()=>{
   const hero=__VEILWARDS_DEV__.read().squads[0],enemy=__VEILWARDS_DEV__.read().enemies[0];
   hero.attack=0;
   const p=__VEILWARDS_DEV__.project(enemy.x,0,enemy.z),rect=document.querySelector('#scene').getBoundingClientRect();
   return [rect.left+p.x,rect.top+p.y];
  });
  await page.mouse.move(...await aim());
  await page.keyboard.down('d');
  await page.evaluate(()=>{for(let i=0;i<3;i++)focusControlsFrame();});
  await page.keyboard.up('d');
  const moved=await page.evaluate(()=>focusControlsState());
  assert.equal(moved.profile,'pc');assert.equal(moved.hits,0);assert.ok(moved.x>8);
  await page.mouse.move(...await aim());
  await page.keyboard.down('d');
  await page.mouse.down({button:'left'});
  await page.evaluate(()=>focusControlsFrame());
  const committed=await page.evaluate(()=>focusControlsState());
  assert.equal(committed.hits,1);assert.equal(committed.busy,.34);
  assert.deepEqual([committed.x,committed.z],[moved.x,moved.z]);
  await page.mouse.down({button:'right'});
  await page.mouse.up({button:'left'});
  assert.equal((await page.evaluate(()=>focusControlsState())).held,false);
  await page.evaluate(()=>{for(let i=0;i<6;i++)focusControlsFrame();});
  assert.equal((await page.evaluate(()=>focusControlsState())).x,committed.x);
  await page.evaluate(()=>focusControlsFrame());
  assert.ok((await page.evaluate(()=>focusControlsState())).x>committed.x);
  await page.keyboard.up('d');
  await page.evaluate(()=>{
   const hero=__VEILWARDS_DEV__.read().squads[0];
   hero.attack=0;hero.ordinaryBusyRemaining=0;
   focusControlsFrame();
  });
  assert.equal((await page.evaluate(()=>focusControlsState())).hits,1);
  await page.mouse.up({button:'right'});
 }finally{await page.close();}
});

test('Touch Focus requires Attack interaction and projects directional and skill footprints',async()=>{
 const page=await browser.newPage({viewport:{width:860,height:440},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
 try{
  await openGame(page,controlsProbe);
  await page.evaluate(()=>{prepareFocusControls();focusControlsFrame(200);});
  const point=async selector=>{
   const box=await page.locator(selector).boundingBox();
   return [Math.round(box.x+box.width/2),Math.round(box.y+box.height/2)];
  };
  await page.mouse.click(...await point('#focusEnter'));
  assert.equal((await page.evaluate(()=>focusControlsState())).profile,'pc','real mouse wins over coarse capability');
  await page.mouse.click(...await point('#focusExit'));
  await page.touchscreen.tap(...await point('#focusEnter'));
  assert.equal((await page.evaluate(()=>focusControlsState())).profile,'touch');
  const cdp=await page.context().newCDPSession(page),frame=()=>page.evaluate(()=>focusControlsFrame());
  const send=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([id,x,y])=>({id,x,y}))});
  const [jx,jy]=await point('#focusStick');
  await send('touchStart',[1,jx,jy]);await send('touchMove',[1,jx+32,jy]);
  await page.evaluate(()=>{
   __VEILWARDS_DEV__.read().squads[0].attack=0;
   for(let i=0;i<5;i++)focusControlsFrame();
  });
  await send('touchEnd');
  const moved=await page.evaluate(()=>focusControlsState());
  assert.ok(moved.x>8);assert.equal(moved.hits,0);assert.equal(moved.armed,false);
  const enemyId=await page.evaluate(()=>{
   const {squads,enemies}=__VEILWARDS_DEV__.read();
   Object.assign(squads[0],{x:8,z:6,attack:99});return enemies[1].id;
  });
  const [ax,ay]=await point('#focusTarget');
  await send('touchStart',[1,ax,ay]);await send('touchMove',[1,ax-37,ay-30]);
  const cone=(await frame()).sectors[0];
  assert.ok(cone&&Math.abs(cone.heading+Math.PI/2)<.12);
  assert.equal((await page.evaluate(()=>focusControlsState())).armed,false);
  await send('touchEnd');
  let view=await page.evaluate(()=>focusControlsState());
  assert.equal(view.armed,false);assert.equal(view.target,enemyId);
  for(let i=0;i<3;i++)await page.touchscreen.tap(ax,ay);
  view=await page.evaluate(()=>focusControlsState());
  assert.equal(view.target,enemyId);assert.equal(view.armed,true);
  const [sx,sy]=await point('#focusSkill0');
  await send('touchStart',[1,sx,sy]);
  const tiles=(await frame()).tiles;
  assert.deepEqual(tiles,[[7,5],[7,6],[7,7]]);
  view=await page.evaluate(()=>focusControlsState());
  assert.equal(view.aiming,true);assert.equal(view.cast,undefined);assert.equal(view.cooldown,0);
  const [cx,cy]=await point('#focusCancel');
  await send('touchMove',[1,cx,cy]);assert.deepEqual((await frame()).tiles,[]);
  await send('touchEnd');
  assert.equal((await page.evaluate(()=>focusControlsState())).cooldown,0);
  const [wx,wy]=await point('#focusSkill1');
  await send('touchStart',[1,wx,wy]);
  assert.deepEqual((await frame()).sectors,[{radius:2.3,heading:null,color:'#a4e5d7'}]);
  await send('touchCancel');assert.deepEqual((await frame()).sectors,[]);
  await send('touchStart',[1,sx,sy]);await send('touchEnd');await frame();
  view=await page.evaluate(()=>focusControlsState());
  assert.equal(view.aiming,false);assert.equal(view.cast,0);assert.ok(view.cooldown>0);assert.equal(view.hits,0);
 }finally{await page.close();}
});

test('Touch Focus disengages on movement and stops for deliberate multitouch attacks',async()=>{
 const page=await browser.newPage({viewport:{width:860,height:440},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
 try{
  await openGame(page,controlsProbe);
  await page.evaluate(()=>{prepareFocusControls();focusControlsFrame(200);});
  await page.locator('#focusEnter').tap();
  await page.locator('#focusTarget').tap();
  const start=await page.evaluate(()=>focusControlsState());
  assert.equal(start.armed,true);assert.equal(start.hits,0);
  const {x,y,width,height}=await page.locator('#focusStick').boundingBox();
  const jx=Math.round(x+width/2),jy=Math.round(y+height/2);
  const attackButton=await page.locator('#focusTarget').boundingBox();
  const ax=Math.round(attackButton.x+attackButton.width/2),ay=Math.round(attackButton.y+attackButton.height/2);
  const cdp=await page.context().newCDPSession(page);
  const send=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([id,x,y])=>({id,x,y}))});
  const frames=count=>page.evaluate(n=>{for(let i=0;i<n;i++)focusControlsFrame();return focusControlsState();},count);
  await send('touchStart',[1,jx,jy]);await send('touchMove',[1,jx+7,jy]);
  assert.equal((await page.evaluate(()=>focusControlsState())).armed,false);
  const moving=await frames(3);
  assert.ok(moving.x>start.x);assert.equal(moving.target,start.target);
  await send('touchStart',[1,jx+7,jy],[2,ax,ay]);
  const held=await frames(4);
  assert.equal(held.held,true);assert.equal(held.armed,false);
  await page.evaluate(()=>{__VEILWARDS_DEV__.read().squads[0].attack=0;});
  const committed=await frames(1);
  assert.equal(committed.hits,1);assert.equal(committed.busy,.34);
  assert.deepEqual([committed.x,committed.z],[held.x,held.z]);
  await send('touchMove',[1,jx-7,jy],[2,ax,ay]);
  const still=await frames(6);
  assert.deepEqual([still.x,still.z],[held.x,held.z]);
  const resumed=await frames(1);
  assert.ok(resumed.x<held.x);assert.ok(resumed.attack>1.5);assert.equal(resumed.hits,1);
  await send('touchCancel');
  const released=await frames(1);
  assert.equal(released.held,false);assert.equal(released.armed,false);
 }finally{await page.close();}
});

test('Hero Focus preparation is rendered within one frame and uses the original impact clock',async t=>{
 const clock='scheduleFrame();\n})();';
 const instrumented=solo.replace(clock,`
let castProbe;
window.prepareCastProbe=busy=>{
 startTrainingGround();shadowsEnabled=false;updateShadowToggle();
 recruit(0,'lone','vanguard',{position:{x:8,z:6},select:true});
 spawn({kind:'brute',position:{x:8,z:7},trainingDummy:true});
 state.squads[0].attack=100;state.squads[0].ordinaryBusyRemaining=busy;
 state.squads[0].attackPulse=busy;
 castProbe={};window.castProbe=castProbe;
};
window.addEventListener('keydown',event=>{
 if(event.key==='q'||event.key==='e'){
  castProbe.input=performance.now();
 }
},true);
const observedSkill=skill;
skill=(id,...args)=>{
 const s=state.squads[id],queued=s.skillRequested,cast=s.skillCast;
 const result=observedSkill(id,...args);
 if(castProbe?.input!==undefined&&(s.skillRequested!==queued||s.skillCast!==cast)){
  castProbe.accepted??=performance.now();
 }
 return result;
};
const observedStart=phase2StartLoneSkill;
phase2StartLoneSkill=(...args)=>{
 const started=observedStart(...args);
 if(started){
  castProbe.active=performance.now();castProbe.activeGame=state.time;
 }
 return started;
};
const observedImpact=phase2ResolveLoneSpin;
phase2ResolveLoneSpin=(s,cast,bonus)=>{
 const result=observedImpact(s,cast,bonus);
 if(!bonus){castProbe.impact=performance.now();castProbe.impactGame=state.time;}
 return result;
};
const observedDraw=draw;
draw=(shape,...args)=>{
 const result=observedDraw(shape,...args);
 if(shape.appearanceEquipment&&shape.id.includes(':sword:')&&Math.abs(args[11])>.02){
  castProbe.visible??=performance.now();
 }
 return result;
};
`+clock);
 assert.notEqual(instrumented,solo);
 const page=await browser.newPage({viewport:{width:720,height:480},ignoreHTTPSErrors:true});
 try{
  await openGame(page,instrumented);
  for(const [key,windup,busy] of [['q',370,0],['e',420,0],['q',370,.34]]){
   await page.evaluate(delay=>{prepareCastProbe(delay);stepFrame(1000/60);},busy);
   // Reset the fixture commitment after the setup frame, then use the real key handlers.
   await page.evaluate(delay=>{
    __VEILWARDS_DEV__.read().squads[0].ordinaryBusyRemaining=delay;
    __VEILWARDS_DEV__.read().squads[0].attackPulse=delay;
   },busy);
   await page.keyboard.press('f');
   await page.keyboard.press(key);
   const result=await page.evaluate(()=>{
    for(let i=0;i<65&&castProbe.impact===undefined;i++)stepFrame(1000/60);
    return castProbe;
   });
   const timings={
    inputToAcceptance:result.accepted-result.input,
    acceptanceToActive:result.active-result.accepted,
    activeToFirstRenderedPose:result.visible-result.active,
    firstRenderedPoseToImpact:result.impact-result.visible,
    activeToImpactSimulation:(result.impactGame-result.activeGame)*1000
   };
   t.diagnostic(JSON.stringify({key,busy,...timings}));
   assert.ok(timings.inputToAcceptance>=0&&timings.inputToAcceptance<1);
   assert.ok(busy?timings.acceptanceToActive>=busy*1000:timings.acceptanceToActive===0);
   assert.ok(timings.activeToFirstRenderedPose>=0&&timings.activeToFirstRenderedPose<17);
   assert.ok(timings.firstRenderedPoseToImpact>=windup-17&&timings.firstRenderedPoseToImpact<windup+17);
   assert.ok(timings.activeToImpactSimulation>=windup-1e-7&&timings.activeToImpactSimulation<windup+17);
  }
 }finally{await page.close();}
});

for(const [name,fault,offscreen,reference=false] of [
 ['normal outline and benchmark stop',null,false],
 ['mask render exception','mask',false],
 ['composite render exception','composite',false],
 ['mask render exception with a cube-face target','mask',true],
 ['composite render exception during Reference capture','composite',false,true]
]){
 test(name,async t=>{
  const result=await exerciseOutline(fault,offscreen,reference);
  const {backend,initial,baseline,selective,faultPasses,afterRun,recovery,report}=result;
  t.diagnostic(backend);
  assert.match(backend,/SwiftShader/i);
  assert.equal(result.capturePhase,'capture');
  assert.equal(result.caught,!!fault,'the original exception must propagate');
  const status=fault?(reference?'render-failed':'diagnostic-failed'):'stopped';
  assert.equal(result.phase,status);
  assert.equal(report.status,status);
  assert.ok(report.endedUtc);
  assert.equal(report.captures.length,1);
  assert.equal(report.captures[0].status,status);
  assert.equal(result.shadowHookInstalled,true);
  assert.equal(result.shadowHookRestored,true);
  assert.equal(result.queryActive,false);
  assert.deepEqual(afterRun,initial,'restore renderer state before the frame handler returns');
  assert.equal(result.glError,0,'WebGL error');

  for(const passes of [baseline,selective,recovery]){
   assert.deepEqual(passes.map(entry=>entry.pass),['battlefield','mask','composite']);
   const [main,mask,composite]=passes;
   assert.deepEqual(main.state,initial,'the battlefield starts on its intended framebuffer');
   assert.equal(mask.state.target,false);
   assert.equal(mask.state.framebuffer,false);
   assert.deepEqual(composite.state,{...initial,clearing:[false,...initial.clearing.slice(1)]});
   assert.ok(passes.every(entry=>entry.calls>0),'all passes issue real WebGL draws');
   if(!offscreen)assert.notEqual(main.hash,composite.hash,'the outline changes the battlefield pixels');
  }
  if(fault){
   assert.deepEqual(faultPasses.map(entry=>entry.pass),fault==='mask'?['battlefield','mask']:['battlefield','mask','composite']);
   assert.ok(faultPasses.at(-1).calls>0,'the failing pass issued real WebGL draws');
  }

  const local=baseline[0],capture=selective[0],restored=recovery[0];
  const [fast,full]=reference?[local,capture]:[capture,local];
  assert.ok(fast.receivers.length>0&&fast.receivers.length<full.receivers.length);
  assert.ok(fast.receivers.every(id=>full.receivers.includes(id)));
  assert.deepEqual(capture.casters,local.casters);
  assert.equal(capture.sphereCasters,local.sphereCasters);
  assert.deepEqual(restored.receivers,local.receivers);
  assert.deepEqual(restored.casters,local.casters);
  assert.equal(restored.sphereCasters,local.sphereCasters);
  const stats=report.captures[0].renderer;
  if(reference)assert.ok(stats.activeFigureSphereReceiverOverlays.min>0);
  else assert.equal(stats.activeFigureSphereReceiverOverlays.max,0);
  assert.ok(stats.activeFigureSphereCasters.min>0);
  assert.equal(stats.activeFigureSphereInstances.min,reference?0:stats.activeFigureSphereCasters.min);
  assert.ok(stats.outlineMaskCalls.min>0&&stats.outlineCompositeCalls.min>0);
  if(!offscreen){
   assert.deepEqual(recovery.map(entry=>entry.hash),baseline.map(entry=>entry.hash),'recovery reproduces the normal frame');
   t.diagnostic(`Canvas hashes ${baseline[0].hash} before outline, ${baseline[2].hash} after outline`);
  }
 });
}
