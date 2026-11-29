// Usage: node rel04-scheduler.mjs BASELINE_CHECKOUT CANDIDATE_CHECKOUT
// Build both checkouts with python3 build.py before running the comparison.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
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

console.log(JSON.stringify({replay,schedulerUs:boundary.map(summary)},null,2));
