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
 server=http.createServer((req,res)=>{
  if(req.url==='/'||req.url.startsWith('/?')){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
   res.end(html);
  }else if(req.url==='/embed'){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
   res.end(embedHtml);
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

 // Capture Beachhead mandatory Landing Ridge -> unlocks Wilderness without ending battlefield
 await page.evaluate(()=>{
  window.__campProbe.killObjectiveEnemies('bh-ridge');
  window.__campProbe.moveAllOwned(21,10);
  window.__campProbe.stepSim(10);
 });
 // Rally at Beachhead East Extraction (37,10) and click Travel -> Wilderness button
 await page.evaluate(()=>{
  window.__campProbe.moveAllOwned(37,10);
  window.__campProbe.stepSim(.1);
 });
 await page.click('[data-travel-target="wilderness"]');
 await page.evaluate(()=>window.__campProbe.renderNow());
 const onWilderness=await page.evaluate(()=>({
  map:window.__campProbe.getMap(),
  node:window.__campProbe.getCampaign().viewerNodeId,
  stageTitle:document.getElementById('stageTitle').textContent
 }));
 assert.equal(onWilderness.node,'wilderness');
 assert.equal(onWilderness.map.W,55);
 assert.equal(onWilderness.map.H,25);
 assert.match(onWilderness.stageTitle,/WILDERNESS/i);

 // Recruit Mira at Wilderness West Extraction via real HUD button (armies arrive at x=7, within camp radius 3.8 of wl-west-extract (4,12)!)
 await page.click('[data-camp-recruit="hero:healer"]');
 const afterRecruit=await page.evaluate(()=>window.__campProbe.getState().squads.map(s=>s.id));
 assert.deepEqual(afterRecruit,[0,1,2]);

 // Capture Wilderness Woodland Crossing -> unlocks Forward Outpost
 await page.evaluate(()=>{
  window.__campProbe.killObjectiveEnemies('wl-crossing');
  window.__campProbe.moveAllOwned(40,12);
  window.__campProbe.stepSim(10);
  window.__campProbe.moveAllOwned(50,12);
  window.__campProbe.stepSim(.1);
 });
 await page.click('[data-travel-target="outpost"]');
 await page.evaluate(()=>window.__campProbe.renderNow());
 const onOutpost=await page.evaluate(()=>({
  map:window.__campProbe.getMap(),
  node:window.__campProbe.getCampaign().viewerNodeId
 }));
 assert.equal(onOutpost.node,'outpost');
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

 // C01-A & C01-B: Assign Group 3 = [0], Group 5 = [1]; unlock Wilderness & travel Beachhead -> Wilderness -> Beachhead
 await page.evaluate(()=>{
  window.__campProbe.assignGroup(3,[0]);
  window.__campProbe.assignGroup(5,[1]);
  window.__campProbe.killObjectiveEnemies('bh-ridge');
  window.__campProbe.moveAllOwned(21,10);
  window.__campProbe.stepSim(10);
  window.__campProbe.moveAllOwned(37,10);
  window.__campProbe.stepSim(.1);
 });
 await page.click('[data-travel-target="wilderness"]');
 await page.evaluate(()=>window.__campProbe.renderNow());
 const onWl=await page.evaluate(()=>({
  groups:window.__campProbe.getControlGroups(),
  squads:window.__campProbe.getState().squads.map(s=>({id:s.id,x:s.x,z:s.z})),
  btnDisabled:document.querySelector('[data-travel-target="beachhead"]')?.disabled
 }));
 assert.deepEqual(onWl.groups.g3,[0],'Group 3 preserved on Wilderness');
 assert.deepEqual(onWl.groups.g5,[1],'Group 5 preserved on Wilderness');
 assert.equal(onWl.btnDisabled,true,'immediate accidental return travel disabled on arrival');

 // Step past arrival cooldown, enter wl-west-extract (4,12), and return to Beachhead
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
  btnDisabled:document.querySelector('[data-travel-target="wilderness"]')?.disabled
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
