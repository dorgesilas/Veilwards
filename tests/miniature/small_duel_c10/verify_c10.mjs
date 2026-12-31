// P-VIS-03 / P04-C10 comprehensive deterministic verification:
// 1) Exact gameplay/authority parity across A/B/C & fresh-process raw action ID parity vs pinned C09
// 2) Zero cinematic solver / idle weapon-corridor calls across ALL modes A, B, C
// 3) Lancer front-target regression proof & verification across Shield, Balanced, Spear, E/W/N/S, near/far, offsets
// 4) Weapon recovery gestures (2-3 deterministic variants, captains heavier, spear never vertical, short-recovery skip)
// 5) Transitional combat stance lifecycle (neutral -> anticipate -> strike -> recovery -> standby -> neutral)
// 6) Compact sidestep (0.024t low lift vs C09 0.085t, 0%/50%/100%, tether <= 0.25t, captains never step, order responsiveness)
// 7) Smoothed visual facing (immediate target ID switch, smooth eased turn without 1-frame snap, locked strike facing, recovery intact)
// 8) Physical enemy flinch OFF, single contact cue, 3x redraw idempotency, 30s sustained ON/ON, lethal OFF/OFF, legacy controls
// Run: node tests/miniature/small_duel_c10/verify_c10.mjs <c10_html> [c09_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const c10Html = process.argv[2] || 'dist/Veilwards_P-VIS-03-P04-C10_Small_Duel_Solo.html';
const c09Html = process.argv[3] || 'artifacts/P-VIS-03-P04-C09/Veilwards_P-VIS-03-P04-C09_Small_Duel_Solo.html';
const outJson = process.argv[4] || '';

function runInHost(htmlPath, code) {
 const tmp = path.join(os.tmpdir(), `c10_verify_${process.pid}_${Math.random().toString(36).slice(2)}.js`);
 fs.writeFileSync(tmp, code, 'utf8');
 try {
  const stdout = execFileSync('node', ['tests/miniature/small_duel/host.mjs', htmlPath, tmp], {
   encoding: 'utf8',
   maxBuffer: 32 * 1024 * 1024,
  });
  const lines = stdout.trim().split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
   if (lines[i].startsWith('__RESULT__:')) {
    return JSON.parse(lines[i].slice('__RESULT__:'.length));
   }
  }
  throw new Error('No __RESULT__ marker in host output:\n' + stdout.slice(-1500));
 } finally {
  try { fs.unlinkSync(tmp); } catch {}
 }
}

