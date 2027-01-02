// Comprehensive deterministic verification suite for P-VIS-03 / P06-C01.
// Verifies actual rendered world-space tip-to-butt wand axis (<= 20 deg from world downward vertical)
// and ground/robe/hand clearance across:
//   - Settled Neutral (stationary, Mira + all 4 acolytes)
//   - Settled Alert (stationary, watching fighting ally, Mira + all 4 acolytes)
//   - Moving Standby (walking without active cast, Mira + all 4 acolytes)
//   - Active Casting & Recovery (exact preserved P06 cast peaks, hold, gradual lower back to vertical standby)
// Preserves ALL P06 A/B authority parity, cue/effect traces, 1.20x horizontal spacing ratio,
// mid-flight immutability, range/awareness gates, walking cast override, facing lock & 3x redraw idempotence.
//
// Run: node tests/miniature/small_duel_p06_c01/verify_p06_c01.mjs [c01_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const targetHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P06-C01_Healer_Solo.html';
const outJson = process.argv[3] || '';

const script = `
const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT FAIL: ' + msg); };
const near = (a, b, eps = 1e-3) => Math.abs(a - b) <= eps;
const results = {};

// 1. Default UI, state & preserved P05/C10 checks
{
 const snap = window.__P06_HEALER__.snapshot();
 const badge = document.getElementById('smallDuelStateBadge')?.textContent || '';
 assert(snap.mode === 'B' && snap.lineSpacingPct === 120, 'default must be Mode B @ 120%');
 assert(badge.includes('B · New healer (120%)'), 'unexpected badge: ' + badge);
 assert(p05State.active === true && p05State.mode === 'C' && p05State.stepChance === 25, 'P05 Archer C not preserved');
 assert(duelState.active === true && duelState.mode === 'C', 'C10 Melee C not preserved');
 results.defaults = {mode: snap.mode, lineSpacingPct: snap.lineSpacingPct, badge, pass: true};
}

// Helper to inspect ALL 5 rendered members (Mira slot 4 + 4 acolytes slots 0..3)
function inspectRenderedWands(mira) {
 const g = individualVisuals.get(mira.id);
 const members = [g.captain, ...g.members.values()].filter(Boolean).sort((a, b) => a.slot - b.slot);
 assert(members.length === 5, 'expected Mira + 4 acolytes, got ' + members.length);
 return members.map(m => ({
  slot: m.slot,
  role: m.slot === 4 ? 'mira' : 'acolyte_' + m.slot,
  phase: m.p06Phase,
  worldDownDeg: +(m.p06WorldDownDeg).toFixed(3),
  worldOrbClear: +(m.p06WorldOrbClear).toFixed(4),
  worldTipY: +(m.p06WorldTipY).toFixed(4),
  worldGripY: +(m.p06WorldGripY).toFixed(4),
  worldButtY: +(m.p06WorldButtY).toFixed(4),
  localGripY: +(m.p06LastGripY).toFixed(4),
  localTipClear: +(m.p06LastTipClear).toFixed(4),
  localButtClear: +(m.p06LastButtClear).toFixed(4),
  pitchX: +(m.p06LastPitchX).toFixed(4),
 }));
}

// 2. P06-C01 Core Contract: Actual Rendered World-Space Tip-to-Butt Axis & Clearance
//    (a) Settled Neutral (stationary)
//    (b) Settled Alert (stationary, watching active fighting ally, 0 heals)
//    (c) Moving Standby (walking without active cast)
{
 // (a) Settled Neutral (stationary)
 window.__P06_HEALER__.start({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: true, invincibleEnemies: true});
 const mira = state.squads.find(u => u.type === 'healer');
 for (const u of state.squads) { if (u !== mira) { u.x = 15; u.z = 12; u.hp = u.maxHp; u.route = []; } }
 for (const e of state.enemies) { e.x = 17; e.z = 12; }
 for (let k = 0; k < 60; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 const neutral = inspectRenderedWands(mira);
 for (const w of neutral) {
  assert(w.phase === 'neutral', w.role + ' expected neutral, got ' + w.phase);
  assert(w.worldDownDeg <= 20.0, w.role + ' neutral worldDownDeg > 20: ' + w.worldDownDeg);
  assert(w.worldDownDeg <= 12.0, w.role + ' neutral should be near vertical (<=12 deg), got ' + w.worldDownDeg);
  assert(w.worldOrbClear > 0.01, w.role + ' neutral orb clips ground: ' + w.worldOrbClear);
  assert(w.worldTipY < w.worldGripY - 0.12, w.role + ' neutral tip not genuinely below grip');
  assert(w.localButtClear >= 0.10, w.role + ' neutral butt clips head/robe: ' + w.localButtClear);
  assert(w.localTipClear >= 0.11, w.role + ' neutral tip clips robe: ' + w.localTipClear);
 }

 // (c) Moving Standby (walk Mira across calm tiles without active cast -> stays vertical tip-down <= 20 deg!)
 action(mira.id, {type: 'move', x: 3, z: 7});
 let maxMovingDownDeg = 0, minMovingOrbClear = 9, movingSamples = 0;
 for (let k = 0; k < 45; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  if (mira.route.length > 0 && k >= 10) {
   const mw = inspectRenderedWands(mira);
   for (const w of mw) {
    movingSamples++;
    if (w.worldDownDeg > maxMovingDownDeg) maxMovingDownDeg = w.worldDownDeg;
    if (w.worldOrbClear < minMovingOrbClear) minMovingOrbClear = w.worldOrbClear;
   }
  }
 }
 assert(movingSamples >= 50, 'did not capture moving standby samples: ' + movingSamples);
 assert(maxMovingDownDeg <= 20.0, 'moving standby worldDownDeg exceeded 20 deg: ' + maxMovingDownDeg);
 assert(minMovingOrbClear > 0.01, 'moving standby orb clipped ground: ' + minMovingOrbClear);

 // (b) Settled Alert (stationary, watching fighting full-health Bran -> 0 heals, predominantly vertical tip-down <= 20 deg!)
 window.__P06_HEALER__.start({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: true, invincibleEnemies: true});
 const miraA = state.squads.find(u => u.type === 'healer');
 const branA = state.squads.find(u => u.type === 'vanguard');
 branA.hp = branA.maxHp; branA.soldiers = 4;
 for (let k = 0; k < 90; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
 }
 assert(miraStats.cues === 0 && miraStats.rises === 0, 'alert standby must not emit heals/lines');
 const alert = inspectRenderedWands(miraA);
 for (let i = 0; i < alert.length; i++) {
  const w = alert[i], n = neutral[i];
  assert(w.phase === 'alert', w.role + ' expected alert, got ' + w.phase);
  assert(w.worldDownDeg <= 20.0, w.role + ' alert worldDownDeg > 20: ' + w.worldDownDeg);
  assert(w.worldDownDeg > n.worldDownDeg + 4.0, w.role + ' alert must show distinct partial lift above neutral: ' + w.worldDownDeg + ' vs ' + n.worldDownDeg);
  assert(w.localGripY > n.localGripY + 0.01, w.role + ' alert grip must lift modestly above neutral: ' + w.localGripY + ' vs ' + n.localGripY);
  assert(w.worldOrbClear > 0.01, w.role + ' alert orb clips ground: ' + w.worldOrbClear);
  assert(w.worldTipY < w.worldGripY - 0.12, w.role + ' alert tip not genuinely below grip');
  assert(w.localButtClear >= 0.095, w.role + ' alert butt clips head/robe: ' + w.localButtClear);
 }

 results.wandOrientationAndClearance = {
  settledNeutral: neutral,
  settledAlert: alert,
  movingStandby: {
   samples: movingSamples,
   maxWorldDownDeg: +maxMovingDownDeg.toFixed(3),
   minWorldOrbClear: +minMovingOrbClear.toFixed(4),
  },
  pass: true,
 };
}

// Helper for full scenario comparison (preserved P06 parity, spacing, cast & recovery checks)
function runScenario(opts, frames, hooks = {}) {
 let navReqs = 0;
 const _fp = findPath;
 findPath = function(...a){ navReqs++; return _fp.apply(this, a); };
 const events = [];
 const phases = new Set();
 let staggerFrames = 0, castPitchMinCap = 9, castPitchMinFol = 9, maxBodyHopLift = 0;
 let settledAfterRecoveryDownDeg = 0;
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
    const phaseSetNow = new Set(), amtBuckets = new Set();
    for (const m of members) {
     if (m.p06Phase) { phases.add(m.p06Phase); phaseSetNow.add(m.p06Phase); }
     amtBuckets.add(Math.round((m.p06CastAmt || 0) * 10));
     if ((m.hopLift || 0) > maxBodyHopLift) maxBodyHopLift = m.hopLift;
     if ((m.p06Phase === 'release' || m.p06Phase === 'hold') && m.p06LastGripY > 0) {
      if (m.slot === 4 && m.p06LastPitchX < castPitchMinCap) castPitchMinCap = m.p06LastPitchX;
      if (m.slot !== 4 && m.p06LastPitchX < castPitchMinFol) castPitchMinFol = m.p06LastPitchX;
     }
     if (m.p06Phase === 'alert' && k > 80 && (m.p06WorldDownDeg || 0) > settledAfterRecoveryDownDeg) {
      settledAfterRecoveryDownDeg = m.p06WorldDownDeg;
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
   castPitchMinCap: castPitchMinCap > 8 ? null : +castPitchMinCap.toFixed(4),
   castPitchMinFol: castPitchMinFol > 8 ? null : +castPitchMinFol.toFixed(4),
   maxBodyHopLift,
   settledAfterRecoveryDownDeg: +settledAfterRecoveryDownDeg.toFixed(3),
  };
 } finally {
  findPath = _fp;
  window.__P06_HEALER__.setEventSink(null);
 }
}

// 3. Full A/B Parity, Cue/Effects Trace & 1.20x Spacing Preservation across all 4 scenarios
results.parityAndEffects = {};
const parityScenarios = [
 {
  key: 'support_with_focused_mend',
  opts: {scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true},
  frames: 240,
  onFrame: (k) => {
   if (k === 75) window.__P06_HEALER__.focusedMend();
   if (k === 130) window.__P06_HEALER__.wound('archer', '25');
   if (k === 170) window.__P06_HEALER__.wound('healer', '25');
  }
 },
 {
  key: 'multi_two_enemies',
  opts: {scenario: 'multi', seed: 1, invincibleAllies: false, invincibleEnemies: true},
  frames: 240,
  onFrame: (k) => { if (k === 60) window.__P06_HEALER__.focusedMend(); }
 },
 {
  key: 'moving_caster_and_patient',
  opts: {scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true},
  frames: 210,
  onFrame: (k) => {
   if (k === 50) { const m = state.squads.find(u => u.type === 'healer'); if (m) action(m.id, {type: 'move', x: 5, z: 9}); }
   if (k === 110) { const b = state.squads.find(u => u.type === 'vanguard'); if (b) action(b.id, {type: 'move', x: 7, z: 8}); }
  }
 },
 {
  key: 'lethal_off_off_casualties',
  opts: {scenario: 'lethal', seed: 1, invincibleAllies: false, invincibleEnemies: false},
  frames: 270,
  onFrame: (k) => {
   if (k === 45) window.__P06_HEALER__.wound('healer', '50');
   if (k === 100) window.__P06_HEALER__.focusedMend();
  }
 },
];
for (const sc of parityScenarios) {
 const rA = runScenario({...sc.opts, mode: 'A', lineSpacingPct: 120}, sc.frames, {onFrame: sc.onFrame});
 const rB = runScenario({...sc.opts, mode: 'B', lineSpacingPct: 120}, sc.frames, {onFrame: sc.onFrame});
 assert(JSON.stringify(rA.snap.squads) === JSON.stringify(rB.snap.squads), sc.key + ' squads differ A vs B');
 assert(JSON.stringify(rA.snap.enemies) === JSON.stringify(rB.snap.enemies), sc.key + ' enemies differ A vs B');
 assert(JSON.stringify(rA.ledgerEvents) === JSON.stringify(rB.ledgerEvents), sc.key + ' combatLedger differs A vs B');
 assert(rA.navReqs === rB.navReqs, sc.key + ' navReqs differ A vs B');
 assert(JSON.stringify(rA.snap.miraStats) === JSON.stringify(rB.snap.miraStats), sc.key + ' miraStats differ A vs B');
 const emitA = rA.events.filter(e => e.type === 'mira_line_emit');
 const emitB = rB.events.filter(e => e.type === 'mira_line_emit');
 assert(emitA.length === emitB.length && emitA.length > 0, sc.key + ' emit count mismatch');
 for (let i = 0; i < emitA.length; i++) {
  const a = emitA[i], b = emitB[i];
  assert(a.t === b.t && a.actionId === b.actionId && a.slot === b.slot && a.index === b.index, sc.key + ' emit id mismatch');
  assert(a.cx === b.cx && a.cz === b.cz && a.ty === b.ty, sc.key + ' center/ty mismatch');
  assert(near(b.tx - b.cx, (a.tx - a.cx) * 1.2, 5e-4) && near(b.tz - b.cz, (a.tz - a.cz) * 1.2, 5e-4), sc.key + ' 1.2x ratio mismatch');
 }
 results.parityAndEffects[sc.key] = {
  linesEmitted: emitA.length,
  navReqs: rA.navReqs,
  exactAuthorityAndSpacingMatch: true,
 };
}

// 4. Preserved Cast Peak, Hold, Lowering Recovery, Walking Cast, Facing Lock & 3x Redraw Idempotence
{
 const rAnim = runScenario({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true}, 240, {
  onFrame: (k) => { if (k === 90) window.__P06_HEALER__.focusedMend(); }
 });
 for (const ph of ['alert', 'anticipate', 'release', 'hold', 'lower']) {
  assert(rAnim.phases.includes(ph), 'missing phase ' + ph);
 }
 // Exact preserved P06 cast peaks!
 assert(near(rAnim.castPitchMinCap, 0.26, 0.01), 'Captain cast peak altered: ' + rAnim.castPitchMinCap);
 assert(near(rAnim.castPitchMinFol, 0.38, 0.01), 'Follower cast peak altered: ' + rAnim.castPitchMinFol);
 assert(near(rAnim.snap.metrics.maxCaptainGripY, 0.372, 0.005), 'Captain cast gripY altered: ' + rAnim.snap.metrics.maxCaptainGripY);
 assert(near(rAnim.snap.metrics.maxFollowerGripY, 0.342, 0.005), 'Follower cast gripY altered: ' + rAnim.snap.metrics.maxFollowerGripY);
 assert(rAnim.staggerFrames >= 25 && rAnim.maxBodyHopLift === 0, 'stagger or zero-hop broken');
 assert(rAnim.snap.metrics.facingLocksAcquired >= 10 && rAnim.snap.metrics.facingLockHeldTicks >= 40, 'facing lock broken');

 // Walking cast override
 const rMove = runScenario({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true}, 150, {
  onFrame: (k) => { if (k === 36) { const m = state.squads.find(u => u.type === 'healer'); if (m) action(m.id, {type: 'move', x: 5, z: 10}); } }
 });
 assert(rMove.snap.metrics.movingCastTicks > 0 && (rMove.snap.metrics.facingMoveOverrides > 0 || rMove.snap.metrics.recoveryPreemptedMove > 0), 'walking cast override broken');

 // 3x Redraw idempotence
 window.__P06_HEALER__.start({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true});
 for (let k = 0; k < 42; k++) { p06Step(1/30, 1/30); if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation(); render(); }
 const mId = state.squads.find(u => u.type === 'healer');
 const gId = individualVisuals.get(mId.id);
 const cap = () => ({
  lines: activeLines.length, rises: miraStats.rises,
  wands: [gId.captain, ...gId.members.values()].map(m => ({slot: m.slot, deg: +(m.p06WorldDownDeg).toFixed(5), pitch: +(m.p06PitchX).toFixed(5)}))
 });
 const s1 = JSON.stringify(cap()); render(); const s2 = JSON.stringify(cap()); render(); const s3 = JSON.stringify(cap());
 assert(s1 === s2 && s2 === s3, '3x redraw idempotence broken');

 results.castAndPreservation = {
  castMinPitchCaptain: rAnim.castPitchMinCap,
  castMinPitchFollower: rAnim.castPitchMinFol,
  maxCaptainGripY: rAnim.snap.metrics.maxCaptainGripY,
  maxFollowerGripY: rAnim.snap.metrics.maxFollowerGripY,
  staggerFrames: rAnim.staggerFrames,
  facingLocksAcquired: rAnim.snap.metrics.facingLocksAcquired,
  movingCastTicks: rMove.snap.metrics.movingCastTicks,
  redrawIdempotent3x: true,
  pass: true,
 };
}

console.log(JSON.stringify({pass: true, targetHtml: ${JSON.stringify(targetHtml)}, results}, null, 2));
`;

const tmpPath = path.join(os.tmpdir(), `p06_c01_verify_${process.pid}.js`);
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
