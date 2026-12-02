import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
import {after,before,test} from 'node:test';
import {buildName,chromium,fixtureBoot,launchOptions} from './silhouette-fixture.mjs';

const previous=process.env.REL04_PREVIOUS_DIST;
const rel04b=process.env.REL04C_PREVIOUS_DIST;
const screenshots=process.env.REL04C_SCREENSHOTS;
const rel04c=process.env.REL04D_PREVIOUS_DIST;
const portraitScreenshots=process.env.REL04D_SCREENSHOTS;
const rel04d=process.env.REL04E_PREVIOUS_DIST;
const crossScreenshots=process.env.REL04E_SCREENSHOTS;
const rejected=process.env.REL04B_PREVIOUS_DIST;
const historical=rel04d??rel04c??rel04b??rejected??previous;
const root=historical??new URL('../dist/',import.meta.url).pathname;
const [index,engine]=await Promise.all(['index.html','game3d.mjs'].map(name=>readFile(join(root,name),'utf8')));
const landscapeOnly=index.includes('id="rotateDevice"');
const boot=fixtureBoot(engine),end=boot+'\n})();';
assert.ok(engine.includes(end));
const three=process.env.THREE_BUILD_DIR||dirname(createRequire(import.meta.url).resolve('three'));
const probe=`
 const rooms=[],calls=[],cache=new Map();
 const deferred=()=>{
  let resolve,reject;
  const promise=new Promise((ok,fail)=>{resolve=ok;reject=fail;});
  return {promise,resolve,reject};
 };
 const flush=()=>new Promise(resolve=>setTimeout(resolve,0));
 const localLibrary={selfId:'local',joinRoom(_config,code,options){
  calls.push(code);
  if(cache.has(code))return cache.get(code);
  const acts={},messages=[],r={code,acts,messages,options,hold:new Set(),ops:[],close:'normal',closeCalls:0,
   makeAction(type){
    return acts[type]??={send(data,{target,signal}={}){
     messages.push({type,target:target??'*',time:data.time,...(type==='cmd'?{command:structuredClone(data)}:{})});
     if(type!=='state'||!r.hold.size)return;
     const peers=target?[target]:[...net.peers.keys()];
     return Promise.all(peers.map(peer=>{
      if(!r.hold.has(peer))return;
      const op={peer,signal,...deferred()};r.ops.push(op);
      return op.promise; // Explicitly settle even after abort to test stale continuations.
     }));
    }};
   },
   leave(){
    r.closeCalls++;
    if(r.close==='throw')throw Error('sync close failed');
    if(r.close==='reject')return Promise.reject(Error('async close failed'));
    if(r.close==='pending'){
     r.closing=deferred();
     return r.closing.promise.then(()=>{if(cache.get(code)===r)cache.delete(code);});
    }
    if(cache.get(code)===r)cache.delete(code);
   }
  };
  cache.set(code,r);rooms.push(r);return r;
 }};
 p2pLibrary=Promise.resolve(localLibrary);
 function emit(r,type,msg,peerId='host'){r.acts[type].onMessage(msg,{peerId});}
 function joinGuest(code){$('roomCode').value=code;return $('joinRoom').onclick();}
 function host(code){generateCode=()=>code;return $('hostRoom').onclick();}
 function admit(r,peer){emit(r,'hello',{protocol:438,name:peer},peer);}
 function welcome(r,slot=1){emit(r,'welcome',{protocol:438,slot,members:[{slot:0,peerId:'host'},{slot,peerId:'local'}]});}
 function packet(values={}){
  return {...JSON.parse(JSON.stringify(packState())),...values};
 }
 function read(){return {mode:net.mode,code:net.room,slot:net.slot,beacon:state.beacon,time:state.time,
  received:net.recvCount,peers:[...net.peers.keys()],status:$('netStatus').textContent,
  fatal:net.frameFatal,calls:[...calls],pending:net.snapshotTransfers?.size??Number(net.sending),error:net.lastNetError,
  canJoin:!$('joinRoom').hidden,candidates:[...net.candidates]};}
 function snap(r){return r.messages.filter(m=>m.type==='state');}
 function freshness(){return {lobby:$('netAuthorityLobby')?.hidden===false?$('netAuthorityLobby').textContent:'',
  battle:$('netAuthorityBattle')?.hidden===false?$('netAuthorityBattle').textContent:'',status:$('netStatus').textContent,invite:$('netInvite')?.textContent??$('netStatus').textContent,
  perf:$('netPerf').textContent,stale:net.guestAuthorityStale};}
 window.rel04={rooms,calls,flush,deferred,emit,joinGuest,host,admit,welcome,packet,read,snap,
  publish:sendSnapshot,leave:()=>$('leaveRoom').onclick(),retry:()=>$('retryRoom').onclick(),
  begin:()=>$('beginOnline').onclick(),
  fatal:()=>stopFailedFrame('authoritative-failure',1,Error('test fault')),
  menu:()=>$('leaveFailedFrame').onclick(),
  roomPending(){const gate=deferred();p2pLibrary=gate.promise;return ()=>gate.resolve(localLibrary);},
  setState(fields){Object.assign(state,fields);},freshness,
  invite(native=false){
   const promise=deferred();let writes=0;
   Object.defineProperty(navigator,'share',{configurable:true,value:native?()=>promise.promise:undefined});
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText(){writes++;return promise.promise;}}});
   return {settle:promise,pending:$('shareRoom').onclick(),writes:()=>writes};
  },
  combatPacket(){
   startDraft([0,1],benchmarkDraftRandom());draftPick(0,'hero');draftPick(1,'regiment');
   const host=state.squads.find(s=>s.owner===0),guests=state.squads.filter(s=>s.owner===1);
   return {packet:packet(),host:host.id,guests:guests.map(s=>s.id)};
  },
  trainingUnit(){
   $('trainingFaction').value='ally';$('trainingUnit').value='hero:vanguard';
   $('trainingPlace').click();const spawned=trainingSpawnAt(9,7);$('trainingPlace').click();return spawned;
  },
  setFloor(packet,id,value){packet.squads.find(row=>row[0]===id)[SQUAD_WIRE_KEYS.indexOf('lastMoveSeq')]=value;},
  order(id,order){return action(id,order);},
  sequences(id){return {next:net.nextMoveSeq,move:net.pendingMoves.get(id)?.seq??null,
   target:net.pendingTargets.get(id)?.seq??null,ack:net.moveAckMs};},
  select(id){setSelected(id);},
  deselect(){replaceViewerSelection([]);refreshSelectionUI();},
  selection(){return {focus:selected,ids:[...selectedSquadIds]};},
  cameraSpan(){return cameraRig.span;},
  currentStatus(message){netLabel(message);}
 };
 `;
