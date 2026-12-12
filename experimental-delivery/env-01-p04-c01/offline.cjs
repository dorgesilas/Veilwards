// node offline.cjs Veilwards_ENV-01-P04-C01_Solo.html > offline.json
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(process.argv[2],'utf8');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({offline:true,viewport:{width:800,height:500}});
  const p=await ctx.newPage(),errors=[],remote=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
  await p.setContent(html);
  await p.waitForFunction(()=>document.querySelector('#arch-total').textContent.includes('77 parts'),null,{timeout:60000});
  await p.keyboard.press('b');
  await p.selectOption('#arch-layout','gallery');
  const gallery=await p.textContent('#arch-total');
  await p.selectOption('#arch-pick','7');
  await p.locator('#size-length').press('Home');
  await p.click('#arch-inspect');
  const short=await p.textContent('#arch-total');
  assert.notEqual(gallery,short);assert.equal(await p.inputValue('#size-length'),'1');
  await p.click('#arch-field');await p.click('#env-close');await p.keyboard.press('n');
  assert(await p.isVisible('#nature-controls'));
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  console.log(JSON.stringify({file:process.argv[2].split('/').pop(),offline:true,gallery,short,remote,errors},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
