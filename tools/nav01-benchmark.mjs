#!/usr/bin/env node
/**
 * VEILWARDS NAV-01 — Reproducible Navigation & Physical Occupancy Benchmark Suite.
 *
 * Evaluates pathfinding, occupancy queries, simulation tick cost, GC/heap pressure,
 * movement completion times, and multiplayer guest reconciliation / payload size
 * completely separated from rendering and WebRTC networking.
 *
 * Configurations:
 *   A: Original navigation (linear open list, fresh arrays, no occupancy)
 *   B: Optimized navigation without physical occupancy
 *   C: Optimized navigation with physical occupancy
 *
 * Usage:
 *   node --expose-gc tools/nav01-benchmark.mjs [--baseline-only] [--json docs/evidence/nav-01-benchmark.json]
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import { performance } from 'node:perf_hooks';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readPart = name => readFileSync(join(root, 'src', 'engine', name), 'utf8');

function percentiles(arr) {
  if (!arr.length) return { count: 0, total: 0, mean: 0, median: 0, p95: 0, max: 0 };
  const sorted = Float64Array.from(arr).sort();
  let sum = 0;
  for (let i = 0; i < sorted.length; i++) sum += sorted[i];
  const n = sorted.length;
  const mid = Math.floor(n / 2);
  const median = n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const p95 = sorted[Math.min(n - 1, Math.ceil(n * 0.95) - 1)];
  const r = v => Math.round(v * 10000) / 10000;
  return {
    count: n,
    total: r(sum),
    mean: r(sum / n),
    median: r(median),
    p95: r(p95),
    max: r(sorted[n - 1]),
  };
}

function createSimHarness({ mode = 'solo', slot = 0 } = {}) {
  const elements = new Map();
  let simClock = 1000;
  const browser = {
    performance: { now: () => performance.now() },
    console,
    BENCHMARK_BUILD: { commit: 'nav01-bench' },
    Math,
    fxCtx: {
      save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
      setLineDash() {}, arc() {}, ellipse() {}, fill() {}, roundRect() {}, stroke() {},
      measureText: t => ({ width: t.length * 7 }), fillText() {},
    },
    playableView: { w: 800, h: 500, left: 0, top: 0 },
    viewportNeedsMeasure: false,
    window: { matchMedia: () => ({ matches: false }), addEventListener() {} },
    canvas: {
      clientWidth: 800, clientHeight: 500,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 500 }),
      addEventListener() {}, setPointerCapture() {},
    },
    document: { activeElement: { tagName: 'DIV' }, addEventListener() {}, removeEventListener() {} },
    $: id => {
      if (!elements.has(id)) {
        elements.set(id, {
          hidden: true, value: '', checked: false, textContent: '', disabled: false,
          click() {}, setAttribute() {}, classList: { toggle() {}, add() {}, remove() {} },
          style: {}, setPointerCapture() {}, addEventListener() {},
          getBoundingClientRect: () => ({ left: 440, right: 550, top: 230, bottom: 270 }),
        });
      }
      return elements.get(id);
    },
    colors: { vanguard: '#f3a78a', lancer: '#99b9bf', archer: '#a2d6ac', healer: '#ffeacc' },
    project: (x, y, z) => ({ x: 20 + x * 40, y: 30 + z * 35 - y * 38 }),
    world: (x, y, z) => [x - 9, y, z - 7],
    draw() {}, soldier() {}, otherAllyColor: () => null,
    renderAppearance: null, cube: 'cube', shadowDisk: 'shadowDisk',
    ALLY_COLORS: ['#466cff', '#e52c48', '#9be83a', '#e638d0'],
    fkeys: { z: 'shield', x: 'balanced', c: 'spear' },
    p2pSend: () => true,
  };

  const ctx = createContext(browser);
  const p02 = readPart('02_terrain_state_draft_and_shop.part');
  const p03 = readPart('03_pathfinding_ai_and_combat.part');
  const p03a = readPart('03a_combat_effects_and_upgrade_registry.part');
  const p03b = readPart('03b_hero_focus.part');
  const p06 = readPart('06_multiplayer_transport_and_sync.part');
  const p07 = readPart('07_run_controller_and_encounters.part');
  const p07a = readPart('07a_point_control_objectives.part');
  const p05 = readPart('05_ui_input_and_screen_flow.part');

  runInContext(p02 + '\n' + p03, ctx);
  runInContext(p03a, ctx);
  runInContext(p03b, ctx);
  runInContext(p07, ctx);
  runInContext(p07a, ctx);

  // Load packState / unpackRecord / useGuestState / updateGuestPresentation from Part 06
  const wireStart = p06.indexOf('const SQUAD_WIRE_KEYS=');
  const wireEnd = p06.indexOf('function updateRosterAfterDeparture(', wireStart);
  runInContext(p06.slice(wireStart, wireEnd), ctx);

  // Load spacedSquadDestinations & stubs
  runInContext(`
    globalThis.renderFlow=()=>{};globalThis.aiShop=()=>{};globalThis.makeCards=()=>{};
    globalThis.updateCards=()=>{};globalThis.syncHUD=()=>{};notify=()=>{};
    globalThis.clearWalkingVisuals=()=>{};globalThis.resetCameraView=()=>{};
    globalThis.updateTacticalDock=()=>{};globalThis.cancelSessionInput=()=>{};
    globalThis.renderTrainingEventLog=()=>{};
    globalThis.cameraRig={x:0,z:0,yaw:.675,span:16.6};
    globalThis.cameraCenter={target:null};
    globalThis.cameraFollow={active:false};
  `, ctx);

  // Deterministic PRNG inside VM for reproducible spawns/movement
  runInContext(`
    let __seed = 13374209;
    Math.random = () => {
      __seed = (Math.imul(__seed, 1664525) + 1013904223) >>> 0;
      return __seed / 4294967296;
    };
    globalThis.__setSeed = s => { __seed = s >>> 0; };
  `, ctx);

  // Check whether NAV-01 runtime switches exist
  const hasNav01 = runInContext(`typeof navOptimizationEnabled === 'boolean' && typeof navOccupancyEnabled === 'boolean'`, ctx);

  // Install pathfinding instrumentation wrapper
  runInContext(`
    globalThis.__bench = {
      pathDurations: [],
      pathRequests: 0,
      repathCount: 0,
      expandedNodes: 0,
      cacheHits: 0,
      occupancyQueryMs: [],
      occupancyQueries: 0,
      reset() {
        this.pathDurations.length = 0;
        this.pathRequests = 0;
        this.repathCount = 0;
        this.expandedNodes = 0;
        this.cacheHits = 0;
        this.occupancyQueryMs.length = 0;
        this.occupancyQueries = 0;
        if (typeof resetNavTelemetry === 'function') resetNavTelemetry(true);
      }
    };
    const __origPf = pf;
    pf = function(from, target, allowed=null, diagonal=net.mode!=='guest'||net.navigationVersion>=2, source=null) {
      const t0 = performance.now();
      const res = __origPf(from, target, allowed, diagonal, source);
      const dt = performance.now() - t0;
      __bench.pathDurations.push(dt);
      __bench.pathRequests++;
      return res;
    };
    const __origTravel = travel;
    travel = function(o, goal, dt) {
      const prevRoute = o.route;
      const r = __origTravel(o, goal, dt);
      if (o.route !== prevRoute) __bench.repathCount++;
      return r;
    };
  `, ctx);

  // For unpatched baseline (no navTelemetry), also provide an exact expanded-node counter
  // that runs the identical original algorithm on a sample or wraps findPath.
  if (!hasNav01) {
    runInContext(`
      const __origFindPath = findPath;
      findPath = function(from, target, allowed, diagonal) {
        if(!Number.isFinite(from?.x)||!Number.isFinite(from?.z)||!Number.isFinite(target?.x)||!Number.isFinite(target?.z))return [];
        const sx=clamp(Math.round(from.x),0,W-1),sz=clamp(Math.round(from.z),0,H-1),tx=Math.round(target.x),tz=Math.round(target.z);
        const passable=(x,z)=>!blocked(x,z)&&(!allowed||allowed(x,z));
        if(!passable(tx,tz))return [];
        const start=sz*W+sx,goal=tz*W+tx,count=W*H;
        const costs=new Float64Array(count).fill(Infinity),parent=new Int16Array(count).fill(-1),status=new Uint8Array(count),open=[start];
        const heuristic=id=>{const x=Math.abs(id%W-tx),z=Math.abs(Math.floor(id/W)-tz);return diagonal?Math.max(x,z)+(Math.SQRT2-1)*Math.min(x,z):x+z;};
        costs[start]=0;status[start]=1;
        let expanded = 0;
        while(open.length){
          let best=0;
          for(let i=1;i<open.length;i++){
            const a=open[i],b=open[best],fa=costs[a]+heuristic(a),fb=costs[b]+heuristic(b);
            if(fa<fb-1e-9||(Math.abs(fa-fb)<1e-9&&(heuristic(a)<heuristic(b)-1e-9||(Math.abs(heuristic(a)-heuristic(b))<1e-9&&a<b))))best=i;
          }
          const id=open.splice(best,1)[0];
          expanded++;
          if(id===goal){
            __bench.expandedNodes += expanded;
            const route=[];for(let at=goal;at!==start;at=parent[at])route.push({x:at%W,z:Math.floor(at/W)});
            return route.reverse();
          }
          status[id]=2;const x=id%W,z=Math.floor(id/W);
          for(let i=0;i<(diagonal?8:4);i++){
            const [dx,dz,cost]=NAVIGATION_STEPS[i],nx=x+dx,nz=z+dz;
            if(!passable(nx,nz)||(dx&&dz&&(!passable(x+dx,z)||!passable(x,z+dz))))continue;
            const next=nz*W+nx;if(status[next]===2)continue;
            const candidate=costs[id]+cost;if(candidate>=costs[next]-1e-9)continue;
            parent[next]=id;costs[next]=candidate;
            if(status[next]===0){status[next]=1;open.push(next);}
          }
        }
        __bench.expandedNodes += expanded;
        return [];
      };
    `, ctx);
  }

  // Register synthetic 81x41 stress map with obstacle walls & narrow chokes
  runInContext(`
    if (typeof registerPointControlMap === 'function' && !POINT_CONTROL_MAPS['stress-81x41']) {
      const obs = [];
      // Vertical walls with 1-tile and 2-tile choke points
      for (const wx of [18, 36, 54, 66]) {
        for (let z = 1; z < 40; z++) {
          // Leave choke openings at z=6..7, z=20 (1-tile choke), z=33..34
          if ((z >= 6 && z <= 7) || z === 20 || (z >= 33 && z <= 34)) continue;
          obs.push(wx + ',' + z);
        }
      }
      // Central pillars to create rich diagonal routing choices
      for (const [px, pz] of [[10,10],[10,30],[27,14],[27,26],[45,12],[45,28],[60,15],[60,25],[73,10],[73,30]]) {
        obs.push(px+','+pz, (px+1)+','+pz, px+','+(pz+1));
      }
      registerPointControlMap({
        id: 'stress-81x41',
        width: 81,
        height: 41,
        crystalTile: { x: 4, z: 20 },
        obstacles: obs,
        flatZones: [{ x: 4, z: 20, radius: 3.5 }, { x: 76, z: 20, radius: 4 }]
      });
    }
  `, ctx);

  function configure(configName) {
    if (!hasNav01) {
      if (configName !== 'A') throw new Error(`Config ${configName} requires NAV-01 code`);
      return;
    }
    if (configName === 'A') {
      runInContext(`navOptimizationEnabled=false; navOccupancyEnabled=false; invalidateNavigationCache();`, ctx);
    } else if (configName === 'B') {
      runInContext(`navOptimizationEnabled=true; navOccupancyEnabled=false; invalidateNavigationCache();`, ctx);
    } else if (configName === 'C') {
      runInContext(`navOptimizationEnabled=true; navOccupancyEnabled=true; invalidateNavigationCache();`, ctx);
    }
  }

  return { ctx, hasNav01, configure };
}

function runWorkload(configName, workloadId) {
  const { ctx, hasNav01, configure } = createSimHarness();
  configure(configName);

  const setupCode = {
    'outpost-07-solo': `
      __setSeed(1001);
      reset();
      state = makeState(); state.phase = 'combat'; state.players = [0]; state.wave = 2;
      restoreDefaultStageMap();
      recruit(0, 'regiment', 'vanguard', { position: { x: 4, z: 7 } });
      recruit(0, 'hero', 'lancer', { position: { x: 6, z: 5 } });
      recruit(0, 'lone', 'vanguard', { position: { x: 6, z: 9 } });
      for (let i = 0; i < 8; i++) {
        const side = i % 4;
        const pos = side === 0 ? { x: 0, z: 2 + (i * 3) % 11 } : side === 1 ? { x: 18, z: 2 + (i * 3) % 11 } : side === 2 ? { x: 3 + (i * 2) % 13, z: 0 } : { x: 3 + (i * 2) % 13, z: 14 };
        if (!blocked(pos.x, pos.z)) spawn({ kind: ['wisp','swift','brute'][i%3], position: pos, side });
      }
      globalThis.__orders = [
        { at: 0.5, fn: () => { move(state.squads[0], 14, 7); move(state.squads[1], 14, 5); move(state.squads[2], 12, 10); move(state.squads[3], 15, 9); } },
        { at: 3.5, fn: () => { move(state.squads[0], 5, 11); move(state.squads[1], 4, 4); move(state.squads[2], 10, 4); move(state.squads[3], 3, 7); } },
        { at: 6.5, fn: () => { move(state.squads[0], 12, 7); move(state.squads[1], 11, 8); move(state.squads[2], 8, 7); move(state.squads[3], 16, 7); } },
      ];
    `,
    'outpost-07-4p': `
      __setSeed(1002);
      reset();
      state = makeState(); state.phase = 'combat'; state.players = [0,1,2,3]; state.wave = 3;
      restoreDefaultStageMap();
      const starts = [[3,4],[3,10],[15,4],[15,10]];
      for (let owner = 0; owner < 4; owner++) {
        const [bx, bz] = starts[owner];
        recruit(owner, 'regiment', 'vanguard', { position: { x: bx, z: bz } });
        recruit(owner, 'hero', 'lancer', { position: { x: bx + (owner < 2 ? 1 : -1), z: bz } });
        recruit(owner, 'lone', 'vanguard', { position: { x: bx, z: bz + (owner % 2 === 0 ? 1 : -1) } });
      }
      for (let i = 0; i < 20; i++) {
        const p = i % 2 === 0 ? { x: 0, z: 1 + (i % 13) } : { x: 18, z: 1 + (i % 13) };
        if (!blocked(p.x, p.z)) spawn({ kind: ['wisp','swift','brute'][i%3], position: p, side: i%4 });
      }
      globalThis.__orders = [
        { at: 0.2, fn: () => { for (const s of state.squads) if (s.alive) move(s, 9, 7); } },
        { at: 3.0, fn: () => { for (const s of state.squads) if (s.alive) move(s, s.owner < 2 ? 15 : 3, s.id % 2 ? 4 : 10); } },
        { at: 6.0, fn: () => { for (const s of state.squads) if (s.alive) move(s, 9, 7); } },
      ];
    `,
    'ta-41x21-solo': `
      __setSeed(2001);
      startPointControlScenario('exp-pc-territorial-assault', {
        roster: [
          { archetype: 'regiment', type: 'vanguard' },
          { archetype: 'hero', type: 'lancer' },
          { archetype: 'lone', type: 'vanguard' },
        ]
      });
      globalThis.__orders = [
        { at: 0.2, fn: () => { move(state.squads[0], 15, 4); move(state.squads[1], 15, 16); move(state.squads[2], 35, 10); move(state.squads[3], 25, 10); } },
        { at: 4.0, fn: () => { move(state.squads[0], 35, 10); move(state.squads[1], 35, 10); move(state.squads[2], 15, 4); move(state.squads[3], 35, 10); } },
        { at: 7.5, fn: () => { move(state.squads[0], 15, 16); move(state.squads[1], 15, 4); move(state.squads[2], 35, 10); move(state.squads[3], 5, 10); } },
      ];
    `,
    'ta-41x21-4p': `
      __setSeed(2002);
      startPointControlScenario('exp-pc-territorial-assault', {
        roster: [
          { archetype: 'regiment', type: 'vanguard' },
          { archetype: 'hero', type: 'lancer' },
          { archetype: 'lone', type: 'vanguard' },
        ]
      });
      state.players = [0,1,2,3];
      for (let owner = 1; owner <= 3; owner++) {
        recruit(owner, 'regiment', 'lancer', { position: { x: 2 + owner, z: 6 + owner * 2 } });
        recruit(owner, 'hero', 'vanguard', { position: { x: 4 + owner, z: 8 + owner } });
        recruit(owner, 'lone', 'vanguard', { position: { x: 3 + owner, z: 14 - owner } });
      }
      // Extra enemy pressure for 4P-equivalent load
      for (let i = 0; i < 12; i++) {
        const px = 22 + (i % 5) * 3, pz = 3 + (i % 4) * 4;
        if (!blocked(px, pz)) spawn({ kind: ['wisp','swift','brute'][i%3], position: { x: px, z: pz }, side: 1 });
      }
      globalThis.__orders = [
        { at: 0.2, fn: () => { for (const s of state.squads) if (s.alive) move(s, s.id % 3 === 0 ? 15 : s.id % 3 === 1 ? 35 : 15, s.id % 3 === 0 ? 4 : s.id % 3 === 1 ? 10 : 16); } },
        { at: 3.5, fn: () => { for (const s of state.squads) if (s.alive) move(s, 35, 10); } },
        { at: 7.0, fn: () => { for (const s of state.squads) if (s.alive) move(s, 15, s.id % 2 ? 4 : 16); } },
      ];
    `,
    'sc-55x25-solo': `
      __setSeed(3001);
      startPointControlScenario('exp-pc-site-clearance', {
        roster: [
          { archetype: 'regiment', type: 'knight' },
          { archetype: 'hero', type: 'vanguard' },
          { archetype: 'lone', type: 'vanguard' },
        ]
      });
      globalThis.__orders = [
        { at: 0.2, fn: () => { move(state.squads[0], 14, 5); move(state.squads[1], 23, 20); move(state.squads[2], 32, 5); move(state.squads[3], 50, 5); } },
        { at: 4.5, fn: () => { move(state.squads[0], 32, 5); move(state.squads[1], 41, 20); move(state.squads[2], 50, 5); move(state.squads[3], 14, 5); } },
      ];
    `,
    'sc-55x25-4p': `
      __setSeed(3002);
      startPointControlScenario('exp-pc-site-clearance', {
        roster: [
          { archetype: 'regiment', type: 'knight' },
          { archetype: 'hero', type: 'vanguard' },
          { archetype: 'lone', type: 'vanguard' },
        ]
      });
      state.players = [0,1,2,3];
      for (let owner = 1; owner <= 3; owner++) {
        recruit(owner, 'regiment', 'vanguard', { position: { x: 2 + owner, z: 7 + owner * 2 } });
        recruit(owner, 'hero', 'lancer', { position: { x: 4 + owner, z: 10 + owner } });
        recruit(owner, 'lone', 'vanguard', { position: { x: 3 + owner, z: 16 - owner } });
      }
      const sites = [[14,5],[23,20],[32,5],[41,20],[50,5]];
      globalThis.__orders = [
        { at: 0.2, fn: () => { for (const s of state.squads) if (s.alive) { const t = sites[s.id % sites.length]; move(s, t[0], t[1]); } } },
        { at: 3.5, fn: () => { for (const s of state.squads) if (s.alive) { const t = sites[(s.id + 2) % sites.length]; move(s, t[0], t[1]); } } },
        { at: 7.0, fn: () => { for (const s of state.squads) if (s.alive) { const t = sites[(s.id + 4) % sites.length]; move(s, t[0], t[1]); } } },
      ];
    `,
    'stress-81x41-dense': `
      __setSeed(4001);
      reset();
      state = makeState(); state.phase = 'combat'; state.players = [0,1,2,3]; state.wave = 3;
      applyStageMap('stress-81x41');
      // 24 allied units (4 owners x 6 entities each)
      for (let owner = 0; owner < 4; owner++) {
        recruit(owner, 'regiment', 'vanguard', { position: { x: 3 + owner * 2, z: 6 + owner * 6 } });
        recruit(owner, 'regiment', 'knight', { position: { x: 4 + owner * 2, z: 10 + owner * 6 } });
        recruit(owner, 'hero', 'lancer', { position: { x: 5 + owner * 2, z: 14 + owner * 5 } });
        recruit(owner, 'lone', 'vanguard', { position: { x: 6 + owner * 2, z: 8 + owner * 6 } });
      }
      // 32 enemies across the eastern half and choke points
      for (let i = 0; i < 32; i++) {
        const ex = 40 + (i % 8) * 5;
        const ez = 3 + Math.floor(i / 8) * 9 + (i % 3);
        if (!blocked(ex, ez)) spawn({ kind: ['wisp','swift','brute'][i%3], position: { x: ex, z: ez }, side: 1 });
      }
      globalThis.__orders = [
        { at: 0.1, fn: () => { for (const s of state.squads) if (s.alive) move(s, 75, s.id % 3 === 0 ? 6 : s.id % 3 === 1 ? 20 : 34); } },
        { at: 3.0, fn: () => { for (const s of state.squads) if (s.alive) move(s, 75, 20); } },
        { at: 6.0, fn: () => { for (const s of state.squads) if (s.alive) move(s, 10, s.id % 2 ? 7 : 33); } },
        { at: 8.5, fn: () => { for (const s of state.squads) if (s.alive) move(s, 74, 20); } },
      ];
    `,
  };

  runInContext(setupCode[workloadId], ctx);
  runInContext(`__bench.reset();`, ctx);

  // Warm up JIT slightly on a disposable call? No — keep deterministic; run 200 ticks = 10 sim seconds.
  const dt = 0.05;
  const ticks = 200;
  const simSec = ticks * dt;
  const tickDurations = [];

  if (typeof global.gc === 'function') global.gc();
  const heapBefore = process.memoryUsage().heapUsed;

  runInContext(`globalThis.__orderIdx = 0;`, ctx);
  for (let i = 0; i < ticks; i++) {
    const t0 = performance.now();
    runInContext(`
      while (__orderIdx < __orders.length && state.time >= __orders[__orderIdx].at) {
        __orders[__orderIdx++].fn();
      }
      update(${dt}, ${dt});
    `, ctx);
    tickDurations.push(performance.now() - t0);
  }

  const heapAfter = process.memoryUsage().heapUsed;
  const heapDeltaKB = Math.round(((heapAfter - heapBefore) / 1024) * 10) / 10;

  const snap = runInContext(`
    const navTel = typeof getNavTelemetry === 'function' ? getNavTelemetry() : null;
    ({
      map: { id: activeMapId, W, H, tiles: W * H },
      entities: { squads: state.squads.length, aliveSquads: state.squads.filter(s=>s.alive&&!s.retired).length, enemies: state.enemies.length, defeated: state.defeated },
      simTime: Math.round(state.time * 1000) / 1000,
      pathRequests: __bench.pathRequests,
      pathDurations: __bench.pathDurations.slice(),
      repathCount: __bench.repathCount + (navTel ? navTel.controlledRepaths : 0),
      expandedNodes: navTel ? navTel.expandedNodes : __bench.expandedNodes,
      cacheHits: navTel ? navTel.cacheHits : 0,
      cacheMisses: navTel ? navTel.cacheMisses : __bench.pathRequests,
      occupancyQueries: navTel ? navTel.occupancyQueries : 0,
      occupancyQueryTotalMs: navTel ? navTel.occupancyQueryMs : 0,
      occupancyTickMs: navTel ? navTel.occupancyTickMs.slice() : [],
      packetBytes: JSON.stringify(packState()).length,
    });
  `, ctx);

  const pathStats = percentiles(snap.pathDurations);
  const tickStats = percentiles(tickDurations);
  const occTickStats = percentiles(snap.occupancyTickMs);

  return {
    config: configName,
    workload: workloadId,
    map: snap.map,
    entities: snap.entities,
    simSec,
    pathRequests: snap.pathRequests,
    pathRequestsPerSimSec: Math.round((snap.pathRequests / simSec) * 100) / 100,
    pathDurationMs: pathStats,
    expandedNodes: snap.expandedNodes,
    meanExpandedPerSearch: snap.cacheMisses > 0 ? Math.round((snap.expandedNodes / snap.cacheMisses) * 100) / 100 : 0,
    cacheHits: snap.cacheHits,
    cacheHitRatePct: snap.pathRequests > 0 ? Math.round((snap.cacheHits / snap.pathRequests) * 1000) / 10 : 0,
    repathsPerSimSec: Math.round((snap.repathCount / simSec) * 100) / 100,
    occupancyQueries: snap.occupancyQueries,
    occupancyQueryTotalMs: Math.round(snap.occupancyQueryTotalMs * 10000) / 10000,
    occupancyTickMs: occTickStats,
    simTickMs: tickStats,
    heapDeltaKB,
    packetBytes: snap.packetBytes,
  };
}

function runMovementTimings(configName) {
  const results = {};

  const timeScenario = (name, setupFn, checkFn, maxSec = 25) => {
    const { ctx, configure } = createSimHarness();
    configure(configName);
    runInContext(setupFn, ctx);
    const dt = 0.05;
    let elapsed = 0;
    let done = false;
    while (elapsed < maxSec) {
      runInContext(`update(${dt}, ${dt});`, ctx);
      elapsed = Math.round((elapsed + dt) * 1000) / 1000;
      if (runInContext(checkFn, ctx)) { done = true; break; }
    }
    const finalPos = runInContext(`({ x: Math.round(state.squads[0].x*100)/100, z: Math.round(state.squads[0].z*100)/100 })`, ctx);
    results[name] = { completed: done, seconds: done ? elapsed : null, finalPos };
  };

  // 1. Unobstructed regiment sprint (10 tiles on flat Training Ground)
  timeScenario('unobstructed_regiment_10tiles', `
    reset(); state = makeState(); state.training = true; state.phase = 'combat'; state.players = [0];
    recruit(0, 'regiment', 'vanguard', { position: { x: 2, z: 7 } });
    state.squads[1].retired = true;
    move(state.squads[0], 12, 7);
  `, `Math.hypot(state.squads[0].x - 12, state.squads[0].z - 7) < 0.08`);

  // 2. Regiment crossing stationary allied regiments in a 1-tile corridor (must push through with 60% penalty)
  timeScenario('allied_corridor_regiment', `
    reset(); state = makeState(); state.phase = 'combat'; state.players = [0]; state.queue = [{ at: 999, kind: 'wisp', side: 0 }];
    obstacles.clear();
    for (let x = 2; x <= 14; x++) { obstacles.add(x + ',6'); obstacles.add(x + ',8'); }
    if (typeof invalidateNavigationCache === 'function') invalidateNavigationCache();
    recruit(0, 'regiment', 'vanguard', { position: { x: 2, z: 7 } });
    state.squads[1].retired = true;
    recruit(0, 'hero', 'vanguard', { position: { x: 6, z: 7 } });
    recruit(0, 'hero', 'lancer', { position: { x: 9, z: 7 } });
    move(state.squads[0], 12, 7);
  `, `Math.hypot(state.squads[0].x - 12, state.squads[0].z - 7) < 0.08`, 30);

  // 3. Lone Hero crossing the exact same stationary allied corridor (only 20% penalty -> 80% speed)
  timeScenario('allied_corridor_lone_hero', `
    reset(); state = makeState(); state.phase = 'combat'; state.players = [0]; state.queue = [{ at: 999, kind: 'wisp', side: 0 }];
    obstacles.clear();
    for (let x = 2; x <= 14; x++) { obstacles.add(x + ',6'); obstacles.add(x + ',8'); }
    if (typeof invalidateNavigationCache === 'function') invalidateNavigationCache();
    recruit(0, 'lone', 'vanguard', { position: { x: 2, z: 7 } });
    recruit(0, 'hero', 'vanguard', { position: { x: 6, z: 7 } });
    recruit(0, 'hero', 'lancer', { position: { x: 9, z: 7 } });
    move(state.squads[0], 12, 7);
  `, `Math.hypot(state.squads[0].x - 12, state.squads[0].z - 7) < 0.08`, 30);

  // 4. Open-field allied obstacle avoidance (Regiment prefers unobstructed detour around stationary ally)
  timeScenario('allied_open_detour_regiment', `
    reset(); state = makeState(); state.training = true; state.phase = 'combat'; state.players = [0];
    recruit(0, 'regiment', 'vanguard', { position: { x: 2, z: 7 } });
    state.squads[1].retired = true;
    recruit(0, 'hero', 'vanguard', { position: { x: 7, z: 7 } });
    move(state.squads[0], 12, 7);
  `, `Math.hypot(state.squads[0].x - 12, state.squads[0].z - 7) < 0.08`, 25);

  // 5. Shared destination (6 allied armies moving to one target)
  {
    const { ctx, configure } = createSimHarness();
    configure(configName);
    runInContext(`
      reset(); state = makeState(); state.training = true; state.phase = 'combat'; state.players = [0];
      const starts = [[2,3],[2,7],[2,11],[16,3],[16,7],[16,11]];
      for (const [x, z] of starts) recruit(0, 'hero', 'vanguard', { position: { x, z } });
      for (const s of state.squads) move(s, 9, 7);
    `, ctx);
    let elapsed = 0, done = false;
    while (elapsed < 25) {
      runInContext(`update(0.05, 0.05);`, ctx);
      elapsed = Math.round((elapsed + 0.05) * 1000) / 1000;
      if (runInContext(`state.squads.every(s => Math.hypot(s.x - 9, s.z - 7) < 0.25)`, ctx)) { done = true; break; }
    }
    results.shared_destination_6armies = { completed: done, seconds: done ? elapsed : null };
  }

  return results;
}

function runMultiplayerReconciliation(configName) {
  const host = createSimHarness({ mode: 'host', slot: 0 });
  const guest = createSimHarness({ mode: 'guest', slot: 1 });
  host.configure(configName);
  guest.configure(configName);

  runInContext(`
    __setSeed(5001);
    reset();
    net.mode = 'host'; net.slot = 0;
    state = makeState(); state.phase = 'combat'; state.players = [0, 1]; state.wave = 1;
    restoreDefaultStageMap();
    // Host stationary blockers + guest moving army crossing them
    recruit(0, 'regiment', 'vanguard', { position: { x: 7, z: 7 } });
    recruit(0, 'hero', 'lancer', { position: { x: 9, z: 7 } });
    recruit(1, 'regiment', 'vanguard', { position: { x: 4, z: 7 } });
    recruit(1, 'lone', 'vanguard', { position: { x: 4, z: 9 } });
    spawn({ kind: 'wisp', position: { x: 14, z: 7 }, side: 1 });
  `, host.ctx);

  runInContext(`
    reset();
    net.mode = 'guest'; net.slot = 1; net.hostPeer = 'host-peer';
    net.navigationVersion = 2; net.manualTargetSupported = true; net.tacticalSupported = true;
    restoreDefaultStageMap();
  `, guest.ctx);

  // Sync initial snapshot
  const initJson = runInContext(`JSON.stringify(packState())`, host.ctx);
  runInContext(`useGuestState(JSON.parse(${JSON.stringify(initJson)}))`, guest.ctx);

  // Guest issues movement order for squad 3 (guest's regiment alpha) across host's stationary formations
  const guestSquadId = runInContext(`state.squads.find(s => s.owner === 1 && s.archetype === 'regiment').id`, host.ctx);
  const guestLoneId = runInContext(`state.squads.find(s => s.owner === 1 && s.archetype === 'lone').id`, host.ctx);

  // Simulate realistic 100ms command latency & 250ms snapshot interval over 6s of congested traversal
  const corrections = [];
  const packetSizes = [];
  let reconciliations = 0;
  const dt = 0.05;
  let nextSnapAt = 0.25;
  let cmdIssuedAt = 0.1;
  let hostCmdDeliveredAt = 0.2;
  let cmdSent = false, cmdDelivered = false;

  for (let tick = 0; tick < 120; tick++) {
    const t = Math.round((tick + 1) * dt * 1000) / 1000;
    if (!cmdSent && t >= cmdIssuedAt) {
      cmdSent = true;
      runInContext(`predictGuestOrder(${guestSquadId}, { type: 'move', x: 12, z: 7 }, 1);`, guest.ctx);
      runInContext(`predictGuestOrder(${guestLoneId}, { type: 'move', x: 12, z: 9 }, 2);`, guest.ctx);
    }
    if (cmdSent && !cmdDelivered && t >= hostCmdDeliveredAt) {
      cmdDelivered = true;
      runInContext(`
        applyAction(${guestSquadId}, { type: 'move', x: 12, z: 7 }, 1);
        state.squads[${guestSquadId}].lastMoveSeq = 1;
        applyAction(${guestLoneId}, { type: 'move', x: 12, z: 9 }, 1);
        state.squads[${guestLoneId}].lastMoveSeq = 2;
      `, host.ctx);
    }
    runInContext(`update(${dt}, ${dt});`, host.ctx);
    runInContext(`updateGuestPresentation(${dt});`, guest.ctx);

    if (t >= nextSnapAt - 1e-9) {
      nextSnapAt += 0.25;
      const beforePos = runInContext(`
        [state.squads[${guestSquadId}], state.squads[${guestLoneId}]].map(s => ({ id: s.id, x: s.x, z: s.z }))
      `, guest.ctx);
      const packetStr = runInContext(`JSON.stringify(packState())`, host.ctx);
      packetSizes.push(packetStr.length);
      const hostPos = runInContext(`
        [state.squads[${guestSquadId}], state.squads[${guestLoneId}]].map(s => ({ id: s.id, x: s.x, z: s.z }))
      `, host.ctx);
      runInContext(`useGuestState(JSON.parse(${JSON.stringify(packetStr)}))`, guest.ctx);
      for (let k = 0; k < beforePos.length; k++) {
        const d = Math.hypot(hostPos[k].x - beforePos[k].x, hostPos[k].z - beforePos[k].z);
        corrections.push(d);
        if (d > 0.05) reconciliations++;
      }
    }
  }

  return {
    config: configName,
    snapshots: packetSizes.length,
    packetBytes: percentiles(packetSizes),
    reconciliationSamples: corrections.length,
    reconciliationsOver005: reconciliations,
    correctionDistanceTiles: percentiles(corrections),
  };
}

// -------- CLI Entrypoint --------
const args = process.argv.slice(2);
const baselineOnly = args.includes('--baseline-only');
const jsonIdx = args.indexOf('--json');
const jsonOut = jsonIdx >= 0 ? args[jsonIdx + 1] : null;

const probe = createSimHarness();
const configs = baselineOnly || !probe.hasNav01 ? ['A'] : ['A', 'B', 'C'];
const workloads = [
  'outpost-07-solo',
  'outpost-07-4p',
  'ta-41x21-solo',
  'ta-41x21-4p',
  'sc-55x25-solo',
  'sc-55x25-4p',
  'stress-81x41-dense',
];

const report = {
  generatedUtc: new Date().toISOString(),
  nodeVersion: process.version,
  configsEvaluated: configs,
  workloads: [],
  movementTimings: {},
  multiplayerReconciliation: {},
};

for (const cfg of configs) {
  for (const wl of workloads) {
    report.workloads.push(runWorkload(cfg, wl));
  }
  report.movementTimings[cfg] = runMovementTimings(cfg);
  report.multiplayerReconciliation[cfg] = runMultiplayerReconciliation(cfg);
}

// Print compact summary table
console.log('\n=== NAV-01 Benchmark Summary ===');
console.log('Workload                 | Cfg | Req/s  | Path med/p95 (ms) | Nodes/srch | Cache% | OccTick p95 | SimTick med/p95 (ms) | Heap ΔKB | Pkt B');
console.log('-------------------------+-----+--------+-------------------+------------+--------+-------------+----------------------+----------+------');
for (const r of report.workloads) {
  const row = [
    r.workload.padEnd(24),
    r.config.padEnd(3),
    String(r.pathRequestsPerSimSec).padStart(6),
    `${r.pathDurationMs.median.toFixed(3)}/${r.pathDurationMs.p95.toFixed(3)}`.padStart(17),
    String(r.meanExpandedPerSearch).padStart(10),
    `${r.cacheHitRatePct}%`.padStart(6),
    `${r.occupancyTickMs.p95.toFixed(3)}ms`.padStart(11),
    `${r.simTickMs.median.toFixed(3)}/${r.simTickMs.p95.toFixed(3)}`.padStart(20),
    String(r.heapDeltaKB).padStart(8),
    String(r.packetBytes).padStart(5),
  ].join(' | ');
  console.log(row);
}

console.log('\n=== Movement Completion Times (sec) ===');
console.log(JSON.stringify(report.movementTimings, null, 2));

console.log('\n=== Multiplayer Reconciliation (Guest Congestion) ===');
console.log(JSON.stringify(report.multiplayerReconciliation, null, 2));

if (jsonOut) {
  mkdirSync(dirname(join(root, jsonOut)), { recursive: true });
  writeFileSync(join(root, jsonOut), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(`\nSaved JSON report to ${jsonOut}`);
}
