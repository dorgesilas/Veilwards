import {execSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {fileURLToPath} from 'node:url';
import {createContext,runInContext} from 'node:vm';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright-core');

const ROOT=fileURLToPath(new URL('..',import.meta.url));
const OUT_DIR=join(ROOT,'docs','evidence','nav-01-p01');
const BROWSER_DIR=join(OUT_DIR,'browser');
mkdirSync(BROWSER_DIR,{recursive:true});

const ALL_SCENARIOS=[
 'nav-100-marching',
 'nav-200-marching',
 'nav-100-congested',
 'nav-200-congested',
 'nav-hostile-chokepoint',
 'nav-large-battlefield',
 'nav-4p-movement-stress'
];

const args=Object.fromEntries(process.argv.slice(2).map(a=>{
 const [k,v]=a.replace(/^--/,'').split('=');
 return [k,v??'true'];
}));
const mode=args.mode||'headless';
const selectedScenarios=args.scenarios?args.scenarios.split(','):ALL_SCENARIOS;

function round3(v){return Number.isFinite(v)?Math.round(v*1000)/1000:null;}
function pcts(arr){
 if(!arr.length)return {mean:null,median:null,p95:null,p99:null,max:null};
 const s=Float64Array.from(arr).sort();
 let sum=0;for(let i=0;i<s.length;i++)sum+=s[i];
 const at=p=>s[Math.min(s.length-1,Math.max(0,Math.ceil(s.length*p)-1))];
 const mid=Math.floor(s.length/2);
 const med=s.length%2?s[mid]:(s[mid-1]+s[mid])/2;
 return {mean:round3(sum/s.length),median:round3(med),p95:round3(at(.95)),p99:round3(at(.99)),max:round3(s[s.length-1])};
}

function loadHeadlessEngine(){
 const html=readFileSync(join(ROOT,'dist','Veilwards_v4.49_Solo.html'),'utf8');
 const js=html.split('<script type="module">')[1].split('</script>')[0]
  .replace(/import \* as THREE from ['"][^'"]+['"];/,'')
  .replace('scheduleFrame();\n})();','globalThis.__H__={state:()=>state,setState:s=>{state=s;},net,update,updateGuestPresentation,useGuestState,packState,move,pf,recruit,spawn,startTrainingGround,applyStageMap,restoreDefaultStageMap,invalidateNavigationCache,resetNavTelemetry,getNavTelemetry,benchmarkPrepareDynamic,benchmarkStepDynamicScenario,benchmarkApplyNavigationConfig,benchmarkRestoreNavigationState,BENCHMARK_SCENARIOS,setNavOpt:v=>{navOptimizationEnabled=v;},setNavOcc:v=>{navOccupancyEnabled=v;},getNavOpt:()=>navOptimizationEnabled,getNavOcc:()=>navOccupancyEnabled,getMap:()=>({id:activeMapId,W,H}),setBenchmarkCapture:c=>{benchmarkCapture=c;},BenchmarkCapture};\n})();');

 const makeEl=()=>({
  hidden:false,disabled:false,checked:false,value:'',textContent:'',innerHTML:'',open:false,
  clientWidth:960,clientHeight:540,width:960,height:540,
  style:{setProperty(){},removeProperty(){}},dataset:{},
  classList:{add(){},remove(){},toggle(){},contains(){return false;}},
  setAttribute(){},getAttribute(){return null;},removeAttribute(){},
  addEventListener(){},removeEventListener(){},
  querySelector(){return makeEl();},querySelectorAll(){return [];},
  append(){},appendChild(){},insertBefore(){},replaceChildren(){},remove(){},focus(){},blur(){},click(){},
  add(){},close(){},showModal(){},getBoundingClientRect(){return {left:0,top:0,width:960,height:540};},
  getContext(){return new Proxy({measureText(){return {width:10};},createRadialGradient(){return {addColorStop(){}};},createLinearGradient(){return {addColorStop(){}};},getImageData(){return {data:new Uint8ClampedArray(4)};}},{get(t,k){return k in t?t[k]:()=>{};}});}
 });
 const els=new Map();
 const getEl=id=>{if(!els.has(id))els.set(id,makeEl());return els.get(id);};
 const realThree=require('three');
 const THREE={
  ...realThree,
  WebGLRenderer:class{
   constructor(){this.domElement=makeEl();this.shadowMap={enabled:true,type:0,render(){}};this.info={render:{calls:0,triangles:0},autoReset:true,reset(){}};this._pr=1;}
   setPixelRatio(v){this._pr=v;}getPixelRatio(){return this._pr;}setSize(){}setDrawingBufferSize(w,h,r){this._pr=r;}
   setClearColor(){}setRenderTarget(){}getRenderTarget(){return null;}clear(){}render(){}resetState(){}
   getContext(){return {getExtension(){return null;},getParameter(){return 'Headless';},RENDERER:1,VERSION:2,isContextLost(){return false;},getError(){return 0;},NO_ERROR:0,FRAMEBUFFER:1,FRAMEBUFFER_COMPLETE:1,checkFramebufferStatus(){return 1;}};}
  }
 };

 const doc={
  hidden:false,
  getElementById:getEl,
  querySelector:()=>makeEl(),
  querySelectorAll:()=>[],
  createElement:()=>makeEl(),
  addEventListener(){},removeEventListener(){},
  body:makeEl(),documentElement:makeEl()
 };
 const storage=new Map();
 const ctx=createContext({
  THREE,console,performance,Math,Date,JSON,Object,Array,Map,Set,WeakMap,WeakSet,Number,String,Boolean,Error,TypeError,RangeError,AggregateError,
  Float32Array,Float64Array,Int16Array,Int32Array,Uint8Array,Uint16Array,Uint32Array,ArrayBuffer,DataView,Promise,Symbol,Proxy,Reflect,
  URL,URLSearchParams,Blob:class{},AbortController,
  setTimeout,clearTimeout,setInterval,clearInterval,
  requestAnimationFrame:()=>{},cancelAnimationFrame:()=>{},
  document:doc,navigator:{userAgent:'Node.js Headless Sim',platform:'linux',maxTouchPoints:0},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},
  innerWidth:960,innerHeight:540,devicePixelRatio:1,
  matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),
  screen:{orientation:{addEventListener(){},type:'landscape-primary'}},
  Option:class{constructor(t,v){this.text=t;this.value=v;}},
  ResizeObserver:class{observe(){}disconnect(){}}
 });
 ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;ctx.location={search:'',hash:'',href:'http://localhost/'};
 ctx.addEventListener=()=>{};ctx.removeEventListener=()=>{};
 runInContext(js,ctx);
 return ctx.__H__;
}

