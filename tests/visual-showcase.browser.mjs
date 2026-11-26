import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import test from 'node:test';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const html=await readFile(new URL('../dist/Veilwards_Visual_Showcase_04C.html',import.meta.url),'utf8');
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
const weaponFamily=(page,family)=>page.selectOption('#weaponFamily',family);
const weaponHex=(page,family,region,color)=>page.locator('#weapon-'+family+'-'+region+' [data-field="hex"]').fill(color);
const swordModel=async(page,model)=>{
 await tab(page,'weapons');
 await weaponFamily(page,'sword');
 await page.selectOption('#swordModel',model);
};
const weaponTests={
 lance:{handle:'#663322',preTip:'#1d9690',tip:'#e7d295'},sword:{handle:'#315b53',guard:'#e1a943',blade:'#81b2d6'},
 bow:{body:'#944f2a',string:'#fff2ce'},staff:{handle:'#745388',fitting:'#d99040',orb:'#6bb2aa'},
 shield:{outer:'#b46c37',inner:'#537f96'}
};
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
   window.testParts.push({archetype,type,hero,group,shade,region,
    ...type==='lancer'&&m===ball&&group==='weapons'?{fitting:true}:{},
    color:typeof painted==='string'?painted:'#'+painted.painted.color.getHexString(),
    slot:typeof painted==='string'?null:painted.key});
  }
  if(window.testSwords&&type==='vanguard'){
   const sword=m.id.includes(':sword:'),mitt=m===ball&&group==='head'&&py===.600;
   if(sword||mitt)window.testSwords.push({sword,squadId,archetype,hero,px,py,pz,x,y,z,wx,wy,wz,k,angle,motion,turnHop});
   const geometryParts=window.testSwordGeometry?.[Number(hero)];
   if(geometryParts&&(sword||mitt||group==='uniform')){
    const name=sword?'sword':mitt?'mitt':m===cube?'front':m.id;
    if(!geometryParts.has(name))geometryParts.set(name,{name,shape:m,px,py,pz,sx,sy,sz});
   }
  }
  draw(m,wx,wy,wz,sx*k,sy*k,sz*k,painted,angle,`).replace('window.__VEILWARDS_SHOWCASE__={',`
  window.verifySwords=()=>{
   window.testSwords=[];
   window.testSwordGeometry=[new Map(),new Map()];
   let resources,placements;
   let clearance;
   try{
    resources=window.verifyMaterials();
    placements=window.testSwords;
    clearance=window.testSwordGeometry.map(parts=>window.measureSwordClearance([...parts.values()]));
   }finally{window.testSwords=null;window.testSwordGeometry=null;}
   const parts=refinedSwordParts?.map(({name,region,triangles})=>{
    const positions=triangles.flatMap(triangle=>triangle.map(([position])=>position));
    const ys=positions.map(position=>position[1]);
    return {name,region:SWORD_REGIONS[region],triangles:triangles.length,minY:Math.min(...ys),maxY:Math.max(...ys)};
   });
   const colors=swordFacingViews.map(({attribute,shading,regions,archetype})=>{
    const painted=SWORD_REGIONS.map(()=>new Set());
    for(let i=0;i<regions.length;i++){
     const color=new THREE.Color(attribute.getX(i),attribute.getY(i),attribute.getZ(i));
     painted[regions[i]].add('#'+color.multiplyScalar(1/shading[i]).getHexString());
    }
    return {archetype,regions:Object.fromEntries(SWORD_REGIONS.map((key,i)=>[key,[...painted[i]]]))};
   });
   const regions=Array.from(refinedSwordRegions??[]);
   return {parts,placements,clearance,colors,regions,positions:refinedSwordMesh?.geometry.getAttribute('position').count,
    variants:swordShapes.size,facings:swordFacingViews.length,originalTriangles:
     [swordBlade,cube,cube,ball].map(({geometry})=>(geometry.index?.count??geometry.getAttribute('position').count)/3),
    weaponSlots:resources.weaponSlots,pools:resources.pools,paintedCache:resources.paintedCache};
  };
  window.measureSwordClearance=parts=>{
   const sword=parts.find(part=>part.name==='sword');
   if(!sword)return null;
   const mitt=parts.find(part=>part.name==='mitt');
   const vertex=({px,py,pz,sx,sy,sz},[x,y,z])=>[px+x*sx,py+y*sy,pz+z*sz];
   const torso=parts.filter(part=>part!==sword&&part!==mitt&&part.shape!==ball);
   const distances=torso.map(part=>{
    if(part.name==='front')return ([x,y,z])=>Math.max(
     Math.abs(x-part.px)-part.sx/2,Math.abs(y-part.py)-part.sy/2,Math.abs(z-part.pz)-part.sz/2);
    // The circumscribed lathe profile bounds the faceted torso at every angle.
    const rings=new Map();
    for(const triangle of part.shape.tris)for(const [position] of triangle){
     const [x,y,z]=vertex(part,position);
     rings.set(y,Math.max(rings.get(y)??0,Math.hypot(x,z)));
    }
    const profile=[...rings].sort(([a],[b])=>a-b);
    return ([x,y,z])=>{
     for(let i=1;i<profile.length;i++){
      const [[y0,r0],[y1,r1]]=profile.slice(i-1,i+1);
      if(y>=y0&&y<=y1)return Math.hypot(x,z)-THREE.MathUtils.lerp(r0,r1,(y-y0)/(y1-y0));
     }
     return Infinity;
    };
   });
   function sampledMinimum(part,triangles,distance){
    let min=Infinity;
    for(const triangle of triangles){
     const [a,b,c]=triangle.map(([position])=>vertex(part,position));
     for(let i=0;i<=20;i++)for(let j=0;j<=20-i;j++){
      const point=a.map((v,axis)=>v+(i*(b[axis]-v)+j*(c[axis]-v))/20);
      min=Math.min(min,distance(point));
     }
    }
    return min;
   }
   return {
    parts:Object.fromEntries(refinedSwordParts.map(({name,triangles})=>[name,
     sampledMinimum(sword,triangles,point=>Math.min(...distances.map(distance=>distance(point))))])),
    gripMitt:sampledMinimum(sword,refinedSwordParts.find(part=>part.name==='grip').triangles,([x,y,z])=>
     Math.hypot((x-mitt.px)/mitt.sx,(y-mitt.py)/mitt.sy,(z-mitt.pz)/mitt.sz)-1)
   };
  };
  window.captureSwordView=({focus,yaw,span}={})=>{
   // Freeze idle bob and cloth at the same phase in every comparison.
   const [x,,z]=focus?world(focus[0],0,focus[1]):[cameraRig.x,0,cameraRig.z];
   Object.assign(cameraRig,{x,z,yaw:yaw??cameraRig.yaw});
   const submit=renderer.render;
   if(span){
    // Magnification for inspection past the interactive camera limit.
    renderer.render=function(stage,view){
     if(view===camera){
      const aspect=canvas.clientWidth/canvas.clientHeight;
      camera.left=-span*aspect/2;camera.right=span*aspect/2;
      camera.top=span/2;camera.bottom=-span/2;
      camera.updateProjectionMatrix();
     }
     return submit.call(this,stage,view);
    };
   }
   state.time=0;bannerTime=0;
   try{
    render(null,showcasePresentation);
    return canvas.toDataURL();
   }finally{renderer.render=submit;}
  };
  window.trackFirstMovingSwordFrame=()=>{
   const drawFrame=render;
   render=(...args)=>{
    window.testSwords=[];
    try{
     drawFrame(...args);
     if(window.testSwords.some(part=>part.sword&&part.squadId===0&&part.motion&&part.angle!==0)){
      window.movingSwordFrame=window.testSwords;
      render=drawFrame;
     }
    }finally{window.testSwords=null;}
   };
  };
  window.verifySwordTurn=()=>{
   const squad=state.squads[0],rest={...squad};
   try{
    squad.route=[{x:squad.x-1,z:squad.z+1}];
    stepMarchRoute(squad,.06,marchProfile(squad),squad.speed);
    squad.bodyHeading=squad.heading;
    return window.verifySwords().placements;
   }finally{Object.assign(squad,rest);}
  };
  window.verifyShaft=()=>{
   const shape=getColoredLanceShaft();
   const positions=shape.geometry.getAttribute('position'),actual=lanceShaftViews[0];
   return LANCE_REGIONS.map((key,index)=>{
    const height=[],rgb=[];
    for(let i=0;i<actual.regions.length;i++){
     if(actual.regions[i]!==index)continue;
     height.push(positions.getY(i));
     rgb.push(new THREE.Color(actual.attribute.getX(i),actual.attribute.getY(i),actual.attribute.getZ(i))
      .multiplyScalar(1/actual.shading[i]).getHexString());
    }
    return [Math.min(...height),Math.max(...height),[...new Set(rgb)]];
   });
  };
  window.verifyMaterials=()=>{
   const submit=renderer.render;
   window.testParts=[];
   renderer.render=()=>{};
   try{
    render(null,showcasePresentation);
    return {
     parts:window.testParts,slots:colorSuiteSlotCount(),pools:dynamicPools.size,
     weaponSlots:weaponMaterialSlotCount(),lanceViews:lanceShaftViews.length,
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
 await figuresAt(page,50,4,5).catch(error=>{
  if(errors.length)throw Error(errors.join('\n'),{cause:error});
  throw error;
 });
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
  const {page,errors,auxiliary}=await openShowcase(browser,{viewport:{width:1120,height:690}},true);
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
  assert.equal(config.version,'visual-showcase-04a');
  assert.equal(config.population,50);
  assert.equal(config.bannerAnimated,true);
  assert.ok(config.bannerAmplitude>0);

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
  await swordModel(page,'original');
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
  await tab(page,'weapons');
  await weaponFamily(page,'sword');
  await weaponHex(page,'sword','blade','#aabbdf');
  const weapons=await rendered(page);
  assert.deepEqual(groupParts(weapons,'uniform'),customUniforms);
  assert.deepEqual(groupParts(weapons,'head'),groupParts(baseline,'head'));
  for(const archetype of ['hero','lone','regiment']){
   assert.ok(groupParts(weapons,'weapons').some(part=>part.archetype===archetype&&part.slot==='showcase-weapon-sword-blade'));
  }
  await tab(page,'color');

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
  await tab(page,'world');
  await page.selectOption('#terrainTint','slate');
  await tab(page,'color');
  const saved=await downloadFrom(page,'exportAppearance');
  assert.equal(saved.version,'visual-showcase-04a');
  assert.equal(saved.materials.hero.uniform.master,'#35947c');
  assert.equal(saved.materials.hero.head.exposed,-23);
  assert.equal(saved.terrainTint,'slate');
  const beforePreview=await suite(page);
  await page.check('#originalMaterials');
  const preview=await rendered(page);
  assert.deepEqual(preview.parts,baseline.parts);
  assert.deepEqual(await suite(page),beforePreview);
  await page.uncheck('#originalMaterials');

  await material(page,'head');
  await page.click('#head-reset');
  assert.deepEqual((await suite(page)).hero.head,originalSuite.hero.head);
  assert.deepEqual((await inspect(page)).appearance.weapons,saved.weapons);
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

function uploadJson(page,id,json,name='design.json'){
 return page.locator('#'+id).setInputFiles({
  name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(json))
 });
}

const notice=(page,text)=>page.waitForFunction(text=>document.getElementById('appearanceNotice').value===text,text);

const inspectSwords=page=>page.evaluate(()=>window.verifySwords());
const swordDemo={handle:'#932d48',guard:'#e4ad42',blade:'#73c9de'};

function verifySwordAttachments(placements,roster,adjusted=true){
 const swords=placements.filter(part=>part.sword);
 for(const squad of roster.filter(squad=>squad.type==='vanguard')){
  const held=swords.filter(part=>part.squadId===squad.id);
  assert.equal(held.length,squad.soldiers+Number(squad.archetype!=='regiment'),squad.name);
  assert.equal(held.filter(part=>part.hero).length,Number(squad.archetype!=='regiment'),squad.name);
 }
 assert.equal(swords.length,25);
 for(const sword of swords){
  const mitt=placements.find(part=>!part.sword&&part.squadId===sword.squadId&&part.wx===sword.wx&&part.wz===sword.wz);
  assert.ok(mitt,'same horizontal attachment as the sword mitt');
  assert.equal(mitt.angle,sword.angle);
  assert.equal(mitt.k,sword.k);
  assert.ok(Math.abs(sword.wy-mitt.wy-.025*sword.k)<1e-10);
  const {hero,px,pz,x,z,wx,wz,k,angle}=sword;
  assert.equal(px,hero?.075:.165);
  assert.equal(pz,(hero?.195:.105)+(adjusted?(hero?.050:.090):0));
  assert.equal(px,mitt.px);
  assert.equal(pz,mitt.pz);
  assert.ok(Math.abs(wx-x-(px*Math.cos(angle)+pz*Math.sin(angle))*k)<1e-10);
  assert.ok(Math.abs(wz-z-(-px*Math.sin(angle)+pz*Math.cos(angle))*k)<1e-10);
 }
 return swords;
}

async function captureAttachmentPair(page,name,view){
 for(const [label,attachment] of [['before','vis04a'],['after','adjusted']]){
  await page.selectOption('#swordAttachment',attachment);
  const png=await page.evaluate(view=>window.captureSwordView(view),view);
  await writeFile(join(output,name+'-'+label+'.png'),Buffer.from(png.split(',')[1],'base64'));
 }
}

test('the refined sword separates three colors, follows Vanguard mitts and reuses geometry',async()=>{
 if(output)await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  const {page,errors,auxiliary}=await openShowcase(browser,{},true);
  await swordModel(page,'refined');
  assert.equal(await page.locator('#swordAttachment').inputValue(),'adjusted');
  assert.ok(await page.locator('#swordAttachmentField').isVisible());
  const roster=(await inspect(page)).squads;
  assert.deepEqual(unique(roster.filter(squad=>squad.archetype==='lone').map(squad=>squad.name)),
   ['Champion Swordsman','Legendary Swordsman','Lone Swordsman']);
  assert.equal((await inspect(page)).camera.span,12);
  for(const [region,color] of Object.entries(swordDemo))await weaponHex(page,'sword',region,color);
  const bladeOnly='#275c9c';
  await weaponHex(page,'sword','blade',bladeOnly);
  let view=await inspectSwords(page);
  assert.deepEqual(view.colors[0].regions,{blade:[bladeOnly],guard:[swordDemo.guard],handle:[swordDemo.handle]});
  await weaponHex(page,'sword','blade',swordDemo.blade);
  view=await inspectSwords(page);
  const initial=verifySwordAttachments(view.placements,roster);
  assert.deepEqual(view.originalTriangles,[48,12,12,120]);
  assert.deepEqual(view.parts.map(({name,region,triangles})=>[name,region,triangles]),
   [['blade','blade',20],['crossguard','guard',28],['grip','handle',16],['pommel','guard',28]]);
  for(let i=1;i<view.parts.length;i++)assert.equal(view.parts[i-1].maxY,view.parts[i].minY);
  assert.equal(view.regions.length,view.positions);
  for(let i=0;i<view.regions.length;i+=3){
   assert.deepEqual(view.regions.slice(i,i+3),Array(3).fill(view.regions[i]),'material never interpolates across triangles');
  }
  const variantColors=palette=>Object.fromEntries(Object.entries(palette).map(([region,color])=>[region,[color]]));
  assert.deepEqual(view.colors[0].regions,variantColors(swordDemo));

  for(const region of ['guard','handle']){
   const changed='#6e40a1';
   await weaponHex(page,'sword',region,changed);
   assert.deepEqual((await inspectSwords(page)).colors[0].regions,variantColors({...swordDemo,[region]:changed}));
   await weaponHex(page,'sword',region,swordDemo[region]);
  }
  const baseline=await inspectSwords(page);
  await page.evaluate(()=>{
   const picker=document.querySelector('#weapon-sword-blade [data-field="picker"]');
   for(let i=0;i<120;i++){
    picker.value='#'+(0xa72740+i*7919).toString(16).padStart(6,'0');
    picker.dispatchEvent(new Event('input',{bubbles:true}));
    window.verifyMaterials();
   }
  });
  const stress=await inspectSwords(page);
  for(const key of ['facings','variants','weaponSlots','pools','paintedCache'])assert.equal(stress[key],baseline[key],key);
  await weaponHex(page,'sword','blade',swordDemo.blade);

  const {appearance:refined,camera:defaultCamera}=await inspect(page);
  const appearanceFile=await downloadFrom(page,'exportAppearance');
  assert.ok(!Object.hasOwn(appearanceFile,'swordAttachment'));
  for(const pose of view.clearance){
   for(const [part,margin] of Object.entries(pose.parts))assert.ok(margin>.004,`${part}: ${margin}`);
   assert.ok(pose.gripMitt<-.15,'the grip penetrates the mitt volume');
  }
  await page.selectOption('#swordAttachment','vis04a');
  const previous=await inspectSwords(page);
  verifySwordAttachments(previous.placements,roster,false);
  for(const pose of previous.clearance)assert.ok(pose.parts.blade<0);
  assert.deepEqual((await inspect(page)).appearance,{...refined,swordAttachment:'vis04a'});
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),appearanceFile);
  assert.deepEqual(previous.colors,view.colors);
  const comparisonResources=await inspectSwords(page);
  await page.evaluate(()=>{
   const selector=document.getElementById('swordAttachment');
   for(let i=0;i<24;i++){
    selector.value=i%2?'vis04a':'adjusted';
    selector.dispatchEvent(new Event('change',{bubbles:true}));
    window.verifyMaterials();
   }
  });
  const switched=await inspectSwords(page);
  for(const key of ['facings','variants','weaponSlots','pools','paintedCache']){
   assert.equal(switched[key],comparisonResources[key],key);
  }
  assert.deepEqual(switched.colors,comparisonResources.colors);
  await swordModel(page,'original');
  const original=await inspect(page);
  assert.deepEqual(original.appearance,{...refined,swordModel:'original',swordAttachment:'vis04a'});
  assert.deepEqual(original.camera,defaultCamera);
  assert.ok(!await page.locator('#swordAttachmentField').isVisible());
  assert.ok(!(await inspectSwords(page)).placements.some(part=>part.sword));
  await swordModel(page,'refined');
  assert.equal(await page.locator('#swordAttachment').inputValue(),'vis04a');
  await page.selectOption('#swordAttachment','adjusted');
  if(output)await captureAttachmentPair(page,'tactical');

  const initialLeader=initial.find(part=>part.squadId===0&&part.hero);
  const turning=verifySwordAttachments(await page.evaluate(()=>window.verifySwordTurn()),roster);
  assert.ok(turning.some(part=>part.squadId===0&&part.angle!==0&&part.turnHop>0));
  const hero=await screenPoint(page,3,.63,10),target=await screenPoint(page,2,0,11);
  await page.mouse.click(hero.x,hero.y);
  assert.equal((await inspect(page)).selected,0);
  await page.evaluate(()=>window.trackFirstMovingSwordFrame());
  await page.mouse.click(target.x,target.y);
  await page.waitForFunction(()=>!!window.movingSwordFrame,undefined,{polling:150,timeout:15000});
  verifySwordAttachments(await page.evaluate(()=>window.movingSwordFrame),roster);
  await page.waitForFunction(()=>{
   const leader=window.__VEILWARDS_SHOWCASE__.inspect().squads[0];
   return leader.x===2&&leader.z===11&&leader.route.length===0&&!leader.moveVelocity;
  },undefined,{polling:150,timeout:30000});
  const moved=verifySwordAttachments((await inspectSwords(page)).placements,roster);
  const movedLeader=moved.find(part=>part.squadId===0&&part.hero);
  assert.notDeepEqual([movedLeader.wx,movedLeader.wz,movedLeader.angle],[initialLeader.wx,initialLeader.wz,initialLeader.angle]);
  assert.notEqual(movedLeader.angle,initialLeader.angle);
  await tab(page,'lineup');
  await page.click('#rebuild');
  await swordModel(page,'refined');

  for(let i=0;i<9;i++)await page.click('#cameraOut');
  assert.equal((await inspect(page)).camera.span,27);
  verifySwordAttachments((await inspectSwords(page)).placements,roster);
  if(output)await captureAttachmentPair(page,'distant');
  await page.click('#cameraHome');
  await page.click('#cameraLeft');
  assert.notEqual((await inspect(page)).camera.yaw,defaultCamera.yaw);
  const point=await screenPoint(page,4,.57,12);
  const stage=await page.locator('#scene').boundingBox();
  const center={x:stage.x+stage.width*.5,y:stage.y+stage.height*.5};
  await page.mouse.move(point.x,point.y);await page.mouse.down();
  await page.mouse.move(center.x,center.y,{steps:4});await page.mouse.up();
  await zoomAt(page,4,.57,12);
  verifySwordAttachments((await inspectSwords(page)).placements,roster);
  for(let i=0;i<4;i++)await page.click('#cameraRight');
  verifySwordAttachments((await inspectSwords(page)).placements,roster);
  if(output){
   const {yaw}=defaultCamera;
   await captureAttachmentPair(page,'soldier-close',{focus:[6.34,8.08],yaw,span:1.55});
   await captureAttachmentPair(page,'legendary-close',{focus:[8,11.68],yaw,span:2.4});
   await captureAttachmentPair(page,'warband-alt',{focus:[3,9.72],yaw:yaw-1.05,span:2.4});
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(auxiliary,[]);
 }finally{await browser.close();}
});

test('VIS-04 preset, library, working design and VIS-04A exports preserve sword palettes',async()=>{
 const [legacyPreset,legacyLibrary]=await Promise.all(['example-preset','example-library'].map(async file=>
  JSON.parse(await readFile(new URL('../showcase-04-delivery/'+file+'.json',import.meta.url),'utf8'))));
 const migrated=appearance=>({...appearance,version:'visual-showcase-04a',swordModel:'original'});
 const browser=await launch();
 try{
  const {page,errors,auxiliary}=await openShowcase(browser);
  await uploadJson(page,'appearanceFile',legacyPreset.preset.appearance);
  await notice(page,'Appearance restored.');
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),migrated(legacyPreset.preset.appearance));
  await tab(page,'presets');
  await uploadJson(page,'presetFile',legacyPreset);
  await notice(page,'Preset imported.');
  assert.deepEqual((await downloadFrom(page,'exportPreset')).preset.appearance,migrated(legacyPreset.preset.appearance));
  await uploadJson(page,'libraryFile',legacyLibrary);
  await notice(page,'3 presets imported.');
  const fileImport=await downloadFrom(page,'exportLibrary');
  assert.deepEqual(fileImport.presets.slice(1).map(entry=>entry.appearance),legacyLibrary.presets.map(entry=>migrated(entry.appearance)));

  await page.evaluate(([library,workingAppearance])=>{
   localStorage.setItem('veilwards.visual-showcase.04',JSON.stringify({...library,workingAppearance}));
  },[legacyLibrary,legacyPreset.preset.appearance]);
  await page.reload();
  await figuresAt(page,50,4,5);
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),migrated(legacyPreset.preset.appearance));
  await tab(page,'presets');
  assert.deepEqual((await downloadFrom(page,'exportLibrary')).presets,legacyLibrary.presets.map(entry=>
   ({...entry,appearance:migrated(entry.appearance)})));
  await swordModel(page,'refined');
  const exported=await downloadFrom(page,'exportAppearance');
  assert.deepEqual(exported,{...migrated(legacyPreset.preset.appearance),swordModel:'refined'});
  await page.selectOption('#swordAttachment','vis04a');
  await swordModel(page,'original');
  await uploadJson(page,'appearanceFile',exported);
  await notice(page,'Appearance restored.');
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),exported);
  assert.equal(await page.locator('#swordAttachment').inputValue(),'vis04a');
  await tab(page,'presets');
  await page.fill('#presetName','Refined delivery check');
  await page.click('#savePreset');
  await notice(page,'Preset saved.');
  assert.deepEqual((await downloadFrom(page,'exportPreset')).preset.appearance,exported);
  await page.reload();
  await figuresAt(page,50,4,5);
  assert.equal(await page.locator('#swordAttachment').inputValue(),'adjusted');
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),exported);
  assert.deepEqual(errors,[]);
  assert.deepEqual(auxiliary,[]);
 }finally{await browser.close();}
});

