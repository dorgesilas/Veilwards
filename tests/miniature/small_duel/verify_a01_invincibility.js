// P-VIS-03 / P04-C07-A01 targeted verification:
// 1. Fresh launch defaults (ON/ON, Impact Off, HP On) & 36s sustained observation across all 6 matchups
// 2. Protection matrix (ON/ON, ON/OFF, OFF/ON, OFF/OFF) + live mid-duel toggling (no restore/reset/move)
//    + retention across Replay, Mode, Warband, Opponent, Formation, Mirror resets
// 3. Protected contact impact response (1-to-1 per landed hit, attacker direction, zero fake HP debit,
//    zero duplicate impulses, Impact OFF produces zero recoil, HP toggle independence)
// 4. Fixed protection (ON/ON) authority parity across Modes A-E and Impact/HP switches
// 5. Legacy passive & original Archer controls untouched outside Small Duel

const report = {
 freshDefaults: null,
 sustainedOnOn: {},
 protectionMatrix: {},
 liveToggle: {},
 persistence: {},
 protectedImpact: {},
 onOnModeParity: {},
 controls: {},
 failures: [],
};

function assert(cond, msg) {
 if (!cond) {
  report.failures.push(msg);
  throw new Error('ASSERT FAILED: ' + msg);
 }
}

function step(dt = 1 / 30, doRender = true) {
 smallDuelStep(dt, dt);
 if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
 if (doRender) render();
}

// ---------- 1. Fresh Launch Defaults Check (before calling start() again) ----------
{
 const snap = window.__SMALL_DUEL__.snapshot();
 assert(snap.mode === 'A', 'Fresh default mode must be A');
 assert(snap.warband === 'vanguard' && snap.opponent === 'wisp' && snap.formation === 'shield', 'Fresh opening preset mismatch');
 assert(snap.invincibleAllies === true && snap.invincibleEnemies === true, 'Fresh defaults must be Invincible ON/ON');
 assert(snap.impactResponse === false && snap.hpVisible === true, 'Fresh switches must be Impact Off / HP On');
 assert(snap.squads.length === 1 && snap.squads[0].invulnerable === true, 'Fresh ally must be invulnerable');
 assert(snap.enemies.length === 1 && snap.enemies[0].invulnerable === true && snap.enemies[0].trainingDummy === false,
  'Fresh enemy must be live (trainingDummy=false) and invulnerable=true');
 report.freshDefaults = {
  mode: snap.mode, warband: snap.warband, opponent: snap.opponent, formation: snap.formation,
  invincibleAllies: snap.invincibleAllies, invincibleEnemies: snap.invincibleEnemies,
  impactResponse: snap.impactResponse, hpVisible: snap.hpVisible,
  allyInvulnerable: snap.squads[0].invulnerable,
  enemyInvulnerable: snap.enemies[0].invulnerable,
  enemyTrainingDummy: snap.enemies[0].trainingDummy,
 };
}

