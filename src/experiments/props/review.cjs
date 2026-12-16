const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
const {title}=require('./build.cjs')
const root=process.argv[2],out=process.argv[3],mode=process.argv[4]||'review'
const manifest=JSON.parse(fs.readFileSync(root+'/original/manifest.json'))
const errors=[]
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(!['/original','/replacement'].includes(url.pathname)){errors.push(url.href);return r.abort()}
  return r.fulfill({path:root+url.pathname+'/'+title,contentType:'text/html'})
 })
 const go=async name=>{await p.goto('http://localhost/'+name+'?review');await p.waitForFunction(()=>window.lab)}
 await go('original')
 const set=patch=>p.evaluate(a=>lab.set(a),patch),info=()=>p.evaluate(()=>lab.info())
 const snap=async name=>p.screenshot({path:out+'/'+name+'.png',timeout:20000})
 const ids=Object.keys(manifest.assets)
 const log={browser:browser.version(),init:(await info()).initMs,gl:await p.evaluate(()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
 })}
 if(mode==='bench'){
  await p.setViewportSize({width:1024,height:640})
  log.canvas=await p.locator('canvas').boundingBox()
  log.rows=[]
  const cases=[[0],[20],[100],[300],[600],[300,'medium'],[300,'low'],[300,'high',false],[300,'high',true,false],[300,'high',false,false],[300,'low',false,false,true]]
  for(let rep=1;rep<=2;rep++)for(const [count,tier='high',shadows=true,effects=true,thin=false] of rep===1?cases:cases.slice().reverse()){
   const patch={mode:'Stress',count,tier,shadows,fire:effects,cloth:effects,thin}
   await set(patch)
   const row={rep,...patch,...await p.evaluate(()=>lab.sample(1800))}
   log.rows.push(row);console.log(rep,count,tier,row.fps,row.calls)
   fs.writeFileSync(out+'/measurements.json',JSON.stringify(log,null,2))
  }
 }else{
  await snap('desktop')
  await p.getByRole('button',{name:'Compare',exact:true}).click();await snap('tiers')
  await p.selectOption('#kind','Palette');await set({id:'banner'});await snap('palettes')
  await set({id:'tent-small',mode:'Inspect',reference:'Soldier'});await snap('scale')
  await set({id:'guard-shelter',reference:'Watchtower'});await snap('watchtower')
  await set({id:'fence-light',reference:'None',bounds:true,slope:true});await snap('slope')
  await p.click('#reverse');await snap('reverse')
  await set({mode:'Stress',count:100,bounds:false,slope:false});await snap('stress')
  const stress=await set({mode:'Stress',count:600,tier:'low',thin:true,shadows:false,cloth:false,fire:false})
  const full=await set({tier:'high',thin:false})
  const required=arr=>arr.filter(x=>manifest.assets[x.id].mustShow).map(x=>[x.id,x.matrix])
  assert.deepEqual(required(full.placements),required(stress.placements))
  log.protected=required(full.placements).length
  log.thinned=stress.visible
  const pair={mode:'Compare',kind:'Two placements',id:'crate',shadows:true}
  const orig=await set(pair);await snap('crate-before')
  const before=(await info()).cache
  for(let j=0;j<12;j++)await set({palette:['vale','slate','heath'][j%3]})
  assert.equal(before,(await info()).cache);log.paletteCache=before
  await set({mode:'Inspect',id:'tent-small',palette:'vale',fire:true,cloth:true})
  await p.setViewportSize({width:390,height:844})
  await snap('mobile')
  await p.click('#browse');await snap('mobile-library')
  await p.locator('.item').filter({hasText:'Campfire'}).click()
  assert.equal((await info()).id,'campfire')
  await p.click('#tune');await p.click('#bounds');await snap('mobile-settings')
  await p.click('#tune');await p.click('#next');assert.equal((await info()).id,'bedroll')
  await p.setViewportSize({width:1220,height:780})
  // Capture the rendered stage alone with its heading, omitting performance text.
  await p.addStyleTag({content:'#bottom{display:none}#heading{top:3%}h1{font-size:26px}#id{font-size:11px}'})
  for(const id of ids){
   await set({mode:'Inspect',id,bounds:false,reference:'None',tier:'high'})
   await p.locator('#stage').screenshot({path:out+'/'+id+'-close.png'})
   await set({mode:'Compare',kind:'Tier'})
   await p.locator('#stage').screenshot({path:out+'/'+id+'-tiers.png'})
   await set({mode:'Inspect',reference:'Soldier'})
   await p.evaluate(()=>document.querySelector('#rts').click())
   await p.waitForTimeout(160)
   await p.locator('#stage').screenshot({path:out+'/'+id+'-rts.png'})
  }
  await p.setViewportSize({width:1280,height:800})
  await go('replacement')
  const alt=await set(pair);await snap('crate-after')
  assert.equal(orig.placements.length,2)
  for(const [i,x] of orig.placements.entries()){
   const y=alt.placements[i]
   assert.equal(y.id,'crate');assert.notEqual(x.hash,y.hash);assert.deepEqual(x.matrix,y.matrix)
  }
  assert.notDeepEqual(alt.placements[0].matrix,alt.placements[1].matrix)
  Object.assign(log,{orig,alt,errors})
  fs.writeFileSync(out+'/checks.json',JSON.stringify(log,null,2))
 }
 assert.deepEqual(errors,[])
 console.log('PASS',mode)
 }finally{await browser.close()}
})()
