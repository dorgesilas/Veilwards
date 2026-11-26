// Matched software captures for the accepted OPT-03C build and OPT-04B build.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';

const [baseline,candidate,mode,destination]=process.argv.slice(2);
assert(baseline&&candidate&&['fixed','wall'].includes(mode)&&destination,
 'Usage: node tools/opt-04b-lab.mjs BASELINE CANDIDATE fixed|wall OUTPUT_DIR');
const require=createRequire(import.meta.url);
const {chromium}=require('playwright-core');
const three=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
const url='http://veilwards.test/';
const cases=['empty','training-50-idle','training-100-active','training-200-active','companion-ai','encounter-active'];

function instrument(source,legacy){
 source=source.replaceAll('Math.random','captureRandom').replace("(()=>{'use strict';",`(()=>{'use strict';
 let captureSeed=593548;
 function captureRandom(){return (captureSeed=(Math.imul(captureSeed,1664525)+1013904223)>>>0)/2**32;}
 `);
 const boot=source.includes('scheduleFrame();\n})();')?'scheduleFrame();':'requestAnimationFrame(frame);';
 const entry=boot+'\n})();';
 assert(source.includes(entry));
 return source.replace(entry,`
 window.terrainLab={
  start(name,wall){
   Object.assign(BENCHMARK_PRESETS.quick,wall?{warmupMs:1800,durationMs:4500}:{warmupMs:80,durationMs:260});
   if(name==='encounter-active'){
    $('soloAiCount').value='3';startSoloWithAI(benchmarkDraftRandom());
    if(!draftPick(0,'regiment'))throw Error('Normal draft failed');
    setSelected(state.squads.find(unit=>unit.owner===0).id);
    for(const [index,[x,z]] of [[4,4],[7,3],[9,5],[13,7],[11,11],[6,10]].entries())
     spawn({kind:['grunt','swift','brute'][index%3],side:0,position:{x,z}});
   }
   benchmarkStart({scenario:name==='empty'?'training-50-idle':name,shadows:'on',sphereMode:'fast',terrainMode:'batched'});
   if(${legacy}){
    // Resolve legacy Reference as Fast during rendering, without triggering the old Training-only guard.
    const previous=render;
    render=function(...args){
     const run=benchmarkRun;
     if(!run)return previous(...args);
     const variant=run.renderVariant;run.renderVariant=BENCHMARK_SELECTIVE_RECEIVERS;
     try{return previous(...args);}finally{run.renderVariant=variant;}
    };
   }
   if(name==='empty'){state.squads.length=0;state.enemies.length=0;setSelected(-1);state.paused=true;}
   else if(name.startsWith('training'))setSelected(state.squads[0].id);
  },
  sample(){
   const draws={main:0,shadow:0,mask:0,composite:0},terrain={base:0,receiver:0};
   const ground=new Set(),receivers=new Set();
   const direct=renderer.renderBufferDirect,render=renderer.render,shadow=renderer.shadowMap.render;
   let pass;
   renderer.render=function(s,...args){
    pass=s===scene?'main':s===selectedOutlineMaskScene?'mask':'composite';
    return render.call(this,s,...args);
   };
   renderer.shadowMap.render=function(...args){
    const previous=pass;pass='shadow';
    try{return shadow.apply(this,args);}finally{pass=previous;}
   };
   renderer.renderBufferDirect=function(...args){
    const calls=renderer.info.render.calls;
    direct.apply(this,args);
    const count=renderer.info.render.calls-calls,obj=args[4];
    draws[pass]+=count;
    if(!count||pass!=='main')return;
    if(obj.name==='Ordinary terrain batch'||obj.userData.shadowReceiver&&obj.geometry===cube.geometry&&GROUND_TILE_COLORS.some(color=>obj.material===paintedBlockMaterial(color))){
     terrain.base+=count;ground.add(obj);
    }else if(obj.name==='Ordinary terrain receiver batch'||obj.parent?.userData.shadowReceiver===obj&&obj.geometry===cube.geometry&&GROUND_TILE_COLORS.some(color=>obj.parent.material===paintedBlockMaterial(color))){
     terrain.receiver+=count;receivers.add(obj);
    }
   };
   try{
    stepFrame();
    const {calls,triangles}=renderer.info.render;
    if(Object.values(draws).reduce((a,b)=>a+b,0)!==calls)throw Error('Pass sum mismatch');
    return {calls,triangles,draws,terrain,tileCount:[...ground].reduce((n,m)=>n+(m.isInstancedMesh?m.count:1),0),
     receiverCount:[...receivers].reduce((n,m)=>n+(m.isInstancedMesh?m.count:1),0),
     glError:renderer.getContext().getError(),png:canvas.toDataURL()};
   }finally{renderer.renderBufferDirect=direct;renderer.render=render;renderer.shadowMap.render=shadow;}
  }
 };
 ${boot}
 })();`);
}

