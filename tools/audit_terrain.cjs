// Measure the frozen P01 artifact, then repeat with ONLY its native batching flag off.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const input=fs.readFileSync(process.argv[2]),sha=crypto.createHash('sha256').update(input).digest('hex');
assert.equal(sha,'22c9ee7bc71ecd3090a7d550ee6cc0b01901ba4b60c699fa581cfa768801c517');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const rows=[];
  for(const mode of ['batched','painted','pooled']){
   const p=await browser.newPage({viewport:{width:800,height:500}});
   let body=input.toString();
   if(mode==='pooled'){
    assert.equal(body.split('terrainBatchingEnabled=true').length,2);
    body=body.replace('terrainBatchingEnabled=true','terrainBatchingEnabled=false');
   }
   await p.route('**/*',r=>r.fulfill({body,contentType:'text/html'}));
   await p.goto('http://localhost:3000/?envTest=1');await p.waitForFunction(()=>window.lab);
   const row=await p.evaluate(mode=>{
    const {renderer:r}=lab;
    lab.deploy(0,'idle');lab.switchView(mode==='painted');lab.quality('auto',true);
    lab.render();lab.render();
    const tally={},direct=r.renderBufferDirect,shadow=r.shadowMap.render;
    let depth=false;
    r.shadowMap.render=function(...args){depth=true;try{return shadow.apply(this,args);}finally{depth=false;}};
    r.renderBufferDirect=function(...args){
     const [,,geo,mat,obj]=args;
     const key=depth?'depth':(obj.isInstancedMesh?'ordinary ':'')+(mat.isShadowMaterial?'receiver':Array.isArray(obj.material)?'face groups':'surface');
     const item=tally[key]??={calls:0,triangles:0};
     const {calls,triangles}=r.info.render;
     const result=direct.apply(this,args);
     item.calls+=r.info.render.calls-calls;item.triangles+=r.info.render.triangles-triangles;
     return result;
    };
    lab.render();return {mode,tally,...lab.stats};
   },mode);
   assert.equal(Object.values(row.tally).reduce((s,v)=>s+v.calls,0),row.calls);
   rows.push(row);console.log(row);await p.close();
  }
  assert.equal(rows[0].instances,351);assert.equal(rows[0].calls,1878);assert.equal(rows[1].calls,24);
  fs.writeFileSync(process.argv[3],JSON.stringify({sha,rows},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
