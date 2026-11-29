import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {createRequire} from 'node:module';
import {after,before,test} from 'node:test';
import {chromium,fixtureBoot,launchOptions} from './silhouette-fixture.mjs';

const previous=process.env.REL04_PREVIOUS_DIST;
const root=previous??new URL('../dist/',import.meta.url).pathname;
const [index,engine]=await Promise.all(['index.html','game3d.mjs'].map(name=>readFile(join(root,name),'utf8')));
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
     messages.push({type,target:target??'*',time:data.time});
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
 window.rel04={rooms,calls,flush,deferred,emit,joinGuest,host,admit,welcome,packet,read,snap,
  publish:sendSnapshot,leave:()=>$('leaveRoom').onclick(),retry:()=>$('retryRoom').onclick(),
  begin:()=>$('beginOnline').onclick(),
  fatal:()=>stopFailedFrame('authoritative-failure',1,Error('test fault')),
  menu:()=>$('leaveFailedFrame').onclick(),
  roomPending(){const gate=deferred();p2pLibrary=gate.promise;return ()=>gate.resolve(localLibrary);},
  setState(fields){Object.assign(state,fields);}
 };
 `;
let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());
const candidateOnly=(name,run)=>{if(!previous)scenario(name,run);};
function scenario(name,run){
 test(name,async t=>{
  const page=await browser.newPage({viewport:{width:480,height:320}});
  t.after(()=>page.close());
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async route=>{
   const name=new URL(route.request().url()).pathname.split('/').at(-1);
   await route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:await readFile(join(three,name))});
  });
  await page.route('http://veilwards.test/',route=>route.fulfill({contentType:'text/html',body:index}));
  await page.route('http://veilwards.test/game3d.mjs',route=>route.fulfill({contentType:'text/javascript',body:engine.replace(end,probe+end)}));
  await page.addInitScript(()=>{
   let clock=0;const frames=[];performance.now=()=>clock;
   requestAnimationFrame=callback=>frames.push(callback);
   window.step=(ms=20)=>{if(frames.length!==1)throw Error('Unexpected frame depth');clock+=ms;frames.shift()(clock);};
  });
  await page.goto('http://veilwards.test/');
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
  step(3001);const delayed=p.read();
  p.emit(room,'state',packet);const fresh=p.read();
  room.onPeerLeave('host');return {delayed,fresh,disconnected:p.read()};
 });
 assert.match(result.delayed.status,/Host updates are delayed/);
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
