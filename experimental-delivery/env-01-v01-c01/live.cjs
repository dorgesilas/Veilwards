// Load the standalone bytes in an offline context with the ordinary viewer and no test hooks.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const file=__dirname+'/Veilwards_ENV-01-V01-C01_Solo.html';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({offline:true,viewport:{width:700,height:440}});
 const network=[],errors=[],responsive=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.isNavigationRequest()&&/^https?:/.test(r.url()))network.push(r.url())});
 p.setDefaultTimeout(120000);
 await p.setContent(fs.readFileSync(file,'utf8'));
 await p.route('http://localhost/**',r=>r.fulfill({body:fs.readFileSync(file),contentType:'text/html'}));
 await p.waitForFunction(()=>document.querySelector('#field').value==='beach');
 assert.equal(await p.evaluate(()=>!!window.lab),false);
 await p.keyboard.press('Space');assert.equal(await p.getAttribute('#pause','aria-pressed'),'true');
 await p.selectOption('#count','0');await p.selectOption('#field','W03');
 await p.evaluate(()=>{
  for(const i of ['overview','landmark','env-button','arch-cast'])document.getElementById(i).click();
  document.querySelector('[data-arch=high]').click();
 });
 await p.selectOption('#field','front');
 assert(await p.isChecked('#arch-cast'));assert.equal(await p.getAttribute('[data-arch=high]','aria-pressed'),'true');
 await p.evaluate(()=>{
  for(const i of ['arch-default','natural-tab'])document.getElementById(i).click();
  document.querySelector('[data-lod=low]').click();
  for(const i of ['previous','painted','env-close','center','right','in','perf','shadows'])document.getElementById(i).click();
 });
 await p.selectOption('#quality','reduced');
 await p.waitForFunction(()=>document.querySelector('#readout').textContent.includes('Shadow draws0'));
 const readout=await p.locator('#readout div').allTextContents();
 await p.selectOption('#field','W03');
 for(const width of [320,390,540,700,811,960,1080,1280,1440]){
  await p.setViewportSize({width,height:640});
  const bars=await p.evaluate(()=>Array.from(document.querySelector('header').children).filter(el=>el.offsetWidth).map(el=>{
   const b=el.getBoundingClientRect();return [b.left,b.right];
  }));
  console.error(width,bars);
  for(const [i,[l,r]] of bars.entries())assert(l>=0&&r<=width&&(!i||l>=bars[i-1][1]));
  responsive.push({width,bars});
 }
 await p.setViewportSize({width:480,height:300});
 for(const [q,id] of [['seed=7','W04'],['variant=W02&seed=7','W02']]){
  await p.goto('http://localhost/?'+q);await p.waitForFunction(id=>document.querySelector('#field').value===id,id);
 }
 assert.deepEqual(network,[]);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({sha:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),chromium:b.version(),errors,network,readout,responsive,seed7:'W04',override:'W02'},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
