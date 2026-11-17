// Optional Playwright/Chromium smoke; controlled fixtures, not live WebRTC/devices.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {promisify}=require('node:util'),{mkdir}=require('node:fs/promises');
const curl=promisify(require('node:child_process').execFile);
(async()=>{
 const base=process.env.VEILWARDS_SMOKE_URL||'http://127.0.0.1:8773';
 const shots=process.env.VEILWARDS_SMOKE_SHOTS; if(shots)await mkdir(shots,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,
  args:['--no-sandbox','--enable-unsafe-swiftshader'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}:undefined});
 const modules=new Map();
 try{
  for(const mobile of [false,true])for(const file of ['Veilwards_v443_Solo.html','index.html']){
   const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error(String(e))});
   page.setDefaultTimeout(15000);
   console.log(JSON.stringify({step:'boot',file,mobile}));
   // Same pinned CDN bytes, fetched with TLS verification for the cloud CA.
   await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/*',async route=>{
    const url=route.request().url();if(!modules.has(url))modules.set(url,(await curl('curl',['-fsSL','--max-time','20',url],{maxBuffer:10*1024*1024})).stdout);
    await route.fulfill({status:200,contentType:'application/javascript',body:modules.get(url)});
   });
   await page.goto(base+'/'+file,{waitUntil:'networkidle',timeout:45000});
   await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__,null,{timeout:15000});
   assert.match(await page.locator('.brand small').textContent(),/4\.43/);
   // Existing diagnostic lighting toggle limits software-renderer cost only.
   await page.evaluate(()=>window.__VEILWARDS_DEV__.setShadows(false));
   await page.locator('#startTraining').click();await page.locator('#trainingPlace').click();await page.locator('#trainingCollapse').click();
   const point=async(x,y,z)=>{
    const p=await page.evaluate(([x,y,z])=>window.__VEILWARDS_DEV__.project(x,y,z),[x,y,z]);
    const b=await page.locator('#scene').boundingBox();return {x:p.x+b.x,y:p.y+b.y};
   };
   const tap=async p=>mobile?page.touchscreen.tap(p.x,p.y):page.mouse.click(p.x,p.y);
   const press=async id=>{
    const b=await page.locator(id).boundingBox();assert.ok(b,'visible button '+id);
    await tap({x:b.x+b.width/2,y:b.y+b.height/2});
   };
   await tap(await point(5,0,6));
   await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().squads.length===1,null,{timeout:15000});
   console.log(JSON.stringify({step:'training-ready',file,mobile}));
   await page.evaluate(()=>{document.getElementById('trainingPlace').click();window.__VEILWARDS_DEV__.read().paused=true});
   await press('#tactical-defend');
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalMode),'neutral');
   const destination=await point(9,0,6);
   let cdp;if(mobile){cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:destination.x,y:destination.y,id:1}]});}
   else{await page.mouse.move(destination.x,destination.y);await page.mouse.down()}
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalOrder),undefined,'preview must not issue an order');
   if(shots&&file.endsWith('Solo.html'))await page.screenshot({path:shots+'/'+(mobile?'touch':'desktop')+'-preview.png'});
   if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();
   await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalMode==='defend',null,{timeout:15000});
   const anchor=await page.evaluate(()=>({...window.__VEILWARDS_DEV__.read().squads[0].tacticalOrder.anchor}));
   if(!mobile){
    const ground=await point(10,0,6);await page.mouse.click(ground.x,ground.y,{button:'right'});
    assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalMode),'defend','right-click uses the armed ground mode');
   }
   await page.waitForFunction(()=>document.getElementById('tactical-count-defend').textContent==='1',null,{timeout:15000});
   if(shots&&file.endsWith('Solo.html'))await page.screenshot({path:shots+'/'+(mobile?'touch':'desktop')+'-assigned.png'});
   // One real button press arms Attack-Move; assignment changes only on ground tap.
   await press('#tactical-attackMove');
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalMode),'defend');
   await tap(await point(12,0,6));
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalMode),'attackMove');
   assert.equal(await page.locator('#tactical-attackMove').getAttribute('aria-pressed'),'true');
   console.log(JSON.stringify({step:'modes-and-preview',file,mobile}));
   // Controlled enemy fixture for Neutral target loss and actual render suppression.
   await press('#tactical-neutral');
   const enemy=await page.evaluate(()=>{
    const s=window.__VEILWARDS_DEV__.read(),u=s.squads[0];
    const e={id:++s.nextId,kind:'wisp',x:u.x+3,z:u.z,hp:2000,maxHp:2000,speed:0,damage:0,rate:100,attack:100,route:[],motion:0,heading:0,turnProgress:1,moveVelocity:0,flash:0,attackPulse:0,trainingDummy:true,invulnerable:true};
    s.enemies=[e];return {x:e.x,z:e.z,id:e.id};
   });
   await tap(await point(enemy.x,.63,enemy.z));
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].tacticalOrder.kind),'manualAttack');
   const triangles=await page.evaluate(async()=>{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));return window.__VEILWARDS_DEV__.rendererInstance.info.render.triangles});
   await page.evaluate(()=>{const s=window.__VEILWARDS_DEV__.read();s.enemies[0].hp=0;s.paused=false});
   await page.waitForFunction(()=>!window.__VEILWARDS_DEV__.read().squads[0].tacticalOrder,null,{timeout:15000});
   await page.waitForFunction(n=>window.__VEILWARDS_DEV__.rendererInstance.info.render.triangles<n,triangles,{timeout:15000});
   const retained=await page.evaluate(()=>window.__VEILWARDS_DEV__.read().enemies[0].id);assert.equal(retained,enemy.id);
   await page.locator('#trainingResetCombat').evaluate(el=>el.click());
   assert.equal(await page.evaluate(()=>{const e=window.__VEILWARDS_DEV__.read().enemies[0];return e.hp===e.maxHp}),true);
   // A portrait layout check verifies touch accessibility, not physical Android.
   const layouts=[];
   for(const viewport of mobile?[{width:844,height:390},{width:390,height:844}]:[{width:1280,height:800}]){
    await page.setViewportSize(viewport);
    for(const id of ['#tactical-attackMove','#tactical-defend','#tactical-neutral']){
     const ok=await page.locator(id).evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&el.contains(hit)&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight});
     assert.ok(ok,'dock hit target '+id+' '+JSON.stringify(viewport));
    }
    layouts.push(viewport);
   }
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({file,mobileEmulation:mobile,previewNoCommand:'passed',modeButtonsAndCounts:'passed',fixedAnchor:anchor,neutralStops:'passed',deadModelHiddenAndResetRestored:'passed',layouts,pageErrors:errors}));
   await context.close();
  }
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close()}
})();
