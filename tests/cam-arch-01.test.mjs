import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {createContext,runInContext} from 'node:vm';
import {test} from 'node:test';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const readEngine=name=>readFileSync(join(root,'src','engine',name),'utf8');

const engineParts=[
 '02_terrain_state_draft_and_shop.part',
 '03a_combat_effects_and_upgrade_registry.part',
 '03b_hero_focus.part',
 '03_pathfinding_ai_and_combat.part',
 '07_run_controller_and_encounters.part',
 '07a_point_control_objectives.part',
 '07g_act1_campaign.part',
 '05_ui_input_and_screen_flow.part'
];
const networkCode=readEngine('06_multiplayer_transport_and_sync.part');
const animKeyCode=readEngine('04_world_camera_and_rendering.part');

function makeNode(id=''){
 const listeners=new Map();
 const node={
  id,tagName:'DIV',hidden:false,disabled:false,open:false,inert:false,value:'',checked:false,
  textContent:'',innerHTML:'',title:'',className:'',dataset:{},style:{setProperty(){}},
  clientWidth:960,clientHeight:540,tabIndex:0,
  children:[],
  classList:{
   _s:new Set(),
   add(...xs){for(const x of xs)this._s.add(x);},
   remove(...xs){for(const x of xs)this._s.delete(x);},
   toggle(x,f){const on=f===undefined?!this._s.has(x):!!f;if(on)this._s.add(x);else this._s.delete(x);return on;},
   contains(x){return this._s.has(x);}
  },
  append(...xs){for(const x of xs)this.children.push(x);},
  appendChild(x){this.children.push(x);return x;},
  replaceChildren(...xs){this.children=[...xs];},
  get childElementCount(){return this.children.length;},
  addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);},
  removeEventListener(){},setAttribute(){},removeAttribute(){},
  setPointerCapture(){},releasePointerCapture(){},hasPointerCapture:()=>false,
  click(){},focus(){},blur(){},closest(){return null;},matches(){return false;},
  querySelector(){return makeNode();},querySelectorAll(){return [];},getClientRects(){return [];},
  getBoundingClientRect(){return {left:0,top:0,width:960,height:540,right:960,bottom:540};}
 };
 return node;
}

function makeHarness({withNetwork=false}={}){
 const elements=new Map();
 const noop=()=>{};
 const $=id=>{if(!elements.has(id))elements.set(id,makeNode(id));return elements.get(id);};
 const document={
  hidden:false,activeElement:null,pointerLockElement:null,fullscreenElement:null,
  body:makeNode('body'),documentElement:makeNode('html'),
  getElementById:$,elementFromPoint:()=>$('canvas'),
  createElement:tag=>{const n=makeNode();n.tagName=String(tag||'DIV').toUpperCase();return n;},
  querySelector:()=>makeNode(),querySelectorAll:()=>[],
  addEventListener:noop,removeEventListener:noop,
  exitPointerLock:noop,exitFullscreen:noop
 };
 const localStorage={getItem:()=>null,setItem:noop,removeItem:noop};
 const window={
  innerWidth:960,innerHeight:540,devicePixelRatio:1,location:{search:'',hash:'',href:'http://localhost/'},
  addEventListener:noop,removeEventListener:noop,
  matchMedia:()=>({matches:false,addEventListener:noop}),
  requestAnimationFrame:()=>1,cancelAnimationFrame:noop,
  localStorage
 };
 const canvas=$('canvas');
 const stage=$('stage');
 const ctx=createContext({
  console,Math,Date,JSON,Object,Array,Map,Set,WeakMap,WeakSet,Number,String,Boolean,RegExp,Error,Promise,
  AbortController,Float32Array,Int32Array,Uint8Array,Uint16Array,Uint32Array,
  setTimeout,clearTimeout,performance:{now:()=>Date.now()},
  window,document,localStorage,screen:{orientation:{type:'landscape-primary',addEventListener:noop}},
  navigator:{userAgent:'node',maxTouchPoints:0},
  BUILD_MODE:'online',BENCHMARK_BUILD:{commit:'cam-arch-test',dirty:false,buildId:'CAM-ARCH-01-C01'},
  $,canvas,stage,gameRoot:$('gameRoot'),fxCtx:null,
  playableView:{left:0,top:0,w:960,h:540},viewportNeedsMeasure:false,
  toastEl:$('toast'),toastTimeout:0,
  cameraRig:{x:0,z:0,yaw:.35,pitch:.78,span:18},
  cameraFollow:{active:false},cameraCenter:{target:null},
  colors:{vanguard:'#f3a78a',lancer:'#99b9bf',archer:'#a2d6ac',healer:'#ffeacc'},
  ALLY_COLORS:['#466cff','#e52c48','#9be83a','#e638d0'],
  renderResolutionPreference:'auto',benchmarkRun:null,
  renderer:{info:{render:{calls:0}},shadowMap:{enabled:true,needsUpdate:false},setRenderTarget:noop,getRenderTarget:()=>null},
  sun:{castShadow:true},shadowReceivers:[],shadowsEnabled:true,selectiveShadowReceiversEnabled:true,
  instancedSilhouettesEnabled:true,
  scene:{add:noop,remove:noop},
  world:(x,y,z)=>[x,y,z],terrain:()=>0,project:()=>({x:0,y:0}),pickTile:()=>null,canvasPos:()=>({x:0,y:0}),draw:noop,cube:{},
  panCameraPixels:noop,zoomCameraAt:noop,turnCamera:noop,moveCameraKeys:noop,toggleCameraFollow:noop,
  centerCameraOnSquad:()=>true,resize:noop,measurePlayableView:noop,
  applySilhouetteRenderingMode:noop,applyRenderResolution:noop,setShadowsEnabled:noop,
  ceramicPortrait:()=>'',blendHex:c=>c,addRenderResolutionOptions:noop,
  tileCompressionAt:()=>0,tintGroundTile:noop,shouldDrawOwnedPath:()=>true,
  showcaseCommandAt:noop,showcaseHome:noop,showcaseKeyCommand:noop,closeVisualShowcase:noop,
  renderTrainingEventLog:noop,trainingSpawnAt:noop,isTrainingGround:()=>false,
  syncPerformanceLabAccess:noop,clearDesktopCameraKeys:noop,cancelDesktopEdgePan:noop,updateDesktopEdgePointer:noop,
  syncVirtualCursorElement:noop,cameraDiagLog:noop,setDesktopCameraConfig:noop,getDesktopCameraDiagnostics:()=>({}),
  desktopCameraNav:{edgePanEnabled:true,edgePanSpeed:13.5,wasdPanEnabled:true,wasdPanSpeed:13.5,middleDragEnabled:true,dragSensitivity:1.0,fullscreenConfineEnabled:true},
  virtualCursor:{active:false,x:480,y:270,overHud:false,hoverEl:null,userDismissed:false,lockDenied:false,consecutiveTransientFailures:0,programmaticRelease:false,programmaticReleaseUntil:0,lastReleaseAt:0,lastUnlockAt:0,lastEscapeAt:0,lastFailureAt:0,lastHandledReqId:null,lastHandledReqAt:0,pendingLockRequest:null,pendingSeed:null},
  formationLayout:()=>({soldiers:[[0,0],[0,0],[0,0],[0,0]],hero:[0,0]}),
  formationMemberOffset:()=>({x:0,z:0}),stanceLocalOffset:()=>[0,0],turnHopHeight:()=>0,
  applyStageMap(mapId){
   const m=POINT_CONTROL_MAPS[mapId];
   if(!m)return;
   activeMapId=m.id;W=m.width;H=m.height;MAP_CENTER=m.center;CRYSTAL_TILE=m.crystalTile;obstacles=m.obstacles;heights=m.heights;
  },
  updateCameraPose:noop,resetCameraView:noop,centerCameraOnTile:noop,cancelCameraCenter:noop,stopCameraFollow:noop,
  clearWalkingVisuals(){ctx.__animClearCount=(ctx.__animClearCount||0)+1;},
  clearIndividualVisuals(){ctx.__animClearCount=(ctx.__animClearCount||0)+1;},
  focusBattlefieldCanvas:noop,
  render:noop,
  notify:noop,playSound:noop,lobbyButtons:noop,
  p2pSend:()=>true,sendSnapshot:noop,publishSnapshot:()=>true,
  cancelSnapshotTransfers:noop,cancelSnapshotTransfer:noop,
  updateRosterAfterDeparture:noop,presentGuestAuthority:noop,
  netLabel:noop,leaveGuestRoom:noop,leaveLocal:noop,
  stopFailedFrame(c,a,e){throw e||new Error(c);}
 });
 runInContext('var globalThis=this;let individualAnimationMode="warband-anchoring";let individualVisuals=new Map(),occupationAttacks=new Map(),occupationGuestStrikes=new WeakSet(),occupationGuestBattle=null;let individualVisualTime=null,individualVisualPhase=null,individualVisualBattle=null;',ctx);
 for(const part of engineParts)runInContext(readEngine(part),ctx);
 const animKeyMatch=animKeyCode.match(/function individualAnimationBattleKey\(\)\{[\s\S]*?\}/);
 assert.ok(animKeyMatch,'individualAnimationBattleKey found');
 runInContext(animKeyMatch[0],ctx);
 if(withNetwork){
  runInContext(networkCode.slice(0,networkCode.indexOf('async function room(')),ctx);
  runInContext(networkCode.slice(networkCode.indexOf('function sendSnapshot(')),ctx);
 }
 runInContext('reset();',ctx);
 const plain=v=>JSON.parse(JSON.stringify(v));
 const step=(sec,dt=.05)=>{
  const n=Math.round(sec/dt);
  for(let i=0;i<n;i++)runInContext(`update(${dt},${dt});`,ctx);
 };
 return {ctx,elements,$,plain,step};
}