let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());
const candidateOnly=(name,run)=>{if(!previous)scenario(name,run);};
function scenario(name,run){
 if(!rejected&&!rel04b)browserCase(name,run);
}
function corrective(name,run){
 if(!previous&&!rel04b)browserCase(name,run);
}
function browserCase(name,run,options={viewport:{width:480,height:320}},solo=false,diagnostics=true){
 if(rel04d&&!name.startsWith('REL04-V07'))return;
 if(rel04c&&!name.startsWith('REL04-V06')&&!name.endsWith('844×390'))return;
 test(name,async t=>{
  const page=await browser.newPage(options);
  t.after(()=>page.close());
  const html=solo?await readFile(join(root,historical?'Veilwards_opt-02c_Solo.html':buildName),'utf8'):index;
  if(solo)assert.ok(html.includes(end));
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
   const name=new URL(route.request().url()).pathname.split('/').at(-1);
   await route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(join(three,name))});
  });
  const url='http://veilwards.test/';
  if(diagnostics&&!historical)await page.addInitScript(()=>{history.replaceState(null,'',location.pathname+'?diagnostics=1');});
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:solo?html.replace(end,probe+end):html}));
  await page.route('http://veilwards.test/game3d.mjs',route=>route.fulfill({contentType:'text/javascript',body:engine.replace(end,probe+end)}));
  await page.addInitScript(()=>{
   let clock=0;const frames=[];performance.now=()=>clock;
   requestAnimationFrame=callback=>frames.push(callback);
   window.step=(ms=20)=>{if(frames.length!==1)throw Error('Unexpected frame depth');clock+=ms;frames.shift()(clock);};
  });
  await page.goto(url);
  await page.waitForFunction(()=>!!window.rel04);
  await run(page,t);
  assert.deepEqual(errors,[]);
 });
}

scenario('V09 explicit same-code Join and Host while the previous room is closing',async (page,t)=>{
 const result=await page.evaluate(async before=>{
  const p=rel04;await p.joinGuest('ABC123');const old=p.rooms[0];
  old.close='pending';const closing=p.leave();
  await p.joinGuest('ABC123');const join=p.read();
  if(before){const same=p.rooms.length===1;old.closing.resolve();await closing;return {join,same};}
  await p.host('ABC123');const host=p.read();
  await p.joinGuest('DEF456');const different=p.read();
  old.options.onJoinError({peerId:'old',error:'retired handshake'});
  old.onPeerJoin('old');p.welcome(old,3);old.closing.resolve();await closing;
  const after=p.read();await p.leave();await p.host('ABC123');const reopened=p.read();
  return {join,host,different,after,reopened};
 },!!previous);
 t.diagnostic(JSON.stringify(result));
 if(previous){assert.equal(result.same,true);assert.equal(result.join.calls.length,2);return;}
 assert.equal(result.join.mode,'solo');
 assert.equal(result.host.mode,'solo');
 assert.match(result.join.status,/still closing/);
 assert.deepEqual(result.different.calls,['ABC123','DEF456']);
 assert.deepEqual(result.after,result.different);
 assert.equal(result.reopened.mode,'host');
 assert.equal(result.reopened.code,'ABC123');
});

for(const reject of [false,true])scenario('Retired snapshot '+(reject?'rejection':'completion')+' while a replacement send is pending',async (page,t)=>{
 const warnings=[];
 page.on('console',msg=>{if(msg.type()==='warning')warnings.push(msg.text());});
 const result=await page.evaluate(async reject=>{
  const p=rel04;await p.host('ABC123');const old=p.rooms[0];p.admit(old,'guest');old.hold.add('guest');p.publish();
  await p.leave();await p.host('DEF456');const current=p.rooms[1];p.admit(current,'guest');current.hold.add('guest');p.publish();
  const pending=p.read().pending,op=old.ops[0];
  if(reject)op.reject(Error('retired send rejection'));else op.resolve();
  await p.flush();const after=p.read().pending;p.publish();const sends=p.snap(current).length;
  current.ops.forEach(op=>op.resolve());await p.flush();
  return {pending,after,sends,done:p.read().pending,aborted:op.signal?.aborted??false};
 },reject);
 t.diagnostic(JSON.stringify({result,warnings}));
 assert.equal(result.pending,1);
 assert.equal(result.after,previous?0:1);
 assert.equal(result.sends,previous?2:1);
 assert.equal(result.done,0);
 assert.equal(result.aborted,!previous);
 assert.equal(warnings.some(w=>w.includes('retired send rejection')),previous&&reject?true:false);
});

scenario('Two admitted guests with one stalled snapshot transfer',async (page,t)=>{
 const result=await page.evaluate(async()=>{
  const p=rel04;await p.host('ABC123');const room=p.rooms[0];
  p.admit(room,'slow');p.admit(room,'healthy');room.hold.add('slow');
  for(let i=1;i<=6;i++){p.setState({time:i*.27});p.publish();await p.flush();}
  const pending=p.read().pending,sends=p.snap(room),old=room.ops[0];
  room.onPeerLeave('slow');p.admit(room,'slow');p.publish();await p.flush();
  const replacement=room.ops.at(-1);
  old.resolve();await p.flush();
  const afterOld=p.read().pending;
  room.ops.forEach(op=>op.resolve());await p.flush();
  return {pending,sends,afterOld,aborted:old.signal?.aborted??false,replaced:old!==replacement};
 });
 t.diagnostic(JSON.stringify(result));
 assert.equal(result.pending,1);
 if(previous){assert.deepEqual(result.sends,[{type:'state',target:'*',time:.27}]);return;}
 assert.equal(result.sends.filter(m=>m.target==='healthy').length,6);
 assert.equal(result.sends.filter(m=>m.target==='slow').length,1);
 assert.equal(result.replaced,true);
 assert.equal(result.aborted,true);
 assert.equal(result.afterOld,1);
});

for(const failure of ['reject','throw'])candidateOnly('Failed room close stays isolated and allows later recovery: '+failure,async page=>{
 const result=await page.evaluate(async failure=>{
  const p=rel04;await p.joinGuest('ABC123');const old=p.rooms[0];
  old.close=failure;await p.leave();await p.joinGuest('ABC123');const quarantined=p.read();
  await p.joinGuest('DEF456');const other=p.read();await p.leave();
  old.close='normal';await p.joinGuest('ABC123');const closed=p.read();
  await p.joinGuest('ABC123');return {quarantined,other,closed,reopened:p.read(),closeCalls:old.closeCalls};
 },failure);
 assert.equal(result.quarantined.mode,'solo');
 assert.equal(result.quarantined.canJoin,true);
 assert.match(result.quarantined.status,/could not close/);
 assert.equal(result.other.code,'DEF456');
 assert.match(result.closed.status,/previous connection closed/);
 assert.equal(result.reopened.mode,'connecting');
 assert.deepEqual(result.reopened.calls,['ABC123','DEF456','ABC123']);
 assert.equal(result.closeCalls,3);
});

candidateOnly('Retry waits for its closure and yields ownership to an explicit replacement',async page=>{
 const {pending,normal,replaced}=await page.evaluate(async()=>{
  const p=rel04;await p.joinGuest('ABC123');let old=p.rooms[0];old.close='pending';const retry=p.retry();
  await p.joinGuest('ABC123');const pending=p.read();
  old.closing.resolve();await retry;const normal=p.read();
  old=p.rooms[1];old.close='pending';const retiredRetry=p.retry();
  await p.joinGuest('DEF456');old.closing.resolve();await retiredRetry;
  return {pending,normal,replaced:p.read()};
 });
 assert.deepEqual(pending.calls,['ABC123']);
 assert.deepEqual(normal.calls,['ABC123','ABC123']);
 assert.deepEqual(replaced.calls,['ABC123','ABC123','DEF456']);
 assert.equal(replaced.code,'DEF456');
});

