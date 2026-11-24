import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import test from 'node:test';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright-core');
const html=await readFile(new URL('../dist/Veilwards_Visual_Showcase_01.html',import.meta.url),'utf8');
const output=process.env.SHOWCASE_CAPTURE_DIR;
const origin='http://veilwards-showcase.test/';
const cases=[[50,2,4],[100,7,14],[200,17,34]];
const regular='vanguard';
const regimentTypes=['archer','knight','lancer','vanguard'];
const inspect=page=>page.evaluate(()=>window.__VEILWARDS_SHOWCASE__.inspect());
const figuresAt=(page,figures,banners)=>page.waitForFunction(([figures,banners])=>{
 const snapshot=window.__VEILWARDS_SHOWCASE__?.inspect();
 return snapshot?.figures===figures&&snapshot.banners===banners;
},[figures,banners],{polling:100});
const unitsAtRest=squads=>squads.every(squad=>!squad.route.length&&!squad.moveVelocity);
const coordinates=squads=>squads.map(({x,z})=>[x,z]);
const unique=array=>[...new Set(array)].sort();
const launch=()=>chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
});

async function openShowcase(browser,options={}){
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true,...options});
 const errors=[],external=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>{
  if(route.request().url()===origin)return route.fulfill({body:html,contentType:'text/html'});
  external.push(route.request().url());
  return route.abort();
 });
 await page.goto(origin);
 await figuresAt(page,50,4);
 return {page,errors,external};
}

async function screenPoint(page,x,y,z){
 const p=await page.evaluate(([x,y,z])=>window.__VEILWARDS_SHOWCASE__.project(x,y,z),[x,y,z]);
 const canvas=await page.locator('#scene').boundingBox();
 return {x:p.x+canvas.x,y:p.y+canvas.y};
}

test('standalone showcase renders the exact idle lineups and supports visual and camera controls',async()=>{
 assert.doesNotMatch(html,/function (beginWave|startTrainingGround|startSoloWithAI|startDraft|spawn|sendSnapshot|update)\(/);
 assert.doesNotMatch(html,/https:\/\/cdn\.jsdelivr\.net|id="(hud|pauseBtn|endOverlay|startMultiplayer)"/);
 if(output)await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  const {page,errors,external}=await openShowcase(browser);
  for(const [population,deployments,banners] of cases){
   await page.selectOption('#population',String(population));
   await figuresAt(page,population,banners);
   const snapshot=await inspect(page),{squads}=snapshot;
   assert.equal(snapshot.phase,'showcase');
   assert.equal(snapshot.enemies,0);
   assert.equal(squads.length,10+deployments*2);
   assert.equal(await page.locator('#populationTotal').innerText(),population+' friendly figures');
   assert.equal(await page.locator('#regimentCount').innerText(),String(deployments*10));
   assert.equal(await page.locator('#bannerCount').innerText(),String(banners));
   assert.ok(unitsAtRest(squads));
   assert.equal(unique(coordinates(squads).map(String)).length,squads.length);
   const heroes=squads.filter(s=>s.archetype==='hero');
   assert.equal(heroes.length,5);
   assert.ok(heroes.every(hero=>hero.soldiers===4));
   assert.deepEqual(unique(heroes.map(hero=>hero.type)),['archer','healer','lancer',regular]);
   const lone=squads.filter(s=>s.archetype==='lone');
   assert.equal(lone.length,5);
   assert.ok(lone.every(hero=>hero.type===regular&&hero.soldiers===0));
   assert.deepEqual(unique(lone.map(hero=>hero.name)),[
    'Champion Swordsman','Legendary Swordsman','Lone Swordsman'
   ]);
   const regiments=squads.filter(s=>s.archetype==='regiment');
   assert.ok(regiments.every(unit=>unit.soldiers===5));
   assert.equal(regiments.filter(s=>s.regimentHalf===0).length,deployments);
   assert.equal(regiments.filter(s=>s.regimentHalf===1).length,deployments);
   assert.deepEqual(unique(regiments.map(unit=>unit.type)),population===50?['lancer',regular]:regimentTypes);
   if(output)await page.screenshot({path:join(output,'showcase-'+population+'.png')});
  }

  await page.selectOption('#population','50');
  for(const [i,types] of [
   ['lancer',regular],['archer',regular],['knight',regular],['archer','lancer'],
   ['knight','lancer'],['archer','knight']
  ].entries()){
   await page.selectOption('#regimentPair',String(i));
   await figuresAt(page,50,4);
   assert.deepEqual(unique((await inspect(page)).squads
    .filter(s=>s.archetype==='regiment').map(s=>s.type)),types);
  }
  await page.selectOption('#regimentPair','0');

  const baseline=await inspect(page);
  const field=page.locator('#stage');
  const before=await field.screenshot();
  const alternatives={
   terrainLayout:'battlefield',environment:'dark',terrainTint:'sand',uniform:'light',cloth:'matte',
   bannerPattern:'cross',bannerShape:'swallowtail',bannerSize:'large',bannerColor:'rust',weapons:'bronze'
  };
  for(const [id,value] of Object.entries(alternatives))await page.selectOption('#'+id,value);
  assert.deepEqual((await inspect(page)).appearance,{...alternatives,regimentPair:'0'});
  await figuresAt(page,50,4);
  assert.notDeepEqual(await field.screenshot(),before);
  for(const [id,value] of Object.entries({
   environment:'bright',uniform:'muted',bannerPattern:'stripe',bannerShape:'pennant',
   bannerSize:'small',bannerColor:'ink',weapons:'steel'
  }))await page.selectOption('#'+id,value);
  await figuresAt(page,50,4);
  await page.click('#resetAppearance');
  assert.deepEqual((await inspect(page)).appearance,baseline.appearance);
  assert.deepEqual(coordinates((await inspect(page)).squads),coordinates(baseline.squads));

  const view=baseline.camera;
  await page.click('#cameraIn');
  assert.ok((await inspect(page)).camera.span<view.span);
  await page.click('#cameraOut');
  await page.click('#cameraRight');
  assert.ok((await inspect(page)).camera.yaw>view.yaw);
  await page.click('#cameraLeft');
  const bounds=await field.boundingBox(),x=bounds.x+bounds.width*.5,y=bounds.y+bounds.height*.42;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+55,y+30,{steps:4});
  await page.mouse.up();
  assert.notEqual((await inspect(page)).camera.x,view.x);
  await page.click('#cameraHome');
  assert.deepEqual((await inspect(page)).camera,view);

  const first=baseline.squads[0];
  const body=await screenPoint(page,first.x,.63,first.z);
  await page.mouse.click(body.x,body.y);
  assert.equal((await inspect(page)).selected,first.id);
  const target={x:first.x-1,z:first.z+1};
  const destination=await screenPoint(page,target.x,0,target.z);
  await page.mouse.click(destination.x,destination.y);
  assert.ok((await inspect(page)).squads[first.id].route.length,'open ground click queues movement');
  await page.waitForFunction(({id,x,z})=>{
   const squad=window.__VEILWARDS_SHOWCASE__.inspect().squads[id];
   return !squad.route.length&&!squad.moveVelocity&&squad.x===x&&squad.z===z;
  },{id:first.id,...target},{polling:100,timeout:20000});
  assert.deepEqual(coordinates((await inspect(page)).squads.slice(1)),coordinates(baseline.squads.slice(1)));
  await page.click('#rebuild');
  const rebuilt=await inspect(page);
  assert.deepEqual(coordinates(rebuilt.squads),coordinates(baseline.squads));
  assert.equal(rebuilt.selected,-1);
  assert.ok(unitsAtRest(rebuilt.squads));
  assert.deepEqual(external,[]);
  assert.deepEqual(errors,[]);
  await page.close();

  const mobile=await openShowcase(browser,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await mobile.page.selectOption('#unitPicker','6');
  assert.match(await mobile.page.locator('#selectionStatus').innerText(),/Champion Swordsman/);
  await mobile.page.selectOption('#unitPicker','7');
  assert.match(await mobile.page.locator('#selectionStatus').innerText(),/Legendary Swordsman/);
  assert.deepEqual(mobile.errors,[]);
  await mobile.page.close();

 }finally{
  await browser.close();
 }
});