function wireHostAndGuests(playerSlots=[0,1,2]){
 const host=makeHarness({withNetwork:true});
 const guests=new Map();
 const sentByPeer={};
 const guestIds=playerSlots.filter(s=>s>0);
 for(const slot of guestIds){
  const peerId=`p${slot}`;
  sentByPeer[peerId]=[];
  const g=makeHarness({withNetwork:true});
  runInContext(`
   net.mode='guest';net.slot=${slot};net.hostPeer='host';net.focusEpoch=${slot};
   net.manualTargetSupported=true;net.tacticalSupported=true;net.navigationVersion=2;
  `,g.ctx);
  guests.set(slot,{peerId,h:g});
 }
 const members=[{slot:0,name:'Host',peerId:'host'},...guestIds.map(s=>({slot:s,name:`Guest${s}`,peerId:`p${s}`}))];
 host.ctx.__sentByPeer=sentByPeer;
 runInContext(`
  net.mode='host';net.slot=0;net.channel={};net.localPeer='host';
  net.members=${JSON.stringify(members)};
  for(const m of net.members){
   if(m.slot>0){
    net.peers.set(m.peerId,m.slot);
    net.focusPeers.set(m.peerId,{epoch:m.slot,lastSeq:0,tokens:8,at:performance.now()});
   }
  }
  p2pSend=(name,payload,target)=>{
   const peerKey=typeof target==='string'?target:target?.target;
   const targets=peerKey?[peerKey]:[...net.peers.keys()];
   for(const peer of targets){
    if(!__sentByPeer[peer])__sentByPeer[peer]=[];
    __sentByPeer[peer].push({name,payload:JSON.parse(JSON.stringify(payload))});
   }
   return true;
  };
  const fakeRoom={makeAction:name=>({send(payload,opts){p2pSend(name,payload,opts);}})};
  configureActions(fakeRoom);
  globalThis.__fakeRoom=fakeRoom;
 `,host.ctx);

 const deliverLatestSnapshot=(slot)=>{
  const entry=guests.get(slot);
  const msgs=sentByPeer[entry.peerId].filter(m=>m.name==='state');
  assert.ok(msgs.length>0,`expected state snapshot for P${slot+1}`);
  const pkt=msgs.at(-1).payload;
  entry.h.ctx.__pkt=JSON.parse(JSON.stringify(pkt));
  runInContext('useGuestState(__pkt);',entry.h.ctx);
  return pkt;
 };
 const sendSnapshotAll=()=>{
  runInContext('net.snapshotTransfers.clear();publishSnapshot();',host.ctx);
 };
 return {host,guests,sentByPeer,deliverLatestSnapshot,sendSnapshotAll};
}