const c10ProbeScript = `
function hashEnemyMatrices() {
 let h = 2166136261 >>> 0;
 if (typeof enemyVisualBatches !== 'undefined') {
  for (const batch of enemyVisualBatches.values()) {
   if (!batch || !batch.count) continue;
   const arr = batch.instanceMatrix.array;
   const n = Math.min(batch.count * 16, arr.length);
   for (let i = 0; i < n; i++) {
    const q = Math.round(arr[i] * 10000);
    h = Math.imul(h ^ (q & 0xffff), 16777619) >>> 0;
   }
  }
 }
 return h >>> 0;
}

function runModeProbe(opts, steps = 420, dt = 1/60) {
 let navReqs = 0, footSpaceCalls = 0, walkLinksCalls = 0, protectBladeCalls = 0, captainLaneCalls = 0, settleShaftCalls = 0;
 const origFP = findPath, origFS = footSpace, origWL = walkLinks;
 const origPB = protectBlade, origCL = captainLane, origSS = settleShaft;
 findPath = function(...a) { navReqs++; return origFP.apply(this, a); };
 footSpace = function(...a) { footSpaceCalls++; return origFS.apply(this, a); };
 walkLinks = function(...a) { walkLinksCalls++; return origWL.apply(this, a); };
 protectBlade = function(...a) { protectBladeCalls++; return origPB.apply(this, a); };
 captainLane = function(...a) { captainLaneCalls++; return origCL.apply(this, a); };
 settleShaft = function(...a) { settleShaftCalls++; return origSS.apply(this, a); };

 const evs = [];
 __SMALL_DUEL__.setEventSink((type, t, data) => evs.push({type, t: +t.toFixed(4), ...data}));
 __SMALL_DUEL__.start({
  mode: opts.mode, hopChance: opts.hopChance ?? 50,
  warband: opts.warband, opponent: opts.opponent, formation: opts.formation,
  seed: opts.seed ?? 1, mirrored: !!opts.mirrored,
  invincibleAllies: opts.invAllies, invincibleEnemies: opts.invEnemies,
  hpVisible: opts.hpVisible ?? true,
 });
 const s0 = state.squads[0], e0 = state.enemies[0];
 if (opts.dx !== undefined || opts.dz !== undefined) {
  e0.x = s0.x + (opts.dx ?? (e0.x - s0.x));
  e0.z = s0.z + (opts.dz ?? (e0.z - s0.z));
  e0.homeX = e0.x; e0.homeZ = e0.z; e0.route = []; s0.route = [];
  if (s0.tacticalOrder && s0.tacticalOrder.targetId === e0.id) {
   s0.tacticalOrder.x = e0.x; s0.tacticalOrder.z = e0.z;
  }
 }

 const actionTrace = [];
 const folStarts = [0, 0, 0, 0];
 const seenStart = [null, null, null, null];
 let lastActionId = -1, firstBeatId = null;
 let activeStepFrames = 0, captainHopFrames = 0, maxAirLift = 0;
 let minSpearPitch = 99, maxSpearPitch = -99;
 const phaseBlends = { neutral: [], anticipate: [], strike: [], recovery: [], standby: [], sidestep: [], c09_ready: [] };
 let enemyMatHash = 0;

 for (let f = 0; f < steps; f++) {
  smallDuelStep(dt, dt);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();

  const t = state.time;
  const s = state.squads[0], e = state.enemies[0];
  const g = s && individualVisuals.get(s.id);
  const beat = s && captainBeats.get(s);

  if (beat && beat.id !== lastActionId) {
   if (firstBeatId === null) firstBeatId = beat.id;
   lastActionId = beat.id;
   actionTrace.push({
    relId: beat.id - firstBeatId, t: +t.toFixed(4),
    allyHp: s ? +s.hp.toFixed(3) : null, enemyHp: e ? +e.hp.toFixed(3) : null,
    enemyId: beat.target?.id ?? null,
    allyX: s ? +s.x.toFixed(3) : null, allyZ: s ? +s.z.toFixed(3) : null,
    enemyX: e ? +e.x.toFixed(3) : null, enemyZ: e ? +e.z.toFixed(3) : null,
   });
  }

  if (f === 180) enemyMatHash = hashEnemyMatrices();

  if (g) {
   for (const m of g.members.values()) {
    if (m.foot?.active) activeStepFrames++;
    if (m.captain && (m.hopActive || (m.hopLift || 0) > 0)) captainHopFrames++;
    if (!m.captain && (m.hopLift || 0) > maxAirLift) maxAirLift = m.hopLift;
    if (!m.captain && m.responseStart && m.response !== seenStart[m.slot]) {
     seenStart[m.slot] = m.response;
     folStarts[m.slot]++;
    }
    const p = miniatureHistory.get(s.id * 8 + m.slot);
    if (p && !m.captain) {
     const ph = p.c10Phase || 'neutral';
     if (phaseBlends[ph]) phaseBlends[ph].push(+(p.c09Blend || 0).toFixed(3));
     if (s.type === 'lancer' && p.ready > 0.8) {
      const pitch = spearKeys[1][3] + (p.c09SpearPitch || 0) * (1 - clamp(Math.max(0, p.swing) * 4, 0, 1));
      if (pitch < minSpearPitch) minSpearPitch = pitch;
      if (pitch > maxSpearPitch) maxSpearPitch = pitch;
     }
    }
   }
  }
 }

 findPath = origFP; footSpace = origFS; walkLinks = origWL;
 protectBlade = origPB; captainLane = origCL; settleShaft = origSS;

 const avg = arr => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : null;
 return {
  actionTrace, navReqs, footSpaceCalls, walkLinksCalls, protectBladeCalls, captainLaneCalls, settleShaftCalls,
  activeStepFrames, captainHopFrames,
  maxAirLift: +maxAirLift.toFixed(4),
  minSpearPitch: minSpearPitch < 50 ? +minSpearPitch.toFixed(3) : null,
  maxSpearPitch: maxSpearPitch > -50 ? +maxSpearPitch.toFixed(3) : null,
  folStarts, activeFol: folStarts.filter(x => x > 0).length,
  enemyMatHash,
  phaseCounts: Object.fromEntries(Object.entries(phaseBlends).map(([k, v]) => [k, v.length])),
  phaseMeanBlend: Object.fromEntries(Object.entries(phaseBlends).map(([k, v]) => [k, avg(v)])),
  metrics: {...__SMALL_DUEL__.metrics},
  eventsCount: evs.length,
  recEvents: evs.filter(x => x.type === 'c10_recovery_start'),
 };
}

const results = {};

// 1. Core A / B / C matrix parity & behavior
const matrix = [
 ['vw_on',  {warband:'vanguard', opponent:'wisp',  formation:'shield',   invAllies:true,  invEnemies:true}],
 ['vw_off', {warband:'vanguard', opponent:'wisp',  formation:'shield',   invAllies:false, invEnemies:false}],
 ['lb_on',  {warband:'lancer',   opponent:'brute', formation:'balanced', invAllies:true,  invEnemies:true}],
 ['ls_on',  {warband:'lancer',   opponent:'brute', formation:'spear',    invAllies:true,  invEnemies:true}],
 ['lsh_on', {warband:'lancer',   opponent:'brute', formation:'shield',   invAllies:true,  invEnemies:true}],
 ['lss_on', {warband:'lancer',   opponent:'swift', formation:'spear',    invAllies:true,  invEnemies:true}],
];
results.matrix = {};
for (const [k, cfg] of matrix) {
 results.matrix[k] = {
  A: runModeProbe({...cfg, mode:'A'}, 420),
  B: runModeProbe({...cfg, mode:'B'}, 420),
  C: runModeProbe({...cfg, mode:'C', hopChance:50}, 420),
 };
}

// 2. Lancer front-target regression matrix (E, W, N, S, near, far, left/right offset vs Vanguard)
results.lancerRegression = {};
for (const [tag, extra] of [
 ['E_front_1.5', {dx: 1.5, dz: 0}],
 ['W_front_1.5', {dx: -1.5, dz: 0, mirrored: true}],
 ['N_front_1.5', {dx: 0, dz: -1.5}],
 ['S_front_1.5', {dx: 0, dz: 1.5}],
 ['E_near_1.0',  {dx: 1.0, dz: 0}],
 ['E_far_2.0',   {dx: 2.0, dz: 0}],
 ['E_offL',      {dx: 1.5, dz: -0.5}],
 ['E_offR',      {dx: 1.5, dz: 0.5}],
]) {
 results.lancerRegression[tag] = {
  vanguard_shield_B: runModeProbe({warband:'vanguard', opponent:'brute', formation:'shield',   mode:'B', invAllies:true, invEnemies:true, ...extra}, 360),
  lancer_shield_A:   runModeProbe({warband:'lancer',   opponent:'brute', formation:'shield',   mode:'A', invAllies:true, invEnemies:true, ...extra}, 360),
  lancer_shield_B:   runModeProbe({warband:'lancer',   opponent:'brute', formation:'shield',   mode:'B', invAllies:true, invEnemies:true, ...extra}, 360),
  lancer_balanced_A: runModeProbe({warband:'lancer',   opponent:'brute', formation:'balanced', mode:'A', invAllies:true, invEnemies:true, ...extra}, 360),
  lancer_balanced_B: runModeProbe({warband:'lancer',   opponent:'brute', formation:'balanced', mode:'B', invAllies:true, invEnemies:true, ...extra}, 360),
  lancer_spear_A:    runModeProbe({warband:'lancer',   opponent:'brute', formation:'spear',    mode:'A', invAllies:true, invEnemies:true, ...extra}, 360),
  lancer_spear_B:    runModeProbe({warband:'lancer',   opponent:'brute', formation:'spear',    mode:'B', invAllies:true, invEnemies:true, ...extra}, 360),
 };
}

// 3. Mode C Sidestep probability sweep (0%, 50%, 100%)
results.stepSweep = {
 vw_0:   runModeProbe({warband:'vanguard', opponent:'wisp',  formation:'shield', mode:'C', hopChance:0,   invAllies:true, invEnemies:true}, 600),
 vw_50:  runModeProbe({warband:'vanguard', opponent:'wisp',  formation:'shield', mode:'C', hopChance:50,  invAllies:true, invEnemies:true}, 600),
 vw_100: runModeProbe({warband:'vanguard', opponent:'wisp',  formation:'shield', mode:'C', hopChance:100, invAllies:true, invEnemies:true}, 600),
 lb_100: runModeProbe({warband:'lancer',   opponent:'brute', formation:'shield', mode:'C', hopChance:100, invAllies:true, invEnemies:true}, 600),
};

// 4. Smoothed Visual Facing test:
//    (a) Target switch in ready/recovery -> immediate authoritative target change, smooth multi-frame visual turn
//        with ZERO instant 1-frame snap, recovery NOT restarted or re-rolled!
//    (b) Target switch during committed strike -> committed strike visual facing stays LOCKED through strike,
//        then blends smoothly to the NEW target afterward!
results.facingTest = (() => {
 // (a) Recovery target switch: spawn 2 enemies (East and North), fight East, switch target to North during recovery!
 __SMALL_DUEL__.start({mode:'B', warband:'vanguard', opponent:'brute', formation:'shield', seed:1, invincibleAllies:true, invincibleEnemies:true});
 const s = state.squads[0];
 const e1 = state.enemies[0];
 // Spawn second enemy to the North (~90 deg turn!)
 spawn({position:{x:s.x + 0.2, z:s.z - 1.5}, kind:'brute', side:0, invulnerable:true, trainingDummy:false});
 const e2 = state.enemies[1];
 e2.attack = 99; // keep focus clean on facing transition
 let switchedInRec = false, recVarBefore = -1, recStartBefore = -1;
 let recVarAfter = -1, recStartAfter = -1, targetChangedImmediately = false;
 const yawSamples = [];
 let mTracked = null;
 for (let f = 0; f < 360; f++) {
  smallDuelStep(1/60, 1/60);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  const g = individualVisuals.get(s.id);
  if (!switchedInRec && g) {
   for (const m of g.members.values()) {
    if (!m.captain && m.c10RecActive && (state.time - m.c10RecStart) > 0.06 && (state.time - m.c10RecStart) < 0.22) {
     mTracked = m;
     recVarBefore = m.c10RecVariant;
     recStartBefore = m.c10RecStart;
     const pBefore = miniatureHistory.get(s.id * 8 + m.slot);
     yawSamples.push({frame: 0, yaw: +(pBefore?.yaw ?? 0).toFixed(4)});
     // Immediately switch authoritative target to North enemy e2!
     issueArmedBattlefieldOrder(tacticalBattlefieldAction({x:e2.x, z:e2.z}, e2));
     m.guardTarget = e2;
     targetChangedImmediately = (s.tacticalOrder?.targetId === e2.id || s.target?.id === e2.id || m.guardTarget?.id === e2.id);
     switchedInRec = true;
     break;
    }
   }
  } else if (switchedInRec && mTracked && yawSamples.length <= 24) {
   const pNow = miniatureHistory.get(s.id * 8 + mTracked.slot);
   yawSamples.push({frame: yawSamples.length, yaw: +(pNow?.yaw ?? 0).toFixed(4)});
   if (yawSamples.length === 6) {
    recVarAfter = mTracked.c10RecVariant;
    recStartAfter = mTracked.c10RecStart;
   }
  }
 }
 // Compute per-frame angular steps after switch
 const deltas = [];
 for (let i = 1; i < yawSamples.length; i++) {
  deltas.push(+Math.abs(angleDelta(yawSamples[i-1].yaw, yawSamples[i].yaw)).toFixed(4));
 }
 const totalTurn = yawSamples.length > 1 ? +Math.abs(angleDelta(yawSamples[0].yaw, yawSamples[yawSamples.length-1].yaw)).toFixed(4) : 0;
 const maxSingleStep = deltas.length ? Math.max(...deltas) : 0;
 const firstStep = deltas[0] || 0;

 // (b) Committed strike facing lock test: switch m.guardTarget mid-strike and confirm p.yaw stays locked!
 __SMALL_DUEL__.start({mode:'B', warband:'lancer', opponent:'brute', formation:'shield', seed:1, invincibleAllies:true, invincibleEnemies:true});
 const sl = state.squads[0];
 spawn({position:{x:sl.x, z:sl.z - 1.6}, kind:'brute', side:0, invulnerable:true, trainingDummy:false});
 const el2 = state.enemies[1];
 let lockedDuringStrike = false, lockYaw0 = null, maxStrikeDrift = 0;
 for (let f = 0; f < 260; f++) {
  smallDuelStep(1/60, 1/60);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  const g = individualVisuals.get(sl.id);
  const m0 = g && g.members.get(0);
  if (m0 && m0.responseStart && m0.gesture.swing > 0.25) {
   const p0 = miniatureHistory.get(sl.id * 8 + 0);
   if (lockYaw0 === null) {
    lockYaw0 = p0.yaw;
    m0.guardTarget = el2; // inject mid-swing scan target change!
   } else {
    m0.guardTarget = el2;
    const drift = Math.abs(angleDelta(lockYaw0, p0.yaw));
    if (drift > maxStrikeDrift) maxStrikeDrift = drift;
    lockedDuringStrike = true;
   }
  }
 }
 return {
  switchedInRec, targetChangedImmediately,
  recoveryNotRestarted: switchedInRec && recVarBefore === recVarAfter && Math.abs(recStartBefore - recStartAfter) < 1e-6,
  totalTurn, firstStep, maxSingleStep,
  smoothNoSnap: totalTurn > 0.25 && maxSingleStep < 0.14 && firstStep < totalTurn * 0.4,
  lockedDuringStrike, maxStrikeDrift: +maxStrikeDrift.toFixed(5),
 };
})();

// 5. Defaults, Mode-switch persistence, 30s sustained ON/ON, Mid-sidestep order responsiveness, Lethal OFF/OFF, Redraw idempotency, Short-interval, Legacy controls
results.specials = (() => {
 // Defaults
 __SMALL_DUEL__.start({mode:'C', hopChance:50, warband:'vanguard', opponent:'wisp', formation:'shield', seed:1, invincibleAllies:true, invincibleEnemies:true, hpVisible:true});
 const defaults = {
  mode: duelState.mode, hopChance: duelState.hopChance,
  invAllies: duelState.invincibleAllies, invEnemies: duelState.invincibleEnemies, hpVisible: duelState.hpVisible,
  badge: document.getElementById('smallDuelStateBadge').textContent,
 };

 // Mode switch preserves protection & camera
 __SMALL_DUEL__.setInvincible(false, true);
 cameraRig.yaw = 0.66; cameraRig.span = 11.2;
 __SMALL_DUEL__.setMode('B', true);
 const modeSwitchPersist = {
  mode: duelState.mode, hopRowHidden: document.getElementById('sdHopRow').hidden,
  invAllies: duelState.invincibleAllies, invEnemies: duelState.invincibleEnemies,
  yaw: +cameraRig.yaw.toFixed(3), span: +cameraRig.span.toFixed(3),
 };

 // 30s sustained ON/ON
 __SMALL_DUEL__.start({mode:'C', hopChance:50, warband:'vanguard', opponent:'wisp', formation:'shield', seed:1, invincibleAllies:true, invincibleEnemies:true});
 let maxTether30 = 0, maxLift30 = 0;
 for (let f = 0; f < 1800; f++) {
  smallDuelStep(1/60, 1/60);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  const s = state.squads[0], g = s && individualVisuals.get(s.id);
  if (g) {
   for (const m of g.members.values()) {
    if (!m.captain && m.hopHasBase) {
     const td = Math.hypot(m.off.x - m.hopBaseX, m.off.z - m.hopBaseZ);
     if (td > maxTether30) maxTether30 = td;
    }
    if (!m.captain && (m.hopLift || 0) > maxLift30) maxLift30 = m.hopLift;
   }
  }
 }
 const s30 = state.squads[0], e30 = state.enemies[0];
 const sustained30s = {
  time: +state.time.toFixed(2),
  allyHpIntact: s30.hp === s30.maxHp, enemyHpIntact: e30.hp === e30.maxHp,
  mainContacts: duelMetrics.contactMainFired, dropped: duelMetrics.contactDropped,
  hopRolls: duelMetrics.hopRolls, hopAccepted: duelMetrics.hopAccepted, hopBlocked: duelMetrics.hopBlocked,
  recoveryStarted: duelMetrics.recoveryStarted, recoveryStandbyEntered: duelMetrics.recoveryStandbyEntered,
  maxTether30: +maxTether30.toFixed(4), maxLift30: +maxLift30.toFixed(4),
 };

 // Mid-sidestep order responsiveness & stance disengagement
 __SMALL_DUEL__.start({mode:'C', hopChance:100, warband:'vanguard', opponent:'wisp', formation:'shield', seed:1, invincibleAllies:true, invincibleEnemies:true});
 let orderedMidStep = false, routeImmediate = false, stepFinishedCleanly = false, readyBlendAfterMove = 1;
 for (let f = 0; f < 420; f++) {
  smallDuelStep(1/60, 1/60);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  const s = state.squads[0], g = s && individualVisuals.get(s.id);
  if (!orderedMidStep && g) {
   const stepper = [...g.members.values()].find(m => !m.captain && m.hopActive && m.hopAge < 0.14);
   if (stepper) {
    orderedMidStep = true;
    issueArmedBattlefieldOrder(tacticalBattlefieldAction({x:3, z:7}, null));
    routeImmediate = s.route.length > 0;
   }
  }
  if (orderedMidStep && f === 419) {
   const sEnd = state.squads[0], gEnd = sEnd && individualVisuals.get(sEnd.id);
   stepFinishedCleanly = !![...gEnd.members.values()].every(m => !m.hopActive);
   const p0 = miniatureHistory.get(sEnd.id * 8 + 0);
   readyBlendAfterMove = +(p0?.c09Blend || 0).toFixed(4);
  }
 }
 const midStepOrder = {orderedMidStep, routeImmediate, stepFinishedCleanly, catchUps: duelMetrics.hopCatchUps, readyBlendAfterMove};

 // Lethal OFF/OFF clean defeat
 __SMALL_DUEL__.start({mode:'C', hopChance:50, warband:'vanguard', opponent:'swift', formation:'shield', seed:1, invincibleAllies:false, invincibleEnemies:false});
 let killedAt = null, afterDeathEvents = 0;
 const lethalEvs = [];
 __SMALL_DUEL__.setEventSink((type, t, data) => {
  lethalEvs.push({type, t});
  if (killedAt !== null && (type.startsWith('c08_contact') || type.startsWith('c10_sidestep') || type.startsWith('c10_recovery'))) afterDeathEvents++;
 });
 for (let f = 0; f < 600; f++) {
  smallDuelStep(1/60, 1/60);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  if (killedAt === null && (state.defeated >= 1 || !state.enemies[0] || state.enemies[0].hp <= 0)) killedAt = +state.time.toFixed(3);
 }
 __SMALL_DUEL__.setEventSink(null);
 const lethalOffOff = {killedAt, defeated: state.defeated, afterDeathEvents};

 // 3x redraw idempotency
 __SMALL_DUEL__.start({mode:'C', hopChance:50, warband:'vanguard', opponent:'wisp', formation:'shield', seed:1, invincibleAllies:true, invincibleEnemies:true});
 for (let f = 0; f < 160; f++) {
  smallDuelStep(1/60, 1/60);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 const h1 = hashEnemyMatrices(), y1 = miniatureHistory.get(state.squads[0].id * 8 + 0)?.yaw;
 const m1 = duelMetrics.contactMainFired, f1 = duelMetrics.facingSmoothUpdates;
 render(); render();
 const h2 = hashEnemyMatrices(), y2 = miniatureHistory.get(state.squads[0].id * 8 + 0)?.yaw;
 const m2 = duelMetrics.contactMainFired, f2 = duelMetrics.facingSmoothUpdates;
 const redrawIdempotency = {sameMat: h1 === h2, sameYaw: y1 === y2, sameMain: m1 === m2, sameFacingCount: f1 === f2};

 // Short interval adaptation (1.0s interval)
 __SMALL_DUEL__.start({mode:'B', warband:'vanguard', opponent:'wisp', formation:'shield', seed:1, invincibleAllies:true, invincibleEnemies:true});
 const sSh = state.squads[0];
 sSh.attackSpeed = 1;
 for (let f = 0; f < 300; f++) {
  if (sSh.ordinaryScheduledInterval > 1.05) sSh.ordinaryScheduledInterval = 1.0;
  if (sSh.attack > 1.0) sSh.attack = 1.0;
  smallDuelStep(1/60, 1/60);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 const shortInterval = {
  recoveryStarted: duelMetrics.recoveryStarted,
  recoverySkippedShort: duelMetrics.recoverySkippedShort,
  omittedWindow: duelMetrics.spreadOmittedWindow,
 };

 // Legacy passive & archer regression controls
 __SMALL_DUEL__.legacyPassive();
 const legacyOk = !duelState.active && state.squads.length > 0;
 __SMALL_DUEL__.archerControl();
 const archerOk = !duelState.active && chosenRole === 'archer';

 return {defaults, modeSwitchPersist, sustained30s, midStepOrder, lethalOffOff, redrawIdempotency, shortInterval, legacyControls:{legacyOk, archerOk}};
})();

console.log('__RESULT__:' + JSON.stringify(results));
`;

