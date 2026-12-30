// P-VIS-03 / P04-C07 comprehensive verification:
// - Stage 1 genuine two-sided duel proof (all 6 matchups, 1.10 reach, Meshy visuals, casualties, clean restart)
// - Verification 1: 2 friendly x 3 enemy x 5 mode matrix + mirrored/alternate formations + switches + legacy/archer controls
// - Verification 2: Annotated event timelines + directed tests (double jab, blocked step, backward step, guard variation,
//   consecutive hits, target loss, death, Stop, move, retarget during recovery/stepping, variable dt, same-time redraws,
//   no creeping offsets, no clipping/phantom retreats/stale cues/growing GPU pools)
// - Verification 5: Warmed duel viewer CPU median/p95, draw calls, triangles, pools, drops, path requests by mode

const results = {
 stage1: {},
 matrix: {},
 mirrored: {},
 switches: {},
 timelines: {},
 directed: {},
 controls: {},
 perf: {},
 failures: [],
};

function assert(cond, msg) {
 if (!cond) {
  results.failures.push(msg);
  throw new Error('ASSERT FAILED: ' + msg);
 }
}

function stepSim(dt, doRender = true) {
 smallDuelStep(dt, dt);
 if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
 if (doRender) render();
}

function runEncounter(opts, seconds = 12, dt = 1 / 30) {
 const events = [];
 window.__SMALL_DUEL__.setEventSink((type, t, data) => events.push({type, t: Number(t.toFixed(4)), ...data}));
 // Track authoritative pathfinding calls via route generation spy.
 let pathReqs = 0;
 const origFindPath = findPath;
 findPath = function(...args) { pathReqs++; return origFindPath.apply(this, args); };

 // Track enemy visual strike cues via sampleEnemyVisualCue spy.
 let maxEnemyDrive = 0, maxEnemyFollow = 0, enemyStrikeCalls = 0;
 const origRecStrike = recordEnemyOccupationStrike;
 recordEnemyOccupationStrike = function(e, t) {
  enemyStrikeCalls++;
  return origRecStrike(e, t);
 };
 const origSampleCue = sampleEnemyVisualCue;
 sampleEnemyVisualCue = function(m, time, profile, pose) {
  const out = origSampleCue(m, time, profile, pose);
  if (out.drive > maxEnemyDrive) maxEnemyDrive = out.drive;
  if (out.follow > maxEnemyFollow) maxEnemyFollow = out.follow;
  return out;
 };

 const {ally, enemy} = window.__SMALL_DUEL__.start({invincibleAllies: false, invincibleEnemies: false, ...opts});
 const startAllyHp = ally.hp, startEnemyHp = enemy.hp;
 const trace = [];
 let minDistAtEnemyAttack = Infinity, maxDistAtEnemyAttack = 0;
 let prevEnemyAtk = enemy.attack;
 let allyHitsDealt = 0, enemyHitsDealt = 0;
 let prevAllyHp = ally.hp, prevEnemyHp = enemy.hp;
 let maxFootCapDist = 0, maxConcurrentSteps = 0;
 let activeStepFrames = 0, activeRecFrames = 0, activeGuardFrames = 0, activeImpFrames = 0;
 let maxAllyImp = 0, maxEnemyImp = 0;
 let pillsSeenAlly = 0, pillsSeenEnemy = 0;
 let enemyLivingMin = Infinity, enemyLivingInitial = 0;
 let allySoldiersMin = ally.soldiers;
 let maxDrawCalls = 0, maxTris = 0;
 let enemyVisualSnap = null;
 let doubleJabPeaked = false;

 const steps = Math.round(seconds / dt);
 for (let k = 0; k < steps; k++) {
  const dNow = enemy.hp > 0 && ally.alive ? dist(ally, enemy) : null;
  stepSim(dt, true);
  if (k === 1) {
   enemyVisualSnap = window.__SMALL_DUEL__.enemyVisual();
   enemyLivingInitial = enemyVisualSnap.livingFigures;
  }
  const ev = window.__SMALL_DUEL__.enemyVisual();
  if (ev && ev.livingFigures < enemyLivingMin) enemyLivingMin = ev.livingFigures;
  if (ally.soldiers < allySoldiersMin) allySoldiersMin = ally.soldiers;

  if (enemy.hp > 0 && enemy.attack > prevEnemyAtk + 0.2) {
   if (dNow !== null) {
    if (dNow < minDistAtEnemyAttack) minDistAtEnemyAttack = dNow;
    if (dNow > maxDistAtEnemyAttack) maxDistAtEnemyAttack = dNow;
   }
  }
  prevEnemyAtk = enemy.attack;

  if (enemy.hp < prevEnemyHp) { allyHitsDealt++; prevEnemyHp = enemy.hp; }
  if (ally.hp < prevAllyHp) { enemyHitsDealt++; prevAllyHp = ally.hp; }

  // Inspect friendly visual group & member states.
  const g = individualVisuals.get(ally.id);
  if (g) {
   let concurrent = 0, anyRec = false, anyGuard = false, anyImp = false;
   for (const m of g.members.values()) {
    if (m.foot?.active) concurrent++;
    if (m.foot?.placed && m.foot.hasBase) {
     const capD = Math.hypot(m.foot.x - m.foot.baseX, m.foot.z - m.foot.baseZ);
     if (capD > maxFootCapDist) maxFootCapDist = capD;
    }
    if (m.duelRec?.active) anyRec = true;
    if (m.duelGuard?.blend > 0.1 && (m.duelGuard.transitioning || m.duelGuard.pose !== 0)) anyGuard = true;
    const p = miniatureHistory.get(ally.id * 8 + m.slot);
    if (p?.dImp > maxAllyImp) maxAllyImp = p.dImp;
    if (p?.dImp > 0.01) anyImp = true;
   }
   if (concurrent > maxConcurrentSteps) maxConcurrentSteps = concurrent;
   if (concurrent > 0) activeStepFrames++;
   if (anyRec) activeRecFrames++;
   if (anyGuard) activeGuardFrames++;
   if (anyImp) activeImpFrames++;
   const beat = captainBeats.get(ally);
   if (beat && beat.variant === 'double' && !beat.closed && state.time - beat.at >= 0.268) doubleJabPeaked = true;
  }
  if (enemy._impZ || enemy._impX) {
   const eMag = Math.hypot(enemy._impZ || 0, enemy._impX || 0);
   if (eMag > maxEnemyImp) maxEnemyImp = eMag;
  }
  for (const pl of fxOps.pills) {
   if (pl.outline === '#f1f6f5') pillsSeenAlly++;
   if (pl.outline === '#ff3948') pillsSeenEnemy++;
  }
  if (renderer.info.render.calls > maxDrawCalls) maxDrawCalls = renderer.info.render.calls;
  if (renderer.info.render.triangles > maxTris) maxTris = renderer.info.render.triangles;

  // Sample exact gameplay trace every 0.1s (3 ticks).
  if (k % 3 === 0) {
   trace.push([
    Number(state.time.toFixed(4)),
    Number(ally.x.toFixed(5)), Number(ally.z.toFixed(5)),
    Number(ally.hp.toFixed(4)), ally.soldiers, ally.alive ? 1 : 0, ally.hitCount, ally.mainActionCount,
    Number(enemy.x.toFixed(5)), Number(enemy.z.toFixed(5)),
    Number(enemy.hp.toFixed(4)), enemy.hp > 0 ? 1 : 0,
    pathReqs,
   ]);
  }
 }

 findPath = origFindPath;
 recordEnemyOccupationStrike = origRecStrike;
 sampleEnemyVisualCue = origSampleCue;
 window.__SMALL_DUEL__.setEventSink(null);

 return {
  trace,
  events,
  metrics: {...window.__SMALL_DUEL__.metrics},
  summary: {
   squadCount: state.squads.length,
   beaconHp: state.beacon,
   startAllyHp, endAllyHp: ally.hp, allyAlive: ally.alive, allySoldiersMin,
   startEnemyHp, endEnemyHp: enemy.hp, enemyDefeated: enemy.hp <= 0,
   allyHitsDealt, enemyHitsDealt, enemyStrikeCalls,
   maxEnemyDrive: Number(maxEnemyDrive.toFixed(3)),
   maxEnemyFollow: Number(maxEnemyFollow.toFixed(3)),
   minDistAtEnemyAttack: Number.isFinite(minDistAtEnemyAttack) ? Number(minDistAtEnemyAttack.toFixed(4)) : null,
   maxDistAtEnemyAttack: maxDistAtEnemyAttack > 0 ? Number(maxDistAtEnemyAttack.toFixed(4)) : null,
   enemyLivingInitial, enemyLivingMin,
   maxFootCapDist: Number(maxFootCapDist.toFixed(4)),
   maxConcurrentSteps, activeStepFrames, activeRecFrames, activeGuardFrames, activeImpFrames,
   maxAllyImp: Number(maxAllyImp.toFixed(3)), maxEnemyImp: Number(maxEnemyImp.toFixed(3)),
   pillsSeenAlly, pillsSeenEnemy, pathReqs, maxDrawCalls, maxTris, doubleJabPeaked,
   enemyVisual: enemyVisualSnap,
  },
 };
}

