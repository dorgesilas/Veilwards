// Isolated follow-up to the noisy no-shadow stone row. Run after other checks.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const runs=[];
 for(const variant of ['stone','C02','C02','stone']){
  const p=await browser.newPage({viewport:{width:720,height:450}});
  await p.route('**/*',r=>r.fulfill({body:fs.readFileSync(process.argv[variant==='C02'?2:3]),contentType:'text/html'}));
  await p.goto('http://localhost/?envTest=1&treatment='+variant);await p.waitForFunction(()=>window.lab);
  const result=await p.evaluate(()=>{
   const gl=lab.renderer.getContext(),pixel=new Uint8Array(4),times=[];
   lab.quality('auto',false);lab.deploy(200,'combat');
   for(let i=0;i<300;i++)lab.tick(1/30);
   for(let i=-3;i<8;i++){
    const start=performance.now();lab.tick(1/30);lab.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    if(i>=0)times.push(performance.now()-start);
   }
   return {times,mean:times.reduce((a,b)=>a+b)/times.length,build:lab.build,positions:JSON.stringify(lab.state.units.map(u=>[u.x,u.z,u.hp,u.attack]))};
  });
  result.digest=crypto.createHash('sha256').update(result.positions).digest('hex');delete result.positions;
  runs.push({variant,...result});await p.close();
 }
 assert(runs.every(r=>r.digest===runs[0].digest));
 console.log(JSON.stringify(runs,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
