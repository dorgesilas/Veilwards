import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

const {chromium}=createRequire(process.argv[1])('playwright-core');
const [mode, group='all']=process.argv.slice(2);
const source=await readFile('/tmp/veilwards-opt04a/dist/Veilwards_opt-02c_Solo.html','utf8');
const replace=(src,before,after)=>{
 assert(src.includes(before),before);
 return src.replace(before,after);
};
let html=source.replaceAll('Math.random','optRandom');
html=replace(html,"(()=>{'use strict';",`(()=>{'use strict';
let optSeed=593548;
function optRandom(){return (optSeed=(Math.imul(optSeed,1664525)+1013904223)>>>0)/2**32;}
`);
html=replace(html,'benchmarkRun?benchmarkRun.renderVariant===BENCHMARK_SELECTIVE_RECEIVERS:selectiveShadowReceiversEnabled','benchmarkRun&&optConfig?optConfig.instances:benchmarkRun?benchmarkRun.renderVariant===BENCHMARK_SELECTIVE_RECEIVERS:selectiveShadowReceiversEnabled');
html=replace(html,' if(!shadowsEnabled)return null;',' if(!shadowsEnabled)return null;\n if(benchmarkRun&&optConfig)return optConfig.receiversOff?"receiver-overlays-off":optConfig.instances?BENCHMARK_SELECTIVE_RECEIVERS:null;');
html=replace(html,' const sceneStarted=capture?performance.now():0;', ' if(optConfig?.fixed&&!optTrace&&!optPrime)return;\n const sceneStarted=capture?performance.now():0;');
html=replace(html,'startDraw(useFigureSphereInstances);drawTerrain();','startDraw(useFigureSphereInstances);optBegin();drawTerrain();');
html=replace(html,' const sphereInstances=finishDraw();',' optFinish();\n const sphereInstances=finishDraw();');
html=replace(html," const isSeam=color==='#fff0b1';",` if(optConfig?.figures&&paintUnit&&opacity>=.995&&sx>0&&sy>0&&sz>0&&optFigureShapes.has(shape)){
  optDrawFigure(shape,x,y,z,sx,sy,sz,color,rot);
  return;
 }
 const isSeam=color==='#fff0b1';`);
html=replace(html,"const paintedBox=shape===cube&&PAINTED_TERRAIN.has(color);","const paintedBox=shape===cube&&PAINTED_TERRAIN.has(color);\n if(optTrace)optLabel(pool,index,shape,color,paintUnit,paintedBox);");
html=replace(html,'  draw(cube,px,(visualTop-1.2)/2,pz,.985,visualTop+1.2,.985,color,0,false,opacity);',`  if(optConfig?.terrain&&!high)optDrawTerrain(px,(visualTop-1.2)/2,pz,.985,visualTop+1.2,.985,color);
  else draw(cube,px,(visualTop-1.2)/2,pz,.985,visualTop+1.2,.985,color,0,false,opacity);`);