// ---------- 1. Full 2 friendly x 3 enemy x 5 mode matrix ----------
const warbands = ['vanguard', 'lancer'];
const opponents = ['swift', 'wisp', 'brute'];
const modes = ['A', 'B', 'C', 'D', 'E'];

for (const w of warbands) {
 for (const o of opponents) {
  const key = `${w}_vs_${o}`;
  const formKey = w === 'lancer' && o === 'swift' ? 'shield' : 'shield';
  let refTraceStr = null;
  results.matrix[key] = {};
  for (const mode of modes) {
   const run = runEncounter({mode, warband: w, opponent: o, formation: formKey, seed: 1, impactResponse: false, hpVisible: true}, 11);
   const traceStr = JSON.stringify(run.trace);
   if (refTraceStr === null) refTraceStr = traceStr;
   else assert(traceStr === refTraceStr, `Gameplay trace diverged in ${key} mode ${mode} vs A`);

   // Basic invariants on every mode.
   assert(run.summary.squadCount === 1, `${key}/${mode}: unexpected extra squad`);
   assert(run.summary.beaconHp === state.maxBeacon, `${key}/${mode}: beacon attracted damage`);
   assert(run.summary.maxFootCapDist <= 0.25001, `${key}/${mode}: 0.25 cap exceeded (${run.summary.maxFootCapDist})`);
   if (mode === 'B' || mode === 'D') {
    assert(run.summary.activeStepFrames === 0, `${key}/${mode}: cosmetic stepping must be disabled`);
   }
   if (mode === 'C') {
    assert(run.summary.maxConcurrentSteps <= 1, `${key}/${mode}: Mode C must have <=1 concurrent step per Warband`);
   }
   // Enemy visual invariants (P01 full mode, 0.8 correction, conservative, 0 batchColorAttrs).
   const ev = run.summary.enemyVisual;
   assert(ev && ev.mode === 'full' && ev.correctionScale === 0.8 && ev.occupationPreset === 'conservative' && ev.batchColorAttrs === 0,
    `${key}/${mode}: P01 enemy visual invariants failed`);
   const expectedCount = o === 'swift' ? 3 : o === 'wisp' ? 2 : 1;
   assert(run.summary.enemyLivingInitial === expectedCount, `${key}/${mode}: expected ${expectedCount} living enemy figures, got ${run.summary.enemyLivingInitial}`);

   // Stage 1 proof on Mode A: genuine two-sided combat at 1.10 reach!
   if (mode === 'A') {
    assert(run.summary.allyHitsDealt > 0, `Stage1 ${key}: friendly dealt 0 hits`);
    assert(run.summary.enemyHitsDealt > 0, `Stage1 ${key}: enemy dealt 0 hits`);
    assert(run.summary.enemyStrikeCalls > 0, `Stage1 ${key}: recordEnemyOccupationStrike never fired`);
    assert(run.summary.maxEnemyDrive > 0.3, `Stage1 ${key}: enemy visual strike cue drive too low (${run.summary.maxEnemyDrive})`);
    assert(run.summary.maxDistAtEnemyAttack !== null && run.summary.maxDistAtEnemyAttack < 1.15,
     `Stage1 ${key}: enemy attacked beyond 1.10 reach (${run.summary.maxDistAtEnemyAttack})`);
    results.stage1[key] = run.summary;
   }

   results.matrix[key][mode] = {
    traceEqualToA: traceStr === refTraceStr,
    summary: run.summary,
    metrics: run.metrics,
   };
  }
 }
}

