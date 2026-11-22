import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createContext,runInContext} from 'node:vm';

// Feed the actual frame loop to a deterministic callback/work model.
// Busy work can consume display slots. This is not a browser or GPU benchmark.
const refreshRates=[60,75,90,94,95,100,120,144,180,240];
const costs={light:3,intermediate:11,heavy:16.5};
const warmupMs=1000,windowMs=12000;
const endMs=warmupMs+windowMs;

function* slots(interval){
 for(let i=0,t=0;(t+=interval(i,t))<=endMs+1e-7;i++)yield t;
}

function summarize(times){
 const samples=times.filter(t=>t>warmupMs+1e-7&&t<=endMs+1e-7);
 const intervals=samples.slice(1).map((t,i)=>t-samples[i]).sort((a,b)=>a-b);
 const percentile=p=>intervals[Math.ceil(intervals.length*p)-1];
 return {events:samples.length,hz:samples.length*1000/windowMs,median:percentile(.5),
  p95:percentile(.95),p99:percentile(.99),max:intervals.at(-1)};
}

function measure(source,interval,renderMs,stall=false){
 let now=0,busyUntil=0;
 const callbacks=[],submissions=[],state={phase:'combat',time:0,speed:1,squads:[],enemies:[],aiOwners:[]};
 const context=createContext({
  lastTime:0,benchmarkRun:null,state,net:{mode:'solo'},dirty:false,
  renderer:{info:{render:{calls:0}}},lastShadowCasterCount:0,shadowsEnabled:true,
  BENCHMARK_SELECTIVE_RECEIVERS:'figure-sphere-receivers-off',
  performance:{now:()=>now},activeShadowMeshVariant:()=>null,$:()=>({}),
  toastEl:{classList:{contains:()=>false}},requestAnimationFrame(){},
  update(dt){state.time+=dt;now+=.8;},stepCameraFollow(){},
  render(){submissions.push(now-.8);now+=renderMs;},
 });
 const callback=runInContext(source+'\nframe',context);
 let startSim=0;
 for(const t of slots(interval)){
  if(t<busyUntil||(stall&&t>=4600&&t<4710))continue;
  now=t;callback(t);callbacks.push(t);busyUntil=now;
  if(t<=warmupMs+1e-7)startSim=state.time;
 }
 const renders=summarize(submissions);
 return {callbacks:summarize(callbacks),renders,modeledRenderWorkMsPerSecond:renders.hz*renderMs,
  simulationAdvanceSec:state.time-startSim};
}

const roots=process.argv.slice(2);
if(!roots.length)throw Error('Provide at least one built or source checkout directory.');
for(const root of roots){
 const boot=readFileSync(resolve(root,'src/engine/08_game_loop_and_boot.part'),'utf8');
 const source=boot.slice(0,boot.indexOf('window.__VEILWARDS_DEV__='));
 const periodic=(hz,offsets)=>i=>1000/hz+offsets[i%offsets.length];
 const irregular={
  alternating94:periodic(94,[-.15,.15]),
  repeating94:periodic(94,[-.18,.09,.09]),
  transitions94to95:(_i,t)=>1000/(Math.floor(t/1000)%2?95:94),
  vrrNearBoundary:i=>[8.4,12.8,9.4,11.8,10.4][i%5],
  vrrWideWithStall:(i,t)=>1000/(Math.floor(t/2000)%2?120:75)+[0,.2,-.2][i%3],
 };
 const fixed=Object.fromEntries(Object.entries(costs).map(([name,renderMs])=>
  [name,Object.fromEntries(refreshRates.map(hz=>[hz,measure(source,()=>1000/hz,renderMs)]))]));
 const variable=Object.fromEntries(Object.entries(irregular).map(([name,interval])=>
  [name,measure(source,interval,costs.light,name==='vrrWideWithStall')]));
 console.log(JSON.stringify({checkout:resolve(root),fixed,variable}));
}
