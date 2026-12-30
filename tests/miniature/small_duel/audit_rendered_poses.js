// P-VIS-03 / P04-C07-A02: Rendered final-draw transform audit for Small Duel B & D.
// Measures ACTUAL final submitted InstancedMesh matrices (torso/helmet, weapon grip & tip,
// buckler, boots) in both station-local coordinates and RTS screen pixels (1280x720, span 16.6),
// with ON/ON, Impact Off, HP Off, over >=4 sustained melee cycles AFTER opening movement settles.
const sd = window.__SMALL_DUEL__;
if (!sd) throw new Error('window.__SMALL_DUEL__ missing');

const POS = new THREE.Vector3();
const QUAT = new THREE.Quaternion();
const SCL = new THREE.Vector3();
const V1 = new THREE.Vector3();
const V2 = new THREE.Vector3();
const EUL = new THREE.Euler(0, 0, 0, 'YXZ');
const INV_YAW = new THREE.Quaternion();
const LOCAL_Q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

function extractBodyLocalAngles(mat, yaw) {
  mat.decompose(POS, QUAT, SCL);
  INV_YAW.setFromAxisAngle(UP, -yaw);
  LOCAL_Q.copy(INV_YAW).multiply(QUAT);
  EUL.setFromQuaternion(LOCAL_Q, 'YXZ');
  return {
    pitchDeg: EUL.x * 180 / Math.PI,
    yawDeg: EUL.y * 180 / Math.PI,
    rollDeg: EUL.z * 180 / Math.PI,
  };
}

function extractWeaponAxisAngles(mat, yaw) {
  // Weapon +Y is along blade/shaft from grip to tip. Transform into unit-facing space.
  V1.set(0, 0, 0).applyMatrix4(mat);
  V2.set(0, 1, 0).applyMatrix4(mat).sub(V1).normalize();
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  // Unit local axes: +Z forward = (sn, 0, cs), +X right = (cs, 0, -sn), +Y up = (0, 1, 0)
  const lx = V2.x * cs - V2.z * sn;
  const ly = V2.y;
  const lz = V2.x * sn + V2.z * cs;
  const pitchFromUpDeg = Math.atan2(Math.hypot(lx, lz), ly) * 180 / Math.PI;
  const forwardPitchDeg = Math.atan2(lz, ly) * 180 / Math.PI;
  const sideTiltDeg = Math.atan2(lx, ly) * 180 / Math.PI;
  return {pitchFromUpDeg, forwardPitchDeg, sideTiltDeg};
}

function toStationLocal(wx, wy, wz, p) {
  const dx = wx - p.x, dy = wy - p.ground, dz = wz - p.z;
  const cs = Math.cos(p.yaw), sn = Math.sin(p.yaw);
  return [dx * cs - dz * sn, dy, dx * sn + dz * cs];
}

function pointWorld(mat, lx, ly, lz) {
  V1.set(lx, ly, lz).applyMatrix4(mat);
  return [V1.x, V1.y, V1.z];
}

function projectPx(wx, wy, wz) {
  const p = project(wx + MAP_CENTER.x, wy, wz + (H - 1) / 2);
  return [p.x, p.y];
}

