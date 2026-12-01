import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {after,before,test} from 'node:test';
import {buildName,chromium,fixtureBoot,launchOptions,openFixture} from './silhouette-fixture.mjs';

const previous=process.env.REL03B_PREVIOUS_DIST;
const source=await readFile(previous?join(previous,'Veilwards_v4.48_Solo.html'):new URL('../dist/'+buildName,import.meta.url),'utf8');
const end=fixtureBoot(source)+'\n})();';
const html=source.replace(end,`
 const timeoutGL=renderer.getContext();
 let lossExtension;
 function contextEvent(type){
  return new Promise((resolve,reject)=>{
   const name='webglcontext'+type;
   const done=event=>{
    clearTimeout(deadline);
    if(event.isTrusted)resolve();
    else reject(Error('Expected native '+name));
   };
   const deadline=setTimeout(()=>{canvas.removeEventListener(name,done);reject(Error('Missing '+name));},5000);
   canvas.addEventListener(name,done,{once:true});
  });
 }
 window.timeoutProbe={
  async lose(){
   lossExtension=timeoutGL.getExtension('WEBGL_lose_context');
   if(!lossExtension)throw Error('Missing WEBGL_lose_context');
   const event=contextEvent('lost');
   lossExtension.loseContext();
   await event;
  },
  async restore(){
   await new Promise(resolve=>setTimeout(resolve,80));
   const event=contextEvent('restored');
   lossExtension.restoreContext();
   await event;
  },
  setBudget(ms){rendererLoss.remaining=ms/1000;},
  failFirstRender(){
   const original=renderer.render;
   renderer.render=function(s,...args){
    if(s===scene){renderer.render=original;throw Error('first restored render failed');}
    return original.call(this,s,...args);
   };
  },
  read(){
   return {remaining:rendererLoss?rendererLoss.remaining*1000:null,fatal:net.frameFatal,
    last:lastFrameFailure,dialog:$('frameFailureDialog').open,frames:fixtureClock.depth(),
    listeners:fixtureClock.listeners(),draws:renderer.info.render.calls,phase:state.phase};
  }
 };
 `+end);

let browser;
before(async()=>{browser=await chromium.launch(launchOptions);});
after(()=>browser?.close());

function timeoutCase(name,run){
 test(name,async t=>{
  const page=await browser.newPage({viewport:{width:480,height:320}});
  t.after(()=>page.close());
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   let now=0,hidden=false;
   const frames=[],visibilityListeners=new Set();
   performance.now=()=>now;
   requestAnimationFrame=fn=>frames.push(fn);
   Object.defineProperty(document,'hidden',{get:()=>hidden});
   const {addEventListener,removeEventListener}=document;
   document.addEventListener=function(type,fn,options){
    if(type==='visibilitychange')visibilityListeners.add(fn);
    return addEventListener.call(this,type,fn,options);
   };
   document.removeEventListener=function(type,fn,options){
    if(type==='visibilitychange')visibilityListeners.delete(fn);
    return removeEventListener.call(this,type,fn,options);
   };
   window.fixtureClock={
    advance(ms){now+=ms;},
    visible(on){
     if(hidden===!on)throw Error('Expected a visibility transition');
     hidden=!on;
     document.dispatchEvent(new Event('visibilitychange'));
    },
    frame(ms=0){
     now+=ms;
     if(frames.length!==1)throw Error('Expected one queued frame');
     frames.shift()(now);
    },
    depth:()=>frames.length,
    listeners:()=>visibilityListeners.size,
   };
  });
  await openFixture(page,html,{fixed:false});
  await run(page,t);
  assert.deepEqual(errors,[]);
 });
}

function assertWaiting(sample,ms,listeners=1){
 if(ms===null)assert.equal(sample.remaining,null);
 else{
  assert.equal(typeof sample.remaining,'number');
  assert.ok(Math.abs(sample.remaining-ms)<1e-6,JSON.stringify(sample));
 }
 assert.equal(sample.fatal,null);
 assert.equal(sample.dialog,false);
 assert.equal(sample.frames,1);
 assert.equal(sample.listeners,listeners);
}

