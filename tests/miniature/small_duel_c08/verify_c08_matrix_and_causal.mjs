// P-VIS-03 / P04-C08 comprehensive deterministic verification:
// 1) Exact A02 Mode A parity (ON/ON and OFF/OFF) vs delivered A02 playable
// 2) Full 8-combination switch matrix causal & authority parity + behavioral assertions
// 3) Protection matrix, live toggling, persistence, lethal OFF/OFF behavior
// 4) Interruptions (move, stop, formation, target loss/kill), safe fallback, redraw idempotency
// 5) Preserved legacy passive & Archer regression controls
// Run: node tests/miniature/small_duel_c08/verify_c08_matrix_and_causal.mjs <c08_html> [a02_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const c08Html = process.argv[2] || 'dist/Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html';
const a02Html = process.argv[3] || 'artifacts/P-VIS-03-P04-C07-A02/Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html';
const outJson = process.argv[4] || '';

function runInHost(htmlPath, code) {
 const tmp = path.join(os.tmpdir(), `c08_verify_${process.pid}_${Math.random().toString(36).slice(2)}.js`);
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

const causalProbeScript = (isC08) => `
function runCausal(opts, steps = 360, dt = 1/60) {
 let navReqs = 0, footSpaceCalls = 0, walkLinksCalls = 0;
 const origFP = findPath, origFS = footSpace, origWL = walkLinks;
 findPath = function(...a) { navReqs++; return origFP.apply(this, a); };
 footSpace = function(...a) { footSpaceCalls++; return origFS.apply(this, a); };
 walkLinks = function(...a) { walkLinksCalls++; return origWL.apply(this, a); };

 const evs = [];
 __SMALL_DUEL__.setEventSink((type, t, data) => evs.push({type, t: +t.toFixed(5), ...data}));
 const startOpts = ${isC08}
  ? {spread: !!opts.spread, contact: !!opts.contact, footwork: opts.footwork !== false,
     warband: opts.warband, opponent: opts.opponent, formation: opts.formation,
     seed: opts.seed ?? 1, invincibleAllies: opts.invAllies, invincibleEnemies: opts.invEnemies,
     legacyImpact: !!opts.legacyImpact, hpVisible: opts.hpVisible ?? true}
  : {mode: 'A', warband: opts.warband, opponent: opts.opponent, formation: opts.formation,
     seed: opts.seed ?? 1, invincibleAllies: opts.invAllies, invincibleEnemies: opts.invEnemies,
     impactResponse: !!opts.legacyImpact, hpVisible: opts.hpVisible ?? true};
 __SMALL_DUEL__.start(startOpts);

 const trace = [];
 const actionTrace = [];
 const memberPeaks = {};
 let lastActionId = -1;
 let earlyVisibleRings = 0, earlyVisibleStrikes = 0;
 let activeStepFrames = 0, placedFrames = 0;
 let enemyFlinchFramesAtCommit = 0, enemyFlinchFramesNearContact = 0;
 let plantedOrigins = null, maxPlantedDrift = 0;
 let finalMatHash = 0;

 for (let f = 0; f < steps; f++) {
  smallDuelStep(dt, dt);
  if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
  render();

  const t = state.time;
  const s = state.squads[0];
  const e = state.enemies[0];
  const g = s && individualVisuals.get(s.id);
  const beat = s && captainBeats.get(s);

  if (beat && beat.id !== lastActionId) {
   lastActionId = beat.id;
   const visRings = state.effects.filter(ef => ef.c === '#f7cf9a' && Math.abs(ef.life - ef.max) < dt * 1.5 && !(typeof c08SuppressEarlyEffect === 'function' && c08SuppressEarlyEffect(ef)));
   const visSt = (state.strikes || []).filter(st => (st.kind === 'stab' || st.kind === 'slash') && Math.abs(st.life - st.max) < dt * 1.5 && !(typeof c08SuppressEarlyStrike === 'function' && c08SuppressEarlyStrike(st)));
   earlyVisibleRings += visRings.length;
   earlyVisibleStrikes += visSt.length;
   actionTrace.push({
    id: beat.id,
    t: +t.toFixed(5),
    allyHp: s ? +s.hp.toFixed(4) : null,
    enemyHp: e ? +e.hp.toFixed(4) : null,
    enemyId: beat.target?.id ?? null,
    allyX: s ? +s.x.toFixed(4) : null,
    allyZ: s ? +s.z.toFixed(4) : null,
    enemyX: e ? +e.x.toFixed(4) : null,
    enemyZ: e ? +e.z.toFixed(4) : null,
    hitCount: s?.hitCount ?? 0,
    mainActionCount: s?.mainActionCount ?? 0,
    rng: typeof state.rng === 'number' ? state.rng : null,
   });
   if (e && typeof c08EnemyFlinches !== 'undefined') {
    const fl = c08EnemyFlinches.get(e);
    if (fl && fl.active && Math.abs(t - fl.at) < dt * 1.5) enemyFlinchFramesAtCommit++;
   }
  }

  if (e && typeof c08EnemyFlinches !== 'undefined') {
   const fl = c08EnemyFlinches.get(e);
   if (fl && fl.active && t >= fl.at && t - fl.at < fl.dur) enemyFlinchFramesNearContact++;
  }

  if (g) {
   for (const m of g.members.values()) {
    if (m.foot?.active) activeStepFrames++;
    if (m.foot?.placed) placedFrames++;
    if (!m.captain && m.gesture && m.gesture.swing > 0.5 && lastActionId > 0) {
     const k = lastActionId + ':' + m.slot;
     const rel = +(t - actionTrace[actionTrace.length - 1].t).toFixed(4);
     if (!memberPeaks[k] || m.gesture.swing > memberPeaks[k].val) {
      memberPeaks[k] = {slot: m.slot, actionId: lastActionId, rel, val: +m.gesture.swing.toFixed(4)};
     }
    }
   }
   // Measure settled planted origins drift after t >= 2.6s when Footwork OFF.
   if (t >= 2.6 && s && !s.route.length) {
    if (!plantedOrigins) {
     plantedOrigins = {};
     for (const m of g.members.values()) plantedOrigins[m.slot] = [m.off.x, m.off.z];
    } else {
     for (const m of g.members.values()) {
      const o = plantedOrigins[m.slot];
      if (o) {
       const d = Math.hypot(m.off.x - o[0], m.off.z - o[1]);
       if (d > maxPlantedDrift) maxPlantedDrift = d;
      }
     }
    }
   }
  }

  if (f % 30 === 29) {
   trace.push({
    f, t: +t.toFixed(5),
    s: s ? [s.id, +s.x.toFixed(4), +s.z.toFixed(4), +s.hp.toFixed(4), s.soldiers, s.alive, s.retired, +s.attack.toFixed(4), s.hitCount, s.mainActionCount] : null,
    e: e ? [e.id, +e.x.toFixed(4), +e.z.toFixed(4), +e.hp.toFixed(4), +e.attack.toFixed(4)] : null,
    defeated: state.defeated,
   });
  }
 }

 // Hash final rendered matrices (captainBodies + kit.body + kit.weapon + enemy sections)
 const hashBuf = (arr, n) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < n; i++) {
   const v = Math.round(arr[i] * 10000);
   h ^= (v & 0xffffffff);
   h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
 };
 const s0 = state.squads[0];
 const capBatch = s0 && captainBodies?.[s0.type];
 let enemyHash = 0;
 for (const b of enemyVisualBatches.values()) {
  enemyHash ^= hashBuf(b.instanceMatrix.array, b.count * 16);
 }
 finalMatHash = {
  captain: capBatch ? hashBuf(capBatch.instanceMatrix.array, capBatch.count * 16) : 0,
  enemy: enemyHash >>> 0,
 };

 findPath = origFP; footSpace = origFS; walkLinks = origWL;
 return {
  navReqs, footSpaceCalls, walkLinksCalls, activeStepFrames, placedFrames,
  maxPlantedDrift: +maxPlantedDrift.toFixed(6),
  earlyVisibleRings, earlyVisibleStrikes,
  enemyFlinchFramesAtCommit, enemyFlinchFramesNearContact,
  actionTrace, trace, memberPeaks: Object.values(memberPeaks),
  metrics: {...__SMALL_DUEL__.metrics},
  finalMatHash,
  c08ContactEvents: evs.filter(x => x.type.startsWith('c08_contact_')),
 };
}

const scenarios = [
 {name: 'vw_on', warband:'vanguard', opponent:'wisp', formation:'shield', invAllies:true, invEnemies:true},
 {name: 'lb_on', warband:'lancer', opponent:'brute', formation:'shield', invAllies:true, invEnemies:true},
 {name: 'ls_off', warband:'lancer', opponent:'swift', formation:'spear', invAllies:false, invEnemies:false},
 {name: 'vw_off', warband:'vanguard', opponent:'wisp', formation:'shield', invAllies:false, invEnemies:false},
];

const out = {baseline: {}, matrix8: {}, specials: {}};
for (const sc of scenarios) {
 out.baseline[sc.name] = runCausal({...sc, spread:false, contact:false, footwork:true}, 420);
}

if (${isC08}) {
 // 1. Full 8-switch matrix on Vanguard Shield vs Wisp ON/ON and OFF/OFF, plus Lancer Shield vs Brute ON/ON
 for (const sp of [false, true]) {
  for (const co of [false, true]) {
   for (const fw of [false, true]) {
    const key = (sp?'S1':'S0') + (co?'C1':'C0') + (fw?'F1':'F0');
    out.matrix8['vw_on_' + key] = runCausal({warband:'vanguard', opponent:'wisp', formation:'shield', invAllies:true, invEnemies:true, spread:sp, contact:co, footwork:fw}, 420);
    out.matrix8['vw_off_' + key] = runCausal({warband:'vanguard', opponent:'wisp', formation:'shield', invAllies:false, invEnemies:false, spread:sp, contact:co, footwork:fw}, 420);
    out.matrix8['lb_on_' + key] = runCausal({warband:'lancer', opponent:'brute', formation:'shield', invAllies:true, invEnemies:true, spread:sp, contact:co, footwork:fw}, 420);
   }
  }
 }

 // 2. Fresh boot defaults check
 const freshSnap = __SMALL_DUEL__.start({spread:false, contact:false, footwork:true, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true, legacyImpact:false, hpVisible:true});
 out.specials.defaults = {
  spread: duelState.spread, contact: duelState.contact, footwork: duelState.footwork,
  invAllies: duelState.invincibleAllies, invEnemies: duelState.invincibleEnemies,
  hpVisible: duelState.hpVisible, legacyImpact: duelState.legacyImpact,
  badge: $('smallDuelStateBadge').textContent,
 };

 // 3. Switch toggle retains other choices, protection, camera; protection toggles live & persists across Replay
 __SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'lancer', opponent:'brute', formation:'spear', invincibleAllies:false, invincibleEnemies:true, hpVisible:false});
 cameraRig.yaw = 0.77; cameraRig.span = 11.5;
 __SMALL_DUEL__.setSpread(false, true);
 const afterSpreadToggle = {
  spread: duelState.spread, contact: duelState.contact, footwork: duelState.footwork,
  warband: duelState.warband, opponent: duelState.opponent, formation: duelState.formation,
  invAllies: duelState.invincibleAllies, invEnemies: duelState.invincibleEnemies,
  hpVisible: duelState.hpVisible, yaw: +cameraRig.yaw.toFixed(2), span: +cameraRig.span.toFixed(2),
 };
 __SMALL_DUEL__.setInvincibleAllies(true);
 __SMALL_DUEL__.setInvincibleEnemies(false);
 const liveToggle = {sInv: state.squads[0].invulnerable, eInv: state.enemies[0].invulnerable};
 startSmallDuel(true);
 const afterReplay = {invAllies: duelState.invincibleAllies, invEnemies: duelState.invincibleEnemies, sInv: state.squads[0].invulnerable, eInv: state.enemies[0].invulnerable};
 out.specials.persistence = {afterSpreadToggle, liveToggle, afterReplay};

 // 4. Sustained 30s ON/ON persistence (Vanguard Shield vs Wisp, Target ON/ON/OFF)
 __SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true, hpVisible:true});
 const initAllyHp = state.squads[0].hp, initEnemyHp = state.enemies[0].hp;
 for (let f = 0; f < 900; f++) { smallDuelStep(1/30, 1/30); updateEnemyOccupation(); render(); }
 out.specials.sustained30s = {
  time: +state.time.toFixed(2),
  allyHpIntact: state.squads[0].hp === initAllyHp && state.squads[0].alive,
  enemyHpIntact: state.enemies[0].hp === initEnemyHp && state.enemies[0].hp > 0,
  allyAttacked: state.squads[0].mainActionCount >= 12,
  enemyAttacked: __SMALL_DUEL__.metrics.impactAllyProtectedEvents >= 10,
  mainContacts: __SMALL_DUEL__.metrics.contactMainFired,
  followContacts: __SMALL_DUEL__.metrics.contactFollowFired,
  dropped: __SMALL_DUEL__.metrics.contactDropped,
 };

 // 5. Legacy Impact ON + Contact ON must NOT stack on covered friendly melee hits
 __SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true, legacyImpact:true});
 for (let f = 0; f < 300; f++) { smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render(); }
 out.specials.noStackLegacy = {
  suppressedEarlyRecoil: __SMALL_DUEL__.metrics.contactSuppressedEarlyRecoil,
  enemyLegacyMapHasEntry: duelEnemyImpacts.has(state.enemies[0]),
  contactMainFired: __SMALL_DUEL__.metrics.contactMainFired,
 };

 // 6. Same-time redraw idempotency (3x render at identical state.time)
 __SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true});
 for (let f = 0; f < 190; f++) { smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render(); }
 const mBefore = {...__SMALL_DUEL__.metrics};
 const snapMat = () => {
  const s0 = state.squads[0];
  const cb = captainBodies[s0.type];
  let sum = 0;
  for (let i = 0; i < cb.count * 16; i++) sum += Math.round(cb.instanceMatrix.array[i] * 1e5);
  for (const b of enemyVisualBatches.values()) for (let i = 0; i < b.count * 16; i++) sum += Math.round(b.instanceMatrix.array[i] * 1e5);
  return sum;
 };
 const h1 = snapMat();
 render(); const h2 = snapMat();
 render(); const h3 = snapMat();
 const mAfter = {...__SMALL_DUEL__.metrics};
 out.specials.redrawIdempotency = {
  sameMatrixHash: h1 === h2 && h2 === h3,
  noExtraMain: mBefore.contactMainFired === mAfter.contactMainFired,
  noExtraFollow: mBefore.contactFollowFired === mAfter.contactFollowFired,
 };

 // 7. Interruption cleanup: Stop, Move away, Formation change, and Enemy defeat
 // 7a. Stop mid-cycle drops pending Spread followers & Contact cue
 __SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true});
 for (let f = 0; f < 180; f++) { smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render(); } // ~3.0s, right after Action#2 @2.9s
 miniatureOrder({type:'hold'});
 for (let f = 0; f < 20; f++) { smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render(); }
 const sStop = state.squads[0], gStop = individualVisuals.get(sStop.id);
 const stopPendingFollowers = [...gStop.members.values()].filter(m => !m.captain && m.response).length;
 const stopCueActive = !!c08ContactCues.get(sStop)?.active;

 // 7b. Move order mid-cycle cancels pending Spread followers & Contact cue
 __SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true});
 for (let f = 0; f < 178; f++) { smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render(); } // ~2.967s
 miniatureOrder({type:'move', x:3, z:7});
 for (let f = 0; f < 10; f++) { smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render(); }
 const sMov = state.squads[0], gMov = individualVisuals.get(sMov.id);
 const movePendingFollowers = [...gMov.members.values()].filter(m => !m.captain && m.response).length;
 const moveCueActive = !!c08ContactCues.get(sMov)?.active;

 // 7c. Safe fallback when non-lethal hit has zero eligible remaining visual contacts
 __SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true});
 for (let f = 0; f < 175; f++) { smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render(); } // right after Action#2 @2.90s (t=2.917s)
 const sFb = state.squads[0], gFb = individualVisuals.get(sFb.id);
 const beatFb = captainBeats.get(sFb);
 if (beatFb) beatFb.closed = true;
 for (const m of gFb.members.values()) { if (!m.captain) { m.response = null; m.responseStart = false; m.choice = 'lane'; } }
 const fbBefore = __SMALL_DUEL__.metrics.contactFallbackFired;
 for (let f = 0; f < 40; f++) { smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render(); }
 const fbAfter = __SMALL_DUEL__.metrics.contactFallbackFired;

 // 7d. Lethal OFF/OFF kill: enemy dies cleanly, no crash, no ghost, no contacts after death
 __SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'vanguard', opponent:'swift', formation:'shield', invincibleAllies:false, invincibleEnemies:false});
 let killedAt = null, contactsAfterKill = 0;
 __SMALL_DUEL__.setEventSink((type, t) => {
  if (killedAt !== null && type.startsWith('c08_contact_')) contactsAfterKill++;
 });
 for (let f = 0; f < 900; f++) {
  smallDuelStep(1/30, 1/30); updateEnemyOccupation(); render();
  if (killedAt === null && (state.enemies.length === 0 || state.enemies[0].hp <= 0)) killedAt = +state.time.toFixed(3);
 }

 out.specials.interruptions = {
  stopPendingFollowers, stopCueActive,
  movePendingFollowers, moveCueActive,
  fallbackFired: fbAfter - fbBefore,
  lethalKilledAt: killedAt,
  lethalDefeatedCount: state.defeated,
  contactsAfterKill,
 };

 // 8. Short interval adaptation (real attackSpeedBonus=1.0 -> 1.0s interval): never schedules into next cue
 __SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'vanguard', opponent:'wisp', formation:'balanced', invincibleAllies:true, invincibleEnemies:true});
 state.squads[0].attackSpeedBonus = 1.0;
 let maxDelayRatio = 0, measuredInterval = 2;
 for (let f = 0; f < 300; f++) {
  smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render();
  const sShort = state.squads[0], gShort = individualVisuals.get(sShort.id);
  if (sShort.ordinaryScheduledInterval) measuredInterval = sShort.ordinaryScheduledInterval;
  for (const m of gShort.members.values()) {
   if (!m.captain && m.response) {
    const endRel = m.responseEnd - m.response.at;
    if (endRel > maxDelayRatio) maxDelayRatio = endRel;
   }
  }
 }
 out.specials.shortInterval = {
  measuredInterval: +measuredInterval.toFixed(4),
  maxEndRel: +maxDelayRatio.toFixed(4),
  fitsBeforeNextCue: measuredInterval < 1.05 && maxDelayRatio < measuredInterval,
  omittedWindow: __SMALL_DUEL__.metrics.spreadOmittedWindow,
 };

 // 9. Legacy passive & original Archer controls remain intact and unpolluted
 __SMALL_DUEL__.legacyPassive();
 for (let f = 0; f < 60; f++) { smallDuelStep(1/60, 1/60); render(); }
 const legacyOk = !duelState.active && state.squads.length > 0;
 __SMALL_DUEL__.archerControl();
 for (let f = 0; f < 90; f++) { smallDuelStep(1/60, 1/60); render(); }
 const archerSquad = state.squads.find(s => s.type === 'archer');
 const archerOk = !duelState.active && !!archerSquad && archerSquad.alive;
 out.specials.legacyControls = {legacyOk, archerOk};
}

console.log('__RESULT__:' + JSON.stringify(out));
`;

console.log('Running A02 baseline host...');
const a02 = runInHost(a02Html, causalProbeScript(false));
console.log('Running C08 candidate host...');
const c08 = runInHost(c08Html, causalProbeScript(true));
console.log('Running C08 fresh-process Target ON/ON/OFF exact actionId parity check...');
const c08FreshTarget = runInHost(c08Html, `
__SMALL_DUEL__.start({spread:true, contact:true, footwork:false, warband:'vanguard', opponent:'wisp', formation:'shield', seed:1, invincibleAllies:true, invincibleEnemies:true, legacyImpact:false, hpVisible:true});
const ids = []; let last = -1;
for (let f = 0; f < 420; f++) {
 smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render();
 const b = captainBeats.get(state.squads[0]);
 if (b && b.id !== last) { last = b.id; ids.push({id: b.id, t: +state.time.toFixed(5)}); }
}
console.log('__RESULT__:' + JSON.stringify(ids));
`);

const checks = [];
const assertCheck = (name, ok, detail = '') => {
 checks.push({name, pass: !!ok, detail});
 if (!ok) console.error('FAIL:', name, detail);
 else console.log('PASS:', name, detail ? `(${detail})` : '');
};

const normActionTrace = (arr) => {
 const baseId = arr.length ? arr[0].id : 0;
 return arr.map(x => ({...x, id: x.id - baseId}));
};

// 0. Fresh-process exact raw primary actionId equality: A02 Mode A vs C08 Target (ON/ON/OFF)
const a02RawIds = a02.baseline.vw_on.actionTrace.map(x => ({id: x.id, t: x.t}));
assertCheck('fresh_process_exact_raw_action_ids_target_vs_a02',
 JSON.stringify(a02RawIds) === JSON.stringify(c08FreshTarget),
 JSON.stringify(c08FreshTarget));

// 1. Exact baseline parity: C08 (OFF/OFF/ON) vs delivered A02 Mode A
for (const sc of ['vw_on', 'lb_on', 'ls_off', 'vw_off']) {
 const bA = a02.baseline[sc], bC = c08.baseline[sc];
 assertCheck(`baseline_parity_${sc}_actions`, JSON.stringify(bA.actionTrace) === JSON.stringify(bC.actionTrace), `actions=${bC.actionTrace.length}`);
 assertCheck(`baseline_parity_${sc}_trajectory`, JSON.stringify(bA.trace) === JSON.stringify(bC.trace));
 assertCheck(`baseline_parity_${sc}_nav_and_footspace`, bA.navReqs === bC.navReqs && bA.footSpaceCalls === bC.footSpaceCalls && bA.activeStepFrames === bC.activeStepFrames, `nav=${bC.navReqs} fs=${bC.footSpaceCalls} steps=${bC.activeStepFrames}`);
 assertCheck(`baseline_parity_${sc}_rendered_matrices`, JSON.stringify(bA.finalMatHash) === JSON.stringify(bC.finalMatHash), JSON.stringify(bC.finalMatHash));
}

// 2. All 8 switch combinations: exact causal/authority parity + distinct behavioral effects
for (const prefix of ['vw_on', 'vw_off', 'lb_on']) {
 const ref = c08.matrix8[prefix + '_S0C0F1'];
 const refNorm = JSON.stringify(normActionTrace(ref.actionTrace));
 for (const sp of [false, true]) {
  for (const co of [false, true]) {
   for (const fw of [false, true]) {
    const key = (sp?'S1':'S0') + (co?'C1':'C0') + (fw?'F1':'F0');
    const cur = c08.matrix8[prefix + '_' + key];
    assertCheck(`matrix8_authority_${prefix}_${key}`,
     refNorm === JSON.stringify(normActionTrace(cur.actionTrace)) &&
     JSON.stringify(ref.trace) === JSON.stringify(cur.trace) &&
     ref.navReqs === cur.navReqs,
     `acts=${cur.actionTrace.length} nav=${cur.navReqs}`);
    if (!fw) {
     assertCheck(`footwork_off_zero_steps_${prefix}_${key}`,
      cur.footSpaceCalls === 0 && cur.walkLinksCalls === 0 && cur.activeStepFrames === 0 && cur.placedFrames === 0 && cur.maxPlantedDrift <= 1e-5,
      `fs=${cur.footSpaceCalls} wl=${cur.walkLinksCalls} drift=${cur.maxPlantedDrift}`);
    }
    if (co && prefix !== 'vw_off') {
     assertCheck(`contact_on_suppresses_early_${prefix}_${key}`,
      cur.earlyVisibleRings === 0 && cur.earlyVisibleStrikes === 0 &&
      cur.metrics.contactMainFired >= 2 && cur.enemyFlinchFramesAtCommit === 0 && cur.enemyFlinchFramesNearContact > 0,
      `earlyR=${cur.earlyVisibleRings} earlyS=${cur.earlyVisibleStrikes} main=${cur.metrics.contactMainFired} fol=${cur.metrics.contactFollowFired} flinchFrames=${cur.enemyFlinchFramesNearContact}`);
    }
    if (!co) {
     assertCheck(`contact_off_preserves_early_${prefix}_${key}`,
      cur.earlyVisibleRings >= 2 && cur.earlyVisibleStrikes >= 2 && cur.metrics.contactMainFired === 0,
      `earlyR=${cur.earlyVisibleRings} earlyS=${cur.earlyVisibleStrikes}`);
    }
   }
  }
 }
}

// Verify Spread actually changes rendered follower peak timing (not just timers) & preserves eligible count
const refPeaks = c08.matrix8['vw_on_S0C0F1'].memberPeaks.filter(p => p.actionId === c08.matrix8['vw_on_S0C0F1'].actionTrace[1].id);
const sprPeaks = c08.matrix8['vw_on_S1C1F0'].memberPeaks.filter(p => p.actionId === c08.matrix8['vw_on_S1C1F0'].actionTrace[1].id);
const refSpan = Math.max(...refPeaks.map(p => p.rel)) - Math.min(...refPeaks.map(p => p.rel));
const sprSpan = Math.max(...sprPeaks.map(p => p.rel)) - Math.min(...sprPeaks.map(p => p.rel));
assertCheck('spread_changes_rendered_peaks',
 refPeaks.length === sprPeaks.length && refSpan < 0.15 && sprSpan > 0.75,
 `eligibleCount=${refPeaks.length}->${sprPeaks.length}, refSpan=${refSpan.toFixed(3)}s, sprSpan=${sprSpan.toFixed(3)}s`);

// Verify Contact ON actually changes final rendered enemy flinch near contact
assertCheck('contact_changes_enemy_rendered_flinch',
 c08.matrix8['vw_on_S1C0F0'].enemyFlinchFramesNearContact === 0 && c08.matrix8['vw_on_S1C1F0'].enemyFlinchFramesNearContact > 40,
 `offFlinchFrames=${c08.matrix8['vw_on_S1C0F0'].enemyFlinchFramesNearContact}, onFlinchFrames=${c08.matrix8['vw_on_S1C1F0'].enemyFlinchFramesNearContact}`);

// 3. Specials assertions
const sp = c08.specials;
assertCheck('fresh_defaults',
 sp.defaults.spread === false && sp.defaults.contact === false && sp.defaults.footwork === true &&
 sp.defaults.invAllies === true && sp.defaults.invEnemies === true && sp.defaults.hpVisible === true && sp.defaults.legacyImpact === false &&
 sp.defaults.badge === 'Spread:OFF · Contact:OFF · Footwork:ON',
 sp.defaults.badge);

assertCheck('switch_and_protection_persistence',
 sp.persistence.afterSpreadToggle.spread === false &&
 sp.persistence.afterSpreadToggle.contact === true &&
 sp.persistence.afterSpreadToggle.footwork === false &&
 sp.persistence.afterSpreadToggle.warband === 'lancer' &&
 sp.persistence.afterSpreadToggle.opponent === 'brute' &&
 sp.persistence.afterSpreadToggle.formation === 'spear' &&
 sp.persistence.afterSpreadToggle.invAllies === false &&
 sp.persistence.afterSpreadToggle.invEnemies === true &&
 sp.persistence.afterSpreadToggle.hpVisible === false &&
 sp.persistence.afterSpreadToggle.yaw === 0.77 &&
 sp.persistence.afterSpreadToggle.span === 11.5 &&
 sp.persistence.liveToggle.sInv === true && sp.persistence.liveToggle.eInv === false &&
 sp.persistence.afterReplay.sInv === true && sp.persistence.afterReplay.eInv === false);

assertCheck('sustained_30s_on_on',
 sp.sustained30s.allyHpIntact && sp.sustained30s.enemyHpIntact &&
 sp.sustained30s.allyAttacked && sp.sustained30s.enemyAttacked &&
 sp.sustained30s.mainContacts >= 12 && sp.sustained30s.followContacts >= 24 && sp.sustained30s.dropped === 0,
 JSON.stringify(sp.sustained30s));

assertCheck('no_stack_legacy_impact_with_contact',
 sp.noStackLegacy.suppressedEarlyRecoil >= 2 && !sp.noStackLegacy.enemyLegacyMapHasEntry && sp.noStackLegacy.contactMainFired >= 2,
 JSON.stringify(sp.noStackLegacy));

assertCheck('redraw_idempotency',
 sp.redrawIdempotency.sameMatrixHash && sp.redrawIdempotency.noExtraMain && sp.redrawIdempotency.noExtraFollow);

assertCheck('interruption_and_fallback_and_lethal',
 sp.interruptions.stopPendingFollowers === 0 && !sp.interruptions.stopCueActive &&
 sp.interruptions.movePendingFollowers === 0 && !sp.interruptions.moveCueActive &&
 sp.interruptions.fallbackFired === 1 &&
 sp.interruptions.lethalKilledAt !== null && sp.interruptions.lethalDefeatedCount >= 1 && sp.interruptions.contactsAfterKill === 0,
 JSON.stringify(sp.interruptions));

assertCheck('short_interval_adaptation',
 sp.shortInterval.fitsBeforeNextCue,
 JSON.stringify(sp.shortInterval));

assertCheck('legacy_passive_and_archer_controls',
 sp.legacyControls.legacyOk && sp.legacyControls.archerOk);

const failed = checks.filter(c => !c.pass);
const summary = {
 c08Html, a02Html,
 totalChecks: checks.length,
 passed: checks.length - failed.length,
 failed: failed.length,
 checks,
 specials: sp,
};
if (outJson) {
 fs.mkdirSync(path.dirname(outJson), {recursive: true});
 fs.writeFileSync(outJson, JSON.stringify(summary, null, 2), 'utf8');
}
console.log(`\nSUMMARY: ${summary.passed}/${summary.totalChecks} checks PASSED`);
if (failed.length) process.exit(1);
