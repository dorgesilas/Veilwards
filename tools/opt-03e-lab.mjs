import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';

const [baselineDir,candidateDir,output,...labels]=process.argv.slice(2);
if(!baselineDir||!candidateDir||!output){
 throw Error('Usage: node tools/opt-03e-lab.mjs BASELINE_DIR CANDIDATE_DIR OUTPUT_DIR [CASE ...]');
}
const require=createRequire(import.meta.url);
const {chromium}=require('playwright-core');
const threeDirectory=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
const buildName='Veilwards_opt-02c_Solo.html';
const url='http://veilwards.test/';
const defaults={sphereMode:'fast',sphereReceivers:'selective',terrainMode:'batched',
 figureSilhouetteMode:'instanced',renderResolution:'auto',renderVariant:'reference'};
const scenarios=[60,75,90,120,144,165].map(hz=>({hz,label:`${hz}hz-fast`,options:defaults}));
scenarios.push(
 {hz:75,label:'75hz-full-pooled',options:{...defaults,sphereMode:'full',sphereReceivers:'full',
  terrainMode:'pooled',figureSilhouetteMode:'pooled',renderResolution:'balanced'}},
 {hz:75,label:'75hz-framebuffer-75',options:{...defaults,renderResolution:'balanced',renderVariant:'framebuffer-75'}}
);
for(const label of labels)assert.ok(scenarios.some(scenario=>scenario.label===label),'Unknown case: '+label);
const selectedScenarios=labels.length?scenarios.filter(scenario=>labels.includes(scenario.label)):scenarios;
const sources=await Promise.all([baselineDir,candidateDir].map(path=>readFile(join(path,'dist',buildName),'utf8')));
const serve=source=>{
 const game=source.replaceAll('Math.random','seededGameRandom').replace("(()=>{'use strict';",`(()=>{'use strict';
let seed=593548;
function seededGameRandom(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;}`);
 const entry=/((?:requestAnimationFrame\(frame\)|scheduleFrame\(\));\n\}\)\(\);)/;
 const instrumented=game.replace(entry,'Object.assign(BENCHMARK_PRESETS.quick,{warmupMs:0,durationMs:334});\n$1');
 assert.notEqual(instrumented,game);
 return instrumented;
};
const html=sources.map(serve);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});

async function collect(context,source,{hz,options}){
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(String(error)));
 try{
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:source}));
  await page.addInitScript(()=>{
   let now=0;
   const callbacks=[];
   performance.now=()=>now;
   requestAnimationFrame=callback=>callbacks.push(callback);
   window.stepAt=timestamp=>{
    if(callbacks.length!==1)throw Error('Expected one callback, got '+callbacks.length);
    now=timestamp;
    callbacks.shift()(timestamp);
   };
  });
  await page.goto(url);
  await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__,null,{polling:50,timeout:15000});
  const result=await page.evaluate(({hz,options})=>{
   const dev=window.__VEILWARDS_DEV__,{benchmark,rendererInstance:renderer}=dev;
   const renders=[];
   const sceneRender=renderer.render;
   renderer.render=function(scene,...args){
    if(scene===dev.scene)renders.push(performance.now());
    return sceneRender.call(this,scene,...args);
   };
   benchmark.start({scenario:'training-200-active',shadows:'on',...options});
   dev.select(dev.read().squads[0].id);
   const start=100;
   stepAt(start);
   renders.length=0;
   for(let i=1;i<=hz/3;i++)stepAt(start+i*1000/hz);
   // End both captures at the same callback and take one shared-time picture.
   const capturedRenders=renders.slice();
   stepAt(start+1000/3+50);
   const checkpointAt=performance.now();
   if(renders.at(-1)!==checkpointAt)throw Error('Checkpoint must be rendered');
   const state=dev.read(),gl=renderer.getContext();
   const rgba=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
   gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
   return {report:JSON.parse(benchmark.exportJson()),state:JSON.stringify(state),capturedRenders,checkpointAt,
    rgba:rgba.toBase64(),png:renderer.domElement.toDataURL().split(',')[1],
    width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,glError:gl.getError(),
    calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
  },{hz,options});
  assert.deepEqual(errors,[]);
  assert.equal(result.glError,0);
  assert.equal(result.report.status,'complete');
  assert.equal(result.report.captures.length,1);
  return result;
 }finally{await page.close();}
}

