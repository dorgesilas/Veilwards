import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {after,before,test} from 'node:test';
import {buildName,chromium,fixtureBoot,launchOptions,openFixture} from './silhouette-fixture.mjs';

const html=await readFile(new URL('../dist/'+buildName,import.meta.url),'utf8');
const end=fixtureBoot(html)+'\n})();';
const fixtures=new URL('./fixtures/visual-appearance/',import.meta.url);
const instrumented=html.replace(end,`
 window.visualIntegration={
  appearance:()=>captureShowcaseAppearance(),
  applied:()=>gameplayAppearance?.appearance??null,
  render:()=>render(),
  resources:()=>({
   cloths:bannerCloths.size,bannerMaterials:bannerMaterials.size,
   spheres:figureSphereBatches.size,silhouettes:figureSilhouetteBatches.size,equipment:appearanceEquipmentBatches.size,pools:dynamicPools.size,
   geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures
  }),
  terrain:()=>({flat:isFlatBattlefield(),sky:scene.background.getHexString()}),
  command:(x,z,force)=>showcaseCommandAt(project(x,terrain(x,z)+.025,z),force,null),
  geometry:()=>{
   const rows=[],submit=draw;
   draw=(shape,x,y,z,sx,sy,sz,color)=>{
    rows.push({shape:shape.id,y,z,color:typeof color==='string'?color:color.painted.color.getHexString(),
     triangles:shape.geometry.attributes.position.count/3});
   };
   try{
    for(const [archetype,type] of [['regiment','lancer'],['hero','vanguard'],['lone','vanguard']])
     soldier(0,0,0,'#e97060',0,archetype!=='regiment',type,0,false,false,1,0,false,null,0,0,renderAppearance,0,archetype);
   }finally{draw=submit;}
   return {rows,shaft:coloredLanceShaft?.id,sword:[...swordShapes.values()].map(shape=>shape.id),
    head:ceramicHead.id,helmet:ceramicHat.id,mitt:ball.id,body:ceramicBody.id,lanceTip:spearTip.id};
  },
  focusTarget:()=>{
   const s=state.squads.find(unit=>unit.owner===net.slot&&unit.archetype==='lone');
   if(!s)throw Error('Focused Lone Hero not deployed');
   s.cost=2;s.cooldown2=0;s.attack=5;
   spawn({kind:'brute',trainingDummy:true,invulnerable:true,position:{x:s.x,z:s.z+.85}});
  },
  focusEquipment:()=>{
   const found=[],submit=draw,line=fxCtx.lineTo,stroke=fxCtx.stroke;
   let lastPoint,trail;
   fxCtx.lineTo=function(x,y){lastPoint={x,y};return line.call(this,x,y);};
   fxCtx.stroke=function(){if(this.strokeStyle==='#ffdd9d')trail=lastPoint;return stroke.call(this);};
   draw=(shape,...args)=>{if(shape.appearanceEquipment&&shape.id.includes(':sword:'))
    found.push({shape,id:shape.id,position:args.slice(0,3),angles:[args[7],args[10],args[11]]});
    return submit(shape,...args);
   };
   const s=viewerFocusSession()?.squad;
   try{render();}finally{draw=submit;fxCtx.lineTo=line;fxCtx.stroke=stroke;}
   const meshes=[...appearanceEquipmentBatches.values()].reduce((sum,batch)=>sum+batch.count,0);
   const sword=found[0],matrix=new THREE.Matrix4();
   if(sword){
    const geometry=paintedUnitGeometry(sword.shape,sword.angles[0]),batch=appearanceEquipmentBatches.get(geometry);
    if(batch)batch.getMatrixAt(0,matrix);
    else{
     const model=[...dynamicPools.values()].flat().find(obj=>obj.visible&&obj.geometry===geometry);
     model.updateMatrix();matrix.copy(model.matrix);
    }
    delete sword.shape;
   }
   const tip=new THREE.Vector3(0,REFINED_SWORD_TIP,0).applyMatrix4(matrix);
   const projected=project(tip.x+MAP_CENTER.x,tip.y,tip.z+(H-1)/2);
   return {sword,meshes,matrix:matrix.elements,trailError:trail?Math.hypot(projected.x-trail.x,projected.y-trail.y):null,
    cast:s?.skillCast?.which??null,hit:s?.skillCast?.firstHit??false,glError:renderer.getContext().getError()};
  },
  defaults:(role='solo')=>{
   net.mode=role;net.slot=role==='guest'?1:0;
   const weapons=[],submit=draw;
   draw=(shape,x,y,z,sx,sy,sz,color,...transform)=>{
    if(shape.appearanceEquipment)weapons.push({shape:shape.id,z,color:typeof color==='string'?color:color.key,
     triangles:shape.geometry.attributes.position.count/3});
    return submit(shape,x,y,z,sx,sy,sz,color,...transform);
   };
   try{
    presentGameplayAppearance();startDraw(true,true);beginBannerFrame();
    const foreign=otherAllyColor(net.slot===0?1:0);
    const local=renderAppearance;
    for(const [id,type,hero,ally,enemy,preset] of [
     [91,'vanguard',true,null,false,local],[92,'vanguard',false,foreign,false,null],
     [93,'lancer',false,null,true,null],[94,'lancer',false,foreign,false,null]
    ])soldier(id-93,0,0,'#ca5668',0,hero,type,0,false,enemy,1,0,
       id===91?'warband':id===94?'regiment':false,ally,0,0,preset,id,'hero');
    finishDraw();finishBannerFrame();
    return {weapons,playerTint:foreign,banners:[...bannerCloths.values()].map(b=>({
     ...b.design,animated:b.wasDeformed})),batchCount:appearanceEquipmentBatches.size};
   }finally{draw=submit;net.mode='solo';net.slot=0;}
  },
  clearance:()=>{
   const results=[];
   for(const time of [0,.12,.83,2.1,8.97]){
    bannerTime=time;
    for(const [id,entry] of bannerCloths){
     if(!entry.vertical)continue;
     deformBanner(entry,id,renderAppearance.bannerAmplitude,renderAppearance.bannerSpeed);
     const displacement=Array.from(entry.positions).filter((_,index)=>index%3===2);
     results.push({minimum:Math.min(...displacement),attached:displacement.slice(0,2),depth:WARBAND_HEM_OFFSET});
    }
   }
   return results;
  },
  replayBenchmark:()=>{
   benchmarkStart({scenario:'visual-showcase',preset:'quick',shadows:'off',sphereMode:'fast'});
   stepFrame(10020);stepFrame(20);stepFrame(30000);
   return JSON.parse(benchmarkJson());
  }
 };
 `+end);
