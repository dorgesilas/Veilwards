// Paired fixed and wall-clock captures through the existing Performance Lab.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {assertMatched,buildName,chromium,launchOptions,openFixture} from '../tests/silhouette-fixture.mjs';

const [baseline,candidate,mode,dest]=process.argv.slice(2);
assert(baseline&&candidate&&['fixed','wall'].includes(mode)&&dest,
 'Usage: node tools/opt-04c-lab.mjs BASELINE CANDIDATE fixed|wall OUTPUT_DIR');
const cases=['training-50-idle','training-100-active','training-200-active','companion-ai','encounter-active','mixed'];
const sources=await Promise.all([baseline,candidate].map(root=>readFile(join(root,'dist',buildName),'utf8')));
const fixed=mode==='fixed',results=[];
await mkdir(dest,{recursive:true});
const browser=await chromium.launch(launchOptions);
try{
 const context=await browser.newContext({viewport:{width:640,height:360},deviceScaleFactor:1});
 for(const [i,name] of cases.entries()){
  const pair=[];
  for(const index of i%2?[1,0]:[0,1]){
   const side=index?'candidate':'baseline';
   const page=await context.newPage();
   const errors=[];
   page.on('pageerror',error=>errors.push(String(error)));
   await openFixture(page,sources[index],{fixed,instanced:!!index});
   await page.evaluate(({name,fixed,index})=>silhouetteLab.start(name,!fixed,index?'instanced':'pooled'),{name,fixed,index});
   let inventory=null;
   if(fixed){
    const {png,...counts}=await page.evaluate(()=>{
     for(let frame=0;frame<10;frame++)stepFrame();
     return silhouetteLab.sample();
    });
    inventory=counts;
    await writeFile(join(dest,name+'-'+side+'.png'),Buffer.from(png.split(',')[1],'base64'));
    await page.evaluate(()=>{for(let frame=0;frame<10;frame++)stepFrame();});
   }else{
    await page.waitForFunction(()=>window.__VEILWARDS_DEV__.benchmark.status().phase==='complete',null,{polling:200,timeout:30000});
   }
   const report=await page.evaluate(()=>JSON.parse(window.__VEILWARDS_DEV__.benchmark.exportJson()));
   assert.equal(report.status,'complete');
   assert.deepEqual(errors,[]);
   pair[index]=inventory;
   // The compared logical parts are verified above the report schema.
   if(inventory){
    const {parts,...summary}=inventory;
    results.push({name,side,inventory:{...summary,logicalParts:parts.length},report});
   }else results.push({name,side,report});
   await writeFile(join(dest,mode+'.json'),JSON.stringify(results,null,2)+'\n');
   console.log(name,side,inventory?.calls??report.captures[0].renderer.calls.mean);
   await page.close();
  }
  if(fixed){
   assertMatched(...pair);
   assert.ok(pair[1].silhouette.main<pair[0].silhouette.main,name);
  }
 }
}finally{await browser.close();}