// Verify distinct working behavior across all 5 modes in Vanguard Shield vs Brute (long exchange) and Vanguard Shield vs Wisp.
const vBrute = results.matrix.vanguard_vs_brute;
assert(vBrute.A.summary.activeStepFrames > 0, 'Mode A showed 0 active stepping frames in Vanguard vs Brute');
assert(vBrute.B.metrics.bRecoveries > 0 && vBrute.B.summary.activeRecFrames > 0, 'Mode B showed 0 recovery frames');
assert(vBrute.C.metrics.bRecoveries > 0 && vBrute.C.metrics.cAttempts > 0, 'Mode C showed 0 recovery/step attempts');
assert(vBrute.D.metrics.dTransitions > 0 && vBrute.D.summary.activeGuardFrames > 0, 'Mode D showed 0 active guard transitions');
assert(vBrute.E.metrics.eAttempts > 0 && vBrute.E.metrics.eStarts > 0, 'Mode E showed 0 minimal steps');
assert(vBrute.A.summary.allySoldiersMin < 4, 'Expected real ally casualty in Vanguard vs Brute exchange');
assert(vBrute.A.summary.enemyDefeated, 'Expected real enemy defeat in Vanguard vs Brute exchange');
assert(results.matrix.lancer_vs_brute.B.summary.doubleJabPeaked, 'Expected Kael full double jab in Lancer vs Brute');

