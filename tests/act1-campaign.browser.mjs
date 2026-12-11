import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {after,before,test} from 'node:test';
import {buildName,chromium,fixtureBoot,launchOptions} from './silhouette-fixture.mjs';

const three=process.env.THREE_BUILD_DIR||dirname(createRequire(import.meta.url).resolve('three'));
const dist=new URL('../dist/',import.meta.url).pathname;

const probe=`
 let campFreezeLoop=false;
 const origScheduleFrame=scheduleFrame;
 scheduleFrame=()=>{if(!campFreezeLoop)origScheduleFrame();};
 window.__campProbe={
  getState:()=>state,
  getCampaign:()=>exportCampaignLedgerSnapshot(),
  getMap:()=>({activeMapId,W,H}),
  getCamera:()=>({...cameraRig,follow:cameraFollow.active,edgePointer:{...desktopEdgePointer}}),
  getDesktopCameraConfig:()=>getDesktopCameraConfig(),
  setDesktopCameraConfig:patch=>setDesktopCameraConfig(patch),
  getVirtualCursor:()=>({...virtualCursor,hoverId:virtualCursor.hoverEl?.id||null,elHidden:$('virtualRtsCursor')?.hidden??true}),
  setVirtualCursorPos:(x,y)=>setVirtualCursorPosition(x,y),
  projectUnit:id=>{const s=squadById(id);if(!s)return null;const p=project(s.x,terrain(s.x,s.z)+.63,s.z);return {x:p.x,y:p.y};},
  requestConfinement:(reason,clear)=>requestFullscreenCursorConfinement(reason,clear),
  releaseConfinement:reason=>releaseFullscreenCursorConfinement(reason),
  handlePointerLockChange:()=>handlePointerLockChange(),
  getFocusState:()=>({active:!!viewerFocusSession(),keys:[...focusView.keys]}),
  getWasdKeys:()=>typeof desktopCameraKeys!=='undefined'?[...desktopCameraKeys]:[],
  setCameraYaw:yaw=>{cameraRig.yaw=yaw;updateCameraPose();syncHUD();render();},
  toggleFollow:()=>toggleCameraFollow(),
  downSquad:id=>{const s=squadById(id);if(s)enterArmyDBNO(s);syncHUD();render();},
  recruitLone:()=>{act1Campaign.walletByOwner[0]=Math.max(act1Campaign.walletByOwner[0]||0,30);campaignSyncSharedWalletsToNode();const r=campaignRecruit(0,'lone:vanguard');syncHUD();render();return r;},
  getControlGroups:()=>({
   g3:controlGroupMembers(3),
   g5:controlGroupMembers(5),
   selected:[...selectedSquadIds]
  }),
  assignGroup(n,ids){replaceViewerSelection(ids,ids[0]);return assignControlGroup(n);},
  stepCamera(steps=20,dt=.05){for(let i=0;i<steps;i++)stepCameraFollow(dt);syncHUD();render();},
  setFreeze(on){campFreezeLoop=!!on;if(!campFreezeLoop)origScheduleFrame();},
  renderNow(){syncHUD();render();},
  stepSim(seconds,dt=.05){
   const wasPaused=state.paused;state.paused=false;
   let rem=seconds;
   while(rem>1e-9){const d=Math.min(dt,rem);update(d,d);rem-=d;}
   state.paused=wasPaused;
   syncHUD();render();
  },
  moveAllOwned(x,z,owner=0){
   let i=0;
   for(const s of state.squads){
    if(s.owner===owner&&!s.retired){s.x=x+(i%2)*.4;s.z=z+Math.floor(i/2)*.4;s.route=[];s.lastCombatAt=-999;i++;}
   }
   syncHUD();render();
  },
  killObjectiveEnemies(objId){
   for(const e of state.enemies)if(e.pcObjectiveId===objId&&e.hp>0)hurt(e,e.hp+1000);
   syncHUD();render();
  },
  killSiteEnemies(siteId){
   for(const e of state.enemies)if(e.pcSiteId===siteId&&e.hp>0)hurt(e,e.hp+1000);
   syncHUD();render();
  }
 };
`;

function instrumentSolo(html){
 const boot=fixtureBoot(html);
 const end=boot+'\n})();';
 assert(html.includes(end),'expected build boot footer');
 return html
  .replaceAll('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js','/three/three.module.js')
  .replace(end,`${probe}\n${boot}\n})();`);
}

let server,baseUrl,browser;

before(async()=>{
 const rawHtml=await readFile(join(dist,buildName),'utf8');
 const html=instrumentSolo(rawHtml);
 const threeMod=await readFile(join(three,'three.module.js'));
 const threeCore=await readFile(join(three,'three.core.js'));
 const embedHtml=`<!doctype html><html><body style="margin:0;padding:40px;background:#111"><div id="outerPad" style="height:24px;color:#fff">Host Page</div><iframe id="gameFrame" src="/" width="860" height="500" style="border:0;display:block"></iframe></body></html>`;
 const embedRestrictedHtml=`<!doctype html><html><body style="margin:0;padding:40px;background:#111"><div id="outerPad" style="height:24px;color:#fff">Sandboxed Host</div><iframe id="gameFrame" src="/" sandbox="allow-scripts allow-same-origin" width="860" height="500" style="border:0;display:block"></iframe></body></html>`;
 server=http.createServer((req,res)=>{
  if(req.url==='/'||req.url.startsWith('/?')){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
   res.end(html);
  }else if(req.url==='/embed'){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
   res.end(embedHtml);
  }else if(req.url==='/embed-restricted'){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
   res.end(embedRestrictedHtml);
  }else if(req.url==='/three/three.module.js'){
   res.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});
   res.end(threeMod);
  }else if(req.url==='/three/three.core.js'){
   res.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});
   res.end(threeCore);
  }else if(req.url==='/favicon.ico'){
   res.writeHead(204);res.end();
  }else{
   res.writeHead(404);res.end('Not found');
  }
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 baseUrl=`http://127.0.0.1:${server.address().port}`;
 browser=await chromium.launch(launchOptions);
});

after(async()=>{
 if(browser)await browser.close();
 if(server)await new Promise(resolve=>server.close(resolve));
});

