import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {after,before,test} from 'node:test';
import {buildName,chromium,fixtureBoot,launchOptions} from './silhouette-fixture.mjs';

const three=process.env.THREE_BUILD_DIR||dirname(createRequire(import.meta.url).resolve('three'));
const origin='http://localhost:4177';
const dist=process.env.RUI_DIST||new URL('../dist/',import.meta.url).pathname;
const baseline=process.env.RUI_BASELINE_DIST,evidence=process.env.RUI_EVIDENCE_DIR;
const rc2=process.env.RUI_RC2_DIST;
const rc3=process.env.RUI_RC3_DIST;
const rc4=process.env.RUI_RC4_DIST,c04Evidence=process.env.RUI_C04_EVIDENCE_DIR;
const rc4Evidence=process.env.RUI_RC4_EVIDENCE_DIR;
const c05Evidence=process.env.RUI_C05_EVIDENCE_DIR;
const probe=`
 const commands=[], recipients=[], originalAction=action;
 let exitCalls=0;
 const originalStopViewerFocus=stopViewerFocus;
 stopViewerFocus=(...args)=>{exitCalls++;return originalStopViewerFocus(...args);};
 action=(id,order)=>{commands.push({id,...order});return originalAction(id,order);};
 document.addEventListener('pointerdown',e=>{
  if(e.isTrusted){const control=e.target.closest('button,summary,canvas');recipients.push(control?.id||control?.className||e.target.id);}
 },true);
 const drawRui=()=>{syncHUD();render();};
 function mixedRui(owners=[0]){
  startDraft(owners,benchmarkDraftRandom());
  for(const owner of owners)draftPick(owner,'hero');
  state.paused=true;
  for(const owner of owners){
   recruit(owner,'regiment','vanguard',{position:{x:10,z:7}});
   recruit(owner,'lone','vanguard',{position:{x:9,z:8}});
  }
  setSelected(state.squads.find(u=>u.owner===net.slot).id);drawRui();
 }
 window.rui={
  normal(ai=0){$('soloAiCount').value=ai;startSoloWithAI(benchmarkDraftRandom());draftPick(0,'hero');state.paused=true;drawRui();},
  mixed:mixedRui,
  maximum(){
   startDraft([0],benchmarkDraftRandom());draftPick(0,'hero');state.paused=true;
   for(const [i,kind] of ['regiment','hero','regiment'].entries())
    recruit(0,kind,'vanguard',{position:{x:7+i,z:8}});
   drawRui();
  },
  focusInput(){
   const session=viewerFocusSession();
   return {stick:!!focusView.stick,profile:session?.profile,dx:session?.dx,dz:session?.dz};
  },
  orientationState(owner=net.slot){
   const session=heroFocusSessions.get(owner)??viewerFocusSession(),s=session?.squad;
   return {profile:session?.profile,dx:session?.dx,dz:session?.dz,attackHeld:session?.attackHeld,
    skillAiming:session?.skillAiming,attack:!!focusView.attackDrag,skill:!!focusView.skillDrag,
    cameraPointers:activeCanvasPointers.size,focusTouches:focusView.canvasTouches.size,
    commitment:s?.ordinaryBusyRemaining??0,actions:s?.mainActionCount,
    target:session?.targetId,manualTarget:session?.manualTargetId,exitCalls,
    overlay:document.getElementById('rotateDevice')?.open??false,time:state.time,paused:state.paused,
    room:net.room,role:net.mode,selected,camera:{...cameraRig}};
  },
  frameStep(count=1){for(let i=0;i<count;i++)drawFrame(lastTime+1000/60);},
  tickFocus(){updateViewerFocusInput();},
  c04Fixture(){
   startTrainingGround();
   recruit(0,'lone','vanguard',{position:{x:8,z:6},select:true});
   const s=state.squads[0];s.range=1.5;s.attack=0;
   state.enemies=[];
   for(const [id,dx,dz] of [[1,.20,.42],[2,.50,1.00]]){
    spawn({kind:'grunt',position:{x:8,z:6},trainingDummy:true});
    Object.assign(state.enemies.at(-1),{id,x:s.x+dx,z:s.z+dz,hp:1000,maxHp:1000});
   }
   startFocusAttackTrace();drawRui();
  },
  c04Target(){
   const s=state.squads[0],e=state.enemies[1],rect=canvas.getBoundingClientRect();
   const ellipse=bodyPickEllipse(e.x,terrain(e.x,e.z),e.z,1,false,false);
   const bothInCone=p=>{
    const point=cameraScreenGround(p,terrain(s.x,s.z));
    const heading=Math.atan2(point.x-(s.x-MAP_CENTER.x),point.z-(s.z-MAP_CENTER.z));
    return state.enemies.every(enemy=>focusTargetInCone(s,enemy,heading));
   };
   let body;
   for(const down of [0,.25,.5,.75,.9]){
    for(const side of [0,.25,-.25,.5,-.5]){
     const p={x:ellipse.center.x+side*ellipse.rx,y:ellipse.center.y+down*ellipse.ry};
     if(findEnemy(p,true)?.id===e.id&&bothInCone(p)){body=p;break;}
    }
    if(body)break;
   }
   const ground=project(s.x+1,terrain(s.x,s.z),s.z+2);
   const screen=p=>({x:p.x+rect.left,y:p.y+rect.top,hit:findEnemy(p,true)?.id??null,inCone:bothInCone(p)});
   return {body:screen(body),ground:screen(ground)};
  },
  c04Snapshot:()=>({trace:focusAttackTraceReport(),hp:state.enemies.map(e=>[e.id,e.hp])}),
  c04Camera:()=>({world:camera.position.toArray(),follow:cameraFollow.active,
   restore:cameraFollow.restore?{...cameraFollow.restore}:null}),
  focusTouches:()=>[...focusView.canvasTouches.entries()],
  focusScenario(){
   mixedRui();state.paused=false;state.enemies=[];
   const s=state.squads.find(u=>u.archetype==='lone');
   s.attack=0;setSelected(s.id);drawRui();
  },
  focusEnemy(){
   const s=state.squads.find(u=>u.archetype==='lone');
   state.enemies=[];
   spawn({kind:'grunt',side:0,trainingDummy:true,invulnerable:true,position:{x:s.x,z:s.z+1}});
   const enemy=state.enemies.at(-1),rect=canvas.getBoundingClientRect();
   const p=project(enemy.x,terrain(enemy.x,enemy.z)+.36,enemy.z);
   drawRui();
   return {id:enemy.id,x:p.x+rect.left,y:p.y+rect.top};
  },
  focusCamera(frames=0,simulate=false){
   const session=viewerFocusSession(),s=state.squads.find(u=>u.archetype==='lone');
   const sample=()=>({...cameraRig,projection:camera.top-camera.bottom,target:session?.zoomSpan??null,
    hero:[s.x-MAP_CENTER.x,s.z-MAP_CENTER.z],manual:session?.manualTargetId??null,lock:session?.targetId??null,
    attack:session?.attackArmed??null,aim:session?.aim??null,actions:s.mainActionCount});
   const samples=[sample()];
   for(let i=0;i<frames;i++){
    if(simulate){updateViewerFocusInput();update(1/60);}
    stepCameraFollow(1/60);samples.push(sample());
   }
   return samples;
  },
  rosterSkills(){
   const heroes=state.squads.filter(s=>s.archetype==='lone');
   for(const s of heroes){
    for(let i=0;i<s.cost;i++)s[i===0?'cooldown':'cooldown'+(i+1)]=i+1;
   }
   drawRui();
   return heroes.map(s=>({id:s.id,skills:s.cost}));
  },
  recovery(){
   const units=state.squads.filter(u=>u.owner===net.slot);
   enterArmyDBNO(units[0]);setSelected(units[1].id);drawRui();
  },
  commands:()=>commands.splice(0),recipients:()=>recipients.splice(0),
  read:()=>({role:net.mode,room:net.room,phase:state.phase,armed:armedTacticalMode,
   ids:state.squads.filter(u=>u.owner===net.slot).map(u=>u.id)}),
  lifecycle:id=>armyLifecycle(state.squads[id]),formation:id=>state.squads[id].formation,
  host:()=>room('host'),guest:code=>{$('roomCode').value=code;return room('guest');},publish:sendSnapshot,
  size(){
   drawRui();const rect=canvas.getBoundingClientRect(),p=project(8,terrain(8,6),6);
   return {rect:rect.toJSON(),fx:fxLayer.getBoundingClientRect().toJSON(),tile:pickTile(p),
    point:{x:p.x+rect.left,y:p.y+rect.top},aspect:(camera.right-camera.left)/(camera.top-camera.bottom),
    span:camera.top-camera.bottom,buffer:[canvas.width,canvas.height],ratio:renderer.getPixelRatio()};
  },
  reward(){
   mixedRui();enterShop();state.wave=encounterWaveLimit();
   if(!openEncounterUpgradeRewards())throw Error('Reward fixture failed');
   drawRui();
  },
  phase:()=>state.phase,
  training(){
   startTrainingGround();
   for(const [i,kind] of ['hero:vanguard','regiment:vanguard','lone:vanguard','champion:vanguard','legend:vanguard'].entries()){
    $('trainingUnit').value=kind;trainingPlacementArmed=true;trainingSpawnAt(6+i,8);
   }
   drawRui();
  },
  workload(kind){
   if(kind==='expedition'){mixedRui();for(const x of [4,6,10,13])spawn({kind:'grunt',side:0,position:{x,z:5}});}
   else benchmarkPrepareTraining(BENCHMARK_SCENARIOS[kind==='50'?'training-50-idle':'training-200-active']);
   state.paused=true;drawRui();
  },
  cost(mode,count){
   renderResolutionPreference=mode;const gl=renderer.getContext(),pixel=new Uint8Array(4);
   const resizeWrites={count:0},setSize=renderer.setDrawingBufferSize;
   renderer.setDrawingBufferSize=function(...args){resizeWrites.count++;return setSize.apply(this,args);};
   try{
    render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const allocation=resizeWrites.count,frames=[];
    state.paused=false;
    for(let i=0;i<count;i++){
     const start=performance.now();update(.016);const simulated=performance.now();
     render();const submitted=performance.now();
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     frames.push({simulationMs:simulated-start,renderCpuMs:submitted-simulated,
      synchronizedFrameMs:performance.now()-start});
    }
    return {frames,css:[canvas.clientWidth,canvas.clientHeight],buffer:[canvas.width,canvas.height],dpr:devicePixelRatio,
     ratio:renderer.getPixelRatio(),fx:[fxLayer.width,fxLayer.height],mask:[selectedOutlineMaskTarget.width,selectedOutlineMaskTarget.height],
     calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,resources:{...renderer.info.memory},
     allocation,steadyAllocations:resizeWrites.count-allocation,glError:gl.getError()};
   }finally{state.paused=true;renderer.setDrawingBufferSize=setSize;}
  }
 };
`;
const transport=`
export const selfId=crypto.randomUUID();
export function joinRoom(config,code){
 const channel=new BroadcastChannel(config.appId+code),actions=new Map(),peers=new Set();
 const room={makeAction(type){
  const handler={send(data,{target}={}){channel.postMessage({type,data,target,id:selfId});}};
  actions.set(type,handler);return handler;
 },leave(){channel.postMessage({type:'leave',id:selfId});channel.close();}};
 channel.onmessage=({data:m})=>{
  if(m.target&&m.target!==selfId)return;
  if(m.type==='leave'){peers.delete(m.id);room.onPeerLeave?.(m.id);return;}
  if(m.type==='join')channel.postMessage({type:'present',id:selfId,target:m.id});
  if(!peers.has(m.id)){peers.add(m.id);room.onPeerJoin?.(m.id);}
  actions.get(m.type)?.onMessage?.(m.data,{peerId:m.id});
 };
 setTimeout(()=>channel.postMessage({type:'join',id:selfId}),0);
 return room;
}
`;
function instrument(source){
 const end=fixtureBoot(source)+'\n})();';
 assert.ok(source.includes(end));
 return source.replace(end,probe+end);
}
let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());
const touch=(width,height)=>({viewport:{width,height},deviceScaleFactor:2.75,hasTouch:true,isMobile:true});
async function open(page,{directory=dist,online=false,embed=false,nested=false,deny=false,trace=false}={}){
 const soloName=directory===baseline?'Veilwards_v4.48_Solo.html':directory===rc2?'Veilwards_v4.49-rc2_Solo.html':
  directory===rc3?'Veilwards_v4.49-rc3_Solo.html':directory===rc4?'Veilwards_v4.49-rc4_Solo.html':buildName;
 const [index,engine,solo]=await Promise.all(['index.html','game3d.mjs',soloName].map(name=>readFile(join(directory,name),'utf8')));
 await page.addInitScript(()=>{requestAnimationFrame=()=>{};});
 await page.route(origin+'/**',async r=>{
  const path=new URL(r.request().url()).pathname;
  const reply=(contentType,body)=>r.fulfill({contentType,body});
  if(path==='/')return reply('text/html',online?index:instrument(solo));
  if(path==='/game3d.mjs')return reply('text/javascript',instrument(engine));
  if(path==='/p2p_transport.mjs')return reply('text/javascript',transport);
  if(path==='/outer')return reply('text/html','<body style="margin:0"><iframe src="/embed" allowfullscreen style="border:0;width:1000px;height:580px"></iframe>');
  if(path==='/embed'){
   const policy=deny?"allow=\"fullscreen 'none'\"":'allowfullscreen';
   return reply('text/html','<body style="margin:0"><iframe name="game" src="/" '+policy+' style="border:0;width:960px;height:540px"></iframe>');
  }
  return r.abort();
 });
 await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async r=>r.fulfill({
  contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},
  body:await readFile(join(three,new URL(r.request().url()).pathname.split('/').at(-1)))
 }));
 await page.goto(origin+(nested?'/outer':embed?'/embed':'/')+(trace?'?rescueTrace=1':''),{waitUntil:'commit',timeout:90000});
 if(nested)await page.frameLocator('iframe').locator('iframe').waitFor();
 else if(embed)await page.locator('iframe').waitFor();
 const frame=embed||nested?page.frame({name:'game'}):page;
 await frame.waitForFunction(()=>!!window.rui,null,{polling:50,timeout:60000});
 return frame;
}
async function hit(page,selector,{tap=true,inset=false}={}){
 const locator=typeof selector==='string'?page.locator(selector):selector;
 const box=await locator.boundingBox();assert.ok(box,await locator.count());
 const x=box.x+(inset?4:box.width/2),y=box.y+(inset?4:box.height/2);
 assert.ok(await locator.evaluate((el,[x,y])=>el.contains(document.elementFromPoint(x,y)),[x,y]),
  await locator.evaluate(el=>el.id||el.className));
 if(tap)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
 return {x,y};
}
test('844×390 touch: camera and recovery receive distinct taps, and Skip changes only its target',async t=>{
 const page=await browser.newPage(touch(844,390));t.after(()=>page.close());
 await open(page,{trace:true});await page.evaluate(()=>{rui.mixed();rui.recovery();});
 await page.touchscreen.tap(98.83,243.69);
 assert.equal(await page.evaluate(()=>rui.lifecycle(0)),'dbno');
 await page.evaluate(()=>window.__VEILWARDS_DEV__.select(1));
 await hit(page,'#cameraFollow',{inset:true});
 assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.cameraFollow().active),true);
 assert.equal(await page.evaluate(()=>rui.lifecycle(0)),'dbno');
 await hit(page,'#recoverySummary');await hit(page,page.getByRole('button',{name:/Skip DBNO/}));
 assert.equal(await page.evaluate(()=>rui.lifecycle(0)),'respawning');
 await page.locator('#hudSettings > summary').tap();
 assert.equal(await page.locator('#rescueTraceExport').isVisible(),true);
 const log=await page.evaluate(()=>({recipients:rui.recipients(),commands:rui.commands()}));
 assert.ok(log.recipients.includes('cameraFollow'));
 assert.deepEqual(log.commands.filter(a=>a.type==='skip-dbno'),[{id:0,type:'skip-dbno'}]);
 t.diagnostic(JSON.stringify(log));
});
test('740×360 Guest Room stays separate from tactics and a formation tap reaches the Host',async t=>{
 const context=await browser.newContext(touch(740,360));t.after(()=>context.close());
 const host=await context.newPage(),guest=await context.newPage();
 await host.setViewportSize({width:1180,height:820});
 await Promise.all([open(host,{online:true}),open(guest,{online:true})]);
 await host.evaluate(()=>rui.host());
 await guest.evaluate(code=>rui.guest(code),await host.evaluate(()=>rui.read().room));
 await guest.waitForFunction(()=>rui.read().role==='guest',null,{polling:50});
 await host.evaluate(()=>{rui.mixed([0,1]);rui.publish();});
 await guest.waitForFunction(()=>rui.read().phase==='combat',null,{polling:50});
 await guest.evaluate(()=>{document.getElementById('lobby').hidden=true;rui.size();});
 await guest.touchscreen.tap(648.78,80);
 assert.equal(await guest.evaluate(()=>rui.read().armed),'neutral');
 if(await guest.locator('#lobby').isVisible())await guest.locator('#lobbyClose').tap();
 await hit(guest,'#lobbyBtn',{inset:true});await guest.locator('#lobby').waitFor();
 assert.equal(await guest.evaluate(()=>rui.read().armed),'neutral');
 assert.equal(await guest.locator('#scene').evaluate(el=>el.inert),true);
 await guest.locator('#lobbyClose').tap();
 assert.equal(await guest.locator('#lobbyBtn').evaluate(el=>el===document.activeElement),true);
 const id=await guest.evaluate(()=>rui.read().ids[0]);
 await hit(guest,'#card-'+id+' .currentForm');
 await host.waitForFunction(id=>rui.formation(id)==='spear',id,{polling:50});
 const log=await guest.evaluate(()=>({recipients:rui.recipients(),commands:rui.commands()}));
 assert.ok(log.recipients.includes('lobbyBtn'));
 assert.deepEqual(log.commands.filter(a=>a.type==='formation'),[{id,type:'formation',key:'spear'}]);
 assert.equal(await guest.locator('#pauseBtn').isDisabled(),true);
 t.diagnostic(JSON.stringify(log));
});
test('formation touch, mouse and keyboard commit once, and drag, cancellation and rotation commit zero times',async t=>{
 const page=await browser.newPage(touch(844,390));t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.mixed());
 const trigger=page.locator('.currentForm').first(),choice=page.locator('#formationPopup [data-val="shield"]');
 const {x,y}=await hit(page,trigger);
 assert.equal(await page.evaluate(()=>rui.formation(0)),'spear');
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+29,y,{steps:4});await page.mouse.up();
 assert.equal(await page.evaluate(()=>rui.formation(0)),'spear');
 await page.mouse.move(x,y);await page.mouse.down();await choice.waitFor();await page.mouse.up();
 assert.equal(await choice.isVisible(),true);
 await hit(page,choice);assert.equal(await page.evaluate(()=>rui.formation(0)),'shield');
 await trigger.press('Space');assert.equal(await page.evaluate(()=>rui.formation(0)),'balanced');
 await trigger.press('ArrowDown');await choice.waitFor();await page.keyboard.press('Escape');
 assert.equal(await choice.isVisible(),false);
 assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);
 await trigger.press('ArrowDown');await choice.waitFor();await page.touchscreen.tap(540,225);
 assert.equal(await choice.isVisible(),false);
 const cdp=await page.context().newCDPSession(page),finger={x,y,id:11};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
 const committed=await page.evaluate(()=>rui.commands());
 assert.deepEqual(committed,[{id:0,type:'formation',key:'spear'},{id:0,type:'formation',key:'shield'},
  {id:0,type:'formation',key:'balanced'}],'touch cancellation adds no command');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger,{x:x+80,y,id:12}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.deepEqual(await page.evaluate(()=>rui.commands()),[],'second touch cancels the press');
 await page.mouse.move(x,y);await page.mouse.down();
 await trigger.evaluate(el=>{if(el.hasPointerCapture(1))el.releasePointerCapture(1);});
 await page.mouse.move(x+1,y);await page.mouse.up();
 assert.deepEqual(await page.evaluate(()=>rui.commands()),[],'a released capture cancels the press');
 await page.mouse.move(x,y);await page.mouse.down();
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>rui.size());await page.mouse.up();
 await page.setViewportSize({width:844,height:390});
 const actions=await page.evaluate(()=>rui.commands());
 assert.deepEqual(actions,[],'rotation cancels the press');
 t.diagnostic(JSON.stringify({committed,afterRotation:actions}));
});
test('cards separate ability and selection, preserve Focus and support each Training skill tier',async t=>{
 const page=await browser.newPage(touch(844,390));t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.mixed());
 await hit(page,'#card-0 .cardSelect');assert.deepEqual(await page.evaluate(()=>rui.commands()),[]);
 await hit(page,'#card-0 .face');assert.deepEqual(await page.evaluate(()=>rui.commands()),[{id:0,type:'skill',which:0}]);
 const halves=page.locator('.regHalf'),[alpha,bravo]=await Promise.all([halves.nth(0).boundingBox(),halves.nth(1).boundingBox()]);
 assert.equal(alpha.y,bravo.y);assert.ok(alpha.x+alpha.width<=bravo.x);
 await hit(page,halves.nth(1));assert.deepEqual((await page.evaluate(()=>window.__VEILWARDS_DEV__.selection())).ids,[2]);
 await hit(page,'.loneCard .cardSelect');await hit(page,'#focusEnter');
 await page.locator('#focusActions').waitFor();
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>rui.size());
 await page.setViewportSize({width:844,height:390});await hit(page,'#focusExit');
 await hit(page,'#cameraFollow');assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.cameraFollow().active),true);
 await page.evaluate(()=>rui.training());
 for(const [index,skills] of [2,3,4].entries()){
  const row=page.locator('.loneCard').nth(index).locator('.loneSkill');
  assert.equal(await row.count(),skills);
  assert.equal(new Set(await row.evaluateAll(buttons=>buttons.map(b=>b.getBoundingClientRect().top))).size,1);
 }
 await hit(page,'#trainingCollapse');
 assert.equal(await page.locator('#trainingControls').isVisible(),false);
 assert.equal(await page.locator('#combatRecorderStart').isVisible(),true);
 assert.equal((await page.evaluate(()=>rui.size())).rect.width,844);
});
test('fullscreen covers dialogs, restores iframe bounds and handles permission failure',async t=>{
 const page=await browser.newPage({viewport:{width:1260,height:750}});t.after(()=>page.close());
 const frame=await open(page,{online:true,embed:true}),button=frame.locator('#mainMenu [data-fullscreen]');
 assert.equal((await frame.evaluate(()=>rui.size())).rect.width,960);
 await button.click();await frame.waitForFunction(()=>document.fullscreenElement?.id==='gameRoot',null,{polling:50});
 assert.equal(await button.getAttribute('aria-pressed'),'true');
 const full=await frame.evaluate(()=>rui.size());
 assert.equal(full.rect.width,full.fx.width);assert.equal(full.rect.height,full.fx.height);
 assert.ok(Math.abs(full.aspect-full.rect.width/full.rect.height)<.005);
 await frame.locator('#graphicsSettings1').click();
 assert.equal(await frame.locator('#graphicsDialog').evaluate(el=>document.fullscreenElement.contains(el)),true);
 await frame.locator('#graphicsDialog button').click();
 await button.click();await frame.waitForFunction(()=>!document.fullscreenElement,null,{polling:50});
 assert.equal((await frame.evaluate(()=>rui.size())).rect.width,960);
 await button.click();await frame.waitForFunction(()=>!!document.fullscreenElement,null,{polling:50});
 await frame.evaluate(()=>document.exitFullscreen());await frame.waitForFunction(()=>!document.fullscreenElement,null,{polling:50});
 await frame.waitForFunction(()=>document.querySelector('#mainMenu [data-fullscreen]').getAttribute('aria-pressed')==='false',null,{polling:50});
 const denied=await browser.newPage({viewport:{width:1260,height:750}});t.after(()=>denied.close());
 const child=await open(denied,{embed:true,deny:true});
 assert.equal(await child.locator('#mainMenu [data-fullscreen]').isVisible(),false);
 assert.equal((await child.evaluate(()=>rui.size())).rect.width,960);
 const rejected=await browser.newPage({viewport:{width:800,height:560}});t.after(()=>rejected.close());
 await rejected.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(Error('denied by test'));});
 await open(rejected);await rejected.locator('#mainMenu [data-fullscreen]').click();
 await rejected.locator('#fullscreenNotice').waitFor();
 assert.equal(await rejected.locator('#mainMenu [data-fullscreen]').getAttribute('aria-pressed'),'false');
});
test('touch controls respect emulated cutouts while the canvas fills behind them',async t=>{
 const page=await browser.newPage(touch(844,390));t.after(()=>page.close());
 await open(page,{online:true});
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:14,left:30,right:26,bottom:12}});
 await page.evaluate(()=>rui.mixed());
 const camera=await page.locator('#cameraIn').boundingBox(),roster=await page.locator('#bar').boundingBox();
 const top=await page.locator('#lobbyBtn').boundingBox(),right=await page.locator('#tactical-attackMove').boundingBox();
 assert.ok(camera.x>=30&&top.y>=14&&right.x+right.width<=818&&roster.y+roster.height<=378);
 const view=await page.evaluate(()=>rui.size());
 assert.equal(view.rect.width,844);assert.equal(view.fx.height,390);
 await hit(page,'#cameraIn',{inset:true});
});
test('Showcase collapse and Training placement keep the projected canvas point reachable',async t=>{
 const page=await browser.newPage(touch(844,390));t.after(()=>page.close());await open(page);
 await page.locator('#startShowcase').tap();assert.ok((await page.evaluate(()=>rui.size())).rect.width<844);
 await page.locator('#toggleShowcaseEditor').tap();assert.equal((await page.evaluate(()=>rui.size())).rect.width,844);
 await hit(page,'#cameraHome');await page.locator('#showcasePresetActions').tap();
 for(const id of ['applyGameplayAppearance','exportPreset','importPreset'])assert.equal(await page.locator('#'+id).isVisible(),true);
 await page.locator('#exitShowcase').tap();await page.locator('#startTraining').tap();
 assert.equal(await page.locator('#visualShowcasePanel').count(),0);
 const panel=await page.locator('#trainingPanel').boundingBox(),view=await page.evaluate(()=>rui.size());
 assert.ok(view.rect.right<=panel.x);
 await page.locator('#trainingPlace').tap();
 const p=(await page.evaluate(()=>rui.size())).point;
 assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id,p),'scene');
 await page.touchscreen.tap(p.x,p.y);
 assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.training().squadCount),1);
});

