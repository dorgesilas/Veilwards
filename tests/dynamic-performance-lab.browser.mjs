import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {buildName,chromium,fixtureBoot,launchOptions,openFixture} from './silhouette-fixture.mjs';

const schemaPath=fileURLToPath(new URL('../docs/benchmark-report.schema.json',import.meta.url));

function validateSchema(report){
 const result=spawnSync('python3',['-c',`
import json, sys
from jsonschema import Draft202012Validator
with open(sys.argv[1], encoding="utf-8") as f:
    schema = json.load(f)
validator = Draft202012Validator(schema, format_checker=Draft202012Validator.FORMAT_CHECKER)
errors = [e.message for e in validator.iter_errors(json.load(sys.stdin))]
print(json.dumps(errors))
`,schemaPath],{input:JSON.stringify(report),encoding:'utf8'});
 assert.ifError(result.error);
 assert.equal(result.status,0,result.stderr);
 return JSON.parse(result.stdout);
}

const DYNAMIC_SCENARIOS=[
 {id:'nav-100-marching',map:'nav-perf-open-41x21',minEntities:20,minFigures:100,expectOverlap:false,expectBlocked:false},
 {id:'nav-200-marching',map:'nav-perf-open-45x25',minEntities:40,minFigures:200,expectOverlap:false,expectBlocked:false},
 {id:'nav-100-congested',map:'nav-perf-open-41x21',minEntities:20,minFigures:100,expectOverlap:true,expectBlocked:false},
 {id:'nav-200-congested',map:'nav-perf-open-45x25',minEntities:40,minFigures:200,expectOverlap:true,expectBlocked:false},
 {id:'nav-hostile-chokepoint',map:'nav-perf-choke-41x21',minEntities:36,minFigures:108,expectOverlap:false,expectBlocked:true},
 {id:'nav-large-battlefield',map:'sc-55x25',minEntities:54,minFigures:166,expectOverlap:false,expectBlocked:false},
 {id:'nav-4p-movement-stress',map:'ta-41x21',minEntities:44,minFigures:156,expectOverlap:false,expectBlocked:false,owners:4}
];

