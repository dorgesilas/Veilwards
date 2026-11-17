// Real rendering + native mouse/touch. Training callbacks construct fixtures;
// paused/dead state changes below are explicit test fixtures, not network tests.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {promisify}=require('node:util'),{mkdir}=require('node:fs/promises');
const curl=promisify(require('node:child_process').execFile);
(async()=>{
 const base=process.env.VEILWARDS_SMOKE_URL||'http://127.0.0.1:8777',shots=process.env.VEILWARDS_SMOKE_SHOTS;
 if(shots)await mkdir(shots,{recursive:true});const modules=new Map();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1,localhost'}:undefined});
 try{for(const mobile of [false,true])for(const file of ['Veilwards_Combat_Foundations_Batch1_Solo.html','index.html']){
  if(process.env.VEILWARDS_SMOKE_FILE&&file!==process.env.VEILWARDS_SMOKE_FILE)continue;
  if(process.env.VEILWARDS_SMOKE_INPUT&&process.env.VEILWARDS_SMOKE_INPUT!==(mobile?'touch':'desktop'))continue;
  const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(20000);
  await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/*',async route=>{
   const url=route.request().url();if(!modules.has(url))modules.set(url,(await curl('curl',['-fsSL','--max-time','25',url],{maxBuffer:10*1024*1024})).stdout);
   await route.fulfill({status:200,contentType:'application/javascript',body:modules.get(url)});
  });
  console.log(JSON.stringify({step:'boot',file,mobile}));await page.goto(base+'/'+file,{waitUntil:'networkidle',timeout:60000});await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__);
  assert.match(await page.locator('.brand small').textContent(),/CF BATCH 1/);await page.evaluate(()=>window.__VEILWARDS_DEV__.setShadows(false));
  if(file.endsWith('Solo.html'))assert.equal(await page.locator('#startMultiplayer').evaluate(e=>e.hidden),true);
  const tap=async p=>mobile?page.touchscreen.tap(p.x,p.y):page.mouse.click(p.x,p.y);
  const press=async(selector,scroll=false)=>{const el=page.locator(selector);if(scroll)await el.scrollIntoViewIfNeeded();await page.waitForFunction(selector=>{const e=document.querySelector(selector);if(!e)return false;const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !e.hidden&&r.width>0&&r.height>0&&(hit===e||e.contains(hit))},selector);const b=await el.boundingBox();await tap({x:b.x+b.width/2,y:b.y+b.height/2})};
  const point=async(x,z)=>{const p=await page.evaluate(([x,z])=>window.__VEILWARDS_DEV__.project(x,0,z),[x,z]);const b=await page.locator('#scene').boundingBox();return {x:p.x+b.x,y:p.y+b.y}};
  const controls=()=>page.evaluate(()=>window.__VEILWARDS_DEV__.selection());
  const visible=()=>page.locator('.groupButton:visible').evaluateAll(es=>es.map(e=>Number(e.id.split('-').at(-1))));
  const roster=()=>page.locator('#bar .card:not(.emptyCard)').evaluateAll(es=>es.map(e=>Number(e.id.split('-').at(-1))));
  const spawn=async(unit,x,z)=>{await page.evaluate(unit=>{const e=document.getElementById('trainingUnit');e.value=unit;e.onchange();if(!window.__VEILWARDS_DEV__.training().placing)document.getElementById('trainingPlace').click()},unit);const p=await point(x,z);assert.equal(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id,p),'scene','clear Training placement');await tap(p);await page.waitForTimeout(120)};
  const stopPlace=()=>page.evaluate(()=>{if(window.__VEILWARDS_DEV__.training().placing)document.getElementById('trainingPlace').click();window.__VEILWARDS_DEV__.read().paused=true});
  const assign=async(number,mode='replace')=>{await page.locator('#controlGroupAction').selectOption(mode);await page.locator('#controlGroupNumber').selectOption(String(number));await press('#controlGroupApply');assert.equal(await page.locator('#controlGroupAction').inputValue(),'select')};
  await press('#startTraining');await press('#trainingCollapse');await spawn('hero:vanguard',4,6);await stopPlace();
  if(!mobile)await page.keyboard.press('Control+Shift+2');else await assign(2);
  assert.deepEqual(await visible(),[2]);await spawn('hero:lancer',8,9);await stopPlace();
  await page.waitForFunction(()=>window.__VEILWARDS_DEV__.selection().roster.join(',')==='1,0');assert.deepEqual(await roster(),[1,0]);assert.deepEqual(await visible(),[1,2]);
  await spawn('regiment:vanguard',13,7);await stopPlace();assert.deepEqual((await controls()).groups,[[1],[0],[2],[3],[],[],[],[]]);assert.deepEqual(await roster(),[1,0,2]);
  await press('[data-half-id="2"]',true);await assign(8);assert.deepEqual(await visible(),[1,2,4,8]);assert.deepEqual(await roster(),[1,0,2]);
  await press('[data-select-id="3"]',true);await assign(8,'add');assert.deepEqual(await visible(),[1,2,8]);await press('#controlGroup-8');assert.deepEqual((await controls()).ids,[2,3]);assert.deepEqual(await roster(),[1,0,2]);
  console.log(JSON.stringify({step:'smart-insertion-hidden-picker',file,mobile,roster:await roster(),groups:(await controls()).groups}));
  if(shots&&file.endsWith('Solo.html'))await page.screenshot({path:shots+'/'+(mobile?'touch':'desktop')+'-insertion.png'});
  // Clear through the existing actual Training reset callback, then four regiments.
  await page.evaluate(()=>document.getElementById('trainingClearAll').click());
  for(const [x,z] of [[4,6],[8,9],[13,7],[10,4]])await spawn('regiment:vanguard',x,z);
  await stopPlace();await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().squads.length===8);
  assert.deepEqual(await visible(),[1,2,3,4,5,6,7,8]);assert.deepEqual(await roster(),[0,2,4,6]);
  assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads.reduce((n,s)=>n+s.cost,0)),4);
  await press('#selectAllSquads');assert.equal((await controls()).ids.length,8);
  await page.evaluate(()=>{const s=window.__VEILWARDS_DEV__.read().squads[7];s.alive=false;s.hp=0});await press('#selectAllSquads');
  await page.waitForFunction(()=>document.getElementById('controlGroup-8').classList.contains('unavailable'));assert.deepEqual(await visible(),[1,2,3,4,5,6,7,8]);
  await page.evaluate(()=>document.getElementById('trainingHeal').click());await page.waitForFunction(()=>!document.getElementById('controlGroup-8').classList.contains('unavailable'));await press('#selectAllSquads');
  await press('#tactical-defend');const target=await point(10,5);assert.equal(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id,target),'scene');await tap(target);
  assert.equal((await controls()).armed,'neutral');assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.read().squads.every(s=>s.tacticalMode==='defend')),true);
  for(const viewport of mobile?[{width:844,height:390},{width:390,height:844}]:[{width:1280,height:800}]){
   await page.setViewportSize(viewport);await page.locator('#controlGroupAction').selectOption('replace');
   await page.waitForFunction(()=>{const t=document.getElementById('selectionTools').getBoundingClientRect(),b=document.getElementById('bar').getBoundingClientRect();return t.bottom<=b.top&&t.top>=0});
   for(const selector of ['#selectAllSquads','#controlGroupAction','#controlGroupNumber','#controlGroupApply',...Array.from({length:8},(_,i)=>'#controlGroup-'+(i+1)),'#tactical-defend','#cameraIn','#cameraOut','#cameraRotate','#cameraHome','#cameraFollow']){
    assert.ok(await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&!!hit&&(hit===el||el.contains(hit))}),'unobstructed '+selector+' '+JSON.stringify(viewport));
   }
   await page.locator('#controlGroupAction').selectOption('select');await press('#controlGroup-8');assert.deepEqual((await controls()).ids,[7]);
   if(shots&&file.endsWith('Solo.html'))await page.screenshot({path:shots+'/'+(mobile?(viewport.width===390?'touch-portrait':'touch-landscape'):'desktop')+'-eight-groups.png'});
  }
  // New math smoke through actual authoritative update: finite Training dummy,
  // hero-only Wren. All placement/menus use existing game callbacks.
  await page.evaluate(()=>document.getElementById('trainingClearAll').click());await spawn('hero:archer',4,6);await stopPlace();
  await page.evaluate(()=>{const f=document.getElementById('trainingFaction');f.value='enemy';f.onchange();document.getElementById('trainingEnemyType').value='wisp';if(!window.__VEILWARDS_DEV__.training().placing)document.getElementById('trainingPlace').click()});
  const enemyPoint=await point(4,7);assert.equal(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id,enemyPoint),'scene');await tap(enemyPoint);await stopPlace();
  await page.evaluate(()=>{const s=window.__VEILWARDS_DEV__.read(),u=s.squads[0],e=s.enemies[0];u.soldiers=0;u.attack=0;e.invulnerable=false;e.hp=2000;e.maxHp=2000;s.paused=false});
  await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().combatLedger?.events.some(e=>e.event==='damage'&&e.source==='basic'&&e.actorId===0));
  const amount=await page.evaluate(()=>window.__VEILWARDS_DEV__.read().combatLedger.events.find(e=>e.event==='damage'&&e.source==='basic'&&e.actorId===0).amount);assert.ok(Math.abs(amount-16.8)<1e-8);
  console.log(JSON.stringify({step:'authoritative-fractional-combat',file,mobile,firstMainDamage:amount}));
  assert.deepEqual(errors,[]);console.log(JSON.stringify({file,touchEmulated:mobile,smartInsertion:true,hiddenSetAddRecall:true,deadMembership:true,fourRegimentsEightGroupsFourCapacity:true,tacticalOneShot:true,layout:'all controls unobstructed including Set/Add picker',pageErrors:errors}));await context.close();
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
