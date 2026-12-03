import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import test from 'node:test';

const read=name=>readFileSync(new URL('../src/engine/'+name+'.part',import.meta.url),'utf8');
const resolutionSource=read('01_scene_assets_and_unit_meshes').split('const RENDER_RESOLUTIONS=')[1].split('renderer.outputColorSpace')[0];
const captureSource=read('07c_benchmark_capture');
const scenarioSource=read('07d_benchmark_scenarios');
const mutationSource=read('02_terrain_state_draft_and_shop').split('function runLocalMutation')[1].split('// Viewer-local command intentions')[0];
const boot=read('08_game_loop_and_boot');
const loopSource=boot.slice(0,boot.indexOf('window.__VEILWARDS_DEV__='));
const pathSource=read('03_pathfinding_ai_and_combat').split('function move(')[0];
const networkSource=read('06_multiplayer_transport_and_sync').split('function sendSnapshot(){')[1];
const shadowMeshSource=read('04_world_camera_and_rendering').split('let lastShadowCasterCount=0;')[1].split('function render(capture')[0];
const plain=value=>JSON.parse(JSON.stringify(value));

function harness(){
 let now=0,reads=0,pixelRatio=1;
 const events=new Map(),canvasEvents=new Map(),gpu={getExtension:()=>null,getParameter:()=>'',RENDERER:1,VERSION:2};
 const renderer={info:{render:{calls:0}},getContext:()=>gpu,getPixelRatio:()=>pixelRatio,setDrawingBufferSize(w,h,ratio){pixelRatio=ratio;context.canvas.width=Math.floor(w*ratio);context.canvas.height=Math.floor(h*ratio);},shadowMap:{
  render(){renderer.info.render.calls+=7;return 'original';}
 }};
 const shapes=['cube','ceramicBody','ceramicHeroCape','ceramicHead','ceramicHat','rookBody','rookLip','rookTop','cone','ball'];
 const context=createContext({
  developmentDiagnostics:false,window:{devicePixelRatio:1},performance:{now(){reads++;return now;}},console,renderer,rendererLoss:null,rescueTrace:null,AbortController,
  ...Object.fromEntries(shapes.map(shape=>[shape,{id:shape}])),
  usedPools:new Map(),dynamicPools:new Map(),paintedSpherePools:new Map(),innerWidth:900,innerHeight:600,devicePixelRatio:1,
  canvas:{width:900,height:600,clientWidth:900,clientHeight:600,
   addEventListener(type,fn){canvasEvents.set(type,fn);},removeEventListener(type){canvasEvents.delete(type);}},sun:{shadow:{
   mapSize:{x:2048,y:2048,set(x,y){this.x=x;this.y=y;}},camera:{left:-17.5,right:17.5,top:17.5,bottom:-17.5,near:.5,far:65}}},
  cameraRig:{x:0,z:0,yaw:.7,span:16.6},cameraFollow:{active:false},selected:0,selectedSquadIds:new Set([0]),
  document:{hidden:false,addEventListener(type,fn){events.set(type,fn);},removeEventListener(type){events.delete(type);}},
  navigator:{userAgent:'Test Browser',platform:'Test OS'},THREE:{REVISION:'180'},BUILD_MODE:'solo',
  BENCHMARK_BUILD:{commit:'1234567890abcdef1234567890abcdef12345678',dirty:false},
  net:{mode:'solo',slot:0,members:[],rttMs:null,moveAckMs:null},shadowsEnabled:true,selectiveShadowReceiversEnabled:true,terrainBatchingEnabled:true,figureSilhouetteInstancingEnabled:true,MAX_SLOTS:4,
  state:{phase:'combat',time:1,speed:1,run:{id:'first',encounterIndex:0},wave:1,
   players:[0],squads:[{owner:0,id:0,archetype:'regiment',type:'vanguard',cost:1,level:0,alive:true,soldiers:5},
    {owner:0,id:1,archetype:'regiment',type:'vanguard',cost:0,level:0,alive:true,soldiers:5}],
   enemies:Array.from({length:4},()=>({hp:10})),queue:[]},
  updateShadowToggle(){renderer.shadowMap.enabled=context.shadowsEnabled;},battlefieldRecoveryPaused:()=>false,
  W:19,H:15,blocked:(x,z)=>x<0||x>=19||z<0||z>=15,
  clamp:(x,min,max)=>Math.min(Math.max(min,x),max),
  updateViewerFocusInput(){},resetViewerFocusInput(){},admitFocusSnapshot:packet=>packet,
 });
 const run=source=>runInContext(source,context);
 run('function runLocalMutation'+mutationSource+'\nconst RENDER_RESOLUTIONS='+resolutionSource+'\n'+captureSource+'\n'+scenarioSource+'\n'+shadowMeshSource);
 return {context,run,renderer,events,canvasEvents,setTime:value=>{now=value;},reads:()=>reads};
}

test('callback statistics use wall duration and bounded numeric percentiles',()=>{
 const {run}=harness();
 const report=plain(run(`
  const series=new BenchmarkEvents(100,4,50);
  for(const t of [99,100,110,130,160,200,240,270])series.record(t);
  series.report(300);
 `));
 assert.equal(report.events,7);
 assert.equal(report.hz,35);
 assert.equal(report.intervalSamples,6);
 assert.equal(report.storedIntervals,4);
 assert.deepEqual(report.intervalMs,{median:25,p95:40,p99:40});
 assert.deepEqual(report.windows.map(w=>w.events),[3,1,2,1]);
 assert.equal(report.windows[2].storedIntervals,1);
 assert.deepEqual(plain(run('new BenchmarkEvents(0,4).report(10).intervalMs')),{median:null,p95:null,p99:null});
 assert.equal(run('new BenchmarkEvents(.245,4,30000).report(.245+300000).windows.length'),10);
});

