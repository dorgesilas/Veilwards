import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {buildName,chromium,launchOptions,openFixture} from './silhouette-fixture.mjs';

const build=await readFile(new URL('../dist/'+buildName,import.meta.url),'utf8');
const html=build.replace('requestAnimationFrame(frame);\n})();',`
 window.resolutionProbe={
  sample(){
   const s=state.squads[0];
   const p=project(s.x,terrain(s.x,s.z)+.3,s.z),o=selectedOutlineMaterial.uniforms.uTexel.value;
   return {css:[canvas.clientWidth,canvas.clientHeight],buffer:[canvas.width,canvas.height],fx:[fxLayer.width,fxLayer.height],
    ratio:renderer.getPixelRatio(),shadow:sun.shadow.mapSize.toArray(),project:p,tile:pickTile(p),ground:cameraScreenGround(p),
    mask:[selectedOutlineMaskTarget.width,selectedOutlineMaskTarget.height],outline:[o.x,o.y],parts:selectedOutlineParts,
    calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
  },
  steadiness(){
   const old=renderer.setDrawingBufferSize;let writes=0;
   renderer.setDrawingBufferSize=function(...args){writes++;return old.apply(this,args);};
   try{stepFrame();stepFrame();return writes;}finally{renderer.setDrawingBufferSize=old;}
  },
  pan(){panCameraPixels({x:290,y:160},{x:304,y:168});},
  pick(type){
   const s=state.squads[0],offset=formationLayout(s).soldiers[0];
   const p=project(s.x+offset[0],terrain(s.x,s.z)+.32,s.z+offset[1]),rect=canvas.getBoundingClientRect();
   replaceViewerSelection([]);
   for(const e of ['pointerdown','pointerup'])canvas.dispatchEvent(new PointerEvent(e,{
    clientX:rect.left+p.x,clientY:rect.top+p.y,pointerId:4,pointerType:type,bubbles:true,button:0
   }));
   return selected===s.id;
  }
 };
requestAnimationFrame(frame);
})();`);
const modes=[['auto',null],['high',1.6],['balanced-high',1.4],['balanced',1.2],['performance',1]];
const setMode=(page,mode)=>page.evaluate(mode=>{
 document.getElementById('graphicsSettings0').click();
 const select=document.getElementById('renderResolution');
 select.value=mode;select.dispatchEvent(new Event('change'));
 document.getElementById('graphicsDialog').close();
},mode);

test('fixed ratios resize only WebGL and keep desktop and mobile input and projection aligned',async()=>{
 const browser=await chromium.launch(launchOptions);
 try{
  for(const dpr of [1,2.75]){
   const context=await browser.newContext({viewport:{width:672,height:396},deviceScaleFactor:dpr,
    isMobile:dpr>1,hasTouch:dpr>1});
   const page=await context.newPage();
   await openFixture(page,html);
   await page.evaluate(()=>{
    silhouetteLab.start('training-50-idle',false,'instanced');window.__VEILWARDS_DEV__.benchmark.stop();
    window.__VEILWARDS_DEV__.read().paused=true;stepFrame();
    document.getElementById('cameraRotate').click();document.getElementById('cameraIn').click();resolutionProbe.pan();
    stepFrame();
   });
   const auto=await page.evaluate(()=>resolutionProbe.sample());
   assert.equal(auto.ratio,Math.min(dpr,1.6));assert.ok(auto.parts>0);
   for(const [mode,fixed] of modes){
    await setMode(page,mode);
    const immediate=await page.evaluate(()=>resolutionProbe.sample());
    const ratio=fixed??Math.min(dpr,1.6);
    assert.equal(immediate.ratio,ratio);
    assert.deepEqual(immediate.buffer,auto.css.map(v=>Math.floor(v*ratio)));
    assert.equal(await page.evaluate(()=>resolutionProbe.steadiness()),0);
    const result=await page.evaluate(()=>resolutionProbe.sample());
    for(const key of ['css','fx','shadow','project','tile','ground','outline','parts','calls','triangles'])
     assert.deepEqual(result[key],auto[key],key);
    assert.deepEqual(result.mask,result.buffer.map(v=>Math.ceil(v*(dpr>1?.7:.85))));
    assert.ok(await page.evaluate(type=>resolutionProbe.pick(type),dpr>1?'touch':'mouse'));
   }
   await page.setViewportSize({width:396,height:672});
   await page.evaluate(()=>stepFrame());
   const rotated=await page.evaluate(()=>resolutionProbe.sample());
   assert.deepEqual(rotated.buffer,rotated.css);
   assert.deepEqual(rotated.fx,rotated.css.map(v=>Math.round(v*Math.min(dpr,1.6))));
   await page.evaluate(()=>{document.getElementById('resetBtn').click();document.getElementById('startTraining').click();stepFrame();});
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.rendererInstance.getPixelRatio()),1);
   const reload=await context.newPage();
   await openFixture(reload,html);
   assert.equal(await reload.evaluate(()=>window.__VEILWARDS_DEV__.rendererInstance.getPixelRatio()),1);
   await context.close();
  }
 }finally{await browser.close();}
});

