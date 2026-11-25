// Matched framebuffer comparisons through the existing seeded Lab fixtures.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildName,chromium,launchOptions,openFixture} from '../tests/silhouette-fixture.mjs';

const [base,candidate,kind,out]=process.argv.slice(2);
assert(base&&candidate&&['fixed','wall'].includes(kind)&&out,
 'Usage: node tools/opt-04d-lab.mjs BASELINE CANDIDATE fixed|wall OUTPUT_DIR');
const fixed=kind==='fixed';
const builds=await Promise.all([base,candidate].map(p=>readFile(join(p,'dist',buildName),'utf8')));
const modes=['auto','high','balanced-high','balanced','performance'];
const results=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch(launchOptions);
try{
 const context=await browser.newContext({viewport:{width:480,height:270},deviceScaleFactor:2.75,hasTouch:true,isMobile:true});
 const scenarios=['training-100-active','training-200-active','encounter-active'];
 for(const [i,name] of scenarios.entries()){
  const candidateModes=i%2?modes.slice().reverse():modes;
  const variants=[['baseline','auto'],...candidateModes.map(mode=>['candidate',mode])];
  // Auto and High are identical at this native DPR. Keep wall comparisons lean.
  for(const [side,mode] of fixed?variants:variants.filter(([,mode])=>mode!=='high')){
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   await openFixture(page,builds[Number(side==='candidate')],{fixed});
   await page.evaluate(({name,fixed,mode})=>silhouetteLab.start(name,!fixed,'instanced',mode),{name,fixed,mode});
   let inventory=null;
   if(fixed){
    const {png,parts,...counts}=await page.evaluate(()=>{
     for(let i=0;i<6;i++)stepFrame();
     return silhouetteLab.sample();
    });
    assert.equal(counts.glError,0);
    inventory=counts;
    await writeFile(join(out,name+'-'+side+'-'+mode+'.png'),Buffer.from(png.split(',')[1],'base64'));
    await page.evaluate(()=>stepFrame(400));
   }else{
    await page.waitForFunction(()=>window.__VEILWARDS_DEV__.benchmark.status().phase==='complete',null,{polling:150,timeout:30000});
   }
   const report=await page.evaluate(()=>JSON.parse(window.__VEILWARDS_DEV__.benchmark.exportJson()));
   assert.equal(report.status,'complete');assert.deepEqual(errors,[]);
   const {settings}=report.captures[0];
   assert.equal(settings.renderPixelRatio,{'auto':1.6,high:1.6,'balanced-high':1.4,balanced:1.2,performance:1}[mode]);
   if(side==='candidate')assert.equal(settings.renderResolution,mode);
   if(inventory){
    const a=results.find(e=>e.name===name)?.inventory;
    if(a){
     assert.equal(inventory.calls,a.calls);assert.equal(inventory.triangles,a.triangles);
     assert.deepEqual(inventory.passes,a.passes);
    }
   }
   results.push({name,side,mode,inventory,report});
   await writeFile(join(out,kind+'.json'),JSON.stringify(results,null,2)+'\n');
   console.log(name,side,mode,settings.framebuffer,inventory?.calls??report.captures[0].renderer.calls.mean);
   await page.close();
  }
 }
}finally{await browser.close();}
