// Attach read-only inventory and deterministic fixtures to the served Solo build.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';

const require=createRequire(import.meta.url);
export const {chromium}=require('playwright-core');
export const launchOptions={executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
export const buildName='Veilwards_v4.49-rc4_Solo.html';

export function fixtureBoot(source){
 return source.includes('scheduleFrame();\n})();')?'scheduleFrame();':'requestAnimationFrame(frame);';
}

function instrument(html){
 const boot=fixtureBoot(html);
 const seed="(()=>{'use strict';";
 const end=boot+'\n})();';
 assert(html.includes(seed)&&html.includes(end));
 return html.replaceAll('Math.random','captureRandom').replace(seed,seed+`
 let fixtureSeed=593548;
 function captureRandom(){return (fixtureSeed=(Math.imul(fixtureSeed,1664525)+1013904223)>>>0)/2**32;}
 `).replace(end,`
 const silhouetteFamilies=new Map([[ceramicBody,'body'],[ceramicHead,'head'],[ceramicHat,'hat'],[ceramicHeroCape,'cape']]);
 const fixtureInit={
  mixed(){
   state.squads=[];state.enemies=[];state.nextId=0;replaceViewerSelection([]);state.players=[0,1,2,3];
   const types=[['hero','vanguard'],['hero','lancer'],['hero','archer'],['hero','healer'],
    ['regiment','knight'],['regiment','vanguard'],['regiment','lancer'],['regiment','archer'],
    ['lone','vanguard'],['lone','lancer'],['lone','archer'],['lone','healer']];
   for(const [i,[archetype,type]] of types.entries()){
    if(!recruit(i%4,archetype,type,{position:{x:3+4*(i%4),z:4+3*Math.floor(i/4)}}))
     throw Error('Mixed fixture recruitment failed');
   }
   state.squads.forEach((s,i)=>{s.heading=s.bodyHeading=i*Math.PI/8;});
   // The enemy and local team occupy several of the same facing buckets.
   for(let i=0;i<8;i++){
    spawn({kind:['grunt','swift','brute'][i%3],side:0,trainingDummy:true,invulnerable:true,position:{x:2+2*i,z:6+i%2}});
    const e=state.enemies.at(-1);e.heading=i*Math.PI/8;
   }
   state.paused=true;setSelected(state.squads[0].id);
  },
  encounter(){
   $('soloAiCount').value='3';startSoloWithAI(benchmarkDraftRandom());
   if(!draftPick(0,'regiment'))throw Error('Normal draft failed');
   setSelected(state.squads.find(unit=>unit.owner===0).id);
   for(const [i,[x,z]] of [[4,4],[7,3],[9,5],[13,7],[11,11],[6,10]].entries())
    spawn({kind:['grunt','swift','brute'][i%3],side:0,position:{x,z}});
  }
 };
 function fixtureInventory(submit,includeParts){
  const silhouette={main:0,shadow:0},passes={main:0,shadow:0,mask:0,composite:0};
  const matrix=new THREE.Matrix4(),color=new THREE.Color(),seen=new Set(),parts=[],groups=new Map(),seenGeometry=new Map();
  let pass,poolShapes;
  const direct=renderer.renderBufferDirect,originalRender=renderer.render,shadow=renderer.shadowMap.render;
  renderer.render=function(s,...args){
   pass=s===scene?'main':s===selectedOutlineMaskScene?'mask':'composite';
   if(pass==='main'){
    poolShapes=new Map();
    for(const [key,count] of usedPools){
     for(const [shape,family] of silhouetteFamilies)if(key.startsWith(shape.id+'|')&&key.endsWith('|painted')){
      const pool=dynamicPools.get(key);
      for(let i=0;i<count;i++)poolShapes.set(pool[i],family);
     }
    }
   }
   return originalRender.call(this,s,...args);
  };
  renderer.shadowMap.render=function(...args){
   const prev=pass;pass='shadow';
   try{return shadow.apply(this,args);}finally{pass=prev;}
  };
  renderer.renderBufferDirect=function(...args){
   const {calls}=renderer.info.render;
   direct.apply(this,args);
   const draws=renderer.info.render.calls-calls,obj=args[4];
   passes[pass]+=draws;
   if(!draws||!(pass in silhouette))return;
   const family= silhouetteFamilies.get(obj.userData.silhouetteShape)||poolShapes.get(obj);
   if(!family)return;
   silhouette[pass]+=draws;
   if(pass!=='main'||seen.has(obj))return;
   seen.add(obj);
   const isBatch=obj.name==='Figure silhouette instances';
   const counts=groups.get(family)??{batches:0,instances:0,pooled:0,mixed:0};
   groups.set(family,counts);
   if(isBatch){counts.batches++;counts.instances+=obj.count;}
   else counts.pooled++;
   if(!includeParts)return;
   let baked=seenGeometry.get(obj.geometry);
   if(baked===undefined){
    let hash=2166136261;
    for(const name of ['position','normal','color']){
     const a=obj.geometry.getAttribute(name).array;
     const bits=new Uint32Array(a.buffer,a.byteOffset,a.length);
     for(const value of bits)hash=Math.imul(hash^value,16777619);
    }
    baked=hash>>>0;seenGeometry.set(obj.geometry,baked);
   }
   const colors=new Set();
   for(let i=0;i<(isBatch?obj.count:1);i++){
    if(isBatch){obj.getMatrixAt(i,matrix);obj.getColorAt(i,color);}
    else{matrix.copy(obj.matrix);color.copy(obj.material.color);}
    const rgb=[color.r,color.g,color.b].map(Math.fround);
    colors.add(rgb.join(','));
    parts.push(JSON.stringify([family,baked,obj.castShadow,obj.material.opacity,rgb,matrix.elements.map(Math.fround)]));
   }
   if(colors.size>1)counts.mixed++;
  };
  try{
   submit();
   const {calls,triangles}=renderer.info.render;
   if(calls!==Object.values(passes).reduce((a,b)=>a+b,0))throw Error('Draw attribution mismatch');
   const allocations=scene.children.filter(obj=>obj.name==='Figure silhouette instances');
   return {calls,triangles,passes,silhouette,groups:Object.fromEntries(groups),parts:parts.sort(),selected:[...selectedSquadIds],
    retained:allocations.length,capacity:allocations.reduce((n,m)=>n+m.instanceMatrix.count,0),
    glError:renderer.getContext().getError(),png:canvas.toDataURL()};
  }finally{renderer.renderBufferDirect=direct;renderer.render=originalRender;renderer.shadowMap.render=shadow;}
 }
 window.silhouetteLab={
  start(name,wall,figureSilhouetteMode,renderResolution){
   Object.assign(BENCHMARK_PRESETS.quick,wall?{warmupMs:1800,durationMs:4500}:{warmupMs:80,durationMs:260});
   if(name==='encounter-active')fixtureInit.encounter();
   benchmarkStart({scenario:name==='mixed'?'training-50-idle':name,shadows:'on',sphereMode:'fast',terrainMode:'batched',figureSilhouetteMode,renderResolution});
   if(name==='mixed')fixtureInit.mixed();
   else if(name.startsWith('training'))setSelected(state.squads[0].id);
  },
  sample(){return fixtureInventory(()=>stepFrame(),true);},
  lifecycle(){
   const frames={},ref=window.__VEILWARDS_DEV__;
   const snap=name=>frames[name]=fixtureInventory(()=>stepFrame(),true);
   this.start('mixed',false);benchmarkFinishRun('stopped');
   snap('mixed');
   replaceViewerSelection([]);snap('unselected');setSelected(state.squads[0].id);
   turnCamera(.39);zoomCameraAt(.84,{x:canvas.clientWidth/2,y:canvas.clientHeight/2});
   for(const [index,s] of state.squads.entries()){
    s.bodyHeading+=.13;s.x+=.16;s.moveVelocity=.7;
    s.attackPulse=index%2?.27:0;s.strikeDir={x:.62,z:.78};s.flash=index%3===0?.2:0;
   }
   state.time=.42;snap('moving-attacking-flash');
   for(const s of state.squads){s.attackPulse=0;s.flash=0;s.moveVelocity=0;}
   state.time+=.4;snap('attack-recovered');
   const hero=state.squads[0],detachment=state.squads.find(s=>s.archetype==='regiment');
   hero.alive=false;hero.hp=0;hero.soldiers=0;hero.lifecycle='dbno';hero.dbnoRemaining=5;
   detachment.soldiers=1;state.enemies[0].hp=0;snap('casualties');
   if(!completeArmyRecovery(hero,true))throw Error('Resurrection failed');
   detachment.soldiers=detachment.soldiersMax;snap('resurrected');
   hero.alive=false;hero.lifecycle='respawning';
   if(!completeArmyRecovery(hero,false))throw Error('Respawn failed');
   snap('respawned');
   detachment.retired=true;snap('retired');
   if(!recruit(0,'lone','vanguard',{position:{x:16,z:12}}))throw Error('New recruit failed');
   snap('recruited');
   ref.setShadows(false);snap('shadows-off');ref.setShadows(true);
   const prior=scene.children.filter(m=>m.name==='Figure silhouette instances');
   let disposal=0;for(const batch of prior)batch.addEventListener('dispose',()=>disposal++);
   $('trainingClearAll').click();snap('cleared');
   this.start('companion-ai',false);benchmarkFinishRun('stopped');state.paused=true;
   snap('normal-map-replacement');
   return {frames,prior:prior.length,disposal};
  },
  synthetic(){
   const gl=renderer.getContext(),deleteBuffer=gl.deleteBuffer;
   const uploads=gl.bufferSubData,transfer=[];
   let deleted=0,disposed=0;
   gl.deleteBuffer=function(buffer){deleted++;return deleteBuffer.call(this,buffer);};
   gl.bufferSubData=function(...args){transfer.push(args.length===5?args[4]:args[2].length);return uploads.apply(this,args);};
   const frame=(count,mode,extras=false)=>fixtureInventory(()=>{
    renderer.info.autoReset=false;renderer.info.reset();
    startDraw(true,mode);resetSelectedOutline();
    for(let i=0;i<count;i++)draw(ceramicBody,-4+i%9,0,-3+Math.floor(i/9),1,1,1,i%2?'#f02040':'#225fc9',.08,true);
    if(extras){
     draw(ceramicHead,1,0,0,1,1,1,'#ddbb99',.3,true,.6); // Transparent fallback.
     draw(ceramicHat,2,0,0,-1,1,1,'#dadade',.5,true); // Reflected transform fallback.
     draw(ceramicBody,NaN,0,0,1,1,1,'#ffffff',0,true);
     draw(ceramicShoulder,3,0,0,1,1,1,'#ccddaa',0,true);
    }
    finishDraw();renderer.render(scene,camera);
   },true);
   try{
    const initial=frame(2,true);
    const prior=scene.children.find(m=>m.name==='Figure silhouette instances');
    prior.addEventListener('dispose',()=>disposed++);
    const grown=frame(70,true,true);
    transfer.length=0;
    const shrunk=frame(3,true);const activeUploads=transfer.slice();
    const fallback=frame(70,false,true);
    const restored=frame(70,true,true);
    return {initial,grown,shrunk,fallback,restored,deleted,disposed,activeUploads};
   }finally{gl.deleteBuffer=deleteBuffer;gl.bufferSubData=uploads;}
  }
 };
 ${boot}
 })();`);
}

export async function openFixture(page,html,{fixed=true,instanced=true}={}){
 const url='http://veilwards.test/';
 const three=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:instrument(html)}));
 await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async r=>{
  const name=new URL(r.request().url()).pathname.split('/').pop();
  await r.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(join(three,name))});
 });
 if(fixed)await page.addInitScript(()=>{
  let time=0;const frames=[];
  performance.now=()=>time;
  requestAnimationFrame=fn=>frames.push(fn);
  window.stepFrame=(ms=20)=>{if(frames.length!==1)throw Error('Unexpected frame queue');time+=ms;frames.shift()(time);};
 });
 await page.goto(url);
 await page.waitForFunction(()=>!!window.silhouetteLab,null,{polling:50,timeout:15000});
 await page.evaluate(instanced=>window.__VEILWARDS_DEV__.setFigureSilhouetteInstancing?.(instanced),instanced);
}

export function assertMatched(before,after){
 assert.equal(before.glError,0);
 assert.equal(after.glError,0);
 assert.deepEqual(after.parts,before.parts);
 assert.equal(after.triangles,before.triangles);
 assert.deepEqual(after.selected,before.selected);
 assert.equal(after.passes.mask,before.passes.mask);
 assert.equal(after.passes.composite,before.passes.composite);
 for(const pass of ['main','shadow'])assert.equal(before.passes[pass]-after.passes[pass],before.silhouette[pass]-after.silhouette[pass]);
}