// ---------- 2. Sustained 36s Observation Under Default ON/ON Across All 6 Matchups ----------
for (const w of ['vanguard', 'lancer']) {
 for (const o of ['swift', 'wisp', 'brute']) {
  const key = `${w}_vs_${o}`;
  let enemyStrikes = 0;
  const origRec = recordEnemyOccupationStrike;
  recordEnemyOccupationStrike = function(e, t) { enemyStrikes++; return origRec(e, t); };

  const {ally, enemy} = window.__SMALL_DUEL__.start({
   mode: 'A', warband: w, opponent: o, formation: 'shield', seed: 1,
   invincibleAllies: true, invincibleEnemies: true, impactResponse: false, hpVisible: true,
  });
  const startAllyHp = ally.hp, startEnemyHp = enemy.hp;
  let maxAllyFlash = 0, maxEnemyFlash = 0, enemyAliveFrames = 0, allyAliveFrames = 0;
  let minAllyHp = ally.hp, minEnemyHp = enemy.hp, minSoldiers = ally.soldiers;
  let minLivingEnemy = Infinity;
  const expectedEnemyFigs = o === 'swift' ? 3 : o === 'wisp' ? 2 : 1;

  for (let k = 0; k < 36 * 30; k++) {
   step(1 / 30, true);
   if (ally.flash > maxAllyFlash) maxAllyFlash = ally.flash;
   if (enemy.flash > maxEnemyFlash) maxEnemyFlash = enemy.flash;
   if (ally.hp < minAllyHp) minAllyHp = ally.hp;
   if (enemy.hp < minEnemyHp) minEnemyHp = enemy.hp;
   if (ally.soldiers < minSoldiers) minSoldiers = ally.soldiers;
   if (ally.alive && !ally.retired) allyAliveFrames++;
   if (enemy.hp > 0) enemyAliveFrames++;
   if (k >= 1) {
    const ev = window.__SMALL_DUEL__.enemyVisual();
    if (ev && ev.livingFigures < minLivingEnemy) minLivingEnemy = ev.livingFigures;
   }
  }
  recordEnemyOccupationStrike = origRec;

  const m = {...window.__SMALL_DUEL__.metrics};
  assert(minAllyHp === startAllyHp && ally.hp === startAllyHp, `${key}: ally lost HP under ON/ON`);
  assert(minEnemyHp === startEnemyHp && enemy.hp === startEnemyHp, `${key}: enemy lost HP under ON/ON`);
  assert(minSoldiers === 4 && ally.alive && !ally.retired, `${key}: ally suffered casualty/defeat under ON/ON`);
  assert(minLivingEnemy === expectedEnemyFigs && enemy.hp > 0, `${key}: enemy lost figures under ON/ON`);
  assert(ally.mainActionCount >= 14, `${key}: ally did not sustain attack cycles (${ally.mainActionCount})`);
  assert(enemyStrikes >= 18, `${key}: enemy did not sustain attack cycles (${enemyStrikes})`);
  assert(maxAllyFlash > 0 && maxEnemyFlash > 0, `${key}: ordinary visible hit flash missing under ON/ON`);
  assert(m.impactAllyEvents === 0 && m.impactEnemyEvents === 0, `${key}: real-damage impact events fired under ON/ON`);
  assert(m.impactAllyProtectedEvents === enemyStrikes, `${key}: protected ally observations (${m.impactAllyProtectedEvents}) != enemy strikes (${enemyStrikes})`);
  assert(m.impactEnemyProtectedEvents === ally.mainActionCount, `${key}: protected enemy observations (${m.impactEnemyProtectedEvents}) != ally attacks (${ally.mainActionCount})`);

  report.sustainedOnOn[key] = {
   durationSec: 36,
   allyHp: `${startAllyHp}->${ally.hp}`,
   enemyHp: `${startEnemyHp}->${enemy.hp}`,
   minSoldiers, minLivingEnemy,
   allyMainActions: ally.mainActionCount,
   enemyStrikes,
   maxAllyFlash: Number(maxAllyFlash.toFixed(2)),
   maxEnemyFlash: Number(maxEnemyFlash.toFixed(2)),
   protectedAllyObs: m.impactAllyProtectedEvents,
   protectedEnemyObs: m.impactEnemyProtectedEvents,
  };
 }
}

