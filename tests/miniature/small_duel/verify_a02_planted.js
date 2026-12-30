// P-VIS-03 / P04-C07-A02 targeted verification:
// 1. UI labels & preserved A01 defaults (ON/ON, Impact Off, HP On)
// 2. Absolute step-free guarantee in Modes B & D (zero footSpace/step/chain/nav calls, zero boot drift)
// 3. Sustained ON/ON rendered-transform expression (captains + followers) & arm/two-grip integrity
// 4. Interruption priority on new attack, move, stop, target loss & clean return to neutral
// 5. Same-time redraw idempotency in Modes B & D
// 6. ON/ON and OFF/OFF authority parity across Modes A-E

const report = {
 labelsAndDefaults: null,
 stepFreeInvariants: {},
 renderedExpression: {},
 armAndGripIntegrity: {},
 interruptions: {},
 redrawIdempotency: {},
 authorityParity: {},
 failures: [],
};

function assert(cond, msg) {
 if (!cond) {
  report.failures.push(msg);
  throw new Error('ASSERT FAILED: ' + msg);
 }
}

function step(dt = 1 / 60, doRender = true) {
 smallDuelStep(dt, dt);
 if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
 if (doRender) render();
}

const POS = new THREE.Vector3(), QUAT = new THREE.Quaternion(), SCL = new THREE.Vector3();
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
const EUL = new THREE.Euler(0, 0, 0, 'YXZ');
const INV_YAW = new THREE.Quaternion(), LOCAL_Q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

function bodyAngles(mat, yaw) {
 mat.decompose(POS, QUAT, SCL);
 INV_YAW.setFromAxisAngle(UP, -yaw);
 LOCAL_Q.copy(INV_YAW).multiply(QUAT);
 EUL.setFromQuaternion(LOCAL_Q, 'YXZ');
 return {pitch: EUL.x * 180 / Math.PI, yaw: EUL.y * 180 / Math.PI, roll: EUL.z * 180 / Math.PI};
}

// ---------- 1. Labels & Fresh Launch Defaults ----------
{
 const snap = window.__SMALL_DUEL__.snapshot();
 assert(snap.mode === 'A', 'Default mode must be A');
 assert(snap.invincibleAllies === true && snap.invincibleEnemies === true, 'Default invincibility must be ON/ON');
 assert(snap.impactResponse === false && snap.hpVisible === true, 'Default switches must be Impact Off / HP On');
 assert(DUEL_MODES.B === 'Strong recovery', `Expected DUEL_MODES.B="Strong recovery", got "${DUEL_MODES.B}"`);
 assert(DUEL_MODES.D === 'Active guard (strong)', `Expected DUEL_MODES.D="Active guard (strong)", got "${DUEL_MODES.D}"`);
 assert(DUEL_MODES.A === 'Current' && DUEL_MODES.C === 'Recovery + step' && DUEL_MODES.E === 'Minimal step', 'A/C/E labels changed');
 const modeBtns = [...document.getElementById('smallDuelPanel').querySelectorAll('[data-mode]')];
 const byMode = Object.fromEntries(modeBtns.map(b => [b.dataset.mode, b.textContent || b._innerHTML]));
 report.labelsAndDefaults = {
  modes: {...DUEL_MODES},
  invincibleAllies: snap.invincibleAllies,
  invincibleEnemies: snap.invincibleEnemies,
  impactResponse: snap.impactResponse,
  hpVisible: snap.hpVisible,
 };
}

