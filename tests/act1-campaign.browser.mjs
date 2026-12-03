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
 server=http.createServer((req,res)=>{
  if(req.url==='/'||req.url.startsWith('/?')){
   res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
   res.end(html);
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

 // Recruit Mira at Wilderness West Extraction via real HUD button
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
