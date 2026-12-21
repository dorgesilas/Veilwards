const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
(async()=>{
const file=path.resolve('offline/Veilwards_P-VIS-02-P07-P01-C01_Solo.html'),body=fs.readFileSync(file);
const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html'});res.end(body)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
for(const url of ['http://127.0.0.1:'+server.address().port+'/','file://'+file]){
 const data={url,sha256:require('crypto').createHash('sha256').update(body).digest('hex'),errors:[],requests:[]};
 const p=await b.newPage({viewport:{width:1200,height:720},offline:url.startsWith('file:')});
 p.on('pageerror',e=>data.errors.push(e.message));
 p.on('request',req=>{if(!req.url().startsWith('blob:'))data.requests.push(req.url())});
 await p.route('**/*',route=>route.request().url().startsWith('blob:')||route.request().url()===url?route.continue():route.abort());
 try{
 await p.goto(url,{timeout:180000});
 const control=p.locator('#infantryTrain select[aria-label="Vanguard sword carry"]');
 await control.waitFor({timeout:180000});
 data.carry=await control.inputValue();data.finish=await p.locator('#infantryTrain select[aria-label="Infantry finish"]').inputValue();assert.equal(data.finish,"arrival-c01");
 data.scale=await p.locator('#infantryTrain select[aria-label="Figurine scale"]').inputValue();
 await p.locator('#infantryTrain button').getByText('Lancer',{exact:true}).click({timeout:180000});
 await p.waitForFunction(()=>document.querySelector('#infantryTrain output')?.textContent.includes('21 imported'),null,{timeout:180000});
 data.render=await p.locator('#infantryTrain output').textContent();
 assert.equal(data.carry,'stable');assert.equal(data.scale,'1');assert.deepEqual(data.errors,[]);
 data.passed=true;
 }catch(e){data.passed=false;data.failure=e.message.slice(0,390)}
 console.log(JSON.stringify(data));await p.close();
}
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1)})
