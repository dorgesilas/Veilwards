// Run with Playwright and Chromium against the standalone Solo URL.
const {chromium}=require('playwright'),fs=require('node:fs');
const [url,output,frames='10']=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:800,height:500},deviceScaleFactor:1});
  p.on('pageerror',e=>console.error(e));
  await p.goto(url+'?envTest=1');await p.waitForFunction(()=>window.lab);
  const info=await p.evaluate(()=>{
   const gl=lab.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),agent:navigator.userAgent,build:lab.build};
  });
  console.log(info);
  fs.writeFileSync(output,JSON.stringify(info)+'\n');
  // Alternate presentation order. Each replay starts from the same deterministic preset.
  let seq=0;
  for(const n of [0,50,100,200])for(const mode of n?['idle','march','combat']:['idle'])
   for(const quality of ['auto','reduced'])for(const shadow of [true,false]){
    const pair=[];
    for(const view of seq++%2?[true,false]:[false,true]){
     const row=await p.evaluate(async({n,mode,quality,shadow,view,frames})=>{
      const gl=lab.renderer.getContext(),pixel=new Uint8Array(4);
      const step=()=>{
       lab.tick(1/30);lab.render();
       // Serialize GPU work for completed-frame timings, including readback overhead.
       gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      };
      lab.quality(quality,shadow);lab.deploy(n,mode);lab.switchView(view);
      for(let i=0;i<(mode==='combat'?150:24);i++)lab.tick(1/30);
      for(let i=0;i<3;i++)step();
      const totals={},samples=new lab.BenchmarkEvents(performance.now(),frames);
      samples.record(samples.start);
      for(let i=0;i<frames;i++){
       step();samples.record(performance.now());
       for(const [k,v] of Object.entries(lab.stats))totals[k]=(totals[k]||0)+v/frames;
      }
      const ms=(samples.last-samples.start)/frames;
      return {n,mode,quality,shadows:shadow,view,frames,ms,fps:1000/ms,...totals,materials:lab.materials(),
       ...samples.report(samples.last).intervalMs,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
       positions:JSON.stringify(lab.state.units.map(u=>[u.x,u.z,u.attack])),hits:lab.state.hits};
     },{n,mode,quality,shadow,view,frames:Number(frames)});
     pair.push(row);
    }
    if(pair[0].positions!==pair[1].positions)throw Error('Paired simulation drift');
    for(const r of pair){delete r.positions;fs.appendFileSync(output,JSON.stringify(r)+'\n');}
    console.log(n,mode,quality,shadow,pair.map(x=>[x.view,x.ms.toFixed(1),Math.round(x.calls)]));
   }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