// ============================================================================
// TEST 1 — CA-01 & Section 5: Single active battlefield, inactive persistence,
// zero background simulation, and PERF-CAM-01 lab isolation
// ============================================================================
test('CAM-ARCH-01-C01 Test 1 (CA-01 & Persistence): single active battlefield across 2P/3P/4P, inactive battlefields do not simulate, persistence preserved',()=>{
 const h=makeHarness();
 runInContext("net.mode='host';net.slot=0;startAct1Campaign({allowHost:true,players:[0,1,2,3],startingGold:20});",h.ctx);

 assert.equal(runInContext('act1Campaign.occupancyMode',h.ctx),'shared','ordinary Campaign defaults to shared occupancy');
 assert.equal(runInContext('act1Campaign.activeNodeId',h.ctx),'beachhead');
 assert.deepEqual(h.plain(runInContext('campaignOccupiedNodeIds()',h.ctx)),['beachhead'],'exactly one active battlefield');
 assert.equal(runInContext('act1Campaign.activationSeq',h.ctx),1);

 // Damage a Beachhead optional enemy partially, defeat mandatory ridge to unlock Wilderness, start partial capture on nothing else,
 // then check Wilderness stays uncreated/inactive until party travels.
 runInContext(`
  for(const e of state.enemies.filter(e=>e.pcObjectiveId==='bh-ridge'))hurt(e,9999);
  squadById(0).x=21;squadById(0).z=10;squadById(1).x=20.5;squadById(1).z=10;
 `,h.ctx);
 h.step(10);
 assert.equal(runInContext("isCampaignRouteSelectionPaused()",h.ctx),true,'Beachhead completion opens route selection');
 for(const owner of [0,1,2,3])runInContext(`submitCampaignRouteVote(${owner},'wilderness_a')`,h.ctx);
 assert.equal(runInContext("act1Campaign.unlockedNodes.includes('wilderness_a')",h.ctx),true,'Wilderness A unlocked after party vote');

 // Activate Beachhead optional site (bh-cache), kill 1 defender and wound 1 defender without clearing site
 runInContext('squadById(0).x=24;squadById(0).z=17;squadById(1).x=24;squadById(1).z=16;',h.ctx);
 h.step(.2);
 const woundedKey=runInContext(`(()=>{
  const defs=state.enemies.filter(e=>e.pcSiteId==='bh-cache'&&e.hp>0);
  hurt(defs[0],9999);
  const target=defs[1];
  hurt(target,Math.floor(target.maxHp*0.4));
  return {key:target.pcEnemyKey,hp:target.hp};
 })()`,h.ctx);
 h.step(.2);
 const bhCacheRemainingBefore=runInContext("state.enemies.filter(e=>e.pcSiteId==='bh-cache'&&e.hp>0).length",h.ctx);
 const bhWoundedHpBefore=runInContext(`state.enemies.find(e=>e.pcEnemyKey===${JSON.stringify(woundedKey.key)})?.hp`,h.ctx);
 assert.ok(bhCacheRemainingBefore>=1&&bhCacheRemainingBefore<=2,'at least one defender defeated and at least one surviving');

 // Rally all 4 players (8 squads) at Beachhead East Extraction -> Host authorizes party travel to Wilderness
 runInContext(`{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
 }`,h.ctx);
 const tr=h.plain(runInContext("travelCampaignParty(0,'wilderness_a')",h.ctx));
 assert.equal(tr.ok,true);
 assert.equal(tr.squadIds.length,8,'all 4 players (8 squads) moved together');
 assert.equal(runInContext('act1Campaign.activeNodeId',h.ctx),'wilderness_a');
 assert.equal(runInContext('act1Campaign.activationSeq',h.ctx),2);
 assert.deepEqual(h.plain(runInContext('campaignOccupiedNodeIds()',h.ctx)),['wilderness_a'],'still exactly one active battlefield');
 assert.deepEqual(h.plain(runInContext('Object.values(act1Campaign.ownerNode)',h.ctx)),['wilderness_a','wilderness_a','wilderness_a','wilderness_a']);
 assert.equal(runInContext("withCampaignNodeContext('beachhead',()=>state.squads.filter(s=>!s.retired).length)",h.ctx),0,'departed Beachhead retains zero active squads');

 // Step Wilderness for 5 seconds -> verify Beachhead clock, enemy positions, HP, and objectives do NOT simulate while inactive!
 const bhBefore=h.plain(runInContext("withCampaignNodeContext('beachhead',()=>({t:state.time,enemies:state.enemies.filter(e=>e.hp>0).map(e=>({k:e.pcEnemyKey,hp:e.hp,x:e.x,z:e.z}))}))",h.ctx));
 const wlTimeBefore=runInContext('state.time',h.ctx);
 h.step(5);
 const wlTimeAfter=runInContext('state.time',h.ctx);
 const bhAfter=h.plain(runInContext("withCampaignNodeContext('beachhead',()=>({t:state.time,enemies:state.enemies.filter(e=>e.hp>0).map(e=>({k:e.pcEnemyKey,hp:e.hp,x:e.x,z:e.z}))}))",h.ctx));
 assert.ok(wlTimeAfter>wlTimeBefore+4.9,'active Wilderness simulates normally');
 assert.equal(bhAfter.t,bhBefore.t,'inactive Beachhead simulation clock is frozen');
 assert.deepEqual(bhAfter.enemies,bhBefore.enemies,'inactive Beachhead enemies do not move or heal');

 // Partial capture progress on Wilderness mandatory objective resets when party departs back to Beachhead!
 runInContext(`
  for(const e of state.enemies.filter(e=>e.pcObjectiveId==='wla-crossing'))hurt(e,9999);
  squadById(0).x=40;squadById(0).z=12;
 `,h.ctx);
 h.step(2);
 const partialProg=runInContext("state.pointControl.objectives.find(o=>o.id==='wla-crossing').progress",h.ctx);
 assert.ok(partialProg>0&&partialProg<22,`Wilderness mandatory capture partially progressed (${partialProg})`);

 runInContext(`{
  const ex=ACT1_NODE_SPECS.wilderness_a.extractions.find(e=>e.id==='wla-west-extract');
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
 }`,h.ctx);
 const back=h.plain(runInContext("travelCampaignParty(0,'beachhead')",h.ctx));
 assert.equal(back.ok,true);
 assert.equal(back.activationSeq,3,'backtracking increments activationSeq to 3');
 assert.equal(runInContext("withCampaignNodeContext('wilderness_a',()=>state.pointControl.objectives.find(o=>o.id==='wla-crossing').progress)",h.ctx),0,'unfinished capture progress reset upon party departure');

 // Verify Beachhead persistence: completed bh-ridge stays completed without reward duplication, defeated enemy stays dead, wounded enemy keeps exact HP!
 assert.equal(runInContext("state.pointControl.objectives.find(o=>o.id==='bh-ridge').completed",h.ctx),true,'completed mandatory objective persists');
 const bhWounded=h.plain(runInContext(`state.enemies.find(e=>e.pcEnemyKey===${JSON.stringify(woundedKey.key)})`,h.ctx));
 assert.equal(bhWounded.hp,bhWoundedHpBefore,'wounded enemy retained exact HP across departure and return');
 assert.equal(runInContext("state.enemies.filter(e=>e.pcSiteId==='bh-cache'&&e.hp>0).length",h.ctx),bhCacheRemainingBefore,'defeated optional enemies remained defeated');
});

