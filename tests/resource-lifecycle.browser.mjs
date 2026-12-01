import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {after,before,test} from 'node:test';
import {buildName,chromium,fixtureBoot,launchOptions,openFixture} from './silhouette-fixture.mjs';

const baseline=process.env.REL03_BASELINE_DIST;
const source=await readFile(baseline?join(baseline,'Veilwards_v4.48_Solo.html'):new URL('../dist/'+buildName,import.meta.url),'utf8');
const end=fixtureBoot(source)+'\n})();';
const html=source.replace(end,`
 const lifecycleDisposals={};
 let detachedTrigger,detachedChoice;
 const lifeGL=renderer.getContext();
 function lifeEvent(type){
  return new Promise((resolve,reject)=>{
   const name='webglcontext'+type;
   const done=()=>{clearTimeout(timeout);resolve();};
   const timeout=setTimeout(()=>{canvas.removeEventListener(name,done);reject(Error('Missing '+name));},5000);
   canvas.addEventListener(name,done,{once:true});
  });
 }
 function lifeResources(){
  return {geometry:cube.geometry,baked:paintedUnitGeometryCache.values().next().value,
   material:paintedVertexMaterial('#ffffff'),glow:crystalGlow.material.map,
   shadow:sun.shadow.map,mask:selectedOutlineMaskTarget,sphere:figureSphereBatches.values().next().value,
   silhouette:figureSilhouetteBatches.values().next().value,terrain:scene.children.find(obj=>obj.isInstancedMesh&&obj.geometry===cube.geometry)};
 }
 function lifePointer(node,type,id=1){
  const box=node.getBoundingClientRect();
  node.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,pointerId:id,
   clientX:node===canvas?50:box.x+box.width/2,clientY:node===canvas?75:box.y+box.height/2,pointerType:'mouse'}));
 }
 window.lifecycleProbe={
  solo(){
   startSoloWithAI(benchmarkDraftRandom());
   if(!draftPick(0,'hero'))throw Error('Missing fixture hero');
   makeCards();
   setSelected(0);
  },
  training(n){benchmarkPrepareTraining(BENCHMARK_SCENARIOS['training-'+n+'-active']);},
  menu(){$('resetBtn').click();},
  selection(on){if(on)setSelected(0);else replaceViewerSelection([]);},
  resolution(mode){renderResolutionPreference=mode;resize();},
  hold(open=false){
   const trigger=$('card-0').querySelector('.currentForm');
   lifePointer(canvas,'down',2);
   lifePointer(trigger,'down');
   if(open){
    openPopup();
   }
   detachedTrigger=trigger;detachedChoice=popup.querySelector('button[data-val="spear"]');
  },
  staleEvents(){
   lifePointer(detachedTrigger,'up');lifePointer(detachedTrigger,'cancel');lifePointer(canvas,'up',2);
   detachedChoice?.click();
  },
  currentHold(){lifePointer($('card-0').querySelector('.currentForm'),'down');},
  releaseCurrentHold(){lifePointer($('card-0').querySelector('.currentForm'),'up');},
  inputs(){
   return {phase:state.phase,formation:state.squads[0]?.formation??null,popup:!popup.hidden,hold:!!hold,
    timer:!!hold?.timer,pointers:activeCanvasPointers.size,gesture:!!cameraGesture};
  },
  observeDisposals(){
   for(const [name,resource] of Object.entries(lifeResources())){
    if(!resource)throw Error('Missing render resource '+name);
    lifecycleDisposals[name]=0;
    // Leave the renderer listener counts unchanged by accounting for this test listener.
    const count=()=>lifecycleDisposals[name]++;
    resource.addEventListener('dispose',count);
   }
  },
  async lose(){
   const event=lifeEvent('lost');
   const ext=lifeGL.getExtension('WEBGL_lose_context');
   if(!ext)throw Error('Missing WEBGL_lose_context');
   window.lifecycleExt=ext;ext.loseContext();await event;
  },
  async restore(){
   const event=lifeEvent('restored');
   await new Promise(resolve=>setTimeout(resolve,80));
   window.lifecycleExt.restoreContext();await event;
  },
  failRestoredScene(){
   const original=renderer.render;
   renderer.render=function(s,...args){
    if(s===scene){renderer.render=original;throw Error('injected first restored scene failure');}
    return original.call(this,s,...args);
   };
  },
  failRestoredFramebuffer(){
   const original=lifeGL.checkFramebufferStatus;
   lifeGL.checkFramebufferStatus=function(...args){
    lifeGL.checkFramebufferStatus=original;
    return lifeGL.FRAMEBUFFER_INCOMPLETE_ATTACHMENT;
   };
  },
  read({pixels=false,gl=true}={}){
   let hash;
   if(pixels){
    const data=new Uint8Array(lifeGL.drawingBufferWidth*lifeGL.drawingBufferHeight*4);
    lifeGL.readPixels(0,0,lifeGL.drawingBufferWidth,lifeGL.drawingBufferHeight,lifeGL.RGBA,lifeGL.UNSIGNED_BYTE,data);
    hash=2166136261;for(const byte of data)hash=Math.imul(hash^byte,16777619);hash>>>=0;
   }
   const count=pools=>[pools.size,[...pools.values()].reduce((n,pool)=>n+pool.length,0)];
   return {time:state.time,fatal:net.frameFatal,diagnostic:lastFrameFailure,dialog:$('frameFailureDialog').open,
    lost:lifeGL.isContextLost(),gl:gl?lifeGL.getError():null,depth:fixtureFrameDepth(),events:fixtureLifecycleListeners(),
    hash,draws:renderer.info.render.calls,
    triangles:renderer.info.render.triangles,dimensions:[lifeGL.drawingBufferWidth,lifeGL.drawingBufferHeight,renderer.getPixelRatio()],
    listeners:Object.fromEntries(Object.entries(lifeResources()).map(([key,res])=>[key,res?._listeners?.dispose?.length??0])),
    disposals:{...lifecycleDisposals},gpu:{...renderer.info.memory},target:renderer.getRenderTarget()?.uuid??null,
    shadows:renderer.shadowMap.enabled,shadowType:renderer.shadowMap.type,outline:selectedOutlineParts,
    caches:[materialCache.size,paintedVertexMaterialCache.size,paintedUnitGeometryCache.size],
    pools:[count(dynamicPools),count(paintedSpherePools),selectedOutlineMaskMeshes.length],
    instances:[figureSphereBatches.size,figureSphereInstanceCapacity,figureSilhouetteBatches.size,
     figureSilhouetteFrame.capacity,ordinaryTerrainFrame.capacity]};
  },
  pause(value){state.paused=value;},
  startLab(){benchmarkStart({scenario:'training-50-idle',renderResolution:'high',shadows:'on'});},
  report(){return {running:!!benchmarkRun,status:benchmarkReport?.status};},
 };
 `+end);