test('invalid and unavailable preferences fall back, while Lab restores player settings',async()=>{
 const browser=await chromium.launch(launchOptions);
 try{
  const context=await browser.newContext({viewport:{width:480,height:270},deviceScaleFactor:2});
  for(const unavailable of [false,true]){
   const page=await context.newPage();
   await page.addInitScript(unavailable=>{
    if(unavailable)Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled');}});
    else localStorage.setItem('veilwards.renderResolution','constructor');
   },unavailable);
   await openFixture(page,html);
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.rendererInstance.getPixelRatio()),1.6);
   await page.evaluate(()=>document.getElementById('startTraining').click());
   await setMode(page,'balanced-high');
   const rows=await page.evaluate(()=>{
    const {benchmark,rendererInstance:r}=window.__VEILWARDS_DEV__,pref=[];
    for(const [status,variant] of [['stop','framebuffer-75'],['complete','reference'],['lost','framebuffer-75'],['interrupted','reference']]){
     benchmark.start({renderResolution:'balanced',renderVariant:variant,shadows:'on'});
     stepFrame(10020); stepFrame();
     const during=r.getPixelRatio();
     if(status==='complete')stepFrame(30000);
     else if(status==='lost')document.getElementById('scene').dispatchEvent(new Event('webglcontextlost'));
     else if(status==='interrupted'){document.getElementById('resetBtn').click();stepFrame();}
     else benchmark.stop();
     const {captures:[c]}=JSON.parse(benchmark.exportJson());
     pref.push([during,r.getPixelRatio(),c.settings.renderResolution,c.settings.renderPixelRatio]);
    }
    return pref;
   });
   assert.deepEqual(rows,[[.9,1.4,'balanced',.9],[1.2,1.4,'balanced',1.2],[.9,1.4,'balanced',.9],[1.2,1.4,'balanced',1.2]]
    .map(r=>r.map(x=>x===.9?1.2*.75:x)));
   await page.close();
  }
 }finally{await browser.close();}
});

test('Stop completes independent cleanup when player framebuffer restoration throws',async t=>{
 const browser=await chromium.launch(launchOptions);
 try{
  const page=await browser.newPage({viewport:{width:480,height:270},deviceScaleFactor:2.75,isMobile:true,hasTouch:true});
  await openFixture(page,html);
  await page.evaluate(()=>document.getElementById('startTraining').click());
  await setMode(page,'balanced-high');
  const result=await page.evaluate(()=>{
   const {benchmark,rendererInstance:renderer,setShadows,shadowsEnabled,scene}=window.__VEILWARDS_DEV__;
   const get=id=>document.getElementById(id);
   const canvas=get('scene');
   const mapSize=()=>scene.children.find(obj=>obj.isDirectionalLight&&obj.shadow.mapSize.x>=512&&obj.shadow.camera.left<0&&obj.position.y===15).shadow.mapSize.toArray();
   const listeners=new Map();
   for(const [target,type] of [[document,'visibilitychange'],[canvas,'webglcontextlost']]){
    const add=target.addEventListener,remove=target.removeEventListener,active=new Set();
    listeners.set(type,active);
    target.addEventListener=function(name,fn,...args){if(name===type)active.add(fn);return add.call(this,name,fn,...args);};
    target.removeEventListener=function(name,fn,...args){if(name===type)active.delete(fn);return remove.call(this,name,fn,...args);};
   }
   setShadows(false);
   benchmark.open();
   get('benchmarkResolution').value='performance';
   get('benchmarkRenderVariant').value='shadow-map-half';
   get('benchmarkRenderVariant').dispatchEvent(new Event('change'));
   get('benchmarkStart').click();
   stepFrame(10020);stepFrame();
   const during={ratio:renderer.getPixelRatio(),shadows:shadowsEnabled(),map:mapSize(),phase:benchmark.status().phase,
    listeners:[...listeners.values()].map(set=>set.size)};
   let injected=0;
   const previous=renderer.setDrawingBufferSize;
   renderer.setDrawingBufferSize=function(...args){
    renderer.setDrawingBufferSize=previous;injected++;
    throw new Error('injected framebuffer restoration failure');
   };
   get('benchmarkStop').click();
   const report=JSON.parse(benchmark.exportJson());
   const stopped={ratio:renderer.getPixelRatio(),shadows:shadowsEnabled(),map:mapSize(),status:report.status,
    endedUtc:!!report.endedUtc,startEnabled:!get('benchmarkStart').disabled,listeners:[...listeners.values()].map(set=>set.size),
    cleanupErrors:report.cleanupErrors,panel:get('benchmarkProgress').textContent};
   stepFrame();
   const recoveredRatio=renderer.getPixelRatio();
   benchmark.start({scenario:'training-50-idle',shadows:'off'});
   stepFrame(10020);stepFrame();stepFrame(30000);
   const next={status:benchmark.status().phase,ratio:renderer.getPixelRatio(),shadows:shadowsEnabled(),
    listeners:[...listeners.values()].map(set=>set.size)};
   return {during,stopped,recoveredRatio,injected,next};
  });
  t.diagnostic(JSON.stringify(result));
  assert.deepEqual(result.during,{ratio:1,shadows:true,map:[512,512],phase:'capture',listeners:[1,1]});
  assert.equal(result.injected,1);
  assert.deepEqual(result.stopped.map,[1024,1024]);
  assert.equal(result.stopped.shadows,false);
  assert.equal(result.stopped.status,'cleanup-failed');
  assert.equal(result.stopped.endedUtc,true);
  assert.equal(result.stopped.startEnabled,true);
  assert.deepEqual(result.stopped.listeners,[0,0]);
  assert.match(result.stopped.cleanupErrors.join(' '),/injected framebuffer restoration failure/);
  assert.match(result.stopped.panel,/injected framebuffer restoration failure/);
  assert.equal(result.recoveredRatio,1.4);
  assert.deepEqual(result.next,{status:'complete',ratio:1.4,shadows:false,listeners:[0,0]});
 }finally{await browser.close();}
});
