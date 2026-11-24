import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import test from 'node:test';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright-core');
const three=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
const solo=await readFile(new URL('../dist/Veilwards_opt-02c_Solo.html',import.meta.url),'utf8');
const html=solo.replace('requestAnimationFrame(frame);\n})();',`
 window.terrainTest={
  measure(){
   const visible=scene.children.filter(obj=>obj.visible);
   const ground=visible.filter(obj=>obj.name==='Ordinary terrain batch'||
    obj.geometry===cube.geometry&&GROUND_TILE_COLORS.some(color=>obj.material===paintedBlockMaterial(color)));
   const ink=visible.filter(obj=>obj.name==='Ordinary terrain receiver batch');
   const tiles=[],matrix=new THREE.Matrix4();
   for(const obj of ground){
    if(obj.isInstancedMesh)for(let i=0;i<obj.count;i++){
     obj.getMatrixAt(i,matrix);tiles.push([obj.material.color.getHexString(),...matrix.elements]);
    }
    else tiles.push([obj.material.color.getHexString(),...obj.matrix.elements]);
   }
   return {tiles:tiles.map(tile=>tile.map(v=>typeof v==='number'?Math.round(v*1e5)/1e5:v)).sort(),
    writes:ordinaryTerrainFrame.matrixWrites,ink:ink.length,receivers:ordinaryTerrainFrame.receiverInstances,
    calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,outline:selectedOutlineParts,
    png:canvas.toDataURL()};
  },
  capture(batched){
   terrainBatchingEnabled=batched;render();return this.measure();
  },
  prepareNormal(){
   $('soloAiCount').value='3';startSoloWithAI(benchmarkDraftRandom());draftPick(0,'regiment');
   setSelected(state.squads.find(unit=>unit.owner===0).id);
   state.paused=true;
  },
  camera(){
   turnCamera(.58);const center={x:canvas.clientWidth/2,y:canvas.clientHeight/2};
   zoomCameraAt(.87,center);panCameraPixels(center,{x:center.x+26,y:center.y-18});
  },
  ripple(){
   state.time=0;queueTerrainImpact({x:7,z:6,heading:0},'sweep',2);
   state.time=.73;
  },
  recover(){
   state.time=5;
  },
  resetTraining(){resetTrainingCombatTest();},
  picker(type){
   const squad=state.squads.find(unit=>unit.owner===0),offset=formationLayout(squad).soldiers[0];
   const p=project(squad.x+offset[0],terrain(squad.x,squad.z)+.32,squad.z+offset[1]);
   const rect=canvas.getBoundingClientRect();
   setSelected(-1);
   for(const event of ['pointerdown','pointerup'])canvas.dispatchEvent(new PointerEvent(event,{
    clientX:rect.left+p.x,clientY:rect.top+p.y,pointerId:4,pointerType:type,bubbles:true,button:0
   }));
   return {selected,expected:squad.id,tile:pickTile(p)};
  },
  faded(){
   const key=[...obstacles][0];
   const [x,z]=key.split(',').map(Number);
   occluderOpacity.set(key,.33);
   startDraw(false);drawTerrain(null);finishDraw();
   const [px,,pz]=world(x,0,z);
   const block=scene.children.find(obj=>obj.visible&&!obj.isInstancedMesh&&obj.geometry===cube.geometry&&
    obj.position.x===px&&obj.position.z===pz&&obj.scale.y>TERRAIN_SHADOW_CASTER_HEIGHT);
   return {opacity:block.material[0].opacity,receiver:block.userData.shadowReceiver.visible,cast:block.castShadow};
  },
  synthetic(){
   const gl=renderer.getContext(),original=gl.deleteBuffer;
   let deletions=0;gl.deleteBuffer=function(buffer){deletions++;return original.call(this,buffer);};
   const normal=terrainRenderLayout(false),results=[];
   const specs=[[1,1,0],[3,7,3],[24,17,11],[4,2,1],[4,2,3],[0,0,0]];
   try{
    for(const [width,height,raised] of specs){
     const layout=buildTerrainRenderLayout({width,height,training:false,
      heightAt:(x,z)=>z*width+x<raised?1.3:(x+z)%3*.15,isRaised:(x,z)=>z*width+x<raised,
      positionAt:(x,y,z)=>[x-width/2,y,z-height/2]});
     const previous=scene.children.filter(obj=>obj.name.startsWith('Ordinary terrain'));
     let disposed=0;for(const obj of previous)obj.addEventListener('dispose',()=>disposed++);
     const beforeDeletes=deletions;
     startDraw(false);drawTerrain(null,layout);finishDraw();renderer.render(scene,camera);
     const base=scene.children.filter(obj=>obj.name==='Ordinary terrain batch');
     const ink=scene.children.filter(obj=>obj.name==='Ordinary terrain receiver batch');
     results.push({total:width*height,raised,tiles:ordinaryTerrainFrame.tiles,capacity:ordinaryTerrainFrame.capacity,
      pairs:base.length,shared:base.every((obj,i)=>obj.instanceMatrix===ink[i].instanceMatrix&&!obj.castShadow&&!ink[i].castShadow),
      previous:previous.length,disposed,deletes:deletions-beforeDeletes,detached:previous.every(obj=>!obj.parent)});
    }
    startDraw(false);drawTerrain(null,normal);finishDraw();
    return results;
   }finally{gl.deleteBuffer=original;}
  }
 };
 requestAnimationFrame(frame);
 })();`);
