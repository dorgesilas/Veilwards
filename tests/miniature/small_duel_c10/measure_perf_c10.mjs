// Matched, warmed small-duel software performance & allocation benchmark for P-VIS-03 / P04-C10.
// Exact same workload as C09 measure_perf_c09.mjs across Modes A (C09 baseline), B (Recovery guard),
// and C (Recovery + sidestep 50% and 100%).
// Run: node --expose-gc tests/miniature/small_duel_c10/measure_perf_c10.mjs [c10_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const targetHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P04-C10_Small_Duel_Solo.html';
const outJson = process.argv[3] || '';

const configs = [
 {key: 'mode_A_c09_baseline', label: 'A — C09 baseline (Mode B planted, no sidestep)', mode: 'A', hopChance: 50},
 {key: 'mode_B_recovery_guard', label: 'B — Recovery guard (transitional stance, recovery, smooth facing)', mode: 'B', hopChance: 50},
 {key: 'mode_C_recovery_sidestep_50', label: 'C — Recovery + sidestep (50%)', mode: 'C', hopChance: 50},
 {key: 'mode_C_recovery_sidestep_100', label: 'C — Recovery + sidestep (100%)', mode: 'C', hopChance: 100},
];

const scriptFor = (cfg) => `
window.__SMALL_DUEL__.start({mode:'${cfg.mode}',hopChance:${cfg.hopChance},warband:'vanguard',opponent:'brute',formation:'balanced',seed:1,invincibleAllies:true,invincibleEnemies:true,hpVisible:true});
for (let k = 0; k < 120; k++) {
 smallDuelStep(1 / 30, 1 / 30);
 if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
 render();
}
const frameCpu = [];
let sumCalls = 0, sumTris = 0, navReqs = 0, footSpaceCalls = 0, activeSteps = 0, totalFrames = 0;
let protectBladeCalls = 0, captainLaneCalls = 0, settleShaftCalls = 0;
const origFP = findPath; findPath = function(...a) { navReqs++; return origFP.apply(this, a); };
const origFS = footSpace; footSpace = function(...a) { footSpaceCalls++; return origFS.apply(this, a); };
const origPB = protectBlade; protectBlade = function(...a) { protectBladeCalls++; return origPB.apply(this, a); };
const origCL = captainLane; captainLane = function(...a) { captainLaneCalls++; return origCL.apply(this, a); };
const origSS = settleShaft; settleShaft = function(...a) { settleShaftCalls++; return origSS.apply(this, a); };

if (typeof globalThis.gc === 'function') globalThis.gc();
const liveBeforeKB = process.memoryUsage().heapUsed / 1024;
let allocProxyBytes = 0;

for (let rep = 0; rep < 5; rep++) {
 window.__SMALL_DUEL__.start({mode:'${cfg.mode}',hopChance:${cfg.hopChance},warband:'vanguard',opponent:'brute',formation:'balanced',seed:1,invincibleAllies:true,invincibleEnemies:true,hpVisible:true});
 for (let k = 0; k < 60; k++) {
  smallDuelStep(1 / 30, 1 / 30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 let prevHeap = process.memoryUsage().heapUsed;
 for (let k = 0; k < 150; k++) {
  const t0 = performance.now();
  smallDuelStep(1 / 30, 1 / 30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  const t1 = performance.now();
  const curHeap = process.memoryUsage().heapUsed;
  if (curHeap > prevHeap) allocProxyBytes += (curHeap - prevHeap);
  prevHeap = curHeap;
  frameCpu.push(t1 - t0);
  sumCalls += renderer.info.render.calls;
  sumTris += renderer.info.render.triangles;
  totalFrames++;
  const g = state.squads[0] && individualVisuals.get(state.squads[0].id);
  if (g && [...g.members.values()].some(m => m.foot?.active)) activeSteps++;
 }
}
findPath = origFP; footSpace = origFS; protectBlade = origPB; captainLane = origCL; settleShaft = origSS;
if (typeof globalThis.gc === 'function') globalThis.gc();
const liveAfterKB = process.memoryUsage().heapUsed / 1024;
frameCpu.sort((a, b) => a - b);
const q = (arr, p) => Number(arr[Math.min(arr.length - 1, Math.floor(arr.length * p))].toFixed(3));
console.log(JSON.stringify({
 key: '${cfg.key}',
 label: '${cfg.label}',
 samples: totalFrames,
 cpuMedianMs: q(frameCpu, 0.5),
 cpuP95Ms: q(frameCpu, 0.95),
 allocTrafficPerFrameKB: Number((allocProxyBytes / 1024 / totalFrames).toFixed(2)),
 liveHeapDeltaKB: Number((liveAfterKB - liveBeforeKB).toFixed(1)),
 meanDrawCalls: Number((sumCalls / totalFrames).toFixed(1)),
 meanTriangles: Math.round(sumTris / totalFrames),
 navRequests: navReqs,
 footSpaceCalls,
 activeStepFrames: activeSteps,
 protectBladeCalls,
 captainLaneCalls,
 settleShaftCalls,
 metrics: {...window.__SMALL_DUEL__.metrics},
}));
`;

function runOne(cfg) {
 const p = path.join(os.tmpdir(), `c10_perf_${cfg.key}_${process.pid}.js`);
 fs.writeFileSync(p, scriptFor(cfg), 'utf8');
 try {
  const out = execFileSync('node', [
   '--expose-gc', '--max-semi-space-size=1', '--trace-gc',
   'tests/miniature/small_duel/host.mjs',
   targetHtml,
   p,
  ], {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
  let allocMB = 0, gcEvents = 0, jsonLine = null;
  for (const line of out.split('\n')) {
   const m = line.match(/([0-9.]+)\s*->\s*([0-9.]+)\s*\(([0-9.]+)\)\s*MB/);
   if (m) {
    const before = parseFloat(m[1]), after = parseFloat(m[2]);
    if (before > after) allocMB += (before - after);
    gcEvents++;
   } else if (line.trim().startsWith('{')) {
    jsonLine = line.trim();
   }
  }
  const data = JSON.parse(jsonLine);
  data.v8GcReclaimedMB = Number(allocMB.toFixed(2));
  data.v8GcEvents = gcEvents;
  return data;
 } finally {
  try { fs.unlinkSync(p); } catch {}
 }
}

const report = {
 targetHtml,
 workload: 'Vanguard Balanced vs Brute ON/ON (5 reps x 150 active combat frames = 750 frames/mode, warmed 120 frames, Node Three.js software host — not physical mobile/Snapdragon proof)',
 byMode: {},
};
for (const cfg of configs) report.byMode[cfg.key] = runOne(cfg);

if (outJson) {
 fs.mkdirSync(path.dirname(outJson), {recursive: true});
 fs.writeFileSync(outJson, JSON.stringify(report, null, 2), 'utf8');
}
console.log(JSON.stringify(report, null, 2));
