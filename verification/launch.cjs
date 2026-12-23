const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
(async()=>{
const file=path.resolve('offline/Veilwards_P-VIS-02-P07-P02-P03-C01_Solo.html'),body=fs.readFileSync(file);
const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html'});res.end(body)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
for(const url of ['http://127.0.0.1:'+server.address().port+'/','file://'+file]){
 const data={url,sha256:require('crypto').createHash('sha256').update(body).digest('hex'),errors:[],requests:[]};
 const p=await b.newPage({viewport:{width:820,height:470},offline:url.startsWith('file:')});
 p.on('pageerror',e=>data.errors.push(e.message));
 p.on('request',req=>{if(!req.url().startsWith('blob:'))data.requests.push(req.url())});
 await p.route('**/*',route=>route.request().url().startsWith('blob:')||route.request().url()===url?route.continue():route.abort());
 try{
 await p.goto(url,{timeout:180000});
 const sliders=p.locator('#infantryTrain input[type=range]');
 await sliders.first().waitFor({timeout:90000});
 data.scales=await sliders.evaluateAll(els=>els.map(e=>+e.value));assert.deepEqual(data.scales,[80,130]);
 assert.equal(await p.locator('#infantryTrain select').count(),0);
 await p.waitForFunction(()=>document.querySelector('#infantryTrain output')?.textContent.includes('25 imported'),null,{timeout:180000});
 data.ranges=await sliders.evaluateAll(els=>els.map(e=>[e.min,e.max]));
 assert.deepEqual(data.ranges,[['70','100'],['100','130']]);
 await sliders.first().evaluate(e=>{e.value=70;e.dispatchEvent(new Event('input'))});
 await p.locator('#scaleReset').evaluate(e=>e.click());
 assert.deepEqual(await sliders.evaluateAll(els=>els.map(e=>+e.value)),[80,130]);
 data.render=await p.locator('#infantryTrain output').textContent();
assert.deepEqual(data.errors,[]);
 data.passed=true;
 }catch(e){data.passed=false;data.failure=e.message.slice(0,390)}
 console.log(JSON.stringify(data));await p.close();
}
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)})