test('global slots cover all 13 weapon channels and preserve VIS-03 paints',async t=>{
 if(output)await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  const {page,errors,auxiliary}=await openShowcase(browser,{viewport:{width:1440,height:980}},true);
  const legacy=await downloadFrom(page,'exportAppearance');
  legacy.version='visual-showcase-03';
  delete legacy.weapons;
  delete legacy.swordModel;
  for(const [archetype,hex,hue] of [['regiment','#ff0000',0],['hero','#00ff00',120],['lone','#0000ff',240]]){
   legacy.materials[archetype].weapons={master:hex,hsl:{hue,saturation:100,lightness:50},darker:12,lighter:15,exposed:null};
  }
  await uploadJson(page,'appearanceFile',legacy);
  await notice(page,'Appearance restored.');
  assert.equal((await downloadFrom(page,'exportAppearance')).swordModel,'original');
  const legacyParts=groupParts(await rendered(page),'weapons');
  for(const [archetype,hex] of [['regiment','#ff0000'],['hero','#00ff00'],['lone','#0000ff']]){
   const affected=legacyParts.filter(p=>p.archetype===archetype&&p.shade==='main');
   assert.ok(affected.length);
   assert.deepEqual(unique(affected.map(p=>p.color)),[hex]);
  }
  let current=(await inspect(page)).appearance.weapons;
  assert.equal(current.mode,'legacy');
  assert.deepEqual(current.legacy.hero,legacy.materials.hero.weapons);
  await swordModel(page,'refined');
  const legacyFacings=(await inspectSwords(page)).colors;
  for(const archetype of ['regiment','hero','lone']){
   const sword=legacyParts.filter(part=>part.archetype===archetype&&part.type==='vanguard');
   const geometry=legacyFacings.find(view=>view.archetype===archetype);
   assert.ok(geometry);
   for(const region of ['blade','guard','handle']){
    assert.deepEqual(geometry.regions[region],unique(sword.filter(part=>part.region===region).map(part=>part.color)));
   }
  }
  await swordModel(page,'original');
  assert.equal(await page.locator('#weaponEditors').evaluate(node=>node.disabled),true);
  await weaponFamily(page,'shield');
  assert.equal((await inspect(page)).appearance.weapons.mode,'legacy');
  await page.selectOption('#weaponMode','original');
  await tab(page,'lineup');
  await page.selectOption('#population','100');
  await figuresAt(page,100,14,5);
  const original=await rendered(page),identity=bannerIdentity(await inspect(page));
  const paletteBefore=(await inspect(page)).appearance.materials;
  await tab(page,'weapons');
  await page.selectOption('#weaponMode','global');
  for(const [family,regions] of Object.entries(weaponTests)){
   await weaponFamily(page,family);
   for(const [region,color] of Object.entries(regions))await weaponHex(page,family,region,color);
  }
  current=(await inspect(page)).appearance.weapons;
  assert.deepEqual(current.legacy.hero,legacy.materials.hero.weapons);
  assert.equal(Object.values(current.colors).flatMap(Object.values).filter(Boolean).length,13);
  for(const [family,regions] of Object.entries(weaponTests)){
   for(const [region,color] of Object.entries(regions))assert.equal(current.colors[family][region].hex,color);
  }
  const edited=await rendered(page),editedWeapons=groupParts(edited,'weapons');
  const ordinarySlots=Object.entries(weaponTests).flatMap(([family,regions])=>Object.entries(regions).map(([region,color])=>[
   'showcase-weapon-'+family+'-'+region,color
  ])).filter(([key])=>!['showcase-weapon-lance-handle','showcase-weapon-lance-preTip'].includes(key));
  for(const [key,color] of ordinarySlots){
   const parts=editedWeapons.filter(p=>p.slot===key);
   assert.ok(parts.length,key);
   assert.deepEqual(unique(parts.map(p=>p.color)),[color],key);
  }
  assert.deepEqual(unique(editedWeapons.filter(p=>p.slot==='showcase-weapon-sword-blade').map(p=>p.archetype)),['hero','lone','regiment']);
  assert.deepEqual(groupParts(original,'uniform'),groupParts(edited,'uniform'));
  assert.deepEqual(groupParts(original,'head'),groupParts(edited,'head'));
  const fixedEquipment=parts=>parts.filter(p=>!p.region&&['archer','knight'].includes(p.type));
  assert.deepEqual(fixedEquipment(editedWeapons),fixedEquipment(groupParts(original,'weapons')));
  assert.deepEqual(edited.terrain,original.terrain);
  assert.deepEqual((await inspect(page)).appearance.materials,paletteBefore);
  assert.deepEqual(bannerIdentity(await inspect(page)),identity);
  assert.equal(edited.lanceViews,1);
  const fittings=parts=>groupParts(parts,'weapons').filter(part=>part.fitting);
  assert.deepEqual(unique(fittings(edited).map(part=>[part.archetype,part.hero].join(':'))),
   ['hero:false','hero:true','regiment:false']);
  assert.ok(fittings(edited).every(part=>part.region==='tip'&&part.shade==='dark'&&part.color===weaponTests.lance.tip));
  const shaftProof=await page.evaluate(()=>verifyShaft());
  assert.deepEqual(shaftProof.map(([min,max,hex])=>[+min.toFixed(2),+max.toFixed(2),hex]),[
   [-.5,.15,['663322']],[.15,.4,['1d9690']],[.4,.5,['e7d295']]
  ]);
  await weaponFamily(page,'lance');
  await weaponHex(page,'lance','tip','#32c78c');
  assert.ok(fittings(await rendered(page)).every(part=>part.color==='#32c78c'));
  assert.deepEqual((await page.evaluate(()=>verifyShaft())).map(row=>row[2]),[['663322'],['1d9690'],['32c78c']]);
  await page.locator('#weapon-lance-tip [data-field="reset"]').click();
  assert.deepEqual(fittings(await rendered(page)),fittings(original));
  await weaponHex(page,'lance','tip',weaponTests.lance.tip);
  const before=await rendered(page);
  await page.evaluate(()=>{
   const picker=document.querySelector('#weapon-lance-handle [data-field="picker"]');
   for(let i=0;i<120;i++){
    picker.value='#'+(i*71879+100423).toString(16).padStart(6,'0');
    picker.dispatchEvent(new Event('input',{bubbles:true}));
    verifyMaterials();
   }
  });
  const after=await rendered(page);
  for(const key of ['slots','pools','paintedCache','materialCache','weaponSlots','lanceViews'])assert.equal(after[key],before[key],key);
  assert.deepEqual(fixedEquipment(groupParts(after,'weapons')),fixedEquipment(editedWeapons));
  const afterState=(await inspect(page)).appearance.weapons;
  assert.deepEqual(afterState.colors.lance.preTip,current.colors.lance.preTip);
  assert.deepEqual(afterState.colors.sword,current.colors.sword);
  t.diagnostic('120 independent picker changes held at '+after.weaponSlots+' weapon slots, '+after.pools+' mesh pools and '+after.lanceViews+' shaft facing.');
  await weaponHex(page,'lance','handle',weaponTests.lance.handle);
  if(output){
   await zoomAt(page,11,.8,8);
   await page.locator('.sidebar').evaluate(node=>node.scrollTop=0);
   await page.screenshot({path:join(output,'weapons-tab.png')});
  }
  await page.selectOption('#weaponMode','legacy');
  assert.equal((await inspect(page)).appearance.weapons.mode,'legacy');
  assert.ok(groupParts(await rendered(page),'weapons').some(p=>p.archetype==='lone'&&p.color==='#0000ff'));
  const legacyFittingColors=parts=>unique(parts.filter(part=>part.fitting).map(({archetype,color})=>archetype+':'+color));
  assert.ok(fittings(await rendered(page)).every(({archetype,color})=>color===(archetype==='regiment'?'#ff0000':'#00ff00')));
  assert.ok(legacyFittingColors(legacyParts).every(key=>key==='regiment:#ff0000'||key==='hero:#00ff00'));
  assert.deepEqual(errors,[]);
  assert.deepEqual(auxiliary,[]);
 }finally{await browser.close();}
});

