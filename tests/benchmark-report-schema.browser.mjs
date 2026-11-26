import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {buildName,chromium,fixtureBoot,launchOptions,openFixture} from './silhouette-fixture.mjs';

const schemaPath=fileURLToPath(new URL('../docs/benchmark-report.schema.json',import.meta.url));

// Use Python's jsonschema package with the declared draft and date-time format checks.
function validate(reports){
 const result=spawnSync('python3',['-c',`
import json
import sys

from jsonschema import Draft202012Validator

with open(sys.argv[1], encoding="utf-8") as file:
    schema = json.load(file)
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema, format_checker=Draft202012Validator.FORMAT_CHECKER)
print(json.dumps([
    ["/".join(map(str, error.absolute_schema_path)) for error in validator.iter_errors(report)]
    for report in json.load(sys.stdin)
]))
`,schemaPath],{input:JSON.stringify(reports),encoding:'utf8'});
 assert.ifError(result.error);
 assert.equal(result.status,0,result.stderr);
 return JSON.parse(result.stdout);
}

test('Draft 2020-12 schema accepts runtime exports and rejects invalid reports',async t=>{
 const build=await readFile(process.env.BENCHMARK_SCHEMA_BUILD||new URL('../dist/'+buildName,import.meta.url),'utf8');
 const end=fixtureBoot(build)+'\n})();';
 assert.ok(build.includes(end),'Could not install the capture fault fixture');
 const html=build.replace(end,`
 window.failBenchmarkCaptureClose=()=>{
  if(!benchmarkCapture)throw Error('Benchmark capture is inactive');
  benchmarkCapture.gpu.close=()=>{throw Error('Injected capture close failure');};
 };
 `+end);
 const browser=await chromium.launch(launchOptions);
 let reports;
 try{
  const page=await browser.newPage({viewport:{width:480,height:270}});
  await openFixture(page,html);
  reports=await page.evaluate(()=>{
   const {benchmark,rendererInstance:renderer}=window.__VEILWARDS_DEV__;
   const exportRun=failure=>{
    benchmark.start({scenario:'training-50-idle',shadows:'off',renderResolution:'balanced'});
    stepFrame(10020);stepFrame();
    if(benchmark.status().phase!=='capture')throw Error('Expected active capture');
    if(failure==='capture')window.failBenchmarkCaptureClose();
    if(failure==='resize'){
     const resize=renderer.setDrawingBufferSize;
     renderer.setDrawingBufferSize=function(){
      renderer.setDrawingBufferSize=resize;
      throw Error('Injected restoration failure');
     };
    }
    if(failure)benchmark.stop();
    else stepFrame(30000);
    const report=JSON.parse(benchmark.exportJson());
    stepFrame();
    return report;
   };
   return [exportRun(null),exportRun('resize'),exportRun('capture')];
  });
 }finally{await browser.close();}

 const [complete,retained,empty]=reports;
 assert.deepEqual(reports.map(r=>[r.status,r.captures.length]),[
  ['complete',1],['cleanup-failed',1],['cleanup-failed',0]
 ]);
 assert.match(retained.cleanupErrors.join(' '),/Injected restoration failure/);
 assert.match(empty.cleanupErrors.join(' '),/Injected capture close failure/);
 assert.ok(retained.endedUtc&&empty.endedUtc);
 const {endedUtc,...noEnd}=empty;
 const {cleanupErrors,...noErrors}=empty;
 const cases=[
  ['completed runtime export',complete],
  ['cleanup failure with retained capture',retained],
  ['cleanup failure with zero captures',empty],
  ['completed with zero captures',{...complete,captures:[]},'then/properties/status/const'],
  ['stopped with zero captures',{...complete,status:'stopped',captures:[]},'then/properties/status/const'],
  ['empty cleanup failure missing endedUtc',noEnd,'then/required'],
  ['empty cleanup failure missing cleanupErrors',noErrors,'then/required'],
  ['empty cleanup failure with empty cleanupErrors',{...empty,cleanupErrors:[]},'properties/cleanupErrors/minItems'],
  ['malformed capture',{...complete,captures:[{}]},'properties/captures/items/required'],
  ['seven captures',{...complete,captures:Array(7).fill(complete.captures[0])},'properties/captures/maxItems']
 ];
 const errors=validate(cases.map(([,report])=>report));
 for(const [i,[label,,expected]] of cases.entries()){
  if(expected)assert.ok(errors[i].includes(expected),label+': '+errors[i].join(', '));
  else assert.deepEqual(errors[i],[],label);
  t.diagnostic((expected?'Rejected ':'Accepted ')+label);
 }
});