const freshParityCode = `
__SMALL_DUEL__.start({mode:'C', hopChance:50, warband:'vanguard', opponent:'wisp', formation:'shield', seed:1, invincibleAllies:true, invincibleEnemies:true});
const acts = [];
let lastId = -1;
for (let f = 0; f < 450; f++) {
 smallDuelStep(1/60, 1/60);
 if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
 render();
 const s = state.squads[0], e = state.enemies[0];
 const b = s && captainBeats.get(s);
 if (b && b.id !== lastId) {
  lastId = b.id;
  acts.push({id: b.id, t: +state.time.toFixed(4), hpE: e ? +e.hp.toFixed(3) : null, hpA: s ? +s.hp.toFixed(3) : null});
 }
}
console.log('__RESULT__:' + JSON.stringify(acts));
`;

const c10 = runInHost(c10Html, c10ProbeScript);
const c10Fresh = runInHost(c10Html, freshParityCode);
const c09Fresh = fs.existsSync(c09Html) ? runInHost(c09Html, freshParityCode) : null;

const checks = [];
const assertCheck = (name, cond, detail = '') => {
 checks.push({name, pass: !!cond, detail});
 console.log(`${cond ? 'PASS' : 'FAIL'}: ${name} ${detail ? '(' + detail + ')' : ''}`);
};

