const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']});
 try{
  const page=await b.newPage({viewport:{width:1200,height:880},offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('http://localhost:3000/**',r=>{
    const p=new URL(r.request().url()).pathname.split('/').filter(x=>x).join('/');
    if(p.includes('..')||!fs.existsSync('../found-delivery/'+p)){errors.push(p);return r.abort()}
    return r.fulfill({path:'../found-delivery/'+p});
  });
  await page.goto('http://localhost:3000/compare.html',{timeout:120000});
  await page.evaluate(async()=>{await Promise.all([...document.images].map(im=>im.decode()))});
  await page.screenshot({path:'review.png'});
  for(const v of ['close','field','skip']){
   await page.selectOption('#view',v);
   await page.evaluate(async()=>{await Promise.all(cache.flat().map(im=>im.decode()))});
   console.log(v,await page.locator('#count').innerText(),await page.locator('#a').innerText());
   await page.locator('#go').click();await page.waitForFunction(()=>id>0);await page.locator('#go').click();
   await page.locator('#next').click();await page.locator('#back').click();
  }
  await page.setViewportSize({width:370,height:780});
  for(const subject of ['wren','field']){
   await page.selectOption('#subject',subject);
   for(const scale of ['minimum','maximum','contrast','equal']){
    await page.selectOption('#scale',scale);
    await page.evaluate(async()=>{await Promise.all([...document.images].map(im=>im.decode()))});
   }
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log('video',await page.evaluate(()=>document.querySelector('video').duration));
  assert.deepEqual(errors,[]);console.log('OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
