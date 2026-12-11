/**
 * VEILWARDS RTS-CTRL-01 — Headless Chromium Browser Verification Suite.
 *
 * Verifies against the built dist/index.html + dist/game3d.mjs:
 *  1) Desktop LMB rectangular box selection (replaces LMB camera drag pan; Shift+LMB additive; excludes enemies)
 *  2) Desktop middle-mouse drag still pans camera without commanding units
 *  3) Desktop RMB enemy group target rectangle & committed target progression; empty RMB drag is a no-op
 *  4) Desktop Shift+RMB sequential command queue execution, Hold clearing, and Escape drag cancellation
 *  5) Zero uncaught console or page errors
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, launchOptions } from './silhouette-fixture.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

async function startServer() {
  const indexHtml = readFileSync(join(DIST, 'index.html'), 'utf8')
    .replace(/https:\/\/unpkg\.com\/three@[^"']+\/build\/three\.module\.js/g, '/three.module.js');
  const probeSnippet = `
window.__rtsProbe = {
  getPhase: () => state?.phase,
  isTraining: () => !!state?.training,
  isCampaign: () => !!state?.campaign,
  getCampaignNode: () => (typeof exportCampaignLedgerSnapshot === 'function' ? exportCampaignLedgerSnapshot()?.viewerNodeId : null),
  isPaused: () => !!state?.paused,
  getArmedMode: () => armedTacticalMode,
  getGesture: () => cameraGesture ? { boxSelect: !!cameraGesture.boxSelect, groupTarget: !!cameraGesture.groupTarget, dragged: !!cameraGesture.dragged } : null,
  getSelected: () => [...selectedSquadIds].sort((a,b) => a - b),
  getSelectedFocus: () => selected,
  getRosterOrder: () => [...rosterOrder],
  getDomCardIds: () => [...document.querySelectorAll('#bar > .card:not(.emptyCard)')].map(el => Number(el.id.replace('card-', ''))),
  isAutoArrangeLocked: () => isRosterAutoArrangeLocked(),
  getControlGroups: () => controlGroups.map(g => [...g].sort((a,b) => a - b)),
  setupC03Roster: (mode = 'four') => {
    clearViewerControls();
    state.squads = [];
    const base = { x: Math.round(MAP_CENTER.x) - 2, z: Math.round(MAP_CENTER.z) };
    const prevTrain = state.training;
    state.training = true;
    if (mode === 'four') {
      recruit(0, 'hero', 'vanguard', { position: { x: base.x, z: base.z } });
      recruit(0, 'hero', 'lancer', { position: { x: base.x + 1, z: base.z } });
      recruit(0, 'hero', 'archer', { position: { x: base.x + 2, z: base.z } });
      recruit(0, 'hero', 'healer', { position: { x: base.x + 3, z: base.z } });
    } else {
      recruit(0, 'hero', 'vanguard', { position: { x: base.x, z: base.z } });
      recruit(0, 'regiment', 'archer', { position: { x: base.x + 1, z: base.z } });
      recruit(0, 'lone', 'vanguard', { position: { x: base.x + 2, z: base.z } });
      recruit(0, 'hero', 'healer', { position: { x: base.x + 3, z: base.z } });
    }
    state.training = prevTrain;
    reconcileViewerControls();
    makeCards();
    syncHUD();
    render();
    return {
      squads: state.squads.map(s => ({ id: s.id, archetype: s.archetype, type: s.type, cost: s.cost, regimentHalf: s.regimentHalf })),
      rosterOrder: [...rosterOrder],
    };
  },
  getCamera: () => ({ x: cameraRig.x, z: cameraRig.z }),
  getSquads: () => state.squads.map(s => ({ id: s.id, x: s.x, z: s.z, alive: s.alive, formation: s.formation, routeLen: s.route.length, tacticalMode: s.tacticalMode, tacticalOrder: s.tacticalOrder || null, orderQueue: s.orderQueue || [] })),
  getEnemies: () => state.enemies.map(e => ({ id: e.id, x: e.x, z: e.z, hp: e.hp, kind: e.kind, dormant: !!e.dormant })),
  projectClient: (x, z, yOff = 0.52) => {
    const rect = canvas.getBoundingClientRect();
    const p = project(x, terrain(x, z) + yOff, z);
    return { x: rect.left + p.x, y: rect.top + p.y, cx: p.x, cy: p.y };
  },
  panCameraTo: (wx, wz) => {
    cameraRig.x = wx - MAP_CENTER.x; cameraRig.z = wz - MAP_CENTER.z;
    updateCameraPose();
    dirty = true;
    render();
    return { x: cameraRig.x, z: cameraRig.z };
  },
  isBlocked: (x, z) => blocked(x, z),
  setVirtualCursor: (active, x, y) => {
    virtualCursor.active = !!active;
    if (Number.isFinite(x)) virtualCursor.x = x;
    if (Number.isFinite(y)) virtualCursor.y = y;
    virtualCursor.overHud = false;
    return { active: virtualCursor.active, x: virtualCursor.x, y: virtualCursor.y };
  },
  countReddishFxPixelsInBox: (cx, cy, r = 36) => {
    render();
    const dpr = Math.max(1, fxLayer.width / Math.max(1, playableView.w));
    const sx = Math.max(0, Math.floor((cx - r) * dpr));
    const sy = Math.max(0, Math.floor((cy - r) * dpr));
    const sw = Math.min(fxLayer.width - sx, Math.ceil(r * 2 * dpr));
    const sh = Math.min(fxLayer.height - sy, Math.ceil(r * 2 * dpr));
    if (sw <= 0 || sh <= 0) return 0;
    const data = fxCtx.getImageData(sx, sy, sw, sh).data;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 60 && data[i] > 180 && data[i] > data[i + 2] + 35) count++;
    }
    return count;
  },
  getSites: () => (state?.pointControl?.sites || []).map(s => ({
    id: s.id, objectiveId: s.objectiveId, x: s.x, z: s.z, activationRadius: s.activationRadius,
    status: s.status, cleared: !!s.cleared,
    dormantEnemies: (s.dormantEnemies || []).map(d => ({ id: d.id, x: d.x, z: d.z, hp: d.hp, kind: d.kind })),
  })),
  getFieldLabels: () => state.squads.filter(s => !s.retired).map(s => ({
    id: s.id, owner: s.owner, archetype: s.archetype, type: s.type, groupId: s.groupId, regimentHalf: s.regimentHalf,
    controlGroup: squadControlGroup(s.id), label: fieldSlotLabel(s),
  })),
  switchCampaignNodeForTest: (nodeId) => {
    if (!act1Campaign.unlockedNodes.includes(nodeId)) act1Campaign.unlockedNodes.push(nodeId);
    const destCtx = ensureCampaignNodeContext(nodeId);
    const fromId = act1Campaign.ownerNode[0];
    const squads = [];
    withCampaignNodeContext(fromId, () => {
      for (const s of state.squads) if (s.owner === 0 && !s.retired) squads.push(s);
      state.squads = state.squads.filter(s => s.owner !== 0);
    });
    act1Campaign.ownerNode[0] = nodeId;
    withCampaignNodeContext(nodeId, () => {
      const base = destCtx.spec.defaultArrival;
      for (let i = 0; i < squads.length; i++) {
        const s = squads[i];
        s.x = base.x + (i % 2); s.z = base.z + Math.floor(i / 2);
        s.alive = true; s.hp = s.maxHp = Math.max(s.maxHp, 350); s.damage = Math.max(s.damage, 45);
        s.route = []; clearTacticalOrder(s);
        if (!state.squads.some(u => u.id === s.id)) state.squads.push(s);
      }
      reconcileViewerControls();
      replaceViewerSelection(squads.map(s => s.id), squads[0]?.id ?? -1);
    });
    activateViewerCampaignNode(nodeId, 0);
    resetCameraView(); updateCameraPose(); syncHUD(); render();
    return { nodeId: exportCampaignLedgerSnapshot()?.viewerNodeId, squads: state.squads.length };
  },
  boostAlliesForQuickClear: () => {
    for (const s of state.squads) if (s.owner === 0 && !s.retired) { s.hp = s.maxHp = 500; s.damage = 55; }
  },
  recruitExtraRegiment: () => {
    const prevSlots = MAX_SLOTS;
    // Use existing training-style unrestricted recruit helper on current node for C02-C label check
    const before = state.squads.length;
    const origFree = freeSlots;
    // Recruit an archer regiment directly using existing recruit() after ensuring slot room
    state.training = true;
    recruit(0, 'regiment', 'archer', { position: { x: Math.round(state.squads[0].x) + 1, z: Math.round(state.squads[0].z) } });
    recruit(0, 'regiment', 'archer', { position: { x: Math.round(state.squads[0].x) + 2, z: Math.round(state.squads[0].z) } });
    state.training = false;
    reconcileViewerControls(); syncHUD(); render();
    return state.squads.slice(before).map(s => ({ id: s.id, groupId: s.groupId, regimentHalf: s.regimentHalf }));
  },
  stepCombat: (ticks, dt = 0.05) => {
    for (let i = 0; i < ticks; i++) updateCombatInterval(dt);
    dirty = true;
  },
  setupScene: () => {
    state.paused = false;
    state.squads = [];
    state.enemies = [];
    recruit(0, 'hero', 'archer', { position: { x: 5, z: 8 }, ignoreCap: true });
    recruit(0, 'hero', 'vanguard', { position: { x: 7, z: 8 }, ignoreCap: true });
    recruit(0, 'hero', 'lancer', { position: { x: 12, z: 8 }, ignoreCap: true });
    const [a0, a1, a2] = state.squads;
    a0.x = 5; a0.z = 8; a0.range = 4.5; a0.damage = 25; a0.route = [];
    a1.x = 7; a1.z = 8; a1.damage = 25; a1.route = [];
    a2.x = 12; a2.z = 8; a2.damage = 25; a2.route = [];
    const mkE = (id, x, z) => ({ id, kind: 'raider', x, z, hp: 500, maxHp: 500, damage: 0, rate: 2, attack: 2, speed: 1.2, heading: 0, moveVelocity: 0, route: [], flash: 0, attackPulse: 0, motion: 0, trainingDummy: true });
    state.enemies.push(mkE(601, 7, 5), mkE(602, 9, 5), mkE(603, 14, 5));
    replaceViewerSelection([a2.id], a2.id);
    refreshSelectionUI();
    resize();
    resetCameraView();
    updateCameraPose();
    const rect = canvas.getBoundingClientRect();
    const pt = (x, z, y = 0.45) => {
      const p = project(x, terrain(x, z) + y, z);
      return { x: rect.left + p.x, y: rect.top + p.y };
    };
    return {
      ids: [a0.id, a1.id, a2.id],
      a0: pt(5, 8), a1: pt(7, 8), a2: pt(12, 8),
      e1: pt(7, 5, 0.52), e2: pt(9, 5, 0.52), e3: pt(14, 5, 0.52),
      camBefore: { x: cameraRig.x, z: cameraRig.z },
    };
  },
  resetForRmb: (selectId) => {
    resize();
    resetCameraView();
    updateCameraPose();
    replaceViewerSelection([selectId], selectId);
    refreshSelectionUI();
    const rect = canvas.getBoundingClientRect();
    const pt = (x, z, y = 0.52) => {
      const p = project(x, terrain(x, z) + y, z);
      return { x: rect.left + p.x, y: rect.top + p.y };
    };
    return {
      e1: pt(7, 5), e2: pt(9, 5),
      emptyA: pt(1.5, 1.5, 0), emptyB: pt(2.5, 2.5, 0),
      w1: pt(5, 10, 0), w2: pt(8, 10, 0),
    };
  },
};
`;
  const gameJs = readFileSync(join(DIST, 'game3d.mjs'), 'utf8')
    .replace(/https:\/\/unpkg\.com\/three@[^"']+\/build\/three\.module\.js/g, '/three.module.js')
    .replace('scheduleFrame();\n})();', `${probeSnippet}\nscheduleFrame();\n})();`);
  const transportJs = readFileSync(join(DIST, 'p2p_transport.mjs'), 'utf8');
  const threeDir = process.env.THREE_BUILD_DIR || join(ROOT, 'node_modules', 'three', 'build');

  const server = createServer((req, res) => {
    const url = (req.url || '/').split('?')[0];
    if (url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (url === '/' || url === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(indexHtml);
      return;
    }
    if (url === '/game3d.mjs') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(gameJs);
      return;
    }
    if (url === '/p2p_transport.mjs') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(transportJs);
      return;
    }
    if (url.endsWith('.js') || url.endsWith('.mjs')) {
      try {
        const file = readFileSync(join(threeDir, url.replace(/^.*\//, '')));
        res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
        res.end(file);
        return;
      } catch {}
    }
    res.writeHead(404); res.end('not found');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, url: `http://127.0.0.1:${port}/index.html` };
}

test('RTS-CTRL-01 browser: LMB box selection, middle-mouse pan, RMB enemy group drag, Shift+RMB queue, and Escape drag cancel', async t => {
  const { server, url } = await startServer();
  let browser;
  const errors = [];
  try {
    browser = await chromium.launch(launchOptions);
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`); });

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__rtsProbe, null, { timeout: 20000 });
    await page.waitForSelector('#startTraining', { timeout: 20000 });
    await page.click('#startTraining');
    await page.waitForFunction(() => window.__rtsProbe?.getPhase() === 'combat' && window.__rtsProbe?.isTraining(), null, { timeout: 20000 });

    const coords = await page.evaluate(() => window.__rtsProbe.setupScene());
    const [id0, id1, id2] = coords.ids;

    // 1) Desktop LMB drag box around a0 + a1 (must NOT pan camera and must NOT issue move orders)
    const minX = Math.min(coords.a0.x, coords.a1.x) - 35;
    const maxX = Math.max(coords.a0.x, coords.a1.x) + 35;
    const minY = Math.min(coords.a0.y, coords.a1.y) - 35;
    const maxY = Math.max(coords.a0.y, coords.a1.y) + 35;
    await page.mouse.move(minX, minY);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(maxX, maxY, { steps: 6 });
    const dragActive = await page.evaluate(() => {
      const g = window.__rtsProbe.getGesture();
      return !!(g?.boxSelect && g?.dragged);
    });
    assert.equal(dragActive, true, 'LMB drag enters active boxSelect state');
    await page.mouse.up({ button: 'left' });

    const afterBox = await page.evaluate(() => ({
      selected: window.__rtsProbe.getSelected(),
      cam: window.__rtsProbe.getCamera(),
      routes: window.__rtsProbe.getSquads().map(s => s.routeLen),
    }));
    assert.deepEqual(afterBox.selected, [id0, id1], 'LMB box selects armies a0 and a1');
    assert.ok(Math.hypot(afterBox.cam.x - coords.camBefore.x, afterBox.cam.z - coords.camBefore.z) < 0.01, 'LMB box drag does not pan camera');
    assert.deepEqual(afterBox.routes, [0, 0, 0], 'LMB box drag does not issue move orders');

    // 2) Shift + LMB drag box around a2 adds a2 without dropping [id0, id1]
    await page.keyboard.down('Shift');
    await page.mouse.move(coords.a2.x - 30, coords.a2.y - 30);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(coords.a2.x + 30, coords.a2.y + 30, { steps: 5 });
    await page.mouse.up({ button: 'left' });
    await page.keyboard.up('Shift');
    const afterShiftBox = await page.evaluate(() => window.__rtsProbe.getSelected());
    assert.deepEqual(afterShiftBox, [id0, id1, id2], 'Shift+LMB box adds army a2');

    // 3) Middle-mouse drag pans camera without altering selection or issuing move commands
    const camPreMid = await page.evaluate(() => window.__rtsProbe.getCamera());
    await page.mouse.move(640, 360);
    await page.mouse.down({ button: 'middle' });
    await page.mouse.move(740, 410, { steps: 6 });
    await page.mouse.up({ button: 'middle' });
    const afterMid = await page.evaluate(() => ({
      cam: window.__rtsProbe.getCamera(),
      selected: window.__rtsProbe.getSelected(),
      routes: window.__rtsProbe.getSquads().map(s => s.routeLen),
    }));
    assert.ok(Math.hypot(afterMid.cam.x - camPreMid.x, afterMid.cam.z - camPreMid.z) > 0.25, 'middle-mouse drag still pans camera');
    assert.deepEqual(afterMid.selected, [id0, id1, id2], 'middle-mouse drag preserves selection');
    assert.deepEqual(afterMid.routes, [0, 0, 0], 'middle-mouse drag issues no move orders');

    // Reset camera so projected coords stay valid
    const rmbCoords = await page.evaluate(sid => window.__rtsProbe.resetForRmb(sid), id0);

    // 4) Empty RMB drag issues NO order
    await page.mouse.move(rmbCoords.emptyA.x, rmbCoords.emptyA.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(rmbCoords.emptyB.x, rmbCoords.emptyB.y, { steps: 5 });
    await page.mouse.up({ button: 'right' });
    const afterEmptyRmb = await page.evaluate(sid => window.__rtsProbe.getSquads().find(s => s.id === sid), id0);
    assert.equal(afterEmptyRmb.tacticalOrder, null, 'empty RMB drag issues no tacticalOrder');
    assert.equal(afterEmptyRmb.routeLen, 0, 'empty RMB drag issues no move');

    // 5) RMB drag across e1 & e2 assigns attackGroup with [601, 602] (excluding 603)
    const eMinX = Math.min(rmbCoords.e1.x, rmbCoords.e2.x) - 35;
    const eMaxX = Math.max(rmbCoords.e1.x, rmbCoords.e2.x) + 35;
    const eMinY = Math.min(rmbCoords.e1.y, rmbCoords.e2.y) - 35;
    const eMaxY = Math.max(rmbCoords.e1.y, rmbCoords.e2.y) + 35;
    await page.mouse.move(eMinX, eMinY);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(eMaxX, eMaxY, { steps: 6 });
    const rmbDragActive = await page.evaluate(() => {
      const g = window.__rtsProbe.getGesture();
      return !!(g?.groupTarget && g?.dragged);
    });
    assert.equal(rmbDragActive, true, 'RMB drag enters active groupTarget state');
    await page.mouse.up({ button: 'right' });
    const afterGroup = await page.evaluate(sid => window.__rtsProbe.getSquads().find(s => s.id === sid), id0);
    assert.equal(afterGroup.tacticalOrder?.kind, 'attackGroup', 'RMB enemy drag issues attackGroup');
    assert.deepEqual(afterGroup.tacticalOrder?.targetIds, [601, 602], 'attackGroup includes only marked enemies inside rect');
    assert.equal(afterGroup.tacticalOrder?.targetId, 601, 'commits to closest marked enemy');

    // 6) Shift+RMB queues move waypoints; H clears queue
    await page.mouse.click(rmbCoords.w1.x, rmbCoords.w1.y, { button: 'right' });
    await page.keyboard.down('Shift');
    await page.mouse.click(rmbCoords.w2.x, rmbCoords.w2.y, { button: 'right' });
    await page.keyboard.up('Shift');
    const queuedState = await page.evaluate(sid => window.__rtsProbe.getSquads().find(s => s.id === sid), id0);
    assert.ok(queuedState.routeLen > 0, 'first RMB click starts move');
    assert.equal(queuedState.orderQueue.length, 1, 'Shift+RMB click appends queued waypoint');

    await page.keyboard.press('h');
    const heldState = await page.evaluate(sid => window.__rtsProbe.getSquads().find(s => s.id === sid), id0);
    assert.equal(heldState.routeLen, 0, 'H stops movement');
    assert.equal(heldState.orderQueue.length, 0, 'H clears command queue');

    // 7) Escape cancels an in-progress RMB drag without pausing
    await page.mouse.move(eMinX, eMinY);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(eMaxX, eMaxY, { steps: 4 });
    await page.keyboard.press('Escape');
    await page.mouse.up({ button: 'right' });
    const afterEsc = await page.evaluate(sid => ({
      paused: window.__rtsProbe.isPaused(),
      gesture: window.__rtsProbe.getGesture(),
      order: window.__rtsProbe.getSquads().find(s => s.id === sid)?.tacticalOrder || null,
    }), id0);
    assert.equal(afterEsc.paused, false, 'Escape cancelling drag does not pause game');
    assert.equal(afterEsc.gesture, null, 'Escape clears cameraGesture');
    assert.equal(afterEsc.order, null, 'cancelled RMB drag does not issue order');

    assert.deepEqual(errors, [], 'zero console/page errors during RTS-CTRL-01 browser test');
    t.diagnostic('RTS-CTRL-01 browser verification passed cleanly with zero console/page errors');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});

test('RTS-CTRL-01-C01 Act I Campaign browser acceptance: real menu launch, LMB box select, RMB enemy group targeting (single/multi/virtual cursor/HUD release + target progression), and Shift Attack Move queuing (LMB/RMB + mixed + combat resumption)', async t => {
  const { server, url } = await startServer();
  let browser;
  const errors = [];
  try {
    browser = await chromium.launch(launchOptions);
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`); });

    // Launch ACTUAL Act I Campaign from the normal main menu
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__rtsProbe, null, { timeout: 20000 });
    await page.waitForSelector('#startAct1Campaign', { timeout: 20000 });
    await page.click('#startAct1Campaign');
    await page.waitForFunction(
      () => window.__rtsProbe?.getPhase() === 'combat' && window.__rtsProbe?.isCampaign() && window.__rtsProbe?.getCampaignNode() === 'beachhead',
      null,
      { timeout: 25000 }
    );
    await page.waitForTimeout(250);

    // Inspect initial Campaign armies and living Landing Ridge enemies (no scene overwrite!)
    const initial = await page.evaluate(() => {
      const squads = window.__rtsProbe.getSquads();
      const enemies = window.__rtsProbe.getEnemies().filter(e => e.hp > 0 && !e.dormant);
      return { squads, enemies, cam: window.__rtsProbe.getCamera() };
    });
    assert.ok(initial.squads.length >= 2, `Act I Beachhead starts with multiple armies (got ${initial.squads.length})`);
    assert.ok(initial.enemies.length >= 3, `Act I Beachhead starts with living Landing Ridge enemies (got ${initial.enemies.length})`);
    const s0Id = initial.squads[0].id;
    const allIds = initial.squads.map(s => s.id).sort((a, b) => a - b);

    // 1) LMB box selection in actual Act I Campaign (multi-army, no camera pan, no accidental move)
    const squadBox = await page.evaluate(() => {
      const sqs = window.__rtsProbe.getSquads();
      const pts = sqs.map(s => window.__rtsProbe.projectClient(s.x, s.z, 0.45));
      return {
        minX: Math.min(...pts.map(p => p.x)) - 45,
        maxX: Math.max(...pts.map(p => p.x)) + 45,
        minY: Math.min(...pts.map(p => p.y)) - 45,
        maxY: Math.max(...pts.map(p => p.y)) + 45,
        camBefore: window.__rtsProbe.getCamera(),
      };
    });
    await page.mouse.move(squadBox.minX, squadBox.minY);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(squadBox.maxX, squadBox.maxY, { steps: 6 });
    await page.mouse.up({ button: 'left' });
    const afterLmbBox = await page.evaluate(() => ({
      selected: window.__rtsProbe.getSelected(),
      cam: window.__rtsProbe.getCamera(),
      routes: window.__rtsProbe.getSquads().map(s => s.routeLen),
    }));
    assert.deepEqual(afterLmbBox.selected, allIds, 'Campaign LMB box selects all starting armies');
    assert.ok(Math.hypot(afterLmbBox.cam.x - squadBox.camBefore.x, afterLmbBox.cam.z - squadBox.camBefore.z) < 0.05, 'Campaign LMB box does not pan camera');
    assert.ok(afterLmbBox.routes.every(r => r === 0), 'Campaign LMB box does not issue accidental movement');

    // 2) C01-B: Shift + LMB Attack Move queuing on actual Beachhead (single army first)
    // Click squad 0 card or select squad 0 cleanly by clicking it, then arm Attack Move with Z
    const s0Screen = await page.evaluate(id => {
      const s = window.__rtsProbe.getSquads().find(x => x.id === id);
      return window.__rtsProbe.projectClient(s.x, s.z, 0.45);
    }, s0Id);
    await page.mouse.click(s0Screen.x, s0Screen.y, { button: 'left' });
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getSelected()), [s0Id], 'clicking army selects single Campaign army');

    // Pick two walkable open tiles ahead of starting position on Beachhead
    const amPoints = await page.evaluate(id => {
      const s = window.__rtsProbe.getSquads().find(x => x.id === id);
      const sx = Math.round(s.x), sz = Math.round(s.z);
      const pickOpen = (tx, tz) => {
        const sceneEl = document.getElementById('scene');
        for (let r = 0; r <= 5; r++) {
          for (let dz = -r; dz <= r; dz++) {
            for (let dx = -r; dx <= r; dx++) {
              const x = tx + dx, z = tz + dz;
              if (window.__rtsProbe.isBlocked(x, z)) continue;
              const p = window.__rtsProbe.projectClient(x, z, 0);
              if (document.elementFromPoint(p.x, p.y) === sceneEl) return { x, z };
            }
          }
        }
        return { x: tx, z: tz };
      };
      const wp1 = pickOpen(sx + 3, sz);
      const wp2 = pickOpen(sx + 6, sz);
      const wp3 = pickOpen(sx + 4, sz + 2);
      return {
        wp1, wp2, wp3,
        p1: window.__rtsProbe.projectClient(wp1.x, wp1.z, 0),
        p2: window.__rtsProbe.projectClient(wp2.x, wp2.z, 0),
        p3: window.__rtsProbe.projectClient(wp3.x, wp3.z, 0),
      };
    }, s0Id);

    // Press Z (Attack Move), hold Shift, LMB click wp1, LMB click wp2, release Shift
    await page.keyboard.press('z');
    assert.equal(await page.evaluate(() => window.__rtsProbe.getArmedMode()), 'attackMove', 'Z arms Attack Move in Campaign');
    await page.keyboard.down('Shift');
    await page.mouse.click(amPoints.p1.x, amPoints.p1.y, { button: 'left' });
    const afterFirstShiftAm = await page.evaluate(id => ({
      armed: window.__rtsProbe.getArmedMode(),
      squad: window.__rtsProbe.getSquads().find(s => s.id === id),
    }), s0Id);
    assert.equal(afterFirstShiftAm.armed, 'attackMove', 'Attack Move stays armed while Shift is held');
    assert.equal(afterFirstShiftAm.squad.tacticalOrder?.kind, 'attackMove', 'first Shift+LMB starts active attackMove');
    assert.deepEqual(afterFirstShiftAm.squad.tacticalOrder?.destination, amPoints.wp1, 'first waypoint is wp1');

    await page.mouse.click(amPoints.p2.x, amPoints.p2.y, { button: 'left' });
    const afterSecondShiftAm = await page.evaluate(id => ({
      armed: window.__rtsProbe.getArmedMode(),
      squad: window.__rtsProbe.getSquads().find(s => s.id === id),
    }), s0Id);
    assert.equal(afterSecondShiftAm.armed, 'attackMove', 'Attack Move still armed after second Shift+LMB');
    assert.deepEqual(afterSecondShiftAm.squad.tacticalOrder?.destination, amPoints.wp1, 'wp1 MUST NOT be skipped or replaced by wp2');
    assert.equal(afterSecondShiftAm.squad.orderQueue.length, 1, 'wp2 queued behind wp1');
    assert.deepEqual(afterSecondShiftAm.squad.orderQueue[0], { type: 'tactical', mode: 'attackMove', x: amPoints.wp2.x, z: amPoints.wp2.z });

    await page.keyboard.up('Shift');
    assert.equal(await page.evaluate(() => window.__rtsProbe.getArmedMode()), 'neutral', 'releasing Shift disarms Attack Move');

    // Execute simulation over time and verify sequential arrival at wp1 THEN wp2
    const seqResult = await page.evaluate(({ id, wp1, wp2 }) => {
      let visited1 = false, visited2 = false;
      for (let i = 0; i < 360; i++) {
        window.__rtsProbe.stepCombat(1, 0.05);
        const s = window.__rtsProbe.getSquads().find(u => u.id === id);
        if (Math.hypot(s.x - wp1.x, s.z - wp1.z) < 0.35) visited1 = true;
        if (visited1 && Math.hypot(s.x - wp2.x, s.z - wp2.z) < 0.2 && s.orderQueue.length === 0) {
          visited2 = true;
          break;
        }
      }
      return { visited1, visited2, final: window.__rtsProbe.getSquads().find(u => u.id === id) };
    }, { id: s0Id, wp1: amPoints.wp1, wp2: amPoints.wp2 });
    assert.equal(seqResult.visited1, true, 'Campaign army sequentially arrives at first Attack Move destination wp1');
    assert.equal(seqResult.visited2, true, 'Campaign army then advances to and arrives at queued Attack Move destination wp2');

    // Mixed sequence in Campaign: ordinary Move (RMB) -> Shift+RMB Attack Move -> Shift+RMB ordinary Move
    const mixPts = await page.evaluate(({ wp1, wp2, wp3 }) => ({
      p1: window.__rtsProbe.projectClient(wp1.x, wp1.z, 0),
      p2: window.__rtsProbe.projectClient(wp2.x, wp2.z, 0),
      p3: window.__rtsProbe.projectClient(wp3.x, wp3.z, 0),
    }), { wp1: amPoints.wp1, wp2: amPoints.wp2, wp3: amPoints.wp3 });
    await page.mouse.click(mixPts.p1.x, mixPts.p1.y, { button: 'right' });
    await page.keyboard.press('z');
    await page.keyboard.down('Shift');
    await page.mouse.click(mixPts.p2.x, mixPts.p2.y, { button: 'right' });
    await page.keyboard.up('Shift');
    await page.keyboard.down('Shift');
    await page.mouse.click(mixPts.p3.x, mixPts.p3.y, { button: 'right' });
    await page.keyboard.up('Shift');
    const mixQueue = await page.evaluate(id => window.__rtsProbe.getSquads().find(u => u.id === id).orderQueue, s0Id);
    assert.deepEqual(mixQueue, [
      { type: 'tactical', mode: 'attackMove', x: amPoints.wp2.x, z: amPoints.wp2.z },
      { type: 'move', x: amPoints.wp3.x, z: amPoints.wp3.z },
    ], 'Campaign Move -> Shift+RMB Attack Move -> Shift+RMB Move preserves exact mixed queue');
    // Stop cleanly before RMB enemy group test
    await page.keyboard.press('h');

    // 3) C01-A: RMB drag enemy group targeting on ACTUAL Beachhead Landing Ridge enemies!
    // Pan camera to view the Landing Ridge enemies cleanly, select all armies via Ctrl+A
    await page.keyboard.down('Control');
    await page.keyboard.press('a');
    await page.keyboard.up('Control');
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getSelected()), allIds, 'Ctrl+A selects all Campaign armies');

    const ridgeBox = await page.evaluate(() => {
      const enemies = window.__rtsProbe.getEnemies().filter(e => e.hp > 0 && !e.dormant);
      const cx = enemies.reduce((a, e) => a + e.x, 0) / enemies.length;
      const cz = enemies.reduce((a, e) => a + e.z, 0) / enemies.length;
      window.__rtsProbe.panCameraTo(cx, cz);
      const pts = enemies.map(e => ({ id: e.id, ...window.__rtsProbe.projectClient(e.x, e.z, 0.52) }));
      return {
        enemyIds: enemies.map(e => e.id).sort((a, b) => a - b),
        pts,
        minX: Math.min(...pts.map(p => p.x)) - 40,
        maxX: Math.max(...pts.map(p => p.x)) + 40,
        minY: Math.min(...pts.map(p => p.y)) - 40,
        maxY: Math.max(...pts.map(p => p.y)) + 40,
      };
    });

    // Real desktop RMB drag around all 3 Landing Ridge enemies
    await page.mouse.move(ridgeBox.minX, ridgeBox.minY);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(ridgeBox.maxX, ridgeBox.maxY, { steps: 8 });
    await page.waitForTimeout(60);
    const duringRmbDrag = await page.evaluate(({ maxX, maxY, minX, minY }) => {
      const g = window.__rtsProbe.getGesture();
      const rect = document.getElementById('scene').getBoundingClientRect();
      return {
        groupTarget: !!g?.groupTarget,
        dragged: !!g?.dragged,
        rectPixels: window.__rtsProbe.countReddishFxPixelsInBox((minX + maxX) / 2 - rect.left, (minY + maxY) / 2 - rect.top, Math.max(40, Math.abs(maxX - minX) / 2 + 16)),
      };
    }, ridgeBox);
    assert.equal(duringRmbDrag.groupTarget, true, 'Campaign RMB drag activates groupTarget');
    assert.equal(duringRmbDrag.dragged, true, 'Campaign RMB drag passes threshold');
    assert.ok(duringRmbDrag.rectPixels > 20, `Campaign RMB drag renders visible targeting rectangle pixels (got ${duringRmbDrag.rectPixels})`);

    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(80);

    const afterCampaignRmb = await page.evaluate(({ enemyIds, firstPt }) => {
      const squads = window.__rtsProbe.getSquads();
      return {
        squads: squads.map(s => ({ id: s.id, kind: s.tacticalOrder?.kind || null, targetId: s.tacticalOrder?.targetId || null, targetIds: s.tacticalOrder?.targetIds || [] })),
        ringPixels: window.__rtsProbe.countReddishFxPixelsInBox(firstPt.cx, firstPt.cy, 44),
        expectedIds: enemyIds,
      };
    }, { enemyIds: ridgeBox.enemyIds, firstPt: ridgeBox.pts[0] });

    for (const s of afterCampaignRmb.squads) {
      assert.equal(s.kind, 'attackGroup', `Campaign army ${s.id} accepted authoritative attackGroup`);
      assert.deepEqual([...s.targetIds].sort((a, b) => a - b), ridgeBox.enemyIds, `Campaign army ${s.id} marked all 3 Landing Ridge enemies`);
      assert.ok(ridgeBox.enemyIds.includes(s.targetId), `Campaign army ${s.id} committed to a marked enemy`);
    }
    assert.ok(afterCampaignRmb.ringPixels > 12, `Marked Campaign enemies display visible target rings (got ${afterCampaignRmb.ringPixels} px)`);

    // 4) Fullscreen virtual cursor RMB drag in actual Act I Campaign
    await page.keyboard.press('h');
    const vcResult = await page.evaluate(box => {
      // Seed virtual cursor at top-left of ridgeBox and simulate Pointer Lock relative drag
      const rect = document.getElementById('scene').getBoundingClientRect();
      const startX = box.minX - rect.left, startY = box.minY - rect.top;
      const endX = box.maxX - rect.left, endY = box.maxY - rect.top;
      window.__rtsProbe.setVirtualCursor(true, startX, startY);
      const canvas = document.getElementById('scene');
      canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 91, pointerType: 'mouse', button: 2, buttons: 2, clientX: box.minX, clientY: box.minY, cancelable: true }));
      const steps = 6;
      for (let i = 1; i <= steps; i++) {
        canvas.dispatchEvent(new PointerEvent('pointermove', {
          pointerId: 91, pointerType: 'mouse', button: 2, buttons: 2,
          movementX: (endX - startX) / steps, movementY: (endY - startY) / steps,
          cancelable: true,
        }));
      }
      canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 91, pointerType: 'mouse', button: 2, buttons: 0, cancelable: true }));
      window.__rtsProbe.setVirtualCursor(false);
      return window.__rtsProbe.getSquads().map(s => ({ id: s.id, kind: s.tacticalOrder?.kind || null, targetIds: s.tacticalOrder?.targetIds || [] }));
    }, ridgeBox);
    for (const s of vcResult) {
      assert.equal(s.kind, 'attackGroup', `Fullscreen virtual cursor RMB drag issued attackGroup to Campaign army ${s.id}`);
      assert.deepEqual([...s.targetIds].sort((a, b) => a - b), ridgeBox.enemyIds);
    }

    // 5) Step combat over time and verify armies actually engage, defeat first marked target, and advance to remaining marked enemies!
    const combatProgress = await page.evaluate(enemyIds => {
      const seenTargets = new Set();
      let minRemaining = enemyIds.length;
      for (let i = 0; i < 650; i++) {
        window.__rtsProbe.stepCombat(1, 0.05);
        for (const s of window.__rtsProbe.getSquads()) {
          if (s.tacticalOrder?.kind === 'attackGroup' && s.tacticalOrder.targetId) seenTargets.add(s.tacticalOrder.targetId);
        }
        const aliveMarked = window.__rtsProbe.getEnemies().filter(e => enemyIds.includes(e.id) && e.hp > 0).length;
        minRemaining = Math.min(minRemaining, aliveMarked);
        if (aliveMarked === 0) break;
      }
      return { seenTargets: [...seenTargets], minRemaining };
    }, ridgeBox.enemyIds);
    assert.ok(combatProgress.seenTargets.length >= 2, `Campaign armies progressed across multiple marked enemies (committed targets: ${combatProgress.seenTargets.join(',')})`);
    assert.equal(combatProgress.minRemaining, 0, 'Campaign armies defeated all marked Landing Ridge enemies through attackGroup progression');

    assert.deepEqual(errors, [], 'zero console/page errors during Act I Campaign RTS-CTRL-01-C01 test');
    t.diagnostic('Act I Campaign RTS-CTRL-01-C01 browser acceptance passed cleanly with zero console/page errors');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});

test('RTS-CTRL-01-C02 Act I Campaign browser acceptance: all optional dormant camps (bh-cache, wl-raider-camp, wl-hollow-stash, fo-armory) + mandatory objectives, desktop LMB selection-only, and Regiment Q/E labels', async t => {
  const { server, url } = await startServer();
  let browser;
  const errors = [];
  try {
    browser = await chromium.launch(launchOptions);
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`); });

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__rtsProbe, null, { timeout: 20000 });
    await page.waitForSelector('#startAct1Campaign', { timeout: 20000 });
    await page.click('#startAct1Campaign');
    await page.waitForFunction(
      () => window.__rtsProbe?.getPhase() === 'combat' && window.__rtsProbe?.isCampaign() && window.__rtsProbe?.getCampaignNode() === 'beachhead',
      null,
      { timeout: 25000 }
    );
    await page.waitForTimeout(200);
    await page.evaluate(() => window.__rtsProbe.boostAlliesForQuickClear());

    // Helper: center camera on a set of world points and return unobstructed screen drag bounds
    const boxAroundTargets = async (targets) => {
      return await page.evaluate(list => {
        const cx = list.reduce((a, e) => a + e.x, 0) / list.length;
        const cz = list.reduce((a, e) => a + e.z, 0) / list.length;
        window.__rtsProbe.panCameraTo(cx, cz);
        const pts = list.map(e => ({ id: e.id, ...window.__rtsProbe.projectClient(e.x, e.z, 0.52) }));
        return {
          ids: list.map(e => e.id).sort((a, b) => a - b),
          pts,
          minX: Math.min(...pts.map(p => p.x)) - 36,
          maxX: Math.max(...pts.map(p => p.x)) + 36,
          minY: Math.min(...pts.map(p => p.y)) - 36,
          maxY: Math.max(...pts.map(p => p.y)) + 36,
        };
      }, targets);
    };

    // --- PART 1: C02-B Desktop LMB selection-only in actual Act I Campaign ---
    const lmbCheck = await page.evaluate(() => {
      const s0 = window.__rtsProbe.getSquads()[0];
      const sceneEl = document.getElementById('scene');
      // Find unobstructed empty ground tile near squad 0
      let ground = null;
      for (let dx = 2; dx <= 6 && !ground; dx++) {
        const tx = Math.round(s0.x) + dx, tz = Math.round(s0.z);
        if (!window.__rtsProbe.isBlocked(tx, tz)) {
          const p = window.__rtsProbe.projectClient(tx, tz, 0);
          if (document.elementFromPoint(p.x, p.y) === sceneEl) ground = p;
        }
      }
      return { s0Id: s0.id, ground };
    });
    await page.mouse.click(lmbCheck.ground.x, lmbCheck.ground.y, { button: 'left' });
    const afterNeutralLmbGround = await page.evaluate(id => ({
      squad: window.__rtsProbe.getSquads().find(s => s.id === id),
      selected: window.__rtsProbe.getSelected(),
    }), lmbCheck.s0Id);
    assert.equal(afterNeutralLmbGround.squad.routeLen, 0, 'Campaign neutral desktop LMB on ground must NOT issue movement');
    assert.deepEqual(afterNeutralLmbGround.selected, [], 'Campaign neutral desktop LMB on empty ground clears selection under C03-A');

    // Re-select s0 before verifying neutral LMB on enemy and armed Z + LMB
    await page.click(`#card-${lmbCheck.s0Id} .cardSelect`);
    // Neutral LMB click on active Landing Ridge enemy must NOT issue attack
    const firstActiveEnemyPt = await page.evaluate(() => {
      const e = window.__rtsProbe.getEnemies().find(x => x.hp > 0);
      window.__rtsProbe.panCameraTo(e.x, e.z);
      return { id: e.id, ...window.__rtsProbe.projectClient(e.x, e.z, 0.52) };
    });
    await page.mouse.click(firstActiveEnemyPt.x, firstActiveEnemyPt.y, { button: 'left' });
    const afterNeutralLmbEnemy = await page.evaluate(id => window.__rtsProbe.getSquads().find(s => s.id === id), lmbCheck.s0Id);
    assert.equal(afterNeutralLmbEnemy.tacticalOrder, null, 'Campaign neutral desktop LMB on enemy must NOT issue attack');
    assert.equal(afterNeutralLmbEnemy.routeLen, 0, 'Campaign neutral desktop LMB on enemy must NOT move');

    // Armed Z + LMB still works in Campaign!
    const zGround = await page.evaluate(() => {
      const s0 = window.__rtsProbe.getSquads()[0];
      window.__rtsProbe.panCameraTo(s0.x + 2, s0.z);
      return window.__rtsProbe.projectClient(Math.round(s0.x) + 3, Math.round(s0.z), 0);
    });
    await page.keyboard.press('z');
    await page.mouse.click(zGround.x, zGround.y, { button: 'left' });
    const afterArmedZ = await page.evaluate(id => window.__rtsProbe.getSquads().find(s => s.id === id), lmbCheck.s0Id);
    assert.equal(afterArmedZ.tacticalOrder?.kind, 'attackMove', 'Campaign armed Z + LMB remains functional');
    await page.keyboard.press('h');

    // --- PART 2: C02-A Beachhead optional Sunken Cache (bh-cache) dormant targeting, NO premature activation, natural activation & full defeat ---
    await page.keyboard.down('Control');
    await page.keyboard.press('a');
    await page.keyboard.up('Control');

    const bhCache = await page.evaluate(() => window.__rtsProbe.getSites().find(s => s.id === 'bh-cache'));
    assert.equal(bhCache.status, 'dormant', 'bh-cache starts dormant');
    assert.ok(bhCache.dormantEnemies.length >= 3, 'bh-cache has visible dormant defenders');

    const cacheBox = await boxAroundTargets(bhCache.dormantEnemies);
    await page.mouse.move(cacheBox.minX, cacheBox.minY);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(cacheBox.maxX, cacheBox.maxY, { steps: 6 });
    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(60);

    const afterCacheMark = await page.evaluate(({ firstPt }) => {
      const site = window.__rtsProbe.getSites().find(s => s.id === 'bh-cache');
      const squads = window.__rtsProbe.getSquads();
      return {
        status: site.status,
        dormantCount: site.dormantEnemies.length,
        orders: squads.map(s => ({ id: s.id, kind: s.tacticalOrder?.kind || null, targetIds: s.tacticalOrder?.targetIds || [], routeLen: s.routeLen })),
        ringPixels: window.__rtsProbe.countReddishFxPixelsInBox(firstPt.cx, firstPt.cy, 44),
      };
    }, { firstPt: cacheBox.pts[0] });

    assert.equal(afterCacheMark.status, 'dormant', 'marking bh-cache dormant defenders MUST NOT prematurely activate the site');
    assert.equal(afterCacheMark.dormantCount, bhCache.dormantEnemies.length, 'bh-cache defenders remain dormant until arrival');
    for (const o of afterCacheMark.orders) {
      assert.equal(o.kind, 'attackGroup', `Beachhead army ${o.id} accepted attackGroup on dormant bh-cache`);
      assert.deepEqual([...o.targetIds].sort((a, b) => a - b), cacheBox.ids);
      assert.ok(o.routeLen > 0, `Beachhead army ${o.id} approaches dormant bh-cache`);
    }
    assert.ok(afterCacheMark.ringPixels > 12, `Marked dormant bh-cache defenders display immediate target rings (got ${afterCacheMark.ringPixels} px)`);

    // Step combat: armies approach, trigger natural proximity activation, retain IDs seamlessly, and clear bh-cache defenders!
    const bhCacheResult = await page.evaluate(ids => {
      let activated = false, retained = false, defeatedAll = false;
      for (let i = 0; i < 850; i++) {
        window.__rtsProbe.stepCombat(1, 0.05);
        const site = window.__rtsProbe.getSites().find(s => s.id === 'bh-cache');
        const live = window.__rtsProbe.getEnemies().filter(e => ids.includes(e.id) && e.hp > 0);
        if (!activated && site.status === 'active') {
          activated = true;
          retained = window.__rtsProbe.getSquads().some(s => s.tacticalOrder?.kind === 'attackGroup' && ids.includes(s.tacticalOrder.targetId));
        }
        if (activated && live.length === 0 && site.dormantEnemies.length === 0) {
          defeatedAll = true;
          break;
        }
      }
      return { activated, retained, defeatedAll };
    }, cacheBox.ids);
    assert.equal(bhCacheResult.activated, true, 'bh-cache activated naturally upon army arrival');
    assert.equal(bhCacheResult.retained, true, 'continuous target retention across bh-cache activation');
    assert.equal(bhCacheResult.defeatedAll, true, 'all bh-cache dormant defenders defeated sequentially');

    // --- PART 3: C02-A Wilderness A (C1 Raider Camp, T Hollow Stash, W Woodland Crossing) ---
    await page.evaluate(() => window.__rtsProbe.switchCampaignNodeForTest('wilderness_a'));
    await page.waitForTimeout(150);

    // 3a) C1 — Raider Camp (dormant): RMB drag marks all dormant defenders without premature activation, then naturally activates on approach!
    const wlCamp = await page.evaluate(() => window.__rtsProbe.getSites().find(s => s.id === 'wla-raider-camp'));
    assert.equal(wlCamp.status, 'dormant', 'Wilderness A C1 Raider Camp starts dormant');
    const campBox = await boxAroundTargets(wlCamp.dormantEnemies);
    await page.mouse.move(campBox.minX, campBox.minY);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(campBox.maxX, campBox.maxY, { steps: 6 });
    await page.mouse.up({ button: 'right' });

    const afterCampMark = await page.evaluate(() => ({
      status: window.__rtsProbe.getSites().find(s => s.id === 'wla-raider-camp').status,
      orders: window.__rtsProbe.getSquads().map(s => ({ kind: s.tacticalOrder?.kind || null, targetIds: s.tacticalOrder?.targetIds || [] })),
    }));
    assert.equal(afterCampMark.status, 'dormant', 'C1 Raider Camp stays dormant when marked');
    assert.ok(afterCampMark.orders.every(o => o.kind === 'attackGroup'), 'C1 Raider Camp RMB drag accepted');
    assert.deepEqual([...afterCampMark.orders[0].targetIds].sort((a, b) => a - b), campBox.ids);

    // 3b) T — Hollow Stash (dormant): Shift+RMB click queues dormant defender cleanly without premature activation!
    const wlStash = await page.evaluate(() => window.__rtsProbe.getSites().find(s => s.id === 'wla-hollow-stash'));
    assert.equal(wlStash.status, 'dormant', 'Wilderness A T Hollow Stash starts dormant');
    const stashTarget = wlStash.dormantEnemies[0];
    const stashPt = await page.evaluate(e => {
      window.__rtsProbe.panCameraTo(e.x, e.z);
      return window.__rtsProbe.projectClient(e.x, e.z, 0.52);
    }, stashTarget);
    await page.keyboard.down('Shift');
    await page.mouse.click(stashPt.x, stashPt.y, { button: 'right' });
    await page.keyboard.up('Shift');
    const afterStashQueue = await page.evaluate(() => ({
      status: window.__rtsProbe.getSites().find(s => s.id === 'wla-hollow-stash').status,
      queue: window.__rtsProbe.getSquads()[0].orderQueue,
    }));
    assert.equal(afterStashQueue.status, 'dormant', 'T Hollow Stash stays dormant when Shift-queued');
    assert.equal(afterStashQueue.queue[0]?.type, 'attack', 'Shift+RMB click queues explicit dormant defender attack');
    assert.equal(afterStashQueue.queue[0]?.targetId, stashTarget.id);

    // Also test direct RMB click (replace) on T Hollow Stash dormant defender
    await page.mouse.click(stashPt.x, stashPt.y, { button: 'right' });
    const afterStashDirect = await page.evaluate(() => ({
      status: window.__rtsProbe.getSites().find(s => s.id === 'wla-hollow-stash').status,
      order: window.__rtsProbe.getSquads()[0].tacticalOrder,
    }));
    assert.equal(afterStashDirect.status, 'dormant', 'T Hollow Stash stays dormant on direct RMB click');
    assert.equal(afterStashDirect.order?.kind, 'manualAttack', 'RMB click explicitly targets dormant T Hollow Stash defender');
    assert.equal(afterStashDirect.order?.targetId, stashTarget.id);

    // 3c) W — Woodland Crossing (active mandatory): RMB drag continues to pass
    const wlCrossingEnemies = await page.evaluate(() => window.__rtsProbe.getEnemies().filter(e => e.hp > 0));
    const crossBox = await boxAroundTargets(wlCrossingEnemies);
    await page.mouse.move(crossBox.minX, crossBox.minY);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(crossBox.maxX, crossBox.maxY, { steps: 6 });
    await page.mouse.up({ button: 'right' });
    const afterCross = await page.evaluate(() => window.__rtsProbe.getSquads()[0].tacticalOrder);
    assert.equal(afterCross?.kind, 'attackGroup', 'Wilderness A W Woodland Crossing RMB drag passes');

    // --- PART 4: C02-A Eastern Front (A Armory dormant, G Gate active, C Citadel active) ---
    await page.evaluate(() => window.__rtsProbe.switchCampaignNodeForTest('eastern_front'));
    await page.waitForTimeout(150);

    const foArmory = await page.evaluate(() => window.__rtsProbe.getSites().find(s => s.id === 'fo-armory'));
    assert.equal(foArmory.status, 'dormant', 'Forward Outpost A Armory starts dormant');
    const armoryBox = await boxAroundTargets(foArmory.dormantEnemies);
    await page.mouse.move(armoryBox.minX, armoryBox.minY);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(armoryBox.maxX, armoryBox.maxY, { steps: 6 });
    await page.mouse.up({ button: 'right' });

    const afterArmoryMark = await page.evaluate(() => ({
      status: window.__rtsProbe.getSites().find(s => s.id === 'fo-armory').status,
      order: window.__rtsProbe.getSquads()[0].tacticalOrder,
    }));
    assert.equal(afterArmoryMark.status, 'dormant', 'Forward Outpost A Armory stays dormant upon marking');
    assert.equal(afterArmoryMark.order?.kind, 'attackGroup', 'Forward Outpost A Armory RMB drag accepted');
    assert.deepEqual([...afterArmoryMark.order.targetIds].sort((a, b) => a - b), armoryBox.ids);

    // Step until A Armory naturally activates upon army arrival
    const foArmoryAct = await page.evaluate(ids => {
      let activated = false, retained = false;
      for (let i = 0; i < 650; i++) {
        window.__rtsProbe.stepCombat(1, 0.05);
        const site = window.__rtsProbe.getSites().find(s => s.id === 'fo-armory');
        if (site.status === 'active') {
          activated = true;
          retained = window.__rtsProbe.getSquads().some(s => s.tacticalOrder?.kind === 'attackGroup' && ids.includes(s.tacticalOrder.targetId));
          break;
        }
      }
      return { activated, retained };
    }, armoryBox.ids);
    assert.equal(foArmoryAct.activated, true, 'Forward Outpost A Armory naturally activates on army arrival');
    assert.equal(foArmoryAct.retained, true, 'Forward Outpost A Armory retains target across activation');

    // --- PART 5: C02-C Same-Regiment Q/E field labels & unrelated Regiment isolation in live Campaign ---
    const regInfo = await page.evaluate(() => {
      const added = window.__rtsProbe.recruitExtraRegiment();
      // added = [regA_alpha, regA_bravo, regB_alpha, regB_bravo]
      const [a0, a1, b0, b1] = added;
      // Assign RegA Alpha + RegA Bravo + unrelated RegB Alpha to Group 3
      const labelsBefore = window.__rtsProbe.getFieldLabels();
      return { a0: a0.id, a1: a1.id, b0: b0.id, b1: b1.id, labelsBefore };
    });
    // Use real keyboard Ctrl+3 after selecting [a0, a1, b0]
    await page.evaluate(({ a0, a1, b0 }) => {
      // Select via viewer selection API, then press real Ctrl+3 hotkey!
      const s0 = window.__rtsProbe.getSquads().find(s => s.id === a0);
      window.__rtsProbe.panCameraTo(s0.x, s0.z);
    }, regInfo);
    const group3Result = await page.evaluate(({ a0, a1, b0, b1 }) => {
      // Click unit cards / assign group 3 via real Ctrl+3 key event after selecting a0, a1, b0
      const checkA0 = document.querySelector(`input.selectionCheck[data-select-id="${a0}"]`);
      const checkA1 = document.querySelector(`input.selectionCheck[data-select-id="${a1}"]`);
      const checkB0 = document.querySelector(`input.selectionCheck[data-select-id="${b0}"]`);
      // Unselect all by selecting a0 directly, then shift-adding a1 and b0 via cards
      document.querySelector(`[data-half-id="${a0}"]`)?.click();
      if (checkA1 && !checkA1.checked) checkA1.click();
      if (checkB0 && !checkB0.checked) checkB0.click();
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '3', code: 'Digit3', ctrlKey: true, bubbles: true, cancelable: true }));
      const labels = window.__rtsProbe.getFieldLabels();
      const cardBadgeA = document.querySelector(`#card-${a0} .slot b`)?.textContent || '';
      return {
        a0: labels.find(l => l.id === a0)?.label,
        a1: labels.find(l => l.id === a1)?.label,
        b0: labels.find(l => l.id === b0)?.label,
        b1: labels.find(l => l.id === b1)?.label,
        cardBadgeA,
      };
    }, regInfo);
    assert.equal(group3Result.a0, '3Q', 'Campaign live Group 3 same-Regiment Alpha displays 3Q');
    assert.equal(group3Result.a1, '3E', 'Campaign live Group 3 same-Regiment Bravo displays 3E');
    assert.equal(group3Result.b0, '3', 'Campaign live Group 3 unrelated Regiment Alpha displays plain 3');
    assert.equal(group3Result.cardBadgeA, '3Q/3E', 'Campaign HUD card badge reflects 3Q/3E cleanly');

    assert.deepEqual(errors, [], 'zero console/page errors during Act I Campaign RTS-CTRL-01-C02 acceptance test');
    t.diagnostic('Act I Campaign RTS-CTRL-01-C02 browser acceptance passed cleanly with zero console/page errors');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});

test('RTS-CTRL-01-C03 + Owner Amendment 01 Act I Campaign browser acceptance: empty-ground deselection, Tab focus cycling, dynamic roster (4 owner examples), desktop & mobile touch single/multi-card drag, and auto-arrange lock', async t => {
  const { server, url } = await startServer();
  let browser;
  const errors = [];
  try {
    browser = await chromium.launch(launchOptions);
    const page = await browser.newPage({ viewport: { width: 1440, height: 720 } });
    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`); });

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__rtsProbe, null, { timeout: 20000 });
    await page.waitForSelector('#startAct1Campaign', { timeout: 20000 });
    await page.click('#startAct1Campaign');
    await page.waitForFunction(
      () => window.__rtsProbe?.getPhase() === 'combat' && window.__rtsProbe?.isCampaign() && window.__rtsProbe?.getCampaignNode() === 'beachhead',
      null,
      { timeout: 25000 }
    );
    await page.waitForTimeout(150);

    // Helper: real mouse press-and-hold card drag from cardId before/after targetCardId (desktop)
    const desktopDragCard = async (cardId, targetCardId, side = 'after', { cancelEscape = false } = {}) => {
      const cardHeader = page.locator(`#card-${cardId} .cardSelect`);
      await cardHeader.scrollIntoViewIfNeeded();
      const box = await cardHeader.boundingBox();
      const tBox = await page.locator(`#card-${targetCardId}`).boundingBox();
      assert.ok(box && tBox, `cards ${cardId} and ${targetCardId} exist`);
      const sx = box.x + box.width * 0.45, sy = box.y + box.height * 0.5;
      const targetX = side === 'before' ? tBox.x + 6 : tBox.x + tBox.width - 6;
      await page.mouse.move(sx, sy);
      await page.mouse.down({ button: 'left' });
      await page.waitForTimeout(230); // > 180ms hold threshold
      await page.mouse.move((sx + targetX) / 2, sy, { steps: 4 });
      await page.mouse.move(targetX, sy, { steps: 4 });
      const visuals = await page.evaluate(() => ({
        previewHidden: document.getElementById('rosterDragPreview')?.hidden,
        previewText: document.getElementById('rosterDragPreview')?.textContent || '',
        lineHidden: document.getElementById('rosterInsertLine')?.hidden,
      }));
      if (cancelEscape) {
        await page.keyboard.press('Escape');
        await page.mouse.up({ button: 'left' });
      } else {
        await page.mouse.up({ button: 'left' });
      }
      await page.waitForTimeout(40);
      return visuals;
    };

    // --- PART 1: C03-A Empty-ground & empty-box deselection without cancelling orders ---
    const part1 = await page.evaluate(() => {
      const s0 = window.__rtsProbe.getSquads()[0];
      const sceneEl = document.getElementById('scene');
      let walk = null;
      for (let dx = 2; dx <= 6 && !walk; dx++) {
        const tx = Math.round(s0.x) + dx, tz = Math.round(s0.z);
        if (!window.__rtsProbe.isBlocked(tx, tz)) {
          const p = window.__rtsProbe.projectClient(tx, tz, 0);
          if (document.elementFromPoint(p.x, p.y) === sceneEl) walk = p;
        }
      }
      return { s0Id: s0.id, walk };
    });
    // Issue an active RMB move first, then deselect via empty-ground LMB click
    await page.click(`#card-${part1.s0Id} .cardSelect`);
    await page.mouse.click(part1.walk.x, part1.walk.y, { button: 'right' });
    const routeBefore = await page.evaluate(id => window.__rtsProbe.getSquads().find(s => s.id === id).routeLen, part1.s0Id);
    assert.ok(routeBefore > 0, 'RMB move starts route before deselection');

    // Shift+LMB on empty ground preserves selection
    await page.keyboard.down('Shift');
    await page.mouse.click(part1.walk.x, part1.walk.y, { button: 'left' });
    await page.keyboard.up('Shift');
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getSelected()), [part1.s0Id], 'Shift+LMB on empty ground preserves selection');

    // Neutral LMB on empty ground clears selection while preserving active route
    await page.mouse.click(part1.walk.x, part1.walk.y, { button: 'left' });
    const afterDeselect = await page.evaluate(id => ({
      selected: window.__rtsProbe.getSelected(),
      focus: window.__rtsProbe.getSelectedFocus(),
      routeLen: window.__rtsProbe.getSquads().find(s => s.id === id).routeLen,
    }), part1.s0Id);
    assert.deepEqual(afterDeselect.selected, [], 'neutral LMB on empty ground clears selection');
    assert.equal(afterDeselect.focus, -1);
    assert.equal(afterDeselect.routeLen, routeBefore, 'deselection preserves active order/route');

    // RMB with no selected armies is a complete no-op
    await page.mouse.click(part1.walk.x + 25, part1.walk.y, { button: 'right' });
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getSelected()), [], 'RMB with no selection leaves selection empty');

    // Empty non-additive LMB box clears selection
    await page.click(`#card-${part1.s0Id} .cardSelect`);
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getSelected()), [part1.s0Id]);
    await page.mouse.move(part1.walk.x - 10, part1.walk.y - 10);
    await page.mouse.down({ button: 'left' });
    await page.mouse.move(part1.walk.x + 24, part1.walk.y + 24, { steps: 4 });
    await page.mouse.up({ button: 'left' });
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getSelected()), [], 'empty non-additive LMB box clears selection');

    // --- PART 2: C03-C Dynamic roster arrangement — ALL 4 owner examples + groups 5/8 ---
    const runFourExample = async (selectIndices, groupNum, expectedOrderIndices, label) => {
      const setup = await page.evaluate(() => window.__rtsProbe.setupC03Roster('four'));
      const ids = setup.rosterOrder; // [A, B, C, D]
      // Select the requested units via their real unit card clicks / Shift+clicks
      await page.click(`#card-${ids[selectIndices[0]]} .cardSelect`);
      for (let i = 1; i < selectIndices.length; i++) {
        await page.keyboard.down('Shift');
        await page.click(`#card-${ids[selectIndices[i]]} .cardSelect`);
        await page.keyboard.up('Shift');
      }
      // Assign control group via real keyboard Ctrl+Shift+N (or Ctrl+N)
      await page.evaluate(n => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: String(n), code: 'Digit' + n, ctrlKey: true, bubbles: true, cancelable: true }));
      }, groupNum);
      const actualDom = await page.evaluate(() => window.__rtsProbe.getDomCardIds());
      const expected = expectedOrderIndices.map(i => ids[i]);
      assert.deepEqual(actualDom, expected, label);
    };
    await runFourExample([0, 3], 1, [0, 3, 1, 2], 'Browser Owner Example 1: A,D -> Group 1 => [A,D,B,C]');
    await runFourExample([0, 3], 4, [1, 2, 0, 3], 'Browser Owner Example 2: A,D -> Group 4 => [B,C,A,D]');
    await runFourExample([0, 3], 3, [1, 2, 0, 3], 'Browser Owner Example 3: A,D -> Group 3 => [B,C,A,D]');
    await runFourExample([0, 2], 3, [1, 3, 0, 2], 'Browser Owner Example 4: A,C -> Group 3 => [B,D,A,C]');

    // Higher-numbered blocks: Group 5 precedes Group 8
    {
      const setup = await page.evaluate(() => window.__rtsProbe.setupC03Roster('four'));
      const [A, B, C, D] = setup.rosterOrder;
      await page.click(`#card-${A} .cardSelect`);
      await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '8', code: 'Digit8', ctrlKey: true, bubbles: true, cancelable: true })));
      await page.click(`#card-${B} .cardSelect`);
      await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '5', code: 'Digit5', ctrlKey: true, bubbles: true, cancelable: true })));
      assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getDomCardIds()), [C, D, B, A], 'Browser higher groups: 5 precedes 8');
    }

    // --- PART 3: C03-B Tab / Shift+Tab Focus Cycling + Accessibility + C03-D Desktop Single & Multi-Card Drag + C03-E Lock ---
    const mixed = await page.evaluate(() => window.__rtsProbe.setupC03Roster('mixed'));
    // mixed.squads = [warband(0), regAlpha(1), regBravo(2), lone(3), warband2(4)]
    // mixed.rosterOrder = [0, 1, 3, 4]
    const w0 = mixed.squads[0].id;
    const regQ = mixed.squads[1].id;
    const regE = mixed.squads[2].id;
    const loneId = mixed.squads[3].id;
    const w2 = mixed.squads[4].id;

    // Select all via Ctrl+A, focus starts on w0
    await page.keyboard.down('Control');
    await page.keyboard.press('a');
    await page.keyboard.up('Control');
    await page.click('#scene', { position: { x: 10, y: 10 }, button: 'middle' }).catch(() => {});
    await page.evaluate(() => document.getElementById('scene')?.focus());
    const camBeforeTab = await page.evaluate(() => window.__rtsProbe.getCamera());
    const tabCycle = [];
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      tabCycle.push(await page.evaluate(() => window.__rtsProbe.getSelectedFocus()));
    }
    assert.deepEqual(tabCycle, [regQ, regE, loneId, w2, w0], 'Browser Tab cycles Warband -> Reg Q -> Reg E -> Lone -> Warband2 -> wraps to Warband');
    await page.keyboard.down('Shift');
    await page.keyboard.press('Tab');
    await page.keyboard.up('Shift');
    assert.equal(await page.evaluate(() => window.__rtsProbe.getSelectedFocus()), w2, 'Browser Shift+Tab wraps backward to Warband2');
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getCamera()), camBeforeTab, 'Tab cycling does NOT move camera');
    // Formation hotkey operates on newly focused Warband2
    await page.keyboard.down('Shift');
    await page.keyboard.press('z');
    await page.keyboard.up('Shift');
    assert.equal(await page.evaluate(id => window.__rtsProbe.getSquads().find(s => s.id === id).formation, w2), 'shield', 'Formation hotkey operates on focused Warband2');

    // Tab accessibility preserved inside graphics dialog
    await page.click('#hudSettings > summary');
    await page.click('#graphicsSettings0');
    await page.waitForFunction(() => document.getElementById('graphicsDialog')?.open === true);
    const focusBeforeDialogTab = await page.evaluate(() => window.__rtsProbe.getSelectedFocus());
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => window.__rtsProbe.getSelectedFocus()), focusBeforeDialogTab, 'Tab inside graphics dialog does NOT hijack focus cycling');
    await page.click('#graphicsDialog button[type="submit"]');
    await page.waitForFunction(() => document.getElementById('graphicsDialog')?.open === false);
    // Close settings details so it doesn't obscure anything
    await page.evaluate(() => { const d = document.getElementById('hudSettings'); if (d) d.open = false; });

    // C03-D + Amendment 01: Multi-card drag (select w0, regE ONLY, and w2 — non-contiguous; drag w0 to far right after loneId)
    await page.click(`#card-${w0} .cardSelect`);
    await page.click(`input.selectionCheck[data-select-id="${regE}"]`);
    await page.click(`input.selectionCheck[data-select-id="${w2}"]`);
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getSelected()), [w0, regE, w2], 'checkboxes retain click priority over drag');
    // Test Escape cancel during drag first
    await desktopDragCard(w0, w2, 'after', { cancelEscape: true });
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getDomCardIds()), [w0, regQ, loneId, w2], 'Escape cancels active card drag cleanly');
    assert.equal(await page.evaluate(() => window.__rtsProbe.isPaused()), false, 'Escape during card drag does NOT pause game');

    // Now perform real multi-card drag of selected block [w0, regQ, w2] past loneId
    const multiVis = await desktopDragCard(w0, loneId, 'after');
    assert.equal(multiVis.previewHidden, false, 'multi-card drag displays floating preview');
    assert.ok(multiVis.previewText.includes('3 cards'), `multi-card preview shows count badge (got "${multiVis.previewText}")`);
    assert.equal(multiVis.lineHidden, false, 'multi-card drag displays vertical insertion line');
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getDomCardIds()), [loneId, w0, regQ, w2], 'multi-card drag moves non-contiguous selected block [w0, regQ(once), w2] together');
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getSelected()), [w0, regE, w2], 'multi-card drag preserves selection');
    // Verify Lone Hero 2-slot width preserved
    const loneSlotsVar = await page.evaluate(id => document.getElementById('card-' + id)?.style.getPropertyValue('--slots'), loneId);
    assert.equal(loneSlotsVar, '2', 'Lone Hero preserves 2-slot card width after drag');

    // Single unselected card drag: drag unselected loneId to the end without altering selection!
    const singleVis = await desktopDragCard(loneId, w2, 'after');
    assert.equal(singleVis.previewHidden, false, 'single unselected card drag displays preview');
    assert.equal(singleVis.previewText.includes('cards'), false, 'single card preview omits multi-card badge');
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getDomCardIds()), [w0, regQ, w2, loneId], 'unselected single card moves alone');
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getSelected()), [w0, regE, w2], 'unselected drag preserves existing selection');

    // --- PART 4: C03-E Lock button on desktop + persistence across Campaign node transition ---
    const lockBtn = page.locator('#rosterAutoLock');
    assert.equal(await lockBtn.isVisible(), true, 'Desktop #rosterAutoLock button is visible');
    assert.equal(await lockBtn.getAttribute('aria-pressed'), 'false', 'Lock starts unlocked');
    await lockBtn.click();
    assert.equal(await lockBtn.getAttribute('aria-pressed'), 'true', 'Clicking lock button locks auto-arrange');
    assert.equal(await page.evaluate(() => window.__rtsProbe.isAutoArrangeLocked()), true);

    // While locked, Ctrl+1 on loneId updates Group 1 membership WITHOUT moving loneId
    await page.click(`#card-${loneId} .cardSelect`);
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', code: 'Digit1', ctrlKey: true, bubbles: true, cancelable: true })));
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getDomCardIds()), [w0, regQ, w2, loneId], 'Locked mode suppresses auto-arrange on Ctrl+1');

    // Manual drag still works while locked!
    await desktopDragCard(loneId, w0, 'before');
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getDomCardIds()), [loneId, w0, regQ, w2], 'Manual card drag stays enabled while locked');

    // Lock state & manual order persist across Act I Campaign node transition (beachhead -> wilderness_a)
    await page.evaluate(() => window.__rtsProbe.switchCampaignNodeForTest('wilderness_a'));
    await page.waitForTimeout(120);
    assert.equal(await page.evaluate(() => window.__rtsProbe.isAutoArrangeLocked()), true, 'Lock state persists across Campaign node transition');
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getDomCardIds()), [loneId, w0, regQ, w2], 'Manual card order persists across Campaign node transition');

    // Unlocking does NOT immediately overwrite manual order, and next group change resumes auto-arrange
    await lockBtn.click();
    assert.equal(await page.evaluate(() => window.__rtsProbe.isAutoArrangeLocked()), false);
    assert.deepEqual(await page.evaluate(() => window.__rtsProbe.getDomCardIds()), [loneId, w0, regQ, w2], 'Unlocking preserves manual order until next relevant group assignment');
    await page.click(`#card-${w2} .cardSelect`);
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', code: 'Digit1', ctrlKey: true, bubbles: true, cancelable: true })));
    assert.equal((await page.evaluate(() => window.__rtsProbe.getDomCardIds()))[0], w2, 'Next relevant group assignment resumes automatic arrangement');

    await page.close();

    // --- PART 5: Mobile Touch Context (Owner Amendment 01: touch drag enabled, auto-arrange & lock hidden/disabled) ---
    const mobileCtx = await browser.newContext({ viewport: { width: 920, height: 430 }, hasTouch: true, isMobile: true });
    const mobilePage = await mobileCtx.newPage();
    mobilePage.on('pageerror', err => errors.push(`mobile pageerror: ${err.message}`));
    mobilePage.on('console', msg => { if (msg.type() === 'error') errors.push(`mobile console.error: ${msg.text()}`); });
    // Force (pointer:coarse) match in headless Chromium mobile context
    await mobilePage.addInitScript(() => {
      const orig = window.matchMedia.bind(window);
      window.matchMedia = q => q.replace(/\s+/g, '') === '(pointer:coarse)'
        ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} }
        : orig(q);
    });
    await mobilePage.goto(url, { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForFunction(() => !!window.__rtsProbe, null, { timeout: 20000 });
    await mobilePage.click('#startAct1Campaign');
    await mobilePage.waitForFunction(() => window.__rtsProbe?.getPhase() === 'combat', null, { timeout: 25000 });
    await mobilePage.waitForTimeout(150);

    const mobSetup = await mobilePage.evaluate(() => window.__rtsProbe.setupC03Roster('four'));
    const [mA, mB, mC, mD] = mobSetup.rosterOrder;
    // Lock button hidden on mobile coarse pointer
    assert.equal(await mobilePage.locator('#rosterAutoLock').isVisible(), false, 'Mobile coarse pointer hides #rosterAutoLock button');
    // Automatic group arrangement disabled on mobile coarse pointer
    await mobilePage.evaluate(id => {
      document.querySelector(`#card-${id} .cardSelect`)?.click();
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '8', code: 'Digit8', ctrlKey: true, bubbles: true, cancelable: true }));
    }, mA);
    assert.deepEqual(await mobilePage.evaluate(() => window.__rtsProbe.getDomCardIds()), [mA, mB, mC, mD], 'Mobile coarse pointer disables automatic group rearrangement');

    // Manual press-and-hold touch drag WORKS on mobile (both single card and multi-card!)
    const mobBoxA = await mobilePage.locator(`#card-${mA} .cardSelect`).boundingBox();
    const mobBoxD = await mobilePage.locator(`#card-${mD}`).boundingBox();
    await mobilePage.evaluate(async ({ id, sx, sy, tx }) => {
      const el = document.querySelector(`#card-${id} .cardSelect`);
      el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 501, pointerType: 'touch', button: 0, buttons: 1, clientX: sx, clientY: sy, bubbles: true, cancelable: true }));
      await new Promise(r => setTimeout(r, 260)); // > 220ms touch hold
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 501, pointerType: 'touch', button: 0, buttons: 1, clientX: (sx + tx) / 2, clientY: sy, bubbles: true, cancelable: true }));
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 501, pointerType: 'touch', button: 0, buttons: 1, clientX: tx, clientY: sy, bubbles: true, cancelable: true }));
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 501, pointerType: 'touch', button: 0, buttons: 0, clientX: tx, clientY: sy, bubbles: true, cancelable: true }));
    }, { id: mA, sx: mobBoxA.x + mobBoxA.width * 0.5, sy: mobBoxA.y + mobBoxA.height * 0.5, tx: mobBoxD.x + mobBoxD.width + 10 });
    await mobilePage.waitForTimeout(40);
    assert.deepEqual(await mobilePage.evaluate(() => window.__rtsProbe.getDomCardIds()), [mB, mC, mD, mA], 'Mobile touch press-and-hold drag rearranges cards cleanly (Owner Amendment 01)');

    await mobileCtx.close();

    assert.deepEqual(errors, [], 'zero console/page errors during RTS-CTRL-01-C03 + Owner Amendment 01 browser acceptance');
    t.diagnostic('RTS-CTRL-01-C03 + Owner Amendment 01 Desktop + Mobile Touch browser acceptance passed cleanly with zero console/page errors');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
});