let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());

async function fixture(t,coarse=false){
 const page=await browser.newPage({viewport:{width:480,height:320},deviceScaleFactor:coarse?2.75:1,isMobile:coarse,hasTouch:coarse});
 t.after(()=>page.close());
 const errors=[],warnings=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',message=>{if(['warning','error'].includes(message.type()))warnings.push(message.text());});
 await page.addInitScript(()=>{
  let time=0;
  const frames=[];
  performance.now=()=>time;
  requestAnimationFrame=fn=>frames.push(fn);
  window.fixtureFrameDepth=()=>frames.length;
  window.stepFrame=(ms=20)=>{if(frames.length!==1)throw Error('Unexpected frame queue');time+=ms;frames.shift()(time);};
  const originalSet=setTimeout,originalClear=clearTimeout;
  const active=new Map(),retired=[];
  window.setTimeout=(fn,ms,...args)=>{
   if(ms!==350)return originalSet(fn,ms,...args);
   const id=originalSet(()=>{active.delete(id);fn(...args);},ms);
   active.set(id,()=>fn(...args));retired.push(()=>fn(...args));return id;
  };
  window.clearTimeout=id=>{active.delete(id);originalClear(id);};
  window.fixtureHoldTimers=()=>active.size;
  window.fireRetiredHoldTimers=()=>retired.splice(0).forEach(fn=>fn());
  const {addEventListener,removeEventListener}=EventTarget.prototype;
  const checked={webglcontextlost:new Set(),webglcontextrestored:new Set(),visibilitychange:new Set()};
  const listenSet=(target,type)=>target===document&&type==='visibilitychange'||target.id==='scene'&&type.startsWith('webglcontext')?checked[type]:null;
  EventTarget.prototype.addEventListener=function(type,fn,options){
   if(!options?.once)listenSet(this,type)?.add(fn);
   return addEventListener.call(this,type,fn,options);
  };
  EventTarget.prototype.removeEventListener=function(type,fn,options){
   listenSet(this,type)?.delete(fn);
   return removeEventListener.call(this,type,fn,options);
  };
  window.fixtureLifecycleListeners=()=>Object.fromEntries(Object.entries(checked).map(([key,set])=>[key,set.size]));
 });
 await openFixture(page,html,{fixed:false});
 return {page,errors,warnings};
}

