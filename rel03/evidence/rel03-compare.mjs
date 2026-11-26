// Usage: node rel03-compare.mjs BASELINE_CHECKOUT CANDIDATE_CHECKOUT
// Build both checkouts with python3 build.py before running the comparison.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {createContext,runInContext} from 'node:vm';
import {performance as clock} from 'node:perf_hooks';

const [baseline,candidate]=process.argv.slice(2);
if(!baseline||!candidate)throw Error('Provide baseline and candidate checkouts.');
const roots=[baseline,candidate];
const median=values=>{
 const sorted=[...values].sort((a,b)=>a-b),middle=Math.floor(sorted.length/2);
 return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2;
};
const summary=values=>({median:median(values),min:Math.min(...values),max:Math.max(...values)});

const loopFile='src/engine/08_game_loop_and_boot.part';
const loops=await Promise.all(roots.map(root=>readFile(join(root,loopFile),'utf8')));
function replayHarness(source,role){
 const ctx=createContext({role});
 const loop=source.slice(0,source.indexOf('window.__VEILWARDS_DEV__='));
 return runInContext(`
  let now=0,lastTime=0,dirty=false,toastTimeout=0;
  let updates=0,renders=0,queued=0,sends=0,pings=0,cameras=0,huds=0;
  const benchmarkRun=null,net={mode:role,lastSend:0,lastPing:0,hostPeer:'host',pingSequence:0};
  const state={time:0,phase:'combat',squads:[],enemies:[]};
  const performance={now:()=>now},renderer={info:{render:{calls:100}}};
  const lastShadowCasterCount=1,shadowsEnabled=true,BENCHMARK_SELECTIVE_RECEIVERS='selective';
  const label={},$=()=>label,activeShadowMeshVariant=()=>BENCHMARK_SELECTIVE_RECEIVERS;
  const toastEl={classList:{contains:()=>false}};
  function update(dt){updates++;state.time+=dt;dirty=true;}
  const updateGuestPresentation=update;
  function stepCameraFollow(){cameras++;}
  function render(){renders++;}
  function requestAnimationFrame(){queued++;}
  function syncHUD(){huds++;}
  function sendSnapshot(){sends++;}
  function p2pSend(){pings++;}
  `+loop+`
  (hz,count)=>{
   for(let i=0;i<count;i++){now+=1000/hz;frame(now);}
   return {time:state.time,updates,renders,queued,sends,pings,cameras,huds};
  };
 `,ctx);
}
const replay=[];
for(const hz of [30,60,75,90,120,144,165]){
 for(const role of ['host','guest']){
  const [first,second]=loops.map(loop=>replayHarness(loop,role)(hz,hz*4));
  assert.deepEqual(JSON.stringify(first),JSON.stringify(second));
  replay.push({hz,role,...first});
 }
}
const boundary=[[],[]];
for(let pair=0;pair<8;pair++){
 for(const index of pair%2?[1,0]:[0,1]){
  const run=replayHarness(loops[index],'host');
  run(120,40000);
  const count=300000,start=clock.now();
  run(120,count);
  boundary[index].push((clock.now()-start)*1000/count);
 }
}

