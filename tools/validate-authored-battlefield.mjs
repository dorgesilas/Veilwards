#!/usr/bin/env node
/**
 * ENV-INT-01-P01 Authored Battlefield Validator & Static Evidence Map Generator.
 * Runs the exact runtime validator (validateAuthoredBattlefieldLayout) from src/engine/
 * headlessly (zero WebGL/DOM dependency) and optionally writes the static annotated
 * overhead map (HTML/SVG) and structured placement manifest JSON.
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
  '07a_point_control_objectives.part',
  '07g_act1_campaign.part'
 ]) {
  vm.runInContext(readPart(part), ctx, { filename: part });
 }
 return ctx;
}

const LEGACY_BEACHHEAD_COORDS = {
 'initial-deployment': { old: '(7, 10) [normal staging] / (4, 10) [direct]', role: 'Initial Deployment (first 10%)' },
 'bh-start-flag': { old: '(4, 10)', role: 'Starting Flag (first 20%)' },
 'bh-mil': { old: '(4, 10)', role: 'Military Camp (first 20%)' },
 'bh-west-extract': { old: '(4, 10) [staging (7, 10)]', role: 'Hub Extraction / Reconnect (first 20%)' },
 'bh-med': { old: '(6, 7)', role: 'Medical Camp (first 20%)' },
 'bh-ridge': { old: '(21, 10)', role: 'Mandatory Objective' },
 'bh-ridge-1': { old: '(21, 9)', role: 'Mandatory Defender (wisp)' },
 'bh-ridge-2': { old: '(22, 10)', role: 'Mandatory Defender (wisp)' },
 'bh-ridge-3': { old: '(21, 11)', role: 'Mandatory Defender (swift)' },
 'bh-cache': { old: '(28, 17)', role: 'Optional Treasure Site' },
 'bh-cache-1': { old: '(27, 17)', role: 'Optional Defender (wisp)' },
 'bh-cache-2': { old: '(29, 17)', role: 'Optional Defender (wisp)' },
 'bh-cache-3': { old: '(28, 16)', role: 'Optional Defender (brute)' },
 'bh-east-extract': { old: '(37, 10) [staging (34, 10)]', role: 'Forward Extraction (final 20%)' },
 'bh-return-staging': { old: '(34, 10)', role: 'Return Arrival Staging (from Wilderness)' }
};

function buildPlacementManifest(layout, report, envNormalizedDepth) {
 const pct = (x, z) => `${(envNormalizedDepth(layout, x, z) * 100).toFixed(2)}%`;
 const rows = [
  {
   id: 'initial-deployment',
   role: LEGACY_BEACHHEAD_COORDS['initial-deployment'].role,
   oldCoord: LEGACY_BEACHHEAD_COORDS['initial-deployment'].old,
   newCoord: '16 authored slots in x in [1, 2], z in [6..13] (anchor (2, 10))',
   regionCompliance: `First 10% strip p in [0.00%, 10.00%] (x in [-0.5, 3.6]); worst-case formation span [1.14%, 6.18%]`,
   changed: true,
   reason: 'Decoupled from legacy staging (7,10) to satisfy D02 first-10% full-footprint rule for 4P full-regiment starts (8 simultaneous detachment bodies) with zero t=0 camp popups.'
  },
  {
   id: 'bh-start-flag',
   role: LEGACY_BEACHHEAD_COORDS['bh-start-flag'].role,
   oldCoord: '(4, 10)',
   newCoord: `(${layout.facilities.startingFlag.x}, ${layout.facilities.startingFlag.z})`,
   regionCompliance: `First 20% band p=${pct(layout.facilities.startingFlag.x, layout.facilities.startingFlag.z)} <= 20%`,
   changed: true,
   reason: 'Shifted 2 tiles east along coastal road to align with Landing Camp and keep > 2.4 physicalInteractRadius clearance from initial deployment strip.'
  },
  {
   id: 'bh-mil',
   role: LEGACY_BEACHHEAD_COORDS['bh-mil'].role,
   oldCoord: '(4, 10)',
   newCoord: '(6, 10)',
   regionCompliance: `First 20% band p=${pct(6, 10)} <= 20%; r=3.8 clear=${report.metrics.camps['bh-mil'].clearForBody} tiles`,
   changed: true,
   reason: 'Shifted 2 tiles east on open coastal road so initial deployment at x=1..2 is 4.0 tiles away (> 2.4 popup radius and > 3.8 camp radius), preserving no-t=0-popup behavior.'
  },
  {
   id: 'bh-west-extract',
   role: LEGACY_BEACHHEAD_COORDS['bh-west-extract'].role,
   oldCoord: '(4, 10) [staging (7, 10)]',
   newCoord: '(6, 10) [reconnect staging (6, 10)]',
   regionCompliance: `First 20% band p=${pct(6, 10)} <= 20%; inner clear=${report.metrics.extractions['bh-west-extract'].innerClear}, rally clear=${report.metrics.extractions['bh-west-extract'].rallyClear}`,
   changed: true,
   reason: 'Co-located with Landing Camp / starting flag in open courtyard; reconnect/recovery capacity verified for 32 bodies (4P max).'
  },
  {
   id: 'bh-med',
   role: LEGACY_BEACHHEAD_COORDS['bh-med'].role,
   oldCoord: '(6, 7)',
   newCoord: '(6, 7)',
   regionCompliance: `First 20% band p=${pct(6, 7)} <= 20%; r=3.8 clear=${report.metrics.camps['bh-med'].clearForBody} tiles`,
   changed: false,
   reason: 'Untouched legacy point; already inside first 20% on clear dry beach with 42 open heal tiles and > 4.0 tile separation from deployment.'
  },
  {
   id: 'bh-ridge',
   role: LEGACY_BEACHHEAD_COORDS['bh-ridge'].role,
   oldCoord: '(21, 10)',
   newCoord: '(21, 10)',
   regionCompliance: `Midfield p=${pct(21, 10)}; r=3.0 clear=${report.metrics.objectives['bh-ridge'].clearForBody} tiles; 19 tiles from deployment`,
   changed: false,
   reason: 'Untouched legacy point; open dry corridor along main inland road with unchanged encounter geometry and all 3 defenders untouched.'
  },
  {
   id: 'bh-ridge-1..3',
   role: 'Mandatory Defenders (wisp, wisp, swift)',
   oldCoord: '(21, 9), (22, 10), (21, 11)',
   newCoord: '(21, 9), (22, 10), (21, 11)',
   regionCompliance: 'Connected dry land, linked to bh-ridge',
   changed: false,
   reason: 'Untouched legacy defenders; no obstruction or difficulty change.'
  },
  {
   id: 'bh-cache',
   role: LEGACY_BEACHHEAD_COORDS['bh-cache'].role,
   oldCoord: '(28, 17)',
   newCoord: '(27, 16)',
   regionCompliance: `Off-route landmark p=${pct(27, 16)}; r=2.2 clear=${report.metrics.sites['bh-cache'].clearForBody} tiles; 8.49 tiles from bh-ridge (> 6.0 aggro)`,
   changed: true,
   reason: 'Moved 1 tile west & 1 tile north to clear decorative rock cluster stone-22 at (28.03, 16.94) without requiring any natural prop relocation.'
  },
  {
   id: 'bh-cache-1..3',
   role: 'Optional Defenders (wisp, wisp, brute)',
   oldCoord: '(27, 17), (29, 17), (28, 16)',
   newCoord: '(26, 16), (28, 16), (27, 15)',
   regionCompliance: 'Connected dry land, linked to bh-cache (identical relative triangle)',
   changed: true,
   reason: 'Translated (-1, -1) with bh-cache to preserve exact formation geometry, counts, types, and encounter difficulty.'
  },
  {
   id: 'bh-east-extract',
   role: LEGACY_BEACHHEAD_COORDS['bh-east-extract'].role,
   oldCoord: '(37, 10)',
   newCoord: '(35, 11)',
   regionCompliance: `Final 20% band p=${pct(35, 11)} >= 80%; inner clear=${report.metrics.extractions['bh-east-extract'].innerClear}, rally clear=${report.metrics.extractions['bh-east-extract'].rallyClear}`,
   changed: true,
   reason: 'Old (37, 10) lay inside the north gate jamb of Inland marker (36.8, 11). Moved to open stone-road courtyard west of gate opening for 4P full-roster rally capacity (79 clear tiles).'
  },
  {
   id: 'bh-return-staging',
   role: LEGACY_BEACHHEAD_COORDS['bh-return-staging'].role,
   oldCoord: '(34, 10)',
   newCoord: '(32, 11)',
   regionCompliance: `Forward-side return staging p=${pct(32, 11)}; 3.0 tiles west of (35, 11) (> 2.45 guard); clear=${report.metrics.extractions['bh-east-extract'].returnStagingClear}`,
   changed: true,
   reason: 'Aligned with new east extraction (35, 11) on stone road with 37+ open dry tiles outside inner extraction ring for simultaneous 4P max-capacity return arrivals.'
  }
 ];
 return {
  layoutId: layout.layoutId,
  mapId: layout.mapId,
  schemaVersion: layout.schemaVersion,
  provenance: layout.provenance,
  normalizedConvention: {
   formula: 'p = (x + 0.5) / 41',
   advancement: layout.advancement,
   bounds: layout.bounds,
   first10PctX: [-0.5, 3.6],
   first20PctX: [-0.5, 7.7],
   final20PctX: [32.3, 40.5]
  },
  naturalPropOverrides: layout.naturalPropOverrides,
  placements: rows,
  validation: report
 };
}

function renderEvidenceHtml(layout, built, manifest) {
 const S = 26; // px per tile
 const padL = 110, padR = 40, padT = 64, padB = 72;
 const w = layout.bounds.width, h = layout.bounds.height;
 const svgW = padL + w * S + padR;
 const svgH = padT + h * S + padB;
 const tx = (x) => padL + (x + 0.5) * S;
 const tz = (z) => padT + (z + 0.5) * S;
 const parts = [];

 // Coastal surf outside west edge x in [-4, -0.5]
 parts.push(`<rect x="${padL - 3.5 * S}" y="${padT}" width="${3.5 * S}" height="${h * S}" fill="#2f667c" stroke="#5393a8" stroke-width="1"/>`);
 parts.push(`<rect x="${padL - 0.5 * S}" y="${padT}" width="${0.5 * S}" height="${h * S}" fill="#8fc5b4" opacity="0.85"/>`);
 parts.push(`<text x="${padL - 1.8 * S}" y="${padT + h * S / 2}" fill="#d6f0f7" font-size="11" font-weight="700" text-anchor="middle" transform="rotate(-90 ${padL - 1.8 * S} ${padT + h * S / 2})">COASTAL SURF (NON-WALKABLE WATER)</text>`);

 // Dry ground tiles + cliffs + pockets
 for (let z = 0; z < h; z++) {
  for (let x = 0; x < w; x++) {
   const isCliff = built.cliffs.has(`${x},${z}`);
   const isPocket = built.envFootprints.pockets.some(([px, pz]) => px === x && pz === z);
   let fill = x <= 6 ? ((x + z) % 2 ? '#d6c192' : '#cbb686') : x <= 22 ? ((x + z) % 2 ? '#a4ad7c' : '#9ba573') : ((x + z) % 2 ? '#8a9b6e' : '#819366');
   if (isCliff) fill = '#5d7381';
   else if (isPocket) fill = '#7a4d5c';
   parts.push(`<rect x="${padL + x * S}" y="${padT + z * S}" width="${S}" height="${S}" fill="${fill}" stroke="rgba(0,0,0,0.08)" stroke-width="0.5"/>`);
  }
 }

 // Band fills & lines: 10% (x=3.6), 20% (x=7.7), 80% (x=32.3)
 const x10 = tx(3.6), x20 = tx(7.7), x80 = tx(32.3);
 parts.push(`<rect x="${padL}" y="${padT}" width="${x10 - padL}" height="${h * S}" fill="rgba(79,209,245,0.14)"/>`);
 parts.push(`<rect x="${x10}" y="${padT}" width="${x20 - x10}" height="${h * S}" fill="rgba(240,186,103,0.09)"/>`);
 parts.push(`<rect x="${x80}" y="${padT}" width="${padL + w * S - x80}" height="${h * S}" fill="rgba(109,242,167,0.11)"/>`);
 parts.push(`<line x1="${x10}" y1="${padT - 12}" x2="${x10}" y2="${padT + h * S + 12}" stroke="#4fd1f5" stroke-width="2" stroke-dasharray="6,4"/>`);
 parts.push(`<line x1="${x20}" y1="${padT - 12}" x2="${x20}" y2="${padT + h * S + 12}" stroke="#f0ba67" stroke-width="2" stroke-dasharray="6,4"/>`);
 parts.push(`<line x1="${x80}" y1="${padT - 12}" x2="${x80}" y2="${padT + h * S + 12}" stroke="#6df2a7" stroke-width="2" stroke-dasharray="6,4"/>`);
 parts.push(`<text x="${(padL + x10) / 2}" y="${padT - 18}" fill="#4fd1f5" font-size="11" font-weight="700" text-anchor="middle">10% Deploy (x≤3.6)</text>`);
 parts.push(`<text x="${(x10 + x20) / 2}" y="${padT - 18}" fill="#f0ba67" font-size="11" font-weight="700" text-anchor="middle">20% Fac. (x≤7.7)</text>`);
 parts.push(`<text x="${(x80 + padL + w * S) / 2}" y="${padT - 18}" fill="#6df2a7" font-size="11" font-weight="700" text-anchor="middle">Final 20% Extraction (x≥32.3)</text>`);

 // Blocked edge indicators
 const steps = [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
 for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
  const mask = built.envFootprints.edges[z * w + x];
  if (!mask) continue;
  for (let i = 0; i < steps.length; i++) {
   if (!(mask & (1 << i))) continue;
   const nx = x + steps[i][0], nz = z + steps[i][1];
   if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue;
   parts.push(`<line x1="${tx(x)}" y1="${tz(z)}" x2="${tx((x + nx) / 2)}" y2="${tz((z + nz) / 2)}" stroke="rgba(255,80,80,0.45)" stroke-width="1.3"/>`);
  }
 }

 // Decorative stones (faint, showing stone-22 at 28,17)
 for (const d of built.envData.decorativeProps) {
  if (!d.key.startsWith('rock')) continue;
  parts.push(`<circle cx="${tx(d.x)}" cy="${tz(d.z)}" r="${Math.max(2.5, d.s * 6)}" fill="rgba(220,220,210,0.45)" stroke="rgba(90,90,85,0.45)" stroke-width="0.7"/>`);
 }

 // Authoritative architectural rotated boxes
 for (const siteShapes of built.envFootprints.sites) {
  for (const o of siteShapes) {
   const deg = -Math.atan2(o.d, o.c) * 180 / Math.PI;
   parts.push(`<g transform="translate(${tx(o.x)},${tz(o.z)}) rotate(${deg.toFixed(2)})"><rect x="${(-o.a * S).toFixed(2)}" y="${(-o.b * S).toFixed(2)}" width="${(o.a * 2 * S).toFixed(2)}" height="${(o.b * 2 * S).toFixed(2)}" fill="#8d5b3c" stroke="#2c1c12" stroke-width="1.3" opacity="0.92"/></g>`);
  }
 }

 // Solid tree trunks & boulders
 for (const p of built.envFootprints.plants) {
  const fill = p.kind === 'trunk' ? '#3d6e3a' : '#575e63';
  const r = Math.max(4, p.r * S);
  parts.push(`<circle cx="${tx(p.x)}" cy="${tz(p.z)}" r="${r.toFixed(1)}" fill="${fill}" stroke="#19231a" stroke-width="1.2"/>`);
 }

 // Interaction / rally rings
 for (const c of layout.facilities.camps) {
  const col = c.kind === 'medical' ? '#58cf93' : '#f0ba67';
  parts.push(`<circle cx="${tx(c.x)}" cy="${tz(c.z)}" r="${c.radius * S}" fill="${col}" fill-opacity="0.08" stroke="${col}" stroke-width="1.6" stroke-dasharray="5,4"/>`);
 }
 for (const ex of layout.extractions) {
  parts.push(`<circle cx="${tx(ex.x)}" cy="${tz(ex.z)}" r="${ex.rallyRadius * S}" fill="#6cd6f5" fill-opacity="0.05" stroke="#6cd6f5" stroke-width="1.4" stroke-dasharray="6,4"/>`);
  parts.push(`<circle cx="${tx(ex.x)}" cy="${tz(ex.z)}" r="${ex.innerRadius * S}" fill="#6cd6f5" fill-opacity="0.14" stroke="#6cd6f5" stroke-width="2"/>`);
 }
 for (const o of layout.objectives) {
  parts.push(`<circle cx="${tx(o.x)}" cy="${tz(o.z)}" r="${o.radius * S}" fill="#ff9e64" fill-opacity="0.12" stroke="#ff9e64" stroke-width="2"/>`);
 }
 for (const s of layout.sites) {
  parts.push(`<circle cx="${tx(s.x)}" cy="${tz(s.z)}" r="${s.pickupRadius * S}" fill="#ffd86b" fill-opacity="0.12" stroke="#ffd86b" stroke-width="2"/>`);
 }

 // Deployment slots (full regiment physical r=0.44 + formation corner r=0.533)
 for (const sl of layout.deployment.slots) {
  const primary = Number.isInteger(sl.ownerSlot);
  parts.push(`<circle cx="${tx(sl.x)}" cy="${tz(sl.z)}" r="${(0.533 * S).toFixed(1)}" fill="none" stroke="#4fd1f5" stroke-width="${primary ? 1.2 : 0.7}" stroke-dasharray="2,2" opacity="${primary ? 0.9 : 0.45}"/>`);
  parts.push(`<circle cx="${tx(sl.x)}" cy="${tz(sl.z)}" r="${(0.44 * S).toFixed(1)}" fill="${primary ? 'rgba(79,209,245,0.45)' : 'rgba(79,209,245,0.18)'}" stroke="#0b2230" stroke-width="1"/>`);
 }

 // Legacy old coordinate markers (crossed red rings)
 for (const [lbl, ox, oz] of [['Old Camp/Flag (4,10)', 4, 10], ['Old Deploy (7,10)', 7, 10], ['Old Cache (28,17)', 28, 17], ['Old East Exit (37,10)', 37, 10]]) {
  parts.push(`<circle cx="${tx(ox)}" cy="${tz(oz)}" r="6" fill="none" stroke="#ff4d4d" stroke-width="1.8"/>`);
  parts.push(`<line x1="${tx(ox) - 4}" y1="${tz(oz) - 4}" x2="${tx(ox) + 4}" y2="${tz(oz) + 4}" stroke="#ff4d4d" stroke-width="1.8"/>`);
  parts.push(`<text x="${tx(ox)}" y="${tz(oz) + 16}" fill="#ffb0b0" font-size="9" font-weight="700" text-anchor="middle">${lbl}</text>`);
 }

 // Authored anchors & defenders
 const marker = (x, z, label, color, dy = -12) => {
  parts.push(`<circle cx="${tx(x)}" cy="${tz(z)}" r="5.5" fill="${color}" stroke="#0d1520" stroke-width="1.5"/>`);
  parts.push(`<rect x="${tx(x) - label.length * 3.4 - 5}" y="${tz(z) + dy - 8}" width="${label.length * 6.8 + 10}" height="15" rx="3" fill="rgba(11,17,26,0.85)" stroke="${color}" stroke-width="1"/>`);
  parts.push(`<text x="${tx(x)}" y="${tz(z) + dy + 3}" fill="${color}" font-size="10" font-weight="700" text-anchor="middle">${label}</text>`);
 };
 marker(6, 7, 'bh-med (6,7)', '#58cf93', -14);
 marker(6, 10, 'bh-mil / Flag (6,10)', '#f0ba67', 18);
 marker(21, 10, 'bh-ridge (21,10)', '#ff9e64', -16);
 marker(27, 16, 'bh-cache (27,16)', '#ffd86b', -16);
 marker(32, 11, 'Return Staging (32,11)', '#cbb6ff', 22);
 marker(35, 11, 'bh-east-extract (35,11)', '#6df2a7', -16);
 marker(36.8, 11, 'Gate OPEN (36.8,11)', '#e8d8b5', 36);

 for (const d of [...layout.objectives.flatMap(o => o.defenders), ...layout.sites.flatMap(s => s.defenders)]) {
  parts.push(`<polygon points="${tx(d.x)},${tz(d.z)-5} ${tx(d.x)+5},${tz(d.z)+4} ${tx(d.x)-5},${tz(d.z)+4}" fill="#ff5555" stroke="#1d0909" stroke-width="1"/>`);
 }

 // Coordinate ticks
 for (let x = 0; x < w; x += 2) {
  parts.push(`<text x="${tx(x)}" y="${padT + h * S + 18}" fill="#9eb0c2" font-size="10" text-anchor="middle">${x}</text>`);
 }
 for (let z = 0; z < h; z += 2) {
  parts.push(`<text x="${padL + w * S + 14}" y="${tz(z) + 3}" fill="#9eb0c2" font-size="10" text-anchor="start">${z}</text>`);
 }

 const tableRows = manifest.placements.map(r => `
  <tr>
   <td><code>${r.id}</code></td>
   <td>${r.role}</td>
   <td><code>${r.oldCoord}</code></td>
   <td><code>${r.newCoord}</code></td>
   <td>${r.changed ? '<span class="badge chg">MOVED</span>' : '<span class="badge keep">KEPT</span>'}</td>
   <td>${r.regionCompliance}</td>
   <td>${r.reason}</td>
  </tr>`).join('');

 return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Veilwards ENV-INT-01-P01 — Beachhead Annotated Authoritative Map</title>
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
<h1>Veilwards ENV-INT-01-P01 — Beachhead Authoritative Geometry &amp; Placement Map</h1>
<div class="meta">
 Layout ID: <code>${layout.layoutId}</code> · Map ID: <code>${layout.mapId}</code> · Playable 41×21 (x∈[-0.5,40.5], z∈[-0.5,20.5]) · Convention: <code>p = (x + 0.5) / 41</code> (West → East) · Validation: <strong>${manifest.validation.ok ? 'PASS (0 blocking)' : 'FAIL'}</strong>
 · Cliffs: <strong>${manifest.validation.metrics.cliffCount}</strong> · Arch boxes: <strong>${manifest.validation.metrics.archBoxCount}</strong> · Solid trunks/boulders: <strong>${manifest.validation.metrics.trunkCount}/${manifest.validation.metrics.boulderCount}</strong> · Connected open tiles: <strong>${manifest.validation.metrics.connectedOpenCount}</strong> · Natural prop overrides: <strong>${layout.naturalPropOverrides.length}</strong>
</div>
<div class="legend">
 <span><i class="sw" style="background:#2f667c"></i>Coastal Surf (non-walkable)</span>
 <span><i class="sw" style="background:#cbb686"></i>Dry Beach / Terraces</span>
 <span><i class="sw" style="background:#5d7381"></i>Cliff Cells (77)</span>
 <span><i class="sw" style="background:#8d5b3c"></i>Solid Architectural Foundations (21 boxes, 8 sites)</span>
 <span><i class="sw" style="background:#3d6e3a"></i>Solid Tree Trunks (13)</span>
 <span><i class="sw" style="background:#575e63"></i>Solid Boulders (3)</span>
 <span><i class="sw" style="background:#7a4d5c"></i>Excluded Pocket (13,17)</span>
 <span><i class="sw" style="background:#ff5555"></i>Defenders (6)</span>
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
const { layout, built, validate, depth } = vm.runInContext(
 '({ layout: AUTHORED_BEACHHEAD_LAYOUT, built: BUILT_BEACHHEAD_ENV, validate: validateAuthoredBattlefieldLayout, depth: envNormalizedDepth })',
 ctx
);
const report = validate(layout, { builtEnv: built });
const manifest = buildPlacementManifest(layout, report, depth);

if (writeEvidence) {
 const outDir = join(ROOT, 'docs', 'evidence', 'env-int-01-p01');
 mkdirSync(outDir, { recursive: true });
 writeFileSync(join(outDir, 'beachhead_placement_manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
 writeFileSync(join(outDir, 'beachhead_annotated_map.html'), renderEvidenceHtml(layout, built, manifest), 'utf8');
 console.error(`Wrote evidence files to ${outDir}`);
}

console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);
