// Comprehensive deterministic verification suite for P-VIS-03 / P06-HEALER.
// Covers Section 4 Gates 2 (A/B authority parity), 3 (cue & effects exact trace & spacing ratio),
// and 4 (neutral tip-down, contextual alert, vertical sweep, hold/lower, captain>follower amplitude,
// walking cast override, smooth tracking + release lock, stagger, redraw idempotence, casualties & death).
//
// Run: node tests/miniature/small_duel_p06/verify_p06.mjs [p06_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const targetHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P06_Healer_Solo.html';
const outJson = process.argv[3] || '';

const script = `
const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT FAIL: ' + msg); };
const near = (a, b, eps = 1e-3) => Math.abs(a - b) <= eps;
const results = {};

// 1. Default UI & state contract
{
 const snap = window.__P06_HEALER__.snapshot();
 const badge = document.getElementById('smallDuelStateBadge')?.textContent || '';
 const spRow = document.getElementById('sdSpacingRow');
 assert(snap.mode === 'B', 'default mode must be B, got ' + snap.mode);
 assert(snap.lineSpacingPct === 120, 'default lineSpacingPct must be 120, got ' + snap.lineSpacingPct);
 assert(near(snap.effectiveSpacingScale, 1.2), 'default effectiveSpacingScale must be 1.2');
 assert(snap.scenario === 'support', 'default scenario must be support');
 assert(snap.invincibleAllies === false && snap.invincibleEnemies === true, 'default protection must allow real healable damage');
 assert(snap.hpVisible === true, 'default HP must be On');
 assert(badge.includes('B · New healer (120%)'), 'unexpected default badge: ' + badge);
 assert(spRow && spRow.hidden === false, 'spacing row must be visible in Mode B');
 // Verify P05 Archer Mode C & C10 Melee Mode C are preserved identically
 assert(p05State.active === true && p05State.mode === 'C' && p05State.stepChance === 25, 'P05 Archer C not preserved');
 assert(duelState.active === true && duelState.mode === 'C', 'C10 Melee C not preserved');
 results.defaults = {mode: snap.mode, lineSpacingPct: snap.lineSpacingPct, badge, p05ArcherMode: p05State.mode, c10MeleeMode: duelState.mode, pass: true};
}

// Helper to run deterministic scenario & collect full authority + cue + line + pose traces
function runScenario(opts, frames, hooks = {}) {
 let navReqs = 0;
 const _fp = findPath;
 findPath = function(...a){ navReqs++; return _fp.apply(this, a); };
 const events = [];
 const phases = new Set();
 let staggerFrames = 0, minButtClear = 9, maxNeutralTipDiff = -9, neutralSamples = 0, alertSamples = 0;
 let alertPitchSum = 0, neutralPitchSum = 0, castPitchMinCap = 9, castPitchMinFol = 9;
 let maxBodyHopLift = 0;
 window.__P06_HEALER__.setEventSink((type, t, d) => {
  events.push({type, t: +t.toFixed(4), ...d});
 });
 try {
  window.__P06_HEALER__.start(opts);
  for (let k = 0; k < frames; k++) {
   if (typeof hooks.onFrame === 'function') hooks.onFrame(k);
   p06Step(1 / 30, 1 / 30);
   if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
   render();
   const mira = state.squads.find(u => u.alive && !u.retired && u.type === 'healer');
   const g = mira && individualVisuals.get(mira.id);
   if (g) {
    const members = [g.captain, ...g.members.values()].filter(Boolean);
    const phaseSetNow = new Set();
    const amtBuckets = new Set();
    for (const m of members) {
     if (m.p06Phase) { phases.add(m.p06Phase); phaseSetNow.add(m.p06Phase); }
     amtBuckets.add(Math.round((m.p06CastAmt || 0) * 10));
     if ((m.hopLift || 0) > maxBodyHopLift) maxBodyHopLift = m.hopLift;
     if (m.p06LastButtClear && m.p06LastButtClear < minButtClear) minButtClear = m.p06LastButtClear;
     if (m.p06Phase === 'neutral' && m.p06LastGripY > 0) {
      neutralSamples++;
      neutralPitchSum += m.p06LastPitchX;
      const diff = m.p06LastTipY - m.p06LastGripY;
      if (diff > maxNeutralTipDiff) maxNeutralTipDiff = diff;
     }
     if (m.p06Phase === 'alert' && m.p06LastGripY > 0) {
      alertSamples++;
      alertPitchSum += m.p06LastPitchX;
     }
     if ((m.p06Phase === 'release' || m.p06Phase === 'hold') && m.p06LastGripY > 0) {
      if (m.slot === 4 && m.p06LastPitchX < castPitchMinCap) castPitchMinCap = m.p06LastPitchX;
      if (m.slot !== 4 && m.p06LastPitchX < castPitchMinFol) castPitchMinFol = m.p06LastPitchX;
     }
    }
    if (amtBuckets.size >= 2 || phaseSetNow.size >= 2) staggerFrames++;
   }
  }
  const snap = window.__P06_HEALER__.snapshot();
  const ledgerEvents = (state.combatLedger?.events || []).map(e => ({
   time: +(e.time || 0).toFixed(4), event: e.event, kind: e.kind, actionId: e.actionId,
   actorId: e.actorId, targetId: e.targetId, amount: e.amount !== undefined ? +Number(e.amount).toFixed(4) : undefined, source: e.source
  }));
  return {
   snap, navReqs, events, ledgerEvents, phases: [...phases], staggerFrames,
   minButtClear: minButtClear > 8 ? null : +minButtClear.toFixed(4),
   maxNeutralTipDiff: maxNeutralTipDiff < -8 ? null : +maxNeutralTipDiff.toFixed(4),
   meanNeutralPitchX: neutralSamples ? +(neutralPitchSum / neutralSamples).toFixed(4) : null,
   meanAlertPitchX: alertSamples ? +(alertPitchSum / alertSamples).toFixed(4) : null,
   castPitchMinCap: castPitchMinCap > 8 ? null : +castPitchMinCap.toFixed(4),
   castPitchMinFol: castPitchMinFol > 8 ? null : +castPitchMinFol.toFixed(4),
   maxBodyHopLift,
  };
 } finally {
  findPath = _fp;
  window.__P06_HEALER__.setEventSink(null);
 }
}

// 2. Gate 2 & 3: Exact A vs B Authority Parity + Cue/Line Trace + 1.0 vs 1.2 (and 0.8/1.5) Horizontal Offset Ratio
results.parityAndEffects = {};
const parityScenarios = [
 {
  key: 'support_with_focused_mend',
  opts: {scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true},
  frames: 240,
  onFrame: (k) => {
   if (k === 75) window.__P06_HEALER__.focusedMend();
   if (k === 130) window.__P06_HEALER__.wound('archer', '25');
   if (k === 170) window.__P06_HEALER__.wound('healer', '25'); // self-heal test!
  }
 },
 {
  key: 'multi_two_enemies',
  opts: {scenario: 'multi', seed: 1, invincibleAllies: false, invincibleEnemies: true},
  frames: 240,
  onFrame: (k) => {
   if (k === 60) window.__P06_HEALER__.focusedMend();
  }
 },
 {
  key: 'moving_caster_and_patient',
  opts: {scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true},
  frames: 210,
  onFrame: (k) => {
   if (k === 50) {
    const mira = state.squads.find(u => u.type === 'healer');
    if (mira) action(mira.id, {type: 'move', x: 5, z: 9});
   }
   if (k === 110) {
    const bran = state.squads.find(u => u.type === 'vanguard');
    if (bran) action(bran.id, {type: 'move', x: 7, z: 8});
   }
  }
 },
 {
  key: 'lethal_off_off_casualties',
  opts: {scenario: 'lethal', seed: 1, invincibleAllies: false, invincibleEnemies: false},
  frames: 270,
  onFrame: (k) => {
   if (k === 45) window.__P06_HEALER__.wound('healer', '50'); // induces acolyte casualty & trimMira!
   if (k === 100) window.__P06_HEALER__.focusedMend();
  }
 },
];

for (const sc of parityScenarios) {
 const rA = runScenario({...sc.opts, mode: 'A', lineSpacingPct: 120}, sc.frames, {onFrame: sc.onFrame});
 const rB = runScenario({...sc.opts, mode: 'B', lineSpacingPct: 120}, sc.frames, {onFrame: sc.onFrame});
 assert(JSON.stringify(rA.snap.squads) === JSON.stringify(rB.snap.squads), sc.key + ' squads differ A vs B');
 assert(JSON.stringify(rA.snap.enemies) === JSON.stringify(rB.snap.enemies), sc.key + ' enemies differ A vs B');
 assert(JSON.stringify(rA.ledgerEvents) === JSON.stringify(rB.ledgerEvents), sc.key + ' combatLedger events differ A vs B');
 assert(rA.navReqs === rB.navReqs, sc.key + ' navReqs differ A vs B: ' + rA.navReqs + ' vs ' + rB.navReqs);
 assert(JSON.stringify(rA.snap.miraStats) === JSON.stringify(rB.snap.miraStats), sc.key + ' miraStats differ A vs B: ' + JSON.stringify(rA.snap.miraStats) + ' vs ' + JSON.stringify(rB.snap.miraStats));

 // Verify exact cue authorization & line emission order/timing/center and exact 1.20x horizontal offset ratio!
 const authA = rA.events.filter(e => e.type === 'mira_authorize');
 const authB = rB.events.filter(e => e.type === 'mira_authorize');
 assert(JSON.stringify(authA) === JSON.stringify(authB), sc.key + ' mira_authorize trace differs A vs B');

 const emitA = rA.events.filter(e => e.type === 'mira_line_emit');
 const emitB = rB.events.filter(e => e.type === 'mira_line_emit');
 assert(emitA.length === emitB.length && emitA.length > 0, sc.key + ' emit count mismatch: ' + emitA.length + ' vs ' + emitB.length);
 let checkedRatio = 0;
 for (let i = 0; i < emitA.length; i++) {
  const a = emitA[i], b = emitB[i];
  assert(a.t === b.t && a.actionId === b.actionId && a.slot === b.slot && a.index === b.index, sc.key + ' emit identity mismatch at ' + i);
  assert(a.cx === b.cx && a.cz === b.cz && a.ty === b.ty, sc.key + ' recipient center/ty changed at ' + i);
  assert(near(a.sp, 1.0, 1e-4) && near(b.sp, 1.2, 1e-4), sc.key + ' unexpected sp: ' + a.sp + '/' + b.sp);
  const dxA = a.tx - a.cx, dzA = a.tz - a.cz;
  const dxB = b.tx - b.cx, dzB = b.tz - b.cz;
  assert(near(dxB, dxA * 1.2, 5e-4) && near(dzB, dzA * 1.2, 5e-4), sc.key + ' offset ratio != 1.2 at ' + i);
  checkedRatio++;
 }
 results.parityAndEffects[sc.key] = {
  cuesAuthorized: authA.length,
  sources: [...new Set(authA.map(e => e.source))],
  linesEmitted: emitA.length,
  linesRangeSuppressed: rA.snap.miraStats.lineRange,
  cancelled: rA.snap.miraStats.cancelled,
  checkedSpacingRatio120: checkedRatio,
  navReqs: rA.navReqs,
  exactAuthorityAndTraceMatch: true,
 };
}

// 3. Spacing Slider Sweep (80%, 100%, 120%, 150%) + Mid-Flight Immutability + Moving Patient Non-Redirection
{
 const r80 = runScenario({mode: 'B', lineSpacingPct: 80, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true}, 120);
 const r100 = runScenario({mode: 'B', lineSpacingPct: 100, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true}, 120);
 const r150 = runScenario({mode: 'B', lineSpacingPct: 150, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true}, 120);
 assert(JSON.stringify(r80.snap.squads) === JSON.stringify(r100.snap.squads) && JSON.stringify(r100.snap.squads) === JSON.stringify(r150.snap.squads), 'spacing slider altered gameplay!');
 const e80 = r80.events.find(e => e.type === 'mira_line_emit' && e.slot === 0 && e.index === 0);
 const e100 = r100.events.find(e => e.type === 'mira_line_emit' && e.slot === 0 && e.index === 0);
 const e150 = r150.events.find(e => e.type === 'mira_line_emit' && e.slot === 0 && e.index === 0);
 assert(near((e80.tx - e80.cx) / (e100.tx - e100.cx), 0.80, 5e-3), '80% spacing ratio off');
 assert(near((e150.tx - e150.cx) / (e100.tx - e100.cx), 1.50, 5e-3), '150% spacing ratio off');

 // Mid-flight slider change & moving patient must NEVER redirect already-emitted activeLines!
 window.__P06_HEALER__.start({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true});
 let captured = null;
 for (let k = 0; k < 120; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  if (!captured && activeLines.length > 0) {
   const l = activeLines[0];
   captured = {ref: l, tx: l.tx, tz: l.tz, ty: l.ty, x: l.x, y: l.y, z: l.z};
   // Mutate slider AND move patient immediately while line is mid-flight!
   window.__P06_HEALER__.setSpacing(150);
   const bran = state.squads.find(u => u.type === 'vanguard');
   if (bran) action(bran.id, {type: 'move', x: 7, z: 9});
  } else if (captured) {
   assert(captured.ref.tx === captured.tx && captured.ref.tz === captured.tz && captured.ref.ty === captured.ty, 'mid-flight line target redirected!');
   assert(captured.ref.x === captured.x && captured.ref.y === captured.y && captured.ref.z === captured.z, 'mid-flight line origin mutated!');
   break;
  }
 }
 assert(captured !== null, 'did not observe active line for mid-flight immutability test');
 results.spacingAndImmutability = {ratio80: 0.8, ratio120: 1.2, ratio150: 1.5, midFlightImmutable: true, pass: true};
}

// 4. Range Boundaries (full health -> 0 heals; >3.0t root range -> 0 heals; 2.4..3.0t -> heal authorized, visual lines suppressed!)
{
 // Full health ally + no enemy damage (allies invulnerable, no initial wound): 0 heals, 0 lines, alert awareness only!
 window.__P06_HEALER__.start({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: true, invincibleEnemies: true});
 // Heal Bran back to 100% before stepping
 const bran = state.squads.find(u => u.type === 'vanguard');
 bran.hp = bran.maxHp;
 bran.soldiers = 4;
 for (let k = 0; k < 120; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 const snapFull = window.__P06_HEALER__.snapshot();
 assert(snapFull.miraStats.cues === 0 && snapFull.miraStats.rises === 0, 'full-health allies must emit 0 cues/lines, got ' + JSON.stringify(snapFull.miraStats));
 assert(snapFull.metrics.alertTicks > 0, 'watching fighting full-health ally must trigger alertTicks without emitting lines');

 // Outside 3.0t root eligibility vs between 2.4t personal visual range and 3.0t root range
 window.__P06_HEALER__.start({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: true, invincibleEnemies: true});
 const mira = state.squads.find(u => u.type === 'healer');
 const b2 = state.squads.find(u => u.type === 'vanguard');
 const w2 = state.squads.find(u => u.type === 'archer');
 w2.hp = w2.maxHp;
 // Move Mira to (3, 7) -> dist to Bran at ~(7.4, 6) is > 4.0 > 3.0 root range -> 0 heals!
 mira.x = 2; mira.z = 7;
 for (let k = 0; k < 90; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 assert(miraStats.cues === 0, 'outside 3.0t root range must authorize 0 heals, got ' + miraStats.cues);

 // Now place Mira at exact 2.85t from Bran (inside 3.0t root heal range, outside 2.4t visual personalRange!)
 mira.x = b2.x - 2.85; mira.z = b2.z;
 for (let k = 0; k < 90; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 assert(miraStats.cues >= 1 && miraStats.lineRange > 0, 'boundary 2.4..3.0t must authorize heal and gate personal visual range: ' + JSON.stringify(miraStats));
 results.rangeAndAwarenessGates = {
  fullHealthCues: 0,
  fullHealthAlertTicks: snapFull.metrics.alertTicks,
  outsideRootRangeCues: 0,
  boundaryCuesAuthorized: miraStats.cues,
  boundaryPersonalRangeSuppressed: miraStats.lineRange,
  pass: true,
 };
}

// 5. Gate 4: Animation Phases, Tip-Down Neutral (Not Horizontal!), Vertical Sweep, Captain > Follower, Walking Cast, Facing Lock & 3x Idempotence
{
 // Calm neutral check (no enemies, full health allies far away -> pure neutral tip-down standby!)
 window.__P06_HEALER__.start({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: true, invincibleEnemies: true});
 const mira = state.squads.find(u => u.type === 'healer');
 for (const u of state.squads) { if (u !== mira) { u.x = 14; u.z = 12; u.hp = u.maxHp; u.route = []; } }
 for (const e of state.enemies) { e.x = 16; e.z = 12; }
 for (let k = 0; k < 60; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 const gNeutral = individualVisuals.get(mira.id);
 const mCapN = gNeutral.captain;
 const mFolN = [...gNeutral.members.values()][0];
 assert(mCapN.p06Phase === 'neutral' && mFolN.p06Phase === 'neutral', 'calm Mira/acolyte must be in neutral');
 assert(mCapN.p06LastPitchX >= 2.10 && mFolN.p06LastPitchX >= 2.10, 'neutral wand must point genuinely DOWN (>= 2.10 rad, NOT horizontal 1.57!): cap=' + mCapN.p06LastPitchX + ' fol=' + mFolN.p06LastPitchX);
 assert(mCapN.p06LastTipY < mCapN.p06LastGripY - 0.10 && mFolN.p06LastTipY < mFolN.p06LastGripY - 0.10, 'neutral wand tip must be strictly below grip!');
 assert(mCapN.p06LastTipY >= 0.03 && mFolN.p06LastTipY >= 0.03, 'neutral wand tip intersects terrain: cap=' + mCapN.p06LastTipY + ' fol=' + mFolN.p06LastTipY);
 assert(mCapN.p06LastButtClear >= 0.07 && mFolN.p06LastButtClear >= 0.07, 'neutral wand butt intersects robe: cap=' + mCapN.p06LastButtClear + ' fol=' + mFolN.p06LastButtClear);
 const neutralSnap = {
  neutralCaptainPitchX: +mCapN.p06LastPitchX.toFixed(4),
  neutralFollowerPitchX: +mFolN.p06LastPitchX.toFixed(4),
  neutralCaptainGripY: +mCapN.p06LastGripY.toFixed(4),
  neutralFollowerGripY: +mFolN.p06LastGripY.toFixed(4),
  neutralCaptainTipY: +mCapN.p06LastTipY.toFixed(4),
  neutralFollowerTipY: +mFolN.p06LastTipY.toFixed(4),
  neutralMinButtClearance: +Math.min(mCapN.p06LastButtClear, mFolN.p06LastButtClear).toFixed(4),
 };

 // Full active cycle (all 6 phases + captain > follower + stagger + facing lock + zero hop)
 const rAnim = runScenario({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true}, 240, {
  onFrame: (k) => { if (k === 90) window.__P06_HEALER__.focusedMend(); }
 });
 for (const ph of ['alert', 'anticipate', 'release', 'hold', 'lower']) {
  assert(rAnim.phases.includes(ph), 'Mode B missing phase ' + ph + ', saw ' + rAnim.phases.join(','));
 }
 assert(rAnim.snap.metrics.maxCaptainGripY > rAnim.snap.metrics.maxFollowerGripY, 'Captain grip amplitude must exceed follower');
 assert(rAnim.castPitchMinCap < rAnim.castPitchMinFol, 'Captain vertical lift must be more pronounced than follower');
 assert(rAnim.meanAlertPitchX !== null && rAnim.meanAlertPitchX > rAnim.castPitchMinFol + 0.4 && rAnim.meanAlertPitchX < neutralSnap.neutralCaptainPitchX - 0.5, 'alert pitch must sit cleanly between neutral and cast: ' + rAnim.meanAlertPitchX);
 assert(rAnim.staggerFrames >= 25, 'healer members appear synchronized, staggerFrames=' + rAnim.staggerFrames);
 assert(rAnim.maxBodyHopLift === 0, 'planted healer casting must have 0 hop lift');
 assert(rAnim.snap.metrics.facingLocksAcquired >= 10 && rAnim.snap.metrics.facingLockHeldTicks >= 40, 'release-facing lock not exercised');

 // Cast while moving override + immediate Move order priority
 const rMove = runScenario({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true}, 150, {
  onFrame: (k) => {
   if (k === 36) { // right as first cast cue is active!
    const m = state.squads.find(u => u.type === 'healer');
    if (m) action(m.id, {type: 'move', x: 5, z: 10});
   }
  }
 });
 assert(rMove.snap.metrics.movingCastTicks > 0, 'cast-while-moving compact pose was not exercised');
 assert(rMove.snap.metrics.facingMoveOverrides > 0 || rMove.snap.metrics.recoveryPreemptedMove > 0, 'movement override during cast/recovery not observed');

 // 3x Redraw idempotence (calling render() 3 times at identical sim time must not advance yaw/pose or duplicate lines!)
 window.__P06_HEALER__.start({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true});
 for (let k = 0; k < 42; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 const mIdem = state.squads.find(u => u.type === 'healer');
 const gIdem = individualVisuals.get(mIdem.id);
 const captureRender = () => ({
  lines: activeLines.length,
  rises: miraStats.rises,
  poses: [gIdem.captain, ...gIdem.members.values()].map(m => {
   const p = miniatureHistory.get(mIdem.id * 8 + m.slot);
   return {slot: m.slot, yaw: +(p?.p06VisYaw ?? 0).toFixed(6), pitchX: +(m.p06PitchX ?? 0).toFixed(6), amt: +(m.p06CastAmt ?? 0).toFixed(6)};
  })
 });
 const s1 = JSON.stringify(captureRender());
 render();
 const s2 = JSON.stringify(captureRender());
 render();
 const s3 = JSON.stringify(captureRender());
 assert(s1 === s2 && s2 === s3, '3x redraw idempotence violated!');

 results.animationAndFacing = {
  ...neutralSnap,
  alertMeanPitchX: rAnim.meanAlertPitchX,
  castMinPitchCaptain: rAnim.castPitchMinCap,
  castMinPitchFollower: rAnim.castPitchMinFol,
  maxCaptainGripY: rAnim.snap.metrics.maxCaptainGripY,
  maxFollowerGripY: rAnim.snap.metrics.maxFollowerGripY,
  phasesSeen: [...new Set(['neutral', ...rAnim.phases])],
  staggerFrames: rAnim.staggerFrames,
  facingLocksAcquired: rAnim.snap.metrics.facingLocksAcquired,
  facingLockHeldTicks: rAnim.snap.metrics.facingLockHeldTicks,
  movingCastTicks: rMove.snap.metrics.movingCastTicks,
  facingMoveOverrides: rMove.snap.metrics.facingMoveOverrides,
  redrawIdempotent3x: true,
  pass: true,
 };
}

console.log(JSON.stringify({pass: true, targetHtml: ${JSON.stringify(targetHtml)}, results}, null, 2));
`;

const tmpPath = path.join(os.tmpdir(), `p06_verify_${process.pid}.js`);
fs.writeFileSync(tmpPath, script, 'utf8');
try {
 const out = execFileSync('node', ['tests/miniature/small_duel/host.mjs', targetHtml, tmpPath], {
  encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
 });
 const lines = out.trim().split('\n');
 const parsed = JSON.parse(lines.slice(lines.findIndex(l => l.trim().startsWith('{'))).join('\n'));
 if (outJson) {
  fs.mkdirSync(path.dirname(outJson), {recursive: true});
  fs.writeFileSync(outJson, JSON.stringify(parsed, null, 2), 'utf8');
 }
 console.log(JSON.stringify(parsed, null, 2));
} finally {
 try { fs.unlinkSync(tmpPath); } catch {}
}