function dist3(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
function dist2(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

function measureScenario(label, cfg) {
  sd.start({
    mode: cfg.mode,
    warband: cfg.warband,
    opponent: cfg.opponent,
    formation: cfg.formation || 'shield',
    seed: cfg.seed ?? 1,
    invincibleAllies: true,
    invincibleEnemies: true,
    impactResponse: false,
    hpVisible: false,
    closeInspect: false,
  });
  cameraRig.span = CAMERA_DEFAULT_SPAN;
  resize();

  const dt = 1 / 60;
  // Settle opening approach & individualVisuals formation completely (4.5 s with 30Hz render).
  for (let i = 0; i < Math.round(4.5 / dt); i++) {
    smallDuelStep(dt, dt);
    if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
    if (i % 2 === 0) render();
  }
  render();

  const squad = state.squads[0];
  const group = individualVisuals.get(squad.id);
  const spear = squad.type === 'lancer';
  const kit = miniKits[squad.type];
  const capBodyBatch = captainBodies[squad.type];

  const duration = 9.0; // ~4.5 attack cycles at 2.0s rate
  const steps = Math.round(duration / dt);
  const perSlot = new Map();
  for (const m of group.members.values()) {
    if (m.isBackup || m.isBanner || m.support) continue;
    perSlot.set(m.slot, {slot: m.slot, captain: !!m.captain, samples: []});
  }

  const captured = new Map();
  const origSub = submitMiniature;
  let currentSlot = -1;
  const origBodySet = kit.body.setMatrixAt.bind(kit.body);
  const origCapSet = capBodyBatch.setMatrixAt.bind(capBodyBatch);
  const origWepSet = kit.weapon.setMatrixAt.bind(kit.weapon);
  const origBuckSet = bucklers.setMatrixAt.bind(bucklers);
  const origBootSet = miniBoots.setMatrixAt.bind(miniBoots);

  kit.body.setMatrixAt = function(idx, mat) {
    if (currentSlot >= 0) { const c = captured.get(currentSlot); if (c) c.body = mat.clone(); }
    return origBodySet(idx, mat);
  };
  capBodyBatch.setMatrixAt = function(idx, mat) {
    if (currentSlot >= 0) { const c = captured.get(currentSlot); if (c) c.body = mat.clone(); }
    return origCapSet(idx, mat);
  };
  kit.weapon.setMatrixAt = function(idx, mat) {
    if (currentSlot >= 0) { const c = captured.get(currentSlot); if (c) c.weapon = mat.clone(); }
    return origWepSet(idx, mat);
  };
  bucklers.setMatrixAt = function(idx, mat) {
    if (currentSlot >= 0) { const c = captured.get(currentSlot); if (c) c.buckler = mat.clone(); }
    return origBuckSet(idx, mat);
  };
  miniBoots.setMatrixAt = function(idx, mat) {
    if (currentSlot >= 0) { const c = captured.get(currentSlot); if (c) (c.boots ??= []).push(mat.clone()); }
    return origBootSet(idx, mat);
  };

  submitMiniature = function(s, i, m, gx, gz, t, memberReady) {
    if (s === squad && perSlot.has(m.slot)) {
      currentSlot = m.slot;
      captured.set(m.slot, {});
    } else {
      currentSlot = -1;
    }
    const res = origSub(s, i, m, gx, gz, t, memberReady);
    currentSlot = -1;
    return res;
  };

  try {
    for (let step = 0; step < steps; step++) {
      smallDuelStep(dt, dt);
      if (typeof updateEnemyOccupation === 'function') updateEnemyOccupation();
      if (step % 2 !== 0) continue; // 30 Hz
      captured.clear();
      render();
      const t = state.time;
      const beat = captainBeats.get(squad);
      for (const [slot, rec] of perSlot.entries()) {
        const m = group.members.get(slot);
        const p = miniatureHistory.get(squad.id * 8 + slot);
        const c = captured.get(slot);
        if (!m || !p || !c || !c.body || !c.weapon) continue;
        const capStrike = m.captain && beat && !beat.closed && (t - beat.at) < 0.44;
        const folStrike = !m.captain && (!!m.response || m.gesture.swing > 1e-4);
        const inStrike = capStrike || folStrike;
        const bAng = extractBodyLocalAngles(c.body, p.yaw);
        const wAng = extractWeaponAxisAngles(c.weapon, p.yaw);
        const crownW = pointWorld(c.body, 0, m.captain ? 0.46 : 0.49, 0);
        const crownL = toStationLocal(...crownW, p);
        const crownPx = projectPx(...crownW);
        const gripW = pointWorld(c.weapon, 0, 0, 0);
        const gripL = toStationLocal(...gripW, p);
        const tipW = pointWorld(c.weapon, 0, spear ? 0.54 : 0.306, 0);
        const tipL = toStationLocal(...tipW, p);
        const tipPx = projectPx(...tipW);
        const buckW = c.buckler ? pointWorld(c.buckler, 0, 0, 0) : null;
        const buckL = buckW ? toStationLocal(...buckW, p) : null;
        const boot0W = c.boots?.[0] ? pointWorld(c.boots[0], 0, 0, 0) : null;
        const boot1W = c.boots?.[1] ? pointWorld(c.boots[1], 0, 0, 0) : null;
        rec.samples.push({
          t,
          inStrike,
          recActive: !!m.duelRec?.active,
          recEnv: p.dRecEnv || 0,
          guardTrans: !!m.duelGuard?.transitioning,
          preparedMelee: !!p.preparedMelee,
          guardDraw: p.guard || 0,
          bladeOpen: p.bladeOpen ?? null,
          capOpen: p.open ?? null,
          reqLeanDeg: (p.dBodyLean || 0) * 180 / Math.PI,
          reqRollDeg: (p.dBodyRoll || 0) * 180 / Math.PI,
          reqTwistDeg: (p.dBodyTwist || 0) * 180 / Math.PI,
          bodyPitchDeg: bAng.pitchDeg,
          bodyRollDeg: bAng.rollDeg,
          bodyYawDeg: bAng.yawDeg,
          crownL, crownPx,
          gripL,
          tipL, tipPx,
          wepFwdPitchDeg: wAng.forwardPitchDeg,
          wepSideTiltDeg: wAng.sideTiltDeg,
          buckL,
          boot0W, boot1W,
          gx: p.gx, gz: p.gz,
        });
      }
    }
  } finally {
    submitMiniature = origSub;
    kit.body.setMatrixAt = origBodySet;
    capBodyBatch.setMatrixAt = origCapSet;
    kit.weapon.setMatrixAt = origWepSet;
    bucklers.setMatrixAt = origBuckSet;
    miniBoots.setMatrixAt = origBootSet;
  }

  const summary = {
    label, warband: cfg.warband, opponent: cfg.opponent, mode: cfg.mode,
    span: cameraRig.span, metrics: {...sd.metrics}, slots: {},
  };

  for (const [slot, rec] of perSlot.entries()) {
    const quiet = rec.samples.filter(s => !s.inStrike);
    const all = rec.samples;
    if (!quiet.length) { summary.slots[slot] = {captain: rec.captain, quietSamples: 0}; continue; }
    const rangeOf = (arr, fn) => {
      let lo = Infinity, hi = -Infinity;
      for (const x of arr) { const v = fn(x); if (v < lo) lo = v; if (v > hi) hi = v; }
      return hi - lo;
    };
    const maxSpan3 = (arr, fn) => {
      let mx = 0;
      for (let i = 0; i < arr.length; i++) {
        const a = fn(arr[i]);
        for (let j = i + 1; j < arr.length; j++) {
          const d = dist3(a, fn(arr[j]));
          if (d > mx) mx = d;
        }
      }
      return mx;
    };
    const maxSpan2 = (arr, fn) => {
      let mx = 0;
      for (let i = 0; i < arr.length; i++) {
        const a = fn(arr[i]);
        for (let j = i + 1; j < arr.length; j++) {
          const d = dist2(a, fn(arr[j]));
          if (d > mx) mx = d;
        }
      }
      return mx;
    };

    // Count quiet intervals with visible upper-body/weapon motion (> 0.20 px/frame or > 0.35 deg/frame)
    let totalQuietDt = 0, visibleMoveDt = 0, visibleCycles = 0;
    let prevInStrike = false, curCycleActiveDt = 0;
    const cycleActiveDts = [];
    for (let i = 1; i < all.length; i++) {
      const a = all[i - 1], b = all[i];
      if (a.inStrike && !b.inStrike) {
        curCycleActiveDt = 0;
      } else if (!a.inStrike && b.inStrike) {
        if (curCycleActiveDt > 0) cycleActiveDts.push(+curCycleActiveDt.toFixed(2));
        curCycleActiveDt = 0;
      }
      if (!a.inStrike && !b.inStrike) {
        const stepDt = b.t - a.t;
        totalQuietDt += stepDt;
        const dAng = Math.hypot(b.bodyPitchDeg - a.bodyPitchDeg, b.bodyRollDeg - a.bodyRollDeg, b.bodyYawDeg - a.bodyYawDeg);
        const dTip = dist3(a.tipL, b.tipL);
        const dCrown = dist3(a.crownL, b.crownL);
        if (dAng > 0.35 || dTip > 0.004 || dCrown > 0.0025) {
          visibleMoveDt += stepDt;
          curCycleActiveDt += stepDt;
        }
      }
    }
    if (curCycleActiveDt > 0) cycleActiveDts.push(+curCycleActiveDt.toFixed(2));

    const boot0Drift = quiet[0].boot0W ? maxSpan3(quiet.filter(s => s.boot0W), s => s.boot0W) : 0;
    const boot1Drift = quiet[0].boot1W ? maxSpan3(quiet.filter(s => s.boot1W), s => s.boot1W) : 0;
    const gxSpan = rangeOf(quiet, s => s.gx);
    const gzSpan = rangeOf(quiet, s => s.gz);
    const bladeOpens = quiet.map(s => s.bladeOpen).filter(v => v !== null);
    const capOpens = quiet.map(s => s.capOpen).filter(v => v !== null);
    const prepTrue = quiet.filter(s => s.preparedMelee).length;

    summary.slots[slot] = {
      captain: rec.captain,
      quietSec: +totalQuietDt.toFixed(2),
      visibleMoveSec: +visibleMoveDt.toFixed(2),
      visibleMovePct: totalQuietDt > 0 ? +(100 * visibleMoveDt / totalQuietDt).toFixed(1) : 0,
      cycleActiveDts,
      reqLeanDegSpan: +rangeOf(quiet, s => s.reqLeanDeg).toFixed(2),
      reqRollDegSpan: +rangeOf(quiet, s => s.reqRollDeg).toFixed(2),
      reqTwistDegSpan: +rangeOf(quiet, s => s.reqTwistDeg).toFixed(2),
      bodyPitchDegSpan: +rangeOf(quiet, s => s.bodyPitchDeg).toFixed(2),
      bodyRollDegSpan: +rangeOf(quiet, s => s.bodyRollDeg).toFixed(2),
      bodyYawDegSpan: +rangeOf(quiet, s => s.bodyYawDeg).toFixed(2),
      crownLocalSpan: +maxSpan3(quiet, s => s.crownL).toFixed(4),
      crownPxSpan: +maxSpan2(quiet, s => s.crownPx).toFixed(2),
      gripLocalSpan: +maxSpan3(quiet, s => s.gripL).toFixed(4),
      tipLocalSpan: +maxSpan3(quiet, s => s.tipL).toFixed(4),
      tipPxSpan: +maxSpan2(quiet, s => s.tipPx).toFixed(2),
      wepFwdPitchDegSpan: +rangeOf(quiet, s => s.wepFwdPitchDeg).toFixed(2),
      wepSideTiltDegSpan: +rangeOf(quiet, s => s.wepSideTiltDeg).toFixed(2),
      bucklerLocalSpan: quiet[0].buckL ? +maxSpan3(quiet.filter(s => s.buckL), s => s.buckL).toFixed(4) : null,
      bootWorldDrift: +Math.max(boot0Drift, boot1Drift).toFixed(5),
      stationDrift: +Math.hypot(gxSpan, gzSpan).toFixed(5),
      preparedMeleePct: +(100 * prepTrue / quiet.length).toFixed(1),
      bladeOpenMinMax: bladeOpens.length ? [+Math.min(...bladeOpens).toFixed(3), +Math.max(...bladeOpens).toFixed(3)] : null,
      capOpenMinMax: capOpens.length ? [+Math.min(...capOpens).toFixed(3), +Math.max(...capOpens).toFixed(3)] : null,
    };
  }
  return summary;
}

const scenarios = [
  ['Vanguard_Wisp_B', {mode: 'B', warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1}],
  ['Vanguard_Wisp_D', {mode: 'D', warband: 'vanguard', opponent: 'wisp', formation: 'shield', seed: 1}],
  ['Lancer_Brute_B', {mode: 'B', warband: 'lancer', opponent: 'brute', formation: 'shield', seed: 1}],
  ['Lancer_Brute_D', {mode: 'D', warband: 'lancer', opponent: 'brute', formation: 'shield', seed: 1}],
];

const results = scenarios.map(([label, cfg]) => measureScenario(label, cfg));
if (process.env.AUDIT_OUT) fs.writeFileSync(process.env.AUDIT_OUT, JSON.stringify(results, null, 2));

for (const r of results) {
  console.log(`\n=== ${r.label} (span=${r.span}, bRec=${r.metrics.bRecoveries}, dTrans=${r.metrics.dTransitions}) ===`);
  for (const [slot, s] of Object.entries(r.slots)) {
    const tag = s.captain ? `CAP(${slot})` : `FOL(${slot})`;
    console.log(
      `  ${tag}: quiet=${s.quietSec}s move=${s.visibleMoveSec}s(${s.visibleMovePct}%) cycles=[${s.cycleActiveDts}] ` +
      `reqLean=${s.reqLeanDegSpan}° -> bodyP=${s.bodyPitchDegSpan}° R=${s.bodyRollDegSpan}° Y=${s.bodyYawDegSpan}° | ` +
      `crown=${s.crownPxSpan}px(${s.crownLocalSpan}u) grip=${s.gripLocalSpan}u tip=${s.tipPxSpan}px(${s.tipLocalSpan}u) wepP=${s.wepFwdPitchDegSpan}°/S=${s.wepSideTiltDegSpan}° ` +
      (s.bucklerLocalSpan !== null ? `buck=${s.bucklerLocalSpan}u ` : '') +
      `boot=${s.bootWorldDrift}u ` +
      (s.bladeOpenMinMax ? `bOpen=[${s.bladeOpenMinMax}]` : '') +
      (s.capOpenMinMax ? `cOpen=[${s.capOpenMinMax}]` : '')
    );
  }
}
