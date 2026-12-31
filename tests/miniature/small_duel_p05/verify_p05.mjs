// Comprehensive deterministic verification suite for P-VIS-03 / P05-ARCHER.
// Verifies authority parity across A/B/C, zero legacy footwork in B/C, all 6 Archer
// animation phases, 25-30 deg aiming elevation, compact draw, deliberate recovery,
// slight forward-ready lean, smooth visual facing & target-switch interruption,
// 0%/25%/100% compact one-joint follower sidestep (zero hop, zero captain step),
// regiment desynchronization, 3x redraw idempotency, 30s ON/ON stability, and lethal OFF/OFF.
//
// Run: node tests/miniature/small_duel_p05/verify_p05.mjs [p05_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const targetHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P05_Archer_Solo.html';
const outJson = process.argv[3] || '';

const script = `
const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT FAIL: ' + msg); };
const results = {};

// 1. Default UI/state contract check
{
 const snap = window.__P05_ARCHER__.snapshot();
 const badge = document.getElementById('smallDuelStateBadge')?.textContent || '';
 assert(snap.mode === 'C', 'default mode must be C, got ' + snap.mode);
 assert(snap.stepChance === 25, 'default stepChance must be 25, got ' + snap.stepChance);
 assert(snap.squadKind === 'regiment5', 'default squadKind must be regiment5');
 assert(snap.opponent === 'brute', 'default opponent must be brute');
 assert(snap.formation === 'balanced', 'default formation must be balanced');
 assert(snap.invincibleAllies === true && snap.invincibleEnemies === true, 'default invincibility must be ON/ON');
 assert(snap.hpVisible === true, 'default HP must be On');
 assert(badge.includes('C · Preparation + sidestep (25%)'), 'unexpected default badge: ' + badge);
 results.defaults = {mode: snap.mode, stepChance: snap.stepChance, badge, pass: true};
}

// Helper to run a full deterministic scenario and collect authority + visual traces
function runScenario(opts, frames) {
 let fsCalls = 0, bfCalls = 0, navReqs = 0;
 const _fs = footSpace; footSpace = function(...a){ fsCalls++; return _fs.apply(this,a); };
 const _bf = bowFooting; bowFooting = function(...a){ bfCalls++; return _bf.apply(this,a); };
 const _fp = findPath; findPath = function(...a){ navReqs++; return _fp.apply(this,a); };
 const shotTimes = [];
 const flightTargets = [];
 const _ls = launchStreak;
 launchStreak = function(p, b, origin) {
  if (b && b.shot) flightTargets.push({t: +(state.time).toFixed(4), x: +(b.shot.x).toFixed(3), z: +(b.shot.z).toFixed(3), id: b.shot.id});
  return _ls.apply(this, arguments);
 };
 const phases = new Set();
 let minSbRaise = 9, maxSbPull = 0, maxSbHand = 0, minSbHand = 9;
 let minRecHand = 9, maxElev = 0, maxPull = 0, maxLean = 0;
 let maxBodyLift = 0, maxBootSide = 0, maxBootLift = 0, maxCarry = 0, captainSteps = 0;
 let desyncFrames = 0;

 const seenShots = new Set();
 try {
  window.__P05_ARCHER__.start(opts);
  for (let k = 0; k < frames; k++) {
   p05Step(1 / 30, 1 / 30);
   if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
   render();
   const liveSquads = state.squads.filter(u => u.alive && !u.retired);
   const raisesThisFrame = new Set();
   for (const s of liveSquads) {
    const sh = bowOrders.get(s);
    if (sh && !seenShots.has(sh)) {
     seenShots.add(sh);
     shotTimes.push({squadId: s.id, targetId: sh.id, at: +(sh.at).toFixed(4), interval: +(sh.interval).toFixed(4)});
    }
    const g = individualVisuals.get(s.id);
    if (!g) continue;
    for (const m of g.members.values()) {
     if (m.p05Phase) phases.add(m.p05Phase);
     if (m.p05Phase === 'standby') {
      if ((m.p05Raise||0) < minSbRaise) minSbRaise = m.p05Raise;
      if ((m.p05Pull||0) > maxSbPull) maxSbPull = m.p05Pull;
      if ((m.p05HandNear||0) > maxSbHand) maxSbHand = m.p05HandNear;
      if ((m.p05HandNear||0) < minSbHand) minSbHand = m.p05HandNear;
     }
     if (m.p05Phase === 'recovery') {
      if ((m.p05HandNear||0) < minRecHand) minRecHand = m.p05HandNear;
     }
     if ((m.p05Elev||0) > maxElev) maxElev = m.p05Elev;
     if ((m.p05Pull||0) > maxPull) maxPull = m.p05Pull;
     if ((m.p05Lean||0) > maxLean) maxLean = m.p05Lean;
     if (m.p05StepActive) {
      if (m.captain) captainSteps++;
      const bs = Math.abs(m.p05StepBootSide || 0);
      const bl = Math.abs(m.p05StepBootLift || 0);
      if (bs > maxBootSide) maxBootSide = bs;
      if (bl > maxBootLift) maxBootLift = bl;
      if ((m.p05Carry || 0) > maxCarry) maxCarry = m.p05Carry;
      // Verify zero vertical body hop lift on archers
      if ((m.hopLift || 0) > maxBodyLift) maxBodyLift = m.hopLift;
     }
     raisesThisFrame.add(Math.round((m.p05Raise || 0) * 20));
    }
   }
   if (raisesThisFrame.size >= 2) desyncFrames++;
  }
  const snap = window.__P05_ARCHER__.snapshot();
  return {
   snap, fsCalls, bfCalls, navReqs, shotTimes, flightTargets,
   phases: [...phases],
   minSbRaise: minSbRaise > 8 ? null : +minSbRaise.toFixed(4),
   maxSbPull: +maxSbPull.toFixed(4),
   sbHandSpan: maxSbHand > 0 ? +(maxSbHand - minSbHand).toFixed(4) : 0,
   minRecHand: minRecHand > 8 ? null : +minRecHand.toFixed(4),
   maxElev: +maxElev.toFixed(4),
   maxPull: +maxPull.toFixed(4),
   maxLean: +maxLean.toFixed(4),
   maxBodyLift: +maxBodyLift.toFixed(6),
   maxBootSide: +maxBootSide.toFixed(4),
   maxBootLift: +maxBootLift.toFixed(4),
   maxCarry: +maxCarry.toFixed(4),
   captainSteps,
   desyncFrames,
  };
 } finally {
  footSpace = _fs; bowFooting = _bf; findPath = _fp; launchStreak = _ls;
 }
}

// 2. Authority & Projectile Parity across A / B / C for all key squad/opponent presets
results.parity = {};
const parityCases = [
 {key: 'regiment5_brute', squadKind: 'regiment5', opponent: 'brute', inv: true, frames: 240},
 {key: 'regiment10_brute', squadKind: 'regiment10', opponent: 'brute', inv: true, frames: 240},
 {key: 'wren_wisp', squadKind: 'wren', opponent: 'wisp', inv: true, frames: 240},
 {key: 'regiment5_skirmish', squadKind: 'regiment5', opponent: 'skirmish', inv: true, frames: 240},
 {key: 'regiment5_swift', squadKind: 'regiment5', opponent: 'swift', inv: true, frames: 240},
 {key: 'regiment5_brute_lethal', squadKind: 'regiment5', opponent: 'brute', inv: false, frames: 240},
];
for (const tc of parityCases) {
 const runs = {};
 for (const mode of ['A', 'B', 'C']) {
  runs[mode] = runScenario({
   mode, stepChance: 25, squadKind: tc.squadKind, opponent: tc.opponent,
   formation: 'balanced', seed: 1, invincibleAllies: tc.inv, invincibleEnemies: tc.inv
  }, tc.frames);
 }
 for (const m of ['B', 'C']) {
  assert(JSON.stringify(runs[m].snap.squads) === JSON.stringify(runs.A.snap.squads), tc.key + ' ' + m + ' squads differ from A');
  assert(JSON.stringify(runs[m].snap.enemies) === JSON.stringify(runs.A.snap.enemies), tc.key + ' ' + m + ' enemies differ from A');
  assert(JSON.stringify(runs[m].shotTimes) === JSON.stringify(runs.A.shotTimes), tc.key + ' ' + m + ' shotTimes differ from A');
  assert(runs[m].snap.flightsTotal === runs.A.snap.flightsTotal, tc.key + ' ' + m + ' flightsTotal differs: ' + runs[m].snap.flightsTotal + ' vs ' + runs.A.snap.flightsTotal);
  assert(JSON.stringify(runs[m].flightTargets) === JSON.stringify(runs.A.flightTargets), tc.key + ' ' + m + ' flightTargets differ from A');
  assert(runs[m].navReqs === runs.A.navReqs, tc.key + ' ' + m + ' navReqs differ from A');
  assert(runs[m].fsCalls === 0, tc.key + ' ' + m + ' must have 0 footSpace calls, got ' + runs[m].fsCalls);
  assert(runs[m].bfCalls === 0, tc.key + ' ' + m + ' must have 0 bowFooting calls, got ' + runs[m].bfCalls);
 }
 results.parity[tc.key] = {
  shots: runs.A.shotTimes.length,
  flights: runs.A.snap.flightsTotal,
  modeA_footSpaceCalls: runs.A.fsCalls,
  modeB_footSpaceCalls: runs.B.fsCalls,
  modeC_footSpaceCalls: runs.C.fsCalls,
  modeB_maxElevRad: runs.B.maxElev,
  modeB_maxPull: runs.B.maxPull,
  modeC_stepAccepted: runs.C.snap.metrics.stepAccepted,
  modeC_captainSteps: runs.C.captainSteps,
  desyncFramesB: runs.B.desyncFrames,
  exactAuthorityMatch: true,
 };
}

// 3. Detailed Phase, Elevation (25-30 deg), Standby, Draw, Recovery & Desynchronization verification
{
 const rB = runScenario({mode:'B', stepChance:25, squadKind:'regiment5', opponent:'brute', formation:'balanced', seed:1, invincibleAllies:true, invincibleEnemies:true}, 300);
 for (const ph of ['neutral', 'standby', 'anticipation', 'draw', 'release', 'recovery']) {
  assert(rB.phases.includes(ph), 'Mode B missing phase ' + ph + ', saw ' + rB.phases.join(','));
 }
 // 25-30 degrees = 0.4363..0.5236 rad
 assert(rB.maxElev >= 0.436 && rB.maxElev <= 0.524, 'maxElevRad outside 25-30 deg: ' + rB.maxElev);
 assert(rB.minSbRaise !== null && rB.minSbRaise <= 0.16, 'standby bow not lowered: ' + rB.minSbRaise);
 assert(rB.maxSbPull === 0, 'standby must not draw string: ' + rB.maxSbPull);
 assert(rB.sbHandSpan >= 0.25, 'standby hand preparation too static: ' + rB.sbHandSpan);
 assert(rB.maxPull >= 0.60 && rB.maxPull <= 0.75, 'compact draw pull out of range: ' + rB.maxPull);
 assert(rB.maxLean >= 0.07 && rB.maxLean <= 0.12, 'slight forward-ready lean out of range: ' + rB.maxLean);
 assert(rB.minRecHand !== null && rB.minRecHand <= 0.25, 'recovery hand did not relax from string: ' + rB.minRecHand);
 assert(rB.snap.metrics.releaseObserved === rB.snap.metrics.streaksLaunched, 'releaseObserved != streaksLaunched');
 assert(rB.snap.metrics.recoveryEntered === rB.snap.metrics.releaseObserved, 'recoveryEntered != releaseObserved');
 assert(rB.desyncFrames >= 20, 'regiment archers appear synchronized, desyncFrames=' + rB.desyncFrames);
 results.phasesAndAngles = {
  phases: rB.phases,
  maxElevRad: rB.maxElev,
  maxElevDeg: +(rB.maxElev * 180 / Math.PI).toFixed(2),
  minStandbyRaise: rB.minSbRaise,
  maxStandbyPull: rB.maxSbPull,
  standbyHandSpan: rB.sbHandSpan,
  maxCompactPull: rB.maxPull,
  maxReadyLeanRad: rB.maxLean,
  minRecoveryHandNear: rB.minRecHand,
  releases: rB.snap.metrics.releaseObserved,
  streaks: rB.snap.metrics.streaksLaunched,
  recoveries: rB.snap.metrics.recoveryEntered,
  desyncFrames: rB.desyncFrames,
  pass: true,
 };
}

// 4. Compact One-Joint Sidestep Sweep (0%, 25%, 100%, 30s sustained, ZERO hop, Captain Wren 0 steps)
results.sidestepSweep = {};
for (const pct of [0, 25, 100]) {
 const r = runScenario({mode:'C', stepChance:pct, squadKind:'regiment5', opponent:'brute', formation:'balanced', seed:1, invincibleAllies:true, invincibleEnemies:true}, 900);
 const m = r.snap.metrics;
 assert(m.stepMaxBodyLift === 0 && r.maxBodyLift === 0, 'ZERO vertical body lift violated at ' + pct + '%');
 assert(m.stepMaxTether <= 0.2501, 'tether exceeded 0.25t at ' + pct + '%: ' + m.stepMaxTether);
 if (pct === 0) {
  assert(m.stepAccepted === 0, '0% stepChance must accept 0 steps');
 } else if (pct === 25) {
  assert(m.stepAccepted >= 5 && m.stepSkippedChance >= 15, '25% probability distribution off: acc=' + m.stepAccepted + ' skip=' + m.stepSkippedChance);
  assert(m.stepDirLeft > 0 && m.stepDirRight > 0, '25% must step both left and right');
  assert(m.stepMaxDisp >= 0.16 && m.stepMaxDisp <= 0.2001, 'step disp outside 0.16-0.20t: ' + m.stepMaxDisp);
  assert(r.maxBootSide > 0.01 && r.maxBootLift > 0 && r.maxBootLift <= 0.0085, 'one-joint boot motion missing/excessive');
  assert(r.maxCarry >= 0.8, 'protective bow carry during step missing');
 } else {
  assert(m.stepAccepted >= 20, '100% stepChance accepted too few steps: ' + m.stepAccepted);
 }
 results.sidestepSweep['pct_' + pct] = {
  rolls: m.stepRolls,
  skippedChance: m.stepSkippedChance,
  candidates: m.stepCandidates,
  accepted: m.stepAccepted,
  blocked: m.stepBlocked,
  left: m.stepDirLeft,
  right: m.stepDirRight,
  maxDisp: m.stepMaxDisp,
  maxTether: m.stepMaxTether,
  maxBodyLift: r.maxBodyLift,
  maxBootSide: r.maxBootSide,
  maxBootLift: r.maxBootLift,
  maxCarry: r.maxCarry,
  pass: true,
 };
}

// Captain Wren 100% stepChance check: captains NEVER sidestep, followers DO!
{
 const rWren = runScenario({mode:'C', stepChance:100, squadKind:'wren', opponent:'brute', formation:'balanced', seed:1, invincibleAllies:true, invincibleEnemies:true}, 450);
 assert(rWren.captainSteps === 0, 'Captain Wren must NEVER sidestep, got ' + rWren.captainSteps);
 assert(rWren.snap.metrics.stepAccepted >= 4, 'Wren followers should still sidestep, got ' + rWren.snap.metrics.stepAccepted);
 assert(rWren.maxBodyLift === 0 && rWren.snap.metrics.stepMaxBodyLift === 0, 'Wren squad vertical lift must be 0');
 results.wrenCaptainPlanting = {
  captainSteps: rWren.captainSteps,
  followerStepsAccepted: rWren.snap.metrics.stepAccepted,
  maxTether: rWren.snap.metrics.stepMaxTether,
  maxBodyLift: rWren.maxBodyLift,
  pass: true,
 };
}

// 5. Target Switching, Committed-Release Lock, Recovery Continuity, & Mid-Action / Mid-Step Interruption
{
 window.__P05_ARCHER__.start({mode:'C', stepChance:100, squadKind:'regiment5', opponent:'skirmish', formation:'balanced', seed:1, invincibleAllies:true, invincibleEnemies:true});
 const s = state.squads.find(u => u.alive && !u.retired);
 const e0 = state.enemies[0], e1 = state.enemies[1];
 // Position two enemies at wide separated bearings (integer tile coords, cleanly inside 4.0t range)
 e0.x = 9; e0.z = 5;
 e1.x = 9; e1.z = 9;
 // Run until archers are in recovery right after first volley
 let inRec = false, recStartBefore = null;
 for (let k = 0; k < 120; k++) {
  p05Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  const g = individualVisuals.get(s.id);
  const m0 = g && [...g.members.values()][0];
  if (m0 && m0.p05Phase === 'recovery') { inRec = true; recStartBefore = m0.p05RecStart; break; }
 }
 assert(inRec, 'Failed to reach recovery phase for target-switch test');
 const g = individualVisuals.get(s.id);
 const m0 = [...g.members.values()][0];
 const yawBefore = miniatureHistory.get(s.id * 8 + m0.slot)?.p05VisYaw ?? 0;
 // Switch authoritative target to e1 immediately during recovery!
 action(s.id, {type:'attack', targetId: e1.id, x: Math.round(e1.x), z: Math.round(e1.z)});
 const switchedNow = (s.tacticalOrder?.targetId === e1.id || s.target?.id === e1.id);
 assert(switchedNow, 'Authoritative target did not switch immediately: order=' + JSON.stringify(s.tacticalOrder) + ' tgt=' + s.target?.id);
 const yawSteps = [];
 let recRestarted = false;
 for (let k = 0; k < 24; k++) {
  p05Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  const y = miniatureHistory.get(s.id * 8 + m0.slot)?.p05VisYaw ?? 0;
  yawSteps.push(y);
  if (m0.p05RecActive && m0.p05RecStart !== recStartBefore) recRestarted = true;
 }
 const firstDelta = Math.abs(angleDelta(yawBefore, yawSteps[0]));
 const totalTurn = Math.abs(angleDelta(yawBefore, yawSteps[yawSteps.length - 1]));
 assert(!recRestarted, 'Target switch during recovery restarted recovery!');
 assert(totalTurn > 0.35, 'Archer did not turn toward new target: ' + totalTurn);
 assert(firstDelta < totalTurn * 0.45 && firstDelta < 0.28, 'Visual facing snapped in 1 frame: firstDelta=' + firstDelta + ' total=' + totalTurn);

 // Now wait until a follower enters a sidestep or draw, then issue Move order -> must respond immediately!
 let sawStep = false, routeImmediate = false, phantomRelease = false;
 for (let k = 0; k < 180; k++) {
  p05Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  if ([...g.members.values()].some(m => m.p05StepActive || m.bow?.pending)) {
   sawStep = true;
   const relBefore = p05Metrics.releaseObserved;
   const ok = miniatureOrder({type:'move', x: 3, z: 7});
   routeImmediate = !!(ok && s.route.length > 0);
   for (let j = 0; j < 15; j++) {
    p05Step(1/30, 1/30);
    if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
    render();
   }
   phantomRelease = (p05Metrics.releaseObserved > relBefore) && [...g.members.values()].every(m => !m.bow?.pending);
   break;
  }
 }
 assert(sawStep && routeImmediate, 'Mid-action Move order did not route immediately');
 results.targetSwitchAndInterrupt = {
  authoritativeImmediate: true,
  recoveryRestarted: recRestarted,
  firstTickYawDeltaRad: +firstDelta.toFixed(4),
  totalYawTurnRad: +totalTurn.toFixed(4),
  routeImmediate,
  facingShotLocks: p05Metrics.facingShotLocks,
  pass: true,
 };
}

// 6. 3x Redraw Idempotency (calling render() 3 times at identical sim time must not advance pose/facing)
{
 window.__P05_ARCHER__.start({mode:'C', stepChance:100, squadKind:'regiment5', opponent:'brute', formation:'balanced', seed:1, invincibleAllies:true, invincibleEnemies:true});
 for (let k = 0; k < 75; k++) {
  p05Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 const s = state.squads.find(u => u.alive && !u.retired);
 const g = individualVisuals.get(s.id);
 const snapPose = () => [...g.members.values()].map(m => {
  const p = miniatureHistory.get(s.id * 8 + m.slot);
  return {
   yaw: +(p?.p05VisYaw ?? 0).toFixed(6),
   raise: +(m.p05Raise ?? 0).toFixed(6),
   elev: +(m.p05Elev ?? 0).toFixed(6),
   pull: +(m.p05Pull ?? 0).toFixed(6),
   boot: +(m.p05StepBootSide ?? 0).toFixed(6),
  };
 });
 const p1 = JSON.stringify(snapPose());
 render();
 const p2 = JSON.stringify(snapPose());
 render();
 const p3 = JSON.stringify(snapPose());
 assert(p1 === p2 && p2 === p3, '3x redraw idempotency violated!');
 results.redrawIdempotency = {pass: true};
}

// 7. Lethal OFF/OFF termination, zero new post-death shot orders/sidesteps & clean return to neutral
{
 window.__P05_ARCHER__.start({mode:'C', stepChance:100, squadKind:'regiment5', opponent:'wisp', formation:'balanced', seed:1, invincibleAllies:false, invincibleEnemies:false});
 let endedAt = null, postDeathOrders = 0, postDeathSteps = 0, postVolleyReleases = 0;
 let ordersAtEnd = 0, stepsAtEnd = 0, releasesAfterVolley = null;
 for (let k = 0; k < 600; k++) {
  p05Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  const liveA = state.squads.filter(u => u.alive && !u.retired && u.hp > 0).length;
  const liveE = state.enemies.filter(e => e.hp > 0).length;
  if (endedAt === null && (liveA === 0 || liveE === 0)) {
   endedAt = +state.time.toFixed(3);
   ordersAtEnd = p05Metrics.shotsObserved;
   stepsAtEnd = p05Metrics.stepAccepted;
  } else if (endedAt !== null) {
   postDeathOrders = Math.max(postDeathOrders, p05Metrics.shotsObserved - ordersAtEnd);
   postDeathSteps = Math.max(postDeathSteps, p05Metrics.stepAccepted - stepsAtEnd);
   if (state.time >= endedAt + 0.6) {
    if (releasesAfterVolley === null) releasesAfterVolley = p05Metrics.releaseObserved;
    else postVolleyReleases = Math.max(postVolleyReleases, p05Metrics.releaseObserved - releasesAfterVolley);
   }
  }
 }
 const s = state.squads.find(u => u.alive && !u.retired);
 const g = s && individualVisuals.get(s.id);
 const allNeutral = g ? [...g.members.values()].every(m => m.p05Phase === 'neutral' && (m.p05Elev || 0) < 0.01 && (m.p05Pull || 0) < 0.01) : true;
 assert(endedAt !== null, 'Lethal OFF/OFF match did not terminate within 20s');
 assert(postDeathOrders === 0 && postDeathSteps === 0 && postVolleyReleases === 0,
  'Post-death events observed: orders=' + postDeathOrders + ' steps=' + postDeathSteps + ' postVolleyRel=' + postVolleyReleases);
 assert(allNeutral, 'Archers did not settle cleanly to neutral after enemy defeat');
 results.lethalOffOff = {endedAtSec: endedAt, postDeathOrders, postDeathSteps, postVolleyReleases, allNeutral, pass: true};
}

console.log(JSON.stringify({pass: true, targetHtml: ${JSON.stringify(targetHtml)}, results}, null, 2));
`;

const tmpPath = path.join(os.tmpdir(), `p05_verify_${process.pid}.js`);
fs.writeFileSync(tmpPath, script, 'utf8');
try {
 const out = execFileSync('node', ['tests/miniature/small_duel/host.mjs', targetHtml, tmpPath], {
  encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
 });
 const parsed = JSON.parse(out.trim().split('\n').slice(out.trim().split('\n').findIndex(l => l.trim().startsWith('{'))).join('\n'));
 if (outJson) {
  fs.mkdirSync(path.dirname(outJson), {recursive: true});
  fs.writeFileSync(outJson, JSON.stringify(parsed, null, 2), 'utf8');
 }
 console.log(JSON.stringify(parsed, null, 2));
} finally {
 try { fs.unlinkSync(tmpPath); } catch {}
}