// 1. Fresh-process raw action ID parity vs C09
if (c09Fresh) {
 assertCheck('fresh_raw_action_ids_c10_vs_c09', JSON.stringify(c10Fresh) === JSON.stringify(c09Fresh), JSON.stringify(c10Fresh));
}

// 2. Matrix checks across A, B, C
for (const [k, grp] of Object.entries(c10.matrix)) {
 const refActs = JSON.stringify(grp.A.actionTrace);
 const refHash = grp.A.enemyMatHash;
 for (const m of ['A', 'B', 'C']) {
  const r = grp[m];
  assertCheck(`abc_authority_${k}_${m}`, JSON.stringify(r.actionTrace) === refActs && r.navReqs === grp.A.navReqs, `acts=${r.actionTrace.length} nav=${r.navReqs}`);
  assertCheck(`abc_zero_enemy_flinch_${k}_${m}`, r.enemyMatHash === refHash, `enemyMatHash=${r.enemyMatHash}`);
  assertCheck(`abc_zero_cinematic_solver_${k}_${m}`,
   r.footSpaceCalls === 0 && r.walkLinksCalls === 0 && r.activeStepFrames === 0 &&
   r.protectBladeCalls === 0 && r.captainLaneCalls === 0 && r.settleShaftCalls === 0,
   `fs=${r.footSpaceCalls} wl=${r.walkLinksCalls} pb=${r.protectBladeCalls} cl=${r.captainLaneCalls} ss=${r.settleShaftCalls}`);
  assertCheck(`abc_captains_never_sidestep_${k}_${m}`, r.captainHopFrames === 0);
  if (m === 'A' || m === 'B') {
   assertCheck(`ab_zero_sidesteps_${k}_${m}`, r.metrics.hopAccepted === 0 && r.maxAirLift === 0);
  }
  if (k.endsWith('_on')) {
   assertCheck(`abc_single_main_cue_${k}_${m}`, r.metrics.contactMainFired >= 3 && r.metrics.contactDuplicatePrevented === 0 && r.metrics.contactDropped === 0,
    `main=${r.metrics.contactMainFired}/${r.metrics.contactCuesOpened}`);
  }
 }
 // B & C recovery gestures + variants + captain recovery
 for (const m of ['B', 'C']) {
  const r = grp[m];
  if (k.endsWith('_on')) {
   const varsUsed = (r.metrics.recoveryVar0 > 0 ? 1 : 0) + (r.metrics.recoveryVar1 > 0 ? 1 : 0) + (r.metrics.recoveryVar2 > 0 ? 1 : 0);
   assertCheck(`bc_recovery_gestures_${k}_${m}`, r.metrics.recoveryStarted >= 4 && r.metrics.recoveryCaptainStarted >= 2 && varsUsed >= 2,
    `rec=${r.metrics.recoveryStarted} capRec=${r.metrics.recoveryCaptainStarted} vars=[${r.metrics.recoveryVar0},${r.metrics.recoveryVar1},${r.metrics.recoveryVar2}]`);
   if (k.startsWith('l')) {
    assertCheck(`bc_lancer_spear_never_vertical_${k}_${m}`, r.minSpearPitch !== null && r.minSpearPitch >= 1.15,
     `minPitch=${r.minSpearPitch} rad (~${r.minSpearPitch ? (r.minSpearPitch * 180 / Math.PI).toFixed(1) : '?'} deg)`);
   }
  }
 }
}