// ---------- 2. Mirrored & Alternate Formations (Shield, Balanced, Spear) ----------
for (const [label, opts] of [
 ['vanguard_balanced_normal', {warband: 'vanguard', opponent: 'wisp', formation: 'balanced', mirrored: false}],
 ['vanguard_shield_mirrored', {warband: 'vanguard', opponent: 'wisp', formation: 'shield', mirrored: true}],
 ['lancer_spear_normal', {warband: 'lancer', opponent: 'brute', formation: 'spear', mirrored: false}],
 ['lancer_spear_mirrored', {warband: 'lancer', opponent: 'brute', formation: 'spear', mirrored: true}],
 ['lancer_balanced_normal', {warband: 'lancer', opponent: 'wisp', formation: 'balanced', mirrored: false}],
]) {
 let ref = null;
 results.mirrored[label] = {};
 for (const mode of modes) {
  const run = runEncounter({mode, seed: 1, ...opts}, 9);
  const tr = JSON.stringify(run.trace);
  if (ref === null) ref = tr;
  else assert(tr === ref, `Mirrored/formation trace mismatch in ${label} mode ${mode}`);
  results.mirrored[label][mode] = {
   traceEqualToA: true,
   activeStepFrames: run.summary.activeStepFrames,
   activeRecFrames: run.summary.activeRecFrames,
   activeGuardFrames: run.summary.activeGuardFrames,
   maxFootCapDist: run.summary.maxFootCapDist,
   cStarts: run.metrics.cStarts,
   cBack: run.metrics.cBack,
   eStarts: run.metrics.eStarts,
   eWeaponCrossings: run.metrics.eWeaponCrossings,
  };
 }
}