candidateOnly('Repeated join clicks, leaving pending import, and retired handshake callbacks',async page=>{
 const result=await page.evaluate(async()=>{
  const p=rel04,resume=p.roomPending();
  const obsolete=p.joinGuest('ABC123');await p.joinGuest('ABC123');await p.leave();
  const current=p.joinGuest('DEF456');resume();await Promise.all([obsolete,current]);const first=p.read();
  let old=p.rooms[0];
  old.onPeerJoin('first');old.options.onJoinError({peerId:'first',error:Error('current negotiation failure')});
  const diagnostic=p.read();
  await p.leave();await p.joinGuest('DEF456');const before=p.read();
  old.onPeerJoin('retired');old.options.onJoinError({peerId:'retired',error:Error('stale failure')});
  p.welcome(old,3);p.emit(old,'reject',{reason:'stale'});const after=p.read();
  p.welcome(p.rooms[1],2);const welcomed=p.read();
  for(let i=0;i<3;i++){await p.leave();await p.joinGuest('DEF456');}
  return {first,diagnostic,before,after,welcomed,final:p.read()};
 });
 assert.deepEqual(result.first.calls,['DEF456']);
 assert.equal(result.diagnostic.error.reason,'current negotiation failure');
 assert.deepEqual(result.before,result.after);
 assert.equal(result.welcomed.mode,'guest');
 assert.equal(result.welcomed.slot,2);
 assert.equal(result.final.calls.length,5);
});

candidateOnly('Retired Host commands and Guest snapshots cannot take effect in their replacements',async page=>{
 const result=await page.evaluate(async()=>{
  const p=rel04;const draft={action:{type:'draft',choice:'hero'}};
  await p.host('ABC123');const oldHost=p.rooms[0];p.admit(oldHost,'guest');await p.leave();
  await p.host('DEF456');const host=p.rooms[1];p.admit(host,'guest');p.begin();
  const oldSquads=window.__VEILWARDS_DEV__.read().squads.length;
  p.emit(oldHost,'cmd',draft,'guest');const staleSquads=window.__VEILWARDS_DEV__.read().squads.length;
  p.emit(host,'cmd',draft,'guest');const currentSquads=window.__VEILWARDS_DEV__.read().squads.length;
  const oldPacket=p.packet({beacon:111}),packet=p.packet({beacon:198});
  await p.leave();await p.joinGuest('ABC123');const oldGuest=p.rooms[2];p.welcome(oldGuest,1);await p.leave();
  await p.joinGuest('DEF456');const guest=p.rooms[3];p.welcome(guest,2);
  p.emit(oldGuest,'state',oldPacket);const stale=p.read();
  p.emit(guest,'state',packet);const applied=p.read();
  return {oldSquads,staleSquads,currentSquads,stale,applied};
 });
 assert.equal(result.oldSquads,result.staleSquads);
 assert.ok(result.currentSquads>result.staleSquads);
 assert.equal(result.stale.received,0);
 assert.equal(result.applied.received,1);
 assert.equal(result.applied.beacon,198);
 assert.equal(result.applied.slot,2);
});

candidateOnly('Guest status reports delayed authority and recovers on a fresh snapshot',async page=>{
 const result=await page.evaluate(async()=>{
  const p=rel04;await p.joinGuest('ABC123');const room=p.rooms[0];
  p.welcome(room);const packet=p.packet();
  step(3001);const delayed=p.freshness();
  p.emit(room,'state',packet);const fresh=p.read();
  room.onPeerLeave('host');return {delayed,fresh,disconnected:p.read()};
 });
 assert.match(result.delayed.lobby,/Host updates are delayed/);
 assert.equal(result.fresh.status,'Host updates resumed.');
 assert.equal(result.disconnected.mode,'solo');
 assert.equal(result.disconnected.canJoin,true);
 assert.match(result.disconnected.status,/Connection lost/);
});

candidateOnly('Fatal containment aborts active snapshot work and accepts an intentional fresh room',async page=>{
 const result=await page.evaluate(async()=>{
  const p=rel04;await p.host('ABC123');const old=p.rooms[0];p.admit(old,'guest');old.hold.add('guest');p.publish();
  p.fatal();const stopped=p.read();p.publish();p.menu();
  await p.host('DEF456');const next=p.rooms[1];p.admit(next,'guest');next.hold.add('guest');p.publish();
  old.ops[0].reject(Error('retired after terminal fault'));await p.flush();
  next.ops[0].resolve();await p.flush();
  return {stopped,after:p.read(),old:old.ops[0].signal.aborted,count:p.snap(old).length};
 });
 assert.equal(result.stopped.fatal,'authoritative-failure');
 assert.equal(result.stopped.pending,0);
 assert.equal(result.old,true);
 assert.equal(result.count,1);
 assert.equal(result.after.mode,'host');
 assert.equal(result.after.fatal,null);
 assert.equal(result.after.pending,0);
});

candidateOnly('A current peer rejection frees only that peer and the following snapshot is fresh',async page=>{
 const result=await page.evaluate(async()=>{
  const p=rel04;await p.host('ABC123');const room=p.rooms[0];
  p.admit(room,'busy');p.admit(room,'retry');room.hold.add('busy');room.hold.add('retry');
  p.setState({time:1});p.publish();const [busy,retry]=room.ops;
  retry.reject(Error('injected current peer failure'));await p.flush();
  const pendingAfterRejection=p.read().pending;
  p.setState({time:2});p.publish();await p.flush();const sends=p.snap(room);
  busy.resolve();room.ops.at(-1).resolve();await p.flush();
  return {pendingAfterRejection,sends,pending:p.read().pending,fatal:p.read().fatal};
 });
 assert.equal(result.pendingAfterRejection,1);
 assert.deepEqual(result.sends.map(({target,time})=>[target,time]),[['busy',1],['retry',1],['retry',2]]);
 assert.equal(result.pending,0);
 assert.equal(result.fatal,null);
});

for(const reject of [false,true])corrective('REL04-V01 clipboard '+(reject?'rejection':'success')+' cannot erase stale authority',async (page,t)=>{
 const result=await page.evaluate(async reject=>{
  const p=rel04;await p.joinGuest('ABC123');const room=p.rooms[0];p.welcome(room);
  const awaiting=p.freshness(),packet=p.packet();
  p.emit(room,'state',structuredClone(packet));const fresh=p.freshness();
  const share=p.invite();step(3001);const delayed=p.freshness();
  if(reject)share.settle.reject(Error('clipboard blocked'));else share.settle.resolve();
  await share.pending;step(20);const shared=p.freshness();
  p.currentStatus('Other current-session status');const unrelated=p.freshness();
  p.emit(room,'state',structuredClone(packet));const recovered=p.freshness();
  const preThreshold=p.invite();preThreshold.settle.resolve();await preThreshold.pending;
  step(3001);const delayedAgain=p.freshness();
  return {awaiting,fresh,delayed,shared,unrelated,recovered,delayedAgain};
 },reject);
 t.diagnostic(JSON.stringify(result));
 assert.equal(result.shared.stale,true);
 assert.match(result.shared.invite,reject?/Copy this address/:/Invite link copied/);
 if(rejected){
  assert.match(result.delayed.status,/Host updates are delayed/);
  assert.doesNotMatch(result.shared.status,/Host updates are delayed/);
 }else{
  assert.match(result.awaiting.lobby,/Waiting for the first Host update/);
  assert.equal(result.fresh.lobby,'');
  assert.match(result.delayed.lobby,/Host updates are delayed/);
  assert.equal(result.shared.lobby,result.delayed.lobby);
  assert.equal(result.shared.status,result.delayed.status);
  assert.equal(result.unrelated.lobby,result.delayed.lobby);
  assert.equal(result.recovered.lobby,'');
  assert.match(result.delayedAgain.lobby,/Host updates are delayed/);
 }
 assert.equal(result.recovered.stale,false);
});