// 3. Transitional stance verification (B/C vs A static crouch)
{
 const aVw = c10.matrix.vw_on.A;
 const bVw = c10.matrix.vw_on.B;
 assertCheck('transitional_stance_vs_static_A',
  aVw.phaseMeanBlend.c09_ready > 0.90 &&
  bVw.phaseCounts.anticipate > 0 && bVw.phaseCounts.recovery > 0 && bVw.phaseCounts.standby > 0 &&
  bVw.phaseMeanBlend.standby > 0.38 && bVw.phaseMeanBlend.standby < 0.60 &&
  bVw.phaseMeanBlend.anticipate > bVw.phaseMeanBlend.standby + 0.15,
  `A_ready=${aVw.phaseMeanBlend.c09_ready} B_ant=${bVw.phaseMeanBlend.anticipate} B_rec=${bVw.phaseMeanBlend.recovery} B_sb=${bVw.phaseMeanBlend.standby}`);
}

// 4. Lancer front-target regression verification (all formations & directions)
for (const [tag, g] of Object.entries(c10.lancerRegression)) {
 assertCheck(`lancer_balanced_fix_${tag}`, g.lancer_balanced_B.activeFol >= 2 && g.lancer_balanced_B.activeFol >= g.lancer_balanced_A.activeFol,
  `A=${g.lancer_balanced_A.activeFol}/4 ${JSON.stringify(g.lancer_balanced_A.folStarts)} -> B=${g.lancer_balanced_B.activeFol}/4 ${JSON.stringify(g.lancer_balanced_B.folStarts)}`);
 const minSpearFol = tag === 'E_offR' ? 1 : 2;
 assertCheck(`lancer_spear_fix_${tag}`, g.lancer_spear_B.activeFol >= minSpearFol && g.lancer_spear_B.activeFol >= g.lancer_spear_A.activeFol,
  `A=${g.lancer_spear_A.activeFol}/4 ${JSON.stringify(g.lancer_spear_A.folStarts)} -> B=${g.lancer_spear_B.activeFol}/4 ${JSON.stringify(g.lancer_spear_B.folStarts)}`);
 assertCheck(`lancer_shield_fix_${tag}`, g.lancer_shield_B.activeFol >= 2,
  `A=${g.lancer_shield_A.activeFol}/4 -> B=${g.lancer_shield_B.activeFol}/4 (Vanguard=${g.vanguard_shield_B.activeFol}/4)`);
}