test('ACT-I-01A browser: launch Act I from menu, non-pausing upgrades, camp recruit, full 3-node travel & Act I departure',async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',err=>errors.push(String(err)));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#startAct1Campaign',{state:'visible'});

 // Launch Act I Campaign from main menu
 await page.click('#startAct1Campaign');
 await page.waitForSelector('#campaignPanel',{state:'visible'});
 await page.evaluate(()=>window.__campProbe.setFreeze(true));

 const initial=await page.evaluate(()=>({
  map:window.__campProbe.getMap(),
  camp:window.__campProbe.getCampaign(),
  paused:window.__campProbe.getState().paused,
  stageTitle:document.getElementById('stageTitle').textContent,
  trackerVisible:!document.getElementById('objectiveTracker').hidden,
  panelVisible:!document.getElementById('campaignPanel').hidden
 }));
 assert.equal(initial.map.W,41);
 assert.equal(initial.map.H,21);
 assert.equal(initial.camp.viewerNodeId,'beachhead');
 assert.equal(initial.paused,false);
 assert.equal(initial.trackerVisible,true);
 assert.equal(initial.panelVisible,true);
 assert.match(initial.stageTitle,/BEACHHEAD/i);

 // Purchase non-pausing Field Upgrade (+1 ATK) via real HUD button
 await page.click('[data-camp-upgrade="atk"]');
 const afterUpg=await page.evaluate(()=>({
  paused:window.__campProbe.getState().paused,
  atkStacks:window.__campProbe.getCampaign().progressionByOwner[0].atk
 }));
 assert.equal(afterUpg.paused,false,'clicking field upgrade must not pause gameplay');
 assert.equal(afterUpg.atkStacks,1);

 // Capture Beachhead mandatory Landing Ridge -> opens Route Selection overlay!
 await page.evaluate(()=>{
  window.__campProbe.killObjectiveEnemies('bh-ridge');
  window.__campProbe.moveAllOwned(21,10);
  window.__campProbe.stepSim(10);
 });
 await page.waitForSelector('#routeSelectionOverlay:not([hidden])',{state:'visible'});
 assert.equal(await page.isDisabled('#routeConfirmBtn'),true,'C02-05: Confirm disabled before draft selection');
 await page.click('[data-route-choice="wilderness_a"]');
 assert.equal(await page.isVisible('#routeSelectionOverlay'),true,'C02-05: card click selects draft without committing');
 await page.click('#routeConfirmBtn');
 await page.waitForFunction(()=>document.getElementById('routeSelectionOverlay')?.hidden===true,null,{timeout:5000});
 // Rally at Beachhead East Extraction (37,10) and click Travel -> Wilderness A button
 await page.evaluate(()=>{
  window.__campProbe.moveAllOwned(37,10);
  window.__campProbe.stepSim(.1);
 });
 await page.click('[data-travel-target="wilderness_a"]');
 await page.evaluate(()=>window.__campProbe.renderNow());
 const onWilderness=await page.evaluate(()=>({
  map:window.__campProbe.getMap(),
  node:window.__campProbe.getCampaign().viewerNodeId,
  stageTitle:document.getElementById('stageTitle').textContent
 }));
 assert.equal(onWilderness.node,'wilderness_a');
 assert.equal(onWilderness.map.W,55);
 assert.equal(onWilderness.map.H,25);
 assert.match(onWilderness.stageTitle,/WILDERNESS/i);

 // Recruit Mira at Wilderness West Extraction via real HUD button (armies arrive at x=7, within camp radius 3.8 of wla-west-extract (4,12)!)
 await page.click('[data-camp-recruit="hero:healer"]');
 const afterRecruit=await page.evaluate(()=>window.__campProbe.getState().squads.map(s=>s.id));
 assert.deepEqual(afterRecruit,[0,1,2]);

 // Capture Wilderness A Woodland Crossing -> unlocks Eastern Front (single onward destination, no route vote)
 await page.evaluate(()=>{
  window.__campProbe.killObjectiveEnemies('wla-crossing');
  window.__campProbe.moveAllOwned(40,12);
  window.__campProbe.stepSim(10);
  window.__campProbe.moveAllOwned(50,12);
  window.__campProbe.stepSim(.1);
 });
 await page.click('[data-travel-target="eastern_front"]');
 await page.evaluate(()=>window.__campProbe.renderNow());
 const onOutpost=await page.evaluate(()=>({
  map:window.__campProbe.getMap(),
  node:window.__campProbe.getCampaign().viewerNodeId
 }));
 assert.equal(onOutpost.node,'eastern_front');
 assert.equal(onOutpost.map.W,51);
 assert.equal(onOutpost.map.H,25);

 // Secure BOTH Forward Outpost mandatory objectives -> Act I Departure unlocks without ending battlefield
 await page.evaluate(()=>{
  window.__campProbe.killObjectiveEnemies('fo-gate');
  window.__campProbe.killObjectiveEnemies('fo-citadel');
  window.__campProbe.moveAllOwned(24,14);
  window.__campProbe.stepSim(8);
  window.__campProbe.moveAllOwned(40,12);
  window.__campProbe.stepSim(11);
 });
 const preDepart=await page.evaluate(()=>({
  ended:window.__campProbe.getState().ended,
  actComplete:window.__campProbe.getCampaign().actComplete
 }));
 assert.equal(preDepart.actComplete,true);
 assert.equal(preDepart.ended,false,'securing Forward Outpost leaves battlefield open until departure');

 // Rally at Departure Boundary (47,12) and click Depart button
 await page.evaluate(()=>{
  window.__campProbe.moveAllOwned(47,12);
  window.__campProbe.stepSim(.1);
 });
 await page.click('#campCompleteActBtn');
 const finished=await page.evaluate(()=>({
  ended:window.__campProbe.getState().ended,
  win:window.__campProbe.getState().win,
  endTitle:document.getElementById('endTitle').textContent
 }));
 assert.equal(finished.ended,true);
 assert.equal(finished.win,true);
 assert.match(finished.endTitle,/Act I/i);
 assert.deepEqual(errors,[],'expected zero browser/console errors across full Act I campaign playthrough');
 await page.close();
});