corrective('REL04-V02 combat freshness updates between performance HUD samples',async (page,t)=>{
 const result=await page.evaluate(async()=>{
  const p=rel04,{packet}=p.combatPacket();await p.joinGuest('ABC123');const room=p.rooms[0];p.welcome(room);
  p.emit(room,'state',structuredClone(packet));
  for(let i=0;i<3;i++)step(1000);const normal=p.freshness();
  step(1);const stale=p.freshness();step(998);const beforeHud=p.freshness();
  step(1);const sample=p.freshness();
  p.emit(room,'state',structuredClone(packet));const recovered=p.freshness();
  return {normal,stale,beforeHud,sample,recovered};
 });
 assert.equal(result.stale.stale,true);
 assert.equal(result.stale.perf,result.normal.perf);
 assert.match(result.normal.perf,/callback FPS.*sim .*draw .*calls/);
 assert.equal(result.beforeHud.perf,result.stale.perf);
 assert.equal(result.recovered.stale,false);
 assert.equal(result.recovered.perf,result.sample.perf);
 t.diagnostic(JSON.stringify(result));
 if(rejected){
  assert.doesNotMatch(result.beforeHud.perf,/HOST UPDATES DELAYED/);
  assert.match(result.sample.perf,/HOST UPDATES DELAYED/);
 }else{
  assert.match(result.stale.battle,/Host updates are delayed/);
  assert.equal(result.beforeHud.battle,result.stale.battle);
  assert.equal(result.recovered.battle,'');
  assert.match(result.recovered.perf,/^GUEST · .*callback FPS/);
 }
});

if(!rejected)corrective('Authority warning survives native share and retires on departure, replacement, and fatal stop',async page=>{
 const result=await page.evaluate(async()=>{
  const p=rel04;await p.joinGuest('ABC123');const room=p.rooms[0];p.welcome(room);
  const share=p.invite(true);step(3001);share.settle.resolve();await share.pending;
  const native=p.freshness();
  const retired=p.invite(true);room.onPeerLeave('host');const departed=p.freshness();
  await p.joinGuest('DEF456');const replacement=p.rooms[1];p.welcome(replacement);
  retired.settle.reject(Error('retired native sharing'));await retired.pending;
  const newRoom=p.freshness();p.emit(replacement,'bye',{});const goodbye=p.freshness();
  await p.joinGuest('ABC123');p.welcome(p.rooms[2]);step(3001);p.fatal();
  return {native,departed,newRoom,goodbye,stopped:p.freshness(),writes:retired.writes()};
 });
 assert.match(result.native.lobby,/Host updates are delayed/);
 assert.equal(result.departed.lobby,'');
 assert.match(result.departed.status,/Connection lost/);
 assert.match(result.newRoom.lobby,/Waiting for the first Host update/);
 assert.equal(result.writes,0);
 assert.equal(result.goodbye.lobby,'');
 assert.match(result.goodbye.status,/host ended the room/);
 assert.equal(result.stopped.lobby,'');
 assert.equal(result.stopped.stale,false);
});

corrective('REL04-V03 first actual Guest Hold allocates above retained Host history',async (page,t)=>{
 const result=await page.evaluate(async()=>{
  const p=rel04,{packet,guests:[id]}=p.combatPacket();p.setFloor(packet,id,3);
  await p.joinGuest('ABC123');const room=p.rooms[0];p.welcome(room);p.emit(room,'state',packet);
  const floor=p.sequences(id);
  const issued=p.order(id,{type:'hold'});
  return {id,floor,issued,command:room.messages.at(-1).command,sequences:p.sequences(id)};
 });
 t.diagnostic(JSON.stringify(result));assert.equal(result.issued,true);
 assert.equal(result.floor.next,rejected?0:3);
 assert.deepEqual(result.command,{squadId:result.id,action:{type:'hold'},seq:rejected?1:4});
 assert.equal(result.sequences.move,rejected?1:4);
});

if(!rejected)corrective('Command allocator respects owned squad maxima, pending acks, stage changes, recruits and new rooms',async page=>{
 const result=await page.evaluate(async()=>{
  const p=rel04,{packet,host,guests:[one,two]}=p.combatPacket(),max=1000000;
  p.setFloor(packet,one,max-10);p.setFloor(packet,two,max);p.setFloor(packet,host,max+1000);
  await p.joinGuest('ABC123');const room=p.rooms[0];p.welcome(room);p.emit(room,'state',structuredClone(packet));
  const anchored=p.sequences(one);
  const s=window.__VEILWARDS_DEV__.read().squads[one];
  const x=Math.round(s.x),z=Math.round(s.z);
  const issuedMove=p.order(one,{type:'move',x,z});
  p.setFloor(packet,two,1);p.emit(room,'state',structuredClone(packet));const older=p.sequences(one);
  p.emit(room,'orderAck',{squadId:one,seq:max,accepted:false});const staleAck=p.sequences(one);
  p.emit(room,'orderAck',{squadId:one,seq:max+1,accepted:true});const goodAck=p.sequences(one);
  p.setFloor(packet,one,max+1);p.emit(room,'state',structuredClone(packet));const echoed=p.sequences(one);
  const tactical=p.order(two,{type:'tactical',mode:'defend',x:Math.round(window.__VEILWARDS_DEV__.read().squads[two].x),z:Math.round(window.__VEILWARDS_DEV__.read().squads[two].z)});
  const target=p.sequences(two);p.emit(room,'orderAck',{squadId:two,seq:max+2,accepted:true});const targetAck=p.sequences(two);
  const later=structuredClone(packet);later.run.encounterIndex++;
  later.squads=packet.squads.map(row=>row.slice());p.setFloor(later,one,0);p.setFloor(later,two,0);
  const recruited=later.squads.find(row=>row[0]===one).slice();recruited[0]=later.squads.length;later.squads.push(recruited);
  p.emit(room,'state',later);const stage=p.sequences(recruited[0]);const recruitedHold=p.order(recruited[0],{type:'hold'});
  const newest=p.sequences(recruited[0]);
  await p.leave();await p.joinGuest('DEF456');const next=p.rooms[1];p.welcome(next);
  const freshPacket=structuredClone(packet);p.setFloor(freshPacket,one,0);p.setFloor(freshPacket,two,0);freshPacket.run.id='fresh';
  p.emit(next,'state',freshPacket);p.order(one,{type:'hold'});const fresh=p.sequences(one);
  return {anchored,issuedMove,older,staleAck,goodAck,echoed,tactical,target,targetAck,stage,recruitedHold,newest,fresh};
 });
 assert.equal(result.anchored.next,1000000);
 assert.equal(result.issuedMove,true);
 assert.equal(result.older.move,1000001);
 assert.deepEqual(result.older,result.staleAck);
 assert.equal(typeof result.goodAck.ack,'number');
 assert.equal(result.echoed.move,null);
 assert.equal(result.tactical,true);
 assert.equal(result.target.target,1000002);
 assert.equal(result.targetAck.target,null);
 assert.equal(result.stage.next,1000002);
 assert.equal(result.recruitedHold,true);
 assert.equal(result.newest.move,1000003);
 assert.equal(result.fresh.move,1);
});