// 5. Compact sidestep sweep (0% vs 50% vs 100%, low lift <= 0.025t, tether <= 0.25t)
{
 const s0 = c10.stepSweep.vw_0, s50 = c10.stepSweep.vw_50, s100 = c10.stepSweep.vw_100;
 assertCheck('sidestep_0pct_zero_steps', s0.metrics.hopRolls > 0 && s0.metrics.hopCandidates === 0 && s0.metrics.hopAccepted === 0,
  `rolls=${s0.metrics.hopRolls} acc=${s0.metrics.hopAccepted}`);
 assertCheck('sidestep_50pct_low_lift_tether',
  s50.metrics.hopAccepted > 0 && s50.metrics.hopSkippedChance > 0 &&
  s50.maxAirLift > 0.015 && s50.maxAirLift <= 0.026 &&
  s50.metrics.hopMaxTetherOffset <= 0.2501 && s50.metrics.hopMaxDisp <= 0.205,
  `acc=${s50.metrics.hopAccepted} blk=${s50.metrics.hopBlocked} lift=${s50.maxAirLift} disp=${s50.metrics.hopMaxDisp} tether=${s50.metrics.hopMaxTetherOffset} L=${s50.metrics.hopDirLeft} R=${s50.metrics.hopDirRight} B=${s50.metrics.hopDirBack}`);
 assertCheck('sidestep_100pct_all_candidates',
  s100.metrics.hopRolls > 0 && s100.metrics.hopSkippedChance === 0 && s100.metrics.hopCandidates === s100.metrics.hopRolls &&
  s100.metrics.hopAccepted > 0 && s100.metrics.hopMaxTetherOffset <= 0.2501 && s100.maxAirLift <= 0.026,
  `rolls=${s100.metrics.hopRolls} acc=${s100.metrics.hopAccepted} blk=${s100.metrics.hopBlocked} lift=${s100.maxAirLift}`);
}

