const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1366,height:790}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('http://localhost:3000/**',r=>r.fulfill({path:'offline'+new URL(r.request().url()).pathname}));
 await p.goto('http://localhost:3000/review.html',{timeout:90000});
 const decode=()=>p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
 const name=fs.readdirSync('offline').find(x=>x.endsWith('Solo.html'));
 assert.equal(await p.locator('header a').getAttribute('href'),name+'?mounted');
 assert.equal(await p.locator('footer a').first().getAttribute('href'),name);
 const all=new Set();
 for(const section of ['art','phone']){
  await p.locator('#'+section).click();
  const n=await p.locator('option').count();
  assert.equal(n,section==='art'?27:29);
  for(let i=0;i<n;i++){
   await p.locator('select').selectOption(String(i));
   await decode();
   for(const f of await p.locator('img').evaluateAll(images=>images.map(m=>m.src)))all.add(f);
   if(!i)await p.screenshot({path:'../verification/'+section+'.png',fullPage:true});
  }
  await p.keyboard.press('ArrowRight');assert.equal(await p.locator('select').inputValue(),'0');
  await p.setViewportSize({width:360,height:640});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.setViewportSize({width:1366,height:790});
 }
 assert.equal(all.size,83);assert.deepEqual(errors,[]);console.log('PASS 83 images, launch links, arrow navigation, 360px and desktop widths');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
