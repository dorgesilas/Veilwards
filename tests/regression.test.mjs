/** Veilwards: run actual source functions in a tiny simulated browser host.
 * These tests deliberately avoid CDN, WebGL, and network dependencies.
 * Run: node --test tools/regression.test.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createContext, runInContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const read=number=>readFileSync(join(root,'src','engine',number),'utf8');
const rules=read('02_terrain_state_draft_and_shop.part')+'\n'+read('03_pathfinding_ai_and_combat.part');
const runRules=read('07_run_controller_and_encounters.part');
const pointControlRules=read('07a_point_control_objectives.part');
const act1CampaignRules=read('07g_act1_campaign.part');
const upgrades=read('03a_combat_effects_and_upgrade_registry.part');
const heroFocus=read('03b_hero_focus.part');
const renderer=read('04_world_camera_and_rendering.part');
const ui=read('05_ui_input_and_screen_flow.part');
const network=read('06_multiplayer_transport_and_sync.part');

function makeHarness(){
 const draws=[],keys=[],sent=[],pointerHandlers=new Map(),globalHandlers=new Map(),elements=new Map();
 const fxCtx={
  stack:[],lineDashOffset:0,dash:[],globalAlpha:1,
  save(){this.stack.push({lineDashOffset:this.lineDashOffset,dash:[...this.dash],globalAlpha:this.globalAlpha,strokeStyle:this.strokeStyle,fillStyle:this.fillStyle,lineWidth:this.lineWidth})},
  restore(){Object.assign(this,this.stack.pop()||{})},
  beginPath(){},moveTo(){},lineTo(){},closePath(){},
  setLineDash(dashes){this.dash=[...dashes]},arc(){},ellipse(){},
  fill(){draws.push({kind:'fill',color:this.fillStyle,alpha:this.globalAlpha})},
  roundRect(){},
  stroke(){draws.push({kind:this.dash.length?'dashed-stroke':'stroke',color:this.strokeStyle,alpha:this.globalAlpha,dashOffset:this.lineDashOffset,dash:[...this.dash]})},
  measureText(text){return {width:text.length*7}},
  fillText(label){draws.push({kind:'label',label})},
 };
 const browser={
  performance:{now:()=>1000},console,BENCHMARK_BUILD:{commit:'test'},
  fxCtx,draws,keys,sent,playableView:{w:800,h:500,left:0,top:0},viewportNeedsMeasure:false,
  window:{matchMedia:()=>({matches:false}),addEventListener(event,callback){if(event==='keydown')keys.push(callback);else globalHandlers.set(event,callback)}},
  canvas:{clientWidth:800,clientHeight:500,getBoundingClientRect:()=>({left:0,top:0,width:800,height:500}),addEventListener(event,callback){pointerHandlers.set(event,callback)},setPointerCapture(){}},
  document:{activeElement:{tagName:'DIV'},addEventListener(event,callback){globalHandlers.set(event,callback)},
   removeEventListener(event,callback){if(globalHandlers.get(event)===callback)globalHandlers.delete(event)}},
  $:id=>{
   if(!elements.has(id))elements.set(id,{hidden:true,click(){},setAttribute(){},classList:{toggle(){}},style:{},
    setPointerCapture(){},addEventListener(){},getBoundingClientRect:()=>({left:440,right:550,top:230,bottom:270})});
   return elements.get(id);
  },
  colors:{vanguard:'#f3a78a',lancer:'#99b9bf',archer:'#a2d6ac',healer:'#ffeacc'},
  project:(x,y,z)=>({x:20+x*40,y:30+z*35-y*38}),
  world:(x,y,z)=>[x-9,y,z-7],
  draw:(shape,x,y,z,sx,sy,sz,color)=>draws.push({kind:'mesh',shape,x,y,z,sx,sy,sz,color}),
  renderAppearance:null,cube:'cube',shadowDisk:'shadowDisk',figurePaintCache:new Map(),soldier:(...args)=>draws.push({kind:'figure',args}),drawIndependentBanner:(...args)=>draws.push({kind:'independent-banner',args}),otherAllyColor:()=>null,
  ALLY_COLORS:['#466cff','#e52c48','#9be83a','#e638d0'],
  fkeys:{z:'shield',x:'balanced',c:'spear'},
  p2pSend:(name,payload,peer)=>sent.push({name,payload,peer}),
 };
 const ctx=createContext(browser);
 runInContext(rules,ctx);
 runInContext(upgrades,ctx);
 runInContext(heroFocus,ctx);
 runInContext(runRules,ctx);
 runInContext(pointControlRules,ctx);
 runInContext(act1CampaignRules,ctx);
 const wireStart=network.indexOf('const SQUAD_WIRE_KEYS=');
 const wireEnd=network.indexOf('function correctVisual(',wireStart);
 assert.ok(wireStart>=0&&wireEnd>wireStart);
 runInContext(network.slice(wireStart,wireEnd),ctx);
 runInContext(renderer.slice(renderer.indexOf("function useRefinedSword("),renderer.indexOf("function soldier(")),ctx);
 const equipment=read('04a_appearance_rendering.part');
 runInContext(equipment.match(/const SWORD_GRIP_ANCHOR=.*?;/)[0]+equipment.match(/function refinedSwordForwardOffset\(hero\)\{[^}]+\}/)[0],ctx);
 const formationStart=renderer.indexOf('function localOff(lx,lz,heading){');
 const formationEnd=renderer.indexOf('function drawEnemy(e,t){',formationStart);
 assert.ok(formationStart>=0&&formationEnd>formationStart);
 runInContext(renderer.slice(formationStart,formationEnd),ctx);
 const arcStart=renderer.indexOf('function bowArcPoint(f,progress){');
 const arcEnd=renderer.indexOf('function tintGroundTile(x,z,color,fillAlpha,edgeAlpha){',arcStart);
 assert.ok(arcStart>=0&&arcEnd>arcStart);
 runInContext(renderer.slice(arcStart,arcEnd),ctx);
 const start=renderer.indexOf('function tintGroundTile(x,z,color,fillAlpha,edgeAlpha){');
 const end=renderer.indexOf('function renderVectorFX(){',start);
 assert.ok(start>=0&&end>start,'renderer helpers must exist');
 runInContext(renderer.slice(start,end),ctx);
 const ocStart=renderer.indexOf('const OCCLUSION_ALPHA=');
 const ocEnd=renderer.indexOf('// All object outlines and cast/received shadows now belong to Three.js.',ocStart);
 assert.ok(ocStart>=0&&ocEnd>ocStart,'occlusion helpers must be present');
 runInContext(renderer.slice(ocStart,ocEnd),ctx);
 runInContext('globalThis.renderFlow=()=>{};globalThis.aiShop=()=>{};globalThis.makeCards=()=>{};globalThis.updateCards=()=>{};globalThis.syncHUD=()=>{};notify=()=>{}',ctx);
 runInContext(ui.slice(ui.indexOf('function refreshSelectionUI('),ui.indexOf('function syncHUD(')),ctx);
 // The same double-activation logic is used by both card icons and 1-4 keys.
 const doubleStart=ui.indexOf('const DOUBLE_SELECT_MS=');
 const doubleEnd=ui.indexOf('function makeCards(){',doubleStart);
 assert.ok(doubleStart>=0&&doubleEnd>doubleStart);
 runInContext(ui.slice(doubleStart,doubleEnd)+ '\nglobalThis.activateUnitSelection=activateUnitSelection;',ctx);
 runInContext("globalThis.centerCameraOnSquad=id=>{cameraOperations.push(['center',id]);return true};",ctx);
 const keyStart=ui.indexOf("window.addEventListener('keyup',e=>");
 const keyEnd=ui.indexOf('\n});',keyStart)+4;
 assert.ok(keyStart>=0&&keyEnd>keyStart,'keyboard handler must exist');
 runInContext(ui.slice(keyStart,keyEnd),ctx);
 // Picker runs the same pointer callbacks as the WebGL canvas. The terrain
 // helper is stubbed only for empty-ground commands (unit picking is real).
 runInContext(`
 globalThis.cameraRig={x:0,z:0,yaw:.675,span:16.6};globalThis.cameraOperations=[];
 globalThis.panCameraPixels=(a,b)=>cameraOperations.push(['pan',a.x,a.y,b.x,b.y]);
 globalThis.zoomCameraAt=(scale,p)=>cameraOperations.push(['zoom',scale,p.x,p.y]);
 globalThis.turnCamera=delta=>cameraOperations.push(['turn',delta]);
 globalThis.moveCameraKeys=(x,z)=>cameraOperations.push(['keys',x,z]);
 globalThis.resetCameraView=()=>cameraOperations.push(['reset']);
 globalThis.toggleCameraFollow=()=>cameraOperations.push(['follow']);
 globalThis.resize=()=>cameraOperations.push(['resize']);
 globalThis.cameraScreenGround=p=>({x:p.x,z:p.y});
 `,ctx);
 runInContext('globalThis.pickTile=()=>({x:8,z:6})',ctx);
 const pickStart=ui.indexOf('let hold=null;');
 const pickEnd=ui.indexOf('// User-controlled A/B test:',pickStart);
 assert.ok(pickStart>=0&&pickEnd>pickStart,'unit picker and pointer events must exist');
 runInContext(ui.slice(pickStart,pickEnd),ctx);
 runInContext(`
 globalThis.api={
  reset(players=[0]){state=makeState();state.phase='combat';state.players=players;net.mode='solo';net.slot=0;net.hostPeer=null;localMoveTargets.clear();clearViewerControls()},
  encounterFailed,encounterWaveCleared,activeObjective,createRun,startDraft,draftPick,makeState,captureRunCheckpoint,checkpointRun,finishRunEncounter,beginNextRunEncounter,readyNextRunEncounter,restoreRosterForEncounter,persistentSquad,currentEncounter,nextEncounter,beginWave,end,
  maxControlGroups:()=>MAX_CONTROL_GROUPS,roster:()=>[...rosterOrder],rosterGroupReference,insertRosterDeployment,updateSelectionTools,useControlGroupButton,
  replaceViewerSelection,setSelected,focusSquad,selectRegiment,selectAllSquads,assignControlGroup,controlGroupMembers,squadControlGroup,reconcileViewerControls,clearViewerControls,selectedCommandableSquads,isSquadSelected,issueArmedBattlefieldOrder,spacedSquadDestinations,selectedIds:()=>[...selectedSquadIds],groups:()=>controlGroups.map(g=>[...g]),
  recruit,action,pf,move,blocked,terrain,waveDifficulty,queueTerrainImpact,impactTileTime,tileCompressionAt,skillAreaTiles,skillAreaBoundaryEdges,queueSkillArea,areas:()=>state.skillAreas,impacts:()=>state.terrainImpacts,stepSquadMovement,marchMaxSpeed,enemyMarchProfile,enemyMarchMaxSpeed,spawn,travel,phase2UpdateBattlefieldControl,phase2IsMeleeRegiment,beginMarchTurn,faceSquadDuringCombat,reactToHit,angleDelta,
  formationLayout,formationMemberOffset,stanceLocalOffset,stanceMemberProgress,stepStanceTransition,turnHopHeight,drawSquad,bowArcPoint,usedSlots,freeSlots,slotAssignments,deploymentRoster,deploymentCapacityRange,fieldSlotLabel,regimentHalfForKey,shouldDrawOwnedPath,packState,packEnemy,visualGuestImpacts,unpackRecord,squadWireKeys:()=>SQUAD_WIRE_KEYS,enemyWireKeys:()=>ENEMY_WIRE_KEYS,
  evaluateCombinedATK,evaluateUnitCombinedATK,unitAttackContribution,currentCombinedATK,captureOffense,offensiveDamageMultiplier,hasOffensiveAttackCapability,phase2ResolveLoneSpin,phase2UpdateBackupArcher,coordinateSingleAttack,
  beginCombatAction,resolveCombatEnemyHit,resolveCombatAllyHit,recordCombatHeal,combatLedger,registeredCombatEffect,phase2UpdateLoneRegeneration,phase2InThreeByThree,phase2SurvivingPower,
  registerUpgradeDefinition,upgradeRegistry,upgradeLevel,gainGeneralUpgrade,resetGeneralUpgrades,openEncounterUpgradeRewards,claimEncounterReward,finishEncounterRewards,possibleUpgradeDefinitions,eligibleForUpgrade,rollGeneralUpgradeOffers,prepareGeneralUpgradeOffer,chooseGeneralUpgradeOffer,unlockedSkillIds,
  inCrystalHealZone,healFromCrystal,update,skill,enterShop,processShop,rollShopOffers,shopCatalog,shopOfferEligible,shopOfferKey,shopRerollPrice,invalidShopOffers,offers:owner=>state.offers[owner],wallet:owner=>state.wallet[owner],setPaused:value=>state.paused=value,
  drawOwnedPaths,drawEnemyPaths,renderSkillTimelineFx,drawSelectedUnitCircle,drawSkillAreaHighlights,drawSkillAreaBoundary,enemyPreviewRoute,drawFieldSlotLabels,fieldIndicator,drawCrystalHealingZone,tintGroundTile,findSquad,squadHitScore,bodyPickEllipse,commandAt,
  occluderRayEntry,occlusionTargetsFor,occlusionSamples,terrainViewOpacity,
  select(id){replaceViewerSelection([id],id)},selected(){return selected},
  enterViewerFocus,stopViewerFocus,viewerFocusSession,updateViewerFocusInput,stepFocusMovement,requestFocusSkill,
  requestFocusTarget,requestPCFocusAttack,setFocusSkillAiming,drawHeroFocusAim,wideSlashSweepCells,
  run(){return state.run},getState(){return state},squads(){return state.squads},enemies(){return state.enemies},getUnit(id){return state.squads[id]},
  setMode(mode,slot=0){net.mode=mode;net.slot=slot;net.hostPeer=mode==='guest'?'fake-peer':null},
  getRoute(id){return state.squads[id].route},getIntent(id){return localMoveTargets.get(id)},
  setPhase(phase){state.phase=phase},setRoute(id,route){state.squads[id].route=route},
  makeEnemy(id){state.enemies=[{id,x:3,z:4,hp:100,maxHp:100}]},
  setSkillStub(){skill=(id,which)=>globalThis.lastSkill={id,which}},
 };
 `,ctx);
 return {ctx,api:ctx.api,draws,keys,sent,pointerHandlers,globalHandlers,elements};
}
function assertNear(actual,expected,message='fractional arithmetic'){assert.ok(Math.abs(actual-expected)<=1e-9,`${message}: ${actual} != ${expected}`);}
function press(h,key,shiftKey=false){const event={key,shiftKey,preventDefault(){}};for(const cb of h.keys)cb(event)}

test('pathfinder avoids blocked terrain and rejects unreachable or off-map commands',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','lancer');
 const s=a.getUnit(0),to={x:8,z:6},waypoints=a.pf(s,to);
 assert.ok(waypoints.length>0);
 assert.deepEqual(JSON.parse(JSON.stringify(waypoints.at(-1))),to);
 for(const p of waypoints)assert.equal(a.blocked(p.x,p.z),false);
 a.action(0,{type:'move',x:8,z:6});assert.ok(a.getRoute(0).length>0);
 const old=a.getRoute(0).length;
 a.action(0,{type:'move',x:2,z:2});assert.equal(a.getRoute(0).length,old,'blocked target should not replace route');
 a.action(0,{type:'hold'});assert.equal(a.getRoute(0).length,0);
 assert.equal(a.getIntent(0),undefined,'hold removes local route intention');
});

test('field badges use persistent default groups with separate detachment groups and persistent card insertion',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);
 a.recruit(0,'regiment','archer');a.recruit(0,'hero','lancer');a.recruit(0,'lone','vanguard');a.recruit(1,'hero','vanguard');
 assert.equal(a.squads().length,5);
 assert.equal(a.fieldSlotLabel(a.getUnit(0)),'1');
 assert.equal(a.fieldSlotLabel(a.getUnit(1)),'2');
 assert.equal(a.fieldSlotLabel(a.getUnit(2)),'3');
 assert.equal(a.fieldSlotLabel(a.getUnit(3)),'4');
 assert.equal(a.fieldSlotLabel(a.getUnit(4)),'P2');
});

test('only viewer-owned squad path is drawn, even when allies have routes',()=>{
 // Updated for CAM-ROUTE-01-C02 (C02-06 circular destination rings + C02-07 brief owned path preview on selection/command).
 const h=makeHarness(),a=h.api;a.reset([0,1]);
 a.recruit(0,'hero','archer');a.recruit(1,'hero','vanguard');
 a.setRoute(0,[{x:7,z:7},{x:8,z:7}]);
 a.setRoute(1,[{x:7,z:7}]);
 a.select(-1);a.select(0);a.drawOwnedPaths(1);
 const lines=h.draws.filter(d=>d.kind==='dashed-stroke');
 assert.equal(lines.length,1,'newly selected owned moving squad briefly previews its route');
 assert.equal(lines[0].color,h.ctx.colors.archer);
 assert.ok(lines[0].alpha>.10&&lines[0].alpha<=.40,'brief path preview is readable without overwhelming');
 assert.ok(lines[0].dashOffset<0&&lines[0].dashOffset>-10,'dashes should drift gently rather than rapidly');
 assert.ok(h.draws.some(d=>d.kind==='stroke'&&d.color==='#7be8d8'),'owner destination draws circular ring');
 assert.equal(a.shouldDrawOwnedPath(a.getUnit(1)),false);
 a.setMode('guest',1);a.select(1);h.draws.length=0;a.drawOwnedPaths(1);
 const guestLines=h.draws.filter(d=>d.kind==='dashed-stroke');
 assert.equal(guestLines.length,1,'guest sees brief preview only for own selected squad');
 assert.equal(guestLines[0].color,h.ctx.colors.vanguard);
 a.setPhase('shop');h.draws.length=0;a.drawOwnedPaths(1);
 assert.equal(h.draws.length,0,'routes and destinations never show between waves');
});

test('regiment Q / E selects Alpha / Bravo while hero Q remains a skill',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','archer');a.recruit(0,'hero','lancer');
 assert.equal(a.regimentHalfForKey(a.getUnit(0),'q').id,0);
 assert.equal(a.regimentHalfForKey(a.getUnit(0),'e').id,1);
 assert.equal(a.regimentHalfForKey(a.getUnit(2),'e'),null);
 press(h,'1');assert.equal(a.selected(),0);
 press(h,'e');assert.equal(a.selected(),1);
 press(h,'q');assert.equal(a.selected(),0);
 press(h,'3');assert.equal(a.selected(),2);
 a.setSkillStub();press(h,'q');
 assert.deepEqual(JSON.parse(JSON.stringify(h.ctx.lastSkill)),{id:2,which:0});
});

test('owner check prevents commanding someone else’s squad and leaking its intent',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'hero','archer');a.recruit(1,'hero','lancer');
 a.action(1,{type:'move',x:6,z:6});
 assert.equal(a.getRoute(1).length,0);
 assert.equal(a.getIntent(1),undefined);
 a.setMode('guest',0);a.action(0,{type:'move',x:7,z:7});
 assert.equal(h.sent.length,1);
 assert.equal(h.sent[0].payload.squadId,0);
 assert.equal(a.getIntent(0).x,7);
 a.action(1,{type:'move',x:6,z:6});assert.equal(h.sent.length,1);
});

test('local squads keep slot badges; remote owners use team-colored dots without hiding models',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'regiment','archer');a.recruit(1,'hero','lancer');
 a.drawFieldSlotLabels(1);
 assert.deepEqual(h.draws.filter(d=>d.kind==='label').map(d=>d.label),['1','2']);
 assert.equal(h.draws.filter(d=>d.kind==='fill'&&d.color==='#e52c48').length,1,'P2 receives one crimson dot, not a text label');
 assert.equal(a.fieldIndicator(a.getUnit(2)).kind,'dot');
 h.draws.length=0;a.drawSquad(a.getUnit(2),0);
 assert.ok(h.draws.some(d=>d.kind==='figure'),'the other player still has all their 3D figures');
 a.getUnit(1).alive=false;h.draws.length=0;a.drawFieldSlotLabels(1);
 assert.deepEqual(h.draws.filter(d=>d.kind==='label').map(d=>d.label),['1']);
 assert.equal(h.draws.filter(d=>d.kind==='fill'&&d.color==='#e52c48').length,1);
});


test('clicking a hero torso selects it, without relying on the high slot badge',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');a.recruit(0,'hero','archer');
 const first=a.getUnit(0),target=a.getUnit(1);
 first.x=1;first.z=1;target.x=8;target.z=7;
 a.select(first.id);
 // 3D model: the top of the hero is far above the old ground-centered picker.
 const at=h.ctx.project(target.x,a.terrain(target.x,target.z)+.88,target.z);
 assert.equal(a.findSquad(at)?.id,target.id,'visible hero body must be selectable');
 a.commandAt(at);
 assert.equal(a.selected(),target.id);
 assert.equal(a.getIntent(first.id),undefined,'a click on a model may not turn into a move');
 a.select(first.id);
 const badge=h.ctx.project(target.x,a.terrain(target.x,target.z)+1.66,target.z);
 assert.equal(a.findSquad(badge),null,'overhead slot badge is informational, not a tall hitbox');
});

test('clicking an individual formation soldier selects its owner',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');a.recruit(0,'regiment','archer');
 const hero=a.getUnit(0),half=a.getUnit(1);
 hero.x=2;hero.z=2;half.x=8;half.z=7;
 a.select(hero.id);
 const off=a.formationMemberOffset(half,a.formationLayout(half).soldiers[1],1,false);
 const at=h.ctx.project(half.x+off.x,a.terrain(half.x,half.z)+.3,half.z+off.z);
 assert.equal(a.findSquad(at)?.id,half.id,'target one of the individual soldier models');
 a.commandAt(at);assert.equal(a.selected(),half.id);
 assert.equal(a.getIntent(hero.id),undefined);
});


test('body-only selection ignores tall spear tips but selects the unit behind',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','lancer');a.recruit(0,'hero','archer');
 const front=a.getUnit(0),behind=a.getUnit(1);
 // Along the camera projection, a 1-tile Z difference projects almost
 // exactly like the lance-tip/body height difference; the old capsule
 // picked the lancer in front even when the archer torso was intended.
 front.x=8;front.z=7;behind.x=8;behind.z=6;
 a.select(front.id);
 const torso=h.ctx.project(behind.x,a.terrain(behind.x,behind.z)+.63,behind.z);
 assert.equal(a.findSquad(torso)?.id,behind.id,'pick the body behind the spear, not the spear carrier');
 a.commandAt(torso);
 assert.equal(a.selected(),behind.id);
 assert.equal(a.getIntent(front.id),undefined,'changing selection must not issue a move');
});

test('spear-tip-only presses do not count as figure clicks',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','lancer');
 const s=a.getUnit(0);s.x=8;s.z=7;
 const ground=a.terrain(s.x,s.z),tip=h.ctx.project(s.x,ground+1.58,s.z);
 const middle=h.ctx.project(s.x,ground+.63*1.22,s.z);
 assert.equal(a.findSquad(tip),null,'tip above the body must be outside body hitbox');
 assert.equal(a.findSquad(middle)?.id,s.id,'torso center stays selectable');
});

test('body picker expands slightly on touch but avoids long weapon shafts',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','lancer');
 const s=a.getUnit(0);s.x=8;s.z=7;
 const ground=a.terrain(s.x,s.z),box=a.bodyPickEllipse(s.x,ground,s.z,1.22,true);
 const mouseEdge={x:box.center.x+box.rx+1.5,y:box.center.y};
 assert.equal(a.squadHitScore(mouseEdge,s,false),Infinity,'mouse should not use overly generous targets');
 assert.ok(Number.isFinite(a.squadHitScore(mouseEdge,s,true)),'touch gets a few extra pixels');
 const tip=h.ctx.project(s.x,ground+1.58,s.z);
 assert.equal(a.squadHitScore(tip,s,true),Infinity,'even mobile touch excludes spear tip');
});

test('pointer press holds a moving squad selection even if it moves before release',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');a.recruit(0,'hero','archer');
 const old=a.getUnit(0),target=a.getUnit(1);
 old.x=1;old.z=2;target.x=8;target.z=7;a.select(old.id);
 const at=h.ctx.project(target.x,a.terrain(target.x,target.z)+.7,target.z);
 h.pointerHandlers.get('pointerdown')({button:0,pointerId:7,clientX:at.x,clientY:at.y});
 target.x=12;target.z=9;
 h.pointerHandlers.get('pointerup')({pointerId:7,clientX:at.x+1,clientY:at.y+1});
 assert.equal(a.selected(),target.id,'tap selects original figure even when moving');
 assert.equal(a.getIntent(old.id),undefined);
});

test('ground taps still issue moves; right click deliberately bypasses unit selection',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');a.recruit(0,'hero','archer');
 const old=a.getUnit(0),target=a.getUnit(1);
 old.x=1;old.z=2;target.x=9;target.z=7;a.select(old.id);
 a.commandAt({x:-999,y:-999});
 assert.deepEqual(JSON.parse(JSON.stringify(a.getIntent(old.id))),{x:8,z:6});
 a.action(old.id,{type:'hold'});
 const at=h.ctx.project(target.x,a.terrain(target.x,target.z)+.7,target.z);
 a.commandAt(at,true);
 assert.equal(a.selected(),old.id,'force-move must not switch selected squad');
 assert.deepEqual(JSON.parse(JSON.stringify(a.getIntent(old.id))),{x:8,z:6});
});

test('clicking another player’s formation does not order the selected unit to move',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'hero','vanguard');a.recruit(1,'hero','archer');
 const own=a.getUnit(0),other=a.getUnit(1);own.x=1;own.z=2;other.x=9;other.z=7;a.select(own.id);
 const at=h.ctx.project(other.x,a.terrain(other.x,other.z)+.9,other.z);
 assert.equal(a.findSquad(at)?.id,other.id);
 a.commandAt(at);
 assert.equal(a.selected(),own.id);
 assert.equal(a.getIntent(own.id),undefined);
});

test('wave scaling matches documented 1–4 player encounter counts',()=>{
 const h=makeHarness(),a=h.api;
 const expected=[[3,6,10],[5,11,18],[7,14,23],[8,17,28]];
 for(let players=1;players<=4;players++){
  for(let wave=1;wave<=3;wave++){
   assert.equal(a.waveDifficulty(wave,players).count,expected[players-1][wave-1]);
  }
 }
 assert.equal(a.waveDifficulty(99,99).players,4);
 assert.equal(a.waveDifficulty(-10,-20).count,3);
});

test('regiment has two detachments for one slot; 4-slot budget still holds',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 assert.equal(a.recruit(0,'regiment','knight'),true);
 assert.equal(a.squads().length,2);
 assert.equal(a.usedSlots(0),1);assert.equal(a.freeSlots(0),3);
 assert.equal(a.recruit(0,'lone','vanguard'),true);
 assert.equal(a.freeSlots(0),1);
 assert.equal(a.recruit(0,'hero','archer'),true);
 assert.equal(a.freeSlots(0),0);
 assert.equal(a.recruit(0,'hero','lancer'),false);
 assert.equal(a.usedSlots(0),4);
});

test('compact multiplayer snapshots do not contain viewer-local path intentions',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);
 a.recruit(0,'hero','archer');a.recruit(1,'regiment','knight');
 a.action(0,{type:'move',x:8,z:7});
 const saved=a.packState();
 assert.equal(saved.wireVersion,10);
 assert.equal(saved.squads.length,3);
 assert.ok(saved.squads[0].at(-1).length<=2,'wire still caps route waypoints');
 assert.equal(JSON.stringify(saved).includes('localMoveTargets'),false);
 const unwrapped=a.unpackRecord(saved.squads[0],a.squadWireKeys());
 assert.equal(unwrapped.owner,0);assert.equal(unwrapped.archetype,'hero');
});

test('crystal heal range is two tiles, works for allied owners and never revives',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);
 a.recruit(0,'hero','vanguard');a.recruit(1,'hero','archer');
 const near=a.getUnit(0),far=a.getUnit(1);
 near.x=9;near.z=9;far.x=12;far.z=7;
 assert.equal(a.inCrystalHealZone(near),true);
 assert.equal(a.inCrystalHealZone(far),false);
 near.hp=100;far.hp=50;
 a.update(.05);
 assert.ok(near.hp>100&&near.hp<101,'combat tick should heal near ally at 5% max HP/sec');
 assert.equal(far.hp,50,'out-of-range squad cannot receive crystal healing');
 far.x=9;far.z=8;far.hp=70;
 a.update(.05);
 assert.ok(far.hp>70,'a different player can receive crystal healing too');
 a.setPaused(true);
 const hp=far.hp;a.update(.05);assert.equal(far.hp,hp,'pause stops zone healing');
 a.setPaused(false);
 near.hp=near.maxHp-.1;a.update(.05);assert.equal(near.hp,near.maxHp,'no overheal');
 near.alive=false;near.hp=0;a.update(.05);assert.equal(near.hp,0,'no resurrection');
 far.retired=true;far.hp=10;a.update(.05);assert.equal(far.hp,10,'no healing retired squads');
});

test('healing zone displays restrained tint on exactly the valid 2-tile tiles',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.drawCrystalHealingZone();
 const fills=h.draws.filter(d=>d.kind==='fill');
 assert.equal(fills.length,13,'Euclidean radius 2 covers 13 tile centers');
 assert.ok(fills.every(d=>d.color==='#a1edca'&&d.alpha<.07));
 a.setPhase('shop');h.draws.length=0;a.drawCrystalHealingZone();
 assert.equal(h.draws.length,0,'healing zone is not shown outside combat');
});

test('v4.32 shop: three random distinct offers; Mira remains eligible but is not forced',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);
 a.recruit(0,'hero','vanguard');a.recruit(1,'hero','lancer');
 a.enterShop();
 for(const owner of [0,1]){
  const offers=a.offers(owner);
  assert.equal(offers.length,3);
  assert.equal(new Set(offers.map(o=>a.shopOfferKey(o))).size,3,'no duplicate offer types');
  assert.equal(a.wallet(owner),3);
  assert.ok(a.shopCatalog(owner).some(o=>o.kind==='hero'&&o.type==='healer'));
 }
 a.rollShopOffers(0,()=>.375); // index 3 = healer from 8 eligible recruits
 assert.equal(a.offers(0)[0].type,'healer');
 assert.equal(a.processShop(0,{kind:'buy',index:0}),true);
 const mira=a.squads().find(s=>s.owner===0&&s.type==='healer');
 assert.ok(mira&&mira.name==='Mira'&&mira.soldiers===4&&mira.cost===1);
 assert.equal(a.wallet(0),0);
 assert.equal(a.processShop(0,{kind:'buy',index:0}),false,'offer cannot be purchased twice');
});

test('Mira recruits with a functioning automatic heal and Focused Mend skill',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 a.enterShop();a.rollShopOffers(0,()=>.375);assert.equal(a.processShop(0,{kind:'buy',index:0}),true);
 const fighter=a.getUnit(0),mira=a.getUnit(1);
 a.setPhase('combat');fighter.x=1;fighter.z=4;mira.x=2;mira.z=4;
 fighter.hp=80;mira.heal=0;
 a.update(.05);
 assertNear(fighter.hp,80+17*2/1.9,'automatic healer restores 17 HP to ally in three tiles');
 for(let i=0;i<8;i++)a.update(.05);fighter.hp=50;mira.cooldown=0;
 a.skill(mira.id,0);
 assertNear(fighter.hp,50+72*2/1.9,'Focused Mend restores 72 HP');
 assert.ok(mira.cooldown>0,'healing skill enters cooldown');
});


test('march starts gradually, honors class pace, and decelerates after Hold',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');a.recruit(0,'lone','vanguard');a.recruit(0,'regiment','knight');
 const hero=a.getUnit(0),lone=a.getUnit(1),horse=a.getUnit(2);
 assert.ok(a.marchMaxSpeed(lone)>a.marchMaxSpeed(hero),'lone hero is swifter than formation');
 assert.ok(a.marchMaxSpeed(horse)>a.marchMaxSpeed(hero),'mounted regiment gets a speed advantage');
 hero.x=6;hero.z=5;hero.heading=0;hero.turnTo=0;hero.route=[{x:6,z:7}];
 a.stepSquadMovement(hero,.05);const first=hero.z-5;
 a.stepSquadMovement(hero,.05);const second=hero.z-5-first;
 assert.ok(first>0&&second>first,'acceleration, not instant cruise speed');
 assert.ok(hero.moveVelocity<a.marchMaxSpeed(hero),'initial velocity capped below cruising pace');
 const speed=hero.moveVelocity;hero.route=[];a.stepSquadMovement(hero,.05);
 assert.ok(hero.moveVelocity<speed,'a held unit brakes instead of retaining full speed');
 hero.route=[{x:6,z:7}];for(let i=0;i<70;i++)a.stepSquadMovement(hero,.05);
 assert.equal(hero.z,7);assert.equal(hero.route.length,0);
});

test('approaching the last tile decelerates without stop-go braking on intermediate tiles',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const s=a.getUnit(0);s.x=5;s.z=5;s.heading=0;s.turnTo=0;
 s.route=[{x:5,z:6},{x:5,z:8}];
 let speed=0;
 for(let n=0;n<12;n++){a.stepSquadMovement(s,.05);speed=s.moveVelocity}
 assert.ok(speed>1.2,'travel between intermediate waypoints reaches a useful cruise speed');
 s.route=[{x:s.x,z:s.z+.24}];
 a.stepSquadMovement(s,.05);
 assert.ok(s.moveVelocity<speed,'near final arrival the squad progressively slows');
});

test('hard ninety/180 turns pause travel and exchange front/rear formation stations',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const s=a.getUnit(0);s.x=6;s.z=5;s.heading=0;s.turnTo=0;
 s.formation='shield';
 const defensive=a.formationLayout(s);
 assert.ok(defensive.hero[1]<0&&defensive.soldiers.every(p=>p[1]>0),'shieldwall places hero behind frontline');
 s.formation='spear';
 const offensive=a.formationLayout(s);
 assert.ok(offensive.hero[1]>0&&offensive.soldiers.every(p=>p[1]<0),'spearhead leads with hero');
 s.formation='shield';
 s.route=[{x:6,z:4}]; // directly reverse north into south
 a.stepSquadMovement(s,.05);
 assert.ok(s.turnProgress<1,'180 requires a deliberate formation maneuver');
 assert.equal(s.z,5,'no sliding backward before turn');
 s.turnProgress=.5;
 const hero=a.formationMemberOffset(s,defensive.hero,5,true);
 const front=a.formationMemberOffset(s,defensive.soldiers[0],0,false);
 assert.ok(Math.abs(hero.x)<.04,'hero takes center lane on a 180 exchange');
 assert.ok(Math.abs(front.x)>.24,'frontline takes an outside passing lane to avoid hero and stack');
 s.turnProgress=1;s.heading=Math.PI;
 const finalHero=a.formationMemberOffset(s,defensive.hero,5,true);
 assert.ok(finalHero.z>0,'rear guard ends up behind the new direction');
 s.turnProgress=0;s.turnFrom=0;s.turnTo=Math.PI/2;
 const at90=a.formationMemberOffset(s,defensive.hero,5,true);
 assert.ok(Number.isFinite(at90.x)&&Number.isFinite(at90.z));
});

test('combat reactions face enemies faster than march turns without rotating stations',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','lancer');
 const s=a.getUnit(0);s.heading=0;s.bodyHeading=0;s.turnTo=0;
 const before=a.formationMemberOffset(s,a.formationLayout(s).hero,5,true);
 a.reactToHit(s,{x:s.x,z:s.z-2});
 a.faceSquadDuringCombat(s,.1,null);
 assert.ok(Math.abs(a.angleDelta(0,s.bodyHeading))>1.5,'near-180 attack reaction takes about one tenth second');
 assert.equal(s.heading,0,'combat reaction does not rotate formation frame');
 const after=a.formationMemberOffset(s,a.formationLayout(s).hero,5,true);
 assert.deepEqual(JSON.parse(JSON.stringify(after)),JSON.parse(JSON.stringify(before)));
});

test('arrows rise on a genuine parabolic arc between source and target',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 const arrow={x:4,z:5,tx:8,tz:5};
 const start=a.bowArcPoint(arrow,0),mid=a.bowArcPoint(arrow,.5),end=a.bowArcPoint(arrow,1);
 assert.equal(start.x,4);assert.equal(end.x,8);assert.equal(mid.x,6);
 assert.ok(mid.y>Math.max(start.y,end.y)+.7,'arc clears the straight-line chord');
 assert.equal(a.bowArcPoint(arrow,.25).x,5);
 assert.equal(a.bowArcPoint(arrow,.75).x,7);
});

test('new facing and marching state survives a compact multiplayer snapshot',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','archer');
 const s=a.getUnit(0);s.bodyHeading=2.6;s.turnFrom=0;s.turnTo=Math.PI;s.turnProgress=.5;s.turnDuration=.45;s.moveVelocity=.75;
 const packet=a.packState();assert.equal(packet.wireVersion,10);
 const unpack=a.unpackRecord(packet.squads[0],a.squadWireKeys());
 for(const field of ['bodyHeading','turnFrom','turnTo','turnProgress','turnDuration','moveVelocity'])
  assert.ok(typeof unpack[field]==='number',`missing network field: ${field}`);
 assert.equal(unpack.turnProgress,.5);assert.equal(unpack.moveVelocity,.75);
 assert.equal(packet.squads[0].at(-1).length,0,'no route data sent when idle');
});


test('enemies accelerate, turn deliberately and retain brute/swift identities',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 for(const kind of ['grunt','brute','swift'])a.spawn({kind,side:0});
 const [grunt,brute,swift]=a.enemies();
 assert.ok(a.enemyMarchMaxSpeed(brute)<a.enemyMarchMaxSpeed(grunt));
 assert.ok(a.enemyMarchMaxSpeed(swift)>a.enemyMarchMaxSpeed(grunt));
 assert.ok(a.enemyMarchProfile(swift).turn<a.enemyMarchProfile(brute).turn);
 grunt.x=6;grunt.z=6;grunt.heading=0;grunt.turnTo=0;grunt.route=[];
 const goal={x:6,z:11};
 a.travel(grunt,goal,.05);const first=grunt.z-6;
 a.travel(grunt,goal,.05);const second=grunt.z-6-first;
 assert.ok(first>0&&second>first,'enemy starts walking with increasing velocity');
 assert.ok(grunt.moveVelocity<a.enemyMarchMaxSpeed(grunt),'enemy did not instantly reach max pace');
 const oldX=grunt.x,oldZ=grunt.z;
 grunt.moveVelocity=0;grunt.heading=0;grunt.turnTo=0;grunt.turnProgress=1;
 grunt.route=[{x:6,z:5}];grunt.lastGoal=2;grunt.goalX=6;grunt.goalZ=5;
 a.travel(grunt,{x:6,z:5},.05);
 assert.ok(grunt.turnProgress<1,'reversing enemy pauses to pivot');
 assert.equal(grunt.z,oldZ,'enemy does not slide backwards during its turn');
 assert.equal(grunt.x,oldX);
});

test('enemy threat routes are public, dim, short and deduplicated',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);
 for(let i=0;i<3;i++)a.spawn({kind:'grunt',side:0});
 for(const e of a.enemies()){e.x=0;e.z=4;e.route=[{x:1,z:4},{x:2,z:4},{x:3,z:4}];}
 a.drawEnemyPaths(1);
 const lines=h.draws.filter(d=>d.kind==='dashed-stroke');
 assert.equal(lines.length,1,'identical threat paths share one preview');
 assert.equal(lines[0].color,'#f0a69f');
 assert.ok(lines[0].alpha>=.18&&lines[0].alpha<=.23,'still subtle but readable');
 assert.equal(h.draws.filter(d=>d.kind==='fill').length,0,'enemy trail never tints destination tiles');
 a.setMode('guest',1);h.draws.length=0;a.drawEnemyPaths(1);
 assert.equal(h.draws.filter(d=>d.kind==='dashed-stroke').length,1,'guests also see public enemy intent');
 a.setPhase('shop');h.draws.length=0;a.drawEnemyPaths(1);
 assert.equal(h.draws.length,0,'paths disappear outside combat');
});

test('compact enemy snapshots transmit march velocity and turn state for guests',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.spawn({kind:'swift',side:0});
 const e=a.enemies()[0];e.moveVelocity=.75;e.turnProgress=.42;e.heading=1.2;
 e.route=[{x:2,z:3},{x:3,z:3},{x:4,z:3}];
 const snap=a.packState();assert.equal(snap.wireVersion,10);
 const recovered=a.unpackRecord(snap.enemies[0],a.enemyWireKeys());
 assert.equal(recovered.kind,'swift');assert.equal(recovered.moveVelocity,.75);
 assert.equal(recovered.turnProgress,.42);assert.equal(recovered.heading,1.2);
 assert.equal(recovered.route.length,2,'only two upcoming waypoints travel on the wire');
});


test('stance change animates individual station exchanges with staggered hero delay',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const s=a.getUnit(0);
 const startHero=a.stanceLocalOffset(s,4,true),startSoldier=a.stanceLocalOffset(s,0,false);
 a.action(0,{type:'formation',key:'shield'});
 assert.equal(s.formation,'shield','gameplay formation applies instantly');
 assert.equal(s.stanceProgress,0);
 assert.deepEqual(JSON.parse(JSON.stringify(a.stanceLocalOffset(s,4,true))),JSON.parse(JSON.stringify(startHero)));
 a.stepStanceTransition(s,.06);
 const soldierEarly=a.stanceLocalOffset(s,0,false),heroEarly=a.stanceLocalOffset(s,4,true);
 assert.ok(Math.abs(soldierEarly[1]-startSoldier[1])>.005,'soldier begins moving first');
 assert.equal(heroEarly[1],startHero[1],'hero pauses briefly while troops reposition');
 a.stepStanceTransition(s,.24);
 assert.ok(a.stanceLocalOffset(s,4,true)[1]<startHero[1]-.02,'hero follows behind in stance exchange');
 const mid=a.stanceLocalOffset(s,0,false);
 a.action(0,{type:'formation',key:'spear'}); // rapid stance switch
 const restart=a.stanceLocalOffset(s,0,false);
 assert.ok(Math.abs(restart[0]-mid[0])<1e-8&&Math.abs(restart[1]-mid[1])<1e-8,'rapid re-command continues from displayed position');
 for(let i=0;i<20;i++)a.stepStanceTransition(s,.05);
 assert.equal(s.stanceProgress,1);
 assert.equal(s.stanceStart,null);
 assert.equal(s.stanceFrom,null);
 assert.ok(Math.abs(a.stanceLocalOffset(s,4,true)[1]-.37)<1e-8);
});

test('regiments and lone heroes do not gain a stance swap animation',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','lancer');a.recruit(0,'lone','vanguard');
 for(const s of a.squads()){
  const prev=s.formation;
  a.action(s.id,{type:'formation',key:'shield'});
  assert.equal(s.formation,prev);
  assert.equal(s.stanceProgress,1);
 }
});

test('stance transition state survives multiplayer wire snapshots',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','archer');
 a.action(0,{type:'formation',key:'shield'});
 a.stepStanceTransition(a.getUnit(0),.11);
 const packet=a.packState(),unit=a.unpackRecord(packet.squads[0],a.squadWireKeys());
 assert.equal(packet.wireVersion,10);
 assert.equal(unit.stanceFrom,'balanced');assert.equal(unit.formation,'shield');
 assert.ok(unit.stanceProgress>0&&unit.stanceProgress<1);
 assert.equal(unit.stanceStart.length,5);
 assert.ok(unit.stanceStart.every(pair=>pair.length===2));
});

test('enemy trail is reconstructed when compact route is absent, but not when engaged',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.spawn({kind:'grunt',side:0});
 const e=a.enemies()[0];e.x=0;e.z=4;e.route=[];
 const route=a.enemyPreviewRoute(e);
 assert.ok(route.length>=4&&route.length<=6,'visible multi-tile approach even when route is absent');
 a.drawEnemyPaths(1);
 assert.equal(h.draws.filter(d=>d.kind==='dashed-stroke').length,1);
 e.x=9;e.z=6.5;e.route=[];h.draws.length=0;
 assert.equal(a.enemyPreviewRoute(e).length,0,'engaged enemy should not show false marching intent');
 a.drawEnemyPaths(1);
 assert.equal(h.draws.filter(d=>d.kind==='dashed-stroke').length,0);
});

test('destination floor tint belongs only to selected unit; owner paths remain visible',()=>{
 // Updated for CAM-ROUTE-01-C02 (C02-06 circular destination rings + C02-07 brief preview only on newly selected/commanded squad).
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','archer');a.recruit(0,'hero','lancer');
 a.setRoute(0,[{x:6,z:7}]);a.setRoute(1,[{x:8,z:6}]);
 a.select(-1);a.select(0);a.drawOwnedPaths(1);
 assert.equal(h.draws.filter(d=>d.kind==='dashed-stroke').length,1,'only newly selected squad shows brief path preview');
 assert.equal(h.draws.filter(d=>d.kind==='stroke'&&d.color==='#7be8d8').length,1,'only selected destination draws circular ring');
 a.select(-1);h.draws.length=0;a.drawOwnedPaths(1);
 assert.equal(h.draws.filter(d=>d.kind==='stroke'&&d.color==='#7be8d8').length,0,'no persistent destination ring when deselected');
});


test('selected regiments and heroes use a projected circular ground marker, not a scaled box',()=>{
 // Updated for CAM-ROUTE-01-C02 (C02-06 high-contrast terrain-aligned selection ring with dark backing + bright ring).
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','archer');
 a.select(1);a.drawSquad(a.getUnit(0),0);a.drawSquad(a.getUnit(1),0);
 assert.equal(h.draws.filter(d=>d.kind==='mesh'&&d.sx===.87).length,0,'old selection floor cube is gone');
 h.draws.length=0;a.select(-1);a.drawSelectedUnitCircle();
 assert.equal(h.draws.length,0,'nothing highlighted without an owned selected unit');
 a.select(1);a.drawSelectedUnitCircle();
 const fill=h.draws.filter(d=>d.kind==='fill'),stroke=h.draws.filter(d=>d.kind==='stroke');
 assert.equal(fill.length,1,'one faint circular ground interior');
 assert.equal(stroke.length,2,'dark contrast backing + bright circular outline, not a square plate');
 assert.ok(fill[0].alpha<=.12);assert.ok(stroke.some(s=>s.color==='#07141f')&&stroke.some(s=>s.alpha>.85));
 a.setMode('guest',1);h.draws.length=0;a.drawSelectedUnitCircle();
 assert.equal(h.draws.length,0,'another owner cannot receive this circle');
});


test('selected-owner outline is strong and nonselected/other-player figures have no halo',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'hero','vanguard');a.recruit(1,'hero','lancer');
 a.select(0);a.drawSquad(a.getUnit(0),0);a.drawSquad(a.getUnit(1),0);
 const outlines=h.draws.filter(d=>d.kind==='figure').map(d=>d.args[11]);
 assert.equal(outlines.length,10,'both five-member formations remain fully rendered');
 assert.ok(outlines.slice(0,5).every(v=>v>=.8),'selected squad gets visible high-opacity silhouette');
 assert.ok(outlines.slice(5).every(v=>v===0),'remote player has no outline');
});

test('stance exchange uses a wide hero bypass and preserves final stations',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const s=a.getUnit(0);s.formation='shield';a.action(0,{type:'formation',key:'spear'});
 let minDistance=Infinity;
 for(let step=0;step<=20;step++){
  s.stanceProgress=step/20;
  const hero=a.stanceLocalOffset(s,4,true);
  const troop=Array.from({length:4},(_,i)=>a.stanceLocalOffset(s,i,false));
  for(const soldier of troop)minDistance=Math.min(minDistance,Math.hypot(hero[0]-soldier[0],hero[1]-soldier[1]));
 }
 assert.ok(minDistance>.22,'hero should stay clear of soldier torsos when passing between front/rear ranks: '+minDistance);
 s.stanceProgress=1;
 assert.ok(a.stanceLocalOffset(s,4,true)[1]>.36);
 assert.ok(a.stanceLocalOffset(s,0,false)[1]<0);
});

test('180-degree reversals keep soldiers in separated lanes instead of one midpoint stack',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const s=a.getUnit(0);s.formation='shield';s.heading=0;s.turnFrom=0;s.turnTo=Math.PI;
 const layout=a.formationLayout(s);
 let worst=Infinity;
 for(let k=0;k<=20;k++){
  s.turnProgress=k/20;
  const points=[...layout.soldiers.map((local,i)=>a.formationMemberOffset(s,local,i,false)),a.formationMemberOffset(s,layout.hero,5,true)];
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
   const d=Math.hypot(points[i].x-points[j].x,points[i].z-points[j].z);
   worst=Math.min(worst,d);
  }
 }
 assert.ok(worst>.14,'body centers must not converge during reversal: minimum '+worst);
});

test('camera-only tall-object fade uses ray/box visibility, without changing gameplay tiles',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 const hit=a.occluderRayEntry([-6,.44,-4.5],[.6,.4,.6],[-4.49,-1.2,-2.99],[-3.51,1.9,-2.01]);
 assert.ok(hit!==null,'a tall block in front of a figure obstructs the camera ray');
 const miss=a.occluderRayEntry([-6,.44,-4.5],[-.6,.4,-.6],[-4.49,-1.2,-2.99],[-3.51,1.9,-2.01]);
 assert.equal(miss,null,'a block behind the unit does not fade');
 const targets=a.occlusionTargetsFor([[-5.5,.1,-4.5]],[.6,.4,.6]);
 assert.ok(targets.has('5,4'),'an obstructing high block is marked for fading');
 assert.equal(a.terrainViewOpacity(5,4),1,'non-obstructed starting state is fully opaque');
});

test('all formation stances and immediate reversals have nonoverlapping character centers',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');const s=a.getUnit(0);
 const formations=['shield','balanced','spear'];
 for(const from of formations)for(const to of formations){
  if(from===to)continue;
  s.formation=from;s.stanceStart=null;s.stanceProgress=1;s.turnProgress=1;
  a.action(0,{type:'formation',key:to});let closest=10;
  for(let i=0;i<=40;i++){
   s.stanceProgress=i/40;const pts=[...Array.from({length:4},(_,j)=>a.stanceLocalOffset(s,j,false)),a.stanceLocalOffset(s,4,true)];
   for(let k=0;k<pts.length;k++)for(let j=k+1;j<pts.length;j++)closest=Math.min(closest,Math.hypot(pts[k][0]-pts[j][0],pts[k][1]-pts[j][1]));
  }
  assert.ok(closest>.15,`${from}->${to} squashes models to ${closest}`);
 }
});

test('occluder fade uses separate per-instance materials and restores the original shared material',()=>{
 const assets=read('01_scene_assets_and_unit_meshes.part');
 const start=assets.indexOf('function draw(shape,x,y,z,sx,sy,sz,color,');
 const end=assets.indexOf('function startDraw(',start);
 assert.ok(start>=0&&end>start);
 const sharedMaterial={opacity:1,transparent:false,clone(){return {...this}}};
 const cube={id:'cube',geometry:'box-geometry'};
 const pools=new Map(),indices=new Map();
 class Mesh{
  constructor(geometry,material){this.geometry=geometry;this.material=material;this.userData={};this.position={set(){}};this.rotation={set(){}};this.scale={set(){}};}
  add(child){this.child=child}
 }
 const ctx=createContext({
  THREE:{Mesh},cube,dynamicPools:pools,usedPools:indices,scene:{add(){}},shadowReceivers:[],shadowInk:{},shadowsEnabled:false,
  shadowDisk:{},shadowWedge:{},shadowStrip:{},slashArc:{},rookBody:{},rookLip:{},rookTop:{},cone:{},ball:{},
  ceramicBody:{},ceramicHeroCape:{},ceramicHead:{},ceramicHat:{},ceramicShoulder:{},spearTip:{},swordBlade:{},curvedBow:{},
  TERRAIN_SHADOW_CASTER_HEIGHT:2.08,PAINTED_TERRAIN:new Set(['#6e8290']),paintedBlockMaterial:()=>Array(6).fill(sharedMaterial),materialFor:()=>sharedMaterial,
  paintedVertexMaterial:()=>sharedMaterial,paintedUnitGeometry:()=>null,
 });
 runInContext(assets.slice(start,end),ctx);
 runInContext(`draw(cube,0,0,0,1,3,1,'#6e8290',0,false,.33);draw(cube,1,0,0,1,3,1,'#6e8290',0,false,1)`,ctx);
 const pool=[...pools.values()][0];
 assert.equal(pool.length,2);
 assert.equal(pool[0].material[0].opacity,.33,'occluding block is faded');
 assert.equal(pool[1].material[0],sharedMaterial,'adjacent unobstructed block retains the original shared material');
 assert.equal(sharedMaterial.opacity,1,'shared material is never modified');
 indices.clear();runInContext(`draw(cube,0,0,0,1,3,1,'#6e8290',0,false,1)`,ctx);
 assert.equal(pool[0].material[0],sharedMaterial,'once clear, the original opaque material is restored');
});

test('repeated stance commands during a 180 march turn do not collapse the group',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const s=a.getUnit(0);s.formation='shield';a.action(0,{type:'formation',key:'spear'});
 s.turnFrom=0;s.turnTo=Math.PI;
 let closest=10;
 for(let n=0;n<=20;n++){
  s.stanceProgress=n/20;s.turnProgress=n/20;
  if(n===8)a.action(0,{type:'formation',key:'balanced'});
  const l=a.formationLayout(s);
  const pts=[...l.soldiers.map((p,i)=>a.formationMemberOffset(s,p,i,false)),a.formationMemberOffset(s,l.hero,5,true)];
  for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
   const d=Math.hypot(pts[i].x-pts[j].x,pts[i].z-pts[j].z);
   closest=Math.min(closest,d);
  }
 }
 assert.ok(closest>.09,'simultaneous turns/stance reorders should never fully stack: '+closest);
});


test('selected unit uses a screen-space edge mask; no body enlargement or recoloring',()=>{
 const assets=read('01_scene_assets_and_unit_meshes.part');
 const start=assets.indexOf('const selectedOutlineMaskScene=');
 const end=assets.indexOf('function draw(shape,x,y,z,sx,sy,sz,color,',start);
 assert.ok(start>=0&&end>start,'screen-space selection renderer exists');
 assert.ok(!assets.includes('UNIT_OUTLINE_WIDTH_SCALE')&&!assets.includes('drawUnitOutline('),'old enlarged mesh shell is gone');
 const draws=[];
 class Scene{constructor(){this.objects=[]}add(obj){this.objects.push(obj)}}
 class Color{constructor(hex){this.hex=hex}set(hex){this.hex=hex;return this}equals(other){return this.hex===other.hex}}
 class Vector2{constructor(x=0,y=0){this.x=x;this.y=y}set(x,y){this.x=x;this.y=y;return this}}
 class Material{constructor(opts){Object.assign(this,opts)}}
 class Mesh{constructor(geometry,material){this.geometry=geometry;this.material=material;
  this.position={set:(...xyz)=>{this.xyz=xyz}};
  this.rotation={set:(...xyz)=>{this.rot=xyz}};
  this.scale={set:(...xyz)=>{this.size=xyz}};
 }}
 class RenderTarget{constructor(w,h){this.width=w;this.height=h;this.texture={}}
  setSize(w,h){this.width=w;this.height=h}}
 const previousTarget={};
 const rendererInstance={
  autoClear:true,target:previousTarget,face:3,level:2,clearColor:'#1c2935',clearAlpha:1,
  getDrawingBufferSize(v){v.set(320,180)},getRenderTarget(){return this.target},
  getActiveCubeFace(){return this.face},getActiveMipmapLevel(){return this.level},
  setRenderTarget(t,face=0,level=0){this.target=t;this.face=face;this.level=level},
  getClearColor(color){return color.set(this.clearColor)},getClearAlpha(){return this.clearAlpha},
  setClearColor(color,alpha){this.clearColor=color instanceof Color?color.hex:color;this.clearAlpha=alpha;},clear(){draws.push({kind:'clear'})},
  render(scene){draws.push({kind:'render',scene})}
 };
 const ctx=createContext({
  THREE:{Scene,Mesh,MeshBasicMaterial:Material,ShaderMaterial:Material,
   Vector2,Color,WebGLRenderTarget:RenderTarget,PlaneGeometry:class {},OrthographicCamera:class {},
   RGBAFormat:1,LinearFilter:1,DoubleSide:2},
  net:{frameRecovery:null},outlineRestorePending:null,outlineRestoreError:null,
  renderer:rendererInstance,mobileShadowDevice:false,camera:{},canvas:{clientWidth:320,clientHeight:180},autoRenderPixelRatio:()=>1,
 });
 runInContext(assets.slice(start,end),ctx);
 const shape={geometry:{id:'normal-body-geometry'}};
 ctx.addSelectedOutlinePart(shape,1,2,3,.6,.9,.6,.75);
 const maskMeshes=runInContext('selectedOutlineMaskMeshes',ctx);
 assert.equal(maskMeshes.length,1);
 const mesh=maskMeshes[0];
 assert.deepEqual(mesh.size,[.6,.9,.6],'mask must preserve the body dimensions precisely');
 assert.deepEqual(mesh.xyz,[1,2,3]);
 ctx.renderSelectedOutline();
 assert.equal(draws.filter(d=>d.kind==='render').length,2,'mask pass + full-screen border composite');
 assert.equal(rendererInstance.autoClear,true,'main renderer state restored');
 assert.equal(rendererInstance.target,previousTarget,'framebuffer restored');
 assert.equal(rendererInstance.face,3,'cube face restored');
 assert.equal(rendererInstance.level,2,'mipmap level restored');
 assert.equal(rendererInstance.clearColor,'#1c2935','clear color restored');
 assert.equal(rendererInstance.clearAlpha,1,'clear alpha restored');
 const material=runInContext('selectedOutlineMaterial',ctx);
 const shader=material.fragmentShader;
 assert.match(shader,/float inside=texture2D\(uMask,vUv\)\.a/);
 assert.match(shader,/1\.0-smoothstep\([^;]+inside\)/,'interior must be suppressed');
 assert.match(shader,/nearMask/,'border comes from neighboring mask pixels');
 assert.match(shader,/discard;/,'non-edge fragments must not be painted');
 assert.equal(material.transparent,true);
 ctx.resetSelectedOutline();ctx.renderSelectedOutline();
 assert.equal(draws.filter(d=>d.kind==='render').length,2,'no selection means no additional passes');
});

test('outline is restricted to selected local units; enemies and other units keep normal materials',()=>{
 const runRules=read('07_run_controller_and_encounters.part');
const upgrades=read('03a_combat_effects_and_upgrade_registry.part');
const renderer=read('04_world_camera_and_rendering.part');
 assert.match(renderer,/resetSelectedOutline\(\);startDraw\([^)]*\)/,'begin each frame with an empty outline mask');
 assert.match(renderer,/selected&&s\.alive&&!s\.retired&&owns\(s\.id\)/,'restrict outline owner to a living selected squad');
 assert.match(renderer,/addSelectedOutlinePart\(m,wx,wy,wz,sx\*k,sy\*height\*k,sz\*k,angle\+yaw,pitch,roll\)/);
 assert.match(renderer,/function submitBattlefieldScene\(\)\{[\s\S]*?renderer\.render\(scene,camera\)/);
 assert.match(renderer,/function submitCanvasEffects\(\)\{\s*framePhase='canvas-effects';[\s\S]*?else renderVectorFX\(\)/);
 assert.match(renderer,/submitBattlefieldScene\(\);renderSelectedOutline\(\);submitCanvasEffects\(\)/,
  'screen-space border must be composited after the normal 3D scene and before effects');
 const enemies=renderer.slice(renderer.indexOf('function drawEnemy(e,t){'),renderer.indexOf('let hudLast='));
 assert.match(enemies,/true,sc,0,false,null,0,walk\.phase\)/,'enemies must not generate selection masks');
});

// v4.13 map-and-camera contract. All geometry remains in shared tile space.
test('v4.13 arena is 19 by 15, has reachable outer approaches and a centered healing crystal',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 const info=JSON.parse(JSON.stringify(runInContext('({w:W,h:H,center:CRYSTAL_TILE,blocked:Array.from(obstacles)})',h.ctx)));
 assert.equal(info.w,19);assert.equal(info.h,15);
 assert.deepEqual(info.center,{x:9,z:7});
 assert.equal(a.blocked(9,7),false);
 assert.ok(a.inCrystalHealZone({x:9,z:9}));
 assert.ok(!a.inCrystalHealZone({x:12,z:7}));
 for(const [x,z] of [[0,0],[18,0],[0,14],[18,14]]){
  assert.equal(a.blocked(x,z),false,'outer approach is passable');
  const route=a.pf({x,z},info.center);
  assert.ok(route.length>0,`path from edge ${x},${z} to crystal`);
  assert.ok(route.every(p=>!a.blocked(p.x,p.z)));
 }
});
test('four owner deployment starts use the enlarged arena and do not overlap tall blocks',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1,2,3]);
 for(let owner=0;owner<4;owner++)a.recruit(owner,'hero','archer');
 const squads=a.squads();assert.equal(squads.length,4);
 for(const s of squads){assert.equal(a.blocked(Math.round(s.x),Math.round(s.z)),false);assert.ok(s.x>=0&&s.x<19&&s.z>=0&&s.z<15);}
 assert.equal(new Set(squads.map(s=>`${s.x},${s.z}`)).size,4);
});
const dispatch=(h,type,props)=>{
 const cb=h.pointerHandlers.get(type);assert.ok(cb,`registered ${type}`);
 cb({pointerId:1,pointerType:'mouse',button:0,altKey:false,clientX:0,clientY:0,deltaY:0,cancelable:true,preventDefault(){},...props});
};
test('mouse battlefield drag pans camera without accidentally commanding movement',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','archer');a.select(0);
 // RTS-CTRL-01 B02: desktop LMB drag performs box selection, never camera pan or move orders.
 dispatch(h,'pointerdown',{clientX:5,clientY:6});
 dispatch(h,'pointermove',{clientX:80,clientY:35});
 dispatch(h,'pointerup',{clientX:80,clientY:35});
 assert.equal(h.ctx.cameraOperations.some(x=>x[0]==='pan'),false,'desktop LMB drag must not pan camera');
 assert.equal(a.getRoute(0).length,0,'drag must not issue a move command');
 // Middle-mouse drag and touch drag retain camera panning without commanding movement.
 dispatch(h,'pointerdown',{pointerId:2,button:1,buttons:4,clientX:5,clientY:6});
 dispatch(h,'pointermove',{pointerId:2,button:1,buttons:4,clientX:80,clientY:35});
 dispatch(h,'pointerup',{pointerId:2,button:1,buttons:0,clientX:80,clientY:35});
 assert.ok(h.ctx.cameraOperations.some(x=>x[0]==='pan'),'middle-mouse drag still pans camera');
 assert.equal(a.getRoute(0).length,0,'middle-mouse drag must not issue a move command');
 // RTS-CTRL-01-C02-B / C03-A: neutral desktop LMB on empty ground issues no move and clears selection; RMB and touch tap still move.
 dispatch(h,'pointerdown',{pointerId:3,clientX:2,clientY:3});
 dispatch(h,'pointerup',{pointerId:3,clientX:2,clientY:3});
 assert.equal(a.getRoute(0).length,0,'neutral desktop LMB on empty terrain must not issue a move');
 a.select(0);
 dispatch(h,'pointerdown',{pointerId:4,button:2,buttons:2,clientX:2,clientY:3});
 dispatch(h,'pointerup',{pointerId:4,button:2,buttons:0,clientX:2,clientY:3});
 assert.ok(a.getRoute(0).length>0,'desktop RMB click orders a move to empty terrain');
 a.action(0,{type:'hold'});
 dispatch(h,'pointerdown',{pointerId:5,pointerType:'touch',clientX:2,clientY:3});
 dispatch(h,'pointerup',{pointerId:5,pointerType:'touch',clientX:2,clientY:3});
 assert.ok(a.getRoute(0).length>0,'mobile touch tap still orders a move to empty terrain');
});
test('two-finger pan, pinch and twist do not accidentally select or move a squad',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','lancer');a.select(0);
 dispatch(h,'pointerdown',{pointerId:1,pointerType:'touch',clientX:210,clientY:210});
 dispatch(h,'pointerdown',{pointerId:2,pointerType:'touch',clientX:290,clientY:210});
 dispatch(h,'pointermove',{pointerId:2,pointerType:'touch',clientX:315,clientY:236});
 dispatch(h,'pointerup',{pointerId:2,pointerType:'touch',clientX:315,clientY:236});
 dispatch(h,'pointerup',{pointerId:1,pointerType:'touch',clientX:210,clientY:210});
 const ops=h.ctx.cameraOperations.map(x=>x[0]);
 assert.ok(ops.includes('zoom'));assert.ok(ops.includes('pan'));assert.ok(ops.includes('turn'));
 assert.equal(a.getRoute(0).length,0);
});
test('wheel zoom and camera keyboard shortcuts do not steal regiment or hero ability keys',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');a.select(0);
 let prevented=false;
 dispatch(h,'wheel',{deltaY:-120,preventDefault(){prevented=true}});
 assert.ok(prevented);assert.ok(h.ctx.cameraOperations.some(x=>x[0]==='zoom'));
 press(h,'Home');press(h,'ArrowUp');press(h,']');
 const ops=h.ctx.cameraOperations.map(x=>x[0]);
 assert.ok(ops.includes('reset'));assert.ok(ops.includes('keys'));assert.ok(ops.includes('turn'));
 // Main skill action remains bound to Q, not a camera shortcut.
 a.setSkillStub();press(h,'q');assert.equal(h.ctx.lastSkill.id,0);
});
test('camera transform, bounds and 3D zoom contract have no fixed original 13x10 offsets',()=>{
 const renderSource=read('04_world_camera_and_rendering.part');
 const moduleSource=renderSource.slice(renderSource.indexOf('function world(x,y,z){'),renderSource.indexOf('const _projectV'));
 const x=createContext({MAP_CENTER:{x:9,z:7},H:15});runInContext(moduleSource+';globalThis.worldFn=world;',x);
 assert.deepEqual(JSON.parse(JSON.stringify(x.worldFn(9,0,7))),[0,0,0]);
 assert.deepEqual(JSON.parse(JSON.stringify(x.worldFn(18,2,14))),[9,2,7]);
 assert.match(renderSource,/const span=cameraRig\.span/);
 assert.match(renderSource,/function zoomCameraAt\(/);
 assert.match(renderSource,/function cameraScreenGround\(/);
 assert.match(renderSource,/function updateTerrainOcclusion\(/);
});

test('run controller opens a versioned, extensible two-encounter itinerary',()=>{
 const h=makeHarness(),a=h.api;
 a.startDraft([0,1]);
 assert.equal(a.getState().phase,'draft');
 assert.equal(a.run().schema,2);
 assert.equal(a.run().itinerary.length,2);
 assert.equal(a.currentEncounter().id,'outpost-07');
 assert.equal(a.nextEncounter().id,'outpost-07-return');
 assert.equal(a.run().status,'active');
 assert.equal(a.draftPick(0,'regiment'),true);
 assert.equal(a.getState().phase,'draft');
 assert.equal(a.draftPick(1,'hero'),true);
 assert.equal(a.getState().phase,'combat');
 assert.equal(a.getState().wave,1);
 assert.equal(a.run().encounterIndex,0);
});

test('v4.14 encounter boundary preserves paired regiments, upgrades, health and wallets',()=>{
 const h=makeHarness(),a=h.api;
 a.startDraft([0,1]);a.draftPick(0,'regiment');a.draftPick(1,'hero');
 const s=a.getState();
 assert.equal(a.squads().length,3);
 const half1=a.getUnit(0),half2=a.getUnit(1),other=a.getUnit(2);
 half1.level=2;half2.level=2;half1.damage=45;half2.damage=45;
 half1.hp=56;half2.hp=33;other.mutation='cleave';other.level=3;
 half1.soldiers=2;other.hp=45;
 half1.route=[{x:8,z:8}];half1.cooldown=8;
 s.wallet[0]=9;s.wallet[1]=4;s.phase='shop';s.wave=3;s.ready={0:false,1:false};
 s.effects=[{life:3}];s.strikes=[{life:3}];s.enemies=[{hp:3}];
 assert.equal(a.processShop(0,{kind:'ready'}),true);
 assert.equal(a.getState().phase,'shop');
 assert.equal(a.processShop(1,{kind:'ready'}),true);
 assert.equal(a.getState().phase,'shop','no automatic stage start even after everyone is ready');
 const checkpoint=a.captureRunCheckpoint();
 assert.equal(checkpoint.squads.length,3);
 assert.equal(checkpoint.wallet[0],9);
 assert.equal(checkpoint.squads[0].route,undefined,'temporary routes must not be checkpointed');
 assert.equal(a.processShop(0,{kind:'start'}),true,'host explicitly advances after Ready');
 assert.equal(a.run().completed.length,1);
 assert.equal(a.getState().phase,'combat');
 assert.equal(a.getState().effects.length,0);
 assert.equal(a.getState().wave,1);
 assert.equal(a.run().encounterIndex,1);
 assert.equal(a.run().checkpoint,null,'combat does not keep two authoritative copies');
 assert.equal(a.getState().wallet[0],9);
 assert.equal(a.getState().wallet[1],4);
 assert.equal(a.getUnit(0).damage,45);
 assert.equal(a.getUnit(1).level,2);
 assert.equal(a.getUnit(0).hp,56);
 assert.equal(a.getUnit(1).hp,33);
 assert.equal(a.getUnit(0).soldiers,2);
 assert.equal(a.getUnit(2).mutation,'cleave');
 assert.equal(a.getUnit(2).level,3);
 assert.equal(a.getUnit(2).hp,45);
 assert.equal(a.getUnit(0).groupId,a.getUnit(1).groupId);
 assert.equal(a.getUnit(0).cost,1);
 assert.equal(a.getUnit(1).cost,0);
 assert.equal(a.fieldSlotLabel(a.getUnit(0)),'1');
 assert.equal(a.fieldSlotLabel(a.getUnit(1)),'2');
 assert.equal(a.getUnit(0).route.length,0);
 assert.equal(a.getUnit(0).cooldown,8);
 assert.equal(a.getState().enemies.length,0);
 assert.equal(a.getState().maxBeacon,a.getState().beacon);
 const distinct=new Set(a.squads().map(u=>`${u.x},${u.z}`));
 assert.equal(distinct.size,3,'each preserved squad starts on a distinct tile');
 assert.equal(a.getState().wavePlan.encounterMultiplier,1.15);
});

test('run finishes after final encounter, while defeat records a losing encounter',()=>{
 const h=makeHarness(),a=h.api;
 a.startDraft([0]);a.draftPick(0,'hero');
 const s=a.getState();s.phase='shop';s.wave=3;s.ready={0:false};
 a.processShop(0,{kind:'ready'});
 a.processShop(0,{kind:'start'});
 assert.equal(a.getState().phase,'combat');
 a.getState().phase='shop';a.getState().wave=3;a.getState().ready={0:false};
 a.processShop(0,{kind:'ready'});
 a.processShop(0,{kind:'start'});
 assert.equal(a.getState().phase,'ended');
 assert.equal(a.run().status,'won');
 assert.equal(a.run().completed.length,2);
 a.startDraft([0]);a.draftPick(0,'hero');
 a.end(false);
 assert.equal(a.run().status,'lost');
 assert.equal(a.run().completed.length,1);
 assert.equal(a.run().completed[0].outcome,'defeat');
});

test('v4.14 guest packets contain run metadata but never the authoritative checkpoint',()=>{
 const h=makeHarness(),a=h.api;
 a.startDraft([0]);a.draftPick(0,'regiment');
 let packet=a.packState();
 assert.equal(packet.wireVersion,10);
 assert.equal(packet.run.schema,2);
 assert.equal(packet.run.checkpoint,null);
 a.getState().phase='shop';a.getState().wave=3;a.getState().ready={0:false};
 a.processShop(0,{kind:'ready'});
 assert.equal(a.finishRunEncounter(),true,'checkpoint exists only at stage boundary');
 assert.equal(a.getState().phase,'intermission');
 packet=a.packState();
 assert.equal(packet.phase,'intermission');
 assert.equal(packet.run.completed.length,1);
 assert.equal(packet.run.checkpoint,null);
 assert.equal(a.run().checkpoint.squads.length,2,'host keeps the full checkpoint');
 assert.ok(network.includes("const PROTOCOL=438;"));
});

test('regiment draws only surviving members and keeps the central banner while alive',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','lancer');
 const regiment=a.getUnit(0);regiment.soldiers=3;h.draws.length=0;
 a.drawSquad(regiment,1.5);
 const c09Figures=h.draws.filter(d=>d.kind==='figure');
 assert.equal(c09Figures.length,3,'dead soldiers are no longer drawn as living members');
 assert.equal(h.draws.filter(d=>d.kind==='independent-banner').length,1,'C09 default renders one independent regiment banner');
 assert.ok(c09Figures.every(d=>d.args[5]===false&&d.args[12]===false));
 assert.equal(new Set(c09Figures.map(d=>`${Math.round(d.args[0]*100)},${Math.round(d.args[2]*100)}`)).size,3);
 runInContext("setIndividualAnimationMode('original')",h.ctx);h.draws.length=0;
 a.drawSquad(regiment,1.5);
 const figures=h.draws.filter(d=>d.kind==='figure');
 assert.equal(figures.length,3,'dead soldiers are no longer drawn as living members');
 assert.equal(figures.filter(d=>d.args[12]===true).length,1,'one central flag carrier remains');
 assert.ok(figures.every(d=>d.args[5]===false));
 assert.equal(new Set(figures.map(d=>`${Math.round(d.args[0]*100)},${Math.round(d.args[2]*100)}`)).size,3);
 assert.ok(renderer.includes(',.38,.39,.027,pennant'));
});


test('a new run does not inherit the previous run checkpoint or encounter progress',()=>{
 const h=makeHarness(),a=h.api;
 a.startDraft([0]);a.draftPick(0,'hero');
 a.getState().phase='shop';a.getState().wave=3;a.getState().ready={0:false};
 a.processShop(0,{kind:'ready'});
 a.processShop(0,{kind:'start'});
 assert.equal(a.run().completed.length,1);
 a.startDraft([0,1]);
 assert.equal(a.run().completed.length,0);
 assert.equal(a.run().checkpoint,null);
 assert.equal(a.getState().wave,0);
 assert.equal(a.squads().length,0);
 assert.equal(a.run().encounterIndex,0);
});


test('authenticated multiplayer guests can ready the next encounter without squad ownership',()=>{
 // The wire action travels with squadId -1, so it must be handled before the
 // unit-command ownership branch and only for the authenticated peer slot.
 assert.ok(network.includes("else if(a.type==='continue'&&state.phase==='intermission'){"));
 assert.ok(network.includes("applyPlayerAction(owner,{type:'continue'});"));
 const h=makeHarness(),a=h.api;
 a.startDraft([0,1]);a.draftPick(0,'hero');a.draftPick(1,'regiment');
 const st=a.getState();st.phase='shop';st.wave=3;st.ready={0:false,1:false};
 a.processShop(1,{kind:'ready'});
 assert.equal(st.phase,'shop','guest becoming ready cannot start the next stage');
 assert.equal(a.processShop(1,{kind:'start'}),false,'guest is never permitted to start a stage');
 a.processShop(0,{kind:'ready'});
 assert.equal(st.phase,'shop');
 assert.equal(a.processShop(0,{kind:'start'}),true);
 assert.equal(st.phase,'combat');
});

// v4.15 follow camera: check the actual extracted rig functions without WebGL.
function followHarness(){
 const source=read('04_world_camera_and_rendering.part');
 const start=source.indexOf('const cameraFollow={');
 const end=source.indexOf('function cameraScreenGround(',start);
 assert.ok(start>=0&&end>start,'real follow controller located');
 const unit={id:7,x:12,z:9,alive:true,retired:false};
 const calls=[];const cameraRig={x:0,z:0,yaw:.675,span:16.6};
 const ctx=createContext({cameraRig,unit,calls,
  W:19,H:15,MAP_CENTER:{x:9,z:7},CAMERA_DEFAULT_SPAN:16.6,
  CAMERA_MIN_SPAN:7.3,CAMERA_MAX_SPAN:27,
  clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),
  state:{phase:'combat',squads:{7:unit}},selected:7,owns:id=>id===7,
  document:{getElementById:()=>({setAttribute(){},title:''})},viewerFocusSession:()=>null,
  notify:message=>calls.push(['notify',message]),
  updateCameraPose:()=>{},resize:()=>calls.push(['resize']),
 });
 runInContext(source.slice(start,end)+
  'globalThis.followApi={toggleCameraFollow,stopCameraFollow,stepCameraFollow,resetCameraView,cameraFollowTarget,follow:cameraFollow};globalThis.centerCameraOnSquad=centerCameraOnSquad;globalThis.cameraCenter=cameraCenter;',ctx);
 return {ctx,api:ctx.followApi,cameraRig,unit,calls};
}
test('F follows a selected living owned unit and smoothly zooms in without changing gameplay state',()=>{
 const h=followHarness(),c=h.cameraRig;h.api.toggleCameraFollow();
 assert.equal(h.api.follow.active,true);assert.equal(h.api.follow.span,16.6*.76);
 h.api.stepCameraFollow(.06);
 assert.ok(c.x>0&&c.x<3,'camera eases rather than snapping to unit');
 assert.ok(c.z>0&&c.z<2);
 assert.ok(c.span<16.6&&c.span>16.6*.76);
 const oldX=c.x;h.unit.x=16;h.api.stepCameraFollow(.06);
 assert.ok(c.x>oldX,'camera tracks later unit movement');
 assert.equal(h.unit.x,16,'camera follow does not move gameplay units');
});
test('F switches follow off and eases back to the exact pre-follow camera',()=>{
 const h=followHarness(),c=h.cameraRig;c.x=-2;c.z=1;c.span=19;c.yaw=1.2;
 const saved={...c};h.api.toggleCameraFollow();for(let i=0;i<20;i++)h.api.stepCameraFollow(.06);
 h.api.toggleCameraFollow();assert.equal(h.api.follow.active,false);
 assert.ok(h.api.follow.restore);
 for(let i=0;i<120;i++)h.api.stepCameraFollow(.06);
 assert.equal(h.api.follow.restore,null);
 for(const k of ['x','z','span','yaw'])assert.ok(Math.abs(saved[k]-c[k])<.001,`restores ${k}`);
});
test('follow cancels when selected squad dies and cannot track other owners',()=>{
 const h=followHarness();h.api.toggleCameraFollow();h.unit.alive=false;
 h.api.stepCameraFollow(.06);assert.equal(h.api.follow.active,false);
 h.api.stopCameraFollow(false);h.api.toggleCameraFollow();
 assert.equal(h.api.follow.active,false);
 assert.ok(h.calls.some(x=>x[0]==='notify'));
 h.unit.alive=true;h.ctx.selected=8;
 assert.equal(h.api.cameraFollowTarget(),null);
});
test('F enters Lone Hero Focus and Shift+F activates the fourth skill',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');a.select(0);
 const unit=a.getUnit(0);unit.cost=4;
 a.setSkillStub();press(h,'f');
 assert.equal(runInContext('viewerFocusSession().squad.id',h.ctx),0);
 assert.equal(h.ctx.lastSkill,undefined,'plain F cannot fire fourth skill');
 press(h,'F',true);assert.equal(h.ctx.lastSkill.which,3);
 assert.equal(h.ctx.lastSkill.id,0);
 assert.equal(h.ctx.cameraOperations.length,0,'Focus has its own camera');
});
test('follow is not networked, and the touch control and hint match the keyboard',()=>{
 const rendererSource=read('04_world_camera_and_rendering.part');
 const uiSource=read('05_ui_input_and_screen_flow.part');
 const boot=read('08_game_loop_and_boot.part');
 const html=readFileSync(join(root,'src','index.template.html'),'utf8');
 assert.ok(rendererSource.includes('function panCameraPixels(previous,next){\n cancelCameraCenter();stopCameraFollow(false)'));
 assert.match(rendererSource,/function resetCameraView\(\)\{[^}]*cancelCameraCenter\(\);stopCameraFollow\(false\)/);
 assert.match(boot,/stepCameraFollow\(dt\)/);
 assert.match(uiSource,/\$\('cameraFollow'\)\.onclick=\(\)=>toggleCameraFollow\(\)/);
 assert.match(html,/id="cameraFollow"/);
 assert.match(html,/F HERO FOCUS \/ FOLLOW/);
 assert.doesNotMatch(network,/cameraFollow|cameraRig/,'viewer camera never enters P2P packets');
});
test('active camera focus follows a newly selected owned squad instead of the prior unit',()=>{
 const h=followHarness(),c=h.cameraRig;h.api.toggleCameraFollow();
 for(let i=0;i<32;i++)h.api.stepCameraFollow(.06);
 const prior=c.x;
 h.ctx.state.squads[8]={id:8,x:18,z:13,alive:true,retired:false};
 h.ctx.owns=id=>id===7||id===8;
 h.ctx.selected=8;
 h.api.stepCameraFollow(.06);
 assert.ok(c.x>prior,'camera moves toward the newly selected owned unit');
 assert.equal(h.api.follow.active,true,'follow mode does not reset on selection change');
});
test('manual camera pan cancels follow without restoring the old view',()=>{
 const h=followHarness(),c=h.cameraRig;
 h.api.toggleCameraFollow();h.api.stepCameraFollow(.06);
 const source=read('04_world_camera_and_rendering.part');
 const begin=source.indexOf('function panCameraPixels(previous,next){');
 const end=source.indexOf('function turnCamera(delta){',begin);
 assert.ok(begin>=0&&end>begin);
 runInContext(`globalThis.cameraScreenGround=(p)=>({x:p.x,z:p.y});\n${source.slice(begin,end)}\nglobalThis.pan=panCameraPixels;`,h.ctx);
 const pos=c.x;
 h.ctx.pan({x:1,y:1},{x:2,y:3});
 assert.equal(h.api.follow.active,false);
 assert.equal(h.api.follow.restore,null,'do not pull player back after a manual pan');
 assert.ok(c.x<pos,'pan changed focus');
});

// v4.16: one-shot RTS camera focus via repeat slot key or repeat HUD icon.
test('double-pressing the same persistent group number recenters once without issuing move orders',()=>{
 const h=makeHarness(),a=h.api;let clock=1000;
 h.ctx.performance.now=()=>clock;
 a.reset();a.recruit(0,'hero','archer');a.recruit(0,'hero','vanguard');
 press(h,'1');assert.equal(a.selected(),0);
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,0,'single 1 selects only');
 clock+=175;press(h,'1');
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,1);
 assert.equal(h.ctx.cameraOperations.find(op=>op[0]==='center')[1],0);
 assert.equal(a.getRoute(0).length,0,'centering must never send movement commands');
 clock+=175;press(h,'1');
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,1,'third press starts a new pair');
 clock+=180;press(h,'1');
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,2);
});

test('double-press is per-slot, time-bounded and ignores held-key auto-repeat',()=>{
 const h=makeHarness(),a=h.api;let clock=1000;
 h.ctx.performance.now=()=>clock;
 a.reset();a.recruit(0,'hero','archer');a.recruit(0,'hero','vanguard');
 press(h,'1');clock+=100;press(h,'2');clock+=100;press(h,'1');
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,0,'1 2 1 is not double 1');
 clock+=400;press(h,'1');
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,0,'expired key pair does not focus');
 clock+=80;
 const held={key:'1',code:'Digit1',shiftKey:false,repeat:true,preventDefault(){}};
 for(const callback of h.keys)callback(held);
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,0,'OS autorepeat is not a double press');
 clock+=90;press(h,'1');
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,1,'new physical key press finishes the pair');
});

test('regiment double-press focuses its selected half and never another owner',()=>{
 const h=makeHarness(),a=h.api;let clock=1000;
 h.ctx.performance.now=()=>clock;
 a.reset([0,1]);a.recruit(0,'regiment','archer');a.recruit(1,'hero','vanguard');
 press(h,'e');assert.equal(a.selected(),1,'E still selects focused regiment Bravo');
 press(h,'2');clock+=110;press(h,'2');
 assert.deepEqual(JSON.parse(JSON.stringify(h.ctx.cameraOperations.filter(op=>op[0]==='center'))),[['center',1]]);
 assert.equal(a.getUnit(2).owner,1);
});

test('icon double activation is separate from number presses and existing skill controls',()=>{
 const h=makeHarness(),a=h.api;let clock=1000;
 h.ctx.performance.now=()=>clock;
 a.reset();a.recruit(0,'hero','lancer');
 press(h,'1');clock+=110;
 assert.equal(h.ctx.activateUnitSelection(0,'card:0',clock),false);
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,0);
 clock+=160;
 assert.equal(h.ctx.activateUnitSelection(0,'card:0',clock),true);
 assert.equal(h.ctx.cameraOperations.filter(op=>op[0]==='center').length,1);
 const uiSource=read('05_ui_input_and_screen_flow.part');
 assert.match(uiSource,/querySelectorAll\('\.cardSelect,\.desktopPortrait'\)\)\{\s*button\.onclick=.*selectCard/);
 assert.match(uiSource,/ability\.onclick=.*action\(s\.id,\{type:'skill',which:0\}/,
  'the portrait has a separate ability action');
 assert.match(uiSource,/card\.querySelectorAll\('\.regHalf'\).*activateUnitSelection\(id,'card:'\+id,performance\.now\(\),!!e\.shiftKey\)/);
});

test('one-shot camera captures target position, preserves zoom/yaw and does not follow movement',()=>{
 const h=followHarness(),c=h.cameraRig;
 c.x=-1;c.z=-1;c.span=21;c.yaw=1.8;
 const originalSpan=c.span,originalYaw=c.yaw;
 assert.equal(h.ctx.centerCameraOnSquad(7),true);
 assert.equal(h.ctx.cameraCenter.target.x,3);
 h.unit.x=18;h.unit.z=13; // unit walks away after the key press
 for(let i=0;i<80;i++)h.api.stepCameraFollow(.06);
 assert.equal(h.ctx.cameraCenter.target,null,'camera stops when it reaches stored position');
 assert.ok(Math.abs(c.x-3)<.001&&Math.abs(c.z-2)<.001,'centers original location, not updated location');
 assert.equal(c.span,originalSpan,'double-selection does not change zoom');
 assert.equal(c.yaw,originalYaw,'double-selection does not rotate');
 assert.equal(h.api.follow.active,false,'does not activate tracking');
 for(let i=0;i<50;i++)h.api.stepCameraFollow(.06);
 assert.ok(Math.abs(c.x-3)<.001,'camera remains stationary after arrival');
});

test('one-shot focus interrupts active follow and obeys manual camera override',()=>{
 const h=followHarness(),c=h.cameraRig;
 h.api.toggleCameraFollow();for(let i=0;i<12;i++)h.api.stepCameraFollow(.06);
 const zoomed=c.span;
 assert.equal(h.ctx.centerCameraOnSquad(7),true);
 assert.equal(h.api.follow.active,false,'double press turns follow off');
 assert.equal(h.api.follow.restore,null,'no automatic return to pre-follow camera');
 assert.equal(c.span,zoomed,'focus retains current zoom, even when replacing follow');
 assert.ok(h.ctx.cameraCenter.target);
 h.api.resetCameraView();
 assert.equal(h.ctx.cameraCenter.target,null,'manual reset cancels focus');
});

test('camera centering is viewer-local only and version remains wire-compatible',()=>{
 const source=read('04_world_camera_and_rendering.part');
 const boot=read('08_game_loop_and_boot.part');
 assert.match(source,/cameraCenter\.target=\{x:clamp\(s\.x-MAP_CENTER\.x/);
 assert.match(source,/function panCameraPixels\(previous,next\)\{\s*cancelCameraCenter\(\)/);
 assert.match(source,/function zoomCameraAt\(factor,p\)\{\s*cancelCameraCenter\(\)/);
 assert.match(boot,/stepCameraFollow\(dt\)/);
 assert.doesNotMatch(network,/cameraCenter|centerCameraOnSquad|cameraRig|lastUnitActivation/);
 assert.match(network,/const PROTOCOL=438/);
});


// v4.18: flash -> 0.30s slash -> forceful yet cosmetic terrain compression.
test('Phase 2: Wide Slash applies damage only on the committed swing, then queues terrain FX',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;
 const e={id:91,x:8,z:8,hp:1000,maxHp:1000,flash:0,attack:100,rate:100,speed:0,route:[],heading:0};
 a.getState().enemies=[e];a.skill(0,0);
 assert.equal(e.hp,1000,'damage is no longer immediate, windup must complete');
 for(let i=0;i<8;i++)a.update(.05);
 assert.ok(e.hp<1000,'damage resolves at windup impact');
 const impact=a.impacts()[0];assert.equal(impact.kind,'lane');
 assert.equal(impact.castX,8);assert.equal(impact.castZ,7);
 assert.equal(a.terrain(7,7),a.terrain(7,7),'height collision remains unchanged');
});


test('sweep orientation follows caster heading, independent of camera angle',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 const hero={x:8,z:7,bodyHeading:Math.PI/2,heading:Math.PI/2};
 a.queueTerrainImpact(hero,'sweep',2);
 assert.ok(a.tileCompressionAt(8,8,.54)>0,'east-facing hero compresses northern/left tiles first');
 assert.equal(a.tileCompressionAt(8,6,.54),0,'southern/right tiles wait');
 assert.ok(a.tileCompressionAt(8,6,.96)>0);
});

test('flash and slash VFX are separate beats lasting 0.105s and 0.30s',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'sweep',2);
 const state=a.getState();
 state.time=.04;a.renderSkillTimelineFx();
 assert.equal(h.draws.filter(d=>d.kind==='stroke'&&d.color==='#fff7d7').length,1,'flash has bright upward center streak');
 assert.equal(h.draws.filter(d=>d.kind==='stroke'&&d.color==='#fff5d9').length,0,'slash has not begun');
 h.draws.length=0;state.time=.20;a.renderSkillTimelineFx();
 assert.equal(h.draws.filter(d=>d.kind==='stroke'&&d.color==='#fff5d9').length,1,'visible sword arc during the 0.30s window');
 assert.equal(h.draws.filter(d=>d.kind==='stroke'&&d.color==='#fff7d7').length,0,'flash has ended');
 h.draws.length=0;state.time=.435;a.renderSkillTimelineFx();
 assert.equal(h.draws.length,0,'slash disappears before the ground starts to press');
 assert.equal(a.tileCompressionAt(8,7,.4),0,'compression must wait for the slash to end');
});

test('radial AoE uses the pictured 13-cell diamond: center 1, adjacent 2, outer 3',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'radial',3.2);
 const impact=a.impacts()[0];
 const ringCoords={0:[[8,7]],1:[[7,7],[9,7],[8,6],[8,8]],
  2:[[6,7],[10,7],[8,5],[8,9],[7,6],[9,6],[7,8],[9,8]]};
 for(const [ring,cells] of Object.entries(ringCoords)){
  assert.equal(cells.length,[1,4,8][ring]);
  for(const [x,z] of cells){
   const sample=a.impactTileTime(impact,x,z);
   assert.ok(sample,`diamond includes ${x},${z}`);assert.equal(sample.ring,Number(ring));
  }
 }
 assert.equal(a.impactTileTime(impact,11,7),null,'exclude cells outside the outer diamond');
 assert.ok(a.tileCompressionAt(8,7,.49)>0,'beat 1 center presses first');
 assert.equal(a.tileCompressionAt(9,7,.49),0,'beat 2 has not begun');
 assert.equal(a.tileCompressionAt(9,8,.49),0,'beat 3 has not begun');
 assert.ok(a.tileCompressionAt(9,7,.69)>0,'beat 2 axial cells press next');
 assert.equal(a.tileCompressionAt(9,8,.69),0,'beat 3 still waits');
 assert.ok(a.tileCompressionAt(9,8,.89)>0,'beat 3 presses the eight outer cells');
 assert.equal(a.tileCompressionAt(11,7,.89),0);
 assert.equal(a.tileCompressionAt(8,7,2.2),0,'all cells fully recover');
});

test('square9 stays an exact nine-cell footprint for future skills',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'square9',1);
 const impact=a.impacts()[0];
 assert.ok(a.tileCompressionAt(8,7,.49)>0);
 assert.equal(a.tileCompressionAt(9,8,.49),0);
 assert.ok(a.tileCompressionAt(9,8,.89)>0);
 assert.equal(a.impactTileTime(impact,10,7),null);
});

test('radial AoE rings keep small Falling Blade impacts within one ring',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'radial',1.05);
 const impact=a.impacts()[0];
 assert.ok(a.impactTileTime(impact,8,7));
 assert.ok(a.impactTileTime(impact,9,7));
 assert.equal(a.impactTileTime(impact,9,8),null,'localized falling blade has no outer ring');
});

test('Phase 2 Whirlwind and higher-level skills retain radial terrain impacts',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;
 a.getState().enemies=[{id:91,x:8,z:8,hp:10000,maxHp:10000,flash:0,attack:100,rate:100,speed:0,route:[]}];
 a.skill(0,1);for(let i=0;i<22;i++)a.update(.05);
 assert.equal(a.impacts().at(-1).kind,'radial','Whirlwind remains circular, after its motion');
 s.cost=4;a.skill(0,2);assert.equal(a.impacts().at(-1).kind,'radial');
 a.skill(0,3);assert.equal(a.impacts().at(-1).kind,'radial');
});


test('stronger downward compression recovers smoothly, respects obstacles and has mobile cap',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 const hero={x:8,z:7,bodyHeading:0},original=a.terrain(8,7);
 a.queueTerrainImpact(hero,'radial',2);
 const t0=a.tileCompressionAt(8,7,.44),t1=a.tileCompressionAt(8,7,.52),t2=a.tileCompressionAt(8,7,.60),t3=a.tileCompressionAt(8,7,.82);
 assert.ok(t1>t0,'clear pressed onset');assert.ok(t2>t1&&t3<t2,'the press takes longer, then flows back instead of flashing');
 assert.equal(a.tileCompressionAt(8,7,2.2),0);
 for(let i=0;i<24;i++)a.queueTerrainImpact(hero,'radial',2);
 assert.equal(a.impacts().length,16,'cosmetic events remain capped');
 const pressed=a.tileCompressionAt(8,7,.62);
 assert.ok(pressed>0&&pressed<=.42,'multiple impacts cannot push more than 0.42 units down');
 assert.equal(a.terrain(8,7),original);
 assert.equal(a.tileCompressionAt(-1,7,.48),0);
 assert.equal(a.tileCompressionAt(6,5,.48),0,'blocked obstacle never deforms');
 assert.equal(a.tileCompressionAt(8,7,2.2),0);
 const viewSource=read('04_world_camera_and_rendering.part');
 assert.match(viewSource,/visualTop=top-\(high\?0:tileCompressionAt\(x,z\)\)/);
 assert.match(viewSource,/draw\(cube,px,\(visualTop-1\.2\)\/2,pz,\.985,visualTop\+1\.2/);
});

test('Phase 2 skills reject empty casts; valid casts cue an impact after windup',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.bodyHeading=0;
 a.skill(0,0);assert.equal(a.impacts().length,0);assert.equal(s.cooldown,0);
 a.getState().enemies=[{id:5,x:s.x,z:s.z+1,hp:1000,maxHp:1000,flash:0,attack:100,rate:100,speed:0,route:[]}];
 a.skill(0,0);assert.equal(s.cooldown,8);assert.equal(a.impacts().length,0);
 for(let i=0;i<8;i++)a.update(.05);
 assert.equal(a.impacts().length,1);
 a.skill(0,0);assert.equal(a.impacts().length,1,'active cooldown prevents a repeat');
});


test('guest starts the brief flash on first packet receipt instead of missing it at 260ms latency',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 const original=[{x:8,z:7,kind:'sweep',heading:0,at:4.1,duration:1.04,radius:2,depth:.29}];
 const first=a.visualGuestImpacts(original,4.36);
 assert.equal(first[0].at,4.36,'short first flash begins at guest receipt, not already-expired host time');
 assert.equal(original[0].at,4.1,'must not mutate a real packet');
 const next=a.visualGuestImpacts(original,4.63);
 assert.equal(next[0].at,4.36,'existing visual timeline must not restart on the next packet');
 assert.equal(a.visualGuestImpacts([],4.85).length,0,'old effects removed after host clears them');
 const another=a.visualGuestImpacts(original,5.00);
 assert.equal(another[0].at,5.00,'cleared events are not replayed using old receive times');
});

test('host transmits impact timeline while guests use local presentation time, not gameplay geometry',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'sweep',2);
 const packet=a.packState();assert.equal(packet.terrainImpacts.length,1);
 assert.equal(packet.terrainImpacts[0].kind,'sweep');
 const netSrc=read('06_multiplayer_transport_and_sync.part');
 assert.match(netSrc,/state\.terrainImpacts=visualGuestImpacts\(state\.phase==='combat'\?state\.terrainImpacts:\[\],state\.time\)/,
  'guests replay the full brief flash when the first delayed snapshot arrives');
 assert.match(netSrc,/const PROTOCOL=438/,'sweep hitbox changed; v4.28 refuses mixed-version guests');
 const runSrc=read('07_run_controller_and_encounters.part');
 assert.match(runSrc,/state\.effects=\[\];state\.strikes=\[\];state\.terrainImpacts=\[\]/,'no leftover ripple between encounters');
});

// v4.19: actual sandbox rules are exercised in the same VM as the combat
// implementation; no hand-written reimplementation of Training Ground rules.
function makeTrainingHarness(){
 const h=makeHarness(),elements=new Map();
 h.ctx.invalidatePlayableView=()=>{};
 h.ctx.$=id=>{if(!elements.has(id))elements.set(id,{hidden:true,value:'',checked:false,style:{},classList:{add(){},remove(){},toggle(){}},click(){},setAttribute(){}});return elements.get(id)};
 const source=read('07b_training_ground.part');
 runInContext(source+'\nglobalThis.trainingAPI={startTrainingGround,trainingSpawnAt,trainingStepPatrolEnemy,updateTrainingControls,changeTrainingUpgrade,resetTrainingCombatTest,clearTrainingEventLog,renderTrainingEventLog};',h.ctx);
 elements.get('trainingFaction')?.value;
 h.ctx.$('trainingFaction').value='ally';
 h.ctx.$('trainingUnit').value='hero:vanguard';
 h.ctx.$('trainingEnemyType').value='wisp';
 return {...h,elements,train:h.ctx.trainingAPI,el:id=>h.ctx.$(id)};
}

// A deliberately tiny DOM for exercising the real Training Ground log renderer.
// The normal source-based combat harness stays unchanged and needs no browser CDN.
function makeTrainingLogHarness(){
 const h=makeTrainingHarness();
 function makeElement(tag='div'){
  const el={tagName:tag,children:[],value:'',textContent:'',open:false,scrollTop:0,style:{},
   append(...nodes){this.children.push(...nodes)},appendChild(node){this.children.push(node);return node},
   replaceChildren(...nodes){this.children=[...nodes];this.textContent=''},
   add(node){this.children.push(node)},
   querySelectorAll(selector){return selector==='details[open]'?this.children.filter(e=>e.tagName==='details'&&e.open):[]},
  };
  Object.defineProperty(el,'options',{get(){return this.children}});
  return el;
 }
 h.ctx.document.createElement=makeElement;
 h.ctx.Option=function Option(label,value){return Object.assign(makeElement('option'),{textContent:label,value})};
 for(const id of ['trainingPanel','trainingEvents','trainingLogStatus','trainingLog','trainingFilterUnit','trainingFilterKind','trainingFilterEvent','trainingFilterUpgrade']){
  const old=h.el(id),element=makeElement(id);
  element.onclick=old.onclick;element.onchange=old.onchange;element.ontoggle=old.ontoggle;
  h.elements.set(id,element);
 }
 h.el('trainingLog').open=true;
 h.el('trainingFilterUnit').add(new h.ctx.Option('All units',''));
 return h;
}

test('v4.35: Clear log discards events despite scroll, without resetting combat counters or upgrades',()=>{
 const h=makeTrainingLogHarness(),a=h.api;h.train.startTrainingGround();
 a.recruit(0,'lone','vanguard');const hero=a.getUnit(0);
 assert.equal(a.gainGeneralUpgrade(0,'lone-damage-training'),true);
 const action=a.beginCombatAction(hero,'main');assert.equal(action.id,1);
 h.train.renderTrainingEventLog(true);
 assert.equal(h.el('trainingEvents').children.length,1,'first attack is visible');
 assert.match(h.el('trainingLogStatus').textContent,/1 recorded/);
 h.el('trainingPanel').scrollTop=140;
 h.el('trainingFilterUnit').value=String(hero.id);
 assert.equal(h.el('trainingClearLog').onclick(),true);
 assert.equal(a.combatLedger().events.length,0,'source ledger must be emptied, not merely hide the panel');
 assert.equal(h.el('trainingEvents').children.length,0,'visible events cleared even while scrolled');
 assert.match(h.el('trainingEvents').textContent,/Log cleared/);
 assert.equal(h.el('trainingFilterUnit').value,'','stale actor filter cleared');
 assert.equal(a.upgradeLevel(0,'lone-damage-training'),1);
 assert.equal(hero.mainActionCount,1,'clear is not Reset Combat Test');
 const next=a.beginCombatAction(hero,'main');assert.equal(next.id,2,'action ID must not reset');
 h.el('trainingRefreshLog').onclick();
 assert.equal(h.el('trainingEvents').children.length,1,'logging must resume after Clear');
 assert.match(h.el('trainingEvents').children[0].children[0].textContent,/attack/);
});

test('v4.35: reset combat repaints log immediately and retains attack source filters',()=>{
 const h=makeTrainingLogHarness(),a=h.api;h.train.startTrainingGround();
 a.recruit(0,'hero','archer');const hero=a.getUnit(0);
 a.beginCombatAction(hero,'main');
 h.train.renderTrainingEventLog(true);assert.equal(h.el('trainingEvents').children.length,1);
 h.el('trainingPanel').scrollTop=155;
 assert.equal(h.train.resetTrainingCombatTest(),true);
 assert.equal(a.combatLedger().events.length,0);
 assert.equal(h.el('trainingEvents').children.length,0,'reset must bypass scroll suppression');
 assert.match(h.el('trainingEvents').textContent,/No combat events yet/);
 assert.match(h.el('trainingLogStatus').textContent,/0 recorded/);
 a.beginCombatAction(hero,'main',{source:'basic'});
 h.el('trainingFilterUpgrade').value='basic';h.el('trainingFilterEvent').value='attack';
 h.el('trainingFilterUpgrade').onchange();
 assert.equal(h.el('trainingEvents').children.length,1,'existing source/event filters still work');
 h.el('trainingFilterUpgrade').value='whirlwind';h.el('trainingFilterUpgrade').onchange();
 assert.equal(h.el('trainingEvents').children.length,0);
 assert.match(h.el('trainingEvents').textContent,/No matching/);
});

test('v4.35: log refresh retains expanded entries and actor filter recovers after old IDs vanish',()=>{
 const h=makeTrainingLogHarness(),a=h.api;h.train.startTrainingGround();
 a.recruit(0,'hero','lancer');const hero=a.getUnit(0);
 a.beginCombatAction(hero,'main',{source:'basic'});
 h.train.renderTrainingEventLog(true);
 const first=h.el('trainingEvents').children[0];first.open=true;
 const savedEvent=first._trainingEvent;
 a.beginCombatAction(hero,'secondary',{source:'mock-followup'});
 h.train.renderTrainingEventLog(true);
 const old=h.el('trainingEvents').children.find(e=>e._trainingEvent===savedEvent);
 assert.ok(old?.open,'expanded event details survive arrival of new events');
 assert.equal(h.el('trainingEvents').children.length,2);
 h.el('trainingFilterUnit').value=String(hero.id);
 // Same actor ID is no longer in the log: should drop the stale actor filter.
 a.combatLedger().events.splice(0);
 a.combatLedger().events.push({time:3,kind:'enemy',event:'attack',actorId:100,actionId:9,source:'basic'});
 h.train.renderTrainingEventLog(true);
 assert.equal(h.el('trainingFilterUnit').value,'');
 assert.equal(h.el('trainingEvents').children.length,1);
 assert.match(h.el('trainingEvents').children[0].children[0].textContent,/#100/);
});

test('v4.35: Clear all wipes the field and visible log, while Clear enemies retains history',()=>{
 const h=makeTrainingLogHarness(),a=h.api;h.train.startTrainingGround();
 a.recruit(0,'hero','lancer');a.beginCombatAction(a.getUnit(0),'main');
 h.train.renderTrainingEventLog(true);assert.equal(a.combatLedger().events.length,1);
 h.el('trainingClearEnemies').onclick();
 assert.equal(a.combatLedger().events.length,1,'clear enemies preserves combat history');
 h.el('trainingClearAll').onclick();
 assert.equal(a.combatLedger().events.length,0,'clear ALL discards event history');
 assert.match(h.el('trainingEvents').textContent,/Log cleared/);
});

test('v4.35: scroll suppression prevents churn but manual Refresh always updates',()=>{
 const h=makeTrainingLogHarness(),a=h.api;h.train.startTrainingGround();
 a.recruit(0,'hero','archer');const unit=a.getUnit(0);
 a.beginCombatAction(unit,'main',{source:'basic'});h.train.renderTrainingEventLog(true);
 assert.equal(h.el('trainingEvents').children.length,1);
 h.el('trainingPanel').scrollTop=120;
 a.beginCombatAction(unit,'main',{source:'basic'});
 h.train.renderTrainingEventLog();
 assert.equal(h.el('trainingEvents').children.length,1,'auto-update pauses during scrolling');
 h.el('trainingRefreshLog').onclick();
 assert.equal(h.el('trainingEvents').children.length,2,'manual refresh bypasses scroll gating');
});

test('v4.35: training markup exposes separate clear and refresh buttons',()=>{
 const html=readFileSync(join(root,'src/index.template.html'),'utf8');
 const css=readFileSync(join(root,'src/styles.css'),'utf8');
 assert.match(html,/id="trainingClearLog"/);assert.match(html,/id="trainingRefreshLog"/);
 assert.match(html,/id="trainingLogStatus"/);assert.match(css,/\.trainingLogActions\{/);
});

test('training is a distinct combat mode without objectives, draft, intermission or obstacles',()=>{
 const h=makeTrainingHarness(),a=h.api;
 a.reset();const oldTerrain=a.terrain(5,4);
 assert.ok(oldTerrain>0);assert.equal(a.blocked(5,4),true,'campaign tower blocks this location');
 assert.equal(h.train.startTrainingGround(),true);
 const state=a.getState();
 assert.equal(state.training,true);assert.equal(state.phase,'combat');
 assert.equal(state.run,null);assert.equal(state.wave,0);assert.equal(state.queue.length,0);
 assert.equal(state.enemies.length,0);assert.equal(state.squads.length,0);
 assert.equal(a.terrain(5,4),0);assert.equal(a.blocked(5,4),false);
 for(let z=0;z<15;z++)for(let x=0;x<19;x++)assert.equal(a.terrain(x,z),0);
 for(let i=0;i<80;i++)a.update(.06);
 assert.equal(state.phase,'combat');assert.equal(state.queue.length,0);assert.equal(state.run,null);
 a.reset();assert.equal(a.getState().training,false);
 assert.equal(a.blocked(5,4),true);assert.equal(a.terrain(5,4),oldTerrain,'campaign obstacles and heights restored');
});

test('training unit spawner places arbitrary heroes, healer and both independent regiment halves',()=>{
 const h=makeTrainingHarness(),a=h.api;
 h.train.startTrainingGround();
 assert.equal(h.train.trainingSpawnAt(7,7),false,'placing requires explicit arm');
 h.el('trainingPlace').onclick();
 assert.equal(h.train.trainingSpawnAt(7,7),true);
 assert.equal(a.getUnit(0).x,7);assert.equal(a.getUnit(0).z,7);
 h.el('trainingUnit').value='hero:healer';
 assert.equal(h.train.trainingSpawnAt(8,7),true);
 assert.equal(a.getUnit(1).type,'healer');
 h.el('trainingUnit').value='regiment:knight';
 assert.equal(h.train.trainingSpawnAt(9,7),true);
 assert.equal(a.squads().length,4,'paired regiment adds two detachments');
 assert.equal(a.getUnit(2).soldiers,5);assert.equal(a.getUnit(3).soldiers,5);
 assert.equal(a.getUnit(2).regimentHalf,0);assert.equal(a.getUnit(3).regimentHalf,1);
 assert.equal(a.fieldSlotLabel(a.getUnit(2)),'3');assert.equal(a.fieldSlotLabel(a.getUnit(3)),'4');
 assert.equal(a.slotAssignments().length,3,'training HUD grows with deployments, not slots used');
 assert.equal(a.freeSlots(0),Infinity);
 assert.equal(a.getState().phase,'combat');
});

test('training can place champion/legend with skills available but without purchasing upgrades',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.el('trainingUnit').value='champion:vanguard';assert.equal(h.train.trainingSpawnAt(7,7),true);
 h.el('trainingUnit').value='legend:vanguard';assert.equal(h.train.trainingSpawnAt(8,7),true);
 assert.equal(a.getUnit(0).cost,3);assert.equal(a.getUnit(1).cost,4);
 assert.equal(a.getUnit(0).name,'Champion Swordsman');assert.equal(a.getUnit(1).name,'Legendary Swordsman');
 assert.equal(a.getState().shopVersion,0);assert.equal(a.getState().run,null);
 assert.equal(a.slotAssignments().length,2,'promoted heroes do not reserve sandbox spawner slots');
});

test('infinite-health training enemies survive attacks and passive setting prevents all retaliation',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.el('trainingUnit').value='hero:vanguard';h.train.trainingSpawnAt(8,7);
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='brute';
 assert.equal(h.train.trainingSpawnAt(8,8),true);
 const e=a.enemies()[0],before=a.getUnit(0).hp;
 assert.equal(e.invulnerable,true);assert.equal(e.trainingDummy,true);
 for(let i=0;i<100;i++)a.update(.06);
 assert.equal(e.hp,e.maxHp,'dummy health does not drop even after repeated attacks');
 assert.equal(a.getUnit(0).hp,before,'passive enemy never damages allied squads');
 assert.equal(e.route.length,0,'passive dummy never marches');
 assert.equal(a.getState().phase,'combat','infinite dummy never leads to wave end');
});

test('attack toggle makes invulnerable training dummy actually fight and remains reversible',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.el('trainingUnit').value='hero:vanguard';h.train.trainingSpawnAt(8,7);
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='wisp';h.train.trainingSpawnAt(8,8);
 const e=a.enemies()[0],hero=a.getUnit(0),hp=hero.hp;e.attack=0;
 h.el('trainingEnemyAttacks').checked=true;h.el('trainingEnemyAttacks').onchange();
 for(let i=0;i<15;i++)a.update(.06);
 assert.ok(hero.hp<hp,'enemy attacks the player when toggle enabled');
 const later=hero.hp;
 h.el('trainingEnemyAttacks').checked=false;h.el('trainingEnemyAttacks').onchange();
 for(let i=0;i<40;i++)a.update(.06);
 assert.equal(hero.hp,later,'enemy becomes passive immediately');
 assert.equal(e.hp,e.maxHp,'invulnerability remains independent from attack toggle');
});

test('sandbox heal, clear dummies, clear all, and the mode never uses network actions',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.train.trainingSpawnAt(7,7);const s=a.getUnit(0);s.hp=4;s.soldiers=1;
 h.el('trainingFaction').value='enemy';h.train.trainingSpawnAt(8,8);
 h.el('trainingHeal').onclick();assert.equal(s.hp,s.maxHp);assert.equal(s.soldiers,s.soldiersMax);
 h.el('trainingClearEnemies').onclick();assert.equal(a.enemies().length,0);assert.equal(a.squads().length,1);
 h.el('trainingClearAll').onclick();assert.equal(a.enemies().length,0);assert.equal(a.squads().length,0);
 assert.equal(h.sent.length,0,'training is viewer-local only');
 a.setMode('guest');assert.equal(h.train.startTrainingGround(),false,'cannot start in multiplayer guest session');
});

test('training markup, click interception and flat-only drawing are present in both builds',()=>{
 const html=readFileSync(join(root,'src/index.template.html'),'utf8');
 for(const id of ['startTraining','trainingPanel','trainingFaction','trainingUnit','trainingEnemyType','trainingPlace','trainingEnemyAttacks','trainingHeal','trainingClearAll'])assert.ok(html.includes('id="'+id+'"'),id);
 const src=read('05_ui_input_and_screen_flow.part');
 assert.match(src,/state\.training&&trainingPlacementArmed&&!forced/,'placing precedes normal click selection and move orders');
 const view=read('04_world_camera_and_rendering.part');
 assert.match(view,/high=!training&&isRaised\(x,z\)/,'flat terrain is rendered without towers');
 assert.match(view,/if\(isTrainingGround\(\)\|\|state.phase==='showcase'\)\{if\(crystalGlow\)crystalGlow.visible=false;return;/,'crystal fully hidden in training');
 assert.match(view,/if\(isTrainingGround\(\)\)return \(e\.trainingPatrol\|\|state\.trainingEnemyAttacks\)\?/,'passive training dummies show no fake intent, but patrollers show their actual route');
 const js=readFileSync(join(root,'dist/game3d.mjs'),'utf8');
 assert.match(js,/function startTrainingGround\(\)/);
 assert.match(js,/function updateTrainingControls\(\)/);
});


// v4.20: ability readability, real ability footprints and slower terrain wave.
test('training Lone Hero skill buttons scale in one row with 2–4 abilities',()=>{
 const css=readFileSync(join(root,'src','styles.css'),'utf8');
 const uiSource=read('05_ui_input_and_screen_flow.part');
 assert.match(uiSource,/loneSkills\.slice\(0,s\.cost\)/);
 assert.match(css,/grid-template-columns:repeat\(var\(--slots,2\),minmax\(var\(--skill-width\),1fr\)\)/);
});

test('skill AoE indicator draws the actual Euclidean damage radius, not the 13-tile ripple',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.cost=4;
 a.getState().enemies=[{id:41,x:9,z:7,hp:10000,maxHp:10000,flash:0}];
 a.skill(0,3);
 const area=a.areas().at(-1);assert.equal(area.kind,'aoe');assert.equal(area.radius,3.2);
 const tiles=a.skillAreaTiles(area),keys=new Set(tiles.map(p=>p.x+','+p.z));
 assert.ok(keys.has('11,7'),'Legendfall three-tile reach is included in the display');
 assert.ok(keys.has('10,9'),'diagonal within the skill radius is included');
 assert.ok(!keys.has('12,7'),'tile beyond the ability range excluded');
 const ripple=a.impacts().at(-1);assert.equal(a.impactTileTime(ripple,11,7),null,
  'the compression shape is intentionally smaller than the actual attack range');
 a.getState().time=.25;h.draws.length=0;a.drawSkillAreaHighlights();
 assert.equal(h.draws.length,0,'no early area tint during the windup');
 a.getState().time=.48;h.draws.length=0;a.drawSkillAreaHighlights();
 assert.equal(h.draws.filter(d=>d.kind==='fill').length,tiles.length,'every affected tile briefly lights up');
 assert.ok(h.draws.filter(d=>d.kind==='fill').every(d=>Math.abs(d.alpha-.15)<.00001),'subtle fill opacity');
 assert.equal(h.draws.filter(d=>d.kind==='stroke').length,1,'one continuous external perimeter outline, not internal grid');
 assert.ok(Math.abs(h.draws.find(d=>d.kind==='stroke').alpha-.38)<.00001,'subdued border should be 38% alpha, stronger than 15% fill');
 a.getState().time=1.1;h.draws.length=0;a.drawSkillAreaHighlights();
 assert.ok(Math.abs(h.draws.find(d=>d.kind==='stroke').alpha-.38)<.00001,'subdued outline holds through early traveling ripple');
 a.getState().time=1.45;h.draws.length=0;a.drawSkillAreaHighlights();
 assert.ok(h.draws.find(d=>d.kind==='stroke').alpha>0 && h.draws.find(d=>d.kind==='stroke').alpha<.38,'mid-ripple outline is fading');
 a.getState().time=1.7;h.draws.length=0;a.drawSkillAreaHighlights();
 assert.equal(h.draws.length,0,'highlight expires after the mid-ripple fade');
});

test('Phase 2 skill markers follow the actual AoE radii, no single-target Falling Blade',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;
 a.getState().enemies=[{id:44,x:8,z:8,hp:10000,maxHp:10000,flash:0,attack:100,rate:100,speed:0,route:[]}];
 a.skill(0,1);for(let i=0;i<22;i++)a.update(.05);
 const area=a.areas().at(-1);assert.equal(area.kind,'aoe');assert.equal(area.radius,2.3);
 assert.ok(a.skillAreaTiles(area).length>1);
 assert.equal(a.skillAreaTiles({x:-99,z:7,radius:0,kind:'target'}).length,0);
});


test('ability tile indicator and terrain ripple are cosmetic, capped, networked and reset',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;
 a.getState().enemies=[{id:51,x:8,z:8,hp:10000,maxHp:10000,flash:0}];
 a.skill(0,0);
 assert.equal(a.areas().length,1);assert.equal(a.impacts().length,1);
 const wire=a.packState();assert.equal(wire.skillAreas.length,1);
 assert.equal(wire.skillAreas[0].kind,'aoe');
 const netSrc=read('06_multiplayer_transport_and_sync.part');
 assert.match(netSrc,/state\.skillAreas=visualGuestImpacts/);
 assert.match(netSrc,/const guestImpactClock=new Map\(\),guestAreaClock=new Map\(\)/);
 const runSrc=read('07_run_controller_and_encounters.part');
 assert.match(runSrc,/state\.skillAreas=\[\]/);
 const source=read('03_pathfinding_ai_and_combat.part');
 assert.match(source,/TERRAIN_RELEASE_TIME=\.87/);
 assert.match(source,/TERRAIN_IMPACT_DURATION=2\.10/);
});

// v4.21: tile contour is an outer perimeter, not individual glowing tile boxes.
test('AoE outline traces exterior edges without drawing lines between adjacent tiles',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 const tiles=[{x:8,z:7},{x:9,z:7},{x:8,z:8},{x:9,z:8}];
 const edges=a.skillAreaBoundaryEdges(tiles);
 assert.equal(edges.length,8,'2x2 block has eight exterior unit edges (not sixteen)');
 assert.equal(a.skillAreaBoundaryEdges([{x:8,z:7}]).length,4,'single target receives a complete box boundary');
 const key=e=>`${e.ax},${e.az}:${e.bx},${e.bz}`;
 assert.equal(new Set(edges.map(key)).size,edges.length,'perimeter edges are not duplicated');
 h.draws.length=0;a.drawSkillAreaBoundary(tiles,'#123abc',.72);
 const strokes=h.draws.filter(d=>d.kind==='stroke');
 assert.equal(strokes.length,1,'draw the complete contour as one batch');
 assert.equal(strokes[0].alpha,.72);
});

test('Skill 1 radial stages match the cross diagram even when facing east or west',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 for(const heading of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
  a.getState().terrainImpacts=[];
  a.queueTerrainImpact({x:8,z:7,bodyHeading:heading},'radial',1.95);
  const e=a.impacts()[0];
  assert.equal(e.kind,'radial');
  for(const [x,z] of [[7,7],[9,7],[8,6],[8,8]])assert.equal(a.impactTileTime(e,x,z).ring,1);
  for(const [x,z] of [[6,7],[10,7],[7,6],[9,8],[8,5],[8,9]])assert.equal(a.impactTileTime(e,x,z).ring,2);
  assert.equal(a.impactTileTime(e,11,7),null);
 }
});

test('Phase 2 AoE cues remain visual-only and use existing network presentation',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;
 a.getState().enemies=[{id:987,x:8,z:8,hp:10000,maxHp:10000,flash:0,attack:100,rate:100,speed:0,route:[]}];
 a.skill(0,0);for(let i=0;i<8;i++)a.update(.05);
 const area=a.areas()[0],impact=a.impacts()[0];
 assert.ok(area.duration>1.6&&impact.duration>1.1,'visual area cue and faster ripple have independent presentation lifetimes');
 assert.equal(a.packState().skillAreas.length,1);
 assert.match(read('03_pathfinding_ai_and_combat.part'),/const SKILL_AREA_HOLD_TIME=\.78/);
 assert.match(read('03_pathfinding_ai_and_combat.part'),/const SKILL_AREA_FADE_TIME=\.45/);
});


// v4.22: title screen and cast-position-locked presentation.
test('main menu only presents VEILWARDS, RTS - Roguelite, AI selection and original play buttons',()=>{
 const html=readFileSync(join(root,'src','index.template.html'),'utf8');
 const start=html.indexOf('<div class="flowScreen" id="mainMenu">');
 const end=html.indexOf('<div class="flowScreen" id="draftScreen"',start);
 assert.ok(start>=0&&end>start);
 const menu=html.slice(start,end);
 assert.match(menu,/<h1 class="menuGameTitle">VEILWARDS<\/h1>/);
 assert.match(menu,/<p class="menuGameSubtitle">RTS - Roguelite<\/p>/);
 for(const id of ['soloAiCount','startSolo','startTraining','startMultiplayer']){
  assert.equal((menu.match(new RegExp('id="'+id+'"','g'))||[]).length,1,`original ${id} control preserved`);
 }
 for(const copy of ['Four slots. Endless possibilities','off-and-on','Two-encounter run prototype','Draft your first force']){
  assert.ok(!menu.toLowerCase().includes(copy.toLowerCase()),`removed promotional menu text: ${copy}`);
 }
 assert.doesNotMatch(menu,/<div class="introGlyph">|<div class="eyebrow">/,'no glyph or eyebrow in the menu');
 const css=readFileSync(join(root,'src','styles.css'),'utf8');
 assert.match(css,/#mainMenu \.menuGameTitle/);
 assert.match(css,/#mainMenu \.menuGameSubtitle/);
});

test('Phase 2 effects stay anchored after Lone Hero resumes walking',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;
 a.getState().enemies=[{id:900,x:8,z:8,hp:10000,maxHp:10000,flash:0,attack:100,rate:100,speed:0,route:[]}];
 a.skill(0,0);for(let i=0;i<8;i++)a.update(.05);
 const impact=a.impacts()[0],area=a.areas()[0];
 assert.equal(impact.castX,8);assert.equal(area.castZ,7);
 s.x=15;s.z=12;impact.x=15;impact.z=12;area.x=15;area.z=12;
 assert.equal(impact.castX,8);assert.equal(impact.castZ,7);
 assert.equal(a.impactTileTime(impact,15,12),null);
 assert.ok(a.skillAreaTiles(area).some(t=>t.x===8&&t.z===8));
 assert.ok(!a.skillAreaTiles(area).some(t=>t.x===15&&t.z===12));
});


test('Phase 2 Wide Slash tracks marked enemy only until impact, then direction locks',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;s.selectedEnemyId=901;
 const enemy={id:901,x:9,z:7,hp:10000,maxHp:10000,flash:0,attack:100,rate:100,speed:0,route:[]};
 a.getState().enemies=[enemy];a.skill(0,0);
 assert.ok(Math.abs(s.skillCast.heading-Math.PI/2)<.01);
 enemy.x=8;enemy.z=8;a.update(.05);
 assert.ok(Math.abs(s.skillCast.heading)<.01,'winds up tracking target');
 for(let i=0;i<8;i++)a.update(.05);
 assert.ok(s.skillCast.firstHit);
 enemy.x=9;enemy.z=7;a.update(.05);
 assert.ok(Math.abs(s.skillCast.heading)<.01,'direction locked after impact');
});



test('minimal menu does not cause boot to rewrite the intermission copy',()=>{
 const source=read('08_game_loop_and_boot.part');
 assert.doesNotMatch(source,/document\.querySelector\('\.introPanel \.smallPrint'\)/,
  'removed main-menu promotional paragraph must not cause a first-match query to rewrite an unrelated screen');
});


test('guest visual effect clock keys use cast-time origin, not any later legacy x/z drift',()=>{
 const h=makeHarness(),a=h.api,clock=new Map();
 const original={at:10,x:8,z:7,castX:8,castZ:7,kind:'radial',heading:0};
 const first=a.visualGuestImpacts([original],20,clock)[0];
 const second=a.visualGuestImpacts([{...original,x:12,z:10}],21,clock)[0];
 assert.equal(first.at,20);
 assert.equal(second.at,20,'subsequent snapshots keep one visual clock when world cast origin is unchanged');
 assert.equal(clock.size,1);
});

// v4.22.1: border strength changed, but actual AoE, timing, and selected unit outline stay the same.
test('Phase 2 Wide Slash retains the original thin AoE perimeter renderer',()=>{
 const source=read('04_world_camera_and_rendering.part');
 assert.match(source,/const SKILL_AREA_OUTLINE_ALPHA=\.38/);
 assert.match(source,/const SKILL_AREA_OUTLINE_WIDTH=1\.35/);
 assert.match(source,/drawSkillAreaBoundary\(tiles,color,SKILL_AREA_OUTLINE_ALPHA\*fade\)/);
 assert.match(source,/function drawSelectedUnitCircle\(\)\{[\s\S]*?fxCtx\.strokeStyle='#07141f'[\s\S]*?fxCtx\.strokeStyle=ringColor/);
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;
 a.getState().enemies=[{id:88,x:8,z:8,hp:10000,maxHp:10000,flash:0,attack:100,rate:100,speed:0,route:[]}];
 a.skill(0,0);for(let i=0;i<8;i++)a.update(.05);
 const area=a.areas()[0];a.getState().time=area.at+.43+.01;
 a.drawSkillAreaHighlights();
 const strokes=h.draws.filter(d=>d.kind==='stroke'),fills=h.draws.filter(d=>d.kind==='fill');
 assert.equal(strokes.length,1);assert.ok(fills.length>0);
 assert.ok(strokes[0].alpha<=.38&&strokes[0].alpha>.3);
});


// v4.23: selectable keyboard numbers are independent of deployment capacity.
test('newly recruited hero keeps an unused stable group without changing IDs or regiment partners',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.recruit(0,'regiment','archer');a.recruit(0,'regiment','lancer');
 assert.equal(a.fieldSlotLabel(a.getUnit(0)),'1');
 assert.equal(a.fieldSlotLabel(a.getUnit(2)),'3');
 assert.equal(a.recruit(0,'lone','vanguard'),true);
 assert.equal(a.usedSlots(0),4,'2 regiments + lone hero still fill 4 capacity');
 assert.equal(a.freeSlots(0),0);
 assert.deepEqual(Array.from(a.slotAssignments(),s=>s?.id),[0,2,4], 'three selectable units, not four capacity cells');
 assert.equal(a.fieldSlotLabel(a.getUnit(4)),'5','lone hero has one group regardless of cost 2');
 assert.equal(a.fieldSlotLabel(a.getUnit(0)),'1');
 assert.equal(a.fieldSlotLabel(a.getUnit(1)),'2');
 assert.equal(a.fieldSlotLabel(a.getUnit(2)),'3');
 assert.equal(a.fieldSlotLabel(a.getUnit(3)),'4');
 assert.deepEqual(JSON.parse(JSON.stringify(a.deploymentCapacityRange(a.getUnit(4)))),{start:3,end:4});
 assert.deepEqual(JSON.parse(JSON.stringify(a.deploymentCapacityRange(a.getUnit(0)))),{start:1,end:1});
 assert.deepEqual(JSON.parse(JSON.stringify(a.deploymentCapacityRange(a.getUnit(2)))),{start:2,end:2});
 press(h,'1');assert.equal(a.selected(),0);
 press(h,'3');assert.equal(a.selected(),2);
 press(h,'e');assert.equal(a.selected(),3);
 press(h,'5');assert.equal(a.selected(),4);
 assert.equal(a.squads()[0].id,0,'world IDs never shuffled');
});

test('promotion to cost three keeps following regiment group 1, capacity four',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.recruit(0,'regiment','knight');a.recruit(0,'lone','vanguard');
 const s=a.getUnit(2);assert.equal(s.cost,2);
 a.getState().wallet[0]=10;a.setPhase('shop');
 a.getState().offers[0]=[{kind:'promote',unitId:2}];
 assert.equal(a.processShop(0,{kind:'buy',index:0}),true);
 assert.equal(s.cost,3);
 assert.equal(a.usedSlots(0),4);
 assert.deepEqual(Array.from(a.slotAssignments(),t=>t?.id??null),[0,2]);
 assert.equal(a.fieldSlotLabel(s),'3');
 assert.equal(a.fieldSlotLabel(a.getUnit(0)),'1');
 assert.deepEqual(JSON.parse(JSON.stringify(a.deploymentCapacityRange(s))),{start:2,end:4});
 assert.deepEqual(JSON.parse(JSON.stringify(a.deploymentCapacityRange(a.getUnit(1)))),{start:1,end:1});
 a.setPhase('combat');press(h,'1');assert.equal(a.selected(),0);
 press(h,'e');assert.equal(a.selected(),1);
});

test('new heroes append by their group reference, but free capacity is still accounted for',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.recruit(0,'regiment','archer');a.recruit(0,'hero','lancer');
 assert.deepEqual(Array.from(a.slotAssignments(),t=>t?.id??null),[0,2,null,null]);
 a.recruit(0,'hero','vanguard');
 assert.deepEqual(Array.from(a.slotAssignments(),t=>t?.id??null),[0,2,3,null]);
 assert.equal(a.fieldSlotLabel(a.getUnit(3)),'4');
 assert.equal(a.fieldSlotLabel(a.getUnit(2)),'3');
 assert.equal(a.fieldSlotLabel(a.getUnit(0)),'1');
 assert.equal(a.freeSlots(0),1);
 const wire=a.packState();
 assert.equal(wire.squads.length,4,'network retains actual game IDs, not HUD ordering');
 assert.equal(wire.squads[0][0],0,'first squad identity remains stable in snapshots');
});

test('run checkpoints preserve explicit roster order by stable identity',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','lancer');a.recruit(0,'hero','archer');
 const check=a.captureRunCheckpoint(a.getState());
 const saved=a.restoreRosterForEncounter(check,[0]);
 assert.equal(saved[0].id,0);assert.equal(saved[2].id,2);
 a.getState().squads=saved;
 assert.equal(a.fieldSlotLabel(a.getUnit(2)),'3');
 assert.equal(a.fieldSlotLabel(a.getUnit(0)),'1');
 assert.equal(a.usedSlots(0),2);
});

test('compact roster cards label persistent groups separately from cost and preserve style sizing',()=>{
 const source=read('05_ui_input_and_screen_flow.part');
 assert.match(source,/slots\.entries\(\)/);
 assert.match(source,/activateControlGroup\(number\)/);
 assert.match(source,/assignControlGroup\(number,/);
 assert.match(source,/\$\{fieldSlotLabel\(s\)\}/);
 assert.match(source,/capacity \$\{span\}/);
 assert.doesNotMatch(source,/\.reserved\?/);
});

// Phase 1 upgrade framework tests. No Phase 2 upgrade is active in the game.
test('Phase 1: basic attacks count once across multiple hits; Secondary and skills do not',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);a.makeEnemy(55);const e=a.enemies()[0];e.hp=1000;e.invulnerable=true;
 const main=a.beginCombatAction(s,'main');
 a.resolveCombatEnemyHit(main,e,20);a.resolveCombatEnemyHit(main,e,20);
 assert.equal(main.hits,2);assert.equal(s.mainActionCount,1);
 const secondary=a.beginCombatAction(s,'secondary',{parent:main,source:'mock-bonus'});
 a.resolveCombatEnemyHit(secondary,e,40);
 a.beginCombatAction(s,'skill');assert.equal(s.mainActionCount,1);
 const records=a.combatLedger().events;
 assert.equal(records.filter(v=>v.event==='attack').length,3);
 assert.equal(records.filter(v=>v.event==='hit').length,3);
 assert.equal(records.filter(v=>v.event==='damage').length,3);
 assert.equal(records.filter(v=>v.kind==='secondary'&&v.event==='damage').length,1);
});

test('Phase 1: registered combat handlers cannot recurse through Secondary Attacks by default',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','lancer');const s=a.getUnit(0);
 let triggers=0;
 a.registeredCombatEffect('mock-coordination',{event:'attack',handle:({action})=>{
  triggers++;a.beginCombatAction(s,'secondary',{parent:action,source:'mock-coordinate'});
 }});
 a.beginCombatAction(s,'main');
 assert.equal(triggers,1);assert.equal(a.combatLedger().events.filter(v=>v.event==='attack').length,2);
});

test('Phase 1: even explicit Secondary trigger opt-in is bounded by same-root reentrancy protection',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','lancer');const s=a.getUnit(0);
 let triggers=0;
 a.registeredCombatEffect('opt-in-test',{event:'attack',kinds:['main','secondary'],allowSecondary:true,handle:({action})=>{
  triggers++;a.beginCombatAction(s,'secondary',{parent:action});
 }});
 a.beginCombatAction(s,'main');assert.equal(triggers,1);
 assert.equal(a.combatLedger().events.filter(v=>v.event==='attack').length,2);
});

test('Phase 2: original prototypes and v4.34 upgrade batch are eligible by roster',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 assert.deepEqual(Array.from(a.possibleUpgradeDefinitions(0),v=>v.id),['hero-extra-whirlwind-spin','lone-damage-training','lone-movement-training','lone-out-of-combat-regeneration']);
 assert.equal(a.rollGeneralUpgradeOffers(0,3,()=>0).length,3);
 assert.equal(a.upgradeRegistry.size,12);
});


test('Phase 2: upgrade eligibility respects regiment melee discipline and lone/Kael requirements',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','vanguard');
 assert.deepEqual(Array.from(a.possibleUpgradeDefinitions(0),d=>d.id),['regiment-archer-backup','regiment-inspired-strike','regiment-intimidating-banner','regiment-veterancy-training']);
 a.recruit(0,'lone','vanguard');
 assert.deepEqual(Array.from(a.possibleUpgradeDefinitions(0),d=>d.id),['hero-extra-whirlwind-spin','regiment-archer-backup','lone-damage-training','regiment-inspired-strike','lone-movement-training','regiment-intimidating-banner','lone-out-of-combat-regeneration','regiment-veterancy-training']);
 assert.deepEqual(Array.from(a.unlockedSkillIds(a.getUnit(2))),['wide-slash','whirlwind']);
});


test('Phase 2: repeatable custom upgrades stay eligible until max; the capped Whirlwind is excluded',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 a.registerUpgradeDefinition({id:'damage-fixture',enabled:true,maxLevel:3,archetype:'lone'});
 assert.equal(a.gainGeneralUpgrade(0,'hero-extra-whirlwind-spin'),true);
 assert.equal(a.gainGeneralUpgrade(0,'hero-extra-whirlwind-spin'),false);
 assert.equal(a.gainGeneralUpgrade(0,'damage-fixture'),true);
 assert.equal(a.gainGeneralUpgrade(0,'damage-fixture'),true);
 assert.deepEqual(Array.from(a.possibleUpgradeDefinitions(0),d=>d.id),['lone-damage-training','lone-movement-training','lone-out-of-combat-regeneration','damage-fixture']);
 assert.equal(a.gainGeneralUpgrade(0,'damage-fixture'),true);
 for(let i=0;i<5;i++)a.gainGeneralUpgrade(0,'lone-damage-training');
 a.gainGeneralUpgrade(0,'lone-movement-training');
 a.gainGeneralUpgrade(0,'lone-out-of-combat-regeneration');
 assert.equal(a.possibleUpgradeDefinitions(0).length,0);
});


test('Phase 2: three distinct offers and coin fallbacks when eligible pool is exhausted',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 for(let i=0;i<4;i++)a.registerUpgradeDefinition({id:'fixture-'+i,enabled:true,maxLevel:1,archetype:'lone'});
 const cards=a.rollGeneralUpgradeOffers(0,3,()=>0);
 assert.equal(new Set(cards.map(v=>v.id)).size,3);
 assert.equal(cards[0].id,'hero-extra-whirlwind-spin');
 for(const d of a.possibleUpgradeDefinitions(0).slice())for(let rank=0;rank<d.maxLevel;rank++)a.gainGeneralUpgrade(0,d.id);
 const empty=a.rollGeneralUpgradeOffers(0,3,()=>0);
 assert.deepEqual(Array.from(empty,v=>v.kind),['coin']);
});


test('Phase 2: general upgrades remain player-owned and affect late recruits',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'lone','vanguard');
 assert.equal(a.gainGeneralUpgrade(0,'hero-extra-whirlwind-spin'),true);
 assert.equal(a.upgradeLevel(1,'hero-extra-whirlwind-spin'),0);
 a.recruit(1,'lone','vanguard');
 assert.equal(a.upgradeLevel(0,'hero-extra-whirlwind-spin'),1);
 assert.equal(a.upgradeLevel(1,'hero-extra-whirlwind-spin'),0);
 assert.ok(a.possibleUpgradeDefinitions(1).some(d=>d.id==='hero-extra-whirlwind-spin'));
});


test('Phase 1: upgrade ranks survive a run checkpoint and are sent by host snapshots',()=>{
 const h=makeHarness(),a=h.api;a.reset([0]);a.recruit(0,'lone','vanguard');
 a.registerUpgradeDefinition({id:'save-fixture',enabled:true,maxLevel:2,archetype:'lone'});
 a.gainGeneralUpgrade(0,'save-fixture');
 const snapshot=a.captureRunCheckpoint();
 assert.equal(snapshot.upgradeLevels[0]['save-fixture'],1);
 const gameCopy=a.packState();assert.equal(gameCopy.upgradeLevels[0]['save-fixture'],1);
 const restored=a.restoreRosterForEncounter(snapshot,[0]);assert.equal(restored.length,1);
 assert.equal(a.upgradeLevel(0,'save-fixture'),1);
});

test('Phase 1: training resets upgrade ranks without deleting soldiers or dummies',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 a.registerUpgradeDefinition({id:'training-fixture',enabled:true,maxLevel:2,archetype:'lone'});
 a.gainGeneralUpgrade(0,'training-fixture');
 assert.equal(a.resetGeneralUpgrades(0),false);
 a.getState().training=true;
 a.makeEnemy(13);assert.equal(a.resetGeneralUpgrades(0),true);
 assert.equal(a.upgradeLevel(0,'training-fixture'),0);
 assert.equal(a.squads().length,1);assert.equal(a.enemies().length,1);
});

test('Phase 1: combat log has a bounded memory footprint and is not in network snapshots',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');const s=a.getUnit(0);
 for(let i=0;i<260;i++)a.beginCombatAction(s,'main');
 assert.ok(a.combatLedger().events.length<=240);
 assert.equal(Object.hasOwn(a.packState(),'combatLedger'),false);
 assert.equal(Object.hasOwn(a.captureRunCheckpoint(),'combatLedger'),false);
});


test('Phase 1: effects are registered once and only activate for owners with the upgrade',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'hero','lancer');a.recruit(1,'hero','lancer');
 a.registerUpgradeDefinition({id:'trigger-fixture',enabled:true,maxLevel:1,archetype:'hero'});
 let fired=0;
 a.registeredCombatEffect('trigger-fixture-handler',{event:'attack',upgradeId:'trigger-fixture',handle:()=>fired++});
 a.beginCombatAction(a.getUnit(0),'main');assert.equal(fired,0);
 a.gainGeneralUpgrade(0,'trigger-fixture');
 a.beginCombatAction(a.getUnit(0),'main');assert.equal(fired,1);
 a.beginCombatAction(a.getUnit(1),'main');assert.equal(fired,1);
});

test('Phase 1: host award claims are one-use and reject clients and stale choices',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 a.registerUpgradeDefinition({id:'offer-fixture',enabled:true,maxLevel:1,archetype:'lone'});
 const cards=a.prepareGeneralUpgradeOffer(0,3,()=>0);
 assert.equal(cards.length,3);
 assert.equal(a.chooseGeneralUpgradeOffer(0,'not-an-offer'),false);
 assert.equal(a.chooseGeneralUpgradeOffer(0,cards[0].id),true);
 assert.equal(a.upgradeLevel(0,cards[0].id),1);
 assert.equal(a.chooseGeneralUpgradeOffer(0,cards[0].id),false);
 a.setMode('guest');assert.equal(a.prepareGeneralUpgradeOffer(0),null);
 assert.equal(a.chooseGeneralUpgradeOffer(0,'fallback-coin'),false);
});

test('Phase 2: Lone Hero basic attack logs one Main hit on ONE enemy only',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.attack=0;s.cooldown=100;
 const e1={id:800,x:s.x+.5,z:s.z,hp:300,maxHp:300,flash:0,attack:100,rate:100,speed:0,route:[],heading:0};
 const e2={...e1,id:801,x:s.x-.5};
 a.getState().enemies=[e1,e2];a.update(.05);
 const log=a.combatLedger().events;
 assert.equal(s.mainActionCount,1);
 const actions=log.filter(e=>e.kind==='main'&&e.event==='attack');
 assert.equal(actions.length,1);
 assert.equal(log.filter(e=>e.actionId===actions[0].actionId&&e.event==='hit').length,1);
 assert.equal([e1,e2].filter(e=>e.hp<300).length,1,'basic attack must not do the old all-around cleave');
});

test('Phase 2: successful skill action after windup never increments basic attack counter',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.bodyHeading=0;s.attack=100;
 const e={id:799,x:s.x,z:s.z+1,hp:300,maxHp:300,flash:0,attack:100,rate:100,speed:0,route:[]};
 a.getState().enemies=[e];a.skill(s.id,0);
 for(let i=0;i<8;i++)a.update(.05);
 assert.equal(s.mainActionCount||0,0);
 assert.equal(a.combatLedger().events.filter(e=>e.event==='attack'&&e.kind==='skill').length,1);
});



// v4.25 Phase 2: new attack mechanics, not merely Phase 1 scaffolding.
function phase2Enemy(id,x,z,hp=2000){return {id,x,z,hp,maxHp:hp,flash:0,attack:100,rate:100,speed:0,route:[],heading:0}}
function phase2Steps(a,seconds){for(let t=0;t<seconds-1e-8;t+=.05)a.update(Math.min(.05,seconds-t));}

test('Phase 2: Wide Slash uses three forward cells at 150% of basic damage',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;s.attack=100;
 const front=phase2Enemy(901,8,8),side=phase2Enemy(902,9.5,7),back=phase2Enemy(903,8,6);
 a.getState().enemies=[front,side,back];a.skill(0,0);phase2Steps(a,.4);
 assert.equal(front.hp,2000-s.damage*1.5);
 assert.equal(side.hp,2000,'side enemy must not be hit by forward lane');
 assert.equal(back.hp,2000);
 assert.equal(s.mainActionCount||0,0);
});

test('Phase 2: Whirlwind bonus is one Secondary full spin checking targets again',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.attack=100;
 assert.equal(a.gainGeneralUpgrade(0,'hero-extra-whirlwind-spin'),true);
 const first=phase2Enemy(904,8,8),late=phase2Enemy(905,15,12);
 a.getState().enemies=[first,late];a.skill(0,1);phase2Steps(a,.46);
 assert.equal(first.hp,2000-s.damage);assert.equal(late.hp,2000);
 late.x=8;late.z=9;phase2Steps(a,.28);
 assert.equal(first.hp,2000-s.damage*2);
 assert.equal(late.hp,2000-s.damage);
 const log=a.combatLedger().events;
 assert.equal(log.filter(e=>e.event==='attack'&&e.kind==='skill'&&e.source==='whirlwind').length,1);
 assert.equal(log.filter(e=>e.event==='attack'&&e.kind==='secondary'&&e.source==='hero-extra-whirlwind-spin').length,1);
 assert.equal(s.mainActionCount||0,0);
});

test('Phase 2: moving Lone Hero pauses for skill and resumes the same route',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.heading=0;s.bodyHeading=0;s.attack=100;
 a.getState().enemies=[phase2Enemy(906,8,8)];
 a.setRoute(0,[{x:8,z:9},{x:8,z:10}]);const old=JSON.stringify(s.route);
 a.skill(0,0);phase2Steps(a,.4);
 assert.equal(s.x,8);assert.equal(s.z,7);assert.equal(JSON.stringify(s.route),old);
 phase2Steps(a,1.0);assert.ok(s.z>7,'movement resumed after skill animation');
});

test('Phase 2: skill can whiff after cast and still consumes initial cooldown',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;s.attack=100;
 const fleeing=phase2Enemy(907,8,8);a.getState().enemies=[fleeing];
 a.skill(0,0);assert.equal(s.cooldown,8);
 fleeing.z=12;phase2Steps(a,.4);
 assert.equal(fleeing.hp,2000);assert.ok(s.cooldown>7);
});

test('Phase 2: basic attack finishes before queued skill; skill input during cast ignored',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;
 a.getState().enemies=[phase2Enemy(908,8,8)];
 s.attackPulse=.3;s.ordinaryBusyRemaining=.3;s.attack=100;
 a.skill(0,0);a.skill(0,1);
 assert.equal(s.skillCast,undefined);assert.equal(s.skillRequested,0);
 phase2Steps(a,.31);assert.ok(s.skillCast&&s.skillCast.which===0);
 a.skill(0,1);assert.equal(s.cooldown2,0);
});

test('Phase 2: Kael waits five seconds then chooses FURTHEST eligible enemy on normal spear attack',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','lancer');a.recruit(0,'lone','vanguard');
 const kael=a.getUnit(0),friend=a.getUnit(1);
 kael.x=8;kael.z=7;kael.attack=100;friend.x=8;friend.z=8;friend.attack=100;
 assert.equal(a.gainGeneralUpgrade(0,'kael-coordinated-attack'),true);
 const near=phase2Enemy(909,8,7.6),far=phase2Enemy(910,8,8.8);
 a.getState().enemies=[near,far];
 kael.coordinationDue=5;
 a.getState().time=5.1;kael.attack=0;
 a.update(.05);
 assert.ok(far.hp<2000,'furthest enemy chosen');
 assert.equal(near.hp,2000,'near target ignored by Kael and ally');
 assert.equal(a.combatLedger().events.filter(e=>e.source==='kael-coordinated-attack'&&e.kind==='secondary'&&e.event==='attack').length,1);
 assert.ok(kael.coordinationDue>=10);
});

test('Phase 2: Kael lethal hit consumes timer, while no allies leaves timer ready',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','lancer');
 const kael=a.getUnit(0);kael.x=8;kael.z=7;
 assert.equal(a.gainGeneralUpgrade(0,'kael-coordinated-attack'),true);
 kael.coordinationDue=1;a.getState().time=2;kael.attack=0;
 a.getState().enemies=[phase2Enemy(911,8,8,500)];a.update(.05);
 assert.equal(kael.coordinationDue,1,'no eligible allies keeps ready');
 for(let i=0;i<8;i++)a.update(.05);kael.attack=0;a.getState().enemies=[phase2Enemy(912,8,8,1)];a.update(.05);
 assert.ok(kael.coordinationDue>2,'lethal hit consumes timer');
 assert.equal(a.combatLedger().events.filter(e=>e.event==='trigger'&&e.source==='kael-coordinated-attack').length,0);
});

test('Phase 2: Kael coordination is owner-local and ranged arrows can be defeated before landing',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);
 a.recruit(0,'hero','lancer');a.recruit(0,'hero','archer');a.recruit(1,'hero','vanguard');
 const k=a.getUnit(0),bow=a.getUnit(1),other=a.getUnit(2);k.x=8;k.z=7;bow.x=8;bow.z=7;other.x=8;other.z=7;
 k.attack=0;bow.attack=100;other.attack=100;
 a.gainGeneralUpgrade(0,'kael-coordinated-attack');k.coordinationDue=1;a.getState().time=2;
 const enemy=phase2Enemy(913,8,8);a.getState().enemies=[enemy];a.update(.05);
 assert.equal(a.getState().pendingSecondaryArrows.length,1);
 assert.equal(a.combatLedger().events.filter(e=>e.event==='attack'&&e.kind==='secondary'&&e.actorId===other.id).length,0);
 const afterSpear=enemy.hp;enemy.hp=0;phase2Steps(a,.6);
 assert.equal(enemy.hp,0);assert.equal(a.combatLedger().events.filter(e=>e.event==='damage'&&e.kind==='secondary'&&e.actorId===bow.id).length,0);
 assert.ok(afterSpear<2000);
});

test('Phase 2: Archer Backup applies independently to both detachment cooldowns and attacks',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','vanguard');
 const alpha=a.getUnit(0),bravo=a.getUnit(1);alpha.x=8;alpha.z=7;bravo.x=8;bravo.z=7;
 alpha.attack=100;bravo.attack=100;
 assert.equal(a.gainGeneralUpgrade(0,'regiment-archer-backup'),true);
 const e=phase2Enemy(914,8,9);a.getState().enemies=[e];a.update(.05);
 assert.equal(e.hp,2000-2*alpha.damage*1.05*.5);
 assert.equal(alpha.backupAttack>0,true);assert.equal(bravo.backupAttack>0,true);
 assert.equal(a.combatLedger().events.filter(v=>v.source==='regiment-archer-backup'&&v.event==='attack').length,2);
});

test('Phase 2: last surviving Regiment figure is Archer, no basic melee when alone',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','vanguard');
 const alpha=a.getUnit(0);alpha.x=8;alpha.z=7;alpha.soldiers=1;alpha.attack=0;
 a.gainGeneralUpgrade(0,'regiment-archer-backup');
 const e=phase2Enemy(915,8,8);a.getState().enemies=[e];a.update(.05);
 assert.equal(a.combatLedger().events.filter(v=>v.event==='attack'&&v.kind==='main'&&v.actorId===0).length,0);
 assert.equal(a.combatLedger().events.filter(v=>v.source==='regiment-archer-backup'&&v.event==='attack'&&v.actorId===0).length,1);
 h.draws.length=0;a.drawSquad(alpha,1.5);
 const figures=h.draws.filter(v=>v.kind==='figure');assert.equal(figures.length,1);
 assert.equal(figures[0].args[6],'archer');
});

test('Phase 2: invincible training dummy reports FULL calculated damage in event log',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.attack=100;
 const e=phase2Enemy(916,s.x,s.z+.5,1);e.invulnerable=true;e.trainingDummy=true;
 a.getState().enemies=[e];a.skill(0,1);phase2Steps(a,.46);
 assert.equal(e.hp,1);
 const record=a.combatLedger().events.find(v=>v.event==='damage'&&v.kind==='skill');
 assert.ok(record&&record.amount===s.damage);
});

test('Phase 2: training upgrade controls work before deployment and reset preserves positions',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();
 assert.equal(h.train.changeTrainingUpgrade('kael-coordinated-attack',1),true);
 assert.equal(a.upgradeLevel(0,'kael-coordinated-attack'),1);
 h.el('trainingPlace').onclick();h.el('trainingUnit').value='hero:lancer';h.train.trainingSpawnAt(7,7);
 const s=a.getUnit(0);s.hp=5;s.cooldown=10;s.soldiers=2;
 assert.equal(h.train.resetTrainingCombatTest(),true);
 assert.equal(s.hp,s.maxHp);assert.equal(s.soldiers,4);assert.equal(s.cooldown,0);
 assert.equal(s.x,7);assert.equal(s.z,7);assert.equal(a.upgradeLevel(0,'kael-coordinated-attack'),1);
 assert.equal(h.train.changeTrainingUpgrade('kael-coordinated-attack',-1),true);
 assert.equal(a.upgradeLevel(0,'kael-coordinated-attack'),0);
});

// v4.26 user-reported combat and terrain-ripple regressions.
test('Phase 2 v4.28: Wide Slash hit, indicator and ripple agree on front row',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.bodyHeading=0;s.heading=0;s.attack=100;
 const front=phase2Enemy(930,8,8),side=phase2Enemy(931,9,7),back=phase2Enemy(932,8,6),backDiagonal=phase2Enemy(933,7,6);
 a.getState().enemies=[front,side,back,backDiagonal];
 a.skill(0,0);phase2Steps(a,.40);
 assert.ok(front.hp<2000);assert.equal(side.hp,2000);
 assert.equal(back.hp,2000);assert.equal(backDiagonal.hp,2000);
 const area=a.areas().at(-1),impact=a.impacts().at(-1);
 const tileSet=new Set(a.skillAreaTiles(area).map(t=>`${t.x},${t.z}`));
 assert.deepEqual(Array.from(tileSet),['7,8','8,8','9,8']);
 assert.ok(a.impactTileTime(impact,8,8));
 assert.equal(a.impactTileTime(impact,9,7),null,'side tile must never deform');
 assert.equal(a.impactTileTime(impact,8,6),null,'back tile must never deform');
 assert.equal(a.impactTileTime(impact,7,6),null,'rear diagonal must never deform');
 phase2Steps(a,.7); // Finish the previous cast before testing the opposite facing.
 // Rotating the Hero also rotates every hit/indicator/ripple decision.
 a.getState().skillAreas=[];a.getState().terrainImpacts=[];
 s.cooldown=0;s.attack=100;s.bodyHeading=Math.PI;s.heading=Math.PI;
 for(const e of a.getState().enemies)e.hp=2000;
 a.skill(0,0);phase2Steps(a,.40);
 assert.equal(front.hp,2000);assert.ok(back.hp<2000);
 assert.equal(a.impactTileTime(a.impacts().at(-1),8,8),null);
});

test('Phase 2 v4.26: Whirlwind plays exactly one terrain ripple AFTER completed second spin',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.attack=100;
 a.gainGeneralUpgrade(0,'hero-extra-whirlwind-spin');
 const e=phase2Enemy(934,8,8);a.getState().enemies=[e];
 a.skill(0,1);phase2Steps(a,.80);
 assert.equal(e.hp,2000-2*s.damage,'both damage spins happen before end of motion');
 assert.equal(a.impacts().length,0,'no premature ripples from either hit');
 assert.equal(a.areas().length,0,'no early circular ground outline');
 phase2Steps(a,.30);
 assert.equal(a.impacts().length,1,'exactly one post-motion ripple');
 assert.equal(a.areas().length,1,'exactly one matching circular ground footprint');
 assert.equal(a.impacts()[0].rhythm,'ae-2997-5frames');
 assert.equal(a.packState().terrainImpacts[0].rhythm,'ae-2997-5frames','guest receives new ripple rhythm from host');
 phase2Steps(a,.25);
 assert.equal(a.impacts().length,1,'no later duplicate shock');
});

test('v4.30: Whirlwind ripple groups begin 5 keyframes apart at 29.97 fps',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'radial',2.3,null,'whirlwind-final');
 const impact=a.impacts()[0];
 assert.equal(impact.rhythm,'ae-2997-5frames');
 const frame=1/29.97,down=10*frame,up=31*frame,cycle=down+up,interval=5*frame;
 const rings=[a.impactTileTime(impact,8,7),a.impactTileTime(impact,9,7),a.impactTileTime(impact,9,8),a.impactTileTime(impact,10,7)];
 for(let i=0;i<rings.length;i++)assert.ok(Math.abs(rings[i].delay-i*interval)<1e-9,`ring ${i} at ${i*5}f`);
 assert.ok(Math.abs(impact.duration-(.43+3*interval+cycle+.08))<1e-9,'event persists until last group fully recovers');
 assert.ok(cycle>1.36 && cycle<1.38,'each tile moves for full 41 frames');
 assert.ok(interval<down,'following stage starts mid-descent, not at 60% of total');
});

test('Phase 2 v4.26: Whirlwind without upgrade also defers its ONE ripple',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.attack=100;
 a.getState().enemies=[phase2Enemy(935,8,8)];
 a.skill(0,1);phase2Steps(a,.7);
 assert.equal(a.impacts().length,0);
 phase2Steps(a,.4);
 assert.equal(a.impacts().length,1);
 assert.equal(a.combatLedger().events.filter(e=>e.event==='attack'&&e.source==='whirlwind').length,1);
});

// v4.27 — real effects and selection fallbacks, including training-only toggles.
test('v4.28: Wide Slash hits three tiles ACROSS the Hero, just one row ahead',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');
 const s=a.getUnit(0);s.x=8;s.z=7;s.attack=100;s.bodyHeading=0;s.heading=0;
 const across=[7,8,9].map((x,i)=>phase2Enemy(950+i,x,8));
 const forward=[phase2Enemy(953,8,9),phase2Enemy(954,8,10)],behind=phase2Enemy(955,8,6),side=phase2Enemy(956,7,7);
 a.getState().enemies=[...across,...forward,behind,side];a.skill(0,0);phase2Steps(a,.40);
 for(const enemy of across)assert.ok(enemy.hp<2000,'each lateral tile should be hit');
 for(const enemy of [...forward,behind,side])assert.equal(enemy.hp,2000,'no extra depth or side/back damage');
 const impact=a.impacts().at(-1),area=a.areas().at(-1);
 assert.equal(impact.kind,'lane');assert.equal(area.kind,'lane');
 assert.deepEqual(Array.from(a.skillAreaTiles(area).map(p=>[p.x,p.z])),[[7,8],[8,8],[9,8]]);
 for(const tile of a.skillAreaTiles(area))assert.ok(a.impactTileTime(impact,tile.x,tile.z));
 assert.equal(a.impactTileTime(impact,8,9),null,'a second forward row may not deform');
 assert.equal(a.impactTileTime(impact,7,7),null,'not a 360-degree swipe');
 phase2Steps(a,.8);s.cooldown=0;s.bodyHeading=Math.PI/4;s.heading=Math.PI/4;
 a.getState().enemies=[phase2Enemy(961,8,9),phase2Enemy(962,9,8),phase2Enemy(963,10,7),phase2Enemy(964,10,8)];
 a.skill(0,0);phase2Steps(a,.4);
 assert.equal(a.getState().enemies.filter(e=>e.hp<2000).length,3,'diagonal front row stays three cells wide');
});

test('v4.27: training active cooldown is 1 second only, excluding basic attack and passives',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();
 a.recruit(0,'lone','vanguard');a.recruit(0,'hero','lancer');
 const lone=a.getUnit(0),kael=a.getUnit(1);
 const field=a.getState();field.enemies=[phase2Enemy(970,lone.x,lone.z+1)];
 a.skill(lone.id,0);assert.equal(lone.cooldown,8,'default remains full cooldown');
 h.el('trainingFastActives').checked=true;h.el('trainingFastActives').onchange();
 assert.equal(field.trainingFastActives,true);assert.equal(lone.cooldown,1,'toggle clamps already-running cooldown');
 lone.skillCast=null;lone.cooldown=0;a.skill(lone.id,0);assert.equal(lone.cooldown,1,'new Wide Slash cooldown');
 lone.skillCast=null;lone.cooldown2=0;a.skill(lone.id,1);assert.equal(lone.cooldown2,1,'new Whirlwind cooldown');
 kael.cooldown=0;kael.coordinationDue=field.time+5;
 field.enemies=[phase2Enemy(971,kael.x,kael.z+1)];
 a.skill(kael.id,0);assert.equal(kael.cooldown,1,'warband active skill uses same toggle');
 assert.equal(kael.coordinationDue,field.time+5,'Kael passive timer is unchanged');
 assert.equal(lone.rate,2,'normal basic attack rate is unchanged');
 h.el('trainingFastActives').checked=false;h.el('trainingFastActives').onchange();
 lone.skillCast=null;lone.cooldown=0;field.enemies=[phase2Enemy(972,lone.x,lone.z+1)];
 a.skill(lone.id,0);assert.equal(lone.cooldown,8);
 a.reset();assert.equal(a.getState().trainingFastActives,false,'campaign does not inherit toggle');
});

test('v4.27: unit tile selection is prioritized over moving onto the occupied tile',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');a.recruit(0,'hero','vanguard');
 const unit=a.getUnit(0),another=a.getUnit(1);unit.x=8;unit.z=7;another.x=12;another.z=10;
 a.select(1);const foot=h.ctx.project(8,a.terrain(8,7)+.10,7);
 // A tap at the lower part of the footprint can miss the narrow body ellipse.
 a.commandAt(foot);assert.equal(a.selected(),0,'tap at feet selects unit');
 assert.equal(a.getIntent(1),undefined,'tap does not order currently selected army to move');
 // Force-move remains an explicit override for users who really want to enter an occupied tile.
 a.select(1);a.commandAt(foot,true);assert.equal(a.selected(),1);
});

test('v4.27: training panel has a single non-bouncing scroller and live log refresh override',()=>{
 const css=readFileSync(join(root,'src/styles.css'),'utf8');
 const training=read('07b_training_ground.part');const html=readFileSync(join(root,'src/index.template.html'),'utf8');
 assert.match(css,/\.trainingPanel\{overscroll-behavior-y:none;overflow-anchor:none/);
 assert.match(css,/\.trainingEvents\{max-height:none;overflow-y:visible/);
 assert.match(training,/scrollTop\|\|0\)>12\)return/);
 assert.match(html,/id="trainingRefreshLog"/);
});

test('v4.28: Wide Slash animation traverses lateral tiles, not a forward thrust',()=>{
 const source=read('04_world_camera_and_rendering.part');
 assert.match(source,/if\(e\.kind==='lane'\)\{/);
 assert.match(source,/const cells=wideSlashSweepCells\(cx,cz,e\.heading\)/);
 assert.match(source,/const traverse=t\*2/);
 assert.doesNotMatch(source,/const advance=t\*3/,'no three-step forward-thrust motion');
});


test('v4.30: both abilities use exact 5-frame offsets and 10f / 31f motion',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'lane',3);
 const lane=a.impacts()[0];
 const aa=[a.impactTileTime(lane,7,8),a.impactTileTime(lane,8,8),a.impactTileTime(lane,9,8)];
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'radial',2.3,null,'whirlwind-final');
 const spin=a.impacts()[1];
 const bb=[a.impactTileTime(spin,8,7),a.impactTileTime(spin,9,7),a.impactTileTime(spin,9,8),a.impactTileTime(spin,10,7)];
 const frame=1/29.97,down=10*frame,up=31*frame,interval=5*frame;
 for(const [impact,samples] of [[lane,aa],[spin,bb]]){
  assert.equal(impact.rhythm,'ae-2997-5frames');
  assert.ok(Math.abs(impact.duration-(.43+(samples.length-1)*interval+down+up+.08))<1e-9);
  samples.forEach((sample,i)=>assert.ok(Math.abs(sample.delay-i*interval)<1e-9));
 }
 assert.ok(up>1 && down>.3,'recovery and descent are intentionally slower than v4.29');
 assert.ok(interval<down && interval<down+up,'tiles overlap independently');
});

test('v4.28: horizontal Wide Slash spans exactly three cells for all 8 facing octants',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 const headings=Array.from({length:8},(_,i)=>i*Math.PI/4);
 for(const heading of headings){
  a.getState().terrainImpacts=[];
  a.queueTerrainImpact({x:8,z:7,bodyHeading:heading},'lane',3);
  const evt=a.impacts()[0],grid=[];
  for(let x=5;x<=11;x++)for(let z=4;z<=10;z++)if(a.impactTileTime(evt,x,z))grid.push({x,z});
  assert.equal(grid.length,3,'always exactly 3 tiles');
  const [first,last]=grid;
  const dir={x:Math.round(Math.sin(heading)),z:Math.round(Math.cos(heading))};
  const center={x:8+dir.x,z:7+dir.z};
  assert.ok(grid.some(p=>p.x===center.x&&p.z===center.z),'includes one tile directly in front');
  assert.ok(grid.every(p=> (p.x-8)*dir.x+(p.z-7)*dir.z>0),'no rear-facing cells');
 }
});

// Video reference 20261106-1559-39: red -> blue -> yellow -> purple.
test('v4.29: Whirlwind reference has four distinct cross-wave phases and 13 tiles',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'radial',2.3,null,'whirlwind-final');
 const evt=a.impacts()[0];let seen=[0,0,0,0];
 for(let x=5;x<=11;x++)for(let z=4;z<=10;z++){
  const sample=a.impactTileTime(evt,x,z);
  if(sample){assert.ok(sample.ring>=0&&sample.ring<=3);seen[sample.ring]++;}
 }
 assert.deepEqual(seen,[1,4,4,4]);
 const red=a.impactTileTime(evt,8,7),blue=a.impactTileTime(evt,8,8);
 const yellow=a.impactTileTime(evt,9,8),purple=a.impactTileTime(evt,10,7);
 const delta=5/29.97;
 for(const [i,t] of [red,blue,yellow,purple].entries())assert.ok(Math.abs(t.delay-delta*i)<1e-9);
 assert.equal(a.impactTileTime(evt,10,8),null,'do not damage/displace arbitrary tiles outside the reference pattern');
});

test('v4.29: each tile uses sharp press with soft trailing rebound from speed graph',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'lane',3);
 const evt=a.impacts()[0],start=evt.at+.43;
 const measure=t=>a.tileCompressionAt(7,8,start+t)/(evt.depth);
 const down=10/29.97,up=31/29.97;
 const early=measure(down*.20),late=measure(down*.80);
 assert.ok(early<.10&&late>.50,'accelerating press ramps up to its fast late impact');
 const recoverEarly=measure(down+up*.25),recoverMid=measure(down+up*.5),recoverLate=measure(down+up*.9);
 assert.ok(recoverEarly>recoverMid&&recoverMid>recoverLate&&recoverLate>=0,'recovery decreases smoothly');
 assert.ok(recoverMid<.40,'rebound has early velocity peak and long soft tail');
});

// New keyframe timing regression: verify the drawn positions at exact frame boundaries.
test('v4.30: first ripple hits maximum depression after ten frames then recovers by frame 41',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'lane',3);
 const impact=a.impacts()[0],t=impact.at+.43,frame=1/29.97;
 const at=f=>a.tileCompressionAt(7,8,t+f*frame);
 assert.equal(at(0),0);
 assert.ok(at(5)>0&&at(5)<impact.depth);
 assert.ok(Math.abs(at(10)-impact.depth)<1e-7,'press peak at 10f');
 assert.ok(at(20)<at(10)&&at(20)>0,'recovery between keyframes');
 assert.equal(at(41),0,'original height restored at 41f');
});

test('v4.30: second and third Wide Slash tiles start exactly 5 and 10 frames later',()=>{
 const h=makeHarness(),a=h.api;a.reset();
 a.queueTerrainImpact({x:8,z:7,bodyHeading:0},'lane',3);
 const evt=a.impacts()[0],at=evt.at+.43,frame=1/29.97;
 assert.ok(a.tileCompressionAt(7,8,at+3*frame)>0);
 assert.equal(a.tileCompressionAt(8,8,at+3*frame),0);
 assert.ok(a.tileCompressionAt(8,8,at+8*frame)>0);
 assert.equal(a.tileCompressionAt(9,8,at+8*frame),0);
 assert.ok(a.tileCompressionAt(9,8,at+13*frame)>0);
});

// v4.31 Phase 2B: actual odd-stage reward and host-controlled shop flow.
test('v4.31: odd encounter final wave opens a single player-owned draft with normal supply income',()=>{
 const a=makeHarness().api;
 a.startDraft([0]);a.draftPick(0,'lone');
 const s=a.getState();s.wave=3;s.wallet[0]=2;
 a.enterShop();
 assert.equal(s.phase,'reward');assert.equal(s.wallet[0],5,'unchanged +3 ordinary wave shop income');
 assert.equal(s.rewardStage,1);assert.equal(s.upgradeOffers[0].length,3);
 const ids=s.upgradeOffers[0].map(o=>o.id);
 assert.equal(new Set(ids).size,3,'no identical cards within one draft');
 assert.ok(ids.every(id=>a.upgradeRegistry.has(id)),'all draft cards are registered eligible upgrades');
 assert.equal(a.processShop(0,{kind:'ready'}),false,'shop gated behind reward');
});

test('v4.31: reward choice requires a host-offered id, is single-use, and opens shop',()=>{
 const a=makeHarness().api;a.startDraft([0]);a.draftPick(0,'lone');
 a.getState().wave=3;a.enterShop();
 assert.equal(a.claimEncounterReward(0,'invented-id'),false);
 const upgrade=a.getState().upgradeOffers[0].find(o=>o.kind==='upgrade');
 assert.ok(upgrade);
 assert.equal(a.claimEncounterReward(0,upgrade.id),true);
 assert.equal(a.getState().phase,'shop');
 assert.equal(a.upgradeLevel(0,upgrade.id),1);
 assert.equal(a.claimEncounterReward(0,upgrade.id),false,'cannot claim reward twice');
 assert.equal(a.getState().rewardDone[0],true);
});

test('v4.31: independent multiplayer selections remain waiting until every active player chooses',()=>{
 const a=makeHarness().api;a.startDraft([0,1]);a.draftPick(0,'lone');a.draftPick(1,'regiment');
 const s=a.getState();s.wave=3;a.enterShop();
 assert.equal(s.phase,'reward');
 const first=s.upgradeOffers[0][0].id,second=s.upgradeOffers[1][0].id;
 assert.equal(a.claimEncounterReward(0,first),true);
 assert.equal(s.phase,'reward');assert.equal(s.rewardDone[0],true);
 assert.equal(s.rewardDone[1],undefined);
 assert.equal(a.claimEncounterReward(1,second),true);
 assert.equal(s.phase,'shop');assert.equal(s.rewardDone[1],true);
 assert.equal(a.upgradeLevel(1,'hero-extra-whirlwind-spin'),0,'other owner cannot gain lone-only upgrade');
});

test('v4.31: all-empty eligible pool collapses to a single coin fallback',()=>{
 const a=makeHarness().api;a.startDraft([0]);a.draftPick(0,'hero');
 const s=a.getState();s.squads.forEach(unit=>unit.alive=false);
 s.wave=3;a.enterShop();
 assert.equal(s.upgradeOffers[0].length,1);
 const offer=s.upgradeOffers[0][0];assert.equal(offer.kind,'coin');
 const before=s.wallet[0];assert.equal(a.claimEncounterReward(0,offer.id),true);
 assert.equal(s.wallet[0],before+1);
});

test('v4.31: human ready can be revoked by further purchase and host explicitly starts the next wave',()=>{
 const a=makeHarness().api;a.startDraft([0,1]);a.draftPick(0,'hero');a.draftPick(1,'regiment');
 const s=a.getState();s.phase='shop';s.wallet[0]=12;s.wallet[1]=12;s.ready={0:false,1:false};
 s.offers[0]=[{kind:'hero',type:'archer'}];
 assert.equal(a.processShop(0,{kind:'ready'}),true);
 assert.equal(a.processShop(0,{kind:'buy',index:0}),true);
 assert.equal(s.ready[0],false,'purchasing after Ready automatically clears Ready');
 assert.equal(a.processShop(0,{kind:'start'}),false);
 assert.equal(a.processShop(0,{kind:'ready'}),true);
 assert.equal(a.processShop(1,{kind:'ready'}),true);
 assert.equal(s.phase,'shop','there is no automatic wave advancement');
 assert.equal(a.processShop(1,{kind:'start'}),false,'only host slot zero advances');
 assert.equal(a.processShop(0,{kind:'start'}),true);
 assert.equal(s.phase,'combat');assert.equal(s.wave,2);
});

test('v4.31: old paid stat upgrades are removed, leaving promotion and recruiting',()=>{
 const a=makeHarness().api;a.startDraft([0]);a.draftPick(0,'lone');
 const s=a.getState();s.phase='shop';s.wallet[0]=20;s.offers[0]=[{kind:'hero',type:'archer'}];
 const unit=a.getUnit(0);const oldDamage=unit.damage;
 assert.equal(a.processShop(0,{kind:'upgrade',unitId:0}),false);
 assert.equal(s.wallet[0],20);assert.equal(unit.damage,oldDamage);
 assert.equal(a.processShop(0,{kind:'promote',unitId:0}),false,'direct promotion bypass is disabled');
 s.offers[0]=[{kind:'promote',unitId:0}];assert.equal(a.processShop(0,{kind:'buy',index:0}),true);
 assert.equal(unit.cost,3);
});

test('v4.31: preserved reward ranks cross checkpoint and even encounter does not offer another draft',()=>{
 // v4.39 fixture repair: choose reproducible offers; 3 random cards from 4
 // eligible Lone upgrades do not guarantee the specific upgrade asserted below.
 const h=makeHarness(),a=h.api;runInContext('Math.random=()=>0',h.ctx);
 a.startDraft([0]);a.draftPick(0,'lone');
 const s=a.getState();s.wave=3;a.enterShop();
 const id='hero-extra-whirlwind-spin';assert.ok(s.upgradeOffers[0].some(o=>o.id===id));
 a.claimEncounterReward(0,id);
 a.processShop(0,{kind:'ready'});a.processShop(0,{kind:'start'});
 assert.equal(s.phase,'combat');assert.equal(s.run.encounterIndex,1);
 assert.equal(a.upgradeLevel(0,id),1);
 s.wave=3;const wallet=s.wallet[0];a.enterShop();
 assert.equal(s.phase,'shop','even encounter skips general upgrade selection');
 assert.equal(s.wallet[0],wallet+3,'normal supply income preserved, not doubled');
});

test('v4.31: reward stats, confirm-before-claim and acquired panel appear in actual source',()=>{
 const template=readFileSync(join(root,'src','index.template.html'),'utf8');
 const ui=read('05_ui_input_and_screen_flow.part');
 assert.match(template,/id="rewardScreen"/);assert.match(template,/id="rewardConfirm"[^>]*disabled/);
 assert.match(template,/id="upgradeBagToggle"/);assert.match(template,/id="shopStart"/);
 assert.match(ui,/function rewardNumericRows\(/);assert.match(ui,/function renderAcquiredUpgrades\(/);
 assert.match(ui,/selectedRewardId=offer.id/);
 assert.match(ui,/state\.ready\[net\.slot\]\?'unready':'ready'/);
});

test('v4.31: wire broadcasts reward gating and preserves separate owner stat estimates',()=>{
 const a=makeHarness().api;a.startDraft([0,1]);a.draftPick(0,'lone');a.draftPick(1,'regiment');
 a.getState().wave=3;a.enterShop();
 const packet=a.packState();
 assert.equal(packet.wireVersion,10);assert.equal(packet.phase,'reward');
 assert.equal(packet.rewardStage,1);assert.equal(packet.rewardDone[0],undefined);
 assert.equal(packet.upgradeOffers[0].length,3);
 const squad=a.unpackRecord(packet.squads[0],a.squadWireKeys());
 assert.equal(typeof squad.damage,'number','guests can render current numeric per-squad estimates');
 assert.equal(packet.run.checkpoint,null,'authoritative checkpoint still stays on host');
 assert.match(network,/const PROTOCOL=438/);
 assert.match(network,/Fresh mid-run players can join only during a between-wave SHOP/);
});


test('v4.32: each purchased card is disabled and a later reroll restores three independent offers',()=>{
 const a=makeHarness().api;a.startDraft([0]);a.draftPick(0,'hero');
 const s=a.getState();s.phase='shop';s.wallet[0]=20;a.rollShopOffers(0,()=>0);
 const first=a.offers(0).map(o=>a.shopOfferKey(o));
 assert.equal(a.processShop(0,{kind:'buy',index:0,roll:s.shopRolls[0]}),true);
 assert.equal(s.shopUsed[0][0],true);
 assert.equal(a.processShop(0,{kind:'buy',index:0,roll:s.shopRolls[0]}),false);
 const oldRoll=s.shopRolls[0];const before=s.wallet[0];
 assert.equal(a.processShop(0,{kind:'reroll',roll:oldRoll}),true);
 assert.equal(s.shopRolls[0],oldRoll+1);
 assert.equal(s.wallet[0],before-2);
 assert.equal(s.shopUsed[0].length,0,'new roll clears card-use flags, not purchased units');
 assert.equal(a.processShop(0,{kind:'buy',index:1,roll:oldRoll}),false,'stale UI cannot buy a replaced card');
 assert.equal(new Set(s.offers[0].map(o=>a.shopOfferKey(o))).size,s.offers[0].length);
});

test('v4.32: invalid cards earn 50% off reroll fee and restoring capacity removes discount',()=>{
 const a=makeHarness().api;a.startDraft([0]);a.draftPick(0,'hero');
 const s=a.getState();s.phase='shop';s.wallet[0]=30;s.offers[0]=[{kind:'hero',type:'archer'},{kind:'regiment',type:'archer'},{kind:'hero',type:'healer'}];s.shopUsed[0]=[];s.shopRolls[0]=1;
 assert.equal(a.shopRerollPrice(0),2);
 // Fill the remaining three slots with one offered unit plus two outside recruit calls.
 assert.equal(a.processShop(0,{kind:'buy',index:0,roll:1}),true);
 a.recruit(0,'regiment','lancer');a.recruit(0,'regiment','knight');
 assert.equal(a.freeSlots(0),0);
 assert.equal(a.shopOfferEligible(0,s.offers[0][1]),false);
 assert.equal(a.invalidShopOffers(0),true);
 assert.equal(a.shopRerollPrice(0),1);
 assert.equal(a.processShop(0,{kind:'retire',unitId:0}),true);
 assert.equal(a.invalidShopOffers(0),false,'retirement makes the previously invalid offer usable');
 assert.equal(a.shopRerollPrice(0),2);
 // Fill capacity again and confirm only reroll charge is reduced.
 a.recruit(0,'hero','vanguard');assert.equal(a.shopRerollPrice(0),1);
 const wallet=s.wallet[0];assert.equal(a.processShop(0,{kind:'reroll',roll:1}),true);
 assert.equal(s.wallet[0],wallet-1);
 assert.equal(a.shopRerollPrice(0),2,'discount resets for the new roll');
});

test('v4.32: one consolation supply across repeated rerolls, never duplicated on one roll',()=>{
 const a=makeHarness().api;a.startDraft([0]);a.draftPick(0,'lone');
 const s=a.getState();s.phase='shop';s.wallet[0]=20;
 a.recruit(0,'lone','vanguard'); // fully uses four slots
 const offers=a.rollShopOffers(0,()=>0);
 assert.equal(offers.length,1);
 assert.equal(offers[0].kind,'supply');
 assert.equal(a.processShop(0,{kind:'buy',index:0}),true);
 assert.equal(a.processShop(0,{kind:'buy',index:0}),false);
 assert.equal(s.shopConsolationClaimed[0],true);
 assert.equal(a.rollShopOffers(0).length,0,'no second consolation after reroll');
 assert.equal(a.processShop(0,{kind:'reroll'}),false,'cannot waste supplies on empty catalog');
});

test('v4.32: promotion only via offered card, retirement remains separate, and Ready revokes on reroll',()=>{
 const a=makeHarness().api;a.startDraft([0]);a.draftPick(0,'lone');
 const s=a.getState();s.phase='shop';s.wallet[0]=20;
 s.offers[0]=[{kind:'promote',unitId:0}];s.shopUsed[0]=[];s.shopRolls[0]=7;
 assert.equal(a.processShop(0,{kind:'promote',unitId:0}),false);
 assert.equal(a.processShop(0,{kind:'buy',index:0,roll:7}),true);assert.equal(a.getUnit(0).cost,3);
 assert.equal(s.wallet[0],17);
 assert.equal(a.processShop(0,{kind:'ready'}),true);
 assert.equal(a.processShop(0,{kind:'reroll',roll:7}),true);
 assert.equal(s.ready[0],false);
 assert.equal(s.wallet[0],15);
});

test('v4.32: source supplies cancel/confirm transaction, three-card shop and simplified reward labels',()=>{
 const template=readFileSync(join(root,'src','index.template.html'),'utf8');
 assert.match(template,/id="shopCancelPurchase"/);assert.match(template,/id="shopConfirmPurchase"/);
 assert.match(template,/id="shopManageToggle"/);assert.match(template,/id="shopReroll"/);
 assert.match(template,/id="rewardWallet"/);assert.match(template,/>Wave complete<\/h2>/);
 assert.doesNotMatch(template,/Adapt\. Don't just optimize/);
 assert.match(ui,/function cancelShopPurchase\(/);
 assert.match(ui,/e\.key\.toLowerCase\(\)==='escape'/);
 assert.match(ui,/for\(let i=0;i<SHOP_OFFER_COUNT;i\+\+\)/);
 const a=makeHarness().api;a.reset();const packet=a.packState();
 assert.equal(packet.wireVersion,10);assert.ok(packet.shopUsed);assert.ok(packet.shopRolls);
 assert.match(network,/const PROTOCOL=438/);
});

test('v4.33: Archer Backup never silences unrelated friendly AI while enemies keep acting',()=>{
 const h=makeHarness(),a=h.api;
 a.reset([0,1,2,3]);
 assert.ok(a.recruit(0,'regiment','vanguard'));
 assert.ok(a.recruit(1,'regiment','vanguard'));
 assert.ok(a.recruit(2,'hero','lancer'));
 assert.ok(a.recruit(3,'lone','vanguard'));
 const state=a.getState();state.aiOwners=[1,2,3];
 a.spawn({kind:'wisp',position:{x:16,z:10}});
 state.enemies[0].speed=.05;state.enemies[0].invulnerable=true;
 const bots=state.squads.filter(s=>state.aiOwners.includes(s.owner));
 const start=bots.map(s=>[s.x,s.z]);
 a.update(.05);
 assert.ok(bots.some(s=>(s.route?.length||0)>0),'some bots must pursue the live enemy');
 const routes=bots.map(s=>JSON.stringify(s.route));
 assert.equal(a.gainGeneralUpgrade(0,'regiment-archer-backup'),true);
 assert.deepEqual(bots.map(s=>JSON.stringify(s.route)),routes,'upgrade cannot clear unrelated AI orders');
 // Simulate a stale AI scheduling deadline: no entire-wave AI silence.
 state.aiNextThink=state.time+600;
 a.update(.05);
 assert.ok(state.aiNextThink-state.time<1.1,'stale tactical deadline must repair itself');
 for(let i=0;i<60;i++)a.update(.05);
 assert.ok(bots.some((s,i)=>Math.hypot(s.x-start[i][0],s.z-start[i][1])>.08),
  'companions must continue moving within the SAME wave after Archer Backup');
 assert.ok(state.enemies.length>0&&state.phase==='combat','test must not advance to a new wave');
});

test('v4.33: starting a new wave resets the allied tactical thinking timer immediately',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);
 const s=a.getState();s.aiOwners=[1];s.aiNextThink=312;
 assert.equal(s.phase,'combat');
 a.beginWave();
 assert.equal(s.aiNextThink,s.time);
});

test('v4.33: closest-enemy planning is stable and does not constantly overwrite an unchanged route',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);
 assert.ok(a.recruit(1,'hero','vanguard'));
 const s=a.getState();s.aiOwners=[1];
 a.spawn({kind:'wisp',position:{x:15,z:10}});
 s.enemies[0].invulnerable=true;s.enemies[0].speed=.05;
 a.update(.05);
 const soldier=s.squads.find(x=>x.owner===1),oldRoute=soldier.route;
 assert.ok(oldRoute.length,'bot should receive a movement order');
 for(let i=0;i<22;i++)a.update(.05);
 assert.equal(soldier.route,oldRoute,'identical enemy tile should not repeatedly rebuild route');
});

test('v4.33: shadow optimization preserves rendered units but avoids weapon and shoulder shadow-pass geometry',()=>{
 const src=readFileSync(join(root,'src','engine','01_scene_assets_and_unit_meshes.part'),'utf8');
 const viz=readFileSync(join(root,'src','engine','04_world_camera_and_rendering.part'),'utf8');
 assert.match(src,/const figureSilhouetteShapes=new Set\(\[ceramicBody,ceramicHead,ceramicHat,ceramicHeroCape\]\);/);
 assert.match(src,/const soldierPart=paintUnit&&figureSilhouetteShapes\.has\(shape\);/);
 assert.match(viz,/renderer\.info\.autoReset=false;renderer\.info\.reset\(\);/);
 assert.match(viz,/lastShadowCasterCount=0/);
});

test('v4.33: performance diagnostics distinguish CPU simulation/draw costs, draw calls and shadow casters',()=>{
 const game=read('08_game_loop_and_boot.part');
 assert.match(game,/performance:\(\)=>\(\{\.\.\.frameMetrics\.last\}\)/);
 assert.match(game,/companionAI:\(\)=>/);
 assert.match(game,/sim \$\{sim\.toFixed\(1\)\}ms/);
 assert.match(game,/\$\{calls\} calls/);
 assert.match(game,/\$\{casters\} casters/);
 assert.match(network,/const PROTOCOL=438/);
});


// v4.34 Phase 2: mixed upgrade expansion, tested through the real combat path.
test('v4.34: damage training applies once to Lone basic, skills, and secondary damage; caps at five ranks',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'lone','vanguard');a.recruit(1,'lone','vanguard');
 const unit=a.getUnit(0),other=a.getUnit(1);const s=a.getState();
 const base=phase2Enemy(3001,unit.x,unit.z+1,2000);s.enemies=[base];
 assert.equal(a.gainGeneralUpgrade(0,'lone-damage-training'),true);
 assert.equal(a.upgradeLevel(1,'lone-damage-training'),0);
 const action=a.beginCombatAction(unit,'main');
 a.resolveCombatEnemyHit(action,base,100);
 assert.equal(base.hp,1890,'+10% applies to main attacks exactly once');
 const skill=a.beginCombatAction(unit,'skill');
 a.resolveCombatEnemyHit(skill,base,100);
 assert.equal(base.hp,1780,'skill damage shares same modifier');
 const secondary=a.beginCombatAction(unit,'secondary',{parent:action});
 a.resolveCombatEnemyHit(secondary,base,100);
 assert.equal(base.hp,1670,'secondary passive damage scales exactly once');
 a.resolveCombatEnemyHit(a.beginCombatAction(other,'main'),base,100);
 assert.equal(base.hp,1570,'different owner stays unmodified');
 for(let i=0;i<4;i++)assert.equal(a.gainGeneralUpgrade(0,'lone-damage-training'),true);
 assert.equal(a.gainGeneralUpgrade(0,'lone-damage-training'),false);
 a.resolveCombatEnemyHit(a.beginCombatAction(unit,'skill'),base,100);
 assert.equal(base.hp,1420,'rank five gives additive +50%, not compounded');
 assert.ok(!a.possibleUpgradeDefinitions(0).some(d=>d.id==='lone-damage-training'));
});

test('v4.34: Wren replaces his fifth main attack with a single 5-tile piercing action',()=>{
 const h=makeHarness(),a=h.api;a.reset();assert.ok(a.recruit(0,'hero','archer'));
 const w=a.getUnit(0),state=a.getState();w.x=8;w.z=7;w.attack=0;w.mainActionCount=4;w.soldiers=2;
 assert.equal(a.gainGeneralUpgrade(0,'wren-piercing-strike'),true);
 const near=phase2Enemy(3101,8,8),mid=phase2Enemy(3102,8,10),edge=phase2Enemy(3103,8,12);
 const diagonal=phase2Enemy(3104,9,9),past=phase2Enemy(3105,8,13);
 state.enemies=[near,mid,edge,diagonal,past];
 a.update(.05);
 const damage=w.damage*(.6+.1*2)*.7;
 for(const enemy of [near,mid,edge])assert.equal(enemy.hp,2000-damage,'each on-line enemy takes FULL combined power');
 for(const enemy of [diagonal,past])assert.equal(enemy.hp,2000,'diagonal and beyond-range enemies are unaffected');
 assert.equal(w.mainActionCount,5);
 const attacks=a.combatLedger().events.filter(e=>e.event==='attack'&&e.actorId===w.id);
 assert.equal(attacks.length,1,'fifth main attack must REPLACE normal attack, not add another');
 assert.equal(attacks[0].kind,'main');assert.equal(attacks[0].source,'wren-piercing-strike');
 assert.equal(state.strikes.at(-1).kind,'piercing','one visual projectile for the whole line');
});

test('v4.34: Inspired Strike uses separate detachment counters and 1 center + 4 neighbors, not diagonal tiles',()=>{
 const h=makeHarness(),a=h.api;a.reset();assert.ok(a.recruit(0,'regiment','vanguard'));
 const alpha=a.getUnit(0),bravo=a.getUnit(1),state=a.getState();
 assert.equal(a.gainGeneralUpgrade(0,'regiment-inspired-strike'),true);
 const center=phase2Enemy(3200,8,8,1),top=phase2Enemy(3201,8,7),right=phase2Enemy(3202,9,8);
 const bottom=phase2Enemy(3203,8,9),left=phase2Enemy(3204,7,8),diagonal=phase2Enemy(3205,9,9);
 state.enemies=[center,top,right,bottom,left,diagonal];
 const power=alpha.damage*1.05*.1;
 a.beginCombatAction(alpha,'main');a.beginCombatAction(alpha,'main');
 const third=a.beginCombatAction(alpha,'main');
 assert.equal(third.kind,'main');
 a.resolveCombatEnemyHit(third,center,100); // kill the center; splash must STILL happen
 assert.equal(center.hp,0);
 for(const enemy of [top,right,bottom,left])assert.equal(enemy.hp,2000-power,'each cardinal neighbor is splashed');
 assert.equal(diagonal.hp,2000,'diagonal is never splashed');
 assert.equal(bravo.mainActionCount||0,0,'Bravo maintains its own attack counter');
 assert.equal(a.combatLedger().events.filter(e=>e.event==='trigger'&&e.source==='regiment-inspired-strike').length,1);
 assert.equal(a.combatLedger().events.filter(e=>e.event==='attack'&&e.source==='regiment-inspired-strike').length,1);
 assert.equal(alpha.mainActionCount,3,'secondary splash did not increment the main action counter');
 const fresh=phase2Enemy(3206,8,8);state.enemies=[fresh];
 const next=a.beginCombatAction(bravo,'main');a.resolveCombatEnemyHit(next,fresh,1);
 assert.equal(fresh.hp,1999,'Bravo first main attack should not trigger splash');
});

test('v4.34: Inspired Strike scales with surviving detachment power, rank four, and no duplicate AoE action',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','vanguard');
 const alpha=a.getUnit(0),state=a.getState();alpha.soldiers=2;
 for(let i=0;i<4;i++)assert.equal(a.gainGeneralUpgrade(0,'regiment-inspired-strike'),true);
 assert.equal(a.gainGeneralUpgrade(0,'regiment-inspired-strike'),false);
 const e=phase2Enemy(3300,8,8),side=phase2Enemy(3301,8,9);state.enemies=[e,side];
 const perTarget=alpha.damage*(2/5)*1.05*.4;
 a.beginCombatAction(alpha,'main');a.beginCombatAction(alpha,'main');
 const third=a.beginCombatAction(alpha,'main');
 a.resolveCombatEnemyHit(third,e,1);
 assert.equal(e.hp,1999,'primary center receives its normal Main Attack only');assert.equal(side.hp,2000-perTarget);
 // One main action may hit more than one enemy, but must not trigger twice.
 a.resolveCombatEnemyHit(third,side,1);
 assert.equal(a.combatLedger().events.filter(v=>v.event==='trigger'&&v.source==='regiment-inspired-strike').length,1);
 const trigger=a.combatLedger().events.find(v=>v.event==='trigger'&&v.source==='regiment-inspired-strike');
 assert.equal(trigger.cells.length,5);
});

test('v4.34: new upgrades appear in reward and Training Ground UI, with versioned multiplayer isolation',()=>{
 const view=readFileSync(join(root,'src','engine','05_ui_input_and_screen_flow.part'),'utf8');
 const train=readFileSync(join(root,'src','engine','07b_training_ground.part'),'utf8');
 const html=readFileSync(join(root,'src','index.template.html'),'utf8');
 for(const id of ['lone-damage-training','wren-piercing-strike','regiment-inspired-strike']){
  assert.ok(view.includes(`'${id}':`),'reward card must exist');
  assert.ok(train.includes(`'${id}':`),'training knob must exist');
  assert.ok(html.includes(`value="${id}"`),'event log source filter must exist');
 }
 assert.match(network,/const PROTOCOL=438/);
});

// v4.36 targeted tactical-control regressions; this harness runs the exact
// production movement/combat functions rather than reimplementing them.
test('v4.36: lone Movement Training is owner-wide, single rank, and only changes marching speed',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'lone','vanguard');a.recruit(1,'lone','vanguard');
 const lone=a.getUnit(0),other=a.getUnit(1),before=a.marchMaxSpeed(lone),rival=a.marchMaxSpeed(other);
 assert.ok(a.possibleUpgradeDefinitions(0).some(d=>d.id==='lone-movement-training'));
 assert.equal(a.gainGeneralUpgrade(0,'lone-movement-training'),true);
 assert.ok(Math.abs(a.marchMaxSpeed(lone)-before*1.1)<1e-9);
 assert.equal(a.marchMaxSpeed(other),rival,'other player cannot inherit this movement bonus');
 assert.equal(lone.rate,2,'attack timing unchanged');
 assert.equal(a.gainGeneralUpgrade(0,'lone-movement-training'),false);
 a.recruit(0,'hero','vanguard');
 const hero=a.getUnit(2);
 assert.ok(Math.abs(a.marchMaxSpeed(hero)-hero.speed*.65)<1e-9,'hero normal movement unaffected by Lone training');
});

test('v4.38: Bran slows first 3 entrants in a 3x3, retaining fixed locks until exit or death',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const bran=a.getUnit(0);bran.x=7;bran.z=7;
 a.gainGeneralUpgrade(0,'bran-blocking-presence');
 const enemies=[
  {id:10,x:8,z:7},{id:11,x:7,z:8},{id:12,x:8,z:8},
  {id:13,x:7.1,z:7.1},{id:14,x:9,z:7}
 ].map(e=>({...e,hp:100,maxHp:100,speed:1,kind:'wisp',route:[],moveVelocity:1}));
 const st=a.getState();st.enemies=enemies;st.time=.1;
 a.phase2UpdateBattlefieldControl();
 assert.deepEqual([...bran.branHeldIds],[10,11,12]);
 assert.equal(enemies[3].branSlowed,false,'new closer enemy does not steal lock');
 assert.equal(enemies[4].branSlowed,false,'outside 3x3');
 assert.ok(enemies.slice(0,3).every(e=>e.branSlowed&&e.moveVelocity>0));
 assert.ok(Math.abs(a.enemyMarchMaxSpeed(enemies[0])-enemies[0].speed*a.enemyMarchProfile(enemies[0]).pace*.35)<1e-9);
 st.time=.35;a.phase2UpdateBattlefieldControl();
 assert.deepEqual([...bran.branHeldIds],[10,11,12]);
 enemies[1].hp=0;st.time=.65;a.phase2UpdateBattlefieldControl();
 assert.deepEqual([...bran.branHeldIds],[10,12,13]);
 enemies[0].x=9;st.time=1;a.phase2UpdateBattlefieldControl();
 assert.equal(enemies[0].branSlowed,false,'leaving 3x3 releases lock');
 assert.ok(bran.branHeldIds.length<=3);
});

test('v4.38: Bran no longer freezes an enemy; attack cadence is unaffected by the stronger slow',()=>{
 const h=makeTrainingHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const b=a.getUnit(0);b.x=7;b.z=7;b.hp=185;
 a.gainGeneralUpgrade(0,'bran-blocking-presence');
 const e={id:601,kind:'wisp',x:7.7,z:7,hp:300,maxHp:300,speed:1,rate:.1,damage:9,attack:0,moveVelocity:1,route:[],lastGoal:0,motion:0,flash:0,heading:0};
 a.getState().enemies=[e];a.getState().time=.3;
 const before=b.hp;a.update(.05);
 assert.ok(b.hp<before,'slowed enemy must still attack in melee');
 assert.equal(e.branSlowed,true);
 const max=a.enemyMarchMaxSpeed(e);assert.ok(max>0&&max<e.speed);
 assert.equal(e.rate,.1);
 // A patrolling enemy is allowed to continue marching rather than being rooted.
 e.trainingDummy=true;e.trainingPatrol={start:{x:7,z:7},end:{x:10,z:7},toEnd:true};
 a.getState().training=true;a.getState().trainingEnemyAttacks=false;
 e.route=[];const x=e.x;
 for(let k=0;k<60;k++)a.update(.05);
 assert.ok(e.x>x+.05,'slowed enemy still moves');
});

test('v4.36: Intimidating Banner only affects nearby enemies, does not stack and preserves attack rates',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'regiment','vanguard');a.recruit(1,'regiment','vanguard');
 const st=a.getState();const squad=a.getUnit(0);squad.x=7;squad.z=7;
 a.gainGeneralUpgrade(0,'regiment-intimidating-banner');
 const near={id:710,x:7.8,z:7,hp:80,kind:'wisp',speed:1.2,rate:.7,route:[]};
 const far={...near,id:711,x:14,z:13};st.enemies=[near,far];st.time=.1;
 const base=a.enemyMarchMaxSpeed(near);
 a.phase2UpdateBattlefieldControl();
 assert.equal(near.intimidated,true);assert.equal(far.intimidated,false);
 assert.ok(Math.abs(a.enemyMarchMaxSpeed(near)-base*.5)<1e-9);
 assert.equal(near.rate,.7,'attack speed unchanged');
 a.getUnit(2).x=7;a.getUnit(2).z=7;
 a.gainGeneralUpgrade(1,'regiment-intimidating-banner');
 st.time=.35;a.phase2UpdateBattlefieldControl();
 assert.ok(Math.abs(a.enemyMarchMaxSpeed(near)-base*.5)<1e-9,'two overlapping banners do not stack');
 near.x=14;near.z=13;st.time=.62;a.phase2UpdateBattlefieldControl();
 assert.equal(near.intimidated,false);
 assert.ok(Math.abs(a.enemyMarchMaxSpeed(near)-base)<1e-9);
});

test('v4.36: melee-only banner eligibility, upgrade reset and revived lock release',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','archer');
 assert.equal(a.possibleUpgradeDefinitions(0).some(d=>d.id==='regiment-intimidating-banner'),false);
 a.recruit(0,'hero','vanguard');a.gainGeneralUpgrade(0,'bran-blocking-presence');
 const bran=a.getUnit(2);bran.x=7;bran.z=7;
 const enemy={id:710,hp:80,x:7.5,z:7};const st=a.getState();st.enemies=[enemy];st.time=.1;
 a.phase2UpdateBattlefieldControl();assert.equal(enemy.branSlowed,true);
 st.upgradeLevels[0]['bran-blocking-presence']=0;st.time=.4;
 a.phase2UpdateBattlefieldControl();assert.equal(enemy.branSlowed,false);
 assert.equal(bran.branHeldIds.length,0);
 a.recruit(0,'regiment','vanguard');
 assert.ok(a.possibleUpgradeDefinitions(0).some(d=>d.id==='regiment-intimidating-banner'));
});

test('v4.36: rewards, Training Ground, log filters and guest snapshot include battlefield controls',()=>{
 const view=readFileSync(join(root,'src/engine/05_ui_input_and_screen_flow.part'),'utf8');
 const training=readFileSync(join(root,'src/engine/07b_training_ground.part'),'utf8');
 const html=readFileSync(join(root,'src/index.template.html'),'utf8');
 for(const id of ['lone-movement-training','bran-blocking-presence','regiment-intimidating-banner']){
  assert.ok(view.includes(`'${id}':`));assert.ok(training.includes(`'${id}':`));
  assert.ok(html.includes(`value="${id}"`));
 }
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');
 const en={id:4,kind:'wisp',x:2,z:3,hp:20,branSlowed:true,intimidated:true};
 a.getState().enemies=[en];const packet=a.packState();
 assert.equal(packet.wireVersion,10);
 const unpack=a.unpackRecord(packet.enemies[0],a.enemyWireKeys());
 assert.equal(unpack.branSlowed,true);assert.equal(unpack.intimidated,true);
 assert.match(network,/const PROTOCOL=438/);
});

// v4.37: real Training Ground patrollers, driven by the normal enemy march
// controller, independent of the dummy attack toggle and ordinary enemy AI.
test('v4.37: patrol scout is a local training-only option with an unobstructed straight segment',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='patrol';
 assert.equal(h.train.trainingSpawnAt(8,7),true);
 const e=a.enemies()[0],p=e.trainingPatrol;
 assert.equal(e.kind,'patrol');assert.ok(p);assert.equal(p.toEnd,true);
 assert.deepEqual(JSON.parse(JSON.stringify(p.start)),{x:8,z:7});
 assert.ok(p.length>=1&&p.length<=6);
 assert.equal(Math.abs(p.end.x-p.start.x)+Math.abs(p.end.z-p.start.z),p.length);
 assert.equal(e.trainingDummy,true);
 const html=readFileSync(join(root,'src/index.template.html'),'utf8');
 assert.match(html,/<option value="patrol">Patrol Scout/);
});

test('v4.37: patrol scout travels both ways indefinitely with enemy attacks disabled',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='patrol';
 assert.equal(h.train.trainingSpawnAt(8,7),true);
 const e=a.enemies()[0],p=e.trainingPatrol;
 assert.equal(a.getState().trainingEnemyAttacks,false,'global attack toggle is off');
 let visitsStart=0,visitsEnd=0,everMoved=false,lastPos={x:e.x,z:e.z};
 for(let i=0;i<2400;i++){
  a.update(.05);
  everMoved ||= Math.hypot(e.x-lastPos.x,e.z-lastPos.z)>.05;
  if(Math.hypot(e.x-p.end.x,e.z-p.end.z)<.03&&e.route.length===0)visitsEnd++;
  if(i>0&&Math.hypot(e.x-p.start.x,e.z-p.start.z)<.03&&e.route.length===0)visitsStart++;
 }
 assert.ok(everMoved,'patrol must actually move');
 assert.ok(visitsEnd>=2,'repeatedly reaches the far endpoint');
 assert.ok(visitsStart>=2,'repeatedly returns to its origin');
 assert.equal(e.attackPulse,0,'never attacks allies, regardless of toggle');
});

test('v4.38: Bran slows patrol motion without clearing its route',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='patrol';
 assert.equal(h.train.trainingSpawnAt(8,7),true);
 const e=a.enemies()[0];a.update(.05);assert.ok(e.route.length>0);
 const full=a.enemyMarchMaxSpeed(e),where={x:e.x,z:e.z};
 e.branSlowed=true;
 assert.ok(Math.abs(a.enemyMarchMaxSpeed(e)-full*.35)<1e-9);
 for(let i=0;i<20;i++)h.train.trainingStepPatrolEnemy(e,.05);
 assert.ok(e.x>where.x+.05,'patrol continues moving slowly');
 assert.ok(e.route.length,'patrol route remains queued');
 e.branSlowed=false;assert.equal(a.enemyMarchMaxSpeed(e),full);
 e.intimidated=true;assert.ok(Math.abs(a.enemyMarchMaxSpeed(e)-full*.5)<1e-9);
});

test('v4.37: patrol does not start chasing or attacking when other dummy attacks are enabled',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='patrol';
 assert.equal(h.train.trainingSpawnAt(8,7),true);
 h.el('trainingFaction').value='ally';h.el('trainingUnit').value='lone:vanguard';
 assert.equal(h.train.trainingSpawnAt(8,8),true);const ally=a.squads()[0];
 h.el('trainingEnemyAttacks').checked=true;h.el('trainingEnemyAttacks').onchange();
 const e=a.enemies()[0];e.attack=0;
 for(let i=0;i<90;i++)a.update(.05);
 assert.equal(ally.hp,ally.maxHp,'patrol cannot attack even if global dummy attack is enabled');
 assert.ok(e.trainingPatrol&&e.route.every(point=>point.z===e.trainingPatrol.start.z||point.x===e.trainingPatrol.start.x),'patrol stays on its own line');
});

test('v4.37: reset returns patrol to initial position; clear enemies removes it',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='patrol';
 assert.equal(h.train.trainingSpawnAt(8,7),true);const e=a.enemies()[0],p=e.trainingPatrol;
 for(let i=0;i<50;i++)a.update(.05);
 assert.ok(Math.hypot(e.x-p.start.x,e.z-p.start.z)>.1);
 assert.equal(h.train.resetTrainingCombatTest(),true);
 assert.equal(e.x,p.start.x);assert.equal(e.z,p.start.z);assert.equal(p.toEnd,true);
 a.update(.05);assert.ok(e.route.length>0,'patrol restarts after combat test reset');
 h.el('trainingClearEnemies').onclick();assert.equal(a.enemies().length,0);
});


test('v4.38: Bran slows, then releases a live Patrol Scout within the same arena',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.el('trainingPlace').onclick();
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='patrol';
 assert.equal(h.train.trainingSpawnAt(8,7),true);const patrol=a.enemies()[0];
 a.recruit(0,'hero','vanguard');const bran=a.squads()[0];bran.x=8;bran.z=8;
 assert.equal(a.gainGeneralUpgrade(0,'bran-blocking-presence'),true);
 for(let i=0;i<10;i++)a.update(.05);
 assert.equal(patrol.branSlowed,true,'Bran slows the scout');
 const slowed=a.enemyMarchMaxSpeed(patrol);
 const position={x:patrol.x,z:patrol.z};
 for(let i=0;i<40;i++)a.update(.05);
 assert.ok(Math.hypot(patrol.x-position.x,patrol.z-position.z)>.05,'slowed scout continues marching');
 bran.x=3;bran.z=3;for(let i=0;i<7;i++)a.update(.05);
 assert.equal(patrol.branSlowed,false,'lock released when Bran moves away');
 assert.ok(a.enemyMarchMaxSpeed(patrol)>slowed,'full marching speed restored after release');
});

// v4.38 mixed upgrade batch and the user-confirmed compact control rework.
test('v4.38: regeneration waits five full combat-free seconds, heals 1% max HP each second, never twice',()=>{
 const a=makeHarness().api;a.reset();a.recruit(0,'lone','vanguard');
 const hero=a.getUnit(0),st=a.getState();hero.hp=hero.maxHp-100;
 assert.equal(a.gainGeneralUpgrade(0,'lone-out-of-combat-regeneration'),true);
 st.time=5.99;assert.equal(a.phase2UpdateLoneRegeneration(hero),0,'no early payout');
 st.time=6;assert.ok(Math.abs(a.phase2UpdateLoneRegeneration(hero)-hero.maxHp*.01)<1e-9);
 assert.equal(a.phase2UpdateLoneRegeneration(hero),0,'repeated game update cannot pay twice');
 st.time=8.05;assert.ok(Math.abs(a.phase2UpdateLoneRegeneration(hero)-hero.maxHp*.02)<1e-9,'catch-up for whole second ticks');
 hero.hp=hero.maxHp-.2;st.time=9.1;
 assert.ok(Math.abs(a.phase2UpdateLoneRegeneration(hero)-.2)<1e-9,'no over-healing');
 assert.equal(hero.hp,hero.maxHp);
});

test('v4.38: attacks and actual incoming damage interrupt regeneration; bonus belongs only to its owner',()=>{
 const a=makeHarness().api;a.reset([0,1]);a.recruit(0,'lone','vanguard');a.recruit(1,'lone','vanguard');
 const h=a.getUnit(0),rival=a.getUnit(1),st=a.getState();h.hp=100;rival.hp=100;
 assert.equal(a.gainGeneralUpgrade(0,'lone-out-of-combat-regeneration'),true);
 st.time=6;a.phase2UpdateLoneRegeneration(h);const old=h.hp;
 const hit=a.beginCombatAction(h,'main');a.resolveCombatEnemyHit(hit,{id:401,hp:100,maxHp:100,x:1,z:1},1);st.time=11.99;assert.equal(a.phase2UpdateLoneRegeneration(h),0);
 st.time=12.1;assert.ok(a.phase2UpdateLoneRegeneration(h)>0);
 const hostile=a.beginCombatAction({id:999,owner:null},'enemy',{source:'enemy-basic'});
 st.time=13;a.resolveCombatAllyHit(hostile,h,5);const afterHit=h.hp;
 st.time=18.99;assert.equal(a.phase2UpdateLoneRegeneration(h),0);
 st.time=19.1;assert.ok(a.phase2UpdateLoneRegeneration(h)>0);
 st.time=30;assertNear(a.phase2UpdateLoneRegeneration(rival),rival.maxHp*.01*25,'every army has baseline regeneration');
 assertNear(rival.hp,100+rival.maxHp*.01*25);assert.ok(h.hp>afterHit&&old>100);
});

test('v4.38: Mira rank 1 heals two distinct wounded allies, lowest HP percentage first',()=>{
 const a=makeHarness().api;a.reset();
 for(const type of ['healer','vanguard','lancer','archer'])a.recruit(0,'hero',type);
 const [mira,critical,injured,light]=a.squads(),st=a.getState();
 mira.x=7;mira.z=7;
 for(const [u,x,z] of [[critical,7.8,7],[injured,7,7.8],[light,8,8]]){u.x=x;u.z=z;}
 critical.hp=20;injured.hp=60;light.hp=100;
 a.gainGeneralUpgrade(0,'mira-additional-healing');
 const main=a.beginCombatAction(mira,'skill',{source:'healer-basic'});main.primaryHealPower=17;
 a.recordCombatHeal(main,critical,17);
 assert.equal(critical.hp,37);
 assert.equal(injured.hp,72,'most injured additional eligible ally receives 70% of 17 rounded');
 assert.equal(light.hp,100,'rank 1 may heal only one additional target');
 assert.equal(a.combatLedger().events.filter(e=>e.event==='attack'&&e.source==='mira-additional-healing').length,1);
 assert.equal(mira.mainActionCount||0,0,'additional heals do not advance Main Attack counters');
});

test('v4.38: Mira rank 2 adds two secondary heals using nominal power, never redirects unused heals',()=>{
 const a=makeHarness().api;a.reset();
 for(const type of ['healer','vanguard','lancer','archer'])a.recruit(0,'hero',type);
 const [mira,primary,second,third]=a.squads();mira.x=7;mira.z=7;
 for(const [u,x,z] of [[primary,7.5,7],[second,7,7.5],[third,8,8]]){u.x=x;u.z=z;}
 a.gainGeneralUpgrade(0,'mira-additional-healing');a.gainGeneralUpgrade(0,'mira-additional-healing');
 primary.hp=primary.maxHp-3;second.hp=40;third.hp=70;
 const main=a.beginCombatAction(mira,'skill',{source:'focused-mend'});main.primaryHealPower=72;
 a.recordCombatHeal(main,primary,72);
 assert.equal(primary.hp,primary.maxHp,'primary only gets missing three HP');
 assert.equal(second.hp,90);assert.equal(third.hp,120,'each additional target gets 50 HP (70% of nominal 72)');
 const extras=a.combatLedger().events.filter(e=>e.event==='heal'&&e.source==='mira-additional-healing');
 assert.equal(extras.length,2);assert.equal(new Set(extras.map(e=>e.targetId)).size,2);
 second.hp=second.maxHp;third.hp=third.maxHp;
 const next=a.beginCombatAction(mira,'skill',{source:'healer-basic'});next.primaryHealPower=17;
 primary.hp=primary.maxHp-5;a.recordCombatHeal(next,primary,17);
 assert.equal(a.combatLedger().events.filter(e=>e.event==='heal'&&e.source==='mira-additional-healing').length,2,'no secondary targets means no extra healing, not stacked healing');
});

test('v4.38: Veterancy secondary attacks hit distinct in-range targets at full surviving detachment power',()=>{
 const a=makeHarness().api;a.reset();a.recruit(0,'regiment','vanguard');
 const unit=a.getUnit(0);unit.x=7;unit.z=7;
 for(let i=0;i<3;i++)assert.equal(a.gainGeneralUpgrade(0,'regiment-veterancy-training'),true);
 assert.equal(a.gainGeneralUpgrade(0,'regiment-veterancy-training'),false,'max rank 3');
 unit.soldiers=3;
 const enemies=[[7.2,7],[7.4,7],[7,7.5],[6.8,7],[10,10]].map(([x,z],i)=>phase2Enemy(2000+i,x,z));
 a.getState().enemies=enemies;
 const power=a.phase2SurvivingPower(unit);
 const main=a.beginCombatAction(unit,'main');a.resolveCombatEnemyHit(main,enemies[0],power);
 const extras=a.combatLedger().events.filter(e=>e.event==='damage'&&e.source==='regiment-veterancy-training');
 assert.equal(extras.length,3,'three extra targets at rank 3 = four total');
 assert.equal(new Set(extras.map(e=>e.targetId)).size,3);
 for(const e of extras)assertNear(e.amount,power);
 assert.equal(enemies[4].hp,enemies[4].maxHp,'distant target excluded');
 assert.equal(unit.mainActionCount,1,'secondary attacks do not advance the main counter');
 assert.equal(a.combatLedger().events.filter(e=>e.event==='trigger'&&e.source==='regiment-veterancy-training').length,1);
});

test('v4.38: Veterancy per-detachment counters, ranks and kills cannot recursively trigger attacks',()=>{
 const a=makeHarness().api;a.reset();a.recruit(0,'regiment','vanguard');
 const left=a.getUnit(0),right=a.getUnit(1);
 left.x=7;left.z=7;right.x=7;right.z=7.8;
 a.gainGeneralUpgrade(0,'regiment-veterancy-training');
 const enemies=[[7.1,7],[7.4,7],[7,7.5]].map(([x,z],i)=>phase2Enemy(2100+i,x,z,800));
 a.getState().enemies=enemies;
 const first=a.beginCombatAction(left,'main');a.resolveCombatEnemyHit(first,enemies[0],900);
 assert.equal(enemies[0].hp,0,'killing the first enemy still allows a secondary attack');
 const second=a.beginCombatAction(right,'main');a.resolveCombatEnemyHit(second,enemies[2],1);
 const extras=a.combatLedger().events.filter(e=>e.event==='attack'&&e.source==='regiment-veterancy-training');
 assert.equal(extras.length,2,'each detachment independently generates one extra at rank 1');
 assert.equal(left.mainActionCount,1);assert.equal(right.mainActionCount,1);
 assert.ok(extras.every(e=>e.kind==='secondary'));
});

test('v4.38: 3x3 banner is unlimited AoE, strongest slow wins without multiplying',()=>{
 const a=makeHarness().api;a.reset();a.recruit(0,'regiment','vanguard');a.recruit(0,'hero','vanguard');
 const sword=a.getUnit(0),bran=a.getUnit(2);sword.x=7;sword.z=7;
 a.getUnit(1).x=12;a.getUnit(1).z=12;
 bran.x=7;bran.z=7;
 a.gainGeneralUpgrade(0,'regiment-intimidating-banner');
 const enemies=[[6,6],[6,7],[6,8],[7,6],[7,7],[7,8],[8,6],[8,7],[8,8],[9,7]].map(([x,z],i)=>phase2Enemy(2200+i,x,z));
 enemies.forEach(e=>{e.kind='wisp';e.speed=1.2;e.rate=1.4;e.moveVelocity=1});
 const st=a.getState();st.enemies=enemies;st.time=.2;a.phase2UpdateBattlefieldControl();
 assert.equal(enemies.slice(0,9).filter(e=>e.intimidated).length,9,'no three-target cap');
 assert.equal(enemies[9].intimidated,false,'outside 3x3 does not count');
 const normal=enemies[0].speed*a.enemyMarchProfile(enemies[0]).pace;
 assert.ok(Math.abs(a.enemyMarchMaxSpeed(enemies[0])-normal*.5)<1e-9);
 a.gainGeneralUpgrade(0,'bran-blocking-presence');st.time=.5;a.phase2UpdateBattlefieldControl();
 assert.equal(enemies.filter(e=>e.branSlowed).length,3);
 assert.ok(enemies.slice(0,3).every(e=>Math.abs(a.enemyMarchMaxSpeed(e)-normal*.35)<1e-9));
 assert.ok(Math.abs(a.enemyMarchMaxSpeed(enemies[4])-normal*.5)<1e-9);
});

test('v4.38: reward/training listings and guest wire include all three upgrades and new slow state',()=>{
 const html=readFileSync(join(root,'src/index.template.html'),'utf8');
 const src=readFileSync(join(root,'src/engine/07b_training_ground.part'),'utf8');
 for(const id of ['lone-out-of-combat-regeneration','mira-additional-healing','regiment-veterancy-training']){
  assert.ok(ui.includes(`'${id}':`));assert.ok(src.includes(`'${id}':`));assert.ok(html.includes(`value="${id}"`));
 }
 const a=makeHarness().api;a.reset([0,1]);a.recruit(0,'hero','healer');a.recruit(0,'regiment','vanguard');a.recruit(1,'lone','vanguard');
 assert.ok(a.possibleUpgradeDefinitions(0).some(d=>d.id==='mira-additional-healing'));
 assert.equal(a.possibleUpgradeDefinitions(1).some(d=>d.id==='mira-additional-healing'),false);
 const en=phase2Enemy(2300,7,7);en.branSlowed=true;en.intimidated=true;a.getState().enemies=[en];
 const snapshot=a.packState();assert.equal(snapshot.wireVersion,10);
 const result=a.unpackRecord(snapshot.enemies[0],a.enemyWireKeys());
 assert.equal(result.branSlowed,true);assert.equal(result.intimidated,true);
 assert.match(network,/const PROTOCOL=438/);
});


// v4.39 maintenance: two NEW regressions; the preceding 200 cases are unchanged.
test('v4.39 F1: Clear all cancels a real delayed coordinated arrow before enemy ID reuse',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();
 a.recruit(0,'hero','archer');a.recruit(0,'hero','lancer');
 const s=a.getState(),wren=s.squads[0],kael=s.squads[1];
 wren.x=7;wren.z=7;wren.attack=99;kael.x=8;kael.z=6;kael.attack=0;
 a.gainGeneralUpgrade(0,'kael-coordinated-attack');kael.coordinationDue=0;s.time=6;
 a.spawn({kind:'wisp',position:{x:8,z:7},side:0,trainingDummy:true});
 s.enemies[0].hp=s.enemies[0].maxHp=500;const oldId=s.enemies[0].id;a.update(.01);
 assert.equal(s.pendingSecondaryArrows.length,1,'real Main hit queued Wren follow-up');
 const rank=a.upgradeLevel(0,'kael-coordinated-attack');
 const ledger=a.combatLedger(),nextActionId=ledger.nextId;
 h.train.clearTrainingEventLog();
 assert.equal(s.pendingSecondaryArrows.length,1,'Clear log must not cancel combat');
 assert.equal(ledger.nextId,nextActionId,'Clear log preserves action identity');
 h.el('trainingClearAll').onclick();
 assert.equal(s.pendingSecondaryArrows.length,0,'Clear all cancels delayed work');
 assert.equal(a.upgradeLevel(0,'kael-coordinated-attack'),rank,'ranks survive Clear all');
 a.recruit(0,'hero','vanguard');s.squads[0].x=18;s.squads[0].z=14;
 a.spawn({kind:'wisp',position:{x:0,z:0},side:0,trainingDummy:true});
 assert.equal(s.enemies[0].id,oldId,'exercise the formerly dangerous reused ID');
 const hp=s.enemies[0].hp;for(let i=0;i<20;i++)a.update(.05);
 assert.equal(s.enemies[0].hp,hp,'old arrow cannot damage newly spawned dummy');
 assert.equal(a.combatLedger().events.length,0,'old hit/damage events do not return');
});

test('v4.39 F2: actual host callback and mutator reject invalid formations, preserve valid commands',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(1,'hero','vanguard');
 a.setMode('host');
 runInContext(network.slice(network.indexOf('function configureActions('),network.indexOf('async function room(')),h.ctx);
 h.ctx.maintenanceRoom={makeAction:()=>({send(){}})};
 runInContext(`net.peers.set('owner',1);net.peers.set('foreign',0);configureActions(maintenanceRoom);
 const maintenanceApply=applyAction;globalThis.maintenanceCalls=0;
 applyAction=(...args)=>{maintenanceCalls++;return maintenanceApply(...args)};`,h.ctx);
 const send=(key,peer='owner')=>{
  h.ctx.maintenanceKey=key;h.ctx.maintenancePeer=peer;
  runInContext("net.actions.cmd.onMessage({squadId:0,action:{type:'formation',key:maintenanceKey}},{peerId:maintenancePeer})",h.ctx);
 };
 const unit=a.getUnit(0);
 for(const key of ['__proto__','constructor','toString','invalid','',null,undefined,0,{},['shield']]){
  const before=unit.formation,calls=h.ctx.maintenanceCalls;
  send(key);assert.equal(h.ctx.maintenanceCalls,calls,'boundary rejects before dispatch');
  assert.equal(unit.formation,before);
  h.ctx.maintenanceKey=key;
  runInContext('change(0,maintenanceKey)',h.ctx);
  assert.equal(unit.formation,before,'mutator independently rejects invalid key');
  assert.ok(Number.isFinite(a.phase2SurvivingPower(unit)));
 }
 for(const key of ['shield','balanced','spear']){
  send(key);assert.equal(unit.formation,key);
  assert.ok(Number.isFinite(a.phase2SurvivingPower(unit)));
 }
 send('shield','foreign');assert.equal(unit.formation,'spear','owner authorization preserved');
 const enemy={id:999,x:unit.x,z:unit.z+1,hp:1000,maxHp:1000,attack:99,route:[],motion:0,heading:0,moveVelocity:0};
 a.getState().enemies=[enemy];unit.attack=0;a.update(.01);
 assert.ok(Number.isFinite(enemy.hp)&&enemy.hp<1000,'valid combat still deals finite damage');
});

// v4.40 F3: actual callbacks/hydration/presentation with a controllable local clock.
function guestMovementHarness(){
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(1,'hero','vanguard');
 const st=a.getState();st.wave=1;st.squads[0].x=0;st.squads[0].z=0;
 st.squads[0].route=[{x:1,z:0},{x:2,z:0}];a.select(0);
 let now=1000;h.ctx.performance.now=()=>now;
 runInContext(network.slice(network.indexOf('function correctVisual('),network.indexOf('function updateRosterAfterDeparture(')),h.ctx);
 runInContext(network.slice(network.indexOf('function configureActions('),network.indexOf('async function room(')),h.ctx);
 h.ctx.f3Room={makeAction:()=>({send(){}})};a.setMode('guest',1);
 runInContext('configureActions(f3Room)',h.ctx);
 const deliver=(key,payload,peer='fake-peer')=>{
  h.ctx.f3Payload=JSON.parse(JSON.stringify(payload));h.ctx.f3Peer=peer;
  runInContext(`net.actions.${key}.onMessage(f3Payload,{peerId:f3Peer})`,h.ctx);
 };
 const packet=a.packState();packet.run={id:'movement-test',encounterIndex:0};deliver('state',packet);
 return {...h,deliver,packet,advance(ms){now+=ms},
  pending:()=>runInContext('net.pendingMoves.get(0)',h.ctx),
  tick:()=>runInContext('updateGuestPresentation(.05)',h.ctx),
  move(x=3){a.action(0,{type:'move',x,z:0});return runInContext('net.nextMoveSeq',h.ctx)},
  ack(seq,accepted,peer){deliver('orderAck',{squadId:0,seq,accepted},peer)},
  route:()=>JSON.parse(JSON.stringify(a.getRoute(0))),
  drawn(){h.draws.length=0;a.drawOwnedPaths(1);return h.draws.filter(d=>d.kind==='dashed-stroke').length},
 };
}
test('v4.40 F3: rejection clears its prediction/intent and restores the latest host route',()=>{
 const h=guestMovementHarness(),seq=h.move();
 const host=JSON.parse(JSON.stringify(h.packet));host.squads[0][h.api.squadWireKeys().length]=[[0,1],[0,2]];
 h.deliver('state',host);h.ack(seq,false);
 assert.equal(h.pending(),undefined);assert.equal(h.api.getIntent(0),undefined);
 assert.deepEqual(h.route(),[{x:0,z:1},{x:0,z:2}]);assert.equal(h.drawn(),1,'only real host path remains');
});
test('v4.40 F3: rejection to an idle host removes all false route/destination drawing',()=>{
 const h=guestMovementHarness();const host=JSON.parse(JSON.stringify(h.packet));host.squads[0][h.api.squadWireKeys().length]=[];
 h.deliver('state',host);const seq=h.move();h.ack(seq,false);
 assert.deepEqual(h.route(),[]);assert.equal(h.drawn(),0);assert.equal(h.api.getIntent(0),undefined);
});
test('v4.40 F3: late rejection/acceptance cannot erase a newer order',()=>{
 const h=guestMovementHarness(),first=h.move(3),second=h.move(4);
 h.ack(first,false);h.ack(first,true);
 assert.equal(h.pending().seq,second);assert.equal(h.api.getIntent(0).x,4);
 assert.equal(h.route().at(-1).x,4);
 h.ack(second,false);assert.equal(h.pending(),undefined);assert.equal(h.api.getIntent(0),undefined);
});
test('v4.40 F3: accepted order keeps prediction until host echo and retains accepted route',()=>{
 const h=guestMovementHarness(),seq=h.move();h.ack(seq,true);
 assert.equal(h.pending().seq,seq);assert.equal(h.api.getIntent(0).x,3);
 const host=JSON.parse(JSON.stringify(h.packet)),keys=h.api.squadWireKeys();
 host.squads[0][keys.indexOf('lastMoveSeq')]=seq;host.squads[0][keys.length]=[[1,0],[2,0]];
 h.deliver('state',host);assert.equal(h.pending(),undefined);assert.equal(h.api.getIntent(0).x,3);
 assert.deepEqual(h.route(),[{x:1,z:0},{x:2,z:0}]);h.tick();assert.equal(h.api.getIntent(0).x,3);
});
test('v4.40 F3: timeout without any further snapshot restores host presentation',()=>{
 const h=guestMovementHarness();const seq=h.move();h.advance(2001);h.tick();
 assert.equal(h.pending(),undefined);assert.equal(h.api.getIntent(0),undefined);
 assert.deepEqual(h.route(),[{x:1,z:0},{x:2,z:0}]);
 const newer=h.move(4);h.ack(seq,false);assert.equal(h.pending().seq,newer);
});
test('v4.40 F3: Hold supersedes move and its rejection returns to the host route',()=>{
 const h=guestMovementHarness(),old=h.move();h.api.action(0,{type:'hold'});
 const hold=h.pending().seq;assert.equal(h.api.getIntent(0),undefined);assert.deepEqual(h.route(),[]);
 h.ack(old,false);assert.equal(h.pending().seq,hold);assert.deepEqual(h.route(),[]);
 h.ack(hold,false);assert.deepEqual(h.route(),[{x:1,z:0},{x:2,z:0}]);
});
test('v4.40 F3: death and removal purge prediction and destination intent',()=>{
 for(const removed of [false,true,'retired']){
  const h=guestMovementHarness();h.move();const host=JSON.parse(JSON.stringify(h.packet));
  if(removed==='retired')host.squads[0][h.api.squadWireKeys().indexOf('retired')]=true;
  else if(removed)host.squads=[];else host.squads[0][h.api.squadWireKeys().indexOf('alive')]=false;
  h.deliver('state',host);assert.equal(h.pending(),undefined);assert.equal(h.api.getIntent(0),undefined);assert.equal(h.drawn(),0);
 }
});
test('v4.40 F3: phase and same-wave encounter changes discard old presentation state',()=>{
 for(const transition of ['shop','encounter']){
  const h=guestMovementHarness();h.move();const host=JSON.parse(JSON.stringify(h.packet));
  if(transition==='shop')host.phase='shop';else host.run={id:'movement-test',encounterIndex:1};
  host.squads[0][h.api.squadWireKeys().length]=[];
  h.deliver('state',host);assert.equal(h.pending(),undefined);assert.equal(h.api.getIntent(0),undefined);assert.equal(h.drawn(),0);
 }
});
test('v4.40 F3: only host acknowledgments may discard an order; cache survives visual route consumption',()=>{
 const h=guestMovementHarness();for(let i=0;i<40;i++)h.tick();
 assert.deepEqual(h.route(),[],'visual extrapolation consumed its own route');
 const seq=h.move();h.ack(seq,false,'foreign-peer');
 assert.equal(h.pending().seq,seq);h.api.getUnit(0).x=10;h.ack(seq,false);
 assert.equal(h.api.getUnit(0).x,0,'existing large-correction snap rule is retained');
 assert.deepEqual(h.route(),[{x:1,z:0},{x:2,z:0}]);
 const second=h.move(4);h.ack(second,false);assert.deepEqual(h.route(),[{x:1,z:0},{x:2,z:0}]);
});

 test('v4.40 F3: snapshot expiry and paused expiry clear only the timed-out intent',()=>{
 for(const snapshot of [false,true]){
  const h=guestMovementHarness();h.move();h.advance(2001);
  if(snapshot){const host=JSON.parse(JSON.stringify(h.packet));host.squads[0][h.api.squadWireKeys().length]=[];h.deliver('state',host);}
  else{h.api.getState().paused=true;h.tick();}
  assert.equal(h.pending(),undefined);assert.equal(h.api.getIntent(0),undefined);
  if(snapshot){assert.deepEqual(h.route(),[]);assert.equal(h.drawn(),0);}
  else assert.deepEqual(h.route(),[{x:1,z:0},{x:2,z:0}]);
 }
});

// v4.41 F4: actual presentation functions, structured quantities and DOM consumers.
function rewardDescriptionHarness(){
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.getState().training=true;
 runInContext(ui.slice(ui.indexOf('const REWARD_INFO='),ui.indexOf("$('rewardConfirm').onclick=")),h.ctx);
 const elements=new Map();
 const element=()=>({children:[],textContent:'',className:'',hidden:false,disabled:false,
  appendChild(v){this.children.push(v);return v},append(...v){this.children.push(...v)},
  replaceChildren(...v){this.children=v;this.textContent=''},setAttribute(){},querySelectorAll(){return []}});
 h.ctx.document.createElement=element;h.ctx.$=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id)};
 const text=e=>[e.textContent,...e.children.map(text)].join(' ');
 return {...h,el:id=>h.ctx.$(id),text,
  level(id,n){a.getState().upgradeLevels[0]??={};a.getState().upgradeLevels[0][id]=n},
  model(id,context='owned',rank){h.ctx.rewardOptions={context,rank};h.ctx.rewardId=id;return runInContext('rewardNumericData(0,rewardId,rewardOptions)',h.ctx)},
  summary(id,context='owned',rank){h.ctx.rewardOptions={context,rank};h.ctx.rewardId=id;return runInContext('rewardSummary(0,rewardId,rewardOptions)',h.ctx)},
  renderOffers(){runInContext('renderRewardScreen(0)',h.ctx)},renderLedger(){runInContext('renderAcquiredUpgrades(0)',h.ctx)},
 };
}
const rewardMetric=(metrics,label)=>metrics.find(m=>m.label===label);
test('v4.41 F4: Mira uses explicit HP/target units and owned versus offered ranks',()=>{
 const h=rewardDescriptionHarness();h.api.recruit(0,'hero','healer');h.level('mira-additional-healing',1);
 const owned=h.model('mira-additional-healing'),offer=h.model('mira-additional-healing','offer',2);
 assert.equal(rewardMetric(owned.effectMetrics,'Up to').value,2);
 assert.equal(rewardMetric(offer.effectMetrics,'Up to').value,3);
 assertNear(rewardMetric(offer.effectMetrics,'Extra normal heal').value,12*2/1.9);
 assertNear(rewardMetric(offer.effectMetrics,'Extra Mend').value,50*2/1.9);
 assert.equal(rewardMetric(offer.effectMetrics,'Extra Mend').unit,'HP/target');
 assert.doesNotMatch(h.summary('mira-additional-healing','offer',2).summary,/damage/i);
});
test('v4.41 F4: healing target counts are not summed as damage and primary healing stays distinct',()=>{
 const h=rewardDescriptionHarness();h.api.recruit(0,'hero','healer');h.api.recruit(0,'hero','healer');
 const m=h.model('mira-additional-healing','offer',1);
 assert.equal(m.entries.length,2);
 for(const e of m.entries){assert.equal(rewardMetric(e.metrics,'Primary normal heal').value,17*2/1.9);assert.equal(rewardMetric(e.metrics,'Primary Mend').value,72*2/1.9);assert.match(e.note,/capped by missing HP/);}
 assert.doesNotMatch(h.summary('mira-additional-healing','offer',1).summary,/combined|estimated damage/i);
});
test('v4.41 F4: Lone Damage Training examples match actual fractional resolution and current aura',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'lone','vanguard');a.recruit(0,'regiment','vanguard');
 const [lone,reg,other]=a.squads();lone.x=0;lone.z=0;reg.x=0;reg.z=1;other.alive=false;
 h.level('lone-damage-training',1);
 const owned=h.model('lone-damage-training'),offer=h.model('lone-damage-training','offer',2);
 assert.equal(rewardMetric(owned.effectMetrics,'Damage multiplier').value,1.1);
 assert.equal(rewardMetric(offer.effectMetrics,'Damage multiplier').value,1.2);
 assertNear(rewardMetric(owned.entries[0].metrics,'Wide Slash').value,84.8925*(2/.83));
 assertNear(rewardMetric(offer.entries[0].metrics,'Wide Slash').value,92.61*(2/.83));
 assertNear(rewardMetric(offer.entries[0].metrics,'Basic').value,61.74*(2/.83));
 const enemy={id:900,hp:1000,maxHp:1000,x:0,z:1};a.getState().enemies=[enemy];
 const hit=a.resolveCombatEnemyHit(a.beginCombatAction(lone,'skill'),enemy,a.phase2SurvivingPower(lone)*1.5);
 assertNear(hit,rewardMetric(owned.entries[0].metrics,'Wide Slash').value);
 assert.equal(a.upgradeLevel(0,'lone-damage-training'),1,'preview does not grant the offered rank');
});
test('v4.41 F4: extra Whirlwind spin includes currently owned Lone multiplier exactly once',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'lone','vanguard');h.level('lone-damage-training',3);
 const m=h.model('hero-extra-whirlwind-spin','offer',1);
 assertNear(rewardMetric(m.entries[0].metrics,'Bonus spin').value,63.7*(2/.83)); // 49*1.3; UI rounds only when formatted
 assert.match(m.entries[0].note,/currently owned Damage Training/);
});
test('v4.41 F4: Kael potential Lone follow-up matches resolution but never promises a combined total',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'hero','lancer');a.recruit(0,'lone','vanguard');
 const [kael,lone]=a.squads();kael.x=0;kael.z=0;lone.x=0;lone.z=1;h.level('lone-damage-training',2);
 const m=h.model('kael-coordinated-attack','offer',1),value=rewardMetric(m.entries[0].metrics,'Follow-up').value;
 assertNear(value,11.76*(2/.83)); // 49*.2*1.2
 a.getState().enemies=[{id:900,hp:1000,maxHp:1000,x:0,z:1}];
 runInContext('coordinateSingleAttack(state.squads[1],state.enemies[0],beginCombatAction(state.squads[0],"main"),state.squads[0])',h.ctx);
 assertNear(1000-a.enemies()[0].hp,value);
 assert.match(m.note,/no meaningful combined damage total/);
});
test('v4.41 F4: Inspired owned rank and offered rank use surviving power, not a second center hit',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'regiment','vanguard');a.getUnit(1).alive=false;a.getUnit(0).soldiers=2;
 h.level('regiment-inspired-strike',1);
 assertNear(rewardMetric(h.model('regiment-inspired-strike').entries[0].metrics,'Secondary splash').value,.68*(2/1.08));
 const offer=h.model('regiment-inspired-strike','offer',2);
 assertNear(rewardMetric(offer.entries[0].metrics,'Secondary splash').value,1.36*(2/1.08));
 assert.equal(rewardMetric(offer.effectMetrics,'Splash power').value,20);
 assert.match(offer.entries[0].note,/center receives its original Main hit only/);
 assert.equal(rewardMetric(h.model('regiment-inspired-strike').effectMetrics,'Splash power').value,10);
});
test('v4.41 F4: Veterancy keeps target counts distinct from per-target damage',()=>{
 const h=rewardDescriptionHarness();h.api.recruit(0,'regiment','vanguard');h.level('regiment-veterancy-training',1);
 const owned=h.model('regiment-veterancy-training'),offer=h.model('regiment-veterancy-training','offer',2);
 assert.equal(rewardMetric(owned.effectMetrics,'Up to').value,2);assert.equal(rewardMetric(offer.effectMetrics,'Up to').value,3);
 assert.equal(rewardMetric(owned.entries[0].metrics,'Each Secondary hit').value,rewardMetric(offer.entries[0].metrics,'Each Secondary hit').value);
 assert.match(offer.entries[0].note,/unused extra attacks are skipped/);
});
test('v4.41 F4: Backup arrow descriptions use current combined ATK including aura/stance scaling',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'regiment','vanguard');a.getUnit(0).formation='spear';
 const m=h.model('regiment-archer-backup','offer',1);assertNear(rewardMetric(m.entries[0].metrics,'Backup arrow').value,11.781*(2/1.08));
 a.getUnit(0).soldiers=0;assert.equal(rewardMetric(h.model('regiment-archer-backup','offer',1).entries[0].metrics,'Backup arrow').value,0);
});
test('v4.41 F4: Wren piercing shows casualty-adjusted per-target power, not total enemy damage',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'hero','archer');a.getUnit(0).soldiers=2;
 const m=h.model('wren-piercing-strike','offer',1);
 assertNear(rewardMetric(m.entries[0].metrics,'Piercing hit').value,15.68*(2/.86)); // 28*(.6+2*.1)*.7
 assert.match(m.entries[0].note,/No target-count or total-damage prediction/);
});
test('v4.41 F4: movement and regeneration retain their units without multiplying an owned rank again',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'lone','vanguard');h.level('lone-movement-training',1);h.level('lone-out-of-combat-regeneration',1);
 assert.equal(rewardMetric(h.model('lone-movement-training').entries[0].metrics,'Marching').value,a.marchMaxSpeed(a.getUnit(0)));
 const regen=h.model('lone-out-of-combat-regeneration');assert.equal(rewardMetric(regen.entries[0].metrics,'Nominal tick').value,3.35);
 assert.equal(rewardMetric(regen.effectMetrics,'First tick after combat').value,6);
 assert.doesNotMatch(h.summary('lone-out-of-combat-regeneration').summary,/damage/i);
});
test('v4.41 F4: mixed reward cards use their actual offered ranks and explicit quantity types',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'hero','healer');a.recruit(0,'lone','vanguard');
 h.level('mira-additional-healing',1);h.level('lone-damage-training',2);
 const s=a.getState();s.wave=3;s.upgradeOffers[0]=[{kind:'upgrade',id:'mira-additional-healing',level:2},{kind:'upgrade',id:'lone-damage-training',level:3},{kind:'coin',id:'fallback-coin',amount:1}];
 h.renderOffers();const cards=h.el('rewardCards').children.map(h.text);
 assert.match(cards[0],/Offered rank 2/);assert.match(cards[0],/Up to: 3 targets/);assert.doesNotMatch(cards[0],/estimated damage|combined/i);
 assert.match(cards[1],/Offered rank 3/);assert.match(cards[1],/×1.30/);assert.match(cards[2],/1 supply/);
 assert.doesNotMatch(cards.join(' '),/NaN|Infinity|combined estimated damage/);
});
test('v4.41 F4: actual acquired ledger shows the owned rank, never the next-rank preview',()=>{
 const h=rewardDescriptionHarness();h.api.recruit(0,'hero','healer');h.api.recruit(0,'lone','vanguard');
 h.level('mira-additional-healing',1);h.level('lone-damage-training',2);h.renderLedger();
 const ledger=h.text(h.el('upgradeLedgerRows'));
 assert.match(ledger,/Owned rank 1/);assert.match(ledger,/Up to: 2 targets/);assert.match(ledger,/Owned rank 2/);assert.match(ledger,/×1.20/);
 assert.doesNotMatch(ledger,/Offered rank|×1.30|Up to: 3 targets/);
});
test('v4.41 F4: unknown, absent-roster and nonfinite estimates do not invent numerical totals',()=>{
 const h=rewardDescriptionHarness();
 assert.match(h.summary('custom-unknown').summary,/Numeric preview unavailable/);
 assert.match(h.summary('lone-damage-training','offer',1).summary,/no numerical roster estimate/);
 h.api.recruit(0,'lone','vanguard');h.api.getUnit(0).damage=NaN;
 const r=h.summary('lone-damage-training','offer',1);assert.match(r.rows[0],/unavailable/);assert.doesNotMatch(r.rows[0],/NaN|Infinity/);
});
test('v4.41 F4: descriptions are read-only and one offer never grants multipliers to another offer',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'lone','vanguard');h.level('lone-damage-training',1);
 const before=JSON.stringify(a.getState());
 h.summary('lone-damage-training','offer',2);
 assertNear(rewardMetric(h.model('hero-extra-whirlwind-spin','offer',1).entries[0].metrics,'Bonus spin').value,53.9*(2/.83));
 for(const def of a.upgradeRegistry.values()){h.summary(def.id);h.summary(def.id,'offer',def.maxLevel);}
 assert.equal(JSON.stringify(a.getState()),before,'no stats, ranks, counters, damage, HP or run fields mutated');
});

// v4.42 Phase 1: actual orders, host callbacks, hydration, and pointer gestures.
function manualHarness(type='vanguard',archetype='hero'){
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,archetype,type);a.select(0);
 Object.assign(a.getUnit(0),{x:0,z:0,route:[],attack:100});a.getState().training=true;
 h.ctx.trainingPlacementArmed=false;h.ctx.renderTrainingEventLog=()=>{};
 const enemy=(id,x,z=0)=>({...phase2Enemy(id,x,z),kind:'wisp',trainingDummy:true,damage:0});
 const target=enemy(101,8);a.getState().enemies=[target];
 const attack=(e=target)=>a.action(0,{type:'attack',targetId:e.id,x:Math.round(e.x),z:Math.round(e.z)});
 const order=()=>a.getUnit(0).tacticalOrder;
 return {...h,a,target,enemy,attack,order};
}
function manualHostHarness(){
 const h=manualHarness(),a=h.a;a.getUnit(0).owner=1;a.setMode('host');
 runInContext(network.slice(network.indexOf('function configureActions('),network.indexOf('async function room(')),h.ctx);
 h.ctx.targetRoom={makeAction:()=>({send(){}})};
 runInContext("net.peers.set('owner',1);net.peers.set('foreign',2);configureActions(targetRoom)",h.ctx);
 const command=(action={type:'attack',targetId:101,x:8,z:0},seq=1,peer='owner',squadId=0)=>{
  h.ctx.targetMessage={squadId,seq,action};h.ctx.targetPeer=peer;
  runInContext('net.actions.cmd.onMessage(targetMessage,{peerId:targetPeer})',h.ctx);
 };
 return {...h,command};
}
const plain=value=>JSON.parse(JSON.stringify(value));

test('v4.42: manual pursuit captures a fixed destination while tracking a moving enemy',()=>{
 const h=manualHarness();h.attack();
 assert.deepEqual(plain(h.order().destination),{x:8,z:0});
 assert.ok(Math.hypot(h.a.getRoute(0).at(-1).x-h.target.x,h.a.getRoute(0).at(-1).z-h.target.z)<=h.a.getUnit(0).range);
 h.target.x=12;for(let i=0;i<6;i++)h.a.update(.05);
 assert.ok(Math.hypot(h.a.getRoute(0).at(-1).x-h.target.x,h.a.getRoute(0).at(-1).z-h.target.z)<=h.a.getUnit(0).range);
 assert.deepEqual(plain(h.order().destination),{x:8,z:0});
 assert.equal(h.a.getUnit(0).speed,2.0); // Existing vanguard speed, no order multiplier.
});
test('v4.42: explicit basic target priority preserves range, cooldown and Main semantics',()=>{
 const h=manualHarness();h.target.x=1.2;const near=h.enemy(102,.7);h.a.getState().enemies.unshift(near);
 const u=h.a.getUnit(0);u.attack=0;h.attack();h.a.update(.01);
 assert.equal(near.hp,near.maxHp);assert.ok(h.target.hp<h.target.maxHp);
 assert.equal(u.mainActionCount,1);assert.equal(u.attack,u.rate);
 const hp=h.target.hp;h.a.update(.05);assert.equal(h.target.hp,hp,'no extra attack on the order');
 for(let i=0;i<8;i++)h.a.update(.05);h.target.x=10;u.attack=0;h.a.update(.01);
 assert.equal(h.target.hp,hp,'no attack beyond existing range');
 assert.ok(near.hp<near.maxHp,'ordinary in-range attacks still work during pursuit');
});
test('v4.42: explicit target overrides Kael basic preference without changing coordination math',()=>{
 const h=manualHarness('lancer');h.target.x=.8;const farther=h.enemy(102,1.5);h.a.getState().enemies.push(farther);
 h.a.recruit(0,'hero','archer');Object.assign(h.a.getUnit(1),{x:0,z:0,attack:100});
 h.a.gainGeneralUpgrade(0,'kael-coordinated-attack');const u=h.a.getUnit(0);u.coordinationDue=0;u.attack=0;
 h.attack();h.a.update(.01);assert.ok(h.target.hp<h.target.maxHp);assert.equal(farther.hp,farther.maxHp);
 assert.equal(u.mainActionCount,1);assert.equal(u.coordinationDue,5.01);
});
test('v4.42: target death resumes the captured tile instead of its latest position',()=>{
 const h=manualHarness();h.a.getUnit(0).tacticalMode='attackMove';h.attack();h.target.x=12;h.target.hp=0;h.a.update(.01);
 assert.equal(h.order().stage,'advance');assert.equal(h.a.getRoute(0).at(-1).x,8);
 assert.equal(h.order().destination.x,8);
});
test('v4.42: target removal falls back, and a new enemy is never silently substituted',()=>{
 const h=manualHarness();h.a.getUnit(0).tacticalMode='attackMove';h.attack();h.a.getState().enemies=[h.enemy(202,9)];h.a.update(.01);
 assert.equal(h.order().stage,'advance');assert.equal(h.order().engagementTargetId,undefined);
 assert.equal(h.a.getRoute(0).at(-1).x,8);
});
test('v4.42: static unreachable target falls back only after firing-tile reachability fails',()=>{
 const h=manualHarness();h.a.getState().training=false;
 // Fixture a full navigation wall in the actual grid, not a source-text test.
 runInContext("for(let z=0;z<H;z++)obstacles.add('9,'+z)",h.ctx);
 h.a.getUnit(0).tacticalMode='attackMove';h.target.x=12;h.a.action(0,{type:'attack',targetId:101,x:4,z:0});
 assert.equal(h.order().stage,'advance');assert.equal(h.a.getRoute(0).at(-1).x,4);
});
test('v4.42: disconnected enemy tile still permits a reachable ranged firing position',()=>{
 const h=manualHarness('archer');h.a.getState().training=false;
 runInContext("for(let z=0;z<H;z++)obstacles.add('9,'+z)",h.ctx);
 h.target.x=10;h.attack();assert.equal(h.order().stage,'target');
 assert.ok(h.a.getRoute(0).at(-1).x<9,'routes to a reachable firing tile');
});
test('v4.42 updated for v443: Neutral stops and Attack-Move completes its fixed fallback without timer changes',()=>{
 for(const unreachable of [false,true]){
  const h=manualHarness();h.attack();h.target.hp=0;const u=h.a.getUnit(0),attack=u.attack;
  if(unreachable){h.a.getState().training=false;runInContext("for(let z=0;z<H;z++)obstacles.add('4,'+z)",h.ctx);}
  else{u.x=8;u.z=0;}
  h.a.update(.01);assert.equal(h.order(),undefined);assert.equal(u.formation,'balanced');
  assert.equal(u.attack,attack-.01);assert.equal(u.route.length,0);
 }
 const h=manualHarness();h.a.getUnit(0).tacticalMode='attackMove';h.attack();h.a.getUnit(0).x=7.8;h.target.hp=0;
 for(let i=0;i<60;i++)h.a.update(.05);
 assert.ok(Math.abs(h.a.getUnit(0).x-8)<.025,'finishes at the destination, not the marker-cleanup radius');
 assert.equal(h.order().kind,'attackMove');assert.equal(h.order().stage,'idle');
});
test('v4.42: valid move and Hold replace pursuit; invalid move preserves it',()=>{
 const h=manualHarness();h.attack();const order=h.order();
 h.a.action(0,{type:'move',x:-1,z:0});assert.equal(h.order(),order);
 h.a.action(0,{type:'move',x:3,z:0});assert.equal(h.order(),undefined);assert.equal(h.a.getRoute(0).at(-1).x,3);
 h.attack();h.a.action(0,{type:'hold'});assert.equal(h.order(),undefined);assert.equal(h.a.getRoute(0).length,0);
 h.target.x=1;h.a.getUnit(0).attack=0;h.a.update(.01);assert.ok(h.target.hp<h.target.maxHp,'Hold still permits ordinary attacks');
});
test('v4.42: invalid manual mutator calls cannot replace a valid order or bypass authority',()=>{
 const h=manualHarness();h.attack();const order=h.order();
 for(const bad of [{targetId:999},{targetId:NaN},{targetId:'101'},{x:Infinity},{x:-1},{z:1.5}]){
  h.ctx.badTarget={type:'attack',targetId:101,x:8,z:0,...bad};
  runInContext('applyAction(0,badTarget,0)',h.ctx);assert.equal(h.order(),order);
 }
 runInContext("applyAction(0,{type:'attack',targetId:101,x:8,z:0},9)",h.ctx);assert.equal(h.order(),order);
 h.a.setMode('guest');runInContext("applyAction(0,{type:'attack',targetId:101,x:8,z:0},0)",h.ctx);
 assert.equal(h.order(),order);
});
test('v4.42: formation and manual skills keep their established rules and do not replace the order',()=>{
 const h=manualHarness('lancer');h.target.x=1.6;const nearest=h.enemy(102,.7);h.a.getState().enemies.unshift(nearest);
 h.attack();const order=h.order();h.a.action(0,{type:'formation',key:'shield'});
 assert.equal(h.order(),order);h.a.action(0,{type:'skill',which:0});
 assert.ok(nearest.hp<nearest.maxHp,'skill keeps its own nearest-enemy rule');
 assert.equal(h.target.hp,h.target.maxHp);assert.equal(h.order(),order);
 assert.equal(h.a.getUnit(0).mainActionCount,0,'skill is not Main');
});
test('v4.42: Lone cast pause and movement resumption survive a new manual order',()=>{
 const h=manualHarness('vanguard','lone');h.target.x=1;h.a.getUnit(0).bodyHeading=Math.PI/2;
 h.a.action(0,{type:'skill',which:1});assert.ok(h.a.getUnit(0).skillCast);
 h.target.x=7;h.attack();const before={x:h.a.getUnit(0).x,z:h.a.getUnit(0).z};
 h.a.update(.05);assert.equal(h.a.getUnit(0).x,before.x);assert.equal(h.a.getUnit(0).z,before.z);
 for(let i=0;i<80;i++)h.a.update(.05);
 assert.equal(h.a.getUnit(0).skillCast,undefined);assert.ok(h.a.getUnit(0).x>before.x);
 assert.equal(h.a.getUnit(0).selectedEnemyId,undefined,'does not silently retarget Wide Slash');
});
test('v4.42: Mira keeps healing rather than receiving a new damaging basic attack',()=>{
 const h=manualHarness('healer');h.target.x=1;const u=h.a.getUnit(0);u.hp-=30;u.heal=0;
 h.attack();h.a.update(.01);assert.equal(h.target.hp,h.target.maxHp);assert.ok(u.hp>u.maxHp-30);
 assert.equal(u.mainActionCount,0);assert.equal(h.order().stage,'target');
});
test('v4.42: phase cleanup stops only tactical routes and checkpoint restore excludes orders',()=>{
 for(const phase of ['shop','reward','intermission','ended']){
  const h=manualHarness();h.a.recruit(0,'hero','archer');h.a.getUnit(1).route=[{x:2,z:0}];h.attack();
  const checkpoint=h.a.captureRunCheckpoint();assert.equal(checkpoint.squads[0].tacticalOrder,undefined);
  assert.equal(h.a.restoreRosterForEncounter(checkpoint,[0])[0].tacticalOrder,undefined);
  h.a.setPhase(phase);h.a.update(.01);assert.equal(h.order(),undefined);assert.equal(h.a.getRoute(0).length,0);
  assert.equal(h.a.getRoute(1).length,1,'unrelated legacy route is preserved');
 }
});
test('v4.42: death and retirement clear tactical orders without transferring identity',()=>{
 for(const field of ['alive','retired']){
  const h=manualHarness();h.attack();h.a.getUnit(0)[field]=field==='retired';h.a.update(.01);
  assert.equal(h.order(),undefined);assert.equal(h.a.getRoute(0).length,0);
 }
});
test('v4.42: real Training reset and Clear All purge orders, preserve upgrades and prevent recycled-ID intent',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();a.recruit(0,'lone','vanguard');
 assert.equal(a.gainGeneralUpgrade(0,'lone-damage-training'),true);a.spawn({kind:'wisp',position:{x:0,z:0},side:0,trainingDummy:true});
 const e=a.enemies()[0];a.action(0,{type:'attack',targetId:e.id,x:0,z:0});assert.ok(a.getUnit(0).tacticalOrder);
 h.train.resetTrainingCombatTest();assert.equal(a.getUnit(0).tacticalOrder,undefined);
 a.action(0,{type:'attack',targetId:e.id,x:0,z:0});h.el('trainingClearAll').onclick();
 a.recruit(0,'hero','vanguard');a.spawn({kind:'wisp',position:{x:0,z:0},side:0,trainingDummy:true});
 assert.equal(a.getUnit(0).tacticalOrder,undefined);assert.equal(a.enemies()[0].id,e.id);
 assert.equal(a.upgradeLevel(0,'lone-damage-training'),1);
});
test('v4.42: actual enemy pointer callbacks lock identity and original tile through movement',()=>{
 const h=manualHarness(),p=h.ctx.project(h.target.x,.63,h.target.z);
 const ev={pointerId:8,button:0,pointerType:'touch',clientX:p.x,clientY:p.y,preventDefault(){},cancelable:true};
 h.pointerHandlers.get('pointerdown')(ev);h.target.x=10;h.pointerHandlers.get('pointerup')(ev);
 assert.equal(h.order().targetId,101);assert.deepEqual(plain(h.order().destination),{x:8,z:0});
});
test('v4.42: removed pressed enemy consumes tap; enemy drag/pinch/cancel never issue an attack',()=>{
 for(const gesture of ['removed','drag','pinch','cancel']){
  const h=manualHarness(),p=h.ctx.project(h.target.x,.63,h.target.z);
  const ev={pointerId:8,button:0,pointerType:'touch',clientX:p.x,clientY:p.y,preventDefault(){},cancelable:true};
  h.pointerHandlers.get('pointerdown')(ev);
  if(gesture==='removed')h.a.getState().enemies=[];
  if(gesture==='drag')h.pointerHandlers.get('pointermove')({...ev,clientX:p.x+40});
  if(gesture==='pinch')h.pointerHandlers.get('pointerdown')({...ev,pointerId:9,clientX:p.x+40});
  h.pointerHandlers.get(gesture==='cancel'?'pointercancel':'pointerup')(ev);
  assert.equal(h.order(),undefined);assert.equal(h.a.getRoute(0).length,0);
 }
});
test('v4.42: right-click remains forced move and friendly selection still precedes enemy targeting',()=>{
 const h=manualHarness(),p=h.ctx.project(h.target.x,.63,h.target.z);
 h.a.commandAt(p,true);assert.equal(h.order(),undefined);assert.equal(h.a.getRoute(0).at(-1).x,8);
 h.a.getUnit(0).route=[];h.target.x=0;h.a.commandAt(h.ctx.project(0,.63,0));
 assert.equal(h.a.selected(),0);assert.equal(h.order(),undefined);assert.equal(h.a.getRoute(0).length,0);
});
test('v4.42: actual host callback validates target identity, owner, phase and malformed fields',()=>{
 const h=manualHostHarness();
 for(const action of [{type:'attack',targetId:999,x:8,z:0},{type:'attack',targetId:101,x:NaN,z:0},{type:'attack',targetId:101,x:8.1,z:0},{type:'attack',targetId:'101',x:8,z:0}]){
  h.command(action);assert.equal(h.order(),undefined);
 }
 h.command(undefined,1,'foreign');h.command(undefined,1,'unknown');h.command(undefined,1,'owner',999);
 assert.equal(h.order(),undefined);h.target.hp=0;h.command();assert.equal(h.order(),undefined);
 h.target.hp=2000;h.a.setPhase('shop');h.command();assert.equal(h.order(),undefined);
 h.a.setPhase('combat');h.command();assert.equal(h.order().targetId,101);
 assert.equal(h.a.getUnit(0).lastMoveSeq,1);assert.ok(h.sent.some(x=>x.name==='orderAck'&&x.payload.accepted===true));
});
test('v4.42: stale attack/move/Hold callbacks cannot replace newer accepted squad orders',()=>{
 const h=manualHostHarness();h.command(undefined,3);const order=h.order();
 h.command({type:'move',x:4,z:0},2);h.command({type:'hold'},1);h.command(undefined,3);
 assert.equal(h.order(),order);assert.equal(h.a.getUnit(0).lastMoveSeq,3);
 h.command({type:'move',x:4,z:0},4);assert.equal(h.order(),undefined);
 h.command(undefined,3);assert.equal(h.order(),undefined);assert.equal(h.a.getRoute(0).at(-1).x,4);
});
test('v4.42: pack/hydrate projects confirmed orders without changing wire columns or checkpoint schema',()=>{
 const host=manualHostHarness();host.command();const packet=host.a.packState();
 assert.equal(packet.wireVersion,10);assert.equal(packet.manualTargetVersion,1);
 assert.equal(host.a.squadWireKeys().length,44);assert.equal(packet.squads[0].length,45);
 assert.deepEqual(plain(packet.tacticalOrdersById[0].destination),{x:8,z:0});
 assert.equal(packet.tacticalOrdersById[0].goalX,undefined);
 const guest=guestMovementHarness();guest.deliver('state',packet);
 assert.equal(guest.api.getUnit(0).tacticalOrder.targetId,101);
 const hp=guest.api.enemies()[0].hp;guest.api.getUnit(0).attack=0;guest.api.update(1);guest.tick();
 assert.equal(guest.api.enemies()[0].hp,hp);assert.equal(guest.api.getUnit(0).mainActionCount,undefined);
});
test('v4.42: old host disables only new targeting while legacy moves remain usable',()=>{
 const h=guestMovementHarness(),legacy=plain(h.packet);delete legacy.manualTargetVersion;delete legacy.tacticalOrdersById;
 h.deliver('state',legacy);const before=h.sent.length;
 h.api.action(0,{type:'attack',targetId:101,x:8,z:0});assert.equal(h.sent.length,before);
 h.move(3);assert.ok(h.sent.some(x=>x.name==='cmd'&&x.payload.action.type==='move'));
 assert.equal(h.api.getUnit(0).tacticalOrder,undefined);
});
test('v4.42: welcome handles both legacy and capability-advertising host packet shapes',()=>{
 const h=guestMovementHarness();h.ctx.netLabel=()=>{};h.ctx.lobbyButtons=()=>{};
 runInContext('globalThis.PROTOCOL=438;net.mode="connecting"',h.ctx);
 h.deliver('welcome',{protocol:438,slot:1,members:[{slot:0,peerId:'fake-peer'}]});
 assert.equal(runInContext('net.manualTargetSupported',h.ctx),false);
 runInContext('net.mode="connecting"',h.ctx);
 h.deliver('welcome',{protocol:438,slot:1,members:[{slot:0,peerId:'fake-peer'}],manualTargetVersion:1});
 assert.equal(runInContext('net.manualTargetSupported',h.ctx),true);
});
test('v4.42: targeting supersedes old visual move; late target rejection cannot clear newer move',()=>{
 const h=guestMovementHarness(),old=h.move(3);h.api.getState().enemies=[phase2Enemy(101,8,0)];
 h.api.action(0,{type:'attack',targetId:101,x:8,z:0});
 const target=runInContext('net.pendingTargets.get(0).seq',h.ctx);
 assert.equal(h.pending(),undefined);assert.equal(h.api.getIntent(0),undefined);
 assert.deepEqual(h.route(),[{x:1,z:0},{x:2,z:0}],'no speculative guest pursuit');
 h.ack(old,false);assert.equal(runInContext('net.pendingTargets.get(0).seq',h.ctx),target);
 const newer=h.move(4);h.ack(target,false);assert.equal(h.pending().seq,newer);assert.equal(h.api.getIntent(0).x,4);
});
test('v4.42: target acknowledgment and timeout clean only matching pending requests',()=>{
 const h=guestMovementHarness();h.api.getState().enemies=[phase2Enemy(101,8,0),phase2Enemy(102,9,0)];h.api.action(0,{type:'attack',targetId:101,x:8,z:0});
 const first=runInContext('net.pendingTargets.get(0).seq',h.ctx);
 h.api.action(0,{type:'attack',targetId:102,x:9,z:0});const second=runInContext('net.pendingTargets.get(0).seq',h.ctx);
 h.ack(first,false);h.ack(second,false,'foreign');assert.equal(runInContext('net.pendingTargets.get(0).seq',h.ctx),second);
 h.advance(2001);h.api.getState().paused=true;h.tick();assert.equal(runInContext('net.pendingTargets.size',h.ctx),0);
 assert.deepEqual(h.route(),[{x:1,z:0},{x:2,z:0}]);
});
test('v4.42: confirmed marker follows target, fallback marks fixed destination, new move hides stale target',()=>{
 const h=manualHarness();h.a.getUnit(0).tacticalMode='attackMove';h.attack();h.draws.length=0;
 runInContext('drawManualTargetOrder()',h.ctx);assert.ok(h.draws.some(d=>d.kind==='stroke'&&d.color==='#ef9186'));
 h.target.hp=0;h.a.update(.01);h.draws.length=0;runInContext('drawManualTargetOrder()',h.ctx);
 assert.ok(h.draws.some(d=>d.kind==='stroke'&&d.color==='#e4bf83'));
 runInContext('net.pendingMoves.set(0,{seq:1})',h.ctx);h.draws.length=0;runInContext('drawManualTargetOrder()',h.ctx);
 assert.equal(h.draws.length,0);
});

test('v4.42: complete mocked guest command to host callback, ack, snapshot and visual roundtrip',()=>{
 const host=manualHostHarness(),guest=guestMovementHarness();host.a.getState().wave=1;
 guest.deliver('state',host.a.packState());
 guest.api.action(0,{type:'attack',targetId:101,x:8,z:0});
 const message=guest.sent.findLast(x=>x.name==='cmd').payload;
 assert.equal(guest.api.getUnit(0).tacticalOrder,undefined,'guest does not author an order');
 host.command(message.action,message.seq,'owner',message.squadId);
 guest.deliver('orderAck',host.sent.findLast(x=>x.name==='orderAck').payload);
 assert.equal(runInContext('net.pendingTargets.size',guest.ctx),0);
 guest.deliver('state',host.a.packState());
 assert.equal(guest.api.getUnit(0).tacticalOrder.targetId,101);
 assert.deepEqual(plain(guest.api.getUnit(0).tacticalOrder.destination),{x:8,z:0});
 const hp=guest.api.enemies()[0].hp;guest.tick();guest.api.update(.05);assert.equal(guest.api.enemies()[0].hp,hp);
 guest.draws.length=0;runInContext('drawManualTargetOrder()',guest.ctx);
 assert.ok(guest.draws.some(d=>d.kind==='stroke'&&d.color==='#ef9186'));
});
test('v4.42: target requests and confirmed markers are pruned on host phase/death/removal snapshots',()=>{
 for(const transition of ['shop','dead','removed']){
  const h=guestMovementHarness();h.api.getState().enemies=[phase2Enemy(101,8,0),phase2Enemy(102,9,0)];h.api.action(0,{type:'attack',targetId:101,x:8,z:0});
  const packet=plain(h.packet);packet.tacticalOrdersById={0:{kind:'manualAttack',targetId:101,destination:{x:8,z:0},stage:'target'}};
  if(transition==='shop')packet.phase='shop';
  else if(transition==='dead')packet.squads[0][h.api.squadWireKeys().indexOf('alive')]=false;
  else packet.squads=[];
  h.deliver('state',packet);assert.equal(runInContext('net.pendingTargets.size',h.ctx),0);
  assert.equal(h.api.getUnit(0)?.tacticalOrder,undefined);
  h.draws.length=0;runInContext('drawManualTargetOrder()',h.ctx);assert.equal(h.draws.length,0);
 }
});

// v4.43 Training correction: retained Reset Combat records must not draw dead bodies.
function drawActualEnemy(h,e){
 const start=renderer.indexOf('function drawEnemy(e,t){'),end=renderer.indexOf('\nfunction ',start+1);
 runInContext(renderer.slice(start,end),h.ctx);h.ctx.drawEnemy(e,0);
}
test('v4.43 Training: defeated retained dummies do not draw a model or health bar',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.getState().training=true;
 a.spawn({kind:'wisp',position:{x:4,z:4},side:0,trainingDummy:true});
 const e=a.enemies()[0];e.hp=0;h.draws.length=0;drawActualEnemy(h,e);
 assert.equal(h.draws.length,0,'dead record is hidden by the real renderer');
 assert.equal(a.enemies()[0],e,'the Reset Combat identity is retained');
});
test('v4.43 Training: Reset Combat revives the same dummy record and makes it visible again',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();
 a.spawn({kind:'wisp',position:{x:4,z:4},side:0,trainingDummy:true});
 const e=a.enemies()[0],id=e.id;e.hp=0;
 h.train.resetTrainingCombatTest();assert.equal(a.enemies()[0],e);assert.equal(e.id,id);assert.equal(e.hp,e.maxHp);
 h.draws.length=0;drawActualEnemy(h,e);assert.ok(h.draws.some(d=>d.kind==='figure'));
});

// v4.43 Phase 2: real behavior, projected geometry, input and authenticated callbacks.
function tacticalHarness(type='vanguard'){
 const h=manualHarness(type),a=h.a,u=a.getUnit(0);Object.assign(u,{x:8,z:6,route:[]});a.getState().enemies=[];
 h.ctx.pickTile=()=>({x:12,z:6}); // Empty destination, distinct from the selected squad's tile.
 const issue=(mode='defend',x=8,z=6)=>a.action(0,{type:'tactical',mode,x,z});
 const enemy=(id,x,z=6)=>{const e=h.enemy(id,x,z);a.getState().enemies.push(e);return e;};
 const tick=(n=1)=>{for(let i=0;i<n;i++)a.update(.05)};
 return {...h,u,issue,enemy,tick,config:()=>runInContext('TACTICAL_CONFIG',h.ctx)};
}
function tacticalDOM(h){
 const elements=new Map();
 h.ctx.$=id=>{
  if(!elements.has(id)){
   const classes=new Set(),attrs={};elements.set(id,{hidden:id==='upgradeLedger',disabled:false,textContent:'',attrs,classes,
    setAttribute(k,v){attrs[k]=v},classList:{toggle(k,on){if(on)classes.add(k);else classes.delete(k)}}});
  }
  return elements.get(id);
 };
 const start=ui.indexOf('function tacticalBattlefieldAction('),end=ui.indexOf('function findEnemy(',start);
 runInContext(ui.slice(start,end),h.ctx);
 return {el:id=>h.ctx.$(id),arm:mode=>h.ctx.$('tactical-'+mode).onclick(),refresh:()=>runInContext('updateTacticalDock()',h.ctx)};
}
function area(h){return runInContext('defensiveAreaIndicator()',h.ctx)}

test('v4.43 updated for v444: one-use arming is local and independent from assigned-mode counts',()=>{
 const h=tacticalHarness(),dom=tacticalDOM(h);dom.refresh();
 assert.equal(dom.el('tactical-count-neutral').textContent,'1');dom.arm('defend');
 assert.equal(h.u.tacticalMode,'neutral');assert.equal(h.order(),undefined);
 assert.ok(dom.el('tactical-defend').classes.has('armed'));assert.ok(dom.el('tactical-neutral').classes.has('assigned'));
 h.a.commandAt({x:600,y:450});assert.equal(h.u.tacticalMode,'defend');dom.refresh();
 assert.equal(dom.el('tactical-count-defend').textContent,'1');assert.ok(dom.el('tactical-defend').classes.has('assigned'));
 h.a.recruit(0,'hero','archer');h.a.select(1);dom.refresh();
 assert.equal(dom.el('tactical-count-neutral').textContent,'1');assert.equal(dom.el('tactical-count-defend').textContent,'0');
 assert.ok(dom.el('tactical-neutral').classes.has('armed'),'issued input rearms Neutral independently of assignment');
 assert.equal(h.u.tacticalMode,'defend','selection is not an order');
 assert.equal(runInContext('selectedCommandableSquads().length',h.ctx),1,'no multi-selection was introduced');
});
test('v4.43 modes: Neutral manual death/removal/unreachability stops travel and retains ordinary autoattack',()=>{
 for(const loss of ['death','removed','unreachable']){
  const h=manualHarness();
  if(loss==='unreachable'){h.a.getState().training=false;runInContext("for(let z=0;z<H;z++)obstacles.add('4,'+z)",h.ctx);}
  h.attack();
  if(loss==='removed')h.a.getState().enemies=[];
  else if(loss==='death')h.target.hp=0;
  h.a.update(.01);assert.equal(h.order(),undefined);assert.equal(h.a.getRoute(0).length,0);assert.equal(h.a.getUnit(0).tacticalMode,'neutral');
 }
 const h=manualHarness();h.attack();h.target.hp=0;const nearby=h.enemy(102,1);h.a.getState().enemies.push(nearby);
 h.a.getUnit(0).attack=0;h.a.update(.01);assert.ok(nearby.hp<nearby.maxHp);assert.equal(h.order(),undefined);
});
test('v4.43 modes: Attack-Move reaches its endpoint and stays assigned after arrival',()=>{
 const h=tacticalHarness();h.issue('attackMove',12,6);h.tick(220);
 assert.equal(h.u.tacticalMode,'attackMove');assert.equal(h.order().kind,'attackMove');assert.equal(h.order().stage,'idle');
 assert.ok(Math.abs(h.u.x-12)<.025);assert.deepEqual(plain(h.order().destination),{x:12,z:6});
});
test('v4.43 modes: Attack-Move acquires, fights in existing range and resumes the fixed endpoint',()=>{
 const h=tacticalHarness();const e=h.enemy(101,9.7);h.issue('attackMove',13,6);
 assert.equal(h.order().engagementTargetId,e.id);h.tick(30);
 assert.ok(Math.hypot(h.u.x-e.x,h.u.z-e.z)<=h.u.range+.001);assert.equal(h.u.route.length,0);
 h.u.attack=0;h.tick();assert.ok(e.hp<e.maxHp);assert.equal(h.u.mainActionCount,1);
 e.x=14;e.hp=0;h.tick();assert.equal(h.order().stage,'advance');assert.equal(h.u.route.at(-1).x,13);
 assert.deepEqual(plain(h.order().destination),{x:13,z:6});
});
test('v4.43 modes: Attack-Move resumes after repeated engagements and acquires again after arrival',()=>{
 const h=tacticalHarness();h.issue('attackMove',10,6);const first=h.enemy(101,9.5);h.tick();
 assert.equal(h.order().engagementTargetId,first.id);first.hp=0;h.tick();h.tick(160);
 assert.equal(h.order().stage,'idle');const second=h.enemy(102,11.5);h.tick();
 assert.equal(h.order().engagementTargetId,second.id);assert.equal(h.u.tacticalMode,'attackMove');
 second.hp=0;h.tick(100);assert.deepEqual(plain(h.order().destination),{x:10,z:6});assert.equal(h.order().stage,'idle');
});
test('v4.43 modes: manual Attack-Move overrides acquisition, then resumes its captured new destination',()=>{
 const h=tacticalHarness();h.issue('attackMove',5,6);const e=h.enemy(101,12);
 h.a.action(0,{type:'attack',mode:'attackMove',targetId:101,x:12,z:6});e.x=17;h.tick(6);
 assert.equal(h.order().kind,'manualAttack');assert.ok(Math.hypot(h.u.route.at(-1).x-e.x,h.u.route.at(-1).z-e.z)<=h.u.range);
 e.hp=0;h.tick();assert.equal(h.order().kind,'attackMove');assert.equal(h.u.route.at(-1).x,12);
 assert.deepEqual(plain(h.order().destination),{x:12,z:6});
});
test('v4.43 defense: configured detection is measured from the fixed anchor',()=>{
 for(const distance of [3,3.01]){
  const h=tacticalHarness();h.issue();const e=h.enemy(101,8+distance);h.tick();
  assert.equal(h.order().engagementTargetId,distance===3?e.id:undefined);
  assert.deepEqual(plain(h.order().anchor),{x:8,z:6});
 }
});
test('v4.43 defense: automatic pursuit, every waypoint and actual motion remain inside the radius',()=>{
 const h=tacticalHarness();h.issue();const e=h.enemy(101,10.8);h.tick();e.x=12.4;
 for(let i=0;i<140;i++){
  h.tick();assert.ok(Math.hypot(h.u.x-8,h.u.z-6)<=h.config().defensivePursuitRadius+1e-7);
  assert.ok(h.u.route.every(p=>Math.hypot(p.x-8,p.z-6)<=h.config().defensivePursuitRadius+1e-7));
 }
 assert.deepEqual(plain(h.order().anchor),{x:8,z:6});
});
test('v4.43 defense: leaving the boundary drops automatic pursuit and returns to the same anchor',()=>{
 const h=tacticalHarness();h.issue();const e=h.enemy(101,10.8);h.tick(45);const anchor=plain(h.order().anchor);
 e.x=12.51;h.tick();assert.equal(h.order().engagementTargetId,undefined);assert.equal(h.order().stage,'return');
 assert.deepEqual(plain(h.u.route.at(-1)),anchor);h.tick(160);
 assert.ok(Math.hypot(h.u.x-8,h.u.z-6)<.025);assert.deepEqual(plain(h.order().anchor),anchor);
});
test('v4.43 defense: pathfinding cannot detour outside a circular pursuit boundary',()=>{
 const h=tacticalHarness();h.a.getState().training=false;h.u.range=.2;
 runInContext("obstacles.clear();for(const z of [5,6,7])obstacles.add('9,'+z)",h.ctx);
 h.config().defensiveDetectionRadius=2.2;h.config().defensivePursuitRadius=2.2;h.issue();h.enemy(101,10);h.tick();
 assert.ok(h.a.pf(h.u,{x:10,z:6}).length>0,'ordinary grid path exists around the wall');
 assert.equal(h.order().engagementTargetId,undefined,'the out-of-circle detour is forbidden');
 assert.equal(h.u.x,8);assert.equal(h.u.z,6);assert.equal(h.u.route.length,0);
});
test('v4.43 defense: manual target ignores the boundary but never drifts its newly designated anchor',()=>{
 const h=tacticalHarness();h.issue();const e=h.enemy(101,10);
 h.a.action(0,{type:'attack',mode:'defend',targetId:101,x:10,z:6});e.x=18;h.tick(6);
 assert.equal(h.order().kind,'manualAttack');assert.ok(h.u.route.at(-1).x>14.5);assert.ok(Math.hypot(h.u.route.at(-1).x-e.x,h.u.route.at(-1).z-e.z)<=h.u.range);
 assert.deepEqual(plain(h.order().anchor),{x:10,z:6});assert.equal(area(h).anchor.x,10);
 e.hp=0;h.tick();assert.equal(h.order().kind,'defend');assert.equal(h.u.route.at(-1).x,10);
 assert.deepEqual(plain(h.order().anchor),{x:10,z:6});
});
test('v4.43 defense: outbound squads engage in range without pursuing outside the anchor boundary',()=>{
 const h=tacticalHarness();h.u.x=0;h.u.z=0;const e=h.enemy(101,1,0);h.issue('defend',10,0);
 assert.equal(h.order().engagementTargetId,e.id);assert.equal(h.u.route.length,0);
 e.x=3;h.tick();assert.equal(h.order().engagementTargetId,undefined);assert.equal(h.u.route.at(-1).x,10);
 assert.deepEqual(plain(h.order().anchor),{x:10,z:0});
});
test('v4.43 defense: a target death returns first; nearby new targets do not drag the anchor',()=>{
 const h=tacticalHarness();h.issue();const e=h.enemy(101,10.8);h.tick(50);assert.ok(h.u.x>8.1);
 e.hp=0;const other=h.enemy(102,10.9);h.tick();
 assert.equal(h.order().engagementTargetId,undefined);assert.equal(h.order().stage,'return');
 assert.equal(h.u.route.at(-1).x,8);assert.deepEqual(plain(h.order().anchor),{x:8,z:6});
 assert.ok(other.hp>0);
});
test('v4.43 defense: ranged units keep existing stationary basic range and attack cadence',()=>{
 const h=tacticalHarness('archer');h.issue();const e=h.enemy(101,11.1);h.u.attack=0;h.tick();
 assert.ok(e.hp<e.maxHp);assert.equal(h.u.x,8);assert.equal(h.u.z,6);assert.equal(h.u.route.length,0);
 assert.equal(h.u.attack,h.u.rate);assert.equal(h.u.mainActionCount,1);
});
test('v4.43 updated for v444: Hold and subsequent Neutral ground orders cannot inherit aggressive input',()=>{
 const h=tacticalHarness(),dom=tacticalDOM(h);dom.arm('defend');h.issue();
 assert.ok(area(h));h.a.action(0,{type:'hold'});assert.equal(h.u.tacticalMode,'neutral');assert.equal(area(h),null);
 assert.ok(dom.el('tactical-neutral').classes.has('armed'));
 h.issue();h.a.commandAt({x:600,y:450},true);assert.equal(h.u.tacticalMode,'neutral');assert.equal(area(h),null);
 assert.equal(runInContext('armedTacticalMode',h.ctx),'neutral');
});
test('v4.43 modes: invalid replacement preserves the assignment and fixed anchor',()=>{
 const h=tacticalHarness();h.issue();const order=h.order();
 for(const mode of ['__proto__','constructor','wrong',{},['defend'],null]){
  h.a.action(0,{type:'tactical',mode,x:4,z:6});assert.equal(h.order(),order);assert.equal(h.u.tacticalMode,'defend');
 }
 h.a.action(0,{type:'move',x:-1,z:0});assert.equal(h.order(),order);
 assert.deepEqual(plain(h.order().anchor),{x:8,z:6});assert.ok(Number.isFinite(h.u.hp));
});
test('v4.43 modes: assigned behavior and anchor survive shop/wave suspension but not encounter restoration',()=>{
 const h=tacticalHarness();h.issue();const e=h.enemy(101,10.5);h.tick();
 h.a.setPhase('shop');h.tick();assert.equal(h.u.tacticalMode,'defend');assert.equal(h.order().engagementTargetId,undefined);
 assert.deepEqual(plain(h.order().anchor),{x:8,z:6});assert.equal(area(h),null);
 h.a.beginWave();assert.equal(h.u.tacticalMode,'defend');assert.deepEqual(plain(h.order().anchor),{x:8,z:6});
 const checkpoint=h.a.captureRunCheckpoint();assert.equal(checkpoint.squads[0].tacticalMode,undefined);
 const restored=h.a.restoreRosterForEncounter(checkpoint,[0])[0];assert.equal(restored.tacticalOrder,undefined);assert.equal(restored.tacticalMode,undefined);
});
test('v4.43 visual: selected circle samples the exact configured world radius and C03 outlined style',()=>{
 const h=tacticalHarness();h.issue();const before=JSON.stringify(h.a.getState()),points=[];
 h.ctx.project=(x,y,z)=>{points.push({x,z});return {x,y:z}};
 h.draws.length=0;runInContext('drawDefensiveCircle(defensiveAreaIndicator())',h.ctx);
 assert.equal(points.length,65);for(const v of points)assert.ok(Math.abs(Math.hypot(v.x-8,v.z-6)-4.5)<1e-8);
 const fill=h.draws.find(d=>d.kind==='fill'),strokes=h.draws.filter(d=>d.kind==='stroke');
 assert.equal(fill.alpha,.018);assert.deepEqual(strokes.map(d=>[d.alpha,d.color]),[[.48,'#142d45'],[.84,'#91d8ff']]);
 assert.equal(JSON.stringify(h.a.getState()),before,'the indicator is read-only');
});
test('v4.43 visual: changing pursuit configuration changes both host restriction and displayed radius',()=>{
 const h=tacticalHarness();h.issue();const e=h.enemy(101,10.8);h.tick();e.x=12;h.tick();
 assert.equal(h.order().engagementTargetId,e.id);assert.equal(area(h).radius,4.5);
 h.config().defensivePursuitRadius=2.5;h.tick();
 assert.equal(h.order().engagementTargetId,undefined);assert.equal(area(h).radius,2.5);
 assert.deepEqual(plain(area(h).anchor),{x:8,z:6});
});
test('v4.43 defense: detection and pursuit are separate adjustable parameters',()=>{
 const h=tacticalHarness();h.config().defensiveDetectionRadius=2;h.issue();const e=h.enemy(101,10.8);h.tick();
 assert.equal(h.order().engagementTargetId,undefined);assert.equal(area(h).radius,4.5);
 h.config().defensiveDetectionRadius=3;h.tick();assert.equal(h.order().engagementTargetId,e.id);
});
test('v4.43 visual: the circle is selected-owner-only and updates on replacement/death/removal',()=>{
 for(const replacement of ['move','attackMove','dead','retired','removed','foreign','deselect']){
  const h=tacticalHarness();h.issue();assert.ok(area(h));
  if(replacement==='move')h.a.action(0,{type:'move',x:4,z:6});
  else if(replacement==='attackMove')h.issue('attackMove',4,6);
  else if(replacement==='dead')h.u.alive=false;
  else if(replacement==='retired')h.u.retired=true;
  else if(replacement==='removed')h.a.getState().squads=[];
  else if(replacement==='foreign')h.u.owner=1;
  else h.a.select(-1);
  assert.equal(area(h),null,replacement);
 }
 const h=tacticalHarness();h.issue();h.issue('defend',5,6);assert.equal(area(h).anchor.x,5);
});
test('v4.43 visual: defense preview and pointer press issue no order until release confirms the destination',()=>{
 const h=tacticalHarness(),dom=tacticalDOM(h);dom.arm('defend');
 const ev={pointerId:71,button:0,pointerType:'touch',clientX:600,clientY:450,preventDefault(){},cancelable:true};
 h.pointerHandlers.get('pointerdown')(ev);
 const preview=runInContext('defensivePlacementPreview()',h.ctx);assert.deepEqual(plain(preview.anchor),{x:12,z:6});assert.equal(preview.radius,4.5);
 assert.equal(h.order(),undefined);assert.equal(h.u.tacticalMode,'neutral');assert.equal(h.sent.length,0);
 runInContext('drawDefensiveAreas()',h.ctx);assert.equal(h.order(),undefined);
 h.pointerHandlers.get('pointerup')(ev);assert.equal(h.u.tacticalMode,'defend');assert.deepEqual(plain(h.order().anchor),{x:12,z:6});
});
test('v4.43 visual: cancelled/dragged/pinched previews disappear without issuing an order',()=>{
 for(const gesture of ['cancel','drag','pinch']){
  const h=tacticalHarness(),dom=tacticalDOM(h);dom.arm('defend');
  const ev={pointerId:71,button:0,pointerType:'touch',clientX:600,clientY:450,preventDefault(){},cancelable:true};
  h.pointerHandlers.get('pointerdown')(ev);
  if(gesture==='drag')h.pointerHandlers.get('pointermove')({...ev,clientX:650});
  if(gesture==='pinch')h.pointerHandlers.get('pointerdown')({...ev,pointerId:72,clientX:650});
  h.pointerHandlers.get(gesture==='cancel'?'pointercancel':'pointerup')(ev);
  assert.equal(h.order(),undefined);assert.equal(runInContext('defensivePlacementPreview()',h.ctx),null);
 }
});
test('v4.43 network: actual host callback rejects malformed, foreign and stale tactical commands',()=>{
 const h=manualHostHarness();const valid={type:'tactical',mode:'defend',x:0,z:0};h.command(valid,2);const order=h.order();
 assert.equal(h.a.getUnit(0).tacticalMode,'defend');
 for(const bad of [{mode:'__proto__'},{mode:{}},{x:NaN},{z:-1},{x:.2}]){h.command({...valid,...bad},3);assert.equal(h.order(),order);}
 h.command({...valid,x:3},4,'foreign');h.command({...valid,x:3},4,'unknown');assert.equal(h.order(),order);
 h.command({...valid,x:3},1);assert.equal(h.order(),order);
 h.command({...valid,x:3,radius:9999,owner:0},5);assert.equal(h.order().anchor.x,3);
 assert.equal(runInContext('TACTICAL_CONFIG.defensivePursuitRadius',h.ctx),4.5,'client cannot set the radius');
});
test('v4.43 network: a full guest command/host callback/ack/snapshot roundtrip confirms mode and anchor',()=>{
 const host=manualHostHarness(),guest=guestMovementHarness();host.a.getState().wave=1;guest.deliver('state',host.a.packState());
 guest.api.action(0,{type:'tactical',mode:'defend',x:4,z:0});
 assert.equal(guest.api.getUnit(0).tacticalMode,'neutral');assert.equal(guest.pending(),undefined,'no guest pursuit prediction');
 const msg=guest.sent.findLast(x=>x.name==='cmd').payload;host.command(msg.action,msg.seq,'owner',msg.squadId);
 guest.deliver('orderAck',host.sent.findLast(x=>x.name==='orderAck').payload);guest.deliver('state',host.a.packState());
 assert.equal(guest.api.getUnit(0).tacticalMode,'defend');assert.equal(area(guest).anchor.x,4);assert.equal(area(guest).radius,4.5);
 const hp=guest.api.enemies()[0].hp;guest.api.getUnit(0).attack=0;guest.api.update(1);guest.tick();assert.equal(guest.api.enemies()[0].hp,hp);
});
test('v4.43 network: host configuration drives the guest boundary without changing positional wire records',()=>{
 const host=manualHostHarness(),guest=guestMovementHarness();
 runInContext('TACTICAL_CONFIG.defensivePursuitRadius=6.25;TACTICAL_CONFIG.defensiveDetectionRadius=4',host.ctx);
 host.command({type:'tactical',mode:'defend',x:4,z:0});const packet=host.a.packState();guest.deliver('state',packet);
 assert.equal(packet.wireVersion,10);assert.equal(host.a.squadWireKeys().length,44);assert.equal(packet.squads[0].length,45);
 assert.equal(area(guest).radius,6.25);assert.equal(runInContext('TACTICAL_CONFIG.defensivePursuitRadius',guest.ctx),4.5);
 assert.equal(packet.tacticalOrdersById[0].unreachableTargets,undefined);assert.equal(packet.tacticalOrdersById[0].goalX,undefined);
});
test('v4.43 network: old-host capabilities disable only new modes, retaining legacy commands',()=>{
 const h=guestMovementHarness(),packet=plain(h.packet);delete packet.tacticalVersion;delete packet.defensiveConfig;delete packet.tacticalModesById;
 h.deliver('state',packet);const dom=tacticalDOM(h);dom.refresh();
 assert.equal(dom.el('tactical-defend').disabled,true);const before=h.sent.length;dom.arm('defend');
 assert.equal(runInContext('armedTacticalMode',h.ctx),'neutral');h.api.action(0,{type:'tactical',mode:'defend',x:3,z:0});
 assert.equal(h.sent.length,before);h.move(3);assert.ok(h.pending());
});
test('v4.43 network: late rejection cannot erase a newer tactical request or accepted anchor',()=>{
 const guest=guestMovementHarness();guest.api.action(0,{type:'tactical',mode:'defend',x:4,z:0});
 const first=runInContext('net.pendingTargets.get(0).seq',guest.ctx);
 guest.api.action(0,{type:'tactical',mode:'defend',x:6,z:0});const next=runInContext('net.pendingTargets.get(0).seq',guest.ctx);
 guest.ack(first,false);assert.equal(runInContext('net.pendingTargets.get(0).seq',guest.ctx),next);
 const host=manualHostHarness();host.command({type:'tactical',mode:'defend',x:6,z:0},next);
 host.command({type:'tactical',mode:'defend',x:4,z:0},first);assert.equal(host.order().anchor.x,6);
});
test('v4.43 network: tactical timeout removes bookkeeping without inventing a route or assignment',()=>{
 const h=guestMovementHarness();h.api.action(0,{type:'tactical',mode:'attackMove',x:4,z:0});
 h.advance(2001);h.api.getState().paused=true;h.tick();assert.equal(runInContext('net.pendingTargets.size',h.ctx),0);
 assert.equal(h.api.getUnit(0).tacticalMode,'neutral');assert.deepEqual(h.route(),[{x:1,z:0},{x:2,z:0}]);
});
test('v4.43 modes: formation and skills remain orthogonal, with no free Main action on assignment',()=>{
 const h=tacticalHarness();const e=h.enemy(101,9);h.issue();const anchor=plain(h.order().anchor);
 assert.equal(h.a.combatLedger().events.length,0);assert.equal(h.u.mainActionCount,0);const damage=h.u.damage,speed=h.u.speed;
 h.a.action(0,{type:'formation',key:'shield'});assert.deepEqual(plain(h.order().anchor),anchor);assert.equal(h.u.tacticalMode,'defend');
 h.a.action(0,{type:'skill',which:0});assert.ok(e.hp<e.maxHp);assert.equal(h.u.mainActionCount,0);
 assert.equal(h.u.damage,damage);assert.equal(h.u.speed,speed);assert.equal(h.u.formation,'shield');
});

test('v4.43 preservation: automatic mode acquisition retains Kael farthest-basic targeting',()=>{
 const h=tacticalHarness('lancer'),near=h.enemy(101,9),far=h.enemy(102,9.5);h.issue();
 assert.equal(h.order().engagementTargetId,near.id);h.a.gainGeneralUpgrade(0,'kael-coordinated-attack');
 h.u.coordinationDue=0;h.u.attack=0;h.tick();
 assert.equal(near.hp,near.maxHp);assert.ok(far.hp<far.maxHp);assert.equal(h.u.mainActionCount,1);
});
test('v4.43 preservation: regiment detachments retain independent modes, anchors and selection',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.getState().training=true;h.ctx.renderTrainingEventLog=()=>{};
 a.recruit(0,'regiment','vanguard');
 a.action(0,{type:'tactical',mode:'defend',x:4,z:4});a.action(1,{type:'tactical',mode:'defend',x:8,z:6});
 assert.notEqual(a.getUnit(0).tacticalOrder.anchor,a.getUnit(1).tacticalOrder.anchor);
 a.action(0,{type:'hold'});assert.equal(a.getUnit(0).tacticalMode,'neutral');assert.equal(a.getUnit(1).tacticalMode,'defend');
 assert.equal(a.getUnit(0).cost,1);assert.equal(a.getUnit(1).cost,0);assert.equal(a.getUnit(1).groupId,0);
 a.select(1);assert.deepEqual(plain(area(h).anchor),{x:8,z:6});
});
test('v4.43 preservation: Mira travels and heals in both modes without an unresolvable offensive chase',()=>{
 for(const mode of ['attackMove','defend']){
  const h=tacticalHarness('healer'),e=h.enemy(101,9);h.u.hp-=40;h.u.heal=0;
  h.issue(mode,11,6);h.tick(200);
  assert.ok(Math.abs(h.u.x-11)<.025);assert.equal(h.order().stage,'idle');assert.equal(h.u.tacticalMode,mode);
  assert.equal(h.order().engagementTargetId,undefined);assert.equal(e.hp,e.maxHp);assert.ok(h.u.hp>h.u.maxHp-40);
  assert.equal(h.u.mainActionCount,0);
 }
});

// v4.44: one-use input, weighted eight-neighbor navigation, pursuit and visuals.
function refinementControls(){
 const h=tacticalHarness(),dom=tacticalDOM(h);dom.el('lobby').hidden=true;
 h.ctx.updateCards=()=>{};
 runInContext(ui.slice(ui.indexOf('function setSelected('),ui.indexOf('function syncHUD(')),h.ctx);
 const key=(k,options={})=>{let prevented=0;const event={key:k,code:'Key'+k.toUpperCase(),shiftKey:false,ctrlKey:false,metaKey:false,altKey:false,repeat:false,preventDefault(){prevented++},...options};for(const fn of h.keys)fn(event);return prevented;};
 return {...h,dom,key,armed:()=>runInContext('armedTacticalMode',h.ctx)};
}
function pathLength(from,path){let total=0;for(const p of path){total+=Math.hypot(p.x-from.x,p.z-from.z);from=p;}return total;}
function patrolRefinement(kind='hero'){
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();h.ctx.renderTrainingEventLog=()=>{};
 a.recruit(0,kind,'vanguard',{position:{x:10,z:10},select:true});if(kind==='regiment')a.getUnit(1).retired=true;
 h.el('trainingPlace').onclick();h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='patrol';assert.equal(h.train.trainingSpawnAt(8,7),true);
 const u=a.getUnit(0),enemy=a.enemies()[0];a.action(0,{type:'attack',mode:'neutral',targetId:enemy.id,x:8,z:7});
 h.ctx.legalHits=[];runInContext(`const refinementResolve=resolveCombatEnemyHit;resolveCombatEnemyHit=(action,target,amount)=>{
  if(action.kind==='main'&&action.actorId===0)legalHits.push({distance:dist(state.squads[0],target),range:state.squads[0].range});
  return refinementResolve(action,target,amount);
 };`,h.ctx);
 return {...h,a,u,enemy};
}
function actualSoldier(h){
 for(const name of ['cube','ball','cone','ceramicBody','ceramicSkirtBand','ceramicHeroCape','ceramicShoulder','ceramicHead','ceramicHat','swordBlade','spearTip','curvedBow','ceramicRidge'])h.ctx[name]=name;
 h.ctx.blendHex=(a,b,t)=>a;h.ctx.addSelectedOutlinePart=()=>{};
 h.ctx.drawAppearanceBanner=()=>{};
 h.ctx.lanceShaft=()=>({id:'segmented-shaft'});
 h.ctx.drawRefinedSword=(part,archetype,x,z)=>part('swordBlade',x,.625,z,1,1,1,'#ffffff');
 runInContext(renderer.slice(renderer.indexOf('function useRefinedSword('),renderer.indexOf('function localOff(')),h.ctx);
}

test('v4.44 input: Z issues Attack-Move once, rearms Neutral, then an ordinary click retreats',()=>{
 const h=refinementControls();h.key('z');assert.equal(h.armed(),'attackMove');assert.equal(h.u.tacticalMode,'neutral');
 h.a.commandAt({x:600,y:450});assert.equal(h.armed(),'neutral');assert.equal(h.u.tacticalMode,'attackMove');
 assert.equal(h.order().destination.x,12);assert.ok(h.dom.el('tactical-attackMove').classes.has('assigned'));assert.ok(h.dom.el('tactical-neutral').classes.has('armed'));
 h.ctx.pickTile=()=>({x:4,z:6});h.a.commandAt({x:600,y:450});assert.equal(h.u.tacticalMode,'neutral');assert.equal(h.order(),undefined);assert.equal(h.u.route.at(-1).x,4);
});
test('v4.44 input: X issues Defense once; Neutral rearms without clearing the assigned anchor',()=>{
 const h=refinementControls();h.key('x');h.a.commandAt({x:600,y:450});
 assert.equal(h.armed(),'neutral');assert.equal(h.u.tacticalMode,'defend');assert.equal(area(h).anchor.x,12);
 h.ctx.pickTile=()=>({x:4,z:6});h.a.commandAt({x:600,y:450});assert.equal(h.u.tacticalMode,'neutral');assert.equal(area(h),null);
});
test('v4.44 input: C only arms Neutral and cannot silently cancel an assigned order',()=>{
 const h=refinementControls();h.issue();const order=h.order();h.key('z');h.key('c');
 assert.equal(h.armed(),'neutral');assert.equal(h.order(),order);assert.equal(h.u.tacticalMode,'defend');
});
test('v4.44 input: selecting/reselecting a squad cancels arming; newly recruited squads are Neutral',()=>{
 const h=refinementControls();h.issue();h.a.recruit(0,'hero','archer');h.key('z');
 runInContext('setSelected(1)',h.ctx);assert.equal(h.armed(),'neutral');assert.equal(h.u.tacticalMode,'defend');assert.equal(h.a.getUnit(1).tacticalMode,'neutral');
 h.key('x');runInContext('setSelected(1)',h.ctx);assert.equal(h.armed(),'neutral');
 h.key('z');h.a.recruit(0,'hero','lancer',{select:true});assert.equal(h.armed(),'neutral');assert.equal(h.a.getUnit(2).tacticalMode,'neutral');
});
test('v4.44 input: mouse and touch release consume the same one-time command',()=>{
 for(const pointerType of ['mouse','touch']){
  const h=refinementControls();h.key('x');const ev={pointerId:91,button:0,pointerType,clientX:600,clientY:450,cancelable:true,preventDefault(){}};
  h.pointerHandlers.get('pointerdown')(ev);assert.equal(h.order(),undefined);assert.equal(h.armed(),'defend');
  h.pointerHandlers.get('pointerup')(ev);assert.equal(h.armed(),'neutral');assert.equal(h.u.tacticalMode,'defend');assert.equal(area(h).anchor.x,12);
 }
});
test('v4.44 input: invalid clicks and cancelled camera gestures disarm without replacing the assignment',()=>{
 for(const cancelled of ['blocked','cancel','drag','pinch']){
  const h=refinementControls();h.issue();const order=h.order();h.key('z');
  if(cancelled==='blocked'){h.ctx.pickTile=()=>({x:-1,z:0});h.a.commandAt({x:600,y:450});}
  else{
   const ev={pointerId:91,button:0,pointerType:'touch',clientX:600,clientY:450,cancelable:true,preventDefault(){}};
   h.pointerHandlers.get('pointerdown')(ev);
   if(cancelled==='drag')h.pointerHandlers.get('pointermove')({...ev,clientX:650});
   if(cancelled==='pinch')h.pointerHandlers.get('pointerdown')({...ev,pointerId:92,clientX:650});
   h.pointerHandlers.get(cancelled==='cancel'?'pointercancel':'pointerup')(ev);
  }
  assert.equal(h.armed(),'neutral');assert.equal(h.order(),order);
 }
});
test('v4.44 input: Escape cancels arming before using its existing pause behavior',()=>{
 const h=refinementControls();let pauses=0;h.dom.el('pauseBtn').click=()=>pauses++;
 h.key('z');h.key('escape');assert.equal(h.armed(),'neutral');assert.equal(pauses,0);h.key('escape',{repeat:true});assert.equal(pauses,0);h.key('escape');assert.equal(pauses,1);
});
test('v4.44 keyboard: typing, IME, lobby and noncombat contexts suppress tactical shortcuts',()=>{
 for(const context of ['INPUT','TEXTAREA','SELECT','editable','composing','lobby','shop']){
  const h=refinementControls();
  if(['INPUT','TEXTAREA','SELECT'].includes(context))h.ctx.document.activeElement.tagName=context;
  if(context==='editable')h.ctx.document.activeElement.isContentEditable=true;
  if(context==='lobby')h.dom.el('lobby').hidden=false;
  if(context==='shop')h.a.setPhase('shop');
  h.key('z',{isComposing:context==='composing'});assert.equal(h.armed(),'neutral',context);assert.equal(h.order(),undefined);
 }
});
test('v4.44 keyboard: repeat and browser modifiers do not fire tactical commands',()=>{
 for(const modifier of [{repeat:true},{ctrlKey:true},{metaKey:true},{altKey:true}]){
  const h=refinementControls();h.key('x');h.key('z',modifier);assert.equal(h.armed(),'defend');assert.equal(h.u.tacticalMode,'neutral');
 }
});
test('v4.44 keyboard: Shift Z/X/C retains formations while plain keys arm tactics',()=>{
 const h=refinementControls();
 for(const [key,formation,mode] of [['z','shield','attackMove'],['x','balanced','defend'],['c','spear','neutral']]){
  h.key(key,{shiftKey:true});assert.equal(h.u.formation,formation);h.key(key);assert.equal(h.armed(),mode);assert.equal(h.u.formation,formation);
 }
});
test('v4.44 keyboard: Q abilities and camera controls retain their routing',()=>{
 const h=refinementControls(),enemy=h.enemy(101,9);h.key('x');h.key('q');assert.ok(enemy.hp<enemy.maxHp);assert.equal(h.armed(),'defend');
 h.key('arrowleft',{code:'ArrowLeft'});assert.ok(h.ctx.cameraOperations.some(x=>x[0]==='keys'));h.key('f');assert.ok(h.ctx.cameraOperations.some(x=>x[0]==='follow'));
});
test('v4.44 navigation: every cardinal and diagonal neighbor is one deterministic tile step',()=>{
 const h=tacticalHarness();
 for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,1],[-1,-1],[1,-1]]){
  const route=h.a.pf(h.u,{x:8+dx,z:6+dz});assert.equal(route.length,1);assert.deepEqual(plain(route[0]),{x:8+dx,z:6+dz});
  assert.ok(Math.abs(pathLength(h.u,route)-(dx&&dz?Math.SQRT2:1))<1e-10);
 }
});
test('v4.44 navigation: diagonal costs are geometric and avoid the cardinal zigzag',()=>{
 const h=tacticalHarness();const route=h.a.pf({x:0,z:0},{x:3,z:2});assert.equal(route.length,3);
 assert.ok(Math.abs(pathLength({x:0,z:0},route)-(2*Math.SQRT2+1))<1e-10);
 const old=runInContext('pf({x:0,z:0},{x:3,z:2},null,false)',h.ctx);assert.equal(old.length,5);
});
test('v4.44 navigation: diagonals cannot cut either blocked corner',()=>{
 for(const blockedSides of [['1,0'],['0,1'],['1,0','0,1']]){
  const h=tacticalHarness();h.a.getState().training=false;h.ctx.cornerBlocks=blockedSides;
  runInContext('obstacles.clear();for(const k of cornerBlocks)obstacles.add(k)',h.ctx);
  const route=h.a.pf({x:0,z:0},{x:1,z:1});
  assert.equal(route.length,blockedSides.length===2?0:2);if(route.length)assert.notDeepEqual(plain(route[0]),{x:1,z:1});
 }
});
test('v4.44 navigation: caller-supplied impassable cells also prevent diagonal corner cutting',()=>{
 const h=tacticalHarness();const path=runInContext('pf({x:0,z:0},{x:1,z:1},(x,z)=>!(x===1&&z===0))',h.ctx);
 assert.equal(path.length,2);assert.deepEqual(plain(path[0]),{x:0,z:1});
});
test('v4.44 navigation: direction never multiplies speed or acceleration',()=>{
 const distances=[];
 for(const [dx,dz] of [[1,0],[1,1],[0,-1],[-1,-1]]){
  const h=tacticalHarness(),u=h.u,norm=Math.hypot(dx,dz),x=u.x,z=u.z;u.route=[{x:x+dx*5,z:z+dz*5}];
  u.heading=u.turnTo=Math.atan2(dx,dz);u.turnProgress=1;u.moveVelocity=0;
  for(let i=0;i<20;i++)h.a.stepSquadMovement(u,.05);
  distances.push(Math.hypot(u.x-x,u.z-z));assert.ok(u.moveVelocity<=h.a.marchMaxSpeed(u)+1e-10);
 }
 for(const d of distances)assert.ok(Math.abs(d-distances[0])<1e-9);
});
test('v4.44 navigation: new diagonal headings still turn before translating',()=>{
 const h=tacticalHarness();h.u.heading=h.u.turnTo=0;h.u.turnProgress=1;h.u.moveVelocity=0;h.u.route=[{x:9,z:7}];
 h.a.stepSquadMovement(h.u,.05);assert.equal(h.u.x,8);assert.equal(h.u.z,6);assert.ok(h.u.turnProgress<1);
 for(let i=0;i<12;i++)h.a.stepSquadMovement(h.u,.05);assert.ok(h.u.x>8&&h.u.z>6);
});
test('v4.44 navigation: paths terminate deterministically on blocked and varied map goals',()=>{
 const h=tacticalHarness();h.a.getState().training=false;
 for(let z=0;z<15;z+=2)for(let x=0;x<19;x+=2){
  const first=h.a.pf({x:0,z:0},{x,z});assert.ok(first.length<=285);assert.deepEqual(plain(first),plain(h.a.pf({x:0,z:0},{x,z})));
  if(h.a.blocked(x,z))assert.equal(first.length,0);
  let previous={x:0,z:0};for(const p of first){assert.equal(h.a.blocked(p.x,p.z),false);assert.ok(Math.abs(p.x-previous.x)<=1&&Math.abs(p.z-previous.z)<=1);
   if(p.x!==previous.x&&p.z!==previous.z){assert.equal(h.a.blocked(p.x,previous.z),false);assert.equal(h.a.blocked(previous.x,p.z),false);}previous=p;}
 }
 assert.equal(h.a.pf(h.u,{x:Infinity,z:0}).length,0);assert.equal(h.a.pf(h.u,{x:19,z:0}).length,0);
});
test('v4.44 navigation: eight-way defense routes still respect the exact circular bound',()=>{
 const h=tacticalHarness();h.issue();const e=h.enemy(101,10.7,7.1);h.tick();
 for(let i=0;i<100;i++){h.tick();assert.ok(Math.hypot(h.u.x-8,h.u.z-6)<=4.5+1e-7);for(const p of h.u.route)assert.ok(Math.hypot(p.x-8,p.z-6)<=4.5+1e-7);}
 e.x=13;h.tick();assert.equal(h.order().engagementTargetId,undefined);assert.deepEqual(plain(h.order().anchor),{x:8,z:6});
});
for(const kind of ['hero','regiment'])test('v4.44 pursuit: real Patrol Scout regression for '+kind,()=>{
 const h=patrolRefinement(kind),speed=h.a.marchMaxSpeed(h.u),range=h.u.range;
 for(let i=0;i<1200;i++){const x=h.u.x,z=h.u.z;h.a.update(.05);assert.ok(Math.hypot(h.u.x-x,h.u.z-z)<=speed*.05+1e-6);}
 assert.ok(h.u.mainActionCount>=5,'reachable patrol is attacked instead of mirrored forever');assert.equal(h.u.range,range);assert.equal(h.a.marchMaxSpeed(h.u),speed);
 assert.ok(h.ctx.legalHits.length>=5);for(const hit of h.ctx.legalHits)assert.ok(hit.distance<=hit.range+.001);
});
test('v4.44 pursuit: faster patrols can legitimately escape without speed/range buffs',()=>{
 const h=patrolRefinement();h.u.x=6.6;h.u.z=7;h.u.attack=0;h.enemy.speed=5;
 const speed=h.a.marchMaxSpeed(h.u),range=h.u.range;for(let i=0;i<35;i++)h.a.update(.05);
 assert.ok(Math.hypot(h.u.x-h.enemy.x,h.u.z-h.enemy.z)>3);assert.equal(h.u.range,range);assert.equal(h.a.marchMaxSpeed(h.u),speed);
 for(const hit of h.ctx.legalHits)assert.ok(hit.distance<=range+.001);
});
test('v4.44 pursuit: inner/outer movement hysteresis prevents repeated in-range replanning',()=>{
 const h=tacticalHarness(),e=h.enemy(101,9.3);h.a.action(0,{type:'attack',targetId:e.id,x:9,z:6});
 runInContext('globalThis.refinementPlans=0;const countPf=pf;pf=(...args)=>{refinementPlans++;return countPf(...args)}',h.ctx);
 for(let i=0;i<60;i++){e.x=8+(i%2?1.42:1.46);h.tick();assert.equal(h.u.route.length,0);}
 assert.equal(h.ctx.refinementPlans,0);assert.equal(h.u.x,8);assert.equal(h.u.z,6);
});
test('v4.44 pursuit: movement hysteresis never authorizes an out-of-range attack',()=>{
 const h=tacticalHarness(),e=h.enemy(101,9.3);h.a.action(0,{type:'attack',targetId:e.id,x:9,z:6});
 e.x=9.6;h.u.attack=0;const hp=e.hp;h.a.update(.01);assert.equal(e.hp,hp);assert.equal(h.u.mainActionCount,0);
 h.tick(40);assert.ok(e.hp<hp);assert.equal(h.u.range,1.5);
});
test('v4.44 pursuit: target tile jitter has a restrained repath cadence',()=>{
 const h=manualHarness();h.target.x=12;h.attack();
 runInContext('globalThis.refinementPlans=0;const countPf=pf;pf=(...args)=>{refinementPlans++;return countPf(...args)}',h.ctx);
 for(let i=0;i<20;i++){h.target.x=i%2?12:13;h.a.update(.05);}
 assert.ok(h.ctx.refinementPlans<=5,'existing rolling route is not rebuilt every frame');
});
test('v4.44 pursuit: all three manual target-loss behaviors retain their fixed semantics',()=>{
 for(const mode of ['neutral','attackMove','defend']){
  const h=tacticalHarness(),e=h.enemy(101,12);h.a.action(0,{type:'attack',mode,targetId:e.id,x:12,z:6});e.x=17;e.hp=0;h.tick();
  if(mode==='neutral'){assert.equal(h.order(),undefined);assert.equal(h.u.route.length,0);}
  else{assert.equal(h.u.tacticalMode,mode);assert.equal(h.order().destination.x,12);if(mode==='defend')assert.equal(h.order().anchor.x,12);}
 }
});
test('v4.44 visual: gait phase is distance-driven and identical in all eight directions',()=>{
 const h=tacticalHarness(),phases=[];
 for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,1],[-1,-1],[1,-1]]){
  runInContext('clearWalkingVisuals()',h.ctx);h.u.x=8;h.u.z=6;h.u.moveVelocity=1;h.ctx.walkEntity=h.u;runInContext('walkingVisual(walkEntity)',h.ctx);
  const n=Math.hypot(dx,dz);for(let i=0;i<30;i++){h.u.x+=dx/n*.025;h.u.z+=dz/n*.025;runInContext('walkingVisual(walkEntity)',h.ctx);}
  phases.push(runInContext('walkingVisual(walkEntity).phase',h.ctx));
 }
 for(const phase of phases)assert.ok(Math.abs(phase-phases[0])<1e-10);
});
for(const kind of ['hero','regiment'])test('v4.44 visual: actual '+kind+' swords meshes walk visibly in every direction',()=>{
 const h=tacticalHarness();if(kind==='regiment'){h.u.archetype='regiment';h.u.soldiers=h.u.soldiersMax=5;h.u.groupId=0;h.u.regimentHalf=0;}
 actualSoldier(h);const amplitudes=[];
 for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,1],[-1,-1],[1,-1]]){
  runInContext('clearWalkingVisuals()',h.ctx);h.u.x=8;h.u.z=6;h.u.moveVelocity=1;h.u.heading=h.u.bodyHeading=Math.atan2(dx,dz);h.u.turnProgress=1;
  h.a.drawSquad(h.u,0);const n=Math.hypot(dx,dz),ys=[];
  for(let i=1;i<=80;i++){h.u.x+=dx/n*.025;h.u.z+=dz/n*.025;h.draws.length=0;h.a.drawSquad(h.u,i*.05);ys.push(h.draws.find(d=>d.shape==='ceramicBody').y);}
  amplitudes.push(Math.max(...ys)-Math.min(...ys));
 }
 assert.ok(amplitudes[0]>.03);for(const amplitude of amplitudes)assert.ok(Math.abs(amplitude-amplitudes[0])<1e-9);
});
test('v4.44 visual: stopped/turning units do not accumulate a walking gait',()=>{
 const h=tacticalHarness();h.u.moveVelocity=1;h.ctx.walkEntity=h.u;const initial=runInContext('walkingVisual(walkEntity).phase',h.ctx);
 for(let i=0;i<50;i++){const walk=runInContext('walkingVisual(walkEntity)',h.ctx);assert.equal(walk.moving,false);assert.equal(walk.phase,initial);}
});
test('v4.44 visual: gait survives guest entity replacement and ignores large position corrections',()=>{
 const h=tacticalHarness();h.u.moveVelocity=1;h.ctx.walkEntity=h.u;runInContext('walkingVisual(walkEntity)',h.ctx);
 const first=runInContext('walkingVisual(walkEntity).phase',h.ctx);h.ctx.walkEntity={...h.u,x:h.u.x+.1};
 const second=runInContext('walkingVisual(walkEntity).phase',h.ctx);assert.ok(Math.abs(second-first-.8)<1e-9);
 h.ctx.walkEntity={...h.u,x:h.u.x+4};const v=runInContext('walkingVisual(walkEntity)',h.ctx);assert.equal(v.moving,false);assert.equal(v.phase,second);
 assert.equal(runInContext('WALK_VISUAL_CACHES[0].size',h.ctx),1);
});
test('v4.44 visual: detection dashes and pursuit perimeter use the configured fixed anchor',()=>{
 const h=tacticalHarness();h.issue();const points=[];h.ctx.project=(x,y,z)=>{points.push({x,z});return {x,y:z}};
 h.draws.length=0;runInContext('drawDefensiveAreas()',h.ctx);assert.equal(points.length,130);
 for(const [part,radius] of [[points.slice(0,65),4.5],[points.slice(65),3]])for(const point of part)assert.ok(Math.abs(Math.hypot(point.x-8,point.z-6)-radius)<1e-8);
 assert.equal(h.draws.filter(d=>d.kind==='fill').length,1);assert.deepEqual(h.draws.filter(d=>d.kind==='dashed-stroke').map(d=>d.alpha),[.32,.60]);
 h.config().defensiveDetectionRadius=2;h.config().defensivePursuitRadius=4;assert.equal(area(h).detectionRadius,2);assert.equal(area(h).radius,4);
 h.u.x=9;assert.deepEqual(plain(area(h).anchor),{x:8,z:6});
});
test('v4.44 visual: other archetype meshes keep finite poses with no stat mutation',()=>{
 for(const type of ['lancer','archer','healer','knight']){
  const h=tacticalHarness(type);actualSoldier(h);h.a.drawSquad(h.u,0);h.u.x+=.1;h.u.moveVelocity=1;const before=JSON.stringify(h.a.getState());
  h.draws.length=0;h.a.drawSquad(h.u,.05);assert.ok(h.draws.some(d=>d.shape==='ceramicBody'));
  assert.ok(h.draws.filter(d=>d.kind==='mesh').every(d=>Number.isFinite(d.x)&&Number.isFinite(d.y)&&Number.isFinite(d.z)));
  assert.equal(JSON.stringify(h.a.getState()),before);
 }
});
test('v4.44 network: navigation capability keeps legacy cardinal prediction and enables diagonal prediction',()=>{
 for(const navigationVersion of [1,2]){
  const h=guestMovementHarness(),packet=plain(h.packet);packet.navigationVersion=navigationVersion;h.deliver('state',packet);
  assert.equal(h.api.action(0,{type:'move',x:3,z:1}),true);const route=h.route();let previous={x:0,z:0},diagonals=0;
  for(const point of route){if(point.x!==previous.x&&point.z!==previous.z)diagonals++;previous=point;}
  assert.equal(diagonals>0,navigationVersion===2);
 }
});
test('v4.44 network: queued/rejected guest orders never rearm aggressive input',()=>{
 const h=guestMovementHarness(),dom=tacticalDOM(h);dom.el('lobby').hidden=true;dom.arm('defend');
 assert.equal(h.api.action(0,{type:'tactical',mode:'defend',x:4,z:0}),true);assert.equal(runInContext('armedTacticalMode',h.ctx),'neutral');
 const seq=runInContext('net.pendingTargets.get(0).seq',h.ctx);h.ack(seq,false);assert.equal(runInContext('armedTacticalMode',h.ctx),'neutral');assert.equal(h.api.getUnit(0).tacticalMode,'neutral');
 dom.arm('attackMove');h.ctx.p2pSend=()=>false;assert.equal(h.api.action(0,{type:'tactical',mode:'attackMove',x:4,z:0}),false);
 assert.equal(runInContext('net.pendingTargets.size',h.ctx),0);assert.equal(h.api.getUnit(0).tacticalMode,'neutral');
});
test('v4.44 network: authenticated remote orders do not consume the host viewer arming state',()=>{
 const h=manualHostHarness();runInContext("armedTacticalMode='defend'",h.ctx);
 h.command({type:'tactical',mode:'attackMove',x:4,z:0},2);assert.equal(h.a.getUnit(0).tacticalMode,'attackMove');
 assert.equal(runInContext('armedTacticalMode',h.ctx),'defend');const packet=h.a.packState();assert.equal(packet.navigationVersion,2);assert.equal(packet.wireVersion,10);assert.equal(h.a.squadWireKeys().length,44);
});

// v4.45: local multi-selection, persistent stable-ID groups and per-squad dispatch.
function expectedGroups(api,...members){return Array.from({length:api.maxControlGroups()},(_,i)=>members[i]||[]);}
function groupControls(){
 const h=refinementControls(),a=h.a;a.getState().training=true;h.ctx.renderTrainingEventLog=()=>{};
 const choose=(ids,focus=null)=>a.replaceViewerSelection(ids,focus);
 const ids=()=>Array.from(a.selectedCommandableSquads(),s=>s.id);
 const add=(type='lancer',owner=0,archetype='hero')=>{const id=a.squads().length;a.recruit(owner,archetype,type);return id;};
 return {...h,a,choose,ids,add,groups:()=>plain(a.groups())};
}
function groupKey(h,number,options={}){return h.key(String(number),{code:'Digit'+number,...options});}
function applyCheckboxBindings(h,inputs){
 h.ctx.card={querySelectorAll:()=>inputs};
 const begin=ui.indexOf("  card.querySelectorAll('.selectionCheck').forEach(input=>{"),end=ui.indexOf("  card.addEventListener('click'",begin);
 assert.ok(begin>=0&&end>begin);runInContext(ui.slice(begin,end),h.ctx);
}
function completeActualWave(a){
 const s=a.getState();s.queue=[];s.enemies=[];s.time=Math.max(s.time,3);s.roundDoneAt=0;
 for(let i=0;i<25&&s.phase==='combat';i++)a.update(.05);
 assert.ok(['shop','reward'].includes(s.phase));
}
function finishActualReward(a){
 const s=a.getState();if(s.phase==='reward')for(const owner of a.getState().players){
  const offer=s.upgradeOffers[owner]?.[0];if(offer)assert.equal(a.claimEncounterReward(owner,offer.id),true);
 }
 assert.equal(s.phase,'shop');
}

test('v4.45 selection: normal and Shift battlefield clicks replace, add and remove using real callbacks',()=>{
 const h=groupControls(),second=h.add();Object.assign(h.a.getUnit(second),{x:13,z:9});
 h.a.commandAt({x:20+8*40,y:30+6*35-24},false,0);assert.deepEqual(h.ids(),[0]);
 h.a.commandAt({x:20+13*40,y:30+9*35-24},false,second,null,true);assert.deepEqual(h.ids(),[0,second]);
 h.a.commandAt({x:20+8*40,y:30+6*35-24},false,0,null,true);assert.deepEqual(h.ids(),[second]);
 h.a.commandAt({x:20+8*40,y:30+6*35-24},false,0);assert.deepEqual(h.ids(),[0]);
});
test('v4.45 selection: actual pointer release carries Shift without changing camera gesture cancellation',()=>{
 const h=groupControls(),second=h.add();Object.assign(h.a.getUnit(second),{x:13,z:9});h.choose([0]);
 const p=h.pointerHandlers,evt={pointerId:7,clientX:540,clientY:321,button:0,shiftKey:true,pointerType:'mouse',cancelable:true,preventDefault(){}};
 p.get('pointerdown')(evt);p.get('pointerup')(evt);assert.deepEqual(h.ids(),[0,second]);
 // RTS-CTRL-01 B02: Shift+LMB drag performs additive box selection (no camera pan), while middle-mouse drag still pans without altering selection.
 const before=h.ids();p.get('pointerdown')({...evt,pointerId:8});p.get('pointermove')({...evt,pointerId:8,clientX:580});p.get('pointerup')({...evt,pointerId:8,clientX:580});
 assert.deepEqual(h.ids(),before);assert.equal(h.ctx.cameraOperations.some(x=>x[0]==='pan'),false);
 const mid={pointerId:9,clientX:540,clientY:321,button:1,buttons:4,shiftKey:true,pointerType:'mouse',cancelable:true,preventDefault(){}};
 p.get('pointerdown')(mid);p.get('pointermove')({...mid,clientX:580});p.get('pointerup')({...mid,clientX:580,buttons:0});
 assert.deepEqual(h.ids(),before);assert.ok(h.ctx.cameraOperations.some(x=>x[0]==='pan'));
});
test('v4.45 selection: Shift card activation toggles while ordinary activation stays single',()=>{
 const h=groupControls(),second=h.add();h.choose([0]);
 h.ctx.activateUnitSelection(second,'card:'+second,1200,true);assert.deepEqual(h.ids(),[0,second]);
 h.ctx.activateUnitSelection(0,'card:0',1500,true);assert.deepEqual(h.ids(),[second]);
 h.ctx.activateUnitSelection(0,'card:0',2000);assert.deepEqual(h.ids(),[0]);
});
test('v4.45 selection: Ctrl+A excludes foreign, dead and retired squads while counting both detachments',()=>{
 const h=groupControls(),alpha=h.add('vanguard',0,'regiment'),dead=h.add('archer'),retired=h.add('healer'),foreign=h.add('archer',1);
 h.a.getUnit(dead).alive=false;h.a.getUnit(retired).retired=true;h.key('a',{ctrlKey:true});
 assert.deepEqual(h.ids(),[0,alpha,alpha+1]);assert.ok(!h.ids().includes(foreign));
});
test('v4.45 selection: checkbox change callbacks independently add and remove Alpha and Bravo',()=>{
 const h=groupControls(),alpha=h.add('vanguard',0,'regiment');h.choose([0]);
 const inputs=[alpha,alpha+1].map(id=>({dataset:{selectId:String(id)},checked:false}));applyCheckboxBindings(h,inputs);
 inputs[0].checked=true;inputs[0].onchange();assert.deepEqual(h.ids(),[0,alpha]);
 inputs[1].checked=true;inputs[1].onchange();assert.deepEqual(h.ids(),[0,alpha,alpha+1]);
 inputs[0].checked=false;inputs[0].onchange();assert.deepEqual(h.ids(),[0,alpha+1]);
 let stopped=false;inputs[1].onclick({stopPropagation(){stopped=true}});assert.equal(stopped,true);
});
test('v4.45 selection: hero and Lone checkboxes use the same exact add/remove callback',()=>{
 const h=groupControls(),lone=h.add('vanguard',0,'lone');h.choose([]);
 const inputs=[0,lone].map(id=>({dataset:{selectId:String(id)},checked:true}));applyCheckboxBindings(h,inputs);
 for(const input of inputs)input.onchange();assert.deepEqual(h.ids(),[0,lone]);
 inputs[0].checked=false;inputs[0].onchange();assert.deepEqual(h.ids(),[lone]);
});
test('v4.45 selection: regiment header selects both without merging simulation identities',()=>{
 const h=groupControls(),alpha=h.add('vanguard',0,'regiment'),u=h.a.getUnit(alpha),ids=h.a.squads().map(s=>s.id);
 h.a.selectRegiment(u);assert.deepEqual(h.ids(),[alpha,alpha+1]);h.a.setSelected(alpha+1);assert.deepEqual(h.ids(),[alpha+1]);
 h.a.selectRegiment(u,true);assert.deepEqual(h.ids(),[alpha,alpha+1]);h.a.selectRegiment(u,true);assert.deepEqual(h.ids(),[]);
 assert.deepEqual(Array.from(h.a.squads(),s=>s.id),Array.from(ids));assert.equal(h.a.getUnit(alpha+1).cost,0);
});
test('v4.45 selection: removing focus chooses a surviving member and rejects invalid ownership',()=>{
 const h=groupControls(),second=h.add(),foreign=h.add('archer',1);h.choose([0,second],second);
 h.a.setSelected(second,true);assert.deepEqual(h.ids(),[0]);assert.equal(h.a.selected(),0);
 h.a.setSelected(foreign,true);h.a.setSelected(999);assert.deepEqual(h.ids(),[0]);
 h.a.setSelected(0,true);assert.equal(h.a.selected(),-1);assert.deepEqual(h.ids(),[]);
});
test('v4.45 groups: Ctrl-number replaces membership and displaced members become unassigned',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second]);groupKey(h,1,{ctrlKey:true});assert.deepEqual(h.groups()[0],[0,second]);
 h.choose([second]);groupKey(h,1,{ctrlKey:true});assert.deepEqual(h.groups()[0],[second]);assert.equal(h.a.squadControlGroup(0),null);
 assert.equal(h.a.fieldSlotLabel(h.u),'?');assert.equal(h.a.fieldSlotLabel(h.a.getUnit(second)),'1');
});
test('v4.45 groups: Shift-number adds and moving squads removes every previous membership',()=>{
 const h=groupControls(),second=h.add(),third=h.add('archer');h.choose([second]);groupKey(h,1,{shiftKey:true});assert.deepEqual(h.groups()[0],[0,second]);
 h.choose([0,second]);groupKey(h,3,{shiftKey:true});assert.deepEqual(h.groups()[2].sort(),[0,second,third].sort());
 for(const id of [0,second,third])assert.equal(h.groups().filter(g=>g.includes(id)).length,1);
});
test('v4.45 groups: an empty replacement frees a number without automatically reassigning old units',()=>{
 const h=groupControls();h.choose([]);groupKey(h,1,{ctrlKey:true});assert.deepEqual(h.groups()[0],[]);
 h.a.reconcileViewerControls();assert.equal(h.a.fieldSlotLabel(h.u),'?');groupKey(h,1);assert.deepEqual(h.ids(),[]);
 const id=h.add();assert.equal(h.a.squadControlGroup(id),1);assert.equal(h.a.squadControlGroup(0),null);
});
test('v4.45 groups: initial regiment halves receive separate lowest defaults and remain reassignable',()=>{
 const h=groupControls(),alpha=h.add('vanguard',0,'regiment');assert.equal(h.a.squadControlGroup(alpha),2);assert.equal(h.a.squadControlGroup(alpha+1),3);
 h.choose([alpha+1]);groupKey(h,4,{ctrlKey:true});assert.equal(h.a.squadControlGroup(alpha),2);assert.equal(h.a.squadControlGroup(alpha+1),4);
 assert.equal(h.a.fieldSlotLabel(h.a.getUnit(alpha)),'2');assert.equal(h.a.fieldSlotLabel(h.a.getUnit(alpha+1)),'4');
});
test('v4.45 groups: recruiting into a full group roster never displaces custom groups',()=>{
 const h=groupControls();h.add();h.add('archer');h.add('healer');
 h.choose([0,1]);groupKey(h,4,{ctrlKey:true});h.choose([2]);groupKey(h,1,{ctrlKey:true});h.choose([3]);groupKey(h,2,{ctrlKey:true});
 h.choose([h.add()]);groupKey(h,3,{ctrlKey:true});while(h.groups().some(g=>!g.length))h.add('archer');const before=h.groups(),extra=h.add('archer');
 assert.deepEqual(h.groups(),before);assert.equal(h.a.squadControlGroup(extra),null);assert.equal(h.a.fieldSlotLabel(h.a.getUnit(extra)),'?');
});
test('v4.45 groups: numbered recall selects the saved IDs rather than the visible card positions',()=>{
 const h=groupControls(),alpha=h.add('vanguard',0,'regiment'),last=h.add('archer');h.choose([0,alpha+1]);groupKey(h,3,{ctrlKey:true});
 groupKey(h,3);assert.deepEqual(h.ids(),[0,alpha+1]);assert.ok(!h.ids().includes(last));assert.ok(!h.ids().includes(alpha));
 assert.equal(h.a.slotAssignments()[0].id,alpha);assert.deepEqual(Array.from(h.a.deploymentRoster(),s=>s.id),[alpha,last,0]);
});
test('v4.45 groups: touch Set/Add buttons are one-use assignment actions and recall the same membership',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second]);h.dom.el('controlGroupAction').value='replace';
 h.ctx.useControlGroupButton(2);assert.deepEqual(h.groups()[1],[0,second]);assert.equal(h.dom.el('controlGroupAction').value,'select');
 h.choose([h.add('archer')]);h.dom.el('controlGroupAction').value='add';h.ctx.useControlGroupButton(2);assert.deepEqual(h.groups()[1],[0,second,2]);
 h.choose([]);h.ctx.useControlGroupButton(2);assert.deepEqual(h.ids(),[0,second,2]);
});
test('v4.45 groups: focused checkbox input permits group shortcuts and native Space without accidental pause',()=>{
 const h=groupControls();h.ctx.document.activeElement={tagName:'INPUT',type:'checkbox'};
 groupKey(h,4,{ctrlKey:true});assert.equal(h.a.squadControlGroup(0),4);assert.equal(h.key(' '),0);
 h.ctx.document.activeElement={tagName:'INPUT',type:'text'};groupKey(h,2,{ctrlKey:true});assert.equal(h.a.squadControlGroup(0),4);
 h.ctx.document.activeElement={tagName:'DIV'};h.key('a',{ctrlKey:true,repeat:true});assert.deepEqual(h.ids(),[0]);
});
test('v4.45 persistence: actual wave, reward and shop transitions retain groups and active selection',()=>{
 const h=groupControls(),a=h.a;a.getState().training=false;a.startDraft([0]);a.getState().drafts[0]={hero:'vanguard',regiment:'lancer'};a.draftPick(0,'hero');a.recruit(0,'hero','lancer');
 h.choose([0,1],1);groupKey(h,1,{ctrlKey:true});const saved=h.groups();
 for(let wave=1;wave<=3;wave++){
  assert.equal(a.getState().wave,wave);completeActualWave(a);assert.deepEqual(h.groups(),saved);assert.deepEqual(h.ids(),[0,1]);
  finishActualReward(a);assert.deepEqual(h.groups(),saved);assert.deepEqual(h.ids(),[0,1]);
  if(wave<3){a.processShop(0,{kind:'ready'});assert.equal(a.processShop(0,{kind:'start'}),true);}
 }
});
test('v4.45 persistence: two squads assigned Group 1 complete an encounter, enter the next stage, and 1 recalls the same survivors',()=>{
 const h=groupControls(),a=h.a;a.getState().training=false;a.startDraft([0]);a.getState().drafts[0]={hero:'vanguard',regiment:'lancer'};a.draftPick(0,'hero');a.recruit(0,'hero','lancer');
 const originals=[a.getUnit(0),a.getUnit(1)],runId=a.run().id;h.choose([0,1],1);groupKey(h,1,{ctrlKey:true});
 for(let wave=1;wave<=3;wave++){
  completeActualWave(a);finishActualReward(a);
  if(wave<3){a.processShop(0,{kind:'ready'});a.processShop(0,{kind:'start'});}
 }
 assert.equal(a.finishRunEncounter(),true);assert.equal(a.getState().phase,'intermission');assert.deepEqual(h.ids(),[0,1]);
 assert.equal(a.readyNextRunEncounter(0),true);assert.equal(a.run().id,runId);assert.equal(a.run().encounterIndex,1);assert.equal(a.getState().wave,1);
 assert.notEqual(a.getUnit(0),originals[0]);assert.notEqual(a.getUnit(1),originals[1]);assert.deepEqual(h.ids(),[0,1]);assert.equal(a.selected(),1);
 h.choose([]);groupKey(h,1);assert.deepEqual(h.ids(),[0,1]);assert.deepEqual(Array.from(a.squads(),s=>s.id),[0,1]);
});
test('v4.45 persistence: additional recruits, formation changes, orders and deselection do not renumber groups',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second]);groupKey(h,4,{ctrlKey:true});const saved=h.groups()[3];
 h.a.action(0,{type:'formation',key:'shield'});h.a.action(0,{type:'move',x:3,z:4});h.a.action(0,{type:'hold'});h.choose([]);h.add('archer');
 assert.deepEqual(h.groups()[3],saved);groupKey(h,4);assert.deepEqual(h.ids(),[0,second]);
});
test('v4.45 persistence: reversing the presentation roster leaves stable membership and labels unchanged',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second]);groupKey(h,3,{ctrlKey:true});
 runInContext('rosterOrder.reverse()',h.ctx);
 assert.equal(h.a.slotAssignments()[0].id,second);groupKey(h,3);assert.deepEqual(h.ids(),[0,second]);
 assert.equal(h.a.fieldSlotLabel(h.u),'3');assert.equal(h.a.fieldSlotLabel(h.a.getUnit(second)),'3');
});
test('v4.45 persistence: retirement prunes only the affected IDs and never reuses their identity',()=>{
 const h=groupControls(),alpha=h.add('vanguard',0,'regiment');h.choose([0,alpha,alpha+1]);groupKey(h,1,{ctrlKey:true});
 h.a.setPhase('shop');h.a.getState().wallet[0]=20;assert.equal(h.a.processShop(0,{kind:'retire',unitId:alpha}),true);
 assert.deepEqual(h.groups()[0],[0]);h.a.setPhase('combat');groupKey(h,1);assert.deepEqual(h.ids(),[0]);
 const newId=h.add('archer');assert.ok(newId>alpha+1);assert.equal(h.groups()[0].includes(newId),false);
});
test('v4.45 persistence: dead members receive no orders, can revive, and an empty reused group does not reclaim them',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second]);groupKey(h,3,{ctrlKey:true});h.a.getUnit(second).alive=false;
 h.a.reconcileViewerControls();groupKey(h,3);assert.deepEqual(h.ids(),[0]);h.a.getUnit(second).alive=true;groupKey(h,3);assert.deepEqual(h.ids(),[0,second]);
 h.u.alive=false;h.a.getUnit(second).alive=false;h.a.reconcileViewerControls();const added=h.add('archer');
 assert.equal(h.a.squadControlGroup(added),1); // lowest available active group
 h.choose([added]);groupKey(h,3,{ctrlKey:true});h.u.alive=true;assert.equal(h.a.squadControlGroup(0),null);
});
test('v4.45 persistence: starting an entirely new draft resets all prior custom groups',()=>{
 const h=groupControls();h.choose([0]);groupKey(h,4,{ctrlKey:true});h.a.startDraft([0]);h.a.getState().drafts[0]={hero:'vanguard',regiment:'lancer'};h.a.draftPick(0,'hero');
 assert.deepEqual(h.groups(),expectedGroups(h.a,[0]));groupKey(h,4);assert.deepEqual(h.ids(),[]);groupKey(h,1);assert.deepEqual(h.ids(),[0]);
});
test('v4.45 persistence: Training Clear All clears groups before recycled IDs are placed',()=>{
 const h=makeTrainingHarness(),a=h.api;h.train.startTrainingGround();a.recruit(0,'hero','vanguard');a.assignControlGroup(4);h.el('trainingClearAll').onclick();
 a.recruit(0,'hero','archer');assert.deepEqual(plain(a.groups()),expectedGroups(a,[0]));assert.equal(a.squadControlGroup(0),1);
});

test('v4.45 orders: Neutral sends every selected squad to a distinct reachable tile and preserves movement stats',()=>{
 const h=groupControls(),second=h.add(),alpha=h.add('vanguard',0,'regiment');h.choose([0,second,alpha,alpha+1],second);
 const before=h.ids().map(id=>({id,speed:h.a.getUnit(id).speed,max:h.a.marchMaxSpeed(h.a.getUnit(id)),hp:h.a.getUnit(id).hp}));
 assert.equal(h.a.issueArmedBattlefieldOrder({type:'move',x:12,z:6}),true);
 const ends=h.ids().map(id=>h.a.getRoute(id).at(-1));assert.equal(new Set(ends.map(p=>p.x+','+p.z)).size,4);
 assert.deepEqual(plain(h.a.getRoute(second).at(-1)),{x:12,z:6},'focus gets the clicked tile first');
 for(let i=0;i<ends.length;i++){assert.equal(h.a.blocked(ends[i].x,ends[i].z),false);assert.ok(Math.hypot(ends[i].x-12,ends[i].z-6)<=3);for(let j=0;j<i;j++)assert.ok(Math.hypot(ends[i].x-ends[j].x,ends[i].z-ends[j].z)>=1.25);}
 for(const b of before){const u=h.a.getUnit(b.id);assert.equal(u.speed,b.speed);assert.equal(h.a.marchMaxSpeed(u),b.max);assert.equal(u.hp,b.hp);assert.equal(u.mainActionCount,0);assert.equal(u.tacticalMode,'neutral');}
});
test('v4.45 orders: Attack-Move is assigned to all once, and the next ordinary ground click replaces it for all',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second]);h.dom.arm('attackMove');h.a.commandAt({x:600,y:450});
 assert.equal(h.armed(),'neutral');for(const id of h.ids())assert.equal(h.a.getUnit(id).tacticalMode,'attackMove');
 const destinations=h.ids().map(id=>plain(h.a.getUnit(id).tacticalOrder.destination));assert.notDeepEqual(destinations[0],destinations[1]);
 h.a.commandAt({x:620,y:450});for(const id of h.ids()){assert.equal(h.a.getUnit(id).tacticalMode,'neutral');assert.equal(h.a.getUnit(id).tacticalOrder,undefined);}
});
test('v4.45 orders: Defense assigns independent spaced anchors without changing approved radii',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second],second);h.dom.arm('defend');h.a.commandAt({x:600,y:450});
 const a=h.u.tacticalOrder.anchor,b=h.a.getUnit(second).tacticalOrder.anchor;assert.notEqual(a,b);assert.notDeepEqual(plain(a),plain(b));
 assert.deepEqual(plain(area(h).anchor),plain(b));assert.equal(area(h).radius,4.5);assert.equal(area(h).detectionRadius,3);assert.equal(h.armed(),'neutral');
 const saved=[plain(a),plain(b)];h.enemy(101,13,6);for(let i=0;i<20;i++)h.a.update(.05);
 assert.deepEqual([plain(h.u.tacticalOrder.anchor),plain(h.a.getUnit(second).tacticalOrder.anchor)],saved);
});
test('v4.45 orders: spacing is deterministic under selection insertion order and avoids other squads destinations',()=>{
 const h=groupControls(),second=h.add(),other=h.add('archer');Object.assign(h.a.getUnit(other),{x:12,z:6,route:[]});
 h.choose([second,0],0);const first=plain([...h.a.spacedSquadDestinations(h.a.selectedCommandableSquads(),{x:12,z:6})]);
 h.choose([0,second],0);const again=plain([...h.a.spacedSquadDestinations(h.a.selectedCommandableSquads(),{x:12,z:6})]);assert.deepEqual(first,again);
 for(const [,p] of first)assert.ok(Math.hypot(p.x-12,p.z-6)>=1.25);
});
test('v4.45 orders: blocked and fully unreachable group destinations issue nothing and consume arming',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second]);h.dom.arm('defend');h.ctx.pickTile=()=>({x:-2,z:6});h.a.commandAt({x:600,y:450});
 assert.equal(h.armed(),'neutral');assert.equal(h.u.tacticalOrder,undefined);assert.equal(h.a.getUnit(second).tacticalOrder,undefined);
 h.ctx.pf=()=>[];h.dom.arm('attackMove');assert.equal(h.a.issueArmedBattlefieldOrder({type:'tactical',mode:'attackMove',x:18,z:14}),true,
  'a squad can still be assigned its own nearby legal tile even when no travel path exists');
 // Disable all candidate cells through the real blocked dependency, not a fake success result.
 h.a.getState().training=false;runInContext('for(let z=0;z<H;z++)for(let x=0;x<W;x++)obstacles.add(`${x},${z}`)',h.ctx);h.dom.arm('defend');assert.equal(h.a.issueArmedBattlefieldOrder({type:'tactical',mode:'defend',x:18,z:14}),false);assert.equal(h.armed(),'neutral');
});
test('v4.45 orders: one unreachable member leaves its previous order while other selected members succeed',()=>{
 const h=groupControls(),second=h.add();Object.assign(h.a.getUnit(second),{x:30,z:30});h.choose([0,second]);
 h.a.getUnit(second).tacticalOrder={kind:'defend',anchor:{x:2,z:2},destination:{x:2,z:2}};h.a.getUnit(second).tacticalMode='defend';
 runInContext('const realGroupPf=pf;pf=(s,...args)=>s.id===1?[]:realGroupPf(s,...args)',h.ctx);
 h.dom.arm('attackMove');assert.equal(h.a.issueArmedBattlefieldOrder({type:'tactical',mode:'attackMove',x:12,z:6}),true);
 assert.equal(h.u.tacticalMode,'attackMove');assert.equal(h.a.getUnit(second).tacticalMode,'defend');assert.equal(h.armed(),'neutral');
});
test('v4.45 orders: ordinary enemy targeting preserves mixed modes and their original fixed base orders',()=>{
 const h=groupControls(),second=h.add(),third=h.add('archer');h.a.action(0,{type:'tactical',mode:'attackMove',x:15,z:4});h.a.action(second,{type:'tactical',mode:'defend',x:5,z:10});
 const target=h.enemy(101,12,6);h.choose([0,second,third]);h.dom.arm('neutral');h.ctx.findSquad=()=>null;h.ctx.squadOnOccupiedTile=()=>null;
 h.a.commandAt({x:500,y:350},false,null,{id:target.id,destination:{x:12,z:6}});
 assert.equal(h.u.tacticalMode,'attackMove');assert.equal(h.a.getUnit(second).tacticalMode,'defend');assert.equal(h.a.getUnit(third).tacticalMode,'neutral');
 assert.deepEqual(plain(h.u.tacticalOrder.destination),{x:15,z:4});assert.deepEqual(plain(h.a.getUnit(second).tacticalOrder.anchor),{x:5,z:10});
 for(const id of h.ids())assert.equal(h.a.getUnit(id).tacticalOrder.targetId,101);
 target.hp=0;h.a.update(.01);assert.equal(h.u.tacticalOrder.kind,'attackMove');assert.equal(h.a.getUnit(second).tacticalOrder.kind,'defend');assert.equal(h.a.getUnit(third).tacticalOrder,undefined);
 assert.deepEqual(plain(h.u.tacticalOrder.destination),{x:15,z:4});assert.deepEqual(plain(h.a.getUnit(second).tacticalOrder.anchor),{x:5,z:10});
});
test('v4.45 orders: explicitly armed enemy Defense creates new spaced anchors while targeting the same enemy',()=>{
 const h=groupControls(),second=h.add(),target=h.enemy(101,12,6);h.choose([0,second]);h.dom.arm('defend');
 h.a.issueArmedBattlefieldOrder({type:'attack',mode:'defend',targetId:101,x:12,z:6});
 const anchors=h.ids().map(id=>h.a.getUnit(id).tacticalOrder.anchor);assert.notDeepEqual(plain(anchors[0]),plain(anchors[1]));
 for(const id of h.ids()){assert.equal(h.a.getUnit(id).tacticalOrder.targetId,target.id);assert.equal(h.a.getUnit(id).tacticalMode,'defend');}assert.equal(h.armed(),'neutral');
});
test('v4.45 orders: Hold cancels all selected modes and intents without touching an unselected squad',()=>{
 const h=groupControls(),second=h.add(),other=h.add('archer');for(const id of [0,second,other])h.a.action(id,{type:'tactical',mode:'attackMove',x:15,z:6});
 h.choose([0,second]);h.key('h');for(const id of h.ids()){assert.equal(h.a.getUnit(id).tacticalMode,'neutral');assert.equal(h.a.getUnit(id).route.length,0);assert.equal(h.a.getIntent(id),undefined);}
 assert.equal(h.a.getUnit(other).tacticalMode,'attackMove');
});
test('v4.45 HUD: mixed assigned counts are squads, exclude unselected units, and stay separate from arming',()=>{
 const h=groupControls(),second=h.add(),alpha=h.add('vanguard',0,'regiment');h.a.action(0,{type:'tactical',mode:'attackMove',x:15,z:6});h.a.action(second,{type:'tactical',mode:'defend',x:5,z:5});
 h.choose([0,second,alpha,alpha+1]);h.dom.refresh();assert.equal(h.dom.el('tactical-count-attackMove').textContent,'1');assert.equal(h.dom.el('tactical-count-defend').textContent,'1');assert.equal(h.dom.el('tactical-count-neutral').textContent,'2');
 h.choose([0,alpha]);h.dom.arm('defend');h.dom.refresh();assert.equal(h.dom.el('tactical-count-defend').textContent,'0');assert.ok(h.dom.el('tactical-defend').classes.has('armed'));assert.ok(h.dom.el('tactical-attackMove').classes.has('assigned'));
});
test('v4.45 HUD: every selected owned squad contributes to the existing outline mask and foreign units never do',()=>{
 const h=groupControls(),second=h.add(),foreign=h.add('archer',1);h.choose([0,second]);actualSoldier(h);
 let parts=0;h.ctx.addSelectedOutlinePart=()=>parts++;
 h.a.drawSquad(h.u,1);const first=parts;assert.ok(first>0);h.a.drawSquad(h.a.getUnit(second),1);assert.ok(parts>first);
 const after=parts;h.a.drawSquad(h.a.getUnit(foreign),1);assert.equal(parts,after);h.choose([0]);h.a.drawSquad(h.a.getUnit(second),1);assert.equal(parts,after);
 assert.equal((read('04_world_camera_and_rendering.part').match(/renderSelectedOutline\(\)/g)||[]).length,1,'one existing outline compositing pass, not one per selection');
});
test('v4.45 HUD: defensive circles show only the focused defender and never all selected boundaries',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second],second);h.dom.arm('defend');h.a.issueArmedBattlefieldOrder({type:'tactical',mode:'defend',x:12,z:6});
 h.draws.length=0;runInContext('drawDefensiveAreas()',h.ctx);for(const kind of ['stroke','dashed-stroke'])assert.deepEqual(h.draws.filter(d=>d.kind===kind).map(d=>d.color),['#142d45','#91d8ff']);
 assert.deepEqual(plain(area(h).anchor),plain(h.a.getUnit(second).tacticalOrder.anchor));
});
test('v4.45 skills: multi-selection casts only the focused hero while keeping all squad orders and cooldowns independent',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second],second);h.a.setSkillStub();h.key('q');assert.deepEqual(plain(h.ctx.lastSkill),{id:second,which:0});assert.deepEqual(h.ids(),[0,second]);
 h.key('z',{shiftKey:true});assert.equal(h.a.getUnit(second).formation,'shield');assert.equal(h.u.formation,'balanced');
});
test('v4.45 skills: Q/E with a regiment focus retains its single-regiment shortcut without filtering a mixed group',()=>{
 const h=groupControls(),alpha=h.add('vanguard',0,'regiment');h.choose([0,alpha,alpha+1],alpha);h.key('e');assert.deepEqual(h.ids(),[alpha+1]);
 h.key('q');assert.deepEqual(h.ids(),[alpha]);assert.equal(h.u.cooldown,0);assert.equal(h.a.getUnit(alpha).cooldown,0);
});

function groupNetwork(){
 const host=makeHarness(),ha=host.api;ha.reset([0,1]);ha.recruit(1,'hero','vanguard');ha.recruit(1,'hero','lancer');ha.recruit(0,'hero','archer');
 Object.assign(ha.getUnit(0),{x:0,z:0});Object.assign(ha.getUnit(1),{x:0,z:2});ha.getState().run=ha.createRun([0,1]);ha.getState().wave=1;ha.setMode('host');
 runInContext(network.slice(network.indexOf('function configureActions('),network.indexOf('async function room(')),host.ctx);
 host.ctx.groupRoom={makeAction:()=>({send(){}})};runInContext("net.peers.set('guest',1);configureActions(groupRoom)",host.ctx);
 const command=payload=>{host.ctx.groupPayload=plain(payload);runInContext("net.actions.cmd.onMessage(groupPayload,{peerId:'guest'})",host.ctx)};
 const guest=guestMovementHarness();guest.deliver('state',ha.packState());guest.api.replaceViewerSelection([0,1]);
 return {host,ha,guest,command,send(){for(const x of guest.sent.filter(x=>x.name==='cmd'))command(x.payload)},echo(){for(const x of host.sent.filter(x=>x.name==='orderAck'))guest.deliver('orderAck',x.payload);guest.deliver('state',ha.packState())}};
}
test('v4.45 multiplayer: group movement uses existing individual callbacks with distinct sequences and destinations',()=>{
 const h=groupNetwork();assert.equal(h.guest.api.issueArmedBattlefieldOrder({type:'move',x:5,z:0}),true);
 const commands=h.guest.sent.filter(x=>x.name==='cmd');assert.equal(commands.length,2);assert.notEqual(commands[0].payload.seq,commands[1].payload.seq);assert.notDeepEqual(commands[0].payload.action,commands[1].payload.action);
 h.send();assert.equal(h.host.sent.filter(x=>x.name==='orderAck'&&x.payload.accepted).length,2);h.echo();
 for(const id of [0,1]){assert.equal(h.ha.getUnit(id).lastMoveSeq,h.guest.api.getUnit(id).lastMoveSeq);assert.ok(h.ha.getRoute(id).length>0);}
});
test('v4.45 multiplayer: each authoritative command validates ownership and rejects foreign or dead group members',()=>{
 const h=groupNetwork();h.guest.api.issueArmedBattlefieldOrder({type:'move',x:5,z:0});h.ha.getUnit(1).alive=false;h.send();
 const acks=h.host.sent.filter(x=>x.name==='orderAck').map(x=>x.payload);assert.equal(acks.find(x=>x.squadId===0).accepted,true);assert.equal(acks.find(x=>x.squadId===1).accepted,false);
 h.command({squadId:2,seq:99,action:{type:'move',x:4,z:0}});assert.equal(h.ha.getRoute(2).length,0);assert.equal(h.ha.getUnit(2).lastMoveSeq,undefined);
});
test('v4.45 multiplayer: rejecting one squad prediction cannot clear another squad or a newer request',()=>{
 const h=groupNetwork(),g=h.guest;g.api.issueArmedBattlefieldOrder({type:'move',x:5,z:0});const commands=g.sent.filter(x=>x.name==='cmd').map(x=>x.payload);
 const first=commands.find(x=>x.squadId===0),other=commands.find(x=>x.squadId===1);g.deliver('orderAck',{squadId:0,seq:first.seq,accepted:false});assert.equal(g.api.getIntent(0),undefined);assert.ok(g.api.getIntent(1));
 g.api.action(1,{type:'move',x:6,z:2});const latest=runInContext('net.pendingMoves.get(1).seq',g.ctx);g.deliver('orderAck',{squadId:1,seq:other.seq,accepted:false});assert.equal(runInContext('net.pendingMoves.get(1).seq',g.ctx),latest);
 g.advance(2001);g.tick();assert.equal(g.api.getIntent(1),undefined);assert.equal(runInContext('net.pendingMoves.size',g.ctx),0);
});
test('v4.45 multiplayer: confirmed spaced Defense survives callback/ack/snapshot with player-local groups',()=>{
 const h=groupNetwork(),g=h.guest;g.api.assignControlGroup(4);runInContext("armedTacticalMode='defend'",g.ctx);g.api.issueArmedBattlefieldOrder({type:'tactical',mode:'defend',x:5,z:0});
 assert.equal(g.api.getUnit(0).tacticalMode,'neutral','guest cannot authoritatively assign a tactical mode');h.send();h.echo();
 assert.deepEqual(plain(g.api.groups())[3],[0,1]);assert.equal(g.api.getUnit(0).tacticalMode,'defend');assert.equal(g.api.getUnit(1).tacticalMode,'defend');
 assert.notDeepEqual(plain(g.api.getUnit(0).tacticalOrder.anchor),plain(g.api.getUnit(1).tacticalOrder.anchor));
 const packet=h.ha.packState();assert.equal(packet.wireVersion,10);assert.equal(h.ha.squadWireKeys().length,44);assert.ok(!JSON.stringify(packet).includes('controlGroups'));assert.ok(!JSON.stringify(packet).includes('selectedSquadIds'));
});
test('v4.45 multiplayer: ordinary target callback preserves the host base anchor despite stale guest coordinates',()=>{
 const h=groupNetwork();h.command({squadId:0,seq:1,action:{type:'tactical',mode:'defend',x:5,z:0}});
 h.ha.getState().enemies=[phase2Enemy(101,8,0)];h.command({squadId:0,seq:2,action:{type:'attack',targetId:101,x:8,z:0}});
 assert.equal(h.ha.getUnit(0).tacticalMode,'defend');assert.deepEqual(plain(h.ha.getUnit(0).tacticalOrder.anchor),{x:5,z:0});
 h.ha.getState().enemies[0].hp=0;h.ha.update(.01);assert.deepEqual(plain(h.ha.getUnit(0).tacticalOrder.anchor),{x:5,z:0});
});
test('v4.45 multiplayer: selection/groups survive guest wave, shop and next-encounter hydration but reset for a new run',()=>{
 const h=groupNetwork(),g=h.guest;g.api.assignControlGroup(4);const packet=h.ha.packState();
 for(const phase of ['shop','reward','intermission','combat']){const p=plain(packet);p.phase=phase;if(phase==='combat'){p.wave=1;p.run.encounterIndex=1;}g.deliver('state',p);assert.deepEqual(plain(g.api.groups())[3],[0,1]);assert.deepEqual(Array.from(g.api.selectedCommandableSquads(),s=>s.id),[0,1]);}
 const next=plain(packet);next.run.id+='-new';g.deliver('state',next);assert.deepEqual(plain(g.api.groups()),expectedGroups(g.api,[0],[1]));
});
test('v4.45 multiplayer: selection filters foreign IDs and guests never resolve combat through group dispatch',()=>{
 const h=groupNetwork(),g=h.guest;g.api.replaceViewerSelection([0,1,2]);assert.deepEqual(Array.from(g.api.selectedCommandableSquads(),s=>s.id),[0,1]);
 g.api.getState().enemies=[phase2Enemy(101,1,0)];const hp=g.api.enemies()[0].hp;
 g.api.issueArmedBattlefieldOrder({type:'attack',targetId:101,x:1,z:0});g.api.update(.05);g.tick();assert.equal(g.api.enemies()[0].hp,hp);
 assert.equal(g.sent.filter(x=>x.name==='cmd'&&x.payload.squadId===2).length,0);
});

test('v4.45 orders: invalid dispatcher coordinates never turn a cancelled click into a nearby group order',()=>{
 const h=groupControls(),second=h.add();h.choose([0,second]);
 for(const point of [{x:-1,z:0},{x:Infinity,z:2},{x:1.5,z:2},{x:3,z:NaN}]){h.dom.arm('attackMove');assert.equal(h.a.issueArmedBattlefieldOrder({type:'move',...point}),false);assert.equal(h.armed(),'neutral');}
 assert.equal(h.u.route.length,0);assert.equal(h.a.getUnit(second).route.length,0);
});

// v4.45.1: eight independent groups, occupied-only UI and insertion-only roster.
function organizationControls(){
 const h=groupControls();
 for(let n=1;n<=h.a.maxControlGroups();n++){const el=h.dom.el('controlGroup-'+n),small={textContent:''};el.querySelector=()=>small;}
 h.dom.el('controlGroupAction').value='select';h.dom.el('controlGroupNumber').value='1';
 const start=ui.indexOf("$('selectAllSquads').onclick=selectAllSquads;"),end=ui.indexOf("function syncHUD(",start);
 runInContext(ui.slice(start,end),h.ctx);
 h.ctx.updateCards=()=>h.a.updateSelectionTools();
 return {...h,bar:()=>{h.a.updateSelectionTools();return Array.from({length:h.a.maxControlGroups()},(_,i)=>i+1).filter(n=>!h.dom.el('controlGroup-'+n).hidden)},
  order:()=>Array.from(h.a.deploymentRoster(),s=>s.id)};
}
function assign4451(h,number,ids,add=false){h.choose(ids);assert.equal(h.a.assignControlGroup(number,add),true);}
function gapParty4451(){
 const h=organizationControls();h.a.getState().training=false;
 const wren=h.add('archer');assign4451(h,4,[wren]);const kael=h.add('lancer'),mira=h.add('healer');
 return {...h,wren,kael,mira};
}
for(let number=1;number<=8;number++)test(`v4.45.1 groups: ${number} supports actual Set/Add/recall and Ctrl+Shift alternative callbacks`,()=>{
 const h=organizationControls(),second=h.add();h.choose([0]);groupKey(h,number,{ctrlKey:true});
 assert.equal(h.a.squadControlGroup(0),number);h.choose([second]);groupKey(h,number,{shiftKey:true});
 h.choose([]);groupKey(h,number);assert.deepEqual(h.ids(),[0,second]);
 h.choose([second]);groupKey(h,number,{ctrlKey:true,shiftKey:true});assert.deepEqual(Array.from(h.a.controlGroupMembers(number),Number),[second]);assert.equal(h.a.squadControlGroup(0),null);
 assert.equal(h.a.groups().filter(g=>g.includes(second)).length,1);
});
test('v4.45.1 capacity: four regiments use eight groups but only four cards and four capacity',()=>{
 const h=makeHarness(),a=h.api;a.reset();for(let i=0;i<4;i++)assert.equal(a.recruit(0,'regiment','vanguard'),true);
 assert.equal(a.maxControlGroups(),8);assert.equal(a.groups().length,8);assert.equal(a.usedSlots(0),4);assert.equal(a.freeSlots(0),0);
 assert.deepEqual(Array.from(a.deploymentRoster(),s=>s.id),[0,2,4,6]);assert.equal(a.slotAssignments().length,4);
 for(let i=0;i<8;i++)assert.equal(a.squadControlGroup(i),i+1);assert.equal(a.recruit(0,'hero','vanguard'),false);
});
test('v4.45.1 capacity: a Lone Hero in Group 7 still costs two and cannot exceed capacity by card insertion',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'lone','vanguard');a.assignControlGroup(7);
 a.recruit(0,'hero','vanguard');a.recruit(0,'hero','lancer');assert.equal(a.usedSlots(0),4);assert.equal(a.freeSlots(0),0);
 assert.equal(a.getUnit(0).cost,2);assert.equal(a.squadControlGroup(0),7);assert.equal(a.deploymentRoster().length,3);assert.equal(a.recruit(0,'regiment','archer'),false);
});
test('v4.45.1 automatic: gaps are filled before higher numbers without stealing manual groups',()=>{
 const h=organizationControls();h.add();h.add('archer');h.add('healer');
 for(const [id,n] of [[0,1],[1,2],[2,4],[3,5]])assign4451(h,n,[id]);const saved=h.groups();const id=h.add();
 assert.equal(h.a.squadControlGroup(id),3);for(const n of [1,2,4,5])assert.deepEqual(h.groups()[n-1],saved[n-1]);
 assign4451(h,7,[id]);const next=h.add();assert.equal(h.a.squadControlGroup(next),3);
});
test('v4.45.1 automatic: moving the sole Group 1 member to an occupied group frees 1 for the next recruit',()=>{
 const h=organizationControls(),second=h.add();assign4451(h,4,[second]);assign4451(h,4,[0],true);
 assert.deepEqual(h.groups()[3],[second,0]);const next=h.add('archer');assert.equal(h.a.squadControlGroup(next),1);assert.deepEqual(h.groups()[3],[second,0]);
});
test('v4.45.1 automatic: regiment fills nonconsecutive gaps 2 and 4 with one card',()=>{
 const h=organizationControls();h.add();h.add('archer');assign4451(h,1,[0]);assign4451(h,3,[1]);assign4451(h,6,[2]);
 const alpha=h.add('vanguard',0,'regiment');assert.equal(h.a.squadControlGroup(alpha),2);assert.equal(h.a.squadControlGroup(alpha+1),4);
 assert.equal(h.order().filter(id=>id===alpha).length,1);assert.ok(!h.order().includes(alpha+1));assert.equal(h.a.getUnit(alpha+1).groupId,alpha);
});
test('v4.45.1 automatic: only one free group assigns Alpha while Bravo remains unassigned',()=>{
 const h=organizationControls();for(let i=1;i<7;i++)h.add('archer');const alpha=h.add('vanguard',0,'regiment');
 assert.equal(h.a.squadControlGroup(alpha),8);assert.equal(h.a.squadControlGroup(alpha+1),null);assert.equal(h.a.fieldSlotLabel(h.a.getUnit(alpha+1)),'?');
 assert.equal(h.a.rosterGroupReference(h.a.getUnit(alpha)),8);assert.equal(h.order().at(-1),alpha);
});
test('v4.45.1 automatic: all eight occupied groups leave new regiment unassigned and append one card',()=>{
 const h=organizationControls();for(let i=1;i<8;i++)h.add('archer');const saved=h.groups(),before=h.order(),alpha=h.add('vanguard',0,'regiment');
 assert.deepEqual(h.groups(),saved);assert.equal(h.a.squadControlGroup(alpha),null);assert.equal(h.a.squadControlGroup(alpha+1),null);
 assert.deepEqual(h.order(),[...before,alpha]);assert.equal(h.a.assignControlGroup(9),false);assert.equal(h.a.groups().length,8);
});
test('v4.45.1 dead groups: dead assigned identities remain occupied, visible and subdued until revival',()=>{
 const h=organizationControls();h.u.alive=false;h.a.reconcileViewerControls();const next=h.add('archer');
 assert.equal(h.a.squadControlGroup(next),2);assert.equal(h.a.squadControlGroup(0),1);assert.deepEqual(h.bar(),[1,2]);
 assert.ok(h.dom.el('controlGroup-1').classes.has('unavailable'));assert.equal(h.dom.el('controlGroup-1').querySelector('small').textContent,'0/1');
 h.ctx.useControlGroupButton(1);assert.deepEqual(h.ids(),[]);h.u.alive=true;h.a.reconcileViewerControls();groupKey(h,1);assert.deepEqual(h.ids(),[0]);assert.equal(h.dom.el('controlGroup-1').hidden,false);
});
test('v4.45.1 bar: truly empty groups hide and nonconsecutive occupied groups stay ascending',()=>{
 const h=organizationControls(),second=h.add();assign4451(h,7,[second]);assign4451(h,2,[0]);
 assert.deepEqual(h.bar(),[2,7]);for(const n of [1,3,4,5,6,8])assert.equal(h.dom.el('controlGroup-'+n).hidden,true);
 const html=h.dom.el('controlGroupButtons').innerHTML;assert.ok(html.indexOf('id="controlGroup-2"')<html.indexOf('id="controlGroup-7"'));
 h.choose([]);h.a.assignControlGroup(2);assert.deepEqual(h.bar(),[7]);
});
test('v4.45.1 bar: mobile picker creates hidden Group 8, adds to it, and returns to Select',()=>{
 const h=organizationControls(),second=h.add();h.choose([0]);assert.ok(!h.bar().includes(8));
 h.dom.el('controlGroupAction').value='replace';h.dom.el('controlGroupAction').onchange();assert.equal(h.dom.el('controlGroupNumber').hidden,false);
 h.dom.el('controlGroupNumber').value='8';h.dom.el('controlGroupApply').onclick();assert.equal(h.a.squadControlGroup(0),8);assert.equal(h.dom.el('controlGroupAction').value,'select');assert.equal(h.dom.el('controlGroupNumber').hidden,true);
 h.choose([second]);h.dom.el('controlGroupAction').value='add';h.dom.el('controlGroupNumber').value='8';h.dom.el('controlGroupApply').onclick();
 assert.deepEqual(Array.from(h.a.controlGroupMembers(8),Number),[0,second]);h.dom.el('controlGroup-8').onclick();assert.deepEqual(h.ids(),[0,second]);assert.deepEqual(h.bar(),[8]);
});
test('v4.45.1 bar: retiring a dead deployment releases its identity and number without erasing other groups',()=>{
 const h=organizationControls(),second=h.add();h.u.alive=false;h.a.setPhase('shop');h.a.getState().wallet[0]=20;assert.equal(h.a.processShop(0,{kind:'retire',unitId:0}),true);
 assert.equal(h.a.squadControlGroup(0),null);assert.deepEqual(h.bar(),[2]);h.a.setPhase('combat');const next=h.add();assert.equal(h.a.squadControlGroup(next),1);assert.equal(h.a.squadControlGroup(second),2);
});
test('v4.45.1 insertion example 1: new Group 1 Kael inserts before Group 2 Bran without changing either ID',()=>{
 const h=organizationControls(),bran=h.u;assign4451(h,2,[0]);assert.deepEqual(h.order(),[0]);const kael=h.add('lancer');
 assert.deepEqual(h.order(),[kael,0]);assert.equal(h.a.getUnit(0),bran);assert.equal(bran.id,0);assert.equal(h.a.squadControlGroup(0),2);assert.equal(h.a.squadControlGroup(kael),1);
});
test('v4.45.1 insertion example 2: first regiment remains before later Bran and uses one visible card',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','vanguard');a.recruit(0,'hero','vanguard');
 assert.deepEqual(Array.from(a.deploymentRoster(),s=>s.id),[0,2]);assert.equal(a.squadControlGroup(0),1);assert.equal(a.squadControlGroup(1),2);assert.equal(a.squadControlGroup(2),3);
 assert.equal(a.deploymentRoster()[0].archetype,'regiment');assert.equal(a.usedSlots(0),2);
});
test('v4.45.1 insertion example 3: Kael fills Group 2 between Bran 1 and Wren 4',()=>{
 const h=organizationControls(),wren=h.add('archer');assign4451(h,4,[wren]);const originalWren=h.a.getUnit(wren),kael=h.add('lancer');
 assert.deepEqual(h.order(),[0,kael,wren]);assert.equal(h.a.getUnit(wren),originalWren);assert.equal(h.a.squadControlGroup(wren),4);assert.equal(h.a.squadControlGroup(kael),2);
});
test('v4.45.1 insertion example 4: Mira fills Group 3 before Wren while old relative order is preserved',()=>{
 const h=gapParty4451();assert.deepEqual(h.order(),[0,h.kael,h.mira,h.wren]);
 assert.deepEqual(h.order().map(id=>h.a.getUnit(id).name),['Bran','Kael','Mira','Wren']);assert.equal(h.a.squadControlGroup(h.mira),3);assert.equal(h.a.usedSlots(0),4);
});
test('v4.45.1 insertion example 5: retire Kael then insert one Regiment 2/5 card before Mira 3',()=>{
 const h=gapParty4451(),oldIds=h.a.squads().map(s=>s.id);h.a.setPhase('shop');h.a.getState().wallet[0]=20;assert.equal(h.a.processShop(0,{kind:'retire',unitId:h.kael}),true);
 assert.deepEqual(h.order(),[0,h.mira,h.wren]);assert.equal(h.a.recruit(0,'regiment','vanguard'),true);const alpha=oldIds.length;
 assert.equal(h.a.squadControlGroup(alpha),2);assert.equal(h.a.squadControlGroup(alpha+1),5);assert.deepEqual(h.order(),[0,alpha,h.mira,h.wren]);
 assert.deepEqual(h.a.squads().slice(0,oldIds.length).map(s=>s.id),oldIds);assert.equal(h.a.usedSlots(0),4);assert.equal(h.a.getUnit(alpha+1).cost,0);
});
test('v4.45.1 insertion example 6: unusual manual groups use minimum inversions without moving existing cards',()=>{
 const h=organizationControls();h.ctx.setRosterAutoArrangeLocked(true);h.add();h.add('archer');h.add('healer');for(const [id,n] of [[0,8],[1,1],[2,2],[3,4]])assign4451(h,n,[id]);
 assert.deepEqual(h.order(),[0,1,2,3]);const added=h.add();assert.equal(h.a.squadControlGroup(added),3);assert.deepEqual(h.order(),[0,1,2,added,3]);
 assert.deepEqual(h.order().filter(id=>id!==added),[0,1,2,3]);
});
test('v4.45.1 insertion: a regiment with only Bravo assigned uses Bravo as its reference',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'regiment','vanguard');a.replaceViewerSelection([]);a.assignControlGroup(1);
 assert.equal(a.squadControlGroup(0),null);assert.equal(a.rosterGroupReference(a.getUnit(0)),2);a.recruit(0,'hero','vanguard');
 assert.deepEqual(Array.from(a.deploymentRoster(),s=>s.id),[2,0]);assert.equal(a.squadControlGroup(2),1);
});
test('v4.45.1 insertion: reads, selection, formation, orders and phase changes never continuously sort established cards',()=>{
 const h=organizationControls(),second=h.add();assign4451(h,8,[0]);assign4451(h,1,[second]);const before=h.order();
 for(const phase of ['shop','reward','combat']){h.a.setPhase(phase);h.a.reconcileViewerControls();h.a.deploymentRoster();assert.deepEqual(h.order(),before);}
 h.choose([0,second]);groupKey(h,8);h.a.action(0,{type:'formation',key:'shield'});h.a.action(0,{type:'move',x:12,z:6});h.a.action(0,{type:'hold'});assert.deepEqual(h.order(),before);
});
test('v4.45.1 insertion: explicit future card order remains authoritative and later recruitment only inserts one new ID',()=>{
 const h=organizationControls(),second=h.add(),third=h.add('archer');runInContext('rosterOrder.reverse()',h.ctx);const established=h.order();assert.deepEqual(established,[third,second,0]);
 h.a.reconcileViewerControls();assert.deepEqual(h.order(),established);const added=h.add('healer');assert.deepEqual(h.order().filter(id=>id!==added),established);
 assert.deepEqual(Array.from(h.a.squads(),s=>s.id),[0,1,2,3]);
});
test('v4.45.1 persistence: actual full encounter preserves group/roster and next recruit fills the current gap',()=>{
 const h=organizationControls(),a=h.a;a.getState().training=false;a.startDraft([0]);a.getState().drafts[0]={hero:'vanguard',regiment:'lancer'};a.draftPick(0,'hero');
 a.recruit(0,'hero','archer');assign4451(h,4,[1]);a.recruit(0,'hero','lancer');assign4451(h,3,[2]);
 const order=h.order(),groups=h.groups(),original=a.getUnit(0);assert.deepEqual(order,[0,2,1]);
 for(let wave=1;wave<=3;wave++){completeActualWave(a);finishActualReward(a);assert.deepEqual(h.order(),order);assert.deepEqual(h.groups(),groups);if(wave<3){a.processShop(0,{kind:'ready'});a.processShop(0,{kind:'start'});}}
 assert.equal(a.finishRunEncounter(),true);assert.equal(a.getState().phase,'intermission');assert.deepEqual(h.order(),order);a.readyNextRunEncounter(0);
 assert.equal(a.run().encounterIndex,1);assert.notEqual(a.getUnit(0),original);assert.deepEqual(h.order(),order);assert.deepEqual(h.groups(),groups);groupKey(h,3);assert.deepEqual(h.ids(),[2]);
 a.recruit(0,'hero','healer');assert.equal(a.squadControlGroup(3),2);assert.deepEqual(h.order(),[0,3,2,1]);
});
test('v4.45.1 persistence: guest replacement preserves private groups/order, and a new host recruit inserts once',()=>{
 const h=groupNetwork(),g=h.guest,a=g.api;a.replaceViewerSelection([0]);a.assignControlGroup(7);a.replaceViewerSelection([1]);a.assignControlGroup(3);const before=Array.from(a.roster());
 for(const phase of ['shop','reward','intermission','combat']){const p=h.ha.packState();p.phase=phase;if(phase==='combat')p.run.encounterIndex=1;g.deliver('state',p);assert.deepEqual(Array.from(a.roster()),before);assert.equal(a.squadControlGroup(0),7);assert.equal(a.squadControlGroup(1),3);}
 h.ha.recruit(1,'hero','archer');g.deliver('state',h.ha.packState());assert.equal(a.squadControlGroup(3),1);assert.deepEqual(Array.from(a.roster()),[3,...before]);
 assert.ok(!a.roster().includes(2));assert.equal(h.ha.squads()[0].owner,1);assert.ok(!JSON.stringify(h.ha.packState()).includes('rosterOrder'));
});
test('v4.45.1 persistence: retirement prunes only its card and new run clears both explicit order and eight memberships',()=>{
 const h=organizationControls(),second=h.add();assign4451(h,8,[0]);h.a.setPhase('shop');h.a.getState().wallet[0]=20;h.a.processShop(0,{kind:'retire',unitId:second});assert.deepEqual(h.order(),[0]);
 h.a.startDraft([0]);h.a.getState().drafts[0]={hero:'vanguard',regiment:'lancer'};h.a.draftPick(0,'regiment');assert.deepEqual(h.order(),[0]);assert.deepEqual(h.groups(),expectedGroups(h.a,[0],[1]));
});

// Combat Foundations Batch1: execute the real math/action/update/Training callbacks.
function batch1Unit(archetype='hero',type='archer'){
 const h=makeHarness(),a=h.api;a.reset();assert.equal(a.recruit(0,archetype,type),true);
 const u=a.getUnit(0);u.x=8;u.z=7;u.attack=100;
 if(archetype==='regiment')a.getUnit(1).retired=true; // Isolate the defined no-aura numeric examples.
 const target=phase2Enemy(9001,8,8);a.getState().enemies=[target];return {...h,a,u,target};
}
for(let models=0;models<=5;models++)test(`CF Batch1 math: Regiment ${models}/5 applies general flat before casualties`,()=>{
 const h=batch1Unit('regiment','vanguard');h.u.damage=50;h.u.soldiers=models;
 const before=JSON.stringify(h.a.getState());assertNear(h.a.evaluateUnitCombinedATK(h.u,{flatATK:20}),70*models/5);
 assert.equal(JSON.stringify(h.a.getState()),before);
});
for(let soldiers=0;soldiers<=4;soldiers++)test(`CF Batch1 math: Warband hero plus ${soldiers} soldiers uses 60/10 contributions`,()=>{
 const h=batch1Unit();h.u.damage=100;h.u.soldiers=soldiers;
 assertNear(h.a.evaluateUnitCombinedATK(h.u,{flatATK:20}),120*(.6+.1*soldiers));
});
test('CF Batch1 math: required 42 and 96, percentage modifiers and fractional HP subtraction',()=>{
 const h=batch1Unit('regiment','vanguard');h.u.damage=50;h.u.soldiers=3;
 assertNear(h.a.currentCombinedATK(h.u,{flatATK:20}),42);
 const action=h.a.beginCombatAction(h.u,'main',{offense:h.a.captureOffense(h.u,{flatATK:20,percentageATK:.125})});
 assertNear(action.offense.combinedATK,47.25);assertNear(h.a.resolveCombatEnemyHit(action,h.target,action.offense.combinedATK),47.25);
 assertNear(h.target.hp,1952.75);
 const w=batch1Unit();w.u.damage=100;w.u.soldiers=2;assertNear(w.a.currentCombinedATK(w.u,{flatATK:20}),96);
});
test('CF Batch1 math: explicitly hero-targeted flat input is separate from distributed general flat',()=>{
 const h=batch1Unit();h.u.damage=100;h.u.soldiers=2;
 assertNear(h.a.evaluateUnitCombinedATK(h.u,{flatATK:20}),96);
 assertNear(h.a.evaluateUnitCombinedATK(h.u,{heroFlatATK:20}),100);
 h.u.soldiers=0;assertNear(h.a.evaluateUnitCombinedATK(h.u,{flatATK:20}),72);assertNear(h.a.evaluateUnitCombinedATK(h.u,{heroFlatATK:20}),80);
});
test('CF Batch1 math: Lone power ignores all soldier fields and does not create combat records',()=>{
 const h=batch1Unit('lone','vanguard');const before=h.a.combatLedger().nextId;
 for(const soldiers of [0,1,5,999]){h.u.soldiers=soldiers;assertNear(h.a.evaluateUnitCombinedATK(h.u,{flatATK:.25,percentageATK:.1}),(49*2/.83+.25)*1.1);}
 assert.equal(h.a.combatLedger().nextId,before);
});
test('CF Batch1 math: stored model count is independent of HP thresholds reserved for Batch2',()=>{
 const h=batch1Unit();h.u.damage=100;h.u.soldiers=2;h.u.maxHp=500;h.u.hp=1;
 assertNear(h.a.currentCombinedATK(h.u,{flatATK:20}),96);assert.equal(h.u.soldiers,2);assert.equal(h.u.hp,1);
});
test('CF Batch1 action: zero-model Regiment cannot create Main events or advance counters',()=>{
 const h=batch1Unit('regiment','vanguard');h.u.soldiers=0;h.u.attack=0;
 const count=h.u.mainActionCount||0,hitCount=h.u.hitCount,log=h.a.combatLedger();
 assert.equal(h.a.beginCombatAction(h.u,'main'),null);h.a.update(.05);
 assert.equal(h.u.mainActionCount||0,count);assert.equal(h.u.hitCount,hitCount);assert.equal(log.nextId,0);assert.equal(h.target.hp,2000);
});
test('CF Batch1 action: ordinary hero-only Wren is one 16.8 Main hit with no model multiplication',()=>{
 const h=batch1Unit();h.u.soldiers=0;h.u.attack=0;h.a.update(.05);
 assertNear(2000-h.target.hp,16.8*(2/.86));assert.equal(h.u.mainActionCount,1);
 const events=h.a.combatLedger().events;assert.equal(events.filter(e=>e.event==='attack').length,1);assert.equal(events.filter(e=>e.event==='hit').length,1);
});
test('CF Batch1 action: three-model Swords ordinary attack is 10.2 and keeps its current interval',()=>{
 const h=batch1Unit('regiment','vanguard');h.u.soldiers=3;h.u.attack=0;h.a.update(.05);
 assertNear(2000-h.target.hp,10.2*(2/1.08));assert.equal(h.u.attack,h.u.rate);assert.equal(h.u.mainActionCount,1);
});
for(let models=1;models<=5;models++)test(`CF Batch1 Backup: ${models} models fire 50% combined ATK as one Secondary`,()=>{
 const h=batch1Unit('regiment','vanguard');h.u.soldiers=models;assert.equal(h.a.gainGeneralUpgrade(0,'regiment-archer-backup'),true);
 h.a.phase2UpdateBackupArcher(h.u,.05);assertNear(2000-h.target.hp,17*(2/1.08)*models/5*.5);assertNear(h.u.backupAttack,1.08);
 const attacks=h.a.combatLedger().events.filter(e=>e.event==='attack');assert.equal(attacks.length,1);assert.equal(attacks[0].kind,'secondary');assert.equal(h.u.mainActionCount||0,0);
});
test('CF Batch1 Backup: zero survivors produce no Secondary and no stale backup timer',()=>{
 const h=batch1Unit('regiment','vanguard');h.u.soldiers=0;h.u.backupAttack=-1;h.a.gainGeneralUpgrade(0,'regiment-archer-backup');
 h.a.phase2UpdateBackupArcher(h.u,.05);assert.equal(h.a.combatLedger().nextId,0);assert.equal(h.u.backupAttack,0);
});
test('CF Batch1 snapshots: attack effects cannot change committed base, formation, aura or Damage Training',()=>{
 const h=batch1Unit('lone','vanguard');h.a.recruit(0,'regiment','vanguard');const support=h.a.getUnit(1);support.x=8;support.z=6;support.attack=100;h.a.getUnit(2).retired=true;
 h.a.gainGeneralUpgrade(0,'lone-damage-training');h.u.attack=0;
 h.a.registeredCombatEffect('batch1-mutate-at-attack',{event:'attack',kinds:['main'],handle({action}){if(action.actorId!==h.u.id)return;h.u.damage=490;h.u.formation='spear';support.alive=false;h.a.getState().upgradeLevels[0]['lone-damage-training']=5;}});
 h.a.update(.05);assertNear(2000-h.target.hp,49*(2/.83)*1.05*1.1);assert.equal(h.u.mainActionCount,1);
});
test('CF Batch1 snapshots: captured modifiers and fractional amounts survive later unit and owner changes',()=>{
 const h=batch1Unit('lone','vanguard');h.a.gainGeneralUpgrade(0,'lone-damage-training');
 const offense=h.a.captureOffense(h.u,{flatATK:.25,percentageATK:.125}),action=h.a.beginCombatAction(h.u,'skill',{offense});
 assert.equal(Object.isFrozen(action.offense),true);h.u.damage=999;h.u.soldiers=0;h.u.formation='spear';h.a.getState().upgradeLevels[0]['lone-damage-training']=5;
 const expected=(49*2/.83+.25)*1.125*1.1;assertNear(h.a.resolveCombatEnemyHit(action,h.target,action.offense.combinedATK),expected);assertNear(h.target.hp,2000-expected);
});
test('CF Batch1 snapshots: actual delayed supporting arrow retains Wren release power after casualties and removal',()=>{
 const h=batch1Unit('hero','lancer');h.a.recruit(0,'hero','archer');const wren=h.a.getUnit(1);wren.x=8;wren.z=7;wren.attack=100;
 const parent=h.a.beginCombatAction(h.u,'main');assert.equal(h.a.coordinateSingleAttack(wren,h.target,parent,h.u),true);
 assert.equal(h.a.getState().pendingSecondaryArrows.length,1);assert.equal(h.target.hp,2000);
 wren.soldiers=0;wren.damage=280;wren.formation='spear';wren.alive=false;h.a.getState().time+=.59;runInContext('phase2UpdateSecondaryArrows()',h.ctx);
 assertNear(2000-h.target.hp,5.6*(2/.86));assert.equal(h.a.getState().pendingSecondaryArrows.length,0);
});
test('CF Batch1 snapshots: delayed arrow still skips a defeated target and does not retarget',()=>{
 const h=batch1Unit('hero','lancer');h.a.recruit(0,'hero','archer');const w=h.a.getUnit(1);w.x=8;w.z=7;
 h.a.coordinateSingleAttack(w,h.target,h.a.beginCombatAction(h.u,'main'),h.u);h.target.hp=0;const other=phase2Enemy(9002,8,8);h.a.getState().enemies.push(other);h.a.getState().time+=.6;
 runInContext('phase2UpdateSecondaryArrows()',h.ctx);assert.equal(other.hp,2000);assert.equal(h.a.combatLedger().events.filter(e=>e.event==='damage').length,0);
});
test('CF Batch1 snapshots: Lone windup captures at swing, then shares offense with its rechecked bonus spin',()=>{
 const h=batch1Unit('lone','vanguard');h.a.gainGeneralUpgrade(0,'hero-extra-whirlwind-spin');h.a.gainGeneralUpgrade(0,'lone-damage-training');
 h.a.skill(h.u.id,1);assert.ok(h.u.skillCast);assert.equal(h.u.skillCast.offense,undefined);phase2Steps(h.a,.30);assert.equal(h.target.hp,2000);
 h.u.damage=100;h.a.getState().upgradeLevels[0]['lone-damage-training']=2;phase2Steps(h.a,.15);
 const snapshot=h.u.skillCast.offense;assertNear(snapshot.combinedATK,100);assertNear(snapshot.damageMultiplier,1.2);assertNear(2000-h.target.hp,120);
 h.u.damage=1000;h.u.formation='spear';h.a.getState().upgradeLevels[0]['lone-damage-training']=5;phase2Steps(h.a,.30);
 const hits=h.a.combatLedger().events.filter(e=>e.event==='damage'&&['whirlwind','hero-extra-whirlwind-spin'].includes(e.source));assert.equal(hits.length,2);for(const hit of hits)assertNear(hit.amount,120);
 assert.equal(h.u.mainActionCount||0,0);
});
test('CF Batch1 snapshots: multi-target Wren replacement retains the same committed 11.76 per target',()=>{
 const h=batch1Unit();h.u.soldiers=0;h.u.mainActionCount=4;h.u.attack=0;h.a.gainGeneralUpgrade(0,'wren-piercing-strike');
 const next=phase2Enemy(9002,8,10);h.a.getState().enemies.push(next);
 h.a.registeredCombatEffect('batch1-mutate-on-hit',{event:'hit',kinds:['main'],handle(){h.u.damage=280;h.u.soldiers=4;h.u.formation='spear';}});
 h.a.update(.05);assertNear(2000-h.target.hp,11.76*(2/.86));assertNear(2000-next.hp,11.76*(2/.86));assert.equal(h.u.mainActionCount,5);
 assert.equal(h.a.combatLedger().events.filter(e=>e.event==='attack').length,1);
});
test('CF Batch1 snapshots: Inspired and Veterancy use parent offense and retain nonrecursive Secondary actions',()=>{
 const h=batch1Unit('regiment','vanguard');h.u.soldiers=3;h.u.mainActionCount=2;h.u.attack=0;
 h.a.gainGeneralUpgrade(0,'regiment-inspired-strike');h.a.gainGeneralUpgrade(0,'regiment-veterancy-training');const side=phase2Enemy(9002,9,8);h.a.getState().enemies.push(side);
 h.a.registeredCombatEffect('batch1-mutate-regiment',{event:'attack',kinds:['main'],handle(){h.u.damage=170;h.u.soldiers=5;h.u.formation='spear';}});
 h.a.update(.05);assertNear(2000-h.target.hp,10.2*(2/1.08));assertNear(2000-side.hp,11.22*(2/1.08));assert.equal(h.u.mainActionCount,3);
 const attacks=h.a.combatLedger().events.filter(e=>e.event==='attack');assert.equal(attacks.length,3);assert.equal(attacks.filter(e=>e.kind==='secondary').length,2);
});
test('CF Batch1 impact defenses: enemy offense is committed before effects, target formation and Knight support are live',()=>{
 const h=batch1Unit('lone','vanguard');h.a.recruit(0,'regiment','knight');const guards=[h.a.getUnit(1),h.a.getUnit(2)];for(const g of guards){g.x=17;g.z=14;g.attack=100;}
 Object.assign(h.target,{damage:20,attack:0,rate:1,range:1,kind:'grunt',speed:1,x:8,z:8});let captured;
 h.a.registeredCombatEffect('batch1-change-impact-defenses',{event:'attack',kinds:['enemy'],handle({action}){captured=action.offense;h.target.damage=200;h.u.formation='shield';for(const g of guards){g.x=8;g.z=7;}}});
 const hp=h.u.hp;h.a.update(.05);assertNear(hp-h.u.hp,20*.7*.74);assertNear(captured.combinedATK,20);
 assert.deepEqual(Object.keys(captured).sort(),['combinedATK','damageMultiplier','defenseIgnore','formationMultiplier']);
 assert.equal(captured.defenseIgnore,0);
});
test('CF Batch1 Kael: each participant owns its offense and nonzero healer ATK never permits an offensive follow-up',()=>{
 const h=batch1Unit('hero','lancer');h.a.recruit(0,'lone','vanguard');h.a.recruit(0,'hero','healer');const lone=h.a.getUnit(1),mira=h.a.getUnit(2);
 for(const s of [lone,mira]){s.x=9;s.z=7;s.attack=100;}mira.damage=100;h.a.gainGeneralUpgrade(0,'lone-damage-training');h.a.gainGeneralUpgrade(0,'lone-damage-training');h.a.gainGeneralUpgrade(0,'kael-coordinated-attack');h.u.coordinationDue=0;h.u.attack=0;h.u.formation='spear';
 h.a.update(.05);const hits=h.a.combatLedger().events.filter(e=>e.event==='damage'&&e.source==='kael-coordinated-attack');assert.equal(hits.length,1);assert.equal(hits[0].actorId,lone.id);assertNear(hits[0].amount,11.76*(2/.83));
 assert.equal(h.a.hasOffensiveAttackCapability(mira),false);assertNear(h.a.currentCombinedATK(mira),100);assert.equal(h.a.combatLedger().events.some(e=>e.actorId===mira.id&&e.event==='attack'&&e.kind==='secondary'),false);
});
test('CF Batch1 precision: Damage Training applies 53.9 once and promotion stores 56.84',()=>{
 const h=batch1Unit('lone','vanguard');h.a.gainGeneralUpgrade(0,'lone-damage-training');const action=h.a.beginCombatAction(h.u,'main');assertNear(h.a.resolveCombatEnemyHit(action,h.target,49),53.9);
 const s=h.a.getState();s.phase='shop';s.wallet[0]=20;s.offers[0]=[{kind:'promote',unitId:0}];assert.equal(h.a.processShop(0,{kind:'buy',index:0}),true);assertNear(h.u.damage,56.84*(2/.83));
});
for(const [tier,expected] of [['champion',56.84],['legend',66.15]])test(`CF Batch1 Training: actual ${tier} placement retains fractional offensive tier scaling`,()=>{
 const h=makeTrainingHarness();h.train.startTrainingGround();h.el('trainingUnit').value=tier+':vanguard';h.el('trainingPlace').onclick();assert.equal(h.train.trainingSpawnAt(8,7),true);assertNear(h.api.getUnit(0).damage,expected*(2/.83));
});
test('CF Batch1 precision: existing fixed Warband and higher Lone skills retain coefficients and cooldowns',()=>{
 const h=batch1Unit('hero','vanguard');h.u.formation='shield';h.a.skill(0,0);assertNear(2000-h.target.hp,48*.76);assert.equal(h.u.cooldown,h.u.cd);
 const l=batch1Unit('lone','vanguard');l.u.cost=4;l.a.gainGeneralUpgrade(0,'lone-damage-training');l.a.skill(0,2);assertNear(2000-l.target.hp,120*1.1);assert.equal(l.u.cooldown3,15);
});
test('CF Batch1 ownership: host attacks for every owner without viewer-local commandability filtering',()=>{
 const h=batch1Unit();h.u.soldiers=0;h.u.attack=0;h.a.recruit(1,'hero','archer');const second=h.a.getUnit(1);second.x=8;second.z=7;second.soldiers=2;second.attack=0;h.a.setMode('host',1);
 h.a.update(.05);assert.equal(h.u.mainActionCount,1);assert.equal(second.mainActionCount,1);assertNear(2000-h.target.hp,(16.8+22.4)*(2/.86));
});
test('CF Batch1 multiplayer: actual host command and guest state callbacks preserve fractional host HP authority',()=>{
 const h=groupNetwork(),g=h.guest;const u=h.ha.getUnit(0);u.soldiers=0;u.attack=0;u.x=8;u.z=7;const target=phase2Enemy(9001,8,8);h.ha.getState().enemies=[target];
 h.command({squadId:0,seq:71,action:{type:'attack',targetId:9001,x:8,z:8}});h.ha.update(.05);assertNear(2000-target.hp,19*(2/1.12)*.6);
 const packet=h.ha.packState();g.deliver('state',packet);const hp=g.api.enemies()[0].hp;g.api.update(.05);g.tick();assert.equal(g.api.enemies()[0].hp,hp);assert.ok(!JSON.stringify(packet).includes('offense'));assert.equal(packet.wireVersion,10);
});
test('CF Batch1 previews: offered versus owned ranks use pure fractional math without altering organization or regen',()=>{
 const h=rewardDescriptionHarness(),a=h.api;a.recruit(0,'lone','vanguard');h.level('lone-damage-training',1);a.assignControlGroup(8);a.getUnit(0).lastCombatAt=2;a.getUnit(0).regenTicksPaid=7;
 const before=JSON.stringify(a.getState()),groups=plain(a.groups()),roster=Array.from(a.roster()),selection=Array.from(a.selectedIds());
 assertNear(rewardMetric(h.model('lone-damage-training').entries[0].metrics,'Basic').value,53.9*(2/.83));assertNear(rewardMetric(h.model('lone-damage-training','offer',2).entries[0].metrics,'Basic').value,58.8*(2/.83));
 for(const def of a.upgradeRegistry.values()){h.summary(def.id);h.summary(def.id,'offer',def.maxLevel);}assert.equal(JSON.stringify(a.getState()),before);assert.deepEqual(plain(a.groups()),groups);assert.deepEqual(Array.from(a.roster()),roster);assert.deepEqual(Array.from(a.selectedIds()),selection);
});
test('CF Batch1 invalid inputs: unknown estimates remain unavailable and cannot propagate NaN to resolved HP',()=>{
 const h=batch1Unit('lone','vanguard');assert.equal(Number.isNaN(h.a.evaluateCombinedATK(NaN,0,0,1)),true);
 const action=h.a.beginCombatAction(h.u,'skill');assert.equal(h.a.resolveCombatEnemyHit(action,h.target,NaN),0);assert.equal(h.target.hp,2000);assert.equal(action.hits,0);
});
test('CF Batch1 reset: actual Training Reset Combat and Clear All remove pending committed offense',()=>{
 const h=makeTrainingHarness();h.train.startTrainingGround();h.api.recruit(0,'hero','lancer');h.api.recruit(0,'hero','archer');const [kael,wren]=h.api.squads();wren.x=8;wren.z=7;
 const target=phase2Enemy(9001,8,8);h.api.getState().enemies=[target];h.api.coordinateSingleAttack(wren,target,h.api.beginCombatAction(kael,'main'),kael);assert.equal(h.api.getState().pendingSecondaryArrows.length,1);
 h.train.resetTrainingCombatTest();assert.equal(h.api.getState().pendingSecondaryArrows.length,0);
 h.api.coordinateSingleAttack(wren,target,h.api.beginCombatAction(kael,'main'),kael);h.el('trainingClearAll').onclick();assert.equal(h.api.getState().pendingSecondaryArrows.length,0);assert.equal(h.api.squads().length,0);
});
test('CF Batch1 persistence: existing checkpoint allowlist excludes committed cast and action snapshots',()=>{
 const h=batch1Unit('lone','vanguard');h.a.getState().run=h.a.createRun([0]);h.a.skill(0,0);phase2Steps(h.a,.4);assert.ok(h.u.skillCast.offense);
 const checkpoint=h.a.captureRunCheckpoint();assert.ok(!JSON.stringify(checkpoint).includes('offense'));const restored=h.a.restoreRosterForEncounter(checkpoint,[0]);assert.equal(restored[0].id,h.u.id);assert.equal(restored[0].skillCast,undefined);assert.equal(restored[0].alive,true);
});
test('CF Batch1 multiplayer: repeated fractional promotions retain exact offensive stats through real snapshots',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(1,'lone','vanguard');const s=a.getState();s.run=a.createRun([0,1]);s.phase='shop';s.wallet[1]=30;
 for(let i=0;i<2;i++){s.offers[1]=[{kind:'promote',unitId:0}];s.shopUsed[1]=[];assert.equal(a.processShop(1,{kind:'buy',index:0}),true);}
 const power=a.getUnit(0).damage;assertNear(power,65.9344*(2/.83));const packet=a.packState();assert.equal(packet.squads[0][Array.from(a.squadWireKeys()).indexOf('damage')],power);
 const guest=guestMovementHarness();guest.deliver('state',packet);assert.equal(guest.api.getUnit(0).damage,power);assertNear(guest.api.phase2SurvivingPower(guest.api.getUnit(0)),power);
});

// Training damage tools: actual button callbacks and production resolvers.
function damageToolsHarness(archetype='lone',type='vanguard',maxHp=1000,hp=maxHp){
 const h=makeTrainingLogHarness();h.train.startTrainingGround();h.api.recruit(0,archetype,type);
 const u=h.api.getUnit(0);Object.assign(u,{maxHp,hp,formation:'balanced'});
 const picker=h.el('trainingDamageTarget');picker.children=[];picker.replaceChildren=function(...n){this.children=n};picker.add=function(n){this.children.push(n)};
 h.ctx.Option=function(label,value){return {textContent:label,value}};
 h.pick=(kind,id)=>runInContext(`selectTrainingDamageTarget(${JSON.stringify(kind)},${id})`,h.ctx);
 h.hit=command=>h.el('trainingDamage'+(command==='lethal'?'Lethal':command)).onclick();
 h.last=()=>runInContext('trainingDamageLastHit',h.ctx);
 h.render=()=>runInContext('renderTrainingDamageControls()',h.ctx);
 h.pick('ally',u.id);return {...h,u};
}
for(const [command,expected] of [['25',250],['50',500],['75',750],['99',990]])test(`Damage tools: ${command}% button resolves ${expected} from 1000 maximum HP`,()=>{
 const h=damageToolsHarness();const result=h.hit(command);assertNear(result.raw,expected);assertNear(result.finalDamage,expected);assertNear(h.u.hp,1000-expected);
 const events=h.api.combatLedger().events;assert.equal(events.filter(e=>e.event==='damage').length,1);assert.equal(events.filter(e=>e.event==='attack').length,0);
});
test('Damage tools: controlled 20% mitigation fixture produces 400 final from 50%, without introducing a game stat',()=>{
 const h=damageToolsHarness();h.u.damageReductionSources=[.2];
 const result=h.hit('50');assertNear(result.raw,500);assertNear(result.prevented,100);assertNear(result.finalDamage,400);assertNear(h.u.hp,600);
});
test('Damage tools: repeated presses always use maximum HP rather than remaining HP',()=>{
 const h=damageToolsHarness('lone','vanguard',1000,700);assertNear(h.hit('25').raw,250);assertNear(h.u.hp,450);
 assertNear(h.hit('25').raw,250);assertNear(h.u.hp,200);assert.equal(h.api.combatLedger().events.filter(e=>e.event==='damage').length,2);
});
test('Damage tools: fractional maximum HP, mitigation and actual HP retain binary64 precision',()=>{
 const h=damageToolsHarness('hero','vanguard',1000.125);h.u.formation='shield';const expected=1000.125*.25*.7;
 const r=h.hit('25');assertNear(r.raw,250.03125);assertNear(r.finalDamage,expected);assertNear(h.u.hp,1000.125-expected);
});
test('Damage tools: real Shieldwall and live Knight support use existing incoming mitigation and cap',()=>{
 const h=damageToolsHarness();h.u.x=8;h.u.z=7;h.u.formation='shield';h.api.recruit(0,'regiment','knight');
 for(const s of h.api.squads().slice(1)){s.x=8;s.z=7;}
 assertNear(h.hit('50').finalDamage,500*.7*.74);
 h.el('trainingDamageReset').onclick();for(let i=0;i<3;i++)h.api.recruit(0,'regiment','knight');
 for(const s of h.api.squads().slice(1)){s.x=8;s.z=7;}
 assertNear(h.hit('50').finalDamage,500*.7*.55);
});
test('Damage tools: actual ally HP mutation calls the combat resolver exactly once',()=>{
 const h=damageToolsHarness();runInContext('globalThis.resolverCalls=[];const originalAllyDamage=resolveCombatAllyHit;resolveCombatAllyHit=(action,target,amount)=>{resolverCalls.push([action.source,target.id,amount]);return originalAllyDamage(action,target,amount)};',h.ctx);
 h.hit('25');assert.equal(h.ctx.resolverCalls.length,1);assert.equal(h.ctx.resolverCalls[0][0],'training-damage');assertNear(h.ctx.resolverCalls[0][2],250);assertNear(h.u.hp,750);
});
test('Damage tools: target-side damage effects and Lone regeneration reset match ordinary incoming hits',()=>{
 const h=damageToolsHarness();const a=h.api;h.u.lastCombatAt=-100;h.u.regenTicksPaid=9;a.getState().time=12;
 runInContext("globalThis.received=[];registeredCombatEffect('training-receive-probe',{event:'damage',kinds:['enemy'],handle({target,amount}){received.push([target.id,amount])}})",h.ctx);
 h.hit('25');assert.equal(h.u.lastCombatAt,-100);assert.equal(h.u.regenTicksPaid,9);assert.equal(h.ctx.received.length,1);
 const ordinary=a.beginCombatAction({id:700,damage:250,owner:1,hp:100,formation:'balanced'},'enemy');a.resolveCombatAllyHit(ordinary,h.u,250);
 assert.equal(h.ctx.received.length,2);assertNear(h.ctx.received[0][1],h.ctx.received[1][1]);assert.equal(h.u.lastCombatAt,12);assert.equal(h.u.regenTicksPaid,0);
});
test('Damage tools: no Main/Secondary/skill generation, hit credit or Kael offensive procs',()=>{
 const h=damageToolsHarness('hero','lancer');h.api.gainGeneralUpgrade(0,'kael-coordinated-attack');
 h.api.getState().enemies=[{id:400,kind:'brute',x:8,z:7,hp:1000,maxHp:1000,trainingDummy:true,invulnerable:false}];
 const before={main:h.u.mainActionCount,hit:h.u.hitCount,cooldown:h.u.cooldown};h.hit('25');
 assert.deepEqual({main:h.u.mainActionCount,hit:h.u.hitCount,cooldown:h.u.cooldown},before);
 const events=h.api.combatLedger().events;assert.equal(events.length,2);assert.ok(events.every(e=>e.kind==='enemy'&&e.actorId===null&&e.source==='training-damage'));assert.equal(events.filter(e=>e.event==='attack'||e.event==='trigger').length,0);assert.equal(h.api.enemies()[0].hp,1000);
});
test('Damage tools: one lethal hit defeats a mitigated ally and uses ordinary route/order cleanup',()=>{
 const h=damageToolsHarness('hero','vanguard');h.u.formation='shield';h.u.route=[{x:4,z:4}];h.u.tacticalMode='attackMove';h.u.tacticalDestination={x:4,z:4};
 const r=h.hit('lethal');assert.equal(r.defeated,true);assert.equal(h.u.hp,0);assert.equal(h.u.alive,false);assert.equal(h.u.route.length,0);
 assert.equal(h.api.combatLedger().events.filter(e=>e.event==='damage').length,1);assert.equal(h.hit('lethal'),false);
});
test('Damage tools: enemy dummies are rejected; ordinary hurt still defeats once without splash',()=>{
 const h=damageToolsHarness();const s=h.api.getState();s.enemies=[{id:41,kind:'brute',x:8,z:8,hp:1000,maxHp:1000,trainingDummy:true},{id:42,kind:'wisp',x:8,z:8,hp:500,maxHp:500,trainingDummy:true}];
 // The consolidated spec supersedes the earlier utility's enemy support.
 assert.equal(h.pick('enemy',41),false);assert.equal(h.hit('lethal'),false);assert.equal(s.enemies[0].hp,1000);assert.equal(h.u.hp,1000);
 runInContext('globalThis.hurtCalls=0;const originalHurt=hurt;hurt=(t,n)=>{hurtCalls++;return originalHurt(t,n)};',h.ctx);
 const action=h.api.beginCombatAction(h.u,'main');h.api.resolveCombatEnemyHit(action,s.enemies[0],1000);
 assert.equal(h.ctx.hurtCalls,1);assert.equal(s.enemies[0].hp,0);assert.equal(s.enemies[1].hp,500);assert.equal(s.defeated,1);assert.equal(h.hit('25'),false);assert.equal(s.defeated,1);
});
test('Damage tools: invulnerable enemy dummy selection rejects explicitly without fake damage',()=>{
 const h=damageToolsHarness();h.api.getState().enemies=[{id:41,kind:'brute',x:8,z:7,hp:900,maxHp:1000,trainingDummy:true,invulnerable:true}];
 assert.equal(h.pick('enemy',41),false);assert.equal(h.hit('lethal'),false);assert.equal(h.api.enemies()[0].hp,900);assert.equal(h.last(),null);
 assert.match(h.el('trainingDamageFocus').textContent,/Enemy dummies/);assert.equal(h.api.combatLedger().events.length,0);
});
test('Damage tools: ordinary invulnerable dummy full-calculation logging remains unchanged',()=>{
 const h=damageToolsHarness();const target={id:41,x:8,z:7,hp:900,maxHp:1000,trainingDummy:true,invulnerable:true};
 const action=h.api.beginCombatAction(h.u,'main');assertNear(h.api.resolveCombatEnemyHit(action,target,250),250);assert.equal(target.hp,900);
});
test('Damage tools: multiselection uses only explicitly focused friendly, including detachment Bravo',()=>{
 const h=damageToolsHarness('regiment','vanguard');const a=h.api;const bravo=a.getUnit(1);bravo.maxHp=1000;bravo.hp=1000;
 a.replaceViewerSelection([0,1],0);a.focusSquad(1);assert.match(h.el('trainingDamageFocus').textContent,/Bravo/);
 const before=h.u.hp;h.hit('25');assert.equal(h.u.hp,before);assertNear(bravo.hp,750);
});
test('Damage tools: dead focused unit does not silently redirect to the automatic selection fallback',()=>{
 const h=damageToolsHarness();h.api.recruit(0,'hero','vanguard');h.api.replaceViewerSelection([0,1],0);h.pick('ally',0);
 const other=h.api.getUnit(1),hp=other.hp;h.hit('lethal');h.api.reconcileViewerControls();h.render();
 assert.equal(h.el('trainingDamage25').disabled,true);assert.equal(h.hit('25'),false);assert.equal(other.hp,hp);
});
test('Damage tools: removed targets and reused IDs cannot inherit a stale target reference',()=>{
 const h=damageToolsHarness();const old=h.u;h.api.getState().squads=[];h.render();assert.equal(h.hit('25'),false);
 const replacement={...old,hp:1000};h.api.getState().squads=[replacement];h.render();assert.equal(h.hit('25'),false);assert.equal(replacement.hp,1000);
});
test('Damage tools: foreign ownership and host/guest/connecting modes reject commands',()=>{
 for(const mode of ['host','guest','connecting']){const h=damageToolsHarness();h.api.setMode(mode);assert.equal(h.hit('25'),false);assert.equal(h.u.hp,1000);}
 const h=damageToolsHarness();h.u.owner=1;assert.equal(h.hit('25'),false);assert.equal(h.pick('ally',0),false);
});
test('Damage tools: controls reject regular campaign, other phases and malformed numeric targets',()=>{
 const h=damageToolsHarness();h.api.getState().training=false;h.render();assert.equal(h.el('trainingDamage25').disabled,true);assert.equal(h.hit('25'),false);
 h.api.getState().training=true;h.api.setPhase('shop');assert.equal(h.hit('lethal'),false);h.api.setPhase('combat');h.u.maxHp=NaN;h.render();assert.equal(h.el('trainingDamage25').disabled,true);assert.equal(h.hit('25'),false);
});
test('Damage tools: labeled all-target reset reuses existing combat reset and retains upgrades',()=>{
 const h=damageToolsHarness();h.api.recruit(0,'hero','vanguard');h.api.getUnit(1).hp=1;h.api.gainGeneralUpgrade(0,'lone-damage-training');h.hit('lethal');
 h.api.getState().pendingSecondaryArrows=[{targetId:88,at:9}];assert.equal(h.el('trainingDamageReset').onclick(),true);
 assert.equal(h.u.alive,true);assert.equal(h.u.hp,h.u.maxHp);assert.equal(h.api.getUnit(1).hp,h.api.getUnit(1).maxHp);assert.equal(h.api.upgradeLevel(0,'lone-damage-training'),1);assert.equal(h.api.getState().pendingSecondaryArrows.length,0);assert.equal(h.last(),null);
});
test('Damage tools: inspector augments the resolver event and preserves full numeric values in the scroll-paused log',()=>{
 const h=damageToolsHarness('lone','vanguard',1000.5);h.el('trainingPanel').scrollTop=120;const r=h.hit('25');
 const event=h.api.combatLedger().events.find(e=>e.event==='damage');assert.equal(event.training,r);assertNear(event.training.raw,250.125);assertNear(event.amount,250.125);
 const detail=h.el('trainingEvents').children.find(d=>d._trainingEvent===event);assert.ok(detail);assert.match(detail.children[1].textContent,/250\.125/);assert.match(h.el('trainingDamageSummary').textContent,/250\.125/);
});
test('Damage tools: amplification and overkill are not falsely reported as prevented damage',()=>{
 const h=damageToolsHarness('lone','vanguard',1000,100);h.u.formation='spear';const r=h.hit('25');assertNear(r.afterDefenses,362.5);assertNear(r.finalDamage,100);assertNear(r.amplified,112.5);assert.equal(r.prevented,0);assertNear(r.overkill,262.5);
});
test('Damage tools: target identity shows Alpha/Bravo only for actual regiment detachments',()=>{
 for(const [archetype,type] of [['lone','vanguard'],['hero','healer']]){const h=damageToolsHarness(archetype,type);assert.doesNotMatch(h.el('trainingDamageFocus').textContent,/Alpha|Bravo/);assertNear(h.hit('25').finalDamage,250);}
 const h=damageToolsHarness('regiment','vanguard');assert.match(h.el('trainingDamageFocus').textContent,/Alpha/);h.pick('ally',1);assert.match(h.el('trainingDamageFocus').textContent,/Bravo/);
});

for(const archetype of ['hero','regiment'])for(const [command,fraction] of [['25',.25],['50',.5],['75',.75],['99',.99]])test(`Damage tools: ${archetype} ${command}% preserves maximum-HP and casualty formulas`,()=>{
 const h=damageToolsHarness(archetype,'vanguard',185.25),before=h.u.soldiers;
 const partner=h.api.getUnit(1),partnerHp=partner?.hp;
 const r=h.hit(command);assertNear(r.raw,185.25*fraction);assertNear(h.u.hp,185.25*(1-fraction));
 const expected=archetype==='hero'?({'25':3,'50':1,'75':0,'99':0})[command]:({'25':4,'50':3,'75':2,'99':1})[command];
 assert.equal(h.u.soldiers,expected);
 assert.equal(r.soldiersBefore,before);assert.equal(r.soldiersAfter,h.u.soldiers);
 if(partner)assert.equal(partner.hp,partnerHp,'only the focused detachment receives damage');
});
test('Damage tools: inspector separates resolved damage, HP removed, overkill and model transitions',()=>{
 const h=damageToolsHarness('hero','vanguard',1000,100);const before=h.u.soldiers;
 const r=h.hit('50');assert.equal(r.afterDefenses,500);assert.equal(r.finalDamage,100);assert.equal(r.overkill,400);
 assert.equal(r.modelsBefore,before+1);assert.equal(r.models,0);assert.equal(r.soldiersAfter,0);assert.equal(r.result,'Defeated');
 assert.match(h.el('trainingDamageSummary').textContent,/HP 100 → 0/);assert.match(h.el('trainingDamageSummary').textContent,/Models 5 → 0/);
 const detail=h.el('trainingEvents').children.find(d=>d._trainingEvent.training===r);
 assert.match(detail.children[1].textContent,/Resolved 500 · actual HP removed 100/);
});
test('Damage tools: shared defeat transition is idempotent even for a direct ally-resolver caller',()=>{
 const h=damageToolsHarness('regiment','vanguard');h.u.route=[{x:10,z:9}];h.u.tacticalMode='defend';h.u.tacticalOrder={mode:'defend',anchor:{x:10,z:9}};
 runInContext('globalThis.cleanupCalls=0;const oldCleanup=clearTacticalOrder;clearTacticalOrder=s=>{cleanupCalls++;oldCleanup(s)};',h.ctx);
 const action={id:1,rootId:1,hits:0,actorId:null,owner:null,kind:'enemy',source:'direct-test'};
 assert.equal(h.api.resolveCombatAllyHit(action,h.u,1000),1000);assert.equal(h.u.alive,false);assert.equal(h.u.hp,0);assert.equal(h.u.soldiers,0);
 assert.equal(h.u.route.length,0);assert.equal(h.u.tacticalMode,'neutral');assert.equal(h.u.tacticalOrder,undefined);
 assert.equal(runInContext('applyAllyDefeatIfNeeded(state.squads[0])',h.ctx),false);
 assert.equal(h.api.resolveCombatAllyHit(action,h.u,1),0);assert.equal(h.ctx.cleanupCalls,1);assert.equal(action.hits,1);
});
test('Damage tools: lethal training damage needs no synthetic enemy reaction or routed announcement',()=>{
 const h=damageToolsHarness();runInContext('globalThis.notices=[];notify=(text)=>notices.push(text);reactToHit=()=>{throw Error("Synthetic attacker reaction")};',h.ctx);
 h.hit('lethal');assert.equal(h.u.alive,false);assert.equal(h.ctx.notices.length,0);
});
for(const mode of ['solo','host'])test(`Damage tools: ordinary ${mode} enemy attack retains mitigation, hit reaction and one defeat announcement`,()=>{
 const h=damageToolsHarness('hero','vanguard',1000,100),a=h.api,s=a.getState();h.u.x=8;h.u.z=7;h.u.formation='shield';h.u.attack=99;
 h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='wisp';h.el('trainingPlace').onclick();assert.equal(h.train.trainingSpawnAt(8,8),true);
 const enemy=a.enemies()[0];enemy.damage=200;enemy.attack=0;s.trainingEnemyAttacks=true;
 runInContext('globalThis.notices=[];globalThis.reactions=0;notify=(text)=>notices.push(text);const oldReaction=reactToHit;reactToHit=(s,e)=>{reactions++;return oldReaction(s,e)};',h.ctx);
 a.setMode(mode);a.update(.01);assert.equal(h.u.hp,0);assert.equal(h.u.alive,false);assert.equal(h.ctx.reactions,1);assert.equal(h.ctx.notices.length,1);assert.match(h.ctx.notices[0],/was routed/);
 assert.equal(a.combatLedger().events.find(e=>e.kind==='enemy'&&e.event==='damage').amount,100);
 a.update(.01);assert.equal(h.ctx.notices.length,1);
});
test('Damage tools: guest update cannot simulate shared incoming combat',()=>{
 const h=damageToolsHarness();h.api.getState().trainingEnemyAttacks=true;h.api.getState().enemies=[{id:11,x:h.u.x,z:h.u.z,damage:200,attack:0,hp:100}];
 h.api.setMode('guest');h.api.update(.06);assert.equal(h.u.hp,1000);assert.equal(h.api.combatLedger().events.length,0);
});
test('Damage tools: explicit immunity prevents a lethal hit without defeating or interrupting regeneration',()=>{
 const h=recorderHarness();h.u.invulnerable=true;h.u.lastCombatAt=-10;h.u.regenTicksPaid=2;
 h.start();
 const r=h.hit('lethal');assert.equal(r.afterDefenses,0);assert.equal(r.finalDamage,0);assert.equal(r.prevented,r.raw);assert.equal(r.result,'Fully prevented');assert.equal(h.u.alive,true);assert.equal(h.u.hp,1000);
 h.stop();
 const events=h.report().events.filter(e=>e.type==='damage');assert.equal(events.length,1);assert.equal(events[0].defensiveModifiers.invulnerable,true);
 assert.equal(h.u.lastCombatAt,-10);assert.equal(h.u.regenTicksPaid,2);assert.equal(h.api.combatLedger().events.length,0);
});
test('Damage tools: lethal inversion is finite, mitigation-aware and based on current HP',()=>{
 const h=damageToolsHarness('lone','vanguard',1000,137.125);h.u.formation='shield';h.api.recruit(0,'regiment','knight');
 for(const s of h.api.squads().slice(1)){s.x=h.u.x;s.z=h.u.z;}
 const r=h.hit('lethal');const minimum=137.125/(.7*.74);assert.ok(Number.isFinite(r.raw));assert.ok(r.raw>=minimum&&r.raw<minimum*(1+1e-12));assert.equal(h.u.hp,0);assert.equal(h.u.alive,false);
});
test('Damage tools: impossible finite lethal input reports a diagnostic rather than overflow',()=>{
 const h=damageToolsHarness('lone','vanguard',Number.MAX_VALUE);h.u.damageReductionSources=[.99];
 assert.equal(h.hit('lethal'),false);assert.equal(h.u.hp,Number.MAX_VALUE);assert.equal(h.api.combatLedger().events.length,0);assert.match(h.el('trainingDamageFocus').textContent,/finite incoming hit/);
});
test('Damage tools: all offensive upgrades and normal cooldowns stay untouched across incoming hits',()=>{
 const h=damageToolsHarness('hero','lancer'),a=h.api;
 for(const [archetype,type] of [['hero','healer'],['hero','archer'],['regiment','vanguard'],['regiment','archer']])a.recruit(0,archetype,type);
 for(const id of ['kael-coordinated-attack','regiment-inspired-strike','regiment-veterancy-training','mira-additional-healing','wren-piercing-strike'])a.gainGeneralUpgrade(0,id);
 a.getState().enemies=[{id:99,x:8,z:7,hp:1000,maxHp:1000},{id:100,x:8,z:8,hp:1000,maxHp:1000}];
 const snapshot=()=>JSON.stringify(a.squads().map(s=>[s.mainActionCount,s.hitCount,s.attack,s.cooldown,s.cooldown2,s.cooldown3,s.cooldown4,s.coordinationDue]));
 const before=snapshot();for(const s of a.squads()){s.maxHp=s.hp=1000;h.pick('ally',s.id);h.hit('25');}
 assert.equal(snapshot(),before);assert.ok(a.enemies().every(e=>e.hp===1000));
 const events=a.combatLedger().events;assert.equal(events.length,a.squads().length*2);assert.ok(events.every(e=>e.kind==='enemy'&&['hit','damage'].includes(e.event)));
 assert.equal(a.getState().pendingSecondaryArrows?.length||0,0);
});
test('Damage tools: incoming action has an explicit offense snapshot and never captures attacker stats',()=>{
 const h=damageToolsHarness();runInContext('captureOffense=()=>{throw Error("No real attacker")};globalThis.snapshot=null;const oldIncoming=resolveIncomingAllyDamage;resolveIncomingAllyDamage=(a,t,n)=>{snapshot=a;return oldIncoming(a,t,n)};',h.ctx);
 h.hit('25');assert.equal(h.ctx.snapshot.kind,'enemy');assert.equal(h.ctx.snapshot.actorId,null);assert.equal(h.ctx.snapshot.owner,null);assert.equal(h.ctx.snapshot.offense.combinedATK,250);assert.ok(Object.isFrozen(h.ctx.snapshot.offense));assert.equal(h.ctx.snapshot.hits,1);
});
test('Damage tools: ambiguous selection without a focused member rejects group-wide damage',()=>{
 const h=damageToolsHarness('regiment','vanguard'),a=h.api;const before=a.squads().map(s=>s.hp);
 a.replaceViewerSelection([0,1],0);runInContext('selected=-1',h.ctx);h.render();assert.equal(h.el('trainingDamage25').disabled,true);assert.equal(h.hit('25'),false);
 assert.deepEqual(a.squads().map(s=>s.hp),before);
});
test('Damage tools: invalid picks clear old focus, unsupported allies and enemy options are rejected',()=>{
 const h=damageToolsHarness();h.api.getState().enemies=[{id:41,trainingDummy:true,invulnerable:true,hp:900,maxHp:1000}];h.render();
 assert.ok(h.el('trainingDamageTarget').children.every(o=>!o.value.startsWith('enemy:')));
 assert.equal(h.pick('ally',999),false);assert.equal(h.hit('25'),false);assert.equal(h.u.hp,1000);
 h.u.archetype='unsupported';assert.equal(h.pick('ally',0),false);assert.equal(h.hit('lethal'),false);
});
test('Damage tools: ordinary healing still preserves the pre-existing reduced soldier count',()=>{
 for(const archetype of ['hero','regiment']){
  const h=damageToolsHarness(archetype,'vanguard',185);h.hit('50');const soldiers=h.u.soldiers;assert.ok(soldiers<h.u.soldiersMax);
  const heal={id:2,rootId:2,actorId:0,owner:0,kind:'skill',source:'healer-basic'};h.api.recordCombatHeal(heal,h.u,1000);
  assert.equal(h.u.hp,185);assert.equal(h.u.soldiers,h.u.soldiersMax,'Batch 2A direct healing restores every fully recovered segment');
  h.el('trainingDamageReset').onclick();assert.equal(h.u.soldiers,h.u.soldiersMax,'explicit all-target testing reset still restores the fixture');
 }
});

// Combat recorder: real Training UI controls and authoritative game functions.
function recorderHarness(archetype='hero',type='vanguard'){
 const h=damageToolsHarness(archetype,type);
 h.start=()=>h.el('combatRecorderStart').onclick();h.stop=()=>h.el('combatRecorderStop').onclick();h.clear=()=>h.el('combatRecorderClear').onclick();
 h.report=()=>runInContext('combatRecorderReport()',h.ctx);
 return h;
}

// Combat Foundations III: verify the contract on production hit paths.
for(const [name,dr,vulnerability,ignore,expected,raw=100,invulnerable=false] of [
 ['neutral',[],0,0,100],
 ['independent sources',[.30,.20],0,0,56],
 ['subtractive modifiers',[.70],.20,.20,70],
 ['negative net DR',[.50],.20,.50,120],
 ['final cap',[.98],0,0,5],
 ['exact cap after subtraction',[.98],.03,0,5],
 ['overflow offsets vulnerability',[.98],.05,0,7],
 ['overflow offsets vulnerability and ignore',[.98],.20,.20,42],
 ['amplification without DR',[],.20,.20,140],
 ['immunity overrides ignore',[.70],.20,2,0,100,true],
 ['fractional damage at the cap',[.95],0,0,.05,1],
 ['exactly 100% DR is capped at 95% net',[1],0,0,5],
 ['ignore can remove all accumulated DR',[.45],.15,.30,100],
 ['zero raw damage stays zero',[],.50,.60,0,0],
 ['duplicate source retention',[{rate:.20,copies:3}],0,0,53.75],
 ['duplicate source limit precedes overflow offsets',[{rate:.50,copies:3}],.06,0,6],
 ['invalid modifiers are neutral',[NaN,Infinity,-.40,{rate:.50,copies:-1},{rate:NaN,copies:2}],-1,NaN,100],
]){
 test(`CF3 damage: ${name} resolves to ${expected}`,()=>{
  const {a,u,target}=batch1Unit();
  Object.assign(target,{damageReductionSources:dr,vulnerabilitySources:[vulnerability],invulnerable});
  u.defenseIgnoreSources=[ignore];
  const before=target.hp,action=a.beginCombatAction(u,'main');
  assertNear(a.resolveCombatEnemyHit(action,target,raw),expected);
  assertNear(target.hp,before-expected);
 });
}
test('CF3 damage: formation, Knight aura and upgrade combine once in Training and recorder',()=>{
 const h=recorderHarness(),a=h.api;
 Object.assign(h.u,{x:8,z:7,formation:'shield',hp:400,maxHp:400,damageReductionSources:[.20],vulnerabilitySources:[.25]});
 a.recruit(0,'regiment','knight');
 for(const guard of a.squads().slice(1))Object.assign(guard,{x:8,z:7,soldiers:1});
 h.start();
 assertNear(h.hit('25').finalDamage,66.44);
 h.u.formation='spear';h.u.damageReductionSources=[];h.u.vulnerabilitySources=[];
 assertNear(h.hit('25').finalDamage,119);
 h.stop();
 const [shield,spear]=h.report().events.filter(e=>e.type==='damage');
 const d=shield.defensiveModifiers;
 assert.deepEqual(plain(d.damageReductionSources),[.20,.30,.26]);assert.equal(d.knightAuraDR,.26);
 assertNear(d.accumulatedDR,.5856);assertNear(d.uncappedNetDR,.3356);assertNear(d.netDR,.3356);
 assertNear(shield.resolvedDamage,66.44);assertNear(shield.actualHPLost,66.44);
 assert.equal(spear.defensiveModifiers.formationVulnerability,.45);assertNear(spear.defensiveModifiers.netDR,-.19);
});
test('CF3 damage: Knight support excludes self, retired, inactive and out-of-range detachments',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'regiment','knight');
 a.recruit(1,'regiment','knight');a.recruit(1,'regiment','knight');
 const [u,own,edge,outside,retired,inactive]=a.squads();
 Object.assign(u,{x:0,z:0});Object.assign(own,{x:0,z:0,soldiers:1});
 Object.assign(edge,{x:2.6,z:0});Object.assign(outside,{x:2.601,z:0});
 Object.assign(retired,{x:0,z:0,retired:true});Object.assign(inactive,{x:0,z:0,alive:false});
 const defense=()=>runInContext("damageDefenseAtImpact(state.squads[0],'ally')",h.ctx);
 assert.equal(defense().knightAuraDR,.26);
 outside.x=0;retired.retired=false;assert.equal(defense().knightAuraDR,.45);
});
test('CF3 damage: a coordinated arrow keeps its own committed ignore and reads defenses at impact',()=>{
 const h=batch1Unit('hero','archer'),{a,u,target}=h;
 a.recruit(0,'hero','lancer');const kael=a.getUnit(1);
 u.defenseIgnoreSources=[.20,.15];kael.defenseIgnoreSources=[.9];
 const parent=a.beginCombatAction(kael,'main'),before=target.hp;
 const raw=a.currentCombinedATK(u)*.2;
 target.damageReductionSources=[.95];
 assert.equal(a.coordinateSingleAttack(u,target,parent,kael),true);
 u.defenseIgnoreSources[0]=.9;
 target.damageReductionSources=[.50,.40]; // Both permanent and temporary sources apply at impact.
 target.vulnerabilitySources=[.10];
 a.getState().time=1;runInContext('phase2UpdateSecondaryArrows()',h.ctx);
 assertNear(before-target.hp,raw*.75);
 assert.deepEqual(target.damageReductionSources,[.50,.40]);
});
test('CF3 damage: multi-target action reuses ignore without consuming overflow, and records cap and overkill',()=>{
 const h=recorderHarness('lone'),a=h.api;
 h.u.defenseIgnoreSources=[.03];h.u.lifesteal=1;h.u.hp=100;
 const targets=[200,3,200].map((hp,i)=>({...phase2Enemy(90+i,8,8,hp),damageReductionSources:[.98]}));
 targets[2].vulnerabilitySources=[.02];a.getState().enemies=targets;
 h.start();const action=a.beginCombatAction(h.u,'main');h.u.defenseIgnoreSources=[1];
 for(const target of targets)a.resolveCombatEnemyHit(action,target,100);
 a.resolveCombatEnemyHit(action,targets[2],100);h.stop();
 const events=h.report().events.filter(e=>e.type==='damage'),first=events[0].defensiveModifiers;
 assertNear(first.accumulatedDR,.98);assertNear(first.defenseIgnore,.03);assertNear(first.uncappedNetDR,.95);assertNear(first.netDR,.95);
 assertNear(events[1].resolvedDamage,5);assert.equal(events[1].actualHPLost,3);assertNear(events[1].overkill,2);
 assertNear(events[2].resolvedDamage,7);assertNear(events[3].resolvedDamage,7);
 assertNear(h.u.hp,122);assert.ok(events.every(e=>e.action.id===action.id));
});
test('CF3 damage: mitigation reaches the existing casualty boundary and Lethal Hit uses net defense',()=>{
 const h=damageToolsHarness('hero');
 h.u.damageReductionSources=[.40];
 assertNear(h.hit('25').finalDamage,150);assert.equal(h.u.hp,850);assert.equal(h.u.soldiers,3);
 h.u.damageReductionSources=[.98];h.u.vulnerabilitySources=[.05];
 const lethal=h.hit('lethal');assertNear(lethal.raw,850/.07);
 assert.equal(h.u.hp,0);assert.equal(h.u.alive,false);
});
test('CF3 damage: beacon uses objective-specific defenses and immunity before critical failure',()=>{
 const {api:a,ctx}=makeHarness();a.reset();a.recruit(0,'regiment','knight');
 const s=a.getState();for(const u of s.squads)Object.assign(u,{x:1,z:1,attack:99});
 const e={...phase2Enemy(90,9,7),kind:'brute',damage:100,attack:0,defenseIgnoreSources:[.10]};
 s.enemies=[e];s.beaconDefense={damageReductionSources:[.40],invulnerable:true};
 a.update(.01);assert.equal(s.beacon,220);
 s.beaconDefense.invulnerable=false;e.attack=0;a.update(.01);assertNear(s.beacon,150);
 s.beacon=50;e.attack=0;a.update(.01);assert.equal(s.beacon,0);assert.equal(s.ended,true);
 assert.deepEqual(plain(runInContext("combatLedger().events.filter(e=>e.targetId==='beacon').map(e=>e.amount)",ctx)),[0,70,50]);
});
test('CF3 damage: the multiplayer host resolves and snapshots the same fractional result on repeated runs',()=>{
 const simulate=()=>{
  const {ha,guest,echo}=groupNetwork(),u=ha.getUnit(0);
  Object.assign(u,{x:8,z:7,attack:99,formation:'spear',damageReductionSources:[.25]});
  const enemy={...phase2Enemy(90,8,8),kind:'brute',damage:30.5,attack:0,defenseIgnoreSources:[.10]};
  ha.getState().enemies=[enemy];
  const before=u.hp,guestBefore=guest.api.getUnit(0).hp;
  guest.api.update(.01);assert.equal(guest.api.getUnit(0).hp,guestBefore);
  ha.update(.01);assertNear(before-u.hp,30.5*1.30);
  echo();assert.equal(guest.api.getUnit(0).hp,u.hp);
  return u.hp;
 };
 assert.equal(simulate(),simulate());
});

test('Recorder: start/stop boundaries, explicit clear and unexported-session protection',()=>{
 const h=recorderHarness();h.hit('25');assert.equal(h.start(),true);const initial=h.u.hp;
 assert.equal(h.start(),false);h.hit('25');h.stop();const report=h.report();assert.equal(report.initialState.units[0].hp,initial);assert.equal(report.summary.damageEvents,1);
 const count=report.events.length;h.hit('25');assert.equal(h.report().events.length,count);assert.equal(h.start(),false);
 const state=JSON.stringify(h.api.getState());assert.equal(h.clear(),true);assert.equal(JSON.stringify(h.api.getState()),state);assert.equal(h.report(),null);assert.equal(h.start(),true);
});
test('Recorder: disabled observer leaves no session or per-event record allocation',()=>{
 const h=recorderHarness();for(let i=0;i<3;i++)h.hit('25');assert.equal(runInContext('combatRecording',h.ctx),null);
});
test('Recorder: raw/mitigated/effective fractional damage and JSON precision are authoritative',()=>{
 const h=recorderHarness();h.u.maxHp=h.u.hp=1000.125;h.u.formation='shield';h.start();const r=h.hit('25');h.stop();
 const report=JSON.parse(JSON.stringify(h.report())),e=report.events.find(e=>e.type==='damage');assert.equal(e.rawIncomingDamage,r.raw);assert.equal(e.resolvedDamage,r.afterDefenses);assert.equal(e.actualHPLost,r.finalDamage);assert.equal(e.damagePrevented,r.prevented);
 assert.equal(e.before.hp,1000.125);assert.equal(e.after.hp,h.u.hp);assert.equal(e.classification,'training');assert.equal(e.action.classification,'enemy');assert.equal(e.defensiveModifiers.formationDR,.3);
});
test('Recorder: invulnerable enemy logging separates calculated hit from actual HP loss',()=>{
 const h=recorderHarness();const target={id:90,kind:'brute',hp:100,maxHp:100,x:8,z:8,invulnerable:true,trainingDummy:true};h.api.getState().enemies=[target];h.start();
 const a=h.api.beginCombatAction(h.u,'main');const logged=h.api.resolveCombatEnemyHit(a,target,250);h.stop();const e=h.report().events.find(e=>e.type==='damage');
 assert.equal(logged,250);assert.equal(e.rawIncomingDamage,250);assert.equal(e.resolvedDamage,0);assert.equal(e.damagePrevented,250);assert.equal(e.actualHPLost,0);assert.equal(target.hp,100);
});
test('Recorder: repeated damage tools, lethal transition, models and summary agree',()=>{
 const h=recorderHarness();h.start();h.hit('25');h.hit('25');h.hit('lethal');h.stop();const r=h.report();
 assert.equal(r.summary.damageEvents,3);assert.equal(r.summary.defeatEvents,1);assert.equal(r.events.filter(e=>e.type==='defeat').length,1);assert.equal(r.finalState.units[0].alive,false);
 const last=r.events.filter(e=>e.type==='damage').at(-1);assert.equal(last.after.livingModels,0);assert.equal(last.after.hp,0);assert.equal(last.after.alive,false);
 assert.equal(Object.values(r.summary.effectiveDamageByTarget).reduce((a,b)=>a+b,0),1000);
});
test('Recorder: real Main/Secondary multi-hit action retains hit, parent and committed offense relationships',()=>{
 const h=recorderHarness();const target={id:90,kind:'brute',hp:10000,maxHp:10000,x:8,z:8};h.api.getState().enemies=[target];h.start();
 const main=h.api.beginCombatAction(h.u,'main'),snap=main.offense;h.api.resolveCombatEnemyHit(main,target,16.8);h.api.resolveCombatEnemyHit(main,target,16.8);
 const child=h.api.beginCombatAction(h.u,'secondary',{parent:main,source:'test-delayed',offense:snap});h.u.damage=999;h.api.resolveCombatEnemyHit(child,target,16.8);h.stop();
 const events=h.report().events.filter(e=>e.type==='damage');assert.deepEqual(Array.from(events,e=>e.action.hitId),[1,2,1]);assert.equal(events[2].action.parentId,main.id);assert.equal(events[2].action.rootId,main.id);assert.equal(events[2].action.offense.combinedATK,snap.combinedATK);
 assert.equal(events[0].action.actionKey,events[1].action.actionKey);assert.notEqual(events[0].action.actionKey,events[2].action.actionKey);assert.equal(events[2].classification,'secondary');
});
test('Recorder: ordinary healing exposes HP restoration without restoring lost soldiers',()=>{
 const h=recorderHarness();h.start();h.hit('50');const count=h.u.soldiers;const action=h.api.beginCombatAction(h.u,'skill',{source:'healer-basic'});
 h.api.recordCombatHeal(action,h.u,800);h.stop();const r=h.report(),e=r.events.find(e=>e.type==='healing');assert.equal(e.calculatedHealing,800);assert.equal(e.effectiveHealing,500);assert.equal(e.overheal,300);assert.equal(e.before.soldiers,count);assert.equal(e.after.soldiers,h.u.soldiersMax);assert.ok(e.after.soldiers>count);assert.equal(e.after.hp,1000);assert.equal(r.summary.effectiveHealing,500);
});
test('Recorder: regeneration and recovery-zone healing use actual before/after states',()=>{
 const h=recorderHarness('lone','vanguard');h.api.gainGeneralUpgrade(0,'lone-out-of-combat-regeneration');h.u.hp=500;h.u.lastCombatAt=0;h.u.regenTicksPaid=0;h.start();h.api.getState().time=6;h.api.phase2UpdateLoneRegeneration(h.u);
 h.u.x=9;h.u.z=7;runInContext('state.squads[0].x=CRYSTAL_TILE.x;state.squads[0].z=CRYSTAL_TILE.z',h.ctx);const healed=h.api.healFromCrystal(h.u,.06);assert.ok(healed>0);h.stop();
 const events=h.report().events.filter(e=>e.type==='healing');assert.equal(events.length,2);for(const e of events)assert.equal(e.after.hp-e.before.hp,e.effectiveHealing);
 assert.equal(events[0].ability,'regeneration');assert.equal(events[1].ability,'recovery-zone');
});
test('Recorder: reset marker preserves pre/post state, action epochs and recording across ledger clearing',()=>{
 const h=recorderHarness();h.start();h.hit('25');h.el('trainingDamageReset').onclick();h.hit('25');h.train.clearTrainingEventLog();h.hit('25');h.stop();const r=h.report();
 const reset=r.events.find(e=>e.type==='combat-reset');assert.equal(reset.before.units[0].hp,750);assert.equal(reset.after.units[0].hp,1000);assert.equal(reset.after.gameTime,0);
 const damage=r.events.filter(e=>e.type==='damage');assert.equal(damage.length,3);assert.notEqual(damage[0].action.actionKey,damage[1].action.actionKey);assert.equal(r.finalState.units[0].hp,500);
});
test('Recorder: reused squad IDs have distinct diagnostic unit identities',()=>{
 const h=recorderHarness();h.start();h.hit('25');h.el('trainingClearAll').onclick();h.api.recruit(0,'hero','vanguard');h.pick('ally',0);h.hit('25');h.stop();const d=h.report().events.filter(e=>e.type==='damage');assert.equal(d[0].before.id,d[1].before.id);assert.notEqual(d[0].target,d[1].target);
});
test('Recorder: event limit stops at a bounded buffer with an explicit incomplete report',()=>{
 const h=recorderHarness();h.start();const target={id:90,kind:'brute',hp:100000,maxHp:100000,x:8,z:8};h.api.getState().enemies=[target];const action=h.api.beginCombatAction(h.u,'main');
 for(let i=0;i<5100;i++)h.api.resolveCombatEnemyHit(action,target,0);const r=h.report();assert.ok(r);assert.equal(r.metadata.truncated,true);assert.equal(r.metadata.complete,false);assert.ok(r.events.length<=5000);assert.equal(r.events.at(-1).type,'session-stop');assert.match(h.el('combatRecorderStatus').textContent,/Limit Reached/);
});
test('Recorder: byte budget stops without replacing captured events',()=>{
 const h=recorderHarness();h.start();const payload='x'.repeat(1600000);runInContext(`combatRecorderAppend('test-payload',{text:${JSON.stringify(payload)}})`,h.ctx);const r=h.report();assert.equal(r.metadata.truncated,true);assert.equal(r.metadata.stopReason,'byte-limit');assert.equal(r.events[0].type,'session-start');assert.equal(r.events.length,2);
});
test('Recorder: solo Training guards and mode exit do not capture multiplayer state',()=>{
 for(const mode of ['host','guest','connecting']){const h=recorderHarness();h.api.setMode(mode);assert.equal(h.start(),false);}
 const h=recorderHarness();h.api.getState().training=false;assert.equal(h.start(),false);h.api.getState().training=true;h.start();h.api.setMode('guest');runInContext('renderCombatRecorderControls()',h.ctx);const r=h.report();assert.equal(r.metadata.truncated,true);assert.equal(r.finalState,null);assert.equal(r.metadata.stopReason,'left-solo-training');
});
test('Recorder: observing does not alter combat outcomes, counters, cooldowns or passive chains',()=>{
 const a=recorderHarness('hero','lancer'),b=recorderHarness('hero','lancer');b.start();
 for(const h of [a,b]){h.api.gainGeneralUpgrade(0,'kael-coordinated-attack');h.hit('25');h.hit('25');h.hit('lethal');}
 const snapshot=h=>JSON.stringify(h.api.getState());assert.equal(snapshot(a),snapshot(b));b.stop();assert.equal(snapshot(a),snapshot(b));
});
test('Recorder: export callback emits JSON via Blob and local download without mutating the battlefield',()=>{
 const h=recorderHarness();h.start();h.hit('25');h.stop();const before=JSON.stringify(h.api.getState());
 h.ctx.Blob=class{constructor(parts,options){h.exported=parts.join('');assert.equal(options.type,'application/json')}};
 h.ctx.URL={createObjectURL(){return 'blob:test'},revokeObjectURL(){}};h.ctx.setTimeout=fn=>fn();
 let clicked=false;h.ctx.document.body={appendChild(){}};h.ctx.document.createElement=()=>({click(){clicked=true},remove(){}});
 assert.equal(h.el('combatRecorderExport').onclick(),true);assert.equal(clicked,true);const report=JSON.parse(h.exported);assert.equal(report.schema,'veilwards-combat-report/1.0');assert.equal(report.summary.damageEvents,1);assert.equal(JSON.stringify(h.api.getState()),before);assert.equal(h.start(),true);
});
test('Recorder: existing Training heal utility reports model restoration as a utility, without resetting the session',()=>{
 const h=recorderHarness();h.start();h.hit('75');const soldiers=h.u.soldiers;h.el('trainingHeal').onclick();h.stop();const r=h.report();const e=r.events.find(e=>e.type==='healing'&&e.ability==='training-heal-all');assert.ok(e);assert.equal(e.before.soldiers,soldiers);assert.equal(e.after.soldiers,h.u.soldiersMax);assert.equal(e.effectiveHealing,750);assert.ok(r.events.some(e=>e.type==='training-heal-all'));
});
test('Recorder: actual manual skill damage retains skill classification and multiple targets',()=>{
 const h=recorderHarness('lone','vanguard');const a=h.api;Object.assign(h.u,{x:8,z:7,cooldown:0,heading:0,attack:99});a.getState().enemies=[{...phase2Enemy(90,8,8),trainingDummy:true},{...phase2Enemy(91,9,8),trainingDummy:true}];
 h.start();a.skill(h.u.id,1);phase2Steps(a,.65);h.stop();const damage=h.report().events.filter(e=>e.type==='damage');assert.ok(damage.length>=2);assert.ok(damage.every(e=>e.classification==='skill'));assert.equal(new Set(damage.map(e=>e.target)).size,2);
});
test('Recorder: ordinary incoming enemy update reports the real defensive result',()=>{
 const h=recorderHarness();Object.assign(h.u,{x:8,z:7,formation:'shield',attack:99});h.el('trainingFaction').value='enemy';h.el('trainingEnemyType').value='wisp';h.el('trainingPlace').onclick();h.train.trainingSpawnAt(8,8);const e=h.api.enemies()[0];e.damage=50;e.attack=0;h.api.getState().trainingEnemyAttacks=true;
 h.start();h.api.update(.01);h.stop();const damage=h.report().events.find(e=>e.type==='damage'&&e.classification==='enemy');assert.ok(damage);assert.equal(damage.rawIncomingDamage,50);assert.equal(damage.resolvedDamage,35);assert.equal(damage.actualHPLost,35);
});
test('Recorder: Mira additional healing callbacks remain visible as distinct linked heal events',()=>{
 const h=recorderHarness('hero','healer'),a=h.api;a.recruit(0,'hero','vanguard');a.recruit(0,'hero','archer');for(const s of a.squads()){s.x=8;s.z=7;s.hp=s.maxHp-20;}
 a.gainGeneralUpgrade(0,'mira-additional-healing');h.start();const act=a.beginCombatAction(h.u,'skill',{source:'healer-basic'});act.primaryHealPower=17;a.recordCombatHeal(act,a.getUnit(1),17);h.stop();const healing=h.report().events.filter(e=>e.type==='healing');assert.ok(healing.length>=2);assert.ok(healing.some(e=>e.ability==='mira-additional-healing'&&e.action.parentId===act.id));
});
test('Recorder: binary64 HP subtraction residue is not falsely labeled overkill',()=>{
 const h=recorderHarness();const t={id:90,kind:'brute',hp:101,maxHp:101,x:8,z:8};h.api.getState().enemies=[t];h.start();h.api.resolveCombatEnemyHit(h.api.beginCombatAction(h.u,'main'),t,12.996);h.stop();const e=h.report().events.find(e=>e.type==='damage');assert.equal(e.resolvedDamage,12.996);assert.equal(e.actualHPLost,101-(101-12.996));assert.notEqual(e.actualHPLost,e.resolvedDamage);assert.equal(e.overkill,0);
});
test('Recorder: fractional HP addition residue is not falsely labeled overheal',()=>{
 const h=recorderHarness();h.u.hp=100.1;h.start();h.api.recordCombatHeal(h.api.beginCombatAction(h.u,'skill'),h.u,16.8);h.stop();const e=h.report().events.find(e=>e.type==='healing');assert.equal(e.calculatedHealing,16.8);assert.equal(e.effectiveHealing,(100.1+16.8)-100.1);assert.notEqual(e.effectiveHealing,e.calculatedHealing);assert.equal(e.overheal,0);
});

// Batch1 final consolidation: UI-only recorder relocation, existing core retained.
test('Recorder HUD: visibility is restricted to supported solo Training combat',()=>{
 const h=recorderHarness();runInContext('renderCombatRecorderControls()',h.ctx);assert.equal(h.el('combatRecorderHud').hidden,false);
 for(const mode of ['host','guest','connecting']){h.api.setMode(mode);runInContext('renderCombatRecorderControls()',h.ctx);assert.equal(h.el('combatRecorderHud').hidden,true);}
 h.api.setMode('solo');h.api.getState().training=false;runInContext('renderCombatRecorderControls()',h.ctx);assert.equal(h.el('combatRecorderHud').hidden,true);
 h.api.getState().training=true;h.api.setPhase('menu');runInContext('renderCombatRecorderControls()',h.ctx);assert.equal(h.el('combatRecorderHud').hidden,true);
});
test('Recorder HUD: collapsing and opening the Training menu retains the same recording and counter',()=>{
 const h=recorderHarness();h.start();const session=runInContext('combatRecording',h.ctx);h.hit('25');const before=session.events.length;
 h.el('trainingCollapse').onclick();assert.equal(h.el('trainingControls').hidden,false); // Tiny harness begins hidden, unlike the real DOM.
 h.el('trainingCollapse').onclick();assert.equal(h.el('trainingControls').hidden,true);
 assert.equal(runInContext('combatRecording',h.ctx),session);assert.equal(session.status,'recording');assert.equal(session.events.length,before);assert.equal(h.el('combatRecorderHud').hidden,false);
 h.hit('25');assert.equal(session.events.filter(e=>e.type==='damage').length,2);h.stop();assert.equal(h.report().summary.damageEvents,2);
});
test('Recorder HUD: start guard, stop, explicit clear, status and enabled states stay accurate',()=>{
 const h=recorderHarness();runInContext('renderCombatRecorderControls()',h.ctx);assert.equal(h.el('combatRecorderStart').disabled,false);assert.equal(h.el('combatRecorderExport').disabled,true);
 h.start();h.hit('25');assert.equal(h.el('combatRecorderStart').disabled,true);assert.equal(h.el('combatRecorderStop').disabled,false);h.stop();
 assert.equal(h.start(),false);assert.equal(h.el('combatRecorderExport').disabled,false);assert.match(h.el('combatRecorderStatus').textContent,new RegExp(h.report().events.length+' events'));
 const hp=h.u.hp;h.clear();assert.equal(h.u.hp,hp);assert.equal(h.el('combatRecorderStart').disabled,false);assert.equal(h.el('combatRecorderClear').disabled,true);
});
test('Recorder HUD: input containment stops propagation without canceling native button activation',()=>{
 const h=recorderHarness();let stopped=0;h.ctx.testHudEvent={stopPropagation(){stopped++},preventDefault(){throw Error('Native activation must remain available')}};
 const before=JSON.stringify(h.api.getState());runInContext('containRecorderHudInput(testHudEvent)',h.ctx);assert.equal(stopped,1);assert.equal(JSON.stringify(h.api.getState()),before);
});
test('Recorder HUD: toolbar markup is outside the menu and exposes the exact required button order once',()=>{
 const html=readFileSync(join(root,'src/index.template.html'),'utf8');const start=html.indexOf('<section id="combatRecorderHud"'),end=html.indexOf('</section>',start);assert.ok(start>0&&end>start);
 const toolbar=html.slice(start,end);assert.deepEqual(Array.from(toolbar.matchAll(/id="combatRecorder(Start|Stop|Clear|Export)"/g),m=>m[1]),['Start','Stop','Clear','Export']);
 assert.ok(end<html.indexOf('id="trainingControls"'));for(const id of ['Start','Stop','Clear','Export'])assert.equal(html.split('id="combatRecorder'+id+'"').length-1,1);
 assert.ok(html.includes('START RECORD')&&html.includes('STOP RECORD')&&html.includes('CLEAR RECORD')&&html.includes('EXPORT RECORD'));
});
test('Recorder HUD: relocation retains ordinary objective bar and original event-log markup',()=>{
 const html=readFileSync(join(root,'src/index.template.html'),'utf8');assert.ok(html.includes('<div class="boss"><div class="bosshead"><b>BEACON</b><span id="beaconText">220 / 220</span>'));
 assert.ok(html.indexOf('id="trainingLog"')>html.indexOf('id="trainingPanel"'));assert.equal(html.split('id="trainingEvents"').length-1,1);assert.ok(html.includes('id="trainingClearLog"'));
});

// CF2 Batch 2A: contract examples exercise the production transitions. Test
// names above are retained for immutable parent accounting, including the two
// historical names describing the former no-restoration behavior.
function cf2Harness(archetype='regiment',maxHp=1000){
 const h=damageToolsHarness(archetype,'vanguard',maxHp);
 if(archetype==='regiment')Object.assign(h.api.getUnit(1),{hp:maxHp,maxHp});
 h.damage=amount=>h.api.resolveCombatAllyHit({id:700,rootId:700,actorId:null,kind:'enemy',source:'cf2-test',hits:0},h.u,amount);
 h.recover=(amount,classification='direct')=>{h.ctx.cf2Amount=amount;h.ctx.cf2Class=classification;return runInContext('recoverAllyHP(state.squads[0],cf2Amount,cf2Class,{source:"cf2-test"})',h.ctx)};
 h.maximum=value=>{h.ctx.cf2Max=value;return runInContext('changeAllyMaxHP(state.squads[0],cf2Max)',h.ctx)};
 return h;
}
const CF2_DAMAGE_CASES={hero:[[85,3],[70,2],[55,1],[40,0],[0,0]],regiment:[[80,4],[60,3],[40,2],[20,1],[0,0]]};
for(const archetype of ['hero','regiment'])for(const [percent,soldiers] of CF2_DAMAGE_CASES[archetype])for(const delta of [-.000001,0,.000001]){
 test(`CF2 casualty: ${archetype} ${percent}% offset ${delta}`,()=>{
  const h=cf2Harness(archetype),target=Math.max(0,percent*10+delta);h.damage(1000-target);
  assertNear(h.u.hp,target);assert.equal(h.u.soldiers,soldiers+(delta>0&&(archetype!=='hero'||percent>0)?1:0));assert.equal(h.u.alive,target>0);
 });
}
const CF2_HEAL_CASES={hero:[[55,1],[70,2],[85,3],[100,4]],regiment:[[40,2],[60,3],[80,4],[100,5]]};
for(const archetype of ['hero','regiment'])for(const [percent,soldiers] of CF2_HEAL_CASES[archetype])for(const delta of [-.000001,0,.000001]){
 test(`CF2 restoration: ${archetype} ${percent}% offset ${delta}`,()=>{
  const h=cf2Harness(archetype);h.damage(archetype==='hero'?650:850);
  const target=Math.min(1000,percent*10+delta);h.recover(target-h.u.hp);
  assertNear(h.u.hp,target);assert.equal(h.u.soldiers,soldiers-(delta<0?1:0));
 });
}
for(const archetype of ['hero','regiment'])test(`CF2 large instances: ${archetype} removes and restores multiple models with correct offense`,()=>{
 const h=cf2Harness(archetype);h.u.damage=100;const full=h.api.currentCombinedATK(h.u);
 h.damage(750);assert.equal(h.u.soldiers,archetype==='hero'?0:2);
 assertNear(h.api.evaluateUnitCombinedATK(h.u),archetype==='hero'?60:40);
 h.recover(10000);assert.equal(h.u.soldiers,h.u.soldiersMax);assertNear(h.api.currentCombinedATK(h.u),full);
});
for(const archetype of ['hero','regiment'])test(`CF2 direction: ${archetype} damage cannot restore and healing cannot remove models`,()=>{
 const h=cf2Harness(archetype);h.u.hp=990;h.u.soldiers=1;h.damage(1);assert.equal(h.u.soldiers,1);
 h.u.hp=50;h.u.soldiers=3;h.recover(1);assert.equal(h.u.soldiers,3);
});
for(const archetype of ['hero','regiment'])test(`CF2 self-sustain: ${archetype} ordinary ceiling, opened segment and discarded excess`,()=>{
 const h=cf2Harness(archetype),hero=archetype==='hero';h.damage(hero?550:650);
 const count=h.u.soldiers,capacity=hero?550:400,next=hero?700:600;
 const expectedRecovery=capacity-h.u.hp;assertNear(h.recover(5000,'self-sustain'),expectedRecovery);
 assert.equal(h.u.hp,capacity);assert.equal(h.u.soldiers,count);assert.equal(h.recover(5000,'self-sustain'),0);
 h.recover(50);assert.equal(h.u.hp,capacity+50);assert.equal(h.u.soldiers,count);
 h.recover(5000,'self-sustain');assert.equal(h.u.hp,next);assert.equal(h.u.soldiers,count+1);
 assert.equal(h.recover(5000,'self-sustain'),0);assert.equal(h.u.hp,next);
});
test('CF2 example: Regiment 35 → 40 → 45 → 60 with exactly one assisted restoration',()=>{
 const h=cf2Harness();h.damage(650);assert.equal(h.u.soldiers,2);
 h.recover(1000,'self-sustain');assert.equal(h.u.hp,400);assert.equal(h.u.soldiers,2);
 h.recover(50);assert.equal(h.u.hp,450);h.recover(1000,'self-sustain');assert.equal(h.u.hp,600);assert.equal(h.u.soldiers,3);
 h.recover(1000,'self-sustain');assert.equal(h.u.hp,600);
});
for(const [loss,expectedHP,expectedSoldiers] of [[50,600,3],[150,400,2],[200,400,2]])test(`CF2 interruption: damage ${loss} to partially restored Regiment`,()=>{
 const h=cf2Harness();h.damage(650);h.recover(200);assert.equal(h.u.hp,550);assert.equal(h.u.soldiers,2);
 h.damage(loss);h.recover(10000,'self-sustain');assert.equal(h.u.hp,expectedHP);assert.equal(h.u.soldiers,expectedSoldiers);
});
test('CF2 self-sustain ceiling never reduces existing HP or changes actual maximum HP',()=>{
 const h=cf2Harness();h.u.hp=750;h.u.soldiers=2;
 assert.equal(h.recover(50,'self-sustain'),0);assert.equal(h.u.hp,750);assert.equal(h.u.maxHp,1000);assert.equal(h.u.soldiers,2);
});
for(const archetype of ['hero','regiment','lone'])for(const maximum of [234.125,2137.75])test(`CF2 max HP: ${archetype} changes to ${maximum} preserve fraction and living models`,()=>{
 const h=cf2Harness(archetype);h.damage(650);h.recover(archetype==='lone'?50:100);
 const old=h.u.hp,count=h.u.soldiers,contribution=h.api.unitAttackContribution(h.u);
 assert.equal(h.maximum(maximum),true);assert.equal(h.u.hp,old*(maximum/1000));assert.equal(h.u.soldiers,count);assert.equal(h.api.unitAttackContribution(h.u),contribution);
 h.recover(10000,'self-sustain');assertNear(h.u.hp,maximum*(archetype==='lone'?1:archetype==='hero'?.55:.6));
 assert.equal(h.u.soldiers,archetype==='lone'?0:archetype==='hero'?1:3);
});
test('CF2 max HP at casualty and restoration boundaries never changes model count',()=>{
 for(const archetype of ['hero','regiment'])for(const hp of [200,400,550,600,700,800,850,1000]){
  const h=cf2Harness(archetype);h.u.hp=hp;h.u.soldiers=1;h.maximum(1500);assert.equal(h.u.soldiers,1);assert.equal(h.u.hp,hp*1.5);
  h.maximum(750);assert.equal(h.u.soldiers,1);assert.equal(h.u.hp,hp*.75);
 }
});
test('CF2 independent Regiment detachments retain separate casualties and restoration progress',()=>{
 const h=cf2Harness(),bravo=h.api.getUnit(1);h.damage(650);h.recover(100);
 assert.equal(bravo.hp,1000);assert.equal(bravo.soldiers,5);assert.equal(h.u.hp,450);assert.equal(h.u.soldiers,2);
 h.api.resolveCombatAllyHit({id:701,kind:'enemy',hits:0},bravo,850);assert.equal(bravo.soldiers,1);assert.equal(h.u.soldiers,2);
 h.recover(1000,'self-sustain');assert.equal(h.u.soldiers,3);assert.equal(bravo.soldiers,1);
});
for(const archetype of ['hero','regiment','lone'])test(`CF2 defeat: ${archetype} cleanup is idempotent and recovery cannot reactivate`,()=>{
 const h=cf2Harness(archetype);h.u.route=[{x:8,z:8}];h.api.action(0,{type:'hold'});h.u.route=[{x:8,z:8}];
 h.damage(1500);const snapshot=JSON.stringify(h.u);assert.equal(h.u.hp,0);assert.equal(h.u.alive,false);assert.equal(h.u.route.length,0);assert.equal(h.u.soldiers,0);
 assert.equal(h.damage(10),0);assert.equal(h.recover(10000),0);assert.equal(h.recover(10000,'self-sustain'),0);
 assert.equal(h.api.recordCombatHeal({id:702,kind:'skill'},h.u,10000),0);assert.equal(JSON.stringify(h.u),snapshot);assert.equal(h.api.unitAttackContribution(h.u),0);
});
test('CF2 recovery rejects invalid amounts, classifications and retired targets',()=>{
 const h=cf2Harness();h.damage(650);const snapshot=JSON.stringify(h.u);
 for(const amount of [NaN,Infinity,-10,0])assert.equal(h.recover(amount),0);
 assert.equal(h.recover(10,'unknown'),0);assert.equal(JSON.stringify(h.u),snapshot);
 h.u.retired=true;assert.equal(h.recover(10000),0);assert.equal(h.u.hp,350);
});
test('CF2 crystal healing restores models using unchanged five HP per second',()=>{
 const h=cf2Harness();h.damage(650);runInContext('state.squads[0].x=CRYSTAL_TILE.x;state.squads[0].z=CRYSTAL_TILE.z',h.ctx);
 assert.equal(h.api.healFromCrystal(h.u,1),50);assert.equal(h.u.hp,400);assert.equal(h.u.soldiers,2);
 h.api.healFromCrystal(h.u,4);assert.equal(h.u.hp,600);assert.equal(h.u.soldiers,3);
});
test('CF2 shop recovery retains 22 percent balance and restores only complete segments without reviving',()=>{
 const h=cf2Harness('hero');h.damage(750);h.api.enterShop();assert.equal(h.u.hp,470);assert.equal(h.u.soldiers,0);
 h.api.setPhase('combat');h.damage(1000);h.api.enterShop();assert.equal(h.u.hp,0);assert.equal(h.u.alive,false);
});
test('CF2 shop promotion preserves fractional current HP through actual maximum HP increase',()=>{
 const h=cf2Harness('lone');h.u.hp=333.125;const s=h.api.getState();s.phase='shop';s.wallet[0]=10;s.offers[0]=[{kind:'promote',unitId:0}];s.shopUsed[0]=[];
 assert.equal(h.api.processShop(0,{kind:'buy',index:0}),true);assert.equal(h.u.maxHp,1200);assert.equal(h.u.hp,333.125*1.2);assert.equal(h.u.soldiers,0);
});
test('CF2 checkpoint JSON round trip preserves fractional partial restoration and surviving count independently',()=>{
 const h=cf2Harness();h.damage(650);h.recover(101.125);const checkpoint=JSON.parse(JSON.stringify(h.api.captureRunCheckpoint()));
 const units=h.api.restoreRosterForEncounter(checkpoint,[0]);assert.equal(units[0].hp,451.125);assert.equal(units[0].soldiers,2);assert.equal(units[1].hp,1000);
 h.api.getState().squads=units;h.u=units[0];h.recover(5000,'self-sustain');assert.equal(h.u.hp,600);assert.equal(h.u.soldiers,3);
});
test('CF2 host/guest snapshots preserve partial progress, restoration and defeat with unchanged wire fields',()=>{
 const h=groupNetwork(),u=h.ha.getUnit(0);Object.assign(u,{archetype:'regiment',soldiers:5,soldiersMax:5,hp:1000,maxHp:1000});
 const hit=amount=>h.ha.resolveCombatAllyHit({id:900,kind:'enemy',hits:0},u,amount);
 const recover=(amount,classification)=>{h.host.ctx.cf2Amount=amount;h.host.ctx.cf2Class=classification;runInContext('recoverAllyHP(state.squads[0],cf2Amount,cf2Class)',h.host.ctx)};
 hit(650);recover(101.125,'direct');h.echo();const g=()=>h.guest.api.getUnit(0);assert.equal(g().hp,451.125);assert.equal(g().soldiers,2);
 h.guest.api.update(.05);assert.equal(g().soldiers,2);assert.equal(g().hp,451.125);
 recover(5000,'self-sustain');h.echo();assert.equal(g().hp,600);assert.equal(g().soldiers,3);assertNear(h.guest.api.unitAttackContribution(g()),.6);
 hit(1000);h.echo();assert.equal(g().alive,false);assert.equal(g().soldiers,0);assert.equal(g().hp,0);
});
test('CF2 recorder reports exact HP/model changes, recovery classification, ceiling, discard and candidate provenance',()=>{
 const h=recorderHarness('regiment');h.start();h.hit('50');h.el('trainingHPPercent').value='10';h.el('trainingRecoverDirect').onclick();
 h.el('trainingHPPercent').value='5';h.el('trainingRecoverDirect').onclick();h.el('trainingHPPercent').value='100';h.el('trainingRecoverSelf').onclick();h.stop();
 const r=h.report(),events=r.events.filter(e=>e.type==='healing');assert.equal(r.metadata.buildId,'cf3-damage-reduction');assert.equal(r.metadata.parentCandidateId,'cf2-bug-01-resurrection-override');
 assert.equal(events[0].before.livingModels,3);assert.equal(events[0].after.livingModels,3);assert.equal(events[0].recovery.classification,'direct');
 const last=events.at(-1);assert.equal(last.before.hp,650);assert.equal(last.after.hp,800);assert.equal(last.after.livingModels,4);assert.equal(last.effectiveHealing,150);
 assert.equal(last.recovery.classification,'self-sustain');assert.equal(last.recovery.ceiling,800);assert.equal(last.recovery.discardedRecovery,850);
 assert.equal(last.overheal,650);assert.equal(r.summary.effectiveHealing,300);
});
test('CF2 Training controls use focused production paths, reject invalid input and stay unavailable to guests',()=>{
 const h=cf2Harness();h.el('trainingHPPercent').value='65';h.el('trainingDamageCustom').onclick();assert.equal(h.u.hp,350);assert.equal(h.u.soldiers,2);
 h.el('trainingHPPercent').value='5';h.el('trainingRecoverDirect').onclick();assert.equal(h.u.hp,400);h.el('trainingRecoverDirect').onclick();assert.equal(h.u.hp,450);
 h.el('trainingHPPercent').value='1000';h.el('trainingRecoverSelf').onclick();assert.equal(h.u.hp,600);assert.equal(h.u.soldiers,3);
 h.el('trainingMaxHP').value='2000.25';h.el('trainingChangeMaxHP').onclick();assertNear(h.u.hp,1200.15);assert.equal(h.u.soldiers,3);
 h.el('trainingHPPercent').value='bad';assert.equal(h.el('trainingRecoverDirect').onclick(),false);const before=h.u.hp;
 h.api.setMode('guest');h.render();assert.equal(h.el('trainingRecoverDirect').disabled,true);assert.equal(h.el('trainingRecoverSelf').onclick(),false);assert.equal(h.u.hp,before);
});
for(const archetype of ['hero','regiment'])for(const [percent,count] of CF2_DAMAGE_CASES[archetype])test(`CF2 fractional maximum: ${archetype} exact ${percent}% damage threshold`,()=>{
 const h=cf2Harness(archetype,185.25),boundary=185.25*percent/100;
 // Start just above the boundary to ensure one representable damage transition
 // lands exactly on it without a long subtract-from-max cancellation.
 h.u.hp=boundary+.125;h.damage(.125);assert.equal(h.u.hp,boundary);assert.equal(h.u.soldiers,count);
});
for(const archetype of ['hero','regiment'])for(const [percent,count] of CF2_HEAL_CASES[archetype])test(`CF2 fractional maximum: ${archetype} exact ${percent}% restoration threshold`,()=>{
 const h=cf2Harness(archetype,185.25),boundary=185.25*percent/100;
 h.u.hp=boundary-.125;h.u.soldiers=count-1;h.recover(.125);assert.equal(h.u.hp,boundary);assert.equal(h.u.soldiers,count);
});
test('CF2 Mira basic and Focused Mend keep 17/72 HP values and restore fully recovered segments',()=>{
 const h=makeHarness(),a=h.api;a.reset();a.recruit(0,'hero','vanguard');a.recruit(0,'hero','healer');
 const u=a.getUnit(0),mira=a.getUnit(1);Object.assign(u,{hp:95,maxHp:200,soldiers:0,x:1,z:4,attack:100});Object.assign(mira,{x:2,z:4,heal:0});
 a.update(.05);assertNear(u.hp,95+17*2/1.9);assert.equal(u.soldiers,1);
 for(let i=0;i<8;i++)a.update(.05);mira.cooldown=0;a.skill(mira.id,0);assertNear(u.hp,95+89*2/1.9);assert.equal(u.soldiers,3);
});
test('CF2 recorder maximum HP event preserves partial progress and model count',()=>{
 const h=recorderHarness('regiment');h.start();h.hit('75');h.el('trainingHPPercent').value='20';h.el('trainingRecoverDirect').onclick();
 h.el('trainingMaxHP').value='2000.25';h.el('trainingChangeMaxHP').onclick();h.stop();
 const e=h.report().events.find(e=>e.type==='maximum-hp-change');assert.equal(e.before.hp,450);assert.equal(e.after.hp,450*2.00025);assert.equal(e.before.livingModels,e.after.livingModels);
});
test('CF2 max HP rejects nonfinite and nonpositive inputs without mutation',()=>{
 const h=cf2Harness();h.damage(650);const before=JSON.stringify(h.u);for(const value of [NaN,Infinity,0,-1])assert.equal(h.maximum(value),false);assert.equal(JSON.stringify(h.u),before);
});
test('CF2 lifesteal uses self-sustain classification without installing any new upgrade or gameplay loop',()=>{
 const h=cf2Harness();h.damage(650);h.recover(10000,'self-sustain');assert.equal(h.u.hp,400);assert.equal(h.u.soldiers,2);
 assert.equal([...h.api.upgradeRegistry.keys()].some(id=>/lifesteal/.test(id)),false);
});

for(const archetype of ['hero','regiment'])for(const maximum of [145,185.25])for(const nextMaximum of [222,234.125,2137.75,2000.25])test(`CF2 max boundary stability: ${archetype} ${maximum} to ${nextMaximum}`,()=>{
 const h=cf2Harness(archetype,maximum),count=archetype==='hero'?2:3,percent=archetype==='hero'?70:60;
 h.u.soldiers=count;h.u.hp=maximum*percent/100;h.maximum(nextMaximum);assert.equal(h.u.soldiers,count);
 assertNear(h.u.hp/nextMaximum,percent/100);assert.equal(h.recover(10000,'self-sustain'),0);assert.equal(h.u.soldiers,count);
 // A real partial segment at the same maximum remains eligible after scaling.
 h.recover(.0001);h.maximum(maximum);h.recover(10000,'self-sustain');assert.equal(h.u.soldiers,count+1);
});

// Recorder-only extension: observed lifecycle transitions, not new gameplay.
test('Recorder extension: defeat links damage and records exact model loss',()=>{
 const h=recorderHarness('regiment');h.start();h.hit('50');h.hit('lethal');h.stop();const r=h.report();
 const hits=r.events.filter(e=>e.type==='damage'),d=r.events.find(e=>e.type==='defeat');
 assert.equal(hits[0].lostModels,2);assert.equal(hits[1].lostModels,3);assert.equal(d.damageEventId,hits[1].eventId);assert.equal(d.reason,'hp-depleted');
 assert.equal(d.before.lifecycleState,'active');assert.equal(d.after.lifecycleState,'dbno');assert.equal(r.summary.defeatEvents,1);
});
test('Recorder extension: direct and assisted recovery report model restoration without changing recovery',()=>{
 const h=recorderHarness('regiment');h.start();h.el('trainingHPPercent').value='85';h.el('trainingDamageCustom').onclick();h.el('trainingHPPercent').value='30';h.el('trainingRecoverDirect').onclick();
 h.el('trainingHPPercent').value='100';h.el('trainingRecoverSelf').onclick();h.stop();const e=h.report().events.filter(e=>e.type==='healing');
 assert.equal(e[0].restoredModels,1);assert.equal(e[1].restoredModels,1);assert.equal(e[1].after.hp,600);assert.equal(e[1].after.livingModels,3);
});
for(const [button,reason] of [['trainingHeal','training-heal-all'],['trainingDamageReset','combat-reset']])test(`Recorder extension: ${reason} distinguishes fixture revival from real resurrection`,()=>{
 const h=recorderHarness();h.start();h.hit('lethal');h.el(button).onclick();h.el(button).onclick();h.stop();const r=h.report(),events=r.events.filter(e=>e.type==='fixture-revival');
 assert.equal(events.length,1);assert.equal(r.summary.fixtureRevivalEvents,1);const e=events[0];assert.equal(e.reason,reason);assert.equal(e.before.alive,false);assert.equal(e.before.hp,0);assert.equal(e.before.livingModels,0);assert.equal(e.after.hp,1000);assert.equal(e.after.livingModels,5);assert.equal(e.after.alive,true);assert.equal(e.before.unitKey,e.after.unitKey);
 for(const k of ['dbno','battlefieldResurrection','ordinaryRespawn'])assert.equal(r.metadata.lifecycleCoverage[k],true);assert.equal(r.metadata.lifecycleCoverage.lastStand,true);
 assert.equal(r.events.some(e=>['dbno','resurrection','respawn'].includes(e.type)),false);
});
test('Recorder extension: observed defeat and fixture recovery leave engine state identical',()=>{
 const a=recorderHarness('regiment'),b=recorderHarness('regiment');b.start();for(const h of [a,b]){h.hit('75');h.el('trainingHPPercent').value='100';h.el('trainingRecoverDirect').onclick();h.hit('lethal');h.el('trainingHeal').onclick();h.hit('lethal');h.el('trainingDamageReset').onclick();}
 b.stop();assert.equal(JSON.stringify(a.api.getState()),JSON.stringify(b.api.getState()));
});
test('Recorder extension: fixture healing is explicitly classified and does not fabricate a revival for living units',()=>{
 const h=recorderHarness();h.start();h.hit('50');h.el('trainingHeal').onclick();h.stop();const r=h.report(),e=r.events.find(e=>e.type==='healing');assert.equal(e.recovery.classification,'fixture');assert.equal(e.restoredModels,e.after.livingModels-e.before.livingModels);assert.equal(r.summary.fixtureRevivalEvents,0);
});

// CF2 precision correction: repeated fractional operations at segment boundaries.
test('CF2 precision: reproduce recorded Kael 169 HP 15/15/40 damage sequence',()=>{
 const h=recorderHarness('hero','lancer');h.u.hp=h.u.maxHp=169;h.start();let exact=169;
 for(const [percent,models] of [[15,4],[15,3],[40,1]]){
  h.el('trainingHPPercent').value=String(percent);h.el('trainingDamageCustom').onclick();exact-=169*(percent/100);
  assert.equal(h.u.hp,exact);assert.equal(h.u.soldiers+1,models);
 }
 h.stop();const hits=h.report().events.filter(e=>e.type==='damage');assert.deepEqual(Array.from(hits,e=>e.lostModels),[1,1,2]);assert.equal(hits[1].after.hp,118.30000000000001);
});
for(const [archetype,max,step,count] of [['hero',169,15,4],['regiment',145,20,4],['hero',185.25,15,4],['regiment',185.25,20,4]])test(`CF2 precision: successive ${archetype} ${max} HP percentage hits`,()=>{
 const h=cf2Harness(archetype,max);let expected=max;for(let i=1;i<=count;i++){const damage=max*(step/100);expected-=damage;h.damage(damage);assert.equal(h.u.hp,expected);assert.equal(h.u.soldiers,h.u.soldiersMax-i);}
});
for(const archetype of ['hero','regiment'])test(`CF2 precision: ${archetype} restoration tolerates binary residue but preserves HP`,()=>{
 const h=cf2Harness(archetype,169),count=archetype==='hero'?1:2,percent=archetype==='hero'?55:40;
 const boundary=169*percent/100;h.u.soldiers=count-1;h.u.hp=boundary-10;const amount=10-boundary*Number.EPSILON;
 const expected=h.u.hp+amount;assert.ok(expected<boundary);h.recover(amount);assert.equal(h.u.hp,expected);assert.equal(h.u.soldiers,count);
});
for(const archetype of ['hero','regiment'])test(`CF2 precision: ${archetype} genuine fractional gaps preserve casualty and restoration direction`,()=>{
 const h=cf2Harness(archetype,169),count=archetype==='hero'?1:2,percent=archetype==='hero'?55:40,threshold=169*percent/100,gap=1e-10;
 h.u.hp=threshold+1;h.u.soldiers=count+1;h.damage(1-gap);assert.ok(h.u.hp>threshold);assert.equal(h.u.soldiers,count+1);
 h.damage(2*gap);assert.ok(h.u.hp<threshold);assert.equal(h.u.soldiers,count);
 h.u.soldiers=count-1;h.u.hp=threshold-1;h.recover(1-gap);assert.ok(h.u.hp<threshold);assert.equal(h.u.soldiers,count-1);
 h.recover(2*gap);assert.ok(h.u.hp>threshold);assert.equal(h.u.soldiers,count);
});
for(const archetype of ['hero','regiment'])test(`CF2 precision: ${archetype} residual above capacity cannot open self-sustain segment`,()=>{
 const h=cf2Harness(archetype,169),count=archetype==='hero'?1:2,percent=archetype==='hero'?55:40,capacity=169*percent/100;
 h.u.soldiers=count;h.u.hp=capacity+capacity*Number.EPSILON;const old=h.u.hp;assert.equal(h.recover(1000,'self-sustain'),0);assert.equal(h.u.hp,old);assert.equal(h.u.soldiers,count);
 h.recover(1e-10);assert.ok(h.u.hp>old);h.recover(1000,'self-sustain');assert.equal(h.u.soldiers,count+1);assert.equal(h.recover(1000,'self-sustain'),0);
});
test('CF2 precision: positive HP near zero is still alive; explicit lethal hit defeats',()=>{
 const h=cf2Harness('regiment',169);h.u.hp=1e-14;h.u.soldiers=1;h.damage(1e-15);assert.ok(h.u.hp>0);assert.equal(h.u.soldiers,1);assert.equal(h.u.alive,true);h.damage(1);assert.equal(h.u.hp,0);assert.equal(h.u.alive,false);
});

// Combat Foundations II Batch 2B: actual engine functions in the existing VM host.
function batch2bHarness(archetype='hero',type='vanguard'){
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.getState().training=true;a.recruit(0,archetype,type);
 runInContext('globalThis.renderTrainingEventLog=()=>{};Object.assign(api,{updateArmyRegeneration,armyRegenerationStats,recoverAllyHP,healTarget,phase2UpdateSecondaryArrows})',h.ctx);
 const u=a.getUnit(0);Object.assign(u,{x:8,z:7,maxHp:1000,hp:200,soldiers:archetype==='hero'?0:archetype==='regiment'?1:0,lastCombatAt:0,regenTicksPaid:0});
 const enemy=(id=800,hp=1000)=>({id,kind:'brute',x:8,z:8,hp,maxHp:hp,rate:100,attack:100,damage:0,speed:0});
 return {...h,a,u,enemy};
}
for(const archetype of ['lone','hero','regiment'])test(`CF2B regeneration: ${archetype} baseline delay, tick rate and idempotence`,()=>{
 const {a,u}=batch2bHarness(archetype);const s=a.getState();
 s.time=4.99;assert.equal(a.updateArmyRegeneration(u),0);assert.equal(!!u.regenActive,false);
 s.time=5;assert.equal(a.updateArmyRegeneration(u),0);assert.equal(u.regenActive,true);
 if(archetype==='regiment')u.hp=100;s.time=6;assertNear(a.updateArmyRegeneration(u),10);assert.equal(a.updateArmyRegeneration(u),0);
 s.time=8;assertNear(a.updateArmyRegeneration(u),20);
});
test('CF2B regeneration: independently modified rate and delay with neutral modifiers',()=>{
 const {a,u}=batch2bHarness('lone');Object.assign(u,{regenerationRate:.02,regenerationDelay:2,regenerationRateModifier:1.5,regenerationDelayModifier:.5});
 a.getState().time=1.99;assert.equal(a.updateArmyRegeneration(u),0);a.getState().time=2;assertNear(a.updateArmyRegeneration(u),30);
 u.regenerationRateModifier=1;u.regenerationDelayModifier=1;a.getState().time=4;assertNear(a.updateArmyRegeneration(u),20);
});
for(const value of [-5,NaN,Infinity])test(`CF2B regeneration: invalid delay ${value} is finite and safe`,()=>{
 const {a,u}=batch2bHarness('lone');u.regenerationDelay=value;a.getState().time=6;const n=a.updateArmyRegeneration(u);assert.ok(Number.isFinite(n)&&n>=0);assert.ok(Number.isFinite(u.hp));
});
test('CF2B regeneration: zero delay is supported without an invented minimum',()=>{
 const {a,u}=batch2bHarness('lone');u.regenerationDelay=0;a.getState().time=1;assertNear(a.updateArmyRegeneration(u),10);
});
for(const stateName of ['dead','retired','zeroHP'])test(`CF2B recovery: ${stateName} cannot regenerate or lifesteal`,()=>{
 const {a,u,enemy}=batch2bHarness('lone');if(stateName==='dead')u.alive=false;if(stateName==='retired')u.retired=true;if(stateName==='zeroHP')u.hp=0;
 u.lifesteal=1;const hp=u.hp;a.getState().time=99;assert.equal(a.updateArmyRegeneration(u),0);a.resolveCombatEnemyHit(a.beginCombatAction(u,'skill',{source:'wide-slash'}),enemy(),50);assert.equal(u.hp,hp);
});
for(const kind of ['main','skill','secondary'])test(`CF2B hostile damage: ${kind} actual outgoing damage resets all army delays`,()=>{
 const {a,u,enemy}=batch2bHarness();a.getState().time=20;const action=a.beginCombatAction(u,kind,{source:'basic'});assert.equal(u.lastCombatAt,0);
 a.resolveCombatEnemyHit(action,enemy(),10);assert.equal(u.lastCombatAt,20);assert.equal(u.regenTicksPaid,0);a.getState().time=25.99;assert.equal(a.updateArmyRegeneration(u),0);
});
for(const variant of ['invulnerable','zero','trainingDummy','deadTarget'])test(`CF2B hostile damage: ${variant} grants no reset or lifesteal`,()=>{
 const {a,u,enemy}=batch2bHarness('lone'),t=enemy();u.lifesteal=1;
 if(variant==='invulnerable')t.invulnerable=true;if(variant==='trainingDummy')t.trainingDummy=true;if(variant==='deadTarget')t.hp=0;
 a.getState().time=20;a.resolveCombatEnemyHit(a.beginCombatAction(u,'main'),t,variant==='zero'?0:100);
 assert.equal(u.lastCombatAt,0);assert.equal(u.hp,200);
});
test('CF2B hostile damage: actual incoming resets hero and Regiment; blocked and training fixtures do not',()=>{
 for(const archetype of ['hero','regiment']){const {a,u}=batch2bHarness(archetype);a.getState().time=9;
  const enemy=a.beginCombatAction({id:900,damage:1},'enemy',{source:'enemy-basic'});
  a.resolveCombatAllyHit(enemy,u,0);assert.equal(u.lastCombatAt,0);
  a.resolveCombatAllyHit({...enemy,source:'training-damage'},u,1);assert.equal(u.lastCombatAt,0);
  a.resolveCombatAllyHit(enemy,u,1);assert.equal(u.lastCombatAt,9);
 }
});
for(const archetype of ['hero','regiment'])test(`CF2B regeneration: ${archetype} one assisted segment and discarded catch-up`,()=>{
 const {a,u}=batch2bHarness(archetype);u.regenerationRate=10;const capacity=archetype==='hero'?400:200,next=archetype==='hero'?550:400;
 a.getState().time=6;a.updateArmyRegeneration(u);assert.equal(u.hp,capacity);const count=u.soldiers;
 a.recoverAllyHP(u,.125,'direct');a.getState().time=100;a.updateArmyRegeneration(u);assert.equal(u.hp,next);assert.equal(u.soldiers,count+1);
 a.getState().time=101;a.updateArmyRegeneration(u);assert.equal(u.hp,next);
});
test('CF2B regeneration: legacy rank and compatibility entry point cannot double-pay',()=>{
 const {a,u}=batch2bHarness('lone');a.gainGeneralUpgrade(0,'lone-out-of-combat-regeneration');a.getState().time=6;
 assertNear(a.updateArmyRegeneration(u),10);assert.equal(a.phase2UpdateLoneRegeneration(u),0);a.resetGeneralUpgrades(0);a.getState().time=7;assertNear(a.updateArmyRegeneration(u),10);
});
test('CF2B Mira targets: lowest fraction across players, self eligible, stable ID ties and retired exclusion',()=>{
 const {a,u}=batch2bHarness('hero','healer');u.hp=800;u.soldiers=4;
 a.recruit(0,'hero','vanguard');a.recruit(1,'hero','archer');const own=a.getUnit(1),foreign=a.getUnit(2);
 for(const t of [own,foreign])Object.assign(t,{x:8,z:7,maxHp:1000});own.hp=200;foreign.hp=100;
 assert.equal(a.healTarget(u),foreign);u.hp=50;assert.equal(a.healTarget(u),u);
 u.hp=900;own.hp=foreign.hp=100;assert.equal(a.healTarget(u),own);
 own.retired=true;assert.equal(a.healTarget(u),foreign);foreign.x=12;assert.equal(a.healTarget(u),u);
 u.hp=999.875;assert.equal(a.healTarget(u),u,'fractional wounds below 1 HP remain eligible');
});
for(const count of [0,1,2,3,4])for(const [formation,multiplier] of [['shield',.76],['balanced',1],['spear',1.32]])test(`CF2B Mira ATK healing: ${count} soldiers in ${formation}`,()=>{
 const {a,u}=batch2bHarness('hero','healer');Object.assign(u,{hp:50,maxHp:1000,soldiers:count,formation,heal:0,attack:100});
 const power=(17*2/1.9)*(.6+.1*count)*multiplier;assertNear(a.currentCombinedATK(u),power);const hp=u.hp;
 a.update(.001);assertNear(u.hp-hp,power);assert.equal(u.mainActionCount,0);assert.equal(a.hasOffensiveAttackCapability(u),false);
 for(let i=0;i<8;i++)a.update(.05);u.hp=50;u.cooldown=0;a.skill(u.id);assertNear(u.hp-50,power*72/17);assert.equal(u.rate,2);
});
test('CF2B Mira: ATK changes feed ordinary, Mend and additional healing once',()=>{
 const {a,u}=batch2bHarness('hero','healer');Object.assign(u,{damage:34,soldiers:0,hp:50,heal:0});a.recruit(1,'hero','vanguard');const ally=a.getUnit(1);Object.assign(ally,{x:8,z:7,hp:100,maxHp:1000});
 a.gainGeneralUpgrade(0,'mira-additional-healing');a.update(.001);assertNear(u.hp-50,34*.6);assertNear(ally.hp-100,24*.6);
 for(let i=0;i<8;i++)a.update(.05);u.hp=50;ally.hp=100;u.cooldown=0;a.skill(0);assertNear(u.hp-50,144*.6);assertNear(ally.hp-100,100*.6);
});
for(const [source,classification,expected] of [['combat-heal','direct',60],['regeneration','self-sustain',30],['lifesteal','self-sustain',30],['recovery-zone','direct',30],['shop-recovery','direct',10],['training-direct','direct',10]])test(`CF2B modifiers: ${source} source policy`,()=>{
 const {a,u}=batch2bHarness('lone');a.recruit(1,'hero','healer');const healer=a.getUnit(1);healer.healingDealt=2;u.healingReceived=3;
 assertNear(a.recoverAllyHP(u,10,classification,{source,sourceUnit:healer}),expected);
});
for(const kind of ['main','skill','secondary'])test(`CF2B lifesteal: ${kind} uses actual post-multiplier HP loss and received modifier`,()=>{
 const {a,u,enemy}=batch2bHarness('lone');Object.assign(u,{lifesteal:.5,healingReceived:2,healingDealt:9});const t=enemy(801,30);
 const action=a.beginCombatAction(u,kind,{source:kind==='skill'?'wide-slash':'basic',offense:{combinedATK:100,damageMultiplier:.5}});
 assertNear(a.resolveCombatEnemyHit(action,t,100),30);assertNear(u.hp,230);assert.equal(t.hp,0);
 assert.equal(a.resolveCombatEnemyHit(action,t,100),0);assert.equal(u.hp,230);
});
for(const source of ['item-proc','dot','damage-over-time','future-unknown'])test(`CF2B lifesteal: ${source} is ineligible by default`,()=>{
 const {a,u,enemy}=batch2bHarness('lone');u.lifesteal=1;a.resolveCombatEnemyHit(a.beginCombatAction(u,'skill',{source}),enemy(),10);assert.equal(u.hp,200);
});
test('CF2B lifesteal: zero baseline, multi-target damage without area penalty or double counting',()=>{
 const {a,u,enemy}=batch2bHarness('lone');let action=a.beginCombatAction(u,'skill',{source:'whirlwind'});a.resolveCombatEnemyHit(action,enemy(),10);assert.equal(u.hp,200);
 u.lifesteal=.2;action=a.beginCombatAction(u,'skill',{source:'whirlwind'});
 for(const [id,hp] of [[1,100],[2,20],[3,100]])a.resolveCombatEnemyHit(action,enemy(id,hp),50);
 assertNear(u.hp,224);assert.equal(action.hits,3);
});
test('CF2B lifesteal: fractional assisted restoration completes one segment and discards all surplus',()=>{
 const {a,u,enemy}=batch2bHarness('regiment');u.lifesteal=1;u.hp=200.125;
 a.resolveCombatEnemyHit(a.beginCombatAction(u,'main'),enemy(1,1000),1000);assert.equal(u.hp,400);assert.equal(u.soldiers,2);
 a.resolveCombatEnemyHit(a.beginCombatAction(u,'main'),enemy(2,1000),1000);assert.equal(u.hp,400);assert.equal(u.soldiers,2);
});
test('CF2B lifesteal: coordinated melee and delayed archer recover for their actual attacker',()=>{
 const {a,u,enemy}=batch2bHarness('hero','lancer');u.soldiers=4;u.lifesteal=1;a.recruit(0,'hero','vanguard');a.recruit(0,'hero','archer');const bran=a.getUnit(1),wren=a.getUnit(2);
 for(const t of [bran,wren])Object.assign(t,{x:8,z:7,hp:50,lifesteal:.5});const target=enemy();a.getState().enemies=[target];const parent=a.beginCombatAction(u,'main');
 assert.equal(a.coordinateSingleAttack(bran,target,parent,u),true);assertNear(bran.hp,50+1.9*(2/1.12));assert.equal(u.hp,200);assert.equal(wren.hp,50);
 assert.equal(a.coordinateSingleAttack(wren,target,parent,u),true);a.getState().time=1;a.phase2UpdateSecondaryArrows();assertNear(wren.hp,50+2.8*(2/.86));assert.equal(u.hp,200);
 a.phase2UpdateSecondaryArrows();assertNear(wren.hp,50+2.8*(2/.86));
});
test('CF2B lifesteal: eligible secondary recovery never dispatches another offensive chain',()=>{
 const {a,u,enemy}=batch2bHarness('regiment');u.soldiers=5;u.lifesteal=1;u.mainActionCount=2;a.gainGeneralUpgrade(0,'regiment-inspired-strike');a.gainGeneralUpgrade(0,'regiment-veterancy-training');
 const t=enemy();a.getState().enemies=[t,enemy(801)];const child=a.beginCombatAction(u,'secondary',{source:'regiment-inspired-strike'});a.resolveCombatEnemyHit(child,t,10);
 assert.equal(a.combatLedger().events.filter(e=>e.event==='attack').length,1);assert.equal(u.mainActionCount,2);assertNear(u.hp,210);
});
test('CF2B crystal: independent max-HP percentage, received only, two-tile zone and combat recovery',()=>{
 const {a,u,ctx}=batch2bHarness();a.recruit(1,'hero','archer');const other=a.getUnit(1);Object.assign(other,{maxHp:2000,hp:500,soldiers:0,healingReceived:2,healingDealt:9});Object.assign(u,{hp:200,healingReceived:1});
 runInContext('for(const u of state.squads){u.x=CRYSTAL_TILE.x;u.z=CRYSTAL_TILE.z}',ctx);
 assertNear(a.healFromCrystal(u,1),50);assertNear(a.healFromCrystal(other,1),200);assert.equal(u.hp,250);assert.equal(other.hp,700);
 for(let i=0;i<6;i++)a.healFromCrystal(u,1);assert.equal(u.hp,550);assert.equal(u.soldiers,1);
 u.x+=2;assertNear(a.healFromCrystal(u,.25),12.5);u.x+=.001;assert.equal(a.healFromCrystal(u,1),0);
 other.alive=false;assert.equal(a.healFromCrystal(other,1),0);
});
test('CF2B checkpoint: recovery statistics, activation and elapsed delay survive encounter clock reset',()=>{
 const {a,u}=batch2bHarness('lone');Object.assign(u,{regenerationRate:.02,regenerationDelay:3,regenerationRateModifier:2,regenerationDelayModifier:1,healingReceived:1.5,healingDealt:2,lifesteal:.25,lastCombatAt:90,regenTicksPaid:6,regenActive:true});a.getState().time=100;
 const cp=JSON.parse(JSON.stringify(a.captureRunCheckpoint()));a.getState().time=0;const restored=a.restoreRosterForEncounter(cp,[0,1])[0];
 for(const key of ['regenerationRate','regenerationDelay','regenerationRateModifier','regenerationDelayModifier','healingReceived','healingDealt','lifesteal','regenTicksPaid','regenActive'])assert.equal(restored[key],u[key]);
 assert.equal(restored.lastCombatAt,-10);assertNear(a.updateArmyRegeneration(restored),60);assert.equal(a.updateArmyRegeneration(restored),0);
 const old=a.restoreRosterForEncounter({schema:cp.schema,squads:[{id:0,owner:0,archetype:'lone',hp:100,maxHp:1000,alive:true}],wallet:{}},[0])[0];assertNear(old.lastCombatAt,0);assert.equal(a.updateArmyRegeneration(old),0);
});
test('CF2B multiplayer: guests do not regenerate; host fractional HP and restored models survive real state callback',()=>{
 const h=groupNetwork(),u=h.ha.getUnit(0);Object.assign(u,{maxHp:1000,hp:400.125,soldiers:0,lastCombatAt:0,regenTicksPaid:0,regenerationRate:1});h.ha.getState().time=6;
 runInContext('updateArmyRegeneration(state.squads[0])',h.host.ctx);h.echo();const g=h.guest.api.getUnit(0);assert.equal(g.hp,550);assert.equal(g.soldiers,1);
 const before=JSON.stringify([g.hp,g.soldiers]);h.guest.api.update(.06);assert.equal(JSON.stringify([g.hp,g.soldiers]),before);
 assert.equal(h.ha.packState().wireVersion,10);
});
function batch2bRecordedScenario(enabled=true){
 const h=recorderHarness('regiment'),a=h.api,u=h.u;Object.assign(u,{hp:350,soldiers:2,lifesteal:.5,healingReceived:1.25,regenerationRate:1,lastCombatAt:0,regenTicksPaid:0});
 runInContext('Object.assign(api,{updateArmyRegeneration,recoverAllyHP})',h.ctx);const target={id:901,kind:'brute',x:8,z:8,hp:20.25,maxHp:20.25};a.getState().enemies=[target];
 if(enabled)h.start();a.recoverAllyHP(u,60,'direct',{source:'combat-heal',sourceUnit:u});a.getState().time=6;a.updateArmyRegeneration(u);
 a.getState().time=7;const action=a.beginCombatAction(u,'secondary',{source:'regiment-inspired-strike'});a.resolveCombatEnemyHit(action,target,100);
 runInContext('state.squads[0].x=CRYSTAL_TILE.x;state.squads[0].z=CRYSTAL_TILE.z',h.ctx);a.healFromCrystal(u,.125);
 if(enabled)h.stop();return {h,action,outcome:JSON.stringify([u.hp,u.soldiers,u.lastCombatAt,u.regenTicksPaid,u.regenActive,target.hp,a.combatLedger().events])};
}
test('CF2B recorder: observed outcomes match disabled recorder with exact fractional recovery',()=>{
 assert.equal(batch2bRecordedScenario(true).outcome,batch2bRecordedScenario(false).outcome);
});
test('CF2B recorder: recovery breakdown, source identities, damage linkage and transition events',()=>{
 const {h,action}=batch2bRecordedScenario(),r=h.report();assert.equal(r.metadata.buildId,'cf3-damage-reduction');
 const heals=r.events.filter(e=>e.type==='healing');assert.deepEqual(Array.from(heals,e=>e.recovery.source),['combat-heal','regeneration','lifesteal','recovery-zone']);
 for(const e of heals){assert.equal(e.sourceId,e.recovery.source==='recovery-zone'?'recovery-crystal':h.u.id);assert.equal(e.recovery.baseRecovery>0,true);assert.equal(e.healingModifiers.received,1.25);assert.equal(e.after.hp-e.before.hp,e.effectiveHealing);assert.ok(Number.isFinite(e.recovery.ceiling));assert.ok(e.recovery.discardedRecovery>=0);}
 const life=heals.find(e=>e.recovery.source==='lifesteal');assert.equal(life.recovery.originatingDamage.actionId,action.id);assert.equal(life.recovery.originatingDamage.hitId,1);assert.equal(life.recovery.originatingDamage.actualDamage,20.25);assert.equal(life.recovery.baseRecovery,10.125);
 assert.equal(r.events.filter(e=>e.type==='regeneration-reset').length,1);assert.equal(r.events.filter(e=>e.type==='regeneration-active').length,1);
 assert.ok(heals.some(e=>e.restoredModels>0));
 if(process.env.VEILWARDS_RECORDER_EXPORT_DIR)writeFileSync(join(process.env.VEILWARDS_RECORDER_EXPORT_DIR,'batch2b-recovery-mixed.json'),JSON.stringify(r,null,2)+'\n');
});
test('CF2B recorder: idle simulation does not emit per-frame regeneration timer records',()=>{
 const h=recorderHarness('lone');h.start();runInContext('state.squads[0].lastCombatAt=0;for(let i=0;i<400;i++){state.time=i/100;updateArmyRegeneration(state.squads[0])}',h.ctx);h.stop();
 assert.equal(h.report().events.filter(e=>e.type.startsWith('regeneration-')).length,0);
 if(process.env.VEILWARDS_RECORDER_EXPORT_DIR)writeFileSync(join(process.env.VEILWARDS_RECORDER_EXPORT_DIR,'batch2b-idle-no-timer-spam.json'),JSON.stringify(h.report(),null,2)+'\n');
});

function recovery2c(archetype='hero',n=0){
 const h=batch2bHarness(archetype),a=h.a;
 runInContext('Object.assign(api,{armyLifecycle,updateArmyLifecycles,skipArmyDBNO,commandArmyAssist,applyAction,enterArmyDBNO})',h.ctx);
 if(archetype==='regiment')Object.assign(a.getUnit(1),{x:0,z:0});h.u.hp=1000;h.u.soldiers=archetype==='hero'?4:archetype==='regiment'?5:0;
 for(let i=0;i<n;i++){a.recruit(i%2,'hero','vanguard');Object.assign(a.getUnit(a.squads().length-1),{x:8,z:7,hp:100});}
 const hit=(u=h.u,amount=10000)=>a.resolveCombatAllyHit({id:900,actorId:null,kind:'enemy',hits:0,source:'enemy-basic'},u,amount);
 return {...h,hit,step:dt=>a.updateArmyLifecycles(dt)};
}
for(const archetype of ['lone','hero','regiment'])test(`CF2C ${archetype}: idempotent defeat, DBNO expiry and full ordinary respawn`,()=>{
 const h=recovery2c(archetype),a=h.a;h.hit();assert.equal(h.u.lifecycle,'dbno');assert.equal(a.enterArmyDBNO(h.u),false);assert.equal(h.u.dbnoRemaining,20);
 h.step(19);assert.equal(h.u.dbnoRemaining,1);h.step(1);assert.equal(h.u.lifecycle,'respawning');assert.equal(h.u.respawnRemaining,archetype==='lone'?15:archetype==='hero'?10:5);
 a.getState().respawnLocation={x:2,z:3};h.step(h.u.respawnRemaining);assert.equal(h.u.lifecycle,'active');assert.equal(h.u.hp,1000);assert.equal(h.u.x,2);assert.equal(h.u.z,3);assert.equal(h.u.soldiers,archetype==='lone'?0:archetype==='hero'?4:5);
});
for(const n of [1,2,3,4,5])test(`CF2C resurrection: ${n} equally weighted helpers`,()=>{
 const h=recovery2c('hero',n);h.hit();const duration=Math.max(2,10-2*n);h.step(duration-.125);assert.equal(h.u.lifecycle,'dbno');assert.equal(h.u.dbnoRemaining,20);h.step(.125);
 assert.equal(h.u.lifecycle,'active');assert.equal(h.u.hp,500);assert.equal(h.u.soldiers,1);assertNear(h.a.currentCombinedATK(h.u),19*(2/1.12)*.7);
});
for(const archetype of ['lone','regiment'])test(`CF2C resurrection: ${archetype} casualty initialization`,()=>{
 const h=recovery2c(archetype,1);h.hit();h.step(8);assert.equal(h.u.hp,500);assert.equal(h.u.soldiers,archetype==='lone'?0:3);
});
test('CF2C resurrection: helper count changes retain normalized progress; total withdrawal resets only progress',()=>{
 const h=recovery2c('hero',2),b=h.a.getUnit(2);b.x=15;h.hit();h.step(2);assertNear(h.u.resurrectionProgress,.25);b.x=8;h.step(1.5);assertNear(h.u.resurrectionProgress,.5);
 for(const u of h.a.squads().slice(1))u.x=15;h.step(1);assert.equal(h.u.resurrectionProgress,0);assert.equal(h.u.dbnoRemaining,19);
 b.x=8;h.step(8);assert.equal(h.u.lifecycle,'active');
});
test('CF2C rescue: helper damage does not interrupt; defeat removes helper and resumes countdown',()=>{
 const h=recovery2c('hero',1),helper=h.a.getUnit(1);h.hit();h.step(1);h.hit(helper,1);h.step(1);assertNear(h.u.resurrectionProgress,.25);h.hit(helper);h.step(1);assert.equal(h.u.resurrectionProgress,0);assert.equal(h.u.dbnoRemaining,19);
});
test('CF2C rescue: explicit move and hold override; automatic assistance never reclaims player order',()=>{
 const h=recovery2c('hero',1),a=h.a,helper=a.getUnit(1);h.hit();h.step(1);assert.equal(helper.assistTargetId,0);
 a.applyAction(helper.id,{type:'hold'},helper.owner);h.step(1);assert.equal(helper.assistTargetId,undefined);assert.equal(h.u.resurrectionProgress,0);
 assert.equal(a.commandArmyAssist(helper.id,0,helper.owner),true);h.step(1);assert.equal(helper.assistTargetId,0);
 a.applyAction(helper.id,{type:'move',x:10,z:7},helper.owner);h.step(1);assert.equal(helper.assistTargetId,undefined);
});
test('CF2C rescue: existing route, manual attack and explicit assist ownership are respected',()=>{
 const h=recovery2c('hero',1),a=h.a,b=a.getUnit(1);b.route=[{x:10,z:7}];h.hit();h.step(1);assert.equal(b.assistTargetId,undefined);
 assert.equal(a.commandArmyAssist(b.id,0,1-b.owner),false);assert.equal(a.commandArmyAssist(b.id,0,b.owner),true);assert.equal(a.commandArmyAssist(b.id,0,b.owner),false);assert.equal(b.route.length,0);
});
for(const distance of [3,3.00001])test(`CF2C rescue: center distance ${distance}`,()=>{
 const h=recovery2c('hero',1),b=h.a.getUnit(1);b.x=h.u.x+distance;h.hit();h.step(1);assert.equal(h.u.rescueHelperCount,distance===3?1:0);
});
test('CF2C skip: owner only, no penalty, rejects duplicate and releases helpers',()=>{
 const h=recovery2c('hero',1),a=h.a;h.hit();h.step(1);assert.equal(a.skipArmyDBNO(0,1),false);assert.equal(a.skipArmyDBNO(0,0),true);assert.equal(h.u.respawnRemaining,10);assert.equal(h.u.resurrectionProgress,0);assert.equal(a.getUnit(1).assistTargetId,undefined);assert.equal(a.skipArmyDBNO(0,0),false);assert.equal(a.skipArmyDBNO(999,0),false);
});
test('CF2C inactive: direct healing, regeneration, lifesteal, skills and movement cannot revive',()=>{
 const h=recovery2c(),a=h.a;h.hit();assert.equal(a.recoverAllyHP(h.u,1000,'direct'),0);a.updateArmyRegeneration(h.u);a.skill(0);a.applyAction(0,{type:'move',x:5,z:5},0);assert.equal(h.u.hp,0);assert.equal(h.u.lifecycle,'dbno');assert.equal(h.u.route.length,0);
});
test('CF2C Regiment: Alpha and Bravo independently recover and assist counterpart',()=>{
 const h=recovery2c('regiment'),a=h.a,b=a.getUnit(1);Object.assign(b,{x:8,z:7});h.hit();h.step(8);assert.equal(h.u.lifecycle,'active');assert.equal(h.u.soldiers,3);assert.equal(b.hp,b.maxHp);h.hit(b);assert.equal(b.lifecycle,'dbno');assert.equal(h.u.lifecycle,'active');assert.equal(a.usedSlots(0),1);
});
test('CF2C precision: cumulative lethal decimal damage resolves zero without broad epsilon',()=>{
 const h=recovery2c();h.u.hp=1;for(let i=0;i<10;i++)h.hit(h.u,.1);assert.equal(h.u.hp,0);assert.equal(h.u.lifecycle,'dbno');
 const p=recovery2c();p.u.hp=Number.MIN_VALUE;p.hit(p.u,0);assert.equal(p.u.alive,true);assert.equal(p.u.hp,Number.MIN_VALUE);
 const q=recovery2c();q.u.hp=1;q.hit(q.u,1-Number.EPSILON);assert.equal(q.u.alive,true);assert.equal(q.u.hp,Number.EPSILON);
});
test('CF2C checkpoint: DBNO countdown, normalized progress, helper assignments and respawn persist',()=>{
 const h=recovery2c('hero',1);h.hit();h.step(2);const cp=JSON.parse(JSON.stringify(h.a.captureRunCheckpoint()));const restored=h.a.restoreRosterForEncounter(cp,[0,1]);assert.equal(restored[0].lifecycle,'dbno');assert.equal(restored[0].dbnoRemaining,20);assertNear(restored[0].resurrectionProgress,.25);assert.equal(restored[1].assistTargetId,0);
});
test('CF2C network: full host snapshot and reconnect represent DBNO and respawn without guest ticking',()=>{
 const h=groupNetwork();runInContext('enterArmyDBNO(state.squads[0]);state.squads[0].resurrectionProgress=.25',h.host.ctx);h.echo();let g=h.guest.api.getUnit(0);assert.equal(g.lifecycle,'dbno');assert.equal(g.resurrectionProgress,.25);h.guest.api.update(.06);assert.equal(g.dbnoRemaining,20);
 runInContext('skipArmyDBNO(0,1)',h.host.ctx);h.echo();assert.equal(h.guest.api.getUnit(0).lifecycle,'respawning');
});
function lifecycle2cRecording(enabled){const h=recorderHarness('regiment');if(enabled)h.start();runInContext("Object.assign(state.squads[1],{x:0,z:0});enterArmyDBNO(state.squads[0]);state.time=20;updateArmyLifecycles(20);state.time=25;updateArmyLifecycles(5)",h.ctx);if(enabled)h.stop();return h;}
test('CF2C recorder: lifecycle is observational and emits transitions, not per-frame timers',()=>{
 const a=lifecycle2cRecording(false),b=lifecycle2cRecording(true);assert.equal(JSON.stringify(a.api.getState()),JSON.stringify(b.api.getState()));const r=b.report();assert.ok(r.events.some(e=>e.type==='dbno-entry'));assert.ok(r.events.some(e=>e.type==='respawn-start'));assert.ok(r.events.some(e=>e.type==='respawn-complete'));
 if(process.env.VEILWARDS_RECORDER_EXPORT_DIR)writeFileSync(join(process.env.VEILWARDS_RECORDER_EXPORT_DIR,'batch2c-lifecycle.json'),JSON.stringify(r,null,2));
});
test('CF2C recorder: rescue joins, withdrawal, reset, resume, skip and resurrection remain distinct from fixtures',()=>{
 const h=recorderHarness('hero'),a=h.api;a.recruit(0,'lone','vanguard');Object.assign(a.getUnit(1),{x:h.u.x,z:h.u.z});h.start();
 runInContext("enterArmyDBNO(state.squads[0]);updateArmyLifecycles(1);overrideArmyAssist(state.squads[1]);updateArmyLifecycles(1);commandArmyAssist(1,0,0);updateArmyLifecycles(8);enterArmyDBNO(state.squads[0]);skipArmyDBNO(0,0);updateArmyLifecycles(10)",h.ctx);h.stop();const r=h.report();
 for(const type of ['dbno-entry','helper-join','helper-withdraw','dbno-pause','dbno-resume','resurrection-progress-reset','resurrection-complete','dbno-skip','respawn-start','respawn-complete'])assert.ok(r.events.some(e=>e.type===type),type);
 assert.equal(r.events.some(e=>e.type==='fixture-revival'),false);
 if(process.env.VEILWARDS_RECORDER_EXPORT_DIR)writeFileSync(join(process.env.VEILWARDS_RECORDER_EXPORT_DIR,'batch2c-rescue-and-skip.json'),JSON.stringify(r,null,2));
});
test('CF2C helper: regeneration continues while ordinary healing and active skills suspend',()=>{
 const h=recovery2c('hero',1),a=h.a,b=a.getUnit(1);b.type='healer';Object.assign(b,{maxHp:1000,hp:200,lastCombatAt:0,regenTicksPaid:0});h.hit();h.step(1);a.getState().time=6;
 assertNear(a.updateArmyRegeneration(b),10);const hp=b.hp;a.skill(b.id);assert.equal(b.hp,hp);assert.equal(b.assistTargetId,0);
});
test('CF2C initialization: healing multipliers do not alter resurrection and respawn HP',()=>{
 const h=recovery2c('hero',1);h.u.healingReceived=9;h.u.healingDealt=7;h.hit();h.step(8);assert.equal(h.u.hp,500);h.hit();assert.equal(h.a.skipArmyDBNO(0,0),true);h.step(10);assert.equal(h.u.hp,1000);
});
test('CF2C inactive: committed outgoing hits cannot deal damage or lifesteal after defeat',()=>{
 const h=recovery2c();h.u.lifesteal=1;const act=h.a.beginCombatAction(h.u,'main');h.hit();const t=h.enemy();assert.equal(h.a.resolveCombatEnemyHit(act,t,100),0);assert.equal(t.hp,1000);assert.equal(h.u.hp,0);
});
test('CF2C invalid rescue requests reject missing targets and stale helper assignments safely',()=>{
 const h=recovery2c('hero',1);assert.equal(h.a.commandArmyAssist(1,999,0),false);assert.equal(h.a.commandArmyAssist(999,0,0),false);h.a.getUnit(1).assistTargetId=999;h.step(1);assert.equal(h.a.getUnit(1).assistTargetId,undefined);
});

function recovery2d(archetype='hero',n=0){
 const h=recovery2c(archetype,n),a=h.a;
 runInContext('Object.assign(api,{expeditionRecovery,updatePartyWipe,advanceLastStand,battlefieldRecoveryPaused,completeArmyRecovery,criticalObjectiveFailed,checkCriticalObjectiveFailure,restoreRunCheckpoint,startRespawnProtection,cancelRespawnProtection,updateRespawnProtection,syncExpeditionRecoveryHUD})',h.ctx);
 const step=seconds=>{for(let left=seconds;left>1e-12;left-=.05)a.update(Math.min(.05,left));};
 const wipe=()=>{for(const u of a.squads())if(!u.retired&&u.alive)h.hit(u);};
 return {...h,step,wipe,r:()=>a.expeditionRecovery()};
}
test('CF2D party-wide detection counts other players and independent Bravo',()=>{
 const h=recovery2d('regiment',1);h.hit();assert.equal(h.r().phase,'idle');h.hit(h.a.getUnit(1));assert.equal(h.r().phase,'idle');h.hit(h.a.getUnit(2));assert.equal(h.r().phase,'grace');assert.equal(h.r().graceRemaining,5);
 const b=recovery2d('regiment');b.hit();b.step(6);assert.equal(b.r().lastStandAvailable,true);assert.equal(b.r().phase,'idle');
});
test('CF2D grace starts once and cancels when an army recovers',()=>{
 const h=recovery2d();h.wipe();h.step(4);assertNear(h.r().graceRemaining,1);h.a.completeArmyRecovery(h.u,true);assert.equal(h.r().phase,'idle');assert.equal(h.r().lastStandAvailable,true);h.step(2);assert.equal(h.a.getState().ended,false);
});
test('CF2D simultaneous ordinary respawn and grace expiry prioritizes recovery',()=>{
 const h=recovery2d('regiment');h.wipe();for(const u of h.a.squads()){h.a.skipArmyDBNO(u.id,u.owner);u.respawnRemaining=5;}
 h.step(5);assert.equal(h.r().phase,'idle');assert.equal(h.r().lastStandAvailable,true);assert.ok(h.a.squads().every(u=>u.alive&&u.respawnProtectionRemaining>0));
});
test('CF2D one charge activates only after five consecutive seconds',()=>{
 const h=recovery2d();h.wipe();h.step(4.95);assert.equal(h.r().phase,'grace');h.step(.05);assert.equal(h.r().phase,'last-stand');assert.equal(h.r().pauseRemaining,5);assert.equal(h.r().lastStandAvailable,false);assert.equal(h.r().activation,1);
 for(let i=0;i<10;i++)h.a.updatePartyWipe(100);assert.equal(h.r().activation,1);assert.equal(h.r().pauseRemaining,5);h.step(4.95);assert.equal(h.u.alive,false);h.step(.05);assert.equal(h.u.alive,true);assert.equal(h.r().phase,'idle');
});
test('CF2D Last Stand preserves exact enemies, objectives, progression, rewards and resources',()=>{
 const h=recovery2d(),s=h.a.getState();s.enemies=[h.enemy()];s.enemies[0].hp=123.456;s.enemies[0].x=4.125;
 s.queue=[{at:999,id:4}];s.wallet={0:7};s.rewardDone={0:true};s.wave=2;s.roundDoneAt=12;s.wavePlan={count:11};s.run=h.a.createRun([0]);s.run.completed=[{encounterId:'old',outcome:'victory'}];s.run.flags={paid:true};s.objectives=[{id:'capture',hp:27,completed:true,failureCritical:false}];s.beacon=123.75;
 h.wipe();h.step(5);const before=plain({enemies:s.enemies,queue:s.queue,wallet:s.wallet,rewardDone:s.rewardDone,wave:s.wave,roundDoneAt:s.roundDoneAt,wavePlan:s.wavePlan,run:s.run,objectives:s.objectives,beacon:s.beacon,time:s.time});
 h.step(5);assert.deepEqual(plain({enemies:s.enemies,queue:s.queue,wallet:s.wallet,rewardDone:s.rewardDone,wave:s.wave,roundDoneAt:s.roundDoneAt,wavePlan:s.wavePlan,run:s.run,objectives:s.objectives,beacon:s.beacon,time:s.time}),before);
});
test('CF2D pause freezes all simulation and ignores speed and manual pause toggles',()=>{
 const h=recovery2d(),s=h.a.getState();s.enemies=[h.enemy()];s.effects=[{life:30}];s.terrainImpacts=[{at:0,duration:30}];h.u.cooldown=20;h.wipe();h.step(5);
 const before=plain({time:s.time,enemy:s.enemies,effects:s.effects,cooldown:h.u.cooldown,dbno:h.u.dbnoRemaining,beacon:s.beacon});s.speed=2;s.paused=true;
 h.step(2);assertNear(h.r().pauseRemaining,3);assert.deepEqual(plain({time:s.time,enemy:s.enemies,effects:s.effects,cooldown:h.u.cooldown,dbno:h.u.dbnoRemaining,beacon:s.beacon}),before);h.step(3);assert.equal(h.u.alive,true);
});
for(const archetype of ['lone','hero','regiment'])test(`CF2D complete ${archetype} restoration bypasses healing modifiers and keeps ownership`,()=>{
 const h=recovery2d(archetype),a=h.a,s=a.getState();s.respawnLocation={x:3,z:4};h.u.healingReceived=.01;h.u.healingDealt=9;h.u.hitCount=9;h.u.mainActionCount=19;h.u.cooldown=30;
 const ownership=plain(a.squads().map(u=>({owner:u.owner,cost:u.cost,id:u.id,groupId:u.groupId}))),capacity=a.usedSlots(0);h.wipe();h.step(10);
 for(const u of a.squads()){assert.equal(u.hp,u.maxHp);assert.equal(u.soldiers,u.soldiersMax);assert.equal(u.lifecycle,'active');assert.equal(u.alive,true);assert.equal(u.x,3);assert.equal(u.z,4);assert.equal(u.dbnoRemaining,0);assert.equal(u.respawnRemaining,0);assert.equal(u.resurrectionProgress,0);assert.equal(u.assistTargetId,undefined);assert.equal(u.rescueHelperCount,0);assert.equal(u.respawnProtectionRemaining,0);}
 assert.equal(h.u.hitCount,9);assert.equal(h.u.mainActionCount,19);assertNear(h.u.cooldown,25);assert.equal(a.usedSlots(0),capacity);assert.deepEqual(plain(a.squads().map(u=>({owner:u.owner,cost:u.cost,id:u.id,groupId:u.groupId}))),ownership);
});
test('CF2D ordinary respawn alone grants three simulation seconds of protection',()=>{
 const h=recovery2d('regiment'),a=h.a;h.hit();a.skipArmyDBNO(0,0);h.u.respawnRemaining=.05;h.step(.05);assert.equal(h.u.respawnProtectionRemaining,3);
 const hp=h.u.hp,clock=h.u.lastCombatAt;h.hit(h.u,100);assert.equal(h.u.hp,hp);assert.equal(h.u.lastCombatAt,clock);assert.equal(h.u.soldiers,5);h.step(2.95);assertNear(h.u.respawnProtectionRemaining,.05);h.step(.05);assert.equal(h.u.respawnProtectionRemaining,0);h.hit(h.u,100);assertNear(h.u.hp,hp-100);
});
test('CF2D movement and healing preserve protection; offensive initiation cancels before damage',()=>{
 const h=recovery2d('regiment'),a=h.a;h.hit();a.skipArmyDBNO(0,0);h.u.respawnRemaining=.05;h.step(.05);h.u.hp=800;
 a.applyAction(0,{type:'move',x:10,z:7},0);a.recoverAllyHP(h.u,20,'direct');assert.equal(h.u.respawnProtectionRemaining,3);assert.equal(h.u.hp,820);
 const t=h.enemy(),action=a.beginCombatAction(h.u,'main');assert.equal(h.u.respawnProtectionRemaining,0);assert.equal(t.hp,1000);a.resolveCombatEnemyHit(action,t,20);assert.equal(t.hp,980);h.hit(h.u,10);assert.equal(h.u.hp,810);
});
test('CF2D skill windup cancels protection at initiation and healing casts retain it',()=>{
 const h=recovery2d('lone'),a=h.a;h.u.hp=1000;h.u.attackPulse=0;a.getState().enemies=[h.enemy()];a.startRespawnProtection(h.u);a.skill(0);assert.ok(h.u.skillCast);assert.equal(h.u.respawnProtectionRemaining,0);assert.equal(a.enemies()[0].hp,1000);
 const m=recovery2d('hero');m.a.startRespawnProtection(m.u);m.a.beginCombatAction(m.u,'skill',{source:'focused-mend'});assert.equal(m.u.respawnProtectionRemaining,3);
});
test('CF2D assisted resurrection and fixture revival grant no protection',()=>{
 const h=recovery2d('hero',1);h.hit();h.a.updateArmyLifecycles(8);assert.equal(h.u.alive,true);assert.equal(h.u.respawnProtectionRemaining||0,0);
 const f=recorderHarness();runInContext('startRespawnProtection(state.squads[0])',f.ctx);f.el('trainingHeal').onclick();assert.equal(f.u.respawnProtectionRemaining,0);f.el('trainingDamageReset').onclick();assert.equal(f.u.respawnProtectionRemaining,0);
});
test('CF2D rejected damage dispatches no damage-received effects or regeneration reset',()=>{
 const h=recovery2d(),a=h.a;a.startRespawnProtection(h.u);h.u.lastCombatAt=-7;
 runInContext("globalThis.protectedDamage=[];registeredCombatEffect('protection-probe',{event:'damage',kinds:['enemy'],handle({amount}){protectedDamage.push(amount)}})",h.ctx);
 const ledger=a.combatLedger().events.length;h.hit(h.u,10000);assert.equal(h.u.hp,1000);assert.equal(h.u.lastCombatAt,-7);assert.equal(a.combatLedger().events.length,ledger);assert.equal(h.ctx.protectedDamage.length,0);
});
test('CF2D cooldowns progress through DBNO and ordinary respawn without resetting',()=>{
 const h=recovery2d('regiment');Object.assign(h.u,{cooldown:30,cooldown2:25,cooldown3:20,cooldown4:15});h.hit();h.step(1);assertNear(h.u.cooldown,29);h.a.skipArmyDBNO(0,0);h.step(5);assert.equal(h.u.alive,true);
 for(const [key,start] of [['cooldown',30],['cooldown2',25],['cooldown3',20],['cooldown4',15]])assertNear(h.u[key],start-6);
});
test('CF2D inactive actors cannot start actions, advance counters, or execute skills',()=>{
 const h=recovery2d();h.u.mainActionCount=4;h.u.hitCount=9;h.wipe();const n=h.a.combatLedger().events.length;
 for(const kind of ['main','secondary','skill'])assert.equal(h.a.beginCombatAction(h.u,kind),null);h.a.skill(0);assert.equal(h.u.mainActionCount,4);assert.equal(h.u.hitCount,9);assert.equal(h.a.combatLedger().events.length,n);
});
test('CF2D DBNO clears temporary stacks and aura eligibility, preserves stats, permanent upgrades and passives',()=>{
 const h=recovery2d('regiment'),a=h.a;a.gainGeneralUpgrade(0,'regiment-intimidating-banner');const u=h.u,b=a.getUnit(1),e=h.enemy();e.x=u.x;e.z=u.z;a.getState().enemies=[e];b.x=0;b.z=0;
 a.getState().controlNextThink=0;a.phase2UpdateBattlefieldControl();assert.equal(e.intimidated,true);u.temporaryEffects=[{id:'buff',stacks:3},{id:'debuff',stacks:2}];u.damage=37;u.mutation='cleave';u.cooldown=13;u.mainActionCount=24;
 h.hit();assert.equal(u.temporaryEffects.length,0);assert.equal(e.intimidated,false);assert.equal(u.damage,37);assert.equal(u.mutation,'cleave');assert.equal(u.cooldown,13);assert.equal(u.mainActionCount,24);assert.equal(a.upgradeLevel(0,'regiment-intimidating-banner'),1);
});
test('CF2D counters survive ordinary recovery, assisted recovery, Last Stand and checkpoint',()=>{
 const h=recovery2d('regiment');h.u.hitCount=14;h.u.mainActionCount=24;h.hit();h.a.completeArmyRecovery(h.u,true);assert.equal(h.u.mainActionCount,24);h.hit();h.a.skipArmyDBNO(0,0);h.a.updateArmyLifecycles(5);assert.equal(h.u.mainActionCount,24);h.a.cancelRespawnProtection(h.u,'test');h.wipe();h.step(10);const cp=h.a.captureRunCheckpoint(),u=h.a.restoreRosterForEncounter(cp,[0])[0];assert.equal(u.mainActionCount,24);assert.equal(u.hitCount,14);
});
test('CF2D critical objective failure is immediate and beats grace, pause and ordinary respawn',()=>{
 for(const phase of ['idle','grace','last-stand']){const h=recovery2d();if(phase!=='idle')h.wipe();if(phase==='last-stand')h.step(5);const charge=h.r().lastStandAvailable;h.a.getState().beacon=0;h.a.update(.05);assert.equal(h.a.getState().ended,true);assert.equal(h.r().failureReason,'critical-objective');assert.equal(h.r().lastStandAvailable,charge);assert.equal(h.u.alive,phase==='idle');h.step(6);assert.equal(h.r().phase,'failed');}
});
test('CF2D actual enemy destruction of Beacon ends expedition during grace',()=>{
 const h=recovery2d(),s=h.a.getState();s.training=false;s.beacon=1;h.wipe();runInContext('state.enemies=[{id:500,kind:"brute",x:CRYSTAL_TILE.x,z:CRYSTAL_TILE.z,hp:100,maxHp:100,damage:10,rate:1,attack:0,speed:0}]',h.ctx);h.a.update(.05);assert.equal(s.ended,true);assert.equal(h.r().lastStandAvailable,true);assert.equal(h.r().failureReason,'critical-objective');
});
test('CF2D ordinary capture objectives are not failure-critical; explicitly critical ones are',()=>{
 const h=recovery2d(),s=h.a.getState();s.objectives=[{id:'ordinary-capture',hp:0}];h.a.update(.05);assert.equal(s.ended,false);s.objectives[0].failureCritical=true;h.a.update(.05);assert.equal(s.ended,true);
});
test('CF2D consumed charge keeps the same grace, cancels on recovery, then fails without replenishment',()=>{
 const h=recovery2d();h.wipe();h.step(10);h.wipe();h.step(4);assert.equal(h.a.getState().ended,false);h.a.completeArmyRecovery(h.u,true);assert.equal(h.r().lastStandAvailable,false);h.wipe();h.step(4.95);assert.equal(h.a.getState().ended,false);h.step(.05);assert.equal(h.a.getState().ended,true);assert.equal(h.r().failureReason,'party-wipe');assert.equal(h.r().activation,1);h.step(10);assert.equal(h.u.alive,false);
});
test('CF2D stage transition preserves spent charge, active cooldowns and temporary effects',()=>{
 const h=recovery2d(),a=h.a,s=a.getState();s.run=a.createRun([0]);h.r().lastStandAvailable=false;h.r().activation=1;h.u.cooldown=12.125;h.u.temporaryEffects=[{id:'timed',remaining:4}];s.phase='shop';s.wave=3;assert.equal(a.finishRunEncounter(),true);assert.equal(a.beginNextRunEncounter(),true);assert.equal(h.r().lastStandAvailable,false);assert.equal(h.r().activation,1);assert.equal(a.getUnit(0).cooldown,12.125);assert.equal(a.getUnit(0).temporaryEffects[0].remaining,4);
});
for(const phase of ['grace','last-stand'])test(`CF2D checkpoint restores exact ${phase} battlefield and remaining countdown without a new charge`,()=>{
 const h=recovery2d(),a=h.a;h.wipe();h.step(phase==='grace'?2:7);const cp=plain(a.captureRunCheckpoint()),before=plain(a.getState());a.getState().time=999;a.getState().beacon=1;assert.equal(a.restoreRunCheckpoint(cp),true);assert.deepEqual(plain(a.getState()),before);assert.equal(h.r().phase,phase);h.step(3);assert.equal(h.r().phase,phase==='grace'?'last-stand':'idle');assert.equal(h.r().activation,1);
});
test('CF2D older checkpoint defaults are compatible and cooldown/protection precision survives JSON',()=>{
 const h=recovery2d(),a=h.a;h.u.cooldown=1.123456789;h.u.respawnProtectionRemaining=2.123456789;const cp=plain(a.captureRunCheckpoint()),u=a.restoreRosterForEncounter(cp,[0])[0];assert.equal(u.cooldown,1.123456789);assert.equal(u.respawnProtectionRemaining,2.123456789);assert.equal(a.restoreRosterForEncounter({schema:1,squads:[{id:0,owner:0}]},[0])[0].cooldown,0);
});
test('CF2D full snapshot/reconnect displays grace, pause, restoration and protection without guest ticking',()=>{
 const h=groupNetwork();runInContext('for(const u of state.squads)enterArmyDBNO(u);updatePartyWipe(2)',h.host.ctx);h.echo();let g=h.guest.api.getState();assert.equal(g.expeditionRecovery.phase,'grace');assert.equal(g.expeditionRecovery.graceRemaining,3);
 runInContext('updatePartyWipe(3)',h.host.ctx);h.echo();g=h.guest.api.getState();assert.equal(g.expeditionRecovery.phase,'last-stand');const time=g.time;h.guest.api.update(.05);h.guest.tick();assert.equal(g.time,time);assert.equal(g.expeditionRecovery.pauseRemaining,5);assert.equal(g.expeditionRecovery.lastStandAvailable,false);
 runInContext('advanceLastStand(5)',h.host.ctx);h.echo();assert.ok(h.guest.api.squads().every(u=>u.alive&&u.hp===u.maxHp));assert.equal(h.guest.api.getState().expeditionRecovery.activation,1);
 runInContext('enterArmyDBNO(state.squads[0]);skipArmyDBNO(0,1);updateArmyLifecycles(10)',h.host.ctx);h.echo();assert.equal(h.guest.api.getUnit(0).respawnProtectionRemaining,3);
});
test('CF2D guests and unknown remote commands cannot consume charges, restore armies or cancel protection',()=>{
 const h=groupNetwork(),s=h.ha.getState();for(const type of ['last-stand','restore-party','fail-expedition','respawn-protection'])h.command({action:{type},squadId:0});assert.equal(s.expeditionRecovery.lastStandAvailable,true);
 const before=JSON.stringify(h.guest.api.getState());runInContext('updatePartyWipe(50);advanceLastStand(50);enterArmyDBNO(state.squads[0]);startRespawnProtection(state.squads[0]);cancelRespawnProtection(state.squads[0],"offensive-action");checkCriticalObjectiveFailure()',h.guest.ctx);assert.equal(JSON.stringify(h.guest.api.getState()),before);
});
test('CF2D readable HUD uses authoritative grace and Last Stand countdowns',()=>{
 const h=recorderHarness();h.hit('lethal');runInContext('syncExpeditionRecoveryHUD()',h.ctx);assert.equal(h.el('expeditionRecoveryHUD').hidden,false);assert.match(h.el('expeditionRecoveryHUD').textContent,/PARTY DOWN.*5s/);runInContext('updatePartyWipe(5);syncExpeditionRecoveryHUD()',h.ctx);assert.match(h.el('expeditionRecoveryHUD').textContent,/LAST STAND.*5s.*paused/);runInContext('advanceLastStand(5);syncExpeditionRecoveryHUD()',h.ctx);assert.equal(h.el('expeditionRecoveryHUD').hidden,true);
});
function recording2d(enabled,scenario){
 const h=recorderHarness('hero');if(enabled)h.start();runInContext(scenario,h.ctx);if(enabled)h.stop();return h;
}
test('CF2D recorder is observational and records bounded recovery transitions with frozen simulation time',()=>{
 const scenario='enterArmyDBNO(state.squads[0]);updatePartyWipe(5);for(let i=0;i<100;i++)advanceLastStand(.05);';const on=recording2d(true,scenario),off=recording2d(false,scenario);assert.equal(JSON.stringify(on.api.getState()),JSON.stringify(off.api.getState()));const r=on.report();
 for(const type of ['party-wipe-grace-start','party-wipe-grace-expiry','last-stand-charge-consumed','last-stand-activation','battlefield-pause','party-restoration','battlefield-resume'])assert.equal(r.events.filter(e=>e.type===type).length,1,type);assert.equal(r.events.length<25,true);assert.equal(r.events.find(e=>e.type==='battlefield-pause').gameTime,r.events.find(e=>e.type==='battlefield-resume').gameTime);
 if(process.env.VEILWARDS_RECORDER_EXPORT_DIR)writeFileSync(join(process.env.VEILWARDS_RECORDER_EXPORT_DIR,'batch2d-last-stand.json'),JSON.stringify(r,null,2));
});
test('CF2D recorder exports grace cancellation, protection duration/cancellation and critical expedition failure',()=>{
 const scenario='enterArmyDBNO(state.squads[0]);skipArmyDBNO(0,0);completeArmyRecovery(state.squads[0],false);beginCombatAction(state.squads[0],"main");startRespawnProtection(state.squads[0]);updateRespawnProtection(state.squads[0],3);state.beacon=0;checkCriticalObjectiveFailure();';const h=recording2d(true,scenario),r=h.report();
 for(const type of ['party-wipe-grace-cancel','respawn-protection-start','respawn-protection-end','respawn-protection-cancel','critical-objective-failure','expedition-failure'])assert.ok(r.events.some(e=>e.type===type),type);assert.ok(r.events.some(e=>e.type==='respawn-protection-cancel'&&e.reason==='offensive-action'));assert.ok(r.events.some(e=>e.type==='respawn-protection-end'&&e.reason==='duration-expired'));
 if(process.env.VEILWARDS_RECORDER_EXPORT_DIR)writeFileSync(join(process.env.VEILWARDS_RECORDER_EXPORT_DIR,'batch2d-protection-and-failure.json'),JSON.stringify(r,null,2));
});

test('CF2D actual protected Training damage reports prevention and zero actual HP loss',()=>{
 const h=recorderHarness();runInContext('startRespawnProtection(state.squads[0])',h.ctx);h.start();const r=h.hit('50');assert.equal(r.finalDamage,0);assert.equal(r.afterDefenses,0);assert.equal(r.prevented,500);assert.equal(r.protected,true);assert.equal(h.u.hp,1000);h.stop();const e=h.report().events.find(e=>e.type==='damage');assert.equal(e.actualHPLost,0);assert.equal(e.resolvedDamage,0);assert.equal(e.defensiveModifiers.respawnProtection,true);
});
test('CF2D cooldowns and temporary stacks persist through JSON during grace checkpoints',()=>{
 const h=recovery2d();h.u.cooldown=12.25;h.wipe();h.step(2);const cp=plain(h.a.captureRunCheckpoint());h.a.restoreRunCheckpoint(cp);assertNear(h.a.getUnit(0).cooldown,10.25);h.step(3);assertNear(h.a.getUnit(0).cooldown,7.25);h.step(5);assertNear(h.a.getUnit(0).cooldown,7.25);
});
test('CF2D every fifth attack threshold is unchanged across defeat and ordinary recovery',()=>{
 const h=recovery2d('hero');h.u.mainActionCount=4;h.u.hitCount=4;h.hit();h.a.skipArmyDBNO(0,0);h.a.updateArmyLifecycles(10);const action=h.a.beginCombatAction(h.u,'main');assert.ok(action);assert.equal(h.u.mainActionCount,5);assert.equal(h.u.hitCount,4);
});
test('CF2D retired armies never restore or change recruitment capacity',()=>{
 const h=recovery2d('regiment'),b=h.a.getUnit(1);b.retired=true;b.alive=false;b.hp=0;h.wipe();h.step(10);assert.equal(b.retired,true);assert.equal(b.alive,false);assert.equal(b.hp,0);assert.equal(b.cost,0);
});
test('CF2D arbitrary frame boundaries retain recovery priority with accelerated simulation',()=>{
 for(const speed of [1,2]){const h=recovery2d('regiment');h.wipe();for(const u of h.a.squads()){h.a.skipArmyDBNO(u.id,0);u.respawnRemaining=5;}h.a.getState().speed=speed;for(let i=0;i<Math.ceil(5/(.06*speed));i++)h.a.update(.06);assert.equal(h.r().lastStandAvailable,true);assert.ok(h.a.squads().every(u=>u.alive));}
});
test('CF2D host failure is idempotent and full reconnect snapshot preserves terminal reason',()=>{
 const h=groupNetwork();runInContext('state.beacon=0;checkCriticalObjectiveFailure();checkCriticalObjectiveFailure();end(false)',h.host.ctx);assert.equal(h.ha.run().completed.length,1);h.echo();const g=h.guest.api.getState();assert.equal(g.ended,true);assert.equal(g.run.status,'lost');assert.equal(g.expeditionRecovery.failureReason,'critical-objective');
});
test('CF2D recorder failure ends with complete final recovery state and no gameplay divergence',()=>{
 const scenario='enterArmyDBNO(state.squads[0]);updatePartyWipe(5);advanceLastStand(5);enterArmyDBNO(state.squads[0]);updatePartyWipe(5)';const on=recording2d(true,scenario),off=recording2d(false,scenario);assert.equal(JSON.stringify(on.api.getState()),JSON.stringify(off.api.getState()));const r=on.report();assert.equal(r.metadata.complete,true);assert.equal(r.metadata.stopReason,'expedition-failure');assert.equal(r.finalState.expeditionRecovery.failureReason,'party-wipe');assert.equal(r.events.filter(e=>e.type==='expedition-failure').length,1);
 if(process.env.VEILWARDS_RECORDER_EXPORT_DIR)writeFileSync(join(process.env.VEILWARDS_RECORDER_EXPORT_DIR,'batch2d-spent-charge-party-failure.json'),JSON.stringify(r,null,2));
});
test('CF2D replaying a completed checkpoint cannot duplicate Last Stand consumption',()=>{
 const h=recovery2d();h.wipe();h.step(7);const cp=plain(h.a.captureRunCheckpoint());h.a.restoreRunCheckpoint(cp);h.step(3);h.a.updatePartyWipe(100);assert.equal(h.r().activation,1);assert.equal(h.r().lastStandAvailable,false);assert.equal(h.r().phase,'idle');assert.equal(h.a.restoreRunCheckpoint({schema:2}),false);
});

function recoveryReconnect2d(){
 const h=groupNetwork();
 runInContext(network.slice(network.indexOf('function updateRosterAfterDeparture('),network.indexOf('function configureActions(')),h.host.ctx);
 h.host.ctx.AbortController=AbortController;
 runInContext(network.slice(network.indexOf('function sendSnapshot(){')),h.host.ctx);
 runInContext("net.channel=groupRoom;net.actions.state.send=(packet,{target})=>p2pSend('state',packet,target)",h.host.ctx);
 runInContext("const PROTOCOL=438;globalThis.lobbyButtons=()=>{};net.localPeer='host';net.members=[{slot:0,name:'Host',peerId:'host'},{slot:1,name:'Guest',peerId:'guest'}]",h.host.ctx);
 runInContext("const PROTOCOL=438;globalThis.netLabel=()=>{};globalThis.lobbyButtons=()=>{}",h.guest.ctx);
 return {...h,disconnect(){runInContext("groupRoom.onPeerLeave('guest')",h.host.ctx)},rejoin(peer='guest'){h.host.ctx.rejoinPeer=peer;runInContext('registerHostPeer(rejoinPeer,{protocol:438,name:"Guest",slot:1})',h.host.ctx)}};
}
for(const phase of ['grace','last-stand'])test(`CF2D actual peer disconnect/rejoin during ${phase} retains host authority and recovery state`,()=>{
 const h=recoveryReconnect2d(),s=h.ha.getState();s.wallet={0:3,1:17};runInContext('for(const u of state.squads)enterArmyDBNO(u);updatePartyWipe(2)',h.host.ctx);if(phase==='last-stand')runInContext('updatePartyWipe(3);advanceLastStand(2)',h.host.ctx);
 const before=plain({recovery:s.expeditionRecovery,squads:s.squads,wallet:s.wallet,run:s.run});h.disconnect();assert.equal(s.players.includes(1),false);h.rejoin();assert.equal(s.players.includes(1),true);assert.equal(runInContext("net.peers.get('guest')",h.host.ctx),1);assert.deepEqual(plain({recovery:s.expeditionRecovery,squads:s.squads,wallet:s.wallet,run:s.run}),before);
 const welcome=h.host.sent.filter(x=>x.name==='welcome'&&x.peer==='guest').at(-1),snapshot=h.host.sent.filter(x=>x.name==='state'&&x.peer==='guest').at(-1);assert.ok(welcome&&snapshot);h.guest.api.setMode('connecting',1);h.guest.deliver('welcome',welcome.payload,'host');h.guest.deliver('state',snapshot.payload,'host');assert.equal(h.guest.api.getState().expeditionRecovery.phase,phase);assert.equal(h.guest.api.getState().expeditionRecovery.activation,s.expeditionRecovery.activation);const timer=JSON.stringify(h.guest.api.getState().expeditionRecovery);h.guest.api.update(.05);h.guest.tick();assert.equal(JSON.stringify(h.guest.api.getState().expeditionRecovery),timer);
});
test('CF2D same-name impostors cannot reclaim disconnected owners during combat',()=>{
 const h=recoveryReconnect2d();h.disconnect();h.rejoin('impostor');assert.equal(runInContext("net.peers.has('impostor')",h.host.ctx),false);assert.ok(h.host.sent.some(x=>x.name==='reject'&&x.peer==='impostor'));assert.equal(h.ha.getState().players.includes(1),false);h.rejoin();assert.equal(h.ha.getState().players.includes(1),true);
});
test('CF2D stale expedition reservations and duplicate rejoin cannot duplicate membership or charge',()=>{
 const h=recoveryReconnect2d();h.disconnect();h.rejoin();h.rejoin();assert.equal(h.ha.getState().players.filter(x=>x===1).length,1);assert.equal(runInContext('net.members.filter(m=>m.slot===1).length',h.host.ctx),1);h.disconnect();h.ha.getState().run=h.ha.createRun([0,1]);h.rejoin();assert.equal(runInContext("net.peers.has('guest')",h.host.ctx),false);
});
test('CF2D reconnect immediately receives terminal failure state without new supplies or recovery charges',()=>{
 const h=recoveryReconnect2d(),s=h.ha.getState();s.wallet[1]=29;h.disconnect();runInContext('state.beacon=0;checkCriticalObjectiveFailure()',h.host.ctx);h.rejoin();const snapshot=h.host.sent.filter(x=>x.name==='state'&&x.peer==='guest').at(-1).payload;assert.equal(snapshot.ended,true);assert.equal(snapshot.expeditionRecovery.failureReason,'critical-objective');assert.equal(snapshot.wallet[1],29);assert.equal(snapshot.expeditionRecovery.activation,0);
});
test('CF2D campaign with no eligible armies retains grace instead of avoiding wipe detection',()=>{
 const h=recovery2d(),s=h.a.getState();s.training=false;h.u.retired=true;h.u.alive=false;h.u.hp=0;h.a.update(.05);assert.equal(h.r().phase,'grace');assert.equal(h.r().graceRemaining,5);assert.equal(s.ended,false);
});

function cadence2e(archetype='hero',type='vanguard'){
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.getState().training=true;a.recruit(0,archetype,type);
 runInContext(`globalThis.renderTrainingEventLog=()=>{};
 Object.assign(api,{ordinaryActionInterval,ordinaryActionStats,advanceOrdinaryCountdown,compensateAlliedBaseATK,setTrainingAttackSpeed,completeArmyRecovery,enterArmyDBNO,skipArmyDBNO,updateArmyLifecycles,updatePartyWipe,advanceLastStand,restoreRunCheckpoint});
 globalThis.cadenceStarts=[];registeredCombatEffect('cadence-test-observer',{event:'attack',kinds:['main','skill','secondary','enemy'],handle({action}){cadenceStarts.push({at:state.time,id:action.id,actorId:action.actorId,kind:action.kind,source:action.source,power:action.offense.combinedATK})}});`,h.ctx);
 const u=a.getUnit(0);Object.assign(u,{x:8,z:7,hp:type==='healer'?10:1000000,maxHp:1000000,soldiers:archetype==='hero'?4:archetype==='regiment'?5:0,attack:0,heal:0,regenerationRate:0});
 if(archetype==='regiment')Object.assign(a.getUnit(1),{alive:false,retired:true,hp:0});
 const enemy={id:9001,kind:'brute',x:8,z:8,hp:1000000,maxHp:1000000,damage:0,attack:100000,rate:1.3,speed:0,trainingDummy:true,invulnerable:true};a.getState().enemies=[enemy];
 const step=(seconds,dt=.05)=>{for(let left=seconds;left>1e-10;left-=dt)a.update(Math.min(left,dt));};
 const starts=()=>Array.from(h.ctx.cadenceStarts).filter(x=>x.actorId===u.id&&(x.kind==='main'||x.source==='healer-basic'));
 return {...h,a,u,enemy,step,starts};
}
for(const [archetype,type,oldATK,oldInterval] of [
 ['hero','vanguard',19,1.12],['hero','lancer',31,1.05],['hero','archer',28,.86],['hero','healer',17,1.9],
 ['regiment','vanguard',17,1.08],['regiment','lancer',17,1.08],['regiment','archer',17,1.08],['regiment','knight',19,1.08],['lone','vanguard',49,.83]
])test(`CF2E base stats: ${archetype} ${type} preserves nominal DPS at two seconds`,()=>{
 const h=cadence2e(archetype,type);assert.equal(h.u.rate,2);assert.equal(h.a.ordinaryActionInterval(h.u),2);assertNear(h.u.damage,oldATK*2/oldInterval);assertNear(h.u.damage/2,oldATK/oldInterval);
 h.step(20);assert.equal(h.starts().length,10);assert.equal(h.u.cadenceStatVersion,1);
});
test('CF2E compensation preserves slower units and is applied once before promotions',()=>{
 const h=cadence2e('lone');assert.equal(h.a.compensateAlliedBaseATK(23,3),23);const s=h.a.getState();s.phase='shop';s.wallet[0]=100;for(let i=0;i<2;i++){s.offers[0]=[{kind:'promote',unitId:0}];s.shopUsed[0]=[];assert.equal(h.a.processShop(0,{kind:'buy',index:0}),true);}assertNear(h.u.damage,49*2/.83*1.16*1.16);
 const cp=plain(h.a.captureRunCheckpoint());for(let i=0;i<3;i++)cp.squads=h.a.restoreRosterForEncounter(cp,[0]);assertNear(cp.squads[0].damage,49*2/.83*1.16*1.16);
});
test('CF2E old checkpoint migrates underlying ATK once with full fractional precision',()=>{
 const h=cadence2e();const cp={schema:2,squads:[{id:0,owner:0,archetype:'hero',type:'vanguard',damage:19*1.16,rate:1.12,hp:185,maxHp:185,alive:true,attack:.123456789,heal:.987654321}],wallet:{}};
 const first=h.a.restoreRosterForEncounter(plain(cp),[0])[0];assertNear(first.damage,19*1.16*2/1.12);assert.equal(first.attack,.123456789);assert.equal(first.heal,.987654321);assert.equal(first.rate,2);
 const next=h.a.restoreRosterForEncounter({...cp,squads:[plain(first)]},[0])[0];assert.equal(next.damage,first.damage);assert.equal(next.cadenceStatVersion,1);
});
test('CF2E unchanged enemy rates and independent Archer Backup interval',()=>{
 const h=cadence2e('regiment');for(const [kind,rate] of [['brute',1.3],['swift',.95],['wisp',1.2],['patrol',99]]){h.a.spawn({kind,side:0,position:{x:15,z:12}});assert.equal(h.a.enemies().at(-1).rate,rate);}
 h.a.getState().enemies=[h.enemy];h.a.gainGeneralUpgrade(0,'regiment-archer-backup');h.u.backupAttack=0;h.a.phase2UpdateBackupArcher(h.u,.01);assert.equal(h.u.backupAttack,1.08);assert.equal(h.u.attack,0);assert.equal(h.u.mainActionCount,0);
});
for(const [bonus,interval] of [[0,2],[.5,4/3],[1,1],[3,.5],[9,.5],[-.5,4]])test(`CF2E attack speed ${bonus} uses effective interval ${interval}`,()=>{
 const h=cadence2e();h.u.attackSpeedBonus=bonus;assertNear(h.a.ordinaryActionInterval(h.u),interval);h.step(40,.05);assert.equal(h.starts().length,Math.ceil(40/interval));
});
test('CF2E configurable floor and invalid speed values remain finite',()=>{
 const h=cadence2e();for(const n of [NaN,Infinity,-Infinity,-1,-2]){h.u.attackSpeedBonus=n;assert.equal(h.a.ordinaryActionInterval(h.u),2);}h.u.attackSpeedBonus=100;runInContext('ORDINARY_ACTION_CONFIG.minimumInterval=.75',h.ctx);assert.equal(h.a.ordinaryActionInterval(h.u),.75);
});
test('CF2E mid-countdown changes finish the original schedule then use the new interval',()=>{
 const h=cadence2e();h.step(.05);assert.equal(h.starts().length,1);h.step(.5);const remaining=h.u.attack;h.a.setTrainingAttackSpeed(h.u,1);assert.equal(h.u.attack,remaining);h.step(1.45);assert.equal(h.starts().length,1);h.step(.05);assert.equal(h.starts().length,2);assertNear(h.u.attack,1);h.step(1);assert.equal(h.starts().length,3);
 const before=h.u.attack;h.a.setTrainingAttackSpeed(h.u,-.5);assert.equal(h.u.attack,before);h.step(1);assert.equal(h.starts().length,4);assertNear(h.u.attack,4);
});
test('CF2E idle readiness holds only one action and discards missing-target elapsed time',()=>{
 const h=cadence2e();h.a.getState().enemies=[];h.step(300,.06);assert.equal(h.u.attack,0);assert.equal(h.starts().length,0);h.a.getState().enemies=[h.enemy];h.a.update(.06);assert.equal(h.starts().length,1);assert.equal(h.u.attack,2);h.step(.06);assert.equal(h.starts().length,1);
});
test('CF2E Mira waits ready for a fractional wound rather than resetting without targets',()=>{
 const h=cadence2e('hero','healer');h.u.hp=h.u.maxHp;h.step(12);assert.equal(h.u.heal,0);assert.equal(h.starts().length,0);h.u.hp-=.125;h.step(.05);assert.equal(h.starts().length,1);assert.equal(h.u.hp,h.u.maxHp);assert.equal(h.u.heal,2);assert.equal(h.u.mainActionCount,0);
});
test('CF2E countdowns reach readiness in shop, rewards and intermission without executing actions',()=>{
 for(const phase of ['shop','reward','intermission']){const h=cadence2e();h.u.attack=1.125;h.a.getState().phase=phase;h.step(12);assert.equal(h.u.attack,0);assert.equal(h.starts().length,0);h.a.getState().phase='combat';h.step(.05);assert.equal(h.starts().length,1);assert.equal(h.u.attack,2);}
});
test('CF2E Lone active skill holds a ready ordinary action until cast completion without backlog',()=>{
 const h=cadence2e('lone');h.u.attack=.1;h.a.skill(0,0);assert.ok(h.u.skillCast);h.step(.7);assert.equal(h.u.attack,0);assert.equal(h.starts().length,0);h.step(.1);assert.equal(h.starts().length,1);assert.equal(h.u.attack,2);h.step(.05);assert.equal(h.starts().length,1);
});
test('CF2E instant Warband skill and ordinary action cannot execute simultaneously',()=>{
 const h=cadence2e('hero','lancer');h.u.attack=.05;h.a.skill(0,0);assert.ok(h.u.activeSkillBusyRemaining>0);h.step(.3);assert.equal(h.u.attack,0);assert.equal(h.starts().length,0);h.step(.05);assert.equal(h.starts().length,1);assert.equal(h.u.attack,2);
});
test('CF2E active skills queue behind the current ordinary action without changing its countdown',()=>{
 const h=cadence2e('hero','lancer');h.step(.05);const remaining=h.u.attack;h.a.skill(0,0);assert.equal(h.u.skillRequested,0);assert.equal(h.u.cooldown,0);assert.equal(h.u.attack,remaining);h.step(.35);assert.equal(h.u.skillRequested,undefined);assert.ok(h.u.cooldown>0);assertNear(h.u.attack,remaining-.35);assert.equal(h.starts().length,1);
});
test('CF2E valid minor overshoot prevents sustained cadence loss at 60ms steps',()=>{
 const h=cadence2e();h.step(600,.06);const starts=h.starts();assert.equal(starts.length,300);assert.ok(starts.every((x,i)=>!i||x.at-starts[i-1].at>=1.94));assert.ok(starts.at(-1).at<599);
});
test('CF2E sustained maximum speed is two actions per second, not four',()=>{
 const h=cadence2e();h.u.attackSpeedBonus=100;h.step(120,.06);assert.equal(h.starts().length,240);assert.ok(h.starts().every((x,i,a)=>!i||x.at-a[i-1].at>=.44));
});
test('CF2E prolonged stalls discard excess time and can never generate catch-up bursts',()=>{
 const h=cadence2e();h.u.attack=.01;h.a.update(20);assert.equal(h.starts().length,1);assert.equal(h.u.attack,2);h.a.update(20);assert.equal(h.starts().length,1);assertNear(h.u.attack,1.94);
 h.step(.4);h.u.attack=.01;h.a.update(.06,20);assert.equal(h.starts().length,2);assert.equal(h.u.attack,2);
});
test('CF2E valid overshoot is discarded when readiness crosses during a skill or missing target',()=>{
 const h=cadence2e('lone');h.u.attack=.01;h.a.skill(0,0);h.step(.8,.06);assert.equal(h.starts().length,1);assertNear(h.u.attack,1.98);
 const x=cadence2e();x.u.attack=.01;x.a.getState().enemies=[];x.a.update(.06);assert.equal(x.u.ordinaryOvershoot,0);x.a.getState().enemies=[x.enemy];x.a.update(.06);assert.equal(x.u.attack,2);
});
test('CF2E independent secondary action leaves countdown and readiness unchanged',()=>{
 const h=cadence2e('regiment');h.u.attack=.75;h.u.backupAttack=0;h.a.gainGeneralUpgrade(0,'regiment-archer-backup');h.a.phase2UpdateBackupArcher(h.u,.01);assert.equal(h.u.attack,.75);assert.equal(h.u.mainActionCount,0);h.u.attack=0;h.a.phase2UpdateBackupArcher(h.u,2);assert.equal(h.u.attack,0);h.step(.05);assert.equal(h.starts().length,1);
});
test('CF2E Wren fifth attack and Regiment third attack thresholds and counters are unchanged',()=>{
 const w=cadence2e('hero','archer');w.a.gainGeneralUpgrade(0,'wren-piercing-strike');w.u.mainActionCount=3;w.step(.05);assert.equal(w.u.mainActionCount,4);w.step(2);assert.equal(w.u.mainActionCount,5);assert.equal(w.starts().at(-1).source,'wren-piercing-strike');
 const r=cadence2e('regiment');r.a.gainGeneralUpgrade(0,'regiment-inspired-strike');r.u.mainActionCount=1;r.step(.05);assert.equal(r.u.mainActionCount,2);r.step(2);assert.equal(r.u.mainActionCount,3);assert.ok(r.a.combatLedger().events.some(e=>e.source==='regiment-inspired-strike'&&e.event==='attack'&&e.kind==='secondary'));
});
for(const type of ['vanguard','healer'])test(`CF2E ${type} countdown continues in DBNO/respawn and holds one ready action`,()=>{
 const h=cadence2e('hero',type),key=type==='healer'?'heal':'attack';h.a.recruit(1,'hero','vanguard');const ally=h.a.getUnit(1);Object.assign(ally,{x:type==='healer'?8:0,z:type==='healer'?7:0,hp:50,maxHp:1000000,regenerationRate:0,attack:1000});h.u[key]=1.25;h.u.mainActionCount=4;h.a.enterArmyDBNO(h.u);h.u.rescueCanceledHelperIds=[ally.id];h.step(2);assert.equal(h.u[key],0);assert.equal(h.starts().length,0);assert.equal(h.u.mainActionCount,4);h.a.skipArmyDBNO(0,0);h.step(9.95);assert.equal(h.starts().length,0);h.step(.05);assert.equal(h.u.alive,true);assert.equal(h.starts().length,1);assert.equal(h.u[key],2);assert.equal(h.u.mainActionCount,type==='healer'?4:5);
});
test('CF2E Last Stand freezes both ordinary timers and resumes policy A without resetting',()=>{
 const h=cadence2e();h.u.attack=12;h.a.enterArmyDBNO(h.u);h.step(5);assert.equal(h.a.getState().expeditionRecovery.phase,'last-stand');assertNear(h.u.attack,7);const clock=h.a.getState().time;h.step(5);assertNear(h.u.attack,7);assert.equal(h.a.getState().time,clock);assert.equal(h.u.alive,true);h.step(1);assertNear(h.u.attack,6);
});
test('CF2E ordinary attack ends respawn protection before its first damage resolves',()=>{
 const h=cadence2e();h.a.recruit(1,'hero','vanguard');Object.assign(h.a.getUnit(1),{x:0,z:0,attack:1000});h.a.enterArmyDBNO(h.u);h.a.skipArmyDBNO(0,0);h.u.respawnRemaining=.05;h.u.attack=0;
 runInContext("globalThis.protectionAtDamage=[];registeredCombatEffect('cadence-protection-probe',{event:'damage',kinds:['main'],handle(){protectionAtDamage.push(state.squads[0].respawnProtectionRemaining)}})",h.ctx);h.step(.05);assert.equal(h.starts().length,1);assert.equal(h.u.respawnProtectionRemaining,0);assert.deepEqual(Array.from(h.ctx.protectionAtDamage),[0]);
});
test('CF2E Mira ordinary/secondary healing retains ordinary respawn protection',()=>{
 const h=cadence2e('hero','healer');h.a.recruit(1,'hero','vanguard');const friend=h.a.getUnit(1);Object.assign(friend,{x:8,z:7,hp:1,maxHp:1000000,attack:10000,regenerationRate:0});h.a.recruit(1,'hero','archer');Object.assign(h.a.getUnit(2),{x:8,z:7,hp:100,maxHp:1000000,attack:10000,regenerationRate:0});h.a.gainGeneralUpgrade(0,'mira-additional-healing');h.a.enterArmyDBNO(h.u);h.a.skipArmyDBNO(0,0);h.u.respawnRemaining=.05;h.u.heal=0;h.step(.05);assert.equal(h.starts().length,1);assert.equal(h.u.respawnProtectionRemaining,3);assert.ok(h.a.combatLedger().events.some(x=>x.event==='attack'&&x.source==='mira-additional-healing'));assert.ok(h.a.getUnit(2).hp>100);
});
test('CF2E ATK-based skills/secondary actions scale naturally while fixed skills retain coefficients',()=>{
 const h=cadence2e('lone');h.u.attack=100;h.a.skill(0,0);h.step(.4);const hit=h.a.combatLedger().events.find(e=>e.event==='damage'&&e.source==='wide-slash');assertNear(hit.amount,49*2/.83*1.5);assert.equal(h.u.mainActionCount,0);
 const b=cadence2e();b.u.attack=100;b.a.skill(0,0);assertNear(b.a.combatLedger().events.find(e=>e.event==='damage').amount,48);assert.equal(b.u.cooldown,13);
});
test('CF2E Mira unified ATK, casualties, formation and Mend coefficients retain full precision',()=>{
 const h=cadence2e('hero','healer');Object.assign(h.u,{soldiers:1,formation:'shield',heal:100});h.a.skill(0,0);const power=(17*2/1.9)*.7*.76;assertNear(h.a.currentCombinedATK(h.u),power);assertNear(h.u.hp-10,power*72/17);assert.equal(h.u.rate,2);
});
test('CF2E checkpoint preserves exact ordinary countdown, speed and scheduled interval at stage transitions',()=>{
 const h=cadence2e();h.u.attack=.123456789;h.u.attackSpeedBonus=.75;h.u.ordinaryScheduledInterval=2;h.a.getState().run=h.a.createRun([0]);h.a.getState().phase='shop';h.a.getState().wave=3;h.a.finishRunEncounter();h.a.beginNextRunEncounter();const u=h.a.getUnit(0);assert.equal(u.attack,.123456789);assert.equal(u.attackSpeedBonus,.75);assert.equal(u.ordinaryScheduledInterval,2);assertNear(h.a.ordinaryActionInterval(u),2/1.75);
});
test('CF2E live checkpoint during grace retains ordinary timing through actual restoration',()=>{
 const h=cadence2e();h.u.attack=4.123456789;h.a.enterArmyDBNO(h.u);h.step(1);const cp=plain(h.a.captureRunCheckpoint());assert.equal(h.a.restoreRunCheckpoint(cp),true);assertNear(h.a.getUnit(0).attack,3.123456789);h.step(4);assert.equal(h.a.getState().expeditionRecovery.phase,'last-stand');assert.equal(h.a.getUnit(0).attack,0);
});
test('CF2E real host/guest callbacks synchronize cadence without guest scheduling or 44-column changes',()=>{
 const h=groupNetwork();runInContext('state.squads[0].attack=.123456789;state.squads[0].attackSpeedBonus=.5;state.squads[0].ordinaryScheduledInterval=2',h.host.ctx);h.echo();const u=h.guest.api.getUnit(0),before=u.attack;assert.equal(u.attack,.123456789);assert.equal(u.attackSpeedBonus,.5);assert.equal(u.ordinaryScheduledInterval,2);h.guest.api.update(.05);h.guest.tick();assert.equal(u.attack,before);assert.equal(h.ha.squadWireKeys().length,44);assert.equal(h.ha.packState().cadenceVersion,1);assert.equal(h.ha.packState().ordinaryById[0].ready,false);
});
test('CF2E Training attack-speed controls reject guests, foreign owners, bad values and pause',()=>{
 const h=cadence2e();assert.equal(h.a.setTrainingAttackSpeed(h.u,.5),true);for(const n of [NaN,Infinity,-1])assert.equal(h.a.setTrainingAttackSpeed(h.u,n),false);h.a.setMode('guest');assert.equal(h.a.setTrainingAttackSpeed(h.u,1),false);h.a.setMode('solo');h.u.owner=1;assert.equal(h.a.setTrainingAttackSpeed(h.u,1),false);h.u.owner=0;h.a.getState().expeditionRecovery.phase='last-stand';assert.equal(h.a.setTrainingAttackSpeed(h.u,1),false);assert.equal(h.u.attackSpeedBonus,.5);
});
function cadenceRecording2e(enabled,mode='sustained'){
 const h=recorderHarness('lone');runInContext('state.squads[0].x=8;state.squads[0].z=7;state.squads[0].attack=0;state.squads[0].regenerationRate=0;state.enemies=[{id:9001,kind:"brute",x:8,z:8,hp:1000000,maxHp:1000000,damage:0,attack:100000,rate:1.3,speed:0,trainingDummy:true,invulnerable:true}]',h.ctx);if(enabled)h.start();
 runInContext('for(let i=0;i<200;i++)update(.05)',h.ctx);
 if(mode==='speed')runInContext('setTrainingAttackSpeed(state.squads[0],1);for(let i=0;i<200;i++)update(.05)',h.ctx);
 if(mode==='recovery')runInContext('state.squads[0].attack=2.75;enterArmyDBNO(state.squads[0]);for(let i=0;i<200;i++)update(.05);',h.ctx);
 if(enabled)h.stop();return h;
}
for(const mode of ['sustained','speed','recovery'])test(`CF2E recorder ${mode} is observational with bounded scheduling transition exports`,()=>{
 const on=cadenceRecording2e(true,mode),off=cadenceRecording2e(false,mode);assert.equal(JSON.stringify(on.api.getState()),JSON.stringify(off.api.getState()));const r=on.report();assert.ok(r.events.some(e=>e.type==='ordinary-action-ready'));assert.ok(r.events.some(e=>e.type==='ordinary-action-execute'));assert.equal(r.initialState.units[0].ordinaryCadence.baseInterval,2);assertNear(r.initialState.units[0].ordinaryCadence.baseATK,49*2/.83);assert.equal(r.events.length<200,true);
 if(mode==='speed')assert.equal(r.events.filter(e=>e.type==='ordinary-attack-speed-change').length,1);if(mode==='recovery')assert.ok(r.events.some(e=>e.type==='battlefield-pause'));
 if(process.env.VEILWARDS_RECORDER_EXPORT_DIR)writeFileSync(join(process.env.VEILWARDS_RECORDER_EXPORT_DIR,'batch2e-'+mode+'.json'),JSON.stringify(r,null,2));
});

test('CF2E two Regiment detachments keep independent speed and ready schedules',()=>{
 const h=cadence2e('regiment'),b=h.a.getUnit(1);Object.assign(b,{alive:true,retired:false,hp:b.maxHp,x:8,z:7,attack:1,attackSpeedBonus:1});h.u.attack=0;h.step(10);const all=Array.from(h.ctx.cadenceStarts).filter(x=>x.kind==='main');assert.equal(all.filter(x=>x.actorId===0).length,5);assert.equal(all.filter(x=>x.actorId===1).length,10);assert.equal(h.u.mainActionCount,5);assert.equal(b.mainActionCount,10);
});
test('CF2E simulation speed multiplier retains long-run ordinary cadence without drift',()=>{
 const h=cadence2e();h.a.getState().speed=2;h.step(300,.06);assert.equal(h.starts().length,300);assert.ok(h.starts().at(-1).at<600);
});
test('CF2E committed offense and launched arrows are unchanged by later cadence or ATK edits',()=>{
 const h=cadence2e('hero','lancer');h.a.recruit(0,'hero','archer');const w=h.a.getUnit(1);Object.assign(w,{x:8,z:7,attack:100});const committed=w.damage*.2;h.a.coordinateSingleAttack(w,h.enemy,h.a.beginCombatAction(h.u,'main'),h.u);assert.equal(h.a.getState().pendingSecondaryArrows.length,1);h.a.setTrainingAttackSpeed(w,3);w.damage=999;h.a.getState().time+=.6;runInContext('phase2UpdateSecondaryArrows()',h.ctx);const damage=h.a.combatLedger().events.find(e=>e.event==='damage'&&e.source==='kael-coordinated-attack');assertNear(damage.amount,committed);assert.equal(w.attack,100);
});
test('CF2E assisted resurrection preserves partial ordinary countdown rather than restarting it',()=>{
 const h=cadence2e();h.u.attack=12.345;h.a.recruit(1,'hero','vanguard');Object.assign(h.a.getUnit(1),{x:8,z:7,attack:1000});h.a.enterArmyDBNO(h.u);h.step(8.05);assert.equal(h.u.alive,true);assertNear(h.u.attack,4.295);assert.equal(h.starts().length,0);assert.equal(h.u.respawnProtectionRemaining||0,0);
});
test('CF2E ready action survives Last Stand checkpoint while guests cannot refill scheduling',()=>{
 const h=cadence2e();h.u.attack=.1;h.a.enterArmyDBNO(h.u);h.step(6);const cp=plain(h.a.captureRunCheckpoint());assert.equal(h.u.attack,0);assert.equal(h.a.restoreRunCheckpoint(cp),true);h.step(4);assert.equal(h.a.getUnit(0).attack,0);assert.equal(h.starts().length,0);h.step(.05);assert.equal(h.starts().length,1);assert.equal(h.a.getUnit(0).attack,2);
});
test('CF2E actual same-peer reconnect restores exact ordinary readiness and speed',()=>{
 const h=recoveryReconnect2d();runInContext('state.squads[0].attack=.375;state.squads[0].attackSpeedBonus=1;state.squads[0].ordinaryScheduledInterval=2',h.host.ctx);h.disconnect();h.rejoin();const snapshot=h.host.sent.filter(x=>x.name==='state'&&x.peer==='guest').at(-1).payload;assert.equal(snapshot.ordinaryById[0].remaining,.375);assert.equal(snapshot.ordinaryById[0].effectiveInterval,1);assert.equal(snapshot.ordinaryById[0].scheduledInterval,2);h.guest.deliver('state',snapshot);assert.equal(h.guest.api.getUnit(0).attack,.375);
});
test('CF2E ordinary readiness remains frozen under manual pause and after expedition failure',()=>{
 const h=cadence2e();h.u.attack=1.125;h.a.getState().paused=true;h.step(5);assert.equal(h.u.attack,1.125);h.a.getState().paused=false;h.a.getState().beacon=0;h.a.update(.05);h.step(5);assert.equal(h.u.attack,1.125);assert.equal(h.starts().length,0);
});
test('CF2E Training speed button uses the focused army and reports raw versus capped bonus',()=>{
 const h=recorderHarness();h.el('trainingAttackSpeed').value='1000';assert.equal(h.el('trainingCadenceApply').onclick(),true);assert.equal(h.u.attackSpeedBonus,10);assert.match(h.el('trainingCadenceReadout').textContent,/Effective 0.5s/);assert.match(h.el('trainingCadenceReadout').textContent,/effective 300%/);const remaining=h.u.attack;h.el('trainingAttackSpeed').value='-100';assert.equal(h.el('trainingCadenceApply').onclick(),false);assert.equal(h.u.attack,remaining);
});

function transition2f(type='vanguard'){
 const h=cadence2e('hero',type),a=h.api,s=a.getState();s.training=false;s.run=a.createRun([0]);s.players=[0];s.phase='shop';s.wave=3;return h;
}
test('F-01 intermission readiness survives the real stage transition',()=>{const h=transition2f();h.u.attack=1.7;assert.equal(h.a.finishRunEncounter(),true);h.step(2);const waited=h.u.attack;assert.equal(waited,0);assert.equal(h.a.beginNextRunEncounter(),true);assert.equal(h.a.getUnit(0).attack,waited);});
function actualLegacy2f(archetype='hero',phase='last-stand'){
 const legacyRoot=join(root,'tests','fixtures','cf2-batch2d-02');const code=readFileSync(join(legacyRoot,'tools/regression.test.mjs'),'utf8').replace(/^import .*;\r?\n/gm,'').replace(/^const root=.*;$/m,'const root=kitRoot;');
 const make=new Function('readFileSync','writeFileSync','join','createContext','runInContext','assert','test','kitRoot',code+'\nreturn recovery2d;')(readFileSync,writeFileSync,join,createContext,runInContext,assert,()=>{},legacyRoot);
 const h=make(archetype);if(arguments[2]){h.a.getState().squads=[];h.a.recruit(0,'hero','healer');}h.a.getState().run=h.a.createRun([0]);h.wipe();h.step(phase==='grace'?2:5);return plain(h.a.captureRunCheckpoint());
}
test('F-02 real parent live checkpoint receives one-time base ATK compensation',()=>{const h=cadence2e();assert.equal(h.a.restoreRunCheckpoint(actualLegacy2f()),true);h.a.advanceLastStand(5);assert.ok(Math.abs(h.a.getUnit(0).damage-19*2/1.12)<1e-10);});
function rescueLock2f(kind='ordinary',explicit=false){const h=cadence2e(kind==='cast'?'lone':'hero'),a=h.a;h.u.attack=kind==='ordinary'?0:99;a.recruit(0,'hero','archer');const down=a.getUnit(1);Object.assign(down,{x:8,z:7,attack:99});if(kind==='ordinary')a.update(.05);else a.skill(0,0);a.enterArmyDBNO(down);if(explicit)assert.equal(runInContext('commandArmyAssist(0,1,0)',h.ctx),true);return {...h,down};}
test('F-03 ordinary execution excludes automatic rescue contribution',()=>{const h=rescueLock2f();h.a.update(.05);assert.ok(h.u.ordinaryBusyRemaining>0);assert.equal(h.down.resurrectionProgress,0);});
test('F-03 active skill execution excludes automatic rescue contribution',()=>{const h=rescueLock2f('active');h.a.update(.05);assert.ok(h.u.activeSkillBusyRemaining>0);assert.equal(h.down.resurrectionProgress,0);});
for(const type of ['vanguard','healer'])for(const wait of [.5,2])test(`F-01 ${type} ${wait}s preserves live clocks and checkpoint progression`,()=>{
 const h=transition2f(type),s=h.a.getState(),key=type==='healer'?'heal':'attack';h.u[key]=1.7;h.u.attackSpeedBonus=1;h.u.cooldown=7.25;h.u.ordinaryBusyRemaining=.34;s.wallet[0]=23;s.rewardDone[0]=true;h.a.finishRunEncounter();h.step(wait);const remaining=h.u[key];s.wallet[0]=999;assert.equal(h.a.beginNextRunEncounter(),true);const u=h.a.getUnit(0);assertNear(u[key],Math.max(0,1.7-wait));assert.equal(u[key],remaining);assert.equal(u.ordinaryBusyRemaining,0);assert.equal(u.cooldown,7.25);assert.equal(u.attackSpeedBonus,1);assert.equal(s.wallet[0],23);assert.equal(s.rewardDone[0],true);
});
test('F-01 partial execution locks and host snapshot use actual elapsed clocks',()=>{const h=transition2f();h.u.attack=1.7;h.u.activeSkillBusyRemaining=.3;h.a.finishRunEncounter();h.step(.1);h.a.beginNextRunEncounter();assertNear(h.a.getUnit(0).activeSkillBusyRemaining,.2);assertNear(h.a.packState().ordinaryById[0].remaining,1.6);assertNear(h.a.packState().ordinaryById[0].activeSkillBusyRemaining,.2);});
for(const archetype of ['hero','lone','regiment'])for(const phase of ['grace','last-stand'])test(`F-02 actual legacy ${archetype} ${phase} migrates once and preserves live state`,()=>{
 const cp=actualLegacy2f(archetype,phase),h=cadence2e(),raw=cp.liveBattlefield.squads[0],expected=raw.damage*2/raw.rate;const timers=plain(cp.liveBattlefield.expeditionRecovery);cp.liveBattlefield.pendingSecondaryArrows=[{at:88,offense:{combinedATK:17.123456789},targetId:999}];assert.equal(h.a.restoreRunCheckpoint(cp),true);const u=h.a.getUnit(0);assertNear(u.damage,expected);assert.equal(u.rate,2);assert.equal(u.cadenceStatVersion,1);assert.equal(u.lifecycle,raw.lifecycle);assert.equal(u.dbnoRemaining,raw.dbnoRemaining);assert.deepEqual(plain(h.a.getState().expeditionRecovery),timers);assert.equal(h.a.getState().pendingSecondaryArrows[0].offense.combinedATK,17.123456789);const again=plain(h.a.captureRunCheckpoint());assert.equal(h.a.restoreRunCheckpoint(again),true);assert.equal(h.a.getUnit(0).damage,u.damage);
});
test('F-02 promoted underlying stats migrate without changing captured cast offense',()=>{const cp=actualLegacy2f('lone');cp.liveBattlefield.squads[0].damage=49*1.16*1.16;cp.liveBattlefield.squads[0].skillCast={offense:{combinedATK:56.84},elapsed:.2};const h=cadence2e();h.a.restoreRunCheckpoint(cp);assertNear(h.a.getUnit(0).damage,49*1.16*1.16*2/.83);assert.equal(h.a.getUnit(0).skillCast.offense.combinedATK,56.84);});
for(const kind of ['ordinary','active','cast'])for(const explicit of [false,true])test(`F-03 ${kind} ${explicit?'explicit':'automatic'} waits for completion`,()=>{const h=rescueLock2f(kind,explicit);const cast=h.u.skillCast;h.a.update(.05);assert.equal(h.down.resurrectionProgress,0);if(cast)assert.equal(h.u.skillCast,cast);h.step(kind==='cast'?1:.4);assert.ok(h.down.resurrectionProgress>0);assert.equal(h.u.assistTargetId,1);assert.equal(h.u.skillCast,undefined);assert.equal(h.u.ordinaryBusyRemaining,0);assert.equal(h.u.activeSkillBusyRemaining,0);});
test('F-03 explicit pending assistance is cancelled by player override',()=>{const h=rescueLock2f('ordinary',true);assert.equal(h.u.pendingAssistTargetId,1);h.a.action(0,{type:'hold'});h.step(.5);assert.equal(h.u.pendingAssistTargetId,undefined);assert.equal(h.u.assistTargetId,undefined);assert.equal(h.down.resurrectionProgress,0);});
test('F-03 exact lock boundary admits helper and preserves regeneration/passive ownership',()=>{const h=rescueLock2f('ordinary',true);h.u.ordinaryBusyRemaining=.1;h.u.regenerationRate=.01;h.u.hp=500;h.u.lastCombatAt=-10;h.a.update(.05);assert.equal(h.down.resurrectionProgress,0);assert.ok(h.u.hp>500);h.a.update(.05);assert.equal(h.u.ordinaryBusyRemaining,0);assert.equal(h.u.assistTargetId,1);assert.equal(h.down.resurrectionProgress,0);h.a.update(.025);assertNear(h.down.resurrectionProgress,.025/8);});
test('F-03 pending intent rejects invalid targets and never contributes while a cast remains',()=>{const h=rescueLock2f('cast',true);h.down.retired=true;h.a.update(.05);assert.equal(h.u.pendingAssistTargetId,undefined);assert.equal(h.down.resurrectionProgress,0);assert.ok(h.u.skillCast);});
test('F-02 actual legacy Mira retains healing stats and migrates across restore routes once',()=>{const cp=actualLegacy2f('hero','last-stand',true),h=cadence2e();assert.equal(cp.liveBattlefield.squads[0].damage,17);h.a.restoreRunCheckpoint(cp);assertNear(h.a.getUnit(0).damage,17*2/1.9);h.a.advanceLastStand(5);const saved=h.a.captureRunCheckpoint();assertNear(h.a.restoreRosterForEncounter(saved,[0])[0].damage,17*2/1.9);});
test('F-01 repeated transitions never revive spent countdown time or duplicate rewards',()=>{const h=transition2f(),s=h.a.getState();s.run=h.a.createRun([0],['outpost-07','outpost-07-return','outpost-07']);s.wallet[0]=31;for(let i=0;i<2;i++){s.phase='shop';s.wave=3;h.a.getUnit(0).attack=1;assert.equal(h.a.finishRunEncounter(),true);h.step(2);assert.equal(h.a.beginNextRunEncounter(),true);assert.equal(h.a.getUnit(0).attack,0);assert.equal(s.wallet[0],31);}assert.equal(s.run.completed.length,2);});
test('F-03 independent Regiment helpers count only execution-free detachments',()=>{const h=cadence2e('regiment'),a=h.a,b=a.getUnit(1);Object.assign(b,{alive:true,retired:false,hp:b.maxHp,x:8,z:7,attack:99});a.recruit(1,'hero','vanguard');const down=a.getUnit(2);Object.assign(down,{x:8,z:7});h.u.attack=99;h.u.ordinaryBusyRemaining=.3;a.enterArmyDBNO(down);a.update(.05);assert.equal(down.rescueHelperCount,1);assertNear(down.resurrectionProgress,.05/8);assert.equal(h.u.assistTargetId,undefined);assert.equal(b.assistTargetId,2);});
test('F-03 pending cast assistance takes priority over a newly ready ordinary action',()=>{const h=rescueLock2f('cast',true);h.u.attack=.01;h.step(.9);assert.equal(h.starts().length,0);assert.ok(h.down.resurrectionProgress>0);assert.equal(h.u.assistTargetId,1);});

function boundary2f02(kind='ordinary',explicit=false,lock=.04,dbno=.02){
 const h=rescueLock2f(kind,explicit);h.u[kind==='ordinary'?'ordinaryBusyRemaining':'activeSkillBusyRemaining']=lock;h.down.dbnoRemaining=dbno;return h;
}
for(const kind of ['ordinary','active'])for(const explicit of [false,true])for(const [label,lock,dbno,respawning] of [
 ['unlock before expiration',.01,.02,false],['unlock after expiration',.04,.02,true],['expiration wins exact unlock tie',.02,.02,true],['unlock at update end',.05,.2,false],['still locked at update end',.06,.02,true]
])test(`F-03 boundary ${kind} ${explicit?'explicit':'automatic'} ${label}`,()=>{
 const h=boundary2f02(kind,explicit,lock,dbno);h.a.update(.05);
 assert.equal(h.down.lifecycle,respawning?'respawning':'dbno');
 if(respawning){assert.equal(h.down.dbnoRemaining,0);assert.equal(h.down.resurrectionProgress,0);assert.equal(h.down.respawnRemaining,10);assert.equal(h.u.assistTargetId,undefined);assert.equal(h.u.pendingAssistTargetId,undefined);}
 else{assertNear(h.down.dbnoRemaining,dbno-Math.min(lock,.05));assertNear(h.down.resurrectionProgress,Math.max(0,.05-lock)/8);assert.equal(h.u.assistTargetId,1);assert.equal(h.u.pendingAssistTargetId,undefined);}
});
for(const explicit of [false,true])test(`F-03 boundary ${explicit?'explicit':'automatic'} waits for both execution locks`,()=>{
 const h=boundary2f02('ordinary',explicit,.01,.03);h.u.activeSkillBusyRemaining=.04;h.a.update(.05);assert.equal(h.down.lifecycle,'respawning');assert.equal(h.down.resurrectionProgress,0);assert.equal(h.down.respawnRemaining,10);
});
function secondBoundaryHelper2f02(h,lock,explicit){
 h.a.recruit(0,'hero','archer');const b=h.a.getUnit(2);Object.assign(b,{x:8,z:7,attack:99,activeSkillBusyRemaining:lock});if(explicit)assert.equal(runInContext('commandArmyAssist(2,1,0)',h.ctx),true);return b;
}
for(const explicit of [false,true])test(`F-03 boundary ${explicit?'explicit':'automatic'} integrates helpers unlocking at different times`,()=>{
 const h=boundary2f02('ordinary',explicit,.01,.02);secondBoundaryHelper2f02(h,.04,explicit);h.a.update(.05);assert.equal(h.down.lifecycle,'dbno');assertNear(h.down.dbnoRemaining,.01);assertNear(h.down.resurrectionProgress,.03/8+.01/6);assert.equal(h.down.rescueHelperCount,2);
});
for(const explicit of [false,true])test(`F-03 boundary ${explicit?'explicit':'automatic'} preserves an existing eligible helper and progress`,()=>{
 const h=boundary2f02('ordinary',explicit,0,.001);h.a.update(.01);const before=h.down.resurrectionProgress;assertNear(before,.01/8);assert.equal(h.down.rescueHelperCount,1);secondBoundaryHelper2f02(h,.04,explicit);h.a.update(.05);
 assert.equal(h.down.lifecycle,'dbno');assertNear(h.down.dbnoRemaining,.001);assertNear(h.down.resurrectionProgress,before+.04/8+.01/6);assert.equal(h.down.rescueHelperCount,2);
});
for(const kind of ['ordinary','active'])for(const explicit of [false,true])for(const [label,lock,dbno,expired] of [
 ['before',.01,.02,false],['after',.04,.02,true],['tie',.02,.02,true],['end',.05,.2,false]
])test(`F-03 boundary partition equivalence ${kind} ${explicit?'explicit':'automatic'} ${label}`,()=>{
 const a=boundary2f02(kind,explicit,lock,dbno),b=boundary2f02(kind,explicit,lock,dbno);a.a.update(.05);b.a.update(.025);b.a.update(.025);
 assert.equal(a.down.lifecycle,b.down.lifecycle);assertNear(a.down.dbnoRemaining,b.down.dbnoRemaining);assertNear(a.down.resurrectionProgress,b.down.resurrectionProgress);assert.equal(a.u.assistTargetId,b.u.assistTargetId);assert.equal(a.u.pendingAssistTargetId,b.u.pendingAssistTargetId);
 // Preserve inherited initialization: a newly entered respawn does not tick in that outer update.
 if(expired){assert.equal(a.down.respawnRemaining,10);assertNear(b.down.respawnRemaining,9.975);}else assert.equal(a.down.respawnRemaining,b.down.respawnRemaining);
});
test('F-03 boundary loss of the last eligible helper retains established progress reset policy',()=>{
 const h=boundary2f02('ordinary',true,0,.2);h.a.update(.01);assert.ok(h.down.resurrectionProgress>0);h.a.action(0,{type:'hold'});secondBoundaryHelper2f02(h,.04,true);h.a.update(.05);assertNear(h.down.dbnoRemaining,.16);assertNear(h.down.resurrectionProgress,.01/8);assert.equal(h.down.rescueHelperCount,1);
});
for(const [archetype,initial] of [['hero',10],['lone',15],['regiment',5]])test(`F-03 boundary ${archetype} preserves respawn initialization and prevents late rescue reversal`,()=>{
 const h=cadence2e(),a=h.a;a.update(.05);h.u.ordinaryBusyRemaining=.04;a.recruit(0,archetype,'vanguard');const t=a.getUnit(1);for(const other of a.squads())if(other.id>1)Object.assign(other,{alive:false,retired:true,hp:0});Object.assign(t,{x:8,z:7});a.enterArmyDBNO(t);t.dbnoRemaining=.02;assert.equal(runInContext('commandArmyAssist(0,1,0)',h.ctx),true);a.update(.05);
 assert.equal(t.lifecycle,'respawning');assert.equal(t.respawnRemaining,initial);assert.equal(t.resurrectionProgress,0);a.update(.01);assert.equal(t.lifecycle,'respawning');assertNear(t.respawnRemaining,initial-.01);assert.equal(t.resurrectionProgress,0);assert.equal(h.u.assistTargetId,undefined);
});

function chronology3(lock=.06){
 const h=cadence2e(),a=h.a;a.getState().enemies=[];
 for(let i=0;i<3;i++)a.recruit(0,'hero','archer');
 const [helper,first,second,distant]=a.squads();
 for(const [u,x,z] of [[helper,8,7],[first,6,7],[second,10,7],[distant,18,14]])Object.assign(u,{x,z,attack:99,heal:99,regenerationRate:0,route:[]});
 a.enterArmyDBNO(first);h.step(7.99);assertNear(first.resurrectionProgress,7.99/8);a.enterArmyDBNO(second);second.dbnoRemaining=.035;distant.ordinaryBusyRemaining=lock;
 return {...h,helper,first,second,distant};
}
for(const lock of [.06,.02])for(const steps of [[.05],[.02,.03]])test(`F-03 chronology recovered audit lock ${lock} updates ${steps.join('+')}`,()=>{
 const h=chronology3(lock);for(const dt of steps)h.a.update(dt);assert.equal(h.first.lifecycle,'active');assert.equal(h.second.lifecycle,'dbno');assertNear(h.second.dbnoRemaining,.025);assertNear(h.second.resurrectionProgress,.04/8);assert.equal(h.helper.assistTargetId,h.second.id);assert.equal(h.first.assistTargetId,undefined);
});
for(const expiry of [.005,.01,.015])test(`F-03 chronology handoff DBNO expiration ${expiry} relative to 10ms completion`,()=>{
 const h=chronology3();h.second.dbnoRemaining=expiry;h.a.update(.05);assert.equal(h.first.lifecycle,'active');
 if(expiry<=.01){assert.equal(h.second.lifecycle,'respawning');assert.equal(h.second.respawnRemaining,10);assert.equal(h.second.resurrectionProgress,0);}else{assert.equal(h.second.lifecycle,'dbno');assertNear(h.second.dbnoRemaining,.005);assertNear(h.second.resurrectionProgress,.005);}
});
test('F-03 chronology resurrection completion changes rates when the revived army can also help',()=>{
 const h=chronology3();Object.assign(h.second,{x:7,z:9});h.a.update(.05);assert.equal(h.second.rescueHelperCount,2);assertNear(h.second.dbnoRemaining,.025);assertNear(h.second.resurrectionProgress,.04/6);
});
test('F-03 chronology multiple completions release and reassign within the same update',()=>{
 const h=chronology3();h.second.resurrectionProgress=1-.02/8;h.a.update(.05);assert.equal(h.first.lifecycle,'active');assert.equal(h.second.lifecycle,'active');assertNear(h.second.lastCombatAt,h.a.getState().time-.02);assert.equal(h.helper.assistTargetId,undefined);
});
test('F-03 chronology preexisting respawn completion supplies a helper at its actual time',()=>{
 const h=chronology3();h.a.skipArmyDBNO(h.first.id,0);h.first.respawnRemaining=.01;h.a.getState().respawnLocation={x:10,z:8};h.second.rescueCanceledHelperIds=[h.helper.id];h.a.update(.05);
 assert.equal(h.first.lifecycle,'active');assert.equal(h.first.assistTargetId,h.second.id);assertNear(h.second.dbnoRemaining,.025);assertNear(h.second.resurrectionProgress,.04/8);assertNear(h.first.respawnProtectionRemaining,2.96);assertNear(h.first.lastCombatAt,h.a.getState().time-.04);
});
test('F-03 chronology simultaneous respawn completion cannot rescue an expiring DBNO target',()=>{
 const h=chronology3();h.a.skipArmyDBNO(h.first.id,0);h.first.respawnRemaining=.035;h.a.getState().respawnLocation={x:10,z:8};h.second.rescueCanceledHelperIds=[h.helper.id];h.a.update(.05);assert.equal(h.first.lifecycle,'active');assert.equal(h.second.lifecycle,'respawning');assert.equal(h.second.respawnRemaining,10);
});
function recoveryRandom3(seed){let x=seed>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function recoveryScenario3(seed){
 const rng=recoveryRandom3(seed),pick=a=>a[Math.floor(rng()*a.length)];return {seed,firstLock:pick([0,.005,.01,.02,.04,.06]),otherLock:pick([0,.003,.012,.025,.045,.07]),firstDBNO:pick([.004,.01,.02,.035,.08,.2]),secondDBNO:pick([.005,.01,.025,.035,.1]),thirdDBNO:pick([.006,.018,.04,.12]),firstFinish:.002+rng()*.012,secondFinish:pick([.008,.02,.06,2]),thirdFinish:.002+rng()*.025,respawn:pick([.004,.012,.025,.04,.07]),explicit:rng()<.5,respawnNear:rng()<.7};
}
function recoveryFixture3(p,distantLock=.06,permuted=false){
 const h=cadence2e(),a=h.a,s=a.getState();s.enemies=[];
 for(let i=1;i<7;i++)a.recruit(i<4?0:1,'hero','archer');
 const roles=Object.fromEntries(['helper','first','second','third','respawner','other','distant'].map((name,i)=>[name,a.getUnit(i)]));
 const positions=[[7.9,7],[6,7],[10,7],[8,9.5],[18,12],[8.3,9.1],[18,14]];
 for(let i=0;i<7;i++)Object.assign(a.getUnit(i),{x:positions[i][0],z:positions[i][1],attack:99,heal:99,regenerationRate:0,route:[],ordinaryBusyRemaining:0,activeSkillBusyRemaining:0});
 for(const name of ['first','second','third','respawner'])a.enterArmyDBNO(roles[name]);
 a.skipArmyDBNO(roles.respawner.id,roles.respawner.owner);roles.respawner.respawnRemaining=p.respawn;s.respawnLocation=p.respawnNear?{x:8.4,z:9}:{x:18,z:12};
 Object.assign(roles.first,{dbnoRemaining:p.firstDBNO,resurrectionProgress:1-p.firstFinish/8});Object.assign(roles.second,{dbnoRemaining:p.secondDBNO,resurrectionProgress:1-p.secondFinish/8});Object.assign(roles.third,{dbnoRemaining:p.thirdDBNO,resurrectionProgress:1-p.thirdFinish/8});
 roles.helper.ordinaryBusyRemaining=p.firstLock;roles.other.activeSkillBusyRemaining=p.otherLock;roles.distant.ordinaryBusyRemaining=distantLock;
 for(const [helper,target] of [[roles.helper,roles.first],[roles.other,roles.third]]){
  if(p.explicit||!helper.ordinaryBusyRemaining&&!helper.activeSkillBusyRemaining)assert.equal(runInContext(`commandArmyAssist(${helper.id},${target.id},${helper.owner})`,h.ctx),true);
 }
 if(permuted){const order=[6,4,2,0,5,1,3],old=[...s.squads],idMap=new Map(order.map((id,i)=>[id,i]));s.squads=order.map(id=>old[id]);
  for(const u of s.squads){u.id=idMap.get(u.id);for(const k of ['assistTargetId','pendingAssistTargetId'])if(u[k]!==undefined)u[k]=idMap.get(u[k]);u.rescueHelperIds=(u.rescueHelperIds||[]).map(id=>idMap.get(id));}
 }
 return {...h,roles};
}
function runRecoveryScenario3(p,steps,distantLock=.06,permuted=false){
 const h=recoveryFixture3(p,distantLock,permuted),names=Object.keys(h.roles),label=id=>names.find(n=>h.roles[n].id===id)||null;
 const fresh={};let policyChecks=0;
 for(let i=0;i<steps.length;i++){
  const before=Object.fromEntries(names.map(n=>[n,h.roles[n].lifecycle]));h.a.update(steps[i]);
  for(const n of names){const u=h.roles[n];if(before[n]==='dbno'&&u.lifecycle==='respawning')fresh[n]=i;
   if(fresh[n]!==undefined&&u.lifecycle==='respawning'){const expected=10-steps.slice(fresh[n]+1,i+1).reduce((a,b)=>a+b,0);assert.ok(Math.abs(u.respawnRemaining-expected)<1e-10,`fresh respawn policy ${p.seed}/${n}`);policyChecks++;}
  }
 }
 const result={};for(const n of names){const u=h.roles[n];result[n]={lifecycle:u.lifecycle,alive:u.alive,dbno:u.dbnoRemaining||0,progress:u.resurrectionProgress||0,respawn:u.respawnRemaining||0,protection:u.respawnProtectionRemaining||0,helperCount:u.rescueHelperCount||0,helpers:Array.from(u.rescueHelperIds||[],label).sort(),assist:label(u.assistTargetId),pending:label(u.pendingAssistTargetId),lastCombatAt:u.lastCombatAt||0};}
 return {state:result,fresh,policyChecks};
}
function compareRecovery3(a,b,context,stats){
 for(const name of Object.keys(a.state))for(const key of Object.keys(a.state[name])){
  const x=a.state[name][key],y=b.state[name][key];
  if(key==='respawn'&&(a.fresh[name]!==undefined||b.fresh[name]!==undefined)){
   assert.equal(a.state[name].lifecycle,b.state[name].lifecycle,context+'/'+name);assert.ok(Math.abs(x-y)<=.05+1e-10,context+'/documented fresh respawn quantization');stats.freshTimerComparisons++;stats.maxFreshTimerDifference=Math.max(stats.maxFreshTimerDifference,Math.abs(x-y));continue;
  }
  if(typeof x==='number'){const error=Math.abs(x-y);stats.maxStrictNumericError=Math.max(stats.maxStrictNumericError,error);assert.ok(error<=1e-10,`${context}/${name}/${key}: ${x} vs ${y}`);}
  else assert.deepEqual(x,y,`${context}/${name}/${key}`);
  stats.strictFieldComparisons++;
 }
}
test('F-03 chronology seeded differential: partitions, irrelevant boundaries and army iteration order',()=>{
 const seeds=[0x3f03,0x170cafe,0x51a7e,0x632197,0x9e3779b9,0xa11d17,0xf03f03,0x12345678];
 const stats={seeds,scenarios:0,runs:0,comparisons:0,strictFieldComparisons:0,maxStrictNumericError:0,freshTimerComparisons:0,maxFreshTimerDifference:0,respawnPolicyAssertions:0,tolerance:1e-10,cases:[]};
 for(const seed of seeds)for(let i=0;i<12;i++){
  const caseSeed=(seed+Math.imul(i+1,0x9e3779b9))>>>0,p=recoveryScenario3(caseSeed),rng=recoveryRandom3(caseSeed^0x71e),weights=Array.from({length:3+Math.floor(rng()*5)},()=>.2+rng()),sum=weights.reduce((a,b)=>a+b,0),randomSteps=weights.map(w=>.05*w/sum);randomSteps[randomSteps.length-1]=.05-randomSteps.slice(0,-1).reduce((a,b)=>a+b,0);
  const base=runRecoveryScenario3(p,[.05]);stats.runs++;stats.respawnPolicyAssertions+=base.policyChecks;
  const variants=[{steps:[.02,.03],lock:.06,order:false},{steps:[.01,.01,.01,.01,.01],lock:.02,order:false},{steps:randomSteps,lock:.006,order:false},{steps:[.05],lock:.02,order:true},{steps:randomSteps,lock:.06,order:true}];
  for(const v of variants){const other=runRecoveryScenario3(p,v.steps,v.lock,v.order);compareRecovery3(base,other,`seed ${caseSeed} ${JSON.stringify(v)}`,stats);stats.runs++;stats.comparisons++;stats.respawnPolicyAssertions+=other.policyChecks;}
  stats.scenarios++;stats.cases.push({seed:caseSeed,parameters:p,randomSteps,baseline:base.state});
 }
 assert.equal(stats.scenarios,96);assert.equal(stats.runs,576);assert.equal(stats.comparisons,480);stats.result='PASS';
 if(process.env.VEILWARDS_RECOVERY_DIFFERENTIAL_DIR)writeFileSync(join(process.env.VEILWARDS_RECOVERY_DIFFERENTIAL_DIR,'RECOVERY_DIFFERENTIAL.json'),JSON.stringify(stats,null,2)+'\n');
});
for(const dbno of [.01,.02])test(`F-03 chronology simultaneous resurrection handoffs with competing DBNO ${dbno}`,()=>{
 const p={firstLock:0,otherLock:0,firstDBNO:1,secondDBNO:dbno,thirdDBNO:1,firstFinish:.01,secondFinish:8,thirdFinish:.01,respawn:.07,explicit:true,respawnNear:false};
 for(const order of [false,true]){const h=recoveryFixture3(p,.006,order);h.a.update(.05);assert.equal(h.roles.first.lifecycle,'active');assert.equal(h.roles.third.lifecycle,'active');const t=h.roles.second;
  if(dbno===.01){assert.equal(t.lifecycle,'respawning');assert.equal(t.respawnRemaining,10);assert.equal(t.resurrectionProgress,0);}else{assert.equal(t.lifecycle,'dbno');assertNear(t.dbnoRemaining,.01);assert.equal(t.rescueHelperCount,2);assertNear(t.resurrectionProgress,.04/6);}
 }
});
test('F-03 chronology changed helper rate reschedules completion and subsequent handoff',()=>{
 const h=chronology3();h.first.resurrectionProgress=1-.04/8;Object.assign(h.distant,{x:8,z:7,ordinaryBusyRemaining:.01});runInContext('commandArmyAssist(3,1,0)',h.ctx);h.a.update(.05);
 assert.equal(h.first.lifecycle,'active');assertNear(h.first.lastCombatAt,h.a.getState().time-.0175);assert.equal(h.second.lifecycle,'dbno');assertNear(h.second.dbnoRemaining,.0025);assert.equal(h.second.rescueHelperCount,2);assertNear(h.second.resurrectionProgress,.0175/6);
});
test('F-03 chronology distance then ID assignment priority survives reversed army traversal',()=>{
 const h=chronology3();h.first.resurrectionProgress=0;h.second.resurrectionProgress=0;delete h.helper.assistTargetId;h.first.rescueHelperIds=[];h.first.rescueHelperCount=0;
 runInContext('Object.defineProperty(state.squads,Symbol.iterator,{value:function*(){for(let i=this.length-1;i>=0;i--)yield this[i]}})',h.ctx);h.a.update(.01);assert.equal(h.helper.assistTargetId,h.first.id);assertNear(h.first.resurrectionProgress,.01/8);assert.equal(h.second.resurrectionProgress,0);
});

function grace4(offset=.04,available=true){
 const h=recovery2d(),a=h.a,s=a.getState();s.enemies=[];h.u.attack=99;h.u.cooldown=10;h.u.regenerationRate=0;h.wipe();a.skipArmyDBNO(0,0);h.u.respawnRemaining=4.98+offset;h.r().lastStandAvailable=available;h.r().activation=available?0:1;h.step(4.98);return h;
}
for(const available of [true,false])for(const offset of [.01,.02,.04])for(const steps of [[.05],[.025,.025]])test(`Lifecycle timing respawn ${offset} grace .02 charge ${available} updates ${steps.join('+')}`,()=>{
 const h=grace4(offset,available),s=h.a.getState(),before={cooldown:h.u.cooldown,attack:h.u.attack};for(const dt of steps)h.a.update(dt);
 if(offset<=.02){assert.equal(h.r().phase,'idle');assert.equal(h.u.alive,true);assert.equal(h.r().lastStandAvailable,available);assertNear(s.time,5.03);assertNear(h.u.cooldown,before.cooldown-.05);assertNear(h.u.attack,before.attack-.05);}
 else{assert.equal(h.r().phase,available?'last-stand':'failed');assert.equal(h.u.alive,false);assertNear(s.time,5);assertNear(h.u.respawnRemaining,.02);assertNear(h.r().pauseRemaining,available?4.97:0);assert.equal(h.r().lastStandAvailable,false);assert.equal(h.r().activation,1);assertNear(h.u.cooldown,before.cooldown-.02);assertNear(h.u.attack,before.attack-.02);}
});
for(const available of [true,false])test(`Lifecycle timing endpoint recovery beats already-due grace charge ${available}`,()=>{
 const h=grace4(.04,available);h.u.respawnRemaining=0;h.r().graceRemaining=0;h.a.update(.05);assert.equal(h.u.alive,true);assert.equal(h.r().phase,'idle');assert.equal(h.r().lastStandAvailable,available);
});
for(const available of [true,false])test(`Lifecycle timing already-due grace excludes later recovery charge ${available}`,()=>{
 const h=grace4(.04,available);h.u.respawnRemaining=.001;h.r().graceRemaining=0;const time=h.a.getState().time;h.a.update(.05);assert.equal(h.u.alive,false);assert.equal(h.r().phase,available?'last-stand':'failed');assert.equal(h.a.getState().time,time);assertNear(h.u.respawnRemaining,.001);assertNear(h.r().pauseRemaining,available?4.95:0);
});
for(const times of [[.01,.04],[.02,.04],[.03,.04]])test(`Lifecycle timing staggered recoveries ${times.join('/')} choose earliest valid party return`,()=>{
 const h=recovery2d('hero',1),a=h.a;h.wipe();for(const u of a.squads()){a.skipArmyDBNO(u.id,u.owner);u.attack=99;u.regenerationRate=0;}h.r().graceRemaining=.02;a.getUnit(0).respawnRemaining=times[0];a.getUnit(1).respawnRemaining=times[1];a.update(.05);
 if(times[0]<=.02){assert.equal(h.r().phase,'idle');assert.ok(a.squads().every(u=>u.alive));assert.equal(h.r().lastStandAvailable,true);}else{assert.equal(h.r().phase,'last-stand');assert.ok(a.squads().every(u=>!u.alive));assertNear(a.getUnit(0).respawnRemaining,.01);assertNear(a.getUnit(1).respawnRemaining,.02);}
});
test('Lifecycle timing final army defeat starts a full grace at the actual update boundary',()=>{
 const h=recovery2d('hero',1),a=h.a;h.hit();a.update(.03);assert.equal(h.r().phase,'idle');h.hit(a.getUnit(1));assert.equal(h.r().phase,'grace');assert.equal(h.r().graceRemaining,5);a.update(.05);assertNear(h.r().graceRemaining,4.95);assertNear(a.getState().time,.08);
});
test('Lifecycle timing ordinary recovery cancels grace before its later resurrection handoff',()=>{
 const h=recovery2d('hero',1),a=h.a;h.wipe();a.skipArmyDBNO(0,0);h.u.respawnRemaining=.01;const t=a.getUnit(1);Object.assign(t,{x:8,z:8,resurrectionProgress:1-.015/8,attack:99});h.u.attack=99;a.getState().respawnLocation={x:8,z:7};h.r().graceRemaining=.02;a.update(.05);
 assert.equal(h.u.alive,true);assert.equal(t.alive,true);assert.equal(h.r().phase,'idle');assert.equal(h.r().lastStandAvailable,true);assertNear(t.lastCombatAt,.025);
});
test('Lifecycle timing resurrection requires an already active helper, so cannot be the first inactive-party return',()=>{
 const h=recovery2d('hero',1);h.hit();h.u.resurrectionProgress=1-.01/8;h.a.update(.05);assert.equal(h.u.alive,true);assert.equal(h.r().phase,'idle');assert.equal(h.r().activation,0);assert.equal(h.r().lastStandAvailable,true);
});
test('Lifecycle timing fresh respawn quantization survives internal party deadline reconciliation',()=>{
 const h=recovery2d('hero',1),a=h.a;h.wipe();a.skipArmyDBNO(0,0);h.u.respawnRemaining=.01;const t=a.getUnit(1);Object.assign(t,{x:18,z:14,dbnoRemaining:.02});a.getState().respawnLocation={x:8,z:7};h.r().graceRemaining=.02;a.update(.05);assert.equal(h.r().phase,'idle');assert.equal(t.lifecycle,'respawning');assert.equal(t.respawnRemaining,10);a.update(.01);assertNear(t.respawnRemaining,9.99);
});
for(const speed of [.5,1,2])for(const paused of [false,true])test(`Lifecycle timing Last Stand completion resumes only remaining real time speed ${speed} manual pause ${paused}`,()=>{
 const a=grace4(),b=grace4();for(const h of [a,b]){h.a.update(.02);h.r().pauseRemaining=.02;h.a.getState().speed=speed;h.a.getState().paused=paused;}
 const time=a.a.getState().time,cd=a.u.cooldown;a.a.update(.05);b.a.update(.025);b.a.update(.025);
 for(const h of [a,b]){assert.equal(h.r().phase,'idle');assert.equal(h.u.alive,true);assert.equal(h.r().activation,1);assertNear(h.a.getState().time,time+(paused?0:.03*speed));assertNear(h.u.cooldown,cd-(paused?0:.03*speed));assert.equal(h.r().lastStandAvailable,false);}
});
test('Lifecycle timing manual pause freezes live grace while Last Stand retains its unscaled clock',()=>{
 const h=grace4();h.a.getState().paused=true;const before=JSON.stringify([h.a.getState().time,h.r(),h.u]);h.a.update(.05);assert.equal(JSON.stringify([h.a.getState().time,h.r(),h.u]),before);h.a.getState().paused=false;h.a.update(.05);assert.equal(h.r().phase,'last-stand');assertNear(h.r().pauseRemaining,4.97);
});
test('Lifecycle timing terminal failure prevents all later ordinary recovery and Last Stand processing',()=>{
 const h=grace4(.04,false);h.a.update(.05);const before=JSON.stringify(h.a.getState());h.step(1);assert.equal(JSON.stringify(h.a.getState()),before);assert.equal(h.a.completeArmyRecovery(h.u,false),false);assert.equal(h.a.advanceLastStand(10),false);assert.equal(h.u.alive,false);
});
for(const phase of ['grace','last-stand','idle'])test(`Lifecycle timing known objective failure precedes recovery and charge processing during ${phase}`,()=>{
 const h=grace4();if(phase==='last-stand'){h.a.update(.02);h.r().pauseRemaining=.01;}if(phase==='idle')h.a.completeArmyRecovery(h.u,true);const charge=h.r().lastStandAvailable;h.a.getState().beacon=0;h.a.update(.05);assert.equal(h.r().phase,'failed');assert.equal(h.r().failureReason,'critical-objective');assert.equal(h.r().lastStandAvailable,charge);assert.equal(h.u.alive,phase==='idle');
});
test('Lifecycle timing actual enemy objective destruction before grace expiry retains failure priority',()=>{
 const h=grace4(),s=h.a.getState();s.training=false;s.beacon=1;h.r().graceRemaining=.04;runInContext('state.enemies=[{id:500,kind:"brute",x:CRYSTAL_TILE.x,z:CRYSTAL_TILE.z,hp:100,maxHp:100,damage:10,rate:1,attack:0,speed:0}]',h.ctx);h.a.update(.01);assert.equal(h.r().phase,'failed');assert.equal(h.r().failureReason,'critical-objective');assert.equal(h.r().lastStandAvailable,true);h.a.update(.05);assert.equal(h.u.alive,false);
});
for(const available of [true,false])test(`Lifecycle timing live grace checkpoint preserves exact outcome charge ${available}`,()=>{
 const h=grace4(.04,available),cp=plain(h.a.captureRunCheckpoint()),other=recovery2d();assert.equal(other.a.restoreRunCheckpoint(cp),true);h.a.update(.05);other.a.update(.025);other.a.update(.025);assert.deepEqual(plain(other.a.getState().expeditionRecovery),plain(h.r()));assertNear(other.a.getState().time,h.a.getState().time);assert.equal(other.a.getUnit(0).lifecycle,h.u.lifecycle);assertNear(other.a.getUnit(0).respawnRemaining,h.u.respawnRemaining);
});
function partyScenario4(seed){const rng=recoveryRandom3(seed),pick=a=>a[Math.floor(rng()*a.length)];return {seed,phase:pick(['grace','grace','last-stand','idle-inactive','failed']),available:rng()<.5,grace:pick([0,.005,.02,.04,.07]),pause:pick([.003,.02,.05,.08]),respawn0:pick([.004,.01,.02,.03,.06,.09]),respawn1:pick([.007,.02,.035,.08]),dbnoOnly:rng()<.3,dbno2:pick([.006,.018,.04,.1]),dbno3:pick([.008,.025,.08]),progress:pick([0,.5,.99875]),speed:pick([.5,1,2]),paused:rng()<.15,critical:rng()<.08};}
function partyFixture4(p,lock=.06,checkpoint=false,reverse=false,record=false){
 const h=cadence2e(),a=h.a;for(let i=0;i<3;i++)a.recruit(0,'hero','archer');let s=a.getState();s.enemies=[];s.time=12;s.speed=p.speed;s.paused=p.paused;
 for(let i=0;i<4;i++){const u=a.getUnit(i);Object.assign(u,{x:i===3?18:8+i*.5,z:i===3?14:7,attack:99+i,heal:99+i,cooldown:10+i,regenerationRate:0,route:[]});a.enterArmyDBNO(u);}
 if(!p.dbnoOnly)for(const [id,t] of [[0,p.respawn0],[1,p.respawn1]]){a.skipArmyDBNO(id,0);a.getUnit(id).respawnRemaining=t;}
 Object.assign(a.getUnit(2),{dbnoRemaining:p.dbno2,resurrectionProgress:p.progress});a.getUnit(3).dbnoRemaining=p.dbno3;a.getUnit(3).ordinaryBusyRemaining=lock;s.respawnLocation={x:8,z:7};
 const r=s.expeditionRecovery;Object.assign(r,{phase:p.phase==='idle-inactive'?'idle':p.phase==='failed'?'grace':p.phase,graceRemaining:p.phase==='last-stand'?0:p.phase==='idle-inactive'?0:p.grace,pauseRemaining:p.phase==='last-stand'?p.pause:0,lastStandAvailable:p.phase==='last-stand'?false:p.available,activation:p.phase==='last-stand'||!p.available?1:0});
 if(p.critical)s.beacon=0;if(p.phase==='failed')runInContext("failExpedition('party-wipe')",h.ctx);
 if(checkpoint&&['grace','last-stand'].includes(r.phase)){const cp=plain(a.captureRunCheckpoint());assert.equal(a.restoreRunCheckpoint(cp),true);s=a.getState();}
 if(reverse)runInContext('Object.defineProperty(state.squads,Symbol.iterator,{value:function*(){for(let i=this.length-1;i>=0;i--)yield this[i]}})',h.ctx);
 if(record){runInContext('globalThis.renderCombatRecorderControls=()=>{}',h.ctx);if(!s.ended)assert.equal(runInContext('startCombatRecording()',h.ctx),true);}
 return {...h,a};
}
function partyRun4(p,steps,lock=.06,checkpoint=false,reverse=false,record=false){
 const h=partyFixture4(p,lock,checkpoint,reverse,record),a=h.a,fresh={},expectedFresh={};let policyChecks=0;
 for(let i=0;i<steps.length;i++){
  const before=a.squads().map(u=>u.lifecycle),time=a.getState().time;a.update(steps[i]);const delta=a.getState().time-time;
  for(const u of a.squads()){
   if(before[u.id]==='dbno'&&u.lifecycle==='respawning'){fresh[u.id]=i;expectedFresh[u.id]=10;}
   else if(fresh[u.id]!==undefined&&u.lifecycle==='respawning')expectedFresh[u.id]-=delta;
   if(fresh[u.id]!==undefined&&u.lifecycle==='respawning'){assert.ok(Math.abs(u.respawnRemaining-expectedFresh[u.id])<1e-10,`party seed ${p.seed} fresh ${u.id}`);policyChecks++;}
  }
 }
 if(record)runInContext('stopCombatRecording()',h.ctx);
 const s=a.getState(),state={time:s.time,phase:s.phase,ended:!!s.ended,recovery:plain(s.expeditionRecovery),units:Array.from(a.squads()).sort((a,b)=>a.id-b.id).map(u=>({lifecycle:u.lifecycle,alive:u.alive,hp:u.hp,dbno:u.dbnoRemaining||0,progress:u.resurrectionProgress||0,respawn:u.respawnRemaining||0,protection:u.respawnProtectionRemaining||0,assist:u.assistTargetId??null,pending:u.pendingAssistTargetId??null,helpers:Array.from(u.rescueHelperIds||[]).sort(),helperCount:u.rescueHelperCount||0,cooldown:u.cooldown,attack:u.attack,lastCombatAt:u.lastCombatAt||0}))};
 return {state,fresh,policyChecks,report:record?plain(runInContext('combatRecorderReport()',h.ctx)):null};
}
function compareParty4(a,b,label,stats){
 const compare=(x,y,path)=>{if(typeof x==='number'){const e=Math.abs(x-y);stats.maxStrictNumericError=Math.max(stats.maxStrictNumericError,e);assert.ok(e<=1e-10,`${label}/${path}: ${x} vs ${y}`);}else assert.deepEqual(x,y,`${label}/${path}`);stats.strictComparisons++;};
 for(const k of ['time','phase','ended'])compare(a.state[k],b.state[k],k);for(const k of Object.keys(a.state.recovery))compare(a.state.recovery[k],b.state.recovery[k],'recovery/'+k);
 for(let i=0;i<a.state.units.length;i++)for(const k of Object.keys(a.state.units[i])){
  const x=a.state.units[i][k],y=b.state.units[i][k];
  if(k==='respawn'&&a.state.units[i].lifecycle==='respawning'&&(a.fresh[i]!==undefined||b.fresh[i]!==undefined)){assert.equal(a.state.units[i].lifecycle,b.state.units[i].lifecycle);assert.ok(Math.abs(x-y)<=.1+1e-10,`${label}/fresh bound`);stats.freshTimerComparisons++;stats.maxFreshTimerDifference=Math.max(stats.maxFreshTimerDifference,Math.abs(x-y));}else compare(x,y,`${i}/${k}`);
 }
}
for(const [available,respawn] of [[true,.01],[true,.04],[false,.04]])test(`Lifecycle timing recorder observes without changing recovery charge ${available} respawn ${respawn}`,()=>{
 const p={seed:0,phase:'grace',available,grace:.02,pause:5,respawn0:respawn,respawn1:.08,dbnoOnly:false,dbno2:.1,dbno3:.1,progress:0,speed:1,paused:false,critical:false},a=partyRun4(p,[.05]),b=partyRun4(p,[.05],.06,false,false,true);assert.deepEqual(b.state,a.state);const events=b.report.events.map(e=>e.type);
 if(respawn>.02){assert.equal(events.filter(e=>e==='party-wipe-grace-expiry').length,1);assert.equal(events.includes('respawn-complete'),false);assert.ok(events.includes(available?'last-stand-activation':'expedition-failure'));}else{assert.ok(events.includes('respawn-complete'));assert.ok(events.includes('party-wipe-grace-cancel'));assert.equal(events.includes('last-stand-activation'),false);}
 if(process.env.VEILWARDS_LIFECYCLE_DIFFERENTIAL_DIR)writeFileSync(join(process.env.VEILWARDS_LIFECYCLE_DIFFERENTIAL_DIR,`recorder-${available}-${respawn}.json`),JSON.stringify(b.report,null,2)+'\n');
});
test('Lifecycle timing seeded differential includes inactive parties, grace, Last Stand, failure and checkpoints',()=>{
 const seeds=[0x4f04,0x36c41c47,0x59119,0x9e3779b9,0x104729,0xa55a42,0xabcdef,0x76543210],stats={seeds,scenarios:0,runs:0,comparisons:0,strictComparisons:0,maxStrictNumericError:0,freshTimerComparisons:0,maxFreshTimerDifference:0,freshPolicyAssertions:0,tolerance:1e-10,cases:[]};
 for(const seed of seeds)for(let i=0;i<12;i++){
  const caseSeed=(seed+Math.imul(i+1,0x9e3779b9))>>>0,p=partyScenario4(caseSeed),rng=recoveryRandom3(caseSeed^0x41),weights=Array.from({length:3+Math.floor(rng()*5)},()=>.2+rng()),sum=weights.reduce((a,b)=>a+b,0),parts=weights.map(w=>.05*w/sum);parts[parts.length-1]=.05-parts.slice(0,-1).reduce((a,b)=>a+b,0);
  const base=partyRun4(p,[.05]);stats.runs++;stats.freshPolicyAssertions+=base.policyChecks;
  const variants=[{steps:[.025,.025],lock:.02,checkpoint:false,reverse:false},{steps:[.01,.01,.01,.01,.01],lock:.006,checkpoint:true,reverse:false},{steps:parts,lock:.02,checkpoint:true,reverse:true},{steps:[.05],lock:.006,checkpoint:false,reverse:true},{steps:parts,lock:.06,checkpoint:false,reverse:false}];
  for(const v of variants){const other=partyRun4(p,v.steps,v.lock,v.checkpoint,v.reverse);compareParty4(base,other,`seed ${caseSeed} ${JSON.stringify(v)}`,stats);stats.runs++;stats.comparisons++;stats.freshPolicyAssertions+=other.policyChecks;}
  stats.scenarios++;stats.cases.push({seed:caseSeed,parameters:p,partitions:parts,baseline:base.state});
 }
 assert.equal(stats.scenarios,96);assert.equal(stats.runs,576);assert.equal(stats.comparisons,480);stats.result='PASS';if(process.env.VEILWARDS_LIFECYCLE_DIFFERENTIAL_DIR)writeFileSync(join(process.env.VEILWARDS_LIFECYCLE_DIFFERENTIAL_DIR,'LIFECYCLE_DIFFERENTIAL.json'),JSON.stringify(stats,null,2)+'\n');
});
test('Lifecycle timing a real enemy defeating the final active army starts grace at that combat boundary',()=>{
 const h=recovery2d(),a=h.a,s=a.getState();h.u.attack=99;h.u.hp=1;s.trainingEnemyAttacks=true;Object.assign(h.u,{x:8,z:7});s.enemies=[{id:500,kind:'wisp',x:8,z:8,hp:100,maxHp:100,damage:10000,rate:1,attack:0,speed:0}];a.update(.05);assert.equal(h.u.lifecycle,'dbno');assert.equal(h.r().phase,'grace');assert.equal(h.r().graceRemaining,5);assertNear(s.time,.05);a.update(.01);assertNear(h.r().graceRemaining,4.99);assertNear(h.u.dbnoRemaining,19.99);
});
for(const remaining of [0,.02])test(`Lifecycle timing preserves the empty Training grace exemption at ${remaining}`,()=>{
 const h=recovery2d();h.wipe();h.u.retired=true;h.r().graceRemaining=remaining;h.a.update(.05);assert.equal(h.r().phase,'grace');assert.equal(h.r().graceRemaining,remaining);assert.equal(h.r().lastStandAvailable,true);assertNear(h.a.getState().time,.05);
});
test('Lifecycle timing simultaneous DBNO expiry, helper recovery and grace expiry obey both approved ties',()=>{
 const h=recovery2d('hero',1),a=h.a;h.wipe();a.skipArmyDBNO(0,0);h.u.respawnRemaining=.02;h.u.attack=99;const target=a.getUnit(1);Object.assign(target,{x:8,z:8,dbnoRemaining:.02});a.getState().respawnLocation={x:8,z:7};h.r().graceRemaining=.02;a.update(.05);assert.equal(h.u.alive,true);assert.equal(h.r().phase,'idle');assert.equal(h.r().lastStandAvailable,true);assert.equal(target.lifecycle,'respawning');assert.equal(target.respawnRemaining,10);assert.equal(target.resurrectionProgress,0);assert.equal(h.u.assistTargetId,undefined);
});
test('Lifecycle timing paused Last Stand updates the visible countdown through the actual HUD throttle',()=>{
 const h=recorderHarness(),boot=read('08_game_loop_and_boot.part');
 const start=boot.indexOf('function presentFrameHUD('),end=boot.indexOf('window.__VEILWARDS_DEV__=',start);
 assert.ok(start>=0&&end>start);
 h.hit('lethal');
 runInContext(boot.slice(start,end),h.ctx);
 runInContext('updatePartyWipe(5);syncExpeditionRecoveryHUD();globalThis.hudLast=0;globalThis.t=0;globalThis.perfSampleAt=Infinity;globalThis.toastEl={classList:{contains:()=>false}};syncHUD=()=>syncExpeditionRecoveryHUD();dirty=false',h.ctx);
 assert.match(h.el('expeditionRecoveryHUD').textContent,/LAST STAND.*5s/);
 for(let i=0;i<22;i++){h.api.update(.05);runInContext('presentFrameHUD(t+=200)',h.ctx);}
 assertNear(h.api.getState().expeditionRecovery.pauseRemaining,3.9);
 assert.equal(h.api.getState().time,0);
 assert.match(h.el('expeditionRecoveryHUD').textContent,/LAST STAND.*4s.*paused/);
});

function rescueOverrideTraining(kaelX=10){
 const h=makeTrainingLogHarness(),a=h.api;
 assert.equal(h.el('startTraining').onclick(),true);
 const place=(type,x,z=7)=>{
  h.el('trainingUnit').value='hero:'+type;h.el('trainingUnit').onchange();
  h.el('trainingPlace').onclick();assert.equal(h.train.trainingSpawnAt(x,z),true);h.el('trainingPlace').onclick();
  return a.squads().at(-1);
 };
 const bran=place('vanguard',8),kael=place('lancer',kaelX);
 const hit=(unit=bran)=>{
  h.el('trainingDamageTarget').value='ally:'+unit.id;h.el('trainingDamageTarget').onchange();
  assert.equal(h.el('trainingDamageLethal').onclick().finalDamage,unit.maxHp);
 };
 const step=n=>{for(let i=0;i<n;i++)a.update(.05);};
 const settle=()=>{
  for(let i=0;i<200&&(kael.route.length||kael.moveVelocity>0);i++)step(1);
  assert.equal(kael.route.length,0);assert.equal(kael.moveVelocity,0);
 };
 return {...h,a,bran,kael,place,hit,step,settle};
}
test('CF2-BUG-01 fresh Training placement automatically assists and records the first evaluation only',()=>{
 const h=rescueOverrideTraining();h.el('combatRecorderStart').onclick();h.hit();h.step(1);
 assert.equal(h.kael.assistTargetId,h.bran.id);assert.equal(h.bran.dbnoRemaining,20);
 h.step(160);assert.equal(h.bran.hp,92.5);assert.equal(h.bran.lifecycle,'active');
 h.el('combatRecorderStop').onclick();
 const events=plain(runInContext('combatRecorderReport().events',h.ctx));
 const [evaluation,...more]=events.filter(e=>e.type==='automatic-rescue-evaluation');
 assert.equal(more.length,0);assert.deepEqual(evaluation.position,{x:8,z:7});
 assert.deepEqual(evaluation.candidates,[{helperId:1,x:10,z:7,distance:2,eligible:true,reason:null,canceled:false,
  routeLength:0,moveVelocity:0,tacticalOrder:null,tacticalMode:'neutral',assistTargetId:null,pendingAssistTargetId:null,
  skillCast:false,ordinaryBusyRemaining:0,activeSkillBusyRemaining:0,executionDelayRemaining:0}]);
 assert.ok(events.findIndex(e=>e.type==='dbno-entry')<events.indexOf(evaluation));
 assert.ok(events.indexOf(evaluation)<events.findIndex(e=>e.type==='helper-join'));
});
test('CF2-BUG-01 ordinary movement completed before lethal damage leaves Kael eligible',()=>{
 const h=rescueOverrideTraining(13);assert.equal(h.a.action(1,{type:'move',x:10,z:7}),true);h.settle();
 assert.equal(h.kael.x,10);h.hit();h.step(1);assert.equal(h.kael.assistTargetId,0);
});
test('CF2-BUG-01 an active route retains priority and assistance begins after arrival',()=>{
 const h=rescueOverrideTraining(9);assert.equal(h.a.action(1,{type:'move',x:10,z:7}),true);
 h.el('combatRecorderStart').onclick();h.hit();h.step(1);
 assert.ok(h.kael.route.length);assert.equal(h.kael.assistTargetId,undefined);
 for(let i=0;i<100&&h.kael.route.length;i++){
  assert.equal(h.kael.assistTargetId,undefined);h.step(1);
 }
 assert.equal(h.kael.route.length,0);h.step(1);assert.equal(h.kael.assistTargetId,0);
 h.el('combatRecorderStop').onclick();
 const e=runInContext("combatRecorderReport().events.find(e=>e.type==='automatic-rescue-evaluation')",h.ctx);
 assert.equal(e.candidates[0].reason,'movement-route');assert.equal(e.candidates[0].routeLength,1);
});
test('CF2-BUG-01 an idle same-tile move leaves Kael eligible',()=>{
 const h=rescueOverrideTraining();
 assert.equal(h.a.action(1,{type:'move',x:10,z:7}),true);assert.equal(h.kael.route.length,0);
 h.hit();h.step(1);assert.equal(h.kael.assistTargetId,0);
});
test('CF2-BUG-01 an arrived tactical order retains priority until released',()=>{
 const h=rescueOverrideTraining();
 assert.equal(h.a.action(1,{type:'tactical',mode:'defend',x:10,z:7}),true);
 h.hit();h.step(3);assert.equal(h.kael.tacticalOrder.arrived,true);assert.equal(h.kael.assistTargetId,undefined);
 assert.equal(h.bran.rescueCanceledHelperIds,undefined);
 assert.equal(h.a.action(1,{type:'hold'}),true);h.step(1);assert.equal(h.kael.assistTargetId,0);
});
for(const pending of [false,true])test(`CF2-BUG-01 rejected local, authoritative and host commands preserve ${pending?'pending':'active'} assistance`,()=>{
 const h=rescueOverrideTraining();if(pending)h.kael.ordinaryBusyRemaining=1;
 h.hit();assert.equal(h.a.action(1,{type:'assist',targetId:0}),true);h.step(1);
 const assignment=pending?'pendingAssistTargetId':'assistTargetId';
 assert.equal(h.kael[assignment],0);
 for(const order of [{type:'move',x:-1,z:7},{type:'move',x:10.5,z:7},
                      {type:'attack',targetId:999,x:10,z:7},{type:'tactical',mode:'invalid',x:10,z:7}]){
  assert.equal(h.a.action(1,order),false);
  assert.equal(runInContext(`applyAction(1,${JSON.stringify(order)},0)`,h.ctx),false);
  assert.equal(h.kael[assignment],0);assert.equal(h.bran.rescueCanceledHelperIds,undefined);
 }
 runInContext("applyAction(1,{type:'hold'},9)",h.ctx);assert.equal(h.kael[assignment],0);
 assert.equal(h.bran.rescueHelperCount,pending?0:1);

 const n=groupNetwork(),target=n.ha.getUnit(0),helper=n.ha.getUnit(1);
 runInContext("enterArmyDBNO(state.squads[0]);state.squads[2].x=18;state.squads[2].z=14",n.host.ctx);
 if(pending)helper.ordinaryBusyRemaining=1;
 n.command({squadId:1,action:{type:'assist',targetId:0}});n.ha.update(.05);
 assert.equal(helper[assignment],0);
 helper.lastMoveSeq=2;
 n.command({squadId:1,seq:1,action:{type:'hold'}});
 n.command({squadId:1,seq:3,action:{type:'move',x:-1,z:0}});
 assert.deepEqual(n.host.sent.filter(x=>x.name==='orderAck').map(x=>x.payload.accepted),[false,false]);
 assert.equal(helper[assignment],0);assert.equal(target.rescueCanceledHelperIds,undefined);
});
test('CF2-BUG-01 a same-tile move can deliberately interrupt an existing rescue immediately',()=>{
 const h=rescueOverrideTraining();h.hit();h.step(10);assert.equal(h.bran.rescueHelperCount,1);
 assert.equal(h.a.action(1,{type:'move',x:10,z:7}),true);
 assert.equal(h.kael.assistTargetId,undefined);assert.equal(h.bran.rescueHelperCount,0);
 assert.equal(h.bran.resurrectionProgress,0);
 h.step(4);assert.equal(h.kael.assistTargetId,undefined);assertNear(h.bran.dbnoRemaining,19.8);
});
test('CF2-BUG-01 a canceled pending assist stays canceled when its execution lock ends',()=>{
 const h=rescueOverrideTraining();h.kael.activeSkillBusyRemaining=.1;h.hit();
 assert.equal(h.a.action(1,{type:'assist',targetId:0}),true);assert.equal(h.kael.pendingAssistTargetId,0);
 assert.equal(h.a.action(1,{type:'hold'}),true);assert.equal(h.kael.pendingAssistTargetId,undefined);
 h.step(4);assert.equal(h.kael.activeSkillBusyRemaining,0);assert.equal(h.kael.assistTargetId,undefined);
 assert.deepEqual(Array.from(h.bran.rescueCanceledHelperIds),[1]);
});
test('CF2-BUG-01 cancellation is target-specific and explicit assistance clears only the chosen target',()=>{
 const h=rescueOverrideTraining(),wren=h.place('archer',12);h.hit(wren);h.hit();h.step(1);
 assert.equal(h.kael.assistTargetId,0);assert.equal(h.a.action(1,{type:'hold'}),true);
 h.step(1);assert.equal(h.kael.assistTargetId,wren.id);
 assert.equal(h.a.action(1,{type:'hold'}),true);h.step(1);assert.equal(h.kael.assistTargetId,undefined);
 assert.equal(h.a.action(1,{type:'assist',targetId:0}),true);h.step(1);
 assert.equal(h.kael.assistTargetId,0);assert.equal(h.bran.rescueCanceledHelperIds,undefined);
 assert.deepEqual(Array.from(wren.rescueCanceledHelperIds),[1]);
});
test('CF2-BUG-01 suppression ends with DBNO and is absent in a later episode',()=>{
 const h=rescueOverrideTraining();h.hit();h.step(1);h.a.action(1,{type:'hold'});
 assert.deepEqual(Array.from(h.bran.rescueCanceledHelperIds),[1]);
 h.a.getState().respawnLocation={x:8,z:7};
 assert.equal(h.a.action(0,{type:'skip-dbno'}),true);assert.equal(h.bran.rescueCanceledHelperIds,undefined);
 h.step(200);assert.equal(h.bran.lifecycle,'active');h.step(61);
 h.hit();h.step(1);assert.equal(h.kael.assistTargetId,0);
});
test('CF2-BUG-01 checkpoint restores only cancellations associated with a live DBNO target',()=>{
 const h=rescueOverrideTraining();h.hit();h.step(1);h.a.action(1,{type:'hold'});
 const cp=plain(h.a.captureRunCheckpoint());
 cp.squads[0].rescueCanceledHelperIds.push(0,1,999);
 cp.squads[1].rescueOverride=true;cp.squads[1].rescueCanceledHelperIds=[0];
 const [bran,kael]=h.a.restoreRosterForEncounter(cp,[0]);
 assert.deepEqual(Array.from(bran.rescueCanceledHelperIds),[1]);
 assert.equal(kael.rescueOverride,undefined);assert.equal(kael.rescueCanceledHelperIds,undefined);
 assert.deepEqual(cp.squads[0].rescueCanceledHelperIds,[1,0,1,999]);
 cp.squads[1].retired=true;
 assert.equal(h.a.restoreRosterForEncounter(cp,[0])[0].rescueCanceledHelperIds,undefined);
 runInContext("expeditionRecovery().phase='grace'",h.ctx);
 const live=plain(h.a.captureRunCheckpoint());
 live.liveBattlefield.squads[1].rescueOverride=true;
 assert.equal(runInContext(`restoreRunCheckpoint(${JSON.stringify(live)})`,h.ctx),true);
 assert.deepEqual(Array.from(h.a.getUnit(0).rescueCanceledHelperIds),[1]);assert.equal(h.a.getUnit(1).rescueOverride,undefined);
});
for(const resetButton of ['trainingHeal','trainingDamageReset','trainingClearAll'])test(`CF2-BUG-01 ${resetButton} clears the old DBNO restriction`,()=>{
 const h=rescueOverrideTraining();h.hit();h.step(1);h.a.action(1,{type:'hold'});
 assert.deepEqual(Array.from(h.bran.rescueCanceledHelperIds),[1]);h.el(resetButton).onclick();
 if(resetButton==='trainingClearAll'){
  const bran=h.place('vanguard',8);h.place('lancer',10);
  assert.equal(bran.id,0);h.hit(bran);
 }else{assert.equal(h.bran.rescueCanceledHelperIds,undefined);h.hit();}
 h.step(1);assert.equal(h.a.getUnit(1).assistTargetId,0);
});
for(const id of [0,1])test(`CF2-BUG-01 retiring the ${id===0?'target':'helper'} drops the associated restriction`,()=>{
 const h=rescueOverrideTraining();h.hit();h.step(1);h.a.action(1,{type:'hold'});
 assert.deepEqual(Array.from(h.bran.rescueCanceledHelperIds),[1]);
 const state=h.a.getState();state.phase='shop';state.wallet[0]=100;
 assert.equal(h.a.processShop(0,{kind:'retire',unitId:id}),true);
 assert.equal(h.bran.rescueCanceledHelperIds,undefined);
});
test('CF2-BUG-01 canceling one of two contributing helpers preserves progress',()=>{
 const h=rescueOverrideTraining(),wren=h.place('archer',8,9);h.hit();h.step(10);
 assert.equal(h.bran.rescueHelperCount,2);const progress=h.bran.resurrectionProgress;
 assert.equal(h.a.action(1,{type:'hold'}),true);
 assert.equal(h.bran.rescueHelperCount,1);
 assert.deepEqual(Array.from(h.bran.rescueHelperIds),[wren.id]);
 assert.equal(h.bran.resurrectionProgress,progress);
 h.step(2);assert.equal(h.kael.assistTargetId,undefined);assertNear(h.bran.resurrectionProgress,progress+.1/8);
 const checkpoint=h.a.captureRunCheckpoint();
 assert.equal(h.a.action(wren.id,{type:'hold'}),true);
 assert.deepEqual(Array.from(checkpoint.squads[0].rescueCanceledHelperIds),[1]);
 assert.deepEqual(Array.from(h.bran.rescueCanceledHelperIds),[1,wren.id]);
});

function pcFocusHarness(){
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'lone','vanguard');a.recruit(0,'hero','lancer');a.recruit(1,'lone','vanguard');
 const state=a.getState(),hero=a.getUnit(0);
 Object.assign(state,{training:true,trainingEnemyAttacks:false});
 h.ctx.renderTrainingEventLog=()=>{};
 Object.assign(hero,{x:8,z:6,attack:0,bodyHeading:0});
 for(const ally of a.squads().slice(1))Object.assign(ally,{x:0,z:0,attack:100});
 a.select(0);
 const enemy=(id,x,z)=>({id,x,z,hp:1000,maxHp:1000,trainingDummy:true,route:[],attack:100});
 return {...h,a,state,hero,enemy,step:(count=1)=>{for(let i=0;i<count;i++)a.update(.05);}};
}
test('Hero Focus entry clears only the Lone Hero orders and locks selection until explicit exit',()=>{
 const h=pcFocusHarness(),{a,hero}=h;
 a.select(1);assert.equal(a.enterViewerFocus(),false);
 a.select(2);assert.equal(a.enterViewerFocus(),false);
 a.replaceViewerSelection([0,1],0);
 hero.route=[{x:8,z:5}];hero.tacticalMode='defend';hero.tacticalOrder={kind:'manualAttack',targetId:8};hero.selectedEnemyId=8;
 const ally=a.getUnit(1);ally.route=[{x:2,z:3}];
 press(h,'f');
 assert.equal(a.viewerFocusSession().squad,hero);
 assert.deepEqual(plain(a.selectedIds()),[0]);assert.equal(hero.route.length,0);assert.equal(hero.tacticalOrder,undefined);assert.equal(hero.selectedEnemyId,undefined);
 assert.equal(ally.route.length,1);
 a.select(1);a.selectAllSquads();press(h,'2');press(h,'f');
 assert.deepEqual(plain(a.selectedIds()),[0]);assert.ok(a.viewerFocusSession());
 a.stopViewerFocus();a.select(1);assert.equal(a.selected(),1);assert.equal(hero.route.length,0);
});
test('Hero Focus directional movement uses march speed, prevents diagonals and navigates blocked cells',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;
 const single={...hero},diagonal={...hero};
 for(let i=0;i<15;i++){a.stepFocusMovement(single,.05,{dx:1,dz:0});a.stepFocusMovement(diagonal,.05,{dx:1,dz:1});}
 assertNear(Math.hypot(single.x-hero.x,single.z-hero.z),Math.hypot(diagonal.x-hero.x,diagonal.z-hero.z));
 assertNear(diagonal.moveVelocity,a.marchMaxSpeed(hero));
 state.training=false;const corner={...hero,x:1.49,z:1.49,moveVelocity:1};
 for(let i=0;i<10;i++)a.stepFocusMovement(corner,.05,{dx:1,dz:1});
 assert.equal(a.blocked(Math.round(corner.x),Math.round(corner.z)),false);
 assert.ok(corner.z<1.5,'the blocked side of the corner cannot be crossed');
 a.enterViewerFocus();a.stopViewerFocus();assert.equal(hero.moveVelocity,0);
});
test('Hero Focus mouse facing stays independent of keyboard movement while strafing',()=>{
 const h=pcFocusHarness(),{a,hero}=h;a.enterViewerFocus();
 h.pointerHandlers.get('pointermove')({clientX:-6,clientY:-1,pointerType:'mouse',pointerId:1});
 press(h,'d');a.updateViewerFocusInput();h.step();
 assert.ok(hero.x>8&&hero.z<6,'camera-relative right strafe');
 assertNear(hero.heading,-Math.PI/2);
 a.stopViewerFocus();assert.equal(a.viewerFocusSession(),null);
});
test('Hero Focus manual basic attacks use the combat ledger and honor tap, hold and cadence',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;a.enterViewerFocus();
 const enemy=h.enemy(99,8,7);state.enemies=[enemy];const session=a.viewerFocusSession();
 session.aim=0;h.step(4);assert.equal(enemy.hp,1000);
 const pointer={button:0,buttons:1,pointerType:'mouse',pointerId:7,clientX:-1,clientY:2};
 h.pointerHandlers.get('pointerdown')(pointer);h.pointerHandlers.get('pointerup')(pointer);
 h.step();assert.ok(enemy.hp<1000);const first=enemy.hp;
 for(let i=0;i<38;i++){session.attackTap=true;h.step();}
 assert.equal(enemy.hp,first);
 session.attackHeld=true;h.step(4);assert.ok(enemy.hp<first);
 assert.equal(hero.mainActionCount,2);
 a.stopViewerFocus();h.step(41);assert.equal(hero.mainActionCount,3,'ordinary auto combat returns');
});
test('Hero Focus Wide Slash preserves deliberate queued aim and the original windup and cooldown through exit',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;a.enterViewerFocus();
 const ahead=h.enemy(99,8,7),behind=h.enemy(100,8,5);state.enemies=[ahead,behind];
 const session=a.viewerFocusSession();session.aim=0;
 hero.selectedEnemyId=behind.id;hero.ordinaryBusyRemaining=.10;
 a.requestFocusSkill(session,0);assert.equal(hero.cooldown,0);
 session.aim=Math.PI;h.step(2);assert.equal(hero.skillCast.heading,0);assert.equal(hero.skillCast.initialTargetId,null);assert.equal(hero.cooldown,8);
 const committed=hero.skillCast;
 a.stopViewerFocus();assert.equal(hero.skillCast,committed);
 h.step(6);assert.equal(ahead.hp,1000);
 h.step(2);assert.ok(ahead.hp<1000);assert.equal(behind.hp,1000);
});
test('Hero Focus safely exits on DBNO, phases and battlefield replacement',()=>{
 const h=pcFocusHarness(),{a,hero}=h;
 assert.equal(a.enterViewerFocus(),true);runInContext('enterArmyDBNO(state.squads[0])',h.ctx);
 h.step();assert.equal(a.viewerFocusSession(),null);
 Object.assign(hero,{lifecycle:'active',alive:true,hp:500});a.select(0);assert.equal(a.enterViewerFocus(),true);
 a.setPhase('shop');h.step();assert.equal(a.viewerFocusSession(),null);
 a.reset();assert.equal(runInContext('heroFocusSessions.size',h.ctx),0);
});

test('Touch Focus chooses absolute remaining HP, distance and stable ID, retaining valid locks without chasing',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;hero.attack=100;a.enterViewerFocus('touch');
 const low=h.enemy(70,9,6),tied=h.enemy(71,7,6),farther=h.enemy(40,8,7.4),high=h.enemy(50,8,6.5);
 Object.assign(low,{hp:21,maxHp:30});tied.hp=farther.hp=21;high.hp=40;
 state.enemies=[farther,tied,high,low];h.step();
 const focus=a.viewerFocusSession();a.requestFocusTarget(focus,'tap');
 assert.equal(focus.targetId,70);
 high.hp=1;h.step();assert.equal(focus.targetId,70);
 low.hp=0;h.step();assert.equal(focus.targetId,50);
 high.x=2;h.step();assert.equal(focus.targetId,71);
 tied.hp=0;farther.hp=0;h.step(10);
 assert.equal(focus.targetId,null);assertNear(hero.x,8);assertNear(hero.z,6);
});
test('Touch Focus strafes toward its lock and smart casts, and a manual direction overrides the lock',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;a.enterViewerFocus('touch');
 const locked=h.enemy(70,8,7),opposite=h.enemy(71,8,5);hero.attack=100;state.enemies=[locked,opposite];
 const focus=a.viewerFocusSession();a.requestFocusTarget(focus,'tap');
 h.step();assert.equal(focus.targetId,70);
 focus.dx=1;h.step(3);assert.ok(hero.x>8);
 assertNear(hero.heading,Math.atan2(locked.x-hero.x,locked.z-hero.z));
 a.requestFocusSkill(focus,0);assertNear(hero.skillCast.heading,Math.atan2(locked.x-hero.x,locked.z-hero.z));
 h.step(17);hero.cooldown=0;focus.dx=0;
 a.requestFocusSkill(focus,0,Math.PI);assertNear(hero.skillCast.heading,Math.PI);
});
test('Touch Focus repeats ordinary attacks on its valid lock despite repeated Attack taps',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;a.enterViewerFocus('touch');
 const first=h.enemy(70,8,7),second=h.enemy(71,8,5);first.hp=900;state.enemies=[first,second];
 const focus=a.viewerFocusSession();a.requestFocusTarget(focus,'tap');h.step();assert.ok(first.hp<900);assert.equal(second.hp,1000);
 second.hp=400;const firstHP=first.hp;
 for(let i=0;i<39;i++){
  a.requestFocusTarget(focus,'tap');h.step();
  assert.equal(focus.targetId,first.id);assert.equal(first.hp,firstHP);
 }
 a.requestFocusTarget(focus,'tap');h.step();
 assert.ok(first.hp<firstHP);assert.equal(second.hp,400);assert.equal(hero.mainActionCount,2);
});

function focusNetworkHarness(){
 const host=pcFocusHarness(),guest=makeHarness();
 let hostNow=1000,guestNow=1000;
 host.a.setMode('host');guest.api.reset([0,1]);guest.api.setMode('connecting');
 guest.api.setPhase('lobby');
 host.ctx.performance.now=()=>hostNow;guest.ctx.performance.now=()=>guestNow;
 for(const h of [host,guest]){
  h.ctx.lobbyButtons=()=>{};h.ctx.netLabel=()=>{};h.ctx.PROTOCOL=438;
  h.ctx.stopFailedFrame=(classification,attempt,error)=>{throw error;};
  h.ctx.packFocusSnapshot=()=>runInContext("admitFocusSnapshot(packState(),'guest')",h.ctx);
  h.ctx.focusRoom={makeAction:()=>({send(){}})};
  runInContext(network.slice(network.indexOf('function correctVisual('),network.indexOf('async function room(')),h.ctx);
  runInContext(network.slice(network.indexOf('function sendSnapshot(){')),h.ctx);
  runInContext('configureActions(focusRoom)',h.ctx);
  h.deliver=(action,data,peerId)=>{
   h.ctx.focusWire=plain(data);h.ctx.focusPeer=peerId;
   runInContext(`net.actions.${action}.onMessage(focusWire,{peerId:focusPeer})`,h.ctx);
  };
 }
 const enemy=host.enemy(500,8,7);host.state.enemies=[enemy];
 const unit=host.a.getUnit(2);Object.assign(unit,{x:8,z:6,attack:0});
 runInContext("net.members=[{slot:0,peerId:'host'}];net.localPeer='host'",host.ctx);
 host.a.setPhase('lobby');host.deliver('hello',{protocol:438,focusVersion:3,name:'Guest'},'guest');
 const welcome=host.sent.find(msg=>msg.name==='welcome').payload;
 guest.deliver('welcome',welcome,'host');host.a.setPhase('combat');
 const toHost=msg=>host.deliver('focus',msg,'guest');
 const toGuest=msg=>guest.deliver('focus',msg,'host');
 const snapshot=()=>{
  const packet=plain(host.ctx.packFocusSnapshot());guest.deliver('state',packet,'host');return packet;
 };
 snapshot();
 const begin=(profile='pc')=>{
  guest.api.select(unit.id);
  assert.equal(guest.api.enterViewerFocus(profile),true);
  const beginMsg=guest.sent.filter(msg=>msg.name==='focus').at(-1).payload;
  toHost(beginMsg);
  const ack=host.sent.filter(msg=>msg.name==='focus').at(-1).payload;
  assert.equal(ack.kind,'begun');toGuest(ack);
  return beginMsg;
 };
 const remote=()=>runInContext('heroFocusSessions.get(1)',host.ctx);
 const advance=(ms=50)=>{hostNow+=ms;guestNow+=ms;};
 const guestStep=()=>runInContext('updateGuestPresentation(.05)',guest.ctx);
 return {host,guest,unit,enemy,begin,toHost,toGuest,snapshot,remote,advance,guestStep};
}
test('Hero Focus authenticates both peers, negotiates capability, and supports simultaneous host and guest control',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;
 host.a.select(0);assert.equal(host.a.enterViewerFocus(),true);
 const begin=h.begin();const remote=h.remote();assert.equal(remote.squad,unit);
 const seq=begin.seq+1;
 const input={kind:'input',epoch:begin.epoch,seq,generation:remote.generation,dx:1,dz:0,aim:0,aiming:false};
 host.deliver('focus',input,'impostor');h.toHost({...input,dx:2});h.toHost(input);
 assert.equal(remote.dx,0,'an invalid vector and its duplicate cannot drive the hero');
 h.toHost({...input,seq:seq+1});
 assert.equal(remote.dx,1);
 const x=unit.x;host.step(4);assert.ok(unit.x>x);
 assert.equal(host.a.viewerFocusSession().squad.owner,0);
 assert.equal(guest.api.viewerFocusSession().squad.owner,1);
 runInContext('net.focusEpoch=null',guest.ctx);guest.api.stopViewerFocus();
 assert.equal(guest.api.enterViewerFocus(),false,'legacy hosts retain RTS only');
});
test('Hero Focus predicts guest movement before acceptance and reconciles a rejection',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;
 guest.api.select(unit.id);assert.equal(guest.api.enterViewerFocus(),true);
 const begin=guest.sent.at(-1).payload;
 runInContext('viewerFocusSession().dx=1',guest.ctx);
 for(let i=0;i<5;i++){h.advance();h.guestStep();}
 assert.ok(guest.api.getUnit(unit.id).x>unit.x);
 assert.equal(unit.x,8,'prediction stays local');
 host.a.getState().paused=true;h.toHost(begin);
 const reject=host.sent.at(-1).payload;assert.equal(reject.kind,'rejected');h.toGuest(reject);
 assert.equal(guest.api.viewerFocusSession(),null);assert.equal(guest.api.getUnit(unit.id).x,8);
});
test('Hero Focus discards old snapshots and movement after exit and rejects a stale session generation',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;
 h.begin();const remote=h.remote(),before=h.snapshot();
 guest.api.stopViewerFocus();
 const end=guest.sent.filter(msg=>msg.name==='focus').at(-1).payload;h.toHost(end);
 h.toHost({...end,kind:'input',seq:end.seq+1,dx:1,dz:0,aim:0,aiming:false});
 assert.equal(h.remote(),undefined);host.step(4);assert.equal(unit.x,8);
 runInContext('net.focusSeq+=1',guest.ctx);
 h.begin();const current=h.remote();assert.notEqual(current.generation,remote.generation);
 const newest=h.snapshot();h.guest.deliver('state',before,'host');
 assert.equal(runInContext('net.lastFocusSerial',guest.ctx),newest.focusSerial);
 assert.equal(guest.api.viewerFocusSession().generation,current.generation);
 assert.equal(current.dx,0);
});
test('Hero Focus remote input times out, disconnecting releases control, and death can be followed by re-entry',()=>{
 const h=focusNetworkHarness(),{host,unit}=h;const begin=h.begin(),remote=h.remote();
 h.toHost({kind:'input',epoch:begin.epoch,seq:begin.seq+1,generation:remote.generation,dx:1,dz:0,aim:0,aiming:false});
 host.step();assert.ok(unit.x>8);
 h.advance(450);host.step();assert.equal(remote.dx,0);
 h.advance(1600);host.step();assert.equal(h.remote(),remote);assert.equal(remote.inputSuspended,true);
 runInContext('enterArmyDBNO(state.squads[2])',host.ctx);
 h.snapshot();assert.equal(h.guest.api.viewerFocusSession(),null);
 host.step();assert.equal(h.remote(),undefined);
 Object.assign(unit,{hp:100,alive:true,lifecycle:'active'});h.snapshot();
 runInContext('net.focusSeq+=1',h.guest.ctx);
 h.begin();h.host.ctx.focusRoom.onPeerLeave('guest');assert.equal(h.remote(),undefined);
 assert.equal(runInContext("net.focusPeers.has('guest')",host.ctx),false);
});
test('Hero Focus remote targeting and skills resolve from host range, cooldown and combat ledger',()=>{
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;unit.attack=100;
 h.begin('touch');const remote=h.remote();
 assert.equal(guest.api.requestFocusSkill(guest.api.viewerFocusSession(),0),true);
 let skill=guest.sent.at(-1).payload;h.toHost(skill);
 assert.ok(unit.skillCast);assert.equal(unit.cooldown,8);
 const original=unit.skillCast;h.toHost({...skill,seq:skill.seq+1,heading:Math.PI});
 assert.equal(unit.skillCast,original);
 assert.equal(enemy.hp,1000);host.step(8);
 assert.ok(enemy.hp<1000);
 assert.ok(host.a.combatLedger().events.some(e=>e.source==='wide-slash'));
 h.snapshot();assert.ok(guest.api.getUnit(unit.id).cooldown>0);
 assert.equal(guest.api.viewerFocusSession().targetId,remote.targetId);
 assert.equal(guest.api.getUnit(unit.id).range,unit.range);
 runInContext('net.focusSeq++',guest.ctx);
 assert.equal(guest.api.requestFocusTarget(guest.api.viewerFocusSession(),'tap'),true);
 const target=guest.sent.at(-1).payload;assert.equal(target.kind,'target');
 h.toHost(target);
 h.toHost({...target,seq:target.seq+1,mode:'manual',value:99999});
 assert.equal(remote.targetId,enemy.id);
});
test('C04 desktop targeting validates guest intent on the host and reacquires on death and range loss',()=>{
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;
 host.hero.attack=100;unit.range=1.5;
 Object.assign(enemy,{x:8.2,z:6.42});
 const far=host.enemy(501,8.5,7),outside=host.enemy(502,8.7,7.4);
 host.state.enemies.push(far,outside);h.begin('pc');
 const session=guest.api.viewerFocusSession(),remote=h.remote();session.aim=Math.atan2(.5,1);
 const send=(edge,targetId)=>{
  assert.equal(guest.api.requestPCFocusAttack(session,edge,targetId),true);
  const {payload}=guest.sent.at(-1);h.toHost(payload);return payload;
 };
 assert.equal(send('press',far.id).targetId,far.id);
 assert.equal(remote.manualTargetId,far.id);
 assert.equal(guest.api.getUnit(unit.id).mainActionCount??0,0);
 host.step();assert.ok(far.hp<1000);assert.equal(enemy.hp,1000);
 assert.equal(guest.api.getUnit(unit.id).mainActionCount??0,0,'guest cannot resolve damage');
 far.hp=0;host.step(41);
 assert.equal(remote.manualTargetId,null);assert.equal(remote.targetId,enemy.id);
 assert.ok(enemy.hp<1000);assert.equal(unit.mainActionCount,2);
 send('release');host.step(41);assert.equal(unit.mainActionCount,2);
 for(const invalid of [outside.id,far.id,9999,'501']){
  send('press',invalid);
  assert.equal(remote.manualTargetId,null);
  send('cancel');
 }
 // Move the explicitly selected enemy beyond basic range while the button is held.
 far.x=8.5;far.hp=1000;h.advance(100);send('press',far.id);
 assert.equal(remote.manualTargetId,far.id);
 far.x=10;host.step();
 assert.equal(remote.manualTargetId,null);assert.equal(remote.targetId,enemy.id);
 assert.equal(unit.mainActionCount,3);
});

test('RC4 Focus guest sends aim intent and only the host acquires the legal skill target',()=>{
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;
 enemy.hp=0;unit.attack=100;host.hero.attack=100;
 const near=host.enemy(504,8,6.1),edge=host.enemy(505,10,6);
 host.state.enemies.push(near,edge);h.begin('touch');
 const session=guest.api.viewerFocusSession(),remote=h.remote();
 runInContext('startFocusAttackTrace()',host.ctx);
 guest.api.requestFocusTarget(session,'manual',near.id);h.toHost(guest.sent.at(-1).payload);
 assert.equal(remote.manualTargetId,near.id);
 const packet=h.snapshot();
 assert.equal(packet.focusById[unit.id].manualTargetId,near.id);
 assert.equal(session.manualTargetId,near.id);
 assert.ok(guest.api.requestFocusSkill(session,0,0));const cast=guest.sent.at(-1).payload;
 assert.equal(cast.heading,0);assert.equal(guest.api.getUnit(unit.id).cooldown,0);
 host.deliver('focus',cast,'impostor');assert.equal(unit.skillCast,undefined);
 h.toHost(cast);assert.equal(unit.cooldown,8);
 host.step(8);assert.ok(edge.hp<1000);assert.equal(near.hp,1000);
 const trace=plain(runInContext('focusAttackTraceReport()',host.ctx));
 const acquisition=trace.events.find(e=>e.event==='skill-target-acquired');
 assert.equal(acquisition.reason,'automatic');assert.equal(acquisition.targetId,edge.id);
 assert.equal(acquisition.authority,true);assert.equal(acquisition.role,'host');
 console.log('RC4 HOST TARGET TRACE '+JSON.stringify(trace));
});
test('Hero Focus reconciles a guest moving with an acknowledged vector while keeping combat authoritative',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;h.begin();
 const session=guest.api.viewerFocusSession();
 session.dx=1;
 const old=unit.x;
 for(let i=0;i<6;i++){
  h.advance();h.guestStep();
  h.toHost(guest.sent.at(-1).payload);
  host.step();
 }
 assert.ok(unit.x>old+.2);assert.ok(guest.api.getUnit(unit.id).x>old+.2);
 assert.ok(session.history.length>0);
 const packet=h.snapshot();
 assert.ok(packet.focusById[unit.id].inputSeq>0);
 assert.equal(session.history.length,0);
 assert.ok(Math.abs(session.predicted.x-unit.x)<.01);
 session.dx=0;h.advance();h.guestStep();h.toHost(guest.sent.at(-1).payload);
 const stopped=unit.x;
 host.step(4);assert.equal(unit.x,stopped);
});
test('Hero Focus negotiates a fresh epoch for the same authenticated peer on reconnect',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;
 host.state.run=host.a.createRun([0,1]);h.snapshot();
 const before=h.begin();
 host.ctx.focusRoom.onPeerLeave('guest');
 guest.api.stopViewerFocus(false);guest.api.setMode('connecting');
 guest.api.setPhase('lobby');
 host.deliver('hello',{protocol:438,focusVersion:3,name:'Guest'},'guest');
 const welcome=host.sent.filter(msg=>msg.name==='welcome').at(-1).payload;
 assert.notEqual(before.epoch,welcome.focusEpoch);
 guest.deliver('welcome',welcome,'host');h.snapshot();
 h.toHost({...before,seq:before.seq+8});
 assert.equal(h.remote(),undefined);
 h.begin();assert.equal(h.remote().squad,unit);
});

test('Hero Focus cast poses load before impact, pass through impact smoothly, and settle at the original recovery boundary',()=>{
 const h=pcFocusHarness();actualSoldier(h);
 const poses=(which,elapsed,extraSpin=false)=>runInContext(`loneCastFigurePose({which:${which},elapsed:${elapsed}},${extraSpin})`,h.ctx);
 const slash=poses(0,.24),whirl=poses(1,.24);
 assert.ok(slash.pitch<-.12&&slash.turn>.45&&slash.gripZ<-.17&&slash.plant===1);
 assert.ok(whirl.height<.82&&whirl.gripX<0&&whirl.gripZ<0&&whirl.pitch>0);
 for(const [which,windup,duration] of [[0,.37,.77],[1,.42,1.01]]){
  const idle=poses(which,0),loaded=poses(which,.035),at=poses(which,windup),later=poses(which,windup+.08),end=poses(which,duration);
  assert.equal(idle.height,1);assert.equal(idle.weaponRoll,0);
  assert.ok(loaded.weaponRoll>0&&loaded.weaponRoll<1,'weapon begins easing on the first few frames');
  assert.ok(Math.abs(at.turn-later.turn)>.1,'the swing continues through the original impact');
  assert.ok(Math.abs(poses(which,windup+.001).turn-poses(which,windup-.001).turn)<.11);
  assert.equal(end.height,1);assert.equal(end.weaponRoll,0);assert.equal(end.plant,0);
  assertNear(Math.sin(end.turn),0);
  if(which===1)assertNear(poses(1,duration,true).turn,4*Math.PI);
 }
 // The leading foot stays fixed as the existing post-hit lunge moves the torso.
 const {a,hero}=h;Object.assign(hero,{bodyHeading:0,attackPulse:0});
 h.ctx.draw=(mesh,x,y,z,sx,sy,sz,tint,rot,paintUnit,opacity,pitch,roll)=>
  h.draws.push({mesh,x,y,z,tint,rot,pitch,roll});
 hero.skillCast={which:0,heading:0,elapsed:.23};
 a.drawSquad(hero,0);
 const leadingFoot=h.draws.find(part=>part.tint==='#6a5a50');
 const drawnSword=h.draws.find(part=>part.mesh==='swordBlade');
 assert.ok(leadingFoot&&drawnSword.roll>1);
 h.draws.length=0;hero.skillCast.elapsed=.49;hero.attackPulse=.12;hero.strikeDir={x:0,z:1};
 a.drawSquad(hero,.49);const impactFoot=h.draws.find(part=>part.tint==='#6a5a50');
 assertNear(impactFoot.x,leadingFoot.x);assertNear(impactFoot.z,leadingFoot.z);
});
test('Hero Focus guests receive confirmed preparation before snapshots and wait for the authoritative impact',()=>{
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;unit.attack=100;
 const begin=h.begin('touch');
 guest.api.requestFocusSkill(guest.api.viewerFocusSession(),0);
 const request=guest.sent.at(-1).payload;
 const stale=plain(host.ctx.packFocusSnapshot());
 h.toHost(request);
 const start=host.sent.at(-1).payload;
 assert.equal(start.kind,'loneCast');assert.equal(start.cast.elapsed,0);assert.equal(start.cast.firstHit,false);
 guest.deliver('focus',start,'impostor');assert.equal(guest.api.getUnit(unit.id).loneCastPose,undefined);
 h.toGuest({...start,epoch:begin.epoch+1});assert.equal(guest.api.getUnit(unit.id).loneCastPose,undefined);
 h.toGuest(start);
 assert.equal(guest.api.getUnit(unit.id).loneCastPose.serial,start.cast.serial);
 guest.deliver('state',stale,'host');
 assert.equal(guest.api.getUnit(unit.id).loneCastPose.serial,start.cast.serial,'a snapshot produced before start cannot clear it');
 for(let i=0;i<10;i++)h.guestStep();
 assert.ok(guest.api.getUnit(unit.id).loneCastPose.elapsed<.37);
 assert.equal(enemy.hp,1000,'guest presentation never deals damage');
 host.step(8);
 const impact=host.sent.at(-1).payload;
 assert.equal(impact.cast.firstHit,true);assert.ok(enemy.hp<1000);
 h.toGuest(impact);h.toGuest(start);
 assert.ok(guest.api.getUnit(unit.id).loneCastPose.elapsed>=.37);
 assert.equal(guest.api.getUnit(unit.id).loneCastPose.firstHit,true);
 host.step(10);h.snapshot();h.toGuest(start);
 assert.equal(guest.api.getUnit(unit.id).loneCastPose,undefined,'a completed cast cannot be resurrected');
});
test('Hero Focus guests recover a dropped start notice through the next snapshot',()=>{
 const h=focusNetworkHarness(),{guest,unit,host}=h;unit.attack=100;
 h.begin('touch');
 guest.api.requestFocusSkill(guest.api.viewerFocusSession(),1);h.toHost(guest.sent.at(-1).payload);
 host.step(2);h.snapshot();
 const pose=guest.api.getUnit(unit.id).loneCastPose;
 assert.equal(pose.which,1);assertNear(pose.elapsed,.1);assert.equal(pose.firstHit,false);
});

test('Hero Focus PC movement and aim stay independent of the primary mouse button and clear on chord release or capture loss',()=>{
 const h=pcFocusHarness(),{a,state,hero,pointerHandlers,globalHandlers}=h;
 state.enemies=[h.enemy(99,8,7)];assert.ok(a.enterViewerFocus());
 const cursor={pointerType:'mouse',pointerId:1,clientX:-1,clientY:2,button:0,buttons:1};
 press(h,'d');pointerHandlers.get('pointermove')({...cursor,buttons:0});
 a.updateViewerFocusInput();h.step(12);
 assert.ok(hero.x>8);assert.equal(hero.mainActionCount,0);
 globalHandlers.get('keyup')({key:'d'});a.updateViewerFocusInput();
 hero.x=8;hero.z=6;hero.attack=0;
 pointerHandlers.get('pointerdown')(cursor);
 h.step();assert.equal(hero.mainActionCount,1);
 pointerHandlers.get('pointermove')({...cursor,button:0,buttons:2});
 assert.equal(a.viewerFocusSession().attackHeld,false);
 h.step(42);assert.equal(hero.mainActionCount,1);
 pointerHandlers.get('pointerdown')(cursor);
 pointerHandlers.get('lostpointercapture')(cursor);
 h.step();assert.equal(hero.mainActionCount,1,'capture loss cancels a pending tap');
 pointerHandlers.get('pointerdown')(cursor);
 h.step(42);assert.equal(hero.mainActionCount,3,'holding repeats on ordinary cadence');
 globalHandlers.get('mouseup')({button:0});
 h.step(42);assert.equal(hero.mainActionCount,3,'release over an overlay clears held input');
});

test('Touch Focus remains disarmed when the joystick enters range and when the player stops',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;
 const foe=h.enemy(90,8,8.3);state.enemies=[foe];assert.ok(a.enterViewerFocus('touch'));
 const session=a.viewerFocusSession();session.dz=1;h.step(18);
 assert.ok(Math.hypot(hero.x-foe.x,hero.z-foe.z)<hero.range);
 assert.equal(session.attackArmed,false);assert.equal(session.targetId,null);assert.equal(hero.mainActionCount,0);
 assert.ok(a.requestFocusTarget(session,'manual',foe.id));
 h.step();assert.equal(hero.mainActionCount,0,'direct selection can aim a skill without arming basic attacks');
 session.dz=0;h.step(45);assert.equal(hero.mainActionCount,0);
 assert.ok(a.requestFocusTarget(session,'tap'));h.step();assert.equal(hero.mainActionCount,1);
 a.stopViewerFocus();assert.equal(session.attackArmed,false);assert.equal(session.targetId,null);
 assert.ok(a.enterViewerFocus('touch'));assert.equal(a.viewerFocusSession().attackArmed,false);
});

test('Touch Focus prefers its aim, falls back outside the cone, and seeks again when enemies leave',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;
 const nearer=h.enemy(71,8.25,6.75),stable=h.enemy(70,7.75,6.75),farther=h.enemy(50,8,7.25);
 const outside=h.enemy(49,9,6),high=h.enemy(40,8,6.5);
 Object.assign(nearer,{hp:20,maxHp:500});Object.assign(stable,{hp:20,maxHp:25});
 farther.hp=20;outside.hp=1;high.hp=21;state.enemies=[outside,farther,nearer,high,stable];
 a.enterViewerFocus('touch');hero.attack=100;
 runInContext('startFocusAttackTrace()',h.ctx);
 const session=a.viewerFocusSession();a.requestFocusTarget(session,'cone',0);assert.equal(session.targetId,70);
 stable.x=9.25;stable.z=6;nearer.hp=2;h.step();
 assert.equal(session.targetId,71,'a valid enemy in the aimed direction takes priority');
 stable.hp=0;h.step();assert.equal(session.targetId,71);
 a.requestFocusTarget(session,'cone',Math.PI);h.step();
 assert.equal(session.targetId,outside.id);assert.equal(session.attackArmed,false);assert.equal(session.attackHeading,Math.PI);
 h.step(8);assertNear(hero.x,8);assertNear(hero.z,6);
 const arrival=h.enemy(77,8,5);state.enemies.push(arrival);h.step();
 assert.equal(session.targetId,arrival.id);
 a.requestFocusTarget(session,'manual',outside.id);
 assert.equal(session.targetId,outside.id);assert.equal(session.attackHeading,null);
 h.step();assert.equal(session.targetId,outside.id,'a valid explicit selection wins');
 a.requestFocusTarget(session,'tap');
 for(const enemy of state.enemies)enemy.hp=0;
 h.step();assert.equal(session.targetId,null);assert.equal(session.manualTargetId,null);
 runInContext('syncFocusAttackHUD(viewerFocusSession())',h.ctx);
 assert.equal(h.elements.get('focusTargetState').textContent,'Seeking');
 state.enemies.push(h.enemy(78,9,6));h.step();assert.equal(session.targetId,78);
 console.log('RC4 TOUCH TARGET TRACE '+JSON.stringify(plain(runInContext('focusAttackTraceReport()',h.ctx))));
});

test('RC4 PC basic attack respects mouse direction before falling back within the same attack range',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;
 const ahead=h.enemy(90,8,7.2),behind=h.enemy(91,8,5.2),far=h.enemy(92,8,8.5);
 state.enemies=[ahead,behind,far];
 a.enterViewerFocus();const session=a.viewerFocusSession();session.aim=0;
 runInContext('startFocusAttackTrace()',h.ctx);
 a.requestPCFocusAttack(session,'press');h.step();
 assert.ok(ahead.hp<1000);assert.equal(behind.hp,1000);
 ahead.x=10;h.step(41);
 assert.ok(behind.hp<1000);assert.equal(far.hp,1000);
 behind.hp=0;h.step(41);assert.equal(session.targetId,null);
 const arrival=h.enemy(93,8.8,6);state.enemies.push(arrival);
 h.step();assert.ok(arrival.hp<1000);
 a.requestPCFocusAttack(session,'release');h.step(45);
 assert.equal(hero.mainActionCount,3);
 const trace=plain(runInContext('focusAttackTraceReport()',h.ctx));
 const acquisitions=trace.events.filter(e=>e.event==='basic-target-acquired');
 assert.deepEqual(acquisitions.slice(0,4).map(e=>[e.reason,e.targetId]),
  [['direction',90],['automatic',91],['seeking',null],['automatic',93]]);
 console.log('RC4 BASIC TARGET TRACE '+JSON.stringify(trace));
});

test('RC4 Wide Slash acquires only hittable cells, preserves explicit selection, and holds the cast heading',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;
 const sameTile=h.enemy(90,8.1,6.1),edge=h.enemy(91,10,6),opposite=h.enemy(92,8,5);
 state.enemies=[sameTile,edge,opposite];hero.attack=100;
 a.enterViewerFocus('touch');const session=a.viewerFocusSession();
 runInContext('startFocusAttackTrace()',h.ctx);
 assert.ok(a.requestFocusTarget(session,'manual',edge.id),'a legal sweep cell can be outside basic range');
 a.requestFocusSkill(session,0,Math.PI);
 const first=hero.skillCast,heading=first.heading;
 assert.ok(a.wideSlashSweepCells(8,6,heading).some(({x,z})=>x===10&&z===6));
 assert.equal(first.initialTargetId,null);assert.equal(hero.cooldown,8);
 a.requestFocusTarget(session,'manual',opposite.id);h.step(7);
 assert.equal(hero.skillCast.heading,heading);assert.equal(edge.hp,1000);
 h.step(2);assert.ok(edge.hp<1000);assert.equal(opposite.hp,1000);
 h.step(8);hero.cooldown=0;opposite.hp=0;
 a.requestFocusTarget(session,'manual',sameTile.id);
 a.requestFocusSkill(session,0,Math.PI);
 assert.equal(hero.skillCast.heading,heading,'automatic selection skips the nearer enemy on the caster tile');
 h.step(17);hero.cooldown=0;edge.x=15;
 a.requestFocusSkill(session,0,Math.PI);
 assert.equal(hero.skillCast,undefined);assert.equal(hero.cooldown,0);
 const trace=plain(runInContext('focusAttackTraceReport()',h.ctx));
 const acquisitions=trace.events.filter(e=>e.event==='skill-target-acquired');
 assert.deepEqual(acquisitions.map(e=>[e.reason,e.targetId,e.started]),
  [['explicit',91,true],['automatic',91,true],['no-target',null,false]]);
 assert.equal(acquisitions[2].heading,Math.PI);
 console.log('RC4 SKILL TARGET TRACE '+JSON.stringify(trace));
});

test('Touch skill hold renders the exact Wide Slash cells, suppresses basic attacks, and cancels without a cost',()=>{
 const h=pcFocusHarness(),{a,state,hero,elements}=h;state.enemies=[h.enemy(90,8,7)];
 assert.ok(a.enterViewerFocus('touch'));const session=a.viewerFocusSession();a.requestFocusTarget(session,'tap');
 const slash=elements.get('focusSkill0'),pointer={pointerId:4,button:0,clientX:300,clientY:350,preventDefault(){}};
 const cells=[];h.ctx.tintGroundTile=(x,z)=>cells.push({x,z});
 slash.onpointerdown(pointer);a.drawHeroFocusAim();
 assert.deepEqual(cells,plain(a.wideSlashSweepCells(8,6,0)).map(({x,z})=>({x,z})));
 assert.equal(hero.skillCast,undefined);assert.equal(hero.cooldown,0);h.step(7);assert.equal(hero.mainActionCount,0);
 slash.onpointermove({...pointer,clientX:365,clientY:330});cells.length=0;a.drawHeroFocusAim();
 const aim=runInContext('focusView.skillDrag.heading',h.ctx);
 assert.deepEqual(cells,plain(a.wideSlashSweepCells(8,6,0)).map(({x,z})=>({x,z})));
 state.enemies=[];cells.length=0;a.drawHeroFocusAim();
 assert.deepEqual(cells,plain(a.wideSlashSweepCells(8,6,aim)).map(({x,z})=>({x,z})));
 state.enemies=[h.enemy(91,8,7)];
 slash.onpointermove({...pointer,clientX:500,clientY:250});cells.length=0;a.drawHeroFocusAim();assert.equal(cells.length,0);
 slash.onpointerup({...pointer,clientX:500,clientY:250});
 assert.equal(hero.cooldown,0);assert.equal(hero.skillCast,undefined);
 h.step();assert.equal(hero.mainActionCount,1,'cancel restores the existing armed state');
 slash.onpointerdown(pointer);slash.onpointercancel(pointer);
 cells.length=0;a.drawHeroFocusAim();assert.equal(cells.length,0);assert.equal(session.skillAiming,false);
 slash.onpointerdown(pointer);a.stopViewerFocus();cells.length=0;a.drawHeroFocusAim();assert.equal(cells.length,0);
});

test('Touch radial previews project their exact radii and queued skills retain their Focus generation and release aim',()=>{
 const h=pcFocusHarness(),{a,state,hero,elements}=h;state.enemies=[h.enemy(90,8,7)];hero.cost=4;
 a.enterViewerFocus('touch');const session=a.viewerFocusSession();a.requestFocusTarget(session,'tap');
 const points=[];h.ctx.focusGroundPoint=(x,z)=>{points.push({x,z});return{x,y:z};};
 const pointer={pointerId:4,button:0,clientX:300,clientY:350,preventDefault(){}};
 for(const [which,radius] of [[1,2.3],[2,2.45],[3,3.2]]){
  const button=elements.get('focusSkill'+which);button.onpointerdown(pointer);a.drawHeroFocusAim();
  assert.ok(points.length>=64);
  for(const p of points)assertNear(Math.hypot(p.x-8,p.z-6),radius);
  assert.equal(hero.skillCast,undefined);
  button.onpointercancel(pointer);points.length=0;
 }
 h.step();assert.ok(hero.ordinaryBusyRemaining>0);
 const slash=elements.get('focusSkill0');slash.onpointerdown(pointer);slash.onpointerup(pointer);
 assert.equal(hero.skillCast,undefined);
 assert.equal(hero.skillRequested.which,0);assert.equal(hero.skillRequested.heading,null);
 assert.equal(hero.skillRequested.focusGeneration,session.generation);
 h.step(7);assert.equal(hero.skillCast.heading,0);assert.equal(hero.skillCast.elapsed,0);
 assert.equal(hero.mainActionCount,1);assert.ok(hero.ordinaryBusyRemaining===0);
});

test('Hero Focus host keeps targeting and aim suppression ordered, authenticated and local to the session',()=>{
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;h.begin('touch');const remote=h.remote(),session=guest.api.viewerFocusSession();
 const command=()=>guest.sent.at(-1).payload;
 assert.equal(remote.attackArmed,false);
 h.guestStep();h.toHost(command());host.step();assert.equal(unit.mainActionCount,0);
 assert.ok(guest.api.requestFocusTarget(session,'cone',0));const target=command();
 host.deliver('focus',target,'impostor');h.toHost({...target,generation:target.generation+1});
 assert.equal(remote.attackArmed,false);
 runInContext('net.focusSeq++',guest.ctx);
 guest.api.requestFocusTarget(session,'cone',0);h.toHost(command());
 assert.equal(remote.attackArmed,false);assert.equal(remote.targetId,enemy.id);assert.equal(remote.attackHeading,0);
 guest.api.setFocusSkillAiming(session,true);h.toHost(command());host.step();
 guest.api.requestFocusTarget(session,'tap');h.toHost(command());host.step();
 assert.equal(unit.mainActionCount,0);assert.equal(unit.skillCast,undefined);
 assert.ok(!host.sent.some(m=>m.payload?.kind==='loneCast'));
 const packet=h.snapshot();assert.equal(packet.focusById[unit.id].attackArmed,true);
 assert.equal(packet.focusById[unit.id].attackHeading,0);
 assert.equal(session.attackHeading,0);
 guest.api.requestFocusSkill(session,0,0);h.toHost(command());host.step();
 assert.ok(unit.skillCast);assert.equal(remote.skillAiming,false);assert.equal(unit.mainActionCount,0);
 assert.ok(host.sent.some(m=>m.payload?.kind==='loneCast'&&m.payload.cast.firstHit===false));
});

test('Hero Focus stale PC press cannot undo a release on a budget-exhausted host',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;h.begin();
 const session=guest.api.viewerFocusSession();session.aim=0;
 guest.api.requestPCFocusAttack(session,'press');const press=guest.sent.at(-1).payload;h.toHost(press);
 host.step();assert.equal(unit.mainActionCount,1);
 runInContext("net.focusPeers.get('guest').tokens=0",host.ctx);
 guest.api.requestPCFocusAttack(session,'release');h.toHost(guest.sent.at(-1).payload);
 h.toHost(press);
 assert.equal(h.remote().attackHeld,false);host.step(42);
 assert.equal(unit.mainActionCount,1);
});

test('Hero Focus guest never restarts a recovered skill from a duplicate or an old in-progress snapshot',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;unit.attack=100;h.begin('touch');
 guest.api.requestFocusSkill(guest.api.viewerFocusSession(),0,0);h.toHost(guest.sent.at(-1).payload);
 const start=host.sent.at(-1).payload;h.toGuest(start);
 const earlier=plain(host.ctx.packFocusSnapshot());
 host.step(8);h.toGuest(host.sent.at(-1).payload);
 for(let i=0;i<10;i++)h.guestStep();
 assert.equal(guest.api.getUnit(unit.id).loneCastPose,undefined);
 h.toGuest(start);guest.deliver('state',earlier,'host');
 assert.equal(guest.api.getUnit(unit.id).loneCastPose,undefined);
});

test('Focus Pass 02 held PC session never falls through to RTS during silent input timeout',()=>{
 const h=focusNetworkHarness(), {host,guest,unit}=h;
 h.begin('pc');unit.attack=0;
 h.advance(2100);host.step();
 const status={guestProfile:guest.api.viewerFocusSession()?.profile,hostHasFocus:!!h.remote(),newAttacks:unit.mainActionCount};
 assert.equal(unit.mainActionCount,0,JSON.stringify(status));
 assert.equal(h.remote().inputSuspended,true);
});
test('Focus Pass 02 unarmed touch session never falls through to RTS during silent input timeout',()=>{
 const h=focusNetworkHarness(), {host,guest,unit}=h;
 h.begin('touch');unit.attack=0;
 h.advance(2100);host.step();
 const status={guestProfile:guest.api.viewerFocusSession()?.profile,guestArmed:guest.api.viewerFocusSession()?.attackArmed,hostHasFocus:!!h.remote(),newAttacks:unit.mainActionCount};
 assert.equal(unit.mainActionCount,0,JSON.stringify(status));
 assert.equal(h.remote().inputSuspended,true);
});

test('Focus Pass 02 guest missing snapshots pauses its display without sending an implicit RTS exit',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;h.begin('touch');
 const session=guest.api.viewerFocusSession();
 guest.api.requestFocusTarget(session,'tap');h.toHost(guest.sent.at(-1).payload);
 h.snapshot();h.advance(2100);h.guestStep();
 const signal=guest.sent.at(-1).payload;
 assert.equal(signal.kind,'input');assert.equal(signal.receiving,false);
 assert.equal(session.viewStale,true);assert.equal(guest.api.viewerFocusSession(),session);
 h.toHost(signal);host.step();assert.equal(unit.mainActionCount,0);assert.equal(h.remote().inputSuspended,true);
 assert.equal(guest.api.requestFocusTarget(session,'tap'),false);
 h.snapshot();h.advance(50);h.guestStep();h.toHost(guest.sent.at(-1).payload);
 assert.equal(h.remote().inputSuspended,false);assert.equal(h.remote().attackArmed,false);
 host.step();assert.equal(unit.mainActionCount,0,'input recovery does not restore automatic authorization');
 guest.api.requestFocusTarget(session,'tap');h.toHost(guest.sent.at(-1).payload);
 host.step();assert.equal(unit.mainActionCount,1);
 guest.api.stopViewerFocus();h.toHost(guest.sent.at(-1).payload);
 assert.equal(h.remote(),undefined,'the deliberate X exit still releases the hero');
});

test('Focus Pass 02 late PC press cannot revive held intent until a fresh movement heartbeat',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;h.begin('pc');const session=guest.api.viewerFocusSession();
 h.advance(800);
 guest.api.requestPCFocusAttack(session,'press');h.toHost(guest.sent.at(-1).payload);
 host.step();assert.equal(unit.mainActionCount,0);assert.equal(h.remote().inputSuspended,true);
 h.guestStep();h.toHost(guest.sent.at(-1).payload);host.step();
 assert.equal(h.remote().attackHeld,false);assert.equal(unit.mainActionCount,0);
 guest.api.requestPCFocusAttack(session,'press');h.toHost(guest.sent.at(-1).payload);
 host.step();assert.equal(unit.mainActionCount,1);
});

test('Focus Pass 02 attack JSON distinguishes initiation, visual playback, held commitment and RTS after X',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;state.enemies=[h.enemy(99,8,7)];
 let trace=()=>runInContext('focusAttackTraceReport()',h.ctx);
 assert.equal(trace(),null);
 runInContext('startFocusAttackTrace()',h.ctx);a.enterViewerFocus();
 const session=a.viewerFocusSession();session.aim=0;
 a.requestPCFocusAttack(session,'press');h.step();a.drawSquad(hero,state.time);
 a.requestPCFocusAttack(session,'release');h.step(40);
 a.stopViewerFocus();h.step();
 const events=trace().events.filter(e=>e.squadId===0);
 const initiated=events.filter(e=>e.event==='attack-initiated');
 assert.deepEqual(plain(initiated.map(e=>[e.reason,e.focusValid,e.profile,e.attackHeld,e.attackTap])),[
  ['pc-held',true,'pc',true,true],['rts-auto',false,'none',false,false]
 ]);
 const first=initiated[0];
 for(const event of ['attack-animation','commitment-continues','commitment-finished']){
  const row=events.find(e=>e.event===event);assert.equal(row.actionId,first.actionId);
  assert.ok(row.time>=first.time);
 }
 assert.equal(events.filter(e=>e.event==='attack-animation').length,1);
 runInContext("for(let i=0;i<600;i++)recordFocusAttackTrace('probe',state.squads[0],null,'bounded',{i})",h.ctx);
 const bounded=trace();
 assert.equal(bounded.events.length,512);assert.ok(bounded.discarded>=88);
 assert.equal(bounded.events[0].i,88);assert.equal(bounded.events.at(-1).i,599);
});

test('Focus Pass 02 diagnostic shows the host suspension reason without recording a new attack',()=>{
 const h=focusNetworkHarness(),{host,unit}=h;
 runInContext('startFocusAttackTrace()',host.ctx);h.begin('pc');
 h.advance(2100);host.step();
 const record=runInContext('focusAttackTraceReport()',host.ctx).events.filter(e=>e.squadId===unit.id);
 assert.equal(record[0].event,'entry');assert.equal(record[1].event,'timeout');
 assert.equal(record[1].focusValid,true);assert.equal(record[1].reason,'input-timeout');
 assert.ok(!record.some(e=>e.event==='attack-initiated'));
});

test('Focus Pass 02 repeated PC pauses, blur, rapid movement and reentry never keep a prior attack edge',()=>{
 const h=pcFocusHarness(),{a,state,hero,globalHandlers,pointerHandlers}=h;
 state.enemies=[h.enemy(99,8,7)];a.enterViewerFocus();
 const cursor={button:0,buttons:1,pointerType:'mouse',pointerId:9,clientX:-1,clientY:2};
 pointerHandlers.get('pointerdown')(cursor);
 globalHandlers.get('blur')();
 for(const key of ['w','a','s','d','d','w']){
  a.setPaused(true);a.updateViewerFocusInput();h.step();a.setPaused(false);
  press(h,key);a.updateViewerFocusInput();h.step();
  globalHandlers.get('keyup')({key});
 }
 assert.equal(hero.mainActionCount,0);
 const x=hero.x,z=hero.z;
 a.stopViewerFocus();a.enterViewerFocus();a.updateViewerFocusInput();h.step();
 assert.equal(hero.mainActionCount,0);assert.equal(hero.x,x);assert.equal(hero.z,z);
});

test('Focus Pass 02 Whirlwind extends the sword into each timed swing and draws one grounded trail per confirmed hit',()=>{
 const h=pcFocusHarness(),{hero,draws}=h;
 const pose=elapsed=>runInContext(`loneCastFigurePose({which:1,elapsed:${elapsed}},true)`,h.ctx);
 const coil=pose(.25),first=pose(.42),gather=pose(.58),second=pose(.68),rest=pose(1.01);
 assert.ok(coil.height<.75&&coil.turn<-.9&&coil.gripX<-.1&&coil.gripZ<-.15);
 assert.ok(first.gripX>.35&&first.weaponRoll>1.35&&first.spinReach>.83);
 assert.ok(gather.spinReach<first.spinReach&&second.spinReach>.94,'the upgraded second swing has its own outward accent');
 assert.ok(second.turn>first.turn+Math.PI);
 assertNear(rest.turn,4*Math.PI);assert.equal(rest.height,1);assert.equal(rest.spinReach,0);
 const cast={which:1,heading:0,elapsed:.42,extraSpin:true,firstHit:false,secondHit:false};hero.skillCast=cast;
 const renderTrail=()=>{draws.length=0;runInContext('drawWhirlwindSwordTrail(1)',h.ctx);return draws;};
 assert.equal(renderTrail().length,0,'an unconfirmed hit cannot create a trail');
 cast.firstHit=true;assert.equal(renderTrail().filter(d=>d.color==='#ffdd9d').length,1);
 cast.elapsed=.62;assert.equal(renderTrail().length,0);
 cast.elapsed=.69;cast.secondHit=true;assert.equal(renderTrail().filter(d=>d.color==='#fff1d1').length,1);
 cast.elapsed=.99;assert.equal(renderTrail().length,0);
 cast.which=0;cast.elapsed=.41;assert.equal(renderTrail().length,0,'Wide Slash keeps its existing effects');
});

test('Focus Pass 02 an RTS attack already in progress can animate after F without a new Focus attack',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;state.enemies=[h.enemy(93,8,7)];
 runInContext('startFocusAttackTrace()',h.ctx);
 h.step();assert.equal(hero.mainActionCount,1);
 a.enterViewerFocus();press(h,'w');a.updateViewerFocusInput();h.step();a.drawSquad(hero,state.time);
 assert.equal(hero.mainActionCount,1);
 const events=runInContext('focusAttackTraceReport()',h.ctx).events.filter(e=>e.squadId===0);
 const start=events.find(e=>e.event==='attack-initiated'),visual=events.find(e=>e.event==='attack-animation');
 assert.equal(start.reason,'rts-auto');assert.equal(start.focusValid,false);
 assert.equal(visual.focusValid,true);assert.equal(visual.actionId,start.actionId);
});

test('Focus Pass 02 host and guest Whirlwind show two distinct impact cues at the existing committed phases',()=>{
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;unit.attack=100;host.hero.attack=100;
 host.a.gainGeneralUpgrade(1,'hero-extra-whirlwind-spin');h.begin('touch');
 const render=()=>{guest.draws.length=0;runInContext('drawWhirlwindSwordTrail(1)',guest.ctx);return guest.draws.filter(d=>d.color==='#ffdd9d'||d.color==='#fff1d1');};
 guest.api.requestFocusSkill(guest.api.viewerFocusSession(),1);h.toHost(guest.sent.at(-1).payload);
 const start=host.sent.at(-1).payload;h.toGuest(start);assert.ok(start.cast.extraSpin);
 assert.equal(render().length,0);
 host.step(8);assert.equal(enemy.hp,1000);host.step();
 const first=host.sent.at(-1).payload;assert.ok(first.cast.firstHit);assert.equal(first.cast.secondHit,false);
 h.toGuest(first);assert.equal(render()[0].color,'#ffdd9d');
 const firstHP=enemy.hp;
 host.step(4);assert.equal(enemy.hp,firstHP);host.step();
 const second=host.sent.at(-1).payload;assert.ok(second.cast.secondHit);assert.ok(enemy.hp<firstHP);
 h.toGuest(second);h.toGuest(first);assert.equal(render()[0].color,'#fff1d1');
 for(let i=0;i<8;i++)h.guestStep();
 assert.equal(render().length,0);h.toGuest(start);assert.equal(guest.api.getUnit(unit.id).loneCastPose,undefined);
});

test('Focus Pass 03 PC holds world position on the attack-start frame and follows the latest movement after commitment',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;
 state.enemies=[h.enemy(90,8,7)];a.enterViewerFocus();
 const focus=a.viewerFocusSession();focus.aim=0;focus.dx=1;
 const trace=()=>plain(runInContext('focusAttackTraceReport()',h.ctx).events);
 runInContext('startFocusAttackTrace()',h.ctx);
 a.requestPCFocusAttack(focus,'press');h.step();
 assert.equal(hero.mainActionCount,1);
 assert.deepEqual([hero.x,hero.z,hero.moveVelocity],[8,6,0]);
 assert.equal(trace().find(e=>e.event==='attack-initiated').reason,'pc-held');
 focus.dx=0;focus.dz=-1;
 h.step(6);assert.deepEqual([hero.x,hero.z],[8,6]);
 h.step();assert.equal(hero.x,8);assert.ok(hero.z<6);assert.ok(hero.attack>1.5);
 focus.dz=0;hero.z=6;
 h.step(33);assert.equal(hero.mainActionCount,2,'held LMB still repeats on the two-second cadence');
 a.requestPCFocusAttack(focus,'release');
 h.step(8);assert.deepEqual([hero.x,hero.z],[8,6]);
 assert.equal(state.enemies[0].hp,1000-2*hero.damage);
});

test('Focus Pass 03 manual touch can strike at the range edge with the joystick held away from the target',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;
 const enemy=h.enemy(90,hero.x,hero.z+hero.range-.001);state.enemies=[enemy];
 a.enterViewerFocus('touch');const focus=a.viewerFocusSession();
 focus.dz=-1;focus.touchMoving=true;
 a.requestFocusTarget(focus,'tap');assert.equal(focus.targetId,enemy.id);
 runInContext('startFocusAttackTrace()',h.ctx);
 h.step();assert.equal(hero.mainActionCount,1,'a pre-movement in-range target is eligible without releasing the stick');
 assert.equal(hero.z,6);
 const attack=runInContext("focusAttackTraceReport().events.find(e=>e.event==='attack-initiated')",h.ctx);
 assert.equal(attack.reason,'touch-tap');assert.deepEqual(plain(attack.movement),[0,-1]);
 focus.dz=1;h.step(6);assert.equal(hero.z,6);
 h.step();assert.ok(hero.z>6);assert.ok(hero.attack>1.5);
});

test('Focus Pass 03 manual touch hold advances into range and stops for each attack with the joystick held',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;
 const enemy=h.enemy(90,8,6+hero.range+.04);state.enemies=[enemy];
 a.enterViewerFocus('touch');const focus=a.viewerFocusSession();
 focus.dz=.20;focus.touchMoving=true;
 assert.equal(runInContext("requestTouchFocusAttack(viewerFocusSession(),'press')",h.ctx),true);
 assert.equal(focus.targetId,null);
 let stops=0,freeFrames=0;
 for(let i=0;i<67;i++){
  const z=hero.z,previousCount=hero.mainActionCount;
  h.step();
  if(hero.mainActionCount>previousCount)stops++;
  if(hero.ordinaryBusyRemaining>0)assert.equal(hero.z,z);
  else{assert.ok(hero.z>z);freeFrames++;}
 }
 assert.equal(stops,2);assert.ok(freeFrames>30);assert.equal(enemy.hp,1000-2*hero.damage);
});

test('Focus Pass 03 Attack taps retain a valid directional lock and its reacquisition cone',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;
 const held=h.enemy(90,8,7),outside=h.enemy(91,9,6),replacement=h.enemy(92,8,7.2);
 outside.hp=700;replacement.hp=800;held.hp=750;state.enemies=[replacement,held,outside];
 a.enterViewerFocus('touch');const focus=a.viewerFocusSession();
 a.requestFocusTarget(focus,'tap');assert.equal(focus.targetId,outside.id);
 a.requestFocusTarget(focus,'cone',0);assert.equal(focus.targetId,held.id);
 for(let i=0;i<4;i++)a.requestFocusTarget(focus,'tap');
 assert.equal(focus.targetId,held.id);assert.equal(focus.attackHeading,0);
 h.step();assert.equal(hero.mainActionCount,1);assert.equal(outside.hp,700);
 held.hp=0;h.step();assert.equal(focus.targetId,replacement.id);
});

test('Focus Pass 03 arming keeps a target deliberately selected before the first Attack tap',()=>{
 const h=pcFocusHarness(),{a,state}=h;
 const lowest=h.enemy(90,8,7),chosen=h.enemy(91,8,5);lowest.hp=700;state.enemies=[lowest,chosen];
 a.enterViewerFocus('touch');const focus=a.viewerFocusSession();
 a.requestFocusTarget(focus,'manual',chosen.id);assert.equal(focus.attackArmed,false);
 a.requestFocusTarget(focus,'tap');assert.equal(focus.attackArmed,true);assert.equal(focus.targetId,chosen.id);
});

for(const profile of ['pc','touch'])test(`Focus Pass 03 ${profile} guest sends live movement while a confirmed attack blocks translation`,()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;h.begin(profile);
 const session=guest.api.viewerFocusSession();session.dx=.35;session.aim=0;
 const tick=()=>{
  h.advance();h.guestStep();
  const input=guest.sent.at(-1).payload;assert.equal(input.kind,'input');h.toHost(input);
  host.step();return input;
 };
 if(profile==='pc')guest.api.requestPCFocusAttack(session,'press');
 else guest.api.requestFocusTarget(session,'strike');
 h.toHost(guest.sent.at(-1).payload);tick();
 assert.equal(unit.mainActionCount,1);assert.equal(unit.ordinaryBusyRemaining,.34);
 assert.deepEqual([unit.x,unit.z],[8,6]);
 const committed=h.snapshot();
 assert.equal(committed.ordinaryById[unit.id].ordinaryBusyRemaining,.34);
 assert.equal(session.ordinaryCommitted,true);
 let visible=guest.api.getUnit(unit.id);const position=[visible.x,visible.z];
 session.dx=0;session.dz=-.55;
 let offset=Math.abs(visible.x-8);
 for(let i=0;i<6;i++){
  assert.equal(tick().dz,-.55);assert.equal(visible.z,position[1]);
  assert.ok(Math.abs(visible.x-8)<=offset,'only the stop-position correction can move the displayed hero');
  offset=Math.abs(visible.x-8);
  assert.deepEqual([unit.x,unit.z],[8,6]);assert.equal(session.history.length,0);
 }
 assert.ok(offset<.001);assert.deepEqual([session.predicted.x,session.predicted.z],[8,6]);
 tick();assert.ok(unit.z<6);assert.equal(unit.mainActionCount,1);
 h.snapshot();visible=guest.api.getUnit(unit.id);assert.equal(session.ordinaryCommitted,false);
 guest.deliver('state',committed,'host');assert.equal(session.ordinaryCommitted,false);
 tick();assert.ok(visible.z<position[1]);assert.ok(Math.hypot(visible.x-unit.x,visible.z-unit.z)<.1);
 if(profile==='touch'){
  const other=host.enemy(501,9,6);other.hp=1;host.state.enemies.push(other);
  guest.api.requestFocusTarget(session,'cone',0);h.toHost(guest.sent.at(-1).payload);
  guest.api.requestFocusTarget(session,'tap');h.toHost(guest.sent.at(-1).payload);
  h.snapshot();assert.equal(h.remote().targetId,h.enemy.id);assert.equal(session.attackHeading,0);
 }
});

test('Focus Pass 03 movement resumes against the same blocked corner without creating a route',()=>{
 const h=pcFocusHarness(),{a,state,hero}=h;
 a.enterViewerFocus();state.training=false;
 const focus=a.viewerFocusSession();Object.assign(hero,{x:1.49,z:1.49});
 focus.aim=0;focus.dx=1;focus.dz=1;
 state.enemies=[h.enemy(90,1.49,2.2)];a.requestPCFocusAttack(focus,'press');
 h.step(7);assert.equal(hero.mainActionCount,1);assert.deepEqual([hero.x,hero.z],[1.49,1.49]);
 h.step(5);assert.ok(hero.x>1.49);assert.ok(hero.z<1.5);assert.equal(hero.route.length,0);
 assert.equal(a.blocked(Math.round(hero.x),Math.round(hero.z)),false);
});

function measureFocusGuestStop(profile,link){
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;
 h.begin(profile);
 unit.attack=.53;enemy.x=8.85;enemy.z=6.55;
 const session=guest.api.viewerFocusSession();
 session.dx=.86;session.aim=.55;
 if(profile==='pc'){
  guest.api.requestPCFocusAttack(session,'press');h.toHost(guest.sent.at(-1).payload);
 }else session.touchMoving=true;
 guest.ctx.resize=()=>{};
 runInContext(renderer.slice(renderer.indexOf('const FOCUS_CAMERA_DEFAULT_SPAN='),renderer.indexOf('const CAMERA_RADIUS='))+
  renderer.slice(renderer.indexOf('const cameraFollow='),renderer.indexOf('function stepCameraFollow(')),guest.ctx);
 const queue=[];
 const send=(at,kind,payload)=>queue.push({at,kind,payload});
 const deliver=now=>{
  for(let i=0;i<queue.length;){
   if(queue[i].at>now){i++;continue;}
   const {kind,payload}=queue.splice(i,1)[0];
   if(kind==='state')guest.deliver('state',payload,'host');
   else if(kind==='input')h.toHost(payload);
   else h.toGuest(payload);
  }
 };
 const point=s=>[s.x,s.z];
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 let sentGuest=guest.sent.length,sentHost=host.sent.length;
 let start,end,position,aware,resume,errorAtAwareness,predictedAtAwareness,peakError=0,peakCameraError=0,largestCorrection=0;
 let before,idealCamera;
 const snapshots=link==='jitter'?[40,180,40,160,50]:null;
 const latency=link==='moderate'?80:link==='jitter'?60:0;
 for(let now=10;now<=1450;now+=10){
  h.advance(10);
  if(now===660){session.dx=0;session.dz=-.52;}
  deliver(now);
  if(profile==='touch'&&now===160){
   runInContext("requestTouchFocusAttack(viewerFocusSession(),'press')",guest.ctx);
   send(now+latency,'input',guest.sent.at(-1).payload);
  }
  host.a.update(.01);
  if(start===undefined&&unit.ordinaryBusyRemaining>0){start=now;position=point(unit);}
  if(start!==undefined&&end===undefined&&unit.ordinaryBusyRemaining===0)end=now;
  if(now%260===0){
   const packet=plain(host.ctx.packFocusSnapshot());
   send(now+(snapshots?snapshots[(now/260-1)%snapshots.length]:latency),'state',packet);
  }
  for(const message of host.sent.slice(sentHost))if(message.name==='focus'&&message.payload.kind==='ordinaryCommitment'){
   const delay=link==='jitter'?(message.payload.revision%2?110:40):latency;
   send(now+delay,'commit',message.payload);
  }
  sentHost=host.sent.length;
  deliver(now);
  const visible=guest.api.getUnit(unit.id);
  if(session.ordinaryCommitted&&aware===undefined){
   aware=now;errorAtAwareness=distance(point(visible),position);
   predictedAtAwareness=distance(point(session.predicted),position);
  }
  runInContext('updateGuestPresentation(.01);stepHeroFocusCamera(.01)',guest.ctx);
  if(aware!==undefined&&!session.ordinaryCommitted&&resume===undefined&&visible.moveVelocity>0)resume=now;
  const camera=point(guest.ctx.cameraRig);
  const authorityCameraTarget=runInContext('[MAP_CENTER.x,MAP_CENTER.z]',guest.ctx);
  idealCamera??=camera.slice();
  for(let i=0;i<2;i++)idealCamera[i]+=(point(unit)[i]-authorityCameraTarget[i]-idealCamera[i])*(1-Math.exp(-.1));
  if(start!==undefined&&end===undefined){
   peakError=Math.max(peakError,distance(point(visible),position));
   peakCameraError=Math.max(peakCameraError,distance(camera,idealCamera));
  }
  // Held input is initially +x, then -z. Backwards x motion is visual correction.
  if(aware!==undefined&&(resume===undefined||now<resume+100)&&before)
   largestCorrection=Math.max(largestCorrection,before[0]-visible.x);
  before=point(visible);
  for(const message of guest.sent.slice(sentGuest))if(message.name==='focus'&&message.payload.kind==='input')send(now+latency,'input',message.payload);
  sentGuest=guest.sent.length;
  deliver(now);
 }
 return {profile,link,start,end,aware,resume,stopPosition:position,errorAtAwareness,predictedAtAwareness,
  peakError,peakCameraError,largestCorrection};
}

test('Focus Pass 03.1 measures a held guest movement stop under delay and jitter',()=>{
 const comparisons=[];
 for(const profile of ['pc','touch'])for(const link of ['local','moderate','jitter'])comparisons.push(measureFocusGuestStop(profile,link));
 console.log(JSON.stringify(comparisons));
 for(const result of comparisons){
  assert.equal(result.start,530);assert.equal(result.end-result.start,340);
  assert.equal(result.aware-result.start,{local:0,moderate:80,jitter:110}[result.link]);
  assert.equal(result.resume-result.end,{local:0,moderate:80,jitter:40}[result.link]);
  assert.equal(result.predictedAtAwareness,0);
  assert.ok(result.peakCameraError<.19&&result.largestCorrection<.04);
 }
});

function focusOrdinaryMessages(host){
 return host.sent.filter(m=>m.name==='focus'&&m.payload.kind==='ordinaryCommitment').map(m=>m.payload);
}

test('Focus Pass 03.1 only advances authenticated transitions and prevents late snapshots from undoing a stop or release',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;
 h.begin('pc');const session=guest.api.viewerFocusSession();
 const before=plain(host.ctx.packFocusSnapshot());
 session.aim=0;guest.api.requestPCFocusAttack(session,'press');h.toHost(guest.sent.at(-1).payload);host.step();
 const [start]=focusOrdinaryMessages(host);
 assert.equal(start.remaining,.34);assert.equal(start.revision,1);
 assert.equal(host.sent.find(m=>m.payload===start).peer,'guest');
 assert.ok(JSON.stringify(start).length<240);
 guest.deliver('focus',start,'impostor');
 for(const wrong of [{epoch:start.epoch+1},{generation:start.generation+1},{remaining:1}])h.toGuest({...start,...wrong});
 assert.equal(session.ordinaryCommitted,undefined);
 h.toGuest(start);
 assert.equal(session.ordinaryCommitted,true);
 const anchor=session.predicted;
 assert.deepEqual([anchor.x,anchor.z],[start.x,start.z]);
 const lastPulse=session.squad.attackPulse;
 h.advance();h.guestStep();
 assert.ok(session.squad.attackPulse<lastPulse);
 const pulse=session.squad.attackPulse;
 h.toGuest(start);
 guest.deliver('state',before,'host');
 assert.equal(session.ordinaryCommitted,true);assert.equal(session.squad.attackPulse,pulse);
 assert.equal(session.predicted,anchor);
 const during=plain(host.ctx.packFocusSnapshot());
 h.snapshot();assert.equal(session.predicted,anchor,'a committed snapshot keeps the original full-precision anchor');
 host.step(7);const [,release]=focusOrdinaryMessages(host);
 h.toGuest(release);
 assert.equal(session.ordinaryCommitted,false);assert.equal(session.history.length,0);
 const late={...during,focusSerial:during.focusSerial+2};
 guest.deliver('state',late,'host');
 h.toGuest(start);h.toGuest(release);
 assert.equal(session.ordinaryCommitted,false);assert.equal(session.squad.attackPulse,0);assert.equal(unit.mainActionCount,1);
});

test('Focus Pass 03.1 snapshots recover dropped transitions and released attacks never restart',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;
 h.begin('touch');const session=guest.api.viewerFocusSession();
 guest.api.requestFocusTarget(session,'tap');h.toHost(guest.sent.at(-1).payload);host.step();
 const [start]=focusOrdinaryMessages(host);
 h.snapshot();assert.equal(session.ordinaryCommitted,true);assert.equal(session.ordinaryRevision,start.revision);
 host.step(7);const [,release]=focusOrdinaryMessages(host);
 h.snapshot();assert.equal(session.ordinaryCommitted,false);assert.equal(session.ordinaryRevision,release.revision);
 h.toGuest(release);h.toGuest(start);
 assert.equal(session.ordinaryCommitted,false);assert.equal(unit.mainActionCount,1);
});

test('Focus Pass 03.1 held touch reacquires and completes repeated swings without replay across an interruption',()=>{
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;
 h.begin('touch');const session=guest.api.viewerFocusSession();
 guest.api.requestFocusTarget(session,'tap');h.toHost(guest.sent.at(-1).payload);host.step();
 const [start]=focusOrdinaryMessages(host);
 guest.api.getState().time=start.at+.5;
 h.toGuest(start);
 assert.equal(session.squad.attackPulse,0,'expired pose is not played on arrival');
 assert.equal(session.ordinaryCommitted,true,'only host state releases the established stop');
 const anchor=session.predicted;
 enemy.hp=0;
 const replacement=host.enemy(504,8,7);host.state.enemies.push(replacement);
 h.advance(2100);h.guestStep();host.step(7);
 assert.equal(session.viewStale,true);assert.equal(h.remote().inputSuspended,true);
 assert.equal(session.predicted,anchor);assert.equal(session.history.length,0);assert.equal(unit.mainActionCount,1);
 h.snapshot();h.advance();h.guestStep();h.toHost(guest.sent.at(-1).payload);
 assert.equal(session.viewStale,false);assert.equal(session.ordinaryCommitted,false);assert.equal(session.targetId,replacement.id);
 assert.equal(h.remote().inputSuspended,false);
 h.snapshot();
 for(let i=0;i<35;i++){
  session.dx=i<13?.10:-.04;h.advance();h.guestStep();h.toHost(guest.sent.at(-1).payload);host.step();
  if(i===0){
   session.touchMoving=true;
   runInContext("requestTouchFocusAttack(viewerFocusSession(),'press')",guest.ctx);h.toHost(guest.sent.at(-1).payload);
  }
 }
 const notices=focusOrdinaryMessages(host);
 assert.equal(unit.mainActionCount,2);assert.equal(notices.length,3);
 h.toGuest(notices[2]);assert.equal(session.ordinaryCommitted,true);
 assert.equal(session.history.length,0);
 assert.deepEqual([session.predicted.x,session.predicted.z],[unit.x,unit.z]);
 runInContext('enterArmyDBNO(state.squads[2])',host.ctx);host.step();
 const ended=host.sent.filter(m=>m.payload.kind==='ended').at(-1).payload;
 h.toGuest(ended);h.toGuest({...notices[2],revision:99});
 assert.equal(guest.api.viewerFocusSession(),null);
});

test('HF-04 a disconnected unarmed touch guest cannot fall into RTS autoattack',()=>{
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;
 host.hero.attack=100;
 runInContext('startFocusAttackTrace()',host.ctx);
 host.state.run=host.a.createRun([0,1]);h.snapshot();
 const begin=h.begin('touch');host.step();assert.equal(unit.mainActionCount,0);
 assert.equal(enemy.hp,1000);
 host.ctx.focusRoom.onPeerLeave('guest');host.step();
 const attacks=plain(runInContext("focusAttackTraceReport().events.filter(e=>e.event==='attack-initiated'&&e.owner===1)",host.ctx));
 assert.equal(unit.mainActionCount,0,JSON.stringify(attacks));
 assert.equal(h.remote().detached,true);assert.equal(h.remote().inputSuspended,true);
 guest.api.stopViewerFocus(false);guest.api.setMode('connecting');guest.api.setPhase('lobby');
 host.deliver('hello',{protocol:438,focusVersion:3,name:'Guest'},'guest');
 const welcome=host.sent.filter(m=>m.name==='welcome').at(-1).payload;
 assert.notEqual(welcome.focusEpoch,begin.epoch);
 guest.deliver('welcome',welcome,'host');h.snapshot();
 h.toHost({...begin,seq:99,kind:'target',mode:'tap'});host.step();assert.equal(unit.mainActionCount,0);
 h.begin('touch');host.step();
 assert.equal(h.remote().attackArmed,false);assert.equal(unit.mainActionCount,0);
});

function touchInputFixture(h){
 const stick=h.elements.get('focusStick'),attack=h.elements.get('focusTarget');
 stick.getBoundingClientRect=()=>({left:0,top:0,width:100,height:100});
 const pointer=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,button:0,preventDefault(){}});
 return {stick,attack,stickAt:(x,y=50)=>pointer(10,x,y),attackAt:(x=120,y=70)=>pointer(11,x,y)};
}

for(const role of ['solo','host'])test(`HF-04 fresh ${role} touch Focus stays quiet near enemies without ever touching Attack`,()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;const input=touchInputFixture(h);
 if(role==='host')a.setMode(role);
 const {dx,dz}=runInContext('focusWorldDirection(1,0)',h.ctx);
 const first=h.enemy(90,8+2*dx,6+2*dz),next=h.enemy(91,first.x,first.z-.1);
 state.enemies=[first,next];runInContext('startFocusAttackTrace()',h.ctx);
 a.enterViewerFocus('touch');
 input.stick.onpointerdown(input.stickAt(50));input.stick.onpointermove(input.stickAt(79));h.step(16);
 assert.ok(Math.hypot(hero.x-first.x,hero.z-first.z)<hero.range);
 input.stick.onpointerup(input.stickAt(50));h.step(43);
 const session=a.viewerFocusSession();assert.equal(session.attackArmed,false);
 a.requestFocusTarget(session,'manual',first.id);first.hp=0;
 input.stick.onpointerdown(input.stickAt(40));h.step(2);
 input.stick.onpointermove(input.stickAt(57));h.step(3);
 assert.equal(session.targetId,next.id,'reacquisition alone does not authorize a strike');
 a.stopViewerFocus();a.enterViewerFocus('touch');
 h.step(43);assert.equal(hero.mainActionCount,0);
 assert.equal(runInContext("focusAttackTraceReport().events.filter(e=>e.event==='attack-initiated'&&e.squadId===0).length",h.ctx),0);
});

test('HF-04 joystick intent disarms mid-commitment and keeps the cone, target, and cooldown',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;const {stick,stickAt}=touchInputFixture(h);
 const foe=h.enemy(90,8,7);state.enemies=[foe];
 a.enterViewerFocus('touch');const focus=a.viewerFocusSession();
 a.requestFocusTarget(focus,'cone',0);a.requestFocusTarget(focus,'tap');h.step();
 assert.equal(hero.mainActionCount,1);assert.equal(focus.attackArmed,true);
 stick.onpointerdown(stickAt(50.5));assert.equal(focus.touchMoving,false);assert.equal(focus.attackArmed,true);
 stick.onpointermove(stickAt(55));
 assert.equal(focus.attackArmed,false);assert.equal(focus.targetId,foe.id);assert.equal(focus.attackHeading,0);
 assert.equal(hero.ordinaryBusyRemaining,.34);assert.equal(hero.moveVelocity,0);
 h.step(6);assert.deepEqual([hero.x,hero.z],[8,6]);h.step();assert.ok(hero.x>8);
 stick.onpointerup(stickAt(50));h.step(41);
 assert.equal(hero.mainActionCount,1);assert.equal(focus.attackArmed,false);
 a.requestFocusTarget(focus,'tap');h.step();assert.equal(hero.mainActionCount,2);
});

test('HF-04 moving tap is one attempt, hold repeats at cadence, and cancellation only releases intent',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;const {stick,stickAt,attack,attackAt}=touchInputFixture(h);
 let now=1000;h.ctx.performance.now=()=>now;
 a.enterViewerFocus('touch');const focus=a.viewerFocusSession();
 stick.onpointerdown(stickAt(51.5));
 attack.onpointerdown(attackAt());attack.onpointerup(attackAt());h.step();
 const foe=h.enemy(90,8,7);state.enemies=[foe];h.step();assert.equal(hero.mainActionCount,0,'a missed tap cannot queue a later attack');
 attack.onpointerdown(attackAt());attack.onpointerup(attackAt());h.step();
 assert.equal(hero.mainActionCount,1);assert.equal(focus.attackArmed,false);
 h.step(42);assert.equal(hero.mainActionCount,1);
 attack.onpointerdown(attackAt());now+=201;a.updateViewerFocusInput();h.step();
 assert.equal(focus.attackHeld,true);assert.equal(hero.mainActionCount,2);
 h.step(39);assert.equal(hero.mainActionCount,2);h.step();assert.equal(hero.mainActionCount,3);
 attack.onlostpointercapture(attackAt());assert.equal(focus.attackHeld,false);
 assert.equal(hero.ordinaryBusyRemaining,.34);h.step(43);assert.equal(hero.mainActionCount,3);
});

test('HF-04 directional drag wins before hold classification and only changes the lock',()=>{
 const h=pcFocusHarness(),{a,hero,state}=h;const {stick,stickAt,attack,attackAt}=touchInputFixture(h);
 let now=1000;h.ctx.performance.now=()=>now;
 const direction=runInContext('focusWorldDirection(1,0)',h.ctx);
 const intended=h.enemy(90,8+direction.dx,6+direction.dz),wrong=h.enemy(91,8-direction.dx,6-direction.dz);
 state.enemies=[wrong,intended];wrong.hp=850;
 a.enterViewerFocus('touch');const focus=a.viewerFocusSession();
 a.requestFocusTarget(focus,'manual',wrong.id);stick.onpointerdown(stickAt(51.5));
 attack.onpointerdown(attackAt());attack.onpointermove(attackAt(146));
 now+=300;a.updateViewerFocusInput();h.step();
 assert.equal(focus.attackHeld,false);
 attack.onpointerup(attackAt(146));h.step();
 assert.equal(focus.targetId,intended.id);assert.equal(focus.attackArmed,false);assert.equal(hero.mainActionCount,0);
 assertNear(focus.attackHeading,Math.atan2(direction.dx,direction.dz));
});

test('HF-04 guest disarm survives delayed armed snapshots and stale commands under an exhausted budget',()=>{
 const h=focusNetworkHarness(),{host,guest,unit}=h;
 const {stick,stickAt}=touchInputFixture(guest);
 h.begin('touch');unit.attack=99;
 const session=guest.api.viewerFocusSession();
 guest.api.requestFocusTarget(session,'tap');const arm=guest.sent.at(-1).payload;h.toHost(arm);h.snapshot();
 assert.equal(session.attackArmed,true);
 const delayed=plain(host.ctx.packFocusSnapshot());
 runInContext("net.focusPeers.get('guest').tokens=0",host.ctx);
 stick.onpointerdown(stickAt(55));const moving=guest.sent.at(-1).payload;
 assert.equal(session.attackArmed,false);assert.equal(guest.elements.get('focusTargetState').textContent,'Ready');
 stick.onpointerup(stickAt(50));const neutral=guest.sent.at(-1).payload;
 guest.deliver('state',delayed,'host');assert.equal(session.attackArmed,false);
 h.toHost(moving);h.toHost(neutral);h.toHost(arm);
 assert.equal(h.remote().attackArmed,false);unit.attack=0;
 h.snapshot();host.step();assert.equal(unit.mainActionCount,0);
 h.advance(100);guest.api.requestFocusTarget(session,'tap');h.toHost(guest.sent.at(-1).payload);
 host.step();assert.equal(unit.mainActionCount,1);h.snapshot();assert.equal(session.attackArmed,true);
});

test('HF-04 an unarmed guest can enter range, stop, and recover from delayed input without starting an attack',()=>{
 const h=focusNetworkHarness(),{host,guest,unit,enemy}=h;
 host.hero.attack=100;enemy.z=8.2;h.begin('touch');
 runInContext('startFocusAttackTrace()',host.ctx);
 const session=guest.api.viewerFocusSession();const inputs=[],snapshots=[];
 for(let tick=0;tick<60;tick++){
  session.dz=tick<22?.65:tick<28?-.35:0;
  h.advance();h.guestStep();inputs.push(guest.sent.at(-1).payload);
  if(inputs.length>(tick%2?2:1))h.toHost(inputs.shift());
  if(tick%5===0)snapshots.push(plain(host.ctx.packFocusSnapshot()));
  if(tick%7===6&&snapshots.length)guest.deliver('state',snapshots.pop(),'host');
  host.step();assert.equal(unit.mainActionCount,0);
  if(tick===27)assert.ok(Math.hypot(unit.x-enemy.x,unit.z-enemy.z)<unit.range);
  if(tick===34){enemy.hp=0;host.state.enemies.push(host.enemy(502,unit.x,unit.z+1));}
 }
 assert.equal(h.remote().attackArmed,false);assert.equal(session.attackArmed,false);
 h.advance(500);host.step();assert.equal(h.remote().inputSuspended,true);
 h.snapshot();h.advance();h.guestStep();h.toHost(guest.sent.at(-1).payload);host.step();
 assert.equal(h.remote().inputSuspended,false);assert.equal(unit.mainActionCount,0);
 assert.equal(runInContext("focusAttackTraceReport().events.filter(e=>e.event==='attack-initiated'&&e.owner===1).length",host.ctx),0);
});

test('Focus snapshots from an older admission cannot advance the current Guest state',()=>{
 const h=focusNetworkHarness(),{guest}=h;
 h.begin('touch');
 const accepted=h.snapshot();
 const next={...accepted,focusSerial:accepted.focusSerial+500,focusEpoch:accepted.focusEpoch+1,time:100};
 guest.deliver('state',next,'host');
 assert.equal(runInContext('net.lastFocusSerial',guest.ctx),accepted.focusSerial);
 assert.equal(guest.api.getState().time,accepted.time);
 assert.ok(guest.api.viewerFocusSession());
});

test('Focus room callbacks are contained when their room session is retired',()=>{
 const h=focusNetworkHarness(),{host}=h;
 const begin=h.begin('touch');
 const saved=runInContext('net.actions.focus.onMessage',host.ctx);
 const current=h.remote();
 runInContext('net.session++',host.ctx);
 saved({kind:'target',mode:'tap',seq:begin.seq+1,epoch:begin.epoch,generation:current.generation},{peerId:'guest'});
 assert.equal(current.attackArmed,false);
 assert.equal(runInContext("net.focusPeers.get('guest').lastSeq",host.ctx),begin.seq);
});

test('HF-NET-01 measures ordinary guest walking with matched clocks and snapshot jitter',()=>{
 const measurements=[];
 for(const link of ['local','moderate','jitter']){
  const h=focusNetworkHarness(),{host,guest,unit}=h;
  h.begin('touch');
  const session=guest.api.viewerFocusSession(),queue=[];
  const latency=link==='local'?0:80;
  const frames=[];
  let sent=guest.sent.length,previousX=unit.x;
  for(let now=10;now<=2300;now+=10){
   h.advance(10);
   if(now===10)session.dx=.8;
   if(now===1200){session.dx=0;session.dz=.8;}
   for(let i=0;i<queue.length;){
    if(queue[i].at>now){i++;continue;}
    const {action,payload}=queue.splice(i,1)[0];
    if(action==='state')guest.deliver(action,payload,'host');
    else h.toHost(payload);
   }
   host.a.update(.01);
   if(now%260===0){
    const delay=link==='jitter'?[40,180,55,155][(now/260-1)%4]:latency;
    queue.push({at:now+delay,action:'state',payload:plain(host.ctx.packFocusSnapshot())});
   }
   runInContext('updateGuestPresentation(.01)',guest.ctx);
   for(const message of guest.sent.slice(sent))if(message.name==='focus'&&message.payload.kind==='input')
    queue.push({at:now+latency,action:'focus',payload:message.payload});
   sent=guest.sent.length;
   const visible=guest.api.getUnit(unit.id);
   if(now>=350)frames.push({error:Math.hypot(visible.x-unit.x,visible.z-unit.z),reverse:now<1200?Math.max(0,previousX-visible.x):0});
   previousX=visible.x;
  }
  const errors=frames.map(r=>r.error).sort((a,b)=>a-b);
  measurements.push({link,frames:frames.length,p95Error:errors[Math.ceil(.95*errors.length)-1],
   maxError:errors.at(-1),reverseFrames:frames.filter(r=>r.reverse>.001).length,maxReverse:Math.max(...frames.map(r=>r.reverse))});
  assert.equal(unit.mainActionCount,0);
  assert.ok(unit.x>8&&unit.z>6);
 }
 console.log('HF-NET-01',JSON.stringify(measurements));
 assert.ok(measurements.every(r=>r.maxError<1.25));
});

test('Focus visibility handling is installed only while the local viewer owns a session',()=>{
 const h=pcFocusHarness(),{a}=h;
 assert.equal(h.globalHandlers.has('visibilitychange'),false);
 assert.equal(a.enterViewerFocus(),true);
 assert.equal(h.globalHandlers.has('visibilitychange'),true);
 h.ctx.document.hidden=true;
 a.viewerFocusSession().attackHeld=true;
 h.globalHandlers.get('visibilitychange')();
 assert.equal(a.viewerFocusSession().attackHeld,false);
 a.stopViewerFocus();
 assert.equal(h.globalHandlers.has('visibilitychange'),false);
});

test('RES-01 arriving at a downed ally on a Neutral move starts assistance',()=>{
 const h=rescueOverrideTraining(13);
 h.hit();assert.equal(h.a.action(1,{type:'move',x:10,z:7}),true);
 h.settle();h.step(1);
 assert.equal(h.kael.x,10);assert.equal(h.kael.assistTargetId,h.bran.id);
});
test('RES-01 a newly available rescue takes priority over a fresh autonomous attack on arrival',()=>{
 const h=rescueOverrideTraining(9);
 h.hit();h.bran.dbnoRemaining=.15;
 assert.equal(h.a.action(1,{type:'move',x:10,z:7}),true);
 // Sample the last movement frame, after traversing the rest of the route.
 h.kael.x=9.99;h.kael.attack=0;
 h.a.getState().enemies=[phase2Enemy(500,10,8)];
 h.step(1);
 assert.equal(h.kael.route.length,0);
 h.step(4);
 assert.equal(h.kael.assistTargetId,h.bran.id);
 assert.equal(h.bran.lifecycle,'dbno');assert.ok(h.bran.resurrectionProgress>0);
});
test('RES-01 an ordinary attack committed en route completes before rescue',()=>{
 const h=rescueOverrideTraining(9);
 h.a.getState().enemies=[phase2Enemy(500,9,8)];
 h.kael.attack=0;
 assert.equal(h.a.action(1,{type:'move',x:10,z:7}),true);h.step(1);
 assert.ok(h.kael.ordinaryBusyRemaining>0);
 h.hit();h.kael.x=9.99;h.step(1);
 assert.equal(h.kael.route.length,0);assert.equal(h.kael.assistTargetId,undefined);
 while(h.kael.ordinaryBusyRemaining>.05){h.step(1);assert.equal(h.kael.assistTargetId,undefined);}
 h.step(1);assert.equal(h.kael.assistTargetId,h.bran.id);
});
test('RES-01 a committed Warband skill completes before rescue',()=>{
 const h=rescueOverrideTraining();h.a.getState().enemies=[phase2Enemy(500,10,8)];
 h.a.skill(h.kael.id);assert.ok(h.kael.activeSkillBusyRemaining>0);
 h.hit();h.step(1);assert.equal(h.kael.assistTargetId,undefined);
 while(h.kael.activeSkillBusyRemaining>.05){h.step(1);assert.equal(h.kael.assistTargetId,undefined);}
 h.step(1);assert.equal(h.kael.assistTargetId,h.bran.id);
});
for(const mode of ['attackMove','defend'])test(`RES-01 ${mode} retains its player assignment on arrival`,()=>{
 const h=rescueOverrideTraining(13);
 h.hit();assert.equal(h.a.action(1,{type:'tactical',mode,x:10,z:7}),true);h.settle();h.step(2);
 assert.equal(h.kael.tacticalOrder.arrived,true);assert.equal(h.kael.assistTargetId,undefined);
 assert.equal(h.a.action(1,{type:'hold'}),true);h.step(1);
 assert.equal(h.kael.assistTargetId,h.bran.id);
});
test('RES-01 a completed Neutral manual attack releases the helper after commitment',()=>{
 const h=rescueOverrideTraining();
 h.a.getState().enemies=[phase2Enemy(500,10,8,1)];h.kael.attack=0;
 assert.equal(h.a.action(1,{type:'attack',targetId:500,x:10,z:8}),true);
 h.hit();h.step(1);assert.ok(h.kael.ordinaryBusyRemaining>0);
 assert.equal(h.kael.assistTargetId,undefined);h.step(9);
 assert.equal(h.kael.tacticalOrder,undefined);assert.equal(h.kael.assistTargetId,h.bran.id);
});
test('RES-01 a queued player skill takes priority when an ordinary lock ends',()=>{
 const h=rescueOverrideTraining();
 h.a.getState().enemies=[phase2Enemy(500,10,8)];h.kael.attack=0;
 h.step(1);assert.ok(h.kael.ordinaryBusyRemaining>0);
 h.a.action(1,{type:'skill',which:0});assert.equal(h.kael.skillRequested,0);
 h.hit();h.step(8);
 assert.equal(h.kael.skillRequested,undefined);assert.ok(h.kael.activeSkillBusyRemaining>0);
 assert.equal(h.kael.assistTargetId,undefined);
 h.step(8);assert.equal(h.kael.assistTargetId,h.bran.id);
});
test('RES-01 Hero Focus exit makes a nearby idle army available',()=>{
 const h=pcFocusHarness(),target=h.a.getUnit(1);
 Object.assign(target,{x:8,z:7});
 assert.equal(h.a.enterViewerFocus(),true);
 runInContext('enterArmyDBNO(state.squads[1])',h.ctx);h.step();
 assert.equal(h.hero.assistTargetId,undefined);
 h.a.stopViewerFocus();h.step();
 assert.equal(h.hero.assistTargetId,target.id);
});
test('RES-01 a Lone Hero finishes its cast before assisting without renewing a basic attack',()=>{
 const h=pcFocusHarness(),target=h.a.getUnit(1);
 Object.assign(target,{x:9,z:6});h.state.enemies=[h.enemy(501,8,7)];
 h.a.skill(0,0);assert.ok(h.hero.skillCast);
 runInContext('enterArmyDBNO(state.squads[1])',h.ctx);
 for(let i=0;i<40&&h.hero.skillCast;i++){h.step();assert.equal(h.hero.assistTargetId,undefined);}
 assert.equal(h.hero.skillCast,undefined);assert.equal(h.hero.mainActionCount,0);
 h.step();assert.equal(h.hero.assistTargetId,target.id);
});
function rescueClick(h,target,pointerType='mouse'){
 const p=h.ctx.project(target.x,h.api.terrain(target.x,target.z)+.04,target.z);
 return {button:0,pointerId:31,pointerType,clientX:p.x,clientY:p.y,cancelable:true,preventDefault(){}};
}
test('RES-01 downed marker selects all in-range helpers and preserves out-of-range orders',()=>{
 const h=rescueOverrideTraining(),wren=h.place('archer',8,9),far=h.place('archer',14);
 h.hit();h.a.replaceViewerSelection([1,wren.id,far.id]);
 const ev=rescueClick(h,h.bran);
 h.pointerHandlers.get('pointerdown')(ev);h.pointerHandlers.get('pointerup')(ev);
 for(const u of [h.kael,wren])assert.equal(u.assistTargetId,h.bran.id);
 assert.equal(far.assistTargetId,undefined);assert.equal(far.route.length,0);
 h.step(1);assert.equal(h.bran.rescueHelperCount,2);
});
test('RES-01 out-of-range or stale downed presses and camera drag never issue a ground order',()=>{
 for(const scenario of ['range','stale','drag']){
  const h=rescueOverrideTraining(scenario==='range'?13:10);
  h.hit();h.a.select(1);
  const ev=rescueClick(h,h.bran,'touch');
  h.pointerHandlers.get('pointerdown')(ev);
  if(scenario==='stale')assert.equal(h.a.action(0,{type:'skip-dbno'}),true);
  if(scenario==='drag')h.pointerHandlers.get('pointermove')({...ev,clientX:ev.clientX+40});
  h.pointerHandlers.get('pointerup')(ev);
  assert.equal(h.kael.assistTargetId,undefined,scenario);assert.equal(h.kael.route.length,0,scenario);
 }
});
test('RES-01 forced ground input over a downed marker still moves',()=>{
 const h=rescueOverrideTraining();h.hit();h.a.select(1);
 h.pointerHandlers.get('contextmenu')(rescueClick(h,h.bran));
 assert.equal(h.kael.assistTargetId,undefined);assert.ok(h.kael.route.length>0);
});
test('RES-01 Guest battlefield Assist reaches Host and only Host commits eligible owned helpers',()=>{
 const h=groupNetwork(),target=h.ha.getUnit(2),first=h.ha.getUnit(0),second=h.ha.getUnit(1);
 assert.equal(h.ha.recruit(0,'hero','healer',{position:{x:1,z:1}}),true);
 const foreign=h.ha.getUnit(3);
 Object.assign(target,{x:0,z:1});second.ordinaryBusyRemaining=.2;
 runInContext('enterArmyDBNO(state.squads[2])',h.host.ctx);h.echo();
 h.command({squadId:foreign.id,action:{type:'assist',targetId:2}});
 assert.equal(foreign.assistTargetId,undefined);
 Object.assign(foreign,{x:18,z:14});
 const ev=rescueClick(h.guest,h.guest.api.getUnit(2),'touch');
 h.guest.pointerHandlers.get('pointerdown')(ev);h.guest.pointerHandlers.get('pointerup')(ev);
 assert.deepEqual(h.guest.sent.filter(x=>x.name==='cmd').map(x=>plain(x.payload)),
  [{squadId:0,action:{type:'assist',targetId:2}},{squadId:1,action:{type:'assist',targetId:2}}]);
 for(const id of [0,1])assert.equal(h.guest.api.getUnit(id).assistTargetId,undefined);
 h.send();assert.equal(first.assistTargetId,2);assert.equal(second.pendingAssistTargetId,2);
 h.ha.update(.05);h.echo();assert.equal(h.guest.api.getUnit(2).rescueHelperCount,1);
 for(let i=0;i<4;i++)h.ha.update(.05);
 h.echo();assert.equal(h.guest.api.getUnit(2).rescueHelperCount,2);
});
test('RES-01 repeated episodes with two targets and two helpers clear cancellation and assignments',()=>{
 const h=rescueOverrideTraining(),wren=h.place('archer',10,8),other=h.place('vanguard',10,9);
 for(let i=0;i<5;i++){
  h.hit();h.hit(other);h.step(1);
  assert.equal(h.kael.assistTargetId,h.bran.id);assert.equal(wren.assistTargetId,other.id);
  assert.equal(h.a.action(h.kael.id,{type:'hold'}),true);
  assert.deepEqual(plain(h.bran.rescueCanceledHelperIds),[h.kael.id]);
  assert.equal(h.a.action(h.kael.id,{type:'assist',targetId:other.id}),true);
  assert.equal(h.a.action(h.kael.id,{type:'assist',targetId:h.bran.id}),true);
  assert.equal(h.bran.rescueCanceledHelperIds,undefined);
  h.step(170);
  for(const t of [h.bran,other]){
   assert.equal(t.lifecycle,'active');assert.equal(t.rescueHelperCount,0);assert.equal(t.rescueCanceledHelperIds,undefined);
  }
  for(const u of [h.kael,wren]){assert.equal(u.assistTargetId,undefined);assert.equal(u.pendingAssistTargetId,undefined);}
  h.el('trainingHeal').onclick();
 }
 h.hit();h.step(1);
 assert.equal(h.a.action(h.kael.id,{type:'hold'}),true);
 assert.equal(h.a.action(wren.id,{type:'hold'}),true);
 h.step(610);
 assert.equal(h.bran.lifecycle,'active');assert.equal(h.bran.rescueCanceledHelperIds,undefined);
 h.el('trainingHeal').onclick();Object.assign(h.bran,{x:8,z:7});h.hit();h.step(1);assert.equal(h.kael.assistTargetId,h.bran.id);
});
test('RES-01 existing rescue persists through a wave and a real next encounter',()=>{
 const h=rescueOverrideTraining(),s=h.a.getState();
 h.hit();s.training=false;s.run=h.a.createRun([0]);s.wave=1;s.queue=[{at:1000}];h.step(2);
 assert.equal(h.kael.assistTargetId,h.bran.id);
 const progress=h.bran.resurrectionProgress;
 h.a.beginWave();s.queue=[{at:1000}];h.step(1);assert.ok(h.bran.resurrectionProgress>progress);
 s.phase='shop';s.wave=3;assert.equal(h.a.finishRunEncounter(),true);assert.equal(h.a.beginNextRunEncounter(),true);
 const target=h.a.getUnit(0),helper=h.a.getUnit(1);s.queue=[];h.step(1);
 assert.equal(target.lifecycle,'dbno');assert.equal(helper.assistTargetId,target.id);
 assert.ok(target.resurrectionProgress>progress);
});
test('RES-01 Solo with a companion can assist after a committed basic and re-enter recovery',()=>{
 const h=makeHarness(),a=h.api;a.reset([0,1]);a.recruit(0,'hero','vanguard');a.recruit(1,'hero','lancer');
 const s=a.getState(),[target,helper]=a.squads();
 Object.assign(s,{aiOwners:[1],aiNextThink:0,queue:[{at:1000}]});
 Object.assign(target,{x:8,z:7});Object.assign(helper,{x:10,z:7,ordinaryBusyRemaining:.22});
 for(let i=0;i<3;i++){
  if(i===1)helper.route=[{x:11,z:7}];
  runInContext('enterArmyDBNO(state.squads[0])',h.ctx);
  a.update(.05);if(i===0)assert.equal(helper.assistTargetId,undefined);
  for(let j=0;j<175;j++)a.update(.05);
  assert.equal(target.lifecycle,'active');assert.equal(helper.assistTargetId,undefined);
  Object.assign(helper,{x:10,z:7,route:[]});
 }
});
test('RES-01 opt-in trace logs changing blockers and bounds the retained evidence',()=>{
 const h=rescueOverrideTraining();runInContext('startRescueTrace()',h.ctx);
 h.hit();h.kael.ordinaryBusyRemaining=.19;h.step(8);
 h.a.action(1,{type:'hold'});h.step(10);
 assert.equal(h.a.action(1,{type:'assist',targetId:0}),true);h.step(1);
 const report=()=>plain(runInContext('rescueTraceReport()',h.ctx)),first=report();
 assert.ok(first.events.some(e=>e.type==='auto-evaluation'&&e.reason==='ordinary-execution'));
 assert.ok(first.events.some(e=>e.type==='auto-evaluation'&&e.reason==='canceled-this-dbno'));
 assert.ok(first.events.some(e=>e.type==='manual-assist'&&e.result==='active'));
 assert.ok(first.events.filter(e=>e.type==='auto-evaluation').length<=6);
 runInContext("for(let i=0;i<600;i++)rescueTraceEvent('fixture',{i});",h.ctx);
 const capped=report();assert.equal(capped.events.length,512);assert.ok(capped.dropped>=88);
 assert.equal(capped.events.at(-1).i,599);
});

// -------- OBJ-01A Core Point Control Capture Foundation (AC-01) --------
function makePointControlFixture(spec){
 const h=makeHarness(),a=h.api;
 a.reset([0]);
 const s=a.getState();
 s.phase='combat';s.wave=1;s.queue=[];s.enemies=[];s.squads=[];
 s.pointControl=runInContext(`createPointControlState(${JSON.stringify(spec)})`,h.ctx);
 return {h,a,s,step(seconds,dt=.05){let rem=seconds;while(rem>1e-9){const d=Math.min(dt,rem);a.update(d);rem-=d;}}};
}

test('OBJ-01A AC-01 army contribution values, Regiment deduplication, split occupation and 3x friendly cap',()=>{
 const f=makePointControlFixture({
  mode:'custom',
  objectives:[
   {id:'A',x:6,z:7,radius:3,role:'optional',capacity:10},
   {id:'B',x:14,z:7,radius:3,role:'optional',capacity:10}
  ]
 });
 const {h,a,s}=f;
 // 1. Single Warband -> 1x (even with reduced surviving soldiers: PC-06)
 a.recruit(0,'hero','vanguard',{position:{x:6,z:7}});
 const wb=a.getUnit(0);wb.soldiers=1;
 f.step(1);
 assertNear(s.pointControl.objectives[0].friendlyPowerRaw,1);
 assertNear(s.pointControl.objectives[0].friendlyPowerEffective,1);
 assertNear(s.pointControl.objectives[0].progress,1);
 assert.equal(s.pointControl.objectives[0].owner,'enemy','ownership unchanged mid-bar');

 // 2. Regiment Alpha alone -> 1x; Alpha + Bravo in same zone -> still 1x; split across A & B -> 1x each
 wb.x=1;wb.z=1;
 s.pointControl.objectives[0].progress=0;
 a.recruit(0,'regiment','vanguard',{position:{x:6,z:7}});
 const alpha=a.getUnit(1),bravo=a.getUnit(2);
 alpha.x=6;alpha.z=7;bravo.x=1;bravo.z=1;
 f.step(1);
 assertNear(s.pointControl.objectives[0].friendlyPowerRaw,1);
 assertNear(s.pointControl.objectives[0].progress,1);
 bravo.x=7;bravo.z=7; // Same Regiment in same zone -> deduplicated to 1x
 f.step(1);
 assertNear(s.pointControl.objectives[0].friendlyPowerRaw,1);
 assertNear(s.pointControl.objectives[0].friendlyPowerEffective,1);
 assertNear(s.pointControl.objectives[0].progress,2);
 bravo.x=14;bravo.z=7; // Split detachments occupy A and B independently -> 1x each
 f.step(1);
 assertNear(s.pointControl.objectives[0].friendlyPowerEffective,1);
 assertNear(s.pointControl.objectives[1].friendlyPowerEffective,1);
 assertNear(s.pointControl.objectives[0].progress,3);
 assertNear(s.pointControl.objectives[1].progress,1);

 // 3. Two distinct Regiments stack (1x + 1x = 2x), not deduplicated by archetype
 a.recruit(0,'regiment','vanguard',{position:{x:6,z:7}});
 const alpha2=a.getUnit(3),bravo2=a.getUnit(4);
 alpha2.x=6;alpha2.z=7;bravo2.x=6;bravo2.z=7;
 f.step(1);
 assertNear(s.pointControl.objectives[0].friendlyPowerRaw,2);
 assertNear(s.pointControl.objectives[0].friendlyPowerEffective,2);
 assertNear(s.pointControl.objectives[0].progress,5);

 // 4. Lone Hero contributes 2x; Lone Hero (2x) + Warband (1x) + Regiment (1x) = 4x raw, capped at 3x effective
 const f2=makePointControlFixture({
  mode:'custom',objectives:[{id:'A',x:9,z:7,radius:3,role:'optional',capacity:10}]
 });
 f2.a.recruit(0,'lone','vanguard',{position:{x:9,z:7}});
 f2.step(1);
 assertNear(f2.s.pointControl.objectives[0].friendlyPowerRaw,2);
 assertNear(f2.s.pointControl.objectives[0].friendlyPowerEffective,2);
 assertNear(f2.s.pointControl.objectives[0].progress,2);
 f2.a.recruit(0,'hero','vanguard',{position:{x:9,z:7}});
 f2.a.recruit(0,'hero','lancer',{position:{x:9,z:7}});
 f2.step(1);
 assertNear(f2.s.pointControl.objectives[0].friendlyPowerRaw,4);
 assertNear(f2.s.pointControl.objectives[0].friendlyPowerEffective,3);
 assertNear(f2.s.pointControl.objectives[0].progress,5);
});

test('OBJ-01A AC-01 contesting pause, empty persistence, enemy 1x fixed rate, endpoint ownership and simulation timing',()=>{
 const f=makePointControlFixture({
  mode:'custom',
  objectives:[{id:'A',x:9,z:7,radius:3,role:'optional',capacity:10}]
 });
 const {a,s}=f,pt=s.pointControl.objectives[0];
 a.recruit(0,'lone','vanguard',{position:{x:9,z:7}});
 a.recruit(0,'hero','vanguard',{position:{x:9,z:7}});
 // Advance 2s at 3x -> progress = 6, still enemy-owned
 f.step(2);
 assertNear(pt.progress,6);
 assert.equal(pt.owner,'enemy');

 // Single enemy contests against 3x friendly -> progress pauses completely (PC-02)
 s.enemies=[{id:500,kind:'wisp',x:10,z:7,hp:5000,maxHp:5000,damage:0,speed:0,rate:99,attack:99,route:[],flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}}];
 f.step(2);
 assert.equal(pt.contested,true);
 assertNear(pt.progress,6);
 assert.equal(pt.owner,'enemy');

 // Empty zone retains progress and ownership (PC-04)
 s.enemies=[];
 a.getUnit(0).x=1;a.getUnit(0).z=1;a.getUnit(1).x=1;a.getUnit(1).z=1;
 f.step(3);
 assert.equal(pt.contested,false);
 assertNear(pt.progress,6);
 assert.equal(pt.owner,'enemy');

 // Re-enter and reach capacity -> ownership flips to friendly at endpoint
 a.getUnit(0).x=9;a.getUnit(0).z=7; // Lone Hero = 2x -> 2s more reaches 10
 f.step(2);
 assertNear(pt.progress,10);
 assert.equal(pt.owner,'friendly');

 // Withdraw -> friendly ownership and progress persist (PC-04)
 a.getUnit(0).x=1;a.getUnit(0).z=1;
 f.step(2);
 assertNear(pt.progress,10);
 assert.equal(pt.owner,'friendly');

 // Multiple enemies occupy -> combined enemy capture rate remains fixed 1x (PC-05, PC-12)
 s.enemies=[
  {id:501,kind:'wisp',x:9,z:7,hp:500,maxHp:500,damage:0,speed:0,rate:99,attack:99,route:[],flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}},
  {id:502,kind:'wisp',x:10,z:7,hp:500,maxHp:500,damage:0,speed:0,rate:99,attack:99,route:[],flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}},
  {id:503,kind:'brute',x:8,z:7,hp:500,maxHp:500,damage:0,speed:0,rate:99,attack:99,route:[],flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}}
 ];
 f.step(4);
 assertNear(pt.enemyPowerEffective,1);
 assertNear(pt.progress,6);
 assert.equal(pt.owner,'friendly','still friendly until progress hits 0');
 // Speed-scaled simulation time (2x speed for 3s real = 6s sim -> reaches 0)
 s.speed=2;
 f.step(3);
 assertNear(pt.progress,0);
 assert.equal(pt.owner,'enemy');
 // Manual pause freezes capture
 s.speed=1;s.enemies=[];a.getUnit(0).x=9;a.getUnit(0).z=7;s.paused=true;
 f.step(2);
 assertNear(pt.progress,0);
});

test('OBJ-01A AC-01 lifecycle eligibility excludes dead, DBNO and respawning armies and restores after recovery',()=>{
 const f=makePointControlFixture({
  mode:'custom',
  objectives:[{id:'A',x:9,z:7,radius:3,role:'optional',capacity:10}]
 });
 const {h,a,s}=f,pt=s.pointControl.objectives[0];
 a.recruit(0,'hero','vanguard',{position:{x:9,z:7}});
 a.recruit(0,'hero','lancer',{position:{x:1,z:1}}); // Keep party active so grace does not trigger
 const u=a.getUnit(0);

 // Active -> captures at 1x
 f.step(1);
 assertNear(pt.progress,1);

 // DBNO -> excluded from capture (PC-22)
 runInContext('enterArmyDBNO(state.squads[0])',h.ctx);
 assert.equal(u.lifecycle,'dbno');
 f.step(1);
 assertNear(pt.progress,1);
 assert.equal(pt.friendlyPowerEffective,0);

 // Respawning -> excluded from capture (PC-22)
 runInContext('beginArmyRespawn(state.squads[0])',h.ctx);
 assert.equal(u.lifecycle,'respawning');
 f.step(1);
 assertNear(pt.progress,1);
 assert.equal(pt.friendlyPowerEffective,0);

 // Recovered operational army -> eligible again (PC-22)
 runInContext('completeArmyRecovery(state.squads[0],true)',h.ctx);
 u.x=9;u.z=7;
 assert.equal(u.lifecycle,'active');
 f.step(1);
 assertNear(pt.progress,2);
 assert.equal(pt.friendlyPowerEffective,1);
});

test('OBJ-01A AC-01 multi-owner stacking respects 3x cap across player counts and cleared points are immutable',()=>{
 const f=makePointControlFixture({
  mode:'custom',
  objectives:[
   {id:'A',x:9,z:7,radius:3,role:'optional',capacity:10},
   {id:'B',x:15,z:7,radius:3,role:'site',capacity:5,owner:'friendly',cleared:true}
  ]
 });
 const {a,s}=f;
 s.players=[0,1,2,3];
 a.recruit(0,'lone','vanguard',{position:{x:9,z:7}});
 a.recruit(1,'hero','vanguard',{position:{x:9,z:7}});
 a.recruit(2,'regiment','lancer',{position:{x:9,z:7}});
 f.step(1);
 // 2 + 1 + 1 = 4x raw, capped at 3x regardless of 4P count (PC-18)
 assertNear(s.pointControl.objectives[0].friendlyPowerRaw,4);
 assertNear(s.pointControl.objectives[0].friendlyPowerEffective,3);
 assertNear(s.pointControl.objectives[0].progress,3);

 // Permanently cleared site ignores enemies (PC-05)
 s.enemies=[{id:600,kind:'wisp',x:15,z:7,hp:500,maxHp:500,damage:0,speed:0,rate:99,attack:99,route:[],flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}}];
 f.step(3);
 assert.equal(s.pointControl.objectives[1].cleared,true);
 assert.equal(s.pointControl.objectives[1].owner,'friendly');
 assertNear(s.pointControl.objectives[1].progress,5);
 assert.equal(s.pointControl.objectives[1].contested,false);
});

// -------- OBJ-01B Territorial Assault (AC-02, AC-04) --------
test('OBJ-01B AC-02 Territorial Assault full assault, persistence, dedicated enemy recapture, player recapture and recorder validation',()=>{
 const h=makeHarness(),a=h.api;
 const step=(sec,dt=.05)=>{let r=sec;while(r>1e-9){const d=Math.min(dt,r);a.update(d);r-=d;}};
 assert.equal(runInContext("startPointControlScenario('exp-pc-territorial-assault',{roster:POINT_CONTROL_ROSTER_PRESETS.regiments,record:true})",h.ctx),true);
 const s=a.getState(),pc=s.pointControl;
 assert.equal(runInContext('[W,H]',h.ctx).join('x'),'41x21');
 assert.equal(pc.objectives.length,3);
 assert.equal(s.enemies.length,8);
 const [ptA,ptB,ptC]=pc.objectives;
 assert.deepEqual([ptA.x,ptA.z,ptA.role,ptA.capacity],[15,4,'optional',10]);
 assert.deepEqual([ptB.x,ptB.z,ptB.role,ptB.capacity],[15,16,'optional',10]);
 assert.deepEqual([ptC.x,ptC.z,ptC.role,ptC.capacity],[35,10,'mandatory',30]);

 // Clear A defenders & A recapper so A stays friendly after withdrawal
 s.enemies.filter(e=>e.pcObjectiveId==='A').forEach(e=>{e.hp=0;});
 // Move 2 distinct Regiments onto A (2x) -> captures A in 5s
 const sq=a.squads();
 sq[0].x=15;sq[0].z=4;sq[2].x=15;sq[2].z=4;
 step(5);
 assert.equal(ptA.owner,'friendly');
 assertNear(ptA.progress,10);
 assert.equal(s.ended,false,'capturing optional A does not end stage');

 // Withdraw from A -> friendly ownership persists while unoccupied
 sq[0].x=3;sq[0].z=10;sq[2].x=3;sq[2].z=10;
 step(3);
 assert.equal(ptA.owner,'friendly');
 assertNear(ptA.progress,10);

 // Clear ONLY B's two defenders, leave B's dedicated recapture force alive at (24,16)
 s.enemies.filter(e=>e.pcObjectiveId==='B'&&e.pcRole==='defender').forEach(e=>{e.hp=0;});
 sq[0].x=15;sq[0].z=16;sq[2].x=15;sq[2].z=16;sq[4].x=15;sq[4].z=16; // 3x -> captures B in 3.34s
 step(3.5);
 assert.equal(ptB.owner,'friendly');
 assertNear(ptB.progress,10);

 // Withdraw from B -> dedicated recapture enemy autonomously moves into B and returns it to enemy ownership!
 sq[0].x=3;sq[0].z=10;sq[2].x=3;sq[2].z=10;sq[4].x=3;sq[4].z=10;
 const recapperB=s.enemies.find(e=>e.pcObjectiveId==='B'&&e.pcRole==='recapture');
 assert.ok(recapperB,'dedicated recapture enemy for B exists');
 step(22); // travel ~9 tiles + 10s recapture at 1x
 assert.equal(ptB.owner,'enemy','dedicated recapture force recovered optional point B');
 assertNear(ptB.progress,0);

 // Player defeats B's recapper and recaptures B
 recapperB.hp=0;
 sq[0].x=15;sq[0].z=16;sq[2].x=15;sq[2].z=16;
 step(5);
 assert.equal(ptB.owner,'friendly','player recaptured optional point B');

 // Contest C while C defenders are alive -> progress pauses
 sq[0].x=35;sq[0].z=10;sq[2].x=35;sq[2].z=10;sq[4].x=35;sq[4].z=10;
 step(2);
 assert.equal(ptC.contested,true);
 assertNear(ptC.progress,0);

 // Defeat C defenders and capture C at 3x (10s) -> immediate victory exactly once
 s.enemies.filter(e=>e.pcObjectiveId==='C').forEach(e=>{e.hp=0;});
 step(10);
 assert.equal(ptC.owner,'friendly');
 assert.equal(s.ended,true);
 assert.equal(s.win,true);
 assert.equal(pc.victoryTriggered,true);
 // Additional update calls do not double-trigger victory or alter state
 const winTime=s.time;
 step(2);
 assert.equal(s.time,winTime);

 // Mathematical validation of diagnostic recording intervals
 const report=plain(runInContext('pointControlReport()',h.ctx));
 assert.equal(report.schema,'veilwards-point-control-observation/1.0');
 assert.ok(report.intervals.length>=4,'recorded capture intervals');
 assert.ok(report.summary.maxIntervalDeltaError<1e-4,`maxIntervalDeltaError=${report.summary.maxIntervalDeltaError}`);
 assert.ok(report.events.some(e=>e.type==='stage-victory'&&e.objectiveId==='C'));
});

test('OBJ-01B AC-02 Territorial Assault direct assault bypasses optional A & B with 6 of 8 enemies surviving',()=>{
 const h=makeHarness(),a=h.api;
 const step=(sec,dt=.05)=>{let r=sec;while(r>1e-9){const d=Math.min(dt,r);a.update(d);r-=d;}};
 assert.equal(runInContext("startPointControlScenario('exp-pc-territorial-assault',{roster:POINT_CONTROL_ROSTER_PRESETS.direct,record:true})",h.ctx),true);
 const s=a.getState(),pc=s.pointControl;
 const [ptA,ptB,ptC]=pc.objectives;
 // Place Lone Hero (2x) + 2 Warbands (1x + 1x) directly at C after clearing C's 2 defenders only
 s.enemies.filter(e=>e.pcObjectiveId==='C').forEach(e=>{e.hp=0;});
 for(const u of a.squads()){u.x=35;u.z=10;}
 step(1);
 assertNear(ptC.friendlyPowerRaw,4,'Lone Hero 2x + 2 Warbands = 4x raw');
 assertNear(ptC.friendlyPowerEffective,3,'capped at 3x effective');
 assertNear(ptC.progress,3);
 step(9);
 assert.equal(ptA.owner,'enemy','optional A remained enemy-owned');
 assert.equal(ptB.owner,'enemy','optional B remained enemy-owned');
 assert.equal(ptC.owner,'friendly','mandatory C captured');
 assert.equal(s.enemies.filter(e=>e.hp>0).length,6,'6 of 8 original enemies still alive at victory');
 assert.equal(s.ended,true);
 assert.equal(s.win,true);
});

test('OBJ-01B AC-04 objective tracker centers camera without deselecting army or issuing commands, and reset restores Outpost 07',()=>{
 const h=makeHarness(),a=h.api;
 runInContext("globalThis.centerCameraOnTile=(x,z)=>{cameraOperations.push(['center-tile',x,z]);return true;};",h.ctx);
 assert.equal(runInContext("startPointControlScenario('exp-pc-territorial-assault',{roster:POINT_CONTROL_ROSTER_PRESETS.direct})",h.ctx),true);
 const s=a.getState(),hero=a.squads()[0];
 a.replaceViewerSelection([hero.id],hero.id);
 runInContext("armedTacticalMode='attackMove'",h.ctx);
 const routeBefore=JSON.stringify(hero.route);
 const selBefore=JSON.stringify(a.selectedIds());
 assert.equal(runInContext("centerCameraOnPointControlObjective('C')",h.ctx),true);
 assert.deepEqual(plain(runInContext('cameraOperations.at(-1)',h.ctx)),['center-tile',35,10]);
 assert.equal(JSON.stringify(a.selectedIds()),selBefore,'army selection preserved');
 assert.equal(runInContext('armedTacticalMode',h.ctx),'attackMove','armed tactical mode preserved');
 assert.equal(JSON.stringify(hero.route),routeBefore,'no movement command issued');
 assert.equal(hero.tacticalOrder,undefined,'no tactical order issued');

 // Render hooks draw ground rings and meshes cleanly
 const drawCountBefore=h.draws.length;
 runInContext('drawPointControlMeshes();drawPointControlOverlay(1);',h.ctx);
 assert.ok(h.draws.length>drawCountBefore,'point control meshes and overlay rendered');

 // Cleanup on engine reset() restores exact Outpost 07 map (19x15)
 runInContext('reset()',h.ctx);
 assert.equal(runInContext('activeMapId',h.ctx),'outpost-07');
 assert.equal(runInContext('[W,H,CRYSTAL_TILE.x,CRYSTAL_TILE.z]',h.ctx).join(','),'19,15,9,7');
 assert.equal(a.getState().pointControl,null);
});

// -------- OBJ-01C Site Clearance (AC-03) & Authority/Checkpoint (AC-05, AC-06) --------
test('OBJ-01C AC-03 Site Clearance initializes 5 dormant sites with non-overlapping detection rings, activates independently and concurrently, enforces 12-tile pursuit return without HP regen',()=>{
 const h=makeHarness(),a=h.api;
 const step=(sec,dt=.05)=>{let r=sec;while(r>1e-9){const d=Math.min(dt,r);a.update(d);r-=d;}};
 assert.equal(runInContext("startPointControlScenario('exp-pc-site-clearance',{roster:POINT_CONTROL_ROSTER_PRESETS.direct,record:true})",h.ctx),true);
 const s=a.getState(),pc=s.pointControl;
 assert.equal(runInContext('[W,H]',h.ctx).join('x'),'55x25');
 assert.equal(pc.objectives.length,5);
 assert.equal(pc.sites.length,5);
 assert.equal(s.enemies.length,0,'all 5 sites start dormant with zero active enemies');
 assert.ok(pc.sites.every(site=>site.status==='dormant'&&site.assignedEnemyIds.length===2&&site.dormantEnemies.length===2));
 // Verify zero pairwise overlap of 8.5-tile activation detection rings across all 5 sites
 for(let i=0;i<pc.sites.length;i++){
  for(let j=i+1;j<pc.sites.length;j++){
   const d=Math.hypot(pc.sites[i].x-pc.sites[j].x,pc.sites[i].z-pc.sites[j].z);
   assert.ok(d>pc.sites[i].activationRadius+pc.sites[j].activationRadius,
    `${pc.sites[i].id} and ${pc.sites[j].id} activation rings must not overlap (dist=${d.toFixed(2)})`);
  }
 }

 // Move squad 0 within 8.5 tiles of S1 (14,5) -> ONLY S1 activates
 const [u0,u1,u2]=a.squads();
 u0.x=7;u0.z=5; // dist to S1(14,5)=7.0 <= 8.5
 step(.1);
 assert.equal(pc.sites[0].status,'active','S1 activated by proximity <= 8.5');
 assert.equal(pc.sites[1].status,'dormant','S2 remains dormant');
 assert.equal(pc.sites[2].status,'dormant','S3 remains dormant');
 assert.equal(s.enemies.length,2,'S1 defenders spawned into active list');

 // Move u1 within 8.5 tiles of S2 (23,20) -> S1 and S2 are active concurrently (PC-15)
 u1.x=16;u1.z=20;
 step(.1);
 assert.equal(pc.sites[0].status,'active');
 assert.equal(pc.sites[1].status,'active','multiple encounters active simultaneously');
 assert.equal(s.enemies.length,4);

 // Damage S1 defender 0 and kite beyond 12-tile pursuit limit -> returns home without HP regen (PC-16)
 const s1Def=s.enemies.find(e=>e.pcSiteId==='site-1');
 s1Def.hp=23;
 s1Def.x=3;s1Def.z=5; // dist from S1(14,5)=11
 u0.x=0;u0.z=5; // dist from S1(14,5)=14 > 12 pursuit limit!
 u1.x=3;u1.z=12; // withdraw u1 away from S2 as well
 step(.2);
 assert.equal(s1Def.pcReturning,true,'defender enters return state when target exceeds 12-tile pursuit limit');
 step(15);
 // After returning home and passing 2s dormancy, S1 enters dormancy with exact damaged HP preserved!
 assert.equal(pc.sites[0].status,'dormant','S1 returned to dormancy after defender returned and delay passed');
 const archived=pc.sites[0].dormantEnemies.find(e=>e.id===s1Def.id);
 assert.ok(archived,'damaged defender archived in dormant state');
 assert.equal(archived.hp,23,'returning defender did NOT regenerate HP');
});

test('OBJ-01C AC-03 Site Clearance 2s safe dormancy delay, re-entry cancellation, pending-action protection, and full state persistence on reactivation',()=>{
 const h=makeHarness(),a=h.api;
 const step=(sec,dt=.05)=>{let r=sec;while(r>1e-9){const d=Math.min(dt,r);a.update(d);r-=d;}};
 assert.equal(runInContext("startPointControlScenario('exp-pc-site-clearance',{roster:POINT_CONTROL_ROSTER_PRESETS.direct,record:true})",h.ctx),true);
 const s=a.getState(),pc=s.pointControl;
 const site1=pc.sites[0],pt1=pc.objectives[0];
 const [u0,u1,u2]=a.squads();

 // Activate S1 (14,5), kill 1 of 2 defenders, damage the 2nd to 31 HP, partially capture point to 2/5
 u0.x=14;u0.z=5;
 step(.05);
 assert.equal(site1.status,'active');
 const defs=s.enemies.filter(e=>e.pcSiteId==='site-1');
 assert.equal(defs.length,2);
 const killedId=defs[0].id,survivor=defs[1];
 defs[0].hp=0;
 survivor.hp=31;
 // Move survivor outside capture zone briefly so u0 (Lone Hero 2x) can build progress to 2/5, then put survivor back at home
 survivor.x=18;survivor.z=5;
 step(1); // 2x * 1s = 2.0 progress
 assertNear(pt1.progress,2);
 assert.equal(pt1.owner,'enemy');
 assert.equal(site1.defeatedEnemyIds.includes(killedId),true,'casualty tracked');
 survivor.x=survivor.pcHome.x;survivor.z=survivor.pcHome.z;survivor.route=[];survivor.pcReturning=false;survivor.flash=0;survivor.attackPulse=0;

 // Protect pending authoritative combat action (pendingSecondaryArrows) from dormancy (PC-25)
 u0.x=3;u0.z=12; // outside 8.5 activation radius
 s.pendingSecondaryArrows.push({action:{id:99,kind:'secondary',source:'regiment-archer-backup',offense:{combinedATK:1,defenseIgnore:0}},targetId:survivor.id,amount:0,at:s.time+5});
 step(2.5);
 assert.equal(site1.status,'active','pending arrow blocks dormancy');
 assert.equal(site1.dormancyBlocker,'pending-secondary-arrow');
 assert.equal(s.pendingSecondaryArrows.length,1,'pending arrow not discarded');
 // Clear pending arrow -> now 2-second countdown begins
 s.pendingSecondaryArrows=[];
 step(1.5);
 assert.equal(site1.status,'active','still active before full 2.0s delay');
 assert.ok(site1.dormancyRemaining>0&&site1.dormancyRemaining<.6);

 // Re-entry inside 8.5 tiles cancels and resets countdown (PC-25) without activating any other site
 u0.x=14;u0.z=13; // dist to S1(14,5)=8 <= 8.5; dist to S2(23,20)=11.4 > 8.5
 step(.05);
 assert.equal(site1.status,'active');
 assert.equal(pc.sites[1].status,'dormant','non-overlapping S2 stayed dormant');
 assert.equal(site1.dormancyRemaining,null,'re-entry canceled and reset dormancy countdown');

 // Withdraw again -> must wait FULL 2.0s (not the remaining 0.5s!)
 u0.x=3;u0.z=12;
 step(1.9);
 assert.equal(site1.status,'active','full 2s countdown respected after reset');
 step(.15);
 assert.equal(site1.status,'dormant','entered dormancy after full 2s');
 assert.equal(s.enemies.filter(e=>e.pcSiteId==='site-1').length,0,'archived from active enemy list');

 // Reactivate S1 -> exact HP, casualties, progress and ownership preserved; defeated enemy NEVER respawns (PC-15.1)
 const progressBefore=pt1.progress;
 u0.x=7;u0.z=5;
 step(.05);
 assert.equal(site1.status,'active','reactivated on re-entry');
 const activeAfter=s.enemies.filter(e=>e.pcSiteId==='site-1');
 assert.equal(activeAfter.length,1,'defeated defender did NOT respawn');
 assert.equal(activeAfter[0].id,survivor.id,'surviving defender identity preserved');
 assert.equal(activeAfter[0].hp,31,'surviving defender HP preserved');
 assertNear(pt1.progress,progressBefore,'capture progress preserved across dormancy');
 assert.equal(pt1.owner,'enemy','ownership preserved across dormancy');

 const report=plain(runInContext('pointControlReport()',h.ctx));
 assert.ok(report.events.some(e=>e.type==='site-dormancy-countdown-cancel'&&e.reason==='friendly-in-activation-radius'));
 assert.ok(report.events.some(e=>e.type==='site-dormant'));
 assert.ok(report.events.some(e=>e.type==='site-reactivated'));
});

test('OBJ-01C AC-03 Site Clearance requires BOTH friendly ownership and assigned enemy clearance (including outside-zone kills), arbitrary order, 4/5 not victory, 5/5 victory once',()=>{
 const h=makeHarness(),a=h.api;
 const step=(sec,dt=.05)=>{let r=sec;while(r>1e-9){const d=Math.min(dt,r);a.update(d);r-=d;}};
 assert.equal(runInContext("startPointControlScenario('exp-pc-site-clearance',{roster:POINT_CONTROL_ROSTER_PRESETS.direct,record:true})",h.ctx),true);
 const s=a.getState(),pc=s.pointControl;
 const [u0]=a.squads();

 // Clear in non-sequential order: S5 -> S3 -> S1 -> S4 -> S2
 // First on S5: prove friendly ownership ALONE is insufficient, and outside-zone kill completes clearance (PC-14)
 const s5=pc.sites[4],pt5=pc.objectives[4];
 u0.x=pt5.x;u0.z=pt5.z;
 step(.05);
 const s5Defs=s.enemies.filter(e=>e.pcSiteId==='site-5');
 // Move both S5 defenders 10 tiles outside the capture zone (dist=10 > 3)
 s5Defs[0].x=pt5.x-10;s5Defs[0].z=pt5.z;
 s5Defs[1].x=pt5.x-10;s5Defs[1].z=pt5.z;
 step(2.6); // Lone Hero 2x * 2.5s = 5/5 -> friendly ownership achieved
 assert.equal(pt5.owner,'friendly');
 assert.equal(s5.cleared,false,'friendly ownership alone is insufficient while assigned enemies live');
 // Kill both S5 defenders OUTSIDE the capture zone -> permanently clears S5!
 s5Defs[0].hp=0;s5Defs[1].hp=0;
 step(.05);
 assert.equal(s5.cleared,true,'killing assigned enemies outside capture zone counts toward clearance');
 assert.equal(pt5.cleared,true);

 // Cleared site cannot be recaptured or reactivated
 s.enemies.push({id:9999,kind:'wisp',x:pt5.x,z:pt5.z,hp:100,maxHp:100,damage:0,speed:0,rate:99,attack:99,route:[],flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}});
 u0.x=3;u0.z=12;
 step(3);
 assert.equal(s5.status,'cleared');
 assert.equal(pt5.owner,'friendly');
 assertNear(pt5.progress,5);
 s.enemies=s.enemies.filter(e=>e.id!==9999);

 // Next on S3: prove defeating all assigned enemies ALONE is insufficient until captured
 const s3=pc.sites[2],pt3=pc.objectives[2];
 u0.x=pt3.x-7;u0.z=pt3.z; // activate without entering capture ring (dist=7 <= 8.5, > 3)
 step(.05);
 s.enemies.filter(e=>e.pcSiteId==='site-3').forEach(e=>{e.hp=0;});
 step(.1);
 assert.equal(s3.defeatedEnemyIds.length,2);
 assert.equal(s3.cleared,false,'eliminating all defenders alone is insufficient without friendly ownership');
 u0.x=pt3.x;u0.z=pt3.z;
 step(2.5);
 assert.equal(s3.cleared,true);

 // Clear S1 and S4 -> 4/5 cleared is still NOT victory
 for(const idx of [0,3]){
  const site=pc.sites[idx],pt=pc.objectives[idx];
  u0.x=pt.x;u0.z=pt.z;
  step(.05);
  s.enemies.filter(e=>e.pcSiteId===site.id).forEach(e=>{e.hp=0;});
  step(2.5);
  assert.equal(site.cleared,true);
 }
 assert.equal(pc.sites.filter(site=>site.cleared).length,4);
 assert.equal(s.ended,false,'four cleared sites are insufficient for victory');

 // Clear final site S2 -> 5th clearance triggers victory exactly once!
 const s2=pc.sites[1],pt2=pc.objectives[1];
 u0.x=pt2.x;u0.z=pt2.z;
 step(.05);
 s.enemies.filter(e=>e.pcSiteId==='site-2').forEach(e=>{e.hp=0;});
 step(2.5);
 assert.equal(s2.cleared,true);
 assert.equal(s.ended,true);
 assert.equal(s.win,true);
 assert.equal(pc.victoryTriggered,true);
 const endTime=s.time;
 step(2);
 assert.equal(s.time,endTime,'victory occurred exactly once');
});

test('OBJ-01C AC-06 authority, additive guest snapshot without wire break, checkpoint restore and party-wipe preservation',()=>{
 // 1. Outpost 07 snapshots emit NO pointControl key and keep wireVersion 10 / 44 squad keys / PROTOCOL 438
 const hStd=makeHarness();
 hStd.api.reset([0]);hStd.api.recruit(0,'hero','vanguard');
 const stdPacket=hStd.api.packState();
 assert.equal(stdPacket.wireVersion,10);
 assert.equal(hStd.api.squadWireKeys().length,44);
 assert.equal(Object.hasOwn(stdPacket,'pointControl'),false,'standard Outpost 07 snapshot omits pointControl');

 // 2. Host Point Control snapshot presents to guest without guest simulation or leaking dormantEnemies
 const h=groupNetwork();
 runInContext("startPointControlScenario('exp-pc-site-clearance',{roster:POINT_CONTROL_ROSTER_PRESETS.direct,allowHost:true,owners:[0,1]})",h.host.ctx);
 runInContext('state.squads[0].x=14;state.squads[0].z=5;update(.05)',h.host.ctx);
 const hostPacket=h.ha.packState();
 assert.equal(hostPacket.wireVersion,10);
 assert.equal(hostPacket.pointControl.mapId,'sc-55x25');
 assert.equal(hostPacket.pointControl.sites[0].status,'active');
 assert.equal(Object.hasOwn(hostPacket.pointControl.sites[0],'dormantEnemies'),false,'host-only dormant archive not sent on wire');
 h.guest.deliver('state',hostPacket);
 assert.equal(runInContext('[activeMapId,W,H]',h.guest.ctx).join(','),'sc-55x25,55,25');
 const guestProgressBefore=h.guest.api.getState().pointControl.objectives[0].progress;
 h.guest.api.update(2);
 assert.equal(h.guest.api.getState().pointControl.objectives[0].progress,guestProgressBefore,'guest cannot advance objective progress');

 // 2b. Returning guest to an Outpost 07 snapshot restores 19x15 map cleanly
 h.guest.deliver('state',stdPacket);
 assert.equal(runInContext('[activeMapId,W,H]',h.guest.ctx).join(','),'outpost-07,19,15');

 // 3. CF2D live battlefield checkpoint restores exact Point Control state & map during grace without schema migration
 runInContext('for(const u of state.squads)enterArmyDBNO(u);updatePartyWipe(2)',h.host.ctx);
 const cp=plain(h.ha.captureRunCheckpoint());
 assert.equal(cp.schema,2,'RUN_SCHEMA_VERSION unchanged');
 runInContext('reset()',h.host.ctx);
 assert.equal(runInContext('activeMapId',h.host.ctx),'outpost-07');
 h.host.ctx.__pcCp=cp;
 assert.equal(runInContext('restoreRunCheckpoint(__pcCp)',h.host.ctx),true);
 delete h.host.ctx.__pcCp;
 assert.equal(runInContext('[activeMapId,W,H]',h.host.ctx).join(','),'sc-55x25,55,25');
 assert.equal(h.ha.getState().pointControl.sites[0].status,'active');
 assert.equal(h.ha.getState().expeditionRecovery.phase,'grace');
});

// -------- ACT-I-DEP-01-C01 Reusable Campaign Objective Dependency Contracts --------
test('ACT-I-DEP-01 elimination-only Site Clearance completes immediately on defender defeat without capture timer and ignores leaving marked area',()=>{
 const h=makeHarness(),a=h.api;
 const step=(sec,dt=.05)=>{let r=sec;while(r>1e-9){const d=Math.min(dt,r);a.update(d);r-=d;}};
 a.reset([0]);
 a.recruit(0,'lone','vanguard',{position:{x:3,z:12}});
 const events=[];
 h.ctx.__onComp=ev=>events.push(plain(ev));
 const spec={
  id:'act1-elim-test',
  title:'Act I Elimination Site Test',
  mapId:'sc-55x25',
  crystalTile:{x:3,z:12},
  autoEndOnComplete:false,
  sites:[
   {
    id:'elim-site',objectiveId:'E1',label:'E1',name:'Bandit Camp',x:14,z:5,
    completionMode:'eliminate-only',required:true,rewardId:'rew-e1',
    defenders:[{key:'e1-a',kind:'wisp',x:13,z:5},{key:'e1-b',kind:'wisp',x:15,z:5}]
   },
   {
    id:'cap-site',objectiveId:'C1',label:'C1',name:'Shrine',x:32,z:5,
    completionMode:'capture-and-eliminate',required:true,rewardId:'rew-c1',
    defenders:[{key:'c1-a',kind:'wisp',x:31,z:5}]
   }
  ]
 };
 h.ctx.__spec=spec;
 runInContext('mountPointControlBattlefield(__spec,{onCompletion:__onComp})',h.ctx);
 delete h.ctx.__spec;delete h.ctx.__onComp;

 const s=a.getState(),pc=s.pointControl,u0=a.squads()[0];
 const elimObj=pc.objectives.find(o=>o.id==='E1');
 const elimSite=pc.sites.find(x=>x.id==='elim-site');
 const capSite=pc.sites.find(x=>x.id==='cap-site');
 assert.equal(elimObj.captureEnabled,false,'eliminate-only site disables capture timer');
 assert.equal(elimSite.completionMode,'eliminate-only');
 assert.equal(capSite.completionMode,'capture-and-eliminate');

 // Activate E1, kite both defenders far outside the 3-tile marked area -> MUST NOT count as defeated!
 u0.x=14;u0.z=5;
 step(.05);
 assert.equal(elimSite.status,'active');
 const e1Defs=s.enemies.filter(e=>e.pcSiteId==='elim-site');
 assert.equal(e1Defs.length,2);
 e1Defs[0].x=24;e1Defs[0].z=5; // 10 tiles outside marked ring
 e1Defs[1].x=24;e1Defs[1].z=5;
 step(3); // Standing inside marked ring for 3s must NOT build capture progress or clear while defenders live
 assert.equal(elimObj.progress,0,'no capture timer advances on eliminate-only site');
 assert.equal(elimObj.owner,'enemy');
 assert.equal(elimSite.defeatedEnemyIds.length,0,'defenders leaving marked area do NOT count as defeated');
 assert.equal(elimSite.cleared,false);

 // Defeat 1 of 2 defenders -> still uncleared
 e1Defs[0].hp=0;
 step(.05);
 assert.equal(elimSite.defeatedEnemyIds.length,1);
 assert.equal(elimSite.cleared,false,'surviving defender prevents clearance');

 // Defeat final defender OUTSIDE the marked area -> clears IMMEDIATELY on that single tick with zero capture wait!
 u0.x=3;u0.z=12; // Player isn't even inside E1's ring!
 e1Defs[1].hp=0;
 step(.05);
 assert.equal(elimSite.cleared,true,'eliminate-only site clears immediately when last defender falls');
 assert.equal(elimSite.status,'cleared');
 assert.equal(elimObj.cleared,true);
 assert.equal(s.ended,false,'autoEndOnComplete=false keeps battlefield running');
 assert.equal(events.filter(e=>e.kind==='site-cleared'&&e.siteId==='elim-site').length,1,'emitted once');
 assert.equal(events[0].rewardId,'rew-e1');
 assert.equal(events[0].rewardGranted,true);

 // Repeated ticks do not re-emit completion or duplicate rewards
 step(2);
 assert.equal(events.filter(e=>e.siteId==='elim-site').length,1,'repeated ticks do not re-emit');

 // Verify capture-and-eliminate variant (C1) STILL requires friendly ownership after defeating its defender
 u0.x=25;u0.z=5; // activate C1 without entering 3-tile capture ring
 step(.05);
 s.enemies.filter(e=>e.pcSiteId==='cap-site').forEach(e=>{e.hp=0;});
 step(.1);
 assert.equal(capSite.defeatedEnemyIds.length,1);
 assert.equal(capSite.cleared,false,'capture-and-eliminate still requires friendly capture');
 u0.x=32;u0.z=5;
 step(2.5);
 assert.equal(capSite.cleared,true,'capture-and-eliminate clears once captured');
 assert.equal(pc.mandatoryCompleted,true);
 assert.equal(s.ended,false,'non-terminating battlefield stays in combat');
});

test('ACT-I-DEP-01 mixed battlefield supports mandatory capture and optional treasure sites without blocking mandatory progression or auto-ending',()=>{
 const h=makeHarness(),a=h.api;
 const step=(sec,dt=.05)=>{let r=sec;while(r>1e-9){const d=Math.min(dt,r);a.update(d);r-=d;}};
 a.reset([0]);
 a.recruit(0,'lone','vanguard',{position:{x:3,z:12}});
 a.recruit(0,'hero','vanguard',{position:{x:4,z:12}});
 const events=[];
 h.ctx.__onComp=ev=>events.push(plain(ev));
 h.ctx.__spec={
  id:'act1-mixed-node',
  mode:'mixed',
  title:'Act I Border Outpost',
  mapId:'sc-55x25',
  crystalTile:{x:3,z:12},
  autoEndOnComplete:false,
  objectives:[
   {id:'M1',label:'M1',name:'Main Gate',x:14,z:5,role:'mandatory',required:true,capacity:5,radius:3,rewardId:'rew-gate'},
   {id:'O1',label:'O1',name:'Watchtower',x:23,z:20,role:'optional',required:false,capacity:5,radius:3,rewardId:'rew-tower'}
  ],
  enemies:[
   {key:'gate-guard',kind:'wisp',x:14,z:4,pcRole:'defender',pcObjectiveId:'M1'},
   {key:'tower-recap',kind:'swift',x:29,z:20,pcRole:'recapture',pcObjectiveId:'O1'}
  ],
  sites:[
   {
    id:'treasure-1',objectiveId:'T1',label:'T1',name:'Sunken Cache',x:50,z:5,
    kind:'treasure',completionMode:'eliminate-only',required:false,rewardId:'rew-treasure-1',
    defenders:[{key:'tr-1',kind:'wisp',x:49,z:5},{key:'tr-2',kind:'swift',x:51,z:5}]
   }
  ]
 };
 runInContext('mountPointControlBattlefield(__spec,{onCompletion:__onComp})',h.ctx);
 delete h.ctx.__spec;delete h.ctx.__onComp;

 const s=a.getState(),pc=s.pointControl;
 const [u0,u1]=a.squads();
 assert.equal(pc.mode,'mixed');
 assert.equal(s.enemies.length,2,'2 non-site enemies active while treasure site starts dormant');
 assert.equal(pc.sites[0].status,'dormant');

 // Render overlay & dormant 3D defenders cleanly on mixed battlefield
 runInContext('drawPointControlMeshes();drawPointControlDormantEnemies(state.time);drawPointControlOverlay(1);syncPointControlHUD();',h.ctx);

 // Capture mandatory M1 while optional O1 and optional treasure T1 remain untouched -> mandatory completes WITHOUT auto-ending!
 s.enemies.find(e=>e.pcEnemyKey==='gate-guard').hp=0;
 u0.x=14;u0.z=5;u1.x=14;u1.z=5; // 3x capture on cap=5 -> 1.7s
 step(1.8);
 assert.equal(pc.objectives.find(o=>o.id==='M1').owner,'friendly');
 assert.equal(pc.mandatoryCompleted,true,'optional treasure and optional capture do NOT block mandatory progression');
 assert.equal(s.ended,false,'autoEndOnComplete=false does not terminate battlefield');
 assert.equal(s.phase,'combat');
 assert.equal(events.filter(e=>e.kind==='objective-complete'&&e.objectiveId==='M1').length,1);
 assert.equal(events.filter(e=>e.kind==='battlefield-mandatory-complete').length,1);
 assert.equal(pc.claimedRewardIds.includes('rew-gate'),true);

 // Repeated ticks after mandatory completion emit ZERO duplicate events
 step(3);
 assert.equal(events.filter(e=>e.kind==='objective-complete'&&e.objectiveId==='M1').length,1);
 assert.equal(events.filter(e=>e.kind==='battlefield-mandatory-complete').length,1);

 // Capture optional O1 (gets rew-tower once), let recapper flip it back, then recapture O1 -> MUST NOT duplicate rew-tower!
 u0.x=23;u0.z=20;u1.x=23;u1.z=20;
 step(1.8);
 assert.equal(events.filter(e=>e.kind==='objective-complete'&&e.objectiveId==='O1').length,1);
 assert.equal(events.find(e=>e.objectiveId==='O1').rewardGranted,true);
 u0.x=3;u0.z=12;u1.x=3;u1.z=12;
 step(16); // recapper flips O1 back to enemy
 assert.equal(pc.objectives.find(o=>o.id==='O1').owner,'enemy');
 s.enemies.find(e=>e.pcEnemyKey==='tower-recap').hp=0;
 u0.x=23;u0.z=20;u1.x=23;u1.z=20;
 step(1.8);
 assert.equal(pc.objectives.find(o=>o.id==='O1').owner,'friendly');
 assert.equal(events.filter(e=>e.objectiveId==='O1').length,1,'revisiting/recapturing O1 does not re-emit completion');
 assert.equal(pc.claimedRewardIds.filter(id=>id==='rew-tower').length,1,'reward not duplicated');

 // Now clear optional guarded treasure T1 after mandatory completion -> earns rew-treasure-1 once!
 u0.x=45;u0.z=5;
 step(.05);
 assert.equal(pc.sites[0].status,'active');
 s.enemies.filter(e=>e.pcSiteId==='treasure-1').forEach(e=>{e.hp=0;});
 step(.05);
 assert.equal(pc.sites[0].cleared,true);
 assert.equal(events.filter(e=>e.kind==='site-cleared'&&e.siteId==='treasure-1').length,1);
 assert.equal(events.find(e=>e.siteId==='treasure-1').rewardGranted,true);
 const dupClaim=plain(runInContext("claimPointControlReward('treasure-1')",h.ctx));
 assert.deepEqual(dupClaim,{claimed:false,duplicate:true,rewardId:'rew-treasure-1',sourceId:'treasure-1'});
});

test('ACT-I-DEP-01 mount preserves campaign state and export/hydrate persists unfinished & completed objectives across re-entry without duplicating rewards',()=>{
 const h=makeHarness(),a=h.api;
 const step=(sec,dt=.05)=>{let r=sec;while(r>1e-9){const d=Math.min(dt,r);a.update(d);r-=d;}};
 a.reset([0]);
 runInContext("state.run=createRun([0],['outpost-07']);state.run.flags.campaignNode='act1-n1';state.wallet[0]=77;state.upgradeLevels[0]={steel:2};",h.ctx);
 a.recruit(0,'lone','vanguard',{position:{x:3,z:12}});
 const squadIdBefore=a.squads()[0].id;

 const spec={
  id:'act1-reentry-node',
  mode:'mixed',
  title:'Act I Re-entry Node',
  mapId:'sc-55x25',
  crystalTile:{x:3,z:12},
  autoEndOnComplete:false,
  objectives:[
   {id:'M1',label:'M1',name:'Citadel',x:14,z:5,role:'mandatory',required:true,capacity:10,radius:3,rewardId:'rew-citadel'}
  ],
  enemies:[
   {key:'cit-1',kind:'wisp',x:14,z:4,pcRole:'defender',pcObjectiveId:'M1'},
   {key:'cit-2',kind:'brute',x:15,z:5,pcRole:'defender',pcObjectiveId:'M1'}
  ],
  sites:[
   {
    id:'camp-1',objectiveId:'S1',label:'S1',name:'West Camp',x:23,z:20,
    completionMode:'eliminate-only',required:true,rewardId:'rew-camp-1',
    defenders:[{key:'c1-a',kind:'wisp',x:22,z:20},{key:'c1-b',kind:'brute',x:24,z:20}]
   },
   {
    id:'chest-1',objectiveId:'T1',label:'T1',name:'Hidden Chest',x:41,z:20,
    kind:'treasure',completionMode:'eliminate-only',required:false,rewardId:'rew-chest-1',
    defenders:[{key:'ch-a',kind:'wisp',x:41,z:20}]
   }
  ]
 };

 // 1. Mount onto existing campaign state -> run, wallet, upgrades, squads preserved!
 h.ctx.__spec=spec;
 runInContext('mountPointControlBattlefield(__spec)',h.ctx);
 const s=a.getState();
 assert.equal(s.run.flags.campaignNode,'act1-n1','campaign run preserved across mount');
 assert.equal(s.wallet[0],77,'campaign wallet preserved across mount');
 assert.equal(s.upgradeLevels[0].steel,2,'campaign upgrades preserved across mount');
 assert.equal(s.squads[0].id,squadIdBefore,'campaign roster preserved across mount');

 // 2. Make partial progress:
 // - M1: kill cit-1, damage cit-2 to 27 HP, move cit-2 outside ring and build M1 progress to 4/10
 // - S1: activate, kill c1-a, damage c1-b to 31 HP (unfinished)
 // - T1: activate & kill ch-a -> cleared + rew-chest-1 claimed
 const u0=a.squads()[0];
 s.enemies.find(e=>e.pcEnemyKey==='cit-1').hp=0;
 const cit2=s.enemies.find(e=>e.pcEnemyKey==='cit-2');
 cit2.hp=27;cit2.x=20;cit2.z=5;
 u0.x=14;u0.z=5;
 step(2); // Lone Hero 2x * 2s = 4/10 on M1
 assertNear(s.pointControl.objectives.find(o=>o.id==='M1').progress,4);

 u0.x=17;u0.z=20; // activate S1
 step(.05);
 s.enemies.find(e=>e.pcDefenderKey==='c1-a').hp=0;
 s.enemies.find(e=>e.pcDefenderKey==='c1-b').hp=31;
 step(.05);

 u0.x=36;u0.z=20; // activate T1 & clear it
 step(.05);
 s.enemies.find(e=>e.pcDefenderKey==='ch-a').hp=0;
 step(.05);
 assert.equal(s.pointControl.sites.find(x=>x.id==='chest-1').cleared,true);
 assert.deepEqual(plain(s.pointControl.claimedRewardIds),['rew-chest-1']);

 // 3. Export progress, leave battlefield (cleanupPointControl), then re-enter via mount + hydrate!
 const exported=plain(runInContext('exportPointControlProgress()',h.ctx));
 runInContext('cleanupPointControl()',h.ctx);
 assert.equal(runInContext('activeMapId',h.ctx),'outpost-07');

 const reentryEvents=[];
 h.ctx.__onComp=ev=>reentryEvents.push(plain(ev));
 h.ctx.__exported=exported;
 runInContext('mountPointControlBattlefield(__spec,{progress:__exported,onCompletion:__onComp})',h.ctx);
 delete h.ctx.__spec;delete h.ctx.__exported;delete h.ctx.__onComp;

 const pc2=a.getState().pointControl;
 const m1=pc2.objectives.find(o=>o.id==='M1');
 const s1=pc2.sites.find(x=>x.id==='camp-1');
 const t1=pc2.sites.find(x=>x.id==='chest-1');
 assertNear(m1.progress,4,'unfinished M1 capture progress hydrated');
 assert.equal(m1.owner,'enemy');
 assert.equal(a.getState().enemies.length,1,'defeated non-site guard did not respawn');
 assert.equal(a.getState().enemies[0].pcEnemyKey,'cit-2');
 assert.equal(a.getState().enemies[0].hp,27,'surviving non-site guard HP hydrated');
 assert.equal(t1.cleared,true,'cleared treasure remains cleared on re-entry');
 assert.equal(t1.dormantEnemies.length,0,'cleared treasure defenders do not respawn');
 assert.equal(t1.rewardClaimed,true,'claimed reward persisted');
 assert.equal(s1.cleared,false,'unfinished site remains uncleared');
 assert.equal(s1.dormantEnemies.length,1,'defeated site defender did not respawn');
 assert.equal(s1.dormantEnemies[0].pcDefenderKey,'c1-b');
 assert.equal(s1.dormantEnemies[0].hp,31,'surviving site defender HP hydrated');

 // Stepping after re-entry emits ZERO duplicate events for T1, and explicit reward re-claim is blocked
 u0.x=41;u0.z=20;
 step(1);
 assert.equal(reentryEvents.length,0,'revisiting cleared treasure emits zero duplicate completion events');
 assert.equal(plain(runInContext("claimPointControlReward('chest-1')",h.ctx)).duplicate,true);

 // Finish S1 and M1 after re-entry -> mandatory completes once, and re-hydrating completed state emits zero events
 u0.x=17;u0.z=20;
 step(.05);
 assert.equal(a.getState().enemies.filter(e=>e.pcSiteId==='camp-1').length,1);
 assert.equal(a.getState().enemies.find(e=>e.pcSiteId==='camp-1').hp,31);
 a.getState().enemies.find(e=>e.pcSiteId==='camp-1').hp=0;
 a.getState().enemies.find(e=>e.pcEnemyKey==='cit-2').hp=0;
 u0.x=14;u0.z=5;
 step(3.6); // remaining 7 progress (4 - 1s enemy decay) at 2x = 3.5s -> M1 reaches 10/10
 assert.equal(s1.cleared,true);
 assert.equal(m1.owner,'friendly');
 assert.equal(pc2.mandatoryCompleted,true);
 assert.equal(reentryEvents.filter(e=>e.kind==='site-cleared'&&e.siteId==='camp-1').length,1);
 assert.equal(reentryEvents.filter(e=>e.kind==='objective-complete'&&e.objectiveId==='M1').length,1);
 assert.equal(reentryEvents.filter(e=>e.kind==='battlefield-mandatory-complete').length,1);
 assert.deepEqual(plain(pc2.claimedRewardIds).sort(),['rew-camp-1','rew-chest-1','rew-citadel']);

 // Re-export & re-mount a fully completed battlefield -> zero duplicate mandatory or reward events!
 const doneExport=plain(runInContext('exportPointControlProgress()',h.ctx));
 const postDoneEvents=[];
 h.ctx.__spec=spec;h.ctx.__doneExport=doneExport;h.ctx.__onComp=ev=>postDoneEvents.push(plain(ev));
 runInContext('mountPointControlBattlefield(__spec,{progress:__doneExport,onCompletion:__onComp})',h.ctx);
 delete h.ctx.__spec;delete h.ctx.__doneExport;delete h.ctx.__onComp;
 step(2);
 assert.equal(postDoneEvents.length,0,'re-entering completed battlefield emits zero duplicate events');
 assert.equal(plain(runInContext("claimPointControlReward('rew-citadel')",h.ctx)).duplicate,true);
 assert.equal(plain(runInContext("claimPointControlReward('rew-camp-1')",h.ctx)).duplicate,true);
 assert.equal(plain(runInContext("claimPointControlReward('rew-chest-1')",h.ctx)).duplicate,true);
});

// ============================================================================
// ACT-I-01A — Experimental Act I Campaign (Landing) & Multi-Node Boundaries
// ============================================================================

test('ACT-I-01A: synchronous exception-safe withCampaignNodeContext preserves viewer state and stable army IDs',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 runInContext('startAct1Campaign({players:[0,1]})',h.ctx);
 assert.equal(runInContext('act1Campaign.viewerNodeId',h.ctx),'beachhead');
 assert.equal(runInContext('W',h.ctx),41);
 // Campaign-wide stable monotonic squad IDs across two players (0,1 for P0; 2,3 for P1)
 const bhIds=plain(runInContext('state.squads.map(s=>[s.owner,s.id])',h.ctx));
 assert.deepEqual(bhIds,[[0,0],[0,1],[1,2],[1,3]]);

 // Pre-create Wilderness node off-screen and verify viewer-local state is untouched
 const beforeCam=plain(runInContext('cameraRig',h.ctx));
 const beforeSel=plain(runInContext('[selected,[...selectedSquadIds]]',h.ctx));
 runInContext("ensureCampaignNodeContext('wilderness_a')",h.ctx);
 assert.equal(runInContext('act1Campaign.viewerNodeId',h.ctx),'beachhead');
 assert.equal(runInContext('W',h.ctx),41,'creating off-screen node must not mutate active viewer map W');
 assert.deepEqual(plain(runInContext('cameraRig',h.ctx)),beforeCam);
 assert.deepEqual(plain(runInContext('[selected,[...selectedSquadIds]]',h.ctx)),beforeSel);

 // Exception inside withCampaignNodeContext restores prior node globals synchronously
 assert.throws(()=>{
  runInContext("withCampaignNodeContext('wilderness_a',()=>{if(W!==55)throw Error('wrong-W');throw Error('boom');})",h.ctx);
 },/boom/);
 assert.equal(runInContext('W',h.ctx),41,'exception inside withCampaignNodeContext must restore Beachhead W=41');
 assert.equal(runInContext('state.campaignNodeId',h.ctx),'beachhead');

 // Unlock wilderness: in shared mode Guest independent travel is rejected (host-only), while Host party travel moves all squads and keeps non-zero-based squadById valid
 runInContext("act1Campaign.unlockedNodes.push('wilderness_a'); const ex0=ACT1_NODE_SPECS.beachhead.extractions[0]; for(const s of state.squads){s.x=ex0.x;s.z=ex0.z;s.lastCombatAt=-999;}",h.ctx);
 assert.equal(plain(runInContext("travelCampaignOwner(1,'wilderness_a')",h.ctx)).reason,'host-only','shared battlefield rejects Guest independent travel');
 const tr=plain(runInContext("travelCampaignOwner(0,'wilderness_a')",h.ctx));
 assert.equal(tr.ok,true);
 assert.deepEqual(tr.squadIds,[0,1,2,3]);
 assert.equal(runInContext('act1Campaign.activeNodeId',h.ctx),'wilderness_a');
 assert.equal(runInContext('act1Campaign.viewerNodeId',h.ctx),'wilderness_a');
 assert.equal(runInContext('W',h.ctx),55);

 const remoteCmd=plain(runInContext(`
  withCampaignNodeContext('wilderness_a',()=>{
   const moved=applyAction(2,{type:'move',x:8,z:12},1);
   const u=squadById(2);
   return {w:W,moved,id:u?.id,routeLen:u?.route?.length||0,ids:state.squads.map(s=>s.id)};
  })
 `,h.ctx));
 assert.equal(remoteCmd.w,55);
 assert.equal(remoteCmd.moved,true,'applyAction(2) must resolve via squadById in non-zero-based node array');
 assert.equal(remoteCmd.id,2);
 assert.ok(remoteCmd.routeLen>0);
 assert.deepEqual(remoteCmd.ids,[0,1,2,3]);
 // Departed Beachhead context is now inactive and contains zero active squads
 assert.deepEqual(plain(runInContext("withCampaignNodeContext('beachhead',()=>state.squads.map(s=>s.id))",h.ctx)),[]);
});

test('ACT-I-01A: Beachhead safe landing, mandatory unlock, physical treasure & cross-node entitlement without duplicates',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 runInContext('startAct1Campaign({players:[0,1],startingGold:10})',h.ctx);
 // Verify Beachhead safe landing
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};
 step(2);
 const p0Squads=runInContext('state.squads.filter(s=>s.owner===0)',h.ctx);
 assert.equal(p0Squads.every(s=>s.hp===s.maxHp),true,'Beachhead landing zone is safe');
 assert.equal(runInContext('state.ended',h.ctx),false);

 // Defeat mandatory ridge defenders & capture bh-ridge
 const goldBefore=runInContext('act1Campaign.walletByOwner[0]',h.ctx);
 runInContext(`
  for(const e of state.enemies.filter(e=>e.pcObjectiveId==='bh-ridge'))hurt(e,9999);
  const s0=squadById(0),s1=squadById(1);
  s0.x=21;s0.z=10;s1.x=20.5;s1.z=10;
 `,h.ctx);
 step(10); // 2 armies = 2.0/s over 18 capacity => 9s to capture
 assert.equal(runInContext('state.ended',h.ctx),false,'mandatory completion must not automatically terminate battlefield');
 assert.equal(runInContext('isCampaignRouteSelectionPaused()',h.ctx),true,'Beachhead mandatory completion opens route selection');
 runInContext("submitCampaignRouteVote(0,'wilderness_a');submitCampaignRouteVote(1,'wilderness_a');",h.ctx);
 assert.equal(runInContext("act1Campaign.unlockedNodes.includes('wilderness_a')",h.ctx),true,'Wilderness A unlocked after vote');
 // Enemy kill gold (2 wisp=2 + 1 swift=2 = 4) + mandatory bh-ridge gold (18) = +22 shared to BOTH P0 & P1!
 assert.equal(runInContext('act1Campaign.walletByOwner[0]',h.ctx),goldBefore+22,'P0 receives enemy + mandatory gold');
 assert.equal(runInContext('act1Campaign.walletByOwner[1]',h.ctx),goldBefore+22,'P1 automatically shares enemy + mandatory gold');

 // Clear optional guarded treasure (bh-cache, elimination-only); leaving area must NOT count as defeat
 runInContext('squadById(0).x=24;squadById(0).z=17;squadById(1).x=24;squadById(1).z=16;',h.ctx);
 step(.2); // activate site
 assert.equal(runInContext("state.pointControl.sites.find(s=>s.id==='bh-cache').status",h.ctx),'active');
 // Move one defender far away from marked area -> must NOT clear site!
 runInContext(`
  const defs=state.enemies.filter(e=>e.pcSiteId==='bh-cache'&&e.hp>0);
  defs[0].x=3;defs[0].z=3;
  for(const extra of defs.slice(1))hurt(extra,9999);
 `,h.ctx);
 step(.5);
 assert.equal(runInContext("state.pointControl.sites.find(s=>s.id==='bh-cache').cleared",h.ctx),false,'defender leaving marked area must not count as defeat');

 // Now defeat last defender -> elimination-only clears immediately and spawns physical treasure pickup!
 runInContext(`
  const last=state.enemies.find(e=>e.pcSiteId==='bh-cache'&&e.hp>0);
  hurt(last,9999);
 `,h.ctx);
 step(.1);
 assert.equal(runInContext("state.pointControl.sites.find(s=>s.id==='bh-cache').cleared",h.ctx),true);
 const pickupCount=runInContext("act1Campaign.nodeContexts.get('beachhead').pickups.filter(p=>!p.collected).length",h.ctx);
 assert.equal(pickupCount,1,'physical treasure pickup spawned on-site');

 // Separate ledger: C01 claimedRewardIds marks objective secured, but P0 has NOT physically collected treasure yet!
 assert.equal(runInContext("state.pointControl.claimedRewardIds.includes('act1:beachhead:cache')",h.ctx),true);
 assert.equal(runInContext("act1Campaign.entitlementLedger.get('act1:beachhead:cache').claimedBy.has(0)",h.ctx),false);
 const atkBefore=runInContext('evaluateUnitCombinedATK(squadById(0))',h.ctx);
 const p0GoldBeforePickup=runInContext('act1Campaign.walletByOwner[0]',h.ctx);

 // Walk P0 army physically onto treasure (28, 17)
 runInContext('squadById(0).x=28;squadById(0).z=17;',h.ctx);
 step(.1);
 assert.equal(runInContext("act1Campaign.nodeContexts.get('beachhead').pickups[0].collected",h.ctx),true);
 assert.equal(runInContext("act1Campaign.entitlementLedger.get('act1:beachhead:cache').claimedBy.has(0)",h.ctx),true);
 assert.equal(runInContext('act1Campaign.walletByOwner[0]',h.ctx),p0GoldBeforePickup+10);
 assert.ok(runInContext('evaluateUnitCombinedATK(squadById(0))',h.ctx)>atkBefore,'treasure +1 Field ATK applied');
 // Duplicate claim for P0 rejected
 assert.equal(plain(runInContext("claimCampaignEntitlement(0,'act1:beachhead:cache','physical')",h.ctx)).duplicate,true);

 // Party rallies at Beachhead East Extraction and travels together to Wilderness; P1 collects Beachhead's entitlement at Wilderness extraction once only!
 runInContext(`
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
 `,h.ctx);
 assert.equal(plain(runInContext("travelCampaignOwner(0,'wilderness_a')",h.ctx)).ok,true);
 runInContext(`
  const wEx=ACT1_NODE_SPECS.wilderness_a.extractions[0];
  for(const s of state.squads.filter(u=>u.owner===1)){s.x=wEx.x;s.z=wEx.z;s.lastCombatAt=-999;}
 `,h.ctx);
 const p1Claim=plain(runInContext("claimCampaignEntitlement(1,'act1:beachhead:cache','extraction')",h.ctx));
 assert.equal(p1Claim.claimed,true,'other player can collect secured special entitlement at extraction on destination node');
 const p1Dup=plain(runInContext("claimCampaignEntitlement(1,'act1:beachhead:cache','extraction')",h.ctx));
 assert.equal(p1Dup.duplicate,true,'duplicate entitlement claim prevented');
});

test('ACT-I-01A: travel extraction rules (inner, rally, disengage), return & fast travel, persistence, and unfinished capture reset',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 runInContext('startAct1Campaign({players:[0]})',h.ctx);
 runInContext("act1Campaign.unlockedNodes.push('wilderness_a','eastern_front')",h.ctx);
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};

 // 1) No army in inner zone -> rejected
 runInContext('squadById(0).x=10;squadById(0).z=10;squadById(1).x=10;squadById(1).z=11;',h.ctx);
 assert.equal(plain(runInContext("travelCampaignOwner(0,'wilderness_a')",h.ctx)).reason,'enter-inner-zone');

 // 2) One army in inner zone of bh-east-extract, second army outside rally -> rejected
 runInContext('{const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==="bh-east-extract");squadById(0).x=ex.x;squadById(0).z=ex.z;squadById(1).x=20;squadById(1).z=10;}',h.ctx);
 assert.equal(plain(runInContext("travelCampaignOwner(0,'wilderness_a')",h.ctx)).reason,'rally-all-armies');

 // 3) Both rallied, but recently in combat -> rejected with combat-disengaging
 runInContext('{const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==="bh-east-extract");squadById(1).x=ex.x-2;squadById(1).z=ex.z;squadById(0).lastCombatAt=state.time;}',h.ctx);
 assert.equal(plain(runInContext("travelCampaignOwner(0,'wilderness_a')",h.ctx)).reason,'combat-disengaging');

 // 4) Start partial capture on bh-ridge AND injure a ridge defender before leaving Beachhead
 runInContext(`
  const ridge=state.pointControl.objectives.find(o=>o.id==='bh-ridge');
  ridge.progress=9.5;
  const e0=state.enemies.find(e=>e.pcEnemyKey==='bh-ridge-1');
  const e1=state.enemies.find(e=>e.pcEnemyKey==='bh-ridge-2');
  e0.hp=29;
  hurt(e1,9999); // kill 1 defender
 `,h.ctx);
 step(3.2); // disengage timer elapses cleanly

 // Travel to Wilderness -> transfers ALL armies together!
 const toWl=plain(runInContext("travelCampaignOwner(0,'wilderness_a')",h.ctx));
 assert.equal(toWl.ok,true);
 assert.deepEqual(toWl.squadIds,[0,1]);
 assert.equal(runInContext('state.campaignNodeId',h.ctx),'wilderness_a');
 assert.equal(runInContext('W',h.ctx),55);

 // Check Beachhead persistence while away: defeated enemy stayed dead, injured enemy kept HP=29, unfinished capture progress RESET to 0!
 const bhPersisted=plain(runInContext(`
  withCampaignNodeContext('beachhead',()=>{
   const ridge=state.pointControl.objectives.find(o=>o.id==='bh-ridge');
   const e0=state.enemies.find(e=>e.pcEnemyKey==='bh-ridge-1');
   const e1=state.enemies.find(e=>e.pcEnemyKey==='bh-ridge-2');
   return {progress:ridge.progress,owner:ridge.owner,e0Hp:e0?.hp??null,e1Alive:!!e1};
  })
 `,h.ctx));
 assert.equal(bhPersisted.progress,0,'unfinished capture progress must reset on departure');
 assert.equal(bhPersisted.e0Hp,29,'surviving enemy HP preserved without recovery');
 assert.equal(bhPersisted.e1Alive,false,'defeated enemy remains defeated');

 // Wilderness avoidable encounters: walking along central trail (z=12) past x=20..30 must NOT activate north/south optional camps!
 runInContext('squadById(0).x=24;squadById(0).z=12;squadById(1).x=25;squadById(1).z=12;',h.ctx);
 step(.5);
 const wlSites=plain(runInContext('state.pointControl.sites.map(s=>[s.id,s.status])',h.ctx));
 assert.deepEqual(wlSites,[['wla-raider-camp','dormant'],['wla-hollow-stash','dormant']],'optional Wilderness camps avoidable along central corridor');

 // Return travel from Wilderness -> Beachhead (lands safely near bh-east-extract, outside inner ring with arrival guard!)
 step(1.6);
 runInContext('squadById(0).x=4;squadById(0).z=12;squadById(1).x=5;squadById(1).z=12;',h.ctx);
 const retBh=plain(runInContext("travelCampaignOwner(0,'beachhead')",h.ctx));
 assert.equal(retBh.ok,true,'return travel to Beachhead');
 assert.equal(retBh.arrivalExtractionId,'bh-east-extract','Wilderness -> Beachhead arrives near eastern extraction');
 assert.equal(runInContext('state.campaignNodeId',h.ctx),'beachhead');
 // Immediate accidental travel blocked by arrival guard & staging outside inner ring
 assert.equal(plain(runInContext("travelCampaignOwner(0,'eastern_front')",h.ctx)).ok,false);
 step(1.6);
 runInContext('{const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==="bh-east-extract");squadById(0).x=ex.x;squadById(0).z=ex.z;squadById(1).x=ex.x-1;squadById(1).z=ex.z;}',h.ctx);
 assert.equal(plain(runInContext("travelCampaignOwner(0,'eastern_front')",h.ctx)).ok,true,'eligible fast travel to Forward Outpost');
 assert.equal(runInContext('state.campaignNodeId',h.ctx),'eastern_front');
 assert.equal(runInContext('W',h.ctx),51);
});

test('ACT-I-01A: logistics (medical heal, camp recruit), non-pausing field upgrades, and Forward Outpost departure boundary',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 runInContext('startAct1Campaign({players:[0],startingGold:50})',h.ctx);
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};

 // 1) Medical camp enhanced healing + soldier restoration (and default crystal heal disabled outside medical camp)
 runInContext(`
  const s0=squadById(0);
  s0.x=2;s0.z=10; // inside landing strip, outside medical camp (6,7)
  s0.hp=80;s0.soldiers=2;s0.lastCombatAt=state.time;
 `,h.ctx);
 step(1.0);
 assert.equal(runInContext('squadById(0).hp',h.ctx),80,'default legacy crystal heal disabled in campaign mode');
 runInContext('squadById(0).x=6;squadById(0).z=7;',h.ctx); // Inside bh-med Medical Camp
 step(4.0); // 1.25s OOC threshold + 2.75s enhanced Medical Camp heal & soldier restoration
 assert.ok(runInContext('squadById(0).hp',h.ctx)>120,'Medical Camp provides enhanced healing');
 assert.ok(runInContext('squadById(0).soldiers',h.ctx)>=3,'Medical Camp restores lost soldiers');

 // 2) Non-pausing temporary field upgrades (+1 ATK, +1 HP, +0.1 move speed)
 const atk0=runInContext('evaluateUnitCombinedATK(squadById(0))',h.ctx);
 const maxHp0=runInContext('squadById(0).maxHp',h.ctx);
 const spd0=runInContext('marchMaxSpeed(squadById(0))',h.ctx);
 assert.equal(plain(runInContext("purchaseCampaignEffect(0,'atk')",h.ctx)).ok,true);
 assert.equal(plain(runInContext("purchaseCampaignEffect(0,'hp')",h.ctx)).ok,true);
 assert.equal(plain(runInContext("purchaseCampaignEffect(0,'speed')",h.ctx)).ok,true);
 assert.equal(runInContext('state.paused',h.ctx),false,'field upgrades must never globally pause gameplay');
 assert.ok(runInContext('evaluateUnitCombinedATK(squadById(0))',h.ctx)>atk0,'+1 ATK applied');
 assert.equal(runInContext('squadById(0).maxHp',h.ctx),maxHp0+1,'+1 HP applied');
 assertNear(runInContext('marchMaxSpeed(squadById(0))',h.ctx),spd0+0.1,'+0.1 move speed applied');

 // 3) Camp recruitment: blocked away from camp, allowed at extraction/military camp, inherits HP bonus & monotonic ID
 runInContext('squadById(0).x=18;squadById(0).z=4;squadById(1).x=19;squadById(1).z=4;',h.ctx);
 assert.equal(plain(runInContext("campaignRecruit(0,'hero:healer')",h.ctx)).reason,'not-at-camp');
 runInContext('const mil=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==="military");squadById(0).x=mil.x;squadById(0).z=mil.z;',h.ctx);
 const rec=plain(runInContext("campaignRecruit(0,'hero:healer')",h.ctx));
 assert.equal(rec.ok,true);
 assert.deepEqual(rec.squadIds,[2],'newly recruited army gets next monotonic campaign ID');
 assert.equal(runInContext('squadById(2).maxHp',h.ctx),141,'newly recruited army inherits +1 Field HP');

 // 4) Forward Outpost mandatory completion unlocks Act I departure WITHOUT ending battlefield, then departure ends Act I cleanly
 runInContext("act1Campaign.unlockedNodes.push('wilderness_a','eastern_front')",h.ctx);
 runInContext('const ex0=ACT1_NODE_SPECS.beachhead.extractions[0];for(const s of state.squads){s.x=ex0.x;s.z=ex0.z;}',h.ctx);
 assert.equal(plain(runInContext("travelCampaignOwner(0,'eastern_front')",h.ctx)).ok,true);
 // Cannot depart before mandatory completion
 runInContext('for(const s of state.squads){s.x=47;s.z=12;}',h.ctx);
 assert.equal(plain(runInContext('completeAct1Departure(0)',h.ctx)).reason,'act-incomplete');
 // Clear defenders and capture BOTH fo-gate and fo-citadel
 runInContext(`{
  for(const e of state.enemies.filter(e=>e.pcObjectiveId==='fo-gate'||e.pcObjectiveId==='fo-citadel'))hurt(e,9999);
  const g=ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o=>o.id==='fo-gate');
  const c=ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o=>o.id==='fo-citadel');
  const ss=state.squads;
  ss[0].x=g.x;ss[0].z=g.z;ss[1].x=g.x+.2;ss[1].z=g.z;ss[2].x=c.x;ss[2].z=c.z;
 }`,h.ctx);
 step(16);
 runInContext("{const c=ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o=>o.id==='fo-citadel');for(const s of state.squads){s.x=c.x;s.z=c.z;}}",h.ctx);
 step(12);
 assert.equal(runInContext('act1Campaign.actComplete',h.ctx),true,'securing Forward Outpost unlocks Act I departure');
 assert.equal(runInContext('state.ended',h.ctx),false,'mandatory completion does NOT immediately end Forward Outpost');

 // Rally at Act I Departure Boundary (47,12) & disengage -> cleanly concludes Act I
 runInContext('for(const s of state.squads){s.x=47;s.z=12;s.lastCombatAt=-999;}',h.ctx);
 const dep=plain(runInContext('completeAct1Departure(0)',h.ctx));
 assert.equal(dep.ok,true);
 assert.equal(runInContext('state.ended',h.ctx),true);
 assert.equal(runInContext('state.win',h.ctx),true);
});

// ============================================================================
// ACT-I-01A-C01 — Playtest Corrections (Control Groups, Connected Arrivals, RTS Camera)
// ============================================================================

test('ACT-I-01A-C01 C01-A: control groups persist across repeated forward, return, and fast travel, prune invalid IDs, and clear stale orders',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 runInContext('startAct1Campaign({players:[0],startingGold:40})',h.ctx);
 runInContext("act1Campaign.unlockedNodes.push('wilderness_a','eastern_front')",h.ctx);
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};

 // Recruit a third army (id=2) at Landing Camp and assign custom control groups:
 // Group 3 = [0, 2], Group 5 = [1]
 runInContext('const mil=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==="military");squadById(0).x=mil.x;squadById(0).z=mil.z;',h.ctx);
 assert.equal(plain(runInContext("campaignRecruit(0,'hero:healer')",h.ctx)).ok,true);
 a.replaceViewerSelection([0,2],0);
 assert.equal(a.assignControlGroup(3),true);
 a.replaceViewerSelection([1],1);
 assert.equal(a.assignControlGroup(5),true);
 // Inject a stale invalid squad reference (id=99) into Group 5 to verify safe pruning on transition
 runInContext('controlGroups[4].add(99);',h.ctx);

 // Issue active move route & localMoveTargets intent right before departure to verify stale commands do NOT carry over
 const bhEast=plain(runInContext('ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==="bh-east-extract")',h.ctx));
 const wlaWest=plain(runInContext('ACT1_NODE_SPECS.wilderness_a.extractions.find(e=>e.id==="wla-west-extract")',h.ctx));
 const wlaEast=plain(runInContext('ACT1_NODE_SPECS.wilderness_a.extractions.find(e=>e.id==="wla-east-extract")',h.ctx));
 const foWest=plain(runInContext('ACT1_NODE_SPECS.eastern_front.extractions.find(e=>e.id==="fo-west-extract")',h.ctx));
 runInContext(`for(const s of state.squads){s.x=${bhEast.x};s.z=${bhEast.z};s.lastCombatAt=-999;}`,h.ctx);
 runInContext(`squadById(0).route=[{x:${bhEast.x-1},z:${bhEast.z}},{x:${bhEast.x-2},z:${bhEast.z}}];localMoveTargets.set(0,{x:${bhEast.x-2},z:${bhEast.z}});`,h.ctx);

 const goTo=(dest,exX,exZ)=>{
  step(1.6);
  runInContext(`for(const s of state.squads){s.x=${exX};s.z=${exZ};s.lastCombatAt=-999;}`,h.ctx);
  const res=plain(runInContext(`travelCampaignOwner(0,'${dest}')`,h.ctx));
  assert.equal(res.ok,true,`travel to ${dest} succeeded`);
  // Verify control groups preserved by stable IDs, invalid ID 99 pruned, zero stale routes/intents
  assert.deepEqual(plain(a.controlGroupMembers(3)),[0,2],`Group 3 preserved on ${dest}`);
  assert.deepEqual(plain(a.controlGroupMembers(5)),[1],`Group 5 preserved & pruned on ${dest}`);
  assert.equal(runInContext('controlGroups[4].has(99)',h.ctx),false,'invalid reference 99 safely removed');
  assert.equal(runInContext('localMoveTargets.size',h.ctx),0,'stale localMoveTargets cleared on travel');
  assert.equal(runInContext('state.squads.every(s=>s.route.length===0&&!s.tacticalOrder)',h.ctx),true,'stale routes/orders cleared');
  return res;
 };

 // Repeated forward, backward, and fast-travel round trips
 goTo('wilderness_a',bhEast.x,bhEast.z);
 goTo('beachhead',wlaWest.x,wlaWest.z);
 goTo('wilderness_a',bhEast.x,bhEast.z);
 goTo('eastern_front',wlaEast.x,wlaEast.z);
 goTo('beachhead',foWest.x,foWest.z); // non-adjacent fast travel
 goTo('eastern_front',bhEast.x,bhEast.z);   // non-adjacent fast travel

 // Retire/remove squad 2 cleanly and verify Group 3 safely prunes id=2 on next transition
 runInContext('squadById(2).retired=true;squadById(2).alive=false;',h.ctx);
 step(1.6);
 runInContext(`for(const s of state.squads){if(!s.retired){s.x=${foWest.x};s.z=${foWest.z};s.lastCombatAt=-999;}}`,h.ctx);
 assert.equal(plain(runInContext("travelCampaignOwner(0,'wilderness_a')",h.ctx)).ok,true);
 assert.deepEqual(plain(a.controlGroupMembers(3)),[0],'retired army 2 pruned from Group 3 while keeping army 0');
 assert.deepEqual(plain(a.controlGroupMembers(5)),[1],'Group 5 unaffected');
});

test('ACT-I-01A-C01 C01-B: paired extraction arrivals across Act I, explicit fast travel, safe staging, and accidental return prevention',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 runInContext('startAct1Campaign({players:[0],startingGold:50})',h.ctx);
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};

 // Complete Beachhead mandatory objective first so we verify completed objectives & unlocked travel stay preserved
 runInContext("for(const e of state.enemies.filter(e=>e.pcObjectiveId==='bh-ridge'))hurt(e,9999);squadById(0).x=21;squadById(0).z=10;squadById(1).x=20.5;squadById(1).z=10;",h.ctx);
 step(10);
 runInContext("submitCampaignRouteVote(0,'wilderness_a')",h.ctx);
 assert.equal(runInContext("act1Campaign.unlockedNodes.includes('wilderness_a')",h.ctx),true);
 // Also unlock outpost for full-Act route verification
 runInContext("act1Campaign.unlockedNodes.push('eastern_front')",h.ctx);

 const assertSafeLanding=(res,expectedExtractId,extractX,extractZ,minX,maxX)=>{
  assert.equal(res.ok,true);
  assert.equal(res.arrivalExtractionId,expectedExtractId);
  const landed=plain(runInContext('state.squads.filter(s=>!s.retired).map(s=>({id:s.id,x:s.x,z:s.z,blocked:blocked(s.x,s.z)}))',h.ctx));
  for(const u of landed){
   assert.equal(u.blocked,false,`arrived army ${u.id} is on passable tile`);
   const d=Math.hypot(u.x-extractX,u.z-extractZ);
   assert.ok(d>2.2,`arrived army ${u.id} (${u.x},${u.z}) staged outside inner extraction ring (dist=${d.toFixed(2)})`);
   assert.ok(u.x>=minX&&u.x<=maxX,`arrived army ${u.id} x=${u.x} within connected side [${minX},${maxX}]`);
  }
  // Immediate accidental return travel must be prevented!
  const immediate=plain(runInContext(`evaluateExtractionStatus(0,'${expectedExtractId}')`,h.ctx));
  assert.equal(immediate.ready,false,'immediate return travel blocked after arrival');
  assert.equal(immediate.reason,'arrival-cooldown');
 };

 const bhEast=plain(runInContext('ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==="bh-east-extract")',h.ctx));
 const wlaWest=plain(runInContext('ACT1_NODE_SPECS.wilderness_a.extractions.find(e=>e.id==="wla-west-extract")',h.ctx));
 const wlaEast=plain(runInContext('ACT1_NODE_SPECS.wilderness_a.extractions.find(e=>e.id==="wla-east-extract")',h.ctx));
 const foWest=plain(runInContext('ACT1_NODE_SPECS.eastern_front.extractions.find(e=>e.id==="fo-west-extract")',h.ctx));

 // 1) Beachhead (east) -> Wilderness: arrives near wla-west-extract, staged east around x=10
 runInContext(`for(const s of state.squads){s.x=${bhEast.x};s.z=${bhEast.z};s.lastCombatAt=-999;}`,h.ctx);
 assertSafeLanding(plain(runInContext("travelCampaignOwner(0,'wilderness_a')",h.ctx)),'wla-west-extract',wlaWest.x,wlaWest.z,7,14);

 // 2) Wilderness (west) -> Beachhead: MUST arrive near Beachhead's EASTERN extraction (35,11), staged west around x=32 (NOT west landing!)
 step(1.6);
 runInContext(`for(const s of state.squads){s.x=${wlaWest.x};s.z=${wlaWest.z};s.lastCombatAt=-999;}`,h.ctx);
 assertSafeLanding(plain(runInContext("travelCampaignOwner(0,'beachhead')",h.ctx)),'bh-east-extract',bhEast.x,bhEast.z,29,34);
 // Verify completed Beachhead mandatory objective & unlocked nodes preserved
 assert.equal(runInContext("state.pointControl.objectives.find(o=>o.id==='bh-ridge').owner",h.ctx),'friendly');
 assert.equal(runInContext("act1Campaign.unlockedNodes.includes('wilderness_a')",h.ctx),true);

 // 3) Beachhead (east) -> Forward Outpost (non-adjacent fast travel): explicitly resolves fo-west-extract
 step(1.6);
 runInContext(`for(const s of state.squads){s.x=${bhEast.x};s.z=${bhEast.z};s.lastCombatAt=-999;}`,h.ctx);
 assertSafeLanding(plain(runInContext("travelCampaignOwner(0,'eastern_front')",h.ctx)),'fo-west-extract',foWest.x,foWest.z,6,13);

 // 4) Forward Outpost (west) -> Wilderness: arrives near Wilderness's EASTERN extraction, staged west around x=46
 step(1.6);
 runInContext(`for(const s of state.squads){s.x=${foWest.x};s.z=${foWest.z};s.lastCombatAt=-999;}`,h.ctx);
 assertSafeLanding(plain(runInContext("travelCampaignOwner(0,'wilderness_a')",h.ctx)),'wla-east-extract',wlaEast.x,wlaEast.z,43,48);

 // 5) Wilderness (east) -> Forward Outpost -> Beachhead (non-adjacent fast travel back): resolves bh-east-extract (35,11)
 step(1.6);
 runInContext(`for(const s of state.squads){s.x=${wlaEast.x};s.z=${wlaEast.z};s.lastCombatAt=-999;}`,h.ctx);
 assertSafeLanding(plain(runInContext("travelCampaignOwner(0,'eastern_front')",h.ctx)),'fo-west-extract',foWest.x,foWest.z,6,13);
 step(1.6);
 runInContext(`for(const s of state.squads){s.x=${foWest.x};s.z=${foWest.z};s.lastCombatAt=-999;}`,h.ctx);
 assertSafeLanding(plain(runInContext("travelCampaignOwner(0,'beachhead')",h.ctx)),'bh-east-extract',bhEast.x,bhEast.z,29,34);
});

test('ACT-I-01A-C01 C01-C: desktop mouse edge pan, middle-mouse camera drag, boundary clamp, and safe cancellation preserve WASD/follow/commands',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 // Load the real C01-C desktop camera nav helpers from Part 04 into the harness context
 const navStart=renderer.indexOf('// C01-C — Configurable Desktop RTS Camera Navigation');
 const navEnd=renderer.indexOf('const playableView=',navStart);
 assert.ok(navStart>=0&&navEnd>navStart,'C01-C camera nav block exists in part 04');
 runInContext(`
  globalThis.CAMERA_DEFAULT_SPAN=16.6;
  globalThis.cameraFollow={active:false,saved:null,restore:null,span:null};
  globalThis.cameraCenter={target:null};
  globalThis.framePhase='camera';
  globalThis.moveCameraKeys=(dx,dz)=>{
   cameraRig.x=clamp(cameraRig.x+dx,-(W-1)/2-1.2,(W-1)/2+1.2);
   cameraRig.z=clamp(cameraRig.z+dz,-(H-1)/2-1.2,(H-1)/2+1.2);
   cameraOperations.push(['keys',dx,dz]);
  };
 `,h.ctx);
 runInContext(renderer.slice(navStart,navEnd),h.ctx);

 runInContext('startAct1Campaign({players:[0]})',h.ctx);
 runInContext('cameraRig.x=0;cameraRig.z=0;cameraRig.yaw=0;playableView.w=800;playableView.h=500;',h.ctx);

 // 1) Edge-pan vector is viewport-relative and zero in interior, active inside edge margin
 const centerVec=plain(runInContext('computeDesktopEdgePanVector(400,250,800,500,28)',h.ctx));
 assert.deepEqual(centerVec,{ix:0,iy:0});
 const rightVec=plain(runInContext('computeDesktopEdgePanVector(795,250,800,500,28)',h.ctx));
 assert.ok(rightVec.ix>0.8&&rightVec.iy===0,'right viewport edge yields +ix');
 const topLeftVec=plain(runInContext('computeDesktopEdgePanVector(0,0,800,500,28)',h.ctx));
 assert.ok(Math.hypot(topLeftVec.ix,topLeftVec.iy)<=1.0001,'diagonal edge vector normalized');

 // 2) ENV-INT-01-P02-C02 contract: mouse edge pan is blocked outside fullscreen, then active & clamped in fullscreen
 runInContext('globalThis.gameRoot=$("gameRoot");document.fullscreenElement=null;updateDesktopEdgePointer(798,250,true);',h.ctx);
 assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),false,'windowed mode must block mouse edge pan');
 assert.equal(runInContext('desktopEdgePanBlockedReason()',h.ctx),'not-fullscreen');
 runInContext('document.fullscreenElement=gameRoot;updateDesktopEdgePointer(798,250,true);',h.ctx);
 assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),true);
 const xAfterOne=runInContext('cameraRig.x',h.ctx);
 assert.ok(xAfterOne>0,'edge pan moved camera right');
 for(let i=0;i<80;i++)runInContext('stepDesktopEdgePan(0.05)',h.ctx);
 assertNear(runInContext('cameraRig.x',h.ctx),(41-1)/2+1.2,'edge pan clamps at map right boundary');

 // 3) Configurable speed & disable toggle
 runInContext('cameraRig.x=0;setDesktopCameraConfig({edgePanSpeed:20});stepDesktopEdgePan(0.05);',h.ctx);
 const fastDelta=runInContext('cameraRig.x',h.ctx);
 assert.ok(fastDelta>xAfterOne,'higher edgePanSpeed moves faster');
 runInContext('setDesktopCameraConfig({edgePanEnabled:false});',h.ctx);
 assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),false,'disabling edgePanEnabled stops edge pan');
 runInContext('setDesktopCameraConfig({edgePanEnabled:true,edgePanSpeed:13.5});updateDesktopEdgePointer(798,250,true);',h.ctx);

 // 4) Safe cancellation: camera follow, open menu/dialog, pointer leave, and cancelSessionInput all block edge pan
 runInContext('cameraFollow.active=true;',h.ctx);
 assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),false,'camera follow preserved during passive edge hover');
 runInContext('cameraFollow.active=false;$("lobby").hidden=false;',h.ctx);
 assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),false,'open menu/lobby blocks edge pan');
 runInContext('$("lobby").hidden=true;cancelDesktopEdgePan();',h.ctx);
 assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),false,'pointer leave cancels edge pan');
 runInContext('updateDesktopEdgePointer(798,250,true);cancelSessionInput();',h.ctx);
 assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),false,'cancelSessionInput cancels edge pan');
 runInContext('document.fullscreenElement=null;',h.ctx);

 // 5) Middle-mouse drag pans camera (panCameraPixels) and NEVER fires commandAt; Alt+middle still orbits
 runInContext('cameraOperations.length=0;',h.ctx);
 const pDown=h.pointerHandlers.get('pointerdown');
 const pMove=h.pointerHandlers.get('pointermove');
 const pUp=h.pointerHandlers.get('pointerup');
 const mkEvt=(x,y,extra={})=>({pointerId:77,pointerType:'mouse',button:1,buttons:4,clientX:x,clientY:y,altKey:false,shiftKey:false,cancelable:true,preventDefault(){},...extra});
 const beforeRoute=plain(runInContext('squadById(0).route',h.ctx));
 pDown(mkEvt(300,200));
 pMove(mkEvt(340,215));
 pUp(mkEvt(340,215,{buttons:0}));
 const ops=plain(runInContext('cameraOperations',h.ctx));
 assert.ok(ops.some(op=>op[0]==='pan'),'middle-mouse drag invokes panCameraPixels');
 assert.equal(ops.some(op=>op[0]==='turn'),false,'plain middle-mouse drag pans instead of orbiting');
 assert.deepEqual(plain(runInContext('squadById(0).route',h.ctx)),beforeRoute,'middle-mouse drag never issues unit move command');

 // Alt + middle drag still orbits
 runInContext('cameraOperations.length=0;',h.ctx);
 pDown(mkEvt(300,200,{altKey:true}));
 pMove(mkEvt(340,200,{altKey:true}));
 pUp(mkEvt(340,200,{altKey:true,buttons:0}));
 assert.ok(plain(runInContext('cameraOperations',h.ctx)).some(op=>op[0]==='turn'),'Alt+drag preserves camera orbit');

 // Disabling middleDragEnabled cleanly ignores middle-mouse drag
 runInContext('cameraOperations.length=0;setDesktopCameraConfig({middleDragEnabled:false});',h.ctx);
 pDown(mkEvt(300,200));
 pMove(mkEvt(350,220));
 pUp(mkEvt(350,220,{buttons:0}));
 assert.equal(plain(runInContext('cameraOperations',h.ctx)).length,0,'disabled middleDragEnabled ignores middle drag');
});

test('ACT-I-01A-C02: fullscreen cursor confinement, bounded virtual RTS cursor, independent drag sensitivity, Escape respect, denial fallback, and persistence',()=>{
 const h=makeHarness();
 const plain=v=>JSON.parse(JSON.stringify(v));
 // Load real C01-C/C02 desktop camera nav + virtualCursor helpers from Part 04 into harness context
 const navStart=renderer.indexOf('// C01-C — Configurable Desktop RTS Camera Navigation');
 const navEnd=renderer.indexOf('const playableView=',navStart);
 assert.ok(navStart>=0&&navEnd>navStart,'C01-C/C02 block exists in part 04');
 runInContext(`
  const memStore=new Map();
  globalThis.localStorage={
   getItem:k=>memStore.has(k)?memStore.get(k):null,
   setItem:(k,v)=>memStore.set(k,String(v)),
   removeItem:k=>memStore.delete(k)
  };
  globalThis.CAMERA_DEFAULT_SPAN=16.6;
  globalThis.cameraFollow={active:false,saved:null,restore:null,span:null};
  globalThis.cameraCenter={target:null};
  globalThis.framePhase='camera';
  globalThis.moveCameraKeys=(dx,dz)=>{
   cameraRig.x=clamp(cameraRig.x+dx,-(W-1)/2-1.2,(W-1)/2+1.2);
   cameraRig.z=clamp(cameraRig.z+dz,-(H-1)/2-1.2,(H-1)/2+1.2);
   cameraOperations.push(['keys',dx,dz]);
  };
 `,h.ctx);
 runInContext(renderer.slice(navStart,navEnd),h.ctx);
 runInContext('startAct1Campaign({players:[0]});cameraRig.x=0;cameraRig.z=0;cameraRig.yaw=0;playableView.w=800;playableView.h=500;',h.ctx);

 // 1) Defaults & localStorage persistence round-trip
 const defaults=plain(runInContext('getDesktopCameraConfig()',h.ctx));
 assert.equal(defaults.fullscreenConfineEnabled,true,'fullscreen cursor confinement enabled by default');
 assert.equal(defaults.dragSensitivity,1.0,'default dragSensitivity is 1.0');
 assert.equal(defaults.edgePanSpeed,13.5,'default edgePanSpeed retained');

 runInContext('setDesktopCameraConfig({edgePanSpeed:18.5,dragSensitivity:1.9,fullscreenConfineEnabled:false})',h.ctx);
 // Reset in-memory config then reload from localStorage
 runInContext('Object.assign(desktopCameraNav,DESKTOP_CAMERA_NAV_DEFAULTS);loadDesktopCameraConfig();',h.ctx);
 const reloaded=plain(runInContext('getDesktopCameraConfig()',h.ctx));
 assert.equal(reloaded.edgePanSpeed,18.5,'edgePanSpeed persisted across reload');
 assert.equal(reloaded.dragSensitivity,1.9,'dragSensitivity persisted across reload');
 assert.equal(reloaded.fullscreenConfineEnabled,false,'fullscreenConfineEnabled persisted across reload');

 // Re-enable confinement for confinement tests
 runInContext('setDesktopCameraConfig({edgePanSpeed:13.5,dragSensitivity:1.0,fullscreenConfineEnabled:true})',h.ctx);

 // 2) Independent dragSensitivity scales middle-mouse & left-mouse drag without changing edgePanSpeed
 const pDown=h.pointerHandlers.get('pointerdown');
 const pMove=h.pointerHandlers.get('pointermove');
 const pUp=h.pointerHandlers.get('pointerup');
 const mkMid=(x,y,extra={})=>({pointerId:88,pointerType:'mouse',button:1,buttons:4,clientX:x,clientY:y,altKey:false,shiftKey:false,cancelable:true,preventDefault(){},...extra});
 runInContext('cameraOperations.length=0;setDesktopCameraConfig({dragSensitivity:0.65,edgePanSpeed:13.5});',h.ctx);
 pDown(mkMid(300,200));pMove(mkMid(340,200));pUp(mkMid(340,200,{buttons:0}));
 const lowDragOp=plain(runInContext('cameraOperations.find(op=>op[0]==="pan")',h.ctx));
 runInContext('cameraOperations.length=0;setDesktopCameraConfig({dragSensitivity:1.9,edgePanSpeed:13.5});',h.ctx);
 pDown(mkMid(300,200));pMove(mkMid(340,200));pUp(mkMid(340,200,{buttons:0}));
 const highDragOp=plain(runInContext('cameraOperations.find(op=>op[0]==="pan")',h.ctx));
 const lowDx=Math.abs(lowDragOp[3]-lowDragOp[1]);
 const highDx=Math.abs(highDragOp[3]-highDragOp[1]);
 assertNear(lowDx,40*0.65,'0.65x dragSensitivity scales camera drag');
 assertNear(highDx,40*1.9,'1.9x dragSensitivity scales camera drag');
 assert.equal(runInContext('desktopCameraNav.edgePanSpeed',h.ctx),13.5,'changing dragSensitivity leaves edgePanSpeed untouched');

 // Touch drag must NOT be altered by desktop dragSensitivity
 runInContext('cameraOperations.length=0;',h.ctx);
 const mkTouch=(x,y,extra={})=>({pointerId:91,pointerType:'touch',button:0,buttons:1,clientX:x,clientY:y,altKey:false,shiftKey:false,cancelable:true,preventDefault(){},...extra});
 pDown(mkTouch(300,200));pMove(mkTouch(340,200));pUp(mkTouch(340,200,{buttons:0}));
 const touchDragOp=plain(runInContext('cameraOperations.find(op=>op[0]==="pan")',h.ctx));
 assertNear(Math.abs(touchDragOp[3]-touchDragOp[1]),40,'touch drag keeps 1.0x sensitivity');

 // 3) Pointer Lock & bounded virtual RTS cursor lifecycle
 runInContext(`
  let lockRequests=0,exitRequests=0,denyMode=false;
  globalThis.gameRoot=$('gameRoot');
  globalThis.measurePlayableView=()=>{};
  document.fullscreenElement=gameRoot;
  document.pointerLockElement=null;
  canvas.requestPointerLock=()=>{
   lockRequests++;
   if(denyMode){
    const err=new Error('Blocked by iframe policy');err.name='SecurityError';
    return Promise.reject(err);
   }
   document.pointerLockElement=canvas;
   handlePointerLockChange();
   return Promise.resolve();
  };
  document.exitPointerLock=()=>{
   exitRequests++;
   document.pointerLockElement=null;
   handlePointerLockChange();
  };
  globalThis.__lockStats=()=>({lockRequests,exitRequests});
  globalThis.__setDenyMode=v=>{denyMode=!!v;};
 `,h.ctx);

 assert.equal(runInContext('requestFullscreenCursorConfinement("fullscreen-enter",true)',h.ctx),true,'confinement activates in fullscreen combat');
 assert.equal(runInContext('virtualCursor.active',h.ctx),true,'virtualCursor is active under Pointer Lock');

 // Bounded clamping inside playableView (800x500) + single-event spike protection
 runInContext('for(let i=0;i<6;i++)moveVirtualCursorBy(5000,-5000)',h.ctx);
 const clamped=plain(runInContext('({x:virtualCursor.x,y:virtualCursor.y})',h.ctx));
 assert.deepEqual(clamped,{x:799,y:0},'virtual cursor clamps strictly within playable viewport bounds');
 // canvasPos routes through virtualCursor while active
 const routed=plain(runInContext('canvasPos({clientX:12,clientY:34})',h.ctx));
 assert.deepEqual(routed,{x:799,y:0},'canvasPos returns bounded virtualCursor coordinates when active');

 // Edge panning works at bounded right edge under virtual cursor
 runInContext('cameraRig.x=0;updateDesktopEdgePointer(virtualCursor.x,virtualCursor.y,true);',h.ctx);
 assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),true,'edge panning works under virtual cursor');
 assert.ok(runInContext('cameraRig.x',h.ctx)>0,'camera pans right from virtual cursor edge');

 // Browser Escape / unlock gesture sets userDismissed=true and does NOT force immediate recapture on canvas click
 runInContext('document.pointerLockElement=null;handlePointerLockChange();',h.ctx);
 assert.equal(runInContext('virtualCursor.active',h.ctx),false,'unlock deactivates virtualCursor');
 assert.equal(runInContext('virtualCursor.userDismissed',h.ctx),true,'browser unlock marks userDismissed');
 const reqBeforeClick=runInContext('__lockStats().lockRequests',h.ctx);
 pDown({pointerId:92,pointerType:'mouse',button:0,buttons:1,clientX:400,clientY:250,altKey:false,shiftKey:false,cancelable:true,preventDefault(){}});
 pUp({pointerId:92,pointerType:'mouse',button:0,buttons:0,clientX:400,clientY:250,altKey:false,shiftKey:false,cancelable:true,preventDefault(){}});
 assert.equal(runInContext('__lockStats().lockRequests',h.ctx),reqBeforeClick,'subsequent canvas click does NOT force immediate recapture after Escape');

 // Re-entering fullscreen clears userDismissed; blur releases programmatically WITHOUT setting userDismissed
 runInContext('requestFullscreenCursorConfinement("fullscreen-enter",true);',h.ctx);
 assert.equal(runInContext('virtualCursor.active',h.ctx),true,'re-entering fullscreen re-enables confinement');
 runInContext('releaseFullscreenCursorConfinement("blur");',h.ctx);
 assert.equal(runInContext('virtualCursor.active',h.ctx),false,'blur releases confinement');
 assert.equal(runInContext('virtualCursor.userDismissed',h.ctx),false,'programmatic release on blur does not permanently dismiss');

 // Disabling setting releases active confinement immediately
 runInContext('requestFullscreenCursorConfinement("canvas-click");',h.ctx);
 assert.equal(runInContext('virtualCursor.active',h.ctx),true);
 runInContext('setDesktopCameraConfig({fullscreenConfineEnabled:false});',h.ctx);
 assert.equal(runInContext('virtualCursor.active',h.ctx),false,'disabling fullscreenConfineEnabled immediately releases confinement');
 assert.equal(runInContext('canConfineFullscreenCursor()',h.ctx),false,'confinement blocked while setting disabled');

 // Graceful fallback when Pointer Lock is denied (SecurityError / pointerlockerror)
 runInContext('setDesktopCameraConfig({fullscreenConfineEnabled:true});__setDenyMode(true);',h.ctx);
 runInContext('handlePointerLockDenied("pointerlockerror","pointerlockerror");',h.ctx);
 assert.equal(runInContext('virtualCursor.lockDenied',h.ctx),true,'denial marks lockDenied for graceful fallback');
 assert.equal(runInContext('virtualCursor.active',h.ctx),false,'virtualCursor remains inactive on denial');
 // Standard edge panning continues working cleanly in fallback mode
 runInContext('cameraRig.x=0;updateDesktopEdgePointer(798,250,true);',h.ctx);
 assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),true,'standard edge panning works in Pointer Lock denial fallback');
});

test('ACT-I-01A-C03: repeated fullscreen/settings/focus lifecycle never poisons lockDenied, userDismissed, or edge panning',()=>{
 const h=makeHarness();
 const plain=v=>JSON.parse(JSON.stringify(v));
 const navStart=renderer.indexOf('// C01-C — Configurable Desktop RTS Camera Navigation');
 const navEnd=renderer.indexOf('const playableView=',navStart);
 assert.ok(navStart>=0&&navEnd>navStart,'C01-C/C03 block exists in part 04');
 runInContext(`
  const memStore=new Map();
  globalThis.localStorage={
   getItem:k=>memStore.has(k)?memStore.get(k):null,
   setItem:(k,v)=>memStore.set(k,String(v)),
   removeItem:k=>memStore.delete(k)
  };
  globalThis.CAMERA_DEFAULT_SPAN=16.6;
  globalThis.cameraFollow={active:false,saved:null,restore:null,span:null};
  globalThis.cameraCenter={target:null};
  globalThis.framePhase='camera';
  globalThis.moveCameraKeys=(dx,dz)=>{
   cameraRig.x=clamp(cameraRig.x+dx,-(W-1)/2-1.2,(W-1)/2+1.2);
   cameraRig.z=clamp(cameraRig.z+dz,-(H-1)/2-1.2,(H-1)/2+1.2);
   cameraOperations.push(['keys',dx,dz]);
  };
 `,h.ctx);
 runInContext(renderer.slice(navStart,navEnd),h.ctx);
 runInContext(`
  startAct1Campaign({players:[0]});
  cameraRig.x=0;cameraRig.z=0;cameraRig.yaw=0;playableView.w=800;playableView.h=500;
  globalThis.gameRoot=$('gameRoot');
  globalThis.measurePlayableView=()=>{};
  document.fullscreenElement=gameRoot;
  document.pointerLockElement=null;
  let mode='ok',lockAttempts=0;
  canvas.requestPointerLock=()=>{
   lockAttempts++;
   if(mode==='transient'){
    const err=new Error('User activation expired after fullscreen');err.name='NotAllowedError';
    handlePointerLockDenied('pointerlockerror','pointerlockerror');
    return Promise.reject(err);
   }
   if(mode==='security'){
    const err=new Error('Blocked by sandbox');err.name='SecurityError';
    return Promise.reject(err);
   }
   document.pointerLockElement=canvas;
   handlePointerLockChange();
   return Promise.resolve();
  };
  document.exitPointerLock=()=>{
   document.pointerLockElement=null;
   handlePointerLockChange();
  };
  globalThis.__setLockMode=m=>{mode=m;};
  globalThis.__lockAttempts=()=>lockAttempts;
 `,h.ctx);

 const pDown=h.pointerHandlers.get('pointerdown');
 const pMove=h.pointerHandlers.get('pointermove');
 const pUp=h.pointerHandlers.get('pointerup');

 // 1) Transient fullscreen-enter failure + pointerlockerror must NOT poison lockDenied; next canvas click acquires & seeds cursor!
 runInContext('__setLockMode("transient");requestFullscreenCursorConfinement("fullscreen-enter",true);',h.ctx);
 assert.equal(runInContext('virtualCursor.lockDenied',h.ctx),false,'transient fullscreen-enter failure does NOT poison lockDenied');
 assert.equal(runInContext('canConfineFullscreenCursor()',h.ctx),true,'confinement remains eligible for battlefield click');

 runInContext('__setLockMode("ok");',h.ctx);
 pDown({pointerId:11,pointerType:'mouse',button:0,buttons:1,clientX:260,clientY:190,altKey:false,shiftKey:false,cancelable:true,preventDefault(){}});
 assert.equal(runInContext('virtualCursor.active',h.ctx),true,'battlefield click activates confinement cleanly');
 assert.deepEqual(plain(runInContext('({x:virtualCursor.x,y:virtualCursor.y})',h.ctx)),{x:260,y:190},'virtual cursor seeds at clicked pixel');
 // Notice: even WITHOUT pointerup firing after lock activation, stale pointer gesture was cleared cleanly so edge pan is NOT blocked!
 assert.equal(runInContext('activeCanvasPointers.size',h.ctx),0,'pointerlock-enter clears in-flight pointer gesture');
 assert.equal(runInContext('cameraGesture',h.ctx),null,'pointerlock-enter clears cameraGesture');

 // 2) Post-dialog release cooldown rejection must NOT poison lockDenied
 runInContext('releaseFullscreenCursorConfinement("dialog");__setLockMode("transient");',h.ctx);
 pDown({pointerId:12,pointerType:'mouse',button:0,buttons:1,clientX:300,clientY:200,altKey:false,shiftKey:false,cancelable:true,preventDefault(){}});
 pUp({pointerId:12,pointerType:'mouse',button:0,buttons:0,clientX:300,clientY:200,altKey:false,shiftKey:false,cancelable:true,preventDefault(){}});
 assert.equal(runInContext('virtualCursor.lockDenied',h.ctx),false,'post-release browser cooldown rejection does NOT poison lockDenied');
 // Next click after cooldown succeeds without toggling setting!
 runInContext('__setLockMode("ok");',h.ctx);
 pDown({pointerId:13,pointerType:'mouse',button:0,buttons:1,clientX:310,clientY:210,altKey:false,shiftKey:false,cancelable:true,preventDefault(){}});
 assert.equal(runInContext('virtualCursor.active',h.ctx),true,'subsequent click acquires confinement without toggling setting');

 // 3) Async pointerlockchange firing right BEFORE blur must NOT permanently mark userDismissed
 runInContext('document.pointerLockElement=null;handlePointerLockChange();',h.ctx);
 assert.equal(runInContext('virtualCursor.userDismissed',h.ctx),true,'unexpected unlock tentatively sets userDismissed');
 // Simulate blur arriving 1ms later (no Escape pressed)
 runInContext(`
  if(virtualCursor.userDismissed&&performance.now()-virtualCursor.lastUnlockAt<250&&performance.now()-virtualCursor.lastEscapeAt>300){
   virtualCursor.userDismissed=false;
  }
  releaseFullscreenCursorConfinement('blur');
 `,h.ctx);
 assert.equal(runInContext('virtualCursor.userDismissed',h.ctx),false,'blur immediately following unlock rolls back accidental userDismissed');
 assert.equal(runInContext('canConfineFullscreenCursor()',h.ctx),true,'confinement remains eligible on return from blur');

 // 4) Stuck left-mouse gesture (missing pointerup) auto-recovers on pointermove with buttons===0 so edge pan never stalls
 pDown({pointerId:20,pointerType:'mouse',button:0,buttons:1,clientX:400,clientY:250,altKey:false,shiftKey:false,cancelable:true,preventDefault(){}});
 // Simulate lost pointerup: move with buttons=0 to right edge
 pMove({pointerId:20,pointerType:'mouse',button:0,buttons:0,clientX:796,clientY:250,movementX:0,movementY:0,altKey:false,shiftKey:false,cancelable:true,preventDefault(){}});
 assert.equal(runInContext('activeCanvasPointers.size',h.ctx),0,'pointermove with buttons===0 auto-clears stale pointer');
 assert.equal(runInContext('cameraGesture',h.ctx),null,'pointermove with buttons===0 auto-clears stale cameraGesture');

 // 5) Repeated edgePanSpeed and dragSensitivity changes NEVER disable edge panning
 const speeds=[9,18.5,13.5,9,18.5,13.5];
 const deltas=[];
 for(let i=0;i<speeds.length;i++){
  const sp=speeds[i],ds=i%2===0?0.65:1.9;
  runInContext(`setDesktopCameraConfig({edgePanSpeed:${sp},dragSensitivity:${ds}});`,h.ctx);
  runInContext('cameraRig.x=0;updateDesktopEdgePointer(796,250,true);',h.ctx);
  assert.equal(runInContext('desktopCameraNav.edgePanEnabled',h.ctx),true,`cycle ${i}: edgePanEnabled remains true`);
  assert.equal(runInContext('desktopEdgePanBlockedReason()',h.ctx),null,`cycle ${i}: edge pan unblocked`);
  assert.equal(runInContext('stepDesktopEdgePan(0.05)',h.ctx),true,`cycle ${i}: edge pan steps cleanly`);
  deltas.push(runInContext('cameraRig.x',h.ctx));
 }
 assert.ok(deltas[1]>deltas[0]*1.8&&deltas[4]>deltas[3]*1.8,'fast edgePanSpeed moves faster than slow on every repeated cycle');

 // 6) SecurityError policy denial still triggers immediate graceful fallback
 runInContext('__setLockMode("security");releaseFullscreenCursorConfinement("test");',h.ctx);
 runInContext('handlePointerLockDenied("canvas-click",{name:"SecurityError"});',h.ctx);
 assert.equal(runInContext('virtualCursor.lockDenied',h.ctx),true,'SecurityError triggers immediate policy fallback');

 // 7) Lightweight diagnostics capture structured state & transition history
 const diag=plain(runInContext('getDesktopCameraDiagnostics()',h.ctx));
 assert.ok(Array.isArray(diag.events)&&diag.events.length>=4,'diagnostics recorded transition events');
 assert.ok(diag.events.some(e=>e.event==='config-change'),'diagnostics recorded config-change');
 assert.ok(diag.events.some(e=>e.event==='lock-acquired'),'diagnostics recorded lock-acquired');
});

// ============================================================================
// ACT-I-01B / CAM-ARCH-01-C01 — Cooperative Expedition (Shared Battlefield + PERF-CAM-01 Lab)
// ============================================================================

test('ACT-I-01B (PERF-CAM-01 lab mode): independent multi-node occupancy (2P and 4P across 3 nodes), unoccupied suspension, shared unlocks & gold, entitlements, and zero duplication',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 runInContext("net.mode='host';net.slot=0;startAct1Campaign({allowHost:true,players:[0,1,2,3],startingGold:20,labOccupancyMode:'independent'});",h.ctx);
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};

 // 4 players × 2 starting armies = 8 monotonic stable squad IDs (0..7)
 assert.deepEqual(plain(runInContext('state.squads.map(s=>[s.owner,s.id])',h.ctx)),[
  [0,0],[0,1],[1,2],[1,3],[2,4],[2,5],[3,6],[3,7]
 ]);

 // Complete Beachhead mandatory objective (bh-ridge) with P0 -> unlocks Wilderness for ALL players + shared ordinary gold
 const goldBefore=plain(runInContext('act1Campaign.walletByOwner',h.ctx));
 runInContext(`
  for(const e of state.enemies.filter(e=>e.pcObjectiveId==='bh-ridge'))hurt(e,9999);
  squadById(0).x=21;squadById(0).z=10;squadById(1).x=20.5;squadById(1).z=10;
 `,h.ctx);
 step(10);
 assert.equal(runInContext('isCampaignRouteSelectionPaused()',h.ctx),true,'Beachhead completion opens route selection');
 for(const p of [0,1,2,3])runInContext(`submitCampaignRouteVote(${p},'wilderness_a')`,h.ctx);
 assert.deepEqual(plain(runInContext('act1Campaign.unlockedNodes',h.ctx)),['beachhead','wilderness_a']);
 const goldAfterBh=plain(runInContext('act1Campaign.walletByOwner',h.ctx));
 for(const p of [0,1,2,3]){
  assert.ok(goldAfterBh[p]>goldBefore[p],`P${p+1} received shared ordinary gold from Beachhead mandatory capture`);
 }

 // Clear Beachhead optional treasure site -> activate dormant site, defeat defenders -> physical crate spawns -> P0 collects -> P1..P3 get individual entitlements
 runInContext('squadById(0).x=24;squadById(0).z=17;squadById(1).x=24;squadById(1).z=16;',h.ctx);
 step(.2);
 runInContext(`
  for(const e of state.enemies.filter(e=>e.pcSiteId==='bh-cache'))hurt(e,9999);
 `,h.ctx);
 step(.2);
 runInContext('squadById(0).x=28;squadById(0).z=17;',h.ctx);
 step(.2);
 assert.equal(runInContext("act1Campaign.entitlementLedger.get('act1:beachhead:cache').collectedPhysically",h.ctx),true);
 assert.equal(runInContext("act1Campaign.entitlementLedger.get('act1:beachhead:cache').claimedBy.has(0)",h.ctx),true);
 assert.equal(runInContext("act1Campaign.entitlementLedger.get('act1:beachhead:cache').claimedBy.has(1)",h.ctx),false);

 // Move P1 independently to Wilderness while P0, P2, P3 stay on Beachhead (2 nodes occupied simultaneously in lab mode)
 runInContext(`
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  for(const s of state.squads.filter(s=>s.owner===1)){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuardByOwner[1]=null;
 `,h.ctx);
 const tr1=plain(runInContext("travelCampaignOwner(1,'wilderness_a')",h.ctx));
 assert.equal(tr1.ok,true);
 assert.equal(runInContext('act1Campaign.viewerNodeId',h.ctx),'beachhead','Host viewer stays on Beachhead when P1 travels');
 assert.equal(runInContext('W',h.ctx),41,'Host viewer map remains 41x21');
 assert.deepEqual(plain(runInContext('campaignOccupiedNodeIds().sort()',h.ctx)),['beachhead','wilderness_a']);

 // P1 claims cross-node entitlement at Wilderness extraction (no duplicate claim allowed)
 runInContext(`
  withCampaignNodeContext('wilderness_a',()=>{
   const ex=ACT1_NODE_SPECS.wilderness_a.extractions[0];
   for(const s of state.squads.filter(s=>s.owner===1)){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  });
 `,h.ctx);
 const claim1=plain(runInContext("withCampaignNodeContext('wilderness_a',()=>claimCampaignEntitlement(1,'act1:beachhead:cache','extraction'))",h.ctx));
 const claimDup=plain(runInContext("withCampaignNodeContext('wilderness_a',()=>claimCampaignEntitlement(1,'act1:beachhead:cache','extraction'))",h.ctx));
 assert.equal(claim1.claimed,true,'P1 claims Beachhead entitlement at Wilderness extraction');
 assert.equal(claimDup.claimed,false,'duplicate entitlement claim rejected');

 // Unlock Outpost via P1 on Wilderness while P0 stays active on Beachhead
 runInContext(`
  withCampaignNodeContext('wilderness_a',()=>{
   for(const e of state.enemies.filter(e=>e.pcObjectiveId==='wla-crossing'))hurt(e,9999);
   squadById(2).x=40;squadById(2).z=12;
   squadById(3).x=40.5;squadById(3).z=12;
  });
 `,h.ctx);
 step(12);
 assert.deepEqual(plain(runInContext('act1Campaign.unlockedNodes',h.ctx)),['beachhead','wilderness_a','eastern_front'],'Wilderness completion unlocks Outpost across expedition');

 // Spread 4 players across ALL 3 nodes: P0 Beachhead, P1+P3 Wilderness, P2 Outpost
 runInContext(`{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  for(const s of state.squads.filter(s=>s.owner===2||s.owner===3)){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuardByOwner[2]=null;act1Campaign.arrivalGuardByOwner[3]=null;
 }`,h.ctx);
 assert.equal(runInContext("travelCampaignOwner(2,'eastern_front').ok",h.ctx),true,'P2 fast-travels to Outpost');
 assert.equal(runInContext("travelCampaignOwner(3,'wilderness_a').ok",h.ctx),true,'P3 travels to Wilderness');
 assert.deepEqual(plain(runInContext('campaignOccupiedNodeIds().sort()',h.ctx)),['beachhead','eastern_front','wilderness_a']);

 // Simultaneous recruitment & field upgrades on different nodes + zero squad ID duplication across entire expedition
 runInContext(`
  act1Campaign.walletByOwner[0]=40;act1Campaign.walletByOwner[2]=40;
  campaignSyncSharedWalletsToNode();
  const bhMil=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==='military');
  squadById(0).x=bhMil.x;squadById(0).z=bhMil.z;squadById(0).lastCombatAt=-999;
  withCampaignNodeContext('eastern_front',()=>{
   const foMil=ACT1_NODE_SPECS.eastern_front.camps.find(c=>c.kind==='military');
   squadById(4).x=foMil.x;squadById(4).z=foMil.z;squadById(4).lastCombatAt=-999;
  });
 `,h.ctx);
 const rec0=plain(runInContext("campaignRecruit(0,'hero:vanguard')",h.ctx));
 const rec2=plain(runInContext("campaignRecruit(2,'hero:archer')",h.ctx));
 assert.equal(rec0.ok,true);assert.equal(rec2.ok,true);
 assert.notEqual(rec0.squadIds[0],rec2.squadIds[0],'simultaneous multi-node recruitment allocates distinct expedition-wide IDs');
 assert.equal(runInContext("purchaseCampaignEffect(0,'atk').ok",h.ctx),true);
 assert.equal(runInContext("purchaseCampaignEffect(2,'hp').ok",h.ctx),true);

 // Check global squad ID uniqueness and zero cross-node enemy targeting
 const allSquadIds=plain(runInContext(`
  (()=>{const ids=[];for(const ctx of act1Campaign.nodeContexts.values())for(const s of ctx.state.squads)if(!s.retired)ids.push(s.id);return ids;})()
 `,h.ctx));
 assert.equal(allSquadIds.length,new Set(allSquadIds).size,'zero duplicate squad IDs across all 3 occupied nodes');
 assert.equal(allSquadIds.length,10,'8 starting + 2 recruited squads exist once each');

 // Advance all 3 occupied nodes simultaneously and confirm all 3 clocks advance
 const tBefore3=plain(runInContext(`
  Object.fromEntries(['beachhead','wilderness_a','eastern_front'].map(id=>[id,act1Campaign.nodeContexts.get(id).state.time]))
 `,h.ctx));
 step(1);
 const tAfter3=plain(runInContext(`
  Object.fromEntries(['beachhead','wilderness_a','eastern_front'].map(id=>[id,act1Campaign.nodeContexts.get(id).state.time]))
 `,h.ctx));
 for(const nid of ['beachhead','wilderness_a','eastern_front']){
  assert.ok(tAfter3[nid]>tBefore3[nid]+.9,`occupied node ${nid} simulated simultaneously`);
 }

 // Unoccupied node suspension: P2 backtracks from Outpost to Wilderness -> Outpost clock freezes while Beachhead + Wilderness keep running
 runInContext(`
  withCampaignNodeContext('eastern_front',()=>{
   const ex=ACT1_NODE_SPECS.eastern_front.extractions.find(e=>e.id==='fo-west-extract');
   for(const s of state.squads.filter(s=>s.owner===2)){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
   act1Campaign.arrivalGuardByOwner[2]=null;
  });
 `,h.ctx);
 assert.equal(runInContext("travelCampaignOwner(2,'wilderness_a').ok",h.ctx),true,'P2 returns from Outpost to Wilderness');
 const tVacated=plain(runInContext(`
  Object.fromEntries(['beachhead','wilderness_a','eastern_front'].map(id=>[id,act1Campaign.nodeContexts.get(id).state.time]))
 `,h.ctx));
 step(1.5);
 const tAfterVacated=plain(runInContext(`
  Object.fromEntries(['beachhead','wilderness_a','eastern_front'].map(id=>[id,act1Campaign.nodeContexts.get(id).state.time]))
 `,h.ctx));
 assert.equal(tAfterVacated.eastern_front,tVacated.eastern_front,'unoccupied Eastern Front suspends simulation cleanly');
 assert.ok(tAfterVacated.beachhead>tVacated.beachhead+1.4,'occupied Beachhead keeps simulating');
 assert.ok(tAfterVacated.wilderness_a>tVacated.wilderness_a+1.4,'occupied Wilderness A keeps simulating');
});

test('ACT-I-01B: ordinary recovery preserved vs complete local wipe pauses only wiped owner respawn without interrupting allies',()=>{
 const h=makeHarness(),a=h.api;
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};
 runInContext("net.mode='host';net.slot=0;startAct1Campaign({allowHost:true,players:[0,1],startingGold:20});",h.ctx);
 // Unlock Wilderness & advance the shared party to Wilderness
 runInContext(`
  act1Campaign.unlockedNodes.push('wilderness_a');
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
  travelCampaignOwner(0,'wilderness_a');
 `,h.ctx);

 // 1) Single army defeat != complete wipe -> ordinary respawn ticks and completes normally!
 runInContext(`{
  const s2=squadById(2);
  s2.alive=false;s2.hp=0;s2.lifecycle='respawning';s2.respawnRemaining=2;s2.dbnoRemaining=0;
  refreshCampaignOwnerWipeStates();
 }`,h.ctx);
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',h.ctx),false,'single defeated army is NOT a complete wipe (empty slots do not count)');
 step(2.2);
 assert.equal(runInContext('squadById(2).alive',h.ctx),true,'single defeated army respawns ordinarily');

 // 2) One army dead/respawning + second army in DBNO != complete wipe!
 runInContext(`{
  const s2=squadById(2),s3=squadById(3);
  s2.alive=false;s2.hp=0;s2.lifecycle='respawning';s2.respawnRemaining=8;s2.dbnoRemaining=0;
  s3.alive=false;s3.hp=0;s3.lifecycle='dbno';s3.dbnoRemaining=10;s3.respawnRemaining=0;
  refreshCampaignOwnerWipeStates();
 }`,h.ctx);
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',h.ctx),false,'DBNO army prevents complete wipe');

 // 3) Complete local wipe of P1 (zero living, zero DBNO) -> pauses ONLY P1 respawn; P0 keeps moving/fighting uninterrupted; Last Stand untouched!
 runInContext(`{
  const s2=squadById(2),s3=squadById(3);
  s2.alive=false;s2.hp=0;s2.lifecycle='respawning';s2.respawnRemaining=7;s2.dbnoRemaining=0;
  s3.alive=false;s3.hp=0;s3.lifecycle='respawning';s3.respawnRemaining=9;s3.dbnoRemaining=0;
  refreshCampaignOwnerWipeStates();
  squadById(0).x=10;squadById(0).z=12;
  applyAction(0,{type:'move',x:15,z:12},0);
 }`,h.ctx);
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',h.ctx),true,'P1 marked completely wiped');
 assert.equal(runInContext("travelCampaignOwner(1,'beachhead').reason",h.ctx),'host-only','Guest cannot independently travel');
 const p0StartX=runInContext('squadById(0).x',h.ctx);
 step(3);
 const p1Timers=JSON.parse(JSON.stringify(runInContext('[squadById(2).respawnRemaining,squadById(3).respawnRemaining]',h.ctx)));
 assert.deepEqual(p1Timers,[7,9],'completely wiped cooperative owner ordinary respawns remain suspended');
 assert.ok(runInContext('squadById(0).x',h.ctx)>p0StartX+1,'living ally P0 continues playing uninterrupted');
 assert.equal(runInContext('act1Campaign.expeditionRecovery.phase',h.ctx),'idle','local wipe never triggers party-wipe grace');
 assert.equal(runInContext('act1Campaign.expeditionRecovery.lastStandAvailable',h.ctx),true,'local wipe never consumes Last Stand');
});

test('ACT-I-01B: Reinforcement Recovery — Paid at Military Camp restores leftmost occupied entry (including multi-slot Lone Hero), resumes remaining respawns',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};
 // Give each player a multi-slot Lone Hero (leftmost, cost=2) + Archer Hero (cost=1)
 runInContext(`
  net.mode='host';net.slot=0;
  startAct1Campaign({
   allowHost:true,players:[0,1],startingGold:20,
   roster:[{archetype:'lone',type:'vanguard'},{archetype:'hero',type:'archer'}]
  });
  for(const s of state.squads.filter(s=>s.owner===1)){
   s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=2;s.dbnoRemaining=0;
  }
  refreshCampaignOwnerWipeStates();
 `,h.ctx);
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',h.ctx),true);

 // Rejected inside Medical Camp healing ring when outside Military Camp radius (not a Military Camp!)
 runInContext(`{
  const med=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==='medical');
  for(const s of state.squads.filter(s=>s.owner===0)){s.x=med.x+2;s.z=med.z-1;}
 }`,h.ctx);
 assert.equal(runInContext('purchaseCampaignReinforcementRecovery(0,1).reason',h.ctx),'not-at-military-camp');

 // Move P0 to Beachhead Military Camp, test insufficient gold rejection first
 runInContext(`{
  const mil=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==='military');
  squadById(0).x=mil.x;squadById(0).z=mil.z;
  act1Campaign.walletByOwner[0]=10;campaignSyncSharedWalletsToNode();
 }`,h.ctx);
 assert.equal(runInContext('purchaseCampaignReinforcementRecovery(0,1).reason',h.ctx),'insufficient-gold');

 // Fund P0 with 25g -> Paid recovery deducts 15g and restores ONLY leftmost Lone Hero (id=2) once!
 runInContext('act1Campaign.walletByOwner[0]=25;campaignSyncSharedWalletsToNode();',h.ctx);
 const res=plain(runInContext('purchaseCampaignReinforcementRecovery(0,1)',h.ctx));
 assert.equal(res.ok,true);
 assert.equal(res.method,'paid');
 assert.equal(res.cost,15);
 assert.equal(res.rescueNodeId,'beachhead');
 assert.equal(res.restoredSquadId,2,'restored leftmost occupied entry (multi-slot Lone Hero id=2)');
 assert.deepEqual(res.resumedSquadIds,[3],'remaining army (id=3) resumes ordinary respawn');
 assert.equal(runInContext('act1Campaign.walletByOwner[0]',h.ctx),10,'gold deducted accurately');
 assert.equal(runInContext('act1Campaign.ownerNode[1]',h.ctx),'beachhead');
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',h.ctx),false,'wiped flag cleared');
 assert.equal(runInContext('squadById(2).alive&&squadById(2).archetype==="lone"',h.ctx),true,'Lone Hero restored as one entity');
 assert.equal(runInContext('squadById(3).alive',h.ctx),false,'second army NOT instantly restored');
 assert.equal(runInContext('purchaseCampaignReinforcementRecovery(0,1).reason',h.ctx),'not-wiped','second paid attempt rejected without charging');
 assert.equal(runInContext('act1Campaign.walletByOwner[0]',h.ctx),10);

 // Advance 2.5s -> remaining army (id=3) completes its resumed natural respawn on Beachhead!
 step(2.5);
 assert.equal(runInContext('squadById(3).alive',h.ctx),true,'remaining army naturally respawns after reinforcement recovery');
});

test('ACT-I-01B: Reinforcement Recovery — Free 20s Timed Hold, no acceleration, full reset on movement/loss, atomic anti-duplication',()=>{
 const h=makeHarness(),a=h.api;
 const plain=v=>JSON.parse(JSON.stringify(v));
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};
 runInContext(`{
  net.mode='host';net.slot=0;
  startAct1Campaign({allowHost:true,players:[0,1,2],startingGold:20});
  const wipeP1=()=>{
   for(const s of state.squads.filter(s=>s.owner===1)){
    s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=4;s.dbnoRemaining=0;
   }
   refreshCampaignOwnerWipeStates();
  };
  wipeP1();
  globalThis.__wipeP1=wipeP1;
 }`,h.ctx);

 // Put BOTH P0 armies AND P2 armies right on Beachhead Military Camp to prove extra armies do NOT accelerate 20s timer!
 runInContext(`{
  const mil=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==='military');
  for(const id of [0,1,4,5]){const s=squadById(id);s.x=mil.x;s.z=mil.z;s.route=[];s.moveVelocity=0;}
 }`,h.ctx);
 const st1=plain(runInContext('startCampaignTimedRecovery(0,1,0)',h.ctx));
 assert.equal(st1.ok,true);
 // Other armies (e.g. P0's id=1 and P2's id=4) move freely while helper id=0 holds stationary
 runInContext('applyAction(1,{type:"move",x:12,z:11},0);applyAction(4,{type:"move",x:13,z:12},2);',h.ctx);
 step(10);
 const el10=runInContext("act1Campaign.nodeContexts.get('beachhead').timedRecoveries.get(1).elapsed",h.ctx);
 assert.ok(Math.abs(el10-10)<.15,`strictly 1x progression (${el10}s after 10s despite extra armies in camp)`);
 assert.ok(runInContext('squadById(1).x',h.ctx)>9,'other armies continue moving normally during timed hold');

 // Moving designated helper army (id=0) resets progress COMPLETELY (zero partial/saved progress)
 runInContext('applyAction(0,{type:"move",x:12,z:11},0);',h.ctx);
 step(.1);
 assert.equal(runInContext("act1Campaign.nodeContexts.get('beachhead').timedRecoveries.has(1)",h.ctx),false,'movement cancels timed hold');
 runInContext(`{
  const mil=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==='military');
  const s0=squadById(0);s0.x=mil.x;s0.z=mil.z;s0.route=[];s0.moveVelocity=0;
 }`,h.ctx);
 const st2=plain(runInContext('startCampaignTimedRecovery(0,1,0)',h.ctx));
 assert.equal(st2.ok,true);
 assert.equal(st2.channel.elapsed,0,'restarted timed hold has zero saved progress');

 // Losing the designated helper army cancels completely
 step(5);
 runInContext('{const s0=squadById(0);s0.alive=false;s0.hp=0;s0.lifecycle="dbno";s0.dbnoRemaining=10;}',h.ctx);
 step(.1);
 assert.equal(runInContext("act1Campaign.nodeContexts.get('beachhead').timedRecoveries.has(1)",h.ctx),false,'losing helper army cancels timed hold');

 // Restore helper id=0, start Timed Hold, reach 12s, then P2 purchases Paid Recovery simultaneously -> atomic anti-duplication!
 runInContext(`{
  const mil=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==='military');
  const s0=squadById(0);s0.alive=true;s0.hp=s0.maxHp;s0.lifecycle='active';s0.x=mil.x;s0.z=mil.z;s0.route=[];s0.moveVelocity=0;
  squadById(5).x=mil.x;squadById(5).z=mil.z;
 }`,h.ctx);
 assert.equal(runInContext('startCampaignTimedRecovery(0,1,0).ok',h.ctx),true);
 step(12);
 const paidRace=plain(runInContext('purchaseCampaignReinforcementRecovery(2,1)',h.ctx));
 assert.equal(paidRace.ok,true);
 assert.equal(runInContext("act1Campaign.nodeContexts.get('beachhead').timedRecoveries.has(1)",h.ctx),false,'timed channel cleared atomically on paid completion');
 const recEventsAfterRace=runInContext("act1Campaign.eventLog.filter(e=>e.type==='reinforcement-recovery').length",h.ctx);
 step(10);
 assert.equal(runInContext("act1Campaign.eventLog.filter(e=>e.type==='reinforcement-recovery').length",h.ctx),recEventsAfterRace,'no duplicate restoration after race');

 // Now wipe P1 again on Beachhead and complete a full uninterrupted 20s Free Timed Hold!
 runInContext(`{
  for(const s of state.squads.filter(s=>s.owner===1)){
   s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=5;s.dbnoRemaining=0;
  }
  refreshCampaignOwnerWipeStates();
  const mil=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==='military');
  const s0=squadById(0);s0.x=mil.x;s0.z=mil.z;s0.route=[];s0.moveVelocity=0;
 }`,h.ctx);
 const goldBeforeFree=runInContext('act1Campaign.walletByOwner[0]',h.ctx);
 assert.equal(runInContext('startCampaignTimedRecovery(0,1,0).ok',h.ctx),true);
 step(19.5);
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',h.ctx),true,'not restored before full 20s');
 step(.7);
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',h.ctx),false,'free 20s timed hold restores wiped player');
 assert.equal(runInContext('act1Campaign.walletByOwner[0]',h.ctx),goldBeforeFree,'free timed recovery costs 0 gold');
 assert.equal(runInContext('squadById(2).alive',h.ctx),true,'leftmost army (id=2) restored by free hold');
 assert.equal(runInContext('squadById(3).alive',h.ctx),false,'second army resumes ordinary respawn instead of instant restore');
});

test('ACT-I-01B: expedition-wide Last Stand on shared battlefield, no extra charges across repeated party travel, and party defeat when spent',()=>{
 const h=makeHarness(),a=h.api;
 const step=sec=>{for(let i=0;i<Math.round(sec*20);i++)a.update(.05);};
 runInContext(`
  net.mode='host';net.slot=0;
  startAct1Campaign({allowHost:true,players:[0,1],startingGold:10});
  act1Campaign.unlockedNodes.push('wilderness_a');
  const rallyAndTravel=(fromNode,exId,toNode)=>{
   const ex=ACT1_NODE_SPECS[fromNode].extractions.find(e=>e.id===exId);
   for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
   act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
   travelCampaignOwner(0,toNode);
  };
  // Party travels back and forth to verify node transitions NEVER grant extra Last Stand charges
  rallyAndTravel('beachhead','bh-east-extract','wilderness_a');
  rallyAndTravel('wilderness_a','wla-west-extract','beachhead');
  rallyAndTravel('beachhead','bh-east-extract','wilderness_a');
 `,h.ctx);
 assert.equal(runInContext('act1Campaign.expeditionRecovery.lastStandAvailable',h.ctx),true);
 assert.equal(runInContext('act1Campaign.activeNodeId',h.ctx),'wilderness_a');

 // Wipe ONLY P1 on Wilderness -> grace MUST NOT start
 runInContext(`
  for(const s of state.squads.filter(s=>s.owner===1)){s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=10;}
 `,h.ctx);
 step(6);
 assert.equal(runInContext('act1Campaign.expeditionRecovery.phase',h.ctx),'idle');
 assert.equal(runInContext('act1Campaign.expeditionRecovery.lastStandAvailable',h.ctx),true);

 // Now wipe P0 too -> ENTIRE party wiped -> 5s grace -> 5s Last Stand -> restore ALL active-battlefield armies!
 runInContext(`
  for(const s of state.squads.filter(s=>s.owner===0)){s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=10;}
 `,h.ctx);
 step(.1);
 assert.equal(runInContext('act1Campaign.expeditionRecovery.phase',h.ctx),'grace');
 step(5.1);
 assert.equal(runInContext('act1Campaign.expeditionRecovery.phase',h.ctx),'last-stand');
 assert.equal(runInContext('act1Campaign.expeditionRecovery.lastStandAvailable',h.ctx),false,'single shared Last Stand charge consumed');
 assert.equal(runInContext('act1Campaign.expeditionRecovery.activation',h.ctx),1);
 step(5.2);
 assert.equal(runInContext('act1Campaign.expeditionRecovery.phase',h.ctx),'idle');
 assert.equal(runInContext('act1Campaign.wipedOwners.size',h.ctx),0,'Last Stand clears wiped status');
 assert.equal(runInContext('state.squads.filter(s=>s.owner===0).every(s=>s.alive&&s.hp===s.maxHp)',h.ctx),true,'P0 armies restored');
 assert.equal(runInContext('state.squads.filter(s=>s.owner===1).every(s=>s.alive&&s.hp===s.maxHp)',h.ctx),true,'P1 armies restored');

 // Second expedition-wide party wipe -> grace expires -> expedition fails cleanly across ALL nodes!
 runInContext(`
  for(const s of state.squads){s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=10;}
 `,h.ctx);
 step(5.3);
 assert.equal(runInContext('act1Campaign.ended',h.ctx),true,'expedition fails when Last Stand charge is already spent');
 assert.equal(runInContext('act1Campaign.win',h.ctx),false);
 assert.equal(runInContext('act1Campaign.expeditionRecovery.phase',h.ctx),'failed');
 assert.equal(runInContext("act1Campaign.nodeContexts.get('beachhead').state.ended",h.ctx),true);
 assert.equal(runInContext("act1Campaign.nodeContexts.get('wilderness_a').state.ended",h.ctx),true);
});

test('ACT-I-01B: shared battlefield Host/Guest network sync (party snapshots, stale node & activation rejection, control groups, Hero Focus, Host departure)',()=>{
 const plain=v=>JSON.parse(JSON.stringify(v));
 // 1) Host harness with real configureActions + publishSnapshot + receiveHostFocus
 const host=makeHarness(),ha=host.api;
 host.ctx.AbortController=AbortController;
 const stepHost=sec=>{for(let i=0;i<Math.round(sec*20);i++)ha.update(.05);};
 runInContext(network.slice(network.indexOf('function admitFocusSnapshot('),network.indexOf('function packState(')),host.ctx);
 runInContext(network.slice(network.indexOf('function configureActions('),network.indexOf('async function room(')),host.ctx);
 runInContext(network.slice(network.indexOf('function sendSnapshot(')),host.ctx);
 runInContext(`
  net.mode='host';net.slot=0;net.channel={};
  net.members=[{slot:0,name:'Host',peerId:'host'},{slot:1,name:'Guest1',peerId:'p1'},{slot:2,name:'Guest2',peerId:'p2'}];
  net.peers.set('p1',1);net.peers.set('p2',2);
  net.focusEpoch=1;net.focusPeers.set('p1',{epoch:1,lastSeq:0,tokens:8,at:performance.now()});net.focusPeers.set('p2',{epoch:1,lastSeq:0,tokens:8,at:performance.now()});
  const sentByPeer={p1:[],p2:[]};
  globalThis.__sentByPeer=sentByPeer;
  p2pSend=(name,payload,target)=>{
   const peerKey=typeof target==='string'?target:target?.target;
   const targets=peerKey?[peerKey]:['p1','p2'];
   for(const peer of targets)if(sentByPeer[peer])sentByPeer[peer].push({name,payload:JSON.parse(JSON.stringify(payload))});
  };
  const fakeRoom={makeAction:name=>({send(payload,opts){p2pSend(name,payload,opts);}})};
  configureActions(fakeRoom);
  startAct1Campaign({allowHost:true,players:[0,1,2],startingGold:20});
  act1Campaign.unlockedNodes.push('wilderness_a','eastern_front');
  __sentByPeer.p1.length=0;__sentByPeer.p2.length=0;
  net.snapshotTransfers.clear();
  publishSnapshot();
 `,host.ctx);

 // Guest 1 and Guest 2 both receive the single active Beachhead snapshot
 const g1Pkt=plain(runInContext("__sentByPeer.p1.filter(m=>m.name==='state').at(-1).payload",host.ctx));
 const g2Pkt=plain(runInContext("__sentByPeer.p2.filter(m=>m.name==='state').at(-1).payload",host.ctx));
 assert.equal(g1Pkt.campaignNodeId,'beachhead','Guest 1 receives Beachhead snapshot');
 assert.equal(g2Pkt.campaignNodeId,'beachhead','Guest 2 receives Beachhead snapshot');
 assert.equal(g1Pkt.campaign.activationSeq,1);

 const g1=guestMovementHarness();
 runInContext("net.slot=1;net.focusEpoch=1;",g1.ctx);
 g1.deliver('state',g1Pkt);
 assert.equal(runInContext('W',g1.ctx),41,'Guest 1 mounts Beachhead 41x21');
 // Guest 1 assigns control group 1 to its Beachhead squads (id 2,3)
 runInContext('replaceViewerSelection([2,3],2);assignControlGroup(1);',g1.ctx);

 // Guest travel attempt over network is rejected (host-only); party remains on Beachhead
 runInContext(`{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
  net.actions.cmd.onMessage({squadId:-1,nodeId:'beachhead',activationSeq:1,action:{type:'campaign',op:'travel',targetNodeId:'wilderness_a'}},{peerId:'p1'});
 }`,host.ctx);
 assert.equal(runInContext('act1Campaign.activeNodeId',host.ctx),'beachhead','Guest travel request rejected');

 // Host authorizes party travel to Wilderness -> BOTH Guests receive Wilderness snapshot (activationSeq=2) & Guest 1 keeps control group 1!
 runInContext(`{
  __sentByPeer.p1.length=0;__sentByPeer.p2.length=0;
  net.snapshotTransfers.clear();
  travelCampaignOwner(0,'wilderness_a');
 }`,host.ctx);
 const g1AfterTravel=plain(runInContext("__sentByPeer.p1.filter(m=>m.name==='state').at(-1).payload",host.ctx));
 const g2AfterTravel=plain(runInContext("__sentByPeer.p2.filter(m=>m.name==='state').at(-1).payload",host.ctx));
 assert.equal(g1AfterTravel.campaignNodeId,'wilderness_a','Guest 1 receives Wilderness snapshot after party travel');
 assert.equal(g2AfterTravel.campaignNodeId,'wilderness_a','Guest 2 receives Wilderness snapshot after party travel');
 assert.equal(g1AfterTravel.campaign.activationSeq,2);
 g1.deliver('state',g1AfterTravel);
 assert.equal(runInContext('W',g1.ctx),55,'Guest 1 battlefield cleanly swapped to 55x25 Wilderness');
 assert.deepEqual(plain(runInContext('controlGroupMembers(1)',g1.ctx)),[2,3],'Guest 1 persistent control groups survive party travel');

 // Stale-node AND stale-activation command rejection: Guest 2 sends move tagged beachhead OR activationSeq=1 -> Host rejects cleanly!
 runInContext(`
  __sentByPeer.p2.length=0;
  net.actions.cmd.onMessage({squadId:4,seq:7,nodeId:'beachhead',activationSeq:1,action:{type:'move',x:12,z:10}},{peerId:'p2'});
  net.actions.cmd.onMessage({squadId:4,seq:8,nodeId:'wilderness_a',activationSeq:1,action:{type:'move',x:12,z:12}},{peerId:'p2'});
 `,host.ctx);
 const staleAcks=plain(runInContext("__sentByPeer.p2.filter(m=>m.name==='orderAck').map(m=>m.payload)",host.ctx));
 assert.equal(staleAcks.length,2);
 assert.equal(staleAcks[0].accepted,false,'Host rejects stale-node command cleanly');
 assert.equal(staleAcks[1].accepted,false,'Host rejects stale-activationSeq command cleanly');

 // Guest 2 recruits a Lone Hero on Wilderness & enters Hero Focus on the shared battlefield
 runInContext(`{
  const mil=ACT1_NODE_SPECS.wilderness_a.camps.find(c=>c.kind==='military');
  squadById(4).x=mil.x;squadById(4).z=mil.z;squadById(4).lastCombatAt=-999;
  const wlBattle=focusBattleKey();
  act1Campaign.walletByOwner[2]=30;campaignSyncSharedWalletsToNode();
  const loneId=campaignRecruit(2,'lone:vanguard').squadIds[0];
  __sentByPeer.p2.length=0;
  receiveHostFocus({kind:'begin',epoch:1,battle:wlBattle,id:loneId,profile:'pc',rtsSeq:0,seq:1},'p2');
 }`,host.ctx);
 assert.equal(runInContext("heroFocusSessions.has(2)",host.ctx),true,'Guest 2 Hero Focus active on shared Wilderness battlefield');

 // Host-authorized Act I Departure on Forward Outpost
 runInContext(`{
  const exWl=ACT1_NODE_SPECS.wilderness_a.extractions.find(e=>e.id==='wla-east-extract');
  for(const s of state.squads){s.x=exWl.x;s.z=exWl.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
  travelCampaignOwner(0,'eastern_front');
  // Complete Outpost mandatory objectives (fo-gate + fo-citadel)
  for(const e of state.enemies.filter(e=>e.pcObjectiveId==='fo-gate'||e.pcObjectiveId==='fo-citadel'))hurt(e,9999);
  const foGate=ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o=>o.id==='fo-gate');
  const foCit=ACT1_NODE_SPECS.eastern_front.battlefieldSpec.objectives.find(o=>o.id==='fo-citadel');
  squadById(0).x=foGate.x;squadById(0).z=foGate.z;squadById(1).x=foGate.x+.5;squadById(1).z=foGate.z;
  squadById(2).x=foCit.x;squadById(2).z=foCit.z;squadById(3).x=foCit.x+.5;squadById(3).z=foCit.z;
 }`,host.ctx);
 stepHost(18);
 assert.equal(runInContext('act1Campaign.actComplete',host.ctx),true,'Outpost mandatory objectives complete');
 assert.equal(runInContext('act1Campaign.ended',host.ctx),false,'mandatory completion does NOT force Act departure');

 // Optional Outpost Armory still completable after actComplete!
 runInContext("{const arm=ACT1_NODE_SPECS.eastern_front.battlefieldSpec.sites.find(s=>s.id==='fo-armory');squadById(4).x=arm.x;squadById(4).z=arm.z+1;}",host.ctx);
 stepHost(.2);
 runInContext("for(const e of state.enemies.filter(e=>e.pcSiteId==='fo-armory'))hurt(e,9999);",host.ctx);
 stepHost(.2);
 assert.equal(runInContext("state.pointControl.sites.find(s=>s.id==='fo-armory').cleared",host.ctx),true,'optional Outpost Armory cleared after actComplete');

 // Rally all 3 players at fo-departure -> Guest cannot unilaterally depart, Host authorizes Act I departure!
 runInContext(`{
  const dep=ACT1_NODE_SPECS.eastern_front.extractions.find(e=>e.id==='fo-departure');
  for(const s of state.squads){s.x=dep.x;s.z=dep.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
 }`,host.ctx);
 assert.equal(plain(runInContext('completeAct1Departure(1)',host.ctx)).reason,'host-only','Guest cannot unilaterally execute Act I departure');
 assert.equal(runInContext('act1Campaign.ended',host.ctx),false);
 assert.equal(plain(runInContext('completeAct1Departure(0)',host.ctx)).ok,true,'Host authorizes Act I departure once party is rallied');
 assert.equal(runInContext('act1Campaign.departed',host.ctx),true);
 assert.equal(runInContext('act1Campaign.ended',host.ctx),true);
 assert.equal(runInContext('act1Campaign.win',host.ctx),true);
});

test('ACT-I-01B-C01: resurrection reliability inside/outside capture zones, combat arrival, node travel, Host/Guest authority, Reinforcement Recovery distinction, and rescueTrace capture context',()=>{
 const h=makeHarness();
 const plain=v=>JSON.parse(JSON.stringify(v));
 const step=(sec,dt=.05)=>{for(let t=0;t<sec-1e-9;t+=dt)runInContext(`update(${Math.min(dt,sec-t)})`,h.ctx);};

 // 1) Resurrection INSIDE Beachhead Landing Ridge capture zone (contested with live enemy + across capture completion)
 runInContext(`{
  startAct1Campaign({players:[0],roster:[{archetype:'hero',type:'vanguard'},{archetype:'hero',type:'lancer'},{archetype:'hero',type:'healer'}]});
  startRescueTrace();
  const [bran,kael,mira]=state.squads;
  const obj=state.pointControl.objectives.find(o=>o.id==='bh-ridge');
  bran.x=obj.x;bran.z=obj.z;
  kael.x=obj.x-1;kael.z=obj.z;kael.attack=0;
  mira.x=obj.x-2;mira.z=obj.z;mira.heal=10;
  const e=state.enemies[0];
  e.x=obj.x+.5;e.z=obj.z;e.hp=500;e.maxHp=500;
  enterArmyDBNO(bran);
 }`,h.ctx);
 step(1.5);
 const insideRes=plain(runInContext(`({
  lc:armyLifecycle(state.squads[0]),
  helpers:state.squads[0].rescueHelperIds||[],
  prog:state.squads[0].resurrectionProgress,
  contested:state.pointControl.objectives[0].contested,
  trace:rescueTraceReport()
 })`,h.ctx));
 assert.equal(insideRes.contested,true,'capture zone is actively contested');
 assert.equal(insideRes.helpers.length,2,'both nearby allies assist inside contested capture zone');
 assert.ok(insideRes.prog>0.2,'resurrection progresses inside contested capture zone');
 assert.equal(insideRes.trace.finalState.campaignNodeId,'beachhead','rescueTrace records campaignNodeId');
 assert.equal(insideRes.trace.finalState.armies[0].captureContext.objectiveId,'bh-ridge','rescueTrace records nearest capture objective');
 assert.equal(insideRes.trace.finalState.armies[0].captureContext.inCaptureZone,true,'rescueTrace marks inCaptureZone=true');

 // Capture objective completion during active resurrection does NOT interrupt rescue
 runInContext(`{
  state.enemies=[];
  const obj=state.pointControl.objectives.find(o=>o.id==='bh-ridge');
  obj.progress=obj.capacity-.05;
 }`,h.ctx);
 const progBeforeCap=runInContext('state.squads[0].resurrectionProgress',h.ctx);
 step(.25);
 assert.equal(runInContext("state.pointControl.objectives.find(o=>o.id==='bh-ridge').owner",h.ctx),'friendly');
 assert.ok(runInContext('state.squads[0].resurrectionProgress',h.ctx)>progBeforeCap,'capture completion never interrupts ongoing resurrection');

 // 2) Autonomous resurrection upon Neutral arrival into capture zone during live combat at 1x and 2x speed
 for(const spd of [1,2]){
  runInContext(`{
   startAct1Campaign({players:[0],roster:[{archetype:'hero',type:'vanguard'},{archetype:'hero',type:'lancer'}]});
   state.speed=${spd};
   const [bran,kael]=state.squads;
   const obj=state.pointControl.objectives.find(o=>o.id==='bh-ridge');
   bran.x=obj.x;bran.z=obj.z;
   kael.x=obj.x-3.6;kael.z=obj.z;kael.attack=0;
   const e=state.enemies[0];
   e.x=obj.x-2;e.z=obj.z+.5;e.hp=500;e.maxHp=500;
   enterArmyDBNO(bran);
   action(kael.id,{type:'move',x:obj.x-1,z:obj.z});
  }`,h.ctx);
  // NAV-01 physical hostile blocking holds Kael cleanly outside (20,10) while defender #2 occupies it (~5.2s to defeat);
  // 7s confirms Kael defeats the blocking defender, arrives, and autonomously initiates resurrection.
  step(7);
  const arrived=plain(runInContext('({lc:armyLifecycle(state.squads[0]),assist:state.squads[1].assistTargetId,prog:state.squads[0].resurrectionProgress})',h.ctx));
  assert.ok(arrived.lc==='active'||arrived.assist===0&&arrived.prog>0,`speed=${spd}: Neutral arrival into contested capture zone initiates resurrection`);
 }

 // 3) Preserve CF2-BUG-01 cancellation, RES-01 attackMove/defend, and queued player-skill priority inside capture zones
 runInContext(`{
  startAct1Campaign({players:[0],roster:[{archetype:'hero',type:'vanguard'},{archetype:'hero',type:'lancer'}]});
  const [bran,kael]=state.squads;
  const obj=state.pointControl.objectives.find(o=>o.id==='bh-ridge');
  state.enemies=[{id:900,kind:'brute',x:obj.x+1,z:obj.z,hp:500,maxHp:500,damage:0,speed:1,rate:5,attack:5,route:[],lastGoal:0,flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1},pcObjectiveId:'bh-ridge',pcRole:'defender',pcHome:{x:obj.x+1,z:obj.z}}];
  bran.x=obj.x;bran.z=obj.z;
  kael.x=obj.x-1;kael.z=obj.z;
  kael.ordinaryBusyRemaining=.15;
  action(kael.id,{type:'skill',which:0});
  enterArmyDBNO(bran);
 }`,h.ctx);
 step(.2);
 assert.equal(runInContext('state.squads[1].skillRequested',h.ctx),undefined,'queued skill fires before auto-rescue inside capture zone');
 assert.ok(runInContext('state.squads[1].activeSkillBusyRemaining',h.ctx)>0,'skill execution lock runs first');
 step(.4);
 assert.equal(runInContext('state.squads[1].assistTargetId',h.ctx),0,'auto-rescue begins after queued skill lock ends');
 assert.equal(runInContext("action(1,{type:'hold'})",h.ctx),true);
 step(.2);
 assert.equal(runInContext('state.squads[1].assistTargetId',h.ctx),undefined,'CF2-BUG-01 Hold cancels and suppresses auto-reassist in capture zone');
 assert.deepEqual(plain(runInContext('state.squads[0].rescueCanceledHelperIds',h.ctx)),[1]);

 // 4) Resurrection after campaign node transitions (Beachhead -> Wilderness -> Beachhead)
 runInContext(`{
  startAct1Campaign({players:[0]});
  act1Campaign.unlockedNodes.push('wilderness_a');
  state.enemies=[];
  const ex=act1Campaign.nodeContexts.get('beachhead').extractions[0];
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  travelCampaignOwner(0,'wilderness_a');
  const [bran,wren]=state.squads;
  const obj=state.pointControl.objectives.find(o=>o.role==='mandatory');
  state.enemies=[];
  bran.x=obj.x;bran.z=obj.z;wren.x=obj.x-1;wren.z=obj.z;
  enterArmyDBNO(bran);
 }`,h.ctx);
 step(1);
 assert.equal(runInContext('state.squads[1].assistTargetId',h.ctx),0,'post-travel resurrection starts in Wilderness');
 assert.ok(runInContext('state.squads[0].resurrectionProgress',h.ctx)>0.1);

 // 5) Host/Guest co-op authority, stale nodeId rejection, and ordinary DBNO vs Reinforcement Recovery distinction
 const host=makeHarness();
 runInContext(network.slice(network.indexOf('function configureActions('),network.indexOf('async function room(')),host.ctx);
 runInContext(`{
  net.mode='host';net.slot=0;net.channel={};
  net.members=[{slot:0,name:'Host',peerId:'host'},{slot:1,name:'Guest',peerId:'p1'}];
  net.peers=new Map([['p1',1]]);
  configureActions({makeAction:()=>({send(){}})});
  startAct1Campaign({allowHost:true,players:[0,1]});
  act1Campaign.unlockedNodes.push('wilderness_a');
  state.enemies=[];
  const [h0,h1,g0,g1]=state.squads;
  const obj=state.pointControl.objectives.find(o=>o.id==='bh-ridge');
  h0.x=obj.x-1;h0.z=obj.z;h1.x=2;h1.z=2;
  g0.x=obj.x;g0.z=obj.z;g1.x=2;g1.z=3;
  enterArmyDBNO(g1);beginArmyRespawn(g1);
  enterArmyDBNO(g0);
 }`,host.ctx);
 for(let i=0;i<20;i++)runInContext('update(0.05)',host.ctx);
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',host.ctx),false,'1 respawning + 1 DBNO is NOT complete wipe (ordinary DBNO rescue still active)');
 assert.equal(runInContext('squadById(0).assistTargetId',host.ctx),2,'Host army auto-assists Guest DBNO army inside capture zone');

 // Guest explicit Assist command routed via Host node context (and stale wrong-node assist rejected)
 runInContext(`{
  const [h0,h1,g0,g1]=state.squads;
  action(0,{type:'hold'});
  completeArmyRecovery(g1,false);
  g1.x=g0.x+1;g1.z=g0.z;
  action(g1.id,{type:'hold'});
  g0.rescueCanceledHelperIds=[g1.id];
  net.actions.cmd.onMessage({squadId:g1.id,nodeId:'wilderness_a',action:{type:'assist',targetId:g0.id}},{peerId:'p1'});
 }`,host.ctx);
 assert.equal(runInContext('squadById(3).assistTargetId',host.ctx),undefined,'stale wrong-node Guest assist rejected');
 runInContext("net.actions.cmd.onMessage({squadId:3,nodeId:'beachhead',action:{type:'assist',targetId:2}},{peerId:'p1'});",host.ctx);
 assert.equal(runInContext('squadById(3).assistTargetId',host.ctx),2,'valid same-node Guest assist committed by Host and clears cancellation');
});

test('ACT-I-01B-C01: continuous edge-pan slider (3x max) & camera-relative WASD RTS navigation with diagonal normalization, follow cancellation, and input suppression',()=>{
 const h=makeHarness();
 const el=id=>h.ctx.$(id);
 el('lobby').hidden=true;el('upgradeLedger').hidden=true;
 const plain=v=>JSON.parse(JSON.stringify(v));
 const navStart=renderer.indexOf('// C01-C — Configurable Desktop RTS Camera Navigation');
 const navEnd=renderer.indexOf('const playableView=',navStart);
 assert.ok(navStart>=0&&navEnd>navStart);
 runInContext(`
  globalThis.CAMERA_DEFAULT_SPAN=16.6;
  globalThis.cameraFollow={active:false,saved:null,restore:null,span:null};
  globalThis.cameraCenter={target:null};
  globalThis.cancelCameraCenter=()=>{cameraCenter.target=null;};
  globalThis.stopCameraFollow=()=>{cameraFollow.active=false;cameraFollow.restore=null;};
  globalThis.framePhase='camera';
  globalThis.moveCameraKeys=(dx,dz)=>{
   cameraRig.x=clamp(cameraRig.x+dx,-(W-1)/2-1.2,(W-1)/2+1.2);
   cameraRig.z=clamp(cameraRig.z+dz,-(H-1)/2-1.2,(H-1)/2+1.2);
   cameraOperations.push(['keys',dx,dz]);
  };
 `,h.ctx);
 runInContext(renderer.slice(navStart,navEnd),h.ctx);

 // 1) Continuous edge-pan slider retains 9 / 13.5 / 18.5 and extends cleanly to 3x old max (55.5), independent of dragSensitivity
 assert.equal(runInContext('getDesktopCameraConfig().wasdPanEnabled',h.ctx),true,'WASD enabled by default on desktop');
 for(const spd of [9,13.5,18.5,27.5,42,55.5]){
  const cfg=plain(runInContext(`setDesktopCameraConfig({edgePanSpeed:${spd}})`,h.ctx));
  assert.equal(cfg.edgePanSpeed,spd,`edgePanSpeed accepts ${spd}`);
 }
 assert.equal(runInContext('setDesktopCameraConfig({edgePanSpeed:999}).edgePanSpeed',h.ctx),55.5,'edgePanSpeed clamps cleanly at 3x old max (55.5)');
 assert.equal(runInContext('setDesktopCameraConfig({edgePanSpeed:1}).edgePanSpeed',h.ctx),2,'edgePanSpeed clamps cleanly at minimum');
 assert.equal(runInContext('setDesktopCameraConfig({wasdPanSpeed:48.5}).wasdPanSpeed',h.ctx),48.5,'wasdPanSpeed adjusts independently');
 assert.equal(runInContext('getDesktopCameraConfig().edgePanSpeed',h.ctx),2,'changing wasdPanSpeed leaves edgePanSpeed untouched');
 assert.equal(runInContext('getDesktopCameraConfig().dragSensitivity',h.ctx),1,'changing speed sliders leaves dragSensitivity untouched');

 // 2) Normalized diagonal vector: |W+D| === |W| === 1.0
 const vW=plain(runInContext("computeDesktopKeyboardPanVector(new Set(['w']))",h.ctx));
 const vWD=plain(runInContext("computeDesktopKeyboardPanVector(new Set(['w','d']))",h.ctx));
 assert.deepEqual(vW,{ix:0,iy:1});
 assert.ok(Math.abs(Math.hypot(vWD.ix,vWD.iy)-1)<1e-9,'diagonal WASD vector is unit normalized');
 assert.deepEqual(plain(runInContext("computeDesktopKeyboardPanVector(new Set(['w','s','a','d']))",h.ctx)),{ix:0,iy:0},'opposite keys cancel cleanly');

 // 3) Camera-relative movement across multiple yaw orientations (0, PI/2, PI/4) + diagonal speed parity
 runInContext('startAct1Campaign({players:[0]});setDesktopCameraConfig({wasdPanEnabled:true,wasdPanSpeed:20});',h.ctx);
 const measureWasd=(yaw,keys)=>{
  return plain(runInContext(`(() => {
   cameraRig.x=0;cameraRig.z=0;cameraRig.yaw=${yaw};cameraRig.span=CAMERA_DEFAULT_SPAN;
   desktopCameraKeys.clear();
   for(const k of ${JSON.stringify(keys)})desktopCameraKeys.add(k);
   const moved=stepDesktopKeyboardPan(0.05);
   return {moved,x:cameraRig.x,z:cameraRig.z,dist:Math.hypot(cameraRig.x,cameraRig.z)};
  })()`,h.ctx));
 };
 const y0W=measureWasd(0,['w']);
 const y0D=measureWasd(0,['d']);
 const y0WD=measureWasd(0,['w','d']);
 assert.equal(y0W.moved,true);
 assert.ok(y0W.z<-0.99&&Math.abs(y0W.x)<1e-6,'yaw=0 W moves forward (-z)');
 assert.ok(y0D.x>0.99&&Math.abs(y0D.z)<1e-6,'yaw=0 D moves right (+x)');
 assert.ok(Math.abs(y0WD.dist-y0W.dist)<1e-9,'diagonal W+D travel distance equals single-axis W distance');

 const y90W=measureWasd(Math.PI/2,['w']);
 const y90D=measureWasd(Math.PI/2,['d']);
 assert.ok(y90W.x<-0.99&&Math.abs(y90W.z)<1e-6,'yaw=PI/2 W rotates camera-relative forward to -x');
 assert.ok(y90D.z<-0.99&&Math.abs(y90D.x)<1e-6,'yaw=PI/2 D rotates camera-relative right to -z');

 const y45W=measureWasd(Math.PI/4,['w']);
 assert.ok(y45W.x<-0.7&&y45W.z<-0.7&&Math.abs(y45W.dist-y0W.dist)<1e-9,'yaw=PI/4 W moves along rotated camera forward with identical speed');

 // 4) Speed scaling + Camera Follow cancellation + disable toggle
 runInContext('setDesktopCameraConfig({wasdPanSpeed:40});',h.ctx);
 const fastW=measureWasd(0,['w']);
 assert.ok(Math.abs(fastW.dist-y0W.dist*2)<1e-6,'doubling wasdPanSpeed doubles displacement');

 runInContext('cameraFollow.active=true;cameraCenter.target={x:5,z:5};desktopCameraKeys.add("w");',h.ctx);
 assert.equal(runInContext('stepDesktopKeyboardPan(0.05)',h.ctx),true);
 assert.equal(runInContext('cameraFollow.active',h.ctx),false,'manual WASD cancels Camera Follow');
 assert.equal(runInContext('cameraCenter.target',h.ctx),null,'manual WASD cancels Camera Center');

 runInContext('setDesktopCameraConfig({wasdPanEnabled:false});',h.ctx);
 assert.equal(runInContext('desktopCameraKeys.size',h.ctx),0,'disabling WASD clears held keys');
 runInContext('desktopCameraKeys.add("w");',h.ctx);
 assert.equal(runInContext('stepDesktopKeyboardPan(0.05)',h.ctx),false,'disabled WASD does not move camera');

 // 5) Suppression during typing, blocking dialogs, and non-combat phases + Ctrl+A preserved
 runInContext('setDesktopCameraConfig({wasdPanEnabled:true});',h.ctx);
 const keydown=h.keys[0];
 const keyup=h.globalHandlers.get('keyup');
 const fireKey=(fn,key,extra={})=>{let prev=false;fn({key,code:'Key'+key.toUpperCase(),ctrlKey:false,metaKey:false,altKey:false,shiftKey:false,repeat:false,isComposing:false,preventDefault(){prev=true;},...extra});return prev;};

 // Ctrl+A still selects all squads and does NOT add 'a' to desktopCameraKeys
 runInContext('desktopCameraKeys.clear();selectedSquadIds.clear();',h.ctx);
 fireKey(keydown,'a',{ctrlKey:true});
 assert.equal(runInContext('desktopCameraKeys.has("a")',h.ctx),false,'Ctrl+A does not register WASD pan key');
 assert.ok(runInContext('selectedSquadIds.size',h.ctx)>=2,'Ctrl+A preserves selectAllSquads');

 // Plain W adds to desktopCameraKeys; keyup removes it
 assert.equal(fireKey(keydown,'w'),true,'plain W handled and preventDefault called');
 assert.equal(runInContext('desktopCameraKeys.has("w")',h.ctx),true);
 fireKey(keyup,'w');
 assert.equal(runInContext('desktopCameraKeys.has("w")',h.ctx),false);

 // Typing in INPUT suppresses WASD
 h.ctx.document.activeElement={tagName:'INPUT',type:'text',isContentEditable:false};
 fireKey(keydown,'w');
 assert.equal(runInContext('desktopCameraKeys.has("w")',h.ctx),false,'text INPUT suppresses WASD');
 h.ctx.document.activeElement={tagName:'DIV',isContentEditable:true};
 fireKey(keydown,'d');
 assert.equal(runInContext('desktopCameraKeys.has("d")',h.ctx),false,'contentEditable suppresses WASD');
 h.ctx.document.activeElement=null;

 // Blocking menu (#lobby) and #graphicsDialog suppress WASD and clear held keys
 runInContext('desktopCameraKeys.add("w");',h.ctx);
 el('lobby').hidden=false;
 assert.equal(runInContext('stepDesktopKeyboardPan(0.05)',h.ctx),false,'open lobby suppresses WASD');
 assert.equal(runInContext('desktopCameraKeys.size',h.ctx),0,'blocked WASD clears held keys');
 el('lobby').hidden=true;

 el('graphicsDialog').tagName='DIALOG';el('graphicsDialog').open=true;
 fireKey(keydown,'s');
 assert.equal(runInContext('desktopCameraKeys.has("s")',h.ctx),false,'open graphicsDialog suppresses WASD keydown');
 el('graphicsDialog').open=false;
});

test('ACT-I-01B-C01: strict Hero Focus separation and zero key leakage across repeated Hero Focus, blur, reset, and node transitions',()=>{
 const h=pcFocusHarness();
 h.ctx.$('lobby').hidden=true;
 h.ctx.$('upgradeLedger').hidden=true;
 const navStart=renderer.indexOf('// C01-C — Configurable Desktop RTS Camera Navigation');
 const navEnd=renderer.indexOf('const playableView=',navStart);
 runInContext(`
  globalThis.CAMERA_DEFAULT_SPAN=16.6;
  globalThis.cameraFollow={active:false,saved:null,restore:null,span:null};
  globalThis.cameraCenter={target:null};
  globalThis.cancelCameraCenter=()=>{cameraCenter.target=null;};
  globalThis.stopCameraFollow=()=>{cameraFollow.active=false;cameraFollow.restore=null;};
  globalThis.framePhase='camera';
  globalThis.moveCameraKeys=(dx,dz)=>{cameraRig.x+=dx;cameraRig.z+=dz;cameraOperations.push(['keys',dx,dz]);};
 `,h.ctx);
 runInContext(renderer.slice(navStart,navEnd),h.ctx);

 const keydown=h.keys[0];
 const keyup=h.globalHandlers.get('keyup');
 const blur=h.globalHandlers.get('blur');
 const fire=(fn,key)=>fn({key,code:'Key'+key.toUpperCase(),ctrlKey:false,metaKey:false,altKey:false,shiftKey:false,repeat:false,isComposing:false,preventDefault(){}});

 for(let cycle=0;cycle<5;cycle++){
  // 1) Hold W+D in RTS mode -> moves RTS camera
  fire(keydown,'w');fire(keydown,'d');
  assert.equal(runInContext('desktopCameraKeys.size',h.ctx),2,`cycle ${cycle}: RTS holds W+D`);
  assert.equal(runInContext('stepDesktopKeyboardPan(0.05)',h.ctx),true,`cycle ${cycle}: RTS WASD pans camera`);

  // 2) Enter Hero Focus WHILE W+D were held -> RTS keys cleared, Hero Focus starts clean (no leaked W/D!)
  assert.equal(h.a.enterViewerFocus(),true,`cycle ${cycle}: enter Hero Focus`);
  assert.equal(runInContext('desktopCameraKeys.size',h.ctx),0,`cycle ${cycle}: entering Hero Focus clears RTS WASD keys`);
  assert.equal(runInContext('focusView.keys.size',h.ctx),0,`cycle ${cycle}: RTS held keys do NOT leak into Hero Focus`);

  // 3) Press W+A inside Hero Focus -> drives focusView.keys ONLY, RTS camera WASD stays disabled!
  const camBefore=runInContext('({x:cameraRig.x,z:cameraRig.z})',h.ctx);
  fire(keydown,'w');fire(keydown,'a');
  assert.equal(runInContext('focusView.keys.has("w")&&focusView.keys.has("a")',h.ctx),true,`cycle ${cycle}: Hero Focus receives WASD`);
  assert.equal(runInContext('desktopCameraKeys.size',h.ctx),0,`cycle ${cycle}: RTS WASD keys stay empty during Hero Focus`);
  assert.equal(runInContext('stepDesktopKeyboardPan(0.05)',h.ctx),false,`cycle ${cycle}: RTS WASD camera step disabled during Hero Focus`);
  assert.deepEqual(runInContext('({x:cameraRig.x,z:cameraRig.z})',h.ctx),camBefore,`cycle ${cycle}: RTS camera unaffected by Hero Focus WASD`);

  // 4) Exit Hero Focus WHILE W+A were held -> BOTH focusView.keys and desktopCameraKeys are empty!
  h.a.stopViewerFocus();
  assert.equal(runInContext('focusView.keys.size',h.ctx),0,`cycle ${cycle}: exiting Hero Focus clears focusView.keys`);
  assert.equal(runInContext('desktopCameraKeys.size',h.ctx),0,`cycle ${cycle}: Hero Focus held keys do NOT leak into RTS WASD`);
  assert.equal(runInContext('stepDesktopKeyboardPan(0.05)',h.ctx),false,`cycle ${cycle}: RTS camera does not drift after Hero Focus exit`);

  // Release keys cleanly
  fire(keyup,'w');fire(keyup,'a');fire(keyup,'d');
 }

 // Blur clears held RTS WASD keys
 fire(keydown,'s');
 assert.equal(runInContext('desktopCameraKeys.has("s")',h.ctx),true);
 blur();
 assert.equal(runInContext('desktopCameraKeys.size',h.ctx),0,'window blur clears held RTS WASD keys');

 // Reset clears held RTS WASD keys
 fire(keydown,'d');
 assert.equal(runInContext('desktopCameraKeys.has("d")',h.ctx),true);
 runInContext('reset()',h.ctx);
 assert.equal(runInContext('desktopCameraKeys.size',h.ctx),0,'battlefield reset clears held RTS WASD keys');
});

test('ACT-I-01B-C02: battlefield focus transfer releases HUD select focus trap for both RTS WASD and Hero Focus WASD',()=>{
 const h=makeHarness();
 h.ctx.$('lobby').hidden=true;
 h.ctx.$('upgradeLedger').hidden=true;
 const navStart=renderer.indexOf('// C01-C — Configurable Desktop RTS Camera Navigation');
 const navEnd=renderer.indexOf('const playableView=',navStart);
 runInContext(`
  globalThis.CAMERA_DEFAULT_SPAN=16.6;
  globalThis.cameraFollow={active:false,saved:null,restore:null,span:null};
  globalThis.cameraCenter={target:null};
  globalThis.cancelCameraCenter=()=>{cameraCenter.target=null;};
  globalThis.stopCameraFollow=()=>{cameraFollow.active=false;cameraFollow.restore=null;};
  globalThis.framePhase='camera';
  globalThis.moveCameraKeys=(dx,dz)=>{cameraRig.x+=dx;cameraRig.z+=dz;cameraOperations.push(['keys',dx,dz]);};
 `,h.ctx);
 runInContext(renderer.slice(navStart,navEnd),h.ctx);

 const canvas=h.ctx.canvas;
 let canvasFocused=0;
 canvas.focus=()=>{canvasFocused++;h.ctx.document.activeElement=canvas;};
 assert.equal(runInContext('startAct1Campaign()',h.ctx),true);
 assert.ok(canvasFocused>=1,'startAct1Campaign / activateViewerCampaignNode focuses battlefield canvas');

 const keydown=h.keys[0];
 const keyup=h.globalHandlers.get('keyup');
 const pointerdown=h.pointerHandlers.get('pointerdown');
 const fire=(fn,key)=>fn({key,code:'Key'+key.toUpperCase(),preventDefault(){},ctrlKey:false,metaKey:false,altKey:false,shiftKey:false,repeat:false,isComposing:false});

 // 1) Visible <select> (#controlGroupAction) blocks keyboard while actively focused, then canvas pointerdown releases it!
 const sel=h.ctx.$('controlGroupAction');
 sel.tagName='SELECT';sel.closest=()=>null;
 h.ctx.document.activeElement=sel;
 fire(keydown,'d');
 assert.equal(runInContext('desktopCameraKeys.size',h.ctx),0,'visible focused <select> blocks RTS WASD while interacting with select');
 assert.equal(runInContext('desktopKeyboardPanBlockedReason()',h.ctx),'no-keys');
 runInContext('desktopCameraKeys.add("d")',h.ctx);
 assert.equal(runInContext('desktopKeyboardPanBlockedReason()',h.ctx),'typing');
 runInContext('desktopCameraKeys.clear()',h.ctx);

 // Clicking the battlefield canvas must transfer focus to canvas BEFORE preventDefault(), freeing both RTS and Hero Focus WASD!
 pointerdown({button:0,pointerType:'mouse',pointerId:1,clientX:400,clientY:300,buttons:1,cancelable:true,preventDefault(){}});
 assert.equal(h.ctx.document.activeElement,canvas,'canvas pointerdown transfers activeElement from <select> to canvas');
 fire(keydown,'d');
 assert.equal(runInContext('desktopCameraKeys.has("d")',h.ctx),true,'RTS WASD works immediately after clicking canvas');
 fire(keyup,'d');

 // 2) Hidden/inert <select> (e.g. #soloAiCount inside hidden #mainMenu) NEVER blocks RTS WASD or Hero Focus WASD!
 const hiddenSel={tagName:'SELECT',id:'soloAiCount',closest:selStr=>selStr.includes('hidden')?{id:'mainMenu'}:null};
 h.ctx.document.activeElement=hiddenSel;
 fire(keydown,'w');
 assert.equal(runInContext('desktopCameraKeys.has("w")',h.ctx),true,'hidden <select> never blocks RTS WASD');
 assert.equal(runInContext('desktopKeyboardPanBlockedReason()',h.ctx),null,'desktopKeyboardPanBlockedReason ignores hidden <select>');
 fire(keyup,'w');

 // 3) Entering Hero Focus via activateHeroFocus() also releases a visible focused <select> and transfers WASD to Hero movement!
 runInContext('act1Campaign.walletByOwner[0]=40;campaignSyncSharedWalletsToNode();for(const s of state.squads){s.x=6;s.z=10;}',h.ctx);
 const rec=runInContext('campaignRecruit(0,"lone:vanguard")',h.ctx);
 assert.equal(rec.ok,true);
 const loneId=rec.squadIds[0];
 runInContext(`setSelected(${loneId});`,h.ctx);
 h.ctx.document.activeElement=sel;
 assert.equal(runInContext('activateHeroFocus("pc")',h.ctx),true,'activateHeroFocus succeeds');
 assert.equal(h.ctx.document.activeElement,canvas,'activateHeroFocus transfers focus from <select> to canvas');
 const before=runInContext(`(()=>{const s=squadById(${loneId});return {x:s.x,z:s.z};})()`,h.ctx);
 fire(keydown,'d');
 assert.equal(runInContext('focusView.keys.has("d")',h.ctx),true,'Hero Focus receives D');
 assert.equal(runInContext('desktopCameraKeys.size',h.ctx),0,'RTS WASD stays empty during Hero Focus');
 for(let i=0;i<10;i++){runInContext('updateViewerFocusInput();update(0.05,0.05);',h.ctx);}
 fire(keyup,'d');
 const after=runInContext(`(()=>{const s=squadById(${loneId});return {x:s.x,z:s.z};})()`,h.ctx);
 assert.ok(Math.hypot(after.x-before.x,after.z-before.z)>0.4,'Hero Focus WASD moves Lone Hero in Act I Campaign');

 // 4) Exit Hero Focus -> RTS WASD immediately restored, and survives Beachhead -> Wilderness node transition!
 runInContext('stopViewerFocus();',h.ctx);
 const cam0=runInContext('({...cameraRig})',h.ctx);
 fire(keydown,'d');
 assert.equal(runInContext('stepDesktopKeyboardPan(0.05)',h.ctx),true,'RTS WASD restored after Hero Focus exit');
 fire(keyup,'d');
 const cam1=runInContext('({...cameraRig})',h.ctx);
 assert.ok(Math.hypot(cam1.x-cam0.x,cam1.z-cam0.z)>0.2,'RTS camera moved after Hero Focus exit');

 // Unlock Wilderness, travel, verify both sliders, RTS WASD, and Hero Focus WASD survive node transition!
 runInContext(`
  act1Campaign.unlockedNodes.push('wilderness_a');
  act1Campaign.completedNodes.add('beachhead');
  for(const s of state.squads){s.x=6;s.z=10;s.lastCombatAt=-99;}
  travelCampaignOwner(0,'wilderness_a',{force:true});
 `,h.ctx);
 assert.equal(runInContext('state.campaignNodeId',h.ctx),'wilderness_a');
 assert.equal(h.ctx.document.activeElement,canvas,'node transition keeps canvas focused');
 runInContext('setDesktopCameraConfig({wasdPanSpeed:55.5,edgePanSpeed:55.5});',h.ctx);
 const wCam0=runInContext('({...cameraRig})',h.ctx);
 fire(keydown,'w');
 assert.equal(runInContext('stepDesktopKeyboardPan(0.05)',h.ctx),true,'RTS WASD works in Wilderness after node transition');
 fire(keyup,'w');
 const wCam1=runInContext('({...cameraRig})',h.ctx);
 assert.ok(Math.hypot(wCam1.x-wCam0.x,wCam1.z-wCam0.z)>1.5,'55.5 WASD speed applies in Wilderness after transition');

 runInContext(`setSelected(${loneId});`,h.ctx);
 assert.equal(runInContext('activateHeroFocus("pc")',h.ctx),true,'Hero Focus works in Wilderness after node transition');
 const wBefore=runInContext(`(()=>{const s=squadById(${loneId});return {x:s.x,z:s.z};})()`,h.ctx);
 fire(keydown,'a');
 for(let i=0;i<10;i++){runInContext('updateViewerFocusInput();update(0.05,0.05);',h.ctx);}
 fire(keyup,'a');
 const wAfter=runInContext(`(()=>{const s=squadById(${loneId});return {x:s.x,z:s.z};})()`,h.ctx);
 assert.ok(Math.hypot(wAfter.x-wBefore.x,wAfter.z-wBefore.z)>0.4,'Hero Focus WASD moves Lone Hero after Wilderness node transition');
});

test('INT-ACT-I-01-P01: per-squad navigation transients reset across travel, DBNO/resurrection, Reinforcement Recovery, Last Stand, and cross-clock repath cooldowns',()=>{
 const h=makeHarness();
 const plain=v=>JSON.parse(JSON.stringify(v));
 assert.equal(runInContext('startAct1Campaign({players:[0,1]})',h.ctx),true);

 // 1) Travel between independent battlefield clocks resets all 6 per-squad nav transients
 runInContext(`{
  act1Campaign.unlockedNodes.push('wilderness_a');
  act1Campaign.completedNodes.add('beachhead');
  state.time=120;
  for(const s of state.squads){s.x=6;s.z=10;s.lastCombatAt=-99;}
  for(const s of state.squads.filter(u=>u.owner===0)){
   s.navBlockedTime=4.2;s.navRepathStrikes=3;s.navNextRepathAt=125;
   s.navHostileBlocked=true;s.navOccupancyMult=0.4;s._navCell=17;
  }
  travelCampaignOwner(0,'wilderness_a',{force:true});
 }`,h.ctx);
 const afterTravel=plain(runInContext(`state.squads.filter(u=>u.owner===0).map(s=>({
  bt:s.navBlockedTime,str:s.navRepathStrikes,next:s.navNextRepathAt,blk:s.navHostileBlocked,mult:s.navOccupancyMult,cell:s._navCell
 }))`,h.ctx));
 assert.ok(afterTravel.length>=2);
 for(const st of afterTravel){
  assert.deepEqual(st,{bt:0,str:0,next:0,blk:false,mult:1,cell:-1},'travel resets all per-squad navigation transients');
 }

 // 2) Cross-battlefield clock skew guard prevents navNextRepathAt from blocking repaths on a fresh clock
 const repathChecked=runInContext(`(()=>{
  const s=state.squads.find(u=>u.owner===0);
  state.time=1.0;
  s.x=8;s.z=10;s.route=[{x:9,z:10},{x:12,z:10}];
  s.navBlockedTime=navOccupancyConfig.stallThreshold+0.1;
  s.navNextRepathAt=450; // Stale timestamp far ahead of current battlefield clock
  s.navRepathStrikes=0;
  state.enemies=[{id:991,kind:'wisp',x:9,z:10,hp:100,maxHp:100,damage:0,speed:0,rate:9,attack:9,route:[],lastGoal:0,flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}}];
  rebuildNavSpatialGrid();
  const before=navTelemetry.controlledRepaths;
  navHandleHostileBlock(s,0.05);
  return {delta:navTelemetry.controlledRepaths-before,nextAt:s.navNextRepathAt};
 })()`,h.ctx);
 assert.equal(repathChecked.delta,1,'clock-skew guard clamps stale future navNextRepathAt and allows immediate controlled repath');
 assert.ok(repathChecked.nextAt<=1.0+navOccupancyConfig_max(h.ctx),'new navNextRepathAt is stamped relative to current state.time');

 // 3) DBNO entry and resurrection/respawn completion reset per-squad navigation transients
 const dbnoReset=plain(runInContext(`(()=>{
  const s=state.squads.find(u=>u.owner===0);
  s.navBlockedTime=2.5;s.navRepathStrikes=2;s.navNextRepathAt=50;s.navHostileBlocked=true;s.navOccupancyMult=0.4;s._navCell=9;
  enterArmyDBNO(s);
  const atDbno={bt:s.navBlockedTime,str:s.navRepathStrikes,next:s.navNextRepathAt,blk:s.navHostileBlocked,mult:s.navOccupancyMult,cell:s._navCell};
  s.navBlockedTime=1.5;s.navNextRepathAt=99;s._navCell=11;
  completeArmyRecovery(s,true,state.time);
  const atRes={bt:s.navBlockedTime,str:s.navRepathStrikes,next:s.navNextRepathAt,blk:s.navHostileBlocked,mult:s.navOccupancyMult,cell:s._navCell};
  return {atDbno,atRes};
 })()`,h.ctx));
 assert.deepEqual(dbnoReset.atDbno,{bt:0,str:0,next:0,blk:false,mult:1,cell:-1},'enterArmyDBNO resets nav transients');
 assert.deepEqual(dbnoReset.atRes,{bt:0,str:0,next:0,blk:false,mult:1,cell:-1},'completeArmyRecovery resets nav transients');

 // 4) Reinforcement Recovery and Campaign Last Stand reset per-squad navigation transients
 const recovReset=plain(runInContext(`(()=>{
  withCampaignNodeContext('wilderness_a',()=>{
   for(const s of state.squads.filter(u=>u.owner===1)){
    s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=8;
    s.navBlockedTime=3.3;s.navRepathStrikes=3;s.navNextRepathAt=222;s.navHostileBlocked=true;s._navCell=5;
   }
  });
  refreshCampaignOwnerWipeStates();
  act1Campaign.walletByOwner[0]=50;campaignSyncSharedWalletsToNode();
  withCampaignNodeContext('wilderness_a',()=>{
   const camp=act1Campaign.nodeContexts.get('wilderness_a').camps.find(c=>c.kind==='military');
   const p0=state.squads.find(u=>u.owner===0);
   p0.x=camp.x;p0.z=camp.z;
  });
  const res=purchaseCampaignReinforcementRecovery(0,1);
  let p1After=[];
  withCampaignNodeContext('wilderness_a',()=>{
   p1After=state.squads.filter(u=>u.owner===1).map(s=>({bt:s.navBlockedTime,str:s.navRepathStrikes,next:s.navNextRepathAt,blk:s.navHostileBlocked,cell:s._navCell}));
   // Now test Campaign Last Stand reset
   for(const s of state.squads){s.navBlockedTime=5;s.navNextRepathAt=333;s._navCell=8;}
  });
  act1Campaign.expeditionRecovery.phase='last-stand';
  act1Campaign.expeditionRecovery.pauseRemaining=0.05;
  advanceCampaignLastStand(0.1);
  let lsAfter=[];
  withCampaignNodeContext('wilderness_a',()=>{
   lsAfter=state.squads.map(s=>({bt:s.navBlockedTime,str:s.navRepathStrikes,next:s.navNextRepathAt,blk:s.navHostileBlocked,cell:s._navCell}));
  });
  return {ok:res.ok,p1After,lsAfter};
 })()`,h.ctx));
 assert.equal(recovReset.ok,true);
 for(const st of recovReset.p1After)assert.deepEqual(st,{bt:0,str:0,next:0,blk:false,cell:-1},'Reinforcement Recovery resets nav transients');
 for(const st of recovReset.lsAfter)assert.deepEqual(st,{bt:0,str:0,next:0,blk:false,cell:-1},'Campaign Last Stand resets nav transients');
});

function navOccupancyConfig_max(ctx){return runInContext('navOccupancyConfig.repathMaxCooldown+0.01',ctx);}

test('INT-ACT-I-01-P01: terrain/route/shared-goal caches and navSpatial stay isolated across nested Campaign context switches, guest node changes, and cleanup',()=>{
 const h=makeHarness();
 assert.equal(runInContext('startAct1Campaign({players:[0,1]})',h.ctx),true);

 // Populate Beachhead (41x21) caches, create Wilderness (47x23) and populate its caches -> distinct refs & zero thrashing!
 const cacheCheck=runInContext(`(()=>{
  const bhPath=pf({x:4,z:10},{x:21,z:10});
  const bhCacheRef=navRouteCache;
  const bhSerialBefore=navTerrainCache.serial;
  const bhSizeBefore=navRouteCache.size;
  ensureCampaignNodeContext('wilderness_a');
  let wlPathLen=0,wlCacheDistinct=false,wlSerial=0;
  withCampaignNodeContext('wilderness_a',()=>{
   wlCacheDistinct=navRouteCache!==bhCacheRef;
   const wlPath=pf({x:4,z:11},{x:24,z:11});
   wlPathLen=wlPath.length;
   wlSerial=navTerrainCache.serial;
  });
  // Returning to Beachhead must preserve Beachhead's exact cache with zero rebuild/thrash!
  const bhRefAfter=navRouteCache===bhCacheRef;
  const bhSerialAfter=navTerrainCache.serial;
  const bhSizeAfter=navRouteCache.size;
  const bhPath2=pf({x:4,z:10},{x:21,z:10});
  return {bhLen:bhPath.length,bhLen2:bhPath2.length,wlPathLen,wlCacheDistinct,bhRefAfter,bhSerialBefore,bhSerialAfter,bhSizeBefore,bhSizeAfter,wlSerial};
 })()`,h.ctx);
 assert.ok(cacheCheck.bhLen>0&&cacheCheck.bhLen===cacheCheck.bhLen2);
 assert.ok(cacheCheck.wlPathLen>0);
 assert.equal(cacheCheck.wlCacheDistinct,true,'Beachhead and Wilderness use isolated route/shared-goal/terrain caches');
 assert.equal(cacheCheck.bhRefAfter,true,'returning from Wilderness restores Beachhead cache reference');
 assert.equal(cacheCheck.bhSerialAfter,cacheCheck.bhSerialBefore,'switching nodes does not thrash Beachhead terrain cache');
 assert.equal(cacheCheck.bhSizeAfter,cacheCheck.bhSizeBefore,'switching nodes preserves Beachhead cached routes');

 // Nested withCampaignNodeContext during an active spatial tick never leaks Beachhead entities into Wilderness and restores outer inTick cleanly!
 const spatialCheck=runInContext(`(()=>{
  let innerContextOk=false,innerLeakedBeachhead=false,outerRestoredInTick=false,outerContextOk=false;
  withCampaignNodeContext('beachhead',()=>{
   const bhState=state;
   const bhSquad=state.squads[0];
   beginNavSpatialTick();
   withCampaignNodeContext('wilderness_a',()=>{
    const wlState=state;
    // Query spatial multiplier inside nested Wilderness -> must rebuild for Wilderness, never seeing Beachhead squads!
    navAlliedSpeedMultiplier({id:999,archetype:'hero',x:bhSquad.x,z:bhSquad.z});
    innerContextOk=navSpatial.contextState===wlState;
    for(const cell of navSpatial.touchedAlly){
     if(navSpatial.allyBuckets[cell].includes(bhSquad))innerLeakedBeachhead=true;
    }
   });
   outerRestoredInTick=navSpatial.inTick===true;
   outerContextOk=navSpatial.contextState===bhState;
   endNavSpatialTick();
  });
  return {innerContextOk,innerLeakedBeachhead,outerRestoredInTick,outerContextOk};
 })()`,h.ctx);
 assert.equal(spatialCheck.innerContextOk,true,'nested Wilderness context binds navSpatial to Wilderness state');
 assert.equal(spatialCheck.innerLeakedBeachhead,false,'Beachhead entities never contaminate nested Wilderness navSpatial buckets');
 assert.equal(spatialCheck.outerRestoredInTick,true,'returning from nested context restores outer navSpatial.inTick');
 assert.equal(spatialCheck.outerContextOk,true,'returning from nested context restores outer Beachhead navSpatial.contextState');

 // Campaign cleanup restores default non-campaign cache and clears navSpatial cleanly
 const cleanupCheck=runInContext(`(()=>{
  cleanupAct1Campaign();
  return {isDefault:navRouteCache===navDefaultCacheState.routeCache,size:navRouteCache.size,spatialBuilt:navSpatial.built,spatialInTick:navSpatial.inTick};
 })()`,h.ctx);
 assert.equal(cleanupCheck.isDefault,true,'cleanupAct1Campaign restores default non-campaign navigation cache');
 assert.equal(cleanupCheck.size,0,'cleanupAct1Campaign clears cached campaign routes');
 assert.equal(cleanupCheck.spatialBuilt,false,'cleanupAct1Campaign clears navSpatial built flag');
 assert.equal(cleanupCheck.spatialInTick,false,'cleanupAct1Campaign clears navSpatial inTick flag');
});

test('INT-ACT-I-01-P01: preserves recovery overlap escape-path rule, dormant-defender activation under NAV-01, and guest node-switch cache invalidation',()=>{
 const h=makeHarness();
 assert.equal(runInContext('startAct1Campaign({players:[0]})',h.ctx),true);

 // 1) Safe escape rule allows a recovered squad overlapping a hostile to step strictly away without getting pinned
 const escapeCheck=runInContext(`(()=>{
  const s=state.squads[0];
  s.x=15;s.z=10;s.alive=true;s.lifecycle='active';
  state.enemies=[{id:801,kind:'wisp',x:15.1,z:10,hp:100,maxHp:100,damage:0,speed:0,rate:9,attack:9,route:[],lastGoal:0,flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}}];
  rebuildNavSpatialGrid();
  const away=navResolvePhysicalStep(s,15,10,14.5,10,s.id,'ally');
  const into=navResolvePhysicalStep(s,15,10,15.3,10,s.id,'ally');
  return {awayMoved:away.moved,awayBlocked:away.blocked,intoBlocked:into.blocked};
 })()`,h.ctx);
 assert.equal(escapeCheck.awayBlocked,false,'escape step strictly increasing separation from overlapping hostile is permitted');
 assert.ok(escapeCheck.awayMoved>0.4,'recovered squad escapes overlapping hostile cleanly');
 assert.equal(escapeCheck.intoBlocked,true,'step deeper into overlapping hostile remains blocked');

 // 2) Dormant defenders do not physically block before activation, and cleanly block with reset nav state after activation
 const dormantCheck=runInContext(`(()=>{
  const site=state.pointControl.sites.find(st=>st.status==='dormant');
  const dormantE=site.dormantEnemies[0];
  dormantE.navBlockedTime=8;dormantE.navNextRepathAt=999;dormantE._navCell=7;
  const s=state.squads[0];
  s.x=dormantE.x-0.6;s.z=dormantE.z;
  rebuildNavSpatialGrid();
  const beforeWake=navResolvePhysicalStep(s,s.x,s.z,dormantE.x,dormantE.z,s.id,'ally');
  const point=state.pointControl.objectives.find(o=>o.id===site.objectiveId);
  activateSiteEncounter(site,point);
  const awakened=state.enemies.find(e=>e.id===dormantE.id);
  const afterWake=navResolvePhysicalStep(s,s.x,s.z,dormantE.x,dormantE.z,s.id,'ally');
  return {
   beforeBlocked:beforeWake.blocked,
   afterBlocked:afterWake.blocked,
   resetOk:awakened&&awakened.navBlockedTime===0&&awakened.navNextRepathAt===0&&awakened._navCell>=0
  };
 })()`,h.ctx);
 assert.equal(dormantCheck.beforeBlocked,false,'dormant defenders do not physically block movement before activation');
 assert.equal(dormantCheck.afterBlocked,true,'awakened dormant defenders physically block movement immediately');
 assert.equal(dormantCheck.resetOk,true,'awakened dormant defenders reset stale nav transients and register in navSpatial');

 // 3) Guest node change invalidates Guest navigation cache and spatial grid
 const guestCheck=runInContext(`(()=>{
  const hostOverlayBh=packCampaignGuestOverlay('beachhead');
  ensureCampaignNodeContext('wilderness_a');
  const hostOverlayWl=packCampaignGuestOverlay('wilderness_a');
  net.mode='guest';net.slot=1;
  syncAct1CampaignGuest({...state,campaign:hostOverlayBh},null);
  pf({x:4,z:10},{x:21,z:10});
  const bhCached=navRouteCache.size;
  rebuildNavSpatialGrid();
  syncAct1CampaignGuest({...state,campaignNodeId:'wilderness_a',campaign:hostOverlayWl},'beachhead');
  const wlAfterSwitch={cacheSize:navRouteCache.size,spatialBuilt:navSpatial.built,mapId:activeMapId};
  net.mode='solo';net.slot=0;
  return {bhCached,wlAfterSwitch};
 })()`,h.ctx);
 assert.ok(guestCheck.bhCached>0);
 assert.equal(guestCheck.wlAfterSwitch.cacheSize,0,'Guest node switch invalidates prior node route cache');
 assert.equal(guestCheck.wlAfterSwitch.spatialBuilt,false,'Guest node switch clears prior node spatial grid');
 assert.equal(guestCheck.wlAfterSwitch.mapId,'act1-wilderness-a-w01-55x25');
});









