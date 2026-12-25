// Offline UI test. Only the test page exposes the current presentation state.
const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict');
const out=process.argv[2]||'../v',file='dist/Veilwards_P-VIS-02-P07-P03-P01-C01_Mounted_Knight_Solo.html';
const raw=fs.readFileSync(file,'utf8');
const data={hash:require('crypto').createHash('sha256').update(raw).digest('hex'),events:[]};
function status(){
 return {mode:individualAnimationMode,model:infantryChoice,carry:vanguardCarry,
  finish:[parityFinish,finalSoldiers,formationSpears,meleeLanes,extendedHem,roundedInfantry,infantryHat],
  scales:[followerPercent,captainPercent,smallSoldierScale],
  units:state.squads.map(s=>s.type),targets:state.enemies.length,span:cameraRig.span,terrain:!!state.trainingCustomObstacles};
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const touch of [false,true]){
  const errors=[],urls=[],label=touch?'touch':'desktop';
  const p=await b.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:760},isMobile:touch,hasTouch:touch,offline:true});
  p.setDefaultTimeout(180000);
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith('blob:'))urls.push(r.url())});
  const html=raw.replace('scheduleFrame();\n})();','window.groupRefs=()=>[...individualVisuals.values()];window.packed=()=>JSON.stringify(packState());window.currentLab='+status.toString()+';scheduleFrame();\n})();');
  await p.route('http://localhost:3000/',r=>r.fulfill({body:html,contentType:'text/html'}));
  await p.goto('http://localhost:3000/');
  await p.waitForFunction(()=>window.currentLab&&document.querySelector('#infantryTrain input[type=range]'));
  const snapshot=async name=>{
   const r=await p.evaluate(()=>currentLab());data.events.push({label,name,...r});console.log(label,name,r.scales,r.units.length);return r;
  };
  const t=await snapshot('boot');
  assert.deepEqual([t.mode,t.model,t.carry],['warband-anchoring','equipped','stable']);
  assert.deepEqual(t.finish,[true,true,true,true,true,true,'class']);assert.deepEqual(t.scales,[80,130,1]);
  const panel=p.locator('#trainingPanel');
  assert.equal(await panel.locator('#infantryTrain select,#individualAnimationLab,#individualAnimationMode,#trainingMovementLab,#individualReactionStrength').count(),0);
  assert.equal(await panel.locator('input[type=range]').count(),2);
  assert(!/regiment leader|original model|animation lab/i.test(await panel.innerText()));
  assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight>el.clientHeight));
  await p.screenshot({path:out+'/views/'+label+'.png'});
  const slider=panel.locator('#infantryTrain input[type=range]');
  assert.deepEqual(await slider.evaluateAll(els=>els.map(e=>[e.min,e.max,e.step])),[['70','100','1'],['100','130','1']]);
  const click=async sel=>{const el=p.locator(sel);if(touch)await el.tap();else await el.click()};
  if(touch){
   const el=slider.first();await el.scrollIntoViewIfNeeded();const r=await el.boundingBox();
   await p.touchscreen.tap(r.x+r.width*.2,r.y+r.height/2);
   assert.notEqual((await snapshot('touch slider')).scales[0],80);
  }
  await p.evaluate(()=>{
   const a=document.querySelectorAll('#infantryTrain input[type=range]');
   for(const [s,c] of [[70,100],[100,130],[80,130],[83,127]]){
    const before=packed(),groups=groupRefs();
    [s,c].forEach((v,i)=>{a[i].value=v;a[i].dispatchEvent(new Event('input'))});
    if(before!==packed()||groups.some((g,i)=>g!==groupRefs()[i]))throw Error('reset');
    if(document.querySelector('#soldierValue').textContent!==s+'%'||document.querySelector('#captainValue').textContent!==c+'%')throw Error('readout');
   }
  });
  await click('#inspectCaptain');assert.equal((await snapshot('close')).span,2.5);
  await click('#captainHome');assert((await snapshot('tactical')).span>7);
  const tests=await p.evaluate(()=>{
   const results=[];
   for(const name of ['profiles','battle','roster','defaults']){
    document.querySelector('[data-drill='+name+']').click();results.push(currentLab());
   }
   document.querySelector('#captainTerrain').click();results.push(currentLab());
   for(const id of ['trainingHeal','trainingResetCombat','trainingClearAll'])document.getElementById(id).click();
   results.push(currentLab());return results;
  });
  data.events.push({label,tests});
  for(const r of tests)assert.deepEqual(r.scales,[83,127,1]);
  assert.deepEqual(tests.map(r=>r.units.length),[3,5,8,5,5,0]);assert.equal(tests[1].targets,4);assert(tests[4].terrain);
  await p.selectOption('#trainingUnit','hero:archer');await click('#trainingPlace');
  const canvas=await p.locator('#scene').boundingBox();
  if(touch)await p.touchscreen.tap(canvas.x+canvas.width/2,canvas.y+canvas.height/2);
  else await p.mouse.click(canvas.x+canvas.width/2,canvas.y+canvas.height/2);
  assert.deepEqual((await snapshot('spawn')).units,['archer']);
  await click('#scaleReset');assert.deepEqual((await snapshot('reset')).scales,[80,130,1]);
  assert.deepEqual(errors,[]);assert.deepEqual(urls,['http://localhost:3000/']);
  await p.close();fs.writeFileSync(out+'/log/standalone.json',JSON.stringify(data));
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