test('between-wave rewards and upgrade ledger keep their actions reachable at short height',async t=>{
 const page=await browser.newPage(touch(740,360));t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.reward());
 await page.locator('.rewardSelect').first().tap();
 await page.locator('#rewardConfirm').tap();
 await page.evaluate(()=>rui.size());
 assert.equal(await page.evaluate(()=>rui.phase()),'shop');
 await page.locator('#shopUpgradeBag').tap();
 assert.equal(await page.locator('#upgradeLedger').isVisible(),true);
 assert.equal(await page.locator('#shopScreen').evaluate(el=>el.inert),true);
 await page.locator('#upgradeBagClose').tap();
 assert.equal(await page.locator('#shopUpgradeBag').evaluate(el=>document.activeElement===el),true);
 await page.locator('#shopManageToggle').tap();
 assert.equal(await page.locator('#shopManagement').isVisible(),true);
 await page.locator('#shopManageClose').tap();
 assert.equal(await page.locator('#shopManagement').isVisible(),false);
 const recipients=await page.evaluate(()=>rui.recipients());
 for(const id of ['rewardConfirm','shopUpgradeBag','upgradeBagClose','shopManageClose'])assert.ok(recipients.includes(id));
 t.diagnostic(JSON.stringify(recipients));
});
test('portrait touch blocks Training input and restores the same selection in landscape',async t=>{
 const page=await browser.newPage(touch(390,844));t.after(()=>page.close());
 await open(page);
 assert.equal(await page.locator('#rotateDevice').isVisible(),true);
 assert.equal(await page.locator('#rotateMessage').textContent(),'Rotate your device to landscape to continue.');
 await page.evaluate(()=>rui.training());
 const before=await page.evaluate(()=>rui.orientationState());
 await page.touchscreen.tap(190,700);await page.keyboard.press('Space');await page.keyboard.press('Escape');
 assert.equal(await page.locator('#rotateDevice').isVisible(),true);
 const blocked=await page.evaluate(()=>rui.orientationState());
 assert.equal(blocked.paused,before.paused);
 assert.equal(blocked.selected,before.selected);
 await page.setViewportSize({width:740,height:360});await page.evaluate(()=>rui.size());
 assert.equal(await page.locator('#rotateDevice').isVisible(),false);
 const card=page.locator('#bar .warbandCard:visible').first().locator('.cardSelect');
 await hit(page,'#trainingCollapse');
 await hit(page,card);
 const recipients=await page.evaluate(()=>rui.recipients());
 assert.deepEqual(recipients.slice(-2),['trainingCollapse','cardSelect']);
 t.diagnostic(JSON.stringify(recipients));
});