function assertTimeout(sample){
 assert.equal(sample.fatal,'renderer-state-failure');
 assert.equal(sample.last.phase,'context-restore');
 assert.equal(sample.last.message,'WebGL context restoration timed out.');
 assert.equal(sample.dialog,true);
 assert.equal(sample.frames,0);
 assert.equal(sample.listeners,0);
}

timeoutCase('REL03-V01 A: Three hidden seconds and one foreground millisecond',async (page,t)=>{
 const {first,restored}=await page.evaluate(async()=>{
  fixtureClock.frame(20);
  await timeoutProbe.lose();
  timeoutProbe.setBudget(250);
  fixtureClock.visible(false);
  fixtureClock.advance(3000);
  fixtureClock.visible(true);
  fixtureClock.frame(1);
  const first=timeoutProbe.read();
  await timeoutProbe.restore();
  if(!first.fatal)fixtureClock.frame(20);
  return {first,restored:timeoutProbe.read()};
 });
 t.diagnostic(JSON.stringify({first,restored}));
 if(previous){
  assertTimeout(first);
  assert.equal(restored.fatal,first.fatal);
 }else{
  assertWaiting(first,249);
  assertWaiting(restored,null,0);
  assert.ok(restored.draws>0);
 }
 assert.equal(restored.remaining,null);
});

timeoutCase('REL03-V01 B: Forty hidden intervals consume only forty visible milliseconds',async (page,t)=>{
 const {afterTransitions,nearlyExhausted,stopped}=await page.evaluate(async expectation=>{
  await timeoutProbe.lose();
  for(let i=0;i<40;i++){
   fixtureClock.visible(false);
   fixtureClock.advance(300);
   fixtureClock.visible(true);
   fixtureClock.frame(1);
  }
  const afterTransitions=timeoutProbe.read();
  if(expectation)return {afterTransitions};
  for(let i=0;i<39;i++)fixtureClock.frame(250);
  fixtureClock.frame(209);
  const nearlyExhausted=timeoutProbe.read();
  fixtureClock.frame(2);
  return {afterTransitions,nearlyExhausted,stopped:timeoutProbe.read()};
 },!!previous);
 t.diagnostic(JSON.stringify({afterTransitions,nearlyExhausted,stopped}));
 if(previous)assertTimeout(afterTransitions);
 else{
  assertWaiting(afterTransitions,9960);
  assertWaiting(nearlyExhausted,1);
  assertTimeout(stopped);
 }
});

