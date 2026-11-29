import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
import {after,before,test} from 'node:test';
import {buildName,chromium,launchOptions} from './silhouette-fixture.mjs';

const require=createRequire(import.meta.url);
const three=process.env.THREE_BUILD_DIR||dirname(require.resolve('three'));
const previous=process.env.REL02C_PREVIOUS_DIST;
const readBuild=name=>readFile(previous?join(previous,name):new URL('../dist/'+name,import.meta.url),'utf8');
const [solo,online,engine]=await Promise.all([buildName,'index.html','game3d.mjs'].map(readBuild));
const origin='http://local-mutation.veilwards.test';
const end='scheduleFrame();\n})();';
let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());

function instrument(source){
 assert.ok(source.includes(end));
 return source.replace(end,`
 window.probe={
  start(role){
   const owners=role==='solo'?[0]:[0,1];
   startDraft(owners,benchmarkDraftRandom());
   for(const owner of owners)if(!draftPick(owner,'regiment'))throw Error('draft failed');
   replaceViewerSelection([0,1],0);
   for(const s of state.squads.slice(0,2))s.route=[{x:3,z:3}];
   window.snapshots=[];window.commands=[];
   if(role==='solo')return;
   net.mode=role;net.slot=0;net.members=[{slot:0,peerId:'host'},{slot:1,peerId:'guest'}];net.channel={leave(){}};
   if(role==='host')net.peers.set('guest',1);
   net.hostPeer=role==='guest'?'host':null;
   net.actions={state:{send(packet){snapshots.push(packet.squads.slice(0,2).map(row=>row.at(-1).length));}},
    cmd:{send(command){commands.push(command);}},bye:{send(){}}};
  },
  output(){
   return {...window.__VEILWARDS_DEV__.runtimeFailure(),routes:state.squads.slice(0,2).map(u=>u.route.length),
    time:state.time,phase:state.phase,queue:queueSize(),dialog:$('frameFailureDialog').open,
    ready:state.ready[0],count:window.orderCalls||0,snapshots:[...snapshots],commands:[...commands]};
  },
  injectGroup({throwOn=2,earlyPublication=false}={}){
   const original=applyAction;window.orderCalls=0;
   applyAction=function(...args){
    const count=++window.orderCalls;
    if(count===throwOn&&throwOn===2)throw Error('group order failed between squads');
    const result=original(...args);
    if(count===1&&earlyPublication){
     sendSnapshot();sendTargetedSnapshot('guest');
    }
    if(count===throwOn)throw Error('nested squad operation failed after mutation');
    return result;
   };
   window.removeFault=()=>{applyAction=original;};
  },
  beginOnline(){
   state.phase='lobby';lobbyButtons();$('beginOnline').click();return probe.output();
  },
  failLabSetup(){
   reset();
   const original=trainingSpawnAt;
   trainingSpawnAt=(...args)=>{original(...args);throw Error('Lab setup failed after deployment');};
   const benchmark=window.__VEILWARDS_DEV__.benchmark;
   benchmark.start({scenario:'training-50-idle'});
   return {...probe.output(),lab:benchmark.status().phase,units:state.squads.length};
  },
  injectGuest(){
   const original=predictGuestOrder;
   predictGuestOrder=(...args)=>{original(...args);throw Error('guest prediction failed after mutation');};
  },
  injectShop(){
   enterShop();renderFlow();
   const original=processShop;
   processShop=(...args)=>{original(...args);throw Error('shop failed after ready');};
  },
  injectTraining(){
   startTrainingGround();$('trainingPlace').click();$('trainingFaction').value='enemy';
   const original=trainingSpawnAt;
   trainingSpawnAt=(...args)=>{original(...args);throw Error('placement failed after spawn');};
  },
  point(){
   const rect=canvas.getBoundingClientRect();
   for(let x=30;x<rect.width-20;x+=25)for(let y=70;y<rect.height-45;y+=20){
    const tile=pickTile({x,y}),px=rect.left+x,py=rect.top+y;
    if(tile&&!blocked(tile.x,tile.z)&&document.elementFromPoint(px,py)===canvas)return {x:px,y:py};
   }
   throw Error('no exposed battlefield tile');
  },
  invalid(){return action(0,{type:'move',x:-1,z:-1});},
  partialMove(){
   const [first,second]=state.squads;
   second.x=2;second.z=2;obstacles.delete('2,2');
   for(let z=1;z<=3;z++)for(let x=1;x<=3;x++)if(x!==2||z!==2)obstacles.add(x+','+z);
   if(!recruit(0,'hero','vanguard',{position:{x:4,z:4}}))throw Error('reserve squad failed');
   state.squads.at(-1).route=[{x:2,z:2}];
   replaceViewerSelection([first.id,second.id],first.id);
   const destination=[{x:6,z:5},{x:7,z:7},{x:6,z:7}].find(p=>!blocked(p.x,p.z)&&pf(first,p).length);
   if(!destination)throw Error('missing reachable destination');
   const applied=issueArmedBattlefieldOrder({type:'move',...destination});
   return {applied,first:first.route.at(-1),second:second.route};
  },
  advance(){if(queueSize())tick(300);},
  send(){sendSnapshot();}
 };
 `+end);
}