test('capture matched modes outside the expedition matrix',{skip:!baseline||!evidence},async()=>{
 const path=join(evidence,'mode-screenshots');await mkdir(path,{recursive:true});
 for(const [version,directory] of [['before',baseline],['after',dist]]){
  const context=await browser.newContext(touch(844,390));
  const solo=await context.newPage();
  try{
   const capture=(page,mode)=>page.screenshot({path:join(path,version+'-'+mode+'.png'),scale:'css',timeout:90000});
   await open(solo,{directory});
   await solo.evaluate(()=>rui.mixed());
   const lone=solo.locator('.loneCard');
   if(version==='after')await lone.locator('.cardSelect').tap();else await lone.locator('.face').tap();
   await solo.locator('#focusEnter').tap();await solo.evaluate(()=>rui.size());
   await capture(solo,'hero-focus');
   await solo.evaluate(()=>rui.training());await capture(solo,'training');
   await solo.locator('#resetBtn').tap();await solo.locator('#startShowcase').tap();
   await solo.evaluate(()=>rui.size());await capture(solo,'visual-showcase');
   await solo.close();
   const host=await context.newPage(),guest=await context.newPage();
   await Promise.all([open(host,{directory,online:true}),open(guest,{directory,online:true})]);
   await host.evaluate(()=>rui.host());
   await guest.evaluate(code=>rui.guest(code),await host.evaluate(()=>rui.read().room));
   await guest.waitForFunction(()=>rui.read().role==='guest',null,{polling:50});
   await host.evaluate(()=>{rui.mixed([0,1]);rui.publish();});
   await guest.waitForFunction(()=>rui.phase()==='combat',null,{polling:50});
   await guest.evaluate(()=>{document.getElementById('lobby').hidden=true;rui.size();});
   await capture(host,'host');await capture(guest,'guest');
   await guest.locator('#lobbyBtn').tap();await capture(guest,'guest-room');
  }finally{await context.close();}
 }
});