if(!previous){
 timeoutCase('A loss that starts hidden charges only time after foregrounding',async page=>{
  const [hidden,visible]=await page.evaluate(async()=>{
   fixtureClock.frame(20);
   fixtureClock.visible(false);
   fixtureClock.advance(300);
   await timeoutProbe.lose();
   fixtureClock.frame(500);
   const hidden=timeoutProbe.read();
   fixtureClock.advance(700);
   fixtureClock.visible(true);
   fixtureClock.frame(12);
   return [hidden,timeoutProbe.read()];
  });
  assertWaiting(hidden,10000);
  assertWaiting(visible,9988);
 });

 timeoutCase('A loss shortly before a callback excludes the preceding visible time',async page=>{
  const sample=await page.evaluate(async()=>{
   fixtureClock.frame(20);
   fixtureClock.advance(3000);
   await timeoutProbe.lose();
   fixtureClock.frame(3);
   return timeoutProbe.read();
  });
  assertWaiting(sample,9997);
 });

 timeoutCase('Visibility segments accumulate once even when the last segment is hidden',async page=>{
  const [first,duplicate,foreground]=await page.evaluate(async()=>{
   await timeoutProbe.lose();
   fixtureClock.advance(14);fixtureClock.visible(false);
   fixtureClock.advance(800);fixtureClock.visible(true);
   fixtureClock.advance(30);fixtureClock.visible(false);
   fixtureClock.advance(900);fixtureClock.visible(true);
   fixtureClock.advance(22);fixtureClock.visible(false);
   fixtureClock.frame(1000);
   const first=timeoutProbe.read();
   fixtureClock.frame();
   const duplicate=timeoutProbe.read();
   fixtureClock.visible(true);
   fixtureClock.frame(34);
   return [first,duplicate,timeoutProbe.read()];
  });
  assertWaiting(first,9934);
  assertWaiting(duplicate,9934);
  assertWaiting(foreground,9900);
 });

 timeoutCase('Visible callback gaps retain a single 250 ms cap per callback',async page=>{
  const [first,duplicate,mixed]=await page.evaluate(async()=>{
   await timeoutProbe.lose();
   fixtureClock.frame(3000);
   const first=timeoutProbe.read();
   fixtureClock.frame();
   const duplicate=timeoutProbe.read();
   fixtureClock.advance(200);fixtureClock.visible(false);
   fixtureClock.advance(900);fixtureClock.visible(true);
   fixtureClock.frame(200);
   return [first,duplicate,timeoutProbe.read()];
  });
  assertWaiting(first,9750);
  assertWaiting(duplicate,9750);
  assertWaiting(mixed,9500);
 });

 timeoutCase('Uninterrupted visible time still exhausts the existing recovery allowance',async page=>{
  const [almost,stopped]=await page.evaluate(async()=>{
   await timeoutProbe.lose();
   for(let i=0;i<39;i++)fixtureClock.frame(250);
   const almost=timeoutProbe.read();
   fixtureClock.frame(250);
   return [almost,timeoutProbe.read()];
  });
  assertWaiting(almost,250);
  assertTimeout(stopped);
 });

 timeoutCase('Restoration while hidden retires the listener and the next loss starts a fresh budget',async page=>{
  const samples=await page.evaluate(async()=>{
   fixtureClock.frame(20);
   await timeoutProbe.lose();
   fixtureClock.advance(175);fixtureClock.visible(false);
   fixtureClock.advance(1000);
   await timeoutProbe.restore();
   const hiddenRestored=timeoutProbe.read();
   await timeoutProbe.lose();
   const next=timeoutProbe.read();
   fixtureClock.advance(900);fixtureClock.visible(true);
   fixtureClock.frame(5);
   const visible=timeoutProbe.read();
   await timeoutProbe.restore();
   fixtureClock.frame(20);
   return {hiddenRestored,next,visible,healthy:timeoutProbe.read()};
  });
  assertWaiting(samples.hiddenRestored,null,0);
  assertWaiting(samples.next,10000);
  assertWaiting(samples.visible,9995);
  assertWaiting(samples.healthy,null,0);
  assert.ok(samples.healthy.draws>0);
 });

 timeoutCase('A first-restored-frame fault after foregrounding preserves fatal containment',async page=>{
  const stopped=await page.evaluate(async()=>{
   fixtureClock.frame(20);
   await timeoutProbe.lose();
   fixtureClock.visible(false);fixtureClock.advance(1000);fixtureClock.visible(true);
   await timeoutProbe.restore();
   timeoutProbe.failFirstRender();
   fixtureClock.frame(20);
   return timeoutProbe.read();
  });
  assert.equal(stopped.last.phase,'main-scene');
  assert.equal(stopped.last.message,'first restored render failed');
  assert.equal(stopped.fatal,'renderer-state-failure');
  assert.equal(stopped.dialog,true);
  assert.equal(stopped.frames,0);
  assert.equal(stopped.listeners,0);
  await page.locator('#leaveFailedFrame').click();
  const recovered=await page.evaluate(()=>{
   fixtureClock.frame(20);
   return timeoutProbe.read();
  });
  assertWaiting(recovered,null,0);
  assert.equal(recovered.phase,'menu');
  assert.ok(recovered.draws>0);
 });
}
