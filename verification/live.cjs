const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('assert/strict'),http=require('http');
(async()=>{
 const body=fs.readFileSync(process.argv[2]),server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html'});res.end(body)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/?mounted';
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 await p.route('**/*',r=>{console.log(r.request().url().slice(0,72));return r.request().url()===url||r.request().url().startsWith('blob:')?r.continue():r.abort()});
 await p.goto(url,{timeout:180000});await p.waitForSelector('#ridePanel',{timeout:60000});
 await p.waitForTimeout(3000);await p.screenshot({path:'../mount/live.png'});
 const click=key=>p.locator('[data-ride='+key+']').click({timeout:60000});
 await click('one');await click('n1');await click('n3');await click('reset');
 for(const key of ['backup','n2','n1','attack','wide','order'])await p.locator('[data-ride='+key+']').click({timeout:60000});
 await p.mouse.click(730,401);await p.waitForTimeout(2500);
 const status=await p.locator('#ridePanel small').textContent();console.log(status);assert.equal(status,'Pair · 1 each · 2 total · Archer last');
 await p.screenshot({path:'../mount/order.png'});
 await p.locator('[data-ride=exit]').click();assert(!await p.locator('#ridePanel').isVisible());
 assert.deepEqual(errors,[]);console.log('PASS',await p.locator('#infantryTrain output').textContent());
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