test('the render budget, delta clamp and disabled clock reads are reflected in the HUD',()=>{
 const h=harness(),{run,context}=h;
 let draws=0,sim=0;
 Object.assign(context,{developmentDiagnostics:true,lastTime:0,dirty:false,stepCameraFollow(){},update(dt){sim+=dt;},
  render(){draws++;},lastShadowCasterCount:0,$:()=>({}),
  toastEl:{classList:{contains:()=>false}},requestAnimationFrame(){}});
 run(loopSource);
 for(let i=1;i<=144;i++){h.setTime(i*1000/144);run('frame(performance.now())');}
 assert.equal(draws,60);
 assert.equal(h.reads(),144*3+60*2);
 assert.deepEqual(plain(run('({callbacks:frameMetrics.last.callbackFps,renders:frameMetrics.last.renderFps})')),{callbacks:144,renders:60});
 assert.equal(run('frameMetrics.last.receiverPolicy'),'selective');
 context.shadowsEnabled=false;
 h.setTime(2000);run('frame(2000)');
 assert.ok(Math.abs(sim-1.06)<1e-8);
 assert.equal(run('benchmarkCapture'),null);
 assert.equal(run('frameMetrics.last.receiverPolicy'),'off');
});

function replayScheduler(mode='host'){
 const {run,context,setTime}=harness();
 const frames=[],snapshots=[],pings=[];
 let frame;
 Object.assign(context.net,{mode,lastSend:0,lastPing:0,pingSequence:0,hostPeer:'host'});
 Object.assign(context,{lastTime:0,dirty:false,lastShadowCasterCount:0,$:()=>({}),
  toastEl:{classList:{contains:()=>false}},
  update(dt,raw){frame.updates.push({dt,raw});},
  updateGuestPresentation(dt){frame.guestUpdates.push(dt);},
  stepCameraFollow(dt){frame.cameraUpdates.push(dt);},
  render(){frame.renders++;},
  requestAnimationFrame(){frame.scheduled++;},
  sendSnapshot(){snapshots.push(frame.ms);},
  p2pSend(type,message){pings.push([frame.ms,type,message.seq]);}
 });
 run(loopSource);
 return {frames,snapshots,pings,at(ms,enteredAt=ms){
  frame={ms,renders:0,scheduled:0,updates:[],guestUpdates:[],cameraUpdates:[]};
  frames.push(frame);
  setTime(enteredAt);
  run(`frame(${ms})`);
  return frame;
 }};
}

for(const hz of [60,75,90,120,144,165]){
 test(`a rounded ${hz} Hz callback stream uses the 60 Hz budget with bounded render intervals`,()=>{
  const {at,frames,snapshots}=replayScheduler();
  const seconds=4;
  for(let i=1;i<=seconds*hz;i++){
   const timestamp=Math.round(i*10000/hz)/10;
   at(timestamp,timestamp+(i%4)*.2);
  }
  const rendered=frames.flatMap((frame,i)=>frame.renders?[i]:[]);
  assert.equal(rendered.length,seconds*60);
  assert.equal(frames.filter(frame=>frame.renders===0).length,seconds*(hz-60));
  for(let i=1;i<rendered.length;i++){
   const callbacks=rendered[i]-rendered[i-1];
   assert.ok(callbacks===Math.floor(hz/60)||callbacks===Math.ceil(hz/60),
    `${callbacks} callbacks between renders at index ${i}`);
  }
  let expectedSend=0;
  const expectedSnapshots=[];
  for(const frame of frames){
   assert.equal(frame.scheduled,1);
   assert.ok(frame.renders<=1);
   assert.equal(frame.updates.length,1);
   assert.deepEqual(frame.cameraUpdates,[frame.updates[0].dt]);
   if(frame.ms-expectedSend>260){expectedSend=frame.ms;expectedSnapshots.push(frame.ms);}
  }
  assert.deepEqual(snapshots,expectedSnapshots);
  assert.ok(Math.abs(frames.reduce((sum,frame)=>sum+frame.updates[0].dt,0)-seconds)<1e-9);
 });
}

test('the render deadline tolerates jitter and drops overdue renders after a long gap',()=>{
 const {at,frames,pings}=replayScheduler('guest');
 const jitter=[-.47,.8,-.3,1.1,-.55,.15];
 for(let i=1;i<=180;i++)at(i*1000/60+jitter[i%jitter.length]);
 const draws=frames.reduce((count,frame)=>count+frame.renders,0);
 assert.ok(draws>=179&&draws<=180);
 assert.deepEqual(pings,[[frames.find(frame=>frame.ms>2100).ms,'ping',1]]);
 const resume=frames.at(-1).ms+250;
 const resumed=at(resume);
 assert.equal(resumed.renders,1);
 assert.deepEqual(resumed.guestUpdates,[.06]);
 assert.deepEqual(resumed.cameraUpdates,[.06]);
 assert.deepEqual(resumed.updates,[]);
 assert.equal(at(resume+1000/120).renders,0);
 assert.equal(at(resume+1000/60).renders,1);
 assert.ok(frames.every(frame=>frame.scheduled===1&&frame.guestUpdates.length===1));
});

