// Real Chromium input/rendering; controlled Training fixtures, no live WebRTC.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {promisify}=require('node:util'),{mkdir}=require('node:fs/promises');
const curl=promisify(require('node:child_process').execFile);
(async()=>{
 const base=process.env.VEILWARDS_SMOKE_URL||'http://127.0.0.1:8775',shots=process.env.VEILWARDS_SMOKE_SHOTS;
 if(shots)await mkdir(shots,{recursive:true});const modules=new Map();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,
  args:['--no-sandbox','--enable-unsafe-swiftshader'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}:undefined});
 try{
  for(const mobile of [false,true])for(const file of ['Veilwards_v445_Solo.html','index.html']){
   if(process.env.VEILWARDS_SMOKE_FILE&&file!==process.env.VEILWARDS_SMOKE_FILE)continue;
   if(process.env.VEILWARDS_SMOKE_INPUT&&process.env.VEILWARDS_SMOKE_INPUT!==(mobile?'touch':'desktop'))continue;
   const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(String(e));console.error(String(e))});page.setDefaultTimeout(15000);
   await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/*',async route=>{
    const url=route.request().url();if(!modules.has(url))modules.set(url,(await curl('curl',['-fsSL','--max-time','25',url],{maxBuffer:10*1024*1024})).stdout);
    await route.fulfill({status:200,contentType:'application/javascript',body:modules.get(url)});
   });
   console.log(JSON.stringify({step:'boot',file,mobile}));
   await page.goto(base+'/'+file,{waitUntil:'networkidle',timeout:45000});await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__);
   assert.match(await page.locator('.brand small').textContent(),/4\.45/);
   if(file.endsWith('Solo.html')){assert.equal(await page.locator('#startMultiplayer').evaluate(el=>el.hidden),true);assert.equal(await page.locator('#lobbyBtn').evaluate(el=>el.hidden),true);}
   await page.evaluate(()=>window.__VEILWARDS_DEV__.setShadows(false));
   const tap=async p=>mobile?page.touchscreen.tap(p.x,p.y):page.mouse.click(p.x,p.y);
   const press=async(selector,scroll=false)=>{
    const loc=page.locator(selector);if(scroll)await loc.scrollIntoViewIfNeeded();const b=await loc.boundingBox();assert.ok(b,'visible '+selector);
    const p={x:b.x+b.width/2,y:b.y+b.height/2};assert.ok(await loc.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return el===hit||el.contains(hit)}),'unobstructed '+selector);await tap(p);
   };
   const point=async(x,y,z)=>{const p=await page.evaluate(([x,y,z])=>window.__VEILWARDS_DEV__.project(x,y,z),[x,y,z]);const b=await page.locator('#scene').boundingBox();return {x:p.x+b.x,y:p.y+b.y}};
   const controls=()=>page.evaluate(()=>window.__VEILWARDS_DEV__.selection());
   const selected=async()=>[...(await controls()).ids].sort((a,b)=>a-b);
   const spawn=async(unit,x,z,enemy=false)=>{
    await page.evaluate(([unit,enemy])=>{const f=document.getElementById('trainingFaction');f.value=enemy?'enemy':'ally';f.onchange();const el=document.getElementById(enemy?'trainingEnemyType':'trainingUnit');el.value=unit;el.onchange?.();if(!window.__VEILWARDS_DEV__.training().placing)document.getElementById('trainingPlace').click()},[unit,enemy]);
    const p=await point(x,0,z),hit=await page.evaluate(([x,y])=>{const el=document.elementFromPoint(x,y);return el?.id||el?.className},[p.x,p.y]);
    assert.equal(hit,'scene','Training placement point must be clear of HUD: '+JSON.stringify(p));await tap(p);console.log(JSON.stringify({step:'spawn',file,mobile,unit,point:p,hit,squads:await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads.map(s=>({id:s.id,x:s.x,z:s.z}))),placing:await page.evaluate(()=>window.__VEILWARDS_DEV__.training().placing)}));
   };
   await press('#startTraining');await press('#trainingCollapse');
   await spawn('hero:vanguard',4,6);await spawn('regiment:vanguard',8,9);await spawn('lone:vanguard',13,7);
   await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().squads.length===4);
   await page.evaluate(()=>{document.getElementById('trainingPlace').click();const s=window.__VEILWARDS_DEV__.read();s.paused=true;
    s.squads.push({...s.squads[0],id:4,owner:1,name:'Other player · Bran',x:3,z:3,route:[],strikeDir:{x:0,z:1}})});
   console.log(JSON.stringify({step:'training-ready',file,mobile,controls:await controls()}));
   if(process.env.VEILWARDS_SMOKE_QUICK==='1'){
    await press('#selectAllSquads');assert.deepEqual(await selected(),[0,1,2,3]);
    await page.keyboard.press('Control+1');assert.deepEqual((await controls()).groups,[[0,1,2,3],[],[],[]]);
    await press('#tactical-defend');await tap(await point(10,0,5));
    assert.equal((await controls()).armed,'neutral');assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads.slice(0,4).every(s=>s.tacticalMode==='defend')),true);
    for(const selector of ['#selectAllSquads','#controlGroupAction','#controlGroup-1','#controlGroup-4','#tactical-defend','#cameraIn','#cameraOut','#cameraRotate','#cameraHome','#cameraFollow']){
     assert.ok(await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&!!hit&&(el===hit||el.contains(hit))}),'final layout '+selector);
    }
    assert.deepEqual(errors,[]);console.log(JSON.stringify({file,mobileEmulation:mobile,finalLayoutSmoke:'passed',nativeSelectionAndDefense:'passed',pageErrors:errors}));await context.close();continue;
   }
   // Native card taps and input onchange handlers, not direct selection setters.
   await press('#card-0 .face',true);assert.deepEqual(await selected(),[0]);
   await press('[data-select-id="1"]',true);assert.deepEqual(await selected(),[0,1]);
   await press('[data-select-id="2"]',true);assert.deepEqual(await selected(),[0,1,2]);
   await press('[data-select-id="1"]',true);assert.deepEqual(await selected(),[0,2]);
   await press('#card-1 .regimentTop',true);assert.deepEqual(await selected(),[1,2]);
   await press('[data-half-id="2"]',true);assert.deepEqual(await selected(),[2]);
   await press('#card-0 .face',true);
   if(!mobile){
    await page.keyboard.down('Shift');await press('[data-half-id="1"]',true);await page.keyboard.up('Shift');assert.deepEqual(await selected(),[0,1]);
    await page.keyboard.press('Control+a');
   }else await press('#selectAllSquads');
   assert.deepEqual(await selected(),[0,1,2,3]);assert.equal((await controls()).focus,mobile?0:1,'Select All retains the current focus');
   // Replace Group1, split Alpha into2, then add Alpha+Bravo into3.
   if(!mobile)await page.keyboard.press('Control+1');
   else{await page.locator('#controlGroupAction').selectOption('replace');await press('#controlGroup-1');}
   assert.deepEqual((await controls()).groups,[[0,1,2,3],[],[],[]]);
   await press('[data-half-id="1"]',true);await page.locator('#controlGroupAction').selectOption('replace');await press('#controlGroup-2');
   await press('[data-select-id="2"]',true);await page.locator('#controlGroupAction').selectOption('add');await press('#controlGroup-3');
   const groups=[[0,3],[],[1,2],[]];assert.deepEqual((await controls()).groups,groups);assert.equal(await page.locator('#controlGroupAction').inputValue(),'select');
   await press('#controlGroup-1');assert.deepEqual(await selected(),[0,3]);
   await press('#card-0 .face',true);await press('#selectAllSquads');
   if(!mobile){await page.keyboard.press('Shift+Z');assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[0].formation),'shield');
    assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads[3].formation),'balanced');
    await page.keyboard.press('Shift+X');}
   // Preserve v444 preview/one-shot input with four independent anchors.
   await press('#tactical-defend');const destination=await point(10,0,5);let cdp;
   if(mobile){cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:destination.x,y:destination.y,id:1}]})}
   else{await page.mouse.move(destination.x,destination.y);await page.mouse.down()}
   assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads.slice(0,4).some(s=>s.tacticalOrder)),false);
   if(shots&&file.endsWith('Solo.html'))await page.screenshot({path:shots+'/'+(mobile?'touch':'desktop')+'-preview.png'});
   if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();
   await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().squads.slice(0,4).every(s=>s.tacticalMode==='defend'));
   assert.equal((await controls()).armed,'neutral');
   const anchors=await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads.slice(0,4).map(s=>s.tacticalOrder.anchor));
   assert.equal(new Set(anchors.map(p=>p.x+','+p.z)).size,4);await page.waitForFunction(()=>document.getElementById('tactical-count-defend').textContent==='4');
   if(shots&&file.endsWith('Solo.html'))await page.screenshot({path:shots+'/'+(mobile?'touch':'desktop')+'-assigned.png'});
   await tap(await point(11,0,5));assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads.slice(0,4).every(s=>s.tacticalMode==='neutral')),true);
   console.log(JSON.stringify({step:'selection-groups-one-shot',file,mobile,groups,anchors}));
   // Actual Training enemy + ordinary target override keeps each saved base order.
   await spawn('patrol',12,mobile?4:6,true);await page.evaluate(()=>document.getElementById('trainingPlace').click());await press('#controlGroup-1');
   await press('#tactical-attackMove');await tap(await point(10,0,6));
   const baseOrders=await page.evaluate(()=>[0,3].map(id=>({...window.__VEILWARDS_DEV__.read().squads[id].tacticalOrder.destination})));
   await tap(await point(12,.63,mobile?4:6));
   const manual=await page.evaluate(()=>[0,3].map(id=>{const s=window.__VEILWARDS_DEV__.read().squads[id];return {kind:s.tacticalOrder?.kind,mode:s.tacticalMode,destination:s.tacticalOrder?.destination}}));
   assert.deepEqual(manual.map(s=>s.kind),['manualAttack','manualAttack']);assert.deepEqual(manual.map(s=>s.mode),['attackMove','attackMove']);assert.deepEqual(manual.map(s=>s.destination),baseOrders);
   await page.evaluate(()=>{const s=window.__VEILWARDS_DEV__.read();s.enemies[0].hp=0;s.paused=false});
   await page.waitForFunction(()=>[0,3].every(id=>window.__VEILWARDS_DEV__.read().squads[id].tacticalOrder?.kind==='attackMove'));
   if(shots&&file.endsWith('Solo.html'))await page.screenshot({path:shots+'/'+(mobile?'touch':'desktop')+'-gameplay.png'});
   const layouts=[];
   for(const viewport of mobile?[{width:844,height:390},{width:390,height:844}]:[{width:1280,height:800}]){
    await page.setViewportSize(viewport);await page.waitForFunction(()=>{const t=document.getElementById('selectionTools').getBoundingClientRect(),b=document.getElementById('bar').getBoundingClientRect();return t.bottom<=b.top&&t.top>=0});
    for(const selector of ['#selectAllSquads','#controlGroupAction','#controlGroup-1','#controlGroup-4','#tactical-attackMove','#tactical-defend','#tactical-neutral','#cameraIn','#cameraOut','#cameraRotate','#cameraHome','#cameraFollow']){
     const loc=page.locator(selector);assert.ok(await loc.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&!!hit&&(el===hit||el.contains(hit))}),'touch/layout target '+selector+' '+JSON.stringify(viewport));
    }
    await press('#controlGroup-3');assert.deepEqual(await selected(),[1,2]);
    if(shots&&mobile&&viewport.width===390&&file.endsWith('Solo.html'))await page.screenshot({path:shots+'/touch-portrait.png'});
    layouts.push(viewport);
   }
   assert.deepEqual((await controls()).groups,groups);assert.deepEqual(errors,[]);
   console.log(JSON.stringify({file,mobileEmulation:mobile,nativeCheckboxes:'passed',regimentIndependent:'passed',replaceAddRecall:'passed',spacedDefenseAndNeutralReset:'passed',ordinaryManualTargetBase:'passed',foreignSquadExcluded:'passed',layouts,pageErrors:errors}));
   await context.close();
  }
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close()}
})();