function runHeadlessBenchmarks(){
 const H=loadHeadlessEngine();
 const dt=1/60;
 const warmupTicks=10*60; // 10s sim warmup
 const captureTicks=30*60; // 30s sim capture
 const reps=3;
 const results={
  environment:{
   mode:'headless-node-simulation',
   nodeVersion:process.version,
   platform:process.platform,
   arch:process.arch,
   simHz:60,
   warmupSimSec:10,
   captureSimSec:30,
   repetitions:reps
  },
  scenarios:{}
 };

 for(const scenarioId of selectedScenarios){
  const scenario=H.BENCHMARK_SCENARIOS[scenarioId];
  results.scenarios[scenarioId]={label:scenario.label,mapId:scenario.mapId,simulatedMultiOwner:!!scenario.simulatedMultiOwner,configs:{}};
  for(const cfg of ['A','B','C']){
   const repRuns=[];
   for(let r=0;r<reps;r++){
    const run={scenario,dynamicMapApplied:false,dynamicState:null};
    H.benchmarkApplyNavigationConfig(cfg);
    H.benchmarkPrepareDynamic(scenario,run);
    // Warmup
    for(let i=0;i<warmupTicks;i++){
     H.benchmarkStepDynamicScenario(run);
     H.update(dt,dt);
    }
    // Capture
    H.resetNavTelemetry(true);
    const capStart=performance.now();
    const cap=new H.BenchmarkCapture(capStart,600000);
    H.setBenchmarkCapture(cap);
    cap.pathScope='authoritativeSimulation';
    const heapBefore=process.memoryUsage().heapUsed;
    const simTickMs=[];
    let renewals=0,replenishments=0;
    const prevCount=cap.count.bind(cap);
    cap.count=name=>{prevCount(name);if(name==='orderRenewals')renewals++;if(name==='casualtyReplenishments')replenishments++;};
    for(let i=0;i<captureTicks;i++){
     const t0=performance.now();
     H.benchmarkStepDynamicScenario(run);
     H.update(dt,dt);
     const elapsed=performance.now()-t0;
     simTickMs.push(elapsed);
     cap.add('authoritativeSimulation',elapsed);
     cap.sampleActivity();
    }
    cap.pathScope=null;
    const heapAfter=process.memoryUsage().heapUsed;
    const navSnap=H.getNavTelemetry();
    const simSec=captureTicks*dt;
    const pathReport=cap.pathStats.count?{
     requests:cap.pathStats.count,
     requestsPerSimSec:round3(cap.pathStats.count/simSec),
     totalMs:round3(cap.pathStats.sum),
     ...pcts(Array.from(cap.pathSamples.slice(0,cap.pathStored)))
    }:{requests:0,requestsPerSimSec:0,totalMs:0,mean:0,median:0,p95:0,p99:0,max:0};
    H.setBenchmarkCapture(null);
    H.benchmarkRestoreNavigationState(run);
    repRuns.push({
     simTickMs:pcts(simTickMs),
     pathfinding:{...pathReport,expandedNodes:navSnap.expandedNodes,cacheHits:navSnap.cacheHits,cacheMisses:navSnap.cacheMisses,sharedGoalHits:navSnap.sharedGoalHits},
     occupancy:{
      queries:navSnap.occupancyQueries,
      queriesPerSimSec:round3(navSnap.occupancyQueries/simSec),
      totalQueryMs:round3(navSnap.occupancyQueryMs),
      tickMs:pcts(navSnap.occupancyTickMs),
      repaths:navSnap.controlledRepaths,
      repathsPerSimSec:round3(navSnap.controlledRepaths/simSec)
     },
     activity:{
      simulatedEntities:cap.simEntityStats.report().mean,
      simulatedAllies:cap.simAllyStats.report().mean,
      simulatedEnemies:cap.simEnemyStats.report().mean,
      renderedFigures:cap.renderedFigureStats.report().mean,
      movingMean:cap.movingStats.report().mean,
      movingMin:cap.movingStats.report().min,
      blockedMean:cap.blockedStats.report().mean,
      blockedMax:cap.blockedStats.report().max,
      overlapMean:cap.overlapStats.report().mean,
      overlapMax:cap.overlapStats.report().max,
      overlapRatioMean:cap.overlapRatioStats.report().mean,
      orderRenewals:renewals,
      casualtyReplenishments:replenishments
     },
     heapDeltaBytes:heapAfter-heapBefore
    });
   }
   // Summarize median across 3 repetitions
   const med=fn=>{
    const vals=repRuns.map(fn).filter(v=>Number.isFinite(v)).sort((a,b)=>a-b);
    return vals.length?round3(vals[Math.floor(vals.length/2)]):null;
   };
   results.scenarios[scenarioId].configs[cfg]={
    repetitions:repRuns,
    summary:{
     simTickMeanMs:med(r=>r.simTickMs.mean),
     simTickMedianMs:med(r=>r.simTickMs.median),
     simTickP95Ms:med(r=>r.simTickMs.p95),
     simTickP99Ms:med(r=>r.simTickMs.p99),
     simTickMaxMs:med(r=>r.simTickMs.max),
     pathRequests:med(r=>r.pathfinding.requests),
     pathReqPerSimSec:med(r=>r.pathfinding.requestsPerSimSec),
     pathTotalMs:med(r=>r.pathfinding.totalMs),
     pathMeanMs:med(r=>r.pathfinding.mean),
     pathP95Ms:med(r=>r.pathfinding.p95),
     expandedNodes:med(r=>r.pathfinding.expandedNodes),
     cacheHits:med(r=>r.pathfinding.cacheHits),
     cacheMisses:med(r=>r.pathfinding.cacheMisses),
     occQueries:med(r=>r.occupancy.queries),
     occTotalMs:med(r=>r.occupancy.totalQueryMs),
     occTickMeanMs:med(r=>r.occupancy.tickMs.mean),
     occTickP95Ms:med(r=>r.occupancy.tickMs.p95),
     occTickP99Ms:med(r=>r.occupancy.tickMs.p99),
     repaths:med(r=>r.occupancy.repaths),
     repathsPerSimSec:med(r=>r.occupancy.repathsPerSimSec),
     simulatedEntities:med(r=>r.activity.simulatedEntities),
     renderedFigures:med(r=>r.activity.renderedFigures),
     movingMean:med(r=>r.activity.movingMean),
     blockedMean:med(r=>r.activity.blockedMean),
     blockedMax:med(r=>r.activity.blockedMax),
     overlapMean:med(r=>r.activity.overlapMean),
     overlapMax:med(r=>r.activity.overlapMax),
     orderRenewals:med(r=>r.activity.orderRenewals),
     casualtyReplenishments:med(r=>r.activity.casualtyReplenishments),
     heapDeltaKB:med(r=>r.heapDeltaBytes/1024)
    }
   };
   const s=results.scenarios[scenarioId].configs[cfg].summary;
   console.log(`[HEADLESS] ${scenarioId} [${cfg}] simMean=${s.simTickMeanMs}ms p95=${s.simTickP95Ms}ms p99=${s.simTickP99Ms}ms pathReq=${s.pathRequests} pathTot=${s.pathTotalMs}ms occTot=${s.occTotalMs}ms occTickP95=${s.occTickP95Ms}ms repaths=${s.repaths} moving=${s.movingMean}/${s.simulatedEntities} (figs=${s.renderedFigures}) overlap=${s.overlapMean} blocked=${s.blockedMean}`);
  }
 }

 // Simulated local Host -> Guest snapshot reconciliation check on nav-4p-movement-stress (A, B, C)
 results.simulatedGuestReconciliation={note:'Local simulated host-to-guest snapshot reconciliation at 260ms host broadcast cadence (not live WebRTC)',configs:{}};
 for(const cfg of ['A','B','C']){
  const host=loadHeadlessEngine(),guest=loadHeadlessEngine();
  const scenario=host.BENCHMARK_SCENARIOS['nav-4p-movement-stress'];
  const run={scenario,dynamicMapApplied:false,dynamicState:null};
  host.benchmarkApplyNavigationConfig(cfg);
  host.benchmarkPrepareDynamic(scenario,run);
  guest.net.mode='guest';guest.net.slot=1;guest.net.hostPeer='sim-host';guest.net.recvCount=0;
  // Warmup 5s
  for(let i=0;i<300;i++){
   host.benchmarkStepDynamicScenario(run);host.update(dt,dt);
   if(i%16===0)guest.useGuestState(JSON.parse(JSON.stringify(host.packState())));
   guest.updateGuestPresentation(dt);
  }
  const gcap=new guest.BenchmarkCapture(0,15000);
  guest.setBenchmarkCapture(gcap);
  let packets=0,totalBytes=0;
  for(let i=0;i<900;i++){
   host.benchmarkStepDynamicScenario(run);host.update(dt,dt);
   if(i%16===0){
    const raw=JSON.stringify(host.packState());
    packets++;totalBytes+=raw.length;
    guest.useGuestState(JSON.parse(raw));
   }
   guest.updateGuestPresentation(dt);
  }
  const closed=gcap.close(15000);
  guest.setBenchmarkCapture(null);
  host.benchmarkRestoreNavigationState(run);
  results.simulatedGuestReconciliation.configs[cfg]={
   snapshotsReceived:packets,
   meanPacketBytes:round3(totalBytes/packets),
   guestCorrections:closed.guestCorrections
  };
  console.log(`[SIM-GUEST] 4P [${cfg}] snaps=${packets} meanBytes=${round3(totalBytes/packets)} corrSamples=${closed.guestCorrections?.samples} corrMean=${closed.guestCorrections?.distanceTiles?.mean} corrMax=${closed.guestCorrections?.distanceTiles?.max} snaps>2.5=${closed.guestCorrections?.snapsOver2_5Tiles}`);
 }

 writeFileSync(join(OUT_DIR,'headless-sim-results.json'),JSON.stringify(results,null,2));
 console.log('Wrote',join(OUT_DIR,'headless-sim-results.json'));
}