test('callback supply below 60 Hz limits render cadence without skipping callbacks',()=>{
 const {at,frames}=replayScheduler();
 for(let i=1;i<=120;i++)at(i*1000/30);
 assert.equal(frames.length,120);
 for(const frame of frames){
  assert.equal(frame.renders,1);
  assert.equal(frame.updates.length,1);
  assert.equal(frame.scheduled,1);
 }
});

test('missed callbacks under CPU load never duplicate updates or cause a render backlog',()=>{
 const {at,frames}=replayScheduler();
 const refreshInterval=1000/120;
 const renderCosts=[4,19,41,4];
 const stages=renderCosts.map(()=>({callbacks:0,renders:0}));
 for(let slot=1;slot<=480;){
  const stage=Math.floor((slot-1)/120);
  const timestamp=slot*refreshInterval;
  const {renders}=at(timestamp,timestamp+1);
  const cost=2+renders*renderCosts[stage];
  stages[stage].callbacks++;
  stages[stage].renders+=renders;
  slot+=Math.ceil(cost/refreshInterval);
 }
 assert.equal(stages[0].renders,60);
 assert.ok(stages[1].renders>=37&&stages[1].renders<=41);
 assert.ok(stages[2].renders>=18&&stages[2].renders<=21);
 assert.ok(stages[3].renders>=58&&stages[3].renders<=61);
 for(const frame of frames){
  assert.equal(frame.updates.length,1);
  assert.ok(frame.renders<=1);
 }
 const elapsed=frames.reduce((sum,frame)=>sum+frame.updates[0].dt,0);
 assert.ok(Math.abs(elapsed-frames.at(-1).ms/1000)<1e-9);
});

test('enabled frame metrics count game submissions once and compare clamped progression',()=>{
 const h=harness(),{run,context}=h;
 Object.assign(context,{lastTime:0,dirty:false,stepCameraFollow(){},update(dt){context.state.time+=dt;},
  render(){},lastShadowCasterCount:0,$:()=>({}),toastEl:{classList:{contains:()=>false}},requestAnimationFrame(){}});
 run(loopSource+`
  benchmarkCapture=new BenchmarkCapture(0,200);
  benchmarkRun={};
  benchmarkTick=()=>benchmarkCapture;
 `);
 for(const t of [7,14,21,28,100]){h.setTime(t);run(`frame(${t})`);}
 const report=plain(run('benchmarkCapture.close(200)'));
 assert.equal(report.animationCallbacks.events,5);
 assert.equal(report.gameRenderSubmissions.events,2);
 assert.equal(report.cpuWallMs.authoritativeSimulation.samples,5);
 assert.equal(report.simulationProgress.expectedWallSec,.1);
 assert.equal(report.simulationProgress.clampedBudgetSec,.088);
 assert.equal(report.simulationProgress.frameAdvanceSec,.088);
});

test('pathfinding attributes simulations and each visual preview without nested double counts',()=>{
 const h=harness(),{run}=h;
 run(pathSource);
 const baseline=plain(run('pf({x:1,z:1},{x:3,z:2})'));
 assert.equal(h.reads(),0);
 assert.equal(baseline.length,2);
 assert.deepEqual(plain(run(`
  benchmarkCapture=new BenchmarkCapture(0,100);
  benchmarkCapture.pathScope='authoritativeSimulation';
  pf({x:1,z:1},{x:3,z:2},()=>{pf({x:1,z:1},{x:2,z:1});return true;});
  benchmarkCapture.pathScope=null;
  pf({x:1,z:1},{x:3,z:2},null,true,'enemyPreview');
  pf({x:1,z:1},{x:3,z:2},null,true,'guestIntendedPreview');
  pf({x:1,z:1},{x:3,z:2});
 `)),baseline);
 const {cpuWallMs}=plain(run('benchmarkCapture.close(100)'));
 for(const kind of ['authoritativeSimulation','enemyPreview','guestIntendedPreview','authoritativeCommand'])
  assert.equal(cpuWallMs['pathfinding.'+kind].samples,1);
 assert.equal(run('benchmarkCapture.pathDepth'),0);
});

test('shadow accounting excludes unused and invisible pooled meshes and restores the renderer hook',()=>{
 const {run,renderer}=harness(),original=renderer.shadowMap.render;
 const mesh=(visible,castShadow,receiver)=>({visible,castShadow,userData:{shadowReceiver:{visible:receiver}}});
 run('benchmarkCapture=new BenchmarkCapture(0,100)');
 assert.notEqual(renderer.shadowMap.render,original);
 assert.equal(renderer.shadowMap.render(),'original');
 assert.equal(run('benchmarkCapture.shadowDraws'),7);
 const h=harness();
 h.context.usedPools.set('cube|paint',2);
 h.context.dynamicPools.set('cube|paint',[mesh(true,true,true),mesh(false,true,true),mesh(true,true,true)]);
 h.context.usedPools.set('ceramicBody|white',1);
 h.context.dynamicPools.set('ceramicBody|white',[mesh(true,true,false)]);
 h.run('benchmarkCapture=new BenchmarkCapture(0,100);benchmarkCapture.countShadowMeshes()');
 const report=plain(h.run('benchmarkCapture.close(100)'));
 assert.equal(report.shadowsByShape.terrainBlock.casters.total,1);
 assert.equal(report.shadowsByShape.terrainBlock.receivers.total,1);
 assert.equal(report.renderer.activeShadowCasters.total,2);
 assert.equal(report.renderer.activeShadowReceiverOverlays.total,1);
 assert.equal(report.gpu.executionMs,null);
 run('benchmarkCapture.close(100)');
 assert.equal(renderer.shadowMap.render,original);
});

