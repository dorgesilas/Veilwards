import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';

const [checkout,mode,destination]=process.argv.slice(2);
if(!checkout||!destination||!['inventory','offstep','wall'].includes(mode)){
 throw Error('Usage: node tools/opt-03b-lab.mjs CHECKOUT inventory|offstep|wall OUTPUT.json');
}
const require=createRequire(import.meta.url);
const {chromium}=require('playwright-core');
const threeDirectory=dirname(require.resolve('three'));
const buildId=(await readFile(join(checkout,'build.py'),'utf8')).match(/^BUILD_ID = "([a-z0-9-]+)"$/m)?.[1];
assert.ok(buildId,'The checkout must define its Solo build ID');
const solo=await readFile(join(checkout,'dist',`Veilwards_${buildId}_Solo.html`),'utf8');
// Add observer hooks to the served copy of the build only. Performance Lab still owns the capture.
const instrument=`
window.opt03b={
 shorten:(warmupMs,durationMs)=>Object.assign(BENCHMARK_PRESETS.quick,{warmupMs,durationMs}),
 localFast:()=>{benchmarkRun.renderVariant=BENCHMARK_SELECTIVE_RECEIVERS},
 inventory(){
  const names=new Map(Object.entries({cube,ball,cone,plumbob,ceramicBody,ceramicSkirtBand,
   ceramicHeroCape,ceramicShoulder,ceramicHead,ceramicHat,ceramicRidge,swordBlade,curvedBow,spearTip})
   .map(([label,shape])=>[shape.id,label]));
  const original=renderer.renderBufferDirect, shadowOriginal=renderer.shadowMap.render, renderOriginal=renderer.render;
  const counts={},labels=new Map();
  let pass;
  renderer.render=function(currentScene,...args){
   pass=currentScene===scene?'main':currentScene===selectedOutlineMaskScene?'mask':'composite';
   if(pass==='main'){
    labels.clear();
    for(const [key,len] of usedPools){
     const [id,color,paint]=key.split('|');
     let family=names.get(id)||'other';
     if(paint==='painted'&&family!=='plumbob')family='figure '+family;
     else if(family==='cube')family=['#46647a','#3d5a70'].includes(color)?'ground checkerboard':PAINTED_TERRAIN.has(color)?'other painted terrain':'other cube';
     const pool=dynamicPools.get(key);
     for(let i=0;i<len;i++){
      labels.set(pool[i],family);
      if(pool[i].userData.shadowReceiver)labels.set(pool[i].userData.shadowReceiver,family+' receiver');
     }
    }
   }
   return renderOriginal.call(this,currentScene,...args);
  };
  renderer.shadowMap.render=function(...args){
   const previous=pass;pass='shadow';
   try{return shadowOriginal.apply(this,args);}finally{pass=previous;}
  };
  renderer.renderBufferDirect=function(cam,sc,geo,mat,obj,group){
   const before=renderer.info.render.calls;
   original.call(this,cam,sc,geo,mat,obj,group);
   const key=pass+' | '+(pass==='mask'?namesByGeometry.get(geo)||'other':pass==='composite'?'quad':labels.get(obj)||'scenery');
   counts[key]=(counts[key]||0)+renderer.info.render.calls-before;
  };
  const namesByGeometry=new Map([[ceramicBody,'body'],[ceramicHead,'head'],[ceramicHat,'hat'],
   [ceramicShoulder,'shoulder'],[ceramicHeroCape,'cape']].map(([s,v])=>[s.geometry,v]));
  return ()=>{
   renderer.renderBufferDirect=original;
   renderer.render=renderOriginal;
   renderer.shadowMap.render=shadowOriginal;
   return counts;
  };
 }
};
`;
const html=solo.replace('requestAnimationFrame(frame);\n})();','requestAnimationFrame(frame);\n'+instrument+'\n})();');
assert.notEqual(html,solo);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const url='http://veilwards.test/';
const errors=[];
async function openPage(context){
 const page=await context.newPage();
 page.on('pageerror',err=>errors.push(String(err)));
 await page.route(url,route=>route.fulfill({contentType:'text/html',body:html}));
 await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
  const name=route.request().url().split('/').at(-1);
  await route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(join(threeDirectory,name))});
 });
 await page.addInitScript(({manual})=>{
  let seed=593548;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  if(!manual)return;
  let time=0;
  const frames=[];
  performance.now=()=>time;
  requestAnimationFrame=fn=>frames.push(fn);
  window.stepFrame=(ms=20)=>{
   if(frames.length!==1)throw Error('Frame queue length '+frames.length);
   time+=ms;frames.shift()(time);
  };
 },{manual:mode!=='wall'});
 await page.goto(url);
 await page.waitForFunction(()=>!!window.opt03b,null,{timeout:15000,polling:50});
 return page;
}

const scenarios=['companion-ai','training-50-idle','training-100-active','training-200-active'];
const cases=scenarios.flatMap(scenario=>[true,false].flatMap(shadows=>['full','fast'].map(sphere=>({scenario,shadows,sphere}))));
const results=[];
try{
 const context=await browser.newContext({viewport:{width:640,height:400},deviceScaleFactor:1});
 for(const [idx,config] of cases.entries()){
  if(mode==='inventory'&&!config.shadows)continue;
  if(mode==='offstep'&&config.shadows)continue;
  const page=await openPage(context);
  await page.evaluate(({config,mode})=>{
   const {benchmark,read,select,setReceiverPolicy}=window.__VEILWARDS_DEV__;
   setReceiverPolicy(config.sphere==='fast');
   opt03b.shorten(mode==='wall'?1800:100,mode==='wall'?4500:320);
   benchmark.start({scenario:config.scenario,shadows:config.shadows?'on':'off',renderVariant:
    config.sphere==='fast'&&config.shadows&&config.scenario.startsWith('training')?'figure-sphere-receivers-off':'reference'});
   // The Lab UI only offers the selective diagnostic in Training. Exercise the same policy during the normal-map capture.
   if(config.scenario==='companion-ai'&&config.sphere==='fast'&&config.shadows)opt03b.localFast();
   const units=read().squads;
   if(units.length&&config.scenario.startsWith('training'))select(units[0].id);
  },{config,mode});
  let families=null;
  if(mode==='wall'){
   await page.waitForFunction(()=>window.__VEILWARDS_DEV__.benchmark.status().phase==='complete',null,{timeout:25000,polling:250});
  }else{
   families=await page.evaluate(({mode})=>{
    for(let i=0;i<7;i++)stepFrame();
    const finish=mode==='inventory'?opt03b.inventory():null;
    stepFrame();
    const calls=finish?.()||null;
    if(calls){
     const total=Object.values(calls).reduce((a,b)=>a+b,0), actual=window.__VEILWARDS_DEV__.rendererInstance.info.render.calls;
     if(total!==actual)throw Error('Inventory total '+total+' differs from counter '+actual);
    }
    for(let i=0;i<16;i++)stepFrame();
    return calls;
   },{mode});
  }
  const report=await page.evaluate(()=>JSON.parse(window.__VEILWARDS_DEV__.benchmark.exportJson()));
  assert.equal(report.status,'complete');
  assert.equal(report.captures.length,1);
  const {renderer,gameRenderSubmissions,cpuWallMs}=report.captures[0];
  results.push({...config,report,families});
  await writeFile(destination,JSON.stringify(results,null,2)+'\n');
  console.log(idx,config.scenario,config.shadows,config.sphere,renderer.calls.mean,renderer.triangles.mean,cpuWallMs.threeSubmission.mean,gameRenderSubmissions.hz);
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