const require=createRequire(import.meta.url),{chromium}=require('playwright-core');
const three=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
const build='dist/Veilwards_opt-02c_Solo.html';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const url='http://rel02-compare.test/';
const end=/((?:requestAnimationFrame\(frame\)|scheduleFrame\(\));\n\}\)\(\);)/;
function instrument(html){
 assert.match(html,end);
 return html.replace(end,`
  window.relCompare={
   setup(workload){
    if(workload.startsWith('training-')){
     benchmarkPrepareTraining(BENCHMARK_SCENARIOS[workload+'-active']);
    }else{
     startDraft([0],benchmarkDraftRandom());draftPick(0,'hero');setSelected(0);
     for(const [x,z] of [[4,4],[7,3],[9,5],[13,7],[11,11],[6,10]])
      spawn({kind:'wisp',side:0,position:{x,z}});
    }
   },
   phases(count){
    const clock=performance.now;
    const phases={scenePreparation:[],threeSubmission:[]};
    const capture={
     add(key,value){phases[key]?.push(value);},countShadowMeshes(){},stat(){},
     gpu:{begin(){},end(){}},shadowPassHook:false
    };
    try{
     performance.now=window.realtime;
     for(let n=0;n<count;n++)render(capture);
    }finally{performance.now=clock;}
    return phases;
   },
   output(){
    const gl=renderer.getContext(),color=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,color);
    let hash=2166136261;
    for(const byte of color)hash=Math.imul(hash^byte,16777619);
    return {hash:hash>>>0,state:JSON.stringify(state),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,gl:gl.getError(),
     population:[state.squads.length,state.enemies.length],time:state.time,
     geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
     caches:[materialCache.size,paintedVertexMaterialCache.size,paintedUnitGeometryCache.size],
     pools:[...dynamicPools.values()].reduce((n,pool)=>n+pool.length,0),
     instances:[figureSphereBatches.size,figureSphereInstanceCapacity,figureSilhouetteBatches.size,figureSilhouetteFrame.capacity,ordinaryTerrainFrame.capacity]};
   }
  };
  $1`);
}
const pages=[];
const samples=[];
try{
 const html=await Promise.all(roots.map(root=>readFile(join(root,build),'utf8').then(instrument)));
 for(const workload of ['ordinary','training-100','training-200']){
  pages.length=0;
  for(const source of html){
   const page=await browser.newPage({viewport:{width:480,height:270}});
   pages.push(page);
   await page.route(url,r=>r.fulfill({contentType:'text/html',body:source}));
   await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async r=>{
    const module=new URL(r.request().url()).pathname.split('/').at(-1);
    await r.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(join(three,module))});
   });
   await page.addInitScript(()=>{
    const nativeNow=window.realtime=performance.now.bind(performance);
    let now=0,seed=593548;
    const queue=[];
    performance.now=()=>now;
    Date.now=()=>1_700_000_000_000;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
    requestAnimationFrame=callback=>queue.push(callback);
    window.relBlock=count=>{
     const start=nativeNow();
     for(let i=0;i<count;i++){
      if(queue.length!==1)throw Error('Frame queue is not singular');
      now+=1000/60;
      queue.shift()(now);
     }
     return (nativeNow()-start)/count;
    };
   });
   await page.goto(url);
   await page.waitForFunction(()=>!!window.relCompare,null,{polling:50,timeout:15000});
   await page.evaluate(workload=>{relCompare.setup(workload);relBlock(8);},workload);
  }
  const times=[[],[]];
  for(let pair=0;pair<4;pair++){
   for(const index of pair%2?[1,0]:[0,1])
    times[index].push(await pages[index].evaluate(()=>relBlock(8)));
  }
  const checkpoints=await Promise.all(pages.map(page=>page.evaluate(()=>{relBlock(1);return relCompare.output();})));
  assert.deepEqual(checkpoints[0],checkpoints[1],workload);
  const {state,gl,...checkpoint}=checkpoints[0];
  assert.equal(gl,0);
  const phases=[{scenePreparation:[],threeSubmission:[]},{scenePreparation:[],threeSubmission:[]}];
  for(let pair=0;pair<4;pair++){
   for(const index of pair%2?[1,0]:[0,1]){
    const sample=await pages[index].evaluate(()=>relCompare.phases(4));
    for(const [name,values] of Object.entries(sample))phases[index][name].push(...values);
   }
  }
  const phaseMs=phases.map(phase=>Object.fromEntries(Object.entries(phase).map(([name,values])=>[name,summary(values)])));
  samples.push({workload,phaseMs,phaseSamples:phases,source:'CPU elapsed across browser callback blocks',msPerCallback:times.map(summary),blocks:times,checkpoint});
  await Promise.all(pages.map(page=>page.close()));
 }
}finally{await browser.close();}
console.log(JSON.stringify({baseline,candidate,replay,schedulerBoundaryUsPerCallback:boundary.map(summary),
 boundaryPairsUs:boundary,softwareChromium:samples},null,2));