test('snapshot instrumentation leaves payload identity intact and distinguishes skipped sends and sizes',async()=>{
 const h=harness(),{run,context}=h;
 const packet={wireVersion:10,name:'é🐈',squads:[],players:[0,1]},sent=[];
 Object.assign(context,{packState:()=>packet});
 Object.assign(context.net,{mode:'host',peers:new Map([['guest',1]]),snapshotTransfers:new Map([['guest',new AbortController()]]),members:[0,1],channel:{},
  actions:{state:{send(value){sent.push(value);return Promise.resolve();}}}});
 run('function sendSnapshot(){'+networkSource+'\nbenchmarkCapture=new BenchmarkCapture(0,100);');
 run('sendSnapshot();cancelSnapshotTransfer("guest");sendSnapshot();');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(context.net.snapshotTransfers.size,0);
 assert.deepEqual(sent,[packet]);
 assert.equal(sent[0],packet);
 const {network,cpuWallMs}=plain(run('benchmarkCapture.close(100)'));
 assert.equal(network.sendAttempts,2);
 assert.equal(network.skipped.inFlight,1);
 assert.equal(network.sendInvocations,1);
 assert.equal(network.sentJsonCodeUnits.total,JSON.stringify(packet).length);
 assert.equal(network.transportBytes,null);
 assert.equal(cpuWallMs.hostSnapshotSerialization.samples,1);
});

test('matched plans alternate and Training placement sets fit the real map and range',()=>{
 const {run}=harness();
 const order=plain(run("benchmarkPlan(BENCHMARK_PRESETS.formal,'compare',true)"));
 assert.deepEqual(order.map(x=>[x.rep,x.shadows]),[[1,true],[1,false],[2,false],[2,true],[3,true],[3,false]]);
 for(const n of [4,9,19]){
  for(const active of [false,true]){
   const layout=plain(run(`benchmarkTrainingLayout(${n},${active})`));
   assert.equal(layout.allies.length,n);assert.equal(layout.enemies.length,10);
   assert.equal(new Set(layout.allies.map(x=>x.join())).size,n);
   for(const [x,z] of layout.allies){
    for(const d of [0,1]){
     const inRange=layout.enemies.some(([ex,ez])=>Math.hypot(ex-x-d,ez-z)<1.45);
     assert.equal(inRange,active);
    }
   }
  }
 }
});

test('warm-up, partial stop, explicit metadata and hook cleanup',()=>{
 const {run,setTime,renderer,context,events}=harness(),original=renderer.shadowMap.render;
 run("benchmarkStart({scenario:'route-preview',shadows:'off',manual:{displayHz:'120'}})");
 assert.equal(context.shadowsEnabled,false);
 assert.equal(events.size,1);
 setTime(9999);run('benchmarkTick(9999)');assert.equal(run('benchmarkCapture'),null);
 setTime(10000);run('benchmarkTick(10000)');
 assert.equal(run('benchmarkStatus().phase'),'capture');
 assert.notEqual(renderer.shadowMap.render,original);
 setTime(11000);run('benchmarkCapture.callbacks.record(11000)');
 setTime(12000);run("benchmarkFinishRun('stopped')");
 const report=JSON.parse(run('benchmarkJson()')),c=report.captures[0];
 assert.equal(report.sourceCommit,context.BENCHMARK_BUILD.commit);
 assert.equal(report.status,'stopped');
 assert.equal(c.durationMs,2000);
 assert.equal(c.environment.manual.displayHz,120);
 assert.equal(c.populationTrajectory[0].characterFigures,14);
 assert.equal(c.animationCallbacks.events,1);
 assert.equal(c.physicalPresentation,null);
 assert.equal(c.gpu.executionMs,null);
 assert.equal(context.shadowsEnabled,true);
 assert.equal(events.size,0);
 assert.equal(renderer.shadowMap.render,original);
});

test('capture ends at the configured wall boundary and returns an immutable case',()=>{
 const {run,setTime}=harness();
 run("benchmarkStart({scenario:'route-preview'})");
 setTime(10000);run('benchmarkTick(10000)');
 setTime(39999);run('benchmarkCapture.callbacks.record(39999)');
 setTime(40200);run('benchmarkTick(40200)');
 const rep=JSON.parse(run('benchmarkJson()'));
 assert.equal(rep.status,'complete');
 assert.equal(rep.captures[0].durationMs,30000);
 assert.equal(rep.captures[0].animationCallbacks.events,1);
 assert.equal(rep.captures[0].populationTrajectory.at(-1).offsetMs,30000);
 assert.equal(rep.captures[0].battleWindows[0].animationCallbacks,1);
 assert.equal(run('benchmarkCapture'),null);
});

test('normal battle windows retain wave-relative timing and exclude shop callbacks',()=>{
 const {run}=harness();
 const windows=plain(run(`
  benchmarkWaveStart={run:'first',encounter:0,wave:1,time:0,source:'authoritative'};
  benchmarkCapture=new BenchmarkCapture(0,100);
  benchmarkCapture.markBattle(10);benchmarkCapture.callbacks.record(10);benchmarkCapture.renders.record(11);
  state.time=1.5;state.phase='shop';benchmarkCapture.markBattle(30);
  benchmarkCapture.callbacks.record(35);benchmarkCapture.close(100).battleWindows;
 `));
 assert.deepEqual(windows,[{encounter:0,wave:1,startMs:10,endMs:30,startSimulationSec:1,endSimulationSec:1.5,
  startWaveSec:1,endWaveSec:1.5,waveOrigin:'authoritative',animationCallbacks:1,gameRenderSubmissions:1}]);
});

