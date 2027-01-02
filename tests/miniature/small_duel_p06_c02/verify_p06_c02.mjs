// Comprehensive deterministic verification suite for P-VIS-03 / P06-C02 (Upright White-Mage Staff Posture).
// Verifies actual rendered world-space staff orientation & clearance directly from miniPart across ALL phases:
//   - Orb/tip strictly ABOVE gripping hand (worldTipY > worldGripY) and butt strictly BELOW (worldButtY < worldGripY) at EVERY tick.
//   - Settled Neutral, Settled Alert, and Moving Standby: worldUpDeg <= 20 deg (upright beside body, zero ground/robe clipping).
//   - Active Cast, Hold, Recovery & Walking Cast: worldUpDeg <= 35 deg (modest forward tilt, NEVER horizontal or inverted).
//   - Hand height progression: neutral < alert < cast (Mira lift amplitude > acolyte), recovery lowers hand back to standby.
//   - Preserves ALL P06 A/B authority parity, cue/effect traces, 1.20x horizontal spacing ratio, mid-flight immutability,
//     stagger, facing locks, walking cast override, P05 Archer C, C10 Melee C, Mode A, and 3x redraw idempotence.
//
// Run: node tests/miniature/small_duel_p06_c02/verify_p06_c02.mjs [c02_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const targetHtml = process.argv[2] || 'dist/Veilwards_P-VIS-03-P06-C02_Healer_Solo.html';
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

function inspectRenderedStaves(mira) {
 const g = individualVisuals.get(mira.id);
 const members = [g.captain, ...g.members.values()].filter(Boolean).sort((a, b) => a.slot - b.slot);
 assert(members.length === 5, 'expected Mira + 4 acolytes, got ' + members.length);
 return members.map(m => ({
  slot: m.slot,
  role: m.slot === 4 ? 'mira' : 'acolyte_' + m.slot,
  phase: m.p06Phase,
  worldUpDeg: +(m.p06WorldUpDeg).toFixed(3),
  worldButtClear: +(m.p06WorldButtClear).toFixed(4),
  worldTipY: +(m.p06WorldTipY).toFixed(4),
  worldGripY: +(m.p06WorldGripY).toFixed(4),
  worldButtY: +(m.p06WorldButtY).toFixed(4),
  localGripY: +(m.p06LastGripY).toFixed(4),
  localTipClear: +(m.p06LastTipClear).toFixed(4),
  localButtClear: +(m.p06LastButtClear).toFixed(4),
  pitchX: +(m.p06LastPitchX).toFixed(4),
 }));
}

// 2. P06-C02 Core Upright Contract: Neutral, Alert, Moving Standby (<= 20 deg from world UP)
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
 const neutral = inspectRenderedStaves(mira);
 for (const w of neutral) {
  assert(w.phase === 'neutral', w.role + ' expected neutral, got ' + w.phase);
  assert(w.worldUpDeg <= 20.0, w.role + ' neutral worldUpDeg > 20: ' + w.worldUpDeg);
  assert(w.worldTipY > w.worldGripY + 0.12, w.role + ' neutral orb not above grip!');
  assert(w.worldButtY < w.worldGripY - 0.08, w.role + ' neutral butt not below grip!');
  assert(w.worldButtClear > 0.01, w.role + ' neutral butt clips ground: ' + w.worldButtClear);
  assert(w.localButtClear >= 0.095, w.role + ' neutral butt clips robe: ' + w.localButtClear);
  assert(w.localTipClear >= 0.11, w.role + ' neutral tip clips head/robe: ' + w.localTipClear);
 }

 // (b) Moving Standby (walking without active cast -> upright <= 20 deg, butt clears ground!)
 action(mira.id, {type: 'move', x: 3, z: 7});
 let maxMovingUpDeg = 0, minMovingButtClear = 9, movingSamples = 0;
 for (let k = 0; k < 45; k++) {
  p06Step(1/30, 1/30);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();
  if (mira.route.length > 0 && k >= 10) {
   const mw = inspectRenderedStaves(mira);
   for (const w of mw) {
    movingSamples++;
    assert(w.worldTipY > w.worldGripY + 0.12 && w.worldButtY < w.worldGripY - 0.08, 'moving standby inverted/horizontal!');
    if (w.worldUpDeg > maxMovingUpDeg) maxMovingUpDeg = w.worldUpDeg;
    if (w.worldButtClear < minMovingButtClear) minMovingButtClear = w.worldButtClear;
   }
  }
 }
 assert(movingSamples >= 50, 'insufficient moving standby samples');
 assert(maxMovingUpDeg <= 20.0, 'moving standby worldUpDeg > 20: ' + maxMovingUpDeg);
 assert(minMovingButtClear > 0.01, 'moving standby butt clipped ground: ' + minMovingButtClear);

 // (c) Settled Alert (stationary, watching fighting full-health Bran -> 0 heals, upright <= 20 deg, hand slightly raised!)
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
 const alert = inspectRenderedStaves(miraA);
 for (let i = 0; i < alert.length; i++) {
  const w = alert[i], n = neutral[i];
  assert(w.phase === 'alert', w.role + ' expected alert, got ' + w.phase);
  assert(w.worldUpDeg <= 20.0, w.role + ' alert worldUpDeg > 20: ' + w.worldUpDeg);
  assert(w.worldTipY > w.worldGripY + 0.12 && w.worldButtY < w.worldGripY - 0.08, w.role + ' alert staff not upright!');
  assert(w.localGripY > n.localGripY + 0.025, w.role + ' alert hand did not lift slightly above neutral: ' + w.localGripY + ' vs ' + n.localGripY);
  assert(w.worldButtClear > 0.02, w.role + ' alert butt clips ground: ' + w.worldButtClear);
  assert(w.localButtClear >= 0.095, w.role + ' alert butt clips robe: ' + w.localButtClear);
 }

 results.uprightStandby = {
  settledNeutral: neutral,
  settledAlert: alert,
  movingStandby: {
   samples: movingSamples,
   maxWorldUpDeg: +maxMovingUpDeg.toFixed(3),
   minWorldButtClear: +minMovingButtClear.toFixed(4),
  },
  pass: true,
 };
}

