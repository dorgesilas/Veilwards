const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1140,height:910}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('http://localhost:3000/**',r=>r.fulfill({path:'offline'+new URL(r.request().url()).pathname}));
 await p.goto('http://localhost:3000/review.html',{timeout:90000});
 await p.evaluate(()=>document.images[0].decode());
 await p.screenshot({path:'../verification/gallery.png'});
 assert.equal(await p.locator('option').count(),27);
 assert.equal(await p.locator('header a').getAttribute('href'),fs.readdirSync('offline').find(x=>x.endsWith('Solo.html'))+'?mounted');
 const seen=new Set();
 for(let i=0;i<27;i++){
  await p.locator('select').selectOption(String(i));
  await p.evaluate(()=>document.images[0].decode());
  seen.add(await p.locator('img').getAttribute('src'));
 }
 assert.equal(seen.size,27);
 await p.keyboard.press('ArrowRight');assert.equal(await p.locator('select').inputValue(),'0');
 await p.setViewportSize({width:375,height:740});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);console.log('27 images, launch link, arrow navigation and 375px width OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