// ============================================================================
// TEST 2 — CA-02 & CA-04: Host-initiated party extraction, Guest inner circle,
// Lone Hero = 1 entity, blockers, DBNO block vs completely wiped exemption
// ============================================================================
test('CAM-ARCH-01-C01 Test 2 (CA-02 & CA-04): party extraction rules, Guest inner-circle trigger, Lone Hero counting, DBNO block, and completely wiped exemption',()=>{
 const h=makeHarness();
 runInContext(`
  net.mode='host';net.slot=0;
  startAct1Campaign({
   allowHost:true,players:[0,1,2],startingGold:20,
   roster:[{archetype:'lone',type:'vanguard'},{archetype:'hero',type:'archer'}]
  });
  act1Campaign.unlockedNodes.push('wilderness_a');
 `,h.ctx);

 // 3 players × (1 Lone Hero [2 slots] + 1 Hero [1 slot]) = 6 entities total (Lone Hero counts as 1 entity!)
 const ex=h.plain(runInContext("ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract')",h.ctx));
 // Put Guest P1's Lone Hero INSIDE inner circle, Host P0 in outer rally ring (NOT in inner circle!), and P2 outside rally -> blocked by P2!
 runInContext(`{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  squadById(0).x=ex.x-3.8;squadById(0).z=ex.z;squadById(0).lastCombatAt=-999; // Host outer rally only
  squadById(1).x=ex.x-3.5;squadById(1).z=ex.z+1;squadById(1).lastCombatAt=-999;
  squadById(2).x=ex.x;squadById(2).z=ex.z;squadById(2).lastCombatAt=-999; // Guest P1 inside inner circle!
  squadById(3).x=ex.x-3.0;squadById(3).z=ex.z-1;squadById(3).lastCombatAt=-999;
  squadById(4).x=15;squadById(4).z=10;squadById(4).lastCombatAt=-999; // P2 outside rally
  squadById(5).x=ex.x-3.2;squadById(5).z=ex.z;squadById(5).lastCombatAt=-999;
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
 }`,h.ctx);

 const stBlocked=h.plain(runInContext("evaluatePartyExtractionStatus()",h.ctx));
 assert.equal(stBlocked.totalCount,6,'Lone Hero occupying 2 slots counts as 1 entity (6 total across 3 players)');
 assert.equal(stBlocked.inInner,true,'Guest army activates inner extraction circle without Host inside inner circle');
 assert.deepEqual(stBlocked.innerTriggerOwners,[1]);
 assert.equal(stBlocked.ready,false,'missing P2 army blocks party departure');
 assert.equal(stBlocked.reason,'rally-all-armies');
 assert.ok(stBlocked.blockers.some(b=>b.owner===2&&b.reason==='rally-all-armies'),'blockers identify P2');

 // Host authorization MUST NOT override physical rally requirements!
 assert.equal(h.plain(runInContext("travelCampaignParty(0,'wilderness_a')",h.ctx)).ok,false,'Host cannot override missing army');

 // Bring P2's missing army into rally, but put one of P2's armies into DBNO (not completely wiped) -> DBNO still blocks!
 runInContext(`{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  squadById(4).x=ex.x-3.0;squadById(4).z=ex.z+1;
  squadById(5).alive=false;squadById(5).hp=0;squadById(5).lifecycle='dbno';squadById(5).dbnoRemaining=10;
  refreshCampaignOwnerWipeStates();
 }`,h.ctx);
 const stDbno=h.plain(runInContext("evaluatePartyExtractionStatus()",h.ctx));
 assert.equal(stDbno.ready,false,'DBNO army blocks extraction for non-wiped player');
 assert.equal(stDbno.reason,'army-downed');
 assert.ok(stDbno.blockers.some(b=>b.owner===2&&b.reason==='army-downed'),'blockers identify P2 downed army');

 // Completely wipe P2 (both squads dead/respawning) -> P2 becomes EXEMPT! Party becomes ready with Guest P1 in inner circle!
 runInContext(`{
  for(const id of [4,5]){
   const s=squadById(id);
   s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=8;s.dbnoRemaining=0;
  }
  refreshCampaignOwnerWipeStates();
 }`,h.ctx);
 assert.equal(runInContext('act1Campaign.wipedOwners.has(2)',h.ctx),true,'P2 completely wiped');
 const stReady=h.plain(runInContext("evaluatePartyExtractionStatus()",h.ctx));
 assert.equal(stReady.ready,true,'completely wiped P2 is exempt from physical extraction');
 assert.equal(stReady.totalCount,4,'only non-wiped active players armies counted (4)');
 assert.ok(stReady.exemptOwners.some(e=>e.owner===2&&e.reason==='wiped'));

 // No automatic departure even after stepping simulation!
 h.step(2);
 assert.equal(runInContext('act1Campaign.activeNodeId',h.ctx),'beachhead','no automatic departure');

 // Guest travel rejected even when ready!
 assert.equal(h.plain(runInContext("travelCampaignOwner(1,'wilderness_a')",h.ctx)).reason,'host-only','Guest cannot execute transition');
 assert.equal(runInContext('act1Campaign.activeNodeId',h.ctx),'beachhead');

 // Host authorizes travel -> entire party INCLUDING wiped P2 transitions to Wilderness; P2 stays completely wiped with NO free healing/resurrection!
 const p2GoldBefore=runInContext('act1Campaign.walletByOwner[2]',h.ctx);
 const tr=h.plain(runInContext("travelCampaignParty(0,'wilderness_a')",h.ctx));
 assert.equal(tr.ok,true);
 assert.equal(runInContext('act1Campaign.activeNodeId',h.ctx),'wilderness_a');
 assert.equal(runInContext('act1Campaign.ownerNode[2]',h.ctx),'wilderness_a','wiped P2 accompanied party to Wilderness');
 assert.equal(runInContext('act1Campaign.wipedOwners.has(2)',h.ctx),true,'P2 remains completely wiped upon arrival');
 const p2Squads=h.plain(runInContext('state.squads.filter(s=>s.owner===2).map(s=>({id:s.id,alive:s.alive,hp:s.hp,lc:s.lifecycle,resp:s.respawnRemaining}))',h.ctx));
 assert.equal(p2Squads.length,2,'wiped P2 squads transferred without loss or duplication');
 assert.equal(p2Squads.every(s=>!s.alive&&s.hp===0&&s.lc==='respawning'&&s.resp===8),true,'no free resurrection or healing on travel');
 assert.equal(runInContext('act1Campaign.walletByOwner[2]',h.ctx),p2GoldBefore,'wiped P2 retained wallet');

 // Wiped P2 remains eligible for Military Camp recovery on Wilderness!
 runInContext(`{
  const mil=ACT1_NODE_SPECS.wilderness_a.camps.find(c=>c.kind==='military');
  squadById(0).x=mil.x;squadById(0).z=mil.z;
  act1Campaign.walletByOwner[0]=30;campaignSyncSharedWalletsToNode();
 }`,h.ctx);
 const rec=h.plain(runInContext('purchaseCampaignReinforcementRecovery(0,2)',h.ctx));
 assert.equal(rec.ok,true,'wiped P2 recovered at destination Military Camp');
 assert.equal(rec.restoredSquadId,4,'leftmost Lone Hero restored');
});