assert.notEqual(html,solo);

test('terrain keeps matched geometry, ripples, shadows and input through map and renderer switches',async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const context=await browser.newContext({viewport:{width:640,height:360},hasTouch:true,isMobile:true});
  const page=await context.newPage(),url='http://veilwards.test/';
  await page.route(url,r=>r.fulfill({contentType:'text/html',body:html}));
  await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async r=>{
   const name=new URL(r.request().url()).pathname.split('/').pop();
   await r.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(join(three,name))});
  });
  await page.addInitScript(()=>{requestAnimationFrame=()=>0;});
  await page.goto(url);
  await page.waitForFunction(()=>!!window.terrainTest,null,{polling:50});
  const result=await page.evaluate(()=>{
   const dev=window.__VEILWARDS_DEV__,t=terrainTest,frames={},pick={};
   const pair=name=>{frames[name]=[t.capture(false),t.capture(true)];};
   document.getElementById('startTraining').click();
   pair('empty');
   pair('still');
   t.ripple();pair('ripple');
   pair('ripple-held');
   t.recover();pair('recovered');
   t.resetTraining();pair('training-reset');
   const training=dev.scene.children.filter(obj=>obj.name.startsWith('Ordinary terrain'));
   let disposed=0;for(const obj of training)obj.addEventListener('dispose',()=>disposed++);
   t.prepareNormal();pair('normal');
   t.camera();pair('rotated-panned-zoomed');
   for(const type of ['mouse','touch']){
    t.capture(false);const pooled=t.picker(type);t.capture(true);pick[type]=[pooled,t.picker(type)];
   }
   dev.setReceiverPolicy(false);pair('full');
   dev.setShadows(false);pair('shadows-off');
   dev.setShadows(true);pair('shadows-restored');
   const faded=t.faded();
   const synthetic=t.synthetic();
   return {frames,pick,disposed,faded,synthetic,glError:dev.rendererInstance.getContext().getError()};
  });
  assert.equal(result.glError,0);
  assert.equal(result.disposed,4);
  for(const [name,[pooled,batched]] of Object.entries(result.frames)){
   assert.deepEqual(batched.tiles,pooled.tiles,name);
   assert.equal(batched.triangles,pooled.triangles,name);
   assert.equal(batched.outline,pooled.outline,name);
   assert.equal(pooled.calls-batched.calls,(batched.tiles.length-2)*(batched.ink?3:1),name);
   assert.equal(batched.receivers,batched.ink?batched.tiles.length:0,name);
  }
  assert.ok(result.frames.ripple[1].writes>0);
  assert.notDeepEqual(result.frames.ripple[1].tiles,result.frames.still[1].tiles);
  assert.equal(result.frames.still[1].writes,0);
  assert.equal(result.frames['ripple-held'][1].writes,0);
  assert.ok(result.frames.recovered[1].writes>0);
  assert.deepEqual(result.frames.recovered[1].tiles,result.frames.still[1].tiles);
  assert.deepEqual(result.frames['training-reset'][1].tiles,result.frames.still[1].tiles);
  assert.deepEqual(result.faded,{opacity:.33,receiver:false,cast:true});
  for(const [a,b] of Object.values(result.pick)){
   assert.deepEqual(a,b);
   assert.equal(a.selected,a.expected);
  }
  for(const layout of result.synthetic){
   assert.equal(layout.tiles,layout.total-layout.raised);
   assert.equal(layout.capacity,layout.tiles);
   assert.equal(layout.pairs,Math.min(2,layout.tiles));
   assert.ok(layout.shared&&layout.detached);
   assert.equal(layout.previous,layout.disposed);
   assert.equal(layout.deletes,layout.previous/2);
  }
  if(process.env.OPT04B_VISUAL_DIR){
   await mkdir(process.env.OPT04B_VISUAL_DIR,{recursive:true});
   for(const [name,pair] of Object.entries(result.frames))
    for(const [index,frame] of pair.entries())
     await writeFile(join(process.env.OPT04B_VISUAL_DIR,name+'-'+(index?'batched':'pooled')+'.png'),Buffer.from(frame.png.split(',')[1],'base64'));
  }
 }finally{await browser.close();}
});
