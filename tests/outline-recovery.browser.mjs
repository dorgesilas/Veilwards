import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {after, before, test} from 'node:test';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const solo=await readFile(new URL('../dist/Veilwards_opt-02b_Solo.html',import.meta.url),'utf8');
const url='http://veilwards.test/';
let browser;

before(async()=>{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
});
after(()=>browser?.close());

async function exerciseOutline(fault,offscreen){
 const page=await browser.newPage({viewport:{width:640,height:360},ignoreHTTPSErrors:true});
 try{
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:solo}));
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
  });
  await page.goto(url);
  await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__,null,{polling:50,timeout:15000});
  return await page.evaluate(async({fault,offscreen})=>{
   const {Color,WebGLCubeRenderTarget}=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
   const dev=window.__VEILWARDS_DEV__,{benchmark,rendererInstance:renderer}=dev;
   const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
   const backend=gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
   const scenario='training-50-idle',variant='figure-sphere-receivers-off';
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
     entry.casters=meshes.filter(mesh=>mesh.castShadow).map(mesh=>mesh.id);
     entry.receivers=meshes.filter(mesh=>mesh.userData.shadowReceiver?.visible).map(mesh=>mesh.id);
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
  },{fault,offscreen});
 }finally{await page.close();}
}

for(const [name,fault,offscreen] of [
 ['normal outline and benchmark stop',null,false],
 ['mask render exception','mask',false],
 ['composite render exception','composite',false],
 ['mask render exception with a cube-face target','mask',true]
]){
 test(name,async t=>{
  const result=await exerciseOutline(fault,offscreen);
  const {backend,initial,baseline,selective,faultPasses,afterRun,recovery,report}=result;
  t.diagnostic(backend);
  assert.match(backend,/SwiftShader/i);
  assert.equal(result.capturePhase,'capture');
  assert.equal(result.caught,!!fault,'the original exception must propagate');
  const status=fault?'diagnostic-failed':'stopped';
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

  const [normal]=baseline,[suppressed]=selective,[restored]=recovery;
  assert.ok(suppressed.receivers.length>0&&suppressed.receivers.length<normal.receivers.length);
  assert.ok(suppressed.receivers.every(id=>normal.receivers.includes(id)));
  assert.deepEqual(suppressed.casters,normal.casters);
  assert.deepEqual(restored.receivers,normal.receivers);
  assert.deepEqual(restored.casters,normal.casters);
  const stats=report.captures[0].renderer;
  assert.equal(stats.activeFigureSphereReceiverOverlays.max,0);
  assert.ok(stats.activeFigureSphereCasters.min>0);
  assert.ok(stats.outlineMaskCalls.min>0&&stats.outlineCompositeCalls.min>0);
  if(!offscreen){
   assert.deepEqual(recovery.map(entry=>entry.hash),baseline.map(entry=>entry.hash),'recovery reproduces the normal frame');
   t.diagnostic(`Canvas hashes ${baseline[0].hash} before outline, ${baseline[2].hash} after outline`);
  }
 });
}