for(const coarse of [false,true]){
 test('Real WebGL restoration preserves the selected instanced scene across repeated losses, '+(coarse?'coarse DPR':'desktop'),async t=>{
  const {page,errors,warnings}=await fixture(t,coarse);
  const {before,rows}=await page.evaluate(async()=>{
   lifecycleProbe.solo();lifecycleProbe.pause(true);
   stepFrame();stepFrame();
   const before=lifecycleProbe.read({pixels:true});
   lifecycleProbe.observeDisposals();
   const rows=[];
   for(let i=0;i<5;i++){
    const unpaused=i===4;
    if(unpaused)lifecycleProbe.pause(false);
    await lifecycleProbe.lose();
    stepFrame();
    const lost=lifecycleProbe.read({gl:false});
    lifecycleProbe.pause(true);
    await lifecycleProbe.restore();
    stepFrame();
    const restored=lifecycleProbe.read({pixels:true});
    rows.push({lost,restored});
   }
   return {before,rows};
  });
  const {before:stableBefore,first,rest}=await page.evaluate(()=>{
   stepFrame();const before=lifecycleProbe.read({pixels:true});
   lifecycleProbe.selection(false);stepFrame();const off=lifecycleProbe.read({pixels:true});
   lifecycleProbe.selection(true);stepFrame();const on=lifecycleProbe.read({pixels:true});
   return {before,first:off,rest:on};
  });
  t.diagnostic(JSON.stringify({before,rows,stableBefore,first,rest,errors,warnings},(key,value)=>key==='diagnostic'&&value===null?undefined:value));
  assert.equal(before.gl,0);
  assert.equal(before.shadows,true);
  assert.ok(before.outline>0);
  assert.ok(before.instances.every(n=>n>0));
  assert.ok(rows.at(-1).lost.time>before.time);
  const contextListeners=baseline?1:2;
  assert.deepEqual(before.events,{webglcontextlost:contextListeners,webglcontextrestored:contextListeners,visibilitychange:0});
  const observed=Object.fromEntries(Object.entries(before.listeners).map(([name,n])=>[name,n+1]));
  for(const [index,{lost,restored}] of rows.entries()){
   assert.equal(lost.lost,true);
   assert.equal(restored.lost,false);
   assert.equal(restored.gl,0);
   assert.equal(restored.target,null);
   assert.equal(restored.fatal,null);
   assert.equal(restored.depth,1);
   assert.deepEqual(restored.events,before.events);
   assert.equal(restored.draws,before.draws);
   assert.deepEqual(restored.dimensions,before.dimensions);
   assert.deepEqual(restored.instances,before.instances);
   assert.equal(restored.shadowType,before.shadowType);
   if(baseline){
    for(const name of ['geometry','shadow','mask','sphere'])
     assert.equal(restored.listeners[name],observed[name]+index+1,name);
   }else{
    assert.deepEqual(restored.listeners,observed);
    assert.ok(Object.values(restored.disposals).every(n=>n===index+1));
    assert.equal(lost.draws,index===0?before.draws:rows[index-1].restored.draws);
   }
   if(index<4)assert.equal(restored.hash,before.hash);
  }
  assert.equal(first.outline,0);
  assert.notEqual(first.hash,stableBefore.hash);
  assert.equal(rest.hash,stableBefore.hash);
  assert.deepEqual(errors,[]);
  assert.deepEqual(warnings,[]);
 });
}

