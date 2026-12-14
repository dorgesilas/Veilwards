// Run beside the extracted offline folder. No runtime injection.
const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
 const file='offline/Veilwards_P-VIS-02-P05_Solo.html',url='http://localhost:3000/?menu';
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const data={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],requests:[],cycles:[]};
 try{
  const p=await b.newPage({viewport:{width:1060,height:620},offline:true,hasTouch:true});
  p.setDefaultTimeout(60000);
  p.on('pageerror',e=>data.errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text());});
  p.on('request',r=>{if(!r.url().startsWith('blob:'))data.requests.push(r.url());});
  await p.route(url,r=>r.fulfill({path:file,contentType:'text/html'}));
  await p.goto(url);
  for(let i=0;i<3;i++){
   const start=p.locator('#startShowcase');
   await start.tap();
   const finish=p.locator('#infantryShow [aria-label="Infantry finish"]');
   await finish.waitFor();
   assert.equal(await finish.inputValue(),'silhouette');
   await finish.selectOption('prior');
   await p.waitForFunction(()=>/\d+ imported/.test(document.querySelector('#infantryShow output')?.textContent));
   const prior=await p.locator('#infantryShow output').textContent();
   await finish.selectOption('silhouette');
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   await p.locator('#exitShowcase').tap();
   await start.waitFor();
   assert.equal(await p.locator('#infantryShow').count(),0);
   data.cycles.push({i,prior,exited:true});
   console.log('cycle',i,prior);
  }
  assert.deepEqual(data.errors,[]);assert.deepEqual(data.requests,[url]);
  fs.writeFileSync('landscape.json',JSON.stringify(data,null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
