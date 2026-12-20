import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

function createC02Harness() {
 const els = new Map();
 const $ = (id) => {
  if (!els.has(id)) els.set(id, { id, hidden: true, open: false, checked: false, textContent: '', tagName: 'DIV' });
  return els.get(id);
 };
 const ctx = vm.createContext({
  Math, Number, Object, Array, Set, Map, JSON, Error, String, Boolean,
  clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  W: 41, H: 21, CAMERA_DEFAULT_SPAN: 16.6,
  cameraRig: { x: 0, z: 0, yaw: 0, span: 16.6 },
  cameraFollow: { active: false, saved: null, restore: null, span: null },
  cameraCenter: { target: null },
  framePhase: 'camera',
  playableView: { w: 800, h: 500, left: 0, top: 0 },
  canvas: { clientWidth: 800, clientHeight: 500 },
  activeCanvasPointers: new Set(),
  cameraGesture: null,
  net: { frameFatal: false, mode: 'solo' },
  state: { phase: 'combat', ended: false },
  document: { hidden: false, fullscreenElement: null, webkitFullscreenElement: null, pointerLockElement: null, activeElement: null },
  $,
  el: $,
  moveCameraKeys: (dx, dz) => {
   ctx.cameraRig.x = ctx.clamp(ctx.cameraRig.x + dx, -(ctx.W - 1) / 2 - 1.2, (ctx.W - 1) / 2 + 1.2);
   ctx.cameraRig.z = ctx.clamp(ctx.cameraRig.z + dz, -(ctx.H - 1) / 2 - 1.2, (ctx.H - 1) / 2 + 1.2);
  },
 });
 return { ctx, $ };
}

test('ENV-INT-01-P02-C02: Contract A — Fullscreen-only edge pan, webkit variant, stale pointer clearing, and UI label', () => {
 const html = read('src/index.template.html');
 assert.match(html, /id="edgePanToggle"[^>]*>\s*Mouse edge camera panning \(fullscreen only\)/);
 assert.match(html, /id="edgePanSpeed"/);

 const { ctx, $ } = createC02Harness();
 ctx.gameRoot = $('gameRoot');
 const part04 = read('src/engine/04_world_camera_and_rendering.part');
 const navStart = part04.indexOf('// C01-C — Configurable Desktop RTS Camera Navigation');
 const navEnd = part04.indexOf('const playableView=', navStart);
 assert.ok(navStart >= 0 && navEnd > navStart);
 vm.runInContext(part04.slice(navStart, navEnd), ctx);

 // Windowed mode blocks edge pan and clears pointer state
 vm.runInContext('document.fullscreenElement=null;document.webkitFullscreenElement=null;updateDesktopEdgePointer(798,250,true);', ctx);
 assert.equal(vm.runInContext('desktopEdgePointer.inside', ctx), false);
 assert.equal(vm.runInContext('desktopEdgePanBlockedReason()', ctx), 'not-fullscreen');
 assert.equal(vm.runInContext('stepDesktopEdgePan(0.05)', ctx), false);
 assert.equal(ctx.cameraRig.x, 0);

 // Unrelated fullscreen element does not unlock edge pan
 vm.runInContext('document.fullscreenElement={id:"other"};updateDesktopEdgePointer(798,250,true);', ctx);
 assert.equal(vm.runInContext('stepDesktopEdgePan(0.05)', ctx), false);

 // Entering fullscreen without fresh pointer input does not pan
 vm.runInContext('document.fullscreenElement=gameRoot;', ctx);
 assert.equal(vm.runInContext('stepDesktopEdgePan(0.05)', ctx), false);

 // Valid fullscreen edge pointer pans cleanly
 vm.runInContext('updateDesktopEdgePointer(798,250,true);', ctx);
 assert.equal(vm.runInContext('stepDesktopEdgePan(0.05)', ctx), true);
 assert.ok(ctx.cameraRig.x > 0);

 // webkitFullscreenElement variant also works
 vm.runInContext('document.fullscreenElement=null;document.webkitFullscreenElement=gameRoot;cameraRig.x=0;updateDesktopEdgePointer(798,250,true);', ctx);
 assert.equal(vm.runInContext('stepDesktopEdgePan(0.05)', ctx), true);
 assert.ok(ctx.cameraRig.x > 0);

 // Exiting fullscreen stops edge pan and clears stale pointer state
 vm.runInContext('document.webkitFullscreenElement=null;cancelDesktopEdgePan();cameraRig.x=0;', ctx);
 assert.equal(vm.runInContext('stepDesktopEdgePan(0.05)', ctx), false);
 assert.equal(vm.runInContext('desktopEdgePointer.inside', ctx), false);
});