async function runBrowserBenchmarks(){
 const html=readFileSync(join(ROOT,'dist','Veilwards_v4.49_Solo.html'),'utf8');
 const threeDir=process.env.THREE_BUILD_DIR||'/tmp/vw-browser-deps/node_modules/three/build';
 const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||'/opt/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 });
 const url='http://veilwards.test/?benchmark=1';
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  await page.route('http://veilwards.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async r=>{
   const name=new URL(r.request().url()).pathname.split('/').pop();
   await r.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:readFileSync(join(threeDir,name))});
  });
  await page.goto(url);
  await page.waitForFunction(()=>!!window.__VEILWARDS_DEV__?.benchmark,null,{timeout:15000});

  if(mode==='render-check'){
   const out={};
   for(const [label,opts] of [
    ['optimized',{sphereMode:'fast',sphereReceivers:'selective',terrainMode:'batched',figureSilhouetteMode:'instanced'}],
    ['unoptimized',{sphereMode:'full',sphereReceivers:'full',terrainMode:'pooled',figureSilhouetteMode:'pooled'}]
   ]){
    console.log(`[RENDER-CHECK] Starting nav-large-battlefield (${label})...`);
    await page.evaluate(o=>{
     window.__VEILWARDS_DEV__.benchmark.start({
      scenario:'nav-large-battlefield',preset:'quick',navigationMode:'C',shadows:'on',
      renderResolution:'balanced',...o,
      manual:{device:'KVM 2x Xeon 2.3GHz (SwiftShader)',os:'Linux x86_64',session:'nav-01-p01-render-check',notes:o.label}
     });
    },{...opts,label});
    await page.waitForFunction(()=>window.__VEILWARDS_DEV__.benchmark.status().phase==='complete',null,{polling:500,timeout:120000});
    const report=JSON.parse(await page.evaluate(()=>window.__VEILWARDS_DEV__.benchmark.exportJson()));
    out[label]=report;
    const c=report.captures[0];
    console.log(`[RENDER-CHECK] ${label}: fps=${c.gameRenderSubmissions.hz} medMs=${c.gameRenderSubmissions.intervalMs.median} calls=${c.renderer.drawCalls?.mean} casters=${c.renderer.activeShadowCasters?.mean} recvOverlays=${c.renderer.activeShadowReceiverOverlays?.mean} figSphereRecv=${c.renderer.activeFigureSphereReceiverOverlays?.mean} simMs=${c.navigation.simulationUpdateMs.mean}`);
   }
   writeFileSync(join(BROWSER_DIR,'render-optimization-check.json'),JSON.stringify(out,null,2));
   return;
  }

  for(const scenarioId of selectedScenarios){
   console.log(`[BROWSER] Starting ${scenarioId} (compare-abc, quick 10+30s, shadows ON)...`);
   await page.evaluate(id=>{
    window.__VEILWARDS_DEV__.benchmark.start({
     scenario:id,preset:'quick',navigationMode:'compare-abc',shadows:'on',
     sphereMode:'fast',sphereReceivers:'selective',terrainMode:'batched',figureSilhouetteMode:'instanced',
     renderResolution:'balanced',
     manual:{device:'KVM 2x Xeon 2.3GHz (Software SwiftShader WebGL)',os:'Linux 6.18 x86_64',session:'nav-01-p01-initial',notes:'Real-time Performance Lab Quick compare-abc (SwiftShader software rendering)'}
    });
   },scenarioId);
   await page.waitForFunction(()=>{
    const st=window.__VEILWARDS_DEV__.benchmark.status();
    return st.phase==='complete'||st.phase==='setup-failed'||st.phase==='render-failed'||st.phase==='cleanup-failed';
   },null,{polling:1000,timeout:300000});
   const status=await page.evaluate(()=>window.__VEILWARDS_DEV__.benchmark.status());
   if(status.phase!=='complete')throw Error(`${scenarioId} ended with status ${status.phase}`);
   const raw=await page.evaluate(()=>window.__VEILWARDS_DEV__.benchmark.exportJson());
   const report=JSON.parse(raw);
   const outFile=join(BROWSER_DIR,`${scenarioId}.json`);
   writeFileSync(outFile,JSON.stringify(report,null,2));
   for(const c of report.captures){
    console.log(`[BROWSER] ${scenarioId} [${c.navigationConfig}] fps=${c.gameRenderSubmissions.hz} med=${c.gameRenderSubmissions.intervalMs.median}ms p95=${c.gameRenderSubmissions.intervalMs.p95}ms p99=${c.gameRenderSubmissions.intervalMs.p99}ms simMean=${c.navigation.simulationUpdateMs.mean}ms simP95=${c.navigation.simulationUpdateMs.p95}ms pathReq=${c.navigation.pathfinding.requests} occTot=${c.navigation.occupancy.totalQueryMs}ms repaths=${c.navigation.occupancy.repaths} calls=${c.renderer.drawCalls?.mean} moving=${c.navigation.activity.movingEntities.mean}/${c.navigation.activity.simulatedEntities.mean} figs=${c.navigation.activity.renderedFigures.mean} overlap=${c.navigation.activity.alliedOverlappingEntities.mean} blocked=${c.navigation.activity.blockedEntities.mean} memDeltaKB=${c.memory?.deltaBytes!=null?round3(c.memory.deltaBytes/1024):'n/a'}`);
   }
  }
 }finally{
  await browser.close();
 }
}

if(mode==='headless')runHeadlessBenchmarks();
else runBrowserBenchmarks().catch(err=>{console.error(err);process.exit(1);});
