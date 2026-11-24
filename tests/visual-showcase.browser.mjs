import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import test from 'node:test';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const html=await readFile(new URL('../dist/Veilwards_Visual_Showcase_03.html',import.meta.url),'utf8');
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
const tab=(page,name)=>page.click('#'+name+'Tab');
const section=(page,name)=>page.locator('#'+name+'Section > summary').click();
const colorTarget=(page,target)=>page.selectOption('#colorTarget',target);
const material=async(page,group)=>{
 const details=page.locator('#'+group+'Material');
 if(!await details.evaluate(node=>node.open))await details.locator('summary').click();
};
const colorHex=(page,group,color)=>page.fill('#'+group+'-hex',color);
const launch=()=>chromium.launch({
 executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
});

async function openShowcase(browser,options={},showMaterials=false){
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true,...options});
 const errors=[],auxiliary=[];
 page.on('pageerror',error=>errors.push(error.message));
 const body=showMaterials?html.replace("  draw(m,wx,wy,wz,sx*k,sy*k,sz*k,painted,angle,",`
  if(window.testParts&&group){
   window.testParts.push({archetype,type,hero,group,shade,
    color:typeof painted==='string'?painted:'#'+painted.painted.color.getHexString(),
    slot:typeof painted==='string'?null:painted.key});
  }
  draw(m,wx,wy,wz,sx*k,sy*k,sz*k,painted,angle,`).replace('window.__VEILWARDS_SHOWCASE__={',`
  window.verifyMaterials=()=>{
   const submit=renderer.render;
   window.testParts=[];
   renderer.render=()=>{};
   try{
    render(null,showcasePresentation);
    return {
     parts:window.testParts,slots:colorSuiteSlotCount(),pools:dynamicPools.size,
     paintedCache:paintedVertexMaterialCache.size,materialCache:materialCache.size,
     terrain:GROUND_TILE_COLORS.map(color=>paintedBlockMaterial(color).color.getHexString())
    };
   }finally{window.testParts=null;renderer.render=submit;}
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

  await tab(page,'banners');
  if(!await page.locator('#regimentSection').evaluate(node=>node.open))await section(page,'regiment');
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

  await tab(page,'performance');
  await page.selectOption('#appearancePreset','vis01');
  await figuresAt(page,50,4,0);
  assert.equal((await inspect(page)).standards.length,0);
  await page.selectOption('#appearancePreset','static');
  await figuresAt(page,50,4,5);
  assert.equal((await inspect(page)).appearance.animationEnabled,false);
  await page.selectOption('#appearancePreset','animated');
  const config=await downloadFrom(page,'exportAppearance');
  assert.equal(config.version,'visual-showcase-03');
  assert.equal(config.population,50);
  assert.equal(config.animationEnabled,true);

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
  await tab(page,'lineup');
  await page.click('#rebuild');
  assert.deepEqual(coordinates((await inspect(page)).squads),coordinates(initialSquads));
  await tab(page,'world');
  await page.selectOption('#terrainLayout','battlefield');
  await page.selectOption('#terrainTint','sand');
  await page.selectOption('#environment','bright');
  await page.click('#resetAppearance');
  assert.equal((await inspect(page)).appearance.terrainLayout,'open');
  assert.equal((await inspect(page)).appearance.materials.hero.uniform.master,null);
  assert.deepEqual(errors,[]);
  assert.deepEqual(auxiliary,[]);
  await page.close();

  const mobile=await openShowcase(browser,{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  await tab(mobile.page,'color');
  const mobileStage=await mobile.page.locator('#stage').boundingBox();
  assert.ok(mobileStage.height>=385&&mobileStage.width>570,'landscape keeps a separate full-height battlefield');
  assert.equal(await mobile.page.locator('#worldPanel').isHidden(),true);
  await colorTarget(mobile.page,'hero');
  await material(mobile.page,'uniform');
  await mobile.page.selectOption('#uniform-preset','#818278');
  assert.equal((await inspect(mobile.page)).appearance.materials.hero.uniform.master,'#818278');
  assert.deepEqual(mobile.errors,[]);
  await mobile.page.close();
 }finally{await browser.close();}
});

const suite=async page=>(await inspect(page)).appearance.materials;
const rendered=page=>page.evaluate(()=>verifyMaterials());
const groupParts=(snapshot,group)=>snapshot.parts.filter(part=>part.group===group);
const bannerIdentity=snapshot=>snapshot.standards.map(({carrierSquad,type,family,shape,pattern,colors})=>
 ({carrierSquad,type,family,shape,pattern,colors}));

test('Color Suite edits individual and mixed targets, reuses slots, and restores appearance files',async t=>{
 if(output)await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  const {page,errors,auxiliary}=await openShowcase(browser,{},true);
  const baseline=await rendered(page),identity=bannerIdentity(await inspect(page));
  const originalSuite=await suite(page);
  await tab(page,'color');
  await colorTarget(page,'regiment');
  await material(page,'head');
  await setNumber(page,'head-exposed',-10);
  assert.equal((await suite(page)).regiment.head.master,null);
  assert.ok(groupParts(await rendered(page),'head').some(part=>part.slot?.includes('head-exposed-original-')));
  await page.click('#head-reset');

  await material(page,'uniform');
  await colorHex(page,'uniform','#466780');
  await setNumber(page,'uniform-darker',9);
  await colorTarget(page,'hero');
  await colorHex(page,'uniform','#35947c');
  await setNumber(page,'uniform-darker',18);
  await colorTarget(page,'lone');
  await colorHex(page,'uniform','#ad6043');
  const separate=await suite(page);
  const uniforms=groupParts(await rendered(page),'uniform');
  for(const [archetype,color] of [['regiment','#466780'],['hero','#35947c'],['lone','#ad6043']]){
   const main=uniforms.filter(part=>part.archetype===archetype&&part.shade==='main');
   assert.ok(main.length);
   assert.deepEqual(unique(main.map(part=>part.color)),[color]);
  }
  assert.ok(uniforms.some(part=>part.archetype==='hero'&&part.hero&&part.slot==='showcase-color-hero-uniform-main'));
  assert.ok(uniforms.some(part=>part.archetype==='hero'&&!part.hero&&part.slot==='showcase-color-hero-uniform-main'));
  assert.deepEqual(groupParts(await rendered(page),'weapons'),groupParts(baseline,'weapons'));
  assert.deepEqual(groupParts(await rendered(page),'head'),groupParts(baseline,'head'));
  assert.deepEqual(bannerIdentity(await inspect(page)),identity);

  await colorTarget(page,'except-lone');
  assert.equal(await page.locator('#uniform-hex').getAttribute('placeholder'),'Mixed');
  assert.equal(await page.locator('#uniformMaterial [data-value="darker"]').innerText(),'Mixed');
  await setNumber(page,'uniform-lighter',26);
  await setNumber(page,'uniform-hue',166);
  const mixed=await suite(page);
  assert.deepEqual(mixed.lone,separate.lone);
  for(const key of ['hero','regiment']){
   assert.equal(mixed[key].uniform.lighter,26);
   assert.equal(mixed[key].uniform.darker,separate[key].uniform.darker);
   assert.deepEqual(mixed[key].uniform.hsl,{...separate[key].uniform.hsl,hue:166});
  }
  await setNumber(page,'uniform-saturation',47);
  const saturated=await suite(page);
  for(const archetype of ['regiment','hero']){
   assert.deepEqual(saturated[archetype].uniform.hsl,{...mixed[archetype].uniform.hsl,saturation:47});
  }
  await setNumber(page,'uniform-lightness',39);
  const alike=await suite(page);
  for(const archetype of ['regiment','hero']){
   assert.deepEqual(alike[archetype].uniform.hsl,{...saturated[archetype].uniform.hsl,lightness:39});
  }
  assert.deepEqual(alike.lone,separate.lone);
  const customUniforms=groupParts(await rendered(page),'uniform');
  await colorTarget(page,'everyone');
  await material(page,'weapons');
  await colorHex(page,'weapons','#aabbdf');
  await setNumber(page,'weapons-darker',24);
  await setNumber(page,'weapons-lighter',17);
  const weapons=await rendered(page);
  assert.deepEqual(groupParts(weapons,'uniform'),customUniforms);
  assert.deepEqual(groupParts(weapons,'head'),groupParts(baseline,'head'));
  for(const archetype of ['hero','lone','regiment']){
   assert.equal((await suite(page))[archetype].weapons.master,'#aabbdf');
   assert.ok(groupParts(weapons,'weapons').some(part=>part.archetype===archetype&&part.slot));
  }

  await material(page,'head');
  await page.locator('#head-picker').evaluate(node=>{
   node.value='#b69e8a';node.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await setNumber(page,'head-darker',15);
  await setNumber(page,'head-lighter',16);
  await setNumber(page,'head-exposed',-28);
  const darkHead=await rendered(page);
  const face=sample=>sample.parts.find(part=>part.archetype==='hero'&&part.hero&&part.group==='head'&&part.shade==='exposed').color;
  await setNumber(page,'head-exposed',22);
  const lightHead=await rendered(page);
  assert.ok(Number.parseInt(face(lightHead).slice(1),16)>Number.parseInt(face(darkHead).slice(1),16));
  assert.deepEqual(groupParts(lightHead,'weapons'),groupParts(weapons,'weapons'));
  assert.deepEqual(groupParts(lightHead,'uniform'),customUniforms);
  assert.deepEqual(lightHead.terrain,baseline.terrain);
  assert.deepEqual(bannerIdentity(await inspect(page)),identity);

  const cache=await page.evaluate(()=>{
   const first=verifyMaterials();
   for(let i=0;i<120;i++){
    const editor=document.getElementById('head-hue');
    editor.value=i*3;editor.dispatchEvent(new Event('input',{bubbles:true}));
    verifyMaterials();
   }
   const last=verifyMaterials();
   const counts=({slots,pools,paintedCache,materialCache})=>({slots,pools,paintedCache,materialCache});
   return [counts(first),counts(last)];
  });
  assert.deepEqual(cache[0],cache[1]);
  t.diagnostic('120 updates left the material and pool counts at '+JSON.stringify(cache[0]));
  await tab(page,'lineup');
  await page.selectOption('#population','100');
  await figuresAt(page,100,14,5);
  const allWeapons=groupParts(await rendered(page),'weapons').filter(part=>part.slot);
  assert.deepEqual(unique(allWeapons.map(part=>part.type)),['archer','healer','knight','lancer','vanguard']);
  for(const type of ['archer','healer','knight','lancer','vanguard']){
   assert.deepEqual(unique(allWeapons.filter(part=>part.type===type).map(part=>part.shade)),['dark','light','main']);
  }
  await page.selectOption('#population','50');
  await figuresAt(page,50,4,5);
  await tab(page,'color');

  // Use the independently authored palettes for the supplied screenshots.
  await material(page,'uniform');
  await colorTarget(page,'regiment');
  await colorHex(page,'uniform','#466780');
  await colorTarget(page,'lone');
  await colorHex(page,'uniform','#ad6043');
  await colorTarget(page,'hero');
  await colorHex(page,'uniform','#35947c');
  await material(page,'head');
  await colorHex(page,'head','#a38469');
  await setNumber(page,'head-exposed',-23);
  await material(page,'weapons');
  await colorHex(page,'weapons','#d5ab63');
  await tab(page,'world');
  await page.selectOption('#terrainTint','slate');
  await tab(page,'color');
  const saved=await downloadFrom(page,'exportAppearance');
  assert.equal(saved.version,'visual-showcase-03');
  assert.equal(saved.materials.hero.uniform.master,'#35947c');
  assert.equal(saved.materials.hero.head.exposed,-23);
  assert.equal(saved.terrainTint,'slate');
  const beforePreview=await suite(page);
  await page.check('#originalMaterials');
  const preview=await rendered(page);
  assert.deepEqual(preview.parts,baseline.parts);
  assert.deepEqual(await suite(page),beforePreview);
  await page.uncheck('#originalMaterials');

  if(output){
   await zoomAt(page,8,.5,10);
   for(const [group,file] of [['uniform','archetypes'],['weapons','weapons'],['head','head-helmet-mitts']]){
    await material(page,group);
    await page.locator('.sidebar').evaluate(node=>node.scrollTop=0);
    await page.screenshot({path:join(output,file+'.png')});
   }
  }

  await material(page,'head');
  await page.click('#head-reset');
  assert.deepEqual((await suite(page)).hero.head,originalSuite.hero.head);
  assert.deepEqual((await suite(page)).hero.weapons,saved.materials.hero.weapons);
  await page.click('#resetTargetColors');
  assert.deepEqual((await suite(page)).hero,originalSuite.hero);
  assert.deepEqual((await suite(page)).lone,saved.materials.lone);
  await page.click('#resetAppearance');
  assert.deepEqual(await suite(page),originalSuite);

  async function upload(data){
   await page.locator('#appearanceFile').setInputFiles({
    name:'appearance.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))
   });
   await page.waitForFunction(()=>!document.getElementById('appearanceNotice').hidden);
  }
  const invalid=structuredClone(saved);
  invalid.materials.hero.head.exposed=300;
  await upload(invalid);
  assert.equal(await page.locator('#appearanceNotice').getAttribute('data-error'),'true');
  assert.deepEqual(await suite(page),originalSuite);
  await upload(saved);
  await page.waitForFunction(()=>document.getElementById('appearanceNotice').value==='Appearance restored.');
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),saved);
  assert.deepEqual(errors,[]);
  assert.deepEqual(auxiliary,[]);
 }finally{await browser.close();}
});

test('Performance Lab compares original and edited materials at 200 figures',{skip:!output},async()=>{
 await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  const {page,errors,auxiliary}=await openShowcase(browser,{viewport:{width:1120,height:690}});
  await tab(page,'color');
  await colorTarget(page,'everyone');
  await material(page,'uniform');
  await colorHex(page,'uniform','#4b7f77');
  await material(page,'weapons');
  await colorHex(page,'weapons','#c0a777');
  await material(page,'head');
  await colorHex(page,'head','#a78f80');
  const exports=[];
  for(const [label,original] of [['original',true],['edited',false]]){
   await tab(page,'color');
   await page.locator('#originalMaterials').setChecked(original);
   await tab(page,'performance');
   await page.click('#showcasePerformanceLab');
   await page.selectOption('#benchmarkScenario','showcase-200');
   await page.click('#benchmarkStart');
   await page.waitForFunction(()=>window.__VEILWARDS_SHOWCASE__.benchmark.status().phase==='complete',
    undefined,{polling:500,timeout:85000});
   await page.locator('#benchmarkPanel > summary').click();
   const report=await downloadFrom(page,'benchmarkExport',join(output,'performance-'+label+'.json'));
   const capture=report.captures[0];
   assert.equal(report.status,'complete');
   assert.equal(report.captures.length,1);
   assert.equal(capture.settings.showcase.originalMaterials,original);
   assert.deepEqual(capture.changedConditions,[]);
   assert.equal(capture.durationMs,30000);
   for(const [key,count] of [['renderedFriendlyFigures',200],['renderedRegimentBanners',34],
    ['renderedWarbandBanners',5],['animatedBannerCloths',39]]){
    assert.equal(capture.renderer[key].min,count);
    assert.equal(capture.renderer[key].max,count);
   }
   assert.ok(capture.populationTrajectory.every(sample=>sample.liveEnemies===0&&sample.ai===0));
   assert.deepEqual(capture.battleWindows,[]);
   await page.click('#benchmarkHide');
   exports.push(capture);
  }
  const [original,edited]=exports;
  for(const key of ['camera','framebuffer','terrainMode','sphereMode','receiverPolicy','shadows']){
   assert.deepEqual(edited.settings[key],original.settings[key]);
  }
  assert.deepEqual(edited.rosterAtStart,original.rosterAtStart);
  assert.equal(edited.renderer.calls.mean,original.renderer.calls.mean);
  assert.equal(edited.renderer.colorSuiteMaterialSlots.max,original.renderer.colorSuiteMaterialSlots.max);
  assert.deepEqual(errors,[]);
  assert.deepEqual(auxiliary,[]);
 }finally{await browser.close();}
});

test('Performance Lab exports matched VIS-01, static and animated runs',{skip:!output},async()=>{
 await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  for(const [population,,regimentBanners] of cases){
   const {page,errors,auxiliary}=await openShowcase(browser,{viewport:{width:1120,height:690}});
   await tab(page,'performance');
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