// ---------- 2 & 3. Step-Free Invariants, Rendered Expression & Arm/Grip Integrity ----------
for (const [label, mode, warband, opponent] of [
 ['vanguard_wisp_B', 'B', 'vanguard', 'wisp'],
 ['vanguard_wisp_D', 'D', 'vanguard', 'wisp'],
 ['lancer_brute_B', 'B', 'lancer', 'brute'],
 ['lancer_brute_D', 'D', 'lancer', 'brute'],
]) {
 window.__SMALL_DUEL__.start({
  mode, warband, opponent, formation: 'shield', seed: 1,
  invincibleAllies: true, invincibleEnemies: true, impactResponse: false, hpVisible: false, closeInspect: false,
 });
 cameraRig.span = CAMERA_DEFAULT_SPAN;
 resize();

 const dt = 1 / 60;
 // Settle opening approach & formation (4.5s)
 for (let i = 0; i < 270; i++) step(dt, i % 2 === 0);
 render();

 const squad = state.squads[0];
 const group = individualVisuals.get(squad.id);
 const spear = squad.type === 'lancer';
 const kit = miniKits[squad.type];
 const capBody = captainBodies[squad.type];

 // Instrument step/clearance/nav calls and arm/grip geometry during sustained 9s ON/ON melee!
 let footSpaceCalls = 0, cStepCalls = 0, eStepCalls = 0, walkLinkCalls = 0, navCalls = 0;
 let activeFootFrames = 0, placedFootFrames = 0, chainFrames = 0;
 let minArmZ = Infinity, maxSegLen = 0, nanCount = 0;
 let maxBootDrift = 0;

 const origFS = footSpace, origCS = attemptModeCStep, origES = attemptModeEStep;
 const origWL = walkLinks, origWML = walkMinimalLink, origFP = findPath, origSleeve = sleeveSegment;
 footSpace = function(...a) { footSpaceCalls++; return origFS.apply(this, a); };
 attemptModeCStep = function(...a) { cStepCalls++; return origCS.apply(this, a); };
 attemptModeEStep = function(...a) { eStepCalls++; return origES.apply(this, a); };
 walkLinks = function(...a) { walkLinkCalls++; return origWL.apply(this, a); };
 walkMinimalLink = function(...a) { walkLinkCalls++; return origWML.apply(this, a); };
 findPath = function(...a) { navCalls++; return origFP.apply(this, a); };
 sleeveSegment = function(a, b, color) {
  const len = a.distanceTo(b);
  if (!Number.isFinite(len)) nanCount++;
  if (len > maxSegLen) maxSegLen = len;
  if (a.z < minArmZ) minArmZ = a.z;
  if (b.z < minArmZ) minArmZ = b.z;
  return origSleeve(a, b, color);
 };

 const perSlot = new Map();
 for (const m of group.members.values()) {
  if (m.isBackup || m.isBanner || m.support) continue;
  perSlot.set(m.slot, {
   captain: !!m.captain,
   refBoots: null,
   minP: Infinity, maxP: -Infinity,
   minR: Infinity, maxR: -Infinity,
   crowns: [], tips: [],
   strikeLeakFrames: 0,
   quietFrames: 0,
   recDurs: [],
  });
 }

 const captured = new Map();
 const origSub = submitMiniature;
 let curSlot = -1;
 const origB = kit.body.setMatrixAt.bind(kit.body);
 const origC = capBody.setMatrixAt.bind(capBody);
 const origW = kit.weapon.setMatrixAt.bind(kit.weapon);
 const origBt = miniBoots.setMatrixAt.bind(miniBoots);
 kit.body.setMatrixAt = (i, mat) => { if (curSlot >= 0) { const c = captured.get(curSlot); if (c) c.body = mat.clone(); } return origB(i, mat); };
 capBody.setMatrixAt = (i, mat) => { if (curSlot >= 0) { const c = captured.get(curSlot); if (c) c.body = mat.clone(); } return origC(i, mat); };
 kit.weapon.setMatrixAt = (i, mat) => { if (curSlot >= 0) { const c = captured.get(curSlot); if (c) c.weapon = mat.clone(); } return origW(i, mat); };
 miniBoots.setMatrixAt = (i, mat) => { if (curSlot >= 0) { const c = captured.get(curSlot); if (c) (c.boots ??= []).push(mat.clone()); } return origBt(i, mat); };
 submitMiniature = function(s, i, m, gx, gz, t, mr) {
  if (s === squad && perSlot.has(m.slot)) { curSlot = m.slot; captured.set(m.slot, {}); } else curSlot = -1;
  const r = origSub(s, i, m, gx, gz, t, mr);
  curSlot = -1;
  return r;
 };

 const dShiftTimes = [];
 window.__SMALL_DUEL__.setEventSink((ev, t, d) => {
  if (ev === 'recovery_start' && perSlot.has(d.slot)) perSlot.get(d.slot).recDurs.push(d.dur);
  if (ev === 'd_guard_shift') dShiftTimes.push({t: +t.toFixed(3), slot: d.slot});
 });

 try {
  for (let i = 0; i < 540; i++) { // 9s sustained melee
   smallDuelStep(dt, dt);
   if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
   for (const m of group.members.values()) {
    if (m.foot?.active) activeFootFrames++;
    if (m.foot?.placed) placedFootFrames++;
   }
   if ((group.chains?.length || 0) > 0) chainFrames++;
   if (i % 2 !== 0) continue;
   captured.clear();
   render();
   const t = state.time;
   const beat = captainBeats.get(squad);
   for (const [slot, rec] of perSlot.entries()) {
    const m = group.members.get(slot);
    const p = miniatureHistory.get(squad.id * 8 + slot);
    const c = captured.get(slot);
    if (!m || !p || !c?.body || !c?.weapon) continue;
    const inStrike = m.captain ? !!(beat && !beat.closed && (t - beat.at) < 0.44) : !!(m.response || m.gesture.swing > 1e-4);
    if (inStrike) {
     if (p.dStrongActive) rec.strikeLeakFrames++;
     continue;
    }
    rec.quietFrames++;
    const ang = bodyAngles(c.body, p.yaw);
    if (ang.pitch < rec.minP) rec.minP = ang.pitch;
    if (ang.pitch > rec.maxP) rec.maxP = ang.pitch;
    if (ang.roll < rec.minR) rec.minR = ang.roll;
    if (ang.roll > rec.maxR) rec.maxR = ang.roll;
    V1.set(0, m.captain ? 0.46 : 0.49, 0).applyMatrix4(c.body);
    const cp = project(V1.x + MAP_CENTER.x, V1.y, V1.z + (H - 1) / 2);
    rec.crowns.push([cp.x, cp.y]);
    V2.set(0, spear ? 0.54 : 0.306, 0).applyMatrix4(c.weapon);
    const tp = project(V2.x + MAP_CENTER.x, V2.y, V2.z + (H - 1) / 2);
    rec.tips.push([tp.x, tp.y]);
    if (c.boots?.length >= 2) {
     const b0 = new THREE.Vector3().setFromMatrixPosition(c.boots[0]);
     const b1 = new THREE.Vector3().setFromMatrixPosition(c.boots[1]);
     if (!rec.refBoots) rec.refBoots = [b0, b1];
     else {
      maxBootDrift = Math.max(maxBootDrift, b0.distanceTo(rec.refBoots[0]), b1.distanceTo(rec.refBoots[1]));
     }
    }
   }
  }
 } finally {
  window.__SMALL_DUEL__.setEventSink(null);
  footSpace = origFS; attemptModeCStep = origCS; attemptModeEStep = origES;
  walkLinks = origWL; walkMinimalLink = origWML; findPath = origFP; sleeveSegment = origSleeve;
  submitMiniature = origSub;
  kit.body.setMatrixAt = origB; capBody.setMatrixAt = origC; kit.weapon.setMatrixAt = origW; miniBoots.setMatrixAt = origBt;
 }

 assert(footSpaceCalls === 0 && cStepCalls === 0 && eStepCalls === 0 && walkLinkCalls === 0 && navCalls === 0,
  `${label}: unexpected step/clearance/nav calls (${footSpaceCalls},${cStepCalls},${eStepCalls},${walkLinkCalls},${navCalls})`);
 assert(activeFootFrames === 0 && placedFootFrames === 0 && chainFrames === 0,
  `${label}: foot station/chain activated in step-free mode`);
 assert(maxBootDrift < 1e-4, `${label}: boot moved during planted expression (${maxBootDrift})`);
 assert(nanCount === 0, `${label}: non-finite sleeve geometry`);
 assert(minArmZ >= -0.05, `${label}: arm pulled behind torso (minArmZ=${minArmZ})`);

 report.stepFreeInvariants[label] = {
  footSpaceCalls, cStepCalls, eStepCalls, walkLinkCalls, navCalls,
  activeFootFrames, placedFootFrames, chainFrames,
  maxBootDrift: +maxBootDrift.toFixed(6),
 };
 report.armAndGripIntegrity[label] = {
  minArmZ: +minArmZ.toFixed(4),
  maxSegLen: +maxSegLen.toFixed(4),
  nanCount,
 };

 const span2 = arr => {
  let mx = 0;
  for (let i = 0; i < arr.length; i++)
   for (let j = i + 1; j < arr.length; j++) {
    const d = Math.hypot(arr[i][0] - arr[j][0], arr[i][1] - arr[j][1]);
    if (d > mx) mx = d;
   }
  return mx;
 };

 const slotSummary = {};
 for (const [slot, rec] of perSlot.entries()) {
  assert(rec.strikeLeakFrames === 0, `${label} slot ${slot}: strong B/D leaked into active strike (${rec.strikeLeakFrames} frames)`);
  const pitchSpan = +(rec.maxP - rec.minP).toFixed(2);
  const rollSpan = +(rec.maxR - rec.minR).toFixed(2);
  const crownPx = +span2(rec.crowns).toFixed(2);
  const tipPx = +span2(rec.tips).toFixed(2);
  slotSummary[slot] = {captain: rec.captain, pitchSpan, rollSpan, crownPx, tipPx, recDurs: rec.recDurs};
  if (mode === 'B' && (rec.captain || rec.recDurs.length > 0)) {
   assert(pitchSpan >= 14, `${label} slot ${slot}: B torso pitch span too small (${pitchSpan}°)`);
   assert(crownPx >= 2.2, `${label} slot ${slot}: B crown px span too small (${crownPx}px)`);
   assert(tipPx >= 5.0, `${label} slot ${slot}: B weapon tip px span too small (${tipPx}px)`);
   for (const d of rec.recDurs) assert(d >= 0.75 && d <= 1.05, `${label} slot ${slot}: B recovery dur out of target (${d}s)`);
  }
  if (mode === 'D') {
   assert(pitchSpan >= 10, `${label} slot ${slot}: D torso pitch span too small (${pitchSpan}°)`);
   assert(rollSpan >= 10, `${label} slot ${slot}: D torso roll span too small (${rollSpan}°)`);
   assert(crownPx >= 3.0, `${label} slot ${slot}: D crown px span too small (${crownPx}px)`);
   assert(tipPx >= 5.5, `${label} slot ${slot}: D weapon tip px span too small (${tipPx}px)`);
  }
 }
 if (mode === 'D') {
  const uniqueTimes = new Set(dShiftTimes.map(x => x.t)).size;
  assert(dShiftTimes.length >= 15 && uniqueTimes >= 10, `${label}: D transitions too sparse or synchronized (${dShiftTimes.length} shifts, ${uniqueTimes} unique times)`);
 }
 report.renderedExpression[label] = slotSummary;
}