if(!previous&&!rejected)browserCase('REL04-V05 keeps the manual invitation across current authority and retires it with the room',async (page,t)=>{
 const result=await page.evaluate(async()=>{
  const p=rel04;
  await p.joinGuest('ABC123');const room=p.rooms[0];p.welcome(room);const packet=p.packet();
  const snapshot=()=>p.emit(room,'state',structuredClone(packet));
  snapshot();step(3001);
  const failed=p.invite();failed.settle.reject(Error('clipboard denied'));await failed.pending;
  const stale=p.freshness();
  step(20);snapshot();const recovered=p.freshness();
  step(20);snapshot();step(3001);const staleAgain=p.freshness();
  snapshot();snapshot();const recoveredAgain=p.freshness();
  const region=document.getElementById('netInvite');
  const range=document.createRange();range.selectNodeContents(region??document.getElementById('netStatus'));
  const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
  const selected=selection.toString();selection.removeAllRanges();
  const delayed=p.invite();
  await p.leave();const left=p.freshness();
  await p.joinGuest('DEF456');p.welcome(p.rooms[1]);
  delayed.settle.reject(Error('retired clipboard'));await delayed.pending;
  const replaced=p.freshness();
  const healthy=p.invite();healthy.settle.resolve();await healthy.pending;
  return {stale,recovered,staleAgain,recoveredAgain,selected,left,replaced,healthy:p.freshness()};
 });
 t.diagnostic(JSON.stringify(result));
 assert.match(result.stale.lobby,/Host updates are delayed/);
 assert.match(result.stale.invite,/Copy this address: .*room=ABC123/);
 assert.equal(result.recovered.lobby,'');
 assert.equal(result.recovered.status,'Host updates resumed.');
 if(rel04b){assert.doesNotMatch(result.recovered.invite,/room=ABC123/);return;}
 assert.equal(result.recovered.invite,result.stale.invite);
 assert.match(result.staleAgain.lobby,/Host updates are delayed/);
 assert.equal(result.recoveredAgain.invite,result.stale.invite);
 assert.equal(result.selected,result.stale.invite);
 assert.equal(result.left.invite,'');
 assert.equal(result.replaced.invite,'');
 assert.match(result.healthy.invite,/Invite link copied · room DEF456/);
});

async function hudLayout(page,includeTraining=false){
 return page.evaluate(includeTraining=>{
  const box=el=>{
   const {left,top,right,bottom}=el.getBoundingClientRect();
   return {left,top,right,bottom};
  };
  const ids=['netAuthorityBattle','netPerf','lobbyBtn','upgradeBagToggle'];
  const geometry=Object.fromEntries(ids.map(id=>{
   const el=document.getElementById(id);
   return [id,{...box(el),visible:el.checkVisibility(),pointer:getComputedStyle(el).pointerEvents}];
  }));
  const selector='.controls button,.cameraDock button,.tacticalDock button,.selectionTools button,.selectionTools select,.topHud button,.skillDock button,.bar button,.bar input';
  const trainingSelector=',.trainingPanel button,.trainingPanel input,.trainingPanel select';
  const controls=[...document.querySelectorAll(selector+(includeTraining?trainingSelector:''))].filter(button=>button.checkVisibility());
  const controlLabel=button=>button.id||[button.closest('.card')?.id,button.getAttribute('aria-label')||button.title||button.textContent.trim()].filter(Boolean).join('/');
  const overlaps=[];
  for(const id of ids.slice(0,2)){
   const {left,top,right,bottom,visible}=geometry[id];
   if(!visible)continue;
   for(const button of controls){
    const b=box(button);
    if(left<b.right&&right>b.left&&top<b.bottom&&bottom>b.top)overlaps.push([id,controlLabel(button)]);
   }
  }
  const hit=id=>{
   const {left,top,right,bottom}=geometry[id];
   return document.getElementById(id).contains(document.elementFromPoint((left+right)/2,(top+bottom)/2));
  };
  const touches=controls.map(button=>{
   const label=controlLabel(button);
   const b=box(button),bar=button.closest('.bar,.trainingPanel');
   const clip=bar?box(bar):{left:0,top:0,right:innerWidth,bottom:innerHeight};
   const clipped={left:Math.max(b.left,clip.left),top:Math.max(b.top,clip.top),right:Math.min(b.right,clip.right),bottom:Math.min(b.bottom,clip.bottom)};
   return {label,button,box:clipped};
  }).filter(({box:b})=>b.left<b.right&&b.top<b.bottom);
  const centerHit=({button,box:b})=>button.contains(document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2));
  const collisions=[];
  for(const [i,a] of touches.entries())for(const b of touches.slice(i+1)){
   if(a.button.contains(b.button)||b.button.contains(a.button))continue;
   const width=Math.min(a.box.right,b.box.right)-Math.max(a.box.left,b.box.left);
   const height=Math.min(a.box.bottom,b.box.bottom)-Math.max(a.box.top,b.box.top);
   if(width>0&&height>0)collisions.push({controls:[a.label,b.label],width,height,centerHits:[centerHit(a),centerHit(b)]});
  }
  return {geometry,overlaps,collisions,controlsBox:box(document.querySelector('.controls')),rectangles:Object.fromEntries(touches.filter(({button})=>button.id).map(({label,box})=>[label,box])),
   roomHit:hit('lobbyBtn'),upgradesHit:hit('upgradeBagToggle'),coarse:matchMedia('(pointer: coarse)').matches};
 },includeTraining);
}

async function diagnosticsCanvasPoint(page){
 return page.evaluate(()=>{
  const b=document.getElementById('netPerf').getBoundingClientRect();
  // Chromium adjusts finger taps near buttons. Leave a free canvas margin
  // around the point to test the diagnostics' own pointer behavior.
  for(let y=Math.ceil(b.top)+4;y<b.bottom-4;y+=4)for(let x=Math.ceil(b.left)+20;x<b.right-20;x+=4){
   const free=[-20,0,20].every(dx=>[-20,0,20].every(dy=>document.elementFromPoint(x+dx,y+dy)?.id==='scene'));
   if(free)return {x,y};
  }
  return null;
 });
}

const adjacentWidths=[312,328];
const landscapeEdges=new Map([
 ['upgradeBagToggle/tactical-attackMove',2.1],
 ['battlePerformanceLab/card-1/Select Alpha detachment',4.3],
]);
const knownEdge=row=>row.height<=(landscapeEdges.get(row.controls.join('/'))??0)&&row.centerHits.every(Boolean);
function assertControlClear(layout){assert.deepEqual(layout.collisions.filter(row=>!knownEdge(row)),[]);}