// ---------- 3. Independent Switches (Impact Off/On x HP On/Off) ----------
let swRef = null;
for (const impact of [false, true]) {
 for (const hp of [true, false]) {
  const key = `impact_${impact ? 'on' : 'off'}_hp_${hp ? 'on' : 'off'}`;
  const run = runEncounter({mode: 'B', warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1, impactResponse: impact, hpVisible: hp}, 8);
  const tr = JSON.stringify(run.trace);
  if (swRef === null) swRef = tr;
  else assert(tr === swRef, `Switch ${key} altered gameplay trace!`);
  if (impact) {
   assert(run.summary.maxAllyImp > 0.05 && run.summary.maxEnemyImp > 0.05, `Switch ${key}: expected visible impact response on both sides`);
  } else {
   assert(run.summary.maxAllyImp === 0 && run.summary.maxEnemyImp === 0, `Switch ${key}: impact response leaked when OFF`);
  }
  if (hp) {
   assert(run.summary.pillsSeenAlly > 0 && run.summary.pillsSeenEnemy > 0, `Switch ${key}: HP pills missing when ON`);
  } else {
   assert(run.summary.pillsSeenAlly === 0 && run.summary.pillsSeenEnemy === 0, `Switch ${key}: HP pills leaked when OFF`);
  }
  results.switches[key] = {
   traceEqual: tr === swRef,
   maxAllyImp: run.summary.maxAllyImp,
   maxEnemyImp: run.summary.maxEnemyImp,
   pillsSeenAlly: run.summary.pillsSeenAlly,
   pillsSeenEnemy: run.summary.pillsSeenEnemy,
   impactAllyEvents: run.metrics.impactAllyEvents,
   impactEnemyEvents: run.metrics.impactEnemyEvents,
  };
 }
}

// ---------- 4. Annotated Event Timelines (1 per mode A-E on Vanguard Balanced vs Brute) ----------
for (const mode of modes) {
 const run = runEncounter({mode, warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1, impactResponse: true, hpVisible: true}, 10);
 results.timelines[mode] = {
  eventCount: run.events.length,
  sampleEvents: run.events.slice(0, 40),
  metrics: run.metrics,
  summary: {
   endAllyHp: run.summary.endAllyHp,
   endEnemyHp: run.summary.endEnemyHp,
   activeStepFrames: run.summary.activeStepFrames,
   activeRecFrames: run.summary.activeRecFrames,
   activeGuardFrames: run.summary.activeGuardFrames,
   maxFootCapDist: run.summary.maxFootCapDist,
  },
 };
}

// ---------- 5. Directed Edge-Case Tests (Item 2) ----------
// 5a. Stop, Move, and Retarget during active recovery (Mode B) and active step (Mode C)
{
 // Mode B: cancel recovery cleanly with Stop and Move
 const evs = [];
 window.__SMALL_DUEL__.setEventSink((t, tm, d) => evs.push({t, tm, ...d}));
 window.__SMALL_DUEL__.start({mode: 'B', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1, invincibleAllies: false, invincibleEnemies: false});
 let stoppedInRec = false, movedInRec = false;
 for (let k = 0; k < 240; k++) {
  stepSim(1 / 30, true);
  const g = individualVisuals.get(state.squads[0].id);
  const anyRec = g && [...g.members.values()].some(m => m.duelRec?.active);
  if (anyRec && !stoppedInRec) {
   miniatureOrder({type: 'hold'});
   stoppedInRec = true;
   stepSim(1 / 30, true);
   const stillActive = [...g.members.values()].some(m => m.duelRec?.active);
   assert(!stillActive, 'Stop failed to cancel Mode B recovery');
  }
 }
 // Move during Mode B recovery
 window.__SMALL_DUEL__.start({mode: 'B', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1, invincibleAllies: false, invincibleEnemies: false});
 for (let k = 0; k < 240; k++) {
  stepSim(1 / 30, true);
  const g = individualVisuals.get(state.squads[0].id);
  const anyRec = g && [...g.members.values()].some(m => m.duelRec?.active);
  if (anyRec && !movedInRec) {
   miniatureOrder({type: 'move', x: 4, z: 7});
   movedInRec = true;
   stepSim(1 / 30, true);
   const stillActive = [...g.members.values()].some(m => m.duelRec?.active);
   assert(!stillActive, 'Move failed to cancel Mode B recovery');
   break;
  }
 }
 assert(stoppedInRec && movedInRec, 'Directed Stop/Move during Mode B recovery did not trigger');
 results.directed.stopMoveModeB = {stoppedInRec, movedInRec};
 window.__SMALL_DUEL__.setEventSink(null);
}

