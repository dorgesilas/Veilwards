const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const body=fs.readFileSync(process.env.SOLO||__dirname+'/Veilwards_ENV-01-V01-C01_Solo.html');
const sha=require('node:crypto').createHash('sha256').update(body).digest('hex');
const fields=['W01','W02','W03','W04'];
module.exports=async function run(w,h,check,live=false,instrument=null){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const network=[],errors=[],page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,offline:true});
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,500))}});
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.isNavigationRequest())network.push(r.url())});
  if(live)await page.setContent(body.toString());
  else{
   await page.route('http://localhost/?envTest=1',r=>r.fulfill({body:instrument?instrument(body.toString()):body,contentType:'text/html'}));
   await page.goto('http://localhost/?envTest=1');await page.waitForFunction(()=>window.lab);
  }
  const data=await check(page,fields);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log(JSON.stringify({sha,chromium:browser.version(),width:w,height:h,errors,network,...data},null,2));
 }finally{await browser.close()}
};
