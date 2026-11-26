// Measures dispatch bookkeeping around an identical synchronous operation.
// Usage: node local-cost.mjs CORRECTED_CHECKOUT
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';

const [checkout]=process.argv.slice(2);
const source=readFileSync(join(checkout,'src/engine/02_terrain_state_draft_and_shop.part'),'utf8');
const start=source.indexOf('function runLocalMutation(');
const end=source.indexOf('// Viewer-local command intentions',start);
assert.ok(start>=0&&end>start);
const net={mode:'host',frameFatal:null,localMutation:false};
const runLocalMutation=new Function('net','stopFailedFrame',source.slice(start,end)+'\nreturn runLocalMutation;')(
 net,()=>{throw Error('Unexpected failure in benchmark');});
let count=0;
function command(value){count+=value;return true;}
const direct=iterations=>{for(let i=0;i<iterations;i++)command(i&1);};
const guarded=iterations=>{for(let i=0;i<iterations;i++)runLocalMutation('local-group-order',command,i&1);};
const operations=[direct,guarded],samples=[[],[]],iterations=2000000;
for(let pair=0;pair<10;pair++){
 for(const i of pair%2?[1,0]:[0,1]){
  operations[i](100000);
  count=0;
  const begun=performance.now();
  operations[i](iterations);
  samples[i].push((performance.now()-begun)*1000/iterations);
  assert.equal(count,iterations/2);
  assert.equal(net.localMutation,false);
 }
}
const median=values=>{const sorted=[...values].sort((a,b)=>a-b);return (sorted[4]+sorted[5])/2;};
console.log(JSON.stringify({unit:'microseconds per synthetic synchronous operation',iterations,
 order:['direct','guarded'],median:samples.map(median),samples},null,2));