function hudGeometry(){
 const canvas=document.querySelector('#scene').getBoundingClientRect();
 const viewport={left:0,top:0,right:innerWidth,bottom:innerHeight};
 const intersect=(a,b)=>({left:Math.max(a.left,b.left),top:Math.max(a.top,b.top),
  right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)});
 const area=(rect)=>Math.max(0,rect.right-rect.left)*Math.max(0,rect.bottom-rect.top);
 const elements=[...document.querySelectorAll([
  '.brand','.boss','.stat','.controls>.controlBtn','#hudSettings>summary','.cameraDock button','.tacticalMode',
  '.selectionTools button','.selectionTools select','.selectionSummary','.bar .card','.skillDock button',
  '.notice','.footer','#focusEnter','#armyRecovery','#netPerf','#netAuthorityBattle'
 ].join(','))].filter(e=>e.checkVisibility());
 const rects=elements.map(e=>{
  const clip=e.closest('.bar')?.getBoundingClientRect()||viewport;
  return intersect(intersect(e.getBoundingClientRect(),clip),viewport);
 }).filter(area);
 function union(rects){
  const xs=[...new Set(rects.flatMap(r=>[r.left,r.right]))].sort((a,b)=>a-b);
  let total=0;
  for(let i=1;i<xs.length;i++){
   const [left,right]=xs.slice(i-1,i+1);
   const active=rects.filter(r=>r.left<=left&&r.right>=right).sort((a,b)=>a.top-b.top);
   let last=0;
   for(const r of active){total+=(right-left)*Math.max(0,r.bottom-Math.max(last,r.top));last=Math.max(last,r.bottom);}
  }
  return Math.round(total);
 }
 const targets=[...document.querySelectorAll('#lobbyBtn,#cameraFollow,#tactical-attackMove,.cardSelect,.currentForm,.fbtn,.face,.regHalf,.loneSkill')]
  .filter(e=>e.checkVisibility()).map(e=>{
   const rect=e.getBoundingClientRect();
   const owns=(x,y)=>e.contains(document.elementFromPoint(x,y));
   return {name:e.id||e.className,width:rect.width,height:rect.height,
    center:owns(rect.x+rect.width/2,rect.y+rect.height/2),inset:owns(rect.x+4,rect.y+4)};
  });
 return {roster:document.querySelector('#bar').getBoundingClientRect().height,
  hud:union(rects),clear:Math.round(area(canvas)-union(rects.map(r=>intersect(r,canvas)).filter(area))),
  canvas:[canvas.width,canvas.height],targets,dpr:devicePixelRatio,phase:window.rui.read().phase};
}
const matrix=[
 [1920,1080,'mouse'],[1366,768,'mouse'],[2560,1440,'mouse'],[3440,1440,'mouse'],
 [740,360,'touch'],[844,390,'touch'],[960,540,'touch'],[1024,480,'touch'],[1180,820,'touch'],
 [1024,768,'hybrid'],[390,844,'touch']
];
test('capture matched viewport matrix', {skip:!baseline||!evidence},async()=>{
 const path=join(evidence,'screenshots');await mkdir(path,{recursive:true});
 const rows=[];
 for(const input of ['touch','mouse','hybrid'])for(const online of [false,true]){
  const sizes=matrix.filter(row=>row[2]===input);
  const [firstWidth,firstHeight]=sizes[0];
  const options=input==='touch'?touch(firstWidth,firstHeight):
   {viewport:{width:firstWidth,height:firstHeight},hasTouch:input==='hybrid',deviceScaleFactor:input==='hybrid'?2:1};
  for(const [version,directory] of [['before',baseline],['after',dist]]){
   const page=await browser.newPage(options);
   try{
    await open(page,{directory,online});
    for(const [width,height] of sizes){
     await page.setViewportSize({width,height});
     await page.evaluate(()=>rui.mixed());
     const projection=await page.evaluate(()=>rui.size());
     const metrics=await page.evaluate(hudGeometry);
     const label=version+'-'+(online?'online':'solo')+'-'+width+'x'+height;
     await page.screenshot({path:join(path,label+'.png'),scale:'css',timeout:90000});
     rows.push({version,online,width,height,input,projection,metrics});
     await writeFile(join(evidence,'viewport-matrix.json'),JSON.stringify(rows,null,2)+'\n');
     if(version==='after'&&width>height){
      assert.deepEqual([projection.rect.width,projection.rect.height],[width,height]);
      assert.equal(projection.rect.width,projection.fx.width);
      assert.equal(projection.rect.height,projection.fx.height);
      assert.ok(Math.abs(projection.aspect-width/height)<.005);
     }
     if(width===844&&height===390){
      await page.evaluate(()=>rui.recovery());
      if(version==='after')await page.locator('#armyRecovery').evaluate(el=>{el.open=true;});
      await page.screenshot({path:join(path,label+'-dbno.png'),scale:'css',timeout:90000});
     }
    }
   }finally{await page.close();}
  }
 }
});
test('measure matched ultrawide render costs', {skip:!baseline||!evidence||!process.env.RUI_PERF},async()=>{
 await mkdir(evidence,{recursive:true});
 const path=join(evidence,'ultrawide-render-costs.json');
 const side=process.env.RUI_PERF_SIDE;
 assert.ok(!side||side==='before'||side==='after');
 const rows=side?JSON.parse(await readFile(path,'utf8').catch(error=>{if(error.code==='ENOENT')return '[]';throw error;}))
  .filter(row=>row.version!==side):[];
 for(const [version,directory] of [['before',baseline],['after',dist]]){
  if(side&&side!==version)continue;
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1.6});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
   await open(page,{directory});
   await page.setViewportSize({width:3440,height:1440});
   for(const kind of ['expedition','50','200']){
    for(const mode of ['performance','auto']){
     const result=await page.evaluate(([kind,mode])=>{rui.workload(kind);return rui.cost(mode,3);},[kind,mode]);
     assert.equal(result.glError,0);
     assert.equal(result.steadyAllocations,0);
     rows.push({version,kind,mode,...result});
     await writeFile(path,JSON.stringify(rows,null,2)+'\n');
    }
   }
  }catch(error){throw new Error(version+' performance fixture · '+errors.join(' · '),{cause:error});}
  finally{await page.close();}
 }
});

const labEvidence=process.env.RUI_LAB_EVIDENCE_DIR;
async function captureLab(page,name){
 if(!labEvidence)return;
 await mkdir(labEvidence,{recursive:true});
 await page.screenshot({path:join(labEvidence,name+'.png'),scale:'css'});
}

for(const [width,height] of [[740,360],[844,390]])test('Lab and recorder preserve trusted roster input at '+width+'×'+height,async t=>{
 const page=await browser.newPage(touch(width,height));t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.training());
 const panel=page.locator('#benchmarkPanel'),summary=panel.locator(':scope > summary');
 const read=()=>page.evaluate(()=>({
  roster:window.__VEILWARDS_DEV__.selection().roster,
  focus:window.__VEILWARDS_DEV__.selection().focus,
  progress:document.getElementById('benchmarkProgress').textContent,
  commands:rui.commands(),recipients:rui.recipients()
 }));
 await hit(page,'#battlePerformanceLab');
 const initial=await read();
 assert.equal(initial.roster.length,5);
 assert.equal(initial.progress,'idle');
 const label=width+'x'+height;
 await captureLab(page,'rc3-'+label+'-open-before');
 for(const toolsOpen of [true,false]){
  assert.equal(await page.locator('#trainingControls').isVisible(),toolsOpen);
  await hit(page,'#combatRecorderStart');
  assert.match(await page.locator('#combatRecorderStatus').textContent(),/Recording/);
  await hit(page,'#combatRecorderStop');
  await hit(page,'#combatRecorderClear');
  const rects=await page.evaluate(()=>Object.fromEntries(['benchmarkPanel','trainingPanel','bar'].map(id=>[id,document.getElementById(id).getBoundingClientRect().toJSON()])));
  assert.ok(rects.benchmarkPanel.bottom<=rects.bar.top);
  assert.ok(rects.benchmarkPanel.right<=rects.trainingPanel.left+1);
  for(const [selector,id,recipient] of [
   ['#card-3 .cardSelect',3,'cardSelect'],['#card-4 .cardSelect',4,'cardSelect'],
   ['#card-0 .cardSelect',0,'cardSelect'],['[data-half-id="1"]',1,'regHalf'],['[data-half-id="2"]',2,'regHalf']
  ]){
   await page.locator(selector).scrollIntoViewIfNeeded();
   await hit(page,selector);
   const {roster,focus,progress,commands,recipients}=await read();
   assert.equal(focus,id);
   assert.deepEqual(roster,initial.roster);
   assert.equal(progress,'idle');
   assert.deepEqual(commands,[]);
   const actual=recipients.at(-1);
   assert.ok(actual.split(' ').includes(recipient),actual);
   t.diagnostic(JSON.stringify({toolsOpen,selector,actual,focus,progress,roster}));
  }
  await summary.tap({position:{x:14,y:16}});
  assert.equal(await panel.evaluate(el=>el.open),false);
  await page.locator('#card-3 .cardSelect').scrollIntoViewIfNeeded();
  await hit(page,'#card-3 .cardSelect');
  assert.equal((await read()).focus,3);
  await summary.tap({position:{x:14,y:16}});
  assert.equal(await panel.evaluate(el=>el.open),true);
  await hit(page,'#trainingCollapse');
 }
 await captureLab(page,'rc3-'+label+'-open-after');
 await page.locator('#card-0 .face').scrollIntoViewIfNeeded();
 await hit(page,'#card-0 .face');
 assert.deepEqual((await read()).commands,[{id:0,type:'skill',which:0}]);
 const touchSession=await page.context().newCDPSession(page);
 const finger=(type,x,y)=>touchSession.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const roster=page.locator('#bar');
 await roster.evaluate(el=>{
  el.scrollLeft=0;
  el.dataset.swipeSettled='false';
  el.addEventListener('scrollend',()=>{if(el.scrollLeft>0)el.dataset.swipeSettled='true';});
 });
 const bar=await roster.boundingBox(),y=bar.y+16;
 await finger('touchStart',bar.x+530,y);
 for(const x of [485,435,380,310,250])await finger('touchMove',bar.x+x,y);
 await finger('touchEnd');
 await page.waitForFunction(()=>document.getElementById('bar').dataset.swipeSettled==='true',null,{polling:50});
 assert.deepEqual((await read()).roster,initial.roster);
 await page.locator('#benchmarkStart').tap();
 const started=await read();
 assert.equal(started.recipients.at(-1),'benchmarkStart');
 assert.match(started.progress,/warmup/i);
 assert.equal(started.roster.length,4);
 await page.locator('#benchmarkStop').tap();
 const stopped=await read();
 assert.equal(stopped.recipients.at(-1),'benchmarkStop');
 assert.match(stopped.progress,/stopped/i);
 assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.benchmark.status().phase),'stopped');
});

