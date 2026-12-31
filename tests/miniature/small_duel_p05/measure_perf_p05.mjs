// Matched, warmed Archer software performance & allocation benchmark for P-VIS-03 / P05-ARCHER.
// Compares Mode A (Existing archer), Mode B (Archer preparation), Mode C (25% default),
// and Mode C (100% stress) on identical workload (Regiment (5) Balanced vs Brute ON/ON).
// Run: node --expose-gc tests/miniature/small_duel_p05/measure_perf_p05.mjs [p05_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const targetHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P05_Archer_Solo.html';
const outJson = process.argv[3] || '';

const configs = [
 {key: 'mode_A_existing_archer', label: 'A — Existing archer (static raised bow, legacy footwork)', mode: 'A', stepChance: 25},
 {key: 'mode_B_archer_preparation', label: 'B — Archer preparation (lowered standby, 27.5 deg aim, recovery, planted)', mode: 'B', stepChance: 25},
 {key: 'mode_C_prep_sidestep_25', label: 'C — Preparation + sidestep (25% default)', mode: 'C', stepChance: 25},
 {key: 'mode_C_prep_sidestep_100', label: 'C — Preparation + sidestep (100% stress)', mode: 'C', stepChance: 100},
];

const scriptFor = (cfg) => `
window.__P05_ARCHER__.start({mode:'${cfg.mode}',stepChance:${cfg.stepChance},squadKind:'regiment5',opponent:'brute',formation:'balanced',seed:1,invincibleAllies:true,invincibleEnemies:true,hpVisible:true});
for (let k = 0; k < 120; k++) {
 p05Step(1 / 30, 1 / 30);
 if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
 render();
}
const frameCpu = [];
let sumCalls = 0, sumTris = 0, navReqs = 0, footSpaceCalls = 0, bowFootingCalls = 0, activeStepFrames = 0, totalFrames = 0;
const origFP = findPath; findPath = function(...a) { navReqs++; return origFP.apply(this, a); };
const origFS = footSpace; footSpace = function(...a) { footSpaceCalls++; return origFS.apply(this, a); };
const origBF = bowFooting; bowFooting = function(...a) { bowFootingCalls++; return origBF.apply(this, a); };

if (typeof globalThis.gc === 'function') globalThis.gc();
const liveBeforeKB = process.memoryUsage().heapUsed / 1024;
let allocProxyBytes = 0;

for (let rep = 0; rep < 5; rep++) {
 window.__P05_ARCHER__.start({mode:'${cfg.mode}',stepChance:${cfg.stepChance},squadKind:'regiment5',opponent:'brute',formation:'balanced',seed:1,invincibleAllies:true,invincibleEnemies:true,hpVisible:true});
 for (let k = 0; k < 60; k++) {
  p05Step(1 / 30, 1 / 30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 let prevHeap = process.memoryUsage().heapUsed;
 for (let k = 0; k < 150; k++) {
  const t0 = performance.now();
  p05Step(1 / 30, 1 / 30);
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
  const s = state.squads.find(u => u.alive && !u.retired);
  const g = s && individualVisuals.get(s.id);
  if (g && [...g.members.values()].some(m => m.p05StepActive || m.foot?.active)) activeStepFrames++;
 }
}
findPath = origFP; footSpace = origFS; bowFooting = origBF;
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
 bowFootingCalls,
 activeStepFrames,
 metrics: {...window.__P05_ARCHER__.metrics},
}));
`;

function runOne(cfg) {
 const p = path.join(os.tmpdir(), `p05_perf_${cfg.key}_${process.pid}.js`);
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
 workload: 'Regiment (5) Archers Balanced vs Brute ON/ON (5 reps x 150 active combat frames = 750 frames/mode, warmed 120 frames, Node Three.js software host — not physical mobile/Snapdragon proof)',
 byMode: {},
};
for (const cfg of configs) report.byMode[cfg.key] = runOne(cfg);

if (outJson) {
 fs.mkdirSync(path.dirname(outJson), {recursive: true});
 fs.writeFileSync(outJson, JSON.stringify(report, null, 2), 'utf8');
}
console.log(JSON.stringify(report, null, 2));