// ---------- 3. Protection Matrix: ON/ON, ON/OFF, OFF/ON, OFF/OFF ----------
for (const [label, invA, invE] of [
 ['ON_ON', true, true],
 ['ON_OFF', true, false],
 ['OFF_ON', false, true],
 ['OFF_OFF', false, false],
]) {
 const {ally, enemy} = window.__SMALL_DUEL__.start({
  mode: 'A', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1,
  invincibleAllies: invA, invincibleEnemies: invE, impactResponse: false, hpVisible: true,
 });
 const sAllyHp = ally.hp, sEnemyHp = enemy.hp;
 // Run 24s so OFF/ON has time to route the ally warband against Brute!
 for (let k = 0; k < 24 * 30; k++) step(1 / 30, true);
 const ev = window.__SMALL_DUEL__.enemyVisual();
 const m = {...window.__SMALL_DUEL__.metrics};

 if (invA) {
  assert(ally.hp === sAllyHp && ally.soldiers === 4 && ally.alive && !ally.retired, `${label}: protected ally took damage/casualty`);
 } else {
  assert(ally.hp < sAllyHp && ally.soldiers < 4, `${label}: unprotected ally did not take real damage/casualties`);
 }
 if (invE) {
  assert(enemy.hp === sEnemyHp && ev.livingFigures === 1, `${label}: protected enemy took damage/collapse`);
 } else {
  assert(enemy.hp === 0 && ev.livingFigures === 0, `${label}: unprotected enemy was not defeated/collapsed`);
 }
 report.protectionMatrix[label] = {
  invincibleAllies: invA, invincibleEnemies: invE,
  allyHp: `${sAllyHp}->${Number(ally.hp.toFixed(1))}`,
  allySoldiers: ally.soldiers, allyAlive: ally.alive, allyRetired: ally.retired,
  enemyHp: `${sEnemyHp}->${Number(enemy.hp.toFixed(1))}`,
  enemyLivingFigures: ev.livingFigures,
  metrics: {
   impactAlly: m.impactAllyEvents, impactAllyProt: m.impactAllyProtectedEvents,
   impactEnemy: m.impactEnemyEvents, impactEnemyProt: m.impactEnemyProtectedEvents,
  },
 };
}

// ---------- 4. Live Mid-Duel Toggling (No Reset, No HP Restore, No Resurrection, No Figure Teleport) ----------
{
 const {ally, enemy} = window.__SMALL_DUEL__.start({
  mode: 'B', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1,
  invincibleAllies: true, invincibleEnemies: true, impactResponse: false, hpVisible: true,
 });
 // Phase 1: 3s under ON/ON -> full HP, engaged in combat
 for (let k = 0; k < 90; k++) step(1 / 30, true);
 assert(ally.hp === ally.maxHp && enemy.hp === enemy.maxHp, 'LiveToggle Phase 1: expected full HP under ON/ON');
 const tBeforeOff = state.time, axBeforeOff = ally.x, azBeforeOff = ally.z, exBeforeOff = enemy.x, ezBeforeOff = enemy.z;

 // Toggle both OFF live mid-duel!
 window.__SMALL_DUEL__.setInvincible(false, false);
 assert(state.time === tBeforeOff && ally.x === axBeforeOff && ally.z === azBeforeOff && enemy.x === exBeforeOff && enemy.z === ezBeforeOff,
  'LiveToggle OFF unexpectedly reset time or moved figures');
 assert(ally.invulnerable === false && enemy.invulnerable === false, 'LiveToggle OFF did not immediately update live entities');

 // Phase 2: 4.5s under OFF/OFF -> both take real damage (Brute still alive, ally loses a follower or HP)
 for (let k = 0; k < 135; k++) step(1 / 30, true);
 const woundedAllyHp = ally.hp, woundedAllySoldiers = ally.soldiers, woundedEnemyHp = enemy.hp;
 assert(woundedAllyHp < ally.maxHp && woundedEnemyHp < enemy.maxHp && woundedEnemyHp > 0,
  `LiveToggle Phase 2: expected real damage on both (ally=${woundedAllyHp}, enemy=${woundedEnemyHp})`);

 // Toggle both back ON live mid-duel -> MUST NOT restore HP, resurrect, reset, or move!
 const tBeforeOn = state.time, axBeforeOn = ally.x, azBeforeOn = ally.z;
 window.__SMALL_DUEL__.setInvincible(true, true);
 assert(state.time === tBeforeOn && ally.x === axBeforeOn && ally.z === azBeforeOn, 'LiveToggle ON moved figures or reset time');
 assert(ally.hp === woundedAllyHp && ally.soldiers === woundedAllySoldiers && enemy.hp === woundedEnemyHp,
  'LiveToggle ON unexpectedly restored HP or resurrected followers');

 // Phase 3: 4s more under ON/ON -> neither side loses any further HP
 for (let k = 0; k < 120; k++) step(1 / 30, true);
 assert(ally.hp === woundedAllyHp && enemy.hp === woundedEnemyHp,
  `LiveToggle Phase 3: protected side lost HP after toggling back ON (ally ${woundedAllyHp}->${ally.hp}, enemy ${woundedEnemyHp}->${enemy.hp})`);

 report.liveToggle = {
  phase1Hp: [ally.maxHp, enemy.maxHp],
  phase2WoundedHp: [Number(woundedAllyHp.toFixed(1)), Number(woundedEnemyHp.toFixed(1))],
  phase2Soldiers: woundedAllySoldiers,
  phase3PreservedHp: [Number(ally.hp.toFixed(1)), Number(enemy.hp.toFixed(1))],
  noResetOrTeleport: true,
 };
}