for(const nested of [false,true])test('Performance Lab operates in '+(nested?'nested iframe':'standalone')+' fullscreen',async t=>{
 const page=await browser.newPage(touch(nested?1260:844,nested?750:390));t.after(()=>page.close());
 const frame=await open(page,{nested,online:nested});
 const fullscreen=active=>frame.waitForFunction(active=>(document.fullscreenElement?.id==='gameRoot')===active,active,{polling:50});
 await frame.locator('#startTraining').tap();
 const launcher=frame.locator('#battlePerformanceLab'),panel=frame.locator('#benchmarkPanel');
 const summary=panel.locator(':scope > summary');
 await launcher.tap();
 await frame.locator('#hudSettings > summary').tap();
 await frame.locator('.hudLayout [data-fullscreen]:visible').tap();
 await fullscreen(true);
 assert.equal(await panel.evaluate(el=>el.open&&document.fullscreenElement.contains(el)),true);
 await summary.tap();
 assert.equal(await panel.evaluate(el=>el.open),false);
 await launcher.tap();
 assert.equal(await panel.evaluate(el=>el.open),true);
 await captureLab(page,'rc3-fullscreen-'+(nested?'nested':'standalone'));
 await frame.locator('#benchmarkStart').tap();
 assert.match(await frame.locator('#benchmarkProgress').textContent(),/warmup/i);
 await frame.locator('#benchmarkStop').tap();
 assert.match(await frame.locator('#benchmarkProgress').textContent(),/stopped/i);
 const toggle=frame.locator('.hudLayout [data-fullscreen]:visible');
 if(!await toggle.count())await frame.locator('#hudSettings > summary').tap();
 await toggle.tap();await fullscreen(false);
 assert.equal(await panel.evaluate(el=>el.open),true);
 if(!await toggle.count())await frame.locator('#hudSettings > summary').tap();
 await toggle.tap();await fullscreen(true);
 await frame.evaluate(()=>document.exitFullscreen());await fullscreen(false);
 assert.equal(await panel.evaluate(el=>el.open),true);
 await frame.locator('#resetBtn').tap();
 assert.equal(await panel.count(),0);
 await frame.locator('#mainMenu [data-fullscreen]').tap();await fullscreen(true);
 await frame.locator('#startTraining').tap();await launcher.tap();
 assert.equal(await panel.evaluate(el=>el.open&&document.fullscreenElement.contains(el)),true);
 await frame.locator('#resetBtn').tap();assert.equal(await panel.count(),0);
 await frame.locator('#startShowcase').tap();
 await frame.locator('#performanceTab').tap();
 await frame.locator('#showcasePerformanceLab').tap();
 assert.equal(await panel.evaluate(el=>el.open&&document.fullscreenElement.contains(el)),true);
 await summary.tap();assert.equal(await panel.evaluate(el=>el.open),false);
 await frame.locator('#showcasePerformanceLab').tap();
 await frame.locator('#benchmarkStart').tap();
 await frame.locator('#benchmarkStop').tap();
 assert.match(await frame.locator('#benchmarkProgress').textContent(),/stopped/i);
 await frame.locator('#exitShowcase').tap();
 assert.equal(await panel.count(),0);
});

const c02Evidence=process.env.RUI_C02_EVIDENCE_DIR;
const desktopSizes=[[1366,768],[1920,1080],[2560,1440],[3440,1440]];
const mobileSizes=[[740,360],[844,390],[960,540],[1024,480]];
const bounds=locator=>locator.evaluate(el=>el.getBoundingClientRect().toJSON());
const slotSizes=page=>page.locator('.warbandCard,.regimentCard').evaluateAll(cards=>cards.map(el=>{
 const {width,height,top}=el.getBoundingClientRect();
 return {type:el.dataset.archetype,width,height,top};
}));

async function c02Screenshot(page,name){
 if(!c02Evidence)return;
 await mkdir(c02Evidence,{recursive:true});
 await page.screenshot({path:join(c02Evidence,name+'.png'),scale:'css',timeout:90000});
}

test('roomy desktop restores portraits, individual formations and full Lone Hero skills',async t=>{
 const page=await browser.newPage({viewport:{width:1366,height:768}});t.after(()=>page.close());
 await open(page);
 for(const [width,height] of desktopSizes){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>rui.mixed());
  const roster=await slotSizes(page);
  assert.equal(roster.length,2);assert.equal(roster[0].width,roster[1].width);
  assert.equal(roster[0].height,roster[1].height);assert.equal(roster[0].top,roster[1].top);
  assert.equal(await page.locator('.desktopPortrait:visible').count(),2);
  assert.equal(await page.locator('.currentForm:visible').count(),0);
  assert.equal(await page.locator('.loneCard strong.desktopSkillName:visible').count(),2);
  const halves=await page.locator('.regHalf').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
  assert.equal(halves[0].y,halves[1].y);assert.ok(halves[0].right<=halves[1].left);
  await c02Screenshot(page,'rc3-desktop-'+width+'x'+height);
  t.diagnostic(JSON.stringify({width,height,roster}));
 }
 await hit(page,'#card-0 .desktopPortrait',{tap:false});
 assert.deepEqual(await page.evaluate(()=>rui.commands()),[]);
 await hit(page,'#card-0 .desktopFormation [data-key="spear"]',{tap:false});
 assert.equal(await page.evaluate(()=>rui.formation(0)),'spear');
 assert.deepEqual(await page.evaluate(()=>rui.commands()),[{id:0,type:'formation',key:'spear'}]);
 await hit(page,'#desktopWarbandSkill',{tap:false});
 assert.deepEqual(await page.evaluate(()=>rui.commands()),[{id:0,type:'skill',which:0}]);
 await page.setViewportSize({width:1024,height:480});
 assert.equal(await page.locator('.desktopPortrait:visible').count(),0);
 assert.equal(await page.locator('.currentForm:visible').count(),1);
});

test('compact mixed and Training rosters use one slot size and retain touch formation',async t=>{
 const page=await browser.newPage(touch(740,360));t.after(()=>page.close());
 await open(page);
 for(const [width,height] of mobileSizes){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([width,height])=>innerWidth===width&&innerHeight===height,[width,height],{polling:50});
  await page.evaluate(()=>{rui.mixed();rui.size();rui.commands();});
  const standard=await slotSizes(page);
  assert.equal(standard.length,2);assert.equal(standard[0].width,standard[1].width);
  assert.equal(standard[0].height,standard[1].height);assert.equal(standard[0].top,standard[1].top);
  assert.equal(await page.locator('.desktopFormation:visible').count(),0);
  assert.equal(await page.locator('.warbandActions .face:visible').count(),1);
  await c02Screenshot(page,'rc3-mobile-'+width+'x'+height);
  await hit(page,'#card-0 .currentForm');
  assert.equal(await page.evaluate(()=>rui.formation(0)),'spear');
  assert.deepEqual(await page.evaluate(()=>rui.commands()),[{id:0,type:'formation',key:'spear'}]);
  await page.evaluate(()=>rui.training());
  assert.deepEqual(await slotSizes(page),standard);
  await page.evaluate(()=>rui.maximum());
  const maximum=await slotSizes(page);
  assert.equal(maximum.length,4);
  assert.ok(maximum.every(slot=>slot.width===standard[0].width&&slot.height===standard[0].height&&slot.top===standard[0].top));
  t.diagnostic(JSON.stringify({width,height,standard,maximum}));
 }
});

test('compare reference desktop and RC2 touch geometry with RC3', {skip:!c02Evidence||!baseline||!rc2||!rc3},async t=>{
 const desktop=await browser.newPage({viewport:{width:1366,height:768}});t.after(()=>desktop.close());
 await open(desktop,{directory:baseline});
 for(const [width,height] of desktopSizes){
  await desktop.setViewportSize({width,height});
  await desktop.evaluate(()=>rui.mixed());
  await c02Screenshot(desktop,'v448-desktop-'+width+'x'+height);
 }
 const results=[];
 for(const [version,directory] of [['rc2',rc2],['rc3',rc3]]){
  const page=await browser.newPage(touch(740,360));t.after(()=>page.close());
  await open(page,{directory});
  for(const [width,height] of mobileSizes){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>rui.mixed());
   if(version==='rc2')await c02Screenshot(page,'rc2-mobile-'+width+'x'+height);
   await hit(page,'.loneCard .cardSelect');
   if(version==='rc2')await page.locator('#focusEnter').tap();
   else await hit(page,'#focusEnter');
   const stick=await bounds(page.locator('#focusStick')),actions=await bounds(page.locator('#focusActions'));
   const exit=await bounds(page.locator('#focusExit'));
   assert.ok(stick.right<actions.left);
   assert.ok(exit.bottom<Math.min(stick.top,actions.top));
   results.push({version,width,height,stick,actions});
   await c02Screenshot(page,version+'-focus-'+width+'x'+height);
   await hit(page,'#focusExit');
  }
  await page.close();
 }
 for(const [width,height] of mobileSizes){
  const [before,after]=results.filter(row=>row.width===width&&row.height===height);
  for(const key of ['stick','actions']){
   assert.equal(after[key].width,before[key].width);
   assert.equal(after[key].height,before[key].height);
   assert.equal(after[key].y-before[key].y,-20);
  }
  assert.equal(after.stick.x-before.stick.x,20);
  assert.equal(after.actions.x-before.actions.x,-20);
 }
 await writeFile(join(c02Evidence,'focus-positions.json'),JSON.stringify(results,null,2)+'\n');
});

test('relocated touch joystick clears a held drag on rotation and returns to RTS input',async t=>{
 const page=await browser.newPage(touch(844,390));t.after(()=>page.close());
 await open(page);
 await page.evaluate(()=>{rui.mixed();window.__VEILWARDS_DEV__.read().paused=false;});
 await hit(page,'.loneCard .cardSelect');await hit(page,'#focusEnter');
 const cdp=await page.context().newCDPSession(page);
 const stick=await bounds(page.locator('#focusStick')),x=stick.x+stick.width/2,y=stick.y+stick.height/2;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+30,y}]});
 const moved=await page.evaluate(()=>rui.focusInput());
 assert.equal(moved.profile,'touch');assert.equal(moved.stick,true);
 assert.ok(Math.hypot(moved.dx,moved.dz)>.1);
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>rui.size());
 assert.deepEqual(await page.evaluate(()=>rui.focusInput()),{stick:false,profile:'touch',dx:0,dz:0});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.setViewportSize({width:844,height:390});
 await page.evaluate(()=>rui.size());
 await hit(page,'#focusExit');
 await hit(page,'#cameraFollow');
 assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.cameraFollow().active),true);
});

async function rc4Capture(page,name){
 if(rc4Evidence)await page.screenshot({path:join(rc4Evidence,name+'.png'),scale:'css',timeout:90000});
}
async function rc4EvidenceFile(name,report){
 if(rc4Evidence)await writeFile(join(rc4Evidence,name+'.json'),JSON.stringify(report,null,2)+'\n');
}
const near=(a,b,tolerance=.02)=>assert.ok(Math.abs(a-b)<tolerance,`${a} vs ${b}`);
const last=samples=>samples.at(-1);
function checkZoom(samples,target){
 const first=samples[0].span,direction=Math.sign(target-first);
 assert.notEqual(direction,0);
 assert.notEqual(samples[1].span,target,'first rendered step eases toward the requested span');
 for(let i=1;i<samples.length;i++)assert.ok(direction*(samples[i].span-samples[i-1].span)>=0);
 for(const frame of samples)near(frame.span,frame.projection);
 near(last(samples).span,target);
}
function checkFollowing(samples,initialYaw){
 assert.ok(samples.every(frame=>frame.yaw===initialYaw));
 const frame=last(samples);
 near(frame.x,frame.hero[0]);near(frame.z,frame.hero[1]);
}

