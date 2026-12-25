const fsbtn='#reviewMenu .fullscreenQuick';
await tap('#rideStart');await tap('[data-ride=order]');
const before=await get();assert(!before.fs&&!before.lock&&!before.edge);
await tap(fsbtn);await sleep(450);await shot('fullscreen');
if((await get()).fs){assert((await get()).edge);await tap(fsbtn);await sleep(450);await shot('window')}
assert(!(await get()).fs&&!(await get()).edge);
await p.evaluate(()=>{
 window.calls=[];
 Object.defineProperties(screen.orientation,{
 lock:{value:async mode=>{calls.push(mode);if(window.deny)throw Error('denied')},configurable:true},
 unlock:{value:()=>calls.push('unlock'),configurable:true}
 });
});
for(const deny of [false,true]){
 await p.evaluate(d=>window.deny=d,deny);await tap(fsbtn);await sleep(500);
 const a=await get();await log('fullscreen-'+deny);
 assert(a.fs&&a.edge&&a.lock===!deny&&a.arm&&!a.rotate);assert.deepEqual(a.camera,before.camera);
 await size(844,390);await size(390,844);
 await p.evaluate(()=>document.exitFullscreen());await sleep(450);await log('exit-'+deny);
 const b=await get();assert(!b.fs&&!b.edge&&!b.lock&&b.arm);assert.deepEqual(b.camera,before.camera);
}
assert.deepEqual(await p.evaluate(()=>calls),['landscape','unlock','landscape']);
await p.evaluate(()=>document.querySelector('#gameRoot').requestFullscreen=async()=>{throw Error('permission')});
await tap(fsbtn);assert(await p.isVisible('#fullscreenNotice'));assert((await get()).arm);await shot('denied');
await tap('#reviewToggle');await tap('#reviewToggle');assert((await get()).arm);
console.log('PASS real fullscreen, mocked lock success and denial, fullscreen failure, unlock, edge mode');
