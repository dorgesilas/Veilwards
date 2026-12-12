const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:760},offline:true});
 const err=[],resources=[],file='dist/Veilwards_P-VIS-02-P01-C02_Solo.html';
 const summary={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),err,resources,events:[]};
 p.on('console',msg=>{if(msg.type()==='error')err.push(msg.text())});p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(!r.url().startsWith('blob:'))resources.push(r.url().slice(0,120));});
 await p.route('http://localhost:3000/',r=>r.fulfill({path:file,contentType:'text/html'}));
 await p.goto('http://localhost:3000/',{timeout:120000});
 await p.waitForSelector('#infantryTrain select[aria-label="Soldier model"]',{timeout:60000});
 const status=async name=>{
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const text=await p.locator('body').innerText();assert.ok(text.includes('INFANTRY · C02'));let result=await p.locator('#infantryTrain select[aria-label="Soldier model"]').inputValue();
  summary.events.push([name,result,text.match(/\d+ dummies/)?.[0]||'']);console.log(summary.events.at(-1));
 };
 await status('boot');await p.screenshot({path:'../fig/evidence/solo.png',timeout:60000});
 await p.selectOption('#infantryTrain select[aria-label="Soldier model"]','original');await status('original');
 await p.selectOption('#infantryTrain select[aria-label="Soldier model"]','c01');await status('c01');
 await p.selectOption('#infantryTrain select[aria-label="Soldier model"]','c02');
 for(const value of ['1.06','1.22','1.14']){
  await p.selectOption('#infantryTrain select[aria-label="C02 body scale"]',value);
  await status('scale '+value);
 }
 for(const label of ['Front','Side','Rear','Tactical','Vanguard','Lancer','March','Terrain','Melee','Lineup']){
  await p.evaluate(t=>[...document.querySelectorAll('#infantryTrain button')].find(btn=>btn.textContent===t).click(),label);
  await status(label);
 }
 assert.equal(err.length,0);assert.deepEqual(resources,['http://localhost:3000/']);
 fs.writeFileSync('../fig/evidence/standalone.json',JSON.stringify(summary,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
