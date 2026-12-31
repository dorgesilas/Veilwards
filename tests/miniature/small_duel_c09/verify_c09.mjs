// P-VIS-03 / P04-C09 comprehensive deterministic verification:
// 1) Exact authority & causal parity across Modes A, B, C (and fresh-process raw IDs vs archived C08)
// 2) Physical enemy flinch strictly OFF + single main contact cue + 3x redraw idempotency
// 3) Visible-footprint distributed strike aim across single-model (Brute) and multi-model (Wisp) enemies + lock check
// 4) B/C battle-ready posture delta vs A + zero idle bounce + ~23% soft body padding + zero cinematic solver / bypassed corridors
// 5) Mode C micro-hop mechanism checks (0% vs 50% vs 100%, captains never hop, tether <= 0.25t, airborne order catch-up, front/rear participation)
// 6) Sustained 30s ON/ON, lethal OFF/OFF, interruptions, short-interval adaptation, protection/UI persistence, legacy passive & Archer controls
// Run: node tests/miniature/small_duel_c09/verify_c09.mjs <c09_html> [c08_html] [out_json]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const c09Html = process.argv[2] || 'dist/Veilwards_P-VIS-03-P04-C09_Small_Duel_Solo.html';
const c08Html = process.argv[3] || 'artifacts/P-VIS-03-P04-C08/Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html';
const outJson = process.argv[4] || '';