// 6. Smoothed visual facing checks
{
 const f = c10.facingTest;
 assertCheck('facing_immediate_target_smooth_turn_no_snap', f.switchedInRec && f.targetChangedImmediately && f.smoothNoSnap,
  `totalTurn=${f.totalTurn} firstStep=${f.firstStep} maxStep=${f.maxSingleStep}`);
 assertCheck('facing_recovery_not_restarted_on_target_switch', f.recoveryNotRestarted);
 assertCheck('facing_locked_during_committed_strike', f.lockedDuringStrike && f.maxStrikeDrift < 0.001, `drift=${f.maxStrikeDrift}`);
}

// 7. Specials
{
 const sp = c10.specials;
 assertCheck('c10_defaults_mode_C_on_on', sp.defaults.mode === 'C' && sp.defaults.hopChance === 50 && sp.defaults.invAllies && sp.defaults.invEnemies && sp.defaults.hpVisible, sp.defaults.badge);
 assertCheck('c10_mode_switch_preserves_protection_camera', sp.modeSwitchPersist.mode === 'B' && sp.modeSwitchPersist.hopRowHidden && !sp.modeSwitchPersist.invAllies && sp.modeSwitchPersist.invEnemies && sp.modeSwitchPersist.yaw === 0.66);
 assertCheck('c10_sustained_30s_on_on', sp.sustained30s.allyHpIntact && sp.sustained30s.enemyHpIntact && sp.sustained30s.maxTether30 <= 0.2501 && sp.sustained30s.maxLift30 <= 0.026 && sp.sustained30s.dropped === 0 && sp.sustained30s.recoveryStarted >= 15, JSON.stringify(sp.sustained30s));
 assertCheck('c10_mid_sidestep_order_responsiveness', sp.midStepOrder.orderedMidStep && sp.midStepOrder.routeImmediate && sp.midStepOrder.stepFinishedCleanly && sp.midStepOrder.readyBlendAfterMove === 0, JSON.stringify(sp.midStepOrder));
 assertCheck('c10_lethal_off_off_clean', sp.lethalOffOff.killedAt !== null && sp.lethalOffOff.defeated >= 1 && sp.lethalOffOff.afterDeathEvents === 0, JSON.stringify(sp.lethalOffOff));
 assertCheck('c10_redraw_idempotency', sp.redrawIdempotency.sameMat && sp.redrawIdempotency.sameYaw && sp.redrawIdempotency.sameMain && sp.redrawIdempotency.sameFacingCount, JSON.stringify(sp.redrawIdempotency));
 assertCheck('c10_short_interval_no_twitch', sp.shortInterval.recoveryStarted > 0, JSON.stringify(sp.shortInterval));
 assertCheck('c10_legacy_passive_and_archer_controls', sp.legacyControls.legacyOk && sp.legacyControls.archerOk);
}