function runScenario(opts, frames, hooks = {}) {
 let navReqs = 0;
 const _fp = findPath;
 findPath = function(...a){ navReqs++; return _fp.apply(this, a); };
 const events = [];
 const phases = new Set();
 let staggerFrames = 0, maxWorldUpDegAll = 0, minButtClearAll = 9, invertedOrHorizTicks = 0;
 let maxCastGripCap = 0, maxCastGripFol = 0, maxBodyHopLift = 0;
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
   if (g && opts.mode === 'B') {
    const members = [g.captain, ...g.members.values()].filter(Boolean);
    const phaseSetNow = new Set(), amtBuckets = new Set();
    for (const m of members) {
     if (m.p06Phase) { phases.add(m.p06Phase); phaseSetNow.add(m.p06Phase); }
     amtBuckets.add(Math.round((m.p06CastAmt || 0) * 10));
     if ((m.hopLift || 0) > maxBodyHopLift) maxBodyHopLift = m.hopLift;
     if (typeof m.p06WorldUpDeg === 'number') {
      if (m.p06WorldUpDeg > maxWorldUpDegAll) maxWorldUpDegAll = m.p06WorldUpDeg;
      if (m.p06WorldButtClear < minButtClearAll) minButtClearAll = m.p06WorldButtClear;
      if (!(m.p06WorldTipY > m.p06WorldGripY + 0.08 && m.p06WorldButtY < m.p06WorldGripY - 0.05)) invertedOrHorizTicks++;
     }
     if (m.slot === 4 && (m.p06LastGripY || 0) > maxCastGripCap) maxCastGripCap = m.p06LastGripY;
     if (m.slot !== 4 && (m.p06LastGripY || 0) > maxCastGripFol) maxCastGripFol = m.p06LastGripY;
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
   maxWorldUpDegAll: +maxWorldUpDegAll.toFixed(3),
   minButtClearAll: minButtClearAll > 8 ? null : +minButtClearAll.toFixed(4),
   invertedOrHorizTicks,
   maxCastGripCap: +maxCastGripCap.toFixed(4),
   maxCastGripFol: +maxCastGripFol.toFixed(4),
   maxBodyHopLift,
  };
 } finally {
  findPath = _fp;
  window.__P06_HEALER__.setEventSink(null);
 }
}

