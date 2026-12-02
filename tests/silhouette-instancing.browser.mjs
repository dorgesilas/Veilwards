import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {assertMatched,buildName,chromium,launchOptions,openFixture} from './silhouette-fixture.mjs';

const candidate=await readFile(new URL('../dist/'+buildName,import.meta.url),'utf8');
const baseline=process.env.OPT04C_BASELINE_DIR?
 await readFile(join(process.env.OPT04C_BASELINE_DIR,'dist','Veilwards_v4.48_Solo.html'),'utf8'):candidate;

test('mixed classes and owners preserve silhouettes, motion, color, outlines and lifecycle',async t=>{
 const browser=await chromium.launch(launchOptions);
 try{
  const context=await browser.newContext({viewport:{width:640,height:360}});
  const results=[];
  for(const [index,html] of [baseline,candidate].entries()){
   const page=await context.newPage();
   await openFixture(page,html,{instanced:index===1});
   results.push(await page.evaluate(()=>silhouetteLab.lifecycle()));
   await page.close();
  }
  const [pooled,instanced]=results;
  assert.ok(instanced.prior>0);
  assert.equal(instanced.prior,instanced.disposal);
  const visual=process.env.OPT04C_VISUAL_DIR;
  if(visual)await mkdir(visual,{recursive:true});
  for(const [name,after] of Object.entries(instanced.frames)){
   const before=pooled.frames[name];
   assertMatched(before,after);
   if(visual){
    for(const [side,frame] of [['baseline',before],['candidate',after]])
     await writeFile(join(visual,name+'-'+side+'.png'),Buffer.from(frame.png.split(',')[1],'base64'));
   }
   t.diagnostic(`${name}: ${before.calls} → ${after.calls} draws, ${after.parts.length} silhouette parts`);
  }
  const f=instanced.frames;
  assert.equal(Object.keys(f.mixed.groups).length,4);
  assert.ok(f.mixed.groups.cape.instances>0);
  assert.ok(f.mixed.groups.body.mixed>0);
  assert.equal(f.mixed.groups.body.batches,16);
  assert.ok(f.mixed.passes.mask>0);
  assert.equal(f.unselected.passes.mask+f.unselected.passes.composite,0);
  assert.notDeepEqual(f['moving-attacking-flash'].parts,f.mixed.parts);
  assert.notDeepEqual(f['moving-attacking-flash'].parts,f['attack-recovered'].parts);
  assert.ok(f.casualties.parts.length<f.resurrected.parts.length);
  assert.ok(f.respawned.parts.length>f.retired.parts.length);
  assert.ok(f.recruited.parts.length>f.retired.parts.length);
  assert.equal(f['shadows-off'].passes.shadow,0);
  assert.equal(f.cleared.retained+f.cleared.parts.length,0);
  assert.ok(f['normal-map-replacement'].parts.length>0);
 }finally{await browser.close();}
});

test('independent colors share one batch and GPU buffers grow, shrink and dispose safely',async()=>{
 const browser=await chromium.launch(launchOptions);
 try{
  const page=await browser.newPage({viewport:{width:480,height:270}});
  await openFixture(page,candidate);
  const {initial,grown,shrunk,restored,fallback,disposed,deleted,activeUploads}=await page.evaluate(()=>silhouetteLab.synthetic());
  assert.equal(initial.groups.body.mixed,1);
  assert.equal(initial.groups.body.batches,1);
  assert.equal(initial.capacity,32);
  assert.equal(grown.capacity,128);
  assert.equal(grown.groups.body.instances,70);
  assert.equal(grown.groups.head.pooled,1);
  assert.equal(grown.groups.hat.pooled,1);
  assert.equal(grown.parts.length,72);
  assert.equal(shrunk.groups.body.instances,3);
  assert.deepEqual(activeUploads.sort((a,b)=>a-b),[9,48]);
  assert.equal(fallback.retained,0);
  assert.equal(fallback.groups.body.pooled,70);
  assert.equal(disposed,1);
  assert.equal(deleted,4); // Two GPU attributes on each previously rendered batch.
  assertMatched(fallback,restored);
  assert.deepEqual(grown.parts,restored.parts);
 }finally{await browser.close();}
});