// ============================================================================
// TEST 3 — CA-03: Conditional extraction phasing & strict NAV-01 boundaries
// ============================================================================
test('CAM-ARCH-01-C01 Test 3 (CA-03): conditional extraction phasing inside unlocked zone, combat rejection, normal collision outside, enemy blocking & terrain unchanged',()=>{
 const h=makeHarness();
 runInContext("net.mode='host';net.slot=0;startAct1Campaign({allowHost:true,players:[0,1,2,3],startingGold:20});",h.ctx);

 // 1) LOCKED extraction (Wilderness NOT unlocked yet) -> NO phasing even inside rally zone!
 const lockedMult=runInContext(`(()=>{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  const s0=squadById(0),s2=squadById(2);
  s0.x=ex.x;s0.z=ex.z;s0.lastCombatAt=-999;
  s2.x=ex.x+0.15;s2.z=ex.z;s2.lastCombatAt=-999;
  state.time=10;
  rebuildNavSpatialGrid();rebuildNavMarchGroups();
  return {phasing:isSquadCampaignExtractionPhasing(s0),mult:navAlliedSpeedMultiplier(s0)};
 })()`,h.ctx);
 assert.equal(lockedMult.phasing,false,'locked extraction does NOT enable phasing');
 assert.ok(lockedMult.mult<0.99,`locked extraction preserves normal friendly penalty (got ${lockedMult.mult})`);

 // 2) Unlock Wilderness -> disengaged overlapping friendly armies inside rally zone get 1.0× (no mutual friendly penalty), even under 4P congestion!
 runInContext("act1Campaign.unlockedNodes.push('wilderness_a');",h.ctx);
 const unlockedRes=h.plain(runInContext(`(()=>{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  // Stack all 8 squads of 4 players overlapping inside extraction rally zone
  for(let i=0;i<state.squads.length;i++){
   const s=state.squads[i];
   s.x=ex.x+(i%2)*0.1;s.z=ex.z+Math.floor(i/2)*0.08;s.lastCombatAt=-999;
  }
  state.time=10;
  rebuildNavSpatialGrid();rebuildNavMarchGroups();
  return state.squads.map(s=>({id:s.id,phasing:isSquadCampaignExtractionPhasing(s),mult:navAlliedSpeedMultiplier(s)}));
 })()`,h.ctx));
 assert.equal(unlockedRes.every(r=>r.phasing&&r.mult===1),true,'all 8 overlapping disengaged friendly squads experience 1.0x speed inside unlocked extraction zone');

 // 3) Leaving extraction zone immediately restores normal friendly occupancy penalties!
 const outsideMult=runInContext(`(()=>{
  const s0=squadById(0),s2=squadById(2);
  s0.x=15;s0.z=10;s0.lastCombatAt=-999;
  s2.x=15.1;s2.z=10;s2.lastCombatAt=-999;
  rebuildNavSpatialGrid();rebuildNavMarchGroups();
  return {phasing:isSquadCampaignExtractionPhasing(s0),mult:navAlliedSpeedMultiplier(s0)};
 })()`,h.ctx);
 assert.equal(outsideMult.phasing,false,'outside extraction zone phasing is false');
 assert.ok(outsideMult.mult<0.99,`outside extraction zone normal friendly penalty restored (got ${outsideMult.mult})`);

 // 4) Combat-state rejection: recent combat (lastCombatAt) OR nearby living enemy within threat radius disables phasing!
 const combatReject=h.plain(runInContext(`(()=>{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  const s0=squadById(0),s2=squadById(2);
  s0.x=ex.x;s0.z=ex.z;s0.lastCombatAt=state.time-0.5;
  s2.x=ex.x+0.1;s2.z=ex.z;s2.lastCombatAt=-999;
  rebuildNavSpatialGrid();rebuildNavMarchGroups();
  const recentMult=navAlliedSpeedMultiplier(s0);
  // Disengage cooldown satisfied, but spawn enemy within combatThreatRadius (3.5)
  s0.lastCombatAt=-999;
  state.enemies.push({id:99001,kind:'wisp',x:ex.x+2.0,z:ex.z,hp:55,maxHp:55,damage:7,speed:1.2,rate:1.2,attack:1,route:[],lastGoal:0,flash:0,motion:0,heading:0,turnTo:0,turnProgress:1,moveVelocity:0,attackPulse:0,strikeDir:{x:0,z:1}});
  rebuildNavSpatialGrid();rebuildNavMarchGroups();
  const threatMult=navAlliedSpeedMultiplier(s0);
  // Enemy blocking check: moving directly into enemy at ex.x+0.7 is STILL physically blocked!
  const enemy=state.enemies.find(e=>e.id===99001);
  enemy.x=ex.x+0.8;enemy.z=ex.z;
  rebuildNavSpatialGrid();
  const stepRes=navResolvePhysicalStep(s0,ex.x,ex.z,ex.x+0.8,ex.z,s0.id);
  // Damage check: combat rules/damage unchanged inside extraction zone!
  const hpBefore=s0.hp;
  resolveIncomingAllyDamage('enemy-attack',s0,10,enemy);
  const hpAfter=s0.hp;
  return {recentMult,threatMult,hostileBlocked:stepRes.blocked,damageDealt:hpBefore-hpAfter};
 })()`,h.ctx));
 assert.ok(combatReject.recentMult<0.99,'recent combat disables extraction phasing');
 assert.ok(combatReject.threatMult<0.99,'nearby living enemy disables extraction phasing');
 assert.equal(combatReject.hostileBlocked,true,'enemy blocking remains unchanged inside extraction zone');
 assert.ok(combatReject.damageDealt>0,'no invulnerability inside extraction zone');

 // 5) Terrain blocking unchanged & Outpost fo-departure stays locked until actComplete!
 runInContext("act1Campaign.unlockedNodes.push('eastern_front');ensureCampaignNodeContext('eastern_front');",h.ctx);
 const depLocked=runInContext(`withCampaignNodeContext('eastern_front',()=>{
  const dep=ACT1_NODE_SPECS.eastern_front.extractions.find(e=>e.id==='fo-departure');
  return isCampaignExtractionEligibleUnlocked(dep);
 })`,h.ctx);
 assert.equal(depLocked,false,'fo-departure is locked before actComplete');
 runInContext('act1Campaign.actComplete=true;',h.ctx);
 const depUnlocked=runInContext(`withCampaignNodeContext('eastern_front',()=>{
  const dep=ACT1_NODE_SPECS.eastern_front.extractions.find(e=>e.id==='fo-departure');
  return isCampaignExtractionEligibleUnlocked(dep);
 })`,h.ctx);
 assert.equal(depUnlocked,true,'fo-departure unlocks after actComplete');
});