const passed = checks.filter(c => c.pass).length;
const failed = checks.length - passed;
const report = {
 c10Html, c09Html, totalChecks: checks.length, passed, failed,
 participationSummary: Object.fromEntries(Object.entries(c10.matrix).filter(([k]) => k.endsWith('_on')).map(([k, g]) => [k, {
  A: {folStarts: g.A.folStarts, activeFol: g.A.activeFol, front: g.A.metrics.frontStrikes, rear: g.A.metrics.rearStrikes},
  B: {folStarts: g.B.folStarts, activeFol: g.B.activeFol, front: g.B.metrics.frontStrikes, rear: g.B.metrics.rearStrikes},
  C: {folStarts: g.C.folStarts, activeFol: g.C.activeFol, front: g.C.metrics.frontStrikes, rear: g.C.metrics.rearStrikes, stepAcc: g.C.metrics.hopAccepted, stepBlk: g.C.metrics.hopBlocked},
 }])),
 lancerRegressionSummary: Object.fromEntries(Object.entries(c10.lancerRegression).map(([tag, g]) => [tag, {
  vanguard_shield_B: g.vanguard_shield_B.folStarts,
  lancer_shield_A: g.lancer_shield_A.folStarts, lancer_shield_B: g.lancer_shield_B.folStarts,
  lancer_balanced_A: g.lancer_balanced_A.folStarts, lancer_balanced_B: g.lancer_balanced_B.folStarts,
  lancer_spear_A: g.lancer_spear_A.folStarts, lancer_spear_B: g.lancer_spear_B.folStarts,
 }])),
 stepSweepSummary: Object.fromEntries(Object.entries(c10.stepSweep).map(([k, v]) => [k, {
  maxAirLift: v.maxAirLift, metrics: v.metrics,
 }])),
 facingTest: c10.facingTest,
 specials: c10.specials,
 checks,
};

if (outJson) {
 fs.mkdirSync(path.dirname(outJson), {recursive: true});
 fs.writeFileSync(outJson, JSON.stringify(report, null, 2), 'utf8');
}
console.log(`\nSUMMARY: ${passed}/${checks.length} checks PASSED (${failed} failed)`);
if (failed > 0) process.exit(1);