// ---------- 5. Persistence Across Replay, Mode, Warband, Opponent, Formation, Mirror ----------
{
 window.__SMALL_DUEL__.start({mode: 'A', warband: 'vanguard', opponent: 'wisp', formation: 'shield', invincibleAllies: true, invincibleEnemies: false});
 const checks = [];
 for (const [stepName, fn] of [
  ['setMode_C', () => window.__SMALL_DUEL__.setMode('C', true)],
  ['replay', () => startSmallDuel(true)],
  ['warband_lancer', () => { duelState.warband = 'lancer'; startSmallDuel(true); }],
  ['opponent_swift', () => { duelState.opponent = 'swift'; startSmallDuel(true); }],
  ['formation_spear', () => { duelState.formation = 'spear'; startSmallDuel(true); }],
  ['mirror_on', () => { duelState.mirrored = true; startSmallDuel(true); }],
 ]) {
  fn();
  const s = window.__SMALL_DUEL__.snapshot();
  assert(s.invincibleAllies === true && s.invincibleEnemies === false, `Persistence failed at ${stepName}`);
  assert(s.squads[0].invulnerable === true && s.enemies[0].invulnerable === false, `Entity flag mismatch at ${stepName}`);
  checks.push(stepName);
 }
 // Restore mirrored=false for subsequent tests
 duelState.mirrored = false;
 report.persistence = {retained: 'ON/OFF', transitions: checks};
}

// ---------- 6. Protected Contact Impact Response + HP Toggle Independence ----------
{
 for (const [label, impOn, hpOn] of [
  ['ON_ON_impOFF_hpON', false, true],
  ['ON_ON_impON_hpON', true, true],
  ['ON_ON_impON_hpOFF', true, false],
 ]) {
  const evLog = [];
  window.__SMALL_DUEL__.setEventSink((type, t, d) => evLog.push({type, t, ...d}));
  const {ally, enemy} = window.__SMALL_DUEL__.start({
   mode: 'B', warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1,
   invincibleAllies: true, invincibleEnemies: true, impactResponse: impOn, hpVisible: hpOn,
  });
  let maxAllyImp = 0, maxEnemyImp = 0, allyImpDirZ = 0, enemyImpDirZ = 0;
  let allyPills = 0, enemyPills = 0;
  for (let k = 0; k < 8 * 30; k++) {
   step(1 / 30, true);
   const g = individualVisuals.get(ally.id);
   if (g) {
    for (const m of g.members.values()) {
     const p = miniatureHistory.get(ally.id * 8 + m.slot);
     if (p?.dImp > maxAllyImp) { maxAllyImp = p.dImp; allyImpDirZ = p.impLocalZ; }
    }
   }
   if (enemy._impZ || enemy._impX) {
    const mag = Math.hypot(enemy._impZ || 0, enemy._impX || 0);
    if (mag > maxEnemyImp) { maxEnemyImp = mag; enemyImpDirZ = enemy._impZ || 0; }
   }
   for (const pl of fxOps.pills) {
    if (pl.outline === '#f1f6f5') allyPills++;
    if (pl.outline === '#ff3948') enemyPills++;
   }
  }
  window.__SMALL_DUEL__.setEventSink(null);
  const m = {...window.__SMALL_DUEL__.metrics};
  assert(ally.hp === ally.maxHp && enemy.hp === enemy.maxHp, `${label}: fake HP debit occurred`);
  assert(m.impactAllyEvents === 0 && m.impactEnemyEvents === 0, `${label}: duplicate non-protected impact event fired`);
  assert(m.impactAllyProtectedEvents > 0 && m.impactEnemyProtectedEvents > 0, `${label}: protected contacts not observed`);
  if (impOn) {
   assert(maxAllyImp > 0.1 && maxEnemyImp > 0.1, `${label}: protected impact visual impulse did not trigger`);
   // Facing each other: attacker is in front (+Z), so recoil push (target - attacker) is backward (-Z)!
   assert(allyImpDirZ < -0.05 && enemyImpDirZ < -0.05, `${label}: impact recoil direction wrong (allyZ=${allyImpDirZ}, enemyZ=${enemyImpDirZ})`);
  } else {
   assert(maxAllyImp === 0 && maxEnemyImp === 0, `${label}: impact recoil leaked when OFF`);
  }
  if (hpOn) assert(allyPills > 0 && enemyPills > 0, `${label}: HP pills missing when ON`);
  else assert(allyPills === 0 && enemyPills === 0, `${label}: HP pills leaked when OFF`);

  report.protectedImpact[label] = {
   maxAllyImp: Number(maxAllyImp.toFixed(3)),
   maxEnemyImp: Number(maxEnemyImp.toFixed(3)),
   allyImpDirZ: Number(allyImpDirZ.toFixed(3)),
   enemyImpDirZ: Number(enemyImpDirZ.toFixed(3)),
   protectedAllyObs: m.impactAllyProtectedEvents,
   protectedEnemyObs: m.impactEnemyProtectedEvents,
   allyPills, enemyPills,
  };
 }
}