const hudViewports=[[320,568,true],[360,640,true],[390,844,true],[844,390,true],[1280,800,false]];
if(!previous&&!rejected)for(const [width,height,touch] of rel04c?[[844,390,true]]:[...hudViewports,...(rel04b?[]:adjacentWidths.map(width=>[width,568,true]))]){
 const finding=adjacentWidths.includes(width)?'REL04-V06':'REL04-V04';
 browserCase(`${finding} keeps diagnostics clear of controls at ${width}×${height}`,async(page,t)=>{
  const screenshot=async phase=>{
   if(screenshots)await page.screenshot({path:join(screenshots,`${width}x${height}-${phase}.png`)});
  };
  const awaiting=await page.evaluate(async()=>{
   const p=rel04,{packet,guests:[id]}=p.combatPacket();
   await p.joinGuest('ABC123');p.welcome(p.rooms[0]);
   window.hudTest={packet,id};
   return p.freshness();
  });
  assert.match(awaiting.lobby,/Waiting for the first Host update/);
  await screenshot('awaiting');
  await page.evaluate(()=>{
   const p=rel04;
   p.emit(p.rooms[0],'state',structuredClone(hudTest.packet));
   p.select(hudTest.id);
   step(200); // Place the selection tools before the first performance sample.
  });
  assert.deepEqual(await page.evaluate(()=>rel04.selection()),await page.evaluate(()=>({focus:hudTest.id,ids:[hudTest.id]})));
  const early=await hudLayout(page);
  await page.evaluate(()=>{for(const ms of [800,1000,1000])step(ms);});
  const healthy=await hudLayout(page);
  await screenshot('healthy');
  await page.evaluate(()=>step(1));
  const stale=await hudLayout(page);
  await screenshot('stale');
  t.diagnostic(JSON.stringify({healthy,stale}));
  assert.equal(stale.coarse,touch);
  assert.equal(stale.geometry.netAuthorityBattle.visible,true);
  if(rel04b){
   if(width===320||width===360)assert.ok(stale.overlaps.some(pair=>pair[1]==='lobbyBtn'));
   return;
  }
  const verify=layout=>{
   assert.deepEqual(layout.overlaps,[]);
   assertControlClear(layout);
   assert.equal(layout.roomHit,true);
   assert.equal(layout.upgradesHit,true);
   assert.equal(layout.geometry.netPerf.pointer,'none');
  };
  verify(early);verify(healthy);verify(stale);
  await page.locator('#lobbyBtn').click();
  assert.match(await page.locator('#netAuthorityLobby').innerText(),/Host updates are delayed/);
  await screenshot('lobby');
  await page.locator('#lobbyClose').click();
  await page.locator('#upgradeBagToggle').click();
  assert.equal(await page.locator('#upgradeLedger').isVisible(),true);
  await page.locator('#upgradeBagClose').click();
  await page.evaluate(()=>{
   const p=rel04;
   p.deselect();
   p.emit(p.rooms[0],'state',structuredClone(hudTest.packet));
  });
  assert.deepEqual(await page.evaluate(()=>rel04.selection()),{focus:-1,ids:[]});
  const recovered=await hudLayout(page);
  verify(recovered);
  t.diagnostic(JSON.stringify({early,recovered,selection:await page.evaluate(()=>rel04.selection())}));
  assert.equal(recovered.geometry.netAuthorityBattle.visible,false);
  await screenshot('recovered');
  if(width===390){
   const settledSelection=()=>page.waitForFunction(()=>{
    const tools=document.getElementById('selectionTools').getBoundingClientRect();
    const bar=document.getElementById('bar').getBoundingClientRect();
    const stage=document.getElementById('stage').getBoundingClientRect();
    return document.querySelector('.hudRoster') ? tools.bottom<=bar.top+1 : Math.abs(tools.top-Math.max(stage.top,bar.top-tools.height-7))<1;
   },null,{polling:20});
   await page.setViewportSize({width:844,height:390});
   await page.evaluate(()=>{rel04.select(hudTest.id);step(3001);});
   await settledSelection();
   verify(await hudLayout(page));
   await page.setViewportSize({width,height});
   await settledSelection();
   verify(await hudLayout(page));
  }
 },{viewport:{width,height},isMobile:touch,hasTouch:touch});
}

if(!landscapeOnly&&!previous&&!rejected&&!rel04b)browserCase('REL04-V06 trusted portrait Menu and Zoom Out touches reach separate controls',async(page,t)=>{
 const screenshot=async phase=>{
  if(portraitScreenshots)await page.screenshot({path:join(portraitScreenshots,`320x568-${phase}.png`)});
 };
 await page.evaluate(async()=>{
  const p=rel04,{packet,guests:[id]}=p.combatPacket();
  await p.joinGuest('ABC123');p.welcome(p.rooms[0]);window.touchFixture={packet,id,touches:[]};
  window.addEventListener('pointerdown',event=>{
   touchFixture.touches.push({id:event.target.closest('button')?.id??event.target.id,trusted:event.isTrusted,pointer:event.pointerType});
  },true);
  window.refreshTouchGuest=()=>{
   p.emit(p.rooms[0],'state',structuredClone(packet));p.select(id);
  };
  refreshTouchGuest();for(let i=0;i<3;i++)step(1000);
 });
 const healthy=await hudLayout(page);
 await screenshot('healthy');
 await page.evaluate(()=>step(1));
 const stale=await hudLayout(page);
 await screenshot('stale');
 await page.evaluate(()=>refreshTouchGuest());
 const recovered=await hudLayout(page);
 await screenshot('recovered');
 const menuCollision=layout=>layout.collisions.find(row=>row.controls.includes('resetBtn')&&row.controls.includes('cameraOut'));
 if(rel04c){
  for(const layout of [healthy,stale,recovered]){
   const hit=menuCollision(layout);assert.ok(hit);
   assert.ok(Math.abs(hit.width-22.92)<1&&Math.abs(hit.height-10.64)<1,JSON.stringify(hit));
  }
  const before=await page.evaluate(()=>({span:rel04.cameraSpan(),disabled:document.getElementById('resetBtn').disabled}));
  await page.touchscreen.tap(74,158);
  const after=await page.evaluate(()=>({span:rel04.cameraSpan(),hit:touchFixture.touches.at(-1),mode:rel04.read().mode}));
  t.diagnostic(JSON.stringify({healthy,stale,recovered,before,after,point:[74,158]}));
  assert.deepEqual(after.hit,{id:'cameraOut',trusted:true,pointer:'touch'});
  assert.equal(after.mode,'guest');
  assert.ok(after.span>before.span);
  return;
 }
 for(const layout of [healthy,stale,recovered])assert.equal(menuCollision(layout),undefined);
 const passThrough=await diagnosticsCanvasPoint(page);
 assert.ok(passThrough);
 await page.touchscreen.tap(passThrough.x,passThrough.y);
 assert.deepEqual(await page.evaluate(()=>touchFixture.touches.at(-1)),{id:'scene',trusted:true,pointer:'touch'});
 const zoom=recovered.rectangles.cameraOut,menu=recovered.rectangles.resetBtn;
 const zoomPoint=[Math.ceil(zoom.left)+4,Math.ceil(zoom.top)+4],menuPoint=[Math.ceil(menu.left)+4,Math.ceil(menu.top)+4];
 const span=await page.evaluate(()=>rel04.cameraSpan());
 await page.touchscreen.tap(...zoomPoint);
 const zoomed=await page.evaluate(()=>({span:rel04.cameraSpan(),hit:touchFixture.touches.at(-1),mode:rel04.read().mode}));
 assert.deepEqual(zoomed.hit,{id:'cameraOut',trusted:true,pointer:'touch'});
 assert.equal(zoomed.mode,'guest');
 assert.ok(zoomed.span>span);
 // An inherited Guest permission disables Menu. Enable it only in this test
 // to exercise the real leave handler at the same Guest layout.
 const guestMenuDisabled=await page.evaluate(()=>{
  const button=document.getElementById('resetBtn'),disabled=button.disabled;
  button.disabled=false;return disabled;
 });
 assert.equal(guestMenuDisabled,true);
 await page.touchscreen.tap(...menuPoint);
 const left=await page.evaluate(()=>({mode:rel04.read().mode,hit:touchFixture.touches.at(-1),menu:!document.getElementById('mainMenu').hidden}));
 assert.deepEqual(left,{mode:'solo',hit:{id:'resetBtn',trusted:true,pointer:'touch'},menu:true});
 t.diagnostic(JSON.stringify({healthy,stale,recovered,passThrough,zoomPoint,menuPoint,span,zoomed,guestMenuDisabled,left}));
},{viewport:{width:320,height:568},isMobile:true,hasTouch:true});