test('WebRTC counters include only matched channels and export aggregate bytes',async()=>{
 const h=harness(),{run,context}=h;
 Object.assign(context,{setTimeout,clearTimeout});
 const connection={async getStats(){
  return new Map(rows.map(row=>[row.id,row]));
 }};
 const channel=(id,bytesSent,bytesReceived)=>({id,type:'data-channel',bytesSent,bytesReceived});
 let rows=[channel('stable',100,50),channel('closed',80,56)];
 context.net.channel={getPeers:()=>({'local-test-peer':connection})};
 run('benchmarkCapture=new BenchmarkCapture(0,100)');
 await new Promise(resolve=>setImmediate(resolve));
 rows=[channel('stable',140,70),channel('new',15,10)];
 h.setTime(100);
 run('globalThis.transportCase=benchmarkCapture.close(100)');
 await new Promise(resolve=>setImmediate(resolve));
 const result=plain(run('transportCase.network'));
 assert.equal(result.transportStatus,'available');
 assert.deepEqual(result.transportBytes,{source:'RTCDataChannelStats, all application traffic',sent:40,received:20,
  matchedChannels:1,matchedPeers:1,channelsAtStart:2,channelsAtEnd:2,windowMs:100});
 assert.ok(!JSON.stringify(result).includes('local-test-peer'));
});

test('mesh diagnostics isolate active painted sphere casters and receiver overlays',()=>{
 const {run,context}=harness();
 const mesh=(withReceiver=true)=>({visible:true,castShadow:true,userData:withReceiver?{shadowReceiver:{visible:true}}:{}});
 const painted=mesh(),stale=mesh(),hidden=mesh(),environment=mesh(),head=mesh(false);
 hidden.visible=false;
 for(const [key,used,pool] of [['ball|robe|painted',2,[painted,hidden,stale]],['ball|beacon|l',1,[environment]],['ceramicHead|white|painted',1,[head]]]){
  context.usedPools.set(key,used);context.dynamicPools.set(key,pool);
 }
 context.paintedSpherePools.set('ball|robe|painted',context.dynamicPools.get('ball|robe|painted'));
 run("applyBenchmarkShadowMeshVariant('figure-sphere-casters-off');");
 assert.equal(painted.castShadow,false);
 assert.equal(painted.userData.shadowReceiver.visible,true);
 assert.equal(stale.castShadow,true);
 assert.equal(hidden.castShadow,true);
 assert.equal(environment.castShadow,true);
 assert.equal(head.castShadow,true);
 painted.castShadow=true;
 run("applyBenchmarkShadowMeshVariant('receiver-overlays-off');");
 assert.equal(painted.castShadow,true);
 assert.equal(painted.userData.shadowReceiver.visible,false);
 assert.equal(environment.userData.shadowReceiver.visible,false);
 assert.equal(hidden.userData.shadowReceiver.visible,true);
 assert.equal(stale.userData.shadowReceiver.visible,true);
});

test('diagnostic modes check one factor, export metadata and restore on completion or interrupted Training',()=>{
 for(const variant of ['shadow-map-half','framebuffer-75','figure-sphere-casters-off','receiver-overlays-off','figure-sphere-receivers-off']){
  const {run,context,setTime,renderer}=harness();
  let disposals=0;
  const shadow=context.sun.shadow,camera={...shadow.camera};
  const map=()=>({dispose(){disposals++;}});
  shadow.map=map();
  assert.throws(()=>run('benchmarkStart({scenario:"route-preview",renderVariant:'+JSON.stringify(variant)+'})'),/Training/);
  run('state.phase="menu";benchmarkPrepareTraining=()=>{state.phase="combat";state.training=true;return null;};');
  assert.throws(()=>run('benchmarkStart({scenario:"training-200-idle",shadows:"off",renderVariant:'+JSON.stringify(variant)+'})'),/shadows on/);
  run('benchmarkStart({scenario:"training-200-idle",renderVariant:'+JSON.stringify(variant)+'})');
  assert.equal(shadow.mapSize.x,variant==='shadow-map-half'?1024:2048);
  assert.equal(renderer.getPixelRatio(),variant==='framebuffer-75'?.75:1);
  assert.deepEqual(shadow.camera,camera);
  setTime(10000);run('benchmarkTick(10000)');
  assert.equal(run('benchmarkStatus().phase'),'capture');
  if(variant==='shadow-map-half')shadow.map=map();
  setTime(12000);
  if(variant==='framebuffer-75')run('state={...state,training:false};benchmarkTick(12000)');
  else run('benchmarkFinishRun("stopped")');
  assert.equal(renderer.getPixelRatio(),1);
  assert.equal(shadow.mapSize.x,2048);
  assert.equal(disposals,variant==='shadow-map-half'?2:0);
  assert.equal(run('activeShadowMeshVariant()'),'figure-sphere-receivers-off');
  const doc=JSON.parse(run('benchmarkJson()'));
  assert.equal(doc.renderingExperiment.id,variant);
  assert.equal(doc.captures[0].renderVariant,variant);
  assert.equal(doc.captures[0].shadowCondition,true);
  assert.equal(doc.status,variant==='framebuffer-75'?'diagnostic-scenario-ended':'stopped');
 }
});