// ---------- 7. Authority Parity Under Fixed ON/ON Across Modes A-E & Switches ----------
{
 let refTrace = null;
 for (const mode of ['A', 'B', 'C', 'D', 'E']) {
  for (const [imp, hp] of mode === 'B' ? [[false, true], [true, true], [true, false]] : [[false, true]]) {
   const {ally, enemy} = window.__SMALL_DUEL__.start({
    mode, warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1,
    invincibleAllies: true, invincibleEnemies: true, impactResponse: imp, hpVisible: hp,
   });
   const tr = [];
   for (let k = 0; k < 240; k++) {
    step(1 / 30, true);
    if (k % 5 === 0) {
     tr.push([
      Number(state.time.toFixed(4)),
      Number(ally.x.toFixed(5)), Number(ally.z.toFixed(5)), ally.hp, ally.soldiers, ally.hitCount, ally.mainActionCount,
      Number(enemy.x.toFixed(5)), Number(enemy.z.toFixed(5)), enemy.hp,
     ]);
    }
   }
   const s = JSON.stringify(tr);
   if (refTrace === null) refTrace = s;
   else assert(s === refTrace, `ON/ON authority diverged in mode ${mode} imp=${imp} hp=${hp}`);
   report.onOnModeParity[`${mode}_imp${imp ? 1 : 0}_hp${hp ? 1 : 0}`] = true;
  }
 }
}

// ---------- 8. Legacy Passive & Original Archer Controls Outside Small Duel ----------
{
 window.__SMALL_DUEL__.legacyPassive();
 assert(!window.__SMALL_DUEL__.state.active && state.squads.length === 4, 'Legacy passive control failed');
 assert(state.squads.every(s => !s.invulnerable), 'Legacy passive allies must not inherit Small Duel invincibility');
 for (let k = 0; k < 30; k++) { miniatureStep(1 / 30, 1 / 30); render(); }
 assert(state.squads.every(s => s.hp === s.maxHp), 'Legacy passive dummies damaged allies');

 window.__SMALL_DUEL__.archerControl();
 attackLane();
 for (let k = 0; k < 90; k++) { miniatureStep(1 / 30, 1 / 30); render(); }
 const archer = state.squads.find(s => s.type === 'archer');
 assert(archer && archer.mainActionCount > 0, 'Original Archer regression control did not fire');
 report.controls = {legacyPassiveOk: true, archerMainActions: archer.mainActionCount};
}

console.log(JSON.stringify(report, null, 2));
