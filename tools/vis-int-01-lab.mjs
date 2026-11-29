// Matched software-WebGL measurements on two builds with the same authored map and roster.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildName,chromium,fixtureBoot,launchOptions,openFixture} from '../tests/silhouette-fixture.mjs';

const [baselineDir,output]=process.argv.slice(2);
assert.ok(baselineDir&&output,'Usage: node tools/vis-int-01-lab.mjs BASELINE_DIST OUTPUT_JSON');
const baseline=await readFile(join(baselineDir,'Veilwards_opt-02c_Solo.html'),'utf8');
const candidate=await readFile(new URL('../dist/'+buildName,import.meta.url),'utf8');
function instrument(html){
 const end=fixtureBoot(html)+'\n})();';
 assert.ok(html.includes(end));
 return html.replace(end,`
 BENCHMARK_SCENARIOS['vis-int-01-matched']={label:'VIS-INT-01 · mixed idle roster on authored terrain'};
 // Fixed software test windows for both revisions. Production presets stay unchanged.
 BENCHMARK_PRESETS.quick.warmupMs=4500;
 BENCHMARK_PRESETS.quick.durationMs=8500;
 window.startAppearanceMatch=(population,variant)=>{
  reset();
  state.phase='combat';state.paused=true;
  const add=(archetype,type,x,z,soldiers,regimentHalf=null)=>{
   const id=state.nextId++;
   state.squads.push({id,owner:0,archetype,type,x,z,soldiers,regimentHalf,hp:1,maxHp:1,alive:true,
    cost:regimentHalf===1?0:1,level:0,formation:'balanced',route:[],heading:0,bodyHeading:0,turnProgress:1});
  };
  ['vanguard','lancer','archer','healer','vanguard'].forEach((type,i)=>add('hero',type,3+i*3,10,4));
  [4,6,8,10,13].forEach(x=>add('lone','vanguard',x,12,0));
  const positions=[[6,8],[11,8],[3,8],[14,8],[5,6],[8,6],[12,6],[2,6],[15,6],
   [2,4],[7,4],[10,4],[14,4],[3,2],[6,2],[9,2],[13,2]];
  positions.slice(0,({50:2,100:7,200:17})[population]).forEach(([x,z],i)=>{
   add('regiment',REGIMENTS[i%4],x,z,5,0);add('regiment',REGIMENTS[i%4],x+1,z,5,1);
  });
  if(variant!=='baseline'){
   const options=Object.fromEntries(Object.entries(SHOWCASE_CHOICES).map(([key,choices])=>[key,choices[0]]));
   gameplayAppearance={name:'Matched VIS-04C',...parseShowcaseAppearance({
    schema:APPEARANCE_SCHEMA,schemaVersion:1,version:'veilwards-v4.47',...options,
    terrainLayout:'battlefield',swordModel:'refined',swordAttachment:'adjusted',
    regimentWidth:1.12,regimentHeight:.40,regimentPole:2.36,
    warbandWidth:.49,warbandHeight:1.13,warbandPole:2.93,bannerSpeed:1,bannerAmplitude:.15,
    originalMaterials:false,warbandEnabled:true,bannerAnimated:variant==='animated',
    materials:exportColorSuite(defaultColorSuite()),weapons:exportWeaponPalette(defaultWeaponPalette()),
    population,regimentPair:'0'
   })};
  }
  resetCameraView();
  benchmarkStart({scenario:'vis-int-01-matched',preset:'quick',shadows:'on',sphereMode:'fast',
   sphereReceivers:'selective',terrainMode:'batched',figureSilhouetteMode:'instanced',renderResolution:'performance'});
 };
 window.finishAppearanceMatch=()=>{
  const materials=new Set(),geometries=new Set(),textures=new Set();
  scene.traverse(object=>{
   if(object.geometry)geometries.add(object.geometry);
   for(const material of [object.material].flat()){
    if(!material)continue;
    materials.add(material);if(material.map)textures.add(material.map);
   }
  });
  return {report:JSON.parse(benchmarkJson()),resident:{materials:materials.size,sceneGeometries:geometries.size,sceneTextures:textures.size}};
 };
 `+end);
}
const builds={baseline:instrument(baseline),candidate:instrument(candidate)};
const browser=await chromium.launch(launchOptions);
const rows=[];
try{
 const conditions=[[50,'baseline'],[50,'animated'],[100,'baseline'],[100,'animated'],
  [200,'baseline'],[200,'static'],[200,'animated']];
 for(const [population,variant] of conditions){
  const page=await browser.newPage({viewport:{width:640,height:360},deviceScaleFactor:1});
  try{
   await openFixture(page,builds[variant==='baseline'?'baseline':'candidate'],{fixed:false});
   await page.evaluate(([population,variant])=>startAppearanceMatch(population,variant),[population,variant]);
   await page.waitForFunction(()=>__VEILWARDS_DEV__.benchmark.status().phase==='complete',null,{timeout:50000,polling:250});
   const result=await page.evaluate(()=>finishAppearanceMatch());
   assert.equal(result.report.captures.length,1);
   rows.push({population,variant,...result});
   await writeFile(output,JSON.stringify(rows,null,2)+'\n');
   console.log(population,variant,result.report.captures[0].gameRenderSubmissions.hz);
  }finally{await page.close();}
 }
}finally{await browser.close();}
