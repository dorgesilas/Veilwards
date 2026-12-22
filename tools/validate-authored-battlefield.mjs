#!/usr/bin/env node
/**
 * ENV-INT-01-P03 Authored Battlefield Validator & Static Evidence Map Generator.
 * Runs the exact runtime validator (validateAllAuthoredBattlefieldLayouts) from src/engine/
 * headlessly (zero WebGL/DOM dependency) across all four Act I nodes and optionally writes
 * annotated overhead maps (HTML/SVG) and structured placement manifests (JSON).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = (name) => readFileSync(join(ROOT, 'src', 'engine', name), 'utf8');

function createHeadlessEngineContext() {
 const noop = () => {};
 const ctx = vm.createContext({
  console, Math, Object, Array, Set, Map, Uint8Array, Int16Array, Int32Array, Float32Array, Float64Array,
  Number, String, Boolean, JSON, Error, Date, performance: { now: () => Date.now() },
  window: { VEILWARDS_BUILD_MODE: 'solo' },
  document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop } }), querySelectorAll: () => [] },
  $: () => null,
  BUILD_MODE: 'solo',
  toastEl: { textContent: '', classList: { add: noop, remove: noop } },
  heroFocusSessions: new Map(),
  selectedSquadIds: new Set(),
  cameraRig: { x: 0, z: 0, yaw: 0 },
  cameraFollow: { active: false },
  clearViewerControls: noop,
  reconcileViewerControls: noop,
  clearWalkingVisuals: noop,
  resetArmyStatusBookkeeping: noop,
  resetBackgroundPerformanceStats: noop,
  resetCameraView: noop,
  makeCards: noop,
  syncHUD: noop,
  renderFlow: noop,
  stopViewerFocus: noop,
  syncBackgroundSimulationScheduler: noop,
  updateCameraPose: noop,
  centerCameraOnTile: noop,
  cancelCameraCenter: noop,
  stopCameraFollow: noop,
  replaceViewerSelection: noop,
  setSelected: noop,
  ownSquads: () => [],
  owns: () => true,
  armyLifecycle: (u) => (u && u.alive && !u.retired ? 'active' : 'dead'),
  newExpeditionRecovery: () => ({ active: false, pauseRemaining: 0 }),
  recoverAllyHP: () => 0,
  ALLY_RECOVERY: { DIRECT: 'direct' },
  upgradeLevel: () => 0,
  createRun: (owners) => ({ id: 1, owners }),
  currentEncounter: () => ({ threat: 1 }),
  spawn: noop,
  hurt: noop,
  clearTacticalOrder: noop,
  suspendTacticalOrders: noop,
  battlefieldRecoveryPaused: () => false
 });
 for (const part of [
  '02_terrain_state_draft_and_shop.part',
  '03_pathfinding_ai_and_combat.part',
  '04d_prop_landmarks.part',
  '07a_point_control_objectives.part',
  '07g_act1_campaign.part'
 ]) {
  vm.runInContext(readPart(part), ctx, { filename: part });
 }
 return ctx;
}

const LEGACY_NODE_META = {
 beachhead: {
  title: 'Beachhead (Frozen P02-C02)',
  legacyMarkers: [
   ['Old Camp/Flag (4,10)', 4, 10],
   ['Old Deploy (7,10)', 7, 10],
   ['Old Cache (28,17)', 28, 17],
   ['Old East Exit (37,10)', 37, 10]
  ],
  legacyById: {
   'initial-deployment': '(7, 10) [normal staging] / (4, 10) [direct]',
   'bh-start-flag': '(4, 10)',
   'bh-mil': '(4, 10)',
   'bh-west-extract': '(4, 10) [staging (7, 10)]',
   'bh-med': '(6, 7)',
   'bh-ridge': '(21, 10)',
   'bh-ridge-def': '(21, 9), (22, 10), (21, 11)',
   'bh-cache': '(28, 17)',
   'bh-cache-def': '(27, 17), (29, 17), (28, 16)',
   'bh-east-extract': '(37, 10) [staging (34, 10)]'
  },
  reasons: {
   'initial-deployment': 'Frozen P02-C02: first-10% strip (x in [1,2], z in [6..13]) with full 4P regiment footprint capacity and zero t=0 camp popups.',
   'bh-start-flag': 'Frozen P02-C02: aligned with Landing Camp on open coastal road (> 2.4 tiles from deploy).',
   'bh-mil': 'Frozen P02-C02: shifted 2 tiles east to keep > 2.4 physicalInteractRadius clearance from deployment.',
   'bh-west-extract': 'Frozen P02-C02: co-located with Landing Camp / starting flag with 32+ body reconnect capacity.',
   'bh-med': 'Frozen P02-C02: untouched legacy point on clear dry beach.',
   'bh-ridge': 'Frozen P02-C02: untouched legacy point along main inland road.',
   'bh-cache': 'Frozen P02-C02: shifted (-1,-1) to clear decorative stone cluster without prop relocation.',
   'bh-east-extract': 'Frozen P02-C02: moved west of Inland marker gate jamb to open stone-road courtyard; return staging at (32,11).'
  }
 },
 wilderness_a: {
  title: 'Wilderness A — V01 W01 Woodland Crossing',
  legacyMarkers: [
   ['Old West Exit (4,12)', 4, 12],
   ['Old Med (7,15)', 7, 15],
   ['Old Raider (20,4)', 20, 4],
   ['Old Stash (29,21)', 29, 21],
   ['Old Crossing (40,12)', 40, 12]
  ],
  legacyById: {
   'initial-deployment': '(7, 12) [arrival staging]',
   'wla-start-flag': '(4, 12)',
   'wla-med': '(7, 15)',
   'wla-mil': '(25, 12)',
   'wla-west-extract': '(4, 12) [staging (7, 12)]',
   'wla-east-extract': '(50, 12) [staging (47, 12)]',
   'wla-crossing': '(40, 12)',
   'wla-crossing-def': '(40, 11), (41, 12), (39, 13), (41, 13)',
   'wla-raider-camp': '(20, 4)',
   'wla-raider-camp-def': '(19, 4), (21, 4), (20, 5)',
   'wla-hollow-stash': '(29, 21)',
   'wla-hollow-stash-def': '(29, 20), (28, 21), (30, 21)'
  },
  reasons: {
   'initial-deployment': 'Authored 16 clear dry-land slots in x in [1..4] strictly within first 10% (x <= 5.0), clearing west boulders/trees.',
   'wla-start-flag': 'Shifted east to (7, 12) inside first 20% (13.64%) on open entry road with 62 clear reconnect tiles.',
   'wla-med': 'Shifted 1 tile north to (7, 14) on open entry meadow (39 clear heal tiles, first 20% band).',
   'wla-mil': 'Kept at legacy (25, 12) on central trail clearing (45 clear tiles), preserving mid-field Forward Supply Post role (D03).',
   'wla-west-extract': 'Placed at (7, 12) (first 20%, > 2.4 from deploy) with arrival staging at (10, 12) (57 clear tiles outside inner ring).',
   'wla-east-extract': 'Kept at legacy (50, 12) (final 20%, 91.82%) east of Timber walk bridge; return staging shifted 1 tile west to (46, 12) (69 clear tiles).',
   'wla-crossing': 'Shifted 2 tiles south to (40, 14) on main eastbound road so northern crag cliff at (40, 11) no longer blocks defender wla-cross-1.',
   'wla-raider-camp': 'Shifted (+1, +1) to (21, 5) on north dirt loop just west of Hollow arch / Lost cloister, clearing cliff/ruin footprint.',
   'wla-hollow-stash': 'Shifted 2 tiles east to (31, 21) along south dirt loop to clear southern rock shelf with 13 open pickup tiles.'
  }
 },
 wilderness_b: {
  title: 'Wilderness B — V01 W02 Broken Highlands',
  legacyMarkers: [
   ['Old West Exit (4,12)', 4, 12],
   ['Old Med (7,15)', 7, 15],
   ['Old Raider (20,4)', 20, 4],
   ['Old Mil (25,12)', 25, 12],
   ['Old Stash (29,21)', 29, 21],
   ['Old Crossing (40,12)', 40, 12]
  ],
  legacyById: {
   'initial-deployment': '(7, 12) [arrival staging]',
   'wlb-start-flag': '(4, 12)',
   'wlb-med': '(7, 15)',
   'wlb-mil': '(25, 12)',
   'wlb-west-extract': '(4, 12) [staging (7, 12)]',
   'wlb-east-extract': '(50, 12) [staging (47, 12)]',
   'wlb-crossing': '(40, 12)',
   'wlb-crossing-def': '(40, 11), (41, 12), (39, 13), (41, 13)',
   'wlb-raider-camp': '(20, 4)',
   'wlb-raider-camp-def': '(19, 4), (21, 4), (20, 5)',
   'wlb-hollow-stash': '(29, 21)',
   'wlb-hollow-stash-def': '(29, 20), (28, 21), (30, 21)'
  },
  reasons: {
   'initial-deployment': 'Authored 16 clear dry-land slots in x in [1..3] strictly inside first 10% (x <= 5.0) along western valley entry.',
   'wlb-start-flag': 'Shifted to (6, 11) inside first 20% (11.82%) on open west basin road with 60 clear reconnect tiles.',
   'wlb-med': 'Shifted 1 tile north to (7, 14) on entry trail north of Trail shelter ruin (37 clear heal tiles, first 20%).',
   'wlb-mil': 'Shifted 2 tiles east to (27, 12) at the central highland crossroads (45 clear tiles), preserving Forward Supply Post role (D03).',
   'wlb-west-extract': 'Placed at (6, 11) (first 20%, > 2.4 from deploy) with arrival staging at (8, 14) (51 clear tiles outside inner ring).',
   'wlb-east-extract': 'Shifted 1 tile north to (50, 11) (final 20%, 91.82%) on east exit road with return staging at (47, 15) (51 clear tiles).',
   'wlb-crossing': 'Old (40, 12) lay inside W02 eastern crag cliff; authored at (40, 18) on the south highway junction with 26 open capture tiles.',
   'wlb-raider-camp': 'Authored at (21, 5) on the north highland shelf road east of Signal crag, reachable via continuous ramps (13 open tiles).',
   'wlb-hollow-stash': 'Authored at (27, 19) in the south basin beside Old kiln (12 open pickup tiles, off main route, zero deco overlap).'
  }
 },
 eastern_front: {
  title: 'Eastern Front — P05 Front',
  legacyMarkers: [
   ['Old West Exit (4,12)', 4, 12],
   ['Old Mil (7,15)', 7, 15],
   ['Old Armory (24,4)', 24, 4],
   ['Old Gate (24,14)', 24, 14],
   ['Old Recap (32,14)', 32, 14],
   ['Old Citadel (40,12)', 40, 12]
  ],
  legacyById: {
   'initial-deployment': '(7, 12) [arrival staging]',
   'fo-start-flag': '(4, 12)',
   'fo-med': '(7, 9)',
   'fo-mil': '(7, 15)',
   'fo-west-extract': '(4, 12) [staging (7, 12)]',
   'fo-departure': '(47, 12) [staging (44, 12)]',
   'fo-gate': '(24, 14)',
   'fo-gate-def': '(24, 13), (25, 14), (23, 15), (25, 15) + recap (32, 14)',
   'fo-citadel': '(40, 12)',
   'fo-citadel-def': '(39, 11), (41, 13), (40, 10), (41, 12), (39, 13), (40, 14)',
   'fo-armory': '(24, 4)',
   'fo-armory-def': '(24, 5), (23, 4), (25, 4)'
  },
  reasons: {
   'initial-deployment': 'Authored 16 clear dry-land slots in x in [1,2], z in [8..15] strictly inside first 10% (x <= 4.6) along western stone approach.',
   'fo-start-flag': 'Shifted to (6, 12) inside first 20% (12.75%) on main stone road with 61 clear reconnect tiles.',
   'fo-med': 'Kept at legacy (7, 9) inside first 20% (14.71%, 40 clear heal tiles).',
   'fo-mil': 'Shifted (-1, -1) to (6, 14) inside first 20% (12.75%, 36 clear tiles) to clear Old post ruin at (7.63, 15.86).',
   'fo-west-extract': 'Placed at (6, 12) (first 20%, > 2.4 from deploy) with arrival staging at (9, 12) (59 clear tiles outside inner ring).',
   'fo-departure': 'Kept at legacy (47, 12) (final 20%, 93.14%) on east stone road; staging at (43, 12) (48 clear tiles outside inner ring).',
   'fo-gate': 'Authored at (31, 12) directly west of the authored Frontier gate (36, 12) with 29 clear capture tiles; recapture unit fo-recap-1 sits inside gatehouse yard at (38, 12) and sallies through Frontier gate.',
   'fo-citadel': 'Authored at (42, 12) in the central fortified town square behind Frontier gate (31 clear capture tiles in r=3.2).',
   'fo-armory': 'Shifted (+1, +1) to (25, 5) on the north dirt road loop south of cliff with 13 open pickup tiles.'
  }
 }
};

function buildPlacementManifest(nodeId, layout, report, envNormalizedDepth) {
 const meta = LEGACY_NODE_META[nodeId] || { legacyById: {}, reasons: {} };
 const pct = (x, z) => `${(envNormalizedDepth(layout, x, z) * 100).toFixed(2)}%`;
 const b = layout.bounds;
 const span = b.maxX - b.minX;
 const x10 = +(b.minX + span * (layout.bands?.initialDeploymentMaxP ?? 0.10)).toFixed(2);
 const x20 = +(b.minX + span * (layout.bands?.startingFacilitiesMaxP ?? 0.20)).toFixed(2);
 const x80 = +(b.minX + span * (layout.bands?.forwardExtractionMinP ?? 0.80)).toFixed(2);
 const rows = [];

 const deployXs = [...new Set(layout.deployment.slots.map((s) => s.x))].sort((a, c) => a - c);
 const deployZs = [...new Set(layout.deployment.slots.map((s) => s.z))].sort((a, c) => a - c);
 rows.push({
  id: 'initial-deployment',
  role: 'Initial Deployment (first 10%)',
  oldCoord: meta.legacyById['initial-deployment'] || 'legacy staging',
  newCoord: `${layout.deployment.slots.length} slots in x∈[${deployXs[0]}..${deployXs.at(-1)}], z∈[${deployZs[0]}..${deployZs.at(-1)}] (anchor (${layout.deployment.anchor.x}, ${layout.deployment.anchor.z}))`,
  regionCompliance: `First 10% strip x∈[${b.minX}, ${x10}] (full footprint r=0.533 contained)`,
  changed: true,
  reason: meta.reasons['initial-deployment'] || 'Authored legal first-10% deployment strip.'
 });

 const flag = layout.facilities.startingFlag;
 if (flag) {
  const newC = `(${flag.x}, ${flag.z})`;
  const oldC = meta.legacyById[flag.id] || newC;
  rows.push({
   id: flag.id,
   role: 'Starting Flag (first 20%)',
   oldCoord: oldC,
   newCoord: newC,
   regionCompliance: `First 20% band p=${pct(flag.x, flag.z)} <= 20%; reconnect clear=${report.metrics.reconnectClear}`,
   changed: oldC !== newC,
   reason: meta.reasons[flag.id] || 'Starting flag in first 20%.'
  });
 }

 for (const c of layout.facilities.camps || []) {
  const newC = `(${c.x}, ${c.z})`;
  const oldC = meta.legacyById[c.id] || newC;
  const m = report.metrics.camps[c.id];
  const roleLabel = c.role === 'forward' ? `Forward ${c.kind === 'medical' ? 'Medical' : 'Military'} Camp` : `Starting ${c.kind === 'medical' ? 'Medical' : 'Military'} Camp (first 20%)`;
  rows.push({
   id: c.id,
   role: `${roleLabel} (${c.label})`,
   oldCoord: oldC,
   newCoord: newC,
   regionCompliance: `${c.role === 'forward' ? 'Interior forward' : 'First 20%'} p=${pct(c.x, c.z)}; r=${c.radius} clear=${m.clearForBody} tiles`,
   changed: oldC !== newC,
   reason: meta.reasons[c.id] || 'Validated camp placement.'
  });
 }

 for (const ex of layout.extractions || []) {
  const sp = ex.stagingPos ? ` [staging (${ex.stagingPos.x}, ${ex.stagingPos.z})]` : '';
  const newC = `(${ex.x}, ${ex.z})${sp}`;
  const oldC = meta.legacyById[ex.id] || newC;
  const m = report.metrics.extractions[ex.id];
  const bandStr = (ex.kind === 'forward' || ex.kind === 'act-departure') ? `Final 20% p=${pct(ex.x, ex.z)} >= 80%` : `First 20% p=${pct(ex.x, ex.z)} <= 20%`;
  rows.push({
   id: ex.id,
   role: `Extraction (${ex.kind} · ${ex.label})`,
   oldCoord: oldC,
   newCoord: newC,
   regionCompliance: `${bandStr}; inner=${m.innerClear}, rally=${m.rallyClear}${m.returnStagingClear != null ? `, stagingClear=${m.returnStagingClear}` : ''}`,
   changed: oldC !== newC,
   reason: meta.reasons[ex.id] || 'Validated extraction placement.'
  });
 }

 for (const o of layout.objectives || []) {
  const newC = `(${o.x}, ${o.z})`;
  const oldC = meta.legacyById[o.id] || newC;
  const m = report.metrics.objectives[o.id];
  rows.push({
   id: o.id,
   role: `Mandatory Objective (${o.name})`,
   oldCoord: oldC,
   newCoord: newC,
   regionCompliance: `p=${pct(o.x, o.z)}; r=${o.radius} clear=${m.clearForBody} tiles`,
   changed: oldC !== newC,
   reason: meta.reasons[o.id] || 'Environment-driven mandatory objective.'
  });
  const defCoords = o.defenders.map((d) => `${d.pcRole === 'recapture' ? 'recap ' : ''}(${d.x}, ${d.z})`).join(', ');
  const oldDef = meta.legacyById[`${o.id}-def`] || defCoords;
  rows.push({
   id: `${o.id}-defenders`,
   role: `Objective Defenders (${o.defenders.map((d) => d.kind).join(', ')})`,
   oldCoord: oldDef,
   newCoord: defCoords,
   regionCompliance: `Connected dry land, linked to ${o.id} (${o.defenders.length} units)`,
   changed: oldDef !== defCoords,
   reason: oldDef === defCoords ? 'Untouched defender coordinates.' : `Repositioned with ${o.id} on clear dry land preserving counts, types, and roles.`
  });
 }

 for (const s of layout.sites || []) {
  const newC = `(${s.x}, ${s.z})`;
  const oldC = meta.legacyById[s.id] || newC;
  const m = report.metrics.sites[s.id];
  rows.push({
   id: s.id,
   role: `Optional Site (${s.kind} · ${s.name})`,
   oldCoord: oldC,
   newCoord: newC,
   regionCompliance: `Off-route landmark p=${pct(s.x, s.z)}; r=${s.pickupRadius} clear=${m.clearForBody} tiles`,
   changed: oldC !== newC,
   reason: meta.reasons[s.id] || 'Accessible off-route landmark.'
  });
  const defCoords = s.defenders.map((d) => `(${d.x}, ${d.z})`).join(', ');
  const oldDef = meta.legacyById[`${s.id}-def`] || defCoords;
  rows.push({
   id: `${s.id}-defenders`,
   role: `Site Defenders (${s.defenders.map((d) => d.kind).join(', ')})`,
   oldCoord: oldDef,
   newCoord: defCoords,
   regionCompliance: `Connected dry land, linked to ${s.id} (${s.defenders.length} units)`,
   changed: oldDef !== defCoords,
   reason: oldDef === defCoords ? 'Untouched site defender coordinates.' : `Repositioned with ${s.id} preserving formation triangle and difficulty.`
  });
 }

 return {
  nodeId,
  layoutId: layout.layoutId,
  mapId: layout.mapId,
  revision: layout.revision,
  schemaVersion: layout.schemaVersion,
  provenance: layout.provenance,
  normalizedConvention: {
   formula: `p = (x + 0.5) / ${b.width}`,
   advancement: layout.advancement,
   bounds: b,
   first10PctX: [b.minX, x10],
   first20PctX: [b.minX, x20],
   final20PctX: [x80, b.maxX]
  },
  naturalPropOverrides: layout.naturalPropOverrides,
  placements: rows,
  validation: report
 };
}

function renderEvidenceHtml(nodeId, layout, built, manifest) {
 const meta = LEGACY_NODE_META[nodeId] || { title: layout.layoutId, legacyMarkers: [] };
 const S = layout.bounds.width > 45 ? 21 : 26;
 const hasSurf = layout.field.coastalWaterBand?.side === 'west';
 const padL = hasSurf ? 110 : 44, padR = 40, padT = 64, padB = 64;
 const w = layout.bounds.width, h = layout.bounds.height;
 const svgW = padL + w * S + padR;
 const svgH = padT + h * S + padB;
 const tx = (x) => padL + (x + 0.5) * S;
 const tz = (z) => padT + (z + 0.5) * S;
 const parts = [];

 if (hasSurf) {
  parts.push(`<rect x="${padL - 3.5 * S}" y="${padT}" width="${3.5 * S}" height="${h * S}" fill="#2f667c" stroke="#5393a8" stroke-width="1"/>`);
  parts.push(`<rect x="${padL - 0.5 * S}" y="${padT}" width="${0.5 * S}" height="${h * S}" fill="#8fc5b4" opacity="0.85"/>`);
  parts.push(`<text x="${padL - 1.8 * S}" y="${padT + h * S / 2}" fill="#d6f0f7" font-size="11" font-weight="700" text-anchor="middle" transform="rotate(-90 ${padL - 1.8 * S} ${padT + h * S / 2})">COASTAL SURF (NON-WALKABLE WATER)</text>`);
 }

 const pocketSet = new Set(built.envFootprints.pockets.map(([px, pz]) => `${px},${pz}`));
 for (let z = 0; z < h; z++) {
  for (let x = 0; x < w; x++) {
   const key = `${x},${z}`;
   const isCliff = built.cliffs.has(key);
   const isPocket = pocketSet.has(key);
   let fill;
   if (nodeId === 'beachhead') {
    fill = x <= 6 ? ((x + z) % 2 ? '#d6c192' : '#cbb686') : x <= 22 ? ((x + z) % 2 ? '#a4ad7c' : '#9ba573') : ((x + z) % 2 ? '#8a9b6e' : '#819366');
   } else if (nodeId === 'wilderness_a') {
    fill = (x + z) % 2 ? '#859666' : '#7b8d5e';
   } else if (nodeId === 'wilderness_b') {
    fill = (x + z) % 2 ? '#919b6c' : '#869062';
   } else {
    fill = (x + z) % 2 ? '#a6a57a' : '#9c9b71';
   }
   if (isCliff) fill = nodeId === 'wilderness_a' ? '#586d54' : '#5d7381';
   else if (isPocket) fill = '#7a4d5c';
   parts.push(`<rect x="${padL + x * S}" y="${padT + z * S}" width="${S}" height="${S}" fill="${fill}" stroke="rgba(0,0,0,0.08)" stroke-width="0.5"/>`);
  }
 }

 const [_, x10v] = manifest.normalizedConvention.first10PctX;
 const [__, x20v] = manifest.normalizedConvention.first20PctX;
 const [x80v] = manifest.normalizedConvention.final20PctX;
 const x10 = tx(x10v), x20 = tx(x20v), x80 = tx(x80v);
 parts.push(`<rect x="${padL}" y="${padT}" width="${x10 - padL}" height="${h * S}" fill="rgba(79,209,245,0.14)"/>`);
 parts.push(`<rect x="${x10}" y="${padT}" width="${x20 - x10}" height="${h * S}" fill="rgba(240,186,103,0.09)"/>`);
 parts.push(`<rect x="${x80}" y="${padT}" width="${padL + w * S - x80}" height="${h * S}" fill="rgba(109,242,167,0.11)"/>`);
 parts.push(`<line x1="${x10}" y1="${padT - 12}" x2="${x10}" y2="${padT + h * S + 12}" stroke="#4fd1f5" stroke-width="2" stroke-dasharray="6,4"/>`);
 parts.push(`<line x1="${x20}" y1="${padT - 12}" x2="${x20}" y2="${padT + h * S + 12}" stroke="#f0ba67" stroke-width="2" stroke-dasharray="6,4"/>`);
 parts.push(`<line x1="${x80}" y1="${padT - 12}" x2="${x80}" y2="${padT + h * S + 12}" stroke="#6df2a7" stroke-width="2" stroke-dasharray="6,4"/>`);
 parts.push(`<text x="${(padL + x10) / 2}" y="${padT - 18}" fill="#4fd1f5" font-size="10.5" font-weight="700" text-anchor="middle">10% (x≤${x10v})</text>`);
 parts.push(`<text x="${(x10 + x20) / 2}" y="${padT - 18}" fill="#f0ba67" font-size="10.5" font-weight="700" text-anchor="middle">20% (x≤${x20v})</text>`);
 parts.push(`<text x="${(x80 + padL + w * S) / 2}" y="${padT - 18}" fill="#6df2a7" font-size="10.5" font-weight="700" text-anchor="middle">Final 20% (x≥${x80v})</text>`);

 const steps = [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
 for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
  const mask = built.envFootprints.edges[z * w + x];
  if (!mask) continue;
  for (let i = 0; i < steps.length; i++) {
   if (!(mask & (1 << i))) continue;
   const nx = x + steps[i][0], nz = z + steps[i][1];
   if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
   parts.push(`<line x1="${tx(x)}" y1="${tz(z)}" x2="${tx((x + nx) / 2)}" y2="${tz((z + nz) / 2)}" stroke="rgba(255,80,80,0.45)" stroke-width="1.2"/>`);
  }
 }

 for (const siteShapes of built.envFootprints.sites) {
  for (const o of siteShapes) {
   const deg = -Math.atan2(o.d, o.c) * 180 / Math.PI;
   parts.push(`<g transform="translate(${tx(o.x)},${tz(o.z)}) rotate(${deg.toFixed(2)})"><rect x="${(-o.a * S).toFixed(2)}" y="${(-o.b * S).toFixed(2)}" width="${(o.a * 2 * S).toFixed(2)}" height="${(o.b * 2 * S).toFixed(2)}" fill="#8d5b3c" stroke="#2c1c12" stroke-width="1.2" opacity="0.92"/></g>`);
  }
 }

 for (const p of built.envFootprints.plants) {
  const fill = p.kind === 'trunk' ? '#3d6e3a' : '#575e63';
  const r = Math.max(3.5, p.r * S);
  parts.push(`<circle cx="${tx(p.x)}" cy="${tz(p.z)}" r="${r.toFixed(1)}" fill="${fill}" stroke="#19231a" stroke-width="1"/>`);
 }

 for (const c of layout.facilities.camps) {
  const col = c.kind === 'medical' ? '#58cf93' : '#f0ba67';
  parts.push(`<circle cx="${tx(c.x)}" cy="${tz(c.z)}" r="${c.radius * S}" fill="${col}" fill-opacity="0.08" stroke="${col}" stroke-width="1.5" stroke-dasharray="5,4"/>`);
 }
 for (const ex of layout.extractions) {
  parts.push(`<circle cx="${tx(ex.x)}" cy="${tz(ex.z)}" r="${ex.rallyRadius * S}" fill="#6cd6f5" fill-opacity="0.05" stroke="#6cd6f5" stroke-width="1.3" stroke-dasharray="6,4"/>`);
  parts.push(`<circle cx="${tx(ex.x)}" cy="${tz(ex.z)}" r="${ex.innerRadius * S}" fill="#6cd6f5" fill-opacity="0.14" stroke="#6cd6f5" stroke-width="1.8"/>`);
 }
 for (const o of layout.objectives) {
  parts.push(`<circle cx="${tx(o.x)}" cy="${tz(o.z)}" r="${o.radius * S}" fill="#ff9e64" fill-opacity="0.12" stroke="#ff9e64" stroke-width="1.8"/>`);
 }
 for (const s of layout.sites) {
  parts.push(`<circle cx="${tx(s.x)}" cy="${tz(s.z)}" r="${s.pickupRadius * S}" fill="#ffd86b" fill-opacity="0.12" stroke="#ffd86b" stroke-width="1.8"/>`);
 }

 for (const sl of layout.deployment.slots) {
  const primary = Number.isInteger(sl.ownerSlot);
  parts.push(`<circle cx="${tx(sl.x)}" cy="${tz(sl.z)}" r="${(0.533 * S).toFixed(1)}" fill="none" stroke="#4fd1f5" stroke-width="${primary ? 1.1 : 0.7}" stroke-dasharray="2,2" opacity="${primary ? 0.9 : 0.45}"/>`);
  parts.push(`<circle cx="${tx(sl.x)}" cy="${tz(sl.z)}" r="${(0.44 * S).toFixed(1)}" fill="${primary ? 'rgba(79,209,245,0.45)' : 'rgba(79,209,245,0.18)'}" stroke="#0b2230" stroke-width="1"/>`);
 }

 for (const [lbl, ox, oz] of meta.legacyMarkers || []) {
  parts.push(`<circle cx="${tx(ox)}" cy="${tz(oz)}" r="5.5" fill="none" stroke="#ff4d4d" stroke-width="1.6"/>`);
  parts.push(`<line x1="${tx(ox) - 3.5}" y1="${tz(oz) - 3.5}" x2="${tx(ox) + 3.5}" y2="${tz(oz) + 3.5}" stroke="#ff4d4d" stroke-width="1.6"/>`);
  parts.push(`<text x="${tx(ox)}" y="${tz(oz) + 15}" fill="#ffb0b0" font-size="8.5" font-weight="700" text-anchor="middle">${lbl}</text>`);
 }

 const marker = (x, z, label, color, dy = -13) => {
  parts.push(`<circle cx="${tx(x)}" cy="${tz(z)}" r="5" fill="${color}" stroke="#0d1520" stroke-width="1.4"/>`);
  parts.push(`<rect x="${tx(x) - label.length * 3.1 - 4}" y="${tz(z) + dy - 8}" width="${label.length * 6.2 + 8}" height="14" rx="3" fill="rgba(11,17,26,0.88)" stroke="${color}" stroke-width="1"/>`);
  parts.push(`<text x="${tx(x)}" y="${tz(z) + dy + 2.5}" fill="${color}" font-size="9.5" font-weight="700" text-anchor="middle">${label}</text>`);
 };
 for (const c of layout.facilities.camps) {
  marker(c.x, c.z, `${c.id} (${c.x},${c.z})`, c.kind === 'medical' ? '#58cf93' : '#f0ba67', c.kind === 'medical' ? 18 : -15);
 }
 for (const ex of layout.extractions) {
  marker(ex.x, ex.z, `${ex.id} (${ex.x},${ex.z})`, '#6df2a7', -15);
  if (ex.stagingPos && (ex.stagingPos.x !== ex.x || ex.stagingPos.z !== ex.z)) {
   marker(ex.stagingPos.x, ex.stagingPos.z, `Stage (${ex.stagingPos.x},${ex.stagingPos.z})`, '#cbb6ff', 18);
  }
 }
 for (const o of layout.objectives) {
  marker(o.x, o.z, `${o.id} (${o.x},${o.z})`, '#ff9e64', -15);
 }
 for (const s of layout.sites) {
  marker(s.x, s.z, `${s.id} (${s.x},${s.z})`, '#ffd86b', -15);
 }
 for (const g of manifest.validation.metrics.gates || []) {
  marker(g.center.x, g.center.z, `Gate OPEN: ${g.label}`, '#e8d8b5', 28);
 }

 for (const d of [...layout.objectives.flatMap((o) => o.defenders), ...layout.sites.flatMap((s) => s.defenders)]) {
  const fill = d.pcRole === 'recapture' ? '#ffd166' : '#ff5555';
  parts.push(`<polygon points="${tx(d.x)},${tz(d.z) - 4.5} ${tx(d.x) + 4.5},${tz(d.z) + 3.5} ${tx(d.x) - 4.5},${tz(d.z) + 3.5}" fill="${fill}" stroke="#1d0909" stroke-width="1"/>`);
 }

 for (let x = 0; x < w; x += 2) {
  parts.push(`<text x="${tx(x)}" y="${padT + h * S + 16}" fill="#9eb0c2" font-size="9.5" text-anchor="middle">${x}</text>`);
 }
 for (let z = 0; z < h; z += 2) {
  parts.push(`<text x="${padL + w * S + 12}" y="${tz(z) + 3}" fill="#9eb0c2" font-size="9.5" text-anchor="start">${z}</text>`);
 }

 const tableRows = manifest.placements.map((r) => `
  <tr>
   <td><code>${r.id}</code></td>
   <td>${r.role}</td>
   <td><code>${r.oldCoord}</code></td>
   <td><code>${r.newCoord}</code></td>
   <td>${r.changed ? '<span class="badge chg">MOVED</span>' : '<span class="badge keep">KEPT</span>'}</td>
   <td>${r.regionCompliance}</td>
   <td>${r.reason}</td>
  </tr>`).join('');

 const m = manifest.validation.metrics;
 return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Veilwards ENV-INT-01-P03 — ${meta.title}</title>
<style>
 body { font-family: system-ui, -apple-system, sans-serif; background: #0f1722; color: #e6eef7; margin: 20px; }
 h1, h2 { margin: 0 0 8px; }
 .meta { color: #9db0c4; font-size: 13px; margin-bottom: 14px; }
 .legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; margin: 12px 0; }
 .sw { display: inline-block; width: 12px; height: 12px; border-radius: 2px; vertical-align: -2px; margin-right: 5px; }
 svg { background: #141e2b; border: 1px solid #2b3c50; border-radius: 8px; max-width: 100%; height: auto; }
 table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12.5px; }
 th, td { border: 1px solid #28374a; padding: 6px 8px; text-align: left; vertical-align: top; }
 th { background: #192637; color: #bcd0e4; }
 code { background: #1a2838; padding: 1px 4px; border-radius: 3px; color: #9ee5ff; }
 .badge { padding: 2px 6px; border-radius: 4px; font-weight: 700; font-size: 11px; }
 .chg { background: #264a66; color: #8ee0ff; }
 .keep { background: #224433; color: #8ff0ba; }
</style>
</head>
<body>
<h1>Veilwards ENV-INT-01-P03 — ${meta.title}</h1>
<div class="meta">
 Layout ID: <code>${layout.layoutId}</code> · Map ID: <code>${layout.mapId}</code> · Playable ${w}×${h} · Validation: <strong>${manifest.validation.ok ? 'PASS (0 blocking)' : 'FAIL'}</strong>
 · Cliffs: <strong>${m.cliffCount}</strong> · Arch boxes: <strong>${m.archBoxCount}</strong> · Trunks/Boulders: <strong>${m.trunkCount}/${m.boulderCount}</strong> · Connected open: <strong>${m.connectedOpenCount}</strong> · Pockets: <strong>${m.pocketCount}</strong> · Prop overrides: <strong>${layout.naturalPropOverrides.length}</strong>
</div>
<div class="legend">
 <span><i class="sw" style="background:#5d7381"></i>Cliff Cells (${m.cliffCount})</span>
 <span><i class="sw" style="background:#8d5b3c"></i>Solid Arch Footprints (${m.archBoxCount} boxes)</span>
 <span><i class="sw" style="background:#3d6e3a"></i>Solid Trunks (${m.trunkCount})</span>
 <span><i class="sw" style="background:#575e63"></i>Solid Boulders (${m.boulderCount})</span>
 <span><i class="sw" style="background:#7a4d5c"></i>Excluded Pockets (${m.pocketCount})</span>
 <span><i class="sw" style="background:#ff5555"></i>Defenders</span>
 <span><i class="sw" style="background:#ffd166"></i>Recapture Unit</span>
 <span><i class="sw" style="background:none;border:2px solid #ff4d4d"></i>Superseded Legacy Coords</span>
</div>
<svg viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}" xmlns="http://www.w3.org/2000/svg">
 ${parts.join('\n ')}
</svg>
<h2>Placement Manifest (Old → New Coordinates &amp; Contract Compliance)</h2>
<table>
 <thead><tr><th>Element ID</th><th>Role</th><th>Legacy Coord</th><th>Authored Coord</th><th>Status</th><th>Region / Capacity</th><th>Rationale</th></tr></thead>
 <tbody>${tableRows}</tbody>
</table>
</body>
</html>`;
}

const args = new Set(process.argv.slice(2));
const writeEvidence = args.has('--write-evidence');
const ctx = createHeadlessEngineContext();
const { layouts, builtEnvs, validateAll, depth } = vm.runInContext(
 '({ layouts: AUTHORED_BATTLEFIELD_LAYOUTS, builtEnvs: BUILT_AUTHORED_ENVS, validateAll: validateAllAuthoredBattlefieldLayouts, depth: envNormalizedDepth })',
 ctx
);
const allReport = validateAll(layouts);

if (writeEvidence) {
 const outDir = join(ROOT, 'docs', 'evidence', 'env-int-01-p03');
 mkdirSync(outDir, { recursive: true });
 const summary = { ok: allReport.ok, nodeCount: allReport.nodeCount, blocking: allReport.blocking, nodes: {} };
 for (const [nodeId, layout] of Object.entries(layouts)) {
  const report = allReport.reports[nodeId];
  const built = builtEnvs[nodeId];
  const manifest = buildPlacementManifest(nodeId, layout, report, depth);
  writeFileSync(join(outDir, `${nodeId}_placement_manifest.json`), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  writeFileSync(join(outDir, `${nodeId}_annotated_map.html`), renderEvidenceHtml(nodeId, layout, built, manifest), 'utf8');
  summary.nodes[nodeId] = { ok: report.ok, layoutId: layout.layoutId, mapId: layout.mapId, warnings: report.warnings.length, overrides: layout.naturalPropOverrides.length };
 }
 writeFileSync(join(outDir, 'all_nodes_validation_summary.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
 console.error(`Wrote P03 validation manifests & annotated overhead maps to ${outDir}`);
}

console.log(JSON.stringify(allReport, null, 2));
if (!allReport.ok) process.exit(1);