test('Retired formation timers, popup callbacks and pointer events cannot affect replacement sessions',async t=>{
 const {page,errors}=await fixture(t);
 const result=await page.evaluate(()=>{
  lifecycleProbe.solo();lifecycleProbe.hold(true);
  const started={...lifecycleProbe.inputs(),timers:fixtureHoldTimers()};
  lifecycleProbe.menu();
  const menu={...lifecycleProbe.inputs(),timers:fixtureHoldTimers()};
  fireRetiredHoldTimers();
  const fired=lifecycleProbe.inputs();
  lifecycleProbe.solo();
  const replacement=lifecycleProbe.inputs();
  if(!lifecycleProbe.inputs().hold)lifecycleProbe.currentHold();
  lifecycleProbe.staleEvents();
  const stale=lifecycleProbe.inputs();
  lifecycleProbe.releaseCurrentHold();
  const released=lifecycleProbe.inputs();
  return {started,menu,fired,replacement,stale,released};
 });
 t.diagnostic(JSON.stringify({result,errors}));
 const {started,menu,fired,replacement,stale,released}=result;
 assert.equal(started.timers,baseline?1:0);
 assert.equal(started.pointers,1);
 assert.equal(menu.phase,'menu');
 if(baseline){
  assert.equal(menu.hold,true);
  assert.equal(menu.timers,1);
  assert.equal(fired.popup,true);
  assert.equal(replacement.hold,true);
  assert.notEqual(stale.formation,replacement.formation);
 }else{
  assert.deepEqual(menu,{phase:'menu',formation:null,popup:false,hold:false,timer:false,pointers:0,gesture:false,timers:0});
  assert.equal(fired.popup,false);
  assert.equal(replacement.hold,false);
  assert.equal(stale.hold,true);
  assert.equal(stale.popup,false);
  assert.equal(stale.formation,replacement.formation);
  assert.equal(released.hold,false);
  assert.equal(released.formation,'spear');
  assert.deepEqual(errors,[]);
 }
});

if(!baseline){
 for(const [inject,phase,message] of [
  ['failRestoredScene','main-scene','injected first restored scene failure'],
  ['failRestoredFramebuffer','context-restore','The first restored WebGL frame was invalid (WebGL error 0x0).']
 ]){
  test('Failed WebGL restoration stops the session and permits intentional recovery, '+phase,async t=>{
   const {page,errors}=await fixture(t);
   const stopped=await page.evaluate(async inject=>{
    lifecycleProbe.solo();stepFrame();lifecycleProbe.hold();
    await lifecycleProbe.lose();stepFrame();await lifecycleProbe.restore();
    lifecycleProbe[inject]();stepFrame();
    return {...lifecycleProbe.read(),inputs:lifecycleProbe.inputs(),timers:fixtureHoldTimers()};
   },inject);
   assert.equal(stopped.fatal,'renderer-state-failure');
   assert.equal(stopped.diagnostic.phase,phase);
   assert.equal(stopped.diagnostic.message,message);
   assert.equal(stopped.depth,0);
   assert.equal(stopped.dialog,true);
   assert.equal(stopped.inputs.hold,false);
   assert.equal(stopped.inputs.pointers,0);
   assert.equal(stopped.timers,0);
   await page.locator('#leaveFailedFrame').click();
   assert.equal(await page.evaluate(()=>lifecycleProbe.inputs().phase),'menu');
   const restarted=await page.evaluate(()=>{
    stepFrame();lifecycleProbe.solo();stepFrame();return lifecycleProbe.read({pixels:true});
   });
   assert.equal(restarted.fatal,null);
   assert.equal(restarted.depth,1);
   assert.equal(restarted.gl,0);
   assert.ok(restarted.time>0&&restarted.draws>0&&restarted.outline>0);
   assert.deepEqual(errors,[]);
  });
 }

 test('A context that stays lost reaches the existing failure controls and waits for a real restoration',async t=>{
  const {page,errors}=await fixture(t);
  const stopped=await page.evaluate(async()=>{
   lifecycleProbe.solo();stepFrame();await lifecycleProbe.lose();
   for(let i=0;i<40;i++)stepFrame(250);
   return lifecycleProbe.read({gl:false});
  });
  assert.equal(stopped.depth,0);
  assert.equal(stopped.dialog,true);
  assert.equal(stopped.fatal,'renderer-state-failure');
  assert.equal(stopped.diagnostic.message,'WebGL context restoration timed out.');
  await page.locator('#leaveFailedFrame').click();
  assert.equal(await page.evaluate(()=>lifecycleProbe.read({gl:false}).dialog),true);
  assert.equal(await page.locator('#reloadFailedFrame').isEnabled(),true);
  await page.evaluate(()=>lifecycleProbe.restore());
  await page.locator('#leaveFailedFrame').click();
  const resumed=await page.evaluate(()=>{
   stepFrame();return {...lifecycleProbe.read(),phase:lifecycleProbe.inputs().phase};
  });
  assert.equal(resumed.phase,'menu');
  assert.equal(resumed.fatal,null);
  assert.equal(resumed.depth,1);
  assert.equal(resumed.gl,0);
  assert.deepEqual(errors,[]);
 });
}