test('Performance Lab downloads exact showcase render counts',{skip:!output},async()=>{
 await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  const lab=await openShowcase(browser);
  for(const [population,,banners] of cases){
   await lab.page.click('#showcasePerformanceLab');
   const options=await lab.page.locator('#benchmarkScenario option').evaluateAll(nodes=>nodes.map(node=>node.value));
   assert.deepEqual(options,cases.map(([count])=>'showcase-'+count));
   await lab.page.selectOption('#benchmarkScenario','showcase-'+population);
   await lab.page.click('#benchmarkStart');
   assert.equal(await lab.page.locator('#population').isDisabled(),true);
   await lab.page.waitForFunction(()=>window.__VEILWARDS_SHOWCASE__.benchmark.status().phase==='complete',
    undefined,{polling:500,timeout:65000});
   await lab.page.locator('#benchmarkPanel > summary').click();
   const downloadPromise=lab.page.waitForEvent('download');
   await lab.page.click('#benchmarkExport');
   const download=await downloadPromise;
   const path=join(output,'benchmark-'+population+'.json');
   await download.saveAs(path);
   const report=JSON.parse(await readFile(path,'utf8')),capture=report.captures[0];
   assert.equal(report.status,'complete');
   assert.equal(report.captures.length,1);
   assert.equal(capture.durationMs,30000);
   assert.equal(capture.environment.buildMode,'showcase');
   assert.equal(capture.changedConditions.length,0);
   for(const [key,count] of [['renderedFriendlyFigures',population],['renderedRegimentBanners',banners]]){
    const stat=capture.renderer[key];
    assert.equal(stat.samples,capture.gameRenderSubmissions.events);
    assert.equal(stat.min,count);
    assert.equal(stat.max,count);
   }
   assert.ok(capture.populationTrajectory.every(sample=>sample.alliedFigures===population&&
    sample.liveEnemies===0&&sample.queuedEnemies===0&&sample.ai===0));
   assert.deepEqual(capture.battleWindows,[]);
   assert.deepEqual(report.scenario.layout.enemies,[]);
   assert.ok(unitsAtRest((await inspect(lab.page)).squads));
   assert.equal(await lab.page.locator('#population').isDisabled(),false);
   await lab.page.click('#benchmarkHide');
  }
  assert.deepEqual(lab.errors,[]);
  assert.deepEqual(lab.external,[]);
 }finally{
  await browser.close();
 }
});