test('NAV-01-P01 dynamic scenarios run, stay active, support A/B/C compare, cancel and restore cleanly',async t=>{
 const build=await readFile(new URL('../dist/'+buildName,import.meta.url),'utf8');
 const end=fixtureBoot(build)+'\n})();';
 assert.ok(build.includes(end),'Could not find fixture boot marker');
 const html=build.replace(end,`
 window.__NAV_P01_INSPECT__=()=>({
  navOpt:navOptimizationEnabled,
  navOcc:navOccupancyEnabled,
  recordTicks:navTelemetry.recordTicks,
  mapId:activeMapId,
  W,H,
  training:!!state.training,
  trainingCustomObstacles:!!state.trainingCustomObstacles,
  squads:state.squads.length,
  enemies:state.enemies.length,
  players:[...state.players]
 });
 `+end);

 const browser=await chromium.launch(launchOptions);
 try{
  const page=await browser.newPage({viewport:{width:480,height:270}});
  await openFixture(page,html);

  // 1. Verify all 7 dynamic scenarios prepare, run genuinely active movement, renew orders, and restore Config C + Outpost 07.
  for(const spec of DYNAMIC_SCENARIOS){
   const result=await page.evaluate(scenarioId=>{
    const {benchmark}=window.__VEILWARDS_DEV__;
    benchmark.start({scenario:scenarioId,preset:'quick',shadows:'off',navigationMode:'C',renderResolution:'performance'});
    // Advance 1.8s of real 60ms simulation frames during warmup, then jump to capture start.
    for(let i=0;i<30;i++)stepFrame(60);
    stepFrame(8300);stepFrame(60);
    if(benchmark.status().phase!=='capture')throw Error(scenarioId+': expected capture phase, got '+benchmark.status().phase);
    // Advance 3.6s of real 60ms simulation frames during capture, then finish the capture window.
    for(let i=0;i<60;i++)stepFrame(60);
    stepFrame(26500);stepFrame(60);
    const report=JSON.parse(benchmark.exportJson());
    const after=window.__NAV_P01_INSPECT__();
    return {report,after};
   },spec.id);

   const {report,after}=result;
   assert.equal(report.status,'complete',spec.id+' should complete cleanly');
   assert.equal(report.captures.length,1,spec.id+' should have 1 capture');
   const cap=report.captures[0];
   assert.equal(cap.navigationConfig,'C');
   assert.equal(cap.navigation.mapId,spec.map);
   assert.equal(cap.settings.mapId,spec.map);
   assert.ok(cap.navigation.activity.simulatedEntities.mean>=spec.minEntities*0.95,
    `${spec.id}: expected >=${spec.minEntities*0.95} simulated entities, got ${cap.navigation.activity.simulatedEntities.mean}`);
   assert.ok(cap.navigation.activity.renderedFigures.mean>=spec.minFigures*0.94,
    `${spec.id}: expected >=${spec.minFigures*0.94} rendered figures, got ${cap.navigation.activity.renderedFigures.mean}`);
   assert.ok(cap.navigation.activity.renderedFigures.mean>cap.navigation.activity.simulatedEntities.mean,
    `${spec.id}: rendered figures must exceed simulated entity count`);
   assert.ok(cap.navigation.activity.movingEntities.mean>=spec.minEntities*0.35,
    `${spec.id}: workload went idle (mean moving=${cap.navigation.activity.movingEntities.mean})`);
   if(spec.expectOverlap){
    assert.ok(cap.navigation.activity.alliedOverlappingEntities.max>0,
     `${spec.id}: expected allied physical overlap activity`);
   }
   if(spec.expectBlocked){
    assert.ok(cap.navigation.activity.blockedEntities.max>0||cap.navigation.occupancy.repaths>0,
     `${spec.id}: expected hostile blocking or controlled repathing`);
   }
   if(spec.owners){
    assert.equal(report.scenario.simulatedMultiOwner,true);
    const distinctOwners=new Set(cap.rosterAtStart.map(r=>r.owner));
    assert.equal(distinctOwners.size,spec.owners,`${spec.id}: expected ${spec.owners} owners`);
   }
   assert.deepEqual(validateSchema(report),[],`${spec.id}: schema validation failed`);
   assert.equal(after.navOpt,true,`${spec.id}: navOptimizationEnabled not restored`);
   assert.equal(after.navOcc,true,`${spec.id}: navOccupancyEnabled not restored`);
   assert.equal(after.recordTicks,false,`${spec.id}: tick telemetry not disabled`);
   assert.equal(after.mapId,'outpost-07',`${spec.id}: map not restored to outpost-07`);
   assert.equal(after.trainingCustomObstacles,false,`${spec.id}: custom obstacles flag not cleared`);
   t.diagnostic(`Verified ${spec.id}: simEntities=${cap.navigation.activity.simulatedEntities.mean}, figures=${cap.navigation.activity.renderedFigures.mean}, moving=${cap.navigation.activity.movingEntities.mean}, overlapMax=${cap.navigation.activity.alliedOverlappingEntities.max}, blockedMax=${cap.navigation.activity.blockedEntities.max}, repaths=${cap.navigation.occupancy.repaths}, renewals=${cap.navigation.activity.orderRenewals}`);
  }

  // 2. Verify automated A/B/C comparison produces 3 matched captures + valid schema + restores Config C.
  const abcResult=await page.evaluate(()=>{
   const {benchmark}=window.__VEILWARDS_DEV__;
   benchmark.start({scenario:'nav-100-congested',preset:'quick',shadows:'off',navigationMode:'compare-abc',renderResolution:'performance'});
   for(let c=0;c<3;c++){
    if(c>0){stepFrame(300);stepFrame(60);}
    stepFrame(10060);stepFrame(60);
    if(benchmark.status().phase!=='capture')throw Error('compare-abc case '+c+': expected capture, got '+benchmark.status().phase);
    for(let i=0;i<20;i++)stepFrame(60);
    stepFrame(29000);stepFrame(60);
   }
   return {report:JSON.parse(benchmark.exportJson()),after:window.__NAV_P01_INSPECT__()};
  });
  assert.equal(abcResult.report.status,'complete');
  assert.equal(abcResult.report.captures.length,3);
  assert.deepEqual(abcResult.report.captures.map(c=>c.navigationConfig),['A','B','C']);
  assert.deepEqual(abcResult.report.captures.map(c=>[c.navigation.optimizationEnabled,c.navigation.occupancyEnabled]),[
   [false,false],[true,false],[true,true]
  ]);
  for(const c of abcResult.report.captures){
   assert.deepEqual(c.changedConditions,[],'compare-abc cases should keep matched camera/roster/map/graphics settings');
  }
  assert.deepEqual(validateSchema(abcResult.report),[]);
  assert.equal(abcResult.after.navOpt,true);
  assert.equal(abcResult.after.navOcc,true);
  assert.equal(abcResult.after.mapId,'outpost-07');

  // 3. Verify mid-run cancellation during Config A restores Config C and Outpost 07 cleanly.
  const cancelResult=await page.evaluate(()=>{
   const {benchmark}=window.__VEILWARDS_DEV__;
   benchmark.start({scenario:'nav-hostile-chokepoint',preset:'quick',shadows:'off',navigationMode:'compare-abc',renderResolution:'performance'});
   stepFrame(10060);stepFrame(60);
   for(let i=0;i<10;i++)stepFrame(60);
   const mid=window.__NAV_P01_INSPECT__();
   benchmark.stop();
   stepFrame(60);
   return {mid,after:window.__NAV_P01_INSPECT__(),report:JSON.parse(benchmark.exportJson())};
  });
  assert.equal(cancelResult.mid.navOpt,false);
  assert.equal(cancelResult.mid.navOcc,false);
  assert.equal(cancelResult.mid.mapId,'nav-perf-choke-41x21');
  assert.equal(cancelResult.report.status,'stopped');
  assert.equal(cancelResult.report.captures.length,1);
  assert.equal(cancelResult.after.navOpt,true);
  assert.equal(cancelResult.after.navOcc,true);
  assert.equal(cancelResult.after.recordTicks,false);
  assert.equal(cancelResult.after.mapId,'outpost-07');
  assert.deepEqual(validateSchema(cancelResult.report),[]);
 }finally{
  await browser.close();
 }
});
