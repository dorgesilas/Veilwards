const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1140,height:910}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('http://localhost:3000/**',r=>r.fulfill({path:'offline'+new URL(r.request().url()).pathname}));
 await p.goto('http://localhost:3000/review.html',{timeout:90000});
 await p.screenshot({path:'gallery.png'});
 for(let i=0;i<8;i++){
  await p.locator('#angles button').nth(i).click();
  await p.evaluate(()=>Promise.all([...document.images].map(m=>m.decode())));
 }
 await p.click('#go');await p.waitForFunction(()=>id>0);await p.click('#go');
 await p.setViewportSize({width:375,height:740});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);console.log('8 views, frame play, 375px width OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