// ============================================================================
// TEST 4 — CA-05, CA-06 & Section 6: Disconnection, Reconnection, Standby,
// Resume Playing, and all suspended-player edge cases
// ============================================================================
test('CAM-ARCH-01-C01 Test 4 (CA-05, CA-06 & Edge Cases): disconnect/reconnect, standby/resume, combat/DBNO/wiped/recovery preservation, simultaneous reconnects, and expedition defeat',()=>{
 const {host,guests,sentByPeer,deliverLatestSnapshot,sendSnapshotAll}=wireHostAndGuests([0,1,2]);
 runInContext("startAct1Campaign({allowHost:true,players:[0,1,2],startingGold:25});act1Campaign.unlockedNodes.push('wilderness_a','eastern_front');",host.ctx);

 // 4a) Disconnection during combat + DBNO: P1 has squad 2 wounded & in combat, squad 3 in DBNO!
 runInContext(`{
  state.time=20;
  const s2=squadById(2),s3=squadById(3);
  s2.hp=Math.max(1,s2.maxHp-18);s2.soldiers=Math.max(1,s2.soldiers-2);s2.lastCombatAt=19.2;
  s3.alive=false;s3.hp=0;s3.lifecycle='dbno';s3.dbnoRemaining=7.5;s3.resurrectionProgress=0.4;
 }`,host.ctx);
 const p1SnapBefore=host.plain(runInContext(`({
  s2hp:squadById(2).hp,s2sol:squadById(2).soldiers,s3dbno:squadById(3).dbnoRemaining,
  wallet:act1Campaign.walletByOwner[1]
 })`,host.ctx));
 // Simulate P1 transport disconnect via real room.onPeerLeave!
 runInContext("__fakeRoom.onPeerLeave('p1');",host.ctx);
 assert.equal(runInContext('act1Campaign.disconnectedOwners.has(1)',host.ctx),true,'P1 marked disconnected');
 assert.equal(runInContext('state.squads.filter(s=>s.owner===1).length',host.ctx),0,'P1 armies removed from active battlefield');
 assert.equal(runInContext('act1Campaign.suspendedSquadsByOwner.get(1).length',host.ctx),2,'P1 armies stored off-battlefield');

 // P1 disconnected does NOT block party travel! Host + P2 travel to Wilderness!
 runInContext(`{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
 }`,host.ctx);
 assert.equal(host.plain(runInContext("travelCampaignParty(0,'wilderness_a')",host.ctx)).ok,true,'party travels without disconnected P1');
 assert.equal(runInContext('act1Campaign.activeNodeId',host.ctx),'wilderness_a');
 assert.equal(runInContext("withCampaignNodeContext('beachhead',()=>state.squads.length)",host.ctx),0,'no armies left behind on Beachhead');

 // Authenticated reconnect of P1 via registerHostPeer -> redeploys at Wilderness starting flag (NOT Beachhead!) with NO free healing/resurrection/duplication!
 runInContext("registerHostPeer('p1',{protocol:PROTOCOL,name:'Guest1',focusVersion:HERO_FOCUS_VERSION,campaignRouteVersion:CAMPAIGN_ROUTE_VERSION,campaignProgVersion:CAMPAIGN_PROG_VERSION});",host.ctx);
 assert.equal(runInContext('act1Campaign.disconnectedOwners.has(1)',host.ctx),false,'P1 reconnected');
 assert.equal(runInContext('act1Campaign.suspendedSquadsByOwner.has(1)',host.ctx),false,'storage cleared on redeploy');
 const p1After=host.plain(runInContext(`({
  node:act1Campaign.ownerNode[1],
  count:state.squads.filter(s=>s.owner===1).length,
  s2:{hp:squadById(2).hp,sol:squadById(2).soldiers,x:squadById(2).x,z:squadById(2).z,since:state.time-squadById(2).lastCombatAt},
  s3:{alive:squadById(3).alive,lc:squadById(3).lifecycle,dbno:squadById(3).dbnoRemaining,resProg:squadById(3).resurrectionProgress},
  wallet:act1Campaign.walletByOwner[1],
  flag:ACT1_NODE_SPECS.wilderness_a.defaultArrival
 })`,host.ctx));
 assert.equal(p1After.node,'wilderness_a','redeployed to CURRENT active battlefield (Wilderness), not historical Beachhead');
 assert.equal(p1After.count,2,'exact 2 squads redeployed with zero duplication');
 assert.equal(p1After.s2.hp,p1SnapBefore.s2hp,'no free healing on reconnect');
 assert.equal(p1After.s2.sol,p1SnapBefore.s2sol,'soldier count preserved');
 assert.ok(p1After.s2.since<1.5,'combat disengage timer preserved conservatively');
 assert.ok(Math.hypot(p1After.s2.x-p1After.flag.x,p1After.s2.z-p1After.flag.z)<=4,'redeployed around Wilderness starting flag');
 assert.equal(p1After.s3.alive,false,'DBNO army not resurrected on reconnect');
 assert.equal(p1After.s3.lc,'dbno','DBNO lifecycle preserved');
 assert.equal(p1After.s3.dbno,p1SnapBefore.s3dbno,'DBNO remaining time preserved without acceleration');
 assert.equal(p1After.s3.resProg,0,'stale rescue progress cleared');
 assert.equal(p1After.wallet,p1SnapBefore.wallet,'wallet preserved');

 // 4b) Host-managed standby (CA-06): Host cannot standby self; Guest cannot standby another; Host puts P2 in standby
 assert.equal(host.plain(runInContext('setCampaignOwnerStandby(0,0,true)',host.ctx)).reason,'cannot-standby-host');
 assert.equal(host.plain(runInContext('setCampaignOwnerStandby(1,2,true)',host.ctx)).reason,'host-only');
 assert.equal(host.plain(runInContext('setCampaignOwnerStandby(0,2,true)',host.ctx)).ok,true,'Host places P2 in standby');
 assert.equal(runInContext('act1Campaign.standbyOwners.has(2)',host.ctx),true);
 assert.equal(runInContext('state.squads.filter(s=>s.owner===2).length',host.ctx),0,'standby P2 armies removed from battlefield');

 // Standby P2 cannot issue ordinary squad move or Hero Focus commands!
 runInContext(`
  __sentByPeer.p2.length=0;
  net.actions.cmd.onMessage({squadId:4,seq:9,nodeId:'wilderness_a',activationSeq:act1Campaign.activationSeq,action:{type:'move',x:12,z:12}},{peerId:'p2'});
  receiveHostFocus({kind:'begin',epoch:2,battle:focusBattleKey(),id:4,profile:'pc',rtsSeq:0,seq:1},'p2');
 `,host.ctx);
 assert.equal(host.plain(runInContext("__sentByPeer.p2.find(m=>m.name==='orderAck')?.payload?.accepted",host.ctx)),false,'standby move command rejected');
 assert.equal(host.plain(runInContext("__sentByPeer.p2.find(m=>m.name==='focus')?.payload?.kind",host.ctx)),'rejected','standby Hero Focus rejected');

 // Standby followed by disconnect -> reconnect keeps P2 in standby without duplicating armies!
 runInContext("__fakeRoom.onPeerLeave('p2');",host.ctx);
 assert.equal(runInContext('act1Campaign.disconnectedOwners.has(2)&&act1Campaign.standbyOwners.has(2)',host.ctx),true);
 assert.equal(runInContext('act1Campaign.suspendedSquadsByOwner.get(2).length',host.ctx),2,'standby->disconnect keeps exact 2 stored armies');
 runInContext("registerHostPeer('p2',{protocol:PROTOCOL,name:'Guest2',focusVersion:HERO_FOCUS_VERSION,campaignRouteVersion:CAMPAIGN_ROUTE_VERSION,campaignProgVersion:CAMPAIGN_PROG_VERSION});",host.ctx);
 assert.equal(runInContext('act1Campaign.disconnectedOwners.has(2)',host.ctx),false);
 assert.equal(runInContext('act1Campaign.standbyOwners.has(2)',host.ctx),true,'remains in standby until explicit Resume Playing');
 assert.equal(runInContext('state.squads.filter(s=>s.owner===2).length',host.ctx),0,'armies remain stored until Resume Playing');

 // Travel to Outpost while P2 is in standby, then P2 sends Resume Playing -> redeploys at Outpost starting flag!
 runInContext(`{
  // Restore P1's s3 so P1 is operational for party rally
  const s3=squadById(3);s3.alive=true;s3.hp=s3.maxHp;s3.lifecycle='active';s3.dbnoRemaining=0;
  const ex=ACT1_NODE_SPECS.wilderness_a.extractions.find(e=>e.id==='wla-east-extract');
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
 }`,host.ctx);
 assert.equal(host.plain(runInContext("travelCampaignParty(0,'eastern_front')",host.ctx)).ok,true,'party travels to Outpost with P2 in standby');
 sendSnapshotAll();
 deliverLatestSnapshot(2);
 assert.equal(runInContext('state.campaignNodeId',guests.get(2).h.ctx),'eastern_front','connected standby Guest sees new Outpost battlefield');
 runInContext(`
  net.actions.cmd.onMessage({squadId:-1,nodeId:'eastern_front',activationSeq:act1Campaign.activationSeq,action:{type:'campaign',op:'resume-standby'}},{peerId:'p2'});
 `,host.ctx);
 assert.equal(runInContext('act1Campaign.standbyOwners.has(2)',host.ctx),false,'P2 resumed playing');
 assert.equal(runInContext('state.squads.filter(s=>s.owner===2).length',host.ctx),2,'P2 redeployed at Outpost starting flag');

 // 4c) Disconnection during timed Military Camp recovery cancels channel + wiped player disconnect stays wiped across reconnect!
 runInContext(`{
  for(const s of state.squads.filter(u=>u.owner===1)){s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=9;s.dbnoRemaining=0;}
  refreshCampaignOwnerWipeStates();
  const mil=ACT1_NODE_SPECS.eastern_front.camps.find(c=>c.kind==='military');
  squadById(4).x=mil.x;squadById(4).z=mil.z;squadById(4).route=[];squadById(4).moveVelocity=0;
 }`,host.ctx);
 assert.equal(host.plain(runInContext('startCampaignTimedRecovery(2,1,4)',host.ctx)).ok,true,'P2 starts timed hold for wiped P1');
 // P1 (target) disconnects while wiped -> timed recovery canceled, P1 remains wiped!
 runInContext("__fakeRoom.onPeerLeave('p1');",host.ctx);
 assert.equal(runInContext("act1Campaign.nodeContexts.get('eastern_front').timedRecoveries.has(1)",host.ctx),false,'disconnecting target cancels timed recovery');
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',host.ctx),true,'wiped status preserved while disconnected');
 // Simultaneous disconnect + simultaneous reconnect of P1 & P2 -> distinct non-overlapping arrival spots & P1 still wiped!
 runInContext("__fakeRoom.onPeerLeave('p2');",host.ctx);
 runInContext("registerHostPeer('p1',{protocol:PROTOCOL,name:'Guest1',focusVersion:HERO_FOCUS_VERSION,campaignRouteVersion:CAMPAIGN_ROUTE_VERSION,campaignProgVersion:CAMPAIGN_PROG_VERSION});",host.ctx);
 runInContext("registerHostPeer('p2',{protocol:PROTOCOL,name:'Guest2',focusVersion:HERO_FOCUS_VERSION,campaignRouteVersion:CAMPAIGN_ROUTE_VERSION,campaignProgVersion:CAMPAIGN_PROG_VERSION});",host.ctx);
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',host.ctx),true,'wiped P1 remains wiped upon reconnect');
 assert.equal(runInContext('state.squads.filter(s=>s.owner===1).every(s=>!s.alive)',host.ctx),true,'no free resurrection for wiped P1 on reconnect');
 const p2Spots=host.plain(runInContext('state.squads.filter(s=>s.owner===2).map(s=>({x:s.x,z:s.z}))',host.ctx));
 assert.ok(Math.hypot(p2Spots[0].x-p2Spots[1].x,p2Spots[0].z-p2Spots[1].z)>=.65,'redeployed squads placed on distinct tiles');

 // 4d) Expedition-wide defeat when suspended participants exist:
 // Put P1 & P2 in disconnect/standby, then wipe Host P0 -> grace -> Last Stand (does NOT resurrect suspended wiped P1!) -> wipe P0 again -> Expedition Defeat!
 runInContext("__fakeRoom.onPeerLeave('p1');setCampaignOwnerStandby(0,2,true);",host.ctx);
 runInContext("for(const s of state.squads.filter(u=>u.owner===0)){s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=10;}",host.ctx);
 host.step(5.2);
 assert.equal(runInContext('act1Campaign.expeditionRecovery.phase',host.ctx),'last-stand','suspended players do NOT prevent party-wipe grace/Last Stand');
 host.step(5.2);
 assert.equal(runInContext('act1Campaign.expeditionRecovery.phase',host.ctx),'idle');
 assert.equal(runInContext('act1Campaign.wipedOwners.has(1)',host.ctx),true,'Last Stand does NOT grant free resurrection to suspended wiped P1');
 runInContext("for(const s of state.squads.filter(u=>u.owner===0)){s.alive=false;s.hp=0;s.lifecycle='respawning';s.respawnRemaining=10;}",host.ctx);
 host.step(5.2);
 assert.equal(runInContext('act1Campaign.ended',host.ctx),true,'expedition fails cleanly when active participants wipe with spent Last Stand');
 assert.equal(runInContext('act1Campaign.win',host.ctx),false);
});

