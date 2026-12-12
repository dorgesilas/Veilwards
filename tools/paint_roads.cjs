// Rebuild the checked-in, transparent road atlas. No external artwork or network.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../src/experiments/terrain');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-gpu']});
 try{
  const page=await browser.newPage();
  await page.addScriptTag({content:fs.readFileSync(path.join(root,'atlas.part'),'utf8')});
  const url=await page.evaluate(()=>roadAtlas().toDataURL());
  const bytes=Buffer.from(url.split(',')[1],'base64');
  fs.writeFileSync(process.argv[2]||path.join(root,'road-atlas.png'),bytes);
  console.log(browser.version(),crypto.createHash('sha256').update(bytes).digest('hex'),bytes.length);
 }finally{await browser.close();}
})();