// ---------- 4. Interruption Priority & Return to Neutral Out of Combat ----------
{
 const dt = 1 / 60;
 // 4a. Move interruption in B and D
 for (const mode of ['B', 'D']) {
  window.__SMALL_DUEL__.start({mode, warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1, invincibleAllies: true, invincibleEnemies: true, impactResponse: false, hpVisible: false});
  for (let i = 0; i < 300; i++) step(dt, i % 2 === 0);
  // Issue move order away from enemy
  miniatureOrder({type: 'move', x: 3, z: 7});
  for (let i = 0; i < 45; i++) step(dt, true); // 0.75s moving away
  const squad = state.squads[0];
  const group = individualVisuals.get(squad.id);
  let lingeringStrong = 0;
  for (const m of group.members.values()) {
   const p = miniatureHistory.get(squad.id * 8 + m.slot);
   if (p?.dStrongActive) lingeringStrong++;
  }
  assert(lingeringStrong === 0, `Mode ${mode}: strong overlay lingered during move order (${lingeringStrong})`);
  report.interruptions[`move_${mode}`] = {lingeringStrong: 0};
 }

 // 4b. Stop order interruption in B and D
 for (const mode of ['B', 'D']) {
  window.__SMALL_DUEL__.start({mode, warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1, invincibleAllies: true, invincibleEnemies: true, impactResponse: false, hpVisible: false});
  for (let i = 0; i < 300; i++) step(dt, i % 2 === 0);
  miniatureOrder({type: 'hold'});
  for (let i = 0; i < 40; i++) step(dt, true);
  const squad = state.squads[0];
  const group = individualVisuals.get(squad.id);
  let activeRec = 0;
  for (const m of group.members.values()) if (m.duelRec?.active) activeRec++;
  assert(activeRec === 0, `Mode ${mode}: recovery remained active after Stop order`);
  report.interruptions[`stop_${mode}`] = {activeRec: 0};
 }

 // 4c. Target loss / enemy defeat (OFF/OFF Vanguard vs Swift) returns cleanly to neutral!
 for (const mode of ['B', 'D']) {
  const {ally, enemy} = window.__SMALL_DUEL__.start({mode, warband: 'vanguard', opponent: 'swift', formation: 'shield', seed: 1, invincibleAllies: false, invincibleEnemies: false, impactResponse: false, hpVisible: false});
  for (let i = 0; i < 20 * 60 && enemy.hp > 0; i++) step(dt, i % 2 === 0);
  assert(enemy.hp <= 0, `Mode ${mode} target-loss test: Swift not defeated in 20s`);
  // Run 1.5s post-defeat -> every member must settle back to neutral (dStrongActive === false)
  for (let i = 0; i < 90; i++) step(dt, true);
  const group = individualVisuals.get(ally.id);
  let lingering = 0, maxLean = 0;
  for (const m of group.members.values()) {
   const p = miniatureHistory.get(ally.id * 8 + m.slot);
   if (p?.dStrongActive) lingering++;
   if (p) maxLean = Math.max(maxLean, Math.abs(p.dBodyLean || 0), Math.abs(p.dBodyRoll || 0), Math.abs(p.dBodyTwist || 0));
  }
  assert(lingering === 0 && maxLean < 1e-4, `Mode ${mode}: did not return to neutral after target defeat (lingering=${lingering}, maxLean=${maxLean})`);
  report.interruptions[`targetLoss_${mode}`] = {enemyHp: enemy.hp, lingering: 0, maxLean};
 }
}

