import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createContext,runInContext} from 'node:vm';

// Feed the actual frame loop to a deterministic callback/work model.
// Busy work can consume display slots. This is not a browser or GPU benchmark.
const refreshRates=[60,75,90,120,144];
const modes={light:{renderMs:3},heavy:{renderMs:16.5},irregular:{renderMs:3,jitter:true,stall:true}};
const warmupMs=1000,windowMs=10000;
const jitterMs=[0,.18,-.17,.24,-.14];

function measure(source,hz,{renderMs,jitter,stall}){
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
 let startSim=0,started=false;
 for(let i=1;i<=hz*11;i++){
  const t=i*1000/hz+(jitter?jitterMs[i%jitterMs.length]:0);
  if(t>=warmupMs&&!started){startSim=state.time;started=true;}
  if(t<busyUntil||(stall&&t>=4600&&t<4710))continue;
  now=t;callback(t);callbacks.push(t);busyUntil=now;
 }
 const inWindow=t=>t>warmupMs&&t<=warmupMs+windowMs;
 const draws=submissions.filter(inWindow);
 const intervals=draws.slice(1).map((t,i)=>t-draws[i]).sort((a,b)=>a-b);
 return {callbackHz:callbacks.filter(inWindow).length/10,renderHz:draws.length/10,
  p95RenderMs:intervals[Math.ceil(intervals.length*.95)-1],maxRenderMs:intervals.at(-1),
  modeledRenderWorkMsPerSecond:draws.length*renderMs/10,simulationAdvanceSec:state.time-startSim};
}

const roots=process.argv.slice(2);
if(!roots.length)throw Error('Provide at least one built or source checkout directory.');
for(const root of roots){
 const boot=readFileSync(resolve(root,'src/engine/08_game_loop_and_boot.part'),'utf8');
 const source=boot.slice(0,boot.indexOf('window.__VEILWARDS_DEV__='));
 const cases=Object.fromEntries(Object.entries(modes).map(([name,mode])=>
  [name,Object.fromEntries(refreshRates.map(hz=>[hz,measure(source,hz,mode)]))]));
 console.log(JSON.stringify({checkout:resolve(root),cases}));
}