async function open(t,role,{touch=false,large=false}={}){
 const context=await browser.newContext({viewport:large?{width:960,height:540}:{width:480,height:270},hasTouch:touch});
 t.after(()=>context.close());
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop();
  await route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(join(three,name))});
 });
 await page.route(origin+'/',route=>route.fulfill({contentType:'text/html',body:role==='solo'?instrument(solo):online}));
 if(role!=='solo')await page.route(origin+'/game3d.mjs',route=>route.fulfill({contentType:'text/javascript',body:instrument(engine)}));
 await page.addInitScript(()=>{
  let time=0;
  const callbacks=[];
  performance.now=()=>time;
  requestAnimationFrame=fn=>callbacks.push(fn);
  window.queueSize=()=>callbacks.length;
  window.tick=(ms=20)=>{if(callbacks.length!==1)throw Error('Unexpected animation queue');time+=ms;callbacks.shift()(time);};
 });
 await page.goto(origin);
 await page.waitForFunction(()=>!!window.probe,null,{polling:50,timeout:15000});
 await page.evaluate(role=>probe.start(role),role);
 return {page,errors};
}

for(const role of ['host','solo']){
 test('V08 '+role+' real H key stops a partially applied group order',async t=>{
  const {page,errors}=await open(t,role);
  await page.evaluate(()=>{probe.send();probe.injectGroup();});
  await page.keyboard.press('h');
  const interrupted=await page.evaluate(()=>probe.output());
  await page.evaluate(()=>{window.removeFault();probe.advance();probe.send();});
  const later=await page.evaluate(()=>probe.output());
  t.diagnostic(JSON.stringify({interrupted,later,errors}));
  assert.deepEqual(interrupted.routes,[0,1]);
  assert.equal(interrupted.count,2);
  if(previous){
   assert.equal(interrupted.fatal,null);
   assert.ok(later.time>interrupted.time);
   if(role==='host')assert.deepEqual(later.snapshots,[[1,1],[0,1]]);
   assert.deepEqual(errors,['group order failed between squads']);
   return;
  }
  assert.equal(interrupted.fatal,'authoritative-failure');
  assert.equal(interrupted.last.phase,'local-group-order');
  assert.equal(interrupted.dialog,true);
  assert.equal(later.time,interrupted.time);
  assert.equal(later.queue,0);
  assert.deepEqual(later.snapshots,role==='host'?[[1,1]]:[]);
  await page.keyboard.press('h');
  assert.deepEqual(await page.evaluate(()=>probe.output().routes),[0,1]);
  await page.getByRole('button',{name:'Return to menu'}).click();
  assert.equal(await page.evaluate(()=>probe.output().phase),'menu');
  await page.evaluate(()=>{probe.start('solo');tick();});
  await page.keyboard.press('h');
  const restarted=await page.evaluate(()=>probe.output());
  assert.equal(restarted.fatal,null);
  assert.deepEqual(restarted.routes,[0,0]);
  assert.equal(restarted.queue,1);
  assert.deepEqual(errors,[]);
 });
}

