const {chromium}=require("playwright-core"),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto("http://127.0.0.1:3000/p07-p01-c02/compare.html");
 for(const width of [1200,390]){
  await p.setViewportSize({width,height:830});
  for(const button of await p.locator('button[data-m]').all()){
   await button.click();const name=await button.innerText();
   const motion=await p.locator('article').isVisible();
   for(let i=0;i<(motion?27:1);i++){
    if(motion)await p.locator('input').evaluate((e,i)=>{e.value=i;e.dispatchEvent(new Event('input'))},i);
    await p.evaluate(async()=>Promise.all([...document.images].map(x=>x.decode())));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   if(motion){
    await p.selectOption('#leader',{index:2});assert.equal(await p.innerText('#count'),'Tick 119');
    await p.click('#before');await p.click('#next');assert.equal(await p.innerText('#count'),'Tick 119');
    assert.equal(await p.locator('dd').count(),12);
   }
   if(name==='Browser captures')await p.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.duration>0));
   console.log(width,name,'pass');
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()
