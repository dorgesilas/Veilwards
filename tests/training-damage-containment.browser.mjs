import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {after,before,test} from 'node:test';
import {buildName,chromium,fixtureBoot,launchOptions,openFixture} from './silhouette-fixture.mjs';

const previous=process.env.REL02D_PREVIOUS_DIST;
const source=await readFile(previous?join(previous,'Veilwards_v4.48_Solo.html'):new URL('../dist/'+buildName,import.meta.url),'utf8');
const end=fixtureBoot(source)+'\n})();';
const html=source.replace(end,`
 window.damageProbe={
  setup(reset){
   startTrainingGround();
   $('trainingFaction').value='ally';
   $('trainingUnit').value='hero:vanguard';
   $('trainingPlace').click();
   if(!trainingSpawnAt(9,7))throw Error('fixture deployment failed');
   $('trainingPlace').click();
   changeAllyMaxHP(state.squads[0],185);
   if(reset)applyTrainingDamage('50');
   return this.read();
  },
  inject(reset){
   const fail=()=>{throw Error('injected after Training damage mutation');};
   if(reset){
    const original=resetTrainingCombatTest;
    resetTrainingCombatTest=(...args)=>{resetTrainingCombatTest=original;original(...args);fail();};
   }else{
    const original=resolveIncomingAllyDamage;
    resolveIncomingAllyDamage=(...args)=>{resolveIncomingAllyDamage=original;original(...args);fail();};
   }
  },
  read(){
   const unit=state.squads[0];
   return {hp:unit?.hp,soldiers:unit?.soldiers,phase:state.phase,time:state.time,
    ...window.__VEILWARDS_DEV__.runtimeFailure(),open:$('frameFailureDialog').open};
  }
 };
 `+end);

let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());

// The controls are enumerated independently of the runtime registration.
for(const [suffix,hp] of [['25',138.75],['50',92.5],['75',46.25],['99',1.85],['Custom',175.75],['Lethal',0],['Reset',185]]){
 if(previous&&suffix!=='75'&&suffix!=='50')continue;
 test('V10 Training '+suffix+' preserves damage and contains a post-mutation exception',async t=>{
  const page=await browser.newPage({viewport:{width:960,height:720}});
  t.after(()=>page.close());
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await openFixture(page,html);
  if(suffix==='25'){
   const percentageIds=await page.locator('button[id^="trainingDamage"]').evaluateAll(buttons=>
    buttons.map(button=>button.id).filter(id=>/^trainingDamage[0-9]+$/.test(id)));
   assert.deepEqual(percentageIds,['trainingDamage25','trainingDamage50','trainingDamage75','trainingDamage99']);
  }
  const control=page.locator('#trainingDamage'+suffix),reset=suffix==='Reset';
  const before=await page.evaluate(reset=>damageProbe.setup(reset),reset);
  assert.equal(before.hp,reset?92.5:185);
  if(!reset)assert.equal(before.soldiers,4);
  await control.click();
  const healthy=await page.evaluate(()=>damageProbe.read());
  assert.ok(Math.abs(healthy.hp-hp)<1e-8);
  assert.equal(healthy.fatal,null);
  if(suffix==='75')assert.equal(healthy.soldiers,0);
  await page.evaluate(reset=>{damageProbe.setup(reset);damageProbe.inject(reset);},reset);
  await control.click();
  const stopped=await page.evaluate(()=>damageProbe.read());
  assert.ok(Math.abs(stopped.hp-healthy.hp)<1e-8);
  assert.equal(stopped.soldiers,healthy.soldiers);
  await page.evaluate(()=>stepFrame());
  const later=await page.evaluate(()=>damageProbe.read());
  t.diagnostic(JSON.stringify({before,healthy,stopped,later,errors}));
  if(previous&&suffix==='75'){
   assert.equal(stopped.fatal,null);
   assert.equal(stopped.open,false);
   assert.ok(later.time>stopped.time);
   assert.deepEqual(errors,['injected after Training damage mutation']);
   return;
  }
  assert.equal(stopped.fatal,'authoritative-failure');
  assert.equal(stopped.last.phase,'local-training-trainingDamage'+suffix);
  assert.equal(stopped.last.message,'injected after Training damage mutation');
  assert.equal(stopped.open,true);
  assert.equal(later.time,stopped.time);
  await page.locator('#trainingClearAll').evaluate(button=>button.click());
  assert.equal(await page.evaluate(()=>damageProbe.read().hp),stopped.hp);
  await page.getByRole('button',{name:'Return to menu'}).click();
  assert.equal(await page.evaluate(()=>damageProbe.read().phase),'menu');
  await page.evaluate(()=>{damageProbe.setup(false);stepFrame();});
  const restarted=await page.evaluate(()=>damageProbe.read());
  assert.equal(restarted.fatal,null);
  assert.equal(restarted.hp,185);
  assert.ok(restarted.time>0);
  assert.deepEqual(errors,[]);
 });
}