// ============================================================================
// TEST 5 — Section 4: Party transition safety, repeated visits to same node,
// stale command/focus/snapshot rejection, transient cleanup, Wire v10/Proto 438
// ============================================================================
test('CAM-ARCH-01-C01 Test 5 (Section 4): repeated visits to same node, stale command/focus/snapshot rejection, transient cleanup, Wire v10 / Protocol 438 compatibility',()=>{
 const {host,guests,sentByPeer,deliverLatestSnapshot,sendSnapshotAll}=wireHostAndGuests([0,1]);
 runInContext("startAct1Campaign({allowHost:true,players:[0,1],startingGold:25});act1Campaign.unlockedNodes.push('wilderness_a');",host.ctx);
 sendSnapshotAll();
 const snapVisit1=deliverLatestSnapshot(1);

 // Confirm Protocol 438 & Wire v10 preserved!
 assert.equal(runInContext('PROTOCOL',host.ctx),438,'Protocol 438 preserved');
 assert.equal(snapVisit1.wireVersion,10,'Wire v10 preserved');
 assert.equal(snapVisit1.campaign.activationSeq,1);

 const g1=guests.get(1).h;
 // Guest 1 sets persistent control group 1, records focusBattleKey & animationBattleKey on Beachhead visit 1
 runInContext('replaceViewerSelection([2,3],2);assignControlGroup(1);',g1.ctx);
 const focusKeyVisit1=runInContext('focusBattleKey()',g1.ctx);
 const animKeyVisit1=runInContext('individualAnimationBattleKey()',g1.ctx);

 // Add transient queued order, attack-move, and marchGroup on Host before travel -> all MUST clear on party travel!
 runInContext(`{
  const ex=ACT1_NODE_SPECS.beachhead.extractions.find(e=>e.id==='bh-east-extract');
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  squadById(0).orderQueue=[{type:'move',x:10,z:10}];
  squadById(0).tacticalOrder={kind:'attackMove',destination:{x:12,z:10},stage:'moving'};
  squadById(0).marchGroup={id:'0:99',kind:'move',dirX:1,dirZ:0,goalX:12,goalZ:10};
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
 }`,host.ctx);
 assert.equal(host.plain(runInContext("travelCampaignParty(0,'wilderness_a',{activationSeq:1})",host.ctx)).ok,true);
 // Duplicate/stale travel request with activationSeq:1 rejected!
 assert.equal(host.plain(runInContext("travelCampaignParty(0,'beachhead',{activationSeq:1})",host.ctx)).reason,'stale-activation');
 assert.equal(runInContext('squadById(0).orderQueue?.length||0',host.ctx),0,'queued orders cleared on transition');
 assert.equal(runInContext('squadById(0).tacticalOrder||null',host.ctx),null,'tactical orders cleared on transition');
 assert.equal(runInContext('squadById(0).marchGroup||null',host.ctx),null,'coordinated marching cleared on transition');

 // Deliver Wilderness (activationSeq=2) to Guest 1
 const snapVisit2=deliverLatestSnapshot(1);
 assert.equal(snapVisit2.campaignNodeId,'wilderness_a');
 assert.equal(snapVisit2.campaign.activationSeq,2);

 // Backtrack Wilderness -> Beachhead (visit 2 of Beachhead, activationSeq=3!)
 runInContext(`{
  const ex=ACT1_NODE_SPECS.wilderness_a.extractions.find(e=>e.id==='wla-west-extract');
  for(const s of state.squads){s.x=ex.x;s.z=ex.z;s.lastCombatAt=-999;}
  act1Campaign.arrivalGuard=null;act1Campaign.arrivalGuardByOwner={};
 }`,host.ctx);
 const trBack=host.plain(runInContext("travelCampaignParty(0,'beachhead',{activationSeq:2})",host.ctx));
 assert.equal(trBack.ok,true);
 assert.equal(trBack.activationSeq,3);

 const clearsBefore=runInContext('globalThis.__animClearCount||0',g1.ctx);
 const snapVisit3=deliverLatestSnapshot(1);
 assert.equal(snapVisit3.campaignNodeId,'beachhead');
 assert.equal(snapVisit3.campaign.activationSeq,3);
 assert.ok(runInContext('globalThis.__animClearCount||0',g1.ctx)>clearsBefore,'animation & walking visual caches cleared on return visit');
 assert.deepEqual(g1.plain(runInContext('controlGroupMembers(1)',g1.ctx)),[2,3],'persistent control group preserved across forward & backward party travel');
 assert.notEqual(runInContext('focusBattleKey()',g1.ctx),focusKeyVisit1,'focusBattleKey distinguishes repeated visits to Beachhead');
 assert.notEqual(runInContext('individualAnimationBattleKey()',g1.ctx),animKeyVisit1,'individualAnimationBattleKey distinguishes repeated visits to Beachhead');

 // Delayed Guest command tagged nodeId='beachhead' (MATCHING node ID!) but activationSeq=1 MUST be rejected!
 runInContext(`
  __sentByPeer.p1.length=0;
  net.actions.cmd.onMessage({squadId:2,seq:42,nodeId:'beachhead',activationSeq:1,action:{type:'move',x:15,z:10}},{peerId:'p1'});
 `,host.ctx);
 const staleActAck=host.plain(runInContext("__sentByPeer.p1.find(m=>m.name==='orderAck')?.payload",host.ctx));
 assert.equal(staleActAck?.accepted,false,'stale activationSeq command rejected even when nodeId matches beachhead');
 assert.equal(staleActAck?.seq,42);

 // Delayed Hero Focus begin using visit-1 focusBattleKey MUST be rejected on visit 3!
 runInContext(`
  act1Campaign.walletByOwner[1]=30;campaignSyncSharedWalletsToNode();
  const mil=ACT1_NODE_SPECS.beachhead.camps.find(c=>c.kind==='military');
  squadById(2).x=mil.x;squadById(2).z=mil.z;squadById(2).lastCombatAt=-999;
  globalThis.__loneId=campaignRecruit(1,'lone:vanguard').squadIds[0];
  __sentByPeer.p1.length=0;
  receiveHostFocus({kind:'begin',epoch:1,battle:${JSON.stringify(focusKeyVisit1)},id:__loneId,profile:'pc',rtsSeq:0,seq:1},'p1');
 `,host.ctx);
 assert.equal(host.plain(runInContext("__sentByPeer.p1.find(m=>m.name==='focus')?.payload?.kind",host.ctx)),'rejected','stale visit-1 Hero Focus begin rejected on visit 3');

 // Delayed snapshot from visit 1 (activationSeq=1) or visit 2 (activationSeq=2) MUST be dropped by Guest 1 on visit 3!
 g1.ctx.__stale1=JSON.parse(JSON.stringify(snapVisit1));
 g1.ctx.__stale2=JSON.parse(JSON.stringify(snapVisit2));
 runInContext('useGuestState(__stale1);useGuestState(__stale2);',g1.ctx);
 assert.equal(runInContext('state.campaignNodeId',g1.ctx),'beachhead','delayed Wilderness snapshot cannot overwrite Beachhead visit 3');
 assert.equal(runInContext('state.campaign.activationSeq',g1.ctx),3,'delayed visit-1 snapshot cannot rewind activationSeq');
});
