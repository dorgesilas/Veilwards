import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const [candidateDir]=process.argv.slice(2);
const {buildName,chromium,launchOptions,openFixture}=await import(pathToFileURL(join(candidateDir,'tests/silhouette-fixture.mjs')));

const html=await readFile(join(candidateDir,'dist',buildName),'utf8');
const browser=await chromium.launch(launchOptions);
try {
 const page=await browser.newPage({viewport:{width:480,height:270}});
 await openFixture(page,html);
 const result=await page.evaluate(()=>{
  const dev=window.__VEILWARDS_DEV__,{benchmark,rendererInstance:r}=dev;
  let frames=0,fail=false;
  const prior=r.render;
  r.render=function(scene,...args){
   if(scene===dev.scene){
    if(fail){fail=false;throw Error('injected shader submission failure');}
    frames++;
   }
   return prior.call(this,scene,...args);
  };
  const resume=()=>[250,1000/120,1000/120].map(delta=>{
   const before=frames;stepFrame(delta);return frames-before;
  });
  const start=()=>{
   benchmark.start({scenario:'training-50-idle',shadows:'on',renderResolution:'performance'});
   stepFrame(10020);stepFrame();
   if(benchmark.status().phase!=='capture')throw Error('Capture was not active');
  };
  start();
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  document.dispatchEvent(new Event('visibilitychange'));
  const hidden=JSON.parse(benchmark.exportJson()).status;
  delete document.hidden;
  const afterHidden=resume();
  start();
  fail=true;
  let error;
  try{stepFrame(20);}catch(e){error=e.message;}
  const failed=JSON.parse(benchmark.exportJson()).status;
  return {hidden,afterHidden,failed,error,afterFailed:resume()};
 });
 assert.deepEqual(result,{hidden:'page-hidden',afterHidden:[1,0,1],failed:'render-failed',
  error:'injected shader submission failure',afterFailed:[1,0,1]});
 console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}
