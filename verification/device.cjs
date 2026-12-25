// Real RAF loop. Serve the exact artifact in a top-level page and a frame.
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
(async()=>{
 const bytes=fs.readFileSync(process.argv[2]);
 const server=http.createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html'});
  res.end(req.url==='/frame'?'<meta name=viewport content="width=device-width,initial-scale=1"><style>*{margin:0;border:0}iframe{width:100%;height:100%}</style><iframe src="/"></iframe>':bytes)
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const [width,height,frame] of [[360,640,false],[412,915,true]]){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1.25});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(120000);
 await p.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:')?r.continue():r.abort());
 const c=await p.context().newCDPSession(p);
 if(!frame)try{await c.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:19,bottom:13,left:4,right:4}})}catch(e){console.log(e.message)}
 await p.goto(origin+(frame?'/frame':'/'));
 const f=frame?p.frames()[1]:p.mainFrame();
 await f.waitForSelector('#reviewToggle');
 await p.waitForTimeout(2800);
 const measure=async()=>{
  const a=await f.evaluate(()=>{
   const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
   return {scene:box('#scene'),fx:box('#fxLayer'),stage:box('#stage'),menu:box('#reviewMenu'),block:document.querySelector('#rotateDevice').open,dpr:devicePixelRatio,doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight]}
  });
  console.log({frame,...a});assert(!a.block);assert.deepEqual(a.scene,a.fx);assert.deepEqual(a.doc,[width,height]);return a
 };
 const a=await measure();assert.equal(a.scene[3],Math.round(.6*a.stage[3]));
 await p.screenshot({path:'../fix/screens/device-'+width+'.png'});
 await f.tap('#rideStart');await f.waitForSelector('#ridePanel');
 await f.tap('[data-ride=order]');await f.tap('#reviewToggle');
 const full=await measure();assert.equal(full.stage[3],full.scene[3]);
 assert.match(await f.locator('#ridePanel small').textContent(),/Tap a destination/);
 await p.touchscreen.tap(width*.58,height*.54);
 await p.waitForTimeout(900);assert.doesNotMatch(await f.locator('#ridePanel small').textContent(),/Tap a destination/);
 await f.tap('#reviewToggle');await f.tap('[data-ride=reset]');await p.waitForTimeout(850);
 await p.screenshot({path:'../fix/screens/device-mounted-'+width+'.png'});
 await f.tap('[data-ride=exit]');await f.waitForSelector('#rideStart');
 assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS original solo direct and embedded');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