await mkdir(destination,{recursive:true});
const sources=await Promise.all([baseline,candidate].map(async (root,index)=>
 instrument(await readFile(join(root,'dist','Veilwards_opt-02c_Solo.html'),'utf8'),index===0)));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
try{
 const context=await browser.newContext({viewport:{width:640,height:360},deviceScaleFactor:1});
 for(const [caseIndex,name] of cases.entries()){
  const order=caseIndex%2===0?[0,1]:[1,0];
  const pair=[];
  for(const index of order){
   const side=index===0?'baseline':'candidate';
   const page=await context.newPage();
   const errors=[];
   page.on('pageerror',error=>errors.push(String(error)));
   await page.route(url,route=>route.fulfill({contentType:'text/html',body:sources[index]}));
   await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
    const file=new URL(route.request().url()).pathname.split('/').pop();
    await route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(join(three,file))});
   });
   if(mode==='fixed')await page.addInitScript(()=>{
    let time=0;
    const frames=[];
    performance.now=()=>time;
    requestAnimationFrame=callback=>frames.push(callback);
    window.stepFrame=()=>{if(frames.length!==1)throw Error('Unexpected frame queue');time+=20;frames.shift()(time);};
   });
   await page.goto(url);
   await page.waitForFunction(()=>!!window.terrainLab,null,{polling:50,timeout:15000});
   await page.evaluate(({name,mode})=>terrainLab.start(name,mode==='wall'),{name,mode});
   let fixed=null;
   if(mode==='fixed'){
    const {png,...counts}=await page.evaluate(()=>{for(let i=0;i<10;i++)stepFrame();return terrainLab.sample();});
    assert.equal(counts.glError,0);
    fixed=counts;
    await writeFile(join(destination,name+'-'+side+'.png'),Buffer.from(png.split(',')[1],'base64'));
    await page.evaluate(()=>{for(let i=0;i<10;i++)stepFrame();});
   }else{
    await page.waitForFunction(()=>window.__VEILWARDS_DEV__.benchmark.status().phase==='complete',null,{polling:200,timeout:30000});
   }
   const report=await page.evaluate(()=>JSON.parse(window.__VEILWARDS_DEV__.benchmark.exportJson()));
   assert.equal(report.status,'complete');
   assert.deepEqual(errors,[]);
   const entry={name,side,fixed,report};
   pair[index]=entry;
   results.push(entry);
   await writeFile(join(destination,mode+'.json'),JSON.stringify(results,null,2)+'\n');
   console.log(name,side,fixed?.calls??report.captures[0].renderer.calls.mean);
   await page.close();
  }
  if(mode==='fixed'){
   const [before,after]=pair.map(result=>result.fixed);
   assert.equal(before.triangles,after.triangles,name);
   assert.equal(before.tileCount,after.tileCount,name);
   assert.equal(before.receiverCount,after.receiverCount,name);
   assert.equal(after.terrain.base,2,name);
   assert.equal(after.terrain.receiver,4,name);
   assert.equal(before.calls-after.calls,before.tileCount*3-6,name);
   for(const pass of ['shadow','mask','composite'])assert.equal(before.draws[pass],after.draws[pass],name);
  }
 }
}finally{await browser.close();}