test('ACT-I-01A-C01 browser: persistent control groups, connected east Beachhead return, desktop edge pan & middle-mouse drag (standalone + iframe)',async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',err=>errors.push(String(err)));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#startAct1Campaign',{state:'visible'});
 await page.click('#startAct1Campaign');
 await page.waitForSelector('#campaignPanel',{state:'visible'});
 await page.evaluate(()=>window.__campProbe.setFreeze(true));

 // C01-A & C01-B: Assign Group 3 = [0], Group 5 = [1]; unlock Wilderness A via route choice & travel Beachhead -> Wilderness A -> Beachhead
 await page.evaluate(()=>{
  window.__campProbe.assignGroup(3,[0]);
  window.__campProbe.assignGroup(5,[1]);
  window.__campProbe.killObjectiveEnemies('bh-ridge');
  window.__campProbe.moveAllOwned(21,10);
  window.__campProbe.stepSim(10);
 });
 await page.waitForSelector('#routeSelectionOverlay:not([hidden])',{state:'visible'});
 await page.click('[data-route-choice="wilderness_a"]');
 await page.click('#routeConfirmBtn');
 await page.waitForFunction(()=>document.getElementById('routeSelectionOverlay')?.hidden===true,null,{timeout:5000});
 await page.evaluate(()=>{
  window.__campProbe.moveAllOwned(37,10);
  window.__campProbe.stepSim(.1);
 });
 await page.click('[data-travel-target="wilderness_a"]');
 await page.evaluate(()=>window.__campProbe.renderNow());
 const onWl=await page.evaluate(()=>({
  groups:window.__campProbe.getControlGroups(),
  squads:window.__campProbe.getState().squads.map(s=>({id:s.id,x:s.x,z:s.z})),
  btnDisabled:document.querySelector('[data-travel-target="beachhead"]')?.disabled
 }));
 assert.deepEqual(onWl.groups.g3,[0],'Group 3 preserved on Wilderness');
 assert.deepEqual(onWl.groups.g5,[1],'Group 5 preserved on Wilderness');
 assert.equal(onWl.btnDisabled,true,'immediate accidental return travel disabled on arrival');

 // Step past arrival cooldown, enter wla-west-extract (4,12), and return to Beachhead
 await page.evaluate(()=>{
  window.__campProbe.stepSim(1.6);
  window.__campProbe.moveAllOwned(4,12);
  window.__campProbe.stepSim(.1);
 });
 await page.click('[data-travel-target="beachhead"]');
 await page.evaluate(()=>window.__campProbe.renderNow());
 const backOnBh=await page.evaluate(()=>({
  groups:window.__campProbe.getControlGroups(),
  squads:window.__campProbe.getState().squads.map(s=>({id:s.id,x:s.x,z:s.z})),
  cam:window.__campProbe.getCamera(),
  btnDisabled:document.querySelector('[data-travel-target="wilderness_a"]')?.disabled
 }));
 assert.deepEqual(backOnBh.groups.g3,[0],'Group 3 preserved after returning to Beachhead');
 assert.deepEqual(backOnBh.groups.g5,[1],'Group 5 preserved after returning to Beachhead');
 assert.ok(backOnBh.squads.every(s=>s.x>=31&&s.x<=35),'Wilderness -> Beachhead lands near Beachhead eastern extraction (not x=4 landing)');
 assert.ok(backOnBh.cam.x>8,'Camera snapped directly to Beachhead eastern arrival side');
 assert.equal(backOnBh.btnDisabled,true,'immediate return travel prevented on Beachhead arrival');

 // C01-C Standalone: Mouse edge panning (no pointer lock!), middle-mouse drag, and safe cancellation
 const camStart=await page.evaluate(()=>{
  const c=window.__campProbe.getCamera();
  return {x:c.x,z:c.z};
 });
 // Move pointer to unobstructed left edge of canvas -> edge pan moves camera west
 await page.mouse.move(6,560);
 await page.evaluate(()=>window.__campProbe.stepCamera(12,.05));
 const camAfterEdge=await page.evaluate(()=>window.__campProbe.getCamera());
 assert.ok(camAfterEdge.x<camStart.x-0.5,'left-edge mouse hover pans camera west without pointer lock');

 // Hover over #campaignPanel -> cancels edge pan cleanly!
 const panelBox=await page.locator('#campaignPanel').boundingBox();
 await page.mouse.move(panelBox.x+10,panelBox.y+10);
 const beforeHudHover=await page.evaluate(()=>window.__campProbe.getCamera().x);
 await page.evaluate(()=>window.__campProbe.stepCamera(6,.05));
 const afterHudHover=await page.evaluate(()=>window.__campProbe.getCamera().x);
 assert.equal(afterHudHover,beforeHudHover,'hovering HUD panel cancels edge pan');

 // Middle-mouse drag pans camera smoothly without issuing any squad movement route
 await page.mouse.move(600,360);
 const preMid=await page.evaluate(()=>({
  cam:window.__campProbe.getCamera(),
  routes:window.__campProbe.getState().squads.map(s=>s.route.length)
 }));
 await page.mouse.down({button:'middle'});
 await page.mouse.move(480,320,{steps:6});
 await page.mouse.up({button:'middle'});
 const postMid=await page.evaluate(()=>({
  cam:window.__campProbe.getCamera(),
  routes:window.__campProbe.getState().squads.map(s=>s.route.length)
 }));
 assert.ok(Math.hypot(postMid.cam.x-preMid.cam.x,postMid.cam.z-preMid.cam.z)>0.5,'middle-mouse drag pans camera');
 assert.deepEqual(postMid.routes,preMid.routes,'middle-mouse drag never issues unit move orders');
 assert.equal(await page.evaluate(()=>document.pointerLockElement),null,'pointer lock is never required');
 assert.deepEqual(errors,[],'zero standalone console/page errors');
 await page.close();

 // C01-C Embedded iframe verification: viewport-relative edge pan + middle drag + safe exit into outer page
 const embedPage=await browser.newPage({viewport:{width:1280,height:720}});
 const embedErrors=[];
 embedPage.on('pageerror',err=>embedErrors.push(String(err)));
 embedPage.on('console',msg=>{if(msg.type()==='error')embedErrors.push(msg.text());});
 await embedPage.goto(`${baseUrl}/embed`,{waitUntil:'domcontentloaded'});
 const frame=embedPage.frameLocator('#gameFrame');
 await frame.locator('#startAct1Campaign').waitFor({state:'visible'});
 await frame.locator('#startAct1Campaign').click();
 await frame.locator('#campaignPanel').waitFor({state:'visible'});
 const gameFrame=embedPage.frames().find(f=>f.url().startsWith(`${baseUrl}/`)&&!f.url().includes('/embed'));
 assert.ok(gameFrame,'embedded game iframe loaded');
 await gameFrame.evaluate(()=>window.__campProbe.setFreeze(true));
 const iframeBox=await embedPage.locator('#gameFrame').boundingBox();

 // Edge pan inside iframe (bottom-left/right edge relative to iframe rect, NOT outer window!)
 const iframeStartX=await gameFrame.evaluate(()=>window.__campProbe.getCamera().x);
 await embedPage.mouse.move(iframeBox.x+iframeBox.width-6,iframeBox.y+iframeBox.height/2);
 await gameFrame.evaluate(()=>window.__campProbe.stepCamera(10,.05));
 const iframeAfterRight=await gameFrame.evaluate(()=>window.__campProbe.getCamera().x);
 assert.ok(iframeAfterRight>iframeStartX+0.5,'iframe right-edge hover pans camera relative to iframe viewport');

 // Moving cursor out of iframe onto outer host page cancels edge pan immediately!
 await embedPage.mouse.move(10,10);
 const iframeOutBefore=await gameFrame.evaluate(()=>window.__campProbe.getCamera().x);
 await gameFrame.evaluate(()=>window.__campProbe.stepCamera(8,.05));
 const iframeOutAfter=await gameFrame.evaluate(()=>window.__campProbe.getCamera().x);
 assert.equal(iframeOutAfter,iframeOutBefore,'leaving iframe into outer page cancels edge pan');

 // Middle-mouse drag inside iframe
 const iframeMidBefore=await gameFrame.evaluate(()=>window.__campProbe.getCamera());
 await embedPage.mouse.move(iframeBox.x+430,iframeBox.y+250);
 await embedPage.mouse.down({button:'middle'});
 await embedPage.mouse.move(iframeBox.x+320,iframeBox.y+210,{steps:6});
 await embedPage.mouse.up({button:'middle'});
 const iframeMidAfter=await gameFrame.evaluate(()=>window.__campProbe.getCamera());
 assert.ok(Math.hypot(iframeMidAfter.x-iframeMidBefore.x,iframeMidAfter.z-iframeMidBefore.z)>0.5,'middle-mouse drag works inside embedded iframe');
 assert.deepEqual(embedErrors,[],'zero embedded iframe console/page errors');
 await embedPage.close();
});

