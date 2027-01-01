// Matched, warmed small support-battle software performance & allocation benchmark for P-VIS-03 / P06-HEALER.
// Compares Mode A (Previous healer, 100% spacing), Mode B (New healer, 120% default),
// and Mode B (150% max spacing) on identical workload with stationary, moving, and active casting/combat portions.
// Run: node --expose-gc tests/miniature/small_duel_p06/measure_perf_p06.mjs [p06_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const targetHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P06_Healer_Solo.html';
const outJson = process.argv[3] || '';

const configs = [
 {key: 'mode_A_previous_healer', label: 'A — Previous healer (inherited P05 visuals, 100% spacing)', mode: 'A', spacing: 120},
 {key: 'mode_B_new_healer_120', label: 'B — New healer (120% default spacing)', mode: 'B', spacing: 120},
 {key: 'mode_B_new_healer_150', label: 'B — New healer (150% max spacing)', mode: 'B', spacing: 150},
];

const scriptFor = (cfg) => `
window.__P06_HEALER__.start({mode:'${cfg.mode}',lineSpacingPct:${cfg.spacing},scenario:'support',seed:1,invincibleAllies:false,invincibleEnemies:true,hpVisible:true});
for (let k = 0; k < 120; k++) {
 p06Step(1 / 30, 1 / 30);
 if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
 render();
}
const frameCpu = [];
let sumCalls = 0, sumTris = 0, navReqs = 0, watchScans = 0, peakLines = 0, totalFrames = 0;
const origFP = findPath; findPath = function(...a) { navReqs++; return origFP.apply(this, a); };
const origWF = watchFriend; watchFriend = function(...a) { watchScans++; return origWF.apply(this, a); };

if (typeof globalThis.gc === 'function') globalThis.gc();
const liveBeforeKB = process.memoryUsage().heapUsed / 1024;
let allocProxyBytes = 0;

for (let rep = 0; rep < 5; rep++) {
 window.__P06_HEALER__.start({mode:'${cfg.mode}',lineSpacingPct:${cfg.spacing},scenario:'support',seed:1,invincibleAllies:false,invincibleEnemies:true,hpVisible:true});
 for (let k = 0; k < 30; k++) {
  p06Step(1 / 30, 1 / 30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 let prevHeap = process.memoryUsage().heapUsed;
 for (let k = 0; k < 180; k++) {
  // Include active Focused Mend (k=30), caster movement (k=75), and patient wound (k=120)
  if (k === 30) window.__P06_HEALER__.focusedMend();
  if (k === 75) { const m = state.squads.find(u => u.type === 'healer'); if (m) action(m.id, {type:'move', x:5, z:8}); }
  if (k === 120) window.__P06_HEALER__.wound('archer', '25');
  const t0 = performance.now();
  p06Step(1 / 30, 1 / 30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  const t1 = performance.now();
  const curHeap = process.memoryUsage().heapUsed;
  if (curHeap > prevHeap) allocProxyBytes += (curHeap - prevHeap);
  prevHeap = curHeap;
  frameCpu.push(t1 - t0);
  sumCalls += renderer.info.render.calls;
  sumTris += renderer.info.render.triangles;
  if (activeLines.length > peakLines) peakLines = activeLines.length;
  totalFrames++;
 }
}
findPath = origFP; watchFriend = origWF;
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
 peakActiveLines: peakLines,
 navRequests: navReqs,
 watchFriendScans: watchScans,
 miraStats: {...miraStats},
}));
`;

function runOne(cfg) {
 const p = path.join(os.tmpdir(), `p06_perf_${cfg.key}_${process.pid}.js`);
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
 workload: 'Mira + Bran + Wren vs Brute (5 reps x 180 frames = 900 frames/mode covering stationary cast, Focused Mend, walking cast & multi-patient wound after 120 warm-up frames; Node Three.js software host — not physical mobile/Snapdragon proof)',
 byMode: {},
};
for (const cfg of configs) report.byMode[cfg.key] = runOne(cfg);

if (outJson) {
 fs.mkdirSync(path.dirname(outJson), {recursive: true});
 fs.writeFileSync(outJson, JSON.stringify(report, null, 2), 'utf8');
}
console.log(JSON.stringify(report, null, 2));
