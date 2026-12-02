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
const probe=`
 const commands=[], recipients=[], originalAction=action;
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
 const soloName=directory===baseline?'Veilwards_v4.48_Solo.html':directory===rc2?'Veilwards_v4.49-rc2_Solo.html':buildName;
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
test('portrait Training selection stays separate from expanded and collapsed tools',async t=>{
 const page=await browser.newPage(touch(390,844));t.after(()=>page.close());
 await open(page);await page.evaluate(()=>rui.training());
 const card=page.locator('#bar .warbandCard:visible').first().locator('.cardSelect');
 await hit(page,card);
 const before=await page.evaluate(()=>window.__VEILWARDS_DEV__.selection());
 await hit(page,'#trainingCollapse');
 await hit(page,card);
 assert.deepEqual(await page.evaluate(()=>window.__VEILWARDS_DEV__.selection()),before);
 const recipients=await page.evaluate(()=>rui.recipients());
 assert.deepEqual(recipients.slice(-3),['cardSelect','trainingCollapse','cardSelect']);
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
  await hit(page,'#card-3 .cardSelect');
  assert.equal((await read()).focus,3);
  await summary.tap({position:{x:14,y:16}});
  assert.equal(await panel.evaluate(el=>el.open),true);
  await hit(page,'#trainingCollapse');
 }
 await captureLab(page,'rc3-'+label+'-open-after');
 await hit(page,'#card-0 .face');
 assert.deepEqual((await read()).commands,[{id:0,type:'skill',which:0}]);
 const touchSession=await page.context().newCDPSession(page);
 const finger=(type,x,y)=>touchSession.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const bar=await page.locator('#bar').boundingBox(),y=bar.y+16;
 await finger('touchStart',bar.x+530,y);
 for(const x of [485,435,380,310,250])await finger('touchMove',bar.x+x,y);
 await finger('touchEnd');
 await page.waitForFunction(()=>document.getElementById('bar').scrollLeft>0,null,{polling:50});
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

test('compare reference desktop and RC2 touch geometry with RC3', {skip:!c02Evidence||!baseline||!rc2},async t=>{
 const desktop=await browser.newPage({viewport:{width:1366,height:768}});t.after(()=>desktop.close());
 await open(desktop,{directory:baseline});
 for(const [width,height] of desktopSizes){
  await desktop.setViewportSize({width,height});
  await desktop.evaluate(()=>rui.mixed());
  await c02Screenshot(desktop,'v448-desktop-'+width+'x'+height);
 }
 const results=[];
 for(const [version,directory] of [['rc2',rc2],['rc3',dist]]){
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
