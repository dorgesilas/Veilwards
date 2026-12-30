// P-VIS-03 / P04-C07-A02 parity check against delivered C07-A01 baseline:
// 1. Modes A, C, E: exact gameplay, footwork, step metrics, AND final rendered matrices match A01.
// 2. Modes B, D: exact gameplay authority matches A01 under both ON/ON and OFF/OFF.
// 3. Untouched C06-A01 Mode A OFF/OFF gameplay & footwork parity preserved.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';

const probe = `
const out = {};
const modes = ['A', 'B', 'C', 'D', 'E'];
for (const [tag, invA, invE] of [['ON_ON', true, true], ['OFF_OFF', false, false]]) {
 for (const mode of modes) {
  for (const [w, o] of [['vanguard', 'wisp'], ['lancer', 'brute']]) {
   if (tag === 'OFF_OFF' && (mode === 'B' || mode === 'D') && w === 'lancer') continue;
   const key = tag + '_' + mode + '_' + w + '_' + o;
   window.__SMALL_DUEL__.start({
    mode, warband: w, opponent: o, formation: 'shield', seed: 1,
    invincibleAllies: invA, invincibleEnemies: invE, impactResponse: false, hpVisible: true,
   });
   const ally = state.squads[0], enemy = state.enemies[0];
   const trace = [];
   const footTrace = [];
   let lastMatrices = null;
   for (let k = 0; k < 240; k++) {
    smallDuelStep(1 / 30, 1 / 30);
    if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
    render();
    if (k % 6 === 0) {
     trace.push([
      +state.time.toFixed(4), +ally.x.toFixed(5), +ally.z.toFixed(5),
      +ally.hp.toFixed(4), ally.soldiers, ally.hitCount, ally.mainActionCount,
      +enemy.x.toFixed(5), +enemy.z.toFixed(5), +enemy.hp.toFixed(4),
     ]);
     const g = individualVisuals.get(ally.id);
     if (g) {
      footTrace.push([...g.members.values()].map(m => [
       m.slot, +footX(m).toFixed(5), +footZ(m).toFixed(5),
       m.foot?.sequence ?? 0, m.foot?.active ? 1 : 0, m.foot?.paused ? 1 : 0,
      ]));
     }
    }
    if (k === 180 && (mode === 'A' || mode === 'C' || mode === 'E')) {
     const kit = miniKits[w], cap = captainBodies[w];
     lastMatrices = {
      body: Array.from(kit.body.instanceMatrix.array.slice(0, kit.body.count * 16), v => +v.toFixed(5)),
      cap: Array.from(cap.instanceMatrix.array.slice(0, cap.count * 16), v => +v.toFixed(5)),
      wep: Array.from(kit.weapon.instanceMatrix.array.slice(0, kit.weapon.count * 16), v => +v.toFixed(5)),
     };
    }
   }
   out[key] = {
    trace,
    footTrace,
    metrics: {...window.__SMALL_DUEL__.metrics},
    lastMatrices,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
   };
  }
 }
}
console.log(JSON.stringify(out));
`;

const tmpProbe = '/tmp/p04_c07_a02_ace_parity_probe.js';
fs.writeFileSync(tmpProbe, probe);

const a01Html = 'artifacts/P-VIS-03-P04-C07-A01/Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html';
const candHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html';

const a01Out = JSON.parse(execFileSync('node', ['tests/miniature/small_duel/host.mjs', a01Html, tmpProbe], {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024}));
const candOut = JSON.parse(execFileSync('node', ['tests/miniature/small_duel/host.mjs', candHtml, tmpProbe], {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024}));

const report = {};
for (const key of Object.keys(a01Out)) {
 const mode = key.split('_')[2];
 const gameplayExact = JSON.stringify(a01Out[key].trace) === JSON.stringify(candOut[key].trace);
 const footExact = JSON.stringify(a01Out[key].footTrace) === JSON.stringify(candOut[key].footTrace);
 const callsExact = a01Out[key].drawCalls === candOut[key].drawCalls;
 const trisExact = a01Out[key].triangles === candOut[key].triangles;
 const entry = {gameplayExact, footExact, callsExact, trisExact};
 if (!gameplayExact || !footExact || !callsExact || !trisExact) {
  console.error('PARITY MISMATCH on', key, entry);
  process.exit(1);
 }
 if (mode === 'A' || mode === 'C' || mode === 'E') {
  const metricsExact = JSON.stringify(a01Out[key].metrics) === JSON.stringify(candOut[key].metrics);
  const matricesExact = JSON.stringify(a01Out[key].lastMatrices) === JSON.stringify(candOut[key].lastMatrices);
  entry.metricsExact = metricsExact;
  entry.matricesExact = matricesExact;
  if (!metricsExact || !matricesExact) {
   console.error('A/C/E DRIFT on', key, {metricsA01: a01Out[key].metrics, metricsCand: candOut[key].metrics, matricesExact});
   process.exit(1);
  }
 }
 report[key] = entry;
}
console.log(JSON.stringify(report, null, 2));