if(!previous&&!rejected&&!rel04b)browserCase('REL04-V06 a trusted Host Menu touch follows the enabled production leave path',async(page,t)=>{
 const before=await page.evaluate(async()=>{
  const p=rel04;await p.host('ABC123');p.admit(p.rooms[0],'guest');p.combatPacket();step(1000);
  window.lastMenuTouch=null;
  const menu=document.getElementById('resetBtn');
  menu.addEventListener('pointerdown',event=>{
   window.lastMenuTouch={trusted:event.isTrusted,pointer:event.pointerType};
  },{once:true});
  return {state:p.read().mode,disabled:menu.disabled};
 });
 assert.deepEqual(before,{state:'host',disabled:false});
 const layout=await hudLayout(page);
 if(rel04c){t.diagnostic(JSON.stringify({before,layout}));return;}
 assert.deepEqual(layout.collisions.filter(row=>row.controls.includes('resetBtn')),[]);
 const menu=layout.rectangles.resetBtn;
 const point=[Math.ceil(menu.right)-5,Math.ceil(menu.top)+4];
 await page.touchscreen.tap(...point);
 const after=await page.evaluate(()=>({mode:rel04.read().mode,touch:window.lastMenuTouch,menu:!document.getElementById('mainMenu').hidden}));
 assert.deepEqual(after,{mode:'solo',touch:{trusted:true,pointer:'touch'},menu:true});
 t.diagnostic(JSON.stringify({before,layout,point,after}));
},{viewport:landscapeOnly?{width:740,height:360}:{width:320,height:568},isMobile:true,hasTouch:true});

const phone=(width=landscapeOnly?740:320,height=landscapeOnly?360:568)=>({viewport:{width,height},isMobile:true,hasTouch:true});
async function startNormalSolo(page,ai=1,kind='Soldiers only'){
 await page.locator('#soloAiCount').selectOption(String(ai));
 await page.locator('#startSolo').tap();
 const draft=page.locator('#draftChoices .draftChoice').filter({hasText:kind}).first();
 await draft.tap();
 await page.waitForFunction(()=>window.__VEILWARDS_DEV__.read().phase==='combat',null,{polling:25});
 const owners=await page.evaluate(()=>window.__VEILWARDS_DEV__.read().aiOwners.length);
 assert.equal(owners,ai);
}
async function touchResult(page,x,y){
 await page.evaluate(()=>{
  window.lastControlTouch=null;
  window.addEventListener('pointerdown',e=>{
   window.lastControlTouch={id:e.target.closest('button,input,select')?.id||e.target.id,trusted:e.isTrusted,pointer:e.pointerType};
  },{capture:true,once:true});
 });
 await page.touchscreen.tap(x,y);
 return page.evaluate(()=>({touch:window.lastControlTouch,armed:window.__VEILWARDS_DEV__.selection().armed,
  phase:window.__VEILWARDS_DEV__.read().phase,lobby:!document.getElementById('lobby').hidden,
  menu:!document.getElementById('mainMenu').hidden,upgrades:!document.getElementById('upgradeLedger').hidden,
  lab:document.getElementById('benchmarkPanel')?.open??false,span:rel04.cameraSpan()}));
}
function centerOf(r){return [(r.left+r.right)/2,(r.top+r.bottom)/2];}

if(!landscapeOnly&&!previous&&!rejected&&!rel04b&&!rel04c)for(const {solo,width,height,id} of [
 {solo:false,width:320,height:568,id:'lobbyBtn'},
 {solo:true,width:320,height:568,id:'resetBtn'},
 {solo:false,width:360,height:640,id:'upgradeBagToggle'},
])browserCase(`REL04-V07 ${solo?'Solo HTML':'Multiplayer Single player'} trusted ${id} at ${width}×${height}`,async(page,t)=>{
 await startNormalSolo(page);
 await page.evaluate(()=>step(1000));
 const layout=await hudLayout(page),box=layout.rectangles[id];
 assert.equal(layout.geometry.netPerf.visible,true);
 const hit=layout.collisions.find(row=>row.controls.includes(id)&&row.controls.includes('tactical-attackMove'));
 if(crossScreenshots)await page.screenshot({path:join(crossScreenshots,`${solo?'solo':'online'}-${id}-${width}x${height}.png`)});
 const point=id==='lobbyBtn'?centerOf(box):[box.right-13,(box.top+box.bottom)/2];
 const result=await touchResult(page,...point);
 t.diagnostic(JSON.stringify({layout,point,result}));
 if(rel04d){
  assert.ok(hit,JSON.stringify(layout.collisions));
  assert.equal(hit.width,31);
  assert.ok(Math.abs(hit.height-(width===320?23.11:29))<.1);
  assert.deepEqual(result.touch,{id:'tactical-attackMove',trusted:true,pointer:'touch'});
  assert.equal(result.armed,'attackMove');
  assert.equal(result.phase,'combat');
  assert.equal(result.lobby,false);
  assert.equal(result.upgrades,false);
 }else{
  assert.equal(hit,undefined);
  assert.deepEqual(result.touch,{id,trusted:true,pointer:'touch'});
  assert.equal(result.armed,'neutral');
  if(id==='resetBtn')assert.deepEqual([result.phase,result.menu],['menu',true]);
  if(id==='lobbyBtn')assert.equal(result.lobby,true);
  if(id==='upgradeBagToggle')assert.equal(result.upgrades,true);
 }
},phone(width,height),solo);