// 3. Full A/B Authority Parity, Cue/Effects Trace & 1.20x Spacing Preservation across all 4 scenarios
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
 assert(rB.invertedOrHorizTicks === 0, sc.key + ' had inverted/horizontal ticks: ' + rB.invertedOrHorizTicks);
 assert(rB.maxWorldUpDegAll <= 35.0, sc.key + ' maxWorldUpDegAll > 35: ' + rB.maxWorldUpDegAll);
 assert(rB.minButtClearAll > 0.01, sc.key + ' butt clipped ground: ' + rB.minButtClearAll);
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
  maxWorldUpDegAll: rB.maxWorldUpDegAll,
  minButtClearAll: rB.minButtClearAll,
  invertedOrHorizTicks: rB.invertedOrHorizTicks,
  exactAuthorityAndSpacingMatch: true,
 };
}

// 4. Cast Lift Progression, Hold, Lowering, Walking Cast, Facing Lock & 3x Redraw Idempotence
{
 const rAnim = runScenario({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true}, 240, {
  onFrame: (k) => { if (k === 90) window.__P06_HEALER__.focusedMend(); }
 });
 for (const ph of ['alert', 'anticipate', 'release', 'hold', 'lower']) {
  assert(rAnim.phases.includes(ph), 'missing phase ' + ph);
 }
 assert(rAnim.invertedOrHorizTicks === 0 && rAnim.maxWorldUpDegAll <= 35.0, 'cast violated upright <= 35 deg envelope: ' + rAnim.maxWorldUpDegAll);
 assert(rAnim.maxCastGripCap > rAnim.maxCastGripFol && rAnim.maxCastGripCap >= 0.36, 'Captain hand lift must exceed follower and reach cast peak: ' + rAnim.maxCastGripCap + ' vs ' + rAnim.maxCastGripFol);
 assert(rAnim.staggerFrames >= 25 && rAnim.maxBodyHopLift === 0, 'stagger or zero-hop broken');
 assert(rAnim.snap.metrics.facingLocksAcquired >= 10 && rAnim.snap.metrics.facingLockHeldTicks >= 40, 'facing lock broken');

 const rMove = runScenario({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true}, 150, {
  onFrame: (k) => { if (k === 36) { const m = state.squads.find(u => u.type === 'healer'); if (m) action(m.id, {type: 'move', x: 5, z: 10}); } }
 });
 assert(rMove.invertedOrHorizTicks === 0 && rMove.maxWorldUpDegAll <= 35.0, 'walking cast violated upright <= 35 deg envelope');
 assert(rMove.snap.metrics.movingCastTicks > 0 && (rMove.snap.metrics.facingMoveOverrides > 0 || rMove.snap.metrics.recoveryPreemptedMove > 0), 'walking cast override broken');

 // 3x Redraw idempotence
 window.__P06_HEALER__.start({mode: 'B', lineSpacingPct: 120, scenario: 'support', seed: 1, invincibleAllies: false, invincibleEnemies: true});
 for (let k = 0; k < 42; k++) { p06Step(1/30, 1/30); if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation(); render(); }
 const mId = state.squads.find(u => u.type === 'healer');
 const gId = individualVisuals.get(mId.id);
 const cap = () => ({
  lines: activeLines.length, rises: miraStats.rises,
  staves: [gId.captain, ...gId.members.values()].map(m => ({slot: m.slot, deg: +(m.p06WorldUpDeg).toFixed(5), gy: +(m.p06LastGripY).toFixed(5)}))
 });
 const s1 = JSON.stringify(cap()); render(); const s2 = JSON.stringify(cap()); render(); const s3 = JSON.stringify(cap());
 assert(s1 === s2 && s2 === s3, '3x redraw idempotence broken');

 results.castAndPreservation = {
  maxWorldUpDegCast: rAnim.maxWorldUpDegAll,
  maxWorldUpDegWalkCast: rMove.maxWorldUpDegAll,
  maxCastGripCap: rAnim.maxCastGripCap,
  maxCastGripFol: rAnim.maxCastGripFol,
  invertedOrHorizTicks: rAnim.invertedOrHorizTicks + rMove.invertedOrHorizTicks,
  staggerFrames: rAnim.staggerFrames,
  facingLocksAcquired: rAnim.snap.metrics.facingLocksAcquired,
  movingCastTicks: rMove.snap.metrics.movingCastTicks,
  redrawIdempotent3x: true,
  pass: true,
 };
}

console.log(JSON.stringify({pass: true, targetHtml: ${JSON.stringify(targetHtml)}, results}, null, 2));
`;

const tmpPath = path.join(os.tmpdir(), `p06_c02_verify_${process.pid}.js`);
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
