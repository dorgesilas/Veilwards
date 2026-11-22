import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Script} from 'node:vm';

// Replay the actual frame loop, charging CPU work against later display slots.
// GPU execution and presentation are outside this model.
export const refreshRates=[60,62,63,72,75,80,84,85,89,90,91.1,92,94,95,100,120,144,168,180,184,185,200,240];
export const costs={light:3,intermediate:11,heavy:16.5};
export const steady=hz=>()=>1000/hz;
export const periodic=(hz,offsets,phase=0)=>i=>1000/hz+offsets[(i+phase)%offsets.length];
export const sine=(hz,amplitude,period,phase=0)=>i=>1000/hz+amplitude*Math.sin(2*Math.PI*(i+phase)/period);
export const issueTrace=phase=>sine(91.1,.26,64,phase);
const epsilon=1e-7;

export function loadFrame(root){
 const boot=readFileSync(resolve(root,'src/engine/08_game_loop_and_boot.part'),'utf8');
 const source=boot.slice(0,boot.indexOf('window.__VEILWARDS_DEV__='));
 // Each call gets fresh frame state. Reuse the compiled engine across traces.
 return new Script(`({state,net,renderer,performance,update,stepCameraFollow,render,$,toastEl,
  activeShadowMeshVariant,requestAnimationFrame,lastShadowCasterCount,shadowsEnabled,
  BENCHMARK_SELECTIVE_RECEIVERS})=>{
   let lastTime=0,dirty=false;
   const benchmarkRun=null;
   ${source}
   return t=>{frame(t);return typeof renderDivisor==='number'?renderDivisor:null;};
  }`).runInNewContext();
}

export function replay(loop,interval,{duration=12000,renderMs=3,stall=null}={}){
 let now=0,busyUntil=0,t=0;
 const callbacks=[],submissions=[],transitions=[];
 const state={phase:'combat',time:0,speed:1,squads:[],enemies:[],aiOwners:[]};
 let divisor=null;
 const step=loop({
  state,net:{mode:'solo'},
  renderer:{info:{render:{calls:0}}},lastShadowCasterCount:0,shadowsEnabled:true,
  BENCHMARK_SELECTIVE_RECEIVERS:'figure-sphere-receivers-off',
  performance:{now:()=>now},activeShadowMeshVariant:()=>null,$:()=>({}),
  toastEl:{classList:{contains:()=>false}},requestAnimationFrame(){},
  update(dt){state.time+=dt;now+=.8;},stepCameraFollow(){},
  render(){submissions.push({t,callback:callbacks.length-1});now+=renderMs;},
 });
 for(let i=0;(t+=interval(i,t))<=duration+epsilon;i++){
  if(t+epsilon<busyUntil||(stall&&t>=stall[0]&&t<stall[1]))continue;
  now=t;callbacks.push(t);
  const next=step(t);
  if(divisor!==null&&divisor!==next)transitions.push({t,from:divisor,to:next});
  divisor=next;busyUntil=now;
 }
 return {callbacks,submissions,transitions,divisor,simulationAdvanceSec:state.time};
}

function perSecondPeak(times){
 let first=0,peak=0;
 for(let i=0;i<times.length;i++){
  while(times[i]-times[first]>=1000-epsilon)first++;
  peak=Math.max(peak,i-first+1);
 }
 return peak;
}

export function summarize(result,{start=0,end=12000,renderMs=3}={}){
 const inside=t=>t>start+epsilon&&t<=end+epsilon;
 const samples=result.submissions.filter(({t})=>inside(t));
 const intervals=[],strideChanges=[];
 let previousStride;
 for(let i=1;i<samples.length;i++){
  const previous=samples[i-1],current=samples[i];
  intervals.push(current.t-previous.t);
  const stride=current.callback-previous.callback;
  if(previousStride!==undefined&&stride!==previousStride)strideChanges.push(current.t);
  previousStride=stride;
 }
 intervals.sort((a,b)=>a-b);
 const percentile=p=>intervals[Math.ceil(intervals.length*p)-1]??null;
 const transitions=result.transitions.filter(({t})=>inside(t));
 const seconds=(end-start)/1000;
 return {callbackHz:result.callbacks.filter(inside).length/seconds,renderHz:samples.length/seconds,
  median:percentile(.5),p95:percentile(.95),p99:percentile(.99),max:intervals.at(-1)??null,
  divisorChanges:transitions.length,divisorChangesPerSecond:transitions.length/seconds,
  peakDivisorChangesPerSecond:perSecondPeak(transitions.map(({t})=>t)),
  peakStrideChangesPerSecond:perSecondPeak(strideChanges),peakSubmissionsPerSecond:perSecondPeak(samples.map(({t})=>t)),
  modeledRenderMsPerSecond:samples.length*renderMs/seconds};
}

export function* sinusoidalMatrix(){
 for(const hz of [89,90,91.1,92,93,94,95]){
  for(const amplitude of [.1,.26,.55,1.2]){
   for(const period of [8,32,64,128,256]){
    for(let phase=0;phase<period;phase++)yield {hz,amplitude,period,phase,interval:sine(hz,amplitude,period,phase)};
   }
  }
 }
}

export const variableTraces={
 alternating94:periodic(94,[-.15,.15]),
 repeating94:periodic(94,[-.18,.09,.09]),
 transitions94to95:(_i,t)=>1000/(Math.floor(t/1000)%2?95:94),
 vrrNearBoundary:i=>[8.4,12.8,9.4,11.8,10.4][i%5],
 vrrWide:i=>[8.3,11.5,15.9,16.1,21.2,8.7,13.1,18.4,10.1][i%9],
 near16:periodic(62.5,[-.37,.37,.12,-.12]),
 step75to120to75:(_i,t)=>1000/(t<3000||t>=7000?75:120),
 ramp75to120to75:(_i,t)=>1000/(75+45*Math.max(0,1-Math.abs(t-6000)/3000)),
};

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const roots=process.argv.slice(2);
 if(!roots.length)throw Error('Provide at least one source checkout directory.');
 for(const root of roots){
  const loop=loadFrame(root),duration=13000;
  const measure=(interval,renderMs,stall=null)=>summarize(replay(loop,interval,{duration,renderMs,stall}),{start:1000,end:duration,renderMs});
  const fixed=Object.fromEntries(Object.entries(costs).map(([name,renderMs])=>
   [name,Object.fromEntries(refreshRates.map(hz=>[hz,measure(steady(hz),renderMs)]))]));
  const variable=Object.fromEntries(Object.entries(variableTraces).map(([name,interval])=>[name,measure(interval,3)]));
  variable.vrrWithStall=measure(variableTraces.vrrWide,3,[4600,4710]);
  const issue=Array.from({length:64},(_,phase)=>summarize(replay(loop,issueTrace(phase))));
  const adaptation=replay(loop,variableTraces.step75to120to75).transitions;
  console.log(JSON.stringify({checkout:resolve(root),fixed,variable,issue,adaptation}));
 }
}