const crossModes=[
 ...[true,false].flatMap(solo=>[0,1,3].map(ai=>({solo,mode:'single',ai}))),
 {solo:false,mode:'host'},{solo:false,mode:'guest'},
 {solo:true,mode:'training'},{solo:false,mode:'training'},
];
const portraitSizes=[[312,568],[320,568],[328,568],[360,640],[390,844]];
async function settleSelection(page){
 await page.waitForFunction(()=>{
  const tools=document.getElementById('selectionTools');
  if(tools.hidden)return true;
  const frame=document.getElementById('stage').getBoundingClientRect();
  const bar=document.getElementById('bar').getBoundingClientRect();
  const b=tools.getBoundingClientRect();
  return document.querySelector('.hudRoster') ? b.bottom<=bar.top+1&&Math.abs(b.width-bar.width)<1 : Math.abs(b.top-Math.max(frame.top,bar.top-b.height-7))<1&&Math.abs(b.width-Math.min(bar.width,frame.width*.98))<1;
 },null,{polling:25});
}
if(!landscapeOnly&&!previous&&!rejected&&!rel04b&&!rel04c&&(!rel04d||process.env.REL04E_BASELINE_MATRIX))for(const {solo,mode,ai} of crossModes){
 const label=`${solo?'solo-html':'multiplayer'}-${mode}${ai===undefined?'':'-'+ai}`;
 browserCase(`REL04-V07 cross-mode portrait lanes ${label}`,async(page,t)=>{
  if(mode==='single')await startNormalSolo(page,ai);
  else if(mode==='training'){
   await page.locator('#startTraining').tap();
   assert.equal(await page.evaluate(()=>rel04.trainingUnit()),true);
  }else if(mode==='host'){
   await page.evaluate(async()=>{await rel04.host('ABC123');rel04.admit(rel04.rooms[0],'guest');rel04.combatPacket();});
  }else{
   const initial=await page.evaluate(async()=>{
    const {packet}=rel04.combatPacket();await rel04.joinGuest('ABC123');const room=rel04.rooms[0];rel04.welcome(room);
    window.crossPacket=packet;
    return rel04.freshness();
   });
   assert.match(initial.lobby,/Waiting for the first Host update/);
   await page.evaluate(()=>rel04.emit(rel04.rooms[0],'state',structuredClone(crossPacket)));
  }
  const selected=await page.evaluate(()=>{
   const dev=window.__VEILWARDS_DEV__,slot=rel04.read().slot;
   const id=dev.read().squads.find(unit=>unit.owner===slot&&unit.alive)?.id;
   rel04.select(id);step(200);return {id,selection:rel04.selection()};
  });
  assert.deepEqual(selected.selection,{focus:selected.id,ids:[selected.id]});
  const rows=[];
  const take=async(state,sizes=portraitSizes)=>{
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await settleSelection(page);
    const layout=await hudLayout(page,mode==='training');
    rows.push({width,height,state,layout});
    if(crossScreenshots&&width===320&&height===568&&state==='sampled')
     await page.screenshot({path:join(crossScreenshots,`${label}-320x568.png`)});
   }
  };
  await take('early');
  await page.evaluate(()=>step(800));
  await take('sampled');
  await page.evaluate(()=>rel04.deselect());
  assert.deepEqual(await page.evaluate(()=>rel04.selection()),{focus:-1,ids:[]});
  await take('deselected');
  if(ai===1&&mode==='single'){
   await take('rotation',[[390,844],[844,390],[390,844]]);
  }
  t.diagnostic(JSON.stringify({label,selected,empty:{focus:-1,ids:[]},rows}));
  assert.equal(rows[0].layout.geometry.netPerf.visible,false);
  for(const row of rows.filter(row=>row.state==='sampled'))
   assert.equal(row.layout.geometry.netPerf.visible,mode==='host'||mode==='guest'||mode==='single'&&ai>0);
  if(rel04d)return;
  for(const {width,height,layout} of rows){
   const inherited=row=>{
    if(!row.centerHits.every(Boolean))return false;
    const [a,b]=row.controls;
    if(height<=width)return knownEdge(row)||a==='battlePerformanceLab'&&
     /^card-\d+\/Select Alpha detachment$/.test(b)&&row.width<=41.08&&row.height<=4.3;
    if(mode==='host')return a==='tactical-neutral'&&b==='Ready'&&row.width<=38&&row.height<=23.74;
    return mode==='training'&&width<=328&&b==='Ready'&&row.width<=15.05&&
     (a==='trainingUnit'&&row.height<=23||a==='trainingPlace'&&row.height<=6);
   };
   assert.deepEqual(layout.collisions.filter(row=>!inherited(row)),[],label+' '+width+'×'+height);
   assert.deepEqual(layout.overlaps.filter(([panel,control])=>!(mode==='host'&&panel==='netPerf'&&control==='Ready')),[]);
   if(height>width){
    assert.ok(layout.controlsBox.bottom<=layout.rectangles.cameraIn.top);
    assert.ok(layout.controlsBox.bottom<=layout.rectangles['tactical-attackMove'].top);
   }
   if(layout.geometry.lobbyBtn.visible)assert.equal(layout.roomHit,true);
   if(layout.geometry.upgradeBagToggle.visible)assert.equal(layout.upgradesHit,true);
  }
 },phone(),solo);
}

if(!previous&&!rejected&&!rel04b&&!rel04c&&!rel04d)browserCase('REL04-V07 trusted Solo combat controls and squad selection',async(page,t)=>{
 await startNormalSolo(page);
 await page.evaluate(()=>step(1000));
 const layout=await hudLayout(page),actions={};
 for(const id of ['tactical-attackMove','cameraOut','battlePerformanceLab']){
  actions[id]=await touchResult(page,...centerOf(layout.rectangles[id]));
  assert.deepEqual(actions[id].touch,{id,trusted:true,pointer:'touch'});
 }
 assert.equal(actions['tactical-attackMove'].armed,'attackMove');
 assert.ok(actions.cameraOut.span>actions['tactical-attackMove'].span);
 assert.equal(actions.battlePerformanceLab.lab,true);
 await page.locator('#benchmarkHide').tap();
 const passThrough=await diagnosticsCanvasPoint(page);
 assert.ok(passThrough);
 const battlefield=await touchResult(page,passThrough.x,passThrough.y);
 assert.deepEqual(battlefield.touch,{id:'scene',trusted:true,pointer:'touch'});
 await page.evaluate(()=>rel04.deselect());
 const checkbox=page.locator('.bar input.selectionCheck:visible').first();
 const id=Number(await checkbox.getAttribute('data-select-id'));
 await checkbox.evaluate(button=>{
  window.selectionTouches=[];
  button.addEventListener('pointerdown',e=>window.selectionTouches.push({trusted:e.isTrusted,pointer:e.pointerType}));
 });
 await checkbox.tap();
 assert.deepEqual(await page.evaluate(()=>rel04.selection()),{focus:id,ids:[id]});
 await checkbox.tap();
 const empty=await page.evaluate(()=>rel04.selection());
 assert.deepEqual(empty,{focus:-1,ids:[]});
 const selectionTouches=await page.evaluate(()=>window.selectionTouches);
 assert.deepEqual(selectionTouches,Array(2).fill({trusted:true,pointer:'touch'}));
 t.diagnostic(JSON.stringify({actions,passThrough,battlefield,checkbox:id,selectionTouches,empty}));
},phone(),true);

if(!historical)for(const mode of ['solo','ai','host','guest']){
 browserCase('VIS-INT-01 ordinary '+mode+' combat never mounts testing controls',async page=>{
  if(mode==='solo'||mode==='ai')await startNormalSolo(page,mode==='solo'?0:1);
  else if(mode==='host'){
   await page.evaluate(async()=>{await rel04.host('ABC123');rel04.admit(rel04.rooms[0],'guest');rel04.combatPacket();});
  }else{
   await page.evaluate(async()=>{
    const {packet}=rel04.combatPacket();await rel04.joinGuest('ABC123');
    const room=rel04.rooms[0];rel04.welcome(room);rel04.emit(room,'state',structuredClone(packet));
   });
  }
  for(const [width,height] of [[320,568],[844,390],[1280,720]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>step(1000));
   assert.equal(await page.locator('#battlePerformanceLab,#benchmarkPanel,#visualShowcasePanel').count(),0);
   assert.equal(await page.locator('#netPerf').isVisible(),false);
   assert.equal(await page.locator('#cameraOut').isVisible(),true);
  }
 },phone(),mode==='solo',false);
}