test('Repeated Training, Solo and Lab transitions preserve the resource plateau and viewer resolution',async t=>{
  const {page,errors,warnings}=await fixture(t);
  const result=await page.evaluate(async()=>{
   const rows=[];
   for(let i=0;i<8;i++){
    lifecycleProbe.training(i===0?200:100);lifecycleProbe.pause(true);
    lifecycleProbe.resolution(['high','balanced','performance'][i%3]);
    stepFrame();const training=lifecycleProbe.read();
    lifecycleProbe.menu();stepFrame();const menu=lifecycleProbe.read();
    lifecycleProbe.solo();stepFrame();const solo=lifecycleProbe.read();
    lifecycleProbe.menu();stepFrame();
    rows.push({training,menu,solo});
   }
   lifecycleProbe.resolution('balanced');
   lifecycleProbe.startLab();stepFrame();
   const lab=lifecycleProbe.read(),running=lifecycleProbe.report();
   await lifecycleProbe.lose();stepFrame();
   const lost=lifecycleProbe.report();
   lifecycleProbe.resolution('performance');
   await lifecycleProbe.restore();stepFrame();
   const restored=lifecycleProbe.read();
   lifecycleProbe.menu();stepFrame();
   return {rows,lab,running,lost,restored,menu:lifecycleProbe.inputs()};
  });
  const summarize=sample=>({depth:sample.depth,events:sample.events,gl:sample.gl,gpu:sample.gpu,caches:sample.caches,
   pools:sample.pools,instances:sample.instances,dimensions:sample.dimensions,listeners:sample.listeners});
  t.diagnostic(JSON.stringify({rows:result.rows.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,summarize(v)]))),
   lab:summarize(result.lab),restored:summarize(result.restored),errors,warnings}));
  for(const [index,row] of result.rows.entries()){
   for(const sample of Object.values(row)){
    assert.equal(sample.depth,1);
    assert.equal(sample.fatal,null);
    assert.equal(sample.gl,0);
    assert.equal(sample.target,null);
    assert.ok(Object.values(sample.listeners).every(n=>n<=1));
   }
   assert.equal(row.training.dimensions[2],[1.6,1.2,1][index%3]);
   assert.equal(row.menu.instances[2],0);
   assert.ok(row.solo.instances[2]>0&&row.training.instances[2]>0);
  }
  for(const phase of ['training','menu','solo']){
   const stable=s=>[s.gpu,s.caches,s.pools,s.instances];
   assert.deepEqual(stable(result.rows.at(-1)[phase]),stable(result.rows.at(-4)[phase]),phase);
  }
  assert.equal(result.running.running,true);
  assert.equal(result.lab.dimensions[2],1.6);
  assert.deepEqual(result.lab.events,{...result.rows.at(-1).solo.events,
   webglcontextlost:result.rows.at(-1).solo.events.webglcontextlost+1,visibilitychange:1});
  assert.deepEqual(result.lost,{running:false,status:'render-failed'});
  assert.equal(result.restored.dimensions[2],1);
  assert.deepEqual(result.restored.events,result.rows.at(-1).solo.events);
  assert.equal(result.restored.gl,0);
  assert.equal(result.restored.depth,1);
  assert.equal(result.menu.phase,'menu');
  assert.deepEqual(errors,[]);
  assert.deepEqual(warnings,[]);
});