test('selective receivers remove only live painted figure sphere overlays without changing casters',()=>{
 const {run,context}=harness();
 const mesh=(casts=true,visible=true)=>({visible,castShadow:casts,userData:{shadowReceiver:{visible:true}}});
 const sphere=mesh(),environment=mesh(),terrain=mesh(false),head=mesh(),hidden=mesh(true,false),stale=mesh();
 for(const [key,used,pool] of [['ball|figure|painted',2,[sphere,hidden,stale]],['ball|environment|l',1,[environment]],
  ['cube|terrain|l',1,[terrain]],['ceramicHead|figure|painted',1,[head]]]){
  context.usedPools.set(key,used);context.dynamicPools.set(key,pool);
 }
 context.paintedSpherePools.set('ball|figure|painted',context.dynamicPools.get('ball|figure|painted'));
 run("benchmarkCapture=new BenchmarkCapture(0,100);benchmarkCapture.countShadowMeshes();"+
  "applyBenchmarkShadowMeshVariant('figure-sphere-receivers-off');benchmarkCapture.countShadowMeshes();");
 assert.equal(sphere.userData.shadowReceiver.visible,false);
 for(const object of [environment,terrain,head,hidden,stale])assert.equal(object.userData.shadowReceiver.visible,true);
 assert.equal(sphere.castShadow,true);
 assert.equal(terrain.castShadow,false);
 const report=plain(run('benchmarkCapture.close(100)'));
 assert.equal(report.renderer.activeShadowCasters.min,3);
 assert.equal(report.renderer.activeShadowCasters.max,3);
 assert.equal(report.renderer.activeShadowReceiverOverlays.max,4);
 assert.equal(report.renderer.activeShadowReceiverOverlays.min,3);
 assert.equal(report.shadowsByShape.terrainBlock.receivers.min,1);
 assert.equal(report.renderer.activeFigureSphereReceiverOverlays.min,0);
});

test('selective diagnostic overrides local full mode and restores it on finish, interruption and render failure',()=>{
 for(const end of ['complete','page-hidden','context-lost','render-failed']){
  const h=harness(),{run,context,setTime,canvasEvents}=h;
  let scheduled=0;
  Object.assign(context,{lastTime:0,dirty:false,stepCameraFollow(){},update(){},render(){throw Error('fixture renderer failed');},
   lastShadowCasterCount:0,$:()=>({}),toastEl:{classList:{contains:()=>false}},requestAnimationFrame(){scheduled++;}});
  run(loopSource);
  context.selectiveShadowReceiversEnabled=false;
  run('state.phase="menu";benchmarkPrepareTraining=()=>{state.phase="combat";state.training=true;return null;};');
  run('benchmarkStart({scenario:"training-200-idle"});');
  assert.equal(run('activeShadowMeshVariant()'),null);
  run('benchmarkFinishRun("stopped");benchmarkStart({scenario:"training-200-idle",renderVariant:BENCHMARK_SELECTIVE_RECEIVERS});');
  assert.equal(run('activeShadowMeshVariant()'),'figure-sphere-receivers-off');
  setTime(10000);run('benchmarkTick(10000)');
  assert.ok(canvasEvents.has('webglcontextlost'));
  if(end==='complete'){setTime(40000);run('benchmarkTick(40000)');}
  else if(end==='page-hidden'){context.document.hidden=true;h.events.get('visibilitychange')();}
  else if(end==='context-lost')canvasEvents.get('webglcontextlost')();
  else {setTime(10100);assert.throws(()=>run('frame(10100)'),/fixture renderer failed/);assert.equal(scheduled,1);}
  assert.equal(run('activeShadowMeshVariant()'),null);
  assert.equal(run('benchmarkRun'),null);
  assert.ok(!canvasEvents.has('webglcontextlost'));
  const report=JSON.parse(run('benchmarkJson()'));
  assert.equal(report.renderingExperiment.baselineCommit,'2074db0669329cc3b978aff9c8833b903fb89f7f');
  assert.equal(report.status,['context-lost','render-failed'].includes(end)?'diagnostic-failed':end);
 }
});

test('OPT-02C local receiver policy defaults selective; benchmark reference is independent; rollback is immediate',()=>{
 const {run,context}=harness();
 assert.equal(run('activeShadowMeshVariant()'),'figure-sphere-receivers-off');
 context.selectiveShadowReceiversEnabled=false;
 assert.equal(run('activeShadowMeshVariant()'),null,'full shading is an immediate local rollback');
 context.selectiveShadowReceiversEnabled=true;
 context.shadowsEnabled=false;
 assert.equal(run('activeShadowMeshVariant()'),null,'shadows off does not add receiver work');
 context.shadowsEnabled=true;
 run('benchmarkRun={renderVariant:"reference"};');
 assert.equal(run('activeShadowMeshVariant()'),null,'Lab reference overrides production fast default');
 run('benchmarkRun.renderVariant=BENCHMARK_SELECTIVE_RECEIVERS;');
 assert.equal(run('activeShadowMeshVariant()'),'figure-sphere-receivers-off','Lab selective overrides production mode');
 context.selectiveShadowReceiversEnabled=false;
 assert.equal(run('activeShadowMeshVariant()'),'figure-sphere-receivers-off','production toggle does not invalidate Lab A/S');
 run('benchmarkRun=null;');
 assert.equal(run('activeShadowMeshVariant()'),null,'full mode resumes after Lab cleanup');
 context.selectiveShadowReceiversEnabled=true;
 assert.equal(run('activeShadowMeshVariant()'),'figure-sphere-receivers-off','normal rendering resumes local policy');
});

