import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const core=process.env.TRYSTERO_CORE_DIR;
assert.ok(core,'Set TRYSTERO_CORE_DIR to @trystero-p2p/core 0.26.0 dist.');
const {createActionWireManager}=await import(pathToFileURL(join(core,'action-wire.mjs')));
function fixture(){
 const peers=new Map(),frames=[];
 for(const id of ['slow','healthy']){
  const channel=Object.assign(new EventTarget(),{readyState:'open',
   bufferedAmount:id==='slow'?65536:0,bufferedAmountLowThreshold:65535});
  peers.set(id,{channel,sendData:bytes=>frames.push({id,length:bytes.length})});
 }
 const wire=createActionWireManager({getPeer:id=>peers.get(id),
  getPeerIds:()=>[...peers.keys()],canReceiveFromPeer:()=>true,onPeerError(){throw Error('unexpected peer error');}});
 return {peers,frames,action:wire.makeInternalAction('state')};
}
const packet={wireVersion:10,name:'é🐈'};
const broadcast=fixture();
let done=false;
const both=broadcast.action.send(packet).then(()=>{done=true;});
await new Promise(resolve=>setImmediate(resolve));
const blocking={frames:[...broadcast.frames],settled:done};
assert.deepEqual(blocking.frames.map(f=>f.id),['healthy']);
assert.equal(blocking.settled,false);
const buffered=broadcast.peers.get('slow').channel;
buffered.bufferedAmount=0;buffered.dispatchEvent(new Event('bufferedamountlow'));
await both;
assert.deepEqual(broadcast.frames.map(f=>f.id),['healthy','slow']);

const split=fixture(),controller=new AbortController();
const slow=split.action.send(packet,'slow',undefined,undefined,controller.signal);
for(let i=0;i<6;i++)await split.action.send(packet,'healthy');
assert.deepEqual(split.frames.map(f=>f.id),Array(6).fill('healthy'));
controller.abort();
await assert.rejects(slow,error=>error.name==='AbortError');
const {channel}=split.peers.get('slow');
channel.readyState='closed';
await assert.rejects(split.action.send(packet,'slow'),error=>error.kind==='disconnected');
const json=JSON.stringify(packet);
console.log(JSON.stringify({
 blocking,sentAfterDrain:broadcast.frames,isolatedHealthyFrames:split.frames.length,
 failedPeerSignal:'AbortError',closedPeerResult:'disconnected',bufferedBytes:65536,thresholdBytes:65535,
 packet:{jsonCodeUnits:json.length,utf8Bytes:Buffer.byteLength(json),inlineWireBytes:split.frames[0].length}
},null,2));
