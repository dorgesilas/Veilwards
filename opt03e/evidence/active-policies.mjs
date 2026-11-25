import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const [baseDir,candidateDir]=process.argv.slice(2);
const {buildName,chromium,launchOptions,openFixture}=await import(pathToFileURL(join(candidateDir,'tests/silhouette-fixture.mjs')));
const end='requestAnimationFrame(frame);\n})();';
const builds=await Promise.all([baseDir,candidateDir].map(async dir=>{
 const html=await readFile(join(dir,'dist',buildName),'utf8');
 assert.ok(html.includes(end));
 return html.replace(end,'Object.assign(BENCHMARK_PRESETS.quick,{warmupMs:0,durationMs:1000});\n'+end);
}));
const browser=await chromium.launch(launchOptions);
try {
 for(const [name,options] of [
  ['Full/Pooled/Balanced',{sphereMode:'full',sphereReceivers:'full',terrainMode:'pooled',figureSilhouetteMode:'pooled',renderResolution:'balanced'}],
  ['Fast/Batched/Balanced × 75%',{sphereMode:'fast',sphereReceivers:'selective',terrainMode:'batched',
   figureSilhouetteMode:'instanced',renderResolution:'balanced',renderVariant:'framebuffer-75'}]
 ]){
  const results=[];
  for(const html of builds){
   const page=await browser.newPage({viewport:{width:480,height:270}});
   await openFixture(page,html);
   const result=await page.evaluate(options=>{
    const dev=window.__VEILWARDS_DEV__,{benchmark,rendererInstance:r}=dev;
    let rendered=0;
    const prior=r.render;
    r.render=function(scene,...args){
     if(scene===dev.scene)rendered++;
     return prior.call(this,scene,...args);
    };
    benchmark.start({scenario:'training-50-idle',shadows:'on',...options});
    dev.select(dev.read().squads[0].id);
    stepFrame(100);
    for(let i=0;i<2;i++)stepFrame(1000/60);
    const count=rendered;
    stepFrame(1000/60);
    if(rendered!==count+1||benchmark.status().phase!=='capture')throw Error('No shared active render');
    const gl=r.getContext(),{drawingBufferWidth:w,drawingBufferHeight:h}=gl;
    const rgba=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
    const row={w,h,ratio:r.getPixelRatio(),calls:r.info.render.calls,triangles:r.info.render.triangles,
     image:rgba.toBase64(),state:JSON.stringify(dev.read()),time:performance.now(),glError:gl.getError()};
    benchmark.stop();
    row.settings=JSON.parse(benchmark.exportJson()).captures[0].settings;
    return row;
   },options);
   await page.close();
   results.push(result);
  }
  const [before,after]=results;
  assert.deepEqual(after,before,name);
  assert.equal(after.glError,0,name);
  assert.equal(after.ratio,options.renderVariant?1.2*.75:1.2,name);
  assert.equal(after.settings.terrainMode,options.terrainMode,name);
  assert.equal(after.settings.figureSilhouetteMode,options.figureSilhouetteMode,name);
  assert.equal(after.settings.sphereMode,options.sphereMode,name);
  const {w,h,ratio,calls,triangles,image,state,time}=after;
  console.log(JSON.stringify({name,w,h,ratio,calls,triangles,time,
   changedPixels:0,rgbaSha256:createHash('sha256').update(image,'base64').digest('hex'),
   stateSha256:createHash('sha256').update(state).digest('hex')}));
 }
}finally{await browser.close();}
