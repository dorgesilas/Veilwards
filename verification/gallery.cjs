const {chromium}=require("playwright-core"),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
const p=await b.newPage(),errors=[];
p.on("pageerror",e=>errors.push(e.message));
await p.goto("http://127.0.0.1:3000/p07-p01-c01/compare.html");
for(const width of [1200,390]){
 await p.setViewportSize({width,height:830});
 for(const button of await p.locator('button[data-mode]').all()){
  await button.click();const name=await button.innerText();
  const motion=await p.locator('#controls').isVisible();
  for(let i=118;i<=(motion?123:118);i++){
   if(motion)await p.locator('input').evaluate((e,i)=>{e.value=i;e.dispatchEvent(new Event('input'))},i);
   await p.evaluate(async()=>Promise.all([...document.images].map(x=>x.decode())));
   assert.equal(await p.locator('img').count(),3);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(motion&&i===121)assert.equal(await p.locator('dd.neg').innerText(),'-0.00462');
  }
  if(motion){await p.click('#prev');await p.click('#next');assert.equal(await p.inputValue('input'),'123')}
  console.log(width,name,'passed');
 }
}
assert.deepEqual(errors,[]);
}finally{await b.close()}
})()