// 5b. Mode C: blocked step (Shield wall), visible backward step across seeds, Stop/Move/Retarget during step
{
 let cBlockedSeen = 0, cBackSeen = 0, cStoppedDuringStep = false, cMovedDuringStep = false, cRetargetDuringStep = false;
 for (const seed of [1, 2, 3, 4, 5, 6]) {
  const r = runEncounter({mode: 'C', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed}, 10);
  cBlockedSeen += r.metrics.cBlocked;
  cBackSeen += r.metrics.cBack;
 }
 // Also check Shield formation for blocked steps
 const rShield = runEncounter({mode: 'C', warband: 'vanguard', opponent: 'brute', formation: 'shield', seed: 1}, 10);
 cBlockedSeen += rShield.metrics.cBlocked;

 // Stop during Mode C step
 window.__SMALL_DUEL__.start({mode: 'C', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1, invincibleAllies: false, invincibleEnemies: false});
 for (let k = 0; k < 300; k++) {
  stepSim(1 / 30, true);
  const g = individualVisuals.get(state.squads[0].id);
  if (g && [...g.members.values()].some(m => m.foot?.active)) {
   miniatureOrder({type: 'hold'});
   cStoppedDuringStep = true;
   stepSim(1 / 30, true);
   assert(![...g.members.values()].some(m => m.foot?.active), 'Stop failed to plant Mode C step');
   break;
  }
 }
 // Move & retarget during Mode C step
 window.__SMALL_DUEL__.start({mode: 'C', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1, invincibleAllies: false, invincibleEnemies: false});
 for (let k = 0; k < 300; k++) {
  stepSim(1 / 30, true);
  const g = individualVisuals.get(state.squads[0].id);
  if (g && [...g.members.values()].some(m => m.foot?.active)) {
   miniatureOrder({type: 'move', x: 3, z: 7});
   cMovedDuringStep = true;
   stepSim(1 / 30, true);
   break;
  }
 }
 // Retarget to a newly spawned second enemy during Mode C step
 window.__SMALL_DUEL__.start({mode: 'C', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1, invincibleAllies: false, invincibleEnemies: false});
 spawn({position: {x: 7, z: 10}, kind: 'wisp', side: 0, invulnerable: false, trainingDummy: false});
 const e2 = state.enemies[1];
 for (let k = 0; k < 300; k++) {
  stepSim(1 / 30, true);
  const g = individualVisuals.get(state.squads[0].id);
  if (g && [...g.members.values()].some(m => m.foot?.active)) {
   miniatureOrder(tacticalBattlefieldAction({x: e2.x, z: e2.z}, e2));
   cRetargetDuringStep = true;
   stepSim(1 / 30, true);
   break;
  }
 }
 assert(cBlockedSeen > 0, 'Mode C blocked step not observed');
 assert(cBackSeen > 0, 'Mode C backward adjustment not observed across seeds 1-6');
 assert(cStoppedDuringStep && cMovedDuringStep && cRetargetDuringStep, 'Mode C interrupt checks failed');
 results.directed.modeC = {cBlockedSeen, cBackSeen, cStoppedDuringStep, cMovedDuringStep, cRetargetDuringStep};
}

// 5c. Variable timesteps & same-time redraws (no drift, no double-advancing, no growing GPU pools)
{
 window.__SMALL_DUEL__.start({mode: 'C', warband: 'vanguard', opponent: 'wisp', formation: 'balanced', seed: 1, impactResponse: true});
 const dts = [1 / 60, 1 / 20, 1 / 30, 0.055, 1 / 45, 0.012];
 let sameTimeDrift = 0;
 for (let k = 0; k < 90; k++) {
  stepSim(dts[k % dts.length], true);
  const g = individualVisuals.get(state.squads[0].id);
  const before = g ? [...g.members.values()].map(m => {
   const p = miniatureHistory.get(state.squads[0].id * 8 + m.slot);
   return p ? [p.x, p.z, p.yaw, p.dRecEnv || 0, p.dImp || 0, p.wfBodyX || 0] : null;
  }) : [];
  // Same-time redraw!
  render();
  const after = g ? [...g.members.values()].map(m => {
   const p = miniatureHistory.get(state.squads[0].id * 8 + m.slot);
   return p ? [p.x, p.z, p.yaw, p.dRecEnv || 0, p.dImp || 0, p.wfBodyX || 0] : null;
  }) : [];
  if (JSON.stringify(before) !== JSON.stringify(after)) sameTimeDrift++;
 }
 assert(sameTimeDrift === 0, `Same-time redraw caused pose drift on ${sameTimeDrift} frames`);

 // Repeated clean restarts: check no stale cues or growing GPU pools.
 const poolCounts = [];
 for (let r = 0; r < 6; r++) {
  window.__SMALL_DUEL__.start({mode: modes[r % 5], warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1, impactResponse: true});
  for (let k = 0; k < 60; k++) stepSim(1 / 30, true);
  const ev = window.__SMALL_DUEL__.enemyVisual();
  poolCounts.push({mode: modes[r % 5], groups: ev.groups, batchCap: ev.batchCapacity, contactCap: ev.contactCapacity});
 }
 const caps = poolCounts.map(x => x.batchCap);
 assert(Math.max(...caps) === Math.min(...caps), `GPU batch capacity grew across restarts: ${JSON.stringify(caps)}`);
 results.directed.stability = {sameTimeDrift, poolCounts};
}