// ---------- 5. Same-Time Redraw Idempotency (Modes B & D) ----------
for (const [mode, warband, opponent] of [['B', 'vanguard', 'wisp'], ['D', 'vanguard', 'wisp'], ['B', 'lancer', 'brute'], ['D', 'lancer', 'brute']]) {
 window.__SMALL_DUEL__.start({mode, warband, opponent, formation: 'shield', seed: 1, invincibleAllies: true, invincibleEnemies: true, impactResponse: false, hpVisible: false});
 for (let i = 0; i < 310; i++) step(1 / 60, i % 2 === 0);
 render();
 const kit = miniKits[warband], cap = captainBodies[warband];
 const snap1 = [
  Array.from(kit.body.instanceMatrix.array.slice(0, kit.body.count * 16)),
  Array.from(cap.instanceMatrix.array.slice(0, cap.count * 16)),
  Array.from(kit.weapon.instanceMatrix.array.slice(0, kit.weapon.count * 16)),
 ];
 render(); // Second render at exact same state.time!
 const snap2 = [
  Array.from(kit.body.instanceMatrix.array.slice(0, kit.body.count * 16)),
  Array.from(cap.instanceMatrix.array.slice(0, cap.count * 16)),
  Array.from(kit.weapon.instanceMatrix.array.slice(0, kit.weapon.count * 16)),
 ];
 assert(JSON.stringify(snap1) === JSON.stringify(snap2), `Same-time redraw drift in ${warband}_${mode}`);
 report.redrawIdempotency[`${warband}_${mode}`] = true;
}

// ---------- 6. ON/ON & OFF/OFF Authority Parity Across Modes A-E ----------
for (const [tag, invA, invE] of [['ON_ON', true, true], ['OFF_OFF', false, false]]) {
 let ref = null;
 for (const mode of ['A', 'B', 'C', 'D', 'E']) {
  const {ally, enemy} = window.__SMALL_DUEL__.start({
   mode, warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1,
   invincibleAllies: invA, invincibleEnemies: invE, impactResponse: false, hpVisible: true,
  });
  const tr = [];
  for (let k = 0; k < 240; k++) {
   step(1 / 30, true);
   if (k % 5 === 0) {
    tr.push([
     +state.time.toFixed(4), +ally.x.toFixed(5), +ally.z.toFixed(5), +ally.hp.toFixed(4),
     ally.soldiers, ally.hitCount, ally.mainActionCount,
     +enemy.x.toFixed(5), +enemy.z.toFixed(5), +enemy.hp.toFixed(4),
    ]);
   }
  }
  const s = JSON.stringify(tr);
  if (ref === null) ref = s;
  else assert(s === ref, `${tag} authority diverged in mode ${mode}`);
 }
 report.authorityParity[tag] = true;
}

console.log(JSON.stringify(report, null, 2));
