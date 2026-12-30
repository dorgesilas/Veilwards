// Compare Mode A in P04-C07 against an equivalent live encounter in untouched A01.
// Separates common P01 enemy visual rendering differences from friendly A01 presentation.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';

const probe = `
const out = {};
for (const [label, warband, opponent, formation] of [
 ['vanguard_shield_vs_wisp', 'vanguard', 'wisp', 'shield'],
 ['vanguard_shield_vs_brute', 'vanguard', 'brute', 'shield'],
 ['lancer_shield_vs_brute', 'lancer', 'brute', 'shield'],
]) {
 if (typeof window.__SMALL_DUEL__ === 'object') {
  window.__SMALL_DUEL__.start({mode: 'A', warband, opponent, formation, seed: 1, invincibleAllies: false, invincibleEnemies: false, impactResponse: false, hpVisible: true});
 } else {
  // Equivalent live encounter inside untouched A01 HTML using identical opening state.
  $('trainingClearAll').onclick();
  state.time = 0; state.nextId = 0; state.defeated = 0; state.ended = false;
  state.training = true; state.trainingCustomObstacles = false;
  state.trainingEnemyAttacks = true; state.trainingDummyInvincible = false;
  state.phase = 'combat';
  miniatureHistory.clear();
  clearIndividualVisuals();
  Object.assign(tuning, footDefaults);
  clearViewerControls(); reconcileViewerControls();
  clearNavSpatialGrid(); invalidateNavigationCache();
  recruit(0, 'hero', warband, {position: {x: 7, z: 7}, select: true});
  const ally = state.squads[0];
  ally.formation = formation; ally.stanceFrom = null; ally.stanceStart = null; ally.stanceProgress = 1;
  ally.heading = ally.bodyHeading = ally.aimHeading = ally.turnTo = Math.atan2(3, 0); ally.turnProgress = 1;
  spawn({position: {x: 10, z: 7}, kind: opponent, side: 0, invulnerable: false, trainingDummy: false});
  const enemy = state.enemies[0];
  const wTag = warband === 'lancer' ? 2 : 1;
  const oTag = opponent === 'swift' ? 1 : opponent === 'wisp' ? 2 : 3;
  const fTag = formation === 'shield' ? 1 : formation === 'balanced' ? 2 : 3;
  const sf = salt => footHash(Math.imul(1, 2654435761) ^ Math.imul(wTag * 17 + oTag * 31 + fTag * 7, 2246822519) ^ Math.imul(salt, 3266489917)) / 4294967296;
  enemy.attack = .18 + .14 * sf(1);
  enemy.motion = 5 * sf(2);
  enemy.heading = enemy.turnTo = Math.atan2(-3, 0); enemy.turnProgress = 1;
  chosenRole = warband; supportDrill = false;
  replaceViewerSelection([ally.id], ally.id);
  issueArmedBattlefieldOrder(tacticalBattlefieldAction({x: enemy.x, z: enemy.z}, enemy));
 }
 const ally = state.squads[0], enemy = state.enemies[0];
 const trace = [];
 const footTrace = [];
 for (let k = 0; k < 270; k++) {
  if (typeof smallDuelStep === 'function') {
   smallDuelStep(1 / 30, 1 / 30);
   if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  } else {
   for (const s of state.squads) if (!s.alive && !s.retired) s.retired = true;
   if (state.phase === 'combat' && !state.ended) update(1 / 30, 1 / 30);
  }
  render();
  if (k % 5 === 0) {
   trace.push([
    Number(state.time.toFixed(4)),
    Number(ally.x.toFixed(5)), Number(ally.z.toFixed(5)),
    Number(ally.hp.toFixed(4)), ally.soldiers, ally.hitCount, ally.mainActionCount,
    Number(enemy.x.toFixed(5)), Number(enemy.z.toFixed(5)), Number(enemy.hp.toFixed(4)),
   ]);
   const g = individualVisuals.get(ally.id);
   if (g) {
    footTrace.push([...g.members.values()].map(m => [
     m.slot,
     Number(footX(m).toFixed(5)),
     Number(footZ(m).toFixed(5)),
     m.foot?.sequence ?? 0,
     m.foot?.active ? 1 : 0,
     m.foot?.paused ? 1 : 0,
    ]));
   }
  }
 }
 out[label] = {
  trace, footTrace,
  drawCalls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
 };
}
console.log(JSON.stringify(out));
`;

const tmpProbe = '/tmp/p04_c07_a01_parity_probe.js';
fs.writeFileSync(tmpProbe, probe);

const targetHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html';

const a01Out = JSON.parse(execFileSync('node', [
 'tests/miniature/small_duel/host.mjs',
 'artifacts/P-VIS-03-P04-C06-A01/Veilwards_P-VIS-03-P04-C06-A01_Dueling_Footwork_Solo.html',
 tmpProbe,
], {encoding: 'utf8'}));

const c07Out = JSON.parse(execFileSync('node', [
 'tests/miniature/small_duel/host.mjs',
 'artifacts/P-VIS-03-P04-C07/Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html',
 tmpProbe,
], {encoding: 'utf8'}));

const candOut = JSON.parse(execFileSync('node', [
 'tests/miniature/small_duel/host.mjs',
 targetHtml,
 tmpProbe,
], {encoding: 'utf8'}));

const report = {};
for (const key of Object.keys(a01Out)) {
 const gameplayVsA01 = JSON.stringify(a01Out[key].trace) === JSON.stringify(candOut[key].trace);
 const footVsA01 = JSON.stringify(a01Out[key].footTrace) === JSON.stringify(candOut[key].footTrace);
 const gameplayVsC07 = JSON.stringify(c07Out[key].trace) === JSON.stringify(candOut[key].trace);
 const footVsC07 = JSON.stringify(c07Out[key].footTrace) === JSON.stringify(candOut[key].footTrace);
 const callsVsC07 = c07Out[key].drawCalls === candOut[key].drawCalls;
 const trisVsC07 = c07Out[key].triangles === candOut[key].triangles;
 report[key] = {
  gameplayVsA01, footVsA01,
  gameplayVsC07, footVsC07,
  drawCallsVsC07: `${c07Out[key].drawCalls} vs ${candOut[key].drawCalls}`,
  trianglesVsC07: `${c07Out[key].triangles} vs ${candOut[key].triangles}`,
 };
 if (!gameplayVsA01 || !footVsA01 || !gameplayVsC07 || !footVsC07 || !callsVsC07 || !trisVsC07) {
  console.error('PARITY MISMATCH on', key, report[key]);
  process.exit(1);
 }
}
console.log(JSON.stringify(report, null, 2));