test('ACT-I-01A-C02 browser: Graphics & Camera persistence, independent drag sensitivity, virtual RTS cursor confinement (HUD/selection/commands/Escape/blur/exit), and sandboxed iframe fallback',async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',err=>errors.push(String(err)));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#startAct1Campaign',{state:'visible'});

 // 1) Graphics & Camera settings UI defaults + real localStorage persistence across reload
 await page.click('#graphicsSettings1');
 await page.waitForSelector('#graphicsDialog[open]');
 const initialUi=await page.evaluate(()=>({
  confineChecked:document.getElementById('fullscreenConfineToggle').checked,
  dragVal:document.getElementById('dragSensitivity').value,
  edgeVal:document.getElementById('edgePanSpeed').value
 }));
 assert.equal(initialUi.confineChecked,true,'fullscreen cursor confinement enabled by default in UI');
 assert.equal(initialUi.dragVal,'1','default drag sensitivity is 1.0x');
 assert.equal(initialUi.edgeVal,'13.5','default edge pan speed retained');

 const setRange=async(selector,val)=>{
  await page.evaluate(({sel,v})=>{
   const el=document.querySelector(sel);
   el.value=String(v);
   el.dispatchEvent(new Event('input',{bubbles:true}));
   el.dispatchEvent(new Event('change',{bubbles:true}));
  },{sel:selector,v:val});
 };

 await setRange('#edgePanSpeed',42.5);
 await page.selectOption('#dragSensitivity','1.9');
 await page.uncheck('#fullscreenConfineToggle');
 const liveLabel=await page.textContent('#edgePanSpeedValue');
 assert.equal(liveLabel,'42.5','edgePanSpeed slider displays live value immediately');
 await page.click('#graphicsDialog button[type="submit"]');

 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForSelector('#startAct1Campaign',{state:'visible'});
 await page.click('#graphicsSettings1');
 await page.waitForSelector('#graphicsDialog[open]');
 const persistedUi=await page.evaluate(()=>({
  confineChecked:document.getElementById('fullscreenConfineToggle').checked,
  dragVal:document.getElementById('dragSensitivity').value,
  edgeVal:document.getElementById('edgePanSpeed').value,
  edgeLabel:document.getElementById('edgePanSpeedValue').textContent
 }));
 assert.equal(persistedUi.confineChecked,false,'fullscreenConfineToggle persisted across reload');
 assert.equal(persistedUi.dragVal,'1.9','dragSensitivity persisted across reload');
 assert.equal(persistedUi.edgeVal,'42.5','continuous edgePanSpeed persisted across reload');
 assert.equal(persistedUi.edgeLabel,'42.5','live edgePanSpeed value label persisted across reload');

 // Restore confinement enabled and enter Act I Campaign
 await page.check('#fullscreenConfineToggle');
 await setRange('#edgePanSpeed',13.5);
 await page.click('#graphicsDialog button[type="submit"]');
 await page.click('#startAct1Campaign');
 await page.waitForSelector('#campaignPanel',{state:'visible'});
 await page.evaluate(()=>window.__campProbe.setFreeze(true));

 // 2) Independent dragSensitivity: compare middle-mouse drag distance at 0.65x vs 1.9x with constant edgePanSpeed
 const measureDragAndEdge=async sens=>{
  await page.evaluate(s=>window.__campProbe.setDesktopCameraConfig({dragSensitivity:s,edgePanSpeed:13.5}),sens);
  await page.mouse.move(640,360);
  const preDrag=await page.evaluate(()=>window.__campProbe.getCamera());
  await page.mouse.down({button:'middle'});
  await page.mouse.move(520,360,{steps:6});
  await page.mouse.up({button:'middle'});
  const postDrag=await page.evaluate(()=>window.__campProbe.getCamera());
  const dragDist=Math.hypot(postDrag.x-preDrag.x,postDrag.z-preDrag.z);
  await page.mouse.move(6,560);
  const preEdge=await page.evaluate(()=>window.__campProbe.getCamera());
  await page.evaluate(()=>window.__campProbe.stepCamera(8,.05));
  const postEdge=await page.evaluate(()=>window.__campProbe.getCamera());
  const edgeDist=Math.hypot(postEdge.x-preEdge.x,postEdge.z-preEdge.z);
  return {dragDist,edgeDist};
 };
 const low=await measureDragAndEdge(0.65);
 const high=await measureDragAndEdge(1.9);
 assert.ok(high.dragDist>low.dragDist*2.2,'higher dragSensitivity moves camera proportionally farther on drag');
 assert.ok(Math.abs(high.edgeDist-low.edgeDist)<0.05,'changing dragSensitivity leaves edgePanSpeed unchanged');

 // 3) Bounded virtual RTS cursor under fullscreen Pointer Lock: selection, commands, HUD click, edge pan, Escape respect, blur & fullscreen exit
 const vcResult=await page.evaluate(()=>{
  const gameRoot=document.getElementById('gameRoot');
  const canvas=document.getElementById('scene');
  let mockFs=gameRoot,mockPl=null,lockCalls=0;
  Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>mockFs});
  Object.defineProperty(document,'pointerLockElement',{configurable:true,get:()=>mockPl});
  canvas.requestPointerLock=()=>{
   lockCalls++;
   mockPl=canvas;
   document.dispatchEvent(new Event('pointerlockchange'));
   return Promise.resolve();
  };
  document.exitPointerLock=()=>{
   mockPl=null;
   document.dispatchEvent(new Event('pointerlockchange'));
  };

  window.__campProbe.requestConfinement('fullscreen-enter',true);
  const activeStart=window.__campProbe.getVirtualCursor();

  // Bounded movement clamps cleanly inside viewport (with per-event spike protection)
  for(let i=0;i<8;i++)canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,pointerType:'mouse',movementX:220,movementY:-220,bubbles:true}));
  const clamped=window.__campProbe.getVirtualCursor();

  // Virtual cursor over edge pans camera
  const preEdgeX=window.__campProbe.getCamera().x;
  window.__campProbe.stepCamera(6,.05);
  const postEdgeX=window.__campProbe.getCamera().x;

  // Accurate unit selection under virtual cursor: move virtual cursor onto squad 1 and left-click
  const u1=window.__campProbe.projectUnit(1);
  window.__campProbe.setVirtualCursorPos(u1.x,u1.y);
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:2,pointerType:'mouse',button:0,buttons:1,bubbles:true,cancelable:true}));
  canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:2,pointerType:'mouse',button:0,buttons:0,bubbles:true,cancelable:true}));
  const selectedAfterClick=window.__campProbe.getControlGroups().selected;

  // HUD interaction under virtual cursor: move onto #pauseBtn, verify hover & click toggles pause cleanly!
  const pauseRect=document.getElementById('pauseBtn').getBoundingClientRect();
  const canvasRect=canvas.getBoundingClientRect();
  const pauseX=pauseRect.left-canvasRect.left+pauseRect.width/2;
  const pauseY=pauseRect.top-canvasRect.top+pauseRect.height/2;
  window.__campProbe.setVirtualCursorPos(pauseX,pauseY);
  canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:3,pointerType:'mouse',movementX:0,movementY:0,bubbles:true}));
  const overPause=window.__campProbe.getVirtualCursor();
  const pausedBefore=window.__campProbe.getState().paused;
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:3,pointerType:'mouse',button:0,buttons:1,bubbles:true,cancelable:true}));
  canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:3,pointerType:'mouse',button:0,buttons:0,bubbles:true,cancelable:true}));
  const pausedAfterHudClick=window.__campProbe.getState().paused;
  // Unpause via HUD button again
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:4,pointerType:'mouse',button:0,buttons:1,bubbles:true,cancelable:true}));
  canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:4,pointerType:'mouse',button:0,buttons:0,bubbles:true,cancelable:true}));

  // Escape unlock respects user dismissal: deactivates virtual cursor, does NOT toggle pause, and click does NOT force recapture!
  const pausedBeforeEsc=window.__campProbe.getState().paused;
  mockPl=null;
  document.dispatchEvent(new Event('pointerlockchange'));
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
  const afterEsc=window.__campProbe.getVirtualCursor();
  const pausedAfterEsc=window.__campProbe.getState().paused;
  const locksBeforeClick=lockCalls;
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:5,pointerType:'mouse',button:0,buttons:1,clientX:640,clientY:360,bubbles:true,cancelable:true}));
  canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:5,pointerType:'mouse',button:0,buttons:0,clientX:640,clientY:360,bubbles:true,cancelable:true}));
  const locksAfterClick=lockCalls;

  // Re-engage via fullscreen re-entry, then verify blur releases confinement cleanly
  window.__campProbe.requestConfinement('fullscreen-enter',true);
  const activeBeforeBlur=window.__campProbe.getVirtualCursor().active;
  window.dispatchEvent(new Event('blur'));
  const afterBlur=window.__campProbe.getVirtualCursor();

  // Re-engage then verify fullscreen exit releases confinement
  window.__campProbe.requestConfinement('canvas-click');
  const activeBeforeExit=window.__campProbe.getVirtualCursor().active;
  mockFs=null;
  document.dispatchEvent(new Event('fullscreenchange'));
  const afterFsExit=window.__campProbe.getVirtualCursor();

  return {
   activeStart,clamped,preEdgeX,postEdgeX,selectedAfterClick,
   overPause,pausedBefore,pausedAfterHudClick,
   pausedBeforeEsc,pausedAfterEsc,afterEsc,locksBeforeClick,locksAfterClick,
   activeBeforeBlur,afterBlur,activeBeforeExit,afterFsExit
  };
 });

 assert.equal(vcResult.activeStart.active,true,'virtual cursor activates in fullscreen');
 assert.equal(vcResult.activeStart.elHidden,false,'virtual cursor DOM indicator visible when confined');
 assert.equal(vcResult.clamped.x,1279,'virtual cursor clamps to right viewport bound');
 assert.equal(vcResult.clamped.y,0,'virtual cursor clamps to top viewport bound');
 assert.ok(vcResult.postEdgeX>vcResult.preEdgeX,'virtual cursor at viewport edge pans camera');
 assert.deepEqual(vcResult.selectedAfterClick,[1],'virtual cursor accurately selects squad 1');
 assert.equal(vcResult.overPause.overHud,true,'virtual cursor detects HUD element via elementFromPoint');
 assert.equal(vcResult.overPause.hoverId,'pauseBtn','virtual cursor highlights interactive HUD button');
 assert.equal(vcResult.pausedAfterHudClick,!vcResult.pausedBefore,'virtual cursor click activates HUD button');
 assert.equal(vcResult.afterEsc.active,false,'Escape releases virtual cursor');
 assert.equal(vcResult.afterEsc.userDismissed,true,'Escape sets userDismissed');
 assert.equal(vcResult.pausedAfterEsc,vcResult.pausedBeforeEsc,'Escape unlock does not spuriously toggle pause');
 assert.equal(vcResult.locksAfterClick,vcResult.locksBeforeClick,'clicking after Escape does NOT force immediate recapture');
 assert.equal(vcResult.activeBeforeBlur,true);
 assert.equal(vcResult.afterBlur.active,false,'window blur releases confinement');
 assert.equal(vcResult.activeBeforeExit,true);
 assert.equal(vcResult.afterFsExit.active,false,'fullscreen exit releases confinement');

 // 4) Preserve Camera Follow, Hero Focus, and WASD
 await page.evaluate(()=>window.__campProbe.assignGroup(1,[0]));
 await page.keyboard.press('f');
 assert.equal(await page.evaluate(()=>window.__campProbe.getCamera().follow),true,'F toggles camera follow for non-lone squad');
 await page.keyboard.press('f');
 assert.equal(await page.evaluate(()=>window.__campProbe.getCamera().follow),false,'second F exits camera follow');
 const loneRecruit=await page.evaluate(()=>{
  const res=window.__campProbe.recruitLone();
  const lone=window.__campProbe.getState().squads.find(s=>s.archetype==='lone');
  if(lone)window.__campProbe.assignGroup(2,[lone.id]);
  return {ok:!!res?.ok,loneId:lone?.id??null};
 });
 assert.equal(loneRecruit.ok,true,'recruited Lone Hero at Beachhead camp');
 await page.keyboard.press('f');
 const focusAfterF=await page.evaluate(()=>({
  stageClass:document.getElementById('stage').classList.contains('hero-focus-active'),
  focus:window.__campProbe.getFocusState()
 }));
 assert.equal(focusAfterF.stageClass,true,'Hero Focus entry preserved for Lone Hero');
 assert.equal(focusAfterF.focus.active,true,'Hero Focus session active');
 await page.keyboard.down('w');
 const keysHeld=await page.evaluate(()=>window.__campProbe.getFocusState().keys);
 assert.ok(keysHeld.includes('w'),'WASD movement key preserved in Hero Focus');
 await page.keyboard.up('w');
 await page.click('#focusExit');
 assert.equal(await page.evaluate(()=>window.__campProbe.getFocusState().active),false,'Hero Focus exits cleanly');
 assert.deepEqual(errors,[],'zero console/page errors during standalone C02 verification');
 await page.close();

 // 5) Embedded sandboxed iframe WITHOUT allow-pointer-lock -> graceful fallback with zero uncaught/app errors
 const restrictedPage=await browser.newPage({viewport:{width:1280,height:720}});
 const restrictedPageErrors=[];
 const restrictedConsoleErrors=[];
 restrictedPage.on('pageerror',err=>restrictedPageErrors.push(String(err)));
 restrictedPage.on('console',msg=>{
  if(msg.type()==='error'&&!/Blocked pointer lock/i.test(msg.text()))restrictedConsoleErrors.push(msg.text());
 });
 await restrictedPage.goto(`${baseUrl}/embed-restricted`,{waitUntil:'domcontentloaded'});
 const rFrameLoc=restrictedPage.frameLocator('#gameFrame');
 await rFrameLoc.locator('#startAct1Campaign').waitFor({state:'visible'});
 await rFrameLoc.locator('#startAct1Campaign').click();
 await rFrameLoc.locator('#campaignPanel').waitFor({state:'visible'});
 const rFrame=restrictedPage.frames().find(f=>f.url().startsWith(`${baseUrl}/`)&&!f.url().includes('/embed'));
 await rFrame.evaluate(()=>window.__campProbe.setFreeze(true));

 // Attempt confinement inside sandboxed iframe lacking allow-pointer-lock (simulated fullscreenElement -> real browser rejects requestPointerLock)
 const fallbackState=await rFrame.evaluate(async()=>{
  const gameRoot=document.getElementById('gameRoot');
  Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>gameRoot});
  window.__campProbe.requestConfinement('canvas-click',true);
  await new Promise(r=>setTimeout(r,80));
  return window.__campProbe.getVirtualCursor();
 });
 assert.equal(fallbackState.active,false,'virtual cursor stays inactive when sandboxed iframe denies Pointer Lock');
 assert.equal(fallbackState.lockDenied,true,'Pointer Lock denial marks lockDenied for clean fallback');

 // Standard edge panning and middle-mouse drag continue cleanly in sandboxed iframe!
 const rBox=await restrictedPage.locator('#gameFrame').boundingBox();
 const rStartX=await rFrame.evaluate(()=>window.__campProbe.getCamera().x);
 await restrictedPage.mouse.move(rBox.x+rBox.width-6,rBox.y+rBox.height/2);
 await rFrame.evaluate(()=>window.__campProbe.stepCamera(10,.05));
 const rAfterEdge=await rFrame.evaluate(()=>window.__campProbe.getCamera().x);
 assert.ok(rAfterEdge>rStartX+0.5,'standard viewport-relative edge pan still works after Pointer Lock denial');

 await restrictedPage.mouse.move(rBox.x+430,rBox.y+250);
 const rMidPre=await rFrame.evaluate(()=>window.__campProbe.getCamera());
 await restrictedPage.mouse.down({button:'middle'});
 await restrictedPage.mouse.move(rBox.x+320,rBox.y+220,{steps:6});
 await restrictedPage.mouse.up({button:'middle'});
 const rMidPost=await rFrame.evaluate(()=>window.__campProbe.getCamera());
 assert.ok(Math.hypot(rMidPost.x-rMidPre.x,rMidPost.z-rMidPre.z)>0.5,'middle-mouse drag still works in sandboxed iframe fallback');
 assert.deepEqual(restrictedPageErrors,[],'zero uncaught exceptions in sandboxed iframe Pointer Lock denial fallback');
 assert.deepEqual(restrictedConsoleErrors,[],'zero application console errors in sandboxed iframe Pointer Lock denial fallback');
 await restrictedPage.close();
});

