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
  isPaused: () => !!state?.paused,
  getGesture: () => cameraGesture ? { boxSelect: !!cameraGesture.boxSelect, groupTarget: !!cameraGesture.groupTarget, dragged: !!cameraGesture.dragged } : null,
  getSelected: () => [...selectedSquadIds].sort((a,b) => a - b),
  getCamera: () => ({ x: cameraRig.x, z: cameraRig.z }),
  getSquads: () => state.squads.map(s => ({ id: s.id, x: s.x, z: s.z, routeLen: s.route.length, tacticalOrder: s.tacticalOrder || null, orderQueue: s.orderQueue || [] })),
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