function pixelDifferences(a,b){
 const before=Buffer.from(a,'base64'),after=Buffer.from(b,'base64');
 assert.equal(before.length,after.length);
 let changed=0,maxChannelDelta=0;
 for(let i=0;i<before.length;i+=4){
  let delta=0;
  for(let channel=0;channel<4;channel++)delta=Math.max(delta,Math.abs(before[i+channel]-after[i+channel]));
  if(delta)changed++;
  maxChannelDelta=Math.max(maxChannelDelta,delta);
 }
 return {changed,maxChannelDelta};
}

function intervalSummary(timestamps){
 const gaps=timestamps.slice(1).map((time,i)=>Math.fround(time-timestamps[i])).sort((a,b)=>a-b);
 const midpoint=Math.floor(gaps.length/2),round=value=>Math.round(value*1000)/1000;
 return {median:round(gaps.length%2?gaps[midpoint]:(gaps[midpoint-1]+gaps[midpoint])/2),
  p95:round(gaps[Math.ceil(gaps.length*.95)-1]),p99:round(gaps[Math.ceil(gaps.length*.99)-1])};
}

await mkdir(output,{recursive:true});
const summary=[];
try{
 const context=await browser.newContext({viewport:{width:640,height:400},deviceScaleFactor:1});
 await context.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
  const name=route.request().url().split('/').at(-1);
  await route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(join(threeDirectory,name))});
 });
 for(const scenario of selectedScenarios){
  const {hz,label,options}=scenario;
  const baseline=await collect(context,html[0],scenario);
  const candidate=await collect(context,html[1],scenario);
  const before=baseline.report.captures[0],after=candidate.report.captures[0];
  assert.deepEqual(after.settings,before.settings,label);
  for(const key of ['sphereMode','terrainMode','figureSilhouetteMode','renderResolution'])
   assert.equal(after.settings[key],options[key],label);
  assert.equal(after.settings.receiverPolicy,options.sphereReceivers,label);
  assert.equal(after.settings.renderPixelRatio,options.renderVariant==='framebuffer-75'?1.2*.75:options.renderResolution==='balanced'?1.2:1,label);
  assert.equal(after.shadowCondition,true,label);
  assert.deepEqual(after.animationCallbacks,before.animationCallbacks,label);
  assert.deepEqual(after.simulationProgress,before.simulationProgress,label);
  assert.deepEqual(after.populationTrajectory,before.populationTrajectory,label);
  assert.equal(baseline.state===candidate.state,true,`${label} serialized game state diverged`);
  assert.equal(after.populationTrajectory[0].characterFigures,200,label);
  assert.equal(after.animationCallbacks.events,hz/3,label);
  assert.equal(before.gameRenderSubmissions.events,Math.floor(hz/3/(Math.floor(14*hz/1000)+1)),label);
  assert.equal(after.gameRenderSubmissions.events,20,label);
  for(const {report,capturedRenders} of [baseline,candidate]){
   const capture=report.captures[0];
   assert.equal(capture.gameRenderSubmissions.events,capturedRenders.length,label);
   assert.deepEqual(capture.gameRenderSubmissions.intervalMs,intervalSummary(capturedRenders),label);
   assert.equal(capture.renderer.calls.samples,capture.gameRenderSubmissions.events,label);
   assert.ok(capture.renderer.calls.min>0,label);
  }
  assert.equal(candidate.calls,baseline.calls,label);
  assert.equal(candidate.triangles,baseline.triangles,label);
  const pixels=pixelDifferences(baseline.rgba,candidate.rgba);
  assert.equal(pixels.changed,0,label);
  assert.equal(candidate.checkpointAt,baseline.checkpointAt,label);
  summary.push({...scenario,callbacks:after.animationCallbacks.events,
   baseline:before.gameRenderSubmissions,candidate:after.gameRenderSubmissions,
   simulation:after.simulationProgress,stateSha256:createHash('sha256').update(candidate.state).digest('hex'),
   checkpoint:{atMs:candidate.checkpointAt,width:candidate.width,height:candidate.height,drawCalls:candidate.calls,triangles:candidate.triangles,...pixels}});
  for(const [side,result] of [['baseline',baseline],['candidate',candidate]]){
   await writeFile(join(output,`${label}-${side}.json`),JSON.stringify(result.report,null,2)+'\n');
   await writeFile(join(output,`${label}-${side}.png`),Buffer.from(result.png,'base64'));
  }
  await writeFile(join(output,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  console.log(`${label}: ${after.animationCallbacks.events} callbacks, ${before.gameRenderSubmissions.events} → ${after.gameRenderSubmissions.events} renders, ${pixels.changed} pixels differ`);
 }
}finally{await browser.close();}