html=replace(html," draw(m,wx,wy,wz,sx*k,sy*k,sz*k,painted,angle,true);"," if(optTrace)optPartLabel=m===cube?optCubeParts.get(py)||'figure equipment cube':null;\n  draw(m,wx,wy,wz,sx*k,sy*k,sz*k,painted,angle,true);\n  if(optTrace)optPartLabel=null;");
html=replace(html,'requestAnimationFrame(frame);\n})();',`
let optConfig=null,optTrace=null,optPartLabel=null,optPrime=false;
const optTerrain=new Map(),optFigure=new Map();
const optFigureShapes=new Map([[ceramicBody,'body'],[ceramicHead,'head'],[ceramicHat,'hat'],[ceramicHeroCape,'cape']]);
const optNames=new Map([...optFigureShapes,[ceramicShoulder,'shoulder'],[ceramicSkirtBand,'skirt band'],[ceramicRidge,'staff ridge'],[swordBlade,'sword blade'],[spearTip,'spear tip'],[curvedBow,'bow'],[cone,'cone'],[ball,'sphere'],[cube,'cube'],[plumbob,'crystal']]);
const optCubeParts=new Map([[.32,'figure chest trim'],[1.20,'banner parts'],[1.52,'banner parts'],[1.55,'banner parts'],[.565,'vanguard hilt'],[.655,'vanguard grip'],[.690,'lancer shaft']]);
const optHealth=new Set(['#2e454e','#8ce5b9','#ec9f88','#743e4a','#ed8794']);
const optMask=new Map([...optNames].map(([shape,label])=>[shape.geometry,label]));
function optLabel(pool,index,shape,color,painted,paintedBox){
 const label=paintedBox?'terrain':optHealth.has(color)?'health bars':optPartLabel||
  (painted?(shape===plumbob?'scenery crystal':'figure '+(optNames.get(shape)||'other')):shape===cone?'combat effect cones':'other '+(optNames.get(shape)||'mesh'));
 optTrace.pending.push([pool,index,label]);
}
function optBegin(){
 if(optTrace)optTrace.pending.length=0;
 for(const pair of optTerrain.values()){pair.base.count=0;pair.ink.count=0;}
 for(const batch of optFigure.values())batch.count=0;
}
function optDrawTerrain(x,y,z,sx,sy,sz,color){
 let pair=optTerrain.get(color);
 if(!pair){
  const base=new THREE.InstancedMesh(cube.geometry,paintedBlockMaterial(color),W*H);
  const ink=new THREE.InstancedMesh(cube.geometry,shadowInk,W*H);
  base.name='opt terrain';ink.name='opt terrain receiver';
  base.frustumCulled=ink.frustumCulled=false;
  base.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ink.instanceMatrix=base.instanceMatrix;
  ink.receiveShadow=true;ink.renderOrder=6;
  scene.add(base,ink);
  optTerrain.set(color,pair={base,ink});
 }
 figureSphereMatrix.makeScale(sx,sy,sz);figureSphereMatrix.setPosition(x,y,z);
 pair.base.setMatrixAt(pair.base.count++,figureSphereMatrix);
}
function optDrawFigure(shape,x,y,z,sx,sy,sz,color,rot){
 const geo=paintedUnitGeometry(shape,rot);
 let batch=optFigure.get(geo);
 if(!batch||batch.count===batch.instanceMatrix.count){
  const previous=batch;
  batch=new THREE.InstancedMesh(geo,paintedVertexMaterial('#ffffff'),previous?previous.instanceMatrix.count*2:32);
  batch.name='opt figure '+optFigureShapes.get(shape);
  batch.frustumCulled=false;
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  batch.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count*3),3).setUsage(THREE.DynamicDrawUsage);
  batch.count=previous?.count??0;
  if(previous){
   batch.instanceMatrix.array.set(previous.instanceMatrix.array);batch.instanceColor.array.set(previous.instanceColor.array);
   scene.remove(previous);previous.dispose();
  }
  scene.add(batch);optFigure.set(geo,batch);
 }
 const index=batch.count++;
 figureSphereRotation.set(0,Math.sin(rot*.5),0,Math.cos(rot*.5));
 figureSphereMatrix.compose(figureSpherePosition.set(x,y,z),figureSphereRotation,figureSphereScale.set(sx,sy,sz));
 batch.setMatrixAt(index,figureSphereMatrix);batch.setColorAt(index,paintedVertexMaterial(color).color);
}
function optFinish(){
 for(const {base,ink} of optTerrain.values()){
  base.visible=base.count>0;ink.count=base.count;ink.visible=base.visible&&shadowsEnabled;
  if(base.count)uploadFigureSphereAttribute(base.instanceMatrix,base.count);
 }
 for(const batch of optFigure.values()){
  batch.visible=batch.count>0;batch.castShadow=batch.visible&&shadowsEnabled;
  if(batch.visible){
   uploadFigureSphereAttribute(batch.instanceMatrix,batch.count);
   uploadFigureSphereAttribute(batch.instanceColor,batch.count);
  }
 }
 if(optTrace)for(const [pool,index,label] of optTrace.pending){
  const obj=pool[index];
  optTrace.labels.set(obj,label);
  if(obj.userData.shadowReceiver)optTrace.labels.set(obj.userData.shadowReceiver,label+' receiver');
 }
}
window.opt04={
 start(config,wall){
  optConfig={...config,fixed:!wall};
  if(config.ratio!==1.6)renderer.setPixelRatio(config.ratio);
  if(config.map)benchmarkResizeShadowMap(config.map,config.map);
  if(config.shadowSingle)shadowInk.forceSinglePass=true;
  if(config.freezeShadow)sun.shadow.autoUpdate=false;
  if(config.disableGpuQuery){
   const gl=renderer.getContext(),getExtension=gl.getExtension;
   gl.getExtension=function(name){
    return name==='EXT_disjoint_timer_query_webgl2'?null:getExtension.call(this,name);
   };
  }
  if(config.normal)BENCHMARK_PRESETS.quick.repetitions=1;
  Object.assign(BENCHMARK_PRESETS.quick,wall?{warmupMs:1900,durationMs:5800}:{warmupMs:80,durationMs:260});
  benchmarkStart({scenario:config.scenario,shadows:config.shadows?'on':'off',renderVariant:'reference'});
  if(config.freezeShadow)sun.shadow.needsUpdate=true;
  if(config.empty){state.squads.length=0;state.enemies.length=0;setSelected(-1);state.paused=true;}
  else if(config.scenario.startsWith('training'))setSelected(state.squads[0].id);
 },
 prime(){optPrime=true;try{stepFrame();}finally{optPrime=false;}},
 inventory(){
  optTrace={labels:new Map(),pending:[]};
  const counts={},triangles={},objects={},instances={},unique={};
  let pass;
  const direct=renderer.renderBufferDirect,shadow=renderer.shadowMap.render,render=renderer.render;
  renderer.render=function(currentScene,...args){
   pass=currentScene===scene?'main':currentScene===selectedOutlineMaskScene?'mask':'composite';
   return render.call(this,currentScene,...args);
  };
  renderer.shadowMap.render=function(...args){
   const prev=pass;pass='shadow';
   try{return shadow.apply(this,args);}finally{pass=prev;}
  };
  renderer.renderBufferDirect=function(cam,sc,geo,mat,obj,group){
   const r=renderer.info.render, before=r.calls, triBefore=r.triangles;
   direct.call(this,cam,sc,geo,mat,obj,group);
   const draws=r.calls-before;
   if(!draws)return;
   const label=pass==='mask'?optMask.get(geo)||'other':pass==='composite'?'quad':
    obj.name==='Figure sphere instances'?'figure sphere instances':obj.name.startsWith('opt ')?obj.name.slice(4):optTrace.labels.get(obj)||'scenery';
   const key=pass+' | '+label;
   counts[key]=(counts[key]||0)+draws;
   triangles[key]=(triangles[key]||0)+r.triangles-triBefore;
   (unique[key]??=new Set());
   if(!unique[key].has(obj)){
    unique[key].add(obj);
    objects[key]=(objects[key]||0)+1;
    instances[key]=(instances[key]||0)+(obj.isInstancedMesh?obj.count:0);
   }
  };
  return ()=>{
   renderer.renderBufferDirect=direct;renderer.shadowMap.render=shadow;renderer.render=render;optTrace=null;
   const total=Object.values(counts).reduce((a,b)=>a+b,0);
   if(total!==renderer.info.render.calls)throw Error('Draw count mismatch '+total+' / '+renderer.info.render.calls);
   const allies=state.squads.filter(s=>s.alive&&!s.retired), enemies=state.enemies.filter(e=>e.hp>0);
   return {counts,triangles,objects,instances,total,allies:allies.length,allyFigures:allies.reduce((n,s)=>n+s.soldiers+(s.archetype==='regiment'?0:1),0),enemies:enemies.length,effects:state.effects.length,time:state.time,outline:[selectedOutlineMaskTarget.width,selectedOutlineMaskTarget.height],
    fx:[fxLayer.width,fxLayer.height],picked:(()=>{const s=allies[0];if(!s)return null;const p=project(s.x,terrain(s.x,s.z)+.025,s.z);return {p,tile:pickTile(p),ground:cameraScreenGround(p)};})()};
  };
 }
};
requestAnimationFrame(frame);
})();`);
const base={scenario:'training-200-active',ratio:1.6,shadows:true,instances:true,disableGpuQuery:true};
const configs={
 base,
 empty:{...base,scenario:'training-50-idle',empty:true},
 idle50:{...base,scenario:'training-50-idle'},
 active100:{...base,scenario:'training-100-active'},
 normal:{...base,scenario:'companion-ai',normal:true},
 dpr14:{...base,ratio:1.4},
 dpr12:{...base,ratio:1.2},
 dpr10:{...base,ratio:1},
 shadowOff:{...base,shadows:false},
 referenceOn:{...base,instances:false},
 referenceOff:{...base,instances:false,shadows:false},
 shadowHalf:{...base,map:512},
 terrainBatch:{...base,terrain:true},
 figureBatch:{...base,figures:true},
 shadowFreeze:{...base,freezeShadow:true},
 shadowSingle:{...base,shadowSingle:true},
 receiversOff:{...base,receiversOff:true},
 combined:{...base,terrain:true,figures:true},
 normalTerrain:{...base,scenario:'companion-ai',normal:true,terrain:true}
};
const names=group==='all'?Object.keys(configs):group.split(',');
const url='http://veilwards.test/';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results=[];
const frames=mode==='wall'?+(process.env.OPT_REPS||2):1;
const errors=[];
const width=process.env.OPT_VIEWPORT==='small'?640:1170,height=width===640?360:658;
try{
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true});
 for(let rep=0;rep<frames;rep++){
  const order=rep===1?[...names].reverse():names;
  for(const name of order){
   const cfg=configs[name];
   assert(cfg,name);
   const page=await ctx.newPage();
   page.on('pageerror',e=>errors.push(String(e)));
   await page.route(url,r=>r.fulfill({contentType:'text/html',body:html}));
   await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async r=>r.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile('/tmp/veilwards-opt04-deps/node_modules/three/build/'+r.request().url().split('/').at(-1))}));
   if(mode!=='wall')await page.addInitScript(()=>{
    let time=0;
    const frames=[];
    performance.now=()=>time;
    requestAnimationFrame=fn=>frames.push(fn);
    window.stepFrame=(ms=20)=>{if(frames.length!==1)throw Error('Frame queue length '+frames.length);time+=ms;frames.shift()(time);};
   });
   await page.goto(url);
   await page.waitForFunction(()=>!!window.opt04,null,{timeout:15000,polling:50});
   await page.evaluate(({cfg,mode})=>opt04.start(cfg,mode==='wall'),{cfg,mode});
   let inventory=null;
   if(mode==='wall'){
    await page.waitForFunction(()=>window.__VEILWARDS_DEV__.benchmark.status().phase==='complete',null,{timeout:30000,polling:250});
   }else{
    inventory=await page.evaluate(()=>{
     for(let i=0;i<10;i++){if(i===1)opt04.prime();else stepFrame();}
     const get=opt04.inventory();
     stepFrame();
     return get();
    });
    if(['base','dpr14','dpr12','dpr10','shadowOff','shadowHalf','terrainBatch','figureBatch','shadowFreeze','shadowSingle','receiversOff','combined','normal','normalTerrain'].includes(name)){
     await page.screenshot({path:'/tmp/veilwards-opt04-'+name+'.png',scale:'css'});
    }
    await page.evaluate(()=>{for(let i=0;i<10;i++)stepFrame();});
   }
   const report=await page.evaluate(()=>JSON.parse(window.__VEILWARDS_DEV__.benchmark.exportJson()));
   assert.equal(report.status,'complete');
   const c=report.captures[0];
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.rendererInstance.getContext().getError()),0);
   assert.equal(c.settings.viewport.canvasCssWidth,width);
   assert.equal(c.settings.viewport.canvasCssHeight,height);
   assert.equal(c.settings.renderPixelRatio,cfg.ratio);
   assert.equal(c.settings.shadows.mapWidth,cfg.map||1024);
   results.push({name,rep,cfg,inventory,report});
   await writeFile('/tmp/veilwards-opt04-'+mode+'-'+group+'.json',JSON.stringify(results,null,2));
   console.log(name,rep,c.renderer.calls.mean,c.cpuWallMs.scenePreparation.mean,c.cpuWallMs.threeSubmission.mean,c.cpuWallMs.shadowMapSubmission.mean,c.gameRenderSubmissions.hz,inventory?.total);
   await page.close();
  }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