test('RC4 roster renders two slot widths plus one gap and retains every skill and cooldown',async t=>{
 if(rc4Evidence)await mkdir(rc4Evidence,{recursive:true});
 const results=[];
 const sizes=[[1366,768,false],[1200,640,false],[1199,650,false],[1120,600,false],
  [1024,480,true],[960,540,true],[844,390,true],[740,360,true],[390,844,true],[320,568,true]];
 for(const [version,directory] of [...(rc3?[['rc3',rc3]]:[]),['rc4',dist]]){
  for(const isTouch of [false,true]){
   const page=await browser.newPage(isTouch?touch(844,390):{viewport:{width:1366,height:768}});
   try{
    await open(page,{directory});
    for(const [width,height,mobile] of sizes.filter(row=>row[2]===isTouch)){
     await page.setViewportSize({width,height});
     await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height],{polling:50});
     for(const mode of ['mixed','training']){
      const heroes=await page.evaluate(mode=>{rui[mode]();return rui.rosterSkills();},mode);
      const roster=await page.locator('#bar').evaluate(el=>{
       const describe=card=>{
        const {x,right,width,height,y}=card.getBoundingClientRect();
        return {width,height,x,y,right};
       };
       return {gap:parseFloat(getComputedStyle(el).gap),width:el.clientWidth,scrollWidth:el.scrollWidth,
        cards:[...el.querySelectorAll('.warbandCard,.regimentCard,.loneCard')].map(card=>({
         ...describe(card),type:card.dataset.archetype,id:Number(card.id.slice(5)),
         buttons:[...card.querySelectorAll('.loneSkill')].map(button=>({
          ...describe(button),cooldown:button.querySelector('.loneSkillCD:not([hidden])')?.textContent,
         }))
        }))};
      });
      if(version==='rc4'){
       const [standard,...rest]=roster.cards.filter(c=>c.type!=='lone');
       for(const card of rest){
        near(card.width,standard.width);near(card.height,standard.height);near(card.y,standard.y);
       }
       for(let i=1;i<roster.cards.length;i++)near(roster.cards[i].x-roster.cards[i-1].right,roster.gap);
       assert.equal(heroes.length,mode==='training'?3:1);
       for(const {id,skills} of heroes){
        const card=roster.cards.find(c=>c.id===id);assert.ok(card);
        near(card.width,2*standard.width+roster.gap);near(card.height,standard.height);near(card.y,standard.y);
        assert.equal(card.buttons.length,skills);
        for(const [i,button] of card.buttons.entries()){
         assert.ok(button.x>=card.x&&button.right<=card.right);
         assert.ok(button.width>=44&&button.height>=44);
         assert.equal(button.cooldown,(i+1)+'s');
        }
       }
      }
      results.push({version,width,height,mobile,mode,roster});
      if((width===1366||width===844||width===1199)&&mode==='mixed'){
       await rc4Capture(page,`${version}-roster-${width}x${height}`);
      }
      if(width===1366&&mode==='training'){
       await page.locator('#bar').evaluate(el=>{el.scrollLeft=el.scrollWidth;});
       await rc4Capture(page,`${version}-roster-four-skills-desktop`);
      }
     }
    }
   }finally{await page.close();}
  }
 }
 await rc4EvidenceFile('roster-measurements',results);
});

test('RC4 touch action centers receive real input and only the right cluster moves 8 CSS px', {skip:!rc3},async()=>{
 if(rc4Evidence)await mkdir(rc4Evidence,{recursive:true});
 const results=[];
 for(const [width,height] of mobileSizes){
  for(const [version,directory] of [['rc3',rc3],['rc4',dist]]){
   const page=await browser.newPage(touch(width,height));
   try{
    await open(page,{directory});await page.evaluate(()=>rui.focusScenario());
    await hit(page,'#focusEnter');await page.evaluate(()=>rui.focusCamera(100));
    const stick=await bounds(page.locator('#focusStick')),actions=await bounds(page.locator('#focusActions'));
    const exit=await bounds(page.locator('#focusExit'));
    const attack=await hit(page,'#focusTarget'),skill=await hit(page,'#focusSkill0');
    assert.ok(stick.right<actions.left&&exit.bottom<Math.min(stick.top,actions.top));
    assert.equal(await page.evaluate(()=>rui.focusCamera()[0].attack),true);
    const recipients=await page.evaluate(()=>rui.recipients());
    assert.ok(recipients.includes('focusTarget')&&recipients.includes('focusSkill0'));
    results.push({version,width,height,stick,actions,exit,attack,skill,recipients});
    if(width===844)await rc4Capture(page,`${version}-touch-controls-844x390`);
   }finally{await page.close();}
  }
  const [before,after]=results.filter(r=>r.width===width);
  for(const key of ['stick','exit'])assert.deepEqual(after[key],before[key]);
  for(const key of ['y','width','height'])assert.equal(after.actions[key],before.actions[key]);
  near(after.actions.x,before.actions.x-8);
  for(const key of ['attack','skill']){
   near(after[key].x,before[key].x-8);near(after[key].y,before[key].y);
  }
 }
 await rc4EvidenceFile('touch-control-coordinates',results);
});

test('RC4 a trusted compact roster swipe reaches overflow skills without casting',async t=>{
 const page=await browser.newPage(touch(740,360));t.after(()=>page.close());
 await open(page);await page.evaluate(()=>{rui.training();rui.commands();});
 const bar=page.locator('#bar'),{right,y,height}=await bounds(bar);
 const cdp=await page.context().newCDPSession(page),startX=right-80,startY=y+height/2;
 const swipe=(type,x)=>cdp.send('Input.dispatchTouchEvent',{
  type,touchPoints:x===undefined?[]:[{id:1,x,y:startY}],
 });
 await swipe('touchStart',startX);
 for(const offset of [30,100,210,325,455,580])await swipe('touchMove',startX-offset);
 await swipe('touchEnd');
 await page.waitForFunction(()=>{
  const roster=document.getElementById('bar');
  return roster.scrollLeft>=roster.scrollWidth-roster.clientWidth-2;
 },null,{polling:30,timeout:3000});
 assert.deepEqual(await page.evaluate(()=>rui.commands()),[]);
 const legend=page.locator('#card-5 .loneSkill').last();
 const position=await hit(page,legend);
 assert.deepEqual(await page.evaluate(()=>rui.commands()),[{id:5,type:'skill',which:3}]);
 t.diagnostic(JSON.stringify({position,scrollLeft:await bar.evaluate(el=>el.scrollLeft)}));
});

test('RC4 desktop wheel eases between camera limits, follows movement, and restores the RTS view',async t=>{
 if(rc4Evidence)await mkdir(rc4Evidence,{recursive:true});
 const page=await browser.newPage({viewport:{width:1100,height:660}});t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.focusScenario());
 await hit(page,'#cameraOut',{tap:false});
 const read=()=>page.evaluate(()=>rui.focusCamera()[0]);
 const rts=await read();
 await hit(page,'#focusEnter',{tap:false});await page.evaluate(()=>rui.focusCamera(100));
 const initial=await read();
 await page.mouse.move(550,320);await page.mouse.wheel(0,-260);
 await page.waitForFunction(()=>rui.focusCamera()[0].target===7.3,null,{polling:25});
 const inSamples=await page.evaluate(()=>rui.focusCamera(100));
 checkZoom(inSamples,7.3);checkFollowing(inSamples,rts.yaw);
 for(let i=0;i<5;i++)await page.mouse.wheel(0,260);
 await page.waitForFunction(()=>rui.focusCamera()[0].target===27,null,{polling:25});
 const outSamples=await page.evaluate(()=>rui.focusCamera(100));
 checkZoom(outSamples,27);checkFollowing(outSamples,rts.yaw);
 await page.keyboard.down('d');
 const moved=await page.evaluate(()=>rui.focusCamera(20,true));
 await page.keyboard.up('d');
 assert.ok(Math.hypot(last(moved).hero[0]-initial.hero[0],last(moved).hero[1]-initial.hero[1])>.1);
 const followed=await page.evaluate(()=>rui.focusCamera(100));checkFollowing(followed,rts.yaw);
 const enemy=await page.evaluate(()=>rui.focusEnemy());await page.mouse.click(enemy.x,enemy.y);
 await page.evaluate(()=>rui.focusCamera(1,true));
 assert.equal((await read()).actions,1);
 await hit(page,'#focusExit',{tap:false});
 const restored=await page.evaluate(()=>rui.focusCamera(120));
 checkZoom(restored,rts.span);near(last(restored).x,rts.x);near(last(restored).z,rts.z);
 await rc4EvidenceFile('desktop-wheel-camera',{rts,initial,inSamples,outSamples,moved,followed,restored,enemy});
});

test('RC4 pinch changes only zoom and preserves a separate joystick stream and a genuine target tap',async t=>{
 if(rc4Evidence)await mkdir(rc4Evidence,{recursive:true});
 const page=await browser.newPage(touch(844,390));t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.focusScenario());
 await hit(page,'#cameraIn');
 const read=()=>page.evaluate(()=>rui.focusCamera()[0]);
 const rts=await read();
 await hit(page,'#focusEnter');await page.evaluate(()=>rui.focusCamera(100));
 const initial=await read();
 const enemy=await page.evaluate(()=>rui.focusEnemy());
 const cdp=await page.context().newCDPSession(page);
 const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 const point=(id,x,y)=>({id,x,y});
 const first=point(1,enemy.x,enemy.y),second=point(2,enemy.x-35,enemy.y);
 await send('touchStart',[first,second]);
 await send('touchMove',[point(1,first.x+50,first.y+28),point(2,second.x-50,second.y-25)]);
 await send('touchEnd',[]);
 const inSamples=await page.evaluate(()=>rui.focusCamera(100));
 checkZoom(inSamples,7.3);checkFollowing(inSamples,rts.yaw);
 assert.equal(last(inSamples).lock,null,'starting a pinch over an enemy does not select it');
 const follow=await page.evaluate(()=>rui.focusEnemy());
 await send('touchStart',[point(3,follow.x,follow.y)]);
 await send('touchMove',[point(3,follow.x+65,follow.y+20)]);await send('touchEnd',[]);
 const oneFinger=await read();
 near(oneFinger.span,7.3);near(oneFinger.x,initial.x);near(oneFinger.z,initial.z);
 assert.equal(oneFinger.lock,null);
 await page.touchscreen.tap(follow.x,follow.y);
 assert.equal((await read()).manual,follow.id);
 const stick=await bounds(page.locator('#focusStick'));
 const x=stick.x+stick.width/2,y=stick.y+stick.height/2;
 const thumb=point(4,x+25,y),far1=point(5,270,130),far2=point(6,565,160);
 await send('touchStart',[point(4,x,y)]);await send('touchMove',[thumb]);
 assert.deepEqual(await page.evaluate(points=>points.map(({x,y})=>document.elementFromPoint(x,y)?.id),[far1,far2]),['scene','scene']);
 await send('touchStart',[thumb,far1,far2]);
 const touching=await page.evaluate(()=>rui.focusTouches());
 assert.equal(touching.length,2,JSON.stringify(touching));
 await send('touchMove',[thumb,point(5,414,140),point(6,435,147)]);
 await page.waitForFunction(()=>rui.focusCamera()[0].target===27,null,{polling:25,timeout:3000}).catch(async error=>{
  throw new Error(JSON.stringify({before:touching,after:await page.evaluate(()=>rui.focusTouches()),
   camera:await read()}),{cause:error});
 });
 const during=await page.evaluate(()=>rui.focusInput());
 assert.ok(during.stick&&Math.hypot(during.dx,during.dz)>.1);
 const outSamples=await page.evaluate(()=>rui.focusCamera(100));
 checkZoom(outSamples,27);checkFollowing(outSamples,rts.yaw);
 assert.equal(last(outSamples).manual,follow.id);
 const moved=await page.evaluate(()=>rui.focusCamera(20,true));
 assert.ok(Math.hypot(last(moved).hero[0]-initial.hero[0],last(moved).hero[1]-initial.hero[1])>.1);
 await send('touchEnd',[]);assert.equal((await page.evaluate(()=>rui.focusInput())).stick,false);
 const followed=await page.evaluate(()=>rui.focusCamera(100));checkFollowing(followed,rts.yaw);
 await hit(page,'#focusExit');
 const restored=await page.evaluate(()=>rui.focusCamera(120));
 checkZoom(restored,rts.span);near(last(restored).x,rts.x);near(last(restored).z,rts.z);
 await rc4EvidenceFile('mobile-pinch-camera',{rts,initial,inSamples,oneFinger,enemy,follow,during,outSamples,moved,followed,restored});
});

