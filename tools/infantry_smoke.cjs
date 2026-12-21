const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const out=process.argv[2]||'test-results/infantry';
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:760},offline:true});
 const err=[],resources=[],file='dist/Veilwards_P-VIS-02-P07-P01-C02_Solo.html';
 const summary={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),err,resources,events:[]};
 p.on('console',msg=>{if(msg.type()==='error')err.push(msg.text())});p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(!r.url().startsWith('blob:'))resources.push(r.url().slice(0,120));});
 await p.route('http://localhost:3000/',r=>r.fulfill({path:file,contentType:'text/html'}));
 await p.goto('http://localhost:3000/',{timeout:120000});
 await p.waitForSelector('#infantryTrain select[aria-label="Soldier model"]',{timeout:60000});
 const status=async name=>{
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const text=await p.locator('body').innerText();assert.ok(text.includes('CAPTAINS · P07 P01 C02'));let result=await p.locator('#infantryTrain select[aria-label="Soldier model"]').inputValue();
  summary.events.push([name,result,text.match(/\d+ dummies/)?.[0]||'']);console.log(summary.events.at(-1));
 };
 await status('boot');assert.equal(await p.locator('#infantryTrain select[aria-label="Figurine scale"]').inputValue(),'1');assert.equal(await p.locator('#infantryTrain select[aria-label="Infantry finish"]').inputValue(),'parity-c02');assert.equal(await p.locator('#infantryTrain select[aria-label="Vanguard sword carry"]').inputValue(),'stable');await p.screenshot({path:out+'/solo.png',timeout:60000});
 await p.selectOption('#infantryTrain select[aria-label="Soldier model"]','original');await status('original');
 await p.selectOption('#infantryTrain select[aria-label="Soldier model"]','c01');await status('c01');
 await p.selectOption('#infantryTrain select[aria-label="Soldier model"]','c02');
 await status('c02');
 await p.selectOption('#infantryTrain select[aria-label="Soldier model"]','equipped');
 for(const [label,values] of [['Infantry finish',['parity-c02','arrival-c01','profiles-p01','prior','refined','compact','silhouette','roster','archer-c01','scale-c02','final-c03','spear-c04','lanes-c05']],['Head profile',['old','round']],['Formation footprint',['old','compact']],['Vanguard sword carry',['prior','front','stable']],['Headwear',['none','brim','nasal','class']],['Tunic',['short','long']]]){
  const field=p.locator('#infantryTrain select[aria-label="'+label+'"]');
  for(const value of values){
   await field.selectOption(value);await status(label+' '+value);assert.equal(await field.inputValue(),value);
  }
 }
 for(const value of ['1.06','1.14','1']){
  await p.selectOption('#infantryTrain select[aria-label="Figurine scale"]',value);
  await status('scale '+value);
 }
 await p.selectOption('#infantryTrain select[aria-label="Infantry finish"]','archer-c01');
 const scale=p.locator('#infantryTrain select[aria-label="Figurine scale"]');
 assert.equal(await scale.inputValue(),'1.14');
 await scale.selectOption('1.22');await status('historical scale 122%');
 await p.selectOption('#infantryTrain select[aria-label="Infantry finish"]','scale-c02');
 assert.equal(await scale.inputValue(),'1');await status('restored C02 scale');
 await p.selectOption('#infantryTrain select[aria-label="Infantry finish"]','final-c03');
 assert.equal(await scale.inputValue(),'1');
 await p.selectOption('#infantryTrain select[aria-label="Infantry finish"]','spear-c04');
 assert.equal(await scale.inputValue(),'1');
 await p.selectOption('#infantryTrain select[aria-label="Infantry finish"]','lanes-c05');
 assert.equal(await scale.inputValue(),'1');
 for(const label of ['Front','Side','Rear','Tactical','Vanguard','Lancer','March','Terrain','Melee','Lineup','Trio','Parade','Volley','Archer','Regiments','Engage','Knight','Mira drill','Healer','Bow drill','Spear drill']){
  await p.evaluate(t=>[...document.querySelectorAll('#infantryTrain button')].find(btn=>btn.textContent===t).click(),label);
  await status(label);
 }
 await p.selectOption('#infantryTrain select[aria-label="Infantry finish"]','parity-c02');
 for(const label of ['Captains','Profiles','Battle']){
  await p.evaluate(t=>[...document.querySelectorAll('#infantryTrain button')].find(btn=>btn.textContent===t).click(),label);
  await status(label);
 }
 assert.equal(err.length,0);assert.deepEqual(resources,['http://localhost:3000/']);
 fs.writeFileSync(out+'/standalone.json',JSON.stringify(summary,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