test('ACT-I-01A-C03 browser: repeated fullscreen enter/exit, HUD Settings -> Graphics & Camera speed cycling, cooldown/blur races, and diagnostics',async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',err=>errors.push(String(err)));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#startAct1Campaign',{state:'visible'});
 await page.click('#startAct1Campaign');
 await page.waitForSelector('#campaignPanel',{state:'visible'});
 await page.evaluate(()=>window.__campProbe.setFreeze(true));

 // Install deterministic browser-like fullscreen & Pointer Lock controller supporting transient failures & cooldowns
 await page.evaluate(()=>{
  const gameRoot=document.getElementById('gameRoot');
  const canvas=document.getElementById('scene');
  window.__c03Mock={fs:false,pl:false,nextMode:'ok',lockCalls:0};
  Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>window.__c03Mock.fs?gameRoot:null});
  Object.defineProperty(document,'pointerLockElement',{configurable:true,get:()=>window.__c03Mock.pl?canvas:null});
  canvas.requestPointerLock=()=>{
   window.__c03Mock.lockCalls++;
   const mode=window.__c03Mock.nextMode;
   window.__c03Mock.nextMode='ok';
   if(mode==='transient'){
    const err=new Error('Transient activation/cooldown failure');err.name='NotAllowedError';
    document.dispatchEvent(new Event('pointerlockerror'));
    return Promise.reject(err);
   }
   window.__c03Mock.pl=true;
   document.dispatchEvent(new Event('pointerlockchange'));
   return Promise.resolve();
  };
  document.exitPointerLock=()=>{
   window.__c03Mock.pl=false;
   document.dispatchEvent(new Event('pointerlockchange'));
  };
 });

 // Cycle 1: Fullscreen entry with transient pointerlockerror -> must NOT poison lockDenied -> first battlefield click acquires & seeds cursor!
 const c1=await page.evaluate(async()=>{
  window.__c03Mock.fs=true;
  document.dispatchEvent(new Event('fullscreenchange'));
  window.__c03Mock.nextMode='transient';
  window.__campProbe.requestConfinement('fullscreen-enter',true);
  await new Promise(r=>setTimeout(r,20));
  const afterTransient=window.__campProbe.getVirtualCursor();
  const canvas=document.getElementById('scene');
  const rect=canvas.getBoundingClientRect();
  // Click battlefield WITHOUT pointerup (simulating Chromium stealing capture during lock activation!)
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:10,pointerType:'mouse',button:0,buttons:1,clientX:rect.left+500,clientY:rect.top+320,bubbles:true,cancelable:true}));
  const afterClick=window.__campProbe.getVirtualCursor();
  const diagAfterClick=window.__veilwardsCameraDiag();
  return {afterTransient,afterClick,diagAfterClick};
 });
 assert.equal(c1.afterTransient.lockDenied,false,'Cycle 1: transient fullscreen-enter failure does NOT poison lockDenied');
 assert.equal(c1.afterClick.active,true,'Cycle 1: battlefield click activates confinement cleanly');
 assert.equal(Math.round(c1.afterClick.x),500,'Cycle 1: virtual cursor seeds at exact clicked X');
 assert.equal(Math.round(c1.afterClick.y),320,'Cycle 1: virtual cursor seeds at exact clicked Y');
 assert.equal(c1.diagAfterClick.activePointers,0,'Cycle 1: pointerlock-enter clears in-flight pointer so edge pan never stalls');

 // Cycle 2: While confined, open #hudSettings & click #graphicsSettings0 via VIRTUAL CURSOR (capture pointerdown fix!)
 const c2DialogOpened=await page.evaluate(()=>{
  const canvas=document.getElementById('scene');
  const cRect=canvas.getBoundingClientRect();
  const sumRect=document.querySelector('#hudSettings > summary').getBoundingClientRect();
  window.__campProbe.setVirtualCursorPos(sumRect.left-cRect.left+sumRect.width/2,sumRect.top-cRect.top+sumRect.height/2);
  canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:11,pointerType:'mouse',movementX:0,movementY:0,bubbles:true}));
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:11,pointerType:'mouse',button:0,buttons:1,bubbles:true,cancelable:true}));
  canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:11,pointerType:'mouse',button:0,buttons:0,bubbles:true,cancelable:true}));
  const settingsOpened=document.getElementById('hudSettings').open;
  const gRect=document.getElementById('graphicsSettings0').getBoundingClientRect();
  window.__campProbe.setVirtualCursorPos(gRect.left-cRect.left+gRect.width/2,gRect.top-cRect.top+gRect.height/2);
  canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:12,pointerType:'mouse',movementX:0,movementY:0,bubbles:true}));
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:12,pointerType:'mouse',button:0,buttons:1,bubbles:true,cancelable:true}));
  canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:12,pointerType:'mouse',button:0,buttons:0,bubbles:true,cancelable:true}));
  return {
   settingsOpened,
   settingsClosedOnDialog:!document.getElementById('hudSettings').open,
   dialogOpen:document.getElementById('graphicsDialog').open,
   vcActive:window.__campProbe.getVirtualCursor().active,
   diagTextLen:document.getElementById('cameraDiagOutput').textContent.length
  };
 });
 assert.equal(c2DialogOpened.settingsOpened,true,'virtual cursor opens #hudSettings');
 assert.equal(c2DialogOpened.dialogOpen,true,'virtual cursor clicks #graphicsSettings0 inside #hudSettings without premature close');
 assert.equal(c2DialogOpened.settingsClosedOnDialog,true,'opening #graphicsDialog closes #hudSettings so top-right edge is unobstructed');
 assert.equal(c2DialogOpened.vcActive,false,'opening #graphicsDialog releases confinement');
 assert.ok(c2DialogOpened.diagTextLen>40,'camera diagnostics populate inside #graphicsDialog');
 await page.click('#graphicsDialog button[type="submit"]');

 // Repeated settings cycling (4 rounds): open Graphics -> change edgePanSpeed & dragSensitivity -> Done -> verify edge pan works IMMEDIATELY!
 const speedCycle=[
  {speed:'9',drag:'0.65'},
  {speed:'18.5',drag:'1.9'},
  {speed:'13.5',drag:'1'},
  {speed:'55.5',drag:'1.45'}
 ];
 const edgeDeltas=[];
 for(let i=0;i<speedCycle.length;i++){
  await page.click('#hudSettings > summary');
  await page.click('#graphicsSettings0');
  await page.waitForSelector('#graphicsDialog[open]');
  await page.evaluate(v=>{
   const el=document.getElementById('edgePanSpeed');
   el.value=String(v);
   el.dispatchEvent(new Event('input',{bubbles:true}));
   el.dispatchEvent(new Event('change',{bubbles:true}));
  },speedCycle[i].speed);
  await page.selectOption('#dragSensitivity',speedCycle[i].drag);
  await page.click('#graphicsDialog button[type="submit"]');
  await page.waitForFunction(()=>!document.getElementById('graphicsDialog').open);

  const settingsStillOpen=await page.evaluate(()=>document.getElementById('hudSettings').open);
  assert.equal(settingsStillOpen,false,`Round ${i}: #hudSettings closed after Done`);

  // Alternate right & left viewport edges WITHOUT touching edgePanToggle -> must edge-pan immediately!
  const goRight=i%2===0;
  await page.mouse.move(goRight?1275:4,560);
  const preX=await page.evaluate(()=>window.__campProbe.getCamera().x);
  await page.evaluate(()=>window.__campProbe.stepCamera(3,.05));
  const postX=await page.evaluate(()=>window.__campProbe.getCamera().x);
  const delta=goRight?(postX-preX):(preX-postX);
  assert.ok(delta>0.2,`Round ${i} (speed=${speedCycle[i].speed}): edge pan works immediately after changing speed`);
  edgeDeltas.push(delta);
 }
 assert.ok(edgeDeltas[1]>edgeDeltas[0]*1.6,'Fast edge-pan speed moves faster than Slow after repeated dialog changes');
 assert.ok(edgeDeltas[3]>edgeDeltas[1]*2.2,'3x max (55.5) slider speed moves dramatically faster than classic Fast (18.5)');

 // Cycle 3: Post-dialog cooldown rejection on 1st click must NOT poison lockDenied; 2nd click re-confines cleanly!
 const c3=await page.evaluate(async()=>{
  const canvas=document.getElementById('scene');
  const rect=canvas.getBoundingClientRect();
  window.__c03Mock.nextMode='transient';
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:30,pointerType:'mouse',button:0,buttons:1,clientX:rect.left+640,clientY:rect.top+360,bubbles:true,cancelable:true}));
  canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:30,pointerType:'mouse',button:0,buttons:0,clientX:rect.left+640,clientY:rect.top+360,bubbles:true,cancelable:true}));
  await new Promise(r=>setTimeout(r,20));
  const afterCooldownFail=window.__campProbe.getVirtualCursor();
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:31,pointerType:'mouse',button:0,buttons:1,clientX:rect.left+640,clientY:rect.top+360,bubbles:true,cancelable:true}));
  canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:31,pointerType:'mouse',button:0,buttons:0,clientX:rect.left+640,clientY:rect.top+360,bubbles:true,cancelable:true}));
  const afterSecondClick=window.__campProbe.getVirtualCursor();

  // Async blur race: pointerlockchange fires BEFORE window.blur -> userDismissed rolls back -> refocus & click re-confines!
  window.__c03Mock.pl=false;
  document.dispatchEvent(new Event('pointerlockchange'));
  window.dispatchEvent(new Event('blur'));
  const afterBlurRace=window.__campProbe.getVirtualCursor();
  window.dispatchEvent(new Event('focus'));
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:32,pointerType:'mouse',button:0,buttons:1,clientX:rect.left+600,clientY:rect.top+340,bubbles:true,cancelable:true}));
  const afterRefocusClick=window.__campProbe.getVirtualCursor();

  // Deliberate Escape release -> userDismissed stays true -> click does NOT recapture -> fullscreen exit/re-enter restores eligibility!
  const pausedPreEsc=window.__campProbe.getState().paused;
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
  const afterEsc=window.__campProbe.getVirtualCursor();
  const pausedPostEsc=window.__campProbe.getState().paused;
  const callsPreClick=window.__c03Mock.lockCalls;
  canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:33,pointerType:'mouse',button:0,buttons:1,clientX:rect.left+600,clientY:rect.top+340,bubbles:true,cancelable:true}));
  const callsPostClick=window.__c03Mock.lockCalls;

  // Exit fullscreen then re-enter fullscreen -> confinement re-arms cleanly!
  window.__c03Mock.fs=false;
  document.dispatchEvent(new Event('fullscreenchange'));
  window.__c03Mock.fs=true;
  document.dispatchEvent(new Event('fullscreenchange'));
  window.__campProbe.requestConfinement('fullscreen-enter',true);
  const afterFsReenter=window.__campProbe.getVirtualCursor();
  const finalDiag=window.__veilwardsCameraDiag();
  return {
   afterCooldownFail,afterSecondClick,afterBlurRace,afterRefocusClick,
   pausedPreEsc,pausedPostEsc,afterEsc,callsPreClick,callsPostClick,afterFsReenter,finalDiag
  };
 });

 assert.equal(c3.afterCooldownFail.lockDenied,false,'post-dialog cooldown failure does NOT poison lockDenied');
 assert.equal(c3.afterSecondClick.active,true,'next click acquires confinement without toggling Graphics & Camera');
 assert.equal(c3.afterBlurRace.userDismissed,false,'async pointerlockchange-before-blur rolls back accidental userDismissed');
 assert.equal(c3.afterRefocusClick.active,true,'refocus + click cleanly re-confines after blur race');
 assert.equal(c3.afterEsc.active,false,'deliberate Escape unlocks confinement');
 assert.equal(c3.afterEsc.userDismissed,true,'deliberate Escape preserves userDismissed');
 assert.equal(c3.pausedPostEsc,c3.pausedPreEsc,'deliberate Escape does not toggle pause');
 assert.equal(c3.callsPostClick,c3.callsPreClick,'clicking after deliberate Escape does NOT force immediate recapture');
 assert.equal(c3.afterFsReenter.active,true,'exiting and re-entering fullscreen restores confinement cleanly');
 assert.ok(c3.finalDiag.events.length>=8,'diagnostics recorded full lifecycle transition trail');
 assert.deepEqual(errors,[],'zero console/page errors across repeated C03 lifecycle verification');
 await page.close();
});