test('V08 nested squad failure unwinds the group and fences immediate snapshot publication',async t=>{
 const {page,errors}=await open(t,'host');
 await page.evaluate(()=>{probe.send();probe.injectGroup({throwOn:1,earlyPublication:true});});
 await page.keyboard.press('h');
 const state=await page.evaluate(()=>{probe.advance();return probe.output();});
 assert.equal(state.count,1);
 assert.equal(state.fatal,'authoritative-failure');
 assert.equal(state.last.phase,'local-group-order');
 assert.equal(state.last.message,'nested squad operation failed after mutation');
 assert.deepEqual(state.routes,[0,1]);
 assert.deepEqual(state.snapshots,[[1,1]]);
 assert.deepEqual(errors,[]);
});

for(const touch of [false,true]){
 test('V08 '+(touch?'touch':'mouse')+' Training placement failure contains the completed spawn',async t=>{
  const {page,errors}=await open(t,'solo',{touch,large:true});
  const {x,y}=await page.evaluate(()=>{probe.injectTraining();return probe.point();});
  if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  const state=await page.evaluate(()=>({...probe.output(),enemies:window.__VEILWARDS_DEV__.read().enemies.length}));
  assert.equal(state.enemies,1);
  assert.equal(state.fatal,'authoritative-failure');
  assert.equal(state.last.phase,'local-battlefield-pointer');
  assert.deepEqual(errors,[]);
 });
}

test('V08 non-combat shop mutation failure stops the local host',async t=>{
 const {page,errors}=await open(t,'host');
 await page.evaluate(()=>probe.injectShop());
 await page.getByRole('button',{name:'Ready',exact:true}).click();
 const state=await page.evaluate(()=>{probe.advance();probe.send();return probe.output();});
 assert.equal(state.ready,true);
 assert.equal(state.fatal,'authoritative-failure');
 assert.equal(state.last.phase,'local-player-action');
 assert.deepEqual(state.snapshots,[]);
 assert.deepEqual(errors,[]);
});

test('V08 healthy partial acceptance and normal validation rejection stay nonfatal',async t=>{
 const {page,errors}=await open(t,'solo');
 assert.equal(await page.evaluate(()=>probe.invalid()),false);
 const result=await page.evaluate(()=>probe.partialMove());
 assert.equal(result.applied,true);
 assert.notDeepEqual(result.first,{x:3,z:3});
 assert.deepEqual(result.second,[{x:3,z:3}]);
 const state=await page.evaluate(()=>probe.output());
 assert.equal(state.fatal,null);
 assert.equal(state.queue,1);
 assert.deepEqual(errors,[]);
});

test('V08 guest-local prediction failure stops before dispatch or later group members',async t=>{
 const {page,errors}=await open(t,'guest');
 await page.evaluate(()=>probe.injectGuest());
 await page.keyboard.press('h');
 const state=await page.evaluate(()=>probe.output());
 assert.deepEqual(state.routes,[0,1]);
 assert.equal(state.fatal,'guest-state-failure');
 assert.equal(state.last.phase,'local-group-order');
 assert.deepEqual(state.commands,[]);
 assert.deepEqual(errors,[]);
});

test('V08 successful host draft start publishes its immediate snapshot after the local mutation',async t=>{
 const {page,errors}=await open(t,'host');
 const state=await page.evaluate(()=>probe.beginOnline());
 assert.equal(state.phase,'draft');
 assert.deepEqual(state.snapshots,[[]]);
 assert.equal(state.fatal,null);
 assert.deepEqual(errors,[]);
});

test('V08 a partial automatic Lab setup stops the session and completes Lab cleanup',async t=>{
 const {page,errors}=await open(t,'solo');
 const state=await page.evaluate(()=>probe.failLabSetup());
 assert.ok(state.units>0);
 assert.equal(state.fatal,'authoritative-failure');
 assert.equal(state.last.phase,'local-benchmark-setup');
 assert.equal(state.last.message,'Lab setup failed after deployment');
 assert.equal(state.lab,'render-failed');
 assert.equal(state.dialog,true);
 assert.deepEqual(errors,[]);
});