async function writeC04(name,data){
 if(!c04Evidence)return;
 await mkdir(c04Evidence,{recursive:true});
 await writeFile(join(c04Evidence,name+'.json'),JSON.stringify(data,null,2)+'\n');
}

test('C04 desktop body click honors the farther enemy and ground click keeps directional acquisition',async()=>{
 const results=[];
 for(const [version,directory] of [...(rc4?[['rc4',rc4]]:[]),['rc6',dist]]){
  const page=await browser.newPage({viewport:{width:1100,height:660}});
  try{
   await open(page,{directory});await page.evaluate(()=>rui.c04Fixture());
   await hit(page,'#focusEnter',{tap:false});await page.evaluate(()=>rui.focusCamera(100));
   const {body,ground}=await page.evaluate(()=>rui.c04Target());
   assert.equal(body.hit,2);assert.equal(ground.hit,null);assert.ok(body.inCone&&ground.inCone);
   await page.mouse.move(body.x,body.y);
   await page.evaluate(()=>rui.focusCamera(3,true));
   assert.deepEqual((await page.evaluate(()=>rui.c04Snapshot())).hp,[[1,1000],[2,1000]]);
   await page.mouse.click(body.x,body.y);
   await page.evaluate(()=>rui.focusCamera(1,true));
   const direct=await page.evaluate(()=>rui.c04Snapshot());
   const damaged=version==='rc4'?1:2;
   assert.equal(direct.hp.find(([id])=>id!==damaged)[1],1000);
   assert.ok(direct.hp.find(([id])=>id===damaged)[1]<1000);
   const selected=direct.trace.events.find(e=>e.event==='attack-initiated');
   assert.equal(selected.targetId,damaged);
   const acquisition=direct.trace.events.find(e=>e.event==='basic-target-acquired'&&e.targetId===damaged);
   assert.equal(acquisition.reason,version==='rc4'?'direction':'explicit');
   if(version==='rc6')assert.equal(acquisition.manualTargetId,2);
   await page.evaluate(()=>{
    rui.focusCamera(25,true);
    __VEILWARDS_DEV__.read().squads[0].attack=0;
   });
   await page.mouse.click(ground.x,ground.y);
   await page.evaluate(()=>rui.focusCamera(1,true));
   const directional=await page.evaluate(()=>rui.c04Snapshot());
   assert.equal(directional.trace.events.filter(e=>e.event==='attack-initiated').at(-1).targetId,1);
   assert.equal(directional.trace.events.filter(e=>e.event==='basic-target-acquired').at(-1).reason,'direction');
   results.push({version,body,ground,direct,directional});
  }finally{await page.close();}
 }
 await writeC04('desktop-targeting-before-after',results);
});

test('C04 camera restores stationary pose, live Follow pose and a pending RTS destination',async()=>{
 const results=[];
 for(const [version,directory] of [...(rc4?[['rc4',rc4]]:[]),['rc6',dist]]){
  for(const condition of ['stationary','follow','restoring']){
   const page=await browser.newPage({viewport:{width:1100,height:660}});
   try{
    await open(page,{directory});await page.evaluate(()=>rui.focusScenario());
    const read=()=>page.evaluate(()=>({...rui.focusCamera()[0],...rui.c04Camera()}));
    await hit(page,'#cameraOut',{tap:false});
    const preFollow=await read();
    if(condition!=='stationary'){
     await hit(page,'#cameraFollow',{tap:false});
     await page.evaluate(()=>rui.focusCamera(120));
     if(condition==='restoring'){
      await hit(page,'#cameraFollow',{tap:false});await page.evaluate(()=>rui.focusCamera(5));
     }
    }
    const live=await read();
    assert.equal(live.follow,condition==='follow');
    assert.equal(!!live.restore,condition==='restoring');
    await hit(page,'#focusEnter',{tap:false});
    const entry=await page.evaluate(()=>rui.focusCamera(120));
    await page.mouse.move(550,320);await page.mouse.wheel(0,260);
    await page.waitForFunction(()=>rui.focusCamera()[0].target>9.2,null,{polling:25});
    const zoom=await page.evaluate(()=>rui.focusCamera(120));
    checkZoom(zoom,last(zoom).target);checkFollowing(zoom,live.yaw);
    await hit(page,'#focusExit',{tap:false});
    const restored=await page.evaluate(()=>rui.focusCamera(150)),final=await read();
    const expected=condition==='restoring'?live.restore:condition==='follow'&&version==='rc4'?preFollow:live;
    for(const key of ['x','z','span','yaw'])assert.equal(final[key],expected[key],condition+' '+key);
    assert.equal(final.follow,false);
    assert.equal(final.restore,null);
    if(condition==='follow'){
     assert.notEqual(live.span,preFollow.span);
     assert.deepEqual(final.world,version==='rc4'?preFollow.world:live.world);
    }
    results.push({version,condition,preFollow,live,entry,zoom,restored,final});
   }finally{await page.close();}
  }
 }
 await writeC04('camera-restoration-matrix',results);
});

test('C05 six first post-rotation exit taps deactivate Focus exactly once and restore RTS',async t=>{
 const attempts=[];
 for(let trial=1;trial<=6;trial++){
  const page=await browser.newPage(touch(844,390));
  try{
   await open(page);await page.evaluate(()=>rui.focusScenario());await hit(page,'#focusEnter');
   await page.evaluate(()=>{
    window.exitEvents=[];
    for(const type of ['pointerdown','pointerup','pointercancel','touchend','click']){
     document.addEventListener(type,e=>{
      if(e.target.closest?.('#focusExit'))exitEvents.push({type,trusted:e.isTrusted});
     },true);
    }
   });
   const cdp=await page.context().newCDPSession(page);
   const box=await bounds(page.locator('#focusStick')),x=box.x+box.width/2,y=box.y+box.height/2;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+30,y}]});
   assert.equal((await page.evaluate(()=>rui.focusInput())).stick,true);
   await page.setViewportSize({width:390,height:844});await page.evaluate(()=>rui.size());
   const cleared=await page.evaluate(()=>rui.focusInput());
   assert.deepEqual(cleared,{stick:false,profile:'touch',dx:0,dz:0});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.setViewportSize({width:844,height:390});await page.evaluate(()=>rui.size());
   const position=await hit(page,'#focusExit');
   const result=await page.evaluate(()=>({
    exited:!rui.focusInput().profile,events:window.exitEvents,
    activationCount:rui.orientationState().exitCalls,
    rtsAvailable:!document.querySelector('#hudLayout').inert&&
     !document.querySelector('#stage').classList.contains('hero-focus-active')
   }));
   const attempt={trial,position,cleared,...result};
   attempts.push(attempt);
   t.diagnostic(JSON.stringify(attempt));
   if(result.exited&&result.rtsAvailable){
    await hit(page,'#cameraFollow');
    attempt.rtsCommand=await page.evaluate(()=>window.__VEILWARDS_DEV__.cameraFollow().active);
   }
  }finally{await page.close();}
 }
 if(c05Evidence){
  await mkdir(c05Evidence,{recursive:true});
  await writeFile(join(c05Evidence,'post-rotation-exit-taps.json'),JSON.stringify(attempts,null,2)+'\n');
 }
 assert.ok(attempts.every(trial=>trial.exited&&trial.rtsAvailable&&trial.rtsCommand&&trial.activationCount===1),
  JSON.stringify(attempts));
});

