import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {after,before,test} from 'node:test';
import {buildName,chromium,fixtureBoot,launchOptions} from './silhouette-fixture.mjs';

const three=process.env.THREE_BUILD_DIR||dirname(createRequire(import.meta.url).resolve('three'));
const dist=new URL('../dist/',import.meta.url).pathname;
const evidenceDir=process.env.PC_EVIDENCE_DIR||'';

const probe=`
 const pcCommands=[], originalAction=action;
 let pcFreezeLoop=false;
 const origScheduleFrame=scheduleFrame;
 scheduleFrame=()=>{if(!pcFreezeLoop)origScheduleFrame();};
 action=(id,order)=>{pcCommands.push({id,...order});return originalAction(id,order);};
 window.__pcProbe={
  getState:()=>state,
  getMap:()=>({activeMapId,W,H,crystal:{...CRYSTAL_TILE},center:{...MAP_CENTER}}),
  getSelection:()=>({selected,ids:[...selectedSquadIds],armedTacticalMode}),
  getCamera:()=>({...cameraRig,centerTarget:cameraCenter.target?{...cameraCenter.target}:null}),
  getCommands:()=>pcCommands.slice(),
  clearCommands:()=>{pcCommands.length=0;},
  getTerrainMetrics:()=>({...ordinaryTerrainFrame}),
  getSunShadow:()=>({target:[sun.target.position.x,sun.target.position.z],pos:[sun.position.x,sun.position.y,sun.position.z]}),
  getSilhouetteCount:()=>figureSilhouetteFrame.instances,
  setFreeze(on){pcFreezeLoop=!!on;if(!pcFreezeLoop)origScheduleFrame();},
  renderNow(){syncHUD();render();},
  stepSim(seconds,dt=.05){
   const wasPaused=state.paused;state.paused=false;
   let rem=seconds;
   while(rem>1e-9){const d=Math.min(dt,rem);update(d,d);rem-=d;}
   state.paused=wasPaused;
   syncHUD();render();
  },
  stepCamera(steps=40,dt=.05){
   for(let i=0;i<steps;i++)stepCameraFollow(dt);
   syncHUD();render();
  },
  stepFrames(count=1){
   for(let i=0;i<count;i++)drawFrame(lastTime+1000/60);
   render();
  },
  moveSquadTo(idx,x,z){
   const u=state.squads[idx];if(!u)throw Error('Missing squad '+idx);
   u.x=x;u.z=z;u.route=[];
  },
  killEnemiesByObjective(objId,role=null){
   for(const e of state.enemies){
    if(e.pcObjectiveId===objId&&(!role||e.pcRole===role))hurt(e,e.hp+1000);
   }
  },
  killSiteEnemies(siteId){
   for(const e of state.enemies)if(e.pcSiteId===siteId&&e.hp>0)hurt(e,e.hp+1000);
  },
  damageFirstSiteEnemy(siteId,hp){
   const e=state.enemies.find(x=>x.pcSiteId===siteId&&x.hp>0);
   if(e)e.hp=hp;
   return e?e.id:null;
  },
  killFirstSiteEnemy(siteId){
   const e=state.enemies.find(x=>x.pcSiteId===siteId&&x.hp>0);
   if(e)hurt(e,e.hp+1000);
   return e?e.id:null;
  },
  moveSiteEnemiesOutside(siteId,dx,dz=0){
   for(const e of state.enemies)if(e.pcSiteId===siteId&&e.hp>0){e.x+=dx;e.z+=dz;e.route=[];}
  },
  setArmedTactical(mode){armedTacticalMode=mode;},
  startScenario:(id,opts)=>startPointControlScenario(id,opts),
  report:()=>pointControlReport(),
  enterFocus:()=>{
   const lone=state.squads.find(u=>u.archetype==='lone'&&u.alive&&!u.retired);
   if(!lone)return false;
   replaceViewerSelection([lone.id],lone.id);
   return enterViewerFocus(lone.id,'pc');
  },
  exitFocus:()=>stopViewerFocus(true,true,'test-exit'),
  inFocus:()=>!!viewerFocusSession(),
  startSinglePlayer:()=>{startSoloWithAI();draftPick(0,'hero');syncHUD();render();},
  startTraining:()=>{startTrainingGround();syncHUD();render();},
  startShowcase:()=>{reset();startVisualShowcase();syncHUD();render();}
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
 if(evidenceDir)await mkdir(evidenceDir,{recursive:true});
});

after(async()=>{
 await browser?.close();
 await new Promise(resolve=>server?.close(resolve));
});

async function openPage(viewport={width:1280,height:720}){
 const context=await browser.newContext({viewport});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
 await page.goto(baseUrl,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.__pcProbe&&!!document.getElementById('startPointControl'));
 return {context,page,errors};
}

function rectsOverlap(a,b,pad=1){
 if(!a||!b||a.width<=0||a.height<=0||b.width<=0||b.height<=0)return false;
 return a.left+pad<b.right&&a.right-pad>b.left&&a.top+pad<b.bottom&&a.bottom-pad>b.top;
}

async function checkTrackerNonOverlap(page){
 const boxes=await page.evaluate(()=>{
  const rect=sel=>{
   const el=document.querySelector(sel);
   if(!el||el.hidden)return null;
   const cs=getComputedStyle(el);
   if(cs.display==='none'||cs.visibility==='hidden')return null;
   const r=el.getBoundingClientRect();
   return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};
  };
  return {
   tracker:rect('#objectiveTracker'),
   header:rect('.hudHeader'),
   camera:rect('.hudCamera .cameraDock'),
   tactics:rect('.hudTactics .tacticalDock'),
   roster:rect('.hudRoster'),
   recovery:rect('#armyRecovery')
  };
 });
 assert.ok(boxes.tracker&&boxes.tracker.width>100&&boxes.tracker.height>40,'objectiveTracker visible with usable size');
 for(const [name,box] of Object.entries(boxes)){
  if(name==='tracker'||!box)continue;
  assert.equal(rectsOverlap(boxes.tracker,box),false,`objectiveTracker must not overlap ${name}: ${JSON.stringify(boxes.tracker)} vs ${JSON.stringify(box)}`);
 }
}

async function snap(page,name){
 if(!evidenceDir)return;
 await page.evaluate(async()=>{
  window.__pcProbe.setFreeze(true);
  await new Promise(r=>setTimeout(r,30));
  window.__pcProbe.renderNow();
 });
 try{await page.screenshot({path:join(evidenceDir,name),animations:'disabled',timeout:60000});}
 finally{await page.evaluate(()=>window.__pcProbe.setFreeze(false));}
}

test('OBJ-01 Browser: Territorial Assault UI flow, tracker camera centering/isolation, full & direct assault live gameplay',async()=>{
 const {context,page,errors}=await openPage({width:1280,height:720});
 try{
  // 1. Open experimental Point Control setup from main menu
  await page.click('#startPointControl');
  await page.waitForSelector('#pointControlSetup:not([hidden])');
  assert.equal(await page.evaluate(()=>document.getElementById('mainMenu').hidden),true);

  // Choose Territorial Assault + 4 Regiments preset + auto record
  await page.click('[data-pc-scenario="exp-pc-territorial-assault"]');
  await page.click('#pcPresetRegiments');
  assert.equal(await page.textContent('#pcSlotSummary'),'4 / 4 slots');
  await page.check('#pcAutoRecord');
  await page.click('#pcBeginScenario');
  await page.waitForSelector('#objectiveTracker:not([hidden])');

  // Verify 41x21 map, batched terrain, tracker non-overlap
  const init=await page.evaluate(()=>{
   window.__pcProbe.setFreeze(true);
   window.__pcProbe.renderNow();
   return {
    map:window.__pcProbe.getMap(),
    metrics:window.__pcProbe.getTerrainMetrics(),
    enemies:window.__pcProbe.getState().enemies.length,
    squads:window.__pcProbe.getState().squads.length
   };
  });
  assert.equal(`${init.map.W}x${init.map.H}`,'41x21');
  assert.equal(init.enemies,8);
  assert.equal(init.squads,8);
  assert.ok(init.metrics.tiles>800,'41x21 terrain batched cleanly');
  await checkTrackerNonOverlap(page);

  // 2. Tracker interaction centers camera without changing selection, armed tactical mode, or issuing commands (PC-21)
  await page.evaluate(()=>{
   window.__pcProbe.setArmedTactical('attackMove');
   window.__pcProbe.clearCommands();
  });
  const beforeTracker=await page.evaluate(()=>({
   sel:window.__pcProbe.getSelection(),
   cam:window.__pcProbe.getCamera()
  }));
  await page.click('#objectiveTracker [data-objective-id="C"]');
  await page.evaluate(()=>window.__pcProbe.stepCamera(45));
  const afterTracker=await page.evaluate(()=>({
   sel:window.__pcProbe.getSelection(),
   cam:window.__pcProbe.getCamera(),
   cmds:window.__pcProbe.getCommands()
  }));
  assert.deepEqual(afterTracker.sel,beforeTracker.sel,'tracker click preserved selection and armed tactical mode');
  assert.equal(afterTracker.cmds.length,0,'tracker click issued zero battlefield commands');
  assert.ok(Math.abs(afterTracker.cam.x-(35-20))<1.2,`camera centered on Point C (x=${afterTracker.cam.x})`);

  await snap(page,'01_territorial_assault_overview.png');

  // 3. Full Assault live cycle: capture A -> persist -> capture B -> enemy recapture B -> player recapture B -> capture C victory
  const taResult=await page.evaluate(()=>{
   const p=window.__pcProbe,s=p.getState(),pc=s.pointControl;
   p.setFreeze(true);
   // Capture A
   p.killEnemiesByObjective('A');
   p.moveSquadTo(0,15,4);p.moveSquadTo(2,15,4);
   p.stepSim(5);
   const aCaptured=pc.objectives[0].owner==='friendly';
   // Withdraw from A -> persists
   p.moveSquadTo(0,3,10);p.moveSquadTo(2,3,10);
   p.stepSim(2);
   const aPersisted=pc.objectives[0].owner==='friendly'&&pc.objectives[0].progress===10;
   // Capture B (leave recapper alive)
   p.killEnemiesByObjective('B','defender');
   p.moveSquadTo(0,15,16);p.moveSquadTo(2,15,16);p.moveSquadTo(4,15,16);
   p.stepSim(3.5);
   const bCaptured=pc.objectives[1].owner==='friendly';
   // Withdraw from B -> dedicated enemy recapper reverses B to enemy
   p.moveSquadTo(0,3,10);p.moveSquadTo(2,3,10);p.moveSquadTo(4,3,10);
   p.stepSim(22);
   const bRecapturedByEnemy=pc.objectives[1].owner==='enemy'&&pc.objectives[1].progress===0;
   // Defeat recapper & recapture B
   p.killEnemiesByObjective('B');
   p.moveSquadTo(0,15,16);p.moveSquadTo(2,15,16);
   p.stepSim(5);
   const bRecapturedByPlayer=pc.objectives[1].owner==='friendly';
   // Contest C then defeat defenders & capture C
   p.moveSquadTo(0,35,10);p.moveSquadTo(2,35,10);p.moveSquadTo(4,35,10);
   p.stepSim(1.5);
   const cContested=pc.objectives[2].contested===true&&pc.objectives[2].progress===0;
   p.killEnemiesByObjective('C');
   p.stepSim(10);
   return {aCaptured,aPersisted,bCaptured,bRecapturedByEnemy,bRecapturedByPlayer,cContested,ended:s.ended,win:s.win,report:p.report()};
  });
  assert.equal(taResult.aCaptured,true);
  assert.equal(taResult.aPersisted,true);
  assert.equal(taResult.bCaptured,true);
  assert.equal(taResult.bRecapturedByEnemy,true);
  assert.equal(taResult.bRecapturedByPlayer,true);
  assert.equal(taResult.cContested,true);
  assert.equal(taResult.ended,true);
  assert.equal(taResult.win,true);
  assert.ok(taResult.report.intervals.length>=4);
  assert.ok(taResult.report.summary.maxIntervalDeltaError<1e-4);
  assert.equal(await page.evaluate(()=>document.getElementById('endOverlay').hidden),false);
  if(evidenceDir){
   await writeFile(join(evidenceDir,'Veilwards_Point_Control_Territorial_Full.json'),JSON.stringify(taResult.report,null,2));
  }

  // 4. Direct Assault bypassing optional A & B (6 of 8 enemies surviving)
  const direct=await page.evaluate(()=>{
   const p=window.__pcProbe;
   p.setFreeze(true);
   p.startScenario('exp-pc-territorial-assault',{roster:[{archetype:'lone',type:'vanguard'},{archetype:'hero',type:'vanguard'},{archetype:'hero',type:'archer'}],record:true});
   p.killEnemiesByObjective('C');
   p.moveSquadTo(0,35,10);p.moveSquadTo(1,35,10);p.moveSquadTo(2,35,10);
   p.stepSim(1);
   const s=p.getState(),ptC=s.pointControl.objectives[2];
   const raw=ptC.friendlyPowerRaw,eff=ptC.friendlyPowerEffective;
   p.stepSim(9);
   return {raw,eff,aOwner:s.pointControl.objectives[0].owner,bOwner:s.pointControl.objectives[1].owner,cOwner:ptC.owner,aliveEnemies:s.enemies.length,ended:s.ended,win:s.win,report:p.report()};
  });
  assert.equal(direct.raw,4);
  assert.equal(direct.eff,3);
  assert.equal(direct.aOwner,'enemy');
  assert.equal(direct.bOwner,'enemy');
  assert.equal(direct.cOwner,'friendly');
  assert.equal(direct.aliveEnemies,6);
  assert.equal(direct.ended,true);
  assert.equal(direct.win,true);
  if(evidenceDir){
   await writeFile(join(evidenceDir,'Veilwards_Point_Control_Territorial_Direct.json'),JSON.stringify(direct.report,null,2));
  }
  assert.deepEqual(errors,[]);
 }finally{
  await context.close();
 }
});

test('OBJ-01 Browser: Site Clearance full live rendered gameplay lifecycle (activation, concurrent sites, pursuit, dormancy, cancellation, reactivation, 5-site clearance & victory)',async()=>{
 const {context,page,errors}=await openPage({width:1280,height:720});
 try{
  await page.click('#startPointControl');
  await page.waitForSelector('#pointControlSetup:not([hidden])');
  await page.click('[data-pc-scenario="exp-pc-site-clearance"]');
  await page.click('#pcPresetDirect');
  await page.check('#pcAutoRecord');
  await page.click('#pcBeginScenario');
  await page.waitForSelector('#objectiveTracker:not([hidden])');

  const init=await page.evaluate(()=>{
   window.__pcProbe.setFreeze(true);
   window.__pcProbe.renderNow();
   return {
    map:window.__pcProbe.getMap(),
    sites:window.__pcProbe.getState().pointControl.sites.map(s=>s.status),
    activeEnemies:window.__pcProbe.getState().enemies.length,
    metrics:window.__pcProbe.getTerrainMetrics()
   };
  });
  assert.equal(`${init.map.W}x${init.map.H}`,'55x25');
  assert.deepEqual(init.sites,['dormant','dormant','dormant','dormant','dormant']);
  assert.equal(init.activeEnemies,0);
  assert.ok(init.metrics.tiles>1300,'55x25 terrain batched cleanly');
  await checkTrackerNonOverlap(page);

  // Center camera on S1 via tracker & take initial screenshot (showing 3D dormant defenders & non-overlapping 8.5-tile rings)
  await page.click('#objectiveTracker [data-objective-id="S1"]');
  await page.evaluate(()=>window.__pcProbe.stepCamera(45));
  await snap(page,'02_site_clearance_dormant.png');

  // Exercise full Site Clearance lifecycle in live rendered browser!
  const mid=await page.evaluate(()=>{
   const p=window.__pcProbe,s=p.getState(),pc=s.pointControl;
   p.setFreeze(true);
   // 1. Activate S1 (14,5) independently (dist=7 <= 8.5)
   p.moveSquadTo(0,7,5);
   p.stepSim(.1);
   const s1ActiveOnly=pc.sites[0].status==='active'&&pc.sites[1].status==='dormant'&&s.enemies.length===2;

   // 2. Activate S2 (23,20) concurrently with squad 1
   p.moveSquadTo(1,16,20);
   p.stepSim(.1);
   const concurrent=pc.sites[0].status==='active'&&pc.sites[1].status==='active'&&s.enemies.length===4;

   // 3. Kill 1 defender at S1, damage survivor to 29 HP, capture S1 to 5/5 friendly (not cleared while survivor lives!)
   const killedId=p.killFirstSiteEnemy('site-1');
   const survivorId=p.damageFirstSiteEnemy('site-1',29);
   p.moveSiteEnemiesOutside('site-1',5,0); // outside capture zone & melee reach
   p.moveSquadTo(0,14,5);
   p.stepSim(2.5); // 2x * 2.5s = 5/5 -> friendly ownership achieved, still not cleared
   const friendlyBeforeWithdraw=pc.objectives[0].owner==='friendly'&&!pc.sites[0].cleared;
   // Withdraw squad 0 beyond 12-tile pursuit limit & squad 1 away from S2
   p.moveSquadTo(0,0,5);
   p.moveSquadTo(1,3,12);
   p.stepSim(14); // defender returns home (no HP regen!) and S1/S2 enter dormancy after 2s
   const s1Dormant=pc.sites[0].status==='dormant';
   const archived=pc.sites[0].dormantEnemies.find(e=>e.id===survivorId);
   const hpPreserved=survivorId!==null&&archived?.hp===29&&pc.sites[0].dormantEnemies.length===1;
   const dormantProgress=pc.objectives[0].progress;
   const dormantOwner=pc.objectives[0].owner;
   // Step 3s while dormant -> archived defender must NOT alter progress or ownership
   p.stepSim(3);
   const frozenWhileDormant=Math.abs(pc.objectives[0].progress-dormantProgress)<1e-9&&pc.objectives[0].owner===dormantOwner;

   // 4. Reactivate S1, verify HP & casualty & progress/ownership persist, then test 2s countdown cancellation!
   p.moveSquadTo(0,7,5);
   p.stepSim(.05);
   const reactivatedOk=pc.sites[0].status==='active'&&s.enemies.filter(e=>e.pcSiteId==='site-1').length===1&&
    s.enemies.find(e=>e.id===survivorId)?.hp===29&&pc.objectives[0].owner===dormantOwner&&
    Math.abs(pc.objectives[0].progress-dormantProgress)<=.06;
   // Withdraw for 1.2s -> countdown running -> re-enter -> canceled
   p.moveSquadTo(0,3,12);
   p.stepSim(1.2);
   const midCountdown=pc.sites[0].status==='active'&&pc.sites[0].dormancyRemaining>0;
   p.moveSquadTo(0,7,5);
   p.stepSim(.05);
   const canceled=pc.sites[0].dormancyRemaining===null;
   // Stay active & contested at S1 (place squad 0 at edge of 3-tile capture ring, out of instant kill range) for mid-battle screenshot
   p.moveSquadTo(0,12,5);
   p.stepSim(.2);
   return {s1ActiveOnly,concurrent,friendlyBeforeWithdraw,killedId,survivorId,dormantProgress,dormantOwner,s1Dormant,hpPreserved,frozenWhileDormant,reactivatedOk,midCountdown,canceled};
  });
  assert.equal(mid.s1ActiveOnly,true);
  assert.equal(mid.concurrent,true);
  assert.equal(mid.friendlyBeforeWithdraw,true);
  assert.equal(mid.s1Dormant,true);
  assert.equal(mid.hpPreserved,true);
  assert.equal(mid.frozenWhileDormant,true);
  assert.equal(mid.reactivatedOk,true);
  assert.equal(mid.midCountdown,true);
  assert.equal(mid.canceled,true);

  await snap(page,'03_site_clearance_active_contested.png');

  // 5. Clear all 5 sites in unrestricted order (S5 -> S3 -> S1 -> S4 -> S2)
  const done=await page.evaluate(()=>{
   const p=window.__pcProbe,s=p.getState(),pc=s.pointControl;
   p.setFreeze(true);
   // S5: friendly ownership first (defenders moved outside), then killed outside -> cleared
   const pt5=pc.objectives[4];
   p.moveSquadTo(0,pt5.x,pt5.z);
   p.stepSim(.05);
   p.moveSiteEnemiesOutside('site-5',-9,0);
   p.stepSim(2.6);
   const s5OwnedNotCleared=pt5.owner==='friendly'&&!pc.sites[4].cleared;
   p.killSiteEnemies('site-5');
   p.stepSim(.05);
   const s5ClearedOutsideKill=pc.sites[4].cleared===true;

   // Clear S3, S1, S4 -> verify 4/5 not victory
   for(const idx of [2,0,3]){
    const site=pc.sites[idx],pt=pc.objectives[idx];
    p.moveSquadTo(0,pt.x,pt.z);
    p.stepSim(.05);
    p.killSiteEnemies(site.id);
    p.stepSim(2.6);
   }
   const fourClearedNotVictory=pc.sites.filter(x=>x.cleared).length===4&&!s.ended;

   // Clear final S2 -> victory once
   const pt2=pc.objectives[1];
   p.moveSquadTo(0,pt2.x,pt2.z);
   p.stepSim(.05);
   p.killSiteEnemies('site-2');
   p.stepSim(2.6);
   return {s5OwnedNotCleared,s5ClearedOutsideKill,fourClearedNotVictory,allCleared:pc.sites.every(x=>x.cleared),ended:s.ended,win:s.win,report:p.report()};
  });
  assert.equal(done.s5OwnedNotCleared,true);
  assert.equal(done.s5ClearedOutsideKill,true);
  assert.equal(done.fourClearedNotVictory,true);
  assert.equal(done.allCleared,true);
  assert.equal(done.ended,true);
  assert.equal(done.win,true);
  assert.ok(done.report.events.some(e=>e.type==='site-dormant'));
  assert.ok(done.report.events.some(e=>e.type==='site-reactivated'));
  assert.ok(done.report.events.some(e=>e.type==='site-dormancy-countdown-cancel'));
  assert.equal(done.report.events.filter(e=>e.type==='site-cleared').length,5);
  assert.equal(done.report.events.filter(e=>e.type==='stage-victory').length,1);
  await snap(page,'04_site_clearance_victory.png');
  if(evidenceDir){
   await writeFile(join(evidenceDir,'Veilwards_Point_Control_Site_Clearance.json'),JSON.stringify(done.report,null,2));
  }
  assert.deepEqual(errors,[]);
 }finally{
  await context.close();
 }
});

test('OBJ-01 Browser: Mobile landscape HUD non-overlap, Hero Focus compatibility, and clean transition to Outpost 07, Training Ground & Visual Showcase',async()=>{
 const {context,page,errors}=await openPage({width:667,height:375});
 try{
  await page.evaluate(()=>{
   window.__pcProbe.setFreeze(true);
   window.__pcProbe.startScenario('exp-pc-site-clearance',{roster:[{archetype:'lone',type:'vanguard'},{archetype:'hero',type:'vanguard'},{archetype:'hero',type:'archer'}]});
   window.__pcProbe.renderNow();
  });
  await checkTrackerNonOverlap(page);
  await snap(page,'05_mobile_landscape_point_control.png');

  // Hero Focus enters and exits cleanly inside Point Control
  const focusOk=await page.evaluate(()=>{
   const p=window.__pcProbe;
   const entered=p.enterFocus();
   p.stepFrames(2);
   const active=p.inFocus();
   p.exitFocus();
   p.stepFrames(2);
   return entered&&active&&!p.inFocus();
  });
  assert.equal(focusOk,true,'Hero Focus enters and exits cleanly during Point Control');

  const sun55=await page.evaluate(()=>{
   const p=window.__pcProbe;
   document.querySelector('#objectiveTracker [data-objective-id="S5"]').click();
   p.stepCamera(50);
   return {cam:p.getCamera(),sun:p.getSunShadow(),silhouettes:p.getSilhouetteCount()};
  });
  assert.ok(sun55.sun.target[0]>15,`sun target tracks camera on 55x25 map (tx=${sun55.sun.target[0]})`);
  assert.ok(sun55.silhouettes>=30,`dormant 3D defenders + squads rendered (silhouettes=${sun55.silhouettes})`);

  // Return to Menu -> verify complete cleanup, then boot Outpost 07, Training Ground, and Visual Showcase cleanly
  await page.click('#resetBtn');
  await page.waitForSelector('#mainMenu:not([hidden])');
  const afterReset=await page.evaluate(()=>({
   map:window.__pcProbe.getMap(),
   sun:window.__pcProbe.getSunShadow(),
   trackerHidden:document.getElementById('objectiveTracker').hidden,
   pc:window.__pcProbe.getState().pointControl,
   bossLabel:document.querySelector('.bosshead b')?.textContent
  }));
  assert.equal(afterReset.map.activeMapId,'outpost-07');
  assert.equal(`${afterReset.map.W}x${afterReset.map.H}`,'19x15');
  assert.deepEqual(afterReset.sun,{target:[0,0],pos:[9,15,-10]},'sun shadow resets to exact v4.49 defaults');
  assert.equal(afterReset.trackerHidden,true);
  assert.equal(afterReset.pc,null);
  assert.equal(afterReset.bossLabel,'BEACON');

  // Verify Outpost 07, Training Ground, and Visual Showcase remain 100% functional
  const modesOk=await page.evaluate(()=>{
   const p=window.__pcProbe;
   p.startSinglePlayer();
   const spOk=p.getMap().W===19&&p.getMap().H===15&&!p.getState().pointControl&&document.getElementById('objectiveTracker').hidden;
   p.startTraining();
   const trOk=p.getState().training===true&&p.getMap().W===19&&document.getElementById('objectiveTracker').hidden;
   p.startShowcase();
   const scOk=p.getState().phase==='showcase'&&p.getMap().W===19;
   return {spOk,trOk,scOk};
  });
  assert.deepEqual(modesOk,{spOk:true,trOk:true,scOk:true});
  assert.deepEqual(errors,[]);
 }finally{
  await context.close();
 }
});
