// Matched, warmed duel viewer performance & allocation benchmark by mode (A-E)
// plus isolated common opponent (EN-VIS-INT-01-P01) cost measurement.
// Run with: node --expose-gc tests/miniature/small_duel/measure_perf.mjs
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';

const modes = ['A', 'B', 'C', 'D', 'E'];
const script = (mode, enemyVisualOn) => `
// Warmup (120 frames)
window.__SMALL_DUEL__.start({mode: '${mode}', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1, impactResponse: false, hpVisible: true});
if (typeof setEnemyVisualMode === 'function') setEnemyVisualMode('${enemyVisualOn ? 'full' : 'original'}');
for (let k = 0; k < 120; k++) {
 smallDuelStep(1 / 30, 1 / 30);
 if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
 render();
}

// Run 5 matched repetitions of 180 active combat frames (900 frames total per mode).
const frameCpu = [];
const enemyCpu = [];
let sumCalls = 0, sumTris = 0, navReqs = 0, footSpaceCalls = 0, activeSteps = 0, totalFrames = 0;
const origFP = findPath;
findPath = function(...a) { navReqs++; return origFP.apply(this, a); };
const origFS = footSpace;
footSpace = function(...a) { footSpaceCalls++; return origFS.apply(this, a); };

if (typeof globalThis.gc === 'function') globalThis.gc();
const liveBeforeKB = process.memoryUsage().heapUsed / 1024;

let midEv = null;
let allocProxyBytes = 0;
for (let rep = 0; rep < 5; rep++) {
 window.__SMALL_DUEL__.start({mode: '${mode}', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1, invincibleAllies: true, invincibleEnemies: true, impactResponse: false, hpVisible: true});
 if (typeof setEnemyVisualMode === 'function') setEnemyVisualMode('${enemyVisualOn ? 'full' : 'original'}');
 // Advance 60 frames (2.0 s) into engaged combat
 for (let k = 0; k < 60; k++) {
  smallDuelStep(1 / 30, 1 / 30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 let prevHeap = process.memoryUsage().heapUsed;
 for (let k = 0; k < 150; k++) {
  const t0 = performance.now();
  smallDuelStep(1 / 30, 1 / 30);
  const te0 = performance.now();
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  const te1 = performance.now();
  render();
  const t1 = performance.now();
  const curHeap = process.memoryUsage().heapUsed;
  if (curHeap > prevHeap) allocProxyBytes += (curHeap - prevHeap);
  prevHeap = curHeap;
  frameCpu.push(t1 - t0);
  enemyCpu.push(te1 - te0);
  sumCalls += renderer.info.render.calls;
  sumTris += renderer.info.render.triangles;
  totalFrames++;
  if (rep === 0 && k === 30) midEv = window.__SMALL_DUEL__.enemyVisual();
  const g = state.squads[0] && individualVisuals.get(state.squads[0].id);
  if (g && [...g.members.values()].some(m => m.foot?.active)) activeSteps++;
 }
}
findPath = origFP;
footSpace = origFS;
if (typeof globalThis.gc === 'function') globalThis.gc();
const liveAfterKB = process.memoryUsage().heapUsed / 1024;

frameCpu.sort((a, b) => a - b);
enemyCpu.sort((a, b) => a - b);
const q = (arr, p) => Number(arr[Math.min(arr.length - 1, Math.floor(arr.length * p))].toFixed(3));
const ev = midEv || window.__SMALL_DUEL__.enemyVisual();
console.log(JSON.stringify({
 mode: '${mode}',
 enemyVisualMode: '${enemyVisualOn ? 'full' : 'original'}',
 samples: totalFrames,
 cpuMedianMs: q(frameCpu, 0.5),
 cpuP95Ms: q(frameCpu, 0.95),
 enemyOccMedianMs: q(enemyCpu, 0.5),
 meanDrawCalls: Number((sumCalls / totalFrames).toFixed(1)),
 meanTriangles: Math.round(sumTris / totalFrames),
 allocTrafficProxyKB: Number((allocProxyBytes / 1024).toFixed(1)),
 allocTrafficPerFrameKB: Number((allocProxyBytes / 1024 / totalFrames).toFixed(2)),
 liveHeapBeforeKB: Number(liveBeforeKB.toFixed(1)),
 liveHeapAfterKB: Number(liveAfterKB.toFixed(1)),
 liveHeapDeltaKB: Number((liveAfterKB - liveBeforeKB).toFixed(1)),
 navRequests: navReqs,
 footSpaceCalls,
 activeStepFrames: activeSteps,
 mMetrics: {...window.__SMALL_DUEL__.metrics},
 miraDrops: miraStats.drops,
 bowDrops: miraStats.bowDrops,
 enemyBatches: ev.activeSectionBatches,
 enemyInstances: ev.renderedSectionParts,
 enemyContactPieces: ev.contactPieces,
}));
`;

const targetHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html';

function runOne(mode, enemyVisualOn) {
 const p = `/tmp/p04_c07_perf_${mode}_${enemyVisualOn ? 'full' : 'orig'}.js`;
 fs.writeFileSync(p, script(mode, enemyVisualOn));
 const out = execFileSync('node', [
  '--expose-gc', '--max-semi-space-size=1', '--trace-gc',
  'tests/miniature/small_duel/host.mjs',
  targetHtml,
  p,
 ], {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
 let allocMB = 0, gcEvents = 0;
 let jsonLine = null;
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
}

const results = {
 targetHtml,
 workload: 'Vanguard Balanced vs Brute ON/ON (5 reps x 150 active combat frames = 750 frames/mode, warmed 120 frames, Node Three.js host)',
 byMode: {},
 commonOpponentComparison: {},
};
for (const m of modes) results.byMode[m] = runOne(m, true);
results.commonOpponentComparison.modeA_withP01EnemyVisual = results.byMode.A;
results.commonOpponentComparison.modeA_withOriginalEnemyFallback = runOne('A', false);
console.log(JSON.stringify(results, null, 2));