const touchPoint=async(page,selector,id)=>{
 const {x,y,width,height}=await bounds(page.locator(selector));
 return {x:Math.round(x+width/2),y:Math.round(y+height/2),id};
};
async function touchStream(page){
 const cdp=await page.context().newCDPSession(page);
 return (type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
}
async function turnViewport(page,width,height){
 await page.setViewportSize({width,height});
 await page.evaluate(()=>rui.size());
}
async function saveOrientationEvidence(name,result){
 if(!c05Evidence)return;
 await mkdir(c05Evidence,{recursive:true});
 await writeFile(join(c05Evidence,name+'.json'),JSON.stringify(result,null,2)+'\n');
}

for(const mode of ['success','rejected','unsupported']){
 test('C05 orientation fullscreen with '+mode+' native API',async t=>{
  const page=await browser.newPage(touch(740,360));t.after(()=>page.close());
  await page.addInitScript(mode=>{
   const events=[],orientation=new EventTarget();
   orientation.type='landscape-primary';orientation.angle=90;
   window.orientationFixture={events,rotate(type,angle){
    Object.assign(orientation,{type,angle});orientation.dispatchEvent(new Event('change'));
   }};
   if(mode!=='unsupported'){
    orientation.lock=async type=>{
     events.push(type);
     if(mode==='rejected')throw new DOMException('Fixture denial','NotSupportedError');
    };
    orientation.unlock=()=>events.push('unlock');
   }
   Object.defineProperty(screen,'orientation',{value:mode==='unsupported'?undefined:orientation});
  },mode);
  await open(page);
  assert.equal(await page.locator('#rotateDevice').isVisible(),false);
  assert.deepEqual(await page.evaluate(()=>orientationFixture.events),[]);
  await hit(page,'#mainMenu [data-fullscreen]');
  await page.waitForFunction(()=>document.fullscreenElement?.id==='gameRoot',null,{polling:50});
  if(mode!=='unsupported')
   await page.waitForFunction(()=>orientationFixture.events.length===1,null,{polling:50});
  if(mode==='success'){
   await page.evaluate(()=>rui.focusScenario());
   await hit(page,'#focusEnter');
   const send=await touchStream(page),stick=await touchPoint(page,'#focusStick',1);
   await send('touchStart',stick);await send('touchMove',{...stick,x:stick.x+30});
   const before=await page.evaluate(()=>rui.orientationState());
   assert.ok(Math.hypot(before.dx,before.dz)>.1);
   assert.deepEqual(await page.evaluate(()=>[innerWidth,innerHeight]),[740,360]);
   await page.evaluate(()=>orientationFixture.rotate('landscape-secondary',270));
   const after=await page.evaluate(()=>rui.orientationState());
   assert.equal(after.profile,'touch');assert.equal(after.dx,0);assert.equal(after.dz,0);
   assert.deepEqual(after.camera,before.camera);assert.equal(after.selected,before.selected);
   assert.deepEqual(await page.evaluate(()=>[innerWidth,innerHeight]),[740,360]);
   assert.equal(after.overlay,false);
   await send('touchEnd');
   await hit(page,'#focusExit');
   await saveOrientationEvidence('same-size-180',{before,after});
  }else{
   await turnViewport(page,360,740);
   assert.equal(await page.locator('#rotateDevice').isVisible(),true);
   await turnViewport(page,740,360);
   assert.equal(await page.locator('#rotateDevice').isVisible(),false);
  }
  await page.evaluate(()=>document.exitFullscreen());
  if(mode==='success')
   await page.waitForFunction(()=>orientationFixture.events.includes('unlock'),null,{polling:50});
  const requests=await page.evaluate(()=>orientationFixture.events);
  assert.deepEqual(requests,mode==='success'?['landscape','unlock']:mode==='rejected'?['landscape']:[]);
  t.diagnostic(JSON.stringify({mode,requests}));
 });
}

test('C05 desktop can resize to a tall narrow window without the overlay',async t=>{
 const page=await browser.newPage({viewport:{width:1366,height:768}});t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.focusScenario());
 await turnViewport(page,390,844);
 assert.equal(await page.locator('#rotateDevice').isVisible(),false);
 await hit(page,'#cameraFollow',{tap:false});
 assert.equal(await page.evaluate(()=>window.__VEILWARDS_DEV__.cameraFollow().active),true);
});

test('C05 mobile device portrait blocks a fixed landscape iframe',async t=>{
 const page=await browser.newPage(touch(844,390));t.after(()=>page.close());
 const frame=await open(page,{nested:true});
 await frame.evaluate(()=>{
  screen.orientation.dispatchEvent(new Event('change'));
  window.rotateEmbedded=type=>{
   Object.defineProperty(screen.orientation,'type',{value:type,configurable:true});
   screen.orientation.dispatchEvent(new Event('change'));
  };
 });
 assert.equal(await frame.locator('#rotateDevice').isVisible(),false);
 await frame.evaluate(()=>rotateEmbedded('portrait-primary'));
 assert.equal(await frame.locator('#rotateDevice').isVisible(),true);
 assert.deepEqual(await frame.evaluate(()=>[innerWidth,innerHeight]),[960,540]);
 await frame.evaluate(()=>rotateEmbedded('landscape-secondary'));
 assert.equal(await frame.locator('#rotateDevice').isVisible(),false);
});

test('C05 portrait cancels held attack, skill preview and camera input while Solo advances',async t=>{
 const page=await browser.newPage(touch(844,390));t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.focusScenario());
 await hit(page,'#focusEnter');
 const enemy=await page.evaluate(()=>rui.focusEnemy());
 await page.touchscreen.tap(enemy.x,enemy.y);
 await hit(page,'#focusTarget');
 await page.evaluate(()=>rui.frameStep());
 const send=await touchStream(page),stick=await touchPoint(page,'#focusStick',1);
 const attack=await touchPoint(page,'#focusTarget',2);
 await send('touchStart',stick);await send('touchMove',{...stick,x:stick.x+24});
 await send('touchStart',{...stick,x:stick.x+24},attack);
 await page.waitForFunction(()=>{rui.tickFocus();return rui.orientationState().attackHeld;},null,{polling:30,timeout:3000});
 const before=await page.evaluate(()=>rui.orientationState());
 assert.ok(before.commitment>0);
 await turnViewport(page,390,844);
 const portrait=await page.evaluate(()=>rui.orientationState());
 assert.equal(portrait.overlay,true);assert.equal(portrait.attackHeld,false);assert.equal(portrait.attack,false);
 assert.equal(portrait.dx,0);assert.equal(portrait.dz,0);
 assert.equal(portrait.commitment,before.commitment);assert.equal(portrait.actions,before.actions);
 assert.equal(portrait.selected,before.selected);assert.equal(portrait.profile,'touch');
 assert.equal(portrait.target,before.target);assert.equal(portrait.manualTarget,before.manualTarget);
 await send('touchEnd');
 await page.keyboard.press('Space');
 await page.evaluate(()=>rui.frameStep(3));
 const advanced=await page.evaluate(()=>rui.orientationState());
 assert.equal(advanced.paused,false);assert.ok(advanced.time>portrait.time);
 assert.ok(advanced.commitment<portrait.commitment&&advanced.commitment>0);
 assert.equal(advanced.actions,before.actions);
 if(c05Evidence){
  await mkdir(c05Evidence,{recursive:true});
  await page.screenshot({path:join(c05Evidence,'portrait-overlay-390x844.png'),scale:'css'});
 }
 await turnViewport(page,844,390);
 const skill=await touchPoint(page,'#focusSkill0',3);
 await send('touchStart',skill);
 assert.equal((await page.evaluate(()=>rui.orientationState())).skillAiming,true);
 await turnViewport(page,390,844);await send('touchEnd');
 const cleared=await page.evaluate(()=>rui.orientationState());
 assert.equal(cleared.skill,false);assert.equal(cleared.skillAiming,false);
 assert.equal(await page.locator('#focusCancel').isVisible(),false);
 await turnViewport(page,844,390);
 await hit(page,'#focusExit');
 const ground={x:366,y:160,id:4};
 await send('touchStart',ground);
 assert.equal((await page.evaluate(()=>rui.orientationState())).cameraPointers,1);
 await turnViewport(page,390,844);await send('touchEnd');
 assert.equal((await page.evaluate(()=>rui.orientationState())).cameraPointers,0);
 await turnViewport(page,844,390);
 assert.deepEqual(await page.evaluate(()=>rui.commands()),[]);
 await saveOrientationEvidence('solo-input-and-simulation',{before,portrait,advanced,cleared});
});

test('C05 cancelled exit touches and drags do not exit; ordinary tap exits once',async t=>{
 const page=await browser.newPage(touch(740,360));t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.focusScenario());await hit(page,'#focusEnter');
 const send=await touchStream(page),exit=await touchPoint(page,'#focusExit',1);
 await send('touchStart',exit);await send('touchCancel');
 await send('touchStart',exit);await send('touchMove',{...exit,x:exit.x-48});
 await send('touchMove',exit);await send('touchEnd');
 await send('touchStart',{...exit,x:exit.x-48});await send('touchMove',exit);await send('touchEnd');
 assert.equal((await page.evaluate(()=>rui.orientationState())).exitCalls,0);
 await hit(page,'#focusExit');
 await page.locator('#focusExit').evaluate(button=>button.dispatchEvent(new PointerEvent('click',{
  bubbles:true,pointerType:'touch',detail:1
 })));
 const after=await page.evaluate(()=>rui.orientationState());
 assert.equal(after.exitCalls,1);assert.equal(after.profile,undefined);
});

test('C05 rotating Guest clears Host-authoritative hold and leaves the room and simulation active',async t=>{
 const context=await browser.newContext(touch(844,390));t.after(()=>context.close());
 const host=await context.newPage(),guest=await context.newPage();
 await host.setViewportSize({width:1180,height:820});
 await Promise.all([open(host,{online:true}),open(guest,{online:true})]);
 await host.evaluate(()=>rui.host());
 await guest.evaluate(code=>rui.guest(code),await host.evaluate(()=>rui.read().room));
 await guest.waitForFunction(()=>rui.read().role==='guest',null,{polling:50});
 await host.evaluate(()=>{rui.mixed([0,1]);window.__VEILWARDS_DEV__.read().paused=false;rui.publish();});
 await guest.waitForFunction(()=>rui.read().phase==='combat',null,{polling:50});
 await guest.evaluate(()=>{document.querySelector('#lobby').hidden=true;rui.size();});
 await hit(guest,'.loneCard .cardSelect');await hit(guest,'#focusEnter');
 await host.waitForFunction(()=>rui.orientationState(1).profile==='touch',null,{polling:30});
 const send=await touchStream(guest),stick=await touchPoint(guest,'#focusStick',1);
 const attack=await touchPoint(guest,'#focusTarget',2);
 await send('touchStart',stick);await send('touchMove',{...stick,x:stick.x+24});
 await guest.evaluate(()=>rui.frameStep());
 await send('touchStart',{...stick,x:stick.x+24},attack);
 await guest.waitForFunction(()=>{rui.tickFocus();return rui.orientationState().attackHeld;},null,{polling:30,timeout:3000});
 await host.waitForFunction(()=>rui.orientationState(1).attackHeld,null,{polling:30,timeout:3000});
 const before=await host.evaluate(()=>rui.orientationState(1));
 assert.ok(Math.hypot(before.dx,before.dz)>.1);
 await turnViewport(guest,390,844);
 await host.waitForFunction(()=>{
  const s=rui.orientationState(1);return s.profile==='touch'&&s.dx===0&&s.dz===0&&!s.attackHeld;
 },null,{polling:30,timeout:3000});
 const neutral=await host.evaluate(()=>rui.orientationState(1));
 await host.evaluate(()=>rui.frameStep(2));
 const advanced=await host.evaluate(()=>rui.orientationState(1));
 assert.ok(advanced.time>neutral.time);assert.equal(advanced.paused,false);
 assert.equal(advanced.room,before.room);assert.equal(advanced.role,'host');
 assert.equal((await guest.evaluate(()=>rui.orientationState())).room,before.room);
 await send('touchEnd');await turnViewport(guest,844,390);
 await hit(guest,'#focusExit');
 await host.waitForFunction(()=>!rui.orientationState(1).profile,null,{polling:30});
 await saveOrientationEvidence('guest-authority',{before,neutral,advanced});
});