test('the named library round-trips designs, persists, and rejects invalid imports',async()=>{
 const browser=await launch();
 try{
  const {page,errors,auxiliary}=await openShowcase(browser);
  await tab(page,'color');
  await colorTarget(page,'hero');
  await colorHex(page,'uniform','#52866e');
  await tab(page,'weapons');
  await weaponFamily(page,'lance');
  for(const [region,color] of Object.entries(weaponTests.lance))await weaponHex(page,'lance',region,color);
  await tab(page,'world');
  await page.selectOption('#environment','dark');
  await tab(page,'banners');
  await setNumber(page,'regimentWidth',1.44);
  await section(page,'animation');
  await setNumber(page,'bannerAmplitude',.22);
  const jade=await downloadFrom(page,'exportAppearance');
  await tab(page,'presets');
  assert.equal(await page.locator('#loadPreset').isDisabled(),true);
  await page.fill('#presetName','Verdigris Standard');
  await page.click('#savePreset');
  await tab(page,'color');
  await colorTarget(page,'hero');
  await colorHex(page,'uniform','#c0b8a7');
  await tab(page,'world');
  await page.selectOption('#environment','bright');
  await tab(page,'presets');
  await page.fill('#presetName','Ivory Watch');
  await page.click('#savePreset');
  assert.equal(await page.locator('#presetList option').count(),2);
  await page.selectOption('#presetList','0');
  await page.click('#loadPreset');
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),jade);
  const example=await downloadFrom(page,'exportPreset',output?join(output,'example-preset.json'):undefined);
  assert.equal(example.preset.name,'Verdigris Standard');
  assert.deepEqual(example.preset.appearance,jade);
  await page.click('#duplicatePreset');
  assert.equal(await page.locator('#presetName').inputValue(),'Verdigris Standard (2)');
  await page.fill('#presetName','Night Watch');
  await page.click('#renamePreset');
  await tab(page,'world');
  await page.selectOption('#terrainTint','moss');
  await tab(page,'presets');
  await page.click('#updatePreset');
  const library=await downloadFrom(page,'exportLibrary',output?join(output,'example-library.json'):undefined);
  assert.deepEqual(library.presets.map(p=>p.name),['Verdigris Standard','Ivory Watch','Night Watch']);
  assert.equal(library.presets[2].appearance.terrainTint,'moss');
  assert.equal(library.presets[0].appearance.terrainTint,'none');
  if(output){
   await page.locator('.sidebar').evaluate(node=>node.scrollTop=0);
   await page.screenshot({path:join(output,'presets-tab.png')});
  }
  const invalid=structuredClone(library);
  invalid.presets[2].appearance.weapons.colors.lance.tip.hex='#invalid';
  const working=await downloadFrom(page,'exportAppearance');
  await uploadJson(page,'libraryFile',invalid);
  await page.waitForFunction(()=>document.getElementById('appearanceNotice').dataset.error==='true');
  assert.deepEqual(await downloadFrom(page,'exportLibrary'),library);
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),working);
  await page.waitForFunction(()=>{
   const stored=JSON.parse(localStorage.getItem('veilwards.visual-showcase.04'));
   return stored?.workingAppearance?.terrainTint==='moss';
  });
  await page.reload();
  await figuresAt(page,50,4,5);
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),working);
  await tab(page,'presets');
  assert.deepEqual(await downloadFrom(page,'exportLibrary'),library);

  await uploadJson(page,'presetFile',example);
  await notice(page,'Preset imported.');
  assert.equal(await page.locator('#presetName').inputValue(),'Verdigris Standard (2)');
  page.once('dialog',dialog=>dialog.dismiss());
  await page.click('#deletePreset');
  assert.equal(await page.locator('#presetList option').count(),4);
  page.once('dialog',dialog=>dialog.accept());
  await page.click('#deletePreset');
  assert.equal(await page.locator('#presetList option').count(),3);

  await page.evaluate(()=>localStorage.removeItem('veilwards.visual-showcase.04'));
  await page.reload();
  await figuresAt(page,50,4,5);
  await tab(page,'presets');
  await uploadJson(page,'libraryFile',library);
  await notice(page,'3 presets imported.');
  assert.deepEqual(await downloadFrom(page,'exportLibrary'),library);
  await page.selectOption('#presetList','0');
  await page.click('#loadPreset');
  assert.deepEqual(await downloadFrom(page,'exportAppearance'),jade);
  assert.deepEqual(errors,[]);
  assert.deepEqual(auxiliary,[]);
 }finally{await browser.close();}
});