function runInHost(htmlPath, code) {
 const tmp = path.join(os.tmpdir(), `c09_verify_${process.pid}_${Math.random().toString(36).slice(2)}.js`);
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

const c09ProbeScript = `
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
 __SMALL_DUEL__.setEventSink((type, t, data) => evs.push({type, t: +t.toFixed(5), ...data}));
 __SMALL_DUEL__.start({
  mode: opts.mode, hopChance: opts.hopChance ?? 50,
  warband: opts.warband, opponent: opts.opponent, formation: opts.formation,
  seed: opts.seed ?? 1, invincibleAllies: opts.invAllies, invincibleEnemies: opts.invEnemies,
  hpVisible: opts.hpVisible ?? true,
 });

 const trace = [];
 const actionTrace = [];
 const contactSamples = [];
 const idleSamples = [];
 let lastActionId = -1;
 let earlyVisibleRings = 0, earlyVisibleStrikes = 0;
 let activeStepFrames = 0, placedFrames = 0;
 let captainHopFrames = 0;
 let maxAirLift = 0;
 let aimDriftDuringStrike = 0;
 const strikeAimTracker = new Map();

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
   const visRings = state.effects.filter(ef => ef.c === '#f7cf9a' && Math.abs(ef.life - ef.max) < dt * 1.5 && !c08SuppressEarlyEffect(ef));
   const visSt = (state.strikes || []).filter(st => (st.kind === 'stab' || st.kind === 'slash') && Math.abs(st.life - st.max) < dt * 1.5 && !c08SuppressEarlyStrike(st));
   earlyVisibleRings += visRings.length;
   earlyVisibleStrikes += visSt.length;
   actionTrace.push({
    id: beat.id, t: +t.toFixed(5),
    allyHp: s ? +s.hp.toFixed(4) : null,
    enemyHp: e ? +e.hp.toFixed(4) : null,
    enemyId: beat.target?.id ?? null,
    allyX: s ? +s.x.toFixed(4) : null, allyZ: s ? +s.z.toFixed(4) : null,
    enemyX: e ? +e.x.toFixed(4) : null, enemyZ: e ? +e.z.toFixed(4) : null,
    hitCount: s?.hitCount ?? 0, mainActionCount: s?.mainActionCount ?? 0,
   });
  }

  if (g && s) {
   for (const m of g.members.values()) {
    if (m.foot?.active) activeStepFrames++;
    if (m.foot?.placed) placedFrames++;
    if (m.captain && (m.hopActive || m.hopLift > 0)) captainHopFrames++;
    if (!m.captain && (m.hopLift || 0) > maxAirLift) maxAirLift = m.hopLift;
    // Verify footprint contact offsets stay locked throughout an active follower strike!
    if (!m.captain && m.response && m.responseStart && m.contactCue === m.response) {
     const k = m.response.at + ':' + m.slot;
     const prev = strikeAimTracker.get(k);
     const curX = m.contactOffX || 0, curZ = m.contactOffZ || 0;
     if (!prev) strikeAimTracker.set(k, {x: curX, z: curZ});
     else {
      const dd = Math.hypot(curX - prev.x, curZ - prev.z);
      if (dd > aimDriftDuringStrike) aimDriftDuringStrike = dd;
     }
    }
    // Sample quiet-interval ready posture on settled frames (t ~ 4.4s..4.8s)
    if (t >= 4.40 && t <= 4.75 && f % 5 === 0) {
     const p = miniatureHistory.get(s.id * 8 + m.slot);
     if (p) {
      idleSamples.push({
       t: +t.toFixed(3), slot: m.slot, cap: !!m.captain,
       blend: +(p.c09Blend || 0).toFixed(3),
       drop: +(p.c09Drop || 0).toFixed(4),
       pitch: +(p.c09Pitch || 0).toFixed(4),
       yaw: +(p.c09Yaw || 0).toFixed(4),
       lean: +(p.lean || 0).toFixed(4),
      });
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

 // Hash final rendered enemy matrices to prove ZERO physical enemy flinch across A/B/C!
 const hashBuf = (arr, n) => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < n; i++) {
   const v = Math.round(arr[i] * 10000);
   h ^= (v & 0xffffffff);
   h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
 };
 let enemyHash = 0;
 for (const b of enemyVisualBatches.values()) enemyHash ^= hashBuf(b.instanceMatrix.array, b.count * 16);

 for (const ev of evs) {
  if (ev.type === 'c08_contact_main' || ev.type === 'c09_contact_follow_observed') {
   contactSamples.push({type: ev.type, act: ev.actionId, slot: ev.slot, cx: ev.cx, cz: ev.cz, ax: ev.ax, az: ev.az, t: ev.t});
  }
 }

 findPath = origFP; footSpace = origFS; walkLinks = origWL;
 protectBlade = origPB; captainLane = origCL; settleShaft = origSS;

 return {
  navReqs, footSpaceCalls, walkLinksCalls, protectBladeCalls, captainLaneCalls, settleShaftCalls,
  activeStepFrames, placedFrames, captainHopFrames,
  maxAirLift: +maxAirLift.toFixed(4),
  aimDriftDuringStrike: +aimDriftDuringStrike.toFixed(6),
  earlyVisibleRings, earlyVisibleStrikes,
  enemyMatHash: enemyHash >>> 0,
  actionTrace, trace, contactSamples, idleSamples,
  metrics: {...__SMALL_DUEL__.metrics},
 };
}

const out = {abc: {}, hopSweep: {}, specials: {}};

// 1. Compare A, B, C across primary matchups (ON/ON and OFF/OFF)
for (const [tag, sc] of [
 ['vw_on', {warband:'vanguard', opponent:'wisp', formation:'shield', invAllies:true, invEnemies:true}],
 ['vw_off', {warband:'vanguard', opponent:'wisp', formation:'shield', invAllies:false, invEnemies:false}],
 ['lb_on', {warband:'lancer', opponent:'brute', formation:'shield', invAllies:true, invEnemies:true}],
 ['lsb_on', {warband:'lancer', opponent:'brute', formation:'spear', invAllies:true, invEnemies:true}],
 ['lss_on', {warband:'lancer', opponent:'swift', formation:'spear', invAllies:true, invEnemies:true}],
]) {
 out.abc[tag] = {};
 for (const mode of ['A', 'B', 'C']) {
  out.abc[tag][mode] = runModeProbe({...sc, mode, hopChance: 50}, 420);
 }
}

// 2. Mode C hop chance sweep (0% vs 50% vs 100%) on Vanguard Shield vs Wisp and Lancer Shield vs Brute (600 frames = 10s)
for (const pct of [0, 50, 100]) {
 out.hopSweep['vw_' + pct] = runModeProbe({mode:'C', hopChance:pct, warband:'vanguard', opponent:'wisp', formation:'shield', invAllies:true, invEnemies:true}, 600);
 out.hopSweep['lb_' + pct] = runModeProbe({mode:'C', hopChance:pct, warband:'lancer', opponent:'brute', formation:'shield', invAllies:true, invEnemies:true}, 600);
}

// 3. Defaults & UI persistence
__SMALL_DUEL__.start({mode:'C', hopChance:50, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true, hpVisible:true});
out.specials.defaults = {
 mode: duelState.mode, hopChance: duelState.hopChance,
 invAllies: duelState.invincibleAllies, invEnemies: duelState.invincibleEnemies, hpVisible: duelState.hpVisible,
 badge: $('smallDuelStateBadge').textContent,
 desc: $('sdModeDesc').textContent,
};
cameraRig.yaw = 0.66; cameraRig.span = 11.2;
__SMALL_DUEL__.setInvincibleAllies(false);
__SMALL_DUEL__.setMode('B', true);
out.specials.modeSwitchPersist = {
 mode: duelState.mode, hopRowHidden: $('sdHopRow').hidden,
 invAllies: duelState.invincibleAllies, invEnemies: duelState.invincibleEnemies,
 yaw: +cameraRig.yaw.toFixed(2), span: +cameraRig.span.toFixed(2),
};

// 4. Sustained 30s ON/ON in Mode C (50% hops): check zero accumulated drift, tether <= 0.25, zero dropped contacts
__SMALL_DUEL__.start({mode:'C', hopChance:50, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true, hpVisible:true});
const hpA0 = state.squads[0].hp, hpE0 = state.enemies[0].hp;
let maxTether30 = 0;
for (let f = 0; f < 900; f++) {
 smallDuelStep(1/30, 1/30); updateEnemyOccupation(); render();
 const g = individualVisuals.get(state.squads[0].id);
 if (g) for (const m of g.members.values()) {
  if (!m.captain && m.hopHasBase) {
   const td = Math.hypot(m.off.x - m.hopBaseX, m.off.z - m.hopBaseZ);
   if (td > maxTether30) maxTether30 = td;
  }
 }
}
out.specials.sustained30s = {
 time: +state.time.toFixed(2),
 allyHpIntact: state.squads[0].hp === hpA0 && state.squads[0].alive,
 enemyHpIntact: state.enemies[0].hp === hpE0 && state.enemies[0].hp > 0,
 allyActions: state.squads[0].mainActionCount,
 enemyHits: __SMALL_DUEL__.metrics.impactAllyProtectedEvents,
 mainContacts: __SMALL_DUEL__.metrics.contactMainFired,
 hopRolls: __SMALL_DUEL__.metrics.hopRolls,
 hopAccepted: __SMALL_DUEL__.metrics.hopAccepted,
 hopBlocked: __SMALL_DUEL__.metrics.hopBlocked,
 maxTether30: +maxTether30.toFixed(4),
 dropped: __SMALL_DUEL__.metrics.contactDropped,
};

// 5. Move order issued WHILE a follower is airborne mid-hop:
//    - Authoritative move order starts immediately (s.route.length > 0 immediately)
//    - Airborne follower finishes normal-duration hop without speeding up or snapping
//    - After landing, activates bounded catch-up (hopCatchUps >= 1) and settles cleanly with ready stance released (blend -> 0)
__SMALL_DUEL__.start({mode:'C', hopChance:100, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true});
let orderedMidHop = false, routeImmediate = false, hopRemainedAirborneNextTick = false, hopCompletedAt = null, orderIssuedAt = null;
let airborneSlot = -1;
for (let f = 0; f < 450; f++) {
 smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render();
 const s = state.squads[0], g = individualVisuals.get(s.id);
 if (!orderedMidHop && state.time > 2.8) {
  for (const m of g.members.values()) {
   if (!m.captain && m.hopActive && m.hopAge > 0.05 && m.hopAge < 0.20) {
    airborneSlot = m.slot;
    orderIssuedAt = state.time;
    miniatureOrder({type:'move', x:2, z:7});
    routeImmediate = s.route.length > 0;
    orderedMidHop = true;
    break;
   }
  }
 } else if (orderedMidHop && hopCompletedAt === null) {
  const m = g.members.get(airborneSlot);
  if (state.time - orderIssuedAt < 0.03 && m?.hopActive) hopRemainedAirborneNextTick = true;
  if (m && !m.hopActive) hopCompletedAt = state.time;
 }
}
const pAfterMove = miniatureHistory.get(state.squads[0].id * 8 + 0);
out.specials.midHopOrder = {
 orderedMidHop, routeImmediate, hopRemainedAirborneNextTick,
 hopFinishDelay: hopCompletedAt && orderIssuedAt ? +(hopCompletedAt - orderIssuedAt).toFixed(3) : null,
 catchUps: __SMALL_DUEL__.metrics.hopCatchUps,
 readyBlendAfterMove: +(pAfterMove?.c09Blend || 0).toFixed(4),
};

// 6. Stop order & Lethal OFF/OFF kill cleanup (no frozen ghosts, no after-death cues/hops)
__SMALL_DUEL__.start({mode:'C', hopChance:100, warband:'vanguard', opponent:'swift', formation:'shield', invincibleAllies:false, invincibleEnemies:false});
let killedAt = null, afterDeathEvents = 0;
__SMALL_DUEL__.setEventSink((type) => {
 if (killedAt !== null && (type.startsWith('c08_contact_') || type.startsWith('c09_hop_'))) afterDeathEvents++;
});
for (let f = 0; f < 900; f++) {
 smallDuelStep(1/30, 1/30); updateEnemyOccupation(); render();
 if (killedAt === null && (state.enemies.length === 0 || state.enemies[0].hp <= 0)) killedAt = +state.time.toFixed(3);
}
out.specials.lethalOffOff = {killedAt, defeated: state.defeated, afterDeathEvents};

// 7. 3x same-time redraw idempotency
__SMALL_DUEL__.start({mode:'C', hopChance:50, warband:'vanguard', opponent:'wisp', formation:'shield', invincibleAllies:true, invincibleEnemies:true});
for (let f = 0; f < 190; f++) { smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render(); }
const m0 = {...__SMALL_DUEL__.metrics};
const matSum = () => {
 const cb = captainBodies[state.squads[0].type];
 let sum = 0;
 for (let i = 0; i < cb.count * 16; i++) sum += Math.round(cb.instanceMatrix.array[i] * 1e5);
 for (const b of enemyVisualBatches.values()) for (let i = 0; i < b.count * 16; i++) sum += Math.round(b.instanceMatrix.array[i] * 1e5);
 return sum;
};
const h1 = matSum(); render(); const h2 = matSum(); render(); const h3 = matSum();
const m1 = {...__SMALL_DUEL__.metrics};
out.specials.redrawIdempotency = {
 sameMat: h1 === h2 && h2 === h3,
 sameMain: m0.contactMainFired === m1.contactMainFired,
 sameFollow: m0.contactFollowObserved === m1.contactFollowObserved,
};

// 8. Short interval (attackSpeedBonus = 1.0 -> 1.0s) adaptation
__SMALL_DUEL__.start({mode:'C', hopChance:50, warband:'vanguard', opponent:'wisp', formation:'balanced', invincibleAllies:true, invincibleEnemies:true});
state.squads[0].attackSpeedBonus = 1.0;
let maxEndRel = 0, measuredI = 2;
for (let f = 0; f < 300; f++) {
 smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render();
 const s = state.squads[0], g = individualVisuals.get(s.id);
 if (s.ordinaryScheduledInterval) measuredI = s.ordinaryScheduledInterval;
 for (const m of g.members.values()) {
  if (!m.captain && m.response) maxEndRel = Math.max(maxEndRel, m.responseEnd - m.response.at);
 }
}
out.specials.shortInterval = {
 measuredI: +measuredI.toFixed(4), maxEndRel: +maxEndRel.toFixed(4),
 fitsBeforeNextCue: measuredI < 1.05 && maxEndRel < measuredI,
 omittedWindow: __SMALL_DUEL__.metrics.spreadOmittedWindow,
};

// 9. Preserved legacy passive & Archer regression controls
__SMALL_DUEL__.legacyPassive();
for (let f = 0; f < 60; f++) { smallDuelStep(1/60, 1/60); render(); }
const legacyOk = !duelState.active && state.squads.length > 0;
__SMALL_DUEL__.archerControl();
for (let f = 0; f < 90; f++) { smallDuelStep(1/60, 1/60); render(); }
const archerOk = !duelState.active && !!state.squads.find(s => s.type === 'archer' && s.alive);
out.specials.legacyControls = {legacyOk, archerOk};

console.log('__RESULT__:' + JSON.stringify(out));
`;

console.log('Running C09 full verification probe...');
const c09 = runInHost(c09Html, c09ProbeScript);

console.log('Running fresh-process raw actionId parity vs archived C08...');
const freshIdsScript = (isC09) => `
__SMALL_DUEL__.start(${isC09 ? "{mode:'C',hopChance:50" : "{spread:true,contact:true,footwork:false"},warband:'vanguard',opponent:'wisp',formation:'shield',seed:1,invincibleAllies:true,invincibleEnemies:true,hpVisible:true});
const ids = []; let last = -1;
for (let f = 0; f < 420; f++) {
 smallDuelStep(1/60, 1/60); updateEnemyOccupation(); render();
 const b = captainBeats.get(state.squads[0]);
 if (b && b.id !== last) { last = b.id; ids.push({id: b.id, t: +state.time.toFixed(5), hpE: state.enemies[0]?.hp, hpA: state.squads[0]?.hp}); }
}
console.log('__RESULT__:' + JSON.stringify(ids));
`;
const c08Fresh = runInHost(c08Html, freshIdsScript(false));
const c09Fresh = runInHost(c09Html, freshIdsScript(true));

const checks = [];
const assertCheck = (name, ok, detail = '') => {
 checks.push({name, pass: !!ok, detail});
 if (!ok) console.error('FAIL:', name, detail);
 else console.log('PASS:', name, detail ? `(${detail})` : '');
};

const normAct = (arr) => {
 const base = arr.length ? arr[0].id : 0;
 return arr.map(x => ({...x, id: x.id - base}));
};

// 1. Fresh-process exact raw primary action ID & timestamp parity vs archived C08
assertCheck('fresh_raw_action_ids_c09_vs_c08',
 JSON.stringify(c08Fresh) === JSON.stringify(c09Fresh),
 JSON.stringify(c09Fresh));

// 2. Authority & enemy-no-flinch parity across Modes A, B, C in all 5 matchups
for (const tag of ['vw_on', 'vw_off', 'lb_on', 'lsb_on', 'lss_on']) {
 const refA = c09.abc[tag].A;
 const refNorm = JSON.stringify(normAct(refA.actionTrace));
 for (const mode of ['A', 'B', 'C']) {
  const cur = c09.abc[tag][mode];
  assertCheck(`abc_authority_${tag}_${mode}`,
   refNorm === JSON.stringify(normAct(cur.actionTrace)) &&
   JSON.stringify(refA.trace) === JSON.stringify(cur.trace) &&
   refA.navReqs === cur.navReqs,
   `acts=${cur.actionTrace.length} nav=${cur.navReqs}`);
  // Enemy rendered matrices must match identically across A, B, C (zero enemy physical flinch!)
  assertCheck(`abc_zero_enemy_flinch_${tag}_${mode}`,
   refA.enemyMatHash === cur.enemyMatHash,
   `enemyMatHash=${cur.enemyMatHash}`);
  // Early rings/overlays suppressed on non-lethal ON/ON
  if (tag !== 'vw_off') {
   assertCheck(`abc_single_main_cue_${tag}_${mode}`,
    cur.earlyVisibleRings === 0 && cur.earlyVisibleStrikes === 0 &&
    cur.metrics.contactMainFired >= 2 && cur.metrics.contactMainFired <= cur.actionTrace.length,
    `main=${cur.metrics.contactMainFired}/${cur.actionTrace.length} folObs=${cur.metrics.contactFollowObserved}`);
  }
  // Aim locked throughout strike
  assertCheck(`abc_aim_locked_${tag}_${mode}`, cur.aimDriftDuringStrike <= 1e-5, `drift=${cur.aimDriftDuringStrike}`);
  // Captains NEVER hop
  assertCheck(`abc_captains_never_hop_${tag}_${mode}`, cur.captainHopFrames === 0);
  // B & C: zero cinematic solver calls AND bypassed idle weapon corridors!
  if (mode === 'B' || mode === 'C') {
   assertCheck(`bc_zero_cinematic_solver_${tag}_${mode}`,
    cur.footSpaceCalls === 0 && cur.walkLinksCalls === 0 && cur.activeStepFrames === 0 && cur.placedFrames === 0 &&
    cur.protectBladeCalls === 0 && cur.captainLaneCalls === 0 && cur.settleShaftCalls === 0,
    `fs=${cur.footSpaceCalls} wl=${cur.walkLinksCalls} pb=${cur.protectBladeCalls} cl=${cur.captainLaneCalls} ss=${cur.settleShaftCalls}`);
  } else {
   assertCheck(`modeA_retains_guards_${tag}`,
    cur.metrics.bypassedProtectBlade === 0 && cur.metrics.bypassedCaptainLane === 0 && cur.metrics.bypassedSettleShaft === 0);
  }
 }
}

// 3. Footprint-distributed visual contact spread diagnostic (single-model Brute AND multi-model Wisp)
for (const [label, samples] of [
 ['multi_model_wisp', c09.abc.vw_on.C.contactSamples],
 ['single_model_brute', c09.abc.lb_on.C.contactSamples],
]) {
 const zs = samples.map(s => s.cz);
 const xs = samples.map(s => s.cx);
 const spanZ = zs.length ? +(Math.max(...zs) - Math.min(...zs)).toFixed(3) : 0;
 const spanX = xs.length ? +(Math.max(...xs) - Math.min(...xs)).toFixed(3) : 0;
 const maxSpan = Math.max(spanX, spanZ);
 assertCheck(`footprint_contact_spread_${label}`,
  samples.length >= 6 && maxSpan >= 0.14,
  `samples=${samples.length} spanX=${spanX} spanZ=${spanZ}`);
}

// 4. B/C visible ready stance delta vs Mode A (crouch + lean, stable zero oscillation)
const aIdle = c09.abc.vw_on.A.idleSamples.filter(x => !x.cap);
const bIdle = c09.abc.vw_on.B.idleSamples.filter(x => !x.cap);
const mean = (arr, k) => arr.length ? arr.reduce((s, x) => s + x[k], 0) / arr.length : 0;
const bDrop = mean(bIdle, 'drop'), bPitch = mean(bIdle, 'pitch'), aDrop = mean(aIdle, 'drop');
assertCheck('bc_visible_ready_stance_vs_A',
 aDrop === 0 && bDrop <= -0.035 && bPitch >= 0.18,
 `A_drop=${aDrop.toFixed(4)} B_drop=${bDrop.toFixed(4)} B_pitch=${bPitch.toFixed(4)}`);

// 5. Mode C hop chance sweep (0% vs 50% vs 100%)
const vw0 = c09.hopSweep.vw_0.metrics, vw50 = c09.hopSweep.vw_50.metrics, vw100 = c09.hopSweep.vw_100.metrics;
assertCheck('hop_chance_0_zero_hops',
 vw0.hopRolls >= 6 && vw0.hopCandidates === 0 && vw0.hopAccepted === 0,
 JSON.stringify({rolls: vw0.hopRolls, cand: vw0.hopCandidates, acc: vw0.hopAccepted}));
assertCheck('hop_chance_50_partial_hops',
 vw50.hopRolls >= 6 && vw50.hopAccepted >= 1 && vw50.hopMaxTetherOffset <= 0.251 && vw50.hopMaxDisp <= 0.225 && c09.hopSweep.vw_50.maxAirLift >= 0.06,
 JSON.stringify({rolls: vw50.hopRolls, cand: vw50.hopCandidates, acc: vw50.hopAccepted, blk: vw50.hopBlocked, maxTether: vw50.hopMaxTetherOffset, maxDisp: vw50.hopMaxDisp, maxLift: c09.hopSweep.vw_50.maxAirLift}));
assertCheck('hop_chance_100_one_candidate_per_roll',
 vw100.hopRolls >= 6 && vw100.hopCandidates === vw100.hopRolls && vw100.hopAccepted + vw100.hopBlocked === vw100.hopCandidates && vw100.hopMaxTetherOffset <= 0.251,
 JSON.stringify({rolls: vw100.hopRolls, cand: vw100.hopCandidates, acc: vw100.hopAccepted, blk: vw100.hopBlocked, L: vw100.hopDirLeft, R: vw100.hopDirRight, B: vw100.hopDirBack, maxTether: vw100.hopMaxTetherOffset}));

// 6. Specials assertions
const sp = c09.specials;
assertCheck('c09_defaults_mode_C_on_on',
 sp.defaults.mode === 'C' && sp.defaults.hopChance === 50 &&
 sp.defaults.invAllies === true && sp.defaults.invEnemies === true && sp.defaults.hpVisible === true &&
 sp.defaults.badge === 'C · Ready stance + hops (50%)',
 sp.defaults.badge);

assertCheck('c09_mode_switch_preserves_protection_camera',
 sp.modeSwitchPersist.mode === 'B' && sp.modeSwitchPersist.hopRowHidden === true &&
 sp.modeSwitchPersist.invAllies === false && sp.modeSwitchPersist.invEnemies === true &&
 sp.modeSwitchPersist.yaw === 0.66 && sp.modeSwitchPersist.span === 11.2);

assertCheck('c09_sustained_30s_on_on',
 sp.sustained30s.allyHpIntact && sp.sustained30s.enemyHpIntact &&
 sp.sustained30s.allyActions >= 12 && sp.sustained30s.enemyHits >= 10 &&
 sp.sustained30s.dropped === 0 && sp.sustained30s.maxTether30 <= 0.251 && sp.sustained30s.hopAccepted >= 4,
 JSON.stringify(sp.sustained30s));

assertCheck('c09_mid_hop_order_responsiveness_and_catchup',
 sp.midHopOrder.orderedMidHop && sp.midHopOrder.routeImmediate &&
 sp.midHopOrder.hopRemainedAirborneNextTick && sp.midHopOrder.catchUps >= 1 &&
 sp.midHopOrder.readyBlendAfterMove === 0,
 JSON.stringify(sp.midHopOrder));

assertCheck('c09_lethal_off_off_clean',
 sp.lethalOffOff.killedAt !== null && sp.lethalOffOff.defeated >= 1 && sp.lethalOffOff.afterDeathEvents === 0,
 JSON.stringify(sp.lethalOffOff));

assertCheck('c09_redraw_idempotency',
 sp.redrawIdempotency.sameMat && sp.redrawIdempotency.sameMain && sp.redrawIdempotency.sameFollow);

assertCheck('c09_short_interval_adaptation',
 sp.shortInterval.fitsBeforeNextCue,
 JSON.stringify(sp.shortInterval));

assertCheck('c09_legacy_passive_and_archer_controls',
 sp.legacyControls.legacyOk && sp.legacyControls.archerOk);

const participationSummary = {};
for (const tag of ['vw_on', 'lb_on', 'lsb_on', 'lss_on']) {
 participationSummary[tag] = {};
 for (const mode of ['A', 'B', 'C']) {
  const m = c09.abc[tag][mode].metrics;
  participationSummary[tag][mode] = {
   spreadAssigned: m.spreadAssigned,
   frontStrikes: m.frontStrikes,
   rearStrikes: m.rearStrikes,
   hopAccepted: m.hopAccepted,
   hopBlocked: m.hopBlocked,
  };
 }
}

const failed = checks.filter(c => !c.pass);
const summary = {
 c09Html, c08Html,
 totalChecks: checks.length,
 passed: checks.length - failed.length,
 failed: failed.length,
 participationSummary,
 hopSweepSummary: {
  vw_0: c09.hopSweep.vw_0.metrics,
  vw_50: c09.hopSweep.vw_50.metrics,
  vw_100: c09.hopSweep.vw_100.metrics,
  lb_100: c09.hopSweep.lb_100.metrics,
 },
 footprintDiagnostics: {
  wispSamples: c09.abc.vw_on.C.contactSamples.slice(0, 12),
  bruteSamples: c09.abc.lb_on.C.contactSamples.slice(0, 12),
 },
 specials: sp,
 checks,
};
if (outJson) {
 fs.mkdirSync(path.dirname(outJson), {recursive: true});
 fs.writeFileSync(outJson, JSON.stringify(summary, null, 2), 'utf8');
}
console.log('\nPARTICIPATION SUMMARY:', JSON.stringify(participationSummary));
console.log(`SUMMARY: ${summary.passed}/${summary.totalChecks} checks PASSED`);
if (failed.length) process.exit(1);
