import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {costs,issueTrace,loadFrame,replay,refreshRates,sinusoidalMatrix,steady,summarize,variableTraces,periodic,sine} from '../tools/opt03a_scheduler_probe.mjs';

const loop=loadFrame(fileURLToPath(new URL('..',import.meta.url)));

function assertSubmissionBudget(result){
 const {callbacks,submissions}=result;
 let previous=-Infinity;
 for(const {t,callback} of submissions){
  assert.equal(t,callbacks[callback]);
  assert.ok(t-previous>=10-1e-7,'the 100 submissions/s transient ceiling requires 10 ms spacing');
  previous=t;
 }
}

test('all 64 phases of the independent 91.1 Hz trace stay at one render per pair',()=>{
 for(let phase=0;phase<64;phase++){
  const result=replay(loop,issueTrace(phase));
  assert.deepEqual(result.transitions,[],`phase ${phase}`);
  assert.deepEqual(result.submissions.map(({callback})=>callback),result.callbacks.map((_,i)=>i).filter(i=>i%2===0));
  assertSubmissionBudget(result);
 }
});

test('sinusoidal phase sweep prevents repeated divisor and callback-stride changes',t=>{
 let traces=0,peakStrideChanges=0;
 for(const {hz,amplitude,period,phase,interval} of sinusoidalMatrix()){
  const label=`${hz} Hz, ±${amplitude} ms, period ${period}, phase ${phase}`;
  for(const leadIn of [0,3000]){
   const end=leadIn+12000;
   const result=replay(loop,(i,t)=>t<leadIn?1000/75:interval(i),{duration:end});
   // A cold start can qualify once before correcting. Leaving a qualified 75 Hz mode
   // can trigger a single safety demotion. Recurring changes fail in either direction.
   const transitions=result.transitions.filter(({t})=>t>=leadIn);
   assert.ok(transitions.length<=(leadIn?1:2),label);
   const peak=summarize(result,{start:leadIn+3000,end}).peakStrideChangesPerSecond;
   assert.ok(peak<=2,label);
   peakStrideChanges=Math.max(peakStrideChanges,peak);traces++;
   assertSubmissionBudget(result);
  }
 }
 t.diagnostic(`${traces} cold and warmed traces. Peak settled stride changes in any second: ${peakStrideChanges}.`);
});

test('steady 60–240 Hz settles within budget with light, intermediate and heavy modeled work',()=>{
 for(const hz of refreshRates){
  for(const [workload,renderMs] of Object.entries(costs)){
   const result=replay(loop,steady(hz),{duration:15000,renderMs});
   const label=`${hz} Hz, ${workload}`;
   const settled=summarize(result,{start:6000,end:15000,renderMs});
   assert.equal(settled.divisorChanges,0,label);
   assert.equal(settled.peakStrideChangesPerSecond,0,label);
   assert.ok(settled.renderHz<=92.2,label);
   assert.ok(settled.p99-settled.median<1e-6,label);
   assert.ok(settled.peakSubmissionsPerSecond<=100,label);
   assert.ok(settled.modeledRenderMsPerSecond+settled.callbackHz*.8<=1000+1,label);
   assertSubmissionBudget(result);
  }
 }
 for(const hz of [60,75]){
  const result=replay(loop,steady(hz));
  assert.equal(summarize(result,{start:1000}).renderHz,hz);
 }
});

test('alternating, multi-phase, VRR-like and near-16 ms schedules do not repeatedly switch',()=>{
 const traces=[...Object.entries(variableTraces).filter(([name])=>!name.startsWith('step')&&!name.startsWith('ramp'))];
 for(const hz of [60,62.5,75,89,91.1,95,120,144,184,240]){
  for(const offsets of [[-.29,.29],[-.31,.13,.18],[.55,-.6,.23,-.18]]){
   for(let phase=0;phase<offsets.length;phase++)traces.push([`${hz} Hz phases ${offsets}, ${phase}`,periodic(hz,offsets,phase)]);
  }
 }
 for(const [label,interval] of traces){
  for(const renderMs of Object.values(costs)){
   const result=replay(loop,interval,{renderMs});
   assert.ok(result.transitions.length<=2,label);
   assertSubmissionBudget(result);
  }
 }
 for(const hz of [61.6,62.5,63.4]){
  const around16=periodic(hz,[-.45,.5,.3,-.35]);
  const result=replay(loop,(i,t)=>t<3000?1000/120:around16(i));
  assert.deepEqual(result.transitions.map(({to})=>to),[1]);
  assert.ok(result.transitions[0].t>=5500&&result.transitions[0].t<6100);
  assert.equal(summarize(result,{start:3000}).peakStrideChangesPerSecond,1);
 }
});

test('real rate changes adapt, short excursions do not promote, and a stall renders immediately',()=>{
 const stepped=replay(loop,variableTraces.step75to120to75);
 const [bootstrap,slowDown,speedUp]=stepped.transitions;
 assert.equal(stepped.transitions.length,3);
 assert.deepEqual([bootstrap.to,slowDown.to,speedUp.to],[1,2,1]);
 assert.ok(slowDown.t>=3000&&slowDown.t<3600);
 assert.ok(speedUp.t>=9500&&speedUp.t<10100);
 const ramp=replay(loop,variableTraces.ramp75to120to75);
 assert.deepEqual(ramp.transitions.map(({to})=>to),[1,2,1]);
 const brief=replay(loop,(_i,t)=>1000/(t>=3000&&t<4500?75:120));
 assert.deepEqual(brief.transitions,[]);
 const stalled=replay(loop,steady(120),{stall:[4150,4300]});
 const first=stalled.callbacks.find(t=>t>=4300);
 assert.ok(stalled.submissions.some(({t})=>t===first));
 assert.equal(stalled.transitions.length,0);
 assertSubmissionBudget(stalled);
});

test('long stable and phase-modulated delivery does not build render debt or repeatedly change mode',()=>{
 for(const interval of [issueTrace(0),issueTrace(40),sine(89,1.2,512,54),sine(183,.18,128,39),variableTraces.vrrWide]){
  const result=replay(loop,interval,{duration:120000});
  assert.ok(result.transitions.length<=2);
  assertSubmissionBudget(result);
 }
});

test('jitter near the divisor two and three boundary stays stable after qualifying at 144 Hz',()=>{
 for(const hz of [166,168,174,180,183,184,185,189,240]){
  for(const amplitude of [.18,.45,.85]){
   for(const period of [8,32,96]){
    for(const phase of [0,1,period/4,period/2,3*period/4]){
     const interval=sine(hz,amplitude,period,phase);
     const result=replay(loop,(i,t)=>t<3000?1000/144:interval(i),{duration:15000});
     const label=`${hz} Hz, ±${amplitude} ms, period ${period}, phase ${phase}`;
     assert.ok(result.transitions.filter(({t})=>t>=3000).length<=1,label);
     assert.equal(summarize(result,{start:6000,end:15000}).peakStrideChangesPerSecond,0,label);
     assertSubmissionBudget(result);
    }
   }
  }
 }
});