test('Performance Lab compares original and global weapons at 200 figures',{skip:!output},async()=>{
 await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  const {page,errors,auxiliary}=await openShowcase(browser,{viewport:{width:1120,height:690}});
  const exports=[];
  for(const [label,mode] of [['original','original'],['global','global']]){
   await tab(page,'weapons');
   await page.selectOption('#weaponMode',mode);
   if(mode==='global'){
    for(const [family,regions] of Object.entries(weaponTests)){
     await weaponFamily(page,family);
     for(const [region,color] of Object.entries(regions))await weaponHex(page,family,region,color);
    }
   }
   await tab(page,'performance');
   await page.click('#showcasePerformanceLab');
   await page.selectOption('#benchmarkScenario','showcase-200');
   await page.click('#benchmarkStart');
   await page.waitForFunction(()=>window.__VEILWARDS_SHOWCASE__.benchmark.status().phase==='complete',
    undefined,{polling:500,timeout:85000});
   await page.locator('#benchmarkPanel > summary').click();
   const report=await downloadFrom(page,'benchmarkExport',join(output,'weapon-palette-'+label+'.json'));
   const capture=report.captures[0];
   assert.equal(report.status,'complete');
   assert.equal(report.captures.length,1);
   assert.equal(capture.settings.showcase.weapons.mode,mode);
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
  assert.equal(original.renderer.lanceFacingGeometries.max,0);
  assert.ok(edited.renderer.lanceFacingGeometries.max>=1);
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

test('Performance Lab compares original and both refined sword placements at 200 figures',{skip:!output},async()=>{
 await mkdir(output,{recursive:true});
 const browser=await launch();
 try{
  const {page,errors,auxiliary}=await openShowcase(browser,{viewport:{width:1120,height:690}});
  const captures=[];
  for(const [label,model,attachment] of [
   ['original','original','adjusted'],['before','refined','vis04a'],['after','refined','adjusted']
  ]){
   await swordModel(page,model);
   if(model==='original'){
    for(const [family,regions] of Object.entries(weaponTests)){
     await weaponFamily(page,family);
     for(const [region,color] of Object.entries(regions))await weaponHex(page,family,region,color);
    }
   }else await page.selectOption('#swordAttachment',attachment);
   await tab(page,'performance');
   await page.click('#showcasePerformanceLab');
   await page.selectOption('#benchmarkScenario','showcase-200');
   await page.click('#benchmarkStart');
   await page.waitForFunction(()=>window.__VEILWARDS_SHOWCASE__.benchmark.status().phase==='complete',
    undefined,{polling:500,timeout:85000});
   await page.locator('#benchmarkPanel > summary').click();
   const report=await downloadFrom(page,'benchmarkExport',join(output,'performance-'+label+'.json'));
   assert.equal(report.status,'complete');
   assert.equal(report.captures.length,1);
   const capture=report.captures[0];
   assert.equal(capture.settings.showcase.swordModel,model);
   assert.equal(capture.settings.showcase.swordAttachment,attachment);
   assert.equal(capture.durationMs,30000);
   assert.deepEqual(capture.changedConditions,[]);
   for(const [key,count] of [['renderedFriendlyFigures',200],['renderedRegimentBanners',34],
    ['renderedWarbandBanners',5],['animatedBannerCloths',39]]){
    assert.equal(capture.renderer[key].min,count);
    assert.equal(capture.renderer[key].max,count);
   }
   for(const key of ['activeSceneGeometries','activeSceneMaterials']){
    assert.equal(capture.renderer[key].samples,1);
    assert.ok(capture.renderer[key].mean>0);
   }
   assert.ok(capture.populationTrajectory.every(sample=>sample.liveEnemies===0&&sample.queuedEnemies===0&&sample.ai===0));
   assert.deepEqual(capture.battleWindows,[]);
   await page.click('#benchmarkHide');
   captures.push(capture);
  }
  const [original,before,refined]=captures;
  assert.deepEqual(refined.settings,{...original.settings,showcase:{...original.settings.showcase,swordModel:'refined'}});
  assert.deepEqual(refined.rosterAtStart,original.rosterAtStart);
  assert.ok(refined.renderer.swordFacingGeometries.max>=1);
  assert.ok(refined.renderer.calls.mean<original.renderer.calls.mean);
  assert.ok(refined.renderer.triangles.mean<original.renderer.triangles.mean);
  assert.equal(refined.renderer.weaponMaterialSlots.max,original.renderer.weaponMaterialSlots.max);
  assert.deepEqual(refined.settings,{...before.settings,showcase:{...before.settings.showcase,swordAttachment:'adjusted'}});
  assert.deepEqual(refined.rosterAtStart,before.rosterAtStart);
  for(const key of ['calls','triangles','mainSceneCallsIncludingReceivers','shadowMapCalls','geometries','textures',
   'activeSceneGeometries','activeSceneMaterials','swordFacingGeometries','weaponMaterialSlots']){
   for(const stat of ['min','max','mean'])assert.equal(refined.renderer[key][stat],before.renderer[key][stat],key);
  }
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
