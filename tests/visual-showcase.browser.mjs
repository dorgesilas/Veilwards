import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import test from 'node:test';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const html=await readFile(new URL('../dist/Veilwards_Visual_Showcase_02.html',import.meta.url),'utf8');
const output=process.env.SHOWCASE_CAPTURE_DIR;
const origin='http://veilwards-showcase.test/';
const cases=[[50,2,4],[100,7,14],[200,17,34]];
const conditions=['vis01','static','animated'];
const inspect=page=>page.evaluate(()=>window.__VEILWARDS_SHOWCASE__.inspect());
const unique=items=>[...new Set(items)].sort();
const figuresAt=(page,figures,regiment,warband)=>page.waitForFunction(([figures,regiment,warband])=>{
 const snapshot=window.__VEILWARDS_SHOWCASE__?.inspect();
 return snapshot?.figures===figures&&snapshot.regimentBanners===regiment&&snapshot.warbandBanners===warband;
},[figures,regiment,warband],{polling:150});
const coordinates=squads=>squads.map(({x,z})=>[x,z]);
const idle=squads=>squads.every(s=>!s.route.length&&!s.moveVelocity);
const section=(page,name)=>page.locator('#'+name+'Section > summary').click();
const launch=()=>chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
});

async function openShowcase(browser,options={},showMaterials=false){
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true,...options});
 const errors=[],auxiliary=[];
 page.on('pageerror',error=>errors.push(error.message));
 const body=showMaterials?html.replace('window.__VEILWARDS_SHOWCASE__={',`
  window.verifyMaterials=()=>{
   const incoming=[ceramicHead,ceramicHat,swordBlade,spearTip,curvedBow].map(item=>String(item.id));
   const fixed=[...usedPools].filter(([key])=>incoming.includes(key.split('|')[0])).sort();
   return {
    fixed,pools:[...dynamicPools.keys()].filter(key=>key.includes('showcase-uniform-')).length,
    cloth:uniformMaterials.base.painted.color.getHexString(THREE.SRGBColorSpace),
    terrain:GROUND_TILE_COLORS.map(color=>paintedBlockMaterial(color).color.getHexString())
   };
  };
  window.__VEILWARDS_SHOWCASE__={`):html;
 await page.route('**/*',route=>{
  if(route.request().url()===origin)return route.fulfill({body,contentType:'text/html'});
  auxiliary.push(route.request().url());return route.abort();
 });
 await page.goto(origin);
 await figuresAt(page,50,4,5);
 return {page,errors,auxiliary};
}

async function setNumber(page,id,value){
 await page.locator('#'+id).evaluate((node,value)=>{
  node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));
 },value);
}

async function screenPoint(page,x,y,z){
 const p=await page.evaluate(([x,y,z])=>window.__VEILWARDS_SHOWCASE__.project(x,y,z),[x,y,z]);
 const canvas=await page.locator('#scene').boundingBox();
 return {x:p.x+canvas.x,y:p.y+canvas.y};
}

async function zoomAt(page,x,y,z){
 const pointer=await screenPoint(page,x,y,z);
 await page.mouse.move(pointer.x,pointer.y);
 for(let i=0;i<3;i++)await page.mouse.wheel(0,-260);
 await page.waitForFunction(()=>window.__VEILWARDS_SHOWCASE__.inspect().camera.span<8);
}

async function downloadFrom(page,id,path){
 const pending=page.waitForEvent('download');
 await page.click('#'+id);
 const download=await pending;
 if(path)await download.saveAs(path);
 const contents=await readFile(path??await download.path(),'utf8');
 return JSON.parse(contents);
}

function verifyLineup(snapshot,population,deployments,regimentBanners){
 const {squads,standards}=snapshot;
 assert.equal(snapshot.phase,'showcase');
 assert.equal(snapshot.enemies,0);
 assert.equal(snapshot.figures,population);
 assert.equal(snapshot.banners,regimentBanners+5);
 assert.ok(idle(squads));
 assert.equal(unique(coordinates(squads).map(String)).length,10+deployments*2);
 const heroes=squads.filter(s=>s.archetype==='hero');
 assert.equal(heroes.length,5);
 assert.ok(heroes.every(hero=>hero.soldiers===4));
 assert.deepEqual(unique(heroes.map(hero=>hero.type)),['archer','healer','lancer','vanguard']);
 const lone=squads.filter(s=>s.archetype==='lone');
 assert.equal(lone.length,5);
 assert.ok(lone.every(hero=>hero.soldiers===0&&hero.type==='vanguard'));
 const regiment=squads.filter(s=>s.archetype==='regiment');
 assert.ok(regiment.every(unit=>unit.soldiers===5));
 assert.equal(regiment.filter(s=>s.regimentHalf===0).length,deployments);
 assert.equal(regiment.filter(s=>s.regimentHalf===1).length,deployments);
 assert.equal(unique(standards.map(s=>s.carrierSquad)).length,regimentBanners+5);
 for(const standard of standards){
  assert.equal(standard.carrierMember,0);
  assert.equal(standard.carrierIsHero,false);
  assert.ok(squads[standard.carrierSquad].soldiers>=4);
  assert.ok(standard.attachedEdge.every(value=>value===0));
  assert.equal(standard.family==='warband',squads[standard.carrierSquad].archetype==='hero');
  assert.ok(standard.family==='warband'?standard.height>standard.width:standard.width>standard.height);
 }
}

