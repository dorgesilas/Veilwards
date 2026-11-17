// Optional smoke test: requires Playwright + Chromium. Not a live-peer/device test.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {promisify}=require('node:util');
const curl=promisify(require('node:child_process').execFile);
(async()=>{
 const base=process.env.VEILWARDS_SMOKE_URL||'http://127.0.0.1:8772';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,
  args:['--no-sandbox','--enable-unsafe-swiftshader'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}:undefined});
 const modules=new Map(),results=[];
 try{
  for(const mobile of [false,true])for(const file of ['Veilwards_v442_Solo.html','index.html']){
   const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error('PAGE ERROR',String(e))});
   page.setDefaultTimeout(15000);page.setDefaultNavigationTimeout(45000);
   console.log(JSON.stringify({step:'start',file,mobile}));
   // Pinned CDN bytes fetched with TLS verification because Chromium's cloud
   // trust store previously rejected the proxy CA. This is a delivery limitation.
   await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/*',async route=>{
    const url=route.request().url();
    if(!modules.has(url))modules.set(url,(await curl('curl',['-fsSL','--max-time','20',url],{maxBuffer:10*1024*1024})).stdout);
    await route.fulfill({status:200,contentType:'application/javascript',body:modules.get(url)});
   });
   await page.goto(base+'/'+file,{waitUntil:'networkidle',timeout:45000});
   await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__,null,{timeout:15000});
   await page.locator('#startTraining').click();
   console.log(JSON.stringify({step:'training',file,mobile}));
   await page.locator('#trainingPlace').click();await page.locator('#trainingCollapse').click();
   const point=async(x,y,z)=>{
    const p=await page.evaluate(([x,y,z])=>window.__VEILWARDS_DEV__.project(x,y,z),[x,y,z]);
    const box=await page.locator('#scene').boundingBox();return {x:p.x+box.x,y:p.y+box.y};
   };
   const tap=async p=>{if(mobile)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y)};
   await tap(await point(5,0,6));
   await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().squads.length===1,null,{timeout:15000});
   console.log(JSON.stringify({step:'ally-placed',file,mobile}));
   // Controlled passive enemy fixture after placing a real squad through UI.
   // Combat/spawn mechanics are covered by the source tests, not this fixture.
   await page.evaluate(()=>{
    document.getElementById('trainingPlace').click();
    const s=window.__VEILWARDS_DEV__.read(),u=s.squads[0];s.paused=true;
    s.enemies=[{id:++s.nextId,kind:'wisp',x:u.x+3,z:u.z,hp:2000,maxHp:2000,
     speed:0,damage:0,rate:100,attack:100,route:[],motion:0,heading:0,turnProgress:1,
     moveVelocity:0,flash:0,attackPulse:0,trainingDummy:true,invulnerable:true}];
   });
   console.log(JSON.stringify({step:'fixture-ready',file,mobile}));
   const captured=await page.evaluate(()=>{const e=window.__VEILWARDS_DEV__.read().enemies[0];return {x:Math.round(e.x),z:Math.round(e.z)}});
   const enemyPoint=await point(captured.x,.63,captured.z);await tap(enemyPoint);
   const order=await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalOrder);
   assert.equal(order.kind,'manualAttack');assert.deepEqual(order.destination,captured);
   console.log(JSON.stringify({step:'manual-order',file,mobile,order}));
   // Controlled target-loss fixture after a real canvas tap, not an organic run.
   await page.evaluate(()=>{const e=window.__VEILWARDS_DEV__.read().enemies[0];e.x=12;e.hp=0});
   console.log(JSON.stringify({step:'target-removed',file,mobile}));
   await page.locator('#pauseBtn').evaluate(el=>el.click());
   console.log(JSON.stringify({step:'unpaused',file,mobile}));
   await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalOrder?.stage==='destination',null,{timeout:15000});
   const fallback=await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalOrder.destination);
   assert.deepEqual(fallback,captured);
   if(mobile)await page.evaluate(()=>window.__VEILWARDS_DEV__.command(0,{type:'hold'}));else await page.keyboard.press('h');
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalOrder),undefined);
   // Start a normal solo draft as an additional boot/lifecycle check.
   await page.locator('#resetBtn').evaluate(el=>el.click());await page.locator('#startSolo').click();await page.locator('#draftChoices button').first().click();
   await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().phase==='combat',null,{timeout:15000});
   const report={file,mobileEmulation:mobile,viewport:page.viewportSize(),manualTap:'passed',fixedFallback:'passed',hold:'passed',soloDraft:'passed',pageErrors:errors};
   assert.deepEqual(errors,[]);results.push(report);console.log(JSON.stringify(report));await context.close();
  }
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close()}
})();