assert.notEqual(instrumented,html);

let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());
async function pageFor(t,options={}){
 const page=await browser.newPage({viewport:{width:900,height:600},...options});
 t.after(()=>page.close());
 await openFixture(page,instrumented);
 return page;
}
const contents=async name=>JSON.parse(await readFile(new URL(name,fixtures),'utf8'));
async function upload(page,id,data){
 await page.evaluate(()=>{document.getElementById('appearanceNotice').hidden=true;});
 await page.locator('#'+id).setInputFiles({name:'appearance.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 // The fixture advances requestAnimationFrame only when a test steps it.
 await page.waitForFunction(()=>!document.getElementById('appearanceNotice').hidden,null,{polling:25});
}
function setting(page,id,value){
 return page.evaluate(([id,value])=>{
  const input=document.getElementById(id);
  input.value=value;
  input.dispatchEvent(new Event(input.type==='range'?'input':'change',{bubbles:true}));
 },[id,value]);
}

test('independent Showcase mounts only in its own mode and cleans every banner and batch on repeated exit',async t=>{
 const page=await pageFor(t,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 assert.equal(await page.locator('#visualShowcasePanel,#battlePerformanceLab,#benchmarkPanel').count(),0);
 for(let cycle=0;cycle<3;cycle++){
  await page.locator('#startShowcase').tap();
  for(const population of [50,100,200]){
   await setting(page,'population',String(population));
   const status=await page.evaluate(()=>{const state=__VEILWARDS_DEV__.read();stepFrame();
    return {phase:state.phase,run:state.run,training:state.training,enemies:state.enemies.length,queue:state.queue.length,
     figures:state.squads.reduce((n,s)=>n+s.soldiers+Number(s.archetype!=='regiment'),0),ai:state.aiOwners.length};
   });
   assert.deepEqual(status,{phase:'showcase',run:null,training:false,enemies:0,queue:0,figures:population,ai:0});
  }
  assert.equal(await page.locator('#battlePerformanceLab').count(),0);
  assert.equal(await page.evaluate(()=>visualIntegration.resources().cloths),39);
  await page.locator('#exitShowcase').tap();
  assert.equal(await page.locator('#visualShowcasePanel,#battlePerformanceLab,#benchmarkPanel').count(),0);
  const released=await page.evaluate(()=>visualIntegration.resources());
  for(const key of ['cloths','bannerMaterials','spheres','silhouettes','equipment','pools'])assert.equal(released[key],0,key);
 }
 await page.locator('#startTraining').tap();
 assert.equal(await page.locator('#battlePerformanceLab').count(),1);
 await page.evaluate(()=>document.getElementById('battlePerformanceLab').click());
 assert.equal(await page.locator('#benchmarkPanel').count(),1);
 await page.evaluate(()=>document.getElementById('resetBtn').click());
 assert.equal(await page.locator('#visualShowcasePanel,#battlePerformanceLab,#benchmarkPanel').count(),0);
 assert.equal(await page.evaluate(()=>__VEILWARDS_DEV__.runtimeFailure().fatal),null);
});

test('VIS-03 through VIS-04C imports retain supported values and export losslessly into fresh storage',async t=>{
 const page=await pageFor(t);
 await page.locator('#startShowcase').click();
 for(const name of ['vis-03.json','example-preset.json','vis-04a.json','vis-04b.json','vis-04c.json']){
  const file=await contents(name),legacy=file.preset?.appearance??file;
  await page.evaluate(()=>{document.getElementById('appearanceNotice').hidden=true;});
  await upload(page,'appearanceFile',legacy);
  assert.match(await page.locator('#appearanceNotice').textContent(),/Appearance restored/);
  const app=await page.evaluate(()=>visualIntegration.appearance());
  assert.deepEqual(app.materials.regiment.uniform,legacy.materials.regiment.uniform);
  assert.equal(app.bannerMode,legacy.bannerMode);
  assert.equal(app.regimentWidth,legacy.regimentWidth);
  assert.equal(app.swordModel,legacy.swordModel??'original');
  if(legacy.version==='visual-showcase-03'){
   assert.equal(app.weapons.mode,'legacy');assert.deepEqual(app.weapons.legacy.lone,legacy.materials.lone.weapons);
  }else assert.deepEqual(app.weapons,legacy.weapons);
 }
 const download=page.waitForEvent('download');
 await page.locator('#exportAppearance').click();
 const exported=JSON.parse(await readFile(await (await download).path(),'utf8'));
 const fresh=await pageFor(t);
 await fresh.locator('#startShowcase').click();
 await upload(fresh,'appearanceFile',exported);
 assert.deepEqual(await fresh.evaluate(()=>visualIntegration.appearance()),exported);
 const library=await contents('example-library.json');
 await upload(fresh,'libraryFile',library);
 const before=await fresh.locator('#presetList option').allTextContents();
 assert.equal(before.length,library.presets.length);
 await fresh.evaluate(()=>{document.getElementById('appearanceNotice').hidden=true;});
 await upload(fresh,'libraryFile',{...library,presets:[...library.presets,{name:'Invalid',appearance:{}}]});
 assert.equal(await fresh.locator('#appearanceNotice').getAttribute('data-error'),'true');
 assert.deepEqual(await fresh.locator('#presetList option').allTextContents(),before);
 const libraryDownload=fresh.waitForEvent('download');
 await fresh.evaluate(()=>document.getElementById('exportLibrary').click());
 const migratedLibrary=JSON.parse(await readFile(await (await libraryDownload).path(),'utf8'));
 const independent=await pageFor(t);
 await independent.locator('#startShowcase').click();
 await upload(independent,'libraryFile',migratedLibrary);
 assert.deepEqual(await independent.locator('#presetList option').allTextContents(),before);
});

test('explicitly applied appearance renders in combat and survives editor changes and application reload',async t=>{
 const page=await pageFor(t);
 await page.locator('#startShowcase').click();
 await upload(page,'presetFile',await contents('example-preset.json'));
 await page.locator('#presetsTab').click();
 await page.locator('#applyGameplayAppearance').click();
 const applied=await page.evaluate(()=>visualIntegration.applied());
 assert.ok(applied);
 await page.locator('#resetAppearance').click();
 await upload(page,'appearanceFile',await contents('vis-04c.json'));
 assert.deepEqual(await page.evaluate(()=>visualIntegration.applied()),applied);
 await page.locator('#exitShowcase').click();
 await page.reload();
 await page.waitForFunction(()=>!!window.visualIntegration,null,{polling:25});
 assert.deepEqual(await page.evaluate(()=>visualIntegration.applied()),applied);
 await page.locator('#startSolo').click();
 await page.locator('.draftChoice').filter({hasText:'Soldiers only'}).click();
 await page.evaluate(()=>stepFrame(1000));
 assert.equal(await page.locator('#visualShowcasePanel,#battlePerformanceLab,#benchmarkPanel').count(),0);
 assert.equal(await page.locator('#netPerf').isVisible(),false);
 const {terrain,resources,geometry}=await page.evaluate(()=>({
  terrain:visualIntegration.terrain(),resources:visualIntegration.resources(),geometry:visualIntegration.geometry()
 }));
 assert.deepEqual(terrain,{flat:false,sky:'192124'});
 assert.ok(resources.cloths>0&&resources.silhouettes>0&&resources.spheres>0);
 assert.ok(geometry.rows.some(row=>row.color===applied.materials.hero.uniform.master.slice(1)));
});

test('semantic attachment geometry, banner clearance, movement and Showcase Lab share the production frame',async t=>{
 const page=await pageFor(t);
 await page.locator('#startShowcase').click();
 const source=await contents('vis-04c.json');
 source.swordAttachment='adjusted';
 source.weapons.colors.lance.tip={hex:'#ff00ff',hsl:{hue:300,saturation:100,lightness:50}};
 for(const [group,hex,hue] of [['head','#ff0000',0],['helmet','#00ff00',120],['mitts','#0000ff',240]]){
  source.materials.regiment[group]={master:hex,hsl:{hue,saturation:100,lightness:50},darker:0,lighter:0,exposed:0};
 }
 await upload(page,'appearanceFile',source);
 const geometry=await page.evaluate(()=>{stepFrame();return visualIntegration.geometry();});
 assert.ok(geometry.rows.some(row=>row.shape===geometry.head&&row.color==='ff0000'));
 assert.ok(geometry.rows.some(row=>row.shape===geometry.helmet&&row.color==='00ff00'));
 assert.ok(geometry.rows.some(row=>row.shape===geometry.mitt&&row.color==='0000ff'));
 assert.equal(geometry.rows.filter(row=>row.color==='ff00ff').length,2,'spearhead and collar share Tip');
 assert.ok(geometry.rows.some(row=>row.shape===geometry.shaft&&row.triangles===28));
 const refined=geometry.rows.find(row=>geometry.sword.includes(row.shape));
 assert.ok(refined&&refined.z>.195);
 await setting(page,'swordAttachment','vis04a');
 const prior=await page.evaluate(()=>visualIntegration.geometry());
 assert.equal(prior.rows.find(row=>prior.sword.includes(row.shape)).z,.195);
 await setting(page,'bannerAmplitude','0.40');
 const clearance=await page.evaluate(()=>{stepFrame();return visualIntegration.clearance();});
 assert.ok(clearance.length>=25);
 for(const sample of clearance){
  assert.ok(sample.minimum>=0);
  assert.deepEqual(sample.attached,[0,0]);
  assert.ok(sample.depth>.035/2&&sample.depth<.046/2);
 }
 await setting(page,'terrainLayout','battlefield');
 assert.equal(await page.evaluate(()=>visualIntegration.terrain().flat),false);
 await setting(page,'unitPicker','0');
 const position=await page.evaluate(()=>{
  const unit=__VEILWARDS_DEV__.read().squads[0],start=unit.x;
  if(!visualIntegration.command(4,10,true))throw Error('Move was rejected');
  for(let i=0;i<25;i++)stepFrame(60);
  return [start,unit.x];
 });
 assert.ok(position[1]>position[0]);
 const report=await page.evaluate(()=>visualIntegration.replayBenchmark());
 assert.equal(report.status,'complete');
 assert.equal(report.scenario.id,'visual-showcase');
 assert.ok(report.captures[0].renderer.animatedBannerCloths.mean>0);
});

test('WebGL restoration rebuilds Showcase artwork and equipment without duplicating carriers',{timeout:25000},async t=>{
 const page=await pageFor(t);
 await page.locator('#startShowcase').click();
 await upload(page,'appearanceFile',await contents('vis-04c.json'));
 const result=await page.evaluate(async()=>{
  const canvas=document.getElementById('scene'),renderer=__VEILWARDS_DEV__.rendererInstance;
  stepFrame();
  const before=visualIntegration.resources();
  const wait=type=>new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Missing '+type)),8000);
   canvas.addEventListener(type,()=>{clearTimeout(timer);resolve();},{once:true});
  });
  const extension=renderer.getContext().getExtension('WEBGL_lose_context');
  if(!extension)throw Error('Missing WEBGL_lose_context');
  const lost=wait('webglcontextlost');
  extension.loseContext();
  await lost;
  // Match the inherited recovery fixtures and allow Chromium to process the loss.
  await new Promise(resolve=>setTimeout(resolve,80));
  const restored=wait('webglcontextrestored');
  extension.restoreContext();
  await restored;
  stepFrame();
  return {before,after:visualIntegration.resources(),error:renderer.getContext().getError(),
   fatal:__VEILWARDS_DEV__.runtimeFailure().fatal};
 });
 assert.equal(result.error,0);
 assert.equal(result.fatal,null);
 assert.deepEqual(result.after,result.before);
});

test('Hero Focus poses the active gameplay refined sword through the shared batch and stays out of Showcase',async t=>{
 const page=await pageFor(t);
 await page.locator('#startShowcase').click();
 const raw=await contents('example-preset.json');
 raw.preset.appearance.swordModel='refined';raw.preset.appearance.swordAttachment='adjusted';
 await upload(page,'presetFile',raw);
 await page.locator('#presetsTab').click();
 await page.locator('#applyGameplayAppearance').click();
 assert.equal(await page.locator('#focusEnter,#focusExit,#focusTouch,[id=focusTraceExport]').evaluateAll(nodes=>nodes.every(node=>node.hidden)),true);
 await page.locator('#exitShowcase').click();
 await page.locator('#startSolo').click();
 await page.locator('.draftChoice').filter({hasText:'Lone'}).click();
 await page.evaluate(()=>{__VEILWARDS_DEV__.setShadows(false);stepFrame(50);visualIntegration.focusTarget();});
 await page.keyboard.press('f');
 await page.locator('#focusExit').waitFor();
 const before=await page.evaluate(()=>visualIntegration.focusEquipment());
 assert.ok(before.sword&&before.meshes>0);
 assert.equal(before.cast,null);
 await page.keyboard.down('d');
 await page.evaluate(()=>{stepFrame(50);stepFrame(50);});
 await page.keyboard.up('d');
 await page.keyboard.press('e');
 const attack=await page.evaluate(()=>{
  for(let i=0;i<9;i++)stepFrame(50);
  return visualIntegration.focusEquipment();
 });
 assert.equal(attack.cast,1);
 assert.equal(attack.hit,true);
 assert.equal(attack.sword.id,before.sword.id);
 assert.notDeepEqual(attack.sword.angles,before.sword.angles);
 assert.ok(attack.meshes>0);assert.equal(attack.glError,0);
 assert.ok(attack.trailError!==null&&attack.trailError<.02,'trail ends at the actual rendered blade tip');
 const pooled=await page.evaluate(()=>{
  __VEILWARDS_DEV__.setFigureSilhouetteInstancing(false);
  return visualIntegration.focusEquipment();
 });
 assert.ok(pooled.matrix.every((value,index)=>Math.abs(value-attack.matrix[index])<1e-6));
 await page.locator('#focusExit').click();
 assert.equal(await page.locator('#focusTouch,#focusExit').evaluateAll(nodes=>nodes.every(node=>node.hidden)),true);
 await page.locator('#resetBtn').click();
 await page.locator('#startShowcase').click();
 assert.equal(await page.locator('#focusEnter,#focusExit,#focusTouch').evaluateAll(nodes=>nodes.every(node=>node.hidden)),true);
 assert.equal(await page.evaluate(()=>__VEILWARDS_DEV__.runtimeFailure().fatal),null);
});


test('production equipment survives fresh storage, legacy presets and restoring colors in Solo and peer views',async t=>{
 const page=await pageFor(t,{viewport:{width:844,height:390}});
 const play=async()=>{
  await page.locator('#startSolo').click();
  await page.locator('.draftChoice').filter({hasText:'Lone'}).click();
  await page.evaluate(()=>{__VEILWARDS_DEV__.setShadows(false);stepFrame(50);});
 };
 const inventory=async()=>await page.evaluate(()=>visualIntegration.defaults());
 const verify=result=>{
  const [hero,peer,enemy,ally]=result.weapons;
  assert.match(hero.shape,/:sword:/);assert.match(peer.shape,/:sword:/);
  assert.ok(Math.abs(hero.z-.245)<1e-6);assert.ok(Math.abs(peer.z-.195*.515)<1e-6);
  assert.equal(enemy.triangles,28);assert.equal(ally.triangles,28);
  assert.equal(enemy.color,'#b64b5b');assert.notEqual(ally.color,'#e0d3c0');
  assert.equal(result.banners.length,2);
  assert.ok(result.banners.every(b=>b.animated));assert.ok(result.batchCount>=3);
 };
 await play();
 assert.equal(await page.evaluate(()=>visualIntegration.applied()),null);
 const fresh=await inventory();verify(fresh);
 await page.locator('#resetBtn').click();
 await page.locator('#startShowcase').click();
 const old=await contents('example-preset.json');
 old.preset.appearance.swordModel='original';old.preset.appearance.swordAttachment='vis04a';
 old.preset.appearance.bannerMode='legacy';old.preset.appearance.warbandEnabled=false;
 await upload(page,'presetFile',old);
 await page.locator('#presetsTab').click();
 await page.locator('#applyGameplayAppearance').click();
 await page.locator('#exitShowcase').click();
 await play();
 const applied=await page.evaluate(()=>visualIntegration.applied());
 assert.equal(applied.swordModel,'original');assert.equal(applied.swordAttachment,'vis04a');
 verify(await inventory());
 const guest=await page.evaluate(()=>visualIntegration.defaults('guest'));verify(guest);
 assert.ok(guest.banners.some(b=>b.family==='regiment'&&b.colors[0]!=='#246a73'));
 await page.locator('#resetBtn').click();
 await page.locator('#startShowcase').click();
 await page.locator('#presetsTab').click();
 await page.locator('#clearGameplayAppearance').click();
 await page.locator('#exitShowcase').click();
 await play();
 assert.equal(await page.evaluate(()=>visualIntegration.applied()),null);
 assert.deepEqual(await inventory(),fresh);
});