test('ACT-I-01B-C01 browser: WASD RTS camera navigation, diagonal normalization, rotated yaw, Camera Follow cancellation, Hero Focus separation, speed sliders, and capture-zone DBNO rescue',async()=>{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];
 page.on('pageerror',err=>errors.push(String(err)));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#startAct1Campaign',{state:'visible'});

 // 1) Verify Graphics & Camera dialog exposes strictly 1 button (RUI-01 contract) + both continuous sliders + WASD toggle enabled by default
 await page.click('#graphicsSettings1');
 await page.waitForSelector('#graphicsDialog[open]');
 const dialogState=await page.evaluate(()=>({
  buttonCount:document.querySelectorAll('#graphicsDialog button').length,
  edgeType:document.getElementById('edgePanSpeed').type,
  edgeMax:Number(document.getElementById('edgePanSpeed').max),
  wasdChecked:document.getElementById('wasdPanToggle').checked,
  wasdType:document.getElementById('wasdPanSpeed').type,
  wasdVal:document.getElementById('wasdPanSpeed').value,
  wasdLabel:document.getElementById('wasdPanSpeedValue').textContent
 }));
 assert.equal(dialogState.buttonCount,1,'#graphicsDialog keeps single Close/Done button (responsive UI contract)');
 assert.equal(dialogState.edgeType,'range','#edgePanSpeed is a continuous range slider');
 assert.equal(dialogState.edgeMax,55.5,'#edgePanSpeed max extends to 3x classic Fast (55.5)');
 assert.equal(dialogState.wasdChecked,true,'WASD camera navigation enabled by default');
 assert.equal(dialogState.wasdType,'range','#wasdPanSpeed is an independent continuous range slider');
 assert.equal(dialogState.wasdLabel,'16.0','WASD speed slider displays live value');

 // Adjust WASD speed via slider -> verify live readout & persistence across reload
 await page.evaluate(()=>{
  const el=document.getElementById('wasdPanSpeed');
  el.value='32';
  el.dispatchEvent(new Event('input',{bubbles:true}));
  el.dispatchEvent(new Event('change',{bubbles:true}));
 });
 assert.equal(await page.textContent('#wasdPanSpeedValue'),'32.0','WASD live value updates immediately');
 await page.click('#graphicsDialog button[type="submit"]');

 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForSelector('#startAct1Campaign',{state:'visible'});
 await page.click('#graphicsSettings1');
 await page.waitForSelector('#graphicsDialog[open]');
 assert.equal(await page.inputValue('#wasdPanSpeed'),'32','WASD speed persisted across reload');
 await page.click('#graphicsDialog button[type="submit"]');

 // 2) Start Act I Campaign and test real keyboard WASD panning across yaw=0, yaw=PI/2, diagonal normalization, and Camera Follow cancellation
 await page.click('#startAct1Campaign');
 await page.waitForSelector('#campaignPanel',{state:'visible'});
 await page.evaluate(()=>window.__campProbe.setFreeze(true));
 await page.click('#scene',{position:{x:640,y:360}});

 const measureKeys=async(yaw,keys)=>{
  await page.evaluate(y=>{
   window.__campProbe.setCameraYaw(y);
   const s=window.__campProbe.getCamera();
   window.__campProbe.setDesktopCameraConfig({wasdPanEnabled:true,wasdPanSpeed:24});
  },yaw);
  const before=await page.evaluate(()=>window.__campProbe.getCamera());
  for(const k of keys)await page.keyboard.down(k);
  await page.evaluate(()=>window.__campProbe.stepCamera(4,.05));
  const after=await page.evaluate(()=>window.__campProbe.getCamera());
  for(const k of keys)await page.keyboard.up(k);
  return {dx:after.x-before.x,dz:after.z-before.z,dist:Math.hypot(after.x-before.x,after.z-before.z),after};
 };

 const w0=await measureKeys(0,['KeyW']);
 const wd0=await measureKeys(0,['KeyW','KeyD']);
 assert.ok(w0.dz<-1.5&&Math.abs(w0.dx)<0.05,'browser yaw=0 W moves forward (-z)');
 assert.ok(Math.abs(wd0.dist-w0.dist)<0.05,'browser diagonal W+D normalized to match W distance');

 const w90=await measureKeys(Math.PI/2,['KeyW']);
 assert.ok(w90.dx<-1.5&&Math.abs(w90.dz)<0.05,'browser yaw=PI/2 W moves camera-relative (-x)');

 // Camera Follow cancellation via WASD
 await page.evaluate(()=>window.__campProbe.toggleFollow());
 assert.equal((await page.evaluate(()=>window.__campProbe.getCamera().follow)),true,'Camera Follow active');
 await page.keyboard.down('KeyD');
 await page.evaluate(()=>window.__campProbe.stepCamera(2,.05));
 const afterFollowCancel=await page.evaluate(()=>window.__campProbe.getCamera());
 await page.keyboard.up('KeyD');
 assert.equal(afterFollowCancel.follow,false,'real WASD input cancels Camera Follow');

 // 3) Hero Focus separation: recruit Lone Hero, hold WASD while entering & exiting Hero Focus -> zero key leakage!
 const rec=await page.evaluate(()=>window.__campProbe.recruitLone());
 assert.equal(rec.ok,true,'recruited Lone Hero for Hero Focus separation test');
 const loneId=rec.squadIds[0];
 await page.evaluate(id=>window.__campProbe.assignGroup(4,[id]),loneId);
 await page.keyboard.down('KeyW');
 assert.deepEqual(await page.evaluate(()=>window.__campProbe.getWasdKeys()),['w']);
 // Press F to enter Hero Focus while W is held
 await page.keyboard.press('KeyF');
 const inFocus=await page.evaluate(()=>({focus:window.__campProbe.getFocusState(),wasd:window.__campProbe.getWasdKeys()}));
 assert.equal(inFocus.focus.active,true,'entered Hero Focus');
 assert.deepEqual(inFocus.wasd,[],'entering Hero Focus clears RTS WASD keys');
 assert.deepEqual(inFocus.focus.keys,[],'RTS held W does NOT leak into Hero Focus');
 await page.keyboard.up('KeyW');

 // Hold A inside Hero Focus, then exit Hero Focus -> neither focusView nor RTS camera holds A!
 await page.keyboard.down('KeyA');
 assert.deepEqual((await page.evaluate(()=>window.__campProbe.getFocusState().keys)),['a'],'Hero Focus receives A');
 assert.deepEqual(await page.evaluate(()=>window.__campProbe.getWasdKeys()),[],'RTS WASD stays empty during Hero Focus');
 await page.click('#focusExit');
 const postFocus=await page.evaluate(()=>({focus:window.__campProbe.getFocusState(),wasd:window.__campProbe.getWasdKeys()}));
 await page.keyboard.up('KeyA');
 assert.equal(postFocus.focus.active,false,'exited Hero Focus');
 assert.deepEqual(postFocus.focus.keys,[],'Hero Focus keys cleared on exit');
 assert.deepEqual(postFocus.wasd,[],'Hero Focus held A does NOT leak into RTS WASD');

 // 4) DBNO resurrection inside Beachhead Landing Ridge capture zone renders cleanly and completes!
 await page.evaluate(()=>{
  const obj=window.__campProbe.getState().pointControl.objectives.find(o=>o.id==='bh-ridge');
  window.__campProbe.moveAllOwned(obj.x,obj.z,0);
  window.__campProbe.killObjectiveEnemies('bh-ridge');
  window.__campProbe.downSquad(0);
 });
 await page.evaluate(()=>window.__campProbe.stepSim(1.5,.05));
 const rescueSnap=await page.evaluate(()=>{
  const s0=window.__campProbe.getState().squads.find(u=>u.id===0);
  return {lc:s0.lifecycle,prog:s0.resurrectionProgress,helpers:s0.rescueHelperCount};
 });
 assert.ok(rescueSnap.helpers>=1&&rescueSnap.prog>0.1,'DBNO army inside capture zone initiates resurrection cleanly in live browser');
 assert.deepEqual(errors,[],'zero console/page errors across ACT-I-01B-C01 browser checks');
 await page.close();
});