test('manual Reference cases allow a fresh room between repetitions and clean up on context loss',()=>{
 const {run,setTime,canvasEvents}=harness();
 run('benchmarkStart({scenario:"route-preview",preset:"formal"});');
 setTime(15000);run('benchmarkTick(15000)');
 assert.equal(run('benchmarkStatus().phase'),'capture');
 setTime(75000);run('benchmarkTick(75000)');
 assert.equal(run('benchmarkStatus().phase'),'between');
 run('state.phase="menu";net.session=2;benchmarkTick(75020)');
 assert.equal(run('benchmarkStatus().phase'),'between');
 run('state.phase="combat";state.run.id="fresh";benchmarkContinue()');
 setTime(90020);run('benchmarkTick(90020)');
 assert.equal(run('benchmarkStatus().phase'),'capture');
 canvasEvents.get('webglcontextlost')();
 assert.equal(run('benchmarkStatus().phase'),'render-failed');
 assert.equal(run('activeShadowMeshVariant()'),'figure-sphere-receivers-off');
 assert.equal(canvasEvents.has('webglcontextlost'),false);
 assert.deepEqual(JSON.parse(run('benchmarkJson()')).captures.map(capture=>capture.status),['complete','render-failed']);
});

test('Lab matches Fast and Full against either shadow condition and exports the resolved policies',()=>{
 for(const sphereMode of ['fast','full']){
  for(const shadows of ['on','off']){
   const {run,setTime}=harness();
   run('state.phase="menu";benchmarkPrepareTraining=()=>{state.phase="combat";state.training=true;return null;};');
   const options={scenario:'training-100-active',sphereMode,sphereReceivers:'selective',terrainMode:'pooled',shadows};
   run('benchmarkStart('+JSON.stringify(options)+')');
   assert.equal(run('activeSphereMode()'),sphereMode);
   setTime(10000);run('benchmarkTick(10000)');
   setTime(40000);run('benchmarkTick(40000)');
   const capture=JSON.parse(run('benchmarkJson()')).captures[0];
   assert.equal(capture.settings.terrainMode,'pooled');
   assert.equal(capture.settings.sphereMode,sphereMode);
   assert.equal(capture.settings.receiverPolicy,shadows==='on'?'selective':'off');
   assert.equal(capture.settings.shadows.enabled,shadows==='on');
  }
 }
});

test('Lab selects silhouette mode independently and keeps the local fallback after capture',()=>{
 const {run,setTime}=harness();
 run('state.phase="menu";benchmarkPrepareTraining=()=>{state.phase="combat";state.training=true;return null;};');
 run('figureSilhouetteInstancingEnabled=false;');
 assert.throws(()=>run('benchmarkStart({scenario:"training-50-idle",figureSilhouetteMode:"invalid"})'),/silhouette mode/);
 run('benchmarkStart({scenario:"training-50-idle",figureSilhouetteMode:"instanced",sphereMode:"full",sphereReceivers:"selective",terrainMode:"pooled",shadows:"off"});');
 assert.equal(run('activeFigureSilhouetteMode()'),'instanced');
 setTime(10000);run('benchmarkTick(10000)');
 setTime(40000);run('benchmarkTick(40000)');
 const {settings}=JSON.parse(run('benchmarkJson()')).captures[0];
 assert.deepEqual([settings.figureSilhouetteMode,settings.sphereMode,settings.terrainMode,settings.shadows.enabled,settings.receiverPolicy],
  ['instanced','full','pooled',false,'off']);
 assert.equal(run('activeFigureSilhouetteMode()'),'pooled');
});

test('explicit resolution overrides compose once with the legacy diagnostic and restore on failure',()=>{
 const {run,context,renderer,setTime,canvasEvents}=harness();
 context.window.devicePixelRatio=2;
 run('state.phase="menu";benchmarkPrepareTraining=()=>{state.phase="combat";state.training=true;return null;};renderResolutionPreference="performance";syncWebGLResolution();');
 assert.throws(()=>run('benchmarkStart({renderResolution:"constructor"});'),/valid render resolution/);
 run('benchmarkStart({shadows:"on",renderResolution:"balanced-high",renderVariant:"framebuffer-75"});');
 assert.equal(renderer.getPixelRatio(),1.4*.75);
 run('syncWebGLResolution();syncWebGLResolution();');
 assert.equal(renderer.getPixelRatio(),1.4*.75);
 setTime(10000);run('benchmarkTick(10000)');
 canvasEvents.get('webglcontextlost')();
 assert.equal(renderer.getPixelRatio(),1);
 assert.equal(run('renderResolutionPreference'),'performance');
 const {settings}=JSON.parse(run('benchmarkJson()')).captures[0];
 assert.equal(settings.renderResolution,'balanced-high');
 assert.equal(settings.renderPixelRatio,1.4*.75);
 assert.equal(settings.framebuffer.width,Math.floor(900*(1.4*.75)));
});