test('standalone showcase preserves lineups and previews uniforms, physical standards and camera input',async()=>{
 assert.doesNotMatch(html,/function (beginWave|startTrainingGround|startSoloWithAI|startDraft|spawn|sendSnapshot|update)\(/);
 assert.doesNotMatch(html,/https:\/\/cdn\.jsdelivr\.net|id="(hud|pauseBtn|startMultiplayer)"/);
 if(output)await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  const {page,errors,auxiliary}=await openShowcase(browser,{},true);
  for(const [population,deployments,banners] of cases){
   await page.selectOption('#population',String(population));
   await figuresAt(page,population,banners,5);
   const snapshot=await inspect(page);
   verifyLineup(snapshot,population,deployments,banners);
   assert.equal(await page.locator('#bannerCount').innerText(),String(banners));
   assert.equal(await page.locator('#warbandCount').innerText(),'5');
   const identities=snapshot.standards.filter(s=>s.family==='regiment');
   assert.equal(unique(identities.map(s=>[s.colors,s.pattern,s.shape].flat().join('|'))).length,population===50?2:4);
   if(population===200&&output)await page.screenshot({path:join(output,'showcase-200.png')});
  }

  await page.selectOption('#population','50');
  await figuresAt(page,50,4,5);
  for(const [index,types] of [
   ['lancer','vanguard'],['archer','vanguard'],['knight','vanguard'],
   ['archer','lancer'],['knight','lancer'],['archer','knight']
  ].entries()){
   await page.selectOption('#regimentPair',String(index));
   assert.deepEqual(unique((await inspect(page)).squads.filter(s=>s.archetype==='regiment').map(s=>s.type)),types);
  }
  await page.selectOption('#regimentPair','0');
  await page.waitForFunction(()=>{
   const regiments=window.__VEILWARDS_SHOWCASE__.inspect().standards.filter(s=>s.family==='regiment');
   return regiments.length===4&&regiments.every(s=>['vanguard','lancer'].includes(s.type));
  },undefined,{polling:150});

  await section(page,'uniform');
  const fixed=await page.evaluate(()=>verifyMaterials());
  const artwork=s=>s.standards.map(({type,family,shape,pattern,colors})=>({type,family,shape,pattern,colors}));
  const initialArt=artwork(await inspect(page));
  await page.fill('#uniformHex','#647360');
  await page.waitForFunction(()=>verifyMaterials().cloth==='647360'&&verifyMaterials().pools>0);
  const poolSize=(await page.evaluate(()=>verifyMaterials())).pools;
  await setNumber(page,'uniformHue',251);
  await setNumber(page,'uniformSaturation',35);
  await setNumber(page,'uniformLightness',68);
  await page.locator('#uniformPicker').evaluate(node=>{
   node.value='#baa98c';node.dispatchEvent(new Event('input',{bubbles:true}));
  });
  assert.equal((await inspect(page)).appearance.uniformColor,'#baa98c');
  assert.equal((await inspect(page)).appearance.uniformMode,'custom');
  assert.deepEqual(artwork(await inspect(page)),initialArt);
  const dyed=await page.evaluate(()=>verifyMaterials());
  assert.deepEqual(dyed.fixed,fixed.fixed);
  assert.deepEqual(dyed.terrain,fixed.terrain);
  assert.equal(dyed.pools,poolSize,'live edits reuse the same cloth mesh pools');
  await page.selectOption('#uniform','ivory');
  assert.equal((await inspect(page)).appearance.uniformColor,'#e7e0cf');
  await page.click('#resetUniform');
  assert.equal((await inspect(page)).appearance.uniformColor,null);
  await section(page,'uniform');

  await section(page,'regiment');
  const initial=(await inspect(page)).appearance.regimentProportions;
  await setNumber(page,'regimentWidth',1.91);
  const long=(await inspect(page)).appearance.regimentProportions;
  assert.deepEqual(long,{...initial,width:1.91});
  await setNumber(page,'regimentHeight',.59);
  await setNumber(page,'regimentPole',2.80);
  assert.deepEqual((await inspect(page)).appearance.regimentProportions,{width:1.91,height:.59,poleHeight:2.80});
  await page.selectOption('#bannerMode','global');
  await page.selectOption('#bannerPattern','cross');
  await page.selectOption('#bannerShape','swallowtail');
  await page.selectOption('#bannerColor','rust');
  await page.selectOption('#bannerSize','large');
  assert.equal((await inspect(page)).appearance.regimentProportions.width,1.91*1.34);
  await page.click('#originalProportions');
  assert.deepEqual((await inspect(page)).appearance.regimentProportions,{width:.38,height:.39,poleHeight:1.97});
  await section(page,'regiment');

  await section(page,'warband');
  await setNumber(page,'warbandWidth',.58);
  await setNumber(page,'warbandHeight',1.5);
  await setNumber(page,'warbandPole',3.30);
  assert.deepEqual((await inspect(page)).appearance.warbandProportions,{width:.58,height:1.5,poleHeight:3.3});
  await page.uncheck('#warbandEnabled');
  await figuresAt(page,50,4,0);
  await page.check('#warbandEnabled');
  await figuresAt(page,50,4,5);
  await section(page,'warband');

  await section(page,'animation');
  await setNumber(page,'bannerSpeed',1.48);
  await setNumber(page,'bannerAmplitude',.24);
  const sample=(await inspect(page)).standards.map(s=>s.freeEdge);
  assert.ok(unique(sample).length>1,'carriers use different phases');
  await page.waitForFunction(sample=>{
   const snapshot=window.__VEILWARDS_SHOWCASE__.inspect();
   return snapshot.standards.every(s=>s.attachedEdge.every(v=>v===0))&&
    snapshot.standards.some((s,i)=>Math.abs(s.freeEdge-sample[i])>.015);
  },sample,{polling:150});
  await page.uncheck('#bannerAnimated');
  await page.waitForFunction(()=>{
   const s=window.__VEILWARDS_SHOWCASE__.inspect();
   return s.bannerUploads===0&&s.standards.every(standard=>standard.freeEdge===0);
  });
  await section(page,'animation');

  await section(page,'rendering');
  await page.selectOption('#appearancePreset','vis01');
  await figuresAt(page,50,4,0);
  assert.equal((await inspect(page)).standards.length,0);
  await page.selectOption('#appearancePreset','static');
  await figuresAt(page,50,4,5);
  assert.equal((await inspect(page)).appearance.animationEnabled,false);
  await page.selectOption('#appearancePreset','animated');
  await section(page,'rendering');
  const config=await downloadFrom(page,'exportAppearance');
  assert.equal(config.version,'visual-showcase-02');
  assert.equal(config.population,50);
  assert.equal(config.animationEnabled,true);

  await section(page,'uniform');
  await page.selectOption('#uniform','stone');
  await section(page,'uniform');
  await zoomAt(page,6.5,.5,8);
  if(output)await page.screenshot({path:join(output,'regiment-horizontal.png')});
  await page.click('#cameraHome');
  await zoomAt(page,5,.5,10);
  if(output)await page.screenshot({path:join(output,'warband-vertical.png')});

  const heading=(await inspect(page)).camera.yaw;
  for(let i=0;i<4;i++)await page.click('#cameraRight');
  assert.ok((await inspect(page)).camera.yaw>heading);
  await page.waitForFunction(()=>window.__VEILWARDS_SHOWCASE__.inspect().standards.every(s=>s.attachedEdge.every(v=>v===0)));
  for(let i=0;i<9;i++)await page.click('#cameraOut');
  assert.equal((await inspect(page)).camera.span,27);
  const stage=await page.locator('#scene').boundingBox();
  const x=stage.x+stage.width*.5,y=stage.y+stage.height*.42;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+55,y+30,{steps:4});await page.mouse.up();
  assert.notEqual((await inspect(page)).camera.x,0);
  await page.click('#cameraHome');
  assert.equal((await inspect(page)).camera.span,12);
  const initialSquads=(await inspect(page)).squads;
  const carrier=(await inspect(page)).standards.find(s=>s.carrierSquad===0);
  const hero=await screenPoint(page,3,.63,10),destination=await screenPoint(page,2,0,11);
  await page.mouse.click(hero.x,hero.y);
  assert.equal((await inspect(page)).selected,0);
  await page.mouse.click(destination.x,destination.y);
  await page.waitForFunction(()=>{
   const s=window.__VEILWARDS_SHOWCASE__.inspect().squads[0];
   return !s.route.length&&!s.moveVelocity&&s.x===2&&s.z===11;
  },undefined,{polling:150,timeout:30000});
  const moved=(await inspect(page)).standards.find(s=>s.carrierSquad===0);
  assert.notDeepEqual(moved.worldPosition,carrier.worldPosition);
  assert.notEqual(moved.heading,carrier.heading);
  assert.ok(moved.attachedEdge.every(value=>value===0));
  await page.click('#rebuild');
  assert.deepEqual(coordinates((await inspect(page)).squads),coordinates(initialSquads));
  await section(page,'environment');
  await page.selectOption('#terrainLayout','battlefield');
  await page.selectOption('#terrainTint','sand');
  await page.selectOption('#environment','bright');
  await page.click('#resetAppearance');
  assert.equal((await inspect(page)).appearance.terrainLayout,'open');
  assert.equal((await inspect(page)).appearance.uniformMode,'original');
  assert.deepEqual(errors,[]);
  assert.deepEqual(auxiliary,[]);
  await page.close();

  const mobile=await openShowcase(browser,{viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  assert.ok(await mobile.page.locator('#uniformSection > summary').isVisible());
  assert.equal(await mobile.page.locator('#uniformSection').evaluate(node=>node.open),false);
  await section(mobile.page,'uniform');
  await mobile.page.selectOption('#uniform','muted');
  assert.equal((await inspect(mobile.page)).appearance.uniformMode,'muted');
  assert.deepEqual(mobile.errors,[]);
  await mobile.page.close();
 }finally{await browser.close();}
});

test('Performance Lab exports matched VIS-01, static and animated runs',{skip:!output},async()=>{
 await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  for(const [population,,regimentBanners] of cases){
   const {page,errors,auxiliary}=await openShowcase(browser,{viewport:{width:1120,height:690}});
   await section(page,'rendering');
   await page.click('#showcasePerformanceLab');
   await page.selectOption('#benchmarkScenario','showcase-'+population);
   await page.check('#benchmarkMatchBanners');
   await page.click('#benchmarkStart');
   assert.equal(await page.locator('#population').isDisabled(),true);
   await page.waitForFunction(()=>window.__VEILWARDS_SHOWCASE__.benchmark.status().phase==='complete',
    undefined,{polling:500,timeout:235000});
   await page.locator('#benchmarkPanel > summary').click();
   const report=await downloadFrom(page,'benchmarkExport',join(output,'matched-'+population+'.json'));
   assert.equal(report.status,'complete');
   assert.equal(report.bannerComparison,'matched');
   assert.deepEqual(report.captures.map(c=>c.bannerCondition),conditions);
   const [baseline,staticCase,animated]=report.captures;
   for(const [index,c] of report.captures.entries()){
    assert.equal(c.durationMs,30000);
    assert.equal(c.environment.buildMode,'showcase');
    assert.deepEqual(c.changedConditions,[]);
    for(const key of ['camera','viewport','framebuffer','terrainMode','sphereMode','shadows','receiverPolicy']){
     assert.deepEqual(c.settings[key],baseline.settings[key],key);
    }
    for(const [key,count] of [
     ['renderedFriendlyFigures',population],['renderedRegimentBanners',regimentBanners],
     ['renderedWarbandBanners',index?5:0],['renderedBanners',regimentBanners+(index?5:0)],
     ['animatedBannerCloths',index===2?regimentBanners+5:0]
    ]){
     const stat=c.renderer[key];
     assert.equal(stat.samples,c.gameRenderSubmissions.events);
     assert.equal(stat.min,count);
     assert.equal(stat.max,count);
    }
    assert.ok(c.populationTrajectory.every(sample=>sample.alliedFigures===population&&
     sample.liveEnemies===0&&sample.queuedEnemies===0&&sample.ai===0));
    assert.deepEqual(c.battleWindows,[]);
   }
   assert.equal(baseline.settings.showcase.bannerMode,'legacy');
   assert.equal(staticCase.settings.showcase.animationEnabled,false);
   assert.equal(animated.settings.showcase.animationEnabled,true);
   assert.equal(staticCase.renderer.calls.mean,animated.renderer.calls.mean,'deformation adds no drawing pass');
   assert.equal(await page.locator('#population').isDisabled(),false);
   assert.equal((await inspect(page)).appearance.animationEnabled,true);
   assert.deepEqual(errors,[]);
   assert.deepEqual(auxiliary,[]);
   await page.close();
  }
 }finally{await browser.close();}
});