test('ENV-INT-01-P02-C02: Contract B — Show Performance Stats setting, 2Hz valid sampling, gap/loss reset, and version parity', () => {
 const html = read('src/index.template.html');
 assert.match(html, /id="playerPerfToggle"[^>]*>\s*Show Performance Stats/);
 assert.match(html, /id="playerPerf"[^>]*hidden/);

 const boot = read('src/engine/08_game_loop_and_boot.part');
 const ui = read('src/engine/05_ui_input_and_screen_flow.part');
 const camp = read('src/engine/07g_act1_campaign.part');
 assert.match(camp, /CAMPAIGN_PROG_VERSION\s*=\s*3/);
 assert.match(read('build.py'), /EXPERIMENTAL_BUILD_ID\s*=\s*"ENV-INT-01-P02-C02"/);

 const { ctx, $ } = createC02Harness();
 ctx.rendererLoss = null;
 ctx.performance = { now: () => 1000 };

 const perfStart = boot.indexOf('const PLAYER_PERF_INTERVAL_MS=');
 const perfEnd = boot.indexOf('// Keep the shared retry budget', perfStart);
 assert.ok(perfStart >= 0 && perfEnd > perfStart);
 vm.runInContext(boot.slice(perfStart, perfEnd), ctx);

 const uiStart = ui.indexOf("const PLAYER_PERF_STATS_KEY='veilwards.playerPerfStats.v1'");
 const uiEnd = ui.indexOf("const PAUSE_ON_BLUR_KEY=", uiStart);
 assert.ok(uiStart >= 0 && uiEnd > uiStart);

 // Tolerate throwing localStorage
 vm.runInContext('globalThis.window={localStorage:{getItem(){throw new Error("denied");},setItem(){throw new Error("denied");}}};', ctx);
 vm.runInContext(ui.slice(uiStart, uiEnd), ctx);
 assert.equal(vm.runInContext('isPlayerPerfStatsEnabled()', ctx), false, 'default OFF');

 // Valid localStorage persistence
 vm.runInContext(`
  const mem=new Map();
  globalThis.window.localStorage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,String(v))};
 `, ctx);
 vm.runInContext('setPlayerPerfStatsEnabled(true);', ctx);
 assert.equal(vm.runInContext('isPlayerPerfStatsEnabled()', ctx), true);
 assert.equal(vm.runInContext('window.localStorage.getItem("veilwards.playerPerfStats.v1")', ctx), '1');

 // Placeholder shown in active combat before 500ms window completes
 vm.runInContext('state.phase="combat";syncPlayerPerfOverlay(1000);', ctx);
 assert.equal($('playerPerf').hidden, false);
 assert.equal($('playerPerf').textContent, '-- FPS  ·  -- ms  ·  -- calls');

 // Simulate 30 frames at 16.6667ms (60 FPS) with 298 draw calls over 500ms
 vm.runInContext(`
  let now=1000;
  recordPlayerPerfFrame(now, 298);
  for(let i=0;i<30;i++){now+=500/30;recordPlayerPerfFrame(now, 298);}
  syncPlayerPerfOverlay(now);
 `, ctx);
 assert.equal($('playerPerf').textContent, '60 FPS  ·  16.7 ms  ·  298 calls');

 // Showcase and Training Ground are active gameplay views too
 vm.runInContext('state.phase="showcase";syncPlayerPerfOverlay(1600);', ctx);
 assert.equal($('playerPerf').hidden, false);

 // Long inactive gap (>1500ms) reseeds instead of polluting FPS/ms
 vm.runInContext('state.phase="combat";recordPlayerPerfFrame(5000, 120);syncPlayerPerfOverlay(5000);', ctx);
 assert.equal(vm.runInContext('playerPerfState.frames', ctx), 0);

 // Context loss resets cleanly; disabling hides overlay
 vm.runInContext('rendererLoss={};recordPlayerPerfFrame(5020, 120);', ctx);
 assert.equal(vm.runInContext('playerPerfState.frames', ctx), 0);
 vm.runInContext('rendererLoss=null;setPlayerPerfStatsEnabled(false);syncPlayerPerfOverlay(5050);', ctx);
 assert.equal($('playerPerf').hidden, true);
});