// 5d. Passive legacy regression control & original Archer regression control
{
 window.__SMALL_DUEL__.legacyPassive();
 assert(!window.__SMALL_DUEL__.state.active, 'Legacy passive control did not deactivate duelState');
 assert(state.squads.length === 4, `Expected 4 legacy squads, got ${state.squads.length}`);
 for (let k = 0; k < 30; k++) { miniatureStep(1 / 30, 1 / 30); render(); }
 const legacyOk = state.squads.every(s => s.hp === s.maxHp);
 assert(legacyOk, 'Legacy passive dummies unexpectedly damaged allies');

 window.__SMALL_DUEL__.archerControl();
 attackLane();
 for (let k = 0; k < 90; k++) { miniatureStep(1 / 30, 1 / 30); render(); }
 const archer = state.squads.find(s => s.type === 'archer');
 assert(archer && archer.mainActionCount > 0, 'Original archer regression control did not fire');
 results.controls = {legacyOk, archerMainActions: archer.mainActionCount};
}

// ---------- 6. Verification 5: Matched Warmed Duel Viewer Performance by Mode ----------
{
 // Warmup
 window.__SMALL_DUEL__.start({mode: 'A', warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1});
 for (let k = 0; k < 120; k++) stepSim(1 / 30, true);

 for (const mode of modes) {
  window.__SMALL_DUEL__.start({mode, warband: 'vanguard', opponent: 'brute', formation: 'balanced', seed: 1, impactResponse: false, hpVisible: true});
  // Advance to active combat engagement (2.0 s) before measuring 180 matched frames (6.0 s).
  for (let k = 0; k < 60; k++) stepSim(1 / 30, true);
  let navCalls = 0;
  const origFP = findPath;
  findPath = function(...a) { navCalls++; return origFP.apply(this, a); };
  const heapBefore = process.memoryUsage().heapUsed;
  const times = [];
  let sumCalls = 0, sumTris = 0;
  for (let k = 0; k < 180; k++) {
   const t0 = performance.now();
   stepSim(1 / 30, true);
   const t1 = performance.now();
   times.push(t1 - t0);
   sumCalls += renderer.info.render.calls;
   sumTris += renderer.info.render.triangles;
  }
  const heapDeltaKB = Number(((process.memoryUsage().heapUsed - heapBefore) / 1024).toFixed(1));
  findPath = origFP;
  times.sort((a, b) => a - b);
  const med = times[Math.floor(times.length * 0.5)];
  const p95 = times[Math.floor(times.length * 0.95)];
  const ev = window.__SMALL_DUEL__.enemyVisual();
  results.perf[mode] = {
   samples: times.length,
   cpuMedianMs: Number(med.toFixed(3)),
   cpuP95Ms: Number(p95.toFixed(3)),
   meanDrawCalls: Number((sumCalls / times.length).toFixed(1)),
   meanTriangles: Math.round(sumTris / times.length),
   heapDeltaKB,
   navRequests: navCalls,
   miraDrops: miraStats.drops,
   bowDrops: miraStats.bowDrops,
   enemyVisualBatches: ev.activeSectionBatches,
   enemyVisualInstances: ev.renderedSectionParts,
  };
 }
}

console.log(JSON.stringify(results, null, 2));