test('capture, hold and diagnostic cleanup failures leave independent restoration intact',()=>{
 const {run,context,renderer,setTime,events,canvasEvents}=harness();
 const logged=[];
 context.console={error:error=>logged.push(error)};
 run(`
  state.phase='menu';shadowsEnabled=false;renderResolutionPreference='balanced-high';
  benchmarkPrepareTraining=()=>{state.phase='combat';state.training=true;return null;};
  benchmarkStart({renderVariant:'shadow-map-half',renderResolution:'performance',shadows:'on'});
 `);
 setTime(10000);run('benchmarkTick(10000)');
 const shadowRender=run('benchmarkCapture.originalShadowRender');
 run(`
  const finishingRun=benchmarkRun;
  state.paused=true;finishingRun.held=state;
  const $=()=>({click(){throw Error('hold failure');}});
  let disconnected=false;
  benchmarkCapture.longObservers.push({type:'longtask',stat:new BenchmarkStats(),accept(){},observer:{
   takeRecords(){throw Error('observer records failure');},disconnect(){disconnected=true;}
  }});
  benchmarkCheckConditions=()=>{throw Error('conditions failure');};
  benchmarkCapture.gpu.close=()=>{throw Error('GPU close failure');};
  sun.shadow.map={dispose(){throw Error('shadow target disposal failure');}};
  benchmarkFinishRun('stopped');
 `);
 const report=JSON.parse(run('benchmarkJson()'));
 assert.equal(report.status,'cleanup-failed');
 assert.ok(report.endedUtc);
 assert.equal(report.captures.length,0);
 assert.deepEqual(report.cleanupErrors,[
  'Check final capture conditions: conditions failure',
  'Finalize capture: Close GPU timing: GPU close failure · Read longtask observer: observer records failure',
  'Release benchmark hold: hold failure',
  'Restore shadow-map diagnostic: shadow target disposal failure'
 ]);
 assert.equal(renderer.getPixelRatio(),1.4);
 assert.equal(context.shadowsEnabled,false);
 assert.equal(context.sun.shadow.mapSize.x,2048);
 assert.equal(context.sun.shadow.map,null);
 assert.equal(renderer.shadowMap.render,shadowRender);
 assert.equal(run('disconnected'),true);
 assert.equal(run('finishingRun.held'),null);
 assert.equal(run('benchmarkRun'),null);
 assert.equal(run('benchmarkCapture'),null);
 assert.equal(events.size+canvasEvents.size,0);
 assert.equal(logged.length,1);
 assert.equal(logged[0].errors.length,4);
});

test('a final capture observation failure still closes the capture and terminates the run',()=>{
 const {run,context,setTime}=harness();
 context.console={error(){}};
 run(`
  state.phase='menu';benchmarkPrepareTraining=()=>{state.phase='combat';state.training=true;return null;};
  benchmarkStart({renderResolution:'performance'});
 `);
 setTime(10000);run('benchmarkTick(10000)');
 run("benchmarkCapture.observe=()=>{throw Error('population failure');};");
 setTime(40000);run('benchmarkTick(40000)');
 const doc=JSON.parse(run('benchmarkJson()'));
 assert.equal(doc.status,'cleanup-failed');
 assert.deepEqual(doc.cleanupErrors,['Record final population: population failure']);
 assert.ok(doc.endedUtc);
 assert.equal(doc.captures.length,1);
 assert.equal(run('benchmarkStatus().phase'),'cleanup-failed');
});

test('NAV-01-P01 A/B/C navigation comparison plans stay bounded and restore Config C on completion or stop',()=>{
 const {run,context,setTime}=harness();
 context.navOptimizationEnabled=true;
 context.navOccupancyEnabled=true;
 let tickRecording=false,invalidations=0,restoredDefaultMap=0;
 context.resetNavTelemetry=rec=>{tickRecording=!!rec;};
 context.getNavTelemetry=()=>({expandedNodes:120,cacheHits:8,cacheMisses:12,sharedGoalHits:2,controlledRepaths:3,occupancyQueries:45,occupancyQueryMs:1.2,occupancyTickMs:[.1,.2,.3]});
 context.invalidateNavigationCache=()=>{invalidations++;};
 context.restoreDefaultStageMap=()=>{restoredDefaultMap++;};
 const quickAbc=plain(run("benchmarkPlan(BENCHMARK_PRESETS.quick,'on',true,'compare-abc')"));
 assert.deepEqual(quickAbc.map(x=>[x.rep,x.navConfig,x.shadows]),[[1,'A',true],[1,'B',true],[1,'C',true]]);
 const formalAbc=plain(run("benchmarkPlan(BENCHMARK_PRESETS.formal,'off',true,'compare-abc')"));
 assert.deepEqual(formalAbc.map(x=>[x.rep,x.navConfig,x.shadows]),[
  [1,'A',false],[1,'B',false],[1,'C',false],
  [2,'C',false],[2,'B',false],[2,'A',false]
 ]);
 assert.throws(()=>run("benchmarkStart({scenario:'route-preview',shadows:'compare',navigationMode:'compare-abc'})"),/fixed shadow condition/);
 assert.throws(()=>run("benchmarkStart({scenario:'route-preview',navigationMode:'invalid'})"),/navigation comparison mode/);
 run("benchmarkStart({scenario:'route-preview',shadows:'on',navigationMode:'compare-abc'})");
 assert.equal(context.navOptimizationEnabled,false);
 assert.equal(context.navOccupancyEnabled,false);
 setTime(10000);run('benchmarkTick(10000)');
 assert.equal(tickRecording,true);
 setTime(12000);run("benchmarkCapture.sampleActivity();benchmarkFinishRun('stopped')");
 assert.equal(context.navOptimizationEnabled,true);
 assert.equal(context.navOccupancyEnabled,true);
 assert.equal(tickRecording,false);
 assert.ok(invalidations>=2);
 const doc=JSON.parse(run('benchmarkJson()'));
 assert.equal(doc.navigationExperiment.mode,'compare-abc');
 assert.equal(doc.captures[0].navigationConfig,'A');
 assert.equal(doc.captures[0].navigation.config,'A');
 assert.equal(doc.captures[0].navigation.occupancy.repaths,3);
 assert.equal(doc.captures[0].navigation.activity.samples,1);
 assert.equal(restoredDefaultMap,0);
});

